/* ============================================================
   GRADE 6 · UNIT B · CELLS, BODIES AND SENSES
   6B-4  The Body Systems Bench
   (B4.1 Digestive; B4.2 Excretory; B4.3 Circulatory; B4.4 Respiratory;
    B4.5 Muscular; B4.6 Nervous)

   One classic experiment for each system, on one bench:
     digestive   — amylase on starch in a water bath, sampled onto a spotting
                   tile of iodine every half minute (Michaelis–Menten, Q10,
                   thermal denaturation, pH): where is the optimum, and why?
     excretory   — drink a litre and collect urine every 30 minutes; plasma
                   osmolality sets ADH, ADH sets how concentrated the urine is
                   (water vs saline; no ADH; too much ADH). A urinometer reads it.
     circulatory — the heart as a pump (output = rate × stroke volume) and
                   a narrowed artery: Poiseuille resistance ∝ L/r⁴ in series
                   with the bed it feeds. Two branches fill two cylinders.
     respiratory — the bell-jar lung: pull the rubber sheet, the jar's air
                   expands (Boyle), the balloons fill; puncture it and they
                   don't. The same law in a real chest, and the spirometer.
     muscular    — the forearm as a lever: the biceps pulls ~9 times the load,
                   muscles only pull, so the triceps pushes for you.
     nervous     — the ruler-drop test: catch distance → reaction time by
                   d = ½gt², a class of trials, and the path the signal takes.
   Registration and every model load without a page; only drawing uses GL3 and A3.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
  const kit = () => window.KITMS;
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1000003) / 1000003; }; }
  const lerp = (a, b, t) => a + (b - a) * t;
  const gauss = r => { let u = 0; for (let i = 0; i < 6; i++) u += r(); return (u - 3) / Math.sqrt(0.5); };
  const g0 = 9.81;

  /* ============================================================
     1 · DIGESTIVE — amylase and starch
     rate = V37 · Q10^((T−37)/10) · e^(−((pH−opt)/w)²) · E · S/(Km + S) · active,
     active falls with a half-life that halves every 4 °C above 45 °C
     ============================================================ */
  const ENZ = {
    saliva: { name: 'salivary amylase', opt: 6.8, w: 1.5, V37: 0.3, half45: 300, slope: 4 },
    pancreas: { name: 'pancreatic amylase', opt: 7.1, w: 1.5, V37: 0.3, half45: 420, slope: 4 }
  };
  const AMY_KM = 0.4, Q10 = 2.0, T_END = 1800;
  const halfLife = (e, T) => e.half45 * Math.pow(2, -(T - 45) / e.slope);
  function amyRate(p, S, a) { const e = ENZ[p.enz]; return e.V37 * Math.pow(Q10, (p.temp - 37) / 10) * Math.exp(-Math.pow((p.pH - e.opt) / e.w, 2)) * p.enzC * S / (AMY_KM + S) * a; }   // % starch a minute
  /* speed: the starch cut in the first ten minutes, against body heat at the best pH. Hot enzyme starts fast and is spoiled within seconds, so the very first instant would flatter it */
  const WIN10 = 600, early10 = p => { const kd = Math.LN2 / halfLife(ENZ[p.enz], p.temp) * WIN10; return amyRate(p, p.starch, p.boiled ? 0 : 1) * (1 - Math.exp(-kd)) / kd; }, speedPct = p => early10(p) / early10(Object.assign({}, p, { temp: 37, pH: ENZ[p.enz].opt, boiled: false })) * 100;
  function amyRun(p) {
    const e = ENZ[p.enz], out = []; let S = p.starch, a = p.boiled ? 0 : 1, t = 0; const dt = 0.5, kd = Math.LN2 / halfLife(e, p.temp);
    while (t <= T_END + 1e-9) { out.push([t, S, a]); S = Math.max(0, S - amyRate(p, S, a) / 60 * dt); a *= Math.exp(-kd * dt); t += dt; }
    const end = out.find(q => q[1] < 0.02);
    return { out, end: end ? end[0] : Infinity, at: s => out[clamp(Math.round(s / dt), 0, out.length - 1)] };
  }
  /* the colour iodine gives a drop with this much starch in it */
  const IODINE = [[0.3, '#16152E', 'blue-black'], [0.12, '#30285A', 'dark purple'], [0.05, '#6A3E5C', 'purple-brown'], [0.02, '#9A5A3A', 'red-brown'], [-1, '#B87A2A', 'orange-brown: no starch']];
  const iodineOf = S => IODINE.find(q => S > q[0]);

  /* ============================================================
     2 · EXCRETORY — a water load and ADH
     plasma osm = solute ÷ body water; ADH = 0.4 pg/mL per mOsm above 282;
     urine osm = 50 + 1150·ADH/(ADH + 0.6); urine flow = 0.6 mOsm/min ÷ urine osm
     ============================================================ */
  const KID = { W0: 42, osm0: 285, GFR: 125, excr: 0.6, thresh: 282, gain: 0.4, tauADH: 10, tauGut: 20, minutes: 240 };
  function kidneyRun(p) {
    const sol0 = KID.osm0 * KID.W0, salt = p.kind === 'saline' ? 286 : 0, out = [], dt = 0.5;
    let W = KID.W0, gut = p.kind === 'none' ? 0 : p.drink, gutSol = gut * salt, sol = sol0, adh = p.adh === 'none' ? 0 : KID.gain * (KID.osm0 - KID.thresh), urine = 0, uSol = 0, t = 0;
    while (t <= KID.minutes + 1e-9) {
      const Posm = sol / W, target = p.adh === 'none' ? 0 : p.adh === 'max' ? 10 : Math.max(0, KID.gain * (Posm - KID.thresh));
      adh += (target - adh) * (1 - Math.exp(-dt / KID.tauADH));
      const Uosm = 50 + 1150 * adh / (adh + 0.6), excr = KID.excr + (p.kind === 'saline' ? Math.max(0, sol - sol0) / 1440 : 0), V = excr / Uosm;
      const abs = gut * (1 - Math.exp(-dt / KID.tauGut)), absSol = gut > 0 ? gutSol * abs / gut : 0;
      out.push({ t, V: V * 1000, Uosm, Posm, adh, urine: urine * 1000, uSol, W });
      gut -= abs; gutSol -= absSol; W += abs - V * dt; sol += absSol + KID.excr * dt - excr * dt;   /* the body makes 0.6 mOsm of waste a minute and must excrete it */ urine += V * dt; uSol += excr * dt; t += dt;
    }
    const at = m => out[clamp(Math.round(m / dt), 0, out.length - 1)];
    // what each 30-minute collection holds
    const samples = []; for (let k = 1; k <= 8; k++) { const a = at((k - 1) * 30), b = at(k * 30), v = b.urine - a.urine, s = b.uSol - a.uSol; samples.push({ vol: v, osm: v > 0 ? s / (v / 1000) : 0 }); }
    return { out, at, samples };
  }
  const sgOf = osm => 1 + 0.000026 * osm;                // specific gravity a urinometer reads (≈ 1.026 at 1000 mOsm/kg)

  /* ============================================================
     3 · CIRCULATORY — pump and pipes
     output = HR × SV; mean pressure = output × resistance; a narrowing's resistance ∝ η L / r⁴
     ============================================================ */
  const CIRC = { TPR: 93 / 4.9, comp: 1.5, coronary: 250, segFrac: 0.002 };    // mmHg·min/L; mL/mmHg; mL/min; a 1 cm segment's share of its branch
  const eta = h => 1.2 * (1 + 2.5 * h + 7.35 * h * h);                         // blood viscosity, mPa·s, from haematocrit (plasma 1.2)
  const relEta = h => eta(h) / eta(0.45);
  const cardiacOut = p => p.hr * p.sv / 1000;                                  // L/min
  /* muscle vessels open as output rises, so resistance falls: R = R0·(4.9/CO)^0.85, and mean pressure rises only gently (93 → ~110 mmHg at 15 L/min) */
  const meanP = p => cardiacOut(p) * CIRC.TPR * Math.pow(4.9 / cardiacOut(p), 0.85) * relEta(p.hct / 100);
  const pulseP = p => p.sv / CIRC.comp;
  function branchFlow(p, narrow) {
    const n = clamp(narrow == null ? p.narrow / 100 : narrow, 0, 0.99), seg = CIRC.segFrac * p.slen * relEta(p.hct / 100) / Math.pow(1 - n, 4), bed = relEta(p.hct / 100) * 4.9 / cardiacOut(p);   // the heart muscle's own vessels open as it works harder: the narrowing then matters more
    return CIRC.coronary * (meanP(p) / 93) * (1 + CIRC.segFrac) / (bed + seg);
  }
  const poiseuilleRatio = p => Math.pow(1 - p.narrow / 100, -4);

  /* ============================================================
     4 · RESPIRATORY — Boyle in a jar
     the air between the jar and the balloons: P·V = const; the balloons fill until
     the pressure difference across them equals their stiffness × volume
     ============================================================ */
  const RESP = { jar: { A: 113, V0: 2.0, C: 0.05, name: 'bell jar', maxPull: 6 }, chest: { A: 250, V0: 2.4, C: 2.0, name: 'a real chest', maxPull: 6 } };
  const COMP = { stiff: 0.3, normal: 1, floppy: 3 };
  const P_ATM = 101.325;                                                        // kPa
  function boyle(p, pull) {
    const m = RESP[p.model], C = m.C * COMP[p.comp], dV = m.A * pull / 1000;
    if (p.hole || dV <= 0) return { vb: 0, dP: 0, dV };
    let lo = 0, hi = dV;
    for (let k = 0; k < 60; k++) { const vb = (lo + hi) / 2, Pj = P_ATM * m.V0 / (m.V0 + dV - vb); if (vb < C * (P_ATM - Pj)) lo = vb; else hi = vb; }
    const vb = (lo + hi) / 2; return { vb, dP: (P_ATM * m.V0 / (m.V0 + dV - vb) - P_ATM) * 1000, dV };
  }
  const pullAt = (p, t) => p.pull * (0.5 - 0.5 * Math.cos(TAU * p.rate / 60 * t));

  /* ============================================================
     5 · MUSCULAR — the forearm lever
     torques about the elbow: biceps × its moment arm = load × 35 cm × sin + forearm 1.5 kg × 15 cm × sin
     ============================================================ */
  const ARM = { L: 0.35, Lh: 0.30, mf: 1.5, Lcg: 0.15, tri: 0.025 };
  function armForces(p) {
    const th = p.angle * Math.PI / 180, u = [Math.sin(th), Math.cos(th)],      /* the angle is measured from the humerus, which points up from the elbow */ I = [u[0] * p.ins / 100, u[1] * p.ins / 100];
    const d = [0 - I[0], ARM.Lh - I[1]], len = Math.hypot(d[0], d[1]), mArm = Math.abs(I[0] * d[1] / len - I[1] * d[0] / len);
    const hz = Math.abs(u[0]);                                                  // the horizontal reach of the forearm
    const tLoad = p.mode === 'hold' ? (p.mass * ARM.L + ARM.mf * ARM.Lcg) * g0 * hz : ARM.mf * ARM.Lcg * g0 * hz;
    const tPush = p.mode === 'push' ? p.mass * g0 * ARM.L * hz : 0;            // pushing down with the hand on a scale reading mass
    const bic = tLoad / Math.max(1e-6, mArm), tri = tPush > 0 ? Math.max(0, tPush - tLoad) / ARM.tri : 0;
    return { bic: p.mode === 'push' ? Math.max(0, tLoad - tPush) / Math.max(1e-6, mArm) : bic, tri, mArm, tLoad, tPush, load: p.mass * g0, hz };
  }

  /* ============================================================
     6 · NERVOUS — the ruler drop
     reaction time from catch distance: t = √(2d / g); each trial a person's own time
     ============================================================ */
  const CUE = { sight: { name: 'seeing it fall', base: 0.2, stages: [['retina', 0.025], ['optic nerve to the visual cortex', 0.03], ['deciding', 0.08], ['motor cortex to the spinal cord', 0.015], ['nerve to the hand', 0.015], ['muscle and fingers', 0.035]] },
    sound: { name: 'a clap as it drops', base: 0.16, stages: [['cochlea', 0.008], ['auditory nerve to the cortex', 0.012], ['deciding', 0.075], ['motor cortex to the spinal cord', 0.015], ['nerve to the hand', 0.015], ['muscle and fingers', 0.035]] },
    touch: { name: 'a tap on the arm as it drops', base: 0.15, stages: [['skin receptor', 0.005], ['sensory nerve to the cortex', 0.02], ['deciding', 0.06], ['motor cortex to the spinal cord', 0.015], ['nerve to the hand', 0.015], ['muscle and fingers', 0.035]] } };
  const meanRT = p => CUE[p.cue].base + (p.distract ? 0.08 : 0) + Math.max(0, 7 - p.sleep) * 0.012 - (Math.round(p.practice) - 1) * 0.006;
  function trialsOf(p) {
    const r = rng(1000 + p.seed * 7919), n = Math.round(p.trials), m = meanRT(p), sd = 0.022 + (p.distract ? 0.03 : 0), Lr = p.ruler / 100, out = [];
    for (let i = 0; i < n; i++) { const t = Math.max(0.09, m + sd * gauss(r)), d = 0.5 * g0 * t * t; out.push({ t, d, caught: d <= Lr }); }
    return out;
  }
  const tOfD = d => Math.sqrt(2 * d / g0);

  /* ============================================================
     SET-UPS AND PARAMETERS
     ============================================================ */
  const SETUPS = [
    { value: 'digestive', label: 'Digestive: amylase in a water bath', teaches: ['B4.1'] },
    { value: 'excretory', label: 'Excretory: drink a litre, collect the urine', teaches: ['B4.2'] },
    { value: 'circulatory', label: 'Circulatory: the pump and a narrowed artery', teaches: ['B4.3'] },
    { value: 'respiratory', label: 'Respiratory: the bell-jar lung', teaches: ['B4.4'] },
    { value: 'muscular', label: 'Muscular: the forearm lever', teaches: ['B4.5'] },
    { value: 'nervous', label: 'Nervous: the ruler-drop test', teaches: ['B4.6'] }
  ];
  const is = v => S => S.p.setup === v;
  const BASE = {
    setup: 'digestive',
    temp: 37, pH: 6.8, enzC: 1, starch: 1, boiled: false, enz: 'saliva', every: 30, lapseD: 60,
    drink: 1, kind: 'water', adh: 'normal', lapseK: 1200,
    hr: 70, sv: 70, narrow: 0, slen: 1, hct: 45,
    model: 'jar', pull: 3, comp: 'normal', hole: false, rate: 12,
    mass: 5, angle: 90, ins: 4, mode: 'hold',
    cue: 'sight', distract: false, sleep: 8, practice: 1, trials: 10, ruler: 30, seed: 1, who: 'me'
  };
  const SETUP_DEFAULTS = { digestive: {}, excretory: {}, circulatory: {}, respiratory: {}, muscular: {}, nervous: {} };
  function preset(o) { return Object.assign({}, BASE, SETUP_DEFAULTS[o.setup || BASE.setup] || {}, o, { pre: 1, auto: 0 }); }   // auto: only the page's own first settings take a tab's defaults; a problem or a preset keeps what it says

  /* ============================================================
     SETTING UP AND RUNNING
     ============================================================ */
  function setup(S) {
    S._places = null;                                   // a fresh start: the labels find their places again
    const p = S.p, first = S._lastSetup === undefined, fresh = p.pre;
    if (first ? p.auto && p.setup !== BASE.setup : (!p.pre && S._lastSetup !== p.setup)) Object.assign(p, SETUP_DEFAULTS[p.setup] || {});
    p.pre = 0; p.auto = 0; S._lastSetup = p.setup; const newSetup = S._lastS !== p.setup; S._lastS = p.setup; if (window.A3_6B) window.A3_6B.ask.sync(S, askKey(p), fresh || newSetup); S.run = 0; S.beatN = 0; S.cutN = 0; S.mine = []; S.me = { st: 'ready', w: 1.9, tf: 0 }; S._mr = rng(77 + p.seed * 31);     // a new question: a new prediction
    if (p.model && p.pull > RESP[p.model].maxPull) p.pull = RESP[p.model].maxPull;
    S.ts = 0; S.amy = null; S.kid = null; S.trials = null; S.spiro = []; S._lastRec = -1;
    if (p.setup === 'digestive') S.amy = amyRun(p);
    if (p.setup === 'excretory') S.kid = kidneyRun(p);
    if (p.setup === 'nervous') S.trials = trialsOf(p);
    if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -1.45, phi: 0.2, dist: 2, target: [0, 0, 0], fov: 0.62 }); S.cam.minDist = 0.05; S.cam.maxDist = 40; S.camFor = p.setup; }
  }
  const TRIAL_T = 2.4;                    // s of display each ruler trial takes
  const askKey = p => [p.setup].concat({ digestive: [p.temp, p.pH, p.enzC, p.starch, p.enz, p.boiled], excretory: [p.drink, p.kind, p.adh], circulatory: [p.hr, p.sv, p.narrow, p.slen, p.hct], respiratory: [p.model, p.pull, p.comp, p.hole], muscular: [p.mass, p.angle, p.ins, p.mode], nervous: [p.who, p.cue, p.distract, p.sleep, p.practice, p.trials, p.ruler, p.seed] }[p.setup]).join('|');
  function step(S, dt) {
    const p = S.p; { const hr = p.setup === 'circulatory' ? p.hr : 70; S.beatN = (S.beatN || 0) + dt * hr / 60; const u = S.beatN % 1; S.beat = u < 0.35 ? Math.sin(u / 0.35 * Math.PI) : 0; }
    if (S._ask !== askKey(p)) { setup(S); return; } if (window.A3_6B && window.A3_6B.ask.hold(S)) return;
    S.ran = (S.ran || 0) + dt;
    if (p.setup === 'circulatory') { S.run = (S.run || 0) + dt * 0.10 * clamp(branchFlow(p) / 250, 0.02, 3) * (0.45 + 1.6 * S.beat); return; }
    if (p.setup === 'digestive') { const q = S.amy.at(S.ts); S.cutN = (S.cutN || 0) + dt * 6 * amyRate(p, q[1], q[2]) / 0.3; }
    if (p.setup === 'nervous' && p.who === 'me') { const m = S.me; if (m.st === 'ready') { m.w -= dt; if (m.w <= 0) { m.st = 'falling'; m.tf = 0; } } else if (m.st === 'falling') { m.tf += dt; if (0.5 * g0 * m.tf * m.tf > p.ruler / 100 + 0.05) { m.last = { t: m.tf, d: 0.5 * g0 * m.tf * m.tf }; S.mine.push(m.last); m.st = 'missed'; m.w = 1.9; } } else { m.w -= dt; if (m.w <= 0) { m.st = 'ready'; m.tf = 0; m.w = 1.2 + 2.2 * S._mr(); } } return; }
    if (p.setup === 'digestive') S.ts = Math.min(T_END, S.ts + dt * p.lapseD);
    else if (p.setup === 'excretory') S.ts = Math.min(KID.minutes * 60, S.ts + dt * p.lapseK);
    else if (p.setup === 'respiratory') { S.ts += dt; const m = Math.floor(S.ts * 10); if (m !== S._lastRec) { S._lastRec = m; S.spiro.push([S.ts, boyle(p, pullAt(p, S.ts)).vb * 1000]); while (S.spiro.length > 400) S.spiro.shift(); } }
    else S.ts += dt;
  }

  /* ============================================================
     THE STAGE
     ============================================================ */
  function trialNow(S) { const n = S.trials.length, k = Math.floor(S.ts / TRIAL_T) % n, u = S.ts % TRIAL_T; return { k, u, tr: S.trials[k] }; }
  const SLOW = 4;                         // the drop is shown four times slower than real
  function dropState(S) { const { k, u, tr } = trialNow(S), tf = Math.max(0, (u - 0.6) / SLOW), reacted = tf >= tr.t; const fallT = Math.min(tf, tr.t); return { k, tr, released: u >= 0.6, fall: tr.caught ? 0.5 * g0 * fallT * fallT : 0.5 * g0 * tf * tf, closed: reacted, tf }; }
  const mono = (s, w) => (w || 500) + ' ' + s + 'px "IBM Plex Mono",monospace';
  const fmtT = s => s < 60 ? s.toFixed(0) + ' s' : (s / 60).toFixed(s < 600 ? 1 : 0) + ' min', fmtH = m => m < 60 ? m.toFixed(0) + ' min' : Math.floor(m / 60) + ' h ' + String(Math.round(m % 60)).padStart(2, '0') + ' min';
  const g3 = () => window.A3_6B ? window.A3_6B.GL() : null, a3 = () => window.A3_6B;

  /* ---------- the question of each bench, and what counts as its evidence (A3.quiz) ---------- */
  const Q = S => a3() && S._lastS === S.p.setup ? a3().ask.get(S, question, evidence) : null, said = S => S.ran > 0 ? 0 : -1, wait = S => { const A = Q(S); return !!A && said(S) < 0; };
  const extraOf = p => { const a = kidneyRun(p).at(240).urine, b = kidneyRun(Object.assign({}, p, { kind: 'none' })).at(240).urine; return { a, b, share: p.kind === 'none' ? 0 : (a - b) / (p.drink * 1000) }; };
  const ruined = S => { const p = S.p; return p.boiled || Math.abs(p.pH - ENZ[p.enz].opt) > 2.5 || S.amy.at(T_END)[2] < 0.1; };        // stopped for good, or only slow?
  function question(S) {
    const p = S.p;
    if (p.setup === 'digestive') { const ref = amyRun(Object.assign({}, p, { temp: 37, pH: ENZ[p.enz].opt, boiled: false })).end, e = S.amy.end, same = p.temp === 37 && Math.abs(p.pH - ENZ[p.enz].opt) < 0.35 && !p.boiled; return same ? { q: 'Spit is mixed with starch at body heat. Iodine turns blue-black while starch is left. Will it all go in 30 minutes?', o: ['yes, all of it', 'about half', 'hardly any'], a: isFinite(e) ? 0 : 1, ref } : { q: (p.boiled ? 'The spit was boiled first. ' : '') + 'At ' + p.temp + ' °C' + (Math.abs(p.pH - ENZ[p.enz].opt) > 0.35 ? ' and pH ' + p.pH.toFixed(1) : '') + ', how fast will the starch go, against body heat?', o: ['faster', 'slower', 'it soon stops for good'], a: !isFinite(e) ? ruined(S) ? 2 : 1 : e < ref * 0.97 ? 0 : 1, ref }; }
    if (p.setup === 'excretory') { if (p.kind === 'none') { const u = kidneyRun(p).at(240).urine; return { q: p.adh === 'none' ? 'You drink nothing, and your body makes no ADH, the “keep water” signal. How much urine in 4 hours?' : 'You drink nothing for 4 hours. How much urine will you make?', o: ['under a glass', 'about a glass or two', 'over a litre'], a: u < 200 ? 0 : u < 1000 ? 1 : 2, u }; } const E = extraOf(p); return { q: 'You drink ' + p.drink.toFixed(1) + ' L of ' + (p.kind === 'saline' ? 'salt water, as salty as blood' : 'water') + (p.adh === 'max' ? ' with a shot of ADH, the “keep water” signal' : p.adh === 'none' ? ', and make no ADH' : '') + '. How much of it comes out as extra urine in 4 hours?', o: ['under a third', 'one to two thirds', 'over two thirds'], a: E.share < 1 / 3 ? 0 : E.share <= 2 / 3 ? 1 : 2, E }; }
    if (p.setup === 'circulatory') { const f = branchFlow(p) / branchFlow(p, 0); return p.narrow < 5 ? { q: 'This heart beats ' + p.hr + ' times a minute. How much blood does it pump in one minute?', o: ['about a cup', 'half a litre', '3 litres or more'], a: 2, f } : { q: 'A fatty lump closes ' + p.narrow + ' % of this heart artery’s width. How much blood still gets through?', o: ['nearly all', 'about half', 'very little'], a: f > 0.8 ? 0 : f > 0.33 ? 1 : 2, f }; }
    if (p.setup === 'respiratory' && p.comp !== 'normal' && !p.hole) { const k = boyle(p, p.pull).vb / Math.max(1e-9, boyle(Object.assign({}, p, { comp: 'normal' }), p.pull).vb), who = p.model === 'jar' ? 'balloons' : 'lungs'; return { q: 'These ' + who + ' are ' + p.comp + '. With the same pull, how much air comes in, next to healthy ' + who + '?', o: ['the same', 'less', 'more'], a: k < 0.95 ? 1 : k > 1.05 ? 2 : 0, k }; }
    if (p.setup === 'respiratory') return p.model === 'jar' ? { q: p.hole ? 'There is a hole in the jar. Pull the rubber sheet down: what will the balloons do?' : 'Pull the rubber sheet down. What will the two balloons do?', o: ['fill with air', 'stay flat', 'shrink'], a: p.hole ? 1 : 0 } : { q: p.hole ? 'A hole lets air in round the lungs. The chest still moves: do the lungs fill?' : 'What makes air go into real lungs?', o: p.hole ? ['yes, as before', 'no, they stay small'] : ['the lungs suck', 'the chest grows', 'the nose blows'], a: 1 };
    if (p.setup === 'muscular') { const A = armForces(p), k = A.bic / Math.max(1, A.load); return p.mass < 0.5 ? { q: p.mode === 'push' ? 'Your hand rests on the scale and presses with nothing. What does the muscle behind do?' : 'Your hand is empty, elbow at ' + p.angle + '°. What does the biceps do?', o: ['it rests', 'it still pulls'], a: p.mode === 'push' ? 0 : 1, empty: 1 } : p.mode === 'push' ? { q: 'You push down on a scale with your hand. Which muscle does the work?', o: ['the biceps, in front', 'the triceps, behind', 'both the same'], a: 1, k } : { q: 'You hold ' + p.mass + ' kg in your hand, elbow at ' + p.angle + '°. How hard does the biceps pull?', o: ['less than that', 'the same', 'many times more'], a: k < 0.8 ? 0 : k < 1.6 ? 1 : 2, k }; }
    const T = S.trials, m = p.who === 'me' ? null : T.filter(t => t.caught), md = m ? m.reduce((u, t) => u + t.d, 0) / Math.max(1, m.length) : 0, miss = m ? T.length - m.length : 0; return p.who === 'me' ? { q: 'Your turn: a ruler will drop between the fingers. How far will it fall before you tap?', o: ['under 5 cm', '5 to ' + p.ruler + ' cm', 'over ' + p.ruler + ' cm: missed'], a: 1, me: 1 } : { q: (p.distract ? 'Now they are texting too. ' : p.sleep < 6 ? 'They slept only ' + p.sleep + ' hours. ' : '') + 'How far does the ruler fall before this person ' + (p.cue === 'sight' ? 'sees it and ' : p.cue === 'sound' ? 'hears a clap and ' : 'feels a tap and ') + 'catches it?', o: ['under 5 cm', '5 to ' + p.ruler + ' cm', 'often right through'], a: miss > T.length * 0.3 ? 2 : md < 0.05 ? 0 : 1 };
  }
  function evidence(S, A) {
    const p = S.p, r = S.ran || 0;
    if (p.setup === 'digestive') return S.ts >= Math.min(T_END, isFinite(S.amy.end) ? S.amy.end : T_END);
    if (p.setup === 'excretory') return S.ts >= KID.minutes * 60 - 1;
    if (p.setup === 'circulatory') return r > 5;
    if (p.setup === 'respiratory') return r > 6;
    if (p.setup === 'muscular') return r > 2.6;
    if (p.who === 'me') { const M = S.mine || []; if (M.length < 3) return false; const d = M.reduce((u, t) => u + t.d, 0) / M.length; A.a = d < 0.05 ? 0 : d <= p.ruler / 100 ? 1 : 2; return true; }
    return S.ts >= TRIAL_T * Math.min(5, S.trials.length);
  }
  const lay = g => a3().lay(g, 1, { over: 1 });
  const rim = (g, Ly, t, b) => a3().rim(g, Ly, 0, t, b), wide = (f, Ly) => a3().wide(f, Ly), av = (S, Ly) => a3().ask.avoid(S, Ly, Q(S)), box = Ly => ({ x: Ly.c[0][0] - Ly.R, y: Ly.c[0][1] - Ly.R, w: 2 * Ly.R, h: 2 * Ly.R });
  const hole = (S, g, Ly, o) => a3().porthole(S, g, Object.assign({ cx: Ly.c[0][0], cy: Ly.c[0][1], R: Ly.R }, o));
  const GOLD = '#FFD36B', BAD = '#FF9A8A';

  /* ---------- 1 · amylase and starch: the bath, the tube, and a drop of it in iodine each half minute ---------- */
  const DIAL = [-0.055, -0.131, 0.028], dialA = T => -2.2 + T / 80 * 4.4, TILE = [0.175, -0.045, 0];
  function wellsOf(S) { const p = S.p, st = Math.max(p.every, Math.ceil(Math.min(T_END, isFinite(S.amy.end) ? S.amy.end * 1.12 : T_END) / 12 / p.every) * p.every), out = []; for (let i = 0; i < 12; i++) out.push(said(S) >= 0 && i * st <= S.ts ? iodineOf(S.amy.at(i * st)[1])[1] : null); return { st, out }; }
  function drawDigest(S, g, Ly) {
    const p = S.p, G = g3(), rect = Ly.rect, live = said(S) >= 0, now = S.amy.at(S.ts), w = wellsOf(S); S._dg = { w: w.out, T: p.temp, s: now[1] };
    const sc = G.scene(S, 'digest', K => { K.lab({ w: 1.3, d: 0.8, turn: 0.7 }); const hp = K.hotplate({ at: [0, 0, 0] }), dial = K.group({ at: DIAL }); K.cyl(0.0135, 0.010, 'plastic', { in: dial, dir: [0, -1, 0], m: { color: '#22262D' } }); K.box([0.0022, 0.002, 0.009], 'matt', { in: dial, at: [0, -0.0105, 0.006], m: { color: '#FFB27A' } }); const bk = K.beaker(0.045, 0.105, { at: [0, 0.01, hp.top], scale: false }); bk.fill(0.082, '#BFE0EA', 0.22); const tb = K.testTube(0.0115, 0.125, { at: [-0.010, -0.004, hp.top + 0.006] }), th = K.thermometer(0.17, { at: [0.024, 0.018, hp.top + 0.008], rot: [0, 0.10, 0] }), tl = a3().spotTile(K, { at: TILE, rot: [0, 0, 0.06] }); tl.scale.setScalar(1.05); const dr = a3().dropper(K, { at: [0.285, 0.05, 0], label: 'IODINE', ink: '#8A4A16', glass: '#5A3416' }), pf = K.puffs(8, { at: [0, 0.01, hp.top + 0.10], spread: 0.03, rise: 0.10, size: 0.04, alpha: 0.10 }), bd = K.beaker(0.026, 0.05, { at: [-0.150, -0.05, 0], scale: false }); bd.fill(0.022, '#E8EEF0', 0.5); return s => { const o = s._dg; hp.heat(o.T); dial.rotation.y = dialA(o.T); tb.fill(0.055, '#EDF0E6', 0.28 + 0.4 * clamp(o.s / 1.5, 0, 1)); th.read(o.T, 0, 100); tl.set(o.w); pf.visible = o.T > 45; pf.step(s.t || 0); }; }, { id: 'digest', focus: [0.05, 0, 0.08], radius: 0.36, frame: wide(Ly.mainH ? [[-0.09, -0.13, 0], [0.25, 0.06, 0.22]] : [[-0.175, -0.13, 0], [0.245, 0.04, 0.215]], Ly), view: { theta: -1.44, phi: 0.34 } }); G.draw(g, S, sc, { rect, bg: '#141A24' });
    const a = dialA(p.temp), h = [DIAL[0] + Math.sin(a) * 0.010, DIAL[1] - 0.011, DIAL[2] + Math.cos(a) * 0.010]; G.handle(g, S, h, 'temp', { r: 13 }); G.labels(g, S, [{ at: h, text: p.temp + ' °C', sub: Ly.nar ? '' : 'turn the dial', side: 'l', r: 14, colour: GOLD }, { at: [-0.010, -0.01, 0.13], text: 'starch and spit', sub: Ly.nar ? '' : 'its helper: amylase', side: 'l', r: 14 }, { at: [TILE[0], TILE[1] - 0.05, 0.01], text: 'a drop every ' + fmtT(w.st), sub: Ly.nar ? '' : 'in iodine: dark means starch', side: 'b', r: 12 }], { rect, avoid: av(S, Ly) });
    const rate = amyRate(p, now[1], now[2]); S._am = { active: live ? now[2] : 1, phase: S.cutN || 0, free: live ? clamp((p.starch - now[1]) / p.starch, 0, 1) * 42 : 0, rate: live ? rate : 0, t: S.t || 0 }; const cam = hole(S, g, Ly, { id: 'amy', key: 'amy', bg: '#142230', cam: { theta: -1.44, phi: 0.18, dist: 21, target: [0.4, 0, 0] }, scene: { focus: [0, 0, 0], radius: 6, env: 0.65, key: 2.4 }, build: K => { K.fluid('#33586E', '#0C1A26'); const c = a3().amylase(K); return s => c.set(s._am); } }); if (!Ly.nar) G.labels(g, S, [{ at: [0, -0.6, 2.2], text: 'amylase', sub: live && now[2] < 0.3 ? 'its shape is ruined' : 'cuts the chain', side: 't', colour: live && now[2] < 0.3 ? BAD : null }, { at: [-3, -0.3, 0], text: 'starch', sub: 'a chain of sugars', side: 'b' }, live && now[1] < p.starch * 0.8 && { at: [3.5, -0.5, -1.5], text: 'sugar', side: 'b' }], { cam, rect: box(Ly) }); rim(g, Ly, 'in the tube, a million times bigger', [2, Ly.R / 5.2, '2 nm']);
  }

  /* ---------- 2 · the kidney, opened; what it lets go, collected every half hour ---------- */
  const uCol = osm => { const u = clamp((osm - 50) / 900, 0, 1); return a3().mixHex('#F6F2C4', '#E0A21E', Math.pow(u, 0.7)); };
  function drawKidney(S, g, Ly) {
    const p = S.p, G = g3(), rect = Ly.rect, live = said(S) >= 0, m = S.ts / 60, c = S.kid.at(m); S._kd = { V: live ? c.V : 0.6, col: uCol(c.Uosm), fill: S.kid.samples.map((q, i) => live ? clamp((m - i * 30) / 30, 0, 1) * q.vol : 0), cols: S.kid.samples.map(q => uCol(q.osm)), glass: p.kind === 'none' ? 0 : live ? Math.max(0, p.drink * (1 - m / 12)) : p.drink };
    const sc = G.scene(S, 'kidney', K => { K.lab({ w: 4.6, d: 2.4, turn: 0.6, top: 'wood' }); const k = a3().kidneyCut(K, { at: [-0.42, 0.1, 0.98] }); K.rod([-0.95, 0.24, 0], [-0.95, 0.24, 1.55], 0.018, 'steel'); K.rod([-0.95, 0.24, 1.42], [-0.46, 0.20, 1.42], 0.012, 'steel'); K.cyl(0.10, 0.02, 'castIron', { at: [-0.95, 0.24, 0] }); K.tube([[-0.12, 0.10, 0.38], [-0.12, 0.08, 0.33], [-0.12, 0.05, 0.30]], 0.020, 'glass', { order: 4, m: { opacity: 0.3 } }); const cy = Array.from({ length: 8 }, (_, i) => { const h = K.group({ at: [-0.86 + i * 0.205, -0.30, 0] }), b = K.beaker(0.066, 0.36, { in: h, scale: false }); for (let j = 1; j <= 6; j++) K.box([0.030, 0.003, 0.0028], 'matt', { in: h, at: [0.0, -0.0665, 0.012 + j * 0.05], bevel: 0, m: { color: '#22303E' } }); return b; }); const gl = K.group({ at: [0.98, 0.10, 0] }), w = K.beaker(0.13, 0.40, { in: gl, scale: false }); return s => { const o = s._kd; k.set(s.t || 0, o.V, o.col); cy.forEach((b, i) => b.fill(Math.max(0.0005, Math.min(0.345, o.fill[i] * 0.0011)), o.cols[i], 0.75)); w.fill(Math.max(0.0005, o.glass / 2 * 0.36), s.p.kind === 'saline' ? '#D9E4EA' : '#A8DCF2', 0.45); }; }, { id: 'kidney', focus: [0, 0, 0.7], radius: 1.7, frame: wide([[-1.02, -0.3, -0.14], [Ly.mainH ? 0.75 : 1.10, 0.2, 1.52]], Ly), view: { theta: -1.52, phi: 0.16 } }); G.draw(g, S, sc, { rect, bg: '#8A9BA6' });
    const h = [0.98, -0.04, 0.012 + S._kd.glass / 2 * 0.36]; if (p.kind !== 'none' && !Ly.nar) G.handle(g, S, h, 'drink', { r: 14 }); const L = [{ at: [-0.42 - 0.2, 0, 1.18], text: 'a kidney, cut open', sub: Ly.nar ? '' : 'filters 180 L of blood fluid a day', side: 'l', r: 10 }, !Ly.nar && { at: [0.12, 0.08, 1.08], text: 'blood in', side: 'r', colour: '#FF8A80' }, !Ly.nar && { at: [0.14, 0.12, 0.96], text: 'cleaned blood out', side: 'r', colour: '#8FB4FF' }, { at: [-0.12, 0, 0.55], text: 'urine', sub: Ly.nar ? '' : live ? c.V.toFixed(1) + ' mL a minute' : 'drips down this tube', side: 'r', colour: '#F6D23A' }, { at: [-0.86 + 0.205 * clamp(Math.floor(m / 30), 0, 7), -0.36, -0.01], text: live ? fmtH(Math.min(240, m)) : 'one cylinder', sub: Ly.nar ? '' : 'a new one each half hour', side: 'b', r: 10 }]; if (p.kind !== 'none' && !Ly.nar) L.push({ at: h, text: 'you drink ' + p.drink.toFixed(1) + ' L', sub: 'drag the level', side: 't', r: 15, colour: GOLD }); G.labels(g, S, L, { rect, avoid: av(S, Ly) });
    const dv = clamp(c.adh / (c.adh + 0.6), 0, 1); S._du = { doors: dv, t: S.t || 0 }; const cam = hole(S, g, Ly, { id: 'duct', key: 'duct', bg: '#2A1814', cam: { theta: -1.5, phi: 0.10, dist: 3.5, target: [0.06, 0, 0] }, scene: { focus: [0, 0, 0], radius: 1.1, env: 0.65, key: 2.4 }, build: K => { K.fluid('#8A5A48', '#22120E'); const c2 = a3().kidneyDuct(K); return s => c2.set(s._du); } }); if (!Ly.nar) G.labels(g, S, [{ at: [-0.30, -0.04, 0.35], text: 'water doors', sub: Math.round(dv * 100) + ' % open', side: 'l', colour: '#8FD0FF' }, { at: [0, -0.04, -0.62], text: 'to the bladder', side: 'b' }, { at: [0.71, 0, 0.5], text: 'blood', side: 't' }], { cam, rect: box(Ly) }); rim(g, Ly, 'its last tube: ADH opens the water doors');
  }

  /* ---------- 3 · the pump, and one of its own arteries laid open ---------- */
  function drawFlow(S, g, Ly) {
    const p = S.p, G = g3(), rect = Ly.rect, live = said(S) >= 0, f = branchFlow(p) / branchFlow(p, 0); S._ar = { n: p.narrow / 100, len: p.slen, dist: S.run || 0 };
    const sc = G.scene(S, 'artery', K => { K.fluid('#7A3A38', '#1E0C10'); const c = a3().arteryOpen(K); S._ao = c; return s => c.set(s._ar); }, { id: 'artery', focus: [0, 0, 0], radius: 1.6, env: 0.6, key: 2.5, frame: wide([[-1.16, -0.1, -0.86], [1.16, 0.1, 0.94]], Ly), view: { theta: -1.46, phi: 0.20 } }); G.draw(g, S, sc, { rect, bg: '#1E0C10' }); const r0 = S._ao.rad(0, p.narrow / 100, p.slen), h = [0, -0.02, r0]; G.handle(g, S, h, 'narrow', { r: 14 });
    G.labels(g, S, [{ at: h, text: p.narrow < 5 ? 'pull down: add a lump' : 'fatty lump', sub: Ly.nar ? '' : 'closes ' + p.narrow + ' % of the width', side: 't', r: 15, colour: GOLD }, { at: [-0.85, -0.02, -0.48], text: 'artery wall', side: 'b' }, { at: [0.72, -0.1, -0.1], text: live && !early(S) ? (branchFlow(p) < 1 ? 'under 1' : Math.round(branchFlow(p))) + ' mL a minute' : 'red blood cells', sub: Ly.nar ? '' : live && !early(S) ? (f < 0.01 ? 'under 1' : Math.round(f * 100)) + ' % of an open artery' : 'carry the oxygen', side: 'b', colour: live && !early(S) && f < 0.6 ? BAD : null }], { rect, avoid: av(S, Ly) });
    S._hc = [S.beatN || 0, S.beat || 0]; const cam = hole(S, g, Ly, { id: 'heart', key: 'hcut', bg: '#241014', cam: { theta: -1.53, phi: 0.06, dist: 2.2, target: [0.0, 0, 0.11] }, scene: { focus: [0, 0, 0], radius: 0.8, env: 0.65, key: 2.4 }, build: K => { K.fluid('#7A4446', '#1E0C10'); const c = a3().heartCut(K, {}); return s => c.step(...s._hc); } }); if (!Ly.nar) G.labels(g, S, [{ at: [-0.12, -0.01, -0.09], text: 'to the lungs', side: 'l', r: 30, colour: '#8FB4FF' }, { at: [0.10, -0.01, -0.08], text: 'to the body', side: 'r', r: 40, colour: '#FF9A8A' }, { at: [0.08, 0, 0.16], text: 'valve', side: 'r', r: 40 }], { cam, rect: box(Ly) }); rim(g, Ly, 'the pump: ' + (live && !early(S) ? cardiacOut(p).toFixed(1) + ' L a minute' : p.hr + ' beats a minute'));
  }

  /* ---------- 4 · the bell jar, and the chest it stands for ---------- */
  function drawLung(S, g, Ly) {
    const p = S.p, G = g3(), rect = Ly.rect, live = said(S) >= 0, mx = RESP[p.model].maxPull, jar = p.model === 'jar', pl = live ? pullAt(p, S.ts) : 0, B = boyle(p, pl), full = boyle(Object.assign({}, p, { hole: false }), mx).vb, dir = live ? Math.sin(TAU * p.rate / 60 * S.ts) : 0; S._rs = { pull: pl / 100, fill: clamp(B.vb / Math.max(0.01, full), 0, 1), hole: p.hole, dir, t: S.ts, dP: B.dP }; S._ch = [clamp(pl / mx, 0, 1), p.hole];
    const mkJar = K => { K.lab({ w: 1.3, d: 0.8, turn: 0.5 }); const c = a3().bellJar(K); S._bj = c; const mt = K.meter('PRESSURE IN THE JAR', { at: [-0.150, -0.03, 0], rot: [0, 0, -0.14], w: 0.092, h: 0.058 }); return s => { c.set(s._rs); mt.show(s._rs.dP < -0.5 ? '−' + Math.abs(s._rs.dP).toFixed(0) : '0', 'Pa', '#7CF0B0'); }; }, mkCh = K => { K.fluid('#51647E', '#121A26'); const c = a3().chest(K); return s => c.set(...s._ch); }, oJ = { id: 'jar', focus: [0, 0, 0.15], radius: 0.32, frame: wide([[-0.205, -0.05, 0], [0.115, 0.05, 0.345]], Ly), view: { theta: -1.46, phi: 0.12 } }, oC = { id: 'chest', focus: [0, 0, 1.3], radius: 0.36, env: 0.62, key: 2.4, light: [-0.5, -0.9, 0.8], frame: wide([[-0.21, -0.1, 1.04], [0.21, 0.08, 1.60]], Ly), view: { theta: -1.40, phi: 0.10 } };
    const sc = G.scene(S, jar ? 'jar' : 'chest', jar ? mkJar : mkCh, jar ? oJ : oC); G.draw(g, S, sc, { rect, bg: jar ? '#141A24' : '#121A26' }); const h = jar ? (S._bj && S._bj.knob) || [0, -0.004, 0.08] : [0, -0.09, 1.10 - 0.02 * S._ch[0]]; G.handle(g, S, h, 'pull', { r: 14 });
    G.labels(g, S, [{ at: h, text: jar ? 'pull the sheet down' : 'the diaphragm', sub: Ly.nar ? '' : jar ? 'it goes down ' + p.pull.toFixed(1) + ' cm' : 'a sheet of muscle, moves ' + p.pull.toFixed(1) + ' cm', side: jar ? 'r' : 'b', r: 15, colour: GOLD }, jar ? { at: [-0.030, -0.01, 0.185], text: 'balloons', sub: Ly.nar ? '' : 'stand for the lungs', side: 'l', r: 40 } : { at: [-0.08, -0.05, 1.34], text: 'lungs', sub: Ly.nar ? '' : live ? (B.vb * 1000).toFixed(0) + ' mL of air in' : '', side: 'l', r: 60 }, !jar && !Ly.nar && { at: [0.13, -0.03, 1.24], text: 'ribs', side: 'r', r: 40 }, jar && !Ly.nar && { at: [0, 0, 0.32], text: 'outside air', sub: p.hole ? '' : 'the only way in', side: 'r', r: 14 }, jar && p.hole && { at: [-0.059, -0.016, 0.165], text: 'a hole', side: 'l', r: 14, colour: BAD }], { rect, avoid: av(S, Ly) });
    if (jar) { hole(S, g, Ly, { id: 'ch', key: 'chest', bg: '#121A26', cam: { theta: -1.40, phi: 0.08, dist: 1.22, target: [0, 0, 1.30] }, scene: oC, build: mkCh }); rim(g, Ly, S._done || S._free ? 'your chest does the same' : 'a real chest'); } else { hole(S, g, Ly, { id: 'jr', key: 'jar', bg: '#141A24', cam: { theta: -1.46, phi: 0.12, dist: 0.62, target: [0, 0, 0.19] }, scene: oJ, build: mkJar }); rim(g, Ly, S._done || S._free ? 'the bell-jar model does the same' : 'a model of a chest'); }
  }

  /* ---------- 5 · the elbow, a lever worked by two muscles ---------- */
  function drawArm(S, g, Ly) {
    const p = S.p, G = g3(), rect = Ly.rect, live = said(S) >= 0 || !Q(S), A = armForces(p), e = live ? clamp((S.ran || 0) / 0.8, 0, 1) : 0, push = p.mode === 'push'; S._al = { angle: p.angle * Math.PI / 180, ins: p.ins / 100, bic: push ? 0 : e * clamp(A.bic / 900, 0.12, 1), tri: push ? e : 0, mass: p.mass, mode: p.mode };
    const mk = K => { K.fluid('#51647E', '#121A26'); const c = a3().armLever(K); S._ar4 = c; return s => c.set(s._al); }, sc = G.scene(S, 'arm', mk, { id: 'arm' + (p.angle > 125 ? 'l' : ''), focus: [0.1, 0, 0.1], radius: 0.5, env: 0.62, key: 2.5, light: [-0.5, -0.9, 0.8], frame: wide([[-0.16, -0.05, p.angle > 125 ? -0.50 : -0.22], [0.42, 0.05, 0.40]], Ly), view: { theta: -1.50, phi: 0.08 } }); G.draw(g, S, sc, { rect, bg: '#121A26' }); const o = S._ar4, h = [o.hand[0], -0.03, o.hand[2]]; G.handle(g, S, h, 'hand', { r: 14 }); S._elbow = G.at(S, [0, 0, 0]);
    const wb = !live ? 'the front muscle' : push ? 'resting' : S._done ? Math.round(A.bic) + ' N' : live ? 'pulling…' : 'the front muscle', wt = !live ? 'the back muscle' : !push ? 'resting' : S._done ? Math.round(A.tri) + ' N' : 'can only pull the arm straight'; G.labels(g, S, [{ at: o.biMid, text: 'biceps', sub: Ly.nar ? '' : wb, side: p.angle < 60 ? 'l' : 'r', r: p.angle < 60 ? 70 : 40, colour: !push && live ? '#FF9A8A' : null }, { at: o.triMid, text: 'triceps', sub: Ly.nar ? '' : wt, side: 'l', r: 40, colour: push && live ? '#FF9A8A' : null }, { at: h, text: 'bend the elbow', sub: Ly.nar ? '' : p.angle + '°', side: 't', r: 15, colour: GOLD }, { at: push ? [o.hand[0], -0.05, o.hand[2] - 0.03] : o.load, text: push ? 'a scale: ' + p.mass + ' kg' : p.mass + ' kg', sub: Ly.nar ? '' : Math.round(A.load) + ' N ' + (push ? 'pressed down' : 'of weight'), side: p.angle < 60 && !push ? 'r' : 'b' }, !Ly.nar && { at: [0, -0.03, 0], text: 'elbow', sub: 'the turning point', side: 'b', r: 18 }], { rect, avoid: av(S, Ly) });
    const cam = hole(S, g, Ly, { id: 'elb', key: 'arm', bg: '#121A26', cam: { theta: -1.50, phi: 0.08, dist: 0.46, target: [0.030, 0, 0.012] }, build: mk }); const E0 = G.at(S, [0, 0, 0], cam), I = G.at(S, o.I, cam), ctx = g.ctx; if (E0.ok && I.ok) { ctx.save(); ctx.beginPath(); ctx.arc(Ly.c[0][0], Ly.c[0][1], Ly.R, 0, TAU); ctx.clip(); ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(E0.x, E0.y); ctx.lineTo(I.x, I.y); ctx.stroke(); [E0, I].forEach(q => { ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(q.x, q.y, 4.5, 0, TAU); ctx.fill(); }); ctx.restore(); } if (!Ly.nar) G.labels(g, S, [{ at: o.I.map(v => v * 0.5), text: p.ins.toFixed(1) + ' cm', sub: 'the hand is 35 cm out', side: 'b', r: 16, colour: GOLD }], { cam, rect: box(Ly) }); rim(g, Ly, 'where the biceps holds the bone');
  }

  /* ---------- 6 · the ruler drop: yours, or someone else's ---------- */
  const PATH_N = { sight: 'eye', sound: 'ear', touch: 'skin of the arm' };
  function dropNow(S) { const p = S.p; if (p.who === 'me') { const m = S.me || { st: 'ready', tf: 0 }; return { fall: Math.min(0.5, 0.5 * g0 * m.tf * m.tf), closed: m.st === 'caught' || m.st === 'missed', st: m.st, last: m.last }; } const D = dropState(S); return { fall: Math.min(0.5, D.fall), closed: D.closed, st: D.released ? D.closed ? 'caught' : 'falling' : 'ready', tr: D.tr, k: D.k, tf: D.tf }; }
  function drawRuler(S, g, Ly) {
    const p = S.p, G = g3(), rect = Ly.rect, live = said(S) >= 0, d = live ? dropNow(S) : { fall: 0, closed: false, st: 'ready' }; S._rd = { fall: d.fall, close: d.closed ? 1 : 0, len: p.ruler };
    const sc = G.scene(S, 'ruler', K => { K.lab({ w: 1.6, d: 1.0, turn: 0.5 }); const h = K.group({ at: [0, 0, 0.30] }); h.rotation.z = 0.98; const T = K.root; const c = a3().rulerDrop(K); K.root.remove(c.g); h.add(c.g); return s => c.set(s._rd); }, { id: 'ruler' + p.ruler, focus: [0.05, 0, 0.3], radius: 0.42, frame: wide([[-0.12, -0.05, 0.20], [0.24, 0.05, p.ruler > 30 ? 0.94 : 0.72]], Ly), view: { theta: -1.40, phi: 0.10 } }); G.draw(g, S, sc, { rect, bg: '#141A24' });
    const h = [0.0, -0.03, 0.315]; if (p.who === 'me' && live) G.handle(g, S, h, 'catch', { r: 34 }); G.labels(g, S, [p.who === 'me' && live ? { at: h, text: { ready: 'wait for it…', falling: 'TAP!', caught: 'caught at ' + (d.last ? (d.last.d * 100).toFixed(1) + ' cm' : ''), missed: 'missed it', early: 'too soon!' }[d.st], sub: Ly.nar ? '' : { ready: 'tap the ring when it falls', caught: d.last ? Math.round(d.last.t * 1000) + ' thousandths of a second' : '', missed: 'it fell right through', early: 'wait until it moves' }[d.st] || '', side: 'r', r: 40, colour: GOLD } : { at: [0.045, 0.0, 0.33], text: d.closed ? (d.tr && !d.tr.caught ? 'missed' : 'caught at ' + (d.fall * 100).toFixed(1) + ' cm') : d.st === 'falling' ? 'falling…' : 'finger and thumb open, ready', side: 'r', r: 50 }, !Ly.nar && { at: [-0.012, -0.008, 0.30 + p.ruler / 100 * 0.8 - d.fall], text: 'ruler', sub: 'zero at the fingers', side: 'l', r: 20 }], { rect, avoid: av(S, Ly) });
    // the message's road: sense → brain → spine → hand
    const mk = K => { K.fluid('#3E5470', '#0C1420'); const B = a3().body(K, { show: ['nerv'], open: { trunk: false, head: false }, h: 0.0085, skinM: { emissive: '#4E6E8C', emissiveIntensity: 0.55, transparent: true, opacity: 0.22, depthWrite: false } }); B.skin.castShadow = false; B.skin.renderOrder = 6; const C = [[0.033, -0.09, 1.682], [0.02, -0.03, 1.69], [0.0, 0.03, 1.69], [0.02, -0.02, 1.735], [0, 0.028, 1.60], [0, 0.05, 1.44], [0.10, 0.02, 1.425], [0.17, 0.02, 1.38], [0.24, 0.03, 1.12], [0.29, 0.0, 0.85]], c = a3().curveOf(K, C), p2 = K.glow('#FFF2A0', 0.16, { at: C[0], alpha: 1 }); K.tube(C, 0.0032, 'glow', { cast: false, m: { color: '#FFD36B' } }); return s => { const q = c.getPointAt(clamp(s._sig, 0, 1)); p2.position.set(q.x, q.y - 0.02, q.z); p2.material.opacity = s._sig > 0.001 && s._sig < 1 ? 1 : 0; B.set({}); }; }; const rt = p.who === 'me' ? 0.25 : d.tr ? d.tr.t : 0.2, tf = p.who === 'me' ? (S.me || {}).tf || 0 : d.tf || 0; S._sig = live ? clamp(tf / rt, 0, 1) : 0; const cam = hole(S, g, Ly, { id: 'nerv', key: 'nervb', bg: '#0C1420', cam: { theta: -1.36, phi: 0.06, dist: 2.35, target: [0.10, 0, 1.34] }, scene: { focus: [0, 0, 1.2], radius: 0.8, env: 0.62, key: 2.3 }, build: mk }); if (!Ly.nar) G.labels(g, S, [{ at: [0.0, -0.02, 1.73], text: 'the brain decides', side: 't' }, { at: [0.28, 0, 0.88], text: 'fingers', side: 'b' }], { cam, rect: box(Ly) }); rim(g, Ly, 'the message’s road: ' + PATH_N[p.cue] + ', brain, hand');
  }

  function drawStage(S, g) {
    const p = S.p, K = kit(), ctx = g.ctx; if (S._ask !== askKey(p)) setup(S); if (!K || !g3() || !a3() || g.w < 160 || g.h < 160) return; const Ly = lay(g, S), A = Q(S); ctx.fillStyle = '#07090E'; ctx.fillRect(0, 0, g.w, g.h);
    ({ digestive: drawDigest, excretory: drawKidney, circulatory: drawFlow, respiratory: drawLung, muscular: drawArm, nervous: drawRuler })[p.setup](S, g, Ly); a3().ask.pills(S, g, Ly, A); const H = headerOf(S); K.header(g, H[0], H[1]);
  }

  const ttl = S => ({ digestive: 'Spit and starch in a warm bath', excretory: 'A kidney, and four hours of urine', circulatory: S.p.narrow < 5 ? 'The heart and one of its own arteries' : 'A heart artery with a fatty lump', respiratory: S.p.model === 'jar' ? 'Two balloons in a jar' : 'A real chest', muscular: 'The elbow and its two muscles', nervous: 'The ruler-drop test' })[S.p.setup];
  function headerOf(S) {
    const p = S.p, A = Q(S), k = said(S), join = (...a) => a.filter(Boolean).join(' · '), done = S._done, mine = '', you = '';
    if (p.setup === 'digestive') { const e = S.amy.end, now = S.amy.at(S.ts); if (k < 0) return [ttl(S), 'nothing is mixed until you answer']; if (!done) return [fmtT(S.ts) + ': ' + Math.round(now[1] / p.starch * 100) + ' % of the starch is left', join(you, 'watch the drops in the tile')]; return isFinite(e) ? ['All the starch was sugar after ' + fmtT(e) + ' at ' + p.temp + ' °C', join(mine, 'at body heat: ' + fmtT(A.ref))] : [p.temp > 50 || p.boiled ? 'Heat ruined the amylase: ' + Math.round(now[1] / p.starch * 100) + ' % of the starch is still there' : 'After 30 minutes ' + Math.round(now[1] / p.starch * 100) + ' % of the starch is still there', join(mine, p.temp > 50 || p.boiled ? 'its shape is lost, and cooling will not bring it back' : p.temp < 20 ? 'cold only slows it: warm it and it works again' : 'the acid stops it working')]; }
    if (p.setup === 'excretory') { const c = S.kid.at(S.ts / 60); if (k < 0) return [ttl(S), 'answer first · then collect it for 4 hours']; if (!done) return [fmtH(S.ts / 60) + ': ' + c.urine.toFixed(0) + ' mL collected, ' + c.V.toFixed(1) + ' mL a minute', join(you, c.Uosm < 200 ? 'pale and watery' : c.Uosm > 600 ? 'dark and strong' : 'yellow')]; if (p.kind === 'none') return ['In 4 hours: ' + c.urine.toFixed(0) + ' mL of urine', join(mine, p.adh === 'none' ? 'without ADH the water doors stay shut and water is lost' : 'the kidney saved the water')]; return [Math.round(clamp(A.E.share, 0, 2) * 100) + ' % of the drink came out as extra urine: ' + Math.max(0, A.E.a - A.E.b).toFixed(0) + ' mL', join(mine, p.kind === 'saline' ? 'salt water does not thin the blood, so ADH keeps it in' : p.adh === 'max' ? 'ADH held the water in' : A.E.share < 1 / 3 ? 'too little to thin the blood much, so the body keeps most of it' : 'thin blood stops ADH, the doors shut, the water leaves')]; }
    if (p.setup === 'circulatory') { const f = branchFlow(p) / branchFlow(p, 0); if (k < 0) return [ttl(S), 'the blood waits for your answer']; if (!done) return ['Watch the blood cells crowd through', you]; return p.narrow < 5 ? ['It pumps ' + cardiacOut(p).toFixed(1) + ' litres a minute: ' + p.hr + ' beats of ' + p.sv + ' mL', join(mine, 'all your blood goes round in ' + (5 / cardiacOut(p) * 60).toFixed(0) + ' s')] : [(f < 0.01 ? 'Less than 1' : Math.round(f * 100)) + ' % still gets through with ' + p.narrow + ' % of the width closed', join(mine, f > 0.8 ? 'a short lump hides well: no pain yet' : 'past about 70 %, the flow falls fast', p.hr > 100 ? 'and the heart needs more now' : '')]; }
    if (p.setup === 'respiratory') { const B = boyle(p, p.pull); if (k < 0) return [ttl(S), p.model === 'jar' ? 'the sheet waits for your answer' : 'the chest waits for your answer']; if (!done) return ['Down… and up. Watch the ' + (p.model === 'jar' ? 'balloons and the pressure' : 'ribs, the diaphragm and the lungs'), you]; return p.hole ? ['No air goes in: it leaks through the hole and the pressure stays the same', join(mine, 'the lungs cannot suck')] : p.comp !== 'normal' ? [(B.vb * 1000).toFixed(0) + ' mL comes in; healthy ones would take ' + (boyle(Object.assign({}, p, { comp: 'normal' }), p.pull).vb * 1000).toFixed(0) + ' mL', join(mine, p.comp === 'stiff' ? 'stiff ones are hard to stretch, so each breath is small' : 'floppy ones stretch too easily, and do not spring back well')] : ['More room, less pressure: ' + (B.vb * 1000).toFixed(0) + ' mL of outside air pushes in', join(mine, 'the pressure falls by ' + Math.abs(B.dP).toFixed(0) + ' Pa', 'the lungs do not suck')]; }
    if (p.setup === 'muscular') { const F = armForces(p);  if (k < 0) return [ttl(S), 'the muscles wait for your answer']; if (!done) return ['The muscle shortens and thickens…', you]; if (A.empty) return p.mode === 'push' ? ['Nothing pressed: the triceps rests', 'add some weight to push with'] : ['An empty hand: the biceps still pulls ' + Math.round(F.bic) + ' N', 'the forearm itself has weight, and something must hold it up']; return p.mode === 'push' ? ['The triceps pulls ' + Math.round(F.tri) + ' N; the biceps rests', join(mine, 'muscles only pull, so every joint has a pair')] : ['The biceps pulls ' + Math.round(F.bic) + ' N, ' + (F.bic / F.load).toFixed(1) + ' times the weight', join(mine, 'it holds the bone ' + p.ins + ' cm from the elbow; the load is 35 cm out')]; }
    if (p.who === 'me') { const M = S.mine || []; if (k < 0) return [ttl(S), 'answer, then get ready to tap']; if (!done) return ['Watch the ruler. Tap the ring the moment it moves', join('catch ' + Math.min(3, M.length + 1) + ' of 3', M.length ? 'last: ' + (M[M.length - 1].d * 100).toFixed(1) + ' cm' : you)]; const d = M.reduce((u, t) => u + t.d, 0) / M.length, t = M.reduce((u, q) => u + q.t, 0) / M.length; return ['You take about ' + t.toFixed(2) + ' s: the ruler falls ' + (d * 100).toFixed(0) + ' cm', join(mine, M.length + ' tries', 'most people: 0.20 to 0.30 s by tapping')]; }
    const T = S.trials, c = T.filter(t => t.caught), md = c.reduce((u, t) => u + t.d, 0) / Math.max(1, c.length); if (k < 0) return [ttl(S), 'the ruler waits for your answer']; if (!done) return ['Drop ' + (dropState(S).k + 1) + ', shown four times slower than life', you]; return ['Caught at ' + (md * 100).toFixed(1) + ' cm on average: ' + tOfD(md).toFixed(2) + ' s to react', join(mine, (T.length - c.length) + ' of ' + T.length + ' missed', p.distract ? 'a busy brain decides more slowly' : p.sleep < 6 ? 'a tired brain decides more slowly' : 'most of that time is the brain deciding')];
  }

  /* ============================================================
     PLOTS
     ============================================================ */
  /* a graph drawn from the model would give the answer away: it waits for the evidence */
  const mine4 = p => p.setup === 'nervous' && p.who === 'me', triesOf = S => mine4(S.p) ? (S.mine || []).map(m => ({ t: m.t, d: m.d, caught: m.d <= S.p.ruler / 100 })) : S.trials;   // the student’s own tries, never someone else’s
  const early = S => { const p = S.p; return !!Q(S) && !S._done && !S._free && !(mine4(p) && said(S) >= 0); };
  function plot1(S, g) {
    if (early(S)) return a3().ask.hold(g);
    const p = S.p, K = kit();
    if (p.setup === 'digestive') {
      const A = S.amy, Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'starch left' }, { c: '#8FD4FA', label: 'enzyme active', dash: [4, 3] }, { c: '#C9D4EA', label: 'samples', dot: true }]);
      const P = g.Plot({ xmin: 0, xmax: 30, ymin: 0, ymax: Math.max(1.05, p.starch * 1.05), pad: { t: Kk.t }, xlabel: 'minutes', ylabel: 'starch, %', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(1) }).frame();
      P.clip(() => { P.line(A.out.filter((_, i) => i % 6 === 0).map(q => [q[0] / 60, q[2] * Math.max(1, p.starch)]), '#8FD4FA', 1.3, [4, 3]); P.line(A.out.filter((q, i) => i % 4 === 0 && q[0] <= S.ts).map(q => [q[0] / 60, q[1]]), '#FFD66B', 2.5); P.line(A.out.filter((q, i) => i % 8 === 0 && q[0] > S.ts).map(q => [q[0] / 60, q[1]]), 'rgba(255,214,107,.3)', 1.2); for (let k = 1; k <= 12; k++) { const t = k * p.every; if (t <= S.ts) P.dot(t / 60, A.at(t)[1], 4, iodineOf(A.at(t)[1])[1], '#C9D4EA'); } P.hline(0.02, 'rgba(255,138,128,.5)', [2, 3]); });
      Kk.draw(P); return;
    }
    if (p.setup === 'excretory') {
      const K2 = S.kid, ghost = p.kind === 'water' ? kidneyRun(Object.assign({}, p, { kind: 'saline' })) : kidneyRun(Object.assign({}, p, { kind: 'water' })), Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'urine flow' }, { c: 'rgba(201,212,234,.5)', label: p.kind === 'water' ? 'same volume of saline' : 'same volume of water', dash: [4, 3] }]);
      const top = Math.max(2, ...K2.out.map(q => q.V), ...ghost.out.map(q => q.V)) * 1.1;
      const P = g.Plot({ xmin: 0, xmax: 240, ymin: 0, ymax: top, pad: { t: Kk.t }, xlabel: 'minutes after drinking', ylabel: 'urine, mL/min', xticks: [0, 30, 60, 90, 120, 150, 180, 210, 240], xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(ghost.out.filter((_, i) => i % 4 === 0).map(q => [q.t, q.V]), 'rgba(201,212,234,.5)', 1.3, [4, 3]); P.line(K2.out.filter((q, i) => i % 2 === 0 && q.t <= S.ts / 60).map(q => [q.t, q.V]), '#FFD66B', 2.5); const c = K2.at(S.ts / 60); P.dot(c.t, c.V, 5, '#FFD66B', '#0B0F18'); });
      Kk.draw(P); return;
    }
    if (p.setup === 'circulatory') {
      const Kk = K.plotKey(g, [{ c: '#FF8A80', label: 'pressure in the aorta' }, { c: 'rgba(201,212,234,.5)', label: 'mean', dash: [4, 3] }]);
      const per = 60 / p.hr, ts = []; for (let t = 0; t <= 3; t += 0.01) ts.push(t);
      const wave = t => { const u = (t % per) / per, sys = 0.35; return meanP(p) - pulseP(p) / 2 + pulseP(p) * (u < sys ? Math.sin(u / sys * Math.PI / 2) : Math.exp(-(u - sys) / 0.35) * (1 - 0.08 * Math.exp(-Math.pow((u - sys - 0.04) / 0.02, 2)))); };
      const P = g.Plot({ xmin: 0, xmax: 3, ymin: 0, ymax: 220, pad: { t: Kk.t }, xlabel: 's', ylabel: 'mmHg', xfmt: v => v.toFixed(1), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(ts.map(t => [t, wave(t)]), '#FF8A80', 2.4); P.hline(meanP(p), 'rgba(201,212,234,.5)', [4, 3]); P.hline(120, 'rgba(255,214,107,.25)', [2, 3]); P.hline(80, 'rgba(255,214,107,.25)', [2, 3]); });
      Kk.draw(P); return;
    }
    if (p.setup === 'respiratory') {
      const Kk = K.plotKey(g, [{ c: '#8FD4FA', label: 'air into the ' + (p.model === 'jar' ? 'balloons' : 'lungs') + ' (spirometer)' }]);
      const top = Math.max(50, boyle(Object.assign({}, p, { hole: false }), p.pull).vb * 1000 * 1.3), t1 = Math.max(10, S.ts);
      const P = g.Plot({ xmin: t1 - 10, xmax: t1, ymin: 0, ymax: top, pad: { t: Kk.t }, xlabel: 's', ylabel: 'mL', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(S.spiro.map(q => [q[0], q[1]]), '#8FD4FA', 2.4); });
      Kk.draw(P); return;
    }
    if (p.setup === 'muscular') {
      const Kk = K.plotKey(g, [{ c: '#FF8A80', label: 'biceps force, ' + p.mass + ' kg held' }, { c: '#8FB4FF', label: 'the load', dash: [4, 3] }]);
      const as = []; for (let a = 20; a <= 175; a += 2.5) as.push(a);
      const hold = Object.assign({}, p, { mode: 'hold' }), top = Math.max(200, ...as.map(a => armForces(Object.assign({}, hold, { angle: a })).bic)) * 1.1;
      const P = g.Plot({ xmin: 20, xmax: 175, ymin: 0, ymax: top, pad: { t: Kk.t }, xlabel: 'elbow angle, °', ylabel: 'N', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(as.map(a => [a, armForces(Object.assign({}, hold, { angle: a })).bic]), '#FF8A80', 2.4); P.hline(p.mass * g0, '#8FB4FF', [4, 3]); P.dot(p.angle, armForces(hold).bic, 5.5, '#FF8A80', '#0B0F18'); });
      Kk.draw(P); return;
    }
    const T = triesOf(S), Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'any falling ruler' }, { c: '#8FD4FA', label: mine4(p) ? 'your tries: ' + T.length : 'this person', dot: true }]);
    const ts = []; for (let t = 0; t <= 0.45; t += 0.005) ts.push(t);
    const P = g.Plot({ xmin: 0, xmax: 0.45, ymin: 0, ymax: 100, pad: { t: Kk.t }, xlabel: 'reaction time, s', ylabel: 'ruler fallen, cm', xfmt: v => v.toFixed(2), yfmt: v => v.toFixed(0) }).frame();
    P.clip(() => { P.line(ts.map(t => [t, 50 * g0 * t * t]), '#FFD66B', 2.2); P.hline(p.ruler, 'rgba(255,138,128,.6)', [3, 3]); P.tag(0.01, p.ruler, 'end of the ruler', '#FF8A80', 'left', -8); T.forEach(t => P.dot(t.t, Math.min(99, t.d * 100), 4, t.caught ? '#8FD4FA' : '#FF8A80')); });
    Kk.draw(P);
  }
  function plot2(S, g) {
    if (early(S)) return a3().ask.hold(g);
    const p = S.p, K = kit();
    if (p.setup === 'digestive') {
      if (!S._tcurve || S._tcurve.key !== JSON.stringify([p.pH, p.enzC, p.starch, p.enz, p.boiled])) { const pts = []; for (let T = 0; T <= 75; T += 2.5) { pts.push([T, speedPct(Object.assign({}, p, { temp: T }))]); } S._tcurve = { key: JSON.stringify([p.pH, p.enzC, p.starch, p.enz, p.boiled]), pts }; }
      const Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'starch cut in 10 minutes' }]);
      const top = Math.max(20, ...S._tcurve.pts.map(q => q[1])) * 1.15;
      const P = g.Plot({ xmin: 0, xmax: 75, ymin: 0, ymax: top, pad: { t: Kk.t }, xlabel: 'water bath, °C', ylabel: '% of body heat', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(S._tcurve.pts, '#FFD66B', 2.4); P.dot(p.temp, speedPct(p), 5.5, '#FFD66B', '#0B0F18'); P.vline(37, 'rgba(255,138,128,.4)', [2, 3]); P.tag(37, top * 0.93, 'body heat', '#FF8A80', 'left', 0); });
      Kk.draw(P); return;
    }
    if (p.setup === 'excretory') {
      const Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'urine flow ÷ ADH' }, { c: '#C89BFF', label: 'urine strength', dash: [4, 3] }]);
      const xs = []; for (let a = 0; a <= 8; a += 0.1) xs.push(a);
      const P = g.Plot({ xmin: 0, xmax: 8, ymin: 0, ymax: 13, pad: { t: Kk.t }, xlabel: 'ADH, pg/mL', ylabel: 'mL/min', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(xs.map(a => [a, KID.excr / (50 + 1150 * a / (a + 0.6)) * 1000]), '#FFD66B', 2.4); P.line(xs.map(a => [a, (50 + 1150 * a / (a + 0.6)) / 100]), '#C89BFF', 1.4, [4, 3]); const c = S.kid.at(S.ts / 60); P.dot(c.adh, c.V, 5.5, '#FFD66B', '#0B0F18'); P.tag(7.5, 12, '× 100 mOsm/kg', '#C89BFF', 'right', 0); });
      Kk.draw(P); return;
    }
    if (p.setup === 'circulatory') {
      const Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'flow, % of normal' }, { c: 'rgba(201,212,234,.5)', label: 'haematocrit 60 %', dash: [4, 3] }]);
      const xs = []; for (let n = 0; n <= 95; n += 1) xs.push(n);
      const P = g.Plot({ xmin: 0, xmax: 95, ymin: 0, ymax: 110, pad: { t: Kk.t }, xlabel: 'artery narrowed by, %', ylabel: '% flow', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { const q0 = branchFlow(p, 0), thick = Object.assign({}, p, { hct: 60 }); P.line(xs.map(n => [n, branchFlow(thick, n / 100) / q0 * 100]), 'rgba(201,212,234,.5)', 1.3, [4, 3]); P.line(xs.map(n => [n, branchFlow(p, n / 100) / q0 * 100]), '#FFD66B', 2.4); P.dot(p.narrow, branchFlow(p) / q0 * 100, 5.5, '#FFD66B', '#0B0F18'); });
      Kk.draw(P); return;
    }
    if (p.setup === 'respiratory') {
      const Kk = K.plotKey(g, [{ c: '#FFD66B', label: p.comp + ' (yours)' }, { c: 'rgba(201,212,234,.5)', label: 'stiff · floppy', dash: [4, 3] }]);
      const m = RESP[p.model], xs = []; for (let d = 0; d <= m.maxPull; d += 0.1) xs.push(d);
      const top = boyle(Object.assign({}, p, { comp: 'floppy', hole: false }), m.maxPull).vb * 1000 * 1.1;
      const P = g.Plot({ xmin: 0, xmax: m.maxPull, ymin: 0, ymax: Math.max(10, top), pad: { t: Kk.t }, xlabel: 'sheet pulled down, cm', ylabel: 'air in, mL', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { ['stiff', 'floppy'].forEach(c => P.line(xs.map(d => [d, boyle(Object.assign({}, p, { comp: c }), d).vb * 1000]), 'rgba(201,212,234,.5)', 1.2, [4, 3])); P.line(xs.map(d => [d, boyle(p, d).vb * 1000]), '#FFD66B', 2.4); P.line(xs.map(d => [d, m.A * d]), 'rgba(143,212,250,.35)', 1, [2, 3]); P.dot(p.pull, boyle(p, p.pull).vb * 1000, 5.5, '#FFD66B', '#0B0F18'); });
      Kk.draw(P); return;
    }
    if (p.setup === 'muscular') {
      const Kk = K.plotKey(g, [{ c: '#FF8A80', label: 'tendon ' + p.ins + ' cm (yours)' }, { c: 'rgba(201,212,234,.5)', label: '2 · 6 cm', dash: [4, 3] }]);
      const ms = []; for (let m = 0; m <= 20; m += 0.5) ms.push(m);
      const f = (ins, m) => armForces(Object.assign({}, p, { ins, mass: m, mode: 'hold' })).bic;
      const P = g.Plot({ xmin: 0, xmax: 20, ymin: 0, ymax: f(2, 20) * 1.05, pad: { t: Kk.t }, xlabel: 'load in the hand, kg', ylabel: 'biceps, N', xfmt: v => v.toFixed(0), yfmt: v => (v / 1000).toFixed(1) + 'k' }).frame();
      P.clip(() => { [2, 6].forEach(i => P.line(ms.map(m => [m, f(i, m)]), 'rgba(201,212,234,.5)', 1.2, [4, 3])); P.line(ms.map(m => [m, f(p.ins, m)]), '#FF8A80', 2.4); P.dot(p.mass, f(p.ins, p.mass), 5.5, '#FF8A80', '#0B0F18'); });
      Kk.draw(P); return;
    }
    const T = triesOf(S), Kk = K.plotKey(g, [{ c: '#8FD4FA', label: mine4(p) ? 'your tries' : 'this person’s tries', box: true }, { c: '#FFD66B', label: 'average', dash: [4, 3] }]);
    const bins = []; for (let b = 0.08; b < 0.5; b += 0.02) bins.push([b, T.filter(t => t.t >= b && t.t < b + 0.02).length]);
    const P = g.Plot({ xmin: 0.08, xmax: 0.5, ymin: 0, ymax: Math.max(3, ...bins.map(q => q[1])) + 1, pad: { t: Kk.t }, xlabel: 'reaction time, s', ylabel: 'tries', xfmt: v => v.toFixed(2), yfmt: v => v.toFixed(0) }).frame();
    P.clip(() => { bins.forEach(q => P.bar(q[0] + 0.01, q[1], 0.009, 0, '#8FD4FA')); if (T.length) P.vline(T.reduce((u, t) => u + t.t, 0) / T.length, '#FFD66B', [4, 3]); P.vline(tOfD(p.ruler / 100), 'rgba(255,138,128,.6)', [2, 3]); });
    Kk.draw(P);
  }

  /* ============================================================
     READOUTS, EQUATION
     ============================================================ */
  function readouts(S) {
    const p = S.p, A0 = Q(S), k = !A0 || S._done || S._free, h = v => k ? v : '?', live = said(S) >= 0 || !A0;
    if (p.setup === 'digestive') { const A = S.amy, now = A.at(S.ts), e = ENZ[p.enz]; return [{ label: 'Time', value: fmtT(S.ts), hint: p.lapseD > 1 ? p.lapseD + ' times faster than life' : 'real time' }, { label: 'Starch left', value: String(Math.round(now[1] / p.starch * 100)), unit: '%', flag: 'accent', hint: 'of ' + p.starch.toFixed(1) + ' %; iodine: ' + iodineOf(now[1])[2].split(':')[0] }, { label: 'All gone after', value: h(isFinite(A.end) ? fmtT(A.end) : ruined(S) ? 'never' : 'over 30 min'), hint: k ? 'at ' + p.temp + ' °C' : 'predict first' }, { label: 'Amylase still working', value: live ? String(Math.round(now[2] * 100)) : p.boiled ? '?' : '100', unit: '%', flag: live && now[2] < 0.5 ? 'crit' : '', hint: 'the rest has lost its shape' }, { label: 'Its speed', value: h(String(Math.round(speedPct(p)))), unit: k ? '%' : '', hint: 'over 10 minutes, against body heat' }, { label: 'Acid or not', value: 'pH ' + p.pH.toFixed(1), hint: 'it likes ' + e.opt }]; }
    if (p.setup === 'excretory') { const c = S.kid.at(S.ts / 60); return [{ label: 'Time', value: fmtH(S.ts / 60), hint: p.lapseK + ' times faster than life' }, { label: 'Collected', value: c.urine.toFixed(0), unit: 'mL', flag: 'accent', hint: 'in all' }, { label: 'Urine now', value: live ? c.V.toFixed(1) : '?', unit: live ? 'mL a minute' : '', hint: 'of 125 mL filtered a minute' }, { label: 'How strong', value: live ? (c.Uosm / 285).toFixed(1) : '?', unit: live ? 'times blood' : '', hint: !live ? 'predict first' : c.Uosm < 200 ? 'pale and watery' : c.Uosm > 600 ? 'dark and strong' : 'yellow' }, { label: 'ADH in the blood', value: c.adh.toFixed(1), unit: 'pg/mL', hint: 'the brain’s “keep water” signal' }, { label: 'Water in the body', value: c.W.toFixed(2), unit: 'L', hint: 'kept near 42' }]; }
    if (p.setup === 'circulatory') { const f = branchFlow(p) / branchFlow(p, 0); return [{ label: 'Heart beats', value: String(p.hr), unit: 'a minute', hint: p.sv + ' mL each' }, { label: 'Blood pumped', value: h(cardiacOut(p).toFixed(1)), unit: k ? 'L a minute' : '', flag: 'accent', hint: k ? 'beats × size of a beat' : 'predict first' }, { label: 'Blood pressure', value: Math.round(meanP(p) + pulseP(p) / 2) + '/' + Math.round(meanP(p) - pulseP(p) / 2), unit: 'mmHg', hint: 'squeezing / resting' }, { label: 'Width closed', value: String(p.narrow), unit: '%', hint: p.narrow < 5 ? 'pull the ring down' : 'by a fatty lump ' + p.slen + ' cm long' }, { label: 'Harder to push through', value: h(poiseuilleRatio(p).toFixed(poiseuilleRatio(p) < 10 ? 1 : 0)), unit: k ? 'times' : '', hint: 'just at the lump' }, { label: 'Blood getting through', value: h(f < 0.01 ? 'under 1' : String(Math.round(f * 100))), unit: k ? '%' : '', flag: k ? f < 0.6 ? 'crit' : 'ok' : '', hint: k ? branchFlow(p).toFixed(0) + ' mL a minute' : 'predict first' }]; }
    if (p.setup === 'respiratory') { const pl = live ? pullAt(p, S.ts) : 0, B = boyle(p, pl), F = boyle(p, p.pull); return [{ label: p.model === 'jar' ? 'Sheet pulled down' : 'Diaphragm down', value: pl.toFixed(1), unit: 'cm', hint: 'of ' + p.pull.toFixed(1) }, { label: 'Extra room made', value: (B.dV * 1000).toFixed(0), unit: 'mL', hint: 'round the lungs' }, { label: 'Pressure there', value: B.dP < -0.5 ? '−' + Math.abs(B.dP).toFixed(0) : '0', unit: 'Pa', flag: 'accent', hint: 'against the air outside' }, { label: 'Air in the lungs', value: (B.vb * 1000).toFixed(0), unit: 'mL', hint: 'come in from outside' }, { label: 'One full breath', value: h((F.vb * 1000).toFixed(0)), unit: k ? 'mL' : '', hint: p.rate + ' breaths a minute' }, { label: 'Each minute', value: h((F.vb * p.rate).toFixed(1)), unit: k ? 'L' : '', hint: 'breath × breaths' }]; }
    if (p.setup === 'muscular') { const A = armForces(p); return [{ label: 'Weight in the hand', value: A.load.toFixed(0), unit: 'N', hint: p.mass + ' kg' }, { label: 'Biceps pulls', value: h(A.bic.toFixed(0)), unit: k ? 'N' : '', flag: 'accent', hint: k ? (A.bic / Math.max(1, A.load)).toFixed(1) + ' times the weight' : 'predict first' }, { label: 'Triceps pulls', value: h(A.tri.toFixed(0)), unit: k ? 'N' : '', hint: !k ? 'the muscle behind' : p.mode === 'push' ? 'it straightens the arm' : 'it rests' }, { label: 'Biceps to elbow', value: p.ins.toFixed(1), unit: 'cm', hint: 'where it holds the bone' }, { label: 'Hand to elbow', value: '35', unit: 'cm', hint: k ? (35 / p.ins).toFixed(1) + ' times as far' : 'from the turning point' }, { label: 'What you gain', value: h((35 / p.ins).toFixed(1)), unit: k ? 'times' : '', hint: k ? 'the hand moves that much faster' : 'after your answer' }]; }
    if (p.who === 'me') { const M = S.mine || [], n = M.length, a = n ? M.reduce((u, t) => u + t.t, 0) / n : 0, d = n ? M.reduce((u, t) => u + t.d, 0) / n : 0; return [{ label: 'Your tries', value: String(n), hint: n < 3 ? 'three make a fair test' : 'more make it fairer' }, { label: 'Last fall', value: n ? (M[n - 1].d * 100).toFixed(1) : '—', unit: n ? 'cm' : '', hint: 'before you tapped' }, { label: 'Your average', value: n ? a.toFixed(3) : '—', unit: n ? 's' : '', flag: 'accent', hint: n ? (d * 100).toFixed(1) + ' cm of ruler' : 'tap when it falls' }, { label: 'Your best', value: n ? Math.min(...M.map(t => t.t)).toFixed(3) : '—', unit: n ? 's' : '', hint: '' }, { label: 'A typical catch', value: h((0.5 * g0 * Math.pow(meanRT(p), 2) * 100).toFixed(0)), unit: k ? 'cm' : '', hint: k ? meanRT(p).toFixed(2) + ' s with the fingers' : 'shown after your tries' }]; }
    const T = S.trials, c = T.filter(t => t.caught), md = c.reduce((u, t) => u + t.d, 0) / Math.max(1, c.length); return [{ label: 'Average fall', value: h((md * 100).toFixed(1)), unit: k ? 'cm' : '', hint: k ? 'of ' + T.length + ' drops' : 'predict first' }, { label: 'Time to react', value: h(tOfD(md).toFixed(3)), unit: k ? 's' : '', flag: 'accent', hint: 'found from the fall' }, { label: 'Fastest', value: h(Math.min(...T.map(t => t.t)).toFixed(3)), unit: k ? 's' : '' }, { label: 'Slowest', value: h(Math.max(...T.map(t => t.t)).toFixed(3)), unit: k ? 's' : '' }, { label: 'Missed', value: h(String(T.length - c.length)), unit: k ? 'of ' + T.length : '', hint: 'a ' + p.ruler + ' cm ruler' }, { label: 'Sleep', value: String(p.sleep), unit: 'h', hint: p.distract ? 'and texting' : 'last night' }];
  }

  function equation(S) {
    const p = S.p, E = early(S) ? a3().ask.blank(L.E) : L.E;
    if (p.setup === 'digestive') return E.v('rate') + ' ' + E.op('=') + ' ' + E.v('V') + ' × 2<sup>(' + E.v('T') + '−37)/10</sup> × ' + E.frac(E.v('S'), E.v('K') + E.sub('m') + ' + ' + E.v('S')) + ' × ' + E.v('a') + '(' + E.v('t') + ') ' + E.op('=') + ' 0.3 × ' + Math.pow(Q10, (p.temp - 37) / 10).toFixed(2) + ' × ' + E.frac(p.starch.toFixed(1), (AMY_KM + p.starch).toFixed(1)) + ' × ' + p.enzC.toFixed(1) + ' ' + E.op('=') + ' ' + E.n(amyRate(p, p.starch, p.boiled ? 0 : 1).toFixed(3), '% /min');
    if (p.setup === 'excretory') { const c = S.kid.at(S.ts / 60); return E.v('V') + E.sub('urine') + ' ' + E.op('=') + ' ' + E.frac('solute to excrete', E.v('U') + E.sub('osm')) + ' ' + E.op('=') + ' ' + E.frac(E.n('0.6', 'mOsm/min'), E.n(c.Uosm.toFixed(0), 'mOsm/kg')) + ' ' + E.op('=') + ' ' + E.n(c.V.toFixed(2), 'mL/min') + ',   ' + E.v('U') + E.sub('osm') + ' ' + E.op('=') + ' 50 + 1150 × ' + E.frac('ADH', 'ADH + 0.6'); }
    if (p.setup === 'circulatory') return E.v('Q') + ' ' + E.op('=') + ' ' + E.frac('Δ' + E.v('P'), E.v('R')) + ',  ' + E.v('R') + ' ' + E.op('=') + ' ' + E.frac('8' + E.v('ηL'), 'π' + E.v('r') + '⁴') + ' ' + E.op('→') + ' ' + E.v('R') + E.sub('narrowed') + ' ' + E.op('=') + ' ' + E.frac(E.v('R') + E.sub('0'), '(1 − ' + (p.narrow / 100).toFixed(2) + ')⁴') + ' ' + E.op('=') + ' ' + E.n(poiseuilleRatio(p).toFixed(1), '×') + ' ' + E.op('→') + ' ' + E.n(branchFlow(p).toFixed(0), 'mL/min');
    if (p.setup === 'respiratory') { const B = boyle(p, p.pull); return E.v('P') + E.sub('1') + E.v('V') + E.sub('1') + ' ' + E.op('=') + ' ' + E.v('P') + E.sub('2') + E.v('V') + E.sub('2') + ':  101 325 Pa × ' + RESP[p.model].V0 + ' L ' + E.op('=') + ' ' + E.n((101325 + B.dP).toFixed(0), 'Pa') + ' × ' + E.n((RESP[p.model].V0 + B.dV - B.vb).toFixed(3), 'L') + ',  lungs fill until ' + E.v('V') + ' ' + E.op('=') + ' ' + E.v('C') + 'Δ' + E.v('P') + ' ' + E.op('=') + ' ' + E.n((B.vb * 1000).toFixed(0), 'mL'); }
    if (p.setup === 'muscular') { const A = armForces(p); return E.v('F') + E.sub('biceps') + ' × ' + E.v('d') + ' ' + E.op('=') + ' ' + E.v('W') + ' × ' + E.v('L') + ' + forearm  →  ' + E.v('F') + ' ' + E.op('=') + ' ' + E.frac(E.n(A.tLoad.toFixed(1), 'N·m'), E.n((A.mArm * 100).toFixed(2), 'cm')) + ' ' + E.op('=') + ' ' + E.n(A.bic.toFixed(0), 'N'); }
    const T = S.trials, c = T.filter(t => t.caught), md = c.reduce((u, t) => u + t.d, 0) / Math.max(1, c.length);
    return E.v('d') + ' ' + E.op('=') + ' ½' + E.v('gt') + '²  →  ' + E.v('t') + ' ' + E.op('=') + ' √(' + E.frac('2' + E.v('d'), E.v('g')) + ') ' + E.op('=') + ' √(' + E.frac('2 × ' + md.toFixed(3) + ' m', '9.81 m/s²') + ') ' + E.op('=') + ' ' + E.n(Math.round(tOfD(md) * 1000), 'ms');
  }
  const EQ_NOTE = S => {
    if (early(S)) return a3().ask.NOTE;
    const p = S.p;
    if (p.setup === 'digestive') return 'Two things happen at once as the bath warms: molecules collide faster (the rate doubles every 10 °C) and the enzyme’s folded shape starts to fall apart (faster every degree past ~45 °C). The “optimum” is where the two cross — for a 10-minute test it sits near body temperature. Cold slows the enzyme; heat destroys it.';
    if (p.setup === 'excretory') return 'The kidneys filter 180 L of plasma a day and take back all but about 1.5 L. What they keep is set by ADH: low blood strength (after drinking water) means little ADH, and the collecting ducts stay closed to water. Saline adds salt with the water, so the blood’s strength hardly changes — and little urine follows.';
    if (p.setup === 'circulatory') return 'Resistance grows as 1/r⁴, but the narrowing is a short piece of a long branch: its share of the resistance only matters once it is 70 % or more narrower. In exercise the heart muscle’s own small vessels open wide, so the same plaque takes a bigger share — which is why chest pain from a narrowed artery comes on with effort (a stress test). Thicker blood (more red cells) raises every resistance — the heart must push harder for the same flow.';
    if (p.setup === 'respiratory') return 'The lungs have no muscle of their own. The diaphragm pulls down, the space round the lungs grows, its pressure drops a few hundred pascals below the air outside, and the outside air pushes the lungs open. Make a hole in the jar and the air enters the jar instead.';
    if (p.setup === 'muscular') return 'The biceps is attached only 4 cm from the elbow, so it must pull about 9 times the weight in the hand — but the hand moves 9 times as far and as fast. Muscles can only pull; to push down, the triceps on the back of the arm pulls on the elbow’s other side.';
    return 'The ruler is a clock: it falls d = ½gt², so the distance it drops before you pinch it is your reaction time. Most of that time is spent deciding in the brain, not in the nerves — which is why texting, sleep and practice change it.';
  };

  /* ============================================================
     DRAGGING
     ============================================================ */
  function onPointer() { return false; }
  function onDrag(S, e) {
    const p = S.p, id = e.id, st = e.phase === 'start', G = g3(), span = (a, b) => { const A = G.at(S, a), B = G.at(S, b); return Math.max(4, Math.hypot(A.x - B.x, A.y - B.y)); };
    if (id === 'catch') { if (st && S.me) { const m = S.me; if (m.st === 'falling') { const t = m.tf, d = 0.5 * g0 * t * t; m.last = { t, d }; S.mine.push(m.last); m.st = d > p.ruler / 100 ? 'missed' : 'caught'; m.w = 1.9; } else if (m.st === 'ready' && m.w < 1.2) { m.st = 'early'; m.w = 1.4; } } return; }
    if (id === 'temp') { S._td = clamp((st || S._td == null ? p.temp : S._td) + (e.dx - e.dy) * 0.4, 0, 80); p.temp = Math.round(S._td); }
    else if (id === 'drink') { S._dk = clamp((st || S._dk == null ? p.drink : S._dk) - e.dy / span([0, 0, 0], [0, 0, 0.36]) * 2, 0.2, 2); p.drink = Math.round(S._dk * 10) / 10; }
    else if (id === 'narrow') { S._nw = clamp((st || S._nw == null ? p.narrow : S._nw) + e.dy / span([0, 0, 0], [0, 0, 0.42]) * 100, 0, 95); p.narrow = Math.round(S._nw); }
    else if (id === 'pull') { const mx = RESP[p.model].maxPull; S._pu = clamp((st || S._pu == null ? p.pull : S._pu) + e.dy * mx / 160, 0.5, mx); p.pull = Math.round(S._pu * 10) / 10; }
    else if (id === 'hand' && S._elbow) { const a = Math.atan2(e.x - S._elbow.x, e.y - S._elbow.y); p.angle = Math.round(clamp(180 - Math.abs(a) * 180 / Math.PI, 20, 175)); }        // the hand's direction from the elbow sets the angle
  }

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const R_ = true;
  L.register({
    id: 'g6b-systems-bench',
    grade: 6, unit: '6B', topics: ['B4'],
    subject: 'biology',
    name: 'The Body Systems Bench',
    chapter: 'Cells, Bodies and Senses',
    exams: ['NGSS MS-LS1-3', 'NGSS MS-LS1-8', 'CAST'],
    weight: 'Bodies',
    is3D: true,
    autoplay: true,
    bloom: 0.06,
    stageHint: 'Drag or tap the gold rings',
    lede: 'Six systems, six classic experiments on one bench. Time <b>amylase</b> cutting starch in a water bath and find its optimum. Drink a litre and collect your <b>urine</b> every half hour. Pump blood through a <b>narrowed artery</b> and watch r⁴ at work. ' +
      'Pull the sheet of the <b>bell-jar lung</b> — then puncture it. Hang a load on the <b>forearm lever</b>. Drop a ruler between your fingers and turn the catch into a <b>reaction time</b>.',

    params: Object.assign(preset({}), { auto: 1 }),
    presets: [
      { name: 'Amylase at body temperature', params: preset({ setup: 'digestive', temp: 37 }) },
      { name: 'Amylase in ice water', params: preset({ setup: 'digestive', temp: 5 }) },
      { name: 'Amylase at 60 °C', params: preset({ setup: 'digestive', temp: 60 }) },
      { name: 'In stomach acid, pH 2', params: preset({ setup: 'digestive', pH: 2 }) },
      { name: 'Drink a litre of water', params: preset({ setup: 'excretory', kind: 'water', drink: 1 }) },
      { name: 'Drink a litre of saline', params: preset({ setup: 'excretory', kind: 'saline', drink: 1 }) },
      { name: 'No ADH, the “keep water” signal', params: preset({ setup: 'excretory', kind: 'none', adh: 'none' }) },
      { name: 'A healthy artery at rest', params: preset({ setup: 'circulatory', narrow: 0 }) },
      { name: 'A 75 % narrowing', params: preset({ setup: 'circulatory', narrow: 75 }) },
      { name: 'Exercise with a 70 % narrowing', params: preset({ setup: 'circulatory', hr: 150, sv: 100, narrow: 70 }) },
      { name: 'Pull the sheet 3 cm', params: preset({ setup: 'respiratory', model: 'jar', pull: 3 }) },
      { name: 'A hole in the jar', params: preset({ setup: 'respiratory', model: 'jar', pull: 3, hole: true }) },
      { name: 'A real chest, quiet breathing', params: preset({ setup: 'respiratory', model: 'chest', pull: 1.5 }) },
      { name: 'Stiff lungs (fibrosis)', params: preset({ setup: 'respiratory', model: 'chest', pull: 1.5, comp: 'stiff' }) },
      { name: 'Hold 5 kg, elbow at 90°', params: preset({ setup: 'muscular', mass: 5, angle: 90 }) },
      { name: 'Arm almost straight', params: preset({ setup: 'muscular', mass: 5, angle: 160 }) },
      { name: 'Push down on a scale', params: preset({ setup: 'muscular', mode: 'push', mass: 5 }) },
      { name: 'Test yourself: tap when it drops', params: preset({ setup: 'nervous', who: 'me' }) },
      { name: 'Ruler drop, watching', params: preset({ setup: 'nervous', who: 'other', cue: 'sight' }) },
      { name: 'Texting at the same time', params: preset({ setup: 'nervous', who: 'other', cue: 'sight', distract: true }) },
      { name: 'On 4 hours of sleep', params: preset({ setup: 'nervous', who: 'other', sleep: 4 }) }
    ],

    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'System', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'The water bath', when: is('digestive'), items: [
        { key: 'temp', label: 'Water bath', min: 0, max: 80, step: 1, unit: '°C', restructure: R_ },
        { key: 'pH', label: 'Buffer', min: 2, max: 10, step: 0.1, unit: 'pH', restructure: R_, fmt: v => v.toFixed(1) },
        { key: 'enzC', label: 'Amylase', min: 0.1, max: 2, step: 0.05, unit: '%', restructure: R_, fmt: v => v.toFixed(2) },
        { key: 'starch', label: 'Starch', min: 0.2, max: 2, step: 0.1, unit: '%', restructure: R_, fmt: v => v.toFixed(1) },
        { key: 'enz', type: 'select', label: 'Enzyme', restructure: R_, options: [{ value: 'saliva', label: 'saliva' }, { value: 'pancreas', label: 'pancreatic juice' }] },
        { key: 'boiled', type: 'toggle', label: 'Boil the enzyme first', restructure: R_ },
        { key: 'every', type: 'select', label: 'Sample every', restructure: false, options: [{ value: 15, label: '15 s' }, { value: 30, label: '30 s' }, { value: 60, label: '60 s' }, { value: 120, label: '2 min' }] },
        { key: 'lapseD', type: 'select', label: 'Time-lapse', restructure: false, options: [{ value: 1, label: 'real time' }, { value: 10, label: '×10' }, { value: 60, label: '×60' }, { value: 120, label: '×120' }] }] },
      { group: 'The drink', when: is('excretory'), items: [
        { key: 'kind', type: 'select', label: 'Drink', restructure: R_, options: [{ value: 'water', label: 'water' }, { value: 'saline', label: '0.9 % saline' }, { value: 'none', label: 'nothing' }] },
        { key: 'drink', label: 'Volume', min: 0.2, max: 2, step: 0.1, unit: 'L', restructure: R_, when: S => S.p.kind !== 'none', fmt: v => v.toFixed(1) },
        { key: 'adh', type: 'select', label: 'ADH', restructure: R_, options: [{ value: 'normal', label: 'made as needed' }, { value: 'none', label: 'none made' }, { value: 'max', label: 'injected (desmopressin)' }] },
        { key: 'lapseK', type: 'select', label: 'Time-lapse', restructure: false, options: [{ value: 300, label: '5 min a second' }, { value: 600, label: '10 min a second' }, { value: 1200, label: '20 min a second' }] }] },
      { group: 'The pump and the artery', when: is('circulatory'), items: [
        { key: 'hr', label: 'Heart rate', min: 40, max: 200, step: 1, unit: 'beats/min' },
        { key: 'sv', label: 'Stroke volume', min: 30, max: 130, step: 1, unit: 'mL' },
        { key: 'narrow', label: 'Artery narrowed by', min: 0, max: 95, step: 1, unit: '%' },
        { key: 'slen', label: 'Length of the narrowing', min: 0.5, max: 5, step: 0.1, unit: 'cm', fmt: v => v.toFixed(1), when: S => S.p.narrow >= 5 },
        { key: 'hct', label: 'Red cells (haematocrit)', min: 20, max: 70, step: 1, unit: '%' }] },
      { group: 'The lung model', when: is('respiratory'), items: [
        { key: 'model', type: 'select', label: 'Model', restructure: R_, options: [{ value: 'jar', label: 'bell jar' }, { value: 'chest', label: 'real chest' }] },
        { key: 'pull', label: 'Sheet (diaphragm) pulled down', min: 0.5, max: 6, step: 0.1, unit: 'cm', fmt: v => v.toFixed(1) },
        { key: 'comp', type: 'select', label: 'Lungs', options: [{ value: 'stiff', label: 'stiff' }, { value: 'normal', label: 'normal' }, { value: 'floppy', label: 'floppy' }] },
        { key: 'hole', type: 'toggle', label: 'Puncture the jar (pneumothorax)' },
        { key: 'rate', label: 'Breaths a minute', min: 6, max: 40, step: 1 }] },
      { group: 'The arm', when: is('muscular'), items: [
        { key: 'mode', type: 'select', label: 'Doing', options: [{ value: 'hold', label: 'holding a load' }, { value: 'push', label: 'pushing down' }] },
        { key: 'mass', label: 'Load', min: 0, max: 20, step: 0.5, unit: 'kg', fmt: v => v.toFixed(1) },
        { key: 'angle', label: 'Elbow angle', min: 20, max: 175, step: 1, unit: '°' },
        { key: 'ins', label: 'Biceps tendon from the elbow', min: 2, max: 8, step: 0.1, unit: 'cm', fmt: v => v.toFixed(1) }] },
      { group: 'The test', when: is('nervous'), items: [
        { key: 'who', type: 'select', label: 'Who catches', restructure: R_, options: [{ value: 'me', label: 'you: tap the ring' }, { value: 'other', label: 'another person' }] },
        { key: 'cue', type: 'select', label: 'Catch it on', restructure: R_, when: S => S.p.who === 'other', options: [{ value: 'sight', label: 'sight' }, { value: 'sound', label: 'a clap' }, { value: 'touch', label: 'a tap' }] },
        { key: 'distract', type: 'toggle', label: 'Texting at the same time', restructure: R_, when: S => S.p.who === 'other' },
        { key: 'sleep', label: 'Sleep last night', min: 3, max: 9, step: 0.5, unit: 'h', restructure: R_, when: S => S.p.who === 'other' },
        { key: 'practice', label: 'Practice sessions', min: 1, max: 5, step: 1, restructure: R_, when: S => S.p.who === 'other' },
        { key: 'trials', label: 'Trials', min: 5, max: 20, step: 1, restructure: R_, when: S => S.p.who === 'other' },
        { key: 'ruler', type: 'select', label: 'Ruler', restructure: R_, options: [{ value: 30, label: '30 cm' }, { value: 50, label: '50 cm' }] },
        { key: 'seed', label: 'Another person', min: 1, max: 9, step: 1, restructure: R_, when: S => S.p.who === 'other' }] }
    ],

    setup, step, drawStage, onPointer, onDrag,
    plots: [
      { title: S => ({ digestive: 'Starch left in the tube', excretory: 'Urine flow, minute by minute', circulatory: 'Pressure in the aorta, beat by beat', respiratory: 'The spirometer', muscular: 'Biceps force against elbow angle', nervous: 'The ruler as a clock' })[S.p.setup], draw: plot1 },
      { title: S => ({ digestive: 'Speed against temperature: the optimum', excretory: 'What ADH does to the urine', circulatory: 'Flow against narrowing', respiratory: 'Air in against the pull', muscular: 'Biceps force against load', nervous: 'Reaction times of the trials' })[S.p.setup], draw: plot2 }
    ],
    readouts,
    equation,
    eqNote: EQ_NOTE,
