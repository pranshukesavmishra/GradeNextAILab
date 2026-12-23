import fs from 'node:fs';
const src = fs.readFileSync(new URL('./model-7d2.js', import.meta.url), 'utf8');
const names = [...src.matchAll(/^(?:function|const|let) (\w+)/gm)].map(m => m[1]);
const M = new Function(src + `;return {${names.join(',')}}`)();
const { ROLES, WEB, TEN, PYR, LV_MEALS } = M;
let ok = 0, bad = 0;
const T = (n, c, x = '') => { c ? ok++ : bad++; console.log(`${c ? 'pass' : 'FAIL'}  ${n}${x === '' ? '' : '  [' + x + ']'}`); };
const near = (a, b, tol) => Math.abs(a - b) <= tol, f = (x, d = 2) => (+x).toFixed(d);
const run = (nw, st, p, T1, dt) => { const s = nw(p); for (let i = 0, n = Math.round(T1 / dt); i < n; i++) st(s, p, dt); return s; };
const flat = o => Object.values(o).flat().filter(v => typeof v === 'number');
console.log('names:', names.join(' '), '\n');

console.log('── roles');
const kinds = Object.keys(ROLES.kinds), R = (kind, light, food, bacteria) => ({ kind, light, food, bacteria });
{ let w = 0, sm = true, exact = true, dtE = 0;
  for (const k of kinds) for (const L of [0, .05, .1, .5, 1]) for (const fd of [false, true]) for (const b of [false, true]) {
    const p = R(k, L, fd, b), s = run(M.rolesNew, M.rolesStep, p, 30, .1), h = run(M.rolesNew, M.rolesStep, p, 30, .05);
    w = Math.max(w, Math.abs(M.rolesBooks(s))); dtE = Math.max(dtE, Math.abs(s.m - h.m)); sm = sm && s.m > 0 && s.m < 100; exact = exact && near(s.m, M.rolesMassAt(p, 30), 1e-6); }
  T('books close at every corner (g)', w < 1e-6, w); T('dt against dt/2 (g)', dtE < 1e-6, dtE); T('mass stays between 0 and 100 g', sm); T('stepped = worked out', exact); }
const m30 = (...a) => M.rolesMassAt(R(...a), 30);
T('seaweed in full light, unfed: 65 g', near(m30('seaweed', 1, false, false), 65, .1), f(m30('seaweed', 1, false, false)));
T('anemones in full light, unfed: 45 g', near(m30('anemone', 1, false, false), 45, .1), f(m30('anemone', 1, false, false)));
T('light does nothing for the animals', m30('anemone', 0, false) === m30('anemone', 1, false) && m30('urchin', 0, true) === m30('urchin', 1, true));
T('food does nothing for seaweed, kelp and dead kelp', ['seaweed', 'kelp', 'dead'].every(k => m30(k, .6, true, false) === m30(k, .6, false, false)));
T('bacteria change only the dead kelp', kinds.every(k => (m30(k, 1, false, true) === m30(k, 1, false, false)) === (k !== 'dead')));
T('answers: up, down, down, up, up, same, down', [M.rolesAnswer(R('seaweed', 1)), M.rolesAnswer(R('seaweed', 0)), M.rolesAnswer(R('anemone', 1)), M.rolesAnswer(R('anemone', 1, true)), M.rolesAnswer(R('urchin', 1, true)), M.rolesAnswer(R('dead', 1)), M.rolesAnswer(R('dead', 1, false, true))].join() === 'up,down,down,up,up,same,down');
for (const k of ['seaweed', 'kelp']) T(`${k}: at its break-even light the mass holds, answer "same"`, near(m30(k, M.rolesBreakEven(k)), 50, 1e-6) && M.rolesAnswer(R(k, M.rolesBreakEven(k))) === 'same', 'light ' + f(M.rolesBreakEven(k), 3));
{ let up = true; for (let i = 1; i <= 100; i++) up = up && M.rolesLightGain('seaweed', i / 100) > M.rolesLightGain('seaweed', (i - 1) / 100); T('more light never builds less; no light builds 0', up && M.rolesLightGain('seaweed', 0) === 0); }
{ const r = M.rolesRates(R('anemone', 1, true)), b = r.breath / (r.breath + r.net); T('PUBLISHED Edmunds 2007: breathing 47-90 % of what Corynactis spends', b > .47 && b < .90, f(100 * b, 0) + ' %'); }
{ const s = run(M.rolesNew, M.rolesStep, R('dead', 1, false, true), 10, .1); T('PUBLISHED Stuart et al. 1981: half the dead kelp gone in 240 h at 10 C', near(s.m / 50, .5, .02), f(100 * s.m / 50, 1) + ' %'); }
T('PUBLISHED (put in) Reed et al. 2008: giant kelp grows about 2 % a day', near(M.rolesRates(R('kelp', 1)).net, .02, 1e-9));
T('PUBLISHED (put in) Rennick et al. 2022: urchin eats 0.02 g kelp per g a day', M.rolesRates(R('urchin', 0, true)).food === .02);
T('PUBLISHED WAS abstract: seaweed growth stays under the tank record, 7.8 % a day', M.rolesRates(R('seaweed', 1)).net < .078, f(100 * M.rolesRates(R('seaweed', 1)).net) + ' %');

