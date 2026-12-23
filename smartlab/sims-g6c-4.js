/* ============================================================
   GRADE 6 · UNIT C · ENERGY, HEAT AND THERMAL SYSTEMS
   6C-4  The Specific Heat Investigation — Planning, Data and Explanation
   (C4.1 Effect of material type; C4.2 Effect of mass; C4.3 Planning a fair
    test; C4.4 Collecting and organizing temperature–time data; C4.5 Analyzing
    and interpreting data; C4.6 Constructing an explanation from evidence)

     material  — five samples of one mass, each given the same energy: five tall
                 thermometers climb side by side.
     mass      — one liquid, two amounts, the same energy: pull the level.
     plan      — a test somebody spoiled: mend it until only the thing asked
                 about is different, then trust the answer.
     collect   — read a thermometer by eye, minute by minute, into a table.
     analyze   — lay a ruler through the readings of a sealed can: its steepness
                 names what is inside.
     explain   — a beach cut open, over a day: why the sand burns and the sea
                 does not. Claim, evidence, reasoning.
   The bench is one lumped model (heater → sample + cup → room, and the
   thermometer's own delay); the beach is the heat equation down through the
   sand, against a sea that the waves keep mixed. Registration and the models
   load without a page (the tests run them in a bare VM); drawing is GL3 with
   the unit's apparatus in a3-g6c.js.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
  const kit = () => window.KITMS;
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1000003) / 1000003; }; }
  function gauss(r) { const u = Math.max(1e-12, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); }

  /* ============================================================
     THE BENCH — a heater in a sample in a cup
     ============================================================ */
  /* c in J/kg·K and density in kg/m³: book values near room temperature */
  const MATS = {
    water: { name: 'water', c: 4186, rho: 998, liquid: true },
    oil: { name: 'sunflower oil', c: 1970, rho: 920, liquid: true },
    alu: { name: 'aluminium', c: 897, rho: 2700 },
    iron: { name: 'iron', c: 450, rho: 7870 },
    copper: { name: 'copper', c: 385, rho: 8960 }
  };
  const FIVE = ['water', 'oil', 'alu', 'iron', 'copper'];
  /* what the sample shares its energy with: the inner cup's own heat capacity (J/K) and its leak to the room (W/K) */
  const CUPS = {
    double: { name: 'double cup with a lid', C: 20, UA: 0.15 },
    glass: { name: 'open glass beaker', C: 95, UA: 0.65 }
  };
  const HEATER = { C: 12, G: 5 };                                    // a 25 g steel immersion heater: J/K, and W/K into the stirred sample
  const ROOM = 20, TAU_TH = 7;                                       // °C; a glass thermometer's delay, s

  /* o = { mat, m (kg), P (W), tOn, tEnd (s), cup, T0 } → rows every second.
     Everything warm is accounted for: E in = stored in sample + cup + heater + lost to the room. */
  function cupRun(o) {
    const M = MATS[o.mat], Q = CUPS[o.cup || 'double'], C = o.m * M.c + Q.C, T0 = o.T0 == null ? ROOM : o.T0, dt = 0.25, n = Math.round(o.tEnd / dt);
    let T = T0, Th = T0, Tp = T0, E = 0, lost = 0; const rows = [];
    for (let i = 0; i <= n; i++) {
      const t = i * dt; if (i % 4 === 0) rows.push({ t, T, Th, Tp, E, lost });
      const P = t < o.tOn - 1e-9 ? o.P : 0, q = HEATER.G * (Th - T), l = Q.UA * (T - ROOM);
      Th += (P - q) / HEATER.C * dt; T += (q - l) / C * dt; Tp += (T - Tp) * dt / TAU_TH; E += P * dt; lost += l * dt;
    }
    return { rows, C, T0 };
  }
  const rowAt = (rows, t) => { let lo = 0, hi = rows.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (rows[m].t <= t) lo = m; else hi = m; } return rows[hi].t <= t ? rows[hi] : rows[lo]; };
  /* the warmest the sample itself gets: its rise */
  const riseOf = R => Math.max(...R.rows.map(r => r.T)) - R.T0;
  /* a straight line through readings by least squares: °C per minute, and where it starts */
  function fit(pts) {
    const n = pts.length, mx = pts.reduce((a, q) => a + q.t, 0) / n, my = pts.reduce((a, q) => a + q.T, 0) / n; let sxy = 0, sxx = 0;
    pts.forEach(q => { sxy += (q.t - mx) * (q.T - my); sxx += (q.t - mx) * (q.t - mx); });
    const b = sxx > 0 ? sxy / sxx : 0; return { slope: b * 60, a: my - b * mx };
  }

  /* ============================================================
     THE BEACH — a day of sun on sand and on sea
     ============================================================ */
  const SIGMA = 5.670374e-8, K0C = 273.15;
  const SANDS = { dry: { name: 'dry sand', k: 0.30, rho: 1600, c: 830, a: 0.65, wet: 0 }, wet: { name: 'damp sand', k: 1.6, rho: 1900, c: 1300, a: 0.80, wet: 0.6 } };
  const airAt = h => 24 + 3.5 * Math.sin(Math.PI * (h - 9) / 12);     // °C: coolest at 3 am, warmest at 3 pm
  const sunAt = (h, S) => S * Math.max(0, Math.sin(Math.PI * (h - 6) / 12));
  /* o = { S (midday sunshine, W/m²), mix (m of sea stirred by waves), sand } → one settled day, a row every 10 minutes */
  function beachDay(o) {
    const D = SANDS[o.sand || 'dry'], dz = 0.01, n = 51, dt = 60, days = 6, T = new Float64Array(n).fill(26), a = D.k / (D.rho * D.c) * dt / (dz * dz), Csea = 1025 * 3990 * o.mix;
    const mean = 0.93 * o.S / Math.PI, SEA0 = 22;                    // over a whole day the sea gives back what the sun gave it, mostly by evaporation
    let Tw = SEA0, rows = [], inS = 0, outS = 0, E0 = 0; const store = () => { let s = 0; for (let i = 0; i < n; i++) s += T[i] * (i === 0 || i === n - 1 ? 0.5 : 1); return s * D.rho * D.c * dz; };
    for (let k = 0; k <= days * 1440; k++) {
      const h = (k * dt / 3600) % 24, last = k >= (days - 1) * 1440; if (k === (days - 1) * 1440) { E0 = store(); inS = outS = 0; }
      if (last && k % 10 === 0) rows.push({ h: k === days * 1440 ? 24 : h, sand: Array.from(T), sea: Tw, air: airAt(h), sun: sunAt(h, o.S) });
      if (k === days * 1440) break;
      const air = airAt(h), s = sunAt(h, o.S), sky = air - 12, up = 14 * (T[0] - air) + 0.95 * SIGMA * (Math.pow(T[0] + K0C, 4) - Math.pow(sky + K0C, 4)) + D.wet * 22 * Math.max(0, T[0] - air + 6);
      const T1 = T.slice(); for (let i = 1; i < n - 1; i++) T1[i] = T[i] + a * (T[i - 1] - 2 * T[i] + T[i + 1]);
      T1[0] = T[0] + 2 * a * (T[1] - T[0]) + 2 * dt * (D.a * s - up) / (D.rho * D.c * dz); T1[n - 1] = T[n - 1] + 2 * a * (T[n - 2] - T[n - 1]);
      inS += D.a * s * dt; outS += up * dt; T.set(T1);
      Tw += (0.93 * s - mean - 25 * (Tw - SEA0)) / Csea * dt;
    }
    return { rows, dz, balance: { in: inS, out: outS, stored: store() - E0 } };
  }
  const beachAt = (B, h) => { const x = clamp(h, 0, 24) * 6, i = Math.min(B.rows.length - 2, Math.floor(x)), f = x - i, a = B.rows[i], b = B.rows[i + 1], m = (p, q) => p + (q - p) * f; return { h, sea: m(a.sea, b.sea), air: m(a.air, b.air), sun: m(a.sun, b.sun), at: d => { const y = clamp(d / B.dz, 0, 50), j = Math.min(49, Math.floor(y)), g = y - j; return m(a.sand[j] + (a.sand[j + 1] - a.sand[j]) * g, b.sand[j] + (b.sand[j + 1] - b.sand[j]) * g); } }; };
  const swing = v => Math.max(...v) - Math.min(...v);

  /* ============================================================
     SET-UPS, STATE
     ============================================================ */
  const SETUPS = [
    { value: 'material', label: 'Same energy, five materials', teaches: ['C4.1'] },
    { value: 'mass', label: 'Same energy, a little or a lot', teaches: ['C4.2'] },
    { value: 'plan', label: 'Can you trust this test?', teaches: ['C4.3'] },
    { value: 'collect', label: 'Read it, write it down', teaches: ['C4.4'] },
    { value: 'analyze', label: 'What is in the sealed can?', teaches: ['C4.5'] },
    { value: 'explain', label: 'A day at the beach', teaches: ['C4.6'] }
  ];
  const BASE = {
    setup: 'material', look: 'eye', m: 0.5, E: 10,
    liq: 'water', mA: 0.3, mB: 0.6, Em: 12,
    quest: 'mat', bMat: 'oil', bM: 0.6, bP: 30, bT: 20, bCup: 'double',
    who: 'you', every: 30, cMat: 'water', cM: 0.2, cP: 100, cOn: 3,
    can: 'X', aM: 0.5, r0: 30, r1: 30,
    hr: 6, S: 900, mix: 5, sand: 'dry', dp: 0, ds: 5, claim: 'none', evid: 'none', why: 'none', hand: false
  };
  function preset(o) { return Object.assign({}, BASE, o); }
  const is = (...v) => S => v.indexOf(S.p.setup) >= 0;
  const PWR = 50, PLAN_T = 300, FIT_T = 240, COL_T = 480, SETTLE = 40;
  const A0 = { mat: 'water', m: 0.3, P: 50, T0: 20, cup: 'double' };          // cup A of the test: never touched
  const CANS = { X: 'alu', Y: 'oil', Z: 'iron' };
  const RATE = { material: 10, mass: 12, plan: 15, collect: 12, analyze: 15 };
  const tOnOf = p => p.setup === 'material' ? p.E * 1000 / PWR : p.setup === 'mass' ? p.Em * 1000 / PWR : p.setup === 'plan' ? PLAN_T : p.setup === 'collect' ? p.cOn * 60 : FIT_T;
  const tEndOf = p => p.setup === 'collect' ? COL_T : p.setup === 'analyze' ? FIT_T : tOnOf(p) + SETTLE;

  /* the five things a scientist would check before believing the test */
  const VARS = {
    mat: { name: 'the kind of liquid', b: 'bMat', fmt: v => MATS[v].name }, mass: { name: 'the mass', b: 'bM', a: 'm', fmt: v => (v * 1000).toFixed(0) + ' g' }, P: { name: 'the heater’s power', b: 'bP', fmt: v => v.toFixed(0) + ' W' },
    T0: { name: 'the starting temperature', b: 'bT', fmt: v => v.toFixed(0) + ' °C' }, cup: { name: 'the cup', b: 'bCup', fmt: v => v === 'double' ? 'double, lid' : 'glass, open' }
  };
  const QUEST = { mat: 'Does the kind of liquid matter?', mass: 'Does the mass matter?', P: 'Does the heater’s power matter?' };
  const aVal = k => A0[k === 'mass' ? 'm' : k];
  const differ = p => Object.keys(VARS).filter(k => aVal(k) !== p[VARS[k].b]);
  const verdict = p => { const d = differ(p); return !d.length ? 'none' : d.length > 1 ? 'mixed' : d[0] === p.quest ? 'fair' : 'other'; };

  function runOf(S, k) {
    const p = S.p, o = { tOn: tOnOf(p), tEnd: tEndOf(p), P: PWR };
    if (p.setup === 'material') Object.assign(o, { mat: k, m: p.m });
    if (p.setup === 'mass') Object.assign(o, { mat: p.liq, m: k === 'B' ? p.mB : p.mA });
    if (p.setup === 'plan') Object.assign(o, k === 'B' ? { mat: p.bMat, m: p.bM, P: p.bP, T0: p.bT, cup: p.bCup } : A0);
    if (p.setup === 'collect') Object.assign(o, { mat: p.cMat, m: p.cM, P: p.cP });
    if (p.setup === 'analyze') Object.assign(o, { mat: k || CANS[p.can], m: p.aM });
    const key = JSON.stringify(o), C = S._runs || (S._runs = {}); if (!C[k || 'A'] || C[k || 'A'].key !== key) C[k || 'A'] = { key, R: cupRun(o), o };
    return C[k || 'A'].R;
  }
  const oOf = (S, k) => { runOf(S, k); return S._runs[k || 'A'].o; };
  const now = (S, k) => rowAt(runOf(S, k).rows, S.ts);
  /* the readings of the sealed can: one every 10 s, to a tenth of a degree, with the probe's own small jitter */
  function canReads(S) {
    const p = S.p, key = p.can + p.aM; if (S._cr && S._cr.key === key) return S._cr.L;
    const R = runOf(S), r = rng(({ X: 11, Y: 23, Z: 37 })[p.can]), Lr = []; for (let t = 0; t <= FIT_T; t += 10) Lr.push({ t, T: Math.round((rowAt(R.rows, t).Tp + gauss(r) * 0.22) * 10) / 10 }); S._cr = { key, L: Lr }; return Lr;
  }
  const STEADY = 30;                                                 // the first half minute only warms the heater and the glass: a fair line leaves it out
  function known(p) { const key = p.aM; if (known.key === key) return known.v; known.v = FIVE.map(k => { const R = cupRun({ mat: k, m: p.aM, P: PWR, tOn: FIT_T, tEnd: FIT_T }); return { k, slope: fit(R.rows.filter(r => r.t >= STEADY).map(r => ({ t: r.t, T: r.Tp }))).slope }; }); known.key = key; return known.v; }
  /* the ruler: a straight line from r0 at the start to r1 at four minutes; how far the readings lie from it */
  const rulerSlope = p => (p.r1 - p.r0) / (FIT_T / 60);
  const rulerMiss = S => { const p = S.p, L1 = canReads(S).filter(q => q.t >= STEADY && q.t <= S.ts + 1e-6); if (L1.length < 3) return 99; return Math.sqrt(L1.reduce((a, q) => a + Math.pow(q.T - (p.r0 + (p.r1 - p.r0) * q.t / FIT_T), 2), 0) / L1.length); };
  const nearest = p => known(p).reduce((a, b) => Math.abs(b.slope - rulerSlope(p)) < Math.abs(a.slope - rulerSlope(p)) ? b : a).k;
