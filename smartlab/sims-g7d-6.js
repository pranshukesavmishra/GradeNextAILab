/* ============================================================
   GRADE 7 · UNIT D · MATTER AND ENERGY IN ECOSYSTEMS
   7D-6  Biodiversity and Ecosystem Services
   (D6.1 What living things do for us · D6.2 Threats to biodiversity · D6.3 Kinds of solutions ·
    D6.4 Comparing solutions fairly · D6.5 Designing one under real limits)

   Five experiments, drawn in GL3 with the living things of a3-g7d.js:
     services   an almond orchard: lift out the bees, the owls or the roots, and do their job by hand
     threats    San Diego canyons: the same land left wild, in one piece or in many
     solutions  Santa Cruz Island: six real tools on a line of years, every fox drawn
     evaluate   mountain lions cut off by ten lanes: a bridge, a tunnel or a truck, run many times
     real       Sacramento Valley rice fields: how deep, how many, which weeks
   The models come first and load without a page (the tests run them in a bare VM); only the drawing uses window.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
/* 7D-6 Biodiversity and Ecosystem Services: the model. Plain functions, no drawing.
   xNew(p) -> state, xStep(state, p, dt) changes it and gives it back, xRead(state, p) -> what to show, xAnswer(p) -> the right option.
   p may change while it runs. All clocks tick on their own fixed step, so the frame rate changes nothing. "estimate" = no source found. */
