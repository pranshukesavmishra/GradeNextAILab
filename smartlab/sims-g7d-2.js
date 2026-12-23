/* ============================================================
   GRADE 7 · UNIT D · MATTER AND ENERGY IN ECOSYSTEMS
   7D-2  Food Webs and Energy Flow
   (D2.1 Producers, consumers and decomposers · D2.2 From food chain to food web · D2.3 Trophic levels ·
    D2.4 Why energy decreases at each level · D2.5 Reading an energy pyramid)

   Five experiments, drawn in GL3 with the living things of a3-g7d.js:
     roles    a clear dome on the floor of a kelp forest: who lives on light, who must eat, who clears up
     web      a bay of kelp, urchins, stars and otters: lift one out and see what falls
     levels   four eaters on a pier, and the ladder of meals under each
     ten      a caterpillar's food sorted into 100 grains; five chicks and 7,680 caterpillars
     pyramid  one square metre of the English Channel or Silver Springs, in cubes, today and over a year
   The models come first and load without a page (the tests run them in a bare VM); only the drawing uses window.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
/* 7D-2 Food Webs and Energy Flow: the model. Plain functions, no drawing.
   Every state is a plain object; xStep changes it and gives it back. Numbers marked "estimate" have no source. */

/* ───────────── small helpers ───────────── */
function fwClamp(x, a, b) { return x < a ? a : x > b ? b : x; }
/* Share n whole grains out so that they always add up to n (biggest left-over parts get the spare grains). */
function fwGrains(parts, n) {
  const tot = parts.reduce((a, b) => a + Math.max(0, b), 0);
  if (!(tot > 0)) return parts.map(() => 0);
  const ex = parts.map(v => Math.max(0, v) / tot * n), out = ex.map(v => Math.floor(v + 1e-9));
  let left = n - out.reduce((a, b) => a + b, 0);
  const ord = ex.map((v, i) => [v - out[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0; left > 0; k++, left--) out[ord[k % ord.length][1]]++;
  return out;
}

/* ═════════════ D2.1 roles ═════════════ unit: days, grams (mass with its own water)
   p = { kind:'seaweed'|'kelp'|'anemone'|'urchin'|'dead', light:0..1, food:bool, bacteria:bool }
   light: most it can build from light, share of its mass a day; half: how soon more light stops helping.
   rest: burned just to stay alive. eats: share of its mass eaten a day; drop: share of food that falls out as
   droppings; work: share of food burned while eating, digesting and moving. */
const ROLES = {
  days: 30, m0: 50,
  kinds: {
    /* +30 % in 30 days = the sheet's 50 g -> 65 g: estimate for a dim sea floor. Tanks in full summer sun reach
       7.8 % a day (Chondracanthus, Manchester WA; WAS abstract 34746), so this is well inside what is possible. */
    seaweed: { name: 'red seaweed', role: 'producer', net: Math.log(65 / 50) / 30, rest: 0.0035, half: 0.30, eats: 0, drop: 0, work: 0, rot: 0 },
    /* giant kelp grows about 2 % a day (Reed, Rassweiler & Arkema 2008, Ecology 89:2493). rest: estimate */
    kelp: { name: 'piece of giant kelp', role: 'producer', net: 0.02, rest: 0.005, half: 0.50, eats: 0, drop: 0, work: 0, rot: 0 },
    /* 50 g -> 45 g unfed in 30 days: estimate. Fed: breathing takes 47-90 % and growth 13-47 % of what it spends
       (Edmunds 2007, Marine Biology 150:783) */
    anemone: { name: 'strawberry anemones', role: 'consumer', net: 0, rest: Math.log(50 / 45) / 30, half: 1, eats: 0.010, drop: 0.20, work: 0.20, rot: 0 },
    /* eats 0.02 g of kelp per g of urchin a day (Rennick et al. 2022, Ecology e3673). Split of it: estimate */
    urchin: { name: 'purple urchin', role: 'consumer', net: 0, rest: 0.002, half: 1, eats: 0.020, drop: 0.40, work: 0.35, rot: 0 },
    /* kelp crumbs at 10 C: half gone in 240 h (Stuart, Lucas & Newell 1981, MEPS 4:337); losses in sterile water
       "small": 0.1 % a day here, estimate. Whole blades on the sea bed are slower: 0.74 % a day (PLOS Biol 2022, e3001702) */
    dead: { name: 'chopped dead kelp', role: 'dead', net: 0, rest: 0, half: 1, eats: 0, drop: 0, work: 0, rot: Math.LN2 / 10, leak: 0.001 },
  },
};
/* "More light helps a seaweed build more, but each extra bit of light helps less." */
function rolesLightGain(kind, light) {
  const k = ROLES.kinds[kind]; if (!k || !(k.net > 0)) return 0;
  const L = fwClamp(+light || 0, 0, 1);
  return (k.net + k.rest) * (1 - Math.exp(-L / k.half)) / (1 - Math.exp(-1 / k.half));
}
/* "Only animals eat what you give them; a seaweed leaves the shrimp lying there." Shares of its mass a day. */
function rolesRates(p) {
  const k = ROLES.kinds[p.kind], eat = p.food && k.eats > 0 ? k.eats : 0;
  const r = { light: rolesLightGain(p.kind, p.light), food: eat, breath: k.rest + k.work * eat, droppings: k.drop * eat,
    rot: k.role === 'dead' ? (p.bacteria ? k.rot : 0) + k.leak : 0 };
  r.net = r.light + r.food - r.breath - r.droppings - r.rot;
  return r;
}
function rolesNew(p) {
  return { t: 0, m0: ROLES.m0, m: ROLES.m0, light: 0, food: 0, breath: 0, droppings: 0, rot: 0 };
}
/* "What it gains from light and food, less what it burns and drops, is how much heavier it gets." (exact, any dt) */
function rolesStep(s, p, dt) {
  dt = Math.min(dt, ROLES.days - s.t); if (!(dt > 0)) return s;
  const r = rolesRates(p), x = r.net * dt, area = s.m * (Math.abs(x) < 1e-9 ? dt : Math.expm1(x) / r.net);
  s.light += r.light * area; s.food += r.food * area; s.breath += r.breath * area;
  s.droppings += r.droppings * area; s.rot += r.rot * area;
  s.m *= Math.exp(x); s.t += dt; return s;
}
function rolesMassAt(p, days) { return ROLES.m0 * Math.exp(rolesRates(p).net * fwClamp(days, 0, ROLES.days)); }
/* must be 0: start + in - out - now */
function rolesBooks(s) { return s.m0 + s.light + s.food - s.breath - s.droppings - s.rot - s.m; }
/* 'up' | 'same' | 'down': the same means within 5 % after 30 days */
function rolesAnswer(p) { const c = rolesMassAt(p, ROLES.days) / ROLES.m0 - 1; return c > 0.05 ? 'up' : c < -0.05 ? 'down' : 'same'; }
/* the light at which this producer just holds its mass (null for the others) */
function rolesBreakEven(kind) {
  const k = ROLES.kinds[kind]; if (!(k.net > 0)) return null;
  return -k.half * Math.log(1 - k.rest * (1 - Math.exp(-1 / k.half)) / (k.net + k.rest));
}

/* ═════════════ D2.2 web ═════════════ unit: years. A picture of a bay, not a map.
   p = { stars:bool, otters:bool, urchins:bool, kelp:bool }  (false = lifted out; left out of p = there)
   Kelp and urchins are counted on 20 square metres of reef (so 34 urchins = 1.7 in a square metre).
   One drawn otter stands for 90. The reef has two halves: near = where the otters like to dive, far = the rest. */
const WEB = {
  years: 6, area: 20,
  room: 60,       /* kelp plants the reef can hold; 3 in a square metre: estimate */
  grow: 3,        /* how fast a forest fills in, a year: estimate; the real one came back in about 6 months (Williams et al. 2021, MEPS 664:117) */
  spores: 8,      /* young plants a year from spores that drift in: estimate, set so that a bare reef without urchins is half covered again in about a year */
  baby: 1 / 3, babyHalf: 30, /* hiding urchins still eat baby kelp, up to a third of the room: estimate */
  drift: 3.2,     /* urchins that the blades dropped by one plant can feed: estimate */
  chew: 0.75, chewHalf: 4, /* plants felled a year by one urchin out in the open: estimate */
  arrive: 230, urchinRoom: 400, /* young urchins settling a year; most the rock can hold: estimates set to match 9.2-24.1 per m2 (Rogers-Bennett & Catton 2019) */
  star0: 5, starMax: 110, starHalf: 60, /* most urchins one star eats a year, 0.30 a day; 0.68 a day in the laboratory, 0.05-0.3 expected in the sea (Galloway et al. 2023, Proc R Soc B) */
  otter0: 3, otterEat: 0.6, /* urchins on the counted reef per drawn otter a year for each urchin there: estimate */
  near: 0.5, nearShare: 0.96, /* share of the reef that is the otters' ground; share of their dives spent there: estimates */
  tauOut: 0.08,   /* a kind lifted out is gone in a few months (the stars died within weeks): estimate */
  tauOtter: 0.8,  /* otters move in or away over about a year: estimate */
};
/* "Dropped blades feed the urchins in their cracks; when there is not enough for all, the rest come out." share 0..1 */
function webOutShare(K, U) { const c = WEB.drift * K, u2 = U * U; return u2 > 0 ? u2 / (u2 + c * c) : 0; }
/* y = [kelpNear, kelpFar, urchinNear, urchinFar, stars, otters, 6 grown, 7 felled, 8 arrived, 9 eatenByStars, 10 eatenByOtters, 11 kelp lifted out, 12 urchins lifted out] */
function webRates(y, p, base) {
  const W = WEB, d = new Array(13).fill(0), S = y[4], O = y[5];
  let oE = 0;
  for (let z = 0; z < 2; z++) {
    const a = z ? 1 - W.near : W.near, K = Math.max(0, y[z]), U = Math.max(0, y[2 + z]), k = K / a, u = U / a;
    const out = webOutShare(k, u), room = W.room * (1 - W.baby * u / (u + W.babyHalf));
    /* "Kelp grows back into empty room; urchins out in the open cut plants down." */
    let g = 0, f = 0, xk = 0;
    if (p.kelp === false) xk = K / W.tauOut;
    else { g = a * (W.grow * k * (1 - k / room) + W.spores * (1 - k / W.room)); f = a * W.chew * u * out * k / (k + W.chewHalf); }
    d[z] = g - f - xk; d[6] += g; d[7] += f; d[11] += xk;
    /* "Young urchins drift in from the open sea; stars and otters eat them." */
    let r = 0, xu = 0;
    if (p.urchins === false) xu = U / W.tauOut; else r = a * W.arrive * (1 - u / W.urchinRoom);
    const eS = a * S * W.starMax * u / (u + W.starHalf);
    /* "Otters hunt in the kelp, where urchins are fat; they skip the thin ones on bare rock." */
    const eO = a * O * W.otterEat * (z ? (1 - W.nearShare) / (1 - W.near) : W.nearShare / W.near) * (1 - out) * u;
    d[2 + z] = r - eS - eO - xu; d[8] += r; d[9] += eS; d[10] += eO; d[12] += xu; oE += eO;
  }
  /* stars: lifted out, or slowly back to their number */
  d[4] = p.stars === false ? -S / W.tauOut : (W.star0 - S) / W.tauOtter;
  /* "More urchins to eat, more otters come; no urchins, and some swim away (they still eat crabs and snails)." */
  if (p.otters === false) d[5] = -O / W.tauOut;
  else {
    const x = base && O > 1e-9 ? oE / O / base : 1; /* meals per otter against an ordinary year */
    const want = W.otter0 * (x < 1 ? 1 - (1 - x) / 3 : Math.min(1.6, 1 + 0.68 * (x - 1)));
    d[5] = (want - O) / W.tauOtter;
  }
  return d;
}
function webAdvance(y, p, dt, base) {
  const n = Math.max(1, Math.ceil(dt / 0.01 - 1e-9)), h = dt / n, N = y.length;
  for (let i = 0; i < n; i++) {
    const a = webRates(y, p, base), b = webRates(y.map((v, j) => v + a[j] * h / 2), p, base),
      c = webRates(y.map((v, j) => v + b[j] * h / 2), p, base), e = webRates(y.map((v, j) => v + c[j] * h), p, base);
    for (let j = 0; j < N; j++) y[j] += h * (a[j] + 2 * b[j] + 2 * c[j] + e[j]) / 6;
  }
  return y;
}
let WEB_BASE = null;
/* the bay before anything is touched: the full web left alone until its numbers hold still */
function webBase() {
  if (WEB_BASE) return WEB_BASE;
  const y = [25, 25, 15, 15, WEB.star0, WEB.otter0, 0, 0, 0, 0, 0, 0, 0], all = {};
  webAdvance(y, all, 25, 0);
  const r = webRates(y, all, 0);
  WEB_BASE = { y: y.slice(0, 6).concat([0, 0, 0, 0, 0, 0, 0]), perOtter: r[10] / y[5], perStar: r[9] / y[4] };
  return WEB_BASE;
}
function webNew(p) { const b = webBase(); return { t: 0, y: b.y.slice(), y0: b.y.slice() }; }
function webStep(s, p, dt) {
  dt = Math.min(dt, WEB.years - s.t); if (!(dt > 0)) return s;
  webAdvance(s.y, p, dt, webBase().perOtter); s.t += dt; return s;
}
/* everything the stage shows. otterFed, starFed: this year's meals against an ordinary year (1). */
function webRead(s, p) {
  const y = s.y, b = webBase(), r = webRates(y, p, b.perOtter), W = WEB;
  const K = y[0] + y[1], U = y[2] + y[3];
  const oN = webOutShare(y[0] / W.near, y[2] / W.near), oF = webOutShare(y[1] / (1 - W.near), y[3] / (1 - W.near));
  return { t: s.t, kelp: K, urchins: U, stars: y[4], otters: y[5], kelpNear: y[0], kelpFar: y[1], urchinsNear: y[2], urchinsFar: y[3],
    kelp0: s.y0[0] + s.y0[1], urchins0: s.y0[2] + s.y0[3], perM2: U / W.area,
    outShare: U > 1e-9 ? (oN * y[2] + oF * y[3]) / U : 0,
    otterFed: y[5] > 0.05 ? r[10] / y[5] / b.perOtter : 0, starFed: y[4] > 0.05 ? r[9] / y[4] / b.perStar : 0,
    eatenByOtters: r[10], eatenByStars: r[9] };
}
/* both must be 0 */
function webBooks(s) {
  const y = s.y, q = s.y0;
  return { kelp: q[0] + q[1] + y[6] - y[7] - y[11] - y[0] - y[1], urchins: q[2] + q[3] + y[8] - y[9] - y[10] - y[12] - y[2] - y[3] };
}
const WEB_CACHE = {};
function webKey(p) { return ['stars', 'otters', 'urchins', 'kelp'].map(k => p[k] === false ? 0 : 1).join(''); }
/* kelp, urchins ... after `years`, worked out by running the same rules */
function webAfter(p, years) {
  const yr = years == null ? 3 : years, k = webKey(p) + '|' + yr;
  if (!WEB_CACHE[k]) { const s = webNew(p); webStep(s, p, yr); WEB_CACHE[k] = webRead(s, p); }
  return WEB_CACHE[k];
}
/* 'thicker' | 'same' | 'thinner' | 'gone' after 3 years (within 7 % = the same; under a tenth = almost gone) */
function webAnswer(p, years) {
  const r = webAfter(p, years), c = r.kelp / r.kelp0;
  return c < 0.1 ? 'gone' : c < 0.93 ? 'thinner' : c <= 1.07 ? 'same' : 'thicker';
}
/* Who is joined to whom, always [food, eater]. Snails and crabs are the second paths. */
const WEB_KINDS = { kelp: 'giant kelp', urchins: 'purple urchins', snails: 'turban snails', crabs: 'kelp crabs', stars: 'sunflower stars', otters: 'sea otters' };
const WEB_LINKS = [['kelp', 'urchins'], ['kelp', 'snails'], ['kelp', 'crabs'], ['urchins', 'stars'], ['snails', 'stars'], ['urchins', 'otters'], ['snails', 'otters'], ['crabs', 'otters']];
function webLinks(p) { p = p || {}; return WEB_LINKS.filter(l => p[l[0]] !== false && p[l[1]] !== false).map(l => l.slice()); }
/* "Start at the kelp and follow the arrows: how many ways lead to this eater?" links = cords joined so far */
function webPaths(eater, links) {
  const go = k => k === 'kelp' ? 1 : (links || WEB_LINKS).reduce((n, l) => n + (l[1] === k ? go(l[0]) : 0), 0);
  return eater === 'kelp' ? 0 : go(eater);
}
/* the kinds that still eat urchins: 2 = a second path holds, 0 = nothing does */
function webUrchinEaters(p) { return webLinks(p).filter(l => l[0] === 'urchins').length; }

/* ═════════════ D2.3 levels ═════════════ unit: days (only for the lamp-out run)
   p = { who:'you'|'whale'|'otter'|'salmon', meal:index or name, meals:{who:meal}, sun:bool } */
const LV_KINDS = { /* kg: usual grown size. store: days it can last once its own food is gone; all estimates but krill */
  diatom: { name: 'diatoms', kg: 1e-12, store: 5 }, seaweed: { name: 'seaweed', kg: 0.5, store: 60 }, kelp: { name: 'giant kelp', kg: 10, store: 60 },
  copepod: { name: 'copepods', kg: 1e-7, store: 15 }, krill: { name: 'krill', kg: 1e-4, store: 211 }, /* Antarctic krill lived 211 days unfed: Ikeda & Dixon 1982 */
  urchin: { name: 'urchin', kg: 0.05, store: 200 }, crab: { name: 'kelp crab', kg: 0.1, store: 60 }, octopus: { name: 'octopus', kg: 3, store: 30 },
  anchovy: { name: 'anchovy', kg: 0.02, store: 30 }, squid: { name: 'market squid', kg: 0.05, store: 10 },
  salmon: { name: 'salmon', kg: 14, store: 90 }, otter: { name: 'sea otter', kg: 25, store: 7 }, whale: { name: 'blue whale', kg: 50000, store: 120 }, you: { name: 'you', kg: 45, store: 40 },
};
/* each meal is written from sunlight up; the last name is what is on the plate */
const LV_MEALS = {
  you: [['seaweed'], ['kelp', 'urchin'], ['diatom', 'copepod', 'anchovy'], ['diatom', 'copepod', 'anchovy', 'salmon']],
  whale: [['diatom', 'krill'], ['diatom', 'copepod', 'krill']],
  otter: [['kelp', 'urchin'], ['kelp', 'crab'], ['kelp', 'crab', 'octopus']],
  salmon: [['diatom', 'copepod', 'anchovy'], ['diatom', 'krill'], ['diatom', 'krill', 'squid']],
};
/* "Your level is one more than the level of your food; things that catch sunlight are level 1." */
function lvLevel(chain) { return chain.length <= 1 ? 1 : 1 + lvLevel(chain.slice(0, -1)); }
function lvMeal(who, meal) {
  const L = LV_MEALS[who]; if (typeof meal === 'string') { const i = L.findIndex(c => c[c.length - 1] === meal); return L[i < 0 ? 0 : i]; }
  return L[fwClamp(meal | 0, 0, L.length - 1)];
}
/* the whole ladder, bottom rung first, eater last: [{id,name,level,kg}] */
function lvLadder(who, meal) { return lvMeal(who, meal).concat(who).map((id, i, a) => ({ id, name: LV_KINDS[id].name, level: lvLevel(a.slice(0, i + 1)), kg: LV_KINDS[id].kg })); }
function lvOf(who, meal) { return lvLadder(who, meal).length; }
/* "Eat a mixture, and your level is one more than the average level of the mixture." shares, levels: same length */
function lvMixed(shares, levels) { const n = shares.reduce((a, b) => a + b, 0); return 1 + shares.reduce((a, v, i) => a + v * levels[i], 0) / n; }
/* which feeds highest: { id:'whale'|'otter'|'salmon'|'same'|'tie', top:[ids], levels:{} }; meals = {whale,otter,salmon}, first meal if left out */
function levelsAnswer(p) {
  const m = (p && p.meals) || {}, ids = ['whale', 'otter', 'salmon'], levels = {};
  ids.forEach(k => { levels[k] = lvOf(k, p && p.who === k && m[k] == null ? p.meal : m[k]); });
  const hi = Math.max.apply(null, ids.map(k => levels[k])), top = ids.filter(k => levels[k] === hi);
  return { id: top.length === 3 ? 'same' : top.length === 1 ? top[0] : 'tie', top, levels };
}
/* "With no sunlight the bottom rung goes first; each one above lasts a while on what it has stored, then goes too."
   days (from lights out) at which each rung is empty */
function levelsGoneDays(p) { let t = 0; return lvLadder(p.who, p.meal).map(r => (t += LV_KINDS[r.id].store)); }
function levelsNew(p) { return { t: 0, left: lvLadder(p.who, p.meal).map(() => 1) }; }
/* left[i]: 1 = full rung, 0 = empty. Lights out: the lowest rung still there drains. Lights on: the lowest rung that is
   not full fills, as fast as it emptied (a simplification: real animals do not come back so evenly). Exact for any dt. */
function levelsStep(s, p, dt) {
  if (!(dt > 0)) return s;
  const L = lvLadder(p.who, p.meal), off = p.sun === false; s.t += dt;
  for (let i = 0; i < L.length && dt > 0; i++) {
    const st = LV_KINDS[L[i].id].store, need = (off ? s.left[i] : 1 - s.left[i]) * st, use = Math.min(dt, need);
    s.left[i] = use >= need ? (off ? 0 : 1) : s.left[i] + (off ? -use : use) / st; dt -= use;
  }
  return s;
}

/* ═════════════ D2.4 ten ═════════════ unit: days; energy in "units" (100 units = one good day of leaf)
   p = { animal:'caterpillar'|'chickadee', leaf:0..200 units a day, view:'chamber'|'nest' } */
const TEN = {
  body0: 100, days: 10,
  /* keep: warmth given off just to stay alive, units a day. work: share of what is taken in that leaves as warmth of eating, moving, building. */
  /* 50 / 33 / 17 is the textbook caterpillar (Campbell Biology: 200 J eaten, 100, 67, 33). keep and work: estimates chosen to meet it */
  caterpillar: { name: 'caterpillar', food: 'leaf', drop: 0.50, keep: 10, work: 0.46, most: 200, grow100: 17 },
  /* droppings 23: birds take in 0.77 of insect food (Karasov 1990, table value for insects and other arthropods). Growth 1: birds and mammals turn about 2 % of what they
     take in into new body or young (PMC7821020 review); 1 in 100 for one grown bird is an estimate. A grown bird stops when full (100). */
  chickadee: { name: 'grown chickadee', food: 'caterpillars', drop: 0.23, keep: 65, work: 11 / 77, most: 100, grow100: 1 },
  measured: { name: 'bertha armyworm, egg to full-grown caterpillar', eaten: 2124, droppings: 1266, warmth: 372, growth: 485, unit: 'cal' }, /* Bailey & Singh 1977, Canadian Entomologist 109:687: 60 / 18 / 23 in 100 */
  /* 390-570 caterpillars a day for one brood, about 16 days: Tallamy, quoted by CVC and Illinois Extension; 16 days in the nest: Brewer 1961 */
  nest: { days: 16, first: 390, last: 570, low: 390 * 16, high: 570 * 16 },
};
/* "Half falls out in the droppings; staying alive has its fixed price; what is left over builds the animal." per day */
function tenRates(p) {
  const a = TEN[p.animal === 'chickadee' ? 'chickadee' : 'caterpillar'], offered = Math.max(0, +p.leaf || 0), eaten = Math.min(offered, a.most);
  const droppings = a.drop * eaten, warmth = a.keep + a.work * (eaten - droppings);
  return { eaten, uneaten: offered - eaten, droppings, warmth, growth: eaten - droppings - warmth };
}
/* The leaf's energy as 100 grains, plus grains that came out of its own body when it is short of food.
   One grain = unit energy units. grains sum to 100 (or all 0 when nothing is eaten). */
function tenGrains(p) {
  const r = tenRates(p); if (!(r.eaten > 0)) return { droppings: 0, warmth: 0, growth: 0, fromBody: 0, unit: 0 };
  const u = r.eaten / 100, g = fwGrains([r.droppings, Math.min(r.warmth, r.eaten - r.droppings), Math.max(0, r.growth)], 100);
  return { droppings: g[0], warmth: g[1], growth: g[2], fromBody: Math.round(Math.max(0, -r.growth) / u), unit: u };
}
function tenNew(p) { return { t: 0, eaten: 0, droppings: 0, warmth: 0, growth: 0, body: TEN.body0, nestDay: 0, caterpillars: 0 }; }
function tenStep(s, p, dt) {
  if (!(dt > 0)) return s;
  if (p.view === 'nest') { s.nestDay = Math.min(TEN.nest.days, s.nestDay + dt); s.caterpillars = nestEaten(s.nestDay); return s; }
  const r = tenRates(p); dt = Math.min(dt, TEN.days - s.t);
  if (r.growth < 0) dt = Math.min(dt, s.body / -r.growth); /* it cannot burn more than it has */
  if (!(dt > 0)) return s;
  s.t += dt; s.eaten += r.eaten * dt; s.droppings += r.droppings * dt; s.warmth += r.warmth * dt; s.growth += r.growth * dt; s.body += r.growth * dt; return s;
}
function tenBooks(s) { return s.eaten - s.droppings - s.warmth - s.growth; } /* must be 0 */
function tenBreakEven(animal) { const a = TEN[animal || 'caterpillar']; return a.keep / ((1 - a.drop) * (1 - a.work)); }
/* 'all' | 'half' | 'seventeen' | 'none' ("none, or almost none") */
function tenAnswer(p) { const r = tenRates(p), g = r.eaten > 0 ? 100 * r.growth / r.eaten : 0; return g >= 75 ? 'all' : g >= 33 ? 'half' : g >= 5 ? 'seventeen' : 'none'; }
/* "Bigger chicks eat more, so each day the parents bring a few more caterpillars than the day before." (straight line: estimate) */
function nestRate(day) { const n = TEN.nest; return n.first + (n.last - n.first) * fwClamp(day, 0, n.days) / n.days; }
function nestEaten(day) { const n = TEN.nest, d = fwClamp(day, 0, n.days); return n.first * d + (n.last - n.first) * d * d / (2 * n.days); }
/* "One tenth passes on at each step." */
function tenthChain(start, steps) { const o = [start]; for (let i = 0; i < steps; i++) o.push(o[i] / 10); return o; }

/* ═════════════ D2.5 pyramid ═════════════ unit: days. One square metre, dry grams; energy in food Calories (kcal).
   p = { place:'channel'|'springs', show:'grams'|'energy', days:0..365 } */
const PYR = {
  days: 365, kcalPerGram: 4.5, /* estimate, dry living matter; only turns grams into energy for the Channel, and energy into grams for the Springs */
  /* Harvey 1950, J Mar Biol Ass UK 29:97. I could not open the paper. Backed by others who quote it: algae 4, zooplankton 1.5
     (Holligan et al. 1984 MEPS), open-water fish / zooplankton = 1.2 (McCauley et al. 2018). Bottom animals 17, bottom fish 1.1
     and every daily growth: from memory, not confirmed. */
  channel: { name: 'English Channel', levels: [
    { id: 'algae', name: 'drifting algae', level: 1, stand: 4, day: 0.45 },
    { id: 'zoo', name: 'tiny drifting animals', level: 2, stand: 1.5, day: 0.15 },
    { id: 'bottom', name: 'animals of the sea floor', level: 2, stand: 17, day: 0.03 },
    { id: 'fish', name: 'fish', level: 3, stand: 2.9, day: 0.0026 }] },
  /* Odum 1957, Ecol Monogr 27:55, as redrawn by Kemp & Boynton 2004, Ecol Modelling 178:43, figs 1 and 2.
     taken: energy taken in a year; made: what is left to grow with, a year (6,833 is misprinted there: 20,810 - 11,977 = 8,833). */
  springs: { name: 'Silver Springs', levels: [
    { id: 'plants', name: 'water plants and algae', level: 1, stand: 809, taken: 20810, made: 8833 },
    { id: 'grazers', name: 'plant-eaters', level: 2, stand: 37, taken: 3368, made: 1478 },
    { id: 'hunters', name: 'hunters', level: 3, stand: 11, taken: 383, made: 67 },
    { id: 'top', name: 'top hunters', level: 4, stand: 1.5, taken: 21, made: 6 }],
    decomposers: { stand: 5, taken: 5060 } },
};
function pyrDayGrams(l) { return l.day != null ? l.day : l.made / 365 / PYR.kcalPerGram; }
/* "What is there today, plus what grows each day times the number of days."
   -> [{id,name,level,stand,grown,grams,energy}]; energy = made in those days (Channel: grown grams; Springs: taken in) */
function pyrLevels(p, days) {
  const t = fwClamp(days == null ? +p.days || 0 : days, 0, PYR.days);
  return PYR[p.place === 'springs' ? 'springs' : 'channel'].levels.map(l => {
    const grown = pyrDayGrams(l) * t;
    return { id: l.id, name: l.name, level: l.level, stand: l.stand, grown, grams: l.stand + grown, energy: l.taken != null ? l.taken * t / 365 : grown * PYR.kcalPerGram };
  });
}
/* bottom pile against all the animals together, in what p.show says */
function pyrTotals(p, days) { const L = pyrLevels(p, days), k = p.show === 'energy' ? 'energy' : 'grams'; return { algae: L[0][k], animals: L.slice(1).reduce((a, l) => a + l[k], 0) }; }
/* "Head start divided by how much faster the algae grow." first day the algae pile is as big; 0 if it always is */
function pyrCrossDay(place) {
  const L = PYR[place === 'springs' ? 'springs' : 'channel'].levels, a = L[0], an = L.slice(1);
  const gap = an.reduce((s, l) => s + l.stand, 0) - a.stand, v = pyrDayGrams(a) - an.reduce((s, l) => s + pyrDayGrams(l), 0);
  return gap <= 0 ? 0 : gap / v;
}
function pyramidNew(p) { return { t: 0 }; }
function pyramidStep(s, p, dt) { const end = p.days == null ? PYR.days : fwClamp(p.days, 0, PYR.days); if (s.t < end) s.t = Math.min(end, s.t + dt); return s; }
/* 'animals' | 'algae' | 'same' (within a twentieth) after p.days */
function pyramidAnswer(p) {
  const T = pyrTotals(p, p.days == null ? PYR.days : p.days), d = T.algae - T.animals;
  return Math.abs(d) <= 0.05 * Math.max(T.algae, T.animals) ? 'same' : d > 0 ? 'algae' : 'animals';
}
/* share of energy taken in that reaches the next level at Silver Springs: 0.16, 0.11, 0.05 */
function pyrPassedOn() { const L = PYR.springs.levels; return [1, 2, 3].map(i => L[i].taken / L[i - 1].taken); }
  /* ============================================================
     THE LAB — set-ups, settings, the clock
     ============================================================ */
  const f0 = v => (+v).toLocaleString('en', { maximumFractionDigits: 0 });
  const SETUPS = [
    { value: 'roles', label: 'It looks like a flower', teaches: ['D2.1'] },
    { value: 'web', label: 'Who holds up the forest?', teaches: ['D2.2'] },
    { value: 'levels', label: 'What level is your dinner?', teaches: ['D2.3'] },
    { value: 'ten', label: 'Where 100 units go', teaches: ['D2.4'] },
    { value: 'pyramid', label: 'How 4 grams feed 21', teaches: ['D2.5'] }
  ];
  const BASE = { setup: 'roles', pair: 'live', left: 'seaweed', right: 'anemone', light: 1, food: false, bl: true, br: false, wait: true, stars: false, otters: false, urchins: true, years: 3, cords: 'path', who: 'you', m_you: 2, m_whale: 0, m_otter: 0, m_salmon: 0, sun: true, animal: 'caterpillar', leaf: 100, view: 'nest', nestDays: 16, place: 'channel', show: 'grams', days: 365, brood: 'five', pour: 0, lv: 'sea', auto: false, pv: 'jar', take: 1, takeS: 20 };
  const preset = o => Object.assign({}, BASE, o);
  const NAMES = { seaweed: 'red seaweed', kelp: 'piece of kelp', anemone: 'clump of strawberry anemones', urchin: 'purple urchin', dead: 'heap of chopped dead kelp' }, FOODN = { anemone: 'krill', urchin: 'kelp' };
  const EATER = { you: 'you', whale: 'blue whale', otter: 'sea otter', salmon: 'salmon' };
  /* the two domes: side L or R. Both always get the same light and food; the dead pair differs only in its bacteria */
  const domeP = (p, k) => p.pair === 'dead' ? { kind: 'dead', light: 0, food: false, bacteria: k === 'L' ? !!p.bl : !!p.br } : { kind: k === 'L' ? p.left : p.right, light: p.light, food: p.food, bacteria: true }, webP = p => ({ stars: p.stars, otters: p.otters, urchins: p.urchins, kelp: true });
  const levelsP = p => ({ who: p.who, meal: p['m_' + p.who], meals: { you: p.m_you, whale: p.m_whale, otter: p.m_otter, salmon: p.m_salmon }, sun: p.sun }), tenP = p => ({ animal: p.animal, leaf: p.leaf, view: p.view }), pyrP = p => ({ place: p.place, show: p.show, days: p.days });
  const a_ = w => (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w;

  /* ---------------- predictions: the answer is worked out from the settings ---------------- */
  const sayCare = p => (p.light > 0 ? (p.light >= .99 ? 'full light' : f0(p.light * 100) + ' % light') : 'no light') + ', clean sea water' + (p.kind === 'dead' ? (p.bacteria ? ' <b>with</b> bacteria' : ' <b>without</b> bacteria') : p.food ? ', and <b>food every day</b>' : ', and <b>nothing to eat</b>');
  const rolesPair = p => { const L = rolesAnswer(domeP(p, 'L')), Rr = rolesAnswer(domeP(p, 'R')), hit = p.pair === 'dead' ? 'down' : 'up', a = L === hit, b = Rr === hit; return a && b ? 'both' : a ? 'L' : b ? 'R' : 'none'; };
  const theW = k => ({ seaweed: 'the red seaweed', kelp: 'the piece of kelp', anemone: 'the anemones', urchin: 'the urchin' })[k];
  function rolesWhy(p) {
    const L = f0(rolesMassAt(domeP(p, 'L'), 30)), Rr = f0(rolesMassAt(domeP(p, 'R'), 30)); if (p.pair === 'dead') return 'Left ' + L + ' g, right ' + Rr + ' g. ' + (p.bl === p.br ? p.bl ? 'Bacteria took both apart. They are decomposers: they feed on what is dead.' : 'With no bacteria hardly anything has changed. Dead things do not vanish by themselves.' : 'Bacteria are decomposers: they feed on what is dead. The lost grams did not vanish. They are in the water now, as carbon dioxide and tiny bits that seaweed can use again.');
    const up = rolesAnswer(domeP(p, 'L')) === 'up', a1 = theW(p.left)[0].toUpperCase() + theW(p.left).slice(1), many = p.right === 'anemone', b1 = theW(p.right);
    return a1 + ': 50 g → ' + L + ' g. ' + b1[0].toUpperCase() + b1.slice(1) + ': 50 g → ' + Rr + ' g. ' + (up ? 'A producer builds its own food from light. ' : rolesAnswer(domeP(p, 'L')) === 'same' ? 'In this light the producer just holds: it builds about as much as it uses up to live. ' : 'A producer without enough light shrinks, and it cannot eat. ') + (p.food ? (many ? 'Anemones are animals: they grew because they ate.' : 'An urchin is an animal: it grew because it ate.') : (many ? 'Anemones look like flowers, but they are animals. Light does not feed them.' : 'An urchin is an animal. Light does not feed it.'));
  }
  const gone = p => ['stars', 'otters', 'urchins'].filter(k => !p[k]), gn = { stars: 'sea stars', otters: 'sea otters', urchins: 'urchins' };
  const webAsk = p => { const G1 = gone(p); return (p.stars && p.otters && p.urchins ? 'Two coves are just alike, and nothing is taken out of either. ' : 'Two coves are just alike. From yours, the <b>' + G1.map(k => gn[k]).join('</b> and the <b>') + '</b> are taken out. ' + (p.stars ? '' : 'Stars never eat kelp. ')) + 'After ' + p.years + (p.years === 1 ? ' year' : ' years') + ' the kelp forest in your cove is…'; };
  function webWhy(p) {
    const r = webAfter(webP(p), p.years), a = webAnswer(webP(p), p.years), n = f0(r.kelp0) + ' → ' + f0(r.kelp) + ' kelp plants. ';
    if (!p.urchins) { const w = [p.otters ? 'otters' : '', p.stars ? 'stars' : ''].filter(Boolean).join(' and '); return n + 'Nobody grazes the kelp down.' + (w ? ' But the ' + w + ' have lost most of their food.' : ''); } if (a === 'gone') return n + 'Nothing was left to eat the urchins. They went from ' + f0(r.urchins0) + ' to ' + f0(r.urchins) + ' and ate the forest. The stars never touched the kelp, yet it needed them.';
    if (!p.stars && p.otters) return n + '' + (webAfter(webP(p), Math.min(6, p.years + 1)).kelp < r.kelp * .95 ? 'The otters hold the part where they dive, but the rest is still falling. Watch for longer.' : 'The otters saved about half of the forest, the part where they dive. A second path can hold a part of a web.'); if (p.stars && !p.otters) return n + 'The stars still ate urchins, and that was enough. A second path held the web together.'; return p.stars && p.otters ? n + 'With both urchin-eaters at work the forest keeps its size.' : n + 'Nothing is left to eat the urchins. They went from ' + f0(r.urchins0) + ' to ' + f0(r.urchins) + ' in this time, and the forest is shrinking fast. Watch for longer.';
  }
  const topOpts = [{ v: 'whale', label: 'Blue whale, over 45 tonnes' }, { v: 'otter', label: 'Sea otter, 25 kg' }, { v: 'salmon', label: 'Salmon, 14 kg' }, { v: 'tie', label: 'Two or more share the top' }];
  const mealOf = (p, w) => { const L = lvLadder(w, p['m_' + w]); return L[L.length - 2].name; };
  const mealWord = (p, w) => mealOf(p, w) + (w === 'whale' && p.m_whale ? ' that had eaten copepods' : '');
  const mealSay = (p, w) => { const L = lvLadder(w, p['m_' + w]), n = L.length; return L[n - 2].name + (n > 3 ? ' that ate ' + L[n - 3].name : ''); };
  const levelsAns = p => { const q = levelsAnswer(levelsP(p)); return q.id === 'same' ? 'tie' : q.id; };
  /* the hill of caterpillars. One chick's share is the brood's shared by five; ten nests eat ten times as much */
  const BROOD = { one: .2, five: 1, ten: 10 }, POURMAX = { one: 2000, five: 10000, ten: 100000 }, nestNeed = (p, day) => nestEaten(day) * BROOD[p.brood], nestAnswer = p => { const n = nestNeed(p, p.nestDays); return n < 250 ? 'a' : n < 2500 ? 'b' : n < 25000 ? 'c' : 'd'; };
  const nestDayOf = (p, total) => { let a = 0, b = 16; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (nestNeed(p, m) < total) a = m; else b = m; } return b; };      // the day on which a hill of this size is gone
  const nestRound = p => { const n = nestEaten(p.nestDays), k = Math.pow(10, Math.floor(Math.log10(n))); return Math.round(n / k) * k; };      // one figure, as in 'about 8,000'
  const tenOpts = p => [{ v: 'all', label: 'All 100' }, { v: 'half', label: 'About 50' }, { v: 'seventeen', label: 'Between 5 and 25' }, { v: 'none', label: 'Almost none, or it shrinks' }];
  function tenWhy(p) { const q = tenGrains(tenP(p)), w = p.animal === 'chickadee' ? 'bird' : 'caterpillar'; if (!p.leaf) return 'None. It ate nothing, and it burned some of its own body to stay alive: it shrank.'; const spare = p.animal === 'chickadee' && p.leaf > 100 ? ' It ate only 100 and left the rest.' : ''; return 'Of 100: ' + q.droppings + ' left in droppings, ' + q.warmth + ' left as warmth, ' + q.growth + ' stayed as ' + w + '.' + (q.fromBody > 0 ? ' It also burned some of its own body: it ate too little to stay alive on.' : p.animal === 'chickadee' ? ' A bird burns most of its food to keep warm.' : ' Nothing was destroyed: the jars add up to 100.') + spare; }
  /* the jar: what grows on one square metre stands at S0 and grows g a day while it is all there; half as many, half the growth (our own rule). A scoop of s is taken every day */
  const jarOf = p => { const l = pyrLevels({ place: p.place, show: 'grams' }, 0)[0], q = PYR[p.place === 'springs' ? 'springs' : 'channel'].levels[0]; return { S0: l.stand, g: pyrDayGrams(q), k: pyrDayGrams(q) / l.stand }; };
  const SCOOPS = { channel: [.1, .2, .3, .4, .45, .5, .6, 1, 2, 4], springs: [1, 2, 3, 4, 5, 6, 8, 20, 100, 800] }, scoopOf = p => p.place === 'springs' ? p.takeS : p.take, SCOOPSAY = q => String(q), SAYG = q => q >= 20 ? f0(q) : q.toFixed(q < 1 ? 2 : 1).replace(/\.0$/, '');
  /* left in the jar and taken out by day t, worked out exactly: dA/dt = kA − s, never above S0 */
  function jarAt(p, s, t) { const J = jarOf(p); if (s <= J.g + 1e-9) return { left: J.S0, got: s * t, bare: false, bareDay: null }; const q = s / J.k, end = Math.log(q / (q - J.S0)) / J.k; return t >= end ? { left: 0, got: s * end, bare: true, bareDay: end } : { left: q - (q - J.S0) * Math.exp(J.k * t), got: s * t, bare: false, bareDay: end }; }
  /* only a scoop that leaves the jar as full as it was counts */
  const scoopsOf = p => SCOOPS[p.place === 'springs' ? 'springs' : 'channel'], jarFull = (p, s) => s <= jarOf(p).g + 1e-9, jarBestScoop = p => Math.max(...scoopsOf(p).filter(s => jarFull(p, s))), jarBest = p => jarBestScoop(p) * p.days;
  /* four answers built round the true number, each about k times the one before: at every setting one of them is right */
  const round2 = x => { const m = Math.pow(10, Math.floor(Math.log10(x) + 1e-9)), st = x / m < 2 ? m / 5 : m / 2; return +(Math.round(x / st) * st).toPrecision(3); }, nearOpts = (x, i, k, u) => ['a', 'b', 'c', 'd'].map((v, j) => ({ v, label: 'About ' + (n => n < 10 ? String(n) : f0(n))(round2(x * Math.pow(k, j - i))) + u }));
  /* the jar's four answers: about four times apart, none far below what stands there today; the one nearest to today's jar is that amount itself */
  const jarSpot = p => { const x = jarBest(p), low = jarOf(p).S0 / 4; let m = 0; while (m < 3 && x / Math.pow(4, m + 1) >= low) m++; return Math.min(m, (Math.round(p.days / 5) + (p.place === 'springs' ? 2 : 1)) % 4); };
  const jarOpts = p => { const x = jarBest(p), S0 = jarOf(p).S0, O = nearOpts(x, jarSpot(p), 4, ' g'), num = o => +o.label.replace(/[^\d.]/g, ''); if (Math.abs(Math.log(S0 / x)) > Math.log(1.6)) { const k = O.map((o, i) => [i === jarSpot(p) ? 9 : Math.abs(Math.log(num(o) / S0)), i]).sort((a, b) => a[0] - b[0])[0]; if (k[0] < Math.log(3)) O[k[1]].label = 'About ' + f0(round2(S0)) + ' g'; } return O; }, jarAnswer = p => 'abcd'[jarSpot(p)];
  const pyrSay = p => p.show === 'energy' ? 'energy' : 'grams';
  function pyrAsk(p) {
    const n = p.place === 'springs' ? 'Silver Springs, Florida' : 'the English Channel', L = pyrLevels(pyrP(p), 0), an = L.slice(1).reduce((s, l) => s + l.stand, 0), pl = p.place === 'springs' ? 'plants' : 'algae';
    return 'One square metre of ' + n + '. Today its animals weigh <b>' + (an >= 30 ? f0(an) : f0(an)) + ' g</b> and its ' + pl + ' <b>' + f0(L[0].stand) + ' g</b>. ' + (p.show === 'energy' ? 'Now count only the energy ' + (p.place === 'springs' ? 'each one takes in' : 'in what each one grows') + ' over <b>' + p.days + ' days</b>.' : 'Now add everything each one grows in <b>' + p.days + ' days</b>.') + ' Which pile is bigger?';
  }
  function pyrWhy(p) { const T = pyrTotals(pyrP(p), p.days), a = pyramidAnswer(pyrP(p)), u = p.show === 'energy' ? ' food Calories' : ' g', c = pyrCrossDay(p.place), s = 'Producers ' + f0(T.algae) + u + ', animals ' + f0(T.animals) + u + '. '; return p.show !== 'energy' && p.place !== 'springs' ? s + (a === 'animals' ? 'Too few days: the algae have not caught up yet.' : a === 'same' ? 'About now the algae catch up.' : 'The algae are few but grow very fast, and are eaten almost as fast. They passed the animals after about ' + f0(c) + ' days.') : s + 'Each step up gets less, so the pile gets narrower.'; }
  const PREDICT = {
    roles: { ask: S => S.p.pair === 'dead' ? '50 g of dead kelp lies in each dome. Bacteria are let into <b>' + (S.p.bl && S.p.br ? 'both domes' : S.p.bl ? 'the left dome only' : S.p.br ? 'the right dome only' : 'neither dome') + '</b>. After 30 days, where has most of the kelp gone?' : '50 g of ' + { seaweed: 'red seaweed', kelp: 'live kelp' }[S.p.left] + ' on the left, 50 g of ' + { anemone: 'strawberry anemones', urchin: 'purple urchin' }[S.p.right] + ' on the right. Both get <b>' + (S.p.light >= .99 ? 'full light' : S.p.light > 0 ? f0(S.p.light * 100) + ' % light' : 'no light') + '</b>, clean sea water and <b>' + (S.p.food ? 'food every day' : 'nothing to eat') + '</b>. After 30 days, which weighs <b>clearly more than its first 50 g</b>?',
      options: S => S.p.pair === 'dead' ? [{ v: 'both', label: 'From both domes' }, { v: 'L', label: 'From the left one only' }, { v: 'R', label: 'From the right one only' }, { v: 'none', label: 'From neither' }] : [{ v: 'both', label: 'Both' }, { v: 'L', label: 'Only ' + theW(S.p.left) }, { v: 'R', label: 'Only ' + theW(S.p.right) }, { v: 'none', label: 'Neither' }],
      about: S => [S.p.pair, S.p.left, S.p.right, S.p.light, S.p.food, S.p.bl, S.p.br].join(), answer: S => rolesPair(S.p), done: S => S.v.done, why: S => rolesWhy(S.p) },
    web: { ask: S => webAsk(S.p), options: [{ v: 'thicker', label: 'Thicker' }, { v: 'same', label: 'About the same' }, { v: 'thinner', label: 'Thinner, but standing' }, { v: 'gone', label: 'Almost gone' }], answer: S => webAnswer(webP(S.p), S.p.years), done: S => S.v.done, now: S => S.v.go ? 'Watch the two coves.' : 'Now lift the <b>' + S.v.todo.map(k => gn[k]).join('</b> and the <b>') + '</b> out of your cove. Then the years begin.', why: S => webWhy(S.p) },
    levels: { ask: S => !S.p.sun ? 'A blue whale has eaten <b>' + mealWord(S.p, 'whale') + '</b>, a sea otter <b>' + mealWord(S.p, 'otter') + '</b>, a salmon <b>' + mealWord(S.p, 'salmon') + '</b>. Now the Sun <b>goes out for good</b>. Which of them is the first to have nothing left to eat?' : S.p.lv === 'dinner' ? 'What makes its own food from light is <b>level 1</b>. Every eater is one level above its food. You eat <b>' + mealWord(S.p, 'you') + '</b>. What level are you?' : 'A blue whale has eaten <b>' + mealWord(S.p, 'whale') + '</b>, a sea otter <b>' + mealWord(S.p, 'otter') + '</b>, a salmon <b>' + mealWord(S.p, 'salmon') + '</b>. Every meal may have eaten something too. Which of the three is the most meals away from sunlight?',
      options: S => S.p.sun && S.p.lv === 'dinner' ? [2, 3, 4, 5].map(n => ({ v: 'L' + n, label: 'Level ' + n })) : topOpts.map(o => o.v === 'tie' && !S.p.sun ? { v: 'tie', label: 'Two or more at once' } : o), about: S => [S.p.lv, S.p.sun, S.p.m_you, S.p.m_whale, S.p.m_otter, S.p.m_salmon].join(),
      answer: S => !S.p.sun ? darkAnswer(S.p) : S.p.lv === 'dinner' ? 'L' + lvLadder('you', S.p.m_you).length : levelsAns(S.p), done: S => S.v.done, now: S => !S.p.sun ? 'Watch the lenses.' : S.p.auto ? 'Watch the ropes.' : 'Now pull the ropes. When a meal can live on light alone, tie its rope to the Sun.',
      why: S => { const p = S.p, q = levelsAnswer(levelsP(p)).levels; if (!p.sun) return 'Their food lasts ' + SEA3.map(w => 'the ' + EATER[w] + ' ' + f0(foodGone(p, w)) + ' days').join(', ') + '. These days are rough estimates. None of them eats light, yet all of them live on it.'; if (p.lv === 'dinner') return 'Count the lenses from the Sun: ' + lvLadder('you', p.m_you).map((x, i) => x.name + ' ' + (i + 1)).join(', ') + '. Another dinner gives you another level.'; return 'Whale: level ' + q.whale + '. Otter: level ' + q.otter + '. Salmon: level ' + q.salmon + '. Size does not matter. Count the meals between each one and the Sun.'; } },
    ten: { ask: S => S.p.view === 'nest' ? 'Chickadees feed their young almost only on caterpillars. About how many caterpillars does it take to feed <b>' + (S.p.brood === 'one' ? 'one chick' : S.p.brood === 'ten' ? 'ten nests, with five chicks in each,' : 'five chicks') + '</b> for <b>' + (S.p.nestDays === 1 ? 'one day' : S.p.nestDays + ' days') + '</b>?' : (S.p.animal === 'chickadee' ? 'A grown chickadee is offered caterpillars worth <b>' : 'A caterpillar is offered leaf worth <b>') + S.p.leaf + ' units</b> of energy in a day. ' + (S.p.leaf ? 'Out of every 100 units it eats, about how many stay as new ' + (S.p.animal === 'chickadee' ? 'bird' : 'caterpillar') + '?' : 'So it eats nothing. How many of its own units of energy are added to its body by tonight?'), options: S => S.p.view === 'nest' ? nearOpts(nestNeed(S.p, S.p.nestDays), 'abcd'.indexOf(nestAnswer(S.p)), 10, '') : tenOpts(S.p), about: S => [S.p.view, S.p.brood, S.p.nestDays, S.p.animal, S.p.leaf].join(), answer: S => S.p.view === 'nest' ? nestAnswer(S.p) : (g => g >= 90 ? 'all' : g > 25 ? 'half' : g >= 5 ? 'seventeen' : 'none')(tenGrains(tenP(S.p)).growth), done: S => S.v.done,
      now: S => S.p.view !== 'nest' ? 'Watch what happens.' : !S.N.total ? 'Now tip the sack until the hill looks big enough, and let go.' : S.v.bare ? 'Bare on day ' + f0(Math.max(1, Math.ceil(S.N.day - 1e-6))) + ', after ' + f0(S.N.total) + ' caterpillars. <b>They need food for ' + S.p.nestDays + ' days: tip out more.</b>' : 'Watch the hill.',
      why: S => S.p.view === 'nest' ? 'They ate about ' + f0(nestNeed(S.p, S.p.nestDays)) + (S.p.nestDays === 16 && S.p.brood === 'five' ? '; one estimate says 6,000 to 9,000. All those caterpillars weigh several times as much as the five chicks. Most of what a chick eats is burned to live or drops out again.' : ', worked out from one estimate for a brood of five: 390 to 570 a day.') : tenWhy(S.p) },
    pyramid: { ask: S => { const p = S.p; if (p.pv === 'tower') return pyrAsk(p); const J = jarOf(p); return (p.place === 'springs' ? '<b>' + f0(J.S0) + ' g</b> of water plants stand on this square metre of Silver Springs today.' : '<b>' + f0(J.S0) + ' g</b> of algae drift over this square metre of sea today.') + ' They grow back as they are taken. Take the same scoop every day for <b>' + p.days + ' days</b>, and leave the jar <b>as full as it is now</b>. What is the most you can take out in all?'; },
      options: S => S.p.pv === 'tower' ? [{ v: 'animals', label: 'The animals' }, { v: 'algae', label: S.p.place === 'springs' ? 'The plants' : 'The algae' }, { v: 'same', label: 'About the same' }] : jarOpts(S.p), about: S => [S.p.pv, S.p.place, S.p.days].join(),
      answer: S => S.p.pv === 'tower' ? pyramidAnswer(pyrP(S.p)) : jarAnswer(S.p), done: S => S.v.done,
      now: S => { if (S.p.pv === 'tower') return 'Watch what happens.'; const T = S.tries || [], l = T[T.length - 1]; return l && !S.v.running ? 'A scoop of ' + SCOOPSAY(l.s) + ' g ' + (l.bare ? 'emptied the jar on day ' + f0(l.day) + '. <b>It does not count: try a smaller one.</b>' : l.full ? 'a day gave ' + SAYG(l.got) + ' g in all, and the jar is still full. <b>Can another scoop give more?</b>' : 'a day left only ' + SAYG(l.left) + ' g in the jar. <b>It does not count: try a smaller one.</b>') : 'Watch the jar.'; },
      why: S => { const p = S.p; if (p.pv === 'tower') return pyrWhy(p); const J = jarOf(p); return 'The best scoop here takes ' + SCOOPSAY(jarBestScoop(p)) + ' g a day: ' + SAYG(jarBest(p)) + ' g in all, and the jar is as full as on the first day. About ' + SAYG(J.g) + ' g grow back in a day. Take more than that and the jar shrinks. ' + (p.place === 'springs' ? '' : 'A scoop of 0.4 g is safer: one poor week would not empty it. ') + 'What feeds the animals is not how much stands there, but how much grows.'; } }
  };

  /* ---------------- the clock ---------------- */
  const WHOLE = { stars: true, otters: true, urchins: true, kelp: true };
  const HOME = { roles: [.20, 4.2], web: [.16, 5], levels: [.10, 5.4], ten: [.22, 1.6], pyramid: [.15, 4] };
  const sortGrains = p => { const q = tenGrains(tenP(p)); return { q, go: grainsTo([q.droppings * 10, q.warmth * 10, q.growth * 10]) }; };
  function grainsTo(L) { const N = L.reduce((a, b) => a + b, 0), go = [], left = L.slice(), n = L.slice(), c = [0, 0, 0]; for (let i = 0; i < N; i++) { let b = 0, bv = -1; for (let k = 0; k < 3; k++) { const w = n[k] ? left[k] / n[k] : 0; if (left[k] > 0 && w > bv + 1e-9) { bv = w; b = k; } } go.push({ tray: b, slot: c[b]++ }); left[b]--; } return go; }
  /* what the grown bird makes of the new caterpillar: the same rates as a bird that eats its fill */
  const birdOf = n => { const q = tenGrains({ animal: 'chickadee', leaf: 100 }), d = Math.round(n * q.droppings / 100), w = Math.max(n ? 1 : 0, Math.round(n * q.growth / 100)); return [d, n - d - w, w]; };
  function setup(S) {
    const p = S.p, H = HOME[p.setup]; S.ta = 0; S.ts = 0; S.carry = null; S.pull = null;
    const cf = p.setup + (p.setup === 'ten' ? p.view : p.setup === 'pyramid' ? p.pv : ''); if (!S.cam || S.camFor !== cf) { S.cam = Camera({ theta: -Math.PI / 2, phi: H[0], dist: H[1], target: [0, 0, .5], fov: .50 }); S.cam.minDist = H[1] * .15; S.cam.maxDist = H[1] * 3; S.camFor = cf; }
    if (!S.cords || S.cordsFor !== p.cords || !S.keepB) {      // a fresh start: only the cords the lab itself shows
       S.cords = {}; S.cordsFor = p.cords; if (p.cords === 'all') webLinks({}).forEach(l => { S.cords[l.join('>')] = 1; }); }
    if (p.setup === 'roles') S.R = { L: rolesNew(domeP(p, 'L')), R: rolesNew(domeP(p, 'R')) }; if (p.setup === 'web') { S.W = webNew(webP(p)); S.W0 = webNew(WHOLE); S.rows = [webRead(S.W, webP(p))]; const o = S.B && S.keepB ? S.B.out : {}; S.B = { out: {} }; LIFT.forEach(k => { S.B.out[k] = !p[k] && (!p.wait || !!o[k]); }); S.keepB = false; } if (p.setup === 'levels') { S.L = levelsNew(levelsP(p)); S.LA = EAT.map(w => levelsNew(lvP(p, w))); S.LV = ropesNew(p); } if (p.setup === 'ten') { S.X = tenNew(tenP(p)); S.sorted = sortGrains(p); S.N = { total: p.pour, add: 0, day: 0, bare: false, endT: null }; S.C = { act: 1, u: 0, note: null }; } if (p.setup === 'pyramid') { S.Y = pyramidNew(pyrP(p)); S.ended = false; const k = [p.pv, p.place, p.days].join(); if (S.triesFor !== k || !S.keep) { S.tries = []; S.triesFor = k; } S.keep = false; }
    S.v = view(S);
  }
  const ease1 = (a, b, k) => Math.abs(b - a) < .002 ? b : a < b ? Math.min(b, a + k) : Math.max(b, a - k);
  /* the ropes of the levels tab. n: meals pulled out of each eater, tied: ropes knotted to the Sun, act: the rope in the student's hand */
  const SEA3 = ['whale', 'otter', 'salmon'], ropesOf = p => p.lv === 'dinner' ? ['you'] : SEA3, chainOf = (p, w) => lvLadder(w, p['m_' + w]).slice(0, -1).reverse();      // what it ate, what that ate, … down to the producer
  const ropesNew = p => { const full = !p.sun, o = { n: {}, a: {}, tied: {}, act: null, note: null, wait: 0, end: 0 }; EAT.forEach(w => { o.n[w] = o.a[w] = full ? chainOf(p, w).length : 0; o.tied[w] = full; }); return o; };
  const SAYS = { diatom: 'Diatoms make', seaweed: 'Seaweed makes', kelp: 'Kelp makes' };
  function ropePull(S, w) { const p = S.p, R = S.LV, C = chainOf(p, w); if (R.tied[w]) return; R.act = w; if (R.n[w] < C.length) { R.n[w]++; R.note = null; } else R.note = { w, t: S.ta, text: 'It ate nothing', sub: (SAYS[C[C.length - 1].id] || 'It makes') + ' food from light' }; }
  function ropeTie(S, w) { const p = S.p, R = S.LV, C = chainOf(p, w), k = R.n[w]; if (R.tied[w]) return; R.act = w; if (!k) R.note = { w, t: S.ta, text: 'The knot slips', sub: 'pull first: what did it eat?' }; else if (k < C.length) R.note = { w, t: S.ta, text: 'The knot slips', sub: C[k - 1].name + ' cannot live on light. What did it eat?' }; else { R.tied[w] = true; R.note = null; R.act = null; } }
  function ropeAuto(S) { const p = S.p, w = ropesOf(p).find(q => !S.LV.tied[q]); if (w) S.LV.n[w] < chainOf(p, w).length ? ropePull(S, w) : ropeTie(S, w); }      // a preset or a guided step may let the lab pull
  const foodGone = (p, w) => { const g = levelsGoneDays(lvP(p, w)); return g[g.length - 2]; };      // days of dark until its food has gone
  const darkAnswer = p => { const g = SEA3.map(w => foodGone(p, w)), m = Math.min(...g), q = SEA3.filter((w, i) => g[i] === m); return q.length > 1 ? 'tie' : q[0]; };
  const lvP = (p, w) => Object.assign(levelsP(p), { who: w, meal: p['m_' + w] });
  function step(S, dt) {
    const p = S.p; S.ta += dt;
    if (p.setup === 'roles') { ['L', 'R'].forEach(k => rolesStep(S.R[k], domeP(p, k), dt * 2.5)); S.ts = S.R.L.t; }
    if (p.setup === 'web') { const go = gone(p).every(k => S.B.out[k]), w = go ? Math.min(p.years - S.W.t, dt * .215) : 0; if (w > 0) { webStep(S.W, webP(p), w); webStep(S.W0, WHOLE, w); if (S.W.t - S.rows[S.rows.length - 1].t > .04 || S.W.t >= p.years) S.rows.push(webRead(S.W, webP(p))); } S.ts = S.W.t; }
    if (p.setup === 'levels') {
      const R = S.LV; S.ts += dt; EAT.forEach(w => { R.a[w] = ease1(R.a[w], R.n[w], dt * 2.6); });
      if (p.auto && p.sun) { R.wait += dt; if (R.wait > .75) { R.wait = 0; ropeAuto(S); } } if (ropesOf(p).every(w => R.tied[w])) R.end += dt;
      if (!p.sun) { const last = Math.max(...SEA3.map(w => { const q = levelsGoneDays(lvP(p, w)); return q[q.length - 1]; })), d = Math.min(dt * 24, Math.max(0, last - S.L.t)); if (d > 0) { levelsStep(S.L, levelsP(p), d); S.LA.forEach((q, i) => levelsStep(q, lvP(p, EAT[i]), d)); } }
    }
    if (p.setup === 'ten') { if (p.view === 'nest') { const N = S.N; if (N.total > 0 && !N.add && N.day < p.nestDays) { const last = nestDayOf(p, N.total); N.day = Math.min(p.nestDays, last, N.day + dt * 1.35); N.bare = N.day < p.nestDays && N.day >= last - 1e-6; } if (N.day >= p.nestDays - 1e-9 && N.endT == null) N.endT = S.ta; S.ts = N.day; } else if (S.C.act === 2) { S.C.u = Math.min(1, S.C.u + dt / 6); } else { S.ts = Math.min(1, S.ts + dt / 15); tenStep(S.X, tenP(p), Math.max(0, S.ts - S.X.t)); } }
    if (p.setup === 'pyramid') { if (p.pv === 'tower') { pyramidStep(S.Y, pyrP(p), dt * Math.max(4, p.days / 15)); S.ts = S.Y.t; } else if (!S.ended) { const s = scoopOf(p), was = jarAt(p, s, S.ts); S.ts = Math.min(p.days, was.bare ? was.bareDay : S.ts + dt * (S.ts < 20 ? 6 : Math.max(8, p.days / 11))); const q = jarAt(p, s, S.ts); if (q.bare) S.ts = q.bareDay; if (q.bare || S.ts >= p.days - 1e-9) { S.ended = true; S.tries.push({ s, got: q.got, left: q.left, bare: q.bare, day: q.bareDay, full: jarFull(p, s) }); } } }
    S.v = view(S);
  }
  function view(S) {
    const p = S.p;
    if (p.setup === 'roles') {
      const A1 = S.R.L, B1 = S.R.R, day = A1.t, done = day >= 30, dead = p.pair === 'dead', nL = dead ? 'left' : SHORT_[p.left], nR = dead ? 'right' : SHORT_[p.right], v = { L: { mass: A1.m }, R: { mass: B1.m }, day, done };
      v.head = day < .01 ? (dead ? 'Two heaps of dead kelp, 50 g each, in clear domes' : 'Two clear domes on the sea floor, 50 g in each, one lamp for both') : (done ? 'After 30 days: ' : 'Day ' + f0(day) + ': ') + nL + ' ' + A1.m.toFixed(done ? 0 : 1) + ' g, ' + nR + ' ' + B1.m.toFixed(done ? 0 : 1) + ' g';
      v.sub = 'floor of a kelp forest, Monterey Bay · ' + (dead ? '' : 'the days are speeded up · ') + 'mass as it would be in air · small rates are estimates'; return v;
    }
    if (p.setup === 'web') {
      const r = webRead(S.W, webP(p)), t = S.W.t, done = t >= p.years - 1e-9, tw = webRead(S.W0, WHOLE), todo = gone(p).filter(k => !S.B.out[k]), v = Object.assign({}, r, { done, twin: Object.assign({}, tw, { out: tw.outShare }), todo, go: !todo.length, here: { stars: !S.B.out.stars, otters: !S.B.out.otters, urchins: !S.B.out.urchins }, path: !!S.cords['kelp>urchins'] && (!!S.cords['urchins>stars'] || !!S.cords['urchins>otters']), day: t, out: r.outShare, alive: { kelp: r.kelp > .5, urchins: p.urchins && r.urchins > .5, stars: p.stars, otters: p.otters, snails: r.kelp > .12 * r.kelp0, crabs: r.kelp > .12 * r.kelp0 }, going: { stars: !p.stars && r.stars >= .5, otters: !p.otters && r.otters >= .5 }, graze: clamp(r.kelp / r.kelp0, 0, 1), count: { kelp: f0(r.kelp) + ' plants', urchins: f0(r.urchins) + ' counted', stars: '', otters: '' } });
      const c = r.kelp / r.kelp0, web8 = p.cords !== 'path' && !gone(p).length && Object.keys(S.cords).length === 8; v.head = web8 ? 'All eight cords: this is the food web. Every path begins at the kelp' : t < .01 ? (S.ta > 0 && todo.length ? 'Lift out the ' + todo.map(k => gn[k]).join(' and the ') + '. The clock waits' : 'Two coves, just alike: ' + f0(r.kelp) + ' kelp plants and ' + f0(r.urchins) + ' urchins in each') : done && !S.p.stars && c < .93 && p.cords === 'path' ? (v.path ? 'That is the path: kelp to urchins, urchins to ' + (S.cords['urchins>stars'] ? 'stars' : 'otters') + '. Take one link out, and it breaks' : 'Stars never eat kelp. Join them: pull from each food to its eater') : (done ? 'After ' + p.years + (p.years === 1 ? ' year: ' : ' years: ') : 'Year ' + t.toFixed(1) + ': ') + f0(r.kelp) + ' kelp plants, ' + f0(r.urchins) + ' urchins' + (c < .1 ? '. The forest is gone' : c < .93 && r.outShare > .3 ? '. Urchins are out of their cracks, eating' : done && c > 1.07 ? '. The forest is thicker' : '');
      v.sub = 'animals drawn large · kelp and urchins on 20 square metres of each cove · a model of Monterey Bay, not a map'; return v;
    }
    if (p.setup === 'levels') {
      const R = S.LV, W = EAT, n = W.map(w => lvLadder(w, p['m_' + w]).length), on = ropesOf(p), left = S.LA.map(q => q.left), dark = p.sun ? 0 : S.L.t, g3 = SEA3.map(w => foodGone(p, w));
      const v = { levels: n, n: R.n, a: R.a, tied: R.tied, act: R.act, note: R.note && S.ta - R.note.t < 6 ? R.note : null, knots: on.filter(w => R.tied[w]).length, ropes: on.length, sun: p.sun, dark, leftAll: left, gone: g3, done: p.sun ? R.end > .5 : dark >= Math.min(...g3) + 3 };
      const hi = Math.max(...on.map(w => n[W.indexOf(w)])), who = on.filter(w => n[W.indexOf(w)] === hi).map(w => EATER[w]), out = SEA3.filter((w, i) => dark >= g3[i]).map(w => EATER[w]);
      v.head = !p.sun ? (dark < .5 ? 'The Sun goes out. Every lens hangs from light that is no longer there' : 'Day ' + f0(dark) + ' of dark: ' + (out.length ? 'no food left for the ' + out.map(q => q.split(' ').pop()).join(', ') : 'the food goes grey from the bottom up'))
        : v.done ? (p.lv === 'dinner' ? 'You ate ' + mealOf(p, 'you') + '. You are at level ' + n[0] : 'All three hang from sunlight. Highest: ' + who.join(' and ') + ', level ' + hi)
        : v.knots ? 'Tied to the Sun: ' + v.knots + ' of ' + v.ropes + (v.knots < v.ropes ? '. Pull out the next rope' : '') : on.some(w => R.n[w]) ? 'Pull again, or tie the rope to the Sun?' : p.lv === 'dinner' ? 'Your dinner is on the plate. What did it eat?' : 'A whale, an otter and a salmon, at one scale. What did they eat?';
      v.sub = p.lv === 'dinner' ? 'one meal shown for each · real animals eat a mixture · × tells how much larger a lens shows its food' : 'animals at one true scale · real animals eat a mixture · × tells how much larger a lens shows its food'; return v;
    }
    if (p.setup === 'ten') {
      if (p.view === 'nest') {
        const N = S.N, d = N.day, c = Math.min(N.total, nestNeed(p, d)), done = N.endT != null, k = p.brood === 'five' && p.nestDays === 16, v = { day: d, eaten: c, total: N.total, add: N.add, left: Math.max(0, N.total - c), bare: N.bare, brood: p.brood, unit: p.brood === 'ten' ? 10 : 1, done, weigh: done && k && S.ta - N.endT > 1, endT: (N.endT || 0) + 1, pouring: N.add > 0, running: N.total > 0 && !N.add && !N.bare && !done && S.ta > 0 };
        v.head = v.weigh ? 'On a balance: ' + f0(c) + ' caterpillars against the five chicks they fed' : done ? 'Day ' + p.nestDays + ': they have eaten ' + f0(c) + ' caterpillars. ' + f0(v.left) + ' are left over' : N.bare ? 'Bare on day ' + f0(Math.max(1, Math.ceil(d - 1e-6))) + '. They need food for ' + p.nestDays + (p.nestDays === 1 ? ' day' : ' days') : !N.total ? (N.add ? 'Is this hill big enough? ' + f0(N.add) + ' caterpillars' : 'The chicks have hatched, and the board is empty') : 'Day ' + f0(Math.max(1, Math.ceil(d - 1e-6))) + ': ' + f0(c) + ' eaten, ' + f0(v.left) + ' left';
        v.sub = v.weigh ? 'both masses are estimates · chicks drawn large' : (v.unit > 1 ? 'one caterpillar drawn stands for ten' : 'one caterpillar drawn for each one') + ' · chicks and nest drawn large · 390 to 570 a day for five chicks is one estimate'; return v;
      }
      const { q, go } = S.sorted, C = S.C, two = C.act === 2, bird1 = p.animal === 'chickadee', L2 = birdOf(q.growth * 10); if (two && !C.go) C.go = grainsTo(L2);
      const run = two ? C.go : go, N = run.length, sort = two ? C.u : S.ts, count = [0, 0, 0]; if (p.leaf > 0) run.forEach((b, i) => { if (clamp((sort - i / N * .86) / .14, 0, 1) >= 1) count[b.tray]++; }); const done = S.ts >= 1, w = bird1 || two ? 'chickadee' : 'caterpillar', end = sort >= 1;
      const v = { grains: q, go: run, N, sort, count, two, who: w, ask2: done && !two && !bird1 && q.growth > 0, eaten: tenRates(tenP(p)).eaten, body: S.X.body, done, unit: q.unit / 10, note: C.note && S.ta - C.note.t < 5 ? C.note : null, chain: [N, q.growth * 10, L2[2]] };
      v.ownUnits = two ? 0 : p.leaf ? q.fromBody * q.unit : 100 - S.X.body;      // the red grains: as large a share of a unit as a grain of food, as long as they fit into the glass
      const same = p.leaf > 0 && v.ownUnits / v.unit + q.warmth * 10 < 1080; v.ownBig = v.ownUnits > 0 && !same; v.ownPer = v.ownBig && p.leaf > 0 && v.ownUnits > 20 ? 5 : 1; v.ownN = Math.min(560, Math.round(same ? v.ownUnits / v.unit : v.ownUnits / v.ownPer)); v.ownSay = v.ownUnits < 10 ? v.ownUnits.toFixed(1).replace(/\.0$/, '') : f0(v.ownUnits);
      v.head = two ? (end ? 'Of 1,000 grains of leaf, ' + count[2] + ' are left as bird' : 'The bird eats the ' + q.growth * 10 + ' grains of caterpillar') : !p.leaf ? (done ? 'It ate nothing and burned ' + f0(100 - S.X.body) + ' units of its own body to stay alive' : 'No food today. The ' + w + ' must still stay alive') : S.ts < .005 ? 'The food holds 1,000 grains of energy. Where will they go?' : done ? (v.ask2 && S.ta ? q.growth * 10 + ' of 1,000 are new caterpillar. Which jar can the bird eat?' : 'Of 1,000: ' + count[0] + ' in droppings, ' + count[1] + ' as warmth, ' + count[2] + ' became ' + w + (q.fromBody ? '. It lost some of its own body' : '')) : 'So far: droppings ' + count[0] + ', warmth ' + count[1] + ', new body ' + count[2];
      v.sub = two ? 'one grain is a thousandth of the leaf’s energy · this is a grown bird; a chick that is still growing keeps more' : p.leaf ? '1,000 grains stand for all the energy in one day’s food (' + f0(v.eaten) + ' units)' + (q.fromBody ? v.ownBig ? ' · one large red grain: ' + v.ownPer + (v.ownPer > 1 ? ' units' : ' unit') + ' of its own body, as much as ' + f0(v.ownPer / v.unit) + ' small ones' : ' · red grains of the same size: its own body' : '') : 'it ate nothing · one red grain is 1 unit of its own body'; return v;
    }
    if (p.pv !== 'tower') {      // the jar
      const J = jarOf(p), s1 = scoopOf(p), q = jarAt(p, s1, S.ts), T = S.tries, best = T.reduce((m, x) => x.full ? Math.max(m, x.got) : m, 0), full = jarFull(p, s1), top = jarBest(p), pl = p.place === 'springs' ? 'plants' : 'algae';
      const v = { day: S.ts, left: q.left, got: q.got, bare: q.bare, bareDay: q.bareDay, stand: J.S0, full, grow: J.g * q.left / J.S0, scoop: s1, unit: p.place === 'springs' ? 20 : 1, running: S.ta > 0 && !S.ended, best, tries: T.length, animals: pyrLevels({ place: p.place, show: 'grams' }, 0).slice(1).reduce((m, l) => m + l.stand, 0), done: S.ended && (best >= top * .97 || T.length > 3) };
      v.head = !S.ta ? SAYG(J.S0) + ' g of ' + pl + ' in a jar, and ' + SAYG(v.animals) + ' g of animals that live on it' : q.bare ? 'Day ' + f0(q.bareDay) + ': the jar is bare. You took out ' + SAYG(q.got) + ' g in all' : S.ended ? 'After ' + f0(p.days) + ' days: ' + SAYG(q.got) + ' g taken out, ' + (full ? 'and the jar is still full: ' + SAYG(q.left) + ' g' : 'but only ' + SAYG(q.left) + ' g are left in the jar') : 'Day ' + f0(S.ts) + ': ' + SAYG(q.got) + ' g taken out, ' + SAYG(q.left) + ' g in the jar';
      v.sub = 'one cube is ' + v.unit + (v.unit === 1 ? ' gram' : ' grams') + ' · small life drawn large · one square metre of ' + (p.place === 'springs' ? 'Silver Springs, Florida' : 'the English Channel') + ' · growth: our own simple rule'; return v;
    }
    const t = S.Y.t, P1 = pyrP(p), L = pyrLevels(P1, t), en = p.show === 'energy', U = unitOf_(p), T = pyrTotals(P1, t), done = t >= p.days - 1e-6, v = { t, done, totals: T, unit: U, slabs: L.map(l => { const q = en ? l.energy : l.grams; return { id: l.id, name: l.name, level: l.level, amount: q, n: q / U, said: (q >= 20 ? f0(q) : q.toFixed(1)) + (en ? ' Cal' : ' g') }; }) };
    const d = T.algae - T.animals, pr = p.place === 'springs' ? 'plants' : 'algae'; v.head = (t < .5 ? 'Today' : (t >= 364.5 ? 'After a year' : 'After ' + f0(t) + ' days')) + ': ' + (en && t < .5 ? 'no energy counted yet' : pr + ' ' + f0(T.algae) + (en ? '' : ' g') + ', all the animals ' + f0(T.animals) + (en ? ' Calories' : ' g') + (en ? '' : Math.abs(d) <= .05 * Math.max(T.algae, T.animals) ? '. The two are about level' : d < 0 ? '. The bottom weighs less than what stands on it' : '. The bottom weighs the most'));
    v.sub = 'one cube is ' + U + (en ? ' food Calories' : U === 1 ? ' gram' : ' grams') + ' · life drawn large, depth squashed · 1 square metre of ' + (p.place === 'springs' ? 'Silver Springs, Florida' : 'the English Channel') + ' · ' + (en ? 'energy taken in or grown since you started the clock' : 'what is there today plus all grown since'); return v;
  }
  const unitOf_ = p => p.show === 'energy' ? (p.place === 'springs' ? 100 : 5) : p.place === 'springs' ? 20 : 1;

  function onDrag(S, e) {
    const p = S.p, set = (k, v) => { if (p[k] !== v) { p[k] = v; setup(S); } }, id = e.id;
    if (id === 'dish' || id === 'bl' || id === 'br') { if (e.phase === 'end') { const k = id === 'dish' ? 'food' : id; if (!A().choose(k, !p[k])) set(k, !p[k]); } return; }
    if (id.slice(0, 2) === 'w_') {
      const k = id.slice(2); if (e.phase === 'end') {
        const far = S.pull && S.pull.far, full = p.cords !== 'path', up = S.pull && (S.pull.at[2] > BAY.top + .10 || !full && k !== 'otters' && !(S.v.done) && S.pull.at[2] > NODES[k].at[2] + .45); S.pull = null; let best = null, bd = 60; if (far && (full || S.v.done)) (S.rings || Object.keys(NODES)).forEach(n => { if (n === k) return; const q = G3().at(S, NODES[n].at), d = Math.hypot(q.x - e.x, q.y - e.y); if (d < bd) { bd = d; best = n; } });
        if (best) { if (webLinks({}).some(l => l[0] === k && l[1] === best)) { const c = k + '>' + best; if (S.cords[c]) delete S.cords[c]; else S.cords[c] = 1; S.note = null; } else S.note = { t: S.ta, a: k, b: best, back: webLinks({}).some(l => l[0] === best && l[1] === k) }; S.v = view(S); return; } const lift = LIFT.includes(k), out = q => { S.B.out[k] = q; S.keepB = true; if (p[k] === q && !A().choose(k, !q)) set(k, !q); S.keepB = false; S.v = view(S); }; if (lift && !S.ta) return; if (lift && S.B.out[k]) { if (!far && !(S.v.done && p.cords === 'path')) { out(false); return; } } else if (lift && (up || !far && S.v.todo.includes(k))) { out(true); return; } S.v = view(S); return;
      }
      if (e.phase === 'start') { S.pull0 = [e.x, e.y]; S.note = null; } S.pull = { from: NODES[k].at, at: under(S, e.x, e.y, NODES[k].at), far: Math.hypot(e.x - S.pull0[0], e.y - S.pull0[1]) > 14 }; S.v = view(S); return;
    }
    if (/^(rope|sun)_/.test(id)) {      // pull a rope for the next meal, or knot it to the Sun; not before the guess
      const [k, w] = id.split('_'); if (e.phase === 'start') { S.pull0 = [e.x, e.y]; S.tug = 0; S.pullW = w; return; } if (e.phase === 'move') { S.tug = k === 'rope' ? clamp(e.y - S.pull0[1], 0, 40) : 0; return; } S.tug = 0; if (!S.ta || !p.sun) return;
      if (k === 'sun') ropeTie(S, w); else if (e.y - S.pull0[1] > -30) ropePull(S, w); S.v = view(S); return;
    }
    if (id === 'sack') {      // pull down to tip it out, let go to let them eat
      const N = S.N, M = POURMAX[p.brood]; if (!S.ta || !N || N.endT != null) return; if (e.phase === 'start') { S.pull0 = [e.x, e.y]; N.add = 0; } else { const u = clamp((e.y - S.pull0[1]) / 170, 0, 1), st = M / 200; N.add = Math.min(M - N.total, Math.round(M * Math.pow(u, 1.5) / st) * st); if (e.phase === 'end') { N.total += N.add; if (N.add) N.bare = false; N.add = 0; } } S.v = view(S); return;
    }
    if (id.slice(0, 4) === 'jar_') {      // which jar can the bird eat?
      if (e.phase !== 'end' || !S.v.ask2) return; const k = TRAYS[+id[4]].k; if (k === 'growth') S.C = { act: 2, u: 0, note: null }; else S.C.note = { i: +id[4], t: S.ta, text: k === 'droppings' ? 'The bird does not eat droppings' : 'This warmth has gone into the air', sub: k === 'droppings' ? 'beetles, fungi and bacteria do' : 'nobody can eat it' }; S.v = view(S); return;
    }
    if (id.slice(0, 5) === 'dish_') { if (e.phase === 'end') { const i = +id[5]; if (!A().choose('m_you', i, i)) set('m_you', i); } return; }
    if (e.phase !== 'move') return;
    if (id === 'light') { const D = DOME, u = along(S, [0, D.y, D.lamp(0)], [0, D.y, D.lamp(1)], e); set('light', Math.round(u * 20) / 20); }
    if (id === 'leaf') { if (S.v0 == null || S.v0t !== S.dragN) { S.v0 = p.leaf; } set('leaf', clamp(p.leaf + Math.round(-e.dy / 3) * 5, 0, 200)); }

    if (id === 'scoop') { if (!S.ta && S.ts === 0 && false) return; const N1 = SCOOPS[p.place === 'springs' ? 'springs' : 'channel'], a1 = [JB.rail[0], JB.rail[1] - .01, JB.z0], b1 = [JB.rail[0], JB.rail[1] - .01, JB.z0 + JB.dz * (N1.length - 1)], q = N1[Math.round(along(S, a1, b1, e) * (N1.length - 1))]; if (q !== scoopOf(p)) { p[p.place === 'springs' ? 'takeS' : 'take'] = q; S.keep = true; const ta = S.ta; setup(S); S.ta = ta; S.v = view(S); } }
    if (id === 'clock') { const d = Math.round(along(S, [PV.x0, PV.ry, PV.rz], [PV.x1, PV.ry, PV.rz], e) * 73) * 5; if (!S.ta) return; S.Y.t = Math.min(d, p.days); S.ts = S.Y.t; S.v = view(S); }
  }
  function onPointer(S, x, y, down, type) { if (type === 'pointerdown' && kit()) kit().chipHit(S, x, y); }
  const LOW = S => S.p.setup === 'levels' ? -.15 : S.p.setup === 'ten' && S.p.view === 'nest' ? -.25 : S.p.setup === 'pyramid' ? .08 : .04;      // the camera stays above the bench, the ground and the sea
  function drawStage(S, g) { if (!S.v) S.v = view(S); if (S.cam) S.cam.phi = Math.max(LOW(S), S.cam.phi); DRAW[S.p.setup](S, g); }
  /* ============================================================
     THE STAGES — drawn in GL3 with the living things of a3-g7d.js. Every stage reads S.v.
     ============================================================ */
  const kit = () => window.KITMS, G3 = () => window.GL3, A = () => window.A3_7D;
  const fmt = (v, d) => (+v).toLocaleString('en', { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 }), nar = g => g.w < 640;
  function under(S, x, y, near) { const c = S.cam, q = G3().at(S, near), m = q.z / c._k; return near.map((v, i) => v + c.r[i] * (x - q.x) * m - c.u[i] * (y - q.y) * m); }
  function along(S, a, b, e) { const p = G3().at(S, a), q = G3().at(S, b), dx = q.x - p.x, dy = q.y - p.y; return clamp(((e.x - p.x) * dx + (e.y - p.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); }
  function plate(K, w, h, at, text, o) { o = o || {}; const s = K.screen(w, h, Object.assign({ at, rot: o.rot || [Math.PI / 2, 0, 0], px: 512, lit: false }, o.in ? { in: o.in } : {})); s.write = t => s.paint(t, (x, W, H) => { x.fillStyle = o.bg || '#F3EFE2'; x.fillRect(0, 0, W, H); x.fillStyle = o.ink || '#1E2630'; let f = H * .62; do { x.font = '700 ' + f + 'px "IBM Plex Sans",sans-serif'; f *= .95; } while (x.measureText(t).width > W * .92); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, W / 2, H * .54); }); s.write(text); return s; }
  const skin = { color: '#FFFFFF', vertexColors: true, roughness: .55 };
  const body = (K, geo, o) => K.mesh(geo, o && o.mat || 'gloss', Object.assign({ m: Object.assign({}, skin, { side: K.T.DoubleSide }, o && o.mm) }, o));
  const reefZ = a => (x, y) => .09 * a.fbm(x * 1.6 + 4, y * 1.6, 4) + .045 * a.fbm(x * 7, y * 7, 3);
  function reef(K, a, w, d, Z, o) { return a.land(K, w, d, Z, (x, y, z, s) => { const m = a.fbm(x * 22, y * 22, 3), n = a.fbm(x * 4, y * 4, 3); return a.mixc(a.mixc(a.hex('#6A766C'), a.hex('#AAA48A'), n), a.hex('#A86A7C'), a.smooth(.55, .7, a.fbm(x * 9 + 2, y * 9, 3)) * .7).map(v => v * (.7 + .6 * m)); }, Object.assign({ nx: 170 }, o)); }

  /* ---------------- 1 · two domes under one lamp ---------------- */
  const DOME = { X: { L: -.52, R: .52 }, y: .12, z: .10, r: .33, lamp: v => .84 + .36 * (1 - v), dish: [0, -.66, .06] };
  const SHORT_ = { seaweed: 'seaweed', kelp: 'kelp', anemone: 'anemones', urchin: 'urchin', dead: 'dead kelp' };
  function thing(K, a, k, o) { const g = K.group(o); if (k === 'seaweed') body(K, a.redweed(K), { in: g }).scale.setScalar(.36); if (k === 'kelp') [0, 1, 2].forEach(i => { const b = body(K, a.blade(K), { in: g, at: [-.16 + i * .03, -.05 + i * .05, .05 + i * .035], rot: [0, -.18 - i * .10, i * .16 - .1] }); b.scale.setScalar(.36); }); if (k === 'anemone') body(K, a.berries(K, 26), { in: g }).scale.setScalar(.34); if (k === 'urchin') body(K, a.urchin(K), { in: g }).scale.setScalar(.27); return g; }
  function drawRoles(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, D = DOME, dead = p.pair === 'dead';
    const sc = G.scene(S, 'domes' + dead + (g.w < 640), K => {
      const T = K.T, sea = a.undersea(K, { top: 1.62, near: 3.4, far: 9.5, shafts: 7 }), Z0 = reefZ(a), Z = (x, y) => { const f = Math.exp(-Math.pow(Math.hypot(x / 1.15, (y - D.y + .1) / .60), 6)); return Z0(x, y) * (1 - f) + .045 * f; }; reef(K, a, 5, 3.4, Z, { at: [0, .35, 0] });
      const r = a.rng(4), pl = []; [[-1.75, .9], [-1.2, 1.25], [-.62, 1.45], [.1, 1.55], [.75, 1.4], [1.3, 1.2], [1.8, .85], [-1.95, .3], [2.0, .25]].forEach(([x, y], i) => pl.push([x, y, Z(x, y), 1.75 + .3 * r(), i])); const kp = a.kelp(K, pl, 1.60, { leaf: .22, blades: 34 });
      const fish = a.shoal(K, a.fish(K, 'garibaldi'), 3), rf = a.shoal(K, a.fish(K, 'rockfish'), 4), ur = a.many(K, 16, a.urchin(K)); for (let i = 0; i < 16; i++) { const x = (r() - .5) * 4.2, y = .75 + r() * .8; ur.at(i, x, y, Z(x, y) - .004, .06 + .03 * r()); } ur.done();
      const dome = K.lathe ? x => { K.cyl(D.r + .06, .05, 'plastic', { at: [x, D.y, .035], m: { color: '#D8DEE0', roughness: .4 } }); K.cyl(D.r + .02, .012, 'steel', { at: [x, D.y, .084] }); K.lathe([[D.r, 0]].concat([...Array(19)].map((_, i) => { const q = i / 18 * Math.PI / 2; return [Math.cos(q) * D.r, .14 + Math.sin(q) * D.r * .92]; })), 'glass', { at: [x, D.y, D.z], order: 8, m: { opacity: .10, color: '#E4F6FA', userData: { rim: .75 } } }); K.lathe([[D.r, 0], [D.r + .012, 0], [D.r + .012, .02], [D.r, .02]], 'brass', { at: [x, D.y, D.z - .002] }); } : null; dome(D.X.L); dome(D.X.R);
      const mt = ['L', 'R'].map(k => K.meter('GRAMS NOW', { at: [D.X[k], D.y - .48, .055], w: .28, h: .16 })), dm = K.meter('DAY OF 30', { at: [0, D.y - .30, .055], w: .22, h: .13 });
      /* one lamp and one black curtain for both, or nothing over dead kelp: it does not need light */
      const lamp = K.group({ at: [0, D.y, 1] }), li = [], cone = []; let bulb = null, cur = null; if (!dead) {
        K.rod([1.02, D.y + .22, .05], [1.02, D.y + .22, 1.36], .016, 'steel'); K.rod([1.02, .22, .03], [.60, .02, .03], .012, 'steel', { in: lamp }); K.box([1.46, .16, .05], 'plastic', { in: lamp, at: [0, 0, .02], m: { color: '#22303A' } }); bulb = K.box([1.38, .11, .012], 'glow', { in: lamp, at: [0, 0, -.010], m: { color: '#FFF7DC' } });
        ['L', 'R'].forEach(k => { li.push(K.lamp('#FFF3CF', 0, { at: [D.X[k], 0, -.05], in: lamp })); cone.push(K.lathe([[.20, -.02], [D.r * 1.02, -.60]], new T.MeshBasicMaterial({ color: '#FFF4C8', transparent: true, opacity: .12, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false }), { in: lamp, at: [D.X[k], 0, 0], cast: false, order: 7 })); });
        cur = K.group({ at: [0, 0, D.z] }); const cloth = { color: '#10151A', side: T.DoubleSide, roughness: 1 }; K.box([2.0, .02, 1], 'matt', { in: cur, at: [0, D.y + .42, .5], bevel: 0, m: cloth }); [-1, 1].forEach(x => K.box([.02, .52, 1], 'matt', { in: cur, at: [x, D.y + .17, .5], bevel: 0, m: cloth }));
      }
      const inside = {}, ghost = {}, put = (k, x) => { inside[k] = thing(K, a, k, { at: [x, D.y, D.z] }); ghost[k] = thing(K, a, k, { at: [x, D.y, D.z] }); ghost[k].traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = .30; o.material.depthWrite = false; o.material.vertexColors = false; o.material.color.set('#EAF6FA'); o.material.emissive && o.material.emissive.set('#6C828A'); o.castShadow = false; } }); };
      if (!dead) { ['seaweed', 'kelp'].forEach(k => put(k, D.X.L)); ['anemone', 'urchin'].forEach(k => put(k, D.X.R)); }
      const nb = 160, bits = ['L', 'R'].map(() => a.many(K, nb, a.blade(K), { two: 1, mat: 'gloss' })), bp = [...Array(nb)].map(() => { const q = r() * TAU, d = Math.sqrt(r()) * .24; return [Math.cos(q) * d, Math.sin(q) * d, r() * TAU, r(), r()]; }), Q = new T.Quaternion(), E = new T.Euler();
      const shr = a.shoal(K, a.krill(K), 44), sp = [...Array(44)].map(() => [r() * TAU, .10 + .15 * r(), .12 + .24 * r(), r()]), meal2 = a.many(K, 6, a.blade(K), { two: 1, mat: 'gloss' }), bub = K.swarm(30, .007, 'glass', { cast: false, order: 9, m: { color: '#FFFFFF', opacity: .55 } });
      let glass = null, polyp = null, prey = null; if (!dead) { const n1 = g.w < 640, R1 = n1 ? .20 : .25; glass = K.group({ at: n1 ? [.80, -.30, 1.02] : [1.24, -.30, .97], rot: [0, 0, n1 ? -.26 : -.40] }); K.mesh(new T.CircleGeometry(R1 * .98, 40).rotateX(Math.PI / 2), 'glow', { in: glass, at: [0, .035, 0], cast: false, m: { color: '#0E3A48', fog: false, side: T.DoubleSide } }); K.lathe([[R1 * .96, -.018], [R1 * 1.08, -.018], [R1 * 1.10, 0], [R1 * 1.08, .018], [R1 * .96, .018], [R1 * .94, 0]], 'brass', { in: glass, rot: [Math.PI / 2, 0, 0] }); if (!n1) K.rod([0, .02, -R1 * 1.05], [0, .02, -.93], .012, 'brass', { in: glass }); const scl = K.group({ in: glass, at: [0, -R1 * .62, -R1 * .52], rot: [.42, 0, 0] }); scl.scale.setScalar(R1 * 1.66); polyp = a.polyp(K, { in: scl }); prey = body(K, a.krill(K), { in: scl }); }
      const dish = K.group({ at: D.dish }); if (!dead) K.vessel([[0, .004], [.10, .004], [.16, .05], [.165, .085]], { in: dish, at: [0, 0, 0], t: .004 });
      /* dead kelp: a bottle of bacteria before each dome, and one round glass on each */
      const lens = [], bottle = []; if (dead) ['L', 'R'].forEach(k => { const x = D.X[k], e = K.group({ at: [x, D.y + .20, .86], rot: [-.08, 0, 0] }); K.lathe([[.21, 0], [.24, 0], [.245, .02], [.238, .04], [.215, .04], [.21, .03]], 'brass', { in: e, rot: [Math.PI / 2, 0, 0] }); lens.push(K.screen(.43, .43, { in: e, at: [0, -.012, 0], rot: [Math.PI / 2, 0, 0], px: 512, clear: true })); K.rod([x, D.y + .24, .06], [x, D.y + .24, .63], .012, 'brass'); const b = K.group({ at: [x + .30, D.y - .52, .055] }); K.lathe([[0, 0], [.045, 0], [.050, .01], [.050, .10], [.020, .13], [.020, .16], [0, .16]], 'gloss', { in: b, m: { color: '#7A5A2A', roughness: .25 } }); K.cyl(.026, .03, 'plastic', { in: b, at: [0, 0, .16], m: { color: '#E8E2D0' } }); bottle.push(b); });
      const paintLens = (lz, n) => lz.paint(String(n), (c, w) => { const R = w / 2, q = a.rng(6); c.beginPath(); c.arc(R, R, R - 1, 0, TAU); c.clip(); c.fillStyle = '#7A6428'; c.fillRect(0, 0, w, w); for (let i = 0; i < 40; i++) { c.strokeStyle = 'rgba(50,38,12,.45)'; c.lineWidth = 5; const y = i * 14; c.beginPath(); for (let x = 0; x <= w; x += 22) c.lineTo(x, y + 6 * Math.sin(x * .03 + i) + (x / 22 % 2) * 4); c.stroke(); } for (let i = 0; i < n; i++) { const x = q() * w, y = q() * w, t = q() * 3.14; c.save(); c.translate(x, y); c.rotate(t); c.fillStyle = ['#E8F4D8', '#CFE6F2', '#F6E9C8'][i % 3]; c.strokeStyle = 'rgba(20,30,10,.6)'; c.lineWidth = 1.5; c.beginPath(); if (i % 4) c.roundRect(-15, -5, 30, 10, 5); else c.arc(0, 0, 7, 0, TAU); c.fill(); c.stroke(); c.restore(); } });
      return s => {
        const q = s.v, t = s.ta || 0, P = s.p; sea.step(t, s.cam.dist); kp.tick(t); for (let i = 0; i < 3; i++) { const w = t * .16 + i * 2.1; fish.put(i, 1.6 * Math.cos(w), .95 + .30 * Math.sin(w), .72 + .16 * i, Math.atan2(.30 * Math.cos(w), -1.6 * Math.sin(w)), .17); } fish.done(); fish.tick(t); for (let i = 0; i < 4; i++) rf.put(i, -1.5 + i * .95, 1.0 + .05 * Math.sin(t * .3 + i), .32 + .05 * Math.sin(t * .4 + i * 2), i % 2 ? .3 : 2.9, .16); rf.done(); rf.tick(t);
        Object.keys(inside).forEach(k => { const side = k === P.left ? 'L' : k === P.right ? 'R' : null, m = side ? q[side].mass : 50, mr = clamp(m / 50, .02, 3), b0 = k === 'anemone' ? 1.24 : 1.08, up = k === 'kelp' ? Math.cbrt(mr) : Math.pow(mr, .8), wide = k === 'kelp' ? Math.cbrt(mr) : Math.pow(mr, .1); inside[k].visible = !!side; inside[k].scale.set(b0 * wide, b0 * wide, b0 * up); ghost[k].visible = !!side && Math.abs(m - 50) > 1.2; ghost[k].scale.setScalar(b0 * 1.005); });
        ['L', 'R'].forEach((k, z) => { const nn = dead ? Math.round(nb * clamp(q[k].mass / 50, 0, 1)) : 0; for (let i = 0; i < nn; i++) { E.set(bp[i][3] - .5, bp[i][4] - .5, bp[i][2]); Q.setFromEuler(E); bits[z].at(i, D.X[k] + bp[i][0], D.y + bp[i][1], D.z + .012 + .10 * bp[i][3] * (1 - Math.hypot(bp[i][0], bp[i][1]) / .26), [.075, .13, .075], Q); } bits[z].done(nn); mt[z].show(q[k].mass.toFixed(1), 'g', q[k].mass > 51 ? '#7CF0B0' : q[k].mass < 49 ? '#FFB27A' : '#BFE0F2'); if (dead) { const on = z ? P.br : P.bl; paintLens(lens[z], on ? Math.round(8 + 130 * clamp(q.day / 12, 0, 1) * clamp(q[k].mass / 14, .25, 1)) : 0); bottle[z].rotation.y = on ? 1.5 : 0; bottle[z].position.z = on ? .10 : .055; } });
        /* brine shrimp: some in the dish; when it is tipped, fifteen in each dome. An anemone's arms close on one and pull it in */
        for (let i = 0; i < 44; i++) { const h = sp[i], w = t * (.5 + h[3] * .5) + h[0]; if (dead) { shr.put(i, 0, 0, -9, 0, 0); continue; } if (i < 14) { shr.put(i, D.dish[0] + Math.cos(w) * h[1] * .42, D.dish[1] + Math.sin(w) * h[1] * .42, D.dish[2] + .045 + .02 * h[3], w + Math.PI / 2, .042); continue; }
          const right = i > 28, x = right ? D.X.R : D.X.L; if (!P.food || right && P.right === 'urchin') { shr.put(i, 0, 0, -9, 0, 0); continue; } const c = right && i < 35 ? (t * .13 + i / 6) % 1 : 0, hold = clamp((c - .40) * 6, 0, 1), j = i - 29, px = Math.cos(j * 1.05) * .10, py = Math.sin(j * 1.05) * .07 - .05, L3 = (u, v2) => u + (v2 - u) * hold; shr.put(i, x + L3(Math.cos(w) * h[1], px), D.y + L3(Math.sin(w) * h[1], py), D.z + L3(h[2] + .03 * Math.sin(t + i), .16), w + Math.PI / 2, .058 * (1 - clamp((c - .82) * 6, 0, 1))); } shr.done(); shr.tick(t);
        for (let i = 0; i < 6; i++) { E.set(.1, .1 * (i % 3), i * 1.05 + .5); Q.setFromEuler(E); meal2.at(i, D.X.R + Math.cos(i * 1.05) * .19, D.y + Math.sin(i * 1.05) * .17, D.z + .014, !dead && P.food && P.right === 'urchin' ? .12 : 0, Q); } meal2.done(); dish.rotation.x = 0;
        const L = dead ? 0 : P.light, nbu = Math.round(30 * clamp((L - .3) / .7, 0, 1)); for (let i = 0; i < 30; i++) { const h = sp[i], u = (t * (.10 + .06 * h[3]) + h[0]) % 1; bub.at(i, D.X.L + Math.cos(h[0] * 7) * .13 * (1 - u * .4) + .01 * Math.sin(t * 2 + i), D.y + Math.sin(h[0] * 7) * .10, D.z + .10 + .32 * u, i < nbu ? .6 + .6 * h[3] : 0); } bub.done();
        if (!dead) { lamp.position.z = D.lamp(L); li.forEach(o => { o.intensity = .7 * L; }); bulb.material.color.set('#3A3A34').lerp(new T.Color('#FFF7DC'), Math.sqrt(L)); cone.forEach(o => { o.material.opacity = .07 * L; }); cur.scale.z = D.lamp(L) - D.z + .05; } dm.show(fmt(q.day), '', '#BFE0F2');
        /* the magnified anemone: a shrimp drifts in, touches an arm, the arms fold over it, and open again */
        if (glass) { const show = P.right === 'anemone', fed = P.food && s.ta > 0; glass.visible = show; if (show) { const c = fed ? (t * .11) % 1 : .1, shut = clamp((c - .42) * 9, 0, 1) * (1 - clamp((c - .80) * 7, 0, 1)), u = clamp(c / .42, 0, 1); polyp.arms(shut, t); prey.visible = fed && c < .60; prey.position.set(-.34 + .36 * u, -.05, .74 - .26 * u + .03 * Math.sin(t * 5) * (1 - shut) - .16 * shut); prey.rotation.set(0, .6 * u, .3 * Math.sin(t * 6) * (1 - shut)); prey.scale.setScalar(.30 * (1 - .75 * clamp((c - .5) * 10, 0, 1))); } }
      };
    }, { radius: 1.9, focus: [0, .1, .3], light: [-.25, -.45, 1.3], key: 2.6, env: .5, frame: [[-1.24, -.84, -.13], [1.24, .4, dead ? 1.12 : 1.26]], frameN: [[-1.02, -.84, g.w > 480 ? -.16 : -.08], [1.02, .5, dead ? 1.12 : 1.28]], view: { theta: -Math.PI / 2, phi: .20 } });
    G.draw(g, S, sc, { bg: '#2C8FA3' });
    const N = nar(g), L = []; if (!dead) {
      G.handle(g, S, [0, D.y, D.lamp(p.light)], 'light', { r: N ? 12 : 14 }); L.push({ at: [0, D.y, D.lamp(p.light)], text: p.light > 0 ? 'lamp at ' + fmt(p.light * 100) + ' %' : 'lamp off', sub: N ? '' : 'a black curtain keeps the daylight out', side: N || p.light > .75 ? 't' : 'b', r: 8 });
      G.handle(g, S, [D.dish[0], D.dish[1], D.dish[2] + .05], 'dish', { r: N ? 12 : 15 }); L.push({ at: [D.dish[0], D.dish[1], D.dish[2] + .05], text: p.food ? 'fed every day' : N ? 'food' : 'live brine shrimp', sub: N ? '' : p.food ? 'tap to stop' : 'tap to feed both domes', side: 'b', r: 8, colour: '#FFE08A' });
      ['L', 'R'].forEach(k => { const w = k === 'L' ? p.left : p.right; const up = !N; L.push({ at: up ? [D.X[k] + (k === 'L' ? -.24 : .24), D.y - .24, D.z + .03] : [D.X[k] + (k === 'L' ? -.20 : .20), D.y - .2, D.z + .24], text: N ? SHORT_[w] : NAMES[w], sub: N ? '' : Math.abs(v[k].mass - 50) > 1.2 ? 'white outline: day 0' : k === 'L' && p.food ? 'the shrimp swim on' : '', side: up ? 'b' : k === 'L' ? 'l' : 'r', key: 1 }); }); if (p.right === 'anemone') L.push({ at: N ? [.80, -.32, .83] : [1.24, -.32, .72], text: N ? 'magnified' : 'one of them, magnified', sub: N || !v.done ? '' : p.food ? 'its arms fold over a shrimp' : 'its arms caught nothing', side: 'b' });
    } else ['L', 'R'].forEach((k, i) => { const on = i ? p.br : p.bl, at = [D.X[k] + .30, D.y - .52, .14]; G.handle(g, S, at, i ? 'br' : 'bl', { r: N ? 12 : 14 }); L.push({ at, text: on ? 'bacteria let in' : 'no bacteria', sub: N ? '' : on ? 'tap to keep them out' : 'tap to let them in', side: 'b', r: 8, colour: '#FFE08A' }); if (!N) L.push({ at: [D.X[k] + (i ? .18 : -.18), D.y + .18, 1.0], text: 'the kelp, magnified', sub: '5,000 times', side: i ? 'r' : 'l' }); });
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }

  /* ---------------- 2 · two coves, one of them the student's ---------------- */
  const BAY = { top: 1.36, C: { L: -1.02, R: 1.02 } };
  const NODES = { kelp: { at: [.40, -.34, .44], name: 'giant kelp' }, urchins: { at: [.80, -.74, .17], name: 'purple urchin' }, stars: { at: [1.32, -.64, .17], name: 'sunflower star' }, otters: { at: [.72, -.16, 1.38], name: 'sea otter' }, snails: { at: [1.82, -.70, .15], name: 'turban snail' }, crabs: { at: [1.62, -.20, .52], name: 'kelp crab' } };
  const LIFT = ['stars', 'otters', 'urchins'], cordShown = (v, k) => v.done || k.split('>').every(o => v.alive[o] && v.here[o] !== false);
  const arc3 = (a, b, u, bow) => { const h = .16 + .10 * Math.hypot(a[0] - b[0], a[2] - b[2]), q = Math.sin(u * Math.PI); return [a[0] + (b[0] - a[0]) * u + (bow || 0) * q, a[1] + (b[1] - a[1]) * u - .10 * q, a[2] + (b[2] - a[2]) * u + h * q]; };      // bow: bends a cord sideways, clear of another animal
  function drawWeb(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p;
    const sc = G.scene(S, 'coves', K => {
      const T = K.T, B = BAY, sea = a.undersea(K, { top: B.top + .02, near: 3.8, far: 10.5, shafts: 8 }), ridge = (x, y) => (.26 + .22 * a.fbm(y * 2.2, 2, 3) + .05 * a.fbm(x * 9, y * 9, 3)) * Math.exp(-Math.pow((x - .04 * Math.sin(y * 4)) / .13, 2)), Z1 = (z0 => (x, y) => z0(x, y) + ridge(x, y))(reefZ(a)), r = a.rng(3);
      /* long cracks in the rock, one every 32 cm, where urchins sit and wait for falling blades */
      const crack = (x, k) => -.76 + k * .32 + .05 * Math.sin(x * 2.3 + k * 1.7), nearK = (x, y) => clamp(Math.round((y - .05 * Math.sin(x * 2.3) + .76) / .32), 0, 5), Z = (x, y) => { const d = Math.abs(y - crack(x, nearK(x, y))); return Z1(x, y) - .085 * (1 - a.smooth(.018, .060, d)) * (1 - a.smooth(.02, .12, ridge(x, y))); };
      a.land(K, 5, 3.4, Z, (x, y, z, s) => { const m = a.fbm(x * 22, y * 22, 3), n = a.fbm(x * 4, y * 4, 3), d = a.smooth(.012, .062, Math.abs(y - crack(x, nearK(x, y)))), rg = a.smooth(.10, .30, ridge(x, y)); return a.mixc(a.mixc(a.mixc(a.hex('#6A766C'), a.hex('#AAA48A'), n), a.hex('#A86A7C'), a.smooth(.55, .7, a.fbm(x * 9 + 2, y * 9, 3)) * .7), a.hex('#55565A'), rg * .8).map(q => q * (.7 + .6 * m) * (.22 + .78 * d)); }, { nx: 300, at: [0, .25, 0] });
      /* in each cove 60 places for kelp: the half where the otters dive, and the rest */
      const spots = c => { const near = [], far = []; for (let i = 0; i < 30; i++) [near, far].forEach((L, s) => L.push([c + (s ? .06 : -.86) + (i % 6) * .165 + (r() - .5) * .10, -.24 + Math.floor(i / 6) * .27 + (r() - .5) * .14])); const mix = L => L.map((q, i) => [q, (i * 17) % 30]).sort((m, n) => m[1] - n[1]).map(q => q[0]); return mix(near).concat(mix(far)); }, all = spots(B.C.L).concat(spots(B.C.R)), kp = a.kelp(K, all.map(([x, y], i) => [x, y, Z(x, y), 1.62 + .25 * r(), i]), B.top - .02, { leaf: .19, blades: 16, stipes: 2 });
      const pts = (c, s) => a.scatter(200, .92, 1.75, () => true, s, [c, .05]), U = { L: [pts(B.C.L - .45, 5), pts(B.C.L + .42, 6)], R: [pts(B.C.R - .42, 7), pts(B.C.R + .45, 8)] }, ur = a.many(K, 800, a.urchin(K)), us = [...Array(400)].map(() => .044 + .022 * r());
      const sun = a.many(K, 8, a.sunstar(K)), sPos = c => [[c + .30, -.64], [c - .55, -.50], [c + .62, .12], [c - .1, .40]], ot = a.many(K, 6, a.otter(K)), oPos = c => [[c - .30, -.16], [c - .62, .30], [c + .10, .55]], od = a.shoal(K, a.otter(K, { dive: 1 }), 2, { mat: 'matt', m: { roughness: .8 } }), sn = a.many(K, 12, a.snail(K)), cr = a.many(K, 6, a.crab(K)), fish = a.shoal(K, a.fish(K, 'sheephead'), 4), sar = a.shoal(K, a.fish(K, 'sardine'), 70), sr = [...Array(70)].map(() => [r(), r(), r()]);
      const Zq = new T.Vector3(0, 0, 1), turn = w => new T.Quaternion().setFromAxisAngle(Zq, w), sq = ['L', 'R'].map(k => [...Array(6)].map((_, i) => { const big = k === 'R' && !i, x = big ? 1.82 : B.C[k] + (r() - .5) * 1.6, y = big ? -.70 : -.7 + r() * 1.2; return [x, y, turn(r() * TAU), big ? .12 : .055]; }));
      const hero = body(K, a.urchin(K), { at: [NODES.urchins.at[0], NODES.urchins.at[1], Z(NODES.urchins.at[0], NODES.urchins.at[1])] }); hero.scale.setScalar(.21);
      const cord = {}, links = webLinks({}); links.forEach(l => { const k = l.join('>'), A1 = NODES[l[0]].at, B1 = NODES[l[1]].at, bow = k === 'snails>otters' ? .34 : 0, pp = [...Array(15)].map((_, i) => arc3(A1, B1, i / 14, bow)); const c = K.tube(pp, .0065, 'glow', { cast: false, m: { color: '#FFE08A', transparent: true, opacity: .85, fog: false } }), hd = K.mesh(new T.ConeGeometry(.026, .075, 12).rotateX(Math.PI / 2), 'glow', { cast: false, m: { color: '#FFE08A', fog: false } }), e = arc3(A1, B1, .90, bow), f = arc3(A1, B1, .97, bow); hd.position.set(e[0], e[1], e[2]); hd.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(f[0] - e[0], f[1] - e[1], f[2] - e[2]).normalize()); const bead = K.swarm(3, .015, 'glow', { cast: false, m: { color: '#FFFFFF', fog: false } }); cord[k] = { c, hd, bead, A1, B1, bow }; });
      const pull = K.track(2, '#FFE08A'), drift = K.swarm(120, new T.PlaneGeometry(.05, .02), 'leaf', { cast: false, m: { color: '#A08A34', side: T.DoubleSide } }), dp = [...Array(120)].map(() => [r(), r(), r()]), E2 = new T.Euler(), Q2 = new T.Quaternion();
      return s => {
        const q = s.v, t = s.ta || 0, twin = { L: q.twin, R: q }; sea.step(t, s.cam.dist); ['L', 'R'].forEach((k, z) => { for (let i = 0; i < 30; i++) { kp.set(z * 60 + i, clamp(twin[k].kelpNear - i, 0, 1)); kp.set(z * 60 + 30 + i, clamp(twin[k].kelpFar - i, 0, 1)); } }); kp.tick(t);
        /* urchins hide in cracks while blades fall to them; with little kelp left they march out over the rock */
        let n = 0; const put = (L, k, off, out) => { const c = Math.round(k); for (let i = 0; i < Math.min(200, c); i++) { const [x0, y0] = L[i], o1 = clamp(out * 1.35 - .35 * ((i * .618) % 1), 0, 1), w = o1 * .04, yc = crack(x0, nearK(x0, y0)), x = x0 + w * Math.sin(t * .2 + i * 1.7), y = yc + (y0 - yc) * o1 + w * Math.cos(t * .17 + i * 2.3); ur.at(n++, x, y, Z(x, y) - .006 - .010 * (1 - o1), us[(i + off) % 400]); } }; ['L', 'R'].forEach((k, z) => { put(U[k][0], twin[k].urchinsNear, z * 100, twin[k].out || 0); put(U[k][1], twin[k].urchinsFar, z * 100 + 200, twin[k].out || 0); }); ur.done(n); hero.visible = q.urchins > .5 && q.here.urchins;
        let m = 0; ['L', 'R'].forEach((k, z) => sPos(B.C[k]).forEach(([x, y], i) => { const X = x + .05 * Math.sin(t * .1 + i + z), on = z ? q.here.stars : 1; sun.at(m++, X, y, Z(X, y) - .004, on ? i ? .26 : .40 : 0); })); sun.done(); m = 0; ['L', 'R'].forEach((k, z) => { const on = z ? q.here.otters : 1; oPos(B.C[k]).forEach(([x, y], i) => ot.at(m++, x, y, B.top - .01 + .012 * Math.sin(t * 1.1 + i + z), on ? .38 : 0, turn(.3 + i * 1.1 + .1 * Math.sin(t * .3 + i)))); const dv = (t * .07 + z * .4) % 1; od.put(z, B.C[k] - .5 + .7 * dv, -.35 + .4 * Math.sin(dv * 6), .35 + .95 * Math.pow(Math.abs(dv * 2 - 1), 1.5), .4 * Math.cos(dv * 6), on && s.ta > 0 ? .30 : 0, dv < .5 ? -.8 : .8); }); ot.done(); od.done(); od.tick(t * .4);
        m = 0; ['L', 'R'].forEach((k, z) => [[.60, -.20, .50], [-.55, .1, .55], [.2, .4, .45]].forEach(([dx, y, zz], i) => { const on = !z || (i === 1 ? q.kelpNear : q.kelpFar) > 4; cr.at(m++, B.C[k] + dx, y, zz, on ? z && !i ? .20 : .09 : 0, null); })); cr.done(); m = 0; sq.forEach((L, z) => L.forEach(([x, y, Q3, k], i) => { const on = !z || i < Math.ceil(6 * q.graze - .3) && q.alive.snails; sn.at(m++, x, y, Z1(x, y) - .005, on ? k : 0, Q3); })); sn.done();
        for (let i = 0; i < 4; i++) { const w = t * .12 + i * 1.6; fish.put(i, 1.7 * Math.cos(w), .25 + .55 * Math.sin(w), .55 + .13 * i, Math.atan2(.55 * Math.cos(w), -1.7 * Math.sin(w)), .17); } fish.done(); fish.tick(t); for (let i = 0; i < 70; i++) { const w = t * .10; sar.put(i, 1.2 * Math.cos(w) + sr[i][0] * .7 - .35, .8 + .3 * Math.sin(w) + sr[i][1] * .3, .95 + sr[i][2] * .2, Math.atan2(.3 * Math.cos(w), -1.2 * Math.sin(w)), .06); } sar.done(); sar.tick(t);
        for (const k in cord) { const on = !!s.cords[k] && cordShown(q, k), c = cord[k]; c.c.visible = c.hd.visible = c.bead.visible = on; if (on) { const fast = q.path ? .9 : .45; for (let i = 0; i < 3; i++) { const u = ((t * fast + i / 3) % 1) * .92, z = arc3(c.A1, c.B1, u, c.bow); c.bead.at(i, z[0], z[1], z[2], (q.path ? 1.1 : .7) + .5 * Math.sin(u * 3.1)); } c.bead.done(); } }
        if (s.pull && s.pull.at) pull.set([s.pull.from, s.pull.at]); else pull.set([[0, 0, -9], [0, 0, -9]]);
        const dn = Math.round(clamp(q.kelp, 0, 60)); for (let i = 0; i < 120; i++) { const h = dp[i], u = (h[2] + t * .02) % 1, left = i < 60, x = (left ? -1.9 : .16) + h[0] * 1.75, y = -.6 + h[1] * 1.4; E2.set(t * .5 + i, i, t * .3); Q2.setFromEuler(E2); drift.at(i, x + .05 * Math.sin(t + i), y, 1.2 * (1 - u) + .08, left || i - 60 < dn ? 1 : 0, Q2); } drift.done();
      };
    }, { radius: 2.2, focus: [0, .1, .3], light: [-.25, -.4, 1.3], key: 2.6, env: .5, frame: [[-1.86, -.85, -.17], [1.92, .5, 1.50]], frameN: [[g.w > 480 ? -1.86 : -1.15, -.85, g.w > 480 ? -.32 : -.08], [1.92, .5, 1.54]], view: { theta: -Math.PI / 2, phi: .16 } });
    G.draw(g, S, sc, { bg: '#2C8FA3' });
    const N = nar(g), L = [], join = v.done, full = p.cords !== 'path', short = k => NODES[k].name.split(' ').pop();
    /* before and during the years: the animals that can be lifted out. After them: whatever can be joined by a cord */
    Object.keys(NODES).forEach(k => {
      const n = NODES[k], lift = LIFT.includes(k), here = lift ? v.here[k] : v.alive[k], cut = !p[k] && lift, on = full ? true : join ? ['kelp', 'urchins', 'stars', 'otters'].includes(k) && (k !== 'stars' && k !== 'otters' || cut) : lift && (k !== 'urchins' || !N); if (!on) return;
      const at = here || !lift ? n.at : [n.at[0], n.at[1], n.at[2] + (k === 'otters' ? .02 : .10)]; G.handle(g, S, at, 'w_' + k, { r: N ? 11 : 14 }); const todo = !v.go && v.todo.includes(k);
      L.push({ at, text: (N ? short(k) : n.name) + (here ? '' : lift ? cut || !v.here[k] ? ': lifted out' : '' : ': gone'), sub: N ? '' : todo ? S.ta ? 'lift it out of the water' : 'lift it out after your guess' : here ? (v.count[k] || '') : k === 'kelp' ? 'the urchins ate it' : lift ? (join && !full ? '' : 'tap to put it back') : 'too little kelp left to eat', side: k === 'otters' ? 't' : k === 'kelp' ? 'l' : k === 'snails' && !N ? 'r' : k === 'crabs' ? 't' : 'b', r: 8, colour: todo ? '#FFE08A' : here ? null : '#FFB3A4' });
    });
    if (S.note && S.ta - S.note.t < 9) { const w = S.note, q = NODES[w.b].at; L.length = N ? 0 : L.length; L.push({ at: [q[0], q[1], q[2] + .06], text: w.back ? 'The arrow goes to the eater' : 'No food goes this way', sub: 'does ' + (w.a === 'kelp' ? 'kelp' : a_(short(w.a))) + ' feed ' + (w.b === 'kelp' ? 'kelp' : a_(short(w.b))) + '?', side: 't', key: 1, colour: '#FFB3A4' }); }
    L.push({ at: [N ? -.62 : -1.02, -.80, .02], text: N ? 'nobody touches this cove' : 'nobody touches this cove', sub: N ? '' : f0(v.twin.kelp) + ' kelp plants, ' + f0(v.twin.urchins) + ' urchins', side: 'b', key: 1 }); if (!N && !full) L.push({ at: [1.02, -.84, .0], text: 'your cove', sub: f0(v.kelp) + ' kelp plants, ' + f0(v.urchins) + ' urchins', side: 'b', key: 1, colour: '#FFE08A' });
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }

  /* ---------------- 3 · pull the meals out ---------------- */
  const EAT = ['you', 'whale', 'otter', 'salmon'];
  /* how many times a lens enlarges its food, against the animals beside it: length on the screen by true length. LEN: metres; DRAWN: lengths of a meal of size 1 */
  const LEN = { diatom: .0001, copepod: .003, krill: .02, anchovy: .12, squid: .15, seaweed: .20, kelp: .40, urchin: .07, crab: .09, octopus: .60, salmon: .75 }, DRAWN = { diatom: .34, copepod: .30, krill: .40, anchovy: .20, squid: .27, seaweed: .25, kelp: .50, urchin: .21, crab: .30, octopus: .42, salmon: .52 };
  const lensK = (id, R) => R * 2 * (id === 'salmon' ? 1.6 : ['diatom', 'copepod', 'krill'].includes(id) ? 1.65 : 1.40), lensX = (id, R, m) => { const q = DRAWN[id] * lensK(id, R) / (LEN[id] * m), k = Math.pow(10, Math.floor(Math.log10(q))); return f0(Math.round(q / k) * k); };
  /* what stands on a rung: a few animals, each kind at its own scale */
  function meal(K, a, id, o, food) {
    const T = K.T, g = K.group(o), r = a.rng(id.length * 7), Q = new T.Quaternion(), E = new T.Euler(), some = (geo, n, w, h, s, mat) => { const m = a.many(K, n, geo, { in: g, two: 1, mat: mat || 'gloss', m: { roughness: .5 } }), P = a.scatter(n, w, .22, () => true, 3); for (let i = 0; i < n; i++) { E.set((r() - .5) * .5, (r() - .5) * .5, (r() - .5) * 1.4 + (r() < .5 ? 0 : Math.PI)); Q.setFromEuler(E); m.at(i, P[i][0], P[i][1], .04 + r() * h, s * (.85 + .3 * r()), Q); } m.done(); return m; };
    const lone = (geo, L1) => L1.forEach(([x, z, k, rx, ry, rz]) => body(K, geo, { in: g, at: [x, 0, z], rot: [rx || 0, ry || 0, rz || 0] }).scale.setScalar(k)); if (id === 'diatom') { lone(a.diatom(K, 0), [[-.13, .20, .21, 1.15, .2]]); lone(a.diatom(K, 1), [[.07, .00, .34, 1.1, -.25]]); lone(a.diatom(K, 2), [[.13, .22, .19, 1.1, .5]]); } if (id === 'copepod') lone(a.copepod(K), [[-.02, .19, .30, 1.25, .15], [.07, -.04, .24, 1.25, 2.9]]); if (id === 'krill') lone(a.krill(K), [[-.03, .19, .34, .1, -.1], [.04, -.02, .30, .1, 3.0]]); if (id === 'anchovy') some(a.fish(K, 'sardine'), 7, .46, .14, .20); if (id === 'squid') some(a.squid(K), 4, .40, .12, .27);
    if (id === 'seaweed') [-.17, .02, .20].forEach((x, i) => body(K, a.redweed(K), { in: g, at: [x, 0, 0], rot: [0, 0, i * 2] }).scale.setScalar(.25)); if (id === 'kelp') [0, 1, 2, 3].forEach(i => body(K, a.blade(K), { in: g, at: [-.27 + i * .05, -.09 + i * .06, .03 + i * .04], rot: [0, -.1 - i * .1, i * .1 - .1] }).scale.setScalar(.50)); if (id === 'urchin') [[-.2, 0], [.02, -.05], [.22, .03]].forEach(([x, y]) => body(K, a.urchin(K), { in: g, at: [x, y, 0] }).scale.setScalar(.21));
    if (id === 'crab') [[-.15, 0, .2], [.16, -.03, 2.4]].forEach(([x, y, w]) => body(K, a.crab(K), { in: g, at: [x, y, 0], rot: [0, 0, w] }).scale.setScalar(.30)); if (id === 'octopus') body(K, a.octopus(K), { in: g, at: [0, 0, 0] }).scale.setScalar(.42);
    if (id === 'salmon') { const f = a.shoal(K, a.fish(K, 'salmon'), 1, { in: g }); f.put(0, .02, 0, .12, .1, .52); f.done(); } if (id === 'otter') body(K, a.otter(K), { in: g, at: [0, 0, .09], mat: 'matt', rot: [0, 0, .1] }).scale.setScalar(.46); if (id === 'whale') body(K, a.whale(K), { in: g, at: [0, 0, .12], rot: [0, 0, .12] }).scale.setScalar(.80);
    if (id === 'you') { g.rotation.x = .50; g.position.z = .105; if (food) { const m = meal(K, a, food, { in: g, at: [0, 0, .012] }); m.scale.setScalar(food === 'salmon' ? .42 : food === 'urchin' ? .50 : .48); } K.lathe([[0, .004], [.13, .004], [.19, .022], [.20, .020], [.14, 0], [0, 0]], 'ceramic', { in: g, at: [0, 0, .01], m: { color: '#F6F4EE' } }); K.lathe([[.135, .0], [.14, .003], [.145, 0]], 'gloss', { in: g, at: [0, 0, .016], m: { color: '#3F7FB8' } }); K.box([.014, .20, .005], 'steel', { in: g, at: [.245, 0, .012] }); K.box([.010, .13, .005], 'steel', { in: g, at: [-.25, -.03, .012] }); K.box([.036, .010, .005], 'steel', { in: g, at: [-.25, .038, .012] }); [-.013, -.004, .005, .014].forEach(x => K.box([.004, .055, .005], 'steel', { in: g, at: [-.25 + x, .07, .012], bevel: 0 })); }
    return g;
  }
  /* three eaters at one true scale (SEA.m units to a metre), a rope from each mouth, and on the rope one lens for each meal pulled out */
  const SEA = { m: .150, y: -.10, x: { whale: -1.42, otter: -.14, salmon: 1.10, you: .84 }, mouth: { whale: [-1.50, .30, 1.37], otter: [-.06, -.06, .985], salmon: [1.06, -.06, .985], you: [.80, -.02, 1.14] }, z: (w, i) => w === 'you' ? .80 - i * .285 : .70 - i * .335, r: w => w === 'you' ? .125 : .150, sun: [1.72, .20, 1.78], dish: i => -1.42 + i * .47 };
  const ropeEnd = (w, n) => n > .01 ? SEA.z(w, n - 1) - SEA.r(w) - .06 : SEA.mouth[w][2] - .17;
  function drawLevels(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, dinner = p.sun && p.lv === 'dinner', on = ropesOf(p), key = 'rope' + (dinner ? 'you' + p.m_you : SEA3.map(k => p['m_' + k]).join(''));
    const sc = G.scene(S, key, K => {
      const T = K.T, top = dinner ? 1.02 : 1.92, sea = a.undersea(K, { top, near: 5.0, far: 14, shafts: 9 }), Z = reefZ(a); reef(K, a, 7, 4, (x, y) => Z(x, y) * .8 - .74, { at: [0, .9, 0] }); const r = a.rng(5);
      const sar = a.shoal(K, a.fish(K, 'sardine'), 60), sr = [...Array(60)].map(() => [r(), r(), r()]);
      let whale = null; if (dinner) { const sky = K.screen(26, 7, { at: [0, 4.2, top + 3.42], rot: [Math.PI / 2, 0, 0], px: 1300 }); if (sky.material) sky.material.fog = false; sky.paint('sky', (x, W, H) => { const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#4F9BD8'); gr.addColorStop(.80, '#5FA8E0'); gr.addColorStop(.93, '#8CC4EA'); gr.addColorStop(1, '#CFE8F6'); x.fillStyle = gr; x.fillRect(0, 0, W, H); for (let i = 0; i < 22; i++) { const cx1 = (i * .618 % 1) * W, cy = H * (.72 + .20 * (i * .377 % 1)), w = W * (.012 + .022 * (i * .271 % 1)), g2 = x.createRadialGradient(cx1, cy, 0, cx1, cy, w); g2.addColorStop(0, 'rgba(255,255,255,.55)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); x.save(); x.translate(0, cy * .55); x.scale(1, .45); x.fillStyle = g2; x.fillRect(cx1 - w, cy - w, 2 * w, 2 * w); x.restore(); } });
        K.box([3.5, .52, .05], 'wood', { at: [-.12, .06, 1.13], m: { color: '#B79A78' } }); for (let i = 0; i < 13; i++) K.box([.005, .52, .003], 'plastic', { at: [-1.80 + i * .28, .06, 1.156], m: { color: '#5B4630' }, bevel: 0, cast: false }); [-1.7, 0, 1.5].forEach(x => K.cyl(.034, 1.72, 'wood', { at: [x, .28, -.60], m: { color: '#7A6248' } }));
        const me = body(K, a.person(K, { shirt: '#E0563F', pants: '#34507E' }), { at: [.84, .10, 1.155], rot: [0, 0, -Math.PI / 2 - .5], mat: 'matt' }); me.scale.setScalar(.50);
        ['seaweed', 'urchin', 'anchovy', 'salmon'].forEach((k, i) => { const d = K.group({ at: [SEA.dish(i), -.02, 1.165] }); K.lathe([[0, .004], [.14, .004], [.20, .024], [.21, .022], [.15, 0], [0, 0]], 'ceramic', { in: d, m: { color: i === p.m_you ? '#FFE9A8' : '#F6F4EE' } }); const m = meal(K, a, k, { in: d, at: [0, 0, .012] }); m.scale.setScalar(k === 'salmon' ? .50 : .52); d.rotation.x = .30; });
      } else {
        whale = body(K, a.whale(K), { at: [.10, .42, 1.44], rot: [0, 0, Math.PI], mat: 'gloss' }); whale.scale.setScalar(22 * SEA.m / .96);
        const ot = body(K, a.otter(K), { at: [-.14, -.10, 1.02], mat: 'matt', rot: [0, 0, 0] }); ot.scale.setScalar(1.2 * SEA.m); const sa = a.shoal(K, a.fish(K, 'salmon'), 1); sa.put(0, 1.10, -.10, 1.02, Math.PI, 1.0 * SEA.m); sa.done(); const dv = body(K, a.diver(K), { at: [.52, -.10, .92], rot: [0, .25, -2.2] }); dv.scale.setScalar(1.7 * SEA.m);
      }
      const sunB = K.sphere(.085, 'glow', { at: SEA.sun, m: { color: '#FFF1B8', fog: false } }), halo = K.puffs ? null : null; void halo;
      const cols = on.map(w => {
        const C = chainOf(p, w), x = SEA.x[w], R = SEA.r(w), M = SEA.mouth[w], beam = K.lathe([[R * .55, 1], [R * 1.02, 0]], new T.MeshBasicMaterial({ color: '#FFE9A0', transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false }), { at: [x, SEA.y, 0], cast: false, order: 7 }), rope = K.track(2, '#F2E4BE', { alpha: 1 }), cable = K.cyl(.008, 1, 'plastic', { at: [x, SEA.y + .085, 0], bevel: 0, m: { color: '#EADFC4' } }), knot = K.sphere(.030, 'gloss', { at: [x, SEA.y, 0], m: { color: '#D8B25A' } }), sk = K.sphere(.040, 'glow', { at: [x - R - .10, SEA.y - .02, 0], m: { color: '#FFE08A', fog: false } });
        const lens = C.map((q, i) => { const f = K.group({ at: [x, SEA.y, SEA.z(w, i)] }), bg = K.mesh(new T.CircleGeometry(R * .97, 40).rotateX(Math.PI / 2), 'glow', { in: f, at: [0, .06, 0], cast: false, m: { color: '#9FD3DA', fog: false, side: T.DoubleSide } }); K.lathe([[R * .96, -.018], [R * 1.10, -.018], [R * 1.12, 0], [R * 1.10, .018], [R * .96, .018], [R * .94, 0]], 'brass', { in: f, rot: [Math.PI / 2, 0, 0] }); const m = meal(K, a, q.id, { in: f }), k0 = lensK(q.id, R); m.position.set(0, -.02, -R * .30); return { f, bg, m, k0, id: q.id }; });
        return { w, C, x, R, M, beam, rope, cable, knot, sk, lens };
      });
      const c0 = new T.Color('#9FD3DA'), c1 = new T.Color('#FFF3C0'), c2 = new T.Color('#1B2A33');
      return s => {
        const q = s.v, t = s.ta || 0, dim = q.sun ? 0 : clamp(q.dark / 12, 0, .82); sea.step(t, s.cam.dist); sea.dim(dim); K.sc.sun.intensity = 2.6 - 2.0 * dim; K.sc.scene.environmentIntensity = .5 - .28 * dim; sunB.material.color.set(q.sun ? '#FFF1B8' : '#2A2620'); if (whale) { whale.position.z = 1.44 + .010 * Math.sin(t * .4); }
        for (let i = 0; i < 60; i++) { const w1 = t * .10; sar.put(i, 1.5 * Math.cos(w1) + sr[i][0] * .7 - .35, 1.5 + .4 * Math.sin(w1) + sr[i][1] * .3, .28 + sr[i][2] * .25, Math.atan2(.4 * Math.cos(w1), -1.5 * Math.sin(w1)), .05); } sar.done(); sar.tick(t);
        cols.forEach(c => {
          const n = q.a[c.w], tug = s.pullW === c.w ? (s.tug || 0) * .002 : 0, z1 = ropeEnd(c.w, n) + (n > .01 ? (1 - (n % 1 || 1)) * .2 : 0) - tug, zt = SEA.z(c.w, 0) + c.R, z0 = n > .01 ? Math.min(c.M[2] - .05, zt + .12) : z1; c.rope.set([c.M, [c.x, SEA.y, z0]]); c.cable.position.z = z1; c.cable.scale.z = Math.max(.001, z0 - z1); c.knot.position.z = z1; const tied = q.tied[c.w], lit = tied && q.sun;
          c.sk.visible = !tied && q.act === c.w && q.n[c.w] > 0 && q.sun; c.sk.position.z = z1; const zb = SEA.z(c.w, c.C.length - 1) - c.R; c.beam.visible = lit; c.beam.position.z = zb; c.beam.scale.z = (dinner ? 1.02 : 1.90) - zb; c.beam.material.opacity = .13 + .03 * Math.sin(t * 2);
          c.lens.forEach((l, i) => { const k = clamp(n - i, 0, 1), L = lvLadder(c.w, s.p['m_' + c.w]), j = L.length - 2 - i, f = q.sun ? 1 : q.leftAll[EAT.indexOf(c.w)][j]; l.f.visible = k > .02; l.f.scale.setScalar(Math.max(.02, k)); l.bg.material.color.copy(lit ? c1 : c0); if (!q.sun) l.bg.material.color.copy(c0).lerp(c2, 1 - f); l.m.scale.setScalar(Math.max(.001, l.k0 * Math.cbrt(Math.max(f, 0)))); l.m.visible = f > .01; });
        });
      };
    }, { radius: 2.4, focus: [0, .1, .8], light: [-.2, -.6, 1.2], key: 2.6, env: .5, frame: dinner ? [[-1.72, -.25, -.26], [1.62, .3, 1.70]] : [[-1.80, -.25, -.26], [1.78, .3, 1.78]], frameN: dinner ? [[-1.68, -.25, g.w > 480 ? -.36 : -.24], [1.30, .3, 1.70]] : [[-1.72, -.25, g.w > 480 ? -.36 : -.24], [1.40, .3, 1.74]], view: { theta: -Math.PI / 2, phi: .06 } });
    G.draw(g, S, sc, { bg: '#2C8FA3' });
    const N = nar(g), L = [], open = p.sun, keyN = [];
    if (dinner) ['seaweed', 'urchin', 'anchovy', 'salmon'].forEach((k, i) => { if (i !== p.m_you && !v.knots && !v.n.you) G.handle(g, S, [SEA.dish(i), -.05, 1.20], 'dish_' + i, { r: N ? 11 : 13 }); L.push({ at: [SEA.dish(i), -.10, 1.24], text: k, side: 't', colour: i === p.m_you ? '#FFE08A' : null }); });
    on.forEach(w => {
      const n = v.n[w], C = chainOf(p, w), i0 = EAT.indexOf(w), lv = v.levels[i0], x = SEA.x[w], z1 = ropeEnd(w, v.a[w]) , end = [x, SEA.y - .02, z1], R = SEA.r(w), hold = open && !v.tied[w];
      if (hold) { G.handle(g, S, end, 'rope_' + w, { r: N ? 12 : 14 }); if (v.act === w && n > 0) { G.handle(g, S, [x - R - .10, SEA.y - .02, z1], 'sun_' + w, { r: N ? 12 : 14 }); L.push({ at: [x - R - .10, SEA.y - .02, z1], text: N ? 'tie' : 'tie to the Sun', side: 'l', r: 8, colour: '#FFE08A' }); } }
      if (hold && !v.knots && !on.some(q => v.n[q]) && (w === 'whale' || w === 'you') && !N) L.push({ at: end, text: S.ta ? 'pull the rope' : 'pull it after your guess', side: 'r', r: 8 });
      if (w !== 'you') L.push({ at: w === 'whale' ? [-.55, .2, 1.52] : [x + .02, -.10, 1.06], text: (w === 'whale' ? N ? 'whale' : 'blue whale, 22 m' : N ? EATER[w].split(' ').pop() : EATER[w]) + (v.done && open ? ': level ' + lv : ''), sub: '', side: 't', key: 1, colour: v.done && open ? '#FFE08A' : null }); else if (v.done) L.push({ at: [.84, 0, 1.55], text: 'you: level ' + lv, side: 'r', key: 1, colour: '#FFE08A' });
      for (let i = 0; i < Math.round(v.a[w]) && i < n; i++) { const lev = lv - 1 - i, day = v.leftAll[i0][lev - 1]; if (N && open && !v.done && v.act !== w && v.act) continue; if (N && !open) { let j = keyN.indexOf(C[i].name); if (j < 0) { keyN.push(C[i].name); j = keyN.length - 1; } const lf = w === 'salmon'; L.push({ at: [x + (lf ? -.8 : .8) * R, SEA.y - .02, SEA.z(w, i)], text: String(j + 1), side: lf ? 'l' : 'r', r: 4, colour: day <= .01 ? '#FFB3A4' : null }); continue; } if (N && v.done && open) { const lf = w === 'salmon' || w === 'you'; L.push({ at: [x + (lf ? -.8 : .8) * R, SEA.y - .02, SEA.z(w, i)], text: (g.w < 480 ? '' : 'level ') + lev, side: lf ? 'l' : 'r', r: 4 }); continue; } L.push({ at: [x + R * .8, SEA.y - .02, SEA.z(w, i)], text: C[i].name.replace('giant ', '') + (v.done && open ? ' · level ' + lev : !open && day <= .01 ? ': gone' : N ? '' : ' × ' + lensX(C[i].id, R, dinner ? .50 / 1.7 : SEA.m)), side: N && w === 'salmon' ? 'l' : 'r', r: 4, colour: !open && day <= .01 ? '#FFB3A4' : null }); }
      if (v.note && v.note.w === w) L.push({ at: end, text: v.note.text, sub: v.note.sub, side: 'b', key: 1, colour: '#FFB3A4' });
    });
    if (!dinner && !N) L.push({ at: [.52, -.10, 1.10], text: 'a diver', side: 't' }); L.push({ at: SEA.sun, text: open ? 'the Sun' : 'no Sun', side: 'l', r: 12 });
    if (keyN.length) { const kt = keyN.map((q, i) => (i + 1) + ' ' + q), h = Math.ceil(kt.length / 2); A().fixed(g, S, [-.78, SEA.y, .13], kt.slice(0, h).join('   '), kt.slice(h).join('   ') || null, null, 0); }
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }

  /* ---------------- 4 · where 100 units go ---------------- */
  const TENX = { leaf: -.36, drop: .14, warm: .29, body: .44, y: .02 };
  const TRAYS = [{ k: 'droppings', x: TENX.drop, col: '#7A5230', name: 'DROPPINGS' }, { k: 'warmth', x: TENX.warm, col: '#FF8A3C', name: 'WARMTH' }, { k: 'growth', x: TENX.body, col: '#8CC63E', name: 'NEW BODY' }];
  const beadAt = (n, r) => { const lay = Math.floor(n / 51); let k = n % 51, m = 22, R = r * .85; if (k >= 48) { k -= 48; m = 3; R = r * .13; } else if (k >= 38) { k -= 38; m = 10; R = r * .37; } else if (k >= 22) { k -= 22; m = 16; R = r * .61; } const a = k * TAU / m + lay * .37; return [Math.cos(a) * R, Math.sin(a) * R, .007 + lay * .0088]; };
  function drawTen(S, g) { return S.p.view === 'nest' ? drawNest(S, g) : drawChamber(S, g); }
  function drawChamber(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, bird = p.animal === 'chickadee';
    const sc = G.scene(S, 'ten' + p.animal, K => {
      const T = K.T; K.lab({ w: 1.7, d: .95 }); K.box([.36, .30, .040], 'plastic', { at: [-.105, .06, .024], m: { color: '#ECEAE4' }, bevel: .008 }); const bal = K.screen(.16, .026, { at: [-.105, -.0915, .024], rot: [Math.PI / 2, 0, 0], px: 512 });
      K.cyl(.135, .006, 'steel', { at: [-.105, .07, .046] }); const jar = K.jar(.122, .27, { at: [-.105, .07, .053], lip: false }); void jar; K.lathe([[0, .012], [.120, .012], [.124, 0], [0, 0]], 'steel', { at: [-.105, .07, .326] });
      const lf = K.group({ at: [-.105, .07, .053] }); K.tube([[-.09, .02, .0], [-.05, .02, .08], [.02, .0, .13], [.09, -.01, .15]], .0045, 'wood', { in: lf, m: { color: '#7A5A3A' } }); const leaves = [[-.055, .03, .085, 2.2, .13], [-.01, -.01, .118, -.8, .14], [.06, .0, .145, .5, .11], [.03, .02, .138, 2.5, .12]].map(([x, y, z, w, s]) => { const m = body(K, a.oakLeaf(K), { in: lf, at: [x, y, z], rot: [0, .18, w], mat: 'matt' }); m.scale.setScalar(s); return m; });
      const petB = body(K, a.chickadee(K), { in: lf, at: [.01, -.02, .139], mat: 'matt' }), petC = body(K, a.caterpillar(K), { in: lf, at: [-.02, -.045, .124], rot: [0, -.16, -.5], mat: 'matt' });
      const heap = bird ? a.many(K, 60, a.caterpillar(K, 1), { in: lf }) : null; if (heap) { const r = a.rng(3), Q = new T.Quaternion(), E = new T.Euler(); for (let i = 0; i < 60; i++) { E.set(0, 0, r() * TAU); Q.setFromEuler(E); const q = r() * TAU, d = .08 * Math.sqrt(r()); heap.at(i, Math.cos(q) * d, Math.sin(q) * d, .006 + .012 * r(), .024, Q); } heap.done(); leaves.forEach(m => { m.visible = false; }); }
      /* the leaf's energy as 100 grains: a tall glass on the left, three on the right */
      const glass = (x, r, h) => K.vessel([[0, .004], [r, .004], [r, h]], { at: [x, .05, 0], t: .0016 }); glass(TENX.leaf, .043, .19); TRAYS.forEach(q => glass(q.x, .043, .19)); const eatP = plate(K, .13, .024, [TENX.leaf, .008, .013], bird ? 'EATEN' : 'LEAF EATEN', { bg: '#DDE8C8' }); 
      const bead = K.swarm(1000, .0047, 'gloss', { seg: 12, m: { color: '#FFFFFF', roughness: .25 } }), own = K.swarm(560, .0047, 'gloss', { seg: 10, m: { color: '#E0503A' } }), shelf = K.box([.53, .07, .010], 'wood', { at: [TENX.warm, .185, .205], m: { color: '#B08A5C' } }), legs = [-.25, .25].map(x => K.box([.012, .06, .20], 'wood', { at: [TENX.warm + x, .19, .10], m: { color: '#8E6E48' } })), mt = TRAYS.map(q => K.meter(q.name, { at: [q.x, .180, .210], w: .135, h: .078 })), hot = K.puffs(16, { at: [-.105, .07, .33], spread: .05, rise: .13, size: .05, alpha: .20, color: '#FFB070' });
      const scale = K.group({ at: [TENX.leaf, .05, .235] }); void scale; const src = i => { const q = beadAt(i, .043); return [TENX.leaf + q[0], .05 + q[1], q[2]]; };
      return s => {
        const q = s.v, t = s.ta || 0, B = clamp(q.body / 100, .3, 2.2), nowB = bird || q.two, pet = nowB ? petB : petC; petB.visible = nowB; petC.visible = !nowB; pet.scale.setScalar((nowB ? .125 : .115) * (q.two ? 1 : Math.pow(B, .55))); pet.position.z = (nowB ? .139 : .124) + (nowB ? .002 * Math.sin(t * 3) : .0015 * Math.sin(t * 6)); eatP.write(bird || q.two ? 'EATEN' : 'LEAF EATEN'); hot.emit = q.eaten > 0 || q.ownUnits ? 1 : 0; hot.step(t); if (!bird) leaves.forEach((m, i) => { m.visible = !q.two; const L = clamp(s.p.leaf / 50 - i, 0, 1); m.scale.setScalar([.13, .14, .11, .12][i] * (.02 + .98 * Math.sqrt(L))); }); else heap.count = Math.round(60 * s.p.leaf / 200);
        const n = q.eaten > 0 ? q.N : 0; for (let i = 0; i < 1000; i++) {
          if (i >= n) { bead.at(i, 0, 0, -9, 0); continue; } const g1 = q.go[i], tr = TRAYS[g1.tray], A1 = src(n - 1 - i), b = beadAt(g1.slot, .043), B1 = [tr.x + b[0], .05 + b[1], b[2]], u = clamp((q.sort - i / n * .86) / .14, 0, 1); let P; if (u <= 0) P = A1; else if (u >= 1) P = B1; else if (u < .5) { const w = u * 2; P = [A1[0] + (-.105 - A1[0]) * w, .05, A1[2] + (.21 - A1[2]) * w + .10 * Math.sin(w * Math.PI)]; } else { const w = u * 2 - 1; P = [-.105 + (B1[0] + .105) * w, .05, .21 + (B1[2] - .21) * w + .13 * Math.sin(w * Math.PI)]; }
          bead.at(i, P[0], P[1], P[2]); bead.tint(i, u > .5 ? q.two && g1.tray === 2 ? '#4FA8F0' : tr.col : q.two ? '#8CC63E' : '#D8E27A'); } bead.done();
        void shelf; void legs; const e = q.ownN, z0 = q.eaten > 0 ? q.grains.warmth * 10 : 0, big = q.ownBig ? 1.9 : 1; for (let i = 0; i < 560; i++) { const u = clamp((q.sort - .3 - i / Math.max(60, e) * .5) / .16, 0, 1), k = i < e && u > 0; if (!k) { own.at(i, 0, 0, -9, 0); continue; } let b; if (big > 1) { const lay = Math.floor(i / 11), m = i % 11, w1 = m * TAU / 9 + lay * .5, R9 = m < 9 ? .031 : .011; b = [Math.cos(w1) * R9, Math.sin(w1) * R9, Math.ceil(z0 / 51) * .0088 + .012 + lay * .0165]; } else b = beadAt(z0 + i, .043); own.at(i, -.105 + (TENX.warm + b[0] + .105) * u, .05 + b[1], .20 + (b[2] - .20) * u + .12 * Math.sin(u * Math.PI), big); } own.done();
        TRAYS.forEach((r, i) => mt[i].show(fmt(q.count[i]), '', ['#E0B080', '#FFB070', '#A8E060'][i])); bal.paint(q.two + q.body.toFixed(0), (x, W, H) => { x.fillStyle = '#C9D6BE'; x.fillRect(0, 0, W, H); x.fillStyle = '#1A2418'; x.font = '700 ' + H * .60 + 'px "IBM Plex Mono",monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(q.two ? 'a grown chickadee' : 'energy in its body: ' + q.body.toFixed(0), W / 2, H * .55, W * .94); });
      };
    }, { radius: .7, focus: [0, 0, .1], frame: [[-.44, -.10, 0], [.52, .14, .35]], frameN: [[-.42, -.10, g.w > 480 ? -.05 : 0], [.52, .14, .36]], view: { theta: -Math.PI / 2, phi: .22 } });
    G.draw(g, S, sc, { bg: '#C8D0D4' });
    const N = nar(g), L = [], h = [TENX.leaf, .05, .215]; if (!v.two && !v.ask2) G.handle(g, S, h, 'leaf', { r: N ? 12 : 14 }); L.push({ at: h, text: v.two ? fmt(v.N) + ' in' : bird ? 'caterpillars: ' + fmt(p.leaf) : 'leaf: ' + fmt(p.leaf), sub: N ? '' : v.two ? 'new caterpillar' : v.ask2 ? '1,000 grains went in' : 'units a day · pull up or down', side: 't', r: 8 }); L.push({ at: [-.105, .02, .22], text: v.who === 'chickadee' ? 'grown chickadee' : 'caterpillar', side: 'l' }); if (v.ask2 && S.ta) { TRAYS.forEach((q, i) => G.handle(g, S, [q.x, .02, .19], 'jar_' + i, { r: N ? 13 : 16 })); if (!v.note && !N) L.push({ at: [TENX.warm, .0, .19], text: 'carry one jar to the bird', sub: 'tap it', side: 'b', colour: '#FFE08A' }); } if (v.note) L.push({ at: [TRAYS[v.note.i].x, .0, .19], text: v.note.text, sub: v.note.sub, side: 'b', key: 1, colour: '#FFB3A4' }); if (v.two && v.sort >= 1) L.push({ at: [TENX.body, .0, .02], text: N ? fmt(v.count[2]) + ' of 1,000' : fmt(v.count[2]) + ' of the first 1,000', sub: N ? '' : 'left as bird', side: 'b', key: 1, colour: '#9FD0FF' }); if (v.ownUnits > .5 && v.ownN) L.push({ at: [TENX.warm, .05, .15], text: N ? 'red: its own body' : 'red: ' + v.ownSay + ' units of its own body', sub: N ? '' : 'burned to stay alive', side: 't', colour: '#FFB3A4' });
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }
  /* the nest: a hill the student tips out, two parents that carry it off, five chicks that grow, and at the end a balance */
  const NEST = { sack: [.42, -.04, .235], hill: [.42, -.10, -.208] };
  function drawNest(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, HN = 10000;
    const sc = G.scene(S, 'nest', K => {
      const T = K.T, r = a.rng(6); a.bokeh(K, '#BFD8C8', '#5E8446', '#DCEBC0'); const bark = { map: K.tex.soil(), color: '#9A8C7C', bumpMap: K.tex.soil(), bumpScale: 3, roughness: 1 };
      K.tube([[-1.5, .14, -.20], [-.8, .12, -.10], [-.36, .10, -.075], [.0, .12, .10], [.42, .14, .30], [1.1, .2, .42]], .046, 'matt', { m: bark, seg: 16 }); K.tube([[-.62, .24, -.12], [-.60, .24, .20], [-.66, .22, .60]], .035, 'matt', { m: bark });
      const lv = a.many(K, 170, a.oakLeaf(K), { two: 1, m: { roughness: .6 } }), Q = new T.Quaternion(), E = new T.Euler(0, 0, 0, 'ZYX'); for (let i = 0; i < 170; i++) { const g1 = i % 3, u = r(), c = g1 === 0 ? [-.95 + .5 * u, .22, .34 + .14 * r()] : g1 === 1 ? [-1.35 + .7 * u, .16, -.12 + .10 * u] : [.55 + .55 * u, .2, .36 + .10 * u], w = r() * TAU; E.set((r() - .5) * .9, -.3 + r() * .9, w); Q.setFromEuler(E); lv.at(i, c[0], c[1] + .08 * (r() - .5), c[2], .11 + .05 * r(), Q); lv.tint(i, ['#FFFFFF', '#E4F0C8', '#CFE0B0'][i % 3]); } lv.done();
      /* a nest box with its front taken off: chickadees nest in holes, never in the open */
      const wood = { color: '#B9936A' }; K.box([.34, .30, .014], 'wood', { at: [-.33, -.02, -.045], m: wood }); K.box([.34, .014, .40], 'wood', { at: [-.33, .125, .155], m: { color: '#8C6A48' } }); [-.165, .165].forEach(x => K.box([.014, .28, .40], 'wood', { at: [-.33 + x, -.015, .155], m: wood })); K.box([.40, .37, .018], 'wood', { at: [-.33, -.035, .365], rot: [.16, 0, 0], m: { color: '#7A5A3C' } });
      const lid = K.group({ at: [-.545, -.12, -.046], rot: [0, 0, 1.15] }); K.box([.33, .014, .38], 'wood', { in: lid, at: [-.10, 0, .19], m: wood }); K.cyl(.034, .017, 'plastic', { in: lid, at: [-.10, .0085, .28], dir: [0, -1, 0], m: { color: '#1C140E', roughness: 1 } });
      a.nest(K, { r: .115, at: [-.33, -.045, -.035] }); const seat = i => { const w = i * TAU / 5 + .3; return [-.33 + Math.cos(w) * .054, -.048 + Math.sin(w) * .050, w]; }, chick = (at, k, i) => { const m = body(K, a.chickadee(K), { at, rot: [0, -.35, -Math.PI / 2 + (i - 2) * .35], mat: 'matt' }); m.scale.setScalar(k); return m; };
      const big = [...Array(5)].map((_, i) => { const q = seat(i); return chick([q[0], q[1], .012], .15, i); }), ch = [...Array(5)].map((_, i) => { const q = seat(i); return body(K, a.gape(K), { at: [q[0], q[1], 0], rot: [0, 0, q[2]], mat: 'matt' }); }), par = body(K, a.chickadee(K), { at: [0, 0, 0], mat: 'matt' }), bill = body(K, a.caterpillar(K, 1), { at: [0, 0, 0] }); par.scale.setScalar(.24); bill.scale.setScalar(.06);
      /* the board that hangs from the branch, and the hill: one caterpillar for each */
      const board = K.group(); K.box([.92, .56, .016], 'wood', { in: board, at: [.42, -.10, -.222], m: { color: '#C9A877' } }); [[-.01, .15], [.85, .15], [-.01, -.35], [.85, -.35]].forEach(([x, y]) => K.tube([[x, y, -.215], [x + (.42 - x) * .06, .10, x < .4 ? .10 : .34]], .0035, 'paper', { in: board, m: { color: '#E4D6B4' }, seg: 6 }));
      const hill = K.group(), hp = a.many(K, HN, a.caterpillar(K, 1), { cast: false, in: hill }), Rm = .262; for (let i = 0; i < HN; i++) { const f = Math.pow((i + 1) / HN, 1 / 3), R = Rm * f, H = .315 * f, d = Math.sqrt(r()), w = r() * TAU, z = H * (1 - d) * (.72 + .28 * r()); E.set((r() - .5) * .9, (r() - .5) * .9, r() * TAU); Q.setFromEuler(E); hp.at(i, Math.cos(w) * d * R * 1.45, Math.sin(w) * d * R * .96, z, .030, Q); } hp.done(0); hill.position.set(NEST.hill[0], NEST.hill[1], NEST.hill[2]);
      /* the sack on the branch */
      const sk = K.group({ at: NEST.sack }); const cloth = K.lathe([[0, -.02], [.055, -.015], [.078, .03], [.080, .09], [.066, .135], [.040, .155], [.052, .185], [.046, .186], [.034, .158], [0, .15]], 'matt', { in: sk, m: { color: '#C2A272', bumpMap: K.tex.soil(), bumpScale: 2, side: T.DoubleSide } }); void cloth; const fall = a.many(K, 40, a.caterpillar(K, 1), { cast: false }), fr = [...Array(40)].map(() => [r(), r(), r(), r()]);
      /* the balance of the last day */
      const bl = K.group({ at: [.42, -.06, -.23] }); K.box([.30, .20, .024], 'wood', { in: bl, at: [0, 0, 0], m: { color: '#6E4E34' } }); K.cyl(.012, .42, 'brass', { in: bl, at: [0, 0, .01] }); const beam = K.group({ in: bl, at: [0, 0, .43] }); K.box([.70, .016, .020], 'brass', { in: beam }); K.sphere(.020, 'brass', { in: beam }); const pans = [-.34, .34].map(x => { const q = K.group({ in: bl }); [0, 1, 2].forEach(i => { const w = i * TAU / 3 + .5; K.rod([0, 0, 0], [Math.cos(w) * .15, Math.sin(w) * .13, -.24], .002, 'brass', { in: q }); }); K.lathe([[0, -.25], [.10, -.248], [.165, -.232], [.170, -.234], [.10, -.256], [0, -.258]], 'brass', { in: q }); return { q, x }; }); const five = [...Array(5)].map((_, i) => { const m = chick([(i - 2) * .052, .02 * (i % 2 ? 1 : -1), -.245], .15, i); pans[1].q.add(m); return m; }); void five;
      return s => {
        const q = s.v, t = s.ta || 0, one = q.brood === 'one' ? 1 : 5, gr = .055 + .055 * q.day / 16, old = q.day > 9, end = q.weigh;
        big.forEach((c, i) => { c.visible = old && (one === 1 ? i === 3 : i < one) && !end; c.scale.setScalar((.13 + .045 * clamp((q.day - 9) / 7, 0, 1)) * (1 + .03 * Math.sin(t * 7 + i * 2))); c.position.z = .012 + .006 * Math.abs(Math.sin(t * 5 + i)); }); ch.forEach((c, i) => { c.visible = !old && (one === 1 ? i === 3 : i < one) && !end; c.scale.setScalar(gr * (1 + (q.bare ? .16 : .05) * Math.sin(t * 7 + i * 2))); c.rotation.x = .12 * Math.sin(t * 5 + i); });
        /* a parent flies from the hill to the box and back */
        const A1 = [.18, -.16, -.12], B1 = [-.18, -.20, -.036], u = q.running ? (t * .55) % 1 : .95, k = u < .40 ? u / .40 : u < .55 ? 1 : u < .92 ? 1 - (u - .55) / .37 : 0, to = u < .55, m = k * k * (3 - 2 * k), px = A1[0] + (B1[0] - A1[0]) * m, py = A1[1] + (B1[1] - A1[1]) * m, pz = A1[2] + (B1[2] - A1[2]) * m + .16 * Math.sin(m * Math.PI); par.visible = !end; if (q.running) { par.position.set(px, py, pz); par.rotation.set(0, .25 * Math.cos(m * Math.PI) * (to ? -1 : 1), to ? 2.75 : -.4); } else { par.position.set(B1[0], B1[1], B1[2] + .004 * Math.abs(Math.sin(t * 4))); par.rotation.set(0, 0, 2.45); } bill.visible = q.running && to; bill.position.set(par.position.x - .085, par.position.y + .06, par.position.z + .145); bill.rotation.set(.2, .3, 1.2);
        const shown = end ? q.eaten / q.unit : (q.left + q.add) / q.unit; hp.count = Math.min(HN, Math.round(shown)); board.visible = !end; bl.visible = end; sk.visible = !end;
        if (end) { const tilt = .20 * clamp((t - q.endT) / 1.2, 0, 1); beam.rotation.y = -tilt; pans.forEach(o => { o.q.position.set(o.x * Math.cos(tilt), 0, .43 + o.x * Math.sin(tilt)); }); hill.scale.setScalar(.42); hill.position.set(.42 - .34 * Math.cos(tilt), -.06, -.23 + .43 - .34 * Math.sin(tilt) - .235); } else { hill.scale.setScalar(1); hill.position.set(NEST.hill[0], NEST.hill[1], NEST.hill[2]); }
        const pour = q.pouring ? 1 : 0; sk.rotation.set(0, 2.1 * pour, 0); sk.position.z = NEST.sack[2] + (pour ? .10 : 0); for (let i = 0; i < 40; i++) { const h = fr[i], w = (t * 1.8 + h[0]) % 1; E.set(w * 5 + h[1] * 6, h[2] * 6, h[3] * 6); Q.setFromEuler(E); fall.at(i, NEST.sack[0] + .16 + .05 * (h[1] - .5), NEST.sack[1] + .05 * (h[2] - .5), NEST.sack[2] + .02 - .36 * w * w, pour ? .032 : 0, Q); } fall.done();
      };
    }, { radius: 1.1, focus: [0, 0, .1], light: [-.4, -.7, 1], frame: [[-.76, -.38, -.25], [.94, .12, .42]], frameN: [[-.68, -.38, g.w > 480 ? -.32 : -.25], [.92, .12, .42]], view: { theta: -Math.PI / 2, phi: .20 } });
    G.draw(g, S, sc, { bg: '#8FB0A0' });
    const N = nar(g), L = [], u = v.unit, top = -.20 + .315 * Math.pow(clamp((v.left + v.add) / u / HN, 0, 1), 1 / 3);
    if (!v.weigh) {
      const at = [NEST.sack[0], NEST.sack[1] - .06, NEST.sack[2] + .07]; if (!v.done) { G.handle(g, S, at, 'sack', { r: N ? 13 : 16 }); L.push({ at, text: v.add ? '+ ' + fmt(v.add) : N ? 'tip the sack' : 'a sack of caterpillars', sub: N ? '' : v.add ? 'let go when it is enough' : S.ta ? 'pull down to tip it out' : 'tip it after your guess', side: 'r', r: 8, colour: '#FFE08A' }); }
      if (v.total + v.add > 0) L.push({ at: [NEST.hill[0] - .12, -.16, top], text: v.bare ? 'nothing left' : fmt(v.left + v.add) + ' left', sub: N ? '' : u > 1 ? 'one drawn for ten' : 'one drawn for each', side: 'l', key: 1, colour: v.bare ? '#FFB3A4' : null });
      L.push({ at: [-.33, -.10, .20], text: (v.brood === 'one' ? 'one chick' : v.brood === 'ten' ? 'ten nests like this' : 'five chicks') + (v.day > .05 ? ', day ' + fmt(Math.max(1, Math.ceil(v.day - 1e-6))) : ''), sub: N ? '' : v.bare ? 'hungry: they need food for ' + p.nestDays + (p.nestDays === 1 ? ' day' : ' days') : 'nest box, front taken off', side: 't', colour: v.bare ? '#FFB3A4' : null });
    } else { L.push({ at: [.08, -.10, .02], text: N ? 'about 290 g' : 'all they ate: about 290 g', sub: N ? '' : 'an estimate: 160 to 460 g', side: 'l', key: 1 }, { at: [.76, -.10, .10], text: N ? 'about 49 g' : 'five chicks: about 49 g', sub: N ? '' : 'ready to fly', side: 'r', key: 1, colour: '#FFE08A' }); }
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }

  /* ---------------- 5 · the pyramid in the sea ---------------- */
  const PCOL = { algae: '#6FBF3C', zoo: '#F2A65A', bottom: '#B98AD8', fish: '#5FA8E8', plants: '#5FA83C', grazers: '#F2C45A', hunters: '#5FA8E8', top: '#E8705A' };
  const PV = { w: 1.5, d: 1.5, h: 1.42, wide: 1.40, tall: .285, y: -.40, lift: [.09, .42, .75, 1.08], x0: -.75, x1: .75, ry: -.98, rz: .02 };
  /* the largest cube with which every floor of the pile still fits, one cube deep, on the last day asked about */
  const cubeFit = p => { const L = pyrLevels(pyrP(p), p.days), U = unitOf(p), F = {}; [].concat(L, pyrLevels(pyrP(p), 0)).forEach(l => { const k = l.level; (F[k] = F[k] || {})[l.id] = Math.max((F[k] || {})[l.id] || 0, Math.ceil((p.show === 'energy' ? l.energy : l.grams) / U)); }); let m = .096; for (; m > .02; m -= .002) { const hi = Math.floor(PV.tall / m); if (hi && Object.values(F).every(o => Object.values(o).reduce((s, n) => s + Math.ceil(n / hi) + 1, -1) * m <= PV.wide)) break; } return { m, hi: Math.max(1, Math.floor(PV.tall / m)) }; };
  const unitOf = p => p.show === 'energy' ? (p.place === 'springs' ? 100 : 5) : p.place === 'springs' ? 20 : 1;
  /* one jar with what grows on a square metre today, a scoop the student sets, and a tray for all that is taken out in the days asked about */
  const JB = { jar: [-.62, .05], r: .235, h: .50, tray: [.52, -.16], c: .052, rail: [-1.12, -.12], z0: .10, dz: .068 };
  function springWood(K, a, r) {      // a spring in a Florida wood: clear water between low banks, trees behind
    const bank = (x, y) => -.62 + .34 * a.smooth(1.5, 2.3, y + .25 * Math.sin(x * 1.1)) + .30 * a.smooth(1.9, 2.8, Math.abs(x)) + .06 * a.fbm(x * 2, y * 2, 3); a.land(K, 16, 14, bank, (x, y, z) => { const m = a.fbm(x * 5, y * 5, 3); return z < -.50 ? a.mixc(a.hex('#C9C29A'), a.hex('#8FA878'), m) : a.mixc(a.hex('#4C6A34'), a.hex('#86984A'), m); }, { nx: 170, at: [0, 3.4, 0] });
    K.water(16, 14, { at: [0, 3.4, -.50], ripple: .006, order: 2, m: { color: '#4FB5AE', opacity: .62 } });
    const tp = a.scatter(210, 13, 4.6, (x, y) => y > 2.7 || Math.abs(x) > 3.0, 6, [0, 4.2]), pm = i => i % 5 === 2, tr = a.many(K, 210, a.leafy(K), { two: 1, mat: 'matt' }), sb = a.many(K, 60, a.sabal(K), { two: 1, mat: 'matt' }); let n1 = 0, n2 = 0; for (let i = 0; i < tp.length; i++) { const [x, y] = tp[i], k = .62 + .40 * r(), z = bank(x, y) - .03, w = new K.T.Quaternion().setFromAxisAngle(new K.T.Vector3(0, 0, 1), r() * TAU); if (pm(i) && n2 < 60) sb.at(n2++, x, y, z, .75 + .30 * r(), w); else { tr.at(n1, x, y, z, [k * 1.05, k * 1.05, k * 1.15], w); tr.tint(n1++, ['#FFFFFF', '#E6EFC8', '#C8DCB8', '#F2F0C0'][i % 4]); } } tr.done(n1); sb.done(n2);
  }
  function drawJar(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, spr = p.place === 'springs', J = JB;
    const sc = G.scene(S, 'jar' + p.place, K => {
      const T = K.T, r = a.rng(5); K.sky({ elevation: 40, azimuth: 215, clouds: .4, r: 40 }); const out = spr ? { step: () => { } } : a.sea(K, .1, .1, () => -1, { deep: '#1D4E68', z: -.75, foam: 0 }); if (spr) springWood(K, a, r);
      /* a bench of planks: the deck of a boat, or a landing stage at the spring */
      for (let i = 0; i < 9; i++) K.box([2.9, .118, .04], 'wood', { at: [0, -.44 + i * .122, -.022], m: { color: ['#B8926A', '#A98460', '#C09A72'][i % 3] } }); [-1.35, 1.35].forEach(x => K.box([.07, 1.0, .10], 'wood', { at: [x, .05, -.09], m: { color: '#7A5C40' } }));
      const [jx, jy] = J.jar; K.vessel([[0, .004], [J.r, .004], [J.r, J.h]], { at: [jx, jy, 0], t: .006 }); const wat = K.cyl(J.r - .012, 1, 'liquid', { at: [jx, jy, .012], bevel: 0, order: 5, m: { color: '#7FC8B8', opacity: .22 } }); wat.scale.z = J.h - .06;
      const nd = 420, dt = [0, 1, 2].map(k => a.many(K, nd / 3, spr ? a.tuft(K, { n: 6, w: .05 }) : a.diatom(K, k), { cast: false, two: 1 })), dp = [...Array(nd)].map(() => { const q = r() * TAU, d = Math.sqrt(r()) * (J.r - .03); return [Math.cos(q) * d, Math.sin(q) * d, .04 + r() * (J.h - .12), r() * 6]; }), Q = new T.Quaternion(), E = new T.Euler();
      const cube = new T.RoundedBoxGeometry(.90, .90, .90, 2, .10), jc = K.swarm(48, cube, 'gloss', { m: { color: PCOL[spr ? 'plants' : 'algae'], roughness: .35 } }), tc = K.swarm(240, cube, 'gloss', { m: { color: PCOL[spr ? 'plants' : 'algae'], roughness: .35 } });
      /* the animals that live on it, in grams too, on a shelf behind */
      K.box([.90, .16, .022], 'wood', { at: [jx + .02, .42, .66], m: { color: '#8E6E48' } }); [-.38, .42].forEach(x => K.box([.03, .10, .66], 'wood', { at: [jx + x, .43, .33], m: { color: '#7A5C40' } }));
      const L0 = pyrLevels({ place: p.place, show: 'grams' }, 0).slice(1), U = spr ? 20 : 1, an = K.swarm(60, cube, 'gloss', { m: { color: '#FFFFFF', roughness: .35 } }), anc = [], ash = new T.Color('#4E545A'), mixd = new T.Color(); { let n = 0, x = jx - .36; L0.forEach(l => { const c = Math.ceil(l.stand / U - 1e-6); for (let i = 0; i < c; i++) { const f = Math.min(1, l.stand / U - i); an.at(n, x + Math.floor(i / 3) * J.c, .40, .672 + (i % 3 + .5) * J.c, J.c * Math.cbrt(clamp(f, .05, 1))); an.tint(n, PCOL[l.id]); anc.push(new T.Color(PCOL[l.id])); n++; } x += Math.ceil(c / 3) * J.c + .05; }); an.done(n); }
      /* the tray, tilted to the student: rows of ten */
      const ty = K.group({ at: [J.tray[0], J.tray[1], .165], rot: [.62, 0, 0] }); K.box([1.22, .68, .022], 'ceramic', { in: ty, at: [0, .08, -.014], m: { color: '#F4F1E8' } }); [[0, -.255, 1.22, .02], [0, .415, 1.22, .02]].forEach(([x, y, w, d]) => K.box([w, d, .05], 'ceramic', { in: ty, at: [x, y, .006], m: { color: '#E6E1D2' } })); K.box([.9, .05, .20], 'wood', { at: [J.tray[0], .20, .08], m: { color: '#8E6E48' } }); ty.add(tc);
      /* the scoop, and the rail that sets it */
      const sp = K.group({ at: [jx, jy, .6] }); K.lathe([[0, 0], [.040, .004], [.052, .030], [.056, .030], [.044, -.002], [0, -.006]], 'steel', { in: sp }); K.rod([.05, 0, .028], [.17, 0, .13], .006, 'steel', { in: sp }); const load = K.swarm(1, cube, 'gloss', { in: sp, m: { color: PCOL[spr ? 'plants' : 'algae'], roughness: .35 } });
      const N1 = SCOOPS[spr ? 'springs' : 'channel'], hR = J.dz * (N1.length - 1); const wide = g.w < 640 ? .30 : .20; K.box([wide + .01, .03, hR + .12], 'wood', { at: [J.rail[0], J.rail[1] + .02, J.z0 + hR / 2], m: { color: '#EDE4CC' } }); const rs = K.screen(wide, hR + .10, { at: [J.rail[0], J.rail[1] + .003, J.z0 + hR / 2], rot: [Math.PI / 2, 0, 0], px: 512, lit: false }); rs.paint('s', (x, w, h) => { x.fillStyle = '#FAF6EA'; x.fillRect(0, 0, w, h); x.fillStyle = '#1D232C'; x.font = '700 ' + J.dz / (hR + .10) * h * (g.w < 640 ? 1.0 : .82) + 'px "IBM Plex Sans",sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'right'; N1.forEach((q, i) => { const y = h - (.05 + i * J.dz) / (hR + .10) * h; x.fillRect(0, y - 1.5, w * .22, 3); x.fillText(q, w * .92, y); }); });
      const day = K.meter('DAY', { at: [J.tray[0] + .44, .34, 0], w: .30, h: .17 });
      return s => {
        const q = s.v, t = s.ta || 0; out.step(t); const U = q.unit, full = clamp(q.left / q.stand, 0, 1); wat.material.color.set('#A8D8D0').lerp(new T.Color('#4E9A3C'), full * .75); wat.material.opacity = .16 + .22 * full; anc.forEach((c, i) => an.tint(i, '#' + mixd.copy(c).lerp(ash, .92 * (1 - full)).getHexString())); an.done(anc.length);      // the animals go grey as their food runs out
        dt.forEach((m, k) => { const n = Math.round(nd / 3 * full); for (let i = 0; i < nd / 3; i++) { const b = dp[i * 3 + k]; if (spr) { Q.identity(); m.at(i, jx + b[0], jy + b[1], .012, i < n ? [.05, .05, .10 + .22 * ((i * .618) % 1)] : 0, Q); m.tint(i, '#7FB04A'); } else { E.set(t * .3 + b[3], b[3], t * .2); Q.setFromEuler(E); m.at(i, jx + b[0] + .01 * Math.sin(t * .5 + b[3]), jy + b[1], b[2], i < n ? .030 : 0, Q); } } m.done(); });
        const nj = q.left / U; for (let i = 0; i < 48; i++) { const f = clamp(nj - i, 0, 1), lay = Math.floor(i / 12), c = i % 12, w = c < 9 ? c * TAU / 9 : (c - 9) * TAU / 3 + .5, R = c < 9 ? .155 : .062; const few = nj <= 6; jc.at(i, jx + (few ? (i - 1.5) * J.c * 1.15 : Math.cos(w) * R), jy + (few ? -.10 : Math.sin(w) * R), .012 + (few ? .5 : lay + .5) * J.c, f > .02 ? J.c * Math.cbrt(f) : 0); } jc.done();
        const nt = q.got / U; for (let i = 0; i < 240; i++) { const f = clamp(nt - i, 0, 1); tc.at(i, -.555 + Math.floor(i / 10) * J.c * 1.10, .375 - (i % 10) * J.c * 1.10, .020, f > .02 ? J.c * Math.cbrt(f) : 0); } tc.done();
        const busy = q.running, u = busy ? (t * 1.1) % 1 : 0, w = u < .5 ? u * 2 : 2 - u * 2, up = Math.sin(w * Math.PI); sp.position.set(jx + (J.tray[0] - .45 - jx) * w, jy - .06 * w, (busy ? .30 : .62) + .32 * up); load.at(0, 0, 0, .035, busy && u < .5 ? J.c * Math.cbrt(clamp(q.scoop / U, .03, 1.6)) : 0); load.done(); day.show(fmt(q.day), '', q.bare ? '#FF8E7A' : '#BFE0F2');
      };
    }, { radius: 1.5, focus: [0, 0, .3], light: [-.4, -.7, 1.1], frame: [[-1.28, -.46, -.10], [1.26, .40, .84]], frameN: [[-1.24, -.46, g.w > 480 ? -.20 : -.10], [1.18, .40, .84]], view: { theta: -Math.PI / 2, phi: .17 } });
    G.draw(g, S, sc, { bg: '#A9C8DA' });
    const N = nar(g), L = [], i = SCOOPS[spr ? 'springs' : 'channel'].indexOf(v.scoop), at = [J.rail[0] - (N ? .11 : .075), J.rail[1] - .01, J.z0 + i * J.dz], u = ' g'; G.handle(g, S, at, 'scoop', { r: N ? 12 : 15 });
    const sBox = A().fixed(g, S, [at[0], at[1], J.z0 + (SCOOPS[spr ? 'springs' : 'channel'].length - 1) * J.dz], (N ? '' : 'scoop: ') + SCOOPSAY(v.scoop) + ' g a day', N ? '' : S.ta ? v.running ? '' : 'pull to another scoop' : 'the year starts after your guess', '#FFE08A', N ? -40 : -52);
    L.push({ at: [J.jar[0], J.jar[1] - J.r, .02], text: v.bare ? 'bare on day ' + fmt(v.bareDay) : (N ? 'left: ' : 'left in the jar: ') + SAYG(v.left) + u, sub: N ? '' : v.bare ? 'nothing left to grow back' : 'grows back: ' + SAYG(v.grow) + ' g a day', side: 'b', key: 1, colour: v.bare ? '#FFB3A4' : null });
    L.push({ at: [J.tray[0] + .1, -.05, .30], text: (N ? 'taken: ' : 'taken out so far: ') + SAYG(v.got) + u, side: 't', key: 1, colour: '#C8F08A' });
    L.push({ at: [J.jar[0] + (spr ? -.30 : .10), .40, spr ? .74 : .80], text: (N ? 'animals: ' : v.bare ? 'the animals that lived on it: ' : 'the animals that live on it: ') + SAYG(v.animals) + u, sub: v.bare ? N ? 'no food left' : 'nothing left for them to eat' : '', side: 't', colour: v.bare ? '#FFB3A4' : null });
    G.labels(g, S, L, { avoid: [sBox] }); kit().header(g, A().headline(g, v.head), v.sub);
  }
  function drawPyramid(S, g) { if (S.p.pv !== 'tower') return drawJar(S, g);
    const G = G3(), a = A(), v = S.v, p = S.p, spr = p.place === 'springs';
    const sc = G.scene(S, 'pyr' + p.place, K => {
      const T = K.T, r = a.rng(5); K.sky({ elevation: 40, azimuth: 215, clouds: .4, r: 40 }); const { w, d, h } = PV, out = spr ? { step: () => { } } : a.sea(K, .1, .1, () => -1, { deep: '#1D4E68', z: -.55, foam: 0 });
      if (spr) springWood(K, a, r);
      K.box([w + .05, d + .05, .10], 'stone', { at: [0, 0, -.052] }); const Z = (x, y) => .018 + .030 * a.fbm(x * 5 + 2, y * 5, 3); a.land(K, w, d, Z, (x, y) => { const m = a.fbm(x * 16, y * 16, 3); return a.mixc(a.hex(spr ? '#D8D2B0' : '#A89878'), a.hex(spr ? '#B8C08A' : '#7E7058'), m); }, { nx: 60, skirt: 0 });
      K.box([w, d, h], 'liquid', { at: [0, 0, h / 2 + .01], bevel: 0, order: 9, cast: false, m: { color: spr ? '#7FD6CE' : '#4F9FB8', opacity: spr ? .10 : .17, side: T.FrontSide, userData: { rim: .25 } } }); const top = K.water(w, d, { at: [0, 0, h + .01], ripple: .008, order: 10, m: { color: spr ? '#A8E8DC' : '#8FCAD8', opacity: .45 } }); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => K.box([.008, .008, h], 'glass', { at: [i * w / 2, j * d / 2, h / 2], bevel: 0, order: 11, m: { opacity: .5, color: '#EAFBFF' } }));
      /* the living things themselves, small, round the pile */
      const nd = 260, dt = [0, 1, 2].map(k => a.many(K, nd / 2, a.diatom(K, k), { cast: false })), dp = [...Array(nd)].map(() => [(r() - .5) * w * .96, (r() - .5) * d * .94, .25 + r() * (h - .3), r() * 6]), Q = new T.Quaternion(), E = new T.Euler(), cp = a.shoal(K, spr ? a.fish(K, 'sunfish') : a.copepod(K), 40, { mat: 'gloss' }), cq = [...Array(40)].map(() => [(r() - .5) * w * .9, (r() - .5) * d * .9, .3 + r() * (h - .4), r() * 6]), fi = a.shoal(K, a.fish(K, spr ? 'bass' : 'sardine'), 8);
      if (spr) { const gr = a.many(K, 160, a.tuft(K, { n: 9, w: .03 }), { two: 1, cast: false }); for (let i = 0; i < 160; i++) { const x = (r() - .5) * w * .95, y = (r() - .5) * d * .92; gr.at(i, x, y, Z(x, y), [.10, .10, .16 + .16 * r()]); gr.tint(i, ['#6FA84A', '#8FC05A', '#4F8A3C'][i % 3]); } gr.done(); const sn = a.many(K, 22, a.snail(K)); for (let i = 0; i < 22; i++) { const x = (r() - .5) * w * .9, y = (r() - .5) * d * .9; sn.at(i, x, y, Z(x, y), .035); } sn.done(); } else { const u = a.many(K, 14, a.snail(K)), y2 = a.many(K, 6, a.crab(K)); for (let i = 0; i < 14; i++) { const x = (r() - .5) * w * .9, y = (r() - .5) * d * .9; u.at(i, x, y, Z(x, y), .04); } u.done(); for (let i = 0; i < 6; i++) { const x = (r() - .5) * w * .9, y = -.3 + r() * .2; y2.at(i, x, y, Z(x, y), .09); } y2.done(); }
      const cube = new T.RoundedBoxGeometry(.90, .90, .90, 2, .10), pile = K.swarm(900, cube, 'gloss', { m: { color: '#FFFFFF', roughness: .35 } }); const post = PV.lift.map(z => K.box([w * .97, .13, .006], 'glass', { at: [0, PV.y, z - .004], bevel: 0, order: 5, m: { opacity: .26, color: '#E8FBFF' } }));
      const rail = K.box([PV.x1 - PV.x0 + .06, .035, .02], 'brass', { at: [0, PV.ry, PV.rz] }); void rail; const rs = K.screen(PV.x1 - PV.x0, .075, { at: [0, PV.ry - .045, PV.rz - .008], rot: [.8, 0, 0], px: 1600, lit: false }); rs.paint('m', (x, W, H) => { x.fillStyle = '#122230'; x.fillRect(0, 0, W, H); x.fillStyle = '#F2EBD8'; x.font = '700 ' + H * .52 + 'px "IBM Plex Sans",sans-serif'; x.textBaseline = 'middle'; [[0, 'today'], [60, '+60 days'], [120, '+120'], [180, '+180'], [240, '+240'], [300, '+300'], [365, 'one year']].forEach(([q, t], i) => { x.textAlign = i === 0 ? 'left' : i === 6 ? 'right' : 'center'; x.fillText(t, q / 365 * W, H * .54); }); });
      return s => {
        const q = s.v, t = s.ta || 0; out.step(t); top.step(t); const na = spr ? 0 : 1; dt.forEach((m, k) => { for (let i = 0; i < nd / 2; i++) { const b = dp[(i * 3 + k) % nd]; E.set(t * .3 + b[3], b[3], t * .2); Q.setFromEuler(E); m.at(i, b[0] + .02 * Math.sin(t * .4 + b[3]), b[1], b[2] + .015 * Math.sin(t * .3 + i), na * .030, Q); } m.done(); }); for (let i = 0; i < 40; i++) { const b = cq[i], w1 = t * .3 + b[3]; cp.put(i, b[0] + .04 * Math.sin(w1), b[1] * .98, b[2] + .03 * Math.sin(w1 * 1.3), w1, spr ? .055 : .040); } cp.done(); cp.tick(t); for (let i = 0; i < 8; i++) { const w1 = t * .2 + i * .8; fi.put(i, .60 * Math.cos(w1), .16 + .42 * Math.sin(w1), .55 + .09 * i, Math.atan2(.42 * Math.cos(w1), -.60 * Math.sin(w1)), spr ? .13 : .10); } fi.done(); fi.tick(t);
        /* one cube deep, so that every cube can be seen and counted; filled column by column */
        const F = cubeFit(s.p), M4 = F.m, hi = F.hi, lay = {}; let n = 0; q.slabs.forEach(b => { (lay[b.level] = lay[b.level] || []).push(b); }); Object.keys(lay).forEach(k => { const row = lay[k], wc = b => Math.max(1, Math.ceil(b.n / hi)), all = row.reduce((m, b) => m + wc(b), row.length - 1); let x = -all * M4 / 2; row.forEach(b => { const cnt = Math.min(900 - n, Math.ceil(b.n - 1e-6)); for (let i = 0; i < cnt; i++) { const f = Math.min(1, b.n - i); pile.at(n, x + (Math.floor(i / hi) + .5) * M4, PV.y, PV.lift[k - 1] + (i % hi + .5) * M4, M4 * Math.cbrt(clamp(f, .02, 1))); pile.tint(n, PCOL[b.id]); n++; } b.x = x + wc(b) * M4 / 2; b.l = x + M4 * .4; b.r = x + (wc(b) - .4) * M4; b.z = PV.lift[k - 1] + Math.min(hi, Math.max(1, cnt)) * M4 / 2; x += (wc(b) + 1) * M4; }); }); pile.done(n); post.forEach((m, i) => { m.visible = i < (spr ? 4 : 3); });
      };
    }, { radius: 1.5, focus: [0, 0, .5], light: [-.4, -.7, 1.1], frame: [[-1.02, -1.02, -.06], [1.02, .42, 1.44]], frameN: [[-.90, -1.02, g.w > 480 ? -.24 : -.12], [.90, .42, 1.44]], view: { theta: -Math.PI / 2, phi: .15 } });
    G.draw(g, S, sc, { bg: '#A9C8DA' });
    const N = nar(g), L = [], x = PV.x0 + (PV.x1 - PV.x0) * v.t / 365; G.handle(g, S, [x, PV.ry + .03, PV.rz + .075], 'clock', { r: N ? 12 : 15 }); if (!S.ta && !N) L.push({ at: [x, PV.ry + .03, PV.rz + .075], text: 'the clock', sub: 'starts after your guess', side: 'r', r: 8 }); v.slabs.forEach(b => { const rt = b.id === 'bottom' || b.level % 2 === 0 && b.id !== 'zoo'; L.push({ at: [(rt ? b.r : b.l) || 0, PV.y - .05, b.z || PV.lift[b.level - 1] + .05], text: (N ? { algae: 'algae', zoo: 'tiny animals', bottom: 'floor animals', plants: 'plants', grazers: 'plant-eaters' }[b.id] || b.name : b.name) + ': ' + b.said, side: rt ? 'r' : 'l', key: 1 }); });
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }
  const DRAW = { roles: drawRoles, web: drawWeb, levels: drawLevels, ten: drawTen, pyramid: drawPyramid };
  /* ============================================================
     GRAPHS AND NUMBERS
     ============================================================ */
  const GR = '#7ED957', BL = '#6FB4FF', OR = '#FFB35C', PU = '#C79BFF', RD = '#FF7D6B';
  function waitCard(g, t) { const c = g.ctx; c.clearRect(0, 0, g.w, g.h); c.save(); c.fillStyle = '#A9B6D3'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '500 13px "IBM Plex Sans",sans-serif'; kit().wrapText(c, t, g.w / 2, g.h / 2 - 10, g.w - 50, 18, 3); c.restore(); }
  function bars(g, rows, max, unit, dec) {                     // named bars with their numbers: rows = [name, value, colour]
    const c = g.ctx; c.clearRect(0, 0, g.w, g.h); const n = rows.length, x0 = Math.min(150, g.w * .36), x1 = g.w - 100, h = Math.min(34, (g.h - 30) / n - 6); c.save(); c.textBaseline = 'middle'; rows.forEach(([t, v, col], i) => { const y = 16 + i * ((g.h - 24) / n) + ((g.h - 24) / n - h) / 2, w = Math.max(1.5, (x1 - x0) * clamp(v / max, 0, 1)); c.fillStyle = '#DCE6F6'; c.font = '600 12px "IBM Plex Sans",sans-serif'; c.textAlign = 'right'; c.fillText(kit().fitText(c, t, x0 - 16), x0 - 8, y + h / 2); c.fillStyle = col; c.fillRect(x0, y, w, h); c.textAlign = 'left'; c.fillStyle = '#F2F6FF'; c.fillText((v >= 20 || dec === 0 ? f0(v) : v.toFixed(1)) + (unit || ''), x0 + w + 7, y + h / 2); }); c.restore();
  }
  function plot1(S, g) {
    const p = S.p, K = kit(), v = S.v;
    if (p.setup === 'roles') { const D = p.pair === 'dead', P1 = domeP(p, 'L'), P2 = domeP(p, 'R'), k = K.plotKey(g, [{ c: D ? OR : RD, label: D ? 'left dome' : NAMES[p.left] }, { c: D ? BL : '#FF9CC0', label: D ? 'right dome' : NAMES[p.right] }]), e = [rolesMassAt(P1, 30), rolesMassAt(P2, 30)], P = g.Plot({ xmin: 0, xmax: 30, ymin: Math.min(35, Math.floor(Math.min(...e) / 10) * 10), ymax: Math.max(70, Math.ceil(Math.max(...e) / 10) * 10 + 5), pad: { t: k.t }, xlabel: 'days', ylabel: 'grams', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.hline(50, '#8FA0C0', [4, 3]); [[P1, D ? OR : RD], [P2, D ? BL : '#FF9CC0']].forEach(([q, c]) => { const L1 = []; for (let d = 0; d <= v.day + 1e-6; d += .5) L1.push([d, rolesMassAt(q, d)]); if (L1.length > 1) P.line(L1, c, 2.8); P.dot(v.day, rolesMassAt(q, v.day), 4.5, c); }); }); k.draw(P); return; }
    if (p.setup === 'web') { const top = Math.max(70, ...S.rows.map(r => r.urchins)) * 1.12, k = K.plotKey(g, [{ c: GR, label: 'kelp, your cove' }, { c: PU, label: 'urchins, your cove' }, { c: '#8FA0C0', label: 'kelp, untouched', dash: [4, 3] }]), P = g.Plot({ xmin: 0, xmax: Math.max(1, p.years), ymin: 0, ymax: top, pad: { t: k.t }, xlabel: 'years', ylabel: 'on 20 square metres', xfmt: x => x.toFixed(1), yfmt: f0 }).frame(); P.clip(() => { P.line(S.rows.map(r => [r.t, r.urchins]), PU, 2.6); P.line(S.rows.map(r => [r.t, r.kelp]), GR, 2.8); P.hline(v.twin.kelp, '#8FA0C0', [4, 3]); P.dot(v.day, v.kelp, 4.5, GR); P.dot(v.day, v.urchins, 4.5, PU); }); k.draw(P); return; }
    if (p.setup === 'levels') { if (!v.done) return waitCard(g, p.sun ? 'The levels appear here when every rope is tied to the Sun.' : 'How long the food of each one lasts: this appears when the first has gone.'); if (!p.sun) return bars(g, SEA3.map((w, i) => [EATER[w], v.gone[i], [BL, OR, RD][i]]), 280, ' days', 0); return bars(g, EAT.map((w, i) => [EATER[w], v.levels[i], ['#FFE08A', BL, OR, RD][i]]), 5, '', 0); }
    if (p.setup === 'ten') { if (p.view === 'nest') { const M = Math.max(100, nestNeed(p, p.nestDays), v.total) * 1.12, k = K.plotKey(g, [{ c: GR, label: 'left on the board' }, { c: OR, label: 'eaten' }]), P = g.Plot({ xmin: 0, xmax: p.nestDays, ymin: 0, ymax: M, pad: { t: k.t }, xlabel: 'days since hatching', ylabel: 'caterpillars', xfmt: q => String(Math.round(q * 10) / 10), yfmt: f0 }).frame(); P.clip(() => { const D = [], D2 = []; for (let i = 0; i <= 40; i++) { const d = v.day * i / 40, c = Math.min(v.total, nestNeed(p, d)); D.push([d, c]); D2.push([d, Math.max(0, v.total - c)]); } if (v.day > 0) { P.line(D, OR, 2.8); P.line(D2, GR, 2.6); } P.dot(v.day, v.eaten, 4.5, OR); P.dot(v.day, v.left, 4.5, GR); }); k.draw(P); return; } return bars(g, [['droppings', v.count[0], '#B07A48'], ['warmth', v.count[1], '#FF8A3C'], ['new body', v.count[2], '#8CC63E']], v.two ? v.N : 1000, '', 0); }
    if (p.pv !== 'tower') { const s1 = v.scoop, D3 = [], D4 = [], k = K.plotKey(g, [{ c: GR, label: 'taken out, all together' }, { c: BL, label: 'left in the jar' }]), n = 90; for (let i = 0; i <= n; i++) { const q = jarAt(p, s1, v.day * i / n); D3.push([v.day * i / n, q.got]); D4.push([v.day * i / n, q.left]); } const P = g.Plot({ xmin: 0, xmax: p.days, ymin: 0, ymax: Math.max(v.stand, v.got) * 1.18, pad: { t: k.t }, xlabel: 'days', ylabel: 'grams', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { if (v.day > 0) { P.line(D3, GR, 2.8); P.line(D4, BL, 2.6); } P.dot(v.day, v.got, 4.5, GR); P.dot(v.day, v.left, 4.5, BL); }); k.draw(P); return; }
    const P1 = pyrP(p), en = p.show === 'energy', D1 = [], D2 = []; for (let d = 0; d <= v.t + 1e-6; d += Math.max(1, v.t / 80)) { const T = pyrTotals(P1, d); D1.push([d, T.algae]); D2.push([d, T.animals]); } const top = Math.max(10, v.totals.algae, v.totals.animals) * 1.15, k = K.plotKey(g, [{ c: GR, label: p.place === 'springs' ? 'plants' : 'algae' }, { c: OR, label: 'all animals' }]), P = g.Plot({ xmin: 0, xmax: 365, ymin: 0, ymax: top, pad: { t: k.t }, xlabel: 'days added', ylabel: en ? 'food Calories' : 'grams', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { if (D1.length > 1) { P.line(D1, GR, 2.8); P.line(D2, OR, 2.8); } P.dot(v.t, v.totals.algae, 4.5, GR); P.dot(v.t, v.totals.animals, 4.5, OR); }); k.draw(P);
  }
  function plot2(S, g) {
    const p = S.p, K = kit(), v = S.v;
    if (p.setup === 'roles') { if (!v.done) return waitCard(g, 'What light does for each living thing: this graph appears after 30 days.'); if (p.pair === 'dead') return bars(g, [['left dome', v.L.mass, OR], ['right dome', v.R.mass, BL]], 50, ' g left'); const kinds = [['seaweed', RD, 'red seaweed'], ['kelp', OR, 'kelp'], ['anemone', '#FF9CC0', 'anemones, unfed'], ['urchin', PU, 'urchin, unfed']], k = K.plotKey(g, kinds.map(q => ({ c: q[1], label: q[2] }))), P = g.Plot({ xmin: 0, xmax: 100, ymin: 30, ymax: 100, pad: { t: k.t }, xlabel: 'light, % of the lamp', ylabel: 'grams after 30 days', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.hline(50, '#8FA0C0', [4, 3]); kinds.forEach(q => P.line([...Array(21)].map((_, i) => [i * 5, rolesMassAt({ kind: q[0], light: i / 20, food: false, bacteria: true }, 30)]), q[1], 2.4)); P.vline(p.light * 100, '#DCE6F6', [3, 3]); }); k.draw(P); return; }
    if (p.setup === 'web') { if (!v.done) return waitCard(g, 'This graph compares every bay you could make. It appears when the years are over.'); const o = [[1, 1, 'stars and otters'], [0, 1, 'otters only'], [1, 0, 'stars only'], [0, 0, 'neither']]; return bars(g, o.map(q => [q[2], webAfter({ stars: !!q[0], otters: !!q[1], urchins: true, kelp: true }, p.years).kelp, q[0] === +p.stars && q[1] === +p.otters && p.urchins ? '#FFE08A' : GR]), 62, ' kelp', 0); }
    if (p.setup === 'levels') { if (!v.done) return waitCard(g, 'Size against level: this appears at the end.'); const W = ['you', 'whale', 'otter', 'salmon'], P = g.Plot({ xmin: .5, xmax: 5.5, ymin: 0, ymax: 5.6, xlabel: 'level', ylabel: 'mass (each line is 10 times more)', xfmt: f0, yfmt: x => ['1 kg', '10 kg', '100 kg', '1 t', '10 t', '100 t'][Math.round(x)] || '' }).frame(), c = g.ctx; P.clip(() => { W.forEach((w, i) => { const y = Math.log10(LV_KINDS[w].kg), n = v.levels[i]; P.dot(n, y, 6, ['#FFE08A', BL, OR, RD][i]); c.save(); c.fillStyle = '#DCE6F6'; c.font = '600 11.5px "IBM Plex Sans",sans-serif'; c.textAlign = n > 4 ? 'right' : 'left'; c.fillText(EATER[w], P.X(n) + (n > 4 ? -11 : 11), P.Y(y) + 4); c.restore(); }); }); return; }
    if (p.setup === 'ten') { if (!v.done) return waitCard(g, 'What happens at every amount of food: this appears at the end.'); if (p.view === 'nest') return bars(g, [['leaves grown', 10000, '#5FA83C'], ['caterpillars get', 1000, '#8CC63E'], ['chickadees get', 100, BL], ['a hawk gets', 10, RD]], 10000, ' units', 0); const k = K.plotKey(g, [{ c: GR, label: 'new body gained in a day (below 0: it shrinks)' }]), D = [...Array(41)].map((_, i) => [i * 5, tenRates({ animal: p.animal, leaf: i * 5 }).growth]), P = g.Plot({ xmin: 0, xmax: 200, ymin: Math.min(-15, ...D.map(d => d[1])) * 1.1, ymax: Math.max(12, ...D.map(d => d[1])) * 1.15, pad: { t: k.t }, xlabel: 'food in a day (units)', ylabel: 'units', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.hline(0, '#8FA0C0', [4, 3]); P.line(D, GR, 2.6); P.dot(p.leaf, tenRates(tenP(p)).growth, 5.5, OR); }); k.draw(P); return; }
    if (p.pv !== 'tower') { if (!v.done) return waitCard(g, 'Every scoop compared: this appears when you have found the best one, or after four tries.'); const Q1 = SCOOPS[p.place === 'springs' ? 'springs' : 'channel']; const X1 = Q1.map(q => jarAt(p, q, p.days).got); return bars(g, Q1.map((q, i) => [q + ' g a day', X1[i], jarFull(p, q) ? GR : RD]), Math.max(...X1), ' g'); }
    if (!v.done) return waitCard(g, 'What one gram of each grows in a year: this appears when the clock stops.'); const L = pyrLevels({ place: p.place, show: 'grams' }, 365); bars(g, L.map(l => [l.name, l.grown / l.stand, PCOL_[l.id]]), Math.max(...L.map(l => l.grown / l.stand)), ' ×');
  }
  const PCOL_ = { algae: '#6FBF3C', zoo: '#F2A65A', bottom: '#B98AD8', fish: '#5FA8E8', plants: '#5FA83C', grazers: '#F2C45A', hunters: '#5FA8E8', top: '#E8705A' };
  const cap = t => t[0].toUpperCase() + t.slice(1);
  function readouts(S) {
    const p = S.p, v = S.v, R = (label, value, unit, hint, flag) => ({ label, value: String(value), unit: unit || '', hint: hint || null, flag: flag || null });
    if (p.setup === 'roles') { const a1 = S.R.L, b1 = S.R.R, D = p.pair === 'dead', n1 = D ? 'Left dome' : cap(SHORT_[p.left]), n2 = D ? 'Right dome' : cap(SHORT_[p.right]); return [R('Day', f0(v.day), 'of 30'), R(n1, a1.m.toFixed(1), 'g', 'began at 50 g', 'accent'), R(n2, b1.m.toFixed(1), 'g', 'began at 50 g', 'accent')].concat(D ? [R('Left: broken down', a1.rot.toFixed(1), 'g', a1.rot > .5 ? 'now carbon dioxide and tiny bits' : null), R('Right: broken down', b1.rot.toFixed(1), 'g', b1.rot > .5 ? 'now carbon dioxide and tiny bits' : null)] : [R(n1 + ': built from light', a1.light.toFixed(1), 'g'), R(n1 + ': used to live', a1.breath.toFixed(1), 'g'), R(n2 + ': eaten', b1.food.toFixed(1), 'g'), R(n2 + ': used to live', (b1.breath + b1.droppings).toFixed(1), 'g', 'with droppings')]); }
    if (p.setup === 'web') return [R('Year', S.W.t.toFixed(1), 'of ' + p.years), R('Kelp plants', f0(v.kelp), '', 'began at ' + f0(v.kelp0), 'accent'), R('Urchins', f0(v.urchins), '', 'began at ' + f0(v.urchins0), 'accent'), R('Urchins in a square metre', v.perM2.toFixed(1)), R('Eaten by stars', f0(v.eatenByStars), f0(v.eatenByStars) === '1' ? 'urchin a year' : 'urchins a year', !p.stars && v.eatenByStars >= .5 ? S.W.t < .01 ? 'until they are lifted out' : 'in their last days here' : null), R('Eaten by otters', f0(v.eatenByOtters), f0(v.eatenByOtters) === '1' ? 'urchin a year' : 'urchins a year', !p.otters && v.eatenByOtters >= .5 ? S.W.t < .01 ? 'until they are lifted out' : 'in their last days here' : null), R('Cords you see', Object.keys(S.cords).filter(k => cordShown(v, k)).length, 'of 8')];
    if (p.setup === 'levels') { const r = ropesOf(p).map(w => R(EATER[w][0].toUpperCase() + EATER[w].slice(1), v.done && p.sun ? 'level ' + v.levels[EAT.indexOf(w)] : p.sun ? '?' : v.dark >= foodGone(p, w) ? 'no food' : 'eating', '', 'ate ' + mealWord(p, w), 'accent')); if (p.sun) r.push(R('Ropes tied to the Sun', v.knots, 'of ' + v.ropes)); else r.push(R('Days of dark', f0(v.dark))); return r; }
    if (p.setup === 'ten') return p.view === 'nest' ? [R('Day', f0(Math.max(0, Math.ceil(v.day - 1e-6))), 'of ' + p.nestDays), R('Mouths to feed', p.brood === 'one' ? 1 : p.brood === 'ten' ? 50 : 5, p.brood === 'one' ? 'chick' : 'chicks'), R('Poured out', f0(v.total), '', null, 'accent'), R('Eaten', f0(v.eaten), '', null, 'accent'), R('Left on the board', f0(v.left)), R('Eaten in a day now', f0(nestRate(v.day) * BROOD[p.brood]))] : [R('Food offered', f0(p.leaf), 'units'), R('Droppings', f0(v.count[0]), 'of ' + f0(v.N), null, 'accent'), R('Warmth', f0(v.count[1]), 'of ' + f0(v.N), null, 'accent'), R('New ' + (v.two ? 'bird' : 'body'), f0(v.count[2]), 'of ' + f0(v.N), null, 'accent'), R('All jars together', f0(v.count[0] + v.count[1] + v.count[2]), 'of ' + f0(v.N)), v.two ? R('First eater', 'eaten', '', '1,000 grains of leaf went in') : R('Body now', f0(v.body), 'units', 'began at 100')];
    if (p.pv !== 'tower') return [R('Day', f0(v.day), 'of ' + p.days), R('Scoop', SCOOPSAY(v.scoop), 'g a day'), R('Left in the jar', SAYG(v.left), 'g', 'began at ' + SAYG(v.stand) + ' g', 'accent'), R('Grows back now', SAYG(v.grow), 'g a day'), R('Taken out', SAYG(v.got), 'g', null, 'accent'), R('Your best with a full jar', v.best ? SAYG(v.best) : '–', v.best ? 'g' : '', v.tries ? 'tries: ' + v.tries : null)];
    const u = p.show === 'energy' ? 'food Calories' : 'g'; return [R('Days added', f0(v.t), 'of ' + p.days)].concat(v.slabs.map((s, i) => R(s.name[0].toUpperCase() + s.name.slice(1), s.amount >= 20 ? f0(s.amount) : s.amount.toFixed(1), u, 'level ' + s.level, i ? null : 'accent')));
  }
  function equation(S) {
    const p = S.p, v = S.v;
    if (p.setup === 'roles') return ['L', 'R'].map(k => { const s = S.R[k]; return (k === 'L' ? 'left' : 'right') + ': 50 + ' + s.light.toFixed(1) + ' from light + ' + s.food.toFixed(1) + ' eaten − ' + s.breath.toFixed(1) + ' used up − ' + s.droppings.toFixed(1) + ' droppings − ' + s.rot.toFixed(1) + ' broken down = <b>' + S.v[k].mass.toFixed(1) + ' g</b>'; }).join('<br>');
    if (p.setup === 'web') return 'urchins this year: young ones settling − eaten by stars (' + f0(v.eatenByStars) + ') − eaten by otters (' + f0(v.eatenByOtters) + '), which leaves <b>' + f0(v.urchins) + '</b> on the reef';
    if (p.setup === 'levels') return !v.done || !p.sun ? 'level of an eater = level of its food + 1' : ropesOf(p).map(w => lvLadder(w, p['m_' + w]).map((q, i) => q.name + ' ' + (i + 1)).join(' → ')).join('<br>');
    if (p.setup === 'ten') return p.view === 'nest' ? 'about ' + f0(nestNeed(p, p.nestDays) / p.nestDays) + ' a day × ' + p.nestDays + (p.nestDays === 1 ? ' day' : ' days') + ' = <b>' + f0(nestNeed(p, p.nestDays)) + ' caterpillars</b>' : v.count[0] + ' droppings + ' + v.count[1] + ' warmth + ' + v.count[2] + ' new body = <b>' + (v.count[0] + v.count[1] + v.count[2]) + '</b> of ' + f0(v.N) + ' grains';
    if (p.pv !== 'tower') return 'taken out = scoop × days = ' + SCOOPSAY(v.scoop) + ' g × ' + (v.bare ? v.bareDay.toFixed(1) : f0(v.day)) + ' days = <b>' + SAYG(v.got) + ' g</b>';
    const L = PYR[p.place === 'springs' ? 'springs' : 'channel'].levels[0]; return p.show === 'energy' ? 'energy = what each level takes in or grows, added up over <b>' + f0(v.t) + ' days</b>' : L.name + ': ' + f0(L.stand) + ' g + ' + pyrDayGrams(L).toFixed(2) + ' g a day × ' + f0(v.t) + ' days = <b>' + f0(v.slabs[0].amount) + ' g</b>';
  }
  const EQ_NOTE = { roles: 'Every gram is accounted for: what came in, less what went out.', web: 'Count what is added and what is taken away. When two kinds eat urchins, one can still work if the other is lost.', levels: 'Producers are level 1. Scientists call these feeding levels trophic levels.', ten: 'The energy is not destroyed. It leaves as warmth and in droppings, and only a part stays in the body.', pyramid: 'What is there today, plus what grows each day times the number of days.' };
  const PLAIN = { roles: '<b>producers</b> build their own food from light; <b>consumers</b> must eat; <b>decomposers</b> feed on what is dead', web: 'one path of food is a <b>chain</b>; many joined paths are a <b>web</b>. Losing one kind reaches living things it never touched, unless a second path does the same job. Decomposers, not drawn here, feed on all of them when they die', levels: 'your level = the level of what you ate + 1. Count the steps from sunlight, not the size', ten: 'food eaten = droppings + warmth + new body. Only the new body can feed the next animal. This caterpillar keeps 17 of every 100 units <b>it eats</b>. But most leaves are never eaten, so of all the energy <b>in the leaves</b> about a tenth or less moves on', pyramid: 'a small stock that <b>grows fast</b> can feed a large one. What counts is what grows, not what stands there. An energy pyramid counts what is made or taken in <b>over a year</b>. Each step up gets less, so it always narrows. Decomposers feed on the dead of <b>every</b> floor, so they have no floor of their own here' };
  const is = (...k) => S => k.includes(S.p.setup), mealOpt = w => LV_MEALS[w].map((c, i) => ({ value: i, label: LV_KINDS[c[c.length - 1]].name + (w === 'whale' && i ? ' that ate copepods' : w === 'salmon' && c[c.length - 1] === 'krill' ? '' : '') }));
  L.register({
    id: 'g7d-food-webs', grade: 7, unit: '7D', topics: ['D2'], subject: 'biology', chapter: 'Matter and Energy in Ecosystems',
    name: 'Food Webs and Energy Flow', exams: ['NGSS MS-LS2-3', 'NGSS MS-LS2-B', 'CAST'], weight: 'Core model', is3D: true, bloom: false, autoplay: true,
    stageHint: S => ({ roles: S.p.pair === 'dead' ? 'Tap a bottle: bacteria in or out' : 'Pull the lamp, tap the shrimp to feed both', web: S.p.cords !== 'path' || S.v && S.v.done ? 'Pull from a food to its eater' : 'Lift an animal out of your cove', levels: !S.p.sun ? 'Watch the lenses, from the bottom up' : S.v && S.v.done ? 'Every rope ends at the Sun' : S.p.lv === 'dinner' ? 'Tap a dish, then pull the rope' : innerWidth < 640 ? 'Pull a rope, tap the Sun to tie it' : 'Pull a rope for the next meal, tap the Sun to tie it', ten: S.p.view === 'nest' ? S.v && S.v.done ? S.v.weigh ? 'All they ate, against the five chicks' : 'They are ready to fly' : 'Pull the sack down to tip it out' : S.v && S.v.two ? 'Count what is left as bird' : S.v && S.v.ask2 ? 'Tap the jar the bird can eat' : 'Gold ring: how much it eats', pyramid: S.p.pv === 'tower' ? 'Pull the ring along the year' : 'Pull the ring to set the daily scoop' })[S.p.setup] + ' · drag to turn',
    lede: 'Go down into a <b>kelp forest</b> and ask who feeds whom. Test something that looks like a flower. Lift one animal out of the bay and see what falls. Follow <b>your own dinner</b> down to sunlight. Sort the energy of a leaf into three glasses, and count the hill of caterpillars behind <b>five small birds</b>. Then watch a pyramid change with time.',
    predict: PREDICT, skipWord: S => S.p.setup === 'levels' && S.p.sun || S.p.setup === 'ten' && S.p.view === 'nest' || S.p.setup === 'web' && S.v && !S.v.go ? 'Skip the guess' : 'Just run it', plain: S => PLAIN[S.p.setup],
    params: preset({}),
    presets: [
      { name: 'Light, nothing to eat', params: preset({}) }, { name: 'Light and food', params: preset({ food: true }) }, { name: 'Dark, with food', params: preset({ light: 0, food: true }) }, { name: 'Dark, nothing to eat', params: preset({ light: 0 }) }, { name: 'Dead kelp, with and without bacteria', params: preset({ pair: 'dead' }) },
      { name: 'No stars, no otters', params: preset({ setup: 'web' }) }, { name: 'No stars, otters still there', params: preset({ setup: 'web', otters: true }) }, { name: 'No otters, stars still there', params: preset({ setup: 'web', stars: true }) }, { name: 'No urchins', params: preset({ setup: 'web', stars: true, otters: true, urchins: false }) }, { name: 'Draw the cords yourself', params: preset({ setup: 'web', stars: true, otters: true, cords: 'none' }) },
      { name: 'Whale, otter, salmon', params: preset({ setup: 'levels' }) }, { name: 'An otter that eats octopus', params: preset({ setup: 'levels', m_otter: 2, m_salmon: 1 }) }, { name: 'Anchovy on your plate', params: preset({ setup: 'levels', lv: 'dinner' }) }, { name: 'Seaweed on your plate', params: preset({ setup: 'levels', lv: 'dinner', m_you: 0 }) }, { name: 'Salmon on your plate', params: preset({ setup: 'levels', lv: 'dinner', m_you: 3 }) }, { name: 'Lights out', params: preset({ setup: 'levels', sun: false }) },
      { name: 'Five chicks, sixteen days', params: preset({ setup: 'ten' }) }, { name: 'One chick, one day', params: preset({ setup: 'ten', brood: 'one', nestDays: 1 }) }, { name: 'Ten nests', params: preset({ setup: 'ten', brood: 'ten' }) }, { name: 'A caterpillar’s day', params: preset({ setup: 'ten', view: 'chamber' }) }, { name: '20 units of leaf', params: preset({ setup: 'ten', view: 'chamber', leaf: 20 }) }, { name: 'A grown chickadee’s day', params: preset({ setup: 'ten', view: 'chamber', animal: 'chickadee' }) },
      { name: 'A jar of the Channel', params: preset({ setup: 'pyramid' }) }, { name: 'Only 45 days', params: preset({ setup: 'pyramid', days: 45, take: 4 }) }, { name: 'A jar of Silver Springs', params: preset({ setup: 'pyramid', place: 'springs' }) }, { name: 'The Channel’s year in a stack', params: preset({ setup: 'pyramid', pv: 'tower' }) }, { name: 'The Channel’s energy', params: preset({ setup: 'pyramid', pv: 'tower', show: 'energy' }) }, { name: 'Silver Springs in a stack', params: preset({ setup: 'pyramid', pv: 'tower', place: 'springs' }) }, { name: 'The energy of Silver Springs', params: preset({ setup: 'pyramid', pv: 'tower', place: 'springs', show: 'energy' }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'In the two domes', when: is('roles'), items: [{ key: 'pair', type: 'select', label: 'Test', restructure: true, rebuild: true, options: [{ value: 'live', label: 'two living things' }, { value: 'dead', label: 'two heaps of dead kelp' }] }, { key: 'left', type: 'select', label: 'Left dome', restructure: true, when: S => S.p.pair !== 'dead', options: [{ value: 'seaweed', label: 'red seaweed' }, { value: 'kelp', label: 'piece of kelp' }] }, { key: 'right', type: 'select', label: 'Right dome', restructure: true, when: S => S.p.pair !== 'dead', options: [{ value: 'anemone', label: 'strawberry anemones' }, { value: 'urchin', label: 'purple urchin' }] }, { key: 'light', label: 'Lamp', min: 0, max: 1, step: .05, unit: '%', fmt: v => f0(v * 100), restructure: true, when: S => S.p.pair !== 'dead' }, { key: 'food', type: 'toggle', label: 'Feed both every day', restructure: true, when: S => S.p.pair !== 'dead' }, { key: 'bl', type: 'toggle', label: 'Bacteria in the left dome', restructure: true, when: S => S.p.pair === 'dead' }, { key: 'br', type: 'toggle', label: 'Bacteria in the right dome', restructure: true, when: S => S.p.pair === 'dead' }] },
      { group: 'Who lives in your cove', when: is('web'), items: [{ key: 'stars', type: 'toggle', label: 'Sunflower stars', restructure: true, onChange: S => { if (!S.keepB) S.p.wait = false; } }, { key: 'otters', type: 'toggle', label: 'Sea otters', restructure: true, onChange: S => { if (!S.keepB) S.p.wait = false; } }, { key: 'urchins', type: 'toggle', label: 'Purple urchins', restructure: true, onChange: S => { if (!S.keepB) S.p.wait = false; } }] },
      { group: 'Time and cords', when: is('web'), items: [{ key: 'years', label: 'Watch for', min: 1, max: 6, step: 1, unit: 'years', fmt: f0, restructure: true }, { key: 'cords', type: 'select', label: 'Food cords', restructure: true, options: [{ value: 'path', label: 'only the path, at the end' }, { value: 'none', label: 'I draw all eight' }, { value: 'all', label: 'show all' }] }] },
      { group: 'Whose meals', when: is('levels'), items: [{ key: 'lv', type: 'select', label: 'Look at', restructure: true, rebuild: true, when: S => S.p.sun, options: [{ value: 'sea', label: 'three animals' }, { value: 'dinner', label: 'your own dinner' }] }] },
      { group: 'What each one ate', when: is('levels'), items: [{ key: 'm_you', type: 'select', label: 'You', restructure: true, when: S => S.p.sun && S.p.lv === 'dinner', options: mealOpt('you') }, { key: 'm_whale', type: 'select', label: 'Blue whale', restructure: true, when: S => !S.p.sun || S.p.lv !== 'dinner', options: mealOpt('whale') }, { key: 'm_otter', type: 'select', label: 'Sea otter', restructure: true, when: S => !S.p.sun || S.p.lv !== 'dinner', options: mealOpt('otter') }, { key: 'm_salmon', type: 'select', label: 'Salmon', restructure: true, when: S => !S.p.sun || S.p.lv !== 'dinner', options: mealOpt('salmon') }] },
      { group: 'Sunlight', when: is('levels'), items: [{ key: 'sun', type: 'toggle', label: 'The Sun shines', restructure: true, rebuild: true }] },
      { group: 'The animal', when: is('ten'), items: [{ key: 'view', type: 'select', label: 'Look at', restructure: true, rebuild: true, options: [{ value: 'nest', label: 'a nest to feed' }, { value: 'chamber', label: 'one animal, one day' }] }, { key: 'animal', type: 'select', label: 'Who eats first', restructure: true, when: S => S.p.view === 'chamber', options: [{ value: 'caterpillar', label: 'a caterpillar' }, { value: 'chickadee', label: 'a grown chickadee' }] }, { key: 'leaf', label: 'Food for the day', min: 0, max: 200, step: 5, unit: 'units', fmt: f0, restructure: true, when: S => S.p.view === 'chamber' }, { key: 'brood', type: 'select', label: 'Who is fed', restructure: true, when: S => S.p.view === 'nest', options: [{ value: 'one', label: 'one chick' }, { value: 'five', label: 'five chicks' }, { value: 'ten', label: 'ten nests' }] }, { key: 'pour', label: 'First hill, caterpillars', min: 0, max: 10000, step: 100, unit: '', fmt: f0, restructure: true, when: S => S.p.view === 'nest' }, { key: 'nestDays', label: 'For how many days', min: 1, max: 16, step: 1, unit: '', fmt: f0, restructure: true, when: S => S.p.view === 'nest' }] },
      { group: 'One square metre', when: is('pyramid'), items: [{ key: 'pv', type: 'select', label: 'Look at', restructure: true, rebuild: true, options: [{ value: 'jar', label: 'a jar and a scoop' }, { value: 'tower', label: 'a year in a stack' }] }, { key: 'place', type: 'select', label: 'Where', restructure: true, rebuild: true, options: [{ value: 'channel', label: 'English Channel' }, { value: 'springs', label: 'Silver Springs, Florida' }] }, { key: 'take', type: 'select', label: 'Scoop, grams a day', restructure: true, onChange: S => { S.keep = true; }, when: S => S.p.pv === 'jar' && S.p.place !== 'springs', options: SCOOPS.channel.map(q => ({ value: q, label: String(q) })) }, { key: 'takeS', type: 'select', label: 'Scoop, grams a day', restructure: true, onChange: S => { S.keep = true; }, when: S => S.p.pv === 'jar' && S.p.place === 'springs', options: SCOOPS.springs.map(q => ({ value: q, label: String(q) })) }, { key: 'show', type: 'select', label: 'Count', restructure: true, when: S => S.p.pv === 'tower', options: [{ value: 'grams', label: 'grams' }, { value: 'energy', label: 'energy' }] }, { key: 'days', label: 'Days', min: 5, max: 365, step: 5, unit: 'days', fmt: f0, restructure: true }] }
    ],
    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ roles: 'Mass in the two domes', web: 'The reef, year by year', levels: S.p.sun ? 'Feeding levels' : 'Days until its food has gone', ten: S.p.view === 'nest' ? 'Your hill, day by day' : 'The three jars', pyramid: S.p.pv === 'tower' ? 'Producers and animals' : 'The jar, day by day' })[S.p.setup], draw: plot1 },
      { title: S => ({ roles: S.p.pair === 'dead' ? 'What is left after 30 days' : 'Who can live on light?', web: 'Four bays compared', levels: 'Is bigger higher?', ten: S.p.view === 'nest' ? 'If a tenth passes on at each step' : 'How much is enough?', pyramid: S.p.pv === 'tower' ? 'Grown in a year: how many times its own weight?' : 'Every scoop compared (red: the jar did not stay full)' })[S.p.setup], draw: plot2 }
    ],
    readouts, equation, eqNote: S => EQ_NOTE[S.p.setup],
    problems: [
      { source: 'NGSS MS-LS2-3 · CAST pattern: evidence', params: preset({}), q: 'A seaweed goes from 50 g to 65 g in 30 days with no food. A clump of anemones goes from 50 g to 45 g. One of them is a producer. How many grams did the producer gain?', predict: { label: 'Gain', unit: 'g', tol: .03 }, measure: () => rolesMassAt({ kind: 'seaweed', light: 1, food: false, bacteria: true }, 30) - 50, working: 'Only a producer gains mass with no food, so it is the seaweed: 65 − 50 = <b>15 g</b>.' },
      { source: 'NGSS MS-LS2-3 · CAST pattern: rates', params: preset({ setup: 'web' }), q: 'A reef has 100 kelp plants. Every year urchins take 40 and 30 new ones grow. How many plants are left after 3 years?', predict: { label: 'Kelp plants', unit: 'plants', tol: .01 }, measure: () => { let k = 100; for (let i = 0; i < 3; i++) k += 30 - 40; return k; }, working: 'Each year 30 − 40 = −10. So 100 → 90 → 80 → <b>70</b> plants.' },
      { source: 'NGSS MS-LS2-3 · CAST pattern: using a model', params: preset({ setup: 'levels' }), q: 'Diatoms are level 1. A copepod eats diatoms, an anchovy eats copepods, and a salmon eats anchovies. What level is the salmon?', predict: { label: 'Level', unit: '', tol: .01 }, measure: () => lvOf('salmon', 0), working: 'Diatoms 1, copepod 2, anchovy 3, salmon <b>4</b>. Add one for every meal.' },
      { source: 'NGSS MS-LS2-3 · CAST pattern: balance', params: preset({ setup: 'ten', view: 'chamber' }), q: 'A caterpillar eats leaf with 100 units of energy. 50 units leave in its droppings and 33 leave as warmth. How many units become new caterpillar?', predict: { label: 'New caterpillar', unit: 'units', tol: .01 }, measure: S => tenGrains(tenP(S.p)).growth, working: '100 − 50 − 33 = <b>17</b> units. Only these 17 can feed a bird.' },
      { source: 'NGSS MS-LS2-3 · CAST pattern: one tenth at each step', params: preset({ setup: 'ten', view: 'nest' }), q: 'Suppose one tenth of the energy passes on at each step. Leaves hold 10,000 units. How much reaches the hawk that eats the chickadees that eat the caterpillars?', predict: { label: 'Reaches the hawk', unit: 'units', tol: .01 }, measure: () => tenthChain(10000, 3)[3], working: '10,000 → 1,000 (caterpillars) → 100 (chickadees) → <b>10</b> units (hawk). One tenth is a rule of thumb: in Silver Springs it was 16, 11 and 5 in 100.' },
      { source: 'NGSS MS-LS2-3 · CAST pattern: growth over time', params: preset({ setup: 'pyramid' }), q: 'There are 4 g of algae today. They grow half a gram more each day, and are eaten almost as fast. How many grams grow in 100 days?', predict: { label: 'Grown', unit: 'g', tol: .01 }, measure: () => .5 * 100, working: '0.5 g × 100 days = <b>50 g</b>, more than 12 times what is there today. That is how a little can feed a lot.' }
    ],
    walkthrough: [
      { title: 'Plant or animal?', ask: 'The clump on the right looks like a flower. Is it a plant or an animal? Give both domes full light and nothing to eat, and let the balances decide.', reveal: '<b>An animal.</b> The seaweed gains mass from light alone. The “flower” slowly shrinks: it is a sea anemone, a consumer, and it must eat. Now tap the dish of shrimp and run it again.', params: preset({}) },
      { title: 'The other way round', ask: 'Now the lamp is off, and both domes are fed every day. Which of the two will grow?', reveal: '<b>Only the anemones.</b> A producer needs light and cannot eat shrimp. A consumer needs food and can live in the dark.', params: preset({ light: 0, food: true }) },
      { title: 'Who clears up?', ask: 'Two heaps of dead kelp lie in clean water. Bacteria are let into the left dome only. How much will be left in the right one after 30 days?', reveal: '<b>Almost all of it.</b> Things do not rot by themselves. Compare the two round glasses.', params: preset({ pair: 'dead' }) },
      { title: 'A second path', ask: 'The stars are taken out of your cove, but otters still dive there. Will the forest fall?', reveal: '<b>About half of it stands: the half where the otters dive.</b> Now lift the otters out as well and compare.', params: preset({ setup: 'web', otters: true, wait: false }) },
      { title: 'Which way does the arrow go?', ask: 'Pull a cord between the urchin and the kelp in your cove. Should it point to the kelp, or to the urchin?', reveal: '<b>To the urchin.</b> The arrow shows where the food goes: from what is eaten to the eater. Now find the other seven cords.', params: preset({ setup: 'web', stars: true, otters: true, cords: 'none' }) },
      { title: 'Eat lower', ask: 'You put seaweed on your plate instead of anchovy. What does that do to your level?', reveal: '<b>You drop from level 4 to level 2.</b> Nobody has one fixed level. It depends on the meal.', params: preset({ setup: 'levels', lv: 'dinner', m_you: 0, auto: true }) },
      { title: 'A small hill', ask: '2,000 caterpillars lie on the board for five chicks. Will they last for 16 days?', reveal: '<b>No, they are gone on day 5.</b> The five eat about 400 a day at first, and more as they grow. Now tip out more and find how much they need.', params: preset({ setup: 'ten', pour: 2000 }) },
      { title: 'Twenty units of leaf', ask: 'Today the caterpillar gets only 20 units of leaf. Will it grow a little, or shrink?', reveal: '<b>It shrinks.</b> Staying alive costs more than it took in, so it burns part of its own body: the red grains. Now give it 100.', params: preset({ setup: 'ten', view: 'chamber', leaf: 20 }) },
      { title: 'A greedy scoop', ask: 'The jar holds 4 g of algae. You take 1 g every day, and they grow back all the time. How long will the jar last?', reveal: '<b>Only about 5 days.</b> Less than half a gram grows in a day. Now look for the largest scoop that leaves the jar full after a whole year.', params: preset({ setup: 'pyramid' }) },
      { title: 'Ten days in the Channel', ask: 'Only 10 days are added in the Channel. Will the algae pile already be bigger than the animals?', reveal: '<b>Not yet.</b> The bottom still weighs less than what stands on it. Now set “Days” to 65 and watch them draw level.', params: preset({ setup: 'pyramid', pv: 'tower', days: 10 }) }
    ],
    quiz: [
      { q: 'What does an arrow in a food web show?', options: ['Who chases whom', 'Where the food and its energy go', 'Who is bigger', 'Who lives nearby'], answer: 1, why: 'Arrows run from the food to the eater.' },
      { q: 'A strawberry anemone looks like a flower. What shows that it is a consumer?', options: ['It is pink', 'It lives in the sea', 'It loses mass in full light unless it is fed', 'It has no leaves'], answer: 2, why: 'A producer can live on light. This animal must eat.' },
      { q: 'A dead kelp loses 40 g while bacteria feed on it. Where did the 40 g go?', options: ['It was destroyed', 'Into bacteria, carbon dioxide and tiny bits in the water', 'It turned into light', 'Into the sand, as stone'], answer: 1, why: 'Matter is never lost. Decomposers pass it on, and seaweed can use it again.' },
      { q: 'Sea stars never eat kelp. Why can the kelp forest vanish when the stars die?', options: ['Stars plant kelp', 'Stars eat urchins, and urchins eat kelp', 'Stars clean the water', 'It cannot'], answer: 1, why: 'A change can travel along the web through a living thing in between.' },
      { q: 'A blue whale eats krill, and krill eat diatoms. The whale’s level is…', options: ['1', '3', '5', 'the highest, because it is the largest'], answer: 1, why: 'Diatoms 1, krill 2, whale 3. Count steps, not tonnes.' },
      { q: 'Where does most of the energy in a caterpillar’s food go?', options: ['It is destroyed', 'It becomes caterpillar', 'It leaves in droppings and as warmth', 'Back into the leaf'], answer: 2, why: 'Energy is never destroyed. It goes where the next animal cannot use it.' },
      { q: 'In the Channel, 4 g of algae feed 21 g of animals. How is that possible?', options: ['The animals do not eat', 'The scales are wrong', 'The algae grow very fast and are eaten almost as fast', 'The animals eat each other for ever'], answer: 2, why: 'What is there today is small, but what grows in a year is large.' }
    ],
    notes: '<b>Where this comes from.</b><ul><li><b>Kelp and urchins:</b> after 2013 a disease killed the sunflower stars of the Pacific coast, urchins grew many times more numerous, and northern California lost over 90 % of its bull kelp (Rogers-Bennett and Catton, 2019). Around Monterey, patches of forest stayed where otters hunt (Smith, 2021).</li><li><b>Silver Springs:</b> H. T. Odum measured its plants and animals for a year (1957). 16, 11 and 5 of every 100 units of energy passed on at each step.</li><li><b>English Channel:</b> H. W. Harvey, Plymouth (1950), as quoted by others: about 4 g of algae and 21 g of animals under a square metre, dry weight. We could not read his paper itself.</li><li><b>The jar:</b> “half as much left, half as much growth” is our own simple rule. Real algae may grow faster when they are thinned out, so the edge at 0.45 g is not as sharp in the sea.</li><li><b>Caterpillars for a brood of chickadees:</b> 390 to 570 a day is Douglas Tallamy’s estimate, and it may be high. One chick’s share is that number shared by five. A chick leaves the nest at about 9.7 g (Brewer, 1961). The mass of the caterpillars, about 290 g, is our estimate: it could be 160 to 460 g.</li></ul>' +
      '<b>What the lab assumes.</b> The bay is a model, not a map. The sea was also unusually warm in the same years, which hurt the kelp too; that is not in the model, and how much the otters helped is argued as likely, not proven. The dome’s gains and losses for seaweed and anemones are estimates. Splitting a caterpillar’s food into 50, 33 and 17 is a rounded textbook example; one measured caterpillar gave 60, 17 and 23. Several of the Channel’s growth rates, and so the day the piles are level, are not checked against the first paper. For the Springs the energy is what each level takes in; for the Channel it is what each one grows.' +
      '<div class="pyq"><em>Misconceptions to catch</em> “The arrow points at what is eaten.” It points to the eater. “Bigger means a higher level.” Level counts steps from sunlight. “Energy is used up.” It leaves as warmth and droppings. “The bottom must always weigh the most.” Only the energy made in a year always narrows upward.</div>'
  });
  L.models = L.models || {};
  L.models['g7d-food-webs'] = { jarAt, nestNeed, ROLES, rolesNew, rolesStep, rolesRates, rolesMassAt, rolesBooks, rolesAnswer, WEB, webNew, webStep, webRead, webBooks, webAfter, webLinks, webPaths, webAnswer, LV_KINDS, LV_MEALS, lvLadder, lvOf, levelsNew, levelsStep, levelsAnswer, levelsGoneDays, TEN, tenNew, tenStep, tenRates, tenGrains, tenBooks, tenAnswer, nestEaten, tenthChain, PYR, pyrLevels, pyrTotals, pyrCrossDay, pyramidAnswer, pyrPassedOn, SETUPS, PREDICT, preset };
})(window.InsightLab);
