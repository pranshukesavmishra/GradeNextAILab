/* ============================================================
   GRADE 6 · UNIT A · SYSTEMS AND SUBSYSTEMS
   6A-2  The Draining Tank — Building, Testing and Revising a Model
   (A3 Models of systems)

   A clear column drains through a sharp-edged hole into a tray. The
   apparatus obeys Torricelli with everything a real hole adds: the jet
   narrows to 61 % of the hole (the vena contracta), the discharge
   coefficient drifts with the Reynolds number, surface tension holds the
   last of the water, the surface evaporates; a tap fills it and a leak
   halfway up can drain it too:
       A·dh/dt = Q_tap − Cd·a·√(2g(h − h_σ)) − Q_leak − E·A
   An ultrasonic sensor reads the level as a real one does — in whole
   millimetres, with noise. The student's models are separate and simpler,
   and they are only ever judged against what the sensor reads.
   Five set-ups, one apparatus:
     why      — the town's tower loses its pump: a model answers first (A3.1)
     diagram  — a stock-and-flow diagram whose valves are the apparatus (A3.2)
     scale    — a 1:2, 1:4 or 1:10 copy beside the column (A3.3)
     leaves   — switch effects in and out of the model (A3.4)
     revise   — fit, read the residuals, revise, test on new data (A3.5)
   Registration, the model and the fits never touch the page (they run in a
   bare VM for the tests); only the drawing uses GL3, the apparatus of a3-g6a.js and KITMS.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, E, Camera } = L;
  const kit = () => window.KITMS;

  /* ---------------- water, and a real hole ---------------- */
  const G = 9.81, RHO = 998, NU = 1.0e-6, SIGMA = 0.0728;   // water at 20 °C
  const EVAP = 2e-3 / 86400;                                 // m/s: about 2 mm a day off still water indoors
  const CV = 0.98;                                           // velocity coefficient of a sharp edge
  const COL = { r: 0.05, H: 0.60, zo: 0.01, leakZ: 0.30, leakD: 0.002 };   // 10 cm bore, 60 cm tall, hole 1 cm up
  const ALL = { vena: true, visc: true, tension: true, evap: true };        // the apparatus has every effect

  /* the discharge coefficient of a sharp-edged hole: the vena contracta alone gives 0.61; at
     low Reynolds numbers it first rises (the contraction weakens) and then falls (viscosity
     wins) — the shape of Lienhard & Lienhard's curve */
  function cdOf(Re, fx) {
    if (!fx.vena) return 1;
    if (!fx.visc) return 0.61;
    const pk = 0.61 + 0.10 * Math.exp(-Math.pow((Math.log10(Math.max(Re, 1)) - 2.6) / 0.55, 2));
    return pk * Re / (Re + 25);
  }
  /* flow through a hole of diameter d with `head` of water over its centre. Surface tension
     holds back the head the jet's own curvature needs (2σ/d as pressure); below it, no jet. */
  function hole(head, d, fx) {
    const a = Math.PI * d * d / 4, hs = fx.tension ? 2 * SIGMA / (RHO * G * d) : 0, he = head - hs;
    if (he <= 0 || d <= 0) return { Q: 0, v: 0, Cd: 0, Re: 0, hs };
    const v0 = Math.sqrt(2 * G * he), Re = v0 * d / NU, Cd = cdOf(Re, fx);
    return { Q: Cd * a * v0, v: CV * v0, Cd, Re, hs };
  }
  /* a column: s is how many times smaller than the bench column it is */
  function vessel(s, dmm, h0) {
    const V = { s, r: COL.r / s, H: COL.H / s, zo: COL.zo / s, d: dmm / 1000 / s, leakZ: COL.leakZ / s, leakD: COL.leakD / s };
    V.A = Math.PI * V.r * V.r;
    V.h = clamp(h0, 0, V.H); V.h0 = V.h; V.head0 = V.h - V.zo; V.t = 0; V.caught = 0; V.leaked = 0;
    V.half = null; V.stall = null; V.q = { qin: 0, dr: { Q: 0, v: 0 }, lk: { Q: 0, v: 0 }, ev: 0 };
    return V;
  }
  function flowsOf(V, h, fx, fl, Qin) {
    const dr = fl.drain ? hole(h - V.zo, V.d, fx) : { Q: 0, v: 0, Cd: 0, Re: 0, hs: 0 };
    const lk = fl.leak ? hole(h - V.leakZ, V.leakD, fx) : { Q: 0, v: 0, Cd: 0, Re: 0, hs: 0 };
    const ev = fl.evap && fx.evap ? EVAP * V.A : 0;
    const qin = fl.tap ? Qin : 0;
    return { qin, dr, lk, ev, dhdt: (qin - dr.Q - lk.Q - ev) / V.A };
  }
  const OPEN = { tap: true, drain: true, leak: false, evap: true };
  /* advance a column by dt seconds (midpoint steps of at most 10 ms), recording when its head
     falls to half and when its jet stops. A jet stops being a jet — it breaks into drips — once it
     leaves slower than about 5 cm/s (scaled by √size for a copy, so the rule is the same at every
     scale); in the viscous last millimetres the flow would otherwise fade forever */
  const V_JET = 0.05;
  function advance(V, dt, fx, fl, Qin) {
    const n = Math.max(1, Math.ceil(dt / 0.01)), h1 = dt / n;
    for (let i = 0; i < n; i++) {
      const a = flowsOf(V, V.h, fx, fl, Qin);
      const b = flowsOf(V, clamp(V.h + a.dhdt * h1 / 2, 0, V.H), fx, fl, Qin);
      V.h = clamp(V.h + b.dhdt * h1, 0, V.H);
      V.caught += b.dr.Q * h1; V.leaked += b.lk.Q * h1;
      V.t += h1;
      if (V.half == null && V.h - V.zo <= V.head0 / 2) V.half = V.t;
      if (V.stall == null && b.qin === 0 && fl.drain && b.dr.v < V_JET / Math.sqrt(V.s)) V.stall = V.t;
    }
    V.q = flowsOf(V, V.h, fx, fl, Qin);
    return V;
  }
  /* run a column to a condition, headless — the problems, the landscapes and the digital models */
  function runTo(s, dmm, h0, fx, fl, Qin, tmax, stop) {
    const V = vessel(s, dmm, h0);
    while (V.t < tmax) { advance(V, 0.25, fx, fl, Qin); if (stop && stop(V)) break; }
    return V;
  }
  const drainTime = (dmm, h0, fx, s) => runTo(s || 1, dmm, h0, fx, { tap: false, drain: true, leak: false, evap: true }, 0, 4000, V => V.stall != null).stall;
  const halfTime = (dmm, h0, fx, s) => runTo(s || 1, dmm, h0, fx, { tap: false, drain: true, leak: false, evap: true }, 0, 4000, V => V.half != null || V.stall != null).half;
  /* the level at which a tap and the hole balance, cm on the column's scale */
  function steadyLevel(dmm, Qin, fx) {
    const V = vessel(1, dmm, 0.3);
    let lo = V.zo, hi = 5;
    for (let k = 0; k < 80; k++) { const m = (lo + hi) / 2; if (hole(m - V.zo, V.d, fx).Q < Qin) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }

  /* ---------------- the ultrasonic sensor: whole millimetres, a little noise ---------------- */
  function rnd(S) { S.seed = (S.seed * 16807) % 2147483647; return (S.seed - 1) / 2147483646; }
  function gauss(S) { let u = 0; for (let i = 0; i < 6; i++) u += rnd(S); return (u - 3) * Math.SQRT2; }
  const SAMPLE = 0.5;                                          // s between readings
  function reading(S, h) { return Math.round((h + 0.0008 * gauss(S)) * 1000) / 1000; }

  /* ---------------- the student's three digital models, fitted by least squares ----------------
     y is the head over the hole. constant: y = a − b·t   proportional: y = a·e^(−k·t)
     square root: √y = √a − c·t  — each fitted where it is a straight line, as a student would */
  const FAMILY = {
    const: { name: 'Constant outflow', law: 'the level falls by the same amount every second' },
    prop: { name: 'Outflow ∝ level', law: 'the deeper the water, the faster it leaves' },
    sqrt: { name: 'Outflow ∝ √level', law: 'the outflow grows with the square root of the depth' }
  };
  function ols(xs, ys) {
    const n = xs.length; if (n < 2) return null;
    let sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (let i = 0; i < n; i++) { sx += xs[i]; sy += ys[i]; sxx += xs[i] * xs[i]; sxy += xs[i] * ys[i]; }
    const den = n * sxx - sx * sx; if (Math.abs(den) < 1e-12) return null;
    const b = (n * sxy - sx * sy) / den;
    return { b, a: (sy - b * sx) / n };
  }
  function fit(fam, data, zo) {
    const pts = data.map(d => ({ t: d.t, y: d.h - zo })).filter(q => q.y > 0.004);
    if (pts.length < 6) return null;
    const ts = pts.map(q => q.t);
    let F = null;
    if (fam === 'const') { const r = ols(ts, pts.map(q => q.y)); if (r) F = { a: r.a, k: -r.b, pred: t => Math.max(0, r.a + r.b * t), dy: (y, q) => q - (-r.b), empty: -r.b > 0 ? r.a / -r.b : Infinity }; }
    if (fam === 'prop') { const r = ols(ts, pts.map(q => Math.log(q.y))); if (r) { const a = Math.exp(r.a), k = -r.b; F = { a, k, pred: t => a * Math.exp(-k * t), dy: (y, q) => q - k * y, empty: Infinity }; } }
    if (fam === 'sqrt') { const r = ols(ts, pts.map(q => Math.sqrt(q.y))); if (r) { const c = -r.b; F = { a: r.a * r.a, k: c, pred: t => { const u = r.a - c * t; return u > 0 ? u * u : 0; }, dy: (y, q) => q - 2 * c * Math.sqrt(Math.max(0, y)), empty: c > 0 ? r.a / c : Infinity }; } }
    if (!F) return null;
    // residuals, and whether their signs change as noise does or run in long stretches as a wrong shape does
    let ss = 0, runs = 1, prev = 0;
    pts.forEach((q, i) => { const e = q.y - F.pred(q.t); ss += e * e; const sg = Math.sign(e); if (i && sg && prev && sg !== prev) runs++; if (sg) prev = sg; });
    F.rms = Math.sqrt(ss / pts.length); F.n = pts.length; F.runs = runs;
    F.random = runs >= 0.5 * (pts.length / 2 + 1);
    F.fam = fam;
    return F;
  }
  /* a fitted model run forward with a tap it never saw: dy/dt = q/A − (its own outflow) */
  function predictWith(F, y0, qA, T) {
    const out = []; let y = y0, t = 0;
    const dt = 0.1;
    while (t <= T + 1e-9) {
      out.push([t, y]);
      const k1 = F.dy(y, qA), k2 = F.dy(Math.max(0, y + k1 * dt / 2), qA);
      y = Math.max(0, y + k2 * dt); t += dt;
    }
    return out;
  }

  /* ---------------- the town's water tower (why) ----------------
     A 12 m steel tank holding 10 m of water, 1131 m³, feeding a town by gravity. The pump that
     fills it fails at 18:00. The town's use follows the evening; the mains also leak — about an
     eighth of what the town uses, day and night — which a first model leaves out. */
  const TOWER = { r: 6, H: 10 };
  const TOWER_V = Math.PI * TOWER.r * TOWER.r * TOWER.H;
  const PROFILE = [0.50, 0.40, 0.35, 0.35, 0.40, 0.60, 1.00, 1.40, 1.30, 1.10, 1.00, 1.00,
                   1.05, 1.00, 0.95, 0.95, 1.05, 1.25, 1.45, 1.55, 1.45, 1.25, 0.95, 0.70];
  const PMEAN = PROFILE.reduce((a, b) => a + b, 0) / 24;
  const LITRES_PP = 150;                                     // litres per person per day
  const LEAKAGE = 0.12;                                      // of the town's mean use, lost from the mains
  function useFactor(hour) { const h = ((hour % 24) + 24) % 24, i = Math.floor(h), f = h - i; return (PROFILE[i] * (1 - f) + PROFILE[(i + 1) % 24] * f) / PMEAN; }
  const meanUse = p => p.pop * LITRES_PP / 1000 / 24;        // m³/h
  function townUse(tH, p) { return meanUse(p) * useFactor(18 + tH) * (p.saving && tH >= 3 ? 0.75 : 1); }
  /* the real town: people use a little more than the textbook 150 L (3.5 %), their use wanders
     hour to hour, and the mains leak — so even a model with the leaks in it is minutes out */
  function realUse(tH, p) { return townUse(tH, p) * 1.035 * (1 + 0.06 * Math.sin(tH * 2.1 + 1.3) + 0.03 * Math.sin(tH * 5.3 + 0.4)) + LEAKAGE * meanUse(p); }
  function modelUse(tH, p) { return townUse(tH, p) + (p.leakModel ? LEAKAGE * meanUse(p) : 0); }
  /* the model: a stock and one flow, stepped a minute at a time — every step counted */
  function towerModel(p) {
    let V = TOWER_V, t = 0, steps = 0, dry = null;
    const pts = [[0, V]], dt = 1 / 60;
    while (t < 16) {
      V -= modelUse(t, p) * dt; t += dt; steps++;
      if (Math.abs(t * 12 - Math.round(t * 12)) < 1e-6) pts.push([t, Math.max(0, V)]);
      if (V <= 0) { dry = t; pts.push([t, 0]); break; }
    }
    return { pts, dry, steps };
  }
  function modelOf(S) {                                       // the tower model, redone whenever what it contains changes
    const p = S.p, key = [p.pop, p.saving, p.leakModel].join('|');
    if (!S.tm || S.tm.key !== key) { S.tm = towerModel(p); S.tm.key = key; }
    return S.tm;
  }
  const clockOf = tH => { const m = Math.round((18 + tH) * 60) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  const TW_RATE = 0.35;                                      // hours of the town's evening per real second

  /* ---------------- set-ups ---------------- */
  const SETUPS = [
    { value: 'why', label: 'Why build a model?', teaches: ['A3.1'] },
    { value: 'diagram', label: 'Diagram, flowchart, equation', teaches: ['A3.2'] },
    { value: 'scale', label: 'Physical and digital models', teaches: ['A3.3'] },
    { value: 'leaves', label: 'What a model leaves out', teaches: ['A3.4'] },
    { value: 'revise', label: 'Build, test and revise', teaches: ['A3.5'] }
  ];
  const is = v => S => S.p.setup === v;
  const among = (...v) => S => v.includes(S.p.setup);
  const bench = S => S.p.setup !== 'why';
  const BASE = {
    setup: 'why', h0: 50, dmm: 6, qin: 1.0,
    tap: true, drain: true, leak: false, evap: true,
    model: 4,
    vena: true, visc: true, tension: true, mEvap: true,
    fam: 'const', validate: false, qv: 2.0, resid: true,
    pop: 20000, saving: false, leakModel: false, guess: 6
  };
  function preset(o) { return Object.assign({}, BASE, o); }

  /* the apparatus's valves for this set-up: the diagram sets them; elsewhere the tap only runs
     for the validation run */
  function valves(p) {
    if (p.setup === 'diagram') return { tap: p.tap, drain: p.drain, leak: p.leak, evap: p.evap };
    if (p.setup === 'revise' && p.validate) return { tap: true, drain: true, leak: false, evap: true };
    return { tap: false, drain: true, leak: false, evap: true };
  }
  const qinOf = p => (p.setup === 'revise' && p.validate ? p.qv : p.setup === 'diagram' ? p.qin : 0) / 60000;   // L/min → m³/s
  const fxModel = p => ({ vena: p.vena, visc: p.visc, tension: p.tension, evap: p.mEvap });

  /* ---------------- the digital models the set-ups compare against ---------------- */
  function leavesModel(S) {                                   // the student's model with its chosen effects
    const p = S.p, key = [p.dmm, p.h0, p.vena, p.visc, p.tension, p.mEvap].join('|');
    if (S.lm && S.lm.key === key) return S.lm;
    const fx = fxModel(p), V = vessel(1, p.dmm, p.h0 / 100), pts = [[0, V.h]];
    while (V.t < 1500 && V.stall == null) { advance(V, 0.5, fx, { tap: false, drain: true, leak: false, evap: true }, 0); pts.push([V.t, V.h]); }
    S.lm = { key, pts, stall: V.stall };
    return S.lm;
  }
  function effects(S) {                                       // how much each effect moves the drain time, alone
    const p = S.p, key = p.dmm + '|' + p.h0;
    if (S.fxd && S.fxd.key === key) return S.fxd;
    const t0 = drainTime(p.dmm, p.h0 / 100, ALL);
    const rows = [['vena', 'the jet narrows to 61 % of the hole'], ['visc', 'viscosity shifts Cd with speed'],
                  ['tension', 'surface tension holds the last few mm'], ['evap', 'evaporation off the surface']].map(([k, what]) => {
      const t = drainTime(p.dmm, p.h0 / 100, Object.assign({}, ALL, { [k]: false }));
      return { k, what, dt: (t - t0) / t0 * 100 };
    });
    S.fxd = { key, t0, rows };
    return S.fxd;
  }
  /* revise: the calibration run a student would have done first (tap off, from the same start),
     with the same sensor — so validation always has a fitted model to test */
  function calibration(S) {
    const p = S.p, key = p.dmm + '|' + p.h0;
    if (S.cal && S.cal.key === key) return S.cal;
    const T = { seed: 99991 }, V = vessel(1, p.dmm, p.h0 / 100), data = [];
    for (let t = 0; V.stall == null && t < 1500; t += SAMPLE) { data.push({ t: V.t, h: reading(T, V.h) }); advance(V, SAMPLE, ALL, { tap: false, drain: true, leak: false, evap: true }, 0); }
    S.cal = { key, data };
    return S.cal;
  }
  function fittedNow(S) {                                     // the fit, redone when the model or the data change
    const p = S.p, data = p.validate ? calibration(S).data : S.data, key = p.fam + '|' + p.validate + '|' + data.length + '|' + (S.cal ? S.cal.key : '');
    if (S._fit && S._fit.key === key) return S._fit.F;
    const F = fit(p.fam, data, COL.zo);
    S._fit = { key, F };
    return F;
  }
  /* drain time against start height, for the apparatus and each law (revise, plot 2) */
  function landscape(S) {
    const p = S.p, key = p.dmm;
    if (S.land && S.land.key === key) return S.land;
    const H0 = [0.06, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5];
    S.land = { key, pts: H0.map(h => [h - COL.zo, drainTime(p.dmm, h, ALL)]) };
    return S.land;
  }
  /* scale: half-times of every size of copy, measured on the apparatus (plot 2) */
  function scaleLand(S) {
    const p = S.p, key = p.dmm;
    if (S.sland && S.sland.key === key) return S.sland;
    S.sland = { key, pts: [1, 2, 4, 10].map(s => ({ s, L: COL.H / s, t: halfTime(p.dmm, 0.5 / s, ALL, s), ideal: halfTime(p.dmm, 0.5 / s, { vena: true }, s) })) };
    return S.sland;
  }

  /* ============================================================
     THE LAB
     ============================================================ */
  function setup(S) {
    const p = S.p;
    if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -1.44, phi: 0.17, dist: 2, target: [0, 0, 0.4], fov: 0.42 }); S.cam.minDist = 0.3; S.cam.maxDist = 12; S.camFor = p.setup; }
    S.tried = {}; S.pull = null; S.dg = null; S.cam2 = null;
    S.seed = 20260925; S.ta = 0;
    S.col = vessel(1, p.dmm, (p.setup === 'scale' ? 50 : p.h0) / 100);
    S.mini = p.setup === 'scale' ? vessel(p.model, p.dmm, 0.5 / p.model) : null;
    S.data = []; S.nextRead = 0; S.miniData = [];
    S._fit = null; S.flowHist = [];
    // the town's evening
    S.tw = { t: 0, V: TOWER_V, dry: null, hist: [[0, TOWER_V]], next: 0.05 };
    S.tm = null;
    if (p.setup === 'revise' && p.validate) calibration(S);
  }
  function step(S, dt) {
    const p = S.p;
    S.ta += dt;
    if (p.setup === 'why') {
      const tw = S.tw;
      if (tw.t < 16) {
        const dh = dt * TW_RATE, n = Math.max(1, Math.ceil(dh / (1 / 60)));
        for (let i = 0; i < n; i++) {
          const h1 = dh / n;
          tw.V = Math.max(0, tw.V - realUse(tw.t + h1 / 2, p) * h1); tw.t += h1;
          if (tw.dry == null && tw.V <= 0) tw.dry = tw.t;
        }
        while (tw.next <= tw.t) { tw.hist.push([tw.next, Math.max(0, tw.V)]); tw.next += 0.05; }
      }
      return;
    }
    const fl = valves(p), q = qinOf(p);
    // step from one sensor reading to the next, so each reading is taken at its own moment
    for (let left = dt * FASTER; left > 1e-9;) {
      const h1 = Math.min(left, Math.max(1e-6, S.nextRead - S.col.t)); advance(S.col, h1, ALL, fl, q); if (S.mini) advance(S.mini, h1, ALL, fl, 0); left -= h1;
      if (S.col.t >= S.nextRead - 1e-6) { if (S.col.stall == null) S.data.push({ t: S.nextRead, h: reading(S, S.col.h) }); /* no more readings once the jet stops: the run is over */ if (S.mini) S.miniData.push({ t: S.nextRead, h: S.mini.h }); S.nextRead += SAMPLE; if (S.data.length > 4000) S.data.shift(); }
    }
    if (p.setup === 'leaves') TILES.forEach(t => { if (!p[t[0]]) S.tried[t[1]] = true; });
    // the flows, for the diagram's second graph
    const FH = S.flowHist;
    if (!FH.length || S.col.t - FH[FH.length - 1].t >= 0.25) FH.push({ t: S.col.t, qin: S.col.q.qin, dr: S.col.q.dr.Q, lk: S.col.q.lk.Q });
    if (FH.length > 3000) FH.shift();
  }

  /* ============================================================
     THE STAGE — drawn in GL3 (docs/GL3_GUIDE.md) with the apparatus of a3-g6a.js
     ============================================================ */
  const BG = '#141A24', CX = -0.30, CY = 0.02, PLAT = 0.13, COLR = { tap: '#1C7ED6', drain: '#2B8A3E', leak: '#E8590C', evap: '#7048A8' };
  const mls = Q => (Q * 1e6 >= 10 ? (Q * 1e6).toFixed(1) : (Q * 1e6).toFixed(2)) + ' mL/s';
  const FRAME = [[-0.47, -0.22, 0], [0.96, 0.05, 0.85]], VIEW = { theta: -1.5, phi: 0.17 };
  const phone = (sc, nar, frame, phi) => { if (!sc) return; const o = sc.o; if (!o._w) o._w = [o.frame, o.view]; o.frame = nar ? frame : o._w[0]; o.view = nar ? { theta: o._w[1].theta, phi } : o._w[1]; };
  /* the column's live state, as the apparatus function wants it */
  function shown(S, V, x) { const p = S.p, fl = valves(p); return Object.assign({ h: V.h, q: V.q, caught: V.caught + V.leaked, open: fl, qin: V.q.qin, t: S.ta, h0: V.h0, lid: !fl.evap, dripping: V.stall != null && fl.drain && V.t - V.stall < 25 }, x); }
  const th = g => g.theme;
  const text = (x, s, a, b, font, col, al) => { x.font = font; x.fillStyle = col; x.textAlign = al || 'left'; x.textBaseline = 'middle'; x.fillText(s, a, b); };
  const SANS = '"IBM Plex Sans",sans-serif';

  /* ---------------- why: the town at dusk ---------------- */
  const TOWER_AT = [-0.42, 0.95], CLOCK_AT = [0.62, -0.10], hourA = tH => (tH / 12 + 0.5) * TAU;
  function drawTown(S, g) {
    const p = S.p, K0 = kit(), G3 = window.GL3, tw = S.tw, m = modelOf(S), nar = g.w < K0.NARROW, A = window.A3;
    const hz = (x, y) => 0.10 * Math.max(0, y - 1.7) * (0.6 + 0.5 * Math.sin(x * 1.3 + 0.6)) + 0.012 * Math.sin(x * 2.1) * Math.sin(y * 1.7);
    const sc = G3.scene(S, 'town', K => {
      const sky = K.sky({ elevation: 6, azimuth: 285, haze: 0.5, clouds: 0.35, r: 30 }); K.terrain(9, 7.6, 120, 100, (u, v) => hz((u - 0.5) * 9, (v - 0.5) * 7.6 + 2.6), (u, v) => { const n = A.noise3(u * 40, v * 34, 2); return n > 0.6 ? '#6E8C4A' : n > 0.4 ? '#5F7F42' : '#547339'; }, { at: [0, 2.6, 0], cast: false });
      const road = K.mat('matt', { color: '#5A5F66', roughness: 0.95 }); K.box([8, 0.115, 0.012], road, { at: [0, 0.42, 0.0], bevel: 0, cast: false }); for (let i = 0; i < 34; i++) K.box([0.07, 0.006, 0.002], 'matt', { at: [-4 + i * 0.24, 0.42, 0.0068], bevel: 0, cast: false, m: { color: '#E9E6D8' } });
      const tn = A.town(K, { tower: TOWER_AT, ground: hz, clear: [[CLOCK_AT[0], CLOCK_AT[1], 0.42]] }), tk = A.waterTower(K, { at: [TOWER_AT[0], TOWER_AT[1], hz(TOWER_AT[0], TOWER_AT[1])], rot: [0, 0, 0] }), ck = A.clockTower(K, { at: [CLOCK_AT[0], CLOCK_AT[1], 0], rot: [0, 0, 0] });
      const fl = K.lamp('#FFE0B0', 0, { at: [CLOCK_AT[0] - 0.15, CLOCK_AT[1] - 0.6, 0.5], range: 3 }), up = K.lamp('#DCE9FF', 0, { at: [TOWER_AT[0] - 0.1, TOWER_AT[1] - 0.7, 0.35], range: 2.5 });
      return s => {
        const T = s.tw, h = 18 + T.t, el = h < 24 ? 9 - (h - 18) * 7.5 : -36 + (h - 24) * 6.2, e = clamp(el, -30, 14); sky.sun(e, 285 - (h - 18) * 3); const n = clamp((8 - e) / 14, 0, 1); K.sc.scene.environmentIntensity = 0.16 + 0.42 * (1 - n); if (n > 0.8) { K.sc.sun.intensity = 0.35; K.sc.sun.color.set('#8FA8E0'); K.sc.sun.position.set(-3, -4, 6); }
        const late = clamp((h - 21.5) / 3, 0, 1); tn.night(n, (T.dry != null ? 0.55 : 0.72) * (1 - 0.62 * late)); tk.level(T.V / TOWER_V); const M = modelOf(s), mv = M.pts.reduce((b, q) => Math.abs(q[0] - T.t) < Math.abs(b[0] - T.t) ? q : b, M.pts[0])[1]; tk.model(mv / TOWER_V); tk.night(n, s.ta); fl.intensity = n * 0.55; up.intensity = n * 0.5;
        ck.paint([Math.round(T.t * 20), M.dry, s.p.guess, T.dry].join(), (x, w) => { const c = w / 2, R = w * 0.48; x.fillStyle = '#FBF7EA'; x.beginPath(); x.arc(c, c, R, 0, TAU); x.fill(); for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, b = i % 5 === 0; x.strokeStyle = '#1E2630'; x.lineWidth = b ? 12 : 4; x.beginPath(); x.moveTo(c + Math.sin(a) * R * (b ? 0.88 : 0.93), c - Math.cos(a) * R * (b ? 0.88 : 0.93)); x.lineTo(c + Math.sin(a) * R * 0.97, c - Math.cos(a) * R * 0.97); x.stroke(); } for (let i = 1; i <= 12; i++) { const a = i / 12 * TAU; text(x, String(i), c + Math.sin(a) * R * 0.745, c - Math.cos(a) * R * 0.745 + 4, '700 82px ' + SANS, '#1E2630', 'center'); }
          const hand = (tH, col, len, wd) => { const a = hourA(tH); x.strokeStyle = col; x.lineCap = 'round'; x.lineWidth = wd; x.beginPath(); x.moveTo(c - Math.sin(a) * 40, c + Math.cos(a) * 40); x.lineTo(c + Math.sin(a) * R * len, c - Math.cos(a) * R * len); x.stroke(); }; if (M.dry != null && M.dry <= 12) hand(M.dry, '#0FA3C4', 0.60, 16); hand(s.p.guess, '#E0A100', 0.62, 16); hand(Math.min(T.t, 12), '#11161D', 0.52, 30); x.fillStyle = '#11161D'; x.beginPath(); x.arc(c, c, 26, 0, TAU); x.fill(); });
      };
    }, { env: 0.5, key: 2.6, focus: [0, 0.8, 0.3], radius: 2.2, frame: [[-0.80, 0.3, 0.05], [0.86, 0.7, 1.13]], view: { theta: -1.62, phi: 0.075 } });
    phone(sc, nar, [[-0.66, 0.3, 0.05], [1.06, 0.7, 1.10]], 0.075); G3.draw(g, S, sc, { bg: '#0B1220' });
    const f = tw.V / TOWER_V, mv = m.pts.reduce((b, q) => Math.abs(q[0] - tw.t) < Math.abs(b[0] - tw.t) ? q : b, m.pts[0])[1] / TOWER_V, z0 = 0.62 + hz(TOWER_AT[0], TOWER_AT[1]), a = hourA(p.guess), tip = [CLOCK_AT[0] + Math.sin(a) * 0.092, CLOCK_AT[1] - 0.166, 0.43 + Math.cos(a) * 0.092];
    G3.handle(g, S, tip, 'guess');
    G3.labels(g, S, [{ at: [TOWER_AT[0] - 0.10, TOWER_AT[1] - 0.12, z0 + f * 0.25], text: 'real tower ' + (100 * f).toFixed(0) + ' %', sub: nar ? null : (tw.V).toFixed(0) + ' m³ left', side: 'l', colour: '#A9DAFF' }, { at: [TOWER_AT[0] + 0.155, TOWER_AT[1] - 0.03, z0 + mv * 0.25], text: 'model ' + (100 * mv).toFixed(0) + ' %', sub: m.dry != null ? 'says dry at ' + clockOf(m.dry) : 'says past 10:00', side: 'r', colour: '#5FEBFF' }, { at: [CLOCK_AT[0], CLOCK_AT[1] - 0.166, 0.605], text: 'your prediction: ' + clockOf(p.guess), sub: nar ? null : 'drag the gold hand', side: 't', colour: '#FFD36B' }]);
    const off = tw.dry != null ? Math.round((p.guess - tw.dry) * 60) : 0, mo = tw.dry != null && m.dry != null ? Math.round((m.dry - tw.dry) * 60) : null, by = v => Math.abs(v) + ' min ' + (v > 0 ? 'late' : 'early');
    K0.header(g, tw.dry != null ? 'The taps ran dry at ' + clockOf(tw.dry) + ': you were ' + by(off) + (mo != null ? ', the model ' + by(mo) : '') : 'The pump failed at 18:00. It is ' + clockOf(tw.t) + ' and ' + (100 * f).toFixed(0) + ' % is left: when will the taps run dry?',
      tw.dry != null ? (p.leakModel ? 'the model now has the leaking mains in it' : 'the model left something out: the leaking mains. Put them in and run again') : 'drag the gold hand to your prediction · ' + p.pop.toLocaleString('en') + ' people use ' + realUse(tw.t, p).toFixed(0) + ' m³ an hour now · the model answered in ' + m.steps + ' steps, before the town could');
  }

  /* ---------------- diagram: the same system as an apparatus, a flow diagram and an equation ---------------- */
  function drawDiagram(S, g) {
    const p = S.p, K0 = kit(), G3 = window.GL3, V = S.col, q = V.q, nar = g.w < K0.NARROW, A = window.A3, BD = [0.46, 0.235, 0];
    const sc = G3.scene(S, 'diagram' + p.dmm, K => {
      K.lab({ w: 2.3, d: 0.9 }); const c = A.drainColumn(K, { at: [CX, CY, 0], d: p.dmm, tap: true, collar: true }), b = A.board(K, 0.90, 0.55, { at: BD, z: 0.235, tilt: -0.05 }), mL = K.meter('LEVEL', { at: [-0.08, -0.215, 0], w: 0.165, h: 0.090 }), mR = K.meter('CHANGE', { at: [0.12, -0.215, 0], w: 0.185, h: 0.090 });
      return s => { const W = s.col, Q = W.q, fl = valves(s.p); c.show(shown(s, W)); mL.show((W.h * 100).toFixed(1), 'cm', '#8FD0FF'); mR.show((Q.dhdt >= 0 ? '+' : '−') + Math.abs(Q.dhdt * 1000).toFixed(2), 'mm/s', Q.dhdt > 0 ? '#7CF0B0' : '#FFB27A');
        b.paint([Math.floor(s.ta * 6), s.p.tap, s.p.drain, s.p.leak, s.p.evap].join(), (x, w, h) => {
          x.fillStyle = '#FCFCFA'; x.fillRect(0, 0, w, h); const bx = w * 0.36, by = h * 0.30, bw = w * 0.28, bh = h * 0.36, f = clamp(W.h / COL.H, 0, 1); x.lineCap = 'round';
          x.fillStyle = 'rgba(58,156,222,.55)'; x.fillRect(bx, by + bh * (1 - f), bw, bh * f); x.strokeStyle = '#1D2733'; x.lineWidth = 9; x.strokeRect(bx, by, bw, bh); text(x, 'STOCK', bx + bw / 2, by + 44, '700 44px ' + SANS, '#1D2733', 'center'); text(x, (W.h * W.A * 1000).toFixed(2) + ' L', bx + bw / 2, by + bh / 2 + 26, '700 78px ' + SANS, '#1D2733', 'center');
          const pipe = (k, x0, y0, x1, y1, v, nm, tx, ty, al, mx) => { const on = fl[k], c1 = on ? COLR[k] : '#B9C0C8', lw = on ? 12 + 26 * clamp(Math.sqrt(v / mx), 0, 1) : 10, a = Math.atan2(y1 - y0, x1 - x0); x.strokeStyle = c1; x.lineWidth = lw; x.setLineDash(on ? [] : [16, 26]); x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1 - Math.cos(a) * 36, y1 - Math.sin(a) * 36); x.stroke(); x.setLineDash([]); x.fillStyle = c1; const s1 = 24 + lw * 0.8; x.beginPath(); x.moveTo(x1 + Math.cos(a) * 8, y1 + Math.sin(a) * 8); x.lineTo(x1 - Math.cos(a) * s1 * 1.5 - Math.sin(a) * s1, y1 - Math.sin(a) * s1 * 1.5 + Math.cos(a) * s1); x.lineTo(x1 - Math.cos(a) * s1 * 1.5 + Math.sin(a) * s1, y1 - Math.sin(a) * s1 * 1.5 - Math.cos(a) * s1); x.fill();
            const vx = (x0 + x1) / 2 - Math.cos(a) * 20, vy = (y0 + y1) / 2 - Math.sin(a) * 20, r = 34; x.save(); x.translate(vx, vy); x.rotate(a); x.fillStyle = on ? '#FFFFFF' : '#E3E6EA'; x.strokeStyle = '#1D2733'; x.lineWidth = 7; x.beginPath(); x.moveTo(-r, -r); x.lineTo(-r, r); x.lineTo(r, -r); x.lineTo(r, r); x.closePath(); x.fill(); x.stroke(); x.restore(); text(x, nm, tx, ty, '700 46px ' + SANS, on ? c1 : '#8A939D', al); text(x, on ? (k === 'evap' ? (v * 1e9).toFixed(1) + ' µL/s' : mls(v)) : 'closed', tx, ty + 52, '600 46px ' + SANS, on ? '#1D2733' : '#8A939D', al); };
          pipe('tap', 60, by + bh * 0.28, bx - 8, by + bh * 0.28, Q.qin, 'tap', 70, by + bh * 0.28 - 122, 'left', 5e-5); pipe('drain', bx + bw + 8, by + bh * 0.74, w - 60, by + bh * 0.74, Q.dr.Q, 'hole', w - 70, by + bh * 0.74 - 122, 'right', 5e-5); pipe('leak', bx + bw * 0.5, by + bh + 8, bx + bw * 0.5, h * 0.845, Q.lk.Q, 'leak', bx + bw * 0.5 + 70, h * 0.735, 'left', 5e-5); pipe('evap', bx + bw * 0.5, by - 8, bx + bw * 0.5, h * 0.055, Q.ev, 'evaporation', bx + bw * 0.5 + 70, h * 0.115, 'left', 5e-6);
          // the equation: one term for each open valve
          const T = []; if (fl.tap) T.push(['+ ' + (Q.qin * 1e6).toFixed(1), COLR.tap]); if (fl.drain) T.push(['− ' + (Q.dr.Q * 1e6).toFixed(1), COLR.drain]); if (fl.leak) T.push(['− ' + (Q.lk.Q * 1e6).toFixed(1), COLR.leak]); if (fl.evap) T.push(['− 0.0', COLR.evap]); T.push(['= ' + (Q.dhdt * W.A * 1e6 >= 0 ? '+' : '−') + Math.abs(Q.dhdt * W.A * 1e6).toFixed(1) + ' mL/s', '#1D2733']); let fz = 66; const lead = 'stock changes by  ', wide = () => { x.font = '700 ' + fz + 'px ' + SANS; return x.measureText(lead).width + T.reduce((a, t) => a + x.measureText(t[0] + '  ').width, 0); }; while (wide() > w * 0.94 && fz > 40) fz -= 2; const tot = wide(), ft = '700 ' + fz + 'px ' + SANS; let X = (w - tot) / 2; const y = h * 0.925; text(x, lead, X, y, ft, '#1D2733'); X += x.measureText(lead).width; T.forEach(t => { text(x, t[0], X, y, ft, t[1]); X += x.measureText(t[0] + '  ').width; }); }); };
    }, { focus: [0.2, 0, 0.3], radius: 1.1, frame: FRAME, view: VIEW });
    phone(sc, nar, [[-0.46, -0.1, 0.02], [0.92, 0.05, 0.84]], 0.17); G3.draw(g, S, sc, { bg: BG });
    const Hn = [['tapv', [CX - 0.13 - 0.045 * Math.cos(clamp(q.qin / 5e-5, 0, 1) * 1.35), CY + 0.022, PLAT * 0 + 0.50 + 0.045 * Math.sin(clamp(q.qin / 5e-5, 0, 1) * 1.35)]], ['sw:drain', [CX + 0.06, CY - 0.01, PLAT + 0.01]], ['sw:leak', [CX + 0.058, CY - 0.01, PLAT + 0.30]], ['sw:evap', [CX + 0.034, CY - 0.02, PLAT + 0.625]], ['h0', [CX - 0.05, CY - 0.045, PLAT + V.h0]]]; Hn.forEach(([id, at]) => G3.handle(g, S, at, id, { r: nar ? 9 : 12 }));
    if (!nar) G3.labels(g, S, [{ at: Hn[0][1], r: 11, text: 'tap ' + (p.tap ? p.qin.toFixed(1) + ' L/min' : 'shut'), sub: 'lift the lever', side: 'l', colour: '#9CCBF7' }, { at: Hn[1][1], r: 11, text: p.drain ? 'hole open' : 'hole plugged', side: 'l', colour: '#A8E6B4' }, { at: Hn[3][1], r: 11, text: p.evap ? 'open to the air' : 'lid on', side: 'r', colour: '#D8C2F5' }, { at: Hn[2][1], r: 11, text: p.leak ? 'leak open' : 'leak taped', side: 'r', colour: '#FFC296' }, { at: Hn[4][1], r: 11, text: 'start level ' + p.h0 + ' cm', side: 'l', colour: '#FFB3AC' }]);
    const out = q.dr.Q + q.lk.Q + q.ev, d = q.qin - out;
    K0.header(g, (Math.abs(d) < 4e-7 ? 'In = out: the level holds' : d > 0 ? 'More flows in than out: the level rises' : 'More flows out than in: the level falls') + ' at ' + Math.abs(q.dhdt * 1000).toFixed(2) + ' mm/s', 'in ' + mls(q.qin) + ' · out ' + mls(out) + ' · the apparatus, the diagram and the equation are three models of one system · tap a ring to open or shut a valve');
  }

  /* ---------------- scale: the column and its copy ---------------- */
  const COPY = { 2: [-0.92, -0.05, 0], 4: [-0.80, -0.12, 0.11], 10: [-0.74, -0.16, 0.20] };
  function drawScale(S, g) {
    const p = S.p, K0 = kit(), G3 = window.GL3, V = S.col, M = S.mini, nar = g.w < K0.NARROW, A = window.A3, at = COPY[M.s] || COPY[4], Tz = at[2] + (PLAT + COL.H) / M.s;
    const sc = G3.scene(S, 'scale' + p.dmm + '|' + M.s, K => {
      K.lab({ w: 2.3, d: 0.9 }); const c = A.drainColumn(K, { at: [CX, CY, 0], d: p.dmm }), k = A.drainColumn(K, { at, d: p.dmm, s: M.s, sensor: false }); if (at[2] > 0) { const w = M.s === 4 ? 0.36 : 0.24, x = at[0] + (M.s === 4 ? 0.09 : 0.03); K.box([w, 0.16, 0.012], 'wood', { at: [x, at[1], at[2] - 0.006] }); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => K.box([0.016, 0.016, at[2] - 0.012], 'wood', { at: [x + a * (w / 2 - 0.012), at[1] + b * 0.064, (at[2] - 0.012) / 2] })); }
      const m1 = K.meter('FULL COLUMN, TIME TO HALF', { at: [0.02, -0.225, 0], w: 0.215, h: 0.100 }), m2 = K.meter('1:' + M.s + ' COPY, TIME TO HALF', { at: [M.s === 2 ? -0.62 : -0.50, -0.275, 0], w: 0.215, h: 0.100 });
      return s => { const a = s.col, b = s.mini; c.show(shown(s, a, { half: COL.zo + a.head0 / 2 })); k.show(shown(s, b, { half: b.zo + b.head0 / 2 })); m1.show(a.half != null ? a.half.toFixed(1) : a.t.toFixed(1), 's', a.half != null ? '#7CF0B0' : '#8FD0FF'); m2.show(b.half != null ? b.half.toFixed(1) : b.stall != null ? 'never' : b.t.toFixed(1), b.half == null && b.stall != null ? '' : 's', b.half != null ? '#7CF0B0' : b.stall != null ? '#FF6B6B' : '#8FD0FF'); };
    }, { focus: [-0.15, 0, 0.3], radius: 1.15, id: 'scale' + M.s, frame: [[M.s === 2 ? -1.03 : -0.92, -0.22, 0], [0.56, 0.05, 0.85]], view: { theta: -1.5, phi: 0.17 } });
    phone(sc, nar, [[M.s === 2 ? -1.0 : -0.90, -0.2, 0.0], [0.42, 0.05, 0.84]], 0.17); G3.draw(g, S, sc, { bg: BG });
    // a close-up of a small copy, through a second camera
    if (M.s > 2 && sc) { const r = nar ? { x: 8, y: 62, w: 130, h: 130 } : { x: 16, y: 70, w: Math.min(250, g.w * 0.26), h: Math.min(200, g.h * 0.36) }, c2 = S.cam2 || (S.cam2 = Camera({ theta: -1.3, phi: 0.14, dist: 1, target: [0, 0, 0], fov: 0.40 })), z = M.s === 4 ? 3 : 8; c2.theta = S.cam.theta + 0.1; c2.phi = Math.max(0.05, S.cam.phi); c2.target = [at[0] + 0.045 / M.s * 4, at[1], at[2] + 0.36 / M.s]; c2.dist = 2.15 / M.s; const ctx = g.ctx; ctx.save(); ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 12); ctx.clip(); const k = sc.keep; G3.draw(g, S, sc, { bg: BG, cam: c2, rect: r }); sc.keep = k; ctx.restore(); ctx.save(); ctx.strokeStyle = '#FFD36B'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 12); ctx.stroke(); const q = G3.at(S, [at[0], at[1], Tz]); ctx.setLineDash([4, 4]); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(r.x + r.w * 0.5, r.y + r.h); ctx.lineTo(q.x, q.y - 14); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = 'rgba(9,13,23,.86)'; ctx.fillRect(r.x + 1, r.y + r.h - 23, r.w - 2, 22); text(ctx, nar ? 'the copy, close up' : 'the 1:' + M.s + ' copy, seen from close up', r.x + 9, r.y + r.h - 11.5, '600 ' + (nar ? 11 : 12) + 'px ' + SANS, '#FFE3A6'); ctx.restore(); S._inset = r; void z; } else S._inset = null;
    const hp = [at[0], at[1] - 0.05 / M.s, Tz]; G3.handle(g, S, hp, 'size');
    G3.labels(g, S, [{ at: hp, r: 12, text: 'copy 1:' + M.s, sub: nar ? null : (60 / M.s).toFixed(0) + ' cm tall · pull to resize', side: 'r', colour: '#FFD36B' }, { at: [CX + 0.055, CY - 0.01, PLAT + 0.42], text: 'full size', sub: nar ? null : 'level ' + (V.h * 100).toFixed(1) + ' cm', side: 'r' }, { at: [CX + 0.05, CY - 0.03, PLAT + COL.zo + V.head0 / 2], text: 'half way', side: 'r', colour: '#FF9D92' }], { avoid: S._inset ? [S._inset] : [] });
    const both = V.half != null && M.half != null, dead = M.stall != null && M.half == null;
    K0.header(g, dead ? 'The 1:' + M.s + ' copy has stopped: surface tension holds the water and does not shrink with the model' : both ? 'The copy is ' + M.s + ' times smaller but only ' + (V.half / M.half).toFixed(2) + ' times faster: √' + M.s + ' = ' + Math.sqrt(M.s).toFixed(2) : 'Both started together. Will a copy ' + M.s + ' times smaller empty ' + M.s + ' times faster?', dead ? 'a physical model can fail to behave like the real thing · a digital model of the full size has no such limit' : 'red rings mark half of each starting depth · copy’s hole ' + (p.dmm / M.s).toFixed(2) + ' mm, full column’s hole ' + p.dmm + ' mm · a digital model needs no scaling at all');
  }

  /* ---------------- leaves: which effects does the model need? ---------------- */
  const TILES = [['vena', 'vena', 'JET NARROWS'], ['visc', 'visc', 'STICKINESS'], ['tension', 'tension', 'SURFACE PULL'], ['mEvap', 'evap', 'EVAPORATION']], TX = i => -0.045 + i * 0.235, TY = -0.225;
  function drawLeaves(S, g) {
    const p = S.p, K0 = kit(), G3 = window.GL3, V = S.col, nar = g.w < K0.NARROW, A = window.A3, X = effects(S), lm = leavesModel(S);
    const mAt = t => { const i = Math.min(lm.pts.length - 1, Math.round(t / 0.5)); return lm.pts[i][1]; };
    const sc = G3.scene(S, 'leaves' + p.dmm, K => {
      K.lab({ w: 2.3, d: 1.0, at: [0, -0.05, 0] }); const c = A.drainColumn(K, { at: [CX, CY, 0], d: p.dmm, collar: true }), b = A.board(K, 0.88, 0.50, { at: [0.47, 0.235, 0], z: 0.275, monitor: true, tilt: -0.06 });
      const TL = TILES.map((t, i) => { const u = K.group({ at: [TX(i), TY, 0] }); K.box([0.220, 0.080, 0.040], 'wood', { in: u, at: [0, 0, 0.020], bevel: 0.005 }); const s = K.screen(0.166, 0.030, { in: u, at: [0.022, -0.0404, 0.020], rot: [Math.PI / 2, 0, 0], px: 800, lit: false }); s.paint(t[2], (x, w, h) => { x.fillStyle = '#F8F4E8'; x.fillRect(0, 0, w, h); let z = 104; do { x.font = '700 ' + z + 'px ' + SANS; } while (x.measureText(t[2]).width > w * 0.94 && (z -= 4) > 40); text(x, t[2], w / 2, h * 0.55, '700 ' + z + 'px ' + SANS, '#1D2733', 'center'); }); K.cyl(0.011, 0.012, 'brass', { in: u, at: [-0.086, -0.040, 0.020], dir: [0, -1, 0] }); K.cyl(0.021, 0.005, 'aluminium', { in: u, at: [0, 0.004, 0.040] }); K.lathe([[0.0155, 0], [0.0170, 0], [0.0170, 0.125], [0.0155, 0.125], [0.0155, 0]], 'glass', { in: u, at: [0, 0.004, 0.044], order: 5 }); const bar = K.cyl(0.0148, 1, 'gloss', { in: u, at: [0, 0.004, 0.045], bevel: 0, m: { color: '#2FBF71', emissive: '#1B8F50', emissiveIntensity: 0.25 } }); K.keep(K.group({ in: u, at: [0, 0, 0.02] }), 0.22, 0.07, 0.04); return [u, bar]; }), k = TILES.map(t => S.p[t[0]] ? 0 : 1);
      return s => { const W = s.col, L = leavesModel(s), E2 = effects(s), mx = Math.max(...E2.rows.map(r => Math.abs(r.dt)), 1e-9), i0 = Math.min(L.pts.length - 1, Math.round(W.t / 0.5)); c.show(shown(s, W, { ghost: L.pts[i0][1] }));
        TILES.forEach((t, i) => { const want = s.pull && s.pull.k === t[0] ? s.pull.v : s.p[t[0]] ? 0 : 1; k[i] += (want - k[i]) * 0.4; TL[i][0].position.set(TX(i), TY - 0.085 * k[i], 0); TL[i][0].rotation.set(0, 0, 0.16 * k[i]); const r = E2.rows.find(q => q.k === t[1]); TL[i][1].scale.z = s.tried[t[1]] ? Math.max(0.0012, Math.abs(r.dt) / mx * 0.118) : 0.0012; TL[i][1].material.color.set(k[i] > 0.5 ? '#9AA3AD' : '#2FBF71'); TL[i][1].material.emissiveIntensity = k[i] > 0.5 ? 0 : 0.25; });
        b.paint([Math.floor(W.t * 2), L.key].join(), (x, w, h) => { x.fillStyle = '#0B1420'; x.fillRect(0, 0, w, h); const x0 = 130, y0 = h - 110, x1 = w - 50, y1 = 110, tm = Math.max(E2.t0, L.stall || 0) * 1.08, X2 = t => x0 + t / tm * (x1 - x0), Y2 = q => y0 - q / 0.6 * (y0 - y1); text(x, 'LEVEL AGAINST TIME', x0, 52, '700 46px ' + SANS, '#9FC3E6'); x.strokeStyle = '#2C445C'; x.lineWidth = 3; x.fillStyle = '#9FB4CC'; for (let q = 0; q <= 60; q += 20) { x.beginPath(); x.moveTo(x0, Y2(q / 100)); x.lineTo(x1, Y2(q / 100)); x.stroke(); text(x, String(q), x0 - 18, Y2(q / 100), '600 42px ' + SANS, '#9FB4CC', 'right'); } text(x, 'cm', x0 - 18, y1 - 48, '600 38px ' + SANS, '#9FB4CC', 'right'); const st = [20, 50, 100, 200, 400].find(q => tm / q < 6) || 500; for (let q = 0; q < tm * 0.94; q += st) text(x, String(q), X2(q), y0 + 42, '600 42px ' + SANS, '#9FB4CC', 'center'); text(x, 's', x1, y0 + 42, '600 42px ' + SANS, '#9FB4CC', 'right');
          x.strokeStyle = '#39E4FF'; x.lineWidth = 9; x.beginPath(); L.pts.forEach((q, j) => j ? x.lineTo(X2(q[0]), Y2(q[1])) : x.moveTo(X2(q[0]), Y2(q[1]))); x.stroke(); x.fillStyle = '#FFD36B'; const D = s.data, sk = Math.max(1, Math.ceil(D.length / 90)); D.forEach((q, j) => { if (j % sk) return; x.beginPath(); x.arc(X2(q.t), Y2(q.h), 8, 0, TAU); x.fill(); }); text(x, 'model', x1 - 330, 52, '700 44px ' + SANS, '#39E4FF'); text(x, 'sensor', x1 - 150, 52, '700 44px ' + SANS, '#FFD36B'); }); };
    }, { focus: [0.2, 0, 0.3], radius: 1.1, frame: [[-0.47, -0.27, 0], [0.94, 0.05, 0.84]], view: { theta: -1.53, phi: 0.19 } });
    phone(sc, nar, [[-0.44, -0.27, 0], [0.90, 0.05, 0.83]], 0.19); G3.draw(g, S, sc, { bg: BG });
    TILES.forEach((t, i) => { const v = S.pull && S.pull.k === t[0] ? S.pull.v : p[t[0]] ? 0 : 1; G3.handle(g, S, [TX(i) - 0.086, TY - 0.085 * v - 0.05, 0.020], 'tile:' + t[0], { r: nar ? 8 : 11 }); }); G3.handle(g, S, [CX - 0.05, CY - 0.045, PLAT + V.h0], 'h0', { r: nar ? 9 : 12 });
    const pc = d => Math.abs(d) < 0.001 ? '< 0.001 %' : (d >= 0 ? '+' : '−') + (Math.abs(d) >= 1 ? Math.abs(d).toFixed(1) : Math.abs(d).toPrecision(2)) + ' %', mh = mAt(V.t);
    G3.labels(g, S, TILES.map((t, i) => { const r = X.rows.find(q => q.k === t[1]); return { at: [TX(i), TY - 0.085 * (p[t[0]] ? 0 : 1), 0.166], text: S.tried[t[1]] ? pc(r.dt) : '?', side: 't', colour: p[t[0]] ? '#8DF0AE' : '#C3CBD6' }; }).concat(nar ? [] : [{ at: [CX - 0.052, CY - 0.03, PLAT + mh], text: 'model says ' + (mh * 100).toFixed(1) + ' cm', side: 'l', colour: '#6FEBFF' }, { at: [CX + 0.054, CY - 0.02, PLAT + V.h], text: 'water ' + (V.h * 100).toFixed(1) + ' cm', side: 'r', colour: '#A9DAFF' }]));
    const e = lm.stall != null ? (lm.stall - X.t0) / X.t0 * 100 : 0, out = TILES.filter(t => !p[t[0]]).map(t => ({ vena: 'the narrowing jet', visc: 'stickiness', tension: 'surface pull', mEvap: 'evaporation' })[t[0]]), n = 4 - out.length;
    K0.header(g, n === 4 ? 'With all four effects the model says ' + lm.stall.toFixed(0) + ' s, just like the column. Which can you leave out?' : 'Without ' + (out.length > 2 ? out.length + ' effects' : out.join(' and ')) + ' the model is ' + (Math.abs(e) < 0.05 ? 'still right to 0.1 %' : Math.abs(e).toFixed(1) + ' % ' + (e < 0 ? 'too fast' : 'too slow')) + ': ' + (Math.abs(e) < 2 ? 'a good thing to leave out' : 'that one matters'),
      'pull a block out by its ring to drop that effect from the model · its tube then shows how much the emptying time changes · cyan ring = the model’s level now');
  }

  /* ---------------- revise: fit, look at what is left over, revise, test ---------------- */
  const KEYS = [['const', 'STRAIGHT', 'falls steadily'], ['prop', 'FADING', '∝ level'], ['sqrt', 'SQUARE ROOT', '∝ √level']], KX = i => 0.05 + i * 0.275, KY = -0.215;
  function drawRevise(S, g) {
    const p = S.p, K0 = kit(), G3 = window.GL3, V = S.col, nar = g.w < K0.NARROW, A = window.A3, F = fittedNow(S);
    const sc = G3.scene(S, 'revise' + p.dmm, K => {
      K.lab({ w: 2.3, d: 0.95, at: [0, -0.03, 0] }); const c = A.drainColumn(K, { at: [CX, CY, 0], d: p.dmm, tap: true, collar: true }), b = A.board(K, 0.90, 0.56, { at: [0.47, 0.235, 0], z: 0.225, monitor: true, tilt: -0.05, px: 1600 }); K.cable([[CX + 0.03, CY + 0.02, PLAT + 0.68], [CX + 0.10, 0.12, 0.88], [0.0, 0.25, 0.80], [0.1, 0.26, 0.6]], '#20262E');
      const kb = K.group({ at: [KX(1), KY, 0.004], rot: [0.62, 0, 0] }); K.box([0.86, 0.098, 0.020], 'plastic', { in: kb, at: [0, 0, 0.030], m: { color: '#2A313B' }, bevel: 0.006 }); [-0.38, 0.38].forEach(q => K.box([0.02, 0.05, 0.05], 'castIron', { at: [KX(1) + q, KY + 0.02, 0.024] })); K.keep(kb, 0.85, 0.09, 0.09); const ks = KEYS.map((q, i) => { const u = K.group({ in: kb, at: [KX(i) - KX(1), 0, 0.040] }), m = K.box([0.262, 0.078, 0.016], 'plastic', { in: u, at: [0, 0, 0.006], m: { color: '#E9E6DE', emissive: '#39E4FF', emissiveIntensity: 0 }, bevel: 0.005 }), s = K.screen(0.200, 0.068, { in: u, at: [0.026, 0, 0.0144], px: 760, clear: true }); s.paint(q[1], (x, w, h) => { text(x, q[1], w / 2, h * 0.34, '700 92px ' + SANS, '#17212C', 'center'); text(x, q[2], w / 2, h * 0.74, '600 76px ' + SANS, '#3C4A59', 'center'); }); return [u, m]; });
      return s => { const W = s.col, f = fittedNow(s), val = s.p.validate, pr = f && val ? predictWith(f, W.h0 - COL.zo, s.p.qv / 60000 / W.A, Math.max(120, Math.min(600, W.t * 1.15 + 30))) : null, at = t => { if (!f) return null; if (!pr) return f.pred(t) + COL.zo; const i = Math.min(pr.length - 1, Math.round(t / 0.1)); return pr[i][1] + COL.zo; }; const mg = at(W.t); c.show(shown(s, W, { ghost: mg != null ? clamp(mg, 0, COL.H) : null })); KEYS.forEach((q, i) => { const on = s.p.fam === q[0]; ks[i][0].position.z = on ? 0.034 : 0.040; ks[i][1].material.color.set(on ? '#8FEFFF' : '#E9E6DE'); ks[i][1].material.emissiveIntensity = on ? 0.25 : 0; });
        b.paint([Math.floor(W.t * 2), s.p.fam, val, s.p.qv, s.p.resid].join(), (x, w, h) => { x.fillStyle = '#0B1420'; x.fillRect(0, 0, w, h); const D = s.data, res = s.p.resid && !val, x0 = 130, x1 = w - 40, y1 = 105, y0 = res ? h * 0.62 : h - 90, tm = Math.max(40, D.length ? D[D.length - 1].t * 1.12 : 0), hm = val ? 0.6 : Math.max(0.2, Math.ceil(W.h0 * 10) / 10), X2 = t => x0 + t / tm * (x1 - x0), Y2 = q => y0 - clamp(q / hm, -0.05, 1.08) * (y0 - y1);
          text(x, val ? 'TEST RUN: TAP ON' : 'LEVEL, cm', x0, 50, '700 48px ' + SANS, '#9FC3E6'); text(x, 'model', x1 - 340, 50, '700 46px ' + SANS, '#39E4FF'); text(x, 'sensor', x1 - 160, 50, '700 46px ' + SANS, '#FFD36B'); x.strokeStyle = '#2C445C'; x.lineWidth = 3; for (let q = 0; q <= hm + 1e-9; q += hm > 0.35 ? 0.2 : 0.1) { x.beginPath(); x.moveTo(x0, Y2(q)); x.lineTo(x1, Y2(q)); x.stroke(); text(x, (q * 100).toFixed(0), x0 - 18, Y2(q), '600 44px ' + SANS, '#9FB4CC', 'right'); }
          const st = [10, 20, 50, 100, 200].find(q => tm / q < 7) || 200; for (let q = 0; q < tm * 0.97; q += st) text(x, q + (q ? '' : ' s'), X2(q), (res ? h - 40 : y0 + 44), '600 42px ' + SANS, '#9FB4CC', 'center'); const sk = Math.max(1, Math.ceil(D.length / 130)); x.fillStyle = '#FFD36B'; D.forEach((q, j) => { if (j % sk) return; x.beginPath(); x.arc(X2(q.t), Y2(q.h), 8, 0, TAU); x.fill(); }); if (f) { x.strokeStyle = '#39E4FF'; x.lineWidth = 8; x.beginPath(); for (let j = 0; j <= 160; j++) { const t = tm * j / 160, q = at(t); j ? x.lineTo(X2(t), Y2(q)) : x.moveTo(X2(t), Y2(q)); } x.stroke(); }
          if (res) { const c0 = h * 0.79, mm = f ? Math.max(4, f.rms * 2600) : 10, ys = q => c0 - clamp(q * 1000 / mm, -1, 1) * h * 0.105; text(x, 'LEFT OVER (sensor − model), mm', x0, h * 0.675, '700 42px ' + SANS, f && f.random ? '#7CF0B0' : '#FFB27A'); x.strokeStyle = '#3E5B78'; x.lineWidth = 3; x.beginPath(); x.moveTo(x0, c0); x.lineTo(x1, c0); x.stroke(); text(x, '+' + mm.toFixed(0), x0 - 18, ys(mm / 1000), '600 38px ' + SANS, '#9FB4CC', 'right'); text(x, '−' + mm.toFixed(0), x0 - 18, ys(-mm / 1000), '600 38px ' + SANS, '#9FB4CC', 'right'); if (f) D.forEach((q, j) => { if (j % sk || q.h - COL.zo <= 0.004) return; const e = q.h - COL.zo - f.pred(q.t); x.fillStyle = f.random ? '#7CF0B0' : '#FFB27A'; x.fillRect(X2(q.t) - 4, Math.min(c0, ys(e)), 8, Math.max(3, Math.abs(ys(e) - c0))); }); } }); };
    }, { focus: [0.2, 0, 0.3], radius: 1.1, frame: [[-0.47, -0.27, 0], [0.96, 0.05, 0.85]], view: { theta: -1.53, phi: 0.19 } });
    phone(sc, nar, [[-0.44, -0.27, 0], [0.92, 0.05, 0.84]], 0.19); G3.draw(g, S, sc, { bg: BG });
    KEYS.forEach((q, i) => G3.handle(g, S, [KX(i) - 0.105, KY - 0.035, 0.044], 'fam:' + q[0], { r: nar ? 8 : 10 })); G3.handle(g, S, [CX - 0.05, CY - 0.045, PLAT + V.h0], 'h0', { r: nar ? 9 : 12 }); const kq = clamp(V.q.qin / 5e-5, 0, 1) * 1.35, tv = [CX - 0.13 - 0.045 * Math.cos(kq), CY + 0.022, 0.50 + 0.045 * Math.sin(kq)]; G3.handle(g, S, tv, 'tapv', { r: nar ? 9 : 12 });
    if (!nar) G3.labels(g, S, [{ at: tv, r: 11, text: p.validate ? 'tap ' + p.qv.toFixed(1) + ' L/min' : 'tap shut', sub: p.validate ? null : 'lift it to test the model', side: 'l', colour: '#9CCBF7' }, { at: [CX - 0.05, CY - 0.045, PLAT + V.h0], r: 11, text: 'start level ' + p.h0 + ' cm', side: 'l', colour: '#FFB3AC' }]);
    const hs = steadyLevel(p.dmm, p.qv / 60000, ALL), nm = { const: 'straight-line', prop: 'fading', sqrt: 'square-root' }[p.fam], mm = F ? (F.rms * 1000).toFixed(1) : ''; let vq = null; if (p.validate && F && p.fam !== 'const') { const pr = predictWith(F, V.h0 - COL.zo, p.qv / 60000 / V.A, 600); vq = pr[pr.length - 1][1] + COL.zo; }
    K0.header(g, !F ? 'Collecting readings: the sensor takes two a second' : p.validate && Math.abs(V.q.dhdt) > 1.2e-4 && V.h < COL.H - 0.002 ? 'New test, tap on: the ' + nm + ' model says ' + (vq == null ? 'the level will never settle' : 'it will settle at ' + (vq * 100).toFixed(0) + ' cm') + '. The column is at ' + (V.h * 100).toFixed(1) + ' cm' : p.validate ? (vq == null ? 'New test, tap on: the straight-line model never settles, but the real column does, at ' + (hs * 100).toFixed(0) + ' cm' : 'New test, tap on: the ' + nm + ' model says it settles at ' + (vq * 100).toFixed(0) + ' cm; the column settles at ' + (hs > COL.H ? 'the brim' : (hs * 100).toFixed(0) + ' cm')) : F.random && p.fam !== 'sqrt' && V.stall == null ? 'So far the ' + nm + ' model fits to ' + mm + ' mm. Let the run go on before you trust it' : F.random ? 'The ' + nm + ' model misses by only ' + mm + ' mm, and what is left over is just noise' : 'The ' + nm + ' model misses by ' + mm + ' mm, and what is left over makes a pattern: revise it',
      p.validate ? 'a model earns trust on data it was not fitted to · press another key to compare' : (F ? S.data.length + ' readings · ' + FAMILY[p.fam].law + ' · ' : '') + 'press a key to choose a model · then lift the tap to test it on a new run');
  }

  function drawStage(S, g) { ({ why: drawTown, diagram: drawDiagram, scale: drawScale, leaves: drawLeaves, revise: drawRevise })[S.p.setup](S, g); }

  /* ---------------- the student's hands ---------------- */
  function onDrag(S, e) {
    const p = S.p, up = e.phase === 'end', G3 = window.GL3, along = (a, b) => { const q = G3.at(S, a), r = G3.at(S, b), dx = r.x - q.x, dy = r.y - q.y; return ((e.x - q.x) * dx + (e.y - q.y) * dy) / (dx * dx + dy * dy || 1); };
    if (e.phase === 'start') { S.dg = { y0: e.y, x0: e.x, moved: 0 }; if (e.id.startsWith('tile:')) { const k = e.id.slice(5); S.pull = { k, v: p[k] ? 0 : 1, v0: p[k] ? 0 : 1 }; } return; }
    const D = S.dg || (S.dg = { y0: e.y, x0: e.x, moved: 0 }); D.moved = Math.max(D.moved, Math.hypot(e.x - D.x0, e.y - D.y0));
    if (e.id === 'guess') { if (up) return; const c = G3.at(S, [CLOCK_AT[0], CLOCK_AT[1] - 0.166, 0.43]), a = Math.atan2(e.x - c.x, c.y - e.y); p.guess = Math.round((((a / TAU - 0.5) * 12) % 12 + 12) % 12 * 4) / 4; return; }
    if (e.id === 'h0') { if (up) return; const v = clamp(Math.round(along([CX - 0.05, CY - 0.045, PLAT], [CX - 0.05, CY - 0.045, PLAT + 0.6]) * 60), 10, 58); if (v !== p.h0) { p.h0 = v; setup(S); } return; }
    if (e.id === 'tapv') { const max = 3; if (up) { if (D.moved < 5) { if (p.setup === 'diagram') p.tap = !p.tap; else { p.validate = !p.validate; setup(S); } } else if (p.setup === 'revise' && D.v != null) { const on = D.v > 0.3; if (on) p.qv = clamp(Math.round(D.v * 10) / 10, 0.5, 3); if (on || p.validate) { p.validate = on; setup(S); } } return; } if (D.q0 == null) D.q0 = p.setup === 'diagram' ? (p.tap ? p.qin : 0) : p.validate ? p.qv : 0; D.v = clamp(D.q0 + (D.y0 - e.y) / 70 * max, 0, max); if (p.setup === 'diagram') { p.tap = D.v > 0.1; if (p.tap) p.qin = clamp(Math.round(D.v * 10) / 10, 0.2, 3); } return; }
    if (e.id.startsWith('sw:')) { if (up) { const k = e.id.slice(3); p[k] = !p[k]; } return; }
    if (e.id.startsWith('fam:')) { if (up) p.fam = e.id.slice(4); return; }
    if (e.id.startsWith('tile:') && S.pull) { const k = S.pull.k; if (up) { p[k] = D.moved < 5 ? !p[k] : S.pull.v < 0.5; S.pull = null; return; } S.pull.v = clamp(S.pull.v0 + (e.y - D.y0) / 55, 0, 1.1); return; }
    if (e.id === 'size') { if (up) { const o = [2, 4, 10], i = o.indexOf(p.model), d = D.y0 - e.y; const j = D.moved < 5 ? (i + 1) % 3 : d > 18 ? Math.max(0, i - (d > 90 ? 2 : 1)) : d < -18 ? Math.min(2, i + (d < -60 ? 2 : 1)) : i; if (j !== i) { p.model = o[j]; setup(S); } } }
  }

  /* ---------------- predict first, then words (GL3_GUIDE §7) ---------------- */
  const FASTER = 3;                                          // the bench runs are played three times faster than life
  const PREDICT = {
    why: { ask: S => 'The pump that fills the tower has failed at 18:00. ' + S.p.pop.toLocaleString('en') + ' people keep using water. When will the taps run dry?', options: [{ v: 0, label: 'Before 22:00' }, { v: 1, label: '22:00 to 02:00' }, { v: 2, label: '02:00 to 06:00' }, { v: 3, label: 'Later than that' }], answer: S => S.tw.dry == null ? 3 : S.tw.dry < 4 ? 0 : S.tw.dry < 8 ? 1 : S.tw.dry < 12 ? 2 : 3, done: S => S.tw.dry != null || S.tw.t >= 15.9,
      now: 'Set the gold hand to your exact time, then compare it with the model and the town.', why: S => { const m = modelOf(S).dry; return (S.tw.dry != null ? 'It ran dry at ' + clockOf(S.tw.dry) + '. ' : '') + (m != null ? 'The model said ' + clockOf(m) + ' at the start, before anyone had to go thirsty. That is why we build models.' : ''); } },
    diagram: { ask: 'The tap runs in and the hole runs out. If you leave them both alone, what will the water level do?', options: [{ v: 'empty', label: 'Empty completely' }, { v: 'settle', label: 'Settle and stay' }, { v: 'over', label: 'Rise to the brim' }], answer: S => S.col.h > COL.H - 0.002 ? 'over' : S.col.h < COL.zo + 0.006 ? 'empty' : 'settle', done: S => S.col.t > 5 && (Math.abs(S.col.q.dhdt) < 6e-5 || S.col.h > COL.H - 0.002),
      now: 'Watch the two arrows on the board. Open or shut any valve you like.', why: S => 'The level stops where the flow in equals the flow out: ' + (S.col.h * 100).toFixed(0) + ' cm here. Less depth pushes the water out more slowly, so the two flows meet.' },
    scale: { ask: S => 'The copy is ' + S.p.model + ' times smaller in every way. Both start together. How much sooner will the copy be half empty?', options: S => [{ v: 'M', label: S.p.model + ' times sooner' }, { v: 'R', label: 'Sooner, but not ' + S.p.model + ' times' }, { v: 'N', label: 'It will never get there' }], answer: S => S.mini.half == null ? 'N' : S.col.half / S.mini.half > 0.85 * S.p.model ? 'M' : 'R', done: S => S.mini && ((S.col.half != null && S.mini.half != null) || (S.mini.stall != null && S.mini.half == null && S.col.half != null)),
      why: S => S.mini.half == null ? 'Water clings to a tiny hole. That pull does not shrink with the copy, so the copy stopped.' : 'It was only ' + (S.col.half / S.mini.half).toFixed(1) + ' times sooner. The copy is less deep, so its jet is slower too. Time does not shrink like length.' },
    leaves: { ask: 'The model holds four real effects. Which one will spoil the model most if you leave it out?', options: [{ v: 'vena', label: 'The jet narrows' }, { v: 'visc', label: 'The water is a little sticky' }, { v: 'tension', label: 'The surface pulls' }, { v: 'evap', label: 'Water dries up' }], answer: S => effects(S).rows.reduce((a, b) => Math.abs(b.dt) > Math.abs(a.dt) ? b : a).k, done: S => Object.keys(S.tried || {}).length >= 4,
      now: 'Pull out each block in turn. Its tube fills to show how much the answer changes.', why: S => 'Leaving out the narrowing jet changes the emptying time by ' + Math.abs(effects(S).rows[0].dt).toFixed(0) + ' %. The others hardly matter, so a good model can leave them out on purpose.' },
    revise: { ask: 'Three models want to describe this falling level. Which will leave only random noise when you compare it with the sensor?', options: [{ v: 'const', label: 'It falls steadily' }, { v: 'prop', label: 'It fades away' }, { v: 'sqrt', label: 'It follows the square root' }], answer: 'sqrt', done: S => S.col.stall != null && S.p.fam === 'sqrt' && !S.p.validate, now: 'Press each key while the column drains and look at what is left over.', why: 'A bend in what is left over means the shape is wrong. Only the square-root model leaves no pattern. Now lift the tap and test it on a new run.' }
  };
  const PLAIN = {
    why: 'water left = full tower − everything the town has used so far. The model adds up the town’s use one minute at a time.',
    diagram: S => 'change in the stock each second = flow in − all the flows out. Now: <b>' + (S.col.q.qin * 1e6).toFixed(1) + '</b> − <b>' + ((S.col.q.dr.Q + S.col.q.lk.Q + S.col.q.ev) * 1e6).toFixed(1) + '</b> mL.',
    scale: 'The deeper the water, the faster it is pushed out. A copy is less deep, so its water leaves more slowly, and time shrinks less than length does.',
    leaves: 'A model is simpler than the real thing on purpose. Leave something out if your answer hardly changes. Keep it if the answer does.',
    revise: 'left over = what the sensor read − what the model said. If that looks random, the model has the right shape. If it bends, change the model.'
  };

  /* ============================================================
     PLOTS
     ============================================================ */
  function levelPlot(S, g) {
    const K = kit(), p = S.p, t = th(g);
    if (p.setup === 'why') return towerPlot(S, g);
    const V = S.col, D = S.data;
    const tEnd = Math.max(30, V.t, p.setup === 'leaves' ? (leavesModel(S).stall || 0) * 1.05 : 0, p.setup === 'revise' && p.validate ? 240 : 0);
    const ax = K.secAxis(0, tEnd);
    const items = [{ c: '#E7EDFB', dot: true, label: 'sensor readings' }];
    if (p.setup === 'leaves') items.push({ c: '#FFD36B', label: 'the model' });
    if (p.setup === 'revise') items.push({ c: '#FFD36B', label: FAMILY[p.fam].name.toLowerCase() });
    if (p.setup === 'scale') items.push({ c: '#FFD36B', label: '1:' + p.model + ' copy, its time × √' + p.model });
    const Kk = K.plotKey(g, items);
    const P = g.Plot(Object.assign({ xmin: 0, xmax: tEnd, ymin: 0, ymax: 60, pad: { t: Kk.t },
      xlabel: ax.unit === 'min' ? 'time, minutes' : 'time, s', ylabel: 'level on the scale, cm', yfmt: v => v.toFixed(0) }, ax)).frame();
    Kk.draw(P);
    const ctx = g.ctx;
    P.clip(() => {
      if (p.setup === 'leaves') { const lm = leavesModel(S); P.line(lm.pts.map(q => [q[0], q[1] * 100]), '#FFD36B', 2); }
      if (p.setup === 'revise' && fittedNow(S)) {
        const F = fittedNow(S);
        if (p.validate) P.line(predictWith(F, V.h0 - COL.zo, p.qv / 60000 / V.A, tEnd).map(q => [q[0], (q[1] + COL.zo) * 100]), '#FFD36B', 2);
        else { const pts = []; for (let tt = 0; tt <= tEnd; tt += tEnd / 200) pts.push([tt, (F.pred(tt) + COL.zo) * 100]); P.line(pts, '#FFD36B', 2); }
      }
      if (p.setup === 'scale' && S.mini) {
        const M = S.mini, s = Math.sqrt(M.s);
        P.line(S.miniData.map(q => [q.t * s, (q.h - M.zo) / M.head0 * (V.head0) * 100 + COL.zo * 100]), '#FFD36B', 2);
      }
      ctx.fillStyle = '#E7EDFB';
      const every = Math.max(1, Math.floor(D.length / 400));
      D.forEach((d, i) => { if (i % every === 0) { ctx.beginPath(); ctx.arc(P.X(d.t), P.Y(d.h * 100), 1.6, 0, TAU); ctx.fill(); } });
    });
    // revise: the residual strip under the curve
    if (p.setup === 'revise' && p.resid && fittedNow(S) && !p.validate) {
      const F = fittedNow(S), y0 = P.Y(8), ys = 36;
      ctx.save(); ctx.fillStyle = 'rgba(8,12,22,.75)'; ctx.fillRect(P.x0 + 1, y0 - ys, P.x1 - P.x0 - 2, ys * 2);
      ctx.strokeStyle = 'rgba(120,140,180,.4)'; ctx.beginPath(); ctx.moveTo(P.x0, y0); ctx.lineTo(P.x1, y0); ctx.stroke();
      ctx.fillStyle = F.random ? '#7BE08A' : '#FBBF24';
      D.forEach(d => { const e = d.h - COL.zo - F.pred(d.t); if (d.h - COL.zo > 0.004) ctx.fillRect(P.X(d.t) - 1, y0 - clamp(e * 1000 * 4, -ys, ys) - 1, 2, 2); });
      ctx.fillStyle = t['text-2']; ctx.font = '500 9px "IBM Plex Mono",monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('residuals (data − model), ×4: ' + (F.random ? 'noise' : 'a pattern'), P.x0 + 6, y0 - ys + 3);
      ctx.restore();
    }
  }
  function towerPlot(S, g) {
    const K = kit(), p = S.p, tw = S.tw, m = modelOf(S);
    const Kk = K.plotKey(g, [{ c: '#9FF0FF', label: 'the model, made at 18:00' }, { c: '#FFD27A', label: 'the real tower' }]);
    const P = g.Plot({ xmin: 0, xmax: 12, ymin: 0, ymax: 100, pad: { t: Kk.t }, xlabel: 'clock', ylabel: 'water in the tower, %',
      xticks: [0, 2, 4, 6, 8, 10, 12], xfmt: v => clockOf(v), yfmt: v => v.toFixed(0) }).frame();
    Kk.draw(P);
    P.clip(() => {
      P.line(m.pts.map(q => [q[0], 100 * q[1] / TOWER_V]), '#9FF0FF', 2, [6, 4]);
      P.line(tw.hist.map(q => [q[0], 100 * q[1] / TOWER_V]), '#FFD27A', 2.5);
      P.vline(tw.t, g.alpha(g.theme['text-2'], .5), [2, 3]);
      if (m.dry != null) P.dot(m.dry, 0, 4, '#9FF0FF');
      if (tw.dry != null) P.dot(tw.dry, 0, 5, '#FFD27A', g.alpha('#FFFFFF', .9));
    });
  }
  function secondPlot(S, g) {
    const K = kit(), p = S.p, t = th(g), ctx = g.ctx;
    if (p.setup === 'why') {
      const Kk = K.plotKey(g, [{ c: '#FFD27A', label: 'what the town uses' }, { c: '#9FF0FF', label: 'what the model thinks it uses', dash: [6, 4] }]);
      const P = g.Plot({ xmin: 0, xmax: 12, ymin: 0, ymax: Math.max(50, meanUse(p) * 2.2), pad: { t: Kk.t }, xlabel: 'clock', ylabel: 'm³ an hour',
        xticks: [0, 2, 4, 6, 8, 10, 12], xfmt: v => clockOf(v), yfmt: v => v.toFixed(0) }).frame();
      Kk.draw(P);
      const A = [], B = [];
      for (let x = 0; x <= 12; x += 0.1) { A.push([x, realUse(x, p)]); B.push([x, modelUse(x, p)]); }
      P.clip(() => { P.area(A, 0, g.alpha('#FFD27A', 0.12)); P.line(A, '#FFD27A', 2); P.line(B, '#9FF0FF', 2, [6, 4]); P.vline(S.tw.t, g.alpha(t['text-2'], .5), [2, 3]); });
      ctx.save(); ctx.font = '500 9.5px "IBM Plex Mono",monospace'; ctx.fillStyle = t['text-2']; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('the gap is the mains leaking: ' + (LEAKAGE * meanUse(p)).toFixed(0) + ' m³ an hour' + (p.leakModel ? ' — now in the model' : ' — not in the model'), P.x0 + 6, P.y1 + 4);
      ctx.restore();
      return;
    }
    if (p.setup === 'diagram') {
      // the flows over the run: what comes in, what goes out, and the difference that moves the level
      const D = S.data, V = S.col;
      const Kk = K.plotKey(g, [{ c: '#9FF0FF', label: 'in: tap' }, { c: '#7BE08A', label: 'out: hole' }, { c: '#FFB35C', label: 'out: leak' }, { c: '#E7EDFB', label: 'in − out', dash: [5, 3] }]);
      const tEnd = Math.max(30, V.t), ax = K.secAxis(0, tEnd), FH = S.flowHist;
      const ymax = Math.max(40, ...FH.map(q => Math.max(q.qin, q.dr, q.lk) * 1e6)) * 1.1;
      const ymin = Math.min(-ymax * 0.3, ...FH.map(q => (q.qin - q.dr - q.lk) * 1e6 * 1.15));
      const P = g.Plot(Object.assign({ xmin: 0, xmax: tEnd, ymin, ymax, pad: { t: Kk.t }, xlabel: ax.unit === 'min' ? 'time, minutes' : 'time, s', ylabel: 'mL/s', yfmt: v => v.toFixed(0) }, ax)).frame();
      Kk.draw(P);
      P.clip(() => {
        P.hline(0, g.alpha(t['text-3'], .6));
        P.line(FH.map(q => [q.t, q.qin * 1e6]), '#9FF0FF', 2);
        P.line(FH.map(q => [q.t, q.dr * 1e6]), '#7BE08A', 2);
        P.line(FH.map(q => [q.t, q.lk * 1e6]), '#FFB35C', 2);
        P.line(FH.map(q => [q.t, (q.qin - q.dr - q.lk) * 1e6]), '#E7EDFB', 1.5, [5, 3]);
      });
      void D;
      return;
    }
    if (p.setup === 'scale') {
      const SL = scaleLand(S);
      const Kk = K.plotKey(g, [{ c: '#FFD36B', dot: true, label: 'measured on each copy' }, { c: '#9FCBFF', label: 'time ∝ √size (Froude)', dash: [6, 4] }]);
      const P = g.Plot({ xmin: -1.4, xmax: 0, ymin: 0, ymax: 2.2, pad: { t: Kk.t }, xlabel: 'column height, m (log)', ylabel: 'half-time, s (log)',
        xticks: [-1, -0.5, 0], yticks: [0, 1, 2], xfmt: v => (Math.pow(10, v)).toFixed(v < -0.9 ? 2 : 1), yfmt: v => Math.pow(10, v).toFixed(0) }).frame();
      Kk.draw(P);
      const full = SL.pts[0];
      P.clip(() => {
        const l0 = Math.log10(full.L), t0 = Math.log10(full.t);
        P.line([[-1.4, t0 + 0.5 * (-1.4 - l0)], [0, t0 + 0.5 * (0 - l0)]], '#9FCBFF', 1.5, [6, 4]);
        SL.pts.forEach(q => {
          if (q.t != null) P.dot(Math.log10(q.L), Math.log10(q.t), q.s === S.p.model || q.s === 1 ? 5 : 3.5, '#FFD36B', q.s === S.p.model ? g.alpha('#FFFFFF', .9) : null);
          else P.dot(Math.log10(q.L), 2.1, 4, '#FB7185');
        });
      });
      ctx.save(); ctx.font = '500 9.5px "IBM Plex Mono",monospace'; ctx.textBaseline = 'middle';
      SL.pts.forEach(q => { const x = P.X(Math.log10(q.L)), y = q.t != null ? P.Y(Math.log10(q.t)) : P.Y(2.1); ctx.fillStyle = q.t != null ? t['text-2'] : '#FB7185'; ctx.textAlign = 'left'; ctx.fillText(q.s === 1 ? 'full' : '1:' + q.s + (q.t == null ? ' never' : ''), x + 7, y - 8); });
      ctx.restore();
      return;
    }
    if (p.setup === 'leaves') {
      const X = effects(S);
      const Kk = K.plotKey(g, [{ c: 'rgba(123,224,138,.8)', box: true, label: 'change in drain time if left out' }], 'drain time with everything: ' + X.t0.toFixed(1) + ' s');
      // a log axis done by hand: plot log10(|Δ|)
      const P2 = g.Plot({ xmin: -0.5, xmax: 3.5, ymin: -4, ymax: 2, pad: { t: Kk.t, b: 40 }, xlabel: '', ylabel: 'change, % (log)', xticks: [], yticks: [-4, -3, -2, -1, 0, 1, 2], yfmt: v => (Math.pow(10, v) >= 1 ? Math.pow(10, v).toFixed(0) : String(Math.pow(10, v))) }).frame();
      Kk.draw(P2);
      const on = { vena: S.p.vena, visc: S.p.visc, tension: S.p.tension, evap: S.p.mEvap };
      X.rows.forEach((r, i) => {
        const v = Math.log10(Math.max(1e-4, Math.abs(r.dt)));
        P2.clip(() => P2.bar(i, v, 0.32, -4, on[r.k] ? 'rgba(123,224,138,.8)' : 'rgba(110,120,140,.45)'));
        ctx.save(); ctx.font = '500 9px "IBM Plex Mono",monospace'; ctx.fillStyle = t['text-2']; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText(['vena contracta', 'viscosity', 'surface tension', 'evaporation'][i], P2.X(i), P2.y0 + 6);
        ctx.fillText(Math.abs(r.dt) < 0.001 ? '< 0.001 %' : (Math.abs(r.dt) >= 1 ? Math.abs(r.dt).toFixed(0) : Math.abs(r.dt).toPrecision(1)) + ' %', P2.X(i), P2.y0 + 18);
        ctx.restore();
      });
      return;
    }
    // revise: drain time against start head, log–log — the slope names the law
    const LD = landscape(S), F = fittedNow(S);
    const Kk = K.plotKey(g, [{ c: '#E7EDFB', dot: true, label: 'the column, measured' }, { c: '#FFD36B', label: FAMILY[p.fam].name.toLowerCase() + ', fitted' }]);
    const P = g.Plot({ xmin: -1.4, xmax: -0.2, ymin: 1, ymax: 2.6, pad: { t: Kk.t }, xlabel: 'start head, m (log)', ylabel: 'drain time, s (log)',
      xticks: [-1.3, -1, -0.7, -0.3], yticks: [1, 1.5, 2, 2.5], xfmt: v => Math.pow(10, v).toFixed(2), yfmt: v => Math.pow(10, v).toFixed(0) }).frame();
    Kk.draw(P);
    P.clip(() => {
      if (F) {
        const law = y0 => p.fam === 'const' ? y0 / F.k : p.fam === 'sqrt' ? Math.sqrt(y0) / F.k : Math.log(y0 / 0.003) / F.k;
        const pts = []; for (let x = -1.4; x <= -0.2; x += 0.02) { const tt = law(Math.pow(10, x)); if (tt > 0) pts.push([x, Math.log10(tt)]); }
        P.line(pts, '#FFD36B', 2);
      }
      LD.pts.forEach(q => { if (q[1]) P.dot(Math.log10(q[0]), Math.log10(q[1]), 3.5, '#E7EDFB'); });
    });
    const a = LD.pts[1], b = LD.pts[LD.pts.length - 1];
    const slope = (Math.log10(b[1]) - Math.log10(a[1])) / (Math.log10(b[0]) - Math.log10(a[0]));
    ctx.save(); ctx.font = '500 9.5px "IBM Plex Mono",monospace'; ctx.fillStyle = t['text-2']; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
    ctx.fillText('measured slope ' + slope.toFixed(2) + ' · constant 1 · √ 0.5 · ∝ level: not a line', P.x1 - 4, P.y0 - 4);
    ctx.restore();
  }

  /* ============================================================
     READOUTS AND EQUATIONS
     ============================================================ */
  const cm = h => (h * 100).toFixed(1);
  function readouts(S) {
    const p = S.p, V = S.col, q = V.q;
    if (p.setup === 'why') {
      const tw = S.tw, m = modelOf(S);
      return [
        { label: 'Tower', value: (100 * tw.V / TOWER_V).toFixed(0), unit: '%', flag: tw.V / TOWER_V < 0.15 ? 'crit' : tw.V / TOWER_V < 0.35 ? 'warn' : 'accent', hint: tw.V.toFixed(0) + ' m³ of 1131' },
        { label: 'Clock', value: clockOf(tw.t), hint: 'the pump failed at 18:00' },
        { label: 'Town uses now', value: realUse(tw.t, p).toFixed(0), unit: 'm³/h', hint: 'of which leaks ' + (LEAKAGE * meanUse(p)).toFixed(0) },
        { label: 'Model: dry at', value: m.dry != null ? clockOf(m.dry) : 'after 10:00', flag: 'accent', hint: m.steps + ' steps of one minute' },
        { label: 'Real: dry at', value: tw.dry != null ? clockOf(tw.dry) : '—', flag: tw.dry != null ? 'crit' : '', hint: tw.dry != null ? 'the taps ran dry' : 'the evening is still running' },
        { label: 'Your prediction', value: clockOf(p.guess), hint: tw.dry != null ? 'you were ' + Math.abs(Math.round((p.guess - tw.dry) * 60)) + ' min ' + (p.guess > tw.dry ? 'late' : 'early') : 'drag the gold hand on the town clock' },
        { label: 'Model error', value: tw.dry != null && m.dry != null ? ((m.dry - tw.dry) * 60).toFixed(0) : '—', unit: 'min', hint: p.leakModel ? 'leaks are in the model' : 'the model leaves out the leaks' }
      ];
    }
    const base = [
      { label: 'Level', value: cm(V.h), unit: 'cm', flag: 'accent', hint: 'the sensor reads ' + (S.data.length ? cm(S.data[S.data.length - 1].h) : '—') + ' cm' },
      { label: 'Stopwatch', value: V.t.toFixed(1), unit: 's', hint: V.stall != null ? 'the jet stopped at ' + V.stall.toFixed(1) + ' s' : 'running' }
    ];
    if (p.setup === 'diagram') return base.concat([
      { label: 'Flow in (tap)', value: (q.qin * 1e6).toFixed(1), unit: 'mL/s', hint: p.tap ? (p.qin).toFixed(1) + ' L/min on the meter' : 'tap closed' },
      { label: 'Out: the hole', value: (q.dr.Q * 1e6).toFixed(1), unit: 'mL/s', hint: 'jet at ' + q.dr.v.toFixed(2) + ' m/s' },
      { label: 'Out: the leak', value: (q.lk.Q * 1e6).toFixed(2), unit: 'mL/s', hint: p.leak ? (V.h > COL.leakZ ? 'water above the leak' : 'water below it: nothing') : 'taped over' },
      { label: 'Evaporation', value: (q.ev * 1e9).toFixed(2), unit: 'µL/s', hint: p.evap ? 'off the surface' : 'lid on' },
      { label: 'Level changes', value: (q.dhdt * 1000).toFixed(2), unit: 'mm/s', flag: q.dhdt > 0 ? 'ok' : '', hint: '(in − out) ÷ area' }
    ]);
    if (p.setup === 'scale') {
      const M = S.mini;
      return base.concat([
        { label: 'Copy scale', value: '1:' + M.s, hint: 'hole ' + (p.dmm / M.s).toFixed(2) + ' mm' },
        { label: 'Full half-time', value: V.half != null ? V.half.toFixed(1) : '—', unit: 's' },
        { label: 'Copy half-time', value: M.half != null ? M.half.toFixed(1) : M.stall != null ? 'never' : '—', unit: M.half != null ? 's' : '', flag: M.stall != null && M.half == null ? 'crit' : '' },
        { label: 'Full ÷ copy', value: V.half != null && M.half != null ? (V.half / M.half).toFixed(2) : '—', flag: 'accent', hint: V.half != null && M.half != null ? '√' + M.s + ' = ' + Math.sqrt(M.s).toFixed(2) : 'how many times sooner the copy got there' },
        { label: 'Held up by surface pull', value: (hole(1, M.d, ALL).hs * 1000).toFixed(1), unit: 'mm', hint: 'of water, in the copy' }
      ]);
    }
    if (p.setup === 'leaves') {
      const lm = leavesModel(S), X = effects(S);
      return base.concat([
        { label: 'Model: empty at', value: lm.stall != null ? lm.stall.toFixed(2) : '—', unit: 's', flag: 'accent' },
        { label: 'Apparatus', value: X.t0.toFixed(2), unit: 's', hint: 'measured, every effect' },
        { label: 'Model error', value: lm.stall != null ? ((lm.stall - X.t0) / X.t0 * 100).toFixed(2) : '—', unit: '%', flag: lm.stall != null && Math.abs(lm.stall - X.t0) / X.t0 > 0.05 ? 'warn' : 'ok' },
        { label: 'The jet is as wide as', value: (100 * (q.dr.Cd || 0)).toFixed(0), unit: '% of the hole', hint: 'it narrows just outside the edge' },
        { label: 'Jet speed', value: q.dr.v.toFixed(2), unit: 'm/s', hint: 'range ' + (q.dr.v * Math.sqrt(2 * (PLAT + COL.zo) / G) * 100).toFixed(0) + ' cm' }
      ]);
    }
    const F = fittedNow(S);
    return base.concat([
      { label: 'Model', value: FAMILY[p.fam].name.replace('Outflow ', ''), hint: FAMILY[p.fam].law },
      { label: 'Misses by', value: F ? (F.rms * 1000).toFixed(1) : '—', unit: 'mm', flag: F ? (F.random ? 'ok' : 'warn') : '', hint: 'a typical miss, reading by reading' },
      { label: 'What is left over', value: F ? (F.random ? 'noise' : 'a pattern') : '—', flag: F ? (F.random ? 'ok' : 'warn') : '', hint: F ? F.runs + ' sign changes in ' + F.n : '' },
      { label: 'Predicts empty at', value: F ? (F.empty < Infinity ? F.empty.toFixed(0) : 'never') : '—', unit: F && F.empty < Infinity ? 's' : '', hint: p.validate ? 'fitted to the tap-off run' : 'fitted to this run' },
      { label: 'Tap (validation)', value: p.validate ? p.qv.toFixed(1) : 'off', unit: p.validate ? 'L/min' : '', hint: p.validate ? Math.abs(V.q.dhdt) < 1.2e-4 ? 'the column has settled at ' + cm(V.h) + ' cm' : 'the column is still moving' : 'switch it on to test the model' }
    ]);
  }
  function equation(S) {
    const p = S.p, V = S.col, q = V.q;
    if (p.setup === 'why') {
      const tw = S.tw;
      return E.v('V') + '(t) ' + E.op('=') + ' ' + E.n(TOWER_V, 'm³') + ' ' + E.op('−') + ' ' + E.v('∫') + E.sub('18:00') + ' ' + E.v('Q') + E.sub('town') + ' ' + E.v('dt') + ' ' + E.op('=') + ' ' +
        E.n(Math.max(0, tw.V), 'm³') + ' at ' + clockOf(tw.t) +
        '<br><span style="font-size:12px;color:var(--text-3)">the model: ' + E.v('Q') + E.sub('town') + ' = ' + p.pop.toLocaleString('en') + ' people × ' + LITRES_PP + ' L a day × the hour’s share' +
        (p.saving ? ' × 0.75 after 21:00' : '') + (p.leakModel ? ' + ' + (LEAKAGE * meanUse(p)).toFixed(0) + ' m³/h of leaks' : '') + '</span>';
    }
    if (p.setup === 'diagram') {
      const fl = valves(p);
      const terms = [];
      if (fl.tap) terms.push(E.n(q.qin * 1e6, 'mL/s') + E.sub('tap'));
      if (fl.drain) terms.push(E.op('−') + ' ' + E.n(q.dr.Q * 1e6, 'mL/s') + E.sub('hole'));
      if (fl.leak) terms.push(E.op('−') + ' ' + E.n(q.lk.Q * 1e6, 'mL/s') + E.sub('leak'));
      if (fl.evap) terms.push(E.op('−') + ' ' + E.n(q.ev * 1e6, 'mL/s') + E.sub('evaporation'));
      return E.v('A') + '·' + E.v('dh/dt') + ' ' + E.op('=') + ' ' + (terms.length ? terms.join(' ') : '0') + ' ' + E.op('=') + ' ' + E.n(q.dhdt * V.A * 1e6, 'mL/s') +
        '<br><span style="font-size:12px;color:var(--text-3)">each arrow in the diagram is one term; ' + E.v('A') + ' = ' + (V.A * 1e4).toFixed(1) + ' cm², so the level moves ' + (q.dhdt * 1000).toFixed(3) + ' mm every second</span>';
    }
    if (p.setup === 'scale') {
      const M = S.mini;
      return E.frac(E.v('t') + E.sub('full'), E.v('t') + E.sub('copy')) + ' ' + E.op('=') + ' ' + E.frac('√' + E.v('L') + E.sub('full'), '√' + E.v('L') + E.sub('copy')) + ' ' + E.op('=') + ' √' + E.n(M.s, '') + ' ' + E.op('=') + ' ' + E.n(Math.sqrt(M.s), '') +
        (V.half != null && M.half != null ? ' · measured ' + E.n(V.half / M.half, '') : '') +
        '<br><span style="font-size:12px;color:var(--text-3)">speeds go as √(depth) — ' + E.v('v') + ' = √(2' + E.v('g') + E.v('h') + ') — so times go as length ÷ speed ∝ √' + E.v('L') + '</span>';
    }
    if (p.setup === 'leaves') {
      const parts = [];
      parts.push(p.vena ? E.v('C') + E.sub('d') + (p.visc ? '(' + E.v('Re') + ')' : '=0.61') : E.v('C') + E.sub('d') + '=1');
      return E.v('A') + '·' + E.v('dh/dt') + ' ' + E.op('=') + ' ' + E.op('−') + ' ' + parts[0] + '·' + E.v('a') + '·√(2' + E.v('g') + '(' + E.v('h') + (p.tension ? ' ' + E.op('−') + ' ' + E.v('h') + E.sub('σ') : '') + '))' +
        (p.mEvap ? ' ' + E.op('−') + ' ' + E.v('E') + '·' + E.v('A') : '') +
        '<br><span style="font-size:12px;color:var(--text-3)">now: ' + E.v('C') + E.sub('d') + ' = ' + (q.dr.Cd || 0).toFixed(3) + ' · ' + E.v('h') + E.sub('σ') + ' = 2σ/(ρ' + E.v('g') + E.v('d') + ') = ' + (hole(1, V.d, ALL).hs * 1000).toFixed(2) + ' mm · ' + E.v('E') + ' = 2 mm a day</span>';
    }
    const F = fittedNow(S);
    const law = p.fam === 'const' ? E.v('dh/dt') + ' ' + E.op('=') + ' ' + E.op('−') + E.n(F ? F.k * 1000 : 0, 'mm/s') :
      p.fam === 'prop' ? E.v('dh/dt') + ' ' + E.op('=') + ' ' + E.op('−') + E.n(F ? F.k : 0, 'per s') + '·' + E.v('h') :
      E.v('dh/dt') + ' ' + E.op('=') + ' ' + E.op('−') + E.n(F ? 2 * F.k : 0, 'm½/s') + '·√' + E.v('h');
    return law + (p.validate ? ' ' + E.op('+') + ' ' + E.frac(E.v('Q') + E.sub('tap'), E.v('A')) : '') +
      '<br><span style="font-size:12px;color:var(--text-3)">' + (F ? 'fitted to ' + F.n + ' readings; misses them by ' + (F.rms * 1000).toFixed(1) + ' mm' : 'waiting for readings') + '</span>';
  }

  /* ============================================================
     REGISTRATION
     ============================================================ */
  L.register({
    id: 'g6a-draining-tank',
    grade: 6, unit: '6A', topics: ['A3'],
    subject: 'engineering',
    name: 'The Draining Tank — Building, Testing and Revising a Model',
    chapter: 'Systems and Subsystems',
    exams: ['NGSS SEP · Developing and Using Models', 'NGSS CCC · Systems and System Models', 'CAST'],
    weight: 'Models',
    is3D: true,
    autoplay: true,
    bloom: false,
    stageHint: S => 'Drag to turn · scroll to zoom' + (S.p.setup === 'why' ? ' · 21 minutes pass each second' : ' · played ' + FASTER + ' times faster than life'),
    lede: 'A clear column of water drains through a sharp-edged hole into a tray, watched by an ultrasonic sensor. ' +
      '<b>The apparatus obeys the real physics</b> — Torricelli’s law, the jet narrowing to 61 % of the hole, a ' +
      'coefficient that drifts with speed, surface tension holding the last of the water. <b>Your models are simpler</b>, ' +
      'and they are judged only against what the sensor reads: answer the town’s question before the town can, turn a ' +
      'diagram into an equation, shrink the apparatus and see what does not shrink with it, leave things out on purpose, ' +
      'and fit, test and revise.',

    params: preset({}),
    presets: [
      { name: 'The town’s tower: the pump fails at 18:00', params: preset({}) },
      { name: 'Water saving announced at 21:00', params: preset({ saving: true }) },
      { name: 'Tap and hole together: the level settles', params: preset({ setup: 'diagram', qin: 1.5, h0: 30 }) },
      { name: 'A leak halfway up', params: preset({ setup: 'diagram', tap: false, leak: true, h0: 55 }) },
      { name: 'The 1:4 copy', params: preset({ setup: 'scale', model: 4 }) },
      { name: 'Too small: the 1:10 copy', params: preset({ setup: 'scale', model: 10 }) },
      { name: 'Leave out the narrowing jet', params: preset({ setup: 'leaves', vena: false }) },
      { name: 'Fit a straight line and test it', params: preset({ setup: 'revise', fam: 'const' }) },
      { name: 'The square-root law, tested with the tap on', params: preset({ setup: 'revise', fam: 'sqrt', validate: true, qv: 2 }) }
    ],

    controls: [
      { group: 'Set-up', items: [
        { key: 'setup', type: 'select', label: 'Experiment', restructure: true, options: SETUPS } ] },
      { group: 'The town', when: is('why'), items: [
        { key: 'guess', label: 'Your prediction: the taps run dry at', min: 0, max: 12, step: 0.25, fmt: v => clockOf(v) },
        { key: 'pop', label: 'People the tower serves', min: 5000, max: 40000, step: 1000, fmt: v => v.toLocaleString('en'), restructure: true },
        { key: 'saving', type: 'toggle', label: 'Ask everyone to save water from 21:00', restructure: true },
        { key: 'leakModel', type: 'toggle', label: 'Put the leaking mains into the model' } ] },
      { group: 'The column', when: among('diagram', 'leaves', 'revise'), items: [
        { key: 'h0', label: 'Start level', min: 10, max: 58, step: 1, unit: 'cm', fmt: v => v.toFixed(0), restructure: true },
        { key: 'dmm', label: 'Hole diameter', min: 3, max: 10, step: 0.5, unit: 'mm', fmt: v => v.toFixed(1), restructure: true } ] },
      { group: 'The column', when: is('scale'), items: [
        { key: 'dmm', label: 'Hole diameter (full size)', min: 3, max: 10, step: 0.5, unit: 'mm', fmt: v => v.toFixed(1), restructure: true },
        { key: 'model', type: 'select', label: 'The copy', restructure: true, options: [
          { value: 2, label: '1:2' }, { value: 4, label: '1:4' }, { value: 10, label: '1:10' }] } ] },
      { group: 'Valves in the diagram', when: is('diagram'), items: [
        { key: 'tap', type: 'toggle', label: 'Tap open' },
        { key: 'qin', label: 'Tap flow', min: 0.2, max: 3, step: 0.1, unit: 'L/min', fmt: v => v.toFixed(1), when: S => S.p.tap },
        { key: 'drain', type: 'toggle', label: 'Hole at the base open' },
        { key: 'leak', type: 'toggle', label: 'Leak at 30 cm open' },
        { key: 'evap', type: 'toggle', label: 'Surface open to the air' } ] },
      { group: 'What the model includes', when: is('leaves'), items: [
        { key: 'vena', type: 'toggle', label: 'The jet narrows after the hole' },
        { key: 'visc', type: 'toggle', label: 'Water is a little sticky (viscosity)', when: S => S.p.vena },
        { key: 'tension', type: 'toggle', label: 'Surface pull (surface tension)' },
        { key: 'mEvap', type: 'toggle', label: 'Evaporation' } ] },
      { group: 'The model to fit', when: is('revise'), items: [
        { key: 'fam', type: 'select', label: 'Model', restructure: false, options: [
          { value: 'const', label: 'Constant outflow' }, { value: 'prop', label: 'Outflow ∝ level' }, { value: 'sqrt', label: 'Outflow ∝ √level' }] },
        { key: 'validate', type: 'toggle', label: 'Test it: run again with the tap on', restructure: true },
        { key: 'qv', label: 'Tap flow for the test', min: 0.5, max: 3, step: 0.1, unit: 'L/min', fmt: v => v.toFixed(1), restructure: true, when: S => S.p.validate } ] },
      { group: 'Display', when: is('revise'), items: [
        { key: 'resid', type: 'toggle', label: 'Show the residuals', display: true, when: S => !S.p.validate } ] }
    ],

    setup,
    step,
    drawStage,
    onDrag,

    plots: [
      { title: S => S.p.setup === 'why' ? 'Water in the tower — the model, and the evening as it happens' : 'The level, read by the sensor' + (S.p.setup === 'revise' ? ' — and the model fitted to it' : S.p.setup === 'leaves' ? ' — and the model' : S.p.setup === 'scale' ? ' — and the copy, its time scaled' : ''),
        draw(S, g) { levelPlot(S, g); } },
      { title: S => ({ why: 'What the town uses, hour by hour', diagram: 'The flows: what comes in, what goes out', scale: 'Half-time against size, measured on every copy', leaves: 'How much each effect changes the drain time', revise: 'Drain time against start height — the slope names the law' })[S.p.setup],
        draw(S, g) { secondPlot(S, g); } }
    ],

    readouts,
    predict: PREDICT,
    plain: S => { if (!S.col) return ''; const q = PLAIN[S.p.setup]; return typeof q === 'function' ? q(S) : q; },
    equation,
    eqNote: S => EQ_NOTE[S.p.setup],

    problems: [
      { source: 'CAST pattern · using a model to predict',
        q: 'The pump fails at 18:00 with the tower full, serving 20,000 people. How many hours after that does the model say the taps run dry?',
        params: preset({}),
        predict: { label: 'hours', unit: 'h', tol: 0.12 },
        measure: S => towerModel(S.p).dry,
        working: 'The model is one stock and one flow: 1131 m³ in the tower, and the town taking about 125 m³ an hour on average — more in the ' +
          'evening peak, much less overnight. Stepping it a minute at a time gives the answer in under a millisecond, long before 18:00 turns into ' +
          'midnight. Nobody could have tested it on the real tower without leaving the town dry. It says the tower is empty at 04:32, after <b>10.5 h</b>.' },
      { source: 'NGSS · models as diagrams and equations',
        q: 'The tap pours 1.5 L/min into the column and the 6 mm hole drains it. At what level on the scale does the water settle?',
        params: preset({ setup: 'diagram', qin: 1.5, h0: 30 }),
        predict: { label: 'level', unit: 'cm', tol: 0.15 },
        measure: S => steadyLevel(S.p.dmm, S.p.qin / 60000, ALL) * 100,
        working: 'In the diagram the level stops moving when the arrow in equals the arrows out: 25 mL/s = Cd·a·√(2gh). With Cd = 0.61 and a 6 mm hole ' +
          '(0.283 cm²), the jet must leave at 1.45 m/s, which needs about 11 cm of water over the hole — so the level settles near <b>12 cm</b> on the scale.' },
      { source: 'NGSS · physical and digital models',
        q: 'The full column’s head falls to half in about 42 s. How long does the 1:4 copy take?',
        params: preset({ setup: 'scale', model: 4 }),
        predict: { label: 'half-time', unit: 's', tol: 0.12 },
        measure: S => halfTime(S.p.dmm, 0.5 / 4, ALL, 4),
        working: 'Not 42 ÷ 4. Water leaves at a speed set by √(depth), and the copy is a quarter as deep, so its jet is half as fast while its ' +
          'column is a quarter as tall: time goes as √(size), and √4 = 2. About <b>21 s</b> — slightly more, because the tiny hole feels ' +
          'viscosity and surface tension that do not shrink with it.' },
      { source: 'NGSS · what a model leaves out',
        q: 'Leave the vena contracta out of the model (the jet as wide as the hole, Cd = 1). By how many percent does the predicted drain time change?',
        params: preset({ setup: 'leaves', vena: false }),
        predict: { label: 'change', unit: '%', tol: 0.12 },
        measure: S => { const t0 = drainTime(S.p.dmm, S.p.h0 / 100, ALL), t1 = drainTime(S.p.dmm, S.p.h0 / 100, Object.assign({}, ALL, { vena: false })); return (t1 - t0) / t0 * 100; },
        working: 'About <b>−39 %</b>. A real jet narrows to 61 % of the hole just outside it, so only 0.61 as much water gets through as a naive model thinks; ' +
          'leave that out and the model drains the column in 0.61 of the time. Evaporation, by contrast, changes the answer by a thousandth of a percent — ' +
          'leaving it out costs nothing.' },
      { source: 'NGSS · build, test and revise',
        q: 'Fit the square-root model to the run from 50 cm, then open the tap at 2 L/min. At what level on the scale does the column settle?',
        params: preset({ setup: 'revise', fam: 'sqrt', validate: true, qv: 2 }),
        predict: { label: 'level', unit: 'cm', tol: 0.1 },
        measure: S => steadyLevel(S.p.dmm, S.p.qv / 60000, ALL) * 100,
        working: 'The square-root model, fitted with the tap off, already knows how fast the hole drains at every depth; add the tap and it ' +
          'balances where 33 mL/s leaves through the hole — about <b>20 cm</b> on the scale. The straight-line model cannot balance at all and the ' +
          'proportional one settles in the wrong place: a better fit on the first run did not prove them, the new run did.' }
    ],

    walkthrough: [
      { title: '1 · A question you cannot test',
        ask: 'The tower’s pump fails at 18:00. Could the town find out when the taps run dry by waiting to see?',
        reveal: '<b>Only by leaving 20,000 people without water.</b> The model — one stock, one flow — answers at 18:00 in under a millisecond. ' +
          'Then watch the real evening: the taps run dry more than two hours before the model said. Something is missing from it.', params: preset({}) },
      { title: '2 · What the model left out',
        ask: 'Switch on “put the leaking mains into the model”. Why does the prediction move earlier?',
        reveal: '<b>Pipes leak day and night</b> — about an eighth of what the town uses, and at night that is a large share of the flow. ' +
          'With it added the model and the town agree to within minutes. A model is only as good as the flows it contains.', params: preset({ leakModel: true }) },
      { title: '3 · The diagram is the model',
        ask: 'Close the hole and open only the tap. Predict first: what does the level do, and what does the equation become?',
        reveal: '<b>It rises at a steady rate</b>: one arrow in, none out, so A·dh/dt = Q_tap. Each valve you click changes the apparatus, the ' +
          'diagram and the equation together — three forms of one model.', params: preset({ setup: 'diagram', drain: false, h0: 20 }) },
      { title: '4 · Where in balances out',
        ask: 'Open the hole again with the tap running. Does the level rise forever?',
        reveal: '<b>No — it settles.</b> The deeper the water, the faster the hole drains, until out equals in. A stock with an ' +
          'outflow that grows with it always finds a balance.', params: preset({ setup: 'diagram', qin: 1.5, h0: 30 }) },
      { title: '5 · A copy four times smaller',
        ask: 'The copy is a quarter the size in every length. Will it drain four times faster?',
        reveal: '<b>Twice as fast.</b> Time goes as the square root of size, because the jet’s speed does. Try 1:10: the copy stops with ' +
          '2.5 cm left — surface tension does not shrink with the copy. Physical models must be scaled with care; digital ones need no scaling.', params: preset({ setup: 'scale', model: 4 }) },
      { title: '6 · Leave things out on purpose',
        ask: 'Which matters more for the drain time: evaporation, or the jet narrowing as it leaves?',
        reveal: '<b>The narrowing, by a factor of about ten thousand.</b> Leave out evaporation and the answer moves by a thousandth of a percent; ' +
          'leave out the vena contracta and it is 39 % wrong. A good model keeps what matters for its question.', params: preset({ setup: 'leaves' }) },
      { title: '7 · A straight line almost fits',
        ask: 'Fit “constant outflow” to the draining column. It misses by only a few millimetres — is it a good model?',
        reveal: '<b>No.</b> Look at the residuals: they run in one long arc, which noise never does. The shape is wrong. Revise to ' +
          '“outflow ∝ √level” and they scatter like noise.', params: preset({ setup: 'revise', fam: 'const' }) },
      { title: '8 · Test on data it has never seen',
        ask: 'Open the tap at 2 L/min. Which model predicts where the new run settles?',
        reveal: '<b>Only the square-root model</b>, fitted with the tap off, predicts the level with the tap on. A model earns trust by ' +
          'predicting a run it was not fitted to.', params: preset({ setup: 'revise', fam: 'sqrt', validate: true, qv: 2 }) }
    ],

    quiz: [
      { q: 'Why did the town build a model of its water tower instead of testing it?',
        options: ['Models are always more accurate than tests', 'Testing would leave people without water, and the model answers first', 'The tower is too small to measure', 'Water towers cannot be measured'],
        answer: 1, why: 'Some questions cannot be tested safely or in time. A model answers at 18:00 what the real tower would only show at midnight — and costs nobody their water.' },
      { q: 'In a stock-and-flow diagram of the column, what does an arrow into the stock stand for?',
        options: ['The water in the column', 'A flow that adds water, like the tap', 'The height of the column', 'The time it takes to drain'],
        answer: 1, why: 'The stock is what builds up (the water in the column); each arrow is a flow in or out. The equation has one term per arrow.' },
      { q: 'A copy of the column is 1/4 of the size in every length. Its level falls to half in 21 s. About how long does the full column take?',
        options: ['5 s', '21 s', '42 s', '84 s'],
        answer: 2, why: 'Times scale as the square root of size: √4 = 2, so about 42 s. Multiplying by 4 is the trap.' },
      { q: 'Which effect can you leave out of a model of the draining column without changing the answer?',
        options: ['The jet narrowing (vena contracta)', 'Gravity', 'Evaporation from the surface', 'The size of the hole'],
        answer: 2, why: 'Evaporation moves the drain time by about a thousandth of a percent. The narrowing jet changes it by 39 %.' },
      { q: 'A model fits the data closely but its residuals form one long curve. What should you do?',
        options: ['Keep it: it fits well', 'Revise its shape and test the new model on new data', 'Collect less data', 'Delete the points that do not fit'],
        answer: 1, why: 'What a right model leaves over looks like noise. A long curve means the shape is wrong — revise, then test on a run the model was not fitted to.' }
    ],

    notes: '<b>Where this shows up.</b><ul>' +
      '<li>NGSS science and engineering practice <b>Developing and Using Models</b>: develop, use and revise a model to predict and explain.</li>' +
      '<li>NGSS cross-cutting concept <b>Systems and System Models</b>: models are tools with limits — they represent some parts and leave others out.</li>' +
      '<li>CAST items give a graph of data and several candidate models and ask which fits, what the model leaves out, or what a model predicts for a new case.</li></ul>' +
      '<div class="pyq"><em>Misconception to catch</em> “A model has to look like the thing.” The stock-and-flow diagram looks nothing like a column, and ' +
      'predicts it exactly.</div>' +
      '<div class="pyq"><em>Misconception to catch</em> “A smaller copy drains in proportion to its size.” It drains in proportion to the square ' +
      'root of its size — and a copy that is too small stops altogether.</div>' +
      '<div class="pyq"><em>Misconception to catch</em> “The model that fits best is right.” Only a test on data it has not seen shows that.</div>'
  });

  const EQ_NOTE = {
    why: 'A model of the tower is <b>one stock and one flow</b>: the water in the tank, and what the town draws from it. It is a ' +
      'simplification on purpose — no pipes, no houses, no people — and it still answers the question hours before the tower could.',
    diagram: 'Every arrow in the diagram is a term in the equation, and every term is a valve on the bench. The stock changes by ' +
      '<b>everything in minus everything out</b>; divide by the column’s area to get how fast the level moves.',
    scale: 'A copy keeps the shape but not the physics of every effect. Gravity-driven flow scales with <b>√size</b> (the Froude ' +
      'rule); viscosity and surface tension do not scale at all, which is why a copy that is too small stops working like the original.',
    leaves: 'The apparatus always has all four effects. The model has the ones you leave in. <b>A model is simpler than the thing ' +
      'on purpose</b> — the skill is knowing which simplifications change the answer to your question and which do not.',
    revise: 'Fit a model, then look at what it misses. If what is left over scatters like the sensor’s own noise, the shape is right; ' +
      'if it runs in long arcs mean it is wrong. <b>Then test it on a run it has never seen.</b>'
  };

  const MODEL = { cdOf, hole, vessel, advance, drainTime, halfTime, steadyLevel, fit, towerModel, TOWER_V, COL, ALL, BASE: () => BASE };
  L.models = L.models || {};
  L.models['g6a-draining-tank'] = MODEL;
})(window.InsightLab);
