import fs from 'node:fs';
const src = fs.readFileSync(new URL('./model-7d4.js', import.meta.url), 'utf8');
const names = [...src.matchAll(/^(?:function|const|let) (\w+)/gm)].map(m => m[1]);
const M = new Function(src + `;return {${names.join(',')}}`)();
const { CMP, SYM, PAT, SHI, POP } = M;
let ok = 0, bad = 0;
const T = (n, c, x = '') => { c ? ok++ : bad++; console.log(`${c ? 'pass' : 'FAIL'}  ${n}${x === '' ? '' : '  [' + x + ']'}`); };
const near = (a, b, tol) => Math.abs(a - b) <= tol, f = (x, d = 1) => (+x).toFixed(d);
const go = (s, st, p, len, dt) => { const n = Math.round(len / dt); for (let i = 0; i < n; i++) st(s, p, dt); return s; };
const nums = o => Object.values(o).flatMap(v => typeof v === 'number' ? [v] : v && typeof v === 'object' ? nums(v) : []);
const sum = a => a.reduce((x, y) => x + y, 0), mean = a => sum(a) / a.length;
/* SET = a rate was chosen to meet it; PUT IN = the number itself is in the model; CHECK = neither */
T('names: every one starts with its set-up', names.every(n => /^(it[A-Z]|cmp|sym|pat|shi|pop)/i.test(n)));
const heights = [...Array(31)].map((_, i) => i / 10), bools = [false, true];

console.log('── compete');
{ let d = 0, whole = true, closed = new Set(), mono = true;
  for (const height of heights) for (const scraped of bools) for (const shade of bools) for (const snails of bools) { const p = { height, scraped, shade, snails }, a = go(M.cmpNew(p), M.cmpStep, p, 12, .1), b = go(M.cmpNew(p), M.cmpStep, p, 12, .05), r = M.cmpRead(a, p);
    d = Math.max(d, Math.abs(a.crowd - b.crowd), Math.abs(a.big - b.big)); closed.add(M.cmpAnswer(p)); whole = whole && r.littles + sum(Object.values(r.died)) === CMP.little && r.bigs <= CMP.big && r.littles + r.bigs <= CMP.places && nums(r).every(Number.isFinite);
    const s = M.cmpNew(p); let L = 40, B = 60; for (let m = 0; m < 12; m++) { M.cmpStep(s, p, 1); const q = M.cmpRead(s, p); mono = mono && q.littles <= L && q.bigs <= B; L = q.littles; B = q.bigs; } }
  T('alive + dead = 40 little ones, at every setting', whole); T('dt against dt/2', d === 0, d); T('no barnacle comes back to life', mono); T('answers used', [...closed].every(x => ['alive', 'crowded', 'dried'].includes(x)), [...closed].join()); }
const C = (height, o) => M.cmpAfter({ height, ...o });
/* Connell 1961, Table VII, five areas less the tide pool, caged and open */
const withB = [73, 90, 62, 98, 89, 82, 50, 90], noB = [25, 47, 28, 9, 6, 23, 25, 35];
T('SET Connell 1961: beside big ones 79 in 100 die in a year', near(100 * (1 - C(1).littleShare), mean(withB), 2), `${f(100 * (1 - C(1).littleShare))} against ${f(mean(withB))}`);
T('SET Connell 1961: without them 25 in 100', near(100 * (1 - C(1, { scraped: true }).littleShare), mean(noB), 1), `${f(100 * (1 - C(1, { scraped: true }).littleShare))} against ${f(mean(noB))}`);
T('SET Connell 1961: near the top, big ones there or not, 1 of 28 dies', near(C(2.57).littleShare, 27 / 28, .05), f(100 * (1 - C(2.57).littleShare)) + ' in 100');
{ const r = C(1).died, c = r.over + r.lifted + r.crushed; T('CHECK Connell 1961: 62 to 100 of 100 deaths are crowding (38 unknown)', c / (c + r.other) > .62, f(100 * c / (c + r.other), 0)); T('CHECK Wethey 1984: growing over is the commonest crowding death', r.over > r.lifted && r.over > r.crushed); }
{ const p = { height: 1 }, r = M.cmpRead(M.cmpStep(M.cmpNew(p), p, 145 / 30.42), p); T('SET Connell 1961: 4.24 and 4.83 mm on 3 November', near(r.sizeLittle, 4.24, .05) && near(r.sizeBig, 4.83, .1), `${f(r.sizeLittle, 2)}, ${f(r.sizeBig, 2)}`); }
{ const b = C(2.57), z = C(2.57, { shade: true }); T('CHECK Wethey 1984: high up, sun kills the big ones; under a roof they live and crowd the little ones', b.bigs < 6 && z.bigs > 30 && z.littles < .5 * b.littles, `sun ${b.bigs} big ${b.littles} little; roof ${z.bigs} big ${z.littles} little`); }
T('CHECK Connell 1961: low down, snails help the little ones a little', C(1, { snails: true }).littles > C(1).littles && C(1, { snails: true }).bigs < C(1).bigs, `${C(1).littles} -> ${C(1, { snails: true }).littles}`);
T('scraping high up in the sun changes nearly nothing', Math.abs(C(2.6, { scraped: true }).littles - C(2.6).littles) <= 2);
{ const b = M.cmpBands(); T('untouched rock: big ones below, little ones above, whole numbers', b.slice(0, 9).every(x => x.big > x.little) && b.slice(10).every(x => x.little > x.big) && b.every(x => Number.isInteger(x.big) && Number.isInteger(x.little) && x.big + x.little <= 100), b.map(x => x.big + '/' + x.little).join(' ')); }
T('answers: low scraped alive, low left crowded, high shaded crowded, very top dried', [{ height: .5, scraped: true }, { height: .5 }, { height: 2.6, shade: true }, { height: 3 }, { height: 2.6 }].map(M.cmpAnswer).join() === 'alive,crowded,crowded,dried,alive');

