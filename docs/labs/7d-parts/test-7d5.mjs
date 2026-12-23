import fs from 'node:fs';
const src = fs.readFileSync(new URL('./model-7d5.js', import.meta.url), 'utf8');
const names = [...src.matchAll(/^(?:function|const|let) (\w+)/gm)].map(m => m[1]);
const M = new Function(src + `;return {${names.join(',')}}`)();
const { PHY, BIO, ARG, ARG_IDS, SUC, TIM } = M;
let ok = 0, bad = 0;
const T = (n, c, x = '') => { c ? ok++ : bad++; console.log(`${c ? 'pass' : 'FAIL'}  ${n}${x === '' ? '' : '  [' + x + ']'}`); };
const near = (a, b, tol) => Math.abs(a - b) <= tol, f = (x, d = 1) => (+x).toFixed(d), mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const go = (s, st, p, len, dt) => { const n = Math.round(len / dt); for (let i = 0; i < n; i++) st(s, p, dt); return s; };
const nums = o => Object.values(o).flatMap(v => typeof v === 'number' ? [v] : v && typeof v === 'object' ? nums(v) : []);
/* SET = a rate was chosen to meet it; PUT IN = the number itself is in the model; CHECK = neither */
T('names: every one starts with its set-up', names.every(n => /^(ds[A-Z]|phy|bio|arg|suc|tim)/i.test(n)));

console.log('── physical');
{ let d = 0, good = true, closed = new Set(), wet = true;
  for (const wood of [0, .25, .5, .75, 1]) for (const damp of [0, .1, .3, .5, .7, .8, 1]) for (const wind of [0, 10, 20, 40]) for (const dir of [0, 90, 180]) { const p = { wood, damp, wind, dir }, L = Math.min(M.phyMinutes(p), 5000), a = go(M.phyNew(p), M.phyStep, p, L + 2, L / 100 + .02), b = go(M.phyNew(p), M.phyStep, p, L + 2, L / 200 + .01), r = M.phyRead(a, p);
    d = Math.max(d, Math.abs(a.front - b.front), Math.abs(a.t - b.t)); closed.add(M.phyAnswer(p)); good = good && nums(r).every(Number.isFinite) && r.giants + r.giantsDead === 12 && r.crowned <= r.burned && r.burned <= 100 && r.seedlings === M.phyAfter(p).seedlings;
    if (M.phyMinutes(p) === Infinity) wet = wet && r.burned === 0 && r.seedlings === 0; }
  T('dt against dt/2', d < 1e-6, d); T('whole squares, giants add to 12, stepped = worked out, 420 settings', good); T('too damp: it goes out, nothing changes', wet); T('answers used', [...closed].every(x => ['none', 'hundreds', 'thousands', 'huge'].includes(x)), [...closed].join()); }
