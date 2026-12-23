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
    V.half = null; V.stall = null; V.q = { qin: 0, dr: { Q: 0, v: 0 }, lk: { Q: 0, v: 0 }, ev: 0, over: 0 };
    return V;
  }
  function flowsOf(V, h, fx, fl, Qin) {
    const dr = fl.drain ? hole(h - V.zo, V.d, fx) : { Q: 0, v: 0, Cd: 0, Re: 0, hs: 0 };
    const lk = fl.leak ? hole(h - V.leakZ, V.leakD, fx) : { Q: 0, v: 0, Cd: 0, Re: 0, hs: 0 };
    const ev = fl.evap && fx.evap ? EVAP * V.A : 0;
    const qin = fl.tap ? Qin : 0;
    const net = qin - dr.Q - lk.Q - ev, over = h >= V.H - 1e-9 && net > 0 ? net : 0;   // a full column spills what it cannot hold
    return { qin, dr, lk, ev, over, dhdt: (net - over) / V.A };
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
      const b = flowsOf(V, clamp(V.h + a.dhdt * h1 / 2, 0, a.over ? V.H : V.H - 1e-7), fx, fl, Qin);
      V.h = clamp(V.h + b.dhdt * h1, 0, V.H);
      V.caught += (b.dr.Q + b.over) * h1; V.leaked += b.lk.Q * h1;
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
  /* leaves: the time for the water to fall to a red mark 5 cm up the scale, which a student can see */
  const MARK = 0.05;
  const markTime = (dmm, h0, fx) => { let t0 = 0, y0 = h0; const V = runTo(1, dmm, h0, fx, { tap: false, drain: true, leak: false, evap: true }, 0, 4000, V => { if (V.h <= MARK) return true; t0 = V.t; y0 = V.h; return false; }); return V.h < y0 ? t0 + (y0 - MARK) / (y0 - V.h) * (V.t - t0) : V.t; };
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
    const: { name: 'Steady flow', law: 'the same amount leaves every second' },
    prop: { name: 'Fading flow', law: 'half as deep, half the flow' },
    sqrt: { name: 'Square-root flow', law: 'half as deep, about 0.7 of the flow' }
  };
  /* Each model has two numbers, found by least squares on the level itself (Gauss–Newton), so every
     centimetre counts the same. The last 3 cm are left out: there the water clings to the hole, which
     none of the three shapes knows about. */
  const FIT_FROM = 0.03;
  const SHAPE = { const: (p, t) => p[0] - p[1] * t, prop: (p, t) => p[0] * Math.exp(-p[1] * t), sqrt: (p, t) => { const u = p[0] - p[1] * t; return u > 0 ? u * u : 0; } };
  function fit(fam, data, zo) {
    const pts = data.map(d => ({ t: d.t, y: d.h - zo })).filter(q => q.y > FIT_FROM);
    if (pts.length < 6) return null;
    const f = SHAPE[fam], a0 = pts[0].y, b0 = pts[pts.length - 1].y, T = pts[pts.length - 1].t, s0 = Math.sqrt(a0);
    let q = fam === 'const' ? [a0, (a0 - b0) / T] : fam === 'prop' ? [a0, Math.log(a0 / b0) / T] : [s0, (s0 - Math.sqrt(b0)) / T];
    for (let k = 0; k < 10; k++) {
      let a = 0, b = 0, d = 0, u = 0, v = 0;
      for (const P of pts) { const y = f(q, P.t), e = P.y - y, j0 = (f([q[0] + 1e-5, q[1]], P.t) - y) / 1e-5, j1 = (f([q[0], q[1] + 1e-7], P.t) - y) / 1e-7; a += j0 * j0; b += j0 * j1; d += j1 * j1; u += j0 * e; v += j1 * e; }
      const D = a * d - b * b; if (Math.abs(D) < 1e-18) break; q = [q[0] + (u * d - v * b) / D, q[1] + (v * a - u * b) / D];
    }
    const k = q[1], F = { fam, k, a: fam === 'sqrt' ? q[0] * q[0] : q[0], pred: t => Math.max(0, f(q, t)), empty: fam === 'prop' ? Infinity : k > 0 ? q[0] / k : Infinity };
    F.dy = fam === 'const' ? (y, w) => w - k : fam === 'prop' ? (y, w) => w - k * y : (y, w) => w - 2 * k * Math.sqrt(Math.max(0, y));
    return Object.assign(F, leftOver(pts.map(P => P.y - F.pred(P.t))));
  }
  /* what is left over: its typical size, and whether its signs flip about as often as chance would */
  function leftOver(E) { let ss = 0, runs = 1; E.forEach((e, i) => { ss += e * e; if (i && Math.sign(e) !== Math.sign(E[i - 1])) runs++; }); const n = E.length; return { rms: Math.sqrt(ss / Math.max(1, n)), n, runs, random: runs >= 0.65 * (n / 2 + 1) }; }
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
  /* the real town: people’s use wanders from hour to hour about the textbook 150 L, and the mains
     leak — so a model with the leaks in it is right to within minutes, and never exact */
  function realUse(tH, p) { return townUse(tH, p) * 1.004 * (1 + 0.05 * Math.sin(tH * 2.1 + 1.3) + 0.03 * Math.sin(tH * 5.3 + 0.4)) + LEAKAGE * meanUse(p); }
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
    vena: true, visc: true, tension: true, mEvap: true, board: 'stock',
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
    const fx = fxModel(p), V = vessel(1, p.dmm, p.h0 / 100), pts = [[0, V.h]]; let mark = 0;
    while (V.t < 1500 && V.stall == null) { if (V.h > MARK) mark = V.t + 0.5; advance(V, 0.5, fx, { tap: false, drain: true, leak: false, evap: true }, 0); pts.push([V.t, V.h]); }
    S.lm = { key, pts, stall: V.stall, mark: markTime(p.dmm, p.h0 / 100, fx) }; void mark;
    return S.lm;
  }
  function effects(S) {                                       // how much each effect moves the drain time, alone
    const p = S.p, key = p.dmm + '|' + p.h0;
    if (S.fxd && S.fxd.key === key) return S.fxd;
    const t0 = markTime(p.dmm, p.h0 / 100, ALL);
    const rows = [['vena', 'the jet narrows to 61 % of the hole'], ['visc', 'viscosity shifts Cd with speed'],
                  ['tension', 'surface tension holds the last few mm'], ['evap', 'evaporation off the surface']].map(([k, what]) => {
      const t = markTime(p.dmm, p.h0 / 100, Object.assign({}, ALL, { [k]: false }));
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
  /* the test: the fitted model run with the tap on, beside what the sensor reads now */
  function testRun(S) {
    const p = S.p, F = fittedNow(S), key = p.fam + '|' + p.qv + '|' + S.col.h0 + '|' + p.dmm + '|' + S.data.length; if (!F || !p.validate) return null; if (S._tr && S._tr.key === key) return S._tr;
    const pr = S._tr && S._tr.pk === key.replace(/\|\d+$/, '') ? S._tr.pr : predictWith(F, S.col.h0 - COL.zo, p.qv / 60000 / S.col.A, 1500).map(q => [q[0], Math.min(q[1], COL.H - COL.zo)]), at = t => pr[Math.min(pr.length - 1, Math.round(t / 0.1))][1] + COL.zo;
    return (S._tr = Object.assign({ key, pk: key.replace(/\|\d+$/, ''), pr, at }, leftOver(S.data.map(d => d.h - at(d.t)))));
  }
  /* what a test run's leftovers say, by the same rule as the first run: noise, a small steady miss, or a pattern */
  const GOOD = 0.005;                                          // 5 mm: small beside the level the test asks for
  const testSays = T2 => T2.random ? 'noise' : T2.rms < GOOD ? 'small' : 'pattern';
  const tested = S => S.p.validate && S.col.t > endOf(S.p).rest + 10;   // the test is over: its verdict is given once
  const SAYS = { noise: ['noise', 'ok', '#7CF0B0'], small: ['a small steady miss', 'ok', '#FFE08A'], pattern: ['a pattern', 'warn', '#FFB27A'] };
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
    S._places = null;                                         // a fresh start: labels find their places again
    S.res = null; S.tried = {}; S.keys = S.keep || {}; S.keep = null; S.lvKey = null; S.pull = null; S.dg = null; S.cam2 = null;
    S.seed = 20260925; S.ta = 0;
    S.col = vessel(1, p.dmm, (p.setup === 'scale' ? 50 : p.h0) / 100);
    S.mini = p.setup === 'scale' ? vessel(p.model, p.dmm, 0.5 / p.model) : null;
    S.data = []; S.nextRead = 0; S.miniData = [];
    S._fit = null; S.flowHist = [];
    // the town's evening
    S.tw = { t: 0, V: TOWER_V, dry: null, hist: [[0, TOWER_V]], next: 0.05 };
    S.tm = null;
    if (p.setup === 'revise' && p.validate) calibration(S);
    flowsNow(S);
  }
  /* the flows as the valves stand now: before the clock starts, and when a valve is moved while paused */
  function flowsNow(S) { const p = S.p; if (!S.col || p.setup === 'why') return; const fl = valves(p); S.col.q = flowsOf(S.col, S.col.h, ALL, fl, qinOf(p)); if (S.mini) S.mini.q = flowsOf(S.mini, S.mini.h, ALL, fl, 0); }
  function again(S) { S.col = vessel(1, S.p.dmm, S.p.h0 / 100); S.data = []; S.nextRead = 0; S.flowHist = []; flowsNow(S); }
  const rerace = S => { again(S); S.lvKey = TILES.map(t => S.p[t[0]]).join(); };
  const raced = S => S.col.t >= Math.max(effects(S).t0, leavesModel(S).mark);
  const keyed = S => { if (S.p.setup === 'revise' && S.keys && S.data.length >= 40) S.keys[S.p.fam] = true; };
  function step(S, dt) {
    const p = S.p;
    S.ta += dt;
    if (p.setup === 'why') {
      const tw = S.tw;
      if (tw.t < 16 && (tw.dry == null || tw.t < tw.dry + 0.12)) {   // the story ends when the taps run dry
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
    if (p.setup === 'leaves') { const k = TILES.map(t => p[t[0]]).join(); if (S.lvKey !== k) { if (S.lvKey != null) again(S); S.lvKey = k; } }   // a changed model races the water again, from the start level
    keyed(S);   // a key counts once there are enough readings to see what it leaves over
    const fl = valves(p), q = qinOf(p);
    // step from one sensor reading to the next, so each reading is taken at its own moment
    for (let left = p.setup === 'revise' && tested(S) ? 0 : dt * fasterOf(p); left > 1e-9;) {   // a test that has been judged stands still
      const h1 = Math.min(left, Math.max(1e-6, S.nextRead - S.col.t)); advance(S.col, h1, ALL, fl, q); if (S.mini) advance(S.mini, h1, ALL, fl, 0); left -= h1;
      if (S.col.t >= S.nextRead - 1e-6) { if (S.col.stall == null) S.data.push({ t: S.nextRead, h: reading(S, S.col.h) }); /* no more readings once the jet stops: the run is over */ if (S.mini) S.miniData.push({ t: S.nextRead, h: S.mini.h }); S.nextRead += SAMPLE; if (S.data.length > 4000) S.data.shift(); }
    }
    // leaves: once the model and the water have both reached the mark, the race has measured what the missing effect does
    if (p.setup === 'leaves' && raced(S)) { const out = TILES.filter(t => !p[t[0]]); if (out.length === 1) S.tried[out[0][1]] = true; }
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

  /* a magnified view through a second camera, framed and named on the picture */
  function inset(g, S, sc, r, v, cap) {
    if (!sc) return; const G3 = window.GL3, ctx = g.ctx, c2 = S.cam2 || (S.cam2 = Camera({ theta: 0, phi: 0, dist: 1, target: [0, 0, 0], fov: 0.40 })); c2.theta = v.theta; c2.phi = v.phi; c2.target = v.target.slice(); c2.dist = v.dist;
    ctx.save(); ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 12); ctx.clip(); G3.draw(g, S, sc, { bg: BG, cam: c2, rect: r }); ctx.restore(); ctx.save(); ctx.strokeStyle = '#BFD4F2'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 12); ctx.stroke(); if (cap) { ctx.fillStyle = 'rgba(9,13,23,.86)'; ctx.fillRect(r.x + 1, r.y + r.h - 23, r.w - 2, 22); text(ctx, cap, r.x + r.w / 2, r.y + r.h - 11.5, '600 11.5px ' + SANS, '#E7EDFB', 'center'); } ctx.restore(); S._inset = r;
  }

  /* the hole cut open: the water comes in from all sides, cannot turn the sharp corner at once, and the jet goes on narrowing outside */
  function cutaway(g, S, r, dh, dj, nar, held) {
    const G3 = window.GL3, A = window.A3_6A, k = Math.round(dj / dh * 100) / 100, sc = G3.scene(S, 'cut' + dh + '|' + k + (nar ? 'n' : '') + (held ? 's' : ''), K => A.jetCut(K, { k, skin: !!held }), { env: 0.7, key: 2.4, focus: [0, 0, 0], radius: 3, frame: [[-1.5, 0, -1.1], [2.6, 0, 1.1]], view: { theta: -1.45, phi: 0.12 } }); if (!sc) return;
    inset(g, S, sc, r, { theta: -1.47, phi: 0.10, target: [0.62, 0, 0.0], dist: g.w < 480 && !held ? 6.6 : 8.6 }, !held && g.w < 480 ? '' : held ? (nar ? 'a skin holds it' : 'the hole, cut open: a skin holds the water') : nar ? 'the hole, cut open' : 'the real hole, cut open'); const c2 = S.cam2, ctx = g.ctx, tag = (x, z, a, b, col, up) => { const q = G3.at(S, [x, -0.02, z], c2); ctx.save(); ctx.font = '700 ' + (nar ? 10.5 : 13) + 'px ' + SANS; const w = Math.max(ctx.measureText(a).width, 0) + 8, y = q.y + (up ? -13 : 13); ctx.fillStyle = 'rgba(9,13,23,.86)'; ctx.beginPath(); const X = clamp(q.x, r.x + w / 2 + 3, r.x + r.w - w / 2 - 3); ctx.roundRect(X - w / 2, y - 9, w, 18, 4); ctx.fill(); text(ctx, a, X, y + 0.5, ctx.font, col, 'center'); ctx.restore(); void b; };
    if (held) { tag(-0.75, 1.28, nar ? held : held + ' of water pushes', '', '#FFFFFF', true); tag(1.75, 0.1, nar ? 'skin' : 'the skin pulls back', '', '#FFC296', true); return; }
    if (g.w < 480) { text(ctx, 'hole ' + dh.toFixed(1) + ' mm', 14, r.y + 14, '700 12.5px ' + SANS, '#FFD36B'); text(ctx, 'jet ' + dj.toFixed(1) + ' mm', 114, r.y + 14, '700 12.5px ' + SANS, '#8FE6FF'); return; }   // on a phone the two widths stand beside the picture
    tag(-0.25, 1.05, (nar ? '' : 'hole ') + dh.toFixed(1) + ' mm', '', '#FFD36B', true); tag(1.75, 0.72, (nar ? '' : 'jet ') + dj.toFixed(1) + ' mm', '', '#8FE6FF', true);
  }

  /* ---------------- why: the town at dusk ---------------- */
  const TOWER_AT = [-0.42, 0.95], CLOCK_AT = [0.62, -0.10], hourA = tH => (tH / 12 + 0.5) * TAU;
  function drawTown(S, g) {
    const p = S.p, K0 = kit(), G3 = window.GL3, tw = S.tw, m = modelOf(S), nar = g.w < K0.NARROW, A = window.A3_6A;
    const hz = (x, y) => 0.10 * Math.max(0, y - 1.7) * (0.6 + 0.5 * Math.sin(x * 1.3 + 0.6)) + 0.012 * Math.sin(x * 2.1) * Math.sin(y * 1.7);
    const sc = G3.scene(S, 'town', K => {
      const sky = K.sky({ elevation: 6, azimuth: 285, haze: 0.5, clouds: 0.35, r: 30 }); K.terrain(9, 7.6, 120, 100, (u, v) => hz((u - 0.5) * 9, (v - 0.5) * 7.6 + 2.6), (u, v) => { const n = A.noise3(u * 40, v * 34, 2); return n > 0.6 ? '#6E8C4A' : n > 0.4 ? '#5F7F42' : '#547339'; }, { at: [0, 2.6, 0], cast: false });
      const road = K.mat('matt', { color: '#5A5F66', roughness: 0.95 }); K.box([8, 0.115, 0.012], road, { at: [0, 0.42, 0.0], bevel: 0, cast: false }); for (let i = 0; i < 34; i++) K.box([0.07, 0.006, 0.002], 'matt', { at: [-4 + i * 0.24, 0.42, 0.0068], bevel: 0, cast: false, m: { color: '#E9E6D8' } });
      const tn = A.town(K, { tower: TOWER_AT, ground: hz, clear: [[CLOCK_AT[0], CLOCK_AT[1], 0.42], [0.12, 0.16, 0.24], [0.12, -0.12, 0.26]] }), tk = A.waterTower(K, { at: [TOWER_AT[0], TOWER_AT[1], hz(TOWER_AT[0], TOWER_AT[1])], rot: [0, 0, 0] }), ck = A.clockTower(K, { at: [CLOCK_AT[0], CLOCK_AT[1], 0], rot: [0, 0, 0] }), ft = A.fountain(K, { at: [0.12, 0.16, 0] });
      const fl = K.lamp('#FFE0B0', 0, { at: [CLOCK_AT[0] - 0.15, CLOCK_AT[1] - 0.6, 0.5], range: 3 }), up = K.lamp('#DCE9FF', 0, { at: [TOWER_AT[0] - 0.1, TOWER_AT[1] - 0.7, 0.35], range: 2.5 });
      return s => {
        const T = s.tw, h = 18 + T.t, el = h < 24 ? 9 - (h - 18) * 7.5 : -36 + (h - 24) * 6.2, e = clamp(el, -30, 14); sky.sun(e, 285 - (h - 18) * 3); const n = clamp((8 - e) / 14, 0, 1); K.sc.scene.environmentIntensity = 0.16 + 0.42 * (1 - n); if (n > 0.8) { K.sc.sun.intensity = 0.35; K.sc.sun.color.set('#8FA8E0'); K.sc.sun.position.set(-3, -4, 6); }
        const late = clamp((h - 21.5) / 3, 0, 1); tn.night(n, (T.dry != null ? 0.55 : 0.72) * (1 - 0.62 * late)); tk.level(T.V / TOWER_V); const M = modelOf(s), mv = M.pts.reduce((b, q) => Math.abs(q[0] - T.t) < Math.abs(b[0] - T.t) ? q : b, M.pts[0])[1]; tk.model(mv / TOWER_V); tk.night(n, s.ta); fl.intensity = n * 0.55; up.intensity = n * 0.5; if (n > 0.8) { K.sc.sun.intensity = 0.20; K.sc.scene.environmentIntensity = 0.10; } ft.run(T.V > 0, s.ta);
        ck.paint([!!s.ta, Math.round(T.t * 20), M.dry, s.p.guess, T.dry].join(), (x, w) => { const c = w / 2, R = w * 0.48; x.fillStyle = '#FBF7EA'; x.beginPath(); x.arc(c, c, R, 0, TAU); x.fill(); for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, b = i % 5 === 0; x.strokeStyle = '#1E2630'; x.lineWidth = b ? 12 : 4; x.beginPath(); x.moveTo(c + Math.sin(a) * R * (b ? 0.88 : 0.93), c - Math.cos(a) * R * (b ? 0.88 : 0.93)); x.lineTo(c + Math.sin(a) * R * 0.97, c - Math.cos(a) * R * 0.97); x.stroke(); } for (let i = 1; i <= 12; i++) { const a = i / 12 * TAU; text(x, String(i), c + Math.sin(a) * R * 0.745, c - Math.cos(a) * R * 0.745 + 4, '700 82px ' + SANS, '#1E2630', 'center'); }
          const hand = (tH, col, len, wd) => { const a = hourA(tH); x.strokeStyle = col; x.lineCap = 'round'; x.lineWidth = wd; x.beginPath(); x.moveTo(c - Math.sin(a) * 40, c + Math.cos(a) * 40); x.lineTo(c + Math.sin(a) * R * len, c - Math.cos(a) * R * len); x.stroke(); }; if (s.ta && M.dry != null) hand(M.dry, '#0FA3C4', 0.60, 16); hand(s.p.guess, '#E0A100', 0.62, 16); hand(T.dry != null ? T.dry : T.t, '#11161D', 0.52, 30); x.fillStyle = '#11161D'; x.beginPath(); x.arc(c, c, 26, 0, TAU); x.fill(); });
      };
    }, { env: 0.5, key: 2.6, focus: [0, 0.8, 0.3], radius: 2.2, frame: [[-0.80, 0.3, 0.05], [0.86, 0.7, 1.13]], view: { theta: -1.62, phi: 0.075 } });
    phone(sc, nar, g.w < 480 ? [[-0.66, 0.3, 0.05], [1.06, 0.7, 1.10]] : [[-0.80, 0.3, -0.09], [0.86, 0.7, 1.13]], 0.075); G3.draw(g, S, sc, { bg: '#0B1220' });
    const f = tw.V / TOWER_V, mv = m.pts.reduce((b, q) => Math.abs(q[0] - tw.t) < Math.abs(b[0] - tw.t) ? q : b, m.pts[0])[1] / TOWER_V, z0 = 0.62 + hz(TOWER_AT[0], TOWER_AT[1]), a = hourA(p.guess), tip = [CLOCK_AT[0] + Math.sin(a) * 0.092, CLOCK_AT[1] - 0.166, 0.43 + Math.cos(a) * 0.092];
    G3.handle(g, S, tip, 'guess');
    G3.labels(g, S, [{ at: [TOWER_AT[0] - 0.10, TOWER_AT[1] - 0.12, z0 + f * 0.25], text: 'real tower ' + (100 * f).toFixed(0) + ' %', sub: nar ? null : (tw.V).toFixed(0) + ' m³ left', side: 'l', colour: '#A9DAFF' }, { at: [TOWER_AT[0] + 0.155, TOWER_AT[1] - 0.03, z0 + mv * 0.25], text: 'model ' + (100 * mv).toFixed(0) + ' %', sub: !S.ta ? 'its answer waits for yours' : m.dry != null ? 'says dry at ' + clockOf(m.dry) : 'says past 10:00', side: 'r', colour: '#5FEBFF' }, { at: [CLOCK_AT[0] - 0.165, CLOCK_AT[1] - 0.166, 0.43], text: 'your prediction: ' + clockOf(p.guess), sub: nar ? null : 'drag the gold hand', side: 'l', colour: '#FFD36B' }].concat(tw.dry != null ? [{ at: [0.12, 0.10, 0.07], text: 'the fountain has stopped', side: 'b', colour: '#FF9D92' }] : []));
    const off = tw.dry != null ? Math.round((p.guess - tw.dry) * 60) : 0, mo = tw.dry != null && m.dry != null ? Math.round((m.dry - tw.dry) * 60) : null, by = v => Math.abs(v) + ' min too ' + (v > 0 ? 'late' : 'early');
    K0.header(g, tw.dry != null ? 'The taps ran dry at ' + clockOf(tw.dry) + '. Your time was ' + by(off) + (mo != null ? ', the model’s ' + by(mo) : '') : 'The pump failed at 18:00. It is ' + clockOf(tw.t) + ' and ' + (100 * f).toFixed(0) + ' % is left: when will the taps run dry?',
      tw.dry != null ? (p.leakModel ? 'the model now has the leaking mains in it' : 'the leaking mains explain almost all of the model’s error. Put them into the model and run again') : 'drag the gold hand to your prediction · ' + p.pop.toLocaleString('en') + ' people use ' + realUse(tw.t, p).toFixed(0) + ' m³ an hour now · the model answered in ' + m.steps + ' steps · each house stands for about ' + Math.round(p.pop / 74 / 10) * 10 + ' people');
  }

  /* ---------------- diagram: the same system as an apparatus, a flow diagram and an equation ---------------- */
  /* the flowchart: the steps the model repeats, with the path it is taking now in colour */
  function flowchart(x, w, h, s, nar) {
    const V = s.col, q = V.q, inn = q.qin * 1e6, out = (q.dr.Q + q.lk.Q + q.ev + q.over) * 1e6, d = inn - out, now = Math.abs(d) < 0.05 ? 1 : d > 0 ? 2 : 0, ink = '#1D2733', on = '#1C7ED6', pale = '#9AA5B1';
    const box = (cx, cy, bw, bh, a, b, act, kind) => { if (nar) { a = kind === 'ask' ? 'Compare' : b && bw > 500 ? b : a; b = ''; } x.lineWidth = act ? 11 : 6; x.strokeStyle = act ? on : ink; x.fillStyle = act ? '#E3F1FD' : '#FFFFFF'; x.beginPath(); if (kind === 'ask') { x.moveTo(cx - bw / 2, cy); x.lineTo(cx, cy - bh / 2); x.lineTo(cx + bw / 2, cy); x.lineTo(cx, cy + bh / 2); x.closePath(); } else x.roundRect(cx - bw / 2, cy - bh / 2, bw, bh, 22); x.fill(); x.stroke(); text(x, a, cx, cy - (b ? 27 : 0), (nar ? '700 72px ' : '700 50px ') + SANS, ink, 'center'); if (b) text(x, b, cx, cy + (nar ? 34 : 31), (nar ? '700 58px ' : '600 47px ') + SANS, act ? '#0B5CA8' : '#4A5866', 'center'); };
    const go = (P, act, t, tx, ty) => { x.strokeStyle = x.fillStyle = act ? on : pale; x.lineWidth = act ? 13 : 7; x.beginPath(); P.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); const [a, b] = P.slice(-2), g = Math.atan2(b[1] - a[1], b[0] - a[0]); x.beginPath(); x.moveTo(b[0] + 6 * Math.cos(g), b[1] + 6 * Math.sin(g)); [2.6, -2.6].forEach(r => x.lineTo(b[0] + 38 * Math.cos(g + r), b[1] + 38 * Math.sin(g + r))); x.fill(); if (t) text(x, t, tx, ty, (nar ? '700 58px ' : '700 46px ') + SANS, act ? on : '#5D6A78', 'center'); };
    const X = [w * 0.18, w * 0.5, w * 0.82], y1 = h * 0.10, y2 = h * 0.285, y3 = h * 0.545, y4 = h * (nar ? 0.85 : 0.825);
    go([[X[1], y1 + 66], [X[1], y2 - 72]], true); go([[X[1], y2 + 66], [X[1], y3 - 112]], true); go([[X[1] - 250, y3], [X[0], y3], [X[0], y4 - 76]], now === 0, 'less in', X[0] + 104, y3 - 40); go([[X[1], y3 + 108], [X[1], y4 - 76]], now === 1, 'the same', X[1] + (nar ? 160 : 135), y3 + (nar ? 140 : 134)); go([[X[1] + 250, y3], [X[2], y3], [X[2], y4 - 76]], now === 2, 'more in', X[2] - 104, y3 - 40);
    box(X[1], y1, 560, 124, 'Read the level', (nar ? 'level ' : '') + (V.h * 100).toFixed(1) + ' cm', true); box(X[1], y2, 820, 124, 'Work out the flows', 'in ' + inn.toFixed(1) + (nar ? '   out ' : ' mL/s   out ') + out.toFixed(1) + ' mL/s', true); box(X[1], y3, 500, 220, 'Compare', 'in and out', true, 'ask');
    box(X[0], y4, 400, 144, nar ? 'Level down' : 'Move level down', now === 0 ? Math.abs(q.dhdt * 1000).toFixed(2) + ' mm' : '', now === 0); box(X[1], y4, 380, 144, nar ? 'Level stays' : 'Leave level', now === 1 ? q.over > 0 ? 'full: it spills' : 'it has settled' : '', now === 1); box(X[2], y4, 380, 144, nar ? 'Level up' : 'Move level up', now === 2 ? (q.dhdt * 1000).toFixed(2) + ' mm' : '', now === 2); if (!nar) text(x, 'then wait one second and start again at the top', w / 2, h * 0.955, '600 44px ' + SANS, '#4A5866', 'center');
  }
  function drawDiagram(S, g) {
    const p = S.p, K0 = kit(), G3 = window.GL3, V = S.col, q = V.q, nar = g.w < K0.NARROW, A = window.A3_6A, BD = [0.46, 0.235, 0];
    const sc = G3.scene(S, 'diagram' + p.dmm + (nar ? 'n' : ''), K => {
      K.lab({ w: 2.3, d: 0.9 }); const c = A.drainColumn(K, { at: [CX, CY, 0], d: p.dmm, tap: true, collar: true, push: true }), b = A.board(K, 0.90, 0.55, { at: BD, z: 0.235, tilt: -0.05 }), mL = A.bigMeter(K, 'LEVEL, cm', { at: [0.55, -0.20, 0], w: 0.20, h: 0.100, cap: nar ? 0.62 : 0.36 }), mR = A.bigMeter(K, nar ? 'mm A SECOND' : 'mm EACH REAL SECOND', { at: [0.81, -0.20, 0], w: 0.27, h: 0.100, cap: nar ? 0.62 : 0.36 });
      return s => { const W = s.col, Q = W.q, fl = valves(s.p); c.show(shown(s, W)); mL.show((W.h * 100).toFixed(1), '', '#8FD0FF'); mR.show(!s.ta ? '?' : (Q.dhdt >= 0 ? '+' : '−') + Math.abs(Q.dhdt * 1000).toFixed(2), '', Q.dhdt > 0 ? '#7CF0B0' : '#FFB27A');
        b.paint([nar, !!s.ta, Math.round(W.h * 2000), s.p.dmm, Math.round(Q.qin * 1e8), Q.over > 0, s.p.tap, s.p.drain, s.p.leak, s.p.evap, s.p.board].join(), (x, w, h) => {
          x.fillStyle = '#FCFCFA'; x.fillRect(0, 0, w, h); if (s.p.board === 'flow') { flowchart(x, w, h, s, nar); return; } const bx = w * 0.36, by = h * 0.30, bw = w * 0.28, bh = h * 0.36, f = clamp(W.h / COL.H, 0, 1); x.lineCap = 'round';
          x.fillStyle = 'rgba(58,156,222,.55)'; x.fillRect(bx, by + bh * (1 - f), bw, bh * f); x.strokeStyle = '#1D2733'; x.lineWidth = 9; x.strokeRect(bx, by, bw, bh); text(x, 'STOCK', bx + bw / 2, by + 44, '700 44px ' + SANS, '#1D2733', 'center'); text(x, (W.h * W.A * 1000).toFixed(2) + ' L', bx + bw / 2, by + bh / 2 + 26, '700 78px ' + SANS, '#1D2733', 'center');
          const pipe = (k, x0, y0, x1, y1, v, nm, tx, ty, al, mx) => { const on = fl[k], c1 = on ? COLR[k] : '#B9C0C8', lw = on ? 12 + 26 * clamp(Math.sqrt(v / mx), 0, 1) : 10, a = Math.atan2(y1 - y0, x1 - x0); x.strokeStyle = c1; x.lineWidth = lw; x.setLineDash(on ? [] : [16, 26]); x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1 - Math.cos(a) * 36, y1 - Math.sin(a) * 36); x.stroke(); x.setLineDash([]); x.fillStyle = c1; const s1 = 24 + lw * 0.8; x.beginPath(); x.moveTo(x1 + Math.cos(a) * 8, y1 + Math.sin(a) * 8); x.lineTo(x1 - Math.cos(a) * s1 * 1.5 - Math.sin(a) * s1, y1 - Math.sin(a) * s1 * 1.5 + Math.cos(a) * s1); x.lineTo(x1 - Math.cos(a) * s1 * 1.5 + Math.sin(a) * s1, y1 - Math.sin(a) * s1 * 1.5 - Math.cos(a) * s1); x.fill();
            const vx = k === 'over' ? -400 : (x0 + x1) / 2 - Math.cos(a) * 20, vy = (y0 + y1) / 2 - Math.sin(a) * 20, r = 34; x.save(); x.translate(vx, vy); x.rotate(a); x.fillStyle = on ? '#FFFFFF' : '#E3E6EA'; x.strokeStyle = '#1D2733'; x.lineWidth = 7; x.beginPath(); x.moveTo(-r, -r); x.lineTo(-r, r); x.lineTo(r, -r); x.lineTo(r, r); x.closePath(); x.fill(); x.stroke(); x.restore(); text(x, nar && k === 'over' ? 'spills' : nar && k === 'evap' ? 'dries up' : nm, tx, ty - (nar ? 34 : 0), (nar ? '700 80px ' : '700 46px ') + SANS, on ? c1 : '#8A939D', al); if (!nar || k !== 'evap') text(x, on ? (k === 'evap' ? (v * 3.6e9).toFixed(1) + ' mL/h' : mls(v)) : 'closed', tx, ty + (nar ? 46 : 52), (nar ? '600 68px ' : '600 46px ') + SANS, on ? '#1D2733' : '#8A939D', al); };
          pipe('tap', 60, by + bh * 0.28, bx - 8, by + bh * 0.28, Q.qin, 'tap', 70, by + bh * 0.28 - 122, 'left', 5e-5); pipe('drain', bx + bw + 8, by + bh * 0.74, w - 60, by + bh * 0.74, Q.dr.Q, 'hole', w - 70, by + bh * 0.74 - 122, 'right', 5e-5); pipe('leak', bx + bw * 0.5, by + bh + 8, bx + bw * 0.5, h * 0.845, Q.lk.Q, 'leak', bx + bw * 0.5 + (nar ? 80 : 70), h * (nar ? 0.775 : 0.735), 'left', 5e-5); pipe('evap', bx + bw * 0.5, by - 8, bx + bw * 0.5, h * 0.055, Q.ev, 'evaporation', bx + bw * 0.5 + 70, h * 0.115, 'left', 5e-6);
          if (Q.over > 0) { fl.over = true; COLR.over = '#0B7285'; pipe('over', bx + bw + 8, by + bh * 0.14, w - 60, by + bh * 0.14, Q.over, 'out of the spout', w - 70, by + bh * 0.14 - 122, 'right', 5e-5); }
          // the equation: one term for each open valve
          const T = []; if (fl.tap) T.push(['+ ' + (Q.qin * 1e6).toFixed(1), COLR.tap]); if (fl.drain) T.push(['− ' + (Q.dr.Q * 1e6).toFixed(1), COLR.drain]); if (fl.leak) T.push(['− ' + (Q.lk.Q * 1e6).toFixed(1), COLR.leak]); if (fl.evap) T.push(['− 0.0', COLR.evap]); if (Q.over > 0) T.push(['− ' + (Q.over * 1e6).toFixed(1), '#0B7285']); T.push([!s.ta ? '= ?' : '= ' + (Q.dhdt * W.A * 1e6 >= 0 ? '+' : '−') + Math.abs(Q.dhdt * W.A * 1e6).toFixed(1) + ' mL/s', '#1D2733']); let fz = nar ? 92 : 66; const lead = nar ? '' : 'stock changes by  ', wide = () => { x.font = '700 ' + fz + 'px ' + SANS; return x.measureText(lead).width + T.reduce((a, t) => a + x.measureText(t[0] + '  ').width, 0); }; while (wide() > w * 0.94 && fz > 40) fz -= 2; const tot = wide(), ft = '700 ' + fz + 'px ' + SANS; let X = (w - tot) / 2; const y = h * 0.925; text(x, lead, X, y, ft, '#1D2733'); X += x.measureText(lead).width; T.forEach(t => { text(x, t[0], X, y, ft, t[1]); X += x.measureText(t[0] + '  ').width; }); }); };
    }, { focus: [0.2, 0, 0.3], radius: 1.1, frame: FRAME, view: VIEW });
    phone(sc, g.w < 480, [[-0.46, -0.1, 0.02], [0.94, 0.05, 0.84]], 0.17); G3.draw(g, S, sc, { bg: BG });
    const Hn = [['tapv', [CX - 0.13 - 0.045 * Math.cos(clamp(q.qin / 5e-5, 0, 1) * 1.35), CY + 0.022, PLAT * 0 + 0.50 + 0.045 * Math.sin(clamp(q.qin / 5e-5, 0, 1) * 1.35)]], ['sw:drain', [CX + 0.06, CY - 0.01, PLAT + 0.01]], ['sw:leak', [CX + 0.058, CY - 0.01, PLAT + 0.30]], ['sw:evap', [CX + 0.034, CY - 0.02, PLAT + 0.625]], ['h0', [CX - 0.05, CY - 0.045, PLAT + V.h0]], ['flip', [0.875, 0.215, 0.772]]]; Hn.forEach(([id, at]) => G3.handle(g, S, at, id, { r: nar ? 9 : 12 }));
    const L = [{ at: Hn[0][1], r: 11, text: 'tap ' + (p.tap ? p.qin.toFixed(1) + ' L/min' : 'shut'), sub: 'lift the lever', side: 'l', colour: '#9CCBF7' }, { at: Hn[1][1], r: 11, text: p.drain ? 'hole open' : 'hole plugged', side: 'l', colour: '#A8E6B4' }, { at: Hn[2][1], r: 11, text: p.leak ? 'leak open' : 'leak taped', side: 'r', colour: '#FFC296' }, { at: Hn[3][1], r: 11, text: p.evap ? 'lid off' : 'lid on', side: -0.9, colour: '#D8C2F5' }, { at: Hn[4][1], r: 11, text: 'start level ' + p.h0 + ' cm', side: 'l', colour: '#FFB3AC' }, { at: Hn[5][1], r: 11, text: 'turn the board over', side: 't' }]; if (nar) { L.forEach(q => { delete q.sub; q.side = 'r'; }); ['tap', 'hole', 'leak', 'lid', 'start'].forEach((w, i) => { L[i].text = w; }); L[5].text = 'turn over'; L[5].side = 't'; } G3.labels(g, S, L);
    const out = q.dr.Q + q.lk.Q + q.ev + q.over, d = q.qin - out;
    K0.header(g, !S.ta ? 'The clock has not started: what will the level do?' : q.over > 0 ? 'Full: water runs out of the spout as fast as it comes in' : (Math.abs(d) < 5e-8 ? 'In = out: the level holds' : Math.abs(d) < 1e-6 ? 'Almost level: in and out nearly match, it moves' : d > 0 ? 'More flows in than out: the level rises' : 'More flows out than in: the level falls') + (!S.ta || q.over > 0 || Math.abs(d) < 5e-8 ? '' : ' at ' + Math.abs(q.dhdt * 1000).toFixed(2) + ' mm/s'), 'in ' + mls(q.qin) + ' · out ' + mls(out) + ' · blue arrows: deeper water pushes harder · tap a ring to open or shut a valve · tap the board’s ring to turn it over');
  }

  /* ---------------- scale: the column and its copy ---------------- */
  const COPY = { 2: [-0.92, -0.05, 0], 4: [-0.80, -0.12, 0.11], 10: [-0.74, -0.16, 0.20] };
  function drawScale(S, g) {
    const p = S.p, K0 = kit(), G3 = window.GL3, V = S.col, M = S.mini, nar = g.w < K0.NARROW, A = window.A3_6A, at = COPY[M.s] || COPY[4], Tz = at[2] + (PLAT + COL.H) / M.s;
    const sc = G3.scene(S, 'scale' + p.dmm + '|' + M.s + (nar ? 'n' : ''), K => {
      K.lab({ w: 2.3, d: 0.9 }); const c = A.drainColumn(K, { at: [CX, CY, 0], d: p.dmm }), k = A.drainColumn(K, { at, d: p.dmm, s: M.s, sensor: false }); if (at[2] > 0) { const w = M.s === 4 ? 0.36 : 0.24, x = at[0] + (M.s === 4 ? 0.09 : 0.03); K.box([w, 0.16, 0.012], 'wood', { at: [x, at[1], at[2] - 0.006] }); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => K.box([0.016, 0.016, at[2] - 0.012], 'wood', { at: [x + a * (w / 2 - 0.012), at[1] + b * 0.064, (at[2] - 0.012) / 2] })); }
      const m1 = A.bigMeter(K, nar ? 'FULL, s' : 'FULL SIZE, seconds', { at: [0.42, -0.225, 0], w: nar ? 0.26 : 0.22, h: 0.105, cap: nar ? 0.60 : 0.36 }), m2 = A.bigMeter(K, nar ? 'COPY, s' : 'COPY 1:' + M.s + ', seconds', { at: [M.s === 2 ? -0.60 : -0.50, -0.275, 0], w: nar ? 0.26 : 0.22, h: 0.105, cap: nar ? 0.60 : 0.36 }), scr = A.board(K, 0.52, 0.42, { at: [0.40, 0.235, 0], z: 0.36, monitor: true, tilt: -0.05, px: 1000 }), dg = (() => { const V0 = vessel(1, p.dmm, 0.5), o = [[0, 0.5]]; while (V0.t < 900 && V0.stall == null) { advance(V0, 0.5, ALL, { tap: false, drain: true, leak: false, evap: true }, 0); o.push([V0.t, V0.h]); } return { o, half: V0.half }; })();
      return s => { const a = s.col, b = s.mini; c.show(shown(s, a, { half: COL.zo + a.head0 / 2 })); k.show(shown(s, b, { half: b.zo + b.head0 / 2 })); scr.paint([Math.floor(s.ta * 5), a.half != null, b.half != null, b.stall != null].join(), (x, w, h) => { x.fillStyle = '#0B1420'; x.fillRect(0, 0, w, h); const run = Math.min(dg.o[dg.o.length - 1][0], s.ta * 60), hd = dg.o[Math.min(dg.o.length - 1, Math.round(run / 0.5))][1], done = run >= (dg.half || 0); text(x, 'DIGITAL MODEL', 40, nar ? 84 : 58, (nar ? '700 96px ' : '700 62px ') + SANS, '#39E4FF'); if (!nar) text(x, 'full size, in the computer', 40, 122, '600 46px ' + SANS, '#9FC3E6'); const cx = 60, cy = 180, cw = 190, ch = h - 250; x.strokeStyle = '#9FC3E6'; x.lineWidth = 8; x.strokeRect(cx, cy, cw, ch); x.fillStyle = 'rgba(57,228,255,.55)'; const f = hd / 0.6; x.fillRect(cx + 4, cy + ch * (1 - f), cw - 8, ch * f - 4); x.strokeStyle = '#FF7A6A'; x.lineWidth = 6; const yh = cy + ch * (1 - (0.01 + 0.245) / 0.6); x.beginPath(); x.moveTo(cx - 24, yh); x.lineTo(cx + cw + 24, yh); x.stroke();
          text(x, 'time to half', 320, 230, (nar ? '600 70px ' : '600 50px ') + SANS, '#9FC3E6'); [['digital', done ? dg.half.toFixed(1) + ' s' : '…', '#39E4FF'], ['full size', a.half != null ? a.half.toFixed(1) + ' s' : '…', '#FFFFFF'], ['copy 1:' + b.s, b.half != null ? b.half.toFixed(1) + ' s' : b.stall != null ? 'never' : '…', '#FFD9A0']].forEach((q, i) => { text(x, q[0], nar ? 290 : 320, 330 + i * (nar ? 150 : 130), (nar ? '700 84px ' : '700 56px ') + SANS, q[2]); text(x, q[1], w - (nar ? 24 : 40), 330 + i * (nar ? 150 : 130), (nar ? '700 92px ' : '700 72px ') + SANS, q[2], 'right'); }); if (!nar) text(x, 'answered in a blink, at full size', 320, h - 60, '600 40px ' + SANS, '#9FC3E6'); }); m1.show(a.half != null ? a.half.toFixed(1) : a.t.toFixed(1), '', a.half != null ? '#7CF0B0' : '#8FD0FF'); m2.show(b.half != null ? b.half.toFixed(1) : b.stall != null ? 'never' : b.t.toFixed(1), '', b.half != null ? '#7CF0B0' : b.stall != null ? '#FF6B6B' : '#8FD0FF'); };
    }, { focus: [-0.15, 0, 0.3], radius: 1.15, id: 'scale' + M.s, frame: [[M.s === 2 ? -1.03 : -0.92, -0.22, 0], [0.66, 0.05, 0.85]], view: { theta: -1.5, phi: 0.17 } });
    phone(sc, g.w < 480, [[M.s === 2 ? -1.0 : -0.90, -0.2, 0.0], [0.62, 0.05, 0.84]], 0.17); G3.draw(g, S, sc, { bg: BG });
    // a close-up of a small copy, through a second camera
    if (M.stall != null && M.half == null && sc) cutaway(g, S, nar ? { x: 8, y: 62, w: 122, h: 118 } : { x: 16, y: 70, w: Math.min(270, g.w * 0.30), h: Math.min(214, g.h * 0.40) }, p.dmm / M.s, p.dmm / M.s, nar, ((M.h - M.zo) * 1000).toFixed(0) + ' mm');
    else if (M.s > 2 && sc) { const r = nar ? { x: 8, y: 62, w: 112, h: 124 } : { x: 16, y: 70, w: Math.min(250, g.w * 0.26), h: Math.min(200, g.h * 0.36) }, c2 = S.cam2 || (S.cam2 = Camera({ theta: -1.3, phi: 0.14, dist: 1, target: [0, 0, 0], fov: 0.40 })), z = M.s === 4 ? 3 : 8; c2.theta = S.cam.theta + 0.1; c2.phi = Math.max(0.05, S.cam.phi); const atHole = M.stall != null && M.half == null; c2.target = atHole ? [at[0] + 0.060 / M.s, at[1], at[2] + 0.148 / M.s] : [at[0] + 0.045 / M.s * 4, at[1], at[2] + 0.36 / M.s]; c2.dist = (atHole ? 0.36 : 2.15) / M.s; const ctx = g.ctx; ctx.save(); ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 12); ctx.clip(); const k = sc.keep; G3.draw(g, S, sc, { bg: BG, cam: c2, rect: r }); sc.keep = k; ctx.restore(); ctx.save(); ctx.strokeStyle = '#BFD4F2'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 12); ctx.stroke(); const q = G3.at(S, [at[0], at[1], Tz]); ctx.setLineDash([4, 4]); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(r.x + r.w * 0.5, r.y + r.h); ctx.lineTo(q.x, q.y - 14); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = 'rgba(9,13,23,.86)'; ctx.fillRect(r.x + 1, r.y + r.h - 23, r.w - 2, 22); text(ctx, M.stall != null && M.half == null ? (nar ? 'the hole: a skin of water' : 'at the hole: a skin holds the water') : nar ? 'the copy, close up' : 'the 1:' + M.s + ' copy, seen from close up', r.x + 9, r.y + r.h - 11.5, '600 ' + (nar ? 11 : 12) + 'px ' + SANS, '#E7EDFB'); ctx.restore(); S._inset = r; void z; } else S._inset = null;
    const hp = [at[0], at[1] - 0.05 / M.s, Tz]; G3.handle(g, S, hp, 'size');
    G3.labels(g, S, [{ at: hp, r: 12, text: 'copy 1:' + M.s, sub: nar ? null : (60 / M.s).toFixed(0) + ' cm tall · pull to resize', side: M.s === 10 && !nar ? 'l' : 'r', colour: '#FFD36B' }, { at: [CX + 0.055, CY - 0.01, PLAT + 0.42], text: 'full size', sub: nar ? null : 'level ' + (V.h * 100).toFixed(1) + ' cm', side: 'r' }, { at: [CX + 0.05, CY - 0.03, PLAT + COL.zo + V.head0 / 2], text: 'half way', side: 'r', colour: '#FF9D92' }], { avoid: S._inset ? [S._inset] : [] });
    const both = V.half != null && M.half != null, dead = M.stall != null && M.half == null;
    K0.header(g, dead ? 'The 1:' + M.s + ' copy has stopped with ' + ((M.h - M.zo) * 1000).toFixed(0) + ' mm of water still in it: the water’s skin holds it up' : both ? 'The copy is ' + M.s + ' times smaller but only ' + (V.half / M.half).toFixed(1) + ' times faster' : (S.ta ? 'Both started together' : 'Both start together') + '. Will a copy ' + M.s + ' times smaller empty ' + M.s + ' times faster?', dead ? 'this lab counts the pull in a flowing jet; a still skin can hold even more · a digital model of the full size has no such limit' : both ? 'less depth pushes the water out more slowly, so time does not shrink like length · the digital model said ' + V.half.toFixed(1) + ' s at once, with no copy to build' : 'red rings mark half of each starting depth · the copy’s hole is ' + (p.dmm / M.s).toFixed(1) + ' mm, the full column’s ' + p.dmm + ' mm · the screen runs a digital model of the full size');
  }

  /* ---------------- leaves: which effects does the model need? ---------------- */
  const TILES = [['vena', 'vena', 'JET NARROWS'], ['visc', 'visc', 'STICKINESS'], ['tension', 'tension', 'SURFACE PULL'], ['mEvap', 'evap', 'EVAPORATION']], TX = i => -0.045 + i * 0.235, TY = -0.225;
  function drawLeaves(S, g) {
    const p = S.p, K0 = kit(), G3 = window.GL3, V = S.col, nar = g.w < K0.NARROW, A = window.A3_6A, X = effects(S), lm = leavesModel(S);
    const mAt = t => { const i = Math.min(lm.pts.length - 1, Math.round(t / 0.5)); return lm.pts[i][1]; };
    const pf = (w, z) => w + ' ' + Math.round(z * (nar ? 1.5 : 1)) + 'px ' + SANS;
    const sc = G3.scene(S, 'leaves' + p.dmm + (g.w < 480 ? 'p' : nar ? 'n' : ''), K => {
      K.lab({ w: 2.3, d: 1.0, at: [0, -0.05, 0] }); const c = A.drainColumn(K, { at: [CX, CY, 0], d: p.dmm, collar: true, push: true }), b = A.board(K, 0.88, 0.50, { at: [0.47, 0.235, 0], z: 0.275, monitor: true, tilt: -0.06 });
      const TL = TILES.map((t, i) => { const u = K.group({ at: [TX(i), TY, 0] }); K.box([0.220, 0.080, 0.040], 'wood', { in: u, at: [0, 0, 0.020], bevel: 0.005 }); const s = g.w < 480 ? { paint() {} } : K.screen(0.158, 0.030, { in: u, at: [0.028, -0.0404, 0.020], rot: [Math.PI / 2, 0, 0], px: 800, lit: false }); const nm = nar ? ['JET', 'STICKY', 'SKIN', 'EVAP.'][i] : t[2]; s.paint(nm, (x, w, h) => { x.fillStyle = '#F8F4E8'; x.fillRect(0, 0, w, h); let z = nar ? 136 : 104; do { x.font = '700 ' + z + 'px ' + SANS; } while (x.measureText(nm).width > w * 0.94 && (z -= 4) > 40); text(x, nm, w / 2, h * 0.55, '700 ' + z + 'px ' + SANS, '#1D2733', 'center'); }); K.cyl(0.010, 0.026, 'brass', { in: u, at: [-0.090, -0.040, 0.020], dir: [0, -1, 0] }); K.sphere(0.013, 'brass', { in: u, at: [-0.090, -0.070, 0.020] }); K.cyl(0.021, 0.005, 'aluminium', { in: u, at: [0, 0.004, 0.040] }); K.lathe([[0.0155, 0], [0.0170, 0], [0.0170, 0.125], [0.0155, 0.125], [0.0155, 0]], 'glass', { in: u, at: [0, 0.004, 0.044], order: 5 }); const bar = K.cyl(0.0148, 1, 'gloss', { in: u, at: [0, 0.004, 0.045], bevel: 0, m: { color: '#2FBF71', emissive: '#1B8F50', emissiveIntensity: 0.25 } }); K.keep(K.group({ in: u, at: [0, 0, 0.02] }), 0.22, 0.07, 0.04); return [u, bar]; }), k = TILES.map(t => S.p[t[0]] ? 0 : 1);
      return s => { const W = s.col, L = leavesModel(s), E2 = effects(s), mx = Math.max(...E2.rows.map(r => Math.abs(r.dt)), 1e-9), i0 = Math.min(L.pts.length - 1, Math.round(W.t / 0.5)); c.show(shown(s, W, { ghost: L.pts[i0][1], half: MARK }));
        TILES.forEach((t, i) => { const want = s.pull && s.pull.k === t[0] ? s.pull.v : s.p[t[0]] ? 0 : 1; k[i] += (want - k[i]) * 0.4; TL[i][0].position.set(TX(i), TY - 0.055 * k[i], 0); TL[i][0].rotation.set(0, 0, 0.16 * k[i]); const r = E2.rows.find(q => q.k === t[1]); TL[i][1].scale.z = s.tried[t[1]] ? Math.max(0.0012, Math.abs(r.dt) / mx * 0.118) : 0.0012; TL[i][1].material.color.set(k[i] > 0.5 ? '#9AA3AD' : '#2FBF71'); TL[i][1].material.emissiveIntensity = k[i] > 0.5 ? 0 : 0.25; });
        b.paint([Math.floor(W.t * 2), L.key].join(), (x, w, h) => { x.fillStyle = '#0B1420'; x.fillRect(0, 0, w, h); const x0 = 130, y0 = h - 110, x1 = w - 50, y1 = 110, tm = Math.max(E2.t0 * 1.35, L.stall || 0) * 1.04, X2 = t => x0 + t / tm * (x1 - x0), Y2 = q => y0 - q / 0.6 * (y0 - y1); text(x, nar ? 'LEVEL, cm' : 'LEVEL AGAINST TIME', x0, 52, pf(700, 46), '#9FC3E6'); x.strokeStyle = '#2C445C'; x.lineWidth = 3; x.fillStyle = '#9FB4CC'; for (let q = 0; q <= 60; q += 20) { x.beginPath(); x.moveTo(x0, Y2(q / 100)); x.lineTo(x1, Y2(q / 100)); x.stroke(); text(x, String(q), x0 - 18, Y2(q / 100), pf(600, 42), '#9FB4CC', 'right'); } if (!nar) text(x, 'cm', x0 - 18, y1 - 48, pf(600, 38), '#9FB4CC', 'right'); const st = [20, 50, 100, 200, 400].find(q => tm / q < 6) || 500; for (let q = 0; q < tm * 0.94; q += st) text(x, String(q), X2(q), y0 + 42, pf(600, 42), '#9FB4CC', 'center'); text(x, 's', x1, y0 + 42, pf(600, 42), '#9FB4CC', 'right');
          x.fillStyle = '#F4F1E8'; const D = s.data, sk = Math.max(1, Math.ceil(D.length / 90)); D.forEach((q, j) => { if (j % sk) return; x.beginPath(); x.arc(X2(q.t), Y2(q.h), 8, 0, TAU); x.fill(); }); x.strokeStyle = '#39E4FF'; x.lineWidth = 9; x.beginPath(); L.pts.forEach((q, j) => { if (q[0] > W.t + 0.25) return; j ? x.lineTo(X2(q[0]), Y2(q[1])) : x.moveTo(X2(q[0]), Y2(q[1])); }); x.stroke(); x.strokeStyle = '#FF5A4A'; x.lineWidth = 4; x.setLineDash([18, 14]); x.beginPath(); x.moveTo(x0, Y2(MARK)); x.lineTo(x1, Y2(MARK)); x.stroke(); x.setLineDash([]); [[L.mark, '#39E4FF', 1], [E2.t0, '#F4F1E8', 0]].forEach(q => { if (W.t < q[0]) return; x.fillStyle = q[1]; x.beginPath(); x.arc(X2(q[0]), Y2(MARK), 17, 0, TAU); x.fill(); { const lf = q[2] === (L.mark <= E2.t0 ? 1 : 0); text(x, q[0].toFixed(1) + ' s', X2(q[0]) + (lf ? -24 : 16), Y2(MARK) + (lf ? 27 : -44), pf(700, 46), q[1], lf ? 'right' : 'left'); } }); text(x, 'model', x1 - (nar ? 480 : 330), 52, pf(700, 44), '#39E4FF'); text(x, 'sensor', x1 - (nar ? 235 : 150), 52, pf(700, 44), '#F4F1E8'); }); };
    }, { focus: [0.2, 0, 0.3], radius: 1.1, frame: [[-0.62, -0.27, 0], [0.94, 0.05, 0.84]], view: { theta: -1.53, phi: 0.19 } });
    phone(sc, nar, g.w < 480 ? [[-0.44, -0.27, -0.40], [0.90, 0.05, 0.83]] : [[-0.62, -0.27, -0.12], [0.94, 0.05, 0.84]], 0.19); G3.draw(g, S, sc, { bg: BG });
    TILES.forEach((t, i) => { const v = S.pull && S.pull.k === t[0] ? S.pull.v : p[t[0]] ? 0 : 1; G3.handle(g, S, [TX(i) - 0.094, TY - 0.055 * v - 0.07, 0.020], 'tile:' + t[0], { r: nar ? 8 : 11 }); }); G3.handle(g, S, [CX - 0.05, CY - 0.045, PLAT + V.h0], 'h0', { r: nar ? 9 : 12 });
    const pc = d => Math.abs(d) < 0.001 ? '< 0.001 %' : (d >= 0 ? '+' : '−') + (Math.abs(d) >= 1 ? Math.abs(d).toFixed(1) : Math.abs(d).toPrecision(2)) + ' %', mh = mAt(V.t);
    if (p.vena && !S.tried.vena) S._inset = null; else cutaway(g, S, nar && g.w >= 480 ? { x: 10, y: g.h - 186, w: 150, h: 140 } : nar ? { x: g.w - 170, y: g.h - 73, w: 162, h: 67 } : { x: 14, y: g.h - 246, w: 206, h: 188 }, p.dmm, p.dmm * Math.sqrt(V.q.dr.Cd || 0.61), nar);
    if (g.w < 480) TILES.forEach((t, i) => { const r = X.rows.find(q => q.k === t[1]), q = G3.at(S, [TX(i) + 0.012, TY - 0.075, 0]), c = g.ctx, a = ['jet', 'sticky', 'skin', 'evap.'][i], b = S.tried[t[1]] ? (Math.abs(r.dt) < 0.1 ? '< 0.1' : (r.dt < 0 ? '−' : '+') + Math.abs(r.dt).toFixed(Math.abs(r.dt) < 10 ? 1 : 0)) + ' %' : '?', y = q.y + 6 + (p[t[0]] ? 0 : 0); c.save(); c.fillStyle = 'rgba(9,13,23,.86)'; c.beginPath(); c.roundRect(q.x - 25, y, 50, 30, 5); c.fill(); text(c, a, q.x, y + 9, '600 11.5px ' + SANS, '#E7EDFB', 'center'); text(c, b, q.x, y + 22, '700 11.5px ' + SANS, p[t[0]] ? '#8DF0AE' : '#FFD9A0', 'center'); c.restore(); });
    else TILES.forEach((t, i) => { const r = X.rows.find(q => q.k === t[1]), q = G3.at(S, [TX(i), TY - 0.055 * (p[t[0]] ? 0 : 1), 0.172]), c = g.ctx, b = S.tried[t[1]] ? (Math.abs(r.dt) < 0.1 ? '< 0.1' : (r.dt < 0 ? '−' : '+') + Math.abs(r.dt).toFixed(1)) + ' %' : '?'; c.save(); c.font = '700 12.5px ' + SANS; const w = c.measureText(b).width + 14; c.fillStyle = 'rgba(9,13,23,.86)'; c.beginPath(); c.roundRect(q.x - w / 2, q.y - 24, w, 21, 5); c.fill(); text(c, b, q.x, q.y - 13, c.font, p[t[0]] ? '#8DF0AE' : '#FFD9A0', 'center'); c.restore(); });   // the results stand in a fixed row over their tubes
    G3.labels(g, S, [].concat(nar || raced(S) || V.t < 3 || Math.min(mh, V.h) < 0.09 ? [] : [{ at: [CX - 0.052, CY - 0.03, PLAT + mh], text: 'model says ' + (mh * 100).toFixed(1) + ' cm', side: 'l', colour: '#6FEBFF' }, { at: [CX + 0.054, CY - 0.02, PLAT + V.h], text: 'water ' + (V.h * 100).toFixed(1) + ' cm', side: 'r', colour: '#A9DAFF' }]), { avoid: S._inset ? [S._inset] : [] });
    const e = (lm.mark - X.t0) / X.t0 * 100, out = TILES.filter(t => !p[t[0]]).map(t => ({ vena: 'the narrowing jet', visc: 'stickiness', tension: 'surface pull', mEvap: 'evaporation' })[t[0]]), n = 4 - out.length;
    const fin = raced(S), D = Math.abs(lm.mark - X.t0), who = out.length > 2 ? out.length + ' effects' : out.join(' and ');
    K0.header(g, n === 4 ? (fin ? 'All four effects are in the model, and it reached the mark with the water' : 'All four effects are in the model: it says ' + (mh * 100).toFixed(1) + ' cm, the water is at ' + (V.h * 100).toFixed(1) + ' cm') : !fin ? 'Without ' + who + ': which gets to the 5 cm mark first, the model or the water?' : 'Without ' + who + ' the model ' + (D < 0.05 ? 'still arrives with the water: leave it out if you like' : 'arrives ' + D.toFixed(1) + ' s too ' + (e < 0 ? 'soon' : 'late') + ', ' + Math.abs(e).toFixed(1) + ' %' + (Math.abs(e) < 2 ? ': the answer hardly changes' : ': that one matters')),
      n === 4 ? 'pull one block out by its ring to drop that effect, and the race to the red mark starts again' : n < 3 ? 'put a block back to test each effect on its own' : fin ? (out[0] === 'stickiness' ? 'water is thin, so stickiness hardly slows it; in honey it would · now push the block back in' : 'its tube now shows how much the answer changed · push the block back in, then pull out the next') : 'cyan ring = the model’s level · its tube fills when both have reached the red mark');
  }

  /* ---------------- revise: fit, look at what is left over, revise, test ---------------- */
  const KEYS = [['const', 'STEADY', 'flow never changes'], ['prop', 'FADING', 'half deep, half flow'], ['sqrt', 'SQUARE ROOT', 'half deep, 0.7 flow']], KX = i => 0.05 + i * 0.275, KY = -0.215;
  function drawRevise(S, g) {
    const p = S.p, K0 = kit(), G3 = window.GL3, V = S.col, nar = g.w < K0.NARROW, A = window.A3_6A, F = fittedNow(S);
    const pf = (w, z) => w + ' ' + Math.round(z * (nar ? 1.5 : 1)) + 'px ' + SANS;
    const sc = G3.scene(S, 'revise' + p.dmm + (nar ? 'n' : ''), K => {
      K.lab({ w: 2.3, d: 0.95, at: [0, -0.03, 0] }); const c = A.drainColumn(K, { at: [CX, CY, 0], d: p.dmm, tap: true, collar: true }), b = A.board(K, 0.90, 0.56, { at: [0.47, 0.235, 0], z: 0.225, monitor: true, tilt: -0.05, px: 1600 }); K.cable([[CX + 0.03, CY + 0.02, PLAT + 0.68], [CX + 0.10, 0.12, 0.88], [0.0, 0.25, 0.80], [0.1, 0.26, 0.6]], '#20262E');
      const kb = K.group({ at: [KX(1), KY, 0.004], rot: [0.62, 0, 0] }); K.box([0.86, 0.098, 0.020], 'plastic', { in: kb, at: [0, 0, 0.030], m: { color: '#2A313B' }, bevel: 0.006 }); [-0.38, 0.38].forEach(q => K.box([0.02, 0.05, 0.05], 'castIron', { at: [KX(1) + q, KY + 0.02, 0.024] })); K.keep(kb, 0.85, 0.09, 0.09); const ks = KEYS.map((q, i) => { const u = K.group({ in: kb, at: [KX(i) - KX(1), 0, 0.040] }), m = K.box([0.262, 0.078, 0.016], 'plastic', { in: u, at: [0, 0, 0.006], m: { color: '#E9E6DE', emissive: '#39E4FF', emissiveIntensity: 0 }, bevel: 0.005 }), s = K.screen(0.196, 0.068, { in: u, at: [0.031, 0, 0.0144], px: 760, clear: true }); s.paint(q[1], (x, w, h) => { if (nar) { const ln = q[1].split(' '), z = ln.length > 1 ? 122 : 150; ln.forEach((t, k) => text(x, t, w / 2, h * (ln.length > 1 ? 0.28 + 0.46 * k : 0.52), '700 ' + z + 'px ' + SANS, '#17212C', 'center')); return; } text(x, q[1], w / 2, h * 0.34, '700 92px ' + SANS, '#17212C', 'center'); text(x, q[2], w / 2, h * 0.74, '600 72px ' + SANS, '#3C4A59', 'center'); }); return [u, m]; });
      return s => { const W = s.col, f = fittedNow(s), val = s.p.validate, tr = testRun(s), at = t => f ? tr ? tr.at(t) : f.pred(t) + COL.zo : null; const mg = at(W.t); c.show(shown(s, W, { ghost: mg != null ? clamp(mg, 0, COL.H) : null })); KEYS.forEach((q, i) => { const on = s.p.fam === q[0]; ks[i][0].position.z = on ? 0.034 : 0.040; ks[i][1].material.color.set(on ? '#8FEFFF' : '#E9E6DE'); ks[i][1].material.emissiveIntensity = on ? 0.25 : 0; });
        b.paint([Math.floor(W.t * 2), s.p.fam, val, s.p.qv, s.p.resid].join(), (x, w, h) => { x.fillStyle = '#0B1420'; x.fillRect(0, 0, w, h); const D = s.data, res = s.p.resid, x0 = 130, x1 = w - 40, y1 = 105, y0 = res ? h * 0.62 : h - 90, tm = Math.max(40, D.length ? D[D.length - 1].t * 1.12 : 0), hm = val ? 0.6 : Math.max(0.2, Math.ceil(W.h0 * 10) / 10), X2 = t => x0 + t / tm * (x1 - x0), Y2 = q => y0 - clamp(q / hm, -0.05, 1.08) * (y0 - y1);
          text(x, val ? nar ? 'TEST, TAP ON' : 'TEST RUN: TAP ON' : 'LEVEL, cm', x0, 50, pf(700, 48), '#9FC3E6'); text(x, 'model', x1 - (nar ? 480 : 340), 50, pf(700, 46), '#39E4FF'); text(x, 'sensor', x1 - (nar ? 235 : 160), 50, pf(700, 46), '#F4F1E8'); x.strokeStyle = '#2C445C'; x.lineWidth = 3; for (let q = 0; q <= hm + 1e-9; q += hm > 0.35 ? 0.2 : 0.1) { x.beginPath(); x.moveTo(x0, Y2(q)); x.lineTo(x1, Y2(q)); x.stroke(); text(x, (q * 100).toFixed(0), x0 - 18, Y2(q), pf(600, 44), '#9FB4CC', 'right'); }
          const st = [10, 20, 50, 100, 200].find(q => tm / q < 7) || 200; for (let q = 0; q < tm * 0.97; q += st) text(x, q + (q ? '' : ' s'), X2(q), (res ? h - 40 : y0 + 44), pf(600, 42), '#9FB4CC', 'center'); const sk = Math.max(1, Math.ceil(D.length / 130)); x.fillStyle = '#F4F1E8'; D.forEach((q, j) => { if (j % sk) return; x.beginPath(); x.arc(X2(q.t), Y2(q.h), 8, 0, TAU); x.fill(); }); if (f) { x.strokeStyle = '#39E4FF'; x.lineWidth = 8; x.beginPath(); for (let j = 0; j <= 160; j++) { const t = tm * j / 160, q = at(t); j ? x.lineTo(X2(t), Y2(q)) : x.moveTo(X2(t), Y2(q)); } x.stroke(); }
          if (res) { const c0 = h * 0.79, sco = val ? tr : f, lc = val && !tested(s) ? '#9FC3E6' : sco ? SAYS[val ? testSays(sco) : sco.random ? 'noise' : 'pattern'][2] : '#FFB27A', mm = sco ? Math.max(4, sco.rms * 2600) : 10, ys = q => c0 - clamp(q * 1000 / mm, -1, 1) * h * 0.105; text(x, nar ? 'LEFT OVER, mm' : 'LEFT OVER (sensor − model), mm', x0, h * 0.675, pf(700, 42), lc); x.strokeStyle = '#3E5B78'; x.lineWidth = 3; x.beginPath(); x.moveTo(x0, c0); x.lineTo(x1, c0); x.stroke(); text(x, '+' + mm.toFixed(0), x0 - 18, ys(mm / 1000), pf(600, 38), '#9FB4CC', 'right'); text(x, '−' + mm.toFixed(0), x0 - 18, ys(-mm / 1000), pf(600, 38), '#9FB4CC', 'right'); if (f) D.forEach((q, j) => { if (j % sk || (!val && q.h - COL.zo <= FIT_FROM)) return; const e = q.h - at(q.t); x.fillStyle = lc; x.fillRect(X2(q.t) - 4, Math.min(c0, ys(e)), 8, Math.max(3, Math.abs(ys(e) - c0))); }); } }); };
    }, { focus: [0.2, 0, 0.3], radius: 1.1, frame: [[-0.55, -0.27, 0], [0.96, 0.05, 0.85]], view: { theta: -1.53, phi: 0.19 } });
    phone(sc, nar, g.w < 480 ? [[-0.44, -0.27, 0], [0.92, 0.05, 0.84]] : [[-0.55, -0.27, -0.11], [0.96, 0.05, 0.85]], 0.19); G3.draw(g, S, sc, { bg: BG });
    KEYS.forEach((q, i) => G3.handle(g, S, [KX(i) - 0.118, KY - 0.035, 0.044], 'fam:' + q[0], { r: nar ? 8 : 10 })); G3.handle(g, S, [CX - 0.05, CY - 0.045, PLAT + V.h0], 'h0', { r: nar ? 9 : 12 }); const kq = clamp(V.q.qin / 5e-5, 0, 1) * 1.35, tv = [CX - 0.13 - 0.045 * Math.cos(kq), CY + 0.022, 0.50 + 0.045 * Math.sin(kq)]; G3.handle(g, S, tv, 'tapv', { r: nar ? 9 : 12 });
    if (nar) G3.labels(g, S, [{ at: tv, r: 10, text: 'tap', side: 'b', colour: '#9CCBF7' }, { at: [CX - 0.05, CY - 0.045, PLAT + V.h0], r: 10, text: 'start', side: 'l', colour: '#FFB3AC' }]);
    else G3.labels(g, S, [{ at: tv, r: 11, text: p.validate ? 'tap ' + p.qv.toFixed(1) + ' L/min' : 'tap shut', sub: p.validate ? null : 'lift it to test the model', side: 'l', colour: '#9CCBF7' }, { at: [CX - 0.05, CY - 0.045, PLAT + V.h0], r: 11, text: 'start ' + p.h0 + ' cm', side: 'l', colour: '#FFB3AC' }]);
    const hs = steadyLevel(p.dmm, p.qv / 60000, ALL), nm = { const: 'steady', prop: 'fading', sqrt: 'square-root' }[p.fam], mm = F ? (F.rms * 1000).toFixed(1) : '', T2 = testRun(S); let vq = '…'; if (p.validate && T2) { const y = T2.pr[Math.min(T2.pr.length - 1, 8000)][1] + COL.zo; vq = y > COL.H - 0.003 ? 'fill to the brim' : y < COL.zo + 0.004 ? 'run empty' : 'settle at ' + (y * 100).toFixed(1) + ' cm'; } const real = hs > COL.H ? 'fills to the brim' : 'settles at ' + (hs * 100).toFixed(1) + ' cm', still = tested(S);
    K0.header(g, !F ? (S.ta ? 'Collecting readings: the sensor takes two a second' : 'Three models, one falling level: which one will fit?') : p.validate ? 'New test, tap on: the ' + nm + ' model says it will ' + vq + '. ' + (still ? 'The column ' + (hs > COL.H ? real : 'settles at ' + (V.h * 100).toFixed(1) + ' cm') : 'The column is at ' + (V.h * 100).toFixed(1) + ' cm') : F.random && p.fam !== 'sqrt' && V.stall == null ? 'So far the ' + nm + ' model fits to ' + mm + ' mm. Let the run go on before you trust it' : F.random ? 'The ' + nm + ' model misses by only ' + mm + ' mm, and what is left over is just noise' : 'The ' + nm + ' model misses by ' + mm + ' mm, and what is left over makes a pattern: revise it',
      p.validate ? !tested(S) ? 'a model earns trust on a run it has not seen · the verdict comes when the level settles' : 'it missed this new run by ' + (T2.rms * 1000).toFixed(1) + ' mm: ' + { noise: 'just noise, so the model holds', small: 'a small miss, mostly on one side. Not perfect, but good enough to say where the water settles', pattern: 'far more than the sensor’s noise, so the shape is wrong' }[testSays(T2)] + ' · press another key to compare' : (F ? S.data.length + ' readings · ' + FAMILY[p.fam].law + ' · ' : '') + 'press a key to choose a model · then lift the tap to test it on a new run');
  }

  function drawStage(S, g) { flowsNow(S); ({ why: drawTown, diagram: drawDiagram, scale: drawScale, leaves: drawLeaves, revise: drawRevise })[S.p.setup](S, g); }

  /* where the bench run ends (cm level it goes to) and how long it takes to get within 3 mm of it, from
     the apparatus itself in half-second steps: the verdict and the playing speed both come from here */
  const ENDS = {}, NICE = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60];
  function endOf(p) {
    const fl = valves(p), Q = qinOf(p), key = [p.dmm, p.h0, Q, fl.tap, fl.drain, fl.leak, fl.evap].join('|'); if (ENDS[key]) return ENDS[key];
    const V = vessel(1, p.dmm, p.h0 / 100), dt = 0.5, H = [V.h]; let t = 0, over = false;
    while (t < 8000) { const a = flowsOf(V, V.h, ALL, fl, Q), b = flowsOf(V, clamp(V.h + a.dhdt * dt / 2, 0, V.H - 1e-7), ALL, fl, Q); if (a.over > 0) { over = true; break; } if (Math.abs(a.dhdt) < 1e-6) break; V.h = clamp(V.h + b.dhdt * dt, 0, V.H); t += dt; H.push(V.h); }
    const when = tol => { let i = H.length - 1; while (i > 0 && Math.abs(H[i - 1] - V.h) < tol) i--; return i * dt; };
    return (ENDS[key] = { h: V.h, t: when(0.003), rest: when(0.001), over });
  }

  /* ---------------- the student's hands ---------------- */
  function onDrag(S, e) {
    const p = S.p, up = e.phase === 'end', G3 = window.GL3, along = (a, b) => { const q = G3.at(S, a), r = G3.at(S, b), dx = r.x - q.x, dy = r.y - q.y; return ((e.x - q.x) * dx + (e.y - q.y) * dy) / (dx * dx + dy * dy || 1); };
    if (e.phase === 'start') { S.dg = { y0: e.y, x0: e.x, moved: 0 }; if (e.id.startsWith('tile:')) { const k = e.id.slice(5); S.pull = { k, v: p[k] ? 0 : 1, v0: p[k] ? 0 : 1 }; } return; }
    const D = S.dg || (S.dg = { y0: e.y, x0: e.x, moved: 0 }); D.moved = Math.max(D.moved, Math.hypot(e.x - D.x0, e.y - D.y0));
    if (e.id === 'guess') { if (up) return; const c = G3.at(S, [CLOCK_AT[0], CLOCK_AT[1] - 0.166, 0.43]), a = Math.atan2(e.x - c.x, c.y - e.y); p.guess = Math.round((((a / TAU - 0.5) * 12) % 12 + 12) % 12 * 4) / 4; return; }
    if (e.id === 'h0') { if (up) return; const v = clamp(Math.round(along([CX - 0.05, CY - 0.045, PLAT], [CX - 0.05, CY - 0.045, PLAT + 0.6]) * 60), 10, 58); if (v !== p.h0) { p.h0 = v; setup(S); } return; }
    if (e.id === 'tapv') { const max = 3; if (up) { if (D.moved < 5) { if (p.setup === 'diagram') p.tap = !p.tap; else { S.keep = S.keys; p.validate = !p.validate; setup(S); } } else if (p.setup === 'revise' && D.v != null) { const on = D.v > 0.3; if (on) p.qv = clamp(Math.round(D.v * 10) / 10, 0.5, 3); if (on || p.validate) { S.keep = S.keys; p.validate = on; setup(S); } } return; } if (D.q0 == null) D.q0 = p.setup === 'diagram' ? (p.tap ? p.qin : 0) : p.validate ? p.qv : 0; D.v = clamp(D.q0 + (D.y0 - e.y) / 70 * max, 0, max); if (p.setup === 'diagram') { p.tap = D.v > 0.1; if (p.tap) p.qin = clamp(Math.round(D.v * 10) / 10, 0.2, 3); } return; }
    if (e.id === 'flip') { if (up) p.board = p.board === 'flow' ? 'stock' : 'flow'; return; }
    if (e.id.startsWith('sw:')) { if (up) { const k = e.id.slice(3); p[k] = !p[k]; } return; }
    if (e.id.startsWith('fam:')) { if (up) { p.fam = e.id.slice(4); keyed(S); } return; }
    if (e.id.startsWith('tile:') && S.pull) { const k = S.pull.k; if (up) { const was = p[k]; p[k] = D.moved < 5 ? !p[k] : S.pull.v < 0.5; S.pull = null; if (p[k] !== was) rerace(S); return; } S.pull.v = clamp(S.pull.v0 + (e.y - D.y0) / 55, 0, 1.1); return; }
    if (e.id === 'size') { if (up) { const o = [2, 4, 10], i = o.indexOf(p.model), d = D.y0 - e.y; const j = D.moved < 5 ? (i + 1) % 3 : d > 18 ? Math.max(0, i - (d > 90 ? 2 : 1)) : d < -18 ? Math.min(2, i + (d < -60 ? 2 : 1)) : i; if (j !== i) { p.model = o[j]; setup(S); } } }
  }

  /* ---------------- predict first, then words (GL3_GUIDE §7) ---------------- */
  /* how much faster than life each bench run is played: from how long this very run will take, so that
     what it teaches takes about 10 to 20 s whatever the hole and the start level */
  const RATES = {};
  function fasterOf(q) {
    const p = Object.assign({}, BASE, q), key = [p.setup, p.dmm, p.h0, p.validate, p.setup === 'diagram' ? [p.tap, p.qin, p.drain, p.leak, p.evap] : p.setup === 'scale' ? p.model : p.qv].join('|'); if (RATES[key]) return RATES[key]; if (p.setup === 'why') return 1;
    const want = p.setup === 'diagram' ? endOf(p).t / 15 : p.setup === 'scale' ? halfTime(p.dmm, 0.5, ALL) / 14 : p.setup === 'leaves' ? markTime(p.dmm, p.h0 / 100, ALL) / 10 : p.validate ? endOf(p).rest / 18 : drainTime(p.dmm, p.h0 / 100, ALL) / 20;
    return (RATES[key] = p.setup === 'diagram' && want < 1 ? 5 : NICE.reduce((a, b) => Math.abs(Math.log(b / Math.max(want, 1))) < Math.abs(Math.log(a / Math.max(want, 1))) ? b : a));
  }
  const PREDICT = {
    why: { about: S => S.p.pop + '|' + S.p.saving, ask: S => 'The pump that fills the tower has failed at 18:00. ' + S.p.pop.toLocaleString('en') + ' people keep using water. When will the taps run dry?', options: [{ v: 0, label: 'Before 23:00' }, { v: 1, label: '23:00 to 01:00' }, { v: 2, label: '01:00 to 03:00' }, { v: 3, label: 'After 03:00' }], answer: S => S.tw.dry == null ? 3 : S.tw.dry < 5 ? 0 : S.tw.dry < 7 ? 1 : S.tw.dry < 9 ? 2 : 3, done: S => S.tw.dry != null || S.tw.t >= 15.9,
      now: 'Set the gold hand to your exact time, then compare it with the model and the town.', why: S => { const m = modelOf(S).dry; return (S.tw.dry != null ? 'It ran dry at ' + clockOf(S.tw.dry) + '. ' : '') + (m != null ? 'The model said ' + clockOf(m) + ' at the start, before anyone had to go thirsty. That is why we build models.' : ''); } },
    diagram: { about: S => [S.p.tap ? S.p.qin : 0, S.p.drain, S.p.leak, S.p.h0, S.p.dmm].join('|'),
      ask: S => 'The water starts ' + S.p.h0 + ' cm deep. ' + (S.p.tap ? 'The tap lets in ' + S.p.qin.toFixed(1) + ' litres a minute' : 'The tap is shut') + (S.p.drain ? ' and a ' + S.p.dmm + ' mm hole lets water out' : ' and the hole at the bottom is shut') + (S.p.leak ? ', with a small leak at 30 cm' : '') + '. If you wait, what will the level do?',
      options: [{ v: 'empty', label: 'Fall to the bottom' }, { v: 'settle', label: 'Change, then settle at a new level' }, { v: 'over', label: 'Rise to the brim' }, { v: 'same', label: 'Stay where it is' }],
      answer: S => { const e = endOf(S.p); return e.over ? 'over' : e.h < COL.zo + 0.006 ? 'empty' : Math.abs(e.h - S.p.h0 / 100) < 0.003 ? 'same' : 'settle'; }, done: S => S.col.t > 3 * fasterOf(S.p) && (endOf(S.p).over ? S.col.q.over > 0 : Math.abs(S.col.h - endOf(S.p).h) < 0.003),
      now: 'Watch the arrows on the board. Then turn the board over: the flowchart shows the steps the model repeats.',
      why: S => { const w = PREDICT.diagram.answer(S), cm = (endOf(S.p).h * 100).toFixed(0) + ' cm'; return w === 'over' ? 'More came in than could get out, so the water rose to the brim. Now it spills from the spout as fast as it fills.' : w === 'empty' ? 'More went out than came in all the way down, so the column emptied to the hole.' : w === 'same' ? 'The flow in and the flow out were already equal, so nothing built up and nothing ran down.' : 'It stopped at ' + cm + ', where the flow in equals the flow out. Less depth pushes the water out more slowly, so the two flows meet.'; } },
    scale: { about: S => S.p.model + '|' + S.p.dmm, ask: S => 'The copy is ' + S.p.model + ' times smaller in every way. Both start together. How much sooner will the copy be half empty?', options: [{ v: 'S', label: 'Less than 1.7 times sooner' }, { v: 'R', label: 'About 2 times sooner' }, { v: 'M', label: 'More than 2.2 times sooner' }, { v: 'N', label: 'It will never get there' }], answer: S => { const q = S.mini.half == null ? 0 : S.col.half / S.mini.half; return !q ? 'N' : q > 2.2 ? 'M' : q < 1.7 ? 'S' : 'R'; }, done: S => S.mini && ((S.col.half != null && S.mini.half != null) || (S.mini.stall != null && S.mini.half == null && S.col.half != null)),
      why: S => S.mini.half == null ? 'Water clings to a tiny hole. That pull does not shrink with the copy, so the copy stopped.' : 'It was only ' + (S.col.half / S.mini.half).toFixed(1) + ' times sooner. The copy is less deep, so its jet is slower too. Time does not shrink like length.' },
    leaves: { ask: 'The model holds four real effects. Which one will spoil the model most if you leave it out?', options: [{ v: 'vena', label: 'The jet narrows' }, { v: 'visc', label: 'The water is a little sticky' }, { v: 'tension', label: 'The surface pulls' }, { v: 'evap', label: 'Water dries up' }], answer: S => effects(S).rows.reduce((a, b) => Math.abs(b.dt) > Math.abs(a.dt) ? b : a).k, done: S => Object.keys(S.tried || {}).length >= 4 && !S.pull,
      now: 'Pull out one block, watch the race to the red mark, then push it back and try the next.', why: S => { const R = effects(S).rows.slice().sort((a, b) => Math.abs(b.dt) - Math.abs(a.dt)), N = { vena: 'the narrowing jet', visc: 'the stickiness of water', tension: 'the pull of the surface', evap: 'evaporation' }, q = v => Math.abs(v) < 0.1 ? 'less than 0.1 %' : Math.abs(v).toFixed(Math.abs(v) < 10 ? 1 : 0) + ' %'; return 'Leaving out ' + N[R[0].k] + ' changes the time to reach the mark by ' + q(R[0].dt) + '. Next comes ' + N[R[1].k] + ', with ' + q(R[1].dt) + '. A good model keeps what matters and leaves out the rest on purpose.'; } },
    revise: { ask: 'Three models want to describe this falling level. Which will leave only random noise when you compare it with the sensor?', options: [{ v: 'const', label: 'Steady: the flow never changes' }, { v: 'prop', label: 'Fading: half as deep, half the flow' }, { v: 'sqrt', label: 'Square root: half as deep, 0.7 of the flow' }, { v: 'all', label: 'More than one of them' }, { v: 'none', label: 'None of them' }], answer: S => { const w = ['const', 'prop', 'sqrt'].filter(f => { const F = fit(f, S.p.validate ? calibration(S).data : S.data, COL.zo); return F && F.random; }); return w.length > 1 ? 'all' : w[0] || 'none'; }, done: S => S.col.stall != null && KEYS.every(k => (S.keys || {})[k[0]]) && !S.p.validate, now: S => { if (S.p.validate) return 'This is the test run. Shut the tap to finish the first run and get your answer.'; const left = KEYS.filter(k => !(S.keys || {})[k[0]]).map(k => k[1].toLowerCase()); return left.length ? 'Press each key and look at what it leaves over. Still to try: ' + left.join(', ') + '.' : 'All three are tried. Let the column drain to the end.'; }, why: S => PREDICT.revise.answer(S) === 'all' ? 'This run was too short to tell them apart. Start from a higher level and try again.' : 'A bend in what is left over means the shape is wrong. Only the square-root model leaves no pattern.' }
  };
  /* a verdict, once reached, stands until the question changes */
  Object.keys(PREDICT).forEach(k => {
    const P = PREDICT[k], raw = { done: P.done, answer: P.answer, why: P.why }, val = (q, S) => typeof q === 'function' ? q(S) : q;
    const hold = S => { const key = k + '|' + (P.about ? P.about(S) : ''); if (S.res && S.res.key === key) return S.res; if (!raw.done(S)) return null; S.res = { key, v: val(raw.answer, S), why: '' }; S.res.why = val(raw.why, S); return S.res; };
    P.done = S => !!hold(S); P.answer = S => { const h = hold(S); return h ? h.v : val(raw.answer, S); }; P.why = S => { const h = hold(S); return h ? h.why : val(raw.why, S); };
  });
  const PLAIN = {
    why: 'water left = full tower − everything the town has used so far. The model adds up the town’s use one minute at a time.',
    diagram: S => 'change in the stock each second = flow in − all the flows out. Now: <b>' + (S.col.q.qin * 1e6).toFixed(1) + '</b> − <b>' + ((S.col.q.dr.Q + S.col.q.lk.Q + S.col.q.ev + S.col.q.over) * 1e6).toFixed(1) + '</b> mL.',
    scale: 'The deeper the water, the faster it is pushed out. A copy is less deep, so its water leaves more slowly, and time shrinks less than length does.',
    leaves: 'A model is simpler than the real thing on purpose. Leave something out if your answer hardly changes. Keep it if the answer does.',
    revise: 'left over = what the sensor read − what the model said. If that looks random, the model has the right shape. If it bends, change the model.'
  };

  /* ============================================================
     PLOTS
     ============================================================ */
  /* a graph may show what the prediction asked about only once the run has shown it */
  const seen = S => !!PREDICT[S.p.setup].done(S);
  function levelPlot(S, g) {
    const K = kit(), p = S.p, t = th(g);
    if (p.setup === 'why') return towerPlot(S, g);
    const V = S.col, D = S.data;
    const tEnd = Math.max(30, V.t, p.setup === 'leaves' ? (leavesModel(S).stall || 0) * 1.05 : 0, p.setup === 'revise' && p.validate ? 240 : 0);
    const ax = K.secAxis(0, tEnd);
    const items = [{ c: '#E7EDFB', dot: true, label: 'sensor readings' }];
    if (p.setup === 'leaves') items.push({ c: '#FFD36B', label: 'the model' });
    if (p.setup === 'revise') items.push({ c: '#FFD36B', label: FAMILY[p.fam].name.toLowerCase() });
    if (p.setup === 'scale') items.push({ c: '#FFD36B', label: '1:' + p.model + ' copy' + (seen(S) ? ', its times stretched by ' + Math.sqrt(p.model).toFixed(1) : ', drawn to the full size’s depth') });
    const Kk = K.plotKey(g, items);
    const P = g.Plot(Object.assign({ xmin: 0, xmax: tEnd, ymin: 0, ymax: 60, pad: { t: Kk.t },
      xlabel: ax.unit === 'min' ? 'time, minutes' : 'time, s', ylabel: 'level on the scale, cm', yfmt: v => v.toFixed(0) }, ax)).frame();
    Kk.draw(P);
    const ctx = g.ctx;
    P.clip(() => {
      if (p.setup === 'leaves') { const lm = leavesModel(S); P.line(lm.pts.filter(q => q[0] <= V.t + 0.25).map(q => [q[0], q[1] * 100]), '#FFD36B', 2); }
      if (p.setup === 'revise' && fittedNow(S)) {
        const F = fittedNow(S);
        if (p.validate) P.line(testRun(S).pr.filter(q => q[0] <= tEnd).map(q => [q[0], (q[1] + COL.zo) * 100]), '#FFD36B', 2);
        else { const pts = []; for (let tt = 0; tt <= tEnd; tt += tEnd / 200) pts.push([tt, (F.pred(tt) + COL.zo) * 100]); P.line(pts, '#FFD36B', 2); }
      }
      if (p.setup === 'scale' && S.mini) {
        const M = S.mini, s = seen(S) ? Math.sqrt(M.s) : 1;
        P.line(S.miniData.map(q => [q.t * s, (q.h - M.zo) / M.head0 * (V.head0) * 100 + COL.zo * 100]), '#FFD36B', 2);
      }
      ctx.fillStyle = '#E7EDFB';
      const every = Math.max(1, Math.floor(D.length / 400));
      D.forEach((d, i) => { if (i % every === 0) { ctx.beginPath(); ctx.arc(P.X(d.t), P.Y(d.h * 100), 1.6, 0, TAU); ctx.fill(); } });
    });
  }
  function towerPlot(S, g) {
    const K = kit(), p = S.p, tw = S.tw, m = modelOf(S);
    const Kk = K.plotKey(g, [{ c: '#9FF0FF', label: 'the model, made at 18:00' }, { c: '#FFD27A', label: 'the real tower' }]);
    const P = g.Plot({ xmin: 0, xmax: 14, ymin: 0, ymax: 100, pad: { t: Kk.t }, xlabel: 'clock', ylabel: 'water in the tower, %',
      xticks: [0, 2, 4, 6, 8, 10, 12, 14], xfmt: v => clockOf(v), yfmt: v => v.toFixed(0) }).frame();
    Kk.draw(P);
    P.clip(() => {
      if (S.ta) P.line(m.pts.map(q => [q[0], 100 * q[1] / TOWER_V]), '#9FF0FF', 2, [6, 4]); else P.tag(6, 50, 'the model’s answer waits for yours', g.theme['text-3'], 'center');
      P.line(tw.hist.map(q => [q[0], 100 * q[1] / TOWER_V]), '#FFD27A', 2.5);
      P.vline(tw.t, g.alpha(g.theme['text-2'], .5), [2, 3]);
      if (S.ta && m.dry != null) P.dot(m.dry, 0, 4, '#9FF0FF');
      if (tw.dry != null) P.dot(tw.dry, 0, 5, '#FFD27A', g.alpha('#FFFFFF', .9));
    });
  }
  function secondPlot(S, g) {
    const K = kit(), p = S.p, t = th(g), ctx = g.ctx;
    if (p.setup === 'why') {
      const Kk = K.plotKey(g, [{ c: '#FFD27A', label: 'what the town uses' }, { c: '#9FF0FF', label: 'what the model thinks it uses', dash: [6, 4] }]);
      const P = g.Plot({ xmin: 0, xmax: 14, ymin: 0, ymax: Math.max(50, meanUse(p) * 2.2), pad: { t: Kk.t }, xlabel: 'clock', ylabel: 'm³ an hour',
        xticks: [0, 2, 4, 6, 8, 10, 12, 14], xfmt: v => clockOf(v), yfmt: v => v.toFixed(0) }).frame();
      Kk.draw(P);
      const A = [], B = [];
      for (let x = 0; x <= 14; x += 0.1) { A.push([x, realUse(x, p)]); B.push([x, modelUse(x, p)]); }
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
      const Kk = K.plotKey(g, [{ c: '#FFD36B', dot: true, label: 'measured on each copy' }, { c: '#9FCBFF', label: 'if time shrank like the square root of size', dash: [6, 4] }]);
      const P = g.Plot({ xmin: -1.4, xmax: 0, ymin: 0, ymax: 2.2, pad: { t: Kk.t }, xlabel: 'height of the column, m', ylabel: 'time to half, s',
        xticks: [-1, -0.5, 0], yticks: [0, 1, 2], xfmt: v => (Math.pow(10, v)).toFixed(v < -0.9 ? 2 : 1), yfmt: v => Math.pow(10, v).toFixed(0) }).frame();
      if (!seen(S)) { P.tag(-0.7, 1.1, 'fills in when both columns are half empty', t['text-3'], 'center'); return; }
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
      const Kk = K.plotKey(g, [{ c: 'rgba(123,224,138,.8)', box: true, label: 'change in the time to the mark if left out' }], 'each step up the scale is ten times more');
      // a log axis done by hand: plot log10(|Δ|)
      const P2 = g.Plot({ xmin: -0.5, xmax: 3.5, ymin: -4, ymax: 2, pad: { t: Kk.t, b: 40 }, xlabel: '', ylabel: 'change, %', xticks: [], yticks: [-4, -3, -2, -1, 0, 1, 2], yfmt: v => (Math.pow(10, v) >= 1 ? Math.pow(10, v).toFixed(0) : String(Math.pow(10, v))) }).frame();
      Kk.draw(P2);
      const on = { vena: S.p.vena, visc: S.p.visc, tension: S.p.tension, evap: S.p.mEvap };
      X.rows.forEach((r, i) => {
        const v = Math.log10(Math.max(1e-4, Math.abs(r.dt)));
        if (!S.tried[r.k]) return; P2.clip(() => P2.bar(i, v, 0.32, -4, on[r.k] ? 'rgba(123,224,138,.8)' : 'rgba(110,120,140,.45)'));
        ctx.save(); ctx.font = '500 9px "IBM Plex Mono",monospace'; ctx.fillStyle = t['text-2']; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText(['narrowing jet', 'stickiness', 'surface pull', 'evaporation'][i], P2.X(i), P2.y0 + 6);
        ctx.fillText(Math.abs(r.dt) < 0.001 ? '< 0.001 %' : (Math.abs(r.dt) >= 1 ? Math.abs(r.dt).toFixed(0) : Math.abs(r.dt).toPrecision(1)) + ' %', P2.X(i), P2.y0 + 18);
        ctx.restore();
      });
      return;
    }
    // revise: drain time against start head, log–log — the slope names the law
    const LD = landscape(S), F = fittedNow(S);
    const Kk = K.plotKey(g, [{ c: '#E7EDFB', dot: true, label: 'the column, measured' }, { c: '#FFD36B', label: FAMILY[p.fam].name.toLowerCase() + ', fitted' }]);
    const P = g.Plot({ xmin: -1.4, xmax: -0.2, ymin: 1, ymax: 2.6, pad: { t: Kk.t }, xlabel: 'starting depth, m', ylabel: 'time to empty, s',
      xticks: [-1.3, -1, -0.7, -0.3], yticks: [1, 1.5, 2, 2.5], xfmt: v => Math.pow(10, v).toFixed(2), yfmt: v => Math.pow(10, v).toFixed(0) }).frame();
    if (!seen(S)) { P.tag(-0.8, 1.8, 'fills in when you have tried the models', t['text-3'], 'center'); return; }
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
    ctx.fillText('twice as deep takes ' + Math.pow(2, slope).toFixed(1) + ' times as long, not twice', P.x1 - 4, P.y0 - 4);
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
        { label: 'Town uses now', value: (tw.dry != null ? 0 : realUse(tw.t, p)).toFixed(0), unit: 'm³/h', hint: tw.dry != null ? 'nothing is left to use' : 'of which leaks ' + (LEAKAGE * meanUse(p)).toFixed(0) },
        { label: 'Model: dry at', value: !S.ta ? '—' : m.dry != null ? clockOf(m.dry) : 'after 10:00', flag: S.ta ? 'accent' : '', hint: S.ta ? m.steps + ' steps of one minute' : 'make your own prediction first' },
        { label: 'Real: dry at', value: tw.dry != null ? clockOf(tw.dry) : '—', flag: tw.dry != null ? 'crit' : '', hint: tw.dry != null ? 'the taps ran dry' : S.ta ? 'the evening is still running' : 'the evening has not started' },
        { label: 'Your prediction', value: clockOf(p.guess), hint: tw.dry != null ? 'you were ' + Math.abs(Math.round((p.guess - tw.dry) * 60)) + ' min ' + (p.guess > tw.dry ? 'late' : 'early') : 'drag the gold hand on the town clock' },
        { label: 'Model error', value: tw.dry != null && m.dry != null ? ((m.dry - tw.dry) * 60).toFixed(0) : '—', unit: 'min', hint: p.leakModel ? 'leaks are in the model' : 'the model leaves out the leaks' }
      ];
    }
    const base = [
      { label: 'Level', value: cm(V.h), unit: 'cm', flag: 'accent', hint: 'the sensor reads ' + (S.data.length ? cm(S.data[S.data.length - 1].h) : '—') + ' cm' },
      { label: 'Stopwatch', value: V.t.toFixed(1), unit: 's', hint: V.stall != null ? 'the jet stopped at ' + V.stall.toFixed(1) + ' s' : !V.t ? (S.ta ? 'ready to go again' : 'not started') : p.setup === 'revise' && tested(S) ? 'stopped: the level has settled' : 'running' }
    ];
    if (p.setup === 'diagram') return base.concat([
      { label: 'Flow in (tap)', value: (q.qin * 1e6).toFixed(1), unit: 'mL/s', hint: p.tap ? (p.qin).toFixed(1) + ' L/min on the meter' : 'tap closed' },
      { label: 'Out: the hole', value: (q.dr.Q * 1e6).toFixed(1), unit: 'mL/s', hint: 'jet at ' + q.dr.v.toFixed(2) + ' m/s' },
      { label: 'Out: the leak', value: (q.lk.Q * 1e6).toFixed(2), unit: 'mL/s', hint: p.leak ? (V.h > COL.leakZ ? q.lk.Q > 0 ? 'water above the leak' : 'the water’s skin holds it back' : 'water below it: nothing') : 'taped over' },
      { label: 'Evaporation', value: (q.ev * 3.6e9).toFixed(1), unit: 'mL/h', hint: p.evap ? 'off the surface' : 'lid on' },
      { label: 'Level changes', value: !S.ta ? '—' : (Math.abs(q.dhdt) < 5e-6 ? 0 : q.dhdt * 1000).toFixed(2), unit: 'mm/s', flag: q.dhdt > 0 ? 'ok' : '', hint: q.over > 0 ? 'full: it spills as fast as it fills' : '(in − out) ÷ area' }
    ]);
    if (p.setup === 'scale') {
      const M = S.mini;
      return base.concat([
        { label: 'Copy scale', value: '1:' + M.s, hint: 'hole ' + (p.dmm / M.s).toFixed(2) + ' mm' },
        { label: 'Full half-time', value: V.half != null ? V.half.toFixed(1) : '—', unit: 's' },
        { label: 'Copy half-time', value: M.half != null ? M.half.toFixed(1) : M.stall != null ? 'never' : '—', unit: M.half != null ? 's' : '', flag: M.stall != null && M.half == null ? 'crit' : '' },
        { label: 'Full ÷ copy', value: V.half != null && M.half != null ? (V.half / M.half).toFixed(2) : '—', flag: 'accent', hint: V.half != null && M.half != null ? 'not ' + M.s + ': less depth pushes the water out more slowly' : 'how many times sooner the copy got there' },
        { label: 'Water left hanging in the copy', value: M.stall != null ? ((M.h - M.zo) * 1000).toFixed(0) : '—', unit: M.stall != null ? 'mm' : '', hint: M.stall != null ? 'the pull of the surface at the hole holds it up' : S.ta ? 'the copy is still running' : 'not started' }
      ]);
    }
    if (p.setup === 'leaves') {
      const lm = leavesModel(S), X = effects(S);
      return base.concat([
        { label: 'Model at the 5 cm mark', value: V.t >= lm.mark ? lm.mark.toFixed(1) : '—', unit: V.t >= lm.mark ? 's' : '', flag: 'accent', hint: V.t >= lm.mark ? '' : V.t ? 'the model is still draining' : 'not started' },
        { label: 'Water at the 5 cm mark', value: V.h <= MARK ? X.t0.toFixed(1) : '—', unit: V.h <= MARK ? 's' : '', hint: V.h <= MARK ? 'read off the column' : V.t ? 'the column is still draining' : 'not started' },
        { label: 'Model error', value: raced(S) ? ((lm.mark - X.t0) / X.t0 * 100).toFixed(1) : '—', unit: raced(S) ? '%' : '', flag: !raced(S) ? '' : Math.abs(lm.mark - X.t0) / X.t0 > 0.05 ? 'warn' : 'ok' },
        !q.dr.Cd || p.vena && !S.tried.vena ? { label: 'The jet’s area', value: '—', unit: '', hint: q.dr.Cd ? 'pull out the jet block to look inside the hole' : 'no jet now' } : { label: 'The jet’s area', value: (100 * (q.dr.Cd || 0)).toFixed(0), unit: '% of the hole’s', hint: 'so it is ' + (p.dmm * Math.sqrt(q.dr.Cd || 0)).toFixed(1) + ' mm wide, from a ' + p.dmm + ' mm hole' },
        { label: 'Jet speed', value: q.dr.v.toFixed(2), unit: 'm/s', hint: 'range ' + (q.dr.v * Math.sqrt(2 * (PLAT + COL.zo) / G) * 100).toFixed(0) + ' cm' }
      ]);
    }
    const F = fittedNow(S), T2 = testRun(S);
    return base.concat([
      { label: 'Model', value: FAMILY[p.fam].name, hint: FAMILY[p.fam].law },
      { label: p.validate ? 'Misses the new run by' : 'Misses by', value: (p.validate ? T2 : F) ? ((p.validate ? T2 : F).rms * 1000).toFixed(1) : '—', unit: 'mm', flag: p.validate && !tested(S) ? '' : F ? ((p.validate ? T2 && T2.rms < GOOD : F.random) ? 'ok' : 'warn') : '', hint: p.validate && F ? 'it missed the run it learned from by ' + (F.rms * 1000).toFixed(1) + ' mm' : 'a typical miss, reading by reading' },
      { label: 'What is left over', value: p.validate && !tested(S) ? '…' : p.validate && T2 ? SAYS[testSays(T2)][0] : F ? (F.random ? 'noise' : 'a pattern') : '—', flag: p.validate && !tested(S) ? '' : p.validate && T2 ? SAYS[testSays(T2)][1] : F ? (F.random ? 'ok' : 'warn') : '', hint: F ? (p.validate ? !tested(S) ? 'judged when the level settles' : (T2 && testSays(T2) === 'small' ? 'mostly on one side, but under 5 mm' : 'in this new run') : F.runs + ' sign changes in ' + F.n + ' · the last 3 cm are left out') : '' },
      { label: 'Predicts empty at', value: F ? (F.empty < Infinity ? F.empty.toFixed(0) : 'never') : '—', unit: F && F.empty < Infinity ? 's' : '', hint: 'with the tap shut' },
      { label: 'Tap (the test)', value: p.validate ? p.qv.toFixed(1) : 'off', unit: p.validate ? 'L/min' : '', hint: p.validate ? tested(S) ? 'the column has settled at ' + cm(V.h) + ' cm' : 'the column is still moving' : 'lift the tap to test the model on a new run' }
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
      if (fl.evap) terms.push(E.op('−') + ' ' + E.n(q.ev * 1e6, 'mL/s') + E.sub('evaporation')); if (q.over > 0) terms.push(E.op('−') + ' ' + E.n(q.over * 1e6, 'mL/s') + E.sub('spout'));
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
    stageHint: S => 'Drag to turn · scroll to zoom' + (S.p.setup === 'why' ? ' · 21 minutes pass each second' : ' · played ' + fasterOf(S.p) + ' times faster than life'),
    lede: 'A clear column of water drains through a small hole, watched by a level sensor. The column behaves like a real one. ' +
      '<b>Your models are simpler</b>, and you judge them only against what the sensor reads. Answer a town’s question before the town can. ' +
      'Read one system from a diagram and a flowchart. Race a small copy and a digital model against the real thing. ' +
      'Leave things out on purpose. Then test a model on a run it has never seen.',

    params: preset({}),
    presets: [
      { name: 'The town’s tower: the pump fails at 18:00', params: preset({}) },
      { name: 'Water saving announced at 21:00', params: preset({ saving: true }) },
      { name: 'Tap and hole together: the level settles', params: preset({ setup: 'diagram', qin: 1.5, h0: 30 }) },
      { name: 'A leak halfway up', params: preset({ setup: 'diagram', tap: false, leak: true, h0: 55 }) },
      { name: 'The 1:4 copy', params: preset({ setup: 'scale', model: 4 }) },
      { name: 'Too small: the 1:10 copy', params: preset({ setup: 'scale', model: 10 }) },
      { name: 'Leave out the narrowing jet', params: preset({ setup: 'leaves', vena: false }) },
      { name: 'Fit the steady model, then test it', params: preset({ setup: 'revise', fam: 'const' }) },
      { name: 'The square-root model, tested with the tap on', params: preset({ setup: 'revise', fam: 'sqrt', validate: true, qv: 2 }) }
    ],

    controls: [
      { group: 'Set-up', items: [
        { key: 'setup', type: 'select', label: 'Experiment', restructure: true, options: SETUPS, onChange: S => { Object.assign(S.p, BASE, { setup: S.p.setup }); } } ] },
      { group: 'The town', when: is('why'), items: [
        { key: 'guess', label: 'Your prediction: the taps run dry at', min: 0, max: 12, step: 0.25, fmt: v => clockOf(v) },
        { key: 'pop', label: 'People the tower serves', min: 18000, max: 40000, step: 1000, fmt: v => v.toLocaleString('en'), restructure: true },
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
      { group: 'The board', when: is('diagram'), items: [
        { key: 'board', type: 'select', label: 'The board shows', display: true, options: [{ value: 'stock', label: 'Stock and flows' }, { value: 'flow', label: 'A flowchart' }] } ] },
      { group: 'What the model includes', when: is('leaves'), items: [
        { key: 'vena', type: 'toggle', onChange: S => { if (S.col) rerace(S); }, label: 'The jet narrows after the hole' },
        { key: 'visc', type: 'toggle', onChange: S => { if (S.col) rerace(S); }, label: 'Water is a little sticky (viscosity)', when: S => S.p.vena },
        { key: 'tension', type: 'toggle', onChange: S => { if (S.col) rerace(S); }, label: 'Surface pull (surface tension)' },
        { key: 'mEvap', type: 'toggle', onChange: S => { if (S.col) rerace(S); }, label: 'Evaporation' } ] },
      { group: 'The model to fit', when: is('revise'), items: [
        { key: 'fam', type: 'select', onChange: S => keyed(S), label: 'Model', restructure: false, options: [
          { value: 'const', label: 'Steady flow' }, { value: 'prop', label: 'Fading flow' }, { value: 'sqrt', label: 'Square-root flow' }] },
        { key: 'validate', type: 'toggle', onChange: S => { S.keep = S.keys; }, label: 'Test it: run again with the tap on', restructure: true },
        { key: 'qv', label: 'Tap flow for the test', min: 0.5, max: 3, step: 0.1, unit: 'L/min', fmt: v => v.toFixed(1), restructure: true, when: S => S.p.validate } ] },
      { group: 'Display', when: is('revise'), items: [
        { key: 'resid', type: 'toggle', label: 'Show what is left over', display: true } ] }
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
        working: 'Read the two arrows on the board. The tap always brings in 25 mL each second. The hole lets out less as the water gets shallower: ' +
          '40 mL a second at 29 cm, 25 mL a second near 12 cm. There in = out, so the level stops at about <b>12 cm</b>.' },
      { source: 'NGSS · physical and digital models',
        q: 'The water above the full column’s hole falls to half its depth in about 42 s. How long does the 1:4 copy take?',
        params: preset({ setup: 'scale', model: 4 }),
        predict: { label: 'half-time', unit: 's', tol: 0.12 },
        measure: S => halfTime(S.p.dmm, 0.5 / 4, ALL, 4),
        working: 'Read the two meters when both reach their red rings. It is not 42 ÷ 4: the copy is less deep, so its water is pushed out more slowly. ' +
          'The copy takes about <b>21 s</b>, only half the time, although it is four times smaller.' },
      { source: 'NGSS · what a model leaves out',
        q: 'A real jet is narrower than its hole. Pull that block out, so the model’s jet is as wide as the hole. By how many percent does the model’s emptying time change?',
        params: preset({ setup: 'leaves', vena: false }),
        predict: { label: 'change', unit: '%', tol: 0.12 },
        measure: S => { const t0 = markTime(S.p.dmm, S.p.h0 / 100, ALL), t1 = markTime(S.p.dmm, S.p.h0 / 100, Object.assign({}, ALL, { vena: false })); return (t1 - t0) / t0 * 100; },
        working: 'About <b>−39 %</b>: from 104 s down to 63 s. A real jet has only 61 % of its hole’s area, so less water gets through than you ' +
          'would think. Leave that out and the model empties far too soon. Evaporation changes the answer by almost nothing, so it can stay out.' },
      { source: 'NGSS · build, test and revise',
        q: 'The square-root model has learned from a run with the tap shut. Now the tap runs at 2 L/min. At what level on the scale does the column settle?',
        params: preset({ setup: 'revise', fam: 'sqrt', validate: true, qv: 2 }),
        predict: { label: 'level', unit: 'cm', tol: 0.1 },
        measure: S => steadyLevel(S.p.dmm, S.p.qv / 60000, ALL) * 100,
        working: 'The model and the real column both settle at about <b>20 cm</b>. The model was never shown a run with the tap on, so this is a fair ' +
          'test. Press the other keys: the steady model never settles, and the fading model settles in the wrong place.' }
    ],

    walkthrough: [
      { title: '1 · A question you cannot test',
        ask: 'The tower’s pump fails at 18:00. Could the town find out when the taps run dry by waiting to see?',
        reveal: '<b>Only by leaving 20,000 people without water.</b> The model — one stock, one flow — answers at 18:00 in under a millisecond. ' +
          'Then watch the real evening: the taps run dry well before the model said. Something is missing from it.', params: preset({}) },
      { title: '2 · What the model left out',
        ask: 'The leaking mains are now in the model, and its prediction has moved earlier. Why?',
        reveal: '<b>Pipes leak day and night</b> — about an eighth of what the town uses, and at night that is a large share of the flow. ' +
          'With it added the model and the town agree to within minutes. A model is only as good as the flows it contains.', params: preset({ leakModel: true }) },
      { title: '3 · The diagram is the model',
        ask: 'The hole is shut and only the tap is open. When the clock starts, what will the level do?',
        reveal: '<b>It rises at a steady rate</b>: one arrow in, none out, so the stock grows by just what the tap brings, until the column is full and spills. Each valve you tap changes the column, the ' +
          'diagram and the equation together — one real system, and two models of it.', params: preset({ setup: 'diagram', drain: false, h0: 20 }) },
      { title: '4 · Where in balances out',
        ask: 'Now the tap and the hole are both open. When the clock starts, will the level fall until the column is empty?',
        reveal: '<b>No, it settles.</b> The deeper the water, the faster the hole drains, until out equals in. A stock with an ' +
          'outflow that grows with it always finds a balance.', params: preset({ setup: 'diagram', qin: 1.5, h0: 30 }) },
      { title: '5 · A copy four times smaller',
        ask: 'The copy is a quarter the size in every length. Will it drain four times faster?',
        reveal: '<b>Only about twice as fast.</b> The copy is less deep, so its water is pushed out more slowly. Try 1:10: the copy stops with water still in it, ' +
          'because the water’s skin does not shrink with the copy. The digital model on the screen works at full size and needs no copy at all.', params: preset({ setup: 'scale', model: 4 }) },
      { title: '6 · Leave things out on purpose',
        ask: 'Which matters more for the emptying time: evaporation, or the jet narrowing as it leaves?',
        reveal: '<b>The narrowing, by a factor of about ten thousand.</b> Leave out evaporation and the answer moves by a thousandth of a percent; ' +
          'leave out the narrowing jet and it is 39 % wrong. A good model keeps what matters for its question.', params: preset({ setup: 'leaves' }) },
      { title: '7 · A model that looks right at first',
        ask: 'The steady model says the same amount of water leaves every second. For the first few seconds it will fit the readings closely. Does that make it a good model?',
        reveal: '<b>No.</b> Let the column drain and look at what is left over: it bends in one long curve, which random noise never does. The shape is wrong. ' +
          'Press the square-root key and what is left over scatters like noise.', params: preset({ setup: 'revise', fam: 'const' }) },
      { title: '8 · Test on data it has never seen',
        ask: 'The square-root model learned from a run with the tap shut. This new run has the tap open at 2 L/min. Will the model still say where the water settles?',
        reveal: '<b>Yes.</b> Press the other two keys and see them miss. A model earns trust by ' +
          'predicting a run it was not fitted to.', params: preset({ setup: 'revise', fam: 'sqrt', validate: true, qv: 2 }) }
    ],

    quiz: [
      { q: 'Why did the town build a model of its water tower instead of testing it?',
        options: ['Models are always more accurate than tests', 'Testing would leave people without water, and the model answers first', 'The tower is too small to measure', 'Water towers cannot be measured'],
        answer: 1, why: 'Some questions cannot be tested safely or in time. A model answers at 18:00 what the real tower would only show in the middle of the night, and costs nobody their water.' },
      { q: 'In a stock-and-flow diagram of the column, what does an arrow into the stock stand for?',
        options: ['The water in the column', 'A flow that adds water, like the tap', 'The height of the column', 'The time it takes to drain'],
        answer: 1, why: 'The stock is what builds up (the water in the column); each arrow is a flow in or out. The equation has one term per arrow.' },
      { q: 'A copy of the column is 1/4 of the size in every length. Its level falls to half in 21 s. About how long does the full column take?',
        options: ['5 s', '21 s', '42 s', '84 s'],
        answer: 2, why: 'In this lab the 1:4 copy is about twice as quick, not four times: its water is less deep, so it is pushed out more slowly. Multiplying by 4 is the trap.' },
      { q: 'Which effect can you leave out of a model of the draining column without changing the answer?',
        options: ['The jet narrowing', 'Gravity', 'Evaporation from the surface', 'The size of the hole'],
        answer: 2, why: 'Evaporation moves the drain time by about a thousandth of a percent. The narrowing jet changes it by 39 %.' },
      { q: 'A model fits the data closely, but what is left over forms one long curve. What should you do?',
        options: ['Keep it: it fits well', 'Revise its shape and test the new model on new data', 'Collect less data', 'Delete the points that do not fit'],
        answer: 1, why: 'What a right model leaves over looks like noise. A long curve means the shape is wrong — revise, then test on a run the model was not fitted to.' }
    ],

    notes: '<b>Where this shows up.</b><ul>' +
      '<li>NGSS science and engineering practice <b>Developing and Using Models</b>: develop, use and revise a model to predict and explain.</li>' +
      '<li>NGSS cross-cutting concept <b>Systems and System Models</b>: models are tools with limits — they represent some parts and leave others out.</li>' +
      '<li>CAST items give a graph of data and several candidate models and ask which fits, what the model leaves out, or what a model predicts for a new case.</li></ul>' +
      '<div class="pyq"><em>Misconception to catch</em> “A model has to look like the thing.” The stock-and-flow diagram looks nothing like a column, and ' +
      'predicts it exactly.</div>' +
      '<div class="pyq"><em>Misconception to catch</em> “A smaller copy drains in proportion to its size.” It takes longer than that, ' +
      'because less depth pushes the water out more slowly — and a copy that is too small stops altogether.</div>' +
      '<div class="pyq"><em>Misconception to catch</em> “The model that fits best is right.” Only a test on data it has not seen shows that.</div>'
  });

  const EQ_NOTE = {
    why: 'A model of the tower is <b>one stock and one flow</b>: the water in the tank, and what the town draws from it. It is a ' +
      'simplification on purpose — no pipes, no houses, no people — and it still answers the question hours before the tower could.',
    diagram: 'Every arrow in the diagram is a term in the equation, and every term is a valve on the bench. The stock changes by ' +
      '<b>everything in minus everything out</b>; divide by the column’s area to get how fast the level moves.',
    scale: 'A copy keeps the shape but not the physics of every effect. Gravity-driven flow scales with <b>√size</b> (the Froude ' +
      'rule); viscosity and surface tension do not scale at all, which is why a copy that is too small stops working like the original. The lab uses the pull of the skin on a flowing jet, 2σ/d; a still skin across the hole could hold about twice as much.',
    leaves: 'The apparatus always has all four effects. The model has the ones you leave in. <b>A model is simpler than the thing ' +
      'on purpose</b> — the skill is knowing which simplifications change the answer to your question and which do not.',
    revise: 'Fit a model, then look at what it misses. If what is left over scatters like the sensor’s own noise, the shape is right; ' +
      'if it bends in one long curve, the shape is wrong. <b>Then test it on a run it has never seen.</b>'
  };

  const MODEL = { cdOf, hole, vessel, advance, drainTime, halfTime, steadyLevel, fit, markTime, predictWith, realUse, fasterOf, towerModel, TOWER_V, COL, ALL, BASE: () => BASE };
  L.models = L.models || {};
  L.models['g6a-draining-tank'] = MODEL;
})(window.InsightLab);