console.log('── web');
const W = { full: {}, noStar: { stars: false }, noOtter: { otters: false }, none: { stars: false, otters: false }, noUrchin: { urchins: false } };
const at = (p, y) => M.webAfter(p, y), web6 = (p, dt) => run(M.webNew, M.webStep, p, 6, dt);
{ let w = 0, d = 0, neg = true, fin = true;
  for (let i = 0; i < 16; i++) { const p = { stars: !!(i & 1), otters: !!(i & 2), urchins: !!(i & 4), kelp: !!(i & 8) }, a = web6(p, .01), b = web6(p, .005), c = web6(p, .05), k = M.webBooks(a), r = M.webRead(a, p);
    w = Math.max(w, Math.abs(k.kelp), Math.abs(k.urchins)); d = Math.max(d, ...a.y.slice(0, 6).map((v, j) => Math.max(Math.abs(v - b.y[j]), Math.abs(v - c.y[j])))); neg = neg && a.y.slice(0, 6).every(v => v > -1e-9) && r.kelp <= 60 && r.urchins <= 400; fin = fin && flat(r).every(Number.isFinite); }
  T('books close in all 16 settings (plants, urchins)', w < 1e-6, w); T('dt 0.05, 0.01 and 0.005 agree', d < 1e-3, d); T('never negative, kelp <= 60, urchins <= 400', neg); T('all read-outs are numbers', fin); }
{ const a = at(W.full, 6); T('nothing taken out: nothing changes in 6 years', near(a.kelp, a.kelp0, .01) && near(a.urchins, a.urchins0, .01), `kelp ${f(a.kelp, 1)}, urchins ${f(a.urchins, 1)}`); }
const row = p => [1, 2, 3, 6].map(y => `${y}y ${f(at(p, y).kelp, 0)}/${f(at(p, y).urchins, 0)}`).join(', ');
T('both urchin-eaters gone: forest lost', at(W.none, 3).kelp < 5 && M.webAnswer(W.none) === 'gone', row(W.none));
T('stars gone, otters stay: patches stand', at(W.noStar, 3).kelp > 15 && at(W.noStar, 6).kelp > 15 && M.webAnswer(W.noStar) === 'thinner', row(W.noStar));
T('otters gone, stars stay: about the same', M.webAnswer(W.noOtter) === 'same', row(W.noOtter));
T('urchins gone: thicker, otters hungry and fewer', M.webAnswer(W.noUrchin) === 'thicker' && at(W.noUrchin, 3).otterFed < .01 && at(W.noUrchin, 3).otters < 2.2, row(W.noUrchin));
T('order after 3 years: none < no stars < no otters < full < no urchins', at(W.none, 3).kelp < at(W.noStar, 3).kelp && at(W.noStar, 3).kelp < at(W.noOtter, 3).kelp && at(W.noOtter, 3).kelp < at(W.full, 3).kelp && at(W.full, 3).kelp < at(W.noUrchin, 3).kelp);
{ const s = web6(W.none, .01); s.t = 0; const p = { stars: false }; M.webStep(s, p, 6); T('otters put back on bare rock do not bring the forest back (Smith et al. 2021)', M.webRead(s, p).kelp < 5, f(M.webRead(s, p).kelp, 1));
  s.t = 0; M.webStep(s, {}, 6); T('stars back too: forest returns', M.webRead(s, {}).kelp > 40, f(M.webRead(s, {}).kelp, 1)); }
{ const s = web6(W.none, .01), p = { stars: false, otters: false, urchins: false }; s.t = 0; let y = 0; while (M.webRead(s, p).kelp < 25 && y < 6) { M.webStep(s, p, .02); y += .02; } T('PUBLISHED Williams et al. 2021: urchins out, forest back in about 6 months (within a factor of 2.5)', y > .3 && y < 1.3, f(y) + ' y'); }
T('PUBLISHED (rates were set to meet it) Rogers-Bennett & Catton 2019: urchins before, 0.0-1.7 per m2', at(W.full, 0).perM2 > 0 && at(W.full, 0).perM2 <= 1.7, f(at(W.full, 0).perM2));
T('PUBLISHED (set to meet it) same: urchins four years on, 9.2-24.1 per m2', at(W.none, 4).perM2 >= 9.2 && at(W.none, 4).perM2 <= 24.1, f(at(W.none, 4).perM2, 1));
T('PUBLISHED same: over 90 % of the kelp lost', at(W.none, 3).kelp < .1 * at(W.none, 3).kelp0, f(100 - 100 * at(W.none, 3).kelp / at(W.none, 3).kelp0, 0) + ' % lost');
{ const a = at(W.noStar, 0), b = at(W.noStar, 4); T('PUBLISHED (set to meet it) Smith et al. 2021: otters eat about 3 times as many urchins', near(b.eatenByOtters / a.eatenByOtters, 3, .6), f(b.eatenByOtters / a.eatenByOtters)); T('PUBLISHED (set to meet it) same (UCSC): otters 270 -> 432, x 1.6', near(b.otters / a.otters, 1.6, .15), f(b.otters / a.otters)); }
{ const d = at(W.full, 0).eatenByStars / 5 / 365; T('PUBLISHED Galloway et al. 2023: 0.05-0.3 urchins per star a day in the sea', d > .05 && d < .3, f(d)); }
T('cords run food -> eater; full web: 1 way to urchins, 2 to stars, 3 to otters', M.webLinks({}).length === 8 && M.webPaths('urchins') === 1 && M.webPaths('stars') === 2 && M.webPaths('otters') === 3);
T('urchins out: 1 way to stars, 2 to otters; both eaters out: 0 urchin-eaters', M.webPaths('stars', M.webLinks(W.noUrchin)) === 1 && M.webPaths('otters', M.webLinks(W.noUrchin)) === 2 && M.webUrchinEaters(W.none) === 0 && M.webUrchinEaters({}) === 2);

