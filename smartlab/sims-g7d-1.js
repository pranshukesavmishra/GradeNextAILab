/* ============================================================
   GRADE 7 · UNIT D · MATTER AND ENERGY IN ECOSYSTEMS
   7D-1  Populations and Limits
   (D1.1 Limiting resources · D1.2 Carrying capacity · D1.3 Reading real population data ·
    D1.4 Predicting the response to scarcity · D1.5 Competition for the same limiting resource)

   Five experiments, drawn in GL3 with the living things of a3-g7d.js:
     limits       Lake 226, cut in two by a curtain: which missing thing turns one half green
     capacity     Gause's Paramecium: two tubes, two starts, one carrying capacity
     data         the tule elk of Tomales Point, every one drawn, their yearly counts and the rain
     scarcity     the reindeer of St Matthew Island, every one drawn, and the lichen they live on
     competition  two kinds of Paramecium on one food
   The models come first and load without a page (the tests run them in a bare VM); only the drawing uses window.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
/* ============================================================================
   7D-1 POPULATIONS AND LIMITS — the models (no drawing, no DOM, no Date, no Math.random)
   Paste as it is into the lab file. ES2019, plain functions. Every number marked "estimate"
   is a chosen value, not a published one.

   ONE RULE FOR ALL THE RUNNING MODELS: they advance on their own fixed inner clock. You call
   xxxTo(J, p, time) with any time you like, from any frame rate, and get the same answer.
   Settings (p) may be changed between calls; they act from the next inner step.

   1 LAKE 226 (limits) — units: day, m, mg/m³ (= µg/L), kg
       lakeStart()                       → J   (one half of the lake)
       lakeTo(J, side, day)              → J   side = {c, n, p} sacks a week (0-10, 0-20, 0-4)
       lakeAdd(J, 'c'|'n'|'p', sacks)          tip extra sacks in now
       lakeLook(J)  → {day, algae, cells, secchi, lightAt(depth), dissolvedN, dissolvedP, fN, fP, fL,
                       limit:'phosphorus'|'nitrogen'|'light'|'none' (this moment), limitWeek (most of the last 7 days: use this on a label),
                       green 0..1, carbonFromAir_kg}
       lakeBalance(J) → {N:{in,water,algae,mud,err}, P:{…}, C:{…}} in kg; err is a share of what went in
       lakeDiskSeen(J, depth) → 0..1     contrast left on the white disk at that depth (0 = gone)
       lakeTurnedGreen(J) → bool         (algae over LAKE.greenAt)
   2 PARAMECIUM (capacity, competition) — units: day, mL, scoops of food, animals in the whole tube
       parStart(kinds, starts, opt) → T  kinds e.g. ['large'] or ['small','large'];
                                         starts = animals IN ONE SAMPLE (a sample is 0.5 mL of the 5 or 10 mL)
                                         opt = {vol: 5|10, seed}
       parTo(T, food, day)          → T  food = {bacteria, yeast} scoops a day (yeast optional)
       parLook(T) → {day, inTube[], inSample[], shown[], foodLeft 0..1, bacteria, yeast}
       T.days[i] = {day, kind[k]:{n, sample, count, births, deaths, removed}, eaten, poured, wasted}
       parLast(T) → the newest finished day;  parRest(kind, food, vol) → the number a sample settles at
       parBalance(T) → {animals[], food}  errors (should be 0)
       GAUSE4 = Gause's own counts, day by day
   3 ELK AND RAIN (data) — units: animals, year, % from the average rain year
       elkAt(year) → number | null       elkYears() → [years with a count]
       elkChange(from, to) → {from, to, change, share, missing} (change null if a year has no count)
       elkRun(from, to) → [{year, elk|null, rain|null, note|null}]
       rainAt(year) → % | null           rainInches(year)   rainWord(year) 'dry'|'usual'|'wet'|null
       elkDryYears(limit) → {small:{years, grew, fell}, large:{…}} dry years sorted by herd size before
       FREE_ELK = the herds outside the fence (few counts; leave the gaps)
   4 REINDEER (scarcity) — units: animals, year, tonnes of lichen, cm of lichen carpet
       reinStart({landed}) → R           reinYear(R, {rule, winter})  runs summer → next summer
       reinRun({landed, rule, winter}, toYear) → R with R.hist
       reinAt(R, 1957.4) → {herd, females, males, lichen (0..1), depth cm, carcasses, hunted, season}
       reinCarcasses(R, year) → bodies on the ground from the winter before that summer
       reinVerdict(R) → {word:'steady'|'running down'|'crash'|'gone'|'died out slowly', peak, peakYear, end}
       rule = 0 (off) or 20-3000 "every autumn hunt down to this many"; winter 'hard'|'mild'
   ============================================================================ */

/* ---------- small tools ---------- */
function g7Rng(seed) {                             // xorshift32: the same seed gives the same numbers, always
  let s = (Math.imul((seed | 0) + 0x9E3779B9, 2654435761) >>> 0) || 1;
  return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
function g7Poisson(mean, r) {                      // what a count reads when the true mean is `mean`
  if (!(mean > 0)) return 0;
  if (mean > 60) {
    const u = Math.max(1e-12, r()), v = r();
    return Math.max(0, Math.round(mean + Math.sqrt(mean) * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)));
  }
  const stop = Math.exp(-mean); let k = 0, q = r();
  while (q > stop) { k++; q *= r(); }
  return k;
}
function g7Clamp(x, a, b) { return x < a ? a : x > b ? b : x; }

/* ============================================================================
   1 · LAKE 226, Ontario, 1973 (Schindler 1974, Science 184:897-899)
   The real thing: one lake in "two equal areas", a vinyl curtain between; from late May 1973,
   20 equal weekly additions. BOTH halves: 3.16 g nitrate-N and 6.05 g sugar-C per m² a year. The NORTHEAST half
   also got 0.59 g phosphate-P per m² (his note 11). By 4 September it was covered by a bloom of the blue-green
   Anabaena spiroides; the other half stayed as it was before.
   THE RULES, as told to a student:
     a) Algae are built from a fixed recipe: 7 parts nitrogen, 1 part phosphorus, 40 parts carbon, by weight.
     b) They grow only as fast as the SCARCEST of nitrogen, phosphorus and light allows.
     c) Each day some algae die in the water and give their N and P back; some sink to the mud and take it along.
     d) Carbon is never short: what the sugar does not give, the air does.
     e) When nitrogen is the scarcest thing, some algae can take a little nitrogen from the air.
   ============================================================================ */
const LAKE = {
  area: 80000,        // m² each half (8 ha: estimate; the paper says only "two equal areas")
  depth: 5,           // m of stirred, sunlit top water (estimate)
  sackKg: 2.5,        // kg of the element itself in every sack, whichever kind (our choice: see LAKE_REAL)
  weeks: 20,          // Schindler 1974, note 11
  recN: 7, recC: 40,  // kg with each 1 kg of P (Redfield 106:16:1 by atoms = 41:7.2:1 by weight, rounded)
  chlPerP: 1,         // mg chlorophyll per mg P in algae (about 1; estimate)
  cellsPerChl: 1000,  // cells per mL for each mg/m³ of chlorophyll, 1 pg a cell (estimate; for the microscope drop)
  rmax: 0.42,         // per day, fastest growth (estimate)
  die: 0.11,          // per day, die in the water, N and P given back (estimate)
  sink: 0.04,         // per day, sink to the mud: 0.2 m a day through 5 m (estimate)
  KN: 20, KP: 3,      // mg/m³ in the water at which growth is half speed (estimates, of the usual size)
  kw: 0.34,           // per m, how fast plain lake water dims the light (estimate for a clear, slightly brown lake)
  kc: 0.02,           // per m for each mg/m³ of chlorophyll (usual published size 0.01-0.02)
  secchiK: 1.7,       // disk depth = 1.7 / dimming (Poole and Atkins 1929)
  fix: 0.010,         // per day: nitrogen taken from the air by some algae, only while N is the scarcest (estimate)
  natP: 0.10,         // mg/m³ a day of P from streams and rain (estimate: gives the 1-5 mg/m³ of an untouched lake)
  natN: 2.0,          // mg/m³ a day of N, the same (estimate; nature brings far more N than P)
  A0: 2.5, N0: 50, P0: 1.3,   // at the start: algae, dissolved N and P, mg/m³ (untouched lakes there hold 1-5 of chlorophyll)
  greenAt: 15,        // mg/m³: "turned green" for this lab (estimate; Schindler, note 6: over-fed lakes have blooms above 30)
  h: 0.05             // day, inner step
};
/* what the real halves got, in our sacks of 2.5 kg: the weekly 24.2 kg C, 12.6 kg N, 2.36 kg P on 8 ha */
const LAKE_REAL = {
  gPerM2Year: { c: 6.05, n: 3.16, p: 0.59 }, weeks: 20,
  sacksPerWeek: { c: 6.05 * 8e4 / 20 / 2500, n: 3.16 * 8e4 / 20 / 2500, p: 0.59 * 8e4 / 20 / 2500 },   // 9.7, 5.1, 0.94
  rounded: { northeast: { c: 10, n: 5, p: 1 }, southwest: { c: 10, n: 5, p: 0 } }
};
const lakeVol = function () { return LAKE.area * LAKE.depth; };                  // m³
const lakePerSack = function () { return LAKE.sackKg * 1e6 / lakeVol(); };       // mg/m³ that one sack adds (6.25)
function lakeStart() {
  const L = LAKE;
  return {
    k: 0, day: 0, h: L.h, A: L.A0, N: L.N0, P: L.P0, C: 0,
    mudA: 0, inN: L.N0 + L.recN * L.A0, inP: L.P0 + L.A0, inC: L.recC * L.A0, airN: 0, airC: 0, outC: 0, sacks: { c: 0, n: 0, p: 0 }, tally: [], hist: [[0, L.A0]]
  };                                               // everything per m³ of water: mg/m³; A in mg chlorophyll = mg of P held
}
function lakeAdd(J, kind, sacks) {
  const x = Math.max(0, sacks) * lakePerSack(); if (!(x > 0)) return J;
  if (kind === 'n') { J.N += x; J.inN += x; } else if (kind === 'p') { J.P += x; J.inP += x; } else { J.C += x; J.inC += x; }
  J.sacks[kind] += sacks; return J;
}
/* average light in the stirred layer, against the same layer with no algae in it: 1 = clear */
function lakeLight(A) {
  const L = LAKE, m = function (k) { return (1 - Math.exp(-k * L.depth)) / (k * L.depth); };
  return m(L.kw + L.kc * A) / m(L.kw);
}
function lakeFactors(J) {
  const fN = J.N / (J.N + LAKE.KN), fP = J.P / (J.P + LAKE.KP), fL = lakeLight(J.A);
  return { fN: fN, fP: fP, fL: fL, min: Math.min(fN, fP, fL) };
}
function lakeStepOne(J, side, h) {
  const L = LAKE, f = lakeFactors(J);
  J.N += L.natN * h; J.inN += L.natN * h; J.P += L.natP * h; J.inP += L.natP * h;
  const t = J.tally; t.push(f.min === f.fL ? 0 : f.min === f.fP ? 1 : 2); if (t.length > Math.round(7 / h)) t.shift();
  let grow = L.rmax * f.min * J.A * h, air = 0;                                   // mg chlorophyll (= mg P) per m³
  if (f.fN < f.fP && f.fN < f.fL) { air = L.fix * J.A * h * L.recN; J.N += air; J.inN += air; J.airN += air; }
  grow = Math.min(grow, J.P / L.chlPerP, J.N / L.recN);                           // never take more than is there
  const die = L.die * J.A * h, sink = L.sink * J.A * h;
  J.N += L.recN * (die - grow); J.P += die - grow; J.A += grow - die - sink; J.mudA += sink;
  // carbon: use the sugar first, then the air; spare carbon leaks back to the air
  J.C += L.recC * (die - grow);
  if (J.C < 0) { J.airC += -J.C; J.inC += -J.C; J.C = 0; }
  const leak = J.C * 0.1 * h; J.C -= leak; J.outC += leak;                        // 10 % a day (estimate)
  if (J.N < 0) J.N = 0; if (J.P < 0) J.P = 0;
}
function lakeTo(J, side, day) {
  const h = J.h, perWeek = Math.round(7 / h), end = Math.floor(Math.min(day, LAKE.weeks * 7) / h + 1e-6);
  while (J.k < end) {
    if (J.k % perWeek === 0) { lakeAdd(J, 'c', side.c || 0); lakeAdd(J, 'n', side.n || 0); lakeAdd(J, 'p', side.p || 0); }
    lakeStepOne(J, side, h); J.k++;
    J.day = J.k * h;
    if (J.k % Math.round(1 / h) === 0) J.hist.push([Math.round(J.day), J.A]);     // once a day
  }
  return J;
}
const lakeDim = function (A) { return LAKE.kw + LAKE.kc * A; };
function lakeSecchi(J) { return LAKE.secchiK / lakeDim(J.A); }                    // m
function lakeDiskSeen(J, depth) { return g7Clamp(1.02 * Math.exp(-3.93 / LAKE.secchiK * lakeDim(J.A) * depth) - 0.02, 0, 1); } // reaches 0 at the Secchi depth
function lakeLook(J) {
  const f = lakeFactors(J), L = LAKE;
  // "none" while every factor lets the algae grow at half speed or better
  const limit = f.min > 0.5 ? 'none' : f.min === f.fL ? 'light' : f.min === f.fP ? 'phosphorus' : 'nitrogen';
  // the scarcest thing for most of the last seven days: steady, for a label (the sacks come in pulses)
  const c = [0, 0, 0]; J.tally.forEach(function (q) { c[q]++; }); const top = c.indexOf(Math.max(c[0], c[1], c[2]));
  return {
    limitWeek: J.tally.length ? ['light', 'phosphorus', 'nitrogen'][top] : limit,
    day: J.day, algae: J.A, cells: J.A * L.cellsPerChl, secchi: lakeSecchi(J), lightAt: function (z) { return Math.exp(-lakeDim(J.A) * z); },
    dissolvedN: J.N, dissolvedP: J.P, fN: f.fN, fP: f.fP, fL: f.fL, limit: limit,
    netPerDay: L.rmax * f.min - L.die - L.sink, green: g7Clamp((J.A - L.A0) / 30, 0, 1), carbonFromAir_kg: J.airC * lakeVol() / 1e6
  };
}
function lakeTurnedGreen(J) { return J.A > LAKE.greenAt; }
function lakeBalance(J) {
  const kg = lakeVol() / 1e6, row = function (inn, water, algae, mud, out) {
    const err = inn > 0 ? (inn - water - algae - mud - out) / inn : 0;
    return { in: inn * kg, water: water * kg, algae: algae * kg, mud: mud * kg, toAir: out * kg, err: err };
  };
  return {
    N: row(J.inN, J.N, LAKE.recN * J.A, LAKE.recN * J.mudA, 0), P: row(J.inP, J.P, J.A, J.mudA, 0),
    C: row(J.inC, J.C, LAKE.recC * J.A, LAKE.recC * J.mudA, J.outC)
  };
}

/* ============================================================================
   2 · GAUSE'S TUBES (The Struggle for Existence, 1934, ch. V and Appendix Table 4)
   The real thing: 5 mL in a tube, 26 °C; every day one tenth (0.5 mL) was stirred up, taken out, counted
   and thrown away; the old liquid was drawn off and fresh bacteria, which do not multiply, were poured in.
   Every tube began with 2 animals in 0.5 mL (20 in the tube).
   Gause's 105 (small) and 64 (large) are VOLUMES, in units of one P. caudatum (his Table XI: "Maximal volume");
   the small kind has 0.39-0.43 of the volume of the large. In animals per 0.5 mL they are about 240 and 58.
   THE RULES:
     a) Each day's food is poured in at one moment. All animals eat from the same food until it is gone.
     b) Each kind turns food into new animals; each kind loses a fixed share a day to upkeep (it starves or dies).
     c) One sample (0.5 mL) is taken out each day: one tenth of all that is alive in a 5 mL tube.
     d) Nobody fights. What one eats, the other cannot.
   One scoop of bacteria = Gause's "half-loop" food in the tube for one day. One scoop of yeast = our own measure.
   ============================================================================ */
const GAUSE4 = {                                   // Appendix, Table 4, half-loop medium: animals per 0.5 mL, days 0-16
  small: [2, 3, 29, 92, 173, 210, 210, 240, null, null, 240, 219, 255, 252, 270, 240, 249],
  large: [2, 5, 22, 16, 39, 52, 54, 47, 50, 76, 69, 51, 57, 70, 53, 59, 57],
  small2x: [2, 6, 24, 75, 182, 264, 318, 373, 396, 443, 454, 420, 438, 492, 468, 400, 472],
  large2x: [2, 6, 31, 46, 76, 115, 118, 140, 125, 137, 162, 124, 135, 133, 110, 113, 127],
  mixSmall: [2, 8, 20, 66, 141, 162, 219, 153, 162, 150, 175, 260, 276, 285, 225, 222, 220],
  mixLarge: [2, 4, 29, 25, 24, null, null, null, 21, 15, 12, 9, 12, 6, 9, 3, 0]
};
const PAR = {
  // a: fastest births a day with food all round; m: share lost a day; bite: scoops one animal can clear in a day;
  // eatB, eatY: how readily it takes bacteria and yeast. a and m are set from Gause's growth (1.12 and 0.79 a day),
  // his levels (240 and 58) and the day the large kind was gone (16). bursaria: all estimates.
  small: { name: 'small Paramecium', latin: 'P. aurelia', a: 1.70, m: 0.25, bite: 1 / 530, eatB: 1, eatY: 0.1, um: 120 },
  large: { name: 'large Paramecium', latin: 'P. caudatum', a: 1.72, m: 0.62, bite: 1 / 274, eatB: 1, eatY: 0.1, um: 200 },
  green: { name: 'green Paramecium', latin: 'P. bursaria', a: 1.20, m: 0.30, bite: 1 / 320, eatB: 0.1, eatY: 1, um: 120 },
  half: 0.05,          // scoops in 5 mL at which eating slows to half speed (estimate; small, so the food is cleared)
  sampleMl: 0.5,       // mL taken out each day to be counted (Gause): one tenth of his 5 mL tube, one twentieth of a 10 mL one
  h: 0.005             // day, inner step
};
const parShare = function (vol) { return PAR.sampleMl / vol; };                  // the share of the tube that one sample is
function parStart(kinds, starts, opt) {
  const o = opt || {}, take = parShare(o.vol || 5), N = kinds.map(function (k, i) { return Math.max(0, Math.round(starts[i] || 0)) / take; });
  const T = {
    kinds: kinds.slice(), vol: o.vol || 5, take: take, seed: o.seed === undefined ? 1 : o.seed, h: o.h || PAR.h, k: 0, day: 0, N: N, N0: N.slice(), B: 0, Y: 0, B0: 0, Y0: 0,
    today: null, days: [], totB: kinds.map(function () { return 0; }), totD: kinds.map(function () { return 0; }), totR: kinds.map(function () { return 0; }), eaten: 0, poured: 0, wasted: 0
  };
  T.r = g7Rng(T.seed * 101 + 7);
  T.days.push({ day: 0, eaten: 0, poured: 0, wasted: 0, kind: N.map(function (n) { return { n: n, sample: n * take, count: Math.round(n * take), births: 0, deaths: 0, removed: 0 }; }) });
  parNewDay(T);
  return T;
}
function parNewDay(T) { T.today = { births: T.N.map(function () { return 0; }), deaths: T.N.map(function () { return 0; }), eaten: 0, poured: 0, fed: false }; }
function parEat(F, appetite, half, h) {            // food left after h days, exactly positive (implicit step)
  if (!(F > 0) || !(appetite > 0)) return F;
  const b = half + h * appetite - F; return (-b + Math.sqrt(b * b + 4 * F * half)) / 2;
}
function parStepOne(T, h) {
  const half = PAR.half * T.vol / 5;               // the same scoop is spread thinner in a bigger tube
  let wantB = 0, wantY = 0; const S = T.kinds.map(function (k) { return PAR[k]; });
  T.N.forEach(function (n, i) { wantB += n * S[i].bite * S[i].eatB; wantY += n * S[i].bite * S[i].eatY; });
  const B1 = parEat(T.B, wantB, half, h), Y1 = parEat(T.Y, wantY, half, h), gotB = T.B - B1, gotY = T.Y - Y1;
  T.B = B1; T.Y = Y1; T.eaten += gotB + gotY; T.today.eaten += gotB + gotY;
  T.N = T.N.map(function (n, i) {
    if (!(n > 0)) return 0;
    const s = S[i], ate = (wantB > 0 ? gotB * n * s.bite * s.eatB / wantB : 0) + (wantY > 0 ? gotY * n * s.bite * s.eatY / wantY : 0);
    const b = ate * s.a / s.bite, d = s.m * n * h;                                // a / bite = new animals from one scoop
    T.today.births[i] += b; T.today.deaths[i] += d; T.totB[i] += b; T.totD[i] += d;
    return n + b - d;
  });
}
function parPour(T, food) {
  T.B = Math.max(0, food.bacteria || 0); T.Y = Math.max(0, food.yeast || 0); T.B0 = T.B; T.Y0 = T.Y;
  T.poured += T.B + T.Y; T.today.poured = T.B + T.Y; T.today.fed = true;
}
function parEndDay(T) {                            // stir, take one tenth, count it, draw off the old liquid
  const day = Math.round(T.k * T.h), left = T.B + T.Y, row = { day: day, eaten: T.today.eaten, poured: T.today.poured, wasted: left, kind: [] };
  T.N = T.N.map(function (n, i) {
    const take = n * T.take; let after = n - take; const d = T.today;
    row.kind.push({ n: n, sample: take, count: g7Poisson(take, T.r), births: d.births[i], deaths: d.deaths[i], removed: take });
    T.totR[i] += take;
    if (after < 0.5) { d.deaths[i] += after; row.kind[i].deaths += after; T.totD[i] += after; after = 0; }   // less than half an animal is none
    return after;
  });
  T.wasted += left; T.B = 0; T.Y = 0; T.days.push(row); parNewDay(T);
}
function parTo(T, food, day) {
  const per = Math.round(1 / T.h), end = Math.floor(day / T.h + 1e-6);
  while (T.k < end) {
    if (!T.today.fed) parPour(T, food);
    parStepOne(T, T.h); T.k++; T.day = T.k * T.h;
    if (T.k % per === 0) parEndDay(T);
  }
  return T;
}
function parLook(T) {
  const f0 = T.B0 + T.Y0, last = T.days[T.days.length - 1];
  return {
    day: T.day, inTube: T.N.slice(), inSample: T.N.map(function (n) { return n * T.take; }), shown: last.kind.map(function (q) { return q.count; }),
    bacteria: T.B, yeast: T.Y, foodLeft: f0 > 0 ? (T.today.fed ? (T.B + T.Y) / f0 : 1) : 0
  };
}
function parLast(T) { return T.days[T.days.length - 1]; }
function parRest(kind, food, vol) { const T = parTo(parStart([kind], [20], { vol: vol || 5 }), food, 80); return parLast(T).kind[0].sample; }
function parBalance(T) {
  return {
    animals: T.N.map(function (n, i) { return (T.N0[i] + T.totB[i] - T.totD[i] - T.totR[i] - n) / Math.max(1, T.N0[i] + T.totB[i]); }),
    food: (T.poured - T.eaten - T.wasted - T.B - T.Y) / Math.max(1e-9, T.poured)
  };
}
/* the day on which kind i first reads less than one animal in a sample (true number), or null */
function parLostDay(T, i) { const q = T.days.find(function (d) { return d.day > 0 && d.kind[i].sample < 1; }); return q ? q.day : null; }