predict: typeof window !== 'undefined' && window.A3_6B ? window.A3_6B.ask.predict(SETUPS.map(o => o.value), { Q, why: S => S._done ? headerOf(S)[1] : '', now: S => mine4(S.p) ? 'Tap the gold ring the moment the ruler moves: try ' + Math.min(3, (S.mine || []).length + 1) + ' of 3.' : '' }) : null,
    plain: S => S._lastS !== S.p.setup ? '' : ({ digestive: 'speed of digestion = how warm × how well the enzyme keeps its shape', excretory: 'too much water → less ADH → fewer water doors → more urine, until the body is back to normal', circulatory: 'blood pumped each minute = beats each minute × blood in each beat', respiratory: 'more room in the chest → lower pressure → outside air pushes in', muscular: 'pull × its distance from the elbow = weight × its distance from the elbow', nervous: 'time to react = signal in + deciding + signal out; the longer it takes, the further the ruler falls' })[S.p.setup],

    problems: [
      { source: 'CAST pattern · analysing data', params: preset({ setup: 'digestive', temp: 27 }),
        q: 'Amylase works half as fast for every 10 °C that it is cooled. If its speed at 37 °C is 1, what is its speed at 27 °C?',
        predict: { label: 'Rate at 27 °C ÷ rate at 37 °C', unit: '', tol: 0.02 },
        measure: S => amyRate(S.p, S.p.starch, 1) / amyRate(Object.assign({}, S.p, { temp: 37 }), S.p.starch, 1),
        working: '10 °C cooler, so half the speed: 1 ÷ 2 = <b>0.5</b>. The enzyme is not damaged — warm it back and it speeds up again.' },
      { source: 'CAST pattern · systems and system models', params: preset({ setup: 'excretory', kind: 'water', drink: 1 }),
        q: 'The kidneys filter 125 mL of plasma a minute. How many litres is that in a day?',
        predict: { label: 'Filtered a day', unit: 'L', tol: 0.02 },
        measure: () => KID.GFR * 1440 / 1000,
        working: '125 mL × 1440 min = <b>180 L</b> a day — about four times the water in the body. All but ~1.5 L is taken back.' },
      { source: 'Stretch · CAST pattern · cause and effect', params: preset({ setup: 'circulatory', narrow: 50 }),
        q: 'Make a pipe half as wide and it is 2 × 2 × 2 × 2 times harder to push blood through. A fatty lump halves an artery’s width. How many times harder is it to push blood past the lump?',
        predict: { label: 'Resistance factor', unit: '×', tol: 0.01 },
        measure: S => poiseuilleRatio(S.p),
        working: '2 × 2 × 2 × 2 = <b>16</b> times. The flow to the heart muscle falls only 3 % here, because the narrowing is short — at 80 % it falls by half.' },
      { source: 'Stretch · CAST pattern · developing a model', params: preset({ setup: 'respiratory', model: 'jar', pull: 3, hole: false }),
        q: 'The jar holds 2.0 L of air outside the balloons. Pulling the sheet adds 0.34 L of space. If the balloons did not fill at all, what would the pressure become (Boyle, from 101 325 Pa)?',
        predict: { label: 'Pressure', unit: 'Pa', tol: 0.002 },
        measure: S => 101325 * RESP.jar.V0 / (RESP.jar.V0 + RESP.jar.A * S.p.pull / 1000),
        working: 'P = 101 325 × 2.0 ÷ 2.339 ≈ <b>86,640 Pa</b> — 15 kPa below the air outside, so air pushes into the balloons until the difference is only what their rubber can hold back.' },
      { source: 'CAST pattern · structure and function', params: preset({ setup: 'muscular', mass: 5, angle: 90, ins: 4, mode: 'hold' }),
        q: 'A 5 kg mass is held 35 cm from the elbow; the forearm (1.5 kg) acts 15 cm out; the biceps pulls 4 cm from the elbow, almost straight up. What force does it pull with?',
        predict: { label: 'Biceps', unit: 'N', tol: 0.03 },
        measure: S => armForces(S.p).bic,
        working: '(49.05 × 0.35 + 14.7 × 0.15) ÷ ~0.0397 m ≈ <b>488 N</b> — the weight of a 50 kg person, to hold 5 kg.' },
      { source: 'CAST pattern · using mathematics', params: preset({ setup: 'nervous', cue: 'sight', seed: 1 }),
        q: 'A ruler falls 19.6 cm before it is caught. Using d = ½gt², what is the reaction time?',
        predict: { label: 'Reaction time', unit: 's', tol: 0.01 },
        measure: () => tOfD(0.196),
        working: 't = √(2 × 0.196 ÷ 9.81) = <b>0.200 s</b>. A 30 cm ruler times anything up to 0.247 s; slower, and it falls through.' }
    ],

    walkthrough: [
      { title: 'Where is the optimum?', ask: 'Raise the bath from 37 to 60 °C. Molecules move faster when hot — will the starch go faster?', reveal: '<b>No: it never clears.</b> The rate starts faster, but the enzyme’s shape unfolds within seconds at 60 °C (half-life about 20 s). Plot 2 shows the trade: speeding up, then destroyed.', params: preset({ setup: 'digestive', temp: 60 }) },
      { title: 'Cold is not dead', ask: 'At 5 °C nothing seems to happen. Is the enzyme destroyed?', reveal: '<b>No — just slow.</b> Q10 = 2: 32 °C colder is about 9 times slower. Warm it up and it works. Heat is different: it cannot be undone.', params: preset({ setup: 'digestive', temp: 5 }) },
      { title: 'Water or saline?', ask: 'Drink a litre of water, then a litre of saline. Which makes more urine?', reveal: '<b>Water, about four times more.</b> Water dilutes the blood, ADH falls and the ducts close to water. Saline brings its own salt, the blood’s strength barely moves, and the body keeps it.', params: preset({ setup: 'excretory', kind: 'saline' }) },
      { title: 'r to the fourth', ask: 'Narrow the artery 50 %, then 80 %. Does the flow fall in step?', reveal: '<b>Hardly at 50 %, by half at 80 %.</b> The narrow piece’s resistance is 16 times, then 625 times, normal — but it is only a small part of the branch until it dominates.', params: preset({ setup: 'circulatory', narrow: 80 }) },
      { title: 'Who does the sucking?', ask: 'Puncture the jar and pull the sheet. Do the balloons still fill?', reveal: '<b>No.</b> Air comes in through the hole and the jar’s pressure never drops. The lungs never sucked: the pressure difference across them did the work.', params: preset({ setup: 'respiratory', hole: true, pull: 3 }) },
      { title: 'Muscles only pull', ask: 'Push down on a scale with your hand. Which muscle is working?', reveal: '<b>The triceps</b>, on the back of the arm. The biceps cannot push; it relaxes while the triceps pulls the elbow straight. Every joint has a pair.', params: preset({ setup: 'muscular', mode: 'push', mass: 5 }) },
      { title: 'The ruler as a clock', ask: 'Text while you catch. How far does the ruler fall?', reveal: '<b>Further — often off the end.</b> Most of a reaction is decision time in the brain; split attention adds ~80 ms, which is 9 cm more ruler.', params: preset({ setup: 'nervous', who: 'other', distract: true }) }
    ],

    quiz: [
      { q: 'Amylase in a 60 °C water bath stops working because', options: ['the starch is used up', 'its shape is changed by the heat', 'the molecules move too slowly', 'iodine destroys it'], answer: 1, why: 'Heat unfolds the enzyme’s active site. Watch “enzyme active” fall within seconds at 60 °C.' },
      { q: 'After drinking a lot of water, urine becomes pale and plentiful because', options: ['the kidneys filter less', 'more ADH is released', 'water skips the kidneys', 'less ADH is released, so the kidneys keep less water'], answer: 3, why: 'Dilute blood switches ADH off; without it the collecting ducts stay shut to water.' },
      { q: 'Air enters the lungs because', options: ['the lungs suck it in', 'the diaphragm pushes air in', 'the chest’s pressure drops below the air outside', 'the windpipe pumps it'], answer: 2, why: 'Boyle’s law: more space, lower pressure. Puncture the jar and nothing fills.' },
      { q: 'To hold a 5 kg mass with the elbow at 90°, the biceps pulls about', options: ['490 N', '49 N', '5 N', '4900 N'], answer: 0, why: 'Its tendon is ~4 cm from the elbow against the load’s 35 cm: about 9 times the weight, plus the forearm.' },
      { q: 'A ruler falls 5 cm before being caught. The reaction time is about', options: ['0.05 s', '0.50 s', '1 s', '0.10 s'], answer: 3, why: 't = √(2 × 0.05 ÷ 9.81) ≈ 0.10 s.' }
    ],

    notes: '<p><b>Digestive.</b> Enzymes speed up the breakdown of food: amylase (saliva, pancreas) cuts starch into sugar. It works fastest near body temperature and a near-neutral pH; cold slows it, heat and strong acid change its shape for good.</p>' +
      '<p><b>Excretory.</b> The kidneys filter the blood (180 L a day), take back what the body needs and leave waste and extra water as urine. ADH from the brain controls how much water is kept.</p>' +
      '<p><b>Circulatory.</b> The heart pumps about 5 L a minute (rate × stroke volume). Flow through a vessel depends hugely on its width (r⁴), which is why a narrowed artery can starve the heart muscle.</p>' +
      '<p><b>Respiratory.</b> The diaphragm and rib muscles make the chest bigger; its pressure falls, and outside air pushes into the lungs.</p>' +
      '<p><b>Muscular.</b> Muscles pull on bones across joints, which act as levers. Muscles only pull, so they work in pairs (biceps and triceps).</p>' +
      '<p><b>Nervous.</b> Senses detect, nerves carry the signal to the brain, the brain decides and sends a signal back to the muscles. Reaction time can be measured with a falling ruler.</p>' +
      '<div class="pyq"><em>Misconception to catch</em> “Muscles push”, “the lungs suck air in”, and “the biceps only has to pull as hard as the load weighs”. Muscles only pull; the lungs are pushed open by the outside air; and the biceps pulls about nine times the load because it is fixed so close to the elbow.</div>'
  });

  L.models = L.models || {};
  L.models['g6b-systems-bench'] = { ENZ, amyRun, amyRate, halfLife, iodineOf, kidneyRun, sgOf, KID, cardiacOut, meanP, pulseP, branchFlow, poiseuilleRatio, eta, boyle, RESP, COMP, armForces, ARM, meanRT, trialsOf, tOfD, CUE, BASE: () => preset({}) };
})(window.InsightLab);