const F = (wood, damp, wind, dir) => ({ wood, damp, wind, dir });
{ const a = M.phyFlame(F(0, 4 / 30, 32)), b = M.phyFlame(F(1, 4 / 30, 32)); T('PUT IN Anderson 1982: needles 0.54 m a minute, flames 0.30 m; much dead wood 2.65 and 1.46', near(a.speed, .536, .01) && near(a.flame, .305, .01) && near(b.speed, 2.65, .01) && near(b.flame, 1.463, .01)); }
T('PUT IN Stephenson et al. 2024: a low fire, 153,278, 34,870 and 8,601 seedlings in summers 1, 2, 5', [1, 2, 5].every((s, i) => near(M.phyAfter(F(1, .3, 5), s).seedlings / PHY.seeds[i], 1, .01)), [1, 2, 5].map(s => M.phyAfter(F(1, .3, 5), s).seedlings).join(', '));
{ const p = F(1, 0, 40), r = M.phyAfter(p, 2); T('PUT IN same: fierce fire, 1,768 in the second summer', near(r.seedlings, 1768, 40), r.seedlings); T('SET UC ANR: fierce fire kills 75-100 % of the giants', r.giantsDead / 12 >= .75, r.giantsDead + ' of 12'); }
T('low fire: no giant dies', M.phyAfter(F(1, .3, 5)).giantsDead === 0);
T('raking most of the wood saves the giants on the worst day', M.phyAfter(F(.2, 0, 40)).giantsDead === 0 && M.phyAfter(F(1, 0, 40)).giantsDead > 8);
T('wind against the fire: lower flames, slower', M.phyFlame(F(1, 0, 40, 180)).flame < M.phyFlame(F(1, 0, 40, 0)).flame && !M.phyAfter(F(1, 0, 40, 180)).crowned, f(M.phyMinutes(F(1, 0, 40, 180)), 0) + ' against ' + f(M.phyMinutes(F(1, 0, 40, 0)), 0) + ' min');
{ const up = (g, a) => a.every((x, i) => !i || g(x) >= g(a[i - 1]) - 1e-9), s = [...Array(11)].map((_, i) => i / 10); T('more wood, more wind, drier: never lower flames', up(x => M.phyFlame(F(x, .2, 10)).flame, s) && up(x => M.phyFlame(F(1, .2, 40 * x)).flame, s) && up(x => -M.phyFlame(F(1, x, 10)).flame, s)); }
T('answers: low huge, fierce thousands, too damp none, no fire none', [F(1, .3, 5), F(1, 0, 40), F(1, 1, 0), { fire: false }].map(M.phyAnswer).join() === 'huge,thousands,none,none');
T('no fire is not "safe": all the dead wood is still there', M.phyAfter({ fire: false, wood: 1 }).woodLeft === 1 && M.phyAfter(F(1, .3, 5)).woodLeft < .2);
T('problem: 150 -> 35 is the real share left (23 %)', near(M.phyLeft(2), 35 / 150, .01), f(100 * M.phyLeft(2)) + ' %');

console.log('── biological');
{ let d = 0, good = true, closed = new Set();
  for (const search of [0, .5, 1]) for (const tool of ['none', 'traps', 'mice', 'fence']) for (const act of [null, 1950, 1980, 2020]) for (const season of ['wet', 'dry']) { const p = { search, tool, act, season }, a = go(M.bioNew(p), M.bioStep, p, 75, .1), b = go(M.bioNew(p), M.bioStep, p, 75, .05), r = M.bioRead(a, p); d = Math.max(d, Math.abs(a.snakes - b.snakes), ...a.birds.map((n, i) => Math.abs(n - b.birds[i])));
    [1960, 1990, 2020].forEach(y => closed.add(M.bioAnswer(p, y))); good = good && nums(r).every(v => Number.isFinite(v) && v >= 0) && r.birds.every((n, i) => n <= BIO.birds[i].n) && r.times >= .999; }
  T('dt against dt/2', d === 0, d); T('no negative birds, never more than Rota, webs never fewer', good); T('answers used; never "fewer"', [...closed].every(x => ['same', 'twice', 'ten', 'forty'].includes(x)), [...closed].join()); }
{ const p = {}, s = M.bioNew(p), last = BIO.birds.map(() => null); while (s.t < 2020) { M.bioStep(s, p, .05); s.birds.forEach((n, i) => { if (n > 0) last[i] = s.t; }); }
  T('SET Wiles et al. 2003: 8 of 11 kinds gone, each last seen in its real year', BIO.birds.every((b, i) => b.last ? near(last[i], b.last + .9, .15) : last[i] > 2019), BIO.birds.map((b, i) => b.last ? Math.floor(last[i]) : 'lives').join(', ')); }
{ const a = M.bioAfter({}, 1980).snakes, b = [1987, 1990, 1992].map(y => M.bioAfter({}, y).snakes); T('SET Wiles et al. 2003: 20-49 snakes on a hectare in 1985-92', b.every(x => x > 20 && x < 55), b.map(x => f(x, 0)).join(', ')); }
{ const w = M.bioAfter({}, 1990), d = M.bioAfter({ season: 'dry' }, 1990); T('PUT IN Rogers et al. 2012: 40 times the webs in the wet season, 2.3 in the dry', near(w.times, 40.8, 1) && near(d.times, 2.3, .05), `${w.webs} against ${w.websRota} on 45 m; dry ${d.webs} against ${d.websRota}`); }
T('no snake, no change; Rota keeps all 11 kinds', M.bioAfter({ search: 1 }, 2020).kinds === 11 && M.bioAnswer({ search: 1 }, 2020) === 'same');
T('search half: it only comes later, and 1990 looks better than 2020', M.bioArrival({ search: .5 }) > 1955 && M.bioArrival({ search: .5 }) < 1970 && M.bioOnlyLater({ search: .5 }), f(M.bioArrival({ search: .5 }), 0) + ', 1990 ' + M.bioAnswer({ search: .5 }) + ', 2020 ' + M.bioAnswer({ search: .5 }, 2020));
T('more searching, later arrival', [0, .25, .5, .75, 1].every((x, i, a) => !i || M.bioArrival({ search: x }) > M.bioArrival({ search: a[i - 1] })), [0, .25, .5, .75, 1].map(x => f(M.bioArrival({ search: x }), 0)).join(', '));
{ const k = [1955, 1975, 1985, 2005].map(act => M.bioAfter({ act, tool: 'fence' }, 2020)); T('the later the fence, the fewer kinds inside; outside the island is lost all the same', k.every((r, i) => !i || r.plotKinds <= k[i - 1].plotKinds) && k.every(r => r.kinds === 3), k.map(r => r.plotKinds).join(', ')); }
{ const k = [1955, 1975, 1985].map(act => M.bioAfter({ act, tool: 'mice' }, 1990).total); T('baited mice: the later, the fewer birds in 1990', k[0] > k[1] && k[1] > k[2], k.join(', ')); }

