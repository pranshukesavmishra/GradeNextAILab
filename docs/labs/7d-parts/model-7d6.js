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