function bdClamp(x, a, b) { return x < a ? a : x > b ? b : x; }
/* a repeatable "chance" from 0 to 1 */
function bdHash(a, b) { let h = Math.imul(a + 0x9E37 | 0, 374761393) ^ Math.imul(b + 1 | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
/* a seeded row of chances */
function bdRng(seed) { let s = (Math.imul((seed | 0) + 0x9E3779B9, 2654435761) >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function bdLine(pts, x) { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const a = pts[i - 1], b = pts[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return pts[pts.length - 1][1]; }

/* ═════════════ D6.1 services ═════════════ unit: months from 1 February. A 3-acre almond orchard with 100 m of creek
   p = { bees, owls, roots: true = still there; workers: 0..200; days: 14..28 of bloom; traps, bags: true = done by hand } */
const SVC = {
  months: 12, tick: 1 / 60, acres: 3, treesPerAcre: 112, flowers: 28000, /* Scientific American 2011, from USDA tree counts; about 1 flower in 4 ends as an almond (same) */
  keep: 0.25,
  noBees: 0.10, /* share of a full crop with no bee: estimate. Between bagged branches, 1.3 % of flowers set against 57 % with bees, and branches blown with bought pollen, 17 % (UC trial 2015, variety Monterey, SJV Trees and Vines): 2 % to 30 % */
  handSet: 0.5, /* share of brushed flowers that end as almonds: estimate, a little under the 57 % set with bees */
  handPerHour: 200, hours: 8, /* brush: 150-200 flowers an hour, measured on custard apples (Queensland DPI); none found for almonds */
  beePerMin: 5.5, /* one honey bee in almonds: 4.6 to 6.5 flowers a minute (Apidologie 2021) */
  wage: 16.90, /* California minimum wage, 2026 */
  hivesPerAcre: 2, hive: 209, /* USDA 2025: almond growers RENT these bees */
  lbPerAcre: 1980, price: 2, /* USDA 2024; dollars a pound: estimate */
  owlRodents: 3466, owlLow: 1821, owlHigh: 7563, owlGopher: 0.175, /* one barn owl family in a year, over all its hunting ground; share that are gophers (Johnson & St. George 2020, Napa) */
  gopherMax: 60, gopherR: 2, owlTake: 0.9, /* on these 3 acres: estimates, set so that owls keep numbers 45 % lower: vineyards with more owls had 38-52 % fewer rodents (Humboldt State, 2026) */
  trapDay: 10, /* caught by one trapper in a day: estimate, as in the worked problem */
  bankLength: 100, bankHeight: 2, bankRoots: 0.3, /* m of bank lost in a winter with trees and roots: estimates */
  bankBare: 2.15, /* times as fast without: farm banks wore back 80-150 % faster than forest banks (Micheli, Kirchner & Larsen 2004, Sacramento River) */
  bagsPerMetre: 15, bag: 5, /* estimates */
};
SVC.trees = SVC.acres * SVC.treesPerAcre; SVC.full = SVC.trees * SVC.flowers * SVC.keep;
function svcDays(p) { return bdClamp(p.days == null ? 21 : +p.days, 14, 28); }
/* worker-days needed to brush enough flowers for a full crop with no bees */
function svcNeed() { return SVC.full * (1 - SVC.noBees) / SVC.handSet / (SVC.handPerHour * SVC.hours); }
function svcNew(p) { return { t: 0, tick: 0, workDays: 0, bloom: 0, gophers: SVC.gopherMax * (1 - SVC.owlTake / SVC.gopherR), trapped: 0, bank: 0 }; }
/* "Every flower needs pollen carried to it in the few weeks it is open. Gophers breed; owls or traps take some. In winter the creek cuts the bank, twice as fast with no roots in it." */
function svcStep(s, p, dt) {
  if (!(dt > 0)) return s; s.t = Math.min(SVC.months, s.t + dt); const C = SVC, end = Math.floor(s.t / C.tick + 1e-6), h = C.tick, bl = svcDays(p) / 30;
  while (s.tick < end) {
    const m = (s.tick + 0.5) * h; s.tick++;
    if (m < bl) { s.workDays += bdClamp(+p.workers || 0, 0, 200) * h * 30; s.bloom = Math.min(1, s.bloom + h / bl); } else s.bloom = 1;
    const g = s.gophers, hunt = (p.owls ? C.owlTake : 0) * g * h / 12, trap = !p.owls && p.traps ? C.owlTake * g * h / 12 : 0;
    s.gophers = Math.max(0, g + C.gopherR * g * (1 - g / C.gopherMax) * h / 12 - hunt - trap); s.trapped += trap;
    if (m >= 9) s.bank += C.bankRoots * (p.roots || p.bags ? 1 : C.bankBare) * h / 3; /* November to January */
  }
  return s;
}
/* share = nuts against a full crop. bill = what people did, never what an animal is worth */
function svcRead(s, p) {
  const C = SVC, brushed = Math.min(C.trees * C.flowers, s.workDays * C.hours * C.handPerHour), wild = p.bees ? 1 : C.noBees, share = Math.min(1, wild * s.bloom + brushed * C.handSet / C.full);
  const trapDays = s.trapped / C.trapDay, bags = p.bags && !p.roots && s.t > 9 ? C.bagsPerMetre * C.bankLength : 0;
  const bill = [{ what: 'hives', cost: p.bees ? C.hivesPerAcre * C.acres * C.hive : 0 }, { what: 'brushing', cost: s.workDays * C.hours * C.wage }, { what: 'traps', cost: trapDays * C.hours * C.wage }, { what: 'sandbags', cost: bags * C.bag }];
  return { t: s.t, bloom: s.bloom, petalsOpen: s.t < svcDays(p) / 30, share, nuts: Math.round(C.full * share), brushed: Math.round(brushed), workDays: s.workDays, workDaysNeeded: p.bees ? 0 : svcNeed(),
    crop: C.acres * C.lbPerAcre * C.price * share, gophers: Math.round(s.gophers), trapDays, bankLost: s.bank, soil: s.bank * C.bankLength * C.bankHeight, bill, total: bill.reduce((a, b) => a + b.cost, 0) };
}
function svcAfter(p, months) { return svcRead(svcStep(svcNew(p), p, months == null ? 12 : months), p); }
/* nuts at harvest: 'same' (90 % or more) | 'fewer' (half to 90 %) | 'less' (under half) */
function svcAnswer(p) { const r = svcAfter(p, 6).share; return r >= 0.9 ? 'same' : r >= 0.5 ? 'fewer' : 'less'; }

/* ═════════════ D6.2 threats ═════════════ unit: years since the houses were built. 200 hectares of canyon, half built on
   p = { blocks: 1..10, strips: bool, cats: bool (true = let out) }
   Soulé and others 1988, Conservation Biology 2:75, read page by page: 37 San Diego canyons, 8 kinds of bird that need chaparral. */
const THR = {
  hectares: 100, years: 50, tick: 0.1,
  /* first to go -> last to go, as the paper gives it (p. 85); pairs on a hectare from its Table 6. Cactus wren: found in 1 of 37 canyons, so it stands first here; its number is an estimate */
  birds: [
    { id: 'cactusWren', name: 'cactus wren', pairs: 0.25 }, { id: 'gnatcatcher', name: 'gnatcatcher', pairs: 0.25 }, { id: 'roadrunner', name: 'roadrunner', pairs: 0.02 }, { id: 'quail', name: 'California quail', pairs: 0.96 },
    { id: 'thrasher', name: 'California thrasher', pairs: 1.10 }, { id: 'towhee', name: 'spotted towhee', pairs: 1.29 }, { id: 'bewick', name: 'Bewick’s wren', pairs: 1.75 }, { id: 'wrentit', name: 'wrentit', pairs: 2.5 }],
  /* their equation (Table 5, step 4): kinds left = 4.58 - 1.42 ln(years) + (0.56 + 0.79) ln(hectares, all chaparral) + 0.67 x (1..3). It explains 91 % of the differences between their 36 canyons (we checked against their tables).
     Their hunt number is 1 with gray foxes there, 3 with coyotes and no foxes; they read it as a sign of cats too. Using it for cats alone is our step (see Crooks & Soulé 1999, Nature 400:563: coyotes keep cats away; 35 hunting cats round a 20-hectare canyon bring home about 525 birds a year) */
  a: 4.58, age: 1.42, area: 1.35, hunt: 0.67,
  spread: 0.67, /* one patch against another: the mean miss of the equation on their own 36 canyons */
  link: 0.8, /* strips: patches joined by brush act as one of 0.8 x the total. The size is an estimate; the paper says strips "should eliminate or minimize" the loss */
};
/* "Kinds left goes up with the size of the patch and down with the years. Free cats push it down further." small shifts make patches differ */
function thrKinds(ha, years, cats, shift) {
  if (!(ha > 0)) return 0; if (!(years > 0)) return THR.birds.length;
  const s = THR.a - THR.age * Math.log(Math.max(years, 0.1)) + THR.area * Math.log(ha) + THR.hunt * (cats ? 1 : 3) + (shift || 0) * bdClamp(years / 5, 0, 1);
  return bdClamp(s, 0, THR.birds.length);
}
/* each patch's own luck, evenly spread so that the mean is nought; one block has none */
function thrShift(i, n) { if (n < 2) return 0; const o = [...Array(n)].map((_, k) => k).sort((a, b) => bdHash(a, 77) - bdHash(b, 77)); return THR.spread * 1.8 * (o.indexOf(i) / (n - 1) - 0.5) * 2 / 1.2; }
function thrBlocks(p) { return bdClamp(Math.round(p.blocks == null ? 1 : +p.blocks), 1, 10); }
/* which kinds live in patch i after so many years: true/false in the order of THR.birds. Always the same kinds first */
function thrPatch(p, i, years) {
  const n = thrBlocks(p), ha = THR.hectares / n, e = p.strips && n > 1 ? Math.max(ha, THR.hectares * THR.link) : ha, k = Math.min(thrKinds(THR.hectares, years, p.cats), thrKinds(e, years, p.cats, p.strips ? 0 : thrShift(i, n))) /* a piece never holds more than the whole did */, all = THR.birds.length;
  return THR.birds.map((b, j) => k >= all - j - 0.5);
}
function thrNew(p) { return { t: 0 }; }
function thrStep(s, p, dt) { if (dt > 0) s.t = Math.min(THR.years, s.t + dt); return s; }
/* kinds = kinds in the whole plan; patches[i] = { has[8], kinds, pairs }; one point of colour can stand for `pairs` */
function thrRead(s, p) {
  const n = thrBlocks(p), ha = THR.hectares / n, patches = [...Array(n)].map((_, i) => { const has = thrPatch(p, i, s.t); return { has, kinds: has.filter(Boolean).length, pairs: THR.birds.map((b, j) => has[j] ? b.pairs * ha : 0) }; });
  const any = THR.birds.map((b, j) => patches.some(q => q.has[j]));
  return { t: s.t, hectares: ha, patches, any, kinds: any.filter(Boolean).length, perPatch: patches.reduce((a, q) => a + q.kinds, 0) / n, silent: patches.filter(q => q.kinds === 0).length, gone: THR.birds.filter((b, j) => !any[j]).map(b => b.id) };
}
function thrAfter(p, years) { return thrRead({ t: years == null ? THR.years : years }, p); }
/* Plan A = one block, Plan B = p (its blocks and strips), same cats: 'A' | 'B' | 'same' by kinds of bird in the whole plan */
<<<<<<< HEAD
/* kinds left in this plan: 'seven' (7 or 8) | 'five' (5 or 6) | 'four' (4 or fewer) */
function thrLeft(p, years) { const n = thrAfter(p, years).kinds; return n >= 7 ? 'seven' : n >= 5 ? 'five' : 'four'; }
=======
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
function thrAnswer(p, years) { const a = thrAfter({ blocks: 1, cats: p.cats }, years).kinds, b = thrAfter(p, years).kinds; return a > b ? 'A' : b > a ? 'B' : 'same'; }

/* ═════════════ D6.3 solutions ═════════════ unit: years. Santa Cruz Island from 2000
   p = { pens, eagles, pigs, bald, vaccine, land }  each = the year it starts, 2000..2008, or null/false = not used */
const SOL = {
  from: 2000, to: 2015, tick: 1 / 60,
  fox0: 55, room: 2000, /* grown foxes in 2000-01 (recovery plan 2015); room fitted. Counted 2,150 in 2016, 1,889 to 2,447 (TNC report) */
  grow: 0.44, /* a year with no eagles: fitted with the room to the six counts from 2006 to 2016, mean error 12 %. PNAS 2002 uses 0.32 */
  eagle0: 12, /* six nesting pairs known (Collins and others 2009); the true number was not counted */
  perEagle: 0.065, /* share of the foxes one eagle takes in a year while pigs are plenty: fitted to the fall of about 90 % in 6 years, 1993-98 (Roemer and others 2001) */
  noPigs: 2.94, /* foxes went from 17.5 % to 51.5 % of one eagle pair's food when the pigs were gone (Collins, Latta & Roemer 2009, PLoS ONE 4:e7005) */
  eagleDie: 0.09, /* a year, with no pigs and so no chicks (Roemer, Donlan & Courchamp 2002, PNAS 99:791) */
  eagleMove: 0.8, /* a year, while people catch and move them: fitted to 44 moved from 1999 to 2006 */
  eagleCome: 0.4, baldStop: 0.5, /* new ones a year while pigs are there; share kept away by bald eagles: estimates */
  pigs0: 5036, pigYears: 1.25, /* removed in about 15 months, 2005-06 (recovery plan; Collins 2009) */
  penFoxes: 18, pups: 14.2, wait: 2, seasons: 6, /* 18 taken in, 85 pups in 6 seasons, then the pens were closed and all let out (recovery plan). First let out after 2 years: our rule; the real team held them back until the eagles were gone */
  lost: 0.58, /* 7 of the first 12 let out were killed by eagles within 5 weeks */
  /* published counts to set beside the model. Methods differ from year to year, so the points jump */
  counts: [[2001, 55, 'grown-up foxes'], [2006, 207, 'estimate of the island'], [2008, 497, 'grown-up foxes'], [2011, 1302, 'with pups'], [2013, 1354, 'all'], [2014, 1437, 'grown-up foxes'], [2016, 2150, 'all']],
  kinds: { pens: 'breed in pens and release', eagles: 'move the hunters away', pigs: 'remove a newcomer species', bald: 'bring a lost species back', vaccine: 'prevent disease', land: 'protect the land' },
  real: { land: 2000, eagles: 2000, pens: 2002, bald: 2002, vaccine: 2004, pigs: 2005 }, /* eagle moving began in November 1999; the vaccine year is an estimate */
};
function solOn(p, k, year) { const y = p[k]; return y !== null && y !== undefined && y !== false && year >= +y; }
function solNew(p) { return { t: SOL.from, tick: 0, fox: SOL.fox0, eagle: SOL.eagle0, pigs: SOL.pigs0, pen: 0, penned: false, freed: 0, eaten: 0, moved: 0, hist: [[SOL.from, SOL.fox0, SOL.eagle0, SOL.pigs0, 0]] }; }
/* "Foxes add more than four for every ten each year if nothing hunts them. Each golden eagle takes its share, and three times as much when there are no pigs to eat. Without pigs the eagles raise no chicks, but the old ones live on for years." */
function solStep(s, p, dt) {
  if (!(dt > 0)) return s; const C = SOL, h = C.tick; s.t = Math.min(C.to, s.t + dt); const end = Math.floor((s.t - C.from) / h + 1e-6);
  while (s.tick < end) {
    const y = C.from + s.tick * h, whole = s.tick % 60 === 0; s.tick++;
    if (solOn(p, 'pigs', y)) s.pigs = Math.max(0, s.pigs - C.pigs0 / C.pigYears * h);
    const pig = s.pigs / C.pigs0, few = C.perEagle * (1 + (C.noPigs - 1) * (1 - pig));
    if (!s.penned && solOn(p, 'pens', y)) { s.pen = Math.min(C.penFoxes, s.fox); s.fox -= s.pen; s.penned = true; }
    if (s.pen > 0) { const shut = whole && solOn(p, 'pens', y - C.seasons); s.pen += C.pups * h;
      if (whole && solOn(p, 'pens', y - C.wait)) { const out = Math.max(0, s.pen - (shut ? 0 : C.penFoxes)), die = out * C.lost * Math.min(1, s.eagle / C.eagle0 * 2); s.pen -= out; s.freed += out; s.eaten += die; s.fox += out - die; } }
    const kill = Math.min(s.fox, few * s.eagle * s.fox * h), born = C.grow * s.fox * (1 - s.fox / C.room) * h; s.fox = s.fox + born - kill; s.eaten += kill; if (s.fox < 2) s.fox = 0; /* one fox alone is the end */
    /* eagles: with pigs a full island replaces its losses */
    const come = pig > 0.05 && s.eagle < C.eagle0 ? C.eagleCome * (solOn(p, 'bald', y - 3) ? 1 - C.baldStop : 1) : 0, move = solOn(p, 'eagles', y) ? C.eagleMove * s.eagle : 0;
    s.moved += move * h; s.eagle = Math.max(0, s.eagle + (come - move - C.eagleDie * (1 - pig) * s.eagle) * h); if (pig <= 0.05 && move > 0 && s.eagle < 0.5) { s.moved += s.eagle; s.eagle = 0; }
    if (s.tick % 60 === 0) s.hist.push([C.from + s.tick / 60, s.fox, s.eagle, s.pigs, s.pen]);
  }
  return s;
}
/* foxes = in the wild; whole animals to draw */
function solRead(s, p) {
  return { t: s.t, foxes: Math.round(s.fox), inPens: Math.round(s.pen), eagles: Math.round(s.eagle), pigs: Math.round(s.pigs), freed: Math.round(s.freed), eaten: Math.round(s.eaten), eaglesMoved: Math.round(s.moved), bald: solOn(p, 'bald', s.t),
    foxPerEagle: s.fox * SOL.perEagle * (1 + (SOL.noPigs - 1) * (1 - s.pigs / SOL.pigs0)), used: Object.keys(SOL.kinds).filter(k => solOn(p, k, s.t)) };
}
function solAfter(p, year) { return solRead(solStep(solNew(p), p, (year == null ? SOL.to : year) - SOL.from), p); }
/* foxes in the wild that year (2012 if not given: ten years after the pens opened): 'many' (over 1,000) | 'hundreds' (200-1,000) | 'fifty' (25-199) | 'none' (under 25). The sheet has no 'hundreds': add it */
function solAnswer(p, year) { const n = solAfter(p, year == null ? 2012 : year).foxes; return n > 1000 ? 'many' : n >= 200 ? 'hundreds' : n >= 25 ? 'fifty' : 'none'; }

/* ═════════════ D6.4 evaluate ═════════════ unit: years. Mountain lions of the Santa Monica Mountains
   p = { choice: 'none'|'bridge'|'tunnel'|'truck', every: years between newcomers (0 = none ever come), harm: 'grows'|'none'|'now', budget: million dollars, seed }
   For a bridge or tunnel `every` is a QUESTION, not a fact: nobody knows yet. Make the student choose it, "what if...".
   Benson and others 2016, Proc. R. Soc. B 283:20160957. Our lions live by simpler rules, tuned to the four risks in their Table 1. */
const EVL = {
  years: 50, females: 5, males: 2, youngF: 2, youngM: 2, kittens: 4, /* 15 at the start, 9 females and 6 males; at most 6 grown females and 2 grown males find room (Benson) */
  roomF: 6, roomM: 2, litter: [2, 2, 2, 3, 3, 3, 4, 4], /* mean 2.88 (Benson) */
  liveF: 0.885, liveM: 0.755, liveYoung: 0.68, liveKit: 0.745, breed: 0.73, oldest: 15, /* a year: fitted to 21, 15, 7 and 3 in 100 */
  arrive: 0.54, /* a newcomer lives to find a place: estimate */
  harm: 0.16, /* cut in every chance of living when close breeding does full harm: fitted to 99.7 in 100 and a middle time of 14.5 years (Benson, from Florida panthers) */
  gen: 7, harmFrom: 0.15, harmFull: 0.35, /* the harm starts and is full when this share of the inherited variety is lost: estimates */
  fresh: 0.35, /* how much of the lost variety one newcomer that breeds puts back: fitted to 73-94 % kept */
  risk: { '0': 0.215, '13': 0.153, '4': 0.072, '2': 0.027 }, /* published chance of dying out in 50 years with no harm from close breeding, mean of the two columns */
  options: {
    none: { cost: 0, ready: 0, lasts: 50, helps: 0 },
    bridge: { cost: 114, ready: 5, lasts: 75, helps: 3, perYear: 0 }, /* 114 million dollars; begun April 2022, opened 2 December 2026. 75 years = the usual design life of a road bridge; upkeep not published */
    tunnel: { cost: 40, ready: 4, lasts: 75, helps: 2, perYear: 0 }, /* 12.5 million under the 4 lanes of Highway 17; 38-42 million is the estimate for the next one there. Ten lanes: not priced by anyone. Time and life: estimates */
    truck: { cost: 0.008, ready: 1, lasts: 0, helps: 1, perYear: 0 } /* per lion: 8,000 dollars, Florida's estimate for Texas pumas (second hand). Not tried here */
  },
  hides: 'A culvert and a road underpass are already there. One lion, P-64, used the culvert in 2018; he was only the fifth lion in 16 years known to have crossed the 101 (National Park Service).'
};
function evlStart(p) { return Object.keys(EVL.options).includes(p.choice) ? p.choice : 'none'; }
function evlEvery(p) { return evlStart(p) === 'none' ? 0 : Math.max(0, +p.every || 0); }
function evlNew(p) {
  const C = EVL, L = [], add = (n, f, age) => { for (let i = 0; i < n; i++) L.push({ f, age: age + i, wait: i % 2, id: L.length }); };
  add(C.females, true, 3); add(C.males, false, 4); add(C.youngF, true, 1); add(C.youngM, false, 1); add(2, true, 0); add(2, false, 0); L.slice(-4).forEach(x => { x.age = 0; });
  return { t: 0, year: 0, lions: L, variety: 1, came: 0, next: 15, spent: 0, rng: bdRng(1000 + (p.seed | 0) * 7919), hist: [[0, L.length, 1]] };
}
/* how much of the harm is felt now, 0..1 */
function evlHarm(s, p) { return p.harm === 'none' ? 0 : p.harm === 'now' ? 1 : bdClamp((1 - s.variety - EVL.harmFrom) / (EVL.harmFull - EVL.harmFrom), 0, 1); }
/* "Each year every lion lives or dies by chance; grown females have cubs if there is a grown male; young ones must find an empty home range or be lost. With few parents, the family's variety shrinks, and then fewer cubs and grown ones live." */
function evlYear(s, p) {
  const C = EVL, r = s.rng, cut = 1 - C.harm * evlHarm(s, p); s.year++;
  s.lions = s.lions.filter(x => { const q = x.age === 0 ? C.liveKit : x.home === undefined && x.age < 3 ? C.liveYoung : x.f ? C.liveF : C.liveM; x.age++; return r() < q * cut && x.age <= C.oldest; });
  const e = evlEvery(p), open = s.year > EVL.options[evlStart(p)].ready;
  if (e > 0 && open && s.lions.length) { const k = Math.floor(s.year / e) - Math.floor((s.year - 1) / e); for (let i = 0; i < k; i++) { s.came++; if (p.choice === 'truck') s.spent += C.options.truck.cost; if (r() < C.arrive) { s.lions.push({ f: false, age: 3, wait: 0, id: s.next++, fresh: true }); } } }
  /* find room: the grown ones already there keep it */
  [[true, C.roomF, 2], [false, C.roomM, 3]].forEach(([f, room, from]) => { const g = s.lions.filter(x => x.f === f && x.age >= from).sort((a, b) => (b.home ? 1 : 0) - (a.home ? 1 : 0) || (b.fresh ? 1 : 0) - (a.fresh ? 1 : 0) || b.age - a.age); g.forEach((x, i) => { if (i < room) x.home = true; else x.lost = true; }); });
  s.lions = s.lions.filter(x => !x.lost);
  const mums = s.lions.filter(x => x.f && x.home), dads = s.lions.filter(x => !x.f && x.home); const fresh = dads.some(x => x.fresh && !x.done);
  if (dads.length) mums.forEach(m => { if (m.wait > 0) { m.wait--; return; } if (r() < C.breed) { const n = C.litter[Math.floor(r() * 8)]; for (let i = 0; i < n; i++) s.lions.push({ f: r() < 0.5, age: 0, wait: 0, id: s.next++ }); m.wait = 1; } });
  const ne = mums.length && dads.length ? 4 * mums.length * dads.length / (mums.length + dads.length) : 1; s.variety *= 1 - 1 / (2 * Math.max(ne, 1) * C.gen);
  if (fresh && mums.length) { dads.forEach(x => { if (x.fresh && !x.done) { x.done = true; s.variety += C.fresh * (1.15 - s.variety); } }); }
  s.variety = Math.min(1, s.variety); if (!s.lions.some(x => x.f)) s.lions = []; /* newcomers are young males: once the last female is gone there will be no more cubs */
  s.hist.push([s.year, s.lions.length, s.variety]);
}
function evlStep(s, p, dt) { if (!(dt > 0)) return s; s.t = Math.min(EVL.years, s.t + dt); while (s.year < Math.floor(s.t + 1e-6)) evlYear(s, p); return s; }
/* close = how alike the family has become, 0..1 */
function evlRead(s, p) { const g = s.lions.filter(x => x.home).length, c = s.lions.filter(x => x.age === 0).length; return { t: s.t, lions: s.lions.length, grown: g, cubs: c, young: s.lions.length - g - c, males: s.lions.filter(x => !x.f).length, came: s.came, close: 1 - s.variety, harm: evlHarm(s, p), gone: s.lions.length === 0, cost: evlCost(p, Math.min(EVL.years, Math.ceil(s.t))) }; }
/* million dollars spent after so many years */
function evlCost(p, years) { const o = EVL.options[evlStart(p)], e = evlEvery(p), y = years == null ? EVL.years : years; return p.choice === 'truck' ? (e > 0 ? o.cost * Math.max(0, Math.floor(y / e) - Math.floor(Math.min(y, o.ready) / e)) : 0) : y > 0 ? o.cost : 0; }
function evlRun(p, seed) { return evlStep(evlNew({ seed }), p, EVL.years); }
/* many runs: alive = runs with lions left at year 50; ends[i] = lions at the end, 0 = gone; goneBy = the middle year of loss */
const EVL_CACHE = {};
function evlMany(p, runs) {
  const n = runs == null ? 20 : runs, k = [evlStart(p), evlEvery(p), p.harm || 'grows', n, p.seed | 0].join('|'); if (EVL_CACHE[k]) return EVL_CACHE[k];
  const ends = [], when = []; let v = 0; for (let i = 0; i < n; i++) { const s = evlRun(p, (p.seed | 0) * 1000 + i + 1), z = s.hist.find(q => q[1] === 0); ends.push(s.lions.length); if (z) when.push(z[0]); else v += s.variety; }
  when.sort((a, b) => a - b); const alive = ends.filter(x => x > 0).length; return EVL_CACHE[k] = { runs: n, ends, alive, share: alive / n, goneBy: when.length ? when[Math.floor(when.length / 2)] : null, variety: alive ? v / alive : 0 };
}
/* the fewest newcomers that keep lions there in at least `goal` of the runs (0.85 if not given): 'none' | 'two' (one every two years) | 'five' (five a year) | 'cannot' */
function evlAnswer(p) { const g = p.goal || 0.85, t = e => evlMany({ choice: e ? 'truck' : 'none', every: e, harm: p.harm }, 300).share >= g; return t(0) ? 'none' : t(2) ? 'two' : t(0.2) ? 'five' : 'cannot'; }
/* the four tests, each 0 (worst) to 3 (best); rank = the student's order, first counts 4, last counts 1. No plan wins every order.
   A bridge or tunnel that no lion uses still helps a few others (coyotes were on the bridge before it opened), but `keeps` shows it does nothing for lions */
function evlScore(p, rank) {
  const c = evlStart(p), o = EVL.options[c], e = evlEvery(p), cost = evlCost(p, EVL.years), keeps = evlMany(p, 100).share, helps = c === 'truck' ? (e > 0 ? o.helps : 0) : c === 'none' ? 0 : e > 0 ? o.helps : 1;
  const s = { cost: cost < 1 ? 3 : cost < 20 ? 2 : cost < 60 ? 1 : 0, helps, lasts: c === 'bridge' || c === 'tunnel' ? 3 : 0, soon: c === 'truck' ? 3 : c === 'none' ? 0 : 1 };
  const order = rank && rank.length ? rank : ['cost', 'helps', 'lasts', 'soon']; if (c === 'none') s.cost = 3;
  return { tests: s, total: order.reduce((a, k, i) => a + (4 - i) * s[k], 0), most: order.reduce((a, k, i) => a + (4 - i) * 3, 0), keeps, cost, inBudget: p.budget == null || cost <= +p.budget };
}

/* ═════════════ D6.5 real ═════════════ unit: weeks from 1 August (week 13 = Halloween, 22 = New Year, 28 = mid-February, 35 = April, 39 = May)
   p = { fields: 0..20, depth: 0..50 cm, start, end: weeks, water: m³ allowed, money: dollars allowed }  a field = 40 hectares (mean in Sesser and others 2018: 45) */
const RIC = {
  weeks: 43, ha: 40, tick: 1 / 7, fieldsMax: 20,
  /* water depth in cm: [too shallow, good from, good to, too deep] */
  shore: { depth: [0, 1, 10, 22], perHa: 20, name: 'sandpipers and their kin' }, /* 0-4 inches; "beyond 8-9 inches unusable for most" (UC Davis rice report 2025). 20 on a hectare: 20.3 in fall fields (Golet and others 2018) */
  duck: { depth: [4, 10, 25, 40], perHa: 30, name: 'ducks that tip up' }, /* 4-10 inches (same report); number: estimate */
  crane: { depth: [1, 7, 16, 25], perHa: 1.9, name: 'sandhill cranes, asleep' }, /* sleep in 3-21 cm, mean 10 (Ivey and others 2014) or 15.5 (Shaskey 2012); 1.9 on a hectare on flooded farmland (Ivey) */
  /* share of the winter's most that is in the valley, by week */
  shoreWhen: [[0, 0.2], [6, 0.4], [13, 0.5], [22, 0.5], [28, 0.6], [32, 1], [37, 1], [40, 0.2], [43, 0.05]], /* about 50,000 in July and May, 500,000 in March and April (Dybala and others 2017); between: estimates */
  duckWhen: [[0, 0.05], [5, 0.1], [9, 0.4], [16, 0.9], [20, 1], [26, 1], [30, 0.5], [35, 0.1], [39, 0.03]], /* many leave from late February (same report); shape: estimate */
  craneWhen: [[4, 0], [7, 0.2], [12, 1], [28, 1], [35, 0.1], [37, 0]], /* arrive September-October, "most depart by April" */
  harvest: [5, 13], /* rice is cut from early September through October: before that the field is still a crop */
  ready: 32, late: 37, /* drained by mid-March: planted as usual; by mid-April: late, but some farmers do it when paid; after that, too late. Ground is worked in March and April, half the rice is sown by 12 May */
  soak: 1, /* cm a week to top up what soaks in and dries off, less the rain: estimate */
  pay: 111, payWeeks: 8 /* dollars a hectare for 8 weeks: 45 dollars an acre, a federal bird programme (New York Times 2014); BirdReturns pays by secret bid */
};
function ricFit(d, x) { return x <= d[0] || x >= d[3] ? 0 : x < d[1] ? (x - d[0]) / (d[1] - d[0]) : x <= d[2] ? 1 : (d[3] - x) / (d[3] - d[2]); }
/* m³ to fill one field once; 1 cm over one hectare = 100 m³ */
function ricFill(depth, ha) { return depth * 100 * (ha == null ? RIC.ha : ha); }
/* the plan as it can really be done: fields already harvested, and only as many as the water and the money reach */
function ricPlan(p) {
  const C = RIC, want = bdClamp(Math.round(+p.fields || 0), 0, C.fieldsMax), depth = bdClamp(+p.depth || 0, 0, 50), a = bdClamp(+p.start || 0, 0, C.weeks), b = bdClamp(p.end == null ? 28 : +p.end, a, C.weeks), wk = b - a;
  const cut = Math.floor(C.fieldsMax * bdClamp((a - C.harvest[0]) / (C.harvest[1] - C.harvest[0]), 0, 1) + 1e-9), each = depth > 0 && wk > 0 ? ricFill(depth) + ricFill(C.soak) * wk : 0, cost = C.pay * C.ha * wk / C.payWeeks;
  const byWater = p.water == null || each === 0 ? Infinity : Math.floor(+p.water / each + 1e-9), byMoney = p.money == null || cost === 0 ? Infinity : Math.floor(+p.money / cost + 1e-9);
  const fields = wk > 0 && depth > 0 ? Math.max(0, Math.min(want, cut, byWater, byMoney)) : 0;
  return { fields, asked: want, depth, start: a, end: b, held: fields < want ? (cut === fields ? 'rice still standing' : byWater === fields ? 'water' : byMoney === fields ? 'money' : 'time') : null, water: each * fields, cost: cost * fields,
    planting: fields === 0 || b <= C.ready ? 'on time' : b <= C.late ? 'late' : 'too late' };
}
/* birds on the fields in one week, if they are flooded then */
function ricBirds(week, fields, depth) {
  const C = RIC, one = (g, w) => fields * C.ha * g.perHa * ricFit(g.depth, depth) * bdLine(w, week); return { shore: one(C.shore, C.shoreWhen), duck: one(C.duck, C.duckWhen), crane: week < 4 ? 0 : one(C.crane, C.craneWhen) };
}
function ricNew(p) { return { t: 0, tick: 0, shore: 0, duck: 0, crane: 0, best: { shore: 0, duck: 0, crane: 0 } }; }
/* "Birds come to the depth they can use, in the weeks they are here. More good fields, more birds." totals are bird-days */
function ricStep(s, p, dt) {
  if (!(dt > 0)) return s; const C = RIC, q = ricPlan(p); s.t = Math.min(C.weeks, s.t + dt); const end = Math.floor(s.t / C.tick + 1e-6);
  while (s.tick < end) { const w = (s.tick + 0.5) * C.tick; s.tick++; if (w >= q.start && w < q.end) { const b = ricBirds(w, q.fields, q.depth); ['shore', 'duck', 'crane'].forEach(k => { s[k] += b[k]; s.best[k] = Math.max(s.best[k], b[k]); }); } }
  return s;
}
/* now = birds today; most = the largest count of the winter (set this against the student's goal) */
function ricRead(s, p) {
  const q = ricPlan(p), wet = s.t >= q.start && s.t < q.end && q.fields > 0, b = wet ? ricBirds(s.t, q.fields, q.depth) : { shore: 0, duck: 0, crane: 0 }, R = o => ({ shore: Math.round(o.shore), duck: Math.round(o.duck), crane: Math.round(o.crane) });
  return { t: s.t, wet, plan: q, now: R(b), most: R(s.best), birdDays: R(s) };
}
function ricAfter(p) { return ricRead(ricStep(ricNew(p), p, RIC.weeks), p); }
/* same water: one field p.deep cm deep (40), or p.split fields (8) each p.deep / p.split deep. More sandpipers in week p.week (30, end of February)?
   'deep' | 'shallow' | 'same' (within 10 %) | 'neither' (no sandpipers either way). The sheet has no 'neither': add it */
function ricAnswer(p) {
  const n = Math.max(1, +p.split || 8), d = p.deep == null ? 40 : +p.deep, w = p.week == null ? 30 : +p.week, a = ricBirds(w, 1, d).shore, b = ricBirds(w, n, d / n).shore, m = Math.max(a, b);
  return m < 1 ? 'neither' : Math.abs(a - b) <= 0.1 * m ? 'same' : a > b ? 'deep' : 'shallow';
}
  /* ============================================================
     THE STAGES — drawn in GL3 with the living things of a3-g7d.js. Every stage reads S.v.
     ============================================================ */
  const kit = () => window.KITMS, G3 = () => window.GL3, A = () => window.A3_7D;
  const fmt = (v, d) => (+v).toLocaleString('en', { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 }), nar = g => g.w < 640;
  function under(S, x, y, near) { const c = S.cam, q = G3().at(S, near), m = q.z / c._k; return near.map((v, i) => v + c.r[i] * (x - q.x) * m - c.u[i] * (y - q.y) * m); }
  function along(S, a, b, e) { const p = G3().at(S, a), q = G3().at(S, b), dx = q.x - p.x, dy = q.y - p.y; return clamp(((e.x - p.x) * dx + (e.y - p.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); }
  function plate(K, w, h, at, text, o) { o = o || {}; const s = K.screen(w, h, Object.assign({ at, rot: o.rot || [Math.PI / 2, 0, 0], px: 512, lit: false }, o.in ? { in: o.in } : {})); s.write = (t, bg, ink) => s.paint(t + (bg || ''), (x, W, H) => { x.fillStyle = bg || o.bg || '#F3EFE2'; x.fillRect(0, 0, W, H); x.fillStyle = ink || o.ink || '#1E2630'; let f = H * .62; do { x.font = '700 ' + f + 'px "IBM Plex Sans",sans-serif'; f *= .95; } while (x.measureText(t).width > W * .92); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, W / 2, H * .54); }); s.write(text); return s; }
  const skin = { color: '#FFFFFF', vertexColors: true, roughness: .7 };
  const body = (K, geo, o) => K.mesh(geo, o && o.mat || 'matt', Object.assign({ m: Object.assign({}, skin, { side: K.T.DoubleSide }, o && o.mm) }, o));
  const turn = (K, z, x, y) => { const T = K.T; return new T.Quaternion().setFromEuler(new T.Euler(x || 0, y || 0, z || 0, 'ZYX')); };
  /* ---------------- 1 · if nature sent a bill ---------------- */
  const ORC = { cols: 28, rows: 12, dx: .108, dy: .128, y0: -.18, hive: [-1.74, .10], box: [1.72, .30], cut: [1.30, -1.12], bill: [-1.34, -.98] };
<<<<<<< HEAD
  /* two branches close up, nine flowers on each */
  const BRN = [[.06, -1.20, .26], [1.18, -1.20, .26]], flowerAt = (k, i) => [BRN[k][0] - .42 + i * .105, BRN[k][1] - .02, BRN[k][2] - .06 + .085 * ((i * 2) % 3) + .014 * i];
  function drawServices(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, O = ORC;
    const sc = G.scene(S, 'svc2' + p.jobs, K => {
=======
  function drawServices(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, O = ORC;
    const sc = G.scene(S, 'svc', K => {
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
      const T = K.T, r = a.rng(4); K.sky({ elevation: 16, azimuth: 235, clouds: .4, haze: .7, r: 60 });
      const hz = (x, y) => .015 * (a.fbm(x * 3, y * 3, 3) - .5) + .9 * a.smooth(3.4, 6.6, y) * a.fbm(x * .6 + 3, y * .6, 4); a.land(K, 11, 10.4, hz, (x, y, z, s) => { const n = a.fbm(x * 4, y * 4, 4), m = a.fbm(x * 30, y * 30, 3), row = Math.abs(x) < 1.6 && y > -.3 && y < 1.4 ? .5 + .5 * Math.cos((y - O.y0) / O.dy * TAU) : 0; let c = a.mixc(a.hex('#7E9A44'), a.hex('#A0A858'), n); c = a.mixc(c, a.hex('#9A7E54'), row * .75); if (y > 3) c = a.mixc(c, a.hex('#8A8A6A'), .6); return c.map(q => q * (.72 + .45 * m)); }, { nx: 240, at: [0, 1.7], bump: 1.3 });
      const NT = O.cols * O.rows, trees = a.many(K, NT, a.almond(K)), TP = [...Array(NT)].map((_, i) => [((i % O.cols) - (O.cols - 1) / 2) * O.dx + .012 * (r() - .5), O.y0 + Math.floor(i / O.cols) * O.dy, .20 + .035 * r(), r() * TAU, r()]); TP.forEach((q, i) => trees.at(i, q[0], q[1], hz(q[0], q[1]), q[2], turn(K, q[3]))); trees.done(); const far = a.many(K, 500, a.almond(K), { cast: false }), fp = [...Array(500)].map((_, i) => [((i % 50) - 24.5) * .20, 1.75 + Math.floor(i / 50) * .24]); fp.forEach((q, i) => far.at(i, q[0], q[1], hz(q[0], q[1]), .26, turn(K, i))); far.done();
      const petals = K.swarm(420, new T.CircleGeometry(1, 6), 'glow', { cast: false, m: { color: '#FFF4F6', side: T.DoubleSide } }), pz = [...Array(420)].map(() => [(r() - .5) * 3, O.y0 + 1.5 * r(), r(), r()]);
      /* bees, and the rented hives they came in */
      const hives = K.group({ at: [O.hive[0], O.hive[1], 0] }); for (let i = 0; i < 6; i++) { K.box([.13, .11, .10], 'plastic', { in: hives, at: [(i % 3 - 1) * .16, Math.floor(i / 3) * .15, .055], m: { color: ['#F2EFE4', '#CFE0EC', '#F0E2B8'][i % 3] } }); K.box([.14, .12, .016], 'steel', { in: hives, at: [(i % 3 - 1) * .16, Math.floor(i / 3) * .15, .112] }); } const bees = a.many(K, 260, a.bee(K), { cast: false }), bz = [...Array(260)].map(() => [r(), r(), r(), Math.floor(r() * NT)]);
      /* an owl box on its pole, and the owl that hunts at night */
      const pole = K.group({ at: [O.box[0], O.box[1], 0] }); K.cyl(.012, .62, 'wood', { in: pole }); K.box([.15, .13, .16], 'wood', { in: pole, at: [0, 0, .69], m: { color: '#A07A50' } }); K.cyl(.028, .012, 'matt', { in: pole, at: [0, -.066, .71], dir: [0, -1, 0], m: { color: '#1E1814' } }); const owl = body(K, a.bird(K, 'owl', Object.assign({ fly: 1 }, a.BIRD.owl))), owl2 = body(K, a.bird(K, 'owl', a.BIRD.owl), { in: pole, at: [0, -.01, .77], rot: [0, 0, -1.9] }); owl.scale.setScalar(.30); owl2.scale.setScalar(.20);
      const md = a.many(K, 64, a.mound(K)), go = [0, 1, 2].map(() => { const m = body(K, a.beast(K, 'gopher', 1)); m.scale.setScalar(.75); return m; }), mp = [...Array(64)].map((_, i) => [((i * .618) % 1 - .5) * 2.9, O.y0 + .06 + ((i * .7549) % 1) * 1.4 - .07]); const trap = K.swarm(12, new T.BoxGeometry(.05, .03, .02), 'steel', {}); for (let i = 0; i < 12; i++) trap.at(i, mp[i * 3][0] + .05, mp[i * 3][1], .014); trap.done();
      const men = a.many(K, 200, a.person(K)), lad = K.swarm(200, new T.BoxGeometry(.05, .012, .13), 'wood', { m: { color: '#C9A877' } });
      /* the creek bank, cut out and enlarged: its face wears back in winter */
      const B = K.group({ at: [O.cut[0], O.cut[1], -.04] }); K.box([1.02, .46, .03], 'wood', { in: B, at: [0, 0, -.02], m: { color: '#7C5D3E' } }); const bank = K.box([1, .40, .22], 'soil', { in: B, at: [0, 0, .11], bevel: .006 }), top = K.box([1, .40, .012], 'matt', { in: B, at: [0, 0, .225], bevel: 0, m: { color: '#7E9A44' } }), cw = K.box([1, .40, .07], 'liquid', { in: B, at: [0, 0, .035], bevel: 0, order: 4, m: { color: '#4A8EA0', opacity: .7 } }); const roots = K.group({ in: B }); [0, 1, 2].forEach(i => { const tr = body(K, a.broadleaf(K), { in: roots, at: [-.02 - i * .15, -.05 + (i % 2) * .08, .22] }); tr.scale.setScalar(.34); for (let j = 0; j < 7; j++) { const w = -.3 - j * .4; K.tube([[-.02 - i * .15, -.05, .22], [-.02 - i * .15 + .10 * Math.cos(w), -.12, .16], [-.02 - i * .15 + .20 * Math.cos(w * 1.1), -.205, .06 + .02 * (j % 3)]], .0055, 'matt', { in: roots, seg: 5, steps: 8, m: { color: '#C99A6A' } }); } }); const sand = K.group({ in: B }); for (let i = 0; i < 18; i++) { const m = body(K, a.sack(K), { in: sand, at: [.17 + .012 * Math.floor(i / 6), -.17 + (i % 6) * .068, .04 + Math.floor(i / 6) * .055] }); m.scale.setScalar(.11); m.material.color.set('#C8B48A'); }
      const stake = K.rod([0, 0, 0], [0, 0, .30], .006, 'gloss', { in: B, m: { color: '#D8432E' } }); stake.position.set(.16, -.21, 0);
      /* the bill, printed as the work is done */
      const paper = K.screen(.86, .62, { at: [O.bill[0], O.bill[1], .27], rot: [1.15, 0, 0], px: 760, lit: false, side: T.DoubleSide }); let lk = '';
<<<<<<< HEAD
      /* the net over the right half, and two branches close up: a bee works one, the student the other */
      const net = K.group(), nx0 = .03, nx1 = 1.56, ny0 = O.y0 - .10, ny1 = O.y0 + O.rows * O.dy - .02, nz = .36, NL = K.swarm(120, new T.CylinderGeometry(1, 1, 1, 4).rotateX(Math.PI / 2).translate(0, 0, .5), 'plastic', { in: net, cast: false, m: { color: '#2E6E7E', transparent: true, opacity: .85 } }); let nn = 0; const nq = new T.Quaternion(), za = new T.Vector3(0, 0, 1), seg = (u, w) => { const d = new T.Vector3(w[0] - u[0], w[1] - u[1], w[2] - u[2]), l = d.length(); nq.setFromUnitVectors(za, d.normalize()); NL.at(nn++, u[0], u[1], u[2], [.0030, .0030, l], nq); };
      for (let i = 0; i <= 16; i++) { const x = nx0 + (nx1 - nx0) * i / 16; seg([x, ny0, nz], [x, ny1, nz]); seg([x, ny0, 0], [x, ny0, nz]); } for (let j = 0; j <= 14; j++) { const y = ny0 + (ny1 - ny0) * j / 14; seg([nx0, y, nz], [nx1, y, nz]); seg([nx0, y, 0], [nx0, y, nz]); } for (let j = 1; j < 4; j++) { seg([nx0, ny0, nz * j / 4], [nx1, ny0, nz * j / 4]); seg([nx0, ny0, nz * j / 4], [nx0, ny1, nz * j / 4]); } NL.done(nn);
      K.box([nx1 - nx0, ny1 - ny0, .004], 'plastic', { in: net, at: [(nx0 + nx1) / 2, (ny0 + ny1) / 2, nz], cast: false, bevel: 0, m: { color: '#7FC4D0', transparent: true, opacity: .20 } }); K.box([nx1 - nx0, .004, nz], 'plastic', { in: net, at: [(nx0 + nx1) / 2, ny0, nz / 2], cast: false, bevel: 0, m: { color: '#7FC4D0', transparent: true, opacity: .18 } });
      const br = K.group(), pet = K.swarm(90, new T.CircleGeometry(1, 12), 'matt', { in: br, cast: false, m: { color: '#FFF1F4', side: T.DoubleSide } }), eye = K.swarm(18, new T.SphereGeometry(1, 10, 8), 'gloss', { in: br, m: { color: '#FFFFFF' } }); [0, 1].forEach(k => { const b = BRN[k]; K.tube([[b[0] - .50, b[1] + .03, b[2] - .10], [b[0] - .05, b[1] + .02, b[2]], [b[0] + .48, b[1] + .03, b[2] + .10]], .017, 'wood', { in: br, m: { color: '#6E4A34' } }); }); for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) { const c = flowerAt(k, i); for (let q2 = 0; q2 < 5; q2++) { const w = q2 / 5 * TAU + i; pet.at(k * 45 + i * 5 + q2, c[0] + .040 * Math.cos(w), c[1], c[2] + .040 * Math.sin(w), [.032, .032, 1], new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, 0, 0))); } } pet.done(); br.visible = p.jobs === 'flowers';
      const bigBee = body(K, a.bee(K)), brush = K.group({ scale: 1.5 }); bigBee.scale.setScalar(.12); K.cyl(.007, .20, 'wood', { in: brush, at: [0, 0, .05], m: { color: '#C98A3A' } }); K.lathe([[.012, .05], [.017, .02], [.010, .002], [0, 0]], 'paper', { in: brush, m: { color: '#F4E8C8' } });
      const COL = { bloom: [1.75, 1.62, 1.66], leaf: [.36, .56, .20], nut: [.42, .52, .20], fall: [.66, .46, .18], bare: [.30, .25, .22] }, css = c => 'rgb(' + c.map(u => Math.round(clamp(u, 0, 1) * 255)).join(',') + ')';
      return s => {
        const q = s.v, t = s.ta || 0, m = q.t, open = q.petalsOpen, fl = s.p.jobs === 'flowers', nt = netOn(s.p), bn = s.br; net.visible = nt; B.visible = !fl; br.visible = fl; for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) { const c = flowerAt(k, i), done = k ? bn.you[i] : i < bn.bee; eye.at(k * 9 + i, c[0], c[1] - .006, c[2], done ? .021 : .014); eye.tint(k * 9 + i, done ? '#F2A81E' : '#E8D0A0'); } eye.done(18); bigBee.visible = fl; brush.visible = fl; if (fl) { const c = flowerAt(0, Math.min(8, bn.bee)); bigBee.position.set(c[0] + .012 * Math.sin(t * 9), c[1] - .045, c[2] + .012 * Math.cos(t * 7)); bigBee.rotation.set(0, 0, Math.PI / 2 + .3 * Math.sin(t * 2)); const h = bn.at; brush.position.set(h[0], h[1] - .035, h[2]); brush.rotation.set(-.5, .5 + (bn.on ? .15 * Math.sin(t * 16) : 0), 0); } const k = [Math.floor(m * 10), Math.round(q.share * 20), Math.round(q.out * 20), s.p.bees, nt].join(); if (k !== lk) { lk = k; const C = open ? COL.bloom : m < 1.4 ? a.mixc(COL.bloom, COL.leaf, clamp((m - .5) / .7, 0, 1)) : m < 7 ? COL.leaf : m < 9.5 ? a.mixc(COL.nut, COL.fall, (m - 7) / 2.5) : a.mixc(COL.fall, COL.bare, clamp((m - 9.5) / 1.2, 0, 1)); TP.forEach((z, i) => { const f = .88 + .24 * z[4], carry = m > 3 && m < 7.4 && z[4] < (nt && z[0] < 0 ? q.out : q.share); trees.tint(i, css((carry ? a.mixc(C, [.72, .60, .26], .55) : C).map(u => u * f))); }); fp.forEach((z, i) => far.tint(i, css(C.map(u => u * (.85 + .2 * ((i * .618) % 1)))))); }
        const np = open || m < 1.6 ? 420 : 0; for (let i = 0; i < np; i++) { const z = pz[i], u = (z[2] + t * (open ? .10 : .22)) % 1; petals.at(i, z[0] + .05 * Math.sin(t + i), z[1] - .05, .22 * (1 - u) + .008, .007, turn(K, i, t + i)); } petals.done(np);
        const nb = s.p.bees && open ? 260 : 0; for (let i = 0; i < nb; i++) { const z = bz[i], c0 = TP[(z[3] + Math.floor(t * .35 + z[0] * 3) * 17) % NT], c = nt && c0[0] > -.05 ? [-c0[0] - .10, c0[1], c0[2]] : c0, u = t * (1.2 + z[1]) + z[0] * TAU; bees.at(i, c[0] + .07 * Math.cos(u), c[1] - .05 + .05 * Math.sin(u), c[2] * .75 + .05 * Math.sin(u * 1.7), .042, turn(K, u + 1.6)); } bees.done(nb); hives.visible = s.p.bees;
        pole.visible = s.p.owls && !fl; owl.visible = pole.visible; owl2.visible = pole.visible; const w = t * .5; owl.position.set(1.1 * Math.cos(w), .5 + .55 * Math.sin(w), .52 + .05 * Math.sin(t)); owl.rotation.set(.2, 0, w + Math.PI / 2); const ng = fl ? 0 : Math.min(64, q.gophers); for (let i = 0; i < ng; i++) md.at(i, mp[i][0], mp[i][1], .008, .055 + .03 * ((i * .37) % 1)); md.done(ng); go.forEach((o, i) => { const z = mp[(i * 7 + Math.floor(t * .3 + i * .4)) % Math.max(1, ng)] || mp[0], u = (t * .3 + i * .4) % 1; o.visible = ng > 4; o.position.set(z[0] + .04, z[1] - .02, -.06 + .07 * Math.sin(Math.PI * u)); o.rotation.z = i * 2; }); trap.visible = s.p.traps && !s.p.owls;
        const nm = open ? Math.min(200, Math.round(s.p.workers)) : 0; for (let i = 0; i < nm; i++) { const c1 = TP[(i * 37 + Math.floor(t * .25 + i * .3) * 11) % (nm < 60 ? O.cols * 3 : NT)], c = nt && c1[0] < .06 ? [-c1[0] + .10, c1[1], c1[2]] : c1, wv = .02 * Math.sin(t * 3 + i); men.at(i, c[0] + .045, c[1] - .055, .09, .165, turn(K, 2.2 + wv * 6)); men.tint(i, ['#D8C24A', '#4A7AC0', '#C85A3A', '#E8E4DA'][i % 4]); lad.at(i, c[0] + .055, c[1] - .055, .05, 1, turn(K, 0, .25)); } men.done(nm); lad.done(nm);
=======
      const COL = { bloom: [1.75, 1.62, 1.66], leaf: [.36, .56, .20], nut: [.42, .52, .20], fall: [.66, .46, .18], bare: [.30, .25, .22] }, css = c => 'rgb(' + c.map(u => Math.round(clamp(u, 0, 1) * 255)).join(',') + ')';
      return s => {
        const q = s.v, t = s.ta || 0, m = q.t, open = q.petalsOpen; const k = [Math.floor(m * 10), Math.round(q.share * 20), s.p.bees].join(); if (k !== lk) { lk = k; const C = open ? COL.bloom : m < 1.4 ? a.mixc(COL.bloom, COL.leaf, clamp((m - .5) / .7, 0, 1)) : m < 7 ? COL.leaf : m < 9.5 ? a.mixc(COL.nut, COL.fall, (m - 7) / 2.5) : a.mixc(COL.fall, COL.bare, clamp((m - 9.5) / 1.2, 0, 1)); TP.forEach((z, i) => { const f = .88 + .24 * z[4], carry = m > 3 && m < 7.4 && z[4] < q.share; trees.tint(i, css((carry ? a.mixc(C, [.72, .60, .26], .55) : C).map(u => u * f))); }); fp.forEach((z, i) => far.tint(i, css(C.map(u => u * (.85 + .2 * ((i * .618) % 1)))))); }
        const np = open || m < 1.6 ? 420 : 0; for (let i = 0; i < np; i++) { const z = pz[i], u = (z[2] + t * (open ? .10 : .22)) % 1; petals.at(i, z[0] + .05 * Math.sin(t + i), z[1] - .05, .22 * (1 - u) + .008, .007, turn(K, i, t + i)); } petals.done(np);
        const nb = s.p.bees && open ? 260 : 0; for (let i = 0; i < nb; i++) { const z = bz[i], c = TP[(z[3] + Math.floor(t * .35 + z[0] * 3) * 17) % NT], u = t * (1.2 + z[1]) + z[0] * TAU; bees.at(i, c[0] + .07 * Math.cos(u), c[1] - .05 + .05 * Math.sin(u), c[2] * .75 + .05 * Math.sin(u * 1.7), .042, turn(K, u + 1.6)); } bees.done(nb); hives.visible = s.p.bees;
        pole.visible = s.p.owls; owl.visible = s.p.owls; owl2.visible = s.p.owls; const w = t * .5; owl.position.set(1.1 * Math.cos(w), .5 + .55 * Math.sin(w), .52 + .05 * Math.sin(t)); owl.rotation.set(.2, 0, w + Math.PI / 2); const ng = Math.min(64, q.gophers); for (let i = 0; i < ng; i++) md.at(i, mp[i][0], mp[i][1], .008, .055 + .03 * ((i * .37) % 1)); md.done(ng); go.forEach((o, i) => { const z = mp[(i * 7 + Math.floor(t * .3 + i * .4)) % Math.max(1, ng)] || mp[0], u = (t * .3 + i * .4) % 1; o.visible = ng > 4; o.position.set(z[0] + .04, z[1] - .02, -.06 + .07 * Math.sin(Math.PI * u)); o.rotation.z = i * 2; }); trap.visible = s.p.traps && !s.p.owls;
        const nm = open ? Math.min(200, Math.round(s.p.workers)) : 0; for (let i = 0; i < nm; i++) { const c = TP[(i * 37 + Math.floor(t * .25 + i * .3) * 11) % (nm < 60 ? O.cols * 3 : NT)], wv = .02 * Math.sin(t * 3 + i); men.at(i, c[0] + .045, c[1] - .055, .09, .165, turn(K, 2.2 + wv * 6)); men.tint(i, ['#D8C24A', '#4A7AC0', '#C85A3A', '#E8E4DA'][i % 4]); lad.at(i, c[0] + .055, c[1] - .055, .05, 1, turn(K, 0, .25)); } men.done(nm); lad.done(nm);
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
        const cut = clamp(q.bankLost * .55, 0, .40), wL = 1 - .34 - cut; bank.scale.x = wL; bank.position.x = -.5 + wL / 2; top.scale.x = wL; top.position.x = -.5 + wL / 2; const wW = 1 - wL; cw.scale.x = wW; cw.position.x = .5 - wW / 2; roots.visible = s.p.roots; sand.visible = !s.p.roots && s.p.bags; sand.position.x = -cut;
        paper.paint(q.bill.map(b => Math.round(b.cost)).join() + s.p.bees, (x, W, H) => { x.fillStyle = '#FBF8EE'; x.fillRect(0, 0, W, H); x.fillStyle = '#23303C'; x.textBaseline = 'middle'; x.font = '700 ' + H * .11 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'left'; x.fillText('BILL FOR WORK DONE', W * .05, H * .11); x.fillRect(W * .05, H * .19, W * .9, 3); q.bill.forEach((b, i) => { const y = H * (.29 + i * .135); x.font = '600 ' + H * .092 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'left'; x.fillText(BILLSAY[b.what], W * .05, y); x.textAlign = 'right'; x.fillText('$' + fmt(Math.round(b.cost)), W * .95, y); }); x.fillRect(W * .05, H * .82, W * .9, 3); x.font = '700 ' + H * .115 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'left'; x.fillText('to pay', W * .05, H * .91); x.textAlign = 'right'; x.fillStyle = '#B0321E'; x.fillText('$' + fmt(Math.round(q.total)), W * .95, H * .91); });
      };
    }, { radius: 2.6, focus: [0, .2, .2], light: [-.6, -.6, .7], frame: [[-1.95, -1.36, -.05], [1.95, 1.4, .62]], frameN: [[-1.80, -1.40, -.05], [1.86, 1.2, .60]], view: { theta: -Math.PI / 2, phi: .42 } });
    G.draw(g, S, sc, { bg: '#C8D4DE' });
<<<<<<< HEAD
    const N = nar(g), L = [], fl = p.jobs === 'flowers', hv = [O.hive[0], O.hive[1] + .05, .18], bx = [O.box[0], O.box[1], .70], rt = [O.cut[0] - .25, O.cut[1], .34], wk = fl ? [1.72, -.05, .16] : [-.35, -.52, .05], tp = b => N ? '' : b ? 'tap to lift them out' : 'tap to put them back';
    if (fl) {
      const nr = [.80, O.y0 - .10, .36], B = S.br, h = B.at; G.handle(g, S, nr, 'net', { r: N ? 13 : 15 }); G.handle(g, S, [h[0] + .05, h[1] - .06, h[2] + .10], 'brush', { r: N ? 13 : 15 }); if (!N) G.handle(g, S, wk, 'workers', { r: 13 });
      L.push({ at: nr, text: v.t > 1.3 && p.net ? 'under the net: ' + fmt(v.share * 100) + ' %' : p.net ? 'net: no bee gets in' : 'no net', sub: N ? '' : p.net ? 'tap to lift it off' : 'tap to put it over half the trees', side: 't', r: 12, key: 1, colour: '#FFE08A' }); if (!N) L.push({ at: wk, text: fmt(p.workers) + ' workers', sub: 'pull up for more', side: 't', r: 9, colour: '#FFE08A' });
      L.push({ at: [-.85, .30, .30], text: v.t > 1.3 ? 'outside: ' + fmt(v.out * 100) + ' %' : p.bees ? 'bees from the hives' : 'no bees', sub: N || v.t <= 1.3 ? '' : 'of a full crop', side: 't', key: 1 });
      const b0 = BRN[0], b1 = BRN[1]; L.push({ at: [b0[0] - .1, b0[1], b0[2] - .10], text: 'the bee: ' + B.bee, sub: N ? '' : 'flowers in a minute', side: 'b', key: 1 }, { at: [b1[0] + .1, b1[1], b1[2] - .10], text: 'you: ' + Object.keys(B.you).length, sub: N ? '' : B.t >= 8 ? 'the minute is over: tap the brush' : B.t > 0 ? 'rub each flower' : S.ta ? 'drag the brush over the flowers' : 'after your guess: try the brush', side: 'b', key: 1, colour: '#FFE08A' });
    } else {
      G.handle(g, S, hv, 'bees', { r: N ? 12 : 16 }); G.handle(g, S, bx, 'owls', { r: N ? 12 : 16 }); G.handle(g, S, rt, 'roots', { r: N ? 12 : 16 }); if (!N) G.handle(g, S, wk, 'workers', { r: 14 });
      L.push({ at: hv, text: p.bees ? 'bees, rented' : 'no bees', sub: tp(p.bees), side: 't', r: 9 }, { at: bx, text: p.owls ? 'barn owls' : 'no owls', sub: tp(p.owls), side: 't', r: 9 }, { at: rt, text: p.roots ? 'trees and roots' : 'no roots', sub: tp(p.roots), side: 't', r: 9 }); if (!N) L.push({ at: wk, text: fmt(p.workers) + ' workers', sub: 'with brushes: pull up for more', side: 'r', r: 9, colour: '#FFE08A' });
      if (!N) L.push({ at: [O.cut[0] + .28, O.cut[1] - .2, .06], text: 'creek bank: ' + fmt(v.bankLost, 2) + ' m lost', side: 'b' }, { at: [.1, .95, .26], text: v.t < 1.2 ? 'bloom, ' + fmt(Math.max(0, p.bloomDays - v.t * 30)) + ' days to go' : v.t < 7 ? 'nuts forming: ' + fmt(v.share * 100) + ' % of a full crop' : 'crop: ' + fmt(v.share * 100) + ' % of full', side: 't' });
    }
=======
    const N = nar(g), L = [], hv = [O.hive[0], O.hive[1] + .05, .18], bx = [O.box[0], O.box[1], .70], rt = [O.cut[0] - .25, O.cut[1], .34], wk = [-.35, -.62, .05]; G.handle(g, S, hv, 'bees', { r: N ? 12 : 16 }); G.handle(g, S, bx, 'owls', { r: N ? 12 : 16 }); G.handle(g, S, rt, 'roots', { r: N ? 12 : 16 }); G.handle(g, S, wk, 'workers', { r: N ? 12 : 14 });
    const tp = b => N ? '' : b ? 'tap to lift them out' : 'tap to put them back'; L.push({ at: hv, text: p.bees ? 'bees, rented' : 'no bees', sub: tp(p.bees), side: 't', r: 9 }, { at: bx, text: p.owls ? 'barn owls' : 'no owls', sub: tp(p.owls), side: 't', r: 9 }, { at: rt, text: p.roots ? 'trees and roots' : 'no roots', sub: tp(p.roots), side: 't', r: 9 }, { at: wk, text: fmt(p.workers) + ' workers', sub: N ? '' : 'with brushes: pull up for more', side: 'r', r: 9, colour: '#FFE08A' });
    if (!N) L.push({ at: [O.cut[0] + .28, O.cut[1] - .2, .06], text: 'creek bank: ' + fmt(v.bankLost, 2) + ' m lost', side: 'b' }, { at: [.1, .95, .26], text: v.t < 1.2 ? 'bloom, ' + fmt(Math.max(0, p.bloomDays - v.t * 30)) + ' days to go' : v.t < 7 ? 'nuts forming: ' + fmt(v.share * 100) + ' % of a full crop' : 'crop: ' + fmt(v.share * 100) + ' % of full', side: 't' });
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }
  const BILLSAY = { hives: 'hives rented', brushing: 'brushing by hand', traps: 'gopher trapping', sandbags: 'sandbags' };

  /* ---------------- 2 · the same land, cut two ways ---------------- */
  const CAN = { X: [-1.03, 1.03], s: 1.86, y: .12 }, KINDCOL = ['#E8D8B0', '#7FB4F0', '#C89A5A', '#F0A03A', '#B06A3A', '#E2502E', '#F2F2F2', '#8CE05A'];
  /* n square patches that together are half of the plan */
  function patchRects(n, s) { const c = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / c), side = Math.sqrt(.5 / n) * s, o = []; for (let i = 0; i < n; i++) { const r = Math.floor(i / c), inRow = r === rows - 1 ? n - c * (rows - 1) : c; o.push([((i % c) - (inRow - 1) / 2) * s / c, (r - (rows - 1) / 2) * s / rows, side]); } return o; }
<<<<<<< HEAD
  /* eight perches in front, one for each kind: lit if that kind still sings where the ear lies */
  const PER = { y: -1.30 }, perchAt = (j, N) => [N ? CAN.X[1] - .24 - .70 + j * .20 : -1.17 + j * .335, PER.y, .02], earPos = (p, e) => { const R = patchRects(e.side ? thrBlocks(p) : 1, CAN.s), q = R[Math.min(e.i, R.length - 1)]; return [CAN.X[e.side] + q[0], CAN.y + q[1], .04]; }, BNAME = j => THR.birds[j].name;
  const planeAt = (S, x, y) => { const p = under(S, x, y, [0, -1, 0]), q = under(S, x, y, [0, 1, 0]), u = p[2] / ((p[2] - q[2]) || 1e-6); return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; }, streetAt = [CAN.X[1] - .32, CAN.y - CAN.s / 2 - .09, .03];
  function drawThreats(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, C = CAN, nB = thrBlocks(p);
    const sc = G.scene(S, 'thr2' + nB + p.strips + nar(g), K => {
      const NN = nar(g);
=======
  function drawThreats(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, C = CAN, nB = thrBlocks(p);
    const sc = G.scene(S, 'thr' + nB + p.strips, K => {
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
      const T = K.T, r = a.rng(5); K.sky({ elevation: 12, azimuth: 250, clouds: .4, haze: .8, r: 60 }); K.lamp('#C8D8F8', 5, { at: [0, -1.6, 3] }); a.land(K, 14, 10, (x, y) => -.20 + 1.0 * a.smooth(2.4, 6, y) * a.fbm(x * .6, y * .6, 4), (x, y, z, s) => { const n = a.fbm(x * 2, y * 2, 4), m = a.fbm(x * 20, y * 20, 3); return a.mixc(a.hex('#4E5638'), a.hex('#6E6A48'), n).map(q => q * (.7 + .45 * m)); }, { nx: 180, at: [0, 2], bump: 1.4 });
      const plans = [1, nB].map((n, side) => {
        const x0 = C.X[side], R = patchRects(n, C.s), st = []; if (side && p.strips && n > 1) { const c = Math.ceil(Math.sqrt(n)); R.forEach((q, i) => { if ((i + 1) % c && R[i + 1]) st.push([(q[0] + R[i + 1][0]) / 2, q[1], Math.abs(R[i + 1][0] - q[0]) / 2, .035]); if (R[i + c]) st.push([q[0], (q[1] + R[i + c][1]) / 2, .035, Math.abs(R[i + c][1] - q[1]) / 2]); }); }
        const inP = (x, y) => R.findIndex(q => Math.abs(x - q[0]) < q[2] / 2 && Math.abs(y - q[1]) < q[2] / 2), edge = (x, y) => { let d = -9; R.forEach(q => { d = Math.max(d, q[2] / 2 - Math.max(Math.abs(x - q[0]), Math.abs(y - q[1]))); }); st.forEach(q => { d = Math.max(d, Math.min(q[2] - Math.abs(x - q[0]), q[3] - Math.abs(y - q[1]))); }); return d; }, hz = (x, y) => { const e = edge(x - x0, y - C.y); return -.17 * a.smooth(0, .16, e) * (.7 + .5 * a.fbm(x * 4, y * 4, 3)) + .004; };
        a.land(K, C.s, C.s, hz, (x, y, z, s) => { const e = edge(x - x0, y - C.y), n = a.fbm(x * 7, y * 7, 4), m = a.fbm(x * 40, y * 40, 3); if (e > 0) return a.mixc(a.mixc(a.hex('#8A7A4E'), a.hex('#6E7A44'), n), a.hex('#A08860'), a.smooth(.2, .5, s) * .6).map(q => q * (.7 + .5 * m)); return a.hex('#8E8C86').map(q => q * (.75 + .3 * m)); }, { nx: 190, at: [x0, C.y], skirt: -.24, bump: 1.4 });
        const bush = a.many(K, 1300, a.cushion(K, 1), { cast: false }); let i = 0; for (let k = 0; k < 9000 && i < 1300; k++) { const x = (r() - .5) * C.s, y = (r() - .5) * C.s; if (edge(x, y) < .012) continue; const s = .022 + .034 * r(); bush.at(i, x + x0, y + C.y, hz(x + x0, y + C.y) + .006, [s, s, s * .8]); bush.tint(i, ['#7E9A54', '#66804A', '#98A25E', '#5E7A50'][i % 4]); i++; } bush.done(i);
        const ho = a.many(K, 520, a.house(K)), hw = K.swarm(520, new T.PlaneGeometry(.050, .050), 'glow', { cast: false, m: { color: '#FFD890', transparent: true, opacity: .5 } }); let h = 0; for (let ix = 0; ix < 26; ix++) for (let iy = 0; iy < 20; iy++) { const x = (ix + .5) / 26 * C.s - C.s / 2 + (r() - .5) * .012, y = (iy + .5) / 20 * C.s - C.s / 2; if (edge(x, y) > -.032 || iy % 4 === 3 || ix % 7 === 6) continue; ho.at(h, x + x0, y + C.y, .004, .046, turn(K, (iy % 2) * Math.PI)); ho.tint(h, ['#FFFFFF', '#E8DCC8', '#D8D0C8', '#F0E0D0'][h % 4]); hw.at(h, x + x0, y + C.y - .030, .0065, 1); h++; } ho.done(h); hw.done(h);
        /* birds: one for four pairs, in the colour of their kind */
        const ND = 230, bd = a.many(K, ND, a.bird(K, 'songbird', Object.assign({ far: 1 }, a.BIRD.songbird)), { cast: false }), bp = []; R.forEach((q, pi) => THR.birds.forEach((b, j) => { const nn = Math.max(1, Math.round(b.pairs * 100 / n / 4)); for (let k = 0; k < nn; k++) bp.push([pi, j, q[0] + (r() - .5) * q[2] * .90, q[1] + (r() - .5) * q[2] * .90, r() * TAU, r()]); })); const ncat = 16, ct = a.many(K, ncat, a.beast(K, 'cat', 1)), cp = []; for (let k = 0; k < 900 && cp.length < ncat; k++) { const x = (r() - .5) * C.s, y = (r() - .5) * C.s, e = edge(x, y); if (e > -.02 && e < .06) cp.push([x + x0, y + C.y, r() * TAU]); } cp.forEach((c, k) => ct.at(k, c[0], c[1], hz(c[0], c[1]) + .003, .20, turn(K, c[2]))); ct.done(cp.length); return { bd, bp, hz, x0, ct };
      });
<<<<<<< HEAD
      const yr = K.meter('YEARS', { at: [NN ? C.X[1] + .78 : 1.72, -1.30, -.17], w: .34, h: .20 }), rail = K.group(); K.box([NN ? 1.62 : 2.62, .05, .03], 'wood', { in: rail, at: [NN ? C.X[1] - .24 : 0, PER.y + .03, -.08], m: { color: '#8A6A48' } }); const sing = [...Array(8)].map((_, j) => { const m = body(K, a.bird(K, 'songbird', a.BIRD.songbird), { mat: 'matt' }); const c = perchAt(j, NN); m.position.set(c[0], c[1], c[2]); m.rotation.set(0, 0, .25); m.scale.setScalar(NN ? .17 : .24); return m; }), earRing = K.lathe([[.10, 0], [.13, .02], [.12, .05], [.09, .03], [.10, 0]], 'gloss', { m: { color: '#F2C53A' } });
      return s => { const q = s.v, t = s.ta || 0; plans.forEach((o, side) => { const P = q.plans[side].patches; let n = 0; o.bp.forEach((z, i) => { if (n >= 230 || !P[z[0]].has[z[1]]) return; const u = t * (.5 + z[5]) + z[4], hop = Math.max(0, Math.sin(u)) * .05, x = o.x0 + z[2] + .012 * Math.sin(u * .5), y = C.y + z[3]; o.bd.at(n, x, y, o.hz(x, y) + .06 + hop, .088, turn(K, z[4] + .3 * u)); o.bd.tint(n, KINDCOL[z[1]]); n++; void i; }); o.bd.done(n); o.ct.visible = s.p.cats; }); { const e = s.ear, P = q.plans[e.side].patches[Math.min(e.i, q.plans[e.side].patches.length - 1)], c = s.earAt || earPos(s.p, e); earRing.position.set(c[0], c[1], .02); sing.forEach((m, j) => { const on = P.has[j], c2 = perchAt(j, NN); m.material.color.set(on ? KINDCOL[j] : '#2E3444'); m.position.z = c2[2] + (on ? .012 * Math.max(0, Math.sin(t * 6 + j * 1.7)) : -.01); m.rotation.y = on ? 0 : .35; }); } yr.show(fmt(q.t), 'of 50', '#FFDC9A'); };
    }, { radius: 2.4, focus: [0, 0, 0], light: [-.7, -.4, .6], frame: [[-2.05, -1.40, -.16], [2.05, 1.0, .06]], frameN: [[CAN.X[1] - 1.10, -1.46, -.18], [CAN.X[1] + 1.02, 1.06, .12]], view: { theta: -Math.PI / 2, phi: .86 } });
    G.draw(g, S, sc, { bg: '#C8A894' });
    const N = nar(g), L = [], h2 = [C.X[1] + C.s / 2 + .06, C.y + .45, .02], h3 = [C.X[1] + C.s / 2 + .06, C.y - .35, .02], st = S.street, ea = S.earAt || earPos(p, S.ear); if (st) { const c = g.ctx, w = st.pts.map(q => G.at(S, [q[0], q[1], .03])); c.save(); c.lineCap = 'round'; c.beginPath(); w.forEach((q, i) => i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)); c.strokeStyle = '#3A3C44'; c.lineWidth = 12; c.stroke(); c.setLineDash([8, 8]); c.strokeStyle = '#F2D24A'; c.lineWidth = 2; c.stroke(); c.restore(); }
    const hs = st ? [...st.pts[st.pts.length - 1], .03] : streetAt; G.handle(g, S, hs, 'street', { r: N ? 13 : 15 }); G.handle(g, S, [ea[0], ea[1], .06], 'ear', { r: N ? 12 : 14 }); if (!N) { G.handle(g, S, h2, 'strips', { r: 12 }); G.handle(g, S, h3, 'cats', { r: 12 }); }
    const E = v.plans[S.ear.side].patches[Math.min(S.ear.i, v.plans[S.ear.side].patches.length - 1)], hear = E.has.filter(Boolean).length; if (!st) L.push({ at: streetAt, text: N ? 'street' : 'a new street', sub: N ? '' : nB >= 10 ? 'no room for more' : 'drag it right across Plan B', side: 'r', r: 10, colour: '#FFE08A', key: 1 }); if (!N) L.push({ at: h2, text: p.strips ? 'strips of bushes' : 'no strips', sub: 'tap to change', side: 'r', r: 8 }, { at: h3, text: p.cats ? 'cats out' : 'cats in', sub: 'tap to change', side: 'r', r: 8 });
    ['A', 'B'].forEach((k, i) => { if (N && !i) return; const q = v.plans[i]; L.push({ at: [C.X[i], C.y + C.s / 2 - .02, .03], text: 'Plan ' + k + ': ' + q.kinds + ' of 8 kinds', sub: N ? 'Plan A: ' + v.plans[0].kinds : i ? 'the same wild land, in ' + nB + (nB === 1 ? ' piece' : ' pieces') : 'one big piece', side: 't', colour: i ? '#FFB3A4' : '#A9CFFF', key: 1 }); });
    L.push({ at: [perchAt(0, N)[0] - .10, PER.y, .10], text: N ? hear + ' of 8 here' : 'your ear hears ' + hear + ' of 8 kinds', sub: N ? '' : 'in this piece: drag the ear', side: N ? 't' : 'l', r: 4, key: 1, colour: '#FFE08A' }); if (S.note && S.ta - S.note.t < 3.2 && !(S.ta > .3 && !S.note.t)) L.push({ at: S.note.at, text: S.note.text, side: 't', colour: '#FF9E8E', key: 1 });
=======
      const yr = K.meter('YEARS', { at: [0, -1.10, -.17], w: .34, h: .20 });
      return s => { const q = s.v, t = s.ta || 0; plans.forEach((o, side) => { const P = q.plans[side].patches; let n = 0; o.bp.forEach((z, i) => { if (n >= 230 || !P[z[0]].has[z[1]]) return; const u = t * (.5 + z[5]) + z[4], hop = Math.max(0, Math.sin(u)) * .05, x = o.x0 + z[2] + .012 * Math.sin(u * .5), y = C.y + z[3]; o.bd.at(n, x, y, o.hz(x, y) + .06 + hop, .088, turn(K, z[4] + .3 * u)); o.bd.tint(n, KINDCOL[z[1]]); n++; void i; }); o.bd.done(n); o.ct.visible = s.p.cats; }); yr.show(fmt(q.t), 'of 50', '#FFDC9A'); };
    }, { radius: 2.4, focus: [0, 0, 0], light: [-.7, -.4, .6], frame: [[-1.90, -1.14, -.16], [1.90, 1.0, .06]], frameN: [[-1.96, -1.28, -.18], [1.96, 1.06, .12]], view: { theta: -Math.PI / 2, phi: .86 } });
    G.draw(g, S, sc, { bg: '#C8A894' });
    const N = nar(g), L = [], h1 = [C.X[1], C.y - C.s / 2 - .06, .02], h2 = [C.X[1] + .62, C.y - C.s / 2 - .06, .02], h3 = [C.X[1] - .62, C.y - C.s / 2 - .06, .02]; G.handle(g, S, h1, 'blocks', { r: N ? 12 : 15 }); G.handle(g, S, h2, 'strips', { r: N ? 11 : 13 }); G.handle(g, S, h3, 'cats', { r: N ? 11 : 13 });
    L.push({ at: h1, text: nB + (nB === 1 ? ' piece' : ' pieces'), sub: N ? '' : 'drag left or right to cut', side: 'b', r: 8, colour: '#FFE08A' }, { at: h2, text: p.strips ? 'strips' : 'no strips', sub: N ? '' : 'tap to change', side: 'b', r: 8 }, { at: h3, text: p.cats ? 'cats out' : 'cats in', sub: N ? '' : 'tap to change', side: 'b', r: 8 });
    ['A', 'B'].forEach((k, i) => { const q = v.plans[i]; L.push({ at: [C.X[i], C.y + C.s / 2 - .02, .03], text: 'Plan ' + k + ': ' + q.kinds + ' of 8 kinds', sub: N ? '' : i ? 'in one piece: ' + q.perPatch.toFixed(1) + ' kinds, on average' : 'one big piece', side: 't', colour: i ? '#FFB3A4' : '#A9CFFF' }); });
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }

  /* ---------------- 3 · fifty-five foxes ---------------- */
  const SCI = { bar: [-1.25, -1.50, 1.55], tray: -1.92, tools: ['pens', 'eagles', 'pigs', 'bald', 'vaccine', 'land'] }, TOOLN = { pens: 'breed and release', eagles: 'move golden eagles', pigs: 'remove wild pigs', bald: 'bring back bald eagles', vaccine: 'vaccinate', land: 'protect the land' }, TOOLS6 = { pens: 'pens', eagles: 'eagles', pigs: 'pigs', bald: 'bald eagles', vaccine: 'vaccine', land: 'land' };
  const toolAt = (p, k) => { const i = SCI.tools.indexOf(k), on = p[k] >= 2000; return on ? [SCI.bar[0] + (SCI.bar[2] - SCI.bar[0]) * (p[k] - 2000) / 15, SCI.bar[1], .02 + .10 * SCI.tools.filter((q, j) => j < i && p[q] === p[k]).length * 1.7] : [-1.25 + i * .56, SCI.tray, .045]; };
  function drawSolutions(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, U = SCI;
    const sc = G.scene(S, 'sol', K => {
      const T = K.T, r = a.rng(9); K.sky({ elevation: 32, azimuth: 225, clouds: .35, haze: .5, r: 60 });
      const H = (x, y) => { const e = 1 - Math.pow(Math.abs(x + .10 * y) / 1.95, 2.4) - Math.pow(Math.abs(y - .1 * Math.sin(x * 2)) / .95, 2.4) + .45 * (a.fbm(x * 2, y * 2, 4) - .5); return -.10 * (1 - a.smooth(-.9, 0, e)) - .012 + a.smooth(0, .12, e) * .09 + a.smooth(.15, .9, e) * (.04 + .52 * Math.pow(a.fbm(x * 1.5 + 2, y * 2 + 1, 4), 1.9)); };
      a.land(K, 4.4, 2.7, H, (x, y, z, s) => { const n = a.fbm(x * 5, y * 5, 4), m = a.fbm(x * 34, y * 34, 3); let c = a.mixc(a.hex('#A89A56'), a.hex('#7E8A48'), n); if (a.fbm(x * 3 + 5, y * 3, 3) > .54) c = a.mixc(c, a.hex('#4E6A3A'), .7); c = a.mixc(c, a.hex('#A08A6A'), a.smooth(.35, .6, s)); if (z < .04) c = a.mixc(c, a.hex('#C8B48A'), .6); return c.map(q => q * (.70 + .5 * m)); }, { nx: 230, bump: 1.6 }); const sea = a.sea(K, 4.4, 2.7, H, { deep: '#1A5A86', shallow: '#4EB0B8', sky: '#B8D4E8' });
      const ok = (x, y) => { const z = H(x, y); return z > .07 && z < .45; }, NF = 2200, NP = 260, fox = a.many(K, NF, a.beast(K, 'fox', 1), { cast: false }), fp = a.scatter(NF, 3.7, 1.8, ok, 4).map(q => [q[0], q[1], r() * TAU, .85 + .3 * r()]), pig = a.many(K, NP, a.beast(K, 'pig', 1), { cast: false }), pp = a.scatter(NP, 3.6, 1.7, ok, 8).map(q => [q[0], q[1], r() * TAU]), tree = a.many(K, 330, a.broadleaf(K)); let k = 0; for (let i = 0; i < 6000 && k < 330; i++) { const x = (r() - .5) * 3.8, y = (r() - .5) * 1.9; if (!ok(x, y) || a.fbm(x * 3 + 5, y * 3, 3) < .52) continue; const s = .07 + .06 * r(); tree.at(k, x, y, H(x, y) - .005, s, turn(K, r() * TAU)); tree.tint(k, ['#8FAF60', '#7A9A54', '#A4B870'][k % 3]); k++; } tree.done(k); fp.forEach((q, i) => fox.at(i, q[0], q[1], H(q[0], q[1]), .135 * q[3], turn(K, q[2]))); fox.done(0); pp.forEach((q, i) => pig.at(i, q[0], q[1], H(q[0], q[1]), .075, turn(K, q[2]))); pig.done(0);
      const ge = [...Array(14)].map((_, i) => { const m = body(K, a.bird(K, 'golden', Object.assign({ fly: 1, far: 1 }, a.BIRD.golden))); m.scale.setScalar(.20); m.z = [r(), r(), r()]; return m; }), be = [...Array(6)].map(() => { const m = body(K, a.bird(K, 'bald', Object.assign({ fly: 1, far: 1 }, a.BIRD.bald))); m.scale.setScalar(.20); m.z = [r(), r(), r()]; return m; });
      const pen = K.group({ at: [-1.72, -.98, .02] }); K.box([.50, .34, .02], 'wood', { in: pen, m: { color: '#B89A6A' } }); for (let i = 0; i <= 8; i++) [[-.24 + i * .06, -.16], [-.24 + i * .06, .16]].forEach(q => K.rod([q[0], q[1], .01], [q[0], q[1], .11], .003, 'steel', { in: pen })); [-.16, .16].forEach(y => K.rod([-.24, y, .11], [.24, y, .11], .004, 'steel', { in: pen })); const pf = a.many(K, 60, a.beast(K, 'fox', 1), { in: pen }), pq = [...Array(60)].map((_, i) => [((i * .618) % 1 - .5) * .44, ((i * .7549) % 1 - .5) * .28, i * 2.4]); pq.forEach((q, i) => pf.at(i, q[0], q[1], .012, .10, turn(K, q[2]))); pf.done(0);
      /* the line of years, and the six tools in their tray */
      K.box([U.bar[2] - U.bar[0] + .12, .06, .03], 'wood', { at: [(U.bar[0] + U.bar[2]) / 2, U.bar[1], .0], m: { color: '#E9D8B0' } }); for (let y = 2000; y <= 2015; y += 5) { const x = U.bar[0] + (U.bar[2] - U.bar[0]) * (y - 2000) / 15; plate(K, .20, .075, [x, U.bar[1] - .075, .01], String(y), { rot: [1.0, 0, 0], bg: '#E9D8B0' }); } const now = K.box([.030, .085, .06], 'gloss', { at: [0, U.bar[1], .01], m: { color: '#2F7FE0' } }); K.box([3.5, .26, .02], 'wood', { at: [.15, U.tray, .025], m: { color: '#7C5D3E' } });
      const ic = {}; U.tools.forEach((t, i) => { const o = K.group(); K.cyl(.075, .022, 'gloss', { in: o, m: { color: ['#E8A03A', '#8A5A30', '#5A4A44', '#3A6AB0', '#4AB08A', '#7EA040'][i] } }); if (t === 'pens') body(K, a.beast(K, 'fox', 1), { in: o, at: [0, 0, .022] }).scale.setScalar(.20); if (t === 'eagles') body(K, a.bird(K, 'golden', a.BIRD.golden), { in: o, at: [0, 0, .022] }).scale.setScalar(.15); if (t === 'pigs') body(K, a.beast(K, 'pig', 1), { in: o, at: [0, 0, .022] }).scale.setScalar(.12); if (t === 'bald') body(K, a.bird(K, 'bald', a.BIRD.bald), { in: o, at: [0, 0, .022] }).scale.setScalar(.15); if (t === 'vaccine') { K.cyl(.014, .07, 'glass', { in: o, at: [-.03, 0, .06], dir: [1, 0, .2] }); K.cyl(.012, .04, 'liquid', { in: o, at: [-.03, 0, .06], dir: [1, 0, .2], m: { color: '#E84A6A', opacity: .9 } }); } if (t === 'land') { K.cyl(.005, .10, 'wood', { in: o, at: [0, 0, .02] }); K.box([.09, .008, .055], 'plastic', { in: o, at: [0, -.004, .12], m: { color: '#4E7A3A' } }); } ic[t] = o; });
      return s => {
        const q = s.v, t = s.ta || 0; sea.step(t); fox.count = Math.min(NF, q.foxes); fox.instanceMatrix.needsUpdate = true; pig.count = Math.min(NP, Math.round(q.pigs / 20)); pf.count = Math.min(60, q.inPens); pen.visible = s.p.pens >= 2000 && q.t >= s.p.pens; ge.forEach((m, i) => { m.visible = i < q.eagles; const w = t * (.18 + .1 * m.z[0]) + m.z[1] * TAU, R = .45 + 1.2 * m.z[2]; m.position.set(R * Math.cos(w), .1 + .5 * R * Math.sin(w), .62 + .22 * m.z[0]); m.rotation.set(.3, 0, w + Math.PI / 2); }); be.forEach((m, i) => { m.visible = q.bald; const w = -t * (.16 + .1 * m.z[0]) + m.z[1] * TAU; m.position.set(1.9 * Math.cos(w), 1.05 * Math.sin(w), .40 + .2 * m.z[0]); m.rotation.set(-.3, 0, w - Math.PI / 2); void i; });
        now.position.x = U.bar[0] + (U.bar[2] - U.bar[0]) * (q.t - 2000) / 15; U.tools.forEach(k => { const c = toolAt(s.p, k); ic[k].position.set(c[0], c[1], c[2]); });
      };
    }, { radius: 2.6, focus: [0, -.2, .1], light: [-.6, -.6, .9], frame: [[-1.98, -2.04, -.03], [1.98, .95, .55]], frameN: [[-1.80, -2.10, -.03], [1.80, .9, .55]], view: { theta: -Math.PI / 2, phi: .56 } });
    G.draw(g, S, sc, { bg: '#A9CBE4' });
<<<<<<< HEAD
    const N = nar(g), L = []; U.tools.forEach((k, i) => { if (N && i > 3 && p[k] < 2000) return; const c = toolAt(p, k), at = [c[0], c[1], c[2] + .05]; G.handle(g, S, at, 't' + k, { r: N ? 12 : 16 }); L.push({ at, text: N ? TOOLS6[k] : TOOLN[k] + (p[k] >= 2000 ? ', ' + p[k] : ''), side: p[k] >= 2000 ? 't' : 'b', r: 9, colour: p[k] >= 2000 ? '#FFE08A' : '#C9D4EA' }); void i; });
=======
    const N = nar(g), L = []; U.tools.forEach((k, i) => { const c = toolAt(p, k), at = [c[0], c[1], c[2] + .05]; G.handle(g, S, at, 't' + k, { r: N ? 12 : 16 }); L.push({ at, text: N ? TOOLS6[k] : TOOLN[k] + (p[k] >= 2000 ? ', ' + p[k] : ''), side: p[k] >= 2000 ? 't' : 'b', r: 9, colour: p[k] >= 2000 ? '#FFE08A' : '#C9D4EA' }); void i; });
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    if (!N) L.push({ at: [.6, .1, .42], text: fmt(v.foxes) + ' foxes', sub: 'every one is drawn, larger than life', side: 't', colour: '#FFC08A' }, { at: [-1.3, .3, .30], text: v.eagles + (v.eagles === 1 ? ' golden eagle' : ' golden eagles'), sub: v.eaglesMoved ? v.eaglesMoved + ' moved so far' : 'hunting foxes', side: 'l' }, { at: [1.5, -.35, .16], text: fmt(v.pigs) + ' wild pigs', sub: 'one drawn for 20', side: 'r' }); if (v.inPens && !N) L.push({ at: [-1.72, -1.1, .10], text: v.inPens + ' foxes in pens', side: 'l' });
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }

  /* ---------------- 4 · ten lanes ---------------- */
  const LAN = { y0: -.42, y1: .52, opt: { bridge: [-.15, .05], tunnel: [.92, .05], truck: [-1.38, -.72] }, dial: [1.55, -.95] };
<<<<<<< HEAD
  const STK = { bridge: [.36, -.66, .0], tunnel: [1.22, -.62, .0], truck: [-.98, -.62, .0] };
  function drawEvaluate(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, V = LAN;
    const sc = G.scene(S, 'evl2' + p.choice + nar(g), K => {
=======
  function drawEvaluate(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, V = LAN;
    const sc = G.scene(S, 'evl' + p.choice, K => {
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
      const T = K.T, r = a.rng(8); K.sky({ elevation: -3, azimuth: 250, clouds: .3, haze: .8, r: 60 }); K.lamp('#B8CCF4', 16, { at: [0, -2.2, 3] }); K.lamp('#FFC890', 2.4, { at: [-.2, .05, 1.0], range: 5 });
      const hz = (x, y) => { const d = y < V.y0 ? V.y0 - y : y > V.y1 ? y - V.y1 : 0; return (y < V.y0 ? a.smooth(-1.62, -1.15, y) : 1) * a.smooth(0, .5, d) * (.16 + .55 * a.fbm(x * 1.1 + (y > 0 ? 4 : 0), y * 1.1, 4) * a.smooth(.2, 1.5, d)) - (d ? 0 : .02) + .02 * a.fbm(x * 7, y * 7, 3) * a.smooth(0, .1, d); };
      a.land(K, 7, 8, hz, (x, y, z, s) => { const n = a.fbm(x * 4, y * 4, 4), m = a.fbm(x * 30, y * 30, 3); if (y > V.y0 && y < V.y1) return a.hex('#3A3A40'); return a.mixc(a.hex('#8A7E50'), a.hex('#66703E'), n).map(q => q * (.72 + .5 * m)); }, { nx: 240, at: [0, .6], bump: 1.4 });
      const road = K.screen(7, V.y1 - V.y0, { at: [0, (V.y0 + V.y1) / 2, .004], rot: [0, 0, 0], px: 2048 }); road.paint('r', (x, w, h) => { x.fillStyle = '#3C3D44'; x.fillRect(0, 0, w, h); x.fillStyle = '#E8E4D8'; for (let l = 1; l < 11; l++) { if (l === 5 || l === 6) { x.fillStyle = '#8E8C86'; x.fillRect(0, h * l / 11 - 3, w, 6); x.fillStyle = '#E8E4D8'; continue; } for (let i = 0; i < 60; i++) x.fillRect(i / 60 * w, h * l / 11 - 1.5, w / 130, 3); } });
<<<<<<< HEAD
      const NC = 90, cars = a.many(K, NC, a.car(K)), cz = [...Array(NC)].map((_, i) => [i % 10, r() * 7, .85 + .3 * r(), Math.floor(r() * 6)]), beam = K.swarm(NC, new T.PlaneGeometry(1, 1), 'glow', { cast: false, m: { color: '#FFFFFF', transparent: true, opacity: .16, blending: T.AdditiveBlending, depthWrite: false } }), sh = a.many(K, 420, a.cushion(K, 1)), oak = a.many(K, 46, a.broadleaf(K)); let n = 0; for (let k = 0; k < 4000 && n < 420; k++) { const x = (r() - .5) * 6.6, y = -1.9 + 5.6 * r(); if (y > V.y0 - .1 && y < V.y1 + .1 || y < -1.46) continue; const s = .07 + .13 * r(); sh.at(n, x, y, hz(x, y) + .01, [s, s, s * .8]); sh.tint(n, ['#7E8A54', '#64744A', '#929260'][n % 3]); n++; } sh.done(n); for (let k = 0; k < 46; k++) { const x = (r() - .5) * 6.4, y = r() < .3 ? -.75 - .8 * r() : .85 + 2.6 * r(), s = .26 + .20 * r(); oak.at(k, x, y, hz(x, y) - .02, Object.values(STK).some(q => Math.abs(q[0] - x) < .34 && y < q[1] + .25 && y > -1.5) ? 0 : s, turn(K, r() * TAU)); oak.tint(k, '#8AA064'); } oak.done();
      const bx = V.opt.bridge[0]; if (p.choice === 'bridge') { const Y0 = V.y0 - .34, Y1 = V.y1 + .34, D = Y1 - Y0, dk = K.terrain(.62, D, 24, 60, (u, w) => .30 * Math.pow(Math.sin(Math.PI * clamp(w, .0, 1)), .32) + .012 * Math.sin(u * 20) * Math.sin(w * 30), (u, w) => (u < .06 || u > .94) ? '#B8AE98' : '#7E8A4E', { at: [bx, (Y0 + Y1) / 2, 0], skirt: null, m: { color: '#FFFFFF', vertexColors: true, roughness: 1, side: T.DoubleSide } }); void dk; [-.31, .31].forEach(x => { const f = K.tube([...Array(13)].map((_, i) => { const w = i / 12; return [bx + x, Y0 + D * w, .30 * Math.pow(Math.sin(Math.PI * clamp(w, .001, .999)), .32) + .03]; }), .022, 'plaster', { seg: 6 }); void f; }); [V.y0 - .03, (V.y0 + V.y1) / 2, V.y1 + .03].forEach(y => K.box([.60, .05, .27], 'plaster', { at: [bx, y, .135], m: { color: '#C8BEA8' } })); const bt = a.many(K, 46, a.cushion(K, 1)); for (let i = 0; i < 46; i++) { const w = r(), x = bx + (r() - .5) * .46, y = Y0 + D * w, s = .04 + .05 * r(); bt.at(i, x, y, .30 * Math.pow(Math.sin(Math.PI * clamp(w, .001, .999)), .32) + .012, [s, s, s]); bt.tint(i, ['#8A9A58', '#6E8048'][i % 2]); } bt.done(); }
      if (p.choice === 'tunnel') [V.y0 - .04, V.y1 + .04].forEach(y => { const o = K.group({ at: [V.opt.tunnel[0], y, .0] }); K.box([.34, .06, .22], 'plaster', { in: o, at: [0, 0, .11], m: { color: '#B8B0A0' } }); K.cyl(.075, .070, 'matt', { in: o, at: [0, -.035, .075], dir: [0, 1, 0], m: { color: '#0E0E12' } }); }); const trk = K.group({ at: [V.opt.truck[0], V.opt.truck[1], hz(...V.opt.truck) + .01], rot: [0, 0, .35] }); if (p.choice === 'truck') { K.box([.30, .15, .13], 'plastic', { in: trk, at: [-.05, 0, .12], m: { color: '#E8E4D8' } }); K.box([.12, .14, .11], 'gloss', { in: trk, at: [.17, 0, .10], m: { color: '#3A6AB0' } }); [-.13, .15].forEach(x => [-.07, .07].forEach(y => K.cyl(.032, .02, 'rubber', { in: trk, at: [x, y, .032], dir: [0, 1, 0] }))); }
      const post = K.group(); K.box([.07, .07, nar(g) ? 1.6 : 1.22], 'wood', { in: post, at: [-.86, -1.0, nar(g) ? .76 : .58], m: { color: '#8A6A48' } }); for (let i = 0; i < 4; i++) { const c = hookAt(i, nar(g)); K.rod([-.86, -1.03, c[2] + .02], [c[0], c[1], c[2]], .008, 'steel', { in: post }); } K.box([1.0, .05, .05], 'wood', { in: post, at: [.92, -1.0, .10], m: { color: '#8A6A48' } });
      /* each plan stands on four blocks, one for each test, thicker for the tests hung higher */
      const stack = {}; ['bridge', 'tunnel', 'truck'].forEach(c => { const g1 = K.group({ at: STK[c] }); stack[c] = { g1, b: Object.keys(TCOL).reduce((o, k) => { o[k] = K.box([.15, .11, 1], 'gloss', { in: g1, at: [0, 0, 0], bevel: 0, m: { color: TCOL[k] } }); return o; }, {}) }; K.box([.26, .20, .02], 'wood', { in: g1, at: [0, 0, .01] }); });
=======
      const NC = 90, cars = a.many(K, NC, a.car(K)), cz = [...Array(NC)].map((_, i) => [i % 10, r() * 7, .85 + .3 * r(), Math.floor(r() * 6)]), beam = K.swarm(NC, new T.PlaneGeometry(1, 1), 'glow', { cast: false, m: { color: '#FFFFFF', transparent: true, opacity: .16, blending: T.AdditiveBlending, depthWrite: false } }), sh = a.many(K, 420, a.cushion(K, 1)), oak = a.many(K, 46, a.broadleaf(K)); let n = 0; for (let k = 0; k < 4000 && n < 420; k++) { const x = (r() - .5) * 6.6, y = -1.9 + 5.6 * r(); if (y > V.y0 - .1 && y < V.y1 + .1 || y < -1.46) continue; const s = .07 + .13 * r(); sh.at(n, x, y, hz(x, y) + .01, [s, s, s * .8]); sh.tint(n, ['#7E8A54', '#64744A', '#929260'][n % 3]); n++; } sh.done(n); for (let k = 0; k < 46; k++) { const x = (r() - .5) * 6.4, y = r() < .3 ? -.75 - .8 * r() : .85 + 2.6 * r(), s = .26 + .20 * r(); oak.at(k, x, y, hz(x, y) - .02, s, turn(K, r() * TAU)); oak.tint(k, '#8AA064'); } oak.done();
      const bx = V.opt.bridge[0]; if (p.choice === 'bridge') { const Y0 = V.y0 - .34, Y1 = V.y1 + .34, D = Y1 - Y0, dk = K.terrain(.62, D, 24, 60, (u, w) => .30 * Math.pow(Math.sin(Math.PI * clamp(w, .0, 1)), .32) + .012 * Math.sin(u * 20) * Math.sin(w * 30), (u, w) => (u < .06 || u > .94) ? '#B8AE98' : '#7E8A4E', { at: [bx, (Y0 + Y1) / 2, 0], skirt: null, m: { color: '#FFFFFF', vertexColors: true, roughness: 1, side: T.DoubleSide } }); void dk; [-.31, .31].forEach(x => { const f = K.tube([...Array(13)].map((_, i) => { const w = i / 12; return [bx + x, Y0 + D * w, .30 * Math.pow(Math.sin(Math.PI * clamp(w, .001, .999)), .32) + .03]; }), .022, 'plaster', { seg: 6 }); void f; }); [V.y0 - .03, (V.y0 + V.y1) / 2, V.y1 + .03].forEach(y => K.box([.60, .05, .27], 'plaster', { at: [bx, y, .135], m: { color: '#C8BEA8' } })); const bt = a.many(K, 46, a.cushion(K, 1)); for (let i = 0; i < 46; i++) { const w = r(), x = bx + (r() - .5) * .46, y = Y0 + D * w, s = .04 + .05 * r(); bt.at(i, x, y, .30 * Math.pow(Math.sin(Math.PI * clamp(w, .001, .999)), .32) + .012, [s, s, s]); bt.tint(i, ['#8A9A58', '#6E8048'][i % 2]); } bt.done(); }
      if (p.choice === 'tunnel') [V.y0 - .04, V.y1 + .04].forEach(y => { const o = K.group({ at: [V.opt.tunnel[0], y, .0] }); K.box([.34, .06, .22], 'plaster', { in: o, at: [0, 0, .11], m: { color: '#B8B0A0' } }); K.cyl(.075, .070, 'matt', { in: o, at: [0, -.035, .075], dir: [0, 1, 0], m: { color: '#0E0E12' } }); }); const trk = K.group({ at: [V.opt.truck[0], V.opt.truck[1], hz(...V.opt.truck) + .01], rot: [0, 0, .35] }); if (p.choice === 'truck') { K.box([.30, .15, .13], 'plastic', { in: trk, at: [-.05, 0, .12], m: { color: '#E8E4D8' } }); K.box([.12, .14, .11], 'gloss', { in: trk, at: [.17, 0, .10], m: { color: '#3A6AB0' } }); [-.13, .15].forEach(x => [-.07, .07].forEach(y => K.cyl(.032, .02, 'rubber', { in: trk, at: [x, y, .032], dir: [0, 1, 0] }))); }
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
      const NL = 30, lion = a.herd(K, a.beast(K, 'puma', 1), NL, { rate: 4 }), LP = [...Array(NL)].map((_, i) => [-1.62 + ((i * .618) % 1) * 3.0, -.64 - .72 * ((i * .7549) % 1), r() * TAU, r()]), star = body(K, a.beast(K, 'puma')), other = [0, 1, 2, 3].map(i => { const m = body(K, a.beast(K, 'puma', 1), { at: [-1.4 + i * .9, 1.0 + .3 * (i % 2), hz(-1.4 + i * .9, 1.0 + .3 * (i % 2))], rot: [0, 0, i * 1.7] }); m.scale.setScalar(.26); return m; }); void other; star.scale.setScalar(.27);
      /* twenty small hills: how twenty runs of the same plan ended */
      const tr = K.group({ at: [0, -1.72, .08] }); K.box([3.3, .34, .03], 'wood', { in: tr, at: [0, 0, -.03], m: { color: '#7C5D3E' } }); const hill = K.swarm(20, new T.SphereGeometry(.070, 18, 9, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2), 'matt', { in: tr, m: { color: '#FFFFFF', roughness: 1 } }), hp = i => [-1.5 + i * .158, (i % 2) * .10 - .05]; const hl = a.many(K, 20, a.beast(K, 'puma', 1), { in: tr });
      return s => {
        const q = s.v, t = s.ta || 0; cz.forEach((c, i) => { const l = c[0], dir = l < 5 ? 1 : -1, x = ((c[1] + dir * t * .55 * c[2]) % 7 + 7) % 7 - 3.5, y = V.y0 + (l + (l > 4 ? 1 : 0) + .5) / 11 * (V.y1 - V.y0); cars.at(i, x, y, .006, .125, turn(K, dir > 0 ? 0 : Math.PI)); cars.tint(i, ['#D8DCE4', '#3A4A66', '#A83A30', '#E8E4D8', '#5A5E66', '#C8A85A'][c[3]]); beam.at(i, x + dir * .16, y, .008, [.20, .055, 1]); beam.tint(i, '#FFE8B0'); }); cars.done(); beam.done();
        const nl = Math.min(NL, q.lions); for (let i = 0; i < nl; i++) { const z = LP[i], kid = i >= nl - q.cubs, w = z[3] < .4 ? 1 : 0, u = t * .10 + z[2], x = z[0] + (w ? .07 * Math.cos(u) : 0), y = z[1] + (w ? .05 * Math.sin(u) : 0); lion.put(i, x, y, hz(x, y), w ? Math.atan2(.05 * Math.cos(u), -.07 * Math.sin(u)) : z[2], kid ? .14 : .225, w * .5, 0); } lion.done(nl); lion.tick(t);
<<<<<<< HEAD
        const wk = q.walk; star.visible = wk > 0 && wk < 1 && s.p.choice !== 'none'; if (star.visible) { if (s.p.choice === 'truck') { star.position.set(V.opt.truck[0] + .25 + .4 * wk, V.opt.truck[1] - .15 * wk, hz(V.opt.truck[0] + .25 + .4 * wk, V.opt.truck[1] - .15 * wk)); star.rotation.z = -.3; } else { const Y0 = V.y1 + .5, Y1 = V.y0 - .5, y = Y0 + (Y1 - Y0) * wk, x = s.p.choice === 'bridge' ? bx : V.opt.tunnel[0], w = clamp((y - (V.y0 - .34)) / (V.y1 - V.y0 + .68), 0, 1); star.position.set(x, y, s.p.choice === 'bridge' ? Math.max(hz(x, y), .30 * Math.pow(Math.sin(Math.PI * clamp(w, .001, .999)), .32) * (w > 0 && w < 1 ? 1 : 0)) : hz(x, y)); star.rotation.z = -Math.PI / 2; if (s.p.choice === 'tunnel' && y > V.y0 - .06 && y < V.y1 + .06) star.visible = false; } } trk.visible = s.p.choice === 'truck'; post.visible = q.posting; Object.keys(stack).forEach(c => { stack[c].g1.visible = !q.posting && !!s.p.rank; }); if (!q.posting && s.p.rank) { const o = ordr(s.p); q.scores.forEach(z => { let h = .02; o.slice().reverse().forEach((k, i) => { const m = stack[z.c].b[k], d = Math.max(.001, .030 * (i + 1) * z.tests[k]); m.scale.z = d; m.position.z = h + d / 2; m.visible = z.tests[k] > 0; h += d; }); }); }
=======
        const wk = q.walk; star.visible = wk > 0 && wk < 1 && s.p.choice !== 'none'; if (star.visible) { if (s.p.choice === 'truck') { star.position.set(V.opt.truck[0] + .25 + .4 * wk, V.opt.truck[1] - .15 * wk, hz(V.opt.truck[0] + .25 + .4 * wk, V.opt.truck[1] - .15 * wk)); star.rotation.z = -.3; } else { const Y0 = V.y1 + .5, Y1 = V.y0 - .5, y = Y0 + (Y1 - Y0) * wk, x = s.p.choice === 'bridge' ? bx : V.opt.tunnel[0], w = clamp((y - (V.y0 - .34)) / (V.y1 - V.y0 + .68), 0, 1); star.position.set(x, y, s.p.choice === 'bridge' ? Math.max(hz(x, y), .30 * Math.pow(Math.sin(Math.PI * clamp(w, .001, .999)), .32) * (w > 0 && w < 1 ? 1 : 0)) : hz(x, y)); star.rotation.z = -Math.PI / 2; if (s.p.choice === 'tunnel' && y > V.y0 - .06 && y < V.y1 + .06) star.visible = false; } } trk.visible = s.p.choice === 'truck';
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
        const M = q.many, show = M ? Math.round(q.reveal * 20) : 0; let k = 0; for (let i = 0; i < 20; i++) { const c = hp(i), on = i < show; hill.at(i, c[0], c[1], 0, 1); hill.tint(i, !on ? '#5A4A3A' : M.ends[i] > 0 ? '#8AA04E' : '#8E8A86'); if (on && M.ends[i] > 0) { hl.at(k++, c[0] - .01, c[1], .066, .085, turn(K, i)); } } hill.done(); hl.done(k);
      };
    }, { radius: 2.4, focus: [0, -.2, .1], light: [-.5, -.6, .9], frame: [[-1.80, -1.86, 0], [1.80, .95, .42]], frameN: [[-1.72, -1.92, 0], [1.72, .9, .42]], view: { theta: -Math.PI / 2, phi: .60 } });
    G.draw(g, S, sc, { bg: '#1E2238' });
<<<<<<< HEAD
    const N = nar(g), L = [], O = V.opt, ats = { bridge: [O.bridge[0], V.y0 - .16, .32], tunnel: [O.tunnel[0], V.y0 - .10, .16], truck: [O.truck[0], O.truck[1], .26] }, d = [V.dial[0], V.dial[1], .30]; const post = v.posting; if (!post) ['bridge', 'tunnel', 'truck'].forEach(k => { const sc = v.scores && v.scores.find(z => z.c === k); G.handle(g, S, ats[k], 'o' + k, { r: N ? 12 : 16 }); L.push({ at: ats[k], text: k === p.choice ? k : (N ? k + '?' : 'a ' + k + '?'), sub: N ? '' : COSTSAY[k] + (v.reveal >= 1 && sc ? ' · ' + sc.total + ' points' : ''), side: k === 'truck' ? 'l' : 't', r: 9, colour: k === p.choice ? '#FFE08A' : '#C9D4EA' }); }); if (!post && p.choice !== 'none') G.handle(g, S, d, 'every', { r: N ? 12 : 14 });
    if (!post && p.choice !== 'none') L.push({ at: d, text: p.choice === 'none' || !p.every ? 'no newcomer ever' : EVERY(p.every), sub: N ? '' : p.choice === 'truck' ? 'pull to change' : '“what if”: nobody knows yet', side: 'l', r: 9, colour: '#FFE08A' }); if (!post) L.push({ at: [-.5, -1.02, hzE], text: v.gone ? 'no lions left' : v.lions + ' lions', sub: N ? '' : 'every one is drawn', side: 'b', colour: v.gone ? '#FF9E8E' : '#FFD8A8' }); if (v.many && v.reveal >= 1) L.push({ at: [1.35, -1.72, .16], text: 'lions left in ' + v.many.alive + ' of 20 runs', side: 't', colour: '#BFF08A' });
    if (!post && !N) { const c = [-1.66, -1.30, .10]; G.handle(g, S, c, 'post', { r: 12 }); L.push({ at: c, text: TESTN[ordr(p)[0]] + ' counts most', sub: 'tap to change your tests', side: 't', r: 10, key: 1, colour: '#FFE08A' }); }
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
    if (post) { const H = S.hooks, c = g.ctx; H.forEach((k, i) => { const q = G.at(S, hookAt(i, N)); c.save(); c.font = '700 12px "IBM Plex Sans",sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillStyle = '#FFE9B8'; c.shadowColor = '#000'; c.shadowBlur = 4; c.fillText(i === 0 ? (N ? '1' : '1 counts most') : i === 3 ? (N ? '4' : '4 counts least') : String(i + 1), q.x - 26, q.y); c.restore(); }); Object.keys(TEST).forEach((k, i) => { const h = H.indexOf(k), at = h >= 0 ? hookAt(h, N) : tagHome(i, N), m = S.carry && S.carry.k === k ? S.carry : G.at(S, at); if (!(S.carry && S.carry.k === k)) G.handle(g, S, at, 'tag' + i, { r: N ? 11 : 13 }); tag(g, N ? TESTN[k] : TEST[k], m.x, m.y, TCOL[k], N); }); }
  }
  /* the post with four hooks, and the four tests to hang on it, the most important on top */
  const TEST = { cost: 'what it costs', helps: 'how much wildlife it helps', lasts: 'how long it lasts', soon: 'how soon it works' }, TESTN = { cost: 'cost', helps: 'wildlife', lasts: 'how long', soon: 'how soon' }, TCOL = { cost: '#F2C53A', helps: '#7ED957', lasts: '#6FB4FF', soon: '#FF8E5A' };
  const hookAt = (i, N) => [-.78, -1.05, (N ? 1.36 : 1.02) - i * (N ? .37 : .26)], tagHome = (i, N) => [.62, -1.05, (N ? 1.36 : 1.02) - i * (N ? .37 : .26)], planScore = p => ['bridge', 'tunnel', 'truck'].map(c => { const q = { choice: c, every: p.every, harm: 'grows', seed: 25 }, z = evlScore(q, ordr(p)); return { c, tests: z.tests, total: evlMany(q, 20).alive < 5 ? 0 : z.total }; });
  const tag = (g, text, x, y, col, N) => { const c = g.ctx, r = N ? 11 : 13; c.save(); c.font = '700 ' + (N ? 11.5 : 13) + 'px "IBM Plex Sans",sans-serif'; const w = c.measureText(text).width + r + 22; c.fillStyle = '#F6E7C4'; c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.roundRect(x - 4, y - 12, w, 24, 6); c.fill(); c.stroke(); c.fillStyle = '#2B2118'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(text, x + r + 9, y + 1); c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fillStyle = 'rgba(255,200,58,.35)'; c.fill(); c.strokeStyle = '#FFC83A'; c.lineWidth = 2.4; c.stroke(); c.restore(); };
=======
    const N = nar(g), L = [], O = V.opt, ats = { bridge: [O.bridge[0], V.y0 - .16, .32], tunnel: [O.tunnel[0], V.y0 - .10, .16], truck: [O.truck[0], O.truck[1], .26] }, d = [V.dial[0], V.dial[1], .30]; ['bridge', 'tunnel', 'truck'].forEach(k => { G.handle(g, S, ats[k], 'o' + k, { r: N ? 12 : 16 }); L.push({ at: ats[k], text: k === p.choice ? k : (N ? k + '?' : 'a ' + k + '?'), sub: N ? '' : COSTSAY[k], side: k === 'truck' ? 'l' : 't', r: 9, colour: k === p.choice ? '#FFE08A' : '#C9D4EA' }); }); G.handle(g, S, d, 'every', { r: N ? 12 : 14 });
    L.push({ at: d, text: p.choice === 'none' || !p.every ? 'no newcomer ever' : EVERY(p.every), sub: N ? '' : p.choice === 'truck' ? 'pull to change' : '“what if”: nobody knows yet', side: 'l', r: 9, colour: '#FFE08A' }, { at: [-.5, -1.02, hzE], text: v.gone ? 'no lions left' : v.lions + ' lions', sub: N ? '' : 'every one is drawn', side: 'b', colour: v.gone ? '#FF9E8E' : '#FFD8A8' }); if (v.many && v.reveal >= 1) L.push({ at: [1.35, -1.72, .16], text: 'lions left in ' + v.many.alive + ' of 20 runs', side: 't', colour: '#BFF08A' });
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
  const hzE = .25, COSTSAY = { bridge: '$114 million', tunnel: 'about $40 million, a guess', truck: 'about $8,000 a lion' }, EVERY = e => e < 1 ? fmt(1 / e) + ' newcomers a year' : e === 1 ? '1 newcomer a year' : '1 newcomer every ' + e + ' years';

  /* ---------------- 5 · a rice field is a wetland ---------------- */
  const RCE = { c: 5, r: 4, w: .62, d: .50, y: .26, bar: [-1.5, -1.30, 1.5], gate: [-1.78, -.62] };
  const fieldAt = i => [((i % RCE.c) - 2) * (RCE.w + .045), RCE.y + ((Math.floor(i / RCE.c)) - 1.5) * (RCE.d + .045)];
  function drawReal(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, F = RCE;
    const sc = G.scene(S, 'ric', K => {
      const T = K.T, r = a.rng(6); K.sky({ elevation: 11, azimuth: 252, clouds: .45, haze: .9, r: 60 });
      const but = (x, y) => .95 * a.smooth(1.9, .2, Math.hypot((x - 1.1) / 1.2, (y - 4.3) / .8)) * (.45 + a.fbm(x * 1.7, y * 1.7, 4)), hz = (x, y) => .012 * (a.fbm(x * 4, y * 4, 3) - .5) + but(x, y); a.land(K, 13, 11.6, hz, (x, y, z, s) => { const n = a.fbm(x * 3, y * 3, 4), m = a.fbm(x * 26, y * 26, 3); let c = a.mixc(a.hex('#8E8450'), a.hex('#6E7A44'), n); if (z > .1) c = a.mixc(c, a.hex('#6A6E62'), a.smooth(.1, .5, z)); return c.map(q => q * (.75 + .4 * m)); }, { nx: 230, at: [0, 2.2], bump: 1.2 });
      const NF = 20, bed = K.swarm(NF, new T.BoxGeometry(F.w, F.d, .012), 'matt', { cast: false, m: { color: '#FFFFFF', roughness: 1, bumpMap: K.tex.grainBump(), bumpScale: 2 } }), lev = []; for (let i = 0; i < NF; i++) { const c = fieldAt(i); bed.at(i, c[0], c[1], .010); bed.tint(i, '#8A7650'); [[0, -F.d / 2 - .012, F.w + .04, .022], [0, F.d / 2 + .012, F.w + .04, .022], [-F.w / 2 - .012, 0, .022, F.d + .04], [F.w / 2 + .012, 0, .022, F.d + .04]].forEach(q => lev.push([c[0] + q[0], c[1] + q[1], q[2], q[3]])); } bed.done(); const lv = K.swarm(lev.length, new T.BoxGeometry(1, 1, .055), 'matt', { m: { color: '#8E7A50', roughness: 1 } }); lev.forEach((q, i) => lv.at(i, q[0], q[1], .026, [q[2], q[3], 1])); lv.done();
      const wat = K.swarm(NF, new T.PlaneGeometry(F.w, F.d), 'gloss', { cast: false, order: 3, m: { color: '#7FA8BE', transparent: true, opacity: .80, roughness: .06, metalness: .25 } }), rice = a.many(K, NF * 70, a.tuft(K, { n: 9, w: .03 }), { two: 1, cast: false }), rp = [...Array(NF * 70)].map((_, k) => { const i = Math.floor(k / 70), c = fieldAt(i), j = k % 70; return [i, c[0] + ((j % 10) - 4.5) * F.w / 10.4, c[1] + (Math.floor(j / 10) - 3) * F.d / 7.4, r()]; });
      const mk = (name, o, n) => a.many(K, n, a.bird(K, name, Object.assign({ far: 1 }, a.BIRD[name], o)), { cast: name !== 'sandpiper' }), sp = mk('sandpiper', {}, 420), dk = mk('duck', {}, 620), cr = mk('crane', {}, 60), BP = [...Array(620)].map(() => [r(), r(), r() * TAU, r()]), ge = a.many(K, 90, a.bird(K, 'goose', Object.assign({ fly: 1, far: 1 }, a.BIRD.goose)), { cast: false }), gz = [...Array(90)].map((_, i) => { const k = i % 18, f = Math.floor(i / 18); return [f, Math.ceil(k / 2) * (k % 2 ? 1 : -1), r()]; });
      const tractor = K.group({ at: [1.92, -.50, .02], rot: [0, 0, 2.4] }); K.box([.16, .09, .07], 'gloss', { in: tractor, at: [.03, 0, .09], m: { color: '#C23A2A' } }); K.box([.07, .085, .09], 'glass', { in: tractor, at: [-.05, 0, .16] }); [[-.05, .052, .058], [.09, .032, .036]].forEach(q => [1, -1].forEach(s => K.cyl(q[1], .028, 'rubber', { in: tractor, at: [q[0], q[2] * s, q[1]], dir: [0, 1, 0] }))); const farmer = body(K, a.person(K), { at: [1.72, -.62, .01], rot: [0, 0, 2.6] }); farmer.scale.setScalar(.20); farmer.material.color.set('#4A7AC0');
      /* the gate with its boards, cut out and enlarged */
      const gt = K.group({ at: [F.gate[0], F.gate[1], 0] }); [-.13, .13].forEach(x => K.box([.035, .06, .56], 'plaster', { in: gt, at: [x, 0, .28], m: { color: '#C8C0B0' } })); const bd = [...Array(10)].map((_, i) => K.box([.23, .022, .042], 'wood', { in: gt, at: [0, 0, .03 + i * .046], m: { color: '#A07A4A' } })), rl = K.screen(.05, .50, { in: gt, at: [.175, -.03, .26], rot: [Math.PI / 2, 0, 0], px: 96, lit: false }); rl.paint('r', (x, w, h) => { x.fillStyle = '#F7F4EA'; x.fillRect(0, 0, w, h); x.fillStyle = '#1D232C'; x.font = '700 ' + w * .42 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let q = 0; q <= 50; q += 10) { const y = h - q / 50 * h; x.fillRect(0, y - 1.5, w * .3, 3); if (q && q < 50) x.fillText(q, w * .62, y); } }); const gw = K.box([.23, .16, 1], 'liquid', { in: gt, at: [0, .10, 0], bevel: 0, m: { color: '#4A8EA0', opacity: .7 } });
      K.box([3.14, .06, .03], 'wood', { at: [0, F.bar[1], .01], m: { color: '#E9D8B0' } }); [['Aug', 0], ['Oct', 9], ['Dec', 17.5], ['Feb', 26], ['Apr', 35], ['May', 39]].forEach(([t, w]) => { const x = F.bar[0] + 3 * w / 43; K.box([.008, .064, .034], 'plastic', { at: [x, F.bar[1], .01], bevel: 0, m: { color: '#5B4024' } }); plate(K, .20, .075, [x, F.bar[1] - .075, .02], t, { rot: [1.0, 0, 0], bg: '#E9D8B0' }); }); const now = K.box([.030, .085, .06], 'gloss', { at: [0, F.bar[1], .02], m: { color: '#2F7FE0' } }), span = K.box([1, .066, .034], 'gloss', { at: [0, F.bar[1], .012], bevel: 0, m: { color: '#5AA9D8' } });
      return s => {
        const q = s.v, t = s.ta || 0, P = q.plan, nf = P.fields, wet = q.wet, w = q.t, D = P.depth, green = w < 5 ? 1 : 0; for (let i = 0; i < NF; i++) { const c = fieldAt(i), cutAt = 5 + 8 * i / 20, st = w < cutAt ? 0 : 1; bed.tint(i, wet && i < nf ? '#5E5238' : st ? (w > 36 ? '#6E5636' : '#A88E58') : '#8A8A3E'); wat.at(i, c[0], c[1], wet && i < nf ? .016 + .034 * clamp(D / 50, .02, 1) : -9, 1); } wat.done(); let k = 0; rp.forEach(z => { const st = w >= 5 + 8 * z[0] / 20, h = st ? .020 : .085; if (st && (w > 36 || wet && z[0] < nf && D > 18)) return; rice.at(k, z[1], z[2], .016, [.040, .040, h * (.8 + .4 * z[3])]); rice.tint(k, st ? '#D8C07A' : w < 3 ? '#8CB84A' : '#D0B04A'); k++; }); rice.done(k); void green;
        const lay = (im, n, len, wade) => { n = Math.min(n, im.instanceMatrix.count); for (let i = 0; i < n; i++) { const z = BP[i], f = fieldAt(i % Math.max(1, nf)), u = t * (.15 + .25 * z[3]) + z[2], x = f[0] + (z[0] - .5) * F.w * .9 + .012 * Math.sin(u), y = f[1] + (z[1] - .5) * F.d * .88; im.at(i, x, y, .016 + wade, len * (.9 + .2 * z[3]), turn(K, z[2] + .6 * Math.sin(u * .7), 0, len < .06 ? .22 * Math.max(0, Math.sin(u * 5)) : 0)); } im.done(n); }; lay(sp, wet ? Math.ceil(q.now.shore / 40) : 0, .050, .0); lay(dk, wet ? Math.ceil(q.now.duck / 40) : 0, .072, .020); lay(cr, wet ? Math.ceil(q.now.crane / 40) : 0, .13, .0);
        const ng = w > 9 && w < 32 ? 90 : 0; for (let i = 0; i < ng; i++) { const z = gz[i], x = ((t * .22 + z[0] * 1.7) % 8) - 4 - Math.abs(z[1]) * .085, y = 1.7 + z[0] * .35 + z[1] * .075; ge.at(i, x, y, .85 + .12 * z[0] + .02 * Math.sin(t * 2 + i), .13, turn(K, 0, .12 * Math.sin(t * 6 + i))); } ge.done(ng);
        bd.forEach((b, i) => { b.visible = i < Math.round(s.p.depth / 5); }); gw.scale.z = Math.max(.01, s.p.depth * .0092); gw.position.z = s.p.depth * .0046; now.position.x = F.bar[0] + 3 * w / 43; const x0 = F.bar[0] + 3 * s.p.start / 43, x1 = F.bar[0] + 3 * s.p.end / 43; span.scale.x = Math.max(.01, x1 - x0); span.position.x = (x0 + x1) / 2;
      };
<<<<<<< HEAD
    }, { radius: 2.6, focus: [0, .1, .1], light: [-.7, -.5, .6], frame: [[-1.88, -1.36, 0], [1.94, 1.2, .24]], frameN: [[-1.92, -1.46, 0], [1.92, 1.1, .50]], view: { theta: -Math.PI / 2, phi: .30 } });
=======
    }, { radius: 2.6, focus: [0, .1, .1], light: [-.7, -.5, .6], frame: [[-1.88, -1.36, 0], [1.94, 1.2, .24]], frameN: [[-1.92, -1.46, 0], [1.92, 1.1, .50]], view: { theta: -Math.PI / 2, phi: .37 } });
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    G.draw(g, S, sc, { bg: '#D8C4B0' });
    const N = nar(g), L = [], bx = w => F.bar[0] + 3 * w / 43, h1 = [F.gate[0], F.gate[1], .05 + p.depth * .0092], h2 = [bx(p.start), F.bar[1], .06], h3 = [bx(p.end), F.bar[1], .06], q = fieldAt(Math.max(0, p.fields - 1)), h4 = [q[0], q[1], .06]; G.handle(g, S, h1, 'depth', { r: N ? 12 : 15 }); G.handle(g, S, h2, 'start', { r: N ? 12 : 14 }); G.handle(g, S, h3, 'end', { r: N ? 12 : 14 }); G.handle(g, S, h4, 'fields', { r: N ? 12 : 15 });
    L.push({ at: h1, text: fmt(p.depth) + ' cm deep', sub: N ? '' : 'pull the boards', side: 't', r: 9, colour: '#FFE08A' }, { at: h2, text: 'fill: ' + WEEK(p.start), side: 't', r: 8 }, { at: h3, text: 'drain: ' + WEEK(p.end), side: 't', r: 8 }, { at: h4, text: v.plan.fields + (v.plan.fields === 1 ? ' field' : ' fields'), sub: N ? '' : v.plan.held ? 'held back by: ' + v.plan.held : 'drag to flood more', side: 't', r: 9, colour: v.plan.held ? '#FF9E8E' : '#FFE08A' });
    if (!N) L.push({ at: [1.72, -.62, .22], text: 'planting: ' + v.plan.planting, side: 'b', colour: v.plan.planting === 'too late' ? '#FF9E8E' : '#BFF08A' });
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }
  const MONTHS = ['August', 'September', 'October', 'November', 'December', 'January', 'February', 'March', 'April', 'May'], WEEK = w => { const d = [31, 30, 31, 30, 31, 31, 28, 31, 30, 31]; let n = Math.round(w * 7), m = 0; while (m < 9 && n >= d[m]) { n -= d[m]; m++; } return (n < 10 ? 'early ' : n < 20 ? 'mid-' : 'late ') + MONTHS[m]; };
  const DRAW = { services: drawServices, threats: drawThreats, solutions: drawSolutions, evaluate: drawEvaluate, real: drawReal };
  /* ============================================================
     THE LAB — set-ups, settings, the clock
     ============================================================ */
  const f0 = v => (+v).toLocaleString('en', { maximumFractionDigits: 0 }), f1 = v => (+v).toLocaleString('en', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  const SETUPS = [
    { value: 'services', label: 'If nature sent a bill', teaches: ['D6.1'] },
    { value: 'threats', label: 'Two ways to cut a canyon', teaches: ['D6.2'] },
    { value: 'solutions', label: 'Fifty-five foxes', teaches: ['D6.3'] },
    { value: 'evaluate', label: 'Lions and ten lanes', teaches: ['D6.4'] },
    { value: 'real', label: 'Rice in summer, birds in winter', teaches: ['D6.5'] }
  ];
<<<<<<< HEAD
  const BASE = { setup: 'services', jobs: 'flowers', net: true, bees: true, owls: true, roots: true, workers: 0, bloomDays: 21, traps: false, bags: false, blocks: 1, strips: false, cats: false, pens: 2000, eagles: 1999, pigs: 1999, bald: 1999, vaccine: 1999, land: 1999, choice: 'none', every: 2, rank: '', help: 'shore', fields: 8, depth: 5, start: 26, end: 32, water: 2000000 };
  const RANK0 = 'cost,helps,lasts,soon', preset = o => Object.assign({}, BASE, o.setup === 'evaluate' && o.choice ? { rank: RANK0 } : o.setup === 'threats' ? { blocks: 8 } : {}, o), ordr = p => (p.rank || RANK0).split(',');
  /* with the net: the trees outside have the hives, the trees under it only what the workers bring. Three acres on each side */
  const netOn = p => p.net && p.jobs === 'flowers', inP = p => netOn(p) ? Object.assign(svcP(p), { bees: false }) : svcP(p), outP = p => netOn(p) ? Object.assign(svcP(p), { workers: 0 }) : svcP(p);
=======
  const BASE = { setup: 'services', bees: false, owls: true, roots: true, workers: 0, bloomDays: 21, traps: false, bags: false, blocks: 8, strips: false, cats: false, pens: 2000, eagles: 1999, pigs: 1999, bald: 1999, vaccine: 1999, land: 1999, choice: 'none', every: 2, first: 'cost', fields: 8, depth: 5, start: 26, end: 32, water: 2000000 };
  const preset = o => Object.assign({}, BASE, o);
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
  const svcP = p => ({ bees: p.bees, owls: p.owls, roots: p.roots, workers: p.workers, days: p.bloomDays, traps: p.traps, bags: p.bags }), thrP = p => ({ blocks: p.blocks, strips: p.strips, cats: p.cats }), solP = p => { const o = {}; SCI.tools.forEach(k => { o[k] = p[k] >= 2000 ? p[k] : null; }); return o; }, evlP = p => ({ choice: p.choice, every: p.every, harm: 'grows', seed: 25 }), ricP = p => ({ fields: p.fields, depth: p.depth, start: Math.min(p.start, p.end), end: Math.max(p.start, p.end), water: p.water, money: null });
  /* ---------------- predictions ---------------- */
  function svcWhy(p) {
    const r = svcAfter(svcP(p), 6), n = 'The trees carry ' + f0(r.share * 100) + ' % of a full crop. '; if (p.bees) { const y = svcAfter(svcP(p), 12), z = svcAfter(Object.assign(svcP(p), { owls: true, roots: true }), 12); return n + 'Each bee carried pollen to about five flowers a minute, all day, for weeks.' + (!p.owls ? ' The crop is safe this year, but by winter there are ' + y.gophers + ' gophers instead of ' + z.gophers + '.' : '') + (!p.roots && !p.bags ? ' The creek takes ' + f0(y.bankLost * 100) + ' cm of its bank instead of ' + f0(z.bankLost * 100) + '.' : ''); }
    if (!p.workers) return n + 'Almond pollen is heavy and sticky, so the wind moves little of it. The flowers opened, waited and fell.'; const b = r.bill.find(q => q.what === 'brushing').cost;
    return n + f0(p.workers) + (p.workers === 1 ? ' worker' : ' workers') + ' brushed ' + f0(r.brushed) + ' flowers before the petals fell, for $' + f0(b) + '. The whole crop is worth about $12,000. ' + (r.share < .9 ? 'It would take far more hands to do what the bees do.' : 'It can be done, but nobody could pay for it.');
  }
  function thrWhy(p) {
    const a = thrAfter({ blocks: 1, cats: p.cats }), b = thrAfter(thrP(p)), n = 'One big piece still has ' + a.kinds + ' of 8 kinds, ' + (thrBlocks(p) === 1 ? 'and so does Plan B: it is the same plan.' : 'the ' + thrBlocks(p) + ' pieces together ' + b.kinds + '. '); if (thrBlocks(p) === 1) return n;
<<<<<<< HEAD
    return n + (a.kinds > b.kinds ? 'The same land was left. But in a small piece there are only a few pairs of each kind, and when they are lost, none can walk or fly in across the streets.' : p.strips ? 'The strips of bushes let birds move from piece to piece, so the pieces work almost like one.' : 'With so few pieces the difference is too small to see.') + (p.cats ? ' Cats cost both plans at least one kind.' : '');
  }
  function solWhy(p) {
    const seat = (p.vaccine >= 2000 ? 'The vaccine changed nothing you can see: no disease came in these years. It is a seat belt. ' : '') + (p.land >= 2000 ? 'Protecting the land keeps houses out, but it does not stop an eagle. ' : '') + (p.bald >= 2000 && p.eagles < 2000 ? 'Bald eagles eat fish and guard their nests. They came back too slowly to drive the golden eagles away. ' : ''), r = solAfter(solP(p), 2012), n = f0(r.foxes) + (r.foxes === 1 ? ' fox' : ' foxes') + ' in 2012. ' + seat, e = p.eagles >= 2000, g = p.pigs >= 2000, b = p.pens >= 2000; if (!e) return n + (b ? 'The pens gave ' + r.freed + ' foxes back to the hills, and golden eagles ate them. ' : 'Golden eagles went on hunting them. ') + (g ? 'With the pigs gone, the hungry eagles took even more foxes.' : 'The cause was still there. ' + (b ? 'Adding foxes does not remove it.' : 'Nothing you did touched it: the eagles.'));
=======
    return n + (a.kinds > b.kinds ? 'The same land was left. But in a small piece there are only a few pairs of each kind, and when they are lost, none can walk or fly in across the streets.' + (b.silent ? ' ' + b.silent + (b.silent === 1 ? ' piece is' : ' pieces are') + ' silent.' : '') : p.strips ? 'The strips of bushes let birds move from piece to piece, so the pieces work almost like one.' : 'With so few pieces the difference is too small to see.') + (p.cats ? ' Cats cost both plans at least one kind.' : '');
  }
  function solWhy(p) {
    const r = solAfter(solP(p), 2012), n = f0(r.foxes) + (r.foxes === 1 ? ' fox' : ' foxes') + ' in 2012. ', e = p.eagles >= 2000, g = p.pigs >= 2000, b = p.pens >= 2000; if (!e) return n + (b ? 'The pens gave ' + r.freed + ' foxes back to the hills, and golden eagles ate them. ' : 'Golden eagles went on hunting them. ') + (g ? 'With the pigs gone, the hungry eagles took even more foxes.' : 'The cause was still there. ' + (b ? 'Adding foxes does not remove it.' : 'Nothing you did touched it: the eagles.'));
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    if (!g) return n + 'The eagles are being moved, ' + r.eaglesMoved + ' so far' + (r.foxes < 25 ? ', but it began too late: hardly any foxes were left.' : ', and the foxes come back.') + ' The wild pigs still feed new eagles, so the moving can never stop.'; return n + (r.foxes < 25 ? 'The eagles were moved, but too late. By then hardly any foxes were left.' : r.foxes < 1000 ? 'The cause was removed late, so the foxes are only part of the way back.' : 'The hunters were moved away, and the pigs that fed them are gone. The cause was removed, and the foxes did the rest' + (b ? ', with a good start from the pens.' : '.'));
  }
  const evlN = p => evlMany(evlP(p), 20).alive, evlAns = p => { const n = evlN(p); return n <= 4 ? 'few' : n < 16 ? 'half' : 'most'; };
  function evlWhy(p) {
    const n = evlN(p), t = 'Lions were left in ' + n + ' of 20 runs. '; if (p.choice === 'none' || !p.every) return t + (p.choice === 'none' ? 'Cut off by the freeway, close relatives have cubs together, and the cubs are weaker. Then a few bad years are enough.' : 'A ' + p.choice + ' that ' + (p.choice === 'truck' ? 'brings no lion' : 'no lion uses') + ' is the same as nothing for the lions.');
    return t + (n >= 16 ? (p.every < 1 ? 'More than needed: one every two years does as well.' : 'One new lion now and then is enough: it brings fresh variety to the family, and the cubs are strong again.') : n >= 5 ? 'In some runs the family lasted, in others not. This is the edge: any rarer, and it fails.' : 'Newcomers this rare do not keep the family varied enough.') + (p.choice === 'truck' ? '' : ' But nobody knows yet how often lions will use a ' + p.choice + '. That number was your “what if”.');
  }
<<<<<<< HEAD
  const HELP = { shore: 'sandpipers', duck: 'ducks', both: 'sandpipers and ducks' }, ricMark = p => { const a = ricTop(p); return a === p.help ? ' <b>That was your aim.</b>' : ' You wanted to help ' + HELP[p.help] + '. <b>Change the depth or the weeks and try again.</b>'; };
=======
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
  const ricTop = p => { const m = ricAfter(ricP(p)).most, a = m.shore, b = m.duck; return Math.max(a, b) < 200 ? 'none' : a > b * 1.25 ? 'shore' : b > a * 1.25 ? 'duck' : 'both'; };
  function ricWhy(p) {
    const r = ricAfter(ricP(p)), m = r.most, a = ricTop(p), n = 'At most ' + f0(m.shore) + ' sandpipers, ' + f0(m.duck) + ' ducks and ' + f0(m.crane) + ' cranes on one day. ', q = r.plan; const late = q.planting === 'on time' ? '' : ' The farmer plants ' + q.planting + ': the fields were drained too late in spring.';
    if (!q.fields) return p.depth <= 0 ? 'At 0 cm the fields stay dry.' : !p.fields ? 'No field was chosen.' : q.held === 'rice still standing' ? 'The rice is still standing. Choose a later week.' : q.held === 'water' ? 'Your water is not enough for even one field this deep.' : 'No field could be flooded.'; const spring = q.end > 30; if (a === 'none') return n + (p.depth > 38 ? 'The water is too deep: no legs reach the bottom, and ducks cannot reach it by tipping up.' : p.depth < 1 ? 'There is hardly any water.' : 'In these weeks few birds are in the valley.') + late;
    return n + (a === 'shore' ? 'Sandpipers have short legs. They like water under 10 cm deep; deeper than that, fewer can stand.' + (spring ? ' Most of them pass through in March and April.' : '') : a === 'duck' ? 'Ducks tip up and reach down to the bottom, so they use deeper water.' + (q.start < 28 && q.end > 14 ? ' Most are here in midwinter.' : '') : 'This depth and these weeks suit both.') + late;
  }
  const helperSay = p => { const o = []; if (!p.bees) o.push('<b>All the bees are gone.</b> The wind still blows' + (p.workers ? ', and <b>' + f0(p.workers) + ' workers</b> brush pollen onto flowers by hand for ' + p.bloomDays + ' days' : '')); else o.push('The bees are at work' + (p.workers ? ', and ' + f0(p.workers) + ' workers help with brushes' : '')); return o.join('. '); };
  const PREDICT = {
<<<<<<< HEAD
    services: { ask: S => { const p = S.p; return netOn(p) ? 'Almond trees are in bloom. ' + (p.bees ? 'Rented bees work here, but' : 'There are <b>no bees</b> this year, and') + ' <b>a net covers half of the trees</b>, so no bee gets in there. ' + (p.workers ? '<b>' + f0(p.workers) + ' workers</b> brush pollen onto the flowers under the net by hand. ' : '') + 'How many almonds will the trees under the net carry at harvest?' : 'Three acres of almond trees are in bloom. ' + helperSay(p) + '. How many almonds will the trees carry at harvest?'; }, options: [{ v: 'same', label: 'As many as ever' }, { v: 'fewer', label: 'Fewer, but more than half' }, { v: 'less', label: 'Less than half as many' }], about: S => [S.p.jobs, S.p.net, S.p.bees, S.p.workers, S.p.bloomDays].join(), answer: S => svcAnswer(inP(S.p)), done: S => S.v.t >= 6, why: S => (netOn(S.p) ? 'Outside the net the trees carry ' + f0(svcAfter(outP(S.p), 6).share * 100) + ' %. Under it: ' : '') + svcWhy(Object.assign({}, S.p, { bees: inP(S.p).bees })) },
    threats: { ask: S => { const p = S.p, n = thrBlocks(p); return 'Houses will cover half of this canyon land. Plan A leaves one big wild piece. Plan B leaves <b>just as much</b> wild land, ' + (n === 1 ? 'also in one piece. <b>Draw streets across Plan B</b> to cut it up. ' : 'cut by streets into <b>' + n + ' pieces</b>' + (p.strips ? ', joined by strips of bushes' : '') + '. ') + (p.cats ? 'House cats run free. ' : '') + 'How many of the 8 kinds of canyon birds still live in your Plan B after 50 years?'; }, options: [{ v: 'seven', label: '7 or 8' }, { v: 'five', label: '5 or 6' }, { v: 'four', label: '4 or fewer' }], about: S => [S.p.blocks, S.p.strips, S.p.cats].join(), answer: S => thrLeft(thrP(S.p)), done: S => S.v.done, why: S => thrWhy(S.p) },
    solutions: { ask: S => { const on = SCI.tools.filter(k => S.p[k] >= 2000).sort((a, b) => S.p[a] - S.p[b]); return 'In 2000 only 55 grown foxes are left on Santa Cruz Island, and golden eagles hunt them. You do ' + (on.length ? 'this: ' + on.map(k => '<b>' + TOOLN[k] + '</b> from ' + S.p[k]).join(', ') : '<b>nothing</b>') + (on.length ? ', and nothing else' : '') + '. How many foxes live in the hills in 2012?'; }, options: [{ v: 'many', label: 'Over 1,000' }, { v: 'hundreds', label: '200 to 1,000' }, { v: 'fifty', label: '25 to 200' }, { v: 'none', label: 'Almost none' }], answer: S => solAnswer(solP(S.p), 2012), done: S => S.v.t >= 2012, why: S => solWhy(S.p) },
    evaluate: { ask: S => { const p = S.p; return (p.rank ? '' : '<b>Decide first what counts:</b> hang the four tests on the post. Then the plans appear. ') + 'About 15 mountain lions live here, cut off by a ten-lane freeway. ' + (p.choice === 'none' ? 'You build <b>nothing</b>.' : 'You choose a <b>' + p.choice + '</b>' + (p.every ? ', and suppose it brings <b>' + EVERY(p.every) + '</b>.' : ', but suppose <b>no lion ever uses it</b>.')) + ' The next 50 years are run 20 times. In how many runs are lions still there at the end?'; }, options: [{ v: 'few', label: 'Hardly any: 0 to 4' }, { v: 'half', label: 'About half: 5 to 15' }, { v: 'most', label: 'Nearly all: 16 to 20' }], about: S => [S.p.choice, S.p.every].join(), answer: S => evlAns(S.p), done: S => S.v.reveal >= 1, why: S => evlWhy(S.p) },
    real: { ask: S => { const p = S.p; return 'You farm rice, and you want to help <b>' + HELP[p.help] + '</b>. After the harvest you flood <b>' + p.fields + (p.fields === 1 ? ' field' : ' fields') + '</b>, <b>' + p.depth + ' cm</b> deep, from ' + WEEK(Math.min(p.start, p.end)) + ' to ' + WEEK(Math.max(p.start, p.end)) + '. Which birds will come in the largest numbers?'; }, options: [{ v: 'shore', label: 'Sandpipers and their kin' }, { v: 'duck', label: 'Ducks' }, { v: 'both', label: 'About as many of each' }, { v: 'none', label: 'Hardly any birds' }], answer: S => ricTop(S.p), done: S => S.v.done, why: S => ricWhy(S.p) + ricMark(S.p) }
=======
    services: { ask: S => 'Three acres of almond trees are in bloom. ' + helperSay(S.p) + '. How many almonds will the trees carry at harvest?', options: [{ v: 'same', label: 'As many as ever' }, { v: 'fewer', label: 'Fewer, but more than half' }, { v: 'less', label: 'Less than half as many' }], answer: S => svcAnswer(svcP(S.p)), done: S => S.v.t >= 6, why: S => svcWhy(S.p) },
    threats: { ask: S => 'Houses will cover half of this canyon land. Plan A leaves <b>one big wild piece</b>. Plan B leaves the same area in <b>' + thrBlocks(S.p) + (thrBlocks(S.p) === 1 ? ' piece' : ' pieces') + '</b>' + (S.p.strips && thrBlocks(S.p) > 1 ? ', joined by strips of bushes' : '') + '. ' + (S.p.cats ? 'House cats run free. ' : '') + 'After 50 years, where do more kinds of canyon birds live?', options: [{ v: 'A', label: 'Plan A' }, { v: 'B', label: 'Plan B' }, { v: 'same', label: 'The same' }], answer: S => thrAnswer(thrP(S.p)), done: S => S.v.done, why: S => thrWhy(S.p) },
    solutions: { ask: S => { const on = SCI.tools.filter(k => S.p[k] >= 2000).sort((a, b) => S.p[a] - S.p[b]); return 'In 2000 only 55 grown foxes are left on Santa Cruz Island, and golden eagles hunt them. You do ' + (on.length ? 'this: ' + on.map(k => '<b>' + TOOLN[k] + '</b> from ' + S.p[k]).join(', ') : '<b>nothing</b>') + (on.length ? ', and nothing else' : '') + '. How many foxes live in the hills in 2012?'; }, options: [{ v: 'many', label: 'Over 1,000' }, { v: 'hundreds', label: '200 to 1,000' }, { v: 'fifty', label: '25 to 200' }, { v: 'none', label: 'Almost none' }], answer: S => solAnswer(solP(S.p), 2012), done: S => S.v.t >= 2012, why: S => solWhy(S.p) },
    evaluate: { ask: S => { const p = S.p; return 'About 15 mountain lions live here, cut off by a ten-lane freeway. ' + (p.choice === 'none' ? 'You build <b>nothing</b>.' : 'You choose a <b>' + p.choice + '</b>' + (p.every ? ', and suppose it brings <b>' + EVERY(p.every) + '</b>.' : ', but suppose <b>no lion ever uses it</b>.')) + ' The next 50 years are run 20 times. In how many runs are lions still there at the end?'; }, options: [{ v: 'few', label: 'Hardly any: 0 to 4' }, { v: 'half', label: 'About half: 5 to 15' }, { v: 'most', label: 'Nearly all: 16 to 20' }], answer: S => evlAns(S.p), done: S => S.v.reveal >= 1, why: S => evlWhy(S.p) },
    real: { ask: S => { const p = S.p; return 'After the harvest you flood <b>' + p.fields + (p.fields === 1 ? ' field' : ' fields') + '</b>, <b>' + p.depth + ' cm</b> deep, from ' + WEEK(Math.min(p.start, p.end)) + ' to ' + WEEK(Math.max(p.start, p.end)) + '. Which birds will come in the largest numbers?'; }, options: [{ v: 'shore', label: 'Sandpipers and their kin' }, { v: 'duck', label: 'Ducks' }, { v: 'both', label: 'About as many of each' }, { v: 'none', label: 'Hardly any birds' }], answer: S => ricTop(S.p), done: S => S.v.done, why: S => ricWhy(S.p) }
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
  };

  /* ---------------- the clock ---------------- */
  const HOME = { services: [.42, 5.4], threats: [.86, 5.2], solutions: [.56, 5.4], evaluate: [.60, 5], real: [.37, 5.4] };
  function setup(S) {
    const p = S.p, H = HOME[p.setup]; S.ta = 0; S.ts = 0; S.rev = 0; if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -Math.PI / 2, phi: H[0], dist: H[1], target: [0, 0, .2], fov: .50 }); S.cam.minDist = H[1] * .15; S.cam.maxDist = H[1] * 3; S.camFor = p.setup; }
<<<<<<< HEAD
    if (p.setup === 'services') { S.M = svcNew(inP(p)); S.O = svcNew(outP(p)); S.rows = [svcRead(S.M, inP(p))]; S.br = { t: 0, on: false, bee: 0, you: {}, rub: {}, at: [BRN[1][0] + .58, BRN[1][1] - .02, BRN[1][2] - .05] }; } if (p.setup === 'threats') { S.M = thrNew(thrP(p)); S.street = null; S.earAt = null; S.note = null; if (!S.ear || !(S.t > 0) && !S.keepEar) S.ear = { side: 1, i: 0 }; S.keepEar = false; } if (p.setup === 'solutions') { S.M = solNew(solP(p)); S.rows = [solRead(S.M, solP(p))]; } if (p.setup === 'evaluate') { S.M = evlNew(evlP(p)); S.many = null; S.carry = null; if (!p.rank && !S.hooks) S.hooks = [null, null, null, null]; if (p.rank) S.hooks = p.rank.split(','); else if (!(S.t > 0)) S.hooks = [null, null, null, null]; S.post = !p.rank; S.late = false; } if (p.setup === 'real') { S.M = ricNew(ricP(p)); S.rows = [ricRead(S.M, ricP(p))]; }
=======
    if (p.setup === 'services') { S.M = svcNew(svcP(p)); S.rows = [svcRead(S.M, svcP(p))]; } if (p.setup === 'threats') S.M = thrNew(thrP(p)); if (p.setup === 'solutions') { S.M = solNew(solP(p)); S.rows = [solRead(S.M, solP(p))]; } if (p.setup === 'evaluate') { S.M = evlNew(evlP(p)); S.many = null; } if (p.setup === 'real') { S.M = ricNew(ricP(p)); S.rows = [ricRead(S.M, ricP(p))]; }
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    S.v = view(S);
  }
  function step(S, dt) {
    const p = S.p; S.ta += dt; S.ts += dt;
<<<<<<< HEAD
    if (p.setup === 'services') { const d = Math.min(dt * (S.M.t < 1 ? .14 : .75), 12 - S.M.t); if (d > 0) { svcStep(S.M, inP(p), d); svcStep(S.O, outP(p), d); S.rows.push(Object.assign(svcRead(S.M, inP(p)), { out: svcRead(S.O, outP(p)).share })); if (S.rows.length > 900) S.rows.splice(1, 1); }
      const B = S.br; if (B.t > 0 && B.t < 8) { B.t = Math.min(8, B.t + dt); B.bee = Math.floor(B.t * 5 / 8 + 1e-6); if (B.on) for (let i = 0; i < 9; i++) { const c = flowerAt(1, i); if (Math.hypot(c[0] - B.at[0], c[2] - B.at[2]) < .065 && !B.you[i]) { B.rub[i] = (B.rub[i] || 0) + dt; if (B.rub[i] > 2.2) B.you[i] = 1; break; } } } }
=======
    if (p.setup === 'services') { const d = Math.min(dt * (S.M.t < 1 ? .14 : .75), 12 - S.M.t); if (d > 0) { svcStep(S.M, svcP(p), d); S.rows.push(svcRead(S.M, svcP(p))); if (S.rows.length > 900) S.rows.splice(1, 1); } }
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    if (p.setup === 'threats') thrStep(S.M, thrP(p), dt * (S.M.t < 6 ? 1 : 2.6));
    if (p.setup === 'solutions') { const d = Math.min(dt * .62, 2015 - S.M.t); if (d > 0) { solStep(S.M, solP(p), d); const r = solRead(S.M, solP(p)); if (r.t - S.rows[S.rows.length - 1].t > .09) S.rows.push(r); } }
    if (p.setup === 'evaluate') { if (S.M.t < 50) evlStep(S.M, evlP(p), dt * 3); else { if (!S.many) S.many = evlMany(evlP(p), 20); S.rev = Math.min(1, S.rev + dt / 4); } }
    if (p.setup === 'real') { const d = Math.min(dt * 1.7, 43 - S.M.t); if (d > 0) { ricStep(S.M, ricP(p), d); S.rows.push(ricRead(S.M, ricP(p))); if (S.rows.length > 900) S.rows.splice(1, 1); } }
    S.v = view(S);
  }
  const season = m => ['February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January'][Math.min(11, Math.floor(m + 1e-6))];
  function view(S) {
    const p = S.p;
    if (p.setup === 'services') {
<<<<<<< HEAD
      const r = svcRead(S.M, inP(p)), o = svcRead(S.O, outP(p)), done = S.M.t >= 12 - 1e-6, v = Object.assign(r, { done, out: o.share, netted: netOn(p) }); if (netOn(p)) { r.bill[0].cost = o.bill[0].cost; r.total = r.bill.reduce((a, b) => a + b.cost, 0); }
      v.head = netOn(p) ? (r.t < .01 ? 'Almond trees in bloom. A net covers half of them' : season(r.t) + ': ' + (r.petalsOpen ? (p.bees ? 'bees work outside the net' : 'no bees anywhere') + (p.workers ? ', ' + f0(p.workers) + ' workers under it' : ', nobody under it') : r.t < 7 ? 'outside ' + f0(o.share * 100) + ' % of a full crop, under the net ' + f0(r.share * 100) + ' %' : 'crop outside ' + f0(o.share * 100) + ' %, under the net ' + f0(r.share * 100) + ' %. The bill: $' + f0(r.total))) : r.t < .01 ? 'An almond orchard in bloom, ' + f0(SVC.trees) + ' trees, each one drawn' + (p.bees ? '' : '. Not a bee in the air') : season(r.t) + ': ' + (r.petalsOpen ? (p.bees ? 'the bees are at work' : p.workers ? f0(p.workers) + ' workers have brushed ' + f0(r.brushed) + ' flowers' : 'the flowers wait for pollen') : r.t < 7 ? 'the trees carry ' + f0(r.share * 100) + ' % of a full crop' : done ? 'the crop was ' + f0(r.share * 100) + ' % of full, and the bill is $' + f0(r.total) : 'crop ' + f0(r.share * 100) + ' % of full, ' + r.gophers + ' gophers, ' + f1(r.bankLost * 100) + ' cm of bank gone');
      v.sub = (netOn(p) ? 'three acres on each side, one tree drawn for two · Central Valley, California · the crop without bees is an estimate' : 'bees, owls and people drawn too big · Central Valley, California · the crop without bees, the gophers and the bank are estimates'); return v;
=======
      const r = svcRead(S.M, svcP(p)), done = S.M.t >= 12 - 1e-6, v = Object.assign(r, { done });
      v.head = r.t < .01 ? 'An almond orchard in bloom, ' + f0(SVC.trees) + ' trees, each one drawn' + (p.bees ? '' : '. Not a bee in the air') : season(r.t) + ': ' + (r.petalsOpen ? (p.bees ? 'the bees are at work' : p.workers ? f0(p.workers) + ' workers have brushed ' + f0(r.brushed) + ' flowers' : 'the flowers wait for pollen') : r.t < 7 ? 'the trees carry ' + f0(r.share * 100) + ' % of a full crop' : done ? 'the crop was ' + f0(r.share * 100) + ' % of full, and the bill is $' + f0(r.total) : 'crop ' + f0(r.share * 100) + ' % of full, ' + r.gophers + ' gophers, ' + f1(r.bankLost * 100) + ' cm of bank gone');
      v.sub = 'bees, owls and people drawn too big · Central Valley, California · the crop without bees, the gophers and the bank are estimates'; return v;
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    }
    if (p.setup === 'threats') {
      const A1 = thrRead(S.M, { blocks: 1, cats: p.cats }), B1 = thrRead(S.M, thrP(p)), v = { t: S.M.t, plans: [A1, B1], done: S.M.t >= 50 - 1e-6 }, n = thrBlocks(p); const lost = B1.gone.map(k => THR.birds.find(b => b.id === k).name);
      v.head = v.t < .01 ? 'Houses cover half the land in both plans. Every kind of bird is still there' : 'Year ' + f0(v.t) + ': ' + A1.kinds + ' of 8 kinds in the one big piece, ' + B1.kinds + ' in ' + (n === 1 ? 'Plan B' : 'the ' + n + ' pieces') + (lost.length && lost.length < 4 ? '. Lost from B: ' + lost.join(', ') : '');
      v.sub = 'one bird drawn for 4 pairs, houses and birds too big · canyons of San Diego, California · a rule fitted to 36 real canyons'; return v;
    }
    if (p.setup === 'solutions') {
      const r = solRead(S.M, solP(p)), v = Object.assign(r, { done: S.M.t >= 2015 - 1e-6 }), y = String(Math.floor(r.t + 1e-6));
      v.head = r.t < 2000.02 ? 'Santa Cruz Island, 2000: 55 grown foxes are left. 12 golden eagles hunt them' : y + ': ' + f0(r.foxes) + (r.foxes === 1 ? ' wild fox' : ' wild foxes') + (r.inPens ? ', ' + r.inPens + ' in pens' : '') + ', ' + r.eagles + (r.eagles === 1 ? ' golden eagle, ' : ' golden eagles, ') + (r.pigs ? f0(r.pigs) + ' pigs' : 'no pigs');
      v.sub = 'foxes and eagles drawn far too big · Santa Cruz Island, California · a model fitted to six real counts · release only, and pigs first, are “what ifs”'; return v;
    }
    if (p.setup === 'evaluate') {
<<<<<<< HEAD
      const q = evlP(p), r = evlRead(S.M, q), done = S.M.t >= 50, e = evlEvery(q), ready = EVL.options[evlStart(q)].ready, wk = e > 0 && r.t > ready ? ((r.t % Math.max(e, 1)) / Math.min(1.6, Math.max(e, 1))) : 0, v = Object.assign(r, { done, many: S.many, posting: !p.rank || S.post, scores: p.rank ? planScore(p) : null, reveal: S.rev, walk: done ? 0 : wk });
      v.head = r.t < .02 ? '15 mountain lions, cut off by ten lanes of cars. All other lions live beyond the road' : !done ? 'Year ' + f0(r.t) + ': ' + (r.gone ? 'the last lion here is gone' : r.lions + ' lions' + (r.cubs ? ', ' + r.cubs + ' of them cubs' : '') + (r.came ? '. ' + r.came + (r.came === 1 ? ' newcomer' : ' newcomers') + ' so far' : '')) : S.rev < 1 ? 'One run is not enough: the same plan is now run 20 times' : 'Lions are left in ' + S.many.alive + ' of 20 runs' + (p.rank ? '. On your tests ' + (b => !b[0].total ? 'no plan gets a point: the lions are lost' : b.length > 1 ? 'two plans are level' : 'the ' + b[0].c + ' scores highest')(v.scores.filter(z => z.total === Math.max(...v.scores.map(y => y.total)))) : ''); if (v.posting) v.head = S.hooks.every(Boolean) ? 'Your order of tests. Hang them another way if you like' : 'First decide what counts. Hang the four tests, the most important on top'; else if (S.late && S.rev >= 1) v.head = 'You changed your tests after seeing the scores. ' + v.head.slice(v.head.indexOf('On your tests'));
      v.sub = 'cars and lions drawn too big · Santa Monica Mountains, Los Angeles · the bridge opened in December 2026: its use is not known yet'; return v;
    }
    const q = ricP(p), r = ricRead(S.M, q), v = Object.assign(r, { done: S.M.t >= 43 - 1e-6 }), tot = r.now.shore + r.now.duck + r.now.crane;
    v.head = r.t < .02 ? 'Twenty rice fields in August. The rice still stands' : WEEK(r.t)[0].toUpperCase() + WEEK(r.t).slice(1) + ': ' + (r.wet ? f0(r.now.shore) + ' sandpipers, ' + f0(r.now.duck) + ' ducks, ' + f0(r.now.crane) + ' cranes. ' + r.plan.fields + ' fields are wet' : v.done ? 'the season is over. Planting was ' + r.plan.planting : r.t < q.start ? (r.t < 5 ? 'the rice still stands' : r.t < 13 ? 'the rice is being cut' : 'the fields lie in stubble') : 'the fields are drained'); void tot;
    v.sub = 'one bird drawn for 40, too big · Sacramento Valley, California · depths from real flocks; duck numbers are estimates'; return v;
  }
  function onDrag(S, e) {
    const p = S.p, id = e.id, set = (k, v) => { if (p[k] !== v) { p[k] = v; setup(S); } }, tap = e.phase === 'end'; if (e.phase === 'start') { S.pull = 0; S.pushX = 0; S.v0 = Object.assign({}, p); }
    if (/^tag\d/.test(id)) {
      const k = Object.keys(TEST)[+id[3]], H = S.hooks.slice(), was = H.indexOf(k); if (e.phase === 'start') S.pull0 = [e.x, e.y]; const far = Math.hypot(e.x - S.pull0[0], e.y - S.pull0[1]) > 12; if (!tap) { S.carry = far ? { k, x: e.x, y: e.y } : null; return; } S.carry = null;
      let to = -1, bd = 80; H.forEach((_, i) => { const q = G3().at(S, hookAt(i, S.cam && S.cam._rect && S.cam._rect.w < 640)), d = Math.hypot(q.x + 40 - e.x, q.y - e.y); if (d < bd + 40 && Math.abs(q.y - e.y) < 24) { bd = d; to = i; } }); if (!far) to = was < 0 ? H.indexOf(null) : -2; if (to === -2) H[was] = null; else if (to >= 0) { const o = H[to]; H[to] = k; if (was >= 0) H[was] = o; } else if (was >= 0) H[was] = null;
      S.hooks = H; if (H.every(Boolean)) { S.late = !!(S.many && S.rev >= 1) && p.rank !== H.join(); p.rank = H.join(); S.post = false; } S.v = view(S); return;
    }
    if (id === 'post') { if (tap) { S.post = true; S.v = view(S); } return; }
    if (id === 'street') {
      const q = planeAt(S, e.x, e.y); if (e.phase === 'start') { S.street = { pts: [[streetAt[0], streetAt[1]]] }; S.note = null; S.pull0 = [e.x, e.y]; return; } if (!S.street) return; if (!tap) { const L0 = S.street.pts[S.street.pts.length - 1]; if (Math.hypot(q[0] - L0[0], q[1] - L0[1]) > .03) S.street.pts.push([clamp(q[0], CAN.X[1] - 1.1, CAN.X[1] + 1.05), clamp(q[1], CAN.y - 1.05, CAN.y + 1.05)]); return; }
      const P = S.street.pts, wx = Math.max(...P.map(z => z[0])) - Math.min(...P.map(z => z[0])), wy = Math.max(...P.map(z => z[1])) - Math.min(...P.map(z => z[1])), far = Math.hypot(e.x - S.pull0[0], e.y - S.pull0[1]) > 14, n = thrBlocks(p); S.street = null; S.keepEar = true;
      if (!far) { if (n > 1) set('blocks', n - 1); else { S.note = { t: S.ta, text: 'drag it across Plan B', at: [CAN.X[1], CAN.y, .05] }; S.v = view(S); } return; } if (Math.max(wx, wy) < .75 * CAN.s) { S.note = { t: S.ta, text: 'all the way across', at: [CAN.X[1], CAN.y, .05] }; S.v = view(S); return; } if (n < 10) set('blocks', n + 1); return;
    }
    if (id === 'ear') { const q = planeAt(S, e.x, e.y); if (!tap) { S.earAt = [q[0], q[1], .04]; S.v = view(S); return; } S.earAt = null; let b = null, bd = 9; const N = S.cam && S.cam._rect && S.cam._rect.w < 640; (N ? [1] : [0, 1]).forEach(side => patchRects(side ? thrBlocks(p) : 1, CAN.s).forEach((c, i) => { const d = Math.max(0, Math.max(Math.abs(q[0] - CAN.X[side] - c[0]), Math.abs(q[1] - CAN.y - c[1])) - c[2] / 2) + .01 * Math.hypot(q[0] - CAN.X[side] - c[0], q[1] - CAN.y - c[1]); if (d < bd) { bd = d; b = { side, i }; } })); S.ear = b; S.v = view(S); return; }
    if (id === 'net') { if (tap && !A().choose('net', !p.net)) set('net', !p.net); return; }
    if (id === 'brush') { const B = S.br, b = BRN[1]; if (e.phase === 'start') S.pull0 = [e.x, e.y]; if (B.t >= 8 && tap && Math.hypot(e.x - S.pull0[0], e.y - S.pull0[1]) < 12) { Object.assign(B, { t: 0, bee: 0, you: {}, rub: {}, on: false }); S.v = view(S); return; } if (tap) { B.on = false; S.v = view(S); return; } const q = under(S, e.x, e.y, [b[0], b[1] - .06, b[2] + .10]); B.at = [clamp(q[0] - .05, b[0] - .55, b[0] + .62), b[1] - .02, clamp(q[2] - .10, b[2] - .20, b[2] + .30)]; if (S.ta && e.phase === 'move') { B.on = true; if (!B.t) B.t = .001; } S.v = view(S); return; }
    if (id === 'bees' || id === 'owls' || id === 'roots' || id === 'strips' || id === 'cats') { if (tap && !A().choose(id, !p[id])) set(id, !p[id]); return; } if (/^o(bridge|tunnel|truck)$/.test(id)) { if (tap) { const c = p.choice === id.slice(1) ? 'none' : id.slice(1); if (!A().choose('choice', c, ['none', 'bridge', 'tunnel', 'truck'].indexOf(c))) set('choice', c); } return; }
    if (/^t/.test(id) && p.setup === 'solutions') { if (!tap) return; const k = id.slice(1), q0 = G3().at(S, [SCI.bar[0], SCI.bar[1], .05]), q1 = G3().at(S, [SCI.bar[2], SCI.bar[1], .05]), tr = G3().at(S, [0, SCI.tray, .05]), u = (e.x - q0.x) / (q1.x - q0.x), moved = Math.hypot(e.x - G3().at(S, toolAt(p, k)).x, e.y - G3().at(S, toolAt(p, k)).y); if (moved < 12) set(k, p[k] >= 2000 ? 1999 : 2000); else set(k, e.y > (q0.y + tr.y) / 2 ? 1999 : clamp(2000 + Math.round(u * 15), 2000, 2008)); return; }
    if (e.phase !== 'move') return; S.pull -= e.dy; S.pushX += e.dx;
    if (id === 'workers') set('workers', clamp(Math.round((S.v0.workers + S.pull * 1.2) / 5) * 5, 0, 200)); if (id === 'every') { const L = [0, 10, 5, 4, 3, 2, 1, .2], i = clamp(L.indexOf(S.v0.every) + Math.round(S.pull * .03), 0, 7); set('every', L[i]); }
=======
      const q = evlP(p), r = evlRead(S.M, q), done = S.M.t >= 50, e = evlEvery(q), ready = EVL.options[evlStart(q)].ready, wk = e > 0 && r.t > ready ? ((r.t % Math.max(e, 1)) / Math.min(1.6, Math.max(e, 1))) : 0, v = Object.assign(r, { done, many: S.many, reveal: S.rev, walk: done ? 0 : wk });
      v.head = r.t < .02 ? '15 mountain lions, cut off by ten lanes of cars. All other lions live beyond the road' : !done ? 'Year ' + f0(r.t) + ': ' + (r.gone ? 'the last lion here is gone' : r.lions + ' lions' + (r.cubs ? ', ' + r.cubs + ' of them cubs' : '') + (r.came ? '. ' + r.came + (r.came === 1 ? ' newcomer' : ' newcomers') + ' so far' : '')) : S.rev < 1 ? 'One run is not enough: the same plan is now run 20 times' : 'Twenty runs of the same plan: lions are left in ' + S.many.alive + ' of them';
      v.sub = 'cars and lions drawn too big · Santa Monica Mountains, Los Angeles · the wildlife bridge opened on 2 December 2026: how often lions will use it is not known yet'; return v;
    }
    const q = ricP(p), r = ricRead(S.M, q), v = Object.assign(r, { done: S.M.t >= 43 - 1e-6 }), tot = r.now.shore + r.now.duck + r.now.crane;
    v.head = r.t < .02 ? 'Twenty rice fields in August. The rice still stands' : WEEK(r.t)[0].toUpperCase() + WEEK(r.t).slice(1) + ': ' + (r.wet ? f0(r.now.shore) + ' sandpipers, ' + f0(r.now.duck) + ' ducks, ' + f0(r.now.crane) + ' cranes. ' + r.plan.fields + ' fields are wet' : v.done ? 'the season is over. Planting was ' + r.plan.planting : r.t < q.start ? (r.t < 5 ? 'the rice still stands' : r.t < 13 ? 'the rice is being cut' : 'the fields lie in stubble') : 'the fields are drained'); void tot;
    v.sub = 'one bird drawn for 40, and too big · Sacramento Valley, California · depths from measured flocks; duck numbers and season curves are estimates'; return v;
  }
  function onDrag(S, e) {
    const p = S.p, id = e.id, set = (k, v) => { if (p[k] !== v) { p[k] = v; setup(S); } }, tap = e.phase === 'end'; if (e.phase === 'start') { S.pull = 0; S.pushX = 0; S.v0 = Object.assign({}, p); }
    if (id === 'bees' || id === 'owls' || id === 'roots' || id === 'strips' || id === 'cats') { if (tap && !A().choose(id, !p[id])) set(id, !p[id]); return; } if (/^o(bridge|tunnel|truck)$/.test(id)) { if (tap) { const c = p.choice === id.slice(1) ? 'none' : id.slice(1); if (!A().choose('choice', c, ['none', 'bridge', 'tunnel', 'truck'].indexOf(c))) set('choice', c); } return; }
    if (/^t/.test(id) && p.setup === 'solutions') { if (!tap) return; const k = id.slice(1), q0 = G3().at(S, [SCI.bar[0], SCI.bar[1], .05]), q1 = G3().at(S, [SCI.bar[2], SCI.bar[1], .05]), tr = G3().at(S, [0, SCI.tray, .05]), u = (e.x - q0.x) / (q1.x - q0.x), moved = Math.hypot(e.x - G3().at(S, toolAt(p, k)).x, e.y - G3().at(S, toolAt(p, k)).y); if (moved < 12) set(k, p[k] >= 2000 ? 1999 : 2000); else set(k, e.y > (q0.y + tr.y) / 2 ? 1999 : clamp(2000 + Math.round(u * 15), 2000, 2008)); return; }
    if (e.phase !== 'move') return; S.pull -= e.dy; S.pushX += e.dx;
    if (id === 'workers') set('workers', clamp(Math.round((S.v0.workers + S.pull * 1.2) / 5) * 5, 0, 200)); if (id === 'blocks') set('blocks', clamp(Math.round(S.v0.blocks + S.pushX * .03), 1, 10)); if (id === 'every') { const L = [0, 10, 5, 4, 3, 2, 1, .2], i = clamp(L.indexOf(S.v0.every) + Math.round(S.pull * .03), 0, 7); set('every', L[i]); }
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    if (id === 'depth') set('depth', clamp(Math.round((S.v0.depth + S.pull * .22)), 0, 50)); if (id === 'start' || id === 'end') { const w = Math.round(along(S, [RCE.bar[0], RCE.bar[1], .06], [RCE.bar[2], RCE.bar[1], .06], e) * 43); set(id, id === 'start' ? Math.min(w, p.end - 1) : Math.max(w, p.start + 1)); }
    if (id === 'fields') { let b = 0, bd = 1e9; for (let i = 0; i < 20; i++) { const c = fieldAt(i), q = G3().at(S, [c[0], c[1], .06]), d = Math.hypot(q.x - e.x, q.y - e.y); if (d < bd) { bd = d; b = i; } } set('fields', b + 1); }
  }
  function onPointer(S, x, y, down, type) { if (type === 'pointerdown' && kit()) kit().chipHit(S, x, y); }
  const LOW = () => .06;      // the camera stays above the bench, the ground and the sea
  function drawStage(S, g) { if (!S.v) S.v = view(S); if (S.cam) S.cam.phi = Math.max(LOW(S), S.cam.phi); DRAW[S.p.setup](S, g); }

  /* ============================================================
     GRAPHS AND NUMBERS
     ============================================================ */
  const GR = '#7ED957', BL = '#6FB4FF', OR = '#FFB35C', RD = '#FF7D6B', GY = '#8FA0C0', PALE = '#E8EEF8', yr = x => String(Math.round(x));
  function waitCard(g, t) { const c = g.ctx; c.clearRect(0, 0, g.w, g.h); c.save(); c.fillStyle = '#A9B6D3'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '500 13px "IBM Plex Sans",sans-serif'; kit().wrapText(c, t, g.w / 2, g.h / 2 - 10, g.w - 50, 18, 3); c.restore(); }
  function bars(g, rows, max, say) { const c = g.ctx; c.clearRect(0, 0, g.w, g.h); const n = rows.length, x0 = Math.min(200, g.w * .42), x1 = g.w - 92, h = Math.min(34, (g.h - 30) / n - 6); c.save(); c.textBaseline = 'middle'; rows.forEach(([t, v, col, s], i) => { const y = 16 + i * ((g.h - 24) / n) + ((g.h - 24) / n - h) / 2, w = Math.max(1.5, (x1 - x0) * clamp(v / max, 0, 1)); c.fillStyle = '#DCE6F6'; c.font = '600 12px "IBM Plex Sans",sans-serif'; c.textAlign = 'right'; c.fillText(kit().fitText(c, t, x0 - 16), x0 - 8, y + h / 2); c.fillStyle = col; c.fillRect(x0, y, w, h); c.textAlign = 'left'; c.fillStyle = '#F2F6FF'; c.fillText(s || (say ? say(v) : f0(v)), x0 + w + 7, y + h / 2); }); c.restore(); }
  const chart = (g, keys, cfg) => { const K = kit(), k = K.plotKey(g, keys), P = g.Plot(Object.assign({ pad: { t: k.t }, xfmt: f0, yfmt: f0 }, cfg)).frame(); return { P, end: () => k.draw(P) }; };
  function plot1(S, g) {
    const p = S.p, v = S.v;
<<<<<<< HEAD
    if (p.setup === 'services') { const q = chart(g, netOn(p) ? [{ c: GR, label: 'crop outside, % of full' }, { c: OR, label: 'crop under the net' }] : [{ c: OR, label: 'crop, % of full' }, { c: '#C89A6A', label: 'gophers' }, { c: BL, label: 'creek bank lost, cm' }], { xmin: 0, xmax: 12, ymin: 0, ymax: 110, xlabel: 'months from 1 February', ylabel: '' }); q.P.clip(() => { if (netOn(p)) { q.P.line(S.rows.map(r => [r.t, (r.out || 0) * 100]), GR, 3); q.P.line(S.rows.map(r => [r.t, r.share * 100]), OR, 3); return; } q.P.line(S.rows.map(r => [r.t, r.share * 100]), OR, 3); q.P.line(S.rows.map(r => [r.t, r.gophers]), '#C89A6A', 2.4); q.P.line(S.rows.map(r => [r.t, r.bankLost * 100]), BL, 2.4); }); q.end(); return; }
=======
    if (p.setup === 'services') { const q = chart(g, [{ c: OR, label: 'crop, % of full' }, { c: '#C89A6A', label: 'gophers' }, { c: BL, label: 'creek bank lost, cm' }], { xmin: 0, xmax: 12, ymin: 0, ymax: 110, xlabel: 'months from 1 February', ylabel: '' }); q.P.clip(() => { q.P.line(S.rows.map(r => [r.t, r.share * 100]), OR, 3); q.P.line(S.rows.map(r => [r.t, r.gophers]), '#C89A6A', 2.4); q.P.line(S.rows.map(r => [r.t, r.bankLost * 100]), BL, 2.4); }); q.end(); return; }
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    if (p.setup === 'threats') { const mk = o => { const D = []; for (let t = 0; t <= v.t + 1e-6; t += .5) D.push([t, thrAfter(o, t).kinds]); return D; }, n = thrBlocks(p), q = chart(g, [{ c: BL, label: 'Plan A, one piece' }, { c: OR, label: 'Plan B, ' + n + (n === 1 ? ' piece' : ' pieces') }], { xmin: 0, xmax: 50, ymin: 0, ymax: 8.6, xlabel: 'years after building', ylabel: 'kinds of birds left' }); q.P.clip(() => { q.P.line(mk({ blocks: 1, cats: p.cats }), BL, 3.4); q.P.line(mk(thrP(p)), OR, 2.4); }); q.end(); return; }
    if (p.setup === 'solutions') { const top = Math.max(120, ...S.rows.map(r => r.foxes)) * 1.12, q = chart(g, [{ c: OR, label: 'foxes in the hills' }, { c: '#C89A6A', label: 'golden eagles (× ' + f0(Math.max(1, Math.round(top / 24 / 5) * 5)) + ')' }, { c: PALE, label: 'real counts', dot: 1 }], { xmin: 2000, xmax: 2015, ymin: 0, ymax: top, xlabel: 'year', ylabel: 'foxes', xfmt: yr }), k = Math.max(1, Math.round(top / 24 / 5) * 5); q.P.clip(() => { q.P.line(S.rows.map(r => [r.t, r.eagles * k]), '#C89A6A', 2); q.P.line(S.rows.map(r => [r.t, r.foxes]), OR, 3); if (v.done) SOL.counts.forEach(c => { if (c[0] <= 2015) q.P.dot(c[0], c[1], 3.6, PALE); }); }); q.end(); return; }
    if (p.setup === 'evaluate') { const H = S.M.hist.filter(h => h[0] <= v.t + 1e-6), q = chart(g, [{ c: OR, label: 'lions, this run' }, { c: GR, label: 'variety left in the family (× 20)' }], { xmin: 0, xmax: 50, ymin: 0, ymax: 26, xlabel: 'years', ylabel: 'lions' }); q.P.clip(() => { q.P.line(H.map(h => [h[0], h[2] * 20]), GR, 2); q.P.line(H.map(h => [h[0], h[1]]), OR, 3); }); q.end(); return; }
    const top = Math.max(1000, ...S.rows.map(r => Math.max(r.now.shore, r.now.duck))) * 1.12, q = chart(g, [{ c: OR, label: 'sandpipers' }, { c: GR, label: 'ducks' }, { c: PALE, label: 'cranes' }], { xmin: 0, xmax: 43, ymin: 0, ymax: top, xlabel: 'weeks from 1 August', ylabel: 'birds on your fields' }); q.P.clip(() => { q.P.line(S.rows.map(r => [r.t, r.now.duck]), GR, 2.6); q.P.line(S.rows.map(r => [r.t, r.now.shore]), OR, 2.6); q.P.line(S.rows.map(r => [r.t, r.now.crane]), PALE, 2.2); q.P.vline(RIC.ready, RD, [4, 3]); }); q.end();
  }
<<<<<<< HEAD
=======
  const TEST = { cost: 'what it costs', helps: 'how much wildlife it helps', lasts: 'how long it lasts', soon: 'how soon it works' };
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
  function plot2(S, g) {
    const p = S.p, v = S.v;
    if (p.setup === 'services') { const c = svcAfter(Object.assign(svcP(p), { bees: true, workers: 0 })), W = svcNeed() * SVC.hours * SVC.wage; if (v.t < 6) return waitCard(g, 'What the same job costs by hand: this appears when the nuts have formed.'); return bars(g, [['bees, rented', c.bill[0].cost, OR, '$' + f0(c.bill[0].cost)], ['the whole crop is worth', SVC.acres * SVC.lbPerAcre * SVC.price, GR, '$' + f0(SVC.acres * SVC.lbPerAcre * SVC.price)], ['all flowers by hand', W, RD, '$' + f0(Math.round(W / 1000) * 1000)]], W * 1.02); }
    if (p.setup === 'threats') { const c = g.ctx, W = g.w, H = g.h, x0 = Math.min(170, W * .36), cw = (W - x0 - 12) / 2, rh = (H - 30) / 8; c.clearRect(0, 0, W, H); c.save(); c.textBaseline = 'middle'; c.font = '600 12px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; c.fillStyle = '#DCE6F6'; ['Plan A', 'Plan B'].forEach((t, i) => c.fillText(t, x0 + cw * (i + .5), 12)); THR.birds.forEach((b, j) => { const y = 24 + rh * j; c.textAlign = 'left'; c.font = '500 ' + Math.min(12, rh - 3) + 'px "IBM Plex Sans",sans-serif'; c.fillStyle = KINDCOL[j]; c.beginPath(); c.arc(14, y + rh / 2, 4.5, 0, TAU); c.fill(); c.fillStyle = '#DCE6F6'; c.fillText(b.name, 26, y + rh / 2); v.plans.forEach((q, i) => { const n = q.patches.filter(z => z.has[j]).length, on = n > 0; c.fillStyle = on ? 'rgba(94,192,74,.30)' : 'rgba(216,67,46,.35)'; c.beginPath(); c.roundRect(x0 + cw * i + 3, y + 1.5, cw - 6, rh - 3, 3); c.fill(); c.textAlign = 'center'; c.fillStyle = on ? '#E7FBDD' : '#FFC8BE'; c.fillText(on ? (q.patches.length > 1 ? 'in ' + n + ' of ' + q.patches.length + ' pieces' : 'still there') : 'gone', x0 + cw * (i + .5), y + rh / 2); }); }); c.restore(); return; }
    if (p.setup === 'solutions') { if (v.t < 2012) return waitCard(g, 'What each plan leads to: this appears in 2012.'); const mk = o => solAfter(Object.assign({}, { pens: null, eagles: null, pigs: null, bald: null, vaccine: null, land: null }, o), 2012).foxes, R = [['your plan', solAfter(solP(p), 2012).foxes, OR], ['nothing', mk({}), GY], ['pens only', mk({ pens: 2000 }), GY], ['pigs first, eagles left', mk({ pens: 2000, pigs: 2000 }), GY], ['eagles, pens, then pigs', mk({ eagles: 2000, pens: 2002, pigs: 2005 }), GR]]; return bars(g, R, 1600, x => f0(x) + ' foxes'); }
<<<<<<< HEAD
    if (p.setup === 'evaluate') { if (!v.many || v.reveal < 1) return waitCard(g, 'How each plan does on your tests: this appears after the 20 runs.'); if (!p.rank) return waitCard(g, 'Hang your four tests first. Then the plans get their points.'); const o = ordr(p), R = ['none', 'bridge', 'tunnel', 'truck'].map(c => { const s = evlScore({ choice: c, every: c === 'none' ? 0 : p.every, harm: 'grows', seed: 25 }, o); const fails = evlMany({ choice: c, every: c === 'none' ? 0 : p.every, harm: 'grows', seed: 25 }, 20).alive < 5; return [c === 'none' ? 'nothing' : 'a ' + c, fails ? 0 : s.total, c === p.choice ? OR : GY, fails ? 'loses the lions' : s.total + ' of ' + s.most + ' points']; }); return bars(g, R, 34); }
=======
    if (p.setup === 'evaluate') { if (!v.many || v.reveal < 1) return waitCard(g, 'How each plan does on your tests: this appears after the 20 runs.'); const o = [p.first].concat(Object.keys(TEST).filter(k => k !== p.first)), R = ['none', 'bridge', 'tunnel', 'truck'].map(c => { const s = evlScore({ choice: c, every: c === 'none' ? 0 : p.every, harm: 'grows', seed: 25 }, o); const fails = evlMany({ choice: c, every: c === 'none' ? 0 : p.every, harm: 'grows', seed: 25 }, 20).alive < 5; return [c === 'none' ? 'nothing' : 'a ' + c, fails ? 0 : s.total, c === p.choice ? OR : GY, fails ? 'loses the lions' : s.total + ' of ' + s.most + ' points']; }); return bars(g, R, 34); }
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    const D = k => [...Array(51)].map((_, d) => [d, ricFit(RIC[k].depth, d) * RIC[k].perHa]), q = chart(g, [{ c: OR, label: 'sandpipers' }, { c: GR, label: 'ducks' }, { c: PALE, label: 'cranes, asleep (× 5)' }, { c: RD, label: 'your depth', dash: [4, 3] }], { xmin: 0, xmax: 50, ymin: 0, ymax: 34, xlabel: 'depth of water, cm', ylabel: 'birds on a hectare, at most' }); if (v.t < 43) { q.end(); return waitCard(g, 'Which depth suits which bird? This appears when the season is over.'); } q.P.clip(() => { q.P.line(D('shore'), OR, 2.8); q.P.line(D('duck'), GR, 2.8); q.P.line(D('crane').map(d => [d[0], d[1] * 5]), PALE, 2.2); q.P.vline(p.depth, RD, [4, 3]); }); q.end();
  }
  const usd = v => '$' + f0(Math.round(v));
  function readouts(S) {
    const p = S.p, v = S.v, R = (label, value, unit, hint, flag) => ({ label, value: String(value), unit: unit || '', hint: hint || null, flag: flag || null });
<<<<<<< HEAD
    if (p.setup === 'services' && netOn(p)) return [R('Month', season(v.t)), R('Crop outside', f0(v.out * 100), '% of full', p.bees ? 'bees' : 'no bees', 'accent'), R('Under the net', f0(v.share * 100), '% of full', p.workers ? f0(p.workers) + ' workers' : 'no bees, no hands', 'accent'), R('Brushed by hand', f0(v.brushed), 'flowers', 'of ' + f0(SVC.trees * SVC.flowers)), R('Your minute', Object.keys(S.br.you).length, 'flowers', 'the bee: ' + S.br.bee), R('Bill so far', usd(v.total), '', 'for work done', 'accent')];
    if (p.setup === 'services') return [R('Month', season(v.t)), R('Crop', f0(v.share * 100), '% of full', f0(v.nuts) + ' almonds', 'accent'), R('Flowers brushed', f0(v.brushed), '', 'of ' + f0(SVC.trees * SVC.flowers)), R('Gophers', v.gophers, '', p.owls ? 'owls hunt them' : p.traps ? 'trapped by hand' : 'nobody hunts them'), R('Creek bank lost', f0(v.bankLost * 100), 'cm', p.roots ? 'roots hold it' : p.bags ? 'sandbags hold it' : 'nothing holds it'), R('Bill so far', usd(v.total), '', 'for work done', 'accent')];
    if (p.setup === 'threats') { const [a, b] = v.plans; return [R('Year', f0(v.t), 'of 50'), R('Plan A', a.kinds, 'of 8 kinds', '1 piece of 100 hectares', 'accent'), R('Plan B', b.kinds, 'of 8 kinds', thrBlocks(p) + (thrBlocks(p) === 1 ? ' piece of ' : ' pieces of ') + f0(b.hectares) + ' hectares', 'accent'), R('In one piece of B', b.perPatch.toFixed(1), 'kinds, on average'), R('Lost first', b.gone.length ? THR.birds[0].name : 'nobody yet')]; }
    if (p.setup === 'solutions') return [R('Year', yr(Math.floor(v.t + 1e-6))), R('Foxes', f0(v.foxes), 'in the hills', null, 'accent'), R('In pens', v.inPens, 'foxes', v.freed ? v.freed + ' set free so far' : null), R('Golden eagles', v.eagles, '', v.eaglesMoved + ' moved so far', 'accent'), R('Wild pigs', f0(v.pigs)), R('One eagle eats', f1(v.foxPerEagle), 'foxes a year', 'at this moment'), R('Tools in use', v.used.length, 'of 6')];
    if (p.setup === 'evaluate') { const s = evlScore(evlP(p), ordr(p)); return [R('Year', f0(v.t), 'of 50'), R('Lions', v.lions, '', v.grown + ' grown, ' + v.cubs + ' cubs', 'accent'), R('Newcomers', v.came, 'so far'), R('Family alike', f0(v.close * 100), '%', 'of its variety lost'), R('Spent', v.cost >= 1 ? '$' + f0(v.cost) + ' million' : usd(v.cost * 1e6)), R('Lions left in', v.many && v.reveal >= 1 ? v.many.alive : '?', 'of 20 runs', v.many && v.reveal >= 1 ? null : 'when this run is over', 'accent'), R('Your points', v.reveal >= 1 ? (v.many.alive < 5 ? 0 : s.total) : '?', 'of 30', v.reveal >= 1 && v.many.alive < 5 ? 'it loses the lions' : TEST[ordr(p)[0]] + ' counts most')]; }
=======
    if (p.setup === 'services') return [R('Month', season(v.t)), R('Crop', f0(v.share * 100), '% of full', f0(v.nuts) + ' almonds', 'accent'), R('Flowers brushed', f0(v.brushed), '', 'of ' + f0(SVC.trees * SVC.flowers)), R('Gophers', v.gophers, '', p.owls ? 'owls hunt them' : p.traps ? 'trapped by hand' : 'nobody hunts them'), R('Creek bank lost', f0(v.bankLost * 100), 'cm', p.roots ? 'roots hold it' : p.bags ? 'sandbags hold it' : 'nothing holds it'), R('Bill so far', usd(v.total), '', 'for work done', 'accent')];
    if (p.setup === 'threats') { const [a, b] = v.plans; return [R('Year', f0(v.t), 'of 50'), R('Plan A', a.kinds, 'of 8 kinds', '1 piece of 100 hectares', 'accent'), R('Plan B', b.kinds, 'of 8 kinds', thrBlocks(p) + (thrBlocks(p) === 1 ? ' piece of ' : ' pieces of ') + f0(b.hectares) + ' hectares', 'accent'), R('In one piece of B', b.perPatch.toFixed(1), 'kinds, on average'), R('Lost first', b.gone.length ? THR.birds[0].name : 'nobody yet')]; }
    if (p.setup === 'solutions') return [R('Year', yr(Math.floor(v.t + 1e-6))), R('Foxes', f0(v.foxes), 'in the hills', null, 'accent'), R('In pens', v.inPens, 'foxes', v.freed ? v.freed + ' set free so far' : null), R('Golden eagles', v.eagles, '', v.eaglesMoved + ' moved so far', 'accent'), R('Wild pigs', f0(v.pigs)), R('One eagle eats', f1(v.foxPerEagle), 'foxes a year', 'at this moment'), R('Tools in use', v.used.length, 'of 6')];
    if (p.setup === 'evaluate') { const s = evlScore(evlP(p), [p.first].concat(Object.keys(TEST).filter(k => k !== p.first))); return [R('Year', f0(v.t), 'of 50'), R('Lions', v.lions, '', v.grown + ' grown, ' + v.cubs + ' cubs', 'accent'), R('Newcomers', v.came, 'so far'), R('Family alike', f0(v.close * 100), '%', 'of its variety lost'), R('Spent', v.cost >= 1 ? '$' + f0(v.cost) + ' million' : usd(v.cost * 1e6)), R('Lions left in', v.many && v.reveal >= 1 ? v.many.alive : '?', 'of 20 runs', v.many && v.reveal >= 1 ? null : 'when this run is over', 'accent'), R('Your points', v.reveal >= 1 ? (v.many.alive < 5 ? 0 : s.total) : '?', 'of 30', v.reveal >= 1 && v.many.alive < 5 ? 'it loses the lions' : TEST[p.first] + ' counts most')]; }
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    const q = v.plan; return [R('Week', f0(v.t), 'of 43', WEEK(v.t)), R('Sandpipers', f0(v.now.shore), 'today', 'most: ' + f0(v.most.shore), 'accent'), R('Ducks', f0(v.now.duck), 'today', 'most: ' + f0(v.most.duck), 'accent'), R('Cranes', f0(v.now.crane), 'today', 'most: ' + f0(v.most.crane)), R('Fields flooded', q.fields, 'of ' + q.asked + ' asked', q.held ? 'held back by: ' + q.held : null), R('Water', f0(q.water / 1000), 'thousand m³', 'you may use ' + f0(p.water / 1000)), R('Paid to the farmer', usd(q.cost)), R('Planting', q.planting)];
  }
  function equation(S) {
    const p = S.p, v = S.v;
    if (p.setup === 'services') return v.bill.map(b => BILLSAY[b.what] + ' ' + usd(b.cost)).join(' + ') + ' = <b>' + usd(v.total) + '</b>';
    if (p.setup === 'threats') return 'wild land left: Plan A 1 × 100 hectares, Plan B ' + thrBlocks(p) + ' × ' + f1(v.plans[1].hectares) + ' = <b>100 hectares</b> each';
    if (p.setup === 'solutions') return 'foxes eaten this year: ' + v.eagles + ' eagles × ' + f1(v.foxPerEagle) + ' = about <b>' + f0(v.eagles * v.foxPerEagle) + '</b> of ' + f0(v.foxes);
    if (p.setup === 'evaluate') { const o = EVL.options[p.choice]; return p.choice === 'none' ? 'nothing built, nothing spent' : p.choice === 'truck' ? '$8,000 a lion, as often as you choose, <b>for ever</b>' : '$' + o.cost + ' million ÷ ' + o.lasts + ' years = about <b>$' + f1(o.cost / o.lasts) + ' million a year</b>'; }
    const q = v.plan; return 'to fill one field: 400,000 m² × ' + f0(p.depth) + ' cm = <b>' + f0(ricFill(p.depth)) + ' m³</b>, and about 4,000 m³ a week to keep it full';
  }
  const EQ_NOTE = { services: 'The bill is for work that people did. It does not say what a bee or an owl is worth.', threats: 'Both plans leave the same area. Only the cut is different.', solutions: 'When the pigs are gone, each eagle takes about three times as many foxes.', evaluate: 'First a plan must work: one that loses the lions gets no points. Then compare it on your four tests.', real: 'A field here is 40 hectares. The pump and the rain must fill it.' };
  const PLAIN = { services: 'living things do work that people need. If they stop, we <b>pay for it or go without</b>', threats: 'losing wild land harms wildlife. <b>Cutting what is left into pieces</b> harms it again', solutions: 'a rescue works when it <b>removes the cause</b>, not only when it adds animals', evaluate: 'choose your tests first, then compare. <b>The best plan depends on the tests</b>', real: 'people and wildlife can share land when <b>the depth and the weeks</b> suit both' };
  const is = (...k) => S => k.includes(S.p.setup), pc = v => f0(v * 100), toolItem = (k, t) => ({ key: k, label: t, min: 1999, max: 2008, step: 1, unit: '', fmt: v => v < 2000 ? 'not used' : 'from ' + v, restructure: true });
  L.register({
    id: 'g7d-biodiversity', grade: 7, unit: '7D', topics: ['D6'], subject: 'biology', chapter: 'Matter and Energy in Ecosystems',
    name: 'Biodiversity and Ecosystem Services', exams: ['NGSS MS-LS2-5', 'NGSS MS-LS4-D', 'NGSS MS-ETS1-B', 'CAST'], weight: 'Unit capstone', is3D: true, bloom: false, autoplay: true,
<<<<<<< HEAD
    stageHint: S => ({ services: S.p.jobs === 'flowers' ? 'Tap the net, try the brush' : 'Tap a helper to lift it out', threats: 'Draw a street across Plan B, drag the ear', solutions: 'Drag a tool onto the line of years', evaluate: S.v && S.v.posting ? 'Hang the four tests on the post' : 'Tap a plan', real: 'Gold rings: boards, fields, fill and drain' })[S.p.setup] + ' · drag to turn',
    lede: 'What does nature do for us, and what do we do for it? Take the <b>bees out of an orchard</b> and do their job by hand. Cut up a San Diego canyon <b>two ways</b> and listen to the birds. Choose from six tools to save <b>fifty-five foxes</b>. Decide what counts, then compare a bridge, a tunnel and a truck for the <b>lions of Los Angeles</b>. Then run a <b>rice farm that is also a wetland</b>.',
    predict: PREDICT, plain: S => PLAIN[S.p.setup], params: preset({}),
    presets: [
      { name: 'A net over half the trees', params: preset({}) }, { name: 'A hundred workers under the net', params: preset({ workers: 100 }) }, { name: 'A spring without bees', params: preset({ net: false, bees: false }) }, { name: 'No owls, no roots', params: preset({ jobs: 'all', owls: false, roots: false }) }, { name: 'Every job done by hand', params: preset({ jobs: 'all', bees: false, owls: false, roots: false, workers: 200, bloomDays: 28, traps: true, bags: true }) },
      { name: 'Draw your own streets', params: preset({ setup: 'threats', blocks: 1 }) }, { name: 'Eight small pieces', params: preset({ setup: 'threats' }) }, { name: 'Eight pieces with strips', params: preset({ setup: 'threats', strips: true }) }, { name: 'Eight pieces, cats let out', params: preset({ setup: 'threats', cats: true }) }, { name: 'Two pieces', params: preset({ setup: 'threats', blocks: 2 }) },
      { name: 'Breed and release, nothing else', params: preset({ setup: 'solutions' }) }, { name: 'Remove the pigs first', params: preset({ setup: 'solutions', pigs: 2000 }) }, { name: 'Move the eagles only', params: preset({ setup: 'solutions', pens: 1999, eagles: 2000 }) }, { name: 'The order people really used', params: preset({ setup: 'solutions', land: 2000, eagles: 2000, pens: 2002, bald: 2002, vaccine: 2004, pigs: 2005 }) },
      { name: 'Hang your tests first', params: preset({ setup: 'evaluate' }) }, { name: 'Build nothing', params: preset({ setup: 'evaluate', choice: 'none' }) }, { name: 'A bridge, one lion every 2 years', params: preset({ setup: 'evaluate', choice: 'bridge' }) }, { name: 'A bridge no lion uses', params: preset({ setup: 'evaluate', choice: 'bridge', every: 0 }) }, { name: 'A truck, one lion every 2 years', params: preset({ setup: 'evaluate', choice: 'truck' }) }, { name: 'A tunnel, one lion every 10 years', params: preset({ setup: 'evaluate', choice: 'tunnel', every: 10 }) },
      { name: 'Shallow water in late winter', params: preset({ setup: 'real' }) }, { name: '20 cm deep at New Year', params: preset({ setup: 'real', help: 'duck', depth: 20, start: 18, end: 28, water: 4000000 }) }, { name: 'As deep as it goes', params: preset({ setup: 'real', depth: 50, fields: 2, start: 18, end: 28 }) }, { name: 'Kept wet until May', params: preset({ setup: 'real', end: 40, water: 4000000 }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'What you look at', when: is('services'), items: [{ key: 'jobs', type: 'select', label: 'Nature’s work', restructure: true, rebuild: true, options: [{ value: 'flowers', label: 'the flowers' }, { value: 'all', label: 'flowers, rodents, bank' }] }] },
      { group: 'Nature’s helpers', when: is('services'), items: [{ key: 'bees', type: 'toggle', label: 'Bees', restructure: true }, { key: 'net', type: 'toggle', label: 'Net over half the trees', restructure: true, when: S => S.p.jobs === 'flowers' }, { key: 'owls', type: 'toggle', label: 'Barn owls', restructure: true, rebuild: true, when: S => S.p.jobs === 'all' }, { key: 'roots', type: 'toggle', label: 'Trees and roots on the creek bank', restructure: true, rebuild: true, when: S => S.p.jobs === 'all' }] },
      { group: 'People instead', when: is('services'), items: [{ key: 'workers', label: 'Workers with brushes', min: 0, max: 200, step: 5, unit: '', fmt: f0, restructure: true }, { key: 'bloomDays', label: 'Flowers stay open', min: 14, max: 28, step: 1, unit: 'days', fmt: f0, restructure: true }, { key: 'traps', type: 'toggle', label: 'Set gopher traps', restructure: true, when: S => S.p.jobs === 'all' && !S.p.owls }, { key: 'bags', type: 'toggle', label: 'Stack sandbags', restructure: true, when: S => S.p.jobs === 'all' && !S.p.roots }] },
=======
    stageHint: S => ({ services: 'Tap a helper to lift it out, pull up for workers', threats: 'Drag to cut Plan B, tap strips and cats', solutions: 'Drag a tool onto the line of years', evaluate: 'Tap a plan, pull the newcomer ring', real: 'Gold rings: boards, fields, fill and drain' })[S.p.setup] + ' · drag to turn',
    lede: 'What does nature do for us, and what do we do for it? Take the <b>bees out of an orchard</b> and do their job by hand. Cut up a San Diego canyon <b>two ways</b> and listen to the birds. Choose from six tools to save <b>fifty-five foxes</b>. Compare a bridge, a tunnel and a truck for the <b>lions of Los Angeles</b>. Then run a <b>rice farm that is also a wetland</b>.',
    predict: PREDICT, plain: S => PLAIN[S.p.setup], params: preset({}),
    presets: [
      { name: 'A spring without bees', params: preset({}) }, { name: 'Twenty workers with brushes', params: preset({ workers: 20 }) }, { name: 'All helpers at work', params: preset({ bees: true }) }, { name: 'No owls, no roots', params: preset({ bees: true, owls: false, roots: false }) }, { name: 'Every job done by hand', params: preset({ owls: false, roots: false, workers: 200, bloomDays: 28, traps: true, bags: true }) },
      { name: 'Eight small pieces', params: preset({ setup: 'threats' }) }, { name: 'Eight pieces with strips', params: preset({ setup: 'threats', strips: true }) }, { name: 'Eight pieces, cats let out', params: preset({ setup: 'threats', cats: true }) }, { name: 'Two pieces', params: preset({ setup: 'threats', blocks: 2 }) },
      { name: 'Breed and release, nothing else', params: preset({ setup: 'solutions' }) }, { name: 'Remove the pigs first', params: preset({ setup: 'solutions', pigs: 2000 }) }, { name: 'Move the eagles only', params: preset({ setup: 'solutions', pens: 1999, eagles: 2000 }) }, { name: 'The order people really used', params: preset({ setup: 'solutions', land: 2000, eagles: 2000, pens: 2002, bald: 2002, vaccine: 2004, pigs: 2005 }) },
      { name: 'Build nothing', params: preset({ setup: 'evaluate' }) }, { name: 'A bridge, one lion every 2 years', params: preset({ setup: 'evaluate', choice: 'bridge' }) }, { name: 'A bridge no lion uses', params: preset({ setup: 'evaluate', choice: 'bridge', every: 0 }) }, { name: 'A truck, one lion every 2 years', params: preset({ setup: 'evaluate', choice: 'truck' }) }, { name: 'A tunnel, one lion every 10 years', params: preset({ setup: 'evaluate', choice: 'tunnel', every: 10 }) },
      { name: 'Shallow water in late winter', params: preset({ setup: 'real' }) }, { name: '20 cm deep at New Year', params: preset({ setup: 'real', depth: 20, start: 18, end: 28, water: 4000000 }) }, { name: 'As deep as it goes', params: preset({ setup: 'real', depth: 50, fields: 2, start: 18, end: 28 }) }, { name: 'Kept wet until May', params: preset({ setup: 'real', end: 40, water: 4000000 }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'Nature’s helpers', when: is('services'), items: [{ key: 'bees', type: 'toggle', label: 'Bees', restructure: true }, { key: 'owls', type: 'toggle', label: 'Barn owls', restructure: true, rebuild: true }, { key: 'roots', type: 'toggle', label: 'Trees and roots on the creek bank', restructure: true, rebuild: true }] },
      { group: 'People instead', when: is('services'), items: [{ key: 'workers', label: 'Workers with brushes', min: 0, max: 200, step: 5, unit: '', fmt: f0, restructure: true }, { key: 'bloomDays', label: 'Flowers stay open', min: 14, max: 28, step: 1, unit: 'days', fmt: f0, restructure: true }, { key: 'traps', type: 'toggle', label: 'Set gopher traps', restructure: true, when: S => !S.p.owls }, { key: 'bags', type: 'toggle', label: 'Stack sandbags', restructure: true, when: S => !S.p.roots }] },
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
      { group: 'Plan B', when: is('threats'), items: [{ key: 'blocks', label: 'Wild land left in', min: 1, max: 10, step: 1, unit: 'pieces', fmt: f0, restructure: true }, { key: 'strips', type: 'toggle', label: 'Strips of bushes between them', restructure: true }] },
      { group: 'Both plans', when: is('threats'), items: [{ key: 'cats', type: 'toggle', label: 'House cats let out', restructure: true }] },
      { group: 'Six tools, and when they start', when: is('solutions'), items: SCI.tools.map(k => toolItem(k, TOOLN[k][0].toUpperCase() + TOOLN[k].slice(1))) },
      { group: 'Your plan', when: is('evaluate'), items: [{ key: 'choice', type: 'select', label: 'Build or bring', restructure: true, rebuild: true, options: [{ value: 'none', label: 'nothing' }, { value: 'bridge', label: 'a bridge' }, { value: 'tunnel', label: 'a tunnel' }, { value: 'truck', label: 'a truck' }] }, { key: 'every', type: 'select', label: 'What if it brings…', restructure: true, when: S => S.p.choice !== 'none', options: [[0, 'no lion ever'], [10, '1 every 10 years'], [5, '1 every 5 years'], [4, '1 every 4 years'], [3, '1 every 3 years'], [2, '1 every 2 years'], [1, '1 a year'], [.2, '5 a year']].map(q => ({ value: q[0], label: q[1] })) }] },
<<<<<<< HEAD
      { group: 'Your tests', when: is('evaluate'), items: [{ key: 'rank', type: 'select', label: 'Counts most', restructure: true, options: [['', 'not hung yet'], ['cost,helps,lasts,soon', 'cost'], ['helps,lasts,cost,soon', 'wildlife'], ['lasts,helps,cost,soon', 'how long'], ['soon,cost,helps,lasts', 'how soon']].map(q => ({ value: q[0], label: q[1] })) }] },
      { group: 'Your aim', when: is('real'), items: [{ key: 'help', type: 'select', label: 'Whom will you help?', restructure: true, options: [{ value: 'shore', label: 'sandpipers' }, { value: 'duck', label: 'ducks' }, { value: 'both', label: 'both' }] }] },
=======
      { group: 'Your tests', when: is('evaluate'), items: [{ key: 'first', type: 'select', label: 'Counts most', options: Object.keys(TEST).map(k => ({ value: k, label: TEST[k] })) }] },
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
      { group: 'The fields', when: is('real'), items: [{ key: 'fields', label: 'Fields to flood', min: 0, max: 20, step: 1, unit: 'of 20', fmt: f0, restructure: true }, { key: 'depth', label: 'Depth of water', min: 0, max: 50, step: 1, unit: 'cm', fmt: f0, restructure: true }] },
      { group: 'The weeks', when: is('real'), items: [{ key: 'start', label: 'Fill in', min: 0, max: 42, step: 1, unit: '', fmt: v => WEEK(v), restructure: true }, { key: 'end', label: 'Drain in', min: 1, max: 43, step: 1, unit: '', fmt: v => WEEK(v), restructure: true }] },
      { group: 'Your limit', when: is('real'), items: [{ key: 'water', label: 'Water you may use', min: 200000, max: 6000000, step: 200000, unit: 'thousand m³', fmt: v => f0(v / 1000), restructure: true }] }
    ],
    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ services: 'A year in the orchard', threats: 'Kinds of birds, year by year', solutions: 'Foxes and the eagles that hunt them', evaluate: 'One run: lions and their variety', real: 'Birds on your fields' })[S.p.setup], draw: plot1 },
      { title: S => ({ services: 'What does the job cost?', threats: 'Who is still there?', solutions: 'Five plans compared, 2012', evaluate: 'Points on your four tests', real: 'Which depth for which bird?' })[S.p.setup], draw: plot2 }
    ],
    readouts, equation, eqNote: S => EQ_NOTE[S.p.setup],
    problems: [
<<<<<<< HEAD
      { source: 'NGSS MS-LS2-5 · CAST pattern: rates', params: preset({ jobs: 'all', owls: false }), q: 'One family of barn owls eats about 3,500 small rodents in a year. A trapper catches 10 a day. How many days must the trapper work to catch as many?', predict: { label: 'Days', unit: 'days', tol: .01 }, measure: () => 3500 / 10, working: '3,500 ÷ 10 = <b>350 days</b>, almost a year of work.' },
=======
      { source: 'NGSS MS-LS2-5 · CAST pattern: rates', params: preset({ owls: false }), q: 'One family of barn owls eats about 3,500 small rodents in a year. A trapper catches 10 a day. How many days must the trapper work to catch as many?', predict: { label: 'Days', unit: 'days', tol: .01 }, measure: () => 3500 / 10, working: '3,500 ÷ 10 = <b>350 days</b>, almost a year of work.' },
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
      { source: 'NGSS MS-LS2-5 · CAST pattern: comparing', params: preset({ setup: 'threats' }), q: 'After 50 years the big piece still has 7 kinds of birds. The eight small pieces together have 5. How many more kinds were lost by cutting the land up?', predict: { label: 'More kinds lost', unit: 'kinds', tol: .01 }, measure: S => { const q = o => thrAfter(o).kinds; return q({ blocks: 1, cats: false }) - q({ blocks: 8, strips: false, cats: false }); }, working: '7 − 5 = <b>2</b> kinds more, though the same area was left wild.' },
      { source: 'NGSS MS-LS2-5 · CAST pattern: change', params: preset({ setup: 'solutions', land: 2000, eagles: 2000, pens: 2002, bald: 2002, vaccine: 2004, pigs: 2005 }), q: 'About 55 grown foxes were left on the island in 2000. In 2011 there were 1,302. How many more?', predict: { label: 'More foxes', unit: 'foxes', tol: .005 }, measure: () => 1302 - 55, working: '1,302 − 55 = <b>1,247</b> more. That is about 24 times as many.' },
      { source: 'NGSS MS-ETS1-2 · CAST pattern: cost over time', params: preset({ setup: 'evaluate', choice: 'bridge' }), q: 'A wildlife bridge costs $114 million and may last 75 years. About how many million dollars is that for each year?', predict: { label: 'A year', unit: 'million $', tol: .03 }, measure: () => EVL.options.bridge.cost / EVL.options.bridge.lasts, working: '114 ÷ 75 = about <b>1.5 million</b> dollars a year.' },
      { source: 'NGSS MS-ETS1-2 · CAST pattern: volume', params: preset({ setup: 'real' }), q: 'A small field of 10,000 m² is flooded 4 cm deep (0.04 m). How many cubic metres of water is that?', predict: { label: 'Water', unit: 'm³', tol: .01 }, measure: () => ricFill(4, 1), working: '10,000 × 0.04 = <b>400 m³</b>. A pump that gives 400 m³ a day needs one day for each such field.' }
    ],
    walkthrough: [
<<<<<<< HEAD
      { title: 'Take away one helper', ask: 'A net keeps the bees out of half of the trees. Sun, rain and soil are the same on both sides. Why cover only half?', reveal: '<b>So you can compare.</b> Any difference must come from the missing bees. Make your prediction above and run the year. Then pull the ring up to 100 workers, and look at the bill.', params: preset({}) },
      { title: 'Do the bee’s job', ask: 'One branch for you, one for the bee. In one minute, who will brush more flowers?', reveal: '<b>The bee.</b> A bee visits about five flowers a minute, a hand with a brush about three. And three acres of almonds open more than nine million flowers.', params: preset({}) },
      { title: 'Other helpers', ask: 'Now the owls and the roots on the creek bank are taken away. The bees stay. Will the almond crop shrink?', reveal: '<b>Not this year.</b> But count the gophers, and look at the bank after the winter. Each helper does a different job.', params: preset({ jobs: 'all', owls: false, roots: false }) },
=======
      { title: 'Take away one helper', ask: 'The bees are gone this spring. The owls and the roots on the creek bank stay as they were. Why take away only one helper at a time?', reveal: '<b>So you know what did it.</b> Any change in the crop must come from the missing bees. Make your prediction above and run the year. Then pull the ring up to 20 workers with brushes, and look at the bill.', params: preset({}) },
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
      { title: 'The day after building', ask: 'Eight small pieces of canyon are left. In the first year every kind of bird is still there. Does that mean no harm was done?', reveal: '<b>No. The loss comes slowly.</b> Watch kinds vanish from the small pieces, the cactus wren first. Now tap “strips” and run it again.', params: preset({ setup: 'threats' }) },
      { title: 'What goes first?', ask: 'Wild pigs dig up the island, so you remove them first. The golden eagles stay. Will that help the foxes?', reveal: '<b>No, it makes things worse.</b> The eagles ate piglets too. Without pigs each eagle takes about three times as many foxes. Drag “move golden eagles” onto the line of years.', params: preset({ setup: 'solutions', pigs: 2000 }) },
      { title: 'How few are enough?', ask: 'One new lion comes every two years. Is that enough to keep about 15 lions going for 50 years?', reveal: '<b>In nearly every run, yes.</b> It is not the number but the fresh variety that counts. Now find out how rare newcomers can be before it fails.', params: preset({ setup: 'evaluate', choice: 'truck' }) },
      { title: 'The same water, two ways', ask: 'You have water for one field 40 cm deep, or for eight fields 5 cm deep. Here it is spread over eight. Will sandpipers come?', reveal: '<b>Yes, by the thousand.</b> In 40 cm of water there would be none: their legs are too short. Now pull the boards up to 20 cm and see who comes instead.', params: preset({ setup: 'real' }) }
    ],
    quiz: [
      { q: 'What is an “ecosystem service”?', options: ['A repair company for parks', 'Work done by living things and their surroundings that people need', 'Any animal that looks nice', 'Feeding wild animals'], answer: 1, why: 'Pollen carried by bees, rodents eaten by owls, banks held by roots: all work that we would have to pay for.' },
      { q: 'Two plans leave the same area of wild land. One leaves it in a single piece, the other in ten. Which keeps more kinds of birds?', options: ['The ten pieces', 'The single piece', 'There is no difference', 'It depends only on the weather'], answer: 1, why: 'In a small piece there are few of each kind. Once lost, they rarely come back across the streets.' },
      { q: 'Foxes are bred in pens and set free, but golden eagles still hunt there. What happens?', options: ['The foxes recover quickly', 'Most of them are eaten: the cause is still there', 'The eagles leave', 'The foxes learn to fly'], answer: 1, why: 'A rescue must deal with the cause.' },
      { q: 'Why did each eagle eat more foxes once the pigs were gone?', options: ['It was hungrier: its other food was gone', 'It liked foxes better', 'There were more foxes', 'It had lost its nest'], answer: 0, why: 'One change in a web moves the rest of it.' },
      { q: 'A bridge scores best on “how long it lasts”, a truck on “how soon it works”. Which one is right?', options: ['Always the bridge', 'Always the truck', 'It depends on which test counts most, and that should be decided first', 'Neither can be compared'], answer: 2, why: 'Fair comparing means choosing the tests before looking at the scores.' },
      { q: 'Which plan lets a rice farm be a wetland too?', options: ['Deep water all year', 'Shallow water after the harvest, drained before planting', 'No water at all', 'Flooding while the rice is being cut'], answer: 1, why: 'The depth must suit the birds, and the weeks must suit the birds and the farmer.' }
    ],
    notes: '<b>Where this comes from.</b><ul><li><b>Almonds:</b> US Department of Agriculture; growers rent about two hives an acre. In one California trial 57 % of the flowers that bees could reach became nuts, and 1.3 % of those they could not. <b>Barn owls:</b> about 3,500 rodents a year for one family (Napa vineyards).</li><li><b>Canyons:</b> Soulé and others counted birds in 37 San Diego canyons (1988). The kinds vanish in nearly the same order everywhere.</li><li><b>Foxes:</b> counts by the National Park Service and The Nature Conservancy. The island fox left the list of endangered animals in 2016. When the pigs had gone, foxes rose from 17 to 51 % of one eagle pair’s food (Collins, 2009).</li><li><b>Lions:</b> Benson and others (2016). The Wallis Annenberg Wildlife Crossing opened on 2 December 2026.</li><li><b>Rice:</b> over 90 % of the Central Valley’s wetlands are gone; about 300,000 acres of rice fields are flooded each winter.</li></ul>' +
<<<<<<< HEAD
      '<b>What the lab assumes.</b> Trees have really been caged against bees (University of California, Davis), but of a kind that needs them less. The crop without bees, how many gophers live here and how fast the bank wears are estimates. How many kinds live in how many pieces is our model of those counts; the help from strips, and the harm from cats, go one step beyond what was measured. The points on the four tests are our own scale. Pigs were removed by shooting. “Release only” and “pigs first” were never tried. Our lions follow simple rules tuned to a published study; nobody has yet trucked lions there, and the price of a tunnel is a guess. A culvert and a road underpass already cross the freeway, and few lions use them. Duck numbers and the shape of the season are estimates.' +
=======
      '<b>What the lab assumes.</b> The crop without bees, how many gophers live here and how fast the bank wears are estimates. The help from strips, and the harm from cats, go one step beyond what was measured. Pigs were removed by shooting. “Release only” and “pigs first” were never tried. Our lions follow simple rules tuned to a published study; nobody has yet trucked lions there, and the price of a tunnel is a guess. A culvert and a road underpass already cross the freeway, and few lions use them. Duck numbers and the shape of the season are estimates.' +
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
      '<b>Five great threats,</b> and where this unit met them: wild land lost (the canyons), newcomers that do harm (the snake of Guam), pollution (the poison DDT that killed off the island’s bald eagles), taking too many, and a warming climate.' +
      '<div class="pyq"><em>Misconceptions to catch</em> “If it is free, it is worth nothing.” “If half the land is left, half the birds are safe.” “Breed more and release them: solved.” “The dearest plan is the best.” “Land is either farm or nature.”</div>'
  });
  L.models = L.models || {};
<<<<<<< HEAD
  L.models['g7d-biodiversity'] = { SVC, svcNeed, svcNew, svcStep, svcRead, svcAfter, svcAnswer, THR, thrNew, thrStep, thrRead, thrAfter, thrAnswer, thrLeft, SOL, solNew, solStep, solRead, solAfter, solAnswer, EVL, evlNew, evlStep, evlRead, evlMany, evlAnswer, evlScore, RIC, ricFit, ricFill, ricPlan, ricBirds, ricNew, ricStep, ricRead, ricAfter, ricAnswer, SETUPS, PREDICT, preset };
=======
  L.models['g7d-biodiversity'] = { SVC, svcNeed, svcNew, svcStep, svcRead, svcAfter, svcAnswer, THR, thrNew, thrStep, thrRead, thrAfter, thrAnswer, SOL, solNew, solStep, solRead, solAfter, solAnswer, EVL, evlNew, evlStep, evlRead, evlMany, evlAnswer, evlScore, RIC, ricFit, ricFill, ricPlan, ricBirds, ricNew, ricStep, ricRead, ricAfter, ricAnswer, SETUPS, PREDICT, preset };
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
})(window.InsightLab);
