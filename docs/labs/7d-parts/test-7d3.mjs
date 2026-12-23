import fs from 'node:fs';
const src = fs.readFileSync(new URL('./model-7d3.js', import.meta.url), 'utf8');
const names = [...src.matchAll(/^(?:function|const|let) (\w+)/gm)].map(m => m[1]);
const M = new Function(src + `;return {${names.join(',')}}`)();
const { CYC, DEC, CAR, NIT, TOG } = M;
let ok = 0, bad = 0;
const T = (n, c, x = '') => { c ? ok++ : bad++; console.log(`${c ? 'pass' : 'FAIL'}  ${n}${x === '' ? '' : '  [' + x + ']'}`); };
const near = (a, b, tol) => Math.abs(a - b) <= tol, f = (x, d = 2) => (+x).toFixed(d);
const go = (s, st, p, len, dt) => { const n = Math.round(len / dt); for (let i = 0; i < n; i++) st(s, p, dt); return s; };
const nums = o => Object.values(o).flatMap(v => typeof v === 'number' ? [v] : v && typeof v === 'object' ? nums(v) : []);
const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
/* SET = the rate was chosen to meet the number; CHECK = it was not */
T('names: every one starts with its set-up', names.every(n => /^(nut|cyc|dec|car|nit|tog)/i.test(n)));

console.log('── cycling');
{ let w = 0, d = 0, fine = true, bal = 0;
  for (const cork of [true, false]) for (const living of [true, false]) for (const light of [0, .2, .5, 1]) for (const water of [0, 150, 300, 500]) {
    const p = { cork, living, light, water, seed: 3 }, a = go(M.cycNew(p), M.cycStep, p, 10, 1 / 60), b = go(M.cycNew(p), M.cycStep, p, 10, 1 / 120), r = M.cycRead(a);
    w = Math.max(w, ...Object.values(M.cycBooks(a, p)).map(Math.abs)); d = Math.max(d, Math.abs(r.plant - M.cycRead(b).plant)); fine = fine && nums(r).every(Number.isFinite) && [a.plant, a.dead, a.soil, a.co2, a.o2, a.water, a.foodSoil, a.foodDead, a.foodCompost].every(v => v >= -1e-12) && sum(r.atoms) === 200;
    if (cork) bal = Math.max(bal, Math.abs(r.change)); }
  T('atoms of C, O, H, N and grams close in all 64 settings', w < 1e-9, w); T('dt against dt/2 (g of plant)', d === 0, d); T('nothing negative; atoms always add up to 200', fine); T('corked: the balance never moves (g)', bal < 1e-9, bal); }
const cy = p => M.cycAfter(p);
{ const s = cy({}); T('living soil, light, 300 mL: 10 g grows to about 200 g; the bottle weighs 5,000 g', near(s.plant, 200, 20) && near(s.balance, 5000, .5), `${f(s.plant, 0)} g, ${f(s.balance, 1)} g, own carbon used ${f(s.turns, 1)} times`); }
T('baked soil: the plant cannot grow, it dwindles, and its leaves lie there', cy({ living: false }).plant < 1 && cy({ living: false }).dead > .7, `${f(cy({ living: false }).plant)} g plant, ${f(cy({ living: false }).dead)} g dry leaves`);
T('dark: the plant dies, the balance is the same', cy({ light: 0 }).plant < .1 && M.cycAnswer({ light: 0 }) === 'same');
T('more light, bigger plant', cy({ light: .3 }).plant < cy({ light: .5 }).plant && cy({ light: .5 }).plant < cy({ light: 1 }).plant, [0, .3, .5, 1].map(l => f(cy({ light: l }).plant, 0)).join(', '));
T('less water, smaller plant', cy({ water: 0 }).plant < cy({ water: 100 }).plant && cy({ water: 100 }).plant < cy({ water: 300 }).plant, [0, 100, 300, 500].map(w => f(cy({ water: w }).plant, 0)).join(', '));
T('answers: corked same, open less, open without water still less (the plant dries out)', M.cycAnswer({}) === 'same' && M.cycAnswer({ cork: false }) === 'less' && M.cycAnswer({ cork: false, water: 0, living: false, light: 0 }) === 'less', `open, no water, baked: ${f(cy({ cork: false, water: 0, living: false, light: 0 }).change, 1)} g`);
T('CHECK arithmetic: all the CO2 in the bottle\'s own air builds under 0.1 g of dry leaf', CYC.air * .0004 * 30.026 < .1, f(CYC.air * .0004 * 30.026, 3) + ' g');
{ const seen = new Set(); let same = true; for (let seed = 0; seed < 12; seed++) { const p = { seed }, a = M.cycNew(p), b = M.cycNew(p); for (let i = 0; i < 3650; i++) { M.cycStep(a, p, 1 / 365); seen.add(a.atom.place); } M.cycStep(b, p, 10); same = same && a.atom.place === b.atom.place && a.atom.hops === b.atom.hops; } T('marked atom visits air, plant, dead, fungus; repeats exactly; never leaves a corked bottle', ['air', 'plant', 'dead', 'fungus'].every(x => seen.has(x)) && !seen.has('room') && same); }
{ const p = { living: false, seed: 1 }, s = M.cycStep(M.cycNew(p), p, 10); T('baked: no atom ever reaches a fungus', ['dead', 'plant', 'air'].includes(s.atom.place), s.atom.place); }