console.log('── symbiosis');
{ const S = (guest, load) => M.symRead(go(M.symNew({}), M.symStep, { guest, load }, 10, .1), { guest, load }); let d = 0; for (const g of ['lichen', 'mistletoe', 'fungus']) for (let l = 0; l <= 6; l++) d = Math.max(d, Math.abs(S(g, l).left - go(M.symNew({}), M.symStep, { guest: g, load: l }, 10, .05).left)); T('dt against dt/2', d < 1e-9, d);
  T('lichen: no difference at all', S('lichen').difference === 0 && S('lichen').treeSign === '0');
  T('PUT IN Forest Service: thickening 100, 100, 100, 98, 86, 73, 50 % for load 0-6', [0, 1, 2, 3, 4, 5, 6].every(l => near((S('mistletoe', l).right - 8) / (S('mistletoe', l).left - 8), SYM.mistletoe[l], 1e-9)), `load 6: ${f(S('mistletoe', 6).left)} and ${f(S('mistletoe', 6).right)} cm`);
  T('PUT IN Briscoe 1959: over 13 times the growth with root fungus', near((S('fungus').right - 8) / (S('fungus').left - 8), 13, 1e-6), `${f(S('fungus').left)} and ${f(S('fungus').right)} cm`);
  T('at year 0 the twins are equal', M.symRead(M.symNew({}), { guest: 'fungus' }).difference === 0);
  T('answers: same, bigger, same (light), smaller', [['lichen'], ['mistletoe', 6], ['mistletoe', 2], ['fungus'], ['mistletoe', 4]].map(([guest, load]) => M.symAnswer({ guest, load })).join() === 'same,bigger,same,smaller,bigger');
  T('signs agree with the tape', ['lichen', 'mistletoe', 'fungus'].every(g => [0, 2, 3, 4, 6].every(l => { const r = S(g, l), a = M.symAnswer({ guest: g, load: l }); return (r.treeSign === '0') === (a === 'same') && (r.treeSign === '-') === (a === 'bigger'); }))); }

console.log('── pattern');
{ let good = true, d = true, closed = new Set();
  for (const side of ['tree', 'coral']) for (let g = 0; g <= 45; g++) for (const enemy of bools) { const p = { side, guards: g / 45, enemy }, a = go(M.patNew(p), M.patStep, p, 1, .05), r = M.patRead(a, p), c = M.patCount(p); closed.add(M.patAnswer(p)); good = good && r.hosts.length === 45 && r.hit === c.hit && r.hitGuarded === c.hitGuarded && r.guarded === g && r.hosts.filter(h => h.guard).length === g && (enemy || r.hit === 0);
    let was = 0; const s = M.patNew(p); for (let i = 0; i < 20; i++) { M.patStep(s, p, .05); const n = M.patRead(s, p).hit; d = d && n >= was; was = n; } }
  T('whole hosts at all 184 settings; no enemy, none attacked', good); T('attacks only add up', d); T('answers used; never "all"', !closed.has('all'), [...closed].join()); }
