  const PT = G6C2.particles, BR = G6C2.brownian, PH = G6C2.phases, RA = G6C2.temperature, IC = G6C2.total, TH = G6C2.thermometer;
  const f0 = v => v.toFixed(0), f1 = v => v.toFixed(1), f2 = v => v.toFixed(2), Cap = s => s[0].toUpperCase() + s.slice(1);
  /* ============================================================
     SET-UPS, STATE
     ============================================================ */
  const SETUPS = [
    { value: 'particles', label: 'Cut a drop in half', teaches: ['C2.1'] },
    { value: 'brownian', label: 'The dancing specks', teaches: ['C2.2'] },
    { value: 'phases', label: 'A balloon in the cold', teaches: ['C2.3'] },
    { value: 'temperature', label: 'The atom race', teaches: ['C2.4'] },
    { value: 'total', label: 'Two ice penguins', teaches: ['C2.5'] },
    { value: 'thermometer', label: 'A thermometer with no numbers', teaches: ['C2.6'] }
  ];
  const BASE = {
    setup: 'particles', auto: '',
    mat: 'water',
    slide: 'pollen', size: 1, Tw: 20, lamp: 100, year: false, sv: 'scope',
    gas: 'ar', h: 0.21, look: 'tube',
    gA: 'ar', gB: 'ar', TB: 300, tv: 'race',
    mV: 0.2, mT: 95, bV: 2, bT: 20,
    bulb: 0.3, tube: 0.5, bath: 'ice', lens: 'red'
  };
  function preset(o) { return Object.assign({}, BASE, o); }
  const is = (...v) => S => v.indexOf(S.p.setup) >= 0;
  const TA = 20;                                                     // lane A's oven never changes

  /* ---- the penguins: the two runs behind the picture, worked out once for each pair of settings ---- */
  const FAST = 30, LONGEST = 45;                                     // shown 30 times faster, and never longer than 45 seconds
  function iceOf(S) {
    const p = S.p, key = [p.mV, p.mT, p.bV, p.bT].join(); if (S._ice && S._ice.key === key) return S._ice;
    const m = IC.run({ vessel: 'mug', V: p.mV, Tc: p.mT }), b = IC.run({ vessel: 'bowl', V: p.bV, Tc: p.bT }), end = Math.max(m.done || 60, b.done || 60);
    return (S._ice = { key, m, b, end, fast: Math.max(FAST, end / LONGEST), ans: IC.answer({ V: p.mV, Tc: p.mT }, { V: p.bV, Tc: p.bT }), cross: IC.crossing(m, b) });
  }
  const rowT = (rows, t) => { let lo = 0, hi = rows.length - 1; if (t >= rows[hi].t) return rows[hi]; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (rows[m].t <= t) lo = m; else hi = m; } const a = rows[lo], b = rows[hi], f = clamp((t - a.t) / Math.max(1e-9, b.t - a.t), 0, 1), o = {}; Object.keys(a).forEach(k => { o[k] = a[k] + (b[k] - a[k]) * f; }); return o; };

  const HOLD = 0.35;                                                 // a breath between the tap and the start: seconds watched
  function setup(S) {
    const p = S.p; S.ts = 0; S.ta = 0; S.tg = 0; S.done = false; S.held = false; S.wtWas = false;
    // everything the student has tried is kept: through Reset, Predict again and every tab, until the lab is opened afresh
    if (!S.log || !S.cam) S.log = { ice: [], race: [], bars: [], cuts: {}, scale: {}, seen: {}, tries: 0 };
    S.go = p.auto === 'go'; p.auto = '';
    if (START[p.setup]) START[p.setup](S);
    if (!S.cam || S.camFor !== p.setup + (p.sv || '') + (p.tv || '')) { S.cam = Camera({ theta: -Math.PI / 2, phi: 0.25, dist: 1.5, target: [0, 0, 0.1], fov: 0.72 }); S.cam.minDist = 0.2; S.cam.maxDist = 12; S.camFor = p.setup + (p.sv || '') + (p.tv || ''); }
  }
  const START = {};
  const STEP = {};
  function step(S, dt) {
    S.ta += dt; if (S.held) return;
    { const R = window.__R; if (S.wtWas && R && !R.wtHeld) { S.wtWas = false; S.go = true; } }      // a guided step that waited for an answer runs by itself once it is revealed
    if (S.go) S.tg += dt;
    if (STEP[S.p.setup]) STEP[S.p.setup](S, dt);
  }
  /* ---- one step of each set-up ---- */
  STEP.total = (S, dt) => {
    if (!S.go || S.tg < 1.4) return; const I = iceOf(S); S.ts = Math.min(I.end, S.ts + dt * I.fast);
    if (S.ts >= I.end && !S.done) { S.done = true; const p = S.p, one = (V, T, r) => { const id = V + ',' + T; S.log.ice = S.log.ice.filter(q => q.id !== id).concat([{ id, V, T, left: r.end * 1000 }]); }; one(p.mV, p.mT, I.m); one(p.bV, p.bT, I.b); }
  };

  /* the balloon: h is where the student wants the tip of the tube, S.hn where it is; its clock runs faster in the slow stretches */
  START.phases = S => { const p = S.p; S.B = PH.balloonNew(p.gas); S.hn = 0.21; if (S.go) p.h = -0.05; else p.h = Math.max(p.h, 0.2) === p.h ? p.h : 0.21; S.tr = [{ t: 0, T: 293.15 }]; S.wet = 0; S.best = 0; S.cold = 0; S.paths = {}; S.fast = 2; };
  STEP.phases = (S, dt) => {
    const p = S.p, B = S.B, hv = 0.30 * dt; S.hn += clamp(p.h - S.hn, -hv, hv); const mixed = B.g < 0.9999, inMist = S.hn > 0 && S.hn < 0.2;
    S.fast = S.hn <= 0 || mixed && !inMist ? 2 : 15; if (!mixed && S.hn >= 0.2 && B.T > 292.9) S.fast = 0; if (S.fast) PH.balloonStep(B, S.hn, dt * S.fast); S.ts = B.t;
    const q = S.tr[S.tr.length - 1]; if (B.t - q.t >= Math.max(0.5, B.t / 400)) S.tr.push({ t: B.t, T: B.T });
    if (B.l > 0.999) { S.wet += dt * S.fast; S.best = Math.max(S.best, S.wet); S.log.wet = Math.max(S.log.wet || 0, S.best); } else S.wet = 0;
    if (B.s > 0.999) S.cold += dt; if (p.gas === 'he' && B.T < 78.6) S.cold += dt; if (S.cold > 2.5) S.done = true;
  };

  /* the race: a tunnel 60 cm long, atoms' own clock 4,000 times slower. 100 atoms are drawn in each lane, 4,000 are counted */
  const TUN = 0.6, DRAWN = 100, COUNTED = 4000, LAST = 2.6;
  START.temperature = S => { S.log.runs = S.log.runs || 0; S.lanes = null; if (!S.log.rul) S.log.rul = [1.6, 1.6]; };
  function lanesOf(S) {
    const p = S.p, key = [p.gA, p.gB, p.TB, S.log.runs].join(); if (S.lanes && S.lanes.key === key) return S.lanes;
    const one = (gas, T, seed) => { const v = RA.speeds(gas, T, COUNTED, seed), n = RA.runNumber(gas, v); let s = 0; for (const q of v) s += q; return { gas, T, v, mean: s / v.length, num: n.value }; };
    const A = one(p.gA, TA, 2 * S.log.runs + 101), B = one(p.gB, p.TB, 2 * S.log.runs + 102); return (S.lanes = { key, A, B, end: LAST * TUN / Math.min(A.mean, B.mean) * RA.SLOW });
  }
  STEP.temperature = (S, dt) => {
    if (!S.go || S.p.tv !== 'race') return; const Q = lanesOf(S); if (S.tg < 0.35) return; S.ts = Math.min(Q.end, S.ts + dt);
    if (S.ts >= Q.end && !S.done) { S.done = true; [Q.A, Q.B].forEach((q, i) => S.log.race.push({ gas: q.gas, T: q.T, num: q.num, mean: q.mean, lane: i })); if (S.p.TB !== TA && Q.A.gas === Q.B.gas) { const d = S.log.duel = S.log.duel || { n: 0, cold: 0 }, cold = TA < S.p.TB ? Q.A : Q.B, hot = cold === Q.A ? Q.B : Q.A; d.n++; if (cold.v[0] > hot.v[0]) d.cold++; } }
  };
  /* one point for each gas and temperature: the average of all its runs */
  const racePts = S => { const o = {}; S.log.race.forEach(q => { const k = q.gas + q.T, e = o[k] = o[k] || { gas: q.gas, T: q.T, s: 0, n: 0 }; e.s += q.num; e.n++; }); return Object.keys(o).map(k => ({ gas: o[k].gas, T: o[k].T, y: o[k].s / o[k].n, n: o[k].n })).sort((a, b) => a.T - b.T); };
  const RX = [-385, 530];                                            // where the ruler's two ends lie on the graph, °C
  const rulerZero = S => { const [a, b] = S.log.rul; return Math.abs(b - a) < 0.02 ? null : RX[0] - a * (RX[1] - RX[0]) / (b - a); };
  const rulerFits = S => { const P = racePts(S), [a, b] = S.log.rul; if (P.length < 3 || P[P.length - 1].T - P[0].T < 200) return false; return P.every(q => Math.abs(a + (b - a) * (q.T - RX[0]) / (RX[1] - RX[0]) - q.y) < 0.10); };

  /* ============================================================
     THE STAGES — GL3 (docs/GL3_GUIDE.md) and the unit's apparatus (a3-g6c.js)
     ============================================================ */
  const BG = '#141A24', G3 = () => window.GL3, rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; };
  const hsh = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const st = (v, q, a, b) => +clamp(Math.round(v / q) * q, a, b).toFixed(4);
  const amount = V => V < 0.995 ? (V * 1000).toFixed(0) + ' mL' : +V.toFixed(2) + ' L', deg = T => (T < 0 ? '−' : '') + Math.abs(T).toFixed(0) + ' °C';
  /* the release: one green ring on the thing that holds everything back. Nothing runs until the student taps it; while a question is open it waits */
  const waiting = () => { const R = window.__R; return !!(R && (R.wtHeld || R.ask && R.ask.state === 'ask' && R.ask.P)); };
  function release(g, S, at, text, o) { const R = window.__R, r = (o && o.r) || 13; if (R && R.wtHeld) S.wtWas = true; if (S.go || waiting()) return null; G3().handle(g, S, at, 'go', { r }); { const q = G3().at(S, at), c = g.ctx; if (q.ok) { c.save(); c.strokeStyle = '#59D98A'; c.lineWidth = 3; c.beginPath(); c.arc(q.x, q.y, r, 0, TAU); c.stroke(); c.restore(); } } return { at, text, side: (o && o.side) || 't', r, colour: '#A8F0B8' }; }
  const RUNG = '#FFE0A0';                                            // the colour of a label that names something to pull or tap
  /* where a console's red knob stands when it is a fraction u of the way along */
  const knobAt = (at, w, u) => [at[0] + w * (-0.035 + 0.49 * clamp(u, 0, 1)), at[1] + 0.0148 * Math.cos(0.42) - 0.022 * Math.sin(0.42), at[2] + 0.023 + 0.0148 * Math.sin(0.42) + 0.022 * Math.cos(0.42)];
  const lerpN = (a, b, u) => a + (b - a) * u;
  const DRAW = {};

