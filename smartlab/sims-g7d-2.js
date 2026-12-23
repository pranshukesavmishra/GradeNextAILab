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
  salmon: { name: 'salmon', kg: 10, store: 90 }, otter: { name: 'sea otter', kg: 25, store: 7 }, whale: { name: 'blue whale', kg: 100000, store: 120 }, you: { name: 'you', kg: 45, store: 40 },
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
  const BASE = { setup: 'roles', kind: 'anemone', light: 1, food: false, bacteria: true, stars: false, otters: false, urchins: true, years: 3, cords: 'all', who: 'you', m_you: 2, m_whale: 0, m_otter: 0, m_salmon: 0, sun: true, animal: 'caterpillar', leaf: 100, view: 'chamber', nestDays: 16, place: 'channel', show: 'grams', days: 365 };
  const preset = o => Object.assign({}, BASE, o);
  const NAMES = { seaweed: 'red seaweed', kelp: 'piece of kelp', anemone: 'clump of strawberry anemones', urchin: 'purple urchin', dead: 'heap of chopped dead kelp' }, FOODN = { anemone: 'krill', urchin: 'kelp' };
  const EATER = { you: 'you', whale: 'blue whale', otter: 'sea otter', salmon: 'salmon' };
  const rolesP = p => ({ kind: p.kind, light: p.light, food: p.food, bacteria: p.bacteria }), webP = p => ({ stars: p.stars, otters: p.otters, urchins: p.urchins, kelp: true });
  const levelsP = p => ({ who: p.who, meal: p['m_' + p.who], meals: { you: p.m_you, whale: p.m_whale, otter: p.m_otter, salmon: p.m_salmon }, sun: p.sun }), tenP = p => ({ animal: p.animal, leaf: p.leaf, view: p.view }), pyrP = p => ({ place: p.place, show: p.show, days: p.days });
  const a_ = w => (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w;

  /* ---------------- predictions: the answer is worked out from the settings ---------------- */
  const sayCare = p => (p.light > 0 ? (p.light >= .99 ? 'full light' : f0(p.light * 100) + ' % light') : 'no light') + ', clean sea water' + (p.kind === 'dead' ? (p.bacteria ? ' <b>with</b> bacteria' : ' <b>without</b> bacteria') : p.food ? ', and <b>food every day</b>' : ', and <b>nothing to eat</b>');
  function rolesWhy(p) {
    const r = rolesAnswer(rolesP(p)), k = ROLES.kinds[p.kind], m = rolesMassAt(rolesP(p), 30).toFixed(0);
    if (p.kind === 'dead') return p.bacteria ? 'Bacteria are decomposers. They feed on dead things, and only ' + m + ' g of the 50 g is left. The rest did not vanish: it is in the water now, as carbon dioxide and dissolved matter that seaweed can use again.' : 'Nothing was there to break it down. Dead things do not simply vanish: decomposers take them apart.';
    if (k.role === 'producer') return r === 'up' ? '50 g → ' + m + ' g. It ate nothing. A producer builds its own food from light, water and dissolved carbon dioxide.' : r === 'down' ? '50 g → ' + m + ' g. A producer needs light. With too little light it uses up what it has stored, and shrinks.' : 'It got just enough light to replace what it uses to stay alive.';
    return r === 'down' ? '50 g → ' + m + ' g. ' + (p.kind === 'anemone' ? 'It looks like a flower, but it is an animal: a consumer. ' : '') + 'Light does not feed it. It must eat.' : 'It ate, and only part of what it ate became new body. Consumers get their food from other living things.';
  }
  const gone = p => ['stars', 'otters', 'urchins'].filter(k => !p[k]), gn = { stars: 'sea stars', otters: 'sea otters', urchins: 'urchins' };
  const webAsk = p => { const G1 = gone(p); return (p.stars && p.otters && p.urchins ? 'Nothing is taken out of the bay. ' : 'Today this bay loses its <b>' + G1.map(k => gn[k]).join('</b> and its <b>') + '</b>. ' + (p.stars ? '' : 'A disease is killing the stars, and stars never eat kelp. ')) + 'After ' + p.years + (p.years === 1 ? ' year' : ' years') + ' the kelp forest is…'; };
  function webWhy(p) {
    const r = webAfter(webP(p), p.years), a = webAnswer(webP(p), p.years), n = f0(r.kelp0) + ' → ' + f0(r.kelp) + ' kelp plants. ';
    if (!p.urchins) { const w = [p.otters ? 'otters' : '', p.stars ? 'stars' : ''].filter(Boolean).join(' and '); return n + 'Nobody grazes the kelp down.' + (w ? ' But the ' + w + ' have lost most of their food.' : ''); } if (a === 'gone') return n + 'Nothing was left to eat the urchins. They went from ' + f0(r.urchins0) + ' to ' + f0(r.urchins) + ' and ate the forest. The stars never touched the kelp, yet it needed them.';
    if (!p.stars && p.otters) return n + '' + (webAfter(webP(p), Math.min(6, p.years + 1)).kelp < r.kelp * .95 ? 'The otters hold the part where they dive, but the rest is still falling. Watch for longer.' : 'The otters saved about half of the forest, the part where they dive. A second path can hold a part of a web.'); if (p.stars && !p.otters) return n + 'The stars still ate urchins, and that was enough. A second path held the web together.'; return p.stars && p.otters ? n + 'With both urchin-eaters at work the forest keeps its size.' : n + 'Nothing is left to eat the urchins. They went from ' + f0(r.urchins0) + ' to ' + f0(r.urchins) + ' in this time, and the forest is shrinking fast. Watch for longer.';
  }
  const topOpts = [{ v: 'whale', label: 'Blue whale, 100 tonnes' }, { v: 'otter', label: 'Sea otter, 25 kg' }, { v: 'salmon', label: 'Salmon, 10 kg' }, { v: 'tie', label: 'Two or more share the top' }];
  const mealOf = (p, w) => { const L = lvLadder(w, p['m_' + w]); return L[L.length - 2].name; };
  const mealSay = (p, w) => { const L = lvLadder(w, p['m_' + w]), n = L.length; return L[n - 2].name + (n > 3 ? ' that ate ' + L[n - 3].name : ''); };
  const levelsAns = p => { const q = levelsAnswer(levelsP(p)); return q.id === 'same' ? 'tie' : q.id; };
  const nestRound = p => { const n = nestEaten(p.nestDays), k = Math.pow(10, Math.floor(Math.log10(n))); return Math.round(n / k) * k; };      // one figure, as in 'about 8,000'
  const tenOpts = p => [{ v: 'all', label: 'All 100' }, { v: 'half', label: 'About 50' }, { v: 'seventeen', label: 'Between 5 and 25' }, { v: 'none', label: 'Almost none, or it shrinks' }];
  function tenWhy(p) { const q = tenGrains(tenP(p)), w = p.animal === 'chickadee' ? 'bird' : 'caterpillar'; if (!p.leaf) return 'None. It ate nothing, and it burned some of its own body to stay alive: it shrank.'; const spare = p.animal === 'chickadee' && p.leaf > 100 ? ' It ate only 100 and left the rest.' : ''; return 'Of 100: ' + q.droppings + ' left in droppings, ' + q.warmth + ' left as warmth, ' + q.growth + ' stayed as ' + w + '.' + (q.fromBody > 0 ? ' It also burned some of its own body: it ate too little to stay alive on.' : p.animal === 'chickadee' ? ' A bird burns most of its food to keep warm.' : ' Nothing was destroyed: the trays add up to 100.') + spare; }
  const pyrSay = p => p.show === 'energy' ? 'energy' : 'grams';
  function pyrAsk(p) {
    const n = p.place === 'springs' ? 'Silver Springs, Florida' : 'the English Channel', L = pyrLevels(pyrP(p), 0), an = L.slice(1).reduce((s, l) => s + l.stand, 0), pl = p.place === 'springs' ? 'plants' : 'algae';
    return 'One square metre of ' + n + '. Today its animals weigh <b>' + (an >= 30 ? f0(an) : f0(an)) + ' g</b> and its ' + pl + ' <b>' + f0(L[0].stand) + ' g</b>. ' + (p.show === 'energy' ? 'Now count only the energy ' + (p.place === 'springs' ? 'each one takes in' : 'in what each one grows') + ' over <b>' + p.days + ' days</b>.' : 'Now add everything each one grows in <b>' + p.days + ' days</b>.') + ' Which pile is bigger?';
  }
  function pyrWhy(p) { const T = pyrTotals(pyrP(p), p.days), a = pyramidAnswer(pyrP(p)), u = p.show === 'energy' ? ' food Calories' : ' g', c = pyrCrossDay(p.place), s = 'Producers ' + f0(T.algae) + u + ', animals ' + f0(T.animals) + u + '. '; return p.show !== 'energy' && p.place !== 'springs' ? s + (a === 'animals' ? 'Too few days: the algae have not caught up yet.' : a === 'same' ? 'About now the algae catch up.' : 'The algae are few but grow very fast, and are eaten almost as fast. They passed the animals after about ' + f0(c) + ' days.') : s + 'Each step up gets less, so the pile gets narrower.'; }
  const PREDICT = {
    roles: { ask: S => a_(NAMES[S.p.kind])[0].toUpperCase() + a_(NAMES[S.p.kind]).slice(1) + ', 50 g, goes into the dome. It gets ' + sayCare(S.p) + '. After 30 days its mass has…', options: [{ v: 'up', label: 'Gone up' }, { v: 'same', label: 'Stayed about the same' }, { v: 'down', label: 'Gone down' }], answer: S => rolesAnswer(rolesP(S.p)), done: S => S.v.done, why: S => rolesWhy(S.p) },
    web: { ask: S => webAsk(S.p), options: [{ v: 'thicker', label: 'Thicker' }, { v: 'same', label: 'About the same' }, { v: 'thinner', label: 'Thinner, but standing' }, { v: 'gone', label: 'Almost gone' }], answer: S => webAnswer(webP(S.p), S.p.years), done: S => S.v.done, why: S => webWhy(S.p) },
    levels: { ask: S => 'A blue whale has eaten <b>' + mealOf(S.p, 'whale') + '</b>, a sea otter <b>' + mealOf(S.p, 'otter') + '</b>, a salmon <b>' + mealOf(S.p, 'salmon') + '</b>. Every meal ate something too. Which of the three is the most meals away from sunlight?', options: topOpts, answer: S => levelsAns(S.p), about: S => [S.p.sun, S.p.m_whale, S.p.m_otter, S.p.m_salmon].join(), done: S => S.v.done, why: S => { const q = levelsAnswer(levelsP(S.p)).levels; return 'Whale: level ' + q.whale + '. Otter: level ' + q.otter + '. Salmon: level ' + q.salmon + '. Size does not matter. Your level is one more than the level of what you eat.'; } },
    ten: { ask: S => S.p.view === 'nest' ? 'Two chickadees feed five chicks for ' + (S.p.nestDays === 1 ? 'one day' : S.p.nestDays + ' days') + ', almost only with caterpillars. About how many caterpillars is that in all?' : (S.p.animal === 'chickadee' ? 'A grown chickadee is offered caterpillars worth <b>' : 'A caterpillar is offered leaf worth <b>') + S.p.leaf + ' units</b> of energy in a day. ' + (S.p.leaf ? 'Out of every 100 units it eats, about how many stay as new ' + (S.p.animal === 'chickadee' ? 'bird' : 'caterpillar') + '?' : 'So it eats nothing. How many of its own units of energy are added to its body by tonight?'), options: S => S.p.view === 'nest' ? [{ v: 'a', label: 'About ' + f0(nestRound(S.p) / 100) }, { v: 'b', label: 'About ' + f0(nestRound(S.p) / 10) }, { v: 'c', label: 'About ' + f0(nestRound(S.p)) }] : tenOpts(S.p), answer: S => S.p.view === 'nest' ? 'c' : tenAnswer(tenP(S.p)), done: S => S.v.done, why: S => S.p.view === 'nest' ? 'Each chick is fed again and again all day. By day ' + S.p.nestDays + ' that is about ' + f0(nestEaten(S.p.nestDays)) + ' caterpillars' + (S.p.nestDays === 16 ? ', and 6,000 to 9,000 by one estimate' : '') + '. So little passes on at each step that five small birds need a hill of caterpillars.' : tenWhy(S.p) },
    pyramid: { ask: S => pyrAsk(S.p), options: S => [{ v: 'animals', label: 'The animals' }, { v: 'algae', label: S.p.place === 'springs' ? 'The plants' : 'The algae' }, { v: 'same', label: 'About the same' }], answer: S => pyramidAnswer(pyrP(S.p)), done: S => S.v.done, why: S => pyrWhy(S.p) }
  };

  /* ---------------- the clock ---------------- */
  const HOME = { roles: [.20, 4.2], web: [.16, 5], levels: [.10, 5.4], ten: [.22, 1.6], pyramid: [.15, 4] };
  function sortGrains(p) { const q = tenGrains(tenP(p)), go = [], left = [q.droppings, q.warmth, q.growth], n = left.slice(), c = [0, 0, 0]; for (let i = 0; i < 100; i++) { let b = 0, bv = -1; for (let k = 0; k < 3; k++) { const w = n[k] ? left[k] / n[k] : 0; if (left[k] > 0 && w > bv + 1e-9) { bv = w; b = k; } } go.push({ tray: b, slot: c[b]++ }); left[b]--; } return { q, go }; }
  function setup(S) {
    const p = S.p, H = HOME[p.setup]; S.ta = 0; S.ts = 0; S.carry = null; S.pull = null;
    if (p.setup !== 'roles' || !S.log) S.log = S.log || {};
    const cf = p.setup + (p.setup === 'ten' ? p.view : ''); if (!S.cam || S.camFor !== cf) { S.cam = Camera({ theta: -Math.PI / 2, phi: H[0], dist: H[1], target: [0, 0, .5], fov: .50 }); S.cam.minDist = H[1] * .15; S.cam.maxDist = H[1] * 3; S.camFor = cf; }
    if (!S.cords || S.cordsFor !== p.cords) { S.cords = {}; S.cordsFor = p.cords; if (p.cords === 'all') webLinks({}).forEach(l => { S.cords[l.join('>')] = 1; }); }
    if (p.setup === 'roles') S.R = rolesNew(rolesP(p)); if (p.setup === 'web') { S.W = webNew(webP(p)); S.rows = [webRead(S.W, webP(p))]; } if (p.setup === 'levels') { S.L = levelsNew(levelsP(p)); S.LA = EAT.map(w => levelsNew(lvP(p, w))); } if (p.setup === 'ten') { S.X = tenNew(tenP(p)); S.sorted = sortGrains(p); } if (p.setup === 'pyramid') S.Y = pyramidNew(pyrP(p));
    S.v = view(S);
  }
  const lvP = (p, w) => Object.assign(levelsP(p), { who: w, meal: p['m_' + w] }), LV_T = 1.9, lvLong = p => Math.max(...['you', 'whale', 'otter', 'salmon'].map(w => lvLadder(w, p['m_' + w]).length)), lvEnd = p => LV_T * lvLong(p) + 2.2;
  function step(S, dt) {
    const p = S.p; S.ta += dt;
    if (p.setup === 'roles') { rolesStep(S.R, rolesP(p), dt * 2.5); S.ts = S.R.t; if (S.ts >= 30) { const m = S.R.m; S.log[p.kind] = '50 g → ' + f0(m) + ' g last time'; } }
    if (p.setup === 'web') { const w = Math.min(p.years - S.W.t, dt * .215); if (w > 0) { webStep(S.W, webP(p), w); if (S.W.t - S.rows[S.rows.length - 1].t > .04 || S.W.t >= p.years) S.rows.push(webRead(S.W, webP(p))); } S.ts = S.W.t; }
    if (p.setup === 'levels') { S.ts = Math.min(lvEnd(p), S.ts + dt); const last = Math.max(...EAT.map(w => { const q = levelsGoneDays(lvP(p, w)); return q[q.length - 1]; })); if (S.ts >= lvEnd(p) || !p.sun) { const d = p.sun ? dt * 30 : Math.min(dt * 30, Math.max(0, last - S.L.t)); if (d > 0) { levelsStep(S.L, levelsP(p), d); S.LA.forEach((q, i) => levelsStep(q, lvP(p, EAT[i]), d)); } } }
    if (p.setup === 'ten') { if (p.view === 'nest') { tenStep(S.X, tenP(p), Math.min(dt * 1.1, Math.max(0, p.nestDays - S.X.nestDay))); S.ts = S.X.nestDay; } else { S.ts = Math.min(1, S.ts + dt / 15); tenStep(S.X, tenP(p), Math.max(0, S.ts - S.X.t)); } }
    if (p.setup === 'pyramid') { pyramidStep(S.Y, pyrP(p), dt * Math.max(4, p.days / 15)); S.ts = S.Y.t; }
    S.v = view(S);
  }
  function view(S) {
    const p = S.p;
    if (p.setup === 'roles') {
      const m = S.R.m, day = S.R.t, done = day >= 30, k = ROLES.kinds[p.kind], n = NAMES[p.kind], v = { mass: m, day, done, name: n, eats: k.eats > 0, foodName: FOODN[p.kind] || '' }, g = m - 50, word = p.kind === 'dead' ? 'decomposers' : k.role;
      v.head = day < .01 ? 'A ' + n.replace(/^clump/, 'clump') + ', 50 g. A clear dome covers it on the sea floor' : done ? 'After 30 days: 50 g → ' + m.toFixed(0) + ' g. ' + (p.kind === 'dead' ? (p.bacteria ? 'Decomposers have been at work' : 'Without decomposers it has hardly changed') : g > 2.5 ? (k.role === 'producer' ? 'It made its own food from light: a producer' : 'It ate and grew: a consumer') : g < -2.5 ? (k.role === 'producer' ? 'Without enough light a producer shrinks' : 'Light does not feed it: a consumer must eat') : 'It held its mass') : 'Day ' + f0(day) + ': ' + m.toFixed(1) + ' g' + (Math.abs(g) < .3 ? '' : g > 0 ? ', and gaining' : ', and losing'); void word;
      v.sub = 'floor of a kelp forest, Monterey Bay, California · mass as it would be in air · small rates are estimates'; return v;
    }
    if (p.setup === 'web') {
      const r = webRead(S.W, webP(p)), t = S.W.t, done = t >= p.years - 1e-9, v = Object.assign({}, r, { done, day: t, out: r.outShare, alive: { kelp: r.kelp > .5, urchins: p.urchins && r.urchins > .5, stars: p.stars, otters: p.otters, snails: r.kelp > .12 * r.kelp0, crabs: r.kelp > .12 * r.kelp0 }, going: { stars: !p.stars && r.stars >= .5, otters: !p.otters && r.otters >= .5 }, graze: clamp(r.kelp / r.kelp0, 0, 1), count: { kelp: f0(r.kelp) + ' plants', urchins: f0(r.urchins) + ' counted', stars: p.stars ? f0(r.stars) + ' in view' : '', otters: p.otters ? f0(r.otters) + ' in view' : '' } });
      const c = r.kelp / r.kelp0; v.head = t < .01 ? 'A forest of ' + f0(r.kelp) + ' kelp plants. ' + f0(r.urchins) + ' urchins sit in cracks of the rock' : (done ? 'After ' + p.years + (p.years === 1 ? ' year: ' : ' years: ') : 'Year ' + t.toFixed(1) + ': ') + f0(r.kelp) + ' kelp plants, ' + f0(r.urchins) + ' urchins' + (c < .1 ? '. The forest is gone' : c < .93 && r.outShare > .3 ? '. Urchins are out of their cracks, eating' : done && c > 1.07 ? '. The forest is thicker' : '');
      v.sub = 'one otter drawn stands for 90 · kelp and urchins on 20 square metres of reef · a model bay in Monterey, not a map'; return v;
    }
    if (p.setup === 'levels') {
      const t = S.ts, W = ['you', 'whale', 'otter', 'salmon'], n = W.map(w => lvLadder(w, p['m_' + w]).length), prog = clamp(t / LV_T, 0, 5), long = lvLong(p), settle = clamp((t - LV_T * long) / 1.6, 0, 1), done = t >= lvEnd(p), gd = levelsGoneDays(levelsP(p));
      const v = { t, levels: n, shown: n.map(m => Math.min(m, prog + .3)), settle: settle * settle * (3 - 2 * settle), lamp: clamp(prog / long, 0, 1) * (long - 1) / 4, done, sun: p.sun, left: S.L.left, leftAll: S.LA.map(q => q.left), dark: p.sun ? 0 : S.L.t, gone: gd }; const hi = Math.max(...n), who = W.filter((w, i) => n[i] === hi).map(w => EATER[w]);
      if (!p.sun) { const L = lvLadder(p.who, p['m_' + p.who]), e = S.L.left.filter(x => x <= 0).length; v.head = e === 0 ? 'The Sun is gone. ' + L[0].name[0].toUpperCase() + L[0].name.slice(1) + ' can make no more food' : e >= L.length ? 'Day ' + f0(S.L.t) + ' of dark: the whole ladder under “' + EATER[p.who] + '” is empty' : 'Day ' + f0(S.L.t) + ' of dark: ' + e + (e === 1 ? ' step is' : ' steps are') + ' empty, from the bottom up'; }
      else v.head = t < .05 ? 'Four eaters on a pier. What did each one’s food eat?' : done ? 'Each ladder stands on sunlight. Highest: ' + who.join(' and ') + ', level ' + hi : settle > 0 ? 'Now stand every ladder on level 1, where the sunlight goes in' : 'Going down: what did it eat, and what did that eat?';
      v.sub = 'one meal shown for each; real animals eat a mixture · every kind drawn at its own scale'; return v;
    }
    if (p.setup === 'ten') {
      if (p.view === 'nest') { const d = S.X.nestDay, c = nestEaten(d); return { day: d, cats: c, done: d >= p.nestDays - 1e-6, head: d < .02 ? 'Five chicks have hatched. The caterpillar tray is empty' : 'Day ' + f0(d) + ': the chicks have eaten ' + f0(c) + ' caterpillars', sub: 'one caterpillar drawn for each one eaten · 390 to 570 a day is an estimate for one brood · chicks and nest drawn large' }; }
      const { q, go } = S.sorted, sort = S.ts, count = [0, 0, 0]; if (p.leaf > 0) go.forEach((b, i) => { if (clamp((sort - i / 100 * .86) / .14, 0, 1) >= 1) count[b.tray]++; }); const done = S.ts >= 1, w = p.animal === 'chickadee' ? 'chickadee' : 'caterpillar', v = { grains: q, go, sort, count, eaten: tenRates(tenP(p)).eaten, body: S.X.body, fromBody: q.fromBody || (p.leaf ? 0 : 20), done, unit: q.unit };
      v.head = !p.leaf ? (done ? 'It ate nothing and burned ' + f0(100 - S.X.body) + ' units of its own body to stay alive' : 'No food today. The ' + w + ' must still stay alive') : S.ts < .005 ? 'The food holds 100 grains of energy. Where will they go?' : done ? 'Of 100: ' + q.droppings + ' in droppings, ' + q.warmth + ' as warmth, ' + q.growth + ' became ' + w + (q.fromBody ? '. It lost some of its own body' : '') : 'So far: droppings ' + count[0] + ', warmth ' + count[1] + ', new body ' + count[2];
      v.ownUnits = p.leaf ? Math.round(q.fromBody * q.unit) : 100 - S.X.body; v.sub = p.leaf ? '100 grains stand for all the energy in one day’s food (' + f0(v.eaten) + ' units) · one grain is ' + q.unit.toFixed(2).replace(/\.?0+$/, '') + (q.unit === 1 ? ' unit' : ' units') + (q.fromBody ? ' · one red grain is 1 unit of its own body' : '') : 'it ate nothing · one red grain is 1 unit of its own body'; return v;
    }
    const t = S.Y.t, P1 = pyrP(p), L = pyrLevels(P1, t), en = p.show === 'energy', U = unitOf_(p), T = pyrTotals(P1, t), done = t >= p.days - 1e-6, v = { t, done, totals: T, unit: U, slabs: L.map(l => { const q = en ? l.energy : l.grams; return { id: l.id, name: l.name, level: l.level, amount: q, n: q / U, said: (q >= 20 ? f0(q) : q.toFixed(1)) + (en ? ' Cal' : ' g') }; }) };
    const d = T.algae - T.animals, pr = p.place === 'springs' ? 'plants' : 'algae'; v.head = (t < .5 ? 'Today' : (t >= 364.5 ? 'After a year' : 'After ' + f0(t) + ' days')) + ': ' + (en && t < .5 ? 'no energy counted yet' : pr + ' ' + f0(T.algae) + (en ? '' : ' g') + ', all the animals ' + f0(T.animals) + (en ? ' Calories' : ' g') + (en ? '' : Math.abs(d) <= .05 * Math.max(T.algae, T.animals) ? '. The two are about level' : d < 0 ? '. The bottom weighs less than what stands on it' : '. The bottom weighs the most'));
    v.sub = 'one cube is ' + U + (en ? ' food Calories' : U === 1 ? ' gram' : ' grams') + ' · small life drawn large, depth squashed · one square metre of ' + (p.place === 'springs' ? 'Silver Springs, Florida' : 'the English Channel') + ' · ' + (en ? 'energy taken in or grown since you started the clock' : 'what is there today, plus all that has grown since'); return v;
  }
  const unitOf_ = p => p.show === 'energy' ? (p.place === 'springs' ? 100 : 5) : p.place === 'springs' ? 20 : 1;

  function onDrag(S, e) {
    const p = S.p, set = (k, v) => { if (p[k] !== v) { p[k] = v; setup(S); } }, id = e.id;
    if (id.slice(0, 2) === 'k_') { const k = id.slice(2), D = DOME; if (e.phase === 'end') { const c = G3().at(S, [D.x, D.y, D.z + .15]), moved = S.carry && S.carry.far; S.carry = null; if (Math.hypot(e.x - c.x, e.y - c.y) < c.s * .5 || !moved) { if (!A().choose('kind', k, WHO.findIndex(w => w.k === k))) set('kind', k); } } else { const i = WHO.findIndex(w => w.k === k), a = under(S, e.x, e.y, [D.sx(i), D.sy, D.sz + .07]); if (e.phase === 'start') S.pull0 = [e.x, e.y]; S.carry = { k, at: [a[0], a[1], a[2] - .07], far: Math.hypot(e.x - S.pull0[0], e.y - S.pull0[1]) > 12 || (S.carry && S.carry.far) }; } return; }
    if (id.slice(0, 2) === 'w_') {
      const k = id.slice(2); if (e.phase === 'end') {
        const far = S.pull && S.pull.far, up = S.pull && S.pull.at[2] > BAY.top + .16; S.pull = null; if (LIFT.includes(k) && !p[k]) { set(k, true); return; } if (!far) return; if (up && LIFT.includes(k)) { set(k, false); return; }
        let best = null, bd = 60; Object.keys(NODES).forEach(n => { if (n === k) return; const q = G3().at(S, NODES[n].at), d = Math.hypot(q.x - e.x, q.y - e.y); if (d < bd) { bd = d; best = n; } }); if (!best) return; const ok = webLinks({}).some(l => l[0] === k && l[1] === best); if (ok) { const c = k + '>' + best; if (S.cords[c]) delete S.cords[c]; else S.cords[c] = 1; S.note = null; } else S.note = { t: S.ta, a: k, b: best, back: webLinks({}).some(l => l[0] === best && l[1] === k) }; return;
      }
      if (e.phase === 'start') { S.pull0 = [e.x, e.y]; S.note = null; } S.pull = { from: NODES[k].at, at: under(S, e.x, e.y, NODES[k].at), far: Math.hypot(e.x - S.pull0[0], e.y - S.pull0[1]) > 14 }; return;
    }
    if (e.phase !== 'move') return;
    if (id === 'light') { const D = DOME, u = along(S, [D.x, D.y, D.lamp(0)], [D.x, D.y, D.lamp(1)], e); set('light', Math.round(u * 20) / 20); }
    if (id === 'lamp') { if (!S.ta) return; const u = along(S, [LAD.rail, -.10, LAD.top + .06], [LAD.rail, -.10, LAD.top + .06 - LAD.dz * 4], e), n = lvLong(p); S.ts = Math.min(lvEnd(p), u * 4 / (n - 1) * LV_T * n); S.v = view(S); }
    if (id === 'leaf') { if (S.v0 == null || S.v0t !== S.dragN) { S.v0 = p.leaf; } set('leaf', clamp(p.leaf + Math.round(-e.dy / 3) * 5, 0, 200)); }
    if (id === 'day') { if (!S.ta) return; const d = along(S, [NEST.x0, NEST.y, NEST.z], [NEST.x1, NEST.y, NEST.z], e) * 16; S.X.nestDay = Math.min(d, p.nestDays); S.X.caterpillars = nestEaten(S.X.nestDay); S.v = view(S); }
    if (id === 'clock') { const d = Math.round(along(S, [PV.x0, PV.ry, PV.rz], [PV.x1, PV.ry, PV.rz], e) * 73) * 5; if (!S.ta) return; S.Y.t = Math.min(d, p.days); S.ts = S.Y.t; S.v = view(S); }
  }
  function onPointer(S, x, y, down, type) { if (type === 'pointerdown' && kit()) kit().chipHit(S, x, y); }
  function drawStage(S, g) { if (!S.v) S.v = view(S); DRAW[S.p.setup](S, g); }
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

  /* ---------------- 1 · the test dome ---------------- */
  const WHO = [{ k: 'seaweed', name: 'red seaweed' }, { k: 'kelp', name: 'piece of kelp' }, { k: 'anemone', name: 'strawberry anemones' }, { k: 'urchin', name: 'purple urchin' }, { k: 'dead', name: 'chopped dead kelp' }];
  const SHORT_ = { seaweed: 'seaweed', kelp: 'kelp', anemone: 'anemones', urchin: 'urchin', dead: 'dead kelp' };      // on a phone
  const DOME = { x: 0, y: .10, z: .10, r: .34, sx: i => -1.12 + i * .56, sy: -.72, sz: .085, lamp: v => .78 + .42 * (1 - v) };
  function thing(K, a, k, o) { const g = K.group(o); if (k === 'seaweed') body(K, a.redweed(K), { in: g }).scale.setScalar(.36); if (k === 'kelp') [0, 1, 2].forEach(i => { const b = body(K, a.blade(K), { in: g, at: [-.16 + i * .03, -.05 + i * .05, .05 + i * .035], rot: [0, -.18 - i * .10, i * .16 - .1] }); b.scale.setScalar(.36); }); if (k === 'anemone') body(K, a.berries(K, 26), { in: g }).scale.setScalar(.34); if (k === 'urchin') body(K, a.urchin(K), { in: g }).scale.setScalar(.27); return g; }
  function drawRoles(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, D = DOME;
    const sc = G.scene(S, 'roles', K => {
      const T = K.T, sea = a.undersea(K, { top: 1.62, near: 3.4, far: 9.5, shafts: 7 }), Z0 = reefZ(a), Z = (x, y) => { const f = Math.exp(-Math.pow(Math.hypot((x - D.x) / .55, (y - D.y) / .42), 4)), b = a.smooth(-.95, -.80, y) * a.smooth(-.50, -.62, y); return Z0(x, y) * (1 - f) * (1 - b) + .045 * f + .045 * b; }; reef(K, a, 5, 3.4, Z, { at: [0, .35, 0] });
      const r = a.rng(4), pl = []; [[-1.75, .9], [-1.2, 1.25], [-.62, 1.45], [.1, 1.55], [.75, 1.4], [1.3, 1.2], [1.8, .85], [-1.95, .3], [2.0, .25]].forEach(([x, y], i) => pl.push([x, y, Z(x, y), 1.75 + .3 * r(), i])); const kp = a.kelp(K, pl, 1.60, { leaf: .22, blades: 34 });
      const fish = a.shoal(K, a.fish(K, 'garibaldi'), 3), rf = a.shoal(K, a.fish(K, 'rockfish'), 4), ur = a.many(K, 16, a.urchin(K)); for (let i = 0; i < 16; i++) { const x = (r() - .5) * 4.2, y = .55 + r() * .9; ur.at(i, x, y, Z(x, y) - .004, .06 + .03 * r()); } ur.done();
      /* the balance on the sea floor, the dome, the lamp on its arm */
      K.cyl(D.r + .07, .05, 'plastic', { at: [D.x, D.y, .035], m: { color: '#D8DEE0', roughness: .4 } }); K.cyl(D.r + .02, .012, 'steel', { at: [D.x, D.y, .084] }); const gl = K.lathe([...Array(19)].map((_, i) => { const q = i / 18 * Math.PI / 2; return [Math.cos(q) * D.r, .16 + Math.sin(q) * D.r * .92]; }).reduce((l, q) => l.concat([q]), [[D.r, 0]]), 'glass', { at: [D.x, D.y, D.z], order: 8, m: { opacity: .10, color: '#E4F6FA', userData: { rim: .75 } } }); void gl; K.lathe([[D.r, 0], [D.r + .012, 0], [D.r + .012, .02], [D.r, .02]], 'brass', { at: [D.x, D.y, D.z - .002] });
      const m = K.meter('GRAMS NOW', { at: [D.x - .24, D.y - .50, .055], w: .27, h: .155 }), dm = K.meter('DAY OF 30', { at: [D.x + .24, D.y - .50, .055], w: .27, h: .155 });
      const arm = K.rod([D.x + .62, D.y + .10, .05], [D.x + .62, D.y + .10, 1.36], .016, 'steel'); void arm; const lamp = K.group({ at: [D.x, D.y, 1] }); K.rod([.62, .10, .02], [.10, .02, .02], .012, 'steel', { in: lamp }); K.lathe([[.03, .06], [.06, .05], [.17, -.03], [.165, -.035], [.05, .03], [0, .03]], 'plastic', { in: lamp, m: { color: '#22303A', side: T.DoubleSide } }); const bulb = K.sphere(.05, 'glow', { in: lamp, at: [0, 0, .0], m: { color: '#FFF7DC' } }), li = K.lamp('#FFF3CF', 0, { at: [0, 0, -.05], in: lamp }), cone = K.lathe([[.16, -.04], [D.r * 1.05, -.62]], new T.MeshBasicMaterial({ color: '#FFF4C8', transparent: true, opacity: .12, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false }), { in: lamp, cast: false, order: 7 });
      /* a black curtain keeps the daylight out: only the lamp lights the dome. The front is open so that we can see in */
      const cur = K.mesh(new T.CylinderGeometry(D.r + .02, D.r + .10, 1, 40, 1, true, Math.PI * .5 - .30, Math.PI + .60).rotateX(Math.PI / 2), 'matt', { at: [D.x, D.y, .6], m: { color: '#10151A', side: T.DoubleSide, roughness: 1 } });
      const ghost = {}, inside = {}, shelf = {}; WHO.forEach((w, i) => { if (w.k !== 'dead') { inside[w.k] = thing(K, a, w.k, { at: [D.x, D.y, D.z] }); ghost[w.k] = thing(K, a, w.k, { at: [D.x, D.y, D.z] }); ghost[w.k].traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = .34; o.material.vertexColors = false; o.material.color.set('#DCEBF2'); o.material.emissive && o.material.emissive.set('#5C7078'); o.material.depthWrite = false; o.castShadow = false; } }); shelf[w.k] = thing(K, a, w.k, { at: [D.sx(i), D.sy, D.sz] }); shelf[w.k].scale.setScalar(.62); } K.cyl(.15, .022, 'ceramic', { at: [D.sx(i), D.sy, D.sz - .020], m: { color: '#EDEBE2' } }); });
      const nb = 160, bits = a.many(K, nb, a.blade(K), { two: 1, mat: 'gloss' }), sb = a.many(K, 22, a.blade(K), { two: 1, mat: 'gloss' }), bp = [...Array(nb)].map(() => { const q = r() * TAU, d = Math.sqrt(r()) * .24; return [Math.cos(q) * d, Math.sin(q) * d, r() * TAU, r(), r()]; }), Q = new T.Quaternion(), E = new T.Euler(); for (let i = 0; i < 22; i++) { E.set(r() - .5, r() - .5, r() * TAU); Q.setFromEuler(E); const d = .09 * Math.sqrt(r()), q = r() * TAU; sb.at(i, D.sx(4) + Math.cos(q) * d, D.sy + Math.sin(q) * d, D.sz + .012 + .02 * r(), [.05, .09, .05], Q); } sb.done();
      const meal2 = a.many(K, 6, a.blade(K), { two: 1, mat: 'gloss' }), shrimp = a.shoal(K, a.krill(K), 14), sp = [...Array(14)].map(() => [r() * TAU, .10 + .16 * r(), .10 + .26 * r(), r()]);
      /* the magnifier on what covers dead kelp */
      const lens = K.group({ at: [D.x + .98, D.y - .12, .52], rot: [-.12, 0, -.16] }); K.lathe([[.21, 0], [.24, 0], [.245, .02], [.238, .04], [.215, .04], [.21, .03]], 'brass', { in: lens, rot: [Math.PI / 2, 0, 0] }); const lz = K.screen(.43, .43, { in: lens, at: [0, -.012, 0], rot: [Math.PI / 2, 0, 0], px: 512, clear: true }); const post2 = K.rod([D.x + .98, D.y - .10, .04], [D.x + .98, D.y - .10, .29], .014, 'brass');
      const paintLens = (n, alive) => lz.paint(n + '|' + alive, (c, w) => { const R = w / 2, q = a.rng(6); c.beginPath(); c.arc(R, R, R - 1, 0, TAU); c.clip(); c.fillStyle = '#7A6428'; c.fillRect(0, 0, w, w); for (let i = 0; i < 40; i++) { c.strokeStyle = 'rgba(50,38,12,.45)'; c.lineWidth = 5; const y = i * 14; c.beginPath(); for (let x = 0; x <= w; x += 22) c.lineTo(x, y + 6 * Math.sin(x * .03 + i) + (x / 22 % 2) * 4); c.stroke(); } for (let i = 0; i < n; i++) { const x = q() * w, y = q() * w, t = q() * 3.14; c.save(); c.translate(x, y); c.rotate(t); c.fillStyle = ['#E8F4D8', '#CFE6F2', '#F6E9C8'][i % 3]; c.strokeStyle = 'rgba(20,30,10,.6)'; c.lineWidth = 1.5; c.beginPath(); if (i % 4) c.roundRect(-15, -5, 30, 10, 5); else c.arc(0, 0, 7, 0, TAU); c.fill(); c.stroke(); c.restore(); } });
      return s => {
        const q = s.v, t = s.ta || 0, k = s.p.kind, sz = Math.pow(clamp(q.mass / 50, .02, 3), 1 / 3); sea.step(t, s.cam.dist); kp.tick(t); for (let i = 0; i < 3; i++) { const w = t * .16 + i * 2.1; fish.put(i, 1.5 * Math.cos(w), .75 + .35 * Math.sin(w), .62 + .16 * i, Math.atan2(.35 * Math.cos(w), -1.5 * Math.sin(w)), .17); } fish.done(); fish.tick(t); for (let i = 0; i < 4; i++) rf.put(i, -1.5 + i * .95, .95 + .05 * Math.sin(t * .3 + i), .32 + .05 * Math.sin(t * .4 + i * 2), i % 2 ? .3 : 2.9, .16); rf.done(); rf.tick(t);
        WHO.forEach(w => { if (w.k === 'dead') return; inside[w.k].visible = k === w.k; { const b0 = w.k === 'anemone' ? 1.30 : 1.12, mr = clamp(q.mass / 50, .02, 3), up = w.k === 'kelp' ? sz : Math.pow(mr, .8), wide = w.k === 'kelp' ? sz : Math.pow(mr, .1); inside[w.k].scale.set(b0 * wide, b0 * wide, b0 * up); ghost[w.k].visible = k === w.k && Math.abs(q.mass - 50) > 1.2; ghost[w.k].scale.setScalar(b0 * 1.005); } shelf[w.k].visible = k !== w.k && !(s.carry && s.carry.k === w.k); }); sb.visible = k !== 'dead';
        const nn = k === 'dead' ? Math.round(nb * clamp(q.mass / 50, 0, 1)) : 0; for (let i = 0; i < nn; i++) { E.set(bp[i][3] - .5, bp[i][4] - .5, bp[i][2]); Q.setFromEuler(E); bits.at(i, D.x + bp[i][0], D.y + bp[i][1], D.z + .012 + .10 * bp[i][3] * (1 - Math.hypot(bp[i][0], bp[i][1]) / .26), [.075, .13, .075], Q); } bits.done(nn);
        const f = s.p.food ? 14 : 0; for (let i = 0; i < f; i++) { const h = sp[i], w = t * (.5 + h[3] * .5) + h[0]; if (!q.eats || k === 'urchin') { shrimp.put(i, D.x + Math.cos(h[0]) * (.18 + .10 * h[3]), D.y + Math.sin(h[0]) * (.18 + .10 * h[3]), D.z + .016, h[0] * 3, k === 'urchin' ? 0 : .055); continue; } const c = i < 5 ? ((t * .16 + i / 5) % 1) : 0, hold = clamp((c - .45) * 6, 0, 1), px = Math.cos(i * 1.26) * .10, py = Math.sin(i * 1.26) * .07 - .05, L3 = (u, v2) => u + (v2 - u) * hold; shrimp.put(i, D.x + L3(Math.cos(w) * h[1], px), D.y + L3(Math.sin(w) * h[1], py), D.z + L3(h[2] + .03 * Math.sin(t + i), .15), w + Math.PI / 2, .060 * (1 - clamp((c - .80) * 6, 0, 1))); } for (let i = 0; i < 6; i++) { E.set(.1, .1 * (i % 3), i * 1.05 + .5); Q.setFromEuler(E); meal2.at(i, D.x + Math.cos(i * 1.05) * .19, D.y + Math.sin(i * 1.05) * .17, D.z + .014, s.p.food && k === 'urchin' ? .12 : 0, Q); } meal2.done(); shrimp.done(f); shrimp.tick(t);
        const L = s.p.light; lamp.position.z = D.lamp(L); li.intensity = .9 * L; bulb.material.color.set('#3A3A34').lerp(new T.Color('#FFF7DC'), Math.sqrt(L)); cone.material.opacity = .07 * L; cone.scale.z = 1; { const h = Math.max(.1, D.lamp(L) - D.z + .02); cur.scale.z = h; cur.position.z = D.z + h / 2; cur.visible = k !== 'dead'; }
        const showLens = k === 'dead'; lens.visible = post2.visible = showLens; if (showLens) paintLens(s.p.bacteria ? Math.round(8 + 130 * clamp(q.day / 12, 0, 1) * clamp(q.mass / 14, .25, 1)) : 0, s.p.bacteria);
        if (s.carry) { shelf[s.carry.k] && (shelf[s.carry.k].visible = true, shelf[s.carry.k].position.set(s.carry.at[0], s.carry.at[1], s.carry.at[2])); } else WHO.forEach((w, i) => { if (shelf[w.k]) shelf[w.k].position.set(D.sx(i), D.sy, D.sz); });
        m.show(q.mass >= 99.5 ? fmt(q.mass) : q.mass.toFixed(1), 'g', q.mass > 51 ? '#7CF0B0' : q.mass < 49 ? '#FFB27A' : '#BFE0F2'); dm.show(fmt(q.day), '', '#BFE0F2');
      };
    }, { radius: 1.9, focus: [0, .2, .3], light: [-.25, -.45, 1.3], key: 2.6, env: .5, frame: [[-1.20, -.94, -.06], [1.20, .4, 1.16]], frameN: [[-1.28, -.90, g.w > 480 ? -.22 : -.10], [1.28, .5, 1.24]], view: { theta: -Math.PI / 2, phi: .20 } });
    G.draw(g, S, sc, { bg: '#2C8FA3' });
    const N = nar(g), L = []; WHO.forEach((w, i) => { if (w.k === p.kind) return; G.handle(g, S, [D.sx(i), D.sy, D.sz + .07], 'k_' + w.k, { r: N ? 11 : 14 }); L.push({ at: [D.sx(i), D.sy - .1, D.sz], text: N ? SHORT_[w.k] : w.name, sub: !N && S.log && S.log[w.k] ? S.log[w.k] : '', side: 'b' }); });
    G.handle(g, S, [D.x, D.y, D.lamp(p.light)], 'light', { r: N ? 11 : 14 }); L.push({ at: [D.x, D.y, D.lamp(p.light)], text: p.light > 0 ? 'lamp at ' + fmt(p.light * 100) + ' %' : 'lamp off', side: 'l', r: 8 }); if (!N && p.kind !== 'dead') L.push({ at: [D.x - .36, D.y + .05, .50], text: 'black curtain', sub: 'keeps the daylight out', side: 'l' });
    L.push({ at: [D.x + .20, D.y - .2, D.z + .22], text: N ? SHORT_[p.kind] : v.name, sub: p.food && v.eats ? 'eating ' + v.foodName : p.kind === 'dead' ? (p.bacteria ? 'bacteria at work' : 'no bacteria') : p.food ? 'the krill lies untouched' : Math.abs(v.mass - 50) > 1.2 ? 'pale outline: day 0' : 'no food given', side: p.kind === 'dead' ? 'l' : 'r', key: 1 }); if (p.kind === 'dead') L.push({ at: [D.x + .98, D.y - .15, .74], text: p.bacteria ? 'bacteria on the kelp' : 'no bacteria', sub: N ? '' : 'magnified 5,000 times', side: 'r' });
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }

  /* ---------------- 2 · the web ---------------- */
  const BAY = { star: [.62, -.62], urchin: [-.30, -.72], kelp: [-1.18, -.30], otter: [-.72, -.12], snail: [1.18, -.66], crab: [.18, -.42], top: 1.36 };
  const NODES = { kelp: { at: [-1.18, -.30, .42], name: 'giant kelp' }, urchins: { at: [-.30, -.74, .17], name: 'purple urchin' }, stars: { at: [.62, -.64, .17], name: 'sunflower star' }, otters: { at: [-.40, -.10, 1.38], name: 'sea otter' }, snails: { at: [1.20, -.68, .15], name: 'turban snail' }, crabs: { at: [.98, -.10, .52], name: 'kelp crab' } };
  const LIFT = ['stars', 'otters', 'urchins'];
  const arc3 = (a, b, u, bow) => { const h = .16 + .10 * Math.hypot(a[0] - b[0], a[2] - b[2]), q = Math.sin(u * Math.PI); return [a[0] + (b[0] - a[0]) * u + (bow || 0) * q, a[1] + (b[1] - a[1]) * u - .10 * q, a[2] + (b[2] - a[2]) * u + h * q]; };      // bow: bends a cord sideways, clear of another animal
  function drawWeb(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p;
    const sc = G.scene(S, 'web', K => {
      const T = K.T, B = BAY, sea = a.undersea(K, { top: B.top + .02, near: 3.8, far: 10.5, shafts: 8 }), Z1 = reefZ(a), r = a.rng(3);
      /* long cracks in the rock, one every 32 cm, where urchins sit and wait for falling blades */
      const crack = (x, k) => -.76 + k * .32 + .05 * Math.sin(x * 2.3 + k * 1.7), nearK = (x, y) => clamp(Math.round((y - .05 * Math.sin(x * 2.3) + .76) / .32), 0, 5), Z = (x, y) => { const d = Math.abs(y - crack(x, nearK(x, y))); return Z1(x, y) - .085 * (1 - a.smooth(.018, .060, d)); };
      a.land(K, 5, 3.4, Z, (x, y, z, s) => { const m = a.fbm(x * 22, y * 22, 3), n = a.fbm(x * 4, y * 4, 3), d = a.smooth(.012, .062, Math.abs(y - crack(x, nearK(x, y)))); return a.mixc(a.mixc(a.hex('#6A766C'), a.hex('#AAA48A'), n), a.hex('#A86A7C'), a.smooth(.55, .7, a.fbm(x * 9 + 2, y * 9, 3)) * .7).map(v => v * (.7 + .6 * m) * (.22 + .78 * d)); }, { nx: 300, at: [0, .25, 0] });
      /* 60 places for kelp: the otters' half on the left, the rest on the right */
      const spots = { near: [], far: [] }; for (let i = 0; i < 30; i++) { ['near', 'far'].forEach((k, s) => { const x = (s ? .12 : -1.95) + (i % 6) * .34 + (r() - .5) * .22, y = -.22 + Math.floor(i / 6) * .30 + (r() - .5) * .18; spots[k].push([x, y]); }); }
      const mix = L => L.map((q, i) => [q, (i * 17) % 30]).sort((m, n) => m[1] - n[1]).map(q => q[0]), near = mix(spots.near), far = mix(spots.far), all = near.concat(far).map(([x, y], i) => [x, y, Z(x, y), 1.62 + .25 * r(), i]), kp = a.kelp(K, all, B.top - .02, { leaf: .21, blades: 22, stipes: 2 });
      const uN = a.scatter(200, 2.0, 1.75, () => true, 5, [-1.02, .05]), uF = a.scatter(200, 2.0, 1.75, () => true, 6, [1.02, .05]), ur = a.many(K, 400, a.urchin(K)), us = [...Array(400)].map(() => .050 + .026 * r());
      const sun = a.many(K, 5, a.sunstar(K)), sPos = [[.62, -.62], [-1.0, -.55], [1.55, .1], [-.2, .35], [.95, .75]], ot = a.many(K, 5, a.otter(K)), od = a.shoal(K, a.otter(K, { dive: 1 }), 1, { mat: 'matt', m: { roughness: .8 } }), sn = a.many(K, 9, a.snail(K)), cr = a.many(K, 4, a.crab(K)), fish = a.shoal(K, a.fish(K, 'sheephead'), 4), sar = a.shoal(K, a.fish(K, 'sardine'), 70), sr = [...Array(70)].map(() => [r(), r(), r()]);
      const sq = [...Array(9)].map((_, i) => { const x = i ? (r() - .5) * 3.6 : 1.20, y = i ? -.7 + r() * 1.2 : -.68; return [x, y, new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), r() * TAU)]; });
      const hero = body(K, a.urchin(K), { at: [NODES.urchins.at[0], NODES.urchins.at[1], Z(NODES.urchins.at[0], NODES.urchins.at[1])] }); hero.scale.setScalar(.21);
      const cord = {}, links = webLinks({}); links.forEach(l => { const k = l.join('>'), A1 = NODES[l[0]].at, B1 = NODES[l[1]].at, bow = k === 'snails>otters' ? .34 : 0, pts = [...Array(15)].map((_, i) => arc3(A1, B1, i / 14, bow)); const c = K.tube(pts, .0065, 'glow', { cast: false, m: { color: '#FFE08A', transparent: true, opacity: .85, fog: false } }), hd = K.mesh(new T.ConeGeometry(.026, .075, 12).rotateX(Math.PI / 2), 'glow', { cast: false, m: { color: '#FFE08A', fog: false } }), e = arc3(A1, B1, .90, bow), f = arc3(A1, B1, .97, bow); hd.position.set(e[0], e[1], e[2]); hd.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(f[0] - e[0], f[1] - e[1], f[2] - e[2]).normalize()); const bead = K.swarm(3, .015, 'glow', { cast: false, m: { color: '#FFFFFF', fog: false } }); cord[k] = { c, hd, bead, A1, B1, bow }; });
      const pull = K.track(2, '#FFE08A'), drift = K.swarm(120, new T.PlaneGeometry(.05, .02), 'leaf', { cast: false, m: { color: '#A08A34', side: T.DoubleSide } }), dp = [...Array(120)].map(() => [r(), r(), r()]), E2 = new T.Euler(), Q2 = new T.Quaternion();
      return s => {
        const q = s.v, t = s.ta || 0; sea.step(t, s.cam.dist); for (let i = 0; i < 30; i++) { kp.set(i, clamp(q.kelpNear - i, 0, 1)); kp.set(30 + i, clamp(q.kelpFar - i, 0, 1)); } kp.tick(t);
        /* urchins hide in cracks while blades fall to them; with no kelp left they march out over the rock */
        let n = 0; const put = (L, k, off) => { const c = Math.round(k); for (let i = 0; i < Math.min(200, c); i++) { const [x0, y0] = L[i], o1 = clamp(q.out * 1.35 - .35 * ((i * .618) % 1), 0, 1), w = o1 * .05, yc = crack(x0, nearK(x0, y0)), x = x0 + w * Math.sin(t * .2 + i * 1.7), y = yc + (y0 - yc) * o1 + w * Math.cos(t * .17 + i * 2.3); ur.at(n++, x, y, Z(x, y) - .006 - .010 * (1 - o1), us[(i + off) % 400]); } }; put(uN, q.urchinsNear, 0); put(uF, q.urchinsFar, 200); ur.done(n); hero.visible = q.urchins > .5;
        const ns = Math.round(q.stars); for (let i = 0; i < 5; i++) { const [x, y] = sPos[i], X = x + .05 * Math.sin(t * .1 + i), k = i < ns ? (i ? .30 : .44) : 0; sun.at(i, X, y, Z(X, y) - .004, k); } sun.done();
        const no = Math.round(q.otters); for (let i = 0; i < 5; i++) { const x = [-.40, -1.35, -.95, -1.75, .25][i], y = [-.10, .25, .75, .60, .5][i]; ot.at(i, x, y, B.top - .01 + .012 * Math.sin(t * 1.1 + i), i < no ? .40 : 0, new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), .3 + i * 1.1 + .1 * Math.sin(t * .3 + i))); } ot.done(); const dv = (t * .07) % 1; od.put(0, -1.35 + 1.2 * dv, -.35 + .5 * Math.sin(dv * 6), .35 + .95 * Math.pow(Math.abs(dv * 2 - 1), 1.5), .4 * Math.cos(dv * 6), no > 1 ? .36 : 0, dv < .5 ? -.8 : .8); od.done(); od.tick(t * .4);
        for (let i = 0; i < 4; i++) { const c = [[.98, -.10, .50], [-1.5, .1, .55], [1.5, .3, .7], [-.6, .5, .4]][i]; const on = i < Math.ceil(4 * q.graze - .3) && q.alive.crabs; cr.at(i, c[0], c[1], c[2], on ? i ? .10 : .20 : 0, null); } cr.done(); for (let i = 0; i < 9; i++) { const [x, y, Q3] = sq[i], on = i < Math.ceil(9 * q.graze - .3) && q.alive.snails; sn.at(i, x, y, Z1(x, y) - .005, on ? i ? .055 : .12 : 0, Q3); } sn.done(); for (let i = 0; i < 4; i++) { const w = t * .12 + i * 1.6; fish.put(i, 1.7 * Math.cos(w), .25 + .55 * Math.sin(w), .45 + .13 * i, Math.atan2(.55 * Math.cos(w), -1.7 * Math.sin(w)), .19); } fish.done(); fish.tick(t); for (let i = 0; i < 70; i++) { const w = t * .10; sar.put(i, 1.2 * Math.cos(w) + sr[i][0] * .7 - .35, .8 + .3 * Math.sin(w) + sr[i][1] * .3, .95 + sr[i][2] * .2, Math.atan2(.3 * Math.cos(w), -1.2 * Math.sin(w)), .06); } sar.done(); sar.tick(t);
        for (const k in cord) { const [f, e] = k.split('>'), on = !!s.cords[k] && q.alive[f] && q.alive[e], c = cord[k]; c.c.visible = c.hd.visible = c.bead.visible = on; if (on) { for (let i = 0; i < 3; i++) { const u = ((t * .45 + i / 3) % 1) * .92, z = arc3(c.A1, c.B1, u, c.bow); c.bead.at(i, z[0], z[1], z[2], .7 + .5 * Math.sin(u * 3.1)); } c.bead.done(); } }
        if (s.pull) pull.set([s.pull.from, s.pull.at]); else pull.set([[0, 0, -9], [0, 0, -9]]);
        const dn = Math.round(clamp(q.kelp, 0, 60) * 1.6); for (let i = 0; i < 120; i++) { const h = dp[i], u = (h[2] + t * .02) % 1, x = -1.9 + h[0] * 3.8, y = -.6 + h[1] * 1.4; E2.set(t * .5 + i, i, t * .3); Q2.setFromEuler(E2); drift.at(i, x + .05 * Math.sin(t + i), y, 1.2 * (1 - u) + .08, i < dn ? 1 : 0, Q2); } drift.done();
      };
    }, { radius: 2.2, focus: [0, .1, .3], light: [-.25, -.4, 1.3], key: 2.6, env: .5, frame: [[-1.72, -.85, .02], [1.72, .5, 1.50]], frameN: [[-1.5, -.85, g.w > 480 ? -.18 : .02], [1.5, .5, 1.52]], view: { theta: -Math.PI / 2, phi: .16 } });
    G.draw(g, S, sc, { bg: '#2C8FA3' });
    const N = nar(g), L = []; Object.keys(NODES).forEach(k => { const n = NODES[k], here = v.alive[k], lift = LIFT.includes(k); const at = here || !lift ? n.at : [n.at[0], n.at[1], n.at[2] + (k === 'otters' ? .02 : .10)]; G.handle(g, S, at, 'w_' + k, { r: N ? 11 : 14 }); L.push({ at, text: here ? N ? n.name.split(' ').pop() : n.name : v.going[k] ? (N ? n.name.split(' ').pop() : n.name) + (k === 'stars' ? ': dying' : ': leaving') : (N ? n.name.split(' ').pop() : n.name) + ': gone', sub: N ? '' : here ? (v.count[k] || '') : lift ? 'tap to bring it back' : k === 'kelp' ? 'the urchins ate it' : 'too little kelp left to eat', side: k === 'otters' ? 't' : k === 'kelp' ? 'l' : 'b', r: 8, colour: here ? null : '#FFB3A4' }); });
    if (S.note && S.ta - S.note.t < 9) { const w = S.note, q = NODES[w.b].at; L.length = N ? 0 : L.length; L.push({ at: [q[0], q[1], q[2] + .06], text: w.back ? 'The arrow goes to the eater' : 'No food goes this way', sub: 'does ' + (w.a === 'kelp' ? 'kelp' : a_(NODES[w.a].name.split(' ').pop())) + ' feed ' + (w.b === 'kelp' ? 'kelp' : a_(NODES[w.b].name.split(' ').pop())) + '?', side: 't', key: 1, colour: '#FFB3A4' }); }
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }

  /* ---------------- 3 · four ladders of meals ---------------- */
  const EAT = ['you', 'whale', 'otter', 'salmon'], LAD = { x: i => -1.30 + i * .86, top: 1.46, dz: .315, base: .13, rail: 1.98 };
  /* what stands on a rung: a few animals, each kind at its own scale */
  function meal(K, a, id, o, food) {
    const T = K.T, g = K.group(o), r = a.rng(id.length * 7), Q = new T.Quaternion(), E = new T.Euler(), some = (geo, n, w, h, s, mat) => { const m = a.many(K, n, geo, { in: g, two: 1, mat: mat || 'gloss', m: { roughness: .5 } }), P = a.scatter(n, w, .22, () => true, 3); for (let i = 0; i < n; i++) { E.set((r() - .5) * .5, (r() - .5) * .5, (r() - .5) * 1.4 + (r() < .5 ? 0 : Math.PI)); Q.setFromEuler(E); m.at(i, P[i][0], P[i][1], .04 + r() * h, s * (.85 + .3 * r()), Q); } m.done(); return m; };
    if (id === 'diatom') [0, 1, 2].forEach(k => some(a.diatom(K, k), 16, .60, .15, .062)); if (id === 'copepod') some(a.copepod(K), 16, .58, .15, .105); if (id === 'krill') some(a.krill(K), 16, .56, .15, .125); if (id === 'anchovy') some(a.fish(K, 'sardine'), 7, .46, .14, .20); if (id === 'squid') some(a.squid(K), 4, .40, .12, .27);
    if (id === 'seaweed') [-.17, .02, .20].forEach((x, i) => body(K, a.redweed(K), { in: g, at: [x, 0, 0], rot: [0, 0, i * 2] }).scale.setScalar(.25)); if (id === 'kelp') [0, 1, 2, 3].forEach(i => body(K, a.blade(K), { in: g, at: [-.27 + i * .05, -.09 + i * .06, .03 + i * .04], rot: [0, -.1 - i * .1, i * .1 - .1] }).scale.setScalar(.50)); if (id === 'urchin') [[-.2, 0], [.02, -.05], [.22, .03]].forEach(([x, y]) => body(K, a.urchin(K), { in: g, at: [x, y, 0] }).scale.setScalar(.21));
    if (id === 'crab') [[-.15, 0, .2], [.16, -.03, 2.4]].forEach(([x, y, w]) => body(K, a.crab(K), { in: g, at: [x, y, 0], rot: [0, 0, w] }).scale.setScalar(.30)); if (id === 'octopus') body(K, a.octopus(K), { in: g, at: [0, 0, 0] }).scale.setScalar(.42);
    if (id === 'salmon') { const f = a.shoal(K, a.fish(K, 'salmon'), 1, { in: g }); f.put(0, .02, 0, .12, .1, .52); f.done(); } if (id === 'otter') body(K, a.otter(K), { in: g, at: [0, 0, .09], mat: 'matt', rot: [0, 0, .1] }).scale.setScalar(.46); if (id === 'whale') body(K, a.whale(K), { in: g, at: [0, 0, .12], rot: [0, 0, .12] }).scale.setScalar(.80);
    if (id === 'you') { g.rotation.x = .50; g.position.z = .105; if (food) { const m = meal(K, a, food, { in: g, at: [0, 0, .012] }); m.scale.setScalar(food === 'salmon' ? .42 : food === 'urchin' ? .50 : .48); } K.lathe([[0, .004], [.13, .004], [.19, .022], [.20, .020], [.14, 0], [0, 0]], 'ceramic', { in: g, at: [0, 0, .01], m: { color: '#F6F4EE' } }); K.lathe([[.135, .0], [.14, .003], [.145, 0]], 'gloss', { in: g, at: [0, 0, .016], m: { color: '#3F7FB8' } }); K.box([.014, .20, .005], 'steel', { in: g, at: [.245, 0, .012] }); K.box([.010, .13, .005], 'steel', { in: g, at: [-.25, -.03, .012] }); K.box([.036, .010, .005], 'steel', { in: g, at: [-.25, .038, .012] }); [-.013, -.004, .005, .014].forEach(x => K.box([.004, .055, .005], 'steel', { in: g, at: [-.25 + x, .07, .012], bevel: 0 })); }
    return g;
  }
  function drawLevels(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, key = 'lad' + EAT.map(k => p['m_' + k]).join('');
    const sc = G.scene(S, key, K => {
      const T = K.T, sea = a.undersea(K, { top: 1.60, near: 4.6, far: 13, shafts: 9 }), Z = reefZ(a); reef(K, a, 5.4, 3, (x, y) => Z(x, y) * .7 - .06, { at: [0, .55, 0] }); const r = a.rng(5), kp = a.kelp(K, [[-2.05, .8], [-1.1, 1.35], [-.2, 1.5], [.9, 1.4], [1.7, 1.1], [2.2, .7]].map(([x, y], i) => [x, y, Z(x, y) * .7 - .06, 1.85, i]), 1.58, { leaf: .22, blades: 26 }); void r;
      K.box([3.72, .46, .05], 'wood', { at: [-.02, .02, 1.83], m: { color: '#B79A78' } }); for (let i = 0; i < 13; i++) K.box([.005, .46, .003], 'plastic', { at: [-1.75 + i * .29, .02, 1.856], m: { color: '#5B4630' }, bevel: 0, cast: false }); [-1.80, -.44, .42, 1.76].forEach(x => K.cyl(.036, 1.92, 'wood', { at: [x, .30, -.08], m: { color: '#7A6248' } }));
      const me = body(K, a.person(K), { at: [LAD.x(0) + .02, .02, 1.855], rot: [0, 0, -Math.PI / 2], mat: 'matt' }); me.scale.setScalar(.34); me.material.color.set('#F2C27A'); let dim = 0;
      const cols = EAT.map((who, i) => { const c = K.group({ at: [LAD.x(i), 0, 0] }), L = lvLadder(who, p['m_' + who]), rope = [-.36, .36].map(x => K.cyl(.0045, 1, 'plastic', { in: c, at: [x, 0, 0], bevel: 0, m: { color: '#EADFC4' } })), rungs = L.map((q, j) => { const f = K.group({ in: c }); K.box([.74, .27, .012], 'glass', { in: f, at: [0, 0, -.006], bevel: .003, order: 4, m: { opacity: .26, color: '#D8F2F6' } }); const m = meal(K, a, q.id, { in: f }, j ? L[j - 1].id : null), dark = K.box([.60, .20, .17], 'plastic', { in: f, at: [0, 0, .09], bevel: .02, m: { color: '#0B2A38', roughness: .8, transparent: true, opacity: .82 } }), pl = plate(K, .30, .062, [0, -.146, -.028], '?', { in: f, bg: '#0D2430', ink: '#FFE08A' }); return { f, m, dark, pl, q }; }); return { c, L, rope, rungs }; });
      const lvl = [1, 2, 3, 4, 5].map(n => { const z = LAD.base + (n - 1) * LAD.dz, b = K.plane(3.72, .012, 'glow', { at: [-.02, .22, z - .010], rot: [Math.PI / 2, 0, 0], cast: false, m: { color: '#FFE08A', transparent: true, opacity: 0, fog: false } }); return { n, b }; });
      const lamp = K.group({ at: [LAD.rail, -.10, 1] }); K.sphere(.045, 'glow', { in: lamp, m: { color: '#FFF3C4', fog: false } }); K.lathe([[.05, .0], [.065, .05], [.03, .09], [0, .09]], 'brass', { in: lamp }); K.rod([LAD.rail, -.10, .05], [LAD.rail, -.10, 1.80], .006, 'brass'); const pl = K.lamp('#FFE9B0', .5, { at: [-.3, -.3, 0], in: lamp }); void pl;
      const sun = K.group({ at: [0, 0, 0] }); void sun; const days = K.meter('DAYS OF DARK', { at: [1.35, -.42, -.02], w: .34, h: .19 });
      return s => {
        const q = s.v, t = s.ta || 0; dim = q.sun ? 0 : 1; sea.step(t, s.cam.dist); sea.dim(dim); kp.tick(t); K.sc.sun.intensity = q.sun ? 2.6 : .35; K.sc.scene.environmentIntensity = q.sun ? .5 : .16; days.visible = !q.sun; if (!q.sun) days.show(fmt(q.dark), '', '#FFB27A');
        cols.forEach((c, i) => { const n = c.L.length, u = q.settle, drop = (LAD.base + (n - 1) * LAD.dz) - LAD.top; let zTop = 0, zBot = 0; c.rungs.forEach((R, j) => { const down = n - 1 - j, z = LAD.top - down * LAD.dz + drop * u, seen = q.shown[i] > down; R.f.position.z = z; const vis = down <= q.shown[i] + .001 && down < Math.max(1, Math.ceil(q.shown[i] + .001)); R.f.visible = vis; R.m.visible = seen || down === 0; R.dark.visible = !(seen || down === 0); R.pl.write(u > .97 ? 'LEVEL ' + (j + 1) : R.q.name.toUpperCase()); if (vis) { zBot = z; if (down === 0) zTop = z; } const f = q.sun ? 1 : q.leftAll[i][j]; R.m.scale.setScalar(Math.max(.001, .15 + .85 * f)); if (f <= .01) R.m.visible = false; }); c.rope.forEach(o => { o.position.z = zBot; o.scale.z = Math.max(.001, 1.82 - zBot); }); void zTop; });
        lvl.forEach(l => { l.b.material.opacity = .75 * clamp((q.settle - .8) * 5, 0, 1); }); lamp.position.z = LAD.top + .06 - q.lamp * LAD.dz * 4;
      };
    }, { radius: 2.4, focus: [0, .1, .8], light: [-.2, -.5, 1.2], key: 2.6, env: .5, frame: [[-1.78, -.25, -.02], [2.08, .3, 2.16]], frameN: [[-1.74, -.25, g.w > 480 ? -.14 : -.02], [g.w > 480 ? 2.04 : 1.72, .3, 2.16]], view: { theta: -Math.PI / 2, phi: .10 } });
    G.draw(g, S, sc, { bg: '#2C8FA3' });
    const N = nar(g), L = [], z = LAD.top + .06 - v.lamp * LAD.dz * 4; const lx = g.w < 480 ? 1.62 : LAD.rail; G.handle(g, S, [lx, -.10, z], 'lamp', { r: N ? 12 : 15 }); L.push({ at: [lx, -.10, z], text: N ? 'lamp' : 'diver’s lamp', sub: N ? '' : S.ta ? 'pull it down' : 'pull it down after your guess', side: N ? 'l' : 't', r: 8 });
    EAT.forEach((w, i) => { const n = v.levels[i], zt = v.settle > .97 ? LAD.base + (n - 1) * LAD.dz : LAD.top; L.push({ at: [LAD.x(i) + .1, -.05, zt + .20], text: EATER[w] + (!v.sun && v.leftAll[i].every(q => q <= .01) ? ': nothing left' : v.settle > .97 ? ': level ' + n : ''), side: 't', colour: v.settle > .97 ? '#FFE08A' : null }); });
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }

  /* ---------------- 4 · where 100 units go ---------------- */
  const TENX = { leaf: -.36, drop: .14, warm: .29, body: .44, y: .02 };
  const TRAYS = [{ k: 'droppings', x: TENX.drop, col: '#7A5230', name: 'DROPPINGS' }, { k: 'warmth', x: TENX.warm, col: '#FF8A3C', name: 'WARMTH' }, { k: 'growth', x: TENX.body, col: '#8CC63E', name: 'NEW BODY' }];
  const beadAt = (n, r) => { const lay = Math.floor(n / 12), k = n % 12, a = k < 9 ? k * TAU / 9 + lay * .35 : (k - 9) * TAU / 3 + lay * .8, R = k < 9 ? r * .72 : r * .30; return [Math.cos(a) * R, Math.sin(a) * R, .008 + lay * .0118]; };
  function drawTen(S, g) { return S.p.view === 'nest' ? drawNest(S, g) : drawChamber(S, g); }
  function drawChamber(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, bird = p.animal === 'chickadee';
    const sc = G.scene(S, 'ten' + p.animal, K => {
      const T = K.T; K.lab({ w: 1.7, d: .95 }); K.box([.36, .30, .040], 'plastic', { at: [-.105, .06, .024], m: { color: '#ECEAE4' }, bevel: .008 }); const bal = K.screen(.16, .026, { at: [-.105, -.0915, .024], rot: [Math.PI / 2, 0, 0], px: 512 });
      K.cyl(.135, .006, 'steel', { at: [-.105, .07, .046] }); const jar = K.jar(.122, .27, { at: [-.105, .07, .053], lip: false }); void jar; K.lathe([[0, .012], [.120, .012], [.124, 0], [0, 0]], 'steel', { at: [-.105, .07, .326] });
      const lf = K.group({ at: [-.105, .07, .053] }); K.tube([[-.09, .02, .0], [-.05, .02, .08], [.02, .0, .13], [.09, -.01, .15]], .0045, 'wood', { in: lf, m: { color: '#7A5A3A' } }); const leaves = [[-.055, .03, .085, 2.2, .13], [-.01, -.01, .118, -.8, .14], [.06, .0, .145, .5, .11], [.03, .02, .138, 2.5, .12]].map(([x, y, z, w, s]) => { const m = body(K, a.oakLeaf(K), { in: lf, at: [x, y, z], rot: [0, .18, w], mat: 'matt' }); m.scale.setScalar(s); return m; });
      const pet = bird ? body(K, a.chickadee(K), { in: lf, at: [.01, -.02, .139], mat: 'matt' }) : body(K, a.caterpillar(K), { in: lf, at: [-.02, -.045, .124], rot: [0, -.16, -.5], mat: 'matt' }); const size = bird ? .125 : .115;
      const heap = bird ? a.many(K, 60, a.caterpillar(K, 1), { in: lf }) : null; if (heap) { const r = a.rng(3), Q = new T.Quaternion(), E = new T.Euler(); for (let i = 0; i < 60; i++) { E.set(0, 0, r() * TAU); Q.setFromEuler(E); const q = r() * TAU, d = .08 * Math.sqrt(r()); heap.at(i, Math.cos(q) * d, Math.sin(q) * d, .006 + .012 * r(), .024, Q); } heap.done(); leaves.forEach(m => { m.visible = false; }); }
      /* the leaf's energy as 100 grains: a tall glass on the left, three on the right */
      const glass = (x, r, h) => K.vessel([[0, .004], [r, .004], [r, h]], { at: [x, .05, 0], t: .0016 }); glass(TENX.leaf, .043, .19); TRAYS.forEach(q => glass(q.x, .043, .19)); plate(K, .13, .024, [TENX.leaf, .008, .013], bird ? 'CATERPILLARS EATEN' : 'LEAF EATEN', { bg: '#DDE8C8' }); 
      const bead = K.swarm(100, .0066, 'gloss', { seg: 12, m: { color: '#FFFFFF', roughness: .25 } }), own = K.swarm(60, .0066, 'gloss', { seg: 10, m: { color: '#E0503A' } }), shelf = K.box([.53, .07, .010], 'wood', { at: [TENX.warm, .185, .205], m: { color: '#B08A5C' } }), legs = [-.25, .25].map(x => K.box([.012, .06, .20], 'wood', { at: [TENX.warm + x, .19, .10], m: { color: '#8E6E48' } })), mt = TRAYS.map(q => K.meter(q.name, { at: [q.x, .180, .210], w: .135, h: .078 })), hot = K.puffs(16, { at: [-.105, .07, .33], spread: .05, rise: .13, size: .05, alpha: .20, color: '#FFB070' });
      const scale = K.group({ at: [TENX.leaf, .05, .235] }); void scale; const src = i => { const q = beadAt(i, .043); return [TENX.leaf + q[0], .05 + q[1], q[2]]; };
      return s => {
        const q = s.v, t = s.ta || 0, B = clamp(q.body / 100, .3, 2.2); pet.scale.setScalar(size * Math.pow(B, .55)); pet.position.z = (bird ? .139 : .124) + (bird ? .002 * Math.sin(t * 3) : .0015 * Math.sin(t * 6)); hot.emit = q.eaten > 0 || q.fromBody ? 1 : 0; hot.step(t); if (!bird) leaves.forEach((m, i) => { const L = clamp(s.p.leaf / 50 - i, 0, 1); m.scale.setScalar([.13, .14, .11, .12][i] * (.02 + .98 * Math.sqrt(L))); }); else heap.count = Math.round(60 * s.p.leaf / 200);
        const n = q.eaten > 0 ? 100 : 0; for (let i = 0; i < 100; i++) { if (i >= n) { bead.at(i, 0, 0, -9, 0); continue; } const g1 = q.go[i], tr = TRAYS[g1.tray], A1 = src(99 - i), b = beadAt(g1.slot, .043), B1 = [tr.x + b[0], .05 + b[1], b[2]], u = clamp((q.sort - i / 100 * .86) / .14, 0, 1); let P; if (u <= 0) P = A1; else if (u >= 1) P = B1; else if (u < .5) { const w = u * 2; P = [A1[0] + (-.105 - A1[0]) * w, .05, A1[2] + (.21 - A1[2]) * w + .10 * Math.sin(w * Math.PI)]; } else { const w = u * 2 - 1; P = [-.105 + (B1[0] + .105) * w, .05, .21 + (B1[2] - .21) * w + .13 * Math.sin(w * Math.PI)]; } bead.at(i, P[0], P[1], P[2]); bead.tint(i, u > .5 ? tr.col : '#D8E27A'); } bead.done();
        void shelf; void legs; const e = Math.min(60, Math.round(q.ownUnits)); for (let i = 0; i < 60; i++) { const u = clamp((q.sort - .3 - i / 60 * .5) / .16, 0, 1), k = i < e && u > 0, b = beadAt(q.grains.warmth + i, .043), w = u; k ? own.at(i, -.105 + (TENX.warm + b[0] + .105) * w, .05 + b[1], .20 + (b[2] - .20) * w + .12 * Math.sin(w * Math.PI)) : own.at(i, 0, 0, -9, 0); } own.done();
        TRAYS.forEach((r, i) => mt[i].show(fmt(q.count[i]), '', ['#E0B080', '#FFB070', '#A8E060'][i])); bal.paint(q.body.toFixed(0), (x, W, H) => { x.fillStyle = '#C9D6BE'; x.fillRect(0, 0, W, H); x.fillStyle = '#1A2418'; x.font = '700 ' + H * .60 + 'px "IBM Plex Mono",monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('energy in its body: ' + q.body.toFixed(0), W / 2, H * .55, W * .94); });
      };
    }, { radius: .7, focus: [0, 0, .1], frame: [[-.44, -.10, 0], [.52, .14, .35]], frameN: [[-.42, -.10, g.w > 480 ? -.05 : 0], [.52, .14, .36]], view: { theta: -Math.PI / 2, phi: .22 } });
    G.draw(g, S, sc, { bg: '#C8D0D4' });
    const N = nar(g), L = [], h = [TENX.leaf, .05, .215]; G.handle(g, S, h, 'leaf', { r: N ? 12 : 14 }); L.push({ at: h, text: bird ? 'caterpillars: ' + fmt(p.leaf) : 'leaf: ' + fmt(p.leaf), sub: N ? '' : 'units a day · pull up or down', side: 't', r: 8 }); L.push({ at: [-.105, .02, .22], text: bird ? 'grown chickadee' : 'caterpillar', side: 'l' }); if (v.ownUnits > .5) L.push({ at: [TENX.warm, .05, .15], text: N ? 'red: its own body' : fmt(Math.round(v.ownUnits)) + ' red grains: its own body', sub: N ? '' : 'burned to stay alive', side: 't', colour: '#FFB3A4' });
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }
  const NEST = { x0: -.62, x1: .62, y: -.40, z: -.24 };
  function drawNest(S, g) {
    const G = G3(), a = A(), v = S.v;
    const sc = G.scene(S, 'nest', K => {
      const T = K.T, r = a.rng(6); a.bokeh(K, '#BFD8C8', '#5E8446', '#DCEBC0'); const bark = { map: K.tex.soil(), color: '#9A8C7C', bumpMap: K.tex.soil(), bumpScale: 3, roughness: 1 };
      K.tube([[-1.3, .10, -.20], [-.7, .06, -.10], [-.36, .04, -.045], [.0, .06, -.05], [.4, .12, .03], [.9, .2, .16]], .050, 'matt', { m: bark, seg: 16 }); K.tube([[-.62, .24, -.12], [-.60, .24, .20], [-.66, .22, .60]], .035, 'matt', { m: bark }); K.tube([[.30, .10, .0], [.42, .06, .22], [.62, .06, .40]], .016, 'matt', { m: bark });
      const lv = a.many(K, 190, a.oakLeaf(K), { two: 1, m: { roughness: .6 } }), Q = new T.Quaternion(), E = new T.Euler(0, 0, 0, 'ZYX'); for (let i = 0; i < 190; i++) { const g1 = i % 4, u = r(), c = g1 === 0 ? [-.95 + .5 * u, .22, .30 + .14 * r()] : g1 === 1 ? [.35 + .32 * u, .08, .08 + .34 * u] : g1 === 2 ? [-1.25 + .8 * u, .10, -.12 + .10 * u] : [.5 + .5 * u, .2, .08 + .10 * u], w = r() * TAU; E.set((r() - .5) * .9, -.3 + r() * .9, w); Q.setFromEuler(E); lv.at(i, c[0], c[1] + .10 * (r() - .5), c[2], .12 + .06 * r(), Q); lv.tint(i, ['#FFFFFF', '#E4F0C8', '#CFE0B0'][i % 3]); } lv.done();
      /* a nest box with its front taken off: chickadees nest in holes, never in the open */
      const wood = { color: '#B9936A' }; K.box([.34, .30, .014], 'wood', { at: [-.33, -.02, -.045], m: wood }); K.box([.34, .014, .40], 'wood', { at: [-.33, .125, .155], m: { color: '#8C6A48' } }); [-.165, .165].forEach(x => K.box([.014, .28, .40], 'wood', { at: [-.33 + x, -.015, .155], m: wood })); K.box([.40, .37, .018], 'wood', { at: [-.33, -.035, .365], rot: [.16, 0, 0], m: { color: '#7A5A3C' } });
      const lid = K.group({ at: [-.545, -.12, -.046], rot: [0, 0, 1.15] }); K.box([.33, .014, .38], 'wood', { in: lid, at: [-.10, 0, .19], m: wood }); K.cyl(.034, .017, 'plastic', { in: lid, at: [-.10, .0085, .28], dir: [0, -1, 0], m: { color: '#1C140E', roughness: 1 } });
      a.nest(K, { r: .115, at: [-.33, -.045, -.035] }); const big = [...Array(5)].map((_, i) => { const w = i * TAU / 5 + .3, m = body(K, a.chickadee(K), { at: [-.33 + Math.cos(w) * .056, -.050 + Math.sin(w) * .050, .012], rot: [0, -.35, -Math.PI / 2 + (i - 2) * .35], mat: 'matt' }); return m; }); const ch = [...Array(5)].map((_, i) => { const w = i * TAU / 5 + .3, m = body(K, a.gape(K), { at: [-.33 + Math.cos(w) * .050, -.045 + Math.sin(w) * .050, .0], rot: [0, 0, w], mat: 'matt' }); return m; }); const par = body(K, a.chickadee(K), { at: [-.18, -.20, -.036], rot: [0, 0, 2.45], mat: 'matt' }); par.scale.setScalar(.24); const bill = body(K, a.caterpillar(K, 1), { at: [-.262, -.135, .110], rot: [.2, .3, 1.2] }); bill.scale.setScalar(.06);
      /* the tray, and one caterpillar for every one eaten */
      K.box([.86, .52, .016], 'wood', { at: [.42, -.10, -.222], m: { color: '#C9A877' } }); [[.02, .14, .02], [.82, .14, .15], [.02, -.34, .02], [.82, -.34, .15]].forEach(([x, y, z]) => K.tube([[x, y, -.215], [x + (.42 - x) * .10, .02 + y * .15, z - .03], [x + (.42 - x) * .12, .10, z]], .0035, 'paper', { m: { color: '#E4D6B4' }, seg: 6 })); const n = 7700, hp = a.many(K, n, a.caterpillar(K, 1), { cast: false }), P = []; const Rm = .245; for (let i = 0; i < n; i++) { const f = Math.pow((i + 1) / n, 1 / 3), R = Rm * f, H = .30 * f, d = Math.sqrt(r()), w = r() * TAU, z = H * (1 - d) * (.72 + .28 * r()); P.push([.42 + Math.cos(w) * d * R * 1.45, -.10 + Math.sin(w) * d * R * .96, -.208 + z]); } for (let i = 0; i < n; i++) { E.set((r() - .5) * .9, (r() - .5) * .9, r() * TAU); Q.setFromEuler(E); hp.at(i, P[i][0], P[i][1], P[i][2], .030, Q); } hp.done(0); K.contact(.30, { at: [.42, -.10, -.214] });
      const rail = K.box([NEST.x1 - NEST.x0 + .05, .03, .016], 'brass', { at: [(NEST.x0 + NEST.x1) / 2, NEST.y, NEST.z] }); void rail; const rs = K.screen(NEST.x1 - NEST.x0, .055, { at: [(NEST.x0 + NEST.x1) / 2, NEST.y - .034, NEST.z - .006], rot: [.9, 0, 0], px: 1400, lit: false }); rs.paint('d', (x, W, H) => { x.fillStyle = '#122230'; x.fillRect(0, 0, W, H); x.fillStyle = '#F2EBD8'; x.font = '700 ' + H * .62 + 'px "IBM Plex Sans",sans-serif'; x.textBaseline = 'middle'; for (let d = 0; d <= 16; d += 2) { x.textAlign = d === 0 ? 'left' : d === 16 ? 'right' : 'center'; x.fillText(d ? (d === 2 || d === 16 ? 'day ' + d : String(d)) : 'hatch', d / 16 * W, H * .54); } });
      const m = K.meter('CATERPILLARS', { at: [1.02, -.20, -.23], w: .22, h: .12 });
      return s => { const q = s.v, t = s.ta || 0, gr = .055 + .055 * q.day / 16; const old = q.day > 9; big.forEach((c, i) => { c.visible = old; c.scale.setScalar((.13 + .045 * clamp((q.day - 9) / 7, 0, 1)) * (1 + .03 * Math.sin(t * 7 + i * 2))); c.position.z = .012 + .006 * Math.abs(Math.sin(t * 5 + i)); }); ch.forEach((c, i) => { c.visible = !old; c.scale.setScalar(gr * (1 + .05 * Math.sin(t * 7 + i * 2))); c.rotation.x = .12 * Math.sin(t * 5 + i); }); par.position.z = -.036 + .004 * Math.abs(Math.sin(t * 4)); par.rotation.y = .22 * Math.max(0, Math.sin(t * 1.6)); bill.visible = Math.sin(t * 1.6) < .4; hp.count = Math.min(7700, Math.round(q.cats)); m.show(fmt(q.cats), '', '#A8E060'); };
    }, { radius: 1.1, focus: [0, 0, .1], light: [-.4, -.7, 1], frame: [[-.74, -.45, -.25], [1.08, .12, .40]], frameN: [[-.66, -.45, -.25], [1.12, .12, .42]], view: { theta: -Math.PI / 2, phi: .22 } });
    G.draw(g, S, sc, { bg: '#8FB0A0' });
    const N = nar(g), L = [], x = NEST.x0 + (NEST.x1 - NEST.x0) * v.day / 16; G.handle(g, S, [x, NEST.y, NEST.z + .012], 'day', { r: N ? 12 : 14 }); L.push({ at: [-.33, -.10, .20], text: 'five chicks, day ' + fmt(v.day), sub: N ? '' : 'nest box, front taken off', side: 't' }); L.push({ at: [.42, -.10, -.20 + .30 * Math.pow(v.cats / 7700, 1 / 3)], text: N ? 'all they have eaten' : 'every caterpillar they have eaten', sub: N ? '' : 'one drawn for each', side: N ? 'r' : 't', r: 6 });
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }

  /* ---------------- 5 · the pyramid in the sea ---------------- */
  const PCOL = { algae: '#6FBF3C', zoo: '#F2A65A', bottom: '#B98AD8', fish: '#5FA8E8', plants: '#5FA83C', grazers: '#F2C45A', hunters: '#5FA8E8', top: '#E8705A' };
  const PV = { w: 1.5, d: 1.5, h: 1.42, wide: 1.40, tall: .285, y: -.40, lift: [.09, .42, .75, 1.08], x0: -.75, x1: .75, ry: -.98, rz: .02 };
  /* the largest cube with which every floor of the pile still fits, one cube deep, on the last day asked about */
  const cubeFit = p => { const L = pyrLevels(pyrP(p), p.days), U = unitOf(p), F = {}; [].concat(L, pyrLevels(pyrP(p), 0)).forEach(l => { const k = l.level; (F[k] = F[k] || {})[l.id] = Math.max((F[k] || {})[l.id] || 0, Math.ceil((p.show === 'energy' ? l.energy : l.grams) / U)); }); let m = .096; for (; m > .02; m -= .002) { const hi = Math.floor(PV.tall / m); if (hi && Object.values(F).every(o => Object.values(o).reduce((s, n) => s + Math.ceil(n / hi) + 1, -1) * m <= PV.wide)) break; } return { m, hi: Math.max(1, Math.floor(PV.tall / m)) }; };
  const unitOf = p => p.show === 'energy' ? (p.place === 'springs' ? 100 : 5) : p.place === 'springs' ? 20 : 1;
  function drawPyramid(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, spr = p.place === 'springs';
    const sc = G.scene(S, 'pyr' + p.place, K => {
      const T = K.T, r = a.rng(5); K.sky({ elevation: 40, azimuth: 215, clouds: .4, r: 40 }); const { w, d, h } = PV, out = spr ? { step: () => { } } : a.sea(K, .1, .1, () => -1, { deep: '#1D4E68', z: -.55, foam: 0 });
      if (spr) {      // a spring in a Florida wood: clear water between low banks, cypress behind
        const bank = (x, y) => -.62 + .34 * a.smooth(1.5, 2.3, y + .25 * Math.sin(x * 1.1)) + .30 * a.smooth(1.9, 2.8, Math.abs(x)) + .06 * a.fbm(x * 2, y * 2, 3); a.land(K, 16, 14, bank, (x, y, z) => { const m = a.fbm(x * 5, y * 5, 3); return z < -.50 ? a.mixc(a.hex('#C9C29A'), a.hex('#8FA878'), m) : a.mixc(a.hex('#4C6A34'), a.hex('#86984A'), m); }, { nx: 170, at: [0, 3.4, 0] });
        K.water(16, 14, { at: [0, 3.4, -.50], ripple: .006, order: 2, m: { color: '#4FB5AE', opacity: .62 } });
        const tr = a.many(K, 260, a.broadleaf(K)), tp = a.scatter(260, 13, 4.6, (x, y) => y > 2.4 || Math.abs(x) > 2.8, 6, [0, 4.0]); for (let i = 0; i < tp.length; i++) { const [x, y] = tp[i], k = .62 + .42 * r(); tr.at(i, x, y, bank(x, y) - .03, [k * .72, k * .72, k * 1.35]); tr.tint(i, ['#A8C48A', '#C4D89A', '#8FAE78'][i % 3]); } tr.done(tp.length);
      }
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
    const N = nar(g), L = [], x = PV.x0 + (PV.x1 - PV.x0) * v.t / 365; G.handle(g, S, [x, PV.ry, PV.rz + .015], 'clock', { r: N ? 12 : 15 }); if (!S.ta && !N) L.push({ at: [x, PV.ry, PV.rz + .015], text: 'the clock', sub: 'starts after your guess', side: 'r', r: 8 }); v.slabs.forEach(b => { const rt = b.id === 'bottom' || b.level % 2 === 0 && b.id !== 'zoo'; L.push({ at: [(rt ? b.r : b.l) || 0, PV.y - .05, b.z || PV.lift[b.level - 1] + .05], text: (N ? { algae: 'algae', zoo: 'tiny animals', bottom: 'floor animals', plants: 'plants', grazers: 'plant-eaters' }[b.id] || b.name : b.name) + ': ' + b.said, side: rt ? 'r' : 'l', key: 1 }); });
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }
  const DRAW = { roles: drawRoles, web: drawWeb, levels: drawLevels, ten: drawTen, pyramid: drawPyramid };
  /* ============================================================
     GRAPHS AND NUMBERS
     ============================================================ */
  const GR = '#7ED957', BL = '#6FB4FF', OR = '#FFB35C', PU = '#C79BFF', RD = '#FF7D6B';
  function waitCard(g, t) { const c = g.ctx; c.clearRect(0, 0, g.w, g.h); c.save(); c.fillStyle = '#A9B6D3'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '500 13px "IBM Plex Sans",sans-serif'; kit().wrapText(c, t, g.w / 2, g.h / 2 - 10, g.w - 50, 18, 3); c.restore(); }
  function bars(g, rows, max, unit, dec) {                     // named bars with their numbers: rows = [name, value, colour]
    const c = g.ctx; c.clearRect(0, 0, g.w, g.h); const n = rows.length, x0 = Math.min(150, g.w * .36), x1 = g.w - 74, h = Math.min(34, (g.h - 30) / n - 6); c.save(); c.textBaseline = 'middle'; rows.forEach(([t, v, col], i) => { const y = 16 + i * ((g.h - 24) / n) + ((g.h - 24) / n - h) / 2, w = Math.max(1.5, (x1 - x0) * clamp(v / max, 0, 1)); c.fillStyle = '#DCE6F6'; c.font = '600 12px "IBM Plex Sans",sans-serif'; c.textAlign = 'right'; c.fillText(kit().fitText(c, t, x0 - 16), x0 - 8, y + h / 2); c.fillStyle = col; c.fillRect(x0, y, w, h); c.textAlign = 'left'; c.fillStyle = '#F2F6FF'; c.fillText((v >= 20 || dec === 0 ? f0(v) : v.toFixed(1)) + (unit || ''), x0 + w + 7, y + h / 2); }); c.restore();
  }
  function plot1(S, g) {
    const p = S.p, K = kit(), v = S.v;
    if (p.setup === 'roles') { const P0 = rolesP(p), k = K.plotKey(g, [{ c: OR, label: 'mass in the dome' }, { c: '#8FA0C0', label: 'at the start', dash: [4, 3] }]), end = rolesMassAt(P0, 30), P = g.Plot({ xmin: 0, xmax: 30, ymin: Math.min(35, Math.floor(end / 10) * 10), ymax: Math.max(70, Math.ceil(end / 10) * 10 + 5), pad: { t: k.t }, xlabel: 'days', ylabel: 'grams', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.hline(50, '#8FA0C0', [4, 3]); const D = []; for (let d = 0; d <= v.day + 1e-6; d += .5) D.push([d, rolesMassAt(P0, d)]); if (D.length > 1) P.line(D, OR, 2.8); P.dot(v.day, v.mass, 4.5, OR); }); k.draw(P); return; }
    if (p.setup === 'web') { const top = Math.max(70, ...S.rows.map(r => r.urchins)) * 1.12, k = K.plotKey(g, [{ c: GR, label: 'kelp plants' }, { c: PU, label: 'urchins' }]), P = g.Plot({ xmin: 0, xmax: Math.max(1, p.years), ymin: 0, ymax: top, pad: { t: k.t }, xlabel: 'years', ylabel: 'on 20 square metres', xfmt: x => x.toFixed(1), yfmt: f0 }).frame(); P.clip(() => { P.line(S.rows.map(r => [r.t, r.urchins]), PU, 2.6); P.line(S.rows.map(r => [r.t, r.kelp]), GR, 2.8); }); k.draw(P); return; }
    if (p.setup === 'levels') { if (!v.done) return waitCard(g, 'The levels appear here when every ladder has been followed down to sunlight.'); return bars(g, ['you', 'whale', 'otter', 'salmon'].map((w, i) => [EATER[w], v.levels[i], ['#FFE08A', BL, OR, RD][i]]), 5, '', 0); }
    if (p.setup === 'ten') { if (p.view === 'nest') { const k = K.plotKey(g, [{ c: GR, label: 'caterpillars eaten so far' }]), P = g.Plot({ xmin: 0, xmax: 16, ymin: 0, ymax: 8500, pad: { t: k.t }, xlabel: 'days since hatching', ylabel: 'caterpillars', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { const D = []; for (let d = 0; d <= v.day + 1e-6; d += .25) D.push([d, nestEaten(d)]); if (D.length > 1) P.line(D, GR, 2.8); P.dot(v.day, v.cats, 4.5, GR); }); k.draw(P); return; } return bars(g, [['droppings', v.count[0], '#B07A48'], ['warmth', v.count[1], '#FF8A3C'], ['new body', v.count[2], '#8CC63E']], 100, '', 0); }
    const P1 = pyrP(p), en = p.show === 'energy', D1 = [], D2 = []; for (let d = 0; d <= v.t + 1e-6; d += Math.max(1, v.t / 80)) { const T = pyrTotals(P1, d); D1.push([d, T.algae]); D2.push([d, T.animals]); } const top = Math.max(10, v.totals.algae, v.totals.animals) * 1.15, k = K.plotKey(g, [{ c: GR, label: p.place === 'springs' ? 'plants' : 'algae' }, { c: OR, label: 'all animals' }]), P = g.Plot({ xmin: 0, xmax: 365, ymin: 0, ymax: top, pad: { t: k.t }, xlabel: 'days added', ylabel: en ? 'food Calories' : 'grams', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { if (D1.length > 1) { P.line(D1, GR, 2.8); P.line(D2, OR, 2.8); } P.dot(v.t, v.totals.algae, 4.5, GR); P.dot(v.t, v.totals.animals, 4.5, OR); }); k.draw(P);
  }
  function plot2(S, g) {
    const p = S.p, K = kit(), v = S.v;
    if (p.setup === 'roles') { if (!v.done) return waitCard(g, 'What light does for each living thing: this graph appears after 30 days.'); const kinds = [['seaweed', RD, 'red seaweed'], ['kelp', OR, 'kelp'], ['anemone', '#FF9CC0', 'anemones, unfed'], ['urchin', PU, 'urchin, unfed']], k = K.plotKey(g, kinds.map(q => ({ c: q[1], label: q[2] }))), P = g.Plot({ xmin: 0, xmax: 100, ymin: 30, ymax: 100, pad: { t: k.t }, xlabel: 'light, % of the lamp', ylabel: 'grams after 30 days', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.hline(50, '#8FA0C0', [4, 3]); kinds.forEach(q => P.line([...Array(21)].map((_, i) => [i * 5, rolesMassAt({ kind: q[0], light: i / 20, food: false, bacteria: true }, 30)]), q[1], 2.4)); P.vline(p.light * 100, '#DCE6F6', [3, 3]); }); k.draw(P); return; }
    if (p.setup === 'web') { if (!v.done) return waitCard(g, 'This graph compares every bay you could make. It appears when the years are over.'); const o = [[1, 1, 'stars and otters'], [0, 1, 'otters only'], [1, 0, 'stars only'], [0, 0, 'neither']]; return bars(g, o.map(q => [q[2], webAfter({ stars: !!q[0], otters: !!q[1], urchins: true, kelp: true }, p.years).kelp, q[0] === +p.stars && q[1] === +p.otters && p.urchins ? '#FFE08A' : GR]), 62, ' kelp', 0); }
    if (p.setup === 'levels') { if (!v.done) return waitCard(g, 'Size against level: this appears when the ladders stand on level 1.'); const W = ['you', 'whale', 'otter', 'salmon'], P = g.Plot({ xmin: .5, xmax: 5.5, ymin: 0, ymax: 5.6, xlabel: 'level', ylabel: 'mass (each line is 10 times more)', xfmt: f0, yfmt: x => ['1 kg', '10 kg', '100 kg', '1 t', '10 t', '100 t'][Math.round(x)] || '' }).frame(), c = g.ctx; P.clip(() => { W.forEach((w, i) => { const y = Math.log10(LV_KINDS[w].kg), n = v.levels[i]; P.dot(n, y, 6, ['#FFE08A', BL, OR, RD][i]); c.save(); c.fillStyle = '#DCE6F6'; c.font = '600 11.5px "IBM Plex Sans",sans-serif'; c.textAlign = n > 4 ? 'right' : 'left'; c.fillText(EATER[w], P.X(n) + (n > 4 ? -11 : 11), P.Y(y) + 4); c.restore(); }); }); return; }
    if (p.setup === 'ten') { if (!v.done) return waitCard(g, 'What happens at every amount of food: this appears at the end.'); if (p.view === 'nest') return bars(g, [['leaves grown', 10000, '#5FA83C'], ['caterpillars get', 1000, '#8CC63E'], ['chickadees get', 100, BL], ['a hawk gets', 10, RD]], 10000, ' units', 0); const k = K.plotKey(g, [{ c: GR, label: 'new body gained in a day (below 0: it shrinks)' }]), D = [...Array(41)].map((_, i) => [i * 5, tenRates({ animal: p.animal, leaf: i * 5 }).growth]), P = g.Plot({ xmin: 0, xmax: 200, ymin: Math.min(-15, ...D.map(d => d[1])) * 1.1, ymax: Math.max(12, ...D.map(d => d[1])) * 1.15, pad: { t: k.t }, xlabel: 'food in a day (units)', ylabel: 'units', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.hline(0, '#8FA0C0', [4, 3]); P.line(D, GR, 2.6); P.dot(p.leaf, tenRates(tenP(p)).growth, 5.5, OR); }); k.draw(P); return; }
    if (!v.done) return waitCard(g, 'What one gram of each grows in a year: this appears when the clock stops.'); const L = pyrLevels({ place: p.place, show: 'grams' }, 365); bars(g, L.map(l => [l.name, l.grown / l.stand, PCOL_[l.id]]), Math.max(...L.map(l => l.grown / l.stand)), ' ×');
  }
  const PCOL_ = { algae: '#6FBF3C', zoo: '#F2A65A', bottom: '#B98AD8', fish: '#5FA8E8', plants: '#5FA83C', grazers: '#F2C45A', hunters: '#5FA8E8', top: '#E8705A' };
  function readouts(S) {
    const p = S.p, v = S.v, R = (label, value, unit, hint, flag) => ({ label, value: String(value), unit: unit || '', hint: hint || null, flag: flag || null });
    if (p.setup === 'roles') { const s = S.R; return [R('Day', f0(v.day), 'of 30'), R('Mass now', v.mass.toFixed(1), 'g', 'began at 50 g', 'accent'), R('Built from light', s.light.toFixed(1), 'g'), R('Eaten', s.food.toFixed(1), 'g'), R('Used to stay alive', s.breath.toFixed(1), 'g'), R('Droppings', s.droppings.toFixed(1), 'g'), R('Broken down', s.rot.toFixed(1), 'g', p.kind === 'dead' && s.rot > .5 ? 'now carbon dioxide and tiny bits in the water' : null)]; }
    if (p.setup === 'web') return [R('Year', S.W.t.toFixed(1), 'of ' + p.years), R('Kelp plants', f0(v.kelp), '', 'began at ' + f0(v.kelp0), 'accent'), R('Urchins', f0(v.urchins), '', 'began at ' + f0(v.urchins0), 'accent'), R('Urchins in a square metre', v.perM2.toFixed(1)), R('Eaten by stars', f0(v.eatenByStars), f0(v.eatenByStars) === '1' ? 'urchin a year' : 'urchins a year', !p.stars && v.eatenByStars >= .5 ? 'by the last few, dying' : null), R('Eaten by otters', f0(v.eatenByOtters), f0(v.eatenByOtters) === '1' ? 'urchin a year' : 'urchins a year', !p.otters && v.eatenByOtters >= .5 ? 'by the last few, leaving' : null), R('Cords you see', Object.keys(S.cords).filter(k => k.split('>').every(n => v.alive[n])).length, 'of 8')];
    if (p.setup === 'levels') { const r = ['you', 'whale', 'otter', 'salmon'].map((w, i) => R(EATER[w][0].toUpperCase() + EATER[w].slice(1), v.done ? 'level ' + v.levels[i] : '?', '', 'ate ' + (S.ta > 0 ? mealSay(p, w) : mealOf(p, w)), 'accent')); if (!p.sun) r.push(R('Days of dark', f0(v.dark)), R('Ladder empty after', f0(v.gone[v.gone.length - 1]), 'days', 'a rough estimate')); return r; }
    if (p.setup === 'ten') return p.view === 'nest' ? [R('Day', f0(v.day), 'of 16'), R('Caterpillars eaten', f0(v.cats), '', null, 'accent'), R('Today', f0(nestRate(v.day)), 'a day'), R('For each chick', f0(v.cats / 5))] : [R('Food offered', f0(p.leaf), 'units'), R('In the droppings tray', v.count[0], 'of 100', null, 'accent'), R('In the warmth tray', v.count[1], 'of 100', null, 'accent'), R('In the new-body tray', v.count[2], 'of 100', null, 'accent'), R('All trays together', v.count[0] + v.count[1] + v.count[2], 'of 100'), R('Body now', f0(v.body), 'units', 'began at 100')];
    const u = p.show === 'energy' ? 'food Calories' : 'g'; return [R('Days added', f0(v.t), 'of ' + p.days)].concat(v.slabs.map((s, i) => R(s.name[0].toUpperCase() + s.name.slice(1), s.amount >= 20 ? f0(s.amount) : s.amount.toFixed(1), u, 'level ' + s.level, i ? null : 'accent')));
  }
  function equation(S) {
    const p = S.p, v = S.v;
    if (p.setup === 'roles') { const s = S.R; return '50 + ' + s.light.toFixed(1) + ' from light + ' + s.food.toFixed(1) + ' eaten − ' + s.breath.toFixed(1) + ' used up − ' + s.droppings.toFixed(1) + ' droppings − ' + s.rot.toFixed(1) + ' broken down = <b>' + v.mass.toFixed(1) + ' g</b>'; }
    if (p.setup === 'web') return 'urchins this year: young ones settling − eaten by stars (' + f0(v.eatenByStars) + ') − eaten by otters (' + f0(v.eatenByOtters) + '), which leaves <b>' + f0(v.urchins) + '</b> on the reef';
    if (p.setup === 'levels') return !v.done ? 'level of an eater = level of its food + 1' : 'salmon: ' + lvLadder('salmon', p.m_salmon).map((q, i) => q.name + ' ' + (i + 1)).join(' → ') + ', so <b>level ' + v.levels[3] + '</b>';
    if (p.setup === 'ten') return p.view === 'nest' ? 'about ' + f0(nestEaten(p.nestDays) / p.nestDays) + ' a day × ' + p.nestDays + (p.nestDays === 1 ? ' day' : ' days') + ' = <b>' + f0(nestEaten(p.nestDays)) + ' caterpillars</b>' : v.count[0] + ' droppings + ' + v.count[1] + ' warmth + ' + v.count[2] + ' new body = <b>' + (v.count[0] + v.count[1] + v.count[2]) + '</b> of 100 grains';
    const L = PYR[p.place === 'springs' ? 'springs' : 'channel'].levels[0]; return p.show === 'energy' ? 'energy = what each level takes in or grows, added up over <b>' + f0(v.t) + ' days</b>' : L.name + ': ' + f0(L.stand) + ' g + ' + pyrDayGrams(L).toFixed(2) + ' g a day × ' + f0(v.t) + ' days = <b>' + f0(v.slabs[0].amount) + ' g</b>';
  }
  const EQ_NOTE = { roles: 'Every gram is accounted for: what came in, less what went out.', web: 'Count what is added and what is taken away. When two kinds eat urchins, one can still work if the other is lost.', levels: 'Producers are level 1. Scientists call these feeding levels trophic levels.', ten: 'The energy is not destroyed. It leaves as warmth and in droppings, and only a part stays in the body.', pyramid: 'What is there today, plus what grows each day times the number of days.' };
  const PLAIN = { roles: '<b>producers</b> build their own food from light; <b>consumers</b> must eat; <b>decomposers</b> feed on what is dead', web: 'one path of food is a <b>chain</b>; many joined paths are a <b>web</b>. Losing one kind reaches living things it never touched, unless a second path does the same job. Decomposers, not drawn here, feed on all of them when they die', levels: 'your level = the level of what you ate + 1. Count the steps from sunlight, not the size', ten: 'food eaten = droppings + warmth + new body. Only the new body can feed the next animal. This caterpillar keeps 17 of every 100 units <b>it eats</b>. But most leaves are never eaten, so of all the energy <b>in the leaves</b> about a tenth or less moves on', pyramid: 'an energy pyramid counts what is made or taken in <b>over a year</b>. Each step up gets less, so it always narrows. Decomposers feed on the dead of <b>every</b> floor, so they have no floor of their own here' };
  const is = (...k) => S => k.includes(S.p.setup), mealOpt = w => LV_MEALS[w].map((c, i) => ({ value: i, label: LV_KINDS[c[c.length - 1]].name + (w === 'whale' && i ? ' that ate copepods' : w === 'salmon' && c[c.length - 1] === 'krill' ? '' : '') }));
  L.register({
    id: 'g7d-food-webs', grade: 7, unit: '7D', topics: ['D2'], subject: 'biology', chapter: 'Matter and Energy in Ecosystems',
    name: 'Food Webs and Energy Flow', exams: ['NGSS MS-LS2-3', 'NGSS MS-LS2-B', 'CAST'], weight: 'Core model', is3D: true, bloom: false, autoplay: true,
    stageHint: S => ({ roles: 'Drag a living thing into the dome, pull the lamp', web: innerWidth < 640 ? 'Pull from food to eater, or lift an animal out' : 'Pull from a food to its eater for a cord, or pull a star, otter or urchin out of the water', levels: 'Pull the diver’s lamp down', ten: S.p.view === 'nest' ? 'Pull the ring along the days' : 'Gold ring: how much it eats', pyramid: 'Pull the ring along the year' })[S.p.setup] + ' · drag to turn',
    lede: 'Go down into a <b>kelp forest</b> and ask who feeds whom. Test something that looks like a flower. Lift one animal out of the bay and see what falls. Follow <b>your own dinner</b> down to sunlight. Sort the energy of a leaf into three glasses, and count the hill of caterpillars behind <b>five small birds</b>. Then watch a pyramid change with time.',
    predict: PREDICT, plain: S => PLAIN[S.p.setup],
    params: preset({}),
    presets: [
      { name: 'The “flower” in full light', params: preset({}) }, { name: 'The same, fed every day', params: preset({ food: true }) }, { name: 'Red seaweed in the light', params: preset({ kind: 'seaweed' }) }, { name: 'Red seaweed in the dark', params: preset({ kind: 'seaweed', light: 0 }) }, { name: 'Dead kelp with bacteria', params: preset({ kind: 'dead' }) }, { name: 'Dead kelp, no bacteria', params: preset({ kind: 'dead', bacteria: false }) },
      { name: 'No stars, no otters', params: preset({ setup: 'web' }) }, { name: 'No stars, otters still there', params: preset({ setup: 'web', otters: true }) }, { name: 'No otters, stars still there', params: preset({ setup: 'web', stars: true }) }, { name: 'No urchins', params: preset({ setup: 'web', stars: true, otters: true, urchins: false }) }, { name: 'Draw the cords yourself', params: preset({ setup: 'web', stars: true, otters: true, cords: 'none' }) },
      { name: 'Anchovy on your plate', params: preset({ setup: 'levels' }) }, { name: 'Seaweed on your plate', params: preset({ setup: 'levels', m_you: 0 }) }, { name: 'Salmon on your plate', params: preset({ setup: 'levels', m_you: 3 }) }, { name: 'Lights out', params: preset({ setup: 'levels', sun: false }) },
      { name: 'A caterpillar’s day', params: preset({ setup: 'ten' }) }, { name: '20 units of leaf', params: preset({ setup: 'ten', leaf: 20 }) }, { name: 'A grown chickadee’s day', params: preset({ setup: 'ten', animal: 'chickadee' }) }, { name: 'Five chicks, sixteen days', params: preset({ setup: 'ten', view: 'nest' }) },
      { name: 'The Channel for a year', params: preset({ setup: 'pyramid' }) }, { name: 'Only ten days', params: preset({ setup: 'pyramid', days: 10 }) }, { name: 'The Channel’s energy', params: preset({ setup: 'pyramid', show: 'energy' }) }, { name: 'Silver Springs, grams', params: preset({ setup: 'pyramid', place: 'springs' }) }, { name: 'Silver Springs, energy', params: preset({ setup: 'pyramid', place: 'springs', show: 'energy' }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'In the dome', when: is('roles'), items: [{ key: 'kind', type: 'select', label: 'Living thing', restructure: true, rebuild: true, options: [{ value: 'seaweed', label: 'red seaweed' }, { value: 'kelp', label: 'piece of kelp' }, { value: 'anemone', label: 'strawberry anemones' }, { value: 'urchin', label: 'purple urchin' }, { value: 'dead', label: 'chopped dead kelp' }] }, { key: 'light', label: 'Lamp', min: 0, max: 1, step: .05, unit: '%', fmt: v => f0(v * 100), restructure: true }, { key: 'food', type: 'toggle', label: 'Give food every day', restructure: true, when: S => S.p.kind !== 'dead' }, { key: 'bacteria', type: 'toggle', label: 'Bacteria in the water', restructure: true, when: S => S.p.kind === 'dead' }] },
      { group: 'Who lives in the bay', when: is('web'), items: [{ key: 'stars', type: 'toggle', label: 'Sunflower stars', restructure: true }, { key: 'otters', type: 'toggle', label: 'Sea otters', restructure: true }, { key: 'urchins', type: 'toggle', label: 'Purple urchins', restructure: true }] },
      { group: 'Time and cords', when: is('web'), items: [{ key: 'years', label: 'Watch for', min: 1, max: 6, step: 1, unit: 'years', fmt: f0, restructure: true }, { key: 'cords', type: 'select', label: 'Food cords', restructure: true, options: [{ value: 'all', label: 'show all' }, { value: 'none', label: 'I draw them' }] }] },
      { group: 'What each one ate', when: is('levels'), items: [{ key: 'm_you', type: 'select', label: 'You', restructure: true, options: mealOpt('you') }, { key: 'm_whale', type: 'select', label: 'Blue whale', restructure: true, options: mealOpt('whale') }, { key: 'm_otter', type: 'select', label: 'Sea otter', restructure: true, options: mealOpt('otter') }, { key: 'm_salmon', type: 'select', label: 'Salmon', restructure: true, options: mealOpt('salmon') }] },
      { group: 'Sunlight', when: is('levels'), items: [{ key: 'sun', type: 'toggle', label: 'The Sun shines', restructure: true, rebuild: true }, { key: 'who', type: 'select', label: 'Whose ladder to watch in the dark', restructure: true, when: S => !S.p.sun, options: ['you', 'whale', 'otter', 'salmon'].map(w => ({ value: w, label: EATER[w] })) }] },
      { group: 'The animal', when: is('ten'), items: [{ key: 'view', type: 'select', label: 'Look at', restructure: true, rebuild: true, options: [{ value: 'chamber', label: 'one animal, one day' }, { value: 'nest', label: 'a nest, sixteen days' }] }, { key: 'animal', type: 'select', label: 'Who eats', restructure: true, when: S => S.p.view === 'chamber', options: [{ value: 'caterpillar', label: 'a caterpillar' }, { value: 'chickadee', label: 'a grown chickadee' }] }, { key: 'leaf', label: 'Food for the day', min: 0, max: 200, step: 5, unit: 'units', fmt: f0, restructure: true, when: S => S.p.view === 'chamber' }, { key: 'nestDays', label: 'Watch until day', min: 1, max: 16, step: 1, unit: '', fmt: f0, restructure: true, when: S => S.p.view === 'nest' }] },
      { group: 'One square metre', when: is('pyramid'), items: [{ key: 'place', type: 'select', label: 'Where', restructure: true, options: [{ value: 'channel', label: 'English Channel' }, { value: 'springs', label: 'Silver Springs, Florida' }] }, { key: 'show', type: 'select', label: 'Count', restructure: true, options: [{ value: 'grams', label: 'grams' }, { value: 'energy', label: 'energy' }] }, { key: 'days', label: 'Days to add', min: 5, max: 365, step: 5, unit: 'days', fmt: f0, restructure: true }] }
    ],
    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ roles: 'Mass in the dome', web: 'The reef, year by year', levels: 'Feeding levels', ten: S.p.view === 'nest' ? 'The chicks’ meals' : 'The three trays', pyramid: 'Producers and animals' })[S.p.setup], draw: plot1 },
      { title: S => ({ roles: 'Who can live on light?', web: 'Four bays compared', levels: 'Is bigger higher?', ten: S.p.view === 'nest' ? 'If a tenth passes on at each step' : 'How much is enough?', pyramid: 'Grown in a year: how many times its own weight?' })[S.p.setup], draw: plot2 }
    ],
    readouts, equation, eqNote: S => EQ_NOTE[S.p.setup],
    problems: [
      { source: 'NGSS MS-LS2-3 · CAST pattern: evidence', params: preset({ kind: 'seaweed' }), q: 'A seaweed goes from 50 g to 65 g in 30 days with no food. A clump of anemones goes from 50 g to 45 g. One of them is a producer. How many grams did the producer gain?', predict: { label: 'Gain', unit: 'g', tol: .03 }, measure: () => rolesMassAt({ kind: 'seaweed', light: 1, food: false, bacteria: true }, 30) - 50, working: 'Only a producer gains mass with no food, so it is the seaweed: 65 − 50 = <b>15 g</b>.' },
      { source: 'NGSS MS-LS2-3 · CAST pattern: rates', params: preset({ setup: 'web' }), q: 'A reef has 100 kelp plants. Every year urchins take 40 and 30 new ones grow. How many plants are left after 3 years?', predict: { label: 'Kelp plants', unit: 'plants', tol: .01 }, measure: () => { let k = 100; for (let i = 0; i < 3; i++) k += 30 - 40; return k; }, working: 'Each year 30 − 40 = −10. So 100 → 90 → 80 → <b>70</b> plants.' },
      { source: 'NGSS MS-LS2-3 · CAST pattern: using a model', params: preset({ setup: 'levels' }), q: 'Diatoms are level 1. A copepod eats diatoms, an anchovy eats copepods, and a salmon eats anchovies. What level is the salmon?', predict: { label: 'Level', unit: '', tol: .01 }, measure: () => lvOf('salmon', 0), working: 'Diatoms 1, copepod 2, anchovy 3, salmon <b>4</b>. Add one for every meal.' },
      { source: 'NGSS MS-LS2-3 · CAST pattern: balance', params: preset({ setup: 'ten' }), q: 'A caterpillar eats leaf with 100 units of energy. 50 units leave in its droppings and 33 leave as warmth. How many units become new caterpillar?', predict: { label: 'New caterpillar', unit: 'units', tol: .01 }, measure: S => tenGrains(tenP(S.p)).growth, working: '100 − 50 − 33 = <b>17</b> units. Only these 17 can feed a bird.' },
      { source: 'NGSS MS-LS2-3 · CAST pattern: one tenth at each step', params: preset({ setup: 'ten', view: 'nest' }), q: 'Suppose one tenth of the energy passes on at each step. Leaves hold 10,000 units. How much reaches the hawk that eats the chickadees that eat the caterpillars?', predict: { label: 'Reaches the hawk', unit: 'units', tol: .01 }, measure: () => tenthChain(10000, 3)[3], working: '10,000 → 1,000 (caterpillars) → 100 (chickadees) → <b>10</b> units (hawk). One tenth is a rule of thumb: in Silver Springs it was 16, 11 and 5 in 100.' },
      { source: 'NGSS MS-LS2-3 · CAST pattern: growth over time', params: preset({ setup: 'pyramid' }), q: 'There are 4 g of algae today. They grow half a gram more each day, and are eaten almost as fast. How many grams grow in 100 days?', predict: { label: 'Grown', unit: 'g', tol: .01 }, measure: () => .5 * 100, working: '0.5 g × 100 days = <b>50 g</b>, more than 12 times what is there today. That is how a little can feed a lot.' }
    ],
    walkthrough: [
      { title: 'Plant or animal?', ask: 'This clump looks like a flower. Is it a plant or an animal? Give it full light and nothing to eat, and let the balance decide.', reveal: '<b>An animal.</b> A plant would gain mass from light alone. This one slowly shrinks: it is a sea anemone, a consumer, and it must eat.', params: preset({}) },
      { title: 'Seaweed without light', ask: 'This red seaweed has clean water and no lamp. It is a producer. Will it still gain mass?', reveal: '<b>No, it shrinks.</b> A producer needs light to build its food. Now pull the lamp closer, to 100 %, and run it again.', params: preset({ kind: 'seaweed', light: 0 }) },
      { title: 'Dead kelp in clean water', ask: 'Dead kelp lies in clean water with no bacteria. How much will be left after 30 days?', reveal: '<b>Almost all of it.</b> Things do not rot by themselves. Now switch on “Bacteria in the water” and look into the magnifier.', params: preset({ kind: 'dead', bacteria: false }) },
      { title: 'A second path', ask: 'The stars are gone, but otters still live in this bay. Will the forest fall?', reveal: '<b>About half of it stands: the half where the otters dive.</b> Now take the otters out as well and compare.', params: preset({ setup: 'web', otters: true }) },
      { title: 'Which way does the arrow go?', ask: 'Pull a cord between the urchin and the kelp. Should it point to the kelp, or to the urchin?', reveal: '<b>To the urchin.</b> The arrow shows where the food goes: from what is eaten to the eater. Now find the other seven cords.', params: preset({ setup: 'web', stars: true, otters: true, cords: 'none' }) },
      { title: 'Eat lower', ask: 'You put seaweed on your plate instead of anchovy. What does that do to your level?', reveal: '<b>You drop from level 4 to level 2.</b> Nobody has one fixed level. It depends on the meal.', params: preset({ setup: 'levels', m_you: 0 }) },
      { title: 'Twenty units of leaf', ask: 'Today the caterpillar gets only 20 units of leaf. Will it grow a little, or shrink?', reveal: '<b>It shrinks.</b> Staying alive costs more than it took in, so it burns part of its own body: the red grains. Now give it 100.', params: preset({ setup: 'ten', leaf: 20 }) },
      { title: 'Ten days in the Channel', ask: 'Only 10 days are added in the Channel. Will the algae pile already be bigger than the animals?', reveal: '<b>Not yet.</b> The bottom still weighs less than what stands on it. Now set “Days to add” to 65 and watch them draw level.', params: preset({ setup: 'pyramid', days: 10 }) }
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
    notes: '<b>Where this comes from.</b><ul><li><b>Kelp and urchins:</b> after 2013 a disease killed the sunflower stars of the Pacific coast, urchins grew many times more numerous, and northern California lost over 90 % of its bull kelp (Rogers-Bennett and Catton, 2019). Around Monterey, patches of forest stayed where otters hunt (Smith, 2021).</li><li><b>Silver Springs:</b> H. T. Odum measured its plants and animals for a year (1957). 16, 11 and 5 of every 100 units of energy passed on at each step.</li><li><b>English Channel:</b> H. W. Harvey, Plymouth (1950).</li><li><b>Caterpillars for a brood of chickadees:</b> 390 to 570 a day is Douglas Tallamy’s estimate.</li></ul>' +
      '<b>What the lab assumes.</b> The bay is a model, not a map. The sea was also unusually warm in the same years, which hurt the kelp too; that is not in the model, and how much the otters helped is argued as likely, not proven. The dome’s gains and losses for seaweed and anemones are estimates. Splitting a caterpillar’s food into 50, 33 and 17 is a rounded textbook example; one measured caterpillar gave 60, 17 and 23. Several of the Channel’s growth rates, and so the day the piles are level, are not checked against the first paper. For the Springs the energy is what each level takes in; for the Channel it is what each one grows.' +
      '<div class="pyq"><em>Misconceptions to catch</em> “The arrow points at what is eaten.” It points to the eater. “Bigger means a higher level.” Level counts steps from sunlight. “Energy is used up.” It leaves as warmth and droppings. “The bottom must always weigh the most.” Only the energy made in a year always narrows upward.</div>'
  });
  L.models = L.models || {};
  L.models['g7d-food-webs'] = { ROLES, rolesNew, rolesStep, rolesRates, rolesMassAt, rolesBooks, rolesAnswer, WEB, webNew, webStep, webRead, webBooks, webAfter, webLinks, webPaths, webAnswer, LV_KINDS, LV_MEALS, lvLadder, lvOf, levelsNew, levelsStep, levelsAnswer, levelsGoneDays, TEN, tenNew, tenStep, tenRates, tenGrains, tenBooks, tenAnswer, nestEaten, tenthChain, PYR, pyrLevels, pyrTotals, pyrCrossDay, pyramidAnswer, pyrPassedOn, SETUPS, PREDICT, preset };
})(window.InsightLab);