console.log('── levels');
T('you: seaweed 2, urchin 3, anchovy 4, salmon 5', LV_MEALS.you.map((_, i) => M.lvOf('you', i)).join() === '2,3,4,5');
T('whale 3, otter 3, salmon 4; the salmon feeds highest', M.levelsAnswer({}).id === 'salmon', JSON.stringify(M.levelsAnswer({}).levels));
T('all level 3: "same"; octopus otter and anchovy salmon: "tie"', M.levelsAnswer({ meals: { whale: 0, otter: 0, salmon: 1 } }).id === 'same' && M.levelsAnswer({ meals: { otter: 'octopus' } }).id === 'tie');
T('level = 1 + level of the food, on every ladder; bottom rung is 1', Object.keys(LV_MEALS).every(w => LV_MEALS[w].every((c, i) => { const L = M.lvLadder(w, i); return L[0].level === 1 && L.every((r, j) => !j || r.level === L[j - 1].level + 1); })));
T('PUBLISHED Pauly et al. 1998: blue whale 3.2', near(M.lvMixed([1], [2.2]), 3.2, .05));
T('PUBLISHED Pauly et al. 1998: sea otter 3.4 from its mixed diet', near(M.lvMixed([.80, .05, .05, .10], [2.2, 3.2, 2.7, 3.3]), 3.4, .05), f(M.lvMixed([.80, .05, .05, .10], [2.2, 3.2, 2.7, 3.3])));
T('PUBLISHED the ladder of one meal is within 0.5 of those (whale 3, otter 3)', near(M.lvOf('whale', 0), 3.2, .5) && near(M.lvOf('otter', 0), 3.4, .5));
T('PUBLISHED FishBase: Chinook salmon 4.4 +- 0.7', near(M.lvOf('salmon', 0), 4.4, .7), M.lvOf('salmon', 0));
T('PUBLISHED Bonhommeau et al. 2013: average person 2.21 = 79 % plants, 21 % plant-eaters', near(M.lvMixed([.79, .21], [1, 2]), 2.21, .005));
{ let good = true, mono = true, dt = 0; for (const who in LV_MEALS) LV_MEALS[who].forEach((_, meal) => { const p = { who, meal, sun: false }, g = M.levelsGoneDays(p), end = g[g.length - 1]; mono = mono && g.every((v, i) => !i || v > g[i - 1]);
    const s = M.levelsNew(p), q = M.levelsNew(p); for (let i = 0; i < g.length; i++) { while (s.t < g[i] - 1e-9) M.levelsStep(s, p, .5); good = good && s.left[i] < 1e-9 && (i + 1 >= g.length || s.left[i + 1] > .99); }
    for (let i = 0; i < 4 * end; i++) M.levelsStep(q, p, .25); dt = Math.max(dt, ...q.left); p.sun = true; M.levelsStep(q, p, end); good = good && q.left.every(v => near(v, 1, 1e-9)); });
  T('sun off: rungs empty in order from the bottom, all gone at the end; sun on: all back', good && mono && dt < 1e-9);
  const p = { who: 'you', meal: 2, sun: true }, s = M.levelsNew(p); M.levelsStep(s, p, 500); T('sun on: nothing changes', s.left.every(v => v === 1)); console.log('      days to empty, anchovy dinner:', M.levelsGoneDays(p).join(', ')); }

