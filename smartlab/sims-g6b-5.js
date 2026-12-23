/* ============================================================
   GRADE 6 · UNIT B · CELLS, BODIES AND SENSES
   6B-5  The Body During Exercise
   (B5.1 Digestion and circulation; B5.2 Circulation and respiration;
    B5.3 Nervous and muscular; B5.4 Excretion and internal balance;
    B5.5 Case study: exercise; B5.6 Interactions, generalised)

   One coupled model of a whole body, worked out second by second:
     muscle O₂ demand from the power on a cycle ergometer (≈ 11.8 mL/min per W),
     O₂ uptake with its 30-s lag, cardiac output and stroke volume to carry it
     (Fick: VO₂ = CO × a-v O₂ difference), heart rate = output ÷ stroke volume,
     ventilation set by CO₂ (a feed-forward plus 2 L/min per mmHg of PaCO₂),
     lactate past ~60 % of VO₂max, heat → sweat → water lost → plasma volume
     → stroke volume, and the blood shared between the organs.
     meal     — a meal's glucose: gut absorption, the portal vein and liver,
                insulin from the pancreas, uptake by muscle (and a walk).
     oxygen   — breathe 5 % CO₂, 12 % O₂ or pure O₂: what really drives breathing.
     move     — a motor-neuron pool driving a muscle (Henneman's size principle),
                rate coding, EMG, and fatigue (Rohmert's endurance curve).
     balance  — a long ride in the heat: core temperature, sweat, water, kidneys.
     exercise — rest → ride → recover, every system on one timeline.
     break    — anaemia, asthma, a blocked leg artery, dehydration, heart failure:
                watch the other systems compensate.
   Registration and every model load without a page; only drawing uses GL3 and A3.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
  const kit = () => window.KITMS;
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1000003) / 1000003; }; }
  const lerp = (a, b, t) => a + (b - a) * t;
  const hill = P => Math.pow(P, 2.7) / (Math.pow(P, 2.7) + Math.pow(26.8, 2.7));

  /* ============================================================
     THE BODY AT WORK — one integrator for oxygen, blood, breath, lactate, heat and water
     ============================================================ */
  const FIT = { untrained: { svMax: 85, name: 'untrained' }, trained: { svMax: 115, name: 'trained (endurance)' } };
  const FAULT = {
    none: { name: 'healthy', hb: 150, veMax: 150, leg: 1, pv: 1, sv: 1 },
    anaemia: { name: 'anaemia (Hb 90 g/L)', hb: 90, veMax: 150, leg: 1, pv: 1, sv: 1 },
    asthma: { name: 'asthma (airways narrowed)', hb: 150, veMax: 25, leg: 1, pv: 1, sv: 1 },
    artery: { name: 'a blocked leg artery', hb: 150, veMax: 150, leg: 0.35, pv: 1, sv: 1 },
    dehyd: { name: 'dehydration (2 L short)', hb: 150, veMax: 150, leg: 1, pv: 0.86, sv: 1 },
    heart: { name: 'a weak heart (heart failure)', hb: 150, veMax: 150, leg: 1, pv: 1, sv: 0.7 }
  };
  const GAS = { air: { name: 'room air', FiO2: 0.21, FiCO2: 0 }, co2: { name: '5 % CO₂ in air', FiO2: 0.2, FiCO2: 0.05 }, hypox: { name: '12 % O₂ (as at 4400 m)', FiO2: 0.12, FiCO2: 0 }, o2: { name: 'pure oxygen', FiO2: 1, FiCO2: 0 } };
  const CO2_GAIN = 2.0, O2_GAIN = 0.6;          // L/min per mmHg of PaCO₂ above 40; per mmHg of PaO₂ below 60
  const VD = 1.3;                               // breathing ÷ alveolar ventilation (dead space)
  /* the subject: age sets HRmax (Tanaka 208 − 0.7·age); fitness the biggest stroke volume */
  function subject(p) {
    const f = FAULT[p.setup === 'break' ? p.fault : 'none'];          // a fault belongs to the break set-up only
    return { HRmax: 208 - 0.7 * p.age, svMax: FIT[p.fit].svMax * f.sv, hb: f.hb, veMax: f.veMax, leg: f.leg, pv0: f.pv, mass: p.mass, vo2rest: 0.0036 * p.mass };
  }
  /* steady-state VO₂ asked for by the muscles at power P (W) */
  const vo2Need = (sub, P) => sub.vo2rest + 0.0118 * P;
  function vo2maxOf(sub, pv) {
    const svMax = sub.svMax * (0.55 + 0.45 * pv), COmax = sub.HRmax * svMax / 1000, CaO2 = sub.hb * 1.34 * 0.975;
    return COmax * Math.max(0, CaO2 - 50) / 1000 * (sub.leg < 1 ? (0.25 + 0.75 * sub.leg) : 1);
  }
  /* run the body for T seconds; power(t) W, gas(t) the gas breathed; env: air °C, humidity %, drink L/h */
  function bodyRun(p, power, gas, T, dt) {
    const sub = subject(p);
    const s = { vo2: sub.vo2rest, L: 1.0, temp: 37, water: 0, pv: sub.pv0, paco2: 40, urine: 0, ve: 6 }, out = [];
    for (let t = 0; t <= T + 1e-9; t += dt) {
      // a rider at 40 °C cannot go on; nor can one whose reserve is spent. Reserve: critical power (80 % of the most oxygen) and W′ ≈ 18 kJ for 70 kg (Monod and Scherrer)
      if (!s.stop && s.temp >= 40) { s.stop = 'hot'; s.stopT = t; }
      { const P0 = power(t), cp = Math.max(0, (0.8 * vo2maxOf(sub, s.pv) - sub.vo2rest) / 0.0118); if (s.left == null) s.left = 18000 * p.mass / 70; s.left = Math.min(18000 * p.mass / 70, s.left - (P0 - cp) * dt); if (!s.stop && P0 > 0 && s.left <= 0) { s.stop = 'spent'; s.stopT = t; } }
      const P = s.stop ? 0 : power(t), G = GAS[gas(t)], CaO2Full = sub.hb * 1.34;
      const vmax = vo2maxOf(sub, s.pv), need = vo2Need(sub, P), target = Math.min(need, vmax);
      s.vo2 += (target - s.vo2) * (1 - Math.exp(-dt / (target > s.vo2 ? 30 : 45)));
      // lactate: made past ~60 % of VO₂max (and fast if the need exceeds the max), cleared with a 10-min time constant
      const frac = need / Math.max(0.1, vmax), prod = 2 * Math.max(0, frac - 0.6) ** 2 + 1.5 * Math.max(0, need - vmax) / Math.max(0.1, vmax);
      s.L = clamp(s.L + (prod - (s.L - 1) / 10) * dt / 60, 0.8, 18);
      // breathing: VCO₂ from VO₂ (RER rises with effort) plus CO₂ from buffering lactate; solve for PaCO₂
      const RER = clamp(0.8 + 0.5 * clamp(frac - 0.5, 0, 0.5), 0.8, 1.05), vco2 = RER * s.vo2 + 0.25 * prod;
      // solve VE = drive(PaCO₂(VE), PaO₂(VE)) by bisection: the drive falls as VE rises, so there is one crossing
      const VEff = VD * 863 * vco2 / 40, gasAt = v => { const c = 863 * vco2 * VD / v + G.FiCO2 * 713; return [c, G.FiO2 * 713 - c / 0.8]; };
      const drive = v => { const [c, o] = gasAt(v); return Math.min(sub.veMax, Math.max(3, VEff + CO2_GAIN * (c - 40) + O2_GAIN * Math.max(0, 60 - o))); };
      let lo = 1, hi = 200; for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; if (m < drive(m)) lo = m; else hi = m; }
      let VE = (lo + hi) / 2; const gs = gasAt(VE), pc = gs[0], po = gs[1];
      s.ve = VE; s.paco2 = pc;
      const sat = hill(Math.max(1, Math.min(600, po))), CaO2 = CaO2Full * Math.min(1, sat);
      // the heart: output to carry the oxygen with the venous blood at least ~50 mL/L … (Fick), stroke volume rising, HR = CO ÷ SV
      const svMax = sub.svMax * (0.55 + 0.45 * s.pv), COmax = sub.HRmax * svMax / 1000;
      // … plus the extra blood sent to the skin to shed heat (it competes with the muscles in the heat)
      const skinX = clamp(0.003 * (s.sweat || 0) + 0.08 * Math.max(0, p.airT - 25), 0, 2.7);
      const CO = clamp(Math.max(5 * (p.mass / 70) + 5.5 * (s.vo2 - sub.vo2rest), s.vo2 * 1000 / Math.max(20, (CaO2 - 30) * 0.85)) + skinX, 3, COmax);
      const svRest = svMax * 0.82, SV = svRest + (svMax - svRest) * clamp((CO - 5) / 8, 0, 1), HR = clamp(CO * 1000 / SV, 35, sub.HRmax);
      // heat: 22 % efficient, so ~3.5 W of heat for each watt on the pedals; sweat follows core temperature
      const M = 1.2 * p.mass + P * (1 / 0.22 - 1), dry = 0.075 * p.mass * (s.temp - p.airT) * clamp(1 - 1.2 * (37 - s.temp), 0.45, 1),   // a cooling body narrows its skin vessels and keeps its heat
        Emax = clamp(170 * (5.62 - p.rh / 100 * 0.611 * Math.exp(17.27 * p.airT / (p.airT + 237.3))), 15, 1000) * Math.pow(p.mass / 70, 0.67);   // sweat dries by the difference in water vapour (kPa) between skin at 35 °C and the air (Magnus)
      const sweat = clamp(600 * (s.temp - 37), 0, Math.min(1000, Emax));
      s.temp += (M - dry - sweat) / (3470 * p.mass) * dt;
      s.sweat = sweat;
      // water: sweat (2.43 MJ per L) + breath; drinking replaces some; plasma volume follows; the kidneys hold water back
      const urine = (1.0 * clamp(1 - Math.max(0, s.water) * 0.4, 0.25, 1) * (1 - 0.6 * clamp(frac, 0, 1))) / 1000 / 60 + clamp(-s.water, 0, 1) * 0.0002;   // L/s: ADH and less kidney blood flow cut urine in exercise
      s.water = Math.max(-1.5, s.water + (sweat / 2.43e6 + 0.01 / 3600 * (VE / 10) + urine - p.drink / 3600) * dt);
      s.urine += urine * dt;
      s.pv = clamp(sub.pv0 - s.water * 0.08, 0.55, 1.1);
      // blood shared out: brain fixed, heart 4 %, skin with heat, gut and kidneys squeezed as effort rises, muscle the rest
      const effort = clamp((s.vo2 - sub.vo2rest) / Math.max(0.1, vmax - sub.vo2rest), 0, 1);
      // organs ask in proportion to body size; if the heart pumps less than they ask for, all but the brain and a trickle to muscle get the same smaller share
      const sz = p.mass / 70, brain = 0.75, least = 0.6 * sz, ask = [0.04 * CO, clamp(0.3 + 0.006 * Math.max(0, sweat) + 0.08 * Math.max(0, p.airT - 25), 0.2, 3), 1.4 * sz * (1 - 0.7 * effort), 1.1 * sz * (1 - 0.7 * effort), 0.5 * sz];
      const fit = Math.min(1, Math.max(0.05, (CO - brain - least) / ask.reduce((a, b) => a + b, 0))), [heart, skin, gut, kid, other] = ask.map(q => q * fit), muscle = CO - brain - heart - skin - gut - kid - other;
      out.push({ t, P, need, vo2: s.vo2, vmax, L: s.L, VE, paco2: pc, pao2: po, sat, CO, SV, HR, temp: s.temp, sweat, water: s.water, pv: s.pv, urine: s.urine * 1000, flow: { brain, heart, skin, gut, kidneys: kid, muscle, other }, stop: s.stop || '', stopT: s.stopT, effort, frac });
    }
    return out;
  }
  const rowAt = (R, t) => R[clamp(Math.round(t / (R[1] ? R[1].t - R[0].t : 1)), 0, R.length - 1)];
  /* steady state at a power, for the landscape plots */
  function steady(p, P) { const R = bodyRun(p, () => P, () => 'air', 300, 2), e = R[R.length - 1]; return e.stop ? R[Math.max(0, R.findIndex(q => q.stop) - 1)] : e; }

  /* ============================================================
     B5.1 · A MEAL — gut, portal vein, liver, insulin, muscle
     ============================================================ */
  const FOOD = { drink: { name: 'a glucose drink', tau: 30 }, bread: { name: 'white bread', tau: 40 }, pasta: { name: 'pasta', tau: 65 } };
  const DIAB = { none: { name: 'healthy', beta: 1, sens: 1, Ib: 8 }, type2: { name: 'type 2 diabetes', beta: 0.4, sens: 0.18, Ib: 14 }, type1: { name: 'type 1 diabetes', beta: 0, sens: 1, Ib: 0 } };
  const GVOL = 14 * 0.18;                        // g of glucose per mM in the body's 14 L of extracellular water
  function mealRun(p) {
    const f = FOOD[p.food], d = DIAB[p.diab], out = [], dt = 0.5;
    let G = d.Ib ? 5 : 8, I = d.Ib, eaten = 0;
    for (let m = 0; m <= 240 + 1e-9; m += dt) {
      const Ra = p.carbs * (m / (f.tau * f.tau)) * Math.exp(-m / f.tau);                   // g/min from the gut (gamma, all of it absorbed)
      const Itarget = d.Ib + d.beta * 14 * Math.max(0, G - 5) + (p.insulin && d.beta === 0 ? 30 * Math.exp(-m / 90) : 0);
      I += (Itarget - I) * (1 - Math.exp(-dt / 10));
      const walk = m >= p.walkAt && m < p.walkAt + p.walkMin ? p.walkW : 0;
      const brain = 0.083 * G / (G + 1) * 1.2, ins = 0.0052 * d.sens * I * G / 5, ex = 0.0004 * walk * G / 5;
      const renal = 0.06 * Math.max(0, G - 10);                                              // above ~10 mmol/L the kidneys can no longer hold it: glucose in the urine
      const HGO = 0.125 * clamp(1 + 0.6 * (1 - I / 8 * (d.sens < 1 ? d.sens * 1.5 : 1)), -0.3, 1.8);
      G = Math.max(1, G + (Ra * (1 - 0.3 * clamp(I / 40, 0, 1)) + HGO - brain - ins - ex - renal) * dt / GVOL);    // with insulin up, the liver keeps up to 30 % of what passes it
      eaten += Ra * dt;
      out.push({ m, G, I, Ra, HGO, uptake: brain + ins + ex, gutFlow: 1.4 + 1.0 * clamp(Ra / 0.8, 0, 1), eaten, walk });
    }
    const at = m => out[clamp(Math.round(m / dt), 0, out.length - 1)], peak = out.reduce((a, b) => b.G > a.G ? b : a);
    return { out, at, peak, g2h: at(120).G };
  }

  /* ============================================================
     B5.3 · MOTOR UNITS — the size principle, rate coding, EMG, fatigue
     ============================================================ */
  const MU = { N: 120, range: 100, fMin: 8, fMax: 35, gain: 0.6 };
  const MUSCLE = { hand: { name: 'a hand muscle (first dorsal interosseous)', rmax: 0.5 }, thigh: { name: 'a thigh muscle (vastus lateralis)', rmax: 0.8 } };
  function unitsOf(p) {
    const r = rng(500 + p.seed * 31), N = MU.N, out = [];
    for (let i = 0; i < N; i++) {
      const sz = Math.exp(Math.log(MU.range) * i / (N - 1)) / MU.range;                    // twitch force: the smallest 1 %, the largest 100
      const thr = MUSCLE[p.mus].rmax * (Math.exp(Math.log(30) * i / (N - 1)) - 1) / 29;      // recruitment threshold, smallest first
      out.push({ i, P: sz, size: Math.sqrt(sz), thr, dead: r() < p.loss / 100, cap: 1, on: false, rate: 0 });
    }
    if (p.reinn) { const alive = out.filter(u => !u.dead), lost = out.filter(u => u.dead).reduce((u, v) => u + v.P, 0); alive.forEach(u => { u.P += lost / Math.max(1, alive.length) * 1.0; }); }
    return out;
  }
  const exp = Math.exp, GAIN1 = 1 / (1 - exp(-((MU.fMax / 15) ** 2))), rateGain = f => (1 - exp(-f * f / 225)) * GAIN1;
  const rateOf = (u, E) => { if (E < u.thr) return 0; const f = MU.fMin + MU.gain * (E - u.thr) * 100; return f > MU.fMax ? MU.fMax : f; };
  function forceAt(U, E, total) { let F = 0; for (let i = 0; i < U.length; i++) { const u = U[i]; if (u.dead || E < u.thr) continue; F += u.P * u.cap * rateGain(rateOf(u, E)); } return F / total; }
  function solveE(U, target, total) { if (forceAt(U, 1, total) < target) return 1.01; let lo = 0, hi = 1; for (let k = 0; k < 17; k++) { const m = (lo + hi) / 2; if (forceAt(U, m, total) < target) lo = m; else hi = m; } return hi; }
  /* hold a force for T s: units tire in proportion to how hard they work (bigger, faster units tire faster) */
  const FATIGUE_K = 0.03;
  function holdRun(p, T, dt, untilFail) {
    const U = unitsOf(p), total = U.reduce((u, v) => u + (v.dead ? 0 : v.P), 0) || 1, fresh = unitsOf(Object.assign({}, p, { loss: 0, reinn: false })).reduce((u, v) => u + v.P, 0);
    const tgt = p.force / 100 * fresh / total, out = []; let fail = null;
    for (let t = 0; t <= T + 1e-9; t += dt) {
      const E = solveE(U, Math.min(tgt, 5), total), Eo = Math.min(E, 1);
      let emg = 0, n = 0;
      U.forEach(u => { u.rate = u.dead ? 0 : rateOf(u, Eo); u.on = u.rate > 0; if (u.on) { emg += Math.sqrt(u.P) * u.rate; n++; } if (p.fatigue) u.cap = Math.max(0.05, u.cap - FATIGUE_K * u.cap * (u.on ? rateGain(u.rate) ** 2 : 0) * (0.3 + 0.7 * u.size) * dt); });
      const F = forceAt(U, Eo, total) * total / fresh * 100;
      if (fail == null && E > 1) { fail = t; if (untilFail) break; }
      out.push({ t, E: Eo, F, emg, n, need: E });
    }
    return { out, fail, U, total, fresh };
  }
  const emgMax = p => { const U = unitsOf(Object.assign({}, p, { loss: 0 })); return U.reduce((s, u) => s + Math.sqrt(u.P) * MU.fMax, 0); };
  function endurance(p, force) { const R = holdRun(Object.assign({}, p, { force, fatigue: true }), 1200, 2, true); return R.fail == null ? Infinity : R.fail; }

  /* ============================================================
     SET-UPS AND PARAMETERS
     ============================================================ */
  const SETUPS = [
    { value: 'meal', label: 'A meal: from gut to blood to muscle', teaches: ['B5.1'] },
    { value: 'oxygen', label: 'What makes us breathe harder?', teaches: ['B5.2'] },
    { value: 'move', label: 'Nerves recruit muscle fibres', teaches: ['B5.3'] },
    { value: 'balance', label: 'A long ride in the heat: water and the kidneys', teaches: ['B5.4'] },
    { value: 'exercise', label: 'Rest, ride, recover: every system', teaches: ['B5.5'] },
    { value: 'break', label: 'Break one system: watch the others', teaches: ['B5.6'] }
  ];
  const is = v => S => S.p.setup === v;
  const isAny = (...v) => S => v.includes(S.p.setup);
  const BASE = {
    setup: 'meal',
    carbs: 75, food: 'drink', diab: 'none', insulin: false, walkW: 0, walkAt: 30, walkMin: 30,
    gas: 'co2', power: 120, fit: 'untrained', age: 15, mass: 60, airT: 20, rh: 50, drink: 0, ride: 6, fault: 'anaemia',
    mus: 'hand', force: 30, fatigue: true, loss: 0, reinn: false, seed: 1,
    lapse: 1, hours: 2
  };
  const SETUP_DEFAULTS = { meal: {}, oxygen: { power: 0 }, move: {}, balance: { airT: 32, rh: 50, power: 80, drink: 0 }, exercise: { power: 100 }, break: { power: 100, fault: 'anaemia' } };
  function preset(o) { return Object.assign({}, BASE, SETUP_DEFAULTS[o.setup || BASE.setup] || {}, o, { pre: 1, auto: 0 }); }   // auto: only the page's own first settings take a tab's defaults; a problem or a preset keeps what it says
  /* each set-up's protocol */
  const PROTO = {
    oxygen: { T: () => 300, power: () => () => 0, gas: p => t => t < GAS0 ? 'air' : p.gas },
    exercise: { T: p => RIDE0 + p.ride * 60 + 360, power: p => t => t >= RIDE0 && t < RIDE0 + p.ride * 60 ? p.power : 0, gas: () => () => 'air' },
    break: { T: p => RIDE0 + p.ride * 60 + 360, power: p => t => t >= RIDE0 && t < RIDE0 + p.ride * 60 ? p.power : 0, gas: () => () => 'air' },
    balance: { T: () => 3 * 3600, power: p => t => t < p.hours * 3600 ? p.power : 0, gas: () => () => 'air' }
  };

  /* ============================================================
     SETTING UP AND RUNNING
     ============================================================ */
  function setup(S) {
    S._places = null;                                   // a fresh start: the labels find their places again
    const p = S.p, first = S._lastSetup === undefined, fresh = p.pre;
    if (first ? p.auto && p.setup !== BASE.setup : (!p.pre && S._lastSetup !== p.setup)) Object.assign(p, SETUP_DEFAULTS[p.setup] || {});
    p.pre = 0; p.auto = 0; S._lastSetup = p.setup; const newSetup = S._lastS !== p.setup; S._lastS = p.setup; if (window.A3_6B) window.A3_6B.ask.sync(S, askKey(p), fresh || newSetup); S.beatN = 0; S.beat = 0; S.br = 0; S.brN = 0; S.flow = 0; S.door = 0;     // a new question: a new prediction
    S.ts = 0; S.R = null; S.Rh = null; S.meal = null; S.hold = null; S.phase = 0;
    const pr = PROTO[p.setup];
    if (pr) {
      const dt = p.setup === 'balance' ? 10 : 1;
      S.R = bodyRun(p, pr.power(p), pr.gas(p), pr.T(p), dt);
      if (p.setup === 'break') S.Rh = bodyRun(Object.assign({}, p, { fault: 'none' }), pr.power(p), pr.gas(p), pr.T(p), dt);
    }
    if (p.setup === 'meal') S.meal = mealRun(p);
    if (p.setup === 'move') S.hold = holdRun(p, 300, 0.5);
    if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -1.45, phi: 0.2, dist: 2, target: [0, 0, 0], fov: 0.62 }); S.cam.minDist = 0.05; S.cam.maxDist = 40; S.camFor = p.setup; }
  }
  const RIDE0 = 15, GAS0 = 20;                   // s of rest before the ride starts; s of room air before the gas                              // s of rest before the ride starts
  const T_OF = { meal: () => 240 * 60, oxygen: () => 300, move: () => 300, balance: p => p.hours * 3600 - 10, exercise: p => RIDE0 + p.ride * 60 + 360, break: p => RIDE0 + p.ride * 60 + 360 };
  const SPEED = { meal: 600, oxygen: 15, move: 12, balance: 900, exercise: 18, break: 18 };     // seconds of the experiment per second on screen, before the time-lapse
  function step(S, dt) {
    const p = S.p; if (S._ask !== askKey(p)) { setup(S); return; } if (window.A3_6B && window.A3_6B.ask.hold(S)) return;
    const r = S.R ? rowAt(S.R, S.ts) : null, hr = r ? r.HR : 70; S.beatN = (S.beatN || 0) + dt * hr / 60; const u = S.beatN % 1; S.beat = u < 0.35 ? Math.sin(u / 0.35 * Math.PI) : 0;
    const bpm = 12 + (r ? clamp(r.VE - 5, 0, 90) * 0.35 : 0); S.br = (S.br || 0) + dt * bpm / 60 * TAU; S.brN = (S.brN || 0) + dt * bpm / 60 * 0.6; S.flow = (S.flow || 0) + dt * (r ? r.CO / 6 : 1);
    S.phase = (S.phase || 0) + dt * (r && r.P > 0 ? TAU * 70 / 60 : 0); if (S.meal) S.door = (S.door || 0) + dt * (wait(S) ? 0.05 : clamp(S.meal.at(S.ts / 60).I / 30, 0.02, 2.2));
    S.ran = (S.ran || 0) + dt;
    S.ts = Math.min(T_OF[p.setup](p), S.ts + dt * SPEED[p.setup] * (p.lapse || 1));
  }
  const now = S => S.R ? rowAt(S.R, S.ts) : null;

  /* ============================================================
     THE QUESTION — asked first; the body waits at rest until it is answered
     ============================================================ */
  const g3 = () => window.A3_6B ? window.A3_6B.GL() : null, a3 = () => window.A3_6B, GOLD = '#FFD36B', BAD = '#FF9A8A';
  const askKey = p => [p.setup].concat({ meal: [p.carbs, p.food, p.diab, p.insulin, p.walkW, p.walkAt, p.walkMin], oxygen: [p.gas, p.mass], move: [p.force, p.mus, p.fatigue, p.loss, p.reinn, p.seed], balance: [p.airT, p.rh, p.drink, p.hours, p.power, p.fit, p.age, p.mass], exercise: [p.power, p.fit, p.age, p.mass, p.ride], break: [p.power, p.fit, p.age, p.mass, p.ride, p.fault] }[p.setup]).join('|');
  const said = S => S.ran > 0 ? 0 : -1;
  const ready = S => S._lastS === S.p.setup && !!({ meal: S.meal, move: S.hold }[S.p.setup] || S.R), Q = S => a3() && ready(S) ? a3().ask.get(S, question, evidence) : null, wait = S => { const A = Q(S); return !!A && said(S) < 0; }, early = S => !!Q(S) && !S._done && !S._free;
  const FOODQ = { drink: 'drink', bread: 'eat', pasta: 'eat' }, WHO = { none: '', type2: ' You have type 2 diabetes.', type1: ' You have type 1 diabetes.' };
  const SAYF = { anaemia: 'This rider’s blood carries less oxygen', asthma: 'This rider’s airways are squeezed narrow', artery: 'An artery to this rider’s leg is partly blocked', dehyd: 'This rider is 2 litres short of water', heart: 'This rider’s heart pushes out less blood each beat' };
  const stopOf = R => { const e = R && R[R.length - 1]; return e && e.stop ? e.stopT : Infinity; }, mid = (p, S) => Math.round(Math.min(RIDE0 + 180, RIDE0 + p.ride * 60 - 5, S ? Math.min(stopOf(S.R), stopOf(S.Rh)) - 3 : Infinity));
  const hard = p => p.airT >= 35 || p.power >= 140 || (p.airT >= 30 && p.rh >= 80), endOf = R => R[R.length - 1], wl = w => w >= -0.05 ? Math.max(0, w).toFixed(1) + ' litres short' : (-w).toFixed(1) + ' litres extra';
  function question(S) {
    const p = S.p;
    if (p.setup === 'meal') { const M = S.meal, G0 = M.at(0).G; return { q: 'You ' + FOODQ[p.food] + ' ' + p.carbs + ' g of ' + { drink: 'sugar in water', bread: 'carbohydrate in bread', pasta: 'carbohydrate in pasta' }[p.food] + '.' + WHO[p.diab] + ' What will your blood sugar do in 2 hours?', o: ['hardly change', 'rise, then come back', 'rise and stay high'], a: M.g2h >= 7.8 ? 2 : M.peak.G - G0 < 1 ? 0 : 1 }; }
    if (p.setup === 'oxygen') { const k = rowAt(S.R, 290).VE / rowAt(S.R, 10).VE; return { q: { co2: 'A little CO₂ is added to the air, with plenty of oxygen.', hypox: 'The air has little oxygen, as on a high mountain.', o2: 'You breathe pure oxygen.', air: 'You go on breathing room air.' }[p.gas] + ' What will your breathing do?', o: ['stay the same', 'grow a little', 'more than double'], a: k < 1.08 ? 0 : k <= 2 ? 1 : 2, k }; }
    if (p.setup === 'move') { const f = S.hold.fail; return { q: 'Hold ' + p.force + ' % of the most you can hold' + (p.loss > 0 ? ', with ' + p.loss + ' % of the nerve cells lost' : '') + '. How long before the arm gives way?', o: ['under a minute', '1 to 5 minutes', 'longer than 5'], a: f == null ? 2 : f < 60 ? 0 : 1, f }; }
    if (p.setup === 'balance' && hard(p)) { const e = endOf(S.R); return { q: 'Ride at ' + p.power + ' W for ' + p.hours + ' hour' + (p.hours === 1 ? '' : 's') + ', at ' + p.airT + ' °C in ' + (p.rh >= 70 ? 'damp' : p.rh <= 35 ? 'dry' : 'normal') + ' air. Can this rider finish?', o: ['yes', 'no, too hot inside', 'no, no strength left'], a: e.stop === 'hot' ? 1 : e.stop === 'spent' ? 2 : 0, fin: 1 }; }
    if (p.setup === 'balance') { const w = rowAt(S.R, p.hours * 3600 - 10).water; return { q: 'Ride for ' + p.hours + ' hour' + (p.hours === 1 ? '' : 's') + ' at ' + p.airT + ' °C, ' + (p.drink > 0 ? 'drinking ' + p.drink.toFixed(1) + ' L an hour' : 'with nothing to drink') + '. How much water will the body be short of?', o: ['hardly any', 'a glass to a litre', 'over a litre'], a: w < 0.25 ? 0 : w <= 1 ? 1 : 2, w }; }
    if (p.setup === 'exercise') { const k = rowAt(S.R, mid(p, S)).HR / rowAt(S.R, 10).HR; return { q: 'This heart beats ' + rowAt(S.R, 10).HR.toFixed(0) + ' times a minute at rest. How fast will it beat riding at ' + p.power + ' W?', o: ['about the same', 'up to twice as fast', 'more than twice'], a: k < 1.12 ? 0 : k <= 2 ? 1 : 2, k }; }
    const k = rowAt(S.R, mid(p, S)).HR / rowAt(S.Rh, mid(p, S)).HR; return { q: SAYF[p.fault] + '. Next to a healthy rider at ' + p.power + ' W, how will the heart beat?', o: ['faster', 'just the same', 'slower'], a: k > 1.03 ? 0 : k < 0.97 ? 2 : 1, k };
  }
  function evidence(S, A) {
    const p = S.p;
    return p.setup === 'meal' ? S.ts >= 7200 : p.setup === 'oxygen' ? S.ts >= 220 : p.setup === 'move' ? S.ts >= (A.f == null ? 299 : A.f) : p.setup === 'balance' ? S.ts >= Math.min(p.hours * 3600 - 10, A.fin ? stopOf(S.R) + 60 : Infinity) : S.ts >= mid(p, S);
  }

  /* ============================================================
     THE STAGE
     ============================================================ */
  const lay = g => a3().lay(g, 1, { over: 1 });
  const rim = (g, Ly, t, b) => a3().rim(g, Ly, 0, t, b), wide = (f, Ly) => a3().wide(f, Ly), av = (S, Ly) => a3().ask.avoid(S, Ly, Q(S)), box = Ly => ({ x: Ly.c[0][0] - Ly.R, y: Ly.c[0][1] - Ly.R, w: 2 * Ly.R, h: 2 * Ly.R });
  const hole = (S, g, Ly, o) => a3().porthole(S, g, Object.assign({ cx: Ly.c[0][0], cy: Ly.c[0][1], R: Ly.R }, o));
  const fmtClock = s => s < 60 ? s.toFixed(0) + ' s' : s < 3600 ? Math.floor(s / 60) + ' min ' + String(Math.floor(s % 60)).padStart(2, '0') : Math.floor(s / 3600) + ' h ' + String(Math.floor(s % 3600 / 60)).padStart(2, '0') + ' min';
  const lph = r => r.sweat / 2430 * 3.6, FOG = ['#51647E', '#121A26'], LIT = { env: 0.62, key: 2.4, light: [-0.5, -0.9, 0.8] };

  /* ---------- 1 · a meal: from the gut to the liver to every muscle ---------- */
  const TAB = [-0.43, -0.12, 1.02];
  function drawMeal(S, g, Ly) {
    const p = S.p, G = g3(), rect = Ly.rect, live = said(S) >= 0, M = S.meal, r = M.at(S.ts / 60), u = p.carbs / 150, open = clamp(r.I / 45, 0, 1); S._ml = { gut: live ? clamp(r.Ra / 1.2, 0, 1) : 0, blood: clamp((r.G - 3) / 11, 0.08, 1), food: p.food, u: live ? u * clamp(1 - S.ran / 1.2, 0, 1) : u };
    const sc = G.scene(S, 'meal', K => { K.fluid(...FOG); const B = a3().body(K, {}), c = a3().sugarTrail(K, {}), m = a3().meal(K, { at: TAB }); S._mt = m; return s => { const o = s._ml; B.set({ beat: s.beat || 0, breath: 0.5 - 0.5 * Math.cos((s.t || 0) * 1.6) }); c.set({ gut: o.gut, blood: o.blood, t: s.t || 0 }); m.set(o.food, o.u); }; }, Object.assign({ id: 'meal', focus: [0, 0, 1.2], radius: 0.95, frame: wide([[-0.58, -0.1, 0.84], [0.42, 0.1, 1.80]], Ly), view: { theta: -1.46, phi: 0.06 } }, LIT)); G.draw(g, S, sc, { rect, bg: '#121A26' });
    const h = [TAB[0], TAB[1] - 0.03, TAB[2] + 0.05 + 0.13 * u]; G.handle(g, S, h, 'carbs', { r: 14 }); G.labels(g, S, [{ at: h, text: p.carbs + ' g', sub: Ly.nar ? '' : 'drag for more or less', side: 't', r: 15, colour: GOLD }, { at: [0.03, -0.10, 0.97], text: 'gut', sub: Ly.nar || !live ? '' : r.Ra > 0.02 ? 'sugar goes in' : 'empty again', side: 'r', r: 50 }, { at: [-0.06, -0.10, 1.12], text: 'liver', sub: Ly.nar || !live ? '' : r.HGO >= 0 ? 'letting sugar out' : 'storing sugar', side: Ly.nar ? 'r' : 'l', r: Ly.nar ? 60 : 40 }, !Ly.nar && { at: [0.012, -0.10, 1.27], text: 'heart', side: 'r', r: 60 }, !Ly.nar && { at: [0.25, -0.04, 1.14], text: 'muscle', side: 'r', r: 16 }], { rect, avoid: av(S, Ly) });
    const cam = hole(S, g, Ly, { id: 'door', key: 'mdoor', bg: '#16283A', cam: { theta: -1.40, phi: 0.22, dist: 24.2, target: [0, 0, 0] }, scene: { focus: [0, 0, 0], radius: 8, env: 0.7, key: 2.2, light: [-0.4, -0.9, 0.7] }, build: K => { const b = a3().bilayer(K); return s => b.step(s.door || 0); } }); if (!Ly.nar) G.labels(g, S, [{ at: [0.9, -0.8, -2.4], text: 'a door for sugar', sub: live ? open > 0.4 ? 'insulin holds many open' : open > 0.12 ? 'a few are open' : 'nearly all shut' : 'insulin opens it', side: 'b' }], { cam, rect: box(Ly) }); rim(g, Ly, 'the skin of a muscle cell', [2, Ly.R / 7.2, '2 nm']);
  }

  /* ---------- 2 · what makes us breathe: a mask, a bag of gas, and the blood ---------- */
  const BAGC = { air: '#8FB8D8', co2: '#9AA3AE', hypox: '#C9B6E8', o2: '#5FC0FF' }, GN = { air: 'room air', co2: 'air with 5 % CO₂', hypox: 'thin air, 12 % oxygen', o2: 'pure oxygen' };
  function drawGas(S, g, Ly) {
    const p = S.p, G = g3(), rect = Ly.rect, live = said(S) >= 0, r = now(S), on = live && S.ts >= GAS0, up = r.VE / rowAt(S.R, 10).VE; S._gs = { b: 0.5 - 0.5 * Math.cos(S.br || 0), d: clamp(0.35 + 0.10 * (r.VE / 5 - 1), 0.35, 1), c: BAGC[p.gas], t: S.brN || 0 };
    const sc = G.scene(S, 'gas', K => { K.fluid(...FOG); const B = a3().body(K, { show: ['resp', 'circ', 'dig'], open: { trunk: true, head: false } }), c = a3().mask(K, {}); B.dia.visible = true; B.dia.material.transparent = false; B.dia.material.opacity = 1; B.dia.material.color.set('#EFA08C'); return s => { const o = s._gs, dn = clamp(o.b * o.d * 1.4, 0, 1); B.dia.position.z = 1.158 - 0.016 * dn; B.dia.scale.set(1, 1, 1.15 - 0.6 * dn); B.set({ beat: s.beat || 0, breath: o.b * o.d * 1.5 }); c.set(o.b * o.d, o.c, o.t); }; }, Object.assign({ id: 'gas', focus: [0, 0, 1.35], radius: 0.8, frame: wide([[-0.34, -0.1, 0.98], [0.46, 0.1, 1.80]], Ly), view: { theta: -1.44, phi: 0.06 } }, LIT)); G.draw(g, S, sc, { rect, bg: '#121A26' });
    const h = [0.335, -0.11, 1.33]; G.handle(g, S, h, 'gas', { r: 14 }); G.labels(g, S, [{ at: h, text: GN[p.gas], sub: Ly.nar ? '' : 'tap to change the gas', side: 'b', r: 18, colour: GOLD }, { at: [-0.08, -0.10, 1.33], text: 'lungs', sub: Ly.nar ? '' : r.VE.toFixed(1) + ' L of air a minute', side: 'l', r: 40 }, !Ly.nar && { at: [0.05, -0.07, 1.180], text: 'diaphragm', sub: 'pulls down to fill the lungs', side: 'r', r: 60 }], { rect, avoid: av(S, Ly) });
    S._bgp = S._bgp || {}; S._bg = { t: S.flow || 0, hb: 1, co2: clamp(0.35 + (r.paco2 - 40) / 12, 0.08, 1), o2: clamp(r.pao2 / 160, 0.1, 1) }; const cam = hole(S, g, Ly, { id: 'bl', key: 'blood', bg: '#200C10', cam: { theta: -1.50, phi: 0.14, dist: 2.5, target: [0, 0, 0] }, scene: { focus: [0, 0, 0], radius: 1.1, env: 0.6, key: 2.4 }, build: K => { K.fluid('#7A3A3E', '#200C10'); const c = a3().bloodGas(K); return s => c.set(Object.assign(s._bg, { pin: s._bgp })); } }); if (!Ly.nar) G.labels(g, S, [S._bgp.coAt && { at: S._bgp.coAt, text: 'CO₂', sub: 'black carbon, blue oxygen', side: 't' }, S._bgp.o2At && { at: S._bgp.o2At, text: 'oxygen', sub: 'blue pairs', side: 'b' }], { cam, rect: box(Ly) }); rim(g, Ly, 'the blood: ' + (r.paco2 > 42 ? 'more CO₂ than usual' : r.paco2 < 38 ? 'less CO₂ than usual' : r.pao2 < 80 ? 'less oxygen than usual' : r.pao2 > 130 ? 'more oxygen than usual' : 'as usual')); void on; void up;
  }

  /* ---------- 3 · holding a weight: the brain calls up more and more fibres ---------- */
  function drawHold(S, g, Ly) {
    const p = S.p, G = g3(), rect = Ly.rect, live = said(S) >= 0, r = holdNow(S), kg = p.force / 4, sag = clamp((p.force - r.F) / p.force, 0, 1), shake = r.E > 0.8 && live ? 0.012 * Math.sin((S.t || 0) * 31) : 0; S._al = { angle: (88 + 62 * sag) * Math.PI / 180 + shake, ins: 0.04, bic: live ? clamp(r.F / 100, 0.15, 1) : 0.1, tri: 0, mass: Math.max(1, kg), mode: 'hold' };
    const sc = G.scene(S, 'arm', K => { K.fluid(...FOG); const c = a3().armLever(K); S._ar5 = c; return s => c.set(s._al); }, Object.assign({ id: 'hold', focus: [0.1, 0, 0.1], radius: 0.5, frame: wide([[-0.16, -0.05, -0.26], [0.42, 0.05, 0.40]], Ly), view: { theta: -1.50, phi: 0.08 } }, LIT)); G.draw(g, S, sc, { rect, bg: '#121A26' }); const o = S._ar5, h = [o.load[0], -0.05, o.load[2]];
    G.handle(g, S, h, 'force', { r: 14 }); G.labels(g, S, [{ at: h, text: p.force + ' % of the most', sub: Ly.nar ? '' : 'drag for more or less', side: 'b', r: 15, colour: GOLD }, { at: o.biMid, text: 'biceps', sub: Ly.nar ? '' : live ? 'pulling ' + r.F.toFixed(0) + ' %' : 'ready', side: 'r', r: 40, colour: live && sag > 0.1 ? BAD : null }, !Ly.nar && { at: [0, -0.03, 0], text: 'elbow', side: 'b', r: 18 }], { rect, avoid: av(S, Ly) });
    const sh = live ? r.n / MU.N : 0; S._fb = [sh, live ? 0.55 + 0.45 * Math.abs(Math.sin((S.t || 0) * 9)) : 0]; hole(S, g, Ly, { id: 'fib', key: 'fib5', bg: '#2A1418', cam: { theta: -1.42, phi: 0.24, dist: 2.1, target: [0, 0, 0] }, scene: { focus: [0, 0, 0], radius: 1.1, env: 0.6, key: 2.4 }, build: K => { K.fluid('#7A3A3E', '#200C10'); const c = a3().fibreBundle(K); return s => c.set(...s._fb); } }); rim(g, Ly, live ? 'nerve cells firing: ' + r.n + ' of ' + MU.N : 'its fibres, and the nerve that wakes them', [50, Ly.R / 55, '50 µm']);
  }
  const holdNow = S => { const H = S.hold; return H.out[clamp(Math.round(S.ts / 0.5), 0, H.out.length - 1)]; };

  /* ---------- 4, 5, 6 · the rider: chest see-through, sweat on the skin, and one organ closer ---------- */
  const THERM = [-0.60, 0.04, 0], TAPF = { heart: 'heart', asthma: 'lungs', artery: 'legs', anaemia: 'blood', dehyd: 'skin' }, TAPT = { heart: 'heart', asthma: 'airways', artery: 'leg artery', anaemia: 'blood', dehyd: 'water' }, WINF = { anaemia: 'blood', asthma: 'airway', artery: 'artery', dehyd: 'duct', heart: 'heart' };
  function drawRide(S, g, Ly) {
    const p = S.p, G = g3(), rect = Ly.rect, live = said(S) >= 0 || !Q(S), r = now(S), hot = p.setup === 'balance', brk = p.setup === 'break'; S._rd = { phase: S.phase || 0, beat: S.beat || 0, breath: 0.5 - 0.5 * Math.cos(S.br || 0), sweat: clamp(lph(r) / 0.7, 0, 1), heat: clamp((r.temp - 37) / 2, 0, 1), off: '', slump: r.stop ? clamp((S.ts - r.stopT) / (hot ? 300 : 12), 0, 1) : 0, knob: -2.2 + p.power / 300 * 4.4, t: S.t || 0, w: r.P, air: p.airT };
    const sc = G.scene(S, 'ride' + (hot ? 'h' : ''), K => { K.lab({ w: 0.01, d: 0.01, top: 'matt', room: 0.62, tint: hot ? '#F2DDBE' : '#DCE4EC' }); K.cyl(1.35, 0.03, 'rubber', { at: [0.10, 0, -0.031], m: { color: '#5E6875' } }); const c = a3().rider(K, {}); S._rider = c; const th = hot ? K.group({ at: THERM }) : null; let bar = null; if (th) { K.cyl(0.10, 0.02, 'castIron', { in: th }); K.rod([0, 0, 0.02], [0, 0, 0.62], 0.012, 'steel', { in: th }); K.box([0.13, 0.03, 0.72], 'plastic', { in: th, at: [0, 0, 0.98], bevel: 0.012, m: { color: '#F6F4EC' } }); K.rod([0, -0.022, 0.70], [0, -0.022, 1.28], 0.013, 'glass', { in: th }); K.sphere(0.026, 'gloss', { in: th, at: [0, -0.024, 0.69], m: { color: '#D8322A' } }); bar = K.cyl(0.009, 1, 'gloss', { in: th, at: [0, -0.024, 0.70], bevel: 0, m: { color: '#D8322A' } }); const sk = K.screen(0.12, 0.60, { in: th, at: [0, -0.0165, 0.99], rot: [Math.PI / 2, 0, 0], px: 128, clear: true }); sk.paint('t', (x, w, q) => { x.fillStyle = '#1C2430'; x.font = '700 30px "IBM Plex Sans",sans-serif'; x.textAlign = 'right'; x.textBaseline = 'middle'; for (let i = 0; i <= 8; i++) { const y = q * (1 - (0.01 + i / 8.4)); x.fillRect(w * 0.64, y - 2, w * 0.26, 4); if (i % 2 === 0) x.fillText(String(i * 5 + 5), w * 0.40, y); } }); }
      return s => { const o = s._rd; c.set(o); c.mt.show(String(Math.round(o.w)), 'W'); if (bar) bar.scale.z = 0.02 + (o.air - 5) / 42 * 0.60; }; }, { id: hot ? 'hot' : 'ride', focus: [0.1, 0, 0.9], radius: 1.2, env: 0.55, key: 2.2, frame: wide(Ly.mainH && brk ? [[-0.40, -0.2, 0.70], [0.62, 0.2, 1.62]] : [[hot ? -0.72 : -0.52, -0.2, 0.10], [0.70, 0.2, Ly.mainH ? 1.84 : 1.99]], Ly), view: { theta: -1.44, phi: 0.07 } }); G.draw(g, S, sc, { rect, bg: '#1B2430' });
    const c = S._rider, L = [], kb = c.knobAt; if (!hot) { G.handle(g, S, kb, 'power', { r: 13 }); L.push({ at: kb, text: p.power + ' W', sub: Ly.nar ? '' : 'turn: harder', side: 'b', r: 15, colour: GOLD }); }
    if (hot) { const q = [THERM[0], -0.03, 0.72 + (p.airT - 5) / 42 * 0.60]; G.handle(g, S, q, 'airT', { r: 13 }); L.push({ at: q, text: p.airT + ' °C', sub: Ly.nar ? '' : 'drag: hotter', side: 'r', r: 15, colour: GOLD }, { at: c.at.skin, text: 'skin', sub: Ly.nar ? '' : live && S.ts > 0 ? 'sweat: ' + lph(r).toFixed(2) + ' L an hour' : 'dry', side: 'r', r: 18 }, !Ly.nar && { at: c.at.heart, text: 'heart', sub: r.HR.toFixed(0) + ' beats a minute', side: 'r', r: 60 }); }
    else if (brk) { const at = Object.assign({ blood: [0.29, -0.235, 1.21] }, c.at); Object.keys(TAPF).forEach(k => { const q = at[TAPF[k]], on = p.fault === k; G.handle(g, S, q, 'flt-' + k, { r: 11 }); L.push({ at: q, text: (on && !Ly.nar ? 'trouble: ' : '') + (Ly.nar && k === 'artery' ? 'leg' : TAPT[k]), side: { heart: 'l', asthma: 'l', artery: 'l', anaemia: 'r', dehyd: Ly.nar ? 'r' : 't' }[k], r: Ly.nar ? 50 : 44, colour: on ? BAD : GOLD }); }); }
    else L.push({ at: c.at.heart, text: 'heart', sub: Ly.nar ? '' : r.HR.toFixed(0) + ' beats a minute', side: 'l', r: 70 }, { at: c.at.lungs, text: 'lungs', sub: Ly.nar ? '' : r.VE.toFixed(0) + ' L of air a minute', side: 'l', r: 70 }, !Ly.nar && { at: c.at.legs, text: 'leg muscles', sub: r.P > 0 ? 'using most of the oxygen' : 'at rest', side: 'l', r: 40 }, !Ly.nar && { at: c.at.skin, text: 'skin', sub: r.temp.toFixed(1) + ' °C inside', side: 'r', r: 40 });
    G.labels(g, S, L, { rect, avoid: av(S, Ly) }); organ(S, g, Ly, hot ? 'duct' : brk ? WINF[p.fault] : 'heart', r);
  }
  /* the round window: the organ the question is about */
  function organ(S, g, Ly, k, r) {
    const p = S.p, G = g3(), F = brk => p.setup === 'break' && p.fault === brk, wet = { focus: [0, 0, 0], env: 0.62, key: 2.4 };
    if (k === 'heart') { S._hc = [S.beatN || 0, S.beat || 0]; const cam = hole(S, g, Ly, { id: 'heart', key: 'hcut', bg: '#241014', cam: { theta: -1.53, phi: 0.06, dist: 2.2, target: [0.0, 0, 0.11] }, scene: Object.assign({ radius: 0.8 }, wet), build: K => { K.fluid('#7A3A3E', '#200C10'); const c = a3().heartCut(K, {}); return s => c.step(...s._hc); } }); void cam; rim(g, Ly, F('heart') ? 'a weak heart: ' + r.SV.toFixed(0) + ' mL a beat' : 'the heart: ' + r.HR.toFixed(0) + ' beats a minute'); return; }
    if (k === 'blood') { S._bg = { t: S.flow || 0, hb: FAULT[p.fault].hb / 150, co2: 0.35, o2: 0.6 }; hole(S, g, Ly, { id: 'bl', key: 'blood', bg: '#200C10', cam: { theta: -1.50, phi: 0.14, dist: 2.5, target: [0, 0, 0] }, scene: Object.assign({ radius: 1.1 }, wet), build: K => { K.fluid('#7A3A3E', '#200C10'); const c = a3().bloodGas(K); return s => c.set(s._bg); } }); rim(g, Ly, 'the blood: 6 red cells where there should be 10'); return; }
    if (k === 'airway') { S._aw = [0.34, S.flow || 0]; const cam = hole(S, g, Ly, { id: 'aw', key: 'airway', bg: '#2A1814', cam: { theta: -1.5, phi: 0.08, dist: 1.75, target: [0, 0, 0] }, scene: Object.assign({ radius: 0.8 }, wet), build: K => { K.fluid('#7A4A48', '#1E1014'); const c = a3().airway(K); return s => c.set(...s._aw); } }); if (!Ly.nar) G.labels(g, S, [{ at: [0.0, -0.1, 0.44], text: 'muscle ring', sub: 'squeezing', side: 't' }, { at: [0, -0.1, 0], text: 'air', sub: 'too little room', side: 'b', r: 24 }], { cam, rect: box(Ly) }); rim(g, Ly, 'a small airway in the lung', [0.5, Ly.R / 0.9 * 0.55, '0.5 mm']); return; }
    if (k === 'artery') { S._ao = { n: 0.72, len: 1, dist: (S.flow || 0) * 0.12 }; hole(S, g, Ly, { id: 'ao', key: 'art5', bg: '#241014', cam: { theta: -1.5, phi: 0.12, dist: 2.3, target: [0, 0, 0] }, scene: Object.assign({ radius: 1 }, wet), build: K => { K.fluid('#7A3A3E', '#200C10'); const c = a3().arteryOpen(K); return s => c.set(s._ao); } }); rim(g, Ly, 'the leg’s artery: a fatty lump in the way'); return; }
    const dry = p.setup === 'balance' ? clamp(0.30 + (1 - r.pv) * 5, 0.2, 1) : clamp(0.30 + (1 - r.pv) * 5, 0.2, 1); S._du = { doors: dry, t: S.t || 0, conc: dry }; const cam = hole(S, g, Ly, { id: 'duct', key: 'duct', bg: '#2A1814', cam: { theta: -1.5, phi: 0.10, dist: 3.5, target: [0.06, 0, 0] }, scene: Object.assign({ radius: 1.4 }, wet), build: K => { K.fluid('#7A4A48', '#1E1014'); const c = a3().kidneyDuct(K); return s => c.set(s._du); } }); if (!Ly.nar) G.labels(g, S, [{ at: [0, -0.2, -0.3], text: 'urine on its way out', side: 'b', r: 26 }, { at: [0.42, -0.1, 0.4], text: 'water doors', sub: dry > 0.6 ? 'nearly all open: water is saved' : 'some open', side: 't' }], { cam, rect: box(Ly) }); rim(g, Ly, 'in the kidney: ' + r.urine.toFixed(0) + ' mL of urine so far');
  }
  function drawStage(S, g) {
    const p = S.p, K = kit(), ctx = g.ctx; if (S._ask !== askKey(p)) setup(S); if (!K || !g3() || !a3() || g.w < 160 || g.h < 160) return; const Ly = lay(g), A = Q(S); ctx.fillStyle = '#07090E'; ctx.fillRect(0, 0, g.w, g.h);
    ({ meal: drawMeal, oxygen: drawGas, move: drawHold }[p.setup] || drawRide)(S, g, Ly); a3().ask.pills(S, g, Ly, A); const H = headerOf(S); K.header(g, H[0], H[1]);
  }

  /* the headline: the question, then what is happening, then what was found */
  const ttl = S => ({ meal: 'A meal on its way to the muscles', oxygen: 'Breathing through a mask', move: 'One arm, one weight', balance: 'A long ride in the heat', exercise: 'Rest, ride, recover', break: 'A ride with one thing wrong' })[S.p.setup];
  function headerOf(S) {
    const p = S.p, A = Q(S), k = said(S), done = !A || S._done, join = (...a) => a.filter(Boolean).join(' · '), mine = '', you = '';
    if (p.setup === 'meal') { const M = S.meal, r = M.at(S.ts / 60), m = S.ts / 60; if (k < 0) return [ttl(S), 'blood sugar now: ' + r.G.toFixed(1) + ' · it waits for your answer']; if (!done) return ['Blood sugar ' + r.G.toFixed(1) + ', ' + m.toFixed(0) + ' minutes after eating', join(you, 'follow the yellow dots: gut, liver, heart, muscles')]; const walk = p.walkW > 0 ? 'the walk burned some of it' : ''; return [M.g2h >= 7.8 ? 'At 2 hours the sugar is still ' + M.g2h.toFixed(1) + (M.g2h >= 11.1 ? ': a doctor would say diabetes' : ': higher than it should be') : 'It rose to ' + M.peak.G.toFixed(1) + ' and came back to ' + M.g2h.toFixed(1) + ' by 2 hours', join(mine, p.diab === 'type1' && !p.insulin ? 'no insulin, so the muscle cells’ doors stay shut' : p.diab === 'type2' ? 'the cells hardly listen to insulin' : 'insulin let the muscles and liver take it in', walk)]; }
    if (p.setup === 'oxygen') { const r = now(S), r0 = rowAt(S.R, 10), re = rowAt(S.R, 290); if (k < 0) return [ttl(S), 'breathing now: ' + r.VE.toFixed(1) + ' litres of air a minute']; if (!done) return [(S.ts < GAS0 ? 'Room air first: ' : 'Breathing ' + GN[p.gas] + ': ') + r.VE.toFixed(1) + ' litres a minute', join(you, 'watch the lungs, the bag and the blood')]; return ['Breathing went from ' + r0.VE.toFixed(1) + ' to ' + re.VE.toFixed(1) + ' litres a minute', join(mine, p.gas === 'co2' ? 'the brain feels even a little extra CO₂' : p.gas === 'hypox' ? 'the blood’s oxygen fell to ' + re.pao2.toFixed(0) + ', yet the brain hardly noticed' : p.gas === 'o2' ? 'extra oxygen changes nothing: CO₂ is what counts' : 'CO₂ stays steady, so breathing does too')]; }
    if (p.setup === 'move') { const r = holdNow(S), f = S.hold.fail; if (k < 0) return [ttl(S), 'the weight waits for your answer']; if (!done) return ['Holding for ' + fmtClock(S.ts) + ': ' + r.n + ' of ' + MU.N + ' nerve cells firing', join(you, 'tired fibres pull less, so the brain calls up more')]; return [f == null ? 'Still holding after 5 minutes' : 'The arm gave way after ' + fmtClock(f), join(mine, f == null ? 'at this weight the fibres hardly tire' : (p.loss > 0 ? 'every nerve cell left was firing, and there were no more to call' : 'every nerve cell was firing, and there were no more to call'))]; }
    const r = now(S);
    if (p.setup === 'balance') { const e = rowAt(S.R, p.hours * 3600 - 10); if (k < 0) return [ttl(S), join(p.power + ' W', p.rh + ' % humidity', 'the ride waits for your answer')]; if (!done) return [fmtClock(S.ts) + ': ' + wl(r.water), join(you, r.stop ? (r.stop === 'hot' ? 'too hot: the rider has stopped' : 'worn out: the rider has stopped') : 'heart ' + r.HR.toFixed(0) + ' a minute', 'body ' + r.temp.toFixed(1) + ' °C')]; if (e.stop) return ['The rider had to stop after ' + fmtClock(e.stopT) + ': ' + (e.stop === 'hot' ? '40 °C inside' : 'no strength left'), join(mine, wl(rowAt(S.R, e.stopT).water) + ' by then', e.stop === 'hot' ? p.rh > 70 ? 'in damp air sweat cannot dry, so the heat stays in' : 'the muscles made heat faster than sweat could carry it off' : 'too hard a pace to keep up')]; return [(A.fin ? 'Yes, all ' + p.hours + ' h: ' : 'After ' + p.hours + ' h: ') + wl(e.water) + ', and a body at ' + e.temp.toFixed(1) + ' °C', join(mine, e.water < -0.05 ? 'the kidneys let the extra water go: ' + e.urine.toFixed(0) + ' mL of urine' : e.temp > 39 ? 'in damp air sweat hardly dries, so the heat stays in' : 'the kidneys made only ' + e.urine.toFixed(0) + ' mL of urine to save water')]; }
    if (p.setup === 'break') { const m = mid(p, S), e = rowAt(S.R, m), h = rowAt(S.Rh, m); if (k < 0) return [ttl(S), 'tap another gold ring for a different trouble']; if (!done) return [S.ts < RIDE0 ? 'Resting: the ride starts in a moment' : 'Riding: heart ' + r.HR.toFixed(0) + ', a healthy one ' + rowAt(S.Rh, S.ts).HR.toFixed(0), join(you, r.stop ? 'worn out: this rider has stopped' : '')]; return ['Heart ' + e.HR.toFixed(0) + ' a minute; the healthy rider’s, ' + h.HR.toFixed(0), join(mine, { anaemia: 'thin blood must go round faster to bring the same oxygen', heart: 'smaller beats, so it needs more of them', dehyd: 'less water, less blood in each beat', asthma: 'the heart cannot help here: CO₂ builds up to ' + e.paco2.toFixed(0) + ' instead of 40', artery: 'the leg gets too little blood, so its muscles tire and burn' }[p.fault])]; }
    const e = rowAt(S.R, mid(p, S)), r0 = rowAt(S.R, 10); if (k < 0) return [ttl(S), join(p.age + ' years old', FIT[p.fit].name, 'the ride waits for your answer')]; if (!done) return [(S.ts < RIDE0 ? 'Resting' : 'Riding at ' + r.P + ' W') + ': heart ' + r.HR.toFixed(0) + ', breathing ' + r.VE.toFixed(0) + ' litres a minute', you]; if (p.power < 5) return ['No work, no change: the heart stays at ' + e.HR.toFixed(0), join(mine, 'turn the knob to make the legs work')]; return ['The heart went from ' + r0.HR.toFixed(0) + ' to ' + e.HR.toFixed(0) + ' beats a minute', join(mine, 'the leg muscles used ' + (e.vo2 / r0.vo2).toFixed(0) + ' times the oxygen', r.stop ? 'too hard to keep up: the rider stopped after ' + fmtClock(r.stopT - RIDE0) : S.ts > RIDE0 + p.ride * 60 ? 'now it is recovering' : '')];
  }

  /* ============================================================
     PLOTS
     ============================================================ */
  function timePlot(S, g, series, tmax, xl, ymax, yl) {
    const K = kit(), Kk = K.plotKey(g, series.map(s => ({ c: s.c, label: s.label, dash: s.dash })));
    const P = g.Plot({ xmin: 0, xmax: tmax, ymin: 0, ymax, pad: { t: Kk.t }, xlabel: xl, ylabel: yl, xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
    P.clip(() => { series.forEach(s => P.line(s.pts, s.c, s.w || 2.2, s.dash)); });
    Kk.draw(P); return P;
  }
  function plot1(S, g) {
    const p = S.p; if (early(S)) return a3().ask.hold(g);
    if (p.setup === 'meal') {
      const M = S.meal, ref = mealRun(Object.assign({}, p, { diab: 'none', walkW: 0 })), m = S.ts / 60;
      const P = timePlot(S, g, [{ c: 'rgba(201,212,234,.5)', label: 'healthy, no walk', dash: [4, 3], w: 1.3, pts: ref.out.filter((_, i) => i % 4 === 0).map(q => [q.m, q.G]) }, { c: '#FFD66B', label: 'glucose, mmol/L', pts: M.out.filter((q, i) => i % 2 === 0 && q.m <= m).map(q => [q.m, q.G]) }, { c: '#6AA8FF', label: 'insulin, on its own scale', pts: M.out.filter((q, i) => i % 4 === 0 && q.m <= m).map(q => [q.m, q.I / 10]) }], 240, 'minutes after eating', Math.max(12, ...M.out.map(q => q.G)) * 1.1, 'mmol/L');
      P.clip(() => { P.hline(11.1, 'rgba(255,138,128,.5)', [2, 3]); P.hline(7.8, 'rgba(255,179,92,.4)', [2, 3]); P.vline(120, 'rgba(201,212,234,.3)', [2, 3]); });
      return;
    }
    if (p.setup === 'move') {
      const H = S.hold, em = emgMax(p), k = Math.round(S.ts / 0.5);
      const P = timePlot(S, g, [{ c: '#FFD66B', label: 'force, % of max', pts: H.out.filter((q, i) => i <= k).map(q => [q.t, q.F]) }, { c: '#7CF0C0', label: 'nerve signal, %', pts: H.out.filter((q, i) => i <= k).map(q => [q.t, q.emg / em * 100]) }, { c: 'rgba(201,212,234,.45)', label: 'nerve cells firing, %', dash: [4, 3], w: 1.3, pts: H.out.filter((q, i) => i <= k).map(q => [q.t, q.n / MU.N * 100]) }], 300, 's', 110, '%');
      if (H.fail != null) P.clip(() => P.vline(H.fail, 'rgba(255,138,128,.7)', [3, 3]));
      return;
    }
    const R = S.R, T = T_OF[p.setup](p), cut = R.filter(q => q.t <= S.ts), step = Math.max(1, Math.floor(R.length / 300)), th = p.setup === 'balance' ? 60 : 1, xl = p.setup === 'balance' ? 'minutes' : 's';
    const pick = (f, all) => (all ? R : cut).filter((_, i) => i % step === 0).map(q => [q.t / th, f(q)]);
    if (p.setup === 'oxygen') { timePlot(S, g, [{ c: '#8FD4FA', label: 'breathing, L/min', pts: pick(q => q.VE) }, { c: '#FF8A80', label: 'CO₂ in the blood', pts: pick(q => q.paco2) }, { c: '#9FE0B8', label: 'red cells loaded, %', dash: [4, 3], pts: pick(q => q.sat * 100) }], T, 's', 110, ''); return; }
    if (p.setup === 'balance') { const top = Math.max(0.5, ...R.map(q => q.water)) * 1.15; timePlot(S, g, [{ c: '#8FD4FA', label: 'litres of water the body is short of', pts: pick(q => Math.max(0, q.water)) }, { c: 'rgba(255,179,92,.8)', label: 'litres sweated an hour', dash: [4, 3], pts: pick(q => q.sweat / 2430 * 3.6) }], T / 60, xl, Math.max(1, top), 'litres'); return; }
    if (p.setup === 'break') { const Rh = S.Rh; timePlot(S, g, [{ c: 'rgba(201,212,234,.5)', label: 'healthy heart rate', dash: [4, 3], w: 1.3, pts: Rh.filter((_, i) => i % step === 0).map(q => [q.t, q.HR]) }, { c: '#FF8A80', label: 'heart rate', pts: pick(q => q.HR) }, { c: '#8FD4FA', label: 'litres breathed', pts: pick(q => q.VE) }], T, 's', 220, 'a minute'); return; }
    timePlot(S, g, [{ c: '#FF8A80', label: 'heart rate', pts: pick(q => q.HR) }, { c: '#8FD4FA', label: 'litres breathed', pts: pick(q => q.VE) }, { c: 'rgba(201,212,234,.35)', label: 'riding', dash: [2, 3], w: 1.2, pts: pick(q => q.P > 0 ? 30 : 0, true) }], T, 's', 220, 'a minute');
  }
  function plot2(S, g) {
    const p = S.p, K = kit(); if (early(S)) return a3().ask.hold(g);
    if (p.setup === 'meal') {
      if (!S._mland || S._mland.key !== [p.carbs, p.diab, p.insulin, p.walkW, p.walkAt, p.walkMin].join('|')) S._mland = { key: [p.carbs, p.diab, p.insulin, p.walkW, p.walkAt, p.walkMin].join('|'), v: Object.keys(FOOD).map(f => mealRun(Object.assign({}, p, { food: f }))) };
      const Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'glucose drink' }, { c: '#FFB35C', label: 'white bread' }, { c: '#9FE0B8', label: 'pasta' }]);
      const P = g.Plot({ xmin: 0, xmax: 240, ymin: 0, ymax: Math.max(12, ...S._mland.v.flatMap(M => M.out.map(q => q.G))) * 1.1, pad: { t: Kk.t }, xlabel: 'minutes', ylabel: 'mmol/L', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => S._mland.v.forEach((M, i) => P.line(M.out.filter((_, j) => j % 4 === 0).map(q => [q.m, q.G]), ['#FFD66B', '#FFB35C', '#9FE0B8'][i], Object.keys(FOOD)[i] === p.food ? 2.6 : 1.4)));
      Kk.draw(P); return;
    }
    if (p.setup === 'move') {
      if (!S._rohm || S._rohm.key !== [p.mus, p.loss, p.reinn, p.seed].join('|')) { const fs = [15, 20, 25, 30, 40, 50, 60, 70, 80, 90]; S._rohm = { key: [p.mus, p.loss, p.reinn, p.seed].join('|'), pts: fs.map(f => [f, Math.min(1200, endurance(p, f))]) }; }
      const Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'how long it can be held (fatigue on)' }, { c: '#8FB4FF', label: 'this hold', dot: true }]);
      const P = g.Plot({ xmin: 10, xmax: 95, ymin: 0, ymax: 620, pad: { t: Kk.t }, xlabel: '% of maximum force', ylabel: 'seconds', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(S._rohm.pts, '#FFD66B', 2.4); const e = S.hold.fail; P.dot(p.force, e == null ? 600 : e, 5.5, '#8FB4FF', '#0B0F18'); });
      Kk.draw(P); return;
    }
    if (p.setup === 'oxygen') {
      if (!S._gasb || S._gasb.k !== p.mass) S._gasb = { k: p.mass, v: Object.keys(GAS).map(k => { const R = bodyRun(p, () => 0, t => t < GAS0 ? 'air' : k, 300, 2); return [k, R[R.length - 1]]; }) };
      const V = S._gasb.v, NM = { air: 'room air', co2: 'CO₂ added', hypox: 'thin air', o2: 'pure oxygen' }, Kk = K.plotKey(g, [{ c: '#8FD4FA', label: 'litres of air a minute', box: true }, { c: '#FFD66B', label: 'CO₂ in the blood', dot: true }]);
      const P = g.Plot({ xmin: -0.6, xmax: V.length - 0.4, ymin: 0, ymax: 30, pad: { t: Kk.t, b: 30 }, xticks: V.map((_, i) => i), xfmt: i => NM[(V[Math.round(i)] || [''])[0]] || '', ylabel: 'L a minute', yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => V.forEach(([k, e], i) => { P.bar(i, e.VE, 0.30, 0, k === p.gas ? '#8FD4FA' : 'rgba(143,212,250,.40)'); P.tag(i, 27.5, 'CO₂ ' + e.paco2.toFixed(0), '#FFD66B', 'center', 0); P.tag(i, 24.8, 'oxygen ' + Math.min(600, e.pao2).toFixed(0), '#9FE0B8', 'center', 0); }));
      Kk.draw(P); return;
    }
    if (p.setup === 'balance') {
      if (!S._heat || S._heat.key !== [p.rh, p.power, p.drink, p.hours, p.fit, p.mass].join('|')) { const ts = [10, 15, 20, 25, 30, 35, 40]; S._heat = { key: [p.rh, p.power, p.drink, p.hours, p.fit, p.mass].join('|'), pts: ts.map(T => { const R = bodyRun(Object.assign({}, p, { airT: T }), () => p.power, () => 'air', 3600, 20); const e = R[R.length - 1]; return [T, e.sweat / 2430 * 3.6, e.temp]; }) }; }
      const Kk = K.plotKey(g, [{ c: '#8FD4FA', label: 'sweat, L/h' }, { c: '#FFB35C', label: 'body heat after 1 h, °C above 36', dash: [4, 3] }]);
      const P = g.Plot({ xmin: 10, xmax: 40, ymin: 0, ymax: 4, pad: { t: Kk.t }, xlabel: 'air, °C', ylabel: '', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(1) }).frame();
      P.clip(() => { P.line(S._heat.pts.map(q => [q[0], q[1]]), '#8FD4FA', 2.4); P.line(S._heat.pts.map(q => [q[0], q[2] - 36]), '#FFB35C', 2, [4, 3]); const r = now(S); P.dot(p.airT, r.sweat / 2430 * 3.6, 5, '#8FD4FA', '#0B0F18'); });
      Kk.draw(P); return;
    }
    if (p.setup === 'break') {
      const r = rowAt(S.R, Math.min(S.ts, RIDE0 - 1 + p.ride * 60)), h = rowAt(S.Rh, Math.min(S.ts, RIDE0 - 1 + p.ride * 60));
      const items = [['heart', r.HR / h.HR], ['stroke vol.', r.SV / h.SV], ['breathing', r.VE / h.VE], ['O₂ used', r.vo2 / h.vo2], ['lactate', r.L / h.L], ['blood CO₂', r.paco2 / h.paco2]];
      const Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'this body ÷ healthy, same moment', box: true }]);
      const P = g.Plot({ xmin: -0.6, xmax: items.length - 0.4, ymin: 0, ymax: Math.max(2, ...items.map(q => q[1])) * 1.1, pad: { t: Kk.t }, xticks: items.map((_, i) => i), xfmt: i => (items[Math.round(i)] || [''])[0], ylabel: '× healthy', yfmt: v => v.toFixed(1) }).frame();
      P.clip(() => { items.forEach((q, i) => P.bar(i, q[1], 0.3, 0, q[1] > 1.05 ? '#FF8A80' : q[1] < 0.95 ? '#8FB4FF' : '#FFD66B')); P.hline(1, 'rgba(201,212,234,.6)', [3, 3]); });
      Kk.draw(P); return;
    }
    if (!S._ramp || S._ramp.key !== [p.fit, p.age, p.mass, p.airT].join('|')) { const ws = []; for (let w = 0; w <= 300; w += 20) ws.push(w); S._ramp = { key: [p.fit, p.age, p.mass, p.airT].join('|'), pts: ws.map(w => { const e = steady(p, w); return [w, e.HR, e.vo2, e.L, e.VE]; }) }; }
    const Kk = K.plotKey(g, [{ c: '#FF8A80', label: 'heartbeats' }, { c: '#8FD4FA', label: 'litres breathed', dash: [4, 3] }]);
    const P = g.Plot({ xmin: 0, xmax: 300, ymin: 0, ymax: 220, pad: { t: Kk.t }, xlabel: 'power on the pedals, W', ylabel: 'a minute', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
    P.clip(() => { const a = S._ramp.pts; P.line(a.map(q => [q[0], q[1]]), '#FF8A80', 2.2); P.line(a.map(q => [q[0], q[4]]), '#8FD4FA', 1.6, [4, 3]); P.vline(p.power, 'rgba(201,212,234,.5)', [3, 3]); });
    Kk.draw(P);
  }

  /* ============================================================
     READOUTS, EQUATION
     ============================================================ */
  const PACE = { 0.25: 'shown slowly', 1: 'speeded up', 4: 'speeded up a lot' };
  function readouts(S) {
    const p = S.p, A = Q(S), k = !A || S._done || S._free, h = v => k ? v : '?', live = said(S) >= 0 || !A;
    if (p.setup === 'meal') { const M = S.meal, r = M.at(S.ts / 60); return [
      { label: 'Sugar in the blood', value: r.G.toFixed(1), unit: 'mmol a litre', flag: 'accent', hint: (S.ts / 60).toFixed(0) + ' min after eating, ' + PACE[p.lapse] },
      { label: 'The highest it gets', value: h(M.peak.G.toFixed(1)), hint: k ? 'after ' + M.peak.m.toFixed(0) + ' min' : 'predict first' },
      { label: 'At 2 hours', value: h(M.g2h.toFixed(1)), flag: k ? M.g2h >= 11.1 ? 'crit' : M.g2h >= 7.8 ? 'warn' : 'ok' : '', hint: 'under 7.8 is healthy; 11.1 is diabetes' },
      { label: 'Taken in by the gut', value: String(Math.round(r.eaten)), unit: 'g', hint: 'of ' + p.carbs + ' g, as ' + FOOD[p.food].name.replace(/^a /, '') },
      { label: 'Insulin', value: r.I.toFixed(0), unit: 'units a litre', hint: DIAB[p.diab].name + (p.diab === 'type1' ? p.insulin ? ', with an injection' : ', none made' : '') },
      { label: 'The liver', value: live && S.ts > 0 ? r.HGO >= 0 ? 'gives' : 'stores' : '—', hint: 'sugar it kept for later' },
      { label: 'Walk', value: p.walkW > 0 ? p.walkW + ' W' : 'none', hint: p.walkW > 0 ? p.walkMin + ' min, starting at ' + p.walkAt + ' min' : 'sitting still' } ]; }
    if (p.setup === 'move') { const H = S.hold, r = holdNow(S); return [
      { label: 'Holding', value: live ? r.F.toFixed(0) : '0', unit: '%', flag: 'accent', hint: 'of the most it can; asked for ' + p.force },
      { label: 'Held for', value: fmtClock(S.ts), hint: PACE[p.lapse] + (p.fatigue ? ', fibres that tire' : ', fibres that never tire') },
      { label: 'Nerve cells firing', value: live ? String(r.n) : '0', unit: 'of ' + MU.N, hint: 'each works its own fibres' },
      { label: 'Effort from the brain', value: live ? String(Math.round(r.E * 100)) : '0', unit: '%', flag: live && r.E > 0.98 ? 'crit' : '', hint: 'rises as fibres tire' },
      { label: 'Gives way after', value: h(H.fail == null ? 'over 5 min' : fmtClock(H.fail)), hint: k ? p.fatigue ? '' : 'these fibres never tire' : 'predict first' },
      { label: 'Strongest pull left', value: Math.round(H.total / H.fresh * 100), unit: '%', hint: p.loss ? p.loss + ' % of nerve cells lost' + (p.reinn ? ', others took over their fibres' : '') : 'every nerve cell is there' },
      { label: 'Muscle', value: p.mus === 'hand' ? 'small' : 'large', hint: p.mus === 'hand' ? 'half its fibres join in early' : 'fibres join in one after another' } ]; }
    const r = now(S), L0 = [
      { label: 'Heart', value: r.HR.toFixed(0), unit: 'a minute', flag: 'accent', hint: 'the most at age ' + p.age + ': ' + (208 - 0.7 * p.age).toFixed(0) },
      { label: 'Blood pumped', value: r.CO.toFixed(1), unit: 'L a minute', hint: r.SV.toFixed(0) + ' mL each beat' },
      { label: 'Oxygen used', value: r.vo2.toFixed(2), unit: 'L a minute', hint: Math.min(100, Math.round(r.vo2 / r.vmax * 100)) + ' % of the most this body can' },
      { label: 'Breathing', value: r.VE.toFixed(1), unit: 'L a minute', hint: '' }];
    if (p.setup === 'oxygen') return [{ label: 'Time', value: fmtClock(S.ts), hint: S.ts < GAS0 ? 'room air first, ' + PACE[p.lapse] : 'breathing ' + GN[p.gas] }, Object.assign(L0[3], { flag: 'accent', hint: 'at rest, about 5' }), { label: 'CO₂ in the blood', value: r.paco2.toFixed(1), hint: 'healthy: 40' }, { label: 'Oxygen in the blood', value: r.pao2.toFixed(0), hint: 'healthy: 100' }, { label: 'Red cells loaded', value: (r.sat * 100).toFixed(0), unit: '%', flag: r.sat < 0.9 ? 'warn' : 'ok', hint: 'with oxygen' }, Object.assign(L0[0], { flag: '' }), Object.assign(L0[2], {}), { label: 'Next gas', value: { co2: 'CO₂ added', hypox: 'thin air', o2: 'pure oxygen', air: 'room air' }[p.gas], hint: 'from 20 seconds on' }];
    if (p.setup === 'balance') return [{ label: 'Time', value: fmtClock(S.ts), hint: 'of ' + p.hours + ' h, ' + PACE[p.lapse] }, { label: r.water < -0.05 ? 'Water extra' : 'Water short', value: Math.abs(r.water).toFixed(2), unit: 'L', flag: r.water / p.mass > 0.02 ? 'warn' : 'accent', hint: (Math.abs(r.water) / p.mass * 100).toFixed(1) + ' % of ' + p.mass + ' kg' }, { label: 'Sweating', value: lph(r).toFixed(2), unit: 'L an hour', hint: 'air at ' + p.rh + ' % humidity' }, { label: 'Drinking', value: p.drink.toFixed(1), unit: 'L an hour', hint: 'the rider: age ' + p.age + ', ' + FIT[p.fit].name + ', ' + p.power + ' W' }, { label: 'Urine so far', value: r.urine.toFixed(0), unit: 'mL', hint: 'the kidneys can save water' }, { label: 'Inside the body', value: r.temp.toFixed(1), unit: '°C', flag: r.temp > 39 ? 'crit' : '', hint: 'heat stroke at 41' }, Object.assign(L0[0], { flag: '' }), Object.assign(L0[2], {})];
    const out = [{ label: 'Time', value: fmtClock(S.ts), hint: S.ts < RIDE0 ? 'resting, then ' + p.ride + ' min at ' + p.power + ' W, ' + PACE[p.lapse] : r.P > 0 ? 'riding at ' + r.P + ' W for ' + p.ride + ' min' : r.stop ? 'stopped, worn out' : 'recovering' }].concat(L0, [{ label: 'Muscle burn', value: r.L.toFixed(1), unit: 'mmol a litre', flag: r.L > 4 ? 'warn' : '', hint: 'lactate: builds up in hard work' }]);
    if (p.setup === 'break' && !live) { [1, 2, 4, 5].forEach(i => { out[i].value = '?'; out[i].unit = ''; out[i].flag = ''; out[i].hint = 'answer first'; }); } else if (p.setup === 'break') { const q = rowAt(S.Rh, S.ts); out[1].hint = 'healthy rider: ' + q.HR.toFixed(0); out[2].hint = 'healthy: ' + q.CO.toFixed(1); out[4].hint = 'healthy: ' + q.VE.toFixed(0); out[5].hint = 'healthy: ' + q.L.toFixed(1); out.push({ label: 'CO₂ in the blood', value: r.paco2.toFixed(0), flag: r.paco2 > 45 ? 'warn' : '', hint: 'healthy: 40' }, { label: 'The trouble', value: TAPT[p.fault], hint: 'age ' + p.age + ', ' + p.mass + ' kg, ' + FIT[p.fit].name }); }
    else out.push({ label: 'Inside the body', value: r.temp.toFixed(1), unit: '°C', hint: 'the skin sweats to cool it' }, { label: 'The rider', value: p.mass + ' kg', hint: 'age ' + p.age + ', ' + FIT[p.fit].name });
    return out;
  }
  function equation(S) {
    const p = S.p, E = early(S) ? a3().ask.blank(L.E) : L.E;
    if (p.setup === 'meal') { const r = S.meal.at(S.ts / 60); return E.v('V') + E.frac('d' + E.v('G'), 'd' + E.v('t')) + ' ' + E.op('=') + ' gut + liver − brain − muscle(insulin) ' + E.op('=') + ' ' + E.n(r.Ra.toFixed(2), '') + ' + ' + E.n(r.HGO.toFixed(3), '') + ' − ' + E.n(r.uptake.toFixed(3), '') + ' g/min ' + E.op('→') + ' ' + E.n(r.G.toFixed(2), 'mmol/L'); }
    if (p.setup === 'move') { const H = S.hold, r = H.out[clamp(Math.round(S.ts / 0.5), 0, H.out.length - 1)]; return E.v('F') + ' ' + E.op('=') + ' Σ ' + E.v('P') + E.sub('i') + ' × gain(' + E.v('f') + E.sub('i') + ') × fresh' + E.sub('i') + ',  ' + E.v('f') + E.sub('i') + ' ' + E.op('=') + ' 8 Hz + 0.6 Hz/% × (drive − threshold' + E.sub('i') + ') ≤ 35 Hz  →  ' + E.n(r.F.toFixed(1), '% max') + ' from ' + E.n(r.n, '') + ' units'; }
    const r = now(S);
    return E.v('V̇O₂') + ' ' + E.op('=') + ' ' + E.v('HR') + ' × ' + E.v('SV') + ' × (' + E.v('C') + E.sub('a') + ' − ' + E.v('C') + E.sub('v') + ') ' + E.op('=') + ' ' + E.n(r.HR.toFixed(0), '/min') + ' × ' + E.n(r.SV.toFixed(0), 'mL') + ' × ' + E.n((r.vo2 / r.CO * 1000).toFixed(0), 'mL/L') + ' ' + E.op('=') + ' ' + E.n(r.vo2.toFixed(2), 'L/min') + ';   breathing ' + E.op('=') + ' 1.3 × ' + E.frac('863 × V̇CO₂', '40') + ' + 2 × (PaCO₂ − 40) ' + E.op('=') + ' ' + E.n(r.VE.toFixed(1), 'L/min');
  }
  const EQ_NOTE = S => {
    if (early(S)) return a3().ask.NOTE;
    const p = S.p;
    if (p.setup === 'meal') return 'Glucose from the gut goes first to the liver (the portal vein), then round the body. Insulin from the pancreas lets muscle and fat take it in and tells the liver to store it. A walk uses glucose without needing insulin. Constants are tuned to the classic 75 g test: in health, back under 7.8 mmol/L at 2 hours.';
    if (p.setup === 'move') return 'The brain grades force two ways: recruiting more motor units (always the small ones first) and firing them faster. A tired unit pulls less, so to hold the same force more units are recruited — the EMG grows while the force stays the same, until there are none left to add.';
    if (p.setup === 'oxygen') return 'Breathing is tuned to keep CO₂ at 40 mmHg: each mmHg extra adds about 2 L/min. Oxygen has a weak say until it is well below 60 mmHg — and then breathing harder blows off CO₂, which brakes the breathing again. We breathe harder in exercise because we make more CO₂, not because O₂ runs out.';
    if (p.setup === 'balance') return 'Each watt on the pedals makes about 3.5 W of heat. Sweat removes it only if it evaporates — humid air slows it. Water lost comes from the blood plasma, so each beat pumps less and the heart beats faster to keep the output; the kidneys make less urine to save water.';
    return 'One equation ties the systems together: oxygen used = heart rate × stroke volume × the oxygen each litre of blood gives up (Fick). The muscles set what is needed; the heart, the blood, the lungs and the skin must all keep up. Whichever reaches its limit first sets the limit for the whole body.';
  };

  /* ============================================================
     DRAGGING
     ============================================================ */
  function onPointer() { return false; }
  const NEXTGAS = { air: 'co2', co2: 'hypox', hypox: 'o2', o2: 'co2' };
  function onDrag(S, e) {
    const p = S.p, id = e.id, st = e.phase === 'start', G = g3(), span = (a, b) => { const A = G.at(S, a), B = G.at(S, b); return Math.max(4, Math.hypot(A.x - B.x, A.y - B.y)); };
    if (id.indexOf('flt-') === 0) { if (st) { p.fault = id.slice(4); p.pre = 1; setup(S); } return; }
    if (id === 'gas') { if (st) p.gas = NEXTGAS[p.gas]; return; }
    if (id === 'carbs') { S._cb = clamp((st || S._cb == null ? p.carbs : S._cb) - e.dy / span([0, 0, 1], [0, 0, 1.13]) * 150, 10, 150); p.carbs = Math.round(S._cb / 5) * 5; }
    else if (id === 'force') { S._fc = clamp((st || S._fc == null ? p.force : S._fc) + e.dy * 0.35, 5, 95); p.force = Math.round(S._fc); }
    else if (id === 'airT') { S._at = clamp((st || S._at == null ? p.airT : S._at) - e.dy / span([0, 0, 0.7], [0, 0, 1.3]) * 42, 10, 40); p.airT = Math.round(S._at); }
    else if (id === 'power') { S._pw = clamp((st || S._pw == null ? p.power : S._pw) + (e.dx - e.dy) * 1.2, 0, 300); p.power = Math.round(S._pw / 10) * 10; }
  }

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const R_ = true;
  L.register({
    id: 'g6b-exercise',
    grade: 6, unit: '6B', topics: ['B5'],
    subject: 'biology',
    name: 'The Body During Exercise',
    chapter: 'Cells, Bodies and Senses',
    exams: ['NGSS MS-LS1-3', 'CAST'],
    weight: 'Bodies',
    is3D: true,
    autoplay: true,
    bloom: 0.06,
    stageHint: 'Drag or tap the gold rings',
    lede: 'One body, worked out second by second. Drink a <b>glucose</b> load and follow it from gut to blood to muscle. Breathe a little <b>CO₂</b>, then thin air, and find what really drives breathing. ' +
      'Hold a weight while the brain calls up more and more <b>muscle fibres</b>. Ride for two hours in the <b>heat</b>. Then ride, rest and recover with every system on one timeline — and <b>break</b> one to watch the others cover for it.',

    params: Object.assign(preset({}), { auto: 1 }),
    presets: [
      { name: '75 g glucose drink: healthy', params: preset({ setup: 'meal', food: 'drink', diab: 'none' }) },
      { name: 'The same drink: type 2 diabetes', params: preset({ setup: 'meal', food: 'drink', diab: 'type2' }) },
      { name: 'Pasta, then a 30-min walk', params: preset({ setup: 'meal', food: 'pasta', walkW: 80, walkAt: 30 }) },
      { name: 'Breathe 5 % CO₂ at rest', params: preset({ setup: 'oxygen', gas: 'co2', power: 0 }) },
      { name: 'Breathe 12 % O₂ at rest', params: preset({ setup: 'oxygen', gas: 'hypox', power: 0 }) },
      { name: 'Hold 50 % of your best', params: preset({ setup: 'move', force: 50 }) },
      { name: 'Hold 15 % of your best', params: preset({ setup: 'move', force: 15 }) },
      { name: 'Half the nerve cells lost, fibres shared out', params: preset({ setup: 'move', force: 30, loss: 50, reinn: true }) },
      { name: 'Two hours at 32 °C, nothing to drink', params: preset({ setup: 'balance', airT: 32, drink: 0 }) },
      { name: 'The same ride, drinking 0.8 L an hour', params: preset({ setup: 'balance', airT: 32, drink: 0.8 }) },
      { name: 'The same ride in damp air', params: preset({ setup: 'balance', airT: 32, rh: 85 }) },
      { name: 'Ride 100 W for 6 minutes', params: preset({ setup: 'exercise', power: 100 }) },
      { name: 'The same ride, trained', params: preset({ setup: 'exercise', power: 100, fit: 'trained' }) },
      { name: 'A hard ride: 200 W', params: preset({ setup: 'exercise', power: 200 }) },
      { name: 'Anaemia', params: preset({ setup: 'break', fault: 'anaemia' }) },
      { name: 'Asthma', params: preset({ setup: 'break', fault: 'asthma' }) },
      { name: 'A blocked leg artery', params: preset({ setup: 'break', fault: 'artery' }) },
      { name: 'Dehydrated', params: preset({ setup: 'break', fault: 'dehyd' }) }
    ],

    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Investigation', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'The meal', when: is('meal'), items: [
        { key: 'carbs', label: 'Carbohydrate', min: 10, max: 150, step: 5, unit: 'g', restructure: R_ },
        { key: 'food', type: 'select', label: 'As', restructure: R_, options: [{ value: 'drink', label: 'glucose drink' }, { value: 'bread', label: 'white bread' }, { value: 'pasta', label: 'pasta' }] },
        { key: 'diab', type: 'select', label: 'The person', restructure: R_, rebuild: true, options: [{ value: 'none', label: 'healthy' }, { value: 'type2', label: 'type 2 diabetes' }, { value: 'type1', label: 'type 1 diabetes' }] },
        { key: 'insulin', type: 'toggle', label: 'Inject insulin with the meal', restructure: R_, when: S => S.p.diab === 'type1' },
        { key: 'walkW', label: 'Walk after eating', min: 0, max: 150, step: 10, unit: 'W', restructure: R_ },
        { key: 'walkAt', label: 'Walk starts at', min: 0, max: 120, step: 5, unit: 'min', restructure: R_, when: S => S.p.walkW > 0 },
        { key: 'walkMin', label: 'Walk for', min: 10, max: 90, step: 5, unit: 'min', restructure: R_, when: S => S.p.walkW > 0 }] },
      { group: 'The gas breathed', when: is('oxygen'), items: [
        { key: 'gas', type: 'select', label: 'From 20 s on', restructure: R_, options: Object.keys(GAS).map(k => ({ value: k, label: GAS[k].name })) }] },
      { group: 'The hold', when: is('move'), items: [
        { key: 'force', label: 'Hold this much', min: 5, max: 95, step: 1, unit: '% of best', restructure: R_ },
        { key: 'mus', type: 'select', label: 'Fibres like those in', restructure: R_, options: [{ value: 'hand', label: 'hand' }, { value: 'thigh', label: 'thigh' }] },
        { key: 'fatigue', type: 'toggle', label: 'Fibres tire', restructure: R_ },
        { key: 'loss', label: 'Nerve cells lost (as in polio)', min: 0, max: 80, step: 5, unit: '%', restructure: R_ },
        { key: 'reinn', type: 'toggle', label: 'Other nerve cells take over their fibres', restructure: R_, when: S => S.p.loss > 0 },
        { key: 'seed', label: 'Which neurons were lost', min: 1, max: 9, step: 1, restructure: R_, when: S => S.p.loss > 0 }] },
      { group: 'The person', when: isAny('oxygen', 'balance', 'exercise', 'break'), items: [
        { key: 'power', label: 'Power on the pedals', min: 0, max: 300, step: 10, unit: 'W', restructure: R_, when: isAny('balance', 'exercise', 'break') },
        { key: 'fit', type: 'select', label: 'Fitness', restructure: R_, when: isAny('balance', 'exercise', 'break'), options: [{ value: 'untrained', label: 'untrained' }, { value: 'trained', label: 'trained' }] },
        { key: 'age', label: 'Age', min: 10, max: 70, step: 1, unit: 'years', restructure: R_, when: isAny('balance', 'exercise', 'break') },
        { key: 'mass', label: 'Body mass', min: 30, max: 100, step: 1, unit: 'kg', restructure: R_ },
        { key: 'ride', label: 'Ride for', min: 2, max: 10, step: 1, unit: 'min', restructure: R_, when: isAny('exercise', 'break') },
        { key: 'fault', type: 'select', label: 'Broken system', restructure: R_, when: is('break'), options: Object.keys(FAULT).filter(k => k !== 'none').map(k => ({ value: k, label: FAULT[k].name.replace(/ \(.*\)/, '') })) }] },
      { group: 'The room and the drink', when: is('balance'), items: [
        { key: 'airT', label: 'Air temperature', min: 10, max: 40, step: 1, unit: '°C', restructure: R_ },
        { key: 'rh', label: 'Humidity', min: 10, max: 95, step: 5, unit: '%', restructure: R_ },
        { key: 'drink', label: 'Drink', min: 0, max: 1.5, step: 0.1, unit: 'L/h', restructure: R_, fmt: v => v.toFixed(1) },
        { key: 'hours', label: 'Ride for', min: 0.5, max: 3, step: 0.5, unit: 'h', restructure: R_ }] },
      { group: 'Time', items: [
        { key: 'lapse', type: 'select', label: 'Pace', restructure: false, options: [{ value: 0.25, label: 'slow' }, { value: 1, label: 'normal' }, { value: 4, label: 'fast' }] }] }
    ],

    setup, step, drawStage, onPointer, onDrag,
    plots: [
      { title: S => ({ meal: 'Blood glucose and insulin', oxygen: 'Breathing, CO₂ and O₂ as the gas changes', move: 'The hold, second by second', balance: 'Water, hour by hour', exercise: 'Heart and breathing through the ride', break: 'This body against a healthy one' })[S.p.setup], draw: plot1 },
      { title: S => ({ meal: 'Fast and slow carbohydrate', oxygen: 'What breathing responds to', move: 'How long a force can be held', balance: 'Sweat against air temperature', exercise: 'Five minutes at each power', break: 'How hard the others work to cover it' })[S.p.setup], draw: plot2 }
    ],
    readouts,
    equation,
    eqNote: EQ_NOTE,
