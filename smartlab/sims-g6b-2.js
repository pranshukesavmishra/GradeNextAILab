/* ============================================================
   GRADE 6 · UNIT B · CELLS, BODIES AND SENSES
   6B-2  Inside the Cell — Membranes, Walls and Organelles
   (B2.1 Cell membrane; B2.2 Cell wall; B2.3 Nucleus; B2.4 Mitochondria;
    B2.5 Chloroplasts; B2.6 Relating structure to whole-cell function)

   Six benches, one for each part of a cell, each with the experiment that
   showed what that part does — worked out from the physics, not painted.
     membrane — a bag of Visking tubing, a model cell: water flows in as
                fast as its permeability and the difference in dissolved
                particles drive it (Kedem–Katchalsky), each solute leaks at
                its own rate, starch never; seen at the pores, molecules move.
     wall     — red onion cells and red blood cells in the same salt: the
                wall stops the bursting, not the water. Each cell has its own
                sap, so plasmolysis and bursting spread over a range.
     nucleus  — Hämmerling's Acetabularia: cut, grafted, left alone. The
                nucleus makes a cap-building substance that lasts weeks; the
                cap is whatever mix the stalk holds when it starts one.
     mito     — a respirometer in a water bath: peas, maggots, beads; the dye
                drop measures oxygen used (Q10 = 2.1); and the electron
                microscope's view of cells that work hard and cells that don't.
     chloro   — Elodea's bubbles against the lamp's distance (inverse square,
                saturation, compensation); Engelmann's bacteria gathering in
                the red and the blue; a variegated leaf tested for starch.
     size     — agar cubes soaked in dye (x ∝ √t) and a cell grown until
                oxygen can no longer reach its middle (R = √(6DC/q)).
   Registration and every model load without a page (the tests run them in a
   bare VM); only the drawing uses GL3, A3 (a3-g6b.js) and KITMS.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
  const kit = () => window.KITMS;
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1000003) / 1000003; }; }
  const R_GAS = 8.314;
  const eta = Tc => 2.414e-5 * Math.pow(10, 247.8 / (Tc + 273.15 - 140));      // water's viscosity, Pa·s (Vogel)
  const Phi = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2); const pr = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - pr : pr; };
  /* ±4 standard deviations in 49 weighted points, for averaging over cells that differ */
  const GH = (() => { const out = []; for (let i = -24; i <= 24; i++) { const z = i / 6; out.push([z, Math.exp(-z * z / 2)]); } const s = out.reduce((u, q) => u + q[1], 0); return out.map(q => [q[0], q[1] / s]); })();

  /* ============================================================
     1. THE MEMBRANE — a Visking-tubing bag in a beaker
     Water crosses as J = Lp·A·(Σσ·i·RT·Δc − P): Lp 3.5 × 10⁻¹³ m/(Pa·s),
     fitted to the classic class result (a bag of sucrose in water gains
     4, 8, 11, 14, 17 % in 30 minutes at 0.2 … 1.0 M). Each solute leaks at
     its own permeability P and is felt by the water only as its reflection
     coefficient σ says: sucrose barely leaks (σ 0.55), salt goes straight
     through (σ 0.05), starch never (σ 1). The tubing is 25 mm flat (a 16 mm
     tube), 12 cm long between its knots, 15 mL in it, 200 mL outside; once
     full it stretches no further, and its pressure P stops the water.
     Warmer, everything crosses faster: D ∝ T/η, Lp ∝ 1/η.
     ============================================================ */
  const SOLUTES = {
    glucose: { name: 'glucose', P: 1.5e-6, sigma: 0.25, i: 1, M: 180.16, dens: 0.38 },
    sucrose: { name: 'sucrose', P: 0.7e-6, sigma: 0.55, i: 1, M: 342.3, dens: 0.38 },
    salt: { name: 'salt', P: 4e-6, sigma: 0.05, i: 1.86, M: 58.44, dens: 0.7 },
    iodine: { name: 'iodine', P: 6e-6, sigma: 0.05, i: 1, M: 254, dens: 0.7 },
    starch: { name: 'starch', P: 0, sigma: 1, i: 1, M: 1e6, dens: 0.38 }
  };
  const SK = Object.keys(SOLUTES);
  const TUBE = { flat: 2.5, LP: 3.5e-13, E: 30e6, fill: 1.25, len: 12, bath: 200, iodine: 1.0, starch: 10 };
  function bagStart(p) {
    const L_ = TUBE.len, Vmax = Math.PI * Math.pow(TUBE.flat / Math.PI, 2) * L_, V = TUBE.fill * L_;        // mL
    const inC = {}, outC = {};
    SK.forEach(k => { inC[k] = 0; outC[k] = 0; });
    if (p.fill === 'starch') { inC.glucose = p.cIn; inC.starch = TUBE.starch / SOLUTES.starch.M; }
    if (p.fill === 'sucrose') inC.sucrose = p.cIn;
    if (p.fill === 'salt') inC.salt = p.cIn;
    if (p.bath === 'iodine') outC.iodine = TUBE.iodine / 1000;
    if (p.bath === 'sucrose') outC.sucrose = p.cOut;
    const nIn = {}, nOut = {};
    SK.forEach(k => { nIn[k] = inC[k] * V / 1000; nOut[k] = outC[k] * TUBE.bath / 1000; });        // mol
    const B = { t: 0, V, V0: V, Vmax, A: 2 * TUBE.flat * L_, Vtot: V + TUBE.bath, nIn, nOut, P: 0, Jv: 0, dPi: 0, c0: { in: Object.assign({}, inC), out: Object.assign({}, outC) } };
    B.m0 = bagMass(B);
    return B;
  }
  const cIn = (B, k) => B.nIn[k] / (B.V / 1000);                       // mol/L
  const cOut = (B, k) => B.nOut[k] / ((B.Vtot - B.V) / 1000);
  function bagMass(B) { let rho = 1; SK.forEach(k => { rho += cIn(B, k) * SOLUTES[k].M * SOLUTES[k].dens * 1e-3; }); return B.V * rho; }
  function bagStep(B, dt, Tc) {
    const T = Tc + 273.15, fP = T / 293.15 * eta(20) / eta(Tc), fL = eta(20) / eta(Tc), A = B.A * 1e-4;
    let dPi = 0;
    SK.forEach(k => { const S = SOLUTES[k]; dPi += S.sigma * S.i * R_GAS * T * (cIn(B, k) - cOut(B, k)) * 1000; });
    const Vs = 0.97 * B.Vmax; B.P = B.V > Vs ? TUBE.E * (B.V / Vs - 1) : 0;
    const Jv = TUBE.LP * fL * A * (dPi - B.P);                         // m³/s into the bag
    SK.forEach(k => { const S = SOLUTES[k]; if (!S.P) return; const J = S.P * fP * A * (cOut(B, k) - cIn(B, k)) * 1000 * dt; B.nIn[k] += J; B.nOut[k] -= J; });
    B.V += Jv * 1e6 * dt; B.t += dt; B.Jv = Jv * 1e6 * 3600; B.dPi = dPi;
  }
  function bagRun(p, minutes) { const B = bagStart(p), n = Math.round(minutes * 30); for (let i = 0; i < n; i++) bagStep(B, 2, p.temp); return B; }
  const massPct = B => (bagMass(B) / B.m0 - 1) * 100;
  /* Benedict's test on a sample of the beaker water: the colour a reducing sugar gives, by % glucose */
  const BENEDICT = [[0.05, 'blue: none', '#3A6ED8'], [0.25, 'green: a trace', '#58A04A'], [0.75, 'yellow: some', '#D8C040'], [1.5, 'orange: a lot', '#E08A30'], [1e9, 'brick red: very much', '#B83A20']];
  const benedict = pct => BENEDICT.find(b => pct < b[0]);
  const glucosePct = M => M * 180.16 / 10;
  const boundOf = B => 1 - Math.exp(-cIn(B, 'iodine') / 0.0002);    // the starch–iodine blue-black inside, 0…1

  /* ============================================================
     2. WALLS — red onion cells, their protoplasts, and red blood cells
     Outside, π = osmolality × RT (NaCl: 2 ions, osmotic coefficient 0.93).
     A red onion cell's sap is about 0.85 MPa (±8 % cell to cell). In a
     weaker solution water enters until the wall (stiffness 8 MPa) pushes
     back as hard as the sap pulls — turgor; in a stronger one the living
     protoplast shrinks away from its wall (15 % of it is not water). Walls
     digested away, the same protoplast swells as the solution dilutes and
     bursts at 1.5× its volume (±8 %). A red cell: 90 fL at 290 mOsm, 43 %
     of it not water; it bursts at 147.5 fL (±7 %; the cells ±8 %), about
     half of them in 0.43 % salt — the osmotic fragility test. Boiled, the
     membranes are dead: the red leaks out, and nothing shrinks.
     ============================================================ */
  const RT_MPA = R_GAS * 293.15 / 1000;
  const osmNaCl = pct => pct * 10 / 58.44 * 2 * 0.93;                // osmol/L
  const piOut = pct => osmNaCl(pct) * RT_MPA;                           // MPa
  const ONION = { pi: 0.85, cv: 0.08, b: 0.15, eps: 8, burst: 1.5, burstCv: 0.08, tau: 60, tauP: 20 };
  function walled(pi, po) {
    if (po >= pi) return { v: ONION.b + (1 - ONION.b) * pi / po, P: 0, plas: true };
    let x = 1; for (let k = 0; k < 40; k++) { const f = ONION.eps * (x - 1) - (pi / x - po); x -= f / (ONION.eps + pi / (x * x)); }
    return { v: x, P: ONION.eps * (x - 1), plas: false };
  }
  const freeProto = (pi, po) => ONION.b + (1 - ONION.b) * pi / Math.max(1e-3, po);
  const RBC = { V0: 90, b: 0.43, osm0: 0.29, crit: 147.5, cv: 0.08, critCv: 0.07, tau: 1.5 };
  const rbcV = (pct, V0) => (V0 || RBC.V0) * (RBC.b + (1 - RBC.b) * RBC.osm0 / Math.max(0.004, osmNaCl(pct)));
  const fracPlas = pct => Phi((piOut(pct) - ONION.pi) / (ONION.cv * ONION.pi));
  function fracBurstProto(pct) { const po = piOut(pct); let s = 0; GH.forEach(([a, wa]) => GH.forEach(([c, wc]) => { if (freeProto(ONION.pi * (1 + ONION.cv * a), po) > ONION.burst * (1 + ONION.burstCv * c)) s += wa * wc; })); return s; }
  function fracLysed(pct) { let s = 0; GH.forEach(([a, wa]) => GH.forEach(([c, wc]) => { if (rbcV(pct, RBC.V0 * (1 + RBC.cv * a)) > RBC.crit * (1 + RBC.critCv * c)) s += wa * wc; })); return s; }
  function fracCrenated(pct) { let s = 0; GH.forEach(([a, wa]) => { if (rbcV(pct, RBC.V0) < 0.85 * RBC.V0 * (1 + 0 * a)) s += wa; }); return s; }
  /* where half the onion cells plasmolyse (incipient plasmolysis), and where half the red cells burst */
  const PCT_PLAS50 = ONION.pi / RT_MPA / (2 * 0.93) * 58.44 / 10;
  function pctLysed50() { let lo = 0.1, hi = 0.9; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (fracLysed(m) > 0.5) lo = m; else hi = m; } return (lo + hi) / 2; }
  /* the slides the lab counts: onion epidermis (rows of long cells), protoplasts set free, a drop of blood */
  function onionCells(seed) {
    const r = rng(seed * 17 + 3), cells = [];
    let y = -620;
    const rows = []; while (y < 620) { rows.push(y); y += 56 + r() * 12; }
    const edge = (j, x) => rows[j] + 3 * Math.sin(x / 230 + j * 1.7) + 2 * Math.sin(x / 80 + j);
    for (let j = 0; j < rows.length - 1; j++) {
      let x = -1100 - r() * 250;
      while (x < 1100) {
        const len = 170 + r() * 170, x1 = x + len, z = (r() + r() + r() - 1.5) * 2, zb = (r() + r() + r() - 1.5) * 2;
        const v = [[x, edge(j, x)], [x1, edge(j, x1)], [x1, edge(j + 1, x1)], [x, edge(j + 1, x)]];
        const h = rows[j + 1] - rows[j];
        const coag = []; for (let q = 0; q < 7; q++) coag.push([(r() - 0.5) * len * 0.8, (r() - 0.5) * h * 0.6, 1 + r() * 1.6]);
        cells.push({ v, cx: (x + x1) / 2, cy: (rows[j] + rows[j + 1]) / 2, w: len, h, pi: ONION.pi * (1 + ONION.cv * z), burstAt: ONION.burst * (1 + ONION.burstCv * zb), off: r() * 2 - 1, tone: r() * 2 - 1, vol: 1, sap: 1, coagList: coag });
        x = x1;
      }
    }
    return cells;
  }
  function protoCells(seed) {
    const r = rng(seed * 29 + 5), out = [];
    for (let i = 0; i < 90; i++) { const z = (r() + r() + r() - 1.5) * 2, zb = (r() + r() + r() - 1.5) * 2, a = r() * TAU, d = Math.sqrt(r()) * 620; out.push({ free: true, x: Math.cos(a) * d, y: Math.sin(a) * d * 0.7, pi: ONION.pi * (1 + ONION.cv * z), burstAt: ONION.burst * (1 + ONION.burstCv * zb), vol: 1, sap: 1, r0: 44 + r() * 14, r: 50, burst: false, a: r() * TAU, tone: r() * 2 - 1 }); }
    return out;
  }
  function rbcCells(seed) {
    const r = rng(seed * 41 + 7), out = [];
    for (let i = 0; i < 1500; i++) { const z = (r() + r() + r() - 1.5) * 2, zc = (r() + r() + r() - 1.5) * 2, V0 = RBC.V0 * (1 + RBC.cv * z); out.push({ x: (r() - 0.5) * 420, y: (r() - 0.5) * 420, V0, V: V0, crit: RBC.crit * (1 + RBC.critCv * zc), lysed: false, a: r() * TAU }); }
    return out;
  }
  /* a school microscope's 10× and 40×, as 6B-1 works them out: resolution, blur off the focal plane, field */
  const OBJ = { 10: 0.25, 40: 0.65, 100: 1.25 };
  function scope(obj) { const NAo = OBJ[obj] || 0.65, NAc = NAo * 0.7, r = 1.22 * 0.55 / (NAo + NAc), sd = 0.344 * r, th = Math.asin(NAc); return { M: obj * 10, field: 18000 / obj, r, sigma: dz => Math.sqrt(sd * sd + Math.pow(Math.abs(dz) * Math.tan(th) / 2, 2)), pc: 0.45 }; }

  /* ============================================================
     3. THE NUCLEUS — Hämmerling's Acetabularia (1930s–1950s)
     One cell 4–5 cm tall, its single nucleus in the rhizoid at the base.
     The nucleus makes a cap-building substance, 1 unit a day of its own
     kind; it lasts (half-life 15 days) and is stored up the stalk. A stalk
     that has grown back for 10 days can start a cap once it holds 10 units;
     the cap uses them up and takes the shape of the mixture — all
     mediterranea, smooth; all crenulata, free notched rays; in between,
     in between. A full-grown cell holds about 20 units, a young one 6;
     the rhizoid by itself about 2. With no nucleus a piece lives about
     75 days; a cap cut off, about 12.
     ============================================================ */
  const ACET = { p: 1, half: 15, theta: 10, prep: 10, grow: 7, S0: 20, young: 6, rhiz: 2, Lmin: 1.5, g: 0.3, Lmax: 4.5, noNucLife: 75, capLife: 12 };
  const SPN = { med: 'A. mediterranea', cren: 'A. crenulata' };
  function acetPieces(op, nuc, age, stalk) {
    const other = nuc === 'med' ? 'cren' : 'med', S0 = age === 'young' ? ACET.young : ACET.S0;
    const pool = (sp, v) => ({ med: sp === 'med' ? v : 0, cren: sp === 'cren' ? v : 0 });
    const piece = o => Object.assign({ nuclei: [], S: { med: 0, cren: 0 }, L: 0, cap: null, since: 0, caps: [], alive: true, age: 0, hist: [] }, o);
    if (op === 'decap') return [piece({ name: 'the cell, its cap cut off', nuclei: [nuc], S: pool(nuc, S0), L: age === 'young' ? 1.4 : 4, cut: true })];
    if (op === 'pieces') return [
      piece({ name: 'the cap', kind: 'cap', L: 0.3, cap: { f: nuc === 'cren' ? 1 : 0, grow: 1, old: true } }),
      piece({ name: 'the stalk', sub: 'no nucleus', S: pool(nuc, S0), L: age === 'young' ? 1.0 : 2.6, base: false, cut: true }),
      piece({ name: 'the base', sub: 'the nucleus', nuclei: [nuc], S: pool(nuc, ACET.rhiz), L: 0.4, cut: true })];
    if (op === 'graft') return [piece({ name: 'a ' + (other === 'med' ? 'mediterranea' : 'crenulata') + ' stalk', sub: 'on a ' + (nuc === 'med' ? 'mediterranea' : 'crenulata') + ' base', nuclei: [nuc], S: { med: (other === 'med' ? S0 : 0) + (nuc === 'med' ? ACET.rhiz : 0), cren: (other === 'cren' ? S0 : 0) + (nuc === 'cren' ? ACET.rhiz : 0) }, L: 3, graft: 0.4, cut: true })];
    if (op === 'two') { const st = stalk || 'med'; return [piece({ name: 'one ' + (st === 'med' ? 'mediterranea' : 'crenulata') + ' stalk', sub: 'on two bases, one of each', nuclei: ['med', 'cren'], S: { med: (st === 'med' ? S0 : 0) + ACET.rhiz, cren: (st === 'cren' ? S0 : 0) + ACET.rhiz }, L: 3, graft: 0.4, cut: true })]; }
    return [];
  }
  function acetStep(pieces, dt, recut) {
    const lam = Math.LN2 / ACET.half;
    pieces.forEach(pc => {
      if (!pc.alive) return;
      pc.age += dt;
      if (pc.kind === 'cap') { if (pc.age > ACET.capLife) pc.alive = false; return; }
      if (!pc.nuclei.length && pc.age > ACET.noNucLife) { pc.alive = false; return; }
      pc.nuclei.forEach(sp => { pc.S[sp] += ACET.p * dt; });
      pc.S.med *= Math.exp(-lam * dt); pc.S.cren *= Math.exp(-lam * dt);
      pc.since += dt;
      if (!pc.cap && pc.L < ACET.Lmax && (pc.nuclei.length || pc.L < 1.2 * ACET.Lmin)) pc.L = Math.min(ACET.Lmax, pc.L + ACET.g * dt * (pc.nuclei.length ? 1 : 0.3));
      if (pc.since > 0.5) pc.cut = false;
      const tot = pc.S.med + pc.S.cren;
      if (!pc.cap && pc.since >= ACET.prep && pc.L >= ACET.Lmin && tot >= ACET.theta) {
        const f = pc.S.cren / tot; pc.S.med *= 1 - ACET.theta / tot; pc.S.cren *= 1 - ACET.theta / tot;
        pc.cap = { f, grow: 0, day: pc.age }; pc.caps.push({ day: pc.age, f });
      }
      if (pc.cap && !pc.cap.old && pc.cap.grow < 1) pc.cap.grow = Math.min(1, pc.cap.grow + dt / ACET.grow);
      if (pc.cap && pc.cap.grow >= 1 && !pc.cap.old && recut) { pc.cap = null; pc.since = 0; pc.cut = true; }
    });
  }
  /* the whole run to day 100, worked out once for these settings */
  function aheadOf(S) { const p = S.p, key = [p.op, p.nuc, p.age, p.recut, p.stalk].join('|'); if (S._ahead && S._ahead.key === key) return S._ahead.P; const P = acetRun(p.op, p.nuc, p.age, 100, p.recut, p.stalk); S._ahead = { key, P }; return P; }
  function acetRun(op, nuc, age, days, recut, stalk) { const P = acetPieces(op, nuc, age, stalk); for (let d = 0; d < Math.round(days * 10); d++) acetStep(P, 0.1, recut); return P; }

  /* ============================================================
     4. MITOCHONDRIA — the respirometer, and cells seen by electrons
     Germinating peas use about 0.048 mL of oxygen a gram an hour at 22 °C
     (25 peas, 10 g: 0.16 mL in 20 minutes, as classes measure), dry peas
     2 % of that, blowfly maggots about 0.5; Q10 = 2.1, falling away above
     35 °C as the enzymes denature. KOH takes up the CO₂ they give out; without
     it only oxygen used minus CO₂ made shows (RQ 1.0 for peas burning starch,
     0.8 for maggots burning fat): nothing, for peas. The bath cools 0.15 °C
     over the run, shrinking the 20 mL of air in every vial a little — the beads
     show it, and are taken off the others.
     ============================================================ */
  const RESP = { Q10: 2.1, T0: 22, gas: 20, org: { peas: { per: 0.048, rq: 1.0, name: 'germinating peas' }, maggots: { per: 0.5, rq: 0.8, name: 'blowfly maggots' }, boiled: { per: 0, rq: 1, name: 'boiled peas' }, dry: { per: 0.048 * 0.02, rq: 1, name: 'dry peas' } } };
  const respRate = (kind, T) => { const o = RESP.org[kind]; return o.per * Math.pow(RESP.Q10, (T - RESP.T0) / 10) * (T > 35 ? Math.max(0, 1 - (T - 35) / 10) : 1); };
  const drift = (t, T) => RESP.gas * 0.15 * (1 - Math.exp(-t / 900)) / (T + 273.15);
  /* the reading on one vial after t s: the drop moves in as gas is used; beads read only the drift */
  function reading(kind, mass, T, koh, t) { const o = RESP.org[kind], O2 = respRate(kind, T) * mass * t / 3600; return { O2, read: (koh ? O2 : O2 * (1 - o.rq)) + drift(t, T) }; }
  const DRY_G = 5;
  /* the three vials' readings now, from the oxygen used so far */
  const full = S => Math.max(respNow(S).v1, respNow(S).v2) >= 0.95;          // the drop has reached the end of its scale
  function respNow(S) { const p = S.p, d = drift(S.ts, p.bathT), o = RESP.org[p.org], dry = RESP.org.dry; return { v1: (p.koh ? S.o2 : S.o2 * (1 - o.rq)) + d, v2: (p.koh ? S.o2dry : S.o2dry * (1 - dry.rq)) + d, d, o2: S.o2 }; }
  /* the cells under the electron microscope: the share of each that is mitochondria (morphometry), and
     the oxygen the tissue uses, mL a gram an hour, working as it does */
  const TISSUE = {
    pea: { name: 'a pea’s seed leaf, germinating', short: 'pea seed leaf', mito: 0.02, o2: 0.05, plant: true, has: 'starch grains and protein, and mitochondria to burn them' },
    root: { name: 'a root-tip cell', short: 'root tip', mito: 0.06, o2: 0.4, plant: true, has: 'a big nucleus, dividing: busy' },
    leaf: { name: 'a leaf’s palisade cell', short: 'leaf', mito: 0.015, o2: 0.1, plant: true, has: 'chloroplasts, and mitochondria too' },
    heart: { name: 'heart muscle', short: 'heart', mito: 0.25, o2: 30, state: 'beating at its hardest', has: 'myofibrils, and a row of mitochondria along each' },
    flight: { name: 'a hummingbird’s flight muscle', short: 'hummingbird', mito: 0.35, o2: 130, state: 'hovering', has: 'the most mitochondria of any muscle' },
    leg: { name: 'leg muscle', short: 'muscle', mito: 0.05, o2: 12, state: 'running flat out', has: 'myofibrils, mitochondria in pairs; fast work runs short of oxygen' },
    liver: { name: 'a liver cell', short: 'liver', mito: 0.2, o2: 2, state: 'at rest', has: 'glycogen, and the machinery of a chemical works' },
    fat: { name: 'a fat cell', short: 'fat', mito: 0.01, o2: 0.1, state: 'at rest', has: 'one drop of fat, a thin rim of cytoplasm' },
    rbc: { name: 'a red blood cell', short: 'red cell', mito: 0, o2: 0, has: 'nothing but haemoglobin: no nucleus, no mitochondria' }
  };

  /* ============================================================
     5. CHLOROPLASTS
     Elodea under a lamp: 600 µmol photons/m²/s at 10 cm, falling as 1/d².
     Oxygen made = P_max · CO₂ factor · temperature factor · tanh(I·colour/I_k)
     (P_max 1 µmol/min, I_k 150; CO₂ from bicarbonate, c/(0.05 + c); Q10 2 to
     30 °C, then falling), minus respiration (0.08 µmol/min at 20 °C). A bubble
     is 1 mm³ of gas, 0.041 µmol. LEDs of one colour at the same photon flux:
     red and white 1, blue 0.85 (some caught by carotenoids that pass less on),
     green 0.35 (a thin leaf lets most of it through). A filament lamp warms
     the water 4 °C at 10 cm (as 1/d²) over about 8 minutes, unless a beaker of
     water stands in between.
     Engelmann (1882): a spectrum across a green alga; oxygen is made where
     light is absorbed (the absorption of a green alga, from its chlorophylls
     and carotenoids), and aerobic bacteria gather where the oxygen is.
     A leaf's starch: made only where there are chloroplasts and light,
     0.22 of a full test's colour an hour; a plant left in the dark for two days
     has used up the starch it had.
     ============================================================ */
  const EL = { I0: 600, d0: 10, PMAX: 1.0, IK: 150, RESP: 0.08, BUBBLE: 0.041, heat: 4, tauHeat: 480 };
  const COLOUR = { white: 1, red: 1, blue: 0.85, green: 0.35 };
  const LAMP = { white: '#FFF4D0', red: '#FF6A50', blue: '#6A8CFF', green: '#6CE07C' };
  const Iat = d => EL.I0 * Math.pow(EL.d0 / d, 2);
  const tFac = T => Math.pow(2, (Math.min(T, 30) - 20) / 10) * (T > 30 ? Math.max(0, 1 - (T - 30) / 12) : 1);
  const co2Fac = pct => { const c = pct + 0.01; return c / (0.05 + c); };
  const gross = (I, pct, T, col) => EL.PMAX * co2Fac(pct) * tFac(T) * Math.tanh((COLOUR[col] || 1) * I / EL.IK);
  const respE = T => EL.RESP * Math.pow(2, (T - 20) / 10);
  const netO2 = (d, pct, T, col) => gross(Iat(d), pct, T, col) - respE(T);
  const bubbles = (d, pct, T, col) => Math.max(0, netO2(d, pct, T, col)) / EL.BUBBLE;
  const heatUp = (d, shield) => EL.heat * Math.pow(EL.d0 / d, 2) * (shield ? 0.1 : 1);
  const waterAt = (p, t) => p.waterT + heatUp(p.dist, p.shield) * (1 - Math.exp(-t / EL.tauHeat));
  function compensation(pct, T, col) { let lo = 5, hi = 400; if (netO2(hi, pct, T, col) > 0) return Infinity; if (netO2(lo, pct, T, col) < 0) return 0; for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; if (netO2(m, pct, T, col) > 0) lo = m; else hi = m; } return (lo + hi) / 2; }
  const ABS = [[380, 0.62], [400, 0.78], [420, 0.9], [435, 0.95], [455, 0.92], [470, 0.9], [490, 0.78], [510, 0.55], [530, 0.36], [550, 0.26], [570, 0.25], [590, 0.3], [610, 0.38], [630, 0.46], [650, 0.66], [665, 0.85], [678, 0.92], [690, 0.7], [700, 0.36], [715, 0.1], [740, 0.02], [760, 0]];
  const lerpT = (T, x) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const a = T[i - 1], b = T[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return T[T.length - 1][1]; };
  const absorb = nm => lerpT(ABS, nm);
  const action = nm => absorb(nm) * (nm > 470 && nm < 530 ? 0.72 + 0.28 * Math.abs(nm - 500) / 30 : 1);
  const SPEC_COL = [[400, '#7E5CD8'], [440, '#4A62F0'], [480, '#36B4F0'], [510, '#46D27A'], [550, '#A8E040'], [580, '#F2E03A'], [610, '#FFA030'], [650, '#FF4A26'], [720, '#A01414']];
  const specCol = nm => { for (let i = 1; i < SPEC_COL.length; i++) if (nm <= SPEC_COL[i][0]) { const a = SPEC_COL[i - 1], b = SPEC_COL[i]; return RXmix(a[1], b[1], (nm - a[0]) / (b[0] - a[0])); } return SPEC_COL[SPEC_COL.length - 1][1]; };
  function RXmix(a, b, t) { const pa = [1, 3, 5].map(i => parseInt(a.substr(i, 2), 16)), pb = [1, 3, 5].map(i => parseInt(b.substr(i, 2), 16)); return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * clamp(t, 0, 1)).toString(16).padStart(2, '0')).join(''); }
  /* Engelmann's slide: a spectrum 400–720 nm spread over 800 µm; the filament lies along it */
  const ENG = { x0: -400, x1: 400, nm0: 400, nm1: 720, lam: 55, span: 900, speed: 4 };
  const nmAt = x => ENG.nm0 + (clamp(x, ENG.x0, ENG.x1) - ENG.x0) / (ENG.x1 - ENG.x0) * (ENG.nm1 - ENG.nm0);
  /* Spirogyra: cells 110 µm long, 36 µm wide, a ribbon chloroplast in two turns a cell */
  const SPI = { L: 110, W: 36, turns: 2, band: 5.5, spotR: 14, full: 0.168 };          // full: the share of the spot a ribbon fills where it crosses the middle
  const ribbonY = x => { const u = ((x % SPI.L) + SPI.L) % SPI.L / SPI.L, th = u * SPI.turns * TAU; return { y: Math.sin(th) * (SPI.W / 2 - 3.5), front: Math.cos(th) > 0 }; };
  function spotOnRibbon(sx, sy) { let hit = 0, n = 0; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const x = sx + i / 6 * SPI.spotR, y = (sy || 0) + j / 6 * SPI.spotR; if (i * i + j * j > 36) continue; n++; const R = ribbonY(x); if (R.front && Math.abs(y - R.y) < SPI.band / 2 + 0.5) hit++; } return n ? hit / n : 0; }
  /* the oxygen the filament makes along its length, relative (1 = the best-lit, best-absorbed spot) */
  const spotShare = p => Math.min(1, spotOnRibbon(p.spot, p.spotY) / SPI.full);      // how much green the spot lights, against the most it can
  function engSource(p, x) {
    if (p.light === 'spot') return Math.exp(-Math.pow((x - p.spot) / (2 * SPI.spotR), 2)) * spotShare(p);      // the oxygen spreads a little round the lit spot
    if (x < ENG.x0 || x > ENG.x1) return 0;
    if (p.light === 'white') return 0.66;
    if (p.light === 'green') return action(540);
    return action(nmAt(x));
  }
  const leafStarch = (o) => { if (!o.green) return 0; return (o.destarch ? 0 : 0.8) + (o.lit ? 0.22 * o.hours : 0); };
  const iodineBlue = s => 1 - Math.exp(-s / 0.35);

  /* ============================================================
     6. SIZE — agar cubes, and a cell that grows
     Alkali soaks into phenolphthalein agar as x = k√t, 2 mm in 10 minutes
     at 20 °C (a diffusion front: warmer, faster as D is). The share of a
     cube it has reached is 1 − (1 − 2x/L)³.
     A cell takes oxygen in through its surface (water outside holds 0.28 mol/m³
     at 20 °C; D = 2 × 10⁻⁹ m²/s) and uses it throughout (q, mol/m³/s). Its
     middle is fed only while R ≤ √(6DC/q) for a sphere, √(2DC/q) for a sheet's
     half-thickness, √(4DC/q) for a thread's radius; past that a core gets none.
     ============================================================ */
  const KF = 2 / Math.sqrt(600);
  const front = (t, Tc) => KF * Math.sqrt(Math.max(0, t) * ((Tc + 273.15) / 293.15 * eta(20) / eta(Tc)));
  const pinkFrac = (L_, x) => { const c = Math.max(0, L_ - 2 * x) / L_; return 1 - c * c * c; };
  const CUBES = [5, 10, 20, 30];
  const DOX = 2e-9, CS = 0.28;
  const DEMAND = {
    bacterium: { q: 1.7, name: 'a bacterium, growing fast', real: 1, realName: 'a real one: 2 µm' },
    busy: { q: 0.3, name: 'a muscle cell, working hard', real: 30, realName: 'a real muscle fibre: 60 µm' },
    resting: { q: 0.02, name: 'a resting body cell', real: 8, realName: 'a real body cell: 16 µm' },
    amoeba: { q: 0.005, name: 'an amoeba', real: 250, realName: 'a real amoeba: 0.5 mm' },
    egg: { q: 1.5e-4, name: 'a frog’s egg', real: 700, realName: 'a real frog’s egg: 1.4 mm' }
  };
  const SHAPE_K = { sphere: 6, flat: 2, thread: 4 };
  const Rmax = (q, shape) => Math.sqrt((SHAPE_K[shape] || 6) * DOX * CS / q) * 1e6;
  /* the three shapes hold the same volume as a sphere of radius R: a disc ten times as wide as it is thick,
     or a thread forty radii long */
  function shapeOf(shape, R) {
    if (shape === 'flat') { const a = R * Math.cbrt(4 / 150); return { a, Rd: 5 * a, len: 10 * a, sa: (2 * Math.PI * 25 * a * a + 2 * Math.PI * 5 * a * 2 * a), vol: 4 / 3 * Math.PI * R * R * R }; }
    if (shape === 'thread') { const a = R / Math.cbrt(30); return { a, len: 40 * a, sa: 2 * Math.PI * a * 40 * a + 2 * Math.PI * a * a, vol: 4 / 3 * Math.PI * R * R * R }; }
    return { a: R, len: 2 * R, sa: 4 * Math.PI * R * R, vol: 4 / 3 * Math.PI * R * R * R };
  }
  /* the starving core: how far in from the surface oxygen reaches (µm), for each shape; and the profile */
  function coreOf(shape, a, q) {
    const Rm = Rmax(q, shape); if (a <= Rm) return 0;
    const A = a * 1e-6, D = DOX, f = r0 => shape === 'sphere' ? q * A * A / (6 * D) + q * r0 * r0 * r0 / (3 * D * A) - q * r0 * r0 / (2 * D) - CS
      : shape === 'thread' ? q / (4 * D) * (A * A - r0 * r0) - q * r0 * r0 / (2 * D) * Math.log(A / r0) - CS
        : q * Math.pow(A - r0, 2) / (2 * D) - CS;
    let lo = 1e-12, hi = A;
    for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; }
    return (lo + hi) / 2 * 1e6;
  }
  /* oxygen, 0…1 of the water's, a fraction u of the way from the surface (0) to the middle (1) */
  function o2At(shape, a, q, u) {
    const A = a * 1e-6, r = A * (1 - u), r0 = coreOf(shape, a, q) * 1e-6, D = DOX;
    let c;
    if (shape === 'flat') { if (r0 > 0) { const del = A - r0, d = A - r; c = d >= del ? 0 : CS * Math.pow(1 - d / del, 2); } else c = CS - q * (A * A - r * r) / (2 * D); }
    else if (shape === 'thread') { if (r0 > 0) c = r <= r0 ? 0 : q / (4 * D) * (r * r - r0 * r0) - q * r0 * r0 / (2 * D) * Math.log(r / r0); else c = CS - q * (A * A - r * r) / (4 * D); }
    else { if (r0 > 0) c = r <= r0 ? 0 : q * r * r / (6 * D) + q * r0 * r0 * r0 / (3 * D * r) - q * r0 * r0 / (2 * D); else c = CS - q * (A * A - r * r) / (6 * D); }
    return clamp(c / CS, 0, 1);
  }
  const radiusOf = p => Math.pow(10, p.lr);
  function cellOf(p) {
    const R = radiusOf(p), D_ = DEMAND[p.demand] || DEMAND.busy, sh = shapeOf(p.shape, R), core = coreOf(p.shape, sh.a, D_.q);
    const coreVol = p.shape === 'sphere' ? Math.pow(core / sh.a, 3) : p.shape === 'thread' ? Math.pow(core / sh.a, 2) : core / sh.a;
    return { R, D: D_, sh, core, coreVol, rmax: Rmax(D_.q, p.shape), sav: sh.sa / sh.vol, centre: o2At(p.shape, sh.a, D_.q, 1), tDiff: Math.pow(sh.a * 1e-6, 2) / ((SHAPE_K[p.shape] || 6) * DOX) };
  }

  /* ============================================================
     SET-UPS AND PARAMETERS
     ============================================================ */
  const SETUPS = [
    { value: 'living', label: 'One living cell', teaches: ['B2.6'] },
    { value: 'membrane', label: 'What gets through a membrane?', teaches: ['B2.1'] },
    { value: 'wall', label: 'What a wall is for', teaches: ['B2.2'] },
    { value: 'nucleus', label: 'Whose cap?', teaches: ['B2.3'] },
    { value: 'mito', label: 'Cells that breathe', teaches: ['B2.4'] },
    { value: 'chloro', label: 'Where light makes food', teaches: ['B2.5'] },
    { value: 'size', label: 'Why cells are small', teaches: ['B2.6'] }
  ];
  const is = v => S => S.p.setup === v;
  const BASE = {
    setup: 'membrane', seed: 1, lapse: 120,
    fill: 'starch', cIn: 0.55, bath: 'iodine', cOut: 0.5, temp: 20,
    cells: 'both', salt: 0.9, treat: 'fresh', obj: 40,
    op: 'graft', nuc: 'cren', stalk: 'med', age: 'mature', recut: true, pace: 5,
    org: 'peas', mass: 10, bathT: 22, koh: true, tissue: 'pea',
    cexp: 'bubbles', dist: 20, colour: 'white', bicarb: 0.2, waterT: 20, shield: true, light: 'spectrum', spot: 55, destarch: true, foil: true, hours: 6, stage: 'iodine',
    cut: false, sz: 'cubes', out: 'none', fly: 'none', spotY: 0, win: 'bag', lr: 2, demand: 'busy', shape: 'sphere', auto: 0
  };
  const SETUP_DEFAULTS = { living: {}, membrane: { lapse: 120 }, wall: { lapse: 10, salt: 0.4 }, nucleus: {}, mito: { lapse: 60 }, chloro: { lapse: 10 }, size: { lapse: 120, lr: 2.15 } };
  function preset(o) { return Object.assign({}, BASE, SETUP_DEFAULTS[o.setup || BASE.setup] || {}, o, { pre: 1, auto: 0 }); }
  const DEALT = Object.assign(preset({ setup: 'living' }), { auto: 1 }), dealt = p => { const d = SETUP_DEFAULTS[p.setup] || {}; Object.keys(d).forEach(k => { if (p[k] === DEALT[k]) p[k] = d[k]; }); };   // the opening parameters take the set-up's own values

  /* ============================================================
     SETTING UP AND RUNNING
     ============================================================ */
  function setup(S) {
    S._places = null;                                   // a fresh start: the labels find their places again
    const p = S.p, first = S._lastSetup === undefined;
    // a new set-up chosen from the list, the tabs or a link opens with its own pace; a preset brings its own
    if (first ? p.auto && p.setup !== BASE.setup : (!p.pre && S._lastSetup !== p.setup)) Object.assign(p, SETUP_DEFAULTS[p.setup] || {});
    const fresh = p.pre; if (p.auto) dealt(p); p.pre = 0; p.auto = 0; S._lastSetup = p.setup;
    const idx = SETUPS.findIndex(s => s.value === p.setup);
    S._rng = rng(1000 + p.seed * 7919 + idx * 131);
    S.t = 0; S.ts = 0; S.hist = []; S._lastRec = -1; S.sim = null; S._slides = null; S._ver = (S._ver || 0) + 1;
    S.bag = null; S.onion = null; S.proto = null; S.rbc = null; S.pieces = null; S.day = 0; S.count = 0; S.bact = null; S.o2 = 0; S.o2dry = 0; S.iod = 0; S.sOn = 0; S.sOff = 0;
    if (p.setup === 'living') { if (fresh || S._lastS !== p.setup || S._ask === askKey(p)) { S.seen = {}; S.ph = 0; if (p.fly === 'none') S.fl = 0; } if (p.fly !== 'none' && p.fly === p.out) p.fly = 'none'; }
    if (p.setup === 'mito' && S._org !== p.org) { if (S._org != null && !fresh) p.tissue = p.org === 'maggots' ? 'leg' : TISSUE[p.tissue].plant ? p.tissue : 'pea'; S._org = p.org; }
    if (p.setup === 'membrane') { S.bag = bagStart(p); record(S, true); }
    if (p.setup === 'wall') {
      S.onion = onionCells(p.seed); S.proto = protoCells(p.seed); S.rbc = rbcCells(p.seed);
      // the slide was mounted in the solution a moment ago: the cells start as they were, in their own sap and in blood plasma
      S.onion.forEach(cl => { cl.vol = walled(cl.pi, piOut(0.9)).v; cl.sap = p.treat === 'boiled' ? 0.4 : 1; });
      S.proto.forEach(cl => { cl.vol = Math.min(cl.burstAt * 0.95, freeProto(cl.pi, piOut(0.9))); });
      S.rbc.forEach(b => { b.V = rbcV(0.9, b.V0); });
    }
    if (p.setup === 'nucleus') { S.pieces = acetPieces(p.op, p.nuc, p.age, p.stalk); record(S, true); }
    if (p.setup === 'mito') record(S, true);
    if (p.setup === 'chloro' && p.cexp === 'engelmann') engSetup(S);
    const newSetup = S._lastS !== p.setup; S._lastS = p.setup; if (window.A3_6B) a3().ask.sync(S, askKey(p), fresh || newSetup);
    if (p.setup === 'membrane') { S.sim = memSim(p.seed * 13 + 1); for (let i = 0; i < 30; i++) memStep(S.sim, memTargets(S), 0.05); }
    if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -1.45, phi: 0.3, dist: 2, target: [0, 0, 0], fov: 0.62 }); S.cam.minDist = 0.05; S.cam.maxDist = 40; S.camFor = p.setup; }
  }
  const askKey = p => [p.setup, p.setup === 'membrane' && p.temp, p.setup === 'mito' && [p.mass, p.bathT].join(), p.setup === 'wall' && p.cells, p.seed, p.fill, p.bath, p.fill === 'water' ? p.cOut : p.cIn, p.setup === 'wall' && p.salt, p.treat, p.op, p.nuc, p.stalk, p.age, p.org, p.koh, p.cexp, p.light, p.foil, p.destarch, p.colour, p.bicarb, p.sz, p.setup === 'living' && p.out, p.setup === 'size' && [p.lr, p.demand, p.shape].join()].join('|');
  function engSetup(S) {
    const r = S._rng, N = 560;
    S.bact = [];
    for (let i = 0; i < N; i++) { const near = r() < 0.7; S.bact.push({ x: (r() - 0.5) * ENG.span, y: near ? (r() - 0.5) * 240 : (r() - 0.5) * ENG.span, a: r() * TAU }); }
  }
  /* the history each plot draws from */
  function record(S, force) {
    const p = S.p;
    if (p.setup === 'membrane') { const B = S.bag, m = Math.floor(B.t / 30); if (!force && m === S._lastRec) return; S._lastRec = m; S.hist.push([B.t / 60, massPct(B), glucosePct(cOut(B, 'glucose')), cIn(B, 'iodine') * 1000, B.V, cIn(B, 'salt'), cOut(B, 'salt'), cIn(B, 'sucrose'), cOut(B, 'sucrose'), cIn(B, 'glucose')]); }
    if (p.setup === 'nucleus') { const m = Math.floor(S.day * 2); if (!force && m === S._lastRec) return; S._lastRec = m; S.hist.push([S.day].concat(S.pieces.map(pc => [pc.S.med, pc.S.cren]))); }
    if (p.setup === 'mito') { const m = Math.floor(S.ts / 60); if (!force && m === S._lastRec) return; S._lastRec = m; const R = respNow(S); S.hist.push([S.ts / 60, R.v1, R.v2, R.d]); }
    if (p.setup === 'chloro' && p.cexp === 'bubbles') { const m = Math.floor(S.ts / 15); if (!force && m === S._lastRec) return; S._lastRec = m; S.hist.push([S.ts / 60, S.count, waterAt(p, S.ts)]); }
  }
  const MAX_T = { membrane: 6 * 3600, wall: 3600, mito: 3600, chloro: 3600, size: 2 * 3600 };
  function step(S, dt) {
    if (S.p.setup === 'living') flight(S, dt);
    if (S._ask !== askKey(S.p)) { setup(S); return; }
    if (window.A3_6B && a3().ask.hold(S)) return;      // the student has changed the experiment: nothing runs until they have guessed again, or said they will just watch
    S.ran = (S.ran || 0) + dt;      // the page holds the lab until the student has answered
    const p = S.p, lapse = p.lapse || 1;
    S.t += dt;
    if (p.setup === 'membrane') {
      const B = S.bag;
      if (B.t < MAX_T.membrane) { let left = Math.min(dt * lapse, 60); while (left > 1e-9) { const h = Math.min(2, left); bagStep(B, h, p.temp); left -= h; } }
      S.ts = B.t; record(S);
      if (S.sim) memStep(S.sim, memTargets(S), Math.min(dt, 0.05));
    } else if (p.setup === 'wall') {
      const h = Math.min(dt * lapse * clamp(S.ts / 15, Math.min(1, 1.2 / lapse), 1), 30);      // red cells burst within seconds, so the clock starts slowly
      if (S.ts < MAX_T.wall) S.ts += h;
      const po = piOut(p.salt), kO = 1 - Math.exp(-h / ONION.tau), kP = 1 - Math.exp(-h / ONION.tauP), kR = 1 - Math.exp(-h / RBC.tau);
      S.onion.forEach(cl => {
        const eq = p.treat === 'boiled' ? 1 : walled(cl.pi, po).v;
        cl.vol += (eq - cl.vol) * kO;
        if (p.treat === 'boiled') cl.sap += (0.02 - cl.sap) * (1 - Math.exp(-h / 45));
      });
      S.proto.forEach(cl => { if (cl.burst) return; cl.vol += (freeProto(cl.pi, po) - cl.vol) * kP; if (cl.vol > cl.burstAt) cl.burst = true; cl.r = cl.r0 * Math.cbrt(cl.vol); });
      S.rbc.forEach(b => { if (b.lysed) return; b.V += (rbcV(p.salt, b.V0) - b.V) * kR; if (b.V > b.crit) b.lysed = true; });
      S._ver++;
    } else if (p.setup === 'nucleus') {
      const dd = Math.min(dt * p.pace, 2);
      if (S.day < 120) { let left = dd; while (left > 1e-9) { const h = Math.min(0.1, left); acetStep(S.pieces, h, p.recut); left -= h; S.day += h; } }
      record(S);
    } else if (p.setup === 'mito') {
      if (S.ts < MAX_T.mito && !full(S)) { const h = Math.min(MAX_T.mito - S.ts, dt * lapse, Math.max(0.2, (0.951 - respNow(S).v1) / Math.max(1e-6, respRate(p.org, p.bathT) * p.mass / 3600))); S.o2 += respRate(p.org, p.bathT) * p.mass * h / 3600; S.o2dry += respRate('dry', p.bathT) * DRY_G * h / 3600; S.ts += h; }
      record(S);
    } else if (p.setup === 'chloro') {
      if (p.cexp === 'bubbles') {
        const h = Math.min(dt * lapse, 30);
        if (S.ts < MAX_T.chloro) { S.ts += h; S.count += bubbles(p.dist, p.bicarb, waterAt(p, S.ts), p.colour) / 60 * h; }
        record(S);
      } else if (p.cexp === 'engelmann') { const h = Math.min(dt, 0.1) * ENG.speed; S.ts += h; engStep(S, h); if (p.light === 'spot') { const f = spotShare(p); if (f > 0.4) S.sOn += dt; else if (f < 0.08) S.sOff += dt; } } else if (S.iod > 0) S.iod += dt;
    } else if (p.setup === 'living') {
      S.ph = (S.ph || 0) + dt * lifeNow(S).energy;
    } else if (p.setup === 'size') {
      if (p.sz === 'cubes') S.ts = Math.min(1200, S.ts + dt * lapse);
    }
  }
  /* aerotactic bacteria: a biased random walk up the oxygen, as fast as they swim; at rest, their density
     follows exp(κ·O₂) — gathered where the filament makes most */
  const ENG_O2 = (p, x, y) => engSource(p, x) * Math.exp(-Math.max(0, Math.abs(y) - (p.light === 'spot' ? SPI.W : 44) / 2) / ENG.lam);
  function engStep(S, dt) {
    const p = S.p, r = S._rng, Dm = 800, chi = 4 * Dm, h = 4;
    S.bact.forEach(b => {
      const gx = (ENG_O2(p, b.x + h, b.y) - ENG_O2(p, b.x - h, b.y)) / (2 * h), gy = (ENG_O2(p, b.x, b.y + h) - ENG_O2(p, b.x, b.y - h)) / (2 * h);
      const s = Math.sqrt(2 * Dm * dt), nx = (r() + r() + r() - 1.5) * 2 * s, ny = (r() + r() + r() - 1.5) * 2 * s;
      const dx = chi * gx * dt + nx, dy = chi * gy * dt + ny;
      b.x = clamp(b.x + dx, -ENG.span / 2, ENG.span / 2); b.y = clamp(b.y + dy, -ENG.span / 2, ENG.span / 2);
      if (Math.abs(dx) + Math.abs(dy) > 0.01) b.a = Math.atan2(dy, dx);
    });
  }
  /* bacteria near the filament, in each colour band */
  function engCounts(S) {
    const p = S.p, bands = [['violet–blue', 400, 490], ['green', 490, 570], ['yellow–orange', 570, 640], ['red', 640, 720]], out = bands.map(b => ({ name: b[0], lo: b[1], hi: b[2], n: 0 }));
    let near = 0;
    (S.bact || []).forEach(b => { if (Math.abs(b.y) < 30) near++; if (Math.abs(b.y) > 60) return; const nm = nmAt(b.x); if (b.x < ENG.x0 || b.x > ENG.x1) return; out.forEach(o => { if (nm >= o.lo && nm < o.hi) o.n++; }); });
    return { bands: out, near };
  }

  /* how many gather in white light, once they have settled: the comparison for the green light */
  const WN = {}; function whiteNear(seed) { if (WN[seed] == null) { const S = { p: { light: 'white', seed }, _rng: rng(1000 + seed * 7919 + 5 * 131) }; engSetup(S); for (let i = 0; i < 160; i++) engStep(S, 0.4); WN[seed] = engCounts(S).near; } return WN[seed]; }

  /* ---------- molecules at the pore: they jostle, and cross as often as the permeabilities say ---------- */
  const MW = { half: 6, mem: 1.4, pore: 1.2, pores: [-3.7, 0.1, 3.8] };   // nm: half the window, half the wall, half a pore
  const MOL = {
    water: { r: 0.14, col: '#8FD4FA', v: 3.2 },
    glucose: { r: 0.44, col: '#F4C44E', v: 1.4 },
    sucrose: { r: 0.56, col: '#F49A48', v: 1.1 },
    salt: { r: 0.21, col: '#C6A2FF', v: 2.2 },
    iodine: { r: 0.3, col: '#B0561E', v: 1.8 },
    starch: { r: 0.66, col: '#DCD2B2', v: 0.18 }
  };
  function memSim(seed) { return { parts: [], chains: [], t: 0, r: rng(seed || 7), crossed: {}, recent: [] }; }
  const sideOf = p => p.x < 0 ? -1 : 1;
  function spawn(sim, k, side, edge) {
    const r = sim.r, m = MOL[k], x = edge ? side * (MW.half - 0.4 - r() * 0.8) : side * (MW.mem + m.r + 0.3 + r() * (MW.half - MW.mem - m.r - 0.6));
    const p = { k, x, y: (r() - 0.5) * 2 * (MW.half - 0.5), vx: 0, vy: 0, a: r() * TAU, w: (r() - 0.5) * 2, fade: edge ? 0 : 1, leave: false, cross: null, n: k === 'salt' ? (r() < 0.5 ? 'Na' : 'Cl') : '' };
    sim.parts.push(p); return p;
  }
  function chain(sim, x, y) {
    const pts = [], r = sim.r; let a = r() * TAU;
    for (let i = 0; i < 18; i++) { pts.push([x, y]); a += (r() - 0.5) * 0.9; x += Math.cos(a) * 1.1; y += Math.sin(a) * 1.1; }
    sim.chains.push({ pts, ph: r() * TAU });
  }
  /* tgt: { counts: {k: [inside, outside]}, rates: {k: [into the bag, out of it] per s}, starch: n } */
  function memStep(sim, tgt, dt) {
    const r = sim.r; sim.t += dt;
    const nCh = tgt.starch || 0;
    while (sim.chains.length < nCh) chain(sim, -MW.half + 0.8 + r() * 2.5, (r() - 0.5) * 8);
    while (sim.chains.length > nCh) sim.chains.pop();
    sim.chains.forEach(ch => {
      ch.pts.forEach(q => { q[0] += (r() - 0.5) * 1.5 * dt; q[1] += (r() - 0.5) * 1.5 * dt; });
      for (let it = 0; it < 2; it++) for (let i = 1; i < ch.pts.length; i++) { const a = ch.pts[i - 1], b = ch.pts[i], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, e = (d - 1.1) / d * 0.5; a[0] += dx * e; a[1] += dy * e; b[0] -= dx * e; b[1] -= dy * e; }
      ch.pts.forEach(q => { q[0] = clamp(q[0], -MW.half * 1.6, -MW.mem - 0.9); q[1] = clamp(q[1], -MW.half * 1.5, MW.half * 1.5); });
    });
    Object.keys(tgt.rates || {}).forEach(k => {
      const [rin, rout] = tgt.rates[k];
      [[rin, 1, -1], [rout, -1, 1]].forEach(([rate, from, to]) => {
        if (!(rate > 0)) return;
        let n = rate * dt; while (n > 0) { if (r() < Math.min(1, n)) startCross(sim, k, from, to); n -= 1; }
      });
    });
    Object.keys(tgt.counts || {}).forEach(k => {
      [[-1, 0], [1, 1]].forEach(([side, idx]) => {
        const want = Math.round(tgt.counts[k][idx]);
        const here = sim.parts.filter(p => p.k === k && !p.leave && (p.cross ? p.cross.to === side : sideOf(p) === side));
        if (here.length < want) for (let i = here.length; i < want; i++) spawn(sim, k, side, sim.t > 0.2);
        else if (here.length > want) here.filter(p => !p.cross).sort((a, b) => Math.abs(b.x) - Math.abs(a.x)).slice(0, here.length - want).forEach(p => { p.leave = true; });
      });
    });
    sim.parts.forEach(p => {
      const m = MOL[p.k];
      if (p.fade < 1 && !p.leave) p.fade = Math.min(1, p.fade + dt * 2.5);
      if (p.leave) { p.fade -= dt * 1.6; p.x += sideOf(p) * dt * 1.5; }
      if (p.cross) {
        const c = p.cross; c.t += dt;
        const u = clamp(c.t / c.dur, 0, 1), x0 = c.from * (MW.mem + m.r + 0.4), x1 = c.to * (MW.mem + m.r + 0.4);
        if (u < 0.3) { const s = u / 0.3; p.x = c.sx + (x0 - c.sx) * s; p.y = c.sy + (c.y - c.sy) * s; }
        else if (u < 0.8) { const s = (u - 0.3) / 0.5; p.x = x0 + (x1 - x0) * s; p.y = c.y + Math.sin(s * 9) * 0.12; }
        else { const s = (u - 0.8) / 0.2; p.x = x1 + c.to * s * 1.2; }
        if (u >= 1) p.cross = null;
        return;
      }
      p.vx = p.vx * 0.86 + (r() - 0.5) * m.v * 0.9; p.vy = p.vy * 0.86 + (r() - 0.5) * m.v * 0.9;
      p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt;
      const s = sideOf(p), lim = MW.mem + m.r;
      if (s < 0 && p.x > -lim) { p.x = -lim; p.vx = -Math.abs(p.vx); }
      if (s > 0 && p.x < lim) { p.x = lim; p.vx = Math.abs(p.vx); }
      if (!p.leave && Math.abs(p.x) > MW.half - m.r) { p.x = s * (MW.half - m.r); p.vx = -p.vx; }
      if (Math.abs(p.y) > MW.half - m.r) { p.y = Math.sign(p.y) * (MW.half - m.r); p.vy = -p.vy; }
      if (s < 0 && p.k !== 'iodine') sim.chains.forEach(ch => ch.pts.forEach(q => { const dx = p.x - q[0], dy = p.y - q[1], d = Math.hypot(dx, dy); if (d < 0.7 + m.r && d > 1e-6) { p.x = q[0] + dx / d * (0.7 + m.r); p.y = q[1] + dy / d * (0.7 + m.r); } }));
    });
    sim.parts = sim.parts.filter(p => !(p.leave && p.fade <= 0));
    sim.recent = sim.recent.filter(e => sim.t - e.t < 60);
  }
  function startCross(sim, k, from, to) {
    const cand = sim.parts.filter(p => p.k === k && !p.cross && !p.leave && sideOf(p) === from);
    if (!cand.length) return;
    let best = null, bd = 1e9, py = 0;
    cand.forEach(p => MW.pores.forEach(y => { const d = Math.hypot(Math.abs(p.x) - MW.mem, p.y - y); if (d < bd) { bd = d; best = p; py = y; } }));
    if (!best || bd > 5) return;
    const m = MOL[k];
    best.cross = { from, to, y: py + (sim.r() - 0.5) * Math.max(0, (MW.pore - m.r) * 1.4), t: 0, dur: 0.5 + 2.2 * m.r / m.v * 3, sx: best.x, sy: best.y };
    const c = sim.crossed[k] || (sim.crossed[k] = [0, 0]); c[to < 0 ? 0 : 1]++;
    sim.recent.push({ k, to, t: sim.t });
  }
  /* ---------- the membrane window: how many of each molecule on each side, how often they cross ---------- */
  const MCAP = { glucose: 9, sucrose: 8, salt: 12, iodine: 7 };
  function memTargets(S) {
    const B = S.bag, p = S.p, counts = { water: [22, 22] }, rates = {};
    const jv = clamp(B.Jv * 0.35, -4, 4);
    rates.water = [2.5 + Math.max(0, jv), 2.5 + Math.max(0, -jv)];
    ['glucose', 'sucrose', 'salt', 'iodine'].forEach(k => {
      const ref = Math.max(B.c0.in[k], B.c0.out[k]); if (!(ref > 0)) return;
      const ci = cIn(B, k) / ref, co = cOut(B, k) / ref;
      counts[k] = [MCAP[k] * ci, MCAP[k] * co];
      const v = 1.6 * Math.sqrt(SOLUTES[k].P / 1.5e-6) * (p.lapse >= 60 ? 1 : 0.5);
      rates[k] = [v * co, v * ci];
    });
    return { counts, rates, starch: p.fill === 'starch' ? 3 : 0 };
  }

  /* ============================================================
     THE STAGE, in GL3 — the experiment on the left; on the right a window into what it is made of
     ============================================================ */
  const mono = (s, w) => (w || 500) + ' ' + s + 'px "IBM Plex Mono",monospace';
  const fmtN = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const fmtT = s => s > 0 && s < 60 ? s.toFixed(0) + ' s' : s < 3600 ? (s / 60).toFixed(s < 600 ? 1 : 0) + ' min' : (s / 3600).toFixed(2) + ' h';
  const fmtUm = v => v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 0 : 2) + ' mm' : v >= 10 ? v.toFixed(0) + ' µm' : v >= 1 ? v.toFixed(1) + ' µm' : (v * 1000).toFixed(0) + ' nm';
  const g3 = () => window.A3_6B ? window.A3_6B.GL() : null, a3 = () => window.A3_6B, nrm = n => { const l = Math.hypot(...n); return n.map(x => x / l); };

  /* ---------- one living cell: what is left of each job, hours after a part has gone ----------
     rough sizes only, from textbook times: a freed cell in pure water bursts in about a minute; a cell with no membrane is empty in half a minute;
     without mitochondria its energy is down to a trickle in minutes (what fermenting sugar gives); a leaf cell's stored sugar and starch last about two days;
     a leaf's proteins are half replaced in about ten days, and copies of the instructions run out sooner */
  const SPAN = { none: 1, wall: 90 / 3600, memb: 30 / 3600, mito: 10 / 60, chl: 96, nuc: 40 * 24 }, RUN = { none: 1, wall: 9, memb: 8, mito: 9, chl: 13, nuc: 13 };
  function life(out, h) {
    const e = tau => Math.exp(-h / tau), L = { made: 1, sugar: 1, energy: 1, broken: 0.04, inside: 1, swell: 0 };
    if (out === 'wall') { L.swell = clamp(h / SPAN.wall, 0, 1); if (L.swell > 0.72) { const k = 1 - (L.swell - 0.72) / 0.28; Object.assign(L, { made: k, sugar: k, energy: k, inside: k, broken: 1 - k * 0.96 }); } }
    if (out === 'memb') { const k = e(9 / 3600); Object.assign(L, { made: k, sugar: k, energy: k, inside: k }); }
    if (out === 'mito') L.energy = 0.06 + 0.94 * e(1.5 / 60);
    if (out === 'chl') { L.made = 0; L.sugar = clamp(1 - h / 48, 0, 1); L.energy = h < 42 ? 1 : 0.02 + 0.98 * Math.exp(-(h - 42) / 9); }
    if (out === 'nuc') { L.broken = 1 - 0.96 * e(240); L.made = 1 - L.broken * 0.95; L.energy = 1 - 0.8 * L.broken; L.sugar = Math.min(1, L.made * 1.4); }
    return L;
  }
  const harm = S => clamp((S.ran || 0) / RUN[S.p.out], 0, 1), hoursOf = S => harm(S) * SPAN[S.p.out], lifeNow = S => life(S.p.out, hoursOf(S));
  const clockOf = h => h < 1 / 60 ? Math.round(h * 3600) + ' seconds' : h < 1 ? (h * 60).toFixed(1) + ' minutes' : h < 48 ? Math.round(h) + ' hours' : Math.round(h / 24) + ' days';
  /* flying into a part: S.flk is the part, S.fl how far in (0 outside … 1 inside); it moves whether or not a question is open */
  function flight(S, dt) { const p = S.p; if (p.fly !== 'none' && p.fly !== p.out && (S.flk === p.fly || !(S.fl > 0))) { S.flk = p.fly; S.fl = Math.min(1, (S.fl || 0) + dt / 2.6); if (S.fl > 0.9) (S.seen = S.seen || {})[p.fly] = 1; } else S.fl = Math.max(0, (S.fl || 0) - dt / 1.5); }
  const seenN = S => Object.keys(S.seen || {}).length;

  /* ---------- the student predicts first: a question for every set-up, its answers, and which the model gives ---------- */
  /* the flow of every experiment: a question; the apparatus waits at time zero until the student answers; it runs;
     and the answer is judged only when the evidence is in (A3.ask keeps the question as it was asked; the page asks it) */
  const Q = S => a3() && S._lastS === S.p.setup ? a3().ask.get(S, question, evidence) : null;
  function evidence(S, A) {
    const p = S.p;
    if (p.setup === 'membrane') return p.fill === 'starch' && p.bath === 'iodine' ? S.ts >= 600 && boundOf(S.bag) > 0.3 : S.ts >= 1800;
    if (p.setup === 'wall') return S.ts >= 120;
    if (p.setup === 'nucleus') return S.day >= 100;
    if (p.setup === 'mito') return S.ts >= 1200 || full(S);
    if (p.setup === 'chloro') return p.cexp === 'bubbles' ? S._free ? S.ran > 1.2 : Math.abs(p.dist - A.to) <= 1.5 && S.ran > 1.2 : p.cexp === 'engelmann' ? p.light === 'spot' ? S.sOn > 2 && S.sOff > 2 : S.ran > (p.light === 'green' ? 9 : 5) : S.iod > 2.4;
    if (p.setup === 'living') return p.out === 'none' ? !!(S.seen && S.seen.mito) && seenN(S) >= 2 && !(S.fl > 0 && S.fl < 0.9) : harm(S) >= 0.85;
    return p.sz === 'cubes' ? p.cut && S.ts >= 1200 : S.ran > 2.4;
  }
  const FATE = { wall: 0, memb: 1, nuc: 2, mito: 3, chl: 4 }, PART = { none: 'nothing', wall: 'the cell wall', memb: 'the membrane', nuc: 'the nucleus', mito: 'the mitochondria', chl: 'the chloroplasts' };
  function question(S) {
    const p = S.p;
    if (p.setup === 'membrane') {
      if (p.fill === 'starch' && p.bath === 'iodine') return { q: 'Starch and glucose are in the bag, iodine is outside. What gets through?', o: ['only small ones', 'all three', 'nothing'], a: 0 };
      const m = massPct(bagRun(p, 30)); return { q: 'What will the bag’s mass do in half an hour?', o: ['go up', 'go down', 'hardly change'], a: Math.abs(m) < 1.5 ? 2 : m > 0 ? 0 : 1 };
    }
    if (p.setup === 'wall' && p.cells === 'onion') { const po = piOut(p.salt), no = p.treat === 'noWall', v = p.treat === 'boiled' ? 1 : no ? freeProto(ONION.pi, po) : walled(ONION.pi, po).v, v0 = no ? 1.2 : 1.02; return { q: (p.treat === 'boiled' ? 'This onion skin was boiled first. ' : no ? 'The wall is digested away. ' : '') + 'What will the onion cells do in ' + p.salt.toFixed(2) + ' % salt?', o: ['swell and burst', 'shrink', 'hardly change'], a: no && fracBurstProto(p.salt) > 0.5 ? 0 : v < v0 * 0.95 ? 1 : 2 }; }
    if (p.setup === 'wall' && p.cells === 'blood') { const v = rbcV(p.salt) / 90; return { q: 'What will the red blood cells do in ' + p.salt.toFixed(2) + ' % salt?', o: ['swell and burst', 'shrink', 'hardly change'], a: fracLysed(p.salt) > 0.5 ? 0 : v < 0.93 ? 1 : 2 }; }
    if (p.setup === 'wall') { const rb = fracLysed(p.salt) > 0.05, on = p.treat === 'noWall' && fracBurstProto(p.salt) > 0.05; return { q: 'Which cells will start to burst in ' + p.salt.toFixed(2) + ' % salt?', o: ['red cells', 'onion', 'both', 'neither'], a: rb && on ? 2 : rb ? 0 : on ? 1 : 3 }; }
    if (p.setup === 'nucleus') { if (p.op === 'pieces') return { q: 'Cap, stalk and base are cut apart. Which piece can keep growing caps?', o: ['the cap', 'the stalk', 'the base', 'all three'], a: 2 }; const c = aheadOf(S).map(q => q.caps[q.caps.length - 1]).filter(Boolean).sort((a, b) => b.day - a.day)[0]; return { q: { decap: 'The cap is cut off. What will grow by day 100?', pieces: 'Cap, stalk and base are apart. What cap is growing by day 100?', graft: 'One kind’s stalk, the other’s nucleus. Whose cap is growing by day 100?', two: 'One stalk, a nucleus of each kind. What cap grows by day 100?' }[p.op], o: ['smooth cap', 'notched cap', 'in between', 'no cap'], a: !c ? 3 : c.f < 0.25 ? 0 : c.f > 0.75 ? 1 : 2 }; }
    if (p.setup === 'mito') return { q: 'Which pink drop will move the most in 20 minutes?', o: ['the ' + RESP.org[p.org].name.split(' ').pop(), 'dry peas', 'none of them'], a: respRate(p.org, p.bathT) * (p.koh ? 1 : 1 - RESP.org[p.org].rq) < 1e-6 ? 2 : 0 };
    if (p.setup === 'chloro') {
      if (p.cexp === 'bubbles') { const T = p.waterT, far = p.dist <= 34, to = far ? p.dist * 2 : Math.round(p.dist / 2), a = bubbles(p.dist, p.bicarb, T, p.colour), b = bubbles(to, p.bicarb, T, p.colour), k = far ? (a > 0.05 ? b / a : 1) : (a + 0.05) / (b + 0.05); return { to, from: p.dist, n0: a, col: p.colour, far, q: (far ? 'Move the lamp twice as far away, to ' : 'Bring the lamp twice as close, to ') + to + ' cm. What happens to the bubbles?', o: far ? ['stay the same', 'about half', 'a third or less'] : ['stay the same', 'about double', 'three times or more'], a: k > 0.8 ? 0 : k > 0.36 ? 1 : 2 }; }
      if (p.cexp === 'engelmann') return p.light === 'spectrum' ? { q: 'These bacteria swim to oxygen. In which light will they crowd?', o: ['red and blue', 'green', 'all alike'], a: 0 } : p.light === 'spot' ? { q: 'One spot of light on a green cell. Where will the bacteria gather?', o: ['anywhere lit', 'only on green'], a: 1 } : p.light === 'green' ? { q: 'Only green light now. Next to white light, how many bacteria will come to the thread?', o: ['more', 'as many', 'fewer'], a: 2 } : { q: 'White light on the whole green cell. Where will the bacteria gather?', o: ['at one end', 'all along it', 'nowhere near it'], a: 1 };
      const B = leafBlue(p), lit = B.lit > 0.45, cov = (p.foil ? B.foil : B.lit) > 0.45; return { q: 'Iodine turns starch blue-black. Which part of this leaf will turn?', o: ['green and lit', 'all the green', 'whole leaf', 'none'], a: lit ? (p.foil && !cov ? 0 : 1) : 3 };
    }
    if (p.setup === 'living') return p.out === 'none' ? { q: 'Which part of this living cell gets the energy out of its food?', o: ['the nucleus', 'the chloroplasts', 'the mitochondria', 'the wall'], a: 2 } : { q: 'Take ' + PART[p.out] + ' out of this living cell. What goes wrong first?', o: ['it bursts', 'its insides leak out', 'worn parts are not replaced', 'its parts stop moving', 'no new sugar is made'], a: FATE[p.out] };
    if (p.sz === 'cubes') return { q: 'Agar cubes soak in pink dye for 20 minutes. Which will be pink right to the middle?', o: ['all four', 'only the 5 mm', 'none'], a: 1 };
    return { q: 'Does oxygen reach the middle of this cell?', o: ['yes, all of it', 'no, it starves'], a: cellOf(p).core > 0 ? 1 : 0 };
  }
  const said = S => S.ran > 0 ? 0 : -1;
  const pills = (S, g, Ly) => a3().ask.pills(S, g, Ly, Q(S));

  function lay(g, S) { const p = S.p, l = lay0(g, S); if (l.mainH && p.setup === 'chloro' && p.cexp === 'engelmann') { l.mainH = Math.round(l.H * 0.36); l.R = Math.min((l.H - l.mainH - 44) / 2, l.W / 2 - 12); l.c = [[l.W / 2, l.H - l.R - 10]]; } else if (l.mainH && p.setup === 'chloro' && p.cexp === 'bubbles') l.tl = 1; return l; }      // on a phone the evidence is in the round window: it takes the room
  function lay0(g, S) { const p = S.p; return a3().lay(g, p.setup === 'living' || (p.setup === 'chloro' && p.cexp === 'leaf') || (p.setup === 'size' && p.sz === 'cell') ? 0 : p.setup === 'wall' && p.cells === 'both' ? 2 : 1, { over: 1, k: p.setup === 'chloro' && p.cexp === 'engelmann' ? 0.20 : 0.17 }); }
  const BRIEF = [[/^the bag’s wall.*/, 'the bag’s wall'], [/^a real cell.*/, 'a cell’s membrane'], [/^inside the stalk.*/, 'inside the stalk'], [/ · \d+ % mitochondria$/, ''], [/^the cut stem.*/, 'the cut stem'], [/^Spirogyra.*/, 'Spirogyra'], [/^a green thread.*/, 'a green thread'], [/^the two smallest.*/, 'the smallest two']];      // a phone has room for a few words over the round window
  const rim = (g, Ly, i, title, bar) => a3().rim(g, Ly, i, Ly.over && title ? BRIEF.reduce((t, [a, b]) => t.replace(a, b), title) : title, bar), wide = (f, Ly) => a3().wide(f, Ly), av = (S, Ly) => a3().ask.avoid(S, Ly, Q(S));
  const uni = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u);

  /* ---------- 1 · the bag in the beaker, and one pore of its wall ---------- */
  function bathTint(p, B) { return p.bath === 'iodine' ? RXmix('#E4EEF2', '#C07A22', clamp(cOut(B, 'iodine') / 0.001, 0, 1) * 0.85) : p.bath === 'sucrose' ? '#DDEBF0' : '#CFE6F2'; }
  function bagTint(p, B) { return p.fill === 'starch' ? RXmix('#ECEAE0', '#14183C', boundOf(B)) : p.fill === 'water' ? '#C4DCE6' : '#D9E4E2'; }
  const DIAL = [-0.055, -0.131, 0.028], dialA = T => -2.2 + (T - 10) / 30 * 4.4, SYR = [0.135, -0.02, 0];
  function drawMembrane(S, g, Ly) {
    const p = S.p, G = g3(), rect = Ly.rect, B = S.bag, test = p.fill === 'starch' || p.fill === 'salt';
    const sc = G.scene(S, 'mem|' + p.fill + p.bath + (Ly.nar ? 'n' : ''), K => {
      K.lab({ w: 1.2, d: 0.7, turn: 0.9 }); const A = a3(), hp = K.hotplate({ at: [0, 0, 0] }), dial = K.group({ at: DIAL }); K.cyl(0.0135, 0.010, 'plastic', { in: dial, dir: [0, -1, 0], m: { color: '#22262D' } }); K.box([0.0022, 0.002, 0.009], 'matt', { in: dial, at: [0, -0.0105, 0.006], m: { color: '#FFB27A' } });
      const bk = K.beaker(0.036, 0.125, { at: [0, 0.01, hp.top], scale: false }); K.rod([-0.062, 0.01, hp.top + 0.129], [0.062, 0.01, hp.top + 0.129], 0.0028, 'glass', { m: { opacity: 0.5, color: '#CFE8F0' } }); const bag = A.visking(K, { at: [0, 0.01, hp.top + 0.0225] });
      const mt = K.meter('MASS OF THE BAG', { at: [-0.150, -0.060, 0], rot: [0, 0, -0.16], w: 0.082, h: 0.054 }); K.cable([[-0.120, -0.045, 0.02], [-0.10, 0.02, 0.10], [-0.085, 0.01, 0.185], [-0.062, 0.01, 0.19]], '#22262D');
      const sy = A.syringe(K, { at: SYR }), tube = test ? K.testTube(0.0085, 0.085, { at: [0.125, -0.095, 0.012] }) : null; if (test) { K.box([0.05, 0.034, 0.026], 'wood', { at: [0.125, -0.095, 0.013] }); }
      return s => { const q = s.p, b = s.bag, r = Math.sqrt(b.V * 1e-6 / (Math.PI * TUBE.len / 100)) * 1.02, sl = clamp(1 - (b.V / b.Vmax - 0.6) / 0.37, 0, 1); hp.heat(q.temp); dial.rotation.y = dialA(q.temp); bk.fill(0.104, bathTint(q, b), q.bath === 'iodine' ? 0.42 : 0.26); bag.set(r, sl, bagTint(q, b), q.fill === 'starch' ? 0.9 : 0.34); mt.show(bagMass(b).toFixed(2), 'g', '#7CF0B0', (massPct(b) >= 0 ? '+' : '') + massPct(b).toFixed(1) + ' %'); sy.set(q.fill === 'water' && q.bath === 'sucrose' ? q.cOut : q.fill === 'water' ? 0 : q.cIn, q.fill === 'salt' ? '#DCE8F0' : '#F3D28C');
        if (tube) { if (q.fill === 'starch') tube.fill(0.045, benedict(glucosePct(cOut(b, 'glucose')))[2], 0.9); else tube.fill(0.045, RXmix('#DCE6EA', '#FFFFFF', 0.5), 0.2 + 0.75 * clamp(cOut(b, 'salt') / 0.02, 0, 1)); } };
    }, { id: 'membrane', focus: [0, 0, 0.08], radius: 0.36, frame: wide(Ly.mainH ? [[-0.090, -0.13, 0.01], [0.160, 0.05, 0.225]] : [[-0.190, -0.13, 0], [0.165, 0.05, 0.235]], Ly), view: { theta: -1.45, phi: 0.24 } });
    G.draw(g, S, sc, { rect, bg: '#141A24' }); const a = dialA(p.temp), str = p.fill === 'water' ? (p.bath === 'sucrose' ? 'cOut' : null) : 'cIn', zs = u => 0.0232 + 0.075 * (0.08 + 0.84 * u) + 0.083, hs = [SYR[0], SYR[1], zs(str ? p[str] : 0)];
    G.handle(g, S, [DIAL[0] + Math.sin(a) * 0.010, DIAL[1] - 0.011, DIAL[2] + Math.cos(a) * 0.010], 'temp', { r: 12 }); if (str) G.handle(g, S, hs, 'str', { r: 12 });
    G.labels(g, S, [{ at: [0, -0.002, 0.125], text: 'the bag', sub: p.fill === 'starch' ? 'starch and glucose' : { sucrose: 'sucrose', salt: 'salt', water: 'water' }[p.fill] + (str === 'cIn' ? ' ' + p.cIn.toFixed(2) + ' M' : ''), side: 'l', r: 12 }, str && { at: hs, text: str === 'cIn' ? 'strength in the bag' : 'strength outside', sub: Ly.nar ? '' : p[str].toFixed(2) + ' M · drag', side: 't', r: 12, colour: '#FFD36B' }, !Ly.nar && { at: [0.036, 0, 0.15], text: p.bath === 'iodine' ? 'iodine solution' : p.bath === 'sucrose' ? 'sucrose solution' : 'water', side: 'r' }, test && !Ly.nar && { at: [0.125, -0.103, 0.045], text: p.fill === 'starch' ? 'sugar test' : 'salt test', sub: p.fill === 'starch' ? benedict(glucosePct(cOut(B, 'glucose')))[1] : cOut(B, 'salt') > 0.004 ? 'cloudy: salt is out' : 'clear: none yet', side: 'b', r: 26 }], { rect, avoid: av(S, Ly) });
    const [cx, cy] = Ly.c[0], R = Ly.R; if (p.win === 'cell') { const cam = a3().porthole(S, g, { id: 'bil', key: 'bilayer', cx, cy, R, bg: '#16283A', cam: { theta: -1.40, phi: 0.22, dist: 24.2, target: [0, 0, 0] }, scene: { focus: [0, 0, 0], radius: 8, env: 0.7, key: 2.2, light: [-0.4, -0.9, 0.7] }, build: K => { const b = a3().bilayer(K); return s => b.step(s.t); } }); if (!Ly.nar) G.labels(g, S, [{ at: [1.2, -1, 4.6], text: 'two layers of fat', side: 'r' }, { at: [0.9, -0.8, 1.5], text: 'water channel', side: 'r' }, { at: [0.9, -0.8, -2.4], text: 'glucose carrier', sub: 'opens one side, then the other', side: 'r' }], { cam, rect: { x: cx - R, y: cy - R, w: 2 * R, h: 2 * R } }); rim(g, Ly, 0, 'a real cell’s membrane: doors, not holes', [2, R / MW.half, '2 nm']); } else { const cam = a3().porthole(S, g, { id: 'pore', key: 'pore|' + p.seed, cx, cy, R, bg: '#16283A', cam: { theta: -1.44, phi: 0.10, dist: 24.2, target: [0, 0, 0] }, scene: { focus: [0, 0, 0], radius: 8, env: 0.7, key: 2.2, light: [-0.4, -0.9, 0.7] }, build: K => { const u = a3().pores(K, MW); return s => u(s.sim, s.p.fill === 'starch' ? boundOf(s.bag) : 0); } });
    if (!Ly.nar) G.labels(g, S, [p.fill === 'starch' && { at: [-3.4, -0.6, 0.2], text: 'starch', sub: 'a giant chain', side: 'b', r: 26 }, { at: [0, -1, 2], text: 'pore', sub: '2.4 nm', side: 'r' }], { cam, rect: { x: cx - R, y: cy - R, w: 2 * R, h: 2 * R } });
    const ctx = g.ctx; ctx.save(); ctx.font = '700 11.5px "IBM Plex Sans",sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#EAF1FF'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(5,8,15,.8)'; (Ly.nar ? [['in', -0.46], ['out', 0.46]] : [['in the bag', -0.52], ['outside', 0.52]]).forEach(([t, u]) => { ctx.strokeText(t, cx + u * R, cy + R * (Ly.nar ? -0.62 : 0.80)); ctx.fillText(t, cx + u * R, cy + R * (Ly.nar ? -0.62 : 0.80)); }); ctx.restore(); rim(g, Ly, 0, 'the bag’s wall, to size, slowed a billion times', [2, R / MW.half, '2 nm']); }
    a3().quiz.chip(g, cx, cy + R + (Ly.nar ? 45 : 54), p.win === 'cell' ? 'back to the bag' : 'see a real cell’s membrane', 'win', Ly);
  }

  /* ---------- 2 · a cell with a wall and a cell without, in the same salt ---------- */
  const TRUE = [0.30, -0.10, -0.47], PIP = [[-0.10, -0.40, 1.02], [0.24, -0.16, 0.42]];
  function drawWall(S, g, Ly) {
    const p = S.p, G = g3(), W = wallStats(S), rect = Ly.rect, n = nrm([0, -0.93, 0.36]), q = 1 / 62, no = p.treat === 'noWall', XO = -0.50, XR = 0.92;
    const sc = G.scene(S, 'wall|' + (no ? 'n' : 'w'), K => {
      K.fluid('#3E7C86', '#0A1D26'); const T = K.T, A = a3(), pl = new T.Plane(new T.Vector3(...n).negate(), 0.02), a = K.group({ at: [XO, 0, 0] }), b = K.group({ at: [XR, 0, 0.02], rot: [0.72, 0.22, 0] }); a.scale.setScalar(q); b.scale.setScalar(0.095); const on = A.onionSkin(K, { in: a, plane: pl, n }), tr = K.group({ at: TRUE, rot: [0.72, 0.22, 0] }), rt = A.redCell(K, { in: tr, plane: new T.Plane(new T.Vector3(0, 1, 0), 99), n: [0, -1, 0] }), rc = A.redCell(K, { in: b, plane: new T.Plane(new T.Vector3(0, 1, 0), 99), n: [0, -1, 0] }), caps = []; K.root.traverse(o => { if (o.material && o.material.uniforms && o.material.uniforms.d) caps.push(o.material); }); caps.forEach(m => { m.uniforms.d.value = 0.02; }); tr.scale.setScalar(q);
      const u = PIP[0], v = PIP[1], dir = [v[0] - u[0], v[1] - u[1], v[2] - u[2]], L = Math.hypot(...dir); K.lathe([[0.08, -0.1], [0.08, L * 0.45], [0.055, L * 0.66], [0.022, L * 0.88], [0.012, L]], 'glass', { at: u, dir, order: 5, m: { opacity: 0.16, userData: { rim: 0.75 } } }); const br = K.lathe([[0, 0], [0.07, 0], [0.07, L * 0.45], [0.047, L * 0.66], [0.016, L * 0.88], [0, L * 0.99]], 'liquid', { at: u, dir, order: 4, m: { color: '#F6A6C8', opacity: 0.3 } });
      const r = A.rng6b(7), I = Array.from({ length: 260 }, () => [r(), r(), r(), r()]), na = K.swarm(260, 0.011, 'gloss', { cast: false, m: { color: '#FFD0E4' } }), wt = K.swarm(60, new T.SphereGeometry(0.014, 10, 8).scale(0.7, 0.7, 1.5), 'liquid', { order: 6, m: { color: '#9FE4FF', opacity: 0.9 } }), Q = new T.Quaternion(), Z = new T.Vector3(0, 0, 1), D = new T.Vector3(); let burst = null;
      return s => { const w = wallStats(s), sp = s.p, br2 = w.lysPct > 50; if (br2) { if (burst == null) burst = s.t; } else burst = null; if (s.t < 0.2) burst = br2 ? s.t : null; on.pose({ v: clamp(w.onionV || 1, 0.1, 1.5), sap: s.onion[0].sap, wall: !no, burst: no && w.burstPct > 50 }); b.visible = sp.cells !== 'onion'; a.visible = sp.cells !== 'blood'; const rp = { V: Number.isFinite(w.rbcV) && w.rbcV > 0 ? w.rbcV : 147, lysed: br2, since: burst == null ? 0 : s.t - burst }; rc.pose(rp); rt.pose(rp); tr.visible = sp.cells === 'both';
        const N = Math.round(sp.salt / 5 * 230) + (sp.salt > 0 ? 6 : 0); I.forEach((c, i) => { const X = -1.5 + 3.1 * ((c[0] + s.t * 0.006 * (c[3] - 0.5)) % 1 + 1) % 3.1, Y = 0.55 + c[1] * 0.9, z = -0.75 + 1.6 * c[2]; na.at(i, X, Y * (i & 1 ? 1 : -0.75), z, 1); }); na.done(N); br.material.opacity = 0.12 + 0.5 * sp.salt / 5;
        const fl = (v0, x0, R, off, k0) => { const m = clamp(v0, -1, 1); for (let i = 0; i < 30; i++) { const c = I[i * 3], a2 = c[0] * TAU, t = (c[1] + s.t * 0.5) % 1, e = m > 0 ? 1 - t : t, d = R * (1.0 + 0.55 * e), show = Math.abs(m) > 0.04 && i < 6 + 24 * Math.abs(m); D.set(Math.cos(a2), -0.15, Math.sin(a2) * 0.72).normalize(); Q.setFromUnitVectors(Z, D); wt.at(k0 + i, x0 + D.x * d * off, -0.12 + D.y * d, D.z * d, show ? Math.sin(Math.PI * t) : 0, Q); } };
        const oe = w.onionEq - (w.onionV || w.onionEq), re = rbcV(sp.salt) / 90 - w.rbcV / 90; const wt0 = said(s) < 0; fl(sp.treat === 'boiled' || wt0 ? 0 : oe * 14, XO, 0.36, 1.7, 0); fl(br2 || wt0 ? 0 : (s.t < 6 ? (rbcV(sp.salt) - 90) / 40 : re * 8), XR, 0.30, 1, 30); wt.done(); };
    }, { id: 'wall' + p.cells, focus: [0, 0, 0], radius: 1.6, env: 0.5, key: 2.6, light: [-0.5, -0.8, 1.0], frame: wide(p.cells === 'onion' ? [[-1.30, -0.4, -0.56], [0.42, 0.3, 1.0]] : p.cells === 'blood' ? [[-0.12, -0.4, -0.46], [1.40, 0.3, 1.02]] : [[-1.36, -0.4, -0.60], [1.32, 0.3, 0.98]], Ly), view: { theta: -1.42, phi: 0.30 } });
    G.draw(g, S, sc, { rect, bg: '#0A1D26' }); const hp = uni(PIP[0], PIP[1], 0.22 + 0.62 * p.salt / 5), v = W.onionV || 1, wd = 50 * Math.min(1, Math.cbrt(Math.min(1, v))) * q; G.handle(g, S, hp, 'salt');
    const lys = W.lysPct > 50; G.labels(g, S, [{ at: hp, text: 'salt ' + p.salt.toFixed(2) + ' %', sub: Ly.nar ? '' : 'drag to change it', side: 'r', r: 13, colour: '#FFB4D2' }, p.cells !== 'blood' && !no && { at: [XO - 0.84, -0.1, 0.1], text: 'cell wall', sub: Ly.nar || !S._done ? '' : 'does not stretch much', side: 't' }, p.cells !== 'blood' && { at: [XO - wd * 0.3, -0.05, -0.16], text: 'onion cell', sub: Ly.nar ? '' : no ? (W.burstPct > 50 ? 'burst' : 'its wall digested away') : p.treat === 'boiled' ? 'boiled' : v < 0.985 ? 'shrunk to ' + Math.round(v * 100) + ' %, off its wall' : W.turg > 0.02 ? 'firm: pressing on its wall' : 'just fills its wall', side: 'b' }, p.cells !== 'onion' && { at: [XR, -0.1, -0.20], text: p.cells === 'both' ? Ly.nar ? 'red cell ×6' : 'red cell, 6 times bigger' : 'red blood cell', sub: Ly.nar ? '' : lys ? 'burst: its red spills out' : W.rbcV < 80 ? 'shrunk and spiky' : W.rbcV > 100 ? 'swelling: nothing holds it in' : 'its normal shape', side: 'b', colour: lys ? '#FF8A80' : null }, p.cells === 'both' && { at: TRUE, text: Ly.nar ? 'its true size' : 'a red cell at its true size', sub: Ly.nar ? '' : 'beside the onion cell', side: Ly.nar ? 'l' : 'b', r: 7 }].reverse(), { rect, avoid: av(S, Ly) });
    const O = scope(p.obj), show = p.cells === 'both' ? ['onion', 'blood'] : [p.cells]; show.forEach((k, i) => { const [cx, cy] = Ly.c[i], bl = k === 'blood', F = bl ? 'redCells' : no ? 'protos' : 'onionSkin', field = bl ? 90 : p.obj === 10 ? 1800 : 450; const V = a3().eyepiece(S, g, { id: k, key: [F, p.seed, p.treat].join('|'), cx, cy, R: Ly.R, field, sd: bl ? 0.1 : O.sigma(0), live: S._ver, build: (K, st) => a3().FIELD[F](K, st, S) }); const u = bl ? 20 : p.obj === 10 ? 500 : 100; rim(g, Ly, i, said(S) < 0 ? (bl ? 'blood' : no ? 'freed onion cells' : 'onion skin') : bl ? 'blood: ' + fmtN(W.lys) + ' burst' : no ? 'freed cells: ' + W.burst + ' burst' : 'onion: ' + W.plas + ' shrunk', [u, V ? V.px : 1, fmtUm(u)]); });
  }

  /* ---------- 3 · Acetabularia: one cell, cut and joined ---------- */
  const PX = (n, i) => n > 1 ? (i - (n - 1) / 2) * 2.0 : 0;
  function drawNucleus(S, g, Ly) {
    const p = S.p, G = g3(), rect = Ly.rect, P = S.pieces, n = P.length, key = 'acet|' + p.op + p.nuc + p.stalk + p.age + p.seed;
    const sc = G.scene(S, key, K => {
      K.fluid('#4E9CA8', '#0B2A36'); const T = K.T, A = a3(), r = A.rng6b(3); K.terrain(26, 16, 90, 60, (u, v) => 0.04 * Math.sin(u * 21) * Math.cos(v * 13) + 0.015 * Math.sin(u * 60 + v * 40) - 0.05, (u, v) => RXmix('#D9C79A', '#B7A06E', 0.5 + 0.5 * Math.sin(u * 90 + v * 70)), { at: [0, 4, -0.16] }); for (let i = 0; i < 26; i++) { const a = r(), b = r(); K.sphere(0.10 + r() * 0.26, 'stone', { at: [(a - 0.5) * 15, 0.9 + b * 6, -0.12], seg: 14, m: { color: RXmix('#A39C8C', '#CFC6B0', r()) } }).scale.z = 0.6; }
      const cells = P.map((q, i) => A.acetab(K, { at: [PX(n, i), 0, 0], seed: i + 2 })), mot = K.swarm(70, 0.014, 'gloss', { cast: false, m: { color: '#CFE6E2' } }), M = Array.from({ length: 70 }, () => [r(), r(), r()]); const rule = K.group({ at: [PX(n, 0) - 1.15, 0.1, 0] }); K.box([0.16, 0.03, 5], 'plastic', { in: rule, at: [0, 0, 2.5], m: { color: '#F2EFE2' } }); const s2 = K.screen(0.16, 5, { in: rule, at: [0, -0.017, 2.5], rot: [Math.PI / 2, 0, 0], px: 64, lit: false }); s2.paint('r', (x, w, h) => { x.fillStyle = '#F7F4E8'; x.fillRect(0, 0, w, h); x.fillStyle = '#1C2430'; for (let i = 0; i <= 50; i++) { const y = h - i / 50 * h; if (i % 5 === 0) x.fillRect(0, y - (i % 10 ? 1.5 : 3), w * (i % 10 ? 0.25 : 0.42), i % 10 ? 3 : 6); } x.font = '700 58px "IBM Plex Sans",sans-serif'; x.textAlign = 'right'; for (let i = 1; i < 5; i++) x.fillText(String(i), w * 0.97, h - i / 5 * h + 20); });
      return s => { s.pieces.forEach((q, i) => cells[i].pose(q, s.t)); s._ac = cells; M.forEach((m, i) => mot.at(i, (m[0] - 0.5) * 11, -1 + m[1] * 4, ((m[2] * 6 + s.t * 0.03) % 6), 0.6 + m[0])); mot.done(); };
    }, { id: p.op + (Ly.nar ? 'n' : ''), focus: [0, 0, 2], radius: 5.2, env: 0.55, key: 2.6, light: [-0.4, -0.7, 1.3], frame: wide(n > 1 ? [[-3.3, -0.6, -0.35], [2.9, 0.6, 6.0]] : [[-1.7, -0.6, -0.35], [1.7, 0.6, 5.7]], Ly), view: { theta: -1.5708, phi: 0.13 } });
    G.draw(g, S, sc, { rect, bg: '#0B2A36' }); const L = [], kind = c => c.f < 0.25 ? 'smooth, as mediterranea' : c.f > 0.75 ? 'notched, as crenulata' : 'in between: ' + Math.round(c.f * 100) + ' % notched';
    P.forEach((q, i) => { const x = PX(n, i), A = S._ac && S._ac[i], top = A ? A.top : [0, 0, q.L]; if (q.kind === 'cap') { L.push({ at: [x, 0, 0.5], text: q.alive ? 'the cap alone' : 'the cap: dead', sub: !S._done ? '' : q.alive ? 'lives about 12 days' : 'nothing grew', side: 't', r: 26, colour: q.alive ? null : '#FF8A80' }); return; }
      if (q.nuclei.length) L.push({ at: [x + 0.04, -0.03, 0.02], text: q.nuclei.length > 1 ? 'two nuclei' : 'the nucleus', sub: q.nuclei.length > 1 ? 'one of each kind' : SPN[q.nuclei[0]], side: Ly.nar ? 'b' : 'r', r: 8, colour: a3().SPC[q.nuclei[0]] }); else L.push({ at: [x, 0, 0.1], text: q.alive ? (p.op === 'pieces' && !Ly.nar ? 'stalk: no nucleus' : 'no nucleus') : 'the stalk: dead', sub: !S._done ? '' : q.alive ? 'only stored instructions' : 'after 75 days', side: 'b', r: 10, colour: q.alive ? null : '#FF8A80' });
      if (q.cap) { L.push({ at: [x + top[0], 0, top[2] + 0.25], text: q.cap.grow < 1 ? 'a cap growing' : 'cap', sub: kind(q.cap), side: 't', r: 24 }); if (q.cap.grow >= 1) G.handle(g, S, [x + top[0], -0.05, top[2] - 0.12], 'snip-' + i, { r: 12 }); if (q.cap.grow >= 1) L.push({ at: [x + top[0], -0.05, top[2] - 0.12], text: 'snip', side: 'l', r: 12, colour: '#FFD36B' }); }
    });
    L.sort((a, b) => /nuclei|the nucleus/.test(b.text) - /nuclei|the nucleus/.test(a.text)); G.labels(g, S, L.map(l => Ly.nar ? Object.assign({}, l, { sub: '' }) : l), { rect, avoid: av(S, Ly) });
    const si = Math.max(0, P.some(q => q.kind !== 'cap' && q.nuclei.length) ? P.findIndex(q => q.kind !== 'cap' && q.nuclei.length) : P.findIndex(q => q.kind !== 'cap')), q = P[si], tp = S._ac && S._ac[si] ? S._ac[si].at(q.L * 0.5) : [0, 0, 1], [cx, cy] = Ly.c[0], R = Ly.R, X = PX(n, si), cam = a3().porthole(S, g, { id: 'stalk', key, cx, cy, R, bg: '#0B2A36', cam: { theta: -1.5708, phi: 0.05, dist: 0.95, target: [X + tp[0], tp[1], q.L * 0.5] }, build: () => () => { } }), A = a3().SPC, ctx = g.ctx;
    ctx.save(); ctx.font = '600 ' + (Ly.nar ? 11 : 12) + 'px "IBM Plex Sans",sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; [['med', 'smooth cap: ' + q.S.med.toFixed(0)], ['cren', 'notched cap: ' + q.S.cren.toFixed(0)]].forEach(([k, t], i) => { const w = ctx.measureText(t).width + 16, cx = Ly.mainH ? w / 2 + 20 : Ly.c[0][0], y = Ly.mainH ? Ly.c[0][1] - 22 + i * 21 : cy + R + 20 + i * 17; ctx.fillStyle = 'rgba(8,11,19,.80)'; ctx.beginPath(); ctx.roundRect(cx - w / 2 - 8, y - 9, w + 14, 18, 6); ctx.fill(); ctx.fillStyle = A[k]; ctx.beginPath(); ctx.arc(cx - w / 2 + 5, y, 4.5, 0, TAU); ctx.fill(); ctx.fillStyle = '#EAF1FF'; ctx.fillText(t, cx - w / 2 + 16, y + 0.5); }); ctx.restore(); rim(g, Ly, 0, 'inside the stalk: instructions for caps');
  }

  /* ---------- 4 · cells that breathe: the respirometer, and a slice of a cell ---------- */
  function drawMito(S, g, Ly) {
    const p = S.p, G = g3(), rect = Ly.rect, Rn = respNow(S), T0 = TISSUE[p.tissue], nP = Math.round(clamp(p.org === 'maggots' ? p.mass * 3 : p.mass * 2.5, 4, 60));
    const list = [{ kind: p.org, n: nP, read: Rn.v1, koh: p.koh }, { kind: 'dry', n: 40, read: Rn.v2, koh: p.koh }, { kind: 'beads', n: 50, read: Rn.d, koh: p.koh }], THM = [-0.245, -0.075, 0];
    const sc = G.scene(S, 'mito', K => { K.lab({ w: 1.3, d: 0.8, top: 'wood', turn: 0.4 }); const R = a3().respirometer(K, { at: [0, 0, 0] }), h = K.group({ at: THM }); K.box([0.05, 0.075, 0.105], 'plastic', { in: h, at: [0, 0, 0.054], bevel: 0.007, m: { color: '#E8E6DF' } }); const lcd = K.screen(0.040, 0.020, { in: h, at: [0, -0.0378, 0.080], rot: [Math.PI / 2, 0, 0], px: 256 }), dial = K.group({ in: h, at: [0, -0.0375, 0.040] }); K.cyl(0.015, 0.011, 'plastic', { in: dial, dir: [0, -1, 0], m: { color: '#22262D' } }); K.box([0.0022, 0.002, 0.010], 'matt', { in: dial, at: [0, -0.0118, 0.0065], m: { color: '#FFB27A' } }); K.tube([[0.02, 0.02, 0.10], [0.05, 0.02, 0.112], [0.062, 0.02, 0.08], [0.062, 0.02, 0.012]], 0.0028, 'steel', { in: h }); K.keep(h, 0.05, 0.08, 0.21);
      return s => { const q = s.p, r = respNow(s), m = Math.round(clamp(q.org === 'maggots' ? q.mass * 3 : q.mass * 2.5, 4, 60)); R.set([{ kind: q.org, n: m, read: r.v1, koh: q.koh }, { kind: 'dry', n: 40, read: r.v2, koh: q.koh }, { kind: 'beads', n: 50, read: r.d, koh: q.koh }], s.t); dial.rotation.y = -2.2 + (q.bathT - 5) / 40 * 4.4; lcd.paint(q.bathT, (x, w, hh) => { x.fillStyle = '#0B0F0E'; x.fillRect(0, 0, w, hh); x.fillStyle = '#FFB27A'; x.font = '600 ' + hh * 0.7 + 'px "IBM Plex Mono",monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(q.bathT + ' °C', w / 2, hh * 0.54); }); s._resp = R; };
    }, { id: 'mito', focus: [0, 0, 0.03], radius: 0.36, frame: wide(Ly.mainH ? [[-0.262, -0.09, -0.045], [0.165, 0.08, 0.09]] : [[-0.262, -0.09, 0.02], [0.18, 0.08, 0.09]], Ly), view: { theta: -1.50, phi: 0.98 } });
    G.draw(g, S, sc, { rect, bg: '#141A24' }); const R = S._resp, a = -2.2 + (p.bathT - 5) / 40 * 4.4, L = []; G.handle(g, S, [THM[0] + Math.sin(a) * 0.010, THM[1] - 0.050, 0.040 + Math.cos(a) * 0.010], 'bathT', { r: 12 });
    if (R) [[Rn.v1, RESP.org[p.org].name], [Rn.v2, 'dry peas'], [Rn.d, 'glass beads']].forEach(([v, t], i) => { L.push({ at: R.dyeAt(i, v), text: Ly.nar ? t.split(' ').slice(-2).join(' ').replace('germinating ', '').replace('glass ', '') : t, sub: Ly.nar ? '' : v.toFixed(2) + ' mL in', side: i ? 't' : 'b', r: 7, colour: '#FF9ACB' }); });
    G.labels(g, S, L.concat([{ at: [THM[0] - 0.012, THM[1] - 0.05, 0.030], text: p.bathT + ' °C', sub: Ly.nar ? '' : 'turn: warmer', side: 'b', r: 10, colour: '#FFD36B' }]), { rect, avoid: av(S, Ly) });
    const [cx, cy] = Ly.c[0], RR = Ly.R, cam = a3().porthole(S, g, { id: 'cell', key: 'slice|' + p.tissue + p.seed, cx, cy, R: RR, bg: '#1B1410', cam: { theta: -1.5708, phi: 1.12, dist: 18.6, target: [0, -0.2, -0.4] }, scene: { focus: [0, 0, 0], radius: 7, env: 0.6, key: 2.4, light: [-0.6, -0.5, 0.9] }, build: K => { S._sl = a3().cellSlice(K, p.tissue, T0.mito, p.seed); const o = S._sl; return s => { s._sl = o; }; } });
    const Q = S._sl && S._sl.parts || {}, nm = { mito: ['mitochondrion', 'burns food for energy'], starch: ['starch', 'stored food'], nucleus: ['nucleus', ''], wall: ['cell wall', ''], chloro: ['chloroplast', 'makes the food'], fibril: ['muscle fibre', 'pulls'], hb: ['haemoglobin', 'no mitochondria at all'], fat: ['a drop of fat', ''] }; if (!Ly.nar) G.labels(g, S, Object.keys(Q).filter(k => nm[k]).sort((a, b) => (b === 'mito') - (a === 'mito')).map(k => ({ at: Q[k], text: nm[k][0], sub: nm[k][1] })), { cam, rect: { x: cx - RR, y: cy - RR, w: 2 * RR, h: 2 * RR } });
    rim(g, Ly, 0, T0.short + ' · ' + Math.round(T0.mito * 100) + ' % mitochondria', [2, RR / 4.75, '2 µm']);
  }

  /* ---------- 5 · where light makes food ---------- */
  const RAIL = 0.0, lampX = d => 0.13 - d / 100 * 0.62;              // the bench is drawn at 0.62 of life beyond the tube so 80 cm fits
  function drawBubbles(S, g, Ly) {
    const p = S.p, G = g3(), rect = Ly.rect, rate = bubbles(p.dist, p.bicarb, waterAt(p, S.ts), p.colour), xl = lampX(p.dist), col = LAMP[p.colour];
    const sc = G.scene(S, 'bub', K => { K.lab({ w: 1.5, d: 0.8, top: 'slate', room: 0.75, turn: 0.4 }); const A = a3(); K.box([0.56, 0.034, 0.006], 'wood', { at: [-0.135, -0.0, 0.003], bevel: 0.001 }); const sk = K.screen(0.56, 0.034, { at: [-0.135, 0, 0.0063], px: 2048, lit: false }); sk.paint('r', (x, w, h) => { x.fillStyle = '#D9B27A'; x.fillRect(0, 0, w, h); x.fillStyle = '#20160A'; x.textAlign = 'center'; x.font = '700 ' + h * 0.52 + 'px "IBM Plex Sans",sans-serif'; for (let c = 0; c <= 85; c++) { const u = (0.13 - c / 100 * 0.62 + 0.415) / 0.56 * w; if (u < 4) break; x.fillRect(u - (c % 10 ? 1.5 : 2.5), 0, c % 10 ? 3 : 5, h * (c % 10 ? c % 5 ? 0.14 : 0.24 : 0.36)); if (c % 20 === 0) x.fillText(String(c), clamp(u, 34, w - 30), h * 0.90); } });
      const bk = K.beaker(0.036, 0.135, { at: [0.13, 0, 0.0065], scale: false }); bk.fill(0.120, '#BFE0EA', 0.20); const el = A.elodea(K, { at: [0.13, 0, 0.014] }), tip = el.cutEnd, wt = (S._tip = [0.13 + el.cutEnd[0], el.cutEnd[1], 0.014 + el.cutEnd[2]]), lp = A.lampOnRail(K, { at: [0, 0, 0.0065] }), sh = K.group({}); K.tank(0.028, 0.10, 0.125, { in: sh, at: [0.062, 0, 0.0065] }).fill(0.108, '#CFE8F2', 0.24); const bb = K.swarm(60, new K.T.SphereGeometry(0.0016, 12, 8), 'glass', { order: 6, m: { color: '#FFFFFF', opacity: 0.35, userData: { rim: 0.9 } } }), mt = K.meter('BUBBLES A MINUTE', { at: [0.225, -0.045, 0], rot: [0, 0, 0.12], w: 0.092, h: 0.060 }), th = K.thermometer(0.15, { at: [0.153, 0.012, 0.012], rot: [0, 0.10, 0] }), lm = K.lamp('#FFF', 1, { at: [0, 0, 0.105] }), beam = new K.T.Mesh(new K.T.CylinderGeometry(1, 0.33, 1, 40, 1, true).rotateZ(-Math.PI / 2).translate(0.5, 0, 0), new K.T.MeshBasicMaterial({ color: '#FFF', transparent: true, opacity: 0.08, depthWrite: false, side: K.T.DoubleSide, blending: K.T.AdditiveBlending, toneMapped: false })); K.root.add(beam);
      return s => { const q = s.p, T = waterAt(q, s.ts), n = bubbles(q.dist, q.bicarb, T, q.colour), x = lampX(q.dist), c = LAMP[q.colour]; lp.position.x = x; lp.bulb.material.color.set(c); lp.glow.material.color.set(c); lp.glow.material.opacity = 0.8 * clamp((q.dist - 3) / 14, 0.12, 1); lm.position.x = x + 0.03; lm.color.set(c); lm.intensity = 0.06; sh.visible = q.shield && x < 0.045; const D = Math.max(0.03, 0.10 - x); beam.position.set(x + 0.02, 0, 0.1045); beam.scale.set(D, 0.05, 0.05); beam.material.color.set(c); beam.material.opacity = q.dist < 12 ? 0.04 : 0.05 + 0.10 * clamp(Iat(q.dist) / 600, 0, 1); mt.show(n.toFixed(1), '', n > 0.05 ? '#7CF0B0' : '#FF8A80'); th.read(T, 0, 50);
        const v = 0.05, H = 0.0125 + 0.120 - (0.014 + tip[2]), life = H / v * 1.0, per = n > 0.02 ? 60 / n / (q.lapse || 1) : 1e9, sp = s.t; let k = 0; for (let i = 0; i < 60; i++) { const a = sp % per + i * per; if (a > life * 1.4 || per > 1e8) break; const z = 0.014 + tip[2] + Math.min(H, a * v); bb.at(k++, 0.13 + tip[0] + 0.0012 * Math.sin(a * 13), tip[1] + 0.0012 * Math.cos(a * 11), z, 0.6 + 0.4 * Math.min(1, a * 4)); } bb.done(k); };
    }, { id: 'bub' + (Ly.nar ? 'n' : '') + (p.dist > 42 ? 'f' : ''), focus: [-0.05, 0, 0.06], radius: 0.42, env: 0.45, key: 1.5, frame: wide([[p.dist > 42 ? -0.42 : Ly.mainH ? -0.13 : -0.17, -0.06, 0], [Ly.mainH ? 0.285 : 0.262, 0.05, 0.155]], Ly), view: { theta: -1.52, phi: 0.20 } });
    G.draw(g, S, sc, { rect, bg: '#10151E' }); G.handle(g, S, [xl, -0.026, 0.02], 'dist'); G.labels(g, S, [{ at: [xl, -0.026, 0.02], text: 'lamp ' + p.dist + ' cm away', sub: Ly.nar ? '' : 'drag it along the rule', side: 'b', r: 13, colour: '#FFD36B' }, { at: [0.13, -0.004, 0.138], text: 'Elodea, cut end up', sub: Ly.nar ? '' : p.bicarb > 0 ? 'bicarbonate feeds it CO₂' : 'no CO₂ added', side: 't', r: 8 }, !Ly.nar && p.shield && xl < 0.045 && { at: [0.062, -0.05, 0.008], text: 'tank of water', sub: 'stops the lamp’s heat', side: 'b' }], { rect, avoid: av(S, Ly) });
    const [cx, cy] = Ly.c[0], tp = S._tip || [0.13, 0, 0.12]; a3().porthole(S, g, { id: 'stem', key: 'bub', cx, cy, R: Ly.R, bg: '#10151E', cam: { theta: -1.42, phi: 0.10, dist: 0.094, target: [tp[0], tp[1], tp[2] - 0.001] }, build: () => () => { } }); rim(g, Ly, 0, 'the cut stem: count the bubbles', [10, Ly.R * 2 / 47, '10 mm']);
  }
  function drawEngelmann(S, g, Ly) {
    const p = S.p, G = g3(), rect = Ly.rect;
    const sc = G.scene(S, 'eng|' + p.light, K => { K.lab({ w: 1.2, d: 0.8, top: 'wood', room: 0.55, turn: 0.7, tint: '#EFE2CC' }); const T = K.T, m = a3().compound(K, { at: [0.02, 0.02, 0], obj: 10, tint: '#6FA050' }); m.set({ focus: 0, cond: 0.4, lamp: p.light === 'spectrum' ? 0.15 : 0.7 });
      const sp = p.light === 'spectrum'; const pr = K.group({ at: [-0.085, -0.055, 0.075], rot: [0, 0.35, 0] }); if (sp) { K.extrude([[-0.017, -0.012], [0.017, -0.012], [0, 0.0175]], 0.03, 'glass', { in: pr, rot: [Math.PI / 2, 0, 0], at: [0, 0.015, 0], order: 5, m: { color: '#DDF2FA', opacity: 0.35, userData: { rim: 0.9 } } }); K.cyl(0.0028, 0.062, 'brass', { at: [-0.085, -0.055, 0.0] }); K.cyl(0.018, 0.006, 'brass', { at: [-0.085, -0.055, 0] }); const lb = K.group({ at: [-0.225, -0.055, 0] }); K.lathe([[0, 0], [0.026, 0], [0.028, 0.004], [0.006, 0.012], [0.005, 0.055], [0.018, 0.062], [0.020, 0.075], [0, 0.075]], 'brass', { in: lb }); K.lathe([[0.012, 0.074], [0.016, 0.082], [0.012, 0.10], [0.010, 0.13]], 'glass', { in: lb, order: 5 }); K.lathe([[0, 0.076], [0.005, 0.082], [0.004, 0.094], [0, 0.104]], 'glow', { in: lb, cast: false }); K.glow('#FFC060', 0.10, { in: lb, at: [0, 0, 0.09], alpha: 0.6 }); K.beam('#FFF0C8', 0.0024).set([-0.205, -0.055, 0.088], [-0.095, -0.055, 0.078]).power(0.7);
        const N = 24, P = [], C = [], c = new T.Color(); for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N, y = u => [0.020, 0.008 - 0.0 + 0, 0.135 + (u - 0.5) * 0.010], q = [[-0.078, -0.055, 0.078]], A = y(a), B = y(b); [[q[0][0], q[0][1], q[0][2] - 0.004 + a * 0.008], A, B].forEach(v => { P.push(...v); c.set(specCol(400 + (a + b) / 2 * 320)); C.push(c.r, c.g, c.b); }); } const gm = new T.BufferGeometry(); gm.setAttribute('position', new T.Float32BufferAttribute(P, 3)); gm.setAttribute('color', new T.Float32BufferAttribute(C, 3)); const f = new T.Mesh(gm, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.75, side: T.DoubleSide, depthWrite: false, toneMapped: false })); f.renderOrder = 6; K.root.add(f); }
      return s => m.set({ focus: 0, sx: 0, sy: 0, cond: 0.4, lamp: sp ? 0.12 : 0.6 }); }, { id: 'eng', focus: [-0.05, 0, 0.12], radius: 0.4, frame: wide([[-0.255, -0.08, 0], [0.10, 0.10, 0.375]], Ly), view: { theta: -1.35, phi: 0.22 } });
    G.draw(g, S, sc, { rect, bg: '#1A1612' }); G.labels(g, S, [p.light === 'spectrum' && { at: [-0.085, -0.06, 0.08], text: 'a prism', sub: Ly.nar ? '' : 'spreads lamplight into colours', side: 'b', r: 18 }, { at: [0.045, -0.02, 0.143], text: 'pond weed and bacteria', sub: Ly.nar ? '' : 'sealed under a coverslip', side: 'r' }], { rect, avoid: av(S, Ly) });
    const [cx, cy] = Ly.c[0], R = Ly.R, spot = p.light === 'spot', field = spot ? 300 : ENG.span, sx = spot ? p.spot * 0.6 : 0, H = { x0: ENG.x0, x1: ENG.x1, nm: nmAt, col: x => RXmix(specCol(x), '#FFFFFF', 0.25), W: SPI.W, L: SPI.L, band: SPI.band, rib: ribbonY, spotR: SPI.spotR }, V = a3().eyepiece(S, g, { id: 'eng', key: 'eng|' + p.light + p.seed, cx, cy, R, field, sx, sd: 0.6, live: S.ts.toFixed(2) + p.spot, build: (K, st) => a3().FIELD.engelmann(K, st, S, H) }); if (!V) return;
    rim(g, Ly, 0, spot ? 'Spirogyra: a ribbon of green in each cell' : 'a green thread, 0.9 mm of it', [spot ? 50 : 200, V.px, (spot ? 50 : 200) + ' µm'].slice(0, Ly.nar && !spot ? 0 : 3)); if (spot) { const q = V.at(p.spot, p.spotY), ctx = g.ctx, r = Math.max(12, SPI.spotR * V.px); ctx.save(); ctx.strokeStyle = 'rgba(5,8,15,.5)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(q[0], q[1], r, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#FFD36B'; ctx.lineWidth = 2.2; ctx.stroke(); ctx.restore(); g.handle(q[0], q[1], r, 'spot'); S._engpx = V.px; }
    if (p.light === 'green' && said(S) >= 0) { const ctx = g.ctx, w = Math.min(96, R * 0.62); ctx.save(); ctx.font = '700 11.5px "IBM Plex Sans",sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(5,8,15,.85)'; [['green', engCounts(S).near, '#8FE07A', -0.5], S._done && ['white', whiteNear(p.seed), '#FFFFFF', 0.5]].filter(Boolean).forEach(([t, n, c, u]) => { const x = cx + u * w, y = cy + R * 0.66, hh = n / 220 * R * 0.42; ctx.fillStyle = 'rgba(8,11,18,.6)'; ctx.fillRect(x - 13, y - hh - 1, 26, hh + 2); ctx.fillStyle = c; ctx.fillRect(x - 11, y - hh, 22, hh); ctx.strokeText(String(n), x, y - hh - 5); ctx.fillText(String(n), x, y - hh - 5); ctx.strokeText(t, x, y + 14); ctx.fillText(t, x, y + 14); }); ctx.restore(); }
    if (p.light === 'spectrum') { const ctx = g.ctx; ctx.save(); ctx.font = '700 11.5px "IBM Plex Sans",sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(5,8,15,.85)'; ctx.fillStyle = '#FFFFFF'; [[445, 'blue'], [535, 'green'], [590, 'yellow'], [672, 'red']].forEach(([nm, t]) => { const x = V.at((nm - ENG.nm0) / (ENG.nm1 - ENG.nm0) * (ENG.x1 - ENG.x0) + ENG.x0, 0)[0]; if (!Ly.nar || R > 100) { ctx.strokeText(t, x, cy + R * 0.66); ctx.fillText(t, x, cy + R * 0.66); } const n = engCounts(S).bands.find(b => nm >= b.lo && nm < b.hi).n, hh = n / 130 * R * 0.40; ctx.fillStyle = 'rgba(8,11,18,.82)'; ctx.fillRect(x - (Ly.nar ? 6 : 11), cy + R * 0.58 - hh, Ly.nar ? 12 : 22, hh); ctx.fillStyle = '#FFFFFF'; if (Ly.nar) ctx.font = '700 10px "IBM Plex Sans",sans-serif'; if (!Ly.nar || t !== 'yellow') ctx.fillText(String(n), x, cy + R * 0.58 - hh - 5); }); ctx.restore(); }
  }
  const STG = ['fresh', 'boiled', 'ethanol', 'iodine'], STX = [-0.31, -0.105, 0.105, 0.31];
  function drawLeaf(S, g, Ly) {
    const p = S.p, G = g3(), nx = STG.indexOf(p.stage), B = leafBlue(p), hid = Q(S) && !S._done;
    const sc = G.scene(S, 'leaf', K => { K.lab({ w: 1.3, d: 0.8, turn: 0.5 }); const A = a3(), L = STG.map((s, i) => { K.box([0.180, 0.200, 0.006], 'tiles', { at: [STX[i], -0.005, 0.003], bevel: 0.002 }); return A.bigLeaf(K, { at: [STX[i], -0.066, 0.007], L: 0.150, flat: true }); }); STG.forEach((s, i) => { const y = 0.165; if (i === 0) { const pt = K.group({ at: [STX[0], y + 0.02, 0] }); K.lathe([[0, 0], [0.032, 0], [0.043, 0.060], [0.046, 0.060], [0.046, 0.070], [0.040, 0.070], [0.038, 0.062], [0, 0.062]], 'matt', { in: pt, m: { color: '#B9603E' } }); K.cyl(0.038, 0.003, 'soil', { in: pt, at: [0, 0, 0.061], bevel: 0 }); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.4, l = A.bigLeaf(K, { in: pt, at: [Math.cos(a) * 0.012, Math.sin(a) * 0.012, 0.085 + k * 0.008], rot: [0.75, 0, a - Math.PI / 2], L: 0.075 }); l.paint({ stage: 'fresh', foil: k === 4, lit: 0, cov: 0 }); K.rod([0, 0, 0.06], [Math.cos(a) * 0.012, Math.sin(a) * 0.012, 0.088 + k * 0.008], 0.0014, 'leaf', { in: pt }); } }
        else if (i === 1 || i === 2) { const hp = K.hotplate({ at: [STX[i], y + 0.035, 0] }), b = K.beaker(0.038, 0.10, { at: [STX[i], y + 0.035, hp.top], scale: false }); hp.heat(i === 1 ? 100 : 80); b.fill(0.066, '#CFE6EE', 0.3); if (i === 2) { const t = K.testTube(0.013, 0.10, { at: [STX[i], y + 0.035, hp.top + 0.004] }); t.fill(0.06, '#7DB84A', 0.7); } const st = K.puffs(8, { at: [STX[i], y + 0.035, hp.top + 0.10], spread: 0.02, rise: 0.10, size: 0.04, alpha: 0.12 }); L[i].st = st; } else A.dropper(K, { at: [STX[i], y, 0], label: 'IODINE', ink: '#8A4A16', glass: '#5A3416' }); });
      return s => { const q = s.p, b = leafBlue(q), h = !(s.iod > 0), w = clamp((s.iod || 0) / 2.2, 0, 1); L.forEach((l, i) => { l.paint({ stage: STG[h && i === 3 ? 2 : i], foil: q.foil, lit: Math.round(b.lit * w * 40) / 40, cov: Math.round(b.foil * w * 40) / 40 }); if (l.st) l.st.step(s.t); }); }; }, { id: 'leaf' + (Ly.nar ? 'n' : ''), focus: [0, 0.05, 0.03], radius: 0.48, frame: [[-0.40, -0.13, 0], [0.40, 0.19, 0.15]], view: { theta: -1.5708, phi: 0.80 } });
    G.draw(g, S, sc, { bg: '#141A24' }); const nm = [['after the light', p.foil ? 'a foil strip across it' : 'no foil'], ['boiled', 'to kill and soften it'], ['in hot ethanol', 'takes the green out'], [S.iod > 0 ? 'iodine is on' : 'iodine next', S.iod > 0 ? hid ? 'watch the colour' : 'blue-black means starch' : 'tap the bottle']]; if (!(S.iod > 0)) G.handle(g, S, [STX[3], 0.160, 0.045], 'iod', { r: 14 });
    G.labels(g, S, STG.map((s, i) => ({ at: [STX[i], -0.100, 0.006], text: Ly.nar ? ['light', 'boiled', 'ethanol', 'iodine'][i] : nm[i][0], sub: Ly.nar ? '' : nm[i][1], side: 'b', colour: i === nx ? '#FFD36B' : null })).concat(S.iod > 0 ? [] : [{ at: [STX[3], 0.160, 0.045], text: 'iodine', sub: Ly.nar ? '' : 'tap to add it', side: 't', r: 14, colour: '#FFD36B' }]).concat(hid || Ly.nar || !(S.iod > 0) ? [] : [{ at: [STX[3] - 0.012, 0.055, 0.01], text: B.lit > 0.45 ? 'green and lit: starch' : 'no starch', side: 't' }, { at: [STX[3] + 0.038, 0.02, 0.01], text: 'white edge: none', side: 'r' }]), { avoid: av(S, Ly) });
  }

  /* ---------- 6 · why cells are small ---------- */
  function drawSize(S, g, Ly) { if (S.p.sz === 'cell') return drawCell(S, g, Ly);
    const p = S.p, G = g3(), rect = Ly.rect, x = front(S.ts, 20) / 1000, CX = [-0.082, -0.050, -0.006, 0.052];
    const sc = G.scene(S, 'agar', K => { K.lab({ w: 0.9, d: 0.6, turn: 0.3 }); const A = a3(); K.mesh(new K.T.CylinderGeometry(0.100, 0.100, 0.043, 128, 1, true).rotateX(Math.PI / 2), 'glass', { at: [0, 0, 0.0225], order: 5, cast: false, m: { opacity: 0.10 } }); K.mesh(new K.T.TorusGeometry(0.0995, 0.0011, 10, 128), 'glass', { at: [0, 0, 0.044], order: 6, cast: false, m: { opacity: 0.55 } }); K.mesh(new K.T.TorusGeometry(0.0990, 0.0014, 10, 128), 'glass', { at: [0, 0, 0.0016], order: 5, cast: false, m: { opacity: 0.45 } }); const lq = K.cyl(0.098, 0.034, 'liquid', { at: [0, 0, 0.0036], bevel: 0.0005, order: 4, m: { color: '#E8489A', opacity: 0.15 } }), C = CUBES.map((mm, i) => A.agar(K, mm / 1000, { at: [CX[i], i === 3 ? 0.012 : 0.006, 0.0036] })); const kn = K.group({ at: [0.010, -0.118, 0.0035], rot: [0, 0, 2.95] }); K.box([0.075, 0.008, 0.005], 'steel', { in: kn, at: [0.03, 0, 0], bevel: 0.0015 }); K.extrude([[0, 0], [-0.03, 0.001], [-0.036, 0.004], [-0.02, 0.007], [0, 0.007]], 0.0007, 'chrome', { in: kn, at: [-0.004, -0.003, 0] }); K.ruler(0.16, { at: [-0.085, 0.090, 0] });
      return s => { const d = front(s.ts, 20) / 1000; C.forEach((c, i) => c.set(d, s.p.cut)); lq.visible = !s.p.cut; }; }, { id: 'agar', focus: [0, 0, 0.02], radius: 0.16, frame: wide([[-0.102, -0.122, 0], [Ly.mainH ? 0.080 : 0.104, 0.03, 0.042]], Ly), view: { theta: -1.42, phi: 0.56 } });
    G.draw(g, S, sc, { rect, bg: '#141A24' }); G.handle(g, S, [0.000, -0.117, 0.007], 'cutc', { r: 12 }); const f = L => Math.round(pinkFrac(L, x * 1000) * 100); G.labels(g, S, CUBES.map((mm, i) => (!Ly.nar || i > 0) && { at: p.cut && !(Ly.nar && i === 3) ? [CX[i], -mm / 1000 * 1.45 + 0.006, 0.004] : [CX[i], i === 3 ? 0.012 : 0.006, 0.0036 + mm / 1000], text: mm + (Ly.nar ? ' mm' : ' mm cube'), sub: p.cut ? f(mm) + ' % pink' : '', side: p.cut && !(Ly.nar && i === 3) ? 'b' : 't', r: p.cut ? 5 : 6 }).reverse().concat([{ at: [0.000, -0.117, 0.007], text: p.cut ? 'put them back' : 'cut them open', sub: Ly.nar ? '' : 'tap the knife', side: Ly.nar ? 'l' : 'b', r: 12, colour: '#FFD36B' }]).sort((a, b) => Ly.nar ? /cut|back/.test(b.text) - /cut|back/.test(a.text) : 0), { rect, avoid: av(S, Ly) });
    if (p.sz === 'cubes') { const [cx, cy] = Ly.c[0], R = Ly.R, k = Math.min(3, 1 + (p.cut ? 0 : 0)); a3().porthole(S, g, { id: 'cube', key: 'agar', cx, cy, R, bg: '#141A24', cam: { theta: -1.42, phi: 0.62, dist: 0.098, target: [-0.064, 0.002, 0.006] }, build: () => () => { } }); rim(g, Ly, 0, 'the two smallest, close up', [10, R * 2 / 53, '10 mm']); return; }
  }

  /* one cell, cut open and as big as the stage; its edge is the handle */
  function drawCell(S, g, Ly) {
    const p = S.p, G = g3(), rect = Ly.rect, c = cellOf(p), sh = c.sh, wd = p.shape === 'sphere' ? sh.a : p.shape === 'flat' ? sh.Rd : sh.len / 2, k = 1 / wd, vis = p.shape === 'thread' ? 0.07 : sh.a * k, hid = said(S) < 0 || !S._done, n = nrm([0, -1, 0.0001]);
    const sc = G.scene(S, 'o2|' + p.shape, K => { K.fluid('#2F6F92', '#0A2438'); const o = a3().o2cell(K, p.shape, vis, 1, { n }), rn = a3().rng6b(5), O2 = Array.from({ length: 2200 }, () => [rn() * 7 - 3.2, rn() * 3.2 - 1.5, rn(), rn(), rn() * 6.283]), sw = K.swarm(2200, new K.T.SphereGeometry(0.0125, 8, 6).scale(1.7, 1, 1), 'gloss', { cast: false, m: { color: '#7CD2FF' } }), qq = new K.T.Quaternion(), ez = new K.T.Vector3(0, 1, 0);
      const depth = (x, z, v) => p.shape === 'sphere' ? 1 - Math.hypot(x, z) : (v - Math.hypot(Math.max(0, Math.abs(x) - (1 - v)), z)) / v;   // how far in, as a share of the way to the middle
      return s => { const q = s.p, c1 = cellOf(q), h = said(s) < 0; let m = 0; O2.forEach(e => { const x = e[0] + 0.05 * Math.sin(s.t * (0.5 + e[3]) + e[4]), z = e[1] + 0.05 * Math.cos(s.t * (0.4 + e[2]) + e[4] * 2), d = depth(x, z, vis); if (d >= 0 && (h || o2At(q.shape, c1.sh.a, c1.D.q, Math.min(1, d)) < e[3])) return; qq.setFromAxisAngle(ez, e[4] + s.t * (e[2] - 0.5)); sw.at(m++, x, -0.016, z, 1, qq); }); sw.done(m); o.paint(h ? 'hid' : [q.lr, q.demand, q.shape].join(), u => o2At(q.shape, c1.sh.a, c1.D.q, u), h ? '#8E8A84' : null); }; }, { id: 'cell' + p.shape, focus: [0, 0, 0], radius: 1.4, env: 0.6, key: 2.2, frame: [[-1.05, -0.05, -1.02], [1.05, 0.05, p.shape === 'sphere' ? 1.12 : 1.02]], view: { theta: -1.36, phi: 0.26 } }); G.draw(g, S, sc, { rect, bg: '#12344A' }); G.handle(g, S, [1, 0, 0], 'grow');
    G.labels(g, S, [hid ? { at: [0, -0.02, 0], text: 'oxygen here?', side: 'b' } : c.core > 0 ? { at: [0, -0.02, 0], text: 'no oxygen here', sub: Math.round(c.coreVol * 100) + ' % of the cell starves', side: 'b', colour: '#FF8A80' } : { at: [0, -0.02, 0], text: Math.round(c.centre * 100) + ' % of the oxygen', sub: 'gets to the middle', side: 'b' }, { at: [1, 0, 0], text: 'pull the edge', sub: 'to grow the cell', side: 'r', r: 13, colour: '#FFD36B' }, { at: [-1.25, -0.02, 0.55], text: 'oxygen', sub: 'blue pairs in the water', side: 'l', colour: '#8FD4FA' }], { rect, avoid: av(S, Ly) });
    const a = G.at(S, [0, 0, 0]), e = G.at(S, [1, 0, 0]), pu = e.ok ? Math.hypot(e.x - a.x, e.y - a.y) * k : 1, L = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].reduce((u, v) => Math.abs(v * pu - 110) < Math.abs(u * pu - 110) ? v : u, 1); a3().rim(g, { nar: Ly.nar, c: [[g.w - (Ly.nar ? 70 : 110), g.h - 46]], R: 0 }, 0, '', [L, pu, fmtUm(L)]);
  }
  /* ---------- one living cell: fly into a part, take it out, see what stops ---------- */
  const REAL = { wall: 'wall', memb: 'membrane', nuc: 'nucleus', mito: 'mito', chl: 'chloro' }, NAMES = { wall: 'cell wall', memb: 'membrane', nuc: 'nucleus', mito: 'mitochondria', chl: 'chloroplasts' };
  const JOB = { wall: 'stops it bursting', memb: 'keeps the insides in', nuc: 'holds the instructions', mito: 'get energy from food', chl: 'make sugar with light' };
  /* u: scene units to a µm; h: how much of the scene the stage shows, up and down; w: from side to side; look: how close the outside view comes first, in µm */
  const INSIDE = {
    wall: { u: 10, h: 5.2, w: 5.2, look: 9, bg: '#22301F', head: ['Inside the wall: strong threads laid across each other', 'it does not stretch much, so the cell cannot burst; water slips through the gaps'], build: K => { const o = a3().wallCut(K); return s => o.step(s.t); }, L: [{ at: [-1.5, -1, 0.9], text: 'a strong thread', sub: 'cellulose, thousands of times thinner than a hair', side: 't' }, { at: [1.35, -0.9, -0.55], text: 'gaps', sub: 'water passes, blue', side: 'b', colour: '#9FDCFF' }] },
    memb: { u: 1000, h: 11, w: 13, look: 9, bg: '#16283A', head: ['The membrane: two thin layers of fat, with doors', 'it keeps the insides in; only some things have a door'], build: K => { const b = a3().bilayer(K); return s => b.step(s.t); }, th: -1.40, ph: 0.22, L: [{ at: [1.2, -1, 4.6], text: 'two layers of fat', side: 'r' }, { at: [0.9, -0.8, 1.5], text: 'a water door', side: 'r' }, { at: [0.9, -0.8, -2.4], text: 'a sugar door', sub: 'opens one side, then the other', side: 'r' }, { at: [-5, -0.8, -3.6], text: 'outside the cell', side: 'b' }, { at: [5, -0.8, -3.6], text: 'inside', side: 'b' }] },
    nuc: { u: 0.084, h: 1.12, w: 1.05, look: 26, bg: '#12252C', head: ['Inside the nucleus: long threads of DNA, the instructions', 'copies of them, violet, go out through the pores to where parts are built'], build: K => { a3().nucleusCut(K, {}); const f = a3().traffic(K, [{ n: 22, r: 0.012, col: '#C9A2FF', glow: '#8E50F0', rate: 0.13, from: a => [(a[0] - 0.5) * 0.3, -0.07, (a[1] - 0.5) * 0.3], to: a => { const q = a[2] * TAU; return [Math.cos(q) * 0.62, -0.07, Math.sin(q) * 0.55]; } }]); return s => f(s.t); }, L: [{ at: [-0.18, -0.02, 0.14], text: 'DNA', sub: 'the instructions, in long threads', side: 'l' }, { at: [0.10, -0.02, 0.05], text: 'where part-builders are made', side: 'r' }, { at: [0.40, -0.02, -0.14], text: 'a double skin with pores', side: 'r' }] },
    mito: { u: 0.465, h: 0.62, w: 1.02, look: 10, bg: '#12252C', head: ['Inside a mitochondrion: sugar and oxygen go in, energy comes out', 'about 2 µm long; plant cells and animal cells both have them'], build: K => { a3().LEVEL.mito(K, K.root); const f = a3().traffic(K, [{ n: 9, r: 0.013, col: '#FFFFFF', rate: 0.14, from: a => [-0.70, -0.06, (a[0] - 0.5) * 0.35], to: a => [-0.1 + a[1] * 0.2, -0.05, (a[2] - 0.5) * 0.14] }, { n: 14, r: 0.009, col: '#6FC4FF', rate: 0.14, from: a => [-0.70, -0.06, (a[0] - 0.5) * 0.5], to: a => [-0.2 + a[1] * 0.4, -0.05, (a[2] - 0.5) * 0.16] }, { n: 46, r: 0.0085, col: '#FFB020', glow: '#FF9A10', rate: 0.26, from: a => [(a[0] - 0.5) * 0.7, -0.05, (a[1] - 0.5) * 0.2], to: a => [0.30 + a[2] * 0.5, -0.07, (a[1] - 0.5) * 0.9] }]); return s => f(s.t); }, L: [{ at: [-0.55, -0.06, 0.02], text: 'sugar and oxygen in', sub: 'white and blue', side: 't' }, { at: [0.52, -0.06, 0.05], text: 'energy out', sub: 'orange sparks', side: 't', colour: '#FFC060' }, { at: [0.02, -0.02, -0.10], text: 'a folded inner skin', sub: 'the energy is freed on the folds', side: 'b' }] },
    chl: { u: 0.188, h: 0.80, w: 1.10, look: 14, bg: '#12252C', head: ['Inside a chloroplast: stacks of green discs catch light and make sugar', 'about 5 µm long; oxygen is given off'], build: K => { a3().LEVEL.chloro(K, K.root); const f = a3().traffic(K, [{ n: 26, r: 0.0085, col: '#FFE680', glow: '#FFD020', rate: 0.42, from: a => [-0.45 + a[0] * 0.62, -0.07, 0.46], to: a => [-0.32 + a[0] * 0.62, -0.04, (a[1] - 0.5) * 0.24] }, { n: 12, r: 0.014, col: '#FFFFFF', rate: 0.13, from: a => [(a[0] - 0.3) * 0.5, -0.05, (a[1] - 0.5) * 0.24], to: a => [0.75, -0.07, -0.10 - a[2] * 0.22] }, { n: 16, r: 0.009, col: '#6FC4FF', rate: 0.16, from: a => [-(a[0] - 0.3) * 0.5, -0.05, (a[1] - 0.5) * 0.24], to: a => [-0.75, -0.07, -0.05 - a[2] * 0.25] }]); return s => f(s.t); }, L: [{ at: [-0.30, -0.07, 0.30], text: 'light in', side: 'l', colour: '#FFE680' }, { at: [0.52, -0.06, -0.10], text: 'sugar out', sub: 'white', side: 'b' }, { at: [-0.52, -0.06, -0.09], text: 'oxygen out', sub: 'blue', side: 'b', colour: '#9FDCFF' }, { at: [0.10, -0.02, 0.10], text: 'stacks of green discs', sub: 'they catch the light', side: 't' }] }
  };
  const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  function drawLiving(S, g, Ly) {
    const p = S.p, G = g3(), W = g.w, H = g.h, live = said(S) >= 0, out = live ? p.out : 'none', a = S.fl || 0, k = S.flk, ctx = g.ctx, U = 1 / 34, fx = k ? 1 - (1 - Math.min(1, a / 0.5)) ** 2 : 0, b = ease((a - 0.45) / 0.55);
    const sc = G.scene(S, 'living', K => { K.fluid('#3E7C86', '#0A1D26'); const pl = new K.T.Plane(new K.T.Vector3(0, 1, 0), 0), e = a3().elodeaCell(K, { plane: pl, n: [0, -1, 0], life: true }); e.g.scale.setScalar(U); S._whole = e; return s => { const l = said(s) >= 0, o = l ? s.p.out : 'none', T = (s.ph || 0) + (s.t || 0); e.live(o, o === 'none' ? 0 : harm(s), T, (s.ph || 0) * 0.8, life(o, o === 'none' ? 0 : hoursOf(s))); }; }, { id: 'living', focus: [0, 0, 0], radius: 1.6, env: 0.55, key: 2.4, light: [-0.5, -0.8, 1.0], frame: Ly.nar ? [[-1.10, -0.2, -0.80], [1.10, 0.2, 0.80]] : [[-1.12, -0.2, -0.56], [1.12, 0.2, 0.60]], view: { theta: -1.45, phi: 0.30 } });
    if (a <= 0 || !S._livFit) { G.draw(g, S, sc, { bg: '#0A1D26' }); S._livFit = 1; } const P = S._whole.parts, at = q => P[q].map(v => v * U), tn = Math.tan(S.cam.fov / 2), px = d => Math.min(W, H) / (2 * tn) / d; let pu = px(S.cam.dist) * U, cam = S.cam;
    if (a > 0 && k) {
      const I = INSIDE[k], C = S._fc || (S._fc = L.Camera({})), Ci = S._ic || (S._ic = L.Camera({})), d1 = I.look * U / (2 * tn), d = Math.exp(Math.log(S.cam.dist) + (Math.log(d1) - Math.log(S.cam.dist)) * ease(fx)), m = clamp((1 - d / S.cam.dist) / (1 - d1 / S.cam.dist), 0, 1), q = at(k);
      Object.assign(C, { theta: S.cam.theta, phi: S.cam.phi, fov: S.cam.fov, dist: d, target: [0, 1, 2].map(i => S.cam.target[i] + (q[i] - S.cam.target[i]) * m) }); cam = C; if (b < 0.999) G.draw(g, S, sc, { cam: C, bg: '#0A1D26' }); else { C.setViewport(W, H); C.update(); C._rect = { x: 0, y: 0, w: W, h: H }; } pu = px(d) * U;
      if (b > 0) {
        const c = G.at(S, q, C), R1 = Math.hypot(W, H) / 2 + 8, R = 10 + (R1 - 10) * b * b, x = c.x + (W / 2 - c.x) * b, y = c.y + (H / 2 - c.y) * b, vis = Math.max(I.h * (W < H ? W / H : 1), I.w * Math.min(W, H) / W) * 1.08, df = vis / (2 * tn), d0 = Math.min(5 * df, Math.max(df, I.u * d * 34)), di = Math.exp(Math.log(d0) + (Math.log(df) - Math.log(d0)) * b), main = S._gl3, si = G.scene(S, 'in|' + k, I.build, { focus: [0, 0, 0], radius: Math.max(0.8, I.h * 0.7), env: 0.62, key: 2.3, light: [-0.4, -0.9, 0.7] });
        Object.assign(Ci, { fov: S.cam.fov, dist: di, target: [0, 0, 0], theta: (I.th || -1.46) + (S.cam.theta + 1.45) * 0.5, phi: clamp((I.ph || 0.2) + (S.cam.phi - 0.30) * 0.5, -0.2, 1.1) }); ctx.save(); if (b < 1) { ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.clip(); } G.draw(g, S, si, { cam: Ci, bg: I.bg }); ctx.restore(); S._gl3 = main; if (b < 0.98) { ctx.save(); ctx.strokeStyle = 'rgba(255,211,107,' + (1 - b).toFixed(2) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.stroke(); ctx.restore(); }
        pu = Math.exp(Math.log(pu) + (Math.log(px(di) * I.u) - Math.log(pu)) * b); if (b > 0.97) G.labels(g, S, I.L.map(l => Ly.nar ? Object.assign({}, l, { sub: '' }) : l), { cam: Ci, avoid: [{ x: 0, y: H - (Ly.nar ? 110 : 60), w: W, h: 110 }] });
      }
    } else {
      const sees = q => (S.seen && S.seen[q]) || (S._done && p.out === 'none') || S._free, gone = out === 'wall' && harm(S) > 0.03, kk = Object.keys(NAMES).filter(q => !gone || q === 'wall' || q === 'nuc');
      kk.forEach(q => G.handle(g, S, at(q), 'fly-' + q, { r: 12 }));
      G.labels(g, S, kk.map(q => ({ at: at(q), text: p.out === q ? live ? 'no ' + NAMES[q] : 'take out: ' + NAMES[q] : NAMES[q], sub: Ly.nar ? '' : p.out === q && live ? 'tap to put back' : sees(q) ? JOB[q] : p.out === 'none' ? 'tap to fly in' : '', side: { wall: 'l', memb: 't', nuc: 't', mito: 'b', chl: 'b' }[q], r: 14, colour: p.out === q ? '#FF9A8A' : '#FFD36B' })), { avoid: [{ x: 0, y: H - 84, w: W, h: 84 }] });
    }
    // a bar of a round length: it shrinks from 20 µm to 2 nm as the camera goes in
    let LL = 1e-4; for (let e = -4; e < 3; e++) [1, 2, 5].forEach(m => { const v = m * Math.pow(10, e); if (v * pu <= (Ly.nar ? 100 : 150)) LL = v; }); a3().rim(g, { nar: Ly.nar, c: [[W - (Ly.nar ? 64 : 104), H - 42]], R: 0 }, 0, '', [LL, pu, LL < 0.0095 ? +(LL * 1000).toFixed(1) + ' nm' : fmtUm(LL)]);
    const chip = (x, y, t, id) => a3().quiz.chip(g, x, y, t, id); if (p.fly !== 'none' && a > 0.9) { if (Ly.nar) { chip(74, H - 92, '← the whole cell', 'in-back'); chip(196, H - 92, 'take it out', 'in-take'); chip(92, H - 62, 'see a real experiment', 'in-real'); } else { chip(W / 2 - 168, H - 26, '← back to the whole cell', 'in-back'); chip(W / 2 - 18, H - 26, 'take it out', 'in-take'); chip(W / 2 + 118, H - 26, 'see a real experiment', 'in-real'); } }
    else if (p.out !== 'none' && live && S._done && !(a > 0)) { const one = p.out === 'mito' || p.out === 'chl' ? 'put them back' : 'put it back'; chip(Ly.nar ? 62 : W / 2 - 80, H - (Ly.nar ? 62 : 26), one, 'in-put'); chip(Ly.nar ? 200 : W / 2 + 62, H - (Ly.nar ? 62 : 26), 'see a real experiment', 'in-real'); }
  }

  function drawStage(S, g) {
    const p = S.p, K = kit(), ctx = g.ctx; if (S._ask !== askKey(p)) setup(S); if (!K || !g3() || !a3() || g.w < 160 || g.h < 160) return; const Ly = lay(g, S); ctx.fillStyle = '#07090E'; ctx.fillRect(0, 0, g.w, g.h); S._Ly = Ly;
    const f = p.setup === 'chloro' ? { bubbles: drawBubbles, engelmann: drawEngelmann, leaf: drawLeaf }[p.cexp] : { living: drawLiving, membrane: drawMembrane, wall: drawWall, nucleus: drawNucleus, mito: drawMito, size: drawSize }[p.setup]; f(S, g, Ly); pills(S, g, Ly); const H = headerOf(S); K.header(g, H[0], H[1]);
  }
  /* dragging: rails, dials and buttons */
  function onDrag(S, e) {
    const p = S.p, id = e.id, st = e.phase === 'start', set = (k, x, lo, hi, d) => { if (x != null && isFinite(x)) p[k] = +clamp(x, lo, hi).toFixed(d); };
    const along = (a, b) => { const A = g3().at(S, a), B = g3().at(S, b), dx = B.x - A.x, dy = B.y - A.y, l = dx * dx + dy * dy; return l > 4 ? clamp(((e.x - A.x) * dx + (e.y - A.y) * dy) / l, 0, 1) : null; };
    if (id.indexOf('snip-') === 0) { const q = S.pieces[+id.slice(5)]; if (st && q && q.cap && q.cap.grow >= 1) { q.cap = null; q.since = 0; q.cut = true; } return; }
    if (id === 'temp' || id === 'bathT') { const lo = id === 'temp' ? 10 : 5, hi = id === 'temp' ? 40 : 45; if (st) S._td = p[id]; S._td = clamp((S._td == null ? p[id] : S._td) + (e.dx - e.dy) * 0.2, lo, hi); p[id] = Math.round(S._td); }
    else if (id === 'str') { const k = p.fill === 'water' ? 'cOut' : 'cIn', z = u => 0.0232 + 0.075 * (0.08 + 0.84 * u) + 0.083, u = along([SYR[0], SYR[1], z(0)], [SYR[0], SYR[1], z(1)]); if (u != null) { const v = +(Math.round(u * 20) / 20).toFixed(2); if (v !== p[k]) { p[k] = v; p.pre = 1; setup(S); } } }
    else if (id === 'salt') { const u = along(uni(PIP[0], PIP[1], 0.22), uni(PIP[0], PIP[1], 0.84)); if (u != null) set('salt', Math.round(u * 100) / 20, 0, 5, 2); }
    else if (id === 'dist') { const u = along([lampX(5), -0.026, 0.02], [lampX(80), -0.026, 0.02]); if (u != null) set('dist', 5 + 75 * u, 5, 80, 0); }
    else if (id === 'spot') { set('spot', p.spot + e.dx / (S._engpx || 1) * 2.4, -150, 150, 0); set('spotY', p.spotY - e.dy / (S._engpx || 1), -18, 18, 0); }
    else if (id === 'iod') { if (st) S.iod = 0.01; }
    else if (id === 'win') { if (st) p.win = p.win === 'cell' ? 'bag' : 'cell'; }
    else if (id.indexOf('fly-') === 0) { if (st) { const k = id.slice(4); if (k === p.out) L.set(S, 'out', 'none'); else p.fly = k; } }
    else if (id === 'in-back') { if (st) p.fly = 'none'; }
    else if (id === 'in-take') { if (st) { const k = p.fly; p.fly = 'none'; if (k !== 'none') L.set(S, 'out', k); } }
    else if (id === 'in-put') { if (st) L.set(S, 'out', 'none'); }
    else if (id === 'in-real') { if (st) { const k = p.fly !== 'none' ? p.fly : p.out; p.fly = 'none'; L.set(S, 'setup', REAL[k]); } }
    else if (id === 'cutc') { if (st) p.cut = !p.cut; }
    else if (id === 'grow') set('lr', p.lr + e.dx * 0.008, 0, 3.3, 2);
  }

  const leafBlue = p => ({ lit: iodineBlue(leafStarch({ green: true, lit: true, hours: p.hours, destarch: p.destarch })), foil: iodineBlue(leafStarch({ green: true, lit: false, hours: p.hours, destarch: p.destarch })) });
  function wallStats(S) {
    const p = S.p, po = piOut(p.salt);
    const on = p.treat === 'noWall' ? S.proto : S.onion, n = on.length;
    let plas = 0, burst = 0, vsum = 0;
    on.forEach(c => { if (p.treat === 'noWall') { if (c.burst) burst++; else vsum += c.vol; } else { vsum += c.vol; if (c.vol < 0.985) plas++; } });
    const rb = S.rbc, lys = rb.filter(b => b.lysed).length, cren = rb.filter(b => !b.lysed && b.V < 0.85 * b.V0).length, vr = rb.filter(b => !b.lysed).reduce((u, b) => u + b.V, 0) / Math.max(1, rb.length - lys);
    const turg = p.treat === 'fresh' ? clamp(ONION.eps * (vsum / n - 1), 0, 1) : 0;
    const onionEq = p.treat === 'noWall' ? freeProto(ONION.pi, po) : p.treat === 'boiled' ? 1 : walled(ONION.pi, po).v;
    return {
      n, plas, burst, plasPct: plas / n * 100, burstPct: burst / n * 100, onionV: p.treat === 'noWall' ? vsum / Math.max(1, n - burst) : vsum / n, lys, lysPct: lys / rb.length * 100, cren, crenPct: cren / rb.length * 100, rbcV: vr, turg, onionEq,
      onionDir: p.treat === 'boiled' ? 'nothing held: membranes dead' : onionEq > 1.002 ? 'in, until the wall pushes back' : onionEq < 0.998 ? 'out: the protoplast shrinks' : 'no change',
      rbcDir: rbcV(p.salt) > 91.5 ? 'in' + (lys > rb.length / 2 ? ', until it bursts' : '') : rbcV(p.salt) < 88.5 ? 'out: it shrinks' : 'no change',
      onionVol: p.treat === 'noWall' ? (burst / n > 0.5 ? 'most burst' : Math.round(onionEq * 100) + ' %') : Math.round(onionEq * 100) + ' % of the wall',
      rbcVol: lys / rb.length > 0.5 ? 'most burst' : rbcV(p.salt).toFixed(0) + ' fL (of 90)',
      turgor: p.treat === 'fresh' ? (turg > 0.005 ? turg.toFixed(2) + ' MPa: firm' : 'none: limp') : p.treat === 'boiled' ? 'none: dead' : 'none: no wall',
      onionSeen: p.treat === 'noWall' ? burst + ' of ' + n + ' burst' : p.treat === 'boiled' ? 'the red leaked out' : plas + ' of ' + n + ' shrunk',
      rbcSeen: lys + ' burst · ' + cren + ' spiky'
    };
  }

  /* ============================================================
     THE HEADER — the question, then the finding with its number
     ============================================================ */
  const ttl = S => ({ living: 'A living pondweed cell, its near side cut away', membrane: S.p.fill === 'starch' && S.p.bath === 'iodine' ? 'A bag full of starch and sugar, in iodine' : 'A bag with tiny pores, in a beaker', wall: { onion: 'Onion cells in salt water', blood: 'Red blood cells in salt water', both: 'Onion cells and red blood cells, in the same salt water' }[S.p.cells], nucleus: 'Acetabularia: one cell as tall as your thumb', mito: 'Three sealed vials, each with a drop that can move', chloro: { bubbles: 'Pondweed under a lamp', engelmann: 'A green cell, and bacteria that look for oxygen', leaf: 'A leaf, tested for starch' }[S.p.cexp], size: { cubes: 'Four agar cubes in pink dye', cell: 'One cell in water that holds oxygen' }[S.p.sz] })[S.p.setup];
  function headerOf(S) {
    const p = S.p, A = Q(S), k = said(S), done = !A || S._done, join = (...a) => a.filter(Boolean).join(' · '), mine = '', said2 = '';
    if (p.setup === 'living') {
      if (S.fl > 0.55 && p.fly !== 'none') return INSIDE[S.flk].head; if (k >= 0 && p.fly !== 'none' && p.fly !== p.out) return ['Flying into ' + PART[p.fly] + '…', 'watch the scale bar shrink']; const f = lifeNow(S), at = clockOf(hoursOf(S)) + ' later';
      if (k < 0) return [ttl(S), p.out === 'none' ? 'about 70 µm long, as wide as a hair' : PART[p.out] + ' can come out: what will go wrong first?'];
      if (p.out === 'none') return done ? ['Mitochondria get energy out of food; chloroplasts make the food', 'tap a ring to fly in again, or take a part out'] : ['Tap a gold ring to fly into that part', join(seenN(S) + ' of 5 parts seen', 'find the one that gives off energy')];
      if (!done) return ['Watch the cell: ' + at, PART[p.out] + (p.out === 'mito' || p.out === 'chl' ? ' are' : ' is') + ' gone'];
      return [{ wall: 'No wall: water kept coming in, and the cell burst', memb: 'No membrane: the cell’s insides leaked away in seconds', nuc: 'No nucleus: worn parts are not replaced, and the cell runs down', mito: 'No mitochondria: its parts all but stop moving, though there is still sugar', chl: 'No chloroplasts: no new sugar. The store lasts two days, then the energy goes' }[p.out], join(at, { wall: 'the wall was holding it together', memb: 'the membrane was holding everything in', nuc: 'the nucleus holds the instructions for new parts', mito: 'mitochondria get the energy out of sugar', chl: 'chloroplasts make sugar with light' }[p.out])];
    }
    if (p.setup === 'membrane') {
      const B = S.bag, m = massPct(B), now = join(fmtT(S.ts), p.temp + ' °C', 'mass ' + (m >= 0 ? '+' : '−') + Math.abs(m).toFixed(1) + ' %'); if (k < 0) return [ttl(S), join(p.temp + ' °C', 'the bag is weighed as it hangs')]; if (!done) return ['Watch the bag: ' + fmtT(S.ts) + (p.fill === 'starch' && p.bath === 'iodine' ? '' : ' of 30 min'), join(said2, now)];
      if (p.fill === 'starch' && p.bath === 'iodine') return [boundOf(B) > 0.3 ? 'Iodine got in and glucose got out; starch is too big for the pores' : 'Watch: the bag turns blue-black as iodine gets in', join(mine, now)];
      return [Math.abs(m) < (p.fill === 'salt' ? 1.5 : 0.3) ? 'The bag’s mass has hardly changed: ' + m.toFixed(1) + ' %' : (m > 0 ? 'Water moves into the bag: it has gained ' : 'Water leaves the bag: it has lost ') + Math.abs(m).toFixed(1) + ' %', join(mine, p.fill === 'salt' ? 'salt slips out through the pores, so little water is pulled in' : 'water moves toward the stronger solution', fmtT(S.ts))];
    }
    if (p.setup === 'wall') { const W = wallStats(S), no = p.treat === 'noWall', now = join('salt ' + p.salt.toFixed(2) + ' %', p.cells !== 'blood' && (p.treat === 'boiled' ? 'the onion’s ' + W.onionSeen.replace(/^the /, '') : 'onion ' + W.onionSeen), p.cells !== 'onion' && 'blood ' + fmtN(W.lys) + ' of ' + fmtN(S.rbc.length) + ' burst'); if (k < 0) return [ttl(S), join('body fluid is 0.9 %')]; if (!done) return [(p.salt > 0 ? 'The salt water goes on: watch, ' : 'Pure water goes on: watch, ') + fmtT(S.ts), join(said2, now)];
      if (p.cells === 'blood') return [W.lysPct > 50 ? 'Water rushed in and burst them: a red cell has no wall' : W.lysPct > 5 ? Math.round(W.lysPct) + ' % burst; the rest swelled' : W.rbcV < 82 ? 'Water left the red cells: they shrank and went spiky' : W.rbcV > 97 ? 'They swelled a little, but none burst' : 'The red cells keep their shape', join(mine, now)];
      if (p.cells === 'onion' && !no && p.treat !== 'boiled') return [W.plasPct > 50 ? 'Water left: ' + W.plas + ' of ' + W.n + ' cells shrank off their walls' : W.plasPct > 5 ? 'Only ' + W.plas + ' of ' + W.n + ' shrank: this salt is close to the cells’ own strength' : 'Water pushed in, but the wall held: the cell is firm', join(mine, now)];
      return [no ? (W.burstPct > 50 ? 'Without their walls the onion cells burst too' : W.onionV < 0.9 ? 'In strong salt the freed onion cells shrink: none burst' : 'Without walls, ' + W.burst + ' of ' + W.n + ' onion cells have burst') : p.treat === 'boiled' ? 'Boiled, the membranes are dead: the red leaks out and nothing shrinks' : W.lysPct > 50 ? 'The red cells burst; the onion’s wall held it together' : W.plasPct > 50 ? 'Water left both: the onion shrank off its wall, the red cells went spiky' : W.lysPct > 5 ? Math.round(W.lysPct) + ' % of the red cells burst; no onion cell did' : 'In ' + p.salt.toFixed(2) + ' % salt neither bursts', join(mine, now)]; }
    if (p.setup === 'nucleus') { const all = S.pieces.flatMap(q => q.caps), made = all.length, last = all.sort((a, b) => b.day - a.day)[0], live = S.pieces.filter(q => q.alive && q.kind !== 'cap').length, now = join('day ' + S.day.toFixed(0), made + ' cap' + (made === 1 ? '' : 's') + ' grown', 'the gold rings snip a cap off'); if (k < 0) return [ttl(S), 'a giant green cell, 5 cm tall, with its nucleus in the base']; if (!done) return ['Day ' + S.day.toFixed(0) + ' of 100: ' + (made ? made + ' cap' + (made > 1 ? 's' : '') + ' so far' : 'no cap yet'), join(said2, 'the gold ring snips a cap off')]; return [!last ? 'Day ' + S.day.toFixed(0) + ': no cap yet — ' + (S.pieces.some(q => q.nuclei.length) ? 'instructions are building up in the stalk' : 'nothing makes new instructions') : 'Cap ' + made + ' is ' + (last.f < 0.25 ? 'smooth' : last.f > 0.75 ? 'notched' : 'in between') + ', ' + (last.f > 0.25 && last.f < 0.75 ? Math.round(last.f * 100) + ' % notched' : 'like ' + (last.f > 0.5 ? 'the blue' : 'the orange') + ' instructions') + ': ' + (last.f > 0.25 && last.f < 0.75 && p.op !== 'two' ? 'the old instructions are not used up' : p.op === 'pieces' ? 'only the piece with the nucleus can go on making them' : 'the nucleus decides'), join(S.day > 60 ? mine : '', now)]; }
    if (p.setup === 'mito') { const R = respNow(S), c = R.v1 - R.d, o = RESP.org[p.org].name, now = join(fmtT(S.ts), p.bathT + ' °C', p.koh ? '' : done ? 'no KOH: CO₂ out hides the oxygen in' : 'no KOH: nothing soaks up the CO₂'); if (k < 0) return [ttl(S), join('a drop moves in as its vial uses up oxygen', p.koh ? 'KOH soaks up the CO₂ they breathe out' : 'no KOH: nothing soaks up the CO₂')]; if (!done) return ['Watch the three drops: ' + fmtT(S.ts) + ' of 20 min', join(said2, now)]; return [c < 0.002 && S.ts > 200 ? (p.org === 'boiled' ? 'Boiled peas are dead: they use no oxygen' : 'The drop hardly moves: as much CO₂ comes out as oxygen goes in') : (p.mass + ' g of ' + o + ' used ' + c.toFixed(2) + ' mL of oxygen in ' + fmtT(S.ts)), join(mine, full(S) ? 'the drop is at the end of its scale' : now, 'dry peas ' + (R.v2 - R.d).toFixed(3) + ' mL')]; }
    if (p.setup === 'chloro' && p.cexp === 'bubbles') { const T = waterAt(p, S.ts), n = bubbles(p.dist, p.bicarb, T, p.colour), n2 = bubbles(p.dist * 2, p.bicarb, T, p.colour), now = join('water ' + T.toFixed(0) + ' °C', p.bicarb > 0 ? p.bicarb.toFixed(1) + ' % bicarbonate' : 'no bicarbonate', p.colour + ' light'); if (k < 0) return [ttl(S), join('now ' + n.toFixed(n < 3 ? 1 : 0) + ' bubbles a minute at ' + p.dist + ' cm')]; if (!done && S._free) return ['Counting bubbles at ' + p.dist + ' cm…', now]; if (!done) return ['Now drag the lamp to ' + A.to + ' cm and count: ' + n.toFixed(1) + ' a minute at ' + p.dist + ' cm', p.dist === A.from ? 'the ruler is under the lamp' : 'it was ' + A.n0.toFixed(1) + ' at ' + A.from + ' cm']; return [n < 0.05 ? 'No bubbles at ' + p.dist + ' cm: the plant uses up all the oxygen it makes' : n.toFixed(1) + ' bubbles of oxygen a minute with the lamp ' + p.dist + ' cm away', join(A && !S._free && A.col === p.colour && A.from !== p.dist ? 'it was ' + A.n0.toFixed(1) + ' at ' + A.from + ' cm' : '', mine, now)]; }
    if (p.setup === 'chloro' && p.cexp === 'engelmann') { if (A && k < 0) return [ttl(S), 'Engelmann did this in 1882']; if (!done) return p.light === 'spot' ? [S.sOn > 2 ? 'Now drag the spot off the green ribbon, and wait' : S.sOff > 2 ? 'Now drag the spot onto the green ribbon, and wait' : 'One spot of light: watch where the bacteria swim', 'only the spot is lit; the rest of the cell is in the dark'] : ['The light is on: watch where the bacteria swim', 'they swim toward oxygen']; const E = engCounts(S), b = E.bands, f = spotShare(p); if (p.light === 'spectrum') return ['The bacteria crowd where the light is blue (' + b[0].n + ') and red (' + b[3].n + '), not green (' + b[1].n + ')', join(mine, 'chloroplasts make most oxygen in the light they absorb')]; if (p.light === 'spot') return [f > 0.4 ? 'The spot is on the green ribbon: oxygen is made and bacteria gather' : f < 0.08 ? 'The spot misses the green ribbon: no oxygen, and no crowd' : 'The spot only just touches the green: a little oxygen, a small crowd', 'drag the gold spot anywhere on the cell']; return [p.light === 'green' ? 'Green light brings ' + E.near + ' bacteria to the thread; white light brings ' + whiteNear(p.seed) : 'In white light the bacteria gather all along the green thread', p.light === 'green' ? 'most green light passes through the weed, so it makes less oxygen' : E.near + ' of ' + (S.bact || []).length + ' are touching it or nearly']; }
    if (p.setup === 'chloro') { const B = leafBlue(p), now = join(p.hours + ' h in the light', p.destarch ? 'kept in the dark for two days first' : 'not kept in the dark first'); if (k < 0) return [ttl(S), now]; if (!(S.iod > 0)) return ['The leaf is pale now: tap the iodine bottle', join('iodine turns starch blue-black', now)]; if (!done) return ['Iodine is on the leaf: watch the colour come', now]; return [B.lit > 0.45 && !(p.foil && B.foil > 0.45) ? 'Starch only where the leaf was both green and lit' : B.lit > 0.45 ? 'All the green turned: the old starch was still there, so the test proves nothing' : 'No starch yet: ' + p.hours + ' h of light was not enough', join(mine, now)]; }
    if (p.sz === 'cubes') { const x = front(S.ts, 20); if (k < 0) return [ttl(S), 'the dye soaks in from every side at the same speed']; if (!done) return S.ts < 1200 ? ['The dye is soaking in: ' + fmtT(S.ts) + ' of 20 min', 'watch the edges'] : ['20 minutes are up: tap the knife and cut them open', 'the pink edge has stopped']; return ['Dye got ' + x.toFixed(1) + ' mm in: the 5 mm cube is pink through, the 30 mm cube only ' + Math.round(pinkFrac(30, x) * 100) + ' %', join(mine, 'small things have more surface for each bit of volume')]; }
    const c = cellOf(p); if (k < 0) return [ttl(S), join(c.D.name, fmtUm(2 * c.R) + ' across')]; if (!done) return ['Oxygen is soaking in…', said2]; return [c.core > 0 ? 'Too big: oxygen runs out ' + fmtUm(c.sh.a - c.core) + ' in, and ' + Math.round(c.coreVol * 100) + ' % of the cell starves' : 'Oxygen reaches the middle: ' + Math.round(c.centre * 100) + ' % of what the water holds', join(mine, c.D.name, p.shape === 'sphere' ? 'a ball ' + fmtUm(2 * c.R) + ' across' : 'the same volume, thinner', c.D.realName)];
  }

  /* ============================================================
     PLOTS
     ============================================================ */
  /* a graph drawn from the model would give the answer away: it waits for the evidence */
  const early = S => { const p = S.p; return !!Q(S) && !S._done && !S._free; };
  const LINES = [['sugar', '#FFE9A8', 'sugar in store'], ['energy', '#FF9A3C', 'energy'], ['good', '#7FD48A', 'parts in good repair'], ['inside', '#8FB4FF', 'insides kept in']];
  function plotLife(S, g) {
    const K = kit(), out = S.p.out, T = SPAN[out], u = out === 'none' ? 1 : harm(S), day = T > 40, k = T < 1 / 30 ? 3600 : T < 1 ? 60 : day ? 1 / 24 : 1, Kk = K.plotKey(g, LINES.map(l => ({ c: l[1], label: l[2] })));
    const P = g.Plot({ xmin: 0, xmax: T * k, ymin: 0, ymax: 108, pad: { t: Kk.t }, xfmt: v => v.toFixed(T * k < 3 ? 1 : 0), xlabel: (k === 3600 ? 'seconds' : k === 60 ? 'minutes' : k === 1 ? 'hours' : 'days') + (out === 'none' ? '' : ' without ' + PART[out]), ylabel: '% of a healthy cell', yfmt: v => v.toFixed(0) }).frame();
    P.clip(() => LINES.forEach(([key, c], j) => { const pts = []; for (let i = 0; i <= 90; i++) { const h = i / 90 * u * T, f = life(out, h); pts.push([h * k, (key === 'good' ? (1 - f.broken) / 0.96 : f[key]) * 100 - j * 0.8]); } P.line(pts, c, 2.4); const q = pts[pts.length - 1]; if (out !== 'none') P.dot(q[0], q[1], 4, c); })); Kk.draw(P);
  }
  const SIZES = [['the cell', 70, '#9FE0B8'], ['nucleus', 10, '#B79AF0'], ['chloroplast', 5, '#58B13A'], ['mitochondrion', 2, '#E07A2E'], ['wall, how thick', 1, '#DCCB94'], ['membrane, how thick', 0.005, '#FFD66B']];
  function plotSizes(S, g) {
    const lg = v => Math.log10(v), P = g.Plot({ xmin: 0.4, xmax: 6.6, ymin: lg(0.001), ymax: lg(300), pad: { t: 14 }, xticks: SIZES.map((_, i) => i + 1), xfmt: v => (SIZES[Math.round(v) - 1] || [''])[0].split(',')[0], ylabel: 'each line is 10 times bigger', yticks: [-3, -2, -1, 0, 1, 2], yfmt: v => ['1 nm', '10 nm', '100 nm', '1 µm', '10 µm', '100 µm'][Math.round(v) + 3] || '' }).frame();
    SIZES.forEach(([, v, c], i) => { P.bar(i + 1, lg(v), 0.3, lg(0.001), c); P.tag(i + 1, lg(v), v < 0.1 ? '5 nm thick' : v === 1 ? '1 µm thick' : v + ' µm', '#EAF1FF', 'center', -9); });
  }
  function plotStarve(S, g) {
    const p = S.p, K = kit(), c = cellOf(p), xs = []; for (let i = 0; i <= 110; i++) xs.push(i / 110 * 3.3);
    const Kk = K.plotKey(g, [{ c: '#FF8A80', label: 'a cell like this one' }, { c: '#FFD66B', dot: true, label: 'yours' }]), P = g.Plot({ xmin: 0.3, xmax: 3.6, ymin: 0, ymax: 105, pad: { t: Kk.t }, xticks: [1, 2, 3], xfmt: v => fmtUm(Math.pow(10, v)), xlabel: p.shape === 'sphere' ? 'how wide the cell is' : 'as much inside as a ball this wide', ylabel: 'of the cell starving, %', yfmt: v => v.toFixed(0) }).frame();
    P.clip(() => { P.line(xs.map(x => [x + Math.log10(2), cellOf(Object.assign({}, p, { lr: x })).coreVol * 100]), '#FF8A80', 2.4); P.dot(p.lr + Math.log10(2), c.coreVol * 100, 5.5, '#FFD66B', '#0B0F18'); }); Kk.draw(P);
  }
  function plot1(S, g) {
    const p = S.p, K = kit(); if (p.setup === 'living') return plotLife(S, g); if (p.setup === 'size' && p.sz === 'cell' && !early(S)) return plotStarve(S, g); if (early(S) && (p.setup === 'wall' || p.setup === 'chloro' || p.setup === 'size')) return a3().quiz.hold(g);
    if (p.setup === 'membrane') {
      const H = S.hist, tmax = Math.max(30, S.ts / 60 * 1.1), items = [{ c: '#FFD66B', label: 'this bag' }];
      const fam = !early(S) && p.fill === 'sucrose' && p.bath === 'water' ? famCurves(p) : null;
      if (fam) items.push({ c: 'rgba(201,212,234,.5)', label: '0.2 … 1.0 M sucrose', dash: [4, 3] });
      const Kk = K.plotKey(g, items), ys = H.map(q => q[1]).concat(fam ? fam.flatMap(c => c.pts.map(q => q[1])) : []), lo = Math.min(-2, ...ys), hi = Math.max(2, ...ys);
      const P = g.Plot({ xmin: 0, xmax: tmax, ymin: lo * 1.15, ymax: hi * 1.15, pad: { t: Kk.t }, xfmt: v => v.toFixed(0), xlabel: 'minutes', ylabel: 'mass change, %', yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.hline(0, 'rgba(201,212,234,.35)'); if (fam) fam.forEach(c => { P.line(c.pts, 'rgba(201,212,234,.45)', 1.2, [4, 3]); const q = c.pts[c.pts.length - 1]; if (q[0] <= tmax) P.tag(q[0], q[1], c.c.toFixed(1) + ' M', '#AFC0D8', 'right', -6); }); P.line(H.map(q => [q[0], q[1]]), '#FFD66B', 2.5); const q = H[H.length - 1]; if (q) P.dot(q[0], q[1], 4.5, '#FFD66B'); });
      Kk.draw(P); return;
    }
    if (p.setup === 'wall') {
      const W = wallStats(S), on = p.cells !== 'blood', bl = p.cells !== 'onion', nw = p.treat === 'noWall', items = [on && !nw && { c: '#E08ABE', label: 'onion cells shrunk' }, on && nw && { c: '#9FE0B8', label: 'freed onion cells burst' }, bl && { c: '#FFB0A0', label: 'red cells burst' }, bl && { c: '#8FB4FF', label: 'red cells spiky', dash: [2, 3] }].filter(Boolean);
      const Kk = K.plotKey(g, items), xs = []; for (let i = 0; i <= 120; i++) xs.push(i / 40);
      const P = g.Plot({ xmin: 0, xmax: 3, ymin: 0, ymax: 105, pad: { t: Kk.t }, xlabel: 'salt, %', ylabel: 'cells, %', xticks: [0, 0.5, 0.9, 1.5, 2, 3], xfmt: v => String(v), yticks: [0, 50, 100], yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => {
        if (on && !nw) P.line(xs.map(x => [x, fracPlas(x) * 100]), '#E08ABE', 2.2); if (bl) P.line(xs.map(x => [x, fracLysed(x) * 100]), '#FFB0A0', 2.2);
        if (on && nw) P.line(xs.map(x => [x, fracBurstProto(x) * 100]), '#9FE0B8', 2.2); if (bl) P.line(xs.map(x => [x, rbcV(x) < 0.85 * RBC.V0 ? 100 : 0]), '#8FB4FF', 1.4, [2, 3]);
        P.vline(p.salt, 'rgba(255,214,107,.8)', [3, 3]);
        if (on && p.treat === 'fresh') P.dot(p.salt, W.plasPct, 5, '#E08ABE', '#0B0F18'); else if (on && nw) P.dot(p.salt, W.burstPct, 5, '#9FE0B8', '#0B0F18');
        if (bl) P.dot(p.salt, W.lysPct, 5, '#FFB0A0', '#0B0F18');
        if (on && !nw) P.tag(PCT_PLAS50, 50, 'half have shrunk: ' + PCT_PLAS50.toFixed(2) + ' %', '#E08ABE', 'left', -10);
      });
      Kk.draw(P); return;
    }
    if (p.setup === 'nucleus') {
      const H = S.hist, pcs = S.pieces, items = [];
      const withS = pcs.map((pc, i) => ({ pc, i })).filter(o => o.pc.kind !== 'cap');
      withS.forEach(({ pc }, j) => { if (withS.length > 1) items.push({ c: j ? '#9FE0B8' : '#FFD66B', label: pc.name + ': all substance', dash: j ? [5, 3] : null }); });
      if (withS.length === 1) items.push({ c: '#E8B458', label: 'mediterranea’s' }, { c: '#7FC8F0', label: 'crenulata’s' });
      items.push({ c: 'rgba(255,138,128,.8)', label: 'a cap needs 10', dash: [3, 3] });
      const Kk = K.plotKey(g, items), top = Math.max(22, ...H.flatMap(q => q.slice(1).map(v => v[0] + v[1]))) * 1.1;
      const P = g.Plot({ xmin: 0, xmax: Math.max(40, S.day * 1.1, 60), ymin: 0, ymax: top, pad: { t: Kk.t }, xfmt: v => v.toFixed(0), xlabel: 'days', ylabel: 'cap substance, units', yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => {
        P.hline(ACET.theta, 'rgba(255,138,128,.7)', [3, 3]);
        withS.forEach(({ pc, i }, j) => {
          const pts = H.map(q => [q[0], q[i + 1]]);
          if (withS.length === 1) { P.line(pts.map(q => [q[0], q[1][0]]), '#E8B458', 2.2); P.line(pts.map(q => [q[0], q[1][1]]), '#7FC8F0', 2.2); }
          else P.line(pts.map(q => [q[0], q[1][0] + q[1][1]]), j ? '#9FE0B8' : '#FFD66B', 2.2, j ? [5, 3] : null);
          pc.caps.forEach(c => { P.vline(c.day, 'rgba(201,212,234,.3)'); P.tag(c.day, top * 0.92, Math.round(c.f * 100) + '%', '#EAF1FF', 'left', 0); });
        });
        P.vline(S.day, 'rgba(255,214,107,.6)', [2, 3]);
      });
      Kk.draw(P); return;
    }
    if (p.setup === 'mito') {
      const H = S.hist, items = [{ c: '#FFD66B', label: RESP.org[p.org].name }, { c: '#C9B878', label: 'dry peas' }, { c: '#8FB4FF', label: 'beads (the control)' }, { c: '#9FE0B8', label: 'corrected', dash: [5, 3] }];
      const Kk = K.plotKey(g, items), tmax = Math.max(20, S.ts / 60 * 1.1), top = Math.max(0.2, ...H.map(q => q[1])) * 1.15;
      const P = g.Plot({ xmin: 0, xmax: tmax, ymin: 0, ymax: top, pad: { t: Kk.t }, xfmt: v => v.toFixed(0), xlabel: 'minutes', ylabel: 'gas used, mL', yfmt: v => v.toFixed(2) }).frame();
      P.clip(() => {
        P.line(H.map(q => [q[0], q[1]]), '#FFD66B', 2.4); P.line(H.map(q => [q[0], q[2]]), '#C9B878', 2); P.line(H.map(q => [q[0], q[3]]), '#8FB4FF', 2); P.line(H.map(q => [q[0], q[1] - q[3]]), '#9FE0B8', 1.6, [5, 3]);
        H.forEach(q => { if (q[0] % 5 === 0) { P.dot(q[0], q[1], 3.5, '#FFD66B'); P.dot(q[0], q[2], 3, '#C9B878'); P.dot(q[0], q[3], 3, '#8FB4FF'); } });
      });
      Kk.draw(P); return;
    }
    if (p.setup === 'chloro') {
      if (p.cexp === 'bubbles') {
        const T = waterAt(p, S.ts), items = [{ c: '#FFD66B', label: 'bubbles a minute (' + p.colour + ')' }, { c: 'rgba(201,212,234,.55)', label: 'if light alone set the pace: 1/d²', dash: [4, 3] }];
        const Kk = K.plotKey(g, items), xs = []; for (let d = 5; d <= 80; d += 0.5) xs.push(d);
        const top = Math.max(5, ...xs.map(d => bubbles(d, p.bicarb, T, p.colour))) * 1.2, ref = bubbles(40, p.bicarb, T, p.colour) + respE(T) / EL.BUBBLE;
        const P = g.Plot({ xmin: 5, xmax: 80, ymin: 0, ymax: top, pad: { t: Kk.t }, xfmt: v => v.toFixed(0), xlabel: 'lamp distance, cm', ylabel: 'bubbles a minute', yfmt: v => v.toFixed(0) }).frame();
        P.clip(() => { P.line(xs.map(d => [d, ref * Math.pow(40 / d, 2) - respE(T) / EL.BUBBLE]), 'rgba(201,212,234,.5)', 1.3, [4, 3]); P.line(xs.map(d => [d, bubbles(d, p.bicarb, T, p.colour)]), '#FFD66B', 2.4); P.dot(p.dist, bubbles(p.dist, p.bicarb, T, p.colour), 5.5, '#FFD66B', '#0B0F18'); const c = compensation(p.bicarb, T, p.colour); if (isFinite(c) && c < 80) { P.vline(c, 'rgba(255,138,128,.7)', [3, 3]); P.tag(c, top * 0.85, 'made = used', '#FF8A80', 'left', 0); } });
        Kk.draw(P); return;
      }
      if (p.cexp === 'engelmann') {
        const items = [{ c: '#FFD66B', box: true, label: 'bacteria by the filament' }, { c: '#9FE0B8', label: 'light the alga absorbs, %' }];
        const Kk = K.plotKey(g, items);
        if (p.light === 'spot') {
          const P = g.Plot({ xmin: -150, xmax: 150, ymin: 0, ymax: 1.05, pad: { t: Kk.t }, xlabel: 'where the spot is, µm along the filament', ylabel: 'of the spot on a chloroplast', yfmt: v => (v * 100).toFixed(0) + '%' }).frame();
          const xs = []; for (let x = -150; x <= 150; x += 1) xs.push([x, Math.min(1, spotOnRibbon(x, p.spotY) / SPI.full)]);
          P.clip(() => { P.area(xs, 0, 'rgba(111,224,160,.25)'); P.line(xs, '#9FE0B8', 2); P.vline(p.spot, '#FFD66B', [3, 3]); P.dot(p.spot, spotShare(p), 5, '#FFD66B'); });
          Kk.draw(P); return;
        }
        const nb = 32, bins = new Array(nb).fill(0); (S.bact || []).forEach(b => { if (Math.abs(b.y) > 60 || b.x < ENG.x0 || b.x > ENG.x1) return; bins[Math.min(nb - 1, Math.floor((b.x - ENG.x0) / (ENG.x1 - ENG.x0) * nb))]++; });
        const top = Math.max(8, ...bins) * 1.15;
        const P = g.Plot({ xmin: 400, xmax: 720, ymin: 0, ymax: top, pad: { t: Kk.t }, xlabel: 'colour of the light, nm', ylabel: 'bacteria', yfmt: v => v.toFixed(0) }).frame();
        P.clip(() => { bins.forEach((n, i) => { const nm = 400 + (i + 0.5) * 320 / nb; P.bar(nm, n, 5, 0, specCol(nm)); }); const xs = []; for (let nm = 400; nm <= 720; nm += 4) xs.push([nm, absorb(nm) * top * 0.9]); P.line(xs, '#9FE0B8', 2); });
        Kk.draw(P); return;
      }
      const items = [{ c: '#AFC4FF', label: 'green, lit' }, { c: '#E8B870', label: 'green, under foil', dash: [5, 3] }, { c: '#DCE6F6', label: 'white edge', dash: [2, 3] }];
      const Kk = K.plotKey(g, items), xs = []; for (let h = 0; h <= 8; h += 0.25) xs.push(h);
      const P = g.Plot({ xmin: 0, xmax: 8, ymin: 0, ymax: 1.05, pad: { t: Kk.t }, xlabel: 'hours in the light', ylabel: 'iodine’s blue-black', yfmt: v => (v * 100).toFixed(0) + '%' }).frame();
      P.clip(() => { P.line(xs.map(h => [h, iodineBlue(leafStarch({ green: true, lit: true, hours: h, destarch: p.destarch }))]), '#AFC4FF', 2.4); P.line(xs.map(h => [h, iodineBlue(leafStarch({ green: true, lit: false, hours: h, destarch: p.destarch }))]), '#E8B870', 2, [5, 3]); P.line(xs.map(h => [h, 0.004]), '#DCE6F6', 1.6, [2, 3]); P.vline(p.hours, 'rgba(255,214,107,.8)', [3, 3]); });
      Kk.draw(P); return;
    }
    // size: the cubes over time
    const cols = ['#FFD66B', '#9FE0B8', '#8FB4FF', '#FF8A80'], items = CUBES.map((mm, i) => ({ c: cols[i], label: mm + ' mm cube' }));
    const Kk = K.plotKey(g, items), tmax = Math.max(20, S.ts / 60 * 1.15), xs = []; for (let i = 0; i <= 120; i++) xs.push(i / 120 * tmax);
    const P = g.Plot({ xmin: 0, xmax: tmax, ymin: 0, ymax: 105, pad: { t: Kk.t }, xfmt: v => v.toFixed(0), xlabel: 'minutes in the dye', ylabel: 'of the cube reached, %', yfmt: v => v.toFixed(0) }).frame();
    P.clip(() => { CUBES.forEach((mm, i) => P.line(xs.map(t => [t, pinkFrac(mm, front(t * 60, 20)) * 100]), cols[i], 2.2)); P.vline(S.ts / 60, 'rgba(255,214,107,.7)', [3, 3]); });
    Kk.draw(P);
  }
  let famCache = null;
  function famCurves(p) {
    const key = p.temp; if (famCache && famCache.key === key) return famCache.c;
    const c = [0.2, 0.4, 0.6, 0.8, 1.0].map(cc => { const q = Object.assign({}, p, { fill: 'sucrose', cIn: cc, bath: 'water' }), B = bagStart(q), pts = [[0, 0]]; for (let m = 1; m <= 90; m++) { for (let i = 0; i < 30; i++) bagStep(B, 2, q.temp); pts.push([m, massPct(B)]); } return { c: cc, pts }; });
    famCache = { key, c }; return c;
  }
  function plot2(S, g) {
    const p = S.p, K = kit(); if (p.setup === 'living') return plotSizes(S, g); if (early(S) && p.setup !== 'nucleus' && !(p.setup === 'membrane' && p.fill === 'starch')) return a3().quiz.hold(g);
    if (p.setup === 'membrane') {
      if (p.fill === 'starch') {
        const H = S.hist, items = [{ c: '#FFD66B', label: 'glucose outside, %' }, { c: '#C07A22', label: 'iodine inside, 1 = as in the beaker' }, { c: '#FF8A80', label: 'starch outside', dash: [3, 3] }];
        const Kk = K.plotKey(g, items), tmax = Math.max(30, S.ts / 60 * 1.1), top = Math.max(1.1, ...H.map(q => Math.max(q[2], q[3]))) * 1.15;
        const P = g.Plot({ xmin: 0, xmax: tmax, ymin: 0, ymax: top, pad: { t: Kk.t }, xfmt: v => v.toFixed(0), xlabel: 'minutes', ylabel: 'how strong', yfmt: v => v.toFixed(1) }).frame();
        P.clip(() => { P.line(H.map(q => [q[0], q[2]]), '#FFD66B', 2.4); P.line(H.map(q => [q[0], q[3]]), '#C07A22', 2.4); P.line(H.map(q => [q[0], 0.01]), '#FF8A80', 1.6, [3, 3]); });
        Kk.draw(P); return;
      }
      const items = [{ c: '#FFD66B', label: 'sucrose' }, { c: '#8FB4FF', label: 'salt' }, { c: '#FF8A80', dot: true, label: 'this bag' }];
      const Kk = K.plotKey(g, items), key = p.temp;
      if (!S._diffKey || S._diffKey !== key) { const mk = f => { const out = []; for (let d = -1; d <= 1.001; d += 0.1) { const q = Object.assign({}, p, d >= 0 ? { fill: f, cIn: d, bath: 'water' } : { fill: 'water', cIn: 0, bath: 'sucrose', cOut: -d }); if (f === 'salt' && d < 0) continue; out.push([d, massPct(bagRun(q, 30))]); } return out; }; S._diff = { suc: mk('sucrose'), salt: mk('salt') }; S._diffKey = key; }
      const dC = (p.fill === 'water' ? 0 : p.cIn) - (p.bath === 'sucrose' ? p.cOut : 0);
      const P = g.Plot({ xmin: -1, xmax: 1, ymin: -22, ymax: 22, pad: { t: Kk.t }, xlabel: 'inside − outside, M', ylabel: 'mass change in 30 min, %', yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.hline(0, 'rgba(201,212,234,.35)'); P.vline(0, 'rgba(201,212,234,.35)'); P.line(S._diff.suc, '#FFD66B', 2.2); P.line(S._diff.salt, '#8FB4FF', 2.2); const h = S.hist.find(q => q[0] >= 30); P.dot(dC, h ? h[1] : massPct(S.bag), 5, '#FF8A80', '#0B0F18'); });
      Kk.draw(P); return;
    }
    if (p.setup === 'wall') {
      const on = p.cells !== 'blood', bl = p.cells !== 'onion', items = [on && { c: '#E08ABE', label: 'onion cell in its wall' }, on && { c: '#9FE0B8', label: 'onion cell, no wall', dash: [5, 3] }, bl && { c: '#FFB0A0', label: 'red cell' }].filter(Boolean);
      const Kk = K.plotKey(g, items), xs = []; for (let i = 1; i <= 120; i++) xs.push(i / 40);
      const P = g.Plot({ xmin: 0, xmax: 3, ymin: 0, ymax: 2.2, pad: { t: Kk.t }, xlabel: 'salt, %', ylabel: 'size, 1 = normal', xticks: [0, 0.5, 0.9, 1.5, 2, 3], xfmt: v => String(v), yfmt: v => v.toFixed(1) }).frame();
      P.clip(() => {
        P.hline(1, 'rgba(201,212,234,.35)');
        if (on) P.line(xs.map(x => [x, walled(ONION.pi, piOut(x)).v]), '#E08ABE', 2.4);
        const pb = xs.filter(x => freeProto(ONION.pi, piOut(x)) < ONION.burst); if (on) P.line(pb.map(x => [x, freeProto(ONION.pi, piOut(x))]), '#9FE0B8', 2, [5, 3]); if (on && pb.length) { const x0 = pb[0]; P.tag(x0, ONION.burst, '✕ bursts', '#9FE0B8', 'left', -8); }
        const rb = xs.filter(x => rbcV(x) < RBC.crit); if (bl) P.line(rb.map(x => [x, rbcV(x) / RBC.V0]), '#FFB0A0', 2.2); if (bl && rb.length) P.tag(rb[0], RBC.crit / RBC.V0, '✕ bursts', '#FFB0A0', 'left', -8);
        P.vline(p.salt, 'rgba(255,214,107,.8)', [3, 3]);
        if (on) P.tag(0.05, walled(ONION.pi, 0.001).v, 'the wall stops it', '#E08ABE', 'left', -10);
      });
      Kk.draw(P); return;
    }
    if (p.setup === 'nucleus') {
      const caps = []; S.pieces.forEach(pc => pc.caps.forEach((c, j) => caps.push({ pc, j, f: c.f, day: c.day })));
      caps.sort((a, b) => a.day - b.day);
      const items = [{ c: '#E8B458', box: true, label: 'smooth (mediterranea)' }, { c: '#7FC8F0', box: true, label: 'crenulate (crenulata)' }];
      const Kk = K.plotKey(g, items), n = Math.max(4, caps.length);
      const P = g.Plot({ xmin: 0.3, xmax: n + 0.7, ymin: 0, ymax: 100, pad: { t: Kk.t }, xticks: caps.map((c, i) => i + 1), xfmt: v => { const c = caps[Math.round(v) - 1]; return c ? 'day ' + c.day.toFixed(0) : ''; }, ylabel: 'crenulata, %', yticks: [0, 50, 100], yfmt: v => v.toFixed(0) }).frame();
      caps.forEach((c, i) => { P.bar(i + 1, 100, 0.3, 0, '#E8B458'); P.bar(i + 1, c.f * 100, 0.3, 0, '#7FC8F0'); P.tag(i + 1, c.f * 100, Math.round(c.f * 100) + '%', '#EAF1FF', 'center', -9); });
      if (!caps.length) P.tag(0.5 + n / 2, 50, 'no cap yet — run the days on', '#8FA3C0', 'center', 0);
      Kk.draw(P); return;
    }
    if (p.setup === 'mito') {
      const items = [{ c: '#FFD66B', label: RESP.org[p.org].name + ', mL a gram an hour' }, { c: '#FF8A80', dot: true, label: 'now' }];
      const Kk = K.plotKey(g, items), xs = []; for (let T = 0; T <= 50; T += 0.5) xs.push(T);
      const top = Math.max(0.06, ...xs.map(T => respRate(p.org === 'boiled' ? 'peas' : p.org, T))) * 1.15;
      const P = g.Plot({ xmin: 0, xmax: 50, ymin: 0, ymax: top, pad: { t: Kk.t }, xfmt: v => v.toFixed(0), xlabel: 'bath temperature, °C', ylabel: 'oxygen, mL/g/h', yfmt: v => v.toFixed(v < 0.1 ? 3 : 2) }).frame();
      P.clip(() => { if (p.org === 'boiled') P.line(xs.map(T => [T, respRate('peas', T)]), 'rgba(201,212,234,.4)', 1.4, [4, 3]); P.line(xs.map(T => [T, respRate(p.org, T)]), '#FFD66B', 2.4); P.dot(p.bathT, respRate(p.org, p.bathT), 5.5, '#FF8A80', '#0B0F18'); P.tag(2, top * 0.86, '×2.1 for every 10 °C warmer (Q10)', '#AFC0D8', 'left', 0); P.tag(41, top * 0.62, 'enzymes fail', '#FF8A80', 'left', 0); });
      Kk.draw(P); return;
    }
    if (p.setup === 'chloro') {
      if (p.cexp === 'bubbles') {
        const T = waterAt(p, S.ts), items = [{ c: '#9FE0B8', label: 'oxygen made' }, { c: '#FF8A80', label: 'used by the plant', dash: [4, 3] }, { c: '#FFD66B', dot: true, label: 'this lamp' }];
        const Kk = K.plotKey(g, items), xs = []; for (let I = 0; I <= 700; I += 5) xs.push(I);
        const P = g.Plot({ xmin: 0, xmax: 700, ymin: 0, ymax: EL.PMAX * 1.25, pad: { t: Kk.t }, xlabel: 'light on the weed (600 with the lamp at 10 cm)', ylabel: 'oxygen, mL a minute', yfmt: v => (v * 0.0241).toFixed(3) }).frame();
        P.clip(() => { P.line(xs.map(I => [I, gross(I, p.bicarb, T, p.colour)]), '#9FE0B8', 2.4); P.hline(respE(T), 'rgba(255,138,128,.8)', [4, 3]); const I = Iat(p.dist); P.dot(Math.min(700, I), gross(I, p.bicarb, T, p.colour), 5.5, '#FFD66B', '#0B0F18'); P.tag(560, gross(560, p.bicarb, T, p.colour), 'more light no longer helps: CO₂ is short', '#AFC0D8', 'right', -12); });
        Kk.draw(P); return;
      }
      if (p.cexp === 'engelmann') {
        const items = [{ c: '#9FE0B8', label: 'light absorbed' }, { c: '#FFD66B', label: 'oxygen made', dash: [5, 3] }];
        const Kk = K.plotKey(g, items), xs = []; for (let nm = 400; nm <= 720; nm += 2) xs.push(nm);
        const P = g.Plot({ xmin: 400, xmax: 720, ymin: 0, ymax: 1.05, pad: { t: Kk.t }, xlabel: 'wavelength, nm', ylabel: 'of the most, %', yfmt: v => (v * 100).toFixed(0) }).frame();
        P.clip(() => { xs.forEach(nm => P.bar(nm, 0.04, 1.2, 0, specCol(nm))); P.line(xs.map(nm => [nm, absorb(nm)]), '#9FE0B8', 2.4); P.line(xs.map(nm => [nm, action(nm)]), '#FFD66B', 2, [5, 3]); P.tag(440, 0.97, 'blue', '#AFC4FF', 'center', -6); P.tag(675, 0.94, 'red', '#FF8A80', 'center', -6); P.tag(550, 0.3, 'green: passed through', '#9FE0B8', 'center', -10); });
        Kk.draw(P); return;
      }
      const B = leafBlue(p), items = [{ c: '#AFC4FF', box: true, label: 'starch at the start' }, { c: '#FFD66B', box: true, label: 'after the light' }];
      const Kk = K.plotKey(g, items), parts = [['green, lit', true, true], ['green, foil', true, false], ['white', false, true]];
      const P = g.Plot({ xmin: 0.4, xmax: 3.6, ymin: 0, ymax: 2.6, pad: { t: Kk.t }, xticks: [1, 2, 3], xfmt: v => (parts[Math.round(v) - 1] || [''])[0], ylabel: 'starch, relative', yfmt: v => v.toFixed(1) }).frame();
      parts.forEach(([n, green, lit], i) => { const s0 = leafStarch({ green, lit, hours: 0, destarch: p.destarch }), s1 = leafStarch({ green, lit: lit && (!p.foil || i !== 1) ? lit : false, hours: p.hours, destarch: p.destarch }); P.bar(i + 1 - 0.17, s0, 0.15, 0, '#AFC4FF'); P.bar(i + 1 + 0.17, s1, 0.15, 0, '#FFD66B'); });
      Kk.draw(P); void B; return;
    }
    const c = cellOf(p), items = [{ c: '#FFD66B', label: 'oxygen in this cell' }, { c: 'rgba(255,138,128,.8)', label: 'none left', dash: [3, 3] }];
    const Kk = K.plotKey(g, items), xs = []; for (let i = 0; i <= 100; i++) xs.push(i / 100);
    const P = g.Plot({ xmin: 0, xmax: c.sh.a, ymin: 0, ymax: 1.08, pad: { t: Kk.t }, xfmt: v => v >= 10 ? v.toFixed(0) : v.toFixed(1), xlabel: 'µm in from the surface to the middle', ylabel: 'oxygen ÷ outside', yfmt: v => (v * 100).toFixed(0) + '%' }).frame();
    P.clip(() => { P.area(xs.map(u => [u * c.sh.a, o2At(p.shape, c.sh.a, c.D.q, u)]), 0, 'rgba(255,214,107,.18)'); P.line(xs.map(u => [u * c.sh.a, o2At(p.shape, c.sh.a, c.D.q, u)]), '#FFD66B', 2.4); P.hline(0.01, 'rgba(255,138,128,.7)', [3, 3]); if (c.core > 0) { P.vline(c.sh.a - c.core, 'rgba(255,138,128,.7)', [3, 3]); P.tag(c.sh.a - c.core, 0.5, 'starving from here', '#FF8A80', 'left', 0); } });
    Kk.draw(P);
  }

  /* ============================================================
     READOUTS, THE EQUATION
     ============================================================ */
  function readouts(S) {
    const p = S.p, A = Q(S), k = !A || S._done || S._free, h = v => k ? v : '?', time = { label: 'Time passed', value: fmtT(S.ts), hint: p.lapse > 1 ? p.lapse + ' times faster than life' : 'real time' };
    if (p.setup === 'living') {
      const f = lifeNow(S), o = p.out !== 'none', run = o && said(S) >= 0, pc = v => o && !k && !run ? '?' : String(Math.round(v * 100)), row = (label, v, hint, low) => ({ label, value: pc(v), unit: pc(v) === '?' ? '' : '%', flag: v < 0.5 && run ? 'crit' : 'accent', hint: pc(v) === '?' ? 'predict first' : v < 0.5 && run ? low : hint });
      return [{ label: 'Time since', value: run ? clockOf(hoursOf(S)) : '—', hint: o ? PART[p.out] + (run ? ' taken out' : ' to come out') : 'nothing is missing' }, row('Sugar in store', f.sugar, 'food, ready to use', 'the store is running out'), row('Energy', f.energy, 'keeps everything moving', 'too little to move'), row('Parts in good repair', (1 - f.broken) / 0.96, 'worn ones are replaced', 'worn ones stay worn'), row('Insides kept in', f.inside, 'nothing leaks', 'they are drifting away'), { label: 'Parts you have been inside', value: String(seenN(S)), unit: 'of 5', hint: 'tap a gold ring on the cell' }];
    }
    if (p.setup === 'membrane') {
      const B = S.bag, out = [time, { label: 'Mass of the bag', value: bagMass(B).toFixed(2), unit: 'g', flag: 'accent', hint: (massPct(B) >= 0 ? '+' : '') + massPct(B).toFixed(1) + ' % since the start' }, { label: 'Water moving', value: Math.abs(B.Jv).toFixed(2), unit: 'mL an hour', hint: S.ts < 1 ? 'not yet' : B.Jv >= 0 ? 'into the bag' : 'out of the bag' }];
      if (p.fill === 'starch') out.push({ label: 'Sugar in the beaker', value: glucosePct(cOut(B, 'glucose')).toFixed(2), unit: '%', flag: 'accent', hint: 'the test shows ' + benedict(glucosePct(cOut(B, 'glucose')))[1] }, { label: 'Iodine in the bag', value: Math.round(cIn(B, 'iodine') * 1e5), unit: '% as strong as outside', hint: boundOf(B) > 0.3 ? 'it has met the starch: blue-black' : 'hardly any yet' }, { label: 'Starch outside', value: h('0'), hint: k ? 'every pore is too small for it' : 'predict first' });
      if (p.fill === 'salt') out.push({ label: 'Salt left inside', value: (cIn(B, 'salt') / Math.max(1e-9, p.cIn) * 100).toFixed(0), unit: '%', flag: 'accent', hint: k ? 'it leaks out through the pores' : 'of what went in' });
      if (p.fill === 'sucrose') out.push({ label: 'Sucrose left inside', value: (cIn(B, 'sucrose') / Math.max(1e-9, B.c0.in.sucrose) * 100).toFixed(0), unit: '% as strong', hint: k ? 'thinned by the water, and a little leaked' : 'compared with the start' });
      return out.concat({ label: 'Bag volume', value: B.V.toFixed(1), unit: 'mL', flag: B.P > 1000 ? 'warn' : '', hint: B.P > 1000 ? 'full and tight' : 'full at ' + B.Vmax.toFixed(1) + ' mL' });
    }
    if (p.setup === 'wall') {
      const W = wallStats(S), no = p.treat === 'noWall';
      return [time, { label: 'Salt outside', value: p.salt.toFixed(2), unit: '%', hint: p.salt < 0.8 ? 'weaker than the cells' : p.salt > 1.0 ? 'stronger than the cells' : 'as in blood' }, { label: no ? 'Onion cells burst' : 'Onion cells shrunk', value: (no ? W.burstPct : W.plasPct).toFixed(0), unit: '%', flag: 'accent', hint: (no ? W.burst : W.plas) + ' of ' + W.n + (no ? '' : ' have left their walls') }, { label: 'Onion cell size', value: (W.onionV * 100).toFixed(0), unit: '%', hint: no ? 'of its size inside the wall' : 'of the space in its wall' }, { label: 'Its wall', value: no ? 'gone' : p.treat === 'boiled' ? 'there' : W.turg > 0.005 ? 'pushing back' : W.onionV > 0.985 ? 'just touching' : 'slack', hint: no ? 'digested away' : p.treat === 'boiled' ? k ? 'but the membrane is dead' : 'boiling does not melt it' : W.turg > 0.005 ? 'with ' + (W.turg * 10).toFixed(1) + ' times air pressure' : W.onionV > 0.985 ? 'no push yet' : 'the cell has shrunk off it' }, { label: 'Red cells burst', value: W.lysPct.toFixed(0), unit: '%', flag: W.lysPct > 50 ? 'crit' : 'accent', hint: fmtN(W.lys) + ' of ' + fmtN(S.rbc.length) }, { label: 'Red cell size', value: W.lysPct > 50 ? 'burst' : (W.rbcV / 0.9).toFixed(0), unit: W.lysPct > 50 ? '' : '%', hint: 'it bursts at about 164 %' }, { label: 'Magnification', value: p.obj * 10 + '×', hint: 'onion view, ' + fmtUm(scope(p.obj).field) + ' wide' }].filter(q => p.cells === 'both' || !(p.cells === 'onion' ? /^Red cell/ : /^Onion|^Its wall|^Magnif/).test(q.label));
    }
    if (p.setup === 'nucleus') {
      const pcs = S.pieces, stem = pcs.find(q => q.kind !== 'cap' && q.nuclei.length) || pcs.find(q => q.kind !== 'cap'), all = pcs.flatMap(q => q.caps).sort((a, b) => b.day - a.day), live = pcs.filter(q => q.alive && q.kind !== 'cap').length, ah = aheadOf(S).reduce((u, q) => u + q.caps.length, 0);
      return [{ label: 'Day', value: S.day.toFixed(0), hint: p.pace + ' day' + (p.pace > 1 ? 's' : '') + ' a second' }, { label: 'Caps grown', value: String(all.length), hint: live + ' piece' + (live === 1 ? '' : 's') + ' alive; ' + (p.recut ? 'each new cap is cut off' : 'caps are left on') }, { label: 'Newest cap', value: all[0] ? Math.round(all[0].f * 100) + ' %' : '—', flag: 'accent', hint: all[0] ? 'notched, on day ' + all[0].day.toFixed(0) : 'none yet' }, { label: 'Smooth-cap instructions', value: stem ? stem.S.med.toFixed(1) : '0', hint: 'orange dots; a cap uses 10' }, { label: 'Notched-cap instructions', value: stem ? stem.S.cren.toFixed(1) : '0', hint: 'blue dots; half fade in 15 days' }, { label: 'Caps by day 100', value: h(String(ah)), hint: k ? 'if left as it is set' : 'predict first' }];
    }
    if (p.setup === 'mito') {
      const R = respNow(S), T = TISSUE[p.tissue], perG = respRate(p.org, p.bathT);
      return [time, { label: 'The drop moved', value: (R.v1 - R.d).toFixed(3), unit: 'mL', flag: 'accent', hint: 'the beads’ ' + R.d.toFixed(3) + ' taken off' }, { label: 'Oxygen used', value: R.o2.toFixed(3), unit: 'mL', hint: 'by ' + p.mass + ' g of ' + RESP.org[p.org].name }, { label: 'Each gram uses', value: h(perG.toFixed(3)), unit: k ? 'mL an hour' : '', hint: 'at ' + p.bathT + ' °C' }, { label: 'Dry peas', value: (R.v2 - R.d).toFixed(3), unit: 'mL', hint: k ? 'alive but asleep' : 'the same mass, not soaked' }, { label: 'KOH', value: p.koh ? 'in' : 'none', flag: p.koh ? '' : 'warn', hint: p.koh ? 'a chemical that soaks up CO₂' : k ? 'CO₂ given out hides the oxygen taken in' : 'nothing soaks up the CO₂' }, { label: 'Mitochondria', value: Math.round(T.mito * 100), unit: '% of the cell', hint: T.name }, { label: 'That tissue uses', value: h(String(T.o2)), unit: k ? 'mL a gram an hour' : '', hint: !k ? 'the tissue in the round window' : T.plant ? 'at 22 °C: plants breathe too' : T.state || 'no mitochondria' }];
    }
    if (p.setup === 'chloro' && p.cexp === 'bubbles') {
      const T = waterAt(p, S.ts), I = Iat(p.dist), c = compensation(p.bicarb, T, p.colour);
      return [time, { label: 'Lamp', value: String(p.dist), unit: 'cm', hint: k ? 'light 600 at 10 cm, ' + I.toFixed(0) + ' here' : 'from the weed' }, { label: 'Bubbles', value: bubbles(p.dist, p.bicarb, T, p.colour).toFixed(1), unit: 'a minute', flag: 'accent', hint: Math.floor(S.count) + ' counted so far' }, { label: 'Oxygen made', value: (gross(I, p.bicarb, T, p.colour) * 0.0241).toFixed(4), unit: 'mL a minute', hint: 'the plant itself uses ' + (respE(T) * 0.0241).toFixed(4) }, { label: 'Water', value: T.toFixed(1), unit: '°C', flag: T > 30 ? 'warn' : '', hint: p.shield ? 'the tank stops the lamp’s heat' : 'the lamp is warming it' }, { label: 'No bubbles past', value: h(isFinite(c) ? c.toFixed(0) : '—'), unit: k && isFinite(c) ? 'cm' : '', hint: k ? 'there it uses all it makes' : 'predict first' }];
    }
    if (p.setup === 'chloro' && p.cexp === 'engelmann') {
      const E = engCounts(S); if (p.light === 'spot') return [{ label: 'Green in the spot', value: Math.round(spotShare(p) * 100), unit: '%', flag: 'accent', hint: 'of the most it can light' }, { label: 'Bacteria near it', value: String((S.bact || []).filter(b => Math.hypot(b.x - p.spot, b.y - p.spotY) < 45).length), hint: 'within 45 µm' }, { label: 'Spot at', value: String(p.spot), unit: 'µm', hint: 'along the cell' }];
      return E.bands.map(b => ({ label: 'In the ' + b.name, value: String(b.n), flag: b.n > 12 ? 'accent' : '', hint: k ? Math.round(absorb((b.lo + b.hi) / 2) * 100) + ' % of this light is absorbed' : 'bacteria' })).concat([{ label: 'At the thread', value: String(E.near), hint: 'of ' + (S.bact || []).length + ', touching it or nearly' }]);
    }
    if (p.setup === 'chloro') { const B = leafBlue(p); return [{ label: 'Green and lit', value: h(Math.round(B.lit * 100)), unit: k ? '% dark' : '', flag: 'accent', hint: 'chloroplasts and light' }, { label: 'Green, under foil', value: h(p.foil ? Math.round(B.foil * 100) : '—'), unit: k && p.foil ? '% dark' : '', hint: p.foil ? 'chloroplasts, no light' : 'no foil used' }, { label: 'White edge', value: h('0'), unit: k ? '% dark' : '', hint: 'light, no chloroplasts' }, { label: 'In the dark first', value: p.destarch ? 'yes' : 'no', flag: p.destarch ? '' : 'warn', hint: p.destarch ? 'two days, to use up old starch' : k ? 'old starch spoils the test' : 'straight from the garden' }, { label: 'Light', value: String(p.hours), unit: 'h' }]; }
    const c = cellOf(p), x = front(S.ts, 20);
    if (p.sz === 'cubes') return [{ label: 'Soaked for', value: fmtT(S.ts), hint: 'of 20 minutes, ' + p.lapse + ' times faster than life' }, { label: 'Dye is in', value: k ? x.toFixed(1) : '?', unit: k ? 'mm' : '', flag: 'accent', hint: 'from every side' }].concat(CUBES.map(mm => ({ label: mm + ' mm cube', value: p.cut ? String(Math.round(pinkFrac(mm, x) * 100)) : '?', unit: p.cut ? '% pink' : '', hint: 60 / mm + ' mm² of surface for each 10 mm³' })));
    return [{ label: p.shape === 'sphere' ? 'The cell is' : 'Holds as much as', value: fmtUm(2 * c.R), unit: p.shape === 'sphere' ? 'wide' : 'ball', hint: p.shape === 'sphere' ? 'from side to side' : 'a ball this wide, pressed ' + (p.shape === 'flat' ? 'flat' : 'long and thin') }, { label: 'Surface for its volume', value: c.sav.toFixed(c.sav < 0.1 ? 3 : 2), hint: 'square µm of skin for each cubic µm inside' }, { label: p.shape === 'sphere' ? 'Biggest it can be' : 'Thickest it can be', value: h(fmtUm(2 * c.rmax)), flag: k ? c.core > 0 ? 'crit' : 'accent' : '', hint: k ? 'before the middle starves' : 'predict first' }, { label: 'Oxygen at the middle', value: h(Math.round(c.centre * 100)), unit: k ? '%' : '', flag: k && c.centre < 0.01 ? 'crit' : '', hint: 'of what the water holds' }, { label: 'Starving', value: h(Math.round(c.coreVol * 100)), unit: k ? '% of it' : '', flag: k && c.core > 0 ? 'crit' : '', hint: '' }];
  }

  function equation(S) {
    if (S.p.setup === 'living') return 'chloroplasts: light + water + carbon dioxide → sugar + oxygen   ·   mitochondria: sugar + oxygen → carbon dioxide + water + <b>energy</b>';
    const p = S.p, E = early(S) ? a3().quiz.blank(L.E) : L.E;
    if (p.setup === 'membrane') { const B = S.bag; return E.v('J') + E.sub('water') + ' ' + E.op('=') + ' ' + E.v('L') + E.sub('p') + E.v('A') + ' (Σ' + E.v('σ') + E.v('i') + E.v('RT') + 'Δ' + E.v('c') + ' − ' + E.v('P') + ') ' + E.op('=') + ' 3.5×10⁻¹³ × ' + E.n((B.A).toFixed(0), 'cm²') + ' × (' + E.n((B.dPi / 1000).toFixed(0), 'kPa') + ' − ' + E.n((B.P / 1000).toFixed(0), 'kPa') + ') ' + E.op('=') + ' ' + E.n(B.Jv.toFixed(2), 'mL/h'); }
    if (p.setup === 'wall') { const b = p.cells === 'blood', own = b ? 0.9 : p.treat === 'boiled' ? null : PCT_PLAS50, sg = own == null ? '' : p.salt > own * 1.03 ? '>' : p.salt < own * 0.97 ? '<' : '≈'; return 'salt outside ' + L.E.n(p.salt.toFixed(2), '%') + ' ' + (own == null ? ' · the skins are dead: nothing is held' : E.op(sg) + ' the ' + (b ? 'red cells’' : 'onion cells’') + ' own strength, like ' + E.n(own.toFixed(2), '% salt') + (early(S) ? '' : ' → ' + (sg === '>' ? 'water moves out' : sg === '<' ? 'water moves in' : 'as much goes in as out'))); }
    if (p.setup === 'nucleus') { const st = S.pieces.find(pc => pc.kind !== 'cap' && pc.nuclei.length) || S.pieces.find(pc => pc.kind !== 'cap'), tot = st ? st.S.med + st.S.cren : 0; return E.v('f') + E.sub('crenulata') + ' ' + E.op('=') + ' ' + E.frac(E.v('S') + E.sub('cren'), E.v('S') + E.sub('med') + ' + ' + E.v('S') + E.sub('cren')) + ' ' + E.op('=') + ' ' + E.frac(E.n(st ? st.S.cren.toFixed(1) : '0', ''), E.n(tot.toFixed(1), '')) + ' ' + E.op('=') + ' ' + E.n(tot > 0 ? Math.round(st.S.cren / tot * 100) : 0, '%') + '   ·   ' + E.v('dS') + '/' + E.v('dt') + ' ' + E.op('=') + ' 1 a day from each nucleus − ' + E.frac('ln 2', '15 days') + E.v('S') + ';  a cap when ' + E.v('S') + ' ' + E.op('≥') + ' 10'; }
    if (p.setup === 'mito') { const r = respRate(p.org, p.bathT); return E.v('rate') + ' ' + E.op('=') + ' ' + E.v('r') + E.sub('22') + ' × ' + E.v('Q') + E.sub('10') + '<sup>(' + E.v('T') + '−22)/10</sup> × ' + E.v('m') + ' ' + E.op('=') + ' ' + E.n(RESP.org[p.org].per.toFixed(3), 'mL/g/h') + ' × 2.1<sup>' + ((p.bathT - 22) / 10).toFixed(1) + '</sup> × ' + E.n(p.mass, 'g') + ' ' + E.op('=') + ' ' + E.n((r * p.mass).toFixed(3), 'mL/h') + '   ·   in ' + fmtT(S.ts) + ': ' + E.n(S.o2.toFixed(3), 'mL'); }
    if (p.setup === 'chloro') {
      if (p.cexp === 'bubbles') { const T = waterAt(p, S.ts), I = Iat(p.dist); return E.v('I') + ' ' + E.op('=') + ' ' + E.n(600, '') + ' × ' + E.frac('10²', E.n(p.dist, '') + '²') + ' ' + E.op('=') + ' ' + E.n(I.toFixed(0), 'units of light') + '   ·   bubbles ' + E.op('=') + ' ' + E.frac('oxygen made − oxygen used', 'oxygen in a bubble') + ' ' + E.op('=') + ' ' + E.frac(E.n(gross(I, p.bicarb, T, p.colour).toFixed(2), '') + ' − ' + E.n(respE(T).toFixed(2), ''), '0.041') + ' ' + E.op('=') + ' ' + E.n(bubbles(p.dist, p.bicarb, T, p.colour).toFixed(1), 'a minute'); }
      if (p.cexp === 'engelmann') return 'oxygen made ' + E.op('∝') + ' light absorbed: ' + E.v('A') + '(450 nm) ' + E.op('=') + ' ' + E.n(Math.round(absorb(450) * 100), '%') + ', ' + E.v('A') + '(550 nm) ' + E.op('=') + ' ' + E.n(Math.round(absorb(550) * 100), '%') + ', ' + E.v('A') + '(675 nm) ' + E.op('=') + ' ' + E.n(Math.round(absorb(675) * 100), '%') + '   ·   bacteria gather as ' + E.v('e') + '<sup>κ·O₂</sup>';
      return 'starch ' + E.op('=') + ' ' + (p.destarch ? '0' : 'what was there') + ' + 0.22 × ' + E.v('t') + E.sub('light') + ' (only where there are chloroplasts and light) ' + E.op('=') + ' ' + E.n(leafStarch({ green: true, lit: true, hours: p.hours, destarch: p.destarch }).toFixed(2), '') + ' in the lit green part';
    }
    const c = cellOf(p);
    return E.v('x') + ' ' + E.op('=') + ' ' + E.v('k') + '√' + E.v('t') + ' ' + E.op('=') + ' ' + E.n(front(S.ts, 20).toFixed(2), 'mm') + '   ·   ' + E.v('R') + E.sub('max') + ' ' + E.op('=') + ' √(' + E.frac(SHAPE_K[p.shape] + E.v('D') + E.v('C'), E.v('q')) + ') ' + E.op('=') + ' √(' + E.frac(SHAPE_K[p.shape] + ' × 2×10⁻⁹ × 0.28', E.n(c.D.q, 'mol/m³/s')) + ') ' + E.op('=') + ' ' + E.n(fmtUm(c.rmax), '');
  }
  const EQ_NOTE = S => {
    if (S.p.setup === 'living') return early(S) && S.p.out === 'none' ? 'What two of the parts do, in words. Fly into them and find out which is which.' : 'A cell is alive only while its parts work together. One makes the food, one gets the energy out of it, one holds the instructions for repairs, and two hold it all in.';
    if (early(S)) return a3().quiz.NOTE;
    const p = S.p;
    if (p.setup === 'membrane') return 'Water moves through the pores toward the side with more dissolved particles that cannot keep up with it — that is osmosis. Each dissolved substance moves too, down its own concentration difference, if it fits the pores: glucose and iodine do, starch never.';
    if (p.setup === 'wall') return 'Water crosses a membrane toward the stronger solution, wall or no wall. The wall does not keep water out: it keeps the cell from bursting, pushing back as the cell fills (turgor). A red cell has no wall; in water it swells until its membrane tears.';
    if (p.setup === 'nucleus') return 'The nucleus sends a long-lasting message into the cell telling it what shape of cap to build. A stalk keeps some of the message it was given; once that runs out, only the nucleus it now has can make more — so its caps turn into that nucleus’s kind.';
    if (p.setup === 'mito') return 'Mitochondria release the energy stored in food, using oxygen and giving out carbon dioxide. Every living cell with them does it — the pea’s as well as the maggot’s. Warmer, the enzymes run faster, until too hot they fall apart.';
    if (p.setup === 'chloro') return p.cexp === 'engelmann' ? 'A chloroplast makes oxygen only with light it absorbs. Chlorophyll absorbs blue and red strongly and passes most green on — which is why leaves look green, and why Engelmann’s bacteria crowd in the red and the blue.' : p.cexp === 'leaf' ? 'Starch is where the sugar a leaf makes is stored. It appears only where there are chloroplasts and light — and only if the old starch was used up first, in the dark.' : 'In a chloroplast, light splits water and gives off its oxygen. More light, more oxygen — until something else runs short: carbon dioxide, or the right temperature. In dim light the plant uses as much as it makes.';
    return 'A cell’s surface brings everything in; its whole volume uses it. Double the size and the surface grows 4 times but the volume 8: each part of it gets half as much. Past a limit the middle cannot be fed in time — so cells stay small, or grow flat or thin.';
  };

  /* ============================================================
     DRAGGING
     ============================================================ */

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const R_ = true;
  L.register({
    id: 'g6b-inside-cell',
    grade: 6, unit: '6B', topics: ['B2'],
    subject: 'biology',
    name: 'Inside the Cell — Membranes, Walls and Organelles',
    chapter: 'Cells, Bodies and Senses',
    exams: ['NGSS MS-LS1-2', 'NGSS Science and Engineering Practice 2: developing and using models', 'CAST'],
    weight: 'Cells',
    is3D: true,
    autoplay: true,
    bloom: false,
    stageHint: 'Drag or tap the gold rings',
    lede: 'Fly into the parts of one <b>living cell</b>, then take a part out and see what stops. Then do the six experiments that showed what each part does. Hang a bag of <b>Visking tubing</b> in a beaker and see what crosses its pores. Put red onion and red blood cells in the same salt: only one has a <b>wall</b>. ' +
      'Graft <b>Acetabularia</b> as Hämmerling did and see whose cap grows. Measure a pea’s <b>mitochondria</b> at work in a respirometer. Count <b>Elodea</b>’s bubbles, and watch Engelmann’s bacteria find where <b>chloroplasts</b> make oxygen. ' +
      'Then grow a cell until its middle starves — and see why cells are <b>small</b>.',

    params: DEALT,
    presets: [
      { name: 'One living cell: fly into its parts', params: preset({ setup: 'living' }) },
      { name: 'The cell without its mitochondria', params: preset({ setup: 'living', out: 'mito' }) },
      { name: 'The cell without its nucleus', params: preset({ setup: 'living', out: 'nuc' }) },
      { name: 'The cell without its wall', params: preset({ setup: 'living', out: 'wall' }) },
      { name: 'Starch and glucose in the bag, iodine outside', params: preset({ fill: 'starch', cIn: 0.55, bath: 'iodine' }) },
      { name: 'The same bag, at 40 °C', params: preset({ fill: 'starch', cIn: 0.55, bath: 'iodine', temp: 40 }) },
      { name: 'A bag of strong sucrose in water', params: preset({ fill: 'sucrose', cIn: 1, bath: 'water', lapse: 300 }) },
      { name: 'Water in the bag, sucrose outside', params: preset({ fill: 'water', bath: 'sucrose', cOut: 0.5 }) },
      { name: 'Salt in the bag', params: preset({ fill: 'salt', cIn: 0.5, bath: 'water' }) },
      { name: 'Sucrose both sides, equal', params: preset({ fill: 'sucrose', cIn: 0.5, bath: 'sucrose', cOut: 0.5 }) },
      { name: 'Onion and blood in 0.9 % salt', params: preset({ setup: 'wall', salt: 0.9 }) },
      { name: 'Onion and blood in pure water', params: preset({ setup: 'wall', salt: 0 }) },
      { name: 'Onion and blood in 3 % salt', params: preset({ setup: 'wall', salt: 3 }) },
      { name: 'When does the onion start to shrink?', params: preset({ setup: 'wall', cells: 'onion', salt: 0.6, obj: 10 }) },
      { name: 'Boiled onion in 3 % salt', params: preset({ setup: 'wall', cells: 'onion', treat: 'boiled', salt: 3 }) },
      { name: 'Walls digested away, in 0.65 % salt', params: preset({ setup: 'wall', treat: 'noWall', salt: 0.65 }) },
      { name: 'Cut off the cap', params: preset({ setup: 'nucleus', op: 'decap', nuc: 'med' }) },
      { name: 'Cut into three: cap, stalk, base', params: preset({ setup: 'nucleus', op: 'pieces', nuc: 'med' }) },
      { name: 'Cut a young one into three', params: preset({ setup: 'nucleus', op: 'pieces', nuc: 'med', age: 'young' }) },
      { name: 'Hämmerling’s graft: whose cap?', params: preset({ setup: 'nucleus', op: 'graft', nuc: 'cren', recut: true }) },
      { name: 'The graft left alone', params: preset({ setup: 'nucleus', op: 'graft', nuc: 'cren', recut: false }) },
      { name: 'Two nuclei, one of each', params: preset({ setup: 'nucleus', op: 'two', stalk: 'med', pace: 5 }) },
      { name: 'Germinating peas at 22 °C', params: preset({ setup: 'mito', org: 'peas', bathT: 22 }) },
      { name: 'The bath at 32 °C', params: preset({ setup: 'mito', org: 'peas', bathT: 32 }) },
      { name: 'Peas with no KOH', params: preset({ setup: 'mito', org: 'peas', koh: false }) },
      { name: 'Maggots: an animal', params: preset({ setup: 'mito', org: 'maggots', mass: 3, tissue: 'leg' }) },
      { name: 'Boiled peas', params: preset({ setup: 'mito', org: 'boiled' }) },
      { name: 'Heart muscle, by electron microscope', params: preset({ setup: 'mito', tissue: 'heart' }) },
      { name: 'A leaf cell: chloroplasts and mitochondria', params: preset({ setup: 'mito', tissue: 'leaf' }) },
      { name: 'Elodea, the lamp at 20 cm', params: preset({ setup: 'chloro', cexp: 'bubbles', dist: 20 }) },
      { name: 'The lamp at 60 cm', params: preset({ setup: 'chloro', cexp: 'bubbles', dist: 60 }) },
      { name: 'Green light', params: preset({ setup: 'chloro', cexp: 'bubbles', dist: 20, colour: 'green' }) },
      { name: 'No bicarbonate', params: preset({ setup: 'chloro', cexp: 'bubbles', dist: 15, bicarb: 0 }) },
      { name: 'No heat shield, lamp at 6 cm', params: preset({ setup: 'chloro', cexp: 'bubbles', dist: 6, shield: false, lapse: 60 }) },
      { name: 'Engelmann’s spectrum', params: preset({ setup: 'chloro', cexp: 'engelmann', light: 'spectrum' }) },
      { name: 'Engelmann’s spot of light', params: preset({ setup: 'chloro', cexp: 'engelmann', light: 'spot', spot: 55 }) },
      { name: 'Variegated leaf: where is the starch?', params: preset({ setup: 'chloro', cexp: 'leaf', destarch: true, foil: true, hours: 6 }) },
      { name: 'A leaf not kept in the dark first', params: preset({ setup: 'chloro', cexp: 'leaf', destarch: false, foil: true, hours: 6 }) },
      { name: 'Agar cubes in pink dye: which goes pink inside?', params: preset({ setup: 'size', cut: false, lapse: 120 }) },
      { name: 'A busy cell: how big can it grow?', params: preset({ setup: 'size', sz: 'cell', demand: 'busy', lr: 2.4 }) },
      { name: 'The same cell, flattened', params: preset({ setup: 'size', sz: 'cell', demand: 'busy', lr: 2.4, shape: 'flat' }) },
      { name: 'A frog’s egg', params: preset({ setup: 'size', sz: 'cell', demand: 'egg', lr: 2.85 }) }
    ],

    controls: [
      { group: 'Set-up', items: [
        { key: 'setup', type: 'select', label: 'Investigation', restructure: true, rebuild: true, options: SETUPS } ] },
      { group: 'The living cell', when: is('living'), items: [
        { key: 'fly', type: 'select', label: 'Fly into', display: true, options: Object.keys(PART).map(k => ({ value: k, label: k === 'none' ? 'nothing: see the whole cell' : PART[k] })) },
        { key: 'out', type: 'select', label: 'Take out', restructure: R_, options: Object.keys(PART).map(k => ({ value: k, label: PART[k] })) } ] },
      { group: 'The bag and the beaker', when: is('membrane'), items: [
        { key: 'fill', type: 'select', label: 'In the bag', restructure: R_, options: [{ value: 'starch', label: 'Starch and glucose' }, { value: 'sucrose', label: 'Sucrose' }, { value: 'salt', label: 'Salt' }, { value: 'water', label: 'Just water' }] },
        { key: 'cIn', label: 'Strength in the bag', min: 0, max: 1, step: 0.05, unit: 'M', restructure: R_, when: S => S.p.fill !== 'water', fmt: v => v.toFixed(2) },
        { key: 'bath', type: 'select', label: 'In the beaker', restructure: R_, options: [{ value: 'iodine', label: 'Water with iodine' }, { value: 'water', label: 'Water' }, { value: 'sucrose', label: 'Sucrose' }] },
        { key: 'cOut', label: 'Sucrose in the beaker', min: 0, max: 1, step: 0.05, unit: 'M', restructure: R_, when: S => S.p.bath === 'sucrose', fmt: v => v.toFixed(2) },
        { key: 'win', type: 'select', label: 'Look closely at', display: true, options: [{ value: 'bag', label: 'the bag’s wall' }, { value: 'cell', label: 'a real cell’s membrane' }] },
        { key: 'temp', label: 'Temperature', min: 10, max: 40, step: 1, unit: '°C' } ] },
      { group: 'The cells and the salt', when: is('wall'), items: [
        { key: 'salt', label: 'Salt around them', min: 0, max: 5, step: 0.05, unit: '%', fmt: v => v.toFixed(2) },
        { key: 'cells', type: 'select', label: 'Look at', display: true, rebuild: true, options: [{ value: 'both', label: 'Both, side by side' }, { value: 'onion', label: 'Red onion skin' }, { value: 'blood', label: 'Red blood cells' }] },
        { key: 'treat', type: 'select', label: 'The onion', restructure: R_, options: [{ value: 'fresh', label: 'Fresh, alive' }, { value: 'boiled', label: 'Boiled first' }, { value: 'noWall', label: 'Walls digested away' }] },
        { key: 'obj', type: 'select', label: 'Objective for the onion', restructure: false, options: [{ value: 10, label: '10×' }, { value: 40, label: '40×' }] } ] },
      { group: 'The operation', when: is('nucleus'), items: [
        { key: 'op', type: 'select', label: 'Do this', restructure: R_, options: [{ value: 'decap', label: 'Cut off the cap' }, { value: 'pieces', label: 'Cut into three pieces' }, { value: 'graft', label: 'Graft a stalk on the other kind' }, { value: 'two', label: 'One stalk, two nuclei' }] },
        { key: 'nuc', type: 'select', label: 'The base, with the nucleus', restructure: R_, when: S => S.p.op !== 'two', options: [{ value: 'med', label: 'A. mediterranea (smooth cap)' }, { value: 'cren', label: 'A. crenulata (notched cap)' }] },
        { key: 'stalk', type: 'select', label: 'The stalk', restructure: R_, when: S => S.p.op === 'two', options: [{ value: 'med', label: 'A. mediterranea' }, { value: 'cren', label: 'A. crenulata' }] },
        { key: 'age', type: 'select', label: 'Cut from a cell that was', restructure: R_, options: [{ value: 'mature', label: 'full grown' }, { value: 'young', label: 'young' }] },
        { key: 'recut', type: 'toggle', label: 'Cut off each new cap' },
        { key: 'pace', type: 'select', label: 'Time-lapse', restructure: false, options: [{ value: 1, label: 'a day a second' }, { value: 2, label: '2 days a second' }, { value: 5, label: '5 days a second' }] } ] },
      { group: 'The respirometer', when: is('mito'), items: [
        { key: 'org', type: 'select', label: 'In the first vial', options: [{ value: 'peas', label: 'Germinating peas' }, { value: 'maggots', label: 'Blowfly maggots' }, { value: 'boiled', label: 'Boiled peas' }] },
        { key: 'mass', label: 'Mass', min: 2, max: 20, step: 1, unit: 'g' },
        { key: 'bathT', label: 'Water bath', min: 5, max: 45, step: 1, unit: '°C' },
        { key: 'koh', type: 'toggle', label: 'KOH to take up CO₂', restructure: R_ },
        { key: 'tissue', type: 'select', label: 'Electron microscope', restructure: false, options: [{ value: 'pea', label: 'a pea’s seed leaf' }, { value: 'root', label: 'a root-tip cell' }, { value: 'leaf', label: 'a leaf cell' }, { value: 'heart', label: 'heart muscle' }, { value: 'flight', label: 'a hummingbird’s flight muscle' }, { value: 'leg', label: 'leg muscle' }, { value: 'liver', label: 'a liver cell' }, { value: 'fat', label: 'a fat cell' }, { value: 'rbc', label: 'a red blood cell' }] } ] },
      { group: 'The experiment', when: is('chloro'), items: [
        { key: 'cexp', type: 'select', label: 'Try', restructure: R_, rebuild: true, options: [{ value: 'bubbles', label: 'Elodea: count the bubbles' }, { value: 'engelmann', label: 'Engelmann’s bacteria, 1882' }, { value: 'leaf', label: 'A leaf tested for starch' }] },
        { key: 'dist', label: 'Lamp distance', min: 5, max: 80, step: 1, unit: 'cm', when: S => S.p.cexp === 'bubbles' },
        { key: 'colour', type: 'select', label: 'Light', when: S => S.p.cexp === 'bubbles', options: [{ value: 'white', label: 'white' }, { value: 'red', label: 'red LED' }, { value: 'blue', label: 'blue LED' }, { value: 'green', label: 'green LED' }] },
        { key: 'bicarb', label: 'Sodium bicarbonate', min: 0, max: 1, step: 0.05, unit: '%', when: S => S.p.cexp === 'bubbles', fmt: v => v.toFixed(2) },
        { key: 'waterT', label: 'Water', min: 5, max: 40, step: 1, unit: '°C', when: S => S.p.cexp === 'bubbles' },
        { key: 'shield', type: 'toggle', label: 'Heat shield (a beaker of water)', when: S => S.p.cexp === 'bubbles' },
        { key: 'light', type: 'select', label: 'Light on the filament', restructure: R_, rebuild: true, when: S => S.p.cexp === 'engelmann', options: [{ value: 'spectrum', label: 'a spectrum, through a prism' }, { value: 'white', label: 'white' }, { value: 'green', label: 'green only' }, { value: 'spot', label: 'a tiny spot (Spirogyra)' }] },
        { key: 'spot', label: 'Move the spot along', min: -150, max: 150, step: 1, unit: 'µm', when: S => S.p.cexp === 'engelmann' && S.p.light === 'spot' },
        { key: 'spotY', label: 'Move the spot across', min: -18, max: 18, step: 1, unit: 'µm', when: S => S.p.cexp === 'engelmann' && S.p.light === 'spot' },
        { key: 'destarch', type: 'toggle', label: 'Two days in the dark first', when: S => S.p.cexp === 'leaf' },
        { key: 'foil', type: 'toggle', label: 'A strip of foil across a leaf', when: S => S.p.cexp === 'leaf' },
        { key: 'hours', label: 'Hours in the light', min: 0, max: 8, step: 0.5, unit: 'h', when: S => S.p.cexp === 'leaf' },
        { key: 'stage', type: 'select', label: 'Show the leaf', display: true, when: S => S.p.cexp === 'leaf', options: [{ value: 'fresh', label: 'after the light' }, { value: 'boiled', label: 'boiled' }, { value: 'ethanol', label: 'in hot ethanol' }, { value: 'iodine', label: 'with iodine' }] } ] },
      { group: 'Cubes and cells', when: is('size'), items: [
        { key: 'sz', type: 'select', label: 'Try', restructure: R_, rebuild: true, options: [{ value: 'cubes', label: 'Agar cubes in dye' }, { value: 'cell', label: 'Grow one cell' }] },
        { key: 'cut', type: 'toggle', label: 'Cut the cubes open', display: true, when: S => S.p.sz === 'cubes' },
        { key: 'lr', label: 'Grow the cell: its width', min: 0, max: 3.3, step: 0.05, when: S => S.p.sz === 'cell', fmt: v => fmtUm(2 * Math.pow(10, v)) },
        { key: 'demand', type: 'select', label: 'A cell that works like', restructure: false, when: S => S.p.sz === 'cell', options: Object.keys(DEMAND).map(k => ({ value: k, label: DEMAND[k].name })) },
        { key: 'shape', type: 'select', label: 'Shape', restructure: false, when: S => S.p.sz === 'cell', options: [{ value: 'sphere', label: 'round' }, { value: 'flat', label: 'flat, like a pancake' }, { value: 'thread', label: 'long and thin' }] } ] },
      { group: 'Time', when: S => S.p.setup !== 'nucleus' && S.p.setup !== 'living' && !(S.p.setup === 'size' && S.p.sz !== 'cubes') && !(S.p.setup === 'chloro' && S.p.cexp !== 'bubbles'), items: [
        { key: 'lapse', type: 'select', label: 'Time-lapse', restructure: false, options: [{ value: 1, label: 'real time' }, { value: 10, label: '×10' }, { value: 60, label: '×60 (a minute a second)' }, { value: 300, label: '×300 (5 minutes a second)' }] },
        { key: 'seed', label: 'Another sample', min: 1, max: 9, step: 1, restructure: R_, display: true, when: S => S.p.setup === 'wall' || S.p.setup === 'mito' } ] }
    ],

    setup, step, drawStage, onDrag,
    plots: [
      { title: S => ({ membrane: 'The bag’s mass as it goes', wall: 'Which cells change, against salt', nucleus: 'Cap-building substance in the cell', mito: 'The respirometer, read every minute', chloro: S.p.cexp === 'bubbles' ? 'Bubbles against the lamp’s distance' : S.p.cexp === 'engelmann' ? (S.p.light === 'spot' ? 'How much of the spot lights a chloroplast' : 'Where the bacteria gather') : 'Starch against hours of light', size: S.p.sz === 'cell' ? 'How much of the cell starves, against its size' : 'How much of each cube is pink', living: 'What the cell still has, as time goes' })[S.p.setup], draw: plot1 },
      { title: S => ({ membrane: S.p.fill === 'starch' ? 'What has crossed the bag’s wall' : 'Mass change in 30 minutes, against the difference', wall: 'Volume against salt: with a wall and without', nucleus: 'Each new cap: which kind?', mito: 'Respiration against temperature', chloro: S.p.cexp === 'bubbles' ? 'Oxygen made against light' : S.p.cexp === 'engelmann' ? 'Light and oxygen, colour by colour' : 'Starch before and after', size: 'Oxygen from the surface to the middle', living: 'How big is each part?' })[S.p.setup], draw: plot2 }
    ],
    readouts,
    equation,
    eqNote: EQ_NOTE,
    predict: typeof window !== 'undefined' && window.A3_6B ? window.A3_6B.ask.predict(SETUPS.map(o => o.value), { Q, why: S => !S._done ? '' : S.p.setup === 'living' && S.p.out === 'none' ? 'sugar and oxygen went into a mitochondrion and energy came out · chloroplasts make the sugar, they do not burn it' : headerOf(S)[1], now: S => { const p = S.p, A = Q(S); return !A ? '' : p.setup === 'living' ? p.out === 'none' ? S.seen && S.seen.mito ? 'Now fly into one more part, and compare.' : 'Tap a gold ring to fly into that part. Find the one that gives off energy.' : 'Watch what goes wrong first.' : p.setup === 'chloro' && p.cexp === 'bubbles' && !S._free ? 'Drag the lamp to ' + A.to + ' cm and count the bubbles again.' : p.setup === 'chloro' && p.cexp === 'leaf' && !(S.iod > 0) ? 'Tap the iodine bottle.' : p.setup === 'chloro' && p.cexp === 'engelmann' && p.light === 'spot' ? 'Drag the spot off the green ribbon and back on, and watch each time.' : p.setup === 'size' && p.sz === 'cubes' ? S.ts < 1200 ? 'Let the dye soak in for 20 minutes.' : p.cut ? '' : 'Tap the knife to cut the cubes open.' : ''; } }) : null,
    plain: S => S._lastS !== S.p.setup || Q(S) && !S._done && !S._free ? 'You will find the idea here once you have seen what happens.' : ({ living: 'each part does one job; take one away and that job stops first, then others that need it', membrane: 'small things pass through the pores and big ones cannot; water moves toward the side with more dissolved in it', wall: 'water moves toward the saltier side; a wall pushes back, a bare membrane tears', nucleus: 'the nucleus sends the instructions; when the old ones are used up, only new ones can build', mito: 'food + oxygen → carbon dioxide + water + energy, in every living cell, day and night', chloro: 'light + water + carbon dioxide → sugar + oxygen, only where there are chloroplasts', size: 'twice as wide = 4 times the surface but 8 times the inside, so big cells feed slowly' })[S.p.setup],

    problems: [
      { source: 'CAST pattern · osmosis in a model cell', params: preset({ fill: 'sucrose', cIn: 0.6, bath: 'water' }),
        q: 'A bag of Visking tubing holds 0.6 M sucrose and hangs in water. The class result for bags like it: about +4 % mass in 30 minutes for every 0.2 M. What % mass does this bag gain in 30 minutes?',
        predict: { label: 'Mass gained in 30 min', unit: '%', tol: 0.12 },
        measure: S => massPct(bagRun(S.p, 30)),
        working: '0.6 M is three steps of 0.2 M: 3 × 4 % ≈ <b>11–12 %</b>. The lab gives 11.0 %: a little less than proportional, because a little sucrose leaks out and the water coming in dilutes what is left.' },
      { source: 'CAST pattern · when half have shrunk', params: preset({ setup: 'wall', cells: 'onion', salt: 0.6, obj: 10 }),
        q: 'The sap in red onion cells pulls water with a strength of 0.85. Salt water at 1 % pulls with 0.78, and twice the salt pulls twice as hard. At what salt percentage do the two pull equally, so that about half the cells shrink off their walls?',
        predict: { label: 'Salt when half have shrunk', unit: '%', tol: 0.06 },
        measure: () => PCT_PLAS50,
        working: 'The pull grows in step with the salt: 0.85 ÷ 0.78 × 1 % ≈ <b>1.1 %</b>. There the salt water pulls as hard as the typical cell’s sap. Cells with weaker sap shrink first, stronger ones later.' },
      { source: 'Stretch · a red cell swelling', params: preset({ setup: 'wall', salt: 0.45 }),
        q: 'A red blood cell takes up 90 fL (a fL is one cubic micrometre). About 39 fL of that never changes; the other 51 fL is water. In 0.45 % salt, half as strong as blood, the water part doubles. How big does the cell get?',
        predict: { label: 'Volume', unit: 'fL', tol: 0.04 },
        measure: S => rbcV(S.p.salt),
        working: '39 + 2 × 51 = <b>141 fL</b>. That is close to the 148 fL at which a typical red cell bursts, which is why some burst in 0.45 % salt.' },
      { source: 'CAST pattern · an in-between cap', params: preset({ setup: 'nucleus', op: 'graft', nuc: 'cren', recut: true }),
        q: 'On the day the first cap grows, the stalk holds 12.6 units of smooth-cap instructions and 9.3 units of notched-cap ones. What percent of all the instructions are for a notched cap?',
        predict: { label: 'Notched, first cap', unit: '%', tol: 0.04 },
        measure: S => { const P = acetRun(S.p.op, S.p.nuc, S.p.age, 12, true); return P[0].caps[0].f * 100; },
        working: 'All the instructions: 12.6 + 9.3 = 21.9. Notched: 9.3 ÷ 21.9 ≈ <b>43 %</b>, so the first cap is in between. Cut it off, and the next is 82 % notched, then 96 %: the old instructions fade and the nucleus keeps making its own.' },
      { source: 'CAST pattern · warmer, faster', params: preset({ setup: 'mito', org: 'peas', bathT: 32, mass: 10 }),
        q: '10 g of germinating peas use 0.16 mL of oxygen in 20 minutes at 22 °C. Every 10 °C warmer, they work 2.1 times as fast. How much will they use in 20 minutes at 32 °C?',
        predict: { label: 'Oxygen in 20 min', unit: 'mL', tol: 0.06 },
        measure: S => respRate(S.p.org, S.p.bathT) * S.p.mass * 20 / 60,
        working: '32 °C is 10 °C warmer, so 2.1 times as fast: 0.16 × 2.1 ≈ <b>0.34 mL</b>.' },
      { source: 'CAST pattern · the inverse-square law', params: preset({ setup: 'chloro', cexp: 'bubbles', dist: 20 }),
        q: 'A lamp gives 600 units of light on the weed at 10 cm. Twice as far away, the same light spreads over 4 times the area. How many units reach the weed at 20 cm?',
        predict: { label: 'Light at 20 cm', unit: 'units', tol: 0.02 },
        measure: S => Iat(S.p.dist),
        working: 'Twice as far, the light spreads over 2² = 4 times the area: 600 ÷ 4 = <b>150</b>. The bubbles fall less than 4 times, because at 10 cm the plant was already short of CO₂, not light.' },
      { source: 'CAST pattern · surface and volume', params: preset({ setup: 'size', cut: true }),
        q: 'Dye soaks 2 mm into agar in 10 minutes. To go twice as far takes 4 times as long; 3 times as far, 9 times as long. How many hours to reach the middle of a 20 mm cube?',
        predict: { label: 'Time to the middle', unit: 'h', tol: 0.05 },
        measure: () => Math.pow(10 / KF, 2) / 3600,
        working: 'The middle is 10 mm in: 5 times as far as 2 mm, so 5² = 25 times as long: 25 × 10 min = 250 min ≈ <b>4.2 h</b>. A 10 mm cube takes 1 h; a 5 mm one 16 min — why a cell’s parts must be close to its surface.' },
      { source: 'CAST pattern · room to grow', params: preset({ setup: 'size', sz: 'cell', demand: 'busy', lr: 2 }),
        q: 'Oxygen gets about 106 µm into a round, hard-working cell before it is all used up. So such a cell can be at most twice that wide. A real muscle fibre is 60 µm wide. How many times wider could it grow before its middle starved?',
        predict: { label: 'Times wider', unit: '×', tol: 0.05 },
        measure: S => 2 * Rmax(DEMAND[S.p.demand].q, 'sphere') / 60,
        working: 'The widest it can be: 2 × 106 = 212 µm. 212 ÷ 60 ≈ <b>3.5 times</b>. A real fibre stays well inside the limit; any wider than that and its middle would get no oxygen.' }
    ],

    walkthrough: [
      { title: 'Which part gives the energy?', ask: 'Chloroplasts and mitochondria: one makes the cell’s food, one gets the energy out of it. Which is which?', reveal: 'Chloroplasts catch light and make sugar. Mitochondria take that sugar and oxygen, and give off energy the cell can use. Take the mitochondria out and the parts all but stop moving within minutes, though there is still plenty of sugar.', params: preset({ setup: 'living' }) },
      { title: 'What stays in?', ask: 'Starch and glucose are in the bag, iodine outside. Which of the three will you find on the other side after half an hour?', reveal: 'Iodine gets in — the inside turns blue-black — and glucose gets out (Benedict’s turns green, then yellow). Starch never: its molecules are hundreds of times longer than the 2.4 nm pores. A membrane lets small things through and holds big ones.', params: preset({ fill: 'starch', cIn: 0.55, bath: 'iodine' }) },
      { title: 'Salt or sugar in the bag?', ask: 'A bag of salt and a bag of sucrose, the same strength, hang in water. Both gain mass — true?', reveal: 'Only the sucrose bag gains much: sucrose slips through the pores only slowly, so water flows in toward it. Salt slips straight through and leaks away, so the difference that would pull water in is gone. Osmosis is water moving — not the salt.', params: preset({ fill: 'salt', cIn: 0.5, bath: 'water' }) },
      { title: 'Does the wall keep water out?', ask: 'In pure water, red blood cells burst. Why doesn’t the onion cell?', reveal: 'Water floods into both. The onion’s wall is fully permeable — it keeps nothing out — but it is strong: as the cell fills, the wall pushes back until no more can come in. That push, more than seven times the push of the air around us, is what keeps a plant firm.', params: preset({ setup: 'wall', salt: 0 }) },
      { title: 'Which part chooses?', ask: 'Boil the onion skin and put it in 3 % salt. Will its cells shrink off their walls?', reveal: 'No. The wall is unchanged, but the living membrane is dead: the red leaks out and water and salt go where they like. It is the membrane that sets what crosses, not the wall.', params: preset({ setup: 'wall', cells: 'onion', treat: 'boiled', salt: 3 }) },
      { title: 'Whose cap?', ask: 'A mediterranea stalk grafted onto a crenulata base grows an in-between cap. Cut it off. What grows next?', reveal: 'A crenulata cap — and more so each time. The first was built with instructions the stalk had stored from its old nucleus; they fade (half in 15 days) and the new nucleus sends its own. The nucleus decides the cell’s form.', params: preset({ setup: 'nucleus', op: 'graft', nuc: 'cren', recut: true }) },
      { title: 'Do plants breathe?', ask: 'Plant cells have chloroplasts. Do they need mitochondria?', reveal: 'Yes. Germinating peas take up oxygen in the dark just as maggots do; their cells release energy from stored starch in mitochondria. Chloroplasts make food; mitochondria release its energy — plant cells have both.', params: preset({ setup: 'mito', org: 'peas', tissue: 'leaf' }) },
      { title: 'Why a beaker of water?', ask: 'Why does the lamp shine through a beaker of water on its way to the Elodea?', reveal: 'A filament lamp heats as well as lights. Close up, without the shield, the water warms by several degrees and the plant speeds up for the wrong reason — or, too hot, slows down. The shield keeps temperature the same: a fair test of light alone.', params: preset({ setup: 'chloro', cexp: 'bubbles', dist: 6, shield: false, lapse: 60 }) },
      { title: 'Why are cells small?', ask: 'Grow the cell. What goes wrong when it gets big?', reveal: 'Its volume grows faster than its surface: food and oxygen come in through the surface but are used throughout. Past a few hundred micrometres a busy cell’s middle gets no oxygen at all. Cells stay small, or flat, or thin — or divide.', params: preset({ setup: 'size', sz: 'cell', demand: 'busy', lr: 2.4 }) }
    ],

    quiz: [
      { q: 'A bag with tiny pores, full of starch, sits in iodine solution. After 20 minutes', options: ['the outside turns blue-black', 'the inside turns blue-black', 'nothing changes colour', 'both turn blue-black'], answer: 1, why: 'Iodine is small and crosses into the bag, where it meets the starch; starch is too big to cross out.' },
      { q: 'Osmosis is the movement of', options: ['salt from high to low concentration', 'any substance through a wall', 'sugar into a cell', 'water across a membrane that holds some things back'], answer: 3, why: 'Water moves toward the side where more of the dissolved particles cannot follow it.' },
      { q: 'A plant cell in pure water does not burst because', options: ['its wall pushes back as it fills', 'its wall keeps water out', 'it has no membrane', 'its vacuole empties'], answer: 0, why: 'Water enters until the strong wall pushes back just as hard.' },
      { q: 'Red blood cells placed in 3 % salt water', options: ['swell and burst', 'stay the same', 'shrink and look spiky', 'grow a wall'], answer: 2, why: 'The outside is stronger, so water leaves the cells and they shrink.' },
      { q: 'In Hämmerling’s graft, later caps took the shape set by', options: ['the stalk', 'the seawater', 'the first cap', 'the nucleus in the base'], answer: 3, why: 'Once the stalk’s stored instructions ran out, only the nucleus made more.' },
      { q: 'Germinating peas in a respirometer take up oxygen. This shows that plant cells', options: ['photosynthesise in the dark', 'respire, using mitochondria', 'have no mitochondria', 'only need oxygen in light'], answer: 1, why: 'Every living cell releases energy by respiration; plant cells have mitochondria as well as chloroplasts.' },
      { q: 'Engelmann’s bacteria crowded in the red and blue parts of the spectrum because', options: ['bacteria like those colours', 'green light kills bacteria', 'chloroplasts made most oxygen there', 'the filament was thicker there'], answer: 2, why: 'Chlorophyll absorbs red and blue light, so oxygen is made where they fall.' },
      { q: 'A 2 cm agar cube compared with a 1 cm cube has', options: ['half the surface area for each unit of volume', 'just as much surface for each unit of volume', 'twice the surface for each unit of volume', 'four times the volume'], answer: 0, why: 'The 1 cm cube has 6 cm² of surface for its 1 cm³. The 2 cm cube has 24 cm² for 8 cm³: only 3 for each.' }
    ],

    notes: '<p><b>One living cell.</b> Each part does one job, and the others depend on it. How long each harm takes is a rough figure: a cell without a membrane is lost in seconds, one without a nucleus can live for weeks on parts it already has.</p>' +
      '<p><b>The membrane.</b> The bag is a model: its wall sorts by size alone, through holes. A real membrane is a double layer of fat molecules, five millionths of a millimetre thick, with a water channel here and a glucose carrier there: doors, not holes. Both let some substances through and holds others back — partially permeable. Small molecules (water, oxygen, glucose, iodine) cross; big ones (starch, proteins) cannot. Water moves toward the side with more of the particles that cannot cross: <b>osmosis</b>. Each dissolved substance also moves down its own concentration difference, if it fits.</p>' +
      '<p><b>The wall.</b> A plant cell’s cellulose wall lets water and salts through freely. It does not keep water out; it keeps the cell from bursting. As water fills the cell the wall pushes back — <b>turgor</b> — which holds a plant up. In strong salt the living protoplast shrinks away from its wall: <b>plasmolysis</b>. A red blood cell has no wall: in water it swells and bursts.</p>' +
      '<p><b>The nucleus.</b> Hämmerling (1930s–50s) cut and grafted the giant single-celled alga <i>Acetabularia</i>. A piece without its nucleus can grow one cap from instructions it has stored, but never another; a graft’s caps come to match the nucleus in its base. The nucleus holds the instructions for the cell.</p>' +
      '<p><b>Mitochondria and chloroplasts.</b> Mitochondria release the energy in food using oxygen (respiration) — in plant and animal cells alike; cells that work hard, like heart muscle, are packed with them. Chloroplasts, in green plant cells only, use light to make food and give off oxygen; they absorb red and blue light best (Engelmann, 1882).</p>' +
      '<p><b>Size.</b> Everything a cell needs comes in through its surface and is used throughout its volume. Bigger, the volume grows faster than the surface, and the middle is further from it: diffusion takes as long as the <i>square</i> of the distance. Cells stay small, flat or thin.</p>' +
      '<p><b>The traps.</b> “Osmosis moves salt” — it moves water. “The wall keeps water out” — it holds the cell together. “Plant cells have no mitochondria” — they have both.</p>'
  });

  L.models = L.models || {};
  L.models['g6b-inside-cell'] = { headline: headerOf, asked: Q, life, SPAN, spotShare, whiteNear, bagStart, bagStep, bagRun, massPct, cIn, cOut, bagMass, benedict, SOLUTES, TUBE, osmNaCl, piOut, walled, freeProto, rbcV, fracPlas, fracBurstProto, fracLysed, PCT_PLAS50, pctLysed50, ONION, RBC, acetPieces, acetStep, acetRun, ACET, respRate, reading, drift, RESP, TISSUE, Iat, gross, respE, bubbles, heatUp, compensation, absorb, action, spotOnRibbon, leafStarch, iodineBlue, front, pinkFrac, KF, Rmax, coreOf, o2At, shapeOf, cellOf, DEMAND, BASE: () => preset({}) };
})(window.InsightLab);