console.log('── ten');
const C = leaf => ({ animal: 'caterpillar', leaf }), B = leaf => ({ animal: 'chickadee', leaf });
{ let w = 0, g = true, d = 0, pos = true; for (const mk of [C, B]) for (let L = 0; L <= 200; L += 1) { const p = mk(L), s = run(M.tenNew, M.tenStep, p, 10, .1), h = run(M.tenNew, M.tenStep, p, 10, .05), q = M.tenGrains(p);
    w = Math.max(w, Math.abs(M.tenBooks(s)), Math.abs(TEN.body0 + s.growth - s.body)); d = Math.max(d, Math.abs(s.body - h.body)); pos = pos && s.body > -1e-9; g = g && q.droppings + q.warmth + q.growth === (L ? 100 : 0) && [q.droppings, q.warmth, q.growth, q.fromBody].every(v => Number.isInteger(v) && v >= 0); }
  T('in = droppings + warmth + growth at every leaf setting, both animals', w < 1e-9, w); T('grains are whole and always sum to 100', g); T('dt against dt/2', d < 1e-9, d); T('body never below zero', pos); }
T('PUBLISHED (from memory; set to meet it) Campbell Biology caterpillar: 100 -> 50, 33, 17', JSON.stringify(M.tenGrains(C(100))) === '{"droppings":50,"warmth":33,"growth":17,"fromBody":0,"unit":1}');
{ const m = TEN.measured, e = M.tenRates(C(150)); T('PUBLISHED Bailey & Singh 1977: measured budget closes within 1 %, growth 22.8 %', near((m.droppings + m.warmth + m.growth) / m.eaten, 1, .01) && near(m.growth / m.eaten, .228, .001), M.fwGrains([m.droppings, m.warmth, m.growth], 100).join(' / '));
  T('PUBLISHED same: growth 16.6-23.8 % holds for our well-fed caterpillar too', [100, 150, 200].every(L => { const g = M.tenRates(C(L)).growth / L; return g > .166 && g < .238; }), [100, 150, 200].map(L => f(100 * M.tenRates(C(L)).growth / L, 1)).join(', ')); }