console.log('── decomposers');
{ let w = 0, d = 0, fine = true;
  for (const holes of ['none', 'fine', 'coarse']) for (const baked of [true, false]) for (const damp of [0, .3, .7, 1]) for (const warm of [-5, 0, 1, 10, 30]) { const p = { holes, baked, damp, warm }, a = go(M.decNew(p), M.decStep, p, 24, .1), b = go(M.decNew(p), M.decStep, p, 24, .05), r = M.decRead(a, p);
    w = Math.max(w, ...Object.values(M.decBooks(a, p)).map(Math.abs)); d = Math.max(d, Math.abs(r.left - M.decRead(b, p).left), Math.abs(r.lost - M.decLostAt(p, 24))); fine = fine && nums(r).every(v => Number.isFinite(v) && v > -1e-12) && sum(r.pieces) === 100 && r.left <= 10; }
  T('leaf and gases close in all 120 settings (g)', w < 1e-9, w); T('dt against dt/2, and against the worked-out value (g)', d < 1e-9, d); T('nothing negative; pieces always 100', fine); }
const lost = (o, m = 12) => M.decLostAt({ holes: 'fine', baked: false, damp: .7, warm: 10, ...o }, m);
T('SET Garcia-Palacios et al. 2013: animals speed rotting by 27 %', near(lost({ holes: 'coarse' }) / lost({}), 1.27, .01), `${f(lost({}))} g and ${f(lost({ holes: 'coarse' }))} g gone in 12 months`);
T('SET red alder, W. Washington: 43-48 % left after a year', 10 - lost({ holes: 'coarse' }) > 4.3 && 10 - lost({ holes: 'coarse' }) < 4.85);
T('CHECK same study: 44-48 % still left after 3 years (ours within 3)', near(10 - lost({ holes: 'coarse' }, 36), 4.4, .3), f(10 - lost({ holes: 'coarse' }, 36)) + ' g');
T('SET Kammer & Hagedorn 2011: air gets 31 of the 39 parts traced (79 %)', near(DEC.gas, 31 / 39, .05));
T('PUT IN PMC4260126: 2.17 times faster for 10 C more', near(M.decWarmth(20) / M.decWarmth(10), 2.17, 1e-9));
T('bone dry, frozen, or baked and shut: nothing', lost({ damp: 0 }) === 0 && lost({ warm: 0 }) === 0 && lost({ warm: -5 }) === 0 && lost({ holes: 'none', baked: true }) === 0);
T('holes none and leaves not baked: they rot by what they brought in', near(lost({ holes: 'none' }), lost({}), 1e-12));
T('warmer is faster to 30 C; soaked is slower than damp', [1, 5, 10, 20, 30].every((x, i, a) => !i || lost({ warm: x }) > lost({ warm: a[i - 1] })) && lost({ damp: 1 }) < lost({ damp: .7 }) && lost({ damp: .3 }) < lost({ damp: .7 }));
T('answers: none; under 1 g (3 C, dryish); 1-3 g (2 C); about 4 g; big holes over 5 g; never all', M.decAnswer({ holes: 'none', baked: true, damp: .7, warm: 10 }) === 'none' && M.decAnswer({ holes: 'fine', damp: .08, warm: 3 }) === 'under1' && M.decAnswer({ holes: 'fine', damp: .7, warm: 2 }) === 'two' && M.decAnswer({ holes: 'coarse', damp: .7, warm: 10 }) === 'more' && M.decAnswer({ holes: 'fine', damp: .7, warm: 10 }) === 'four' && lost({ holes: 'coarse', warm: 30 }, 24) < 7);
{ const p = { holes: 'fine', damp: .7, warm: 10 }, r = M.decRead(M.decStep(M.decNew(p), p, 12), p); T('hood problem: 4 g gone, 3 g of it as gas, 1 g crumbs', near(r.gas, 3, .3) && near(r.crumbs, 1, .1), `${f(r.gas)} g, ${f(r.crumbs)} g, ${f(r.co2)} g of CO2`); }

