// Analiza trejda: tim sa leve strane (pogled drugog tima), Zameni strane, adresa = Kopiraj link. Pokretanje: node tools/test_links.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '..', 'assets', 'app.js'), 'utf8');
const fn = name => { const i = src.indexOf(`\nfunction ${name}(`); assert.ok(i > 0, name); return src.slice(i, src.indexOf('\n}\n', i) + 3); };
const line = start => { const i = src.indexOf(`\n${start}`); assert.ok(i > 0, start); return src.slice(i, src.indexOf('\n', i + 1)); };
const test = (name, f) => { f(); console.log(`ok - ${name}`); };

/** Liga sa 4 tima: moj je 1 (igrači 10, 11), ostali 2 (20, 21), 3 (30, 31), 4 (40, 41) */
function world() {
  const team = n => ({ name: `Tim ${n}`, players: [{ id: n * 10, ir: false }, { id: n * 10 + 1, ir: false }] });
  const lg = { id: 'L', teamName: 'Tim 1', roster: team(1), opps: { e2: team(2), e3: team(3), e4: team(4) }, oppSel: null, standings: { rank: 1, record: '9-0' }, note: 'x',
    import: { source: 'espn', myTid: 1, teams: [1, 2, 3, 4].map(n => ({ tid: n, name: `Tim ${n}`, seed: n })) } };
  const body = `
    const GIVE = 0, GET = 1; let saves = 0;
    const tab = { id: 't1', teams: [{ ids: [] }, { ids: [] }], balance: { my: { drops: [], waivers: [] }, opp: { drops: [], waivers: [] } } };
    const store = { scopes: { L: { active: 't1', tabs: [tab] } } }, profile = { leagues: [lg], lastLeagueId: 'L' };
    const state = { view: 'league', page: 'trade', scope: 'L', teams: tab.teams, balance: tab.balance, rosters: null };
    const history = { state: null }, EMBED = null;
    const currentLeague = () => lg, activeTab = () => tab, isSynced = l => !!l?.import, tradeStoreGet = () => store, persistTrades = () => {}, touchLeague = () => {}, saveProfile = () => { saves++; };
    const giveIds = () => state.teams[GIVE].ids, getIds = () => state.teams[GET].ids, rosterIds = r => r.players.map(x => x.id), rosterOf = k => (k === 'my' ? state.rosters.my : state.rosters.opps[state.rosters.oppSel] || null);
    const emptyRoster = name => ({ name, players: [] }), standTxt = () => '1-1', isPointsType = () => false, leagueFormatOf = () => ({}), tabHasPlayers = tb => tb.teams.some(x => x.ids.length);
    const ids = s => s.split(',').map(Number).filter(Boolean);
    ${line('const viewLeague = ')} ${line('const autoKeyOf = ')}
    ${['bindRosters', 'setOpp', 'setViewTeam', 'saveRosters', 'asMyTeam', 'autoTeamsForSynced', 'swapSides', 'ownTrade'].map(fn).join('\n')}
    bindRosters();
    const set = (g, r) => { state.teams[0].ids = g; state.teams[1].ids = r; bindRosters(); autoTeamsForSynced(); };
    return { lg, tab, state, store, history, set, swapSides, setViewTeam, setOpp, bindRosters, viewLeague, ownTrade, rosterOf, autoTeamsForSynced };`;
  return { ...new Function('lg', body)(lg), before: JSON.stringify([lg.roster, lg.import, lg.teamName, lg.standings, Object.keys(lg.opps)]) };
}
const same = W => assert.strictEqual(JSON.stringify([W.lg.roster, W.lg.import, W.lg.teamName, W.lg.standings, Object.keys(W.lg.opps)]), W.before);

test('moj trejd: leva strana je moj tim, protivnik se prepozna', () => {
  const W = world(); W.set([10], [20]);
  assert.strictEqual(W.state.rosters.viewAs, null); assert.strictEqual(W.lg.oppSel, 'e2'); same(W);
});
test('trejd dva druga tima: oba se prepoznaju, moj tim u ligi ostaje isti', () => {
  const W = world(); W.set([20], [30]);
  assert.strictEqual(W.viewLeague().teamName, 'Tim 2'); assert.strictEqual(W.viewLeague().import.myTid, 2); assert.strictEqual(W.state.rosters.oppSel, 'e3');
  assert.ok(W.state.rosters.opps.e1 && !W.state.rosters.opps.e2); assert.strictEqual(W.viewLeague().note, '');
  same(W);
  W.set([10], [30]); // opet moji igrači: opet moj tim
  assert.strictEqual(W.state.rosters.viewAs, null); same(W);
});
test('ručni izbor tima ostaje dok se igrači ne promene; druge stranice uvek vide moj tim', () => {
  const W = world(); W.set([20], [30]); W.setViewTeam(1); W.bindRosters(); W.autoTeamsForSynced();
  assert.strictEqual(W.state.rosters.viewAs, null);
  W.setViewTeam(4); W.bindRosters(); W.autoTeamsForSynced(); assert.strictEqual(W.viewLeague().teamName, 'Tim 4');
  W.state.page = 'team'; W.bindRosters(); assert.strictEqual(W.state.rosters.my, W.lg.roster); same(W);
});
test('Zameni strane: igrači, timovi i otpuštanja menjaju mesta, i nazad', () => {
  const W = world(); W.set([10], [20]); W.state.balance.my.drops = [11]; W.swapSides();
  assert.deepStrictEqual([W.state.teams[0].ids, W.state.teams[1].ids], [[20], [10]]);
  assert.strictEqual(W.viewLeague().teamName, 'Tim 2'); assert.strictEqual(W.state.rosters.oppSel, 'e1'); assert.deepStrictEqual(W.state.balance.opp.drops, [11]);
  assert.strictEqual(W.rosterOf('opp').players[0].id, 10); same(W);
  W.swapSides(); assert.strictEqual(W.state.rosters.viewAs, null); assert.strictEqual(W.lg.oppSel, 'e2'); assert.deepStrictEqual(W.state.balance.my.drops, [11]); same(W);
});
test('adresa: pamćenje uz adresu, isti trejd u mom tabu, tuđ link', () => {
  const W = world(), hp = t => new URLSearchParams(`t=${t}&s=1`); W.set([10], [20]);
  assert.deepStrictEqual(W.ownTrade(hp('10|20')), { scope: 'L', tab: 't1' });
  assert.strictEqual(W.ownTrade(hp('20|10')), null); // obrnut trejd nije isti trejd
  W.history.state = { at: { scope: 'L', tab: 't1' } }; assert.deepStrictEqual(W.ownTrade(hp('20|10')), { scope: 'L', tab: 't1' });
  W.history.state = { at: { scope: 'L', tab: 'obrisan' } }; assert.strictEqual(W.ownTrade(hp('99|98')), null);
  W.history.state = null; assert.strictEqual(W.ownTrade(new URLSearchParams('t=10|20&s=1&mv=1')), null); // prelazak u ligu uvek pita
});
test('deljeni trejd se ne okreće sam', () => {
  const s = fn('openSharedIn');
  assert.ok(!/lists\[GET\], lists\[GIVE\]/.test(s) && /addTab\(lists,/.test(s));
});
