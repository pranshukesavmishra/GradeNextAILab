/* ============================================================
   GRADE 7 · UNIT C · THE CHEMISTRY OF BEING ALIVE
   7C-2  Respiration and Food Molecules
   (C3.1 naming the inputs; C3.2 naming the outputs; C3.3 where in the cell;
    C3.4 photosynthesis and respiration side by side; C3.5 plants and animals
    alike; C4.1 a food molecule broken down; C4.2 atoms rearranged; C4.3 energy
    released, not created; C4.4 against a familiar reaction; C4.5 an unfamiliar food)

   Six set-ups:
     bear   — a black bear's winter: where 12 kg of fat goes.
     muscle — two cells of a hummingbird's flight muscle; lift the mitochondria out.
     jars   — anything alive in two jars, by eye and by heat camera.
     pull   — one sugar pulled apart by hand, with the energy account on a cord.
     burn   — the same food in a flame and in a cyclist in a copper room.
     flight — a godwit across the Pacific, and one molecule of its fuel under a lens.
   One rule for every word here: pulling atoms apart costs energy; joining gives it out.
   Registration and every model load without a page; only the drawing uses window.GL3,
   A3_7C (a3-g7c.js) and KITMS.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;

  /* ============================================================
     FOOD AND OXYGEN — one rule for every food: each carbon atom leaves in CO2, each pair of hydrogen atoms in H2O, and the
     oxygen that takes is what must be breathed in. Atoms are only rearranged: every ledger below closes exactly.
     Heat given out, kJ in a gram, when the food reacts completely with oxygen (measured):
       glucose 2,803 and table sugar 5,640 kJ/mol (from the standard heats of formation -1273.3 and -2226.1); palmitic acid 9,977,
       acetic acid 874.5, alanine 1,621 kJ/mol (NIST Chemistry WebBook); fat 39.5 and egg albumin 5.71 kcal = 23.9 (Merrill & Watt,
       USDA Handbook 74, 1955: olive oil 9.47, fat of meat 9.50, egg albumin 5.71 kcal/g).
     In the body nitrogen is not finished: it leaves in urine. Atwater measured 7.9 kcal still in the urine for each gram of
     nitrogen (Handbook 74), 33 kJ: used for egg white. Urea alone (632 kJ/mol) would carry 22.6, used for the single protein piece.
     ============================================================ */
  const AW = { C: 12.011, H: 1.008, N: 14.007, O: 15.999 }, MOLV = 22.414;            // g/mol; litres of gas in a mole at 0 °C, as breathing rates are quoted
  const MCO2 = AW.C + 2 * AW.O, MO2 = 2 * AW.O, MH2O = 2 * AW.H + AW.O, MN2 = 2 * AW.N, MUREA = AW.C + 4 * AW.H + 2 * AW.N + AW.O, URINE = 33.05;     // URINE kJ per g of nitrogen
  const FOODS = {
    glucose: { name: 'sugar (glucose)', f: { C: 6, H: 12, N: 0, O: 6 }, kJmol: 2803 },
    sucrose: { name: 'table sugar', f: { C: 12, H: 22, N: 0, O: 11 }, kJmol: 5640 },
    fat: { name: 'fat', f: { C: 55, H: 104, N: 0, O: 6 }, kJg: 39.5 },                  // a typical mixed body fat or olive oil
    palmitic: { name: 'fat piece', f: { C: 16, H: 32, N: 0, O: 2 }, kJmol: 9977 },
    vinegar: { name: 'vinegar', f: { C: 2, H: 4, N: 0, O: 2 }, kJmol: 874.5 },
    alanine: { name: 'protein piece', f: { C: 3, H: 7, N: 1, O: 2 }, kJmol: 1621, urineN: 22.56 },
    egg: { name: 'dry egg white', f: { C: 4.413, H: 6.95, N: 1.128, O: 1.51 }, kJg: 23.9 }          // atoms in 100 g of its protein: about 53 % C, 7 % H, 15.8 % N, 24 % O; its little sulfur is counted as oxygen (typical, ESTIMATE)
  };
  const molar = f => f.C * AW.C + f.H * AW.H + f.N * AW.N + f.O * AW.O;
  /* what one gram of a food takes in and gives out, g; body: nitrogen leaves as urea, not as nitrogen gas */
  function perGram(key, body) {
    const F = FOODS[key], f = F.f, M = molar(f), u = body ? f.N / 2 : 0, co2 = f.C - u, h2o = f.H / 2 - 2 * u, o2 = (2 * co2 + h2o + u - f.O) / 2;
    const full = F.kJg || F.kJmol / M, urine = body ? (F.urineN || URINE) * f.N * AW.N / M : 0;
    return { M, o2: o2 * MO2 / M, co2: co2 * MCO2 / M, water: h2o * MH2O / M, n2: body ? 0 : f.N / 2 * MN2 / M, urea: u * MUREA / M, kJ: full - urine, urine, full };
  }
  const PER = {}; for (const k of Object.keys(FOODS)) PER[k] = { flame: perGram(k, false), body: perGram(k, true) };
  const joinKey = (...a) => a.join('|');
  function memo(store, key, make) { if (store.m[key] === undefined) { if (store.n > 400) { store.m = {}; store.n = 0; } store.m[key] = make(); store.n++; } return store.m[key]; }

  /* ============================================================
     1 · THE SLEEPING BEAR
     Awake and resting 0.276 mL of O2 per g per hour, in winter sleep a quarter of it, body at 30-36 °C in cycles of some days
     (Tøien et al. 2011, Science 331:906; the 0.276 as quoted from it in PMC9554731; another study found a lowest rate of 0.078).
     The rate is that of a 100 kg bear all winter, however fat it is (simplification on the sheet).
     ESTIMATES: size of the den, how fast air changes through the open hole, how stale the air may get.
     ============================================================ */
  const BEAR = { ref: 100, lean: 75, rest: 0.276, sleep: 0.25, days: 30, den: 2, vent: 2, stale: 7, thin: 12, awakeT: 37.8 };       // kg, kg, mL/g/h, share, days in a month, m³, m³/h of air through a fully open hole, % CO2 that wakes it, % O2 that wakes it
  function bearRate(p) {                                        // while it lies in the den
    const o2 = BEAR.rest * (p.body === 'awake' ? 1 : BEAR.sleep) * BEAR.ref * 1000 / 1e6 * 24;        // m³ of O2 a day
    const kgO2 = o2 * 1000 / MOLV * MO2 / 1000, fat = kgO2 / PER.fat.body.o2;
    return { o2m3: o2, co2m3: fat * PER.fat.body.co2 * 1000 / MCO2 * MOLV / 1000, o2: kgO2, fat, co2: fat * PER.fat.body.co2, water: fat * PER.fat.body.water, watts: fat * PER.fat.body.kJ * 1e6 / 86400 };       // kg a day; W
  }
  const bearTemp = (p, d) => p.body === 'awake' ? BEAR.awakeT : d < 2 ? BEAR.awakeT + (33 - BEAR.awakeT) * d / 2 : 33 + 3 * Math.sin((d - 2) * TAU / 5);     // °C; the 5 days of a cycle are an ESTIMATE
  function bearStart(p) { const r = bearRate(p); return { t: 0, days: p.months * BEAR.days, start: BEAR.lean + p.fat, scale: BEAR.lean + p.fat, fatLeft: p.fat, fat: 0, o2: 0, co2: 0, water: 0, kJ: 0, watts: r.watts, temp: bearTemp(p, 0), denCO2: 0.04, denO2: 20.9, breaths: p.body === 'awake' ? 8 : 1.5, left: null, why: null, done: false }; }
  /* one step of winter, dt in days. The bear walks out (left = the day, why = 'fat' or 'air') when the fat is gone or the den's
     air is stale; the run is then over, as it is on the last day */
  function bearStep(S, p, dt) {
    const r = bearRate(p); let go = dt;
    while (go > 1e-9 && !S.done) {
      let h = Math.min(go, 1 / 48, S.days - S.t);
      if (r.fat * h > S.fatLeft) h = S.fatLeft / r.fat;
      const m = r.fat * h; S.fat += m; S.fatLeft = Math.max(0, S.fatLeft - m); S.o2 += r.o2 * h; S.co2 += r.co2 * h; S.water += r.water * h; S.kJ += r.watts * h * 86.4;
      const q = BEAR.vent * 24 * clamp(p.hole, 0, 100) / 100 / BEAR.den, e = Math.exp(-q * h), fill = q > 0 ? (1 - e) / q : h;           // air changes a day; the den's air, solved exactly over the step
      S.denCO2 = 0.04 + (S.denCO2 - 0.04) * e + r.co2m3 / BEAR.den * 100 * fill; S.denO2 = 20.9 + (S.denO2 - 20.9) * e - r.o2m3 / BEAR.den * 100 * fill;
      S.t += h; go -= h; S.scale = S.start - S.fat;               // oxygen in, CO2 and water out: the scale drops by just the fat that was used
      if (S.fatLeft <= 1e-9) { S.left = S.t; S.why = 'fat'; S.done = true; } else if (S.denCO2 > BEAR.stale || S.denO2 < BEAR.thin) { S.left = S.t; S.why = 'air'; S.done = true; }
      if (S.t >= S.days - 1e-9) S.done = true;
    }
    S.temp = S.left != null ? BEAR.awakeT : bearTemp(p, S.t); S.watts = S.left != null ? 0 : r.watts;
    return S;
  }
  const bearRun = p => bearStep(bearStart(p), p, 1e4), bearMem = { m: {}, n: 0 };
  const bearEnd = p => memo(bearMem, joinKey(p.fat, p.hole, p.body, p.months), () => bearRun(p));
  const bearAnswer = p => bearEnd(p).fat < 0.5 ? 'nowhere' : 'gases';                  // of 'warmth' | 'gases' | 'droppings' | 'nowhere'

  /* ============================================================
     2 · INSIDE A MUSCLE — numbers for one cubic centimetre of flight muscle. Cell A is a hummingbird's, untouched; B is yours.
     Suarez et al. 1991, PNAS 88:4870: mitochondria fill about 35 % of the cell, and in flight each cm³ of them uses 7-10 mL of
     O2 a minute. Human leg muscle: 5.2 % in untrained men, 4.1 % in women (Hoppeler et al. 1973).
     Kennedy & Lehninger 1949, J. Biol. Chem. 179:957: mitochondria taken out of cells do the work by themselves.
     ESTIMATES: oxygen use in step with their share (stated on the sheet), what hovering needs, the supply by the blood, how much
     pull is lost with the ropes, wingbeats.
     ============================================================ */
  const MUS = { mitoA: 35, other: 15, cap: 9.5, hover: 3.0, idle: 0.04, supply: 4.5, ropes: 1.2, beat: 42, stray: 0.003, early: 0.02, tau: 0.8 };
  /* cap mL O2 per cm³ of mitochondria a minute at most; hover mL O2 per cm³ of muscle a minute; idle: share of that used at rest;
     supply: what full blood brings, mL O2/min; ropes: wing power (hover = 1) that 50 % of ropes can pull; stray: O2 used outside
     mitochondria, share of hover; early: wing power from the first step on sugar, which needs no oxygen */
  const need = w => MUS.hover * (MUS.idle + (1 - MUS.idle) * w);                     // mL O2/min for wing power w
  function muscleCell(mito, wing, o2, sugar) {                  // mito % of the cell, wing % of hovering power asked, o2 and sugar % from the blood
    const m = clamp(mito, 0, 50) / 100, ropes = 1 - m - MUS.other / 100, ask = clamp(wing, 0, 120) / 100, pull = MUS.ropes * ropes / 0.5;
    const byMito = MUS.cap * m, byO2 = MUS.supply * clamp(o2, 0, 100) / 100, bySugar = MUS.supply * clamp(sugar, 0, 100) / 100, pay = Math.min(byMito, byO2, bySugar);
    const want = Math.min(ask, pull), use = Math.min(pay, need(want)), aer = Math.max(0, (use / MUS.hover - MUS.idle) / (1 - MUS.idle));
    const early = bySugar > 0 ? MUS.early : 0, w = Math.min(want, aer + early);
    const short = w >= ask - 1e-9 ? 'none' : aer + early >= pull - 1e-9 ? 'ropes' : byMito <= byO2 && byMito <= bySugar ? 'mito' : byO2 <= bySugar ? 'o2' : 'sugar';
    return { o2: use + (byO2 > 0 ? Math.min(MUS.stray * MUS.hover, byO2) : 0) * (bySugar > 0 ? 1 : 0), wing: w, beat: MUS.beat * Math.cbrt(w), ropes: ropes * 100, mito: m * 100, short };       // mL O2/min; share of hovering power; beats a second; %
  }
  const muscleA = p => muscleCell(MUS.mitoA, p.wing, 100, 100), muscleB = p => muscleCell(p.mito, p.wing, p.o2, p.sugar);
  const cellStart = c => ({ o2: 0, wing: 0, beat: 0, co2: 0, ropes: c.ropes, mito: c.mito, short: c.short, o2Used: 0, co2Made: 0, waterMade: 0, sugarUsed: 0 });
  const muscleStart = p => ({ t: 0, A: cellStart(muscleA(p)), B: cellStart(muscleB(p)) });
  /* dt in seconds; each cell moves to what it can pay for in about a second. o2, co2 mL a minute; used and made: mL, water and sugar mg */
  function muscleStep(S, p, dt) {
    const k = 1 - Math.exp(-dt / MUS.tau);
    for (const n of ['A', 'B']) {
      const g = n === 'A' ? muscleA(p) : muscleB(p), c = S[n], was = c.o2; c.o2 += (g.o2 - c.o2) * k; c.wing += (g.wing - c.wing) * k; c.co2 = c.o2; c.beat = MUS.beat * Math.cbrt(Math.max(0, c.wing)); c.ropes = g.ropes; c.mito = g.mito; c.short = g.short;
      const d = (was + c.o2) / 2 * dt / 60; c.o2Used += d; c.co2Made += d; c.waterMade += d / MOLV * MH2O; c.sugarUsed += d / MOLV / 6 * molar(FOODS.glucose.f);      // sugar: as many mL of CO2 made as of O2 used
    }
    S.t += dt; return S;
  }
  function muscleRun(p, secs) { const S = muscleStart(p); for (let i = 0; i < Math.round((secs || 15) * 20); i++) muscleStep(S, p, 0.05); return S; }
  const muscleRatio = p => muscleB(p).o2 / muscleA(p).o2;
  function muscleAnswer(p) { const r = muscleRatio(p); return r > 1.1 ? 'faster' : r >= 0.9 ? 'same' : r >= 0.1 ? 'slower' : 'none'; }

  /* ============================================================
     3 · DARK JARS — gas exchange in mL an hour (0 °C volumes), air flowing through
     mouse 30 g: 1.47 mL O2/g/h where it is neither hot nor cold, more in the cold: heat loss 0.15 at 2.5 °C to 0.26 at 31 °C mL/g/h for each
       degree below body heat (Hudson & Scott 1979, Physiol. Zool. 52:205)
     peas 200 g: 0.2 mL O2/g/h at 21 °C. Pea seeds soaked 20 h used 13.5 µmol/h per g dry with coats on, 21 with coats off: at the 57 %
       water such seeds hold, 0.13-0.20 mL per g fresh (Kollöffel 1967, Acta Bot. Neerl. 16)
     flower: Philodendron selloum, 124 g, 7 W to stay 30 °C above the air, itself at 37-44 °C, 20.4 J for each mL of O2 (Seymour et al. 1983, Planta 157:336)
     ESTIMATES: the plant (0.1 m² of leaves), how rates change with warmth, CO2 per O2, the mouse's fur temperature, the foam cup.
     ============================================================ */
  const JAR = { JmL: 20.4, flow: 60, mouse: 30, peas: 200, flower: 124, leaf: 0.1, body: 37, cup: 0.05, lamp: 500, same: 2 };             // J/mL; litres of air an hour; g, g, g; m²; °C; W/°C of the foam cup; µmol/m²/s at 100 %; mL/h that counts as "the same"
  const QUOT = { plant: 1, peas: 1, boiled: 1, mouse: 0.85, flower: 0.83 };       // CO2 given out for each O2 used
  const mouseRate = T => Math.max(1.47, (0.15 + 0.11 * clamp((T - 2.5) / 28.5, 0, 1)) * (JAR.body - T));
  const flowerHeat = T => 37 + 7 * clamp((T - 5) / 30, 0, 1);    // °C it holds
  /* o2 used and co2 given out, mL/h (below zero: the other way), at the thing's own temperature Tb in a room at T under lamp % */
  function jarRate(thing, lamp, T, Tb) {
    let o2 = 0, make = 0;
    if (thing === 'mouse') o2 = mouseRate(T) * JAR.mouse;
    else if (thing === 'peas') o2 = 0.2 * JAR.peas * Math.pow(2.2, (Math.min(Tb, 35) - 21) / 10);
    else if (thing === 'flower') o2 = 7 / 30 * (flowerHeat(T) - T) / JAR.JmL * 3600;
    else if (thing === 'plant') { const I = JAR.lamp * clamp(lamp, 0, 100) / 100, k = JAR.leaf * 3600 * MOLV / 1000; o2 = 1.5 * Math.pow(2, (T - 25) / 10) * k; make = 14 * I / (I + 150) * Math.max(0, 1 - Math.pow((T - 25) / 25, 2)) * k; }        // leaves, stem and roots use; the leaves in light make
    const co2 = o2 * QUOT[thing] - make, net = o2 - make, mol = co2 / MOLV / 1000;
    return { o2: net, co2, uses: o2, makes: make, watts: o2 * JAR.JmL / 3600, water: mol * MH2O, food: mol / 6 * molar(FOODS.glucose.f) };       // food g/h, counted as sugar
  }
  const lampOn = (p, k) => k === 2 ? 0 : p.lamp, inJar = (p, k) => k === 2 ? p.jar2 : p.jar1;
  /* arrows of a jar: 1 out of the living thing, -1 into it, 0 none */
  const arrowsOf = r => { const s = Math.abs(r.co2) < JAR.same && Math.abs(r.o2) < JAR.same ? 0 : r.co2 > 0 ? 1 : -1; return { co2: s, water: s, o2: -s, sugar: -s }; };
  function jarOf(thing, T) { const own = thing === 'flower' ? flowerHeat(T) : thing === 'mouse' ? JAR.body : T; return { thing, Tb: own, skin: 0, o2: 0, co2: 0, o2mL: 0, co2mL: 0, water: 0, food: 0, kJ: 0, watts: 0, uses: 0, makes: 0, co2out: 0.04, o2out: 20.9, arrows: { co2: 0, water: 0, o2: 0, sugar: 0 } }; }
  const skinOf = (j, T) => j.thing === 'mouse' ? T + (JAR.body - T) * 0.55 : j.Tb;                   // what the heat camera sees
  function jarsStart(p) { const S = { t: 0, 1: jarOf(p.jar1, p.T), 2: jarOf(p.jar2, p.T) }; for (const k of [1, 2]) S[k].skin = skinOf(S[k], p.T); return S; }
  function jarsStep(S, p, dtHours) {                            // o2: used (+) or given out (-); co2: given out (+) or taken in (-), mL/h and mL so far; co2out, o2out: % in the air leaving the jar
    for (const k of [1, 2]) {
      const j = S[k]; if (j.thing !== inJar(p, k)) Object.assign(j, jarOf(inJar(p, k), p.T));
      const r = jarRate(j.thing, lampOn(p, k), p.T, j.Tb);
      if (j.thing === 'peas') { const G = JAR.cup * 3600, C = JAR.peas * 3.6; j.Tb += (p.T + r.watts / JAR.cup - j.Tb) * (1 - Math.exp(-G / C * dtHours)); }
      else if (j.thing !== 'mouse') j.Tb = j.thing === 'flower' ? flowerHeat(p.T) : p.T;
      j.o2 = r.o2; j.co2 = r.co2; j.watts = r.watts; j.o2mL += r.o2 * dtHours; j.co2mL += r.co2 * dtHours; j.water += r.water * dtHours; j.food += r.food * dtHours; j.kJ += r.watts * 3.6 * dtHours; j.uses = r.uses; j.makes = r.makes;
      j.co2out = 0.04 + r.co2 / JAR.flow / 10; j.o2out = 20.9 - r.o2 / JAR.flow / 10; j.arrows = arrowsOf(r); j.skin = skinOf(j, p.T);
    }
    S.t += dtHours; return S;
  }
  function jarsRun(p, hours) { const S = jarsStart(p); for (let i = 0; i < 60; i++) jarsStep(S, p, (hours || 1) / 60); return S; }
  const jarStartRate = (p, k) => jarRate(inJar(p, k), lampOn(p, k), p.T, p.T);
  function jarsAnswer(p, k) { const c = jarStartRate(p, k || 1).co2; return Math.abs(c) < JAR.same ? 'same' : c > 0 ? 'more' : 'less'; }      // CO2 in the air leaving jar 1 (or k) against the air going in

  /* ============================================================
     4 · PULL IT APART (and the lens of 6) — average bond values, 1 unit = 100 kJ per mole: the usual school table
     Parting two atoms COSTS this much. The same two atoms joining GIVE the same amount out.
     ============================================================ */
  const COST = { 'C-C': 3.47, 'C-H': 4.13, 'C-O': 3.58, 'O-H': 4.63, 'O=O': 4.98, 'C=O': 7.45, 'O=C=O': 8.05, 'C-N': 3.05, 'N-H': 3.91 };       // 'O=C=O': each of the two links in CO2, stronger than another C=O
  /* molecules as atoms and links. Glucose is the ring: atoms 0-5 carbon (5 is the one outside the ring), 6 the ring's oxygen */
  function moleculeOf(key) {
    const el = [], links = [], at = e => el.push(e) - 1, tie = (a, b, kind) => links.push({ a, b, kind });
    const hs = (a, n) => { for (let i = 0; i < n; i++) tie(a, at('H'), el[a] === 'N' ? 'N-H' : el[a] === 'O' ? 'O-H' : 'C-H'); }, acid = c => { const o = at('O'), h = at('O'); tie(c, o, 'C=O'); tie(c, h, 'C-O'); hs(h, 1); };
    if (key === 'glucose') {
      for (let i = 0; i < 6; i++) at('C'); const ring = at('O'); for (let i = 0; i < 5; i++) tie(i, i + 1, 'C-C'); tie(0, ring, 'C-O'); tie(4, ring, 'C-O');
      for (const c of [0, 1, 2, 3, 5]) { const o = at('O'); tie(c, o, 'C-O'); hs(o, 1); } for (let c = 0; c < 5; c++) hs(c, 1); hs(5, 2);
    } else if (key === 'palmitic' || key === 'vinegar') {
      const n = key === 'palmitic' ? 16 : 2; for (let i = 0; i < n; i++) at('C'); for (let i = 0; i < n - 1; i++) tie(i, i + 1, 'C-C'); hs(0, 3); for (let i = 1; i < n - 1; i++) hs(i, 2); acid(n - 1);
    } else if (key === 'alanine') { at('C'); at('C'); at('C'); tie(0, 1, 'C-C'); tie(1, 2, 'C-C'); hs(0, 3); hs(1, 1); const n = at('N'); tie(1, n, 'C-N'); hs(n, 2); acid(2); }
    return { el, links };
  }
  const countOf = el => { const c = { C: 0, H: 0, N: 0, O: 0 }; for (const e of el) c[e]++; return c; };
  const o2Need = key => { const f = FOODS[key].f; return (2 * f.C + Math.floor(f.H / 2) - f.O) / 2; };             // O2 molecules for one molecule of food
  const pullFood = p => p.fuel && p.fuel !== 'sugar' ? ({ fat: 'palmitic', protein: 'alanine' }[p.fuel] || p.fuel) : 'glucose';
  /* The bench. p.o2 molecules are loaded; only as many as can find work are pulled apart, spare ones stay whole. links: every link to part
     (id, atoms a and b, cost, whose), joins: every link that forms, in order: water first, then CO2. weight: the energy you have, from the
     start mark (units); store: the energy stored in how the atoms are arranged, counted from the start. weight + store is always 0 */
  function pullStart(p) {
    const key = pullFood(p), m = moleculeOf(key), el = m.el.slice(), n = Math.max(0, Math.round(p.o2)), used = Math.min(n, Math.ceil(o2Need(key) - 1e-9)), links = m.links.map(l => ({ a: l.a, b: l.b, kind: l.kind, cost: COST[l.kind], of: 'food', whole: true }));
    for (let i = 0; i < used; i++) { const a = el.push('O') - 1, b = el.push('O') - 1; links.push({ a, b, kind: 'O=O', cost: COST['O=O'], of: 'o2', whole: true }); }
    const Cs = [], Hs = [], Os = [], Ns = []; el.forEach((e, i) => (e === 'C' ? Cs : e === 'H' ? Hs : e === 'N' ? Ns : Os).push(i));
    const joins = [], water = Math.min(Math.floor(Hs.length / 2), Os.length), co2 = Math.min(Cs.length, Math.floor((Os.length - water) / 2)); let o = 0;
    for (let i = 0; i < water; i++) { const x = Os[o++]; joins.push({ a: x, b: Hs[2 * i], kind: 'O-H', gives: COST['O-H'], into: 'water', n: i }); joins.push({ a: x, b: Hs[2 * i + 1], kind: 'O-H', gives: COST['O-H'], into: 'water', n: i }); }
    for (let i = 0; i < co2; i++) for (let k = 0; k < 2; k++) joins.push({ a: Cs[i], b: Os[o++], kind: 'O=C=O', gives: COST['O=C=O'], into: 'co2', n: i });
    links.forEach((l, i) => { l.id = i; });
    return { key, el, links, joins, loaded: n, spare: n - used, parted: 0, joined: 0, spent: 0, gained: 0, weight: 0, store: 0, made: { water: 0, co2: 0 }, will: { water, co2 }, left: { C: Cs.length - co2, H: Hs.length - 2 * water, N: Ns.length, O: Os.length - water - 2 * co2 }, last: null };
  }
  const pullBook = S => { S.weight = S.gained - S.spent; S.store = -S.weight; return S; };
  function pullBreak(S, id) { const l = S.links[id]; if (!l || !l.whole || S.joined) return 0; l.whole = false; S.parted++; S.spent += l.cost; S.last = l; pullBook(S); return l.cost; }        // units spent
  function pullAtom(S, atom) { let c = 0; S.links.forEach(l => { if (l.whole && (l.a === atom || l.b === atom)) c += pullBreak(S, l.id); }); return c; }         // pull one atom right off: every link it has
  function pullRest(S) { S.links.forEach(l => { pullBreak(S, l.id); }); return S; }
  function pullJoin(S) {                                        // the next link forms: units given out; 0 when nothing is left that fits, or something is still whole
    if (S.parted < S.links.length || S.joined >= S.joins.length) return 0;
    const j = S.joins[S.joined++]; S.gained += j.gives; S.last = j; if (S.joined === S.joins.length || S.joins[S.joined].n !== j.n || S.joins[S.joined].into !== j.into) S.made[j.into]++;
    pullBook(S); return j.gives;
  }
  /* the whole story, n links at a time: part everything, then (p.join) let the atoms join */
  function pullStep(S, p, n) { for (let i = 0; i < n; i++) { if (S.parted < S.links.length) { for (const l of S.links) if (l.whole) { pullBreak(S, l.id); break; } } else if (p.join) { if (!pullJoin(S)) break; } else break; } return S; }
  const pullRun = p => pullStep(pullStart(p), p, 1e4);
  function pullCount(S) {                                       // atoms before, and after: in whole molecules made, spare O2, and loose
    const before = countOf(S.el); before.O += 2 * S.spare; const w = S.made.water, c = S.made.co2, after = { C: c, H: 2 * w, N: 0, O: w + 2 * c + 2 * S.spare }, part = countOf(S.el);
    const loose = { C: part.C - c, H: part.H - 2 * w, N: part.N, O: part.O - w - 2 * c }; for (const k of ['C', 'H', 'N', 'O']) after[k] += loose[k];
    return { before, after, loose, inProducts: 3 * (w + c) };
  }
  const pullMem = { m: {}, n: 0 };
  const pullNet = p => memo(pullMem, joinKey(pullFood(p), Math.round(p.o2), !!p.join), () => pullRun(p).weight);
  function pullAnswer(p) { const w = pullNet(p); return w > 2 ? 'higher' : w < -2 ? 'lower' : 'level'; }

  /* ============================================================
     5 · FLAME OR BODY — the same scoop on both sides
     Atwater, Rosa & Benedict's copper room: over all their experiments with men, energy out was "above 99.9 %" of energy in; single
     experiments were up to 6 % off (Atwater & Milner, Encyclopædia Britannica 1911, "Dietetics").
     ESTIMATES: the flame's speed and temperature (typical, not computed), 40 L of cooling water a side, rest 100 W,
     24 % of the extra food energy of pedalling reaching the lamp.
     ============================================================ */
  const HEATER = { burn: 0.8, hot: 1100, room: 20, water: 40, rest: 100, eff: 0.24, skin: 37, flameShow: 5, bodyShow: 20 };       // g/s; °C; °C; kg; W; share; °C; seconds of show for the whole flame, the whole body side
  const BURNS = { sugar: 'sucrose', oil: 'fat', egg: 'egg' };
  const foodWatts = p => HEATER.rest + clamp(p.bike, 0, 100) / HEATER.eff;           // W of food energy the cyclist uses
  function burnPlan(p) {                                        // the finished amounts of both sides, kJ and g, and how long each really takes, s
    const k = BURNS[p.food] || 'sucrose', a = PER[k].flame, b = PER[k].body, g = clamp(p.grams, 0, 100), kJ = g * b.kJ, lamp = kJ * clamp(p.bike, 0, 100) / foodWatts(p);
    return { flame: { kJ: g * a.kJ, heat: g * a.kJ, lamp: 0, co2: g * a.co2, water: g * a.water, o2: g * a.o2, n2: g * a.n2, urea: 0, urine: 0, secs: g / HEATER.burn }, body: { kJ, heat: kJ - lamp, lamp, co2: g * b.co2, water: g * b.water, o2: g * b.o2, n2: 0, urea: g * b.urea, urine: g * b.urine, secs: kJ * 1000 / foodWatts(p) } };
  }
  const sideStart = (s, T) => ({ t: 0, share: 0, food: s, kJ: 0, heat: 0, lamp: 0, co2: 0, water: 0, o2: 0, n2: 0, urea: 0, urine: 0, tank: HEATER.room, T, watts: 0, done: false });
  function burnStart(p) { const q = burnPlan(p); return { t: 0, flame: sideStart(p.grams, HEATER.room), body: sideStart(p.grams, HEATER.skin), speed: { flame: Math.max(1, q.flame.secs / HEATER.flameShow), body: Math.max(1, q.body.secs / HEATER.bodyShow) } }; }
  /* dt: seconds of the show. Each side has its own clock (t, real seconds) and is speeded up by its own speed */
  function burnStep(S, p, dt) {
    const q = burnPlan(p);
    for (const n of ['flame', 'body']) {
      const s = S[n], e = q[n]; if (!s.done) s.t = Math.min(e.secs, s.t + dt * S.speed[n]);
      s.share = e.secs > 0 ? s.t / e.secs : 1; s.done = s.share >= 1 - 1e-12; for (const k of ['kJ', 'heat', 'lamp', 'co2', 'water', 'o2', 'n2', 'urea', 'urine']) s[k] = e[k] * s.share;
      s.food = p.grams * (1 - s.share); s.tank = HEATER.room + s.heat / (4.184 * HEATER.water); s.watts = s.done ? 0 : e.kJ * 1000 / e.secs;
    }
    const f = S.flame, aim = f.done ? HEATER.room : HEATER.hot; f.T += (aim - f.T) * (1 - Math.exp(-dt / (f.done ? 1.5 : 0.3))); S.t += dt; return S;
  }
  function burnRun(p) { const S = burnStart(p); for (let i = 0; i < 520; i++) burnStep(S, p, 0.05); return S; }
  function burnAnswer(p) { const q = burnPlan(p), r = q.body.kJ > 0 ? q.flame.kJ / q.body.kJ : 1; return r > 1.05 ? 'flame' : r < 0.95 ? 'body' : 'same'; }

  /* ============================================================
     6 · THE LONG FLIGHT — bar-tailed godwit 234684, 13 October 2022: 13,560 km, Alaska to Tasmania, 11 days and 1 hour
     (Guinness World Records). Godwits leaving Alaska were about 55 % fat (Piersma & Gill 1998, Auk 115:196).
     ESTIMATE: energy for a kilometre, the same all the way, set so that 250 g of fat just covers the trip.
     ============================================================ */
  const FLY = { km: 13560, hours: 265, setBy: 250 }; FLY.speed = FLY.km / FLY.hours; FLY.kJkm = FLY.setBy * PER.palmitic.body.kJ / FLY.km;             // km/h 51; kJ/km 0.72
  const FUELS = { sugar: 'glucose', fat: 'palmitic', vinegar: 'vinegar', protein: 'alanine' };
  /* the lens: one molecule of the fuel with p.o2 O2 loaded. fits: no atom is left over and no O2 spare */
  function lensOf(p) {
    const key = FUELS[p.fuel] || 'palmitic', f = FOODS[key].f, S = pullStart({ fuel: key, o2: p.o2 }), l = S.left, whole = !(l.C || l.H || l.N || l.O);
    return { key, formula: f, need: f.N ? null : o2Need(key), co2: S.will.co2, water: S.will.water, left: l, spare: S.spare, whole, fits: whole && S.spare === 0, more: l.C > 0 };          // more: carbon is waiting for oxygen
  }
  const flightRange = p => Math.max(0, p.grams) * PER[FUELS[p.fuel] || 'palmitic'].body.kJ / FLY.kJkm;                // km on the whole pouch
  function flightStart(p) { return { t: 0, km: 0, fuel: p.grams, used: 0, o2: 0, co2: 0, water: 0, urea: 0, kJ: 0, down: false, home: false }; }
  function flightStep(S, p, dtHours) {                          // until it is home (Tasmania) or the pouch is empty (down)
    if (S.home || S.down) return S;
    const b = PER[FUELS[p.fuel] || 'palmitic'].body, perKm = FLY.kJkm / b.kJ, km = Math.min(dtHours * FLY.speed, FLY.km - S.km, S.fuel / perKm);
    S.km += km; S.t += km / FLY.speed; S.used += km * perKm; S.fuel = Math.max(0, p.grams - S.used); S.o2 = S.used * b.o2; S.co2 = S.used * b.co2; S.water = S.used * b.water; S.urea = S.used * b.urea; S.kJ = S.used * b.kJ;
    if (S.km >= FLY.km - 1e-6) S.home = true; else if (S.fuel <= 1e-9) S.down = true;
    return S;
  }
  const flightRun = p => flightStep(flightStart(p), p, 1e5);
  /* the question. Protein: 'yes' | 'no' (its nitrogen is left over). Others: how many CO2 from one molecule; choices as numbers */
  function flightAsk(p) {
    const f = FOODS[FUELS[p.fuel] || 'palmitic'].f; if (f.N) return { kind: 'complete', choices: ['yes', 'no'], answer: 'no' };
    const c = []; for (const n of [6, f.C, f.H]) c.push(c.indexOf(n) < 0 ? n : f.C / 2); return { kind: 'count', choices: c, answer: f.C };
  }
  const flightAnswer = p => String(flightAsk(p).answer);

  const DEFAULTS = {
    bear: { fat: 25, hole: 100, body: 'sleep', months: 5 }, muscle: { mito: 0, wing: 100, o2: 100, sugar: 100 }, jars: { jar1: 'plant', jar2: 'mouse', lamp: 0, T: 21, view: 'eyes' },
    pull: { o2: 6, join: false }, burn: { grams: 100, bike: 0, food: 'sugar' }, flight: { fuel: 'fat', grams: 250, o2: 0 }
  };
  const RANGES = {
    bear: { fat: [0, 40], hole: [0, 100], body: ['sleep', 'awake'], months: [3, 7] }, muscle: { mito: [0, 50], wing: [0, 120], o2: [0, 100], sugar: [0, 100] }, jars: { jar1: ['plant', 'peas', 'boiled', 'mouse', 'flower'], jar2: ['plant', 'peas', 'boiled', 'mouse', 'flower'], lamp: [0, 100], T: [5, 35], view: ['eyes', 'heat'] },
    pull: { o2: [0, 8], join: [false, true] }, burn: { grams: [20, 100], bike: [0, 100], food: ['sugar', 'oil', 'egg'] }, flight: { fuel: ['sugar', 'fat', 'vinegar', 'protein'], grams: [0, 300], o2: [0, 30] }
  };

  const MODEL = { DEFAULTS, RANGES, FOODS, PER, perGram, molar,
    bearStart, bearStep, bearRun, bearEnd, bearAnswer, bearRate, bearTemp, BEAR, muscleStart, muscleStep, muscleRun, muscleCell, muscleRatio, muscleAnswer, MUS,
    jarsStart, jarsStep, jarsRun, jarsAnswer, jarRate, arrowsOf, JAR, COST, moleculeOf, countOf, o2Need, pullStart, pullStep, pullRun, pullBreak, pullAtom, pullRest, pullJoin, pullCount, pullNet, pullAnswer,
    burnStart, burnStep, burnRun, burnPlan, burnAnswer, HEATER, lensOf, flightRange, flightStart, flightStep, flightRun, flightAsk, flightAnswer, FLY };

  /* the molecules, atom by atom, in ångström: glucose in its real chair form */
  const glucose = () => {                                        // β-D-glucose, chair: every OH and the CH2OH stand outward
    const A = [], B = [], ring = ['C', 'C', 'C', 'C', 'C', 'O'], R = 1.45, up = i => i % 2 ? 1 : -1;
    ring.forEach((e, i) => { const a = -i * TAU / 6; A.push([e, Math.cos(a) * R, Math.sin(a) * R, up(i) * 0.25]); });
    for (let i = 0; i < 6; i++) B.push([i, (i + 1) % 6, 1]);
    const eq = (i, d) => { const a = -i * TAU / 6; return [A[i][1] + Math.cos(a) * d * 0.943, A[i][2] + Math.sin(a) * d * 0.943, A[i][3] - up(i) * d * 0.333]; };
    for (let i = 0; i < 5; i++) {
      A.push(['H', A[i][1], A[i][2], A[i][3] + up(i) * 1.09]); B.push([i, A.length - 1, 1]);
      const c = -i * TAU / 6;
      if (i < 4) { const o = eq(i, 1.42); A.push(['O', o[0], o[1], o[2]]); const k = A.length - 1; B.push([i, k, 1]); A.push(['H', o[0] + Math.cos(c + 1.1) * 0.9, o[1] + Math.sin(c + 1.1) * 0.9, o[2] + up(i) * 0.33]); B.push([k, k + 1, 1]); }
      else { const q = eq(4, 1.52), k = A.length; A.push(['C', q[0], q[1], q[2]]); B.push([4, k, 1]);
        const u = [Math.cos(c), Math.sin(c)], v = [-u[1], u[0]];
        A.push(['H', q[0] + v[0] * -0.89 + u[0] * 0.36, q[1] + v[1] * -0.89 + u[1] * 0.36, q[2] - 0.5]); B.push([k, k + 1, 1]);
        A.push(['H', q[0] + u[0] * 0.36, q[1] + u[1] * 0.36, q[2] + 1.03]); B.push([k, k + 2, 1]);
        const o = [q[0] + v[0] * 1.16 + u[0] * 0.47, q[1] + v[1] * 1.16 + u[1] * 0.47, q[2] - 0.67]; A.push(['O', o[0], o[1], o[2]]); B.push([k, k + 3, 1]);
        A.push(['H', o[0] + u[0] * 0.9, o[1] + u[1] * 0.9, o[2] + 0.3]); B.push([k + 3, k + 4, 1]); }
    }
    return { atoms: A, bonds: B };
  };
  const MOLS = {
    CO2: { atoms: [['C', 0, 0, 0], ['O', -1.16, 0, 0], ['O', 1.16, 0, 0]], bonds: [[0, 1, 2], [0, 2, 2]] },
    H2O: { atoms: [['O', 0, 0, 0], ['H', 0.757, 0, 0.586], ['H', -0.757, 0, 0.586]], bonds: [[0, 1, 1], [0, 2, 1]] },
    O2: { atoms: [['O', -0.604, 0, 0], ['O', 0.604, 0, 0]], bonds: [[0, 1, 2]] },
    glucose: glucose()
  };

  /* ============================================================
     RUNNING THE LAB
     ============================================================ */
  const kit = () => window.KITMS, A3 = () => window.A3_7C;
  const lerp = (a, b, t) => a + (b - a) * t, ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const CO2 = '#FF9E45', O2 = '#58B9FF', WAT = '#3F8FD8', SUG = '#F6E9C8';
  const f0 = v => (+v).toLocaleString('en', { maximumFractionDigits: 0 }), fx = (v, d) => (+v).toLocaleString('en', { maximumFractionDigits: d, minimumFractionDigits: d });
  const canvasOf = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const VIEW = { bear: [-1.55, 0.14], muscle: [-1.57, 0.13], jars: [-1.54, 0.16], pull: [-1.55, 0.12], burn: [-1.54, 0.16], flight: [-1.56, 0.07] };
  /* the lab's own controls, handed to each model by the names it knows */
  const bp = p => ({ fat: p.fat, hole: p.hole, body: p.body, months: p.months }), mp = p => ({ mito: p.mito, wing: p.wing, o2: p.mo2, sugar: p.msugar }), jp = p => ({ jar1: p.jar1, jar2: p.jar2, lamp: p.lamp, T: p.T, view: p.view }), pp = p => ({ o2: p.po2, join: p.join }), np = p => ({ grams: p.grams, bike: p.bike, food: p.food }), fp = p => ({ fuel: p.fuel, grams: p.fgrams, o2: p.lo2 });
  const BIG = { bear: [1.2, 12], muscle: [0.9, 9], jars: [0.4, 4], pull: [0.35, 4], burn: [1.2, 12], flight: [1.4, 14] }, WINTER = 20, HOURS = 16;       // seconds of watching: the whole winter; an hour in the jars
  function setup(S) {
    const p = S.p, first = !S.cam || S.camFor !== p.setup;
    if (first) { const H = VIEW[p.setup]; S.cam = Camera({ theta: H[0], phi: H[1], dist: 1, target: [0, 0, 0.1], fov: 0.72 }); S.camFor = p.setup; S.cam.minDist = BIG[p.setup][0]; S.cam.maxDist = BIG[p.setup][1]; }
    S.fz = null; S.do = false; S.ta = 0; S.hist = []; S.hT = 0; S.over = false; S.told = false; S.held = -1; S.idle = 0; S.manual = 0; S.beat = 0; S.rest = 0; S.wait = 0; S.pull = false;
    if (p.setup === 'bear') S.b = bearStart(bp(p));
    if (p.setup === 'muscle') { S.m = muscleStart(mp(p)); S.beat = [0, 0]; }
    if (p.setup === 'jars') S.j = jarsStart(jp(p));
    if (p.setup === 'pull') { S.pl = pullStart(pp(p)); S.lay = pullLay(S.pl); S.X = S.lay.home.map(v => v.slice()); S.show = 0; S.flash = null; }
    if (p.setup === 'burn') { S.bn = burnStart(np(p)); S.crank = 0; }
    if (p.setup === 'flight') { S.fl = flightStart(fp(p)); S.o = p.lo2; S.X = []; S.lens = null; S.wingPh = 0; S.sink = 0; }
  }
  const put = (S, row, every) => { if (!S.hist.length || S.ta - S.hT >= every) { S.hT = S.ta; S.hist.push(row); } };
  /* the student's own runs, for the second graphs: a whole curve is drawn only after three of them, or when it is asked for */
  function note(S, key, x, y) { const R = S.runs = S.runs || {}, a = R[key] = R[key] || [], i = a.findIndex(q => Math.abs(q[0] - x) < 1e-9); if (i >= 0) a[i][1] = y; else a.push([x, y]); if (a.length > 40) a.shift(); }
  const ownRuns = (S, key) => (S.runs && S.runs[key]) || [], now = (f, S) => typeof f === 'function' ? f(S) : f, snap = (P, S) => ({ ask: now(P.ask, S), options: now(P.options, S), about: P.about ? now(P.about, S) : '', answer: now(P.answer, S) });
  function step(S, dt) { tick(S, dt); if (S.over && !S.fz) { const P = PREDICT[S.p.setup]; if (P && P.raw.done(S)) S.fz = Object.assign({ k: S.p.setup }, snap(P.raw, S), { why: P.raw.why(S) }); } }
  function tick(S, dt) {
    const p = S.p; S.ta += dt; const t = S.ta;
    if (p.setup === 'bear') { if (t > 0.6 && !S.b.done) { bearStep(S.b, bp(p), dt * S.b.days / WINTER); put(S, [S.b.t / 30, S.b.fat, S.b.o2, S.b.co2, S.b.water, S.b.scale], 0.2); } if (S.b.done) { S.rest += dt; if (S.rest > 0.8) S.over = true; } }
    else if (p.setup === 'muscle') { if (t > 1) { muscleStep(S.m, mp(p), dt); [S.m.A, S.m.B].forEach((c, i) => { S.beat[i] += dt * 11 * Math.cbrt(Math.max(0, c.wing)); }); put(S, [t, S.m.A.o2, S.m.B.o2], 0.2); if (S.hist.length > 500) S.hist.splice(0, 60); } if (t > 12) { S.over = true; note(S, 'm' + [p.wing, p.mo2, p.msugar], p.mito, muscleB(mp(p)).o2); } }
    else if (p.setup === 'jars') { if (t > 0.5 && S.j.t < 1) { jarsStep(S.j, jp(p), Math.min(1 - S.j.t, dt / HOURS)); put(S, [S.j.t * 60, S.j[1].co2mL, S.j[2].co2mL], 0.2); } if (S.j.t >= 1 - 1e-6) S.over = true; }
    else if (p.setup === 'pull') { pullTick(S, dt); put(S, [t, S.pl.weight], 0.15); if (S.hist.length > 600) S.hist.splice(0, 60); }
    else if (p.setup === 'burn') { if (t > 1) { burnStep(S.bn, np(p), dt); if (!S.bn.body.done) S.crank += dt * (2 + 0.07 * p.bike) * (p.bike > 0 ? 1 : 0); put(S, [t, S.bn.flame.kJ, S.bn.body.kJ], 0.2); } if (S.bn.flame.done && S.bn.body.done) { S.rest += dt; if (S.rest > 0.6) S.over = true; } }
    else flightTick(S, dt);
  }

  /* ---------- 1 · the sleeping bear: a den cut open under the snow ---------- */
  const DEN = { x: -0.55, w: 1.55, h: 0.95 }, HOLE = [0.55, 0.05];
  function drawBear(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, B = S.b;
    const sc = G.scene(S, 'bear', K => {
      const T = K.T, sky = K.sky({ elevation: 16, clouds: 0.35, r: 50, azimuth: 205, haze: 0.6 });
      // the hillside: earth cut straight down in front, snow on top, the den hollowed out of it
      const top = x => 1.52 + 0.16 * Math.sin(x * 0.8 + 0.6) + 0.05 * Math.sin(x * 2.1), W = 3.6, face = new T.Shape(); face.moveTo(-W, -0.25); face.lineTo(W, -0.25); face.lineTo(W, top(W)); for (let i = 40; i >= 0; i--) face.lineTo(-W + 2 * W * i / 40, top(-W + 2 * W * i / 40)); face.lineTo(-W, -0.25);
      const den = new T.Path(), cx = DEN.x, wob = a => 1 + 0.035 * Math.sin(5 * a) + 0.02 * Math.sin(11 * a); for (let i = 0; i <= 60; i++) { const a = Math.PI * i / 60, r = wob(a), q = [cx + Math.cos(a) * DEN.w / 2 * 1.12 * r, 0.03 + Math.pow(Math.sin(a), 0.75) * DEN.h * r]; i ? den.lineTo(q[0], q[1]) : den.moveTo(q[0], q[1]); } den.lineTo(cx + DEN.w / 2 * 1.12, 0.03); face.holes.push(den);
      const soil = canvasOf(1024, 512, (x, w, h) => { const im = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const d = j / h, n = A.fbm(i * 0.016, j * 0.03, 5, 111), m = A.fbm(i * 0.09, j * 0.09, 3, 112), t = clamp(d * 1.5 + (n - 0.5) * 0.5, 0, 1), k = (0.72 + 0.5 * m) * (n > 0.62 ? 1.22 : 1), q = (j * w + i) * 4; im.data[q] = lerp(74, 132, t) * k; im.data[q + 1] = lerp(52, 98, t) * k; im.data[q + 2] = lerp(38, 68, t) * k; im.data[q + 3] = 255; } x.putImageData(im, 0, 0); for (let i = 0; i < 90; i++) { const v = 90 + 70 * A.hash(i, 1, 113); x.fillStyle = `rgb(${v},${v * 0.95 | 0},${v * 0.88 | 0})`; x.beginPath(); x.ellipse(A.hash(i, 2, 113) * w, h * (0.3 + 0.7 * A.hash(i, 3, 113)), 4 + 14 * A.hash(i, 4, 113), 3 + 8 * A.hash(i, 5, 113), A.hash(i, 6, 113) * 3, 0, TAU); x.fill(); } }), st = new T.CanvasTexture(soil); st.colorSpace = T.SRGBColorSpace; st.wrapS = st.wrapT = T.RepeatWrapping; st.repeat.set(0.28, 0.5); st.offset.set(0.5, 0.15); K.sc.trash.push(st);
      K.mesh(new T.ExtrudeGeometry(face, { depth: 0.02, bevelEnabled: false, curveSegments: 40 }).rotateX(Math.PI / 2), 'matt', { at: [0, -0.62, 0], m: { map: st, color: '#FFFFFF', roughness: 1 } });
      // the hollow behind the hole: a rough half-dome, roots in its roof, a bed of grass and leaves
      const dome = new T.SphereGeometry(1, 64, 40, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2), dp = dome.attributes.position; for (let i = 0; i < dp.count; i++) { const x = dp.getX(i), y = dp.getY(i), z = dp.getZ(i), n = 1 + 0.10 * (A.fbm(x * 4 + 9, y * 4 + z * 3, 3, 114) - 0.5); dp.setXYZ(i, x * DEN.w / 2 * 1.16 * n, y * 1.05 * n, Math.pow(Math.max(0, z), 0.75) * DEN.h * 1.06 * n); } dome.computeVertexNormals(); K.mesh(dome, 'soil', { at: [cx, -0.60, 0.02], m: { side: T.BackSide, color: '#C9AE94' }, cast: false });
      for (let i = 0; i < 13; i++) { const a = 0.35 + 2.45 * (i + 0.5) / 13, x0 = cx + Math.cos(a) * DEN.w / 2 * 0.98, z0 = 0.03 + Math.pow(Math.sin(a), 0.75) * DEN.h * 0.98, y0 = -0.45 + 0.6 * A.hash(i, 1, 115), l = 0.10 + 0.20 * A.hash(i, 2, 115); K.tube([[x0, y0, z0 + 0.03], [x0 + 0.02, y0, z0 - l * 0.5], [x0 - 0.03 * Math.sin(i * 3), y0 + 0.02, z0 - l]], 0.006 + 0.004 * A.hash(i, 3, 115), 'matt', { m: { color: '#7A5C40', roughness: 1 }, steps: 10, seg: 6 }); }
      const straw = K.swarm(900, new T.BoxGeometry(0.16, 0.006, 0.003), 'matt', { m: { color: '#FFFFFF', roughness: 0.95 } }), q0 = new T.Quaternion(), eu = new T.Euler(); for (let i = 0; i < 900; i++) { const h = k => A.hash(i, k, 116), a = h(1) * TAU, d = Math.sqrt(h(2)); eu.set((h(3) - 0.5) * 0.7, (h(4) - 0.5) * 0.7, h(5) * 6); q0.setFromEuler(eu); straw.at(i, cx + Math.cos(a) * d * 0.74, Math.min(0.45, -0.02 + Math.sin(a) * d * 0.60), 0.045 + 0.05 * h(6), 0.6 + 0.7 * h(7), q0); straw.tint(i, ['#C9AE6E', '#A98A50', '#8E6B3C', '#D8C48C'][i % 4]); } straw.done();
      // snow over the hill: it deepens through the winter
      const snow = K.mesh(new T.PlaneGeometry(2 * W, 6, 120, 60), 'matt', { at: [0, 2.36, 0], m: { color: '#F2F7FC', roughness: 0.75, sheen: 0.6, sheenColor: new T.Color('#BFD8FF') } }), sp = snow.geometry.attributes.position, sk = K.mesh(new T.BufferGeometry(), 'matt', { m: { color: '#E4EEF8', roughness: 0.8, side: T.DoubleSide } }); let ls = -1; const hgt = (x, y, s) => top(x) + 0.10 * Math.max(0, y + 0.6) + 0.5 * Math.max(0, y - 1.2) * A.fbm(x * 0.9 + 4, y * 0.7, 3, 117) + s * (0.75 + 0.5 * A.fbm(x * 1.6, y * 1.6, 3, 118));
      const lay = s => { if (Math.abs(s - ls) < 0.004) return; ls = s; for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), y = sp.getY(i) + 2.36, d = Math.hypot(x - HOLE[0], y - HOLE[1] + 0.25); sp.setZ(i, hgt(x, y, s) - 0.0 * d); } sp.needsUpdate = true; snow.geometry.computeVertexNormals(); const v = []; for (let i = 0; i < 80; i++) { const a = -W + 2 * W * i / 80, b = -W + 2 * W * (i + 1) / 80, ya = -0.64; v.push(a, ya, top(a) - 0.01, b, ya, top(b) - 0.01, b, ya, hgt(b, ya, s), a, ya, top(a) - 0.01, b, ya, hgt(b, ya, s), a, ya, hgt(a, ya, s)); } sk.geometry.setAttribute('position', new T.Float32BufferAttribute(v, 3)); sk.geometry.computeVertexNormals(); }; lay(0.05);
      // spruces on the ridge
      const cone = new T.ConeGeometry(1, 1, 12, 1).rotateX(Math.PI / 2), tr = K.swarm(26 * 6, cone, 'matt', { m: { color: '#FFFFFF', roughness: 1 } }), tk = K.swarm(26, new T.CylinderGeometry(0.05, 0.07, 1, 8).rotateX(Math.PI / 2), 'matt', { m: { color: '#5A4634' } }); for (let i = 0; i < 26; i++) { const h = k => A.hash(i, k, 119), x = (h(1) - 0.5) * 6.8, y = 1.6 + h(2) * 3.2, H = 1.0 + 0.9 * h(3), z = hgt(x, y, 0.1); tk.at(i, x, y, z + H * 0.1, [1, 1, H * 0.3]); for (let k = 0; k < 6; k++) { tr.at(i * 6 + k, x, y, z + H * (0.26 + 0.135 * k), [H * (0.26 - 0.037 * k), H * (0.26 - 0.037 * k), H * 0.26]); tr.tint(i * 6 + k, k % 2 ? '#3E5F4C' : '#C9D8E2'); } } tr.done(); tk.done();
      // the air hole: a shaft from the den to the open, with a plug of snow that slides
      const shaft = K.cyl(0.115, 0.95, 'matt', { at: [HOLE[0] - 0.42, -0.605, 0.72], dir: [0.42, 0, 0.88], m: { color: '#2A211B' }, bevel: 0 }); shaft.scale.y = 0.08; const plug = K.group(); K.blob(0.15, (x, y, z) => 1 + 0.10 * Math.sin(5 * x + 3 * z) + 0.06 * Math.cos(7 * y), 'matt', { in: plug, m: { color: '#F6FAFE', roughness: 0.8 } });
      const plat = K.group({ at: [cx, -0.12, 0.012] }); K.box([1.36, 0.94, 0.03], 'steel', { in: plat, at: [0, 0, 0.016] }); const bear = A.sleepingBear(K, { at: [cx, -0.13, 0.045] });
      const col = A.columns(K, [{ t: 'fat', c: '#F2C14E' }, { t: 'oxygen', c: O2 }, { t: 'CO₂', c: CO2 }, { t: 'water', c: WAT }], 40, { at: [2.05, -1.05, -0.25], rot: [0, 0, -0.05], w: 1.32, h: 1.75, unit: 'kg', dp: 1 });
      const ms = K.meter('BEAR ON THE SCALE', { at: [cx - 0.30, -0.92, -0.25], w: 0.52, h: 0.31 }), mt = K.meter('BODY', { at: [cx + 0.27, -0.92, -0.25], w: 0.44, h: 0.27 }), mw = K.meter('WARMTH', { at: [cx + 0.76, -0.92, -0.25], w: 0.44, h: 0.27 }), ledge = K.box([5.4, 0.9, 0.06], 'matt', { at: [0.2, -1.07, -0.28], m: { color: '#EEF4FA', roughness: 0.85 } });
      const breath = K.puffs(16, { at: [cx + 0.06, -0.50, 0.21], spread: 0.03, rise: 0.30, size: 0.07, life: 2.6, color: '#EAF3FC', alpha: 0.34 }), flakes = K.swarm(420, 0.011, new T.MeshBasicMaterial({ color: '#FFFFFF' }), { seg: 6, cast: false, receive: false }), gasO = A.drift(K, 60, 0.014, O2), gasC = A.drift(K, 60, 0.014, CO2), gasW = A.drift(K, 60, 0.014, '#BFE4FF');
      return (s, gg) => {
        const q = s.p, b = s.b, run = s.ta > 0 && !b.done, y = b.t / Math.max(1, b.days); lay(0.05 + 0.42 * ease(Math.min(1, y * 1.4))); const gone = b.left != null; bear.visible = !gone; bear.set(b.fatLeft / 40, s.ta * 1.7); sky.sun(run ? 9 + 10 * Math.abs(Math.sin(b.t * 0.9)) : 16, 205); K.sc.sun.intensity = Math.max(1.5, K.sc.sun.intensity); const o = q.hole / 100; plug.position.set(HOLE[0] + 0.02 + 0.30 * o, -0.62, top(HOLE[0]) + 0.10 + 0.05 * o);
        for (let i = 0; i < 420; i++) { const h = k => A.hash(i, k, 120), f = (h(1) + s.ta * 0.12 * (0.7 + 0.6 * h(2))) % 1; flakes.at(i, (h(3) - 0.5) * 7 + 0.25 * Math.sin(f * 9 + i), -1.4 + 4.5 * h(4), 1.35 + 2.4 * (1 - f), run ? 0.7 + 0.8 * h(5) : 0.8); } flakes.done(s.ta > 0 && !run ? 0 : 420);
        breath.emit = !gone && run ? 0.9 : 0; breath.step(s.ta * 0.9); const m = [cx + 0.05, -0.52, 0.22], out = [HOLE[0] + 0.25, -0.62, 2.0], mid = o > 0 && run && s.told; const w = o > 0 && run && !gone; gasO.run(w ? [[...out, ...m, 0.05]] : [], 0.55, s.ta * 0.22); gasC.run(w ? [[...m, ...out, 0.12]] : [], 0.5, s.ta * 0.22); gasW.run(w ? [[...m, ...out, 0.20]] : [], 0.4, s.ta * 0.2);
        ms.show(fx(b.scale, 1), 'kg', '#E7EDFB', gone ? 'the bear has left' : 'at the start ' + fx(b.start, 0)); mt.show(fx(b.temp, 1), '°C', '#FFB27A'); mw.show(fx(b.watts, 0), 'W', '#FFC56B'); const tiny = gg && gg.w < 640; if (tiny) { col.position.set(0.62, -1.20, -0.25); col.scale.setScalar(0.80); } else { col.position.set(2.05, -1.05, -0.25); col.scale.setScalar(1); } mt.visible = mw.visible = !tiny; col.show([b.fat, b.o2, b.co2, b.water], null, s.over ? 'in ' + fx(b.fat + b.o2, 1) + ' kg = out ' + fx(b.co2 + b.water, 1) + ' kg' : '', s.over ? null : ['?', '?']);
      };
    }, { radius: 3.4, env: 0.55, key: 2.6, light: [-0.4, -0.9, 0.9], frame: [[-1.75, -1.2, -0.22], [2.72, 0.2, 2.02]], frameN: [[-1.55, -1.2, -0.22], [0.95, 0.2, 2.0]], view: { theta: -1.55, phi: 0.14 } });
    G.draw(g, S, sc, { bg: '#9FB8CE' });
  }

  /* ---------- 2 · inside a flight muscle: two cells side by side, 1 unit = 10 µm ---------- */
  const NETR = [0.30, 1.62, 1.62, -0.72], LEVR = [-1.78, -1.05, 0.20, 1.30];
  function drawMuscle(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, M = S.m;
    const sc = G.scene(S, 'muscle', K => {
      const T = K.T; K.fluid('#8A3A34', '#1C0A10'); const LEN = 5.2, HW = 0.78, HH = 0.80, cells = [-0.92, 0.92].map((cx, ci) => {
        const g0 = K.group({ at: [cx, 0, 0.92] }), R = 0.152, P = []; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const x = i * R * 1.98 + (j % 2 ? R * 0.99 : 0), z = j * R * 1.72; if ((x / HW) ** 2 + (z / HH) ** 2 < 0.94) P.push([x, z]); } P.sort((a, b) => A.hash(Math.round(a[0] * 100), Math.round(a[1] * 100), 121) - A.hash(Math.round(b[0] * 100), Math.round(b[1] * 100), 121));
        // each place in the cell holds either a rope or a row of mitochondria; the share decides
        const rope = canvasOf(256, 64, (x, w, h) => { x.fillStyle = '#E4988C'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(120,30,30,.55)'; x.fillRect(0, 0, 60, h); x.fillStyle = 'rgba(60,8,12,.8)'; x.fillRect(150, 0, 9, h); for (let k = 0; k < 14; k++) { x.fillStyle = 'rgba(255,235,225,.16)'; x.fillRect(0, k * 5, w, 1.6); } }), tex = new T.CanvasTexture(rope); tex.colorSpace = T.SRGBColorSpace; tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(1, 22); K.sc.trash.push(tex); const cy = new T.CylinderGeometry(R * 0.90, R * 0.90, LEN, 16, 1); { const u = cy.attributes.uv; for (let i = 0; i < u.count; i++) { const a = u.getX(i), b = u.getY(i); u.setXY(i, b * 22, a); } tex.repeat.set(1, 1); }
        const ropes = K.swarm(P.length, cy, 'matt', { in: g0, m: { color: '#FFFFFF', map: tex, roughness: 0.5, clearcoat: 0.3 } }), NM = 9, mit = K.swarm(P.length * NM, new T.CapsuleGeometry(R * 0.80, R * 1.55, 8, 18), 'tissue', { in: g0, m: { color: '#C8683C', roughness: 0.38, clearcoat: 0.6 } }), fold = K.swarm(P.length * NM * 4, new T.TorusGeometry(R * 0.80, R * 0.055, 6, 20).rotateX(Math.PI / 2), 'tissue', { in: g0, m: { color: '#F0A268' } }), q0 = new T.Quaternion();
        K.mesh(new T.CylinderGeometry(1, 1, LEN, 64, 1, true), 'glass', { in: g0, m: { color: '#F6C9BE', opacity: 0.06, userData: { rim: 0.35 } }, order: 6 }).scale.set(HW * 1.10, 1, HH * 1.10); let last = '', slots = [];
        const o = { P, g0, slots: () => slots, fill: (share, slide) => { const key = share.toFixed(3) + '|' + slide.toFixed(3); if (key === last) return; last = key; const nM = Math.round(P.length * clamp(share / 0.62, 0, 0.92)); let a = 0, b = 0, c = 0; slots = []; P.forEach((q, i) => { if (i < nM) { for (let k = 0; k < NM; k++) { const y = -LEN / 2 + (k + 0.5) / NM * LEN + 0.12 * Math.sin(i * 2.1); mit.at(b++, q[0], y, q[1]); if (y < 1.2) slots.push([cx + q[0], y, 0.92 + q[1]]); for (let f = 0; f < 4; f++) fold.at(c++, q[0], y + (f - 1.5) * R * 0.48, q[1]); } } else ropes.at(a++, q[0], (i % 2 ? 1 : -1) * slide * 0.10, q[1]); }); ropes.done(a); mit.done(b); fold.done(c); } }; return o; });
      // between them, a blood vessel with red cells
      K.mesh(new T.CylinderGeometry(0.17, 0.17, LEN, 32, 1, true), 'glass', { at: [0, 0, 1.55], m: { color: '#FF8A80', opacity: 0.14, userData: { rim: 0.6 } }, order: 6 }); const rbc = K.swarm(26, new T.LatheGeometry([[0, -0.012], [0.05, -0.018], [0.10, -0.034], [0.125, -0.020], [0.13, 0], [0.125, 0.020], [0.10, 0.034], [0.05, 0.018], [0, 0.012]].map(v => new T.Vector2(v[0], v[1])), 28), 'gloss', { m: { color: '#C22A28', roughness: 0.35 } });
      const o2 = K.swarm(170, 0.024, new T.MeshBasicMaterial({ color: O2, toneMapped: false }), { seg: 10, cast: false }), co = K.swarm(170, 0.024, new T.MeshBasicMaterial({ color: CO2, toneMapped: false }), { seg: 10, cast: false }), su = K.swarm(60, 0.030, 'gloss', { seg: 10, m: { color: SUG }, cast: false });
      const wing = [-1, 1].map((d, i) => { const w = K.group({ at: [d * 1.02, -1.35, 1.98] }), s = new T.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.15, 0.10, 0.45, 0.13, 0.86, 0.02); s.bezierCurveTo(0.60, -0.10, 0.30, -0.24, 0.02, -0.20); s.lineTo(0, 0); K.mesh(new T.ShapeGeometry(s, 24), 'matt', { in: w, m: { color: '#5C6B62', side: T.DoubleSide, roughness: 0.6, sheen: 1, sheenColor: new T.Color('#6FE0B0') } }); for (let k = 0; k < 9; k++) K.tube([[0.03 + 0.03 * k, -0.02, 0.003], [0.12 + 0.085 * k, -0.06 - 0.012 * (8 - k), 0.004], [0.10 + 0.088 * k, -0.19 + 0.022 * k, 0.003]], 0.004, 'matt', { in: w, m: { color: '#2C3732' }, steps: 8, seg: 5 }); return w; });
      const mt = [-1, 1].map((d, i) => K.meter(i ? 'B: OXYGEN USED' : 'A: OXYGEN USED', { at: [d * 0.92, -1.55, 0], w: 0.72, h: 0.42 })); K.rod([LEVR[0], LEVR[1], LEVR[2] - 0.08], [LEVR[0], LEVR[1], LEVR[3] + 0.08], 0.018, 'chrome'); const knob = K.box([0.13, 0.09, 0.09], 'gloss', { at: [LEVR[0], LEVR[1], 1], m: { color: '#E8B23C' }, bevel: 0.015 }), hov = K.box([0.18, 0.03, 0.02], 'glow', { at: [LEVR[0], LEVR[1], lerp(LEVR[2], LEVR[3], 100 / 120)], m: { color: '#FFD36B' }, bevel: 0 });
      return s => {
        const q = s.p, m = s.m, on = s.ta > 1; [m.A, m.B].forEach((c, i) => { const w = Math.cbrt(Math.max(0, c.wing)), ph = s.beat[i]; cells[i].fill((i ? q.mito : 35) / 100, 0.5 + 0.5 * Math.sin(ph) * w); wing[i].rotation.set(0, (i ? 0 : Math.PI) + (i ? -1 : 1) * 0.0, 0); wing[i].scale.x = 1; wing[i].rotation.y = (i ? -1 : Math.PI + 1) * 0 + (i ? 0 : Math.PI) + (0.75 * Math.sin(ph) * w - 0.15) * (i ? -1 : 1); mt[i].show(fx(c.o2, 2), 'mL', c.o2 > 0.1 ? '#8FD0FF' : '#7E8CAF', 'a minute, each cm³'); });
        for (let i = 0; i < 26; i++) { const f = ((i / 26 + s.ta * 0.05 * (on ? 1 : 0)) % 1), e = new T.Quaternion().setFromEuler(new T.Euler(0.3 * Math.sin(i * 2), i, 0.4 * Math.cos(i * 3))); rbc.at(i, 0.02 * Math.sin(i * 5), -LEN / 2 + f * LEN, 1.55, 1, e); } rbc.done(); knob.position.z = lerp(LEVR[2], LEVR[3], q.wing / 120);
        const go = (sw, n, use, k, out) => { let j = 0; [m.A, m.B].forEach((c, i) => { const sl = cells[i].slots(), sup = i ? (k === 2 ? q.sugar : q.o2) / 100 : 1, nn = Math.round(n / 2 * (out ? clamp(c.o2 / 3.2, 0, 1) : on ? sup : 0)); for (let u = 0; u < nn; u++) { const h = v => A.hash(u + i * 500, v, 125 + k), y0 = -1.9 + 2.6 * h(4), taken = c.o2 > 0.05 && sl.length; let f = (h(1) + s.ta * (0.10 + 0.06 * h(2))) % 1; if (out) f = 1 - f; const tg = taken ? sl[Math.floor(h(3) * sl.length)] : [cells[i].g0.position.x + (h(5) - 0.5) * 1.2, y0, 0.92 + (h(6) - 0.5) * 1.3], d = i ? 1 : -1, sm = f * f * (3 - 2 * f), wx = 0.10 * Math.sin(f * 9 + u) * Math.sin(Math.PI * f); if (!taken && !out) { const a = s.ta * 0.5 + u; sw.at(j++, tg[0] + 0.05 * Math.sin(a), tg[1] + 0.05 * Math.cos(a * 1.3), tg[2] + 0.05 * Math.sin(a * 0.7), 1); continue; } sw.at(j++, lerp(d * 0.14, tg[0], sm) + wx, lerp(y0, tg[1], sm), lerp(1.55, tg[2], sm) + wx * 0.6, Math.min(1, f * 9, (1 - f) * 9)); } }); sw.done(j); };
        go(o2, 170, 0, 0, false); go(su, 60, 0, 2, false); go(co, 170, 0, 1, true);
      };
    }, { radius: 2.8, env: 0.55, key: 2.0, light: [-0.2, -0.75, 1.0], frame: [[-1.85, -1.6, 0.02], [1.85, -0.6, 2.15]], frameN: [[-1.75, -1.6, 0.02], [1.65, -0.6, 2.1]], view: { theta: -1.57, phi: 0.13 } });
    G.draw(g, S, sc, { bg: '#1C0A10' });
  }

  /* ---------- 3 · the dark jars, and the heat camera ---------- */
  const JX = [-0.36, 0.36], THINGS = ['plant', 'peas', 'boiled', 'mouse', 'flower'], TNAME = { plant: 'leafy plant', peas: 'sprouting peas', boiled: 'boiled peas', mouse: 'mouse', flower: 'philodendron flower' }, LAMPR = [0.06, -0.10, 0.50, 0.94];
  const trayAt = k => [-0.44 + 0.22 * k, -0.40, 0.045];
  function drawJars(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, J = S.j, heat = p.view === 'heat' && S.ta > 0;
    const sc = G.scene(S, 'jars' + p.jar1 + p.jar2, K => {
      const T = K.T; { const lb = K.lab({ w: 2.0, d: 1.1, top: 'slate', room: 0.42, at: [0, -0.05, 0] }); lb.wall.scale.set(1.3, 1.3, 1.5); lb.wall.position.z = 0.6; }
      const live = [p.jar1, p.jar2].map((k, i) => {
        const x = JX[i], q = K.group({ at: [x, 0, 0.055] }); K.cyl(0.205, 0.045, 'castIron', { at: [x, 0, 0.006], bevel: 0.01 }); K.vessel([[0.182, 0], [0.182, 0.36], [0.172, 0.40], [0.12, 0.44], [0.03, 0.455]], { at: [x, 0, 0.052], t: 0.003, lip: false, m: { opacity: 0.035, userData: { rim: 0.45 } } }); K.lathe([[0.183, 0], [0.192, 0], [0.192, 0.014], [0.183, 0.014]], 'rubber', { at: [x, 0, 0.052] });
        const hot = K.group({ in: q }); let set = () => {}; if (k === 'plant') { const pt = A.pot(K, 0.055, 0.085, { in: hot }); A.plant(K, { in: hot, at: [0, 0, pt.top], h: 0.20, L: 0.095, n: 11 }); }
        else if (k === 'peas' || k === 'boiled') { K.vessel([[0, 0.004], [0.070, 0.004], [0.082, 0.115], [0.084, 0.118]], { in: q, t: 0.008, mat: 'foam', lip: false }); const n = 150, pea = K.swarm(n, 0.0105, 'gloss', { in: hot, m: { color: '#FFFFFF', roughness: 0.42 } }), root = K.swarm(n, new T.TorusGeometry(0.012, 0.0016, 6, 14, 2.4), 'matt', { in: hot, m: { color: '#F4EFDC' } }), qq = new T.Quaternion(), e = new T.Euler(); for (let i = 0; i < n; i++) { const h = v => A.hash(i, v, 131), a = h(1) * TAU, d = Math.sqrt(h(2)) * 0.068, lay = Math.floor(i / 50); e.set(h(3) * 6, h(4) * 6, h(5) * 6); qq.setFromEuler(e); const z = 0.088 + lay * 0.013 + 0.008 * h(6) + (0.068 - d) * 0.12; pea.at(i, Math.cos(a) * d, Math.sin(a) * d, z, 0.9 + 0.25 * h(7), qq); pea.tint(i, k === 'boiled' ? ['#A9A866', '#B8B478'][i % 2] : ['#8FBF4A', '#A3CC5E', '#7FB03E'][i % 3]); root.at(i, Math.cos(a) * d, Math.sin(a) * d, z + 0.006, k === 'boiled' ? 0.00001 : 0.8 + 0.5 * h(8), qq); } pea.done(); root.done(); }
        else if (k === 'mouse') { const m = A.mouse(K, { in: hot, at: [0, 0, 0.004] }); m.scale.setScalar(1.5); m.rotation.z = -0.7; K.cyl(0.165, 0.004, 'paper', { in: q, m: { color: '#D8CDB4' } }); const ch = K.swarm(240, new T.BoxGeometry(0.014, 0.004, 0.0015), 'matt', { in: q, m: { color: '#D9BE8C' } }), qq = new T.Quaternion(), e = new T.Euler(); for (let i = 0; i < 240; i++) { const h = v => A.hash(i, v, 132), a = h(1) * TAU, d = Math.sqrt(h(2)) * 0.155; e.set((h(3) - .5), (h(4) - .5), h(5) * 6); qq.setFromEuler(e); ch.at(i, Math.cos(a) * d, Math.sin(a) * d, 0.006, 1, qq); } ch.done(); set = (s, t) => { m.scale.set(1.5 * (1 + 0.008 * Math.sin(t * 9)), 1.5, 1.5 * (1 + 0.010 * Math.sin(t * 9))); }; }
        else A.philo(K, { in: hot });
        const lens = K.group({ at: [x + (i ? 0.33 : -0.33), 0.12, 0.40] }); K.mesh(new T.TorusGeometry(0.082, 0.007, 12, 60).rotateX(Math.PI / 2), 'chrome', { in: lens }); const disc = K.mesh(new T.CircleGeometry(0.080, 48).rotateX(Math.PI / 2), new T.MeshPhysicalMaterial({ color: k === 'mouse' ? '#F0C9C0' : k === 'boiled' ? '#D8D2A8' : '#DCEBC2', roughness: 0.6, side: T.DoubleSide }), { in: lens }); K.rod([0, 0, -0.082], [0, 0, -0.40], 0.004, 'chrome', { in: lens });
        const mt = K.swarm(9, new T.CapsuleGeometry(0.0062, 0.013, 6, 12), 'tissue', { in: lens, m: { color: k === 'boiled' ? '#9A9078' : '#D8703A' } }), cl = K.swarm(9, new T.SphereGeometry(0.0125, 14, 10), 'gloss', { in: lens, m: { color: '#3E9A3A' } }), qq = new T.Quaternion(), e = new T.Euler(), green = k === 'plant'; for (let u = 0; u < 9; u++) { const a = u * 2.4, d = 0.020 + 0.0165 * Math.sqrt(u); e.set(0, a * 1.7, 0.6); qq.setFromEuler(e); mt.at(u, Math.cos(a) * d * 0.9, -0.006, Math.sin(a) * d * 0.9, 1, qq); cl.at(u, Math.cos(a + 1.2) * (d + 0.006), -0.006, Math.sin(a + 1.2) * (d + 0.006), green ? [1, 0.5, 0.75] : 0.00001); } mt.done(); cl.done();
        K.tube([[x + (i ? 0.17 : -0.17), 0.05, 0.10], [x + (i ? 0.24 : -0.24), 0.07, 0.07], [x + (i ? 0.40 : -0.40), 0.20, 0.03]], 0.006, 'rubber', {}); return { hot, set };
      });
      // the tray of living things to drop in
      K.box([1.16, 0.15, 0.02], 'wood', { at: [0, -0.40, 0.01], bevel: 0.004 }); THINGS.forEach((k, i) => { const at = trayAt(i), q = K.group({ at: [at[0], at[1], 0.022] }); q.scale.setScalar(0.42); if (k === 'plant') { const pt = A.pot(K, 0.055, 0.085, { in: q }); A.plant(K, { in: q, at: [0, 0, pt.top], h: 0.14, L: 0.085, n: 7 }); } else if (k === 'mouse') { const m = A.mouse(K, { in: q }); m.scale.setScalar(1.7); m.rotation.z = -0.6; } else if (k === 'flower') A.philo(K, { in: q }); else { const pea = K.swarm(26, 0.017, 'gloss', { in: q, m: { color: k === 'boiled' ? '#B0AC70' : '#93C24C' } }); for (let u = 0; u < 26; u++) { const a = u * 2.4, d = 0.015 * Math.sqrt(u); pea.at(u, Math.cos(a) * d, Math.sin(a) * d, 0.017 + 0.022 * Math.max(0, 1 - d / 0.055)); } pea.done(); } });
      const lampG = K.group({ at: [JX[0], 0, LAMPR[3]] }); K.lathe([[0.13, 0], [0.135, 0.004], [0.055, 0.075], [0.022, 0.09], [0, 0.09]], 'gloss', { in: lampG, m: { color: '#D9DEE4', side: T.DoubleSide } }); const bulb = K.mesh(new T.CircleGeometry(0.12, 32), new T.MeshBasicMaterial({ color: '#FFF1C4', toneMapped: false }), { in: lampG, at: [0, 0, 0.006], rot: [Math.PI, 0, 0], cast: false }), gl = K.glow('#FFF1C4', 0.55, { in: lampG, at: [0, 0, -0.02] }); K.rod([JX[0], 0.27, 0], [JX[0], 0.27, 1.0], 0.009, 'chrome'); K.rod([JX[0], 0.27, 0.97], [JX[0], 0.0, 0.97], 0.007, 'chrome');
      K.rod([LAMPR[0], LAMPR[1], 0], [LAMPR[0], LAMPR[1], LAMPR[3] + 0.03], 0.006, 'chrome'); const knob = K.box([0.045, 0.035, 0.035], 'gloss', { at: [LAMPR[0], LAMPR[1], LAMPR[2]], m: { color: '#E8B23C' }, bevel: 0.006 });
      const M = JX.map((x, i) => [K.meter('CO₂ IN THE AIR', { at: [x - 0.098, -0.235, 0], w: 0.185, h: 0.112 }), K.meter('OXYGEN', { at: [x + 0.098, -0.235, 0], w: 0.185, h: 0.112 })]), gas = JX.map((x, i) => [K.arrow(CO2, 0.008), K.arrow(O2, 0.008)]), dots = JX.map(() => [A.drift(K, 50, 0.0060, CO2), A.drift(K, 50, 0.0060, O2)]);
      return s => {
        const q = s.p, j = s.j; live.forEach((v, i) => { const o = j[i + 1]; v.hot.userData.temp = o.skin; v.set(s, s.ta); const run = s.ta > 0.5, x = JX[i], up = [x, -0.02, 0.24], rt = [x + (i ? 0.17 : -0.17), 0.05, 0.12]; dots[i].forEach((d, k) => { const r = k ? -o.o2 : o.co2, n = clamp(Math.sqrt(Math.abs(r) / 120), 0, 1); d.run(run && Math.abs(r) >= 2 ? [r > 0 ? [...up, x + 0.05, 0, 0.47, 0.02] : [x + 0.05, 0, 0.47, ...up, 0.02], r > 0 ? [...up, ...rt, 0.03] : [...rt, ...up, 0.03]] : [], n, s.ta * 0.35); }); gas[i][0].visible = gas[i][1].visible = false; });
        const L = q.lamp / 100; bulb.material.color.set('#FFF1C4').multiplyScalar(0.10 + 0.95 * L); gl.material.opacity = 0.65 * L; knob.position.z = lerp(LAMPR[2], LAMPR[3], L); K.sc.sun.intensity = 1.5; const sgn = v => (v > 0 ? '+' : v < 0 ? '−' : '') + fx(Math.abs(v), Math.abs(v) < 10 ? 1 : 0); M.forEach((m, i) => { const o = j[i + 1], on = s.ta > 0.5; m[0].show(on ? sgn(Math.abs(o.co2) < 0.05 ? 0 : o.co2) : '0', 'mL', CO2); m[1].show(on ? sgn(Math.abs(o.o2) < 0.05 ? 0 : -o.o2) : '0', 'mL', '#8FD0FF'); });
      };
    }, { radius: 0.95, env: 0.42, key: 1.5, frame: [[-0.80, -0.47, 0], [0.80, 0.1, 1.0]], frameN: [[-0.62, -0.47, 0], [0.62, 0.1, 1.0]], view: { theta: VIEW.jars[0], phi: VIEW.jars[1] } });
    G.draw(g, S, sc, { bg: '#10151D', ir: heat ? { lo: 5, hi: 45, room: p.T } : null });
  }

  /* ---------- 4 · pull it apart: two weights on one cord, and a table of atoms ---------- */
  const KP = 0.034, PZ = 0.36, TW = { x: 0.56, dx: 0.085, z0: 0.10, z1: 0.62, lo: -135, hi: 45 };      // metres to the ångström; the tower's scale in units
  const wz = u => lerp(TW.z0, TW.z1, clamp((u - TW.lo) / (TW.hi - TW.lo), 0, 1));
  /* where the model's own atoms sit: the ring of 7C-1, matched link by link */
  const GMAP = (() => { const M = MOLS.glucose, nb = i => M.bonds.filter(b => b[0] === i || b[1] === i).map(b => b[0] === i ? b[1] : b[0]), at = [0, 1, 2, 3, 4], el = i => M.atoms[i][0], c5 = nb(4).find(j => el(j) === 'C' && j > 5); at.push(c5, 5); const oOf = c => nb(c).find(j => el(j) === 'O' && j !== 5), hOf = c => nb(c).filter(j => el(j) === 'H'); [0, 1, 2, 3, c5].forEach(c => { const o = oOf(c); at.push(o, hOf(o)[0]); }); [0, 1, 2, 3, 4].forEach(c => at.push(hOf(c)[0])); hOf(c5).forEach(h => at.push(h)); return at; })();
  function pullLay(P) {                                          // where each atom starts, floats loose, and ends
    const n0 = 24, home = P.el.map((e, i) => { if (i < n0) { const a = MOLS.glucose.atoms[GMAP[i]], v = chairAt([a[1], a[2], a[3]]); return [-0.44 + v[0], v[1], PZ + 0.02 + v[2]]; } const k = Math.floor((i - n0) / 2), s = (i - n0) % 2 ? 1 : -1; return [-0.13 + (k % 2) * 0.082 + s * 0.604 * KP * 0.9, 0.01 * s, PZ - 0.13 + Math.floor(k / 2) * 0.075]; });
    const spare = []; for (let k = P.links.filter(l => l.of === 'o2').length; k < P.loaded; k++) spare.push([-0.13 + (k % 2) * 0.082, 0, PZ - 0.13 + Math.floor(k / 2) * 0.075]);
    const cnt = { C: 0, H: 0, O: 0, N: 0 }, loose = P.el.map((e, i) => { const k = cnt[e]++, w = { C: 3, H: 4, O: 4 }[e] || 4, x0 = { C: -0.60, H: -0.46, O: -0.27 }[e] || 0; return [x0 + (k % w) * 0.044 + 0.006 * Math.sin(i * 7), 0.012 * Math.sin(i * 3), PZ - 0.12 + Math.floor(k / w) * 0.052 + 0.005 * Math.cos(i * 5)]; });
    const end = P.el.map(() => null); P.joins.forEach(j => { const w = j.into === 'water', x = (w ? 0.30 : 0.14) + (j.n % 2) * (w ? 0.075 : 0.088) - (w ? 0 : 0.02), z = PZ - 0.115 + Math.floor(j.n / 2) * 0.092, k = KP * 0.95; if (w) { end[j.a] = [x, 0, z]; const first = end[j.a].h; end[j.b] = [x + (first ? -1 : 1) * 0.757 * k, 0, z + 0.586 * k]; end[j.a].h = true; } else { end[j.a] = [x, 0, z]; const first = end[j.a].o; end[j.b] = [x + (first ? -1 : 1) * 1.16 * k * 0.86, (first ? 1 : -1) * 1.16 * k * 0.5, z]; end[j.a].o = true; } });
    return { home, loose, end, spare };
  }
  const chairAt = v => { const a = 1.05; return [v[0] * KP, (v[1] * Math.cos(a) - v[2] * Math.sin(a)) * KP, (v[1] * Math.sin(a) + v[2] * Math.cos(a)) * KP]; };
  function pullTick(S, dt) {
    const p = S.p, P = S.pl, t = S.ta; if (t > 1.2 && S.held < 0) { S.idle += dt; if (S.do || S.idle > 14 || P.parted >= P.links.length) { S.beat += dt; const joining = P.parted >= P.links.length, per = joining ? 0.30 : 0.30; while (S.beat >= per) { S.beat -= per; if (!joining) { const l = P.links.find(q => q.whole); if (l) { pullBreak(P, l.id); S.flash = { l, t, d: -1 }; } } else if (p.join) { S.wait += per; if (S.wait > 1.4 && P.joined < P.joins.length) { pullJoin(P); S.flash = { l: P.last, t, d: 1 }; } } } } }
    const all = P.parted >= P.links.length, end = all && (!p.join || P.joined >= P.joins.length); if (end) { S.rest += dt; if (S.rest > 1.8 && !S.over) { S.over = true; if (p.join) note(S, 'pull', Math.min(6, p.po2), P.weight); } }
    const whole = P.el.map(() => false); P.links.forEach(l => { if (l.whole) whole[l.a] = whole[l.b] = true; }); const got = P.el.map(() => false); for (let i = 0; i < P.joined; i++) { got[P.joins[i].a] = got[P.joins[i].b] = true; }
    P.el.forEach((e, i) => { if (i === S.held) return; const L = S.lay, g = got[i] && L.end[i] ? L.end[i] : whole[i] ? L.home[i] : L.loose[i]; for (let k = 0; k < 3; k++) S.X[i][k] += (g[k] - S.X[i][k]) * Math.min(1, dt * (whole[i] ? 14 : 4.5)); }); S.show += (P.weight - S.show) * Math.min(1, dt * 5);
  }
  function drawPull(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, P = S.pl;
    const sc = G.scene(S, 'pull', K => {
      const T = K.T; { const lb = K.lab({ top: 'slate', room: 0.30, w: 2.0, d: 0.8 }); lb.wall.scale.z = 1.3; lb.wall.position.z = 0.5; } K.box([1.12, 0.010, 0.54], 'plastic', { at: [-0.105, 0.10, 0.375], m: { color: '#141C27', roughness: 0.3, clearcoat: 0.8 }, bevel: 0.003 }); [-0.67, 0.46].forEach(x => K.box([0.016, 0.05, 0.66], 'aluminium', { at: [x, 0.10, 0.33], bevel: 0.003 })); K.box([1.15, 0.05, 0.016], 'aluminium', { at: [-0.105, 0.10, 0.655], bevel: 0.003 }); K.box([1.15, 0.05, 0.016], 'aluminium', { at: [-0.105, 0.10, 0.098], bevel: 0.003 });
      const M = A.molecules(K, 80, 90), halo = K.glow('#FFC56B', 0.16, { at: [0, -0.02, 0.3], alpha: 0 });
      // the tower: one cord over one wheel, a weight on each end; what one loses the other gains
      const tx = TW.x + TW.dx; K.box([0.30, 0.18, 0.02], 'castIron', { at: [tx, 0.02, 0.01] }); K.rod([tx, 0.05, 0], [tx, 0.05, 0.76], 0.009, 'chrome'); const wheel = K.group({ at: [tx, 0, 0.74] }); K.cyl(TW.dx, 0.014, 'brass', { in: wheel, at: [0, 0.007, 0], dir: [0, -1, 0] }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; K.cyl(0.016, 0.017, 'castIron', { in: wheel, at: [Math.cos(a) * 0.05, 0.0085, Math.sin(a) * 0.05], dir: [0, -1, 0] }); } K.rod([tx, 0.06, 0.74], [tx, -0.02, 0.74], 0.006, 'chrome');
      const mk = (x, m, c) => { const q = K.group({ at: [x, 0, 0.4] }); K.lathe([[0, 0], [0.036, 0], [0.036, 0.055], [0.033, 0.060], [0.010, 0.064], [0.008, 0.078], [0.012, 0.086], [0, 0.092]], m, { in: q, m: c ? { color: c } : undefined }); const r = K.cyl(0.0022, 1, 'matt', { bevel: 0, m: { color: '#D8CDB0' }, at: [x, 0, 0.4] }); return { q, r }; }, w1 = mk(TW.x, 'brass'), w2 = mk(TW.x + 2 * TW.dx, 'plastic', '#4C6E9E'), pl = K.screen(0.052, 0.60, { at: [TW.x - 0.068, 0.012, 0.36], rot: [Math.PI / 2, 0, 0], lit: false, px: 128 });
      pl.paint('s', (x, W, H) => { x.fillStyle = '#F4EFE3'; x.fillRect(0, 0, W, H); x.fillStyle = '#1E2733'; x.textAlign = 'right'; x.textBaseline = 'middle'; x.font = '700 30px "IBM Plex Sans",sans-serif'; for (let u = -120; u <= 40; u += 20) { const y = H - (wz(u) + 0.03 - 0.06) / 0.60 * H; x.fillRect(W - 26, y - 2, 26, 4); if (u % 40 === 0) x.fillText((u > 0 ? '+' : u < 0 ? '−' : '') + Math.abs(u), W - 32, y); } }); K.box([0.26, 0.004, 0.005], 'glow', { at: [tx, -0.045, wz(0) + 0.03], m: { color: '#FFD36B' }, bevel: 0 }); K.box([0.056, 0.006, 0.61], 'wood', { at: [TW.x - 0.068, 0.018, 0.36], bevel: 0 });
      const m1 = K.meter('ENERGY YOU HAVE', { at: [0.42, -0.20, 0], w: 0.215, h: 0.125 }), bd = K.group({ at: [-0.42, -0.20, 0] }); K.box([0.44, 0.014, 0.115], 'wood', { in: bd, at: [0, 0, 0.065], rot: [-0.35, 0, 0] }); const cs = K.screen(0.42, 0.10, { in: bd, at: [0, -0.0075, 0.0652], rot: [Math.PI / 2 - 0.35, 0, 0], px: 1024 }); K.keep(bd, 0.44, 0.05, 0.14);
      return s => {
        const Q = s.pl, X = s.X, L = s.lay; M.begin(); Q.el.forEach((e, i) => M.atom(e, X[i][0], X[i][1], X[i][2], KP * 1.08)); Q.links.forEach(l => { if (l.whole) M.bond(X[l.a], X[l.b], KP, l.kind === 'O=O' ? 2 : 1); }); for (let i = 0; i < Q.joined; i++) { const j = Q.joins[i], d = Math.hypot(X[j.a][0] - X[j.b][0], X[j.a][2] - X[j.b][2]); if (d < KP * 2) M.bond(X[j.a], X[j.b], KP, j.into === 'co2' ? 2 : 1); } L.spare.forEach(a => M.mol('O2', a, KP)); M.end();
        const f = s.flash; if (f && s.ta - f.t < 0.5 && f.l) { const a = X[f.l.a], b = X[f.l.b]; halo.position.set((a[0] + b[0]) / 2, -0.03, (a[2] + b[2]) / 2); halo.material.color.set(f.d > 0 ? '#FFB24A' : '#6FA8FF'); halo.material.opacity = (f.d > 0 ? 0.95 : 0.6) * (1 - (s.ta - f.t) / 0.5); } else halo.material.opacity = 0;
        const z1 = wz(s.show), z2 = wz(0) * 2 - z1; [[w1, z1], [w2, z2]].forEach(([w, z]) => { w.q.position.z = z; w.r.position.z = z + 0.09; w.r.scale.z = Math.max(0.01, 0.74 - z - 0.09); }); wheel.rotation.y = -(z1 - wz(0)) / TW.dx; const e = Math.round(s.show); m1.show((e > 0 ? '+' : e < 0 ? '−' : '') + Math.abs(e), 'units', e < 0 ? '#8FB8FF' : e > 0 ? '#FFC56B' : '#E7EDFB'); const c = pullCount(Q), mol = Q.made;
        cs.paint([c.before.C, c.before.H, c.before.O, mol.co2, mol.water, Q.parted].join(), (x, W, H) => { x.fillStyle = '#F4EFE3'; x.fillRect(0, 0, W, H); x.fillStyle = '#1E2733'; x.textBaseline = 'middle'; const F = '"IBM Plex Sans",sans-serif'; x.font = '700 ' + H * 0.20 + 'px ' + F; x.textAlign = 'left'; x.fillText('Atoms: ' + c.before.C + ' carbon · ' + c.before.H + ' hydrogen · ' + c.before.O + ' oxygen', W * 0.025, H * 0.28, W * 0.95); x.font = '600 ' + H * 0.19 + 'px ' + F; x.fillText(mol.co2 + mol.water ? 'now in ' + mol.co2 + ' CO₂ and ' + mol.water + ' water' : Q.parted >= Q.links.length ? 'now all loose' : Q.links.length - Q.parted + ' links still whole', W * 0.025, H * 0.70, W * 0.95); });
      };
    }, { radius: 0.9, env: 0.48, key: 1.7, light: [-0.3, -0.9, 1.0], frame: [[-0.69, -0.22, 0], [0.80, 0.08, 0.80]], view: { theta: VIEW.pull[0], phi: VIEW.pull[1] } });
    G.draw(g, S, sc, { bg: '#0B1017' });
  }

  /* ---------- 5 · flame or body: a glass-walled furnace beside a copper room ---------- */
  const SCOOP = [-1.30, -1.12, 0.10], BIKER = [0.20, -1.12, 1.9, 0.10];
  function drawBurn(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, B = S.bn;
    const sc = G.scene(S, 'burn', K => {
      const T = K.T; A.darkFloor(K, 8, { colour: [96, 88, 80] });
      // left: the steel and glass flame chamber, a dish of food, a pipe of cooling water round it
      const fx0 = -1.45, F = K.group({ at: [fx0, 0, 0] }); K.lathe([[0, 0], [0.42, 0], [0.42, 0.08], [0.36, 0.12], [0.36, 0.50], [0.42, 0.52], [0.42, 0.56], [0, 0.56]], 'castIron', { in: F }); K.vessel([[0.36, 0], [0.36, 0.95], [0.33, 1.02]], { in: F, at: [0, 0, 0.56], t: 0.012, lip: false, m: { opacity: 0.05, userData: { rim: 0.5 } } }); K.lathe([[0.38, 0], [0.42, 0.01], [0.42, 0.05], [0.30, 0.16], [0.09, 0.22], [0.09, 0.42], [0, 0.42]], 'steel', { in: F, at: [0, 0, 1.55] }); [0, 1, 2, 3].forEach(i => { const a = i / 4 * TAU + 0.4; K.rod([Math.cos(a) * 0.405, Math.sin(a) * 0.405, 0.54], [Math.cos(a) * 0.405, Math.sin(a) * 0.405, 1.58], 0.014, 'chrome', { in: F }); }); const coil = []; for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU * 3.2; coil.push([Math.cos(a) * 0.33, Math.sin(a) * 0.33, 1.22 + 0.30 * i / 90]); } K.tube(coil, 0.014, 'copper', { in: F, steps: 200, seg: 8 });
      K.lathe([[0, 0], [0.05, 0], [0.02, 0.03], [0.02, 0.16], [0.13, 0.19], [0.17, 0.235], [0.16, 0.235], [0.12, 0.20], [0, 0.195]], 'ceramic', { in: F, at: [0, 0, 0.56] }); const pile = K.lathe([[0.125, 0], [0.09, 0.035], [0.04, 0.07], [0, 0.078]], 'ceramic', { in: F, at: [0, 0, 0.757], m: { color: '#FFFDF4', roughness: 0.9 } }), fl = (r, h, c, a, o) => K.lathe([[0, 0], [r * 0.75, h * 0.05], [r, h * 0.22], [r * 0.74, h * 0.5], [r * 0.32, h * 0.82], [0, h]], new T.MeshBasicMaterial({ color: c, transparent: true, opacity: a, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false }), { in: F, at: [0, 0, 0.78], cast: false, order: o }), f1 = fl(0.17, 0.62, '#FFB45A', 0.45, 6), f2 = fl(0.10, 0.45, '#FFF3D0', 0.75, 7), fg = K.glow('#FFC26A', 1.7, { in: F, at: [0, -0.1, 1.0], alpha: 0 }), fL = K.lamp('#FFB86A', 0, { at: [fx0, -0.5, 1.1] });
      // right: a room of copper, cut open, a cyclist inside, a lamp outside
      const R = K.group({ at: [0.95, 0, 0] }), cop = { in: R, m: { color: '#D98B62', roughness: 0.34, side: T.DoubleSide } }; K.box([1.9, 1.5, 0.05], 'copper', { ...cop, at: [0, 0, 0.025] }); K.box([1.9, 0.03, 2.05], 'copper', { ...cop, at: [0, 0.75, 1.05] }); K.box([0.03, 1.5, 2.05], 'copper', { ...cop, at: [0.95, 0, 1.05] }); K.box([0.03, 1.5, 2.05], 'copper', { ...cop, at: [-0.95, 0, 1.05] }); K.box([1.9, 1.5, 0.03], 'copper', { ...cop, at: [0, 0, 2.09] }); [0.5, 1.0, 1.5].forEach(z => K.tube([[-0.90, 0.70, z], [0.90, 0.70, z], [0.91, -0.6, z]], 0.016, 'chrome', { in: R })); for (let i = 0; i < 9; i++) for (let k = 0; k < 2; k++) K.sphere(0.012, 'brass', { in: R, at: [-0.9 + i * 0.225, 0.728, k ? 1.98 : 0.12], seg: 10 }); K.box([1.92, 0.03, 0.06], 'steel', { in: R, at: [0, -0.75, 2.08] }); K.box([1.92, 0.03, 0.06], 'steel', { in: R, at: [0, -0.75, 0.03] }); [-0.95, 0.95].forEach(x => K.box([0.06, 0.03, 2.1], 'steel', { in: R, at: [x, -0.75, 1.05] })); const man = A.cyclist(K, { in: R, at: [-0.12, -0.05, 0.05] }), inl = K.lamp('#FFE2C0', 0.9, { at: [0.95, -0.4, 1.9] });
      K.cable([[1.5, 0.0, 0.10], [1.95, -0.1, 0.06], [2.16, -0.3, 0.03], [2.20, -0.42, 0.10]], '#22262C', { r: 0.010 }); K.lathe([[0, 0], [0.10, 0], [0.10, 0.02], [0.022, 0.04], [0.018, 0.55], [0, 0.55]], 'castIron', { at: [2.20, -0.45, 0] }); const lb = K.sphere(0.075, 'glow', { at: [2.20, -0.45, 0.63] }), lg = K.glow('#FFD88A', 0.8, { at: [2.20, -0.5, 0.63], alpha: 0 });
      // the scoop of food, the bike's lever, tanks of cooling water, the meters
      K.rod([SCOOP[0] - 0.40, SCOOP[1], SCOOP[2]], [SCOOP[0] + 0.40, SCOOP[1], SCOOP[2]], 0.014, 'chrome'); scalePlate(K, 0.98, 0.15, { at: [SCOOP[0], SCOOP[1] - 0.11, 0.02], rot: [0.5, 0, 0] }, 4, 100, 'grams of food on each side'); const sk = K.group(); K.lathe([[0, 0], [0.05, 0.005], [0.07, 0.05], [0.066, 0.05], [0, 0.012]], 'steel', { in: sk, at: [0, SCOOP[1], SCOOP[2]] }); K.sphere(0.052, 'ceramic', { in: sk, at: [0, SCOOP[1], SCOOP[2] + 0.035], m: { color: '#FFFDF4' }, seg: 20 });
      K.rod([BIKER[0], BIKER[1], BIKER[3]], [BIKER[2] - 0.55, BIKER[1], BIKER[3]], 0.014, 'chrome'); scalePlate(K, 1.30, 0.15, { at: [(BIKER[0] + BIKER[2] - 0.55) / 2, BIKER[1] - 0.11, 0.02], rot: [0.5, 0, 0] }, 4, 100, 'power to the lamp, watts'); const bk = K.box([0.09, 0.08, 0.08], 'gloss', { at: [0, BIKER[1], BIKER[3]], m: { color: '#E8B23C' }, bevel: 0.012 });
      const m = [K.meter('ENERGY OUT', { at: [-1.98, -0.78, 0], w: 0.62, h: 0.36 }), K.meter('ENERGY OUT', { at: [0.42, -0.95, 0.04], w: 0.62, h: 0.36 })], tm = [K.meter('FLAME', { at: [-0.86, -0.78, 0], w: 0.48, h: 0.29 }), K.meter('BODY', { at: [1.12, -0.95, 0.04], w: 0.48, h: 0.29 })];
      return s => {
        const q = s.p, b = s.bn, on = s.ta > 1 && !b.flame.done, w = 1 + 0.08 * Math.sin(s.ta * 31) + 0.06 * Math.sin(s.ta * 47 + 1), big = 0.75 + 0.25 * q.grams / 100; [f1, f2].forEach((f, i) => { f.visible = on; f.scale.set(big, big, big * (i ? 1 : w)); f.rotation.z = s.ta * 3; }); fg.material.opacity = on ? 0.55 : 0; fL.intensity = on ? 5 * w : 0; const left = Math.max(0.02, b.flame.food / 100); pile.scale.setScalar(Math.cbrt(s.ta > 0 ? left : q.grams / 100)); pile.visible = b.flame.food > 0.5 || s.ta <= 0;
        man.pedal(s.crank); const L = q.bike / 100 * (s.ta > 1 && !b.body.done ? 1 : 0); lb.material.color.set('#FFE6B0').multiplyScalar(0.16 + 1.0 * L); lg.material.opacity = 0.85 * L; sk.position.x = SCOOP[0] - 0.40 + 0.80 * q.grams / 100; bk.position.x = lerp(BIKER[0], BIKER[2] - 0.55, q.bike / 100);
        m[0].show(f0(b.flame.kJ), 'kJ', '#FFC56B'); m[1].show(f0(b.body.kJ), 'kJ', '#FFC56B'); tm[0].show(f0(b.flame.T), '°C', b.flame.T > 100 ? '#FF9A6A' : '#E7EDFB'); tm[1].show('37', '°C', '#FFB27A');
      };
    }, { radius: 2.9, env: 0.45, key: 1.7, light: [-0.4, -0.75, 1.0], frame: [[-2.2, -1.2, 0], [2.3, 0.2, 2.1]], frameN: [[-2.1, -1.2, 0], [2.05, 0.2, 2.1]], view: { theta: VIEW.burn[0], phi: VIEW.burn[1] } });
    G.draw(g, S, sc, { bg: '#07090D' });
  }

  /* ---------- 6 · the long flight: a bird over the sea, and one molecule of its fuel under a lens ---------- */
  const KF = 0.031, LENS = [-1.12, -0.55, 1.16, 0.74], FUELR = [0.62, 1.52, -1.22, 0.16], ORACK = [-1.62, -0.62, -1.22, 0.16];
  /* where the model's atoms sit, food by food: a chain drawn in its real zigzag, the ring turned to face the student */
  function lensHome(key) {
    if (key === 'glucose') return GMAP.map(i => { const a = MOLS.glucose.atoms[i], v = chairAt([a[1], a[2], a[3]]), k = KF / KP; return [v[0] * k, v[1] * k, v[2] * k]; });
    const m = moleculeOf(key), P = m.el.map(() => null), nb = i => m.links.filter(l => l.a === i || l.b === i).map(l => l.a === i ? l.b : l.a), nC = key === 'alanine' ? 3 : m.el.filter(e => e === 'C').length, x0 = -(nC - 1) / 2 * 1.27; for (let i = 0; i < nC; i++) P[i] = [x0 + i * 1.27, 0, (i % 2 ? 0.42 : -0.42)];
    for (let i = 0; i < nC; i++) { const up = i % 2 ? 1 : -1, free = nb(i).filter(j => !P[j]), last = i === nC - 1; free.forEach((j, k) => { const n = free.length; if (m.el[j] === 'H') P[j] = n === 1 ? [P[i][0], -0.9, P[i][2] + up * 0.62] : [P[i][0] + (i === 0 && k === 2 ? -1.02 : 0), k === 0 ? 0.88 : k === 1 ? -0.88 : 0, P[i][2] + up * (k === 2 ? -0.35 : 0.62)]; else { const a = last ? (k ? -0.55 : 0.95) * up : 1.57 * up; P[j] = [P[i][0] + Math.cos(a) * 1.3, 0.15, P[i][2] + Math.sin(a) * 1.3]; } }); }
    m.el.forEach((e, j) => { if (P[j]) return; const c = nb(j)[0], k = nb(c).filter(q => m.el[q] === 'H').indexOf(j), a = m.el[c] === 'N' ? (k ? 0.4 : 2.7) : 0.35; P[j] = [P[c][0] + Math.cos(a) * 0.98, k ? 0.3 : -0.3, P[c][2] + Math.sin(a) * 0.98 * (P[c][2] < 0 ? -1 : 1)]; }); return P.map(v => [v[0] * KF, v[1] * KF, v[2] * KF]);
  }
  function lensLay(key, o) { const Q = pullStart({ fuel: key, o2: o }), H = lensHome(key), n0 = H.length, at = Q.el.map((e, i) => i < n0 ? [H[i][0], H[i][1], H[i][2] + 0.40] : [0.5, 0, 0.55]), whole = Q.el.map((e, i) => i < n0); let first = {}; Q.joins.forEach(j => { const w = j.into === 'water', r = Math.floor(j.n / 8), c = j.n % 8, x = -0.47 + c * 0.134, z = (w ? -0.27 : 0.06) - r * (w ? 0.115 : 0.125); whole[j.a] = whole[j.b] = false; const id = (w ? 'w' : 'c') + j.n, f = first[id]; first[id] = true; at[j.a] = [x, 0, z]; at[j.b] = w ? [x + (f ? -1 : 1) * 0.757 * KF, 0, z + 0.586 * KF] : [x + (f ? -1 : 1) * 1.0 * KF, (f ? 1 : -1) * 0.55 * KF, z]; }); return { Q, at, whole, n0 }; }
  function flightTick(S, dt) {
    const p = S.p, need = lensOf(fp(p)).need || Math.ceil(o2Need(FUELS[p.fuel])); S.idle += dt; if (S.ta > 1 && S.o < need && !S.pull && (S.do || S.idle > 14)) { S.beat += dt; if (S.beat > 0.26) { S.beat = 0; S.o++; S.lens = null; } }
    if (!S.lens || S.lens.o !== S.o) { S.lens = lensLay(FUELS[p.fuel], S.o); S.lens.o = S.o; while (S.X.length < S.lens.at.length) S.X.push([0.72, 0, 0.62 - 0.04 * (S.X.length % 6)]); S.X.length = S.lens.at.length; } S.X.forEach((x, i) => { for (let k = 0; k < 3; k++) x[k] += (S.lens.at[i][k] - x[k]) * Math.min(1, dt * 5); });
    if (S.o >= need) { S.rest += dt; if (S.rest > 1.6) S.told = true; if (S.rest > 3 && !S.fl.home && !S.fl.down) flightStep(S.fl, fp(p), dt * FLY.hours / 15); if ((S.fl.home || S.fl.down) && !S.over) { S.over = true; note(S, 'fly' + p.fgrams, ['sugar', 'fat', 'vinegar', 'protein'].indexOf(p.fuel), S.fl.km); } } const fly = S.rest > 3 && !S.over; S.wingPh += dt * (fly || S.ta > 0 ? 15 : 0); if (fly) put(S, [S.fl.t / 24, S.fl.km], 0.2);
  }
  function drawFlight(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, F = S.fl;
    const sc = G.scene(S, 'flight', K => {
      const T = K.T, sky = K.sky({ elevation: 24, clouds: 0.5, r: 70, azimuth: 150, haze: 0.5 }), sea = K.water(90, 90, { at: [0, 30, 0], ripple: 0.10, m: { color: '#14506E', opacity: 0.97, roughness: 0.12 } }); K.mesh(new T.CircleGeometry(80, 48), 'matt', { at: [0, 0, -0.35], m: { color: '#0C3348' }, cast: false });
      const isl = [0, 1, 2, 3].map(i => { const q = K.group({ at: [0, 22 + 5 * i, -0.1] }), W = 7 + 3 * A.hash(i, 1, 141), t = K.terrain(W, W * 0.6, 50, 30, (u, v) => { const d = Math.hypot((u - 0.5) * 2, (v - 0.5) * 2.2); return Math.max(-0.4, (1 - d) * 2.2 * (0.4 + A.fbm(u * 5 + i, v * 5, 4, 142)) - 0.15); }, (u, v, z) => z > 1.1 ? '#6E7A5C' : z > 0.12 ? '#4F7A48' : '#D8C79A', { in: q }); return { q, t }; });
      // the deck of the boat that follows: its rail carries the instruments
      K.box([4.6, 0.62, 0.07], 'wood', { at: [0, -1.24, 0.035], m: { color: '#C79A66' } }); K.box([4.6, 0.06, 0.05], 'gloss', { at: [0, -1.54, 0.09], m: { color: '#F4F6F7' } }); for (let i = 0; i < 24; i++) K.box([0.006, 0.60, 0.004], 'plastic', { at: [-2.3 + i * 0.2, -1.24, 0.0715], m: { color: '#4A3524' }, bevel: 0 });
      const bird = K.group({ at: [0.95, 0.1, 1.30] }), gw = A.godwit(K, { in: bird }); bird.scale.setScalar(2.9); const pouch = K.blob(0.030, (x, y, z) => 1 + 0.1 * Math.sin(4 * x), 'liquid', { in: bird, at: [0.02, -0.022, -0.026], m: { color: '#FFD25A', opacity: 0.85 }, order: 7 });
      // the lens on a brass arm
      const L = K.group({ at: [LENS[0], LENS[1], LENS[2]] }); K.mesh(new T.TorusGeometry(LENS[3], 0.030, 16, 90).rotateX(Math.PI / 2), 'brass', { in: L }); K.mesh(new T.CircleGeometry(LENS[3], 72).rotateX(Math.PI / 2), new T.MeshPhysicalMaterial({ color: '#0E1722', roughness: 0.25, clearcoat: 1, side: T.DoubleSide }), { in: L, at: [0, 0.10, 0] }); K.rod([0, 0.04, -LENS[3]], [0, -0.55, -LENS[2] + 0.07], 0.024, 'brass', { in: L }); K.mesh(new T.CircleGeometry(LENS[3] * 0.99, 72).rotateX(Math.PI / 2), 'glass', { in: L, at: [0, -0.07, 0], m: { opacity: 0.03, userData: { rim: 0.2 } }, order: 8 }); K.track(2, '#E2B65A', { alpha: 0.7 }).set([[LENS[0] + LENS[3] * 0.98, LENS[1], LENS[2]], [1.0, 0.0, 1.24]]); const M = A.molecules(K, 130, 140, { in: L });
      const rail = (R, w, n, mx, tt) => { K.rod([R[0], R[2], R[3]], [R[1], R[2], R[3]], 0.014, 'chrome'); scalePlate(K, w, 0.15, { at: [(R[0] + R[1]) / 2, R[2] - 0.12, 0.085], rot: [0.5, 0, 0] }, n, mx, tt); }; rail(ORACK, 1.12, 3, 30, 'O₂ let in under the lens'); rail(FUELR, 1.02, 3, 300, 'fuel in the bird, g'); const ob = K.group(); [-1, 1].forEach(d => K.sphere(0.045, 'gloss', { in: ob, at: [d * 0.035, ORACK[2], ORACK[3] + 0.02], m: { color: '#E0342B' }, seg: 20 })); const fb = K.sphere(0.055, 'gloss', { at: [0, FUELR[2], FUELR[3] + 0.02], m: { color: '#F2C14E' }, seg: 20 });
      const mk = K.meter('DISTANCE', { at: [0.02, -1.24, 0.07], w: 0.60, h: 0.35 }), mf = K.meter('FUEL LEFT', { at: [1.98, -1.20, 0.07], w: 0.50, h: 0.30 });
      return s => {
        const q = s.p, f = s.fl, fly = s.rest > 3 && !s.over, t = s.ta, k = f.km / FLY.km; sea.step(t * (fly ? 1.6 : 0.8)); isl.forEach((I, i) => { I.q.position.x = 14 - ((k * 60 + i * 8.3) % 34); }); const down = f.down ? Math.min(1, (s.sink += 0.02)) : 0; bird.position.set(0.95 + 0.05 * Math.sin(t * 0.7), 0.1, 1.30 + 0.05 * Math.sin(t * 1.9) - 1.12 * down); bird.rotation.set(0.10 * Math.sin(t * 0.6), 0.05, 0.12); gw.flap(s.wingPh, f.down ? 0.06 : 1); pouch.scale.setScalar(0.35 + 0.9 * Math.cbrt(f.fuel / 300)); pouch.material.color.set({ fat: '#FFD25A', sugar: '#FFFFFF', vinegar: '#DFF0D0', protein: '#F0C0A8' }[q.fuel]);
        const N = s.lens, X = s.X; M.begin(); if (N) { N.Q.el.forEach((e, i) => { if (X[i]) M.atom(e, X[i][0], X[i][1], X[i][2], KF * 1.08); }); N.Q.links.forEach(l => { if (N.whole[l.a] && N.whole[l.b]) M.bond(X[l.a], X[l.b], KF, l.kind === 'C=O' ? 2 : 1); }); N.Q.joins.forEach(j => { if (Math.hypot(X[j.a][0] - X[j.b][0], X[j.a][2] - X[j.b][2]) < KF * 1.8) M.bond(X[j.a], X[j.b], KF, j.into === 'co2' ? 2 : 1); }); } M.end();
        ob.position.x = lerp(ORACK[0], ORACK[1], s.o / 30); fb.position.x = lerp(FUELR[0], FUELR[1], q.fgrams / 300); mk.show(f0(f.km), 'km', '#E7EDFB'); mf.show(f0(f.fuel), 'g', '#FFD25A');
      };
    }, { radius: 3.4, env: 0.6, key: 2.6, light: [0.5, -0.8, 0.8], frame: [[-1.95, -1.55, 0.05], [2.25, 0.1, 1.95]], frameN: [[-1.95, -1.55, 0.05], [2.05, 0.1, 1.95]], view: { theta: VIEW.flight[0], phi: VIEW.flight[1] } });
    G.draw(g, S, sc, { bg: '#7FA6C4' });
  }

  /* ---------- what is written on each stage: rings, labels, the headline ---------- */
  const tenths = v => fx(v, 1), monthSay = d => d < 1.5 ? 'a day' : d < 45 ? f0(d) + ' days' : tenths(d / 30) + ' months';
  const FNAME = { sugar: 'sugar', oil: 'olive oil', egg: 'dry egg white' }, FORM = { sugar: 'C₆H₁₂O₆', fat: 'C₁₆H₃₂O₂', vinegar: 'C₂H₄O₂', protein: 'C₃H₇NO₂' }, FUELN = { sugar: 'sugar', fat: 'fat', vinegar: 'vinegar', protein: 'protein' };
  const JOBS = {
    bear: (S, g, G, nar) => {
      const p = S.p, B = S.b, L = []; G.handle(g, S, [DEN.x - 0.10, -0.20, 0.62], 'fat'); const hx = HOLE[0] + 0.02 + 0.30 * p.hole / 100, tz = 1.52 + 0.16 * Math.sin(HOLE[0] * 0.8 + 0.6) + 0.05 * Math.sin(HOLE[0] * 2.1) + 0.10; G.handle(g, S, [hx, -0.66, tz], 'hole');
      L.push({ at: [DEN.x - 0.10, -0.20, 0.62], text: 'fat store ' + f0(p.fat) + ' kg', side: 't', r: 12, colour: '#FFD98A' }, { at: [hx, -0.66, tz], text: 'air hole ' + f0(p.hole) + ' % open', side: 'r', r: 12, colour: '#E7F2FF' }); if (!nar && S.ta > 2 && !S.over && p.hole > 0) L.push({ at: [0.30, -0.62, 1.05], text: 'blue oxygen in', sub: 'orange CO₂ and pale water out', side: 'r', colour: '#BFE0FF' });
      const gone = B.left != null; return [L, S.ta <= 0 ? 'Autumn: a black bear curls up in its den' : gone ? 'After ' + monthSay(B.left) + (B.why === 'fat' ? ' the fat is gone: the bear wakes and walks out' : ' the air is stale: the bear wakes and walks out') : S.over ? 'Spring: ' + tenths(B.fat) + ' kg of fat has left as ' + tenths(B.co2) + ' kg of CO₂ and ' + tenths(B.water) + ' kg of water' : monthSay(B.t) + ' asleep: ' + tenths(B.fat) + ' kg of fat used', 'a 100 kg bear in winter · nothing eaten, nothing drunk, nothing passed · months go by in seconds · the columns show it as if we could collect it']; },
    muscle: (S, g, G, nar) => {
      const p = S.p, M = S.m, L = []; const nz = lerp(0.35, 1.62, p.mito / 50); G.handle(g, S, [1.76, -1.05, nz], 'mito'); G.handle(g, S, [LEVR[0], LEVR[1], lerp(LEVR[2], LEVR[3], p.wing / 120)], 'wing');
      L.push({ at: [1.76, -1.05, nz], text: 'mitochondria ' + f0(p.mito) + ' %', sub: nar ? null : 'of cell B', side: 'l', r: 12, colour: '#FFC59A' }, { at: [LEVR[0], LEVR[1], lerp(LEVR[2], LEVR[3], p.wing / 120)], text: 'wings ' + f0(p.wing) + ' %', sub: nar ? null : '100 % = hovering', side: 'r', r: 12, colour: '#FFE0A0' }); if (!nar) { L.push({ at: [-0.92, -1.2, 1.80], text: 'cell A, untouched', side: 't' }, { at: [0.92, -1.2, 1.80], text: 'cell B, yours', side: 't' }); }
      const a = M.A.o2, b = M.B.o2, r = b / Math.max(1e-6, a); return [L, S.ta <= 1 ? 'You are inside a hummingbird’s flight muscle, between two cells' : !S.over ? 'Cell A is using ' + fx(a, 2) + ' mL of oxygen a minute, cell B ' + fx(b, 2) : r < 0.1 ? 'Without enough mitochondria, cell B uses hardly any oxygen: ' + fx(b, 2) + ' against ' + fx(a, 2) : r < 0.9 ? 'Cell B uses ' + f0(r * 100) + ' % as much oxygen as cell A' : 'Both cells use oxygen at the same speed: ' + fx(a, 2) + ' mL a minute', '10,000 times life size · ropes that pull, and sausage-shaped mitochondria · blue dots oxygen, pale sugar, orange carbon dioxide · oxygen for each cm³ of muscle'];
    },
    jars: (S, g, G, nar) => {
      const p = S.p, J = S.j, L = [], on = S.ta > 0.5; THINGS.forEach((k, i) => { const a = trayAt(i); G.handle(g, S, [a[0], a[1], 0.075], 'thing' + i, { r: nar ? 10 : 12 }); }); G.handle(g, S, [LAMPR[0], LAMPR[1], lerp(LAMPR[2], LAMPR[3], p.lamp / 100)], 'jlamp');
      JX.forEach((x, i) => L.push({ at: [x, -0.05, 0.50], text: 'jar ' + (i + 1) + ': ' + TNAME[i ? p.jar2 : p.jar1], sub: p.view === 'heat' && on ? tenths(J[i + 1].skin) + ' °C' : i ? 'in the dark' : p.lamp ? 'lamp at ' + p.lamp + ' %' : 'in the dark', side: 't', colour: i ? '#CFE0FF' : '#FFE9B8' })); if (!nar) L.push({ at: [LAMPR[0], LAMPR[1], lerp(LAMPR[2], LAMPR[3], p.lamp / 100)], text: 'lamp ' + p.lamp + ' %', side: 'r', r: 12, colour: '#FFE0A0' });
      const say = i => { const c = J[i].co2; return Math.abs(c) < 2 ? 'nothing' : (c > 0 ? 'gives out ' : 'takes in ') + f0(Math.abs(c)) + ' mL of CO₂'; }; return [L, !on ? 'Two jars, fresh air through both. Drop in anything alive' : 'Each hour, jar 1 ' + say(1).replace('nothing', 'changes nothing') + '; jar 2 ' + say(2).replace('nothing', 'changes nothing'), 'the meters show what the air gains (+) or loses (−) in an hour · one hour passes in 16 seconds · room at ' + p.T + ' °C · the round lenses show cells, magnified' + (p.lamp > 0 && p.jar1 === 'plant' ? ' · in light a plant does both; the bigger one shows' : '')];
    },
    pull: (S, g, G, nar) => {
      const p = S.p, P = S.pl, L = [], all = P.parted >= P.links.length; let ring = -1; if (S.ta > 0 && !all) { P.el.forEach((e, i) => { const w = P.links.some(l => l.whole && (l.a === i || l.b === i)); if (!w) return; if (ring < 0 && e === 'H') { ring = i; return; } const q = G.at(S, S.X[i]); if (q.ok) g.handle(q.x, q.y, 9, 'at' + i); }); if (ring < 0) ring = P.el.findIndex((e, i) => P.links.some(l => l.whole && (l.a === i || l.b === i))); if (ring >= 0) G.handle(g, S, S.X[ring], 'at' + ring, { r: 14 + 3 * Math.sin(S.ta * 5) }); if (!S.do) pill(g, S.manual ? 'pull the rest for me' : 'pull them for me'); } if (!P.parted) G.handle(g, S, [-0.09, -0.02, 0.585], 'po2');
      if (!P.parted) L.push({ at: [-0.44, 0, 0.53], text: 'one sugar', sub: 'C₆H₁₂O₆', side: 't', colour: SUG }, { at: [-0.09, -0.02, 0.585], text: p.po2 + ' O₂', side: 'r', r: 12, colour: '#9CCBFF' }); else if (all && !P.joined) L.push({ at: [-0.36, 0, 0.55], text: 'loose atoms', side: 't' }); if (P.made.co2 + P.made.water) L.push({ at: [0.17, 0, 0.55], text: P.made.co2 + ' CO₂', side: 't', colour: '#FFC48A' }, { at: [0.35, 0, 0.55], text: P.made.water + ' water', side: 't', colour: '#9CCBFF' });
      if (!nar) L.push({ at: [TW.x, 0, wz(S.show) + 0.03], text: 'energy you have', side: 'b', colour: '#FFE0A0' }, { at: [TW.x + 2 * TW.dx, 0, 2 * wz(0) - wz(S.show) + 0.06], text: 'energy stored', sub: 'in how the atoms are arranged', side: 'l', colour: '#A9C8F4' });
      const e = Math.round(P.weight), done = all && (!p.join || P.joined >= P.joins.length), left = P.left; return [L, S.ta <= 0 ? 'One sugar and ' + p.po2 + ' oxygen molecules. The weight hangs at its mark' : !P.parted ? 'Pull an atom off, and watch the weight' : !all ? 'Pulling costs energy: ' + f0(P.spent) + ' units spent so far' : !p.join ? 'All apart: it cost ' + f0(P.spent) + ' units, and nothing has come back' : !done ? 'Atoms joining give energy out: ' + f0(P.gained) + ' of the ' + f0(P.spent) + ' units are back' : e > 2 ? 'Joining gave ' + f0(P.gained) + ', pulling cost ' + f0(P.spent) + ': ' + e + ' units to spare' : 'Joining gave ' + f0(P.gained) + ', pulling cost ' + f0(P.spent) + ': ' + f0(-e) + ' units short' + (left.C ? ', with ' + left.C + ' carbon left over' : ''), 'average bond values · one cord joins the two weights, so their total never changes · a cell swaps atoms in many small steps and never pulls a whole sugar apart'];
    },
    burn: (S, g, G, nar) => {
      const p = S.p, B = S.bn, L = [], tS = s => s < 90 ? f0(s) + ' s' : s < 5400 ? f0(s / 60) + ' min' : tenths(s / 3600) + ' hours'; G.handle(g, S, [SCOOP[0] - 0.40 + 0.80 * p.grams / 100, SCOOP[1], SCOOP[2]], 'grams'); G.handle(g, S, [lerp(BIKER[0], BIKER[2] - 0.55, p.bike / 100), BIKER[1], BIKER[3]], 'bike');
      L.push({ at: [-1.45, -0.36, 1.45], text: 'in a flame', sub: 'clock: ' + tS(B.flame.t), side: 't', colour: '#FFD0A0' }, { at: [0.95, -0.7, 2.02], text: 'in a body', sub: 'clock: ' + tS(B.body.t), side: 't', colour: '#FFD0A0' }, { at: [SCOOP[0] - 0.40 + 0.80 * p.grams / 100, SCOOP[1], SCOOP[2]], text: p.grams + ' g of ' + FNAME[p.food], side: 't', r: 12 }, { at: [lerp(BIKER[0], BIKER[2] - 0.55, p.bike / 100), BIKER[1], BIKER[3]], text: 'bike ' + p.bike + ' W', side: 'b', r: 12, colour: '#FFE0A0' }); if (!nar && p.bike > 0) L.push({ at: [2.20, -0.45, 0.72], text: 'lamp: ' + f0(B.body.lamp) + ' kJ', side: 't', colour: '#FFE0A0' });
      const a = B.flame.kJ, b = B.body.kJ, r = a / Math.max(1, b); return [L, S.ta <= 1 ? 'The same food on both sides: ' + p.grams + ' g of ' + FNAME[p.food] : !S.over ? 'The flame has given out ' + f0(a) + ' kJ in ' + tS(B.flame.t) + ', the body ' + f0(b) + ' kJ in ' + tS(B.body.t) : Math.abs(r - 1) < 0.05 ? 'The same energy from both: ' + f0(a) + ' kJ. The flame took ' + tS(B.flame.t) + ', the body ' + tS(B.body.t) : 'The flame got ' + f0(a) + ' kJ, the body ' + f0(b) + ' kJ: some leaves in urine, unfinished', 'a glass furnace full of oxygen · a copper room whose cooling water catches all the body’s heat, as Atwater built in the 1890s · each side has its own clock'];
    },
    flight: (S, g, G, nar) => {
      const p = S.p, F = S.fl, L = [], N = lensOf(Object.assign(fp(p), { o2: S.o })), need = N.need || Math.ceil(o2Need(FUELS[p.fuel])), full = S.o >= need, left = [N.left.C ? N.left.C + ' C' : null, N.left.H ? N.left.H + ' H' : null, N.left.N ? N.left.N + ' N' : null, N.left.O ? N.left.O + ' O' : null].filter(Boolean).join(', '); if (F.t <= 0) G.handle(g, S, [lerp(ORACK[0], ORACK[1], S.o / 30), ORACK[2], ORACK[3] + 0.02], 'lo2', { r: full ? 13 : 14 + 3 * Math.sin(S.ta * 5) }); if (S.ta > 1 && !full && !S.do) pill(g, 'let it in for me'); G.handle(g, S, [lerp(FUELR[0], FUELR[1], p.fgrams / 300), FUELR[2], FUELR[3] + 0.02], 'fgrams');
      L.push({ at: [lerp(ORACK[0], ORACK[1], S.o / 30), ORACK[2], ORACK[3] + 0.02], text: S.o + ' O₂', side: 't', r: 12, colour: '#9CCBFF' }, { at: [lerp(FUELR[0], FUELR[1], p.fgrams / 300), FUELR[2], FUELR[3] + 0.02], text: f0(p.fgrams) + ' g of ' + FUELN[p.fuel], side: 't', r: 12, colour: '#FFE0A0' }); if (S.o === 0) L.push({ at: [LENS[0], LENS[1], LENS[2] + 0.48], text: FORM[p.fuel], sub: 'one molecule of the ' + FUELN[p.fuel], side: 'b', colour: SUG }); else L.push({ at: [LENS[0] + 0.05, LENS[1], LENS[2] - 0.60], text: N.co2 + ' CO₂, ' + N.water + ' water', sub: left ? 'left over: ' + left : 'no atom left over', side: 'b', colour: '#FFD9B0' }); if (!nar) L.push({ at: [0.95, 0.1, 1.55], text: 'bar-tailed godwit', side: 't' });
      return [L, S.ta <= 0 ? 'A godwit is about to cross the Pacific on the ' + FUELN[p.fuel] + ' in its body' : F.home ? 'Tasmania: ' + f0(F.km) + ' km in ' + f0(F.t / 24) + ' days, on ' + f0(F.used) + ' g of ' + FUELN[p.fuel] : F.down ? 'The fuel is gone after ' + f0(F.km) + ' km, and Tasmania is at 13,560' : F.t > 0 ? 'Day ' + (Math.floor(F.t / 24) + 1) + ': ' + f0(F.km) + ' km without landing' : full ? (left ? 'All it can make: ' + N.co2 + ' CO₂ and ' + N.water + ' water, with ' + left + ' left over' : 'With ' + S.o + ' O₂ nothing is left over: ' + N.co2 + ' CO₂ and ' + N.water + ' water') : 'Let oxygen in until no atom is left over', 'a real flight: godwit 234684, Alaska to Tasmania, October 2022, 13,560 km in 11 days · under the lens one molecule, 100 million times life size'];
    }
  };
  const PAINT = { bear: drawBear, muscle: drawMuscle, jars: drawJars, pull: drawPull, burn: drawBurn, flight: drawFlight };
  function drawStage(S, g) { const G = window.GL3; PAINT[S.p.setup](S, g); const [L, line, sub] = JOBS[S.p.setup](S, g, G, g.w < 640); G.labels(g, S, L.filter(Boolean)); kit().header(g, line, sub); }

  /* the gold rings */
  function pick(S, e, o, u, v) { const G = window.GL3, P = (a, b) => G.at(S, [0, 1, 2].map(i => o[i] + a * u[i] + b * v[i])); let a = 0, b = 0; for (let k = 0; k < 5; k++) { const q = P(a, b), h = 0.01, qa = P(a + h, b), qb = P(a, b + h), m = [(qa.x - q.x) / h, (qb.x - q.x) / h, (qa.y - q.y) / h, (qb.y - q.y) / h], D = m[0] * m[3] - m[1] * m[2] || 1e-9, dx = e.x - q.x, dy = e.y - q.y; a += (dx * m[3] - dy * m[1]) / D; b += (dy * m[0] - dx * m[2]) / D; } return [a, b]; }
  function along(S, a, b, e) { const G = window.GL3, p = G.at(S, a), q = G.at(S, b), dx = q.x - p.x, dy = q.y - p.y; return clamp(((e.x - p.x) * dx + (e.y - p.y) * dy) / Math.max(1, dx * dx + dy * dy), 0, 1); }
  const scalePlate = (K, w, h, o, n, max, title) => { const s = K.screen(w, h, Object.assign({ lit: false, clear: true, px: 1024 }, o)); s.paint('p', (x, W, H) => { x.fillStyle = '#EDE9DF'; x.beginPath(); x.roundRect(0, 0, W, H, H * 0.12); x.fill(); x.fillStyle = '#232B36'; x.textAlign = 'center'; x.textBaseline = 'middle'; const mx = W * 0.05; for (let i = 0; i <= n; i++) { const u = mx + (W - 2 * mx) * i / n; x.fillRect(u - 2.5, 0, 5, H * 0.24); if (i < n) for (let k = 1; k < 5; k++) x.fillRect(u + (W - 2 * mx) / n * k / 5 - 1.2, 0, 2.4, H * 0.14); x.font = '700 ' + H * 0.30 + 'px "IBM Plex Sans",sans-serif'; x.fillText(String(max * i / n), clamp(u, mx * 0.9, W - mx * 0.9), H * 0.40); } x.font = '600 ' + H * 0.28 + 'px "IBM Plex Sans",sans-serif'; x.fillText(title, W / 2, H * 0.77, W * 0.95); }); return s; };
  /* a button on the stage for a student who would rather watch */
  function pill(g, text) { const x = g.ctx, nar = g.w < 640; x.save(); x.font = '600 ' + (nar ? 11 : 12.5) + 'px "IBM Plex Sans",sans-serif'; const w = x.measureText(text).width + 24, h = 26, X = g.w - w - 12, Y = (kit().HDR || 52) + 8; x.fillStyle = 'rgba(9,13,23,.86)'; x.strokeStyle = '#FFD36B'; x.lineWidth = 1.4; x.beginPath(); x.roundRect(X, Y, w, h, 13); x.fill(); x.stroke(); x.fillStyle = '#FFE3A0'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, X + w / 2, Y + h / 2 + 0.5); x.restore(); for (let u = 13; u < w; u += 22) g.handle(X + Math.min(u, w - 13), Y + h / 2, 14, 'auto'); }
  function onDrag(S, e) {
    const p = S.p, set = (k, v) => { if (p[k] !== v) { p[k] = v; setup(S); } };
    if (e.phase === 'start') { const PD = PREDICT[p.setup]; if (!S.fz && PD) S.dz = Object.assign({ k: p.setup }, snap(PD.raw, S)); if (e.id === 'auto') { S.do = true; return; } S.acc = 0; S.v0 = Object.assign({}, p); S.held = -1; S.pull = true; S.idle = 0; if (/^at\d/.test(e.id)) { S.held = +e.id.slice(2); S.x0 = S.X[S.held].slice(); } if (/^thing/.test(e.id)) S.carry = THINGS[+e.id.slice(5)]; return; }
    if (e.phase === 'end') { S.dz = null; S.pull = false; S.held = -1; S.idle = 0; if (S.carry) { const a = JX.map(x => window.GL3.at(S, [x, 0, 0.2])), d = a.map(q => Math.hypot(q.x - e.x, q.y - e.y)), k = d[0] < d[1] ? 0 : 1, c = S.carry; S.carry = null; if (d[k] < 130) set(k ? 'jar2' : 'jar1', c); } return; }
    if (e.phase !== 'move') return;
    if (e.id === 'fat') { S.acc += e.dx - e.dy; set('fat', clamp(Math.round(S.v0.fat + S.acc * 0.18), 0, 40)); }
    if (e.id === 'hole') { S.acc += e.dx; set('hole', clamp(Math.round((S.v0.hole + S.acc * 0.9) / 5) * 5, 0, 100)); }
    if (e.id === 'mito') p.mito = clamp(Math.round(along(S, [1.76, -1.05, 0.35], [1.76, -1.05, 1.62], e) * 50), 0, 50);
    if (e.id === 'wing') p.wing = clamp(Math.round(along(S, [LEVR[0], LEVR[1], LEVR[2]], [LEVR[0], LEVR[1], LEVR[3]], e) * 24) * 5, 0, 120);
    if (e.id === 'jlamp') set('lamp', Math.round(along(S, [LAMPR[0], LAMPR[1], LAMPR[2]], [LAMPR[0], LAMPR[1], LAMPR[3]], e) * 20) * 5);
    if (S.held >= 0 && S.pl) { const [a, b] = pick(S, e, [0, -0.02, 0], [1, 0, 0], [0, 0, 1]), X = S.X[S.held]; const d = Math.hypot(a - S.x0[0], b - S.x0[2]); if (d < 0.05) { X[0] = lerp(S.x0[0], a, 0.35); X[2] = lerp(S.x0[2], b, 0.35); } else { if (S.pl.links.some(l => l.whole && (l.a === S.held || l.b === S.held))) { const l = S.pl.links.find(q => q.whole && (q.a === S.held || q.b === S.held)); pullAtom(S.pl, S.held); S.flash = { l, t: S.ta, d: -1 }; S.manual++; } X[0] = a; X[1] = -0.02; X[2] = b; } S.idle = 0; }
    if (e.id === 'po2') { S.acc += e.dx - e.dy; set('po2', clamp(Math.round(S.v0.po2 + S.acc / 16), 0, 8)); }
    if (e.id === 'grams') set('grams', clamp(Math.round(along(S, [SCOOP[0] - 0.40, SCOOP[1], SCOOP[2]], [SCOOP[0] + 0.40, SCOOP[1], SCOOP[2]], e) * 20) * 5, 20, 100));
    if (e.id === 'bike') set('bike', Math.round(along(S, [BIKER[0], BIKER[1], BIKER[3]], [BIKER[2] - 0.55, BIKER[1], BIKER[3]], e) * 20) * 5);
    if (e.id === 'lo2') { S.o = Math.round(along(S, [ORACK[0], ORACK[2], ORACK[3]], [ORACK[1], ORACK[2], ORACK[3]], e) * 30); S.lens = null; S.idle = 0; S.rest = 0; S.told = false; }
    if (e.id === 'fgrams') set('fgrams', Math.round(along(S, [FUELR[0], FUELR[2], FUELR[3]], [FUELR[1], FUELR[2], FUELR[3]], e) * 30) * 10);
  }
  function onPointer(S, x, y, down, type) { if (type === 'pointerdown' && kit()) kit().chipHit(S, x, y); }

  /* ============================================================
     THE GRAPHS
     ============================================================ */
  const dots = (P, R, c) => R.forEach(q => P.dot(q[0], q[1], 5, c, '#0B0F18')), whole = (S, R) => R.length >= 3 || S.p.curve;
  const wait = (P, x, y, t) => P.tag(x, y, t, '#A9B6D3', 'left', 0), CV = {}, keep = (k, f) => CV[k] || (CV[k] = f());
  const lines = (g, S, keys, o) => { const K = kit(), H = S.hist, all = H.flatMap(q => keys.map((k, i) => q[i + 1])), hi = Math.max(o.ym || 1, ...all) * 1.12, lo = Math.min(o.y0 || 0, ...all) * 1.12, Kk = K.plotKey(g, keys.map(k => ({ c: k[0], label: k[1] }))), P = g.Plot({ xmin: 0, xmax: o.xm, ymin: lo, ymax: hi, pad: { t: Kk.t }, xlabel: o.x, ylabel: o.y, xfmt: v => fx(v, o.xd || 0), yfmt: v => fx(v, hi - lo < 6 ? 1 : 0) }).frame(); P.clip(() => { if (lo < 0) P.hline(0, 'rgba(201,212,234,.5)', [3, 3]); keys.forEach((k, i) => P.line(H.map(q => [q[0], q[i + 1]]), k[0], 2.6)); }); Kk.draw(P); };
  function plot1(S, g) {
    const p = S.p;
    if (p.setup === 'bear') return lines(g, S, [['#F2C14E', 'fat used'], [O2, 'oxygen in'], [CO2, 'CO₂ out'], ['#7FB6FF', 'water out']], { xm: p.months, x: 'months in the den', y: 'kilograms', ym: 2 });
    if (p.setup === 'muscle') return lines(g, S, [['#FFD36B', 'cell A'], ['#7CC7FF', 'cell B']], { xm: Math.max(12, S.ta), x: 'seconds', y: 'mL of oxygen a minute', ym: 1 });
    if (p.setup === 'jars') return lines(g, S, [['#FFD36B', 'jar 1: CO₂ given out'], ['#7CC7FF', 'jar 2: CO₂ given out']], { xm: 60, x: 'minutes', y: 'mL so far', ym: 5 });
    if (p.setup === 'pull') return lines(g, S, [['#FFC56B', 'energy you have, units']], { xm: Math.max(14, S.ta), x: 'seconds', y: 'units', ym: 10, y0: -10 });
    if (p.setup === 'burn') return lines(g, S, [['#FF8A5A', 'flame'], ['#FFD36B', 'body']], { xm: 22, x: 'seconds of watching (each side has its own clock)', y: 'kJ given out', ym: 100 });
    return lines(g, S, [['#FFD25A', 'distance flown']], { xm: 11.2, x: 'days', y: 'kilometres', ym: 13560 });
  }
  function bars(g, B, o) { const K = kit(), hi = Math.max(o.ym || 1, ...B.map(b => b[1])) * 1.2, lo = Math.min(0, ...B.map(b => b[1])) * 1.2, Kk = K.plotKey(g, [{ c: B[0][2], box: true, label: o.key }]), P = g.Plot({ xmin: -0.6, xmax: B.length - 0.4, ymin: lo, ymax: hi, pad: { t: Kk.t }, xticks: B.map((b, i) => i), xfmt: v => B[v] ? B[v][0] : '', ylabel: o.y, yfmt: v => fx(v, hi - lo < 6 ? 1 : 0) }).frame(); P.clip(() => { if (o.hide) return wait(P, -0.3, hi * 0.5, o.hide); B.forEach((b, i) => { P.bar(i, b[1], 0.32, 0, b[2]); P.tag(i, Math.max(0, b[1]), fx(b[1], o.d || 0), '#E7EDFB', 'left', -10); }); }); Kk.draw(P); }
  function plot2(S, g) {
    const p = S.p, K = kit();
    if (p.setup === 'bear') { const B = S.b; return bars(g, [['in: fat', B.fat, '#F2C14E'], ['in: oxygen', B.o2, O2], ['out: CO₂', B.co2, CO2], ['out: water', B.water, WAT]], { key: 'in = out', y: 'kilograms', d: 1, ym: 5, hide: S.over ? null : 'shows when the winter is over' }); }
    if (p.setup === 'muscle') { const R = ownRuns(S, 'm' + [p.wing, p.mo2, p.msugar]), full = whole(S, R), C = full ? keep('m' + [p.wing, p.mo2, p.msugar], () => { const o = []; for (let m = 0; m <= 50; m++) o.push([m, muscleB(Object.assign(mp(p), { mito: m })).o2]); return o; }) : [], Kk = K.plotKey(g, [{ c: '#FFFFFF', dot: true, label: 'your readings of cell B' }].concat(full ? [{ c: '#FFC59A', label: 'every share' }] : [])), P = g.Plot({ xmin: 0, xmax: 50, ymin: 0, ymax: 3.8, pad: { t: Kk.t }, xlabel: 'mitochondria, % of the cell', ylabel: 'mL a minute', xfmt: v => fx(v, 0), yfmt: v => fx(v, 1) }).frame(); P.clip(() => { if (!R.length && !full) return wait(P, 5, 1.9, 'your readings appear here'); if (full) P.line(C, '#FFC59A', 2.6); dots(P, R.slice(-14), '#FFFFFF'); }); Kk.draw(P); return; }
    if (p.setup === 'jars') return bars(g, THINGS.map(k => [TNAME[k].replace('philodendron ', '').replace('leafy ', ''), jarRate(k, 0, p.T, k === 'flower' ? 40 : p.T).o2, O2]), { key: 'oxygen used in the dark, mL an hour', y: 'mL an hour', ym: 50, hide: S.over ? null : 'shows after the hour' });
    if (p.setup === 'pull') { const R = ownRuns(S, 'pull'), full = whole(S, R), C = full ? [0, 1, 2, 3, 4, 5, 6].map(n => [n, pullNet({ o2: n, join: true })]) : [], Kk = K.plotKey(g, [{ c: '#FFFFFF', dot: true, label: 'your runs, after joining' }].concat(full ? [{ c: '#FFC56B', label: 'every number of O₂' }] : [])), P = g.Plot({ xmin: -0.3, xmax: 6.3, ymin: -45, ymax: 40, pad: { t: Kk.t }, xlabel: 'O₂ molecules for one sugar', ylabel: 'units to spare', xticks: [0, 1, 2, 3, 4, 5, 6], xfmt: v => fx(v, 0), yfmt: v => fx(v, 0) }).frame(); P.clip(() => { P.hline(0, 'rgba(201,212,234,.5)', [3, 3]); if (!R.length && !full) return wait(P, 0.2, 14, 'let the atoms join, and a dot appears'); if (full) P.line(C, '#FFC56B', 2.2); dots(P, R, '#FFFFFF'); }); Kk.draw(P); return; }
    if (p.setup === 'burn') { const B = S.bn, q = burnPlan(np(p)); return bars(g, [['flame: heat', B.flame.heat, '#FF8A5A'], ['body: heat', B.body.heat, '#FFD36B'], ['body: lamp', B.body.lamp, '#FFF0B8']], { key: 'where the energy went, kJ', y: 'kJ', ym: 100 }); }
    { const R = ownRuns(S, 'fly' + p.fgrams), full = whole(S, R); return bars(g, ['sugar', 'fat', 'vinegar', 'protein'].map((k, i) => { const q = R.find(d => d[0] === i); return [k, full ? flightRange({ fuel: k, grams: p.fgrams }) : q ? q[1] : 0, q ? '#FFD25A' : 'rgba(255,210,90,.45)']; }), { key: 'how far ' + f0(p.fgrams) + ' g took the bird, km', y: 'km', ym: 1000, hide: R.length || full ? null : 'each flight you finish adds a bar' }); }
  }

  /* ============================================================
     READOUTS, THE IDEA IN WORDS, THE EQUATION
     ============================================================ */
  function readouts(S) {
    const p = S.p;
    if (p.setup === 'bear') { const B = S.b; return [{ label: 'Fat used', value: tenths(B.fat), unit: 'kg', flag: 'accent' }, { label: 'Oxygen taken in', value: tenths(B.o2), unit: 'kg' }, { label: 'Carbon dioxide given out', value: tenths(B.co2), unit: 'kg', flag: 'accent' }, { label: 'Water given out', value: tenths(B.water), unit: 'kg', flag: 'accent' }, { label: 'Bear on the scale', value: tenths(B.scale), unit: 'kg', hint: 'at the start ' + f0(B.start) + ' kg' }, { label: 'Warmth given out', value: f0(B.watts), unit: 'W', hint: 'warmth weighs nothing' }, { label: 'CO₂ in the den', value: fx(B.denCO2, 1), unit: '%', flag: B.denCO2 > 3 ? 'warn' : null }]; }
    if (p.setup === 'muscle') { const M = S.m, B = M.B; return [{ label: 'Cell A uses', value: fx(M.A.o2, 2), unit: 'mL of oxygen a minute' }, { label: 'Cell B uses', value: fx(B.o2, 2), unit: 'mL of oxygen a minute', flag: 'accent' }, { label: 'Cell B gives out', value: fx(B.co2, 2), unit: 'mL of CO₂ a minute' }, { label: 'Its wing power', value: f0(B.wing * 100), unit: '% of hovering', flag: B.wing < 0.98 * Math.min(1, p.wing / 100) ? 'warn' : null }, { label: 'Ropes in cell B', value: f0(B.ropes), unit: '% of the cell' }, { label: 'What holds it back', value: S.over ? { none: 'nothing', mito: 'mitochondria', o2: 'oxygen', sugar: 'sugar', ropes: 'too few ropes' }[B.short] : '?', unit: '' }]; }
    if (p.setup === 'jars') { const J = S.j, on = S.ta > 0.5, sg = v => on ? (v > 0.05 ? '+' : v < -0.05 ? '−' : '') + fx(Math.abs(v), 0) : '0'; return [{ label: 'Jar 1: CO₂ in the air', value: sg(J[1].co2), unit: 'mL an hour', flag: 'accent' }, { label: 'Jar 1: oxygen in the air', value: sg(-J[1].o2), unit: 'mL an hour' }, { label: 'Jar 2: CO₂ in the air', value: sg(J[2].co2), unit: 'mL an hour', flag: 'accent' }, { label: 'Jar 2: oxygen in the air', value: sg(-J[2].o2), unit: 'mL an hour' }, { label: 'Surface, jar 1', value: on ? tenths(J[1].skin) : '?', unit: '°C', hint: 'room ' + p.T + ' °C' }, { label: 'Surface, jar 2', value: on ? tenths(J[2].skin) : '?', unit: '°C' }]; }
    if (p.setup === 'pull') { const P = S.pl, c = pullCount(P); return [{ label: 'Spent pulling apart', value: f0(P.spent), unit: 'units' }, { label: 'Given out by joining', value: f0(P.gained), unit: 'units' }, { label: 'Energy you have', value: (P.weight > 0.5 ? '+' : P.weight < -0.5 ? '−' : '') + f0(Math.abs(P.weight)), unit: 'units', flag: 'accent', hint: 'counted from the start mark' }, { label: 'Atoms before', value: String(c.before.C + c.before.H + c.before.O), unit: '' }, { label: 'Atoms now', value: String(c.after.C + c.after.H + c.after.O), unit: '', hint: 'never changes' }, { label: 'Made', value: P.made.co2 + ' CO₂, ' + P.made.water, unit: 'water' }]; }
    if (p.setup === 'burn') { const B = S.bn; return [{ label: 'Flame: energy given out', value: f0(B.flame.kJ), unit: 'kJ', flag: 'accent' }, { label: 'Body: energy given out', value: f0(B.body.kJ), unit: 'kJ', flag: 'accent', hint: 'heat ' + f0(B.body.heat) + ' + lamp ' + f0(B.body.lamp) }, { label: 'Flame: CO₂ and water', value: f0(B.flame.co2) + ' and ' + f0(B.flame.water), unit: 'g' }, { label: 'Body: CO₂ and water', value: f0(B.body.co2) + ' and ' + f0(B.body.water), unit: 'g', hint: B.body.urine > 1 ? 'and ' + f0(B.body.urea) + ' g of urea in urine' : null }, { label: 'Flame', value: f0(B.flame.T), unit: '°C' }, { label: 'Body', value: '37', unit: '°C' }]; }
    const F = S.fl, N = lensOf(Object.assign(fp(p), { o2: S.o })); return [{ label: 'O₂ under the lens', value: String(S.o), unit: '' }, { label: 'One molecule makes', value: S.o ? N.co2 + ' CO₂, ' + N.water : '?', unit: S.o ? 'water' : '', flag: 'accent' }, { label: 'Atoms left over', value: String(N.left.C + N.left.H + N.left.N + N.left.O), unit: '', flag: N.whole ? null : 'warn' }, { label: 'Distance flown', value: f0(F.km), unit: 'km', flag: 'accent' }, { label: 'Fuel used', value: f0(F.used), unit: 'g' }, { label: 'Water made in its body', value: f0(F.water), unit: 'g', hint: 'it drinks nothing on the way' }];
  }
  const PLAIN = {
    bear: 'Food + oxygen → carbon dioxide + water, and energy is given out. The kilograms in equal the kilograms out. This is cellular respiration.',
    muscle: 'Oxygen and sugar pass through the blood and the cell. They are used up in the mitochondria, and carbon dioxide and water come out of them.',
    jars: 'Every living thing respires, day and night: oxygen in, carbon dioxide out, warmth given out. A plant in light also does the opposite, faster.',
    pull: 'Pulling atoms apart costs energy. Atoms joining give energy out. Food and oxygen give us energy because joining into carbon dioxide and water gives out more than the pulling cost.',
    burn: 'The same food, the same oxygen, the same products: the same energy, in a flame or in a body. Only the speed and the steps differ.',
    flight: 'One rule for any food made of C, H and O: each C makes one CO₂, each pair of H makes one water. Add oxygen until no atom is left over.'
  };
  function equation(S) {
    const p = S.p;
    if (p.setup === 'bear') { const B = S.b; return 'C<sub>55</sub>H<sub>104</sub>O<sub>6</sub> + 78 O<sub>2</sub> → 55 CO<sub>2</sub> + 52 H<sub>2</sub>O: ' + tenths(B.fat) + ' + ' + tenths(B.o2) + ' = ' + tenths(B.co2) + ' + ' + tenths(B.water) + ' = <b>' + tenths(B.co2 + B.water) + ' kg</b>'; }
    if (p.setup === 'muscle') { const b = muscleB(mp(p)); return 'oxygen use = least of (need of the wings, what ' + f0(p.mito) + ' % mitochondria can do, what the blood brings) = <b>' + fx(b.o2, 2) + ' mL/min per cm³</b>'; }
    if (p.setup === 'jars') { const j = S.j[1]; return 'jar 1: used − made = ' + f0(j.uses) + ' − ' + f0(j.makes) + ' = <b>' + f0(j.o2) + ' mL of O<sub>2</sub> an hour</b> · 20.4 J given out for each mL used'; }
    if (p.setup === 'pull') return 'C<sub>6</sub>H<sub>12</sub>O<sub>6</sub> + 6 O<sub>2</sub> → 6 CO<sub>2</sub> + 6 H<sub>2</sub>O: joined − pulled = ' + tenths(S.pl.gained) + ' − ' + tenths(S.pl.spent) + ' = <b>' + tenths(S.pl.weight) + ' units</b> (1 unit = 100 kJ/mol; measured +28.0)';
    if (p.setup === 'burn') { const q = burnPlan(np(p)); return p.grams + ' g × ' + tenths(q.flame.kJ / p.grams) + ' kJ/g = <b>' + f0(q.flame.kJ) + ' kJ</b> in the flame; body: heat ' + f0(q.body.heat) + ' + lamp ' + f0(q.body.lamp) + ' = <b>' + f0(q.body.kJ) + ' kJ</b>'; }
    const f = lensOf(fp(p)).formula; return f.N ? 'C<sub>3</sub>H<sub>7</sub>NO<sub>2</sub> + 3 O<sub>2</sub> → 3 CO<sub>2</sub> + 3 H<sub>2</sub>O + H + N: <b>nitrogen is left over</b>; the body sends it out as urea' : 'O<sub>2</sub> needed = (2C + H/2 − O) ÷ 2 = (' + 2 * f.C + ' + ' + f.H / 2 + ' − ' + f.O + ') ÷ 2 = <b>' + (2 * f.C + f.H / 2 - f.O) / 2 + '</b>';
  }
  const EQ_NOTE = S => ({
    bear: 'Black bears asleep in Alaska slowed to about a quarter of their resting rate while staying at 30 to 36 °C (Tøien and others, 2011). This bear runs at one steady rate and uses only fat; real bears also use a little protein and vary. Much of the water stays in the body for a while: it is how the bear drinks. The den’s air changes and the stale limits are estimates.',
    muscle: 'Mitochondria fill about 35 % of a hummingbird’s flight muscle (Suarez and others, 1991). Nobody can net them out of a living cell: in 1949 Kennedy and Lehninger broke cells open, tested the parts, and found the mitochondria did the work. The first step on sugar happens in the cell fluid and gives a little energy without oxygen, far too little to hover. The room taken from the ropes is an estimate.',
    jars: 'Rates are typical published ones: a 30 g mouse, 200 g of sprouting peas, a 124 g Philodendron flower that holds itself at 37 to 44 °C for a day or two when it opens (Seymour and others, 1983), and an estimated leafy plant with 0.1 m² of leaves. In light a plant does both; the meters show the larger one winning.',
    pull: 'The numbers are average bond values, so they come out at 27.8 against 28.0 measured. With fewer than 6 O₂ real atoms would find other partners. “Energy stored” means stored in the whole arrangement of food and oxygen, not in any one bond.',
    burn: 'From the 1890s Atwater, Rosa and Benedict shut volunteers in a copper room and measured all the heat they gave out: over all their experiments it matched the food to better than one part in a thousand. The flame’s heat and speed are typical values. A body mixes new food with its stores; we count when an equal amount has been used up.',
    flight: 'The fat piece is palmitic acid, one real part of a fat. Vinegar, sugar and the protein piece are for comparing: no bird crosses an ocean on them. The energy for each kilometre is an estimate, set so that 250 g of fat covers the flight of 2022.'
  })[S.p.setup];

  /* ============================================================
     PREDICT FIRST
     ============================================================ */
  const PREDICT = {
    bear: { ask: S => 'A ' + (75 + S.p.fat) + ' kg bear, ' + S.p.fat + ' kg of it spare fat, ' + (S.p.body === 'sleep' ? 'sleeps' : 'lies awake') + ' in its den for ' + S.p.months + ' months without food. The air hole is ' + (S.p.hole ? S.p.hole + ' % open' : 'shut') + '. When it comes out, where has most of the used-up fat gone?', options: [{ v: 'warmth', label: 'It turned into warmth' }, { v: 'gases', label: 'It left as carbon dioxide and water' }, { v: 'droppings', label: 'Into droppings in the den' }, { v: 'nowhere', label: 'Nowhere: hardly any was used' }], about: S => [S.p.fat, S.p.hole, S.p.body, S.p.months].join(), answer: S => bearAnswer(bp(S.p)), done: S => S.over, why: S => { const B = S.b; return bearAnswer(bp(S.p)) === 'nowhere' ? 'The bear left after only ' + monthSay(B.t) + ', so it had used less than half a kilogram.' : 'Every kilogram is accounted for: ' + tenths(B.fat) + ' kg of fat and ' + tenths(B.o2) + ' kg of oxygen went in, ' + tenths(B.co2) + ' kg of carbon dioxide and ' + tenths(B.water) + ' kg of water came out. Warmth came out too, but it weighs nothing. This is <b>cellular respiration</b>.'; } },
    muscle: { ask: S => 'Mitochondria fill 35 % of cell A' + (S.p.mito === 0 ? '. All of them have been lifted out of cell B. ' : ' and ' + S.p.mito + ' % of cell B. ') + 'The wings are asked for ' + (S.p.wing === 0 ? 'no power' : S.p.wing + ' % of hovering power') + (S.p.mo2 === 100 && S.p.msugar === 100 ? ', with plenty of sugar and oxygen' : ', and B’s blood brings ' + S.p.mo2 + ' % of the oxygen and ' + S.p.msugar + ' % of the sugar') + '. Compared with cell A, cell B will use oxygen…', options: [{ v: 'faster', label: 'Faster' }, { v: 'same', label: 'At the same speed' }, { v: 'slower', label: 'Clearly slower, but still a lot' }, { v: 'none', label: 'Hardly at all' }], about: S => [S.p.mito, S.p.wing, S.p.mo2, S.p.msugar].join(), answer: S => muscleAnswer(mp(S.p)), done: S => S.over, why: S => { const a = muscleAnswer(mp(S.p)), s = S.m.B.short; return a === 'none' && S.p.mito < 4 ? 'The oxygen and sugar still drift in, but there is almost nowhere to use them. Oxygen is used up in the <b>mitochondria</b>.' : a === 'same' ? 'Cell B can still do all that the wings ask for.' : s === 'mito' ? 'Fewer mitochondria, less oxygen used, and the wing cannot keep up.' : s === 'ropes' ? 'So full of mitochondria that few ropes are left to pull.' : 'Its mitochondria are short of ' + (s === 'sugar' ? 'sugar' : 'oxygen') + '.'; } },
    jars: { ask: S => 'Jar 1 holds ' + ({ plant: 'a leafy plant', peas: 'sprouting peas', boiled: 'boiled peas', mouse: 'a mouse', flower: 'a philodendron flower' })[S.p.jar1] + (S.p.lamp ? ' under a lamp at ' + S.p.lamp + ' %' : ' in the dark') + '. Fresh air flows through. The air leaving the jar will have…', options: [{ v: 'less', label: 'Less CO₂ than went in' }, { v: 'same', label: 'The same' }, { v: 'more', label: 'More CO₂ than went in' }], about: S => [S.p.jar1, S.p.lamp, S.p.T].join(), answer: S => jarsAnswer(jp(S.p), 1), done: S => S.ta > 6, why: S => { const a = jarsAnswer(jp(S.p), 1), k = S.p.jar1; return k === 'boiled' ? 'Boiling killed them. Nothing alive, nothing changed.' : k !== 'plant' ? 'It is alive, so it respires: oxygen in, carbon dioxide out. Now switch to the heat camera.' : a === 'more' ? 'In the dark a plant gives out carbon dioxide, just as the mouse does. Plants respire too. Now switch to the heat camera and try the flower.' : a === 'less' ? 'In the light its leaves take in more carbon dioxide than the plant gives out. It still respires underneath.' : 'Here the two processes happen to balance.'; } },
    pull: { ask: S => 'You pull one sugar' + (S.p.po2 ? ' and ' + Math.min(6, S.p.po2) + ' O₂' : '') + ' completely apart into loose atoms' + (S.p.join ? ', then let them join into carbon dioxide and water' : ', and stop there') + '. The weight will end…', options: [{ v: 'higher', label: 'Higher than it began: energy came out' }, { v: 'level', label: 'Level with its mark' }, { v: 'lower', label: 'Lower: it cost energy' }], about: S => [S.p.po2, S.p.join].join(), answer: S => pullAnswer(pp(S.p)), now: 'Pull an atom off, or watch it done for you.', done: S => S.over, why: S => { const P = S.pl; return !S.p.join ? 'Pulling atoms apart always costs energy: ' + f0(P.spent) + ' units, and nothing came back. So food does not give energy because it is broken. Now choose “then let them join”.' : P.weight > 2 ? 'Joining into carbon dioxide and water gave out ' + f0(P.gained) + ' units, more than the ' + f0(P.spent) + ' spent. The ' + f0(P.weight) + ' to spare is what food gives you.' : 'Too little oxygen: not enough carbon dioxide and water could form to pay back the cost of pulling.'; } },
    burn: { ask: S => S.p.grams + ' g of ' + FNAME[S.p.food] + ' is burned in a flame. Another ' + S.p.grams + ' g is used up by the cyclist, ' + (S.p.bike ? 'pedalling at ' + S.p.bike + ' watts' : 'sitting still') + '. All the energy given out, heat and electricity together, will be…', options: [{ v: 'flame', label: 'More from the flame' }, { v: 'same', label: 'About the same' }, { v: 'body', label: 'More from the body' }], about: S => [S.p.grams, S.p.bike, S.p.food].join(), answer: S => burnAnswer(np(S.p)), done: S => S.over, why: S => burnAnswer(np(S.p)) === 'same' ? 'Same food, same oxygen, same products, so the same energy. A flame gives it out in minutes; your body takes hours, in many small steps, at 37 °C.' : 'Egg white has nitrogen atoms. Your body does not finish that part: it leaves in urine with some energy still to give.' },
    flight: { ask: S => { const q = flightAsk(fp(S.p)); return q.kind === 'complete' ? 'This protein piece is C₃H₇NO₂. With all the oxygen it needs, can it all become carbon dioxide and water?' : 'This molecule is ' + FORM[S.p.fuel] + '. With all the oxygen it needs, how many CO₂ will it make?'; }, options: S => flightAsk(fp(S.p)).choices.map(c => ({ v: String(c), label: c === 'yes' ? 'Yes' : c === 'no' ? 'No, some atoms are left over' : c === 6 && S.p.fuel !== 'sugar' ? '6, the same as sugar' : String(c) })), about: S => S.p.fuel, answer: S => flightAnswer(fp(S.p)), now: 'Slide oxygen in until no atom is left over.', done: S => S.told, why: S => { const N = lensOf(Object.assign(fp(S.p), { o2: S.o })); return S.p.fuel === 'protein' ? 'The nitrogen has no place in carbon dioxide or water. A body sends it out in urine.' : 'Each carbon atom takes two oxygen atoms and becomes one CO₂. ' + N.co2 + ' carbon atoms, ' + N.co2 + ' CO₂. The rule works for any food.'; } }
  };

  /* the question keeps its words while a ring is dragged, and its answer once told, while the student explores */
  Object.keys(PREDICT).forEach(k => { const P = PREDICT[k], O = Object.assign({}, P); P.raw = O; ['ask', 'options', 'about', 'answer'].forEach(f => { P[f] = S => S.fz && S.fz.k === k ? S.fz[f] : S.dz && S.dz.k === k ? S.dz[f] : now(O[f], S); }); P.why = S => S.fz && S.fz.k === k ? S.fz.why : O.why(S); });


  /* ============================================================
     REGISTRATION
     ============================================================ */
  const BASE = { setup: 'bear', fat: 25, hole: 100, body: 'sleep', months: 5, mito: 0, wing: 100, mo2: 100, msugar: 100, jar1: 'plant', jar2: 'mouse', lamp: 0, T: 21, view: 'eyes', po2: 6, join: false, grams: 100, bike: 50, food: 'sugar', fuel: 'fat', fgrams: 250, lo2: 0, curve: false };
  const preset = o => Object.assign({}, BASE, o, { pre: 1 }), is = v => S => S.p.setup === v, R1 = { restructure: true };
  const SETUPS = [
    { value: 'bear', label: 'Sleeping bear', teaches: ['C3.1', 'C3.2'] },
    { value: 'muscle', label: 'Inside a muscle', teaches: ['C3.3'] },
    { value: 'jars', label: 'Dark jars', teaches: ['C3.4', 'C3.5'] },
    { value: 'pull', label: 'Pull it apart', teaches: ['C4.1', 'C4.2', 'C4.3'] },
    { value: 'burn', label: 'Flame or body', teaches: ['C4.4', 'C4.3'] },
    { value: 'flight', label: 'Long flight', teaches: ['C4.5'] }
  ];
  const TO = THINGS.map(k => ({ value: k, label: TNAME[k] }));
  L.register({
    id: 'g7c-respiration', grade: 7, unit: '7C', topics: ['C3', 'C4'], subject: 'biology',
    name: 'Respiration and Food Molecules', chapter: 'The Chemistry of Being Alive', exams: ['NGSS MS-LS1-7', 'CAST'], weight: 'Investigation',
    is3D: true, bloom: false, autoplay: true,
    stageHint: S => ({ bear: 'Gold rings: the bear’s fat, the air hole', muscle: 'Gold rings: mitochondria, wings', jars: 'Drag a living thing into a jar · gold ring: the lamp', pull: S.pl && S.pl.parted ? 'Drag atoms off the molecules' : 'Gold rings: oxygen, an atom to pull', burn: 'Gold rings: the food, the bike', flight: 'Gold rings: oxygen, fuel' })[S.p.setup] + ' · drag to turn',
    predict: PREDICT, plain: S => PLAIN[S.p.setup],
    lede: 'Where does a bear’s fat go in five months of sleep? Stand <b>inside a muscle cell</b> and lift out its mitochondria. See <b>a flower glow hotter than a mouse</b>. Pull a sugar apart with your own hands and find out what that costs. Then burn food in a flame and in a cyclist, and work out the fuel that took a small bird across the Pacific.',
    params: preset({}),
    presets: [
      { name: 'Five months asleep', params: preset({}) }, { name: 'Awake all winter', params: preset({ body: 'awake' }) }, { name: 'Too little fat', params: preset({ fat: 6 }) }, { name: 'The air hole is shut', params: preset({ hole: 0 }) },
      { name: 'No mitochondria', params: preset({ setup: 'muscle' }) }, { name: 'Only 15 % mitochondria', params: preset({ setup: 'muscle', mito: 15 }) }, { name: 'Wings folded', params: preset({ setup: 'muscle', mito: 20, wing: 0 }) }, { name: 'Little oxygen in the blood', params: preset({ setup: 'muscle', mito: 35, mo2: 30 }) },
      { name: 'A plant in the dark', params: preset({ setup: 'jars' }) }, { name: 'The same plant in the light', params: preset({ setup: 'jars', jar2: 'plant', lamp: 100 }) }, { name: 'Flower against mouse, heat camera', params: preset({ setup: 'jars', jar1: 'flower', view: 'heat' }) }, { name: 'Sprouting peas, boiled peas', params: preset({ setup: 'jars', jar1: 'peas', jar2: 'boiled' }) },
      { name: 'Pull it apart and stop', params: preset({ setup: 'pull' }) }, { name: 'Then let the atoms join', params: preset({ setup: 'pull', join: true }) }, { name: 'Only 3 oxygen molecules', params: preset({ setup: 'pull', join: true, po2: 3 }) },
      { name: 'Sugar: flame against cyclist', params: preset({ setup: 'burn' }) }, { name: 'Pedal as hard as you can', params: preset({ setup: 'burn', bike: 100 }) }, { name: 'Olive oil', params: preset({ setup: 'burn', food: 'oil', grams: 50 }) }, { name: 'Dry egg white', params: preset({ setup: 'burn', food: 'egg' }) },
      { name: 'Fat across the Pacific', params: preset({ setup: 'flight' }) }, { name: 'Sugar instead of fat', params: preset({ setup: 'flight', fuel: 'sugar' }) }, { name: 'Vinegar: does the rule work?', params: preset({ setup: 'flight', fuel: 'vinegar' }) }, { name: 'A piece of protein', params: preset({ setup: 'flight', fuel: 'protein' }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'The bear', when: is('bear'), items: [{ key: 'fat', label: 'Fat store in autumn', min: 0, max: 40, step: 1, unit: 'kg', ...R1 }, { key: 'body', type: 'select', label: 'In the den it is', ...R1, options: [{ value: 'sleep', label: 'in winter sleep' }, { value: 'awake', label: 'awake, resting' }] }] },
      { group: 'The den', when: is('bear'), items: [{ key: 'hole', label: 'Air hole', min: 0, max: 100, step: 5, unit: '% open', ...R1 }, { key: 'months', label: 'Winter', min: 3, max: 7, step: 1, unit: 'months', ...R1 }] },
      { group: 'Cell B', when: is('muscle'), items: [{ key: 'mito', label: 'Mitochondria', min: 0, max: 50, step: 1, unit: '% of the cell' }, { key: 'mo2', label: 'Oxygen from the blood', min: 0, max: 100, step: 5, unit: '%' }, { key: 'msugar', label: 'Sugar from the blood', min: 0, max: 100, step: 5, unit: '%' }] },
      { group: 'Both cells', when: is('muscle'), items: [{ key: 'wing', label: 'Wing power asked for', min: 0, max: 120, step: 5, unit: '% of hovering' }] },
      { group: 'The jars', when: is('jars'), items: [{ key: 'jar1', type: 'select', label: 'Jar 1', ...R1, options: TO }, { key: 'jar2', type: 'select', label: 'Jar 2', ...R1, options: TO }, { key: 'lamp', label: 'Lamp over jar 1', min: 0, max: 100, step: 5, unit: '%', ...R1 }, { key: 'T', label: 'Room', min: 5, max: 35, step: 1, unit: '°C', ...R1 }] },
      { group: 'Look with', when: is('jars'), items: [{ key: 'view', type: 'select', label: 'View', display: true, restructure: false, options: [{ value: 'eyes', label: 'your eyes' }, { value: 'heat', label: 'heat camera' }] }] },
      { group: 'Graph', when: S => ['muscle', 'pull', 'flight'].indexOf(S.p.setup) >= 0, items: [{ key: 'curve', type: 'toggle', label: 'Draw the whole graph for me', display: true, restructure: false }] },
      { group: 'The molecules', when: is('pull'), items: [{ key: 'po2', label: 'Oxygen, O₂', min: 0, max: 8, step: 1, unit: '', ...R1 }, { key: 'join', type: 'select', label: 'Then', ...R1, options: [{ value: false, label: 'stop at loose atoms' }, { value: true, label: 'let them join' }] }] },
      { group: 'Both sides', when: is('burn'), items: [{ key: 'food', type: 'select', label: 'Food', ...R1, options: [{ value: 'sugar', label: 'sugar' }, { value: 'oil', label: 'olive oil' }, { value: 'egg', label: 'dry egg white' }] }, { key: 'grams', label: 'On each side', min: 20, max: 100, step: 5, unit: 'g', ...R1 }] },
      { group: 'The cyclist', when: is('burn'), items: [{ key: 'bike', label: 'Power to the lamp', min: 0, max: 100, step: 5, unit: 'W', ...R1 }] },
      { group: 'The bird', when: is('flight'), items: [{ key: 'fuel', type: 'select', label: 'Fuel', ...R1, options: [{ value: 'fat', label: 'fat piece, C₁₆H₃₂O₂' }, { value: 'sugar', label: 'sugar, C₆H₁₂O₆' }, { value: 'vinegar', label: 'vinegar, C₂H₄O₂' }, { value: 'protein', label: 'protein piece, C₃H₇NO₂' }] }, { key: 'fgrams', label: 'In its body', min: 0, max: 300, step: 10, unit: 'g', ...R1 }] },
      { group: 'Under the lens', when: is('flight'), items: [{ key: 'lo2', label: 'O₂ let in at the start', min: 0, max: 30, step: 1, unit: '', ...R1 }] }
    ],
    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ bear: 'In and out, month by month', muscle: 'Oxygen used', jars: 'One hour in the jars', pull: 'Your energy account', burn: 'Energy given out', flight: 'The flight' })[S.p.setup], draw: plot1 },
      { title: S => ({ bear: 'Where the fat went', muscle: 'More mitochondria, more oxygen used', jars: 'Who uses oxygen in the dark?', pull: 'How much oxygen does a sugar need?', burn: 'Heat and electricity', flight: 'Fuel against fuel' })[S.p.setup], draw: plot2 }
    ],
    readouts, equation, eqNote: EQ_NOTE,
    problems: [
      { source: 'CAST pattern · conservation of matter', params: preset({}), q: 'In five months a bear used 12.2 kg of fat and took in 35.5 kg of oxygen. It gave out 34.4 kg of carbon dioxide. The rest left as water. How much water?', predict: { label: 'Water given out', unit: 'kg', tol: 0.03 }, measure: S => bearEnd(bp(S.p)).water, working: 'In: 12.2 + 35.5 = 47.7 kg. Out: 34.4 kg of carbon dioxide, so 47.7 − 34.4 = <b>13.3 kg</b> of water. More water than the fat it came from, because oxygen joined in.' },
      { source: 'CAST pattern · percentages', params: preset({ setup: 'muscle', mito: 35 }), q: 'Mitochondria fill 35 % of a flight-muscle cell and other parts 15 %. What percentage is left for the ropes that pull?', predict: { label: 'Ropes', unit: '%', tol: 0.02 }, measure: S => muscleB(mp(S.p)).ropes, working: '100 − 35 − 15 = <b>50 %</b>.' },
      { source: 'CAST pattern · unit rates', params: preset({ setup: 'jars', jar1: 'peas' }), q: 'In an hour a 30 g mouse uses about 106 mL of oxygen. How many millilitres is that for each gram of mouse?', predict: { label: 'Oxygen for each gram', unit: 'mL', tol: 0.04 }, measure: S => jarRate('mouse', 0, S.p.T, 37).o2 / 30, working: '106 ÷ 30 = <b>3.5 mL</b> for each gram. The peas use about 43 mL, but there are 200 g of them: 0.2 mL for each gram.' },
      { source: 'CAST pattern · energy in and out', params: preset({ setup: 'pull', join: true }), q: 'Pulling one sugar and six O₂ apart costs 124 units. When the atoms join into carbon dioxide and water, 152 units are given out. How many units are to spare?', predict: { label: 'To spare', unit: 'units', tol: 0.03 }, measure: () => pullNet({ o2: 6, join: true }), working: '152 − 124 = <b>28</b> units. That is what the food gives you.' },
      { source: 'CAST pattern · counting atoms', params: preset({ setup: 'pull' }), q: 'One sugar has 24 atoms, and six O₂ have 12. How many atoms will there be in the 6 carbon dioxide and 6 water they make?', predict: { label: 'Atoms after', unit: '', tol: 0.01 }, measure: () => { const c = pullCount(pullRun({ o2: 6, join: true })); return c.after.C + c.after.H + c.after.O; }, working: '6 × 3 + 6 × 3 = 18 + 18 = <b>36</b>, the same as 24 + 12. Atoms change partners; none is lost.' },
      { source: 'CAST pattern · energy accounts', params: preset({ setup: 'burn', bike: 100 }), q: 'The cyclist used up 1,648 kJ of sugar. The lamp got 319 kJ of it as electricity. How much came out as heat?', predict: { label: 'Heat', unit: 'kJ', tol: 0.02 }, measure: S => burnPlan(np(S.p)).body.heat, working: '1,648 − 319 = <b>1,329 kJ</b>. Pedalling does not make energy; it moves some of it to the lamp.' },
      { source: 'CAST pattern · applying a model', params: preset({ setup: 'flight', lo2: 23 }), q: 'The fat piece is C₁₆H₃₂O₂. Each pair of hydrogen atoms makes one water. How many water molecules come from one fat piece?', predict: { label: 'Water molecules', unit: '', tol: 0.01 }, measure: () => lensOf({ fuel: 'fat', o2: 23 }).water, working: '32 ÷ 2 = <b>16</b> water molecules.' },
      { source: 'Stretch · balancing', params: preset({ setup: 'flight' }), q: 'C₁₆H₃₂O₂ makes 16 CO₂ and 16 water. How many O₂ molecules must come in from the air?', predict: { label: 'O₂ needed', unit: '', tol: 0.01 }, measure: () => o2Need('palmitic'), working: '16 CO₂ need 32 oxygen atoms and 16 water need 16: 48 in all. The molecule brings 2, so 46 come from the air, and 46 ÷ 2 = <b>23</b> O₂.' }
    ],
    walkthrough: [
      { title: 'In and out', ask: 'Look at the four columns: fat, oxygen, carbon dioxide, water. Which two did the body take in or use, and which two did it give out?', reveal: 'In: food (here, stored fat) and oxygen. Out: carbon dioxide and water, and warmth. Warmth has no column, because it is energy: it weighs nothing we could measure.', params: preset({}) },
      { title: 'Where was your breath made?', ask: 'You breathe out carbon dioxide. In which part of your body was it made?', reveal: 'In <b>mitochondria</b>, in cells all over your body. The blood carries it to the lungs, and the lungs only let it out. Breathing moves air; respiration is the reaction in the cells.', params: preset({ setup: 'muscle', mito: 35 }) },
      { title: 'Two jars, one plant', ask: 'The same kind of plant is in both jars, and only jar 1 has light. Compare the four meters. What do you notice?', reveal: 'Every sign is turned round. Photosynthesis: carbon dioxide + water → sugar + oxygen, with light energy taken in. Respiration: sugar + oxygen → carbon dioxide + water, with energy given out.', params: preset({ setup: 'jars', jar2: 'plant', lamp: 100 }) },
      { title: 'Will it get back to the mark?', ask: 'All the bonds have been pulled apart, and the weight hangs low. Now the atoms may join. Will the weight get back to its mark?', reveal: 'It goes past it. Carbon dioxide and water hold their atoms more strongly, so forming them gives out more than you spent.', params: preset({ setup: 'pull', join: true }) },
      { title: 'Why does egg white lose?', ask: 'With sugar, flame and body gave the same. With egg white, will the body still match the flame?', reveal: 'No. Egg white is protein, and has nitrogen atoms. A body does not finish that part: it leaves in urine, with some energy still to give.', params: preset({ setup: 'burn', food: 'egg' }) },
      { title: 'Fat or sugar?', ask: '250 g of fat, or 250 g of sugar: which takes the bird further?', reveal: 'Fat, about two and a half times as far: 39 kJ in each gram against 16. A fat has little oxygen in it to begin with, so there is more joining to do.', params: preset({ setup: 'flight', fuel: 'sugar' }) }
    ],
    quiz: [
      { q: 'A bear loses 12 kg of fat in its sleep. Most of that fat has', options: ['left as carbon dioxide and water', 'turned into heat', 'turned into muscle', 'stayed in the den as droppings'], answer: 0, why: 'Fat + oxygen became carbon dioxide + water. Heat was given out too, but heat has no mass to speak of.' },
      { q: 'Where in the cell is most oxygen used up?', options: ['in the mitochondria', 'in the lungs', 'in the nucleus', 'in the cell wall'], answer: 0, why: 'Lift the mitochondria out and oxygen use almost stops.' },
      { q: 'A leafy plant in the dark', options: ['gives out carbon dioxide', 'gives out oxygen', 'does nothing until morning', 'takes in carbon dioxide'], answer: 0, why: 'Plants respire all the time, as animals do. Photosynthesis needs light.' },
      { q: 'Food gives us energy because', options: ['atoms joining into CO₂ and water give out more than the pulling apart cost', 'breaking its bonds lets energy out', 'energy is made inside cells', 'food turns into energy'], answer: 0, why: 'Pulling apart always costs. The gain comes from the joining, and it needs oxygen.' },
      { q: 'The same sugar is burned in a flame and used up by a body. The total energy given out is', options: ['the same', 'greater in the flame', 'greater in the body', 'zero in the body'], answer: 0, why: 'Same start, same end, same energy. Only the speed and the steps differ.' },
      { q: 'How many CO₂ can one molecule of C₅H₁₀O₂ make, with plenty of oxygen?', options: ['5', '10', '2', '6'], answer: 0, why: 'One for each carbon atom.' }
    ].map((q, i) => { const k = [1, 3, 0, 2, 1, 2][i], o = q.options.slice(1); o.splice(k, 0, q.options[0]); return Object.assign({}, q, { options: o, answer: k }); }),
    notes: '<p><b>In and out.</b> Cells take in food and oxygen and give out carbon dioxide and water, and energy. That is cellular respiration.</p>' +
      '<p><b>Where and who.</b> Most of it happens in mitochondria, in plants and animals alike, day and night.</p>' +
      '<p><b>Atoms and energy.</b> The atoms of food are rearranged. Pulling them apart costs energy; joining into carbon dioxide and water gives out more. No energy is created: the stored energy goes down by the same amount.</p>' +
      '<p><b>Like a fire?</b> The same change overall and the same energy, but in small steps at body temperature.</p>' +
      '<p><b>Any food.</b> Each C makes one CO₂, each pair of H one water.</p>' +
      '<div class="pyq"><em>Misconception to catch</em> “Energy is locked in food’s bonds and pops out when they break.” Breaking costs energy, always. And “plants photosynthesise instead of respiring”: they do both.</div>'
  });

  L.models = L.models || {};
  L.models['g7c-respiration'] = Object.assign(MODEL, { BASE, PREDICT });
})(window.InsightLab);