console.log('── carbon');
{ let w = 0, d = 0, fine = true;
  for (const water of [-1, -.5, -.01, 0, .3]) for (const tules of [true, false]) { const p = { water, tules }, q = { water: .1, tules: true }, a = M.carNew(p), b = M.carNew(p); for (const [s, h] of [[a, .5], [b, .25]]) { go(s, M.carStep, p, 60, h); go(s, M.carStep, q, 30, h); go(s, M.carStep, p, 60, h); }
    w = Math.max(w, Math.abs(M.carBooks(a))); d = Math.max(d, Math.abs(M.carGround(a) - M.carGround(b))); fine = fine && nums(M.carRead(a, p)).every(Number.isFinite) && a.sunk >= 0 && a.fresh >= 0 && a.sunk <= CAR.peat; }
  T('carbon closes after drain-flood-drain in 10 settings (kg)', w < 1e-9, w); T('dt against dt/2 (m)', d < 1e-9, d); T('all numbers real, peat never below zero', fine); }
const D = { water: -1, tules: false }, sunk = y => -M.carChange(D, y);
T('SET Deverel & Leighton 2010, Bacon Island: 7.2 cm a year, 1926-58', near(100 * sunk(32) / 32, 7.2, .3), f(100 * sunk(32) / 32));
T('SET same: 2.9 cm a year, 1958-2006', near(100 * (sunk(80) - sunk(32)) / 48, 2.9, .2), f(100 * (sunk(80) - sunk(32)) / 48));
T('CHECK same: 2.2 cm a year, 1978-2006', near(100 * (sunk(80) - sunk(52)) / 28, 2.2, .25), f(100 * (sunk(80) - sunk(52)) / 28));
T('CHECK USGS: islands 9 to 26 ft below the sea; ours after 100 years', sunk(100) / .3048 > 9 && sunk(100) / .3048 < 26, f(sunk(100) / .3048, 1) + ' ft');
T('CHECK "up to 6 m" in 150 years', sunk(150) < 6 && sunk(150) > 4, f(sunk(150)) + ' m');
{ const s = M.carStep(M.carNew(D), D, 80), r = M.carRead(s, D); T('CHECK USGS: over 30 lb of carbon a day leaves an acre', near(r.lbAcreDay, 30, 6), f(r.lbAcreDay, 1)); T('SET same paper: 24 g of carbon per cm2 lost in 80 years', near(r.carbonOut / 10, 24, 1), f(r.carbonOut / 10, 1));
  const t = M.carGround(s); M.carStep(s, { water: .3, tules: false }, 50); T('drain, then flood without tules: sinking stops, ground does not come back', M.carGround(s) === t); M.carStep(s, { water: .3, tules: true }, 9); T('PUT IN Miller et al. 2008: 4 cm a year with tules', near((M.carGround(s) - t) / 9, .04, 1e-9)); }