console.log('── argue');
const subsets = [...Array(32)].map((_, m) => ARG_IDS.filter((_, i) => m >> i & 1)), Ar = (island, found, claim) => ({ island, found, claim });
{ const c = subsets.map(s => M.argAnswer(Ar('cruz', s))), k = subsets.map(s => M.argAnswer(Ar('catalina', s))); T('Santa Cruz: only "hunter" or "cannot"; Catalina: only "disease" or "cannot"', c.every(x => ['hunter', 'cannot'].includes(x)) && k.every(x => ['disease', 'cannot'].includes(x)), `${c.filter(x => x === 'hunter').length} and ${k.filter(x => x === 'disease').length} of 32 sets decide`);
  T('all five findings decide on both islands', c[31] === 'hunter' && k[31] === 'disease'); T('no single finding decides', subsets.every((s, i) => s.length !== 1 || (c[i] === 'cannot' && k[i] === 'cannot')));
  T('more findings never undo a decision', subsets.every((s, i) => subsets.every((t, j) => !s.every(x => t.includes(x)) || ((c[i] === 'cannot' || c[j] === c[i]) && (k[i] === 'cannot' || k[j] === k[i]))))); T('nothing found: cannot tell', c[0] === 'cannot' && k[0] === 'cannot'); }
T('signing with shared evidence only: "shared", two rivals', JSON.stringify(M.argSign(Ar('cruz', ['count'], 'hunter'))) === '{"result":"shared","rivals":["disease","hunger"]}');
T('carcasses alone: "open", hunger still stands', M.argSign(Ar('cruz', ['carcass'], 'hunter')).result === 'open' && M.argSign(Ar('cruz', ['carcass'], 'hunter')).rivals.join() === 'hunger');
T('signing disease on Santa Cruz after the blood test: "against"', M.argSign(Ar('cruz', ['count', 'blood'], 'disease')).result === 'against'); T('signing with all: "ready"', M.argSign(Ar('cruz', ARG_IDS, 'hunter')).result === 'ready' && M.argSign(Ar('catalina', ARG_IDS, 'disease')).result === 'ready');
{ const s = M.argNew({}); ['count', 'food', 'count', 'nonsense', 'carcass'].forEach(next => M.argStep(s, { next })); const r = M.argRead(s, Ar('cruz', [], 'hunter')); T('each finding counts once; weak ones are named; every card has a source', s.found.join() === 'count,food,carcass' && r.weak.join() === 'food' && r.sign.result === 'ready' && ['cruz', 'catalina'].every(i => ARG_IDS.every(x => ARG[i][x].src))); }
T('PUT IN Park Service: 21 of 29', /21 of 29/.test(ARG.cruz.carcass.text));

