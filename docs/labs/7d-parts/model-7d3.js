/* 7D-3 Decomposers and Nutrient Cycles: the model. Plain functions, no drawing.
   xNew(p) -> state, xStep(state, p, dt) changes it and gives it back; p may change while it runs.
   "estimate" = no source found. Living stuff is written as CH2O everywhere (a simplification):
   CH2O + O2 <-> CO2 + H2O, 30.026 + 31.998 = 44.009 + 18.015 grams a mole, so atoms and grams both close. */
const NUT = { ch2o: 30.026, o2: 31.998, co2: 44.009, h2o: 18.015 };
function nutClamp(x, a, b) { return x < a ? a : x > b ? b : x; }
/* n whole grains shared out so that they always add up to n */
function nutGrains(parts, n) {
  const v = parts.map(x => Math.max(0, x)), tot = v.reduce((a, b) => a + b, 0); if (!(tot > 0)) return v.map(() => 0);
  const ex = v.map(x => x / tot * n), out = ex.map(x => Math.floor(x + 1e-9)); let left = n - out.reduce((a, b) => a + b, 0);
  const ord = ex.map((x, i) => [x - out[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0; left > 0; k++, left--) out[ord[k % ord.length][1]]++;
  return out;
}
/* a repeatable "chance" from 0 to 1 */
function nutHash(a, b) { let h = Math.imul(a + 0x9E37 | 0, 374761393) ^ Math.imul(b + 1 | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }

/* ═════════════ D3.1 cycling ═════════════ unit: years; inside: moles of carbon, grams of water. Steps of one day.
   p = { cork:bool, living:bool (false = baked soil), light:0..1, water:0..500 mL, seed:whole number for the marked atom }
   Latimer's bottle: ten gallons, planted 1960, last watered 1972 (Snopes; Long Now). Everything else: estimates. */
const CYC = {
  years: 10, day: 1 / 365, litres: 45.5, /* ten British gallons */
  air: 45.5 / 24, room: { co2: 0.0004, o2: 0.209 }, /* moles of air at 20 C; shares */
  base: 4658.7, /* glass and the part of the soil that never changes, g: makes 5,000 g with 300 mL of water */
  plant0: 10, dry: 0.08, /* fresh grams; 8 % of a soft plant is dry stuff, 92 % is water: estimate */
  soft: 0.62, softRot: 0.5, /* moles of carbon in the compost that can rot, and the share that does in a year */
  leafRot: 3, die: 0.4, burn: 0.8, grow: 6, crowd: 0.25, /* a year; crowd: moles at which leaves begin to shade each other */
  food: 0.02, food0: 0.0032, /* nitrogen for each carbon in the plant; free in the soil at the start (enough for 60 g of plant), moles */
  dryOut: 1, wilt: 5, co2Min: 0.00005, /* g of water a day through an open neck; mL no root can reach; share of CO2 no leaf can take */
};
CYC.tissue = NUT.ch2o * (1 - CYC.dry) / CYC.dry; /* g of water held for each mole of carbon in the plant */
function cycNew(p) {
  const P = CYC.plant0 * CYC.dry / NUT.ch2o;
  const s = { t: 0, tick: 0, plant: P, dead: 0, soil: CYC.soft, co2: CYC.air * CYC.room.co2, o2: CYC.air * CYC.room.o2, water: Math.max(0, p.water == null ? 300 : +p.water),
    foodSoil: CYC.food0, foodDead: 0, foodCompost: CYC.soft * CYC.food, /* nitrogen, moles */
    inC: 0, inO: 0, outW: 0, passed: 0, /* moles of CO2 and O2 that came in from the room, g of water that left; carbon that went through the plant */
    atom: { place: 'air', since: 0, hops: 0 } };
  s.mass0 = cycMass(s); return s;
}
/* what the balance reads, g */
function cycMass(s) { return CYC.base + (s.plant + s.dead + s.soil) * NUT.ch2o + s.plant * CYC.tissue + s.co2 * NUT.co2 + s.o2 * NUT.o2 + s.water; }
/* "Leaves build themselves from carbon dioxide and water, as fast as light allows and only as long as there is some of each;
   living soil turns dead leaves back into carbon dioxide, water and plant food; baked soil turns back nothing." One day. */
function cycTick(s, p) {
  const C = CYC, h = C.day, living = p.living !== false, open = p.cork === false, light = nutClamp(p.light == null ? 1 : +p.light, 0, 1);
  if (open) { const c = C.air * C.room.co2, o = C.air * C.room.o2; s.inC += c - s.co2; s.inO += o - s.o2; s.co2 = c; s.o2 = o; const w = Math.min(s.water, C.dryOut); s.water -= w; s.outW += w; }
  const air = open ? 1 : Math.min(1, s.o2 / (0.25 * C.air * C.room.o2)); /* rotting and breathing slow down when oxygen is scarce */
  const rotD = living ? s.dead * C.leafRot * h * air : 0, rotS = living ? s.soil * C.softRot * h * air : 0, burn = s.plant * C.burn * h * air;
  const back = rotD + rotS + burn, got = s.co2 + back, foodBack = (rotD + rotS + burn) * C.food;
  /* the open neck lets the room's carbon dioxide stream in */
  const canC = open ? 1 : Math.max(0, got - C.air * C.co2Min), canW = Math.max(0, s.water - C.wilt) / (C.tissue + NUT.h2o), canF = (s.foodSoil + foodBack) / C.food;
  const want = C.grow * light * s.plant / (1 + s.plant / C.crowd) * h, made = Math.min(want, canC, canW, canF);
  const died = s.plant * C.die * h * (s.water < C.wilt ? 4 : 1);
  cycAtom(s, p, { made: made / Math.max(got, made, 1e-12), burn: s.plant ? burn / s.plant : 0, died: s.plant ? died / s.plant : 0, rot: s.dead > 1e-12 ? rotD / s.dead : 0, open });
  if (open && made > got) { s.inC += made - got; s.co2 += made - got; }
  s.plant += made - burn - died; s.dead += died - rotD; s.soil -= rotS;
  s.co2 += back - made; s.o2 += made - back; s.passed += made;
  s.water += back * NUT.h2o - made * NUT.h2o + (burn + died - made) * C.tissue;
  s.foodSoil += foodBack - made * C.food; s.foodDead += (died - rotD) * C.food; s.foodCompost -= rotS * C.food;
  s.tick++;
}
/* The marked carbon atom: each day it moves on with the same chance as all the others in its place.
   places: air, plant, dead, fungus (a few weeks), room (it got out of an open bottle) */
function cycAtom(s, p, f) {
  const a = s.atom, r = nutHash((p.seed | 0) + 11, s.tick); let to = a.place;
  if (a.place === 'air') to = r < f.made ? 'plant' : f.open && r > 0.5 ? 'room' : 'air';
  else if (a.place === 'plant') to = r < f.burn ? 'air' : r < f.burn + f.died ? 'dead' : 'plant';
  else if (a.place === 'dead') to = r < f.rot ? 'fungus' : 'dead';
  else if (a.place === 'fungus') to = r < 1 / 20 ? 'air' : 'fungus';
  if (to !== a.place) { a.place = to; a.since = s.t; a.hops++; }
}
function cycStep(s, p, dt) {
  if (!(dt > 0)) return s; s.t = Math.min(CYC.years, s.t + dt);
  const end = Math.floor(s.t / CYC.day + 1e-6); while (s.tick < end) cycTick(s, p);
  return s;
}
/* fresh grams, whole atoms: 200 marked carbon atoms split over air, plant, dead leaves, compost (always 200) */
function cycRead(s) {
  const g = nutGrains([s.co2, s.plant, s.dead, s.soil], 200);
  return { t: s.t, plant: s.plant * (NUT.ch2o + CYC.tissue), dead: s.dead * NUT.ch2o, soil: s.soil * NUT.ch2o, water: s.water, balance: cycMass(s), change: cycMass(s) - s.mass0,
    co2: 100 * s.co2 / (CYC.air * 0.791 + s.co2 + s.o2), o2: 100 * s.o2 / (CYC.air * 0.791 + s.co2 + s.o2), atoms: { air: g[0], plant: g[1], dead: g[2], compost: g[3] }, atom: s.atom.place, hops: s.atom.hops,
    /* how many times over the bottle's own carbon has been built into leaves */ turns: s.passed / (CYC.soft + CYC.plant0 * CYC.dry / NUT.ch2o) };
}
/* all must be 0: carbon, oxygen, hydrogen (moles of atoms), nitrogen, grams */
function cycBooks(s, p) {
  const z = cycNew(p), w = x => (x.water + x.plant * CYC.tissue) / NUT.h2o;
  const C = x => x.co2 + x.plant + x.dead + x.soil, O = x => 2 * x.co2 + 2 * x.o2 + x.plant + x.dead + x.soil + w(x), H = x => 2 * (x.plant + x.dead + x.soil) + 2 * w(x), N = x => x.foodSoil + x.foodDead + x.foodCompost + x.plant * CYC.food;
  return { C: C(s) - C(z) - s.inC, O: O(s) - O(z) - 2 * s.inC - 2 * s.inO + s.outW / NUT.h2o, H: H(s) - H(z) + 2 * s.outW / NUT.h2o, N: N(s) - N(z), g: cycMass(s) - s.mass0 - s.inC * NUT.co2 - s.inO * NUT.o2 + s.outW };
}
const CYC_CACHE = {};
function cycAfter(p, years) {
  const y = years == null ? CYC.years : years, k = [p.cork !== false, p.living !== false, p.light == null ? 1 : p.light, p.water == null ? 300 : p.water, y].join('|');
  if (!CYC_CACHE[k]) CYC_CACHE[k] = cycRead(cycStep(cycNew(p), p, y)); return CYC_CACHE[k];
}
/* 'more' | 'same' | 'less': what the balance reads after p.years or 10 (a change under 1 g is the same) */
function cycAnswer(p, years) { if (p.cork !== false) return 'same'; const d = cycAfter(p, years).change; return d > 1 ? 'more' : d < -1 ? 'less' : 'same'; }

/* ═════════════ D3.2 decomposers ═════════════ unit: months; grams of dry leaf. Run one state for each bag.
   p = { holes:'none'|'fine'|'coarse', baked:bool, damp:0..1, warm:-5..30 C } */
const DEC = {
  months: 24, leaf0: 10, leaves: 10, /* 10 g = ten maple leaves of 1 g: estimate */
  soft: 0.57, tough: 0.005, /* share that rots easily; the rest hardly goes: red alder in W. Washington lost 52-57 % in a year and almost nothing in the two after (Red alder leaf decomposition..., agris 65df51086eef00c2cea27503) */
  fine: 1.372, coarse: 2.985, /* a year for the soft part at 10 C and damp 70 %. coarse: set to alder's 45 % left; fine: that loss / 1.27 (Garcia-Palacios et al. 2013) */
  gas: 0.75, /* of what goes: beech leaves in a year, 31 % of the carbon to the air, 8 % into the soil (Kammer & Hagedorn 2011, Biogeosciences 8:2195) */
  q10: 2.17, warmRef: 10, dampRef: 0.7, /* 2.17 times faster for 10 C warmer (leaf litter, Hawaii, PMC4260126) */
};
/* "Warmer is faster, up to a point; frozen is stopped." 1 at 10 C */
function decWarmth(T) { return T <= 0 ? 0 : Math.min(1, T / 3) * Math.pow(DEC.q10, (T - DEC.warmRef) / 10); }
/* "Bone dry: nothing. Damp: best. Soaked: slow, because little air gets in." Shape: estimate */
function decDamp(d) { d = nutClamp(d, 0, 1); const b = DEC.dampRef; return d <= b ? 1 - (1 - d / b) * (1 - d / b) : 1 - 0.7 * Math.pow((d - b) / (1 - b), 2); }
/* who is at work in this bag. Leaves carry fungi and bacteria with them, so only a bag that is baked AND shut has none. */
function decWho(p) { return { tiny: !(p.baked && p.holes === 'none'), animals: p.holes === 'coarse' }; }
function decRates(p) {
  const w = decWho(p), f = w.tiny ? decWarmth(p.warm == null ? 10 : +p.warm) * decDamp(p.damp == null ? 0.7 : +p.damp) / 12 : 0; /* a month */
  return { soft: f * (w.animals ? DEC.coarse : DEC.fine), tough: f * DEC.tough };
}
function decNew(p) { return { t: 0, soft: DEC.leaf0 * DEC.soft, tough: DEC.leaf0 * (1 - DEC.soft), gas: 0, crumbs: 0 }; }
/* "Every month the decomposers take the same share of what is left: three quarters of it goes into the air, one quarter stays as crumbs or washes out." Exact for any dt */
function decStep(s, p, dt) {
  dt = Math.min(dt, DEC.months - s.t); if (!(dt > 0)) return s;
  const r = decRates(p), a = -s.soft * Math.expm1(-r.soft * dt), b = -s.tough * Math.expm1(-r.tough * dt);
  s.soft -= a; s.tough -= b; s.gas += DEC.gas * (a + b); s.crumbs += (1 - DEC.gas) * (a + b); s.t += dt; return s;
}
/* grams, and 100 whole pieces of leaf (10 to a leaf) that always add up to 100 */
function decRead(s, p) {
  const left = s.soft + s.tough, g = nutGrains([left, s.gas, s.crumbs], 100), r = decRates(p), day = (s.soft * r.soft + s.tough * r.tough) * DEC.gas * 12 / 365, k = 1 / NUT.ch2o;
  return { t: s.t, left, lost: DEC.leaf0 - left, gas: s.gas, crumbs: s.crumbs, pieces: { left: g[0], air: g[1], crumbs: g[2] },
    co2: s.gas * k * NUT.co2, oxygenUsed: s.gas * k * NUT.o2, waterMade: s.gas * k * NUT.h2o, hood: day * k * NUT.co2 * 1000 /* mg of carbon dioxide a day under the hood */ };
}
/* must be 0: grams of leaf; grams with the gases (leaf + oxygen used = left + crumbs + CO2 + water) */
function decBooks(s, p) { const r = decRead(s, p); return { leaf: DEC.leaf0 - r.left - r.gas - r.crumbs, gases: DEC.leaf0 + r.oxygenUsed - r.left - r.crumbs - r.co2 - r.waterMade }; }
function decLostAt(p, months) { const r = decRates(p), a = DEC.soft; return DEC.leaf0 * (a * -Math.expm1(-r.soft * months) - (1 - a) * Math.expm1(-r.tough * months)); }
/* after 12 months: 'none' | 'under1' (under 1 g) | 'two' (1-3 g) | 'four' (3-5 g) | 'more' (over 5 g). It is never 'all'. */
function decAnswer(p, months) { const g = decLostAt(p, months == null ? 12 : months); return g < 0.05 ? 'none' : g < 1 ? 'under1' : g < 3 ? 'two' : g < 5 ? 'four' : 'more'; }

/* ═════════════ D3.3 carbon ═════════════ unit: years; metres; kilograms of carbon under one square metre
   p = { water:-1..0.3 m against the field (the pumps follow the field down), tules:bool, years } */
const CAR = {
  years: 150, peat: 10, /* m of peat at the start: estimate */
  sink0: 0.14, slow: 1.9, /* first year's sinking, m; the bed left behind gets poorer in peat, so it slows. Fitted to Bacon Island:
     7.2 cm a year 1926-58, 2.9 cm a year 1958-2006 (Deverel & Leighton 2010, SF Estuary & Watershed Sci 8(2)) */
  rotted: 0.48, /* share of Bacon Island's sinking that was rotting; the rest was pressing, burning and wind (same paper). carbonOut below also counts what burned or blew away */
  carbonOld: 65, /* kg of carbon lost for each metre sunk: 24 g per cm2 for 1926-2006 (same paper) */
  build: 0.04, /* m a year in replanted flooded marsh, Twitchell Island 1997-2006 (Miller et al. 2008, SFEWS 6(3)) */
  keepUp: 0.0041, /* m a year once the ground is level with the river: old Delta peat, 0.41 cm a year (quoted in Miller et al. 2008) */
  carbonNew: 25, /* kg of carbon in a metre of new marsh ground: about 1 kg a square metre a year (USGS, same marsh) / 0.04 m */
};
function carNew(p) { return { t: 0, sunk: 0, fresh: 0, toAir: 0, fromAir: 0 }; }
/* height of the field against the river at the start of farming, m (minus = below) */
function carGround(s) { return s.fresh - s.sunk; }
/* "Drained: the deeper the air gets in, the faster the ground rots away. Flooded with tules: dead plants pile up.
   Flooded and bare: nothing goes, nothing comes." New soft ground goes first. Exact for any dt */
function carStep(s, p, dt) {
  dt = Math.min(dt, CAR.years - s.t); if (!(dt > 0)) return s; s.t += dt;
  const w = nutClamp(p.water == null ? -1 : +p.water, -1, 0.3), C = CAR;
  if (w < 0) {
    const v = C.sink0 * -w, a = Math.min(s.fresh, v * dt); s.fresh -= a; s.toAir += a * C.carbonNew; dt -= a / v; if (s.fresh < 1e-12) s.fresh = 0;
    if (dt > 1e-12) { const e = Math.exp(s.sunk / C.slow), n = Math.min(C.peat, C.slow * Math.log(e + v * dt / C.slow)); s.toAir += (n - s.sunk) * C.carbonOld; s.sunk = n; }
  } else if (p.tules) {
    const a = Math.min(Math.max(0, s.sunk - s.fresh), C.build * dt), b = Math.max(0, dt - a / C.build) * C.keepUp;
    s.fresh += a + b; s.fromAir += (a + b) * C.carbonNew;
  }
  return s;
}
/* now: cm a year up (+) or down (-); lbAcreDay: pounds of carbon leaving an acre in a day */
function carRead(s, p) {
  const g = carGround(s), w = nutClamp(p.water == null ? -1 : +p.water, -1, 0.3), v = w < 0 ? CAR.sink0 * -w : 0, down = s.fresh > 0 ? v : v * Math.exp(-s.sunk / CAR.slow);
  const up = w >= 0 && p.tules ? (g < -1e-9 ? CAR.build : CAR.keepUp) : 0, kg = down * (s.fresh > 0 ? CAR.carbonNew : CAR.carbonOld);
  return { t: s.t, ground: g, feet: g / 0.3048, rate: 100 * (up - down), peatLeft: CAR.peat + g, rotted: s.sunk * CAR.rotted, otherCauses: s.sunk * (1 - CAR.rotted), fresh: s.fresh,
    carbonOut: s.toAir, carbonIn: s.fromAir, co2Out: s.toAir * 44.009 / 12.011, lbAcreDay: kg * 4046.86 / 0.453592 / 365 };
}
/* must be 0: kg of carbon */
function carBooks(s) { return s.fromAir - s.toAir - (s.fresh * CAR.carbonNew - s.sunk * CAR.carbonOld); }
function carChange(p, years) { return carGround(carStep(carNew(p), p, years == null ? 100 : years)); }
/* 'higher' | 'same' | 'hand' (about 10 cm lower) | 'metre' (0.3-2 m lower) | 'house' (over 2 m lower) */
function carAnswer(p, years) { const d = carChange(p, years); return d > 0.03 ? 'higher' : d > -0.03 ? 'same' : d > -0.3 ? 'hand' : d > -2 ? 'metre' : 'house'; }

/* ═════════════ D3.4 nitrogen ═════════════ unit: years; inside: 20 steps a year
   p = { salmon:0..1, bears:bool, tree:'spruce'|'alder', dist:0..100 m, years } The bank had salmon and bears before year 0. */
const NIT = {
  years: 100, tick: 1 / 20, ringsBefore: 30, start: 200, /* mm across at year 0: estimate */
  slowArea: Math.PI * 250 * 250 / 307, fastArea: Math.PI * 250 * 250 / 86, /* mm2 of new wood a year: 50 cm thick in 307 years without salmon, 86 with (Helfield & Naiman 2001, Ecology 82:2403) */
  alderArea: 2300, /* estimate */
  share: 0.24, alderShare: 0.01, /* of the nitrogen in the needles, from the sea (same paper; spruce 16-32 %) */
  byBears: 0.835, /* of the salmon nitrogen on land, brought by bears (Hilderbrand et al. 1999, Oecologia 121:546: 83-84 %) */
  bearReach: 60, waterReach: 5, stranded: 0.30, /* m, m, and the extra left at the water's edge when no bear takes the fish: estimates */
  fade: 10, roots: 0.6, /* years that salmon nitrogen stays in the soil; share of it the roots catch, the rest washes away: estimates */
  carried: 0.49, killed: 0.5, eaten: 0.5, /* of the salmon bears kill, carried into the forest (Quinn et al. 2009, SE Alaska); killed, eaten: estimates */
};
/* "Bears carry fish far into the trees; without bears only floods leave some, right at the water's edge." 1 = the average tree within 25 m */
function nitArrive(p) {
  const d = nutClamp(+p.dist || 0, 0, 100), b = p.bears === false ? 0 : NIT.byBears * Math.exp(-d / NIT.bearReach);
  const w = (1 - NIT.byBears + (p.bears === false ? NIT.stranded : 0)) * Math.exp(-d / NIT.waterReach);
  return nutClamp(p.salmon == null ? 1 : +p.salmon, 0, 1) * (b + w) / NIT_MEAN;
}
const NIT_MEAN = NIT.byBears * Math.exp(-12.5 / NIT.bearReach) + (1 - NIT.byBears) * Math.exp(-12.5 / NIT.waterReach);
/* "The more salmon nitrogen in the soil, the thicker the ring, until the tree has all it can use. Alder makes do with its own." mm2 a year */
function nitGrowth(x, tree) { if (tree === 'alder') return NIT.alderArea; const c = x * x * x; return NIT.slowArea + (NIT.fastArea - NIT.slowArea) * 1.2 * c / (c + 0.2); }
/* share of the needles' nitrogen that came from the sea */
function nitSeaShare(x, tree) { const k = NIT.share / (1 - NIT.share) * x; return tree === 'alder' ? nutClamp(NIT.alderShare * x, 0, 1) : k / (1 + k); }
/* soil: salmon nitrogen in the soil, in years of average delivery; the books: came = soil + roots + washed */
function nitNew(p) {
  const x = nitArrive({ salmon: 1, bears: true, dist: p.dist }), s = { t: 0, tick: 0, soil: x * NIT.fade, soil0: x * NIT.fade, came: 0, roots: 0, washed: 0, area: Math.PI * NIT.start * NIT.start / 4, rings: [], ringsBefore: NIT.ringsBefore };
  const g = nitGrowth(x, p.tree); let a = s.area - g * NIT.ringsBefore; if (a < 100) { a = 100; s.area = a + g * NIT.ringsBefore; }
  for (let i = 0; i < NIT.ringsBefore; i++) s.rings.push(Math.sqrt((a + g * (i + 1)) / Math.PI) - Math.sqrt((a + g * i) / Math.PI));
  s.pith = Math.sqrt(a / Math.PI); /* mm: wood older than the first ring shown */ s.area0 = s.area; s.last = s.area; return s;
}
function nitStep(s, p, dt) {
  if (!(dt > 0)) return s; s.t = Math.min(NIT.years, s.t + dt); const N = NIT, h = N.tick, end = Math.floor(s.t / h + 1e-6), q = Math.exp(-h / N.fade);
  while (s.tick < end) {
    const i = nitArrive(p), was = s.soil; s.soil = i * N.fade + (was - i * N.fade) * q; s.came += i * h;
    const out = was + i * h - s.soil; s.roots += out * N.roots; s.washed += out * (1 - N.roots);
    s.area += nitGrowth((was + s.soil) / 2 / N.fade, p.tree) * h; s.tick++;
    if (s.tick % Math.round(1 / h) === 0) { s.rings.push(Math.sqrt(s.area / Math.PI) - Math.sqrt(s.last / Math.PI)); s.last = s.area; }
  }
  return s;
}
/* 100 whole nitrogen atoms from the needles: from the sea, from the soil, split from the air by the bacteria on alder's roots */
function nitAtoms(x, tree, n) { n = n || 100; const sea = Math.round(n * nitSeaShare(x, tree)), air = tree === 'alder' ? Math.round((n - sea) * 0.9) : 0; return { sea, air, soil: n - sea - air }; }
/* rings: mm, oldest first; the first s.ringsBefore grew before year 0 */
function nitRead(s, p) {
  const x = s.soil / NIT.fade; return { t: s.t, across: 2 * Math.sqrt(s.area / Math.PI), growth: nitGrowth(x, p.tree), growthBefore: nitGrowth(s.soil0 / NIT.fade, p.tree), noSalmon: p.tree === 'alder' ? NIT.alderArea : NIT.slowArea,
    seaShare: nitSeaShare(x, p.tree), atoms: nitAtoms(x, p.tree), rings: s.rings, ringsBefore: s.ringsBefore, pith: s.pith, yearsTo50cm: Math.PI * 250 * 250 / nitGrowth(x, p.tree) };
}
function nitBooks(s) { return s.soil0 + s.came - s.soil - s.roots - s.washed; }
/* 100 fish that came up the stream: whole fish; what the bears eat of the carried ones comes out again among the trees */
function nitFish(p) {
  const n = Math.round(100 * nutClamp(p.salmon == null ? 1 : +p.salmon, 0, 1)), killed = p.bears === false ? 0 : Math.round(n * NIT.killed), carried = Math.round(killed * NIT.carried);
  return { came: n, killed, carried, inStream: n - carried, halfLeft: carried * (1 - NIT.eaten) };
}
/* 100 particles of plain air: 78 tight pairs of nitrogen, 21 of oxygen, 1 of the rest; none of the 78 can feed a leaf */
function nitAir() { return { nitrogen: 78, oxygen: 21, other: 1 }; }
/* 'faster' | 'same' | 'slower' ('die' never happens): this tree's growth over the years, against before */
const NIT_CACHE = {};
function nitAnswer(p, years) {
  const y = years == null ? 50 : years, k = [p.salmon, p.bears, p.tree, p.dist, y].join('|');
  if (!NIT_CACHE[k]) { const s = nitStep(nitNew(p), p, y), r = (s.area - s.area0) / y / nitGrowth(s.soil0 / NIT.fade, p.tree); NIT_CACHE[k] = r > 1.05 ? 'faster' : r < 0.95 ? 'slower' : 'same'; }
  return NIT_CACHE[k];
}

/* ═════════════ D3.5 together ═════════════ unit: months; inside: kilomoles, gigajoules, steps of 1/600 year. Biosphere 2, shut 26 September 1991
   p = { compost:0..1, plants:0..1, cloud:0..0.8, painted:bool, cooling:bool } */
const TOG = {
  months: 24, tick: 1 / 50, /* month */
  air: 6400, /* kmol: 180,000 m3 (Nelson et al. 1996) at 1,200 m height and 25 C */
  o2: 0.209, co2: 0.00035,
  compost: 2050, compostRot: 0.38, /* kmol of soft compost, share that rots in a year: estimates, set so that oxygen reaches 14 % in 16 months */
  grow: 1200, growHalf: 500, /* kmol a year at full light and endless CO2; ppm at which growth is half of that: estimates */
  plant: 900, die: 0.62, leaf: 350, leafRot: 1.5, /* kmol in plants and in dead leaves at the start; shares a year: estimates */
  people: 66, /* kmol a year for eight people, 1 kg of CO2 each a day: estimate */
  season: 0.3, /* winter light down 30 %, summer up 30 %: estimate */
  soak: 34, room: 3000, /* bare concrete takes up its CO2 34 times over in a year; kmol it can hold: estimates */
  stopO2: 14, /* %: oxygen was pumped in at about 14 % (January 1993) */ badCO2: 10000, /* ppm: no health problem below this (Nelson et al. 1996) */
  sunPeak: 27.1, coolPeak: 35.5, /* GJ an hour through the glass, and what the coolers can carry off (biosphere2.org, Energy and Water) */
  sunMean: 0.22, /* year's average light against the peak: estimate */
  start: 27, hot: 45, heat: 0.477, leakHeat: 0.15, /* C, C, GJ to warm it all by 1 C, GJ an hour out through the glass for each C: estimates that give the 20 minutes the Biosphere 2 site quotes */
  chem: 0.468, /* GJ in a kmol of CH2O */
};
function togLight(t, p) { return (1 - TOG.season * Math.sin(2 * Math.PI * t / 12)) * (1 - nutClamp(+p.cloud || 0, 0, 0.8)); }
function togNew(p) {
  const T = TOG, a = nutClamp(p.plants == null ? 1 : +p.plants, 0, 1), s = { t: 0, tick: 0, n2: T.air * (1 - T.o2 - T.co2), o2: T.air * T.o2, co2: T.air * T.co2, compost: T.compost * nutClamp(p.compost == null ? 1 : +p.compost, 0, 1),
    plant: T.plant * a, leaf: T.leaf * a, concrete: 0, water: 0, /* kmol of water made (+) or used (-) */
    temp: T.start, light: 0, warmth: 0, heat: 0, stop: null };
  s.c0 = togCarbon(s); s.o0 = togOxygen(s); s.h0 = togHydrogen(s); s.e0 = togStores(s) * T.chem; return s;
}
function togStores(s) { return s.compost + s.plant + s.leaf; }
function togCarbon(s) { return s.co2 + togStores(s) + s.concrete; }
/* lime takes carbon dioxide in and gives water off: Ca(OH)2 + CO2 -> CaCO3 + H2O, one more O and two fewer H in the concrete */
function togOxygen(s) { return 2 * s.o2 + 2 * s.co2 + togStores(s) + s.water + s.concrete; }
function togHydrogen(s) { return 2 * togStores(s) + 2 * s.water - 2 * s.concrete; }
/* "Plants make oxygen while decomposers and people use it up; the more compost, the more is used.
   Bare concrete soaks up the carbon dioxide, so the plants cannot turn it back." */
function togTick(s, p) {
  const T = TOG, h = T.tick / 12, L = togLight(s.t0, p), a = nutClamp(p.plants == null ? 1 : +p.plants, 0, 1), all = s.n2 + s.o2 + s.co2;
  const o = Math.min(1, s.o2 / all / 0.05), rc = s.compost * -Math.expm1(-T.compostRot * h) * o, rl = s.leaf * -Math.expm1(-T.leafRot * h) * o, eat = Math.min(s.plant, T.people * h * s.plant / (s.plant + 40)) * o, died = s.plant * -Math.expm1(-T.die * h);
  /* carbon dioxide at the end of the step solves  c + growth(c) + soaked(c) = what there was + what came  (never below zero) */
  const have = s.co2 + rc + rl + eat, G = T.grow * a * L * h, K = T.growHalf * 1e-6 * all, S = p.painted ? 0 : T.soak * h * Math.max(0, 1 - s.concrete / T.room);
  const B = K + (G - have + K * S) / (1 + S), c = (() => { const q = (1 + S), b = K * q + G - have, d = Math.sqrt(b * b + 4 * q * have * K); return b > 0 ? 2 * have * K / (b + d) : (d - b) / (2 * q); })();
  const made = G * c / (c + K), soaked = have - made - c, burnt = rc + rl + eat;
  s.compost -= rc; s.leaf += died - rl; s.plant += made - eat - died; s.co2 = c; s.o2 += made - burnt; s.water += burnt - made + soaked; s.concrete += soaked;
  /* "Sunlight comes in; the same amount has to leave as warmth, or it gets hot." */
  const sun = T.sunPeak * T.sunMean * L * 8766 * h; s.light += sun; s.warmth += sun + (burnt - made) * T.chem; s.tick++;
}
/* minutes after the coolers stop, in full sun: how hot it is, C */
function togHeatAt(minutes, p) { const T = TOG, q = T.sunPeak * (1 - nutClamp(+(p && p.cloud) || 0, 0, 0.8)), x = T.leakHeat; return T.start + q / x * -Math.expm1(-x / T.heat * minutes / 60); }
/* minutes until it is too hot for the plants (null: never) */
function togHotAfter(p) { const T = TOG, q = T.sunPeak * (1 - nutClamp(+(p && p.cloud) || 0, 0, 0.8)), r = (T.hot - T.start) * T.leakHeat / q; return r >= 1 ? null : -Math.log(1 - r) * T.heat / T.leakHeat * 60; }
/* stop: null | 'oxygen' | 'heat'. With the coolers off the run ends in the first hour: s.t stays 0 and s.minutes holds the time */
function togStep(s, p, dt) {
  if (!(dt > 0) || s.stop) return s;
  if (p.cooling === false) {
    s.minutes = togHotAfter(p); if (s.minutes != null) { const T = TOG, m = s.minutes, q = T.sunPeak * (1 - nutClamp(+p.cloud || 0, 0, 0.8)) * m / 60; s.temp = T.hot; s.light += q; s.heat = (T.hot - T.start) * T.heat; s.warmth += q - s.heat; s.stop = 'heat'; return s; }
  }
  s.t = Math.min(TOG.months, s.t + dt); const end = Math.floor(s.t / TOG.tick + 1e-6);
  while (s.tick < end) { s.t0 = (s.tick + 0.5) * TOG.tick; togTick(s, p); if (100 * s.o2 / (s.n2 + s.o2 + s.co2) < TOG.stopO2) { s.stop = 'oxygen'; s.t = s.tick * TOG.tick; break; } }
  return s;
}
/* carbon: 200 whole atoms in air, plants, dead leaves, compost, concrete (always 200). ppm, %, GJ */
function togRead(s, p) {
  const all = s.n2 + s.o2 + s.co2, g = nutGrains([s.co2, s.plant, s.leaf, s.compost, s.concrete], 200), a = nutClamp(p.plants == null ? 1 : +p.plants, 0, 1), ppm = 1e6 * s.co2 / all;
  return { t: s.t, oxygen: 100 * s.o2 / all, ppm, co2Bad: ppm > TOG.badCO2, stop: s.stop, minutes: s.minutes, temp: s.temp,
    matter: togCarbon(s), atoms: { air: g[0], plants: g[1], leaves: g[2], compost: g[3], concrete: g[4] },
    lightIn: s.light, warmthOut: s.warmth, stored: s.heat + togStores(s) * TOG.chem - s.e0,
    makeRate: TOG.grow * a * togLight(s.t, p) * ppm / (ppm + TOG.growHalf) / 12, useRate: (s.compost * TOG.compostRot + s.leaf * TOG.leafRot + TOG.people * s.plant / (s.plant + 40)) / 12, /* kmol of oxygen a month */
    concrete: s.concrete, oxygenLost: TOG.air * TOG.o2 - s.o2 };
}
/* all must be 0 */
function togBooks(s) { return { C: togCarbon(s) - s.c0, O: togOxygen(s) - s.o0, H: togHydrogen(s) - s.h0, E: s.light - s.warmth - s.heat - (togStores(s) * TOG.chem - s.e0) }; }
const TOG_CACHE = {};
function togAfter(p, months) {
  const k = [p.compost, p.plants, p.cloud, !!p.painted, p.cooling !== false, months].join('|');
  if (!TOG_CACHE[k]) TOG_CACHE[k] = togRead(togStep(togNew(p), p, months), p); return TOG_CACHE[k];
}
/* 'higher' | 'same' | 'lower' (between) | 'fourteen' after 16 months, or 'heat' when it overheats first */
function togAnswer(p, months) { const r = togAfter(p, months == null ? 16 : months); return r.stop === 'heat' ? 'heat' : r.oxygen > 22 ? 'higher' : r.oxygen >= 19 ? 'same' : r.oxygen >= 16 ? 'lower' : 'fourteen'; }
