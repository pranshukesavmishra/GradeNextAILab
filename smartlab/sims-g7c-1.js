/* ============================================================
   GRADE 7 · UNIT C · THE CHEMISTRY OF BEING ALIVE
   7C-1  The Photosynthesis Chamber
   (C1.1 naming the inputs; C1.2 naming the outputs; C1.3 where in the cell;
    C1.4 atoms rearranged; C1.5 what affects the rate; C2.1 the intuitive but
    wrong answer; C2.2 van Helmont's willow; C2.3 what the soil shows;
    C2.4 the case for air and water; C2.5 evaluating the conclusion)

   Six set-ups:
     room    — a person and 0 to 40 m² of leaves in 30 m³ of sealed air. A real
               leaf model (Farquhar, von Caemmerer & Berry) for the leaves.
     spot    — Engelmann's bacteria (1881-82) find the part of a living cell
               that gives off oxygen. Diffusion from each light spot; bacteria
               that steer by it.
     atoms   — take CO2 and water apart and build one sugar; heavy oxygen shows
               which molecule the gas comes from (Ruben and others, 1941).
     leaf    — stand inside a leaf: open the pore, raise the Sun.
     willow  — van Helmont's tree (1648), grown, dug up and weighed.
     fair    — two seedlings, one change: CO2, water, soil or light; then judge
               four claims by the runs that were really done.
   Registration and every model load without a page (the tests run them in a bare
   VM); only the drawing uses window.GL3, A3_7C (a3-g7c.js) and KITMS.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;

  /* ============================================================
     A LEAF — Farquhar, von Caemmerer & Berry (1980) C3 photosynthesis: Rubisco or light, whichever is slower.
     Kinetics Bernacchi et al. (2001); peaked temperature response of the two capacities. Vcmax25 50, Jmax25 100, Rd25 1.0
     µmol/m²/s: one average C3 leaf. The two CO2 steps (pore, then the still air at the leaf) meet the biochemistry in a
     quadratic, solved exactly: no iteration.
     ============================================================ */
  const RGAS = 8.314, M_CO2 = 44.009, M_O2 = 31.998, M_H2O = 18.015, M_SUG = 180.156, FRESH = 400;       // g/mol; µmol of CO2 in a mol of fresh air
  const LEAF = { V: 50, J: 100, Rd: 1, alpha: 0.3, theta: 0.7, gb: 2, gmin: 0.002 };       // gb, gmin mol/m²/s of water vapour; gmin leaks through the skin of a leaf with shut pores
  const arrh = (H, T) => Math.exp(H * 1000 * (T - 25) / (298.15 * RGAS * (T + 273.15)));
  const peakT = T => 1 + Math.exp((650 * (T + 273.15) - 200000) / (RGAS * (T + 273.15)));
  const leafMem = { T: null, k: null };                         // the kinetics at the last temperature asked for
  function leafKin(T) {
    if (leafMem.T === T) return leafMem.k;
    const Kc = 404.9 * arrh(79.43, T), Ko = 278.4 * arrh(36.38, T);
    leafMem.T = T;
    leafMem.k = { G: 42.75 * arrh(37.83, T), Km: Kc * (1 + 210 / Ko), V: LEAF.V * arrh(65.33, T) * peakT(25) / peakT(T), J: LEAF.J * arrh(43.5, T) * peakT(25) / peakT(T), Rd: LEAF.Rd * arrh(46.39, T) };
    return leafMem.k;
  }
  function leaf(o) {                                            // ca or ci µmol/mol, I µmol/m²/s, T °C, gs mol/m²/s; o.f 0-1 scales the machinery (a wilted or starved leaf)
    const k = leafKin(o.T == null ? 25 : o.T), f = o.f == null ? 1 : o.f, x = LEAF.alpha * Math.max(0, o.I), b = x + k.J;
    const V = k.V * f, J = (b - Math.sqrt(b * b - 4 * LEAF.theta * x * k.J)) / (2 * LEAF.theta) * f, Rd = k.Rd;
    const ks = [V, J / 4], bs = [k.Km, 2 * k.G];                // both limits have the form k(ci − G)/(ci + b)
    if (o.ci != null) {
      const c = Math.max(0, o.ci), v = V * (c - k.G) / (c + bs[0]), j = ks[1] * (c - k.G) / (c + bs[1]), g = Math.min(v, j);
      return { A: g - Rd, gross: g, Rd, ci: c, G: k.G, by: j < v ? 'light' : 'co2', g: 0 };
    }
    const gs = Math.max(LEAF.gmin, o.gs == null ? 0.3 : o.gs), g = 1 / (1.6 / gs + 1.37 / LEAF.gb), ca = Math.max(0, o.ca);
    let A = Infinity, by = 'co2', ci = 0;
    for (let i = 0; i < 2; i++) {                               // g·ci² + B·ci − C = 0 has one positive root; the slower limit sets the leaf
      const B = ks[i] - Rd - g * ca + g * bs[i], C = ks[i] * k.G + Rd * bs[i] + g * ca * bs[i];
      const s = Math.sqrt(B * B + 4 * g * C), c = B > 0 ? 2 * C / (B + s) : (s - B) / (2 * g), a = ks[i] * (c - k.G) / (c + bs[i]) - Rd;
      if (a < A) { A = a; ci = c; by = i ? 'light' : 'co2'; }
    }
    return { A, gross: A + Rd, Rd, ci, G: k.G, by, g };         // A net µmol/m²/s; below the CO2 a leaf can use (G) gross is below zero: light makes it give CO2 back
  }
  const keyOf = (...a) => a.join('|');
  function cached(store, key, make) {                          // a small memory for the answers, so no question is worked out twice
    if (store.m[key] === undefined) { if (store.n > 400) { store.m = {}; store.n = 0; } store.m[key] = make(); store.n++; }
    return store.m[key];
  }

  /* ============================================================
     1 · THE SEALED ROOM — 30 m³ (Martin et al. 2012, Extreme Physiol. Med. 1:4: 2.0 × 2.5 × 6.0 m)
     One person: 0.84 kg of O2 in, 1.00 kg of CO2 out a day, the design average long quoted from NASA (these two from the
     design sheet, their first edition not checked; the 2022 edition of NASA's
     Baseline Values and Assumptions gives 0.895 and 1.085 for an astronaut who also exercises).
     ============================================================ */
  const ROOM = { V: 30, T: 22, breathCO2: 1.00, breathO2: 0.84, lamp: 500, gs: 0.2, door: 2, start: FRESH / 1e4, o2: 20.9, area: 40 };
  ROOM.mol = 101325 * ROOM.V / (RGAS * (ROOM.T + 273.15));      // 1,239 mol of air; percents below are of this starting air
  const roomLit = (p, t) => p.hours >= 24 || (t % 24) < p.hours - 1e-9;
  function roomStart(p) {
    const R = { t: 0, co2: ROOM.mol * FRESH * 1e-6 * M_CO2 / 1000, o2: ROOM.mol * ROOM.o2 / 100 * M_O2 / 1000, co2pct: ROOM.start, o2pct: ROOM.o2,
      net: 0, sugar: 0, own: 0, made: 0, used: 0, in: 0, back: 0, water: 0, out: 0, breath: 0, breathO2: 0, A: 0, light: p.lamp > 0 && p.hours > 0, open: null, low: ROOM.start };
    R.start = R.co2; R.startO2 = R.o2; R.A = roomLeaf(p, FRESH, R.light).A;
    return R;
  }
  /* dry plants: pores shut (only the skin leaks) and the wilted machinery at a tenth: an estimate for a badly wilted leaf */
  const roomLeaf = (p, ca, lit) => leaf({ ca, I: lit ? ROOM.lamp * p.lamp / 100 : 0, T: ROOM.T, gs: p.watered === false ? 0.003 : ROOM.gs, f: p.watered === false ? 0.1 : 1 });
  function roomStep(R, p, dtHours, longest) {
    let left = dtHours;
    while (left > 1e-9 && R.open == null) {
      let h = Math.min(left, longest || 1 / 60);                // a minute at most; and never across the moment the lamp switches
      const day = R.t % 24, edge = p.hours < 24 ? (day < p.hours - 1e-9 ? p.hours - day : 24 - day) : 24 - day;
      if (edge > 1e-9) h = Math.min(h, edge);
      const lit = roomLit(p, R.t), L = roomLeaf(p, R.co2 * 1000 / M_CO2 / ROOM.mol * 1e6, lit), area = Math.max(0, p.leaf);
      const mol = L.A * 1e-6 * area * h * 3600;                 // mol of CO2 the leaves take in, net (below zero: they give some back)
      const br = p.person === false ? 0 : h / 24;
      R.co2 += br * ROOM.breathCO2 - mol * M_CO2 / 1000; R.o2 += mol * M_O2 / 1000 - br * ROOM.breathO2;
      R.breath += br * ROOM.breathCO2 * 1000; R.breathO2 += br * ROOM.breathO2 * 1000;
      if (mol >= 0) { R.in += mol * M_CO2; R.water += mol * M_H2O; R.out += mol * M_O2; R.made += mol / 6 * M_SUG; } else { R.back -= mol * M_CO2; R.used -= mol / 6 * M_SUG; }
      /* the jar is the leaves' sugar account since the door closed. In the dark leaves spend some; if they spend more than they
         have made here, the jar is empty and `own` counts what came out of the plants' own stores (paid back before the jar fills) */
      R.net = R.made - R.used; R.sugar = Math.max(0, R.net); R.own = Math.max(0, -R.net);
      R.t += h; left -= h; R.A = L.A; R.light = lit && p.lamp > 0;
      R.co2pct = R.co2 * 1000 / M_CO2 / ROOM.mol * 100; R.o2pct = R.o2 * 1000 / M_O2 / ROOM.mol * 100;
      if (R.co2pct < R.low) R.low = R.co2pct;                   // the lowest it has been
      if (R.co2pct >= ROOM.door) R.open = R.t;                  // the door opens by itself: the run is over
    }
    return R;
  }
  function roomRun(p, hours) { const R = roomStart(p); roomStep(R, p, hours == null ? 24 : hours); return R; }
  const roomKey = p => keyOf(p.leaf, p.lamp, p.hours, p.watered !== false, p.person !== false);
  const roomEnds = { m: {}, n: 0 }, roomNeeds = { m: {}, n: 0 };
  const roomEnd = p => cached(roomEnds, roomKey(p), () => roomRun(p, 24));
  /* "about the same" is what the meter reads as 0.04, 0.05 or 0.06 %, with or without a person; the choice says so. (The sheet's band of 0.1 points
     called 0.10 % "the same", two and a half times fresh air.) */
  function roomAnswer(p) { const c = roomEnd(p).co2pct; return c >= 0.065 ? 'higher' : c < 0.035 ? 'lower' : 'same'; }
  /* m² of leaf that holds the air steady: the least that ends a day no more than 0.02 points above fresh air. null: no amount
     up to 200 m² can (dark, dry plants, or a night long enough for the breath to pile up) */
  function roomNeed(p) {
    if (p.person === false) return 0;
    return cached(roomNeeds, keyOf(p.lamp, p.hours, p.watered !== false), () => {
      const ok = a => { const q = Object.assign({}, p, { leaf: a }), R = roomStep(roomStart(q), q, 24, 1 / 30); return R.open == null && R.co2pct <= ROOM.start + 0.02; };
      let lo = 0, hi = 200;
      if (!ok(hi)) return null;
      for (let k = 0; k < 11; k++) { const m = (lo + hi) / 2; if (ok(m)) hi = m; else lo = m; }
      return hi;
    });
  }

  /* ============================================================
     2 · THE LIGHT SPOT — Engelmann's bacteria. Lengths µm; the light comes down the optical axis, from +y.
     ============================================================ */
  /* Colour. How much light the green alga Ulva lactuca absorbs, every 10 nm from 400 to 700: relative optical density read off
     Figure 1 of Britz & Seliger (1973), Biol. Bull. 144:12-18, less their light scattering (0.268, the value at 760 nm).
     Haxo & Blinks (1950), J. Gen. Physiol. 33:389, measured that Ulva's oxygen follows its absorption very closely, apart from
     some carotenoid light that does no work. Their own curve is not digitised here. ESTIMATE: the size of that loss (30 % at
     485 nm) and the fall beyond 685 nm. */
  const ULVA = [.784, .854, .945, 1.086, 1.145, 1.12, 1.056, 1.06, 1.068, 1.05, .95, .676, .467, .39, .357, .34, .332, .346, .387, .422, .449, .457, .479, .503, .53, .734, .78, .95, 1.17, .90, .522];
  function odOf(nm) { const u = clamp((nm - 400) / 10, 0, 30), i = Math.min(29, Math.floor(u)); return Math.max(0, ULVA[i] + (ULVA[i + 1] - ULVA[i]) * (u - i) - 0.268); }
  const useOf = nm => (1 - 0.3 * Math.exp(-Math.pow((nm - 485) / 25, 2))) * (nm > 685 ? 1 - 0.6 * (nm - 685) / 15 : 1);
  /* A red seaweed rich in phycoerythrin (Delesseria, Schizymenia, Porphyrella). Haxo & Blinks (1950), J. Gen. Physiol. 33:389: its oxygen follows
     the red pigment, with peaks at 495, 540 and 565 nm, and "almost minimal at 435 and 675", where chlorophyll absorbs most (abstract). Only the light that does work is given here.
     ESTIMATE: the widths and heights of the three peaks, and the small even share everywhere else. */
  const bell = (nm, m, w) => Math.exp(-Math.pow((nm - m) / w, 2) / 2), redOd = nm => 0.50 * bell(nm, 494, 18) + 0.70 * bell(nm, 539, 17) + 0.66 * bell(nm, 566, 9) + 0.03;
  const workAbs = (nm, alga) => alga === 'red' ? 1 - Math.pow(10, -redOd(nm) / 2) : layerAbs(nm);
  /* an Ulva thallus is two chloroplast layers thick; one turn of the ribbon is taken as one layer */
  const layerAbs = nm => 1 - Math.pow(10, -odOf(nm) / 2);
  const CELL = { R: 25, L: 150, wall: 0.8, ribR: 23.5, pitch: 50, wide: 10, x0: 20, spot: 5 };       // one ribbon, three turns, as in the single-ribbon species of this width (typical shape, not one measured cell)
  const THREAD = { R: 12, L: 300, from: -120, to: 120 };         // the Cladophora thread and the spectrum laid along it
  const GAS = {
    D: 2.1e-9,                                                  // m²/s, oxygen in water at 25 °C
    lam: 60e-6,                                                 // m, ESTIMATE: how far oxygen gets before the cell and the bacteria have used most of it
    I: 1000,                                                    // µmol/m²/s in a spot at 100 % brightness, at 680 nm; every colour carries the same energy
    phi: 0.1,                                                   // O2 per photon absorbed, near the best a plant can do
    Pmax: 80,                                                   // µmol O2/m²/s of ribbon in strong light: ESTIMATE
    use: 2                                                      // µmol O2/m²/s used by the lit piece of cell itself: 2.5 % of Pmax, ESTIMATE
  };
  const ribWrap = d => d - CELL.pitch * Math.round(d / CELL.pitch);
  function ribbonHits(x, z) {                                   // does a thin beam at (x, z) meet the near turn, the far turn?
    if (Math.abs(z) >= CELL.ribR || Math.abs(x) > CELL.L / 2) return { front: false, back: false };
    const a = Math.asin(z / CELL.ribR) / TAU * CELL.pitch;
    return { front: Math.abs(ribWrap(x - CELL.x0 - a)) < CELL.wide / 2, back: Math.abs(ribWrap(x - CELL.x0 - CELL.pitch / 2 + a)) < CELL.wide / 2 };
  }
  function ribbonAt(x, z, nm) { const h = ribbonHits(x, z), T = 1 - layerAbs(nm == null ? 680 : nm); return 1 - (h.front ? T : 1) * (h.back ? T : 1); }
  const DISC = [[0, 0]]; for (let i = 0; i < 8; i++) { const a = i * TAU / 8; DISC.push([0.45 * Math.cos(a), 0.45 * Math.sin(a)]); } for (let i = 0; i < 16; i++) { const a = (i + 0.5) * TAU / 16; DISC.push([0.82 * Math.cos(a), 0.82 * Math.sin(a)]); }
  const SPOT_AREA = Math.PI * CELL.spot * CELL.spot * 1e-12;    // m²
  const photons = (p, nm) => GAS.I * clamp(p.bright, 0, 100) / 100 * nm / 680;      // the same energy in blue light is fewer photons
  const madeBy = (abs, I, nm, alga) => GAS.Pmax * Math.tanh(GAS.phi * (alga === 'red' ? 1 : useOf(nm)) * abs * I / GAS.Pmax);           // µmol O2/m²/s of one layer
  /* oxygen from spot k (1 or 2), mol/s. on: share of the spot that meets ribbon anywhere; absorbed: share of its light taken
     up; gross made, use = what the lit piece of cell uses itself, net = gross − use (not below 0) */
  function spotSource(p, k) {
    const x = k === 2 ? p.x2 : p.x1, z = k === 2 ? p.z2 : p.z1, nm = p.nm == null ? 680 : p.nm, a = layerAbs(nm), I = photons(p, nm), alive = p.cell == null || p.cell === 'living';
    let nf = 0, nb = 0, on = 0, ab = 0, gf = 0, gb = 0;
    for (const d of DISC) {
      const h = p.cell === 'onion' ? { front: false, back: false } : ribbonHits(x + d[0] * CELL.spot, z + d[1] * CELL.spot);
      const I2 = h.front ? I * (1 - a) : I;
      if (h.front || h.back) on++;
      if (h.front) { nf++; ab += a; gf += madeBy(a, I, nm); }
      if (h.back) { nb++; ab += (h.front ? 1 - a : 1) * a; gb += madeBy(a, I2, nm); }
    }
    const n = DISC.length, S = alive ? 1e-6 * SPOT_AREA / n : 0, use = GAS.use * S;
    const front = Math.max(0, gf * S - nf * use), back = Math.max(0, gb * S - nb * use);
    const y = Math.sqrt(Math.max(0, CELL.ribR * CELL.ribR - z * z));
    return { x, z, y, on: on / n, front: nf / n, back: nb / n, absorbed: ab / n, gross: (gf + gb) * S, use: (nf + nb) * use, net: front + back, netFront: front, netBack: back };
  }
  /* Oxygen spreading from a small source that was switched on t seconds ago, while cell and bacteria use it up in proportion
     to how much there is: the exact solution of dc/dt = D∇²c − (D/λ²)c for a steady point source (Danckwerts / Carslaw &
     Jaeger form). Free water all round: the glass is left out. */
  function erfc(x) {                                            // Numerical Recipes' Chebyshev fit, error below 1.2e-7
    const z = Math.abs(x), t = 1 / (1 + 0.5 * z);
    const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
    return x >= 0 ? r : 2 - r;
  }
  const KSINK = GAS.D / (GAS.lam * GAS.lam), GCON = M_O2 / (4 * Math.PI * GAS.D);        // 1/s; g·s/(mol·m²)
  function spread(rm, t) {                                      // mg/L for 1 mol/s at rm metres after t seconds
    const e = Math.exp(-rm / GAS.lam);
    if (t > 5) return GCON * e / rm;
    if (t <= 0) return 0;
    const a = rm / (2 * Math.sqrt(GAS.D * t)), b = Math.sqrt(KSINK * t);
    return GCON / (2 * rm) * (e * erfc(a - b) + erfc(a + b) / e);
  }
  const RAIN_N = 32, spotMem = { m: {}, n: 0 };
  const nmAt = x => 400 + 300 * (x - THREAD.from) / (THREAD.to - THREAD.from);            // the colour that falls at x in the rainbow preset
  function sourcesOf(p) {                                       // list of { x, y, z µm, q mol/s, r2 (softening for the width of the spot, µm²), k }
    return cached(spotMem, keyOf(p.rainbow ? 1 : 0, p.rainbow && p.alga === 'red' ? 1 : 0, p.x1, p.z1, p.x2, p.z2, p.bright, p.nm, p.cell), () => {
      const S = [];
      if (p.rainbow) {                                          // a thread with chloroplast on both faces, a strip of light 10 µm wide along it
        const dx = (THREAD.to - THREAD.from) / RAIN_N;
        for (let i = 0; i < RAIN_N; i++) {
          const x = THREAD.from + (i + 0.5) * dx, nm = nmAt(x), a = workAbs(nm, p.alga), I = photons(p, nm), alive = p.cell == null || p.cell === 'living';
          const q = alive ? Math.max(0, madeBy(a, I, nm, p.alga) + madeBy(a, I * (1 - a), nm, p.alga) - 2 * GAS.use) * 1e-6 * dx * 10 * 1e-12 : 0;
          if (q > 0) S.push({ x, y: 0, z: 0, q, r2: 6, k: 1 });
        }
        /* 32 sources and 300 swimmers: the settled field round the thread is worked out once, on a grid along x and out from the axis */
        S.grid = []; for (let i = 0; i <= 70; i++) for (let j = 0; j <= 20; j++) S.grid.push(fieldSum(S, -140 + 4 * i, THREAD.R + 3 * j, 0, 1e9, 1e9));
      } else for (let k = 1; k <= 2; k++) {
        const s = spotSource(p, k), r2 = CELL.spot * CELL.spot / 4;            // a disc of radius a has the same oxygen at its centre as a point seen from a/2
        if (s.netFront > 0) S.push({ x: s.x, y: s.y, z: s.z, q: s.netFront, r2, k });
        if (s.netBack > 0) S.push({ x: s.x, y: -s.y, z: s.z, q: s.netBack, r2, k });
      }
      return S;
    });
  }
  function fieldSum(S, x, y, z, t1, t2) {
    let c = 0;
    for (let i = 0; i < S.length; i++) { const s = S[i], dx = x - s.x, dy = y - s.y, dz = z - s.z; c += s.q * spread(Math.sqrt(dx * dx + dy * dy + dz * dz + s.r2) * 1e-6, s.k === 2 ? t2 : t1); }
    return c;
  }
  function threadO2(S, x, r, t) {                              // the same field, read off the grid (within 3 % of the full sum), rising as a point's would at that distance
    const u = clamp((x + 140) / 4, 0, 69.999), v = clamp((r - THREAD.R) / 3, 0, 19.999), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, g = S.grid, n = i * 21 + j;
    const c = (g[n] * (1 - b) + g[n + 1] * b) * (1 - a) + (g[n + 21] * (1 - b) + g[n + 22] * b) * a;
    return t > 5 ? c : c * spread(r * 1e-6, t) / spread(r * 1e-6, 1e9);
  }
  const o2At = (p, x, y, z, t) => fieldSum(sourcesOf(p), x, y, z, t == null ? 1e9 : t, t == null ? 1e9 : t);         // mg/L, t seconds after the light went on (left out: settled)
  /* The probes: hair-thin tips just outside the wall, on the side of the cell where there is more oxygen (probeSide: 1 near the lamp, −1 far from it) */
  /* each tip touches the round wall right outside the place where the light crosses the ribbon's layer, so it is always the same 4.5 µm away from it:
     high over the middle of the thread, lower and a little further out towards its sides. [height, across] */
  const probeTip = z => { const c = clamp(z, -CELL.ribR, CELL.ribR), k = SLIDE.probe / CELL.ribR; return [Math.sqrt(CELL.ribR * CELL.ribR - c * c) * k, z + c * (k - 1)]; };
  const probeSide = (p, k) => { const x = k === 2 ? p.x2 : p.x1, q = probeTip(k === 2 ? p.z2 : p.z1); return o2At(p, x, q[0], q[1]) > o2At(p, x, -q[0], q[1]) ? 1 : -1; };
  const probeAt = (p, k, t) => { const x = k === 2 ? p.x2 : p.x1, z = k === 2 ? p.z2 : p.z1, q = probeTip(z); return Math.max(o2At(p, x, q[0], q[1], t), o2At(p, x, -q[0], q[1], t)); };
  /* The bacteria: the thin water layer between the glasses, outside the cell. ESTIMATES: the oxygen that wakes them, and how
     strongly they lengthen a run; swimming speed inside the 20-40 µm/s of common water bacteria. */
  const SLIDE = { x: 115, y: 32, z: 65, probe: 28 }, BACT = { v: 25, wake: 0.008, rest: 0.004, tumble: 2, gain: 4, mem: 0.2, lo: 0.1, hi: 12, K: 0.02, near: 20 };
  const bodyR = p => (p.rainbow ? THREAD.R : CELL.R) + CELL.wall;
  function rnd(B) { B.r = (B.r + 0x6D2B79F5) | 0; let t = Math.imul(B.r ^ (B.r >>> 15), 1 | B.r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  function bactTurn(B, i) { const c = 2 * rnd(B) - 1, a = TAU * rnd(B), s = Math.sqrt(1 - c * c); B.ux[i] = s * Math.cos(a); B.uy[i] = c; B.uz[i] = s * Math.sin(a); }
  function bactStart(p, n) {
    sourcesOf(p);
    const N = n == null ? 300 : n, R = bodyR(p), hx = p.rainbow ? 140 : SLIDE.x;
    const B = { t: 0, n: N, r: 7001 + N, hx, x: [], y: [], z: [], ux: [], uy: [], uz: [], m: [], awake: [], on: [0, 0], key: ['', ''], near1: 0, near2: 0, up: 0 };
    for (let i = 0; i < N; i++) {
      let x, y, z; do { x = (2 * rnd(B) - 1) * hx; y = (2 * rnd(B) - 1) * SLIDE.y; z = (2 * rnd(B) - 1) * SLIDE.z; } while (y * y + z * z < (R + 0.5) * (R + 0.5));
      B.x.push(x); B.y.push(y); B.z.push(z); B.ux.push(1); B.uy.push(0); B.uz.push(0); B.m.push(Math.log(BACT.K)); B.awake.push(false); bactTurn(B, i);
    }
    bactCount(B, p);
    return B;
  }
  /* seen down the microscope: within 20 µm of the spot's place in the picture, on either side of the cell */
  function bactCount(B, p) {
    let a = 0, b = 0, u = 0; const r2 = BACT.near * BACT.near;
    for (let i = 0; i < B.n; i++) {
      const dz1 = B.z[i] - p.z1, dx1 = B.x[i] - p.x1, dz2 = B.z[i] - p.z2, dx2 = B.x[i] - p.x2;
      const d1 = dx1 * dx1 + dz1 * dz1, d2 = dx2 * dx2 + dz2 * dz2;
      if (d1 < r2 && d1 <= d2) a++; else if (d2 < r2) b++;      // counted once, at the nearer spot
      if (B.awake[i]) u++;
    }
    B.near1 = a; B.near2 = b; B.up = u;
    return B;
  }
  const bactBands = (B, w) => { const h = []; for (let i = 0; i < 300 / (w || 50); i++) h.push(0); for (let i = 0; i < B.n; i++) { if (Math.hypot(B.y[i], B.z[i]) > THREAD.R + 15) continue; const j = Math.floor((nmAt(B.x[i]) - 400) / (w || 50)); if (j >= 0 && j < h.length) h[j]++; } return h; };   // rainbow: bacteria within 15 µm of the thread, by colour, from 400 nm in steps of w
  function bactStep(B, p, dt) {
    const S = sourcesOf(p), R = bodyR(p), R2 = R * R, steps = Math.max(1, Math.ceil(dt / 0.06 - 1e-9)), h = dt / steps, turn = Math.sqrt(2 * 0.1 * h);
    for (let k = 0; k < 2; k++) {                               // a spot that was moved or changed starts its own cloud of oxygen again
      const key = p.rainbow ? keyOf('r', p.bright, p.cell) : keyOf(k ? p.x2 : p.x1, k ? p.z2 : p.z1, p.bright, p.nm, p.cell);
      if (B.key[k] !== key) { B.key[k] = key; B.on[k] = B.t; }
    }
    for (let q = 0; q < steps; q++) {
      B.t += h; const t1 = B.t - B.on[0], t2 = B.t - B.on[1];
      for (let i = 0; i < B.n; i++) {
        const c = !S.length ? 0 : S.grid ? threadO2(S, B.x[i], Math.sqrt(B.y[i] * B.y[i] + B.z[i] * B.z[i]), t1) : fieldSum(S, B.x[i], B.y[i], B.z[i], t1, t2), l = Math.log(c + BACT.K);
        if (!B.awake[i]) { if (c > BACT.wake && rnd(B) < 3 * h) { B.awake[i] = true; B.m[i] = l; bactTurn(B, i); } continue; }
        if (c < BACT.rest && rnd(B) < 0.7 * h) { B.awake[i] = false; continue; }
        const rise = (l - B.m[i]) / BACT.mem;                   // per second: is it better than a moment ago?
        B.m[i] += (l - B.m[i]) * Math.min(1, h / BACT.mem);
        const rate = clamp(BACT.tumble * Math.exp(-BACT.gain * rise), BACT.lo, BACT.hi);
        if (rnd(B) < rate * h) bactTurn(B, i);
        else { B.ux[i] += turn * (2 * rnd(B) - 1); B.uy[i] += turn * (2 * rnd(B) - 1); B.uz[i] += turn * (2 * rnd(B) - 1); const s = 1 / Math.sqrt(B.ux[i] * B.ux[i] + B.uy[i] * B.uy[i] + B.uz[i] * B.uz[i]); B.ux[i] *= s; B.uy[i] *= s; B.uz[i] *= s; }
        const d = BACT.v * h; let x = B.x[i] + B.ux[i] * d, y = B.y[i] + B.uy[i] * d, z = B.z[i] + B.uz[i] * d;
        if (x > B.hx || x < -B.hx) { x = clamp(x, -B.hx, B.hx); B.ux[i] = -B.ux[i]; }
        if (y > SLIDE.y || y < -SLIDE.y) { y = clamp(y, -SLIDE.y, SLIDE.y); B.uy[i] = -B.uy[i]; }
        if (z > SLIDE.z || z < -SLIDE.z) { z = clamp(z, -SLIDE.z, SLIDE.z); B.uz[i] = -B.uz[i]; }
        const r2 = y * y + z * z;
        if (r2 < R2) {                                          // it bumps into the wall and slides along it: never inside the cell
          const r = Math.sqrt(r2) || 1e-6, ny = y / r, nz = z / r; y = ny * R * 1.0001; z = nz * R * 1.0001;
          const v = B.uy[i] * ny + B.uz[i] * nz; if (v < 0) { B.uy[i] -= v * ny; B.uz[i] -= v * nz; }
        }
        B.x[i] = x; B.y[i] = y; B.z[i] = z;
      }
    }
    return bactCount(B, p);
  }
  function bactRun(p, secs, n) { const B = bactStart(p, n); for (let k = 0; k < Math.round(secs * 20); k++) bactStep(B, p, 0.05); return B; }
  /* a spot counts as making oxygen when it makes more than the lit piece uses, and enough of it reaches 25 µm out to wake a bacterium there */
  /* the rainbow: two crowds only if bacteria woke and both ends hold clearly more of them than the green. The same run as on the stage */
  /* no crowd, and whose fault it is: too little light only if even red light, which the ribbon takes in well, would fail at this brightness */
  const someMade = p => [1, 2].some(k => spotSource(p, k).gross > 0);
  const tooDim = p => p.bright > 0 && spotAnswer(Object.assign({}, p, { nm: 680 })) === 'none' && spotAnswer(Object.assign({}, p, { nm: 680, bright: 100 })) !== 'none';
  const rains = { m: {}, n: 0 };
  function rainAnswer(p) { if (p.cell !== 'living' || p.bright <= 0) return 'none'; return cached(rains, keyOf(p.bright, p.alga === 'red' ? 1 : 0), () => { const B = bactRun(Object.assign({}, p, { rainbow: true }), 18, 300), b = bactBands(B, 100); return B.up <= 15 ? 'none' : b[0] > 1.5 * b[1] && b[2] > 1.5 * b[1] ? 'ends' : b[1] > 1.5 * b[0] && b[1] > 1.5 * b[2] ? 'green' : 'none'; }); }
  /* the two spots: a crowd is at least 20 of the 300, five times what lies there by chance before the light. Counted in the same run as on the stage */
  const spotRuns = { m: {}, n: 0 }, CROWD = 20;
  function spotAnswer(p) {
    if (p.cell === 'boiled' || p.cell === 'onion' || p.bright <= 0) return 'none';
    return cached(spotRuns, keyOf(p.x1, p.z1, p.x2, p.z2, p.bright, p.nm), () => {
      if (spotSource(p, 1).net + spotSource(p, 2).net <= 0) return 'none';
      const B = bactRun(Object.assign({}, p, { rainbow: false }), 18, 300), a = B.near1, b = B.near2;
      const s1 = spotSource(p, 1).net, s2 = spotSource(p, 2).net, near = Math.hypot(p.x1 - p.x2, p.z1 - p.z2) < 12;
      if (near) return a + b < CROWD ? 'none' : s2 < 0.25 * s1 ? 'one' : s1 < 0.25 * s2 ? 'two' : Math.min(s1, s2) >= 0.8 * Math.max(s1, s2) ? 'both' : 'more';      // one crowd: whose oxygen is it?
      if (Math.max(a, b) < CROWD) return 'none'; if (s2 < 0.25 * s1) return 'one'; if (s1 < 0.25 * s2) return 'two';                                                       // one of them makes nearly all the oxygen
      if (Math.min(a, b) >= 0.79 * Math.max(a, b) || Math.abs(a - b) <= Math.sqrt(a + b)) return 'both';      // about as many at each: within about a fifth, or no further apart than chance puts them (20 and 17)
      if (Math.min(a, b) < CROWD) return a > b ? 'one' : 'two';                                                                                                      // both make some, but only one has a crowd
      return 'more';
    });
  }
  const SPOT0 = { x1: -30, z1: 0, x2: 32.5, z2: 0, bright: 60, nm: 680, cell: 'living', rainbow: false };           // spot 1 full on the near ribbon; spot 2 in the middle of a gap that is clear of near and far turns

  /* ============================================================
     3 · ATOMS — 6 CO2 + 6 H2O → C6H12O6 + 6 O2, counted. Masses in the whole units of school (C 12, H 1, O 16)
     ============================================================ */
  const AMU = { C: 12, H: 1, O: 16 }, SUGAR = { C: 6, H: 12, O: 6 };
  const massOf = a => a.C * AMU.C + a.H * AMU.H + a.O * AMU.O;
  /* the light splits only as many molecules as the sugars need, or all there are if there are too few.
     tag 'water' or 'co2': that oxygen is red. Then 12 waters are loaded per sugar and 6 new ones come back, as in the leaf:
     Ruben, Randall, Kamen & Hyde (1941), JACS 63:877: water 0.85 % heavy, CO2 source 0.41-0.61 %, oxygen given off 0.84-0.86 %
     (their table as reprinted by Calvin & Bassham, UCRL-1861, 1952) */
  function atomsOf(p) {
    const tag = p.tag === 'water' || p.tag === 'co2' ? p.tag : 'none', t = tag !== 'none', a = t ? 6 : Math.max(0, Math.round(p.co2)), b = t ? 12 : Math.max(0, Math.round(p.water)), per = t ? 12 : 6;
    const inn = { C: a, H: 2 * b, O: 2 * a + b }, sugars = Math.min(Math.floor(a / 6), Math.floor(b / per)), goal = Math.max(1, sugars);
    const useC = Math.min(a, 6 * goal), useW = Math.min(b, per * goal), split = { C: useC, H: 2 * useW, O: 2 * useC + useW };
    const frame = sugars ? { C: 6, H: 12, O: 6 } : { C: Math.min(6, split.C), H: Math.min(12, split.H), O: Math.min(6, split.O) };       // how far the (last) sugar frame fills
    const gap = { C: 6 - frame.C, H: 12 - frame.H, O: 6 - frame.O }, short = ['C', 'H', 'O'].filter(k => gap[k] > 0), done = sugars > 0;
    const inSugar = done ? { C: 6 * sugars, H: 12 * sugars, O: 6 * sugars } : frame, waterBack = t ? 6 * sugars : 0;
    const spare = split.O - inSugar.O - waterBack, o2 = Math.floor(spare / 2);              // oxygen atoms that no frame needs pair up
    const loose = { C: split.C - inSugar.C, H: split.H - inSugar.H - 2 * waterBack, O: spare - 2 * o2 }, left = { co2: a - useC, water: b - useW };
    const add = { co2: Math.max(0, 6 - a), water: Math.max(0, 6 - b) };                 // what one whole sugar still needs
    const massIn = 44 * a + 18 * b, massOut = massOf(inSugar) + 32 * o2 + 18 * waterBack + massOf(loose) + 44 * left.co2 + 18 * left.water;
    const out = {}; for (const k of ['C', 'H', 'O']) out[k] = inSugar[k] + loose[k] + (k === 'C' ? left.co2 : k === 'H' ? 2 * left.water + 2 * waterBack : 2 * o2 + 2 * left.co2 + left.water + waterBack);
    const red = tag === 'water' ? { in: 12, gas: 12, sugar: 0, water: 0 } : tag === 'co2' ? { in: 12, gas: 0, sugar: 6, water: 6 } : null;   // all the red oxygen of the water goes to the gas
    return { co2: a, water: b, in: inn, out, sugars, done, o2, frame, gap, short, add, loose, left, waterBack, split, red, mass: { co2: 44 * a, water: 18 * b, in: massIn, sugar: massOf(inSugar), o2: 32 * o2, waterBack: 18 * waterBack, other: massOf(loose) + 44 * left.co2 + 18 * left.water, out: massOut } };
  }
  function atomsAnswer(p) { if (p.tag === 'water' || p.tag === 'co2') return 'enough'; const c = Math.round(p.co2) < 6, w = Math.round(p.water) < 6; return c && w ? 'both' : c ? 'co2' : w ? 'water' : 'enough'; }

  /* ============================================================
     4 · INSIDE A LEAF — pore 0-10 µm, a straight line from pore width to gas flow (simplification stated on the sheet)
     Outside air: at the leaf's own temperature and 40 % damp, a dry summer afternoon (assumption).
     ============================================================ */
  const FULLSUN = 2000, HAND = 0.01, DAMP = 0.4;               // µmol/m²/s; m² of a hand-sized leaf
  const poreG = w => 0.003 + 0.03 * clamp(w, 0, 10);            // mol/m²/s of water vapour: 0.30 wide open
  const satP = T => 0.61121 * Math.exp((18.678 - T / 234.5) * (T / (257.14 + T)));           // kPa, Buck
  const MGH = 1e-6 * HAND * 3600 / 6 * M_SUG * 1000;            // 1.08: mg of sugar an hour from 100 cm² for 1 µmol/m²/s
  const caOf = p => Math.max(0, p.ca == null ? 0.04 : p.ca) * 1e4;
  function leafNow(p) {
    const gs = poreG(p.pore), I = FULLSUN * clamp(p.sun, 0, 100) / 100, ca = caOf(p), T = p.T == null ? 25 : p.T, at = (i, c, t) => leaf({ ca: c, I: i, T: t, gs }).A;
    const L = leaf({ ca, I, T, gs }), g = 1 / (1 / gs + 1 / LEAF.gb), E = g * satP(T) * (1 - DAMP) / 101.325;      // mol/m²/s of water
    /* which one, raised by a tenth (never by less than a hundredth of its scale), helps most */
    const up = { light: at(I + Math.max(I * 0.1, 0.01 * FULLSUN), ca, T) - L.A, co2: at(I, ca + Math.max(ca * 0.1, 10), T) - L.A, heat: at(I, ca, T + Math.max(T * 0.1, 0.4)) - L.A };
    const cool = at(I, ca, T - Math.max(T * 0.1, 0.4)) - L.A, k = up.light >= up.co2 && up.light >= up.heat ? 'light' : up.co2 >= up.heat ? 'co2' : 'heat', worth = 0.01 * Math.max(1, Math.abs(L.A));
    return { sugar: L.A * MGH, gross: L.gross * MGH, water: E * HAND * 3600 * M_H2O, ciPct: L.ci / 1e4, short: up[k] > worth ? k : 'none', tooHot: cool > worth && cool > up[k], gain: up, A: L.A, E, gs, I, ci: L.ci };
  }
  /* the question: the Sun made twice as bright. null: it cannot be asked (dark, or already at full sun).
     leafAsk 'ratio', or 'change' when the leaf now makes nothing or less (then twice/faster/same/slower is judged on mg an hour) */
  const leafAsk = p => p.sun >= 100 || p.sun <= 0 ? null : leafNow(p).A <= 1e-9 ? 'change' : 'ratio';
  function leafAnswer(p) {
    const q = leafAsk(p); if (!q) return null;
    const a = leafNow(p).sugar, b = leafNow(Object.assign({}, p, { sun: Math.min(100, 2 * p.sun) })).sugar;
    if (q === 'change') return b - a > 0.2 ? 'faster' : b - a < -0.2 ? 'slower' : 'same';
    const r = b / a; return r >= 1.75 ? 'twice' : r > 1.05 ? 'faster' : r >= 0.95 ? 'same' : 'slower';
  }

  /* ============================================================
     5 · THE WILLOW — van Helmont, Ortus medicinae (1648), in Chandler's English (1662): a stem of 5 lb in 200 lb of dried
     earth; after five years 169 lb and about 3 oz; the earth dried again, "wanting about two ounces"; the leaves of four
     autumns not weighed; a tinned iron cover with holes. Only those numbers are real: everything between is an ESTIMATE.
     Year 0 is early October: so four leaf falls come before the weighing, and the fifth summer's leaves are still on.
     ============================================================ */
  const LB = 0.45359237, TREE = { m0: 5 * LB, m5: (169 + 3 / 16) * LB, soil: 200 * LB, lost: 2 / 16 * LB };        // kg: 2.268, 76.74, 90.72, 0.057
  const WIL = { tap: 60, dry: 0.5, eff: 6, leafShare: 0.12, dust: 0.02, bound: 17, airDry: 1.5, store: 14, half: 8, evapC: 1, evapO: 2.5, need: 2, dem: 0 };
  /* dry: half of fresh willow is water. eff: g of dry tree for each litre drawn up: willows reach 1.4-6.3 (Lindroth & Cienciala 1996;
     Martin & Stephens 2005). leafShare: leaves as a share of the wood. dust kg/year through an open top. bound, store: litres the soil
     holds too tightly for roots (it dries off slowly, down to airDry, when nothing is poured), and litres it can give: a heavy loam. evap litres/week, covered and open. need: litres/week that keep a cut stem alive */
  WIL.dem = 11.201916;                                          // litres/week a tree of 1 kg would draw in summer (∝ mass^0.75): set so that the default tap ends on 169 lb 3 oz
  const willowLeaf = t => { const f = t - Math.floor(t); return f >= 0.5 ? clamp((f - 0.5) / 0.1, 0, 1) : t >= 1 && f < 0.08 ? 1 - f / 0.08 : 0; };
  const WK = 52, WSUB = 14, willowMem = { m: {}, n: 0 };
  function willowPath(tap, cover) {                             // the five years in half-days; one row a week is kept
    return cached(willowMem, keyOf(tap, cover), () => {
      const h = 1 / WSUB, P = []; let M = TREE.m0, S = WIL.store, alive = true, bad = 0, lit = 0, tr = 0, ev = 0, over = 0, fall = 0, died = null, wet = 1, hold = WIL.bound;
      for (let i = 0; i <= 5 * WK * WSUB; i++) {
        const t = i / (WK * WSUB);
        if (i % WSUB === 0) P.push({ t, M, S, hold, alive, lit, tr, ev, over, fall, wet, died });
        const f = t - Math.floor(t), grow = alive && f >= 0.5 ? clamp((f - 0.5) / 0.1, 0.2, 1) : 0;
        S += tap * h; lit += tap * h;
        const e = Math.min(S, (cover ? WIL.evapC : WIL.evapO) * h); S -= e; ev += e;
        if (S <= 0 && tap < 0.5) { const d = Math.min(hold - WIL.airDry, 0.2 * h); hold -= d; ev += d; }
        const T = S * (1 - Math.exp(-WIL.dem * grow * Math.pow(M, 0.75) * h / (S + WIL.half))); S -= T; tr += T;       // the drier the soil, the less a root can draw
        if (S > WIL.store) { over += S - WIL.store; S = WIL.store; }              // the rest is lost: it dries off or runs over the rim
        if (alive) {
          M += T * WIL.eff / 1000 / WIL.dry / (1 + WIL.leafShare * 0.9);          // most of each summer's leaves are made anew
          bad = grow > 0 && T < WIL.need * h * 0.95 * grow ? bad + h : Math.max(0, bad - 2 * h);
          if (bad > 5) { alive = false; died = t; }                                // five dry weeks in leaf
        } else wet = Math.max(0.15, wet - h / 30);                              // a dead tree dries out
        if (alive && t >= 0.99 && f < 0.08) fall += WIL.leafShare * M * h / (0.08 * WK);
      }
      return P;
    });
  }
  function willowAt(p, year) {
    const P = willowPath(Math.max(0, p.tap), p.cover !== false), u = clamp(year == null ? p.years : year, 0, 5) * WK, i = Math.min(P.length - 2, Math.floor(u)), f = u - i, a = P[i], b = P[i + 1], mix = k => a[k] + (b[k] - a[k]) * f;
    const t = u / WK, M = mix('M'), alive = f > 0.5 ? b.alive : a.alive, wet = mix('wet'), leafOn = alive ? willowLeaf(t) : 0, woodDry = M * WIL.dry;
    /* the last leaves are part of the tree; the calibration counts them */
    const dryMass = woodDry * (1 + WIL.leafShare * leafOn), fresh = woodDry * (1 + (1 / WIL.dry - 1) * wet) + M * WIL.leafShare * leafOn;
    const gain = M - TREE.m0, dust = p.cover === false ? WIL.dust * t : 0, taken = TREE.lost * gain / WILGAIN, soilDry = TREE.soil - taken + dust, soilWater = mix('hold') + mix('S');
    const grown = Math.pow(M / TREE.m0, 0.235), height = 1.5 * grown, stem = M * (0.95 - 0.4 * clamp((M / TREE.m0 - 1) / 10, 0, 1));
    return { year: t, fresh, dryMass, weighed: p.weigh === 'dried' ? dryMass : fresh, soilDry, soilWater, soilWeighed: p.dry === false ? soilDry + soilWater : soilDry, soilChange: (p.dry === false ? soilDry + soilWater : soilDry) - TREE.soil,
      taken, dust, litres: mix('lit'), drawn: mix('tr'), evap: mix('ev'), over: mix('over'), store: mix('S'), fallen: mix('fall'), alive, died: b.died, height, radius: Math.sqrt(stem / (Math.PI * height * 0.5 * 850)), leaf: leafOn, rootShare: 0.02 + 0.23 * clamp((M / TREE.m0 - 1) / 10, 0, 1), gain: fresh - TREE.m0 };
  }
  const WILGAIN = TREE.m5 / (1 + WIL.leafShare) - TREE.m0;       // kg of wood put on in the real five years, with the last leaves taken off
  function willowAnswer(p) {                                    // the soil will have lost: 'all' about as much as the tree gained, 'half', 'little' under 1 kg, 'none' nothing, or heavier
    const w = willowAt(p, p.years), loss = -w.soilChange;
    if (loss < 0.0005) return 'none';                           // half a gram: no balance of the time could tell
    if (loss < 1) return 'little';
    return loss > 0.75 * w.gain ? 'all' : 'half';
  }

  /* ============================================================
     6 · THE FAIR TEST — two seedlings in glass chambers, air flowing through, the roots sealed off from it
     The leaf above, leaf area from mass, leaves that shade each other, and a carbon account for every gram.
     ESTIMATES: a typical fast seedling (specific leaf area, leaf share, crown size), 0.2 g to about 10 g dry in 28 days.
     In thin air leaves open their pores more and grow thinner: +60 % and +17 % at half of normal CO2, the means of Temme et al.
     (2013), Ecology and Evolution (a review of 54 species), who also give the test of the result: 47 ± 6 % less dry mass, from 25 of them.
     ============================================================ */
  const GROW = { dry0: 0.2, carbon: 0.42, T: 24, I: 400, day: 16, k: 0.7, crown: 0.0305, sla: 0.028, leafShare: 0.5, gs: 0.25, rm: 0.012, rg: 0.2, reserve: 0.3, ash0: 0.1, ashMin: 0.03, ash: 0.085 };
  const ROOTS = { soil: { f: 1, feed: true, water: true }, minerals: { f: 0.985, feed: true, water: true }, plain: { f: 1, feed: false, water: true }, dry: { f: 0.1, feed: true, water: false } };
  const plantA = p => ({ co2: 100, root: 'soil', light: true }), plantB = p => ({ co2: p.co2B, root: p.root, light: p.light !== false });
  function plantStart() { const c = GROW.dry0 * GROW.carbon; return { dry: GROW.dry0, carbonIn: 0, carbonOut: 0, carbonInPlant: c, peak: c, minerals: GROW.dry0 * GROW.ash0, net: 0, gain: 0, alive: true, height: 0, leafArea: 0 }; }
  function plantRate(P, c) {                                    // g of carbon a day: { up through the leaves in the light, back given off }
    const dry = P.carbonInPlant / GROW.carbon, root = ROOTS[c.root] || ROOTS.soil, ca = FRESH * c.co2 / 100, thin = 400 / clamp(ca, 100, 1000);
    const area = dry * GROW.leafShare * GROW.sla * Math.pow(thin, 0.23), lai = area / GROW.crown, gs = root.water ? GROW.gs * Math.pow(thin, 0.68) : 0.003;
    const fed = root.feed ? 1 : clamp((P.minerals / dry - GROW.ashMin) / (0.6 * GROW.ash0 - GROW.ashMin), 0, 1);        // plain water: the seedling must share out the minerals it was born with
    let A = 0;                                                  // mean over the leaves, top to bottom (three-point Gauss)
    const xs = [0.1127, 0.5, 0.8873], ws = [5 / 18, 8 / 18, 5 / 18];
    for (let i = 0; i < 3; i++) A += ws[i] * leaf({ ca, I: c.light ? GROW.I * Math.exp(-GROW.k * lai * xs[i]) : 0, T: GROW.T, gs, f: root.f * (0.05 + 0.95 * fed) }).A;
    const Rd = leafKin(GROW.T).Rd, live = clamp((P.carbonInPlant / P.peak - (1 - GROW.reserve)) / 0.1, 0, 1);            // a starving plant can burn about 30 % of itself, then it stops
    const C = area * 3600 * 1e-6 * 12.011, up = A > 0 ? A * GROW.day * C : 0;
    let back = (Rd * (24 - GROW.day) + (A < 0 ? -A * GROW.day : 0)) * C + GROW.rm * P.carbonInPlant * (1 - GROW.leafShare);
    if (up < back) back = up + (back - up) * live; else back += GROW.rg * (up - back);                  // building new plant costs a fifth of what is spare
    return { up, back, area, lai, live };
  }
  function plantLook(P, c) { const r = plantRate(P, c); P.dry = P.carbonInPlant / GROW.carbon; P.gain = P.dry - GROW.dry0; P.net = P.carbonIn - P.carbonOut; P.leafArea = r.area; P.height = 0.05 + 0.40 * Math.pow(Math.max(0, P.peak / GROW.carbon - 0.15) / 10, 0.45); P.live = r.live; P.alive = r.live > 0.1; return P; }
  function plantGo(P, c, h) {
    const a = plantRate(P, c), mid = Object.assign({}, P); mid.carbonInPlant += (a.up - a.back) * h / 2; mid.peak = Math.max(P.peak, mid.carbonInPlant);
    const r = plantRate(mid, c), d = (r.up - r.back) * h, root = ROOTS[c.root] || ROOTS.soil;
    P.carbonIn += r.up * h; P.carbonOut += r.back * h; P.carbonInPlant += d; P.peak = Math.max(P.peak, P.carbonInPlant);
    if (root.feed && root.water && d > 0) P.minerals += d / GROW.carbon * GROW.ash;
  }
  function fairStart(p) { return { t: 0, A: plantLook(plantStart(), plantA(p)), B: plantLook(plantStart(), plantB(p)) }; }
  function fairStep(F, p, dtDays) {                             // stops at p.days
    let left = Math.min(dtDays, Math.max(0, p.days - F.t)); const a = plantA(p), b = plantB(p);
    while (left > 1e-9) { const h = Math.min(left, 0.1); plantGo(F.A, a, h); plantGo(F.B, b, h); F.t += h; left -= h; }
    plantLook(F.A, a); plantLook(F.B, b);
    return F;
  }
  function fairRun(p) { const F = fairStart(p); fairStep(F, p, p.days); return F; }
  const fairMem = { m: {}, n: 0 };
  const fairEnd = p => cached(fairMem, keyOf(p.co2B, p.root, p.light !== false, p.days), () => fairRun(p));
  function fairAnswer(p) { const F = fairEnd(p), r = F.B.gain / F.A.gain; return r > 1.15 ? 'more' : r >= 0.85 ? 'same' : r >= 0.15 ? 'less' : 'none'; }
  /* what B was given that A was not */
  const changesOf = r => { const c = []; if (Math.abs(r.co2B - 100) > 5) c.push('co2'); if (r.root === 'dry') c.push('water'); else if (r.root === 'minerals' || r.root === 'plain') c.push('soil'); if (r.root === 'plain') c.push('minerals'); if (r.light === false) c.push('light'); return c; };
  const logOf = p => { const F = fairEnd(p); return { co2B: p.co2B, root: p.root, light: p.light !== false, days: p.days, gainA: F.A.gain, gainB: F.B.gain }; };
  /* The verdicts. Every finished run puts two plants on the table, A and B. A cause is shown only by two plants that differ in
     that one thing and nothing else (they need not come from the same run), one of which grew well. Statuses:
     'ruled' the runs rule the claim out · 'cant' they cannot tell yet · 'supported'. missing: the run that would settle it next. */
  function verdicts(runs) {
    const T = [], L = runs || [];
    L.forEach((r, i) => { T.push({ co2: 100, root: 'soil', light: true, days: r.days, gain: r.gainA, run: i }); T.push({ co2: Math.abs(r.co2B - 100) <= 5 ? 100 : r.co2B, root: r.root, light: r.light !== false, days: r.days, gain: r.gainB, run: i }); });
    const pair = (good, bad) => { for (const g of T) if (good(g) && g.gain > 2 * GROW.dry0 * 0.9) for (const b of T) if (bad(b, g) && b.days === g.days && b.light === g.light && b.gain < 0.15 * g.gain) return [g.run, b.run]; return null; };
    const co2 = pair(g => g.co2 >= 50 && g.root !== 'dry', (b, g) => b.co2 < g.co2 && b.root === g.root);          // same roots, same light: only the CO2 was taken away, and nothing grew
    const wat = pair(g => g.co2 >= 50 && g.root !== 'dry', (b, g) => b.root === 'dry' && g.root === 'soil' && b.co2 === g.co2);       // only the water was taken away
    let soil = null; for (const b of T) if ((b.root === 'minerals' || b.root === 'plain') && b.gain > 2 * GROW.dry0 && b.gain >= 0.5 * L[b.run].gainA) { soil = [b.run]; break; }            // it grew well with no soil at all, whatever else was changed
    const need = { air: { co2B: 0, root: 'soil', light: true }, water: { co2B: 100, root: 'dry', light: true }, soil: { co2B: 100, root: 'minerals', light: true } };
    const mixed = L.map((r, i) => i).filter(i => changesOf(L[i]).filter(k => k !== 'minerals').length > 1), miss = !co2 ? need.air : !wat ? need.water : !soil ? need.soil : null;
    return {
      soil: { status: soil ? 'ruled' : 'cant', runs: soil || [], missing: soil ? null : need.soil },
      water: { status: co2 ? 'ruled' : 'cant', runs: co2 || [], missing: co2 ? null : need.air },
      air: { status: co2 && wat && soil ? 'supported' : 'cant', runs: [].concat(co2 || [], wat || [], soil || []).filter((v, i, a) => a.indexOf(v) === i), missing: miss, have: { co2: !!co2, water: !!wat, soil: !!soil } },
      every: { status: 'cant', runs: [], missing: null },         // one kind of plant can never speak for all
      mixed                                                     // runs that changed two things at once
    };
  }

  const MODEL = { leaf, LEAF, roomStart, roomStep, roomRun, roomAnswer, roomNeed, roomEnd, ROOM,
    ribbonAt, ribbonHits, spotSource, sourcesOf, o2At, probeAt, bactStart, bactStep, bactRun, bactCount, bactBands, spotAnswer, rainAnswer, tooDim, workAbs, odOf, useOf, nmAt, erfc, SPOT0, CELL, THREAD, SLIDE, BACT, GAS,
    atomsOf, atomsAnswer, poreG, leafNow, leafAsk, leafAnswer, satP, willowAt, willowAnswer, willowLeaf, TREE, WIL,
    fairStart, fairStep, fairRun, fairEnd, fairAnswer, changesOf, logOf, verdicts, GROW };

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
  const kit = () => window.KITMS, A3 = () => window.A3_7C, BG = '#0A0F17';
  const lerp = (a, b, t) => a + (b - a) * t, ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const CO2 = '#FF9E45', O2 = '#58B9FF', WAT = '#3F8FD8', SUG = '#F6E9C8';
  const f0 = v => (+v).toLocaleString('en', { maximumFractionDigits: 0 }), fx = (v, d) => (+v).toLocaleString('en', { maximumFractionDigits: d, minimumFractionDigits: d });
  const hourSay = h => { const m = Math.round(h * 60), H = Math.floor(m / 60); return H < 1 ? m + ' min' : H >= 24 ? '24 hours' : H + ' h ' + String(m % 60).padStart(2, '0') + ' min'; };
  /* the light spot is seen as in a microscope: straight down the path of the light, from far off and nearly without perspective, so that what lies
     inside the ring is what the light passes through (at a tilt the ring could look green over a clear part, and clear over the ribbon) */
  const DOWN = 0.03, METERZ = 0.66, METERTURN = 0.55;                            // seen from above the two meters stand on posts, clear of the bacteria; the posts sink as the view is turned to the side, so as not to hide the crowd
  const VIEW = { room: [-1.45, 0.20], spot: [-1.565, 1.55], rainbow: [-1.54, 1.02], atoms: [-1.55, 0.14], leaf: [-1.53, 0.34], willow: [-1.53, 0.09], fair: [-1.50, 0.14] };
  function setup(S) {
    const p = S.p, view = p.setup + (p.setup === 'spot' && p.rainbow ? ' rainbow' : p.setup === 'atoms' && (p.tag !== 'none' || p.co2 >= 12 && p.water >= 12) ? ' wide' : ''), first = !S.cam || S.camFor !== view && !S.grab;
    if (first) { const down = view === 'spot', H = VIEW[view === 'spot rainbow' ? 'rainbow' : p.setup]; S.cam = Camera({ theta: H[0], phi: H[1], dist: 1, target: [0, 0, 0.1], fov: down ? DOWN : 0.72 }); S.camFor = view; const big = { room: [2, 16], spot: [0.8, 9], atoms: [0.3, 3], leaf: [0.9, 8], willow: [2.5, 22], fair: [0.5, 5] }[p.setup]; const far = down ? 0.72 / DOWN : 1; S.cam.minDist = big[0] * far; S.cam.maxDist = big[1] * far; }
    S.fz = null; S.do = false; S.ta = 0; S.hist = []; S.hT = 0; S.oT = 0; S.over = false;
    S.held = -1; if (p.setup === 'room') { S.r = roomStart(p); S.door = 0; }
    if (p.setup === 'spot') { S.b = bactStart(p, NB); S.on = 0; S.bt = 0; S.bn = 0; S.nk = ''; S.n1 = S.n2 = 0; S.fk = ''; }
    if (p.setup === 'atoms') { S.A = atomsStart(p); S.apart = 0; S.restT = 0; S.idle = 0; S.manual = 0; S.held = -1; S.auto = 0; S.beam = 0; }
    if (p.setup === 'leaf') { S.tw = 0; S.pull = false; S.idle = 0; S.since = 0; S.cause = S.kk = S.sunFree = null; S.grain = 0; S.r0 = null; S.fluxPh = 0; S.pk = p.pore; }
    if (p.setup === 'willow') { S.yr = 0; S.ph = 0; S.sw = 0; S.tp = 0; S.wt = 0; S.idle = 0; S.treeKg = S.soilKg = null; }
    if (p.setup === 'fair') { S.f = fairStart(p); S.dry = 0; S.log = S.log || []; S.cardOpen = null; }
  }
  const roomCond = p => 'room' + [p.lamp, p.hours, p.watered, p.person].join(), fairCond = p => 'fair' + [p.root, p.light, p.days].join();
  const put = (S, row, every) => { if (!S.hist.length || S.ta - S.hT >= every) { S.hT = S.ta; S.hist.push(row); } };
  const DAY = 20, NB = 300, GROWT = 10, FAIR = 20;             // seconds of watching: a day in the room, five years of willow, the whole of the fair test
  function step(S, dt) { tick(S, dt); if (S.over) S.oT += dt; if (S.over && !S.fz) { const P = PREDICT[S.p.setup]; if (P && P.raw.done(S)) S.fz = Object.assign({ k: S.p.setup }, snap(P.raw, S), { why: P.raw.why(S) }); } }
  function tick(S, dt) {
    const p = S.p; S.ta += dt;
    if (p.setup === 'room') {
      const R = S.r; if (!S.over) { const h = Math.min(24 - R.t, dt * 24 / DAY); if (R.t < 24 - 1e-9 && R.open == null) roomStep(R, p, h); if (R.open != null || R.t >= 24 - 1e-6) S.over = true; put(S, [R.t, R.co2pct, R.o2pct], S.over ? 0 : 0.2); if (S.over) note(S, roomCond(p), p.leaf, R.co2pct); }
      S.door = clamp(S.door + (R.open != null ? dt / 1.2 : -dt), 0, 1);
    } else if (p.setup === 'spot') {
      if (S.ta > 1.5) { S.on += dt; S.bt = (S.bt || 0) + dt; while (S.bt > 0.05 - 1e-9) { S.bt -= 0.05; bactStep(S.b, p, 0.05); S.bn = (S.bn || 0) + 1; } } { const k = keyOf(p.x1, p.z1, p.x2, p.z2, p.bright, p.nm, p.cell); if (S.nk !== k || !S.over) { S.n1 = S.b.near1; S.n2 = S.b.near2; if (!S.over) S.nk = k; } } put(S, [S.ta, S.n1, S.n2], 0.3); if (S.bn >= SPOTT * 20) S.over = true;
    } else if (p.setup === 'atoms') atomsStep(S, dt);
    else if (p.setup === 'leaf') {
      if (S.r0 == null) S.r0 = leafNow(eff(S)).sugar; if (S.ta > 5 && S.tw < 1 && p.sun > 0) { if (S.pull) S.idle = 0; else { S.idle += dt; if (S.do || S.idle > 14 || S.tw > 0.02 && S.idle > 3) S.tw = Math.min(1, S.tw + dt / 1.6); } } if (p.sun <= 0 && S.ta > 8) S.tw = 1;
      const e = eff(S), L = leafNow(e); S.pk += (p.pore - S.pk) * Math.min(1, dt * 4); S.grain = clamp(S.grain + Math.max(0, L.sugar) / 20 * dt / 18, 0, 1); S.fluxPh += dt; if (S.tw >= 1) { S.since += dt; if (S.since > 5) S.over = true; }
      if (S.over) { const K = { pore: p.pore, ca: p.ca, T: p.T, sun: e.sun }; if (S.kk) Object.keys(K).forEach(k => { if (Math.abs(K[k] - S.kk[k]) > 1e-9) { if (!S.cause || S.cause.k !== k) S.cause = { k, v0: S.kk[k], r0: S.sugar }; } }); S.kk = K; note(S, 'leaf' + p.graph + others(e, p.graph), e[p.graph], L.sugar); } S.sugar = L.sugar; put(S, [S.ta, L.sugar, L.water], 0.2); if (S.hist.length > 700) S.hist.splice(0, 100);
    } else if (p.setup === 'willow') willowStep(S, dt);
    else {
      const F = S.f; if (F.t < p.days - 1e-9) { fairStep(F, p, Math.min(p.days - F.t, dt * p.days / FAIR)); put(S, [F.t, F.A.dry, F.B.dry], 0.2); } else { S.dry = Math.min(1, S.dry + dt / 2.5); if (S.dry >= 1 && !S.over) { S.over = true; S.hist.push([F.t, F.A.dry, F.B.dry]); note(S, fairCond(p), p.co2B, Math.max(0, F.B.gain)); logRun(S); p.check = false; } }
    }
  }
  /* the student's own runs, for the second graphs: a whole curve is drawn only after three of them, or when it is asked for */
  function note(S, key, x, y) { const R = S.runs = S.runs || {}, a = R[key] = R[key] || []; const i = a.findIndex(q => Math.abs(q[0] - x) < 1e-9); if (i >= 0) a[i][1] = y; else a.push([x, y]); if (a.length > 40) a.shift(); }
  const ownRuns = (S, key) => (S.runs && S.runs[key]) || [];
  /* ---------- the atom builder: what every atom is doing ---------- */
  const KA = 0.037, AZ = 0.170, FR = { x: 0.170, z: 0.325 };              // metres to the ångström; the middle of the sugar's frame
  const chair = v => { const a = 1.05, y = v[1] * Math.cos(a) - v[2] * Math.sin(a), z = v[1] * Math.sin(a) + v[2] * Math.cos(a); return [v[0] * KA, y * KA, z * KA]; };   // the ring turned to face the student
  function molAt(name, at, turn) { return MOLS[name].atoms.map(a => { const c = Math.cos(turn || 0), s = Math.sin(turn || 0), v = name === 'glucose' ? chair([a[1], a[2], a[3]]) : [(a[1] * c - a[3] * s) * KA, a[2] * KA, (a[1] * s + a[3] * c) * KA]; return [a[0], at[0] + v[0], at[1] + v[1], at[2] + v[2]]; }); }
  const waterIn = p => atomsOf(p).water, co2In = p => atomsOf(p).co2, shortOf = p => { const a = atomsOf(p).add; return [a.co2 ? 'carbon dioxide' : null, a.water ? 'water' : null].filter(Boolean); };
  function atomsStart(p) {
    const Q = [], A = atomsOf(p), nw = A.water, nc = A.co2, uc = nc - A.left.co2, uw = nw - A.left.water;
    for (let i = 0; i < nc; i++) { const at = [-0.625 + (i % 3) * 0.112, 0, AZ + Math.floor(i / 3) * 0.090]; molAt('CO2', at, 0.80 + 0.12 * Math.sin(i * 2.1)).forEach((a, k) => Q.push({ el: a[0], src: 'co2', m: i, k, whole: i >= uc, home: [a[1], a[2], a[3]] })); }
    for (let i = 0; i < nw; i++) { const at = [-0.265 + (i % 3) * 0.080, 0, AZ + Math.floor(i / 3) * 0.090]; molAt('H2O', at, Math.sin(i * 1.7) * 0.6).forEach((a, k) => Q.push({ el: a[0], src: 'water', m: 100 + i, k, whole: i >= uw, home: [a[1], a[2], a[3]] })); }
    const cnt = { C: 0, O: 0, H: 0 }; ['C', 'O', 'H'].forEach(e => { let r = 0; Q.filter(q => q.el === e && !q.whole).forEach(q => { const col = { C: 0, O: 1, H: 2 }[e], w = { C: 3, O: 5, H: 5 }[e], x0 = { C: -0.665, O: -0.510, H: -0.255 }[e], sp = { C: 0.045, O: 0.045, H: 0.040 }[e]; q.tray = [x0 + (r % w) * sp, 0.01 * Math.sin(r * 2 + col), AZ - 0.012 + Math.floor(r / w) * sp * 1.12]; r++; }); cnt[e] = A.in[e]; });
    Q.forEach(q => { q.x = q.home.slice(); q.slot = -1; });
    // the empty places: the sugar first, then the oxygen gas, then (tagged water) the new water
    const F = [], nS = Math.max(1, A.sugars); for (let s = 0; s < nS; s++) molAt('glucose', [nS > 1 ? (s ? 0.420 : 0.145) : FR.x, 0, FR.z], 0).forEach(a => F.push({ el: a[0], at: [a[1], a[2], a[3]], kind: 'sugar', g: 'S' + s }));
    const nO2 = A.o2; for (let i = 0; i < nO2; i++) molAt('O2', [(nS > 1 ? 0.625 : 0.400) + (i % 2) * 0.090, 0, 0.170 + Math.floor(i / 2) * 0.056], 0.3 * Math.sin(i * 1.9)).forEach(a => F.push({ el: a[0], at: [a[1], a[2], a[3]], kind: 'O2', g: 'G' + i }));
    for (let i = 0; i < A.waterBack; i++) molAt('H2O', [0.625 + (i % 2) * 0.092, 0, 0.180 + Math.floor(i / 2) * 0.095], 0).forEach(a => F.push({ el: a[0], at: [a[1], a[2], a[3]], kind: 'water', g: 'W' + i }));
    return { Q, F, cnt, nS, ends: A };
  }
  /* which empty place an atom may fill. Real leaves send the oxygen of the water to the gas, and the oxygen of the CO2 to the sugar and the new water */
  function placeFor(S, q) { const F = S.A.F, tag = S.p.tag !== 'none'; for (let i = 0; i < F.length; i++) { const f = F[i]; if (f.by != null || f.el !== q.el) continue; if (tag && q.el === 'O' && (q.src === 'water') !== (f.kind === 'O2')) continue; return i; } return -1; }
  function seat(S, i, k) { const q = S.A.Q[i]; q.slot = k; q.fly = 0; q.from = q.x.slice(); S.A.F[k].by = i; }
  function atomsStep(S, dt) {
    const p = S.p, A = S.A, t = S.ta, lit = !!p.lampOn; if (!lit && p.tag === 'none' && t > 6) S.over = true; S.beam = clamp(S.beam + (lit && t > 1.2 && !S.over ? dt * 2 : -dt * 2), 0, 1);
    const ap = lit ? ease((t - 2.6) / 2.6) : 0; S.apart = ap;
    A.Q.forEach((q, i) => { if (q.slot >= 0) { q.fly = Math.min(1, q.fly + dt * 2.2); const e = ease(q.fly), g = A.F[q.slot].at; q.x = [0, 1, 2].map(k => lerp(q.from[k], g[k], e) + (k === 1 ? -0.05 * Math.sin(e * Math.PI) : 0)); } else if (q.whole) q.x = q.home; else if (i !== S.held) { const sh = lit && t > 1.6 && ap < 1 ? 0.0035 * Math.min(1, (t - 1.6)) * (1 - ap) : 0, g = [0, 1, 2].map(k => lerp(q.home[k], q.tray[k], ap) + sh * Math.sin(t * 38 + i * 1.7 + k * 2)); q.x = ap >= 1 ? q.x.map((v, k) => v + (g[k] - v) * Math.min(1, dt * 9)) : g; } });
    if (ap < 1) return; if (S.held < 0) S.idle += dt;
    if (S.held < 0 && (S.do || S.idle > 14)) { S.auto += dt; const per = 0.17; while (S.auto >= per) { S.auto -= per; let done = false; for (const e of ['C', 'O', 'H']) { const i = A.Q.findIndex(q => q.slot < 0 && !q.whole && q.el === e && placeFor(S, q) >= 0); if (i >= 0) { seat(S, i, placeFor(S, A.Q[i])); done = true; break; } } if (!done) { S.auto = 0; if (A.Q.every(q => q.slot < 0 || q.fly >= 1)) { S.restT = (S.restT || 0) + 1; if (S.restT > 2) S.over = true; } break; } } }
  }
  const madeNow = S => { const G = {}; S.A.F.forEach(f => { (G[f.g] = G[f.g] || { kind: f.kind, n: 0, full: 0 }).n++; if (f.by != null && S.A.Q[f.by].fly >= 1) G[f.g].full++; }); const c = { sugar: 0, O2: 0, water: 0 }; Object.values(G).forEach(g => { if (g.full === g.n) c[g.kind]++; }); return c; };
  /* ---------- the leaf: the settings that act now; the Sun is doubled once the first reading has been watched ---------- */
  const LK = p => p.sun > 50 ? 0.5 : 2, others = (e, k) => ['sun', 'T', 'ca', 'pore'].filter(q => q !== k).map(q => fx(e[q], 3)).join();      // a bright start is halved, a dim one doubled
  const eff = S => Object.assign({}, S.p, { sun: S.sunFree != null ? S.sunFree : Math.min(100, S.p.sun * (1 + (LK(S.p) - 1) * ease(S.tw || 0))) });
  /* ---------- the willow: grow, weigh the tree, weigh the soil ---------- */
  function willowStep(S, dt) {
    const p = S.p; S.tp += dt;
    if (S.ph === 0) { S.yr = Math.min(p.years, S.yr + dt * 5 / GROWT); const W = willowAt(p, S.yr); put(S, [S.yr, W.fresh, W.soilDry], S.yr >= p.years ? 0 : 0.15); if (S.yr >= p.years - 1e-9) { if (S.tp > 1.2 + p.years * GROWT / 5) { S.ph = 1; S.tp = 0; S.idle = 0; } } return; }
    const W = willowAt(p, p.years), over = () => { if (S.pull) { S.idle = 0; return; } S.idle += dt; if (S.do || S.idle > 14) S.sw = Math.min(1, S.sw + dt / 2.6); }, next = ph => { S.ph = ph; S.tp = 0; S.idle = 0; S.do = false; }, back = () => { S.sw = Math.max(0, S.sw - dt / 1.6); return S.sw <= 0; };
    if (S.ph === 1) { over(); if (S.sw >= 1) next(2); }                                             // the tree, over to the balance
    else if (S.ph === 2) { S.wt = ease(S.tp / 2); if (S.tp > 2) S.treeKg = p.weigh === 'dried' ? W.dryMass : W.fresh; if (S.tp > 3.2) next(3); }
    else if (S.ph === 3) { S.wt = Math.max(0, S.wt - dt * 2); if (back()) next(4); }                 // back; the soil is dug out and bagged
    else if (S.ph === 4) { over(); if (S.sw >= 1) next(5); }
    else if (S.ph === 5) { S.wt = ease(S.tp / 2); if (S.tp > 2) { S.soilKg = W.soilWeighed; S.over = true; } if (S.tp > 5) next(6); }
    else if (S.ph === 6) { S.wt = 0; if (S.tp > 0.6 && back()) next(7); }                            // last: the tree against what the soil lost
    else if (S.ph === 7) { S.sw = Math.min(1, S.sw + dt / 2.6); if (S.sw >= 1) next(8); }
    else if (S.ph === 8) S.wt = ease(S.tp / 1.4);
  }
  const loadKg = (S, W) => (S.ph === 2 ? (S.p.weigh === 'dried' ? W.dryMass : W.fresh) : S.ph === 5 ? W.soilWeighed : 0);
  /* ---------- the fair test: a log of every run the student has finished ---------- */
  function logRun(S) { const p = S.p, F = S.f, r = { co2B: p.co2B, root: p.root, light: p.light, days: p.days, gainA: F.A.gain, gainB: F.B.gain }, k = q => [q.co2B, q.root, q.light, q.days].join(); S.log = S.log.filter(q => k(q) !== k(r)).concat([r]).slice(-6); }

  /* ============================================================
     THE STAGES
     ============================================================ */
  /* where on the plane o + a·u + b·v the pointer is */
  function pick(S, e, o, u, v) { const G = window.GL3, P = (a, b) => G.at(S, [0, 1, 2].map(i => o[i] + a * u[i] + b * v[i])); let a = 0, b = 0; for (let k = 0; k < 5; k++) { const q = P(a, b), h = 0.01, qa = P(a + h, b), qb = P(a, b + h), m = [(qa.x - q.x) / h, (qb.x - q.x) / h, (qa.y - q.y) / h, (qb.y - q.y) / h], D = m[0] * m[3] - m[1] * m[2] || 1e-9, dx = e.x - q.x, dy = e.y - q.y; a += (dx * m[3] - dy * m[1]) / D; b += (dy * m[0] - dx * m[2]) / D; } return [a, b]; }
  function along(S, a, b, e) { const G = window.GL3, p = G.at(S, a), q = G.at(S, b), dx = q.x - p.x, dy = q.y - p.y; return clamp(((e.x - p.x) * dx + (e.y - p.y) * dy) / Math.max(1, dx * dx + dy * dy), 0, 1); }
  /* a button on the stage for a student who would rather watch */
  function pill(g, text) { const x = g.ctx; g._pill = null; const nar = g.w < 640; x.save(); x.font = '600 ' + (nar ? 11 : 12.5) + 'px "IBM Plex Sans",sans-serif'; const w = x.measureText(text).width + 24, h = 26, X = g.w - w - 12, Y = (kit().HDR || 52) + 8; g._pill = { x: X - 4, y: Y - 4, w: w + 8, h: h + 8, t: performance.now() }; x.fillStyle = 'rgba(9,13,23,.86)'; x.strokeStyle = '#FFD36B'; x.lineWidth = 1.4; x.beginPath(); x.roundRect(X, Y, w, h, 13); x.fill(); x.stroke(); x.fillStyle = '#FFE3A0'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, X + w / 2, Y + h / 2 + 0.5); x.restore(); for (let u = 13; u < w; u += 22) g.handle(X + Math.min(u, w - 13), Y + h / 2, 14, 'auto'); }
  /* a printed scale beside a rail */
  const scalePlate = (K, w, h, o, n, max, title, fmt) => { const s = K.screen(w, h, Object.assign({ lit: false, clear: true, px: 1024 }, o)); s.paint('p', (x, W, H) => { x.fillStyle = '#EDE9DF'; x.beginPath(); x.roundRect(0, 0, W, H, H * 0.12); x.fill(); x.fillStyle = '#232B36'; x.textAlign = 'center'; x.textBaseline = 'middle'; const mx = W * 0.05; for (let i = 0; i <= n; i++) { const u = mx + (W - 2 * mx) * i / n; x.fillRect(u - 2.5, 0, 5, H * 0.24); if (i < n) for (let k = 1; k < 5; k++) x.fillRect(u + (W - 2 * mx) / n * k / 5 - 1.2, 0, 2.4, H * 0.14); x.font = '700 ' + H * 0.30 + 'px "IBM Plex Sans",sans-serif'; x.fillText(fmt ? fmt(max * i / n) : String(max * i / n), clamp(u, mx * 0.9, W - mx * 0.9), H * 0.40); } x.font = '600 ' + H * 0.28 + 'px "IBM Plex Sans",sans-serif'; x.fillText(title, W / 2, H * 0.77, W * 0.95); }); return s; };

  /* ---------- 1 · the sealed room ---------- */
  const PLANTS = [[0.35, 0.55, 0, 1]]; for (let i = 0; i < 8; i++) PLANTS.push([1.62 - i * 0.47, 1.20, 0, i]); for (let i = 0; i < 6; i++) PLANTS.push([1.40 - i * 0.47 + (i > 2 ? -0.30 : 0.06), 0.74, 0, i]); for (let i = 0; i < 8; i++) PLANTS.push([1.62 - i * 0.47, 1.22, 1.20, i]); for (let i = 0; i < 4; i++) PLANTS.push([1.70, 0.26 - i * 0.42, 0, i]); for (let i = 0; i < 5; i++) PLANTS.push([1.72, 0.74 - i * 0.44, 1.20, i]); for (let i = 0; i < 4; i++) PLANTS.push([1.18 - i * 0.44, 0.10 + (i % 2) * 0.10, 0, i]); for (let i = 0; i < 4; i++) PLANTS.push([-1.70, 0.74 - i * 0.42, 1.20, i]);
  /* the four columns wait for their names; six name plates lie in front of them, two of which belong nowhere */
  const NAMES = ['CO₂', 'water', 'oxygen', 'sugar', 'light', 'soil'], RIGHT = ['CO₂', 'water', 'oxygen', 'sugar'], colAt = [2.95, -0.95], plateAt = (i, nar) => nar ? [-1.66 + i * 0.60, -3.35, 0.13] : [0.02 + i * 0.63, -3.38, 0.13], colPos = nar => nar ? [1.32, -1.88, 0.94] : [colAt[0], colAt[1], 1];
  const named = p => [p.n1, p.n2, p.n3, p.n4].map((n, i) => n === RIGHT[i] ? n : ''), allNamed = p => named(p).every(Boolean);
  const nameNote = (p, tiny) => tiny ? 'grams' : allNamed(p) ? 'CO₂ + water → oxygen + sugar' : 'drag the names to the columns';
  /* what the board answers to the latest name put on it: i is its column */
  const nameSay = (p, i) => { const n = i == null ? '' : p['n' + (i + 1)]; return !n || n === RIGHT[i] ? '' : n === 'light' ? 'Light has no grams: it is energy, not matter' : n === 'soil' ? 'No soil has gone into the leaves' : (i < 2) !== (RIGHT.indexOf(n) < 2) ? n + ': does it go in, or come out?' : 'Not ' + n + ': match the colour of the dots'; };
  const RAIL = [-1.85, 1.85, -2.22, 0.075], LAMPZ = [0.55, 2.25], DOT = 4;      // one dot of carbon dioxide = 4 g
  function drawRoom(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, R = S.r;
    const sc = G.scene(S, 'room', K => {
      const T = K.T; A.darkFloor(K, 9, { x: 0.5 }); K.box([4.12, 3.12, 0.06], 'wood', { at: [0, 0, 0], m: { color: '#D9C2A4' } }); const F = (a, b) => K.rod(a, b, 0.021, 'aluminium'), C = [[-2, -1.5], [2, -1.5], [2, 1.5], [-2, 1.5]];
      C.forEach((q, i) => { const r = C[(i + 1) % 4]; F([q[0], q[1], 0], [q[0], q[1], 2.5]); F([q[0], q[1], 2.5], [r[0], r[1], 2.5]); F([q[0], q[1], 0.04], [r[0], r[1], 0.04]); });
      const gl = (s, at) => K.box(s, 'glass', { at, bevel: 0, order: 6, m: { opacity: 0.035, userData: { rim: 0.18 } } }); gl([3.0, 0.012, 2.44], [-0.5, -1.5, 1.27]); gl([4, 0.012, 2.44], [0, 1.5, 1.27]); gl([0.012, 3, 2.44], [-2, 0, 1.27]); gl([0.012, 3, 2.44], [2, 0, 1.27]);
      const door = K.group({ at: [1.0, -1.5, 0] }); K.box([0.98, 0.012, 2.36], 'glass', { in: door, at: [0.5, 0, 1.26], bevel: 0, order: 6, m: { opacity: 0.05, userData: { rim: 0.2 } } }); [[0.985, 0], [0.02, 0]].forEach(q => K.rod([q[0], 0, 0.07], [q[0], 0, 2.44], 0.016, 'chrome', { in: door })); [0.08, 2.43].forEach(z => K.rod([0.985, 0, z], [0.02, 0, z], 0.016, 'chrome', { in: door })); K.box([0.03, 0.05, 0.22], 'chrome', { in: door, at: [0.90, -0.03, 1.12] });
      const tubes = [-1.15, 0, 1.15].map(x => { K.box([0.46, 2.4, 0.05], 'aluminium', { at: [x, 0.1, 2.44], cast: false }); return K.plane(0.40, 2.3, new T.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }), { at: [x, 0.1, 2.412], rot: [Math.PI, 0, 0], cast: false }); }), halo = [-1.15, 0, 1.15].map(x => K.glow('#FFF3D0', 1.7, { at: [x, 0.1, 2.36], alpha: 0.35 })), sh = [K.box([3.7, 0.40, 0.03], 'wood', { at: [0, 1.24, 1.185] }), K.box([0.40, 2.5, 0.03], 'wood', { at: [1.76, -0.1, 1.185] }), K.box([0.40, 2.0, 0.03], 'wood', { at: [-1.76, 0.15, 1.185] })];
      const pl = A.housePlants(K, PLANTS, { at: [0, 0, 0.03] }); A.armchair(K, { at: [-1.05, -0.62, 0.03] }); const who = [A.reader(K, { at: [-1.05, -0.62, 0.03] }), A.reader(K, { at: [-1.05, -0.62, 0.03], pose: 'tired' })]; K.lathe([[0, 0], [0.62, 0], [0.64, 0.004], [0.62, 0.008], [0, 0.008]], 'matt', { at: [-0.85, -0.62, 0.03], m: { color: '#7C4A3A', roughness: 1 } });
      // outside: the plant rail, the dimmer, the meters and the four columns
      K.rod([RAIL[0] - 0.08, RAIL[2], RAIL[3]], [RAIL[1] + 0.08, RAIL[2], RAIL[3]], 0.020, 'chrome'); [RAIL[0] - 0.08, RAIL[1] + 0.08].forEach(x => K.box([0.06, 0.08, 0.12], 'castIron', { at: [x, RAIL[2], 0.06] })); scalePlate(K, 3.9 * 1.04, 0.24, { at: [0, RAIL[2] - 0.17, 0.02], rot: [0.45, 0, 0] }, 4, 40, 'square metres of leaves in the room'); const cart = K.group(); K.box([0.15, 0.14, 0.13], 'gloss', { in: cart, at: [0, RAIL[2], RAIL[3] + 0.02], m: { color: '#3E8F45' }, bevel: 0.02 }); const amt = K.screen(1.02, 0.215, { in: cart, at: [0, RAIL[2] - 0.17, 0.10], rot: [0.75, 0, 0], lit: false, clear: true, px: 640 });
      K.rod([-2.30, -1.5, 0], [-2.30, -1.5, 2.42], 0.018, 'chrome'); K.box([0.16, 0.16, 0.03], 'castIron', { at: [-2.30, -1.5, 0.015] }); const knob = K.box([0.13, 0.10, 0.10], 'gloss', { at: [-2.30, -1.5, 1], m: { color: '#E8B23C' }, bevel: 0.015 });
      const m1 = K.meter('CARBON DIOXIDE', { at: [-1.35, -1.84, 0], w: 0.92, h: 0.54 }), m2 = K.meter('OXYGEN', { at: [-0.40, -1.84, 0], w: 0.84, h: 0.50 }), ck = K.meter('CLOCK', { at: [0.48, -1.84, 0], w: 0.78, h: 0.46 }), col = A.columns(K, [{ t: 'CO₂', c: CO2 }, { t: 'water', c: WAT }, { t: 'oxygen', c: O2 }, { t: 'sugar', c: SUG }], 1000, { at: [colAt[0], colAt[1], 0], rot: [0, 0, -0.04], w: 1.5, h: 2.05 }), plates = NAMES.map((n, i) => { const q = K.group({ at: plateAt(i) }); K.box([0.295, 0.19, 0.025], 'plastic', { in: q, rot: [0.9, 0, 0], m: { color: '#2F6D45' }, bevel: 0.008 }); const t = K.screen(0.28, 0.175, { in: q, at: [0, -0.0112, 0.0092], rot: [0.9, 0, 0], lit: false, px: 256 }); t.paint(n, (x, W, H) => { x.fillStyle = '#F4EFE3'; x.fillRect(0, 0, W, H); x.fillStyle = '#1E2733'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * 0.46 + 'px "IBM Plex Sans",sans-serif'; x.fillText(n, W / 2, H / 2 + 4, W * 0.94); }); return q; });
      const air = A.drift(K, 330, 0.017, CO2), give = A.drift(K, 120, 0.017, CO2), ox = A.drift(K, 160, 0.017, O2), still = []; for (let i = 0; i < 60; i++) { const h = (a, b) => A.hash(i, a, 91) * b; still.push([h(1, 3.6) - 1.8, h(2, 2.6) - 1.3, 0.2 + h(3, 1.9), h(4, 3.6) - 1.8, h(5, 2.6) - 1.3, 0.2 + h(6, 1.9), 0.1]); }
      return (s, gg) => {
        const q = s.p, r = s.r, on = roomLit(q, r.t) ? q.lamp / 100 : 0, n = q.leaf, lit = 0.12 + 0.88 * Math.pow(on, 0.6); tubes.forEach(m => m.material.color.set('#FFF7E4').multiplyScalar(0.10 + 0.95 * on)); halo.forEach(m => { m.material.opacity = 0.42 * on; }); K.sc.sun.intensity = 0.35 + 2.5 * on; K.sc.sun.color.set(on > 0.02 ? '#FFF3E2' : '#8FB4FF'); K.sc.scene.environmentIntensity = 0.14 + 0.44 * lit;
        pl.show(n, q.watered ? 0 : 0.95); sh[0].visible = n > 15.05; sh[1].visible = n > 27.05; sh[2].visible = n > 36.05; const bad = r.co2pct > 1; who[0].visible = q.person && !bad; who[1].visible = q.person && bad; door.rotation.z = -1.25 * ease(s.door);
        const tiny = gg && gg.w < 640; { const c = colPos(tiny); col.position.set(c[0], c[1], 0); col.scale.setScalar(c[2]); } ck.visible = !tiny; plates.forEach((o, i) => { const n = NAMES[i], used = named(s.p).indexOf(n) >= 0, h = s.held === 100 + i; o.visible = !used; const a = h ? s.pl8 : plateAt(i, tiny); o.position.set(a[0], a[1], a[2]); o.scale.setScalar(tiny ? 1.95 : 1.95); }); { const N = [q.n1, q.n2, q.n3, q.n4], k = s.nk ? N.findIndex((n, i) => n !== s.nk[i]) : -1; if (k >= 0) s.nl = k; s.nk = N; } cart.position.x = lerp(RAIL[0], RAIL[1], n / 40); amt.position.x = n > 22 ? -0.80 : 0.80; amt.paint(String(n), (x, W, H) => { x.clearRect(0, 0, W, H); x.fillStyle = '#2F6D45'; x.beginPath(); x.roundRect(0, 0, W, H, 26); x.fill(); x.fillStyle = '#FFFFFF'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * 0.66 + 'px "IBM Plex Sans",sans-serif'; x.fillText(fx(n, n % 1 ? 1 : 0) + ' m² of leaves', W / 2, H * 0.54, W * 0.93); }); knob.position.z = lerp(LAMPZ[0], LAMPZ[1], q.lamp / 100);
        m1.show(r.co2pct < 0.0095 ? '<0.01' : fx(r.co2pct, 2), '%', r.co2pct > 0.5 ? '#FF9A6A' : '#FFD0A0'); m2.show(fx(r.o2pct, 1), '%', '#8FD0FF'); ck.show(String(Math.floor(r.t + 1e-6)).padStart(2, '0') + ':' + String(Math.floor((r.t + 1e-6) % 1 * 60)).padStart(2, '0'), 'h', '#E7EDFB'); col.big = !!(gg && gg.w < 480); col.show([r.in, r.water, r.out, r.made], named(q), nameNote(q, gg && gg.w < 480));
        const list = PLANTS.slice(0, Math.max(1, Math.ceil(n))).map(v => [v[0], v[1], v[2] + 0.75]), mouth = [-0.86, -0.62, 1.16], ph = s.ta * 0.16, rate = { up: r.t > 0 ? Math.max(0, r.A) * 1e-6 * q.leaf * 3600 * 44 : 0 }; air.run(still, r.co2 * 1000 / DOT / 330, s.ta * 0.035);
        const run = !s.over && s.ta > 0; give.run(run && q.person ? list.slice(0, 12).map(v => [...mouth, ...v, 0.35]) : [], run ? 0.10 + 0.55 * clamp(rate.up / 42, 0, 1) : 0, ph); ox.run(run && n > 0 ? list.slice(0, 20).map(v => [...v, ...(q.person ? mouth : [0, 0, 1.6]), 0.35]) : [], run ? clamp(rate.up / 42, 0, 1) : 0, ph + 0.4);
      };
    }, { radius: 3.6, light: [-0.22, -0.55, 1.25], env: 0.5, frame: [[-2.30, -2.72, 0.02], [3.70, 0.5, 2.42]], frameN: [[-2.35, -3.45, 0], [2.0, 0.6, 2.45]], view: { theta: VIEW.room[0], phi: VIEW.room[1] } });
    G.draw(g, S, sc, { bg: '#05080D' }); G.handle(g, S, [lerp(RAIL[0], RAIL[1], p.leaf / 40), RAIL[2], RAIL[3] + 0.02], 'leaves'); G.handle(g, S, [-2.30, -1.56, lerp(LAMPZ[0], LAMPZ[1], p.lamp / 100)], 'lamp');
    const L = [{ at: [-2.30, -1.56, lerp(LAMPZ[0], LAMPZ[1], p.lamp / 100)], text: (roomLit(p, R.t) ? 'lamps ' + p.lamp + ' %' : 'lamps off: night'), side: 'r', r: 10, colour: '#FFE0A0' }];
    if (!nar && S.ta > 0 && !S.over) L.push({ at: [-0.3, -0.4, 1.75], text: 'carbon dioxide', sub: 'one orange dot = 4 g', colour: '#FFC48A', side: 't' }); { const t = nameSay(p, S.nl), c = colPos(nar); if (t) L.push({ at: [c[0], c[1] - 0.05, 2.02 * c[2]], text: t, side: 't', r: 2, colour: '#FFB0A0', must: true }); } const cards = NAMES.map((n, i) => named(p).indexOf(n) >= 0 ? null : G.at(S, plateAt(i, nar))).filter(a => a && a.ok).map(a => { const w = g.w * (nar ? 0.115 : 0.078); return { x: a.x - w / 2, y: a.y - w * 0.36, w, h: w * 0.72 }; }); { const c = colPos(nar), q0 = G.at(S, [c[0] - 0.75 * c[2], c[1], 0.25]), q1 = G.at(S, [c[0] + 0.75 * c[2], c[1], 1.95 * c[2]]); if (q0.ok && q1.ok) cards.push({ x: Math.min(q0.x, q1.x), y: q1.y + 14, w: Math.abs(q1.x - q0.x), h: Math.max(10, q0.y - q1.y - 14) }); } G.labels(g, S, L.filter(q => q && (!nar || q.must || q.at[2] < 0.5)), { avoid: cards });
    NAMES.forEach((n, i) => { if (named(p).indexOf(n) >= 0) return; const q = S.held === 100 + i ? S.pl8 : plateAt(i, nar), a = G.at(S, q); if (a.ok) g.handle(a.x, a.y, 20, 'plate' + i); });
    const base = (p.person ? 'one person' : 'nobody') + ' · ' + fx(p.leaf, p.leaf % 1 ? 1 : 0) + ' m² of leaves' + (p.watered ? '' : ', left dry') + (p.lamp > 0 && p.hours > 0 ? ' · lamps on ' + p.hours + ' h a day' : ' · lamps off all day') + ' · the door opens by itself at 2 %';
    const n = R.co2pct, ans = S.over ? roomAnswer(p) : null, sayN = (n < 0.0095 ? 'less than 0.01' : fx(n, 2)) + ' % carbon dioxide';
    head(g, S.ta <= 0 ? 'A sealed glass room: nothing gets in, nothing gets out' : R.open != null ? 'After ' + hourSay(R.t) + ' the air reached 2 %, and the door opened' : S.over ? (ans === 'same' ? (p.person ? 'After 24 hours the air is steady: ' : dipped(R) ? 'It fell in the light and rose in the dark. After 24 hours: ' : Math.abs(n - ROOM.start) > 0.004 ? 'After 24 hours the air has changed only a little: ' : 'After 24 hours the air has hardly changed: ') + sayN : ans === 'lower' ? 'After 24 hours the leaves have lowered it to ' + sayN : 'After 24 hours: ' + sayN + ', ' + fx(n / 0.04, n < 0.38 ? 1 : 0) + ' times fresh air') : 'After ' + hourSay(R.t) + ': ' + sayN + ' in the air', base);
  }

  /* ---------- 2 · the light spot ---------- */
  const U = 1 / 50;                                            // one stage unit = 50 µm
  function drawSpot(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, rb = !!p.rainbow, col = rb ? '#FFFFFF' : A.nmColour(p.nm), C = CELL, lit = S.ta > 1.5 && (p.bright > 0);
    const sc = G.scene(S, 'spot' + p.cell + rb + p.alga, K => {
      const T = K.T; K.fluid('#152B3A', '#050B12'); K.box([10, 6, 0.05], 'glass', { at: [0, 0, -0.66], bevel: 0, m: { color: '#9FC4D8', opacity: 0.09 }, order: 1 }); if (rb) { const w = K.cyl(THREAD.R * U, 8, 'glass', { at: [-4, 0, 0], dir: [1, 0, 0], bevel: 0, order: 6, m: { opacity: 0.08, color: '#D9F0DC' } }); w.castShadow = false; const ch = K.swarm(1700, new T.SphereGeometry(1, 10, 6), 'matt', { m: { color: '#FFFFFF', roughness: 0.6 } }), qc = new T.Quaternion(), zc = new T.Vector3(1, 0, 0), dc = new T.Vector3(), g0 = new T.Color(p.alga === 'red' ? '#A32A44' : '#4C9A38'), cc = new T.Color(); for (let i = 0; i < 1700; i++) { const a = i * 2.39996, x = -4 + 8 * A.hash(i, 2, 92), rr = THREAD.R * U * 0.86; qc.setFromUnitVectors(zc, dc.set(0, Math.cos(a), Math.sin(a))); ch.at(i, x, Math.cos(a) * rr, Math.sin(a) * rr, [0.016, 0.052, 0.040], qc); } ch.done(); K.glowThread = k => { const lo = NMX[0] * U, hi = NMX[1] * U; for (let i = 0; i < 1700; i++) { const x = -4 + 8 * A.hash(i, 2, 92); cc.copy(g0); if (x > lo && x < hi) cc.lerp(new T.Color(A.nmColour(400 + 300 * (x - lo) / (hi - lo))), 0.55 * k); else cc.multiplyScalar(1 - 0.45 * k); ch.setColorAt(i, cc); } ch.instanceColor.needsUpdate = true; }; K.glowThread(0); [-3, -1, 1, 3].forEach(x => K.cyl(THREAD.R * U * 0.99, 0.02, 'glass', { at: [x, 0, 0], dir: [1, 0, 0], bevel: 0, m: { opacity: 0.2 } })); } else if (p.cell === 'onion') A.onion(K, { L: C.L * U }); else A.thread(K, { R: C.R * U, L: C.L * U, pitch: C.pitch * U, w: C.wide / 2 * U, phase: -TAU * C.x0 / C.pitch - Math.PI / 2, cells: 3, kind: p.cell });
      const b = A.bacteria(K, NB, 0.075), F = K.field(66, 50, 6, 4.3, { at: [0, 0, -0.60], order: 2 }), spots = [0, 1].map(i => { const q = K.group(), lo = A.shaft(K, 0.22, 0.10, 1.2, { in: q, at: [0, 0, -1.84] }), up = A.shaft(K, 0.10, 0.10, 0.52, { in: q, at: [0, 0, -0.62], fade: 0.8 }), gl = K.glow('#FFFFFF', 0.62, { in: q, at: [0, 0, -0.6] }), ring = K.mesh(new T.TorusGeometry(0.1, 0.006, 8, 48), 'glow', { in: q, at: [0, 0, -0.62], m: { color: '#8FA6BC' } }); const hit = K.glow('#C8FF7A', 0.42, { in: q, at: [0, 0, -0.44] }); hit.material.depthTest = false; const far = A.shaft(K, 0.10, 0.10, 1.10, { in: q, at: [0, 0, -0.62] }), hit2 = K.glow('#C8FF7A', 0.50, { in: q, at: [0, 0, 0.47] }), spotOn = K.mesh(new T.TorusGeometry(0.1, 0.007, 8, 48), 'glow', { in: q, at: [0, 0, 0.50], m: { color: '#FFF0C0' } }); hit2.material.depthTest = false; q.far = far; q.hit2 = hit2; q.spotOn = spotOn; q.hit = hit; q.lo = lo; q.up = up; q.gl = gl; q.ring = ring; q.visible = !rb; return q; });
      const bow = rb ? K.field(160, 2, NMX[1] * U - NMX[0] * U, 1.24, { at: [(NMX[0] + NMX[1]) / 2 * U, 0, -0.615], order: 3 }) : null; if (bow) { bow.tint = k => { for (let j = 0; j < 2; j++) for (let i = 0; i < 160; i++) { const c = new T.Color(A.nmColour(400 + 300 * i / 159)).convertLinearToSRGB(), q = (j * 160 + i) * 4; bow.data[q] = c.r * 255; bow.data[q + 1] = c.g * 255; bow.data[q + 2] = c.b * 255; bow.data[q + 3] = 205 * k; } bow.done(); }; }
      const pr = [0, 1].map(i => { const q = K.group(), e = i ? 1 : -1; q.arm = [0.30, 0.04].map(up => { const h = K.group({ in: q }); K.rod([0, 0, 0], [e * 0.22, 0.85, up], 0.006, 'chrome', { in: h }); K.rod([e * 0.22, 0.85, up], [e * 0.32, 1.25, up * 1.47], 0.020, 'plastic', { in: h, m: { color: '#20262F' } }); return h; }); q.visible = !rb; return q; }), M = [0, 1].map(i => { const m = K.meter('OXYGEN AT SPOT ' + (i + 1), { at: [i ? 1.18 : -1.18, -1.29, METERZ], w: 0.92, h: 0.54, tilt: 1.5, rot: [0, 0, 0] }); m.legs = K.group({ at: [i ? 1.18 : -1.18, -1.29, -0.64] }); m.legs.visible = !rb; for (const e of [-0.4, 0.4]) K.rod([e, 0, 0], [e, 0, 1], 0.022, 'steel', { in: m.legs }); m.visible = !rb; m.children[0].children.slice(2, 4).forEach(q => { q.position.y -= 0.012; }); return m; });
      return s => {
        const q = s.p, on = s.ta > 1.5 ? Math.min(1, s.on / 0.4) * Math.pow(q.bright / 100, 0.6) : 0, c = rb ? '#FFFFFF' : A.nmColour(q.nm); if (!rb) spots.forEach((h, i) => { h.position.set((i ? q.x2 : q.x1) * U, (i ? q.z2 : q.z1) * U, 0); h.gl.material.color.set(c); h.lo.set(0.55 * on, c); h.up.set(0.42 * on, c); h.gl.material.opacity = 0.75 * on; const W = lands(q, i), bh = behind(q, i), al = q.cell === 'living' ? 0.95 * on * layerAbs(q.nm) : 0; h.hit.material.opacity = al * Math.min(1, W.front * 1.5); h.hit2.material.opacity = bh ? al : 0; h.far.visible = bh; h.far.set(bh ? 0.55 * on : 0, c); h.spotOn.visible = bh && on > 0; h.spotOn.material.color.set(c); h.ring.material.color.set(on > 0 ? c : '#8FA6BC'); }); else { const k = Math.round(on * 20) / 20; if (bow._k !== k) { bow._k = k; bow.tint(k); K.glowThread(k); } }
        const B = s.b, run = BACT.v * (s.bt || 0); for (let i = 0; i < B.n; i++) b.put(i, (B.x[i] + B.ux[i] * (B.awake[i] ? run : 0)) * U, (B.z[i] + B.uz[i] * (B.awake[i] ? run : 0)) * U, -B.y[i] * U, Math.atan2(B.uz[i], B.ux[i]), Math.asin(clamp(B.uy[i], -1, 1)), B.awake[i]); b.done(B.n);
        const key = Math.round(s.on * 5) + '|' + [q.x1, q.x2, q.z1, q.z2, q.bright, q.nm, q.cell].join(); if (key !== F._k) { F._k = key; const V = []; let mx = 1e-6; for (let j = 0; j < 50; j++) for (let i = 0; i < 66; i++) { const v = s.on > 0 ? o2At(q, ((i + 0.5) / 66 * 6 - 3) / U, -28, ((j + 0.5) / 50 * 4.3 - 2.15) / U, s.on) : 0; V.push(v); mx = Math.max(mx, v); } const top = rb ? Math.max(mx, 0.5) : 0; for (let k = 0; k < V.length; k++) { const n = k * 4; F.data[n] = 70; F.data[n + 1] = 175; F.data[n + 2] = 255; F.data[n + 3] = rb ? 150 * Math.pow(V[k] / top, 2.2) : 190 * (1 - Math.exp(-V[k] / O2SHOW)); } F.done(); }
        pr.forEach((h, i) => { const tip = probeTip(i ? q.z2 : q.z1), under = probeSide(q, i + 1) > 0; h.arm[0].visible = !under; h.arm[1].visible = under; h.position.set((i ? q.x2 : q.x1) * U, tip[1] * U, (under ? -1 : 1) * tip[0] * U); }); const up = ease(clamp((s.cam.phi - 1.05) / 0.4, 0, 1)), mz = lerp(-0.60, METERZ, up); M.forEach((m, i) => { m.position.z = mz; m.rotation.x = (m.rx == null ? (m.rx = m.rotation.x) : m.rx) + METERTURN * (1 - up); m.legs.scale.z = Math.max(0.01, mz + 0.64); const v = probeNow(s, i + 1); m.show(fx(v, 2), 'mg/L', v > 0.02 ? '#8FD0FF' : '#7E8CAF', nearNow(s, i) + (together(q) ? ' bacteria, shared' : ' bacteria')); });
      };
    }, { radius: 2.6, env: 0.42, key: 1.5, light: [-0.4, -0.5, 1.2], frame: rb ? [[-2.42, -1.12, -0.6], [2.42, 0.62, 0.3]] : [[-1.8, -1.62, -0.6], [1.8, 0.62, 0.4]], frameN: rb ? [[-1.9, -1.0, -0.6], [1.9, 0.6, 0.5]] : [[-1.62, -1.70, -0.6], [1.62, 0.7, 0.4]], view: { theta: VIEW[rb ? 'rainbow' : 'spot'][0], phi: VIEW[rb ? 'rainbow' : 'spot'][1] } });
    G.draw(g, S, sc, { bg: '#050B12' }); if (!rb) [0, 1].forEach(i => G.handle(g, S, [(i ? p.x2 : p.x1) * U, (i ? p.z2 : p.z1) * U, -0.62], 'spot' + (i + 1)));
    const side = !rb && S.cam.phi < 1.3, L = [], bandAt = nm => (NMX[0] + (NMX[1] - NMX[0]) * (nm - 400) / 300) * U; if (!rb) { [0, 1].forEach(i => L.push({ at: [(i ? p.x2 : p.x1) * U, (i ? p.z2 : p.z1) * U, -0.62], text: 'light spot ' + (i + 1), sub: nar ? null : side ? 'its light goes straight up' : 'on the ' + whereSay(p, i), side: 'b', r: 12, colour: '#FFF0C0' })); [0, 1].forEach(i => { if (side && behind(p, i)) L.push({ at: [(i ? p.x2 : p.x1) * U, (i ? p.z2 : p.z1) * U, 0.50], text: 'light ' + (i + 1) + ' lands here', sub: nar ? null : 'on the ribbon behind the gap', side: 't', r: 12, colour: '#D8F7B0' }); }); if (!nar) { if (p.cell !== 'onion') { const x = ribbonTop(1); if (!side || !behind(p, 0) && !behind(p, 1)) L.push({ at: [x * U, 0, C.R * U * 0.95], text: p.cell === 'boiled' ? 'dead green ribbon' : 'green ribbon', sub: 'a chloroplast', side: 't', colour: '#B8E89A' }); } else L.push({ at: [0.4, 0.3, 0.05], text: 'onion skin cells', sub: 'no green parts', side: 't' }); if (S.on > 4 && S.n1 + S.n2 < 1) L.push({ at: [-0.9, 0.9, -0.6], text: 'bacteria', sub: 'lying still', side: 't' }); } } else L.push({ at: [bandAt(440), -0.62, -0.6], text: 'blue-violet', sub: bandN(S, 0) + (bandN(S, 0) === 1 ? ' bacterium' : ' bacteria'), side: 'b', colour: '#A9A0FF' }, { at: [bandAt(550), -0.62, -0.6], text: 'green', sub: bandN(S, 1) + (bandN(S, 1) === 1 ? ' bacterium' : ' bacteria'), side: 'b', colour: '#9CF08A' }, { at: [bandAt(660), -0.62, -0.6], text: 'red', sub: bandN(S, 2) + (bandN(S, 2) === 1 ? ' bacterium' : ' bacteria'), side: 'b', colour: '#FF9A8A' }); G.labels(g, S, L);
    const o2now = rb ? 0 : Math.max(probeNow(S, 1), probeNow(S, 2)), a = S.over ? (S.fz && S.fz.k === 'spot' && S.fz.about === now(PREDICT.spot.raw.about, S) ? S.fz.answer : spotAnswer(p)) : null, sub = (rb ? 'a living thread of ' + (p.alga === 'red' ? 'red' : 'green') + ' seaweed' : p.cell === 'living' ? 'a living thread' : p.cell === 'boiled' ? 'a boiled, dead thread' : 'a piece of onion skin') + ' under a microscope · 1,000 times life size · ' + (rb ? '' : 'light spots 10 µm wide · ') + (p.bright ? 'light at ' + p.bright + ' %' : 'light off');
    head(g, S.ta <= 1.5 ? 'In the dark the bacteria lie still: there is no oxygen here' : rb ? (S.over ? (rainAnswer(p) === 'green' ? 'One crowd: ' + bandN(S, 1) + ' in the green; ' + bandN(S, 0) + ' in the blue-violet and ' + bandN(S, 2) + ' in the red' : rainAnswer(p) === 'ends' ? 'Two crowds: ' + bandN(S, 0) + ' in the blue-violet and ' + bandN(S, 2) + ' in the red; ' + bandN(S, 1) + ' in the green' : p.bright > 0 ? 'No crowd: too little light, so too little oxygen' : 'No crowd: no light, so no oxygen') : 'A rainbow falls on a ' + (p.alga === 'red' ? 'red' : 'green') + ' thread: watch where the bacteria gather') : S.over && a !== 'none' && together(p) ? 'One crowd round the two spots: ' + (S.n1 + S.n2) + ' bacteria' : S.over ? ({ one: 'The bacteria crowd at spot 1: ' + S.n1 + ' there, ' + S.n2 + (S.n2 >= 20 ? ' on its edge, at spot 2' : ' at spot 2'), two: 'The bacteria crowd at spot 2: ' + S.n2 + ' there, ' + S.n1 + (S.n1 >= 20 ? ' on its edge, at spot 1' : ' at spot 1'), both: (Math.min(S.n1, S.n2) < 20 ? 'About as many bacteria at both spots: ' : 'Both spots draw a crowd: ') + S.n1 + ' and ' + S.n2 + (Math.min(S.n1, S.n2) < 20 ? '' : ' bacteria'), more: 'Both spots draw bacteria, more at spot ' + (S.n1 > S.n2 ? 1 : 2) + ': ' + S.n1 + ' and ' + S.n2, none: (S.b.up > 5 ? 'A few bacteria wake, but no crowd: ' + S.n1 + ' at spot 1, ' + S.n2 + ' at spot 2' : o2now >= 0.005 ? 'A little oxygen, ' + fx(o2now, 2) + ' mg/L: too little to draw a crowd' : someMade(p) ? 'No crowd: far too little oxygen is made' : 'No crowd anywhere: no oxygen is being made') })[a] : p.bright > 0 ? 'Light on: ' + S.n1 + ' bacteria at spot 1, ' + S.n2 + ' at spot 2' : 'No light: nothing stirs', sub);
  }
  const SPOTT = 18, NMX = [THREAD.from, THREAD.to], O2SHOW = 0.10;
  const probeNow = (S, k) => { const B = S.b, t = B.t - B.on[k - 1]; return B.t > 0 && t > 0 ? probeAt(S.p, k, t) : 0; };
  const bandN = (S, k) => { const B = bactBands(S.b, 100); return B[k] || 0; };
  /* what the light of a spot passes through, in words: ribbon on the near or the far side. Seen from straight above, that is what lies in the ring */
  const lands = (p, i) => p.cell === 'onion' ? { front: 0, back: 0, on: 0 } : spotSource(p, i + 1), behind = (p, i) => { const q = lands(p, i); return q.back >= 0.3 && q.front < 0.2; };
  const whereSay = (p, i) => { const q = lands(p, i); return q.on >= 0.6 ? 'green ribbon' : q.on > 0 ? 'ribbon’s edge' : 'clear part'; };
  /* two spots less than 12 µm apart: one crowd serves both, and the bacteria are counted together */
  const together = p => Math.hypot(p.x1 - p.x2, p.z1 - p.z2) < 12, nearNow = (S, i) => together(S.p) ? S.n1 + S.n2 : i ? S.n2 : S.n1;
  const ribbonTop = n => CELL.x0 + CELL.pitch / 2 + CELL.pitch * (n - 1);

  /* ---------- 3 · the atom builder ---------- */
  function drawAtoms(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, X = S.A, wide = p.tag !== 'none' || X.nS > 1;
    const sc = G.scene(S, 'atoms' + wide, K => {
      const T = K.T, tg = wide; K.lab({ top: 'slate', room: 0.22, w: 1.7, d: 0.7 }); // the rack and the building frame: two upright panels of dark glass
      [[-0.380, 0.680], [tg ? 0.385 : 0.262, tg ? 0.790 : 0.545]].forEach(([x, w]) => { K.box([w, 0.008, 0.52], 'plastic', { at: [x, 0.075, 0.275], m: { color: '#51657A', roughness: 0.55 }, bevel: 0.003 }); [[-1, 0], [1, 0]].forEach(([d]) => K.box([0.014, 0.05, 0.55], 'aluminium', { at: [x + d * (w / 2 + 0.005), 0.075, 0.275], bevel: 0.003 })); K.box([w + 0.03, 0.05, 0.014], 'aluminium', { at: [x, 0.075, 0.545], bevel: 0.003 }); K.box([w + 0.03, 0.16, 0.014], 'aluminium', { at: [x, 0.03, 0.007], bevel: 0.003 }); });
      const M = A.molecules(K, 110, 140), ghost = K.swarm(90, new T.SphereGeometry(1, 18, 12), 'glass', { m: { opacity: 0.10, color: '#CFE0F2', userData: { rim: 0.75 } }, order: 4, cast: false }), blink = K.swarm(30, new T.SphereGeometry(1, 18, 12), 'glow', { m: { transparent: true, opacity: 0.55, color: '#FF6A55', depthWrite: false }, order: 5, cast: false });
      const lp = K.group({ at: [-0.380, -0.08, 0.625] }); K.lathe([[0, 0.09], [0.030, 0.088], [0.045, 0.06], [0.075, 0], [0.071, 0], [0.041, 0.057], [0, 0.082]], 'gloss', { in: lp, cast: false, m: { color: '#D9DEE4', side: T.DoubleSide } }); const bulb = K.sphere(0.028, 'glow', { in: lp, cast: false, at: [0, 0, 0.022] }); K.tube([[0, 0, 0.09], [0, 0.04, 0.14], [0, 0.15, 0.10], [0, 0.20, -0.1], [0, 0.20, -0.64]], 0.007, 'chrome', { in: lp, cast: false }); const shut = K.group({ in: lp, at: [0.078, 0, -0.002] }); K.cyl(0.078, 0.004, 'steel', { cast: false, in: shut, at: [-0.078, 0, -0.004] }); const cone = K.screen(0.80, 0.56, { in: lp, at: [0, 0.10, -0.285], rot: [Math.PI / 2, 0, 0], clear: true, order: 7, px: 256 }); cone.material.blending = T.AdditiveBlending; cone.material.depthWrite = false; cone.paint('c', (x, W, H) => { const gd = x.createLinearGradient(0, 0, 0, H); gd.addColorStop(0, 'rgba(255,238,190,.95)'); gd.addColorStop(1, 'rgba(255,238,190,.10)'); x.fillStyle = gd; x.filter = 'none'; for (let i = 0; i < 9; i++) { x.globalAlpha = 0.13; const e = i * 0.012; x.beginPath(); x.moveTo(W * (0.42 + e), 0); x.lineTo(W * (0.58 - e), 0); x.lineTo(W * (0.97 - e * 3), H); x.lineTo(W * (0.03 + e * 3), H); x.closePath(); x.fill(); } }); const gl = K.glow('#FFF1C4', 0.35, { in: lp, at: [0, 0, 0] });
      // the counting frame: beads for every atom in, and every atom built in
      const bd = K.group({ at: [-0.380, -0.205, 0] }); K.box([0.62, 0.016, 0.165], 'wood', { in: bd, at: [0, 0, 0.088], rot: [-0.45, 0, 0] }); const cs = K.screen(0.60, 0.148, { in: bd, at: [0, -0.0090, 0.0925], rot: [Math.PI / 2 - 0.45, 0, 0], px: 1280 }); K.keep(bd, 0.62, 0.06, 0.18); const bx = tg ? 0.42 : 0.30, bal = A.balance2(K, { at: [bx, -0.16, 0], s: 0.165, w: 1.45, hang: 0.62, pr: 0.26 }), wl = [0, 1].map(i => K.cyl(0.022, 1, 'gloss', { in: bal.pan[i], at: [0, 0, bal.pan[i].floor], bevel: 0, m: { color: i ? '#9BB7D4' : '#D4B48A' } })), tags = [0, 1].map(i => K.screen(0.185, 0.066, { at: [bx + (i ? 0.115 : -0.115), -0.262, 0.030], rot: [1.0, 0, 0], px: 512, lit: false, clear: true }));
      // when the building is done, the empty rack becomes the record of it
      const rec = K.screen(0.62, 0.42, { at: [-0.380, 0.0695, 0.330], rot: [Math.PI / 2, 0, 0], lit: false, clear: true, px: 1280 });
      return s => {
        const Q = s.A.Q, F = s.A.F, ap = s.apart || 0, tint = q => p.tag === 'water' && q.src === 'water' && q.el === 'O' || p.tag === 'co2' && q.src === 'co2' && q.el === 'O' ? 'O18' : q.el, B = 1; M.begin(); Q.forEach(q => M.atom(tint(q), q.x[0], q.x[1], q.x[2], KA * (q.el === 'H' ? 1.05 : 1.1)));
        { const G2 = {}; Q.forEach(q => { if (ap >= 0.35 && !q.whole) return; (G2[q.m] = G2[q.m] || []).push(q); }); Object.values(G2).forEach(m => [1, 2].forEach(k => M.bond(m[0].x, m[k].x, KA, m[0].el === 'C' ? 2 : 1))); }
        const at = i => { const f = F[i]; return f && f.by != null && Q[f.by].fly >= 1 ? f.at : null; }; let o = 0; const grp = {}; F.forEach((f, i) => { (grp[f.g] = grp[f.g] || []).push(i); }); Object.values(grp).forEach(ix => { const nm = { sugar: 'glucose', O2: 'O2', water: 'H2O' }[F[ix[0]].kind]; MOLS[nm].bonds.forEach(b => { const a = at(ix[b[0]]), c = at(ix[b[1]]); if (a && c) M.bond(a, c, KA, b[2]); }); }); M.end();
        const show = ap >= 0.15 || s.ta === 0; let n = 0, m = 0; const ends = s.over && s.p.lampOn; F.forEach(f => { if (f.by != null && Q[f.by].fly > 0.6) return; if (n < 90) { const a = A.ATOM[f.el]; ghost.at(n++, f.at[0], f.at[1], f.at[2], a.r * KA * 1.05); } if (ends && f.kind === 'sugar' && m < 30) blink.at(m++, f.at[0], f.at[1], f.at[2], A.ATOM[f.el].r * KA * (1.15 + 0.25 * Math.sin(s.ta * 5))); }); ghost.done(n); blink.done(m);
        const on = s.beam; bulb.material.color.set('#FFF1C4').multiplyScalar(0.12 + 1.1 * on); cone.material.opacity = 0.55 * on; gl.material.opacity = 0.7 * on; shut.rotation.z = 2.2 * ease(on * 1.5); K.sc.scene.environmentIntensity = 0.44 + 0.1 * on;
        const inn = s.A.cnt, out = { C: 0, H: 0, O: 0 }, F0 = '"IBM Plex Sans",sans-serif', col = (e, q) => q && tint(q) === 'O18' ? '#FF9A1F' : { C: '#3B4048', H: '#FFFFFF', O: '#E0342B' }[e], done = { C: [], H: [], O: [] }, put1 = { C: [], H: [], O: [] }; Q.forEach(q => { const seated = q.slot >= 0 && q.fly >= 1; put1[q.el].push(q); if (seated) { out[q.el]++; done[q.el].push(q); } });
        const beads = (x, list, n, x0, dx, y, rr) => { for (let k = 0; k < n; k++) { x.beginPath(); x.arc(x0 + k * dx, y, rr, 0, TAU); x.fillStyle = k < list.length ? col(list[k].el, list[k]) : 'rgba(0,0,0,.10)'; x.fill(); x.strokeStyle = '#1E2733'; x.lineWidth = 2.6; x.stroke(); } };
        cs.paint([inn.C, inn.H, inn.O, out.C, out.H, out.O, s.p.tag].join(), (x, W, H) => { x.fillStyle = '#F4EFE3'; x.fillRect(0, 0, W, H); x.textBaseline = 'middle'; ['C', 'H', 'O'].forEach((e, i) => { const y = H * (0.18 + 0.32 * i), nm = { C: 'carbon', H: 'hydrogen', O: 'oxygen' }[e]; x.fillStyle = '#1E2733'; x.font = '700 ' + H * 0.21 + 'px ' + F0; x.textAlign = 'left'; x.fillText(nm, W * 0.015, y); beads(x, s.apart >= 1 ? done[e] : put1[e], inn[e], W * 0.262, W * Math.min(0.0158, 0.50 / Math.max(1, inn[e])), y, H * 0.045); x.fillStyle = '#1E2733'; x.textAlign = 'right'; x.font = '700 ' + H * 0.21 + 'px ' + F0; x.fillText(s.apart >= 1 ? out[e] + ' of ' + inn[e] : inn[e] + ' in', W * 0.985, y); }); });
        const mk = madeNow(s), E = s.A.ends, rk = s.over ? [E.co2, E.water, mk.sugar, mk.O2, mk.water, s.p.tag].join() : ''; rec.visible = s.over && s.p.lampOn && !(E.left.co2 + E.left.water); rec.paint(rk, (x, W, H) => { if (!rk) return; x.fillStyle = '#F4EFE3'; x.beginPath(); x.roundRect(0, 0, W, H, 26); x.fill(); x.fillStyle = '#1E2733'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.font = '700 ' + H * 0.105 + 'px ' + F0; x.fillText(E.co2 + ' CO₂ + ' + E.water + ' H₂O', W / 2, H * 0.11, W * 0.94); x.fillText('→ ' + (mk.sugar ? mk.sugar + ' C₆H₁₂O₆' : 'no whole sugar') + ' + ' + mk.O2 + ' O₂' + (mk.water ? ' + ' + mk.water + ' H₂O' : ''), W / 2, H * 0.25, W * 0.94); [['put in', put1, 0.42], ['now', done, 0.73]].forEach(([t, L, y0]) => { x.textAlign = 'left'; x.fillStyle = '#1E2733'; x.font = '700 ' + H * 0.080 + 'px ' + F0; x.fillText(t, W * 0.03, H * (y0 + 0.075)); ['C', 'H', 'O'].forEach((e, i) => beads(x, L[e], L[e].length, W * 0.215, W * 0.0215, H * (y0 + 0.075 * i), H * 0.025)); }); });
        const AM = { C: 12, H: 1, O: 16 }, m0 = E.mass.in, m1 = Q.reduce((t, q) => t + AM[q.el], 0), hh = v => 0.05 * v / 744; [m0, m1].forEach((v, i) => { wl[i].scale.z = Math.max(1e-4, hh(v)); wl[i].visible = v > 0; }); bal.tip((m1 - m0) / 100); tags.forEach((t, i) => t.paint(i + '|' + (i ? m1 : m0), (x, W, H) => { x.fillStyle = '#F4EFE3'; x.beginPath(); x.roundRect(0, 0, W, H, 16); x.fill(); x.fillStyle = '#1E2733'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * 0.33 + 'px ' + F0; x.fillText(i ? 'atoms here now' : 'molecules put in', W / 2, H * 0.27, W * 0.94); x.font = '700 ' + H * 0.46 + 'px ' + F0; x.fillText(f0(i ? m1 : m0), W / 2, H * 0.70); }));
      };
    }, { radius: 0.75, light: [-0.35, -0.9, 1.0], env: 0.5, key: 1.7, frame: wide ? [[-0.72, -0.24, -0.075], [0.78, 0.06, 0.70]] : [[-0.72, -0.24, -0.075], [0.535, 0.06, 0.70]], view: { theta: VIEW.atoms[0], phi: VIEW.atoms[1] } });
    G.draw(g, S, sc, { bg: '#0B1017' }); const loose = [];
    if ((S.apart || 0) >= 1 && !S.over) { let ring = -1; X.Q.forEach((q, i) => { if (q.slot >= 0 || q.whole) return; if (placeFor(S, q) >= 0 && ring < 0) ring = i; loose.push(i); }); loose.forEach(i => { if (i === ring) return; const q = G.at(S, X.Q[i].x); if (q.ok) g.handle(q.x, q.y, 9, 'atom' + i); }); if (ring >= 0) G.handle(g, S, X.Q[ring].x, 'atom' + ring, { r: 15 + 3 * Math.sin(S.ta * 5) }); }
    if (!S.apart) { if (p.tag === 'none') { G.handle(g, S, [-0.625 + 0.112, -0.02, 0.515], 'co2'); G.handle(g, S, [-0.265 + 0.080, -0.02, 0.515], 'water'); } }
    if ((S.apart || 0) >= 1 && !S.over && !S.do) pill(g, S.manual ? 'fill the rest for me' : 'place them for me');
    const pl = (S.apart || 0) >= 1 && !S.over && !S.do && g._pill ? [g._pill] : [], L = [], made = madeNow(S), ph = g.w < 480, top = 0.565; if (S.apart < 0.2 || !S.apart) L.push({ at: [-0.625 + 0.112, 0, ph ? top : 0.515], text: X.ends.co2 + ' CO₂', sub: nar ? null : 'carbon dioxide', side: ph ? 't' : 'l', r: ph ? 0 : 20, colour: '#FFC48A' }, { at: [-0.265 + 0.080, 0, ph ? top : 0.515], text: waterIn(p) + ' water', side: ph ? 't' : 'r', r: ph ? 0 : 20, colour: '#9CCBFF' }); L.push({ at: [X.nS > 1 ? 0.28 : FR.x, 0, ph ? top : FR.z + 0.135], text: ph ? (made.sugar ? (made.sugar > 1 ? made.sugar + ' sugars' : '1 sugar') : S.over && p.lampOn ? 'no sugar' : X.nS > 1 ? '2 sugars?' : 'sugar?') : made.sugar ? (made.sugar > 1 ? made.sugar + ' sugars, whole' : 'sugar, whole') : S.over && p.lampOn ? 'sugar, not finished' : X.nS > 1 ? 'two sugars go here' : 'one sugar goes here', side: 't', colour: made.sugar ? '#F6E9C8' : '#FFB0A0' }); if (X.F.some(f => f.kind === 'O2')) L.push({ at: [X.nS > 1 ? 0.67 : ph && p.tag !== 'none' ? 0.415 : 0.445, 0, ph ? top : 0.180 + 0.056 * Math.ceil(X.F.filter(f => f.kind === 'O2').length / 4)], text: ph ? (S.apart >= 1 ? made.O2 + ' ' : '') + 'O₂' : 'oxygen gas' + (S.apart >= 1 ? ': ' + made.O2 : ''), side: 't', colour: '#9CCBFF' }); if (p.tag !== 'none') L.push({ at: [ph ? 0.715 : 0.67, 0, ph ? top : 0.43], text: ph ? made.water + ' water' : 'new water: ' + made.water, side: 't', colour: '#9CCBFF' }); G.labels(g, S, L, { avoid: pl });
    const sh = shortOf(p), need = sh.length ? 'not enough ' + sh.join(' or ') : ''; head(g, !p.lampOn ? 'No light: the molecules stay whole' : (S.apart || 0) <= 0 ? (S.ta > 1.2 ? 'The light goes to work on the molecules' : X.ends.co2 + ' carbon dioxide and ' + waterIn(p) + ' water, waiting for light') : S.apart < 1 ? 'Light pulls the molecules apart. No atom is lost' : S.over ? (made.sugar ? (made.sugar > 1 ? 'Two whole sugars' : 'One whole sugar') + ' and ' + made.O2 + ' oxygen molecules' : 'The sugar cannot be finished: ' + need) : 'Every atom needs a place: drag them in', 'a counting model: a real leaf works in many small steps · ' + (p.tag !== 'none' ? 'the tagged oxygen is orange · 12 waters go in and 6 new ones come back: 6 are used up' : 'black carbon, white hydrogen, red oxygen'));
  }

  /* ---------- 4 · inside a leaf ---------- */
  const SUNR = [-0.98, -1.02, 0.20, 1.02];                     // the Sun's rail: x, y, bottom, top
  function drawLeaf(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, e = eff(S), N = leafNow(e);
    const sc = G.scene(S, 'leaf', K => {
      const T = K.T; K.fluid('#A9CF74', '#1F4A1E'); const g0 = A.leafCave(K, {}); K.keep(K.group({ at: [0, -0.2, 0.12] }), 0.62, 0.72, 0.22); K.glow('#D6EEFF', 0.62, { at: [0, -0.2, 0.0], alpha: 0.35 }); const beams = [[-0.78, 0.10], [-0.30, 0.42], [0.34, 0.30], [0.84, 0.0]].map(q => A.shaft(K, 0.16, 0.11, 2.3, { at: [q[0] + 0.12, q[1] - 0.2, 0.04], dir: [-0.16, 0.10, 1], fade: 0.0 }));
      const car = K.group({ at: [SUNR[0], SUNR[1], 0] }), collar = K.cyl(0.022, 0.07, 'brass', { in: car, at: [0, 0.03, -0.035] }), arm = K.rod([0, 0.03, 0], [0.13, 0.03, 0], 0.008, 'chrome', { in: car }), ball = K.mesh(new T.SphereGeometry(0.086, 40, 28), new T.MeshBasicMaterial({ color: '#FFF7D2', toneMapped: false }), { in: car, at: [0.20, 0.03, 0], cast: false }), core = K.glow('#FFF0B0', 0.34, { in: car, at: [0.20, -0.02, 0], alpha: 0.9 }), halo = K.glow('#FFE08A', 0.95, { in: car, at: [0.20, 0.0, 0] }); K.rod([SUNR[0], SUNR[1] + 0.03, 0.06], [SUNR[0], SUNR[1] + 0.03, SUNR[3] + 0.08], 0.010, 'chrome'); [0, 25, 50, 75, 100].forEach(v => K.box([0.05, 0.02, 0.006], 'plastic', { at: [SUNR[0] - 0.05, SUNR[1] + 0.03, lerp(SUNR[2], SUNR[3], v / 100)], m: { color: '#F4F1E8' }, bevel: 0 })); const notch = K.box([0.12, 0.03, 0.016], 'glow', { at: [SUNR[0] - 0.02, SUNR[1] + 0.01, 1], m: { color: '#FFD36B' }, bevel: 0 });
      const m1 = K.meter('SUGAR MADE', { at: [0.60, -1.12, 0.03], w: 0.50, h: 0.30, rot: [0, 0, 0.10] }), m2 = K.meter('WATER LOST', { at: [-0.33, -1.12, 0.03], w: 0.46, h: 0.28, rot: [0, 0, -0.10] });
      const inn = K.swarm(90, 0.017, new T.MeshBasicMaterial({ color: CO2, toneMapped: false }), { seg: 10, cast: false }), vap = K.swarm(160, 0.013, new T.MeshBasicMaterial({ color: '#D7F0FF', toneMapped: false }), { seg: 8, cast: false }), oxy = K.swarm(90, 0.017, new T.MeshBasicMaterial({ color: '#3FA0F0', toneMapped: false }), { seg: 10, cast: false }), pp = g0.pore, way = (sw, n, share, sp, out, s, k) => { const m = Math.round(n * clamp(share, 0, 1)), w = Math.max(0.02, s.pk / 10 * 0.10); for (let i = 0; i < m; i++) { const h = j => A.hash(i, j, 94 + k); let f = (h(1) + s.fluxPh * sp * (0.7 + 0.6 * h(2))) % 1; if (out) f = 1 - f; const up = clamp((f - 0.28) / 0.72, 0, 1), e2 = Math.pow(up, 0.75), tg = g0.list[Math.floor(h(3) * g0.list.length)], x0 = (h(4) - 0.5) * (f < 0.28 ? lerp(0.5, w, f / 0.28) : w), y0 = pp[1] + (h(5) - 0.5) * 0.34, wob = 0.10 * Math.sin(Math.PI * up); sw.at(i, lerp(x0, tg[0] + tg[3] * 0.06, e2) + wob * Math.sin(f * 17 + i), lerp(y0, tg[1] + tg[4] * 0.06, e2) + wob * Math.cos(f * 14 + i), f < 0.28 ? lerp(-0.38, 0.10, f / 0.28) : lerp(0.10, tg[2] + tg[5] * 0.06, e2), Math.min(1, f * 10, (1 - f) * 12)); } sw.done(m); };
      return s => {
        const q = eff(s), n = leafNow(q), L = q.sun / 100, best = 22; g0.open(s.pk); g0.show(clamp(Math.max(0, n.sugar) / best, 0, 1), L, s.grain); beams.forEach((b, i) => b.set(0.17 * Math.pow(L, 0.6), '#FFF6C0')); g0.beyond.color.setScalar(0.10 + 0.90 * Math.pow(L, 0.4)); g0.outside.color.setScalar(0.12 + 0.88 * Math.pow(L, 0.35)); K.sc.sun.intensity = 0.25 + 2.7 * Math.pow(L, 0.55); K.sc.scene.environmentIntensity = 0.16 + 0.46 * Math.pow(L, 0.45); car.position.z = lerp(SUNR[2], SUNR[3], L); halo.material.opacity = 0.50 + 0.45 * L; 
        notch.position.z = lerp(SUNR[2], SUNR[3], s.p.sun * LK(s.p) / 100); notch.visible = s.tw < 1 && s.p.sun > 0; m1.show(fx(n.sugar, Math.abs(n.sugar) < 1 ? 2 : 1), 'mg/h', n.sugar < 0 ? '#FF9A8A' : '#F6E9C8'); m2.show(fx(n.water, 1), 'g/h', '#9CD6FF'); way(inn, 90, 0.12 + 0.88 * clamp(n.sugar / best, 0, 1), 0.11, false, s, 0); way(oxy, 90, clamp(n.sugar / best, 0, 1), 0.10, true, s, 1); way(vap, 160, clamp(n.water / 6, 0, 1), 0.16, true, s, 2);
      };
    }, { radius: 2.3, env: 0.55, key: 2.2, light: [-0.25, -0.40, 1.3], frame: [[-1.06, -1.18, 0.02], [0.94, 0.1, 1.08]], frameN: [[-1.06, -1.18, 0.02], [0.84, 0.1, 1.08]], view: { theta: VIEW.leaf[0], phi: VIEW.leaf[1] } });
    G.draw(g, S, sc, { bg: '#1F4A1E' }); G.handle(g, S, [SUNR[0], SUNR[1], lerp(SUNR[2], SUNR[3], e.sun / 100)], 'sun', { r: S.ta > 5 && S.tw < 1 && p.sun > 0 ? 16 + 3 * Math.sin(S.ta * 5) : 13 }); G.handle(g, S, [0.115 + S.pk / 10 * 0.11, -0.20, 0.16], 'guard');
    const waitSun = S.ta > 5 && S.tw < 1 && p.sun > 0; if (waitSun) pill(g, 'move the Sun for me'); const L = [{ at: [SUNR[0] + 0.31, SUNR[1], lerp(SUNR[2], SUNR[3], e.sun / 100)], text: 'Sun at ' + fx(e.sun, e.sun < 10 && e.sun > 0 ? 1 : 0) + ' %', sub: waitSun ? 'move it to the gold mark' : null, side: 'r', r: 0, colour: '#FFE08A' }, { at: [0.115 + S.pk / 10 * 0.11, -0.20, 0.16], text: 'pore ' + fx(p.pore, p.pore % 1 ? 1 : 0) + ' µm open', sub: nar ? null : 'two guard cells', side: 'r', r: 14, colour: '#C6F0A4' }]; if (!nar) { L.push({ at: [0.62, 0.62, 0.80], text: 'green chloroplasts', sub: S.over && N.sugar > 0 ? 'the bright ones have all they need' : 'inside clear cells', side: 'r', colour: '#D8F7B0' }); if (S.ta > 2 && (N.sugar > 0 || p.pore <= 0)) L.push({ at: [0.12, -0.56, 0.05], text: p.pore <= 0 ? 'shut: almost nothing gets through' : 'CO₂ in, oxygen and water out', side: 'r', colour: '#FFC48A' }); } { const b = G.at(S, [SUNR[0] + 0.20, SUNR[1], lerp(SUNR[2], SUNR[3], e.sun / 100)]), w = g.w * 0.034; G.labels(g, S, L, { avoid: [{ x: b.x - w, y: b.y - w, w: 2 * w, h: 2 * w }].concat(waitSun && g._pill ? [g._pill] : []) }); }
    const r0 = S.r0 == null ? N.sugar : S.r0, mg = v => fx(v, Math.abs(v) < 1 ? 2 : 1).replace('-', '−'), now1 = mg(N.sugar) + ' mg of sugar an hour', C = S.cause, more = LK(p) > 1, lit = more ? 'Twice the light' : 'Half the light', bad = N.sugar <= 0;
    const why = C ? ({ pore: p.pore > C.v0 ? 'Opening the pore' : 'Closing the pore', ca: p.ca > C.v0 ? 'More CO₂ in the air' : 'Less CO₂ in the air', T: p.T > C.v0 ? 'Warming the leaf' : 'Cooling the leaf', sun: e.sun > C.v0 ? 'More light' : 'Less light' })[C.k] : ''; head(g, S.ta <= 0 ? 'You are standing in the air space inside a leaf' : C ? why + ': ' + mg(C.r0) + ' → ' + now1 : p.sun <= 0 ? 'In the dark no sugar is made; the leaf uses ' + mg(-N.sugar) + ' mg an hour' : S.tw < 1 ? (S.tw > 0 ? (more ? 'More light' : 'Less light') + ': now ' + now1 : bad ? 'Too hot, or too little to work with: the leaf uses more sugar than it makes' : 'The leaf is making ' + now1) : bad ? lit + ', and still the leaf uses more sugar than it makes: ' + mg(N.sugar) + ' mg an hour' : Math.abs(N.sugar - r0) < 0.05 * Math.abs(r0) + 0.02 ? lit + ', the same sugar: ' + now1 : lit + ': from ' + mg(r0) + ' to ' + now1, (p.ca !== 0.04 ? (p.ca <= 0 ? 'no CO₂ in the air outside' : 'air outside ' + fx(p.ca, 3) + ' % CO₂') + ' · ' : '') + '1 millimetre of leaf is drawn 20 metres wide · orange dots are carbon dioxide, dark blue oxygen, pale water vapour · leaf at ' + p.T + ' °C');
  }

  /* ---------- 5 · the willow ---------- */
  const TREE0 = TREE.m0, SOIL0 = TREE.soil, TUB = [3.35, 0], PAN = [1.255, 0.06], JIB = [2.30, 1.05], ARM = Math.hypot(1.05, 1.05), JA = [Math.atan2(-1.05, 1.05), Math.atan2(-0.99, -1.045)], REST = [2.55, 2.3];
  const hangAt = s => { const a = lerp(JA[0], JA[1] - TAU * 0, s); return [JIB[0] + ARM * Math.cos(a), JIB[1] + ARM * Math.sin(a), a]; }, startKg = p => p.weigh === 'dried' ? TREE0 * WIL.dry : TREE0, his = p => p.tap === 60 && p.years === 5 && p.cover && p.dry && p.weigh === 'fresh';
  function drawWillow(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, yr = S.ph ? p.years : S.yr, W = willowAt(p, yr);
    const sc = G.scene(S, 'willow', K => {
      const T = K.T, sky = K.sky({ elevation: 42, clouds: 0.42, r: 60, azimuth: 215 }), land = K.terrain(46, 34, 90, 70, (u, v) => -0.03 + 0.05 * A.noise(u * 34, v * 30, 1) * sm3(0.10, 0.2, Math.abs(v - 0.5) + Math.abs(u - 0.5) * 0.5) + 4.2 * Math.max(0, v - 0.66) * A.fbm(u * 6, 2, 3, 3), (u, v) => { const n = A.fbm(u * 40, v * 34, 3, 5); return n > 0.55 ? '#6C9A48' : n > 0.45 ? '#79A653' : '#86B05E'; });
      const br = canvasOf(512, 256, (x, w, h) => { x.fillStyle = '#C9B9A2'; x.fillRect(0, 0, w, h); for (let j = 0; j < 12; j++) for (let i = -1; i < 9; i++) { const v = 0.82 + 0.36 * A.hash(i, j, 95); x.fillStyle = `rgb(${158 * v | 0},${86 * v | 0},${62 * v | 0})`; x.fillRect(i * 64 + (j % 2) * 32 + 2, j * 21.3 + 2, 60, 17.5); } }), bt = new T.CanvasTexture(br); bt.colorSpace = T.SRGBColorSpace; bt.wrapS = bt.wrapT = T.RepeatWrapping; bt.repeat.set(12, 1.4); K.sc.trash.push(bt); K.box([26, 0.35, 2.1], 'matt', { at: [0, 5.2, 1.0], m: { map: bt, color: '#FFFFFF' }, bevel: 0 }); K.box([26.2, 0.5, 0.12], 'stone', { at: [0, 5.2, 2.1] });
      K.box([24, 0.5, 0.85], 'matt', { at: [0, 4.75, 0.42], m: { color: '#2F5226' }, bevel: 0.1 }); const hd = K.swarm(1500, A.leafGeo(T, 'broad', 0.34, 0.3, 5, 2), 'leaf', { m: { color: '#5E8C42' } }), q0 = new T.Quaternion(), eu = new T.Euler(); for (let i = 0; i < 1500; i++) { const h = k => A.hash(i, k, 96); eu.set(h(4) * 6, h(5) * 6, h(6) * 6); q0.setFromEuler(eu); hd.at(i, (h(1) - 0.5) * 24, 4.42 + h(2) * 0.25, h(3) * 0.98, 1, q0); hd.tint(i, ['#CFE6B4', '#A9CC86', '#E2F0C8'][i % 3]); } hd.done();
      // the balance hangs its two boards from wide irons, so a tree can stand between them; the crane's arm passes above its beam
      const bal = A.balance2(K, { at: [-1.0, 0.06, 0], s: 4.9, w: 0.92, hang: 0.900, deck: [1.95, 1.15], m: 'castIron' }), wt = A.weights(K, { r: 0.55, in: bal.pan[0] }); wt.position.z = bal.pan[0].floor; const tub = A.tub(K, 0.46, 0.60, { at: [TUB[0], TUB[1], 0] }), bar = A.rainBarrel(K, { at: [4.55, 0.35, 0] }), jib = A.jib(K, 5.25, ARM, { at: [JIB[0], JIB[1], 0] });
      const tree = K.group(), wl = A.willow(K, { in: tree, leaves: 40, leaf: 0.20, n1: 22 }), rts = K.group({ in: tree }), rm = K.mat('matt', { color: '#9C7E58', roughness: 0.95 }); for (let i = 0; i < 74; i++) { const a = i * 2.4, big = i < 14, P = [[0, 0, 0.05]]; let q = 0.03, z = 0.02; for (let k = 1; k < 7; k++) { q = Math.min(0.40, q + (big ? 0.085 : 0.06) * (0.6 + 0.8 * A.hash(i, k, 97))); z -= (big ? 0.055 : 0.075) * (0.5 + A.hash(i, k, 197)); const b = a + 0.45 * k * 0.4 * (A.hash(i, k, 297) - 0.5) * 2; P.push([Math.cos(b) * q, Math.sin(b) * q, Math.max(-0.44, z)]); } K.tube(P, big ? 0.022 - 0.008 * A.hash(i, 1, 97) : 0.008 - 0.004 * A.hash(i, 1, 97), rm, { in: rts, steps: 20, seg: 6 }); }
      const sack = K.lathe([[0, 0], [0.22, 0.01], [0.33, 0.12], [0.34, 0.30], [0.25, 0.46], [0.07, 0.56], [0.055, 0.62], [0.10, 0.70], [0, 0.70]], 'matt', { m: { color: '#C9B48C', roughness: 1, bumpMap: K.tex.grainBump(), bumpScale: 1.5 } }), heap = K.lathe([[0.46, 0], [0.36, 0.13], [0.20, 0.26], [0.05, 0.335], [0, 0.34]], 'soil', { in: bal.pan[1], at: [0, 0, bal.pan[1].floor] });
      const eas = K.group({ at: [-0.73, -1.45, 0] }); [-0.72, 0.72].forEach(x => K.rod([x, 0.05, 0], [x * 0.92, 0.22, 1.50], 0.028, 'wood', { in: eas })); K.rod([0, 0.75, 0], [0, 0.22, 1.45], 0.026, 'wood', { in: eas }); const bd = K.group({ in: eas, at: [0, 0.10, 0.88] }); bd.rotation.x = -0.12; K.box([2.12, 0.04, 1.20], 'wood', { in: bd, m: { color: '#8A6742' } }); const ch = K.screen(2.02, 1.10, { in: bd, at: [0, -0.0215, 0], rot: [Math.PI / 2, 0, 0], lit: false, px: 1024 }); K.keep(bd, 2.12, 0.1, 1.20);
      // what the soil lost, true size on its board, and under a hand lens
      const small = A.lostSoil(K, 1, { in: bal.pan[0], at: [0, -0.20, bal.pan[0].floor] }), LR = 0.80, lens = K.group({ in: bal.pan[0], at: [0, -0.30, bal.pan[0].floor + 1.62] }); K.mesh(new T.CircleGeometry(LR, 60).rotateX(Math.PI / 2), 'paper', { in: lens, at: [0, 0.22, 0], m: { color: '#EFE7D4' }, cast: false }); K.mesh(new T.TorusGeometry(LR + 0.01, 0.030, 14, 70).rotateX(Math.PI / 2), 'brass', { in: lens }); [-1, 1].forEach(d => K.rod([d * LR * 0.62, 0, -LR * 0.80], [d * 0.05, 0.10, -1.60], 0.008, 'brass', { in: lens, cast: false })); const near = A.lostSoil(K, 12, { in: lens, at: [-0.09, 0, -0.26] }); K.keep(lens, 1.66, 0.1, 1.66);
      const ties = [0, 1].map(() => K.mesh(new T.TorusGeometry(1, 0.05, 10, 40), 'matt', { in: tree, m: { color: '#C9B48C', roughness: 1 } }));
      const wat = A.drift(K, 70, 0.016, '#9CD6FF'), fall = K.swarm(120, A.leafGeo(T, 'lance', 0.17, 0.4, 5, 2), 'leaf', { m: { color: '#E8C24A' } }), qf = new T.Quaternion(), ef = new T.Euler();
      return (s, gg) => {
        eas.scale.setScalar(gg && gg.w < 480 ? 1.42 : 1); const q = s.p, y = s.ph ? q.years : s.yr, w = willowAt(q, y), run = s.ph === 0 && s.ta > 0; sky.sun(run ? 32 + 20 * Math.sin((y % 1 - 0.45) * TAU) : 42, 215); wl.grow(y, s.ph ? (w.alive ? 0.9 : 0) : w.leaf, w.height, w.radius, s.ph ? 1 : 0); ties.forEach((t, i) => { t.visible = s.ph >= 1 && w.height > 2; t.position.set(0.05, 0, w.height * (i ? 0.74 : 0.55)); const k = w.height * (i ? 0.088 : 0.070); t.scale.set(k, k, k); }); tub.cover.visible = q.cover && s.ph === 0; tub.rootG.visible = s.ph === 0 && y > 0.3; tub.soilMesh.visible = s.ph < 4;
        const withTree = s.ph >= 1 && s.ph <= 3 || s.ph >= 7, sk = s.ph === 4 || s.ph === 5, h = hangAt(s.sw), pz = bal.pan[1].floor + bal.pan[1].position.z, lift = 0.40 * Math.sin(Math.PI * clamp(s.sw, 0, 1)), rs = 0.35 + 0.65 * Math.min(1, Math.sqrt(w.fresh / 60)); rts.scale.set(rs, rs, rs * 0.82); rts.visible = s.ph >= 1; tree.rotation.set(0, 0, 0);
        if (withTree) { const back = s.ph === 7 && s.sw < 0.02; tree.position.set(h[0], h[1], lerp(0.60, pz + 0.36 * rs, s.sw) + lift); if (s.sw >= 1) tree.position.set(bal.pan[1].position.x - 1.0, 0.06, pz + 0.36 * rs); } else if (s.ph >= 4) { tree.position.set(REST[0], REST[1], 0.30); tree.rotation.set(0, -1.45, 0.06); } else tree.position.set(TUB[0], TUB[1], 0.55);
        jib.swing(h[2]); jib.hook(withTree && s.sw < 1 ? Math.min(4.6, tree.position.z + Math.max(0.6, w.height * 0.42)) : sk && s.ph === 4 ? 1.25 + lift : 3.4); sack.visible = s.ph === 4; sack.position.set(h[0], h[1], lerp(0.55, pz + 0.02, s.sw) + lift); heap.visible = s.ph === 5 || s.ph === 6;
        const kg = loadKg(s, w); wt.show(s.ph >= 6 ? 0 : kg * s.wt); const lost = s.soilKg == null ? 0 : SOIL0 - s.soilKg, tiny = lost > 0.002 && lost < 1; bal.tip(s.ph === 2 || s.ph === 5 ? 0.55 * (1 - s.wt) : s.ph === 8 ? 0.55 * s.wt : s.ph === 6 ? 0.55 : 0); small.visible = tiny && s.ph >= 7; const lk = Math.cbrt(Math.max(1e-4, lost / 0.057)); lens.visible = tiny && s.ph >= 7 && lk < 1.4; small.heap(lk); near.heap(lk);
        const fl = q.tap / 120; bar.key.rotation.y = 1.5 * fl; const tx = [bar.position.x + bar.tap[0], bar.position.y + bar.tap[1], bar.tap[2]]; wat.run(run && fl > 0 ? [[...tx, TUB[0] + 0.15, TUB[1] - 0.1, 0.66, 0.25], [...tx, TUB[0] - 0.12, TUB[1] + 0.1, 0.66, 0.3]] : [], fl, s.ta * 0.9);
        const au = run ? (y >= 0.95 ? clamp(1 - Math.abs((y + 0.5) % 1 - 0.55) / 0.10, 0, 1) : 0) : 0, nf = Math.round(120 * au); for (let i = 0; i < nf; i++) { const hh = k => A.hash(i, k, 98), f = (hh(1) + s.ta * 0.35 * (0.7 + 0.6 * hh(2))) % 1; ef.set(s.ta * 3 * hh(3) + i, s.ta * 2 + i, i); qf.setFromEuler(ef); fall.at(i, TUB[0] + (hh(4) - 0.5) * 2 - 1.6 * f + 0.2 * Math.sin(f * 14 + i), (hh(5) - 0.5) * 2 - 0.4 * f, 0.6 + (w.height * 0.9) * (1 - f), 1, qf); } fall.done(nf);
        const T0 = startKg(q), tk = s.treeKg, sk2 = s.soilKg, sg = v => Math.abs(v) < 5e-4 ? 'none' : (v >= 0 ? '+' : '−') + (Math.abs(v) < 0.1 ? f0(Math.abs(v) * 1000) + ' g' : fx(Math.abs(v), 2)); ch.paint([tk, sk2, q.weigh].join(), (x, w2, h2) => { x.fillStyle = '#26332E'; x.fillRect(0, 0, w2, h2); for (let i = 0; i < 60; i++) { x.fillStyle = 'rgba(255,255,255,.025)'; x.fillRect(A.hash(i, 1, 99) * w2, A.hash(i, 2, 99) * h2, 90, 14); } x.textBaseline = 'middle'; const F = '"IBM Plex Sans",sans-serif', cx = [0.03, 0.445, 0.70, 0.985]; x.fillStyle = '#BFD0C6'; x.font = '600 ' + h2 * 0.115 + 'px ' + F; ['', 'start', 'after', 'change'].forEach((t, i) => { x.textAlign = i ? 'right' : 'left'; x.fillText(t, cx[i] * w2, h2 * 0.13); }); [['tree', T0, tk, '#BFE8A0', 2], ['soil', SOIL0, sk2, '#F0CFA0', 2]].forEach((r, i) => { const yy = h2 * (0.40 + 0.29 * i); x.fillStyle = r[3]; x.font = '700 ' + h2 * 0.155 + 'px ' + F; x.textAlign = 'left'; x.fillText(r[0], cx[0] * w2, yy); x.textAlign = 'right'; x.fillText(fx(r[1], r[4]), cx[1] * w2, yy, w2 * 0.235); x.fillText(r[2] == null ? '?' : fx(r[2], r[4]), cx[2] * w2, yy, w2 * 0.235); x.fillText(r[2] == null ? '?' : sg(r[2] - r[1]), cx[3] * w2, yy, w2 * 0.255); }); x.textAlign = 'left'; x.font = '500 ' + h2 * 0.085 + 'px ' + F; x.fillStyle = '#9FB3A8'; x.fillText('weights in kilograms' + (q.weigh === 'dried' ? ' · tree dried' : ''), cx[0] * w2, h2 * 0.92); });
      };
    }, { radius: 5.4, env: 0.6, frame: [[-3.95, -1.6, 0], [5.0, 0.4, 5.1]], frameN: [[-3.75, -1.6, 0], [4.3, 0.4, 5.0]], view: { theta: VIEW.willow[0], phi: VIEW.willow[1] } });
    G.draw(g, S, sc, { bg: '#8DB8DA' }); const h = hangAt(S.sw), L = [], mine = S.ph === 1 || S.ph === 4; if (S.ph === 0) G.handle(g, S, [4.55, 0.35 - 0.62, 0.70], 'tap'); if (mine) { G.handle(g, S, [h[0], h[1], 1.35], 'hook', { r: 16 + 3 * Math.sin(S.ta * 5) }); if (S.sw < 1) pill(g, 'swing it for me'); }
    if (S.ph === 0) { L.push({ at: [4.55, 0.35 - 0.62, 0.70], text: p.tap ? f0(p.tap) + ' litres a week' : 'tap shut', side: 't', r: 12, colour: '#9CD6FF' }); if (!nar) L.push({ at: [TUB[0], TUB[1], 0.6 + W.height * 0.55], text: W.alive ? 'willow' : 'the willow has died', sub: 'about ' + fmtKg(W.fresh), side: 'r', r: 30, colour: '#C6F0A4' }); }
    if (S.ph === 2 && S.treeKg != null) L.push({ at: [PAN[0] + 0.6, 0, 1.0], text: 'tree ' + fmtKg(S.treeKg), side: 'r', r: 20, colour: '#C6F0A4' }); const d = S.soilKg != null ? SOIL0 - S.soilKg : 0, tiny = d > 0.002 && d < 1; if (S.ph === 5 && S.soilKg != null) L.push({ at: [PAN[0], 0, 0.95], text: 'soil ' + fx(S.soilKg, 2) + ' kg', side: 'r', r: 20, colour: '#F0CFA0' }); if (S.ph >= 7 && tiny) L.push({ at: [-3.25, -0.3, Math.cbrt(d / 0.057) < 1.4 ? 3.0 : 0.8], text: 'all the soil lost: ' + f0(d * 1000) + ' g', sub: Math.cbrt(d / 0.057) < 1.4 ? '12 times life size, beside a matchbox' : null, side: 't', r: 4, colour: '#F0CFA0' }); if (S.ph === 8 && S.wt > 0.9 && !tiny) L.push({ at: [-3.25, 0, 0.9], text: d <= 0.0005 ? 'an empty pan: the scales show no loss' : 'less than 2 g of soil', side: 't', r: 6, colour: '#F0CFA0' }); if (S.ph === 8 && S.wt > 0.9 && !nar) { L.push({ at: [PAN[0] + 0.7, 0, 1.6], text: 'what the tree has become', side: 'r', colour: '#C6F0A4' }); }
    G.labels(g, S, L); const gain = S.treeKg != null ? S.treeKg - startKg(p) : 0;
    head(g, S.ta <= 0 ? 'A willow of ' + fx(TREE0, 1) + ' kg in ' + fx(SOIL0, 1) + ' kg of dry soil' : S.ph === 0 ? 'Year ' + Math.min(5, Math.floor(S.yr) + 1) + ': only water is added' + (W.alive ? '' : ', and too little of it: the tree has died') : S.over ? (d > 0.0005 ? 'The tree ' + (gain < 0 ? 'lost ' : 'gained ') + fmtKg(Math.abs(gain)) + '; the soil lost ' + (d < 1 ? 'only ' + f0(d * 1000) + ' g' : fmtKg(d)) : d < -0.0005 ? 'The soil weighs ' + fmtKg(-d) + ' more than at the start' + (p.dry ? ': dust blew in' : ': it is still wet') : 'The soil weighs the same as at the start') : S.ph < 3 ? (S.treeKg != null ? 'The tree now weighs ' + fmtKg(S.treeKg) + (p.weigh === 'dried' ? ' dry' : '') : 'Now weigh the tree: swing it to the balance') : 'Now the soil' + (p.dry ? ', dried again' : ', still damp') + ': swing it to the balance', (his(p) ? 'Van Helmont, 1648 · the years between his two weighings are estimated · ' : 'Van Helmont’s test, changed by you: these weights are estimates · ') + f0(W.litres) + ' litres poured');
  }
  const sm3 = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, canvasOf = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const fmtKg = v => v < 0.0995 ? f0(v * 1000) + ' g' : v < 0.995 ? fx(v, 2) + ' kg' : fx(v, 1) + ' kg';

  /* ---------- 6 · the fair test ---------- */
  const SEED = GROW.dry0, CX = [-0.56, 0.02], BOARD = { x: 0.90, y: 0.04, z: 0.60, w: 1.04, h: 1.04 }, CLAIMS = [['soil', 'It comes mostly from the soil'], ['water', 'It comes from water alone'], ['air', 'It comes from CO₂ and water'], ['every', 'This is true of every plant']], COLS = [['ruled', 'ruled out'], ['cant', 'can’t tell'], ['supported', 'supported']];
  const PX = k => 0.60 + 0.155 * k, PY = i => 0.245 + 0.150 * i, pegAt = (i, k) => [BOARD.x + BOARD.w * (PX(k) - 0.5), BOARD.y - 0.030, BOARD.z + BOARD.h * (0.5 - PY(i))], CHK = [0.80, 0.822];
  const rootSay = { soil: 'good soil', minerals: 'clear water with minerals', plain: 'plain clear water', dry: 'dry soil' };
  /* which run would settle a claim, in words */
  const needSay = m => !m ? '' : m.co2B === 0 ? 'try no CO₂' : m.root === 'dry' ? 'try dry soil' : 'try no soil';
  const judged = (S, id) => { const V = verdicts(S.log)[id], mine = S.p['v_' + id]; return { ok: V.status === mine, need: needSay(V.missing), status: V.status }; };
  /* the claims board: the same picture on the stage and, large, on a phone */
  function sayVerdict(S, id) {
    const J = judged(S, id), mine = S.p['v_' + id]; if (J.ok) return [true, mine === 'cant' ? 'right: can’t tell yet' : mine === 'ruled' ? 'right: ' + (id === 'soil' ? 'no soil, yet it grew' : 'no CO₂, no growth') : 'right: it took both'];
    return [false, J.status === 'cant' ? 'too soon: ' + (id === 'every' ? 'one kind of plant' : J.need || 'one more run') : mine === 'cant' ? 'your runs tell you more' : 'your runs say no'];
  }
  function paintBoard(S, x, W, H) {
    const p = S.p, F = '"IBM Plex Sans",sans-serif', INK = '#25303D'; x.fillStyle = '#F2ECDD'; x.fillRect(0, 0, W, H); x.fillStyle = INK; x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = '700 ' + H * 0.056 + 'px ' + F; x.fillText('What is a plant made from?', W * 0.03, H * 0.050); x.textAlign = 'center'; x.font = '700 ' + H * 0.034 + 'px ' + F; COLS.forEach((c, k) => { x.fillStyle = 'rgba(37,48,61,.07)'; x.fillRect(W * (PX(k) - 0.074), H * 0.170, W * 0.148, H * 0.60); x.fillStyle = INK; x.fillText(c[1], W * PX(k), H * 0.135, W * 0.142); });
    CLAIMS.forEach((c, i) => {
      const y = H * PY(i), w = c[1].split(' '), cut = Math.ceil(w.length / 2), J = p.check ? sayVerdict(S, c[0]) : null, up = J ? 0.040 : 0.022; if (i) { x.fillStyle = 'rgba(37,48,61,.28)'; x.fillRect(W * 0.03, H * (PY(i) - 0.075), W * 0.945, 2); }
      x.textAlign = 'left'; x.fillStyle = INK; x.font = '700 ' + H * 0.042 + 'px ' + F; x.fillText(w.slice(0, cut).join(' '), W * 0.03, y - H * up, W * 0.47); x.fillText(w.slice(cut).join(' '), W * 0.03, y - H * up + H * 0.044, W * 0.47);
      if (J) { x.font = '700 ' + H * 0.041 + 'px ' + F; x.fillStyle = J[0] ? '#23713A' : '#A83A28'; x.fillText((J[0] ? '✓ ' : '✗ ') + J[1], W * 0.03, y + H * 0.050, W * 0.485); }
      COLS.forEach((q, k) => { x.beginPath(); x.arc(W * PX(k), y, H * 0.012, 0, TAU); x.fillStyle = 'rgba(37,48,61,.35)'; x.fill(); });
    });
    x.fillStyle = p.check ? '#D9E8D4' : '#2F6D45'; x.beginPath(); x.roundRect(W * 0.60, H * 0.786, W * 0.385, H * 0.072, 14); x.fill(); x.fillStyle = p.check ? '#23713A' : '#FFFFFF'; x.textAlign = 'center'; x.font = '700 ' + H * 0.040 + 'px ' + F; x.fillText(p.check ? 'checked' : 'check my verdicts', W * 0.7925, H * 0.823, W * 0.36);
    x.fillStyle = INK; x.textAlign = 'left'; x.font = '700 ' + H * 0.038 + 'px ' + F; x.fillText('Finished runs: B grew, A grew', W * 0.03, H * 0.823, W * 0.55); const lg = S.log.slice(-3); if (!lg.length) x.fillText('none yet', W * 0.03, H * 0.885); lg.forEach((r, i) => { const y = H * (0.880 + 0.044 * i); x.textAlign = 'left'; x.fillText('B: ' + runSay(r), W * 0.03, y, W * 0.68); x.textAlign = 'right'; x.fillText(fx(Math.max(0, r.gainB), 1) + ' g, ' + fx(r.gainA, 1) + ' g', W * 0.975, y, W * 0.25); });
  }
  const PEG = ['#E2574C', '#3F8FD8', '#3FA65A', '#E8B23C'];
  function drawFair(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, F = S.f;
    const sc = G.scene(S, 'fair' + p.root + p.light + p.co2B, K => {
      const T = K.T; { const lb = K.lab({ w: 3.0, d: 1.0, at: [0.22, -0.02, 0] }); lb.wall.scale.set(1.5, 1.5, 1.7); lb.wall.position.z = 0.75; lb.wall.position.x += 0.55; } const pl = CX.map((x, i) => { const r = i ? p.root : 'soil', wet = r === 'minerals' || r === 'plain', pot = K.jar(0.078, 0.27, { at: [x, 0.05, 0.03] }); if (!wet) { const e = K.cyl(0.0745, 0.245, 'soil', { at: [x, 0.05, 0.035], m: r === 'dry' ? { color: '#F2DCBC' } : undefined }); ['map', 'bumpMap'].forEach(k => { const t = e.material[k].clone(); t.repeat.set(5, 2.4); t.needsUpdate = true; e.material[k] = t; K.sc.trash.push(t); }); } else pot.fill(0.245, r === 'minerals' ? '#A8DCF0' : '#CFEAF4', 0.30); K.cyl(0.215, 0.018, 'aluminium', { at: [x, 0.05, 0.300], m: { color: '#C9D0D6' } }); K.lathe([[0, 0], [0.115, 0], [0.115, 0.006], [0.10, 0.024], [0, 0.024]], 'castIron', { at: [x, 0.05, 0] });
        K.vessel([[0.198, 0], [0.198, 0.50], [0.19, 0.535], [0.12, 0.575], [0.03, 0.59]], { at: [x, 0.05, 0.318], t: 0.003, lip: false, m: { opacity: 0.035, userData: { rim: 0.42 } } }); K.lathe([[0.199, 0], [0.206, 0], [0.206, 0.014], [0.199, 0.014]], 'rubber', { at: [x, 0.05, 0.318] }); K.cyl(0.032, 0.022, 'chrome', { at: [x, 0.05, 0.905] }); const h = K.group(); return { h, x, s: A.seedling(K, { in: h, z0: 0.245, rd: 0.215, rr: 0.068, h: 0.38, L: 0.155, turn: i * 0.3, rootColour: r === 'dry' ? '#B8A98A' : '#F6F1E2' }) }; });
      const lamps = CX.map((x, i) => { const on = !i || p.light; K.rod([x, 0.36, 0], [x, 0.36, 1.10], 0.008, 'chrome'); K.box([0.09, 0.16, 0.012], 'castIron', { at: [x, 0.36, 0.006] }); K.rod([x, 0.37, 1.09], [x, 0.05, 1.09], 0.007, 'chrome'); K.lathe([[0.11, 0], [0.115, 0.004], [0.05, 0.05], [0.02, 0.06], [0, 0.06]], 'gloss', { at: [x, 0.05, 1.03], m: { color: '#E8ECEF', side: T.DoubleSide } }); K.mesh(new T.CircleGeometry(0.105, 32), new T.MeshBasicMaterial({ color: on ? '#FFF6DC' : '#2A2E33', toneMapped: false }), { at: [x, 0.05, 1.032], rot: [Math.PI, 0, 0], cast: false }); if (on) { K.glow('#FFF0C8', 0.42, { at: [x, 0.05, 1.025], alpha: 0.55 }); A.shaft(K, 0.17, 0.09, 0.62, { at: [x, 0.05, 0.40] }).set(0.10, '#FFF0C8'); } });
      // no light: a hood of black felt over the whole chamber, with a flap folded back in front so that we can look in
      if (!p.light) { const g1 = new T.LatheGeometry([[0.235, 0.29], [0.235, 0.93], [0.21, 0.985], [0, 0.99]].map(v => new T.Vector2(v[0], v[1])), 60, 0.62, TAU - 1.24); g1.rotateX(Math.PI / 2); K.mesh(g1, 'matt', { at: [CX[1], 0.05, 0], m: { color: '#15171B', roughness: 1, side: T.DoubleSide } }); }
      // chamber B's air: a valve that takes CO2 out or adds it, and the pipe
      const vx = CX[1] + 0.285; K.lathe([[0, 0], [0.030, 0], [0.032, 0.006], [0.032, 0.17], [0.016, 0.195], [0.016, 0.21], [0, 0.21]], 'gloss', { at: [vx, 0.0, 0], m: { color: '#4C5B6A' } }); K.tube([[vx, 0, 0.20], [vx, 0, 0.28], [vx - 0.05, 0.03, 0.36], [CX[1] + 0.19, 0.04, 0.36]], 0.0075, 'rubber', { m: { color: '#2B333D' } }); const dial = K.group({ at: [vx, -0.033, 0.125] }); K.cyl(0.034, 0.010, 'brass', { in: dial, dir: [0, -1, 0] }); K.box([0.007, 0.010, 0.052], 'castIron', { in: dial, at: [0, -0.013, 0.006] });
      // steel dishes for the dried plants, on the panels that weigh them and count their carbon
      const dish = CX.map(x => { const q = K.group({ at: [x, -0.255, 0] }); K.lathe([[0, 0.004], [0.150, 0.004], [0.164, 0.022], [0.168, 0.022], [0.154, 0], [0, 0]], 'steel', { in: q }); K.cyl(0.022, 0.30, 'chrome', { in: q, at: [0, 0, -0.30], bevel: 0 }); return q; }), M = CX.map((x, i) => A.panel(K, i ? 'B: ' + (diffs(p).map(d => d.replace(' in its air', '').replace('roots in ', '')).join(', ') || 'same as A') : 'A: never changed', { at: [x, -0.40, 0], w: 0.42, h: 0.205 }));
      const b = BOARD, bg = K.group(); [-1, 1].forEach(d => K.rod([b.x + d * b.w * 0.44, b.y + 0.05, 0], [b.x + d * b.w * 0.44, b.y + 0.02, b.z + b.h * 0.3], 0.009, 'chrome', { in: bg })); K.box([b.w + 0.03, 0.018, b.h + 0.03], 'wood', { in: bg, at: [b.x, b.y, b.z] }); const scn = K.screen(b.w, b.h, { in: bg, at: [b.x, b.y - 0.0098, b.z], rot: [Math.PI / 2, 0, 0], lit: false, px: 1536 }), pegs = CLAIMS.map((c, i) => { const q = K.group({ in: bg }); K.sphere(0.018, 'gloss', { in: q, m: { color: PEG[i] } }); K.rod([0, 0, 0], [0, 0.022, 0], 0.003, 'chrome', { in: q }); return q; }), inn = A.drift(K, 60, 0.0042, CO2);
      return (s, gg) => {
        const q = s.p, f = s.f, big = 10; bg.visible = !gg || gg.w >= 640; pl.forEach((o, i) => { const P = i ? f.B : f.A, k = clamp((P.dry - 0.1) / big, 0, 1.15), away = !i ? 1 : clamp(P.live == null ? 1 : P.live, 0, 1) * (q.root === 'dry' && i ? clamp(1 - f.t / 9, 0, 1) : 1) * (i && !q.light ? clamp(1 - f.t / 14, 0, 1) : 1) * (i && q.co2B < 20 ? clamp(1 - f.t / 18, 0.05, 1) : 1), D = s.dry, up = ease(D / 0.45), dn = ease((D - 0.45) / 0.55); o.s.grow(k, away, ease((D - 0.1) / 0.6)); const z = 0.03 + 0.62 * up * (1 - dn) + 0.10 * Math.sin(Math.PI * dn); o.h.position.set(lerp(o.x, o.x - 0.13 - 0.10 * k, dn), lerp(0.05, -0.255, dn), lerp(z, 0.255, dn)); o.h.rotation.set(0, 1.50 * dn, 0); const sc2 = 1 - 0.28 * dn; o.h.scale.setScalar(sc2); if (dn > 0) o.h.position.x -= 0.245 * sc2 * dn * 0.35; dish[i].position.z = 0.225 * ease(D / 0.4); });
        dial.rotation.y = lerp(-2.2, 2.2, q.co2B / 200); M.forEach((m, i) => { const P = i ? f.B : f.A, on = s.over; const sm = gg && gg.w < 480; m.scale.setScalar(sm ? 1.24 : 1); m.position.y = sm ? -0.47 : -0.40; m.position.x = CX[i] - (sm ? 0.075 : 0); const fz = sm ? 0.80 : 0.62; m.show([['dried plant', on ? fx(P.dry, 1) : '?', 'g', '#C6F0A4', fz], [sm ? 'carbon in' : 'carbon from the air', on ? fx(Math.max(0, P.net), 1) : '?', 'g', '#FFB46E', fz], [sm ? 'new carbon' : 'new carbon in it', on ? fx(Math.max(0, P.carbonInPlant - SEED * GROW.carbon), 1) : '?', 'g', '#FFD9B0', fz]]); });
        const w = [CX[1] + 0.19, 0.04, 0.36], rate = f.t > 0 && f.t < q.days ? 0.15 + 0.85 * Math.min(1, q.co2B / 200) : 0; inn.run(q.co2B > 0 ? [[...w, CX[1] - 0.05, 0.10, 0.62, 0.08], [...w, CX[1] + 0.06, 0.02, 0.55, 0.05], [...w, CX[1] - 0.03, 0.0, 0.72, 0.03]] : [], rate, s.ta * 0.4);
        pegs.forEach((h, i) => { const at = pegAt(i, COLS.findIndex(c => c[0] === q['v_' + CLAIMS[i][0]])); h.position.set(at[0], at[1], at[2]); }); scn.paint(JSON.stringify([s.log, CLAIMS.map(c => q['v_' + c[0]]), q.check]), (x, W, H) => paintBoard(s, x, W, H));
      };
    }, { radius: 1.15, frame: [[-0.80, -0.48, 0], [1.44, 0.05, 1.13]], frameN: g.w < 480 ? [[-0.80, -0.50, -0.14], [0.36, 0.05, 1.20]] : [[-0.80, -0.48, -0.10], [0.36, 0.05, 1.05]], view: { theta: VIEW.fair[0], phi: VIEW.fair[1] } });
    G.draw(g, S, sc, { bg: BG }); const vx = CX[1] + 0.285; let open = null; if (nar) { open = K0.cardSlot(g, S, 'What is a plant made from?', 300); const c = (S._chips || [])[0]; if (!open && c && S.over && S.oT > 5) { const t = g.ctx; t.save(); t.strokeStyle = '#FFD36B'; t.lineWidth = 2 + Math.sin(S.oT * 5); t.beginPath(); t.roundRect(c.x0 - 3, c.y0 - 3, c.x1 - c.x0 + 6, c.y1 - c.y0 + 6, 8); t.stroke(); t.restore(); } }
    if (!open) G.handle(g, S, [vx, -0.04, 0.125], 'valve'); S.pegXY = null; if (!nar) { CLAIMS.forEach((c, i) => G.handle(g, S, pegAt(i, COLS.findIndex(q => q[0] === p['v_' + c[0]])), 'peg' + i, { r: 12 })); const a = G.at(S, [BOARD.x + BOARD.w * (CHK[0] - 0.5), BOARD.y - 0.02, BOARD.z + BOARD.h * (0.5 - CHK[1])]); [-26, 0, 26].forEach(d => g.handle(a.x + d, a.y, 15, 'check')); }
    if (!open) G.labels(g, S, []);
    else { const w = Math.min(open.w, g.h - open.y - (g.w > 520 ? 8 : 44)), x0 = g.w > 520 ? g.w - w - 10 : (g.w - w) / 2, y0 = open.y, c = S.bdc || (S.bdc = document.createElement('canvas')), key = JSON.stringify([S.log, CLAIMS.map(q => p['v_' + q[0]]), p.check]); if (S.bdk !== key) { S.bdk = key; c.width = c.height = 1000; paintBoard(S, c.getContext('2d'), 1000, 1000); } g.ctx.drawImage(c, x0, y0, w, w); S.pegXY = CLAIMS.map((q, i) => COLS.map((d, k) => [x0 + w * PX(k), y0 + w * PY(i)])); CLAIMS.forEach((q, i) => { const k = COLS.findIndex(d => d[0] === p['v_' + q[0]]), a = S.pegXY[i][k], t = g.ctx; t.beginPath(); t.arc(a[0], a[1], 8, 0, TAU); t.fillStyle = PEG[i]; t.fill(); t.strokeStyle = '#C99A2E'; t.lineWidth = 2.4; t.beginPath(); t.arc(a[0], a[1], 12, 0, TAU); t.stroke(); g.handle(a[0], a[1], 15, 'peg' + i); }); [-34, 0, 34].forEach(d => g.handle(x0 + w * 0.79 + d, y0 + w * CHK[1], 15, 'check')); }
    const ga = F.A.gain, gb = F.B.gain; head(g, S.ta <= 0 ? 'Two seedlings, the same size' + (diffs(p).length ? '. Only B will be changed' : ', treated alike') : S.over ? 'Dried and weighed: A grew ' + fx(ga, 1) + ' g, B ' + (gb < 0.05 ? 'did not grow' : 'grew ' + fx(gb, 1) + ' g') : F.t >= p.days - 1e-6 ? 'Day ' + p.days + ': both plants are taken out, dried and weighed' : 'Day ' + Math.floor(F.t + 1e-6) + ' of ' + p.days + ': watch the two plants', 'A has good soil, water, light and normal air · ' + (diffs(p).length ? 'B has ' + diffs(p).join(' and ') : 'nothing is different for B'));
  }
  const diffs = p => [p.co2B !== 100 ? (p.co2B === 0 ? 'no CO₂ in its air' : p.co2B + ' % of normal CO₂') : null, p.root !== 'soil' ? 'roots in ' + rootSay[p.root] : null, !p.light ? 'no light' : null].filter(Boolean);
  const runSay = r => { const d = diffs(r); return (d.length ? d.join(' + ') : 'nothing changed') + ', ' + r.days + ' days'; };

  /* the line under the headline: whole facts only, as many as fit */
  function head(g, t, sub) { const x = g.ctx; x.save(); x.font = '500 12px "IBM Plex Sans",sans-serif'; while (g.w >= 640 && sub.includes(' · ') && x.measureText(sub).width > g.w - 28) sub = sub.slice(0, sub.lastIndexOf(' · ')); x.restore(); kit().header(g, t, sub); }
  function drawStage(S, g) { S.gw = g.w; ({ room: drawRoom, spot: drawSpot, atoms: drawAtoms, leaf: drawLeaf, willow: drawWillow, fair: drawFair })[S.p.setup](S, g); }

  /* the gold rings */
  function onDrag(S, e) {
    const p = S.p, set = (k, v) => { if (p[k] !== v) { p[k] = v; setup(S); } };
    if (e.phase === 'start') { S.grab = true; const PD = PREDICT[p.setup]; if (!S.fz && PD) S.dz = Object.assign({ k: p.setup }, snap(PD.raw, S)); if (e.id === 'auto') { S.do = true; return; } if (e.id === 'check') { p.check = !p.check; return; } S.acc = 0; S.v0 = Object.assign({}, p); S.held = -1; if (/^atom/.test(e.id)) { S.held = +e.id.slice(4); S.idle = 0; } if (e.id === 'sun' || e.id === 'hook') S.pull = true; if (/^plate/.test(e.id)) { S.held = 100 + +e.id.slice(5); S.pl8 = plateAt(S.held - 100, S.gw < 640); } return; }
    if (e.phase === 'end') { S.dz = null; S.grab = false; if (p.setup === 'atoms' && !(S.apart > 0) && S.held < 0) setup(S); if (S.held >= 100) { let best = -1, bd = 1e9; [0, 1, 2, 3].forEach(i => { const c = colPos(S.gw < 640), a = window.GL3.at(S, [c[0] + ((i + 0.5) / 4 * 0.94 - 0.47) * 1.5 * c[2], c[1] - 0.05, 0.75 * c[2]]), d = Math.hypot(a.x - e.x, (a.y - e.y) * 0.45); if (d < bd) { bd = d; best = i; } }); if (bd < 46) p['n' + (best + 1)] = NAMES[S.held - 100]; S.held = -1; return; } if (S.held >= 0 && S.A) { const q = S.A.Q[S.held]; let best = -1, bd = 34; S.A.F.forEach((f, k) => { if (f.by != null || f.el !== q.el) return; if (p.tag !== 'none' && q.el === 'O' && (q.src === 'water') !== (f.kind === 'O2')) return; const a = window.GL3.at(S, f.at), d = Math.hypot(a.x - e.x, a.y - e.y); if (d < bd) { bd = d; best = k; } }); if (best >= 0) { seat(S, S.held, best); S.manual++; } } S.held = -1; S.idle = 0; S.pull = false; return; }
    if (e.phase !== 'move') return;
    if (e.id === 'leaves') { const v = along(S, [RAIL[0], RAIL[2], RAIL[3]], [RAIL[1], RAIL[2], RAIL[3]], e) * 40; set('leaf', v < 3 ? Math.round(v * 2) / 2 : Math.round(v)); }
    if (e.id === 'lamp') set('lamp', Math.round(along(S, [-2.30, -1.56, LAMPZ[0]], [-2.30, -1.56, LAMPZ[1]], e) * 20) * 5);
    if (e.id === 'spot1' || e.id === 'spot2') { const [a, b] = pick(S, e, [0, 0, -0.62], [1, 0, 0], [0, 1, 0]), i = e.id.slice(4); p['x' + i] = clamp(Math.round(a / U), -70, 70); p['z' + i] = clamp(Math.round(b / U), -22, 22); if (S.ta > 0) { S.b = S.b; } }
    if (e.id === 'co2' || e.id === 'water') { S.acc += e.dx - e.dy; set(e.id, clamp(Math.round(S.v0[e.id] + S.acc / 14), 0, 12)); }
    if (S.held >= 100) { const y = plateAt(S.held - 100, S.gw < 640)[1], [a, b] = pick(S, e, [0, y, 0], [1, 0, 0], [0, 0, 1]); S.pl8 = [a, y, Math.max(0.10, b)]; return; }
    if (S.held >= 0 && S.A) { const q = S.A.Q[S.held], [a, b] = pick(S, e, [0, -0.02, 0], [1, 0, 0], [0, 0, 1]); q.x = [clamp(a, -0.72, 0.8), -0.02, clamp(b, 0.02, 0.62)]; S.idle = 0; }
    if (e.id === 'sun') { const v = along(S, [SUNR[0], SUNR[1], SUNR[2]], [SUNR[0], SUNR[1], SUNR[3]], e) * 100; if (S.ta === 0) set('sun', clamp(Math.round(v), 0.5, 50)); else if (S.over) S.sunFree = Math.round(v); else if (S.tw < 1 && p.sun > 0) { const a = p.sun, b = a * LK(p); S.tw = Math.max(S.tw, clamp((v - a) / (b - a), 0, 1)); if (S.tw > 0.93) S.tw = 1; } }
    if (e.id === 'guard') p.pore = clamp(Math.round(((pick(S, e, [0, -0.20, 0.16], [1, 0, 0], [0, 0, 1])[0] - 0.115) / 0.11 * 10) * 2) / 2, 0, 10);
    if (e.id === 'tap') { S.acc -= e.dy - e.dx; set('tap', clamp(Math.round((S.v0.tap + S.acc * 0.6) / 5) * 5, 0, 120)); }
    if (e.id === 'hook' && (S.ph === 1 || S.ph === 4)) { S.idle = 0; let best = 0, bd = 1e9; for (let i = 0; i <= 40; i++) { const h = hangAt(i / 40), a = window.GL3.at(S, [h[0], h[1], 1.35]), d = Math.abs(a.x - e.x); if (d < bd) { bd = d; best = i / 40; } } S.sw = best; if (best > 0.97) { S.sw = 1; S.pull = false; } }
    if (e.id === 'valve') { S.acc += e.dx - e.dy; set('co2B', clamp(Math.round((S.v0.co2B + S.acc) / 10) * 10, 0, 200)); }
    if (/^peg/.test(e.id)) { const i = +e.id.slice(3); let best = 1, bd = 1e9; COLS.forEach((c, k) => { const a = window.GL3.at(S, pegAt(i, k)), ax = S.pegXY ? S.pegXY[i][k][0] : a.x, d = Math.abs(ax - e.x); if (d < bd) { bd = d; best = k; } }); if (p['v_' + CLAIMS[i][0]] !== COLS[best][0]) p.check = false; p['v_' + CLAIMS[i][0]] = COLS[best][0]; }
  }
  function onPointer(S, x, y, down, type) { if (type === 'pointerdown' && kit()) kit().chipHit(S, x, y); }

  /* ============================================================
     THE GRAPHS
     ============================================================ */
  const dots = (P, R, c) => R.forEach(q => P.dot(q[0], q[1], 5, c, '#0B0F18')), whole = (S, R) => R.length >= 3 || S.p.curve;
  const wait = (P, x, y, t) => P.tag(x, y, t, '#A9B6D3', 'left', 0), CV = {}, memo = (k, f) => CV[k] || (CV[k] = f());
  function plot1(S, g) {
    const p = S.p, K = kit(), H = S.hist;
    if (p.setup === 'room') {
      const ym = Math.max(0.6, ...H.map(q => q[1])) * 1.12, Kk = K.plotKey(g, [{ c: CO2, label: 'carbon dioxide in the air' }, { c: '#FF7A6A', label: 'the limit at work', dash: [4, 3] }]), P = g.Plot({ xmin: 0, xmax: 24, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'hours since the door closed', ylabel: '% of the air', xticks: [0, 6, 12, 18, 24], xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(1) }).frame();
      P.clip(() => { P.hline(0.5, 'rgba(255,122,106,.7)', [4, 3]); P.line(H.map(q => [q[0], q[1]]), CO2, 2.6); if (H.length) { const e = H[H.length - 1]; P.dot(e[0], e[1], 4.5, CO2, '#0B0F18'); } }); Kk.draw(P); return;
    }
    if (p.setup === 'spot') {
      const ym = Math.max(40, ...H.map(q => Math.max(q[1], q[2]))) * 1.12, rb = p.rainbow, Kk = K.plotKey(g, rb ? [{ c: '#B8E89A', box: true, label: 'bacteria beside the thread, by colour of light' }] : [{ c: '#FFD36B', label: 'at spot 1' }, { c: '#7CC7FF', label: 'at spot 2' }]);
      if (rb) { const B = bactBands(S.b, 25), top = Math.max(20, ...B) * 1.15, P = g.Plot({ xmin: 400, xmax: 700, ymin: 0, ymax: top, pad: { t: Kk.t }, xlabel: 'colour of the light, nm (violet to red)', ylabel: 'bacteria', xticks: [400, 500, 600, 700], xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => B.forEach((n, i) => P.bar(412.5 + i * 25, n, 10, 0, nmHex(412.5 + i * 25)))); Kk.draw(P); return; }
      const P = g.Plot({ xmin: 0, xmax: 20, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'seconds', ylabel: 'bacteria close by', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { P.line(H.map(q => [q[0], q[1]]), '#FFD36B', 2.6); P.line(H.map(q => [q[0], q[2]]), '#7CC7FF', 2.6); }); Kk.draw(P); return;
    }
    if (p.setup === 'atoms') {
      const A = S.A, out = { C: 0, H: 0, O: 0 }; A.F.forEach(f => { if (f.kind === 'sugar' && f.by != null && A.Q[f.by].fly >= 1) out[f.el]++; }); const need = 1, rows = [['C', 'carbon', 6 * A.nS], ['H', 'hydrogen', 12 * A.nS], ['O', 'oxygen', 6 * A.nS]], Kk = K.plotKey(g, [{ c: 'rgba(169,182,211,.45)', box: true, label: 'places in the sugar' }, { c: '#7CF0B0', box: true, label: 'filled' }]), P = g.Plot({ xmin: -0.6, xmax: 2.6, ymin: 0, ymax: 13 * A.nS, pad: { t: Kk.t }, xticks: [0, 1, 2], xfmt: v => rows[v] ? rows[v][1] : '', ylabel: 'atoms', yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => rows.forEach((r, i) => { P.bar(i, r[2] * need, 0.32, 0, 'rgba(169,182,211,.30)'); if (out[r[0]]) P.bar(i, out[r[0]], 0.32, 0, '#7CF0B0'); })); Kk.draw(P); return;
    }
    if (p.setup === 'leaf') {
      const t1 = Math.max(20, S.ta * 1.05), x0 = H.length ? Math.max(0, Math.min(H[0][0], t1 - 60)) : 0, ys = H.map(q => q[1]), ym = Math.max(4, ...ys) * 1.25, y0 = Math.min(0, ...ys) * 1.2, Kk = K.plotKey(g, [{ c: SUG, label: 'sugar made, mg an hour' }]), P = g.Plot({ xmin: x0, xmax: t1, ymin: y0, ymax: ym, pad: { t: Kk.t }, xlabel: 'seconds', ylabel: 'mg an hour', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { if (y0 < 0) P.hline(0, 'rgba(201,212,234,.5)', [3, 3]); P.line(H.map(q => [q[0], q[1]]), SUG, 2.6); }); Kk.draw(P); return;
    }
    if (p.setup === 'willow') {
      const dk = p.weigh === 'dried' ? WIL.dry : 1, ym = Math.max(100, ...H.map(q => q[1])) * 1.1, Kk = K.plotKey(g, [{ c: '#A9E08A', label: (dk < 1 ? 'dry part of the tree, kg' : 'tree, kg') + ' (estimated between the weighings)' }, { c: '#D9A860', label: 'dry soil, kg' }]), P = g.Plot({ xmin: 0, xmax: 5, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'years', ylabel: 'kilograms', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(H.map(q => [q[0], q[1] * dk]), '#A9E08A', 2.6); if (S.soilKg == null) P.tag(2.6, SOIL0 + 6, 'soil: weighed at the end', '#D9A860', 'left', 0); else P.line([[0, SOIL0], [p.years, S.soilKg]], '#D9A860', 2.6); }); Kk.draw(P); return;
    }
    const ym = Math.max(2, ...H.map(q => Math.max(q[1], q[2]))) * 1.12, Kk = K.plotKey(g, [{ c: '#A9E08A', label: 'plant A' }, { c: '#FFC56B', label: 'plant B' }]), P = g.Plot({ xmin: 0, xmax: p.days, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'days', ylabel: 'dry grams', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
    P.clip(() => { P.line(H.map(q => [q[0], q[1]]), '#A9E08A', 2.6); P.line(H.map(q => [q[0], q[2]]), '#FFC56B', 2.6, [6, 3]); }); Kk.draw(P);
  }
  const nmHex = nm => (typeof window !== 'undefined' && window.A3_7C ? window.A3_7C.nmColour(nm) : '#B8E89A');
  function plot2(S, g) {
    const p = S.p, K = kit();
    if (p.setup === 'room') {
      const k = roomCond(p), R = ownRuns(S, k), full = whole(S, R), C = full ? memo('r' + k, () => [0, 1, 2.5, 5, 7.5, 10, 12.5, 15, 17.5, 20, 22.5, 25, 30, 35, 40].map(a => [a, roomEnd(Object.assign({}, p, { leaf: a })).co2pct])) : [], Kk = K.plotKey(g, [{ c: '#FFFFFF', dot: true, label: 'your runs, after one day' }].concat(full ? [{ c: '#A9E08A', label: 'every amount of leaves' }] : [])), P = g.Plot({ xmin: 0, xmax: 40, ymin: 0, ymax: 2.1, pad: { t: Kk.t }, xlabel: 'square metres of leaves', ylabel: 'CO₂, % of the air', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(1) }).frame();
      P.clip(() => { if (!R.length && !full) return wait(P, 4, 1.1, 'each run you finish adds a dot'); if (full) P.line(C, '#A9E08A', 2.6); dots(P, R, '#FFFFFF'); if (!full) wait(P, 14, 1.95, 3 - R.length + ' more for the whole curve'); }); Kk.draw(P); return;
    }
    if (p.setup === 'spot') {
      const Kk = K.plotKey(g, [{ c: '#B8E89A', label: p.rainbow ? 'share of the light that one layer ' + (p.alga === 'red' ? 'puts to work' : 'takes in') : 'share of the light one ribbon takes in' }]), P = g.Plot({ xmin: 400, xmax: 700, ymin: 0, ymax: 100, pad: { t: Kk.t }, xlabel: 'colour of the light, nm (violet to red)', ylabel: '%', xticks: [400, 500, 600, 700], xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { if (!S.over) return wait(P, 440, 50, 'shows when the run is over'); for (let n = 400; n < 700; n += 5) P.line([[n, 100 * workAbs(n, p.rainbow ? p.alga : 'green')], [n + 5, 100 * workAbs(n + 5, p.rainbow ? p.alga : 'green')]], nmHex(n + 2.5), 3.4); if (!p.rainbow) P.dot(p.nm, 100 * (1 - Math.pow(10, -odOf(p.nm) / 2)), 6, '#FFFFFF', '#0B0F18'); }); Kk.draw(P); return;
    }
    if (p.setup === 'atoms') {
      const c = co2In(p), tg = p.tag !== 'none', Kk = K.plotKey(g, [{ c: SUG, dot: true, label: tg ? 'whole sugars from 6 CO₂' : 'whole sugars from ' + c + ' CO₂' }]), P = g.Plot({ xmin: 0, xmax: 12, ymin: 0, ymax: 2.4, pad: { t: Kk.t }, xlabel: 'water molecules put in', ylabel: 'whole sugars', xticks: [0, 2, 4, 6, 8, 10, 12], yticks: [0, 1, 2], xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { if (!S.over) return wait(P, 2.5, 1.2, 'shows when the building is done'); for (let w = 0; w <= 12; w++) { const n = tg ? (w >= 12 ? 1 : 0) : atomsOf({ co2: p.co2, water: w, tag: 'none' }).sugars; P.dot(w, n, w === waterIn(p) ? 7 : 4, w === waterIn(p) ? '#FFFFFF' : SUG, '#0B0F18'); } }); Kk.draw(P); return;
    }
    if (p.setup === 'leaf') {
      const e = eff(S), ax = { sun: ['light, % of full sun', 100, 'sun'], T: ['temperature of the leaf, °C', 45, 'T'], ca: ['carbon dioxide in the air, %', 0.1, 'ca'], pore: ['pore, µm open', 10, 'pore'] }[p.graph], x0 = p.graph === 'T' ? 5 : 0, q0 = Object.assign({}, e), key = p.graph + others(e, p.graph), R = ownRuns(S, 'leaf' + key), full = whole(S, R), C = full ? memo('l' + key, () => { const o = []; for (let i = 0; i <= 60; i++) { const x = x0 + (ax[1] - x0) * i / 60; q0[ax[2]] = x; o.push([x, leafNow(q0).sugar]); } return o; }) : [], ys = C.concat(R).map(q => q[1]), hi = Math.max(8, ...ys) * 1.15, lo = Math.min(0, ...ys) * 1.15, Kk = K.plotKey(g, [{ c: '#FFFFFF', dot: true, label: 'your readings' }].concat(full ? [{ c: SUG, label: 'the whole curve' }] : [])), P = g.Plot({ xmin: x0, xmax: ax[1], ymin: lo, ymax: hi, pad: { t: Kk.t }, xlabel: ax[0], ylabel: 'mg an hour', xfmt: v => ax[1] < 1 ? v.toFixed(2) : v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { if (!R.length && !full) return wait(P, x0 + (ax[1] - x0) * 0.08, hi * 0.5, 'your readings appear here'); if (lo < 0) P.hline(0, 'rgba(201,212,234,.5)', [3, 3]); if (full) P.line(C, SUG, 2.6); dots(P, R.slice(-12), '#FFFFFF'); }); Kk.draw(P); return;
    }
    if (p.setup === 'willow') {
      const gain = S.treeKg == null ? null : S.treeKg - (p.weigh === 'dried' ? TREE0 * WIL.dry : TREE0), lost = S.soilKg == null ? null : SOIL0 - S.soilKg, ym = Math.max(10, Math.abs(gain || 0), Math.abs(lost || 0)) * 1.25, lo = Math.min(0, gain || 0, lost || 0) * 1.25, Kk = K.plotKey(g, [{ c: '#A9E08A', box: true, label: 'what the tree gained' }, { c: '#D9A860', box: true, label: 'what the soil lost' }]), P = g.Plot({ xmin: -0.6, xmax: 1.6, ymin: lo, ymax: ym, pad: { t: Kk.t }, xticks: [0, 1], xfmt: v => v === 0 ? 'tree' : 'soil', ylabel: 'kilograms', yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { if (gain == null) return wait(P, -0.2, ym * 0.5, 'shows as things are weighed'); P.bar(0, gain, 0.32, 0, '#A9E08A'); P.tag(0, Math.max(gain, 0), fmtKg(gain), '#C6F0A4', 'left', -10); if (lost != null) { P.bar(1, lost, 0.32, 0, '#D9A860'); P.tag(1, Math.max(lost, 0), lost < 0 ? 'heavier by ' + fmtKg(-lost) : fmtKg(lost), '#F0CFA0', 'left', -10); } else P.tag(1, 0, '?', '#F0CFA0', 'left', -10); }); Kk.draw(P); return;
    }
    const k = fairCond(p), R = ownRuns(S, k), full = whole(S, R), C = full ? memo('f' + k, () => [0, 25, 50, 75, 100, 125, 150, 175, 200].map(c => [c, Math.max(0, fairEnd(Object.assign({}, p, { co2B: c })).B.gain)])) : [], ym = Math.max(2, R.length ? S.f.A.gain : 0, ...C.map(q => q[1]), ...R.map(q => q[1])) * 1.15, Kk = K.plotKey(g, [{ c: '#FFFFFF', dot: true, label: 'your runs: growth of B in ' + p.days + ' days' }].concat(full ? [{ c: '#FFC56B', label: 'every level of CO₂' }] : [])), P = g.Plot({ xmin: 0, xmax: 200, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'CO₂ in B’s air, % of normal', ylabel: 'dry grams', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
    P.clip(() => { if (!R.length && !full) return wait(P, 20, ym * 0.5, 'each run you finish adds a dot'); if (full) P.line(C, '#FFC56B', 2.6); dots(P, R, '#FFFFFF'); }); Kk.draw(P);
  }

  /* ============================================================
     READOUTS, THE IDEA IN WORDS, THE EQUATION
     ============================================================ */
  /* the one small change that would speed the leaf up most as it stands now: the readout and the verdict both take it from here */
  const milli = v => fx(v, v < 1 ? 2 : 1);
  const helps = N => N.tooHot ? 'less heat' : { light: 'more light', co2: 'more CO₂ inside', heat: 'more warmth', none: 'nothing much' }[N.short];
  function readouts(S) {
    const p = S.p, on = S.ta > 0;
    if (p.setup === 'room') { const R = S.r; return [{ label: 'Carbon dioxide in the air', value: R.co2pct < 0.0095 ? '< 0.01' : fx(R.co2pct, 2), unit: '%', flag: R.co2pct > 0.5 ? 'warn' : 'accent', hint: 'fresh air 0.04 %' }, { label: 'Oxygen in the air', value: fx(R.o2pct, 1), unit: '%', hint: 'fresh air 20.9 %' }, { label: 'Breathed out', value: f0(R.breath), unit: 'g of CO₂', hint: p.person ? 'a resting adult: 1,000 g a day' : 'nobody in the room' }, ...[['Goes into the leaves', R.in], ['Goes into the leaves', R.water], ['Comes out', R.out], ['Comes out', R.made]].map((q, i) => { const n = named(p)[i]; return { label: q[0] + ': ' + (n || 'column ' + (i + 1)), value: f0(q[1]), unit: 'g', hint: n ? null : 'name it' }; })]; }
    if (p.setup === 'spot') return p.rainbow ? [{ label: 'Bacteria awake', value: String(S.b.up), unit: 'of ' + NB, flag: 'accent' }, { label: 'Light', value: String(p.bright), unit: '%' }] : [{ label: 'Bacteria at spot 1', value: String(nearNow(S, 0)), unit: 'of ' + NB, flag: 'accent', hint: 'on the ' + whereSay(p, 0) }, { label: 'Bacteria at spot 2', value: String(nearNow(S, 1)), unit: 'of ' + NB, hint: 'on the ' + whereSay(p, 1) }, { label: 'Oxygen at spot 1', value: fx(probeNow(S, 1), 2), unit: 'mg/L' }, { label: 'Oxygen at spot 2', value: fx(probeNow(S, 2), 2), unit: 'mg/L' }, { label: 'Bacteria awake', value: String(S.b.up), unit: 'of ' + NB }];
    if (p.setup === 'atoms') { const A = S.A.ends, m = madeNow(S); return [{ label: 'Carbon dioxide in', value: String(A.co2), unit: 'molecules' }, { label: 'Water in', value: String(A.water), unit: 'molecules' }, { label: 'Whole sugars', value: S.apart >= 1 ? String(m.sugar) : '–', unit: '', flag: 'accent', hint: 'C₆H₁₂O₆: 24 atoms' }, { label: 'Oxygen molecules', value: S.apart >= 1 ? String(m.O2) : '–', unit: '' }, { label: 'Matter put in', value: f0(A.mass.in), unit: 'units', hint: 'carbon 12, hydrogen 1, oxygen 16' }, { label: 'Atoms on the bench now', value: f0(S.A.Q.reduce((t, q) => t + { C: 12, H: 1, O: 16 }[q.el], 0)), unit: 'units', hint: 'added up atom by atom' }]; }
    if (p.setup === 'leaf') { const N = leafNow(eff(S)); return [{ label: 'Sugar made', value: fx(N.sugar, 1), unit: 'mg an hour', flag: N.sugar < 0 ? 'warn' : 'accent', hint: 'leaf of 100 cm², a hand' }, { label: 'Water lost', value: fx(N.water, 2), unit: 'g an hour' }, { label: 'CO₂ in the air space', value: fx(N.ciPct, 3), unit: '%', hint: 'outside ' + fx(p.ca, 3) + ' %' }, { label: 'Sunlight now', value: fx(eff(S).sun, eff(S).sun < 10 ? 1 : 0), unit: '% of full sun' }, { label: 'What would help most now', value: S.over ? helps(N) : '?', unit: '', hint: S.over ? 'found by changing each by a tenth' : 'told after the light is doubled' }]; }
    if (p.setup === 'willow') { const W = willowAt(p, S.ph ? p.years : S.yr); return [{ label: 'Tree at the start', value: fx(startKg(p), 1), unit: 'kg', hint: p.weigh === 'dried' ? 'its dry part; ' + fx(TREE0, 1) + ' kg fresh' : null }, { label: 'Tree weighed after', value: S.treeKg == null ? '?' : fx(S.treeKg, 1), unit: S.treeKg == null ? '' : 'kg', flag: 'accent', hint: p.weigh === 'dried' ? 'after drying' : 'fresh' }, { label: 'Dry soil at the start', value: fx(SOIL0, 1), unit: 'kg' }, { label: 'Soil weighed after', value: S.soilKg == null ? '?' : fx(S.soilKg, 2), unit: S.soilKg == null ? '' : 'kg', hint: p.dry ? 'dried first' : 'still damp' }, { label: S.soilKg != null && S.soilKg - SOIL0 > 0.0005 ? 'Soil gained' : 'Soil lost', value: S.soilKg == null ? '?' : f0(Math.abs(SOIL0 - S.soilKg) * 1000), unit: S.soilKg == null ? '' : 'g', flag: 'accent', hint: S.soilKg != null && S.soilKg - SOIL0 > 0.0005 ? (p.dry ? 'dust blew in' : 'it is still wet') : null }, { label: 'Water poured', value: f0(W.litres), unit: 'litres' }]; }
    const F = S.f, d = S.over; return [{ label: 'A grew', value: d ? fx(F.A.gain, 1) : '?', unit: d ? 'g, dry' : '', flag: 'accent' }, { label: 'B grew', value: d ? fx(Math.max(0, F.B.gain), 1) : '?', unit: d ? 'g, dry' : '', flag: 'accent', hint: d && F.B.gain < 0 ? 'it used up some of its own store' : null }, { label: 'Carbon A took from the air', value: d ? fx(F.A.net, 1) : '?', unit: d ? 'g' : '', hint: d ? 'new carbon found in A: ' + fx(F.A.carbonInPlant - SEED * GROW.carbon, 1) + ' g' : null }, { label: 'Carbon B took from the air', value: d ? fx(Math.max(0, F.B.net), 1) : '?', unit: d ? 'g' : '', hint: 'taken in − given back' }, { label: 'New carbon found in B', value: d ? fx(Math.max(0, F.B.carbonInPlant - SEED * GROW.carbon), 1) : '?', unit: d ? 'g' : '', hint: 'the two should match' }, { label: 'Your verdicts', value: p.check ? String(CLAIMS.filter(c => judged(S, c[0]).ok).length) : '?', unit: p.check ? 'of 4 fit your runs' : 'press “check my verdicts”', hint: S.log.length + (S.log.length === 1 ? ' run finished' : ' runs finished') }, { label: 'Day', value: f0(Math.floor(F.t + 1e-6)), unit: 'of ' + p.days }];
  }
  const PLAIN = {
    room: S => allNamed(S.p) ? 'Carbon dioxide + water, with light for energy, become sugar + oxygen. The grams that go in equal the grams that come out. Light has no grams: it is energy, not matter.' : !S.p.person ? 'With nobody breathing out, only the leaves change the air. In the light they take carbon dioxide in. In the dark they breathe some out.' : 'The air gains what the person breathes out' + (S.r && S.r.back >= 0.5 ? ', and what the leaves breathe out,' : '') + ' and loses what the leaves take in. It stays level only when enough leaves are lit.',
    spot: S => S.p.rainbow && S.p.alga === 'red' ? 'Chloroplasts are not always green. In this red seaweed a red pigment catches green light and puts it to work, so most of the oxygen comes from the green light.' : S.p.rainbow ? 'Green chloroplasts put blue-violet and red light to work, and make little oxygen from green light. Would every seaweed do the same? Try the red one.' : 'Oxygen comes only from where light falls on the green parts of a living cell, the chloroplasts. More light on them, more oxygen; none on them, none.',
    atoms: S => '6 carbon dioxide + 6 water → 1 sugar + 6 oxygen. Count the atoms: 6 carbon, 12 hydrogen and 18 oxygen on each side.' + (S.over && S.p.tag === 'none' && S.p.lampOn && madeNow(S).O2 ? (S.p.water <= 0 ? ' This only counts atoms: a real leaf without water makes no oxygen gas at all.' : ' Atoms that all look alike cannot show which molecule the gas came from. Tag the oxygen to find out.') : ''),
    leaf: 'A leaf can only go as fast as what is in shortest supply lets it: light, carbon dioxide or warmth. More of anything else changes little.',
    willow: S => { if (S.treeKg == null || S.soilKg == null) return 'If a tree were made of soil, the soil would lose as much as the tree gains. Weigh both, before and after.'; const gain = S.treeKg - startKg(S.p), lost = SOIL0 - S.soilKg;
      return gain < 0.5 ? 'This tree did not grow, so this run cannot show where a tree’s mass comes from. Give it water and years.' : lost < 0.0005 ? 'The tree gained ' + fmtKg(gain) + ', yet the soil did not get lighter. But ' + (S.p.dry ? 'dust' : 'water') + ' in the soil spoils the weighing: ' + (S.p.dry ? 'cover the pot' : 'dry the soil') + ' to see the small loss.' : 'What the tree gained is far more than what the soil lost. So most of the tree did not come from the soil.'; },
    fair: S => { if (!S.log) S.log = []; const V = verdicts(S.log), h = V.air.have, o = [], one = k => S.log.filter(q => { const d = diffs(q); return d.length === 1 && (k === 'co2' ? q.co2B !== 100 : k === 'light' ? !q.light : q.root === k); }), low = q => q.gainB < 0.15 * q.gainA, C = one('co2'), ratio = q => q.gainB / q.gainA;
      if (S.log.some(q => q.co2B === 0 && low(q)) && h.co2) o.push('without carbon dioxide nothing grows'); else if (C.some(q => ratio(q) < 0.85)) o.push('with less carbon dioxide a plant grows less'); if (C.some(q => ratio(q) > 1.15)) o.push('with more carbon dioxide it grows more');
      if (h.water) o.push('without water nothing grows'); if (one('light').some(low)) o.push('without light nothing grows'); if (h.soil) o.push('without soil a plant can still grow'); if (one('plain').some(q => ratio(q) < 0.85)) o.push('without minerals growth soon stops');
      return S.log.length ? 'So far your runs show: ' + (o.length ? o.join('; ') + '. ' : 'nothing for certain yet. ') + 'In plant A, the carbon that left the air is the carbon that is now in the plant.' : 'A fair test changes one thing and keeps everything else the same. Then any difference must come from that one thing.'; }
  };
  function equation(S) {
    const p = S.p;
    if (p.setup === 'room') { const R = S.r; return '6 CO<sub>2</sub> + 6 H<sub>2</sub>O → C<sub>6</sub>H<sub>12</sub>O<sub>6</sub> + 6 O<sub>2</sub><br>' + f0(R.in) + ' g + ' + f0(R.water) + ' g = ' + f0(R.made) + ' g + ' + f0(R.out) + ' g<br>CO<sub>2</sub> in the air: ' + f0(R.start * 1000) + ' g at the start' + (R.breath >= 0.5 ? '<br>+ ' + f0(R.breath) + ' g breathed out by the person' : '') + (R.back >= 0.5 ? '<br>+ ' + f0(R.back) + ' g breathed out by the leaves' : '') + '<br>− ' + f0(R.in) + ' g taken in by the leaves<br>= <b>' + f0(Math.round(R.start * 1000) + Math.round(R.breath) + Math.round(R.back) - Math.round(R.in)) + ' g</b> now'; }
    if (p.setup === 'spot') { const s = p.rainbow ? null : spotSource(p, 1); return p.rainbow ? 'oxygen ∝ light put to work<br>' + (p.alga === 'red' ? 'peaks <b>495, 540, 565 nm</b>' : 'peaks near <b>430–480</b> and <b>680 nm</b>') : '<i>c</i> = <i>Q</i> ÷ 4π<i>Dr</i> · e<sup>−<i>r</i>/λ</sup><br><i>Q</i><sub>1</sub> = ' + (Math.max(0, s.net) * 1e15).toFixed(1) + ' × 10<sup>−15</sup> mol/s, <i>D</i> = 2.1 × 10<sup>−9</sup> m²/s<br>at the probe <b>' + fx(probeNow(S, 1), 2) + ' mg/L</b>'; }
    if (p.setup === 'atoms') { const A = S.A.ends; return A.co2 + ' CO<sub>2</sub> + ' + A.water + ' H<sub>2</sub>O: C ' + A.in.C + ', H ' + A.in.H + ', O ' + A.in.O + '<br>mass ' + A.mass.co2 + ' + ' + A.mass.water + ' = <b>' + A.mass.in + '</b>'; }
    if (p.setup === 'leaf') { const e = eff(S), N = leafNow(e); return '<i>A</i> = min(<i>A</i><sub>CO₂</sub>, <i>A</i><sub>light</sub>) − <i>R</i><br>at <i>g</i> = ' + fx(poreG(p.pore), 3) + ' mol/m²/s, ' + f0(20 * e.sun) + ' µmol/m²/s, ' + f0(p.ca * 1e4) + ' ppm<br><b>' + fx(N.A, 1) + ' µmol/m²/s</b> = ' + fx(N.sugar, 1) + ' mg/h'; }
    if (p.setup === 'willow') { if (S.soilKg == null || S.treeKg == null) return 'change in tree = after − before, change in soil = before − after: <b>weigh both</b>'; const T1 = S.treeKg - startKg(p), L1 = SOIL0 - S.soilKg, n3 = v => (Math.abs(v) < 5e-4 ? '0.000' : fx(v, 3).replace('-', '−')), tr = 'tree: ' + n3(S.treeKg) + ' − ' + n3(startKg(p)) + ' = ' + n3(T1) + ' kg', so = 'soil: ' + n3(SOIL0) + ' − ' + n3(S.soilKg) + ' = ' + n3(L1) + ' kg'; return tr + '<br>' + so + (T1 > 0.5 && L1 > 0.0005 ? '<br>soil’s loss ÷ tree’s gain = <b>' + fx(100 * L1 / T1, 2) + ' %</b>' : ''); }
    const F = S.f; return S.over ? 'B: carbon in − out = ' + fx(F.B.carbonIn, 2) + ' − ' + fx(F.B.carbonOut, 2) + ' = <b>' + fx(F.B.net, 2).replace('-', '−') + ' g</b><br>dry mass ' + fx(F.B.dry, 2) + ' g × 42 % carbon = ' + fx(F.B.carbonInPlant, 2) + ' g' : 'day ' + fx(F.t, 0) + ': the carbon is counted when the plants are weighed';
  }
  const EQ_NOTE = S => ({
    room: 'The leaves follow a standard model of a leaf (Farquhar, von Caemmerer and Berry), all facing the lamp; real leaves shade each other, so a real room needs more of them. 100 % lamps are a quarter of full sunlight. A resting adult is taken to breathe out 1.0 kg of carbon dioxide a day and use 0.84 kg of oxygen. Percentages are of the air at the start. The room settles at about 20 m² of leaves; Raymond Wheeler of NASA gives 20 to 25 m² of planted ground for the oxygen of one person. His crops had several layers of leaves in strong light, so the two agree in size only. In 2011 Iain Stewart spent 48 hours in a sealed box of 30 m³ with 274 plants at the Eden Project.',
    spot: S.p.rainbow && S.p.alga === 'red' ? 'Haxo and Blinks measured the oxygen of red seaweeds in light of one colour after another (Journal of General Physiology, 1950). In those rich in the red pigment it peaked at 495, 540 and 565 nm and was almost least at 435 and 675 nm, where chlorophyll takes in most. The places of the peaks are theirs; how high and how wide they are here is an estimate. The bacteria on a red thread are our own test, not a published one.' : 'Theodor Engelmann did this in 1881 and 1882, with one spot at a time. Here the oxygen spreads by diffusion and the bacteria steer towards more of it by swimming longer when things get better. How far oxygen reaches, and how little of it wakes a bacterium, are estimates. Spirogyra is an alga; the cells of a leaf hold many small chloroplasts instead of one long ribbon.',
    atoms: 'A counting model. A real leaf works in many small steps and never lets all the atoms float free. In 1941 Ruben, Randall, Kamen and Hyde gave algae water with 0.85 % heavy oxygen: the gas that came off had 0.84 to 0.86 %. The atoms here are moved by that finding; they do not prove it again.',
    leaf: 'The curve comes from real leaf measurements: at each moment the slower of two chains sets the pace, one fed by carbon dioxide and one by light. The pore’s width is taken to set the gas flow in a straight line, in air of 40 % humidity. Harm done by very strong light is left out.',
    willow: 'Jan Baptist van Helmont: a willow of 5 pounds in 200 pounds of dried soil, watered with rain; after five years 169 pounds and about 3 ounces, and the soil short by about 2 ounces. The litres, the years between and the tree’s height are estimates. Two ounces was near the limit of his scales, so say “very little”, not “exactly 57 g”.',
    fair: 'Growth is worked out day by day from the same leaf model, with leaves that shade each other and use some sugar themselves. It is a typical fast seedling, not one published trial. At half of normal CO₂, 25 kinds of plant grew 47 % less on average (Temme and others, 2013); this one grows about half as much.'
  })[S.p.setup];

  /* ============================================================
     PREDICT FIRST
     ============================================================ */
  const areaSay = v => (v === 1 ? 'One big house plant (1 m² of leaves)' : fx(v, v % 1 ? 1 : 0) + ' m² of leaves');
  /* why the air got worse, and what would really help: more leaves only where some number of leaves can do it */
  /* with nobody there: it fell in the light and came back in the dark */
  const dipped = R => R.low < 0.034 && R.co2pct > R.low + 0.008;
  function roomAdvice(p) {
    if (!p.person) return dipped(roomEnd(p)) ? 'In the light the leaves lowered it. In the dark they breathed out more than they had taken in.' : p.lamp > 0 && p.hours >= 24 ? 'Leaves breathe too, and these dry leaves took in less than they breathed out.' : p.lamp > 0 && p.hours > 0 ? 'Leaves breathe too. In the dark they breathed out more than they had taken in while it was light.' : 'In the dark leaves breathe too, and nothing takes the carbon dioxide back.'; if (p.leaf <= 0) return 'Nothing here takes it back in. Drag in some leaves.';
    if (p.lamp <= 0 || p.hours <= 0) return 'Without light leaves take none in, however many there are. Switch the lamps on.'; if (!p.watered) return 'These plants are dry, so their pores are nearly shut. More dry leaves would not do it: water them.';
    const n = roomNeed(p); if (n == null) return p.hours < 24 && roomNeed(Object.assign({}, p, { hours: 24 })) != null ? 'All through the dark hours the breath piles up. With a night this long, no number of leaves holds the air steady.' : 'The lamps are too dim: no number of leaves could keep up in this light.';
    if (n <= 40 && roomEnd(p).co2pct < 0.2) return 'The leaves almost keep up. A few more would hold the air near 0.04 %.';
    return n > 40 ? 'In this light it would take about ' + f0(n) + ' m² of leaves, more than the room holds. Try brighter lamps.' : 'Leaves work slowly. Drag in more leaves until the line on the graph stays flat.';
  }
  const PREDICT = {
    room: { ask: S => { const p = S.p; return (p.leaf > 0 ? areaSay(p.leaf) + (p.watered ? '' : ', left dry,') + (p.person ? ' share' + (p.leaf === 1 ? 's' : '') + ' the sealed room with a person' : p.leaf === 1 ? ' is alone in the sealed room' : ' are alone in the sealed room') : p.person ? 'A person sits in the sealed room, with no plants' : 'The sealed room is empty') + '. Lamps at ' + p.lamp + ' % for ' + p.hours + ' hours. After 24 hours, or when the door opens, the carbon dioxide in the air will be…'; }, options: [{ v: 'lower', label: 'Lower than now' }, { v: 'same', label: 'About the same: 0.04 to 0.06 %' }, { v: 'higher', label: 'Higher than now' }], about: S => [S.p.leaf, S.p.lamp, S.p.hours, S.p.watered, S.p.person].join(),
      answer: S => roomAnswer(S.p), done: S => S.over, why: S => { const a = roomAnswer(S.p), R = S.r; return a === 'higher' ? (!S.p.person ? 'Nobody was there to breathe out. ' + roomAdvice(S.p) : 'The person breathed out ' + f0(R.breath) + ' g of carbon dioxide; the leaves took in ' + (R.in < 0.5 ? 'none' : 'only ' + f0(R.in) + ' g') + '. ' + roomAdvice(S.p)) : a === 'same' ? (S.p.person ? 'These leaves took in carbon dioxide about as fast as the person breathed it out.' : dipped(R) ? 'In the light the leaves took carbon dioxide in. In the dark they breathed ' + (R.co2pct > ROOM.start + 0.3 * (ROOM.start - R.low) ? 'more than that out again.' : R.co2pct < ROOM.start - 0.3 * (ROOM.start - R.low) ? 'most of it out again.' : 'about as much out again.') : R.co2pct > ROOM.start + 0.004 ? (R.in < 0.5 ? 'The leaves breathed out a little carbon dioxide and took none in.' : 'The leaves breathed out only a little more than they took in.') : R.co2pct < ROOM.start - 0.002 ? 'The leaves took in only a little more than they breathed out.' : 'Nothing here gives off much carbon dioxide, or takes much in.') : S.p.person ? 'So many leaves take carbon dioxide in faster than one person breathes it out. They stop only when little is left.' : dipped(R) ? 'In the light the leaves lowered it to ' + (R.low < 0.0095 ? 'less than 0.01' : fx(R.low, 2)) + ' %. In the dark they breathed some of it out again.' : R.co2pct < 0.02 ? 'With nobody breathing out, the leaves used up most of what little carbon dioxide there was.' : 'With nobody breathing out, even a few leaves, or dry ones, can lower it.'; } },
    spot: { ask: S => S.p.rainbow ? 'A rainbow is spread along a thread of ' + (S.p.alga === 'red' ? 'red' : 'green') + ' seaweed, violet at one end and red at the other. The bacteria swim to oxygen. In which light will the bacteria crowd?' : 'Both light spots are ' + (S.p.bright ? 'equally bright' : 'switched off') + '. ' + (S.p.cell === 'boiled' ? 'The cell has been boiled. ' : S.p.cell === 'onion' ? 'This is an onion skin cell, with no green parts. ' : '') + 'Spot 1 is on the ' + whereSay(S.p, 0) + ', spot 2 on the ' + whereSay(S.p, 1) + '. The bacteria swim to oxygen. At which spot will the bacteria crowd?', options: S => S.p.rainbow ? [{ v: 'green', label: 'In the green' }, { v: 'ends', label: 'In the blue-violet and the red' }, { v: 'none', label: 'Nowhere' }] : [{ v: 'one', label: 'At spot 1' }, { v: 'two', label: 'At spot 2' }, { v: 'both', label: 'At both about equally' }, { v: 'more', label: 'At both, but more at one' }, { v: 'none', label: 'Nowhere' }], about: S => [S.p.x1, S.p.z1, S.p.x2, S.p.z2, S.p.bright, S.p.nm, S.p.cell, S.p.rainbow, S.p.alga].join(),
      answer: S => S.p.rainbow ? rainAnswer(S.p) : spotAnswer(S.p), done: S => S.over, why: S => { if (S.p.rainbow) return rainAnswer(S.p) === 'ends' ? 'Not in the green: the green parts take in most of the blue-violet and red light, and use it. They let much of the green light through. That is why the thread looks green.' : rainAnswer(S.p) === 'green' ? 'This seaweed has a red pigment. It catches green light and puts it to work. The thread catches some blue and red light too, but makes little oxygen from it.' : S.p.bright > 0 ? 'The light is too dim to make enough oxygen to wake the bacteria. Turn it up.' : 'With no light no oxygen was made, so nothing woke the bacteria.'; const a = spotAnswer(S.p); const o = Math.max(probeNow(S, 1), probeNow(S, 2)); return a === 'none' ? (someMade(S.p) && Math.max(lands(S.p, 0).on, lands(S.p, 1).on) < 0.6 ? 'Only a little of the light touches the green ribbon, so too little oxygen is made to draw a crowd.' : tooDim(S.p) ? 'The light is too dim. It falls on a living green part, but makes too little oxygen to draw a crowd.' : someMade(S.p) ? (spotAnswer(Object.assign({}, S.p, { nm: 680 })) !== 'none' ? 'This ribbon takes in only a little light of this colour, so it makes too little oxygen to draw a crowd.' : 'Too little of the light falls on the green ribbon, so too little oxygen is made to draw a crowd.') : 'No oxygen was made. It takes light, a living cell and a green part, all three.') : together(S.p) ? (a === 'one' || a === 'two' ? 'The spots lie so close that one crowd serves both. But ' + (lands(S.p, a === 'one' ? 1 : 0).on > 0 ? 'nearly all the oxygen comes from spot ' + (a === 'one' ? 1 : 2) + ': the other light hardly touches the green ribbon.' : 'the oxygen comes from spot ' + (a === 'one' ? 1 : 2) + ', the one whose light falls on the green ribbon.') : a === 'more' ? 'The spots lie so close that one crowd serves both. Both make oxygen, and spot ' + (lands(S.p, 0).net > lands(S.p, 1).net ? 1 : 2) + ' makes more: more of its light is caught by the green ribbon.' : 'The spots lie so close that one crowd serves both, and both light the green ribbon.') : a === 'both' ? (Math.min(lands(S.p, 0).net, lands(S.p, 1).net) < 0.8 * Math.max(lands(S.p, 0).net, lands(S.p, 1).net) ? 'Both lights fall on the green ribbon. Spot ' + (lands(S.p, 0).net > lands(S.p, 1).net ? 1 : 2) + ' makes more oxygen, but the crowds are about the same size.' : 'Both lights fall on the green ribbon, so oxygen comes from both.') : a === 'more' ? ((S.n1 > S.n2) !== (lands(S.p, 0).net > lands(S.p, 1).net) || Math.min(lands(S.p, 0).net, lands(S.p, 1).net) > 0.85 * Math.max(lands(S.p, 0).net, lands(S.p, 1).net) ? 'Both lights fall on the green ribbon and both make oxygen. Which crowd is bigger is partly chance: bacteria swim at random until they meet oxygen.' : 'Both make oxygen, but spot ' + (S.n1 > S.n2 ? 1 : 2) + ' makes more: more of its light is caught by the green ribbon.') : lands(S.p, a === 'one' ? 1 : 0).net > 0.85 * lands(S.p, a === 'one' ? 0 : 1).net ? 'Both make a little oxygen, where their light falls on the green ribbon. This time enough bacteria found spot ' + (a === 'one' ? 1 : 2) + ' to make a crowd.' : lands(S.p, a === 'one' ? 1 : 0).net > 0 ? 'Oxygen is made only where light falls on the green ribbon, a <b>chloroplast</b>. Spot ' + (a === 'one' ? 2 : 1) + ' made some too, but not enough to draw a crowd of its own.' : 'The light was the same. Only where it falls on the green ribbon, a <b>chloroplast</b>, is oxygen made.'; } },
    atoms: { ask: S => S.p.tag !== 'none' ? 'The oxygen atoms in the ' + (S.p.tag === 'water' ? 'water' : 'carbon dioxide') + ' are tagged orange. Where will the orange atoms end up?' : 'You have ' + S.p.co2 + ' carbon dioxide and ' + S.p.water + ' water' + (S.p.lampOn ? ', and a bright light will be switched on. What must you add to finish one whole sugar, C₆H₁₂O₆?' : ', but the shutter of the lamp is closed. What must you add to finish one whole sugar, C₆H₁₂O₆?'), options: S => S.p.tag === 'none' && !S.p.lampOn ? [{ v: 'light', label: 'More light' }, { v: 'all', label: 'More light, and more molecules too' }] : S.p.tag !== 'none' ? [{ v: 'gas', label: 'All in the oxygen gas' }, { v: 'solid', label: 'In the sugar and the new water' }] : [{ v: 'light', label: 'More light' }, { v: 'co2', label: 'More carbon dioxide' }, { v: 'water', label: 'More water' }, { v: 'both', label: 'Both of those' }, { v: 'enough', label: 'Nothing: there is enough' }], about: S => [S.p.co2, S.p.water, S.p.tag, S.p.lampOn].join(),
      answer: S => S.p.tag === 'water' ? 'gas' : S.p.tag === 'co2' ? 'solid' : !S.p.lampOn ? (atomsAnswer(S.p) === 'enough' ? 'light' : 'all') : atomsAnswer(S.p), now: S => S.p.tag === 'none' && !S.p.lampOn ? 'Watch whether anything happens in the dark.' : S.p.lampOn ? 'Watch the light work, then drag atoms into the empty places.' : 'The lamp is off: switch it on to begin.', done: S => S.over, why: S => { if (S.p.tag !== 'none') return S.p.tag === 'water' ? 'All the oxygen gas comes from the water. Counting atoms could not tell us that: heavy oxygen did, in 1941.' : 'The oxygen of the carbon dioxide goes into the sugar and the new water, none into the gas.'; const a = atomsAnswer(S.p), A = S.A.ends, mk = madeNow(S); if (!S.p.lampOn) return 'Without light the molecules stay whole, however long you wait.' + (a === 'enough' ? ' The atoms are all here: only the energy is missing.' : ' And even in the light some atoms would be missing.'); return a === 'enough' ? (mk.sugar > 1 ? 'Twelve of each is just enough for two sugars, with ' + mk.O2 + ' oxygen molecules left over. More light would not help: light is not an atom.' : 'Six of each is enough for one sugar: 6 carbon, 12 hydrogen and 6 oxygen atoms go into it. ' + mk.O2 + ' oxygen molecules are left over. More light would not help: light is not an atom.') : 'The sugar needs 6 carbon and 12 hydrogen atoms. You had ' + A.in.C + ' carbon and ' + A.in.H + ' hydrogen. Light gives energy, but it cannot make an atom.'; } },
    leaf: { ask: S => { const p = S.p, at = 'The pore is open ' + fx(p.pore, p.pore % 1 ? 1 : 0) + ' µm, the leaf is at ' + p.T + ' °C and the Sun is at ' + fx(p.sun, p.sun % 1 ? 1 : 0) + ' %. ' + (p.ca <= 0 ? 'There is no CO₂ in the air outside. ' : p.ca !== 0.04 ? 'The air outside has ' + fx(p.ca, 3) + ' % CO₂. ' : ''); return p.sun <= 0 ? 'It is quite dark. What will the leaf do with sugar?' : leafNow(p).sugar <= 0 ? at + 'The leaf is using more sugar than it makes. When the light is made ' + (LK(p) > 1 ? 'twice' : 'half') + ' as bright, the leaf will…' : at + 'When the light is made ' + (LK(p) > 1 ? 'twice' : 'half') + ' as bright, the leaf will make sugar…'; }, options: S => { const p = S.p; return p.sun <= 0 ? [{ v: 'makes', label: 'Make a little' }, { v: 'nothing', label: 'Neither make nor use any' }, { v: 'uses', label: 'Use a little' }] : leafNow(p).sugar <= 0 ? [{ v: 'better', label: 'Make sugar at last' }, { v: 'still', label: 'Go on using more than it makes' }] : LK(p) > 1 ? [{ v: 'twice', label: 'About twice as fast, or more' }, { v: 'faster', label: 'Faster, but not twice' }, { v: 'same', label: 'At the same speed' }] : [{ v: 'faster', label: 'Faster' }, { v: 'same', label: 'At the same speed' }, { v: 'slower', label: 'Slower, but more than half' }, { v: 'half', label: 'About half as fast, or less' }]; }, about: S => [S.p.pore, S.p.sun, S.p.ca, S.p.T].join(),
      answer: S => leafSays(S.p), now: 'First see how fast it works now. Then move the Sun to the gold mark.', done: S => S.over, why: S => { const a = leafSays(S.p), N = leafNow(eff(S)); return a === 'uses' ? 'With no light no sugar is made. The living leaf goes on using a little of what it stored.' : a === 'nothing' ? 'It is so cold that almost nothing happens.' : a === 'still' ? (N.sugar - S.r0 > 0.1 * Math.abs(S.r0) ? 'The light did help: the loss shrank from ' + milli(-S.r0) + ' to ' + milli(-N.sugar) + ' mg an hour. But it is still a loss. ' + (N.short === 'light' && !N.tooHot ? 'More light still would help.' : 'Now ' + helps(N) + ' would help most.') : 'Light was not the trouble. Something else is wrong here: the heat, the shut pore or the air. Try changing one of them.') : a === 'better' ? 'Light was what it lacked.' : a === 'same' ? 'Light was not what the leaf was short of. Now try one other change: which one speeds it up?' : a === 'twice' || a === 'half' ? 'Light was in shortest supply, so the speed followed the light.' + (helps(N) === 'more light' || helps(N) === 'nothing much' ? '' : ' In the brighter light, ' + helps(N) + ' would help most.') : helps(N) === 'more light' ? 'More light still helps, but each step helps less than the one before.' : 'Near the edge: light mattered for a part of the way, then something else ran short.'; } },
    willow: { ask: S => { const p = S.p, W = willowAt(p, p.years); return p.years <= 0 ? 'The willow has only just been planted. When the soil is ' + (p.dry ? 'dried and ' : '') + 'weighed again, it will have…' : (W.alive ? fx(p.years, 0) + (p.years === 1 ? ' year' : ' years') + ' on, the tree is about ' + (p.weigh === 'dried' ? f0(W.gain * WIL.dry) + ' kg heavier, weighed dry. ' : f0(W.gain) + ' kg heavier. ') : 'With too little water the tree has died. ') + 'The pot was ' + (p.cover ? 'covered' : 'left open to the dust') + '. When the soil is ' + (p.dry ? 'dried and weighed again' : 'weighed as it is, still damp') + ', it will have…'; }, options: [{ v: 'all', label: 'Lost about what the tree gained' }, { v: 'little', label: 'Lost less than 1 kg' }, { v: 'none', label: 'Lost nothing, or got heavier' }], about: S => [S.p.tap, S.p.years, S.p.cover, S.p.dry, S.p.weigh].join(),
      answer: S => willowAnswer(S.p), now: S => S.p.years <= 0 ? 'Swing the tree, then the soil, to the balance.' : S.ph > 0 || !willowAt(S.p, S.yr).alive ? 'Swing the tree, then the soil, to the balance.' : 'When it has grown, swing the tree, then the soil, to the balance.', done: S => S.over, why: S => { const a = willowAnswer(S.p), d = SOIL0 - S.soilKg; return a === 'little' ? (S.treeKg - startKg(S.p) > 0.5 ? 'The tree did not take its mass from the soil: it gained ' + fmtKg(S.treeKg - startKg(S.p)) + ', and the soil lost only ' + f0(d * 1000) + ' g. Something else built the tree.' : 'The soil lost only ' + f0(d * 1000) + ' g.') : !S.p.dry ? 'The soil still held about ' + fmtKg(-d) + ' of water. That is why van Helmont dried it first.' : S.p.years <= 0 ? 'No time has passed: the tree has not grown yet, so it took nothing. Give it some years.' : !S.p.cover ? 'Dust blew in through the open top' + (S.p.tap ? ' and hid the tiny loss' : '') + '. That is why he covered the pot.' : !willowAt(S.p, S.p.years).alive ? 'Without water the tree died, so it took almost nothing from the soil.' : 'The tree hardly grew, so it took almost nothing.'; } },
    fair: { ask: S => { const d = diffs(S.p); return (d.length ? 'A and B get the same, except that B has ' + d.join(' and ') : 'Nothing at all is different for B') + '. After ' + S.p.days + ' days, plant B will have grown…'; }, options: [{ v: 'more', label: 'More than A' }, { v: 'same', label: 'About as much as A' }, { v: 'less', label: 'Clearly less than A' }, { v: 'none', label: 'Hardly at all' }], about: S => [S.p.co2B, S.p.root, S.p.light, S.p.days].join(),
      answer: S => fairAnswer(S.p), done: S => S.over, why: S => { const d = diffs(S.p), a = fairAnswer(S.p); return d.length > 1 ? 'You changed ' + d.length + ' things at once' + (a === 'same' ? ' and see no clear difference. One may hide the other. Change one at a time.' : ', so this run cannot say which one did it. Change one at a time.') : !d.length ? 'Two plants treated alike grow alike. That is what makes the test fair.' : S.p.co2B !== 100 ? (a === 'none' ? (S.p.co2B > 0 ? 'Good soil, water and light, but so little carbon dioxide that it had almost nothing to build with.' : 'Good soil, water and light, but no carbon dioxide: nothing to build with.') : a === 'same' ? 'Only the carbon dioxide was changed, but not enough to make a clear difference. ' + (S.p.days < 28 && fairAnswer(Object.assign({}, S.p, { days: 28 })) !== 'same' ? 'Give the plants more days.' : fairAnswer(Object.assign({}, S.p, { co2B: S.p.co2B > 100 ? 200 : 50 })) !== 'same' ? 'Try a bigger change.' : 'Try a bigger change and more days.') : 'Only the carbon dioxide was changed, and the growth changed with it.') : S.p.root === 'minerals' ? 'It never touched soil, yet it grew almost as well as A. The mass came from somewhere else.' : S.p.root === 'plain' ? 'It ran out of minerals. Plants need a little of them, though they are a small part of the mass.' : S.p.root === 'dry' ? 'Without water it cannot build anything.' : 'Without light it has no energy to build with.'; } }
  };
  /* while a ring is being dragged the question keeps its words, so the stage does not move under the finger; and once the
     result has been told on a stage that runs on, it stays told while the student tries other things */
  const now = (f, S) => typeof f === 'function' ? f(S) : f, snap = (P, S) => ({ ask: now(P.ask, S), options: now(P.options, S), about: P.about ? now(P.about, S) : '', answer: now(P.answer, S) });
  Object.keys(PREDICT).forEach(k => { const P = PREDICT[k], O = Object.assign({}, P); P.raw = O; ['ask', 'options', 'about', 'answer'].forEach(f => { P[f] = S => S.fz && S.fz.k === k ? S.fz[f] : S.dz && S.dz.k === k ? S.dz[f] : now(O[f], S); }); P.why = S => S.fz && S.fz.k === k ? S.fz.why : O.why(S); });
  function leafSays(p) { const a = leafNow(p).sugar; if (p.sun <= 0) return a < -0.05 ? 'uses' : 'nothing'; const b = leafNow(Object.assign({}, p, { sun: p.sun * LK(p) })).sugar; if (a <= 0) return b > 0 ? 'better' : 'still'; const q = b / a; return LK(p) > 1 ? (q >= 1.75 ? 'twice' : q > 1.05 ? 'faster' : q >= 0.95 ? 'same' : 'slower') : (q <= 0.57 ? 'half' : q < 0.9 ? 'slower' : q <= 1.1 ? 'same' : 'faster'); }

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const BASE = { setup: 'room', leaf: 1, lamp: 100, hours: 24, watered: true, person: true, x1: SPOT0.x1, z1: SPOT0.z1, x2: SPOT0.x2, z2: SPOT0.z2, bright: 60, nm: 680, cell: 'living', rainbow: false, alga: 'green', co2: 6, water: 4, lampOn: true, tag: 'none', pore: 1, sun: 25, ca: 0.04, T: 25, graph: 'sun', tap: 60, years: 5, cover: true, dry: true, weigh: 'fresh', co2B: 0, root: 'soil', light: true, days: 28, v_soil: 'cant', v_water: 'cant', v_air: 'cant', v_every: 'cant', check: false, n1: '', n2: '', n3: '', n4: '', curve: false };
  const MINE = ['v_soil', 'v_water', 'v_air', 'v_every', 'check', 'n1', 'n2', 'n3', 'n4'], preset = o => { const q = Object.assign({}, BASE, o, { pre: 1 }); MINE.forEach(k => { delete q[k]; }); return q; }, is = v => S => S.p.setup === v;
  const SETUPS = [
    { value: 'room', label: 'Sealed room', teaches: ['C1.1', 'C1.2'] },
    { value: 'spot', label: 'Light spot', teaches: ['C1.3'] },
    { value: 'atoms', label: 'Atom builder', teaches: ['C1.4'] },
    { value: 'leaf', label: 'Inside a leaf', teaches: ['C1.5', 'C1.1', 'C1.2'] },
    { value: 'willow', label: 'The willow', teaches: ['C2.1', 'C2.2', 'C2.3'] },
    { value: 'fair', label: 'Fair test', teaches: ['C2.4', 'C2.5'] }
  ];
  const R1 = { restructure: true }, VD = [{ value: 'ruled', label: 'ruled out' }, { value: 'cant', label: 'can’t tell' }, { value: 'supported', label: 'supported' }];
  L.register({
    id: 'g7c-photosynthesis', grade: 7, unit: '7C', topics: ['C1', 'C2'], subject: 'biology',
    name: 'The Photosynthesis Chamber', chapter: 'The Chemistry of Being Alive', exams: ['NGSS MS-LS1-6', 'CAST'], weight: 'Unit anchor',
    is3D: true, bloom: false, autoplay: true,
    stageHint: S => ({ room: 'Move the gold rings and the name cards', spot: S.p.rainbow ? 'Turn the slide' : 'Gold rings: move the light spots', atoms: (S.apart || 0) >= 1 && !S.over ? 'Drag loose atoms into the empty places' : S.p.tag === 'none' && !S.apart ? 'Gold rings: how many molecules' : 'Watch the atoms', leaf: S.ta > 5 && S.tw < 1 && S.p.sun > 0 ? 'Move the Sun to the gold mark' : 'Gold rings: the Sun, the guard cell', willow: S.ph === 1 || S.ph === 4 ? 'Gold ring: swing the crane to the balance' : S.ph ? 'Watch the balance' : 'Gold ring: the water tap', fair: S.gw < 640 ? (S.cardOpen != null ? 'Slide the pegs, then check' : S.over ? 'Now judge the four claims' : 'Gold ring: B’s CO₂ valve') : 'Gold rings: B’s CO₂ valve, your verdict pegs' })[S.p.setup] + ' · drag to turn',
    predict: PREDICT, plain: S => typeof PLAIN[S.p.setup] === 'function' ? PLAIN[S.p.setup](S) : PLAIN[S.p.setup],
    lede: 'How many leaves would keep <b>you</b> alive in a sealed glass room? Hunt with bacteria for the part of a cell that makes oxygen. Take carbon dioxide and water apart and <b>build a sugar, atom by atom</b>. Stand inside a leaf and open its pore. Then weigh a whole tree, and find out what it is really made of.',
    params: Object.assign({}, BASE, { pre: 1 }),
    presets: [
      { name: 'One plant and one person', params: preset({}) },
      { name: 'No plants at all', params: preset({ leaf: 0 }) },
      { name: 'Ten square metres of leaves', params: preset({ leaf: 10 }) },
      { name: 'Twenty square metres, lamps on all day', params: preset({ leaf: 20 }) },
      { name: 'Twenty square metres, but a real night', params: preset({ leaf: 20, hours: 12 }) },
      { name: 'Forty square metres, never watered', params: preset({ leaf: 40, watered: false }) },
      { name: 'Same light on two places', params: preset({ setup: 'spot' }) },
      { name: 'Both spots on the ribbon', params: preset({ setup: 'spot', x2: 20 }) },
      { name: 'A boiled cell', params: preset({ setup: 'spot', cell: 'boiled' }) },
      { name: 'An onion skin cell', params: preset({ setup: 'spot', cell: 'onion' }) },
      { name: 'A rainbow along a green thread', params: preset({ setup: 'spot', rainbow: true, bright: 100 }) },
      { name: 'A rainbow along a red thread', params: preset({ setup: 'spot', rainbow: true, bright: 100, alga: 'red' }) },
      { name: 'Six carbon dioxide, four water', params: preset({ setup: 'atoms' }) },
      { name: 'Six of each', params: preset({ setup: 'atoms', water: 6 }) },
      { name: 'Twelve of each', params: preset({ setup: 'atoms', co2: 12, water: 12 }) },
      { name: 'Tag the oxygen in the water', params: preset({ setup: 'atoms', tag: 'water' }) },
      { name: 'Tag the oxygen in the CO₂', params: preset({ setup: 'atoms', tag: 'co2' }) },
      { name: 'Pore nearly shut: double the light', params: preset({ setup: 'leaf' }) },
      { name: 'Pore open, dim light: double it', params: preset({ setup: 'leaf', pore: 8, sun: 2.5 }) },
      { name: 'A leaf at 45 °C', params: preset({ setup: 'leaf', pore: 8, T: 45, graph: 'T' }) },
      { name: 'Van Helmont’s willow', params: preset({ setup: 'willow' }) },
      { name: 'Soil weighed while still damp', params: preset({ setup: 'willow', dry: false }) },
      { name: 'No cover on the pot', params: preset({ setup: 'willow', cover: false }) },
      { name: 'No water for five years', params: preset({ setup: 'willow', tap: 0 }) },
      { name: 'Take away the carbon dioxide', params: preset({ setup: 'fair' }) },
      { name: 'Take away the water', params: preset({ setup: 'fair', co2B: 100, root: 'dry' }) },
      { name: 'Take away the soil', params: preset({ setup: 'fair', co2B: 100, root: 'minerals' }) },
      { name: 'Twice the carbon dioxide', params: preset({ setup: 'fair', co2B: 200 }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'The room', when: is('room'), items: [
        { key: 'leaf', label: 'Leaves in the room', min: 0, max: 40, step: 0.5, unit: 'm²', ...R1, fmt: v => fx(v, v % 1 ? 1 : 0) }, { key: 'watered', type: 'toggle', label: 'Plants watered', ...R1 }, { key: 'person', type: 'toggle', label: 'A person in the room', ...R1 }] },
      { group: 'The lamps', when: is('room'), items: [
        { key: 'lamp', label: 'Lamps', min: 0, max: 100, step: 5, unit: '%', ...R1 }, { key: 'hours', label: 'Lamps on', min: 0, max: 24, step: 1, unit: 'hours a day', ...R1, fmt: v => v.toFixed(0) }] },
      { group: 'The slide', when: is('spot'), items: [
        { key: 'rainbow', type: 'toggle', label: 'A rainbow along a thread', ...R1, rebuild: true }, { key: 'alga', type: 'select', label: 'Seaweed', ...R1, options: [{ value: 'green', label: 'green' }, { value: 'red', label: 'red' }], when: S => !!S.p.rainbow }, { key: 'cell', type: 'select', label: 'Cell', ...R1, options: [{ value: 'living', label: 'living, green ribbon' }, { value: 'boiled', label: 'boiled' }, { value: 'onion', label: 'onion skin, no green' }], when: S => !S.p.rainbow }] },
      { group: 'The light', when: is('spot'), items: [
        { key: 'bright', label: 'Brightness', min: 0, max: 100, step: 5, unit: '%', ...R1 }, { key: 'nm', label: 'Colour', min: 400, max: 700, step: 10, unit: 'nm', ...R1, when: S => !S.p.rainbow },
        { key: 'x1', label: 'Spot 1, along', min: -70, max: 70, step: 1, unit: 'µm', ...R1, when: S => !S.p.rainbow }, { key: 'z1', label: 'Spot 1, across', min: -22, max: 22, step: 1, unit: 'µm', ...R1, when: S => !S.p.rainbow }, { key: 'x2', label: 'Spot 2, along', min: -70, max: 70, step: 0.5, unit: 'µm', ...R1, when: S => !S.p.rainbow }, { key: 'z2', label: 'Spot 2, across', min: -22, max: 22, step: 1, unit: 'µm', ...R1, when: S => !S.p.rainbow }] },
      { group: 'The racks', when: is('atoms'), items: [
        { key: 'co2', label: 'Carbon dioxide', min: 0, max: 12, step: 1, unit: '', ...R1, when: S => S.p.tag === 'none' }, { key: 'water', label: 'Water', min: 0, max: 12, step: 1, unit: '', ...R1, when: S => S.p.tag === 'none' }, { key: 'lampOn', type: 'toggle', label: 'Lamp shutter open', ...R1 }, { key: 'tag', type: 'select', label: 'Tag the oxygen', ...R1, rebuild: true, options: [{ value: 'none', label: 'no tag' }, { value: 'water', label: 'in the water' }, { value: 'co2', label: 'in the CO₂' }] }] },
      { group: 'Name the columns', when: is('room'), items: [1, 2, 3, 4].map(i => ({ key: 'n' + i, type: 'select', label: (i < 3 ? 'Goes in, column ' : 'Comes out, column ') + i, display: true, restructure: false, options: [{ value: '', label: 'not named yet' }].concat(NAMES.map(n => ({ value: n, label: n }))) })) },
      { group: 'The leaf', when: is('leaf'), items: [
        { key: 'pore', label: 'Pore', min: 0, max: 10, step: 0.5, unit: 'µm open', fmt: v => fx(v, 1) }, { key: 'sun', label: 'Sunlight at the start', min: 0.5, max: 50, step: 0.5, unit: '% of full sun', ...R1, fmt: v => fx(v, v % 1 ? 1 : 0) }, { key: 'ca', label: 'CO₂ outside', min: 0, max: 0.1, step: 0.005, unit: '%', fmt: v => fx(v, 3) }, { key: 'T', label: 'Leaf temperature', min: 5, max: 45, step: 1, unit: '°C' }] },
      { group: 'Display', when: is('leaf'), items: [{ key: 'graph', type: 'select', label: 'Second graph across', display: true, restructure: false, options: [{ value: 'sun', label: 'light' }, { value: 'pore', label: 'pore' }, { value: 'ca', label: 'CO₂' }, { value: 'T', label: 'temperature' }] }] },
      { group: 'Graph', when: S => ['room', 'leaf', 'fair'].indexOf(S.p.setup) >= 0, items: [{ key: 'curve', type: 'toggle', label: 'Draw the whole curve for me', display: true, restructure: false }] },
      { group: 'Five years', when: is('willow'), items: [
        { key: 'tap', label: 'Water', min: 0, max: 120, step: 5, unit: 'litres a week', ...R1 }, { key: 'years', label: 'Let it grow', min: 0, max: 5, step: 1, unit: 'years', ...R1 }, { key: 'cover', type: 'toggle', label: 'Cover on the pot', ...R1 }] },
      { group: 'The weighing', when: is('willow'), items: [
        { key: 'dry', type: 'toggle', label: 'Dry the soil first', ...R1 }, { key: 'weigh', type: 'select', label: 'Weigh the tree', ...R1, options: [{ value: 'fresh', label: 'fresh' }, { value: 'dried', label: 'dried' }] }] },
      { group: 'Plant B', when: is('fair'), items: [
        { key: 'co2B', label: 'CO₂ in its air', min: 0, max: 200, step: 10, unit: '% of normal', ...R1 }, { key: 'root', type: 'select', label: 'Roots in', ...R1, options: Object.keys(rootSay).map(k => ({ value: k, label: rootSay[k] })) }, { key: 'light', type: 'toggle', label: 'Light on', ...R1 }] },
      { group: 'Both plants', when: is('fair'), items: [{ key: 'days', label: 'Let them grow', min: 7, max: 28, step: 7, unit: 'days', ...R1 }] },
      { group: 'Your verdict', when: is('fair'), items: CLAIMS.map(c => ({ key: 'v_' + c[0], type: 'select', label: c[1], display: true, restructure: false, options: VD })).concat([{ key: 'check', type: 'toggle', label: 'Check my verdicts', display: true, restructure: false }]) }
    ],
    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ room: 'The air in the room', spot: S.p.rainbow ? 'Where the bacteria gather' : 'The crowd at each spot', atoms: 'Filling the sugar', leaf: 'How fast the leaf works', willow: 'Five years', fair: 'The two plants' })[S.p.setup], draw: plot1 },
      { title: S => ({ room: 'More leaves: better air?', spot: S.p.rainbow ? 'Which colours are put to work' : 'Which colours the ribbon takes in', atoms: 'How much water does a sugar need?', leaf: 'One change at a time', willow: 'Tree against soil', fair: 'Every level of CO₂' })[S.p.setup], draw: plot2 }
    ],
    readouts, equation, eqNote: EQ_NOTE,
    problems: [
      { source: 'CAST pattern · rates', params: preset({}), q: 'In one day a big house plant with 1 m² of leaves takes in 61 g of carbon dioxide. A resting person breathes out 1,000 g. If every square metre went on taking in 61 g a day, how many square metres would take in as much as the person breathes out?', predict: { label: 'Leaves needed', unit: 'm²', tol: 0.05 }, measure: () => 1000 / roomEnd(BASE).in, working: '1,000 ÷ 61 = <b>16.4 m²</b>. The room itself needs about 20 m², because with more leaves there is less carbon dioxide for each, and they slow down.' },
      { source: 'CAST pattern · conservation of matter', params: preset({ leaf: 20 }), q: 'In one day 20 m² of leaves took in 989 g of carbon dioxide and used 405 g of water. They gave out 719 g of oxygen. How many grams of sugar did they make?', predict: { label: 'Sugar made', unit: 'g', tol: 0.03 }, measure: S => roomEnd(S.p).made, working: 'In: 989 + 405 = 1,394 g. Out: 719 g of oxygen, so 1,394 − 719 = <b>675 g</b> of sugar. The matter that goes in all comes out.' },
      { source: 'CAST pattern · percentages', params: preset({ setup: 'spot' }), q: 'There are 300 bacteria on the slide. After 16 seconds, 145 of them are crowded round spot 1. What percentage is that?', predict: { label: 'Share at spot 1', unit: '%', tol: 0.08 }, measure: S => 100 * memo('b16' + [S.p.x1, S.p.z1, S.p.x2, S.p.z2, S.p.bright, S.p.nm, S.p.cell].join(), () => bactRun(S.p, 16, NB)).near1 / NB, working: '145 ÷ 300 = 0.483, about <b>48 %</b>. Not one is at spot 2, on the clear part.' },
      { source: 'CAST pattern · counting atoms', params: preset({ setup: 'atoms' }), q: 'You have 6 carbon dioxide and 4 water. A sugar needs 12 hydrogen atoms, and each water brings 2. How many more waters do you need?', predict: { label: 'Waters to add', unit: '', tol: 0.01 }, measure: S => atomsOf(S.p).add.water, working: '4 waters bring 4 × 2 = 8 hydrogen atoms. 12 − 8 = 4 are missing, and 4 ÷ 2 = <b>2</b> more waters.' },
      { source: 'CAST pattern · conservation of mass', params: preset({ setup: 'atoms', water: 6 }), q: '264 units of carbon dioxide and 108 units of water make one sugar and 192 units of oxygen. What is the mass of the sugar?', predict: { label: 'Mass of the sugar', unit: 'units', tol: 0.01 }, measure: S => atomsOf(S.p).mass.sugar, working: '264 + 108 = 372 units go in. 372 − 192 = <b>180</b> units of sugar.' },
      { source: 'CAST pattern · reading a graph', params: preset({ setup: 'leaf', pore: 8, graph: 'T', curve: true }), q: 'Take a leaf in normal air with its pore 8 µm open and the Sun at 25 % or more. Draw its second graph across temperature. At about what temperature does it make sugar fastest?', predict: { label: 'Best temperature', unit: '°C', tol: 0.12 }, measure: S => { let b = 0, m = -1e9; for (let t = 5; t <= 45; t++) { const v = leafNow(Object.assign({}, S.p, { T: t, sun: 50 })).sugar; if (v > m) { m = v; b = t; } } return b; }, working: 'The curve climbs from 5 °C, is highest at about <b>24 °C</b>, then falls. Near 45 °C the leaf uses more sugar than it makes. With the pore less open the best temperature is lower: about 19 °C at 1 µm.' },
      { source: 'Stretch · ratios', params: preset({ setup: 'leaf', pore: 8 }), q: 'With the pore 8 µm open, a hand-sized leaf makes 12.9 mg of sugar an hour and loses 2,640 mg of water. How many milligrams of water does it lose for each milligram of sugar?', predict: { label: 'Water for each mg of sugar', unit: 'mg', tol: 0.03 }, measure: S => { const N = leafNow(S.p); return N.water * 1000 / N.sugar; }, working: '2,640 ÷ 12.9 = <b>205 mg</b>. The pore that lets carbon dioxide in lets far more water out. That is why pores shut on dry days.' },
      { source: 'CAST pattern · percentages', params: preset({ setup: 'willow' }), q: 'The tree gained 74,500 g and the soil lost 57 g. What percentage of the tree’s gain could the soil explain, at the very most?', predict: { label: 'Share the soil could explain', unit: '%', tol: 0.10 }, measure: S => { const W = willowAt(S.p, 5); return -100 * W.soilChange / W.gain; }, working: '57 ÷ 74,500 = 0.00077, which is <b>0.077 %</b>: less than a tenth of one per cent.' },
      { source: 'CAST pattern · using evidence', params: preset({ setup: 'fair', co2B: 100, root: 'minerals' }), q: 'Plant A, in good soil, grew 10.0 g. Plant B, in clear water with minerals, grew 9.7 g. By what percentage did B fall short of A?', predict: { label: 'B falls short by', unit: '%', tol: 0.12 }, measure: S => { const F = fairEnd(S.p); return 100 * (F.A.gain - F.B.gain) / F.A.gain; }, working: '10.0 − 9.7 = 0.3 g, and 0.3 ÷ 10.0 = <b>3 %</b>. A plant with no soil grew almost as well, so its mass cannot have come mostly from soil.' }
    ],
    walkthrough: [
      { title: 'Four columns, six names', ask: 'Two things go into the leaves and two come out. Which are they? Two of the six names belong to no column. Which two?', reveal: 'In: carbon dioxide and water. Out: oxygen and sugar. Light has no column, because light is energy and has no grams. Soil has none, because none went in. This is <b>photosynthesis</b>. Now put the names on the columns yourself.', params: preset({ leaf: 20 }) },
      { title: 'Follow the bacteria', ask: 'A rainbow falls on a green thread. The light is there all along it. Will the bacteria crowd evenly?', reveal: 'No. Two crowds form, in the blue-violet and in the red. A thin green thread lets most green light through, so it makes little oxygen there. Engelmann saw this in 1882. Now change the seaweed from green to red, and predict again.', params: preset({ setup: 'spot', rainbow: true, bright: 100 }) },
      { title: 'Which oxygen?', ask: 'The oxygen atoms in the water are orange. Will they end up in the sugar, in the oxygen gas, or some in each?', reveal: 'All in the gas. Every breath of oxygen you take was once part of water. Counting atoms could not show this; heavy oxygen did.', params: preset({ setup: 'atoms', tag: 'water' }) },
      { title: 'What is the leaf short of?', ask: 'The pore is nearly shut, and the Sun is about to be doubled. If the leaf then works no faster, what must it be short of?', reveal: 'Carbon dioxide. Open the pore and watch the sugar meter. Then look at the water meter: that is the price of an open pore.', params: preset({ setup: 'leaf' }) },
      { title: 'Was van Helmont right?', ask: 'He said the tree came from water alone. Does his weighing prove that?', reveal: 'No. It rules out the soil as the main source. It does not show what the rest was. He never thought to test the air, which touched every leaf. Now weigh the tree dried: about half of it was water, so half is still unexplained.', params: preset({ setup: 'willow' }) },
      { title: 'One run is not enough', ask: 'B will get no carbon dioxide. Suppose that it does not grow. Could you then say “a plant is made from carbon dioxide <b>and</b> water”?', reveal: 'Not yet. You have shown that carbon dioxide is needed. Take away the water next, then the soil, one at a time. Then place your four pegs. “True of every plant” stays at <b>can’t tell</b>: you tested one kind.', params: preset({ setup: 'fair' }) }
    ],
    quiz: [
      { q: 'What goes into a leaf and is turned into sugar and oxygen?', options: ['carbon dioxide and water', 'soil and water', 'oxygen and sunlight', 'light and soil'], answer: 0, why: 'Light gives the energy, but only matter can become matter: carbon dioxide and water.' },
      { q: 'Light falls on a clear part of a living cell. Is oxygen made there?', options: ['no, only where light falls on a chloroplast', 'yes, light makes oxygen', 'yes, every part of a cell makes it', 'only at night'], answer: 0, why: 'The same light on two places drew one crowd of bacteria, at the green ribbon.' },
      { q: 'You have 6 carbon dioxide, 5 water and a very bright light. Can you finish one sugar?', options: ['no, hydrogen atoms are missing', 'yes, light fills the gap', 'yes, carbon can stand in for hydrogen', 'no, there is too much water'], answer: 0, why: 'Five waters bring 10 hydrogen atoms and a sugar needs 12. Light cannot make atoms.' },
      { q: 'A leaf’s pores are nearly shut on a bright day. What would speed it up most?', options: ['opening the pores', 'more light', 'more soil', 'less water'], answer: 0, why: 'It is short of carbon dioxide, so more light changes nothing.' },
      { q: 'What did van Helmont’s dried soil show?', options: ['the soil lost far too little to build the tree', 'trees are made of soil', 'trees are made of water only', 'soil is never used at all'], answer: 0, why: 'The soil lost about 57 g and the tree gained 74 kg. That rules out soil as the main source; it does not prove “water alone”.' },
      { q: 'You take away B’s water and its light together, and it does not grow. What have you shown?', options: ['nothing about which one mattered', 'that water is needed', 'that light is needed', 'that soil is not needed'], answer: 0, why: 'Two changes at once: either could be the cause. A fair test changes one thing.' }
    ].map((q, i) => { const k = [2, 0, 3, 1, 2, 1][i], o = q.options.slice(1); o.splice(k, 0, q.options[0]); return Object.assign({}, q, { options: o, answer: k }); }),
    notes: '<p><b>In and out.</b> Leaves take in carbon dioxide and water and give out oxygen and sugar. Light supplies the energy. The grams in equal the grams out.</p>' +
      '<p><b>Where.</b> Only the green parts, the chloroplasts, do it, and only in light.</p>' +
      '<p><b>Atoms.</b> 6 CO₂ + 6 H₂O → C₆H₁₂O₆ + 6 O₂. No atom is made or lost; they change partners.</p>' +
      '<p><b>How fast.</b> What is in shortest supply sets the pace: light, carbon dioxide or warmth.</p>' +
      '<p><b>What a tree is made of.</b> Mostly carbon dioxide from the air and water. Soil gives a small but needed share: the minerals.</p>' +
      '<div class="pyq"><em>Misconception to catch</em> “A plant gets its food, and its mass, from the soil.” The soil under a tree that gained 74 kg lost about as much as a matchbox holds. And one house plant cannot freshen a room: it would take about 20 m² of brightly lit leaves to keep up with one resting person.</div>'
  });

  L.models = L.models || {};
  L.models['g7c-photosynthesis'] = Object.assign(MODEL, { BASE, PREDICT });
})(window.InsightLab);