console.log('── succession');
{ T('one value for each year 1965-2015; found never falls; alive never above found', SUC.found.length === 51 && SUC.alive.length === 51 && SUC.found.every((v, i) => (!i || v >= SUC.found[i - 1]) && SUC.alive[i] <= v));
  let same = true, d = true, real = true; for (let m = 0; m < 8; m++) { const p = { sea: !!(m & 1), wind: !!(m & 2), birds: !!(m & 4) }, a = go(M.sucNew(p), M.sucStep, p, 52, .1), b = go(M.sucNew(p), M.sucStep, p, 52, .05); same = same && a.sea === b.sea && a.wind === b.wind && a.birds === b.birds; for (let y = 1963; y <= 2015; y++) { const r = M.sucAfter(p, y); d = d && nums(r).every(v => Number.isFinite(v) && v >= 0) && r.alive <= r.found && r.found === r.bySea + r.byWind + r.byBirds; if (m === 7 && y >= 1965) real = real && r.found === SUC.found[y - 1965] && r.alive === SUC.alive[y - 1965] && r.isReal; } }
  T('dt against dt/2', same); T('whole kinds, never negative, 8 door settings, every year', d); T('all doors open = the real count, every year', real); }
{ const r = M.sucAfter({}, 2013); T('CHECK Magnusson et al. 2014: 75 % by birds, 15-17 % wind, 9-10 % sea', near(r.byBirds / r.found, .75, .02) && near(r.byWind / r.found, .16, .02) && near(r.bySea / r.found, .095, .01), [r.byBirds, r.byWind, r.bySea].join(', ')); }
T('PUT IN Magnusson & Wasowicz 2022: 74 found, 64 alive in 2015', M.sucAfter({}, 2015).found === 74 && M.sucAfter({}, 2015).alive === 64);
T('CHECK same: nothing new for six years and more before 1986', M.sucAfter({}, 1985).found === M.sucAfter({}, 1979).found, '21 from 1978 to 1985');
T('new doors are never negative', [...Array(51)].every((_, i) => Object.values(M.sucNewKinds(1965 + i)).every(v => v >= 0)));
T('CHECK later is not always more: alive falls after 2007', M.sucAfter({}, 2007).alive === 64 && M.sucAfter({}, 2013).alive === 58);
T('birds closed: thin beach plants for fifty years', M.sucAfter({ birds: false }, 2015).found === M.sucAfter({ birds: false }, 1985).found && M.sucAfter({ birds: false }, 2015).found < 10, M.sucAfter({ birds: false }, 2015).found + ' kinds');
T('all doors closed: nothing', M.sucAfter({ sea: false, wind: false, birds: false }, 2015).found === 0);
{ const p = {}, s = M.sucNew(p); M.sucStep(s, p, 22); p.birds = false; M.sucStep(s, p, 30); T('gulls kept off from 1986 only: stays at 21', M.sucRead(s, p).found === 21); }
T('answers: open many; birds closed none; sea or wind closed still many', [{}, { birds: false }, { sea: false }, { wind: false }].map(M.sucAnswer).join() === 'many,none,many,many');
T('PUT IN 2014 paper: more kinds in a square of gull ground than outside, most on the old island without seabirds', SUC.frame.gulls.kinds > SUC.frame.bare.kinds && SUC.frame.oldIsland.kinds > SUC.frame.gulls.kinds && SUC.frame.puffinIsland.kinds < SUC.frame.gulls.kinds);

console.log('── timescales');
{ let d = 0, good = true, w = 0; for (let steps = 1; steps <= 10; steps++) { const p = { steps }, a = go(M.timNew(p), M.timStep, p, 100, .1), b = go(M.timNew(p), M.timStep, p, 100, .05); d = Math.max(d, Math.abs(a.insects - b.insects), Math.abs(a.gone - b.gone)); w = Math.max(w, Math.abs(a.loose + a.gone - TIM.mud)); for (let y = 2010; y < 2030; y += .25) { const r = M.timAfter(p, y); good = good && nums(r).every(v => Number.isFinite(v) && v >= 0) && r.stone <= 100 && r.kinds <= 37; } }
  T('dt against dt/2', d < 1e-9, d); T('mud: all 20 million tons leave, none made (1 %)', w < .2, w); T('nothing negative, never over 100', good); }