const Q = (side, guards, enemy = true) => M.patCount({ side, guards, enemy }).hit;
T('PUT IN McKeon & Moore 2014: 8 of 45 with crabs, 29 of 45 without; crabs saved 21', Q('coral', 1) === 8 && Q('coral', 0) === 29);
T('PUT IN Janzen 1967: insects at night on 13 of 100 shoots with ants, 59 without', Q('tree', 1) === 6 && Q('tree', 0) === 26, `${Q('tree', 1)} and ${Q('tree', 0)} of 45`);
{ const A = g => M.patRead({ t: 1 }, { side: 'tree', guards: g, enemy: true }).alive; T('PUT IN Janzen 1967: ten months on, 91 of 100 alive with ants, 60 without', A(1) === 41 && A(0) === 27, `${A(1)} and ${A(0)} of 45`); }
T('the same pattern on both sides: guards cut the attacks to under a third', Q('coral', 1) / Q('coral', 0) < 1 / 3 && Q('tree', 1) / Q('tree', 0) < 1 / 3);
T('more guards, never more attacks', ['tree', 'coral'].every(s => [...Array(45)].every((_, i) => Q(s, (i + 1) / 45) <= Q(s, i / 45) + 1)));

console.log('── shift');
{ let d = 0, good = true, closed = new Set(); for (const where of ['open', 'under']) for (const cut of ['none', 'tree', 'cactus']) for (const cutYear of [0, 5, 30, 60, 120]) for (const rain of ['dry', 'usual', 'wet']) { const p = { where, cut, cutYear, rain }, a = go(M.shiNew(p), M.shiStep, p, 120, .25), b = go(M.shiNew(p), M.shiStep, p, 120, .125), r = M.shiRead(a, p); d = Math.max(d, Math.abs(a.deadWood - b.deadWood), Math.abs(a.seeds - b.seeds)); closed.add(M.shiAnswer(p)); good = good && nums(r).every(Number.isFinite) && r.deadBranches >= 0 && r.deadBranches <= 40 && r.cactusToTree <= 0 && r.treeToCactus >= 0; }
  T('dt against dt/2', d === 0, d); T('numbers in range; the cactus never helps the tree', good); T('answers used; never "better"', !closed.has('better'), [...closed].join()); }
const V = (p, y) => M.shiAfter({ where: 'under', cut: 'none', cutYear: 0, rain: 'usual', ...p }, y);
T('SET Turner et al. 1966: after a year none left in the open, 35 of 100 in shade', V({ where: 'open' }, 1).seedlings === 0 && V({}, 1).seedlings === 35);
T('PUT IN Saguaro National Park: 7 cm at 10 years, 1.3 m at 30, 3.8 m at 50, 9.4 m at 100', near(M.shiHeight(10), .07, .001) && near(M.shiHeight(30), 1.28, .01) && near(M.shiHeight(50), 3.78, .01) && near(M.shiHeight(100), 9.41, .01));
{ const mid = [[35, 1.826], [45, 3.101], [55, 4.449], [75, 6.932], [95, 8.965], [115, 10.614]]; T('CHECK same table: heights between the points used, within 2 %', mid.every(([a, h]) => near(M.shiHeight(a) / h, 1, .021)), mid.map(([a, h]) => f(M.shiHeight(a), 2)).join(', ')); }
T('CHECK NPS: about 2 feet tall between 20 and 40 years', M.shiHeight(20) < .61 && M.shiHeight(40) > .61);
T('CHECK McAuliffe 1984 (direction only): more dead branches beside a cactus', V({}, 100).deadBranches > 2 * V({ where: 'open' }, 100).deadBranches, `${V({}, 100).deadBranches} against ${V({ where: 'open' }, 100).deadBranches} of 40`);
T('the cactus passes the tree', M.shiCrossAge() > 50 && M.shiCrossAge() < 60, 'age ' + f(M.shiCrossAge()));
T('tree cut in year 5: the cactus dies; in year 60: it lives', !V({ cut: 'tree', cutYear: 5 }, 100).cactusUp && V({ cut: 'tree', cutYear: 60 }, 100).cactusUp);
T('dry years are worse for the tree, wet years milder', V({ rain: 'dry' }, 100).deadWood > V({}, 100).deadWood && V({}, 100).deadWood > V({ rain: 'wet' }, 100).deadWood, ['dry', 'usual', 'wet'].map(r => V({ rain: r }, 100).deadBranches).join(', '));
T('answers: under worse, open same, cactus gone at 30 same, tree gone cut', [{ where: 'under' }, { where: 'open' }, { where: 'under', cut: 'cactus', cutYear: 30 }, { where: 'under', cut: 'tree', cutYear: 60 }].map(p => M.shiAnswer(p)).join() === 'worse,same,same,cut');