/* ============================================================================
   3 · TULE ELK, Tomales Point, and the rain
   COUNTS 1978-2020: National Park Service chart "Tomales Point Tule Elk Population from 1978 to 2020"
     nps.gov/pore/learn/nature/upload/graph_tule_elk_population_tomales_point_1978-2020.pdf
     The numbers are not printed on the chart. They were measured from the drawn line inside the PDF (it is a vector drawing);
     every one of the 42 points fell within 0.1 of a whole number, and the ones the Park prints elsewhere agree
     (585 in 2007, 283 in 2015, 293 in 2020, "around 550" in 1998, 17 set free in autumn 1978). No count in 2010.
   2021-2023: the Park's page "Tule Elk at Tomales Point FAQ" (tule_elk_tomales_point_faq.htm): 221, 262, 315. (Its 2024 text gives
     264 for 2022, but its own "20.2 % increase" to 315 fits 262.)
   WATCH: 1998 (552) — the study by McCrea Cobb for the Park (Research Project Summary, July 2006) leaves it out:
     "believed to be incorrect as the result of a double population count". In 1998-99 the Park also moved 45 elk OUT
     of the fence, and tried birth control on some cows (tule_elk.htm). So the fall of 1999 is not proof of crowding.
   WHY IT FELL, in the Park's words: "overpopulation and poor forage quality"; "no evidence that the population decline is due to
     dehydration and a lack of water"; the land there can feed about 350 (news release 31 March 2021).
   RAIN: NPS chart "Annual Percentage of Rainfall Compared to the 37-year Running Average from 1987-2023" (Olema Valley,
     Bear Valley station OVYC1), rain year 1 October to 30 September, average 37.91 inches. Bar heights measured from the
     picture: good to 1 % either way.
   ============================================================================ */
const ELK = (function () {
  const v = [17, 15, 15, 17, 24, 32, 41, 55, 70, 82, 96, 109, 132, 169, 205, 220, 241, 288, 381, 465, 552, 476, 451, 420, 416, 382, 338, 430, 518, 585, 459, 422, null, 487, 540, 356, 286, 283, 290, 403, 432, 445, 293, 221, 262, 315], o = {};
  v.forEach(function (n, i) { o[1978 + i] = n; }); return o;
})();
const RAIN = (function () {
  const v = [-29, -30, -1, -31, -34, -15, 16, -32, 67, 22, 5, 92, 25, -2, -38, 4, -7, -17, 20, 48, -22, -17, -16, 26, 36, -13, -16, -36, -15, 0, 48, -25, 29, -42, -62, 4, 59], o = {};
  v.forEach(function (n, i) { o[1987 + i] = n; }); return o;
})();
const RAIN_MEAN_IN = 37.91;
const ELK_NOTE = { 1978: 'ten were brought in; 17 were set free that autumn', 1998: 'may have been counted twice', 1999: '45 were moved away about now', 2010: 'nobody counted' };
/* the herds with no fence round them (Limantour + Drakes Beach); only years with both counts. 2017: nps.gov/articles/winter-tule-elk-
   census-completed-at-point-reyes.htm; 2019-2023: the Park FAQ above; 2012 and 2014: Center for Biological Diversity, 16 April 2015
   (second hand). In 2012-14 the fenced herd went 540 → 286 while these went 160 → 212; in 2019-20, 445 → 293 against 302 → 294.
   These herds were small and growing on wide land, so this is a comparison, not a fair test of one cause. */
const FREE_ELK = {
  1998: { total: 28, note: 'set free near Limantour' },
  2012: { limantour: 94, drakes: 66, total: 160, second: true }, 2014: { limantour: 120, drakes: 92, total: 212, second: true },
  2017: { limantour: 145, drakes: 112, total: 257 }, 2019: { limantour: 164, drakes: 138, total: 302 },
  2020: { limantour: 155, drakes: 139, total: 294 }, 2021: { limantour: 169, drakes: 151, total: 320 }, 2023: { limantour: 199, drakes: 188, total: 387 }
};
const ELK_FROM = 1978, ELK_TO = 2023;
function elkAt(y) { const v = ELK[Math.round(y)]; return v === undefined ? null : v; }
function elkYears() { return Object.keys(ELK).map(Number).filter(function (y) { return ELK[y] !== null; }); }
function rainAt(y) { const v = RAIN[Math.round(y)]; return v === undefined ? null : v; }
function rainInches(y) { const r = rainAt(y); return r === null ? null : RAIN_MEAN_IN * (1 + r / 100); }
function rainWord(y) { const r = rainAt(y); return r === null ? null : r <= -10 ? 'dry' : r >= 10 ? 'wet' : 'usual'; }
function elkChange(a, b) {
  const x = elkAt(a), z = elkAt(b), missing = [a, b].filter(function (y) { return elkAt(y) === null; });
  if (missing.length) return { from: x, to: z, change: null, share: null, missing: missing };
  return { from: x, to: z, change: z - x, share: z / x, missing: missing };
}
function elkRun(a, b) { const o = [], lo = Math.min(a, b), hi = Math.max(a, b); for (let y = lo; y <= hi; y++) o.push({ year: y, elk: elkAt(y), rain: rainAt(y), note: ELK_NOTE[y] || null }); return o; }
/* a dry year Y: the count at the end of the year before, against the count in Y */
function elkDryYears(limit) {
  const L = limit || 250, out = { small: { years: [], grew: 0, fell: 0 }, large: { years: [], grew: 0, fell: 0 } };
  Object.keys(RAIN).map(Number).forEach(function (y) {
    if (rainWord(y) !== 'dry') return; const c = elkChange(y - 1, y); if (c.change === null) return;
    const g = c.from < L ? out.small : out.large; g.years.push(y); if (c.change > 0) g.grew++; else if (c.change < 0) g.fell++;
  });
  return out;
}

/* ============================================================================
   4 · REINDEER, St Matthew Island, Alaska (Klein 1968, J. Wildlife Management 32:350-367)
   The real thing: 24 females and 5 males landed 20 August 1944; 1,350 in 1957; 6,000 in summer 1963; the winter of
   1963-64 had the deepest snow in 20 years on record next door; 42 in 1966, all females but one, and no calves since. Island 128 square
   miles (332 km²). Lichen mat 8-12 cm deep where never grazed; seldom over 1 cm on the old winter range in 1963.
   Net growth about 29 % a year in 1957 and 17 % in 1963.
   ARGUED: Miller, Barry and Calvert (2005, Rangifer 25:185-197) hold that the deep snow, not the lost lichen, was the main killer.
   In this model both are needed: the hard winter alone kills nobody while the carpet is thick, and a mild winter only slows the crash.
   ONE YEAR, in this order (that is how it is told):
     summer  the herd is counted
     autumn  the hunters' rule: if there are more than N, the herd is cut to N
     winter  each reindeer needs 1 tonne of lichen and tramples as much again; it can dig down to only a part of what is there.
             If the food reached is less than 70 % of the need, animals starve; bulls first, worn out by the autumn fights
     spring  calves are born: fewer when the winter was hungry, none if there is less than one bull for 50 cows
     summer  the lichen grows back, 6 % a year at best
   ============================================================================ */
const REIN = {
  km2: 332,            // Klein 1968: 128 square miles
  tPerHa: 1.35,        // tonnes of winter lichen per hectare, averaged over the whole island at the start (estimate)
  depth0: 10,          // cm of carpet at the start (Klein: 8-12 cm where never grazed)
  regrow: 0.06,        // a year at best (estimate; lichen mats take decades)
  seed: 0.0005,        // share of the full carpet that comes back each year from crumbs, so bare ground is not for ever (estimate)
  need: 1.0, trample: 1.0,   // tonnes a year eaten, and spoiled underfoot, by one animal (estimates)
  reach: 0.35,         // share of the lichen that can be dug out in a usual winter (estimate)
  hard: 0.18,          // in the hard winter of 1963-64 only this share of that (estimate, fitted to the 42)
  enough: 0.70,        // share of the need at which none starve (estimate)
  starve: 2.0,         // females alive after = (share found / 0.70)²; males: that squared again (fitted: 42 left, no working bull)
  calf: 0.725,         // calves a year for each female of any age, that live to summer (Klein: 75 per 100 adult cows in 1957)
  dF: 0.05, dM: 0.08,  // share that dies each year of other causes (estimates; Klein found twice as many dead bulls)
  bull: 0.02,          // fewer than one bull for 50 cows: no calves (estimate)
  life: 16,            // no reindeer here lives longer than this (about): a herd with no calves for so long is gone
  y0: 1944, y1: 1994, hardYear: 1963
};
const reinFull = function () { return REIN.km2 * 100 * REIN.tPerHa; };           // tonnes at the start
function reinStart(o) {
  const n = Math.max(2, Math.round((o && o.landed) || 29)), F = Math.min(n - 1, Math.max(1, Math.round(n * 24 / 29)));
  const L = reinFull();
  return { y: REIN.y0, F: F, M: n - F, L: L, barren: 0, dead: 0, hist: [], tot: { eaten: 0, trampled: 0, regrown: 0, born: 0, died: 0, hunted: 0 }, n0: n };
}
function reinYear(R, o) {
  const K = REIN, full = reinFull(), rule = o && o.rule > 0 ? o.rule : 0, N = R.F + R.M;
  const row = { y: R.y, herd: N, F: R.F, M: R.M, L: R.L, lichen: R.L / full, depth: K.depth0 * R.L / full, carcassesBefore: R.dead };
  // autumn
  let F = R.F, M = R.M, hunted = 0;
  if (rule && N > rule) { hunted = N - rule; F *= rule / N; M *= rule / N; }
  const n1 = F + M;
  // winter
  const snow = R.y === K.hardYear && (!o || o.winter !== 'mild') ? K.hard : 1;
  const can = R.L * K.reach * snow, want = n1 * K.need, eaten = Math.min(can, want), fed = want > 0 ? eaten / want : 1;
  const trampled = Math.min(R.L - eaten, eaten * K.trample);
  const live = Math.pow(Math.min(1, fed / K.enough), K.starve);
  let F2 = F * live * (1 - K.dF), M2 = M * live * live * (1 - K.dM);
  // spring
  const calves = M2 >= 0.5 && M2 >= F2 * K.bull ? F2 * K.calf * g7Clamp((fed - 0.4) / 0.6, 0, 1) : 0;
  R.barren = calves > 0 ? 0 : R.barren + 1;
  if (R.barren >= K.life || F2 + M2 < 0.5) { F2 = 0; M2 = 0; }
  const died = n1 - F2 - M2;
  // summer
  const L1 = R.L - eaten - trampled, regrown = Math.min(full - L1, K.regrow * L1 * (1 - L1 / full) + K.seed * full);
  row.hunted = hunted; row.eaten = eaten; row.trampled = trampled; row.regrown = regrown; row.fed = fed; row.carcasses = died; row.calves = calves;
  row.F1 = F; row.M1 = M; row.F2 = F2; row.M2 = M2; row.L1 = L1;
  R.hist.push(row);
  R.F = F2 + calves / 2; R.M = M2 + calves / 2; R.L = L1 + regrown; R.dead = died; R.y++;
  const T = R.tot; T.eaten += eaten; T.trampled += trampled; T.regrown += regrown; T.born += calves; T.died += died; T.hunted += hunted;
  return R;
}
function reinRun(o, toYear) { const R = reinStart(o), end = toYear || REIN.y1; while (R.y < end) reinYear(R, o); return R; }
/* the state at any moment, smooth inside the year (the year runs from the summer count):
   0-0.2 summer, 0.2-0.3 hunt, 0.3-0.7 winter, 0.7-0.8 calves, 0.8-1 the lichen grows */
