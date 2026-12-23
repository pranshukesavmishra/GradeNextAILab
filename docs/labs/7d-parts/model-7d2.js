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
/* 'animals' | 'algae' | 'same' (within a tenth) after p.days */
function pyramidAnswer(p) {
  const T = pyrTotals(p, p.days == null ? PYR.days : p.days), d = T.algae - T.animals;
  return Math.abs(d) <= 0.1 * Math.max(T.algae, T.animals) ? 'same' : d > 0 ? 'algae' : 'animals';
}
/* share of energy taken in that reaches the next level at Silver Springs: 0.16, 0.11, 0.05 */
function pyrPassedOn() { const L = PYR.springs.levels; return [1, 2, 3].map(i => L[i].taken / L[i - 1].taken); }