/* does the line really follow the readings? Its steepness first, then its height: nothing is named until both are right */
  const slack = b => Math.max(0.2, 0.06 * b);
  function rulerState(S) { const p = S.p, L1 = canReads(S).filter(q => q.t >= STEADY), b = fit(L1).slope, d = rulerSlope(p) - b, off = L1.reduce((a, q) => a + q.T - (p.r0 + (p.r1 - p.r0) * q.t / FIT_T), 0) / L1.length; return Math.abs(d) > slack(b) ? (d < 0 ? 'shallow' : 'steep') : Math.abs(off) > 0.5 ? (off > 0 ? 'low' : 'high') : Math.max(...sides(S)) > 17 ? 'near' : 'fits'; }
  /* the end of the ruler that is further from where the readings put it, and the way it should go: following this always arrives */
  function advice(S) { const p = S.p, f = fit(canReads(S).filter(q => q.t >= STEADY)), e0 = p.r0 - f.a, e1 = p.r1 - (f.a + f.slope * FIT_T / 60), left = Math.abs(e0) > Math.abs(e1); return ((left ? e0 : e1) > 0 ? 'lower' : 'raise') + ' the ' + (left ? 'left' : 'right') + ' ring' + (Math.max(Math.abs(e0), Math.abs(e1)) < 3 ? ' a little' : ''); }
  const sides = S => { const p = S.p, L1 = canReads(S).filter(q => q.t >= STEADY), up = L1.filter(q => q.T > p.r0 + (p.r1 - p.r0) * q.t / FIT_T).length; return [up, L1.length - up]; };
  const rulerFits = S => S.ts >= FIT_T - 1 && rulerState(S) === 'fits';

  function beachOf(S) { const p = S.p, key = [p.S, p.mix, p.sand].join('|'); if (!S._bd || S._bd.key !== key) S._bd = { key, B: beachDay({ S: p.S, mix: p.mix, sand: p.sand }) }; return S._bd.B; }

  /* a reading that was crossed out stays on the paper, struck through, and counts for nothing */
  const kept = S => S.book.filter(q => !q.x);
  function setup(S) {
    const p = S.p, first = !S.t;
    S.ts = 0; S.ta = 0; S.E0 = p.E; S.h = p.hr; S.book = [{ t: 0, T: ROOM }]; S.ptr = ROOM; S.held = false; S.handed = null; S.away = false; S.end = null; S.wait = 0;
    // cups already tried stay on the graph while only the amount in B changes
    const cond = [p.setup, p.liq, p.Em].join(); if (first || S.cond !== cond) { S.cond = cond; S.tried = []; }
    // readings pinned on this beach stay until the beach itself is changed
    const day = [p.S, p.mix, p.sand].join(); if (first || S.day !== day) { S.day = day; S.pins = []; }
    if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -Math.PI / 2, phi: 0.3, dist: 0.9, target: [0, 0, 0.1], fov: 0.72 }); S.cam.minDist = 0.25; S.cam.maxDist = 9; S.camFor = p.setup; }
  }
  /* more energy may be sent while it runs; energy already given cannot be taken back, so less means starting again */
  function sync(S) { const p = S.p; if (p.setup !== 'material' || S.E0 === p.E) return; const t0 = S.E0 * 1000 / PWR, t1 = p.E * 1000 / PWR; if (t1 > t0) S.ts = Math.min(S.ts, t0); else if (S.ts > t1) S.ts = 0; S.E0 = p.E; }
  function step(S, dt) {
    const p = S.p; S.ta += dt; sync(S);
    if (p.setup === 'explain') { if (S.held) return; if (S.wait > 0) { S.wait -= dt; return; } S.h = Math.min(24, S.h + dt * 0.6); return; }
    S.ts = Math.min(tEndOf(p), S.ts + dt * (S.held ? 2.5 : p.setup === 'collect' && S.ts > p.cOn * 60 + 100 ? 24 : RATE[p.setup]));           // the clock slows while a reading is being taken
    if (p.setup === 'mass' && S.ts >= tOnOf(p)) ['A', 'B'].forEach(k => { const m = k === 'A' ? p.mA : p.mB; if (!S.tried.some(q => q.m === m)) S.tried.push({ m, rise: riseOf(runOf(S, k)) }); });
    if (p.setup === 'collect' && p.who === 'logger') { while (S.book[S.book.length - 1].t + p.every <= S.ts + 1e-6) { const t = S.book[S.book.length - 1].t + p.every; S.book.push({ t, T: Math.round(rowAt(runOf(S).rows, t).Tp * 10) / 10 }); } }
  }

  /* ============================================================
     THE STAGES — GL3 (docs/GL3_GUIDE.md) and the unit's apparatus (a3-g6c.js)
     ============================================================ */
  const BG = '#141A24', LOOK = { alu: ['aluminium'], iron: ['iron'], copper: ['copper'] }, LIQ = { water: ['#7CC4EE', 0.34], oil: ['#E9B93A', 0.55] };
  const Cap = s => s[0].toUpperCase() + s.slice(1), g0 = m => (m * 1000).toFixed(0) + ' g', T1 = v => v.toFixed(1) + ' °C';
  const clock = s => { const n = Math.floor(s + 1e-6); return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); };
  const hour = h => { const m = Math.floor(h * 6 + 1e-6) * 10, H = Math.floor(m / 60) % 24, r = m % 60; return (H % 12 || 12) + (r ? ':' + String(r).padStart(2, '0') : '') + (H < 12 ? ' am' : ' pm'); };
  const hsh = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const RM = 0.030;                                                   // every metal block is turned to the same 6 cm width: its height shows how big 500 g is
  const slabH = (mat, m) => m / (MATS[mat].rho * Math.PI * RM * RM);

  /* the atoms of one tiny equal mass (2540 atomic mass units) of each sample, at one magnification: copper 40, iron 45, aluminium 94,
     water 141 molecules (423 atoms), oil 181 links of its long chains. The same scale fits each sample's own volume. */
  const TINY = 2540, ATOMS = { copper: { n: 40, u: 63.5, r: 0.0051, c: '#D98352' }, iron: { n: 45, u: 55.8, r: 0.0050, c: '#8E97A3' }, alu: { n: 94, u: 27, r: 0.0057, c: '#C6CDD5' }, water: { n: 141, u: 18, r: 0.0058, c: '#D8382F' }, oil: { n: 181, u: 14, r: 0.0044, c: '#C98A1E' } };
  const COUNT = { water: '141 molecules', oil: '3 long molecules', alu: '94 atoms', iron: '45 atoms', copper: '40 atoms' }, zoomOf = m => Math.round(Math.cbrt(m / (TINY * 1.66054e-27)) / 1e6);
  /* three long molecules, each of three arms joined in the middle: a wandering chain that stays inside the oil */
  function oilChains(n, R, H, step) { const P = []; for (let c = 0; c < 9; c++) { const mol = Math.floor(c / 3), hub = [0.42 * R * Math.cos(mol * 2.094 + 0.5), 0.42 * R * Math.sin(mol * 2.094 + 0.5), H * (0.3 + 0.2 * mol)]; let q = hub.slice(), a = mol * 1.3 + c * 2.094, b = (hsh(c, 50) - 0.5) * 1.4; for (let i = 0; i < Math.ceil(n / 9); i++) { a += (hsh(i, 51 + c) - 0.5) * 1.1; b += (hsh(i, 71 + c) - 0.5) * 1.1; b *= 0.93; let d = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)]; const nx = q[0] + d[0] * step, ny = q[1] + d[1] * step, nz = q[2] + d[2] * step; if (Math.hypot(nx, ny) > R - step) { a = Math.atan2(-q[1], -q[0]) + (hsh(i, 91 + c) - 0.5) * 1.6; d = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), d[2]]; } if (nz > H - step || nz < step) { b = -b; d[2] = -d[2]; } q = [q[0] + d[0] * step, q[1] + d[1] * step, clamp(q[2] + d[2] * step, step * 0.7, H - step * 0.7)]; P.push(q); } } return P.slice(0, n); }
  function atomsIn(K, mat, m, r, z0) {
    const A = ATOMS[mat], V = m / MATS[mat].rho, liquid = MATS[mat].liquid, R = liquid ? r * 0.97 : RM, H = V / (Math.PI * R * R), P = [], a = Math.cbrt(V / A.n) * (liquid ? 1 : 1.0);
    // a close-packed stack for the metals; for the liquids the same number of places, shaken loose
    const nz = Math.max(1, Math.round(H / (a * 0.9))), per = Math.ceil(A.n / nz); let left = A.n;
    for (let k = 0; k < nz; k++) { const n = k === nz - 1 ? left : Math.min(left, per); left -= n; for (let i = 0; i < n; i++) { const rr = (R - A.r * 0.9) * Math.sqrt((i + 0.5) / n), th = i * 2.39996 + k * 1.9, w = liquid ? a * 0.22 : 0; P.push([rr * Math.cos(th) + (hsh(i, k) - 0.5) * w, rr * Math.sin(th) + (hsh(i, k + 9) - 0.5) * w, z0 + A.r + (H - 2 * A.r) * (nz > 1 ? k / (nz - 1) : 0.5) + (hsh(i, k + 5) - 0.5) * w]); } }
    if (mat === 'oil') oilChains(A.n, R, H, A.r * 1.25).forEach((q, i) => { P[i] = [q[0], q[1], z0 + q[2]]; });
    const sw = K.swarm(A.n, A.r, 'gloss', { m: { color: A.c, roughness: 0.35 }, seg: 18 }), h = mat === 'water' ? K.swarm(A.n * 2, A.r * 0.62, 'gloss', { m: { color: '#F4F4F2', roughness: 0.35 }, seg: 12 }) : null;
    return (x, T, t) => { const s = 0.0004 + 0.000075 * clamp(T - 10, 0, 90); P.forEach((q, i) => { const d = [0, 1, 2].map(j => s * Math.sin(t * (9 + 4 * hsh(i, j + 20)) + 6.28 * hsh(i, j + 30))); sw.at(i, x + q[0] + d[0], q[1] + d[1], q[2] + d[2]); if (h) { const a0 = 6.28 * hsh(i, 40) + 0.35 * Math.sin(t * 5 + i); [0, 1.82].forEach((b, j) => h.at(i * 2 + j, x + q[0] + d[0] + Math.cos(a0 + b) * A.r * 0.92, q[1] + d[1] + Math.sin(a0 + b) * A.r * 0.55, q[2] + d[2] + Math.sin(a0 * 1.7 + b) * A.r * 0.72)); } }); sw.done(); if (h) h.done(); };
  }

  /* one station: the cup, what is in it, its heater and its tall thermometer. The bulb and the heater reach into the sample. */
  function station(K, o) {
    const A = window.A3_6C, M = MATS[o.mat], r = o.r, h = o.h, glass = o.cup === 'glass', z0 = 0.006; let z = z0, level = 0, v = null;
    if (glass) { v = K.beaker(r, h + 0.012, { at: [o.x, 0, 0] }); } else { const d = A.dcup(K, { at: [o.x, 0, 0], r, h }); v = d.v; }
    if (M.liquid) { level = z0 + o.m / M.rho / (Math.PI * r * r * 0.965); if (!o.atoms) v.fill(level, LIQ[o.mat][0], LIQ[o.mat][1]); }
    else { level = z0 + slabH(o.mat, o.m); if (!o.atoms) A.slab(K, K.mat(...LOOK[o.mat]), RM, level - z0, { at: [o.x, 0, z0], holes: [[-0.012, 0.0062], [0.0128, 0.0046]] }); }
    const shake = o.atoms ? atomsIn(K, o.mat, o.m, r * 0.965, z0) : null, tip = M.liquid ? z0 + 0.006 : z0 + Math.min(0.010, (level - z0) * 0.3), hh = h + 0.014 - tip;
    const ht = A.heater(K, { tip: [o.x - 0.012, 0, tip], h: hh }), th = A.thermo(K, Object.assign({ at: [o.x + 0.006, 0], tip: tip + 0.004, z0: h + 0.046 }, o.th));
    return { v, ht, th, level, tubeX: o.x + 0.006 + th.tx, update(T, Tp, on, t) { ht.on(on); th.read(Tp); if (shake) shake(o.x, T, t); } };
  }
  /* the rail the thermometers hang on: two uprights, a bar behind the plates, a small clamp each */
  function rail(K, x0, x1, z, xs) {
    [x0, x1].forEach(x => { K.box([0.06, 0.09, 0.010], 'castIron', { at: [x, 0.045, 0.005], bevel: 0.003 }); K.cyl(0.005, z + 0.03, 'chrome', { at: [x, 0.036, 0.008] }); K.box([0.018, 0.020, 0.018], 'castIron', { at: [x, 0.032, z], bevel: 0.003 }); });
    K.rod([x0 - 0.012, 0.024, z], [x1 + 0.012, 0.024, z], 0.0036, 'chrome'); xs.forEach(x => K.box([0.014, 0.018, 0.013], 'castIron', { at: [x, 0.018, z], bevel: 0.002 }));
  }
  const lead = (K, e, to, c) => K.cable([e, [e[0] - 0.006, e[1] + 0.02, e[2] + 0.012], [e[0] - 0.012, 0.066, e[2] * 0.6], [to[0] * 0.6 + e[0] * 0.4, 0.085, 0.004], to], c || '#2A2F38', { r: 0.0015 });

  function drawMaterial(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, atoms = p.look === 'atoms', X = i => (i - 2) * 0.124, tOn = tOnOf(p), nar = g.w < 560;
    const sc = G.scene(S, ['mat', p.m, p.look].join(), K => {
      const A = window.A3_6C; K.lab({ w: 1.5, d: 0.75 });
      const st = FIVE.map((k, i) => station(K, { x: X(i), mat: k, m: p.m, r: 0.052, h: 0.096, atoms, th: { len: 0.165, lo: 10, hi: 100, big: 20, small: 5 } }));
      rail(K, -0.325, 0.325, 0.27, FIVE.map((_, i) => X(i) + 0.006));
      st.forEach(s => lead(K, s.ht.end, [s.tubeX - 0.02, 0.10, 0.012])); K.box([0.60, 0.024, 0.016], 'plastic', { at: [0, 0.11, 0.008], m: { color: '#3B4654' }, bevel: 0.003 }); K.cable([[0.30, 0.11, 0.008], [0.36, 0.06, 0.004], [0.34, -0.15, 0.004], [0.20, -0.18, 0.012]], '#2A2F38', { r: 0.0022 });
      FIVE.forEach((k, i) => A.card(K, 0.084, atoms ? 0.034 : 0.024, atoms ? [Cap(MATS[k].name), COUNT[k]] : [Cap(MATS[k].name)], { at: [X(i), -0.078, 0] }));
      const c = A.console(K, { at: [0, -0.232, 0], w: 0.36, title: 'ENERGY FOR EACH CUP (kJ)', max: 12, step: 2, small: 1 });
      return s => { const on = s.ts < tOnOf(s.p) && s.ts > 0, E = Math.min(s.ts * PWR / 1000, s.p.E); st.forEach((q, i) => { const r = now(s, FIVE[i]); q.update(r.T, r.Tp, on, s.ta); }); c.set(s.p.E); c.show(E.toFixed(1), 'kJ', on ? 'given to each cup so far' : E > 0 ? 'given to each cup' : 'heaters off', on ? '#FFB27A' : '#7CF0B0'); s._knob = c.knob(s.p.E); };
    }, { focus: [0, 0, 0.11], radius: 0.5, frame: [[-0.300, -0.252, -0.012], [0.300, 0.03, 0.350]], view: { theta: -Math.PI / 2, phi: 0.30 } });
    G.draw(g, S, sc, { bg: BG }); if (!sc) return; G.handle(g, S, S._knob, 'energy', { r: 14 });
    const R = FIVE.map(k => now(S, k)), top = R.reduce((a, r, i) => r.Tp > R[a].Tp ? i : a, 0), E = Math.min(S.ts * PWR / 1000, p.E), done = S.ts >= tOn;
    if (nar) tops(g, S, FIVE.map((k, i) => ({ at: [X(i) + 0.006, 0, 0.316], name: { oil: 'oil', alu: 'alum.' }[k] || MATS[k].name, v: R[i].Tp.toFixed(1) + '°', hot: i === top && S.ts > 0 }))); else G.labels(g, S, FIVE.map((k, i) => ({ at: [X(i) + 0.006, 0, 0.308], text: T1(R[i].Tp), side: 't', colour: i === top && S.ts > 0 ? '#FFC08A' : undefined })), {});
    K0.header(g, S.ts <= 0 ? 'Five cups, ' + g0(p.m) + ' in each, all at 20 °C' : 'With ' + E.toFixed(1) + ' kJ in each cup, ' + MATS[FIVE[top]].name + ' is at ' + T1(R[top].Tp) + ' and water at ' + T1(R[0].Tp),
      atoms ? 'the same tiny mass of each, magnified ' + zoomOf(p.m) + ' million times · shaking drawn larger than life' : (done ? 'heaters off' : 'five identical 50 W heaters') + ' · ' + g0(p.m) + ' in every cup, the same energy, only the material differs');
  }

  /* a phone has no room for five boxes with pointers: a name and a reading over each thermometer */
  function tops(g, S, list) { const c = g.ctx, q = list.map(l => window.GL3.at(S, l.at)), w = Math.min(64, Math.abs(q[1].x - q[0].x) - 3); c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; list.forEach((l, i) => { const x = q[i].x, y = q[i].y - 20; c.fillStyle = 'rgba(9,13,23,.86)'; c.beginPath(); c.roundRect(x - w / 2, y - 17, w, 34, 5); c.fill(); c.fillStyle = '#C3CEE6'; c.font = '600 11px "IBM Plex Sans",sans-serif'; c.fillText(l.name, x, y - 8, w - 5); c.fillStyle = l.hot ? '#FFC08A' : '#FFFFFF'; c.font = '700 13px "IBM Plex Sans",sans-serif'; c.fillText(l.v, x, y + 8, w - 5); }); c.restore(); }

  /* ---- a little or a lot ---- */
  const MX = 0.13, MR = 0.060, MH = 0.096, mLevel = (liq, m) => 0.006 + m / MATS[liq].rho / (Math.PI * MR * MR * 0.965), GRAIN = 250;
  const mHi = p => p.liq === 'oil' ? 55 : 40;
  function drawMass(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, tOn = tOnOf(p), nar = g.w < 560, xs = [-MX, MX];
    const sc = G.scene(S, ['mass', p.liq, p.mA, p.mB].join(), K => {
      const A = window.A3_6C; K.lab({ w: 1.3, d: 0.7 });
      const st = [p.mA, p.mB].map((m, i) => station(K, { x: xs[i], mat: p.liq, m, r: MR, h: MH, th: { len: 0.20, lo: 15, hi: mHi(p), big: 5, small: 1, w: 0.054, r: 0.0042, font: 74 } }));
      rail(K, -0.245, 0.245, 0.305, xs.map(x => x + 0.006)); st.forEach(s => lead(K, s.ht.end, [s.tubeX - 0.05, 0.10, 0.004]));
      ['A', 'B'].forEach((t, i) => A.card(K, 0.100, 0.034, ['Cup ' + t, g0(i ? p.mB : p.mA) + ' of ' + (p.liq === 'oil' ? 'oil' : 'water')], { at: [xs[i], -0.090, 0] }));
      const c = A.console(K, { at: [0, -0.125, 0], w: 0.155, slide: false }), N = Math.ceil(14000 / GRAIN), gr = [0, 1].map(() => K.swarm(N, 0.0028, 'glow', { m: { color: '#FF8A2B' }, cast: false, seg: 10, order: 6 }));
      return s => {
        const q = s.p, on = s.ts > 0 && s.ts < tOnOf(q), E = Math.min(s.ts * PWR, q.Em * 1000); c.show((E / 1000).toFixed(1), 'kJ', on ? 'given to each cup so far' : 'given to each cup', on ? '#FFB27A' : '#7CF0B0');
        ['A', 'B'].forEach((k, i) => { const r = now(s, k), m = i ? q.mB : q.mA, lv = mLevel(q.liq, m) - 0.010; st[i].update(r.T, r.Tp, on, s.ta);
          // each grain is 250 J: it leaves the heater when that energy has been given, spreads out, and a few leave with the heat that leaks
          const n = Math.min(N, Math.round((r.E - r.lost) / GRAIN)); for (let j = 0; j < n; j++) { const age = clamp((r.E - j * GRAIN) / PWR / RATE.mass / 1.6, 0, 1), e = age * age * (3 - 2 * age), a = 6.28 * hsh(j, 1) + s.ta * (0.18 + 0.2 * hsh(j, 4)), R = (MR - 0.008) * Math.sqrt(hsh(j, 2)), z = 0.012 + (lv - 0.008) * ((j * 0.618 + 0.05 * Math.sin(s.ta * 0.7 + j)) % 1); gr[i].at(j, xs[i] - 0.012 + (R * Math.cos(a) + 0.012) * e, R * Math.sin(a) * e - 0.006 * (1 - e), 0.014 + (z - 0.014) * e); } gr[i].done(n); });
      };
    }, { focus: [0, 0, 0.11], radius: 0.42, frame: [[-0.232, -0.155, -0.012], [0.232, 0.03, 0.340]], view: { theta: -Math.PI / 2, phi: 0.24 } });
    G.draw(g, S, sc, { bg: BG }); if (!sc) return; G.handle(g, S, [MX + MR * 0.82, -MR * 0.62, mLevel(p.liq, p.mB)], 'level', { r: 14 });
    const a = now(S, 'A'), b = now(S, 'B'), dA = a.Tp - ROOM, dB = b.Tp - ROOM, done = S.ts >= tOn, liq = p.liq === 'oil' ? 'oil' : 'water', zT = T => 0.142 + 0.007 + (T - 15) / (mHi(p) - 15) * 0.186;
    G.labels(g, S, [{ at: [-MX + 0.012, 0, zT(a.Tp)], text: 'A: ' + T1(a.Tp), sub: nar ? null : 'up ' + dA.toFixed(1) + ' °C', side: 'r' }, { at: [MX + 0.012, 0, zT(b.Tp)], text: 'B: ' + T1(b.Tp), sub: nar ? null : 'up ' + dB.toFixed(1) + ' °C', side: nar ? 'l' : 'r' }, S.ts > 20 && !nar && { at: [-MX - MR * 0.8, -0.02, 0.03], text: 'one orange grain', sub: '250 J added by the heater', side: 'l', colour: '#FFC08A' }]);
    K0.header(g, S.ts <= 0 ? 'Cup A holds ' + g0(p.mA) + ' of ' + liq + ' and cup B ' + g0(p.mB) + ', both at 20 °C' : (done ? 'The same energy in each: ' : 'So far: ') + g0(p.mA) + ' warmed by ' + dA.toFixed(1) + ' °C, ' + g0(p.mB) + ' by ' + dB.toFixed(1) + ' °C',
      'one orange grain: 250 J added by the heater · the ' + liq + ' held energy before that too · pull B’s level and test again');
  }

  /* ---- mend a spoiled test ---- */
  const PX = 0.155, PR = 0.056;
  const pLevel = p => (p.bCup === 'glass' ? 0.006 : 0.006) + p.bM / MATS[p.bMat].rho / (Math.PI * PR * PR * 0.965);
  function drawPlan(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, nar = g.w < 560;
    const sc = G.scene(S, ['plan', p.bMat, p.bM, p.bCup].join(), K => {
      const A = window.A3_6C; K.lab({ w: 1.3, d: 0.7 }); const th = { len: 0.185, lo: 10, hi: 90, big: 10, small: 2, w: 0.048, r: 0.004 };
      const st = [{ x: -PX, mat: A0.mat, m: A0.m, cup: A0.cup }, { x: PX, mat: p.bMat, m: p.bM, cup: p.bCup }].map(o => station(K, Object.assign(o, { r: PR, h: 0.096, th })));
      rail(K, -0.275, 0.275, 0.295, [-PX + 0.006, PX + 0.006]);
      ['A', 'B'].forEach((t, i) => A.card(K, 0.104, 0.034, [t + ': ' + (i ? MATS[p.bMat].name : MATS[A0.mat].name), g0(i ? p.bM : A0.m)], { at: [i ? PX + 0.030 : -PX - 0.030, -0.092, 0] }));
      const d = [A.dial(K, { at: [-PX + 0.102, -0.120, 0], lo: 20, hi: 80, title: 'HEATER A' }), A.dial(K, { at: [PX - 0.102, -0.120, 0], lo: 20, hi: 80, title: 'HEATER B' })];
      st.forEach((s, i) => K.cable([s.ht.end, [s.ht.end[0] - 0.004, 0.02, s.ht.end[2] + 0.012], [(i ? 1 : -1) * 0.075, 0.05, 0.07], [(i ? 1 : -1) * 0.055, -0.02, 0.004], [(i ? 1 : -1) * 0.052, -0.088, 0.02]], '#2A2F38', { r: 0.0015 }));
      K.box([0.10, 0.05, 0.062], 'wood', { at: [0, 0.012, 0.031], bevel: 0.003 }); const w = K.meter('STOPWATCH', { at: [0, 0.008, 0.060], w: 0.088, h: 0.055 });
      return s => { const on = s.ts > 0 && s.ts < PLAN_T; ['A', 'B'].forEach((k, i) => { const r = now(s, k); st[i].update(r.T, r.Tp, on, s.ta); d[i].set(i ? s.p.bP : A0.P, on); }); w.show(clock(Math.min(s.ts, PLAN_T)), 'min', '#7CF0B0'); s._dial = d[1].knob; };
    }, { focus: [0, 0, 0.11], radius: 0.45, frame: [[-0.262, -0.145, 0.005], [0.262, 0.03, 0.332]], view: { theta: -Math.PI / 2, phi: 0.27 } });
    G.draw(g, S, sc, { bg: BG }); if (!sc) return;
    G.handle(g, S, [PX + PR * 0.86, -PR * 0.52, pLevel(p)], 'bLevel', { r: 13 }); G.handle(g, S, S._dial, 'bDial', { r: 17 }); G.handle(g, S, [PX - PR * 0.72, -PR * 0.75, 0.100], 'bCup', { r: 13 });
    const a = now(S, 'A'), b = now(S, 'B'), dA = a.Tp - 20, dB = b.Tp - p.bT, done = S.ts >= PLAN_T, D = differ(p), v = verdict(p), zT = T => 0.142 + 0.007 + (T - 10) / 80 * 0.171;
    G.labels(g, S, [{ at: [-PX - 0.018, 0, zT(a.Tp)], text: 'A: ' + T1(a.Tp), sub: S.ts > 0 ? 'up ' + dA.toFixed(1) + ' °C' : null, side: 'l' }, { at: [PX + (nar ? -0.018 : 0.030), 0, zT(b.Tp)], text: 'B: ' + T1(b.Tp), sub: S.ts > 0 ? 'up ' + dB.toFixed(1) + ' °C' : null, side: nar ? 'l' : 'r' }, !nar && { at: [PX - PR * 0.72, -PR * 0.75, 0.100], text: 'tap: change the cup', side: 'l', r: 14 }]);
    const more = Math.abs(dA - dB) < 0.4 ? 'A and B warmed by the same amount' : (dB > dA ? 'B' : 'A') + ' warmed more: A by ' + dA.toFixed(1) + ' °C, B by ' + dB.toFixed(1) + ' °C';
    K0.header(g, !done ? (S.ts > 0 ? 'Heating: A is up ' + dA.toFixed(1) + ' °C and B is up ' + dB.toFixed(1) + ' °C' : 'The question: ' + QUEST[p.quest].toLowerCase().replace(/^d/, 'd')) : v === 'fair' ? 'A fair test. ' + more : v === 'none' ? 'A and B are the same in every way, so this only shows the test repeats' : v === 'other' ? more + '. But only ' + VARS[D[0]].name + ' was different' : more + '. But ' + D.length + ' things were different',
      done ? (v === 'fair' ? 'only ' + VARS[D[0]].name + ' was different, so it must be the reason' : v === 'mixed' ? 'different: ' + D.map(k => VARS[k].name.replace('the ', '')).join(', ') + ' · nobody can say which one did it' : v === 'other' ? 'you asked: ' + QUEST[p.quest].toLowerCase() : 'change one thing, the thing you are asking about') : (S.ts > 0 ? 'you asked: ' + QUEST[p.quest].toLowerCase() : 'both heat for 5 minutes') + ' · A stays as it is · change B as you like');
  }

  /* ---- read it, write it down ---- */
  const CX = -0.135, CTH = { len: 0.25, lo: 15, hi: 80, big: 5, small: 1, w: 0.066, r: 0.0048, font: 58 }, cz = T => 0.142 + 0.007 + (T - CTH.lo) / (CTH.hi - CTH.lo) * (CTH.len - 0.014);
  function table(x, W, H, S) {
    const p = S.p, B = S.book, rows = 9, two = B.length > rows, m = W * 0.07; x.fillStyle = '#FBFAF4'; x.fillRect(0, 0, W, H); x.fillStyle = '#1D2530'; x.textBaseline = 'middle'; x.textAlign = 'left';
    x.font = '700 ' + H * 0.044 + 'px "IBM Plex Sans",sans-serif'; x.fillText(Cap(MATS[p.cMat].name) + ', ' + g0(p.cM) + ', ' + p.cP + ' W', m, H * 0.085); x.font = '500 ' + H * 0.034 + 'px "IBM Plex Sans",sans-serif'; x.fillText('Heater off at ' + clock(p.cOn * 60), m, H * 0.135);
    const y0 = H * 0.175, rh = (H * 0.95 - y0) / (rows + 1), cw = (W - 2 * m) / (two ? 4 : 2); x.strokeStyle = '#8C97A6'; x.lineWidth = 2; for (let i = 0; i <= rows + 1; i++) { x.beginPath(); x.moveTo(m, y0 + i * rh); x.lineTo(W - m, y0 + i * rh); x.stroke(); } for (let i = 0; i <= (two ? 4 : 2); i++) { x.beginPath(); x.moveTo(m + i * cw, y0); x.lineTo(m + i * cw, y0 + (rows + 1) * rh); x.stroke(); }
    x.textAlign = 'center'; for (let c = 0; c < (two ? 2 : 1); c++) { x.font = '700 ' + H * (two ? 0.031 : 0.043) + 'px "IBM Plex Sans",sans-serif'; x.fillText('Time (min)', m + (c * 2 + 0.5) * cw, y0 + rh / 2, cw * 0.92); x.fillText('Temp. (°C)', m + (c * 2 + 1.5) * cw, y0 + rh / 2, cw * 0.92); }
    x.font = '600 ' + H * (two ? 0.044 : 0.056) + 'px "IBM Plex Mono",monospace'; x.fillStyle = '#1F3FA8'; B.slice(0, rows * 2).forEach((q, i) => { const c = Math.floor(i / rows), y = y0 + (i % rows + 1.52) * rh; x.globalAlpha = q.x ? 0.45 : 1; x.fillText(clock(q.t), m + (c * 2 + 0.5) * cw, y); x.fillText(q.T.toFixed(1), m + (c * 2 + 1.5) * cw, y); if (q.x) { x.strokeStyle = '#B3261E'; x.lineWidth = 4; x.beginPath(); x.moveTo(m + (c * 2 + 0.12) * cw, y); x.lineTo(m + (c * 2 + 1.88) * cw, y); x.stroke(); } x.globalAlpha = 1; });
    if (p.who === 'you' && B.length < rows * 2) { const i = B.length, c = Math.floor(i / rows); if (two || c === 0) { x.fillStyle = 'rgba(255,196,64,.30)'; x.fillRect(m + c * 2 * cw, y0 + (i % rows + 1) * rh, 2 * cw, rh); } }
  }
  function drawCollect(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, nar = g.w < 560, you = p.who === 'you';
    const sc = G.scene(S, ['col', p.cMat, p.cM, p.who].join(), K => {
      const A = window.A3_6C; K.lab({ w: 1.3, d: 0.7 }); const st = station(K, { x: CX, mat: p.cMat, m: p.cM, r: 0.052, h: 0.096, th: CTH }); rail(K, CX - 0.09, CX + 0.10, 0.33, [CX + 0.006]);
      const d = A.dial(K, { at: [CX - 0.106, -0.062, 0], lo: 20, hi: 120, title: 'HEATER' }); K.cable([st.ht.end, [st.ht.end[0] - 0.02, 0.01, st.ht.end[2] + 0.010], [CX - 0.075, 0.03, 0.07], [CX - 0.106, 0.02, 0.010], [CX - 0.106, -0.036, 0.02]], '#2A2F38', { r: 0.0015 });
      const w = K.meter(you ? 'STOPWATCH' : 'DATA LOGGER', { at: [CX + 0.105, -0.055, 0], w: 0.090, h: 0.056 }), cb = A.clipboard(K, { at: [0.180, 0.02, 0], w: 0.25, h: 0.335, px: 1000 });
      if (!you) K.cable([[CX + 0.03, 0.004, 0.115], [CX + 0.055, 0.03, 0.10], [CX + 0.09, 0.02, 0.02], [CX + 0.10, -0.02, 0.02]], '#2A2F38');
      // the pointer: a brass collar that slides up the plate, with a fine wire across the scale
      const pt = K.group({ at: [CX + 0.006, 0, 0] }); K.box([0.018, 0.012, 0.0075], 'brass', { in: pt, at: [CTH.w / 2 + 0.007, 0.004, 0], bevel: 0.0015 }); K.rod([CTH.w / 2, -0.0062, 0], [-CTH.w / 2 + 0.004, -0.0062, 0], 0.00055, 'brass', { in: pt }); K.rod([CTH.w / 2, -0.0062, 0], [CTH.w / 2, 0.004, 0], 0.00055, 'brass', { in: pt }); pt.visible = you;
      return s => { const r = now(s), on = s.ts > 0 && s.ts < s.p.cOn * 60; st.update(r.T, r.Tp, on, s.ta); d.set(s.p.cP, on); w.show(you ? clock(s.ts) : r.Tp.toFixed(1), you ? 'min' : '°C', '#7CF0B0', you ? null : 'at ' + clock(s.ts) + ' min'); pt.position.z = cz(s.ptr); cb.paint([s.book.filter(q => q.x).length, s.book.length, s.book[s.book.length - 1].t, s.book[s.book.length - 1].T, s.p.cP, s.p.cOn].join(), (x, W, H) => table(x, W, H, s)); };
    }, { focus: [0, 0, 0.13], radius: 0.45, frame: [[-0.300, -0.075, 0], [0.308, 0.05, 0.395]], frameN: [[-0.286, -0.06, 0.02], [0.300, 0.05, 0.38]], view: { theta: -Math.PI / 2, phi: 0.16 } });
    G.draw(g, S, sc, { bg: BG }); if (!sc) return; if (you) G.handle(g, S, [CX + 0.006 + CTH.w / 2 + 0.012, 0, cz(S.ptr)], 'pointer', { r: 14 });
    const Rr = runOf(S).rows, off = p.cOn * 60, bk = kept(S), n = bk.length - 1, end = S.ts >= COL_T, gap = Math.max(...bk.slice(1).map((q, i) => q.t - bk[i].t), COL_T - bk[n].t), CLIP = [0.180 + 0.098, 0.050, 0.312];
    if (you && n > 0) G.handle(g, S, CLIP, 'cross', { r: 11 });
    G.labels(g, S, [you && !nar && { at: [CX + 0.006 - CTH.w / 2, 0, cz(S.ptr)], text: 'pointer ' + T1(S.ptr), sub: S.away ? 'let go: nothing is written' : 'let go to write it down', side: 'l', colour: '#FFE0A0' }, you && n > 0 && !nar && { at: CLIP, text: 'tap: cross out', sub: 'the last reading', side: 't', r: 12, colour: '#FFE0A0' }]);
    if (you && S.held) lens(g, S, now(S).Tp, nar);
    // the finding is told once it has happened: how far the column went on climbing after the heater was switched off
    const peak = Math.max(...Rr.filter(r => r.t >= off && r.t <= S.ts).map(r => r.Tp), 0), more = peak - rowAt(Rr, off).Tp, past = S.ts > off + 45;
    K0.header(g, S.ts <= 0 ? 'The heater is about to go on for ' + p.cOn + (p.cOn > 1 ? ' minutes' : ' minute') : S.ts < off ? 'Heater on: the red column is climbing' : !past ? 'Heater off. Watch the top of the red column' : 'It climbed ' + more.toFixed(1) + ' °C more after switch-off, then began to cool slowly',
      (nar && you ? 'pointer ' + T1(S.ptr) + ' · ' : '') + (S.held && you ? 'time slows while you hold the pointer · let go when it is level with the top of the red column' : end && you ? (n ? 'you wrote ' + n + (n === 1 ? ' reading' : ' readings') + ' · the longest gap is ' + clock(gap) + ' minutes' : 'no readings of your own yet · press Reset and slide the pointer about once a minute') : (you ? 'slide the pointer to the top of the red, then let go · aim for one reading a minute' : 'the logger reads every ' + p.every + ' s, to a tenth of a degree') + ' · ' + clock(S.ts) + ' min'));
  }

  /* while the pointer is held, a hand lens over the scale: five times larger, so half a degree can be judged by eye */
  function lens(g, S, T, nar) {
    const q = window.GL3.at(S, [CX + 0.006 + CTH.w / 2, 0, cz(S.ptr)]), c = g.ctx, r = nar ? 58 : 78, x = Math.min(g.w - r - 8, q.x + (nar ? 34 : 40) + r), y = clamp(q.y, 70 + r, g.h - r - 40), px = nar ? 11 : 15, Y = t => y - (t - S.ptr) * px; c.save();
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#F4F3EE'; c.fill(); c.save(); c.clip(); c.fillStyle = '#CFE0E8'; c.fillRect(x + 6, y - r, 26, 2 * r); c.fillStyle = '#F6FAFB'; c.fillRect(x + 9, y - r, 20, 2 * r); c.fillStyle = '#D81E2C'; c.fillRect(x + 12, Y(T), 14, 2 * r + 400);
    c.strokeStyle = c.fillStyle = '#1D2530'; c.textAlign = 'right'; c.textBaseline = 'middle'; for (let t = Math.ceil(S.ptr - 8); t <= S.ptr + 8; t++) { const b = t % 5 === 0; c.lineWidth = b ? 2.4 : 1.3; c.beginPath(); c.moveTo(x + 4, Y(t)); c.lineTo(x - (b ? 16 : 9), Y(t)); c.moveTo(x + 34, Y(t)); c.lineTo(x + (b ? 48 : 42), Y(t)); c.stroke(); if (b) { c.font = '700 ' + (nar ? 15 : 19) + 'px "IBM Plex Sans",sans-serif'; c.fillText(String(t), x - 20, Y(t)); } }
    c.strokeStyle = '#A9781C'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.stroke(); c.restore(); c.strokeStyle = '#2B3340'; c.lineWidth = 7; c.beginPath(); c.arc(x, y, r + 2, 0, TAU); c.stroke(); c.strokeStyle = '#9AA6B5'; c.lineWidth = 1.5; c.stroke(); c.restore();
  }

  /* the same lens over the end of the ruler that is being moved: the last readings there, and the red edge among them */
  function endLens(g, S, nar) {
    const p = S.p, left = S.end === 'r0', t0 = left ? 30 : FIT_T - 30, L0 = t => p.r0 + (p.r1 - p.r0) * t / FIT_T, m = L0(t0), c = g.ctx, r = nar ? 56 : 76, q = window.GL3.at(S, left ? S._r0 : S._r1), x = clamp(left ? q.x + r + 6 : q.x - r - 8, r + 8, g.w - r - 8), y = clamp(q.y - r - (left ? 34 : 20), (nar ? 50 : 60) + r, g.h - r - 40), px = nar ? 12 : 16, sx = r / 42, X = t => x + (t - t0) * sx, Y = T => y - (T - m) * px; c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#FCFBF5'; c.fill(); c.save(); c.clip();
    for (let T = Math.ceil(m - 7); T <= m + 7; T++) { c.strokeStyle = T % 5 ? 'rgba(70,140,190,.30)' : 'rgba(70,140,190,.75)'; c.lineWidth = T % 5 ? 1 : 1.8; c.beginPath(); c.moveTo(x - r, Y(T)); c.lineTo(x + r, Y(T)); c.stroke(); if (T % 5 === 0) { const hw = Math.sqrt(Math.max(0, r * r - (Y(T) - y) * (Y(T) - y))); c.fillStyle = '#1D2530'; c.font = '700 ' + (nar ? 12 : 14) + 'px "IBM Plex Sans",sans-serif'; c.textAlign = 'right'; c.textBaseline = 'top'; if (hw > r * 0.5) c.fillText(T + ' °C', x + hw - 7, Y(T) + 2); } }
    c.strokeStyle = '#C4211B'; c.lineWidth = 2; c.beginPath(); c.moveTo(X(t0 - 60), Y(L0(t0 - 60))); c.lineTo(X(t0 + 60), Y(L0(t0 + 60))); c.stroke(); c.strokeStyle = '#1D2530'; c.lineWidth = 2.4; canReads(S).filter(v => v.t <= S.ts + 1e-6).forEach(v => { const a = X(v.t), b = Y(v.T); c.beginPath(); c.moveTo(a - 5, b - 5); c.lineTo(a + 5, b + 5); c.moveTo(a + 5, b - 5); c.lineTo(a - 5, b + 5); c.stroke(); }); c.restore();
    c.strokeStyle = '#2B3340'; c.lineWidth = 7; c.beginPath(); c.arc(x, y, r + 2, 0, TAU); c.stroke(); c.strokeStyle = '#9AA6B5'; c.lineWidth = 1.5; c.stroke(); c.restore();
  }

  /* ---- the sealed can ---- */
  const BW = 0.40, BH = 0.285, BA = { l: 0.135, r: 0.035, b: 0.125, t: 0.05 }, AX = { t0: 0, t1: FIT_T, T0: 15, T1: 75 };
  const bu = t => BA.l + (1 - BA.l - BA.r) * (t - AX.t0) / (AX.t1 - AX.t0), bv = T => BA.b + (1 - BA.b - BA.t) * (T - AX.T0) / (AX.T1 - AX.T0);
  function graphPaper(x, W, H, S) {
    const X = t => bu(t) * W, Y = T => H - bv(T) * H; x.fillStyle = '#FCFBF5'; x.fillRect(0, 0, W, H);
    for (let t = 0; t <= FIT_T; t += 10) { x.strokeStyle = t % 60 ? 'rgba(70,140,190,.20)' : 'rgba(70,140,190,.55)'; x.lineWidth = t % 60 ? 1.5 : 2.5; x.beginPath(); x.moveTo(X(t), Y(AX.T0)); x.lineTo(X(t), Y(AX.T1)); x.stroke(); }
    for (let T = AX.T0; T <= AX.T1; T += 1) { const b = T % 5 === 0; x.strokeStyle = b ? 'rgba(70,140,190,.55)' : 'rgba(70,140,190,.18)'; x.lineWidth = b ? 2.5 : 1.2; x.beginPath(); x.moveTo(X(0), Y(T)); x.lineTo(X(FIT_T), Y(T)); x.stroke(); }
    x.strokeStyle = x.fillStyle = '#1D2530'; x.lineWidth = 5; x.beginPath(); x.moveTo(X(0), Y(AX.T1)); x.lineTo(X(0), Y(AX.T0)); x.lineTo(X(FIT_T), Y(AX.T0)); x.stroke(); x.font = '600 ' + H * 0.042 + 'px "IBM Plex Sans",sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'right'; for (let T = 20; T <= 70; T += 10) x.fillText(String(T), X(0) - W * 0.042, Y(T)); x.textAlign = 'center'; for (let t = 0; t <= FIT_T; t += 60) x.fillText(String(t / 60), X(t), Y(AX.T0) + H * 0.035);
    x.font = '700 ' + H * 0.042 + 'px "IBM Plex Sans",sans-serif'; x.fillText('Time (minutes)', X(FIT_T / 2), H - H * 0.03); x.save(); x.translate(W * 0.022, Y(45)); x.rotate(-Math.PI / 2); x.fillText('Temperature (°C)', 0, 0); x.restore();
    canReads(S).filter(q => q.t <= S.ts + 1e-6).forEach(q => { x.strokeStyle = '#B3261E'; x.lineWidth = 7; const a = H * 0.014; x.beginPath(); x.moveTo(X(q.t) - a, Y(q.T) - a); x.lineTo(X(q.t) + a, Y(q.T) + a); x.moveTo(X(q.t) + a, Y(q.T) - a); x.lineTo(X(q.t) - a, Y(q.T) + a); x.stroke(); });
  }
  function drawAnalyze(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, nar = g.w < 560, EX = nar ? 0 : 0.115, KN = known(p);
    const sc = G.scene(S, ['can', p.can, p.aM, nar].join(), K => {
      const A = window.A3_6C; K.lab({ w: 1.4, d: 0.75 }); const cx = nar ? 0.095 : -0.172, cg = K.group({ at: [0, nar ? -0.105 : 0, 0] }), r = 0.040, h = 0.085;
      K.lathe([[0, 0], [r - 0.002, 0], [r, 0.002], [r, h - 0.002], [r + 0.0015, h], [r - 0.001, h + 0.0015], [0, h - 0.001]], 'steel', { in: cg, at: [cx, 0, 0] }); const wrap = K.screen(0.12, 0.05, { in: cg, at: [cx, 0, 0.045], px: 512, lit: false, clear: true }); wrap.geometry.dispose(); wrap.geometry = new K.T.CylinderGeometry(r + 0.0006, r + 0.0006, 0.056, 48, 1, true, -1.25, 2.5).rotateX(Math.PI / 2).rotateZ(Math.PI * 0); wrap.position.set(cx, 0, 0.045); wrap.rotation.set(0, 0, 0);
      wrap.paint(p.can + p.aM, (x, W, H) => { x.fillStyle = '#F6EFD8'; x.fillRect(0, 0, W, H); x.fillStyle = '#B3261E'; x.fillRect(0, 0, W, H * 0.12); x.fillRect(0, H * 0.88, W, H * 0.12); x.fillStyle = '#1D2530'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * 0.34 + 'px "IBM Plex Sans",sans-serif'; x.fillText('CAN ' + p.can, W / 2, H * 0.40); x.font = '600 ' + H * 0.17 + 'px "IBM Plex Sans",sans-serif'; x.fillText(g0(p.aM) + ', sealed', W / 2, H * 0.68); });
      const ht = A.heater(K, { in: cg, tip: [cx - 0.012, 0, 0.02], h: 0.085 }), e = K.probe([cx + 0.014, 0.004, 0.03], [0.10, 0.08, 1], 0.115, { in: cg }), m = K.meter('PROBE IN THE CAN', { in: cg, at: [cx - (nar ? 0.155 : 0.098), -0.030, 0], rot: [0, 0, 0.18], w: 0.098, h: 0.060 });
      K.cable([e, [e[0] + 0.02, 0.03, e[2] + 0.004], [cx + 0.050, 0.055, 0.07], [cx - 0.02, 0.085, 0.004], [cx - (nar ? 0.150 : 0.095), 0.01, 0.02]], null, { in: cg }); K.cable([ht.end, [ht.end[0] - 0.01, 0.02, ht.end[2] + 0.01], [cx - 0.030, 0.07, 0.06], [cx - 0.01, 0.14, 0.004], [cx + 0.0, 0.22, 0.004]], '#7A2A2A', { in: cg, r: 0.0015 });
      const ez = A.easel(K, { at: [EX, 0.04, 0], w: BW, h: BH, z: nar ? 0.150 : 0.035, px: 1700 }), hs = 0.004, ru = K.group({ in: ez.board });
      // a clear plastic ruler: its lower edge is the red line that is laid through the points
      K.box([1, 0.0022, 0.026], 'glass', { in: ru, at: [0, -hs, 0.013], bevel: 0, m: { opacity: 0.20, color: '#CFE6F2' } }); K.box([1, 0.0008, 0.0014], 'gloss', { in: ru, at: [0, -hs - 0.0012, 0], bevel: 0, m: { color: '#C4211B' }, cast: false }); K.box([1, 0.0006, 0.0006], 'plastic', { in: ru, at: [0, -hs - 0.0012, 0.026], bevel: 0, m: { color: '#5E6B7A' }, cast: false });
      return s => { const q = s.p, on = s.ts > 0 && s.ts < FIT_T, L1 = canReads(s).filter(z => z.t <= s.ts + 1e-6), v = L1[L1.length - 1]; ht.on(on); m.show(v.T.toFixed(1), '°C', '#FFB27A', clock(s.ts) + ' min'); ez.paint([q.can, q.aM, L1.length].join(), (x, W, H) => graphPaper(x, W, H, s));
        const a = ez.local(bu(0), bv(q.r0), 0), b = ez.local(bu(FIT_T), bv(q.r1), 0), dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz); ru.position.set((a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2); ru.rotation.y = -Math.atan2(dz, dx); ru.scale.x = l + 0.03; s._ezAt = (t, T) => ez.at(bu(t), bv(T), 0.006); s._r0 = ez.at(bu(0), bv(q.r0), 0.006); s._r1 = ez.at(bu(FIT_T), bv(q.r1), 0.006); };
    }, { focus: [0, 0, 0.13], radius: 0.45, frame: [[-0.318, -0.08, 0], [0.325, 0.06, 0.330]], frameN: [[-0.225, -0.14, -0.045], [0.225, 0.05, 0.450]], view: { theta: -Math.PI / 2 - 0.05, phi: 0.18 } });
    G.draw(g, S, sc, { bg: BG }); if (!sc) return; G.handle(g, S, S._r0, 'r0', { r: 12 }); G.handle(g, S, S._r1, 'r1', { r: 12 });
    if (S.end) endLens(g, S, nar);
    const sl = rulerSlope(p), all = S.ts >= FIT_T, Q = all ? rulerState(S) : '', near = nearest(p);
    K0.header(g, S.ts <= 0 ? 'A sealed can, ' + g0(p.aM) + ' of something, on a 50 W heater' : !all ? 'A reading every 10 seconds: ' + canReads(S).filter(q => q.t <= S.ts + 1e-6).length + ' points so far' : Q === 'fits' ? 'Your line follows the points. It climbs ' + sl.toFixed(1) + ' °C each minute, like ' + MATS[near].name + ' (' + KN.find(q => q.k === near).slope.toFixed(1) + ')' : ({ shallow: 'The points climb more steeply than your line', steep: 'Your line climbs more steeply than the points', low: 'The points lie above your line', high: 'The points lie below your line', near: 'Nearly there: too many points lie on one side of your line' })[Q],
      !all ? 'drag the two gold rings · leave out the first half minute, while the heater itself warms up' : Q === 'fits' ? sides(S)[0] + ' points above the line, ' + sides(S)[1] + ' below' + (Math.min(...sides(S)) < 9 ? ' · for a better line, ' + advice(S) : ' · well balanced') : advice(S) + ' · ' + sides(S)[0] + ' points above the line, ' + sides(S)[1] + ' below' + ' · the line now climbs ' + sl.toFixed(1) + ' °C each minute');
  }

  /* ---- the beach, cut open ---- */
  const FX = 7, GX = 1.25, GY = 0.95, GB = -2.4, SX0 = 0.10;                 // half width, depth back, foot of the block, shoreline
  const landAt = (x, y) => { const u = clamp((x + GX) / (SX0 + GX), 0, 1), v = clamp((x - SX0) / (GX - SX0), 0, 1); if (x < -GX) return 0.20 + 0.03 * (1 - Math.cos((x + GX) * 1.3)) + 0.006 * Math.sin(x * 23 + (y || 0) * 7); if (x > GX) return -1.7 - 0.5 * (x - GX); return x <= SX0 ? 0.20 * Math.pow(1 - u, 0.8) + 0.006 * Math.sin(x * 23 + (y || 0) * 7) * (1 - u) : -1.7 * Math.pow(v, 0.80); };
  /* the sun's path is drawn far behind the beach, from the left horizon to the right */
  const sunPos = h => { const a = Math.PI * (h - 6) / 12; return [-0.78 - 3.12 * Math.cos(a), 9, 0.62 + 1.42 * Math.sin(a)]; };
  /* the coast bends away to the left behind the block */
  const coast = y => SX0 - (y > GY ? 0.17 * Math.pow(y - GY, 1.45) : 0);
  /* energy as grains, 25 kJ for each metre of beach front and metre of depth back: what each side has stored since dawn */
  const GRJ = 25000, RHOC = p => SANDS[p.sand].rho * SANDS[p.sand].c;
  function storedSand(B, p, h) { const a = beachAt(B, 6), b = beachAt(B, h), w = []; let E = 0; for (let j = 0; j < 40; j++) { const d = (j + 0.5) / 100, e = Math.max(0, b.at(d) - a.at(d)) * RHOC(p) * 0.01; E += e; w.push(E); } return { E, w }; }
  const storedSea = (B, p, h) => Math.max(0, beachAt(B, h).sea - beachAt(B, 6).sea) * 1025 * 3990 * p.mix;
  /* sunshine that has fallen on each square metre since dawn, and the rate at which each side gives energy back: what falls less what is kept */
  const fallen = (p, h) => p.S * 3600 * 12 / Math.PI * (1 - Math.cos(Math.PI * (clamp(h, 6, 18) - 6) / 12));
  const leaving = (B, p, h, f) => { const a = Math.max(6, h - 0.15), b = Math.min(24, h + 0.15); return Math.max(0, beachAt(B, h).sun - (f(B, p, b) - f(B, p, a)) / ((b - a) * 3600)); };
  const sandE = (B, p, h) => storedSand(B, p, h).E;
  /* the water under the stirred layer hardly takes part in the day: it is taken a little cooler than the coldest the stirred water gets, with a soft edge */
  const deepSea = B => B.deep == null ? (B.deep = Math.min(...B.rows.map(r => r.sea)) - 1.5) : B.deep;
  const seaAt = (B, p, q, d) => { const f = clamp((d - p.mix) / 0.12 + 0.5, 0, 1), e = f * f * (3 - 2 * f); return q.sea + (deepSea(B) - q.sea) * e; };
  /* how deep the day's warmth reaches into the sand: the depth where the daily change has fallen to about a third */
  const dayDepth = k => Math.sqrt(2 * SANDS[k].k / (SANDS[k].rho * SANDS[k].c * TAU / 86400));
  const sunWords = (q, h) => q.sun <= 0 ? (h < 7 ? 'the sun is just rising' : 'the sun has set') : (q.sun < 250 ? 'low sun' : q.sun < 600 ? 'bright sun' : 'strong sun') + ', the same on both';
  const DEPTHS = [0, 0.005, 0.01, 0.02, 0.03, 0.04, 0.06, 0.08, 0.10, 0.13, 0.16, 0.20, 0.25, 0.30, 0.40, 0.50], THUE = [[18, '#2F62C9'], [24, '#3FA7D6'], [29, '#F3D9A2'], [36, '#F59B3A'], [44, '#E4502B'], [54, '#A8152A']];
  const hotRGB = T => { let i = 1; while (i < THUE.length - 1 && T > THUE[i][0]) i++; const a = THUE[i - 1], b = THUE[i], f = clamp((T - a[0]) / (b[0] - a[0]), 0, 1), q = s => [1, 3, 5].map(j => parseInt(s.slice(j, j + 2), 16)); const A = q(a[1]), B = q(b[1]); return A.map((v, j) => v + (B[j] - v) * f); };
  const cssRGB = c => 'rgb(' + c.map(v => Math.round(v)).join() + ')';
  function drawExplain(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, nar = g.w < 560, B = beachOf(S), px = -0.52, sx = 0.70;
    const sc = G.scene(S, 'beach' + p.sand, K => {
      const T = K.T, sky = K.sky({ clouds: 0.30, haze: 0.4 }); const dry = p.sand === 'dry', c1 = dry ? ['#E2C793', '#D8BA82', '#EBD5A8'] : ['#A98B5E', '#9C7F54', '#B4966A'];
      // the far sea, and the beach bending away along it into the haze
      K.plane(40, 14, 'matt', { at: [0, -7, GB - 0.004], m: { color: '#A08A66', roughness: 1 }, cast: false });
      const hazeA = new T.Color('#B9CEDA'), cA = new T.Color(), haze = (hex, y, k) => '#' + cA.set(hex).lerp(hazeA, k * Math.pow(clamp(y / 38, 0, 1), 0.65)).getHexString(), YF = v => 38 * v * v;
      const farM = { color: '#FFFFFF', vertexColors: true, roughness: 0.95 }, far = K.terrain(56, 1, 240, 70, () => 0, null, { cast: false, m: farM }), Pf = far.geometry.attributes.position, Cf = far.geometry.attributes.color, ck0 = new T.Color();
      for (let n = 0; n < Pf.count; n++) { const x = Pf.getX(n), y = YF(Pf.getY(n) + 0.5), d = coast(GY + y) - x, in2 = clamp((d - 1.6) / 3, 0, 1), z = d < 0 ? -0.06 : landAt(Math.max(-GX, SX0 - d), 0) + in2 * 0.24 * (1 + 0.6 * Math.sin(x * 0.8 + y * 0.35) + 0.4 * Math.sin(x * 1.9 - y * 0.8)) * Math.min(1, y / 3); Pf.setXYZ(n, x, GY - 0.01 + y, z); const w = clamp((0.04 - z) / 0.05, 0, 1); ck0.set(haze(c1[Math.floor(hsh(n, 3) * 3)], y, 0.55)); if (w > 0) ck0.lerp(new T.Color('#A78A5C'), 0.7 * w); Cf.setXYZ(n, ck0.r, ck0.g, ck0.b); }
      Pf.needsUpdate = Cf.needsUpdate = true; far.geometry.computeVertexNormals(); far.geometry.computeBoundingSphere();
      const sw = K.terrain(70, 1, 260, 80, () => 0, null, { cast: false, m: { color: '#FFFFFF', vertexColors: true, roughness: 0.85 } }), Ps = sw.geometry.attributes.position, Cs = sw.geometry.attributes.color; for (let n = 0; n < Ps.count; n++) { const y = 0.014 + 60 * Math.pow(Ps.getY(n) + 0.5, 2.2), x = Ps.getX(n), sh = clamp(1 - (x - coast(y)) / (0.35 + y * 0.12), 0, 1); Ps.setXYZ(n, x, y, x < coast(y) - 0.10 - y * 0.02 ? -0.4 : 0.001); ck0.set(haze('#3390B4', y, 0.8)).lerp(cA.set('#8CCFD8'), 0.55 * sh * sh).multiplyScalar(0.965 + 0.05 * hsh(n, 6)); Cs.setXYZ(n, ck0.r, ck0.g, ck0.b); } Ps.needsUpdate = Cs.needsUpdate = true; sw.geometry.computeVertexNormals(); { const N = sw.geometry.attributes.normal; for (let n = 0; n < N.count; n++) N.setXYZ(n, 0, 0, 1); } sw.geometry.computeBoundingSphere();
      // marram grass on the dunes
      { const bl = new T.ConeGeometry(0.010, 0.34, 4).rotateX(Math.PI / 2).translate(0, 0, 0.17), gr = K.swarm(520, bl, 'leaf', { cast: false, m: { color: '#FFFFFF' } }), qa = new T.Quaternion(), up = new T.Vector3(0, 0, 1), dr = new T.Vector3(); for (let n = 0; n < 520; n++) { const t = Math.floor(n / 13), y = 3.0 + 11 * hsh(t, 1), x = coast(GY + y) - 3.0 - 5 * hsh(t, 2), a = 6.28 * hsh(n, 3); dr.set(0.55 * Math.cos(a) * hsh(n, 4), 0.55 * Math.sin(a) * hsh(n, 4), 1).normalize(); qa.setFromUnitVectors(up, dr); gr.at(n, x + 0.10 * Math.cos(a), GY + y + 0.10 * Math.sin(a), 0.30, 0.8 + 0.7 * hsh(n, 5), qa); gr.tint(n, ['#7F9A55', '#93A862', '#6C8748'][n % 3]); } gr.done(520); }
      const ter = K.terrain(2 * FX, GY, 420, 50, (u, v) => { const x = -FX + 2 * FX * u, y = GY * v; return landAt(x, y) + (x < SX0 - 0.08 ? 0.0055 * Math.sin(x * 41 + 5 * Math.sin(y * 9)) * Math.min(1, v * 8) : 0); }, (u, v, z) => { const w = clamp((0.045 - z) / 0.05, 0, 1); const a = c1[Math.floor(hsh(Math.floor(u * 900), Math.floor(v * 400)) * 3)]; return w > 0 ? '#' + new T.Color(a).lerp(new T.Color('#A78A5C'), w * 0.8).getHexString() : a; }, { at: [0, GY / 2, 0] }); void ter;
      // the cut face, drawn from the model: columns of sand down from the surface, coloured by temperature, and the sea at its own
      const nx = 420, nd = DEPTHS.length, geo = new T.BufferGeometry(), P = new Float32Array((nx + 1) * (nd + 1) * 3), C = new T.BufferAttribute(new Float32Array((nx + 1) * (nd + 1) * 3), 3), I = [];
      for (let i = 0; i <= nx; i++) { const x = -FX + 2 * FX * i / nx, z = landAt(x, 0); for (let j = 0; j <= nd; j++) { const q = (i * (nd + 1) + j) * 3, d = j < nd ? DEPTHS[j] : 9; P[q] = x; P[q + 1] = -0.001; P[q + 2] = Math.max(GB, z - d); if (i < nx && j < nd) { const a = i * (nd + 1) + j, b = a + nd + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } } }
      geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('color', C); geo.setIndex(I); const face = K.mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: T.DoubleSide }), { cast: false });
      const grit = K.swarm(900, 0.0022, new T.MeshBasicMaterial({ color: '#5A3C1C', transparent: true, opacity: 0.35 }), { cast: false, seg: 6 }); let ng = 0; for (let i = 0; i < 900; i++) { const x = -1.6 + 3.2 * hsh(i, 1), z = GB + (landAt(x, 0) - GB) * hsh(i, 2); grit.at(ng++, x, -0.002, z, 0.5 + hsh(i, 3)); } grit.done(ng);
      // the cut water: rows down to 1 m, each at the temperature of its depth and a little darker, as light fades
      const wx = 90, wd = 40, wg = new T.BufferGeometry(), wp = new Float32Array((wx + 1) * (wd + 1) * 3), wc = new T.BufferAttribute(new Float32Array((wx + 1) * (wd + 1) * 3), 3), wi = [], WD = j => 0.025 * j; for (let i = 0; i <= wx; i++) { const x = SX0 + (FX - SX0) * Math.pow(i / wx, 1.8), z = landAt(x, 0); for (let j = 0; j <= wd; j++) { wp.set([x, -0.004, Math.max(z, -WD(j) - (j === wd ? 2 : 0))], (i * (wd + 1) + j) * 3); if (i < wx && j < wd) { const a = i * (wd + 1) + j, b = a + wd + 1; wi.push(a, a + 1, b, b, a + 1, b + 1); } } }
      wg.setAttribute('position', new T.BufferAttribute(wp, 3)); wg.setAttribute('color', wc); wg.setIndex(wi); K.mesh(wg, new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: T.DoubleSide }), { cast: false, order: 3 });

      const FN = 260, fg = new T.BufferGeometry(), fp = new Float32Array((FN + 1) * 6), fi = []; for (let n = 0; n <= FN; n++) { const y = n < 110 ? GY * n / 110 : GY + 28 * Math.pow((n - 110) / 150, 1.8), x = coast(y), k = 1 + (y - GY > 0 ? (y - GY) * 0.55 : 0), a = k * (0.012 * Math.sin(y * 7 + 0.6) + 0.006 * Math.sin(y * 17 + 2)); fp.set([x - 0.040 * k + a, y, 0.013, x + 0.050 * k + a * 0.5 + 0.006 * k * Math.sin(y * 23), y, 0.004], n * 6); if (n < FN) fi.push(n * 2, n * 2 + 1, n * 2 + 2, n * 2 + 1, n * 2 + 3, n * 2 + 2); } fg.setAttribute('position', new T.BufferAttribute(fp, 3)); fg.setIndex(fi); const foam = K.mesh(fg, new T.MeshBasicMaterial({ color: '#F6FBFC', transparent: true, opacity: 0.85, side: T.DoubleSide, depthWrite: false }), { cast: false, order: 6 });
      const GN = 3200, grains = K.swarm(GN, 0.0075, new T.MeshBasicMaterial({ color: '#FFF3A6', toneMapped: false }), { cast: false, seg: 10 }), rain = K.swarm(70, 0.0075, new T.MeshBasicMaterial({ color: '#FFF3A6', toneMapped: false }), { cast: false, seg: 10 }), back = K.swarm(80, new T.CylinderGeometry(0.0004, 0.0085, 0.055, 10).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }), { cast: false });
      const glit = K.swarm(150, new T.PlaneGeometry(1, 0.10), new T.MeshBasicMaterial({ color: '#FFF6D8', transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }), { cast: false, order: 4 }), hc = window.A3_6C.clipboard(K, { at: [-0.20, 0.80, landAt(-0.20, 0.80) - 0.02], w: 0.26, h: 0.30, lean: 0.25, px: 512 });
      // the sea bed: a line of shell and pebble between the water and the sand below it
      K.tube(Array.from({ length: 30 }, (_, i) => { const x = SX0 + (GX + 0.6 - SX0) * i / 29; return [x, -0.006, landAt(x, 0)]; }), 0.0055, 'matt', { steps: 90, seg: 6, m: { color: '#7A5F3C' }, cast: false });
      // things people leave on a beach
      { const zt = landAt(-0.98, 0.5), bk = K.group({ at: [-1.02, 0.36, landAt(-1.02, 0.36) - 0.004] }); K.lathe([[0, 0], [0.060, 0], [0.085, 0.145], [0.090, 0.150], [0.083, 0.150], [0.058, 0.006], [0, 0.006]], 'gloss', { in: bk, m: { color: '#D8402F' } }); K.lathe([[0, 0.12], [0.078, 0.122], [0.05, 0.14], [0, 0.148]], 'matt', { in: bk, m: { color: c1[0] } }); K.tube([[-0.087, 0, 0.143], [-0.072, 0, 0.215], [0, 0, 0.243], [0.072, 0, 0.215], [0.087, 0, 0.143]], 0.004, 'plastic', { in: bk, m: { color: '#F2F0EA' } });
        const sp = K.group({ at: [-0.84, 0.30, landAt(-0.84, 0.3) + 0.010], rot: [0, 0, 0.5] }); K.cyl(0.008, 0.20, 'plastic', { in: sp, dir: [1, 0, 0.05], m: { color: '#F0B429' } }); K.box([0.09, 0.07, 0.006], 'plastic', { in: sp, at: [0.235, 0, 0.012], bevel: 0.002, m: { color: '#F0B429' } }); K.box([0.012, 0.075, 0.016], 'plastic', { in: sp, at: [-0.004, 0, 0], bevel: 0.004, m: { color: '#F0B429' } });
        const tw = K.terrain(0.62, 0.34, 40, 12, (u, v) => 0.006 + 0.004 * Math.sin(u * 17 + v * 5), (u) => Math.floor(u * 12) % 2 ? '#F4F1E8' : '#2F7FB5', { at: [-0.62, 0.74, landAt(-0.62, 0.74) + 0.012], rot: [0, 0.075, 0.06] }); void tw; void zt;
        [[-0.30, 0.42, 0.3], [-0.23, 0.36, 0.05]].forEach(([x, y, a]) => { const f = K.group({ at: [x, y, landAt(x, y) + 0.004], rot: [0, 0.06, a] }); const sh = [], N = 28; for (let i = 0; i < N; i++) { const q = i / N * TAU, r = 0.115 * (1 + 0.05 * Math.cos(2 * q)); sh.push([r * Math.sin(q) * (0.34 + 0.06 * Math.cos(q)), r * Math.cos(q)]); } K.extrude(sh, 0.014, 'rubber', { in: f, m: { color: '#1E7F86' }, bevel: 0.002 }); K.tube([[-0.034, 0.0, 0.014], [-0.022, 0.045, 0.036], [0, 0.066, 0.020], [0.022, 0.045, 0.036], [0.034, 0.0, 0.014]], 0.0045, 'rubber', { in: f, m: { color: '#F2B33D' } }); });
        [[-0.05, 0.62], [0.02, 0.25], [-0.12, 0.15], [-0.42, 0.20]].forEach(([x, y], i) => { const s = K.lathe([[0, 0], [0.022, 0.002], [0.018, 0.010], [0, 0.014]], 'ceramic', { at: [x, y, landAt(x, y) + 0.001], rot: [0.1, 0.15, i], m: { color: ['#F3E3D0', '#E9C9B4', '#D9D2C4', '#F0D9C0'][i] }, seg: 20 }); s.scale.y = 0.75; }); }
      // the two probes: one pushed into the sand against the cut face, one hanging from a float
      const pr = K.group({ at: [px, -0.010, 0] }); K.rod([0, 0, 0], [0, 0, 0.60], 0.0055, 'chrome', { in: pr }); K.lathe([[0, -0.018], [0.0055, 0], [0, 0.001]], 'chrome', { in: pr, seg: 20 }); K.cyl(0.013, 0.13, 'plastic', { in: pr, at: [0, 0, 0.56], m: { color: '#C8412F' } });
      const fl = K.group({ at: [sx, 0.02, 0] }); K.lathe([[0, -0.02], [0.05, -0.012], [0.055, 0.01], [0.04, 0.03], [0.014, 0.036], [0.012, 0.10], [0, 0.102]], 'gloss', { in: fl, m: { color: '#F07A1E' }, seg: 40 }); const sp2 = K.group({ in: fl }); K.rod([0, -0.028, 0], [0, -0.028, 0.62], 0.0045, 'chrome', { in: sp2 }); K.lathe([[0, -0.016], [0.0048, 0], [0, 0.001]], 'chrome', { in: sp2, at: [0, -0.028, 0], seg: 20 }); K.cyl(0.012, 0.11, 'plastic', { in: sp2, at: [0, -0.028, 0.58], m: { color: '#2E6FC4' } });
      const m1 = K.meter('IN THE SAND', { at: [px - 0.30, 0.10, landAt(px - 0.3, 0.10) - 0.004], rot: [0, 0, 0.10], w: 0.27, h: 0.16, tilt: 0.25 }), m2 = K.meter('IN THE SEA', { at: [sx - 0.24, 0.62, 0.012], w: 0.27, h: 0.16, tilt: 0.25 }); K.box([0.36, 0.20, 0.03], 'wood', { at: [sx - 0.24, 0.64, 0.008], bevel: 0.004 });
      const cab = K.tube([[0, 0, 0], [0.01, 0, 0.01], [0.02, 0, 0]], 0.004, 'rubber', { m: { color: '#22272F' } }); let ck = null; K.cable([[sx, 0.02, 0.10], [sx - 0.05, 0.22, 0.14], [sx - 0.14, 0.48, 0.07], [sx - 0.22, 0.66, 0.06]], '#22272F', { r: 0.004 });
      // the sun on its path, rising on the left and setting on the right
      const arc = K.track(61, '#FFE3A0', { alpha: 0.65 }); arc.set(Array.from({ length: 61 }, (_, i) => sunPos(6 + i / 5))); const sun = K.group(), ball = K.sphere(0.22, 'glow', { in: sun, m: { color: '#FFF3C4' }, cast: false }), halo = K.glow('#FFC65A', 2.5, { in: sun, alpha: 0.55 });
      const st = K.puffs(14, { at: [px + 0.05, 0.4, landAt(px, 0.4)], spread: 0.35, rise: 0.10, size: 0.08, alpha: 0.05, life: 3.5 });
      return s => {
        const q = beachAt(beachOf(s), s.h), day = clamp(q.sun / 250, 0, 1), dim = 0.42 + 0.58 * clamp(q.sun / 150, 0, 1); sky.sun(90 * clamp(Math.sin(Math.PI * (s.h - 6) / 12), -0.3, 1) * 0.72, s.h < 12 ? 262 : 98);
        const sp = sunPos(clamp(s.h, 6, 18)); sc_sun(K, s.h, day); sun.position.set(sp[0], sp[1], sp[2]); sun.visible = s.h > 5.99 && s.h < 18.01; halo.material.opacity = 0.35 + 0.35 * day; void ball;
        const A = C.array; for (let i = 0; i <= nx; i++) { const x = -FX + 2 * FX * i / nx, wet = clamp((x - SX0 + 0.10) / 0.10, 0, 1); for (let j = 0; j <= nd; j++) { const d = j < nd ? DEPTHS[j] : 0.5, Td = q.at(d) * (1 - wet) + q.sea * wet, c0 = hotRGB(Td), m0 = (s.p.sand === 'wet' ? 0.46 : 0.22) * (1 - wet) + 0.72 * wet, c = [c0[0] * (1 - m0) + 190 * m0, c0[1] * (1 - m0) + 150 * m0, c0[2] * (1 - m0) + 95 * m0], k = (i * (nd + 1) + j) * 3; for (let u = 0; u < 3; u++) A[k + u] = Math.pow(c[u] / 255, 2.2) * dim; } } C.needsUpdate = true;
        { const A2 = wc.array; for (let j = 0; j <= wd; j++) { const k0 = dim * (1.06 - 0.36 * Math.pow(j / wd, 0.8)), v = hotRGB(seaAt(beachOf(s), s.p, q, WD(j))).map(u => Math.pow(u / 255, 2.2) * k0); for (let i = 0; i <= wx; i++) { const k = (i * (wd + 1) + j) * 3; A2[k] = v[0]; A2[k + 1] = v[1]; A2[k + 2] = v[2]; } } wc.needsUpdate = true; } foam.position.x = 0.012 * Math.sin(s.ta * 0.9); fl.position.z = 0.004 * Math.sin(s.ta * 1.4); sp2.position.z = -s.p.ds / 100; s._tip2 = [sx, -0.010, 0.67 - s.p.ds / 100];
        const z0 = landAt(px, 0), dz = z0 - s.p.dp / 100; pr.position.z = dz + 0.012; const key = s.p.dp; if (ck !== key) { ck = key; const a = [px, -0.010, dz + 0.70]; cab.geometry.dispose(); cab.geometry = new T.TubeGeometry(new T.CatmullRomCurve3([a, [px - 0.05, 0.02, a[2] + 0.05], [px - 0.16, 0.12, Math.max(0.24, a[2] * 0.6)], [px - 0.28, 0.17, landAt(px - 0.3, 0.1) + 0.06]].map(v => new T.Vector3(...v))), 40, 0.004, 8); }
        const Ts = q.at(s.p.dp / 100); m1.show(Ts.toFixed(1), '°C', '#FFB27A', s.p.dp === 0 ? 'at the surface' : s.p.dp.toFixed(0) + ' cm down'); m2.show(seaAt(beachOf(s), s.p, q, s.p.ds / 100).toFixed(1), '°C', '#8FD0FF', s.p.ds + ' cm down'); st.emit = clamp((q.at(0) - 36) / 12, 0, 1); st.step(s.ta);
        // grains: as many as the energy stored since dawn, lying where the model says that energy is. The sea's are spread through the whole stirred depth, so most lie deeper than the picture
        const BB = beachOf(s), sd = storedSand(BB, s.p, s.h), LS = SX0 + 2.6, LW = 4.2 - SX0, n1 = Math.round(sd.E / GRJ * LS), n2 = Math.round(storedSea(BB, s.p, s.h) / GRJ * LW); let gi = 0;
        for (let n = 0; n < n1 && gi < GN; n++) { const e = hsh(n, 7) * sd.E; let j = 0; while (j < 39 && sd.w[j] < e) j++; const x = SX0 - 0.06 - (LS - 0.06) * hsh(n, 8); grains.at(gi++, x, -0.006, landAt(x, 0) - (j + 0.3 + 0.6 * hsh(n, 9)) / 100, 0.85 + 0.15 * Math.sin(s.ta * 3 + n)); }
        for (let n = 0; n < n2 && gi < GN; n++) { const d = hsh(n, 11) * s.p.mix, x = SX0 + 0.03 + (LW - 0.03) * ((hsh(n, 12) + s.ta * 0.006 * (0.5 + hsh(n, 13))) % 1), z = -d - 0.008; if (z > landAt(x, 0) + 0.012) grains.at(gi++, x, -0.009, z, 0.9); } grains.done(gi);
        const up1 = leaving(BB, s.p, s.h, sandE), up2 = leaving(BB, s.p, s.h, storedSea), nb = [up1, up2].map(v => Math.round(32 * clamp(v / 1100, 0, 1))); let bi = 0; [0, 1].forEach(k => { for (let n = 0; n < nb[k]; n++) { const u = (hsh(n, 31 + k) + s.ta * 0.30) % 1, x = k ? SX0 + 0.12 + 1.7 * hsh(n, 33) : SX0 - 0.12 - 1.7 * hsh(n, 34), z0 = k ? 0 : landAt(x, 0); back.at(bi++, x + 0.02 * Math.sin(s.ta * 2 + n), -0.018, z0 + 0.42 * u, Math.min(1, 6 * u, 3 * (1 - u))); } }); back.done(bi);
        // a path of glints from under the sun toward the student, broken up by the waves
        let gn = 0; if (day > 0) for (let n = 0; n < 150; n++) { const u = hsh(n, 61), y = 1.3 + 26 * u * u, x = sp[0] * (y + 3.2) / 12.2 + (hsh(n, 62) - 0.5) * (0.16 + 0.075 * y), tw = Math.sin(s.ta * (1.6 + 2 * hsh(n, 63)) + 6.3 * hsh(n, 64)); if (x > coast(y) + 0.12 + 0.05 * y && tw > -0.2) glit.at(gn++, x, y, 0.010, [(0.05 + 0.020 * y) * (0.4 + 0.6 * tw) * day, 0.25 + 0.16 * y, 1]); } glit.done(gn);
        const pt = [s.p.claim, s.p.evid, s.p.why].map(v => v !== 'none'), ok = s.p.hand ? judge(s).ok : null; hc.paint([pt.join(), ok, s.p.hand].join(), (x, W, H) => { x.fillStyle = '#FBFAF4'; x.fillRect(0, 0, W, H); x.fillStyle = '#1D2530'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = '700 ' + H * 0.095 + 'px "IBM Plex Sans",sans-serif'; x.fillText('My explanation', W * 0.08, H * 0.17); ['Claim', 'Evidence', 'Reasoning'].forEach((t, i) => { x.font = '600 ' + H * 0.095 + 'px "IBM Plex Sans",sans-serif'; x.fillStyle = pt[i] ? '#1F3FA8' : '#8C97A6'; x.fillText((pt[i] ? '✓ ' : '… ') + t, W * 0.08, H * (0.36 + 0.15 * i)); }); if (ok != null) { x.fillStyle = ok ? '#1E7B3A' : '#B3261E'; x.font = '700 ' + H * 0.10 + 'px "IBM Plex Sans",sans-serif'; x.fillText(ok ? 'holds together' : 'not yet', W * 0.08, H * 0.86); } });
        const n3 = Math.round(64 * clamp(q.sun / 1100, 0, 1)); for (let n = 0; n < n3; n++) { const u = (hsh(n, 21) + s.ta * 0.45) % 1, left = n % 2, x = left ? SX0 - 0.1 - 1.7 * hsh(n, 22) : SX0 + 0.1 + 1.7 * hsh(n, 22), z0 = left ? landAt(x, 0) : 0; rain.at(n, x, -0.02, z0 + 0.75 * (1 - u), Math.min(1, 6 * (1 - u), 6 * u) * 0.9); } rain.done(n3);
        s._tip = [px, -0.02, dz + 0.69];
      };
    }, { focus: [0, 0.4, 0], radius: 1.7, env: 0.45, rim: 0, frame: [[-GX, -0.02, -0.60], [GX, GY * 0.4, 0.93]], frameN: [[-1.02, -0.02, -0.66], [1.02, GY * 0.4, 1.08]], view: { theta: -Math.PI / 2, phi: 0.13 } });
    // this view is of a cut: the student may lean round it, not walk behind it
    { const c = S.cam, t0 = -Math.PI / 2, d = Math.atan2(Math.sin(c.theta - t0), Math.cos(c.theta - t0)); c.theta = t0 + clamp(d, -0.5, 0.5); c.phi = clamp(c.phi, 0.05, 0.6); if (c.home) c.dist = Math.max(c.dist, c.home.dist * 0.8); }
    G.draw(g, S, sc, { bg: BG }); if (!sc) return; const q = beachAt(B, S.h), top = q.at(0), day = S.h >= 6 && S.h <= 18, pinAt = [px - 0.095, 0.06, landAt(px - 0.3, 0.1) + (nar ? 0.150 : 0.120)];
    const wide = nar && S.cardOpen === 0;                              // the depth picture is open over a phone's stage: its rings and labels wait
    if (!wide) { if (day) G.handle(g, S, sunPos(S.h), 'sun', { r: nar ? 14 : 18 }); G.handle(g, S, S._tip, 'dig', { r: 13 }); G.handle(g, S, pinAt, 'pin', { r: 12 }); G.handle(g, S, S._tip2, 'sink', { r: 13 }); }
    const HAND = [-0.20 + 0.085, 0.74, landAt(-0.20, 0.80) + 0.265], full = p.claim !== 'none' && p.evid !== 'none' && p.why !== 'none'; if (!wide && (full || p.hand)) G.handle(g, S, HAND, 'hand', { r: 12 });
    const c = g.ctx, slot = nar && S.cardOpen === 0, iw = nar ? g.w - 20 : 200, ih = nar ? 210 : 214, ix = nar ? 10 : g.w - iw - 8, iy = K0.HDR + (nar ? 4 : 8), lw = nar ? 96 : 210, lx = 14, ly = nar ? g.h - 62 : K0.HDR + 18, bw = 132, bx = g.w - bw - 8, by = g.h - 36;
    if (!wide) G.labels(g, S, [day && { at: sunPos(S.h), text: hour(S.h), sub: nar ? null : 'pull the sun', side: S.h > 15 ? 'l' : 'r', r: 20, colour: '#FFE3A0' }, { at: pinAt, text: S.pins.length ? S.pins.length + ' pinned' : 'tap to pin', sub: nar || S.pins.length ? null : 'both readings', side: nar ? 't' : 'l', r: 13, colour: '#FFE3A0' }, (full || p.hand) && { at: HAND, text: !p.hand ? 'tap: hand it in' : S.handed && S.handed !== handSig(S) ? 'tap: hand in the new one' : 'tap: take it back', side: 'r', r: 12, colour: '#FFE3A0' }, !nar && { at: [0.70, -0.02, -p.ds / 100 - 0.01], text: 'sea ' + p.ds + ' cm down ' + T1(seaAt(B, p, q, p.ds / 100)), sub: p.ds < 12 ? null : p.ds / 100 < p.mix - 0.06 ? 'the same as at the top: waves mix it' : p.ds / 100 < p.mix + 0.05 ? 'the edge of the stirred water' : 'below the stirred water: cooler', side: 'b' }, nar && { at: S._tip2, text: p.ds + ' cm', side: 'r', r: 13, colour: '#A9D4FF' }, nar && { at: S._tip, text: p.dp + ' cm', side: 'r', r: 13, colour: '#FFC0B0' }, null, !nar && { at: [-0.42, 0, landAt(-0.42, 0) - 0.30], text: 'sand 30 cm down ' + T1(q.at(0.3)), side: 'b' }], { avoid: [...(!nar || slot ? [{ x: ix - 4, y: iy - 4, w: iw + 12, h: ih + 12 }] : [{ x: bx - 4, y: by - 4, w: bw + 8, h: 34 }]), { x: 0, y: ly - 14, w: lw + 90, h: 30 }] });
    { // the colour scale of the cut face, one line under the headline
      c.save(); c.font = '600 11px "IBM Plex Sans",sans-serif'; c.fillStyle = 'rgba(9,13,23,.80)'; c.beginPath(); c.roundRect(lx - 6, ly - 11, nar ? 122 : 270, 22, 6); c.fill(); c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = '#E7EDFB'; const x0 = nar ? 20 : 76, bw = lw - 66 + (nar ? 26 : 0); if (!nar) c.fillText('cut face', lx, ly, 48); for (let i = 0; i < bw; i++) { c.fillStyle = cssRGB(hotRGB(18 + 36 * i / bw)); c.fillRect(lx + x0 + i, ly - 4, 1.5, 8); } c.fillStyle = '#E7EDFB'; c.textAlign = 'right'; c.fillText('18', lx + x0 - 5, ly); c.textAlign = 'left'; c.fillText('54 °C', lx + x0 + bw + 6, ly); c.restore(); }
    if (nar) { c.save(); c.fillStyle = 'rgba(9,13,23,.90)'; c.strokeStyle = '#7FD8F0'; c.lineWidth = 1.2; c.beginPath(); c.roundRect(bx, by, bw, 26, 7); c.fill(); c.stroke(); c.fillStyle = '#BFEFFB'; c.font = '600 11.5px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(slot ? 'close the picture' : 'see the whole depth', bx + bw / 2, by + 13.5, bw - 8); c.restore(); S._chips = [{ x0: bx - 4, y0: by - 6, x1: bx + bw + 4, y1: by + 32 }]; } else S._chips = null;
    if (!nar || slot) wholeDepth(g, B, p, S.h, ix, iy, iw, ih, nar);
    const J = p.hand ? judge(S) : null, say = J ? twoLines(J.text, nar) : null;
    if (J) K0.header(g, J.line, say[0], say[1]); else K0.header(g, hour(S.h) + ': the sand’s surface is at ' + T1(top) + ', the sea at ' + T1(q.sea), S.wait > 0 || S.held ? 'the clock waits while you measure · ' + sunWords(q, S.h) : sunWords(q, S.h) + (S.h < 6.5 ? ' · the water is stirred ' + mixWords(p) + ' deep' : S.h < 12 && storedSea(B, p, S.h) < 1 ? ' · the sea is still giving back more energy than it takes in' : ' · hot sand soon gives most of its energy back to the air · the sea gives some back too, as water evaporates'));
  }
  /* a verdict is read whole, on a phone too: two lines, broken between words */
  function twoLines(t, nar) { const n = nar ? 60 : 140; if (t.length <= n) return [t, '']; const k = t.lastIndexOf(' ', Math.min(n, Math.ceil(t.length / 2) + 8)); return [t.slice(0, k), t.slice(k + 1)]; }
  const mixWords = p => p.mix < 1 ? (p.mix * 100).toFixed(0) + ' cm' : p.mix + ' m';
  /* the same square metre of sand and of sea, both drawn to the full stirred depth at one scale, with every grain that is still
     there; when that depth is metres, a lens shows the sand's top 20 cm, or its thin crowded layer would be too thin to see */
  function wholeDepth(g, B, p, h, x, y, w, H, nar) {
    const c = g.ctx, sd = storedSand(B, p, h), n1 = Math.round(sd.E / GRJ), n2 = Math.round(storedSea(B, p, h) / GRJ), nf = fallen(p, h) / GRJ, D = p.mix, t = 34, b = nar ? 86 : 90, cw = (w - 46) / 2 - 4, ch = H - t - b, X = k => x + 40 + k * (cw + 6), Y = d => y + t + ch * d / D, q = beachAt(B, h); c.save();
    c.fillStyle = 'rgba(9,13,23,.90)'; c.strokeStyle = 'rgba(150,170,210,.35)'; c.lineWidth = 1; c.beginPath(); c.roundRect(x, y, w, H, 8); c.fill(); c.stroke(); c.textBaseline = 'middle'; c.fillStyle = '#E7EDFB'; c.textAlign = 'center'; c.font = '600 ' + 11.5 + 'px "IBM Plex Sans",sans-serif'; c.fillText('the whole depth, side by side', x + w / 2, y + 11, w - 8);
    ['sand', 'sea'].forEach((v, k) => { c.fillStyle = k ? '#9CCBFF' : '#FFD9A0'; c.fillText(v, X(k) + cw / 2, y + 26); });
    const depthOf = n => { const e = hsh(n, 7) * sd.E; let j = 0; while (j < 39 && sd.w[j] < e) j++; return (j + hsh(n, 42)) / 100; }, G1 = '#FFF3A6';
    for (let i = 0; i < ch; i++) { c.fillStyle = cssRGB(hotRGB(q.at(Math.min(0.5, D * i / ch)))); c.fillRect(X(0), y + t + i, cw, 1.3); } for (let i = 0; i < ch; i++) { c.fillStyle = cssRGB(hotRGB(seaAt(B, p, q, D * i / ch * 0.9))); c.fillRect(X(1), y + t + i, cw, 1.3); }
    c.fillStyle = G1; for (let n = 0; n < n1; n++) c.fillRect(X(0) + 1 + (cw - 3) * hsh(n, 41), Y(depthOf(n)), 1.7, 1.7); for (let n = 0; n < Math.min(1500, n2); n++) c.fillRect(X(1) + 1 + (cw - 3) * hsh(n, 43), Y(D * hsh(n, 11)), 1.7, 1.7);
    if (D > 1) { const r = Math.min(cw / 2 - 2, ch / 2 - 5), lx = X(0) + cw / 2, ly = y + t + ch - r - 3; c.strokeStyle = '#1D2530'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(X(0), y + t + 1); c.lineTo(lx - r, ly); c.moveTo(X(0) + cw, y + t + 1); c.lineTo(lx + r, ly); c.stroke();
      c.save(); c.beginPath(); c.arc(lx, ly, r, 0, TAU); c.clip(); for (let i = 0; i < 2 * r; i++) { c.fillStyle = cssRGB(hotRGB(q.at(0.2 * i / (2 * r)))); c.fillRect(lx - r, ly - r + i, 2 * r, 1.4); } c.fillStyle = G1; for (let n = 0; n < n1; n++) { c.beginPath(); c.arc(lx - r + 2 * r * hsh(n, 41), ly - r + 2 * r * depthOf(n) / 0.2, 1.5, 0, TAU); c.fill(); } c.restore();
      c.strokeStyle = '#1D2530'; c.lineWidth = 2; c.beginPath(); c.arc(lx, ly, r, 0, TAU); c.stroke(); c.font = '700 10px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; const tw = c.measureText('top 20 cm').width + 8; c.fillStyle = 'rgba(9,13,23,.86)'; c.beginPath(); c.roundRect(lx - tw / 2, ly + r - 15, tw, 14, 4); c.fill(); c.fillStyle = '#FFFFFF'; c.fillText('top 20 cm', lx, ly + r - 7.5); }
    c.fillStyle = '#A9B6D3'; c.font = '600 10.5px "IBM Plex Sans",sans-serif'; c.textAlign = 'right'; c.fillText('0', X(0) - 5, y + t + 4); c.fillText(mixWords(p), X(0) - 5, y + t + ch - 4, 34);
    const l1 = y + t + ch + 9, took = [Math.round(nf * SANDS[p.sand].a), Math.round(nf * 0.93)]; c.textAlign = 'center'; [n1, n2].forEach((v, k) => { const m = X(k) + cw / 2; c.fillStyle = '#FFFFFF'; c.fillText('took in ' + took[k], m, l1, cw + 4); c.fillStyle = G1; c.fillText('kept ' + v, m, l1 + 12, cw + 4); }); c.fillStyle = '#A9B6D3'; c.fillText('energy since dawn, in grains', x + w / 2, l1 + 26, w - 8); c.fillText('1 grain = 25 kJ on a square metre', x + w / 2, l1 + 39, w - 8);
    if (nar) { c.textAlign = 'left'; c.fillStyle = G1; c.beginPath(); c.arc(x + 24, l1 + 54, 3, 0, TAU); c.fill(); c.fillStyle = '#E7EDFB'; c.fillText('energy kept', x + 32, l1 + 54); c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(x + 128, l1 + 49); c.lineTo(x + 131, l1 + 59); c.lineTo(x + 125, l1 + 59); c.fill(); c.fillStyle = '#E7EDFB'; c.fillText('energy going back to the air', x + 137, l1 + 54, w - 142); } else { c.textAlign = 'left'; c.fillStyle = G1; c.beginPath(); c.arc(x + 18, l1 + 55, 3, 0, TAU); c.fill(); c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(x + 18, l1 + 64); c.lineTo(x + 21, l1 + 74); c.lineTo(x + 15, l1 + 74); c.fill(); c.fillStyle = '#E7EDFB'; c.fillText('energy kept', x + 28, l1 + 55); c.fillText('energy going back to the air', x + 28, l1 + 69, w - 34); } if (nar) { if (nf > 1 && n2 < 1) { c.textAlign = 'center'; c.fillStyle = '#9CCBFF'; c.fillText('the sea still gives back more than it takes in', x + w / 2, l1 + 68, w - 8); } } c.restore();
  }
  /* the scene's light comes from the drawn sun; at night a little moonlight is left */
  function sc_sun(K, h, day) { const s = K.sc.sun, c = s.target.position, a = Math.PI * (clamp(h, 6, 18) - 6) / 12, sp = [0, 0, Math.sin(a)]; s.position.set(c.x - 3.3 * Math.cos(a), c.y - 0.9, c.z + 3.2 * Math.sin(a) + 1.0); s.intensity = 0.35 + 2.7 * day; s.color.set('#FFB070').lerp(new K.T.Color('#FFF4E4'), clamp(sp[2] * 1.6, 0, 1)); }

  function drawStage(S, g) { sync(S); ({ material: drawMaterial, mass: drawMass, plan: drawPlan, collect: drawCollect, analyze: drawAnalyze, explain: drawExplain })[S.p.setup](S, g); }

  /* how far along the line a → b (two points of the bench) the pointer is */
  function along(S, e, a, b) { const G = window.GL3, p = G.at(S, a), q = G.at(S, b), dx = q.x - p.x, dy = q.y - p.y; return ((e.x - p.x) * dx + (e.y - p.y) * dy) / Math.max(1e-6, dx * dx + dy * dy); }
  function onDrag(S, e) {
    const p = S.p, st = (v, q, a, b) => clamp(Math.round(v / q) * q, a, b), C0 = [0.1692, -0.165];
    if (e.id === 'energy' && e.phase === 'move') { const w = 0.36, f = along(S, e, [w * -0.035, -0.232, 0.045], [w * 0.455, -0.232, 0.045]); p.E = st(f * 12, 0.5, 2, 12); sync(S); void C0; }
    if (e.id === 'level' && e.phase === 'move') { const f = along(S, e, [MX + MR * 0.82, -MR * 0.62, 0.006], [MX + MR * 0.82, -MR * 0.62, mLevel(p.liq, 0.8)]), m = +st(f * 0.8, 0.05, 0.2, 0.8).toFixed(2); if (m !== p.mB) { p.mB = m; setup(S); } }
    if (e.id === 'bLevel' && e.phase === 'move') { const a = [PX + PR * 0.86, -PR * 0.52, 0.006], b = a.slice(); b[2] = 0.006 + 0.6 / MATS[p.bMat].rho / (Math.PI * PR * PR * 0.965); const m = +st(along(S, e, a, b) * 0.6, 0.05, 0.2, 0.6).toFixed(2); if (m !== p.bM) { p.bM = m; setup(S); } }
    if (e.id === 'bDial') { if (e.phase === 'start') S.pull = 0; if (e.phase === 'move') { S.pull += e.dx - e.dy; while (Math.abs(S.pull) >= 9) { const n = S.pull > 0 ? 1 : -1; S.pull -= 9 * n; const P = clamp(p.bP + 5 * n, 20, 80); if (P !== p.bP) { p.bP = P; setup(S); } } } }
    if (e.id === 'bCup') { if (e.phase === 'start') S.pull = 0; if (e.phase === 'move') S.pull += Math.abs(e.dx) + Math.abs(e.dy); if (e.phase === 'end' && S.pull < 12) { p.bCup = p.bCup === 'double' ? 'glass' : 'double'; setup(S); } }
    if (e.id === 'dig' || e.id === 'sink' || e.id === 'pin') { S.held = e.phase !== 'end'; if (e.phase === 'end') S.wait = 10; }
    if (e.id === 'pointer' || e.id === 'sun') S.held = e.phase !== 'end';                          // the clock waits while the student is taking a reading or moving the sun
    if (e.id === 'pin') { if (e.phase === 'start') S.pull = 0; if (e.phase === 'move') S.pull += Math.abs(e.dx) + Math.abs(e.dy); if (e.phase === 'end' && S.pull < 14) { const q = beachAt(beachOf(S), S.h); S.pins.push({ h: S.h, d: p.dp, T: q.at(p.dp / 100), ds: p.ds, sea: seaAt(beachOf(S), p, q, p.ds / 100) }); if (S.pins.length > 6) S.pins.shift(); } }
    // the pointer slides on its plate; let go beside the thermometer and it is only put back, nothing is written
    if (e.id === 'pointer') { const a = [CX + 0.006 + CTH.w / 2, -0.0062, cz(CTH.lo)], b = [CX + 0.006 + CTH.w / 2, -0.0062, cz(CTH.hi)], f = along(S, e, a, b); if (e.phase === 'start') { S.was = S.ptr; S.moved = false; S.away = false; } if (e.phase === 'move') { S.ptr = st(CTH.lo + (CTH.hi - CTH.lo) * f, 0.5, CTH.lo, CTH.hi); S.moved = true; const q = window.GL3.at(S, [CX + 0.006 + CTH.w / 2 + 0.012, 0, cz(S.ptr)]); S.away = Math.abs(e.x - q.x) > 90 || f < -0.06 || f > 1.06; } if (e.phase === 'end' && S.moved && p.who === 'you' && S.ts > 0) { S.moved = false; if (S.away) S.ptr = S.was; else { const L1 = S.book, l = L1[L1.length - 1]; if (S.ts - l.t < 5 && !l.x && L1.length > 1) l.T = S.ptr; else if (L1.length < 18) L1.push({ t: Math.round(S.ts), T: S.ptr }); } S.away = false; } }
    if (e.id === 'cross' || e.id === 'hand') { if (e.phase === 'start') S.pull = 0; if (e.phase === 'move') S.pull += Math.abs(e.dx) + Math.abs(e.dy); if (e.phase === 'end' && S.pull < 14) { if (e.id === 'cross') { const l = kept(S); if (l.length > 1) l[l.length - 1].x = true; } else if (p.hand && S.handed !== handSig(S)) S.handed = handSig(S); else { p.hand = !p.hand; S.handed = null; } } }
    // a quick pull moves the end of the ruler with the finger; a slow one moves it four times more finely
    if (e.id === 'r0' || e.id === 'r1') { S.end = e.phase === 'end' ? null : e.id; if (e.phase === 'start') S.fine = p[e.id]; if (e.phase === 'move') { const u = e.id === 'r0' ? 0 : FIT_T, a = window.GL3.at(S, S._ezAt(u, AX.T0)), b = window.GL3.at(S, S._ezAt(u, AX.T1)), deg = (AX.T1 - AX.T0) / Math.max(1, a.y - b.y); S.fine = clamp(S.fine - e.dy * deg * (Math.abs(e.dy) <= 2.5 ? 0.25 : 1), AX.T0, AX.T1); p[e.id] = +st(S.fine, 0.1, AX.T0, AX.T1).toFixed(1); } }
    if (e.id === 'sun' && e.phase === 'move') { const G = window.GL3; let b = 1e9, h = S.h; for (let q = 6; q <= 18; q += 1 / 6) { const z = G.at(S, sunPos(q)), d = Math.hypot(z.x - e.x, z.y - e.y); if (d < b) { b = d; h = q; } } S.h = h; }
    if (e.id === 'sink' && e.phase === 'move') p.ds = st(along(S, e, [0.70, -0.010, 0.67], [0.70, -0.010, -0.03]) * 70, 1, 0, 70);
    if (e.id === 'dig' && e.phase === 'move') { const z = landAt(-0.52, 0) + 0.69, f = along(S, e, [-0.52, -0.02, z], [-0.52, -0.02, z - 0.4]); p.dp = st(f * 40, 1, 0, 40); }
  }

  /* ============================================================
     PLOTS — a graph shows what has happened, never what will
     ============================================================ */
  const COL = { water: '#5FA8E8', oil: '#E8C450', alu: '#C9D0D8', iron: '#8E98A6', copper: '#E08A5B' }, AB = ['#5FA8E8', '#FF9E5E'];
  const f0 = v => v.toFixed(0), nice = v => { const s = [1, 2, 5, 10, 20, 25, 50].find(q => v / q <= 6) || 100; return Array.from({ length: Math.floor(v / s) + 1 }, (_, i) => i * s); };
  function wordsRow(c, x, y, w, lines, g) { lines.forEach(l => { c.font = (l.b ? '600 ' : '500 ') + (l.s || 11.5) + 'px "IBM Plex Sans",sans-serif'; c.fillStyle = l.c || g.theme['text-2']; y = kit().wrapText(c, l.t, x, y, w, (l.s || 11.5) + 3.5, l.n || 3) + (l.s || 11.5) + (l.gap == null ? 5 : l.gap); }); return y; }
  function plot1(S, g) {
    const p = S.p, K = kit(), T = g.theme; sync(S);
    if (p.setup === 'explain') {
      const B = beachOf(S), Kk = K.plotKey(g, [{ c: '#FF8A5A', label: 'sand surface' }].concat(p.dp ? [{ c: '#D8B06A', label: 'sand at your probe, ' + p.dp + ' cm' }] : [], [{ c: '#5FA8E8', label: 'sea' }])), rows = B.rows.filter(r => r.h <= S.h + 1e-6 && r.h >= 6 - 1e-6);
      const P = g.Plot({ xmin: 0, xmax: 24, ymin: 15, ymax: 60, pad: { t: Kk.t }, xlabel: 'hour of the day', ylabel: 'temperature (°C)', xticks: [0, 6, 12, 18, 24], xfmt: f0, yfmt: f0 }).frame();
      const q = beachAt(B, S.h); P.clip(() => { P.line(rows.map(r => [r.h, r.sand[0]]).concat([[S.h, q.at(0)]]), '#FF8A5A', 2.4); if (p.dp) P.line(rows.map(r => [r.h, r.sand[Math.min(50, p.dp)]]).concat([[S.h, q.at(p.dp / 100)]]), '#D8B06A', 2); P.line(rows.map(r => [r.h, r.sea]).concat([[S.h, q.sea]]), '#5FA8E8', 2.4); [[q.at(0), '#FF8A5A'], ...(p.dp ? [[q.at(p.dp / 100), '#D8B06A']] : []), [q.sea, '#5FA8E8']].forEach(([v, c]) => P.dot(S.h, v, 4, c)); S.pins.forEach(k => { P.vline(k.h, g.alpha('#FFE3A0', 0.35), [2, 3]); P.dot(k.h, k.T, 5, '#FFE3A0', '#05080F'); }); }); Kk.draw(P); return;
    }
    if (p.setup === 'analyze') {
      const L1 = canReads(S).filter(q => q.t >= STEADY && q.t <= S.ts + 1e-6), Kk = K.plotKey(g, [{ c: '#FFD36B', label: 'the ruler', dash: [4, 3] }, { c: '#FF8A7A', label: 'a reading: above or below it', dot: true }]), d = L1.map(q => [q.t / 60, q.T - (p.r0 + (p.r1 - p.r0) * q.t / FIT_T)]), m = Math.max(2, Math.ceil(Math.max(0, ...d.map(q => Math.abs(q[1]))) * 1.15));
      const P = g.Plot({ xmin: 0, xmax: 4, ymin: -m, ymax: m, pad: { t: Kk.t, l: 60 }, xlabel: 'time (minutes)', ylabel: '°C from the ruler', xticks: [0, 1, 2, 3, 4], xfmt: f0, yfmt: v => (v > 0 ? '+' : '') + v.toFixed(m < 4 ? 1 : 0) }).frame(); P.clip(() => { P.hline(0, '#FFD36B', [4, 3]); d.forEach(q => { P.line([[q[0], 0], q], g.alpha('#FF8A7A', 0.5), 1.2); P.dot(q[0], q[1], 3, '#FF8A7A'); }); }); Kk.draw(P); return;
    }
    if (p.setup === 'collect') {
      const end = S.ts >= COL_T, off = p.cOn * 60, ymax = Math.ceil((Math.max(...runOf(S).rows.map(r => r.Tp), ...kept(S).map(q => q.T)) + 3) / 5) * 5, Kk = K.plotKey(g, [{ c: '#FFB27A', label: p.who === 'you' ? 'your readings' : 'the logger’s readings', dot: true }].concat(end && p.who === 'you' ? [{ c: '#E8EEF8', label: 'what a logger saw', dash: [4, 3] }] : []));
      const P = g.Plot({ xmin: 0, xmax: 8, ymin: 15, ymax, pad: { t: Kk.t }, xlabel: 'time (minutes)', ylabel: 'temperature (°C)', xticks: [0, 1, 2, 3, 4, 5, 6, 7, 8], xfmt: f0, yfmt: f0 }).frame();
      P.clip(() => { P.area([[0, ymax], [Math.min(off, S.ts) / 60, ymax]], 15, g.alpha('#FF8A5A', 0.07)); if (end && p.who === 'you') P.line(runOf(S).rows.map(r => [r.t / 60, r.Tp]), '#E8EEF8', 1.3, [4, 3]); P.line(kept(S).map(q => [q.t / 60, q.T]), g.alpha('#FFB27A', 0.45), 1.4); kept(S).forEach(q => P.dot(q.t / 60, q.T, 4, '#FFB27A')); P.vline(S.ts / 60, g.alpha(T['text-2'], 0.5), [2, 3]); }); if (S.ts > 20) P.tag(0.1, ymax - (ymax - 15) * 0.06, 'heater on', T['text-3']); Kk.draw(P); return;
    }
    if (p.setup === 'material') {
      const E = Math.min(S.ts * PWR / 1000, p.E), Kk = K.plotKey(g, FIVE.map(k => ({ c: COL[k], label: MATS[k].name.replace('sunflower ', '') }))), P = g.Plot({ xmin: 0, xmax: 12, ymin: 10, ymax: 100, pad: { t: Kk.t }, xlabel: 'energy given to each cup (kJ)', ylabel: 'temperature (°C)', xticks: [0, 2, 4, 6, 8, 10, 12], xfmt: f0, yfmt: f0 }).frame();
      P.clip(() => FIVE.forEach(k => { const rows = runOf(S, k).rows.filter(r => r.t <= Math.min(S.ts, tOnOf(p)) + 1e-6), r = rows[rows.length - 1]; P.line(rows.map(r1 => [r1.E / 1000, r1.Tp]), COL[k], 2.2); P.dot(E, r.Tp, 3.6, COL[k]); })); Kk.draw(P); return;
    }
    const lab = p.setup === 'mass' ? [g0(p.mA), g0(p.mB)] : [MATS[A0.mat].name + ', ' + g0(A0.m), MATS[p.bMat].name + ', ' + g0(p.bM)], tm = tEndOf(p) / 60, ymax = Math.ceil((Math.max(...['A', 'B'].map(k => Math.max(...runOf(S, k).rows.map(r => r.Tp)))) + 3) / 5) * 5;
    const Kk = K.plotKey(g, ['A', 'B'].map((k, i) => ({ c: AB[i], label: k + ': ' + lab[i] }))), P = g.Plot({ xmin: 0, xmax: tm, ymin: 15, ymax, pad: { t: Kk.t }, xlabel: 'time (minutes)', ylabel: 'temperature (°C)', xticks: nice(tm), xfmt: f0, yfmt: f0 }).frame();
    P.clip(() => ['A', 'B'].forEach((k, i) => { const rows = runOf(S, k).rows.filter(r => r.t <= S.ts + 1e-6), r = rows[rows.length - 1]; P.line(rows.map(q => [q.t / 60, q.Tp]), AB[i], 2.4); P.dot(r.t / 60, r.Tp, 4, AB[i]); })); Kk.draw(P);
  }
  /* the metals' atoms in the same tiny piece, as counted on the cards: the "why" of the first experiment */
  const METALS = ['alu', 'iron', 'copper'];
  function plot2(S, g) {
    const p = S.p, K = kit(), T = g.theme, c = g.ctx; c.clearRect(0, 0, g.w, g.h);
    if (p.setup === 'explain') {
      const J = judge(S), w = g.w - 28, pin = S.pins.map(k => hour(k.h) + ', ' + (k.d ? k.d + ' cm down' : 'surface') + ' ' + k.T.toFixed(1) + ', sea ' + k.ds + ' cm down ' + k.sea.toFixed(1)).join(' · '); c.save(); c.textAlign = 'left'; c.textBaseline = 'top'; let y = 10;
      [['Claim', CLAIMS[p.claim]], ['Evidence', EVIDS[p.evid]], ['Reasoning', WHYS[p.why]]].forEach(([n, t]) => { y = wordsRow(c, 14, y, w, [{ t: n, b: 1, s: 14, c: T.accent, gap: 2 }, { t, s: 15, c: T.text, n: 3, gap: 9 }], g); });
      if (pin) y = wordsRow(c, 14, y, w, [{ t: 'Pinned (°C): ' + pin, s: 13.5, n: 4, gap: 8 }], g);
      wordsRow(c, 14, y, w, [{ t: (J.line ? J.line + '. ' : '') + J.text, b: 1, s: 15, c: J.ok == null ? T['text-2'] : J.ok ? '#9FE0A8' : '#FFB0A8', n: 6 }], g); c.restore(); return;
    }
    if (p.setup === 'plan') {
      const told = S.ts >= PLAN_T, D = differ(p), rows = Object.keys(VARS), x0 = 12, w = g.w - 24, cw = [w * 0.44, w * 0.20, w * 0.22, w * 0.14], rh = Math.min(30, (g.h - 40) / 6.6); c.save(); c.textBaseline = 'middle'; let y = 8 + rh / 2; c.font = '600 12.5px "IBM Plex Sans",sans-serif'; c.fillStyle = T.accent; ['What a scientist checks', 'A', 'B', 'same?'].forEach((t, i) => { c.textAlign = i ? 'center' : 'left'; c.fillText(t, x0 + cw.slice(0, i).reduce((a, b) => a + b, 0) + (i ? cw[i] / 2 : 0), y, cw[i] - 4); });
      rows.forEach((k, r) => { y += rh; const df = D.includes(k), ask = k === p.quest; if (ask) { c.fillStyle = g.alpha(T.accent, 0.10); c.fillRect(x0 - 4, y - rh / 2, w + 8, rh); } c.strokeStyle = g.alpha(T['text-3'], 0.3); c.beginPath(); c.moveTo(x0, y - rh / 2); c.lineTo(x0 + w, y - rh / 2); c.stroke(); c.font = (ask ? '600' : '500') + ' 12.5px "IBM Plex Sans",sans-serif'; [Cap(VARS[k].name), VARS[k].fmt(aVal(k)), VARS[k].fmt(p[VARS[k].b]), told ? (df ? 'differs' : 'same') : '?'].forEach((t, i) => { c.textAlign = i ? 'center' : 'left'; c.fillStyle = i === 3 && told ? (df === ask ? '#9FE0A8' : '#FFB0A8') : T.text; c.fillText(t, x0 + cw.slice(0, i).reduce((a, b) => a + b, 0) + (i ? cw[i] / 2 : 0), y, cw[i] - 4); }); });
      y += rh; c.font = '500 12px "IBM Plex Sans",sans-serif'; c.textAlign = 'left'; c.fillStyle = T['text-2']; c.fillText('The shaded row is the one your question asks about: it, and only it, should differ.', x0, y, w); c.restore(); return;
    }
    if (p.setup === 'mass') {
      const pts = S.tried.slice().sort((a, b) => a.m - b.m), ymax = Math.max(10, Math.ceil(Math.max(0, ...pts.map(q => q.rise)) / 5) * 5 + 5), P = g.Plot({ xmin: 0, xmax: 900, ymin: 0, ymax, pad: { t: 16 }, xlabel: 'grams in the cup', ylabel: 'warmed by (°C)', xticks: [0, 200, 400, 600, 800], xfmt: f0, yfmt: f0 }).frame();
      P.clip(() => { if (pts.length > 1) P.line(pts.map(q => [q.m * 1000, q.rise]), g.alpha('#FFD36B', 0.45), 1.5); pts.forEach(q => P.dot(q.m * 1000, q.rise, 5, '#FFD36B', '#05080F')); }); P.tag(450, ymax * 0.93, !pts.length ? 'each amount you test becomes a point' : pts.length < 4 ? 'pull the level and run again: ' + pts.length + ' amounts tested' : 'twice the mass, about half the warming', T['text-3'], 'center'); return;
    }
    if (p.setup === 'collect') {
      const R = runOf(S), e = kept(S).slice(1).map(q => [q.t / 60, q.T - rowAt(R.rows, q.t).Tp]), m = Math.max(1, Math.ceil(Math.max(0, ...e.map(q => Math.abs(q[1]))) * 1.2)), P = g.Plot({ xmin: 0, xmax: 8, ymin: -m, ymax: m, pad: { t: 16, l: 60 }, xlabel: 'time (minutes)', ylabel: 'too low / too high (°C)', xticks: [0, 1, 2, 3, 4, 5, 6, 7, 8], xfmt: f0, yfmt: v => (v > 0 ? '+' : '') + v.toFixed(m < 3 ? 1 : 0) }).frame();
      P.clip(() => { P.area([[0, 0.5], [8, 0.5]], -0.5, g.alpha('#9FE0A8', 0.12)); P.hline(0, '#9FE0A8', [4, 3]); e.forEach(q => { P.line([[q[0], 0], q], g.alpha('#FFB27A', 0.5), 1.2); P.dot(q[0], q[1], 4, '#FFB27A'); }); }); P.tag(4, m * 0.88, e.length ? 'green band: read to within half a degree' : 'each reading you take is checked here', T['text-3'], 'center'); return;
    }
    if (p.setup === 'analyze') {
      const KN = known(p), sl = rulerSlope(p), P = g.Plot({ xmin: -0.6, xmax: 4.6, ymin: 0, ymax: Math.max(15, ...KN.map(q => q.slope * 1.25)), pad: { t: 16 }, xlabel: g0(p.aM) + ' of a known material, same heater', ylabel: '°C each minute', xticks: [0, 1, 2, 3, 4], xfmt: v => (['water', 'oil', 'aluminium', 'iron', 'copper'])[v] || '', yfmt: f0 }).frame();
      P.clip(() => { KN.forEach((q, i) => P.area([[i - 0.32, q.slope], [i + 0.32, q.slope]], 0, g.alpha(COL[q.k], 0.75))); P.hline(sl, '#FFD36B', [5, 3]); }); KN.forEach((q, i) => P.tag(i, 0.55, q.slope.toFixed(1), '#05080F', 'center')); P.tag(-0.5, P.cfg.ymax * 0.93, 'dashed: your line, ' + sl.toFixed(1), '#FFD36B'); return;
    }
    const E = Math.min(S.ts * PWR, p.E * 1000), P = g.Plot({ xmin: 0, xmax: 110, ymin: 0, ymax: 1.2, pad: { t: 16, l: 56 }, xlabel: 'atoms in the same tiny piece of each metal', ylabel: 'J to warm 1 g by 1 °C', xticks: [0, 20, 40, 60, 80, 100], xfmt: f0, yfmt: v => v.toFixed(1) }).frame();
    P.clip(() => { P.line([[0, 0], [110, 110 * 24.94 / TINY]], g.alpha('#E8EEF8', 0.45), 1.2, [4, 3]); if (E > 1500) METALS.forEach(k => { const r = now(S, k), q = (r.E - r.lost - (r.Th - 20) * HEATER.C - (r.T - 20) * CUPS.double.C) / (r.T - 20) / (p.m * 1000); P.dot(ATOMS[k].n, q, 6, COL[k], '#05080F'); P.tag(ATOMS[k].n + (k === 'alu' ? 6 : 3), q + (k === 'copper' ? -0.07 : k === 'iron' ? 0.03 : -0.11), MATS[k].name + ' ' + q.toFixed(2), T.text, k === 'alu' ? 'right' : 'left'); }); });
    P.tag(3, 1.12, E > 1500 ? (g.w < 460 ? 'metals: more atoms, more energy' : 'metals: more atoms to shake, more energy for each degree') : 'the points appear once the cups have warmed', T['text-3']); if (E > 1500) P.tag(3, 1.02, g.w < 460 ? 'water 4.2: its molecules cling too' : 'water needs 4.2: its molecules also cling to each other', T['text-3']); if (E > 1500) P.tag(3, 0.92, g.w < 460 ? 'oil 2.0: its long chains bend too' : 'oil needs 2.0: its long chains bend and twist as well', T['text-3']);
  }

  /* ============================================================
     AN EXPLANATION — claim, evidence and reasoning, judged together against this beach, and only when handed in
     ============================================================ */
  const CLAIMS = { none: 'Choose a claim', depth: 'The sand keeps its energy in a thin top layer; the water spreads its share through all the depth that is stirred', needs: 'What they are made of matters: even an equal mass of water would warm less than the sand', takes: 'The sand takes in more of the sunshine than the sea does', conduct: 'Sand carries the heat down better than the sea does' };
  const EVIDS = { none: 'Choose evidence', pins: 'My pinned readings of the sand and the water, at the top and deeper', table: 'A data table: joules to warm 1 kg by 1 °C. Water 4186, damp sand 1300, dry sand 830', cups: 'The five cups: with the same energy, water warmed least', light: 'A light meter: how much sunshine each one takes in' };
  const WHYS = { none: 'Choose the reasoning', less: 'Energy kept in less matter makes a bigger change', kind: 'The same energy changes some materials more than others', more: 'Whatever takes in more energy must get hotter' };
  const FITS = { depth: ['pins', 'less'], needs: ['table', 'kind'] }, ABOUT = { pins: 'how deep the heat goes', table: 'how much energy a material needs', cups: 'how much energy a material needs', light: 'how much sunshine goes in' };
  /* Pins that show it, compared at about one hour in the warm part of the day: the sand near its surface and deep down, clearly different;
     the water near the top and deeper, but still inside the stirred layer, the same. Says what is missing first. */
  function pinState(S) {
    const L1 = S.pins.filter(k => k.h >= 10 && k.h <= 17), top = L1.filter(k => k.d <= 3), deep = L1.filter(k => k.d >= 15), up = L1.filter(k => k.ds <= 10), low = L1.filter(k => k.ds >= 15), inn = low.filter(k => k.ds / 100 <= S.p.mix - 0.06), near = (a, b) => Math.abs(a.h - b.h) <= 1.5;
    if (!top.length || !deep.length) return 'missing'; if (!up.length || !low.length) return 'nosea'; if (!inn.length) return 'below';
    const sand = [].concat(...top.map(a => deep.filter(b => near(a, b)).map(b => a.T - b.T))), sea = [].concat(...up.map(a => inn.filter(b => near(a, b)).map(b => Math.abs(a.sea - b.sea))));
    return !sand.length || !sea.some(v => v <= 0.5) ? 'hours' : Math.max(...sand) > 3 ? 'good' : 'alike';
  }
  const handSig = S => { const p = S.p; return [p.claim, p.evid, p.why, S.pins.length, p.sand, p.mix].join(); };
  function judge(S) {
    const p = S.p, no = (line, text) => ({ ok: false, line, text }); if (!p.hand) { S.handed = null; return { ok: null, line: '', text: 'Choose all three, then hand it in. It is judged as a whole.' }; }
    if (S.handed == null) S.handed = handSig(S); if (S.handed !== handSig(S)) return { ok: null, line: 'You have changed your explanation', text: 'Tap the clipboard to hand in the new one.' };
    if (p.claim === 'none' || p.evid === 'none' || p.why === 'none') return no('Not yet: an explanation has three parts', 'Choose a claim, the evidence for it and the reasoning.');
    const B = beachOf(S), sw = d => swing(B.rows.map(r => r.sand[d])), sea = swing(B.rows.map(r => r.sea)), D = SANDS[p.sand], times = sw(0) / sea, litre = 1025 * 3990 / (D.rho * D.c), dd = dayDepth(p.sand);
    if (p.claim === 'takes') return no('The claim fails: the sea takes in more sunshine', 'The light meter says the sea takes in 93 % of it and this sand ' + (D.a * 100).toFixed(0) + ' %.');
    if (p.claim === 'conduct') return no('The claim fails: deep sand hardly warmed', 'Over the day the sand 30 cm down changed by only ' + sw(30).toFixed(1) + ' °C. Waves carry the sea’s share down through all ' + mixWords(p) + '.');
    const [ev, wy] = FITS[p.claim]; if (p.claim === 'needs' && p.evid === 'cups') return no('Not yet: there was no sand in the five cups', 'They say a lot about water and nothing about sand.');
    if (p.evid !== ev) return no('Not yet: the evidence does not test the claim', 'This evidence is about ' + ABOUT[p.evid] + '. Your claim is about ' + ABOUT[ev] + '.');
    if (ev === 'pins') { const s = pinState(S); if (s === 'missing') return no('Not yet: your pins do not show it', 'Between 10 am and 5 pm, pin one reading near the surface and one at least 15 cm down.'); if (s === 'nosea') return no('Not yet: you have not tested the deeper water', 'Your claim is about the water too. Pin the blue probe near the top, and again 15 cm or more down.'); if (s === 'hours') return no('Not yet: compare top and deep at the same hour', 'The clock waits after each pin. Or pull the sun back to the hour of your first pin.'); if (s === 'below') return no('Not yet: that pin is below the stirred water', 'What does it tell you? Now pin the blue probe deeper than 15 cm but inside the stirred water.'); if (s === 'alike') return no('Not yet: your two pins are too alike', 'At that hour the surface and the deep sand differ by less than 3 °C. Try nearer 1 pm.'); }
    if (p.why !== wy) return no('Not yet: the reasoning does not join them', 'Claim and evidence fit each other, but this reasoning does not say why one leads to the other.');
    if (p.claim === 'depth') return { ok: true, line: 'Your explanation holds together', text: 'The heat stays in the top ' + (dd * 100).toFixed(0) + ' cm of sand; the water is stirred ' + (p.mix / dd > 20 ? Math.round(p.mix / dd / 5) * 5 : Math.round(p.mix / dd)) + ' times deeper. ' + (times > 3 * litre ? 'The biggest reason here.' : 'Only part of the reason here.') };
    return { ok: true, line: 'Your explanation holds together', text: 'Per kilogram, water needs ' + (4186 / D.c).toFixed(0) + ' times the energy this sand does. ' + (times > 3 * litre ? 'But the sand changed ' + times.toFixed(0) + ' times as much: look for a bigger reason.' : 'In water this calm that is a large part of it.') };
  }

  /* ============================================================
     READOUTS, WORDS, EQUATION
     ============================================================ */
  function readouts(S) {
    const p = S.p; sync(S);
    if (p.setup === 'explain') { const q = beachAt(beachOf(S), S.h), J = judge(S); return [{ label: 'Time', value: hour(S.h), flag: 'accent' }, { label: 'Sand, ' + (p.dp ? p.dp + ' cm down' : 'surface'), value: q.at(p.dp / 100).toFixed(1), unit: '°C' }, { label: 'Sea, ' + p.ds + ' cm down', value: seaAt(beachOf(S), p, q, p.ds / 100).toFixed(1), unit: '°C' }, { label: 'Sunshine taken in', value: (SANDS[p.sand].a * 100).toFixed(0) + ' · 93', unit: '%', hint: 'sand · sea' }, { label: 'Readings pinned', value: String(S.pins.length), hint: 'explanation: ' + (J.ok == null ? 'not handed in' : J.ok ? 'holds together' : 'needs work'), flag: J.ok ? 'ok' : '' }]; }
    if (p.setup === 'material') return FIVE.map(k => ({ label: Cap(MATS[k].name), value: now(S, k).Tp.toFixed(1), unit: '°C', hint: 'up ' + (now(S, k).Tp - 20).toFixed(1) }));
    if (p.setup === 'mass' || p.setup === 'plan') { const a = now(S, 'A'), b = now(S, 'B'), tb = p.setup === 'plan' ? p.bT : 20, out = [{ label: 'Time', value: clock(S.ts), unit: 'min', flag: 'accent' }, { label: 'Cup A warmed by', value: (a.Tp - 20).toFixed(1), unit: '°C' }, { label: 'Cup B warmed by', value: (b.Tp - tb).toFixed(1), unit: '°C' }, { label: 'Energy to A · B', value: (a.E / 1000).toFixed(1) + ' · ' + (b.E / 1000).toFixed(1), unit: 'kJ' }]; if (p.setup === 'plan') { const d = differ(p); const told = S.ts >= PLAN_T; out.push({ label: 'Things that differ', value: told ? String(d.length) : '?', hint: told ? '' : 'you check', flag: told ? (verdict(p) === 'fair' ? 'ok' : 'warn') : '' }); } else out.push({ label: 'Amounts tested', value: String(S.tried.length) }); return out; }
    if (p.setup === 'collect') { const e = kept(S).slice(1).map(q => Math.abs(q.T - rowAt(runOf(S).rows, q.t).Tp)); return [{ label: 'Time', value: clock(S.ts), unit: 'min', flag: 'accent' }, { label: 'Readings written', value: String(kept(S).length - 1), hint: 'after the first, at 0:00' }, { label: 'Last reading', value: kept(S)[kept(S).length - 1].T.toFixed(1), unit: '°C', hint: 'at ' + clock(kept(S)[kept(S).length - 1].t) }, { label: 'Heater', value: S.ts > 0 && S.ts < p.cOn * 60 ? 'on' : 'off' }, { label: 'Usual reading error', value: e.length ? (e.reduce((a, b) => a + b, 0) / e.length).toFixed(1) : '–', unit: e.length ? '°C' : '' }]; }
    const m = rulerMiss(S), v = canReads(S).filter(q => q.t <= S.ts + 1e-6); return [{ label: 'Probe', value: v[v.length - 1].T.toFixed(1), unit: '°C', flag: 'accent' }, { label: 'Points on the graph', value: String(v.length) }, { label: 'Your line climbs', value: rulerSlope(p).toFixed(1), unit: '°C each minute' }, { label: 'Points miss it by', value: m > 90 ? '–' : m.toFixed(1), unit: m > 90 ? '' : '°C', hint: 'on average', flag: rulerFits(S) ? 'ok' : '' }];
  }
  const PLAIN = {
    material: 'The same energy does not mean the same temperature. Water needs about 11 times as much energy as copper to warm the same mass by one degree.',
    mass: 'The same energy shared by more matter warms it less. Twice the mass, about half the warming.',
    plan: 'A fair test changes one thing, the thing you are asking about, and keeps everything else the same.',
    collect: 'Good data: read at regular times, read at eye level, write the time and the temperature with their units, straight away.',
    analyze: 'A steeper line means the sample warms faster with the same heater, so it needs less energy for each degree.',
    explain: 'How much something warms depends on the energy it gets, how much matter shares it, and what the matter is. A good explanation makes a claim, gives evidence for that claim, and says how the one leads to the other.'
  };
  function equation(S) { const E = L.E, eq = ' ' + E.op('=') + ' ';
    if (S.p.setup === 'analyze') return 'steepness of the line' + eq + E.frac('heater’s power', E.v('m') + ' × ' + E.v('c')); if (S.p.setup === 'plan' || S.p.setup === 'collect') return 'warming' + eq + E.frac('energy given', E.v('m') + ' × ' + E.v('c')); return 'warming' + eq + E.frac('energy given', 'mass × specific heat') + eq + E.frac(E.v('Q'), E.v('m') + E.v('c')); }
  const NOTE0 = 'The specific heat, c, is the energy that warms 1 kg by 1 °C: water 4186 J, sunflower oil 1970, aluminium 897, iron 450, copper 385.';
  const EQ_NOTE = {
    material: NOTE0 + ' Why so different? In a metal, each atom takes about the same share of energy to shake a little harder. Copper’s atoms are heavy, so 500 g has fewer of them than 500 g of aluminium, and each gets a bigger share. Liquids are different: water’s molecules also cling to each other, and loosening them takes a lot of extra energy. Oil’s long chains bend and twist, which takes energy too (each ball in the picture is one link of a chain).',
    mass: NOTE0 + ' The grains count only the energy the heaters added. Water at 20 °C already holds a great deal. The cup and the heater need a little energy too, so half the mass warms slightly less than twice as much.',
    plan: 'Cup A is never touched, so it is the control. If two things differ and the result changes, either could be the reason, or both.',
    collect: 'Why does the column keep climbing after switch-off? The heater’s steel is still hotter than the water, and the thermometer needs about 7 s to catch up.',
    analyze: NOTE0 + ' The readings jump about by a few tenths of a degree. A line through all of them is a better witness than any one point.',
    explain: NOTE0 + ' Dry sand needs about 830 J, five times less than water. (A bucket of sand is heavier than a bucket of water, so bucket for bucket it is about three times less.) Sand also passes energy down very slowly, so what it keeps stays in the top few centimetres. That skin gets so hot that it gives most of the day’s energy straight back to the air and the sky. Waves stir the sea’s share through metres of water. The sea gives energy back all day and all night, mostly as water evaporates.'
  };

  /* what each set-up asks before it runs */
  const low = o => o;
  const PREDICT = {
    material: { ask: S => 'Each cup holds ' + g0(S.p.m) + ' and gets exactly the same energy. Which will be hottest?', options: low([{ v: 'copper', label: 'Copper' }, { v: 'alu', label: 'Aluminium' }, { v: 'water', label: 'Water' }, { v: 'same', label: 'All the same' }]),
      answer: S => FIVE.reduce((a, b) => riseOf(runOf(S, b)) > riseOf(runOf(S, a)) ? b : a), done: S => S.ts >= tOnOf(S.p), why: 'Copper needs the least energy for each degree, water the most. Look at the atoms inside, or push the red slide to send more energy.' },
    mass: { ask: S => 'Cup A holds ' + g0(S.p.mA) + ', cup B ' + g0(S.p.mB) + '. Both get the same energy. How much will B warm?', options: low([{ v: 'less', label: 'Less than A' }, { v: 'same', label: 'The same as A' }, { v: 'more', label: 'More than A' }]),
      answer: S => { const a = riseOf(runOf(S, 'A')), b = riseOf(runOf(S, 'B')); return Math.abs(a - b) < 0.15 ? 'same' : a > b ? 'less' : 'more'; }, done: S => S.ts >= tOnOf(S.p), why: S => S.p.mA === S.p.mB ? 'Equal amounts share the energy equally. Now pull B’s level and try again.' : 'The same number of grains is spread through a different amount of ' + (S.p.liq === 'oil' ? 'oil' : 'water') + ': crowded grains, warmer cup.' },
    plan: { ask: S => QUEST[S.p.quest] + ' A is 300 g of water, 50 W, from 20 °C, in a double cup. B is ' + g0(S.p.bM) + ' of ' + MATS[S.p.bMat].name + ', ' + S.p.bP + ' W, from ' + S.p.bT + ' °C, in ' + (S.p.bCup === 'double' ? 'a double cup' : 'an open beaker') + '. What will this test tell you?', about: S => ['bMat', 'bM', 'bP', 'bT', 'bCup'].map(k => S.p[k]).join(), options: low([{ v: 'fair', label: 'A clear answer' }, { v: 'mixed', label: 'Nothing sure: too many differences' }, { v: 'other', label: 'The answer to another question' }, { v: 'none', label: 'Nothing: A and B are the same' }]),
      answer: S => verdict(S.p), done: S => S.ts >= PLAN_T, why: S => ({ fair: 'One difference, one reason.', mixed: 'Mend it: make B match A in everything but the thing you are asking about, then run it again.', other: 'The one thing that differs is not the thing you asked about.', none: 'Make one difference: the thing you are asking about.' })[verdict(S.p)] },
    collect: { ask: S => 'A ' + S.p.cP + ' W heater warms ' + g0(S.p.cM) + ' of ' + MATS[S.p.cMat].name + ' and goes off after ' + S.p.cOn + (S.p.cOn > 1 ? ' minutes' : ' minute') + '. What will the red column do in the next half minute?', options: low([{ v: 'drop', label: 'Start to fall at once' }, { v: 'climb', label: 'Climb a little more' }, { v: 'stop', label: 'Stop exactly where it is' }]),
      answer: S => { const R = runOf(S).rows, t = S.p.cOn * 60, a = rowAt(R, t).Tp, b = Math.max(...R.filter(r => r.t >= t && r.t <= t + 30).map(r => r.Tp)); return b - a > 0.12 ? 'climb' : rowAt(R, t + 30).Tp < a - 0.12 ? 'drop' : 'stop'; }, now: S => S.p.who === 'you' ? 'Slide the gold ring to the top of the red column every minute, and let go to write it down.' : 'Watch the table fill.', done: S => S.ts >= S.p.cOn * 60 + 40, why: 'The heater’s steel is still hotter than the liquid, and the thermometer is a few seconds behind.' },
    analyze: { ask: S => 'Can ' + S.p.can + ' holds ' + g0(S.p.aM) + ' of one of these. Which is your guess before you have any data?', options: low([{ v: 'water', label: 'Water' }, { v: 'oil', label: 'Sunflower oil' }, { v: 'alu', label: 'Aluminium' }, { v: 'iron', label: 'Iron' }, { v: 'copper', label: 'Copper' }]), about: S => S.p.can + S.p.aM,
      answer: S => CANS[S.p.can], now: 'When the points are in, lay the ruler’s red edge through them and compare its steepness with the known materials.', done: rulerFits, why: S => 'Your line climbs ' + rulerSlope(S.p).toFixed(1) + ' °C each minute; ' + g0(S.p.aM) + ' of ' + MATS[CANS[S.p.can]].name + ' climbs ' + known(S.p).find(q => q.k === CANS[S.p.can]).slope.toFixed(1) + '. A guess needs data.' },
    explain: { ask: S => (S.p.sand === 'dry' ? 'Dry' : 'Damp') + ' sand, and water stirred ' + S.p.mix + ' m deep. From dawn to mid-afternoon, how much will the water warm, compared with the surface of the sand?', options: low([{ v: 'same', label: 'About as much' }, { v: 'half', label: 'Clearly less' }, { v: 'none', label: 'Hardly at all' }]), about: S => [S.p.S, S.p.mix, S.p.sand].join(),
      answer: S => { const B = beachOf(S), r = swing(B.rows.map(q => q.sea)) / swing(B.rows.map(q => q.sand[0])); return r < 0.1 ? 'none' : r < 0.7 ? 'half' : 'same'; }, now: 'Measure as the day goes on. At 3 pm the lab checks your prediction; you may pull the sun there.', done: S => S.h >= 15 && S.ta > 0.5, why: 'Now find out why. Pin readings of the sand and the water, at the top and deeper, then hand in an explanation.' }
  };

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const kg = v => (v * 1000).toFixed(0) + ' g', matOpts = ks => ks.map(k => ({ value: k, label: Cap(MATS[k].name) })), cupOpts = [{ value: 'double', label: 'Double cup with a lid' }, { value: 'glass', label: 'Open glass beaker' }], pick = o => Object.keys(o).map(k => ({ value: k, label: o[k] }));
  L.register({
    id: 'g6c-specific-heat',
    grade: 6, unit: '6C', topics: ['C4'],
    subject: 'physics',
    chapter: 'Energy, Heat and Thermal Systems',
    name: 'The Specific Heat Investigation — Planning, Data and Explanation',
    exams: ['NGSS MS-PS3-4', 'NGSS SEP 3 · planning investigations', 'NGSS SEP 4 · analysing data', 'CAST'],
    weight: 'Investigation',
    is3D: true,
    autoplay: true,
    stageHint: S => 'Drag to turn · scroll to zoom · ' + ({ material: 'gold ring: push the slide, send more energy', mass: 'gold ring: pull B’s level up or down', plan: 'gold rings: B’s level, dial and cup', collect: S.p.who === 'you' ? 'gold ring: slide it, let go to write' : 'choose “You, by eye” to read it yourself', analyze: 'gold rings: lay the ruler on the points', explain: 'gold rings: sun, probes, pin' })[S.p.setup],
    predict: PREDICT,
    plain: S => PLAIN[S.p.setup],
    lede: 'Five materials, the <b>same energy</b>: will five thermometers agree? Find out, then do what scientists do next: change the mass, mend a <b>spoiled test</b>, read and record by eye, name what is in a <b>sealed can</b> from the steepness of a line, ' +
      'and use it all to explain a beach, <b>cut open</b> from dawn to dusk, with a probe in the sand and another in the sea.',
    params: preset({}),
    presets: [
      { name: 'Five materials, the same energy', params: preset({}) },
      { name: 'Look at the atoms inside', params: preset({ look: 'atoms' }) },
      { name: 'More energy, less in each cup', params: preset({ m: 0.4, E: 12 }) },
      { name: '300 g against 600 g of water', params: preset({ setup: 'mass' }) },
      { name: '200 g against 800 g of oil', params: preset({ setup: 'mass', liq: 'oil', mA: 0.2, mB: 0.8 }) },
      { name: 'The test somebody left on the bench', params: preset({ setup: 'plan' }) },
      { name: 'Water against oil, 300 g and 50 W each', params: preset({ setup: 'plan', bM: 0.3, bP: 50 }) },
      { name: '300 g of water against 600 g', params: preset({ setup: 'plan', quest: 'mass', bMat: 'water', bM: 0.6, bP: 50 }) },
      { name: 'Read it yourself', params: preset({ setup: 'collect' }) },
      { name: 'Let a data logger read it', params: preset({ setup: 'collect', who: 'logger' }) },
      { name: 'Sealed can X', params: preset({ setup: 'analyze' }) },
      { name: 'Sealed can Z, ruler in place', params: preset({ setup: 'analyze', can: 'Z', r0: 19.5, r1: 62.5 }) },
      { name: 'A day at the beach', params: preset({ setup: 'explain' }) },
      { name: 'Mid-afternoon, the probe 10 cm down', params: preset({ setup: 'explain', hr: 13, dp: 10 }) },
      { name: 'A calm day: water stirred only half a metre', params: preset({ setup: 'explain', mix: 0.5 }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, options: SETUPS }] },
      { group: 'The five cups', when: is('material'), items: [
        { key: 'E', label: 'Energy for each cup', min: 2, max: 12, step: 0.5, unit: 'kJ', fmt: v => v.toFixed(1), restructure: false },
        { key: 'm', label: 'Mass in each cup', min: 0.3, max: 0.6, step: 0.05, fmt: kg, restructure: true },
        { key: 'look', type: 'select', label: 'Look at', display: true, options: [{ value: 'eye', label: 'The samples' }, { value: 'atoms', label: 'The atoms inside' }] }] },
      { group: 'The two cups', when: is('mass'), items: [
        { key: 'mB', label: 'In cup B', min: 0.2, max: 0.8, step: 0.05, fmt: kg, restructure: true },
        { key: 'mA', label: 'In cup A', min: 0.2, max: 0.8, step: 0.05, fmt: kg, restructure: true },
        { key: 'liq', type: 'select', label: 'Liquid', restructure: true, options: matOpts(['water', 'oil']) },
        { key: 'Em', label: 'Energy for each cup', min: 4, max: 14, step: 1, unit: 'kJ', fmt: f0, restructure: true }] },
      { group: 'Your question', when: is('plan'), items: [{ key: 'quest', type: 'select', label: 'You want to know', restructure: true, options: pick(QUEST) }] },
      { group: 'Cup B (cup A: 300 g of water, 50 W, 20 °C, double cup)', when: is('plan'), items: [
        { key: 'bMat', type: 'select', label: 'Liquid', restructure: true, options: matOpts(['water', 'oil']) },
        { key: 'bM', label: 'Mass', min: 0.2, max: 0.6, step: 0.05, fmt: kg, restructure: true },
        { key: 'bP', label: 'Heater', min: 20, max: 80, step: 5, unit: 'W', fmt: f0, restructure: true },
        { key: 'bT', label: 'Starts at', min: 15, max: 35, step: 1, unit: '°C', fmt: f0, restructure: true },
        { key: 'bCup', type: 'select', label: 'Held in', restructure: true, options: cupOpts }] },
      { group: 'Taking readings', when: is('collect'), items: [
        { key: 'who', type: 'select', label: 'Who reads', restructure: true, options: [{ value: 'you', label: 'You, by eye' }, { value: 'logger', label: 'A data logger' }] },
        { key: 'every', label: 'Logger reads every', min: 30, max: 120, step: 10, unit: 's', fmt: f0, restructure: true, when: S => S.p.who === 'logger' }] },
      { group: 'The sample and heater', when: is('collect'), items: [
        { key: 'cMat', type: 'select', label: 'Liquid', restructure: true, options: matOpts(['water', 'oil']) },
        { key: 'cM', label: 'Mass', min: 0.2, max: 0.6, step: 0.05, fmt: kg, restructure: true },
        { key: 'cP', label: 'Heater', min: 40, max: 100, step: 10, unit: 'W', fmt: f0, restructure: true },
        { key: 'cOn', label: 'Heater on for', min: 1, max: 4, step: 1, unit: 'min', fmt: f0, restructure: true }] },
      { group: 'The can', when: is('analyze'), items: [
        { key: 'can', type: 'select', label: 'Which can', restructure: true, options: ['X', 'Y', 'Z'].map(k => ({ value: k, label: 'Can ' + k })) },
        { key: 'aM', label: 'Mass inside', min: 0.4, max: 0.8, step: 0.1, fmt: kg, restructure: true }] },
      { group: 'The ruler', when: is('analyze'), items: [
        { key: 'r0', label: 'Left end, at 0 minutes', min: 15, max: 75, step: 0.1, unit: '°C', fmt: v => v.toFixed(1), restructure: false },
        { key: 'r1', label: 'Right end, at 4 minutes', min: 15, max: 75, step: 0.1, unit: '°C', fmt: v => v.toFixed(1), restructure: false }] },
      { group: 'The day', when: is('explain'), items: [
        { key: 'hr', label: 'Start the clock at', min: 6, max: 18, step: 0.5, fmt: hour, restructure: true },
        { key: 'S', label: 'Midday sunshine', min: 300, max: 1100, step: 50, unit: 'W/m²', fmt: f0, restructure: true }] },
      { group: 'The beach', when: is('explain'), items: [
        { key: 'dp', label: 'Red probe, down in the sand', min: 0, max: 40, step: 1, unit: 'cm', fmt: f0, restructure: false },
        { key: 'ds', label: 'Blue probe, down in the sea', min: 0, max: 70, step: 1, unit: 'cm', fmt: f0, restructure: false },
        { key: 'sand', type: 'select', label: 'Sand', restructure: true, options: [{ value: 'dry', label: 'Dry' }, { value: 'wet', label: 'Damp' }] },
        { key: 'mix', label: 'Waves stir the sea to', min: 0.5, max: 10, step: 0.5, unit: 'm', fmt: v => v.toFixed(1), restructure: true }] },
      { group: 'Build your explanation', when: is('explain'), items: [
        { key: 'claim', type: 'select', label: 'Claim', restructure: false, options: pick(CLAIMS) },
        { key: 'evid', type: 'select', label: 'Evidence', restructure: false, options: pick(EVIDS) },
        { key: 'why', type: 'select', label: 'Reasoning', restructure: false, options: pick(WHYS) },
        { key: 'hand', type: 'toggle', label: 'Hand it in (the answer is on the stage)', restructure: false }] }
    ],
    setup,
    step,
    drawStage, onDrag, bloom: false,
    onPointer(S, x, y, down, type) { if (type === 'pointerdown' && window.KITMS) window.KITMS.chipHit(S, x, y); },
    plots: [
      { title: S => ({ material: 'Temperature against the energy given', mass: 'Both cups, minute by minute', plan: 'Both cups, minute by minute', collect: 'Your table, drawn as a graph', analyze: 'How far each reading lies from your ruler', explain: 'The day so far' })[S.p.setup], draw(S, g) { plot1(S, g); } },
      { title: S => ({ material: 'Why: how many atoms share the energy', mass: 'Every amount you have tested', plan: 'Is it fair?', collect: 'How good was each reading?', analyze: 'The same test on known materials', explain: 'Your explanation, checked' })[S.p.setup], draw(S, g) { plot2(S, g); } }
    ],
    readouts,
    equation,
    eqNote: S => EQ_NOTE[S.p.setup],
    problems: [
      { source: 'NGSS MS-PS3-4 · CAST pattern: comparing materials',
        q: 'Give 500 g of water and 500 g of sunflower oil the same 10 kJ. Read both thermometers. How many times as many degrees does the oil warm?',
        params: preset({}),
        predict: { label: 'oil ÷ water', unit: 'times', tol: 0.05 },
        measure: S => riseOf(runOf(S, 'oil')) / riseOf(runOf(S, 'water')),
        working: 'The water goes from 20 °C to 24.7 °C, a rise of 4.7 °C. The oil goes to 29.7 °C, a rise of 9.7 °C. 9.7 ÷ 4.7 = <b>2.1 times</b>. Oil needs less than half as much energy for each degree.' },
      { source: 'NGSS MS-PS3-4 · CAST pattern: using a relationship to predict',
        q: '300 g of water warmed by 9.2 °C. You give the same energy to 600 g of water. By about how much will it warm?',
        params: preset({ setup: 'mass' }),
        predict: { label: 'warming', unit: '°C', tol: 0.05 },
        measure: S => riseOf(runOf(S, 'B')),
        working: 'Twice the water shares the same energy, so it warms about half as much: 9.2 ÷ 2 = <b>4.6 °C</b>. The lab reads 4.7 °C, because the cup and the heater take a little energy too.' },
      { source: 'NGSS SEP 3 · CAST pattern: evaluating an investigation',
        q: 'You want to know if the kind of liquid matters. A: 300 g of water, 50 W, 20 °C, double cup. B: 600 g of oil, 30 W, 20 °C, double cup. How many things about B must you change to make the test fair?',
        params: preset({ setup: 'plan' }),
        predict: { label: 'things to change', unit: '', tol: 0.01 },
        measure: S => differ(S.p).filter(k => k !== S.p.quest).length,
        working: 'Compare them one by one. Liquid: differs, and it should. Mass: differs. Heater: differs. Start and cup: the same. So change the mass and the heater: <b>2</b> things.' },
      { source: 'NGSS SEP 4 · CAST pattern: reading a graph',
        q: 'The heater is on. At 1 minute the thermometer reads 25.8 °C and at 3 minutes 39.4 °C. How many degrees did it climb each minute?',
        params: preset({ setup: 'collect' }),
        predict: { label: 'climb', unit: '°C each minute', tol: 0.03 },
        measure: S => { const R = runOf(S).rows; return (rowAt(R, 180).Tp - rowAt(R, 60).Tp) / 2; },
        working: '39.4 − 25.8 = 13.6 °C in 2 minutes. 13.6 ÷ 2 = <b>6.8 °C each minute</b>.' },
      { source: 'NGSS SEP 4 · CAST pattern: identifying a material from data',
        q: 'Can Y holds 500 g. A straight line through its readings passes 22.5 °C at 1 minute and 31.2 °C at 4 minutes. How steep is the line, and which material is it?',
        params: preset({ setup: 'analyze', can: 'Y', r0: 19.5, r1: 31 }),
        predict: { label: 'steepness', unit: '°C each minute', tol: 0.05 },
        measure: S => known(S.p).find(q => q.k === CANS[S.p.can]).slope,
        working: '31.2 − 22.5 = 8.7 °C in 3 minutes, so <b>2.9 °C each minute</b>. That matches sunflower oil. Water climbs 1.4 and aluminium 6.0.' },
      { source: 'NGSS SEP 6 · CAST pattern: evidence for an explanation',
        q: 'Over a sunny day the sand’s surface changes by 29 °C. Use the probe and the graph. About how deep must you dig before the sand changes by less than 1 °C all day?',
        params: preset({ setup: 'explain', dp: 27 }),
        predict: { label: 'depth', unit: 'cm', tol: 0.1 },
        measure: S => { const B = beachOf(S); let d = 0; while (d < 50 && swing(B.rows.map(r => r.sand[d])) >= 1) d++; return d; },
        working: 'At 10 cm the sand changes by 8.6 °C, at 20 cm by 2.4 °C, and at <b>27 cm</b> by 1.0 °C. The day’s heat stays above that: a thin layer, so it gets very hot.' },
      { source: 'Stretch · beyond MS-PS3-4: an energy sum',
        q: 'It takes 4186 J to warm 1 kg of water by 1 °C. In the first experiment 500 g of water warms by 4.7 °C. How much energy did the water take?',
        params: preset({}),
        predict: { label: 'energy', unit: 'J', tol: 0.02 },
        measure: S => 0.5 * MATS.water.c * riseOf(runOf(S, 'water')),
        working: 'Half a kilogram needs half as much for each degree: 2093 J. For 4.7 degrees: 2093 × 4.7 = <b>9800 J</b>, to the nearest hundred. The heater gave 10 000 J. The last 200 J or so warmed the cup, the heater and the room.' }
    ],
    walkthrough: [
      { title: 'Same energy, five answers', ask: 'Water, oil, aluminium, iron, copper: the same mass, the same 10 kJ. Put them in order, coolest first.',
        reveal: '<b>Water, oil, aluminium, iron, copper.</b> Water warms about 5 °C, copper more than 40 °C. The same energy is not the same temperature.', params: preset({}) },
      { title: 'Look at the atoms', ask: 'Each cup now shows the same tiny mass, magnified. Which metal has the most atoms to shake?',
        reveal: '<b>Of the metals, aluminium: 94 light atoms. Copper has only 40 heavy ones.</b> The same energy shared by fewer atoms shakes each one harder, and that is a higher temperature. Water is a special case: its molecules also cling to each other, so it takes even more energy.', params: preset({ look: 'atoms' }) },
      { title: 'A little or a lot', live: true, ask: 'Cup B holds twice as much water as cup A. Watch the orange grains. How will the warming compare?',
        reveal: '<b>B warms about half as much.</b> The same grains are spread through twice as much water. Pull B’s level and test other amounts: each becomes a point on the graph.', params: preset({ setup: 'mass' }) },
      { title: 'Mend the test', ask: 'Somebody wants to know if the kind of liquid matters. Nothing is warm yet. Look closely at A and B: the levels, the heaters, the cups. What would spoil this test?',
        reveal: '<b>B also holds twice the mass and has a weaker heater.</b> Run it as it is, and oil seems to warm less than water. Then set B to 300 g and 50 W: only the liquid differs, and oil warms about twice as much.', params: preset({ setup: 'plan' }) },
      { title: 'Take the readings', live: true, ask: 'Slide the pointer to the top of the red column about once a minute. When does the column stop climbing?',
        reveal: '<b>Not at switch-off: it climbs for about half a minute more.</b> The heater’s steel is still hotter than the water. Readings close together in time would show it best.', params: preset({ setup: 'collect' }) },
      { title: 'Name the metal', live: true, ask: 'Lay the ruler through can X’s readings. Which known material climbs as steeply?',
        reveal: '<b>Aluminium, about 6 °C each minute.</b> Copper and iron would be twice as steep, oil half as steep. The line named what you could not see.', params: preset({ setup: 'analyze' }) },
      { title: 'Explain the beach', ask: 'It is 1 pm. Push the probe down into the sand. How deep has the day’s heat gone?',
        reveal: '<b>Only a few centimetres.</b> What the sand keeps stays in a thin layer; waves spread the sea’s share through metres of water, and water needs more energy for each degree. Pin a reading with the probes near the top and one with both deep down. Then choose a claim, the evidence for it and the reasoning, and hand it in.', params: preset({ setup: 'explain', hr: 13 }) }
    ],
    quiz: [
      { q: 'You must warm 500 g of water and 500 g of copper, each by exactly 1 °C. Which takes more energy?', options: ['The copper', 'The water', 'Both the same', 'It depends on the thermometer'], answer: 1,
        why: 'Water needs about 11 times as much energy as copper for each degree. So the same energy warms copper far more.' },
      { q: 'You want to know if the kind of liquid matters. What should be different between the two cups?', options: ['The heater and the liquid', 'Only the liquid', 'The mass and the liquid', 'Everything'], answer: 1,
        why: 'If only the liquid differs, only the liquid can be the reason.' },
      { q: 'A small cup and a big pan of water get the same energy. Which warms more?', options: ['The small cup', 'The big pan', 'Both the same', 'Neither'], answer: 0,
        why: 'Less water shares the same energy, so each part of it gets more.' },
      { q: 'Two lines on a temperature–time graph come from the same heater and the same mass. The steeper line shows the material that…', options: ['needs more energy for each degree', 'needs less energy for each degree', 'was heated for longer', 'is heavier'], answer: 1,
        why: 'It climbs more degrees every minute on the same energy.' },
      { q: 'Which is the best evidence that heat does not go deep into beach sand?', options: ['It feels cool when I dig', 'A probe shows 29 °C of change at the top and less than 1 °C at 30 cm', 'Sand is yellow', 'Everybody knows it'], answer: 1,
        why: 'It is a measurement, with numbers and units, that somebody else can repeat.' }
    ],
    notes: '<b>Where this shows up.</b><ul>' +
      '<li><b>Weather.</b> Land and sea do not warm alike. That is why coasts are mild, and why the breeze blows in from the sea on a hot afternoon.</li>' +
      '<li><b>Cooling.</b> Car engines and power stations are cooled with water, because each kilogram carries away so much energy.</li>' +
      '<li><b>Engineering.</b> Before choosing a material for a brake, a battery case or a cooking pan, engineers look up its specific heat.</li></ul>' +
      '<b>What the lab leaves out.</b> Each sample is at one temperature all through, as if stirred. The oil and water never evaporate. The sea is well mixed to the depth you choose, and the water below that is simply taken as cooler; and the beach has no wind changes or clouds. Atoms and their shaking are drawn far larger than life; grains are a way of counting energy, not things you could see.' +
      '<div class="pyq"><em>Misconception to catch</em> “Hotter means more heat went in.” A temperature alone never tells you how much energy went in.</div>'
  });

  const MODEL = { MATS, FIVE, CUPS, HEATER, SANDS, cupRun, rowAt, riseOf, fit, beachDay, beachAt, swing, known, differ, verdict, ATOMS, pinState, advice, FITS, dayDepth, seaAt, deepSea, fallen, storedSand, storedSea, sides, judge, rulerState, nearest, CANS, canReads, slack, runOf, CTH, mHi, BASE: () => preset({}), SETUPS, CLAIMS };
  L.models = L.models || {};
  L.models['g6c-specific-heat'] = MODEL;
})(window.InsightLab);