T('deeper drains sink faster', M.carChange({ water: -1 }) < M.carChange({ water: -.5 }) && M.carChange({ water: -.5 }) < M.carChange({ water: -.1 }), [-1, -.5, -.1].map(w => f(M.carChange({ water: w }))).join(', '));
T('answers: drained 100 y house, flooded tules higher, flooded bare same, barely drained hand', M.carAnswer(D) === 'house' && M.carAnswer({ water: .3, tules: true }) === 'higher' && M.carAnswer({ water: 0, tules: false }) === 'same' && M.carAnswer({ water: -.01 }) === 'hand' && M.carAnswer({ water: -.1 }) === 'metre' && M.carAnswer(D, 10) === 'metre' && M.carAnswer(D, 0) === 'same');

console.log('── nitrogen');
{ let w = 0, d = 0, fine = true;
  for (const salmon of [0, .5, 1]) for (const bears of [true, false]) for (const tree of ['spruce', 'alder']) for (const dist of [0, 10, 25, 100]) { const p = { salmon, bears, tree, dist }, a = go(M.nitNew(p), M.nitStep, p, 100, .1), b = go(M.nitNew(p), M.nitStep, p, 100, .05), r = M.nitRead(a, p);
    w = Math.max(w, Math.abs(M.nitBooks(a))); d = Math.max(d, Math.abs(a.area - b.area)); fine = fine && nums(r).every(Number.isFinite) && a.rings.length === 130 && a.rings.every(x => x > 0) && sum(r.atoms) === 100 && near(2 * (a.pith + a.rings.reduce((x, y) => x + y, 0)), r.across, 1e-6); }
  T('salmon nitrogen closes in 48 settings', w < 1e-9, w); T('dt against dt/2 (mm2)', d === 0, d); T('130 rings, all above 0, that add up to the trunk; atoms always 100', fine); }