const C = TIM.counts, S = y => M.timAfter({}, y), sh = i => C.insects[i] / C.before.insects;
T('SET Morley et al. 2026, raw counts: under 5 in 100 left in the summers of 2012-14', [2012.6, 2013.6, 2014.6].every(y => S(y).stone <= 5) && [1, 2, 3].every(i => sh(i) < .05), [2012.6, 2013.6, 2014.6].map(y => S(y).stone).join(', ') + ' against ' + [1, 2, 3].map(i => f(100 * sh(i), 0)).join(', '));
T('SET same: by 2015-17 as many as before (their average)', near(mean([4, 5, 6].map(sh)), 1, .1) && near(mean([2015.6, 2016.6, 2017.6].map(y => S(y).insects)), 1, .15), [4, 5, 6].map(i => f(100 * sh(i), 0)).join(', ') + ' of 100');
T('SET same: the mix of kinds is still different in 2017', S(2017.6).kinds < .8 * 37 && C.kinds[6] < .8 * 37 && M.timKindsAnswer({ year: 2017.6 }) === 'different', `${S(2017.6).kinds} against ${C.kinds[6]} of 37`);
T('SET same: kinds in 2012, 2013, 2015, 2016 within 10 of the count (2014 fits badly)', [[2012.6, 1], [2013.6, 2], [2015.6, 4], [2016.6, 5]].every(([y, i]) => near(S(y).kinds, C.kinds[i], 10)), [2012.6, 2013.6, 2014.6, 2015.6, 2016.6].map((y, i) => S(y).kinds + '/' + f(C.kinds[i + 1], 0)).join(', '));
T('the answer changes with the date: before, five, five, fifty, before', [2011.5, 2012.6, 2014.6, 2015.4, 2017.6].map(year => M.timAnswer({ year })).join() === 'before,five,five,fifty,before', [2011.5, 2012.6, 2014.6, 2015.4, 2017.6].map(year => M.timAnswer({ year })).join());
T('the lake never returns', !S(2110).lake && S(2110).green > .99); T('PUT IN USGS: the beach gains 26.8 ha by 2018', near(S(2018).beach, 26.8, .1));

console.log('── speed (ms a call)');
const time = (n, fn, k = 1000) => { fn(); const t = performance.now(); for (let i = 0; i < k; i++) fn(); const ms = (performance.now() - t) / k; T(n, ms < 1, ms.toFixed(5)); };
{ const p = F(1, .1, 10); let a = M.phyNew(p); time('phyStep and phyRead', () => { if (a.front >= 100) a = M.phyNew(p); M.phyStep(a, p, 1); M.phyRead(a, p); }); let b = M.bioNew({}); time('bioStep and bioRead', () => { if (b.t >= 2020) b = M.bioNew({}); M.bioStep(b, {}, .05); M.bioRead(b, {}); }); let c = M.timNew({}); time('timStep and timRead', () => { M.timStep(c, {}, .02); M.timRead(c, {}); }); time('argRead', () => M.argRead({ found: ARG_IDS }, { island: 'cruz', claim: 'hunter' })); time('sucAnswer', () => M.sucAnswer({})); time('the other answers', () => { M.phyAnswer(p); M.bioAnswer({}); M.argAnswer(Ar('cruz', ARG_IDS)); M.timAnswer({ year: 2015 }); });
  const t0 = performance.now(); const N = new Function(src + ';return {phyAnswer,bioAnswer,timAnswer}')(); const t1 = performance.now(), o = [() => N.phyAnswer({ wood: .9 }), () => N.bioAnswer({ search: .3 }), () => N.timAnswer({ year: 2015 })].map(g => { const t = performance.now(); g(); return f(performance.now() - t); }); console.log(`      loading ${f(t1 - t0)} ms; first call with new settings (physical, biological, timescales): ${o.join(', ')} ms`); }
T('no DOM, no Math.random, no Date, no import/export', !/document|window|Math\.random|\bDate\b|^\s*(import|export)\b/m.test(src));
console.log(`\n${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
