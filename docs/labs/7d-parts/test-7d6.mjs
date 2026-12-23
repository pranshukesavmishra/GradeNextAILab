import fs from 'node:fs';
const src = fs.readFileSync(new URL('./model-7d6.js', import.meta.url), 'utf8');
const names = [...src.matchAll(/^(?:function|const|let) (\w+)/gm)].map(m => m[1]);
const M = new Function('"use strict";' + src + `;return {${names.join(',')}}`)();
const { SVC, THR, SOL, EVL, RIC } = M;
let ok = 0, bad = 0;
const T = (n, c, x = '') => { c ? ok++ : bad++; console.log(`${c ? 'pass' : 'FAIL'}  ${n}${x === '' ? '' : '  [' + x + ']'}`); };
const near = (a, b, tol) => Math.abs(a - b) <= tol, f = (x, d = 1) => (+x).toFixed(d);
const go = (s, st, p, len, dt) => { const n = Math.round(len / dt); for (let i = 0; i < n; i++) st(s, p, dt); return s; };
const nums = o => typeof o === 'number' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(nums) : [];
const good = o => nums(o).every(x => Number.isFinite(x) && x >= -1e-9), sum = a => a.reduce((x, y) => x + y, 0);
/* SET = a rate was chosen to meet it; PUT IN = the number itself is in the model; CHECK = neither */
T('names: every one starts with its set-up', names.every(n => /^(bd[A-Z]|svc|thr|sol|evl|ric)/i.test(n)));
T('no page, clock or loose chance', !/document|window|\bDate\b|Math\.random|Float(32|64)Array/.test(src.replace(/\/\*[\s\S]*?\*\//g, '')));

console.log('── services');
{ let d = 0, fine = true, used = new Set(); for (const bees of [0, 1]) for (const owls of [0, 1]) for (const roots of [0, 1]) for (const workers of [0, 80, 200]) for (const days of [14, 21, 28]) for (const by of [0, 1]) {
    const p = { bees, owls, roots, workers, days, traps: by, bags: by }, a = M.svcRead(go(M.svcNew(p), M.svcStep, p, 12, .1), p), b = M.svcRead(go(M.svcNew(p), M.svcStep, p, 12, .05), p); used.add(M.svcAnswer(p));
    d = Math.max(d, Math.abs(a.share - b.share), Math.abs(a.bankLost - b.bankLost), Math.abs(a.trapDays - b.trapDays)); fine = fine && good(a) && a.share <= 1 && a.gophers <= SVC.gopherMax && near(a.total, sum(a.bill.map(x => x.cost)), 1e-6); }
  T('every setting: nothing negative, never over a full crop, bill adds up', fine); T('dt against dt/2', d < 1e-9, d); T('answers used: same, fewer, less', used.size === 3, [...used]); }
{ const P = (o) => ({ bees: 1, owls: 1, roots: 1, ...o }), a = q => M.svcAfter(P(q));
  T('no bees, no workers: under half', M.svcAnswer(P({ bees: 0 })) === 'less', f(100 * a({ bees: 0 }).share) + ' % of a crop');
  T('CHECK UC trial 2015: our no-bee crop lies between bagged flowers (1.3/57) and blown pollen (17/57)', SVC.noBees > 1.3 / 57 && SVC.noBees < 17 / 57);
  T('taking out the owls or the roots does not change this year’s nuts', M.svcAnswer(P({ owls: 0, roots: 0 })) === 'same' && a({ owls: 0 }).gophers > a({}).gophers && a({ roots: 0 }).bankLost > a({}).bankLost);
  T('SET vineyards: with owls 38-52 % fewer', near(1 - a({}).gophers / a({ owls: 0 }).gophers, .45, .08), `${a({}).gophers} against ${a({ owls: 0 }).gophers} gophers`);
  T('PUT IN Micheli 2004: bare bank wears back 80-150 % faster', near(a({ roots: 0 }).bankLost / a({}).bankLost, 2.15, .01), `${f(a({}).bankLost, 2)} and ${f(a({ roots: 0 }).bankLost, 2)} m`);
  T('CHECK 84 to 190 people for 3 acres, by weeks of bloom', near(M.svcNeed() / 14, 189, 1) && near(M.svcNeed() / 28, 94.5, 1), f(M.svcNeed(), 0) + ' worker-days');
  T('100 workers: 2 weeks is not enough, 4 weeks is', M.svcAnswer(P({ bees: 0, workers: 100, days: 14 })) === 'fewer' && M.svcAnswer(P({ bees: 0, workers: 100, days: 28 })) === 'same');
  T('twice the workers, twice the flowers', near(a({ bees: 0, workers: 80, days: 14 }).brushed / a({ bees: 0, workers: 40, days: 14 }).brushed, 2, 1e-9));
  const h = a({ bees: 0, workers: 200, days: 14 }); T('brushing costs far more than the crop is worth', h.total > 20 * h.crop, `$${f(h.total, 0)} against $${f(h.crop, 0)}; rented hives $${a({}).total}`);
  T('traps hold gophers where owls would', near(a({ owls: 0, traps: 1 }).gophers, a({}).gophers, 1) && near(a({ roots: 0, bags: 1 }).bankLost, a({}).bankLost, 1e-9)); T('sheet’s problem: 3,500 ÷ 10 = 350 days', near(SVC.owlRodents / SVC.trapDay, 350, 5)); }

console.log('── threats');
{ /* their 37 canyons, Table 3: hectares, hectares of chaparral, years, hunt number, kinds counted */
  const can = [[102.77,67.83,50,1,6],[84.05,75.65,20,1,6],[53.76,40.32,34,1,6],[51.77,38.82,34,1,5],[33.14,16.57,14,1,6],[25.56,15.33,16,1,6],[17.92,10.75,14,1,5],[9.72,.49,79,1,0],[9.08,8.62,20,3,4],[8.66,1.73,58,1,0],[8.51,2.55,36,1,3],[8.4,4.37,31,1,3],[8.37,2.51,32,1,2],[8.07,1.31,74,1,2],[7.64,6.87,11,3,7],[7.51,6.38,18,1,5],[6.36,.95,56,1,1],[6.31,2.52,32,1,1],[6.23,5.61,11,3,6],[6.22,1.56,36,1,1],[6.11,2.14,37,1,2],[5.97,2.99,23,1,2],[5.08,1.52,22,2,3],[4.75,4.28,8,1,5],[4.74,2.37,19,1,3],[4.28,.43,86,1,0],[3.88,1.94,6,3,6],[3.61,1.81,20,1,2],[3.5,.25,77,1,0],[3.27,1.8,20,2,3],[2.14,1.6,60,2,1],[1.6,1.04,15,1,2],[1.41,1.27,55,1,0],[1.32,1.25,2,3,5],[1.2,.3,50,2,0],[1.1,.66,32,1,0]]; /* the 37th (0.4 ha) is left out, as the authors left it out */
  const e = can.map(([a, c, y, h, k]) => THR.a - THR.age * Math.log(y) + .56 * Math.log(c) + .79 * Math.log(a) + THR.hunt * h - k), m = sum(can.map(c => c[4])) / 36, r2 = 1 - sum(e.map(x => x * x)) / sum(can.map(c => (c[4] - m) ** 2));
  T('CHECK Soulé 1988: the equation against their 36 canyons (they give 0.90 adjusted)', can.length === 36 && near(r2, .9, .03), `R² ${f(r2, 2)}, usual miss ${f(Math.sqrt(sum(e.map(x => x * x)) / 36), 2)} kinds`);
  /* their worked example (4 ha: 5.41, 3.12, 1.56) comes out only if the chaparral term is left out; the canyons need it, so it stays in */
  T('CHECK their worked example, with the term they left out put back', [[5, 5.41], [25, 3.12], [75, 1.56]].every(([y, k]) => near(M.thrKinds(4, y, false) - .56 * Math.log(4), k, .015))); }
{ let mono = true, nest = true, fine = true, whole = true; for (let blocks = 1; blocks <= 10; blocks++) for (const strips of [false, true]) for (const cats of [false, true]) { const p = { blocks, strips, cats }; let last = 9; for (let y = 0; y <= 50; y++) { const r = M.thrAfter(p, y); if (r.kinds > last) mono = false; last = r.kinds; if (r.kinds > M.thrAfter({ blocks: 1, cats }, y).kinds) whole = false; r.patches.forEach(q => { for (let j = 1; j < 8; j++) if (q.has[j - 1] && !q.has[j]) nest = false; }); fine = fine && good(r) && r.patches.length === blocks && near(r.hectares * blocks, 100, 1e-9); } }
  T('birds only leave, never the wrong kind first', mono && nest); T('same land in every plan, nothing negative', fine); T('pieces never hold more kinds than the whole', whole); }
{ const K = (o, y) => M.thrAfter({ blocks: 10, strips: false, cats: true, ...o }, y);
  T('the day after, and after 1 year: no difference', [0, 1].every(y => M.thrAnswer({ blocks: 10, cats: true }, y) === 'same') && K({}, 1).kinds === 8);
  T('50 years: one block keeps more', M.thrAnswer({ blocks: 10, cats: true }) === 'A' && M.thrAnswer({ blocks: 10, cats: false }) === 'A', `one block ${K({ blocks: 1 }, 50).kinds} kinds; ten: ${K({}, 50).kinds} in all, ${f(K({}, 50).perPatch)} in each`);
  T('strips undo most of the harm', K({ strips: true }, 50).kinds === K({ blocks: 1 }, 50).kinds && M.thrAnswer({ blocks: 10, strips: true, cats: true }) === 'same');
  T('cats kept in: more kinds in each patch', K({ cats: false }, 50).perPatch > K({}, 50).perPatch + .5, `${f(K({}, 50).perPatch)} -> ${f(K({ cats: false }, 50).perPatch)}`);
  T('the wrentit is the last bird, the wrens of cactus and the gnatcatcher go first', K({}, 50).gone.slice(0, 2).join() === 'cactusWren,gnatcatcher' && K({}, 50).any[7]); }
T('one block is the same as itself', M.thrAnswer({ blocks: 1, cats: true }) === 'same');

console.log('── solutions');
{ const at = (p, y) => M.solAfter(p, y).foxes, R = SOL.real;
  T('SET recovery plan: 2006, about 207 to 264', at(R, 2006) > 150 && at(R, 2006) < 290, at(R, 2006)); T('SET California report: 497 grown foxes in 2008', near(at(R, 2008), 497, 100), at(R, 2008)); T('SET 1,302 in 2011', near(at(R, 2011), 1302, 250), at(R, 2011)); T('SET 1,437 in 2014, 1,354 in 2013: the model runs up to 17 % high', near(at(R, 2014), 1437, 250) && near(at(R, 2013), 1354, 250), at(R, 2014)); T('CHECK eagles gone by mid-2006', M.solAfter(R, 2007).eagles === 0 && M.solAfter(R, 2003).eagles > 0);
  T('nothing done: foxes die out in about 12 years (Roemer’s model said 12)', at({}, 2012) === 0 && at({}, 2006) > 0);
  T('release only: almost none', M.solAnswer({ pens: 2000 }) === 'none' && M.solAnswer({ pens: 2000 }, 2010) === 'none', at({ pens: 2000 }, 2010) + ' in 2010');
  T('pigs first, eagles left: gone sooner than with nothing done', at({ pigs: 2000 }, 2003) === 0 && at({}, 2003) > 10, `2002: ${at({ pigs: 2000 }, 2002)} against ${at({}, 2002)}`);
  T('pigs first, eagles two years later: too late, unless some foxes are safe in pens', at({ pigs: 2000, eagles: 2002 }, 2015) === 0 && at({ pigs: 2000, eagles: 2002, pens: 2000 }, 2015) > 1000);
  T('the real order: over 1,000 by 2012', M.solAnswer(R) === 'many'); T('eagles only, pigs left: foxes come back slower, eagles keep coming', at({ eagles: 2000 }, 2012) < at({ eagles: 2000, pigs: 2003 }, 2012) * 1.2 && M.solAfter({ eagles: 2000 }, 2015).eaglesMoved > M.solAfter({ eagles: 2000, pigs: 2003 }, 2015).eaglesMoved, `${at({ eagles: 2000 }, 2012)} and ${at({ eagles: 2000, pigs: 2003 }, 2012)}`);
  T('bald eagles, vaccine or land alone save none', ['bald', 'vaccine', 'land'].every(k => at({ [k]: 2000 }, 2013) === 0));
  let d = 0, fine = true, used = new Set(); const yr = [null, 2000, 2004, 2008]; for (const pens of yr) for (const eagles of yr) for (const pigs of yr) for (const bald of [null, 2000]) { const p = { pens, eagles, pigs, bald }, a = go(M.solNew(p), M.solStep, p, 15, .1), b = go(M.solNew(p), M.solStep, p, 15, .05); d = Math.max(d, Math.abs(a.fox - b.fox)); fine = fine && good(M.solRead(a, p)) && a.hist.every(h => h[1] <= SOL.room && h[2] <= SOL.eagle0 + .01 && h.every(x => x >= 0)); used.add(M.solAnswer(p)); }
  T('every order: nothing negative, never over the island’s room', fine); T('dt against dt/2', d < 1e-9, d); T('answers used', used.size === 4, [...used]);
  { const s = M.solNew({}); s.fox = 0; M.solStep(s, {}, 15); T('no foxes stay no foxes', s.fox === 0); }
  T('sheet’s problem: 1,302 - 55 = 1,247; 24 times', 1302 - 55 === 1247 && Math.round(1302 / 55) === 24); }

console.log('── evaluate');
{ const X = (e, harm, n = 1500) => M.evlMany({ choice: e ? 'truck' : 'none', every: e, harm }, n), risk = m => 1 - m.share;
  for (const e of [0, 13, 4, 2]) T(`SET Benson 2016: ${e ? 'one newcomer in ' + e + ' years' : 'none'}, no harm from close breeding`, near(risk(X(e, 'none')), EVL.risk[e], .045), `${f(100 * risk(X(e, 'none')))} against ${f(100 * EVL.risk[e])} in 100`);
  T('SET Benson 2016: full harm at once, 99.7 in 100 and 14.5 years', risk(X(0, 'now')) > .985 && near(X(0, 'now').goneBy, 14.5, 3), `${f(100 * risk(X(0, 'now')))}; year ${X(0, 'now').goneBy}`);
  T('SET variety kept: 43-46 % with none, 87-94 % with one in 2 years', near(X(0, 'none').variety, .445, .06) && near(X(2, 'none').variety, .905, .05), `${f(100 * X(0, 'none').variety, 0)} and ${f(100 * X(2, 'none').variety, 0)}`);
  T('harm that grows: cut off, most runs are lost; one in 2 years, nearly all kept', risk(X(0, 'grows')) > .85 && risk(X(2, 'grows')) < .15, `${f(100 * risk(X(0, 'grows')))} -> ${f(100 * risk(X(2, 'grows')))} in 100`);
  T('more newcomers, never worse', [0, 13, 4, 2, 1].every((e, i, a) => !i || risk(X(e, 'grows')) <= risk(X(a[i - 1], 'grows')) + .02), [0, 13, 4, 2, 1, .2].map(e => f(100 * risk(X(e, 'grows')))));
  T('answer: one every two years', M.evlAnswer({}) === 'two' && M.evlAnswer({ harm: 'none' }) === 'two', 'if the harm is already full: ' + M.evlAnswer({ harm: 'now' }));
  T('a bridge no lion uses is the same as nothing', JSON.stringify(M.evlMany({ choice: 'bridge', every: 0 }, 60).ends) === JSON.stringify(M.evlMany({ choice: 'none', every: 0 }, 60).ends));
  { const p = { choice: 'truck', every: 2 }, a = go(M.evlNew({ seed: 3 }), M.evlStep, p, 50, .1), b = go(M.evlNew({ seed: 3 }), M.evlStep, p, 50, .025), c = M.evlRun(p, 3); T('same seed, any frame rate, same lions', JSON.stringify(a.hist) === JSON.stringify(b.hist) && JSON.stringify(a.hist) === JSON.stringify(c.hist)); }
  let fine = true; for (let i = 1; i <= 200; i++) { const s = M.evlRun({ choice: 'bridge', every: 1 }, i), last = s.hist.findIndex(h => h[1] === 0); fine = fine && s.hist.length === 51 && s.hist.every(h => h[1] >= 0 && h[1] < 45 && h[2] > 0 && h[2] <= 1) && (last < 0 || s.hist.slice(last).every(h => h[1] === 0)) && s.lions.filter(x => x.home && x.f).length <= 6 && s.lions.filter(x => x.home && !x.f).length <= 2; }
  T('200 runs: at most 6 grown females and 2 grown males; none come back from nought', fine); { const s = M.evlNew({ seed: 1 }); T('15 lions at the start, 9 females and 6 males (Benson)', s.lions.length === 15 && s.lions.filter(x => x.f).length === 9); }
  const c = (choice, every) => M.evlCost({ choice, every }, 50); T('costs over 50 years', c('bridge', 2) === 114 && c('none') === 0 && near(c('truck', 2), .2, .01), `truck $${f(1e6 * c('truck', 2), 0)}`); T('sheet’s problem: 114 ÷ 75 = about 1.5', near(114 / 75, 1.52, .01));
  const perm = a => a.length < 2 ? [a] : a.flatMap((x, i) => perm([...a.slice(0, i), ...a.slice(i + 1)]).map(q => [x, ...q])), win = {}; for (const o of perm(['cost', 'helps', 'lasts', 'soon'])) { const s = ['none', 'bridge', 'tunnel', 'truck'].map(k => [k, M.evlScore({ choice: k, every: 2 }, o).total]).sort((a, b) => b[1] - a[1]), k = s[0][1] === s[1][1] ? 'tie' : s[0][0]; win[k] = (win[k] || 0) + 1; }
  T('no plan wins every order of the tests', Object.keys(win).filter(k => k !== 'tie').length >= 2 && !win.none, JSON.stringify(win)); }

console.log('── real');
{ let d = 0, fine = true; for (const fields of [0, 7, 20]) for (const depth of [0, 4, 15, 50]) for (const [start, end] of [[0, 43], [14, 28], [14, 37], [30, 30]]) for (const water of [undefined, 0, 6e5]) { const p = { fields, depth, start, end, water, money: water }, a = M.ricRead(go(M.ricNew(p), M.ricStep, p, 43, .1), p), b = M.ricRead(go(M.ricNew(p), M.ricStep, p, 43, .05), p); d = Math.max(d, Math.abs(a.birdDays.shore - b.birdDays.shore)); fine = fine && good([a.now, a.most, a.birdDays, a.plan.water, a.plan.cost]) && a.plan.fields <= fields && (water == null || (a.plan.water <= water + 1e-6 && a.plan.cost <= water + 1e-6)) && (fields * depth > 0 || a.birdDays.shore === 0); }
  T('every plan: nothing negative, never over the water or the money, no water no birds', fine); T('dt against dt/2', d === 0, d); }
{ const B = (p) => M.ricAfter({ fields: 20, depth: 5, start: 14, end: 30, ...p });
  T('answer: eight shallow fields', M.ricAnswer({}) === 'shallow'); T('one deep field against two of 20 cm: ' + M.ricAnswer({ split: 2 }), M.ricAnswer({ split: 2 }) === 'shallow'); T('no split at 40 cm: neither', M.ricAnswer({ split: 1 }) === 'neither'); T('same field twice: same', M.ricAnswer({ split: 1, deep: 5 }) === 'same');
  T('PUT IN Golet 2018: 20 waders a hectare; CHECK none at 40 cm', near(M.ricBirds(33, 1, 5).shore / RIC.ha, 20, .1) && M.ricBirds(33, 1, 40).shore === 0);
  T('deeper: fewer sandpipers, more ducks; cranes in between', B({ depth: 20 }).most.shore < B({}).most.shore / 3 && B({ depth: 20 }).most.duck > 3 * B({}).most.duck && B({ depth: 12 }).most.crane >= B({ depth: 20 }).most.crane); T('too deep is an empty mirror', sum(Object.values(B({ depth: 45 }).most)) === 0);
  T('PUT IN Dybala 2017: the most waders in March and April, few in May', M.ricBirds(34, 5, 5).shore > 1.8 * M.ricBirds(20, 5, 5).shore && M.ricBirds(43, 5, 5).shore < .1 * M.ricBirds(34, 5, 5).shore);
  T('drain by mid-March on time, mid-April late, May too late', [30, 36, 41].map(end => B({ end }).plan.planting).join() === 'on time,late,too late'); T('August: the rice is still standing', B({ start: 2, end: 20 }).plan.fields === 0 && B({ start: 2, end: 20 }).plan.held === 'rice still standing');
  T('half the depth, about twice the fields from the same water', (() => { const w = 4e5, a = B({ depth: 20, water: w, end: 18 }).plan.fields, b = B({ depth: 10, water: w, end: 18 }).plan.fields; return b >= 1.6 * a; })());
  T('sheet’s problem: 10,000 m² x 4 cm = 400 m³; 5 fields, 5 days', M.ricFill(4, 1) === 400 && 5 * M.ricFill(4, 1) / 400 === 5); T('twice the fields, twice the birds', near(B({ fields: 20 }).most.shore / B({ fields: 10 }).most.shore, 2, .01)); }

console.log('── speed');
{ const per = (n, fn) => { const a = performance.now(); for (let i = 0; i < n; i++) fn(i); return (performance.now() - a) / n; };
  const p = SOL.real, s = M.solNew(p), a = per(900, () => M.solStep(s, p, 1 / 60)), q = { bees: 0, workers: 90 }, z = M.svcNew(q), b = per(900, () => M.svcRead(M.svcStep(z, q, 1 / 60), q)), t = { blocks: 10, cats: true }, c = per(900, i => M.thrAfter(t, i / 18)), e = per(200, i => M.evlRun({ choice: 'truck', every: 2 }, i)), r = { fields: 20, depth: 5, start: 14, end: 30 }, y = M.ricNew(r), g = per(900, () => M.ricRead(M.ricStep(y, r, 1 / 20), r));
  T('a frame of any set-up, and one whole lion run, under 1 ms', [a, b, c, e, g].every(x => x < 1), [a, b, c, e, g].map(x => f(x, 3)) + ' ms'); }
console.log(`\n${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