const near25 = [...Array(26)].map((_, d) => M.nitArrive({ salmon: 1, bears: true, dist: d })), mean = g => near25.reduce((a, x) => a + g(x), 0) / 26, no = M.nitGrowth(0, 'spruce');
T('SET Helfield & Naiman 2001: 24 % of spruce nitrogen from the sea within 25 m', near(100 * mean(x => M.nitSeaShare(x, 'spruce')), 24, 2), f(100 * mean(x => M.nitSeaShare(x, 'spruce')), 1));
T('CHECK same: all of it between 16 and 32 % within 25 m', near25.every(x => M.nitSeaShare(x, 'spruce') > .16 && M.nitSeaShare(x, 'spruce') < .32), f(100 * M.nitSeaShare(near25[0], 'spruce'), 0) + '-' + f(100 * M.nitSeaShare(near25[25], 'spruce'), 0));
T('SET same: 86 years to 50 cm with salmon, 307 without', near(Math.PI * 62500 / mean(x => M.nitGrowth(x, 'spruce')), 86, 8) && near(Math.PI * 62500 / no, 307, .01), f(Math.PI * 62500 / mean(x => M.nitGrowth(x, 'spruce')), 0) + ', ' + f(Math.PI * 62500 / no, 0));
T('SET same: over three times the growth within 25 m', mean(x => M.nitGrowth(x, 'spruce')) / no > 3, f(mean(x => M.nitGrowth(x, 'spruce')) / no));
T('CHECK same: some salmon nitrogen still at 100 m, little extra growth', M.nitSeaShare(M.nitArrive({ dist: 100 }), 'spruce') > .03 && M.nitGrowth(M.nitArrive({ dist: 100 }), 'spruce') / no < 1.3, `${f(100 * M.nitSeaShare(M.nitArrive({ dist: 100 }), 'spruce'), 0)} %, x${f(M.nitGrowth(M.nitArrive({ dist: 100 }), 'spruce') / no)}`);
{ const a = M.nitAtoms(1, 'alder'), b = M.nitAtoms(1, 'spruce', 50); T('PUT IN same: red alder 1 %; spruce 12 atoms of 50', a.sea === 1 && b.sea === 12); }
T('PUT IN Hilderbrand et al. 1999: bears bring 83-84 %; Quinn et al. 2009: 49 % of killed fish carried', NIT.byBears > .83 && NIT.byBears < .84 && NIT.carried === .49, JSON.stringify(M.nitFish({})));
const A = o => M.nitAnswer({ salmon: 1, bears: true, tree: 'spruce', dist: 10, ...o });
T('answers: wall slower; alder same; nothing changed same; no bears slower; far tree (100 m) hardly', A({ salmon: 0 }) === 'slower' && A({ salmon: 0, tree: 'alder' }) === 'same' && A({}) === 'same' && A({ bears: false }) === 'slower', 'at 100 m: ' + A({ salmon: 0, dist: 100 }));
T('salmon but no bears: gain only at the water\'s edge', M.nitGrowth(M.nitArrive({ bears: false, dist: 0 }), 'spruce') / no > 2 && M.nitGrowth(M.nitArrive({ bears: false, dist: 15 }), 'spruce') / no < 1.05, [0, 5, 15].map(d => 'x' + f(M.nitGrowth(M.nitArrive({ bears: false, dist: d }), 'spruce') / no)).join(', '));
{ const s = M.nitNew({ dist: 10 }), p = { salmon: 0, dist: 10 }; M.nitStep(s, p, 50); const r = s.rings; T('the core: rings before the wall are wider than rings after', r[29] > 1.8 * r[79], `${f(r[29])} mm, ${f(r[79])} mm`); T('no salmon at all, no sea nitrogen', M.nitSeaShare(0, 'spruce') === 0 && M.nitArrive({ salmon: 0, dist: 0 }) === 0); }

console.log('── together');
{ let w = 0, e = 0, d = 0, fine = true;
  for (const compost of [0, .5, 1]) for (const plants of [0, .5, 1]) for (const cloud of [0, .8]) for (const painted of [true, false]) for (const cooling of [true, false]) { const p = { compost, plants, cloud, painted, cooling }, a = go(M.togNew(p), M.togStep, p, 24, .1), b = go(M.togNew(p), M.togStep, p, 24, .05), r = M.togRead(a, p), k = M.togBooks(a);
    w = Math.max(w, Math.abs(k.C), Math.abs(k.O), Math.abs(k.H)); e = Math.max(e, Math.abs(k.E) / Math.max(1, a.light)); d = Math.max(d, Math.abs(r.oxygen - M.togRead(b, p).oxygen)); fine = fine && nums(r).every(Number.isFinite) && [a.co2, a.o2, a.compost, a.plant, a.leaf, a.concrete + 1e-6].every(v => v >= 0) && sum(r.atoms) === 200; }
  T('atoms of C, O and H close in 72 settings (kmol)', w < 1e-7, w); T('energy closes: light in = warmth out + stored (share)', e < 1e-9, e); T('dt against dt/2 (% oxygen)', d === 0, d); T('nothing negative; atoms always 200', fine);
  const kk = TOG.tick, p = {}, a = M.togAfter(p, 12).oxygen; TOG.tick = kk / 2; const s = M.togStep(M.togNew(p), p, 12), b = M.togRead(s, p).oxygen; TOG.tick = kk; T('half the inner step gives the same oxygen', near(a, b, .03), `${f(a, 3)}, ${f(b, 3)}`); }
