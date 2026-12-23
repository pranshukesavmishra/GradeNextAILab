/* ============================================================
   GRADE 7 · UNIT D · MATTER AND ENERGY IN ECOSYSTEMS
   7D-3  Decomposers and Nutrient Cycles
   (D3.1 Matter cycling between organisms and the environment · D3.2 Decomposers closing the loop ·
    D3.3 The carbon cycle, introduced · D3.4 The nitrogen cycle, introduced · D3.5 Modeling matter and energy together)

   Five experiments, drawn in GL3 with the living things of a3-g7d.js:
     cycling      two corked bottle gardens on two balances, one with living soil and one with baked, ten years, 200 marked atoms in each
     decomposers  three bags of leaves on a redwood forest floor
     carbon       a drained peat island in California's Delta
     nitrogen     salmon, bears and a spruce in Alaska, and an alder that needs no fish
     together     Biosphere 2: matter goes round, energy passes through
   The models come first and load without a page (the tests run them in a bare VM); only the drawing uses window.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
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
   p = { salmon:0..1, bears:bool, tree:'spruce'|'alder', dist:0..100 m, years, hand:0..4 fish laid at the tree by hand each year (4 = what the bears used to
   bring to the average tree), start: mm across at year 0 } The bank had salmon and bears before year 0. */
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
  return nutClamp(p.salmon == null ? 1 : +p.salmon, 0, 1) * (b + w) / NIT_MEAN + nutClamp(+p.hand || 0, 0, 4) / 4;
}
const NIT_MEAN = NIT.byBears * Math.exp(-12.5 / NIT.bearReach) + (1 - NIT.byBears) * Math.exp(-12.5 / NIT.waterReach);
/* "The more salmon nitrogen in the soil, the thicker the ring, until the tree has all it can use. Alder makes do with its own." mm2 a year */
function nitGrowth(x, tree) { if (tree === 'alder') return NIT.alderArea; const c = x * x * x; return NIT.slowArea + (NIT.fastArea - NIT.slowArea) * 1.2 * c / (c + 0.2); }
/* share of the needles' nitrogen that came from the sea */
function nitSeaShare(x, tree) { const k = NIT.share / (1 - NIT.share) * x; return tree === 'alder' ? nutClamp(NIT.alderShare * x, 0, 1) : k / (1 + k); }
/* soil: salmon nitrogen in the soil, in years of average delivery; the books: came = soil + roots + washed */
function nitNew(p) {
  const x = nitArrive({ salmon: 1, bears: true, dist: p.dist }), s = { t: 0, tick: 0, soil: x * NIT.fade, soil0: x * NIT.fade, came: 0, roots: 0, washed: 0, area: Math.PI * Math.pow(p.start || NIT.start, 2) / 4, rings: [], ringsBefore: NIT.ringsBefore };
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
  /* ============================================================
     THE STAGES — drawn in GL3 with the living things of a3-g7d.js. Every stage reads S.v.
     ============================================================ */
  const kit = () => window.KITMS, G3 = () => window.GL3, A = () => window.A3_7D;
  const fmt = (v, d) => (+v).toLocaleString('en', { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 }), nar = g => g.w < 640;
  function under(S, x, y, near) { const c = S.cam, q = G3().at(S, near), m = q.z / c._k; return near.map((v, i) => v + c.r[i] * (x - q.x) * m - c.u[i] * (y - q.y) * m); }
  function along(S, a, b, e) { const p = G3().at(S, a), q = G3().at(S, b), dx = q.x - p.x, dy = q.y - p.y; return clamp(((e.x - p.x) * dx + (e.y - p.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); }
  function plate(K, w, h, at, text, o) { o = o || {}; const s = K.screen(w, h, Object.assign({ at, rot: o.rot || [Math.PI / 2, 0, 0], px: 512, lit: false }, o.in ? { in: o.in } : {})); s.write = t => s.paint(t, (x, W, H) => { x.fillStyle = o.bg || '#F3EFE2'; x.fillRect(0, 0, W, H); x.fillStyle = o.ink || '#1E2630'; let f = H * .62; do { x.font = '700 ' + f + 'px "IBM Plex Sans",sans-serif'; f *= .95; } while (x.measureText(t).width > W * .92); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, W / 2, H * .54); }); s.write(text); return s; }
  const skin = { color: '#FFFFFF', vertexColors: true, roughness: .55 };
  const body = (K, geo, o) => K.mesh(geo, o && o.mat || 'matt', Object.assign({ m: Object.assign({}, skin, { side: K.T.DoubleSide }, o && o.mm) }, o));
  const GOLD = '#FFC93C';
  /* 200 marked atoms, each in its place: spots[place](i) → [x, y, z]; an atom that changes place glides there */
  function atoms(K, n, r, o) {
    const m = K.swarm(n, r, 'gloss', { seg: 10, cast: false, m: Object.assign({ color: '#FFFFFF', emissive: '#7A5200', emissiveIntensity: .55, roughness: .3 }, o && o.m) }), P = [...Array(n)].map(() => null);
    m.place = (counts, spots, t, col) => { let i = 0; for (const k in counts) for (let j = 0; j < counts[k] && i < n; j++, i++) { const s = spots[k](i, t); const q = P[i] || (P[i] = s.slice()); for (let c = 0; c < 3; c++) q[c] += (s[c] - q[c]) * .06; m.at(i, q[0], q[1], q[2]); m.tint(i, col[k] || GOLD); } m.done(i); }; return m;
  }

  /* ---------------- 1 · corked since 1972 ---------------- */
  const BOT = { X: { L: -.265, R: .265 }, y: .02, z: .075, r: .205, blind: v => .20 + .42 * v, bx: .47 };
  function drawCycling(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, B = BOT;
    const sc = G.scene(S, 'twin' + p.livL + p.livR, K => {
      const T = K.T, r = a.rng(4); K.lab({ w: 1.7, d: .85, top: 'wood', room: .75 });
      /* the window it stands at, with a blind to pull */
      const W = K.group({ at: [0, .40, 0] }); K.box([1.24, .02, .74], 'glow', { in: W, at: [0, .06, .41], cast: false, bevel: 0, m: { color: '#CFE6F4' } }); const sky = K.screen(1.18, .66, { in: W, at: [0, .045, .41], rot: [Math.PI / 2, 0, 0], px: 700 }); sky.paint('g', (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8FC4EA'); gr.addColorStop(.62, '#DDEEF4'); gr.addColorStop(.64, '#8FB06A'); gr.addColorStop(1, '#5E8A48'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.filter = 'blur(9px)'; for (let i = 0; i < 90; i++) { x.fillStyle = ['rgba(70,110,50,.35)', 'rgba(150,185,100,.35)', 'rgba(255,255,255,.18)'][i % 3]; x.beginPath(); x.arc(r() * w, h * (.60 + .4 * r()), 14 + 36 * r(), 0, TAU); x.fill(); } x.filter = 'none'; });
      [[-.60, .41, .05, .74], [.60, .41, .05, .74], [0, .41, .028, .70]].forEach(([x, z, w, h]) => K.box([w, .05, h], 'plastic', { in: W, at: [x, 0, z], m: { color: '#F2F0EA' } })); [.05, .77].forEach(z => K.box([1.26, .06, .05], 'plastic', { in: W, at: [0, 0, z], m: { color: '#F2F0EA' } }));
      const bl = [...Array(22)].map((_, i) => K.box([1.16, .012, .028], 'paper', { in: W, at: [0, -.03, .75 - i * .030], rot: [.35, 0, 0], bevel: 0, m: { color: '#E9DFC6' } })); const pull = K.cyl(.0025, .30, 'paper', { in: W, at: [B.bx, -.05, .3] }), knob = K.sphere(.014, 'wood', { in: W, at: [B.bx, -.05, .3] }); void pull;
      /* one bottle on its balance; built twice, so that the two differ only in what the student sets */
      const bottle = (k, living) => { const B = { x: BOT.X[k], y: BOT.y, z: BOT.z, dx: k === 'L' ? -1 : 1 }, r = a.rng(4);
      /* the balance and the ten-gallon bottle */
      K.box([.46, .40, .046], 'plastic', { at: [B.x, B.y, .030], m: { color: '#E4E2DB' }, bevel: .010 }); K.cyl(.185, .010, 'steel', { at: [B.x, B.y, .056] }); const disp = K.screen(.30, .034, { at: [B.x, B.y - .2015, .031], rot: [Math.PI / 2, 0, 0], px: 900 });
      const bot = K.vessel([[0, .004], [.15, .004], [.19, .03], [.205, .10], [.205, .20], [.192, .255], [.158, .305], [.105, .342], [.058, .362], [.042, .378], [.040, .43]], { at: [B.x, B.y, .066], t: .0045, m: { color: '#D4EEDC', opacity: .08 } }); void bot;
      const inn = K.group({ at: [B.x, B.y, .066] }); K.lathe([[0, .012], [.148, .012], [.186, .036], [.198, .080], [.199, .096], [.12, .108], [0, .112]], 'soil', { in: inn, m: living ? {} : { color: '#C9B8A0' } }); const plant = K.group({ in: inn, at: [0, 0, .100] }), tr = a.trailer(K, { r: .186, in: plant, stems: 34 }); const cork = K.cyl(.038, .055, 'wood', { at: [B.x, B.y, .47], r2: .045, m: { color: '#CBA26C', roughness: .9 } }), cg = cork;
      const th = a.threads(K, { box: [.34, .34, .06], at: [0, 0], seeds: 10, n: 700, len: .022, w: .0007, in: inn, z: .110, seed: 5, lit: .8 }), dead = a.many(K, 220, a.maple(K), { in: inn, two: 1, cast: false }), dp = [...Array(220)].map((_, i) => { const w = r() * TAU, d = .185 * Math.sqrt(r()); return [Math.cos(w) * d, Math.sin(w) * d, .112 + i * .00016 + .01 * r(), r() * TAU, r()]; }), Q = new T.Quaternion(), E = new T.Euler(); dp.forEach((q, i) => { E.set(q[4] - .5, q[4] * .6 - .3, q[3]); Q.setFromEuler(E); dead.at(i, q[0], q[1], q[2], .026, Q); dead.tint(i, ['#B98A4A', '#9A6E36', '#D0A860'][i % 3]); }); dead.done(0);
      const mist = K.puffs(10, { at: [B.x, B.y, .36], spread: .10, rise: .04, size: .10, alpha: .10 }), drops = K.swarm(130, .0028, 'glass', { cast: false, order: 8, m: { color: '#EAF8FF', opacity: .5 } }); for (let i = 0; i < 130; i++) { const w = r() * TAU, z = .20 + .12 * r(), R = .200 - Math.max(0, z - .20) * .30; drops.at(i, B.x + Math.cos(w) * R, B.y + Math.sin(w) * R, .066 + z, .5 + r()); } drops.done();
      const hs = [...Array(400)].map(() => [r(), r(), r()]), node = i => tr.nodes[(i * 7) % tr.n], spots = { air: (i, t) => { const h = hs[i], w = h[0] * TAU + t * (.15 + .2 * h[1]), d = .15 * Math.sqrt(h[1]); return [B.x + Math.cos(w) * d, B.y + Math.sin(w) * d, .066 + .20 + .13 * h[2] + .012 * Math.sin(t + i)]; }, plant: i => { const kk = Math.max(1, Math.round(tr.n * GROW)), q = tr.nodes[(i * 7) % kk].b; return [B.x + q[0], B.y + q[1], .166 + q[2]]; }, dead: i => { const q = dp[i % 220]; return [B.x + q[0], B.y + q[1], .066 + q[2] + .004]; }, compost: i => { const h = hs[i], w = h[0] * TAU, d = .18 * Math.sqrt(h[1]); return [B.x + Math.cos(w) * d, B.y + Math.sin(w) * d - 0, .066 + .040 + .055 * h[2]]; }, fungus: i => { const q = th.segs[(i * 13) % th.total][0]; return [B.x + q[0], B.y + q[1], .066 + .110 + q[2]]; }, room: (i, t) => [B.x + B.dx * .10, B.y - .05, .55 + .03 * Math.sin(t)] };
      let GROW = .1; const at = atoms(K, 200, .0042), one = K.sphere(.0105, 'gloss', { cast: false, m: { color: GOLD, emissive: '#FF9A00', emissiveIntensity: .9 } }), halo = K.glow('#FFC23A', .075, { alpha: .8 }), trail = K.track(60, '#FFD76A'), tq = []; let oq = null;
      return (s, q, t) => { const cork = s.p['cork' + k]; GROW = clamp(q.plant / 210, .02, 1); tr.grow(GROW); plant.scale.setScalar(.62 + .38 * Math.sqrt(GROW)); tr.tone(q.tone); dead.done(Math.min(220, Math.round(q.dead * 9))); th.visible = living; th.grow(clamp(.25 + q.dead / 6, 0, 1));
        cg.position.set(B.x + (cork ? 0 : B.dx * .20), B.y - (cork ? 0 : .27), cork ? .47 : .0); drops.visible = cork && s.p.water > 50; mist.emit = cork && s.p.water > 50 ? .8 : 0; mist.step(t); at.place(q.atoms, spots, t, { air: '#FFE48A', plant: '#8FE05A', dead: '#D08A3A', compost: '#B08A60' });
        const o1 = spots[q.atom](q.hops * 31 % 200, t); if (!oq || q.t < .001) { oq = o1.slice(); tq.length = 0; } for (let c = 0; c < 3; c++) oq[c] += (o1[c] - oq[c]) * .09; one.position.set(oq[0], oq[1], oq[2]); halo.position.copy(one.position); tq.push(oq.slice()); if (tq.length > 60) tq.shift(); trail.set(tq.length > 1 ? tq : [oq, oq]);
        disp.paint(q.balance.toFixed(1), (x, w, h) => { x.fillStyle = '#B9D2B0'; x.fillRect(0, 0, w, h); x.fillStyle = '#142016'; x.font = '700 ' + h * .80 + 'px "IBM Plex Mono",monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(fmt(q.balance, 1) + ' g', w / 2, h * .55); });  };
      };
      const two = { L: bottle('L', p.livL), R: bottle('R', p.livR) }, cal = K.meter('YEAR', { at: [0, -.255, 0], w: .15, h: .088 });
      return s => {
        const q = s.v, t = s.ta || 0, L = s.p.light, nb = Math.round((1 - L) * 22); bl.forEach((b, i) => { b.visible = i < nb; }); knob.position.z = B.blind(L); K.sc.sun.intensity = .5 + 2.2 * L; sky.material.color.setScalar(.35 + .65 * L); two.L(s, q.L, t); two.R(s, q.R, t); cal.show(q.t.toFixed(1), '', '#BFE0F2');
      };
    }, { radius: .8, focus: [0, 0, .2], light: [.25, .75, 1.0], frame: [[-.58, -.27, 0], [.58, .3, .60]], frameN: [[-.51, -.27, g.w > 480 ? -.06 : 0], [.51, .3, .60]], view: { theta: -Math.PI / 2, phi: .16 } });
    G.draw(g, S, sc, { bg: '#C8D8E0' });
    const N = nar(g), L = []; if (!N) { G.handle(g, S, [B.bx, .35, B.blind(p.light)], 'blind', { r: 13 }); L.push({ at: [B.bx, .35, B.blind(p.light)], text: 'sunlight ' + fmt(p.light * 100) + ' %', sub: 'the same for both', side: 'r', r: 8 }); }
    ['L', 'R'].forEach(k => { const on = p['cork' + k], x = B.X[k], dx = k === 'L' ? -1 : 1, ck = on ? [x, B.y, .535] : [x + dx * .20, B.y - .27, .06], liv = p['liv' + k]; G.handle(g, S, ck, 'cork' + k, { r: N ? 12 : 14 }); L.push({ at: ck, text: on ? 'cork in' : 'cork out', sub: N ? '' : on ? 'tap to pull it out' : 'tap to push it in', side: k === 'L' ? 'l' : 'r', r: 8, colour: '#FFE08A' });
      L.push({ at: [x + dx * .15, B.y - .16, .15], text: liv ? 'living soil' : 'baked soil', sub: N ? '' : liv ? 'fungi and bacteria in it' : 'nothing in it is alive', side: N ? 't' : k === 'L' ? 'l' : 'r', key: 1 }); });
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }
  const ATOMSAY = { air: 'in the air', plant: 'in a leaf', dead: 'in a dead leaf', fungus: 'in a fungus', room: 'out in the room' };

  /* ---------------- 2 · who eats a dead leaf ---------------- */
  const FLO = { x: [-.64, .64], y: .13, top: .62, depth: .56, names: ['sealed bag', 'fine net', 'big holes'] };
  /* what lies ready on the ground: each can be put on the left bag, and taken off again */
  const TOOLS = [
    { k: 'net', t: 'fine net', on: p => p.bag === 'fine', put: { bag: 'fine' }, off: { bag: 'coarse' } }, { k: 'seal', t: 'sealed bag', on: p => p.bag === 'none', put: { bag: 'none' }, off: { bag: 'coarse' } }, { k: 'oven', t: 'oven', on: p => p.baked, put: { baked: true }, off: { baked: false } },
    { k: 'ice', t: 'ice packs', on: p => p.warm <= 0, put: { warm: -5 }, off: { warm: 10 } }, { k: 'roof', t: 'dry roof', on: p => p.damp < .1, put: { damp: 0 }, off: { damp: .7 } }, { k: 'lamp', t: 'warm lamp', on: p => p.warm >= 16, put: { warm: 22 }, off: { warm: 10 } }];
  const toolAt = (i, N) => N ? [[-.86, 0, .86][i], -.40, FLO.top] : [-1.17 + i * .468, -.40, FLO.top], hoodAt = h => h === 2 ? [0, .78] : [FLO.x[h], FLO.y];
  function drawDecomposers(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, F = FLO;
    const sc = G.scene(S, 'dec2' + p.bag + nar(g), K => {
      const T = K.T, r = a.rng(6), N = nar(g), kind = [HOLES.indexOf(p.bag), 2]; a.bokeh(K, '#C8D8B8', '#2F4A2C', '#E8F0C0'); K.sc.scene.fog = new T.Fog('#8FA88C', 5, 11);
      const Z = (x, y) => F.top + .035 * (a.fbm(x * 3 + 1, y * 3, 4) - .5) + .05 * a.smooth(.2, 1.2, y); a.land(K, 3.0, 2.2, Z, (x, y) => { const n = a.fbm(x * 8, y * 8, 4), m = a.fbm(x * 34, y * 34, 3); return a.mixc(a.hex('#5A4028'), n > .55 ? a.hex('#55702E') : a.hex('#7A5432'), m); }, { nx: 130, at: [0, .55, 0], bump: 2 });
      /* the cut face: dark crumbs above, pale earth below, white threads through it */
      const face = K.screen(3.0, F.top + .02, { at: [0, -.551, (F.top + .0) / 2], rot: [Math.PI / 2, 0, 0], px: 2000, lit: false }); face.paint('s', (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2E1D10'); gr.addColorStop(.22, '#3A2415'); gr.addColorStop(.5, '#5E4026'); gr.addColorStop(1, '#8A6A44'); x.fillStyle = gr; x.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const y = r() * h, k = 1 - y / h; x.fillStyle = ['rgba(20,12,6,.5)', 'rgba(150,112,70,.35)', 'rgba(90,60,34,.5)'][i % 3]; x.beginPath(); x.ellipse(r() * w, y, 2 + 7 * r() * (.4 + k), 1.5 + 4 * r(), r() * 3, 0, TAU); x.fill(); } for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(170,160,146,.8)'; x.beginPath(); x.ellipse(r() * w, h * (.5 + .5 * r()), 14 + 26 * r(), 10 + 16 * r(), r() * 3, 0, TAU); x.fill(); } });
      [[-1.15, 1.05, .40], [.42, 1.45, .46], [1.62, .95, .30], [-.3, 2.0, .34], [2.4, 1.8, .4], [-2.3, 1.7, .38]].forEach(([x, y, R], j) => { const n = 72, pf = []; void pf; const geo = new T.CylinderGeometry(R * .82, R * 1.22, 3.2, n, 10, true).rotateX(Math.PI / 2).translate(0, 0, 1.6), P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const X = P.getX(i), Y = P.getY(i), z = P.getZ(i), w = Math.atan2(Y, X), d = Math.hypot(X, Y), k = 1 + .085 * Math.sin(w * 17 + Math.sin(z * 2 + j) * 1.2) + .04 * Math.sin(w * 31 + z * 3) + (z < .5 ? .26 * Math.pow(1 - z / .5, 2) * (1 + .4 * Math.sin(w * 5 + j)) : 0); void d; P.setX(i, X * k); P.setY(i, Y * k); } geo.computeVertexNormals(); K.mesh(geo, 'matt', { at: [x, y, F.top - .06], m: { map: K.tex.stone(), bumpMap: K.tex.stone(), bumpScale: 4, color: '#C9785A', roughness: 1 } }); });
      const lf = a.many(K, 420, a.maple(K), { two: 1 }), Q = new T.Quaternion(), E = new T.Euler(); for (let i = 0; i < 420; i++) { const x = (r() - .5) * 2.95, y = i < 60 ? -.52 + .06 * r() : -.20 + r() * 1.4; E.set((r() - .5) * .8, (r() - .5) * .8, r() * TAU); Q.setFromEuler(E); lf.at(i, x, y, Z(x, y) + .008, .10 + .05 * r(), Q); lf.tint(i, ['#A8702E', '#8A5426', '#6E4826', '#C08A3A'][i % 4]); } lf.done(); const fern = a.many(K, 90, a.tuft(K, { n: 9, w: .09 }), { two: 1 }); for (let i = 0; i < 90; i++) { const x = (r() - .5) * 2.9, y = .25 + r() * 1.1; fern.at(i, x, y, Z(x, y) - .01, .13 + .13 * r()); fern.tint(i, ['#5E9A3A', '#78B048', '#4A7E30'][i % 3]); } fern.done();
      const sh = [[-1.30, .42], [1.32, .40], [.30, .62]].map(([x, y], i) => { const m = body(K, a.shrooms(K), { at: [x, y, Z(x, y) - .01], rot: [0, 0, i * 2] }); m.scale.setScalar(.20); return m; });
      const web = a.threads(K, { flat: 1, box: [2.9, .05, .50], at: [0, -.556], seeds: 34, n: 3600, len: .050, w: .0022, z: F.top, lit: 1.2, seed: 8 }); void sh;
      const bags = F.x.map((x, side) => { const b = kind[side]; const g1 = K.group({ at: [x, F.y, F.top + .012], scale: 1.18 }), n = 26, pts = []; for (let i = 0; i <= n; i++) pts.push((i / n - .5) * .62); const st = b === 0 ? null : K.swarm(400, new T.CylinderGeometry(1, 1, 1, 4).rotateX(Math.PI / 2).translate(0, 0, .5), 'plastic', { in: g1, cast: false, m: { color: '#F4F1E4' } }); const top = (x1, y1) => .115 * Math.pow(Math.max(0, (1 - Math.pow(Math.abs(x1) / .31, 4)) * (1 - Math.pow(Math.abs(y1) / .20, 4))), .5) + .006;
        if (st) { const cell = b === 1 ? .0165 : .050; let k = 0; const Z1 = new T.Vector3(0, 0, 1), V1 = new T.Vector3(), seg = (p1, p2) => { V1.set(p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]); const l = V1.length(); Q.setFromUnitVectors(Z1, V1.normalize()); if (k < 400) st.at(k++, p1[0], p1[1], p1[2], [b === 1 ? .0011 : .0026, b === 1 ? .0011 : .0026, l], Q); }; for (let x1 = -.31; x1 <= .311; x1 += cell) for (let j = 0; j < 5; j++) { const y1 = -.2 + j * .08; seg([x1, y1, top(x1, y1)], [x1, y1 + .08, top(x1, y1 + .08)]); } for (let y1 = -.2; y1 <= .201; y1 += cell) for (let j = 0; j < 6; j++) { const x1 = -.31 + j * .1033; seg([x1, y1, top(x1, y1)], [x1 + .1033, y1, top(x1 + .1033, y1)]); } st.done(k); } else { const gm = new T.PlaneGeometry(.62, .40, 24, 16), P = gm.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, top(P.getX(i), P.getY(i)) + .004); gm.computeVertexNormals(); K.mesh(gm, 'glass', { in: g1, order: 5, m: { opacity: .30, color: '#F2F6F8', side: T.DoubleSide } }); }
        K.tube([[-.31, -.2, .006], [.31, -.2, .006], [.31, .2, .006], [-.31, .2, .006]], .005, 'plastic', { in: g1, closed: true, tension: .05, steps: 120, seg: 6, m: { color: ['#E8E4D4', '#E8E4D4', '#E8E4D4'][b] } }); const bits = a.many(K, 100, a.maple(K), { in: g1, two: 1 }), bp = [...Array(100)].map((_, i) => [(r() - .5) * .52, (r() - .5) * .31, r(), r() * TAU, r()]), crumb = K.swarm(120, .0052, 'matt', { in: g1, seg: 6, m: { color: '#3A2412' } }), cp = [...Array(120)].map(() => [(r() - .5) * .54, (r() - .5) * .33]); const tag = plate(K, .30, .056, [0, -.23, .030], F.names[b], { in: g1, bg: '#F3EFE2', rot: [1.1, 0, 0] }); void tag; const m = K.meter(side ? 'RIGHT' : 'LEFT', { at: [side ? .135 : -.135, F.y - .04, F.top + .02], w: .245, h: .14 }), th = a.threads(K, { box: [.62, .42, .02], at: [0, 0], seeds: 16, n: 700, len: .026, w: .0013, in: g1, z: .010, seed: 4 + side, lit: 1 }); return { g1, bits, bp, crumb, cp, m, top, th }; });
      /* the six things on the ground, and what they look like in use */
      K.box([N ? 2.2 : 2.72, .20, .018], 'wood', { at: [0, -.40, F.top + .012] });
      const zt = F.top + .021, ready = {}, tools = TOOLS.slice(0, N ? 3 : 6).map((t, i) => { const [x, y] = toolAt(i, N), g1 = K.group({ at: [x, y, zt] }); ready[t.k] = g1;
        if (t.k === 'net') { for (let q = -5; q <= 5; q++) { K.cyl(.0016, .22, 'plastic', { in: g1, at: [-.11, q * .014, .012], dir: [1, 0, 0], m: { color: '#F4F1E4' } }); K.cyl(.0016, .15, 'plastic', { in: g1, at: [q * .021, -.075, .012], dir: [0, 1, 0], m: { color: '#F4F1E4' } }); } }
        if (t.k === 'seal') { K.box([.22, .14, .035], 'glass', { in: g1, at: [0, 0, .018], bevel: .014, m: { opacity: .45, color: '#E4F2FA' } }); K.box([.22, .014, .012], 'plastic', { in: g1, at: [0, .065, .034], m: { color: '#3F8FD8' } }); }
        if (t.k === 'oven') { K.box([.20, .13, .115], 'plastic', { in: g1, at: [0, 0, .058], m: { color: '#C9CDD2' } }); K.box([.125, .006, .075], 'gloss', { in: g1, at: [-.022, -.067, .058], m: { color: '#241A14', emissive: '#FF6A1A', emissiveIntensity: .55 } }); [.085, .045].forEach(z => K.cyl(.010, .012, 'dark', { in: g1, at: [.072, -.077, z], dir: [0, 1, 0] })); }
        if (t.k === 'ice') [[-.05, 0, .025], [.055, .02, .025], [0, -.02, .072]].forEach(([X, Y, z]) => K.box([.10, .085, .046], 'gloss', { in: g1, at: [X, Y, z], bevel: .012, m: { color: '#7CC4F0', transparent: true, opacity: .85 } }));
        if (t.k === 'roof') { K.box([.21, .16, .008], 'wood', { in: g1, at: [0, 0, .095], rot: [.22, 0, 0], m: { color: '#A87848' } }); [[-.09, -.06], [.09, -.06], [-.09, .06], [.09, .06]].forEach(([X, Y]) => K.cyl(.006, .085 + (Y > 0 ? .012 : -.012), 'wood', { in: g1, at: [X, Y, 0] })); }
        if (t.k === 'lamp') { K.cyl(.05, .010, 'dark', { in: g1, at: [0, .02, 0] }); K.cyl(.006, .12, 'steel', { in: g1, at: [0, .02, 0] }); K.lathe([[.012, .045], [.05, 0], [.046, 0], [.010, .040]], 'gloss', { in: g1, at: [0, -.005, .085], m: { color: '#C8322A', side: T.DoubleSide } }); }
        return g1; }); void tools;
      const [bx, by] = [F.x[0], F.y], use = { ice: K.group({ at: [bx, by, F.top] }), roof: K.group({ at: [bx, by, F.top] }), lamp: K.group({ at: [bx, by, F.top] }) };
      [[-.40, -.12], [-.40, .10], [.40, -.12], [.40, .10], [-.18, .29], [.12, .29]].forEach(([X, Y], i) => K.box([i > 3 ? .24 : .10, i > 3 ? .10 : .18, .085], 'gloss', { in: use.ice, at: [X, Y, .045], bevel: .016, m: { color: '#7CC4F0', transparent: true, opacity: .82 } })); K.cyl(.46, .004, 'matt', { in: use.ice, at: [0, 0, .010], m: { color: '#F4F9FF', transparent: true, opacity: .65 } });
      K.box([.92, .62, .018], 'wood', { in: use.roof, at: [0, .06, .43], rot: [.20, 0, 0], m: { color: '#A87848', transparent: true, opacity: .92 } }); [[-.42, -.20, .36], [.42, -.20, .36], [-.42, .32, .47], [.42, .32, .47]].forEach(([X, Y, h]) => K.cyl(.012, h, 'wood', { in: use.roof, at: [X, Y, 0], m: { color: '#7A5432' } }));
      K.cyl(.010, .58, 'steel', { in: use.lamp, at: [-.36, .24, 0] }); K.cyl(.009, .30, 'steel', { in: use.lamp, at: [-.36, .24, .575], dir: [.80, -.55, 0] }); K.lathe([[.03, .13], [.13, 0], [.125, 0], [.025, .12]], 'gloss', { in: use.lamp, at: [-.10, .07, .455], m: { color: '#C8322A', side: T.DoubleSide } }); K.sphere(.045, 'glow', { in: use.lamp, at: [-.10, .07, .47], m: { color: '#FFC46A' } }); const warmth = K.glow('#FF9A3A', .75, { alpha: .35 }); use.lamp.add(warmth); warmth.position.set(0, -.02, .10);
      const hood = K.group({ scale: 1.2 }), hp = [[0, .30]]; void hp; K.lathe([...Array(15)].map((_, i) => { const q = i / 14 * Math.PI / 2; return [Math.cos(q) * .39, .10 + Math.sin(q) * .26]; }).reduce((l, q) => l.concat([q]), [[.39, 0]]), 'glass', { in: hood, order: 8, m: { opacity: .10, color: '#E8F6FA', userData: { rim: .8 } } }); K.lathe([[.385, 0], [.40, 0], [.40, .022], [.385, .022]], 'steel', { in: hood }); K.cyl(.012, .06, 'brass', { in: hood, at: [0, 0, .355] }); const hm = K.meter('CO₂ mg A DAY', { at: [0, F.y - .03, F.top + .18], w: .30, h: .14 }), hose = K.tube([[0, 0, 0], [.2, 0, .1], [.4, 0, 0]], .009, 'rubber', { m: { color: '#2A3038' } }); let hx = null, hy = hoodAt(p.hood)[1];
      const gas = [0, 1].map(() => K.puffs(14, { spread: .14, rise: .30, size: .040, alpha: .55, color: '#F2F6EA', life: 3.4 })), mil = a.many(K, 10, a.millipede(K)), wr = a.many(K, 4, a.worm(K)), rain = K.swarm(160, new T.CylinderGeometry(.0016, .0016, .06, 3).rotateX(Math.PI / 2), 'glow', { cast: false, m: { color: '#CFE6F4', transparent: true, opacity: .55 } }), rp = [...Array(160)].map(() => [(r() - .5) * 2.9, -.45 + r() * 1.2, r()]), can = K.group({ at: [0, 0, 0] }); void can;
      return s => {
        const q = s.v, t = s.ta || 0; web.grow(q.life * .95 + .04); Object.keys(use).forEach(k => { use[k].visible = TOOLS.find(z => z.k === k).on(s.p); }); TOOLS.forEach((z, i) => { const o = ready[z.k]; if (!o) return; const at = s.hold && s.hold.tool === z.k ? s.hold.at : null, [x, y] = toolAt(i, N); o.visible = z.k === 'oven' || !z.on(s.p); o.position.set(at ? at[0] : x, at ? at[1] : y, zt + (at ? .16 : 0)); });
        bags.forEach((B, b) => { const z = q.bags[b], dk = clamp(q.t / 14, 0, 1) * (z.lost > .1 ? 1 : .15); for (let i = 0; i < 100; i++) { const h = B.bp[i], on = i < z.pieces.left; E.set((h[2] - .5) * 1.1, (h[4] - .5) * 1.1, h[3]); Q.setFromEuler(E); B.bits.at(i, h[0], h[1], .006 + (B.top(h[0], h[1]) - .02) * h[2] * (.35 + .65 * z.left / 10), on ? .092 : 0, Q); B.bits.tint(i, b === 0 && s.p.baked ? (dk > .5 ? ['#A08058', '#8A6A44', '#B09068'][i % 3] : ['#CDB48C', '#BFA37A', '#DAC49E'][i % 3]) : dk > .5 ? ['#8A5A2A', '#6E4420', '#A06C30'][i % 3] : ['#D8973A', '#C07A2E', '#E0AA4A'][i % 3]); } B.bits.done(); for (let i = 0; i < 120; i++) { const c = B.cp[i]; B.crumb.at(i, c[0], c[1], .006, i < z.pieces.crumbs * 8 ? 1 : 0); } B.crumb.done(); B.m.show(z.left.toFixed(1), 'g', z.lost > .1 ? '#FFB27A' : '#BFE0F2'); gas[b].position.set(F.x[b], F.y, F.top + .08); gas[b].emit = clamp(z.hood / 22, 0, 1); gas[b].step(t); B.th.visible = z.lost > .1; B.th.grow(clamp(z.lost / 4, 0, 1)); });
        const [X, Yh] = hoodAt(s.p.hood), h0 = hx == null ? X : hx + (X - hx) * .14; if (s.drag !== 'hood') hx = Math.abs(h0 - X) < .002 ? X : h0; else hx = s.hoodX; hy = s.drag === 'hood' ? F.y : hy + (Yh - hy) * .14; hood.position.set(hx, hy, F.top - .005 + (s.drag === 'hood' ? .16 : hy > .3 ? .05 : 0)); hose.visible = false; hm.show(s.p.hood < 2 ? q.bags[s.p.hood].hood.toFixed(0) : '—', '', '#F2F6EA');
        const an = [kind[0] === 2 && q.bags[0].lost > .2, q.bags[1].lost > .2]; for (let i = 0; i < 10; i++) { const b = i % 2, w = t * (.10 + .02 * i) + i * 1.9, x = F.x[b] + .30 * Math.cos(w), y = F.y + .17 * Math.sin(w * 1.3); E.set(0, 0, Math.atan2(.17 * 1.3 * Math.cos(w * 1.3), -.30 * Math.sin(w))); Q.setFromEuler(E); mil.at(i, x, y, F.top + .03 + .03 * Math.abs(Math.sin(w)), an[b] ? .13 : 0, Q); } mil.done(); for (let i = 0; i < 4; i++) { E.set(Math.PI / 2, .3 * Math.sin(i * 3), 0); Q.setFromEuler(E); wr.at(i, -1.2 + i * .8 + .02 * Math.sin(t * .3 + i), -.556, F.top - .16 - .07 * (i % 2), .20, Q); } wr.done();
        const k = Math.sin(t * .5) > .2 ? 112 : 0, dry = s.p.damp < .1; for (let i = 0; i < 160; i++) { const h = rp[i], z = F.top + 1.5 * (1 - (h[2] + t * .9) % 1); rain.at(i, h[0], h[1], z, i < k && !(dry && Math.abs(h[0] - F.x[0]) < .50 && h[1] > -.2 && h[1] < .6) ? 1 : 0); } rain.done();
      };
    }, { radius: 1.9, focus: [0, .1, .6], light: [-.5, -.6, 1.25], key: 2.6, env: .5, frame: [[-1.36, -.56, .28], [1.36, .3, 1.18]], frameN: [[-1.14, -.56, .20], [1.14, .3, 1.18]], view: { theta: -Math.PI / 2, phi: .38 } });
    G.draw(g, S, sc, { bg: '#5E7A56' });
    const N = nar(g), L = [], [hx, hy] = hoodAt(p.hood), P = S.p, used = TOOLS.filter(t => t.on(P)); if (S.ts > 0 || p.hood < 2) { G.handle(g, S, [hx, hy, F.top + .47], 'hood', { r: N ? 12 : 14 }); L.push({ at: [hx, hy, F.top + .47], text: p.hood === 2 ? 'glass hood' : 'gas from the ' + (p.hood ? 'right' : 'left') + ' bag', sub: N ? '' : p.hood === 2 ? 'drag it over a bag' : 'drag it to the other bag', side: p.hood === 1 ? 'r' : 'l', r: 8, colour: '#FFE08A', key: 1 }); }
    TOOLS.slice(0, N ? 3 : 6).forEach((t, i) => { const q = S.hold && S.hold.tool === t.k ? S.hold.at : null, at = q ? [q[0], q[1], F.top + .24] : [...toolAt(i, N).slice(0, 2), F.top + .07]; G.handle(g, S, at, 'tool_' + t.k, { r: N ? 13 : 14 }); if (!q) L.push({ at: [at[0], at[1] - .06, F.top + .01], text: t.t, sub: N ? '' : t.on(P) ? 'in use: tap to undo' : '', side: 'b', r: 6, key: 1, colour: t.on(P) ? '#FFE08A' : undefined }); });
    F.x.forEach((x, b) => { const z = v.bags[b], how = b ? 'left alone' : used.length ? used.map(t => ({ net: 'fine net', seal: 'sealed', oven: 'baked', ice: 'frozen', roof: 'kept dry', lamp: 'warmed' })[t.k]).join(', ') : N ? 'your bag' : 'left alone too'; L.push({ at: [x - .02, F.y + .12, F.top + .12], text: S.ts > 0 ? z.lost.toFixed(1) + ' g gone' : how, sub: N ? '' : S.ts > 0 ? how : b ? 'nobody touches this one' : 'your bag: drag things onto it', side: b ? .9 - Math.PI / 2 : -.9 - Math.PI / 2, r: 4, key: 1 }); });
    if (S.note && S.ta - S.note.t < 3.2 && !(S.ta > .3 && !S.note.t)) L.push({ at: S.note.at, text: S.note.text, side: 't', colour: '#FFE08A', key: 1 });
    if (v.life > .5 && !N) L.push({ at: [.92, -.55, F.top - .20], text: 'white threads of fungus', sub: 'drawn thicker than life', side: 'b' });
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }

  /* ---------------- 3 · where did the ground go ---------------- */
  const DEL = { m: .132, x0: -1.02, x1: 1.02, w: 4.0, d: 1.5, gate: 1.16, mark: .54, house: -.38, base: -10.2 };   // m: units for one metre of height
  function drawCarbon(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, D = DEL;
    const sc = G.scene(S, 'delta', K => {
      const T = K.T, r = a.rng(5), hw = D.d / 2; K.sky({ elevation: 42, azimuth: 220, clouds: .45, r: 60 }); a.ground(K, D.base * D.m - .01, '#5E7A40', '#A49C5C');
      const shape = zf => { const l = D.x0, R = D.x1; return [[-D.w / 2, -.55], [l - .52, -.55], [l - .30, .13], [l - .16, .13], [l, zf], [R, zf], [R + .16, .13], [R + .30, .13], [R + .52, -.55], [D.w / 2, -.55]]; };
      const strip = K.group(), mkFace = (n) => { const g1 = new T.BufferGeometry(); g1.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(n * 18), 3)); return g1; }; void mkFace; void strip;
      /* the ground as a grid whose middle part sinks: top, and a painted cut face in front */
      const nx = 90, top = new T.PlaneGeometry(D.w, D.d, nx, 14), P = top.attributes.position, C = new Float32Array(P.count * 3); top.setAttribute('color', new T.BufferAttribute(C, 3)); const land = K.mesh(top, 'matt', { m: { color: '#FFFFFF', vertexColors: true, roughness: 1, bumpMap: K.tex.grainBump(), bumpScale: 1.5 } }), H = (x, zf) => { const q = shape(zf); for (let i = 1; i < q.length; i++) if (x <= q[i][0]) return q[i - 1][1] + (q[i][1] - q[i - 1][1]) * a.smooth(0, 1, (x - q[i - 1][0]) / (q[i][0] - q[i - 1][0] || 1)); return -.55; }; let last = 9, lastWet = -1;
      const cv = document.createElement('canvas'); cv.width = 1600; cv.height = 640; const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; K.sc.trash.push(tx); const zB = D.base * D.m, zT = .35, face = K.mesh(new T.PlaneGeometry(D.w, zT - zB), 'matt', { at: [0, -hw - .001, (zT + zB) / 2], rot: [Math.PI / 2, 0, 0], cast: false, m: { map: tx, color: '#FFFFFF', transparent: true, roughness: 1, alphaTest: .4 } }); face.renderOrder = 0;
      const X = x => (x / D.w + .5) * 1600, Yy = z => (zT - z) / (zT - zB) * 640, specks = [...Array(1500)].map(() => [r(), r(), r(), r()]);
      const paint = (zf, fresh) => { const x = cv.getContext('2d'); x.clearRect(0, 0, 1600, 640); x.save(); x.beginPath(); x.moveTo(0, 640); for (let i = 0; i <= 200; i++) { const u = (i / 200 - .5) * D.w; x.lineTo(X(u), Yy(H(u, zf))); } x.lineTo(1600, 640); x.closePath(); x.clip(); x.fillStyle = '#8E8672'; x.fillRect(0, 0, 1600, 640); const pb = zB + .06; x.fillStyle = '#33241A'; x.fillRect(0, 0, 1600, Yy(pb)); for (let k = 0; k < 40; k++) { x.strokeStyle = k % 2 ? 'rgba(96,70,46,.55)' : 'rgba(18,10,6,.5)'; x.lineWidth = 2 + (k % 3); const z = pb + k * .034; x.beginPath(); for (let i = 0; i <= 60; i++) x.lineTo(i / 60 * 1600, Yy(z + .008 * Math.sin(i * .7 + k * 2))); x.stroke(); } specks.forEach(s => { const z = pb + s[1] * (zT - pb), xx = s[0] * 1600; x.strokeStyle = s[2] > .5 ? 'rgba(150,116,74,.6)' : 'rgba(60,40,24,.8)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(xx, Yy(z)); x.lineTo(xx + 10 * (s[3] - .3) * 3, Yy(z + .006)); x.stroke(); }); if (fresh > .02) { x.fillStyle = 'rgba(120,132,60,.85)'; x.fillRect(X(D.x0 - .02), Yy(zf), X(D.x1 + .02) - X(D.x0 - .02), Yy(zf - fresh * D.m) - Yy(zf)); } [[D.x0 - .23, 1], [D.x1 + .23, 1]].forEach(([c]) => { const gr = x.createLinearGradient(0, Yy(.13), 0, Yy(-.6)); gr.addColorStop(0, '#9A8A68'); gr.addColorStop(1, 'rgba(110,96,70,0)'); x.fillStyle = gr; x.beginPath(); x.moveTo(X(c - .08), Yy(.14)); x.lineTo(X(c + .08), Yy(.14)); x.lineTo(X(c + .34), Yy(-.6)); x.lineTo(X(c - .34), Yy(-.6)); x.fill(); }); x.restore(); tx.needsUpdate = true; };
      const col = (x, z, wet) => { const m = a.fbm(x * 14 + 3, z * 30 + x * 3, 3); return m; }; void col; const shapeTop = (zf, wet) => { for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = H(x, zf); P.setZ(i, z + (x > D.x0 && x < D.x1 ? .006 * Math.sin(y * 60) * (wet ? 0 : 1) : 0)); const m = a.noise(x * 30, y * 30) * .5 + a.noise(x * 90, y * 90) * .5, inn = x > D.x0 - .02 && x < D.x1 + .02, c = inn ? wet ? a.mixc([.26, .22, .14], [.36, .34, .20], m) : a.mixc([.20, .14, .09], [.36, .26, .16], m) : z > -.1 ? a.mixc([.46, .50, .26], [.66, .62, .38], m) : [.30, .27, .20]; for (let q = 0; q < 3; q++) C[i * 3 + q] = Math.pow(c[q], 2.2); } P.needsUpdate = true; top.attributes.color.needsUpdate = true; top.computeVertexNormals(); };
      const river = [[-D.w / 2, D.x0 - .345], [D.x1 + .345, D.w / 2]].map(([x0, x1]) => a.murk(K, [{ p: [[x0, -hw, 0], [x1, -hw, 0], [x1, hw, 0], [x0, hw, 0]], d: [0, 0, 0, 0], n: [0, 0, 1] }, { p: [[x0, -hw + .002, -.55], [x1, -hw + .002, -.55], [x1, -hw + .002, 0], [x0, -hw + .002, 0]], d: [1.4, 1.4, 0, 0], n: [0, -1, 0] }])); river.forEach(q => q.set(.22)); const pond = K.box([1, D.d * .995, 1], 'liquid', { at: [0, 0, 0], bevel: 0, order: 4, m: { color: '#5E8A8A', opacity: .55 } });
      /* the farmhouse, a tractor-wide road, a boat on the river */
      const hs = K.group({ at: [D.house, .18, 0] }); K.box([.40, .30, .26], 'plaster', { in: hs, at: [0, 0, .17], m: { color: '#F4EFE2' } }); K.extrude([[-.24, 0], [.24, 0], [0, .17]], .36, 'gloss', { in: hs, at: [0, .18, .30], rot: [Math.PI / 2, 0, 0], m: { color: '#9A4630', roughness: .7 } }); [[-.11, .19], [.11, .19]].forEach(([x, z]) => K.box([.075, .006, .10], 'plastic', { in: hs, at: [x, -.152, z], m: { color: '#3E5A72', roughness: .2 } })); K.box([.075, .008, .15], 'wood', { in: hs, at: [0, -.152, .115], m: { color: '#6E4A2E' } }); K.box([.05, .05, .16], 'stone', { in: hs, at: [.12, .06, .46] }); K.box([.46, .36, .045], 'stone', { in: hs, at: [0, 0, .020] }); [[-.18, -.13], [.18, -.13], [-.18, .13], [.18, .13]].forEach(([x, y]) => K.cyl(.012, .5, 'wood', { in: hs, at: [x, y, -.48] }));
      const bt = K.group({ at: [D.x0 - .62, .05, 0] }); K.extrude([[-.30, -.055], [.16, -.065], [.34, 0], [.16, .065], [-.30, .055]], .085, 'gloss', { in: bt, at: [0, 0, -.022], m: { color: '#F6F4EE' } }); K.extrude([[-.31, -.058], [.17, -.068], [.355, 0], [.17, .068], [-.31, .058]], .018, 'gloss', { in: bt, at: [0, 0, .014], m: { color: '#2F5F8A' } }); K.box([.22, .09, .085], 'plaster', { in: bt, at: [-.06, 0, .10] }); K.box([.10, .094, .035], 'plastic', { in: bt, at: [-.02, 0, .112], m: { color: '#2A3A48', roughness: .2 } }); K.cyl(.006, .20, 'steel', { in: bt, at: [-.12, 0, .14] }); bt.scale.setScalar(1.1);
      /* the marked post: its top is the old level of the ground */
      const post = K.group({ at: [D.mark, -.42, 0] }); K.box([.045, .045, 1.40], 'wood', { in: post, at: [0, 0, -.66], m: { color: '#EDE4CC' } }); const ps = K.screen(.044, 1.32, { in: post, at: [0, -.0235, -.62], rot: [Math.PI / 2, 0, 0], px: 96, lit: false }); ps.paint('m', (x, w, h) => { x.fillStyle = '#F6F1E0'; x.fillRect(0, 0, w, h); x.fillStyle = '#C2402E'; for (let m = 0; m < 10; m++) if (m % 2 === 0) x.fillRect(0, m * D.m / 1.32 * h + .04 / 1.32 * h, w * .34, D.m / 1.32 * h); x.fillStyle = '#1D232C'; x.font = '700 ' + w * .52 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let m = 1; m < 10; m++) x.fillText(m, w * .68, (m * D.m + .04) / 1.32 * h); }); K.box([.30, .012, .055], 'wood', { in: post, at: [0, -.03, .045], m: { color: '#4A3A28' } }); plate(K, .28, .046, [0, -.0375, .045], 'GROUND, YEAR 0', { in: post, bg: '#4A3A28', ink: '#FFF6DE' });
      /* the water gate in the right levee */
      const gt = K.group({ at: [D.gate, -.60, 0] }); [-.10, .10].forEach(x => K.box([.022, .03, .44], 'iron', { in: gt, at: [x, 0, .10] })); K.box([.24, .035, .025], 'iron', { in: gt, at: [0, 0, .32] }); const leaf = K.box([.18, .014, .20], 'gloss', { in: gt, at: [0, 0, .10], m: { color: '#C24A34' } }), rack = K.rod([0, 0, .18], [0, 0, .42], .007, 'steel', { in: gt }); void rack;
      const tu = a.many(K, 620, a.tuft(K, { n: 7, w: .022 }), { two: 1 }), tp = a.scatter(620, 1.92, D.d * .94, (x, y) => Math.abs(x - D.house) > .26 || y < .0, 4), corn = a.many(K, 520, a.tuft(K, { n: 6, w: .06 }), { two: 1 }), cp = []; for (let i = 0; i < 26; i++) for (let j = 0; j < 20; j++) cp.push([D.x0 + .12 + i * .072, -hw + .06 + j * .072]);
      const gas = [...Array(7)].map((_, i) => K.puffs(9, { at: [D.x0 + .2 + i * .27, -.3 + .1 * (i % 3), 0], spread: .10, rise: .42, size: .075, alpha: .30, color: '#E8E2D0', life: 4 })), M4 = D.m, sheep = K.swarm(1, .001, 'matt'); void sheep;
      const cal = K.meter('YEAR', { at: [-.12, -hw - .16, zB + .30], w: .36, h: .21 }); K.keep(face, 0, 0, 0);
      return s => {
        const q = s.v, t = s.ta || 0, zf = q.ground * M4, wet = s.p.wl >= 0 ? 1 : 0, wz = zf + Math.max(0, s.p.wl) * M4; if (Math.abs(zf - last) > .0025 || wet !== lastWet) { last = zf; lastWet = wet; paint(zf, q.fresh); shapeTop(zf, wet); } river.forEach(m => m.step(t)); hs.position.z = zf; bt.position.z = .01 + .008 * Math.sin(t * .9); bt.position.x = D.x0 - .66 + .10 * Math.sin(t * .12); bt.rotation.x = .02 * Math.sin(t * 1.1); pond.visible = wet > 0; pond.scale.set(D.x1 - D.x0 + .06, 1, Math.max(.004, wz - zf + .012)); pond.position.z = zf + (wz - zf) / 2;
        const nT = wet && s.p.tules ? 620 : 0; for (let i = 0; i < nT; i++) { const h = .22 + .10 * ((i * .618) % 1); tu.at(i, tp[i][0], tp[i][1], zf - .01, [h * .45, h * .45, h], null); tu.tint(i, ['#7FA03E', '#9AB454', '#6A8A34'][i % 3]); } tu.done(nT); const nc = wet ? 0 : 520; for (let i = 0; i < nc; i++) { const c = cp[i], on = Math.abs(c[0] - D.house) > .27 || Math.abs(c[1] - .18) > .24; corn.at(i, c[0], c[1], zf, on ? [.05, .05, .085] : 0); corn.tint(i, ['#6FA044', '#86B454'][i % 2]); } corn.done(nc);
        gas.forEach(p1 => { p1.position.z = zf + .02; p1.emit = clamp(q.lb / 45, 0, 1); p1.step(t); }); leaf.position.z = .10 + clamp(s.p.wl + 1, 0, 1.3) * .10; cal.show(fmt(q.t), '', '#BFE0F2');
      };
    }, { radius: 2.2, focus: [0, 0, -.3], light: [-.45, -.7, 1.15], frame: [[-1.72, -.80, -1.22], [1.72, .4, .42]], frameN: [[-1.52, -.80, -1.22], [1.52, .4, .44]], view: { theta: -Math.PI / 2, phi: .20 } });
    G.draw(g, S, sc, { bg: '#A9C8DA' });
    const N = nar(g), L = [], gz = .30 + clamp(p.wl + 1, 0, 1.3) * .10, zf = v.ground * D.m; G.handle(g, S, [D.gate, -.62, gz], 'gate', { r: N ? 12 : 14 }); L.push({ at: [D.gate, -.62, gz], text: p.wl < 0 ? 'drained ' + fmt(-p.wl * 100) + ' cm deep' : p.wl > 0 ? 'flooded ' + fmt(p.wl * 100) + ' cm deep' : 'water at the surface', sub: N ? '' : 'pull the gate up to let water in', side: 'r', r: 8 });
    L.push({ at: [D.mark, -.46, zf], text: Math.abs(v.ground) < .02 ? 'the ground has not moved' : 'ground ' + fmt(Math.abs(v.ground), 1) + ' m ' + (v.ground < 0 ? 'lower' : 'higher'), side: 'r', key: 1, colour: '#FFE08A' }); if (!N) L.push({ at: [D.x0 - .66, 0, .12], text: 'river', sub: 'its level never changes here', side: 't' }, { at: [-.75, -.75, zf - .25], text: 'peat: dead marsh plants', sub: 'thousands of years deep', side: 'b' });
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }

  /* ---------------- 4 · can a tree eat a fish ---------------- */
  /* two twin trees, one on each side of a stream; the wall keeps the salmon in the pool in front. The student does the bear's job */
  const STR = { tx: d => .50 + .62 * d / 100, ty: .04, wy: -.40, pool: [0, -.93, .02], sx: .95, sy: -1.14, full: 270 };
  const strMid = y => .05 * Math.sin(y * 1.7 + .6) + .62 * Math.pow(A().smooth(.5, 2.0, y), 2), strWd = y => .33 - .18 * A().smooth(-.55, -.30, y), side = k => k === 'L' ? -1 : 1;
  const strZ = (x, y) => { const a = A(), d = Math.abs(x - strMid(y)), w = strWd(y); return -.10 + a.smooth(w - .06, w + .07, d) * (.135 + .02 * a.fbm(x * 8, y * 8, 3)) + .55 * Math.pow(a.smooth(.35, 2.4, y), 1.4) * (.6 + .7 * a.fbm(x * 1.4, y * 1.4, 3)) * a.smooth(w, w + .5, d); };
  const LAY = [[-.13, -.12], [.12, -.15], [-.02, -.22], [.21, -.06]];
  /* where the finger's line of sight meets the ground */
  const floorAt = (S, x, y) => { const p = under(S, x, y, [0, -1.1, 0]), q = under(S, x, y, [0, .4, 0]), u = (p[2] - .02) / ((p[2] - q[2]) || 1e-6); return [clamp(p[0] + (q[0] - p[0]) * u, -1.5, 1.5), clamp(p[1] + (q[1] - p[1]) * u, -1.5, 1.2)]; };
  const footAt = (S, k) => [side(k) * STR.tx(S.p.bears ? S.p['dist' + k] : 10), STR.ty], inPool = q => Math.abs(q[0] - strMid(q[1])) < strWd(q[1]) + .02;
  const treeNear = (S, q) => ['L', 'R'].find(k => { const f = footAt(S, k); return Math.hypot(q[0] - f[0], (q[1] - f[1]) * .8) < .40; });
  function drawNitrogen(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, D = STR, ald = p.tree === 'alder', KS = ['L', 'R'];
    const sc = G.scene(S, 'nit2' + p.tree, K => {
      const T = K.T, r = a.rng(7), Z = strZ, mid = strMid; K.sky({ elevation: 34, azimuth: 205, clouds: .55, haze: .5, r: 60 }); K.sc.scene.fog = new T.Fog('#C4D6DC', 5.5, 13); a.ground(K, -.34, '#3F5A30', '#6E7A44');
      a.land(K, 4.6, 3.7, Z, (x, y, z) => { const m = a.fbm(x * 26, y * 26, 3), n = a.fbm(x * 5, y * 5, 4); return z < .022 ? a.mixc([.36, .34, .30], [.62, .58, .50], m) : a.mixc(a.mixc(a.hex('#4E6A34'), a.hex('#7C8A46'), n), a.hex('#4A3A26'), a.smooth(.55, .75, m) * .5).map(q => q * (.8 + .4 * m)); }, { nx: 210, at: [0, .25, 0], skirt: -.30 });
      const wat = a.murk(K, [{ p: [[-.75, -1.598, -.012], [1.2, -1.598, -.012], [1.2, 2.0, -.012], [-.75, 2.0, -.012]], d: [.1, .1, .1, .1], n: [0, 0, 1] }]); wat.set(.10);
      const free = (x, y) => Math.abs(x - mid(y)) > strWd(y) + .16 && (y > .78 || (Math.abs(x) > 1.55 && y > -.1)), nT = 330, tr = a.many(K, nT, a.spruce(K)), tp = a.scatter(nT, 4.4, 2.2, free, 5, [0, .95]), al = a.many(K, 40, a.broadleaf(K)), ap = a.scatter(40, 4.4, 1.0, (x, y) => free(x, y) && Math.abs(x) > .5, 9, [0, .45]);
      tp.forEach((q, i) => { const h = .42 + .26 * r(); tr.at(i, q[0], q[1], Z(q[0], q[1]) - .01, [h * .95, h * .95, h * 1.15]); tr.tint(i, ['#8FA488', '#A2B49A', '#7E967C'][i % 3]); }); tr.done(tp.length); ap.forEach((q, i) => { al.at(i, q[0], q[1], Z(q[0], q[1]) - .01, .20 + .10 * r()); al.tint(i, ['#8C9C70', '#A0AE84', '#7C8E64'][i % 3]); }); al.done(ap.length);
      const bush = a.many(K, 420, a.tuft(K, { n: 8, w: .09 }), { two: 1, cast: false }); let nb = 0; for (let i = 0; i < 1400 && nb < 420; i++) { const x = (r() - .5) * 4.4, y = -1.55 + 3 * r(); if (Math.abs(x - mid(y)) < strWd(y) + .09 || (Math.abs(y - D.ty + .1) < .28 && Math.abs(x) < 1.2) || (y < -.85 && Math.abs(Math.abs(x) - D.sx) < .30)) continue; bush.at(nb, x, y, Z(x, y) - .01, .04 + .05 * r()); bush.tint(nb++, ['#6E9A3E', '#88AE4C', '#557F34'][i % 3]); } bush.done(nb);
      const rocks = a.many(K, 90, a.cushion(K, 1), { m: { map: K.tex.stone() } }); for (let i = 0; i < 90; i++) { const y = -1.55 + 3.2 * r(), sd = i % 2 ? 1 : -1, x = mid(y) + sd * (strWd(y) + .02 + .06 * r()), z = .025 + .045 * r(); rocks.at(i, x, y, Z(x, y), [z * 1.3, z, z * .8]); rocks.tint(i, ['#B8B4AA', '#98948A', '#C8C2B4'][i % 3]); } rocks.done();
      /* the wall, with a gate for the day the bears come back */
      const w0 = K.group({ at: [mid(D.wy), D.wy, 0] }); [-1, 1].forEach(q => K.box([.24, .075, .26], 'stone', { in: w0, at: [q * .235, 0, .0] })); [-.125, .125].forEach(x => K.box([.035, .085, .36], 'stone', { in: w0, at: [x, 0, .04] })); const leaf = K.box([.225, .03, .22], 'wood', { in: w0, at: [0, 0, .0], m: { color: '#8A6A48' } });
      const fish = a.shoal(K, a.fish(K, 'sockeye'), 40), fp = [...Array(40)].map(() => [r(), r(), r()]), bears = a.herd(K, a.bear(K), 2, Object.assign({ rate: 6 }, a.NECK.bear)), bearF = a.herd(K, a.bear(K, { fish: 1 }), 2, Object.assign({ rate: 6 }, a.NECK.bear)), laid = a.many(K, 9, a.fish(K, 'sockeye')), Q = new T.Quaternion(), E = new T.Euler();
      const tree = k => {
        const hero = body(K, ald ? a.broadleaf(K) : a.spruce(K)), band = K.lathe([[.030, 0], [.036, 0], [.036, .024], [.030, .024]], 'gloss', { m: { color: '#FFD36B' } }), foot = K.group({ at: [0, 0, 0] }), th = a.threads(K, { box: [.56, .46, .03], at: [0, 0], seeds: 12, n: 500, len: .03, w: .0016, in: foot, z: .012, seed: k === 'L' ? 5 : 8, lit: .8 });
        /* a slice of the trunk, both to one scale, its rings to be read */
        const sl = K.group({ at: [side(k) * D.sx, D.sy, .10], rot: [-.36, 0, -side(k) * .12] }); K.cyl(.265, .06, 'wood', { in: sl, at: [0, .062, 0], dir: [0, -1, 0], m: { color: '#5A4230', roughness: 1 } }); const face = K.screen(.51, .51, { in: sl, at: [0, -.004, 0], rot: [Math.PI / 2, 0, 0], px: 700, lit: false, clear: true }); K.box([.26, .12, .05], 'wood', { at: [side(k) * D.sx, D.sy + .03, .045] }); K.keep(sl, .54, .06, .54);
        const red = K.swarm(70, .0085, 'gloss', { cast: false, m: { color: '#FF4A34', emissive: '#C82010', emissiveIntensity: .7 } });
        return (s, q, t) => {
          const [x, y] = footAt(s, k), z0 = Z(x, y), w = Math.pow(q.across / 295, .8), n = q.gets, on = s.ts > 0, tall = 1 + .16 * (q.across / 295 - 1);
          hero.position.set(x, y, z0 - .01); hero.scale.set(.64 * w, .64 * w, (ald ? .66 : .88) * tall); band.position.set(x, y, z0 + .05); band.scale.set(w * (ald ? .9 : .6), w * (ald ? .9 : .6), 1);
          foot.position.set(x, y - .10, z0); th.visible = on && n > 0; th.grow(clamp(s.ts / 6, 0, 1) * clamp(.35 + n * .16, 0, 1));
          const nr = on ? Math.round(70 * clamp(q.soil, 0, 1.05) / 1.05) : 0; for (let i = 0; i < 70; i++) { const u = (t * .16 + i / 70 * 7.3) % 1, L0 = LAY[i % 4], f = Math.min(1, u / .45), h = Math.max(0, (u - .45) / .55), an = i * 2.4 + h * 2, R = (.030 + .15 * Math.sin(Math.PI * Math.min(1, h * 1.1 + .1)) * (h > 0 ? 1 : 0)) * w; const X = x + (u < .45 ? L0[0] * (1 - f) : Math.cos(an) * R), Y = y + (u < .45 ? L0[1] * (1 - f) - .03 * f : Math.sin(an) * R - .02); red.at(i, X, Y, u < .45 ? Z(X, Y) + .012 : z0 + .02 + h * .55 * tall, i < nr ? 1 : 0); } red.done();
          const tot = q.across / 2, sq = tot / D.full; sl.scale.setScalar(sq); sl.position.z = .065 + .265 * sq;
          face.paint(q.rings.length + '|' + Math.round(q.across), (x, w) => { const R = w / 2, k = (R - 4) / Math.max(tot, 60); x.fillStyle = '#6A4C34'; x.beginPath(); x.arc(R, R, R - 1, 0, TAU); x.fill(); let rr = tot; const rg = q.rings; for (let i = rg.length - 1; i >= 0; i--) { const now = i >= q.ringsBefore; x.beginPath(); x.arc(R, R, Math.max(.5, rr * k), 0, TAU); x.fillStyle = now ? '#F4D49A' : '#D39A62'; x.fill(); x.strokeStyle = now ? '#A0622E' : '#8A5630'; x.lineWidth = clamp(rg[i] * k * .28, .7, 3); x.stroke(); rr -= rg[i]; } x.beginPath(); x.arc(R, R, Math.max(1, rr * k), 0, TAU); x.fillStyle = '#C8945E'; x.fill(); if (rg.length > q.ringsBefore) { let b = tot; for (let i = rg.length - 1; i >= q.ringsBefore; i--) b -= rg[i]; x.strokeStyle = '#2F7FE0'; x.lineWidth = 7; x.beginPath(); x.arc(R, R, b * k, 0, TAU); x.stroke(); } });
        };
      };
      const two = { L: tree('L'), R: tree('R') };
      const lens = K.group({ at: [mid(D.wy), D.wy - .02, .46], rot: [-.35, 0, 0], scale: .85 }); K.lathe([[.245, 0], [.275, 0], [.28, .02], [.272, .042], [.25, .042], [.245, .03]], 'brass', { in: lens, rot: [Math.PI / 2, 0, 0] }); const lz = K.screen(.50, .50, { in: lens, at: [0, -.012, 0], rot: [Math.PI / 2, 0, 0], px: 640, clear: true }); K.cyl(.014, .16, 'brass', { in: lens, at: [0, .02, -.34] }); K.keep(lens, .56, .06, .56);
      const paintLens = (t, alder) => lz.paint(Math.floor(t * 6) + '|' + alder, (x, w) => { const R = w / 2, q = a.rng(5); x.beginPath(); x.arc(R, R, R - 1, 0, TAU); x.clip(); const gr = x.createLinearGradient(0, 0, 0, w); gr.addColorStop(0, '#0E2236'); gr.addColorStop(1, '#17344A'); x.fillStyle = gr; x.fillRect(0, 0, w, w); const ball = (X, Y, r1, c) => { const g2 = x.createRadialGradient(X - r1 * .3, Y - r1 * .35, r1 * .1, X, Y, r1); g2.addColorStop(0, '#FFFFFF'); g2.addColorStop(.25, c); g2.addColorStop(1, 'rgba(10,20,40,1)'); x.fillStyle = g2; x.beginPath(); x.arc(X, Y, r1, 0, TAU); x.fill(); }; const top = alder ? w * .54 : w; for (let i = 0; i < (alder ? 16 : 27); i++) { const o = i % 5 === 4, sp = 26 + 40 * q(), X = ((q() * w + t * sp * (i % 2 ? 1 : -1)) % w + w) % w, Y = 30 + q() * (top - 60), an = t * (1 + q()) + i, r1 = o ? 13 : 15, c = o ? '#E8604A' : '#5AA0F0', dx = Math.cos(an) * r1 * .72, dy = Math.sin(an) * r1 * .72; ball(X - dx, Y - dy, r1, c); ball(X + dx, Y + dy, r1, c); } if (alder) { x.fillStyle = '#4A3320'; x.fillRect(0, w * .60, w, w * .4); x.strokeStyle = '#C8A070'; x.lineWidth = 16; x.beginPath(); x.moveTo(0, w * .74); x.bezierCurveTo(w * .3, w * .66, w * .6, w * .86, w, w * .74); x.stroke(); [[.28, .74], [.52, .80], [.74, .78]].forEach(([u, k], j) => { x.fillStyle = '#D88A5A'; for (let i = 0; i < 7; i++) { x.beginPath(); x.arc(u * w + Math.cos(i) * 22, k * w + Math.sin(i) * 18, 20, 0, TAU); x.fill(); } const f = (t * .35 + j / 3) % 1; if (f < .5) { ball(u * w - 10, w * (.56 + .18 * f * 2), 12, '#5AA0F0'); ball(u * w + 10, w * (.56 + .18 * f * 2), 12, '#5AA0F0'); } else { const e = (f - .5) * 2; ball(u * w - 14 - 50 * e, w * (.74 + .08 * e), 12, '#8FD0FF'); ball(u * w + 14 + 50 * e, w * (.76 + .08 * e), 12, '#8FD0FF'); } }); } });
      return s => {
        const q = s.v, t = s.ta || 0, back = s.p.bears, hold = s.hold; two.L(s, q.L, t); two.R(s, q.R, t); wat.step(t); leaf.position.z = back ? .26 : 0;
        const inP = back ? 40 : 24 - (hold ? 1 : 0); for (let i = 0; i < 40; i++) { const f = fp[i]; let x, y, h; if (back) { const u = (f[0] + t * .03 * (1 + f[1])) % 1; y = -1.5 + 2.6 * u; x = mid(y) + (f[2] - .5) * 1.1 * (strWd(y) - .05); h = Math.PI / 2 - .10 * Math.cos(y * 1.7); } else { const w = (i % 2 ? 1 : -1) * (t * (.16 + .16 * f[0]) + f[1] * 9), R = .35 + .65 * Math.sqrt(f[2]); x = mid(-.95) + Math.cos(w) * .24 * R; y = -1.0 + Math.sin(w) * .40 * R; h = Math.atan2(Math.cos(w) * .40, -Math.sin(w) * .24) + (i % 2 ? 0 : Math.PI); } fish.put(i, x, y, -.012 + .010 * Math.sin(t * 2 + i), h, i < inP ? .165 : 0); } fish.done(); fish.tick(t);
        /* fish on the ground, and the one in the student's hand */
        KS.forEach((k, j) => { const [x, y] = footAt(s, k), n = back ? 0 : s.p['f' + k.toLowerCase()] - (hold && hold.from === k ? 1 : 0); for (let i = 0; i < 4; i++) { const X = x + LAY[i][0] * (j ? -1 : 1), Y = y + LAY[i][1]; E.set(1.45, 0, i * 2.1 + j); Q.setFromEuler(E); laid.at(j * 4 + i, X, Y, Z(X, Y) + .018, i < n ? .165 : 0, Q); } });
        if (hold) { E.set(.9, .15 * Math.sin(t * 9), .5); Q.setFromEuler(E); laid.at(8, hold.at[0], hold.at[1], Math.max(0, Z(hold.at[0], hold.at[1])) + .13, .185, Q); } else laid.at(8, 0, 0, -3, 0); laid.done();
        for (let i = 0; i < 2; i++) { const sd = i ? 1 : -1, fx = footAt(s, i ? 'R' : 'L')[0]; if (!back) { const x = mid(.18) + sd * .36, y = .34; bears.put(i, x, y, Z(x, y), -Math.PI / 2 - sd * .5, i ? 0 : .21, 0, 0); bearF.put(i, 0, 0, -3, 0, 0, 0, 0); continue; } const u = (t * .06 + i * .5) % 1, out = u < .5, kk = out ? u * 2 : 2 - u * 2, x1 = mid(-.1) + sd * (strWd(-.1) + .03), x = x1 + (fx - sd * .12 - x1) * kk, y = -.12 + .10 * Math.sin(kk * 3), hd = out === (sd > 0) ? 0 : Math.PI, wk = kk > .94 || kk < .04 ? 0 : 1; bears.put(i, x, y, Z(x, y), hd, out ? 0 : .175, wk, kk < .06 ? 1 : 0); bearF.put(i, x, y, Z(x, y), hd, out ? .175 : 0, wk, 0); } bears.done(); bearF.done(); bears.tick(t); bearF.tick(t);
        lens.visible = q.done; if (q.done) paintLens(t, ald);
      };
    }, { radius: 2.2, focus: [0, -.4, .15], light: [-.5, -.6, 1.1], frame: [[-1.22, -1.46, .02], [1.22, .2, .74]], frameN: [[-1.24, -1.46, -.02], [1.24, .2, .80]], view: { theta: -Math.PI / 2, phi: .44 } });
    G.draw(g, S, sc, { bg: '#C4D6DC' });
    const N = nar(g), L = [], foot = KS.map(k => { const [x, y] = footAt(S, k); return [x, y - .05, strZ(x, y) + .05]; });
    if (!p.bears) { if (S.hold) { const h = S.hold.at; G.handle(g, S, [h[0], h[1], .13], 'fish', { r: 13 }); } else { G.handle(g, S, D.pool, 'fish', { r: N ? 13 : 15 }); KS.forEach((k, j) => { if (p['f' + k.toLowerCase()] > 0) G.handle(g, S, foot[j], 'lay' + k, { r: N ? 11 : 12 }); }); } }
    else KS.forEach((k, j) => G.handle(g, S, foot[j], 'far' + k, { r: N ? 11 : 13 }));
    KS.forEach((k, j) => { const n = p['f' + k.toLowerCase()], q = v[k], tx = p.bears ? fmt(p['dist' + k]) + ' m from the water' : n ? fmt(n) + ' salmon a year' : 'no salmon'; L.push({ at: foot[j], text: tx, sub: N ? '' : p.bears ? 'drag the tree nearer or farther' : n ? 'drag one off to take it back' : j ? 'the right tree' : 'the left tree', side: k === 'L' ? 'l' : 'r', r: 11, key: 1, colour: n || p.bears ? '#FFE08A' : undefined });
      L.push({ at: [side(k) * D.sx, D.sy - .02, .07], text: ald ? (v.done ? (N ? 'no difference' : 'both grew alike') : N ? 'slice' : 'a slice of this alder') : fmt(q.across / 10) + ' cm thick', sub: N ? '' : S.ts > 0 ? 'blue ring: where you began' : 'a slice of the trunk', side: 'b', r: 4, key: 1 }); });
    if (!p.bears && !S.hold) L.push({ at: D.pool, text: N ? 'salmon' : 'salmon in the pool', sub: N ? '' : 'carry one to a tree', side: 'b', r: 13, colour: '#FFB3A4', key: 1 });
    if (S.note && S.ta - S.note.t < 3.2 && !(S.ta > .3 && !S.note.t)) L.push({ at: S.note.at, text: S.note.text, side: 't', colour: '#FFE08A', key: 1 });
    if (v.done) L.push({ at: [strMid(D.wy), D.wy, .70], text: ald ? 'roots, magnified' : 'the air, magnified', sub: N ? '' : ald ? 'bacteria in the knobs split the pairs' : 'nitrogen in pairs: no spruce can use it', side: 't' }); else if (!N) L.push(p.bears ? { at: [strMid(D.wy), D.wy, .30], text: 'the gate is open', sub: 'salmon and bears are back', side: 't' } : { at: [strMid(.18) - .34, .34, .27], text: 'a bear with nothing to carry', sub: 'the wall stops the salmon', side: 't' });
    G.labels(g, S, L); kit().header(g, a.headline(g, v.head), v.sub);
  }

  /* ---------------- 5 · eight people, one sealed world ---------------- */
  const BIO = { x0: -1.62, x1: 1.24, d: .58, soil: -.16 };
  function drawTogether(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, B = BIO;
    const sc = G.scene(S, 'bio' + p.painted + nar(g), K => {
      const N = nar(g), T = K.T, r = a.rng(8), D = B.d; const sky = K.sky({ elevation: 16, azimuth: 235, clouds: .25, haze: .7, r: 60 }); void sky; const Zg = (x, y) => { const f = a.smooth(1.0, 2.6, Math.hypot(x * .62, y)); return -.02 + f * (.10 * a.fbm(x * 1.5, y * 1.5, 3) + (y > 1.4 ? .75 * a.smooth(1.6, 5.4, y) * Math.pow(a.fbm(x * .7 + 4, y * .6, 4), 1.5) * 1.6 : 0)); };
      a.land(K, 14, 11, (x, y) => y < -D - .02 && y > -2.3 && Math.abs(x) < 2.3 ? -.42 * a.smooth(-D - .02, -D - .06, y) * 0 + Zg(x, y) : Zg(x, y), (x, y, z) => { const m = a.fbm(x * 6, y * 6, 4), n = a.fbm(x * 20, y * 20, 3); return a.mixc(a.hex('#C99A66'), a.hex('#A8744A'), m).map(q => q * (.82 + .36 * n)); }, { nx: 170, at: [0, 4.88, 0] }); K.box([4.3, .62, .05], 'plaster', { at: [-.10, -.95, -.385], m: { color: '#C4B49C' } });
      a.ground(K, -.425, '#C99A66', '#A8744A'); const cac = a.many(K, 40, a.tuft(K, { n: 7, w: .12 }), { two: 1 }); for (let i = 0; i < 40; i++) { const x = (r() - .5) * 8, y = 1.2 + r() * 3; cac.at(i, x, y, Zg(x, y) - .01, .06 + .08 * r()); cac.tint(i, '#7E8A50'); } cac.done();
      /* base: concrete tray, soil, a small sea */
      const cc = p.painted ? '#5F8FB0' : '#B9B4A8'; K.box([B.x1 - B.x0 + .10, .05, .62], 'plaster', { at: [(B.x0 + B.x1) / 2, D + .03, -.02], m: { color: cc } }); K.box([B.x1 - B.x0 + .10, D * 2 + .10, .05], 'plaster', { at: [(B.x0 + B.x1) / 2, 0, -.36], m: { color: cc } }); [B.x0 - .025, B.x1 + .025].forEach(x => K.box([.05, D * 2 + .06, .40], 'plaster', { at: [x, 0, -.16], m: { color: cc } }));
      const soil = K.box([1.62, D * 2, 1], 'soil', { at: [-.78, 0, -.2], bevel: 0 }), soil2 = K.box([.66, D * 2, 1], 'soil', { at: [.88, 0, -.2], bevel: 0 }), sand = K.box([.50, D * 2, .10], 'matt', { at: [.29, 0, -.29], bevel: 0, m: { color: '#D8C898' } }), sea = a.murk(K, [{ p: [[.04, -D, -.05], [.54, -D, -.05], [.54, D, -.05], [.04, D, -.05]], d: [0, 0, 0, 0], n: [0, 0, 1] }, { p: [[.04, -D - .001, -.24], [.54, -D - .001, -.24], [.54, -D - .001, -.05], [.04, -D - .001, -.05]], d: [.6, .6, 0, 0], n: [0, -1, 0] }]); void sand; sea.set(.05);
      /* the space frame: a stepped glass pyramid, a long vault, a white house for the crew */
      const seg = [], pane = (pts) => { const g1 = new T.BufferGeometry(); g1.setAttribute('position', new T.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap(i => pts[i]), 3)); g1.computeVertexNormals(); K.mesh(g1, 'glass', { cast: false, order: 6, m: { opacity: .10, color: '#CFE8F0', side: T.DoubleSide, userData: { rim: .35 } } }); }, wall = (A1, B1, C1, D1, nu, nv) => { pane([A1, B1, C1, D1]); const at = (u, w) => [0, 1, 2].map(k => (A1[k] * (1 - u) + B1[k] * u) * (1 - w) + (D1[k] * (1 - u) + C1[k] * u) * w); for (let i = 0; i <= nu; i++) for (let j = 0; j < nv; j++) seg.push([at(i / nu, j / nv), at(i / nu, (j + 1) / nv)]); for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) seg.push([at(i / nu, j / nv), at((i + 1) / nu, j / nv)]); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) seg.push((i + j) % 2 ? [at(i / nu, j / nv), at((i + 1) / nu, (j + 1) / nv)] : [at((i + 1) / nu, j / nv), at(i / nu, (j + 1) / nv)]); };
      const steps = [[0, .0, .34], [.10, .34, .62], [.22, .62, .88], [.34, .88, 1.12]], cx = -1.10, hw = .52; steps.forEach(([ins, z0, z1], i) => { const x0 = cx - hw + ins, x1 = cx + hw - ins, y0 = -D + ins, y1 = D - ins; wall([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], 8 - i * 2, 2); wall([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1], 6 - i, 2); wall([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], 6 - i, 2); const nx = steps[i + 1] ? steps[i + 1][0] : .52; if (i < 3) { wall([x0, y1, z1], [x1, y1, z1], [cx + hw - nx, D - nx, z1], [cx - hw + nx, D - nx, z1], 8 - i * 2, 1); } else wall([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], 3, 3); });
      const vx0 = cx + hw, vx1 = 1.24, nv = 9, arc = k => { const w = k / nv * Math.PI; return [D * Math.cos(w), .0 + .52 * Math.sin(w)]; }; for (let k = 0; k < nv; k++) { const [y0, z0] = arc(k), [y1, z1] = arc(k + 1); if (y1 < -D * .62) continue; wall([vx0, y0, z0], [vx1, y0, z0], [vx1, y1, z1], [vx0, y1, z1], 14, 1); }
      a.struts(K, seg, .0042, { cast: false });
      const hs = K.group({ at: [1.62, .10, 0] }); K.cyl(.26, .46, 'plaster', { in: hs, at: [0, 0, -.02], m: { color: '#F6F5F0' } }); K.sphere(.26, 'plaster', { in: hs, at: [0, 0, .44], m: { color: '#F6F5F0' } }); K.cyl(.12, .22, 'plaster', { in: hs, at: [0, 0, .62], m: { color: '#F6F5F0' } }); K.sphere(.12, 'plaster', { in: hs, at: [0, 0, .84], m: { color: '#F6F5F0' } }); for (let i = 0; i < 7; i++) { const w = -2.6 + i * .34; K.box([.07, .01, .10], 'glow', { in: hs, at: [Math.cos(w) * .262, Math.sin(w) * .262, .26], rot: [0, 0, w + Math.PI / 2], cast: false, m: { color: '#FFDFA0' } }); }
      const ct = K.group({ at: [-2.02, .25, 0] }); K.lathe([[.18, -.02], [.14, .16], [.13, .30], [.155, .44], [.145, .44], [.12, .30], [.13, .16], [.16, -.02]], 'plaster', { in: ct, m: { color: '#D8D4CA', side: T.DoubleSide } }); const steam = K.puffs(16, { at: [-2.02, .25, .44], spread: .09, rise: .55, size: .16, alpha: .42, color: '#FFE4C8', life: 4 });
      const nP = 200, wood = a.many(K, 70, a.broadleaf(K)), wq = a.scatter(70, 1.5, D * 1.8, () => true, 4, [-.80, 0]), gr = a.many(K, nP, a.tuft(K, { n: 8, w: .07 }), { two: 1 }), gq = a.scatter(nP, 2.5, D * 1.85, (x, y) => (x < .0 || x > .56) && (x < .62 || Math.abs(y) > .16 || x > 1.1 || x < .72), 6, [-.2, 0]);
      const crew = a.many(K, 8, a.person(K)), Q = new T.Quaternion(), Z1 = new T.Vector3(0, 0, 1); for (let i = 0; i < 8; i++) { const sd = i < 4 ? -1 : 1, x = .72 + (i % 4) * .095; Q.setFromAxisAngle(Z1, sd < 0 ? Math.PI / 2 : -Math.PI / 2); crew.at(i, x, -.02 + sd * .11, -.055, .19, Q); crew.tint(i, i % 2 ? '#C2402E' : '#3A5E9A'); } crew.done(); K.box([.42, .10, .012], 'wood', { at: [.86, -.02, .035] }); [[.68, -.02], [1.04, -.02]].forEach(([x, y]) => K.box([.02, .08, .09], 'wood', { at: [x, y, -.012] })); K.lamp('#FFD9A0', .16, { at: [.86, -.05, .34] }); K.lamp('#FFE6B8', .30, { at: [-1.0, -.1, .8] }); K.lamp('#FFE6B8', .2, { at: [-.2, -.1, .42] });
      const h2 = [...Array(400)].map(() => [r(), r(), r()]), spots = { air: (i, t) => { const h = h2[i], x = B.x0 + .06 + h[0] * (B.x1 - B.x0 - .1), w = t * .3 + h[1] * 9, hi = x < cx + hw ? .85 * (1 - .9 * Math.abs(x - cx) / hw * .8) : .40; return [x + .05 * Math.sin(w), (h[1] - .5) * D * 1.2 + .05 * Math.cos(w * .8), .04 + h[2] * hi]; }, plants: i => { const q = wq[i % wq.length], h = h2[i]; return [q[0] + (h[0] - .5) * .14, q[1] + (h[1] - .5) * .14, SZ + .12 + h[2] * .14]; }, leaves: i => { const h = h2[i]; return [-1.55 + h[0] * 1.5, (h[1] - .5) * D * 1.8, SZ + .012]; }, compost: i => { const h = h2[i]; return [-1.56 + h[0] * 1.54, -D - .006 - .004 * h[1], -.33 + (SZ + .32) * (.08 + .84 * h[2])]; }, concrete: i => { const h = h2[i]; return i % 3 ? [B.x0 + h[0] * (B.x1 - B.x0), D + .002, -.05 + .30 * h[2] - .02] : [B.x0 + h[0] * (B.x1 - B.x0), -D - .052, -.375 + .03 * h[2]]; } }; let SZ = -.05; const at = atoms(K, 200, .0135);
      const inA = [0, 1, 2].map(() => K.arrow('#FFD34A', .014)), outA = [0, 1].map(() => K.arrow('#FF8A3C', .014)), mO = K.meter('OXYGEN', { at: [N ? -1.05 : -1.28, -.98, -.36], w: N ? .60 : .42, h: N ? .34 : .24 }), mM = K.meter(N ? 'MONTH' : 'MATTER INSIDE', { at: [N ? -.35 : -.72, -.98, -.36], w: N ? .60 : .42, h: N ? .34 : .24 }), breath = K.puffs(26, { at: [-.78, -.05, SZ + .05], spread: 1.1, rise: .26, size: .085, alpha: .42, color: '#FFB878', life: 3 }), mL = K.meter('LIGHT IN', { at: [.36, -.98, -.36], w: .42, h: .24 }), mW = K.meter('WARMTH OUT', { at: [.92, -.98, -.36], w: .42, h: .24 });
      return s => {
        const q = s.v, t = s.ta || 0, dp1 = .10 + .20 * s.p.compost; SZ = -.335 + dp1; [soil, soil2].forEach(m => { m.scale.z = dp1; m.position.z = -.335 + dp1 / 2; }); sea.step(t);
        const nt = Math.round(70 * s.p.plants), k = clamp(q.green, .25, 1.15); for (let i = 0; i < 70; i++) { const w = wq[i]; if (!w) continue; wood.at(i, w[0], w[1], SZ - .01, i < nt ? (.24 + .22 * ((i * .618) % 1)) * k * (w[0] < -.6 ? 1.25 : .8) : 0); wood.tint(i, q.temp > 40 ? '#C8A060' : ['#E8F4C8', '#FFFFFF', '#D0E4A8'][i % 3]); } wood.done(); const ng = Math.round(gq.length * s.p.plants); for (let i = 0; i < gq.length; i++) { const w = gq[i]; gr.at(i, w[0], w[1], SZ - .006, i < ng ? .07 + .07 * ((i * .618) % 1) : 0); gr.tint(i, q.temp > 40 ? '#D8B068' : ['#7AAE48', '#94C05A', '#5E9438'][i % 3]); } gr.done();
        at.place(q.atoms, spots, t, { air: '#FFE48A', plants: '#8FE05A', leaves: '#D08A3A', compost: '#B07A3A', concrete: '#F0F4F8' });
        const L = q.lightNow, W = q.warmNow, pu = .5 + .5 * Math.sin(t * 2); inA.forEach((m, i) => { const x = -1.35 + i * .95, f = (t * .5 + i * .3) % 1; void f; m.set([x - .20, -.1, 1.42 + .03 * pu], [x, -.05, 1.42 - .42 * L]); }); outA.forEach((m, i) => { m.set([-2.02 + i * .10 - .05, .2, .52], [-2.02 + i * .10 - .05, .2, .52 + .55 * W + .001]); }); steam.emit = W; steam.step(t);
        mO.show(q.oxygen.toFixed(1), '%', q.oxygen < 17 ? '#FF8E7A' : '#9FD4FF'); N ? mM.show(q.t.toFixed(0), '', '#BFE0F2') : mM.show('100', '%', '#FFE08A'); mL.visible = mW.visible = !N || !s.p.cooling; breath.position.z = SZ + .05; breath.emit = s.p.compost * clamp(q.oxygen / 21, 0, 1); breath.step(t); mL.show(fmt(q.lightIn), '', '#FFD34A'); mW.show(fmt(q.warmthOut), '', '#FF9A5C');
      };
    }, { radius: 2.4, focus: [0, 0, .2], light: [-.6, -.5, .8], key: 1.6, env: .42, frame: [[-2.10, -1.12, -.38], [1.86, .4, 1.20]], frameN: [[-1.72, -1.12, -.38], [1.66, .4, 1.25]], view: { theta: -Math.PI / 2, phi: .22 } });
    G.draw(g, S, sc, { bg: '#D8B898' });
    const N = nar(g), L = [], cz = -.335 + .10 + .20 * p.compost; G.handle(g, S, [-.40, -B.d - .01, cz], 'compost', { r: N ? 12 : 14 }); L.push({ at: [-.40, -B.d - .01, cz], text: 'compost: ' + fmt(p.compost * 100) + ' % of the real load', sub: N ? '' : 'pull up for richer soil', side: 'r', r: 8 }); G.handle(g, S, [-1.10, -.1, 1.18], 'cloud', { r: N ? 11 : 13 }); L.push({ at: [-1.10, -.1, 1.18], text: p.cloud > 0 ? 'cloud takes ' + fmt(p.cloud * 100) + ' % of the light' : 'clear sky', side: 'r', r: 8 });
    if (!N) L.push({ at: [.70, B.d, .10], text: p.painted ? 'painted concrete' : 'bare concrete', sub: 'white atoms: taken up by it', side: 't' }, { at: [1.62, -.1, .40], text: 'eight people', sub: 'one airlock, shut', side: 'r' }, ...(p.compost > .25 && S.ts > .5 ? [{ at: [-1.35, -.3, cz + .10], text: 'the soil breathes', sub: 'decomposers use up the oxygen', side: 'l' }] : [])); G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }
  const DRAW = { cycling: drawCycling, decomposers: drawDecomposers, carbon: drawCarbon, nitrogen: drawNitrogen, together: drawTogether };
  /* ============================================================
     THE LAB — set-ups, settings, the clock
     ============================================================ */
  const f0 = v => (+v).toLocaleString('en', { maximumFractionDigits: 0 }), f1 = v => (+v).toLocaleString('en', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  const SETUPS = [
    { value: 'cycling', label: 'Corked since 1972', teaches: ['D3.1'] },
    { value: 'decomposers', label: 'Who eats a dead leaf?', teaches: ['D3.2'] },
    { value: 'carbon', label: 'The farm behind the levee', teaches: ['D3.3'] },
    { value: 'nitrogen', label: 'Can a tree eat a fish?', teaches: ['D3.4'] },
    { value: 'together', label: 'Eight people, one sealed world', teaches: ['D3.5'] }
  ];
  const BASE = { setup: 'cycling', corkL: true, corkR: true, livL: true, livR: false, light: 1, water: 300, bag: 'coarse', damp: .7, warm: 10, baked: false, hood: 2, months: 6, wl: -1, tules: false, years: 100, fl: 0, fr: 0, bears: false, tree: 'spruce', distL: 10, distR: 10, nyears: 50, compost: 1, plants: 1, cloud: 0, painted: false, cooling: true };
  const preset = o => Object.assign({}, BASE, o);
  const cycP = (p, k) => ({ cork: !!p['cork' + k], living: !!p['liv' + k], light: p.light, water: p.water, seed: 3 }), HOLES = ['none', 'fine', 'coarse'], decP = (p, b) => b ? { holes: 'coarse', baked: false, damp: .7, warm: 10 } : { holes: p.bag, baked: p.baked, damp: p.damp, warm: p.warm }, carP = p => ({ water: p.wl, tules: p.tules }), nitP = (p, k) => ({ salmon: p.bears ? 1 : 0, bears: true, tree: p.tree, dist: p.bears ? p['dist' + k] : 10, hand: p.bears ? 0 : p['f' + k.toLowerCase()], start: 295 }), togP = p => ({ compost: p.compost, plants: p.plants, cloud: p.cloud, painted: p.painted, cooling: p.cooling });
  /* ---------------- predictions ---------------- */
  const twinAnswer = p => { const a = cycAfter(cycP(p, 'L'), 10).balance, b = cycAfter(cycP(p, 'R'), 10).balance; return Math.abs(a - b) < 1 ? 'same' : a > b ? 'L' : 'R'; };
  const soilSay = (p, k) => (p['liv' + k] ? 'living soil' : 'soil baked until nothing in it lives') + ', cork <b>' + (p['cork' + k] ? 'in' : 'out') + '</b>';
  function cycWhy(p) {
    const L = cycAfter(cycP(p, 'L'), 10), Rr = cycAfter(cycP(p, 'R'), 10), g = 'Left: a plant of ' + f0(L.plant) + ' g, balance ' + f1(L.balance) + ' g. Right: a plant of ' + f0(Rr.plant) + ' g, balance ' + f1(Rr.balance) + ' g. ', open = ['L', 'R'].filter(k => !p['cork' + k]);
    if (open.length) return g + (open.length === 2 ? 'With both corks out, water dried off into the room from both.' : 'With its cork out, the ' + (open[0] === 'L' ? 'left' : 'right') + ' bottle lost water into the room. Out of the corked one nothing can leave.');
    return g + (Math.abs(L.plant - Rr.plant) > 20 ? 'One plant is many times heavier, yet not one gram was added: it is built from air, water and soil that were already inside. ' : 'Nothing came in and nothing went out. ') + (p.livL !== p.livR ? 'In baked soil nothing hands the atoms of dead leaves back to the plant, so it ran short.' : '');
  }
  const decLR = p => [0, 1].map(b => decLostAt(decP(p, b), p.months)), decTwin = p => { const [a, b] = decLR(p); return a < .05 ? 'none' : a < b - .3 ? 'less' : a > b + .3 ? 'more' : 'same'; };
  /* what the student has done to the left bag, in words */
  const decSay = p => { const w = []; if (p.bag === 'fine') w.push('a <b>fine net</b> keeps worms and insects out'); if (p.bag === 'none') w.push('the bag is <b>sealed</b>'); if (p.baked) w.push('the leaves were <b>baked</b> until nothing on them lived'); if (p.warm <= 0) w.push('it is <b>frozen</b>'); else if (p.warm !== 10) w.push('it is kept at <b>' + f0(p.warm) + ' °C</b>'); if (p.damp < .1) w.push('it stays <b>bone dry</b>'); else if (Math.abs(p.damp - .7) > .01) w.push('it is <b>' + f0(p.damp * 100) + ' % damp</b>'); return w.length > 1 ? w.slice(0, -1).join(', ') + ' and ' + w[w.length - 1] : w[0] || ''; };
  function decWhy(p) {
    const [a, b] = decLR(p), k = decTwin(p), w = decWho(decP(p, 0)), t = 'Left: ' + f1(a) + ' g gone. Right: ' + f1(b) + ' g. ';
    if (k === 'none') return t + (!w.tiny ? 'No decomposer was in the bag and none could get in. A dead leaf does not rot by itself.' : p.warm <= 0 ? 'Decomposers are alive, and they stop when it is frozen.' : 'Decomposers are alive, and without water they stop.');
    if (p.baked && k === 'same') return t + 'Baking killed what lived on the leaves, but fungi, bacteria and worms moved in again from the ground.';
    if (k === 'less') return t + (!w.animals ? 'Worms and insects could not get in to tear the leaves up. ' + (p.bag === 'none' ? 'The bacteria and fungi already on the leaves worked alone.' : 'Fungi and bacteria worked alone.') : p.warm < 10 ? 'In the cold, decomposers work slowly.' : 'Decomposers work best when it is damp, not dry and not soaked.');
    if (k === 'more') return t + 'Warm and damp: decomposers work faster.';
    return t + (decSay(p) ? 'The two changes balance.' : 'Both bags were treated alike.') + ' What is gone went mostly into the air as carbon dioxide.';
  }
  const carWhy = p => { const d = carChange(carP(p), p.years); if (p.wl < 0) return 'The field sank ' + f1(-d) + ' m. Drained peat lets air in, and decomposers turn it into carbon dioxide. That is about half of it. Pressing, burning and wind took the rest.' + (p.years >= 100 && d < -1.5 ? ' <b>Now farm for 100 years and lose less than 1.5 m.</b>' : ''); return p.tules ? 'The field rose ' + (d < .5 ? f0(d * 100) + ' cm' : f1(d) + ' m') + '. Under water there is little air, so dead tules hardly rot. They pile up and store carbon.' : 'The ground stayed. Under water it hardly rots, but without tules nothing new is added.'; };
  const NITEND = {}, nitEnd = (p, k) => { const q = nitP(p, k), id = JSON.stringify(q) + p.nyears; return NITEND[id] = NITEND[id] || nitRead(nitStep(nitNew(q), q, p.nyears), q); };
  /* under one centimetre is no difference that a student could see */
  const nitTwin = p => { const d = nitEnd(p, 'L').across - nitEnd(p, 'R').across; return Math.abs(d) < 10 ? 'same' : d > 0 ? 'L' : 'R'; };
  const laySay = n => n ? n + ' salmon' : 'none', PAIRS = ' The air is mostly nitrogen, but in tight pairs that no spruce can use.';
  function nitWhy(p) {
    if (p.tree === 'alder') return 'We expect no difference. In knobs on an alder’s roots live bacteria that split the nitrogen pairs of the air. An alder does not need the fish.';
    const a = nitTwin(p), cm = 'Left: ' + f0(nitEnd(p, 'L').across / 10) + ' cm thick. Right: ' + f0(nitEnd(p, 'R').across / 10) + ' cm. ';
    if (p.bears) return cm + (a === 'same' ? 'The bears carried salmon to both trees.' : 'The bears carry fewer fish the farther they walk. The tree near the water got more nitrogen from the sea.');
    if (a !== 'same') return cm + 'Fungi and bacteria took the fish apart, and the nitrogen went up ' + (Math.min(p.fl, p.fr) ? 'the trunk with more fish faster.' : 'one trunk only.') + PAIRS;
    if (p.fl !== p.fr) return cm + 'Hardly any difference yet: the soil still holds nitrogen from the years of the bears. Watch for longer.';
    return cm + (p.fl ? 'Both got the same.' : 'Neither got a fish, so both made thin rings.' + PAIRS);
  }
  const togPick = p => { const r = togAfter(togP(p), 16); return r.stop === 'heat' ? 'heat' : r.oxygen >= 20 ? 'same' : r.oxygen >= 17 ? 'lower' : 'low'; };
  const togWhy = p => { const r = togAfter(togP(p), 16); if (r.stop === 'heat') return 'It overheated in about ' + f0(r.minutes) + ' minutes. Energy streams in as sunlight, and with the coolers off it cannot get out.'; const o = f1(r.oxygen) + ' % oxygen after ' + f0(Math.min(16, r.t)) + ' months. '; const st = r.stop === 'oxygen' ? ' The crew had to stop in month ' + f0(r.t) + '.' : '', bad = p.painted && r.co2Bad ? ' But the carbon dioxide rose to an unsafe level.' : ''; if (p.plants <= 0 && p.compost <= .05) return o + 'No plants and no rich soil: almost nothing here makes oxygen or uses it.'; if (r.oxygen < 19) return o + (p.compost >= .25 ? 'Decomposers in the rich soil used oxygen faster than the plants made it. ' + (p.painted ? '' : 'The bare concrete took up their carbon dioxide, so the plants could not turn it back.') : p.cloud >= .3 ? 'Too little light came in: the plants made less oxygen than was used.' : 'More oxygen was used than the plants could make.') + bad + st; return o + (p.compost > .4 ? (p.painted ? 'The paint kept the carbon dioxide in the air, so the plants could turn it back into oxygen.' : 'The plants nearly kept up with the decomposers.') : 'With this little compost the decomposers use hardly more than the plants can make. It never rises above 21 %: what the plants make, someone here uses.') + bad; };
  const PREDICT = {
    cycling: { ask: S => 'Two bottles stand in one window, each with a plant of 10 g and ' + f0(S.p.water) + ' mL of water. Left: ' + soilSay(S.p, 'L') + '. Right: ' + soilSay(S.p, 'R') + '. After ten years, which bottle is heavier?', options: [{ v: 'L', label: 'The left one' }, { v: 'R', label: 'The right one' }, { v: 'same', label: 'Both weigh the same' }], about: S => [S.p.corkL, S.p.corkR, S.p.livL, S.p.livR, S.p.light, S.p.water].join(), answer: S => twinAnswer(S.p), done: S => S.v.done, why: S => cycWhy(S.p) },
    decomposers: { ask: S => 'Two bags, 10 g of dead leaves in each, lie on a damp forest floor. The right bag is left alone. ' + (decSay(S.p) ? 'On the left, ' + decSay(S.p) + '. ' : '<b>Can you keep the left leaves whole?</b> Drag one or two things onto that bag. ') + 'After ' + S.p.months + (S.p.months === 1 ? ' month' : ' months') + ', the left bag has lost…', options: [{ v: 'none', label: 'Nothing' }, { v: 'less', label: 'Less than the right bag' }, { v: 'same', label: 'As much as the right bag' }, { v: 'more', label: 'More than the right bag' }], about: S => [S.p.bag, S.p.baked, S.p.warm, S.p.damp, S.p.months].join(), answer: S => decTwin(S.p), done: S => S.v.done, why: S => decWhy(S.p) },
    carbon: { ask: S => 'This ground is made of dead marsh plants. ' + (S.p.wl < 0 ? 'Farmers <b>drain it ' + f0(-S.p.wl * 100) + ' cm deep</b>' : 'The field is <b>flooded</b>, and ' + (S.p.tules ? 'marsh plants called <b>tules</b> grow on it' : 'nothing grows on it')) + ' for ' + S.p.years + ' years. At the end the field will be…', options: [{ v: 'higher', label: 'Higher' }, { v: 'same', label: 'The same' }, { v: 'hand', label: 'Lower by less than 30 cm' }, { v: 'metre', label: 'Lower by 30 cm to 2 m' }, { v: 'house', label: 'Lower by more than 2 m, over your head' }], answer: S => carAnswer(carP(S.p), S.p.years), done: S => S.v.done, why: S => carWhy(S.p) },
    nitrogen: { ask: S => S.p.bears ? 'The wall is open again. Salmon come up the stream, and bears carry them into the forest. Two ' + (S.p.tree === 'alder' ? 'alders' : 'spruces') + ' start 30 cm thick, the left one <b>' + f0(S.p.distL) + ' m</b> from the water, the right one <b>' + f0(S.p.distR) + ' m</b>. After ' + S.p.nyears + ' years, which trunk is thicker?' : 'Bears used to carry salmon to both of these ' + (S.p.tree === 'alder' ? '<b>alders</b>' : 'spruces') + '. Now a wall stops the fish. <b>You do the bear’s job:</b> lay salmon under the left tree, the right tree, both or neither, and the same again every year. With <b>' + laySay(S.p.fl) + ' on the left</b> and <b>' + laySay(S.p.fr) + ' on the right</b>, which trunk is thicker after ' + S.p.nyears + ' years?',
      options: [{ v: 'L', label: 'The left one' }, { v: 'R', label: 'The right one' }, { v: 'same', label: 'No difference' }], about: S => [S.p.fl, S.p.fr, S.p.bears, S.p.tree, S.p.distL, S.p.distR, S.p.nyears].join(), answer: S => nitTwin(S.p), done: S => S.v.done, why: S => nitWhy(S.p) },
    together: { ask: S => 'Eight people shut the airlock and must live here for 24 months. The air has 21 % oxygen. There ' + (S.p.plants > 0 ? 'are plants on ' + f0(S.p.plants * 100) + ' % of the planted ground' : 'are no plants') + ', and the soil has <b>' + f0(S.p.compost * 100) + ' %</b> of the real load of rich compost. The concrete is ' + (S.p.painted ? '<b>painted</b>' : 'bare') + (S.p.cloud > 0 ? ', and cloud takes ' + f0(S.p.cloud * 100) + ' % of the light' : '') + (S.p.cooling ? '' : '. <b>The coolers are off</b>') + '. After 16 months, how much oxygen is in the air?', options: [{ v: 'same', label: 'About 21 %, as now' }, { v: 'lower', label: '17 to 20 %' }, { v: 'low', label: 'Under 17 %' }, { v: 'heat', label: 'Too hot long before that' }], answer: S => togPick(S.p), done: S => S.v.done, why: S => togWhy(S.p) }
  };

  /* ---------------- the clock ---------------- */
  const HOME = { cycling: [.16, 1.9], decomposers: [.30, 4.6], carbon: [.20, 5.4], nitrogen: [.36, 5.2], together: [.22, 6] };
  function setup(S) {
    const p = S.p, H = HOME[p.setup]; S.ta = 0; S.ts = 0; S.drag = null; if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -Math.PI / 2, phi: H[0], dist: H[1], target: [0, 0, .3], fov: .50 }); S.cam.minDist = H[1] * .15; S.cam.maxDist = H[1] * 3; S.camFor = p.setup; }
    if (p.setup === 'cycling') { S.C = { L: cycNew(cycP(p, 'L')), R: cycNew(cycP(p, 'R')) }; S.rows = [{ t: 0, L: cycRead(S.C.L), R: cycRead(S.C.R) }]; } if (p.setup === 'decomposers') { S.D = [0, 1].map(b => decNew(decP(p, b))); S.hold = null; S.note = null; } if (p.setup === 'carbon') { S.K = carNew(carP(p)); S.rows = [[0, 0]]; } if (p.setup === 'nitrogen') { S.N = { L: nitNew(nitP(p, 'L')), R: nitNew(nitP(p, 'R')) }; S.hold = null; S.note = null; } if (p.setup === 'together') { S.B = togNew(togP(p)); S.rows = [togRead(S.B, togP(p))]; S.hot = 0; }
    S.v = view(S);
  }
  function step(S, dt) {
    const p = S.p; S.ta += dt;
    if (p.setup === 'cycling') { const d = Math.min(10 - S.ts, dt * .7); if (d > 0) { ['L', 'R'].forEach(k => cycStep(S.C[k], cycP(p, k), d)); S.ts += d; if (S.ts - S.rows[S.rows.length - 1].t > .08) S.rows.push({ t: S.ts, L: cycRead(S.C.L), R: cycRead(S.C.R) }); } }
    if (p.setup === 'decomposers') { const d = Math.min(p.months - S.ts, dt * p.months / 12); if (d > 0) { S.D.forEach((s, b) => decStep(s, decP(p, b), d)); S.ts += d; } }
    if (p.setup === 'carbon') { const d = Math.min(p.years - S.ts, dt * p.years / 22); if (d > 0) { carStep(S.K, carP(p), d); S.ts += d; S.rows.push([S.ts, carGround(S.K)]); if (S.rows.length > 900) S.rows.splice(1, 1); } }
    if (p.setup === 'nitrogen') { const d = Math.min(p.nyears - S.ts, dt * p.nyears / 14); if (d > 0) { ['L', 'R'].forEach(k => nitStep(S.N[k], nitP(p, k), d)); S.ts += d; } }
    if (p.setup === 'together') { if (!p.cooling) S.hot = Math.min(1, S.hot + dt / 12); if (p.cooling || S.hot >= 1) { const d = Math.min(24 - S.ts, dt * .95); if (d > 0 && !S.B.stop) { togStep(S.B, togP(p), d); S.ts = S.B.stop ? S.B.t : S.ts + d; if (S.ts - S.rows[S.rows.length - 1].t > .2) S.rows.push(togRead(S.B, togP(p))); } } }
    S.v = view(S);
  }
  const feet = g => { const n = f0(Math.abs(g) / .3048); return n + (n === '1' ? ' foot' : ' feet'); };
  function view(S) {
    const p = S.p;
    if (p.setup === 'cycling') {
      const one = k => { const q = cycRead(S.C[k]); q.tone = clamp(q.plant / Math.max(10, S.rows.reduce((m, x) => Math.max(m, x[k].plant), 0)) * 1.15, .15, 1); return q; }, v = { t: S.ts, done: S.ts >= 10 - 1e-6, L: one('L'), R: one('R') };
      v.head = S.ts < .01 ? 'Two bottles, just alike but for the soil. Both read ' + f1(v.L.balance) + ' g' : (v.done ? 'Ten years on' : 'Year ' + S.ts.toFixed(1)) + ': left ' + f1(v.L.balance) + ' g, right ' + f1(v.R.balance) + ' g. Plants: ' + f0(v.L.plant) + ' g and ' + f0(v.R.plant) + ' g';
      v.sub = 'small balls: 200 marked carbon atoms in each, never more, never fewer · after David Latimer’s bottle garden, England · most of a plant’s mass is water'; return v;
    }
    if (p.setup === 'decomposers') {
      const bags = S.D.map((s, b) => decRead(s, decP(p, b))), done = S.ts >= p.months - 1e-6, life = clamp(.12 + S.ts / 5, 0, 1), v = { t: S.ts, bags, done, life }, [l, q] = bags;
      v.head = S.ts < .01 ? (decSay(p) ? 'Your bag is ready. The right one is left alone' : 'Two bags, 10 g of dead leaves in each') : (done ? 'After ' + p.months + (p.months === 1 ? ' month' : ' months') : 'Month ' + S.ts.toFixed(1)) + ': left ' + f1(l.lost) + ' g gone, right ' + f1(q.lost) + ' g' + (done ? '. Where did it go? Drag the glass hood over a bag' : '');
      v.sub = 'animals and threads drawn large · floor of a redwood forest, California · maple leaves · the floor is at 10 °C and damp'; return v;
    }
    if (p.setup === 'carbon') {
      const r = carRead(S.K, carP(p)), done = S.ts >= p.years - 1e-6, v = Object.assign(r, { t: S.ts, done, lb: r.lbAcreDay }); const g = r.ground;
      v.head = S.ts < .01 ? 'A farm island on deep peat. The field and the river are level' : (done ? 'After ' + f0(p.years) + ' years' : 'Year ' + f0(S.ts)) + ': the field is ' + (Math.abs(g) < .02 ? 'where it was' : f1(Math.abs(g)) + ' m (' + feet(g) + ') ' + (g < 0 ? 'lower than the river' : 'higher than it was'));
      v.sub = 'heights to one scale, distances squeezed · Sacramento–San Joaquin Delta, California' + (done && p.wl < 0 ? ' · about half the sinking is rotting; pressing, burning and wind did the rest' : ''); return v;
    }
    if (p.setup === 'nitrogen') {
      const one = k => { const q = nitP(p, k), z = nitRead(S.N[k], q); z.gets = p.bears ? 4 * clamp(nitArrive(q), 0, 1) : q.hand; z.soil = S.N[k].soil / NIT.fade; return z; }, v = { t: S.ts, done: S.ts >= p.nyears - 1e-6, L: one('L'), R: one('R') }, cm = k => f0(v[k].across / 10) + ' cm';
      v.head = S.ts < .01 ? (p.bears ? 'The gate is open. Salmon come up, and the bears are at work' : p.fl + p.fr ? 'Every year: ' + laySay(p.fl) + ' under the left tree, ' + laySay(p.fr) + ' under the right' : 'Two twin trees, and nobody brings them salmon any more') : (v.done ? 'After ' + f0(p.nyears) + ' years' : 'Year ' + f0(S.ts)) + (p.tree === 'alder' ? ': the two alders grow alike' : ': left trunk ' + cm('L') + ', right trunk ' + cm('R'));
      v.sub = 'fish, bear and slices drawn large · Alaska · for 20 years scientists really laid all the dead salmon on one side of a stream'; return v;
    }
    const r = togRead(S.B, togP(p)), stop = S.B.stop, done = S.ts >= 16 || !!stop, hot = !p.cooling, min = hot ? S.hot * (togHotAfter(togP(p)) || 60) : 0, heat = hot && S.hot > 0, v = Object.assign(r, { t: S.ts, done, stop, temp: hot ? togHeatAt(min, togP(p)) : r.temp, lightNow: clamp(togLight(S.ts, togP(p)) / 1.3, .1, 1), warmNow: hot ? .05 : clamp(togLight(S.ts, togP(p)) / 1.3, .1, 1), green: clamp(r.atoms.plants / Math.max(1, S.rows[0].atoms.plants), .2, 1.3) });
    if (hot && stop !== 'heat') { v.lightIn = TOG.sunPeak * (1 - p.cloud) * min / 60; v.warmthOut = Math.max(0, v.lightIn - (v.temp - TOG.start) * TOG.heat); }
    v.head = hot ? (stop === 'heat' ? 'After ' + f0(S.B.minutes) + ' minutes it is 45 °C inside: too hot for the plants. The energy could not get out' : S.hot > 0 ? 'The coolers are off. After ' + f0(min) + ' minutes it is ' + f0(v.temp) + ' °C inside' : 'The airlock shuts, and the coolers are off') : S.ts < .05 ? 'The airlock shuts. Air, water and soil must last eight people two years' : stop === 'oxygen' ? 'Month ' + f0(S.ts) + ': oxygen is down to ' + f1(r.oxygen) + ' %. Fresh oxygen must be let in: the crew needs help' : S.ts >= 24 - 1e-6 ? 'They stayed 24 months and needed no help. Oxygen: ' + f1(r.oxygen) + ' %' + (r.co2Bad ? ', but bad carbon dioxide' : '') : 'Month ' + f0(S.ts) + ': oxygen ' + f1(r.oxygen) + ' %' + (r.co2Bad ? ', carbon dioxide at an unsafe level' : ', matter inside unchanged'); void heat;
    v.sub = '200 balls stand for all the carbon inside · Biosphere 2, Arizona, sealed on 26 September 1991 · a simple model of its air'; return v;
  }
  function onDrag(S, e) {
    const p = S.p, set = (k, v) => { if (p[k] !== v) { p[k] = v; setup(S); } }, id = e.id; if (e.phase === 'start') { S.pull = 0; S.v0 = Object.assign({}, p); S.moved = 0; }
    if (id === 'corkL' || id === 'corkR') { if (e.phase === 'end' && !A().choose(id, !p[id])) set(id, !p[id]); return; }
    if (id === 'fish' || id === 'layL' || id === 'layR') {
      if (e.phase === 'start') { S.from = id === 'fish' ? 'pool' : id[3]; S.pull0 = [e.x, e.y]; S.note = null; }
      const q = floorAt(S, e.x, e.y), far = Math.hypot(e.x - S.pull0[0], e.y - S.pull0[1]) > 14; if (e.phase !== 'end') { S.hold = far ? { from: S.from, at: q } : null; S.v = view(S); return; }
      const from = S.from, k = treeNear(S, q), key = x => 'f' + x.toLowerCase(), say = (text, at) => { S.note = { t: S.ta, text, at }; }; S.hold = null; S.v = view(S); if (!far) { say(from === 'pool' ? 'drag it to a tree' : 'drag it off', from === 'pool' ? STR.pool : [...footAt(S, from), .2]); return; }
      if (k === from) return; if (k && p[key(k)] >= 4) { say('four is all the bears ever brought', [...footAt(S, k), .3]); return; }
      const nl = { fl: p.fl, fr: p.fr }; if (from !== 'pool') nl[key(from)]--; if (k) nl[key(k)]++; if (nl.fl !== p.fl || nl.fr !== p.fr) { Object.assign(p, nl); setup(S); }
      if (!k) say(inPool(q) ? 'it swims away' : 'no tree here to feed', [q[0], q[1], .05]); return;
    }
    if (id.slice(0, 5) === 'tool_') {
      const t = TOOLS.find(z => 'tool_' + z.k === id), i = TOOLS.indexOf(t); if (e.phase === 'start') { S.pull0 = [e.x, e.y]; S.note = null; }
      const near = b => { const q = G3().at(S, [FLO.x[b], FLO.y, FLO.top + .06]), w = G3().at(S, [FLO.x[b] + .42, FLO.y, FLO.top + .06]); return Math.hypot(e.x - q.x, e.y - q.y) < Math.abs(w.x - q.x); }, far = Math.hypot(e.x - S.pull0[0], e.y - S.pull0[1]) > 14, use = o => { Object.assign(p, o); setup(S); };
      if (e.phase !== 'end') { S.hold = far && !t.on(p) ? { tool: t.k, at: under(S, e.x, e.y, [0, -.30, FLO.top + .16]) } : null; S.v = view(S); return; }
      S.hold = null; S.v = view(S); if (!far || t.on(p) || near(0)) { use(t.on(p) ? t.off : t.put); return; }
      S.note = near(1) ? { t: S.ta, text: 'this bag is left alone', at: [FLO.x[1], FLO.y, FLO.top + .12] } : { t: S.ta, text: 'drop it on the left bag', at: [FLO.x[0], FLO.y, FLO.top + .12] }; void i; return;
    }
    if (id === 'hood') { const F = FLO; if (e.phase === 'end') { S.drag = null; S.v = view(S); return; } const [x0] = hoodAt(p.hood), u = under(S, e.x, e.y, [x0, F.y, F.top + .47]); S.drag = 'hood'; S.hoodX = clamp(u[0], F.x[0], F.x[1]); p.hood = Math.abs(S.hoodX) < .2 ? 2 : S.hoodX < 0 ? 0 : 1; S.v = view(S); return; }
    if (e.phase !== 'move') return; S.pull -= e.dy;
    if (id === 'blind') set('light', Math.round(along(S, [BOT.bx, .35, BOT.blind(0)], [BOT.bx, .35, BOT.blind(1)], e) * 20) / 20);
    if (id === 'gate') { p.wl = clamp(Math.round((S.v0.wl + S.pull * .008) * 20) / 20, -1, .3); }
    if (id === 'farL' || id === 'farR') { const m = side(id[3]); set('dist' + id[3], clamp(Math.round(along(S, [m * STR.tx(0), STR.ty, .09], [m * STR.tx(100), STR.ty, .09], e) * 20) * 5, 0, 100)); }
    if (id === 'compost') set('compost', clamp(Math.round((S.v0.compost + S.pull * .010) * 20) / 20, 0, 1)); if (id === 'cloud') set('cloud', clamp(Math.round((S.v0.cloud - S.pull * .006) * 20) / 20, 0, .8));
  }
  function onPointer(S, x, y, down, type) { if (type === 'pointerdown' && kit()) kit().chipHit(S, x, y); }
  const LOW = S => S.p.setup === 'nitrogen' || S.p.setup === 'together' ? .08 : .04;      // the camera stays above the bench, the ground and the sea
  function drawStage(S, g) { if (!S.v) S.v = view(S); if (S.cam) S.cam.phi = Math.max(LOW(S), S.cam.phi); DRAW[S.p.setup](S, g); }

  /* ============================================================
     GRAPHS AND NUMBERS
     ============================================================ */
  const GR = '#7ED957', BL = '#6FB4FF', OR = '#FFB35C', RD = '#FF7D6B', GY = '#8FA0C0';
  function waitCard(g, t) { const c = g.ctx; c.clearRect(0, 0, g.w, g.h); c.save(); c.fillStyle = '#A9B6D3'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '500 13px "IBM Plex Sans",sans-serif'; kit().wrapText(c, t, g.w / 2, g.h / 2 - 10, g.w - 50, 18, 3); c.restore(); }
  function bars(g, rows, max, unit) { const c = g.ctx; c.clearRect(0, 0, g.w, g.h); const n = rows.length, x0 = Math.min(160, g.w * .38), x1 = g.w - 74, h = Math.min(34, (g.h - 30) / n - 6); c.save(); c.textBaseline = 'middle'; rows.forEach(([t, v, col], i) => { const y = 16 + i * ((g.h - 24) / n) + ((g.h - 24) / n - h) / 2, w = Math.max(1.5, (x1 - x0) * clamp(v / max, 0, 1)); c.fillStyle = '#DCE6F6'; c.font = '600 12px "IBM Plex Sans",sans-serif'; c.textAlign = 'right'; c.fillText(kit().fitText(c, t, x0 - 16), x0 - 8, y + h / 2); c.fillStyle = col; c.fillRect(x0, y, w, h); c.textAlign = 'left'; c.fillStyle = '#F2F6FF'; c.fillText((v >= 20 || Number.isInteger(v) ? f0(v) : v.toFixed(1)) + (unit || ''), x0 + w + 7, y + h / 2); }); c.restore(); }
  const chart = (g, keys, cfg) => { const K = kit(), k = K.plotKey(g, keys), P = g.Plot(Object.assign({ pad: { t: k.t }, xfmt: f0, yfmt: f0 }, cfg)).frame(); return { P, end: () => k.draw(P) }; };
  function plot1(S, g) {
    const p = S.p, v = S.v;
    if (p.setup === 'cycling') { const top = Math.max(60, ...S.rows.map(r => Math.max(r.L.plant, r.R.plant))) * 1.12, q = chart(g, [{ c: GR, label: 'left plant' }, { c: OR, label: 'right plant' }, { c: '#E8EEF8', label: 'left balance, change' }, { c: BL, label: 'right balance, change', dash: [5, 4] }], { xmin: 0, xmax: 10, ymin: Math.min(-10, ...S.rows.map(r => Math.min(r.L.change, r.R.change))) * 1.08, ymax: top, xlabel: 'years', ylabel: 'grams' }); q.P.clip(() => { q.P.line(S.rows.map(r => [r.t, r.L.plant]), GR, 2.8); q.P.line(S.rows.map(r => [r.t, r.R.plant]), OR, 2.8); q.P.line(S.rows.map(r => [r.t, r.L.change]), '#E8EEF8', 2.4); q.P.line(S.rows.map(r => [r.t, r.R.change]), BL, 2.4, [5, 4]); }); q.end(); return; }
    if (p.setup === 'decomposers') { const q = chart(g, [{ c: GR, label: 'left bag' }, { c: OR, label: 'right bag, left alone', dash: [6, 4] }], { xmin: 0, xmax: Math.max(1, p.months), ymin: 0, ymax: 11, xlabel: 'months', ylabel: 'grams of leaf left' }); q.P.clip(() => [GR, OR].forEach((c, b) => { const D = []; for (let i = 0; i <= 60; i++) { const t = v.t * i / 60; D.push([t, 10 - decLostAt(decP(p, b), t)]); } if (v.t > 0) q.P.line(D, c, 2.8, b ? [6, 4] : null); })); q.end(); return; }
    if (p.setup === 'carbon') { const lo = Math.min(-1, ...S.rows.map(r => r[1])) * 1.12, hi = Math.max(.6, ...S.rows.map(r => r[1])) * 1.2, q = chart(g, [{ c: OR, label: 'height of the field' }, { c: BL, label: 'the river', dash: [4, 3] }], { xmin: 0, xmax: p.years, ymin: lo, ymax: hi, xlabel: 'years', ylabel: 'metres', yfmt: x => x.toFixed(1).replace('-', '−') }); q.P.clip(() => { q.P.hline(0, BL, [4, 3]); q.P.line(S.rows, OR, 3); }); q.end(); return; }
    if (p.setup === 'nitrogen') { const q0 = k => v[k].rings.map((w, i) => [i - v[k].ringsBefore + 1, w]), RL = q0('L'), RR = q0('R'), q = chart(g, [{ c: GR, label: 'left tree' }, { c: OR, label: 'right tree', dash: [6, 4] }], { xmin: -v.L.ringsBefore, xmax: p.nyears, ymin: 0, ymax: Math.max(5, ...RL.concat(RR).slice(2).filter(r => r[0] > -22).map(r => r[1])) * 1.15, xlabel: 'years (0 = the wall was built)', ylabel: 'width of the ring, mm', yfmt: f1 }); q.P.clip(() => { q.P.vline(0, GY, [3, 3]); q.P.line(RL, GR, 2.8); q.P.line(RR, OR, 2.8, [6, 4]); }); q.end(); return; }
    const q = chart(g, [{ c: BL, label: 'oxygen' }, { c: RD, label: 'too low to work safely', dash: [4, 3] }], { xmin: 0, xmax: 24, ymin: 10, ymax: 24, xlabel: 'months', ylabel: '% of the air' }); q.P.clip(() => { q.P.hline(14.2, RD, [4, 3]); q.P.line(S.rows.map(r => [r.t, r.oxygen]), BL, 3); q.P.dot(v.t, v.oxygen, 4, BL); }); q.end();
  }
  function plot2(S, g) {
    const p = S.p, v = S.v;
    if (p.setup === 'cycling') return bars(g, [].concat(...[['L', 'left'], ['R', 'right']].map(([k, n]) => [[n + ': in the air', v[k].atoms.air, '#FFE48A'], [n + ': in the plant', v[k].atoms.plant, GR], [n + ': dead leaves', v[k].atoms.dead, OR], [n + ': in the soil', v[k].atoms.compost, '#B08A60']])), 200, '');
    if (p.setup === 'decomposers') return bars(g, [].concat(...['left', 'right'].map((n, b) => [[n + ': still leaf', v.bags[b].left, OR], [n + ': into the air', v.bags[b].gas, '#E8EEF8'], [n + ': crumbs', v.bags[b].crumbs, '#8A5A30']])).map(q => [q[0], Math.round(q[1] * 10) / 10, q[2]]), 10, ' g');
    if (p.setup === 'carbon') { if (!v.done) return waitCard(g, 'How deep the draining goes, and what it costs: this appears when the years are over.'); const D = [...Array(27)].map((_, i) => [-100 + i * 5, carChange({ water: (-100 + i * 5) / 100, tules: true }, p.years)]), q = chart(g, [{ c: OR, label: 'field after ' + f0(p.years) + ' years, tules planted wherever it is wet' }], { xmin: -100, xmax: 30, ymin: Math.min(...D.map(d => d[1])) * 1.1, ymax: Math.max(.5, ...D.map(d => d[1])) * 1.2, xlabel: 'water level against the field, cm', ylabel: 'metres', xfmt: x => String(Math.round(x)).replace('-', '−'), yfmt: x => x.toFixed(1).replace('-', '−') }); q.P.clip(() => { q.P.hline(0, BL, [4, 3]); q.P.line(D, OR, 2.8); q.P.dot(p.wl * 100, v.ground, 5, RD); }); q.end(); return; }
    if (p.setup === 'nitrogen') { if (!v.done) return waitCard(g, 'Near and far from the water: this appears when the years are over.'); const mk = b => [...Array(21)].map((_, i) => [i * 5, 100 * nitSeaShare(nitArrive({ salmon: 1, bears: b, dist: i * 5, tree: p.tree }), p.tree)]), q = chart(g, [{ c: OR, label: 'with bears' }, { c: BL, label: 'without bears' }], { xmin: 0, xmax: 100, ymin: 0, ymax: 40, xlabel: 'metres from the stream, all salmon let through', ylabel: 'nitrogen from the sea, %' }); q.P.clip(() => { q.P.line(mk(true), OR, 2.8); q.P.line(mk(false), BL, 2.8); if (p.bears) { q.P.vline(p.distL, GR, [3, 3]); q.P.vline(p.distR, OR, [3, 3]); } }); q.end(); return; }
    return bars(g, [['in the air', v.atoms.air, '#FFE48A'], ['in the plants', v.atoms.plants, GR], ['in dead leaves', v.atoms.leaves, OR], ['in the compost', v.atoms.compost, '#B07A3A'], ['in the concrete', v.atoms.concrete, '#DCE6F0']], 200, ' of 200');
  }
  function readouts(S) {
    const p = S.p, v = S.v, R = (label, value, unit, hint, flag) => ({ label, value: String(value), unit: unit || '', hint: hint || null, flag: flag || null });
    if (p.setup === 'cycling') return [R('Year', v.t.toFixed(1), 'of 10'), R('Left balance', f1(v.L.balance), 'g', 'began at ' + f1(S.C.L.mass0), 'accent'), R('Right balance', f1(v.R.balance), 'g', 'began at ' + f1(S.C.R.mass0), 'accent'), R('Left plant', f0(v.L.plant), 'g', 'began at 10 g'), R('Right plant', f0(v.R.plant), 'g', 'began at 10 g'), R('Left: marked atom', ATOMSAY[v.L.atom], '', v.L.hops + (v.L.hops === 1 ? ' move' : ' moves') + ' so far'), R('Right: marked atom', ATOMSAY[v.R.atom], '', v.R.hops + (v.R.hops === 1 ? ' move' : ' moves') + ' so far')];
    if (p.setup === 'decomposers') { const [l, q] = v.bags; return [R('Month', v.t.toFixed(1), 'of ' + p.months), R('Left bag', f1(l.left), 'g of leaf left', 'began at 10 g', 'accent'), R('Right bag', f1(q.left), 'g of leaf left', 'began at 10 g', 'accent'), R('Left: into the air', f1(l.gas), 'g of leaf'), R('Right: into the air', f1(q.gas), 'g of leaf'), R('Under the hood', p.hood < 2 ? f0(v.bags[p.hood].hood) : '—', 'mg CO₂ a day', p.hood < 2 ? (p.hood ? 'right bag, now' : 'left bag, now') : 'the hood stands aside')]; }
    if (p.setup === 'carbon') return [R('Year', f0(v.t), 'of ' + f0(p.years)), R('Field against the river', (v.ground < 0 ? '−' : '+') + f1(Math.abs(v.ground)), 'm', feet(v.ground), 'accent'), R('Now moving', (v.rate < 0 ? '−' : '+') + f1(Math.abs(v.rate)), 'cm a year'), R('Carbon leaving now', f0(v.lb), 'pounds an acre a day'), R('Carbon to the air', f0(v.carbonOut), 'kg a square metre', 'so far'), R('Carbon stored by tules', f0(v.carbonIn), 'kg a square metre', 'so far')];
    if (p.setup === 'nitrogen') { const al = p.tree === 'alder', tr = (n, k) => R(n + ' trunk', al ? 'no difference' : f1(v[k].across / 10), al ? '' : 'cm thick', al ? 'alder does not need the fish' : 'began at 30 cm', 'accent'), se = (n, k) => R(n + ': from the sea', v[k].atoms.sea, 'of 100 nitrogen atoms'), fi = (n, k) => p.bears ? R(n + ' tree', f0(p['dist' + k]), 'm from the water', 'bears bring the fish') : R(n + ' tree gets', laySay(p['f' + k.toLowerCase()]), 'a year'); return [R('Year', f0(v.t), 'of ' + p.nyears), tr('Left', 'L'), tr('Right', 'R'), fi('Left', 'L'), fi('Right', 'R'), se('Left', 'L'), se('Right', 'R')]; }
    return [R('Month', f0(v.t), 'of 24'), R('Oxygen', f1(v.oxygen), '%', 'began at 20.9 %', 'accent'), R('Carbon dioxide', f0(v.ppm), 'in a million', 'began at 350'), R('Oxygen made', f0(100 * v.makeRate / Math.max(1, v.useRate)), 'for every 100 used', 'plants make it; decomposers and people use it'), R('Warmth sent out', f0(100 * v.warmthOut / Math.max(1e-9, v.lightIn)), 'for every 100 of light in'), R('Inside', f0(v.temp), '°C')];
  }
  function equation(S) {
    const p = S.p, v = S.v;
    if (p.setup === 'cycling') return ['L', 'R'].map(k => { const a = v[k].atoms; return (k === 'L' ? 'left' : 'right') + ': air ' + a.air + ' + plant ' + a.plant + ' + dead leaves ' + a.dead + ' + soil ' + a.compost + ' = <b>200</b> atoms'; }).join('<br>');
    if (p.setup === 'decomposers') return v.bags.map((b, i) => (i ? 'right' : 'left') + ': leaf ' + f1(b.left) + ' + into the air ' + f1(b.gas) + ' + crumbs ' + f1(b.crumbs) + ' = <b>10.0 g</b>').join('<br>');
    if (p.setup === 'carbon') return 'carbon left in the field = what tules stored (' + f0(v.carbonIn) + ') − what went to the air and was lost (' + f0(v.carbonOut) + ') = <b>' + (v.carbonIn - v.carbonOut < 0 ? '−' : '+') + f0(Math.abs(v.carbonIn - v.carbonOut)) + ' kg</b> under each square metre';
    if (p.setup === 'nitrogen') return ['L', 'R'].map(k => (k === 'L' ? 'left' : 'right') + ' tree: ' + v[k].atoms.sea + ' from the sea + ' + v[k].atoms.soil + ' from the soil + ' + v[k].atoms.air + ' split from the air = <b>100</b> nitrogen atoms').join('<br>');
    return 'for every 100 of light in, <b>' + f0(100 * v.warmthOut / Math.max(1e-9, v.lightIn)) + '</b> goes out as warmth · carbon atoms inside: ' + Object.values(v.atoms).join(' + ') + ' = <b>200</b>';
  }
  const EQ_NOTE = { cycling: 'In a sealed bottle the atoms only change places. Their number never changes.', decomposers: 'Nothing vanishes. Each gram of leaf is still leaf, or gas in the air, or crumbs.', carbon: 'Peat is old plant carbon. In air it leaves as carbon dioxide; under water it stays.', nitrogen: 'A leaf needs nitrogen from its roots. Only bacteria can split the pairs in the air.', together: 'Matter: a fixed number, going round. Energy: one stream in, one stream out.' };
  const PLAIN = { cycling: 'sealed in = nothing added, nothing lost. Plants, animals and soil life <b>use the same atoms again and again</b>', decomposers: 'dead leaf + living decomposers + damp + warmth → carbon dioxide, water and plant food. Without decomposers it <b>stays a dead leaf</b>', carbon: 'dead plants under water <b>store</b> carbon. Let air in, and decomposers send that carbon back to the air', nitrogen: 'air is mostly nitrogen, but in pairs no leaf can use. It reaches a tree through <b>bacteria, animals and decomposers</b>', together: '<b>matter</b> goes round inside; <b>energy</b> comes in as light and must go out as warmth' };
  const is = (...k) => S => k.includes(S.p.setup), pc = v => f0(v * 100);
  L.register({
    id: 'g7d-cycles', grade: 7, unit: '7D', topics: ['D3'], subject: 'biology', chapter: 'Matter and Energy in Ecosystems',
    name: 'Decomposers and Nutrient Cycles', exams: ['NGSS MS-LS2-3', 'NGSS MS-LS2-B', 'CAST'], weight: 'Core model', is3D: true, bloom: false, autoplay: true,
    stageHint: S => ({ cycling: 'Tap a cork to pull it out', decomposers: S.v && S.v.done ? 'Drag the glass hood over a bag' : 'Drag things onto the left bag', carbon: 'Pull the water gate up or down', nitrogen: S.p.bears ? 'Drag a tree nearer or farther' : 'Drag a salmon to a tree', together: 'Gold rings: compost in the soil, cloud in the sky' })[S.p.setup] + ' · drag to turn',
<<<<<<< HEAD
    lede: 'Where does a dead leaf go? Cork two <b>bottle gardens</b> and weigh them for ten years. Try to keep a bag of leaves whole on a <b>redwood forest floor</b>. Drain a marsh in California and see <b>what happens to the ground</b>. Do <b>a bear’s job</b>: carry salmon to a tree and see what the sea can do for wood. Then shut eight people in a <b>glass world</b> and watch the oxygen.',
=======
    lede: 'Where does a dead leaf go? Pack a <b>bottle garden</b>, cork it, and weigh it for ten years. Lay leaves on a <b>redwood forest floor</b> and find out who eats them. Drain a marsh in California and see <b>what happens to the ground</b>. Follow nitrogen from the sea into a tree, by way of <b>a salmon and a bear</b>. Then shut eight people in a <b>glass world</b> and watch the oxygen.',
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    predict: PREDICT, plain: S => PLAIN[S.p.setup], params: preset({}),
    presets: [
      { name: 'Living soil and baked soil', params: preset({}) }, { name: 'The left cork out', params: preset({ corkL: false }) }, { name: 'Baked soil, one cork out', params: preset({ livL: false, corkR: false }) }, { name: 'In the dark', params: preset({ light: 0 }) },
      { name: 'Keep these leaves whole', params: preset({ setup: 'decomposers' }) }, { name: 'Fine net: no worms', params: preset({ setup: 'decomposers', bag: 'fine' }) }, { name: 'Baked, holes left open', params: preset({ setup: 'decomposers', baked: true }) }, { name: 'Baked and sealed', params: preset({ setup: 'decomposers', baked: true, bag: 'none' }) }, { name: 'Under a warm lamp', params: preset({ setup: 'decomposers', warm: 22 }) },
      { name: 'A hundred years of draining', params: preset({ setup: 'carbon' }) }, { name: 'Flooded, with tules', params: preset({ setup: 'carbon', wl: .2, tules: true, years: 50 }) }, { name: 'Flooded, nothing planted', params: preset({ setup: 'carbon', wl: .2 }) }, { name: 'Drained only a little', params: preset({ setup: 'carbon', wl: -.3 }) },
      { name: 'Do the bear’s job', params: preset({ setup: 'nitrogen' }) }, { name: 'Four salmon on one side', params: preset({ setup: 'nitrogen', fl: 4 }) }, { name: 'The same with alders', params: preset({ setup: 'nitrogen', fl: 4, tree: 'alder' }) }, { name: 'The bears are back', params: preset({ setup: 'nitrogen', bears: true, distL: 80 }) },
      { name: 'Biosphere 2, as it was', params: preset({ setup: 'together' }) }, { name: 'Without the rich compost', params: preset({ setup: 'together', compost: 0 }) }, { name: 'Painted concrete', params: preset({ setup: 'together', painted: true }) }, { name: 'The coolers fail', params: preset({ setup: 'together', cooling: false }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'Left bottle', when: is('cycling'), items: [{ key: 'corkL', type: 'toggle', label: 'Cork pushed in', restructure: true }, { key: 'livL', type: 'select', label: 'Soil', restructure: true, options: [{ value: true, label: 'living' }, { value: false, label: 'baked' }] }] },
      { group: 'Right bottle', when: is('cycling'), items: [{ key: 'corkR', type: 'toggle', label: 'Cork pushed in', restructure: true }, { key: 'livR', type: 'select', label: 'Soil', restructure: true, options: [{ value: true, label: 'living' }, { value: false, label: 'baked' }] }] },
      { group: 'Both bottles', when: is('cycling'), items: [{ key: 'water', label: 'Water poured in', min: 0, max: 500, step: 10, unit: 'mL', fmt: f0, restructure: true }, { key: 'light', label: 'Sunlight', min: 0, max: 1, step: .05, unit: '%', fmt: pc, restructure: true }] },
      { group: 'The left bag', when: is('decomposers'), items: [{ key: 'bag', type: 'select', label: 'Holes', restructure: true, options: [{ value: 'coarse', label: 'big' }, { value: 'fine', label: 'fine net' }, { value: 'none', label: 'sealed' }] }, { key: 'baked', type: 'toggle', label: 'Leaves baked first', restructure: true }, { key: 'damp', label: 'Damp', min: 0, max: 1, step: .05, unit: '%', fmt: pc, restructure: true }, { key: 'warm', label: 'Warmth', min: -5, max: 30, step: 1, unit: '°C', fmt: v => String(v).replace('-', '−'), restructure: true }] },
      { group: 'Both bags', when: is('decomposers'), items: [{ key: 'months', label: 'Leave them for', min: 1, max: 24, step: 1, unit: 'months', fmt: f0, restructure: true }, { key: 'hood', type: 'select', label: 'Glass hood', options: [{ value: 0, label: 'left bag' }, { value: 1, label: 'right bag' }, { value: 2, label: 'aside' }] }] },
      { group: 'The field', when: is('carbon'), items: [{ key: 'wl', label: 'Water against the field', min: -1, max: .3, step: .05, unit: 'cm', fmt: v => String(Math.round(v * 100)).replace('-', '−') }, { key: 'tules', type: 'toggle', label: 'Plant tules when it is wet' }, { key: 'years', label: 'Watch for', min: 10, max: 150, step: 10, unit: 'years', fmt: f0, restructure: true }] },
      { group: 'Salmon laid down each year', when: is('nitrogen'), items: [{ key: 'fl', label: 'Under the left tree', min: 0, max: 4, step: 1, unit: 'fish', fmt: f0, restructure: true, off: S => S.p.bears ? 'The bears do it now' : '' }, { key: 'fr', label: 'Under the right tree', min: 0, max: 4, step: 1, unit: 'fish', fmt: f0, restructure: true, off: S => S.p.bears ? 'The bears do it now' : '' }, { key: 'bears', type: 'toggle', label: 'Open the wall: salmon and bears return', restructure: true }] },
      { group: 'The two trees', when: is('nitrogen'), items: [{ key: 'tree', type: 'select', label: 'Kind', restructure: true, options: [{ value: 'spruce', label: 'spruce' }, { value: 'alder', label: 'red alder' }] }, { key: 'distL', label: 'Left, from the water', min: 0, max: 100, step: 5, unit: 'm', fmt: f0, restructure: true, off: S => S.p.bears ? '' : 'You carry the fish, so distance does not matter' }, { key: 'distR', label: 'Right, from the water', min: 0, max: 100, step: 5, unit: 'm', fmt: f0, restructure: true, off: S => S.p.bears ? '' : 'You carry the fish, so distance does not matter' }, { key: 'nyears', label: 'Watch for', min: 10, max: 100, step: 10, unit: 'years', fmt: f0, restructure: true }] },
      { group: 'Before the airlock shuts', when: is('together'), items: [{ key: 'compost', label: 'Compost in the soil', min: 0, max: 1, step: .05, unit: '% of the real', fmt: pc, restructure: true }, { key: 'plants', label: 'Ground planted', min: 0, max: 1, step: .05, unit: '%', fmt: pc, restructure: true }, { key: 'painted', type: 'toggle', label: 'Concrete painted', restructure: true }] },
      { group: 'Energy', when: is('together'), items: [{ key: 'cloud', label: 'Light lost to cloud', min: 0, max: .8, step: .05, unit: '%', fmt: pc, restructure: true }, { key: 'cooling', type: 'toggle', label: 'Coolers running', restructure: true }] }
    ],
    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ cycling: 'Ten years in two bottles', decomposers: 'Leaf left in the two bags', carbon: 'The field and the river', nitrogen: 'Rings of the two trees', together: 'The air inside' })[S.p.setup], draw: plot1 },
      { title: S => ({ cycling: 'Where the 200 atoms of each bottle are', decomposers: 'Where the 10 g are now', carbon: 'How high should the water stand?', nitrogen: 'How far do bears carry the sea?', together: 'Where the 200 atoms are' })[S.p.setup], draw: plot2 }
    ],
    readouts, equation, eqNote: S => EQ_NOTE[S.p.setup],
    problems: [
      { source: 'NGSS MS-LS2-3 · CAST pattern: conservation', params: preset({}), q: 'A corked bottle garden weighs 5,000 g. In ten years the plant inside gains 190 g. How many grams did the air, water and soil inside lose together?', predict: { label: 'Lost by the rest', unit: 'g', tol: .01 }, measure: () => 190, working: 'The whole still weighs 5,000 g. What the plant gained, the rest lost: <b>190 g</b>, most of it water.' },
      { source: 'NGSS MS-LS2-3 · CAST pattern: accounting', params: preset({ setup: 'decomposers' }), q: '10 g of leaves went into a bag. A year later 6 g are left. The hood caught gas made from 3 g of leaf. How many grams stayed as crumbs or washed out?', predict: { label: 'Crumbs', unit: 'g', tol: .01 }, measure: () => 10 - 6 - 3, working: '10 − 6 = 4 g left the leaves. 4 − 3 = <b>1 g</b> stayed as crumbs or washed out. Most went into the air.' },
      { source: 'NGSS MS-LS2-3 · CAST pattern: rates', params: preset({ setup: 'carbon' }), q: 'Drained peat sinks 3 inches a year. How many feet does it sink in 40 years? (12 inches = 1 foot)', predict: { label: 'Sinks', unit: 'feet', tol: .01 }, measure: () => 3 * 40 / 12, working: '3 × 40 = 120 inches, and 120 ÷ 12 = <b>10 feet</b>, taller than a room.' },
      { source: 'NGSS MS-LS2-3 · CAST pattern: rates', params: preset({ setup: 'carbon', wl: .2, tules: true, years: 50 }), q: 'A field lies far below the river. It is flooded, and its tules add 4 cm of ground a year. How many metres does it gain in 50 years?', predict: { label: 'Gains', unit: 'm', tol: .02 }, measure: () => .04 * 50, working: '4 cm × 50 = 200 cm = <b>2 m</b>, if the field lies that far below the river. Once level with it, the ground rises only as fast as the water does.' },
      { source: 'NGSS MS-LS2-3 · CAST pattern: ratios', params: preset({ setup: 'nitrogen', fl: 4, fr: 4 }), q: 'Of every 100 nitrogen atoms in a spruce’s needles, 24 came from the sea. How many in 50 atoms?', predict: { label: 'From the sea', unit: 'atoms', tol: .01 }, measure: () => 24 / 2, working: '50 is half of 100, and half of 24 is <b>12</b>.' },
      { source: 'NGSS MS-LS2-3 · CAST pattern: reading a trend', params: preset({ setup: 'together' }), q: 'The air in a sealed world has 21 % oxygen and loses half a point each month. What percentage is left after 10 months?', predict: { label: 'Oxygen', unit: '%', tol: .01 }, measure: () => 21 - .5 * 10, working: '0.5 × 10 = 5 points, and 21 − 5 = <b>16 %</b>.' }
    ],
    walkthrough: [
      { title: 'Follow one atom', ask: 'In each bottle one carbon atom is marked, the large bright ball. In which soil will it keep moving for ten years?', reveal: '<b>In the living soil.</b> There it goes round: air, leaf, dead leaf, fungus, and back to the air. In baked soil it ends in a dead leaf and stays. Count the moves in the numbers under the stage.', params: preset({}) },
      { title: 'Pull one cork', ask: 'The left cork is out, the right one is in. After ten years, which bottle will be lighter?', reveal: '<b>The left one, by about 330 g.</b> Water dries off into the room. Out of the corked bottle nothing can leave. Now push the cork back in.', params: preset({ corkL: false }) },
      { title: 'Does rot need life?', ask: 'The left leaves were baked until nothing on them lived. The holes are open. Will the left bag rot more slowly?', reveal: '<b>No, just as fast.</b> New decomposers moved in from the ground. Now seal the bag as well: then nothing rots at all.', params: preset({ setup: 'decomposers', baked: true }) },
      { title: 'Can the ground come back?', ask: 'The field is flooded again and tules are planted. Will the ground rise?', reveal: '<b>Yes, but slowly: about 20 cm in 50 years.</b> Now set the water to −100 cm and watch 100 years. While it runs, plant tules and pull the gate up at about year 50.', params: preset({ setup: 'carbon', wl: .2, tules: true, years: 50 }) },
      { title: 'Do the bear’s job', ask: 'Four salmon a year go under the left tree, none under the right. Which slice will be wider after 50 years?', reveal: '<b>The left one.</b> Fungi and bacteria took the fish apart, and their nitrogen went up that trunk. In our model it is about 49 cm against 38 cm. Real differences may be smaller.', params: preset({ setup: 'nitrogen', fl: 4 }) },
      { title: 'The carriers', ask: 'The wall is open and the bears are back. The left tree stands 80 m from the water, the right one 10 m. Which will grow thicker?', reveal: '<b>The right one.</b> Fish do not climb the bank: bears carry them, and fewer the farther they walk. Now drag the left tree nearer.', params: preset({ setup: 'nitrogen', bears: true, distL: 80 }) },
      { title: 'A tree that does not need fish', ask: 'The same four salmon, but now the trees are alders. Will the left one win again?', reveal: '<b>No.</b> Look into the lens: bacteria in its root knobs split the nitrogen pairs of the air. Alder leaves held almost no nitrogen from the sea.', params: preset({ setup: 'nitrogen', fl: 4, tree: 'alder' }) },
      { title: 'One stream in, one stream out', ask: 'The coolers of the glass world stop. All its matter is still inside. How long can it go on?', reveal: '<b>About 20 minutes in full sun.</b> Matter can go round inside. Energy cannot: it must leave as warmth.', params: preset({ setup: 'together', cooling: false }) }
    ],
    quiz: [
      { q: 'A plant grows for ten years in a corked bottle. What happens to the total mass?', options: ['It goes up', 'It goes down', 'It stays the same', 'It doubles'], answer: 2, why: 'Nothing enters or leaves. The plant is built from atoms already inside.' },
      { q: 'Where does most of a rotting leaf go?', options: ['It turns into soil', 'Into the air as carbon dioxide', 'Into worms for ever', 'It disappears'], answer: 1, why: 'Decomposers break it down for food and breathe out its carbon. A small part stays as crumbs.' },
      { q: 'What would a forest be like without decomposers?', options: ['Cleaner', 'Just the same', 'Buried in dead leaves, with plants short of what they need', 'Warmer'], answer: 2, why: 'Decomposers hand the atoms of dead things back to the living.' },
      { q: 'Why does drained marsh ground sink?', options: ['Only because tractors press it', 'Air gets in and decomposers turn it into carbon dioxide', 'It melts', 'Fish eat it'], answer: 1, why: 'About half of the sinking is rotting. Pressing, burning and wind take the rest.' },
      { q: 'Air is 78 % nitrogen. Why can a spruce still run short of it?', options: ['Trees do not need nitrogen', 'The nitrogen is in pairs that no leaf can split', 'The air is too cold', 'Bears take it'], answer: 1, why: 'Some bacteria can split the pairs. Everything else gets its nitrogen through them.' },
      { q: 'In a sealed glass world, which sentence is right?', options: ['Matter and energy both go round', 'Matter goes round; energy flows through', 'Energy goes round; matter flows through', 'Neither matters'], answer: 1, why: 'The atoms stay. The energy arrives as light and leaves as warmth.' }
    ],
    notes: '<b>Where this comes from.</b><ul><li><b>The bottle:</b> David Latimer planted his in 1960 and says he watered it last in 1972.</li><li><b>Leaves:</b> in many field tests, letting animals into the bag made leaves rot about 27 % faster (García-Palacios, 2013).</li><li><b>The Delta:</b> its islands now lie 9 to 26 feet below sea level (US Geological Survey). A replanted marsh on Twitchell Island gained about 4 cm a year (Miller, 2008).</li><li><b>Salmon and spruce:</b> near salmon streams in Alaska spruces get about a fifth of their nitrogen from the sea, and beside the streams compared they added about three times as much wood a year (Helfield and Naiman, 2001). From 1997 to 2016 scientists laid 217,055 dead salmon on one bank of a stream; the trees there grew faster than before, but were still not clearly taller (Quinn, 2018). In California, vines beside the Mokelumne River also hold salmon nitrogen (Merz and Moyle, 2006).</li><li><b>Biosphere 2:</b> oxygen fell from 21 % to about 14 % in 16 months (Severinghaus, 1994).</li></ul>' +
      '<b>What the lab assumes.</b> All living stuff is counted as one simple, sugar-like recipe. Rates in the bottle, the effect of damp, and how much compost was in Biosphere 2 are estimates. The wall, the twin trees and our 49 cm against 38 cm are a model at the strong end of what is known. That alders grow alike with and without fish is what we expect, not a measurement. Why trees near salmon grow so much faster is not fully explained by nitrogen. Flooded marshes also give off some methane, which is left out. The bottle, bag and island show average results, not one real case.' +
      '<div class="pyq"><em>Misconceptions to catch</em> “Dead things rot by themselves.” Living decomposers do it. “The leaf becomes soil.” Most of it becomes gas. “Energy goes round like matter.” Atoms are used again; energy passes through once.</div>'
  });
  L.models = L.models || {};
  L.models['g7d-cycles'] = { NUT, CYC, cycNew, cycStep, cycRead, cycBooks, cycAfter, cycAnswer, DEC, decNew, decStep, decRead, decBooks, decLostAt, decAnswer, CAR, carNew, carStep, carRead, carBooks, carChange, carAnswer, NIT, nitNew, nitStep, nitRead, nitBooks, nitArrive, nitSeaShare, nitAnswer, nitFish, TOG, togNew, togStep, togRead, togBooks, togAfter, togHotAfter, togAnswer, SETUPS, PREDICT, preset };
})(window.InsightLab);