function reinAt(R, t) {
  const full = reinFull(), last = R.hist[R.hist.length - 1];
  if (!R.hist.length || t >= R.y) return { herd: R.F + R.M, females: R.F, males: R.M, lichen: R.L / full, depth: REIN.depth0 * R.L / full, carcasses: R.dead, hunted: last ? last.hunted : 0, season: 'summer' };
  const q = R.hist[g7Clamp(Math.floor(t) - REIN.y0, 0, R.hist.length - 1)], u = g7Clamp(t - q.y, 0, 1), nx = R.hist[q.y - REIN.y0 + 1] || { F: R.F, M: R.M, L: R.L };
  const mix = function (a, b, x) { return a + (b - a) * x; }, part = function (a, b) { return g7Clamp((u - a) / (b - a), 0, 1); };
  const h = part(0.2, 0.3), w = part(0.3, 0.7), c = part(0.7, 0.8), g = part(0.8, 1);
  const of = function (a, b, d, e) { return c > 0 ? mix(d, e, c) : w > 0 ? mix(b, d, w) : mix(a, b, h); };
  const F = of(q.F, q.F1, q.F2, nx.F), M = of(q.M, q.M1, q.M2, nx.M), L = g > 0 ? mix(q.L1, nx.L, g) : mix(q.L, q.L1, w);
  return {
    herd: F + M, females: F, males: M, lichen: L / full, depth: REIN.depth0 * L / full, carcasses: w > 0 ? q.carcasses * w : q.carcassesBefore, hunted: q.hunted * h,
    season: u < 0.2 || u >= 0.8 ? 'summer' : u < 0.3 ? 'autumn' : u < 0.7 ? 'winter' : 'spring'
  };
}
function reinCarcasses(R, year) { const q = R.hist.find(function (r) { return r.y === year - 1; }); return q ? q.carcasses : 0; }
/* the largest herd the lichen can feed for ever: the most it can regrow in a year, shared among the herd */
function reinForever() { const full = reinFull(); return (REIN.regrow * full / 4 + REIN.seed * full) / (REIN.need + REIN.trample); }
function reinVerdict(R) {
  const all = R.hist.map(function (r) { return r.herd; }).concat([R.F + R.M]), end = all[all.length - 1];
  let peak = 0, at = 0, drop = 0, dropAt = null;
  all.forEach(function (n, i) { if (n > peak) { peak = n; at = i; } if (i && all[i - 1] > 50) { const hunted = R.hist[i - 1].hunted, d = 1 - n / Math.max(1, all[i - 1] - hunted); if (d > drop) { drop = d; dropAt = REIN.y0 + i; } } });
  const L = R.L / reinFull(), n = R.hist.length;
  const last = R.hist[n - 1], over = last && last.F1 + last.M1 > reinForever();   // more mouths than the best regrowth can feed
  const word = drop > 0.5 ? (end < 1 ? 'gone' : 'crash') : end < 1 ? 'died out slowly' : over ? 'running down' : 'steady';
  return { word: word, peak: peak, peakYear: REIN.y0 + at, end: end, worstYear: dropAt, worstDrop: drop, lichen: L };
}
  /* ============================================================
     THE LAB — set-ups, settings, the clock
     ============================================================ */
  const SETUPS = [
    { value: 'limits', label: 'One lake, cut in two', teaches: ['D1.1'] },
    { value: 'capacity', label: 'Start with 2, start with 200', teaches: ['D1.2'] },
    { value: 'data', label: 'Forty years of elk', teaches: ['D1.3'] },
    { value: 'scarcity', label: 'Reindeer on an island', teaches: ['D1.4'] },
    { value: 'competition', label: 'Two kinds, one food', teaches: ['D1.5'] }
  ];
  const BASE = { setup: 'limits', CA: 10, NA: 20, PA: 0, CB: 10, NB: 5, PB: 1, disk: 3, startA: 2, startB: 200, foodA: 1, foodB: 1, vol: 5, y0: 2012, y1: 2014, rain: true, line: true, from: 1944, land: 29, rule: 0, hard: true, sx: .5, sy: -.2, partner: 'aurelia', n1: 2, n2: 2, bact: 1, yeast: 0 };
  const preset = o => Object.assign({}, BASE, o);
  const ELKN = elkRun(1978, 2023).map(r => r.elk), COMPD = 30, CAPD = 16, WK = LAKE.weeks;
  const SMAX = { C: 15, N: 25, P: 4 };      // the most sacks a boat takes in a week
  const loadOf = (p, k) => ({ C: p['C' + k], N: p['N' + k], P: p['P' + k] }), sideOf = L => ({ c: L.C, n: L.N, p: L.P });
  const memo = (f, key) => { const M = {}; let n = 0; return p => { const k = key(p); if (M[k] === undefined) { if (++n > 60) { Object.keys(M).forEach(q => delete M[q]); n = 1; } M[k] = f(p); } return M[k]; }; };

  /* the answers: each works the experiment out to its end from the settings */
  const lakeEnd = memo(p => { const o = {}; ['A', 'B'].forEach(k => { const J = lakeStart(); lakeTo(J, sideOf(loadOf(p, k)), WK * 7); o[k] = { green: lakeTurnedGreen(J), look: lakeLook(J) }; }); return o; }, p => ['CA', 'NA', 'PA', 'CB', 'NB', 'PB'].map(k => p[k]).join());
  const lakeAnswer = p => { const e = lakeEnd(p); return e.A.green && e.B.green ? 'both' : e.A.green ? 'A' : e.B.green ? 'B' : 'none'; };
  function lakeWhy(p) {
    const e = lakeEnd(p), a = lakeAnswer(p), noP = k => p['P' + k] === 0, noN = k => p['P' + k] > 0 && !e[k].green;
    if (a === 'none') return ['CA', 'NA', 'PA', 'CB', 'NB', 'PB'].every(k => !p[k]) ? 'Nothing was added, and the lake stayed as it had always been.' : noP('A') && noP('B') ? 'Neither half got phosphorus, and that is what this lake is short of. Extra nitrogen and sugar lie in the water unused.' : 'Neither half had everything algae need. The one missing thing held them back.';
    if (a === 'both') return 'Both halves got the thing this lake was short of, phosphorus, and enough nitrogen to go with it.';
    const w = a === 'A' ? 'left' : 'right', o = a === 'A' ? 'B' : 'A'; return 'The ' + w + ' half got phosphorus, the one thing this lake was short of. ' + (noP(o) ? 'The other half never got any, so its nitrogen could not be used.' + (p.NA !== p.NB || p.CA !== p.CB ? ' But more than one thing differed here. In the real experiment of 1973 only phosphorus did: try it.' : '') : noN(o) ? 'The other half got phosphorus too, but then ran short of nitrogen.' : '');
  }
  const capEnd = memo(p => ['A', 'B'].map(k => { const T = parStart(['large'], [p['start' + k]], { vol: +p.vol }); parTo(T, { bacteria: p['food' + k] }, CAPD); return parLast(T).kind[0].sample; }), p => [p.startA, p.startB, p.foodA, p.foodB, p.vol].join());
  const capAnswer = p => { const [a, b] = capEnd(p); return a < .5 && b < .5 ? 'none' : Math.abs(a - b) <= (p.foodA === p.foodB ? .12 * Math.max(a, b) : .75) ? 'same' : a > b ? 'A' : 'B'; };
  const scoop = v => String(v).replace(/^0\.25$/, 'a quarter of a scoop').replace(/^0\.5$/, 'half a scoop').replace(/^0\.75$/, 'three quarters of a scoop').replace(/^0$/, 'no food').replace(/^1$/, '1 scoop').replace(/^([\d.]+)$/, '$1 scoops');
  function capWhy(p) {
    const [a, b] = capEnd(p), w = capAnswer(p); if (!p.startA && !p.startB) return 'Nobody was put in, so nobody was born. Food alone makes no animals.'; if (w === 'none') return 'With no food nothing is born, the animals starve, and a sample is taken out each day besides.';
    if (w === 'same') return 'Both settle near ' + f0((a + b) / 2) + ' in a sample. The food that comes each day sets that number, not the start: the carrying capacity.';
    if (!p.startA || !p.startB) return 'Where nobody starts, nobody is born.'; return 'Tube ' + w + ' gets more food each day, so more animals can live there. Its carrying capacity is higher.';
  }
  const span = p => { const a = Math.min(p.y0, p.y1), b = Math.max(p.y0, p.y1); return a === b ? [a, b === 2023 ? b : b + 1, b === 2023] : [a, b, false]; };
  const Y0 = p => span(p)[0] - (span(p)[2] ? 1 : 0), Y1 = p => span(p)[1];
  const dryCount = p => { let d = 0, n = 0; for (let y = Y0(p) + 1; y <= Y1(p); y++) { const w = rainWord(y); if (w) { n++; if (w === 'dry') d++; } } return { d, n }; };
  function rainPhrase(p) { const c = dryCount(p); return !c.n ? 'The rain was not recorded for these years.' : c.d === c.n ? (c.n === 1 ? 'That year was dry.' : c.n === 2 ? 'Both of those years were dry.' : 'All ' + c.n + ' of those years were dry.') : c.d ? c.d + ' of the ' + c.n + ' years with a rain record ' + (c.d === 1 ? 'was' : 'were') + ' dry.' : 'None of those years was dry.'; }
  function dataAsk(p) {
    const a = Y0(p), b = Y1(p), n = elkAt(a); if (n == null) return 'Nobody counted the elk in ' + a + '. What can the two flags tell you about the change up to ' + b + '?';
    return 'In ' + a + ' there are <b>' + n + ' elk</b>. ' + rainPhrase(p) + ' By ' + b + ' the herd will…';
  }
  const dataOptions = p => [{ v: 'up', label: 'Grow' }, { v: 'same', label: 'Stay about the same' }, { v: 'down', label: 'Lose a small part' }, { v: 'half', label: 'Lose about a third or more' }, { v: 'none', label: 'You cannot tell' }];
  function dataAnswer(p) { const c = elkChange(Y0(p), Y1(p)); if (c.change === null) return 'none'; return c.share > 1.05 ? 'up' : c.share >= .95 ? 'same' : c.share > .72 ? 'down' : 'half'; }
  function dataWhy(p) {
    const a = Y0(p), b = Y1(p), c = elkChange(a, b); if (c.change === null) return 'Nobody counted in 2010. A missing count is missing: it is not zero, and it must not be guessed.';
    const t = c.from + ' → ' + c.to + ' elk. ', q = dryCount(p), fell = c.change < 0, small = c.from < 250; if (a <= 1998 && b >= 1998 && b - a < 6) return t + 'Take care: the Park thinks some elk were counted twice in 1998.';
    if (!q.n) return t + 'No rain record goes back this far, so rain cannot be named as a reason or ruled out.'; if (Math.abs(c.share - 1) <= .05) return t + 'That is hardly a change at all. A count can be a few animals out.';
    if (q.d === q.n) return t + (fell ? (q.n === 1 ? 'It was a dry year' : 'Every year was dry') + ', which makes poor food, and the herd was large, so there was little to spare.' : 'Dry, and still it grew' + (small ? ': the herd was small and had food to spare.' : '.'));
    if (!q.d) return t + (fell ? 'No year was dry, and still the herd fell. Drought is not the only reason a herd shrinks.' : 'No year was dry. That fits a growing herd, but it is not proof.');
    let rose = true, prev = null; for (let y = a; y <= b; y++) { const n = elkAt(y); if (n == null) continue; if (prev != null && n <= prev) rose = false; prev = n; }
    if (!rose && b - a > 5) return t + 'But the herd rose and fell in between, and two counts hide that. Look at the graph: compare short spans, year by year, with the rain.';
    return t + 'Some years were dry and some were not (' + q.d + ' of ' + q.n + ' dry)' + (small && !fell && rose ? ', and the small herd grew through them all. It had food to spare.' : ', so these two counts alone cannot tell you why. Move the flags closer together and compare year by year.');
  }
  /* the island: a run from the landing, or from 1963 on with the student's rule */
  const scarEndY = p => p.from === 1963 && !p.rule && p.hard ? 1966 : 1994;
  const scarRun = memo(p => { const o = { rule: p.rule, winter: p.hard ? 'hard' : 'mild' }, R = reinStart({ landed: p.from === 1963 ? 29 : p.land }); while (R.y < 1994) reinYear(R, p.from === 1963 && R.y < 1963 ? {} : o); return R; }, p => [p.from, p.from === 1963 ? 0 : p.land, p.rule, p.hard].join());
  const herdAt = (p, y) => reinAt(scarRun(p), y).herd;
  const scarAsk = p => scarEndY(p) === 1966 ? 'Summer 1963. <b>' + fmt(Math.round(herdAt(p, 1963) / 100) * 100) + ' reindeer</b>. The lichen under them is nearly gone, and a hard winter is coming. How many are alive in 1966?' : (p.from === 1963 ? 'It is 1963, with about ' + fmt(Math.round(herdAt(p, 1963) / 100) * 100) + ' reindeer and ' + (p.hard ? 'a hard' : 'a mild') + ' winter to come. ' : '<b>' + p.land + ' reindeer</b> land in 1944. ') + (p.rule ? 'Every autumn hunters bring the herd down to <b>' + fmt(p.rule) + '</b>.' : 'Nobody hunts them.') + ' What will have happened by 1994?';
  const scarOptions = p => scarEndY(p) === 1966 ? [{ v: 'all', label: 'About as many as now' }, { v: 'half', label: 'About half' }, { v: 'tenth', label: 'About a tenth' }, { v: 'few', label: 'Fewer than 100' }] : [{ v: 'steady', label: 'A steady herd, with food to spare' }, { v: 'run', label: 'It looks steady, but the food is running out' }, { v: 'crash', label: 'A large herd, then many starve' }].concat(p.from === 1963 ? [{ v: 'cut', label: 'Cut down by the hunters, then steady' }] : [{ v: 'low', label: 'It never grew large' }]);
  const scarVer = memo(p => reinVerdict(scarRun(p)), p => [p.from, p.from === 1963 ? 0 : p.land, p.rule, p.hard].join());
  function scarAnswer(p) {
    if (scarEndY(p) === 1966) { const a = herdAt(p, 1963), b = herdAt(p, 1966); return b < 100 ? 'few' : b < .25 * a ? 'tenth' : b < .75 * a ? 'half' : 'all'; }
    const v = scarVer(p), end = herdAt(p, 1994); if (v.worstDrop > .5 || (!p.rule && v.peak > 200 && end < v.peak * .3)) return 'crash'; if (end < 10) return p.from === 1963 ? 'cut' : 'low';
    const L0 = reinAt(scarRun(p), 1963).lichen, L1 = reinAt(scarRun(p), 1993.99).lichen, cut = p.from === 1963 && p.rule && p.rule < .5 * herdAt(p, 1963);      // cut down and saved only if the food has begun to come back
    return v.word === 'running down' || (cut && L1 <= L0) ? 'run' : cut ? 'cut' : 'steady';
  }
  function scarWhy(p) {
    const v = scarVer(p), a = scarAnswer(p), end = herdAt(p, 1994), L = reinAt(scarRun(p), 1993.99).lichen;
    if (scarEndY(p) === 1966) return f0(herdAt(p, 1966)) + ' were left, as in the real count of 42. Thousands had to live on what little lichen was left under deep snow.';
    const R0 = scarRun(p), last = R0.hist[R0.hist.length - 1], falls = last.eaten + last.trampled > last.regrown, left = 'In 1994 ' + f0(end) + ' are alive, and ' + f0(L * 100) + ' % of the lichen is left. ';
    if (a === 'crash' && p.from === 1963 && p.rule && p.rule < 3000) return 'The hunters came too late. By 1963 so little lichen was left that even ' + fmt(p.rule) + ' reindeer ate more than grew back, and most of them starved. ' + left;
    if (a === 'crash') return 'The herd reached ' + fmt(Math.round(v.peak / 100) * 100) + ' and ate the lichen faster than it grows back. Then most of them starved. ' + (!p.rule && end < 1 && p.land === 29 && p.hard ? 'In the real count of 1966 only 42 were left, nearly all of them females, and no calves were born after that. The herd died out, and then the lichen could grow back.' : left);
    if (a === 'cut') return left + 'This herd shrank because hunters shot reindeer, not because they starved. With so few mouths the lichen has begun to grow back.';
    if (a === 'run') return left + 'The herd looks well, but every year it takes more than grows back. This rule is too high to last for ever.';
    if (a === 'low') return 'The herd stayed too small to last.'; return left + (falls ? 'The lichen still shrinks a little each year, but more slowly each time, and it will level off. This herd can last.' : 'The herd takes no more than grows back, so this can go on.');
  }
  const compKinds = p => [p.partner === 'bursaria' ? 'green' : 'small', 'large'], compFood = p => ({ bacteria: p.bact, yeast: p.yeast });
  const compEnd = memo(p => { const T = parStart(compKinds(p), [p.n1, p.n2], {}); parTo(T, compFood(p), COMPD); return { s: parLast(T).kind[0].sample, l: parLast(T).kind[1].sample, ls: parLostDay(T, 0), ll: parLostDay(T, 1) }; }, p => [p.partner, p.n1, p.n2, p.bact, p.yeast].join());
  const compAnswer = p => { const e = compEnd(p), a = e.s >= 1, b = e.l >= 1; return a && b ? 'both' : a ? 's' : b ? 'l' : 'none'; };
  const foodSaid = p => [p.bact ? scoop(p.bact) + ' of bacteria' : '', p.yeast ? scoop(p.yeast) + ' of yeast' : ''].filter(Boolean).join(' and ') || 'none';
  function compWhy(p) {
    const e = compEnd(p), a = compAnswer(p), g1 = p.partner === 'bursaria' ? 'green' : 'small'; if (!p.n1 && !p.n2) return 'Nobody was put in, so nobody was born.'; if (a === 'none') return p.bact + p.yeast < .01 ? 'Without food nobody lasts.' : 'There was too little of a food that these two can eat.';
    if (!p.n1 || !p.n2) return 'Only one kind was put in, so nobody shared its food.'; if (a === 'both') return 'They eat mostly <b>different</b> foods: the green kind takes the yeast on the bottom, the large kind the bacteria. Each has a limit of its own.';
    if (a === 's') return 'Nobody fought. ' + (g1 === 'small' ? 'The small kind can live on less food. It ate what the large kind needed' : 'There was little of the food that the large kind can eat') + (e.ll ? ', and by day ' + e.ll + ' fewer than one large animal was left in a sample.' : '.'); return 'There was almost none of the food that the ' + g1 + ' kind eats, so only the large kind could stay.';
  }

  /* ---------------- the clock ---------------- */
  const site = (x, y) => .5 + .5 * Math.sin(x * 4.1 + 1) * Math.cos(y * 5.3 + x);        // how much a place is covered by snow: windy, bare places (0) are grazed first
  const lichenAt = (L, x, y) => clamp(L + (site(x, y) - .5) * 1.5 * L * (1 - L), 0, 1);
  const camHome = { limits: [-1.571, .60, 5], capacity: [-1.571, .17, 1.4], data: [-1.571, .62, 6], scarcity: [-1.571, .60, 6], competition: [-1.571, .17, 1.4] };
  function setup(S) {
    const p = S.p, H = camHome[p.setup]; S.ta = 0; S.full = null; S.ts = 0; S.carry = null; S.sig = null;
    if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: H[0], phi: H[1], dist: H[2], target: [0, 0, .1], fov: .46 }); S.cam.minDist = H[2] * .15; S.cam.maxDist = H[2] * 3; S.camFor = p.setup; }
    S.gr = { A: false, B: false }; if (p.setup === 'limits') S.J = { A: lakeStart(), B: lakeStart() };
    if (p.setup === 'capacity') { S.T = {}; ['A', 'B'].forEach((k, i) => { S.T[k] = parStart(['large'], [p['start' + k]], { vol: +p.vol, seed: i + 1 }); }); S.sm = { A: p.startA, B: p.startB, fA: 0, fB: 0 }; }
    if (p.setup === 'competition') { const k = compKinds(p), o = i => ({ seed: i + 1 }); S.C = [parStart([k[0]], [p.n1], o(0)), parStart(k, [p.n1, p.n2], o(1)), parStart([k[1]], [p.n2], o(2))]; S.sm = [[p.n1, 0, 0, 0], [p.n1, p.n2, 0, 0], [0, p.n2, 0, 0]]; }
    S.v = view(S);
  }
  const PACE = { limits: w => w < 5 ? .25 : 2.5, capacity: d => d < 7 ? .7 : 1.4, competition: d => d < 18 ? 1 : 2 };      // weeks, days, days a second: slow while the change is there to be watched
  const dataPace = p => (Y1(p) - Y0(p)) / clamp((Y1(p) - Y0(p)) * 1.1, 8, 24), scarPace = (p, t) => {      // years a second. The winter in which most of them starve is slow, so that it can be watched
    const y = p.from + t, u = y - Math.floor(y), v = scarVer(p), bad = scarEndY(p) === 1966 || v.worstDrop <= .5 ? p.from === 1963 && Math.floor(y) === 1963 : Math.floor(y) === v.worstYear - 1;
    if (bad) return u < .3 ? .2 : u < .7 ? .04 : .3; if (v.worstDrop > .5 && y > v.worstYear + 2 && scarEndY(p) === 1994) return 5; return p.from === 1963 ? (scarEndY(p) === 1966 ? .6 : 2.6) : t < 8 ? 1.5 : 3.4;
  };
  function step(S, dt) {
    const p = S.p; S.ta += dt; const ease = (a, b, tau) => a + (b - a) * (1 - Math.exp(-dt / tau));
    if (p.setup === 'limits') {
      const sig = ['CA', 'NA', 'PA', 'CB', 'NB', 'PB'].map(k => p[k]).join(); if (S.sig !== null && S.sig !== sig && S.ts >= WK) { S.J = { A: lakeStart(), B: lakeStart() }; S.gr = { A: false, B: false }; S.ts = 0; } S.sig = sig;      // new sacks after the summer: a new summer
      S.ts = Math.min(WK, S.ts + dt * PACE.limits(S.ts)); ['A', 'B'].forEach(k => { lakeTo(S.J[k], sideOf(loadOf(p, k)), S.ts * 7); const al = S.J[k].A; S.gr[k] = al > LAKE.greenAt || (S.gr[k] && S.ts < WK && al > LAKE.greenAt * .8); });      // the algae rise and dip with each week's sacks: a dip does not make green water clear
    } else if (p.setup === 'capacity') {
      S.ts = Math.min(CAPD, S.ts + dt * PACE.capacity(S.ts)); ['A', 'B'].forEach(k => { const T = S.T[k]; parTo(T, { bacteria: p['food' + k] }, S.ts); const q = parLook(T), end = S.ts >= CAPD; S.sm[k] = end ? parLast(T).kind[0].sample : ease(S.sm[k], parLast(T).kind[0].sample, .4); S.sm['f' + k] = ease(S.sm['f' + k], q.bacteria / 3 * (5 / p.vol), .25); });
    } else if (p.setup === 'competition') {
      S.ts = Math.min(COMPD, S.ts + dt * PACE.competition(S.ts)); S.C.forEach((T, i) => { parTo(T, compFood(p), S.ts); const q = parLook(T), m = S.sm[i], end = S.ts >= COMPD, v = j => parLast(T).kind[j].sample; if (i < 2) m[0] = end ? v(0) : ease(m[0], v(0), .3); if (i > 0) m[1] = end ? v(i === 1 ? 1 : 0) : ease(m[1], v(i === 1 ? 1 : 0), .3); m[2] = ease(m[2], q.bacteria / 2, .25); m[3] = ease(m[3], q.yeast / 2, .25); });
    } else if (p.setup === 'data') S.ts = Math.min(Y1(p) - Y0(p), S.ts + dt * dataPace(p));
    else S.ts = Math.min(scarEndY(p) - p.from, S.ts + dt * scarPace(p, S.ts));
    S.v = view(S);
  }
  /* what the stage, the meters and the words all read */
  function view(S) {
    const p = S.p;
    if (p.setup === 'limits') { const v = { week: S.ts, load: { A: loadOf(p, 'A'), B: loadOf(p, 'B') } }; ['A', 'B'].forEach(k => { const q = lakeLook(S.J[k]); v[k] = { green: clamp((q.algae - 4) / 22, 0, 1), algae: q.algae, sec: q.secchi, seen: Math.pow(lakeDiskSeen(S.J[k], p.disk), .4), cells: Math.round(q.cells / 1000 * 2.2), limit: q.limitWeek || q.limit, N: q.dissolvedN, P: q.dissolvedP, isGreen: S.gr[k] }; }); return v; }
    if (p.setup === 'capacity') { const v = { day: S.ts, done: S.ts >= CAPD }; ['A', 'B'].forEach(k => { const T = S.T[k], d = T.days, a = d.length > 1 ? d[d.length - 2].kind[0].sample : S.sm[k], b = d[d.length - 1].kind[0].sample, l = parLast(T).kind[0]; v[k] = { n: S.sm[k], food: S.sm['f' + k], scoops: p['food' + k], start: p['start' + k], dir: b > a * 1.04 ? 1 : b < a * .96 ? -1 : 0, births: l.births * T.take, died: l.deaths * T.take, out: l.removed * T.take, lost: (l.deaths + l.removed) * T.take, tube: S.sm[k] / T.take }; }); return v; }
    if (p.setup === 'competition') {
      const g1 = compKinds(p)[0], m = S.sm, day = S.ts, done = S.ts >= COMPD, a = Math.round(m[1][0]), b = Math.round(m[1][1]), d = f0(day), v = { day, done, tube: m.map(q => ({ s: q[0], l: q[1], food: q[2], yeast: q[3] })) };
      v.head = day < .02 ? 'Each kind in a tube of its own, and both in the middle. All three get the same food' : done ? 'Day ' + d + ', together: ' + a + ' ' + g1 + ', ' + b + ' large' : b < 1 && p.n2 ? 'Day ' + d + ': the large kind is gone from the middle tube. Alone it does well' : a < 1 && p.n1 ? 'Day ' + d + ': the ' + g1 + ' kind is gone from the middle tube' : 'Day ' + d + ': together there are ' + a + ' ' + g1 + ' and ' + b + ' large in a sample';
      v.sub = 'food each day: ' + foodSaid(p) + ' · a sample is half a millilitre (0.5 mL) · animals drawn larger than their water'; return v;
    }
    if (p.setup === 'data') {
      const a = Y0(p), b = Y1(p), now = Math.min(b, a + S.ts), y = Math.floor(now + 1e-6), u = now - y, near = (z, s) => { while (elkAt(z) == null && z > 1977 && z < 2024) z += s; return elkAt(z); }, n0 = near(y, -1), n1 = near(Math.min(b, y + 1), 1), n = n0 + ((n1 == null ? n0 : n1) - n0) * u, r = rainAt(y), done = S.ts >= b - a, c = elkChange(a, b);
      const v = { now, year: y, y0: a, y1: b, n, count: elkAt(y), rain: r == null ? 0 : r, inches: r == null ? 0 : rainInches(y), known: r != null, done, rainSaid: r == null ? 'not recorded' : fmt(rainInches(y)) + ' inches: ' + (Math.abs(r) < 1 ? 'as usual' : Math.abs(r) + ' % ' + (r < 0 ? 'below' : 'above') + ' the usual') };
      v.head = done && S.ts > 0 ? (c.change === null ? 'Nobody counted in 2010, so these two flags cannot give the change' : a + ' → ' + b + ': the herd went from ' + c.from + ' to ' + c.to + ' elk, ' + (c.change ? (c.change > 0 ? c.change + ' more' : -c.change + ' fewer') : 'no change')) : y + ': ' + (v.count == null ? 'nobody counted the elk this year' : v.count + ' elk behind the fence' + (v.known ? ', in a ' + { dry: 'dry', usual: 'usual', wet: 'wet' }[rainWord(y)] + ' year' : ''));
      v.sub = 'Tomales Point, California · National Park Service counts · every elk on the headland is drawn · a model headland, not a map'; return v;
    }
    const R = scarRun(p), t = p.from + S.ts, q = reinAt(R, t), L = q.lichen, y = Math.floor(t + 1e-6), win = q.season === 'winter', hardNow = p.hard && y === 1963, here = lichenAt(L, p.sx, p.sy), u = t - y, sn = win ? Math.sin(clamp((u - .3) / .4, 0, 1) * Math.PI) : 0, deep = p.from === 1963 && scarEndY(p) === 1966;
    const v = { t, year: y, n: q.herd, lichen: L, here, hereCm: here * REIN.depth0, depthMax: REIN.depth0, snow: deep ? sn * (hardNow ? 1 : .85) : hardNow ? sn : 0, snowCm: deep || hardNow ? sn * (hardNow ? 60 : 25) : 0, bones: Math.min(900, q.carcasses), died: q.carcasses, season: q.season, done: S.ts >= scarEndY(p) - p.from, hunted: q.hunted };
    const N = fmt(Math.round(q.herd)); v.head = q.herd < .5 ? y + ': no reindeer are left on the island' : v.done && S.ts > 0 ? y + ': ' + N + ' reindeer are alive, and ' + f0(L * 100) + ' % of the lichen is left' : q.season === 'winter' && q.carcasses > .25 * q.herd && q.carcasses > 50 ? 'Winter of ' + y + ': the lichen is too thin, and reindeer are starving' : (deep ? q.season[0].toUpperCase() + q.season.slice(1) + ' ' + y : y) + ': ' + N + ' reindeer, lichen ' + v.depthMax * L.toFixed(3) + ' cm deep on average';
    v.head = v.head.replace(/lichen ([\d.]+) cm/, () => 'lichen ' + (REIN.depth0 * L).toFixed(1) + ' cm'); v.sub = 'St Matthew Island, Alaska · one reindeer drawn for each one alive, larger than life · a model fitted to four real counts'; return v;
  }

  function onDrag(S, e) {
    const p = S.p, set = (k, v) => { if (p[k] !== v) { p[k] = v; setup(S); } };
    if (/^sack/.test(e.id)) {
      const i = +e.id[4], near = S.narrow ? [-.84, -.9, .16] : [POND.X.A, -.4, .05]; if (e.phase === 'end') { const m = G3().at(S, [0, S.narrow ? -1.62 : -.98, 0]), f = SACK[i].k, max = SMAX[f]; if (e.y < m.y + 14 && S.carry) { const k = f + (e.x < m.x ? 'A' : 'B'); if (p[k] >= max) S.full = { k: k[1], text: 'this boat is full', sub: max + ' ' + SACK[i].name + ' at most' }; else p[k]++; S.v = view(S); } S.carry = null; } else { S.full = null; S.carry = { i, at: under(S, e.x, e.y, near) }; } return;
    }
    if (e.phase === 'start') { S.pull = 0; S.v0 = Object.assign({}, p); return; } if (e.phase !== 'move') return; S.pull -= e.dy;
    if (e.id === 'disk') { const x = POND.X.A - .02; p.disk = Math.round(along(S, [x, -.985, 0], [x, -.985, -10 * POND.dz], e) * 20) / 2; }
    if (/^start/.test(e.id)) { const v = S.v0[e.id] + S.pull * (Math.abs(S.pull) < 40 ? .5 : 1.4); set(e.id, clamp(Math.round(v), 0, 300)); }
    if (/^food/.test(e.id)) set(e.id, clamp(Math.round((S.v0[e.id] + S.pull * .02) * 4) / 4, 0, 3));
    if (e.id === 'from' || e.id === 'to') { const z = [0, .1, .37], a = [colX(1978), HEAD.fence, .37], b = [colX(2023), HEAD.fence, .37]; void z; const y = 1978 + Math.round(along(S, a, b, e) * 45); const a0 = p.y0, b0 = p.y1; if (e.id === 'from') { p.y0 = Math.min(y, 2022); p.y1 = Math.max(p.y1, p.y0 + 1); } else { p.y1 = Math.max(y, 1979); p.y0 = Math.min(p.y0, p.y1 - 1); } if (p.y0 !== a0 || p.y1 !== b0) setup(S); }      // one flag pushes the other along
    if (e.id === 'shovel') { const q = under(S, e.x, e.y, [p.sx, p.sy, .29]), c = S.cam, r = q.map((v, i) => v - c.eye[i]), k = (.29 - c.eye[2]) / (r[2] || -1e-6); p.sx = clamp(Math.round((c.eye[0] + r[0] * k) * 20) / 20, -1.4, 1.4); p.sy = clamp(Math.round((c.eye[1] + r[1] * k) * 20) / 20, -.7, .5); S.v = view(S); }
    if (e.id === 'rule') { const u = clamp(Math.pow(S.v0.rule / 3000, 1 / 2.4) + S.pull / 210, 0, 1), v = Math.round(3000 * Math.pow(u, 2.4) / 20) * 20; set('rule', v < 20 ? 0 : v); }      // slow at the low numbers, where the rule matters most
    if (e.id === 'n1' || e.id === 'n2') set(e.id, clamp(Math.round(S.v0[e.id] + S.pull * .3), 0, 50));
  }
  function onPointer(S, x, y, down, type) { if (type === 'pointerdown' && kit()) kit().chipHit(S, x, y); }
  const LOW = { limits: .12, capacity: .04, data: .12, scarcity: .12, competition: .04 };      // the camera stays above the bench, the ground and the sea
  function drawStage(S, g) { if (!S.v) S.v = view(S); if (S.cam) S.cam.phi = Math.max(LOW[S.p.setup], S.cam.phi); DRAW[S.p.setup](S, g); }
  /* ============================================================
     THE STAGES — drawn in GL3 with the living things of a3-g7d.js. Every stage reads S.v, the state the model hands over.
     ============================================================ */
  const kit = () => window.KITMS, G3 = () => window.GL3, A = () => window.A3_7D;
  const fmt = (v, d) => (+v).toLocaleString('en', { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 });
  const nar = g => g.w < 640, phone = () => typeof innerWidth === 'number' && innerWidth < 560;
  /* a point of space under the pointer, at the distance of `near` from the eye */
  function under(S, x, y, near) { const c = S.cam, q = G3().at(S, near), z = q.z, r = c._rect || { x: 0, y: 0 }, m = z / c._k; void r; return near.map((v, i) => v + c.r[i] * (x - q.x) * m - c.u[i] * (y - q.y) * m); }
  /* how far along the line a→b the pointer is, 0…1 */
  function along(S, a, b, e) { const p = G3().at(S, a), q = G3().at(S, b), dx = q.x - p.x, dy = q.y - p.y; return clamp(((e.x - p.x) * dx + (e.y - p.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); }
  /* a printed plate standing in the scene */
  function plate(K, w, h, at, text, o) { o = o || {}; const s = K.screen(w, h, Object.assign({ at, rot: o.rot || [Math.PI / 2, 0, 0], px: 512, lit: false }, o.in ? { in: o.in } : {})); s.paint(text, (x, W, H) => { x.fillStyle = o.bg || '#F3EFE2'; x.fillRect(0, 0, W, H); x.fillStyle = o.ink || '#1E2630'; let f = H * .62; do { x.font = '700 ' + f + 'px "IBM Plex Sans",sans-serif'; f *= .95; } while (x.measureText(text).width > W * .92); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, W / 2, H * .54); }); return s; }

  /* ---------------- 1 · Lake 226 ---------------- */
  const POND = { W: 3.4, D: 2, dz: .030, X: { A: -.84, B: .82 }, PX: [-.46, 0, .46], PY: -1.40, PZ: -.40 };   // dz: how much one metre of depth is drawn
  const SACK = [{ k: 'C', name: 'sugar', col: '#F4F1E8' }, { k: 'N', name: 'nitrogen', col: '#4F8FD0' }, { k: 'P', name: 'phosphorus', col: '#E8803A' }];
  /* the country round a cut-out block: flat ground to the horizon, with the block standing in it */
  function ground(K, a, z, g, r, o) {
    const m = a.land(K, 15, 11, (x, y) => z + .05 * a.fbm(x * 1.3 + 4, y * 1.3, 3) * a.smooth(1.7, 3, Math.hypot(x, y * 1.2)), (x, y) => { const n = a.fbm(x * 2.2 + 3, y * 2.2, 4), k = a.fbm(x * 14, y * 14, 3); return a.mixc(a.hex(g[0]), a.hex(g[1]), n).map(q => q * (.72 + .5 * k)); }, { nx: 200, at: [0, 2.2], bump: 1.4 });
    const N = 700, t = a.many(K, N, a.spruce(K)), q = new K.T.Quaternion(); let i = 0; for (let k = 0; k < 9000 && i < N; k++) { const x = (r() - .5) * 13, y = -1.5 + r() * 8; if (Math.abs(x) < o.hole[0] + .10 && y < o.hole[1] + .1 || a.fbm(x * .9 + 9, y * .9, 3) < .44 || y < -.6 && Math.abs(x) < 2.3) continue; const s = .26 + .20 * r(); t.at(i, x, y, z, [s, s, s * 1.25], q); t.tint(i, ['#C9D8B8', '#E6EEDC', '#B4C8AE'][i % 3]); i++; } t.done(i); return m;
  }
  function lakeLand(a) {
    const sm = (p, q, k) => { const h = Math.max(k - Math.abs(p - q), 0) / k; return Math.min(p, q) - h * h * k * .25; };
    const shore = (x, y) => 1 - sm(sm(Math.hypot((x + .84) / .74, (y + .62) / .92), Math.hypot((x - .82) / .72, (y + .58) / .98), .35), Math.hypot(x / .62, (y + .78) / .60), .35) + .16 * (a.fbm(x * 3 + 2, y * 3, 4) - .5);
    const H = (x, y) => { const e = shore(x, y); return e > 0 ? -.33 * Math.pow(a.smooth(0, .60, e), .8) - .004 : .015 + .10 * a.smooth(0, .5, -e) * (.3 + 1.2 * a.fbm(x * 1.7 + 7, y * 1.7, 4)); };
    return { shore, H };
  }
  const real226 = p => [p.CA, p.NA, p.PA, p.CB, p.NB, p.PB].join() === '10,5,0,10,5,1';
  /* what the headline says about the two halves */
  function lakeHead(v) { const gr = (k, n) => v[k].isGreen ? n + ' half is green' : '', w = 'Week ' + fmt(v.week) + ': '; return v.week < .05 ? 'One lake, two halves, a curtain between. Nothing has been added yet' : v.A.isGreen && v.B.isGreen ? w + 'both halves have turned green' : gr('A', 'the left') || gr('B', 'the right') ? w + (gr('A', 'the left') || gr('B', 'the right')) + ', the other is clear' : v.week >= 20 ? 'Twenty weeks of sacks, and neither half is green' : w + 'sacks go in, the algae are being counted'; }
  /* a phone shows one picture: the lake from above, the sacks for each half, and three large sacks to drag */
  /* the living things in one drop of lake water, painted on a round glass */
  const cellsOn = a => (s, k, n, green) => s.paint(n + '|' + green.toFixed(1), (c, w) => { const R = w / 2, r2 = a.rng(k === 'A' ? 3 : 8); c.beginPath(); c.arc(R, R, R - 1, 0, TAU); c.clip(); const gr = c.createRadialGradient(R, R, 10, R, R, R); gr.addColorStop(0, '#F2F6E8'); gr.addColorStop(1, '#B9C6A6'); c.fillStyle = gr; c.fillRect(0, 0, w, w); for (let m = 0; m < n; m++) { const q = Math.sqrt(r2()) * (R - 18), th = r2() * TAU, x = R + Math.cos(th) * q, y = R + Math.sin(th) * q, L = m % 3 === 0; if (L) { const b = r2() * TAU; for (let e = -3; e <= 3; e++) { c.beginPath(); c.arc(x + Math.cos(b + e * .09) * e * 13, y + Math.sin(b + e * .09) * e * 13, 7.5, 0, TAU); c.fillStyle = e ? '#4E8F2A' : '#D9E27A'; c.fill(); c.strokeStyle = 'rgba(24,60,14,.75)'; c.lineWidth = 1.6; c.stroke(); } } else { c.beginPath(); c.ellipse(x, y, 13, 9, r2() * 3, 0, TAU); c.fillStyle = '#6FAF35'; c.fill(); c.strokeStyle = 'rgba(28,66,16,.8)'; c.lineWidth = 2; c.stroke(); c.beginPath(); c.arc(x + 3, y - 2, 3, 0, TAU); c.fillStyle = '#2F6A1C'; c.fill(); } } });
  function drawLimitsPhone(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, SX = [-1.02, 0, 1.02], SY = -2.02;
    const sc = G.scene(S, 'lakeN', K => {
      K.sky({ elevation: 50, azimuth: 220, clouds: .4, r: 60 }); const r = a.rng(5), { shore, H } = lakeLand(a), W = 9.6, D = 6.4;
      a.land(K, W, D, H, (x, y, z, s) => { const n = a.fbm(x * 5, y * 5, 4), m = a.fbm(x * 30, y * 30, 3); let c = a.mixc(a.hex('#5C6B3A'), a.hex('#7D7A4E'), n); c = a.mixc(c, a.hex('#A39A90'), a.smooth(.03, .005, z) * .8); return c.map(q => q * (.75 + .5 * m)); }, { nx: 380, at: [0, -1.4] });
      const wat = {}; [['A', -2.2, 0], ['B', 0, 2.2]].forEach(([k, x0, x1]) => { wat[k] = a.murk(K, [{ p: [[x0, -1.75, 0], [x1, -1.75, 0], [x1, .5, 0], [x0, .5, 0]], d: [0, 0, 0, 0], n: [0, 0, 1] }]); });
      K.box([.016, 1.75, .03], 'plastic', { at: [0, -.62, .008], m: { color: '#D9B62A' }, bevel: 0 }); for (let i = 0; i < 22; i++) K.sphere(.026, 'gloss', { at: [0, -1.46 + i * .08, .014], m: { color: '#F2D24A' }, seg: 12 });
      const n = 1300, t = a.many(K, n, a.spruce(K)); let i = 0; for (let k = 0; k < 40000 && i < n; k++) { const x = (r() - .5) * W * .98, y = -.5 + (r() - .5) * 4.3, z = H(x, y); if (z < .022 || shore(x, y) > -.06 || y < -1.62) continue; const s = .12 + .10 * r(); t.at(i, x, y, z - .004, [s * 1.1, s * 1.1, s * 1.25]); t.tint(i, ['#DDEBC8', '#FFFFFF', '#C8DCC0'][i % 3]); i++; } t.done(i);
      const boat = {}, load = {}; ['A', 'B'].forEach(k => { boat[k] = a.skiff(K, { L: .52 }); load[k] = a.many(K, 44, a.sack(K), { in: boat[k] }); });
      K.box([3.2, .62, .05], 'wood', { at: [0, SY, .165] }); const big = a.many(K, 3, a.sack(K)); SX.forEach((x, q) => { big.at(q, x, SY, .19, .46, turnZ(K, Math.PI / 2 + .06 * (q - 1))); big.tint(q, SACK[q].col); }); big.done(); const ghost = a.many(K, 1, a.sack(K));
      const eye = {}; ['A', 'B'].forEach((k, q) => { const e = K.group({ at: [q ? 1.36 : -1.36, -1.50, .22], rot: [-.95, 0, 0] }); K.lathe([[.215, 0], [.245, 0], [.250, .012], [.245, .035], [.222, .040], [.215, .030]], 'castIron', { in: e, rot: [Math.PI / 2, 0, 0] }); eye[k] = K.screen(.44, .44, { in: e, at: [0, -.012, 0], rot: [Math.PI / 2, 0, 0], px: 384, clear: true }); });
      const path = (k, t) => { const c = k === 'A' ? [-.84, -.86] : [.84, -.86], w = t * .16 + (k === 'A' ? 0 : 2); return [c[0] + .34 * Math.cos(w), c[1] + .20 * Math.sin(w), Math.atan2(.20 * Math.cos(w), -.34 * Math.sin(w))]; };
      return s => { const q = s.v, t = s.ta || 0; ['A', 'B'].forEach(k => { wat[k].set(q[k].green); wat[k].step(t); cellsOn(a)(eye[k], k, q[k].cells, q[k].green); const b = path(k, t); boat[k].position.set(b[0], b[1], .014); boat[k].rotation.set(0, 0, b[2]); boat[k].updateMatrixWorld(); const L = q.load[k]; let m = 0; SACK.forEach(f => { for (let e = 0; e < Math.round(L[f.k]) && m < 44; e++) { const lay = Math.floor(m / 6), cx = m % 6; load[k].at(m, -.10 + (cx % 3) * .062, (cx < 3 ? -.034 : .034) * (1 - lay * .06), .020 + lay * .0165, .064, null); load[k].tint(m, f.col); m++; } }); load[k].done(m); }); const gh = s.carry; ghost.at(0, gh ? gh.at[0] : 0, gh ? gh.at[1] : 0, gh ? .16 : -9, gh ? .34 : 0, null); if (gh) ghost.tint(0, SACK[gh.i].col); ghost.done(); };
    }, { radius: 2.4, focus: [0, -.8, 0], frame: [[-1.62, -2.86, 0], [1.62, .62, .10]], view: { theta: -Math.PI / 2, phi: 1.02 } });
    G.draw(g, S, sc, { bg: '#8DB2D8' }); const L = [], c = g.ctx; SX.forEach((x, i) => { G.handle(g, S, [x, SY, .26], 'sack' + i, { r: 21 }); });
    ['A', 'B'].forEach((k, i) => {      // on the shore above each half: its name, and one coloured tag for each kind of sack, in the order of the bench
      const q = G.at(S, [i ? .86 : -.86, .46, .02]); q.x = clamp(q.x, 66, g.w - 66); q.y = clamp(q.y, 70, g.h - 50); const full = S.full && S.full.k === k; c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 12.5px "IBM Plex Sans",sans-serif'; c.fillStyle = 'rgba(9,13,23,.86)'; c.beginPath(); c.roundRect(q.x - 60, q.y - 12, 120, 44, 7); c.fill(); c.fillStyle = full ? '#FFB3A4' : '#F3F6FF'; c.fillText(full ? 'boat full' : i ? 'right half' : 'left half', q.x, q.y - 1);
      SACK.forEach((f, j) => { const x = q.x + (j - 1) * 38; c.fillStyle = f.col; c.beginPath(); c.roundRect(x - 17, q.y + 10, 34, 18, 5); c.fill(); c.fillStyle = j === 1 ? '#FFFFFF' : '#1D232C'; c.fillText(fmt(v.load[k][f.k]), x, q.y + 19.5); }); c.restore(); });
    SX.forEach((x, i) => L.push({ at: [x, SY - .26, .19], text: SACK[i].name, side: 'b' })); L.push({ at: [-1.36, -1.28, .40], text: 'a drop', side: 't', r: 0 }, { at: [1.36, -1.28, .40], text: 'a drop', side: 't', r: 0 }); G.labels(g, S, L); kit().header(g, A().headline(g, lakeHead(v)), real226(p) ? 'sacks a week, as in 1973 · Lake 226, Ontario' : 'sacks a week · our own test, a model of Lake 226');
  }
  const turnZ = (K, z) => new K.T.Quaternion().setFromAxisAngle(new K.T.Vector3(0, 0, 1), z);
  function drawLimits(S, g) {
    S.narrow = g.w < 480; if (S.narrow) return drawLimitsPhone(S, g);
    const G = G3(), a = A(), v = S.v, p = S.p;
    const sc = G.scene(S, 'lake', K => {
      K.sky({ elevation: 46, azimuth: 220, clouds: .4, r: 60 }); const { W, D, X, PX, PY, PZ } = POND, r = a.rng(5), { shore, H } = lakeLand(a);
      a.land(K, W, D, H, (x, y, z, s) => { const n = a.fbm(x * 5, y * 5, 4), m = a.fbm(x * 30, y * 30, 3); let c = a.mixc(a.hex('#5C6B3A'), a.hex('#7D7A4E'), n); c = a.mixc(c, a.hex('#A39A90'), Math.max(a.smooth(.62, .72, a.fbm(x * 8 + 3, y * 8, 3)), a.smooth(.03, .005, z) * .8)); return c.map(q => q * (.75 + .5 * m)); }, { nx: 200, skirt: -.46 });
      ground(K, a, -.655, ['#55653A', '#7C7B50'], r, { hole: [W / 2, D / 2] });
      const water = (x0, x1) => { const q = [{ p: [[x0, -D / 2, 0], [x1, -D / 2, 0], [x1, D / 2, 0], [x0, D / 2, 0]], d: [0, 0, 0, 0], n: [0, 0, 1] }], N = 60, yy = -D / 2 + .05; for (let i = 0; i < N; i++) { const u = x0 + (x1 - x0) * i / N, w = x0 + (x1 - x0) * (i + 1) / N, za = Math.min(0, H(u, -D / 2)), zb = Math.min(0, H(w, -D / 2)); if (za > -.006 && zb > -.006) continue; q.push({ p: [[u, yy, za], [w, yy, zb], [w, yy, 0], [u, yy, 0]], d: [-za * 3, -zb * 3, 0, 0], n: [0, -1, 0] }); } return a.murk(K, q); };
      const wat = { A: water(-W / 2, 0), B: water(0, W / 2) };
      K.box([.010, 1.28, .37], 'plastic', { at: [0, -.355, -.183], m: { color: '#D9B62A', roughness: .6 }, bevel: 0 }); for (let i = 0; i < 16; i++) K.sphere(.015, 'gloss', { at: [0, -.99 + i * .083, .006], m: { color: '#F2D24A' }, seg: 12 });
      const n = 900, t = a.many(K, n, a.spruce(K)); let i = 0; for (let k = 0; k < 20000 && i < n; k++) { const x = (r() - .5) * W * .99, y = (r() - .5) * D * .98, z = H(x, y); if (z < .022 || shore(x, y) > -.05 || a.fbm(x * 8 + 3, y * 8, 3) > .66) continue; const s = .10 + .10 * r(); t.at(i, x, y, z - .004, [s * 1.1, s * 1.1, s * 1.25]); t.tint(i, ['#DDEBC8', '#FFFFFF', '#C8DCC0'][i % 3]); i++; } t.done(i);
      /* the boats, and what each has on board this week */
      const boat = {}, load = {}; ['A', 'B'].forEach(k => { boat[k] = a.skiff(K, { L: .46 }); load[k] = a.many(K, 44, a.sack(K), { in: boat[k] }); });
      const wake = ['A', 'B'].map(() => { const m = K.swarm(14, new K.T.CircleGeometry(1, 12), 'glow', { cast: false, order: 4, m: { color: '#EAF6FA', transparent: true, opacity: .20, depthWrite: false } }); return m; });
      /* the landing stage in front, with its three pallets */
      K.box([1.72, .30, .03], 'wood', { at: [.13, PY, PZ - .015] }); for (let j = 0; j < 16; j++) K.box([.004, .30, .002], 'plastic', { at: [-.68 + j * .1077, PY, PZ + .0006], m: { color: '#5B4024' }, bevel: 0, cast: false }); [-.68, .94].forEach(x => [-.12, .12].forEach(y => K.cyl(.02, .22, 'wood', { at: [x, PY + y, PZ - .20], m: { color: '#8A6B48' } })));
      const pile = a.many(K, 24, a.sack(K)); let j = 0; PX.forEach((x, q) => { K.box([.24, .18, .018], 'wood', { at: [x, PY + .02, PZ + .010], m: { color: '#C9A877' } }); for (let m = 0; m < 8; m++) { const l = Math.floor(m / 3), c = m % 3; pile.at(j, x + (m > 5 ? (c - .5) * .10 : (c - 1) * .072), PY + .02, PZ + .020 + l * .036, .125, new K.T.Quaternion().setFromAxisAngle(new K.T.Vector3(0, 0, 1), Math.PI / 2 + (m % 2 ? .06 : -.05))); pile.tint(j, SACK[q].col); j++; } plate(K, .36, .086, [x, PY - .160, PZ - .050], SACK[q].name.toUpperCase(), { bg: SACK[q].col, ink: q === 1 ? '#FFFFFF' : '#22201C' }); }); pile.done(j);
      const ghost = a.many(K, 1, a.sack(K));
      /* the white disk on its marked rope, one in each half, just behind the cut face */
      const disk = {}; ['A', 'B'].forEach(k => { const x = X[k] + (k === 'A' ? -.02 : .02), d = K.group({ at: [x, -.985, 0] }), f = K.screen(.13, .13, { in: d, rot: [.75, 0, 0], px: 256, lit: false, clear: true, side: K.T.DoubleSide }); f.paint('s', (c, w) => { const R = w / 2; c.beginPath(); c.arc(R, R, R - 2, 0, TAU); c.clip(); c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, w, w); c.fillStyle = '#15181C'; c.fillRect(0, 0, R, R); c.fillRect(R, R, R, R); }); const rope = K.cyl(.0035, 1, 'plastic', { at: [x, -.985, 0], bevel: 0, m: { color: '#F3EBD2' } }), fl = K.sphere(.026, 'gloss', { at: [x, -.985, .008], m: { color: '#E2542C' } }); void fl; disk[k] = { d, f, rope, x }; });
      const rule = K.screen(.075, .33, { at: [0, -1.004, -.165], rot: [Math.PI / 2, 0, 0], px: 160, lit: false }); rule.paint('r', (c, w, h) => { c.fillStyle = '#F7F4EA'; c.fillRect(0, 0, w, h); c.fillStyle = '#1D232C'; c.font = '700 ' + w * .40 + 'px "IBM Plex Sans",sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle'; for (let m = 0; m <= 11; m++) { const y = m * POND.dz / .33 * h; c.fillRect(m % 2 ? w * .74 : w * .60, y, w, 3); if (m % 2 === 0 && m) c.fillText(m, w * .54, y); } });
      /* a drop of each half under the microscope */
      const eye = {}; ['A', 'B'].forEach((k, q) => { const x = q ? 1.27 : -1.27, e = K.group({ at: [x, -1.36, -.17], rot: [-.30, 0, 0] }); K.lathe([[.215, 0], [.245, 0], [.250, .012], [.245, .035], [.222, .040], [.215, .030]], 'castIron', { in: e, rot: [Math.PI / 2, 0, 0] }); const s = K.screen(.44, .44, { in: e, at: [0, -.012, 0], rot: [Math.PI / 2, 0, 0], px: 512, clear: true }); K.cyl(.018, .30, 'castIron', { at: [x, -1.33, -.62] }); K.cyl(.10, .016, 'castIron', { at: [x, -1.33, -.635] }); K.keep(e, .50, .06, .50); eye[k] = s; });
      const cal = K.meter('WEEK OF 20', { at: [.79, PY, PZ], w: .27, h: .16 });
      const path = (k, t) => { const c = k === 'A' ? [-.86, -.42] : [.82, -.40], w = t * .16 + (k === 'A' ? 0 : 2); return [c[0] + .34 * Math.cos(w), c[1] + .24 * Math.sin(w), Math.atan2(.24 * Math.cos(w), -.34 * Math.sin(w))]; };
      return s => {
        const q = s.v, t = s.ta || 0; ['A', 'B'].forEach((k, z) => {
          wat[k].set(q[k].green); wat[k].step(t); const b = path(k, t); boat[k].position.set(b[0], b[1], .014 + .002 * Math.sin(t * 1.7 + z)); boat[k].rotation.set(.02 * Math.sin(t * 1.3), 0, b[2]); boat[k].updateMatrixWorld();
          for (let m = 0; m < 14; m++) { const u = (t * .5 + m / 14) % 1, h = path(k, t - .25 - u * 2.6); wake[z].at(m, h[0], h[1], .003 + m * .00005, .012 + .040 * u); } wake[z].material.opacity = .16; wake[z].done();
          const L = s.v.load[k]; let m = 0; SACK.forEach((f, y) => { const c = Math.round(L[f.k]); for (let e = 0; e < c && m < 44; e++) { const lay = Math.floor(m / 6), cx = m % 6; load[k].at(m, -.10 + (cx % 3) * .062, (cx < 3 ? -.034 : .034) * (1 - lay * .06), .020 + lay * .0165, .064, null); load[k].tint(m, f.col); m++; } }); load[k].done(m);
          const dk = disk[k], z1 = -s.p.disk * POND.dz; dk.d.position.z = z1; dk.rope.scale.z = Math.max(.001, -z1); dk.rope.position.z = z1; dk.f.material.opacity = q[k].seen; dk.f.visible = q[k].seen > .02; cellsOn(a)(eye[k], k, q[k].cells, q[k].green);
        });
        const gh = s.carry; ghost.at(0, gh ? gh.at[0] : 0, gh ? gh.at[1] : 0, gh ? gh.at[2] : -9, gh ? .16 : 0, null); if (gh) ghost.tint(0, SACK[gh.i].col); ghost.done();
        cal.show(fmt(q.week), '', '#7CF0B0');
      };
    }, { radius: 2.2, focus: [0, -.4, 0], frame: [[-1.55, -1.58, g.w < 800 ? -.68 : -.44], [1.55, .86, .22]], view: { theta: -Math.PI / 2, phi: .60 } });
    G.draw(g, S, sc, { bg: '#8DB2D8' });
    const N = false, L = [], top = POND.PZ + .115;
    POND.PX.forEach((x, i) => G.handle(g, S, [x, POND.PY + .02, top], 'sack' + i, { r: N ? 12 : 15 }));
    ['A', 'B'].forEach((k, i) => { const x = POND.X[k] + (i ? .02 : -.02); if (!i) G.handle(g, S, [x, -.985, -p.disk * POND.dz], 'disk', { r: N ? 11 : 13 });
      const w = SACK.filter(f => v.load[k][f.k] > 0).map(f => fmt(v.load[k][f.k]) + ' ' + f.name).join(' + ') || 'nothing';
      L.push({ at: [POND.X[k] + (i ? .10 : -.10), N ? .17 : .0, .0], text: (i ? 'right half' : 'left half'), sub: S.full && S.full.k === k ? S.full.text + ': ' + S.full.sub : 'each week: ' + w, side: 't', key: 1, colour: S.full && S.full.k === k ? '#FFB3A4' : '#F3F6FF' });
      if (p.disk >= v[k].sec && !N) L.push({ at: [x, -.985, -p.disk * POND.dz], text: 'disk out of sight', sub: 'you lose it at ' + fmt(v[k].sec, 1) + ' m', side: i ? 'l' : 'r' }); });
    if (!N) L.push({ at: [-1.27, -1.36, .07], text: 'a drop from the left', sub: 'magnified', side: 't' }, { at: [1.27, -1.36, .07], text: 'a drop from the right', sub: 'magnified', side: 't' });
    if (N) POND.PX.forEach((x, i) => L.push({ at: [x, POND.PY - .15, POND.PZ - .06], text: SACK[i].name, side: 'b' }));
    G.labels(g, S, L);
    const h = lakeHead(v);
    kit().header(g, A().headline(g, h), (real226(p) ? 'the real sacks of 1973, Lake 226, Ontario' : 'our own test, in a model of Lake 226, Ontario') + ' · depth drawn 9 times too deep · trees and boats drawn large · disk at ' + fmt(p.disk, 1) + ' m');
  }

  /* ---------------- 2 · two tubes, two drops ---------------- */
  const CUBE = { s: .37, h: .29, d: .22, pw: .44, px: .27, z0: .076, y: .07, X: { A: -.222, B: .222 }, FY: -.165 };
  function benchDrops(K, a, list, o) {
    K.lab({ top: 'slate', room: .20, w: 1.7, d: .95 }); K.lamp('#BFE4FF', .35, { at: [0, -.30, .55] });
    return list.map(q => { const s = o.s, d = o.d, h = o.h; K.box([s + .030, d + .030, o.z0 - .002], 'plastic', { at: [q.x, o.y, (o.z0 - .002) / 2], m: { color: '#20262E', roughness: .5 } }); plate(K, s * (o.pw || .60), .019, [q.x + s * (o.px || .16), o.y - d / 2 - .0156, o.z0 - .014], q.name, { bg: '#20262E', ink: '#DCE8F6' }); const w = a.drop(K, s, { d, h, at: [q.x, o.y, o.z0] }), box = [s / 2 * .97, d / 2 * .97, h / 2 * .97], at = [q.x, o.y, o.z0 + h / 2]; return { w, box, at }; });
  }
  function tubeAt(K, x, y, r, h) { const g = K.group({ at: [x, y, 0] }); [-1, 1].forEach(q => K.box([.004, .030, .030], 'wood', { in: g, at: [q * (r + .010), 0, .015], bevel: 0 })); [.010, .028].forEach(z => K.box([2 * r + .024, .030, .003], 'wood', { in: g, at: [0, 0, z], bevel: 0 })); const t = K.testTube(r, h, { in: g, at: [0, 0, .004] }); K.lathe([[0, 0], [r * .9, 0], [r * 1.05, .012], [r * .8, .020], [0, .022]], 'foam', { in: g, at: [0, 0, h - .004] }); return t; }
  function pipetteAt(K, x, y, z) { const g = K.group({ at: [x, y, z], rot: [.0, .32, 0] }); K.lathe([[.0006, 0], [.0030, .030], [.0034, .032], [.0034, .100], [.0024, .102]], 'glass', { in: g, order: 9, m: { opacity: .30, color: '#E3F4FA' } }); const fl = K.cyl(.0027, 1, 'liquid', { in: g, at: [0, 0, .010], bevel: 0, order: 8, m: { color: '#7FD0E8', opacity: .75 } }); K.lathe([[.0036, .098], [.0085, .108], [.0095, .125], [.0070, .142], [0, .147]], 'rubber', { in: g, m: { color: '#B23A34', roughness: .6 } }); g.set = u => { fl.scale.z = .004 + .082 * u; }; return g; }
  function dishAt(K, a, x, y) { const g = K.group({ at: [x, y, 0] }); K.lathe([[0, 0], [.030, 0], [.033, .004], [.034, .012], [.031, .012], [.029, .004], [0, .003]], 'ceramic', { in: g }); const c = K.blob(.026, () => 1, 'matt', { in: g, at: [0, 0, .004], m: { color: '#CDBF8E', bumpMap: K.tex.grainBump(), bumpScale: 3, roughness: 1 } }); g.set = u => { c.visible = u > .01; c.scale.set(1, 1, .10 + .38 * u); }; return g; }
  const POP = 320, SPECK = 900;
  function drawCapacity(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, C = CUBE;
    const sc = G.scene(S, 'cap' + p.vol, K => {
      const D = benchDrops(K, a, [{ x: C.X.A, name: 'ONE SAMPLE OF TUBE A' }, { x: C.X.B, name: 'ONE SAMPLE OF TUBE B' }], C), big = p.vol > 7, out = {};
      ['A', 'B'].forEach((k, i) => { const x = C.X[k], q = D[i], t = tubeAt(K, x - .015, C.FY, big ? .0125 : .0092, .095); t.fill(big ? .052 : .049, '#BFE0D6', .45); const dish = dishAt(K, a, x - .105, C.FY), pip = pipetteAt(K, x + .075, C.y - .02, C.z0 + C.h - .035), m = K.meter('IN ONE SAMPLE', { at: [x + .090, C.FY - .01, 0], w: .115, h: .066 }), food = a.specks(K, SPECK, { r: .0011, box: q.box, at: q.at, seed: i + 1 }), pop = a.crowd(K, 'caudatum', POP, { far: 1, box: q.box, at: q.at, len: .036, seed: i + 1 }); out[k] = { q, dish, pip, m, food, pop }; });
      return s => { ['A', 'B'].forEach(k => { const o = out[k], z = s.v[k]; o.q.w.step(s.ta); o.food.show(SPECK * clamp(z.food, 0, 1), s.ta); o.pop.show(z.n, s.ta); o.dish.set(z.scoops / 3); o.pip.set(z.start / 300); o.m.show(fmt(z.n), '', z.n > 0 ? '#7CF0B0' : '#8FA0C0'); }); };
    }, { radius: .62, focus: [0, 0, .12], light: [-.4, -.8, 1], frame: [[-.43, -.20, g.w < 800 ? -.06 : 0], [.43, .16, g.w < 800 ? .50 : .44]], frameN: [[-.41, -.18, g.w > 480 ? -.14 : -.09], [.41, .14, .46]], view: { theta: -Math.PI / 2, phi: .17 } });
    G.draw(g, S, sc, { bg: '#10161F' });
    const N = nar(g), L = [], hz = C.z0 + C.h + .095;
    ['A', 'B'].forEach(k => { const x = C.X[k]; G.handle(g, S, [x + .118, C.y - .02, hz], 'start' + k, { r: N ? 11 : 13 }); G.handle(g, S, [x - .105, C.FY, .022], 'food' + k, { r: N ? 11 : 13 });
      L.push({ at: [x + .118, C.y - .02, hz], text: g.w < 800 ? k + ' starts: ' + fmt(v[k].start) : 'tube ' + k + ' starts with ' + fmt(v[k].start), sub: g.w < 800 ? '' : 'in each sample', side: 'l', r: 8 });
      L.push({ at: [x - .105, C.FY, .022], text: fmt(v[k].scoops, 2).replace(/\.?0+$/, '') + (v[k].scoops === 1 ? ' scoop' : ' scoops') + ' a day', side: g.w < 800 ? 'b' : 'l', r: 8 }); });
    if (!N) { const f = v.A.n < 40 && v.A.food > .3 ? 'A' : null; if (f) L.push({ at: [C.X[f] - .08, C.y - C.d / 2, C.z0 + .20], text: 'food: bacteria', sub: 'bright specks', side: 'l' }); }
    G.labels(g, S, L);
    const near = capAnswer(p) === 'same', d = fmt(v.day);
    const h = v.day < 1 ? 'Two tubes of pond water. In each sample: ' + fmt(v.A.n) + ' animals in A, ' + fmt(v.B.n) + ' in B' : v.done ? (near ? 'Both tubes have settled at about ' + fmt((v.A.n + v.B.n) / 2) + ' in a sample' : 'Day ' + d + ': A has settled at ' + fmt(v.A.n) + ', B at ' + fmt(v.B.n)) : 'Day ' + d + ': A ' + (v.A.dir > 0 ? 'climbs to ' : v.A.dir < 0 ? 'falls to ' : 'holds at ') + fmt(v.A.n) + ', B ' + (v.B.dir > 0 ? 'climbs to ' : v.B.dir < 0 ? 'falls to ' : 'holds at ') + fmt(v.B.n);
    kit().header(g, A().headline(g, h), (N ? 'animals drawn 5 times too big · sample: 0.5 mL · ' : 'a sample is half a millilitre (0.5 mL) · animals drawn about 5 times larger than their water · ') + p.vol + ' mL tubes');
  }

  /* ---------------- 3 · Tomales Point ---------------- */
  const HEAD = { W: 3.6, y0: -.98, fence: .10, x0: -1.56, dx: .0690, gy: .20, row: .056, len: .034 };
  const colX = y => HEAD.x0 + (y - 1978) * HEAD.dx;
  function drawData(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, E = HEAD;
    const sc = G.scene(S, 'elk', K => {
      const r = a.rng(3); K.sky({ elevation: 40, azimuth: 235, clouds: .30, r: 60 });
      const e = (x, y) => Math.min(1.78 - Math.abs(x) + .05 * Math.sin(y * 5), y + 1.02 + .10 * Math.sin(x * 2.3 + 1) + .05 * Math.sin(x * 5.1), 1.72 - y + .06 * Math.sin(x * 3)) + .10 * (a.fbm(x * 4, y * 4, 4) - .5);
      const H = (x, y) => { const q = e(x, y); return -.10 * (1 - a.smooth(-.34, 0, q)) - .012 + a.smooth(-.01, .11, q) * (.09 + .012 * a.fbm(x * 9, y * 9, 3)) + .07 * a.smooth(.02, .5, q) * a.smooth(E.fence + .03, E.fence - .35, y) * a.fbm(x * 1.7 + 3, y * 2.4, 3) + .05 * a.smooth(E.fence, 1.6, y); };
      const base = (g1, g2, sc1) => (x, y, z, s) => { const n = a.fbm(x * 7, y * 7, 4), m = a.fbm(x * 30, y * 30, 3), field = y > E.fence; let c = a.mixc(a.hex(g1), a.hex(g2), a.smooth(.35, .68, n)); if (!field) c = a.mixc(c, a.hex(sc1), a.smooth(.60, .70, a.fbm(x * 4 + 9, y * 4, 4)) * .7); else { c = a.mixc(c, a.hex(g1), .6); const k = Math.round((x - E.x0) / E.dx); if (k % 2) c = c.map(q => q * .93); } c = c.map(q => q * (.84 + .32 * m)); if (z < .065 || s > .45) c = a.mixc(c, a.mixc(a.hex('#A98A64'), a.hex('#6E5B49'), m), Math.max(a.smooth(.4, .7, s), a.smooth(.085, .04, z))); return z < .012 ? a.mixc(c, a.hex('#D9C9A2'), .8) : c; };
      const land = a.land(K, 4.4, 3.4, H, base('#6F9440', '#93A650', '#4C6636'), { nx: 230, second: base('#C2A45C', '#DCC27C', '#8C8348'), at: [0, .33, 0], bump: .8 });
      const sea = a.sea(K, 4.4, 3.4, H, { deep: '#1A5A78', at: [0, .33] });
      const ok = (x, y) => y < E.fence - .07 && y > -1 && H(x, y - 0) > .085 && e(x, y) > .10, pts = a.scatter(600, 3.4, 1.1, ok, 7, [0, -.45]), cow = a.herd(K, a.deer(K, { kind: 'elk', far: 1 }), 600, Object.assign({ rate: 5 }, a.NECK.elk)), bull = a.herd(K, a.deer(K, { kind: 'elk', far: 1, bull: 1 }), 150, Object.assign({ rate: 5 }, a.NECK.elk)), Zr = pts.map(() => [r() * TAU, .85 + .3 * r(), r(), r()]);
      const NG = 580, line = a.herd(K, a.miniDeer(K, 'elk'), NG, Object.assign({ rate: 5, cast: true, m: { emissive: '#8A6C46', emissiveIntensity: .18 } }, a.NECK.elk)); let gi = 0; const where = {}; ELKN.forEach((n, i) => { if (n == null) return; const y = 1978 + i, m = Math.max(1, Math.round(n / 25)); where[y] = [gi, gi + m]; for (let k = 0; k < m; k++) { const x = colX(y) + .012, yy = E.gy + k * E.row; line.put(gi++, x, yy, H(x, yy) + .001, (i % 2 ? Math.PI : 0) - .9 * (i % 2 ? -1 : 1) + .4 * (r() - .5), E.len * .90, 0, k % 4 === 1 ? 1 : 0); } }); line.done(gi); const tint = { last: '' };
      /* the fence: one post for each year, wire between, the year on every fifth */
      const N = ELKN.length, post = K.swarm(N, new K.T.BoxGeometry(.012, .012, .085), 'wood', { m: { color: '#E8D9BC' } }); for (let i = 0; i < N; i++) { const x = colX(1978 + i); post.at(i, x, E.fence, H(x, E.fence) + .040); } post.done(); [.025, .048, .070].forEach(z => K.tube([...Array(N)].map((_, i) => [colX(1978 + i), E.fence, H(colX(1978 + i), E.fence) + z]), .0014, 'steel', { seg: 4, steps: N * 2, cast: false }));
      for (let y = 1980; y <= 2020; y += 5) { const x = colX(y), s = plate(K, .125, .046, [x, E.fence - .012, H(x, E.fence) + .098], String(y), { bg: '#4A3A28', ink: '#FFF6DE', rot: [1.15, 0, 0] }); void s; }
      const flag = (col) => { const f = K.group(); K.cyl(.006, .30, 'steel', { in: f }); const c = K.extrude([[0, 0], [.115, .032], [0, .064]], .003, 'matt', { in: f, at: [0, 0, .225], rot: [Math.PI / 2, 0, 0], m: { color: col, side: K.T.DoubleSide } }); void c; return f; }, F1 = flag('#2F7FE0'), F2 = flag('#E0503A');
      /* the rain gauge: a glass tube as tall as the wettest year */
      const gx = 1.40, gy = -1.24, gz = .02, gh = .52, gg = K.group({ at: [gx, gy, gz] }); K.box([.17, .15, .06], 'stone', { in: gg, at: [0, 0, -.03] }); const tube = K.vessel([[0, .003], [.045, .003], [.048, .01], [.048, gh], [.070, gh + .05]], { in: gg, t: .003 }); const sg = K.screen(.055, gh, { in: gg, at: [-.090, -.02, gh / 2], rot: [Math.PI / 2, 0, 0], px: 128, lit: false }); sg.paint('g', (c, w, h) => { c.fillStyle = '#F7F4EA'; c.fillRect(0, 0, w, h); c.fillStyle = '#1D232C'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + w * .42 + 'px "IBM Plex Sans",sans-serif'; for (let q = 0; q <= 70; q += 10) { const y = h - q / 75 * h; c.fillRect(w * .72, y - 1.5, w * .3, 3); if (q) c.fillText(q, w * .36, y); } c.fillStyle = '#2E6FC4'; c.fillRect(0, h - 37.9 / 75 * h - 3, w, 6); });
      const tuft = a.many(K, 1700, a.tuft(K), { two: 1, cast: false }), tp = []; for (let k = 0; k < 9000 && tp.length < 1700; k++) { const x = (r() - .5) * 3.5, y = -1 + r() * 1.05; if (H(x, y) > .088) tp.push([x, y, .016 + .018 * r()]); } tp.forEach((q, i) => tuft.at(i, q[0], q[1], H(q[0], q[1]) - .003, q[2])); tuft.done(tp.length); let tw = -9;
      return s => {
        const q = s.v, t = s.ta || 0, n = Math.round(q.n || 0); sea.step(t); const dry = clamp(.42 - q.rain / 62, 0, 1); land.wear(s.p.rain ? dry : .45); if (Math.abs(dry - tw) > .03) { tw = dry; const c = a.mixc([.52, .74, .30], [.98, .86, .50], s.p.rain ? dry : .45), h = '#' + c.map(u => Math.round(u * 255).toString(16).padStart(2, '0')).join(''); for (let i = 0; i < tp.length; i++) tuft.tint(i, h); }
        for (let i = 0; i < Math.min(600, n + 1); i++) { const P = pts[i], z = Zr[i], w = z[2] < .35 ? 1 : 0, u = t * .10 * w + z[0], rr = .030 * w, x = P[0] + rr * Math.cos(u), y = P[1] + rr * .6 * Math.sin(u), b = i < n ? 1 : 0; const male = i % 5 === 2, own = male ? (i - 2) / 5 : i; (male ? bull : cow).put(own, x, y, H(x, y), w ? Math.atan2(.6 * Math.cos(u), -Math.sin(u)) : z[0], E.len * z[1] * b * (male ? 1.12 : 1), w * .6, z[3] < .62 && !w ? 1 : 0); if (male) cow.put(i, 0, 0, -9, 0, 0, 0, 0); } cow.done(n); cow.tick(t); bull.done(Math.floor((n + 2) / 5)); bull.tick(t);
        const key = [q.y0, q.y1, Math.floor(q.now + .001), s.p.line].join(); if (key !== tint.last) { tint.last = key; for (const y in where) { const on = +y <= q.now + .001 && +y >= Math.min(q.y0, q.y1), c = on ? '#FFFFFF' : '#B9AF98'; for (let i = where[y][0]; i < where[y][1]; i++) line.tint(i, c); } } line.visible = !!s.p.line; line.tick(t * .2); { let c = 0; const lim = q.done && s.ts > 0 ? 2023 : Math.floor(q.now + .001); for (const y in where) if (+y <= lim) c = Math.max(c, where[y][1]); line.count = c; }      // years still to come stay empty: the herd must not give the answer away
        F1.position.set(colX(q.y0), E.fence, H(colX(q.y0), E.fence)); F2.position.set(colX(q.y1), E.fence, H(colX(q.y1), E.fence)); tube.fill(.003 + gh * clamp(q.inches, 0, 75) / 75, '#5AA9E6', .62); gg.visible = !!s.p.rain;
      };
    }, { radius: 2.4, focus: [0, 0, .05], frame: [[-1.55, -1.20, 0], [1.55, 1.35, .16]], frameN: [[-1.55, -1.0, 0], [1.55, 1.15, .12]], view: { theta: -Math.PI / 2, phi: .62 } });
    G.draw(g, S, sc, { bg: '#A9C8E6' });
    const N = nar(g), L = [], fz = .37;
    const fa = N ? [colX(p.y0), HEAD.fence - .34, .10] : [colX(p.y0), HEAD.fence, fz], ta = [colX(p.y1), HEAD.fence, N ? fz + .10 : fz]; if (N) { const q = G.at(S, fa), w = G.at(S, [colX(p.y0), HEAD.fence, .12]), z = G.at(S, ta), u = G.at(S, [colX(p.y1), HEAD.fence, .12]), c = g.ctx; c.save(); c.lineWidth = 2; [[q, w, '#A9CFFF'], [z, u, '#FFB3A4']].forEach(([m, n, col]) => { c.strokeStyle = col; c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(n.x, n.y); c.stroke(); }); c.restore(); } G.handle(g, S, fa, 'from', { r: 14 }); G.handle(g, S, ta, 'to', { r: 14 });
    const val = y => ELKN[y - 1978] == null ? 'nobody counted' : ELKN[y - 1978] + ' elk';
    L.push({ at: fa, text: p.y0 + (v.now >= p.y0 ? ': ' + val(p.y0) : ''), side: 'l', r: 8, colour: '#A9CFFF' }); L.push({ at: ta, text: p.y1 + (v.done ? ': ' + val(p.y1) : ''), side: 'r', r: 8, colour: '#FFB3A4' });
    if (p.rain) L.push({ at: [1.40, -1.24, N ? .56 : .40], text: N ? (v.known ? 'rain ' + fmt(v.inches) + ' in' : 'no rain record') : 'rain this year', sub: N ? '' : v.rainSaid, side: N ? 't' : 'l', r: N ? 0 : 30 }); if (p.line) L.push({ at: [colX(1990), .62, .10], text: N ? '1 elk here = 25' : 'the herd, lined up by year', sub: N ? '' : 'here one elk stands for 25', side: N ? 't' : 'l' });
    G.labels(g, S, L);
    kit().header(g, A().headline(g, v.head), N ? 'every elk is drawn, 5 times too big · Tomales Point, California' : v.sub);
  }

  /* ---------------- 4 · St Matthew Island ---------------- */
  const ISL = { W: 4.4, D: 2.8, len: .0285, max: 7200, px: 1.52, py: -1.22 };
  function drawScarcity(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, I = ISL;
    const sc = G.scene(S, 'isle', K => {
      K.sky({ elevation: 24, azimuth: 215, clouds: .55, haze: .6, r: 60 });
      const H = (x, y) => { const e = 1 - Math.pow(Math.abs(x) / 1.95, 2.6) - Math.pow(Math.abs(y) / 1.02, 2.6) + .5 * (a.fbm(x * 2.2, y * 2.2, 4) - .5); return -.10 * (1 - a.smooth(-.9, 0, e)) - .012 + a.smooth(0, .16, e) * .07 + a.smooth(.2, 1, e) * (.05 + .55 * Math.pow(a.fbm(x * 1.5 + 5, y * 1.9 + 2, 4), 2.6) * a.smooth(-.2, .6, y + .35)); };
      const col = (g1, g2) => (x, y, z, s) => { const n = a.fbm(x * 6, y * 6, 4), m = a.fbm(x * 34, y * 34, 3); let c = a.mixc(a.hex(g1), a.hex(g2), n); c = a.mixc(c, a.hex('#77716A'), Math.max(a.smooth(.16, .26, z), a.smooth(.35, .6, s))); c = c.map(q => q * (.8 + .4 * m)); return z < .03 ? a.mixc(c, a.hex('#5D5852'), .7) : c; }, snow = (x, y, z, s) => { const m = a.fbm(x * 9, y * 9, 4), c = a.mixc(a.hex('#F4F7FB'), a.hex('#C9D6E4'), m); return a.mixc(c, a.hex('#6F6A66'), Math.max(a.smooth(.50, .75, s), a.smooth(.030, .012, z)) * .9); };
      const land = a.land(K, I.W, I.D, H, col('#7C7354', '#8F7A52'), { nx: 220, second: snow }), sea = a.sea(K, I.W, I.D, H, { deep: '#274A5C', shallow: '#5E8F96', sky: '#B6C6D2' });
      const ok = (x, y) => { const z = H(x, y); return z > .046 && z < .24; }, r = a.rng(2), pts = a.scatter(I.max, 3.9, 2.3, ok, 4), NL = 5600, lp = a.scatter(NL, 3.9, 2.3, ok, 9), li = a.many(K, NL, a.cushion(K, 1), { cast: false }), lt = lp.map(q => [.018 + .022 * r(), .5 + .9 * (a.fbm(q[0] * 5 + 3, q[1] * 5, 3) - .5) + .35 * (r() - .5)]); let lk = -1;
      const herd = a.herd(K, a.miniDeer(K, 'reindeer'), I.max, Object.assign({ rate: 5, cast: false }, a.NECK.reindeer)); pts.forEach((q, i) => herd.put(i, q[0], q[1], H(q[0], q[1]) + .005, r() * TAU, I.len * (.85 + .3 * r()), i % 4 ? 0 : 1, i % 3 ? 1 : 0)); herd.done(0);
      const NB = 900, bone = a.many(K, NB, a.bones(K)), Z = new K.T.Vector3(0, 0, 1), Q = new K.T.Quaternion(); for (let i = 0; i < NB; i++) { const q = pts[(i * 7 + 3) % pts.length]; bone.at(i, q[0] + .008, q[1] - .008, H(q[0], q[1]) + .004, .028, Q.setFromAxisAngle(Z, r() * TAU).clone()); } bone.done(0);
      /* the ship that brought them, and a block of the ground cut out where the shovel is */
      const sh = K.group({ at: [-1.62, -.98, .0], rot: [0, 0, .35] }); K.extrude([[-.13, -.034], [.09, -.038], [.17, 0], [.09, .038], [-.13, .034]], .038, 'gloss', { in: sh, at: [0, 0, -.008], m: { color: '#33424E' } }); K.box([.10, .046, .040], 'plaster', { in: sh, at: [-.055, 0, .050] }); K.cyl(.010, .045, 'gloss', { in: sh, at: [-.06, 0, .066], m: { color: '#C24A34' } }); K.cyl(.003, .11, 'steel', { in: sh, at: [.06, 0, .02] });
      const B = K.group({ at: [-1.05, -1.36, .02] }), bs = .52, bd = .28; K.box([bs, bd, .15], 'soil', { in: B, at: [0, 0, .075], bevel: .004 }); K.box([bs + .05, bd + .05, .022], 'wood', { in: B, at: [0, 0, -.010], m: { color: '#7C5D3E' } }); const nb = 330, bl = a.many(K, nb, a.cushion(K, 2), { in: B }), bp = a.scatter(nb, bs * .96, bd * .94, () => true, 5), rk = a.many(K, 26, a.cushion(K, 1), { in: B, m: { map: K.tex.stone(), roughness: 1 } }); bp.slice(0, 26).forEach((q, i) => { rk.at(i, q[0], q[1], .150, [.05, .042, .022]); rk.tint(i, '#8E8880'); }); rk.done(); const sn = K.box([bs * .99, bd * .98, 1], 'matt', { in: B, at: [0, 0, .15], bevel: 0, m: { color: '#F6FAFE', roughness: .9, transparent: true, opacity: .62 } });
      const rl = K.screen(.030, .20, { in: B, at: [bs / 2 + .022, -bd / 2, .25], rot: [Math.PI / 2, 0, 0], px: 96, lit: false, side: K.T.DoubleSide }); rl.paint('c', (c, w, h) => { c.fillStyle = '#FFF9E6'; c.fillRect(0, 0, w, h); c.fillStyle = '#1D232C'; c.font = '700 ' + w * .55 + 'px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let q = 0; q <= 16; q += 2) { const y = h - q / 16 * h; c.fillRect(0, y - 1.5, q % 4 ? w * .3 : w * .5, 3); if (q % 4 === 0 && q && q < 16) c.fillText(q, w * .70, y); } });
      K.rod([-bs / 2 + .03, -bd / 2 - .012, .150], [-bs / 2 + .03, -bd / 2 - .012, .150 + REIN.depth0 * .0125], .0065, 'gloss', { in: B, m: { color: '#D8432E' } }); K.box([.10, .004, .012], 'gloss', { in: B, at: [-bs / 2 + .08, -bd / 2 - .012, .150 + REIN.depth0 * .0125], bevel: 0, m: { color: '#D8432E' } }); const pin = K.group(); K.cyl(.004, .20, 'wood', { in: pin, at: [0, 0, .02], m: { color: '#B98A54' } }); K.extrude([[-.016, 0], [.016, 0], [.014, .040], [0, .052], [-.014, .040]].map(q => [q[0], -q[1]]), .003, 'steel', { in: pin, at: [0, 0, .045], rot: [Math.PI / 2, 0, 0] }); K.rod([-.018, 0, .22], [.018, 0, .22], .0045, 'wood', { in: pin });
      /* the herd's tally pole, with the hunters' mark */
      const P = K.group({ at: [I.px, I.py, .0] }), ph = .62; K.box([.085, .020, ph + .05], 'wood', { in: P, at: [0, .012, ph / 2 + .02], m: { color: '#E9E0CB' } }); const ps = K.screen(.080, ph, { in: P, at: [0, 0, ph / 2 + .02], rot: [Math.PI / 2, 0, 0], px: 128, lit: false }); ps.paint('p', (c, w, h) => { c.fillStyle = '#FAF6EA'; c.fillRect(0, 0, w, h); c.fillStyle = '#1D232C'; c.font = '700 ' + w * .27 + 'px "IBM Plex Sans",sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; for (let q = 0; q <= 7; q++) { const y = h - q * 1000 / 7200 * h; c.fillRect(0, y - 1.5, w * .16, 3); if (q) c.fillText(q + ',000', w * .20, y); } }); const pc = K.cyl(.009, 1, 'gloss', { in: P, at: [.030, -.010, .02], bevel: 0, m: { color: '#C2402E' } }), pm = K.box([.12, .008, .010], 'gloss', { in: P, at: [0, -.016, 0], bevel: 0, m: { color: '#2F7FE0' } });
      return s => {
        const q = s.v, t = s.ta || 0, L = q.lichen; sea.step(t); land.wear(q.snow); const k = Math.round(L * 120) + (q.snow > .5 ? 500 : 0); if (k !== lk) { lk = k; let m = 0; for (let i = 0; i < NL; i++) { const f = clamp((L * 1.5 - lt[i][1]) * 2.2 + .15, 0, 1) * (L > .002 ? 1 : 0); if (f < .06) continue; const e = lt[i][0] * (.45 + .55 * f); li.at(m, lp[i][0], lp[i][1], H(lp[i][0], lp[i][1]) - .003, [e * 1.65, e * 1.65, e * .42 * f]); li.tint(m, q.snow > .5 ? '#F4F7FA' : ['#E2E2C8', '#D3D9BE', '#ECE8D3', '#C6CEAE'][i % 4]); m++; } li.done(m); }
        herd.count = Math.min(I.max, Math.round(q.n)); herd.tick(t); bone.count = Math.min(NB, Math.round(q.bones));
        const lo = q.here, sx = s.p.sx, sy = s.p.sy; for (let i = 0; i < nb; i++) { const f = clamp(lo * 1.35 - (i % 9) * .04 * (1 - lo), 0, 1), e = .050 + .016 * Math.sin(i * 7), hh = q.depthMax * .0125 * f; if (lo * nb * 1.6 < i) { bl.at(i, 0, 0, -9, 0); continue; } bl.at(i, bp[i][0], bp[i][1], .150 + hh * (.25 + .5 * ((i * .618) % 1)), [e, e, Math.max(.004, e * .7 * f)]); bl.tint(i, ['#E6E6CE', '#D6DCC2', '#EFEBD8', '#C9D1B2'][i % 4]); } bl.done(); sn.visible = q.snowCm > .5; sn.scale.z = Math.max(.001, q.snowCm * .0025); sn.position.z = .150 + q.snowCm * .00125;
        pin.position.set(sx, sy, H(sx, sy)); pc.scale.z = Math.max(.001, ph * clamp(q.n / 7200, 0, 1)); pm.visible = s.p.rule > 0; pm.position.z = .02 + ph * s.p.rule / 7200;
      };
    }, { radius: 2.4, focus: [0, 0, 0], frame: [[-1.50, -1.42, 0], [1.50, .80, .22]], frameN: [[-1.74, g.w > 480 ? -1.95 : -1.66, 0], [1.66, .80, .25]], view: { theta: -1.57, phi: nar(g) ? .92 : .60 } });
    G.draw(g, S, sc, { bg: '#AFC3D3' });
    const N = nar(g), L = []; G.handle(g, S, [p.sx, p.sy, .29], 'shovel', { r: N ? 12 : 14 }); G.handle(g, S, [ISL.px, ISL.py - .02, .02 + .62 * p.rule / 7200], 'rule', { r: N ? 11 : 13 });
    L.push({ at: [-.92, -1.50, .22], text: 'lichen here: ' + fmt(v.hereCm, 1) + ' of 10 cm', sub: N ? '' : 'ground under the shovel, enlarged · red mark: 1944' + (v.snowCm > .5 ? ' · snow on top' : ''), side: 'r', r: N ? 0 : 22 });
    L.push({ at: [ISL.px, ISL.py, .02 + .62 * clamp(v.n / 7200, 0, 1)], text: fmt(v.n) + ' reindeer', sub: N ? '' : 'every one is drawn', side: 'l', r: 14, colour: '#FFB3A4' });
    const box = A().fixed(g, S, [ISL.px, ISL.py, .0], p.rule ? 'hunt down to ' + fmt(p.rule) : 'no hunting', N ? '' : p.rule ? 'every autumn, then calves are born' : 'pull the ring up to set a rule', '#A9CFFF', 26);
    if (v.bones > 600 && !N) L.push({ at: [.30, -.93, .02], text: 'bones of the starved', side: 'b' });
    G.labels(g, S, L, { avoid: [box] }); kit().header(g, A().headline(g, v.head), N ? 'reindeer drawn larger than life · a model fitted to real counts' : v.sub);
  }

  /* ---------------- 5 · two kinds, one food ---------------- */
  const TRI = { s: .275, h: .27, d: .19, z0: .072, y: .07, X: [-.305, 0, .305], FY: -.150 };
  const KIND = { small: { name: 'small', len: .0225 }, large: { name: 'large', len: .040 }, green: { name: 'green', len: .026 } };
  function drawCompetition(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, C = TRI, pk = p.partner === 'bursaria' ? 'bursaria' : 'aurelia', pn = pk === 'bursaria' ? 'green' : 'small', cap = 560;
    const sc = G.scene(S, 'comp' + pk, K => {
      const D = benchDrops(K, a, [{ x: C.X[0], name: pn.toUpperCase() + ' KIND ALONE' }, { x: C.X[1], name: 'BOTH TOGETHER' }, { x: C.X[2], name: 'LARGE KIND ALONE' }], C), out = D.map((q, i) => ({ q, food: a.specks(K, 700, { r: .0010, box: q.box, at: q.at, seed: i + 1 }), yeast: a.specks(K, 260, { r: .0021, box: q.box, at: q.at, seed: i + 11, yeast: 1 }), s: i < 2 ? a.crowd(K, pk, cap, { far: 1, box: q.box, at: q.at, len: KIND[pn].len, seed: 3 + i }) : null, l: i > 0 ? a.crowd(K, 'caudatum', 300, { far: 1, box: q.box, at: q.at, len: KIND.large.len, seed: 7 + i, hair: '#FFFFFF' }) : null }));
      const tube = C.X.map(x => { const t = tubeAt(K, x - .075, C.FY, .0092, .085); t.fill(.046, '#BFE0D6', .45); return t; }); void tube;
      const mS = K.meter(pn.toUpperCase(), { at: [C.X[0] + .035, C.FY, 0], w: .105, h: .060 }), mL = K.meter('LARGE', { at: [C.X[2] + .035, C.FY, 0], w: .105, h: .060 }), m1 = K.meter(pn.toUpperCase(), { at: [C.X[1] - .012, C.FY, 0], w: .082, h: .060 }), m2 = K.meter('LARGE', { at: [C.X[1] + .078, C.FY, 0], w: .082, h: .060 });
      return s => { const q = s.v, t = s.ta || 0; out.forEach((o, i) => { const z = q.tube[i]; o.q.w.step(t); o.food.show(700 * clamp(z.food, 0, 1), t); o.yeast.show(260 * clamp(z.yeast, 0, 1), t); if (o.s) o.s.show(z.s, t); if (o.l) o.l.show(z.l, t); }); s.lastL = Math.round(q.tube[1].l) === 1 ? out[1].l.where(0) : null; mS.show(fmt(q.tube[0].s), '', '#FFDC9A'); mL.show(fmt(q.tube[2].l), '', '#A9D8FF'); m1.show(fmt(q.tube[1].s), '', '#FFDC9A'); m2.show(fmt(q.tube[1].l), '', q.tube[1].l < .5 && q.day > 1 ? '#FF8E7A' : '#A9D8FF'); };
    }, { radius: .62, focus: [0, 0, .12], light: [-.4, -.8, 1], frame: [[-.43, -.15, g.w < 800 ? -.045 : .02], [.43, .02, .45]], frameN: [[-.45, -.17, g.w > 480 ? -.05 : 0], [.45, .14, .38]], view: { theta: -Math.PI / 2, phi: .17 } });
    G.draw(g, S, sc, { bg: '#10161F' });
    const N = nar(g), L = [], z = C.z0 + C.h + .012; G.handle(g, S, [C.X[0], C.y - C.d / 2, z], 'n1', { r: N ? 11 : 13 }); G.handle(g, S, [C.X[2], C.y - C.d / 2, z], 'n2', { r: N ? 11 : 13 });
    L.push({ at: [C.X[0], C.y - C.d / 2, z], text: g.w < 780 ? pn + ': ' + p.n1 : 'start with ' + p.n1, sub: g.w < 780 ? '' : 'of the ' + pn + ' kind, here and in the middle', side: 't', r: 6 }, { at: [C.X[2], C.y - C.d / 2, z], text: g.w < 780 ? 'large: ' + p.n2 : 'start with ' + p.n2, sub: g.w < 780 ? '' : 'of the large kind, here and in the middle', side: 't', r: 6 });
    if (N) [pn + ' alone', 'both', 'large alone'].forEach((t, i) => L.push({ at: [C.X[i], C.FY, .004], text: t, side: 'b' }));
    const alone = Math.round(v.tube[1].l); if (alone === 1 && v.day > 1 && S.lastL) L.push({ at: S.lastL, text: 'the last large one', side: 't', colour: '#A9D8FF' }); else if (!alone && p.n2 && v.day > 1) L.push({ at: [C.X[1], C.y - C.d / 2, C.z0 + C.h], text: 'no large ones left', side: 't', colour: '#FF9E8E' });
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), N ? 'animals drawn too big · food: ' + foodSaid(p) : v.sub);
  }
  const DRAW = { limits: drawLimits, capacity: drawCapacity, data: drawData, scarcity: drawScarcity, competition: drawCompetition };
  /* ============================================================
     GRAPHS AND NUMBERS — a graph shows what has happened, never what will
     ============================================================ */
  const CA_ = '#6FB4FF', CB_ = '#FFB35C', GREEN = '#7ED957', RED = '#FF7D6B', PALE = '#E9E3C8';
  function plot1(S, g) {
    const p = S.p, K = kit(), v = S.v, key = (items, note) => K.plotKey(g, items, note);
    if (p.setup === 'limits') {
      const H = ['A', 'B'].map(k => S.J[k].hist.map(h => [h[0] / 7, h[1]])), top = Math.max(15, ...H[0].map(h => h[1]), ...H[1].map(h => h[1])) * 1.12, k = key([{ c: CA_, label: 'left half' }, { c: CB_, label: 'right half' }, { c: GREEN, label: 'looks green above this', dash: [4, 3] }]);
      const P = g.Plot({ xmin: 0, xmax: WK, ymin: 0, ymax: top, pad: { t: k.t }, xlabel: 'weeks', ylabel: 'algae (mg of green in 1,000 L)', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.hline(LAKE.greenAt, GREEN, [4, 3]); P.line(H[0], CA_, 2.6); P.line(H[1], CB_, 2.6); }); k.draw(P); return;
    }
    if (p.setup === 'capacity') {
      const pts = k => S.T[k].days.map(d => [d.day, d.kind[0].count]), A1 = pts('A'), B1 = pts('B'), k = key([{ c: CA_, label: 'tube A, counted', dot: 1 }, { c: CB_, label: 'tube B, counted', dot: 1 }]), top = Math.max(80, p.startA, p.startB, ...A1.map(q => q[1]), ...B1.map(q => q[1])) * 1.08;
      const P = g.Plot({ xmin: 0, xmax: CAPD, ymin: 0, ymax: top, pad: { t: k.t }, xlabel: 'days', ylabel: 'animals in one sample', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { [['A', A1, CA_], ['B', B1, CB_]].forEach(([q, D, c]) => { P.line(S.T[q].days.map(d => [d.day, d.kind[0].sample]), c, 1.6); D.forEach(z => P.dot(z[0], z[1], 3.4, c)); }); }); k.draw(P); return;
    }
    if (p.setup === 'data') {
      const run = elkRun(1978, 2023).filter(r => r.elk != null), k = key([{ c: '#8FA0C0', label: 'every count', dot: 1 }, { c: CB_, label: 'between your flags', dot: 1 }]), P = g.Plot({ xmin: 1977, xmax: 2024, ymin: 0, ymax: 640, pad: { t: k.t }, xlabel: 'year', ylabel: 'elk', xfmt: String, yfmt: f0 }).frame();
      const hide = !v.done; P.clip(() => { const shown = run.filter(r => !hide || r.year <= v.now + .01); for (let i = 1; i < shown.length; i++) if (shown[i].year - shown[i - 1].year === 1) P.line([[shown[i - 1].year, shown[i - 1].elk], [shown[i].year, shown[i].elk]], shown[i - 1].year >= v.y0 && shown[i].year <= Math.max(v.now, v.y0) ? CB_ : '#5F6E8E', shown[i - 1].year >= v.y0 && shown[i].year <= v.now ? 3 : 1.6); shown.forEach(r => P.dot(r.year, r.elk, 3, r.year >= v.y0 && r.year <= v.now ? CB_ : '#8FA0C0')); P.vline(v.y0, CA_, [4, 3]); P.vline(v.y1, RED, [4, 3]); }); k.draw(P); return;
    }
    if (p.setup === 'scarcity') {
      const R = scarRun(p), a = p.from === 1963 ? 1957 : 1944, b = scarEndY(p) + .01, t = v.t, H = [], L = []; for (let y = a; y <= Math.min(t, b) + 1e-6; y += .25) { const q = reinAt(R, y); H.push([y, q.herd]); L.push([y, q.lichen]); } const top = Math.max(1000, ...H.map(h => h[1])) * 1.12, k = key([{ c: RED, label: 'reindeer' }, { c: PALE, label: 'lichen left, % of the full carpet (right)' }]);
      const P = g.Plot({ xmin: a, xmax: b, ymin: 0, ymax: top, pad: { t: k.t, r: 40 }, xlabel: 'year', ylabel: 'reindeer', xfmt: x => String(Math.round(x)), yfmt: f0 }).frame(); P.clip(() => { P.line(L.map(q => [q[0], q[1] * top / 1.12]), PALE, 2.2); P.line(H, RED, 2.8); if (p.rule) P.hline(p.rule, CA_, [4, 3]); }); const c = g.ctx; c.save(); c.font = '500 10px "IBM Plex Mono",monospace'; c.fillStyle = PALE; c.textAlign = 'left'; c.textBaseline = 'middle'; [0, 50, 100].forEach(q => c.fillText(q + '%', P.x1 + 5, P.Y(q / 100 * top / 1.12))); c.restore(); k.draw(P); return;
    }
    const T = S.C[1], g1 = compKinds(p)[0], D = T.days, top = Math.max(60, ...D.map(d => Math.max(d.kind[0].sample, d.kind[1].sample, d.kind[0].count, d.kind[1].count))) * 1.10, k = key([{ c: g1 === 'green' ? GREEN : '#FFDC9A', label: g1 + ' kind' }, { c: '#A9D8FF', label: 'large kind' }, { c: '#C8D2E6', label: 'dots: the daily counts', dot: 1 }]);
    const P = g.Plot({ xmin: 0, xmax: COMPD, ymin: 0, ymax: top, pad: { t: k.t }, xlabel: 'days', ylabel: 'in one sample, both together', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.line(D.map(d => [d.day, d.kind[0].sample]), g1 === 'green' ? GREEN : '#FFDC9A', 2.8); P.line(D.map(d => [d.day, d.kind[1].sample]), '#A9D8FF', 2.8); D.forEach(d => { P.dot(d.day, d.kind[0].count, 2.8, g1 === 'green' ? GREEN : '#FFDC9A'); P.dot(d.day, d.kind[1].count, 2.8, '#A9D8FF'); }); }); k.draw(P);
  }
  const restK = memo(q => [0, .25, .5, 1, 1.5, 2, 2.5, 3].map(f => [f, f ? parRest('large', { bacteria: f }, q.vol) : 0]), q => String(q.vol));
  const rules = memo(() => [0, 20, 100, 200, 300, 400, 500, 700, 1000, 1500, 2000, 3000].map(r => { const R = reinStart({ landed: 29 }); while (R.y < 1994) reinYear(R, { rule: r, winter: 'hard' }); return [r, R.F + R.M, R.L / reinFull()]; }), () => 'r');
  function waitCard(g, t) { const c = g.ctx; c.clearRect(0, 0, g.w, g.h); c.save(); c.fillStyle = '#A9B6D3'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '500 13px "IBM Plex Sans",sans-serif'; kit().wrapText(c, t, g.w / 2, g.h / 2 - 10, g.w - 50, 18, 3); c.restore(); }
  function plot2(S, g) {
    const p = S.p, K = kit(), v = S.v, key = (items, note) => K.plotKey(g, items, note);
    if (p.setup === 'limits') {
      /* two panels, each with a scale of its own: there is always far more nitrogen than phosphorus */
      const c = g.ctx, W = g.w, H = g.h, two = [['N', 'Nitrogen left in the water', '#4F8FD0', 60], ['P', 'Phosphorus left in the water', '#E8803A', 6]]; c.clearRect(0, 0, W, H); c.save(); c.textBaseline = 'middle';
      two.forEach(([q, name, col, least], i) => { const y0 = i * H / 2 + 8, top = Math.max(least, v.A[q], v.B[q]) * 1.05, x0 = 78, x1 = W - 92, h = Math.min(26, H / 2 / 4.2); c.textAlign = 'left'; c.font = '600 12.5px "IBM Plex Sans",sans-serif'; c.fillStyle = '#DCE6F6'; c.fillText(name, 12, y0 + 10); ['A', 'B'].forEach((k, j) => { const y = y0 + 26 + j * (h + 8), n = v[k][q]; c.font = '500 12px "IBM Plex Sans",sans-serif'; c.fillStyle = '#A9B6D3'; c.fillText(j ? 'right half' : 'left half', 12, y + h / 2); c.fillStyle = 'rgba(150,170,210,.12)'; c.fillRect(x0, y, x1 - x0, h); c.fillStyle = col; c.fillRect(x0, y, Math.max(1.5, (x1 - x0) * n / top), h); c.fillStyle = '#E7EDFB'; c.font = '600 12px "IBM Plex Mono",monospace'; c.fillText(fmt(n, n < 10 ? 1 : 0), x1 + 8, y + h / 2); }); });
      c.font = '500 11px "IBM Plex Sans",sans-serif'; c.fillStyle = '#8FA0C0'; c.textAlign = 'right'; c.fillText('mg in 1,000 L', W - 12, 18); c.restore(); return;
    }
    if (p.setup === 'capacity') { if (!v.done) return waitCard(g, 'This graph shows how food sets the limit. It appears when the 16 days are over.'); const D = restK({ vol: +p.vol }), k = key([{ c: GREEN, label: 'where a tube settles' }, { c: CA_, label: 'A', dot: 1 }, { c: CB_, label: 'B', dot: 1 }]), P = g.Plot({ xmin: 0, xmax: 3, ymin: 0, ymax: 190, pad: { t: k.t }, xlabel: 'scoops of food a day', ylabel: 'animals in one sample', xfmt: x => x.toFixed(1), yfmt: f0 }).frame(); P.clip(() => { P.line(D, GREEN, 2.6); P.dot(p.foodA, v.A.n, 6, CA_); P.dot(p.foodB, v.B.n, 4.5, CB_); }); k.draw(P); return; }
    if (p.setup === 'data') { const k = key([{ c: '#D8B45C', label: 'drier than usual', box: 1 }, { c: '#5AA9E6', label: 'wetter than usual', box: 1 }]), P = g.Plot({ xmin: 1977, xmax: 2024, ymin: -70, ymax: 100, pad: { t: k.t }, xlabel: 'year (October to September)', ylabel: 'rain, % from usual', xfmt: String, yfmt: x => (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x) }).frame(), c = g.ctx; P.clip(() => { for (let y = 1987; y <= 2023; y++) { const r = rainAt(y); if (r == null) continue; const x0 = P.X(y - .38), x1 = P.X(y + .38), y0 = P.Y(0), yy = P.Y(r); c.globalAlpha = y > v.y0 && y <= v.y1 ? 1 : .38; c.fillStyle = r < 0 ? '#D8B45C' : '#5AA9E6'; c.fillRect(x0, Math.min(y0, yy), x1 - x0, Math.max(1.5, Math.abs(yy - y0))); } c.globalAlpha = 1; P.hline(0, '#8FA0C0'); }); k.draw(P); return; }
    if (p.setup === 'scarcity') { if (!v.done) return waitCard(g, 'This graph compares every hunters’ rule. It appears when your run is over.'); const D = rules({}).slice(), top = Math.max(800, ...D.map(d => d[1])) * 1.15, k = key([{ c: RED, label: 'alive in 1994 (29 landed in 1944)', dot: 1 }, { c: PALE, label: 'lichen left then, % (right)', dot: 1 }]), P = g.Plot({ xmin: -110, xmax: 3000, ymin: -top * .05, ymax: top, xticks: [0, 500, 1000, 1500, 2000, 2500, 3000], pad: { t: k.t, r: 40 }, xlabel: 'hunt down to (0 = no hunting)', ylabel: 'reindeer in 1994', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { const Z = D.shift(), LI = D.map(d => [d[0], d[2] * top / 1.15]); P.dot(0, Z[2] * top / 1.15, 5, '#A8A492'); P.dot(0, Z[1], 5, '#A8A492'); { const c = g.ctx; c.save(); c.font = '500 11px "IBM Plex Sans",sans-serif'; c.fillStyle = '#C8C2AC'; c.textAlign = 'left'; c.textBaseline = 'middle'; const wn = Math.min(280, P.x1 - P.X(1080) - 4); kit().wrapText(c, 'Grey dots: no hunting. The herd died out, and then the lichen came back.', P.X(1080), P.Y(top * .86), wn, 15, 4); c.restore(); } P.line(LI, 'rgba(233,227,200,.55)', 1.4); LI.forEach(d => P.dot(d[0], d[1], 3.4, PALE)); P.line(D.map(d => [d[0], d[1]]), '#A86A5E', 1.4); D.forEach(d => P.dot(d[0], d[1], 4, RED)); P.vline(p.rule, CA_, [4, 3]); }); const c = g.ctx; c.save(); c.font = '500 10px "IBM Plex Mono",monospace'; c.fillStyle = PALE; c.textAlign = 'left'; c.textBaseline = 'middle'; [0, 50, 100].forEach(q => c.fillText(q + '%', P.x1 + 5, P.Y(q / 100 * top / 1.15))); c.restore(); k.draw(P); return; }
    const g1 = compKinds(p)[0], a = S.C[0].days, b = S.C[2].days, top = Math.max(60, ...a.map(d => d.kind[0].sample), ...b.map(d => d.kind[0].sample)) * 1.12, k = key([{ c: g1 === 'green' ? GREEN : '#FFDC9A', label: g1 + ' alone' }, { c: '#A9D8FF', label: 'large alone' }]), P = g.Plot({ xmin: 0, xmax: COMPD, ymin: 0, ymax: top, pad: { t: k.t }, xlabel: 'days', ylabel: 'in one sample, each alone', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.line(a.map(d => [d.day, d.kind[0].sample]), g1 === 'green' ? GREEN : '#FFDC9A', 2.8); P.line(b.map(d => [d.day, d.kind[0].sample]), '#A9D8FF', 2.8); }); k.draw(P);
  }
  const SHORT = { phosphorus: 'phosphorus', nitrogen: 'nitrogen', light: 'light', none: 'nothing yet' };
  function readouts(S) {
    const p = S.p, v = S.v, R = (label, value, unit, hint, flag) => ({ label, value: String(value), unit: unit || '', hint: hint || null, flag: flag || null });
    if (p.setup === 'limits') { const go = v.week > 3; return [R('Week', f0(v.week), 'of ' + WK), R('Left: algae', v.A.algae.toFixed(1), 'mg in 1,000 L', v.A.isGreen ? 'looks green' : 'looks clear', 'accent'), R('Right: algae', v.B.algae.toFixed(1), 'mg in 1,000 L', v.B.isGreen ? 'looks green' : 'looks clear', 'accent'), R('Left is short of', go ? SHORT[v.A.limit] : '?', '', go ? null : 'wait three weeks'), R('Right is short of', go ? SHORT[v.B.limit] : '?', '', go ? null : 'wait three weeks'), ...(phone() ? [] : [R('Disk seen down to', v.A.sec.toFixed(1) + ' / ' + v.B.sec.toFixed(1), 'm', 'left / right'), R('Disk is at', p.disk.toFixed(1), 'm')])]; }
    if (p.setup === 'capacity') return [R('Day', f0(v.day), 'of ' + CAPD), R('A: in one sample', f0(v.A.n), '', f0(v.A.tube) + ' in the tube', 'accent'), R('B: in one sample', f0(v.B.n), '', f0(v.B.tube) + ' in the tube', 'accent'), R('A: born in a day', f0(v.A.births), 'a sample', 'died ' + f0(v.A.died) + ', taken out ' + f0(v.A.out)), R('B: born in a day', f0(v.B.births), 'a sample', 'died ' + f0(v.B.died) + ', taken out ' + f0(v.B.out)), R('Water in each tube', p.vol, 'mL')];
    if (p.setup === 'data') { const c = elkChange(v.y0, v.y1), q = dryCount(p); return [R('Year', v.year), R('Elk counted', v.count == null ? 'no count' : v.count, '', v.year === 1998 ? 'maybe counted twice' : null, 'accent'), R('Rain', v.known ? fmt(v.inches) : 'not recorded', v.known ? 'inches' : '', v.known ? 'usual: 38' : null), R('Change between flags', v.done ? (c.change == null ? 'unknown' : (c.change > 0 ? '+' : '') + c.change) : '?', v.done && c.change != null ? 'elk' : '', v.done ? null : 'when the years have run'), R('Dry years between', q.n ? q.d + ' of ' + q.n : 'no record')]; }
    if (p.setup === 'scarcity') return [R('Year', v.year, '', v.season), R('Reindeer', f0(v.n), '', null, 'accent'), R('Lichen left', f0(v.lichen * 100), '%', 'of the first carpet', 'accent'), R('Under the shovel', v.hereCm.toFixed(1), 'cm of lichen'), R('Hunted this autumn', f0(v.hunted), ''), R('Starved or died, last winter', f0(v.died), ''), R('Snow in the winter of 1963', S.ta > 0 && v.year >= 1963 ? p.hard ? 'deep' : 'usual' : '?', '', S.ta > 0 && v.year >= 1963 ? p.hard ? 'harder to dig for lichen' : 'lichen easier to reach' : p.hard ? 'switch: hard' : 'switch: usual')];
    const g1 = compKinds(p)[0]; return [R('Day', f0(v.day), 'of ' + COMPD), R('Together: ' + g1, f0(v.tube[1].s), 'a sample', null, 'accent'), R('Together: large', f0(v.tube[1].l), 'a sample', null, 'accent'), R(g1[0].toUpperCase() + g1.slice(1) + ' alone', f0(v.tube[0].s), 'a sample'), R('Large alone', f0(v.tube[2].l), 'a sample'), R('Food each day', p.bact.toFixed(2) + ' + ' + p.yeast.toFixed(2), 'scoops', 'bacteria + yeast')];
  }
  const plus = d => Math.abs(d) < .05 ? '0' : (d > 0 ? '+' : '−') + Math.abs(d).toFixed(1);
  function equation(S) {
    const p = S.p, v = S.v;
    if (p.setup === 'limits') return ['A', 'B'].map((k, i) => { const f = lakeFactors(S.J[k]); return (i ? 'right' : 'left') + ': growth = ' + LAKE.rmax + ' × smallest of (N ' + f.fN.toFixed(2) + ', P ' + f.fP.toFixed(2) + ', light ' + f.fL.toFixed(2) + ') = <b>' + (LAKE.rmax * f.min).toFixed(2) + ' a day</b>'; }).join('<br>');
    if (p.setup === 'capacity') return ['A', 'B'].map(k => k + ': born ' + v[k].births.toFixed(1) + ' − lost ' + v[k].lost.toFixed(1) + ' = <b>' + plus(v[k].births - v[k].lost) + '</b> a day in a sample').join('<br>');
    if (p.setup === 'data') { const c = elkChange(v.y0, v.y1); return !v.done ? 'change = count in ' + v.y1 + ' − count in ' + v.y0 : c.change == null ? 'change = ? (one count is missing)' : 'change = ' + c.to + ' − ' + c.from + ' = <b>' + (c.change < 0 ? '−' : '+') + Math.abs(c.change) + ' elk</b>, which leaves ' + f0(c.share * 100) + ' % of ' + c.from; }
    if (p.setup === 'scarcity') { const R = scarRun(p), q = R.hist[clamp(v.year - 1944, 0, R.hist.length - 1)]; return 'lichen in ' + v.year + ' (tonnes): ' + fmt(q.L) + ' − eaten ' + fmt(q.eaten) + ' − trampled ' + fmt(q.trampled) + ' + grown back ' + fmt(q.regrown) + ' = <b>' + fmt(q.L - q.eaten - q.trampled + q.regrown) + '</b>'; }
    const q = parLast(S.C[1]); return ['s', 'l'].map((k, i) => (i ? 'large' : compKinds(p)[0]) + ': born ' + (q.kind[i].births / 10).toFixed(1) + ' − lost ' + ((q.kind[i].deaths + q.kind[i].removed) / 10).toFixed(1) + ' = <b>' + ((q.kind[i].births - q.kind[i].deaths - q.kind[i].removed) / 10).toFixed(1).replace('-', '−') + '</b> a day in a sample').join('<br>');
  }
  const EQ_NOTE = { limits: 'Each number between 0 and 1 says how well that need is met. The smallest one sets the pace.', capacity: 'Lost = died + taken out to be counted. When born and lost are equal, the number stays level.', data: 'Subtract the first count from the last. A minus sign means a loss.', scarcity: 'The island’s food account for one year. If more is taken than grows back, the carpet shrinks.', competition: 'Both kinds lose some every day. The one that can still replace its losses when food is scarce stays.' };
  /* ============================================================
     PREDICT FIRST — the answer is always worked out from the settings
     ============================================================ */
  const amount = (n, w) => n ? n + ' ' + w : '';
  const loadSaid = L => [amount(L.C, 'sugar'), amount(L.N, 'nitrogen'), amount(L.P, 'phosphorus')].filter(Boolean).join(', ') || 'nothing';
  const fed = v => v ? scoop(v) + ' of food' : 'no food';
  const PREDICT = {
    limits: { ask: S => 'Sacks for each week. <b>Left half:</b> ' + loadSaid(loadOf(S.p, 'A')) + '. <b>Right half:</b> ' + loadSaid(loadOf(S.p, 'B')) + '. After 20 weeks, which half turns green?', options: [{ v: 'A', label: 'The left half' }, { v: 'B', label: 'The right half' }, { v: 'both', label: 'Both' }, { v: 'none', label: 'Neither' }],
      answer: S => lakeAnswer(S.p), done: S => S.v.week >= 20, why: S => lakeWhy(S.p) },
    capacity: { ask: S => 'In each sample, tube A starts with <b>' + S.p.startA + '</b> and tube B with <b>' + S.p.startB + '</b>. Each day A gets <b>' + fed(S.p.foodA) + '</b> and B gets <b>' + fed(S.p.foodB) + '</b>. After 16 days, which tube has more?', options: [{ v: 'A', label: 'Tube A' }, { v: 'B', label: 'Tube B' }, { v: 'same', label: 'About the same' }, { v: 'none', label: 'Both are empty' }],
      answer: S => capAnswer(S.p), done: S => S.v.done, why: S => capWhy(S.p) },
    data: { ask: S => dataAsk(S.p), options: () => dataOptions(), answer: S => dataAnswer(S.p), done: S => S.v.done, why: S => dataWhy(S.p) },
    scarcity: { ask: S => scarAsk(S.p), options: S => scarOptions(S.p), answer: S => scarAnswer(S.p), done: S => S.v.done, why: S => scarWhy(S.p) },
    competition: { ask: S => 'The middle tube gets <b>' + S.p.n1 + ' ' + (S.p.partner === 'bursaria' ? 'green' : 'small') + '</b> and <b>' + S.p.n2 + ' large</b> in each sample. Its food: ' + foodSaid(S.p) + '. Who is still there after ' + COMPD + ' days?', options: S => [{ v: 'both', label: 'Both kinds' }, { v: 's', label: S.p.partner === 'bursaria' ? 'Only the green kind' : 'Only the small kind' }, { v: 'l', label: 'Only the large kind' }, { v: 'none', label: 'Neither' }],
      answer: S => compAnswer(S.p), done: S => S.v.done, why: S => compWhy(S.p) }
  };
  const PLAIN = {
    limits: 'growth goes on only while <b>every</b> needed thing is there. The one that runs out first stops it, and only more of <b>that</b> one starts it again',
    capacity: 'the food that comes each day ÷ the food one animal needs each day = how many can live there. This number is the <b>carrying capacity</b>',
    data: 'change in the herd = count at the end − count at the start. One graph can show <b>what</b> changed; you need a second record, such as rain, to look for a reason',
    scarcity: 'lichen next year = lichen now + what grows back − what is eaten. While more is eaten than grows back, the herd is living on borrowed food',
    competition: 'two kinds, one scarce food: the kind that can live on <b>less</b> food stays, the other is lost, without any fight'
  };
  const is = (...k) => S => k.includes(S.p.setup);
  const f0 = v => fmt(v), sacks = (key, name, max) => ({ key, label: name, min: 0, max, step: 1, unit: 'sacks a week', fmt: f0 });
  L.register({
    id: 'g7d-populations', grade: 7, unit: '7D', topics: ['D1'], subject: 'biology', chapter: 'Matter and Energy in Ecosystems',
    name: 'Populations and Limits', exams: ['NGSS MS-LS2-1', 'NGSS MS-LS2-A', 'CAST'], weight: 'Unit anchor', is3D: true, bloom: false, autoplay: true,
    stageHint: S => ({ limits: 'Drag a sack to either half' + (S.narrow ? '' : ' · pull the disk down'), capacity: 'Gold rings: animals at the start, food each day', data: 'Drag the two flags along the fence', scarcity: 'Gold rings: the shovel and the hunters’ rule', competition: 'Gold rings: how many of each kind to start with' })[S.p.setup] + ' · drag to turn',
    lede: 'How many living things can one place hold? Cut <b>a real lake</b> in two and feed each half something different. Dive into a drop of pond water where animals crowd until the <b>food runs short</b>. Read forty years of counts of a wild herd in California. Try to keep <b>reindeer alive on a lonely island</b> for fifty years. Then put two kinds on one food, and see who is left.',
    predict: PREDICT, plain: S => PLAIN[S.p.setup],
    params: preset({}),
    presets: [
      { name: 'Our own test: 30 sacks against 16', params: preset({}) },
      { name: 'The real experiment of 1973', params: preset({ NA: 5 }) },
      { name: 'A flood of nitrogen, both sides', params: preset({ NA: 20, NB: 20, PB: 0 }) },
      { name: 'Phosphorus in both halves', params: preset({ NA: 7, PA: 1, NB: 7, PB: 1 }) },
      { name: 'Four times the phosphorus on the right', params: preset({ NA: 7, PA: 1, NB: 20, PB: 4 }) },
      { name: 'Start with 2, start with 200', params: preset({ setup: 'capacity' }) },
      { name: 'Twice the food in tube B', params: preset({ setup: 'capacity', startB: 2, foodB: 2 }) },
      { name: 'No food in tube A', params: preset({ setup: 'capacity', startA: 60, startB: 60, foodA: 0 }) },
      { name: 'Bigger tubes, the same food', params: preset({ setup: 'capacity', vol: 10 }) },
      { name: 'The dry years 2012 to 2014', params: preset({ setup: 'data' }) },
      { name: 'The dry years 1987 to 1992', params: preset({ setup: 'data', y0: 1987, y1: 1992 }) },
      { name: '2002 to 2003, the usual rain', params: preset({ setup: 'data', y0: 2002, y1: 2003 }) },
      { name: 'The whole record', params: preset({ setup: 'data', y0: 1978, y1: 2023 }) },
      { name: 'From the landing, no hunting', params: preset({ setup: 'scarcity' }) },
      { name: 'Winter is coming, 1963', params: preset({ setup: 'scarcity', from: 1963 }) },
      { name: 'Hunt down to 300', params: preset({ setup: 'scarcity', from: 1944, rule: 300 }) },
      { name: 'Hunt down to 2,000', params: preset({ setup: 'scarcity', from: 1944, rule: 2000 }) },
      { name: 'Only 5 reindeer land', params: preset({ setup: 'scarcity', from: 1944, land: 5 }) },
      { name: 'Small against large', params: preset({ setup: 'competition' }) },
      { name: 'Give the large kind a head start', params: preset({ setup: 'competition', n1: 2, n2: 50 }) },
      { name: 'A green partner and two foods', params: preset({ setup: 'competition', partner: 'bursaria', bact: 1, yeast: 1 }) },
      { name: 'No food at all', params: preset({ setup: 'competition', n1: 40, n2: 40, bact: 0, yeast: 0 }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'Left half of the lake', when: is('limits'), items: [sacks('CA', 'Sugar', SMAX.C), sacks('NA', 'Nitrogen', SMAX.N), sacks('PA', 'Phosphorus', SMAX.P)] },
      { group: 'Right half of the lake', when: is('limits'), items: [sacks('CB', 'Sugar', SMAX.C), sacks('NB', 'Nitrogen', SMAX.N), sacks('PB', 'Phosphorus', SMAX.P)] },
      { group: 'The white disk', when: S => S.p.setup === 'limits' && !phone(), items: [{ key: 'disk', label: 'Lowered to', min: 0, max: 10, step: .5, unit: 'm', fmt: v => v.toFixed(1) }] },
      { group: 'Tube A', when: is('capacity'), items: [{ key: 'startA', label: 'Animals at the start', min: 0, max: 300, step: 1, unit: 'a sample', fmt: f0, restructure: true }, { key: 'foodA', label: 'Food each day', min: 0, max: 3, step: .25, unit: 'scoops', fmt: v => v.toFixed(2), restructure: true }] },
      { group: 'Tube B', when: is('capacity'), items: [{ key: 'startB', label: 'Animals at the start', min: 0, max: 300, step: 1, unit: 'a sample', fmt: f0, restructure: true }, { key: 'foodB', label: 'Food each day', min: 0, max: 3, step: .25, unit: 'scoops', fmt: v => v.toFixed(2), restructure: true }] },
      { group: 'Both tubes', when: is('capacity'), items: [{ key: 'vol', type: 'select', label: 'Water in each tube', restructure: true, options: [{ value: 5, label: '5 mL' }, { value: 10, label: '10 mL, the same food' }] }] },
      { group: 'Your two flags', when: is('data'), items: [{ key: 'y0', label: 'From', min: 1978, max: 2022, step: 1, unit: '', fmt: v => String(v), restructure: true }, { key: 'y1', label: 'To', min: 1979, max: 2023, step: 1, unit: '', fmt: v => String(v), restructure: true }] },
      { group: 'Show', when: is('data'), items: [{ key: 'rain', type: 'toggle', label: 'Rain on the hills', display: true }, { key: 'line', type: 'toggle', label: 'The herd lined up by year', display: true }] },
      { group: 'The herd', when: is('scarcity'), items: [{ key: 'from', type: 'select', label: 'Begin in', restructure: true, rebuild: true, options: [{ value: 1944, label: '1944, when the ship lands' }, { value: 1963, label: '1963, before the hard winter' }] }, { key: 'land', label: 'Reindeer landed in 1944', min: 2, max: 200, step: 1, unit: '', fmt: f0, restructure: true, when: S => S.p.from === 1944 }] },
      { group: 'The hunters', when: is('scarcity'), items: [{ key: 'rule', label: 'Every autumn, hunt down to', min: 0, max: 3000, step: 20, unit: '', fmt: v => v ? f0(v) : 'no hunting', restructure: true }] },
      { group: 'The weather', when: is('scarcity'), items: [{ key: 'hard', type: 'toggle', label: 'Hard winter of 1963', restructure: true }] },
      { group: 'The shovel', when: is('scarcity'), items: [{ key: 'sx', label: 'Along the island', min: -1.4, max: 1.4, step: .05, unit: '', display: true, fmt: v => v < -.45 ? 'west' : v > .45 ? 'east' : 'middle' }, { key: 'sy', label: 'Shore to hills', min: -.7, max: .5, step: .05, unit: '', display: true, fmt: v => v < -.3 ? 'near shore' : v > .2 ? 'hills' : 'plain' }] },
      { group: 'Who goes in', when: is('competition'), items: [{ key: 'partner', type: 'select', label: 'The other kind', restructure: true, options: [{ value: 'aurelia', label: 'the small kind' }, { value: 'bursaria', label: 'the green kind' }] }, { key: 'n1', label: 'Start of that kind', min: 0, max: 50, step: 1, unit: 'a sample', fmt: f0, restructure: true }, { key: 'n2', label: 'Start of the large kind', min: 0, max: 50, step: 1, unit: 'a sample', fmt: f0, restructure: true }] },
      { group: 'The food each day', when: is('competition'), items: [{ key: 'bact', label: 'Bacteria (float)', min: 0, max: 2, step: .25, unit: 'scoops', fmt: v => v.toFixed(2), restructure: true }, { key: 'yeast', label: 'Yeast (sinks)', min: 0, max: 2, step: .25, unit: 'scoops', fmt: v => v.toFixed(2), restructure: true }] }
    ],
    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ limits: 'Algae in each half', capacity: 'The daily counts', data: 'The herd, year by year', scarcity: 'The herd and its lichen', competition: 'The middle tube' })[S.p.setup], draw: plot1 },
      { title: S => ({ limits: 'What is left over in the water', capacity: 'Food and carrying capacity', data: 'Rain, year by year', scarcity: 'How many can the island keep?', competition: 'Each kind alone' })[S.p.setup], draw: plot2 }
    ],
    readouts, equation, eqNote: S => EQ_NOTE[S.p.setup],
    problems: [
      { source: 'NGSS MS-LS2-1 · CAST pattern: ratios', params: preset({ NB: 10, PB: 1 }), q: 'Algae use 7 sacks of nitrogen for every sack of phosphorus. This week the right half of the lake gets 10 sacks of nitrogen and 1 sack of phosphorus. The phosphorus runs out first. How many sacks of nitrogen are left over?', predict: { label: 'Nitrogen left', unit: 'sacks', tol: .02 }, measure: S => S.p.NB - LAKE.recN * S.p.PB, working: '1 sack of phosphorus needs 7 sacks of nitrogen. So 10 − 7 = <b>3</b> sacks are left, and they do nothing: phosphorus is the limit.' },
      { source: 'NGSS MS-LS2-1 · CAST pattern: sampling', params: preset({ setup: 'capacity' }), q: 'One sample is 0.5 mL, one tenth of the 5 mL tube. A sample holds 60 animals. How many are in the whole tube?', predict: { label: 'In the tube', unit: 'animals', tol: .01 }, measure: S => 60 * (S.p.vol / .5), working: 'The tube holds 5 ÷ 0.5 = 10 samples, and 10 × 60 = <b>600</b> animals.' },
      { source: 'NGSS MS-LS2-1 · CAST pattern: births and losses', params: preset({ setup: 'capacity' }), q: 'A tube holds level at 60 animals in each sample. In one day, for every sample, 41 animals die and 6 are taken out to be counted. How many new animals are born in that day?', predict: { label: 'Born that day', unit: 'animals', tol: .01 }, measure: () => 41 + 6, working: 'The number stays level only if births make up for every loss: 41 + 6 = <b>47</b> born. A level line does not mean that nothing happens. Compare with “born in a day” beside the stage.' },
      { source: 'NGSS MS-LS2-1 · CAST pattern: reading a graph', params: preset({ setup: 'data' }), q: 'Read the two flags: the herd in 2012 and in 2014. How many fewer elk were there in 2014?', predict: { label: 'Fewer elk', unit: 'elk', tol: .01 }, measure: S => ELKN[S.p.y0 - 1978] - ELKN[S.p.y1 - 1978], working: '540 − 286 = <b>254</b> fewer. 286 is 53 % of 540, so only about half the herd was left.' },
      { source: 'NGSS MS-LS2-1 · CAST pattern: evidence', params: preset({ setup: 'data', y0: 1987, y1: 1992 }), q: 'From 1987 to 1992 most years were dry. The herd went from 82 to 205 elk. How many times larger did it become?', predict: { label: 'Times larger', unit: '×', tol: .03 }, measure: S => ELKN[S.p.y1 - 1978] / ELKN[S.p.y0 - 1978], working: '205 ÷ 82 = <b>2.5</b> times. So the claim “dry years always shrink a herd” is false. A small herd had food to spare.' },
      { source: 'NGSS MS-LS2-1 · CAST pattern: doubling', params: preset({ setup: 'scarcity', land: 50 }), q: '50 reindeer land on the island in 1944. Four years later there are 200. How many years does the herd take to double once?', predict: { label: 'One doubling', unit: 'years', tol: .03 }, measure: S => 4 / Math.log2(herdAt(S.p, 1948) / S.p.land), working: '50 → 100 → 200 is two doublings in 4 years, so one takes 4 ÷ 2 = <b>2 years</b>. If nothing slowed it, there would be 1,600 by 1954. No island has food for that for ever.' },
      { source: 'NGSS MS-LS2-1 · CAST pattern: sharing a food', params: preset({ setup: 'competition' }), q: 'Alone in a tube, a day’s food keeps 242 small animals or 58 large ones in a sample. Now 121 small ones already live there. How many large ones can the rest of the food keep?', predict: { label: 'Large ones', unit: 'a sample', tol: .03 }, measure: S => { const one = o => compEnd(Object.assign({}, S.p, o)); return one({ n1: 0 }).l * (1 - 121 / one({ n2: 0 }).s); }, working: '121 of 242 small animals use half of the food. The other half keeps half of 58, which is <b>29</b> large animals. As the small kind goes on growing, even that is taken.' }
    ],
    walkthrough: [
      { title: 'More sacks, more green?', ask: 'The left half gets 30 sacks a week, the right half only 16. Will the left half turn greener?', reveal: '<b>No, it stays clear.</b> Only the right half got phosphorus, the one thing this lake was short of. The other sacks lie in the water unused.', params: preset({}) },
      { title: 'The real experiment', ask: 'In 1973 both halves got the same sugar and the same nitrogen. Only the right half also got phosphorus. Why did the scientists not give sugar and nitrogen to one half only?', reveal: '<b>So that only one thing differed: the phosphorus.</b> That makes it a fair test. Whatever happens in one half and not in the other must come from that one difference.', params: preset({ NA: 5 }) },
      { title: 'One missing thing', ask: 'Both halves of the lake now get 20 sacks of nitrogen a week, and no phosphorus. Will all that nitrogen turn the lake green?', reveal: '<b>No. Both halves stay clear.</b> Nitrogen was not the missing thing. Now drag <b>one</b> sack of phosphorus onto the right half and press Reset.', params: preset({ NA: 20, NB: 20, PB: 0 }) },
      { title: 'From above and from below', ask: 'Tube A starts with 2 animals in a sample, tube B with 200. Both get one scoop of food a day. What will happen to tube B?', reveal: '<b>It shrinks</b>, until its number fits the food. Tube A climbs to the same number. That number is the <b>carrying capacity</b>.', params: preset({ setup: 'capacity' }) },
      { title: 'Room or food?', ask: 'These two tubes hold twice as much water, but the food is the same as before. Will each tube now hold twice as many animals?', reveal: '<b>No.</b> The same food keeps about the same number alive in the whole tube, so each sample holds half as many. Food sets the limit here, not room.', params: preset({ setup: 'capacity', vol: 10 }) },
      { title: 'Break a claim', ask: 'Someone says: “Dry years always shrink a herd.” The flags stand at 1987 and 1992, five mostly dry years. Did the herd shrink?', reveal: '<b>No, it grew from 82 to 205.</b> One good counterexample breaks an “always”. Now drag the flags to 2002 and 2003. The rain was close to usual, and still the herd fell.', params: preset({ setup: 'data', y0: 1987, y1: 1992 }) },
      { title: 'Borrowed food', ask: 'The herd lands in 1944 with nobody hunting. Lichen grows back very slowly. In 1957 the herd is large and healthy. Is it safe?', reveal: '<b>No.</b> Watch the block of ground: more lichen is eaten each year than grows back. The herd is full of life while its food is running out.', params: preset({ setup: 'scarcity', from: 1944 }) },
      { title: 'Winter is coming', ask: 'It is the summer of 1963. The island carries about 6,200 reindeer, and the lichen is almost gone. Do you think half of them will live through the hard winter?', reveal: '<b>Fewer than 1 in 100 did.</b> By 1966 only about 42 were alive. The herd had long been too large; the winter only brought the end quickly.', params: preset({ setup: 'scarcity', from: 1963 }) },
      { title: 'A quiet loss', ask: 'The large kind gets a head start: 50 against 2. Will that save it?', reveal: '<b>No, it is only lost later.</b> The small kind can live on less food. It goes on splitting when the large kind no longer can.', params: preset({ setup: 'competition', n1: 2, n2: 50 }) }
    ],
    quiz: [
      { q: 'Algae have plenty of light, sugar and nitrogen but have stopped growing. You add more nitrogen. What happens?', options: ['They grow twice as fast', 'Almost nothing: something else is missing', 'They die', 'They turn into another kind'], answer: 1, why: 'Growth is held back by the one thing in shortest supply. More of anything else does not help.' },
      { q: 'A tube settles at 60 animals in a sample. You put in 200 more. After two weeks, with the same food each day, there are…', options: ['about 260', 'about 200', 'about 60 again', 'none'], answer: 2, why: 'The food that comes each day sets the number that can live there.' },
      { q: 'What does “carrying capacity” mean?', options: ['How many animals can squeeze in', 'How many the place can keep going, year after year', 'How many were there at the start', 'How strong an animal is'], answer: 1, why: 'It is set by what runs short, often food. If the food changes, the carrying capacity changes too.' },
      { q: 'From 2002 to 2003 the rain was close to usual, yet the elk herd fell from 416 to 382. What does this show?', options: ['The counts are wrong', 'Normal rain harms elk', 'A herd can fall for a reason other than drought', 'Elk cannot be counted'], answer: 2, why: 'The herd was already large, so food was short even without a drought. One graph shows what happened; finding out why needs more evidence.' },
      { q: 'On St Matthew Island, why did the herd crash instead of levelling off?', options: ['Wolves arrived', 'It had eaten the lichen faster than it grows back', 'The reindeer swam away', 'The island got smaller'], answer: 1, why: 'By the time food ran short there were thousands of mouths and almost no lichen left.' },
      { q: 'Two kinds need the same scarce food. Neither ever attacks the other. What is the likely end?', options: ['Both stay for ever', 'The larger one always wins', 'The one that can live on less food stays', 'They become one kind'], answer: 2, why: 'Competition is about taking up the food first and needing less of it, not about fighting.' }
    ],
    notes: '<b>Where this comes from.</b><ul><li><b>Lake 226</b>, Ontario, Canada. In 1973 David Schindler’s team divided it with a plastic curtain. Both halves got sugar and nitrogen; only one also got phosphorus, and only that one turned green (<i>Science</i>, 1974).</li><li><b>Paramecium in tubes:</b> G. F. Gause counted them day by day in Moscow (<i>The Struggle for Existence</i>, 1934). His tubes all began with 2 animals in a sample. The start with 200 is our own run of the model.</li><li><b>Tule elk of Tomales Point:</b> yearly counts and rain of the US National Park Service. Nobody counted in 2010. The 1998 count may hold some elk twice.</li><li><b>St Matthew Island:</b> D. R. Klein counted 29 reindeer landed in 1944, 1,350 in 1957, 6,000 in 1963 and 42 in 1966.</li></ul>' +
      '<b>What the lab assumes.</b> One sack holds 2.5 kg of its substance. Another lake may be short of nitrogen instead of phosphorus. The lab’s algae grow at a steady summer pace; the real lake may have turned green more slowly. The microscope animals are drawn larger than their water. The headland and the island are models, not maps. How fast lichen grows back, and what the hunters’ rule does, come from a simple model fitted to the four real counts; so does the course of the years in between. How the green kind shares its food is still being studied.' +
      '<div class="pyq"><em>Misconceptions to catch</em> “More of anything makes things grow.” Only more of the missing thing does. “Carrying capacity is how many fit in.” It is how many the food and other needs can keep going. “A growing herd is a safe herd.” It can be eating next year’s food.</div>'
  });
  L.models = L.models || {};
  L.models['g7d-populations'] = { LAKE, LAKE_REAL, lakeStart, lakeTo, lakeAdd, lakeLook, lakeBalance, lakeTurnedGreen, lakeAnswer, PAR, GAUSE4, parStart, parTo, parLook, parLast, parRest, parBalance, parLostDay, capAnswer, compAnswer, ELK, RAIN, elkAt, elkChange, elkDryYears, rainAt, rainInches, dataAnswer, REIN, reinStart, reinYear, reinRun, reinAt, reinFull, reinForever, reinVerdict, scarAnswer, scarRun, lichenAt, SETUPS, PREDICT, preset };
})(window.InsightLab);