predict: typeof window !== 'undefined' && window.A3_6B ? window.A3_6B.ask.predict(SETUPS.map(o => o.value), { Q, why: S => S._done ? headerOf(S)[1] : '', now: () => '' }) : null,
    plain: S => !ready(S) ? '' : ({ meal: 'blood sugar = what comes in from gut and liver − what the muscles and brain take out', oxygen: 'more CO₂ in the blood → the brain orders more breathing', move: 'force = how many fibres are called up × how fresh they are', balance: 'water in the body = what you drink − sweat − urine', exercise: 'oxygen delivered = beats × blood in each beat × oxygen in the blood', break: 'when one part does less, another must do more, until it reaches its own limit' })[S.p.setup],

    problems: [
      { source: 'CAST pattern · systems and system models', params: preset({ setup: 'exercise', power: 120, fit: 'untrained', age: 15, mass: 60, ride: 6 }),
        q: 'Riding at 120 W uses about 11.8 mL of oxygen a minute for each watt, on top of 0.22 L/min at rest (60 kg). What is the oxygen uptake once it has settled?',
        predict: { label: 'O₂ uptake', unit: 'L/min', tol: 0.02 },
        measure: S => rowAt(S.R, RIDE0 + 350).vo2,
        working: '0.22 + 0.0118 × 120 = 0.22 + 1.42 ≈ <b>1.63 L/min</b> — seven times rest, all of it carried by the blood.' },
      { source: 'CAST pattern · using mathematics', params: preset({ setup: 'exercise', power: 120, fit: 'untrained', age: 15, mass: 60 }),
        q: 'At 120 W the heart pumps about 12.9 L of blood a minute with a stroke volume of about 85 mL. Roughly what is the heart rate?',
        predict: { label: 'Heart rate', unit: 'beats/min', tol: 0.06 },
        measure: S => rowAt(S.R, RIDE0 + 350).HR,
        working: 'HR = output ÷ stroke volume ≈ 12 900 ÷ 85 ≈ <b>152</b> beats a minute — two and a half times rest, and the stroke volume itself went up from 70 mL.' },
      { source: 'CAST pattern · cause and effect', params: preset({ setup: 'oxygen', gas: 'co2', power: 0 }),
        q: 'At rest you breathe about 4.8 L/min. Each extra unit of CO₂ in the blood makes you breathe about 2 L/min more. With 5 % CO₂ in the air, your blood CO₂ goes up by about 6.5 units. How much do you breathe then?',
        predict: { label: 'Breathing', unit: 'L/min', tol: 0.05 },
        measure: S => rowAt(S.R, 290).VE,
        working: '4.8 + 2 × 6.5 ≈ <b>18 L/min</b> — nearly four times rest, though the blood is full of oxygen.' },
      { source: 'CAST pattern · analysing data', params: preset({ setup: 'meal', food: 'drink', diab: 'type2' }),
        q: 'A doctor’s glucose test: 75 g of glucose to drink, blood tested at 2 hours. At or above 11.1 mmol/L means diabetes. Is this person diabetic? Give their 2-hour value.',
        predict: { label: '2-hour glucose', unit: 'mmol/L', tol: 0.08 },
        measure: S => S.meal.g2h,
        working: 'The model of type 2 diabetes (less insulin, and cells that respond to about a fifth of it) gives about <b>11–12 mmol/L</b> at 2 h — at or above 11.1: diabetes. A healthy person is back near 5.6.' },
      { source: 'CAST pattern · developing a model', params: preset({ setup: 'move', force: 50 }),
        q: 'Hold half of the most you can hold. For about how many seconds can the hand keep it up? Read it from the clock on the stage.',
        predict: { label: 'Time', unit: 's', tol: 0.25 },
        measure: S => S.hold.fail,
        working: 'Tired fibres pull less, so the brain calls up more. At 50 % the last ones are called after about <b>60–80 s</b>, then the force falls. At 15 % they hardly tire at all.' },
      { source: 'CAST pattern · stability and change', params: preset({ setup: 'balance', airT: 32, power: 120, drink: 0.4, hours: 2 }),
        q: 'On a hot ride a body loses about 0.75 L of water an hour (sweat, breath and urine). The rider drinks 0.4 L an hour. How much water is the body short of after 2 hours?',
        predict: { label: 'Water short', unit: 'L', tol: 0.12 },
        measure: S => rowAt(S.R, S.p.hours * 3600 - 10).water,
        working: 'Out: 0.75 × 2 = 1.5 L. In: 0.4 × 2 = 0.8 L. Short by 1.5 − 0.8 = <b>0.7 L</b>, about three glasses.' },
      { source: 'CAST pattern · cause and effect', params: preset({ setup: 'break', fault: 'anaemia', power: 100 }),
        q: 'A litre of healthy blood has 150 g of haemoglobin and carries about 195 mL of oxygen. This rider’s blood has only 90 g in a litre. How much oxygen does a litre of it carry?',
        predict: { label: 'Oxygen in a litre of blood', unit: 'mL', tol: 0.03 },
        measure: S => subject(S.p).hb * 1.34 * rowAt(S.R, 300).sat,
        working: '195 × 90 ÷ 150 = <b>117 mL</b>. Each litre carries less, so the heart must send more litres every minute.' }
    ],

    walkthrough: [
      { title: 'From gut to muscle', ask: 'Drink 75 g of glucose. Where does it go?', reveal: '<b>Gut → portal vein → liver → heart → every cell.</b> Insulin from the pancreas lets muscles take it in; glucose peaks near 8 mmol/L and is back under 7.8 by 2 h.', params: preset({ setup: 'meal' }) },
      { title: 'Why do we breathe harder?', ask: 'Breathe 5 % CO₂ with plenty of oxygen. Will your breathing change?', reveal: '<b>It nearly quadruples.</b> The brain watches CO₂ closely, and a little extra makes you breathe much more. Exercise makes more CO₂ — that, not a shortage of O₂, is what drives the breathing.', params: preset({ setup: 'oxygen', gas: 'co2' }) },
      { title: 'And thin air?', ask: 'Breathe 12 % O₂, as on a high mountain. Breathing must shoot up?', reveal: '<b>Only a little.</b> The blood carries much less oxygen, yet breathing rises only a little: breathing out more CO₂ holds it back.', params: preset({ setup: 'oxygen', gas: 'hypox' }) },
      { title: 'Small units first', ask: 'Hold 50 % of your best. What does the brain’s signal do while you hold?', reveal: '<b>It keeps rising.</b> Tired units pull less, so the brain recruits more to keep the force. After about a minute none are left: the force falls.', params: preset({ setup: 'move', force: 50 }) },
      { title: 'What does the heart change?', ask: 'Ride at 100 W and watch the heart. Does it only beat faster?', reveal: '<b>No: it beats faster and also pumps more with each beat.</b> Together they send more than twice as much blood each minute, and most of the extra goes to the leg muscles.', params: preset({ setup: 'exercise', power: 100 }) },
      { title: 'One limit at a time', ask: 'Ride at 100 W, then break the blood with anaemia. Which system works harder?', reveal: '<b>The heart.</b> Each litre carries 40 % less oxygen, so the heart pumps faster to deliver the same — and once it is at its maximum, lactate climbs.', params: preset({ setup: 'break', fault: 'anaemia' }) },
      { title: 'Water and the heat', ask: 'Two hours at 32 °C without drinking: what happens to the heart rate?', reveal: '<b>It drifts up</b> as water lost from the plasma leaves less blood for each beat, while the kidneys make almost no urine to save water.', params: preset({ setup: 'balance', airT: 32, drink: 0 }) }
    ],

    quiz: [
      { q: 'During exercise we breathe faster mainly because', options: ['the blood runs out of oxygen', 'the lungs get smaller', 'the heart slows down', 'the muscles make more CO₂'], answer: 3, why: 'Red cells stay almost full of oxygen in exercise. The muscles make more CO₂, and the brain responds to it.' },
      { q: 'Which pair of systems first delivers a meal’s glucose to a muscle?', options: ['respiratory and nervous', 'digestive and circulatory', 'excretory and muscular', 'nervous and digestive'], answer: 1, why: 'The gut absorbs it; the blood carries it (via the liver) to the muscle.' },
      { q: 'To hold a heavy object longer, the nervous system', options: ['recruits more motor units as others tire', 'makes each fibre bigger', 'stops sending signals', 'only uses the biggest units'], answer: 0, why: 'Watch more nerve cells fire during a hold while the force stays steady.' },
      { q: 'On a long hot ride without drinking, the kidneys', options: ['make more urine', 'stop working', 'make less urine to save water', 'turn sweat into urine'], answer: 2, why: 'ADH rises and less blood reaches the kidneys; urine output falls.' },
      { q: 'A person with anaemia rides at the same power as a healthy friend. Their heart rate is', options: ['lower', 'higher', 'the same', 'zero'], answer: 1, why: 'Less oxygen per litre of blood: more litres must be pumped.' }
    ],

    notes: '<p><b>Systems work together.</b> To exercise, the nervous system recruits muscle fibres; the muscles need oxygen and glucose; the respiratory and circulatory systems deliver them; the digestive system and liver supply the glucose; the skin gets rid of the heat; the kidneys protect the body’s water.</p>' +
      '<p><b>The numbers.</b> Oxygen uptake rises about 12 mL/min for each watt; heart rate and stroke volume rise to carry it (oxygen used = heart rate × stroke volume × oxygen given up per litre). Breathing follows CO₂. Lactate builds above ~60 % of maximum. Blood moves from the gut and kidneys to the muscles and skin.</p>' +
      '<p><b>When one system fails</b> the others compensate — a faster heart for thin blood, more breathing for stiff airways — until one reaches its own limit.</p>' +
      '<div class="pyq"><em>Misconception to catch</em> “We breathe harder because oxygen runs out” and “one organ limits exercise”. Breathing follows CO₂ (blood oxygen hardly changes), and the limit is set by whichever link in the chain — heart, blood, lungs, muscle — reaches its maximum first.</div>'
  });

  L.models = L.models || {};
  L.models['g6b-exercise'] = { bodyRun, steady, subject, vo2maxOf, vo2Need, FAULT, GAS, FIT, mealRun, FOOD, DIAB, unitsOf, holdRun, endurance, emgMax, MU, rowAt, PROTO, BASE: () => preset({}) };
})(window.InsightLab);
