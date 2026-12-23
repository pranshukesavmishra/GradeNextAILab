/* ============================================================
   GRADE 6 · UNIT B · CELLS, BODIES AND SENSES
   6B-1  The Microscope — Discovering Cells
   (B1.1 Cell theory; B1.2 Discovering cells; B1.3 Living vs nonliving;
    B1.4 Unicellular organisms; B1.5 Multicellular organisms;
    B1.6 Microscopic scale)

   One microscope on a bench, six investigations. What the eyepiece shows is
   computed: each specimen is drawn in micrometres as the light it lets
   through, and blurred by the blur the optics give — the objective's
   aperture sets the finest detail, 1.22λ ÷ (NA of the objective + NA of the
   condenser), the illuminating cone spreads whatever lies off the focal
   plane, the field is the eyepiece's field stop over the magnification, and
   the image comes out turned round. The living things obey their own
   physics: water molecules jostle small particles (Stokes–Einstein), a cell
   that stops swimming stops within a quarter of a micrometre (Reynolds number
   0.2), water leaks into a freshwater cell as fast as its contractile vacuole
   can bail it out, a colony that stops beating its flagella sinks.
     hooke        — Hooke's cork (1665) and Leeuwenhoek's animalcules (1676),
                    through their own instruments; count cells as Hooke did.
     theory       — cells from cells: count the phases in an onion root tip;
                    plant and animal cells side by side, as Schwann compared them.
     living       — alive or not? yeast, pollen, rock dust, salt: which grow,
                    which feed, which only jiggle.
     unicellular  — one cell that does everything: moves, eats, bails water, senses.
     multicellular — from Chlamydomonas to Volvox: cells that share the work.
     scale        — how small is small: calibrate, measure, and find the limit.
   Registration and every model load without a page (the tests run them in a
   bare VM); only the drawing uses GL3, A3 (a3-g6b.js) and KITMS.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
  const kit = () => window.KITMS;

  /* ============================================================
     THE MICROSCOPE — a standard school instrument
     Achromat objectives (Olympus PLN figures): 4×/0.10 (working distance
     18.5 mm), 10×/0.25 (10.6), 40×/0.65 (0.6), 100×/1.25 in oil (0.15).
     Eyepieces 10× (field number 18 mm), 15× (13), 20× (10); an Abbe
     condenser whose iris sets its NA up to 0.9; a camera that can enlarge
     the image further. White light counts as 550 nm.
     ============================================================ */
  const OBJ = {
    4: { NA: 0.10, WD: 18.5, n: 1, ring: 'red' },
    10: { NA: 0.25, WD: 10.6, n: 1, ring: 'yellow' },
    40: { NA: 0.65, WD: 0.6, n: 1, ring: 'light blue' },
    100: { NA: 1.25, WD: 0.15, n: 1.515, ring: 'white', oil: true }
  };
  const EYEPIECE = { 10: 18, 15: 13, 20: 10 };
  const FILTER = { white: 550, blue: 450, green: 546, red: 650 };
  const LAMP_COL = { white: '#FFF6E6', blue: '#C8D8FF', green: '#D4F2C8', red: '#FFD0C4' };
  const NA_COND = 0.9, EYE_RES = 73;                     // the eye resolves about 73 µm at 250 mm (one minute of arc)

  /* everything the optics decide, for the modern microscope */
  function optics(p) {
    const ob = OBJ[p.obj] || OBJ[10], lam = (FILTER[p.filter] || 550) / 1000, zoom = p.zoom || 1, eye = p.eye || 10;
    const noOil = p.obj === 100 && !p.oil;
    let NAo = ob.NA, n = ob.n;
    if (noOil) { NAo = 0.95; n = 1; }                   // through air no ray steeper than 72° gets out of the coverslip
    const NAc = Math.min(NAo, Math.max(0.02, p.cond == null ? 0.2 : p.cond));
    const r0 = 1.22 * lam / (NAo + NAc);                // Abbe, with the condenser
    const ab = noOil ? 0.9 : 0;                         // the objective is corrected for oil: in air, spherical aberration
    const r = Math.sqrt(r0 * r0 + ab * ab);
    const M = p.obj * eye * zoom;
    const field = (EYEPIECE[eye] || 18) * 1000 / (p.obj * zoom);   // µm across the field stop
    // light reaching the eye: the illuminating NA over the magnification, squared; the dimmer is logarithmic
    const lampPow = Math.pow(2, 8 * ((p.lamp == null ? 0.5 : p.lamp) - 0.5));
    const expo = lampPow * Math.pow(NAc / (p.obj * eye), 2) / Math.pow(0.175 / 100, 2) * (noOil ? 0.5 : 1) * (p.filter && p.filter !== 'white' ? 0.5 : 1);
    const bright = clamp(1 + 0.22 * Math.log2(Math.max(1e-6, expo)), 0.03, 1.6);
    const pc = clamp(1.12 - NAc / NAo, 0.1, 1);         // unstained edges show as the iris closes
    const th = Math.asin(Math.min(0.99, NAc / n)), sd = 0.344 * r;
    const sigma = dz => Math.sqrt(sd * sd + Math.pow(Math.abs(dz) * Math.tan(th) / 2, 2));
    return { NAo, NAc, lam, r, M, field, fov: field, expo, bright, pc, sigma, dof: lam * n / (NAo * NAo), useful: [500 * NAo, 1000 * NAo], empty: M > 1000 * NAo, low: M < 500 * NAo, noOil, haze: noOil ? 0.5 : 0, invert: true };
  }

  /* the two instruments that found cells, as a museum would describe them.
     Hooke's is an estimate: a stopped-down objective, about NA 0.06, and colour fringes.
     Leeuwenhoek's best surviving lens (Utrecht): about 270×, finest detail 1.35 µm (van Zuylen, 1981). */
  const INSTR = {
    hooke: { name: "Hooke's microscope, 1665", M: 50, r: 5, field: 2600, invert: true, haze: 0.18, lamp: '#FFE4B0' },
    leeu: { name: "Leeuwenhoek's lens, 1670s", M: 270, r: 1.35, field: 640, invert: false, haze: 0.05, lamp: '#FFF2DA' }
  };
  function instrOptics(p) {
    if (p.instr === 'modern') return optics(p);
    const I = INSTR[p.instr] || INSTR.hooke, sd = 0.344 * I.r;
    return { NAo: 0.61 * 0.55 / I.r, NAc: 0.61 * 0.55 / I.r, lam: 0.55, r: I.r, M: I.M, field: I.field, fov: I.field, bright: 0.95, pc: 0.7, sigma: dz => Math.sqrt(sd * sd + Math.pow(Math.abs(dz) * 0.12, 2)), dof: 8, useful: [I.M, I.M], empty: false, low: false, haze: I.haze, invert: I.invert, historic: I };
  }

  /* ============================================================
     HOOKE'S COUNT — "about threescore of these small Cells placed
     end-ways in the eighteenth part of an Inch": 1080 an inch, so
     1,166,400 in a square inch and 1,259,712,000 in a cubic inch.
     The lab counts the walls the graticule's line crosses.
     ============================================================ */
  const HOOKE = { perInch: 1080, perSqInch: 1166400, perCuInch: 1259712000 };
  function corkCount(slide, cx, cy, len) {
    if (!slide || !slide.cells) return { n: 0, len: 0, perInch: 0, perCu: 0 };
    const x0 = cx - len / 2, x1 = cx + len / 2;
    let n = 0;
    slide.cells.forEach(cl => {
      if (Math.abs(cl.cy - cy) > 30) return;
      const v = cl.v; let hit = false, lo = 1e9, hi = -1e9;
      for (let i = 0; i < v.length; i++) { const a = v[i], b = v[(i + 1) % v.length]; if ((a[1] - cy) * (b[1] - cy) <= 0 && a[1] !== b[1]) { const x = a[0] + (cy - a[1]) * (b[0] - a[0]) / (b[1] - a[1]); lo = Math.min(lo, x); hi = Math.max(hi, x); hit = true; } }
      if (hit && hi > x0 && lo < x1) n += (Math.min(hi, x1) - Math.max(lo, x0)) / (hi - lo);
    });
    const perInch = n / len * 25400;
    return { n, len, perInch, perSq: perInch * perInch, perCu: perInch * perInch * perInch };
  }

  /* ============================================================
     THE ROOT TIP — cells from cells
     An onion root tip's cells are spread through their cycle; a cell spends
     about 90 % of it in interphase, and mitosis (prophase 50 %, metaphase
     15 %, anaphase 10 %, telophase 25 % of it) takes the rest. The whole
     cycle is about 20 h at 20 °C and halves for every 10 °C warmer (Q10 = 2).
     If the cells are spread evenly through the cycle, the share of cells in
     a phase is the share of time spent in it.
     ============================================================ */
  const PHASES = ['I', 'P', 'M', 'A', 'T'];
  const PHASE_NAME = { I: 'interphase', P: 'prophase', M: 'metaphase', A: 'anaphase', T: 'telophase' };
  const PHASE_FRAC = { I: 0.9, P: 0.05, M: 0.015, A: 0.01, T: 0.025 };
  const cycleHours = Tc => 20 * Math.pow(2, (20 - Tc) / 10);
  function fieldsOf(n, fov) { const out = [[0, 0]]; const step = fov * 0.95; let k = 1; for (let ring = 1; out.length < n; ring++) for (let i = -ring; i <= ring && out.length < n; i++) for (let j = -ring; j <= ring && out.length < n; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== ring) continue; out.push([i * step, j * step * 0.6]); k++; } return out; }
  function rootCount(slide, fields, fov) {
    const tally = { I: 0, P: 0, M: 0, A: 0, T: 0 }, R = fov / 2;
    if (!slide || !slide.cells) return { tally, N: 0 };
    fields.forEach(([fx, fy]) => slide.cells.forEach(cl => { if ((cl.cx - fx) * (cl.cx - fx) + (cl.cy - fy) * (cl.cy - fy) < R * R) tally[cl.phase]++; }));
    const N = PHASES.reduce((u, k) => u + tally[k], 0);
    return { tally, N };
  }
  function rootEstimate(tally, N, Tc) {
    const T = cycleHours(Tc), est = {}, se = {};
    PHASES.forEach(k => { const f = N ? tally[k] / N : 0; est[k] = f * T; se[k] = N ? Math.sqrt(f * (1 - f) / N) * T : 0; });
    const mi = N ? (N - tally.I) / N : 0;
    return { T, est, se, mi, mitosis: mi * T };
  }

  /* ============================================================
     ALIVE OR NOT
     Brownian motion: D = kT ÷ (6πηa), water's viscosity by the Vogel
     equation; a 1 µm particle wanders about 1.3 µm in a second, warm or
     boiled, living or mineral — as Brown found in 1827–28.
     Yeast: buds every 1.5 h at 30–32 °C with sugar (cardinal temperatures
     5, 32, 45 °C; Monod on sugar, Ks 0.2 g/L); ferments the sugar to CO₂;
     a living cell turns methylene blue colourless, a dead one stays blue;
     above 50 °C it dies (boiling: at once).
     Salt: a drop of brine dries by evaporation (Hu and Larson's rate for a
     sessile drop), and NaCl comes out at 0.359 g for every gram of water
     that leaves; above 75 % humidity brine does not dry and salt dissolves.
     ============================================================ */
  const KB = 1.380649e-23;
  const viscosity = Tc => 2.414e-5 * Math.pow(10, 247.8 / (Tc + 273.15 - 140));
  const diffusion = (d_um, Tc, eta) => KB * (Tc + 273.15) / (6 * Math.PI * (eta || viscosity(Tc)) * d_um * 0.5e-6) * 1e12;   // µm²/s
  function cardinal(T, Tmin, Topt, Tmax) { if (T <= Tmin || T >= Tmax) return 0; return (T - Tmax) * (T - Tmin) * (T - Tmin) / ((Topt - Tmin) * ((Topt - Tmin) * (T - Topt) - (Topt - Tmax) * (Topt + Tmin - 2 * T))); }
  const YEAST_MU = Math.LN2 / 1.5;                                  // per hour, at the optimum
  const yeastRate = (Tc, sugar) => YEAST_MU * cardinal(Tc, 5, 32, 45) * sugar / (0.2 + sugar);   // per hour
  const yeastDeath = Tc => Tc < 50 ? 0 : Math.pow(10, (Tc - 60) / 5) * 0.4;   // per second: D(60 °C) ≈ 6 s
  const AW_NACL = 0.753, SOL_NACL = 0.359, RHO_NACL = 2.165;
  function evapRate(Rmm, RH, Tc, aw) {                                  // g/s of water from a sessile brine drop, contact angle 35°
    const Dv = 2.42e-5 * Math.pow((Tc + 273.15) / 293.15, 1.75), psat = 610.94 * Math.exp(17.625 * Tc / (Tc + 243.04));
    const cs = psat * 0.018015 / (8.314 * (Tc + 273.15)), th = 0.61;
    return Math.PI * Rmm * 1e-3 * Dv * cs * ((aw == null ? AW_NACL : aw) - RH / 100) * (0.27 * th * th + 1.30) * 1000;
  }

  /* ============================================================
     ONE CELL THAT DOES EVERYTHING
     Water leaks into a freshwater protist through its membrane in
     proportion to the difference in dissolved particles (about 64 mOsm
     inside, Stock et al. 2001, against a pond's 5); the contractile vacuole
     bails it out. Calibrated so pond water fires each of Paramecium's two
     vacuoles every 10 s; the period grows with salt and the vacuole stops
     near 0.19 % NaCl, where the cell starts to shrink instead.
     Food vacuoles of Congo-red yeast turn from red to blue as they acidify
     to about pH 3 in five minutes, and back as digestion ends.
     Swimming is at Reynolds number 0.2: speed falls as the water thickens
     (methyl cellulose), and a cell that stops beating stops dead.
     ============================================================ */
  const C_IN = 64, POND = 5;
  const osmOf = pct => POND + pct * 10 / 58.44 * 2 * 0.93 * 1000;  // % NaCl → mOsm, osmotic coefficient 0.93
  const PROTIST = {
    paramecium: { name: 'Paramecium', L: 200, v: 1000, cvV: 700, cvT0: 10, n: 2 },
    euglena: { name: 'Euglena', L: 55, v: 70, cvV: 60, cvT0: 16, n: 1 },
    amoeba: { name: 'Amoeba', L: 400, v: 1.5, cvV: 3000, cvT0: 90, n: 1 },
    chlamy: { name: 'Chlamydomonas', L: 10, v: 110, cvV: 8, cvT0: 12, n: 2 }
  };
  function cvPeriod(org, pct) { const P = PROTIST[org], k = 1 / (P.cvT0 * (C_IN - POND)), J = k * (C_IN - osmOf(pct)); return J > 0 ? 1 / J : Infinity; }
  const VISC = { water: 1, thin: 8, thick: 40 };                   // mPa·s: water, and two strengths of methyl cellulose
  const fvPH = age => { const m = age / 60; const acid = 7 - 4 * (1 - Math.exp(-m / 1.5)); return m < 8 ? acid : acid + (7 - acid) * (1 - Math.exp(-(m - 8) / 5)); };
  const FV_LIFE = 25 * 60, FV_EVERY = 75;                          // a vacuole lasts about 25 min; one forms every 75 s when food is plentiful

  /* ============================================================
     FROM ONE CELL TO MANY — the volvocine algae
     Each colony is a ball (or plate) of Chlamydomonas-like cells in jelly.
     Sinking and swimming speeds are measured values (sources beside the numbers).
     Chlamydomonas, Gonium, Pandorina and Eudorina: every
     cell can divide into a new colony. Pleodorina: the front half cannot.
     Volvox: about 2000 somatic cells that only swim, 16 gonidia that only
     divide — and a cell that stops to divide loses its flagella, so a colony
     whose cells all divided at once would sink.
     ============================================================ */
  const COLONY = {
    chlamy: { name: 'Chlamydomonas', N: 1, R: 5, cellD: 10, germ: 1, swim: 110, shape: 'one cell' },
    gonium: { name: 'Gonium', N: 16, R: 30, cellD: 10, germ: 1, swim: 40, shape: 'a flat plate of 16' },
    pandorina: { name: 'Pandorina', N: 16, R: 25, cellD: 12, germ: 1, swim: 75, shape: 'a tight ball of 16' },
    eudorina: { name: 'Eudorina', N: 32, R: 50, cellD: 13, germ: 1, swim: 100, shape: 'a hollow ball of 32' },
    pleodorina: { name: 'Pleodorina', N: 128, R: 100, cellD: 12, germ: 0.5, swim: 150, shape: 'a hollow ball of 128' },
    volvox: { name: 'Volvox', N: 2016, R: 200, cellD: 5, germ: 16 / 2016, swim: 160, shape: 'a hollow ball of about 2000' }
  };
  /* measured, not guessed. Volvox carteri 400 µm wide sinks at about 190 µm/s once its flagella stop, and swims up at about 160
     (Drescher et al. 2009, replotted in Pedley, Brumley & Goldstein 2016, fig. 2). Smaller kinds: sinking ∝ N^0.6 (Solari & Kessler 2006, table 4) */
  function sinkSpeed(c, eta) { return 190 * Math.pow(COLONY[c].N / 2016, 0.6) * 1e-3 / (eta || 1e-3); }

  /* ============================================================
     THE COUNTABLE SLIDES — built here, so the counts are the model's own
     ============================================================ */
  const hash2 = (i, j, s) => { let h = (i * 374761393 + j * 668265263 + (s || 0) * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1000003) / 1000003; }; }
  function blobIn(x, y, ax, ay, s) { const th = Math.atan2(y / ay, x / ax), r = Math.hypot(x / ax, y / ay); return r < 1 + 0.1 * Math.sin(3 * th + s) + 0.07 * Math.sin(5 * th + 2 * s) + 0.04 * Math.sin(9 * th + s); }
  /* Hooke's cork, cut across: a honeycomb whose corners are shared and shaken a little; 23.5 µm apart along the count */
  function corkCells(seed) {
    const r = rng(seed), a = 25400 / HOOKE.perInch, s = r() * 6, h = a * Math.sqrt(3) / 2, R0 = a / Math.sqrt(3), cells = [];
    const q = 0.01 * a, jit = (x, y) => { const qx = Math.round(x / q), qy = Math.round(y / q); return [x + (hash2(qx, qy, seed) - 0.5) * a * 0.3, y + (hash2(qy, qx, seed + 7) - 0.5) * a * 0.3]; };
    for (let j = -40; j <= 40; j++) for (let i = -70; i <= 70; i++) {
      const cx = i * a + (j & 1 ? a / 2 : 0), cy = j * h;
      if (!blobIn(cx, cy, 1300, 640, s)) continue;
      const v = []; for (let m = 0; m < 6; m++) { const an = Math.PI / 6 + m * Math.PI / 3; v.push(jit(cx + Math.cos(an) * R0, cy + Math.sin(an) * R0)); }
      cells.push({ cx, cy, v, dark: hash2(i, j, seed + 3) < 0.07 });
    }
    return cells;
  }
  /* a squashed root tip: files of small cells, each dealt a phase in proportion to the time spent in it */
  function rootCells(seed) {
    const r = rng(seed), cells = [];
    const pick = u => { let acc = 0; for (const k of PHASES) { acc += PHASE_FRAC[k]; if (u < acc) return k; } return 'I'; };
    // files of cells that bend and narrow towards the tip (at the left); behind the tip the cells grow longer
    const half = x => 500 * Math.sqrt(clamp((x + 900) / 700, 0, 1)), bend = x => 16 * Math.sin(x / 210 + seed), nar = x => 0.72 + 0.28 * clamp((x + 900) / 900, 0, 1), map = (x, y) => [x, y * nar(x) + bend(x)];
    const wob = (x, k) => 1.9 * Math.sin(x / 21 + k * 2.3 + seed) + 1.1 * Math.sin(x / 8.3 + k * 5.1);      // the wall between two files bends, and both files share it
    let y = -620, row = 0;
    while (y < 620) {
      const h = 13.5 + r() * 8; let x = -900 + r() * 20, tilt = 0; const at = (a, b, k) => map(a, b + wob(a, k));
      while (x < 900) {
        const w = (14 + r() * 14) * (1 + 0.35 * clamp((x + 200) / 1100, 0, 1)), t0 = tilt, t1 = tilt = (r() - 0.5) * 5, cx = x + w / 2, m = map(cx, y + h / 2);
        if (Math.abs(m[1] - bend(cx)) < half(cx)) {
          const v = [at(x - t0, y, row), at(cx, y, row), at(x + w - t1, y, row), at(x + w + t1, y + h, row + 1), at(cx, y + h, row + 1), at(x + t0, y + h, row + 1)];
          cells.push({ cx, cy: m[1], w, h: h * nar(cx), v, a: (r() - 0.5) * 0.2, phase: pick(r()), f: r(), seed: Math.floor(r() * 1e6) });
        }
        x += w;
      }
      y += h; row++;
    }
    return cells;
  }

  /* ============================================================
     SET-UPS, PARAMETERS
     ============================================================ */
  const SETUPS = [
    { value: 'hooke', label: "Hooke's cork and Leeuwenhoek's animalcules", teaches: ['B1.2'] },
    { value: 'theory', label: 'Every cell from a cell', teaches: ['B1.1'] },
    { value: 'living', label: 'Alive or not?', teaches: ['B1.3'] },
    { value: 'unicellular', label: 'One cell that does everything', teaches: ['B1.4'] },
    { value: 'multicellular', label: 'From one cell to many', teaches: ['B1.5'] },
    { value: 'scale', label: 'How small is small?', teaches: ['B1.6'] }
  ];
  const is = v => S => S.p.setup === v;
  const scopeIs = S => S.p.setup !== 'hooke' || S.p.instr === 'modern';
  const BASE = {
    setup: 'hooke', seed: 1,
    obj: 10, eye: 10, zoom: 1, filter: 'white', cond: 0.18, lamp: 0.5, oil: true, focus: 0, sx: 0, sy: 0, grat: false, follow: true,
    instr: 'hooke', hspec: 'cork', countLine: true,
    tspec: 'root', tempR: 20, fields: 4, orcein: true, mark: false, line: 0.8, near: 1, cyc: 0.56, run: true, cut: 0.62, check: false, guess: 0, verdict: '', auto: 0, both: false, quiet: false,
    lspec: 'yeast', temp: 25, sugar: 20, boil: false, mb: false, rh: 45, lapse: 60,
    org: 'paramecium', salt: 0, food: true, light: 'off', visc: 'thin',
    colony: 'volvox', divide: false, split: false,
    sspec: 'diatoms'
  };
  /* the lamp setting that gives a comfortable image for an objective and an iris (exposure 1) */
  function lampFor(q) { const NAo = (OBJ[q.obj] || OBJ[10]).NA, NAc = Math.min(NAo, Math.max(0.02, q.cond)), e = Math.pow(NAc / (q.obj * (q.eye || 10)), 2) / Math.pow(0.175 / 100, 2) * (q.filter && q.filter !== 'white' ? 0.5 : 1); return clamp(0.5 - Math.log2(e) / 8, 0.05, 1); }
  function preset(o) { const q = Object.assign({}, BASE, o, { pre: 1, auto: 0 }); if (o.lamp == null) q.lamp = +lampFor(q).toFixed(2); return q; }   // pre: set by a preset, so setup keeps its settings
  const SETUP_DEFAULTS = {
    hooke: { instr: 'hooke', hspec: 'cork', near: 4, line: 0.8, obj: 10, cond: 0.18, zoom: 1, eye: 10, grat: false },
    theory: { tspec: 'root', obj: 100, cond: 0.6, zoom: 1, eye: 10, grat: false, mark: false },
    living: { lspec: 'yeast', obj: 100, cond: 0.6, zoom: 1, eye: 10, oil: true, lapse: 600, temp: 30, grat: false },
    unicellular: { org: 'paramecium', obj: 40, cond: 0.4, zoom: 1, eye: 10, follow: true, grat: false },
    multicellular: { colony: 'volvox', obj: 10, cond: 0.18, zoom: 1, eye: 10, follow: true, grat: false },
    scale: { sspec: 'diatoms', obj: 10, cond: 0.2, zoom: 8, eye: 10, grat: false, sx: 200 }
  };
  /* a slide picked from the list is mounted as its button would mount it: its own lens, iris, speed, ruler and cut */
  const SLIDE = {
    theory: { root: { obj: 100, cond: 0.6 }, elodea: { obj: 40, cond: 0.35 }, cheek: { obj: 40, cond: 0.45, cut: 0.4 } },
    living: { yeast: { obj: 100, cond: 0.6, lapse: 600, temp: 30 }, pollen: { obj: 40, cond: 0.3, lapse: 1, temp: 25 }, rock: { obj: 40, cond: 0.3, lapse: 1, temp: 25 }, salt: { obj: 10, cond: 0.18, lapse: 60, temp: 25, rh: 45 } },
    unicellular: { paramecium: { obj: 40, cond: 0.4, visc: 'thin' }, euglena: { obj: 10, cond: 0.18, light: 'dim', follow: false, visc: 'thin' }, amoeba: { obj: 40, cond: 0.4, visc: 'water' }, chlamy: { obj: 40, cond: 0.4, visc: 'thin' } },
    multicellular: { volvox: { obj: 10, cond: 0.18 }, pleodorina: { obj: 10, cond: 0.18 }, eudorina: { obj: 40, cond: 0.4 }, pandorina: { obj: 40, cond: 0.4 }, gonium: { obj: 40, cond: 0.4 }, chlamy: { obj: 40, cond: 0.4 }, leaf: { obj: 40, cond: 0.4, cut: 0.04 } },
    scale: { micrometer: { obj: 10, cond: 0.2, grat: true }, letter: { obj: 4, cond: 0.06, grat: true }, hair: { obj: 10, cond: 0.2, grat: true }, cheek: { obj: 40, cond: 0.45, grat: true }, blood: { obj: 100, cond: 0.9, grat: true, zoom: 4 }, bacteria: { obj: 100, cond: 0.9, grat: true, zoom: 8 }, diatoms: { obj: 10, cond: 0.2, zoom: 8, sx: 200 }, virus: { obj: 100, cond: 0.9 } }
  };
  const slideKey = p => p.setup === 'unicellular' ? p.org : p.setup === 'multicellular' ? p.colony : specOf(p);
  const mountSlide = S => { const p = S.p, d = (SLIDE[p.setup] || {})[slideKey(p)]; if (!d) return; Object.assign(p, { focus: 0, sx: 0, sy: 0, zoom: 1, grat: false, oil: true, cut: BASE.cut, boil: false, mb: false, divide: false, split: false, light: 'off', follow: true }, d); p.lamp = +lampFor(p).toFixed(2); };
  /* a lens turned in: the iris is opened to suit it, the lamp with it, and a camera zoomed far past the lens comes back */
  const IRIS = { 4: 0.06, 10: 0.2, 40: 0.52, 100: 0.9 }, IRIS2 = { 4: 0.06, 10: 0.18, 40: 0.4, 100: 0.6 };
  const lensTurned = S => { const p = S.p; p.cond = (p.setup === 'scale' ? IRIS : IRIS2)[p.obj] || p.cond; if (p.obj >= 40 && p.zoom > 4) p.zoom = p.obj === 40 && p.sspec === 'diatoms' ? 10 : 4; p.lamp = +lampFor(p).toFixed(2); };
  const setupDefaults = S => { Object.assign(S.p, { focus: 0, sx: 0, sy: 0, check: false, guess: 0, verdict: '' }, SETUP_DEFAULTS[S.p.setup] || {}); S.p.lamp = +lampFor(S.p).toFixed(2); };
  /* the lab's opening parameters know no set-up: a setting still as it was dealt takes the set-up's own value */
  const DEALT = Object.assign(preset({ hspec: 'cork', near: 4 }), { auto: 1 });
  const dealt = p => { const d = SETUP_DEFAULTS[p.setup] || {}, lamp = p.lamp === DEALT.lamp; Object.keys(d).forEach(k => { if (p[k] === DEALT[k]) p[k] = d[k]; }); if (lamp) p.lamp = +lampFor(p).toFixed(2); };

  /* where each slide is worth looking first, and how it is prepared */
  const SPEC = {
    cork: { stain: 'none', tint: '#B98548' }, pepper: { stain: 'none', tint: '#B8C890' }, plaque: { stain: 'none', tint: '#E4DCCB' },
    root: { stain: 'orcein', tint: '#C0507E' }, elodea: { stain: 'none', tint: '#58A048' }, cheek: { stain: 'mb', tint: '#3E64C0' },
    yeast: { stain: 'none', tint: '#D8C79A' }, pollen: { stain: 'none', tint: '#D8B45A' }, rock: { stain: 'none', tint: '#B8B0A0' }, salt: { stain: 'none', tint: '#E8ECEE' },
    micrometer: { stain: 'none', tint: '#606468' }, letter: { stain: 'none', tint: '#D8CBB0' }, hair: { stain: 'none', tint: '#8A5A30' }, blood: { stain: 'wright', tint: '#D07888' },
    bacteria: { stain: 'cv', tint: '#7A48B0' }, diatoms: { stain: 'none', tint: '#C8CCC4' }, virus: { stain: 'none', tint: '#E0E4E8' }, leaf: { stain: 'sf', tint: '#6A9A50' },
    pond: { stain: 'none', tint: '#B0C890' }
  };
  function specOf(p) {
    switch (p.setup) {
      case 'hooke': return p.hspec;
      case 'theory': return p.tspec;
      case 'living': return p.lspec;
      case 'unicellular': return 'pond';
      case 'multicellular': return p.colony === 'leaf' ? 'leaf' : 'pond';
      default: return p.sspec;
    }
  }
  function stainOf(p) {
    const k = specOf(p);
    if (p.setup === 'theory' && k === 'root') return p.orcein ? 'orcein' : 'none';
    if (p.setup === 'living' && k === 'yeast') return p.mb ? 'mb' : 'none';
    return (SPEC[k] || SPEC.pond).stain;
  }
  const MOUNT = { iodine: '#FBF3DE', mb: '#EEF3FD', orcein: '#FCEFF4', cv: '#F6F1FB', wright: '#FBF4F6', sf: '#F6FAF2', none: '#FFFFFF' };
  function opticsOf(p) { return p.setup === 'hooke' ? instrOptics(p) : optics(p); }

  /* ============================================================
     SETTING UP THE SLIDE AND WHAT LIVES ON IT
     ============================================================ */
  function swimmerOf(kind, x, y, r, extra) { return Object.assign({ kind, x, y, z: (r() - 0.5) * 16, a: r() * TAU, seed: Math.floor(r() * 1e5), turn: 0, back: 0 }, extra || {}); }
  function pondLife(S, r, mix) {
    const out = [];
    const add = (n, f) => { for (let i = 0; i < n; i++) out.push(f(i)); };
    const spread = (R) => { const a = r() * TAU, d = Math.sqrt(r()) * Math.min(R, mix.R || R); return [Math.cos(a) * d, Math.sin(a) * d]; };
    if (mix.para) add(mix.para, () => { const [x, y] = spread(900); return swimmerOf('paramecium', x, y, r, { L: 190 + r() * 40, W: 52 + r() * 8, h: 45, v0: PROTIST.paramecium.v, cv: [r(), r()], fv: [] }); });
    if (mix.eug) add(mix.eug, () => { const [x, y] = spread(700); return swimmerOf('euglena', x, y, r, { L: 50 + r() * 10, W: 11 + r() * 2, h: 12, v0: PROTIST.euglena.v, meta: 0.15 }); });
    if (mix.chl) add(mix.chl, () => { const [x, y] = spread(700); return swimmerOf('chlamy', x, y, r, { r: 5, h: 10, v0: PROTIST.chlamy.v }); });
    if (mix.vort) add(mix.vort, () => { const [x, y] = spread(500); return { kind: 'vorticella', x, y, z: 0, h: 30, a: r() * TAU, snap: 0, t0: r() * 20, seed: Math.floor(r() * 1e5), fixed: true }; });
    if (mix.diat) add(mix.diat, () => { const [x, y] = spread(800); return { kind: 'diatom', x, y, z: -10 + r() * 20, h: 8, a: r() * TAU, L: 50 + r() * 60, W: 10 + r() * 6, striae: 0.6, living: true, fixed: true }; });
    if (mix.bact) add(mix.bact, () => { const [x, y] = spread(mix.bactR || 600); const sp = r() < (mix.spiral || 0); return swimmerOf('swimmer', x, y, r, { L: sp ? 8 + r() * 6 : 2 + r() * 2.5, w: 0.8, spiral: sp, h: 3, v0: sp ? 25 : 20 + r() * 25 }); });
    return out;
  }
  function setup(S) {
    const ob0 = S.t > 0 ? S.ob : null; S.ob = null; S.nag = 0;
    S._places = null;                                   // a fresh start: the labels find their places again
    const p = S.p, first = S._lastSetup === undefined;
    // a new set-up chosen from the list, from the tabs or from a link opens with its own microscope settings;
    // a preset, a problem or a walkthrough step brings its own
    if (first ? p.auto && p.setup !== BASE.setup : (!p.pre && S._lastSetup !== p.setup)) setupDefaults(S);
    if (p.auto) dealt(p); const slideNow = p.setup + specOf(p) + p.instr + p.org + p.colony + p.seed, mount = p.setup + slideKey(p); if (!p.pre && S._mount && S._mount !== mount && S._lastSetup === p.setup) mountSlide(S); S._mount = mount; if (!p.pre && ob0 && ob0.k === askKey1(p) && S._lastSlide === slideNow) S.ob = ob0;       /* the same question goes on */ if (!p.pre && S._lastSlide && S._lastSlide !== slideNow) { p.check = false; p.verdict = ''; p.guess = 0; p.mark = false; } if (S._lastSlide && !p.pre && !(S.t > 0)) { p.check = false; p.verdict = ''; p.guess = 0; p.mark = false; S.ringed = {}; } /* Reset: the student's own work starts again */ if (S._lastSlide !== slideNow || p.pre) S.ringed = {}; S._lastSlide = slideNow; S.ringed = S.ringed || {};
    p.pre = 0; p.auto = 0; S._lastSetup = p.setup;
    const r = rng(1000 + p.seed * 7919 + SETUPS.findIndex(s => s.value === p.setup) * 131);
    S.t = 0; S.ts = 0; S.hist = []; S.msd = null; S._key = null; S._rng = null; S._lastTrack = 0; S._root = null; S._cork = null; S.shrink = 0; S.sunk = 0; S._obj = p.obj; S.grow = {}; S._pk = null;
    const k = specOf(p);
    S.dyn = []; S.slide = null; S.main = null; S.cells = null;
    // the countable slides are the model's own; the rest are mounts for what lives in them
    if (k === 'cork') S.cells = corkCells(p.seed);
    if (k === 'root') S.cells = rootCells(p.seed);
    if (p.setup === 'hooke' && k === 'pepper') S.dyn = pondLife(S, r, { para: 5, eug: 10, chl: 24, vort: 4, diat: 6, bact: 260, bactR: 700, R: 420 });
    if (p.setup === 'hooke' && k === 'plaque') S.dyn = pondLife(S, r, { bact: 900, bactR: 420, spiral: 0.12 });
    if (p.setup === 'living') livingSetup(S, r);
    if (p.setup === 'unicellular') protistSetup(S, r);
    if (p.setup === 'multicellular') colonySetup(S, r);
    S._sig = S.dyn.reduce((m, d) => { m[d.kind] = (m[d.kind] || 0) + 1; return m; }, {}); S._sig = Object.keys(S._sig).map(a => a + S._sig[a]).join() + (p.split ? 'S' : '');
    if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -1.4, phi: 0.25, dist: 2, target: [0, 0, 0], fov: 0.62 }); S.cam.minDist = 0.05; S.cam.maxDist = 12; S.camFor = p.setup; }
  }

  /* ---------- alive or not ---------- */
  function livingSetup(S, r) {
    const p = S.p, k = p.lspec;
    S.live = { yeastN: 0, dead: 0, co2: 0, water: 0, salt: 0, crystals: 0, grew: 0, t0: 0 };
    if (k === 'yeast') {
      for (let i = 0; i < 70; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 110; S.dyn.push({ kind: 'yeast', x: Math.cos(a) * d, y: Math.sin(a) * d, z: -2, h: 6, a: r() * TAU, rx: 2.4 + r() * 0.6, ry: 2 + r() * 0.4, bud: 0, ba: r() * TAU, prog: -Math.log2(1 - r() / 2), dead: p.boil || r() < 0.04, track: [] }); }
    } else if (k === 'pollen') {
      for (let i = 0; i < 5; i++) { const a = r() * TAU, d = 60 + r() * 380; S.dyn.push({ kind: 'pollen', x: Math.cos(a) * d, y: Math.sin(a) * d, z: -30, h: 70, a: r() * TAU, s: 95 + r() * 15, seed: i + 1, burst: r() < 0.6, fixed: true }); }
      for (let i = 0; i < 160; i++) { const g = S.dyn[i % 5], a = r() * TAU, d = 55 + r() * 120; S.dyn.push({ kind: 'particle', x: g.x + Math.cos(a) * d, y: g.y + Math.sin(a) * d, z: (r() - 0.5) * 20, h: 3, d: r() < 0.7 ? 1 + r() * 1.5 : 3.5 + r() * 2.5, el: 1 + r() * 0.9, a: r() * TAU, track: [] }); }
    } else if (k === 'rock') {
      const types = ['quartz', 'quartz', 'quartz', 'feldspar', 'mica'];
      for (let i = 0; i < 16; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 700, R = 18 + r() * r() * 110, v = []; const n = 5 + Math.floor(r() * 4); for (let j = 0; j < n; j++) { const b = j / n * TAU + (r() - 0.5) * 0.4; v.push([Math.cos(b) * R * (0.65 + r() * 0.45), Math.sin(b) * R * (0.65 + r() * 0.45)]); } S.dyn.push({ kind: 'grain', type: types[Math.floor(r() * types.length)], x: Math.cos(a) * d, y: Math.sin(a) * d, z: -R, h: 2 * R, a: r() * TAU, r: R, v, fixed: true }); }
      for (let i = 0; i < 180; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 600; S.dyn.push({ kind: 'particle', x: Math.cos(a) * d, y: Math.sin(a) * d, z: (r() - 0.5) * 20, h: 3, d: 0.6 + r() * r() * 4, el: 1 + r() * 0.8, a: r() * TAU, rock: true, track: [] }); }
    } else if (k === 'salt') {
      S.salt = { R: 560, water: 0.12e-3 * 0.736, dissolved: 0.12e-3 * 0.264, xs: [], edge: [], grew: 0 };   // 0.1 µL of saturated brine (1.2 g/mL): grams of water and of salt
      for (let i = 0; i < 9; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 420; S.salt.xs.push({ kind: 'salt', x: Math.cos(a) * d, y: Math.sin(a) * d, z: -2, h: 20, a: (r() - 0.5) * 0.6, m: 2e-9 * (0.5 + r()), e: 0 }); }
      S.dyn.push({ kind: 'dropEdge', x: 0, y: 0, R: 560, z: 0, h: 60, fixed: true }, { kind: 'saltCrust', x: 0, y: 0, pts: S.salt.edge, z: 0, h: 20, r: 700, fixed: true });
      S.salt.xs.forEach(c => { c.e = 1e4 * Math.cbrt(c.m / RHO_NACL); S.dyn.push(c); });
    }
  }
  /* ---------- one cell that does everything ---------- */
  function protistSetup(S, r) {
    const p = S.p, org = p.org;
    const n = { paramecium: 3, euglena: 26, amoeba: 1, chlamy: 34 }[org];
    for (let i = 0; i < n; i++) {
      const a = r() * TAU, d = i === 0 ? 0 : Math.sqrt(r()) * (org === 'amoeba' ? 0 : 420);
      const x = Math.cos(a) * d, y = Math.sin(a) * d;
      let it;
      if (org === 'paramecium') it = swimmerOf('paramecium', x, y, r, { L: 205, W: 56, h: 45, v0: PROTIST.paramecium.v, cv: [0.2, 0.7], fv: [] });
      else if (org === 'euglena') it = swimmerOf('euglena', x, y, r, { L: 55, W: 12, h: 12, v0: PROTIST.euglena.v, meta: 0.15 });
      else if (org === 'chlamy') it = swimmerOf('chlamy', x, y, r, { r: 5, h: 10, v0: PROTIST.chlamy.v });
      else it = { kind: 'amoeba', x, y, z: 0, h: 40, R: 150, seed: 7, a: r() * TAU, pods: [{ a: 0, len: 110, w: 0.35, g: 1 }, { a: 2.3, len: 50, w: 0.4, g: -0.3 }, { a: 4, len: 70, w: 0.32, g: -0.2 }], nuc: [15, -12], cvp: [-55, 35], cv: 0.3, fv: [] };
      it.z = i === 0 ? 0 : (r() - 0.5) * 30;
      S.dyn.push(it);
    }
    S.main = S.dyn[0];
    S.main.cvT = 0; S.fvClock = 0;
    // food, stained with Congo red: the cell has been feeding for half an hour, so vacuoles of every age are inside
    if (p.food && (org === 'paramecium' || org === 'amoeba')) {
      for (let age = 60; age < FV_LIFE; age += FV_EVERY) S.main.fv.push(fvAt(S.main, age, r));
      for (let i = 0; i < 160; i++) { const a = r() * TAU, d = 30 + Math.sqrt(r()) * 500; S.dyn.push({ kind: 'yeast', x: Math.cos(a) * d, y: Math.sin(a) * d, z: (r() - 0.5) * 20, h: 6, a: r() * TAU, rx: 2.4, ry: 2, bud: 0, ba: 0, dye: true, dead: true }); }
    }
    S.photo = [];
  }
  function fvAt(cell, age, r) { return cell.kind === 'amoeba' ? { age, x: (r() - 0.5) * 120, y: (r() - 0.5) * 90, r: 7 + r() * 5, dye: true, pH: fvPH(age) } : { age, u: age / 300 % 1, r: 4 + r() * 2.5, dye: true, pH: fvPH(age) }; }
  /* ---------- colonies ---------- */
  function colonySetup(S, r) {
    const p = S.p, c = p.colony;
    if (c === 'leaf') return;
    const C = COLONY[c], n = c === 'volvox' ? 3 : c === 'pleodorina' ? 4 : 7;
    for (let i = 0; i < n; i++) {
      const a = r() * TAU, d = i === 0 ? 0 : 200 + Math.sqrt(r()) * 900;
      const it = { kind: c === 'chlamy' ? 'chlamy' : c, x: Math.cos(a) * d, y: Math.sin(a) * d, z: i === 0 ? 0 : (r() - 0.5) * 60, h: c === 'gonium' ? 12 : 2 * C.R, a: r() * TAU, seed: i + 3, spin: r() * TAU, R: C.R, r: c === 'chlamy' ? 5 : undefined, v0: C.swim, n: 1800, turn: 0, back: 0 };
      if (c === 'volvox') it.daughters = Array.from({ length: 16 }, (_, j) => ({ p: [Math.cos(j * 2.39) * 0.55, Math.sin(j * 2.39) * 0.55, 0.2 + 0.5 * (j % 3) / 2], r: 30 + 4 * (j % 4), g: 1 }));
      S.dyn.push(it);
    }
    S.main = S.dyn[0];
    if (p.split) splitColony(S, r);
  }
  function splitColony(S, r) {
    const p = S.p, c = p.colony, C = COLONY[c], m = S.main;
    const cells = [];
    const N = Math.min(C.N, 90);
    for (let i = 0; i < N; i++) {
      const a = r() * TAU, d = C.R * (0.35 + r() * 1.15);
      const germ = c === 'volvox' ? i < 16 : c === 'pleodorina' ? i % 2 === 0 : true;
      cells.push({ kind: germ && c === 'volvox' ? 'gonidium' : 'chlamy', x: m.x + Math.cos(a) * d, y: m.y + Math.sin(a) * d, z: (r() - 0.5) * 20, h: 10, a: r() * TAU, r: germ && c === 'volvox' ? 14 : c === 'volvox' ? 2.5 : C.cellD / 2, v0: germ && c === 'volvox' ? 0 : 40, seed: i, soma: !germ, turn: 0, back: 0 });
    }
    S.dyn.splice(S.dyn.indexOf(m), 1, ...cells);
    S.main = cells[0];
  }

  /* ============================================================
     STEPPING — real time for the swimmers; the living set-up has a
     time-lapse, since yeast buds in hours and a drop dries in minutes
     ============================================================ */
  const DT_TRACK = 0.5;
  function step(S, dt) {
    const p = S.p; watch1(S, dt);
    S.t += dt; if (p.both && S.t > 0.2) { p.both = false; p.check = true; }     // a guided step shows both old lenses once its answer is out
    const r = S._rng || (S._rng = rng(99 + p.seed));
    if (p.setup === 'living') { const ds = dt * p.lapse; S.ts += ds; livingStep(S, ds, r); }
    else { S.ts += dt; if (p.setup === 'hooke' || p.setup === 'unicellular' || p.setup === 'multicellular') swimStep(S, dt, r); }
    if (p.setup === 'unicellular') protistStep(S, dt, r); if (S.grow) Object.values(S.grow).forEach(q => { q.t += dt; });
    // the stage follows the one being watched, as a student's hand on the knobs would
    if (p.follow && S.main && (p.setup === 'unicellular' || (p.setup === 'multicellular' && !p.divide))) { p.sx = clamp(S.main.x, -2500, 2500); p.sy = clamp(S.main.y, -2500, 2500); }
  }
  const normal = r => { const u = Math.max(1e-12, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
  function brown(it, D, dt, r) {
    const s = Math.sqrt(2 * D * dt);
    it.x += s * normal(r); it.y += s * normal(r); it.z = clamp(it.z + s * normal(r), -40, 40);
  }
  function swimStep(S, dt, r) {
    const p = S.p, eta = (p.setup === 'unicellular' && VISC[p.visc] || 1) * 1e-3, rel = eta / 1e-3, T = 20;
    const lightOn = p.setup === 'unicellular' && p.light !== 'off', bright = p.light === 'bright';
    S.dyn.forEach(it => {
      if (it.fixed) { if (it.kind === 'vorticella') { const ph = (S.t + it.t0) % 14; it.snap = ph < 0.25 ? ph / 0.25 : ph < 2.5 ? 1 - (ph - 0.25) / 2.25 : 0; } return; }
      if (it.kind === 'yeast' || it.kind === 'particle') { brown(it, diffusion(it.kind === 'yeast' ? 5 : it.d, T, eta), dt, r); return; }
      if (it.kind === 'gonidium') { it.z -= 20 * dt / rel; return; }
      if (it.kind === 'amoeba') return;
      const colony = COLONY[it.kind] && it.kind !== 'chlamy';
      let v = (it.v0 || 0) / rel;
      if (p.setup === 'multicellular' && p.divide) {                // flagella drawn in to divide: it sinks
        const vs = sinkSpeed(it.kind in COLONY ? it.kind : 'chlamy', eta) * dt, O = optics(p), dn = O.invert ? 1 : -1, H = O.field / 2 + (it.R || it.r || 5) * 1.3; it.stop = true; if (it === S.main) S.sunk = (S.sunk || 0) + vs; it.y += dn * vs; if (dn * (it.y - p.sy) > H) { it.y -= dn * 2 * H; it.x = p.sx + (r() - 0.5) * O.field * 0.8; }      // the microscope lies on its side, so down is down
        return;
      }
      it.stop = false; if (p.setup === 'multicellular' && it === S.main && S.sunk > 0) S.sunk = Math.max(0, S.sunk - (it.v0 || 0) * dt);     // swimming, it climbs back
      // turning: a random walk of heading, a turn toward (or away from) the light for those with an eyespot
      let da = normal(r) * Math.sqrt(2 * (it.kind === 'swimmer' ? 1.2 : 0.35) * dt);
      if (lightOn && (it.kind === 'euglena' || it.kind === 'chlamy')) { const want = bright ? Math.PI : 0; da += 1.6 * Math.sin(want - it.a) * dt; }
      if (it.kind === 'paramecium') {
        if (it.back > 0) { it.back -= dt; v = -v * 0.6; if (it.back <= 0) it.a += (r() < 0.5 ? 1 : -1) * (0.8 + r()); }
        else if (r() < dt * 0.08 || Math.hypot(it.x, it.y) > 1500) it.back = 0.35;
      }
      if (Math.hypot(it.x, it.y) > 1600) da += 2 * dt * Math.sign(Math.sin(Math.atan2(-it.y, -it.x) - it.a) || 1);
      if (p.split && p.setup === 'multicellular' && Math.hypot(it.x, it.y) > COLONY[p.colony].R * 1.4) da = 9 * dt * Math.sign(Math.sin(Math.atan2(-it.y, -it.x) - it.a) || 1);     // they turn back at the edge of the drop, so they can be watched
      it.a += da;
      it.x += Math.cos(it.a) * v * dt; it.y += Math.sin(it.a) * v * dt;
      it.z = it === S.main ? 0 : it.z + normal(r) * Math.sqrt(2 * 0.6 * dt) - it.z * 0.05 * dt;   // the one watched keeps to the focal plane, as a watcher would keep it
      if (colony) it.spin = (it.spin || 0) + dt * 0.6;
    });
  }
  function protistStep(S, dt, r) {
    const p = S.p, m = S.main, org = p.org, P = PROTIST[org];
    // the contractile vacuoles fill at the rate water leaks in, and empty at once
    const T = cvPeriod(org, p.salt);
    S.cvPeriod = T;
    if (org === 'amoeba') { m.cv = isFinite(T) ? (m.cv + dt / T) % 1 : m.cv; amoebaStep(S, m, dt, r); }
    else if (m.cv) { m.cv = m.cv.map((f, i) => isFinite(T) ? (f + dt / T) % 1 : f); }
    S.dyn.forEach(it => { if (it !== m && it.cv && Array.isArray(it.cv) && isFinite(T)) it.cv = it.cv.map(f => (f + dt / T) % 1); });
    // shrinking in salt: water leaves faster than the vacuole could ever matter
    const over = osmOf(p.salt) - C_IN;
    // the cell loses water until inside matches outside (Boyle–van ’t Hoff, a third of it solids): it shrinks over minutes
    const target = over > 0 ? clamp(0.67 * (1 - C_IN / osmOf(p.salt)), 0, 0.6) : 0;
    S.shrink = (S.shrink || 0) + (target - (S.shrink || 0)) * Math.min(1, dt / 6);   // minutes in life; shown 15 times faster
    if (org === 'paramecium' || org === 'euglena') m.shrink = 1 - Math.pow(1 - S.shrink, 0.44);
    // food vacuoles: one forms at the mouth every 75 s while food lasts, carried round, acidified, emptied
    if (m.fv) {
      if (p.food && (org === 'paramecium' || org === 'amoeba')) { S.fvClock += dt; if (S.fvClock >= FV_EVERY) { S.fvClock -= FV_EVERY; m.fv.push(fvAt(m, 0, r)); } }
      m.fv.forEach(v => { v.age += dt; v.pH = fvPH(v.age); if (v.u != null) v.u = v.age / 300 % 1; });
      m.fv = m.fv.filter(v => v.age < FV_LIFE);
    }
    // the share of green swimmers in the lit half, for the plot
    if (org === 'euglena' || org === 'chlamy') {
      const sw = S.dyn.filter(it => it.kind === org), lit = sw.filter(it => it.x > 0).length;
      if (!S.photo.length || S.t - S.photo[S.photo.length - 1][0] > 0.5) S.photo.push([S.t, lit / Math.max(1, sw.length)]);
      if (S.photo.length > 400) S.photo.shift();
    }
  }
  function amoebaStep(S, m, dt, r) {
    const v = PROTIST.amoeba.v / (VISC[S.p.visc] || 1);
    m.pods.forEach(pd => { pd.len = clamp(pd.len + pd.g * 6 * dt, 8, 150); if (pd.len >= 150 || (pd.g < 0 && pd.len <= 8)) pd.g = -pd.g * (0.5 + r()); });
    const lead = m.pods.reduce((u, q) => q.len > u.len ? q : u, m.pods[0]);
    m.x += Math.cos(lead.a) * v * dt; m.y += Math.sin(lead.a) * v * dt;
    if (r() < dt * 0.02) m.pods.push({ a: r() * TAU, len: 8, w: 0.3 + r() * 0.15, g: 1 });
    if (m.pods.length > 5) m.pods = m.pods.filter(q => q.len > 9 || q.g > 0).slice(-5);
  }
  /* the film of sugar water over the view: each g/L of sugar feeds about 32 more cells (0.1 g of yeast from 1 g of sugar, 25 pg a cell, 8 nL) */
  const PER_SUGAR = 32, sugarLeft = S => Math.max(0, S.p.sugar - Math.max(0, S.live.yeastN - 70) / PER_SUGAR);
  function livingStep(S, ds, r) {
    const p = S.p, k = p.lspec, T = p.temp, eta = viscosity(T);
    if (k === 'yeast') {
      const left = sugarLeft(S), mu = yeastRate(T, left) / 3600, die = yeastDeath(T);    // per second
      const born = [];
      S.dyn.forEach(c => {
        if (c.kind !== 'yeast') return;
        if (!c.dead && (p.boil || (die > 0 && r() < 1 - Math.exp(-die * ds)))) c.dead = true;
        if (!c.dead && mu > 0) {
          c.prog += ds * mu / Math.LN2;
          c.bud = clamp((c.prog - 0.3) / 0.7, 0, 1);
          if (c.prog >= 1) { c.prog = 0; c.bud = 0; if (S.dyn.length + born.length >= 700) S.live.extra = (S.live.extra || 0) + 1; else born.push({ kind: 'yeast', x: c.x + Math.cos(c.ba) * 5.2, y: c.y + Math.sin(c.ba) * 5.2, z: c.z, h: 6, a: r() * TAU, rx: c.rx * 0.92, ry: c.ry * 0.92, bud: 0, ba: c.ba + (r() - 0.5) * 1.4, prog: 0, dead: false, track: [] }); c.ba += 2.2 + r(); }
        }
        brown(c, diffusion(5, T, eta) * 0.3, ds, r);          // resting on the glass: hindered to about a third
      });
      S.dyn.push(...born); if (S.live.extra) S.live.extra *= Math.exp(mu * ds);     // those pushed out of the view go on dividing
      const live = S.dyn.filter(c => c.kind === 'yeast' && !c.dead).length;
      if (live && mu > 0) { S.live.co2 += live * ds * mu * 0.02; while (S.live.co2 > 1) { S.live.co2 -= 1; const a = r() * TAU, d = Math.sqrt(r()) * 240; S.dyn.push({ kind: 'co2', x: Math.cos(a) * d, y: Math.sin(a) * d, z: 4, h: 30, r: 3, grow: 1, fixed: true }); } }
      S.dyn.forEach(b => { if (b.kind === 'co2' && b.r < 45 && live && mu > 0) b.r += ds * mu * 30; });
      S.live.yeastN = S.dyn.filter(c => c.kind === 'yeast').length + Math.round(S.live.extra || 0); S.live.dead = S.dyn.filter(c => c.kind === 'yeast' && c.dead).length;
    } else if (k === 'pollen' || k === 'rock') {
      S.dyn.forEach(it => { if (it.kind === 'particle') brown(it, diffusion(it.d, T, eta), ds, r); });
    } else if (k === 'salt') {
      const s = S.salt, big = s.xs.reduce((u, c) => Math.max(u, c.e), 0), all = s.dissolved + s.xs.reduce((u, c) => u + c.m, 0), aw = 1 - (1 - AW_NACL) * clamp(s.water > 0 ? s.dissolved / s.water / SOL_NACL : 1, 0, 1), most = p.rh / 100 > AW_NACL ? all / (SOL_NACL * (1 - p.rh / 100) / (1 - AW_NACL)) : 0, ew = clamp(evapRate(Math.max(s.R, big) / 1000, p.rh, T, aw) * ds, s.water - Math.max(s.water, most), Math.max(0, s.water - most));   // it stops where the brine is as damp as the air
         // grams of water lost (+) or taken from damp air (−)
      let dW = Math.min(s.water, ew);
      if (dW > 0) {                                                      // drying: salt comes out of solution onto the crystals
        s.water -= dW; const out = clamp(s.dissolved - s.water * SOL_NACL, 0, s.dissolved); s.dissolved -= out; s.grew += out;
        const area = s.xs.reduce((u, c) => u + c.e * c.e, 0) || 1;
        const none = !s.xs.some(c => c.e > 0); s.xs.forEach(c => { c.m += none ? out / s.xs.length : out * c.e * c.e / area; c.e = 1e4 * Math.cbrt(c.m / RHO_NACL); });
        if (r() < ds * 0.05 && s.water > 0) { const a = r() * TAU; const c = { kind: 'salt', x: Math.cos(a) * s.R * 0.9, y: Math.sin(a) * s.R * 0.9, z: -2, h: 20, a: (r() - 0.5) * 0.6, m: 1e-10, e: 0 }; c.e = 1e4 * Math.cbrt(c.m / RHO_NACL); s.xs.push(c); S.dyn.push(c); }
      } else if (dW < 0) {                                              // humid air: the brine takes water in and the crystals dissolve
        const take = -dW; s.water += take; const back = Math.min(take * SOL_NACL, s.xs.reduce((u, c) => u + c.m, 0));
        const tot = s.xs.reduce((u, c) => u + c.m, 0) || 1; s.xs.forEach(c => { c.m = Math.max(0, c.m - back * c.m / tot); c.e = 1e4 * Math.cbrt(c.m / RHO_NACL); }); s.dissolved += back;
      }
      const m0 = 0.12e-3, R0 = 560, frac = (s.water + s.dissolved) / m0;
      const R = frac > 0.02 ? R0 * Math.cbrt(frac) : 0;
      if (R < s.R - 20) { for (let i = 0; i < 24; i++) { const a = r() * TAU; s.edge.push([Math.cos(a) * s.R, Math.sin(a) * s.R, 2 + r() * 5]); } }
      s.R = R; S.dyn.forEach(it => { if (it.kind === 'dropEdge') it.R = R; });
    }
    // tracks, for the wandering plot
    if (S.ts - (S._lastTrack || 0) >= DT_TRACK || !S._lastTrack) {
      S._lastTrack = S.ts;
      S.dyn.forEach(it => { if (it.track) { it.track.push([S.ts, it.x, it.y]); if (it.track.length > 80) it.track.shift(); } });
      S.hist.push([S.ts, k === 'yeast' ? S.live.yeastN : k === 'salt' ? S.salt.xs.reduce((u, c) => Math.max(u, c.e), 0) : 0, k === 'yeast' ? S.live.dead : k === 'salt' ? S.salt.water * 1e6 : 0]);
      if (S.hist.length > 600) S.hist.shift();
    }
  }

  /* ============================================================
     THE STAGE, in GL3 — two windows on one thing: the eyepiece (the specimen as a solid
     that light goes through) and beside it the instrument, or the same living thing cut open
     ============================================================ */
  const fmtUm = v => v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 0 : 2) + ' mm' : v >= 10 ? v.toFixed(0) + ' µm' : v >= 1 ? v.toFixed(v < 2 ? 2 : 1) + ' µm' : (v * 1000).toFixed(0) + ' nm';
  const fmtN = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const mono = (s, w) => (w || 500) + ' ' + s + 'px "IBM Plex Mono",monospace';
  const g3 = () => window.GL3, a3 = () => window.A3_6B;
  const BIG = { hooke: 1, theory: 1, living: 1, scale: 1 };           // set-ups where the eyepiece is the larger window
  const cycOf = S => S.p.run ? (S.t * 0.045 + 0.30) % 1 : S.p.cyc;
  const STAGE_T = [[0, 'interphase', 'I'], [0.06, 'prophase', 'P'], [0.51, 'metaphase', 'M'], [0.645, 'anaphase', 'A'], [0.735, 'telophase', 'T'], [0.96, 'two new cells', 'I']];   // the clock of one division: prophase half of it, metaphase 15 %, anaphase 10 %, telophase 25 %
  const stageAt = u => STAGE_T.reduce((a, s) => u >= s[0] ? s : a, STAGE_T[0]);
  const warp = u => { const K = [[0, 0], [0.06, 0.09], [0.51, 0.40], [0.645, 0.57], [0.735, 0.71], [0.96, 0.95], [1, 1]]; for (let i = 1; i < K.length; i++) if (u <= K[i][0]) return K[i - 1][1] + (u - K[i - 1][0]) / (K[i][0] - K[i - 1][0]) * (K[i][1] - K[i - 1][1]); return 1; };
  const PCOL = { I: '#C9D4EA', P: '#FFB35C', M: '#6FE0A0', A: '#62C8FF', T: '#D69BFF' };

  const wide = (f, Ly) => a3().wide(f, Ly), clear = Ly => Ly.c.map(([x, y]) => ({ x: x - Ly.R - 8, y: y - Ly.R - 34, w: 2 * Ly.R + 16, h: 2 * Ly.R + 72 })).concat([{ x: 0, y: 56, w: Ly.th ? Ly.nar ? 160 : 312 : Ly.nar ? 170 : 200, h: Ly.th && !Ly.nar ? 106 : 42 }]), plate = (ctx, x, y, w, h) => { ctx.fillStyle = 'rgba(8,11,19,.80)'; ctx.beginPath(); ctx.roundRect(x - w / 2, y, w, h, 7); ctx.fill(); };   // the scene fills the stage; the eyepiece floats on it, its words on dark plates
  function lay(g, S) {
    const W = g.w, H = g.h, nar = W < 640, big = BIG[S.p.setup], top = nar ? 74 : 84, bot = nar ? (S.p.setup === 'theory' && S.p.tspec === 'root' ? 92 : 62) : S.p.setup === 'theory' && S.p.tspec === 'root' ? 92 : 62;
    const R = nar ? Math.min(big ? W * 0.25 : W * 0.2, (H - top - bot) / 2) : Math.min((H - top - bot) / 2, W * (big ? 0.22 : 0.145));
    const pad = nar ? 17 : 20, cx = W - R - pad;
    return { nar, mid: !nar && W < 760, R, th: S.p.setup === 'theory', cx, cy: top + (H - top - bot) / 2, c: [[cx, top + (H - top - bot) / 2]], W, H, bw: Math.round(W - 2 * R - pad - (nar ? 4 : 12)) };
  }

  /* ---------- the eyepiece ---------- */
  /* Hooke's eye could dwell on a part of his field: `near` draws that part larger, no sharper */
  const shown = p => { const O = opticsOf(p); return p.setup === 'hooke' && p.near > 1 ? Object.assign({}, O, { field: O.field / p.near }) : O; };
  const THICK = { cork: 8, root: 4, elodea: 12, cheek: 2, yeast: 4, pollen: 30, rock: 12, salt: 20, pepper: 14, plaque: 4, micrometer: 1, letter: 30, hair: 40, blood: 3, bacteria: 1, diatoms: 2, virus: 2, leaf: 3, pond: 12 };
  function fieldScene(S) {
    const p = S.p, k = specOf(p), stain = stainOf(p);
    return g3().scene(S, 'field|' + [p.setup, k, p.seed, stain, S._sig].join('|'), K => {
      const st = K.group(), F = a3().FIELD, d = { cells: S.cells || [], seed: p.seed, stained: stain === 'orcein' }; st.matrixAutoUpdate = false;
      const spec = F[k] ? F[k](K, st, d) : F.pond(K, st, d), life = S.dyn.length ? a3().fieldLife(K, st, S) : null, mats = K.sc.transM || [];
      return s => { const v = s._fv, q = 1 / v.field; st.matrix.set(q, 0, q * v.a, -q * (v.sx + v.a * v.f), 0, 0, -q, q * v.f, 0, q, q * v.b, -q * (v.sy + v.b * v.f), 0, 0, 0, 1); st.matrixWorldNeedsUpdate = true; if (v.first) { if (spec && spec.step) spec.step(s, v); if (life) life.step(s); mats.forEach(m => { m.uniforms.edge.value = m.userData.edge * v.pc; }); } };
    }, { env: 0, key: 0, rim: 0, radius: 1 });
  }
  const canv = n => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
  function drawField(S, g, Ly, O) {
    const p = S.p, k = specOf(p), G = g3(), st = stainOf(p), sc = fieldScene(S), ctx = g.ctx, { cx, cy, R } = Ly; if (!sc) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), n0 = Math.round(2 * R * dpr), px = n0 / O.field, sd = O.sigma(0), tan = 2 * Math.sqrt(Math.max(0, Math.pow(O.sigma(100), 2) - sd * sd)) / 100, thick = THICK[k] || 6;
    const cone = tan * (Math.abs(p.focus) + thick) * px, N = cone < 1.5 ? 1 : cone < 5 ? 5 : cone < 16 ? 9 : 15, own = tan * Math.abs(p.focus) * px;
    const blur = Math.sqrt(Math.pow(sd * px, 2) + Math.pow(own * 0.5 / Math.sqrt(N), 2) * 1.6), n = Math.max(48, Math.round(n0 * clamp(1.15 / Math.max(0.01, Math.sqrt(blur * blur + own * own * 0.1)), 0.16, 1)));
    const live = S.dyn.length || k === 'elodea', key = [sc.key, n, N, p.focus, p.sx, p.sy, O.field, O.r, O.pc, O.NAc, live ? S.t : 0].join('|');
    const B = S._fb || (S._fb = [canv(8), canv(8), canv(8)]);
    if (B.key !== key) {
      B.key = key; B.forEach(c => { if (c.width !== n) c.width = c.height = n; });
      const cam = B.cam || (B.cam = Camera({ theta: -Math.PI / 2, phi: 0, dist: 0.5 / Math.tan(0.05), target: [0, 0, 0], fov: 0.1 })), x = B[0].getContext('2d'), fg = { ctx: x, w: n / dpr, h: n / dpr, theme: g.theme, quality: 1 }, lamp = O.historic ? O.historic.lamp || '#FFE2B0' : LAMP_COL[p.filter] || LAMP_COL.white, bg = a3().mixHex(lamp, MOUNT[st] || '#FFFFFF', 0.55);
      for (let i = 0; i < N; i++) { const q = Math.sqrt((i + (N > 1 ? 0.5 : 0)) / N) * tan, a = i * 2.39996; S._fv = { field: O.field, sx: p.sx, sy: p.sy, f: p.focus, a: N > 1 ? q * Math.cos(a) : 0, b: N > 1 ? q * Math.sin(a) : 0, first: i === 0, pc: 0.35 + 0.65 * O.pc, r: O.r, px: n / O.field }; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.globalAlpha = 1 / (i + 1); G.draw(fg, S, sc, { cam, bg }); }
      x.globalAlpha = 1; const s = blur * n / n0; B.out = B[0];
      if (s > 0.3) [[1, 0], [0, 1]].forEach(([ux, uy], j) => { const y = B[1 + j].getContext('2d'); y.setTransform(1, 0, 0, 1, 0, 0); let w = 0; [[0, 6], [-1, 4], [1, 4], [-2, 1], [2, 1]].forEach(([o, a]) => { w += a; y.globalAlpha = a / w; if (!o) { y.globalAlpha = 1; } y.drawImage(B[j], o * s * ux, o * s * uy); }); y.globalAlpha = 1; B.out = B[1 + j]; });
    }
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip(); ctx.translate(cx, cy); if (O.invert) ctx.rotate(Math.PI); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(B.out, -R, -R, 2 * R, 2 * R);
    if (O.historic && p.instr === 'hooke') { ctx.globalCompositeOperation = 'multiply'; [['rgba(255,214,170,1)', 1.012], ['rgba(190,214,255,1)', 0.99]].forEach(([c, s]) => { ctx.globalAlpha = 0.18; ctx.drawImage(B.out, -R * s, -R * s, 2 * R * s, 2 * R * s); }); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    if (O.haze) { ctx.fillStyle = 'rgba(236,226,206,' + (O.haze * 0.7) + ')'; ctx.fillRect(-R, -R, 2 * R, 2 * R); }
    if (O.bright < 1) { ctx.fillStyle = 'rgba(8,6,4,' + (1 - O.bright) + ')'; ctx.fillRect(-R, -R, 2 * R, 2 * R); } else if (O.bright > 1) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.92, (O.bright - 1) * 1.5) + ')'; ctx.fillRect(-R, -R, 2 * R, 2 * R); }
    const v = ctx.createRadialGradient(0, 0, R * 0.55, 0, 0, R); v.addColorStop(0, 'rgba(20,12,4,0)'); v.addColorStop(0.86, 'rgba(20,12,4,' + (O.historic ? 0.30 : 0.12) + ')'); v.addColorStop(1, 'rgba(4,3,2,.75)'); ctx.fillStyle = v; ctx.fillRect(-R, -R, 2 * R, 2 * R); ctx.restore();
    // the eyepiece's own ring, and the focus wheel's mark on it
    ctx.save(); const rg = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R); rg.addColorStop(0, '#6C7482'); rg.addColorStop(0.35, '#20252E'); rg.addColorStop(0.7, '#0E1117'); rg.addColorStop(1, '#4A515E'); ctx.strokeStyle = rg; ctx.lineWidth = Ly.nar ? 4 : 7; ctx.beginPath(); ctx.arc(cx, cy, R + ctx.lineWidth / 2, 0, TAU); ctx.stroke(); ctx.restore();
    S._view = { Ly, O, toScreen: (x, y) => { const s = O.invert ? -1 : 1, q = 2 * R / O.field; return [cx + (x - p.sx) * q * s, cy - (y - p.sy) * q * s]; }, pxPerUm: 2 * R / O.field };
    g.handle(cx, cy, R - 14, 'view');
  }
  const focA = f => clamp(f / 120, -1, 1) * 0.9;                       // the wheel's mark, round the right of the ring
  function drawRim(S, g, Ly, O) {
    const p = S.p, ctx = g.ctx, { cx, cy, R, nar } = Ly; ctx.save(); ctx.textBaseline = 'alphabetic';
    ctx.font = mono(nar ? 11 : 13, 700); ctx.textAlign = 'center'; const tt = Math.round(O.M) + '×' + (nar ? '' : ' · ' + (p.setup === 'hooke' && p.near > 1 ? 'looking at ' : 'field ') + fmtUm(O.field)); plate(ctx, cx, cy - R - (nar ? 19 : 27), ctx.measureText(tt).width + 16, nar ? 16 : 21); ctx.fillStyle = O.empty ? '#FFB35C' : '#EAF1FF'; ctx.fillText(tt, cx, cy - R - (nar ? 7 : 12));
    const pxPer = 2 * R / O.field, want = O.field * 0.24, len = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000].reduce((u, v) => Math.abs(v - want) < Math.abs(u - want) ? v : u, 1), Lp = len * pxPer, by = cy + R + (nar ? 14 : 18); plate(ctx, cx, by - 8, Math.max(Lp, 60) + 18, 28);
    ctx.strokeStyle = '#EAF1FF'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx - Lp / 2, by); ctx.lineTo(cx + Lp / 2, by); ctx.moveTo(cx - Lp / 2, by - 4); ctx.lineTo(cx - Lp / 2, by + 4); ctx.moveTo(cx + Lp / 2, by - 4); ctx.lineTo(cx + Lp / 2, by + 4); ctx.stroke(); ctx.font = mono(11.5, 600); ctx.fillStyle = '#EAF1FF'; ctx.fillText(fmtUm(len), cx, by + 15); ctx.restore();
    const a = -focA(p.focus), fx = cx + Math.cos(a) * (R + 3), fy = cy + Math.sin(a) * (R + 3); ctx.save(); ctx.strokeStyle = 'rgba(255,211,107,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R + (nar ? 2 : 3.5), -0.9, 0.9); ctx.stroke(); ctx.fillStyle = 'rgba(5,8,15,.7)'; ctx.beginPath(); ctx.arc(fx, fy, 9, 0, TAU); ctx.fill(); ctx.strokeStyle = '#FFD36B'; ctx.lineWidth = 2.2; ctx.stroke(); ctx.restore(); g.handle(fx, fy, 15, 'focus');
    if (!nar && g.labels !== false) { ctx.save(); ctx.fillStyle = '#FFD36B'; ctx.font = '600 11.5px "IBM Plex Sans",sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(5,8,15,.85)'; const tx = Math.min(g.w - 4, fx + 18); ctx.strokeText('focus', tx, fy - 12); ctx.fillText('focus', tx, fy - 12); ctx.restore(); }
  }
  /* what is marked on the field: Hooke's line, the dividing cells, the graticule */
  function overlays(S, g, Ly, O) {
    const p = S.p, ctx = g.ctx, V = S._view, { cx, cy, R } = Ly; ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip(); let end = null;
    if (p.setup === 'hooke' && p.hspec === 'cork' && p.countLine) {
      const C = corkCountView(S, O), [x0, y0] = V.toScreen(p.sx - C.len / 2, C.y), [x1] = V.toScreen(p.sx + C.len / 2, C.y); ctx.strokeStyle = 'rgba(40,20,0,.7)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); ctx.stroke(); ctx.strokeStyle = '#FFD050'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.fillStyle = '#FFD050'; if (p.check) C.walls.forEach(x => { const [X] = V.toScreen(x, C.y); ctx.fillRect(X - 0.8, y0 - 6, 1.6, 12); }); end = [Math.max(x0, x1), y0];
    }
    if (p.setup === 'theory' && p.tspec === 'root' && S.cells) { if (!p.mark) drawTaps(S, ctx, V); else { const Rf = O.field / 2, now = stageAt(cycOf(S))[2]; S.cells.forEach(c => { if (c.phase === 'I' || (c.cx - p.sx) ** 2 + (c.cy - p.sy) ** 2 > Rf * Rf) return; const [X, Y] = V.toScreen(c.cx, c.cy), on = c.phase === now; ctx.strokeStyle = 'rgba(20,8,20,.55)'; ctx.lineWidth = on ? 5 : 3; ctx.beginPath(); ctx.arc(X, Y, Math.max(4, c.w * 0.58 * V.pxPerUm), 0, TAU); ctx.stroke(); ctx.strokeStyle = PCOL[c.phase]; ctx.lineWidth = on ? 3.2 : 1.6; ctx.stroke(); }); drawTaps(S, ctx, V); } }
    if (p.grat && scopeIs(S)) { const d = 100 / p.obj * V.pxPerUm * 1, L = d * 100, x0 = cx - (R / d * 0.8 < 9 ? Math.floor(R / d * 0.8) : Math.round(Math.min(50, R / d * 0.8) / 10) * 10) * d, s = d < 2.2 ? 5 : 1; ctx.strokeStyle = 'rgba(10,14,22,.85)'; ctx.fillStyle = 'rgba(10,14,22,.95)'; ctx.lineWidth = 1; ctx.beginPath(); const gy = cy - (p.sspec === 'micrometer' ? 16 : 0); ctx.moveTo(x0, gy); ctx.lineTo(x0 + L, gy); for (let i = 0; i <= 100; i += s) { const h = i % 10 ? i % 5 ? 5 : 8 : 12; ctx.moveTo(x0 + i * d, gy); ctx.lineTo(x0 + i * d, gy - h); } ctx.stroke(); ctx.font = mono(10.5, 700); ctx.textAlign = 'center'; ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,255,255,.88)'; for (let i = 0; i <= 100; i += 10 * d < 24 ? 20 : 10) { ctx.strokeText(String(i), x0 + i * d, cy - (p.sspec === 'micrometer' ? 34 : -13)); ctx.fillText(String(i), x0 + i * d, cy - (p.sspec === 'micrometer' ? 34 : -13)); } }
    ctx.restore();
    if (end) { ctx.save(); ctx.fillStyle = 'rgba(5,8,15,.45)'; ctx.beginPath(); ctx.arc(end[0], end[1], 11, 0, TAU); ctx.fill(); ctx.strokeStyle = '#FFD36B'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.restore(); g.handle(end[0], end[1], 15, 'line'); }
  }
  /* the student's own rings, and which cells of this field they are */
  function drawTaps(S, ctx, V) { Object.keys(S.ringed || {}).forEach(k => { const c = S.cells[k]; if (!c) return; const [X, Y] = V.toScreen(c.cx, c.cy), R = Math.max(6, c.w * 0.74 * V.pxPerUm); ctx.strokeStyle = 'rgba(5,8,15,.75)'; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.arc(X, Y, R, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2; ctx.stroke(); }); }
  function tapScore(S) { const p = S.p, Rf = optics(p).field / 2, inF = c => (c.cx - p.sx) ** 2 + (c.cy - p.sy) ** 2 < Rf * Rf, here = (S.cells || []).filter(inF), mine = Object.keys(S.ringed || {}).map(k => S.cells[k]).filter(c => c && inF(c)); return { n: mine.length, right: mine.filter(c => c.phase !== 'I').length, all: here.filter(c => c.phase !== 'I').length, cells: here.length }; }
  /* ---------- the student answers first: buttons on the stage ---------- */
  const EVERY = { micrometer: ['The ruler on this slide is marked in hundredths of a millimetre. How long is the whole ruler?', ['1 mm', '1 cm', '1 inch'], 0, 'its 100 small steps of 10 µm make 1 mm'], letter: ['How wide is a printed e in a newspaper?', ['about a tenth of a millimetre', 'about a millimetre', 'about a centimetre'], 1, 'it is 1.2 mm wide'], hair: ['How wide is a hair?', ['about 70 µm', 'about 7 µm', 'about 1 mm'], 0, 'about 72 µm: 14 would fit in a millimetre'], cheek: ['How wide is one cell from inside your cheek?', ['about 6 µm', 'about 600 µm', 'about 60 µm'], 2, 'about 60 µm: 17 would fit in a millimetre'], blood: ['How wide is a red blood cell?', ['about 80 µm', 'about 30 µm', 'about 8 µm'], 2, 'about 7.5 µm: 130 would fit in a millimetre'], bacteria: ['How long is one yoghurt bacterium?', ['about 3 µm', 'about 30 µm', 'about 300 µm'], 0, 'about 3 µm: 300 would fit in a millimetre'] };
  const LIVEQ = { yeast: 'Yeast looks like beige dust. Is the yeast on this slide alive?', pollen: 'Specks from inside pollen jiggle about in water. Are the specks alive?', rock: 'Specks of rock jiggle about in water too. Are they alive?', salt: 'Salt crystals grow in this drop. Are they alive?' };
  const aliveNow = S => S.p.lspec === 'yeast' && S.live && S.live.yeastN > S.live.dead;
  function ask1(S) {
    const p = S.p, O = S.ob || {}, mk = (q, o, a, done, now, why) => ({ q, o, a, done, now, why });
    if (p.setup === 'hooke') { if (p.hspec === 'cork') return p.countLine ? mk('In 1665 Robert Hooke looked at a thin slice of cork and saw little boxes. About how many of them fit along one inch?', ['about 10', 'about 100', 'about 1,000'], 2, settled(S), 'Count the boxes the gold line crosses, set “My count”, then press check.', 'Hooke counted 1,080 to the inch, and named the boxes cells') : null; const who = p.instr === 'hooke' ? 'Hooke’s microscope' : p.instr === 'leeu' ? 'Leeuwenhoek’s one tiny lens' : 'a school microscope', v = seenAs(p.hspec === 'pepper' ? 2 : 3, opticsOf(p).r)[0]; return mk('Bacteria are about ' + (p.hspec === 'pepper' ? 2 : 3) + ' µm long: 500 would fit across a pinhead. What will ' + who + ' show of them?', ['their shape', 'only specks', 'nothing at all'], { yes: 0, dot: 1, no: 2 }[v], !!p.check, 'Look into the round view, then press “what could be seen?”.', 'the finest detail it shows is ' + fmtUm(opticsOf(p).r)); }
    if (p.setup === 'theory') { if (p.tspec === 'root') return mk('Look at 100 cells in the tip of a growing root. About how many are dividing at any moment?', ['about 1', 'about 10', 'about half'], 1, !!p.mark, 'Tap the cells that are dividing, then check your rings.', 'a cell spends about a tenth of its life dividing and the rest growing'); return p.tspec === 'elodea' ? mk('This is one single cell of a pondweed. Is it alive on its own?', ['alive', 'not alive'], 0, !!O.look, 'Drag the knife to open the cell, and watch the green discs.', 'its green discs keep streaming: the cell is the smallest thing that is alive') : mk('Plants are made of cells. Are you?', ['yes', 'no'], 0, !!O.look, 'Drag the knife to open the cell, and look for its parts.', 'every blue patch is a cell from the inside of someone’s cheek'); }
    if (p.setup === 'living') { const V = testedRows(S), open = V.filter(q => !q[3] || q[1] === '?').length, a = aliveNow(S) ? 0 : 1; return mk(LIVEQ[p.lspec], ['alive', 'not alive'], a, open === 0, 'Tap each line of the checklist to test it: ' + (V.length - open) + ' of ' + V.length + ' answered.', a ? { yeast: 'these cells were killed: they do not grow, feed or clear the dye', pollen: 'water pushes the specks about; boiled ones jiggle the same', rock: 'water pushes small specks about, and rock was never alive', salt: 'crystals only gain or lose salt as the water dries: no cells, no food, no young' }[p.lspec] : 'it is made of cells that feed, grow, bud and keep the dye out'); }
    if (p.setup === 'unicellular') return mk('Water leaks into this ' + PROTIST[p.org].name + ' all the time, and a tiny pump bails it out. Add ' + (O.salt0 > 0 ? 'more ' : 'a little ') + 'salt to the water. What will the pump do?', ['work faster', 'stay the same', 'work slower'], 2, !!O.salt, 'Drag the brine pipette, then time the pump.', 'in saltier water less leaks in, so there is less to bail out');
    if (p.setup === 'multicellular') {
      if (p.colony === 'leaf') return mk('This is a slice of a leaf. How many kinds of cell build it?', ['1', 'about 6', 'about 100'], 1, !!O.look, 'Drag the gold ring to lift its layers apart.', 'skin, guard, sugar-making, spongy and two kinds of pipe cell each do one job');
      const C = COLONY[p.colony]; if (C.N < 2) return mk('Chlamydomonas is one single cell. Can it swim, feed and make young all by itself?', ['yes', 'no'], 0, !!O.look, 'Watch it swim, and drag the knife to look inside.', 'one cell can be a whole living thing');
      if (p.split) return mk(C.name + ' is broken into single cells. Which of them can start a new colony?', ['all of them', 'only some', 'none'], C.germ >= 1 ? 0 : 1, !!O.split, C.germ >= 1 ? 'Tap a gold ring: can that cell divide?' : 'Tap a big cell and a small one: which can divide?', C.germ >= 1 ? 'every cell can still do every job' : 'the swimming cells can only swim; the big ones make the young');
      return mk('A cell cannot swim while it divides. What will happen to ' + C.name + ' if all its cells divide at once?', ['it swims on', 'it breaks apart', 'it sinks'], 2, (O.div || 0) > 2.5, p.divide ? 'Watch it.' : 'Press “make every cell divide” on the stage.', C.germ < 1 ? 'so most of its cells only swim, and a few big ones make the young' : 'a small colony sinks slowly, so it can stop swimming for a while');
    }
    if (p.sspec === 'virus') return mk('A virus here is 0.3 µm long and 0.02 µm wide. Will the strongest light microscope show it?', ['yes, its shape', 'no'], 1, (O.t || 0) > 5, '', 'light cannot show anything finer than about 0.2 µm');
    if (EVERY[p.sspec]) { const e = EVERY[p.sspec]; return mk(e[0], e[1], e[2], settled(S), 'Line it up with the ruler in the round view, set “My count”, then press check.', e[3]); }
    return O.seen0 ? mk('This lens shows the tiny pores of Pleurosigma. Zoom the camera in further. Will finer detail appear?', ['yes', 'no'], 1, !!O.zoom, 'Move the camera zoom, and watch “finest detail”.', 'the zoom makes the picture bigger, never sharper') : mk('Pleurosigma, a tiny alga in a glass shell, has rows of pores. They do not show here. What will make them show?', ['more zoom', 'a brighter lamp', 'a better objective lens'], 2, opticsOf(p).r <= 0.65, 'Try them: the zoom, the lamp, and the gold ring on the lens.', 'the better lens takes in a wider cone of light, with the iris opened to fill it: that sets the finest detail');
  }
  const askKey1 = p => [p.setup, specOf(p), p.setup === 'hooke' ? p.instr + p.countLine : '', p.setup === 'multicellular' && p.split ? 's' : '', p.setup === 'living' && p.lspec === 'yeast' && p.boil ? 'b' : ''].join('|');
  /* what the student has done with this slide, and whether its question has been answered by it */
  function watch1(S, dt) {
    const p = S.p, k = askKey1(p); let O = S.ob; if (!O || O.k !== k) O = S.ob = { k, t: 0, cut0: p.cut, zoom0: p.zoom, salt0: p.salt, seen0: p.setup === 'scale' && opticsOf(p).r <= 0.65, tst: {}, told: false, tries: 0, chk: false, g: p.guess };
    if (p.check && O.chk && p.guess !== O.g && !settled(S)) p.check = false; O.g = p.guess; if (p.check && !O.chk && p.guess) O.tries++; O.chk = !!p.check;
    if (dt > 0) { O.t += dt; if (Math.abs(p.cut - O.cut0) > 0.12) O.look = 1; if (p.zoom !== O.zoom0) O.zoom = 1; if (Math.abs(p.salt - O.salt0) > 0.03) O.saltT = (O.saltT || 0) + dt; if (O.saltT > 2.5) O.salt = 1; O.div = p.divide ? (O.div || 0) + dt : O.div; }
    if (p.split && S.grow) { const q = Object.values(S.grow).filter(v => v.t > 3.4); if (q.some(v => v.germ) && (COLONY[p.colony].germ >= 1 || q.some(v => !v.germ))) O.split = 1; } const Q = ask1(S); if (Q && Q.done) O.told = true; return O;
  }
  /* the student's count against the lab's; its number is told when it is right, or on the second try */
  function countOf(S) { const p = S.p; if (p.setup === 'hooke') { const n = Math.round(corkCountView(S, shown(p)).n); return { n, gap: p.guess - n, ok: Math.abs(p.guess - n) <= Math.max(1, n * 0.06), seen: true }; } const T = THING[p.sspec], n = (p.sspec === 'micrometer' ? 1000 : T[1]) / (100 / p.obj); return { n, gap: p.guess - n, ok: Math.abs(p.guess - n) <= n * 0.08 + 1e-9, seen: T[1] >= opticsOf(p).r }; }
  function settled(S) { const p = S.p; if (!p.check || !p.guess) return false; const c = countOf(S); return c.seen && (c.ok || ((S.ob || {}).tries || 0) >= 2); }
  const hush = S => !!S.p.quiet && !(S.t > 0);      // a guided step has asked, and its answer is still hidden
  const told1 = S => !ask1(S) || !!(S.ob && S.ob.told && S.ob.k === askKey1(S.p));
  const testedRows = S => aliveOf(S).rows.map((q0, i) => { const t = !!(S.ob && S.ob.tst[i]), A = t ? S.ob.ans || (S.ob.ans = {}) : null; if (t && q0[1] !== '?') A[i] = q0; const q = t && q0[1] === '?' && A[i] ? A[i] : q0;      /* what has been seen stays seen */ return t ? [q[0], q[1], q[2], 1] : [q[0], '?', 'tap to test it', 0]; });
  const MEASURE = { micrometer: 1, letter: 1, hair: 1, cheek: 1, blood: 1, bacteria: 1 };
  const asks = p => p.setup === 'hooke' ? p.hspec !== 'cork' || p.countLine : p.setup === 'theory' ? p.tspec === 'root' : p.setup === 'living' ? false : p.setup === 'scale' ? !!MEASURE[p.sspec] : p.setup === 'multicellular' ? p.colony !== 'leaf' && !p.split : false;
  const told = p => p.setup === 'theory' ? (p.tspec === 'root' ? p.mark : true) : p.setup === 'living' ? false : p.check;
  function pill(g, x, y, text, id, on) { const ctx = g.ctx; ctx.save(); ctx.font = '700 12.5px "IBM Plex Sans",sans-serif'; const w = ctx.measureText(text).width + 24, h = 28; ctx.fillStyle = on ? '#FFD36B' : 'rgba(9,13,23,.88)'; ctx.strokeStyle = '#FFD36B'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill(); ctx.stroke(); ctx.fillStyle = on ? '#141A24' : '#FFE7A8'; ctx.textBaseline = 'middle'; ctx.fillText(text, x + 12, y + h / 2 + 0.5); ctx.restore(); g.handle(x + w / 2, y + h / 2, w / 2 - 6, id); return w; }
  function answerBar(S, g, Ly) {
    const p = S.p; if (!asks(p)) return; const y = Ly.nar ? 60 : 64; let x = Ly.nar ? 8 : 14;
    if (p.setup === 'multicellular') { pill(g, x, y, p.divide ? (Ly.nar ? 'swim' : 'let them swim again') : (Ly.nar ? 'divide' : 'make every cell divide'), 'divide', p.divide); return; }
    pill(g, x, y, told(p) ? (MEASURE[p.sspec] && p.setup === 'scale' || p.setup === 'hooke' && p.hspec === 'cork') && !settled(S) ? 'count again' : (Ly.nar ? 'hide' : 'hide the answer') : (Ly.nar ? 'check' : p.setup === 'theory' ? 'check my rings' : p.setup === 'hooke' && p.hspec !== 'cork' ? 'what could be seen?' : 'check my count'), 'check', told(p));
  }
  /* the three statements of the cell theory, ticked by the slides that show them */
  const CLAIMS = [['Living things are made of cells', c => c.cheek && (c.elodea || c.root), c => [c.elodea && 'pondweed', c.root && 'onion', 'you'].filter(Boolean).join(', ')], ['The cell is the basic unit of life', c => c.elodea, () => 'one alone lives'], ['Every cell comes from a cell', c => c.root, () => 'seen dividing']];
  function claims(S, g, Ly) { const p = S.p, c = S._claims || (S._claims = {}); if (p.tspec === 'root' ? p.mark && tapScore(S).right >= 3 : S.ob && S.ob.look) c[p.tspec] = 1; if (Ly.nar) return; const ctx = g.ctx, x0 = 14, y0 = 96; ctx.save(); ctx.fillStyle = 'rgba(9,13,23,.72)'; ctx.beginPath(); ctx.roundRect(x0, y0, 292, 60, 8); ctx.fill(); ctx.textBaseline = 'middle'; CLAIMS.forEach(([t0, f, ev], i) => { const y = y0 + 12 + i * 18, on = f(c); ctx.strokeStyle = on ? '#6FE0A0' : '#7C89A6'; ctx.lineWidth = 1.6; ctx.strokeRect(x0 + 9, y - 5.5, 11, 11); if (on) { ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(x0 + 11, y); ctx.lineTo(x0 + 14, y + 3.5); ctx.lineTo(x0 + 19.5, y - 4); ctx.stroke(); } ctx.font = '600 11.5px "IBM Plex Sans",sans-serif'; ctx.fillStyle = on ? '#EAF1FF' : '#A9B6D3'; ctx.fillText(on ? t0 + ': ' + ev(c) : t0, x0 + 27, y + 0.5); }); ctx.restore(); }
  /* the tally of the root tip, drawn as one bar of all the cells counted: its lengths are times */
  function tallyBar(S, g, Ly) {
    const ctx = g.ctx, T = rootOf(S), E = rootEstimate(T.tally, T.N, S.p.tempR), { cx, cy, R, nar } = Ly, w = nar ? 2 * R : 2 * R + 6, x0 = cx - w / 2, y = nar ? cy + R + 42 : Ly.H - 30, ks = ['P', 'M', 'A', 'T'], nd = T.N - T.tally.I; ctx.save(); ctx.font = '600 11.5px "IBM Plex Sans",sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; const cw = w / 4;
    if (!nar && cw > 84) ks.forEach((k, i) => { ctx.fillStyle = PCOL[k]; ctx.beginPath(); ctx.arc(x0 + i * cw + 5, y - 1, 4, 0, TAU); ctx.fill(); ctx.fillStyle = '#DCE6F6'; ctx.fillText(PHASE_NAME[k].slice(0, 5) + '. ' + T.tally[k], x0 + i * cw + 12, y); });
    else { ctx.textAlign = 'center'; ctx.font = '600 11px "IBM Plex Sans",sans-serif'; ks.forEach((k, i) => { ctx.fillStyle = PCOL[k]; ctx.fillText(k + ' ' + T.tally[k], x0 + (i + 0.5) * cw, y + 2); }); }
    let x = x0; const yb = y + 10; ctx.fillStyle = '#4A5670'; ctx.fillRect(x0, yb, w, 7); ks.forEach(k => { const q = w * T.tally[k] / Math.max(1, T.N); ctx.fillStyle = PCOL[k]; ctx.fillRect(x, yb, Math.max(1, q), 7); x += q; }); ctx.restore(); return { nd, E };
  }
  /* Hooke counted cells "placed end-ways": along a row, so the line runs through the middle of the nearest row */
  const corkRow = y => { const h = 25400 / HOOKE.perInch * Math.sqrt(3) / 2; return Math.round(y / h) * h; };
  function corkCountView(S, O) {
    const p = S.p, len = O.field * (p.line == null ? 0.8 : p.line), y = corkRow(p.sy), key = [p.seed, p.sx.toFixed(1), y.toFixed(1), len.toFixed(1)].join(','); if (S._cork && S._cork.key === key) return S._cork;
    const xs = []; if (S.cells) S.cells.forEach(cl => { if (Math.abs(cl.cy - y) > 30) return; const v = cl.v; for (let i = 0; i < v.length; i++) { const a = v[i], b = v[(i + 1) % v.length]; if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) { const x = a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]); if (x > p.sx - len / 2 && x < p.sx + len / 2) xs.push(x); } } });
    xs.sort((u, v) => u - v); const walls = xs.filter((x, i) => !i || x - xs[i - 1] > 1.5), C = corkCount(S.cells ? { cells: S.cells } : null, p.sx, y, len); S._cork = Object.assign(C, { walls, y, key }); return S._cork;
  }
  const SEE = { pepper: [['Paramecium', 200], ['Vorticella', 60], ['Euglena', 50], ['Chlamydomonas', 10], ['a bacterium', 2]], plaque: [['a cheek cell', 50], ['a rod bacterium', 3], ['a round bacterium', 1], ['a spiral’s width', 0.8]], cork: [['a cork cell', 23.5], ['a cell wall', 1.5]] };
  const seenAs = (size, r) => size >= 4 * r ? ['yes', 'its shape is clear'] : size >= 0.7 * r ? ['dot', 'a speck, no shape'] : ['no', 'finer than the lens can show'];   // a speck is seen before its shape is

  /* ---------- the bench with the three instruments ---------- */
  function mainHooke(S, g, Ly, O) {
    const p = S.p, G = g3(), rect = { x: 0, y: 0, w: g.w, h: g.h }, k = specOf(p), at = { hooke: [0, 0.05, 0], leeu: [0.17, -0.10, 0], modern: [0.46, 0.09, 0] };
    const FR = { hooke: [[-0.27, -0.09, 0], [0.24, 0.09, 0.365]], leeu: [[0.055, -0.15, 0], [0.285, -0.06, 0.206]], modern: [[0.26, -0.12, 0], [0.57, 0.2, 0.375]] }[p.instr];
    const sc = G.scene(S, 'instr|' + p.instr + p.obj, K => {
      K.lab({ w: 1.5, d: 0.75, top: 'wood', at: [0.05, 0.02, 0], turn: 0.6, tint: '#E8DCC8' }); const A = a3(), h = A.hookeScope(K, { at: at.hooke }), l = A.leeuwenhoek(K, { at: at.leeu, rot: [0, 0, 2.78], k: 2.6 }), m = A.compound(K, { at: at.modern, rot: [0, 0, -0.35], obj: p.obj, tint: '#C08A50' });
      K.box([0.05, 0.034, 0.026], 'wood', { at: [0.075, -0.075, 0.013], rot: [0, 0, 0.4], m: { color: '#C48E56' } }); K.box([0.048, 0.0006, 0.024], 'wood', { at: [0.062, -0.104, 0.0135], rot: [0.25, 0, 0.3], bevel: 0, m: { color: '#D8A76A' } }); const cp = K.group({ at: [0.02, -0.075, 0.003], rot: [0, 0, -0.6] }); K.box([0.055, 0.010, 0.0012], 'steel', { in: cp, bevel: 0.0004 }); K.box([0.045, 0.011, 0.005], 'wood', { in: cp, at: [-0.05, 0, 0], m: { color: '#3C2214' } });
      return s => { h.step(s.t); const q = s.p; m.set({ focus: q.instr === 'modern' ? q.focus : 0, sx: q.sx, sy: q.sy, cond: q.cond, lamp: q.instr === 'modern' ? q.lamp : 0.1, oil: q.oil }); };
    }, { id: 'hooke' + p.instr, focus: [0.05, 0, 0.12], radius: 0.55, frame: wide(FR, Ly), view: { theta: -1.42, phi: 0.20 } });
    G.draw(g, S, sc, { rect, bg: '#2A221A' });
    const pick = { hooke: [0.0, -0.01, 0.335], leeu: p.instr === 'leeu' ? [0.17, -0.10, 0.198] : [0.17, -0.105, 0.162], modern: [0.46, 0.06, 0.385] }, nm = { hooke: ['Hooke, 1665', 'two lenses, 50×'], leeu: ['Leeuwenhoek, 1670s', 'one bead of glass, 270×' + (Ly.nar ? '' : ' · drawn 2.6× life')], modern: ['a school microscope', 'today, ' + p.obj * 10 + '×'] };
    if (p.instr === 'modern') knobs(S, g, sc, at.modern, -0.35);
    ['hooke', 'leeu', 'modern'].forEach(i => { if (i !== p.instr) { const q = G.at(S, pick[i]); if (q.ok && q.x > 16 && q.x < Ly.bw - 14 && q.y > 74) G.handle(g, S, pick[i], 'pick-' + i, { r: 11 }); } });
    const LB = [{ at: pick[p.instr], text: nm[p.instr][0], sub: nm[p.instr][1], side: 't', colour: '#FFD36B', r: 4 }]; Object.keys(nm).forEach(i => { if (i !== p.instr && !Ly.nar) LB.push({ at: pick[i], text: nm[i][0], sub: 'tap the ring to look through it', side: 'r', r: 10 }); });
    if (p.instr === 'hooke' && !Ly.nar) LB.push({ at: [-0.135, 0.05, 0.125], text: 'globe of water', sub: 'gathers the lamplight', side: 't', r: 14 }, { at: [0, 0.038, 0.045], text: 'the specimen on a pin', side: 'l' }); if (p.instr === 'leeu') LB.push({ at: [0.166, -0.111, 0.1610], text: 'the drop, on a pin', sub: 'the lens, a 1 mm bead, is behind it', side: 'l' }, !Ly.nar && { at: [0.17, -0.12, 0.05], text: 'three screws', sub: 'move the pin and focus it', side: 'r' });
    if (!(p.check && p.hspec !== 'cork' && !Ly.nar)) G.labels(g, S, LB, { rect, avoid: clear(Ly) });
  }
  /* the working microscope's own rings */
  function knobs(S, g, sc, o, rz) {
    const p = S.p, G = g3(), r = v => { const c = Math.cos(rz || 0), s = Math.sin(rz || 0); return [o[0] + v[0] * c - v[1] * s, o[1] + v[0] * s + v[1] * c, o[2] + v[2]]; };
    const lv = -0.75 + 1.5 * clamp(p.cond / 0.9, 0, 1); S._iris = G.handle(g, S, r([Math.sin(lv) * 0.036, -0.012 - Math.cos(lv) * 0.036, 0.1105]), 'iris', { r: 10 }); G.handle(g, S, r([0, -0.026, 0.185]), 'turret', { r: 11 }); return r;
  }

  /* the student's checklist, held up flat: its lines big enough to read and to tap */
  function checklist(S, g, Ly, V) {
    const ctx = g.ctx, x = Ly.nar ? 8 : 14, y0 = Ly.nar ? 60 : 68, w = Ly.nar ? Ly.bw - 14 : clamp(Ly.bw * 0.47, 178, 250), rh = clamp((Ly.H - y0 - 26 - 142) / V.length, 27, 42), two = rh >= 31, col = { yes: '#17743F', no: '#B02525', '?': '#8A5A08' }, left = V.filter(q => q[1] === '?').length; ctx.save(); ctx.fillStyle = '#FBF8EE'; ctx.strokeStyle = '#9A6A3C'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(x, y0, w, 24 + rh * V.length, 8); ctx.fill(); ctx.stroke(); ctx.textBaseline = 'middle'; ctx.fillStyle = '#1D2A44'; ctx.font = '700 12.5px "IBM Plex Sans",sans-serif'; ctx.fillText(left ? 'Is it alive?' : aliveNow(S) ? 'So: alive' : 'So: not alive', x + 9, y0 + 13);
    V.forEach((q, i) => { const y = y0 + 24 + i * rh, m = y + rh / 2; ctx.strokeStyle = 'rgba(70,120,190,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 4, y); ctx.lineTo(x + w - 4, y); ctx.stroke(); ctx.textAlign = 'left'; ctx.fillStyle = '#1D2A44'; ctx.font = '700 12.5px "IBM Plex Sans",sans-serif'; ctx.fillText(q[0], x + 9, two && q[3] ? m - 7 : m, w - 62); if (two && q[3]) { ctx.fillStyle = '#3E4A63'; ctx.font = '500 11px "IBM Plex Sans",sans-serif'; ctx.fillText(q[2], x + 9, m + 8, w - 18); }
      ctx.textAlign = 'right'; if (q[3]) { ctx.fillStyle = col[q[1]] || '#1D2A44'; ctx.font = '700 13px "IBM Plex Sans",sans-serif'; ctx.fillText(q[1], x + w - 9, two ? m - 7 : m); } else { ctx.fillStyle = '#1D2A44'; ctx.beginPath(); ctx.roundRect(x + w - 47, m - 11, 40, 22, 11); ctx.fill(); ctx.fillStyle = '#FFE7A8'; ctx.font = '700 12px "IBM Plex Sans",sans-serif'; ctx.textAlign = 'center'; ctx.fillText('test', x + w - 27, m); [w - 27, w - 64, 26].forEach(d => g.handle(x + d, m, rh / 2, 'row-' + i)); } });
    ctx.restore();
  }
  /* ---------- alive or not: the microscope with its warm stage, and the clipboard ---------- */
  function mainLiving(S, g, Ly, O) {
    const p = S.p, G = g3(), rect = { x: 0, y: 0, w: g.w, h: g.h }, salt = p.lspec === 'salt', V = testedRows(S), small = g.w < 480, MP = [0.135, 0.10, 0], tw = [-0.045, -0.095, 0];
    const dy = Ly.nar ? [0.062, -0.10] : [0.195, -0.055];
    const sc = G.scene(S, 'living|' + p.obj + p.lspec + (Ly.nar ? 'n' : ''), K => {
      K.lab({ w: 1.3, d: 0.8, turn: 1.0 }); const A = a3(), m = A.compound(K, { at: MP, rot: [0, 0, -0.30], obj: p.obj, tint: (SPEC[p.lspec] || SPEC.pond).tint });
      const wb = K.group({ at: tw, rot: [0, 0, 0.05] }); K.box([0.135, 0.062, 0.044], 'plastic', { in: wb, at: [0, 0, 0.024], bevel: 0.008, m: { color: '#E8E6DF' } }); const lcd = K.screen(0.070, 0.030, { in: wb, at: [-0.024, -0.0316, 0.025], rot: [Math.PI / 2, 0, 0], px: 320 }), dial = K.group({ in: wb, at: [0.042, -0.031, 0.025] }); K.cyl(0.0145, 0.012, 'plastic', { in: dial, dir: [0, -1, 0], m: { color: '#22262D' } }); K.box([0.0022, 0.002, 0.010], 'matt', { in: dial, at: [0, -0.0125, 0.007], m: { color: '#FFB27A' } }); K.keep(wb, 0.14, 0.07, 0.05);
      K.cable([[0.01, -0.07, 0.03], [0.05, -0.05, 0.006], [0.09, 0.02, 0.05], [0.115, 0.062, 0.139]], '#C2502E', { r: 0.0022 });
      const dr = p.lspec === 'yeast' ? A.dropper(K, { at: [dy[0], dy[1], 0], rot: [0, 0, 0.25], label: 'METHYLENE|BLUE', ink: '#2E5AB8', glass: '#23294A' }) : null, hy = salt ? K.meter('HUMIDITY', { at: [0.115, -0.115, 0], rot: [0, 0, 0.2], w: 0.085, h: 0.055 }) : null;
      return s => { const q = s.p, W = 0; void W; m.set({ focus: q.focus, sx: q.sx, sy: q.sy, cond: q.cond, lamp: q.lamp, oil: q.oil }); lcd.paint(q.temp, (x, w, h) => { x.fillStyle = '#0B0F0E'; x.fillRect(0, 0, w, h); x.fillStyle = q.temp > 45 ? '#FF8A6A' : '#FFB27A'; x.font = '600 ' + h * 0.62 + 'px "IBM Plex Mono",monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(q.temp + ' °C', w / 2, h * 0.52); }); dial.rotation.y = -2.2 + (q.temp - 4) / 56 * 4.4; if (hy) hy.show(q.rh.toFixed(0), '%', '#8FD0FF');
      };
    }, { id: 'living', focus: [0, 0, 0.12], radius: 0.45, frame: wide(Ly.nar ? [[-0.135, -0.13, -0.045], [0.10, -0.04, 0.35]] : [[-0.265, -0.12, 0], [0.235, 0.10, 0.39]], Ly), view: { theta: -1.52, phi: 0.24 } });
    G.draw(g, S, sc, { rect, bg: '#141A24' }); const a = -2.2 + (p.temp - 4) / 56 * 4.4, c = [tw[0] + 0.044, tw[1] - 0.045, 0.025]; G.handle(g, S, [c[0] + Math.sin(a) * 0.012, c[1], c[2] + Math.cos(a) * 0.012], 'temp', { r: 12 });
    if (p.lspec === 'yeast') G.handle(g, S, [dy[0], dy[1] - 0.005, 0.084], 'mb', { r: 11 }); checklist(S, g, Ly, V);
    G.labels(g, S, [!Ly.nar && { at: [c[0], c[1], c[2] + 0.02], text: 'warm stage', sub: 'turn the dial', side: 'r', r: 12 }, p.lspec === 'yeast' && !Ly.nar && { at: [0.195, -0.06, 0.084], text: p.mb ? 'dye added' : 'add the dye', sub: p.mb ? 'dead cells stay blue' : 'tap the ring', side: 't', r: 11 }, null], { rect, avoid: clear(Ly) });
  }

  /* ---------- the lens cut open: the two cones of light at their true angles ---------- */
  function mainScale(S, g, Ly, O) {
    const p = S.p, G = g3(), rect = { x: 0, y: 0, w: g.w, h: g.h }, zs = 0.142, z0 = zs + 0.0012, OB = OBJ[p.obj], wd = a3().OBJV[p.obj][2] / 1000, n = p.obj === 100 && p.oil ? 1.515 : 1;
    const sc = G.scene(S, 'scale|' + p.obj + p.sspec, K => {
      K.lab({ w: 1.2, d: 0.8, top: 'slate', room: 0.5, turn: 1.0 }); const T = K.T, pl = new T.Plane(new T.Vector3(0, 1, 0), 0.012), m = a3().compound(K, { obj: p.obj, near: true, open: pl, tint: (SPEC[p.sspec] || SPEC.pond).tint });
      const cone = (c, op) => { const q = new T.Mesh(new T.CylinderGeometry(1, 0.0001, 1, 64, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op, side: T.DoubleSide, depthWrite: false, toneMapped: false })); q.renderOrder = 5; K.root.add(q); q.position.set(0, -0.012, z0); return q; }, lo = cone('#FFDf8A', 0.42), up = cone('#FFE9B0', 0.42), acc = cone('#6FC8FF', 0.20), inn = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 48, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), new T.MeshBasicMaterial({ color: '#FFE9B0', transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false, toneMapped: false })); inn.renderOrder = 5; K.root.add(inn); const col = new T.Mesh(inn.geometry, inn.material.clone()); K.root.add(col); col.renderOrder = 5; const gl = K.glow('#FFE2A0', 0.012, { at: [0, -0.013, z0], alpha: 0.9 });
      const d1 = K.meter('FINEST DETAIL', { at: [-0.034, 0.002, zs + 0.0002], rot: [0, 0, 0.1], w: 0.030, h: 0.019 }), d2 = K.meter('MAGNIFICATION', { at: [0.034, 0.002, zs + 0.0002], rot: [0, 0, -0.1], w: 0.030, h: 0.019 });
      return s => { const q = s.p, o = optics(q), N1 = q.obj === 100 && q.oil ? 1.515 : 1; m.set({ focus: 0, sx: q.sx, sy: q.sy, cond: q.cond, lamp: q.lamp, oil: q.oil }); const tc = Math.tan(Math.asin(Math.min(0.96, o.NAc / Math.max(1, N1)))), to = Math.tan(Math.asin(Math.min(0.96, o.NAo / N1))), h = 0.0040; lo.rotation.x = Math.PI; const rl = Math.min(0.0082, h * tc); lo.scale.set(rl, rl, Math.min(h, rl / tc)); up.scale.set(wd * Math.min(tc, to), wd * Math.min(tc, to), wd); acc.scale.set(wd * to, wd * to, wd); const ri = Math.max(0.0007, wd * to) ; inn.position.set(0, -0.012, z0 + wd); inn.scale.set(Math.min(0.0062, ri * 1.4), Math.min(0.0062, ri * 1.4), 0.036); const rb = Math.max(0.0012, 0.0138 * Math.sqrt(clamp(q.cond / 0.9, 0.004, 1)) * 0.95); col.position.set(0, -0.012, zs - 0.045); col.scale.set(rb, rb, 0.041); const b = clamp(0.25 + q.lamp, 0.2, 1.1), t = { white: '#FFE6A8', blue: '#8FB4FF', green: '#A8F0A0', red: '#FF9A86' }[q.filter]; [lo, up, inn, col].forEach(x => { x.material.color.set(t); }); lo.material.opacity = up.material.opacity = 0.42 * b; inn.material.opacity = col.material.opacity = 0.2 * b; gl.material.opacity = 0.8 * b;
        d1.show(o.r < 1 ? (o.r * 1000).toFixed(0) : o.r.toFixed(2), o.r < 1 ? 'nm' : 'µm', '#7CF0B0'); d2.show(Math.round(o.M), '×', o.empty ? '#FFB35C' : '#EAF1FF'); };
    }, { id: 'scale', focus: [0, -0.01, 0.15], radius: 0.11, light: [-0.4, -0.9, 0.9], env: 0.5, key: 2.0, frame: wide([[-0.050, -0.048, 0.110], [0.050, 0.0, 0.186]], Ly), view: { theta: -1.5708, phi: 0.16 } });
    G.draw(g, S, sc, { rect, bg: '#10151E' }); const lv = -0.75 + 1.5 * clamp(p.cond / 0.9, 0, 1); G.handle(g, S, [Math.sin(lv) * 0.036, -0.012 - Math.cos(lv) * 0.036, zs - 0.0258], 'iris', { r: 13 }); G.handle(g, S, [0.012, -0.0135, z0 + wd + 0.021], 'turret', { r: 11 });
    const deg = a => (2 * Math.asin(Math.min(0.99, a / n)) * 180 / Math.PI).toFixed(0) + '°'; G.labels(g, S, [{ at: [0.012, -0.0135, z0 + wd + 0.021], text: p.obj + '× objective, cut open', sub: Ly.nar || Ly.mid ? '' : 'takes in a ' + deg(O.NAo) + ' cone · tap to change', side: p.obj === 4 ? 't' : 'r', r: 11 }, { at: [-0.004, -0.013, zs - 0.004], text: 'light cone ' + deg(O.NAc), sub: Ly.nar ? '' : 'its width sets the detail', side: 'l', colour: '#FFE6A8' }, { at: [Math.sin(lv) * 0.036, -0.012 - Math.cos(lv) * 0.036, zs - 0.0258], text: Ly.nar ? 'iris' : 'iris lever', sub: Ly.nar ? '' : 'drag to open', side: 'b', r: 13 }, !Ly.nar && { at: [0.026, -0.02, zs + 0.0014], text: 'the slide', side: 'r' }], { rect, avoid: clear(Ly) });
  }

  /* ---------- living things opened: scene units chosen so the body is about 1 across; `cut` slides the knife ---------- */
  const CUTN = [0.22, -0.90, 0.38], cutAt = (cut, R) => R * (1.02 - 1.10 * cut);
  const knife = (K, plane, R, n) => { const T = K.T, t = new T.Mesh(new T.TorusGeometry(1, 0.006, 8, 90), new T.MeshBasicMaterial({ color: '#FFD36B', transparent: true, opacity: 0.55, toneMapped: false })); t.quaternion.copy(a3().quatTo(K, n)); K.root.add(t); return d => { const r = Math.sqrt(Math.max(0, R * R - d * d)) * 1.03; t.visible = r > 0.02; t.scale.setScalar(Math.max(0.001, r)); t.position.set(n[0] * d, n[1] * d, n[2] * d); }; };
  const nrm = n => { const l = Math.hypot(...n); return n.map(x => x / l); };
  function mainTheory(S, g, Ly, O) {
    const p = S.p, G = g3(), rect = { x: 0, y: 0, w: g.w, h: g.h };
    if (p.tspec === 'root') {
      const q = 1 / 15, zr = -1.02, X = u => -0.9 + 1.8 * u, u = cycOf(S), sN = stageAt(u);
      const sc = G.scene(S, 'theory|onion' + (Ly.nar ? 'n' : ''), K => {
        K.fluid('#35525E', '#0D171E'); const pl = new K.T.Plane(new K.T.Vector3(0, 1, 0), 2.4 * q), w = K.group(); w.scale.setScalar(q); const c = a3().onionCell(K, { in: w, plane: pl, n: [0, -1, 0] }); c.cutter.at(2.4 * q);
        K.tube([[X(0) - 0.03, 0, zr], [X(1) + 0.03, 0, zr]], 0.020, 'steel', {}); STAGE_T.forEach((s, i) => { const a = s[0], b = i < 5 ? STAGE_T[i + 1][0] : 1; K.rod([X(a) + 0.006, 0, zr], [X(b) - 0.006, 0, zr], 0.034, 'gloss', { m: { color: PCOL[s[2]] }, bevel: 0.004 }); }); const bead = K.sphere(0.062, 'brass', { at: [0, 0, zr] });
        return s => { const t = cycOf(s); c.pose(warp(t)); bead.position.x = X(t); };
      }, { id: 'root', focus: [0, 0, 0], radius: 1.5, env: 0.55, key: 2.3, frame: wide([[-0.98, -0.2, Ly.nar ? -1.32 : Ly.mid ? -1.66 : -1.40], [0.98, 0.1, Ly.nar ? 0.66 : (Ly.mid ? 1.72 : 1.46) * clamp(470 / g.h, 1, 1.4)]], Ly), view: { theta: -1.42, phi: 0.16 } });
      G.draw(g, S, sc, { rect, bg: '#0D171E' }); G.handle(g, S, [X(u), 0, zr], 'cyc', { r: 14 }); const v = warp(u), pt = { I: [[0.06, -0.12, 0.2], u < 0.5 ? 'nucleus' : 'two nuclei', 'the DNA is spread out in it'], P: [[0.05, -0.2, 0.16], '16 chromosomes', 'coiling up, each already doubled'], M: [[0.02, -0.2, 0.28], 'chromosomes in line', 'fibres hold both halves of each'], A: [[0.34, -0.12, 0.16], 'halves pulled apart', '16 go to each end'], T: [[0, -0.1, 0.34], 'a new wall grows', 'two nuclei form, one each side'] }[sN[2]];
      if (sN[2] === 'I' && u > 0.5) pt[0] = [0.5, -0.12, 0.2]; G.labels(g, S, [!Ly.nar && { at: [-0.97, -0.16, -0.30], text: 'cell wall', side: 'l' }, !Ly.nar && { at: [-0.90, -0.16, 0.12], text: 'membrane', side: 'l' }, { at: [X(u), 0, zr], sub: Ly.nar || Ly.mid ? '' : pt[2], text: sN[1] + (Ly.nar ? '' : (p.mark ? ', ' + (rootEstimate(rootOf(S).tally, rootOf(S).N, p.tempR).mitosis * u).toFixed(1) + ' h in: ' : ': ') + pt[1]), side: 'b', r: 14, colour: PCOL[sN[2]] }], { rect, avoid: clear(Ly) }); return;
    }
    const pla = p.tspec === 'elodea', q = pla ? 1 / 37 : 1 / 31, n = nrm(pla ? [0, -1, 0] : [0.12, -0.9, 0.3]), R = pla ? 0.42 : 1.0, d = pla ? 0.46 - 0.55 * p.cut : 0.85 - 0.88 * p.cut;
    const tall = clamp(470 / g.h, 1, 1.4), sc = G.scene(S, 'theory|' + p.tspec, K => { K.fluid('#3A6470', '#0E1B22'); const w = K.group(); w.scale.setScalar(q); const pl = new K.T.Plane(new K.T.Vector3(...n).negate(), d), c = a3()[pla ? 'elodeaCell' : 'cheekCell'](K, { in: w, plane: pl, n }); const caps = []; K.root.traverse(o => { if (o.material && o.material.uniforms && o.material.uniforms.d) caps.push(o.material); });
      return s => { const k = pla ? 0.46 - 0.55 * s.p.cut : 0.85 - 0.88 * s.p.cut; pl.constant = k; caps.forEach(m => { m.uniforms.d.value = k; }); c.pose({ t: s.t }); }; }, { id: p.tspec, focus: [0, 0, 0], radius: 1.4, env: 0.55, key: 2.4, frame: wide(pla ? [[-1.02, -0.4, -0.56], [1.02, 0.3, Ly.nar ? 0.56 : 1.36 * tall]] : [[-1.02, -0.3, -0.25], [1.16, 0.95, Ly.nar ? 0.35 : 0.80 * tall * tall]], Ly), view: pla ? { theta: -1.40, phi: 0.36 } : { theta: -1.35, phi: 0.72 } });
    G.draw(g, S, sc, { rect, bg: '#0E1B22' }); const hx = pla ? [0.76, -d, 0.47] : [0.62 + n[0] * d, n[1] * d, 0.14 + n[2] * d * 0.3]; G.handle(g, S, hx, 'cut'); const P = pla ? { wall: ['cell wall', 'stiff cellulose, outside'], chl: ['chloroplasts', 'streaming; make sugar from light'], vac: ['vacuole: mostly water', ''], nuc: ['nucleus', ''], memb: ['membrane', 'pressed against the wall'] } : { memb: ['membrane', 'the only skin: no wall'], nuc: ['nucleus', 'takes up the blue dye'], cyt: ['cytoplasm', ''], bact: ['bacteria', 'living on your cheek'] };
    const pts = pla ? { wall: [-1.0, -d, -0.25], chl: [-0.62, -d, -0.32], vac: [-0.1, -d, 0], nuc: [0.41, -d - 0.04, 0.25], memb: [-0.35, -d, 0.405] } : { memb: [-0.72, n[1] * d * 0.95, 0.05], nuc: [0.02, -d * 0.98, 0.09], cyt: [0.42, -d, 0.03], bact: [0.3, 0.62, 0.1] };
    G.labels(g, S, Object.keys(P).filter(k => !Ly.nar || k === 'nuc' || k === 'wall' || k === 'chl').map(k => ({ at: pts[k], text: P[k][0], sub: Ly.nar ? '' : P[k][1], side: { wall: 'l', chl: 'b', vac: 'b', nuc: 't', memb: pla ? 't' : 'l', cyt: 'b', bact: 't' }[k] })).concat([{ at: hx, text: 'cut', sub: Ly.nar || pla ? '' : 'drag the knife', side: 'r', r: 13, colour: '#FFD36B' }]), { rect, avoid: clear(Ly) });
  }

  const UNI = { paramecium: { u: 200, R: 0.56, cut: [0.5, 0.32] }, euglena: { u: 52, R: 0.56 }, amoeba: { u: 215, R: 0.7 }, chlamy: { u: 11, R: 0.48 } };
  const PIP = [[-0.72, -0.28, 0.66], [-0.30, -0.10, 0.23]], pipAt = u => PIP[0].map((v, i) => v + (PIP[1][i] - v) * (0.10 + 0.62 * u));
  function mainUni(S, g, Ly, O) {
    const p = S.p, G = g3(), org = p.org, U = UNI[org], q = 1 / U.u, rect = { x: 0, y: 0, w: g.w, h: g.h }, half = { paramecium: 0.14, euglena: 0.115, amoeba: 0.14, chlamy: 0.47 }[org], n = nrm(org === 'amoeba' ? [0, -0.12, 0.99] : [0, -0.94, 0.34]), dOf = c => half * (1.05 - 1.10 * c), T = cvPeriod(org, p.salt), PP = org === 'amoeba' ? PIP.map(v => [v[0] + 0.05, v[1], v[2] + 0.12]) : PIP;
    const sc = G.scene(S, 'uni|' + org + p.light, K => {
      K.fluid('#3E7C86', '#0A1D26'); const th = K.T, w = K.group(); w.scale.setScalar(q); const pl = new th.Plane(new th.Vector3(...n).negate(), 0.1), A = a3(), c = A[org](K, { in: w, plane: pl, n, L: org === 'paramecium' ? 205 : 55, W: org === 'paramecium' ? 56 : 12 }), caps = []; K.root.traverse(o => { if (o.material && o.material.uniforms && o.material.uniforms.d) caps.push(o.material); });
      // the brine pipette: glass drawn to a point, its salt crystals of dye showing how strong it is
      const a = PP[0], b = PP[1], dir = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...dir); K.lathe([[0.075, -0.1], [0.075, L * 0.45], [0.052, L * 0.66], [0.022, L * 0.88], [0.012, L]], 'glass', { at: a, dir, order: 5, m: { opacity: 0.16, userData: { rim: 0.75 } } }); const br = K.lathe([[0, 0], [0.066, 0], [0.066, L * 0.45], [0.045, L * 0.66], [0.016, L * 0.88], [0.006, L * 0.99], [0, L * 0.99]], 'liquid', { at: a, dir, order: 4, m: { color: '#F6A6C8', opacity: 0.35 } });
      const ion = K.swarm(90, new th.BoxGeometry(0.012, 0.012, 0.012), 'gloss', { cast: false, m: { color: '#FFD0E4' } }), food = K.swarm(170, 1, 'gloss', { m: { color: '#D8483C' } }), mote = K.swarm(90, 0.006, 'gloss', { cast: false, m: { color: '#BFD8D2' } }), r = A.rng6b(7), M = Array.from({ length: 90 }, () => [r(), r(), r()]);
      const bar = K.group({ at: [0.05, org === 'amoeba' ? -0.8 : -0.3, org === 'amoeba' ? -0.12 : org === 'chlamy' ? -0.62 : -0.37] }); const bl = { paramecium: 100, euglena: 20, amoeba: 100, chlamy: 5 }[org] * q; K.box([bl, 0.014, 0.014], 'gloss', { in: bar, m: { color: '#F2F6FF' } }); [-1, 1].forEach(s => K.box([0.01, 0.014, 0.05], 'gloss', { in: bar, at: [s * bl / 2, 0, 0], m: { color: '#F2F6FF' } }));
      let lamp = null, gl = null; if (p.light !== 'off') { lamp = K.lamp('#FFE9B8', p.light === 'bright' ? 6 : 2.2, { at: [1.6, 0, 0.2] }); gl = K.glow('#FFE9B8', p.light === 'bright' ? 1.6 : 0.9, { at: [1.6, 0, 0.2], alpha: 0.85 }); }
      return s => { const m = s.main, k = dOf(s.p.cut), sa = s.p.salt; pl.constant = k; caps.forEach(x => { x.uniforms.d.value = k; }); if (!m) return; const ca = Math.cos(m.a || 0), sn = Math.sin(m.a || 0);
        c.pose(org === 'amoeba' ? { m, t: s.t, shrink: s.shrink } : { cv: m.cv || [0.3, 0.3], fv: m.fv, shrink: org === 'chlamy' ? 0 : m.shrink, beat: s.t }); if (org === 'chlamy') w.scale.setScalar(q);
        let fi = 0; if (org === 'paramecium' || org === 'amoeba') s.dyn.forEach((f, i) => { if (f.kind !== 'yeast' || fi >= 170) return; const x = f.x - m.x, y = f.y - m.y, X = (x * ca + y * sn) * q, Y = (-x * sn + y * ca) * q, Z = ((i * 37) % 100 / 100 - 0.5) * 1.3; if (Math.abs(X) > 1.7 || Math.abs(Y) > 1.4 || Math.hypot(X / 0.62, Y / 0.3, Z / 0.3) < 1 || Y < -0.7) return; food.at(fi++, X, Y, Z, 2.4 * q); }); food.done(fi);
        const dx = org === 'amoeba' ? 0 : (m.x * ca + m.y * sn) * q; M.forEach((v, i) => { mote.at(i, (((v[0] * 3.4 - dx * 0.8) % 3.4) + 3.4) % 3.4 - 1.7, 0.4 + v[1] * 1.6, (v[2] - 0.5) * 2, 0.5 + v[0]); }); mote.done();
        const N = Math.round(sa / 0.5 * 90); for (let i = 0; i < 90; i++) { const t = (M[i][0] + s.t * 0.09) % 1, e = t < 0.35 ? t / 0.35 : 1, f = Math.max(0, (t - 0.35) / 0.65), x = [0, 1, 2].map(j => a[j] + dir[j] * (0.3 + 0.7 * e) + (j === 0 ? 0.55 : j === 2 ? -0.25 : 0.05) * f + (M[i][j] - 0.5) * (0.07 * (1 - e) + 0.75 * f)); ion.at(i, x[0], x[1], x[2], 1 - f * 0.4); } ion.done(N); br.material.opacity = 0.12 + 0.8 * sa / 0.5 * 0.6; };
    }, { id: org, focus: [0, 0, 0], radius: 1.3, env: 0.5, key: 2.6, light: [-0.5, -0.8, 1.0], frame: wide(org === 'amoeba' ? [[-0.85, -0.7, -0.25], [0.85, 0.7, 0.45]] : org === 'chlamy' ? [[-0.72, -0.4, -0.62], [1.0, 0.3, 0.95]] : [[-0.60, -0.35, -0.40], [org === 'euglena' ? 1.0 : 0.58, 0.25, 0.62]], Ly), view: { theta: -1.42, phi: org === 'amoeba' ? 0.80 : 0.24 } });
    G.draw(g, S, sc, { rect, bg: '#0A1D26' }); const hp = PP[0].map((v, i) => v + (PP[1][i] - v) * (0.30 + 0.54 * p.salt / 0.5)); G.handle(g, S, hp, 'salt'); const d = dOf(p.cut), hc = org === 'amoeba' ? [0.45, n[1] * d - 0.2, n[2] * d + 0.02] : [org === 'chlamy' ? -0.2 : -0.33, n[1] * d * 0.9, n[2] * d * 0.9 - half * 0.75]; G.handle(g, S, hc, 'cut', { r: 11 });
    if (org === 'paramecium' && S.shrink > 0.02) {                    // where its outline was before the water left
      const f = a3().PARA.paraS(205, 56), ctx = g.ctx, P = []; for (let i = 0; i <= 40; i++) P.push(f(i / 40, 0.25)); for (let i = 40; i >= 0; i--) P.push(f(i / 40, 0.75)); ctx.save(); [['rgba(5,8,15,.75)', 5], ['#FFF0B0', 2.4]].forEach(([c, w]) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.setLineDash([9, 6]); ctx.beginPath(); P.forEach((v, i) => { const e = G.at(S, v.map(x => x * q * 1.04)); i ? ctx.lineTo(e.x, e.y) : ctx.moveTo(e.x, e.y); }); ctx.closePath(); ctx.stroke(); }); ctx.restore();
    }
    const cvT = isFinite(T) ? 'empties every ' + T.toFixed(T < 20 ? 1 : 0) + ' s' : 'stopped: no water leaks in', L = [{ at: hp, text: 'brine pipette', sub: 'salt ' + p.salt.toFixed(2) + ' %', side: 'r', r: 13, colour: '#FFB4D2' }], add = (v, t, s, sd) => L.push({ at: v.map(x => x * q), text: t, sub: Ly.nar || Ly.mid ? '' : s, side: sd, r: sd === 'b' || sd === 't' ? 20 : undefined });
    if (org === 'paramecium') { add([58, 0, 9], 'contractile vacuole', cvT, 't'); add([2, -2, 0], 'big nucleus', 'runs the cell', 'b'); if (p.food) add([a3().congo && -60, -2, -9], 'food vacuoles', 'red, then blue as acid digests', 'b'); if (!Ly.nar) { add([-92, -6, 10], 'cilia', 'beat in waves: it swims', 'l'); if (!Ly.mid) add([30, -2, 18], 'mouth groove', '', 't'); } }
    else if (org === 'euglena') { add([19, -1.5, 2.1], 'eyespot', p.light === 'off' ? 'finds the light' : p.light === 'dim' ? 'turning to the light' : 'turning away: too bright', 't'); add([-12, -2, -2], 'chloroplasts', 'make its food', 'b'); add([50, 0, 0], 'flagellum', 'pulls it along', 'r'); if (!Ly.nar) { add([18, 0, -1.4], 'contractile vacuole', cvT, 'b'); add([-6, -1, 0], 'nucleus', '', 't'); } }
    else if (org === 'chlamy') { add([1.1, -1.4, 4.35], 'eyespot', p.light === 'off' ? 'finds the light' : p.light === 'dim' ? 'turning to the light' : 'turning away: too bright', 't'); add([-4, -1, -1.6], 'chloroplast', 'one, shaped like a cup', 'l'); add([8.6, 0, 7.5], 'flagella', 'two, in breast-stroke', 'r'); add([3.7, 0, 0.9], 'contractile vacuoles', cvT, 'r'); if (!Ly.nar) add([0.4, -1, 0], 'nucleus', '', 'b'); }
    else if (S.main) { const m = S.main, f = m.pods.reduce((u, v) => v.len > u.len ? v : u, m.pods[0]); add([m.nuc[0], m.nuc[1], 6], 'nucleus', 'runs the cell', 't'); add([m.cvp[0], m.cvp[1], 8], 'contractile vacuole', cvT, 'l'); add([Math.cos(f.a) * (m.R * 0.5 + f.len * 0.8), Math.sin(f.a) * (m.R * 0.5 + f.len * 0.8), 6], 'false foot', 'it flows into it and creeps', 'r'); }
    if (org === 'paramecium' && S.shrink > 0.02) L.push({ at: [70, 0, -20].map(x => x * q), text: 'its size before', side: Ly.mid ? 'r' : 'b', r: Ly.mid ? 14 : 30, colour: '#FFF0B0' }); if (!Ly.nar) L.push({ at: [0.05, org === 'amoeba' ? -0.8 : -0.3, org === 'amoeba' ? -0.12 : org === 'chlamy' ? -0.62 : -0.37], text: { paramecium: '0.1 mm', euglena: '20 µm', amoeba: '0.1 mm', chlamy: '5 µm' }[org], side: 'r', r: 40 }, { at: hc, text: 'cut', side: org === 'paramecium' && !Ly.mid ? 'b' : 'l', r: 11, colour: '#FFD36B' }); G.labels(g, S, L, { rect, avoid: clear(Ly) });
  }

  /* the way down: a measuring line runs past the falling colony */
  function depthScale(S, g, Ly, q) {
    const ctx = g.ctx, G = g3(), z0 = 0.50, inMm = C0 => C0 >= 100, st = [5, 10, 20, 50, 100, 200, 500, 1000].find(v => v * q >= 0.26) || 1000; ctx.save();
    const at = z => G.at(S, [Ly.nar ? 0.70 : 0.80, -0.1, z]), a = at(z0), b = at(-z0); ctx.strokeStyle = 'rgba(234,241,255,.85)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.font = mono(Ly.nar ? 10 : 11.5, 600); ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.lineJoin = 'round';
    for (let d = Math.max(0, Math.ceil((S.sunk - z0 / q) / (st / 5)) * st / 5); d <= S.sunk + z0 / q; d += st / 5) { const e = at((S.sunk - d) * q), big = Math.abs(d / st - Math.round(d / st)) < 0.01; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + (big ? 11 : 5), e.y); ctx.stroke(); if (big) { const t = d < 1 ? '0' : inMm(st) ? (d / 1000).toFixed(1) : d.toFixed(0), off = 14; ctx.strokeStyle = 'rgba(5,8,15,.9)'; ctx.lineWidth = 3.5; ctx.strokeText(t, e.x + off, e.y); ctx.fillStyle = '#EAF1FF'; ctx.fillText(t, e.x + off, e.y); ctx.strokeStyle = 'rgba(234,241,255,.85)'; ctx.lineWidth = 2; } }
    ctx.textAlign = 'center'; ctx.strokeStyle = 'rgba(5,8,15,.9)'; ctx.lineWidth = 3.5; const u = inMm(st) ? 'mm' : 'µm'; ctx.strokeText(u, a.x + 4, a.y - 10); ctx.fillStyle = '#EAF1FF'; ctx.fillText(u, a.x + 4, a.y - 10); ctx.restore();
  }
  /* colonies broken into single cells: where each one is, and what a tapped one has become (hours pass in seconds) */
  const freed = (i, j, s, c, RR) => [(i.x - (s._mx || 0)) * 0.9, i.y - (s._my || 0), (((j * 61) % 97) / 97 - 0.5) * (COLONY[c].N <= 16 ? 1.1 : 1.3) * RR], offspring = G1 => Math.pow(2, clamp(Math.floor(G1.t / 0.85), 0, 4));
  function testCells(S, g, Ly, q, C) {
    const G = g3(), c = S.p.colony, L = S.dyn.filter(i => i.kind === 'chlamy' || i.kind === 'gonidium').slice(0, 100), at = j => freed(L[j], j, S, c, C.R).map(x => x * q), ok = j => { const v = at(j), e = L[j] && !S.grow[j] && Math.abs(v[0]) < 0.62 && Math.abs(v[2]) < 0.52 ? G.at(S, v) : null; return e && e.x > 24 && e.x < Ly.bw - 26 && e.y > 78 && e.y < g.h - 60; }, pk = S._pk || (S._pk = {}), out = [];
    [['a', i => C.germ >= 1 || !i.soma], ['b', i => C.germ >= 1 || i.soma]].forEach(([k, f]) => { let j = pk[k]; if (j == null || !L[j] || !ok(j)) { j = L.findIndex((i, n) => f(i) && n !== pk.a && n !== pk.b && ok(n)); pk[k] = j < 0 ? null : j; } if (pk[k] != null) G.handle(g, S, at(pk[k]), 'cell-' + pk[k], { r: 12 }); });
    Object.keys(S.grow).slice(-3).forEach(j => { const G1 = S.grow[j], n = offspring(G1); if (L[j]) out.push({ at: at(j), text: G1.germ ? n >= 16 ? 'a new colony' : n > 1 ? n + ' cells' : 'growing…' : G1.t > 2.4 ? 'it never divides' : 'waiting…', sub: Ly.nar ? '' : G1.germ ? 'it can still do every job' : G1.t > 2.4 ? 'it could only swim' : '', side: 't', r: 16, colour: G1.germ ? '#9BE28A' : '#FFC9A0' }); }); return out;
  }
  const TWIN = 0.20, twinAt = up => [-1.2, 0.15, -0.70 + up * TWIN];      // smaller because it is further off, and slower across the view for the same reason
  function mainMulti(S, g, Ly, O) {
    const p = S.p, G = g3(), c = p.colony, rect = { x: 0, y: 0, w: g.w, h: g.h };
    if (c === 'leaf') {
      const q = 1 / 230; const sc = G.scene(S, 'multi|leaf', K => { K.fluid('#7FA6A0', '#274048'); const w = K.group(); w.scale.setScalar(q); const b = a3().leafBlock(K, { in: w }); return s => b.pose({ lift: s.p.cut }); }, { id: 'leaf', focus: [0, 0, 0.1], radius: 1.5, env: 0.7, key: 2.6, frame: wide([[-0.98, -0.45, -0.66], [0.98, 0.45, 1.06]], Ly), view: { theta: -1.18, phi: 0.30 } });
      G.draw(g, S, sc, { rect, bg: '#274048' }); const lf = [150, 82, 4, 4, -58].map(x => x * p.cut), P = [[[-150, -95, 95 + lf[0]], 'upper epidermis', 'a clear, waxy skin', 't'], [[-70, -95, 50 + lf[1]], 'palisade tissue', 'packed with chloroplasts', 'l'], [[95, -95, 8 + lf[2]], 'vein', 'red xylem brings water', 'r'], [[-140, -95, -20 + lf[3]], 'spongy tissue', 'air between the cells', 'l'], [[-70, -70, -88 + lf[4]], 'stoma', 'a pore, two guard cells', 'b']], h = [210 * q, -95 * q, (106 + lf[0]) * q]; G.handle(g, S, h, 'cut'); G.labels(g, S, P.filter((_, i) => !Ly.nar || i === 1 || i === 2).map(a => ({ at: a[0].map(x => x * q), text: a[1], sub: Ly.nar ? '' : a[2], side: a[3] })).concat([{ at: h, text: 'lift', sub: Ly.nar ? '' : 'the tissues apart', side: 't', r: 13, colour: '#FFD36B' }]), { rect, avoid: clear(Ly) }); return;
    }
    const C = COLONY[c], one = c === 'chlamy', RR = one ? 5 : C.R, q = (one ? 0.46 : 0.62) / RR, Rs = RR * q, n = nrm(CUTN), dOf = k => one ? 0.46 * (1.05 - 1.1 * k) : cutAt(k, Rs);
    const sc = G.scene(S, 'multi|' + c + (p.split ? 'S' : ''), K => {
      K.fluid('#3F7F78', '#0B2226'); const T = K.T, w = K.group(), pl = new T.Plane(new T.Vector3(...n).negate(), 0.3), A = a3(), r = A.rng6b(7), M = Array.from({ length: 130 }, () => [r(), r(), r()]), caps = [], mote = K.swarm(130, 0.007, 'gloss', { cast: false, m: { color: '#CFE4DA' } }); w.scale.setScalar(q); let col = null, ch = null, bits = null, solo = null;
      if (one) ch = A.chlamy(K, { in: w, plane: pl, n }); else if (p.split && C.N <= 16) solo = Array.from({ length: C.N }, () => { const h = K.group({ in: w }), q0 = A.chlamy(K, { in: h, plane: new T.Plane(new T.Vector3(0, 0, 1), 99), n: [0, 0, -1] }); return [h, q0]; }); else if (p.split) { const g1 = new T.SphereGeometry(1, 16, 12), cells = K.swarm(100, g1, 'gloss', { in: w, m: { color: '#4FAF3E' } }), eye = K.swarm(100, g1, 'gloss', { in: w, m: { color: '#F0441C' } }), fl = K.swarm(100, A.merge(K, [[A.flagGeo(K, 1, 0.3)], [A.flagGeo(K, -1, 0.3)]]), 'plastic', { in: w, m: { color: '#EEF6CF' } }), Q = new T.Quaternion(), Z = new T.Vector3(0, 0, 1); bits = s => { const L = s.dyn.filter(i => i.kind === 'chlamy' || i.kind === 'gonidium').slice(0, 100), x0 = 0; L.forEach((i, k) => { const v = c === 'volvox' ? 2.2 : 1, G1 = s.grow && s.grow[k], gone = G1 && G1.germ && G1.t > 0.9; Q.setFromAxisAngle(Z, i.a); const [X, Y, zz] = freed(i, k, s, c, RR); cells.at(k, X, Y, zz, gone ? 0 : i.r * v, null); cells.tint(k, G1 && !G1.germ && G1.t > 2.4 ? '#A89A78' : i.kind === 'gonidium' || !i.soma ? '#2F8F2C' : '#8CCB62'); eye.at(k, X + Math.cos(i.a + 1.2) * i.r * v * 0.8, Y - i.r * v * 0.3, zz + i.r * v * 0.5, gone ? 0 : i.r * v * 0.17); fl.at(k, X, Y, zz, G1 || i.kind === 'gonidium' || s.p.divide ? 0 : i.r * v / 5, Q); }); cells.done(L.length); eye.done(L.length); fl.done(L.length); }; } else { col = A.colony(K, c, { in: w, plane: pl, n }); if (c !== 'gonium') { const m1 = K.group({ in: w, at: [RR * 1.02 + 14, -RR * 0.3, -RR * 0.86] }); if (RR < 120) A.chlamy(K, { in: m1, plane: new T.Plane(new T.Vector3(0, 0, 1), 99), n: [0, 0, -1] }); else K.sphere(5, 'gloss', { in: m1, m: { color: '#4FAF3E' } }); } }
      const young = p.split ? K.swarm(64, new T.SphereGeometry(1, 18, 14), 'gloss', { in: w, m: { color: '#4FB83E', roughness: 0.35 } }) : null;
      /* a twin that goes on swimming, left behind above as the other falls */
      let twin = null; if (!one && !p.split) { twin = K.group({ in: w }); K.sphere(RR, 'liquid', { in: twin, cast: false, order: 3, m: { color: '#8FD07A', opacity: 0.16, userData: { rim: 0.9 } } }); const nt = Math.min(C.N, 420), ts = K.swarm(nt, new T.SphereGeometry(1, 8, 6), 'gloss', { in: twin, cast: false, m: { color: '#5DB548' } }); A.fib(nt).forEach((v, i) => ts.at(i, v[0] * RR * 0.96, v[1] * RR * 0.96, v[2] * RR * 0.96, C.N > 200 ? 4.2 : C.cellD / 2)); ts.done(); if (c === 'volvox') A.fib(9).forEach(v => K.sphere(34, 'gloss', { in: twin, at: [v[0] * 110, v[1] * 110, v[2] * 110], m: { color: '#2E7F2A' } })); }
      const kn = p.split ? null : knife(K, pl, one ? 0.50 : Rs, n); K.root.traverse(o => { if (o.material && o.material.uniforms && o.material.uniforms.d) caps.push(o.material); });
      return s => { const k = dOf(s.p.cut), m = s.main; pl.constant = k; caps.forEach(x => { x.uniforms.d.value = k; }); if (kn) { kn(k); } const z = m ? m.z : 0; if (ch) ch.pose({ beat: s.p.divide ? 0 : s.t, stop: s.p.divide }); if (bits || solo) { if (s._mt !== s.dyn) { s._mt = s.dyn; let X = 0, Y = 0, L = s.dyn.filter(i => i.kind === 'chlamy' || i.kind === 'gonidium'); L.forEach(i => { X += i.x; Y += i.y; }); s._mx = X / L.length; s._my = Y / L.length; } if (bits) bits(s); else s.dyn.filter(i => i.kind === 'chlamy').slice(0, solo.length).forEach((i, j) => { const [h, o] = solo[j]; const P = freed(i, j, s, c, RR), G1 = s.grow && s.grow[j]; h.position.set(P[0], P[1], P[2]); h.visible = !(G1 && G1.germ && G1.t > 0.9); h.rotation.set(0.5 * Math.sin(j * 5), 0, i.a); h.scale.setScalar(i.r / 5); o.pose({ beat: s.p.divide ? 0 : s.t + j }); }); } if (col) { const t = s.t * (s.p.divide ? 0 : 1); col.pose({ spin: 0, roll: c === 'gonium' ? 0.4 : 0, stop: s.p.divide, beat: s.t }); col.spin.rotation.z = c === 'gonium' ? s.t * 0.25 : 0; col.spin.rotation.x = c === 'gonium' ? -0.9 : t * 0.12; if (c === 'gonium') { col.spin.rotation.set(0.95, 0, s.t * 0.2); } }
        if (twin) { const up2 = (s.sunk || 0) * (1 + C.swim / sinkSpeed(c)) * q; const v = twinAt(up2); twin.visible = !!s.p.divide && !Ly.nar && v[2] < 0.42; twin.scale.setScalar(TWIN); twin.position.set(v[0] / q, v[1] / q, v[2] / q); } if (young) { let n1 = 0; const L1 = s.dyn.filter(i => i.kind === 'chlamy' || i.kind === 'gonidium'); Object.keys(s.grow || {}).forEach(j => { const G1 = s.grow[j], i = L1[j]; if (!G1.germ || !i || G1.t <= 0.9 || n1 > 48) return; const n = offspring(G1), P = freed(i, +j, s, c, RR), r1 = i.r * (c === 'volvox' ? 2.2 : 1), k1 = Math.cbrt(1 / n) * 1.12; const side = Math.ceil(Math.sqrt(n)), plate4 = Array.from({ length: n }, (_, m) => [((m % side) - (side - 1) / 2) * 0.9 * Math.cbrt(16 / n) * 0.7, 0.15, (Math.floor(m / side) - (Math.ceil(n / side) - 1) / 2) * 0.9 * Math.cbrt(16 / n) * 0.7]); (c === 'gonium' ? plate4 : A.fib(n)).forEach(v => young.at(n1++, P[0] + v[0] * r1 * 0.72, P[1] + v[1] * r1 * 0.72, P[2] + v[2] * r1 * 0.72, r1 * k1)); }); young.done(n1); }
        const up = s.p.divide || s.sunk > 0 ? (s.sunk || 0) * q : -(s.t * 0.05), H = 2.6; M.forEach((v, i) => { mote.at(i, (v[0] - 0.5) * 3.2, -0.6 + v[1] * 2.4, (((v[2] * H + up) % H) + H) % H - H / 2, 0.5 + v[0] * 1.2); }); mote.done(); };
    }, { id: c + (p.split ? 'S' : ''), focus: [0, 0, 0], radius: 1.2, env: 0.55, key: 2.6, frame: wide([[-0.74, -0.6, -0.72], [Ly.nar && !p.split ? 1.02 : 0.84, 0.5, 0.70]], Ly), view: { theta: -1.35, phi: 0.22 } });
    G.draw(g, S, sc, { rect, bg: '#0B2226' }); if (S.sunk > 0) depthScale(S, g, Ly, q); const L = [], d = dOf(p.cut), hk = [n[0] * d + 0.34 * Rs, n[1] * d, n[2] * d + Math.sqrt(Math.max(0, Rs * Rs - d * d)) * 0.86]; if (!p.split) { G.handle(g, S, hk, 'cut'); if (!p.divide && !(S.sunk > 0)) L.push({ at: hk, text: 'cut it open', sub: Ly.nar ? '' : 'drag the knife', side: 't', r: 13, colour: '#FFD36B' }); }
    const u = v => v.map(x => x * q), add = (v, t, s, sd, cl) => L.push({ at: v, text: t, sub: Ly.nar || Ly.mid ? '' : s, side: sd, colour: cl });
    if (p.split) L.push(...testCells(S, g, Ly, q, C)); else if (one) { add(u([-4, -1.2, -1.4]), 'one cell', told1(S) ? 'swims, feeds and divides' : '', 'l'); add(u(p.divide ? [4.9, -0.6, 0] : [5.6, -0.4, 0.9]), p.divide ? 'flagella drawn in' : 'two flagella', p.divide ? 'it is dividing' : '', p.divide ? 't' : 'b'); }
    else if (p.divide && C.N > 1) { /* the fall is the thing to watch */ }
    else if (c === 'volvox') { const H = hush(S); if (Ly.nar) L.push({ at: [-0.34, 0, -0.50], text: H ? 'small cells' : '2,000 swimmers', side: 'b', r: 16 }, { at: [0.10, -0.16, -0.36], text: H ? 'big cells' : 'the next generation', side: 'b', r: 62, colour: '#9BE28A' }); else { add([-0.585, 0, 0.14], H ? '2,000 small cells' : '2,000 swimmers', H ? 'two flagella each' : 'two flagella each; never divide', 'l'); add([-0.02, -0.16, -0.22], H ? '16 big cells' : 'the next generation', H ? '' : '16 big cells grow into daughters', 'l', '#9BE28A'); } }
    else if (c === 'pleodorina') { add([0.36, -0.3, 0.3], 'small cells in front', 'only swim', 'r'); add([-0.38, -0.3, -0.26], 'big cells behind', 'divide: make new colonies', 'l', '#9BE28A'); } else add([-0.4, -0.2, 0.2], fmtN(C.N) + ' cells, all alike', 'every one can start a colony', 'l');
    if (!p.split && !one && c !== 'gonium' && !Ly.nar) add([Rs * 1.02 + 14 * q, -Rs * 0.3, -Rs * 0.86], 'one Chlamydomonas', 'at the same scale', 'b'); if (p.divide) { add([0, 0, -Rs], Ly.nar ? 'sunk ' + fmtUm(Math.max(1, S.sunk || 0)) : 'sinking', fmtUm(Math.max(1, S.sunk || 0)) + ' so far', 'b', '#FF8A80'); const v = twinAt((S.sunk || 0) * (1 + C.swim / sinkSpeed(c)) * q); if (!one && !p.split && !Ly.nar && v[2] < 0.42) L.push({ at: v, text: Ly.mid ? 'its twin swims on' : 'its twin, further off', sub: Ly.mid ? '' : 'keeps swimming, and climbs', side: v[2] < -0.3 ? 't' : 'b', r: 26, colour: '#9BE28A' }); } G.labels(g, S, L, { rect, avoid: clear(Ly) });
  }

  /* once the student has judged one instrument, the same drop through the other stands beside it */
  function otherEye(S, g, Ly) {
    const p = S.p, was = p.instr, ctx = g.ctx, o = was === 'leeu' ? 'hooke' : 'leeu', R = Math.min(Ly.R * 0.72, (Ly.bw - 40) / 2), cx = R + 22, cy = Ly.cy + (Ly.R - R) - 4, A = S._fb, h = g.handle; p.instr = o; S._fb = S._fb2; g.handle = () => {}; const O = shown(p);
    try { drawField(S, g, Object.assign({}, Ly, { cx, cy, R }), O); } finally { S._fb2 = S._fb; S._fb = A; g.handle = h; p.instr = was; }
    ctx.save(); ctx.font = '600 12.5px "IBM Plex Sans",sans-serif'; ctx.textAlign = 'center'; const t = (o === 'leeu' ? 'the same drop, Leeuwenhoek’s lens, ' : 'the same drop, Hooke’s microscope, ') + Math.round(O.M) + '×'; const tw = ctx.measureText(t).width + 16, tx = Math.max(cx, tw / 2 + 6); plate(ctx, tx, cy - R - 27, tw, 21); ctx.fillStyle = '#EAF1FF'; ctx.textBaseline = 'alphabetic'; ctx.fillText(t, tx, cy - R - 12); ctx.restore();
  }
  /* ---------- the stage ---------- */
  function drawStage(S, g) {
    const p = S.p, ctx = g.ctx, K = kit(); if (!g3() || !a3() || !K || g.w < 160 || g.h < 160) return;
    if (S._obj && S._obj !== p.obj) { S._obj = p.obj; lensTurned(S); } watch1(S, 0); const Ly = lay(g, S), O = shown(p); ctx.fillStyle = '#07090E'; ctx.fillRect(0, 0, g.w, g.h);
    ({ hooke: mainHooke, theory: mainTheory, living: mainLiving, unicellular: mainUni, multicellular: mainMulti, scale: mainScale })[p.setup](S, g, Ly, O);
    const main = S._gl3; if (p.setup === 'hooke' && p.hspec !== 'cork' && p.check && !Ly.nar) otherEye(S, g, Ly); drawField(S, g, Ly, O); S._gl3 = main; overlays(S, g, Ly, O);
    drawRim(S, g, Ly, O); if (p.setup === 'theory') { if (p.tspec === 'root' && p.mark) tallyBar(S, g, Ly); claims(S, g, Ly); } answerBar(S, g, Ly);
    const H = headerOf(S, O); K.header(g, H[0], H[1]);
  }

  /* ============================================================
     WHAT THE LAB HAS WORKED OUT
     ============================================================ */
  /* ---------- the root tip, counted field by field ---------- */
  function rootOf(S) {
    const p = S.p, O = optics(p), nf = clamp(Math.round(p.fields), 1, 12), key = [p.seed, nf, p.obj, p.eye, p.zoom].join(',');
    if (S._root && S._root.key === key) return S._root;
    const F = fieldsOf(nf, O.field), R = rootCount({ cells: S.cells || rootCells(p.seed) }, F, O.field);
    S._root = Object.assign({ key, fields: F }, R);
    return S._root;
  }

  /* ---------- alive or not: the evidence as it stands ---------- */
  function aliveOf(S) {
    const p = S.p, k = p.lspec, hrs = S.ts / 3600;
    if (k === 'yeast') {
      const L = S.live, live = L.yeastN - L.dead, n0 = 70, mu = yeastRate(p.temp, p.sugar);
      const grew = L.yeastN > n0, gas = S.dyn.some(b => b.kind === 'co2');
      const allDead = live === 0;
      return {
        name: 'yeast', rows: [
          ['made of cells', 'yes', 'ovals 5 µm long'],
          ['grows, breeds', grew ? 'yes' : allDead ? 'no' : '?', grew ? 'budded: ' + n0 + ' → ' + fmtN(L.yeastN) : allDead ? 'no buds: dead' : mu > 0 ? 'wait — a bud takes hours' : p.sugar <= 0 ? 'no sugar, no growth' : 'too cold or hot'],
          ['uses energy', gas ? 'yes' : allDead ? 'no' : '?', gas ? 'sugar in, CO₂ bubbles out' : p.sugar <= 0 ? 'nothing to feed on' : allDead ? 'no bubbles' : 'no bubbles yet'],
          ['keeps order', p.mb ? (live > 0 ? 'yes' : 'no') : '?', p.mb ? (live > 0 ? (L.yeastN - L.dead) + ' clear it, ' + L.dead + ' stay blue' : 'all stay blue') : 'add the blue dye to find out'],
          ['moves itself', 'no', 'only jiggles — not needed']
        ], verdict: allDead ? { t: p.boil ? 'Was alive — boiling killed it.' : 'Dead: too hot to live.', col: '#FF8A80' } : { t: grew || gas ? 'Alive: cells that feed, grow and bud.' : 'Cells — watch for buds and gas.', col: grew || gas ? '#6FE0A0' : '#FFD66B' }
      };
    }
    if (k === 'pollen' || k === 'rock') {
      const D1 = diffusion(1, p.temp);
      return {
        name: k === 'pollen' ? 'the specks from pollen' : 'specks of rock', rows: [
          ['made of cells', p.obj >= 40 && S.ts > 4 ? 'no' : '?', !(p.obj >= 40 && S.ts > 4) ? 'look with the 40× lens' : k === 'pollen' ? 'specks from inside grains' : 'bits of quartz and clay'],
          ['moves', S.ts > 2 ? 'yes' : '?', S.ts <= 2 ? 'watch one speck' : 'jiggles ' + Math.sqrt(4 * D1).toFixed(1) + ' µm a second'],
          ['by itself?', p.boil || k === 'rock' ? 'no' : '?', p.boil ? 'boiled: jiggles the same' : k === 'rock' ? 'rock does it too' : 'boil it, or try rock'],
          ['grows', S.ts > 25 ? 'no' : '?', S.ts > 25 ? 'the specks stay as they are' : 'wait, and watch their size'],
          ['uses energy', Math.abs(p.temp - 25) >= 10 ? 'no' : '?', Math.abs(p.temp - 25) >= 10 ? 'the water’s heat pushes them' : 'warm or cool the stage']
        ], verdict: { t: 'Not alive: water molecules push small things.', col: '#FF8A80' }
      };
    }
    const s = S.salt || { R: 0, xs: [] }, big = s.xs.reduce((u, c) => Math.max(u, c.e), 0);
    return {
      name: 'salt', rows: [
        ['made of cells', 'no', 'cubes of sodium and chloride'],
        ['grows', p.rh > 75 ? (S.ts > 60 ? 'no' : '?') : big > 15 ? 'yes' : '?', p.rh > 75 ? 'damp air: it melts away' : 'largest cube ' + big.toFixed(0) + ' µm'],
        ['by feeding?', s.water < 0.7 * 0.0883e-3 || p.rh > 75 ? 'no' : '?', p.rh > 75 ? 'damp air: shrinks back' : s.water < 0.7 * 0.0883e-3 ? 'salt leaves the drying brine' : 'see what the drop loses'],
        ['breeds', s.xs.length > 12 || S.ts > 180 ? 'no' : '?', s.xs.length > 12 ? 'new cubes start in the brine' : S.ts > 180 ? 'no cube makes a cube' : 'watch where new cubes start'],
        ['uses energy', Math.abs(p.rh - 45) >= 15 || Math.abs(p.temp - 25) >= 10 ? 'no' : '?', Math.abs(p.rh - 45) >= 15 || Math.abs(p.temp - 25) >= 10 ? 'only the air dries it' : 'change the humidity']
      ], verdict: { t: 'Not alive: it grows only as the water leaves.', col: '#FF8A80' }
    };
  }

  /* ---------- one cell's jobs, live ---------- */
  function jobsOf(S) {
    const p = S.p, org = p.org, P = PROTIST[org], m = S.main, T = cvPeriod(org, p.salt), v = P.v / (VISC[p.visc] || 1);
    const out = [['moves', (org === 'amoeba' ? 'pseudopods · ' : org === 'paramecium' ? 'cilia · ' : 'flagella · ') + (v >= 100 ? (v / 1000).toFixed(2) + ' mm/s' : v.toFixed(1) + ' µm/s')]];
    if (org === 'paramecium' || org === 'amoeba') { const nv = m && m.fv ? m.fv.length : 0; out.push(['eats', p.food ? nv + ' food vacuoles · red → blue as they digest' : 'no food: no new vacuoles']); }
    else out.push(['eats', 'makes its food: green chloroplasts']);
    out.push(['bails water', isFinite(T) ? 'vacuole empties every ' + T.toFixed(T < 20 ? 1 : 0) + ' s' : 'vacuole stopped — the cell shrinks']);
    out.push(['senses', org === 'euglena' || org === 'chlamy' ? (p.light === 'off' ? 'eyespot: no light to swim to' : p.light === 'bright' ? 'eyespot: turns away, too bright' : 'eyespot: swims to the light') : org === 'paramecium' ? 'bumps, backs off, turns' : 'flows towards food']);
    out.push(['divides', org === 'amoeba' ? 'in two, about every 2 days' : org === 'chlamy' ? 'into 2–8 inside its wall, nightly' : 'in two, about once a day']);
    return out;
  }
  /* ---------- colonies ---------- */
  function shareOf(S) {
    const p = S.p;
    if (p.colony === 'leaf') return { title: 'A leaf: tissues, each with a job', rows: [['epidermis', 'a skin of clear cells, waxy on top'], ['palisade', 'tall cells packed with chloroplasts'], ['spongy', 'loose cells, air between them'], ['stomata', 'guard cells open and close a pore'], ['vein', 'xylem brings water (red), phloem takes sugar']] };
    const C = COLONY[p.colony], vs = sinkSpeed(p.colony), repro = C.germ >= 1 ? 'every cell' : C.germ >= 0.5 ? 'half its cells (the back half)' : '16 of ' + fmtN(C.N) + ' cells';
    const rows = [['cells', fmtN(C.N) + ' — ' + C.shape], ['can reproduce', repro, C.germ >= 1 ? '#6FE0A0' : '#FFD66B'], ['one cell alone', C.germ >= 1 ? (C.N === 1 ? 'is the whole organism' : 'swims off, makes a new colony') : 'a swimming cell dies; a gonidium grows a colony']];
    rows.push(['swims', C.swim + ' µm/s (about)']);
    rows.push([p.divide ? 'dividing: sinks' : 'would sink', vs.toFixed(C.R > 20 ? 0 : 1) + ' µm/s · ' + (vs * 3600 / 1e4).toFixed(1) + ' cm an hour', p.divide ? '#FF8A80' : null]);
    return { title: C.name + ': ' + (C.germ >= 1 ? (C.N === 1 ? 'one cell alone' : 'cells all alike') : 'cells that share the work'), rows };
  }
  /* ---------- measuring ---------- */
  const THING = {
    micrometer: ['one division of the micrometer', 10], letter: ['the letter e, across', 1200], hair: ['the hair, across', 72], cheek: ['a cheek cell, across', 60],
    blood: ['a red blood cell', 7.5], bacteria: ['a rod bacterium, long', 3], diatoms: ['Pleurosigma’s pores, apart', 0.65], virus: ['a tobacco mosaic virus, long', 0.3]
  };
  function measureOf(S, O) {
    const p = S.p, div = 100 / (p.obj * (p.zoom || 1)), T = THING[p.sspec] || THING.micrometer, nd = T[1] / div;
    const rows = [['graticule', '1 division = ' + fmtUm(div) + ' at ' + p.obj + '×' + (p.zoom > 1 ? ' zoomed ' + p.zoom + '×' : '')], [T[0].split(',')[0], fmtUm(T[1]) + ' = ' + (nd >= 10 ? nd.toFixed(0) : nd.toFixed(1)) + ' division' + (Math.abs(nd - 1) < 0.05 ? '' : 's')]];
    rows.push(['finest detail', fmtUm(O.r) + (T[1] < O.r ? ' — the ' + T[0].split(',')[0].split(' ').slice(-1)[0] + ' are finer: not seen' : ''), T[1] < O.r ? '#FF8A80' : '#6FE0A0']);
    rows.push(['useful power', Math.round(O.useful[0]) + '–' + Math.round(O.useful[1]) + '×; this is ' + Math.round(O.M) + '×', O.empty ? '#FFB35C' : '#6FE0A0']);
    if (O.empty) rows.push(['', T[1] >= O.r ? 'empty: bigger, not sharper — already resolved' : 'empty: bigger, and still not resolved', '#FFB35C']);
    if (O.noOil) rows.push(['', 'no oil under the 100×: dim and milky', '#FF8A80']);
    return { rows };
  }

  /* ============================================================
     THE HEADER — what is happening, and its numbers
     ============================================================ */
  const p0 = (S, O) => S.p.setup === 'hooke' ? shown(S.p) : O;
  function headerOf(S, O) {
    O = p0(S, O); const p = S.p, mag = Math.round(O.M) + '×', r = fmtUm(O.r), join = (...a) => a.filter(Boolean).join(' · '), turned = O.invert ? 'the image is turned round' : 'one lens: the image is the right way up';
    if (p.setup === 'hooke') {
      const who = p.instr === 'hooke' ? 'Hooke’s microscope' : p.instr === 'leeu' ? 'Leeuwenhoek’s lens' : 'Today’s microscope';
      if (p.hspec === 'cork') { const C = corkCountView(S, O); if (p.countLine && !p.check) return [S.nag ? 'Count first: set “My count” to the boxes the gold line crosses' : 'Count the cork boxes the gold line crosses', join(who, mag, p.near > 1 ? 'looking closer at ' + fmtUm(O.field) + ' of it' : 'use “look closer” to see them', 'put your count in “My count”')]; const nC = Math.round(C.n), gap = p.guess - nC, okC = Math.abs(gap) <= Math.max(1, nC * 0.06), cells = n => n + (n === 1 ? ' box' : ' boxes'); return p.countLine ? [okC ? 'Right: the line crosses ' + cells(nC) + ', so ' + fmtN(C.perInch) + ' fit along an inch' : 'You counted ' + p.guess + ': ' + (gap > 0 ? 'too many' : 'too few') + (settled(S) ? '. The line crosses ' + nC : '. Try again'), join(okC ? 'Hooke counted 1,080 to the inch' : 'the gold marks show each wall: count the boxes between them', 'empty and dead: only their walls are left')] : [who + ' at ' + mag + ' shows cork is made of little boxes: Hooke called them cells', join('finest detail ' + r, turned)]; }
      if (!p.check) return [(p.hspec === 'pepper' ? 'What can ' : 'Look at scrapings from teeth. What can ') + (p.instr === 'modern' ? 'today’s microscope' : who) + ' make out' + (p.hspec === 'pepper' ? ' in a drop of pepper water?' : '?'), join('look for ' + SEE[p.hspec].map(q => q[0].replace(/^an? /, '')).join(', '), mag)];
      const seen = SEE[p.hspec].filter(q => seenAs(q[1], O.r)[0] === 'yes').length, n = SEE[p.hspec].length, last = SEE[p.hspec].filter(q => seenAs(q[1], O.r)[0] !== 'yes')[0];
      return [who + ' shows the shape of ' + (seen === n ? 'all ' + n : seen ? seen + ' of the ' + n : 'none of the ' + n) + ' things in ' + (p.hspec === 'pepper' ? 'the pepper water' : 'the scrapings from teeth'), join(mag, 'finest detail ' + r, last ? last[0] + ' (' + fmtUm(last[1]) + ') is ' + (seenAs(last[1], O.r)[0] === 'dot' ? 'only a speck' : 'too small for it') : turned)];
    }
    if (p.setup === 'theory') {
      if (p.tspec === 'root') { const R = rootOf(S), E = rootEstimate(R.tally, R.N, p.tempR), div = R.N - R.tally.I, Q = tapScore(S); if (!p.mark) return [S.nag ? 'Ring at least one dividing cell first: tap it in the round view' : 'Tap every dividing cell in the round view, then check your rings', Q.n ? 'you have ringed ' + Q.n + ' of the ' + Q.cells + ' cells in view · compare them with the big cell' : 'drag the bead under the big cell to see what each stage looks like']; const own = Q.right / Math.max(1, Q.cells) * E.T, all = Q.all / Math.max(1, Q.cells); if (Q.n) return [Q.right >= Q.all && Q.n === Q.right ? 'You found all ' + Q.all + ' dividing cells among ' + Q.cells + ': about 1 in ' + Math.round(1 / Math.max(0.01, all)) : 'You found ' + Q.right + ' of the ' + Q.all + ' dividing cells here' + (Q.n > Q.right ? ', and ringed ' + (Q.n - Q.right) + ' that ' + (Q.n - Q.right > 1 ? 'are' : 'is') + ' resting' : ''), join('your count: dividing takes ' + own.toFixed(1) + ' h of a ' + E.T.toFixed(0) + ' h life', 'the lab’s bigger count, ' + fmtN(R.N) + ' cells: ' + E.mitosis.toFixed(1) + ' h')]; return [div + ' of ' + fmtN(R.N) + ' cells are dividing: ' + (E.mi * 100).toFixed(1) + ' %, so a division takes ' + E.mitosis.toFixed(1) + ' h', 'whole cycle ' + E.T.toFixed(0) + ' h at ' + p.tempR + ' °C · share of cells = share of time']; }
      if (!told1(S)) return p.tspec === 'elodea' ? ['One single cell of a pondweed, opened', 'cut it with the knife, and watch what its parts do'] : ['Cells rubbed off the inside of a cheek, dyed blue', 'cut one open with the knife, and look for its parts']; if (p.tspec === 'elodea') return ['Yes, one cell alone is alive: the cell is the basic unit of life', 'its green chloroplasts stream round at 7 µm a second'];
      return ['Yes, you are made of cells too: a nucleus and a membrane, but no wall', 'no wall and no chloroplasts: animals eat'];
    }
    if (p.setup === 'living') {
      const hrs = S.ts / 3600, tm = hrs < 1 ? (S.ts / 60).toFixed(S.ts < 600 ? 1 : 0) + ' min' : hrs.toFixed(1) + ' h';
      const V = testedRows(S), left = V.filter(q => q[1] === '?').length, live = aliveNow(S), L = S.live, name = { yeast: 'Yeast in sugar water', pollen: 'Specks from inside pollen', rock: 'Specks of rock', salt: 'Crystals in a drop of salt water' }[p.lspec];
      const now = p.lspec === 'yeast' ? join('after ' + tm, p.temp + ' °C', p.sugar > 0 ? sugarLeft(S) < 0.05 * p.sugar ? 'the sugar is used up' : 'sugar in the water' : 'no sugar', p.boil ? 'boiled first' : '') : p.lspec === 'salt' ? join('after ' + tm, p.rh > 75 ? 'damp air, ' + p.rh + ' % humidity' : 'dry air, ' + p.rh + ' % humidity') : join(p.temp + ' °C', p.boil ? 'boiled first' : 'not boiled');
      if (left) return [name + ': ' + (V.length - left) + ' of ' + V.length + ' tests answered', join(now, V.some(q => !q[3]) ? 'tap a line of the checklist to test it' : 'some tests need time, food or dye')];
      if (p.lspec === 'yeast') return live ? ['Alive: 70 cells became ' + fmtN(L.yeastN) + ', they give off gas and clear the dye', now] : ['Dead: these ' + L.yeastN + ' cells do not bud, feed or clear the dye', join(now, p.boil ? 'boiling killed them' : 'too hot to live')];
      return [p.lspec === 'salt' ? p.rh > 75 ? 'Not alive: in damp air the crystals melt back into the water' : 'Not alive: the crystals grow only because the water dries' : 'Not alive: water pushes small things about' + (p.lspec === 'rock' ? ', rock too' : p.boil ? ', boiled or not' : ''), now];
    }
    if (p.setup === 'unicellular') {
      const P = PROTIST[p.org], T = cvPeriod(p.org, p.salt), v = P.v / (VISC[p.visc] || 1); if (p.salt < 0.005) return ['Its pump empties every ' + T.toFixed(0) + ' seconds', join(P.name + ' in pond water', 'drag the brine pipette to add salt')]; return [isFinite(T) ? 'Water leaks into ' + (p.org === 'amoeba' ? 'an Amoeba' : p.org === 'euglena' ? 'a Euglena' : 'a ' + P.name) + ': its pump empties every ' + T.toFixed(T < 20 ? 1 : 0) + ' s' : 'No water leaks in now: the pump stops, and the cell ' + (S.shrink > 0.03 ? 'has shrunk to ' + Math.round(100 - S.shrink * 100) + ' % of its volume' : 'begins to shrink'), join('one cell doing every job', 'moves ' + (v >= 100 ? (v / 1000).toFixed(2) + ' mm/s' : v.toFixed(1) + ' µm/s') + (p.visc === 'water' ? '' : ' in thickened water'), 'salt ' + p.salt.toFixed(2) + ' %')];
    }
    if (p.setup === 'multicellular') {
      if (!told1(S) && p.colony === 'leaf') return ['A slice of a leaf, its layers stacked as they grew', 'drag the gold ring to lift them apart, and look for different cells']; if (!told1(S) && p.colony === 'chlamy') return p.divide ? ['Chlamydomonas has drawn in its flagella to divide: it sinks', 'let it swim again, or cut it open'] : ['Chlamydomonas, alone in the water', 'a hundredth of a millimetre across · watch it swim, and cut it open']; if (p.colony === 'leaf') return ['A leaf is an organ: six kinds of cell in tissues, 0.21 mm thick', 'skin, sugar-makers, air spaces and pipes · lift them apart'];
      const C = COLONY[p.colony], vs = sinkSpeed(p.colony); if (!p.divide && !p.split && C.N > 1) return [C.germ < 0.1 ? 'Volvox: 2,000 small cells and 16 big ones' : C.germ < 1 ? 'Pleodorina: 64 small cells and 64 big ones' : C.name + ': ' + C.N + ' cells that all look alike', join(C.shape, 'swims up ' + C.swim + ' µm a second', 'its cells are swimming now')]; if (p.split && !told1(S)) return [C.name + ' is broken into single cells', join('tap a gold ring to see whether that cell can divide', 'hours pass in seconds')]; if (p.divide) S._sank = p.colony; return [p.divide ? 'All ' + (C.N > 1 ? fmtN(C.N) + ' cells stop' : 'of it stops') + ' to divide: ' + C.name + ' sinks ' + vs.toFixed(C.R > 20 ? 0 : 1) + ' µm a second' : C.germ < 0.1 ? 'Volvox: 2,000 cells only swim, 16 only reproduce: they share the work' : C.germ < 1 ? 'Pleodorina: the front 64 cells only swim, the back 64 make new colonies' : C.N > 1 ? C.name + ': ' + C.N + ' cells, and every one can start a new colony' : 'Chlamydomonas: one cell is the whole organism', join(C.shape, p.divide ? 'its flagella are gone' : 'swims ' + C.swim + ' µm/s', p.divide ? (vs * 3600 / 1e4).toFixed(0) + ' cm in an hour' : p.split ? 'broken apart' : 'without swimming it would sink ' + vs.toFixed(C.R > 20 ? 0 : 1) + ' µm/s')];
    }
    if (MEASURE[p.sspec] && !p.check) return [S.nag ? 'Count first: set “My count” to the divisions it covers' : ({ micrometer: 'How many divisions of the eyepiece scale fit the whole ruler?', letter: 'How wide is the printed e? Count the divisions', hair: 'How wide is a hair? Count the divisions', cheek: 'How wide is a cheek cell? Count the divisions', blood: 'How wide is a red blood cell? Count the divisions', bacteria: 'How long is one bacterium? Count the divisions' })[p.sspec], join('one division is ' + fmtUm(100 / p.obj) + ' at ' + mag, p.grat ? 'drag the slide to line it up' : 'switch on the eyepiece ruler to measure', 'put it in “My count”, then check')];
    if (p.sspec === 'virus' && !told1(S)) return ['A drop full of viruses, through the strongest lens', join(mag, 'look hard, turn the focus, move the slide')];
    const T = THING[p.sspec] || THING.micrometer, big = T[1] >= O.r, d = 'useful up to ' + Math.round(O.useful[1]) + '×'; if (O.noOil) return ['Without oil the 100× blurs: finest detail ' + r + ', three times worse', join(mag, 'light bends away in the air gap, so the picture is dim and milky')]; if (p.sspec === 'diatoms' && big) return [S._view && 0.65 * S._view.pxPerUm < 2.6 ? 'This lens can show the pores: zoom in to see them' : p.obj === 40 ? 'You did it: this lens just shows the pores, 0.65 µm apart' : 'You did it: this lens shows the pores, 0.65 µm apart', join('finest detail ' + r, 'the ' + p.obj + '× lens takes in a wider cone of light, and the iris was opened to fill it', O.empty ? 'zooming past ' + Math.round(O.useful[1]) + '× adds nothing' : mag)]; if (big && MEASURE[p.sspec] && p.guess) { const { n: nd, ok, gap } = countOf(S); if (!settled(S)) return ['You read ' + p.guess + ': ' + (gap > 0 ? 'too many' : 'too few') + '. Try again', join('drag the slide until one end sits on a mark', 'then change “My count”')]; const what = { micrometer: 'The whole ruler is 1 mm long', letter: 'The printed e is 1.2 mm wide', hair: 'A hair is 72 µm across', cheek: 'A cheek cell is 60 µm across', blood: 'A red blood cell is 7.5 µm across', bacteria: 'A yoghurt bacterium is 3 µm long' }[p.sspec]; return [what + (ok ? ': your ' : ': you read ') + p.guess + ' divisions' + (ok ? (p.guess === 1 ? ' is' : ' are') + ' right' : ', it is ' + nd.toFixed(1)), join('one division is ' + fmtUm(100 / p.obj), p.sspec === 'letter' ? 'two lenses turn the image upside down and back to front' : '', O.empty ? 'past ' + Math.round(O.useful[1]) + '× the picture only grows, no sharper' : mag)]; } if (O.empty && big) return [T[0].charAt(0).toUpperCase() + T[0].split(',')[0].slice(1) + ' can be seen, but past ' + Math.round(O.useful[1]) + '× the picture only grows, no sharper', join(mag, 'finest detail ' + r, 'empty magnification')]; if (O.empty && p.sspec === 'diatoms') return ['Pleurosigma has rows of pores 0.65 µm apart. This lens shows nothing finer than ' + r, join('zoomed to ' + mag, 'change something and look again')]; if (O.empty) return ['At ' + mag + ' the picture is bigger but no sharper: still ' + r + ', empty magnification', join('NA ' + O.NAo.toFixed(2), d, T[0] + ' ' + fmtUm(T[1]) + ': not seen')];
    return [big ? ({ micrometer: 'Each small division is 10 µm: the whole scale is 1 mm', letter: 'The printed e is upside down and back to front: two lenses turn the image round', hair: 'A hair is 72 µm across', cheek: 'A cheek cell is 60 µm across', blood: 'A red blood cell is 7.5 µm across', bacteria: 'A yoghurt bacterium is 3 µm long', diatoms: 'Pleurosigma’s pores, 0.65 µm apart, are resolved' }[p.sspec] || T[0]) : p.sspec === 'virus' ? 'No virus to be seen: 0.3 µm long, 0.02 wide, and no light microscope beats 0.2 µm' : p.sspec === 'diatoms' ? 'Pleurosigma has rows of pores 0.65 µm apart. This lens shows nothing finer than ' + r : 'Too fine to see: ' + T[0].replace(',', '') + ' ' + fmtUm(T[1]) + ', and this lens shows ' + r, join(p.guess && MEASURE[p.sspec] ? 'you read ' + p.guess + ' divisions; it is ' + (p.sspec === 'micrometer' ? 1000 / (100 / p.obj) : T[1] / (100 / p.obj)).toFixed(1) : '', mag, 'finest detail ' + r, d)];
  }

  /* ============================================================
     PLOTS — this microscope, set as it is; and the landscape of all
     ============================================================ */
  const lg = Math.log10;
  const logFmt = v => { const x = Math.pow(10, v); return x >= 1000 ? (x / 1000).toFixed(0) + 'k' : x >= 1 ? x.toFixed(0) : x >= 0.1 ? x.toFixed(1) : x >= 0.01 ? x.toFixed(2) : x.toFixed(3); };
  const umFmt = v => { const x = Math.pow(10, v); return x >= 1000 ? (x / 1000).toFixed(0) + ' mm' : x >= 1 ? x.toFixed(0) + ' µm' : x >= 0.001 ? (x * 1000).toFixed(0) + ' nm' : (x * 1e6).toFixed(0) + ' pm'; };
  const HISTORY = [
    [1665, 5, 'Hooke: cells'], [1676, 1.35, 'Leeuwenhoek: protists, then bacteria'], [1831, 1, 'Brown: the nucleus'],
    [1879, 0.3, 'Flemming: chromosomes dividing'], [1886, 0.2, 'Abbe and Zeiss: the limit of light'], [1933, 0.05, 'Ruska: electrons beat light'], [1939, 0.01, 'viruses seen at last']
  ];
  const LADDER = [['a frog’s egg', 1500], ['an onion skin cell', 250], ['a human hair', 72], ['a cheek cell', 60], ['a pollen grain', 30], ['a red blood cell', 7.5], ['a yeast cell', 5], ['a bacterium', 2], ['a mitochondrion', 1], ['a virus', 0.1], ['a ribosome', 0.025], ['DNA, its width', 0.002], ['an atom', 0.0001]];
  const INSTR_PTS = () => [['eye', 1, EYE_RES], ['hand lens', 10, 10], ['Hooke', 50, 5], ['Leeuwenhoek', 270, 1.35], ['10×/0.25', 100, optics(Object.assign({}, BASE, { obj: 10, cond: 0.25 })).r], ['40×/0.65', 400, optics(Object.assign({}, BASE, { obj: 40, cond: 0.65 })).r], ['100× oil', 1000, optics(Object.assign({}, BASE, { obj: 100, cond: 0.9 })).r]];

  function plot1(S, g) {
    const p = S.p, K = kit(), O = opticsOf(p);
    if (!told1(S) && p.setup !== 'living' && window.A3_6B) return window.A3_6B.quiz.hold(g, 'answer the question and try it');
    if (p.setup === 'hooke') {
      const items = [{ c: '#FFD66B', dot: true, label: 'the one in use' }, { c: 'rgba(201,212,234,.7)', dot: true, label: 'other instruments' }, { c: 'rgba(111,224,160,.5)', label: 'sizes of things', dash: [4, 3] }];
      const Kk = K.plotKey(g, items);
      const P = g.Plot({ xmin: -0.1, xmax: 3.4, ymin: -0.7, ymax: 2.5, pad: { t: Kk.t }, xticks: [0, 1, 2, 3], yticks: [-0.5, 0, 1, 2], xfmt: logFmt, yfmt: umFmt, xlabel: 'magnification, ×', ylabel: 'finest detail' }).frame();
      const cur = p.instr === 'hooke' ? 'Hooke' : p.instr === 'leeu' ? 'Leeuwenhoek' : null;
      P.clip(() => {
        [['Paramecium', 200], ['cork cell', 23.5], ['bacterium', 2]].forEach(([n, s]) => { P.line([[-0.1, lg(s)], [3.4, lg(s)]], 'rgba(111,224,160,.5)', 1.2, [4, 3]); P.tag(3.35, lg(s), n, '#9FE0B8', 'right', -7); });
        INSTR_PTS().forEach(([n, M, r]) => { const on = n === cur; P.dot(lg(M), lg(r), on ? 6 : 4, on ? '#FFD66B' : 'rgba(201,212,234,.7)'); P.tag(lg(M), lg(r), n, on ? '#FFD66B' : '#AFC0D8', 'left', 11); });
        if (!cur) P.dot(lg(O.M), lg(O.r), 6, '#FFD66B');
      });
      Kk.draw(P);
      return;
    }
    if (p.setup === 'theory') {
      if (p.tspec === 'root') {
        const R = rootOf(S), keys = ['P', 'M', 'A', 'T'], col = { P: '#FFB35C', M: '#6FE0A0', A: '#62C8FF', T: '#D69BFF' };
        const items = [{ c: '#FFB35C', box: true, label: 'cells counted' }, { c: 'rgba(201,212,234,.8)', label: 'what to expect, give or take', w: 2 }];
        const Kk = K.plotKey(g, items);
        const exp = keys.map(k => PHASE_FRAC[k] * R.N), top = Math.max(4, ...keys.map(k => R.tally[k]), ...exp.map(e => e + 2 * Math.sqrt(e))) * 1.15;
        const P = g.Plot({ xmin: -0.6, xmax: 3.6, ymin: 0, ymax: top, pad: { t: Kk.t }, xticks: [0, 1, 2, 3], xfmt: v => PHASE_NAME[keys[Math.round(v)]] || '', ylabel: 'cells', yfmt: v => v.toFixed(0) }).frame();
        keys.forEach((k, i) => { P.bar(i, R.tally[k], 0.32, 0, col[k]); const e = exp[i], s = Math.sqrt(e * (1 - PHASE_FRAC[k])); P.line([[i - 0.36, e], [i + 0.36, e]], 'rgba(201,212,234,.9)', 2); P.line([[i, Math.max(0, e - 2 * s)], [i, e + 2 * s]], 'rgba(201,212,234,.6)', 1.5); P.tag(i, R.tally[k], String(R.tally[k]), col[k], 'center', -8); });
        Kk.draw(P);
        return;
      }
      const items = [{ c: '#9FE0A0', dot: true, label: 'plants' }, { c: '#8FB4FF', dot: true, label: 'animals' }, { c: '#FFD66B', dot: true, label: 'the rest' }];
      const Kk = K.plotKey(g, items);
      const P = g.Plot({ xmin: 1650, xmax: 1870, ymin: 0, ymax: 6, pad: { t: Kk.t }, yticks: [], xlabel: 'year', xfmt: v => v.toFixed(0) }).frame();
      [[1665, 1, 'Hooke names cells (cork)', '#9FE0A0'], [1676, 2, 'Leeuwenhoek: single-celled life', '#FFD66B'], [1831, 3, 'Brown: a nucleus in every cell', '#9FE0A0'], [1838, 4, 'Schleiden: all plants are cells', '#9FE0A0'], [1839, 5, 'Schwann: all animals too', '#8FB4FF'], [1855, 3.9, 'Virchow: every cell from a cell', '#FFD66B']].forEach(([yr, y, t, c]) => { P.dot(yr, y, 5, c); P.tag(yr, y, t, c, yr > 1800 ? 'right' : 'left', -9); });
      Kk.draw(P);
      return;
    }
    if (p.setup === 'living') {
      const k = p.lspec, H = S.hist;
      if (k === 'yeast') {
        const items = [{ c: '#FFD66B', label: 'cells counted' }, { c: '#8FB4FF', label: 'stained dead' }, { c: 'rgba(111,224,160,.8)', label: 'doubling every ' + (yeastRate(p.temp, p.sugar) > 0 ? (Math.LN2 / yeastRate(p.temp, p.sugar)).toFixed(1) + ' h' : '—'), dash: [4, 3] }];
        const Kk = K.plotKey(g, items);
        const tmax = Math.max(1, S.ts / 3600 * 1.1), mu = yeastRate(p.temp, p.sugar), ymax = Math.max(100, ...H.map(q => q[1])) * 1.15;
        const P = g.Plot({ xmin: 0, xmax: tmax, ymin: 0, ymax, pad: { t: Kk.t }, xlabel: 'hours', ylabel: 'cells', xfmt: v => v.toFixed(1), yfmt: v => v.toFixed(0) }).frame();
        P.clip(() => { if (mu > 0 && !p.boil) { const pts = []; for (let t = 0; t <= tmax; t += tmax / 60) pts.push([t, Math.min(ymax * 2, 70 * Math.exp(mu * t))]); P.line(pts, 'rgba(111,224,160,.8)', 1.6, [4, 3]); } P.line(H.map(q => [q[0] / 3600, q[1]]), '#FFD66B', 2.2); P.line(H.map(q => [q[0] / 3600, q[2]]), '#8FB4FF', 1.8); });
        Kk.draw(P);
        return;
      }
      if (k === 'salt') {
        const items = [{ c: '#FFD66B', label: 'largest cube, µm' }, { c: '#62C8FF', label: 'water left, µg' }];
        const Kk = K.plotKey(g, items);
        const tmax = Math.max(2, S.ts / 60 * 1.1);
        const P = g.Plot({ xmin: 0, xmax: tmax, ymin: 0, ymax: 110, pad: { t: Kk.t }, xlabel: 'minutes', ylabel: 'µm · µg', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
        P.clip(() => { P.line(H.map(q => [q[0] / 60, q[1]]), '#FFD66B', 2.2); P.line(H.map(q => [q[0] / 60, q[2]]), '#62C8FF', 2); });
        Kk.draw(P);
        return;
      }
      // the wandering of five specks: random walks
      const tr = S.dyn.filter(it => it.track && it.track.length > 1).slice(0, 5), cols = ['#FFD66B', '#62C8FF', '#FF8A80', '#9FE0A0', '#D69BFF'];
      const items = [{ c: '#FFD66B', label: 'five specks: how far each has wandered along x' }];
      const Kk = K.plotKey(g, items);
      const tmax = Math.max(4, ...tr.map(it => it.track[it.track.length - 1][0] - it.track[0][0]));
      let lim = 3; tr.forEach(it => it.track.forEach(q => { lim = Math.max(lim, Math.abs(q[1] - it.track[0][1]) * 1.2); }));
      const P = g.Plot({ xmin: 0, xmax: tmax, ymin: -lim, ymax: lim, pad: { t: Kk.t }, xlabel: 'seconds', ylabel: 'µm', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => tr.forEach((it, i) => P.line(it.track.map(q => [q[0] - it.track[0][0], q[1] - it.track[0][1]]), cols[i], 1.8)));
      Kk.draw(P);
      return;
    }
    if (p.setup === 'unicellular') {
      const items = [{ c: '#62C8FF', label: 'time between emptyings' }, { c: '#FFD66B', dot: true, label: 'this water' }, { c: 'rgba(255,138,128,.25)', box: true, label: 'saltier than the cell: it shrinks' }];
      const Kk = K.plotKey(g, items);
      const P = g.Plot({ xmin: 0, xmax: 0.5, ymin: 0, ymax: 80, pad: { t: Kk.t }, xlabel: 'salt in the water, %', ylabel: 'seconds', xfmt: v => v.toFixed(2), yfmt: v => v.toFixed(0) }).frame();
      const pts = []; for (let s = 0; s <= 0.5; s += 0.0025) { const T = cvPeriod(p.org, s); if (isFinite(T) && T < 80) pts.push([s, T]); }
      const stop = (C_IN - POND) / (osmOf(1) - POND);
      P.clip(() => { g.ctx.save(); g.ctx.fillStyle = 'rgba(255,138,128,.18)'; g.ctx.fillRect(P.X(stop), P.Y(80), P.X(0.5) - P.X(stop), P.Y(0) - P.Y(80)); g.ctx.restore(); P.line(pts, '#62C8FF', 2.2); const T = cvPeriod(p.org, p.salt); P.dot(p.salt, isFinite(T) ? Math.min(78, T) : 78, 5.5, '#FFD66B'); });
      P.tag(stop, 70, 'stops at ' + (stop * 100).toFixed(0) / 100 + ' %', '#FF8A80', 'left', 0);
      Kk.draw(P);
      return;
    }
    if (p.setup === 'multicellular' && p.colony === 'leaf') {
      const L4 = [['upper skin', 18], ['palisade', 67], ['spongy', 109], ['lower skin', 16]], items = [{ c: '#9FE0A0', box: true, label: 'how thick each layer is' }], Kk = K.plotKey(g, items), P = g.Plot({ xmin: -0.6, xmax: 3.6, ymin: 0, ymax: 130, pad: { t: Kk.t }, xticks: [0, 1, 2, 3], xfmt: v => (L4[Math.round(v)] || [''])[0], yfmt: v => v.toFixed(0), ylabel: 'µm' }).frame();
      L4.forEach(([, h], i) => { P.bar(i, h, 0.3, 0, i === 1 || i === 2 ? '#6FCB6A' : '#BFDDB8'); P.tag(i, h, String(h), '#DCE6F6', 'center', -8); }); Kk.draw(P); return;
    }
    if (p.setup === 'multicellular') {
      const items = [{ c: '#9FE0A0', label: 'swims (measured, about)' }, { c: '#FF8A80', label: 'would sink, if it stopped' }, { c: '#FFD66B', dot: true, label: 'this one' }];
      const Kk = K.plotKey(g, items);
      const P = g.Plot({ xmin: 0.5, xmax: 2.6, ymin: -0.5, ymax: 2.7, pad: { t: Kk.t }, xticks: [1, 2], yticks: [0, 1, 2], xfmt: v => logFmt(v) + ' µm', yfmt: v => logFmt(v), xlabel: 'colony radius', ylabel: 'µm/s' }).frame();
      const keys = Object.keys(COLONY);
      P.clip(() => {
        P.line(keys.map(k => [lg(COLONY[k].R), lg(COLONY[k].swim)]), '#9FE0A0', 2);
        P.line(keys.map(k => [lg(COLONY[k].R), lg(sinkSpeed(k))]), '#FF8A80', 2);
        keys.forEach(k => { const on = k === p.colony; P.dot(lg(COLONY[k].R), lg(COLONY[k].swim), on ? 6 : 3.5, on ? '#FFD66B' : '#9FE0A0'); P.dot(lg(COLONY[k].R), lg(sinkSpeed(k)), on ? 6 : 3.5, on ? '#FFD66B' : '#FF8A80'); P.tag(lg(COLONY[k].R), lg(COLONY[k].swim), COLONY[k].name, on ? '#FFD66B' : '#AFC0D8', 'center', -10); });
      });
      Kk.draw(P);
      return;
    }
    // scale: the size ladder against what each way of looking can show
    const items = [{ c: '#FFD66B', dot: true, label: 'things' }, { c: 'rgba(98,200,255,.8)', label: 'this microscope’s limit', w: 2 }, { c: 'rgba(201,212,234,.5)', label: 'the eye · light · electrons', dash: [4, 3] }];
    const Kk = K.plotKey(g, items);
    const P = g.Plot({ xmin: -4.3, xmax: 3.6, ymin: -0.5, ymax: LADDER.length - 0.5, pad: { t: Kk.t, l: 12 }, xticks: [-4, -3, -2, -1, 0, 1, 2, 3], yticks: [], xfmt: umFmt, xlabel: 'size' }).frame();
    P.clip(() => {
      [[lg(EYE_RES), 'eye'], [lg(0.2), 'light'], [lg(0.0002), 'electrons']].forEach(([x, n]) => { P.vline(x, 'rgba(201,212,234,.5)', [4, 3]); P.tag(x, LADDER.length - 0.8, n, '#AFC0D8', 'left', 0); });
      P.vline(lg(O.r), 'rgba(98,200,255,.85)');
      LADDER.forEach(([n, s], i) => { const y = LADDER.length - 1 - i, seen = s >= O.r; P.dot(lg(s), y, 4, seen ? '#FFD66B' : 'rgba(255,138,128,.8)'); P.tag(lg(s), y, n, seen ? '#EAF1FF' : '#FF8A80', lg(s) > 0 ? 'right' : 'left', 0); });
    });
    Kk.draw(P);
  }

  function plot2(S, g) {
    const p = S.p, K = kit(), O = opticsOf(p);
    if (!told1(S) && p.setup !== 'living' && window.A3_6B) return window.A3_6B.quiz.hold(g, 'answer the question and try it');
    if (p.setup === 'hooke') {
      const items = [{ c: '#FFD66B', dot: true, label: 'finest detail anyone could see' }];
      const Kk = K.plotKey(g, items);
      const P = g.Plot({ xmin: 1640, xmax: 1960, ymin: -2.3, ymax: 1.1, pad: { t: Kk.t }, yticks: [-2, -1, 0, 1], yfmt: umFmt, xlabel: 'year', xfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(HISTORY.map(q => [q[0], lg(q[1])]), 'rgba(255,214,107,.5)', 1.5); HISTORY.forEach(([yr, r, t], i) => { P.dot(yr, lg(r), 4.5, '#FFD66B'); P.tag(yr, lg(r), t, '#EAF1FF', yr > 1900 ? 'right' : 'left', i % 2 ? 10 : -9); }); });
      Kk.draw(P);
      return;
    }
    if (p.setup === 'theory') {
      if (p.tspec === 'root') {
        const O2 = optics(p), items = [{ c: '#FFD66B', label: 'time to divide, from the count' }, { c: 'rgba(255,214,107,.25)', box: true, label: 'give or take' }, { c: 'rgba(111,224,160,.8)', label: 'the time it truly takes', dash: [4, 3] }];
        const Kk = K.plotKey(g, items);
        const pts = [], band = [], T = cycleHours(p.tempR), truth = (1 - PHASE_FRAC.I) * T;
        for (let n = 1; n <= 12; n++) { const F = fieldsOf(n, O2.field), R = rootCount({ cells: S.cells || rootCells(p.seed) }, F, O2.field), E = rootEstimate(R.tally, R.N, p.tempR), f = R.N ? 1 - R.tally.I / R.N : 0, se = R.N ? Math.sqrt(f * (1 - f) / R.N) * T : 0; pts.push([R.N, E.mitosis]); band.push([R.N, E.mitosis - 2 * se, E.mitosis + 2 * se]); }
        const xmax = pts[pts.length - 1][0] * 1.05;
        const P = g.Plot({ xmin: 0, xmax, ymin: 0, ymax: truth * 2.2, pad: { t: Kk.t }, xlabel: 'cells counted', ylabel: 'hours', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(1) }).frame();
        P.clip(() => {
          const ctx = g.ctx; ctx.save(); ctx.fillStyle = 'rgba(255,214,107,.18)'; ctx.beginPath(); band.forEach((q, i) => { const X = P.X(q[0]), Y = P.Y(q[2]); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); for (let i = band.length - 1; i >= 0; i--) ctx.lineTo(P.X(band[i][0]), P.Y(band[i][1])); ctx.closePath(); ctx.fill(); ctx.restore();
          P.line([[0, truth], [xmax, truth]], 'rgba(111,224,160,.8)', 1.6, [4, 3]); P.line(pts, '#FFD66B', 2); const cur = pts[clamp(Math.round(p.fields), 1, 12) - 1]; P.dot(cur[0], cur[1], 5.5, '#FFD66B');
        });
        Kk.draw(P);
        return;
      }
      const items = [{ c: '#9FE0A0', box: true, label: 'cell length' }];
      const Kk = K.plotKey(g, items);
      const sizes = [['onion skin', 250], ['Elodea leaf', 80], ['cheek', 60], ['root tip', 22], ['red blood', 7.5], ['yeast', 5], ['bacterium', 2]];
      const P = g.Plot({ xmin: -0.6, xmax: sizes.length - 0.4, ymin: 0, ymax: 2.6, pad: { t: Kk.t }, xticks: sizes.map((_, i) => i), yticks: [0, 1, 2], xfmt: v => (sizes[Math.round(v)] || [''])[0], yfmt: umFmt }).frame();
      sizes.forEach(([n, s], i) => { P.bar(i, lg(s), 0.3, 0, n === 'Elodea leaf' || n === 'onion skin' || n === 'root tip' ? '#9FE0A0' : n === 'cheek' || n === 'red blood' ? '#8FB4FF' : '#FFD66B'); });
      Kk.draw(P);
      return;
    }
    if (p.setup === 'living') {
      const k = p.lspec;
      if (k === 'yeast') {
        const items = [{ c: '#9FE0A0', label: 'growth rate, per hour' }, { c: '#FFD66B', dot: true, label: 'this warmth' }];
        const Kk = K.plotKey(g, items);
        const pts = []; for (let T = 0; T <= 50; T += 0.5) pts.push([T, yeastRate(T, p.sugar)]);
        const P = g.Plot({ xmin: 0, xmax: 60, ymin: 0, ymax: 0.55, pad: { t: Kk.t }, xlabel: '°C', ylabel: 'per hour', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(2) }).frame();
        P.clip(() => { P.line(pts, '#9FE0A0', 2.2); P.dot(p.temp, yeastRate(p.temp, p.sugar), 5.5, '#FFD66B'); if (p.temp >= 50) P.tag(p.temp, 0.02, 'dies', '#FF8A80', 'right', -6); });
        Kk.draw(P);
        return;
      }
      if (k === 'salt') {
        const items = [{ c: '#62C8FF', label: 'water leaving the drop, µg per min' }, { c: '#FFD66B', dot: true, label: 'this air' }];
        const Kk = K.plotKey(g, items);
        const pts = []; for (let h = 10; h <= 95; h += 1) pts.push([h, evapRate(0.56, h, p.temp) * 60e6]);
        const P = g.Plot({ xmin: 10, xmax: 95, ymin: -8, ymax: 30, pad: { t: Kk.t }, xlabel: 'humidity, %', ylabel: 'µg/min', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
        P.clip(() => { P.hline(0, 'rgba(201,212,234,.5)'); P.vline(75.3, 'rgba(255,138,128,.7)', [4, 3]); P.line(pts, '#62C8FF', 2.2); P.dot(p.rh, evapRate(0.56, p.rh, p.temp) * 60e6, 5.5, '#FFD66B'); });
        P.tag(75.3, 26, 'brine stops drying', '#FF8A80', 'left', 0);
        Kk.draw(P);
        return;
      }
      // mean squared distance against time: a straight line is a random walk
      const D1 = diffusion(1, p.temp), D3 = diffusion(3, p.temp), ms = msdOf(S);
      const items = [{ c: '#FFD66B', dot: true, label: 'measured, from the tracks' }, { c: 'rgba(111,224,160,.8)', label: '1 µm specks, worked out', dash: [4, 3] }, { c: 'rgba(98,200,255,.8)', label: '3 µm specks, worked out', dash: [4, 3] }];
      const Kk = K.plotKey(g, items);
      const tmax = Math.max(5, ...ms.map(q => q[0])), ymax = Math.max(4 * D1 * tmax, ...ms.map(q => q[1])) * 1.1;
      const P = g.Plot({ xmin: 0, xmax: tmax, ymin: 0, ymax, pad: { t: Kk.t }, xlabel: 'seconds', ylabel: 'distance squared, µm²', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line([[0, 0], [tmax, 4 * D1 * tmax]], 'rgba(111,224,160,.8)', 1.6, [4, 3]); P.line([[0, 0], [tmax, 4 * D3 * tmax]], 'rgba(98,200,255,.8)', 1.6, [4, 3]); ms.forEach(q => P.dot(q[0], q[1], 4, '#FFD66B')); });
      Kk.draw(P);
      return;
    }
    if (p.setup === 'unicellular') {
      if (p.org === 'euglena' || p.org === 'chlamy') {
        const items = [{ c: '#9FE0A0', label: 'share in the lit half' }];
        const Kk = K.plotKey(g, items);
        const H = S.photo || [], tmax = Math.max(20, S.t);
        const P = g.Plot({ xmin: Math.max(0, tmax - 60), xmax: tmax, ymin: 0, ymax: 1, pad: { t: Kk.t }, xlabel: 'seconds', ylabel: 'share', xfmt: v => v.toFixed(0), yfmt: v => (v * 100).toFixed(0) + '%' }).frame();
        P.clip(() => { P.hline(0.5, 'rgba(201,212,234,.4)', [4, 3]); P.line(H, '#9FE0A0', 2.2); });
        Kk.draw(P);
        return;
      }
      const items = [{ c: '#EAF1FF', label: 'how acid a food bubble is (pH)' }, { c: '#FFD66B', dot: true, label: 'the vacuoles in this cell' }];
      const Kk = K.plotKey(g, items);
      const pts = []; for (let a = 0; a <= FV_LIFE; a += 10) pts.push([a / 60, fvPH(a)]);
      const P = g.Plot({ xmin: 0, xmax: 25, ymin: 2.5, ymax: 7.5, pad: { t: Kk.t }, xlabel: 'minutes since it was swallowed', ylabel: 'pH', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      const ctx = g.ctx; ctx.save();
      for (let v = 2.5; v < 7.5; v += 0.1) { ctx.fillStyle = RXmix(congoCol(v + 0.05), 0.22); ctx.fillRect(P.X(0), P.Y(v + 0.1), P.X(25) - P.X(0), P.Y(v) - P.Y(v + 0.1) + 1); }
      ctx.restore();
      P.clip(() => { P.line(pts, '#EAF1FF', 2); (S.main && S.main.fv || []).forEach(v => P.dot(v.age / 60, v.pH, 4.5, congoCol(v.pH))); });
      P.tag(24.5, 5.4, 'Congo red: red', '#FF8A80', 'right', 0); P.tag(24.5, 2.9, 'blue below pH 3', '#8FB4FF', 'right', 0);
      Kk.draw(P);
      return;
    }
    if (p.setup === 'multicellular' && p.colony === 'leaf') {
      const L4 = [['skin cell', 18], ['palisade', 67], ['spongy', 20], ['guard cell', 11]], items = [{ c: '#9FE0A0', box: true, label: 'how tall one cell is' }], Kk = K.plotKey(g, items), P = g.Plot({ xmin: -0.6, xmax: 3.6, ymin: 0, ymax: 80, pad: { t: Kk.t }, xticks: [0, 1, 2, 3], xfmt: v => (L4[Math.round(v)] || [''])[0], yfmt: v => v.toFixed(0), ylabel: 'µm' }).frame();
      L4.forEach(([, h], i) => { P.bar(i, h, 0.3, 0, i === 1 || i === 2 ? '#6FCB6A' : '#BFDDB8'); P.tag(i, h, String(h), '#DCE6F6', 'center', -8); }); Kk.draw(P); return;
    }
    if (p.setup === 'multicellular') {
      const items = [{ c: '#FFD66B', dot: true, label: 'share of cells that can make offspring' }];
      const Kk = K.plotKey(g, items);
      const keys = Object.keys(COLONY);
      const P = g.Plot({ xmin: -0.2, xmax: 3.6, ymin: -0.05, ymax: 1.1, pad: { t: Kk.t }, xticks: [0, 1, 2, 3], xfmt: logFmt, yfmt: v => (v * 100).toFixed(0) + '%', xlabel: 'cells in the colony', ylabel: 'share' }).frame();
      P.clip(() => { P.line(keys.map(k => [lg(COLONY[k].N), COLONY[k].germ]), 'rgba(255,214,107,.5)', 1.5); keys.forEach(k => { const on = k === p.colony; P.dot(lg(COLONY[k].N), COLONY[k].germ, on ? 6 : 4, on ? '#FFD66B' : '#AFC0D8'); P.tag(lg(COLONY[k].N), COLONY[k].germ, COLONY[k].name, on ? '#FFD66B' : '#AFC0D8', k === 'volvox' ? 'right' : 'center', -10); }); });
      Kk.draw(P);
      return;
    }
    // scale: detail seen against magnification — flat past 1000 × NA
    const items = [{ c: '#62C8FF', label: 'finest detail seen, this objective' }, { c: '#FFD66B', dot: true, label: 'now' }, { c: 'rgba(111,224,160,.25)', box: true, label: 'power worth using' }];
    const Kk = K.plotKey(g, items);
    const P = g.Plot({ xmin: 1, xmax: 4.3, ymin: -0.7, ymax: 1.3, pad: { t: Kk.t }, xticks: [1, 2, 3, 4], yticks: [-0.5, 0, 1], xfmt: logFmt, yfmt: umFmt, xlabel: 'total magnification, ×', ylabel: 'finest detail' }).frame();
    const pts = []; for (let x = 1; x <= 4.3; x += 0.02) { const Mx = Math.pow(10, x); pts.push([x, lg(Math.max(O.r, EYE_RES / Mx * 1.5))]); }
    P.clip(() => { const ctx = g.ctx; ctx.save(); ctx.fillStyle = 'rgba(111,224,160,.14)'; ctx.fillRect(P.X(lg(O.useful[0])), P.Y(1.3), P.X(lg(O.useful[1])) - P.X(lg(O.useful[0])), P.Y(-0.7) - P.Y(1.3)); ctx.restore(); P.line(pts, '#62C8FF', 2.2); P.dot(lg(O.M), lg(Math.max(O.r, EYE_RES / O.M * 1.5)), 6, '#FFD66B'); });
    if (O.empty) P.tag(lg(O.M), lg(O.r), 'empty', '#FFB35C', 'center', -12);
    Kk.draw(P);
  }
  function msdOf(S) {
    const tr = S.dyn.filter(it => it.track && it.track.length > 3 && it.kind === 'particle' && it.d < 2.5);
    const out = [];
    for (let lag = 1; lag <= 12; lag++) {
      let s = 0, n = 0;
      tr.forEach(it => { const T = it.track; for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const d = T[j][0] - T[i][0]; if (Math.abs(d - lag * DT_TRACK) > DT_TRACK / 2) continue; s += (T[j][1] - T[i][1]) ** 2 + (T[j][2] - T[i][2]) ** 2; n++; break; } });
      if (n > 10) out.push([lag * DT_TRACK, s / n]);
    }
    return out;
  }
  function congoCol(pH) { const f = clamp((5.2 - pH) / 2.2, 0, 1); const a = [210, 54, 46], b = [59, 63, 168]; return 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * f)).join(',') + ')'; }
  const RXmix = (c, a) => c.replace('rgb(', 'rgba(').replace(')', ',' + a + ')');

  /* ============================================================
     READOUTS, THE EQUATION
     ============================================================ */
  function scopeReadouts(O, p) {
    return [
      { label: 'Magnification', value: Math.round(O.M) + '×', flag: O.empty ? 'warn' : '', hint: p.obj + '× objective, ' + p.eye + '× eyepiece' + (p.zoom > 1 ? ', ' + p.zoom + '× zoom' : '') },
      { label: 'Finest detail', value: fmtUm(O.r), flag: 'accent', hint: O.noOil ? 'much blur from the missing oil' : 'smaller things blur' },
      { label: 'Field of view', value: fmtUm(O.field), hint: 'how wide the round view is' }
    ];
  }
  function readouts(S) {
    const p = S.p, O = shown(p), hide = '?';
    if (p.setup === 'hooke') {
      const F = opticsOf(p), out = [
        { label: 'Instrument', value: p.instr === 'hooke' ? 'Hooke' : p.instr === 'leeu' ? 'Leeuwenhoek' : 'today', hint: p.instr === 'modern' ? p.obj + '× objective' : INSTR[p.instr].name },
        { label: 'Magnification', value: Math.round(F.M) + '×', hint: p.instr === 'leeu' ? 'one tiny bead of glass' : p.instr === 'hooke' ? 'about, with two lenses' : 'objective × eyepiece' },
        { label: 'Finest detail', value: fmtUm(F.r), flag: 'accent', hint: p.instr === 'hooke' ? 'an estimate' : p.instr === 'leeu' ? 'his best lens, measured in 1981' : 'smaller things blur' }
      ];
      if (p.hspec === 'cork' && p.countLine) { const C = corkCountView(S, O); out.push({ label: 'Length of the line', value: fmtUm(C.len) }, { label: 'My count', value: p.guess ? String(p.guess) : '—', hint: settled(S) ? 'the line crosses ' + C.n.toFixed(0) : 'then check it' }, { label: 'Cells in an inch', value: settled(S) ? fmtN(C.perInch) : hide, flag: 'accent', hint: settled(S) ? 'Hooke counted 1,080' : 'count first' }); }
      if (p.hspec !== 'cork') SEE[p.hspec].forEach(q => { const v = seenAs(q[1], F.r); out.push({ label: q[0].replace(/^./, c => c.toUpperCase()), value: p.check ? { yes: 'clear', dot: 'a speck', no: 'not seen' }[v[0]] : hide, hint: fmtUm(q[1]) + (p.check ? '' : ' across') }); });
      return out;
    }
    if (p.setup === 'theory') {
      if (p.tspec === 'root') {
        const R = rootOf(S), E = rootEstimate(R.tally, R.N, p.tempR), Q = tapScore(S), k = p.mark, h = v => k ? v : hide;
        return [
          { label: 'Cells in view', value: String(Q.cells), hint: 'in the round view' },
          { label: 'Cell theory', value: CLAIMS.filter(q => q[1](S._claims || {})).length + ' of 3', hint: 'claims you have shown' },
          { label: 'You ringed', value: String(Q.n), hint: k ? Q.right + ' right, of ' + Q.all + ' in view' : 'tap cells that are dividing' },
          { label: 'Dividing', value: h((E.mi * 100).toFixed(1)), unit: k ? '%' : '', flag: 'accent', hint: k ? 'of all the cells counted' : 'check your rings first' },
          { label: 'Whole cycle', value: E.T.toFixed(0), unit: 'h', hint: 'one cell to two, at ' + p.tempR + ' °C' },
          { label: 'The division itself', value: h(E.mitosis.toFixed(1)), unit: k ? 'h' : '', flag: 'accent', hint: k ? 'the same share of the cycle' : '' }
        ];
      }
      return scopeReadouts(O, p).slice(0, 1).concat([{ label: 'Cell theory', value: CLAIMS.filter(q => q[1](S._claims || {})).length + ' of 3', hint: 'claims you have shown' }, { label: 'Wall', value: p.tspec === 'elodea' ? 'yes' : 'none', hint: p.tspec === 'elodea' ? 'plants have one' : 'animals never do' }, { label: 'Chloroplasts', value: p.tspec === 'elodea' ? 'many' : 'none', hint: p.tspec === 'elodea' ? 'green: they make food' : 'animals eat' }, { label: 'Dye', value: p.tspec === 'cheek' ? 'methylene blue' : 'none', hint: p.tspec === 'cheek' ? 'the nucleus takes it up' : 'its green is its own' }]);
    }
    if (p.setup === 'living') {
      const V = { rows: testedRows(S) }, L = S.live, mu = yeastRate(p.temp, L ? sugarLeft(S) : p.sugar), t = { label: 'Time passed', value: S.ts < 3600 ? (S.ts / 60).toFixed(1) : (S.ts / 3600).toFixed(1), unit: S.ts < 3600 ? 'min' : 'h', hint: p.lapse > 1 ? p.lapse + ' times faster than life' : 'real time' };
      const more = p.lspec === 'yeast' ? [{ label: 'Doubling time', value: !(S.ob && S.ob.tst[1]) ? '?' : mu > 0 && L.yeastN > L.dead ? mu < 0.05 ? 'stopped' : (Math.LN2 / mu).toFixed(1) : p.sugar > 0 && yeastRate(p.temp, p.sugar) > 0 && L.yeastN > L.dead ? 'stopped' : 'never', unit: S.ob && S.ob.tst[1] && mu >= 0.05 && L.yeastN > L.dead ? 'h' : '', hint: p.sugar > 0 && mu < 0.05 ? 'no sugar left' : 'at ' + p.temp + ' °C' }] : p.lspec === 'salt' ? [{ label: 'Water left', value: (S.salt.water * 1e6).toFixed(0), unit: 'µg', hint: 'of 88' }] : [{ label: 'Wanders in 1 s', value: Math.sqrt(4 * diffusion(1, p.temp)).toFixed(2), unit: 'µm', hint: 'warmer water, further' }];
      return V.rows.map(q => ({ label: q[0].replace(/^./, c => c.toUpperCase()), value: q[1], flag: q[1] === 'yes' ? 'accent' : '', hint: q[2] })).concat(t, more);
    }
    if (p.setup === 'unicellular') {
      const P = PROTIST[p.org], v = P.v / (VISC[p.visc] || 1), T = cvPeriod(p.org, p.salt), m = S.main, eats = p.org === 'paramecium' || p.org === 'amoeba';
      return [
        { label: 'Pump empties every', value: isFinite(T) ? T.toFixed(T < 20 ? 1 : 0) : 'never', unit: isFinite(T) ? 's' : '', flag: isFinite(T) ? 'accent' : 'crit', hint: isFinite(T) ? 'bailing out the water that leaks in' : 'no water leaks in' },
        { label: 'Salt in the water', value: p.salt.toFixed(2), unit: '%', hint: osmOf(p.salt) < C_IN ? 'less salty than the cell' : 'saltier than the cell' },
        { label: 'Volume of the cell', value: String(Math.round(100 - (S.shrink || 0) * 100)), unit: '%', flag: S.shrink > 0.03 ? 'crit' : '', hint: S.shrink > 0.03 ? 'water has left it (shown sped up)' : 'as it started' },
        { label: 'Food', value: eats ? String(m && m.fv ? m.fv.length : 0) + ' vacuoles' : 'makes its own', hint: eats ? (p.food ? 'yeast stained red' : 'unfed') : 'with chloroplasts, from light' }
      ];
    }
    if (p.setup === 'multicellular') {
      if (p.colony === 'leaf') return scopeReadouts(O, p).concat([{ label: 'Leaf thickness', value: '0.21', unit: 'mm' }, told1(S) ? { label: 'Kinds of cell', value: '6', hint: 'skin, guard, palisade, spongy, and two kinds of pipe' } : { label: 'Kinds of cell', value: '?', hint: 'lift the layers and look' }]);
      const C = COLONY[p.colony], vs = sinkSpeed(p.colony), sunk = S.sunk || 0, sank = p.divide || told1(S);
      return [
        { label: 'Cells', value: fmtN(C.N), hint: C.shape },
        hush(S) || (p.split || C.N < 2) && !told1(S) ? { label: 'Can reproduce', value: '?', hint: p.split ? 'tap a cell and see' : 'you decide' } : { label: 'Can reproduce', value: C.germ >= 1 ? 'all' : C.germ >= 0.5 ? 'half' : '16', flag: C.germ < 1 ? 'accent' : '', hint: C.germ < 1 ? 'the rest only swim' : 'every cell can start a colony' },
        { label: 'Swims', value: p.divide ? '0' : String(C.swim), unit: 'µm/s', flag: p.divide ? 'crit' : '', hint: p.divide ? 'no flagella while it divides' : 'about' },
        { label: p.divide ? 'Sinks' : 'Would sink', value: sank ? vs.toFixed(C.R > 20 ? 0 : 1) : '?', unit: sank ? 'µm/s' : '', flag: p.divide ? 'crit' : '', hint: p.divide ? 'dividing cells lose their tails' : 'if it stopped swimming' },
        { label: 'In 1 hour', value: sank ? (vs * 3600 / 1e4).toFixed(vs > 20 ? 0 : 1) : '?', unit: sank ? 'cm' : '', hint: sank ? 'down into the dark' : 'try it first' },
        { label: 'Sunk so far', value: sunk.toFixed(0), unit: 'µm', flag: sunk > 20 ? 'crit' : '', hint: p.divide ? 'and still sinking' : 'swimming keeps it up' }
      ];
    }
    const Th = THING[p.sspec] || THING.micrometer, dv = 100 / p.obj, ask = !!MEASURE[p.sspec];
    return scopeReadouts(O, p).slice(0, 2).concat(!ask ? [] : [
      { label: 'One division is', value: fmtUm(dv), hint: 'of the scale in the eyepiece' }].concat(ask ? [{ label: 'My count', value: p.guess ? String(p.guess) : '—', unit: p.guess ? 'divisions' : '', hint: p.check ? '' : 'then check it' }] : []).concat([
      { label: Th[0].split(',')[0].replace(/^./, c => c.toUpperCase()), value: ask && !settled(S) ? hide : fmtUm(Th[1]), flag: Th[1] < O.r ? 'crit' : 'accent', hint: ask && p.check && Th[1] < O.r ? 'too fine for this lens' : ask && !settled(S) ? 'measure it' : Th[1] < O.r ? 'too fine for this lens' : (Th[1] / dv).toFixed(1) + ' divisions' },
      { label: 'Useful up to', value: Math.round(O.useful[1]) + '×', flag: O.empty ? 'warn' : '', hint: O.empty ? 'past that, bigger but no sharper' : 'then the picture only grows' }
    ]));
  }
  function equation(S) {
    const p = S.p, E = L.E, O = shown(p), told_ = told(p);
    if (p.setup === 'hooke' && p.instr === 'leeu') return E.v('M') + ' ' + E.op('=') + ' ' + E.frac('250 mm', E.v('f')) + ' ' + E.op('=') + ' ' + E.frac('250 mm', E.n(0.93, 'mm')) + ' ' + E.op('≈') + ' ' + E.n(270, '×') + '  (a glass bead of a lens, about 1.2 mm across)';
    if (p.setup === 'hooke' && p.hspec === 'cork') { if (!told_) return E.v('cells in an inch') + ' ' + E.op('=') + ' ' + E.frac('cells you count', 'length of the line') + ' × 25.4 mm'; const C = corkCountView(S, O); return E.v('N') + E.sub('inch') + ' ' + E.op('=') + ' ' + E.frac(E.n(Math.round(C.n), 'cells'), E.n(C.len.toFixed(0), 'µm')) + ' × 25 400 ' + E.op('=') + ' ' + E.n(fmtN(C.perInch), '') + '   ·   ' + E.v('N') + E.sub('cubic inch') + ' ' + E.op('=') + ' ' + E.v('N') + E.sub('inch') + '³ ' + E.op('=') + ' ' + E.n((C.perCu / 1e9).toFixed(2), 'billion'); }
    if (p.setup === 'theory' && p.tspec === 'root') { if (!told_) return E.v('time to divide') + ' ' + E.op('=') + ' ' + E.frac('cells dividing', 'cells counted') + ' × ' + E.v('whole cycle'); const R = rootOf(S), E2 = rootEstimate(R.tally, R.N, p.tempR); return E.v('t') + E.sub('mitosis') + ' ' + E.op('=') + ' ' + E.frac(E.v('n') + E.sub('dividing'), E.v('N')) + ' × ' + E.v('T') + E.sub('cycle') + ' ' + E.op('=') + ' ' + E.frac(E.n(R.N - R.tally.I, ''), E.n(R.N, '')) + ' × ' + E.n(E2.T.toFixed(0), 'h') + ' ' + E.op('=') + ' ' + E.n(E2.mitosis.toFixed(2), 'h'); }
    if (p.setup === 'living' && (p.lspec === 'pollen' || p.lspec === 'rock')) { const w = Math.sqrt(4 * diffusion(1, p.temp)); return E.v('distance wandered') + ' ' + E.op('=') + ' ' + E.n(w.toFixed(2), 'µm') + ' × √' + E.v('seconds') + '   ·   at ' + E.n(p.temp, '°C') + ': 4 times as long, twice as far'; }
    if (p.setup === 'living' && p.lspec === 'yeast') { const mu = yeastRate(p.temp, p.sugar); return E.v('N') + ' ' + E.op('=') + ' ' + E.v('N') + E.sub('0') + ' × 2' + '<sup>' + E.v('t') + '/' + E.v('T') + '<sub>d</sub></sup>  ' + E.op('·') + '  ' + E.v('T') + E.sub('d') + ' ' + E.op('=') + ' ' + E.n(mu > 0 ? (Math.LN2 / mu).toFixed(2) : '∞', 'h') + ' at ' + E.n(p.temp, '°C') + ', ' + E.n(p.sugar, 'g/L') + ' sugar'; }
    if (p.setup === 'living') return E.v('m') + E.sub('salt') + ' ' + E.op('=') + ' 0.359 × ' + E.v('m') + E.sub('water lost') + '   ·   drying stops when the air is damper than the brine (75 %)';
    if (p.setup === 'unicellular') { const T = cvPeriod(p.org, p.salt), P = PROTIST[p.org]; return E.v('T') + E.sub('vacuole') + ' ' + E.op('=') + ' ' + E.frac(E.v('T') + E.sub('pond') + ' (' + E.v('C') + E.sub('in') + ' − ' + E.v('C') + E.sub('pond') + ')', E.v('C') + E.sub('in') + ' − ' + E.v('C') + E.sub('out')) + ' ' + E.op('=') + ' ' + E.frac(E.n(P.cvT0, 's') + ' × (64 − 5)', '64 − ' + E.n(osmOf(p.salt).toFixed(0), '')) + ' ' + E.op('=') + ' ' + (isFinite(T) ? E.n(T.toFixed(1), 's') : 'never: no water leaks in'); }
    if (p.setup === 'multicellular' && p.colony !== 'leaf') { const C = COLONY[p.colony]; return E.v('sinking speed') + ' ' + E.op('=') + ' ' + E.n(sinkSpeed(p.colony).toFixed(1), 'µm/s') + ' for a ball ' + E.n(2 * C.R, 'µm') + ' wide   ·   more cells, faster sinking'; }
    return E.v('d') + ' ' + E.op('=') + ' ' + E.frac('1.22 ' + E.v('λ'), E.v('NA') + E.sub('obj') + ' + ' + E.v('NA') + E.sub('cond')) + ' ' + E.op('=') + ' ' + E.frac('1.22 × ' + E.n(O.lam.toFixed(3), 'µm'), E.n(O.NAo.toFixed(2), '') + ' + ' + E.n(O.NAc.toFixed(2), '')) + ' ' + E.op('=') + ' ' + E.n(O.r < 1 ? (O.r * 1000).toFixed(0) : O.r.toFixed(2), O.r < 1 ? 'nm' : 'µm');
  }
  const EQ_NOTE = S => {
    const p = S.p;
    if (p.setup === 'hooke') return p.instr === 'leeu' ? 'A single bead of glass: the smaller the bead, the shorter its focal length and the more it magnifies. Leeuwenhoek ground and blew beads so small that his best lens magnified about 270 times — enough to see bacteria in 1683, a detail Hooke’s compound microscope could not show.' : 'Hooke looked at a thin slice of cork and saw little boxes, "much like a Honey-comb", and called them cells. He counted about 60 along an eighteenth of an inch — 1,080 an inch — and cubed that for a cubic inch: 1,259,712,000.';
    if (p.setup === 'theory') return p.tspec === 'root' ? 'If the cells of a root tip are spread evenly through their cycle, the share caught in a phase is the share of time spent in it. Count enough of them and the estimate settles: the ± shrinks as one over the square root of the number counted.' : 'Schleiden (1838) found every plant made of cells; Schwann (1839) found animals made of cells too, each with a nucleus. Virchow (1855) added the third part: every cell comes from a cell.';
    if (p.setup === 'living') return p.lspec === 'yeast' ? 'A living thing takes in energy and uses it to grow, to make more of itself and to keep itself in order. Yeast does all of it: it ferments sugar, buds, and keeps methylene blue out of its working cells.' : p.lspec === 'salt' ? 'A crystal grows because the water it sits in is leaving: salt must come out of the brine and settle on what is already solid. Nothing in it feeds, and in damp air it goes back into solution.' : 'Molecules of water, moving faster the warmer it is, strike a small speck unevenly from every side. It wanders, the square of its distance growing in step with time — whether it came from a flower or a rock.';
    if (p.setup === 'unicellular') return 'Pond water holds fewer dissolved particles than the cell, so water leaks in all the time; the contractile vacuole collects it and pumps it out. Salt in the water makes the difference smaller, the leak slower. The numbers count dissolved particles: 64 inside the cell, 5 in pond water. Past about 0.19 % salt the leak turns round and the cell shrinks.';
    if (p.setup === 'multicellular') return 'A cell that divides draws in its flagella. A small colony can stop swimming for a while; a big one sinks fast, so Volvox keeps swimmer cells that never divide and a few big cells that only divide.';
    return 'Light cannot show detail much finer than about half its wavelength. The objective’s NA sets the limit; the eyepiece and the camera only make the image bigger. Past about 1000 × NA the image grows without anything new to show.';
  };

  /* ============================================================
     DRAGGING — the eyepiece view moves the slide, the knobs work
     ============================================================ */
  const OBJS = [4, 10, 40, 100];
  /* a ring that slides along a straight rail in the scene: how far e.x, e.y is along it, 0…1 */
  const along = (S, e, a, b) => { const A = g3().at(S, a), B = g3().at(S, b), dx = B.x - A.x, dy = B.y - A.y, l = dx * dx + dy * dy; return l > 4 ? clamp(((e.x - A.x) * dx + (e.y - A.y) * dy) / l, 0, 1) : null; };
  function onDrag(S, e) {
    const p = S.p, v = S._view; if (!v) return; const id = e.id, set = (k, x, lo, hi, d) => { if (x != null) p[k] = +clamp(x, lo, hi).toFixed(d); };
    if (id === 'view') {
      // drag the image and it follows the hand: the slide moves the other way when the image is turned round
      const k = v.O.field / (2 * v.Ly.R), sx = v.O.invert ? -1 : 1;
      p.sx = clamp(p.sx - e.dx * k * sx, -2500, 2500); p.sy = clamp(p.sy + e.dy * k * sx, -2500, 2500); p.follow = false;
    } else if (id === 'focus') { const a = Math.atan2(v.Ly.cy - e.y, e.x - v.Ly.cx); set('focus', clamp(a / 0.9, -1, 1) * 120, -120, 120, 0); if (Math.abs(p.focus) < 3) p.focus = 0; }
    else if (id.indexOf('row-') === 0) { if (e.phase === 'start' && S.ob) S.ob.tst[+id.slice(4)] = 1; }
    else if (id === 'line') { p.check = false; set('line', Math.abs(e.x - v.Ly.cx) / v.Ly.R, 0.1, 0.95, 2); }
    else if (id === 'iris') p.cond = +clamp(p.cond + e.dx * 0.006, 0.02, 0.9).toFixed(3);
    else if (id === 'turret') { if (e.phase === 'start') { p.obj = OBJS[(OBJS.indexOf(+p.obj) + 1) % OBJS.length]; p.lamp = +lampFor(p).toFixed(2); } }
    else if (id.indexOf('pick-') === 0) { if (e.phase === 'start') p.instr = id.slice(5); }
    else if (id === 'check') { if (e.phase === 'start') { S.nag = 0; if (p.setup === 'theory') { if (!p.mark && !tapScore(S).n) S.nag = 1; else p.mark = !p.mark; } else if (!p.check && !p.guess && (p.setup === 'scale' || p.hspec === 'cork')) S.nag = 1; else p.check = !p.check; } }
    else if (id.indexOf('cell-') === 0) { if (e.phase === 'start') { const j = +id.slice(5), i = S.dyn.filter(d => d.kind === 'chlamy' || d.kind === 'gonidium')[j]; if (i && !S.grow[j]) { S.grow[j] = { t: 0, germ: !i.soma }; i.v0 = 0; } } }
    else if (id === 'divide') { if (e.phase === 'start') p.divide = !p.divide; }
    else if (id === 'mb') { if (e.phase === 'start') p.mb = !p.mb; }
    else if (id === 'temp') p.temp = Math.round(clamp((S._td = (e.phase === 'start' || S._td == null ? p.temp : S._td) + (e.dx - e.dy) * 0.25), 4, 60));
    else if (id === 'cyc') { p.run = false; set('cyc', along(S, e, [-0.9, 0, -1.02], [0.9, 0, -1.02]), 0, 1, 3); }
    else if (id === 'salt') { const u = along(S, e, ...[0.30, 0.84].map(k => PIP[0].map((q, i) => q + (PIP[1][i] - q) * k + (p.org === 'amoeba' ? [0.05, 0, 0.12][i] : 0)))); if (u != null) set('salt', u * 0.5, 0, 0.5, 2); }
    else if (id === 'cut') p.cut = clamp(p.cut + (p.setup === 'multicellular' ? (p.colony === 'leaf' ? -e.dy * 0.006 : (e.dy * 0.6 - e.dx * 0.8) * 0.005) : p.tspec === 'cheek' && p.setup === 'theory' ? -e.dy * 0.006 : (e.dx - e.dy) * 0.006), 0, 1);
  }
  function onPointer(S, x, y, down, type) {                          // a tap on the root tip rings the cell under it, or unrings it
    const p = S.p, v = S._view; if (!v || p.setup !== 'theory' || p.tspec !== 'root' || !S.cells) return false;
    if (type === 'pointerdown') S._pd = [x, y]; if (type !== 'pointerup' || !S._pd || Math.hypot(x - S._pd[0], y - S._pd[1]) > 5 || Math.hypot(x - v.Ly.cx, y - v.Ly.cy) > v.Ly.R - 6) return false;
    const s = v.O.invert ? -1 : 1, X = p.sx + (x - v.Ly.cx) / v.pxPerUm * s, Y = p.sy - (y - v.Ly.cy) / v.pxPerUm * s; let b = -1, bd = 1e9; S.cells.forEach((c, i) => { const d = Math.hypot(c.cx - X, c.cy - Y); if (d < bd) { bd = d; b = i; } }); if (b >= 0 && bd < 22) { if (S.ringed[b]) delete S.ringed[b]; else S.ringed[b] = 1; } return false;
  }

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const R_ = true;
  const whenScope = S => scopeIs(S);
  const stageFree = S => !((S.p.setup === 'unicellular' || (S.p.setup === 'multicellular' && S.p.colony !== 'leaf')) && S.p.follow);
  L.register({
    id: 'g6b-microscope',
    grade: 6, unit: '6B', topics: ['B1'],
    subject: 'biology',
    name: 'The Microscope — Discovering Cells',
    chapter: 'Cells, Bodies and Senses',
    exams: ['NGSS MS-LS1-1', 'NGSS Science and Engineering Practice 3: planning and carrying out investigations', 'CAST'],
    weight: 'Cells',
    is3D: true,
    autoplay: true,
    bloom: false,
    stageHint: 'Drag the gold rings · drag the round view to move the slide',
    lede: 'A microscope on a bench, and what its eyepiece shows — worked out from the optics, not painted. Look at <b>Hooke’s cork</b> and <b>Leeuwenhoek’s animalcules</b> through their own instruments. ' +
      'Count the cells of an onion root tip caught <b>dividing</b>. Decide what is <b>alive</b>: yeast, pollen, rock dust, salt. Watch <b>one cell</b> swim, eat and bail out water, and <b>many cells</b> share the work. ' +
      'Then find how <b>small</b> light can see — and where more magnification stops showing more.',

    params: DEALT,
    presets: [
      { name: 'Hooke’s cork, 1665: count the cells', params: preset({ instr: 'hooke', hspec: 'cork', near: 4 }) },
      { name: 'Leeuwenhoek’s animalcules in pepper water', params: preset({ instr: 'leeu', hspec: 'pepper' }) },
      { name: 'Leeuwenhoek’s bacteria from teeth, 1683', params: preset({ instr: 'leeu', hspec: 'plaque' }) },
      { name: 'The same scrapings, Hooke’s microscope', params: preset({ instr: 'hooke', hspec: 'plaque' }) },
      { name: 'An onion root tip: count the dividing cells', params: preset({ setup: 'theory', obj: 100, cond: 0.6 }) },
      { name: 'The same onion, grown warmer', params: preset({ setup: 'theory', obj: 100, cond: 0.6, tempR: 30, fields: 8 }) },
      { name: 'Elodea: a living plant cell', params: preset({ setup: 'theory', tspec: 'elodea', obj: 40, cond: 0.35 }) },
      { name: 'Cheek cells: an animal cell, stained', params: preset({ setup: 'theory', tspec: 'cheek', obj: 40, cond: 0.45, cut: 0.4 }) },
      { name: 'Yeast in warm sugar water, ten hours a minute', params: preset({ setup: 'living', lspec: 'yeast', obj: 100, cond: 0.6, temp: 30, lapse: 600 }) },
      { name: 'Boiled yeast, with blue dye', params: preset({ setup: 'living', lspec: 'yeast', obj: 100, cond: 0.6, temp: 30, boil: true, mb: true, lapse: 600 }) },
      { name: 'Brown’s pollen specks, 1827', params: preset({ setup: 'living', lspec: 'pollen', obj: 40, cond: 0.3, lapse: 1 }) },
      { name: 'Brown’s rock dust, 1828', params: preset({ setup: 'living', lspec: 'rock', obj: 40, cond: 0.3, lapse: 1, boil: true }) },
      { name: 'Salt drying on a slide', params: preset({ setup: 'living', lspec: 'salt', obj: 10, cond: 0.18, lapse: 60 }) },
      { name: 'Paramecium fed on red-stained yeast', params: preset({ setup: 'unicellular', obj: 40, cond: 0.4 }) },
      { name: 'Paramecium in salty water', params: preset({ setup: 'unicellular', obj: 40, cond: 0.4, salt: 0.15 }) },
      { name: 'Euglena swims to the light', params: preset({ setup: 'unicellular', org: 'euglena', obj: 10, cond: 0.18, light: 'dim', follow: false }) },
      { name: 'Amoeba creeping', params: preset({ setup: 'unicellular', org: 'amoeba', obj: 40, cond: 0.4, visc: 'water' }) },
      { name: 'Volvox: two kinds of cell', params: preset({ setup: 'multicellular', obj: 10, cond: 0.18 }) },
      { name: 'Gonium: 16 cells. Does it sink too?', params: preset({ setup: 'multicellular', colony: 'gonium', obj: 40, cond: 0.4 }) },
      { name: 'Gonium broken apart', params: preset({ setup: 'multicellular', colony: 'gonium', obj: 40, cond: 0.4, split: true }) },
      { name: 'A leaf: tissues of different cells', params: preset({ setup: 'multicellular', colony: 'leaf', obj: 40, cond: 0.4, cut: 0.04 }) },
      { name: 'Measure a tiny ruler', params: preset({ setup: 'scale', sspec: 'micrometer', grat: true }) },
      { name: 'A newspaper e, turned round', params: preset({ setup: 'scale', sspec: 'letter', obj: 4, cond: 0.06, grat: true }) },
      { name: 'Measure a red blood cell', params: preset({ setup: 'scale', sspec: 'blood', obj: 100, cond: 0.9, grat: true, zoom: 4 }) },
      { name: 'Measure a yoghurt bacterium', params: preset({ setup: 'scale', sspec: 'bacteria', obj: 100, cond: 0.9, grat: true, zoom: 8 }) },
      { name: 'Pleurosigma through the 100× lens', params: preset({ setup: 'scale', sspec: 'diatoms', obj: 100, cond: 0.9, zoom: 4, sx: 200 }) },
      { name: 'Pleurosigma at 10×, zoomed 16×', params: preset({ setup: 'scale', sspec: 'diatoms', obj: 10, cond: 0.2, zoom: 16, sx: 200 }) },
      { name: 'The 100× lens without its oil', params: preset({ setup: 'scale', sspec: 'blood', obj: 100, cond: 0.9, oil: false }) },
      { name: 'A drop of viruses', params: preset({ setup: 'scale', sspec: 'virus', obj: 100, cond: 0.9 }) }
    ],

    controls: [
      { group: 'Set-up', items: [
        { key: 'setup', type: 'select', label: 'Investigation', restructure: true, rebuild: true, options: SETUPS } ] },
      { group: 'The instrument', when: is('hooke'), items: [
        { key: 'instr', type: 'select', label: 'Look through', rebuild: true, options: [{ value: 'hooke', label: 'Hooke’s microscope, 1665' }, { value: 'leeu', label: 'Leeuwenhoek’s lens, 1670s' }, { value: 'modern', label: 'A school microscope today' }] },
        { key: 'hspec', type: 'select', label: 'Specimen', restructure: R_, rebuild: true, options: [{ value: 'cork', label: 'A thin slice of cork' }, { value: 'pepper', label: 'Pepper water, a few days old' }, { value: 'plaque', label: 'Scrapings from between the teeth' }] },
        { key: 'countLine', type: 'toggle', label: 'Count along a line, as Hooke did', display: true, when: S => S.p.hspec === 'cork' },
        { key: 'near', label: 'Look closer', min: 1, max: 8, step: 1, unit: '×', restructure: false },
        { key: 'guess', label: 'My count', min: 0, max: 120, step: 1, when: S => S.p.hspec === 'cork' && S.p.countLine },
        { key: 'check', type: 'toggle', label: 'Check it', when: S => S.p.hspec !== 'cork' || S.p.countLine },
        { key: 'line', label: 'Length of the line', min: 0.1, max: 0.95, step: 0.01, when: S => S.p.hspec === 'cork' && S.p.countLine, fmt: v => Math.round(v * 100) + ' % of the field' } ] },
      { group: 'The specimen', when: is('theory'), items: [
        { key: 'tspec', type: 'select', label: 'Slide', restructure: R_, rebuild: true, options: [{ value: 'root', label: 'Onion root tip' }, { value: 'elodea', label: 'Elodea leaf (a plant)' }, { value: 'cheek', label: 'Cheek cells (an animal)' }] },
        { key: 'run', type: 'toggle', label: 'Let the cell divide by itself', display: true, when: S => S.p.tspec === 'root' },
        { key: 'cyc', label: 'Moment of the division', min: 0, max: 1, step: 0.01, display: true, when: S => S.p.tspec === 'root' && !S.p.run, fmt: v => stageAt(v)[1] },
        { key: 'cut', label: 'Cut the cell open', min: 0, max: 1, step: 0.01, display: true, when: S => S.p.tspec !== 'root', fmt: v => Math.round(v * 100) + ' %' },
        { key: 'orcein', type: 'toggle', label: 'Dyed red, to show the threads', display: true, when: S => S.p.tspec === 'root' },
        { key: 'tempR', label: 'The onion grew at', min: 10, max: 30, step: 1, unit: '°C', when: S => S.p.tspec === 'root' },
        { key: 'fields', label: 'Fields counted', min: 1, max: 12, step: 1, when: S => S.p.tspec === 'root' && S.p.mark },
        { key: 'mark', type: 'toggle', label: 'Check my rings', when: S => S.p.tspec === 'root' } ] },
      { group: 'The specimen', when: is('living'), items: [
        { key: 'lspec', type: 'select', label: 'Put on the slide', restructure: R_, rebuild: true, options: [{ value: 'yeast', label: 'Yeast in sugar water' }, { value: 'pollen', label: 'Pollen in water (Brown, 1827)' }, { value: 'rock', label: 'Rock dust in water (Brown, 1828)' }, { value: 'salt', label: 'A drop of salty water' }] },
        { key: 'temp', label: 'Temperature', min: 4, max: 60, step: 1, unit: '°C' },
        { key: 'sugar', label: 'Sugar in the water', min: 0, max: 50, step: 1, unit: 'g/L', when: S => S.p.lspec === 'yeast' },
        { key: 'boil', type: 'toggle', label: 'Boil it first', restructure: R_, when: S => S.p.lspec !== 'salt' },
        { key: 'mb', type: 'toggle', label: 'Add blue dye', when: S => S.p.lspec === 'yeast' },
        { key: 'rh', label: 'Humidity of the room', min: 20, max: 95, step: 1, unit: '%', when: S => S.p.lspec === 'salt' },
        { key: 'lapse', type: 'select', label: 'Time-lapse', options: [{ value: 1, label: 'real time' }, { value: 10, label: '×10' }, { value: 60, label: '×60 (a minute a second)' }, { value: 600, label: '×600 (10 minutes a second)' }] } ] },
      { group: 'The organism', when: is('unicellular'), items: [
        { key: 'org', type: 'select', label: 'Watch', restructure: R_, rebuild: true, options: [{ value: 'paramecium', label: 'Paramecium' }, { value: 'euglena', label: 'Euglena' }, { value: 'amoeba', label: 'Amoeba' }, { value: 'chlamy', label: 'Chlamydomonas' }] },
        { key: 'salt', label: 'Salt in the water', min: 0, max: 0.5, step: 0.01, unit: '%', fmt: v => v.toFixed(2) },
        { key: 'food', type: 'toggle', label: 'Feed it yeast dyed red', restructure: R_, when: S => S.p.org === 'paramecium' || S.p.org === 'amoeba' },
        { key: 'light', type: 'select', label: 'Lamp at one side of the slide', when: S => S.p.org === 'euglena' || S.p.org === 'chlamy', options: [{ value: 'off', label: 'off' }, { value: 'dim', label: 'on, gentle' }, { value: 'bright', label: 'on, glaring' }] },
        { key: 'visc', type: 'select', label: 'Thicken the water', options: [{ value: 'water', label: 'plain water' }, { value: 'thin', label: 'thick water (8× slower)' }, { value: 'thick', label: 'very thick water (40× slower)' }] },
        { key: 'cut', label: 'Cut the model open', min: 0, max: 1, step: 0.01, display: true, fmt: v => Math.round(v * 100) + ' %' },
        { key: 'follow', type: 'toggle', label: 'Follow it with the stage', display: true, rebuild: true } ] },
      { group: 'The organism', when: is('multicellular'), items: [
        { key: 'colony', type: 'select', label: 'Watch', restructure: R_, rebuild: true, options: [{ value: 'chlamy', label: 'Chlamydomonas — 1 cell' }, { value: 'gonium', label: 'Gonium — 16' }, { value: 'pandorina', label: 'Pandorina — 16' }, { value: 'eudorina', label: 'Eudorina — 32' }, { value: 'pleodorina', label: 'Pleodorina — 128' }, { value: 'volvox', label: 'Volvox — about 2000' }, { value: 'leaf', label: 'A leaf — true tissues' }] },
        { key: 'divide', type: 'toggle', label: 'Every cell stops to divide', when: S => S.p.colony !== 'leaf' },
        { key: 'cut', label: 'Cut open, or lift apart', min: 0, max: 1, step: 0.01, display: true, when: S => !(S.p.split && S.p.colony !== 'leaf' && S.p.colony !== 'chlamy'), fmt: v => Math.round(v * 100) + ' %' },
        { key: 'split', type: 'toggle', label: 'Break the colony apart', restructure: R_, display: true, when: S => S.p.colony !== 'leaf' && S.p.colony !== 'chlamy' },
        { key: 'follow', type: 'toggle', label: 'Follow it with the stage', display: true, rebuild: true, when: S => S.p.colony !== 'leaf' } ] },
      { group: 'The slide', when: is('scale'), items: [
        { key: 'sspec', type: 'select', label: 'Slide', restructure: R_, rebuild: true, options: [{ value: 'micrometer', label: 'A tiny ruler' }, { value: 'letter', label: 'A letter e from a newspaper' }, { value: 'hair', label: 'Two hairs' }, { value: 'cheek', label: 'Cheek cells' }, { value: 'blood', label: 'A blood smear' }, { value: 'bacteria', label: 'Bacteria from yoghurt' }, { value: 'diatoms', label: 'Diatom test plate' }, { value: 'virus', label: 'A drop with viruses' }] },
        { key: 'guess', label: 'My count', min: 0, max: 100, step: 0.5, unit: 'divisions', when: S => MEASURE[S.p.sspec] },
        { key: 'check', type: 'toggle', label: 'Check my count', when: S => MEASURE[S.p.sspec] } ] },
      { group: 'The microscope', when: whenScope, items: [
        { key: 'obj', type: 'select', label: 'Objective', rebuild: true, options: [{ value: 4, label: '4×' }, { value: 10, label: '10×' }, { value: 40, label: '40×' }, { value: 100, label: '100×, with oil' }] },
        { key: 'eye', type: 'select', label: 'Eyepiece', when: is('scale'), options: [{ value: 10, label: '10×, field 18 mm' }, { value: 15, label: '15×, field 13 mm' }, { value: 20, label: '20×, field 10 mm' }] },
        { key: 'zoom', label: 'Camera zoom', min: 1, max: 16, step: 1, unit: '×', when: is('scale') },
        { key: 'cond', label: 'Width of the light cone (iris)', min: 0.02, max: 0.9, step: 0.01, unit: '', display: true, fmt: v => v.toFixed(2) },
        { key: 'filter', type: 'select', label: 'Filter over the lamp', when: is('scale'), options: [{ value: 'white', label: 'none (white, 550 nm)' }, { value: 'blue', label: 'blue, 450 nm' }, { value: 'green', label: 'green, 546 nm' }, { value: 'red', label: 'red, 650 nm' }] },
        { key: 'lamp', label: 'Lamp', min: 0, max: 1, step: 0.01, display: true, fmt: v => Math.round(v * 100) + ' %' },
        { key: 'oil', type: 'toggle', label: 'A drop of oil under the 100×', when: S => S.p.obj === 100 },
        { key: 'grat', type: 'toggle', label: 'Ruler in the eyepiece', display: true } ] },
      { group: 'Focus and stage', items: [
        { key: 'focus', label: 'Focus', min: -120, max: 120, step: 0.5, unit: 'µm', display: true, fmt: v => (v > 0 ? '+' : '') + v.toFixed(1) },
        { key: 'sx', label: 'Stage, left–right', min: -2500, max: 2500, step: 5, unit: 'µm', display: true, when: stageFree, fmt: v => v.toFixed(0) },
        { key: 'sy', label: 'Stage, back–front', min: -2500, max: 2500, step: 5, unit: 'µm', display: true, when: stageFree, fmt: v => v.toFixed(0) },
        { key: 'seed', label: 'Another slide', min: 1, max: 9, step: 1, restructure: R_, display: true, when: S => S.p.setup !== 'scale' || !['micrometer', 'diatoms', 'virus'].includes(S.p.sspec) } ] }
    ],

    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ hooke: 'What each instrument can show', theory: S.p.tspec === 'root' ? 'Cells counted in each phase' : 'Who showed that life is cells', living: S.p.lspec === 'yeast' ? 'Yeast cells over time' : S.p.lspec === 'salt' ? 'The drop drying, the cubes growing' : 'Five specks, wandering', unicellular: 'How often the vacuole empties', multicellular: S.p.colony === 'leaf' ? 'The layers of the leaf' : 'Swimming against sinking', scale: 'How small things are, and what can see them' })[S.p.setup], draw: plot1 },
      { title: S => ({ hooke: 'Three hundred years of seeing smaller', theory: S.p.tspec === 'root' ? 'The count settles as you count more' : 'How big cells are', living: S.p.lspec === 'yeast' ? 'Growth against temperature' : S.p.lspec === 'salt' ? 'Drying against humidity' : 'Wandering: the square of the distance grows with time', unicellular: S.p.org === 'euglena' || S.p.org === 'chlamy' ? 'Swimmers in the lit half' : 'A food vacuole digesting', multicellular: S.p.colony === 'leaf' ? 'Each kind of cell has its own size' : 'The more cells, the fewer that breed', scale: 'More magnification, and when it stops helping' })[S.p.setup], draw: plot2 }
    ],
    readouts,
    equation,
    eqNote: EQ_NOTE,
predict: typeof window !== 'undefined' && window.A3_6B ? Object.fromEntries(SETUPS.map(o => [o.value, { ask: S => (ask1(S) || {}).q || 'Look at the cork through the round view. What is it made of?', options: S => ((ask1(S) || {}).o || ['little boxes', 'solid wood']).map((label, v) => ({ v, label })), answer: S => (ask1(S) || { a: 0 }).a, done: S => ask1(S) ? told1(S) : (S.ob || {}).t > 4, about: S => askKey1(S.p), now: S => (ask1(S) || {}).now || '', why: S => { const w = (ask1(S) || {}).why || ''; return w && w[0].toUpperCase() + w.slice(1) + '.'; } }])) : null,
    plain: S => ({ hooke: 'what you see = how much the lens magnifies × how small a thing it can tell apart', theory: 'living things are made of cells, and every cell comes from a cell that was there before', living: 'alive = it feeds, grows, reacts and makes more of itself, all at once; moving alone is not enough', unicellular: 'one cell does every job itself: saltier water outside → less water leaks in → the pump works slower', multicellular: 'many cells can share the work: each kind does one job well, and cannot live alone', scale: 'the finest detail depends on the objective lens and its light, not on how far you zoom' })[S.p.setup],

    problems: [
      { source: 'Stretch · Hooke’s arithmetic', params: preset({ instr: 'hooke', hspec: 'cork', near: 4 }),
        q: 'Hooke counted about 60 cells in the eighteenth part of an inch. How many cells did he reckon are in a cubic inch of cork? Check it by counting along the gold line.',
        predict: { label: 'Cells in a cubic inch (billions)', unit: 'billion', tol: 0.12 },
        measure: S => { const O = instrOptics(S.p), C = corkCount({ cells: corkCells(S.p.seed) }, S.p.sx, corkRow(S.p.sy), O.field * 0.8); return C.perCu / 1e9; },
        working: '60 × 18 = 1,080 cells an inch; a square inch holds 1,080² = 1,166,400 and a cubic inch 1,080³ = 1,259,712,000: about <b>1.26</b> billion. The line in the lab counts the walls it crosses and gets the same figure to within a few per cent, because the model’s cells are 25.4 mm ÷ 1,080 = 23.5 µm across, as Hooke’s were.' },
      { source: 'Stretch · the limit of a lens', params: preset({ setup: 'scale', sspec: 'diatoms', obj: 40, cond: 0.52, sx: 200, zoom: 8 }),
        q: 'NA is a number for how wide a cone of light a lens takes in. This 40× lens has NA 0.65, the light below it is set to NA 0.52, and one wave of the light is 0.55 µm long. Finest detail = 1.22 × wavelength ÷ (the two NAs added). How fine is that? Can it show pores 0.65 µm apart?',
        predict: { label: 'Finest detail', unit: 'µm', tol: 0.05 },
        measure: S => optics(S.p).r,
        working: '1.22 × 0.55 ÷ (0.65 + 0.52) = <b>0.57 µm</b>. The pores, 0.65 µm apart, are just resolved — faintly. Close the iris to 0.2 and the finest detail grows to 0.79 µm: they vanish.' },
      { source: 'CAST pattern · counting to measure time', params: preset({ setup: 'theory', obj: 100, cond: 0.6, fields: 8 }),
        q: 'An onion root tip grown at 20 °C takes 20 hours to go through its cycle. If about 1 cell in 10 is dividing, how long does one division take? To check, ring the dividing cells and press “check my rings”: the lab then counts 8 views like this one.',
        predict: { label: 'One division', unit: 'h', tol: 0.2 },
        measure: S => { const O = optics(S.p), R = rootCount({ cells: rootCells(S.p.seed) }, fieldsOf(S.p.fields, O.field), O.field); return rootEstimate(R.tally, R.N, S.p.tempR).mitosis; },
        working: 'If the cells are spread evenly through the cycle, the share dividing is the share of time spent dividing: 1/10 × 20 h = <b>2 h</b>. The lab’s count of 8 views gives about that. No two counts come out quite the same.' },
      { source: 'CAST pattern · Brown’s motion', params: preset({ setup: 'living', lspec: 'pollen', obj: 40, cond: 0.3, lapse: 1, temp: 20 }),
        q: 'At 20 °C a 1 µm speck wanders about 1.3 µm in a second. How far does it wander, on average, in 4 seconds?',
        predict: { label: 'Distance in 4 s', unit: 'µm', tol: 0.08 },
        measure: S => Math.sqrt(4 * diffusion(1, S.p.temp) * 4),
        working: 'A random walk’s distance grows as the square root of time: 4 times as long, √4 = 2 times as far — <b>about 2.6 µm</b>. Each knock from the water sends it a new way, so it keeps losing ground.' },
      { source: 'Stretch · a cell bailing water', params: preset({ setup: 'unicellular', obj: 40, cond: 0.4 }),
        q: 'Water leaks into a Paramecium faster the more its salt strength differs from the water’s. Inside the cell the strength is 64. In pond water, strength 5, its pump empties every 10 s. A little salt raises the water to strength 37. How often will the pump empty now? Then drag the brine to 0.10 % and see.',
        predict: { label: 'Time between emptyings', unit: 's', tol: 0.08 },
        measure: () => cvPeriod('paramecium', 0.1),
        working: 'Water leaks in in proportion to the difference: 64 − 5 = 59 before, 64 − 37 = 27 now. The leak is 27/59 as fast, so the pump takes 59/27 as long: 10 × 59/27 ≈ <b>22 s</b>.' },
      { source: 'CAST pattern · why Volvox keeps swimmers', params: preset({ setup: 'multicellular', obj: 10, cond: 0.18 }),
        q: 'If every cell of a Volvox colony stopped swimming, the colony would sink about 190 µm every second. How far would it sink in one hour (3,600 seconds)? 10,000 µm make 1 cm.',
        predict: { label: 'Distance sunk in an hour', unit: 'cm', tol: 0.06 },
        measure: S => sinkSpeed('volvox') * 3600 / 1e4,
        working: '190 × 3,600 = 684,000 µm, and 684,000 ÷ 10,000 = <b>68 cm</b>. That is far below the sunlit water it lives in. So its swimming cells never divide, and a few big cells do all the dividing.' },
      { source: 'CAST pattern · empty magnification', params: preset({ setup: 'scale', sspec: 'diatoms', obj: 10, cond: 0.2, zoom: 4, sx: 200 }),
        q: 'A 10×/0.25 objective, a 10× eyepiece and a camera zooming 16×: what is the total magnification? A lens marked 0.25 is useful up to 1000 × 0.25. Is this more? Then set the camera zoom and see.',
        predict: { label: 'Total magnification', unit: '×', tol: 0.01 },
        measure: S => optics(Object.assign({}, S.p, { zoom: 16 })).M,
        working: '10 × 10 × 16 = <b>1600×</b>. Useful stops at 1000 × 0.25 = 250×. Everything above is empty: the image is bigger, the blur bigger with it, and Pleurosigma’s pores never appear.' }
    ],

    walkthrough: [
      { title: 'Were Hooke’s cells alive?', ask: 'Hooke called the little boxes in cork "cells". Were they alive when he saw them?', reveal: 'No. Cork is bark: the cells died and only their walls remain — empty boxes full of air. Hooke saw the walls that living cells had built, and named the whole thing after a monk’s small room.', params: preset({ instr: 'hooke', hspec: 'cork', near: 4 }) },
      { title: 'One lens against three', ask: 'Leeuwenhoek used one tiny lens, Hooke two or three. Whose instrument showed smaller things?', reveal: 'Leeuwenhoek’s: about 270× with detail to 1.35 µm, against Hooke’s 50× and a few micrometres. More lenses meant more colour fringes and blur in 1665. Only his lens saw bacteria. The two round views show the same scrapings through each.', params: preset({ instr: 'leeu', hspec: 'plaque', both: true }) },
      { title: 'How many are dividing?', ask: 'In a root tip, how many cells are dividing when you look: most of them, or only a few? Why?', reveal: 'Only a few, because a cell spends most of its cycle — about 90 % — growing and copying its DNA between divisions. The share caught dividing is the share of time spent dividing.', params: preset({ setup: 'theory', obj: 100, cond: 0.6 }) },
      { title: 'Does jiggling mean alive?', ask: 'Pollen specks jiggle in water. Does that prove they are alive?', reveal: 'No — Brown thought so for a moment in 1827, then found that dust of glass and rock jiggles just the same, and boiling changes nothing. Water molecules push small things about. Living things are made of cells, take in energy, grow and reproduce.', params: preset({ setup: 'living', lspec: 'rock', obj: 40, cond: 0.3, lapse: 1, boil: true }) },
      { title: 'Does growing mean alive?', ask: 'Salt crystals grow on a drying slide. Why aren’t they alive?', reveal: 'They grow only because water leaves and salt must come out of the brine. They have no cells, take in no food, make no copies of themselves — and in damp air they shrink back into solution.', params: preset({ setup: 'living', lspec: 'salt', obj: 10, cond: 0.18, lapse: 60 }) },
      { title: 'A pump for water', ask: 'Why does a Paramecium need a pump that bails out water?', reveal: 'Pond water is far less salty than the inside of the cell, so water leaks in without stopping. Without its pump the cell would swell and burst. Add salt, and less water leaks in: the pump slows down.', params: preset({ setup: 'unicellular', obj: 40, cond: 0.4, salt: 0.1 }) },
      { title: 'Who does the dividing?', ask: 'Every cell of Gonium can start a new colony. Can every cell of Volvox?', reveal: 'No — only about 16 of its 2000. The rest only swim, and die with the colony. That division of labour is what makes Volvox truly many-celled, and it keeps the colony swimming while its big cells divide.', params: preset({ setup: 'multicellular', obj: 10, cond: 0.18, quiet: true }) },
      { title: 'Does bigger mean sharper?', ask: 'Zoom the camera until a diatom fills the screen at 10×. Do its pores appear?', reveal: 'No. A 10× lens shows nothing finer than about 1.5 µm, and the pores are 0.65 µm apart. Zooming only makes the blur bigger. A better objective lens takes in a wider cone of light, and then the pores appear.', params: preset({ setup: 'scale', sspec: 'diatoms', obj: 10, cond: 0.2, zoom: 16, sx: 200 }) }
    ],

    quiz: [
      { q: 'Which statement is part of the cell theory?', options: ['All cells are the same size', 'Only animals are made of cells', 'All cells come from other cells', 'Cells form from non-living matter'], answer: 2, why: 'Schleiden and Schwann: all living things are made of cells; Virchow: every cell comes from a cell.' },
      { q: 'A 40× objective with a 10× eyepiece gives a total magnification of', options: ['50×', '400×', '4000×', '40×'], answer: 1, why: 'Magnifications multiply: 40 × 10 = 400.' },
      { q: 'Switching from the 10× to the 40× objective, the field of view', options: ['stays the same', 'gets 4 times wider', 'gets 16 times narrower in width', 'gets 4 times narrower'], answer: 3, why: 'A lens that magnifies 4 times more shows a circle 4 times narrower: 1.8 mm becomes 0.45 mm.' },
      { q: 'Moving the slide to the left under a microscope with two lenses makes the image move', options: ['to the right', 'to the left', 'up', 'not at all'], answer: 0, why: 'The image is turned round (rotated 180°), so it moves the opposite way.' },
      { q: 'Which is the best evidence that yeast is alive?', options: ['It jiggles in water', 'It buds into new cells while using sugar', 'It is small', 'It is round'], answer: 1, why: 'Growth and reproduction powered by food are signs of life; jiggling is only water pushing small things about.' },
      { q: 'A Paramecium placed in slightly salty water will', options: ['empty its water pump more often', 'burst', 'stop swimming', 'empty its water pump less often'], answer: 3, why: 'Less water leaks in when the outside is saltier, so the pump fills more slowly.' },
      { q: 'Volvox is multicellular rather than just a colony because', options: ['it is green', 'it swims', 'its cells are specialised and cannot live alone', 'it is round'], answer: 2, why: 'Most of its cells only swim and cannot reproduce: a division of labour.' },
      { q: 'Why can no light microscope show a virus 100 nm across?', options: ['It is smaller than about half a wavelength of light', 'Viruses are transparent to electrons', 'Lenses cannot magnify 1000×', 'The virus moves too fast'], answer: 0, why: 'Light cannot show anything finer than about 0.2 µm, and this virus is half that.' }
    ],

    notes: '<p><b>The microscope’s numbers.</b> Magnification multiplies: objective × eyepiece. The field of view is the eyepiece’s field stop divided by the objective (18 mm ÷ 40 = 0.45 mm). The finest detail is set by the objective’s <b>numerical aperture</b>, NA: d = 1.22λ ÷ (NA objective + NA condenser), about 0.2 µm at best. Past about 1000 × NA more magnification is <b>empty</b>: bigger, not sharper.</p>' +
      '<p><b>Discovering cells.</b> Hooke (1665) saw the walls of dead cork cells and named them cells. Leeuwenhoek (1670s), with single lenses up to about 270×, saw living single-celled organisms and, in 1683, bacteria. Schleiden (1838) and Schwann (1839) found every plant and animal made of cells; Virchow (1855): every cell comes from a cell.</p>' +
      '<p><b>Alive or not.</b> Living things are made of cells, take in and use energy, grow, reproduce and keep their insides in order. Movement alone proves nothing: small specks of anything jiggle in water (Brownian motion), and crystals grow as water evaporates.</p>' +
      '<p><b>One cell, many cells.</b> A single-celled organism does every job itself — Paramecium swims with cilia, digests food in vacuoles, bails water with contractile vacuoles. In Volvox most cells only swim and a few only reproduce: specialisation is what many-celled life is built on.</p>' +
      '<p><b>The trap.</b> “More magnification always shows more.” It does not: the objective’s NA sets what can be seen, and magnification beyond about 1000 × NA only enlarges the blur.</p>'
  });

  L.models = L.models || {};
  L.models['g6b-microscope'] = { headline: S => headerOf(S, shown(S.p)), asked: ask1, optics, instrOptics, corkCells, corkCount, rootCells, rootCount, rootEstimate, fieldsOf, cycleHours, PHASE_FRAC, diffusion, viscosity, yeastRate, yeastDeath, evapRate, cvPeriod, osmOf, fvPH, sinkSpeed, COLONY, PROTIST, OBJ, HOOKE, BASE: () => preset({}) };
})(window.InsightLab);