T('too little leaf: it shrinks; more leaf never means less growth', M.tenRates(C(20)).growth < 0 && M.tenRates(C(0)).growth === -10 && M.tenRates(C(37.1)).growth > 0, 'breaks even at ' + f(M.tenBreakEven(), 1) + ' a day');
{ const g = M.tenGrains(B(100)); T('chickadee year: 23 / 76 / 1; a full bird leaves the rest', g.droppings === 23 && g.warmth === 76 && g.growth === 1 && near(M.tenRates(B(200)).uneaten, 100, 1e-9)); T('PUBLISHED (put in) Karasov 1990: birds take in 0.77 of insect food', near(1 - g.droppings / 100, .77, 1e-9)); }
T('answers: 17 at 100 and 200, none at 20 and 0, none for the bird', [C(100), C(200), C(20), C(0), B(100)].map(M.tenAnswer).join() === 'seventeen,seventeen,none,none,none');
{ const n = M.nestEaten(16); T('PUBLISHED Tallamy: one brood 6,240-9,120 caterpillars, 390-570 a day', n >= 6240 && n <= 9120 && M.nestRate(0) === 390 && M.nestRate(16) === 570, n); T('nest: none at day 0, never falls', M.nestEaten(0) === 0 && [...Array(16)].every((_, i) => M.nestEaten(i + 1) > M.nestEaten(i)));
  const s = run(M.tenNew, M.tenStep, { view: 'nest' }, 16, .1); T('nest stepped = worked out', near(s.caterpillars, n, 1e-6)); }
T('one tenth chain 10,000 -> 1,000 -> 100 -> 10', M.tenthChain(10000, 3).join() === '10000,1000,100,10');