console.log('── populations (counts, not a model)');
{ const H = POP.hares; T('ten springs in every square; the curve passes through each count', Object.keys(H).every(k => H[k].length === 10 && H[k].every((v, i) => M.popAt(1987 + i)[k] === v)));
  let whole = true; for (let y = 1987; y <= 1996; y += .01) whole = whole && nums(M.popAt(y)).slice(1).every(v => Number.isInteger(v) && v >= 0); T('whole hares and whole lynx on every day', whole);
  T('all four squares crash, so every answer is "crash"', bools.every(fence => bools.every(food => M.popAnswer({ fence, food }) === 'crash')), Object.keys(H).map(k => { const c = M.popCrash(k); return `${k} ${c.peak} (${c.peakYear}) -> ${c.low} (${c.lowYear})`; }).join('; '));
  const c = M.popCrash('both'), n = M.popCrash('none'); T('fence and food: most hares through the fall, and it falls last', H.both[5] > 4 * H.food[5] && H.both[5] > H.fence[5] && H.both[6] > 7 * H.food[6]);
  T('CHECK book text against the bars: fence 180 -> 20, food 660, both 610 -> 100 (within 15 %)', near(M.popCrash('fence').peak, 180, 27) && near(M.popCrash('fence').low, 20, 3) && near(M.popCrash('food').peak, 660, 99) && near(c.peak, 610, 92) && near(c.low, 100, 15));
  const R = (k, ctl) => mean(H[k].slice(1).map((v, i) => v / POP[ctl][i + 1])); console.log('      average times the untouched squares, 1988-96, spring counts: fence', f(R('fence', 'controls')), 'food', f(R('food', 'controls')), 'both', f(R('both', 'controls')), '(the book, all seasons: 2.0, 3.1, 9.7)');
  T('CHECK book: both together beat food alone, food beats the fence', R('both', 'controls') > R('food', 'controls') && R('food', 'controls') > R('fence', 'controls'));
  const L = POP.lynx, i = L.indexOf(Math.max(...L)), j = POP.valley.indexOf(Math.max(...POP.valley)); T('CHECK O\'Donoghue et al. 1997: lynx peak one winter after the hares, 17 -> 2.3, 7.5 times', i - j === 1 && near(Math.max(...L) / Math.min(...L), 7.5, .1)); }
T('the clock stops in 1996', go(M.popNew({}), M.popStep, {}, 20, .1).t === 1996);

console.log('── speed (ms a call)');
const time = (n, fn, k = 1000) => { fn(); const t = performance.now(); for (let i = 0; i < k; i++) fn(); const ms = (performance.now() - t) / k; T(n, ms < 1, ms.toFixed(5)); };
{ let s = M.cmpNew({ height: 1 }); time('cmpStep and cmpRead', () => { if (s.t > 11) s = M.cmpNew({ height: 1 }); M.cmpStep(s, { height: 1 }, .02); M.cmpRead(s, { height: 1 }); }); let q = M.shiNew({}); time('shiStep', () => { if (q.t > 119) q = M.shiNew({}); M.shiStep(q, {}, .1); }); time('patRead', () => M.patRead({ t: .5 }, { side: 'coral', guards: .5 })); time('popAt', () => M.popAt(1990.3)); time('all answers', () => { M.cmpAnswer({ height: 1 }); M.symAnswer({ guest: 'lichen' }); M.patAnswer({ side: 'coral', guards: .2 }); M.shiAnswer({ where: 'under' }); M.popAnswer({ fence: true }); });
  const F = new Function(src + ';const o=[];for(const g of [()=>cmpBands(),()=>cmpAnswer({height:1.11}),()=>shiAnswer({where:"under"})]){const t=performance.now();g();o.push((performance.now()-t).toFixed(1))}return o')(); console.log('      first call only (cmpBands, cmpAnswer, shiAnswer), ms:', F.join(', ')); }
T('no DOM, no Math.random, no Date, no import/export', !/document|window|Math\.random|Date|^\s*(import|export)\b/m.test(src));
console.log(`\n${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