const g = (p, m) => M.togAfter(p, m);
{ const r = g({}, 24); T('SET Severinghaus et al. 1994: 21 % to 14 % in 16 months', r.stop === 'oxygen' && near(r.t, 16, .5), f(r.t, 1) + ' months'); T('CHECK same (secondary source): 550 +- 38 kmol of CO2 went missing', near(r.oxygenLost, 550, 50), f(r.oxygenLost, 0)); T('CHECK same (secondary source): concrete took 750 +- 250 kmol', near(r.concrete, 750, 260), f(r.concrete, 0)); }
T('CHECK Nelson et al. 1996: 2,450 ppm in December 1991', near(g({}, 2.7).ppm, 2450, 600), f(g({}, 2.7).ppm, 0)); T('CHECK same: 1,050 ppm in June 1992', near(g({}, 8.7).ppm, 1050, 250), f(g({}, 8.7).ppm, 0));
T('SET biosphere2.org: plants ruined within 20 minutes of a power cut in full sun', near(M.togHotAfter({}), 20, .5), f(M.togHotAfter({}), 1) + ' min'); T('CHECK same site: the coolers can carry off all the sun and more', TOG.coolPeak > TOG.sunPeak);
T('more compost, less oxygen', g({ compost: 0 }, 16).oxygen > g({ compost: .5 }, 16).oxygen && g({ compost: .5 }, 16).oxygen > g({}, 16).oxygen, [0, .25, .5, .75, 1].map(c => f(g({ compost: c }, 16).oxygen, 1)).join(', '));
T('cloud lowers the oxygen faster; fewer plants too', g({ cloud: .8 }, 24).t < g({}, 24).t && g({ plants: .3 }, 24).t < g({}, 24).t + .01, `${f(g({ cloud: .8 }, 24).t, 1)}, ${f(g({ plants: .3 }, 24).t, 1)}, ${f(g({ plants: 0 }, 24).t, 1)} months`);
{ const a = g({ painted: true }, 16); T('painted: the concrete holds nothing and the air fills with carbon dioxide', near(a.concrete, 0, 1e-6) && a.co2Bad, `${f(a.oxygen, 1)} %, ${f(a.ppm, 0)} ppm; over 10,000 ppm at 3 months: ${g({ painted: true }, 3).co2Bad}`); }
T('nothing alive: the oxygen stays', near(g({ compost: 0, plants: 0 }, 24).oxygen, 20.9, .05));
T('answers', ['fourteen', 'same', 'lower', 'heat'].join() === [{}, { compost: 0 }, { compost: .5 }, { cooling: false }].map(p => M.togAnswer(p)).join(), [{}, { compost: 0 }, { compost: .5 }, { cooling: false }, { painted: true }, { plants: 0 }].map(p => M.togAnswer(p)).join());

console.log('── speed (ms a call)');
const time = (n, fn, k = 1000) => { fn(); const t = performance.now(); for (let i = 0; i < k; i++) fn(); const ms = (performance.now() - t) / k; T(n, ms < 1, ms.toFixed(5)); };
{ let s = M.cycNew({}); time('cycStep (a frame)', () => { if (s.t > 9) s = M.cycNew({}); M.cycStep(s, {}, 1 / 120); }); let n = M.nitNew({ dist: 5 }); time('nitStep', () => { if (n.t > 99) n = M.nitNew({ dist: 5 }); M.nitStep(n, { dist: 5 }, 1 / 24); }); let t = M.togNew({}); time('togStep', () => { if (t.stop) t = M.togNew({}); M.togStep(t, {}, 1 / 60); });
  time('all five answers', () => { M.cycAnswer({ cork: false }); M.decAnswer({ holes: 'fine' }); M.carAnswer(D); A({ salmon: 0 }); M.togAnswer({}); }); time('reads', () => { M.cycRead(s); M.togRead(t, {}); M.nitRead(n, {}); });
  const F = new Function(src + ';const o=[];for(const g of [()=>cycAnswer({cork:false}),()=>nitAnswer({salmon:0,dist:3}),()=>togAnswer({})]){const t=performance.now();g();o.push((performance.now()-t).toFixed(1))}return o')(); console.log('      first call with new settings (cycling, nitrogen, together), ms:', F.join(', ')); }
T('no DOM, no Math.random, no Date, no import/export', !/document|window|Math\.random|Date|^\s*(import|export)\b/m.test(src));
console.log(`\n${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