console.log('── pyramid');
const P = (place, show, days) => ({ place, show, days });
{ const a = M.pyrTotals(P('channel', 'grams', 0)); T('PUBLISHED Harvey 1950: 4 g algae, about 21 g animals today', a.algae === 4 && near(a.animals, 21, .5), f(a.animals, 1)); const L = PYR.channel.levels, v = L.slice(1).reduce((s, l) => s + l.day, 0); T('Harvey 1950 (growth from memory): animals grow about 0.18 g a day', near(v, .18, .01), f(v, 3)); }
for (const pl of ['channel', 'springs']) { const c = M.pyrCrossDay(pl), t = c && M.pyrTotals(P(pl, 'grams', c)); T(`${pl}: crossing day`, pl === 'channel' ? c > 50 && c < 80 && near(t.algae, t.animals, 1e-9) : c === 0, f(c, 1)); }
{ const L = PYR.channel.levels, k = L[0].day; L[0].day = .5; const a = M.pyrCrossDay('channel'); L[0].day = .4; const b = M.pyrCrossDay('channel'); L[0].day = k; T('with Harvey\'s 0.4-0.5 g a day the crossing moves between these days', a < b, f(a, 0) + '-' + f(b, 0)); }
T('answers, Channel: 0 and 10 animals, 65 same, 365 algae; Springs always algae', [0, 10, 65, 365].map(d => M.pyramidAnswer(P('channel', 'grams', d))).join() === 'animals,animals,same,algae' && [0, 1, 365].every(d => M.pyramidAnswer(P('springs', 'grams', d)) === 'algae'));
{ let good = true; for (const pl of ['channel', 'springs']) for (let d = 1; d <= 365; d++) { const L = M.pyrLevels(P(pl, 'energy', d)); good = good && L.every((l, i) => !i || l.energy < L[i - 1].energy) && M.pyramidAnswer(P(pl, 'energy', d)) === 'algae'; } T('energy view is the right way up every day from 1 to 365, both places', good); T('energy view at day 0: nothing made yet, all zero, "same"', M.pyrLevels(P('channel', 'energy', 0)).every(l => l.energy === 0) && M.pyramidAnswer(P('channel', 'energy', 0)) === 'same'); }
T('PUBLISHED Odum 1957: 809 / 37 / 11 / 1.5 g', M.pyrLevels(P('springs', 'grams', 0)).map(l => l.grams).join() === '809,37,11,1.5');
T('PUBLISHED Odum 1957: 20,810 / 3,368 / 383 / 21 a year', M.pyrLevels(P('springs', 'energy', 365)).map(l => l.energy).join() === '20810,3368,383,21');
T('PUBLISHED Odum 1957: 16, 11 and 5 in 100 pass on', M.pyrPassedOn().map(v => Math.floor(100 * v)).join() === '16,11,5', M.pyrPassedOn().map(v => f(100 * v, 1)).join(', '));
T('PUBLISHED Odum 1957: taken in = made + left as warmth, 20,810 = 8,833 + 11,977 and 3,368 = 1,478 + 1,890', PYR.springs.levels[0].taken - PYR.springs.levels[0].made === 11977 && PYR.springs.levels[1].taken - PYR.springs.levels[1].made === 1890);
T('PUBLISHED McCauley et al. 2018: Channel open-water fish 1.8 g / zooplankton 1.5 g = 1.2', near(1.8 / PYR.channel.levels[1].stand, 1.2, .001));
T('100 days grow 45-50 g of algae, over 11 times what is there', M.pyrLevels(P('channel', 'grams', 100))[0].grown / 4 > 11, f(M.pyrLevels(P('channel', 'grams', 100))[0].grown, 1));
{ const s = run(M.pyramidNew, M.pyramidStep, P('channel', 'grams', 100), 400, .5); T('the clock stops at its mark', s.t === 100); }

console.log('── speed (ms a call)');
const time = (n, fn, k = 2000) => { fn(); const t = performance.now(); for (let i = 0; i < k; i++) fn(); const ms = (performance.now() - t) / k; T(n, ms < 1, ms.toFixed(5)); };
{ const s = M.webNew({}); time('webStep dt 0.01', () => { s.t = 0; M.webStep(s, W.none, .01); }); const r = M.rolesNew({}); time('rolesStep', () => { r.t = 0; M.rolesStep(r, R('seaweed', 1), .1); }); time('webAnswer', () => M.webAnswer(W.none)); time('webRead', () => M.webRead(s, {})); time('levelsAnswer', () => M.levelsAnswer({})); time('tenGrains', () => M.tenGrains(C(100))); time('pyramidAnswer', () => M.pyramidAnswer(P('channel', 'grams', 60)));
  const F = new Function(src + ';const t=performance.now();webBase();const a=performance.now();webAnswer({stars:false});return [a-t,performance.now()-a]')(); console.log('      first call only: webBase', f(F[0], 1), 'ms, webAnswer', f(F[1], 1), 'ms'); }
T('no DOM, no Math.random, no Date, no import/export', !/document|window|Math\.random|Date|^\s*(import|export)\b/m.test(src));
console.log(`\n${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
