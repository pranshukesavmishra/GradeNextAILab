/* ============================================================
   GRADE 6 · UNIT C · ENERGY, HEAT AND THERMAL SYSTEMS
   6C-1  The Energy Chain Bench — Forms, Stores and Transfers
   (C1.1 Forms of energy; C1.2 Kinetic energy; C1.3 Potential energy;
    C1.4 Transfer and transformation; C1.5 Conservation, introduced;
    C1.6 Tracking energy through everyday examples)

   One idea in six experiments: energy is never used up; ask where it went.
     forms     — a hand crank and six things to plug it into; then ask for the
                 energy back.
     kinetic   — a glider sent into clay at a speed you choose: the dents.
     potential — a weight hoisted, or a band stretched, drives a nail.
     chain     — a day of sun, a battery, a lamp that must last the night.
     conserve  — a heavy ball let go from a glass comes back and just misses.
     everyday  — a braked wheel, a kettle, a phone on charge.
   Every model keeps its own energy account (ms/g6c.test.ts). Registration and
   the models load without a page; drawing is GL3 with a3-g6c.js.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
  const kit = () => window.KITMS;

  /* ---------------- constants ---------------- */
  const G_EARTH = 9.81, RHO_AIR = 1.20, C_WATER = 4186;
  const PLANETS = { earth: { g: 9.81, name: 'Earth' }, moon: { g: 1.62, name: 'the Moon' }, mars: { g: 3.71, name: 'Mars' }, jupiter: { g: 24.79, name: 'Jupiter' } };

  /* ============================================================
     THE LINKS of the chain — the share each one passes on
     ============================================================ */
  const PANELS = { mono: { eta: 0.21, name: 'monocrystalline (21 %)' }, poly: { eta: 0.17, name: 'polycrystalline (17 %)' }, thin: { eta: 0.08, name: 'amorphous thin-film (8 %)' } };
  const BATTS = { liion: { eta: 0.95, name: 'lithium-ion (95 %)' }, nimh: { eta: 0.80, name: 'nickel–metal hydride (80 %)' } };
  const LAMPS = { led: { eta: 0.35, name: 'LED (35 % light)' }, filament: { eta: 0.05, name: 'filament bulb (5 % light)' } };
  /* ============================================================
     EVERYDAY — a kettle, a braking bike, a phone on charge
     ============================================================ */
  const KETTLE = { mBody: 0.55, cBody: 500, hA: 1.6, hm: 0.01, Aopen: 0.015, Alid: 0.0012, Lv: 2.26e6 };   // body: 550 g of steel and element; 1.6 W/K from its sides; vapour carried off at 1 cm/s over the open top (or the spout)
  function pSat(T) { return 0.6108 * Math.exp(17.27 * T / (T + 237.3)); }                        // kPa (Tetens)
  function kettleRun(o) {
    // o = { P, V (L), T0, lid }: lumped water + body; losses by convection from the body and evaporation from the water surface
    const mw = o.V, Ta = 20, dt = 0.5;
    let T = o.T0, t = 0, Ew = 0, Eb = 0, Eloss = 0, Eevap = 0, Ein = 0;
    const rows = [];
    const C = mw * C_WATER + KETTLE.mBody * KETTLE.cBody, frac = mw * C_WATER / C;
    while (T < 100 && t < 1800) {
      if (Math.round(t / dt) % 4 === 0) rows.push({ t, T, Ew, Eb, Eloss: Eloss + Eevap, Ein });
      const loss = KETTLE.hA * (T - Ta);
      const rhoV = pSat(T) * 1000 / (461.5 * (T + 273.15)), rhoA = 0.6 * pSat(Ta) * 1000 / (461.5 * (Ta + 273.15));   // vapour density at the water, and in the room (60 % RH)
      const evap = KETTLE.hm * (o.lid ? KETTLE.Alid : KETTLE.Aopen) * Math.max(0, rhoV - rhoA) * KETTLE.Lv;          // W carried off as steam
      const net = o.P - loss - evap, dT = net / C * dt;
      Ein += o.P * dt; Ew += frac * net * dt; Eb += (1 - frac) * net * dt; Eloss += loss * dt; Eevap += evap * dt;
      T += dT; t += dt;
    }
    rows.push({ t, T: Math.min(T, 100), Ew, Eb, Eloss: Eloss + Eevap, Ein });
    const ideal = mw * C_WATER * (100 - o.T0) / o.P;
    return { rows, t, Ein, Ew, Eb, Eloss, Eevap, eff: Ew / Ein, ideal };
  }
  const BRAKES = { disc: { m: 0.12, c: 490, share: 0.85, name: 'disc (a 120 g steel rotor)' }, rim: { m: 0.45, c: 900, share: 0.85, name: 'rim (a 450 g aluminium rim)' } };
  function bikeRun(o) {
    // o = { m (kg, rider + bike), v0 (m/s), brake, decel (m/s²) }: the brakes supply decel, air drag and rolling help
    const Cd_A = 0.5, Crr = 0.005, g = G_EARTH, dt = 0.002, B = BRAKES[o.brake];
    let v = o.v0, t = 0, x = 0, Qb = 0, Qa = 0, Qr = 0;
    const rows = [];
    const Fb = o.m * o.decel;
    while (v > 0) {
      if (Math.round(t / dt) % 10 === 0) rows.push({ t, v, x, KE: 0.5 * o.m * v * v, Qb, Qa, Qr });
      const Fa = 0.5 * RHO_AIR * Cd_A * v * v, Fr = Crr * o.m * g, a = (Fb + Fa + Fr) / o.m;
      const v1 = Math.max(0, v - a * dt), vm = (v + v1) / 2, dx = vm * dt;
      Qb += Fb * dx; Qa += Fa * dx; Qr += Fr * dx; x += dx; v = v1; t += dt;
    }
    rows.push({ t, v: 0, x, KE: 0, Qb, Qa, Qr });
    const KE0 = 0.5 * o.m * o.v0 * o.v0, dT = Qb * B.share / (B.m * B.c);
    return { rows, t, x, KE0, Qb, Qa, Qr, dT, pads: Qb * (1 - B.share) };
  }
  const CHARGERS = { old: { eta: 0.62, name: 'old linear plug pack (62 %)' }, std: { eta: 0.85, name: 'switch-mode charger (85 %)' }, gan: { eta: 0.92, name: 'GaN fast charger (92 %)' } };
  const RTH = { old: 9, std: 5, gan: 8 }, OLD_W = 5;                 // °C each charger's case warms for each watt it wastes; an old plug pack gives 5 W at most
  function phoneRun(o) {
    // o = { W (charger rating), cap (Wh), charger }: constant power to 80 %, then the current tapers (CC–CV)
    const ec = CHARGERS[o.charger].eta, eBat = 0.95, Rcable = 0.15, V = o.W > 18 && o.charger !== 'old' ? 9 : 5, dt = 5;
    let soc = 0.10, t = 0, Ein = 0, Qc = 0, Qcab = 0, Qb = 0, Es = 0;
    const capJ = o.cap * 3600, rows = [], W = o.charger === 'old' ? Math.min(OLD_W, o.W) : o.W; let Tc = 20, Tpk = 20, tpk = 0;      // the case warms and cools over about ten minutes
    while (soc < 0.995 && t < 12 * 3600) {
      if (Math.round(t / dt) % 12 === 0) rows.push({ t, soc, Ein, Qc, Qcab, Qb, Es, Tc, Tpk });
      const taper = soc < 0.8 ? 1 : Math.max(0.06, (1 - soc) / 0.2);
      const Pout = Math.min(W, 4 * o.cap) * taper;                          // the phone accepts at most 4 C
      const I = Pout / V, Pcab = I * I * Rcable, Pbat = Pout - Pcab, Pwall = Pout / ec;
      Ein += Pwall * dt; Qc += (Pwall - Pout) * dt; Tc += ((Pwall - Pout) * RTH[o.charger] - (Tc - 20)) * dt / 600; if (Tc > Tpk) { Tpk = Tc; tpk = t; } Qcab += Pcab * dt; Qb += Pbat * (1 - eBat) * dt; Es += Pbat * eBat * dt;
      soc += Pbat * eBat * dt / capJ; t += dt;
    }
    rows.push({ t, soc, Ein, Qc, Qcab, Qb, Es, Tc, Tpk });
    return { rows, t, tpk, Tpk, W, Ein, Qc, Qcab, Qb, Es, eff: Es / Ein };
  }

  /* ============================================================
     FORMS — a hand crank and six things to plug it into
     Every joule the hand puts in is in exactly one place: turned into something, stored, or gone as warmth.
     ============================================================ */
  const CRANK = { J: 2.0, gen: 0.70 };                               // joules of work for one turn against the generator's drag, and the share that leaves as electricity
  const DEVS = {
    lamp: { name: 'LED lamp', to: 'light', use: 0.35, back: 0 },
    buzzer: { name: 'buzzer', to: 'sound', use: 0.05, back: 0 },
    fan: { name: 'fan', to: 'movement', use: 0.55, back: 0 },
    lift: { name: 'lifted weight', to: 'height', use: 0.50, back: 0.45 },
    cell: { name: 'battery', to: 'chemical', use: 0.90, back: 0.63 },
    plate: { name: 'warm plate', to: 'warmth', use: 1.0, back: 0 }
  };
  // what comes back passes through the crank's motor, which turns 70 % of it into turning: 0.90 × 0.70 for the battery, 0.64 × 0.70 for the falling weight
  const LIFT_M = 5, PLATE_C = 5e-3 * 500;                             // a 5 kg weight; a 5 g steel plate, J/K
  function crankRun(dev, turns) {
    const D = DEVS[dev], E = turns * CRANK.J, el = E * CRANK.gen, use = el * D.use;
    return { E, el, use, warm: E - use, back: use * D.back, rise: dev === 'lift' ? use / (LIFT_M * G_EARTH) : 0, dT: dev === 'plate' ? use / PLATE_C : 0, light: dev === 'lamp' ? el / 0.5 : 0 };
  }
  /* ============================================================
     HEIGHT AND STRETCH — a pile-driver, and a band
     A weight falls h and drives a nail d into soft wood that pushes back with a steady force:
     m g (h + d) = F d. A band pulled back x stores ½ k x² and drives the same nail with a light striker.
     ============================================================ */
  const NAIL = { F: 260, len: 0.075 }, BAND = { k: 900, m: 0.1 };      // the band pulls a light 100 g striker, whose own fall is counted too
  function pileRun(o) { const g = o.g || G_EARTH; if (o.way === 'band') { const E = 0.5 * BAND.k * o.x * o.x + BAND.m * G_EARTH * o.x; return { E, d: Math.min(NAIL.len, E / (NAIL.F - BAND.m * G_EARTH)), v: Math.sqrt(2 * E / BAND.m) }; } const w = o.m * g, d = Math.min(NAIL.len, w * o.h / (NAIL.F - w)); return { E: w * o.h, d, v: Math.sqrt(2 * g * o.h) }; }
  /* ============================================================
     THE HEAVY BALL — a pendulum let go from a glass
     θ'' = −(g/L) sin θ − drag; the midpoint step keeps its own energy account.
     ============================================================ */
  const BALL = { m: 6.0, r: 0.108, L: 1.6, Cd: 0.47, piv: 0.0006 };    // a bowling ball on a 1.6 m wire; pivot friction, N·m·s
  const GLASS_J = 0.15;                                               // J: cracks, and 150 g of pieces at about 1 m/s, and the crash
  function ballRun(o) {
    const L = BALL.L, m = BALL.m, CdA = BALL.Cd * Math.PI * BALL.r * BALL.r + 1.1 * (o.sail || 0), b = o.brake || 0, dt = 0.0005, th0 = Math.asin(o.x0 / L);
    let th = -th0, w = (o.push || 0) / L, t = 0, Qa = 0, Qb = 0, Qp = 0, Qg = 0, hit = null, touch = null, nudge = 0, next = 0; const rows = [], turns = [], E0 = m * G_EARTH * L * (1 - Math.cos(th0)) + 0.5 * m * Math.pow(o.push || 0, 2);
    // the brake: a magnet on the ball sweeps an aluminium plate at the bottom of the swing, within 12 cm of the middle
    const f = (th, w) => { const v = L * w, x = L * Math.sin(th), on = Math.abs(x) < 0.12 ? b : 0; return { air: 0.5 * RHO_AIR * CdA * v * Math.abs(v), br: on * v, piv: BALL.piv * w }; };
    const a = (th, w) => { const q = f(th, w); return -G_EARTH / L * Math.sin(th) - (q.air + q.br) / (m * L) - q.piv / (m * L * L); };
    while (t < o.tEnd) {
      if (t >= next - 1e-9) { rows.push({ t, th, x: L * Math.sin(th), z: L * (1 - Math.cos(th)), v: L * w, KE: 0.5 * m * L * L * w * w, PE: m * G_EARTH * L * (1 - Math.cos(th)), Qa, Qb, Qp, Qg }); next += 0.02; }
      const a1 = a(th, w), tm = th + w * dt / 2, wm = w + a1 * dt / 2, q = f(tm, wm), w1 = w + a(tm, wm) * dt, th1 = th + wm * dt; Qa += Math.abs(q.air * L * wm) * dt; Qb += Math.abs(q.br * L * wm) * dt; Qp += Math.abs(q.piv * wm) * dt;
      if (w !== 0 && Math.sign(w1) !== Math.sign(w)) turns.push({ t, x: L * Math.sin(th1), z: L * (1 - Math.cos(th1)) }); th = th1; w = w1; t += dt;
      // the glass stands where the ball was let go: breaking it takes GLASS_J from the ball; with less than that the ball only pushes it back a little
      if (o.glass && hit == null && t > 0.6 && t < 4 && th < -th0) { const K0 = 0.5 * m * L * L * w * w; if (K0 >= GLASS_J) { hit = t; Qg = GLASS_J; w = -Math.sqrt(2 * (K0 - GLASS_J) / m) / L; } else { if (touch == null && w < 0) touch = t; nudge = Math.max(nudge, -o.x0 - L * Math.sin(th)); } }
    }
    return { rows, turns, E0, hit, touch, nudge, plateT: Qb / (0.030 * 897) };              // the 30 g plate's rise if it keeps the brake's heat
  }
  /* ============================================================
     THE GLIDER — sent along an air track at a chosen speed, stopped by clay
     (A spring would give every glider the same energy whatever its mass, so it could not show what mass does.) A pusher sets
     the speed itself: speed and mass can each be changed alone. Between pusher and clay only the air and the track slow it.
     ============================================================ */
  const GLIDE = { mu: 0.0004, CdA: 1.05 * 0.0055, run: 0.6, F: 40 };  // the clay yields at 40 N under the glider's nose
  function gliderRun(o) {
    const k = 0.5 * RHO_AIR * GLIDE.CdA / o.m, c = GLIDE.mu * G_EARTH / k, v2 = Math.max(0, (o.v * o.v + c) * Math.exp(-2 * k * GLIDE.run) - c), KE0 = 0.5 * o.m * o.v * o.v, KE = 0.5 * o.m * v2;
    return { KE0, KE, vHit: Math.sqrt(v2), way: KE0 - KE, dent: KE / GLIDE.F };
  }
  /* ============================================================
     A DAY AND A NIGHT — sunlight, panel, battery, lamp
     The battery starts empty. The lamp must give the same light whatever its kind, so a poorer lamp draws more.
     ============================================================ */
  const SOLAR = { A: 0.05, day: 6, night: 10, cap: 60, light: 1.75 };  // m²; hours of good sun; hours to sunrise; Wh the battery can hold; W of light
  function nightRun(o) {
    // o = { G (W/m²), tilt (° away from the sun), panel, batt, lamp } → Wh, link by link
    const ep = PANELS[o.panel].eta, eb = BATTS[o.batt].eta, el = LAMPS[o.lamp].eta, sun = o.G * SOLAR.A * Math.max(0, Math.cos(o.tilt * Math.PI / 180)) * SOLAR.day, made = sun * ep, stored = Math.min(SOLAR.cap, made * eb), draw = SOLAR.light / el, lasts = stored / draw, h = Math.min(SOLAR.night, lasts), used = h * draw, light = used * el;
    return { sun, made, stored, spilled: made * eb - stored, draw, lasts, h, used, light, left: stored - used, warm: { panel: sun - made, batt: made - made * eb, lamp: used - light } };
  }


  /* ============================================================
     SET-UPS, STATE
     ============================================================ */
  const SETUPS = [
    { value: 'forms', label: 'One crank, six machines', teaches: ['C1.1'] },
    { value: 'kinetic', label: 'The glider and the clay', teaches: ['C1.2'] },
    { value: 'potential', label: 'The weight and the nail', teaches: ['C1.3'] },
    { value: 'chain', label: 'A lamp until morning', teaches: ['C1.4', 'C1.1'] },
    { value: 'conserve', label: 'The ball and the glass', teaches: ['C1.5'] },
    { value: 'everyday', label: 'Where does it go at home?', teaches: ['C1.6', 'C1.4'] }
  ];
  const BASE = {
    setup: 'forms', dev: 'lamp', turns: 10, friend: false, rev: false, auto: '', shS: 'no', shM: 'no', shH: 'no', shX: 'no', shW: 'no',
    v: 2.4, m: 0.3,
    way: 'lift', w: 1, h: 0.4, x: 0.10, g: 'earth',
    G: 900, tilt: 45, panel: 'mono', batt: 'liion', lamp: 'led',
    x0: 0.6, push: 0, sail: 'none', mag: 'off',
    device: 'bike', bm: 80, bv: 8, decel: 4, brake: 'disc', kP: 2000, kV: 1.0, lid: true, cW: 20, cap: 15, charger: 'std', view: 'eye'
  };
  function preset(o) { return Object.assign({}, BASE, o); }
  const is = (...v) => S => v.indexOf(S.p.setup) >= 0, isDev = d => S => S.p.setup === 'everyday' && S.p.device === d;
  const SAIL = { none: 0, card: 0.03, big: 0.09 }, MAGN = { off: 0, weak: 1.5, strong: 6 };
  const REF = { v: 1.2, m: 0.3 }, REFN = { way: 'lift', m: 1, h: 0.2 };          // the block and the nail that are on the bench before the student starts
  const nailOf = p => pileRun({ way: p.way, m: p.w, h: p.h, x: p.x, g: PLANETS[p.g].g });
  const keyOf = p => p.setup === 'conserve' ? [p.x0, p.push, p.sail, p.mag].join() : p.setup === 'everyday' ? [p.device, p.bm, p.bv, p.decel, p.brake, p.kP, p.kV, p.lid, p.cW, p.cap, p.charger].join() : '';
  function runOf(S) {
    const p = S.p, key = p.setup + keyOf(p); if (S._r && S._r.key === key) return S._r.R; let R = null;
    if (p.setup === 'conserve') R = ballRun({ x0: p.x0, push: p.push, sail: SAIL[p.sail], brake: MAGN[p.mag], glass: true, tEnd: 30 });
    if (p.setup === 'everyday') R = p.device === 'bike' ? bikeRun({ m: p.bm, v0: p.bv, brake: p.brake, decel: p.decel }) : p.device === 'kettle' ? kettleRun({ P: p.kP, V: p.kV, T0: 20, lid: p.lid }) : phoneRun({ W: p.cW, cap: p.cap, charger: p.charger });
    S._r = { key, R }; return R;
  }
  const rowT = (rows, t) => { let lo = 0, hi = rows.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (rows[m].t <= t) lo = m; else hi = m; } const a = rows[lo], b = rows[hi], f = clamp((t - a.t) / Math.max(1e-9, b.t - a.t), 0, 1), o = {}; Object.keys(a).forEach(k => { o[k] = typeof a[k] === 'number' ? a[k] + (b[k] - a[k]) * f : a[k]; }); return o; };
  /* where the ball first turns on the glass's side: how far short of where it was let go (negative: past it) */
  const gapOf = S => { const R = runOf(S); return (R.turns[1] ? R.turns[1].x : 0) + S.p.x0; };
  /* the ball at one moment; the energy that breaks the glass leaves it all at once, not little by little between two rows */
  function ballNow(S) { const R = runOf(S), r = rowT(R.rows, S.ts); r.Qg = R.hit != null && S.ts >= R.hit ? GLASS_J : 0; r.KE = Math.max(0, R.E0 - r.PE - r.Qa - r.Qb - r.Qp - r.Qg); return r; }
  const returned = S => S.hit || !!runOf(S).turns[1] && S.ts >= runOf(S).turns[1].t;      // the first return is over
  const smashes = S => runOf(S).hit != null;
  const hitT = S => { const h = runOf(S).hit; return h == null ? 1e9 : h; };
  /* a slowed clock where things are quick: lab seconds for each second watched */
  const SLOW = { kinetic: 0.2, potential: 0.2, conserve: 0.8 };
  const SLOWB = 1 / 60;                                              // a stretched band lets go in 17 thousandths of a second
  /* the ball's clock runs slowly in the last centimetres of its first return, so the gap can be read */
  const crawl = S => { const R = runOf(S), t = R.turns[1] ? R.turns[1].t : 99; return S.hit ? 1 - 0.88 * Math.exp(-Math.pow((S.ts - hitT(S) - 0.06) / 0.10, 2)) : 1 - 0.88 * Math.exp(-Math.pow((S.ts - t) / 0.13, 2)); };
  const RUNT = S => { const p = S.p; return p.setup === 'kinetic' ? GLIDE.run / p.v : p.setup === 'potential' ? fallT(p) : 0; };
  const fallT = p => p.way === 'band' ? 0.5 * Math.PI * Math.sqrt(BAND.m / BAND.k) : Math.sqrt(2 * p.h / PLANETS[p.g].g);
  /* the settings tried so far that belong on one graph */
  const tested = (S, k, ref) => { const L1 = k === 'S' || k === 'M' ? S.shots : S.nails, p = S.p, all = [ref].concat(L1.filter(q => S.done || !(k === 'S' || k === 'M' ? q.v === p.v && q.m === p.m : q.way === p.way && (q.way === 'band' ? q.x === p.x : q.m === p.w && q.h === p.h && q.g === p.g)))); return all.filter(q => k === 'S' ? q.m === p.m : k === 'M' ? q.v === p.v : k === 'W' ? q.way === 'lift' && q.h === p.h && q.g === p.g : q.way === p.way && (p.way === 'band' || q.m === p.w && q.g === p.g)); };
  const REFK = () => Object.assign({ ref: 1, d: gliderRun(REF).dent }, REF), REFP = () => Object.assign({ ref: 1, d: pileRun(REFN).d, g: 'earth' }, REFN), speedsOf = S => tested(S, 'S', REFK());
  /* which of the two graphs the board on the bench shows: the one with more points on it */
  const graphNow = S => { const p = S.p, K1 = p.setup === 'kinetic', a = tested(S, K1 ? 'S' : 'H', K1 ? REFK() : REFP()), b = K1 || p.way === 'lift' ? tested(S, K1 ? 'M' : 'W', K1 ? REFK() : REFP()) : [], two = b.length > a.length, k = two ? (K1 ? 'M' : 'W') : K1 ? 'S' : p.way === 'band' ? 'X' : 'H', L1 = two ? b : a, x = { S: q => q.v, M: q => q.m * 1000, H: q => q.h * 100, X: q => q.x * 100, W: q => q.m }[k]; return { k, pts: L1.map(q => [x(q), q.d * 1000]), key: 'sh' + k, choice: p['sh' + k], ready: L1.length >= SHAPE[k].n }; };
  const SHAPE = { S: { n: 4, what: 'speeds', truth: 'bend', yes: 'each step in speed adds more than the last', name: 'Dent against speed', x: 'speed (m/s)', xm: 2.6, xt: [1, 2] }, M: { n: 3, what: 'masses', truth: 'line', yes: 'twice the mass, twice the dent', name: 'Dent against mass', x: 'mass (g)', xm: 650, xt: [200, 400, 600] }, H: { n: 3, what: 'heights', truth: 'line', yes: 'twice the height, twice as deep', name: 'Nail against height', x: 'height (cm)', xm: 55, xt: [20, 40] }, X: { n: 4, what: 'stretches', truth: 'bend', yes: 'each extra centimetre stores more', name: 'Nail against stretch', x: 'stretch (cm)', xm: 22, xt: [10, 20] }, W: { n: 3, what: 'masses', truth: 'line', yes: 'twice the mass, about twice as deep', name: 'Nail against mass', x: 'mass (kg)', xm: 2.2, xt: [1, 2] } };
  const SAY = { line: 'a straight line', bend: 'a bend' }, topOf = v => [10, 20, 30, 50, 80].find(t => t >= v * 1.12) || 80;
  const HOLD = 0.35;                                                  // a breath between the tap and the start: seconds watched
  const DAYT = 9, NIGHTT = 11;                                       // a 6-hour sun and a 10-hour night, in seconds watched
  function setup(S) {
    const p = S.p; S.ts = 0; S.ta = 0; S.n = 0; S.got = 0; S.hit = false; S.held = false; S.angle = -0.6; S.done = false;
    // the shelves and graphs keep everything the student has tried: through Reset, Predict again and every tab, until the lab is opened afresh
    const fresh = !S.shots || !S.cam; if (fresh) { S.shots = []; S.nails = []; S.tried = {}; S.asked = {}; S.found = {}; S.said = {}; S.home = {}; } S.spin = 0; S.go = p.auto === 'go'; S.tg = 0; S.wtWas = false; S.friend = false;
    // asking for it back and a friend's help belong to one run; a "Try this" may order them for its own run
    if (!fresh || p.auto) p.rev = p.auto === 'both'; if (p.auto) S.friend = true; p.auto = '';
    // what the student said about their graphs outlives every button; only clearing the shelf takes it back
    SHKEYS.forEach(k => { if (p['sh' + k] === 'no' && S.said[k]) p['sh' + k] = S.said[k]; }); S.for = p.setup; if (p.setup !== 'forms') p.rev = false;
    if (!S.cam || S.camFor !== p.setup + p.device) { S.cam = Camera({ theta: -Math.PI / 2, phi: 0.25, dist: 1.5, target: [0, 0, 0.1], fov: 0.72 }); S.cam.minDist = 0.3; S.cam.maxDist = 12; S.camFor = p.setup + p.device; }
  }
  const revOn = S => S.p.rev && S.n > 0 && S.n >= S.p.turns - 1e-9;           // asked for it back, once the turns are done
  const SHKEYS = ['S', 'M', 'H', 'X', 'W'];
  /* keeps the student's choices, and every finding once its graph had enough points and was judged */
  function remember(S) { if (!S.said) return; SHKEYS.forEach(k => { const c = S.p['sh' + k]; S.said[k] = c === 'no' ? null : c; }); if (S.p.setup === 'kinetic' || S.p.setup === 'potential') { const K1 = S.p.setup === 'kinetic', L1 = K1 ? [['S', 'S'], ['M', 'M']] : S.p.way === 'band' ? [['X', 'H']] : [['H', 'H'], ['W', 'W']]; L1.forEach(([k, t]) => { if (S.said[k] && tested(S, t, K1 ? REFK() : REFP()).length >= SHAPE[k].n) S.found[k] = true; }); } }
  const TURNS_S = 2;                                                 // turns each second when a friend turns it
  function step(S, dt) {
    const p = S.p; S.ta += dt; remember(S); S.spin = Math.max(0, (S.spin || 0) - dt); if (S.held) return;
    { const R = window.__R; if (S.wtWas && R && !R.wtHeld) { S.wtWas = false; S.go = true; } }      // a guided step that waited for an answer runs by itself once it is revealed
    if (p.setup !== 'forms') { if (!S.go) return; S.tg += dt; }          // nothing runs until the student lets it go
    if (p.setup === 'forms') {
      const C = crankRun(p.dev, S.n);
      if (revOn(S)) { const full = C.back; S.got = Math.min(full, S.got + dt * Math.max(1.2, full / 6)); S.wait = (S.wait || 0) + dt; if (S.got >= full - 1e-9 && S.wait > 1.2) { S.done = true; S.asked[p.dev] = full / C.E; } return; } S.got = 0; S.wait = 0; S.done = false;
      if ((p.friend || S.friend) && S.n < p.turns) { S.spin = 0.3; const d = Math.min(p.turns - S.n, dt * TURNS_S); S.n += d; S.angle -= d * TAU; }
      if (S.n > 0) S.tried[p.dev] = S.n; return;
    }
    if (p.setup === 'kinetic' || p.setup === 'potential') {
      if (S.tg < HOLD) return; const T = RUNT(S); S.ts = Math.min(T + 0.4, S.ts + dt * (p.setup === 'potential' && p.way === 'band' ? SLOWB : SLOW[p.setup]));
      if (S.ts >= T && !S.done) { S.done = true; if (p.setup === 'kinetic') { const d = gliderRun({ m: p.m, v: p.v }).dent; S.shots = S.shots.filter(q => q.v !== p.v || q.m !== p.m).concat([{ v: p.v, m: p.m, d }]); } else { const d = nailOf(p).d, id = [p.way, p.w, p.h, p.x, p.g].join(); S.nails = S.nails.filter(q => q.id !== id).concat([{ id, way: p.way, m: p.w, h: p.h, x: p.x, g: p.g, d }]); } }
      return;
    }
    if (p.setup === 'chain') { S.ts = Math.min(DAYT + NIGHTT, S.ts + dt); return; }
    if (p.setup === 'conserve') { if (S.tg < 0.15) return; S.ts = Math.min(29.9, S.ts + dt * SLOW.conserve * crawl(S)); if (S.ts >= hitT(S)) S.hit = true; return; }
    const R = runOf(S), T = R.t; S.ts = Math.min(T, S.ts + dt * T / (p.device === 'bike' ? 9 : 16)); if (S.ts >= T) S.home[p.device] = p.device === 'bike' ? { want: 0, warm: 1 } : p.device === 'kettle' ? { want: R.eff, warm: 1 - R.eff } : { want: R.Es / R.Ein, warm: 1 - R.Es / R.Ein };
  }
  /* the chain's hour: 0 to 6 of sun, then 0 to 10 of night, and what each link holds by now */
  function chainNow(S) {
    const p = S.p, N = nightRun(p), sunH = clamp(S.ts / DAYT, 0, 1) * SOLAR.day, nH = clamp((S.ts - DAYT) / NIGHTT, 0, 1) * SOLAR.night, f = sunH / SOLAR.day, made = N.made * f, eb = BATTS[p.batt].eta, stored = Math.min(SOLAR.cap, made * eb), lit = S.ts > DAYT && nH < N.lasts, used = Math.min(stored, nH * N.draw);
    return { N, f, sunH, nH, night: S.ts > DAYT, sun: N.sun * f, made, stored, now: stored - used, used, lit, light: used * LAMPS[p.lamp].eta };
  }

  /* ============================================================
     THE STAGES — GL3 (docs/GL3_GUIDE.md) and the unit's apparatus (a3-g6c.js)
     ============================================================ */
  const BG = '#141A24', KEEP = '#FFD36B', Cap = s => s[0].toUpperCase() + s.slice(1), g0 = m => (m * 1000).toFixed(0) + ' g', mm = d => (d * 1000).toFixed(d < 0.00995 ? 1 : 0) + ' mm', J0 = v => v.toFixed(v < 9.95 ? 1 : 0) + ' J';
  const hsh = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  /* a point a fraction u of the way along a bent path */
  function along3(P, u) { const L1 = []; let t = 0; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]); L1.push(d); t += d; } let s = clamp(u, 0, 1) * t; for (let i = 0; i < L1.length; i++) { if (s <= L1[i] || i === L1.length - 1) { const f = clamp(s / L1[i], 0, 1), a = P[i], b = P[i + 1]; return a.map((v, k) => v + (b[k] - v) * f); } s -= L1[i]; } return P[0]; }
  const darts = (K, n) => K.swarm(n, new K.T.CylinderGeometry(0.0002, 0.0021, 0.015, 8).rotateX(Math.PI / 2), 'glow', { m: { color: '#FFFFFF' }, cast: false, order: 6 });

  /* ---- one crank, six machines ---- */
  const BIG = 1.5, LS = 0.38, CK = 1.25, ARM = 0.052, STEP = 0.10;
  /* two layouts: one row on a wide stage; on a phone two rows of three, the back one on a step */
  const LAY = nar => nar ? { cy: -0.255, row: { lamp: [-0.19, 0.31, STEP], lift: [0, 0.31, STEP], fan: [0.19, 0.31, STEP], buzzer: [-0.19, 0.105, 0], cell: [0, 0.105, 0], plate: [0.19, 0.105, 0] }, m: [0.205, -0.205, 0.155, 0.100], b: [0.195, -0.335, 0.020], frame: [[-0.285, -0.40, 0], [0.285, 0.20, 0.35]] }
    : { cy: -0.215, row: { lamp: [-0.45, 0.135, 0], buzzer: [-0.30, 0.135, 0], fan: [-0.15, 0.135, 0], lift: [0.15, 0.135, 0], cell: [0.30, 0.135, 0], plate: [0.45, 0.135, 0] }, m: [0.295, -0.270, 0.20, 0.106], b: [0.128, -0.300, 0.020], frame: [[-0.435, -0.32, 0], [0.435, 0.10, 0.22]] };
  const SHORT = { lamp: 'lamp', buzzer: 'buzzer', fan: 'fan', lift: 'weight', cell: 'battery', plate: 'warm plate' }, MACH = Object.keys(SHORT), sockD = nar => nar ? 0.128 : 0.195;
  const PLUG = (Y, d, nar) => [Y.row[d][0], Y.row[d][1] - sockD(nar), Y.row[d][2] + 0.012], CPIV = Y => [0, Y.cy - 0.061 * CK, 0.087 * CK];
  const LEAD = (Y, pp) => pp[2] > 0.05 ? [[0.03, Y.cy + 0.045 * CK, 0.05], [pp[0] * 0.5 + 0.06, -0.06, 0.17], [pp[0] + 0.03, pp[1] - 0.05, pp[2] + 0.06], [pp[0], pp[1], pp[2] + 0.034]] : [[0, Y.cy + 0.045 * CK, 0.024], [pp[0] * 0.35, Y.cy + 0.110, 0.018], [pp[0] * 0.8, pp[1] - 0.020, 0.056], [pp[0], pp[1], 0.046]];
  const asked = S => revOn(S) || Object.keys(S.asked || {}).length > 0;      // has the student asked any machine for its energy back?
  function drawForms(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, nar = g.w < 560, C = crankRun(p.dev, S.n), Y = LAY(nar); S._nar = nar;
    const sc = G.scene(S, 'forms' + nar, K => {
      const A = window.A3_6C, T = K.T; K.lab({ w: nar ? 0.95 : 1.7, d: 1.0, at: [0, nar ? 0.0 : -0.05, 0], top: 'wood' }); const cr = A.crank(K, { at: [0, Y.cy, 0], arm: ARM }); cr.scale.setScalar(CK);
      if (nar) K.box([0.62, 0.20, STEP], 'laminate', { at: [0, 0.29, STEP / 2], bevel: 0.004 }); (nar ? [[0, 0], [0.31 - 0.115, STEP]] : [[0, 0]]).forEach(([dy, z]) => K.box([nar ? 0.56 : 1.03, 0.030, 0.008], 'plastic', { at: [0, PLUG(Y, nar ? 'cell' : 'lamp', nar)[1] + dy + 0.002, z + 0.004], m: { color: '#3B4654' }, bevel: 0.002 }));
      MACH.forEach(d => { const q = PLUG(Y, d, nar), r = Y.row[d]; K.cyl(0.0062, 0.003, 'brass', { at: [q[0], q[1], r[2] + 0.008], seg: 24 }); K.cable([[q[0] + 0.05, q[1] + 0.010, r[2] + 0.009], [q[0] + 0.066, q[1] + 0.04, r[2] + 0.004], [q[0] + 0.05, r[1] - 0.04, r[2] + 0.008]], '#2A2F38', { r: 0.0016 }); });
      // the six machines, each with its name in front
      const w = { lamp: A.led(K, { at: Y.row.lamp }), buzzer: A.buzzer(K, { at: Y.row.buzzer }), fan: A.fan(K, { at: Y.row.fan }), lift: A.hoist(K, { at: Y.row.lift, h: nar ? 0.165 : 0.190, kg: LIFT_M, scale: nar ? 0.27 : LS }), cell: A.cell(K, { at: Y.row.cell }), plate: A.plate(K, { at: Y.row.plate }) }; MACH.forEach(d => w[d].scale.setScalar(BIG));
      const names = MACH.map(d => [d, A.card(K, nar ? 0.176 : 0.142, nar ? 0.040 : 0.034, [' '], { at: [Y.row[d][0], PLUG(Y, d, nar)[1] + (nar ? 0.040 : 0.112), Y.row[d][2]] })]);
      const m = A.meter(K, 'WORK DONE', { at: [-Y.m[0], Y.m[1], 0], rot: [0, 0, 0.14], w: Y.m[2], h: Y.m[3] }), mb = A.meter(K, 'GIVEN BACK', { at: [Y.m[0], Y.m[1], 0], rot: [0, 0, -0.14], w: Y.m[2], h: Y.m[3] });
      [[-Y.b[0], '#2E86D8'], [Y.b[0], '#2F9E5B']].forEach(([x, c]) => { K.cyl(0.024, 0.010, 'plastic', { at: [x, Y.b[1], 0], m: { color: '#2B3444' } }); K.cyl(0.017, 0.010, 'gloss', { at: [x, Y.b[1], 0.009], m: { color: c } }); });
      const plug = K.group(); K.lathe([[0, 0], [0.004, 0], [0.0042, 0.012], [0.0085, 0.014], [0.0085, 0.032], [0.005, 0.037], [0, 0.037]], 'plastic', { in: plug, m: { color: '#C8412F' }, seg: 24 }); let lead = null, lk = '';
      const gr = K.swarm(60, 0.0042, 'glow', { m: { color: '#FFD54A' }, cast: false, seg: 10, order: 6 }), dk = darts(K, 50), waves = [0, 1, 2].map(() => { const v = K.mesh(new T.TorusGeometry(1, 0.03, 8, 40), new T.MeshBasicMaterial({ color: '#CFE9FF', transparent: true, opacity: 0, depthWrite: false })); v.rotation.x = Math.PI / 2; return v; });
      return s => {
        const q = s.p, d = q.dev, c = crankRun(d, s.n), rv = revOn(s), going = !rv && s.spin > 0 && s.n > 0, back = rv && s.got < c.back - 1e-6, pp = PLUG(Y, d, nar), at = Y.row[d], wt = k => (k === d ? 1 : 0), left = rv ? 1 - s.got / Math.max(1e-6, c.back) : 1;
        cr.turn(s.angle + (back ? -s.ta * 6 : 0)); plug.position.set(pp[0], pp[1], pp[2] - 0.001); if (lk !== d) { lk = d; if (lead) { lead.geometry.dispose(); lead.parent.remove(lead); } lead = K.cable(LEAD(Y, pp), '#7A2A2A', { r: 0.0026 }); }
        names.forEach(([k, c1]) => c1.paint(k === d ? 'on' : 'off', (x, W, H) => { x.fillStyle = k === d ? '#FFD36B' : '#F4F1E6'; x.fillRect(0, 0, W, H); x.fillStyle = '#1D2530'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * 0.78 + 'px "IBM Plex Sans",sans-serif'; x.fillText(SHORT[k], W / 2, H * 0.54, W * 0.97); }));
        m.show(c.E.toFixed(1), 'J', '#FFB27A', s.n.toFixed(1) + ' of ' + Math.max(q.turns, Math.ceil(s.n - 1e-6)) + ' turns'); mb.show(s.got.toFixed(1), 'J', '#7CF0B0', rv ? (c.back > 0 ? 'from the ' + SHORT[d] : 'nothing comes back') : ''); cr.lamp(back ? 1 : 0);
        w.lamp.set(wt('lamp') * (going ? 1 : 0)); w.buzzer.set(wt('buzzer') * (going ? 1 : 0), s.ta); if (going) s._stop = s.ta; w.fan.set(wt('fan') && s.n > 0 && !rv ? clamp(1 - (s.ta - (s._stop || 0)) / 2.5, 0, 1) : 0, s.ta);
        w.lift.set(wt('lift') * c.rise * left); w.cell.set(wt('cell') * c.use * left / 26); w.plate.set(20 + wt('plate') * c.dT, wt('plate') * c.dT / 25);
        waves.forEach((v, i) => { const u = (s.ta * 1.4 + i / 3) % 1; v.visible = d === 'buzzer' && going; v.position.set(at[0], at[1] - 0.05 - u * 0.03, at[2] + 0.068); v.scale.setScalar(0.018 + 0.07 * u); v.material.opacity = 0.7 * (1 - u); });
        const P = LEAD(Y, pp); let n = 0; if (going || back) for (let i = 0; i < 16; i++) { let u = (i / 16 + s.ta * 0.45) % 1; if (back) u = 1 - u; const a = along3(P, u); gr.at(n++, a[0], a[1], a[2] + 0.005, 1); } gr.done(n);
        let k = 0; if (going || back) for (let i = 0; i < 12; i++) { const u = (hsh(i, 3) + s.ta * 0.5) % 1, a = i % 2 ? [0.02 * (hsh(i, 4) - 0.5), Y.cy + 0.01, 0.125] : [at[0] + 0.04 * (hsh(i, 4) - 0.5), at[1], at[2] + 0.10]; dk.at(k++, a[0], a[1] - 0.01, a[2] + 0.10 * u, 1.3 * Math.min(1, 5 * u, 3 * (1 - u))); } dk.done(k);
      };
    }, { focus: [0, 0, 0.1], radius: 0.7, frame: Y.frame, view: { theta: -Math.PI / 2, phi: nar ? 0.50 : 0.42 } });
    G.draw(g, S, sc, { bg: BG }); if (!sc) return; const V = CPIV(Y), K1 = [V[0] + ARM * CK * Math.sin(S.angle), V[1], V[2] + ARM * CK * Math.cos(S.angle)], pp = PLUG(Y, p.dev, nar), done = S.n >= p.turns - 1e-9 && S.n > 0, rv = revOn(S), fr = p.friend || S.friend, HELP = [-Y.b[0], Y.b[1], Y.b[2]], BACK = Y.b;
    if (!rv || S.got >= C.back - 1e-6) G.handle(g, S, K1, 'crank', { r: nar ? 15 : 17 }); G.handle(g, S, [pp[0], pp[1], pp[2] + 0.016], 'plug', { r: nar ? 11 : 13 }); if (!done && !fr) G.handle(g, S, HELP, 'friend', { r: 12 }); if (done && !rv) G.handle(g, S, BACK, 'back', { r: 12 });
    const up = C.rise * (rv ? 1 - S.got / Math.max(1e-6, C.back) : 1), L1 = Y.row.lift;
    G.labels(g, S, [S.n <= 0 && !fr && !nar && { at: K1, text: 'turn me', side: 't', r: 18, colour: '#FFE0A0' }, !done && !fr && { at: HELP, text: nar ? 'let a friend turn it' : 'tap: let a friend turn it', side: 'b', r: 12, colour: '#FFE0A0' }, done && !rv && { at: BACK, text: nar ? 'ask for it back' : 'tap: ask for it back', side: 'b', r: 12, colour: '#FFE0A0' }, p.dev === 'lift' && S.n > 0 && { at: [L1[0] + 0.03, L1[1], L1[2] + (0.055 + up * (nar ? 0.27 : LS)) * BIG], text: 'up ' + (up * 100).toFixed(0) + ' cm', side: 'r', r: 18 }]);
    const J1 = v => v.toFixed(1) + ' J', what = J1(C.use) + { lamp: ' into light', buzzer: ' into sound', fan: ' into moving air', lift: ' into height', cell: ' into the battery’s chemicals', plate: ' into warmth in the plate' }[p.dev];
    K0.header(g, S.n <= 0 ? 'Your arm has the energy. What can it become?' : rv ? (S.got >= C.back - 1e-6 ? (C.back > 0 ? 'The ' + SHORT[p.dev] + ' gave back ' + J1(C.back) + ' of the ' + J1(C.E) : 'Nothing comes back from the ' + SHORT[p.dev]) : 'The ' + SHORT[p.dev] + ' now turns the crank’s motor') : J1(C.E) + ' of work: ' + what,
      S.n <= 0 ? 'drag the crank round · move the red plug to another machine' : rv ? 'none of it was used up: ' + J1(C.E - S.got) + (S.got >= C.back - 1e-6 ? ' has spread out as warmth' : ' is stored or has become warmth') + (p.dev === 'lamp' || p.dev === 'buzzer' ? ' · the ' + (p.dev === 'lamp' ? 'light' : 'sound') + ' warmed what it landed on' : '') : 'the other ' + J1(C.warm) + (asked(S) ? ' left as warmth on the way (white darts)' : ' went somewhere else on the way') + ' · move the plug to try another machine');
  }

  /* the release: one ring on the thing that holds everything back. Nothing runs until the student taps it; while a question is open it waits */
  function release(g, S, at, text, o) { const R = window.__R, r = (o && o.r) || 13; if (R && R.wtHeld) S.wtWas = true; if (S.go || R && (R.wtHeld || R.ask && R.ask.state === 'ask' && R.ask.P)) return null; window.GL3.handle(g, S, at, 'go', { r }); { const q = window.GL3.at(S, at), c = g.ctx; if (q.ok) { c.save(); c.strokeStyle = '#59D98A'; c.lineWidth = 3; c.beginPath(); c.arc(q.x, q.y, r, 0, TAU); c.stroke(); c.restore(); } } return { at, text, side: (o && o.side) || 't', r: (o && o.r) || 13, colour: '#A8F0B8' }; }

  /* ---- the glider and the clay ---- */
  const KC = [-0.265, -0.150, 0.40], GX0 = -0.36, CLX = 0.302, NOSE = 0.062, TZ = 0.075, SC = GLIDE.run / (CLX - NOSE - GX0);
  const glPos = (v, t) => GX0 + Math.min(GLIDE.run, v * t) / SC;
  /* what the shelf shows: the first block or nail and the last four, in order, and never the one that is being asked about */
  const seen = (S, L1, same) => (S.done ? L1 : L1.filter(q => !same(q)));
  const sameShot = S => q => q.v === S.p.v && q.m === S.p.m, sameNail = S => q => q.way === S.p.way && (q.way === 'band' ? q.x === S.p.x : q.m === S.p.w && q.h === S.p.h && q.g === S.p.g);
  const onBoard = S => { const k = graphNow(S).k, p = S.p; return q => k === 'S' ? q.m === p.m : k === 'M' ? q.v === p.v : k === 'X' ? q.way === 'band' : q.way === 'lift' && q.g === p.g && (k === 'H' ? q.m === p.w : q.h === p.h); };
  const shelfK = S => [Object.assign({ ref: 1, d: gliderRun(REF).dent }, REF)].concat(seen(S, S.shots, sameShot(S)).filter(onBoard(S)).slice(-4)).sort((a, b) => a.v - b.v || a.m - b.m || (b.ref || 0) - (a.ref || 0));
  const shelfP = S => [Object.assign({ ref: 1, d: pileRun(REFN).d, g: 'earth' }, REFN)].concat(seen(S, S.nails, sameNail(S)).filter(onBoard(S)).slice(-4)).sort((a, b) => a.d - b.d);
  /* a graph board standing on the bench: the student's own points, and the question they decide by tapping */
  function board(K, o) {
    const w = o.w, h = o.h, big = o.big, G = K.group({ at: o.at, rot: [-0.16, 0, 0] }); K.box([w + 0.016, 0.010, h + 0.016], 'plastic', { in: G, at: [0, 0.006, h / 2], m: { color: '#2B3444' }, bevel: 0.003 }); [-1, 1].forEach(q => K.rod([q * w * 0.36, 0.012, h * 0.8], [q * w * 0.36, 0.012 + 0.10, -o.at[2] - 0.002], 0.0045, 'steel', { in: G })); const s = K.screen(w, h, { in: G, at: [0, 0, h / 2], rot: [Math.PI / 2, 0, 0], px: 900, lit: false });
    return S => { const B = graphNow(S), Q = SHAPE[B.k], top = topOf(Math.max(0, ...B.pts.map(q => q[1]))); s.paint(JSON.stringify([B, top]), (x, W, H) => {
      x.fillStyle = '#F7F5EE'; x.fillRect(0, 0, W, H); const L0 = W * (big ? 0.15 : 0.13), R0 = W * 0.96, T0 = H * 0.20, B0 = H * 0.80, X = v => L0 + v / Q.xm * (R0 - L0), Yv = v => B0 - v / top * (B0 - T0); x.strokeStyle = '#D5DDE6'; x.lineWidth = 2; for (let i = 0; i <= 10; i++) { x.beginPath(); x.moveTo(L0 + i * (R0 - L0) / 10, T0); x.lineTo(L0 + i * (R0 - L0) / 10, B0); x.stroke(); } for (let i = 0; i <= 5; i++) { x.beginPath(); x.moveTo(L0, T0 + i * (B0 - T0) / 5); x.lineTo(R0, T0 + i * (B0 - T0) / 5); x.stroke(); } x.strokeStyle = '#28303B'; x.lineWidth = 5; x.beginPath(); x.moveTo(L0, T0); x.lineTo(L0, B0); x.lineTo(R0, B0); x.stroke();
      x.fillStyle = '#1D2530'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = '700 ' + H * (big ? 0.125 : 0.110) + 'px "IBM Plex Sans",sans-serif'; x.fillText(Q.name + (big ? '' : ' (mm)'), L0, H * 0.095, W * 0.84); x.font = '700 ' + H * 0.092 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; if (big) { x.font = '700 ' + H * 0.145 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'left'; x.fillText(Q.x, L0, H * 0.90); x.textAlign = 'right'; x.fillText(String(Q.xt[Q.xt.length - 1]), X(Q.xt[Q.xt.length - 1]) + W * 0.03, B0 + H * 0.10); x.fillText(String(top), L0 - W * 0.012, T0 + H * 0.04); } else { Q.xt.forEach(t => x.fillText(String(t), X(t), B0 + H * 0.055)); x.textAlign = 'right'; x.fillText(String(top), L0 - W * 0.015, T0 + H * 0.02); x.fillText(Q.x, R0, H * 0.94); }
      if (B.ready && B.choice !== 'no') { const pw = Q.truth === 'bend' ? 2 : 1, c = B.pts.reduce((a, q) => a + q[1] * Math.pow(q[0], pw), 0) / B.pts.reduce((a, q) => a + Math.pow(q[0], 2 * pw), 0), m = B.pts.reduce((a, q) => (q[0] > a[0] ? q : a)), b = B.choice === 'line' ? 1 : 2, ln = (f, col, dash) => { x.strokeStyle = col; x.lineWidth = 7; x.setLineDash(dash); x.beginPath(); for (let i = 0; i <= 50; i++) { const v = Q.xm * i / 50, yv = f(v); if (yv > top) break; x.lineTo(X(v), Yv(yv)); } x.stroke(); x.setLineDash([]); }; if (B.choice !== Q.truth) ln(v => m[1] * Math.pow(v / m[0], b), '#D8432E', [18, 14]); ln(v => c * Math.pow(v, pw), '#2E86D8', []); }
      B.pts.forEach(q => { x.fillStyle = '#E8762B'; x.beginPath(); x.arc(X(q[0]), Yv(q[1]), H * 0.032, 0, TAU); x.fill(); x.strokeStyle = '#FFFFFF'; x.lineWidth = 3; x.stroke(); });
      if (big) return; x.textAlign = 'left'; x.font = '700 ' + H * 0.096 + 'px "IBM Plex Sans",sans-serif'; const t = !B.ready ? B.pts.length + ' of ' + Q.n + ' ' + Q.what : B.choice === 'no' ? 'line or bend?' : B.choice === Q.truth ? 'yes, ' + SAY[Q.truth] : 'no: ' + SAY[Q.truth]; x.fillStyle = B.ready && B.choice !== 'no' && B.choice !== Q.truth ? '#B02A18' : '#1E5FA8'; x.fillText(t, L0, H * 0.94, W * 0.5); }); };
  }
  /* once there are enough points, two places to tap on the board */
  function askShape(g, S, at, w, nar) { const B = graphNow(S), G = window.GL3; if (!S.done || !B.ready || B.choice !== 'no') return []; const a = [at[0] - w * 0.20, at[1] - 0.004, at[2] - (nar ? 0.050 : 0.030)], b = [at[0] + w * 0.20, a[1], a[2]]; void nar; G.handle(g, S, a, 'shL', { r: 13 }); G.handle(g, S, b, 'shB', { r: 13 }); return [{ at: a, text: 'straight line', side: 'l', r: 12, colour: '#FFE0A0' }, { at: b, text: 'a bend', side: 'r', r: 12, colour: '#FFE0A0' }]; }
  const asking = S => { const B = graphNow(S); return S.done && B.ready && B.choice === 'no'; };
  const askNote = (S, nar) => { const B = graphNow(S), Q = SHAPE[B.k]; return !B.ready ? '' : nar && B.choice !== 'no' ? (B.choice === Q.truth ? 'yes, ' : 'no, your points make ') + SAY[Q.truth] : nar ? 'is your graph a straight line or a bend?' : B.choice === 'no' ? 'is your graph a straight line or a bend? Tap the board' : 'your graph makes ' + SAY[Q.truth] + (B.choice === Q.truth ? '' : ', not ' + SAY[B.choice]) + ': ' + Q.yes; }, KB = nar => nar ? [-0.03, 0.20, 0.155] : [-0.045, 0.20, 0.145], KW = nar => nar ? [0.60, 0.33] : [0.50, 0.28], PB = nar => nar ? [0.38, 0.16, 0.195] : [0.375, 0.16, 0.185], PW = nar => nar ? [0.52, 0.245] : [0.60, 0.335];
  const bigCard = (k, W, H, a, b) => { k.fillStyle = '#1D2530'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = '700 ' + H * 0.42 + 'px "IBM Plex Sans",sans-serif'; k.fillText(a, W / 2, H * 0.27, W * 0.96); k.fillStyle = '#B4470E'; k.fillText(b, W / 2, H * 0.74, W * 0.96); };      // on a phone: only what differs, and the result
  function drawKinetic(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, nar = g.w < 560, R = gliderRun({ m: p.m, v: p.v }), T0 = GLIDE.run / p.v, RF = gliderRun(REF), list = shelfK(S);
    const sc = G.scene(S, 'glide' + p.m + nar, K => {
      const A = window.A3_6C; K.lab({ w: 1.7, d: 1.1, at: [0, -0.12, 0], top: 'slate' }); const tr = A.airtrack(K, { x0: -0.53, x1: 0.41, z: TZ }), gl = A.glider(K, { m: p.m, z: TZ, text: g0(p.m) }), ps = A.pusher(K, { at: [GX0 - NOSE - 0.012, 0, TZ] }); void tr; const bd = board(K, { at: KB(nar), w: KW(nar)[0], h: KW(nar)[1], big: nar }); 
      const gate = A.gate(K, { at: [0.17, 0, 0], z: TZ }), cl = A.clay(K, { at: [CLX, 0, TZ - 0.012] }), shelf = K.box([0.90, 0.055, 0.056], 'wood', { at: [-0.01, -0.385, 0.028], bevel: 0.003 }), row = [0, 1, 2, 3, 4].map(i => A.clay(K, { at: [-0.41 + i * 0.18, -0.385, 0.056], lie: true, up: true })), tags = row.map((r, i) => A.card(K, nar ? 0.172 : 0.150, nar ? 0.092 : 0.056, [' '], { at: [-0.372 + i * 0.18, -0.446, 0] }));
      void shelf; K.box([0.07, 0.09, TZ - 0.018], 'castIron', { at: [CLX + 0.015, 0, (TZ - 0.018) / 2], bevel: 0.003 });
      const c = A.console(K, { at: [KC[0], KC[1], 0], w: KC[2], big: true, title: 'SPEED (m/s)', max: 3, step: 1, small: 0.2 }), m = A.meter(K, 'LIGHT GATE', { at: [0.22, -0.150, 0.010], w: 0.145, h: 0.080 });
      return s => {
        const q = s.p, t = s.ts, r = gliderRun({ m: q.m, v: q.v }), T1 = GLIDE.run / q.v, x = glPos(q.v, t), dig = t > T1 ? clamp((t - T1) / 0.03, 0, 1) : 0, dent = r.dent * dig * (2 - dig); gl.position.x = x + dent; ps.set(clamp(t * q.v / SC, 0, 0.05)); c.set(q.v); c.show(q.v.toFixed(1), 'm/s', '', '#7CF0B0'); s._k = c.knob(q.v);
        const past = x > 0.16; gate.set(past && x < 0.20); m.show(past ? r.vHit.toFixed(2) : '–', 'm/s', '#7CF0B0', ''); cl.set(dent);
        bd(s); const L2 = shelfK(s); row.forEach((b, i) => { const o = L2[i]; b.visible = !!o; tags[i].visible = !!o; if (o) { b.set(o.d); const kk = graphNow(s).k; tags[i].paint([o.v, o.m, o.ref, kk].join('|'), (k, W, H) => { if (nar) { bigCard(k, W, H, kk === 'M' ? g0(o.m) : o.v.toFixed(1) + ' m/s', mm(o.d)); return; } k.fillStyle = '#1D2530'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = '700 ' + H * 0.42 + 'px "IBM Plex Sans",sans-serif'; k.fillText((o.ref ? 'first: ' : '') + mm(o.d), W / 2, H * 0.28); k.font = '600 ' + H * 0.32 + 'px "IBM Plex Sans",sans-serif'; k.fillText(o.v.toFixed(1) + ' m/s, ' + g0(o.m), W / 2, H * 0.72); }); } });
      };
    }, { focus: [0, 0, 0.05], radius: 0.8, frame: [[-0.47, -0.45, 0], [0.42, 0.10, 0.43]], frameN: [[-0.47, -0.50, -0.02], [0.45, 0.10, 0.44]], view: { theta: -Math.PI / 2, phi: 0.46 } });
    G.draw(g, S, sc, { bg: BG }); if (!sc) return; G.handle(g, S, S._k, 'speed', { r: 14 }); const go = release(g, S, [GX0 - NOSE - 0.045, -0.02, TZ + 0.035], 'tap: send it'); if (S.shots.length > 4 && !asking(S)) G.handle(g, S, [nar ? 0.43 : 0.415, -0.385, nar ? 0.150 : 0.066], 'clear', { r: 12 });
    G.labels(g, S, [go, nar && !S.done && { at: [glPos(p.v, S.ts), -0.03, TZ - 0.02], text: g0(p.m), side: 'r', r: 16 }, ...askShape(g, S, KB(nar), KW(nar)[0], nar), S.shots.length > 4 && !asking(S) && { at: [nar ? 0.43 : 0.415, -0.385, nar ? 0.150 : 0.066], text: nar ? 'clear' : 'tap: clear the shelf', side: 't', r: 12, colour: '#FFE0A0' }, null]);
    const k = R.dent / RF.dent; K0.header(g, S.ts <= 0 ? (S.go ? 'Sending ' : 'Ready to send ') + g0(p.m) + ' at ' + p.v.toFixed(1) + ' m/s' : S.ts < T0 ? 'The glider floats on air: hardly anything slows it' : 'It dented the clay by ' + mm(R.dent) + ', ' + (k >= 1.2 ? k.toFixed(1) + ' times as deep as the first' : k < 0.87 ? 'less deep than the first' : 'about as deep as the first'),
      S.ts < T0 ? 'shown 5 times slower · the clay stops it' : (askNote(S, nar) || 'its movement energy pushed the clay aside and warmed it a little') + ' · set another speed or mass');
  }

  /* ---- the weight and the nail ---- */
  const PH = 0.10, NZ = d => PH + 0.075 - d, WB = 0.052;
  function drawPotential(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, nar = g.w < 560, band = p.way === 'band', R = nailOf(p), T0 = RUNT(S), RF = pileRun(REFN), lift = band ? p.x : p.h;
    const far = !band && p.g !== 'earth' ? p.g : ''; const sc = G.scene(S, ['pile', p.way, p.w, far, nar].join(), K => {
      const A = window.A3_6C; if (far) world(K, far); else K.lab({ w: 1.7, d: 0.85, at: [0.1, -0.05, 0], top: 'slate' }); const f = A.pile(K, { at: [-0.17, 0, 0], h: 0.80, m: band ? 0.1 : p.w, block: PH, band }), nl = A.nail(K, { at: [-0.17, 0, PH] });
      K.box([0.74, 0.10, 0.062], 'castIron', { at: [0.36, -0.235, 0.031], bevel: 0.003 }); K.box([0.72, 0.050, 0.085], 'wood', { at: [0.36, -0.212, 0.1045], bevel: 0.0015 }); const cuts = [0, 1, 2, 3, 4].map(i => K.box([0.034, 0.0012, 1], 'gloss', { at: [0.08 + i * 0.14, -0.2376, 0.1], m: { color: '#FF9A3C', emissive: '#FF7A1C', emissiveIntensity: 0.35 }, bevel: 0 })), shaft = cuts.map((c, i) => K.box([0.0052, 0.0016, 1], 'steel', { at: [0.08 + i * 0.14, -0.2386, 0.1], bevel: 0 })), bd = board(K, { at: PB(nar), w: PW(nar)[0], h: PW(nar)[1], big: nar }); const row = [0, 1, 2, 3, 4].map(i => A.nail(K, { at: [0.08 + i * 0.14, -0.236, 0.147] })), tags = row.map((r, i) => A.card(K, nar ? 0.137 : 0.136, nar ? 0.088 : 0.074, [' '], { at: [0.08 + i * 0.14, -0.325, 0] }));
      return s => {
        const q = s.p, r = nailOf(q), T1 = RUNT(s), H = q.way === 'band' ? q.x : q.h, t = s.ts, u = clamp(t / T1, 0, 1), dig = t > T1 ? clamp((t - T1) / 0.02, 0, 1) : 0, d = r.d * dig * (2 - dig), fall = q.way === 'band' ? H * Math.cos(u * Math.PI / 2) : H * (1 - u * u); nl.set(d); f.set(NZ(0) + (t < T1 ? fall : -d)); s._w = [-0.17 + 0.085, -0.02, NZ(0) + (t < T1 ? fall : -d) + WB / 2];
        bd(s); const L2 = shelfP(s); row.forEach((b, i) => { const o = L2[i]; tags[i].visible = !!o; b.visible = cuts[i].visible = shaft[i].visible = !!o; if (o) { b.set(o.d); [cuts[i], shaft[i]].forEach(c => { c.scale.z = Math.max(0.0005, o.d); c.position.z = 0.147 - o.d / 2; }); tags[i].paint([o.way, o.m, o.h, o.x, o.g, o.ref, far, graphNow(s).k].join(), (k, W, Hh) => { if (nar) { bigCard(k, W, Hh, o.way === 'band' ? (o.x * 100).toFixed(0) + ' cm' : graphNow(s).k === 'W' ? o.m + ' kg' : (o.h * 100).toFixed(0) + ' cm', mm(o.d)); return; } k.fillStyle = '#1D2530'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = '700 ' + Hh * 0.42 + 'px "IBM Plex Sans",sans-serif'; k.fillText((o.ref ? 'first: ' : '') + mm(o.d), W / 2, Hh * 0.28, W * 0.94); k.font = '600 ' + Hh * 0.32 + 'px "IBM Plex Sans",sans-serif'; k.fillText(o.way === 'band' ? 'band, ' + (o.x * 100).toFixed(0) + ' cm' : o.m + ' kg, ' + (o.h * 100).toFixed(0) + ' cm' + (o.way === 'band' || o.g === 'earth' && !far ? '' : ', ' + Cap(o.g)), W / 2, Hh * 0.72, W * 0.94); }); } });
      };
    }, { focus: [0, 0, 0.35], radius: 0.8, frame: [[-0.33, -0.33, 0], [0.70, 0.05, 0.76]], frameN: [[-0.30, -0.33, -0.06], [0.72, 0.05, 0.80]], view: { theta: -Math.PI / 2, phi: 0.20 } });
    G.draw(g, S, sc, { bg: far ? '#05070C' : '#93A6B2' }); if (!sc) return; if (S.ts <= 0 || S.done) G.handle(g, S, S.ts <= 0 ? S._w : [-0.17 + 0.085, -0.02, NZ(0) + lift + WB / 2], 'hoist', { r: 15 }); const go = release(g, S, nar ? [-0.17, -0.02, NZ(0) + lift + WB + 0.070] : [-0.17, -0.04, NZ(0) + lift + WB / 2], 'tap: let go', { side: nar ? 'r' : 't', r: nar ? 12 : 14 });
    if (S.nails.length > 4 && !asking(S)) G.handle(g, S, [nar ? 0.71 : 0.74, -0.24, nar ? 0.245 : 0.15], 'clear', { r: 12 }); if (S.done) nailLens(g, S, RF.d, R.d, nar);
    const list = shelfP(S);
    G.labels(g, S, [go, ...askShape(g, S, PB(nar), PW(nar)[0], nar), S.nails.length > 4 && !asking(S) && { at: [nar ? 0.71 : 0.74, -0.24, nar ? 0.245 : 0.15], text: 'clear', side: 't', r: 12, colour: '#FFE0A0' }, { at: [-0.17 - 0.06, -0.02, NZ(0) + lift + WB / 2], text: band ? 'stretched ' + (p.x * 100).toFixed(0) + ' cm' : (p.w) + ' kg, ' + (p.h * 100).toFixed(0) + ' cm up', side: 'l' }]);
    const k = R.d / RF.d, full = R.d >= NAIL.len - 1e-6; K0.header(g, S.ts <= 0 ? (band ? 'The band is stretched ' + (p.x * 100).toFixed(0) + ' cm. Nothing moves yet' : 'The weight hangs ' + (p.h * 100).toFixed(0) + ' cm above the nail. Nothing moves yet') : S.ts < T0 ? (band ? 'The band snaps the striker down' : 'The weight falls, faster and faster') : 'The nail went in by ' + mm(R.d) + (full ? ', all of it' : ', ' + (k >= 1.2 ? k.toFixed(1) + ' times as far as the first' : k < 0.87 ? 'less than the first' : 'about as far as the first')),
      S.ts <= 0 ? (far ? 'still ' + p.w + ' kg, but ' + PLANETS[p.g].name + ' pulls it less · ' : '') + 'has it any energy now? let it go and see' : (S.ts >= T0 && askNote(S) ? askNote(S, nar) + ' · ' : '') + 'shown ' + (band ? 60 : 5) + ' times slower · ' + (S.ts < T0 ? (band ? 'stretch' : 'height') + ' is turning into movement' : (band ? 'stretch' : 'height') + ' became movement, then a driven nail and warmth'));
  }
  /* the Moon or Mars: grey dust under a black sky with the Earth in it, or red dust under a butterscotch one */
  function world(K, g) {
    const moon = g === 'moon', T1 = moon ? ['#8E8B86', '#7D7A76', '#9A9791'] : ['#A65B34', '#954E2C', '#B66A40']; if (moon) K.space(); else K.fluid('#D9A47A', '#B9805A');
    K.terrain(24, 20, 130, 100, (u, v) => { const x = (u - 0.5) * 24, y = v * 20, c = [[-3, 6, 1.1], [2.6, 5, 0.8], [5, 9, 1.8], [-6.5, 11, 2.2], [0.6, 8.5, 0.6]].reduce((a, [cx, cy, r]) => { const d = Math.hypot(x - cx, y - cy) / r; return a + (d < 1 ? -0.22 * r * (1 - d * d) : 0.16 * r * Math.exp(-Math.pow((d - 1.05) / 0.25, 2))); }, 0); return -0.78 + 0.03 * Math.sin(x * 3 + y * 2) + 0.02 * Math.sin(y * 7 - x) + c + (y > 13 ? 0.35 * (y - 13) * (0.4 + 0.3 * Math.sin(x * 0.7)) : 0); }, (u, v) => T1[Math.floor(hsh(Math.floor(u * 260), Math.floor(v * 260)) * 3)], { at: [0, 8.6, 0], cast: false });
    if (moon) K.planet(0.75, 'earth6c', (x, W, H) => { x.fillStyle = '#1E57A8'; x.fillRect(0, 0, W, H); for (let i = 0; i < 26; i++) { x.fillStyle = i % 2 ? '#4E7D3C' : '#8A7A4A'; x.beginPath(); x.ellipse(hsh(i, 1) * W, H * (0.2 + 0.6 * hsh(i, 2)), W * (0.02 + 0.06 * hsh(i, 3)), H * (0.03 + 0.10 * hsh(i, 4)), hsh(i, 5) * 3, 0, TAU); x.fill(); } for (let i = 0; i < 70; i++) { x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(hsh(i, 6) * W, hsh(i, 7) * H, W * (0.02 + 0.05 * hsh(i, 8)), H * 0.018, 0.3, 0, TAU); x.fill(); } x.fillStyle = '#F4F8FC'; x.fillRect(0, 0, W, H * 0.06); x.fillRect(0, H * 0.93, W, H * 0.07); }, { at: [2.5, 14, 2.05] });
    K.box([1.35, 0.62, 0.030], 'aluminium', { at: [0.14, -0.08, -0.015], bevel: 0.005 }); [[-0.45, -0.32], [0.73, -0.32], [0.73, 0.16], [-0.45, 0.16]].forEach(([x, y]) => K.cyl(0.018, 0.80, 'aluminium', { at: [x, y, -0.82] }));
  }
  /* the two nails side by side in the cut-open wood, at one scale: the first, and the one just driven */
  function nailLens(g, S, d0, d1, nar) {
    const c = g.ctx, r = nar ? 52 : 82, x = g.w - r - (nar ? 10 : 14), y = (nar ? 57 : 66) + r, k = r * 0.98 / 75, top = y - r * 0.50; c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#DDE6EA'; c.fill(); c.save(); c.clip(); const w = c.createLinearGradient(0, top, 0, y + r); w.addColorStop(0, '#C98F55'); w.addColorStop(1, '#A66C36'); c.fillStyle = w; c.fillRect(x - r, top, 2 * r, 2 * r); c.strokeStyle = 'rgba(90,50,20,.28)'; c.lineWidth = 1.2; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(x - r, top + 8 + i * r * 0.17); c.bezierCurveTo(x - r * 0.3, top + 2 + i * r * 0.17, x + r * 0.3, top + 16 + i * r * 0.17, x + r, top + 7 + i * r * 0.17); c.stroke(); }
    const tags = []; [[x - r * (nar ? 0.47 : 0.42), d0, '#28303B', 'first'], [x + r * (nar ? 0.45 : 0.36), d1, '#8A2A12', 'yours']].forEach(([u, d, col, t]) => { const D = d * 1000 * k, L = 75 * k, hw = nar ? 2.2 : 3.4, y0 = top + D - L; const gr = c.createLinearGradient(u - hw, 0, u + hw, 0); gr.addColorStop(0, '#6D757F'); gr.addColorStop(0.4, '#E3E8ED'); gr.addColorStop(1, '#5A626C'); c.fillStyle = gr; c.beginPath(); c.moveTo(u - hw, Math.max(y - r, y0)); c.lineTo(u + hw, Math.max(y - r, y0)); c.lineTo(u + hw, top + D - Math.min(D, 6)); c.lineTo(u, top + D); c.lineTo(u - hw, top + D - Math.min(D, 6)); c.fill(); if (y0 > y - r) { c.beginPath(); c.roundRect(u - hw * 2.4, y0 - hw, hw * 4.8, hw * 1.4, 2); c.fill(); }
      const xx = u + hw + (nar ? 7 : 11); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = nar ? 1.6 : 2.2; c.beginPath(); c.moveTo(xx, top); c.lineTo(xx, top + D); c.moveTo(xx - 4, top); c.lineTo(xx + 4, top); c.moveTo(xx - 4, top + D); c.lineTo(xx + 4, top + D); c.stroke(); tags.push([u, D, d, t]); });
    c.restore(); c.strokeStyle = '#2B3340'; c.lineWidth = 6; c.beginPath(); c.arc(x, y, r + 2, 0, TAU); c.stroke(); c.strokeStyle = '#9AA6B5'; c.lineWidth = 1.5; c.stroke(); tags.forEach(([u, D, d, t]) => { const s1 = mm(d); c.font = '700 ' + (nar ? 11.5 : 15) + 'px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const yy = top + D + (nar ? 11 : 16), wt = Math.max(c.measureText(s1).width, c.measureText(t).width) + 10; c.fillStyle = 'rgba(9,13,23,.84)'; c.beginPath(); c.roundRect(u - wt / 2 + 3, yy - (nar ? 7 : 9), wt, nar ? 27 : 35, 4); c.fill(); c.fillStyle = '#FFFFFF'; c.fillText(s1, u + 3, yy + 1); c.font = '600 ' + (nar ? 10.5 : 12.5) + 'px "IBM Plex Sans",sans-serif'; c.fillStyle = '#DCE4F2'; c.fillText(t, u + 3, yy + (nar ? 13 : 17)); }); c.restore();
  }

  /* ---- a lamp until morning ---- */
  const PNL = [-0.36, 0.02, 0.205], BTX = -0.02, LMX = 0.31, GWH = 2, SUN = [-1.55, 1.6, 1.75], WH = v => v.toFixed(v < 9.95 ? 1 : 0) + ' Wh';
  const tiltA = p => -Math.PI / 4 + p.tilt * Math.PI / 180;
  function drawChain(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, nar = g.w < 560, C = chainNow(S), N = C.N;
    const sc = G.scene(S, ['chain', p.lamp, p.panel].join(), K => {
      const A = window.A3_6C, T = K.T, sky = K.sky({ clouds: 0.25, haze: 0.5 });
      K.box([1.10, 0.52, 0.030], 'wood', { at: [0, 0.02, -0.015], bevel: 0.006 }); [[-0.5, -0.2], [0.5, -0.2], [0.5, 0.24], [-0.5, 0.24]].forEach(([x, y]) => K.box([0.045, 0.045, 0.70], 'wood', { at: [x, y, -0.38], bevel: 0.004 }));
      const land = K.terrain(26, 22, 120, 90, (u, v) => { const x = (u - 0.5) * 26, y = v * 22, nz = (a, b) => { const i = Math.floor(a), j = Math.floor(b), f = a - i, h = b - j, F = f * f * (3 - 2 * f), H = h * h * (3 - 2 * h), q = (m, n) => hsh(m * 1.7 + n * 31.3, 4); return (q(i, j) * (1 - F) + q(i + 1, j) * F) * (1 - H) + (q(i, j + 1) * (1 - F) + q(i + 1, j + 1) * F) * H; }; return -0.75 + (y > 5 ? 0.9 * Math.pow((y - 5) / 17, 1.3) * (0.55 + 0.9 * nz(x * 0.30 + 20, 3) + 0.35 * nz(x * 0.8 + 9, 8)) : 0) + 0.07 * nz(x * 1.3 + 40, y * 1.1 + 40) + 0.03 * nz(x * 3.7 + 90, y * 3.1 + 90); }, (u, v) => ['#5E7F3E', '#6C8E48', '#557538'][Math.floor(hsh(Math.floor(u * 300), Math.floor(v * 300)) * 3)], { at: [0, 8.6, 0], cast: false });
      const stars = K.swarm(170, 0.034, 'glow', { m: { color: '#EAF1FF' }, cast: false, seg: 8 }); for (let i = 0; i < 170; i++) stars.at(i, ((i * 0.754877) % 1 - 0.5) * 44, 30, 2.6 + 10 * ((i * 0.569840) % 1), 0.4 + 1.1 * Math.pow(hsh(i, 3), 3)); stars.done(170);
      const pn = A.solar(K, { at: [PNL[0], PNL[1], 0], rot: [0, 0, Math.PI / 2], w: 0.25, h: 0.20, z: PNL[2] });
      // a battery with a window: one grain inside for every 2 Wh it holds
      const bt = K.group({ at: [BTX, 0, 0] }); K.box([0.150, 0.095, 0.020], 'plastic', { in: bt, at: [0, 0, 0.010], m: { color: '#2B3444' }, bevel: 0.004 }); K.box([0.150, 0.095, 0.016], 'plastic', { in: bt, at: [0, 0, 0.128], m: { color: '#2B3444' }, bevel: 0.004 }); K.box([0.142, 0.086, 0.100], 'glass', { in: bt, at: [0, 0, 0.070], bevel: 0, order: 5, m: { opacity: 0.10, side: T.FrontSide } }); [[-0.03, '#C8412F'], [0.03, '#20262F']].forEach(([x, c]) => K.cyl(0.007, 0.012, 'plastic', { in: bt, at: [x, 0.01, 0.134], m: { color: c } }));
      const m = A.meter(K, 'IN BATTERY', { at: [-0.165, -0.165, 0], rot: [0, 0, 0.12], w: 0.150, h: 0.084 }), btn = K.group({ at: [0.010, -0.195, 0] }), ck = A.meter(K, 'CLOCK', { at: [0.155, -0.155, 0], rot: [0, 0, -0.12], w: 0.135, h: 0.084 }), sw = K.group({ at: [LMX, 0.0, 0] });
      K.cyl(0.022, 0.009, 'plastic', { in: btn, m: { color: '#2B3444' } }); K.cyl(0.0155, 0.009, 'gloss', { in: btn, at: [0, 0, 0.008], m: { color: '#2F9E5B' } });
      // the lantern
      K.lathe([[0, 0], [0.060, 0], [0.062, 0.006], [0.050, 0.022], [0.020, 0.028], [0, 0.028]], 'castIron', { in: sw }); K.lathe([[0, 0.175], [0.050, 0.175], [0.054, 0.182], [0.030, 0.205], [0.010, 0.215], [0, 0.216]], 'castIron', { in: sw }); [0, 1, 2, 3].forEach(i => K.cyl(0.0028, 0.150, 'castIron', { in: sw, at: [0.046 * Math.cos(i * TAU / 4 + 0.78), 0.046 * Math.sin(i * TAU / 4 + 0.78), 0.026] })); K.lathe([[0.0400, 0.028], [0.0415, 0.028], [0.0415, 0.174], [0.0400, 0.174]], 'glass', { in: sw, order: 5, m: { opacity: 0.09 } }); K.tube([[-0.045, 0, 0.19], [-0.040, 0, 0.245], [0, 0, 0.268], [0.040, 0, 0.245], [0.045, 0, 0.19]], 0.0025, 'steel', { in: sw });
      const led = p.lamp === 'led', bulb = led ? K.box([0.020, 0.020, 0.070], 'glow', { in: sw, at: [0, 0, 0.092], bevel: 0.006, m: { color: '#4A4A44' } }) : K.sphere(0.022, 'glow', { in: sw, at: [0, 0, 0.100], m: { color: '#4A4438' } }), hot = led ? '#FFF6E0' : '#FFC46A', gl = K.glow(hot, 0.75, { in: sw, at: [0, -0.03, 0.1], alpha: 0 }), lp = K.lamp(hot, 0, { in: sw, at: [0, -0.09, 0.13] });
      K.cable([[PNL[0] + 0.03, 0.05, PNL[2] - 0.02], [PNL[0] + 0.10, 0.08, 0.05], [BTX - 0.12, 0.06, 0.004], [BTX - 0.03, 0.012, 0.142]], '#2A2F38', { r: 0.0024 }); K.cable([[BTX + 0.03, 0.012, 0.142], [BTX + 0.10, 0.06, 0.05], [LMX - 0.12, 0.05, 0.004], [LMX - 0.045, 0.01, 0.012]], '#2A2F38', { r: 0.0024 });
      // something looks over the table once the lamp is out: a fox, seen mostly by its eyes
      const fx = K.group({ at: [0.165, 0.335, 0.040] }), fur = { color: '#8A4A22', roughness: 0.9 }, hd = K.sphere(0.042, 'matt', { in: fx, m: fur }); hd.scale.set(1, 0.9, 0.85); K.cyl(0.020, 0.040, 'matt', { in: fx, at: [0, -0.028, -0.010], dir: [0, -1, -0.12], r2: 0.008, m: { color: '#E9DCC8', roughness: 0.9 } }); K.sphere(0.0075, 'gloss', { in: fx, at: [0, -0.071, -0.012], m: { color: '#14100E' } }); [-1, 1].forEach(q => K.lathe([[0, 0], [0.017, 0], [0.0005, 0.045]], 'matt', { in: fx, at: [q * 0.026, 0.004, 0.024], rot: [0, q * 0.25, 0], m: fur })); [-1, 1].forEach(q => { K.sphere(0.0082, 'glow', { in: fx, at: [q * 0.018, -0.034, 0.010], m: { color: '#E6FF8A' }, cast: false }); K.glow('#D8FF7A', 0.06, { in: fx, at: [q * 0.018, -0.045, 0.010], alpha: 0.5 }); }); { const nk = K.sphere(0.050, 'matt', { in: fx, at: [0, 0.045, -0.062], m: fur }); nk.scale.set(1.05, 1.1, 1.5); const ch = K.sphere(0.030, 'matt', { in: fx, at: [0, 0.004, -0.052], m: { color: '#E9DCC8', roughness: 0.9 } }); ch.scale.set(1, 0.7, 1.4); [-1, 1].forEach(q => { const pw = K.sphere(0.013, 'matt', { in: fx, at: [q * 0.030, -0.062, -0.030], m: { color: '#2B1A12', roughness: 0.9 } }); pw.scale.set(1, 1.5, 0.8); }); } const fl2 = K.lamp('#9FB4E8', 0.05, { in: fx, at: [0.05, -0.16, 0.12] }), fox = [fx];
      const sun = K.group(); K.sphere(0.11, 'glow', { in: sun, m: { color: '#FFF3C4' }, cast: false }); const halo = K.glow('#FFC65A', 1.2, { in: sun, alpha: 0.6 });
      const gr = K.swarm(140, 0.0062, 'glow', { m: { color: '#FFD54A' }, cast: false, seg: 10, order: 4 }), dk = darts(K, 70), ray = K.swarm(60, 0.0062, 'glow', { m: { color: '#FFF3A6' }, cast: false, seg: 10, order: 6 });
      return s => {
        const q = s.p, c = chainNow(s), n = c.N, day = !c.night, dawn = clamp((c.nH - 9) / 1, 0, 1), el = day ? 62 - 46 * Math.pow(2 * c.f - 1, 2) : c.nH > 8 ? -30 + 31.5 * clamp((c.nH - 8) / 2, 0, 1) : -6 - 24 * clamp(c.nH / 1.2, 0, 1); sky.sun(el, day ? 215 : c.nH > 9 ? 12 : 250); const br = day ? 1 : 0.35 * dawn, last = n.lasts - c.nH, fl = c.lit && last < 0.9 && n.lasts < SOLAR.night ? clamp(0.25 + 0.75 * last / 0.9, 0, 1) * (hsh(Math.floor(s.ta * 14), 2) > 0.35 ? 1 : 0.25) : 1, eyes = !day && !c.lit && dawn < 0.3 && c.nH - n.lasts > 0.6 ? 1 : 0; stars.visible = !day && el < -5; land.material.color.set(day ? '#FFFFFF' : '#8C9FD6').lerp(new T.Color('#FFFFFF'), day ? 0 : dawn * 0.6); fox.forEach(e => { e.visible = eyes > 0; }); void fl2; K.sc.scene.environmentIntensity = 0.10 + 0.52 * br; K.sc.sun.intensity = 0.10 + 2.6 * br * (q.G / 1000 * 0.6 + 0.4);
        sun.position.set(SUN[0], SUN[1], SUN[2]); sun.visible = day; halo.material.opacity = 0.25 + 0.5 * q.G / 1000; pn.tilt(tiltA(q)); m.show(c.now.toFixed(1), 'Wh', c.night ? '#FFB27A' : '#7CF0B0', ''); ck.show(day ? c.sunH.toFixed(1) : c.nH.toFixed(1), 'h', day ? '#FFD36B' : '#8FD0FF', day ? 'of sun' : 'of night');
        bulb.material.color.set(c.lit ? hot : '#4A4A44'); gl.material.opacity = c.lit ? 0.85 * fl : 0; lp.intensity = c.lit ? 0.55 * fl : 0;
        // sunlight: as many grains reach the panel as the tilt lets through; the rest pass by
        const a = tiltA(q), hit = Math.max(0, Math.cos(q.tilt * Math.PI / 180)), nr = day && s.ts > 0 ? Math.round(12 + 40 * q.G / 1000) : 0; for (let i = 0; i < nr; i++) { const u = (hsh(i, 1) + s.ta * 0.38) % 1, w = (hsh(i, 2) - 0.5) * 0.20, y0 = PNL[1] + (hsh(i, 3) - 0.5) * 0.22, on = Math.abs(w) < 0.10 * hit, end = on ? 1 : 1.35, d = 0.75 * (1 - u * end); ray.at(i, PNL[0] + w * 0.7071 - 0.7071 * d, y0, PNL[2] + w * 0.7071 + 0.7071 * d + 0.012, on || PNL[2] + w * 0.7071 + 0.7071 * d > 0.01 ? 0.85 : 0); } ray.done(nr); void a;
        let k = 0; const nb = Math.round(c.now / GWH); for (let i = 0; i < Math.min(60, nb); i++) { const L1 = i % 8, L2 = Math.floor(i / 8) % 2, L3 = Math.floor(i / 16); gr.at(k++, BTX - 0.056 + L1 * 0.016, -0.018 + L2 * 0.030, 0.030 + L3 * 0.020, 1); }
        const P1 = [[PNL[0] + 0.03, 0.05, PNL[2] - 0.02], [PNL[0] + 0.10, 0.08, 0.055], [BTX - 0.12, 0.06, 0.012], [BTX - 0.03, 0.012, 0.146]], P2 = [[BTX + 0.03, 0.012, 0.146], [BTX + 0.10, 0.06, 0.055], [LMX - 0.12, 0.05, 0.012], [LMX - 0.045, 0.01, 0.018]]; const m1 = day && s.ts > 0 ? Math.round(14 * n.made / 63) : 0, m2 = c.lit ? Math.round(clamp(n.draw * 0.6, 3, 14)) : 0; for (let i = 0; i < m1; i++) { const v = along3(P1, (i / m1 + s.ta * 0.35) % 1); gr.at(k++, v[0], v[1], v[2] + 0.004, 0.8); } for (let i = 0; i < m2; i++) { const v = along3(P2, (i / m2 + s.ta * 0.35) % 1); gr.at(k++, v[0], v[1], v[2] + 0.004, 0.8); } gr.done(k);
        let j = 0; const put = (x, y, z, cnt, h, seed) => { for (let i = 0; i < cnt; i++) { const u = (hsh(i, seed) + s.ta * 0.4) % 1; dk.at(j++, x + 0.07 * (hsh(i, seed + 1) - 0.5), y, z + h * u, 1.5 * Math.min(1, 5 * u, 3 * (1 - u))); } }; if (day && s.ts > 0) { put(PNL[0], PNL[1] - 0.02, PNL[2] + 0.03, Math.round(20 * n.warm.panel / 240), 0.16, 5); put(BTX, -0.02, 0.14, Math.round(clamp(n.warm.batt / 2, 1, 6)), 0.10, 7); } if (c.lit) put(LMX, -0.02, 0.215, Math.round(clamp(n.draw * 0.7, 3, 24)), 0.15, 9); dk.done(j);
        s._tl = [PNL[0] + 0.115 * Math.cos(a), PNL[1] - 0.08, PNL[2] - 0.115 * Math.sin(a)];
      };
    }, { focus: [0, 0, 0.05], radius: 1.1, env: 0.5, rim: 0.15, frame: [[-0.56, -0.19, -0.05], [0.50, 0.05, 0.62]], frameN: [[-0.50, -0.18, -0.14], [0.42, 0.05, 0.72]], view: { theta: -Math.PI / 2, phi: 0.20 } });
    { const c = S.cam, t0 = -Math.PI / 2, d = Math.atan2(Math.sin(c.theta - t0), Math.cos(c.theta - t0)); c.theta = t0 + clamp(d, -0.7, 0.7); c.phi = clamp(c.phi, 0.05, 0.7); }
    G.draw(g, S, sc, { bg: BG }); if (!sc) return; if (S.ts <= DAYT) G.handle(g, S, S._tl, 'tilt', { r: 14 }); const go = release(g, S, [0.010, -0.195, 0.018], 'tap: start the day', { side: 'b', r: 12 });
    const lost = N.warm;
    G.labels(g, S, [go, { at: [PNL[0], PNL[1] - 0.1, PNL[2] - 0.04], text: 'panel', sub: nar ? null : S.ts > 0 ? 'light became electricity: ' + WH(C.made) : 'turns ' + (PANELS[p.panel].eta * 100).toFixed(0) + ' % of the light into electricity', side: 'b' }, S.ts <= 0 && { at: S._tl, text: 'pull: tilt the panel', side: 't', r: 14, colour: '#FFE0A0' }, { at: [BTX, -0.048, 0.10], text: nar ? 'battery ' + WH(C.now) : 'battery', sub: nar ? null : S.ts <= 0 ? 'empty; keeps ' + (BATTS[p.batt].eta * 100).toFixed(0) + ' % of what goes in' : C.now < 0.05 ? 'empty' : 'stored as chemical energy', side: 't', r: 40 }, { at: [LMX, -0.05, 0.05], text: LAMPS[p.lamp].name.split(' (')[0], sub: nar ? null : C.night ? (C.lit ? 'light ' + WH(C.light) + ', warmth ' + WH(C.used - C.light) : 'out') : 'waits for night', side: 'r' }]);
    const dark = C.night && !C.lit;
    K0.header(g, S.ts <= 0 ? 'Six hours of sun, then ten hours of night' : !C.night ? 'Hour ' + C.sunH.toFixed(1) + ' of sun: the battery holds ' + WH(C.now) : dark ? N.lasts < 0.05 ? 'The lamp never lit: the panel caught no sunlight' : 'The lamp went out after ' + N.lasts.toFixed(1) + ' hours of night' : C.nH >= SOLAR.night - 0.01 ? 'Sunrise, and the lamp is still lit' : 'Hour ' + C.nH.toFixed(1) + ' of night: the lamp is lit, ' + WH(C.now) + ' left',
      S.ts <= 0 ? p.G + ' W of sunlight on each square metre · tilt the panel, choose each link, then start the day' : !C.night ? 'of ' + WH(C.sun) + ' of sunlight, the panel turned ' + WH(C.made) + ' into electricity · the rest warmed the panel (white darts)' : 'of all the sunlight, ' + WH(C.light) + ' has come out as lamplight · ' + (N.sun < 0.5 ? 'none reached the panel, so the battery stayed empty' : C.now > 0.05 ? WH(C.now) + ' is still in the battery · all the rest became warmth in the panel, battery and lamp' : 'the rest is not lost: it became warmth in the panel, battery and lamp'));
  }

  /* ---- the ball and the glass ---- */
  const PZ = 1.80, BZ = PZ - BALL.L, GS = 1.5, GR = 0.0365 * GS, ballAt = x => { const th = Math.asin(clamp(x / BALL.L, -0.9, 0.9)); return [BALL.L * Math.sin(th), 0, PZ - BALL.L * Math.cos(th)]; }, GJ = 0.15, TB = [-0.16, 0, 0.16], TY = 0.50, TZ0 = 0.27, POST = 0.98;
  function drawConserve(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, nar = g.w < 560, R = runOf(S), r = ballNow(S), gap = gapOf(S), tb = R.turns[1] ? R.turns[1].t : 9;
    const sc = G.scene(S, ['ball', p.sail, p.mag].join(), K => {
      const A = window.A3_6C, T = K.T; K.lab({ w: 3.2, d: 2.0, turn: 0.35, top: 'wood', at: [0, -0.35, 0] }); const post = x => { K.box([0.10, 0.42, 0.020], 'castIron', { at: [x, 0.30, 0.010], bevel: 0.004 }); K.cyl(0.016, PZ + 0.06, 'steel', { at: [x, 0.30, 0.015] }); }; post(-POST); post(POST); K.rod([-POST - 0.06, 0.30, PZ + 0.05], [POST + 0.06, 0.30, PZ + 0.05], 0.016, 'steel'); K.box([0.05, 0.34, 0.03], 'castIron', { at: [0, 0.16, PZ + 0.05], bevel: 0.004 }); K.cyl(0.010, 0.030, 'brass', { at: [0, 0, PZ + 0.004] });
      const bl = K.group(); K.sphere(BALL.r, 'gloss', { in: bl, m: { color: '#2A2F86', roughness: 0.10 }, seg: 72 }); [[0.30, 0.16], [-0.02, 0.20], [0.13, -0.10]].forEach(([u, w]) => { const n = new T.Vector3(u, -0.92, w + 0.18).normalize(); K.cyl(0.0125, 0.0016, 'matt', { in: bl, at: [n.x * (BALL.r - 0.0008), n.y * (BALL.r - 0.0008), n.z * (BALL.r - 0.0008)], dir: [n.x, n.y, n.z], m: { color: '#0A0C18' }, seg: 28 }); }); K.cyl(0.010, 0.014, 'steel', { in: bl, at: [0, 0, BALL.r - 0.003] }); if (p.sail !== 'none') { const rr = Math.sqrt(SAIL[p.sail] / Math.PI); K.cyl(rr, 0.002, 'paper', { in: bl, at: [-0.001, 0, BALL.r + rr * 0.75], dir: [1, 0, 0], bevel: 0, m: { color: '#F2E6C4' } }); } if (p.mag !== 'off') K.cyl(0.018, 0.012, 'gloss', { in: bl, at: [0, 0, -BALL.r - 0.010], m: { color: '#C8323C' } });
      const wire = K.cyl(0.0016, 1, 'steel', { bevel: 0, seg: 10 }); if (p.mag !== 'off') { K.box([0.24, 0.10, 0.006], 'aluminium', { at: [0, 0, BZ - BALL.r - 0.030], bevel: 0.001 }); [-1, 1].forEach(q => K.box([0.014, 0.10, BZ - BALL.r - 0.033], 'wood', { at: [q * 0.10, 0, (BZ - BALL.r - 0.033) / 2], bevel: 0.002 })); }
      const st = K.group(), ped = K.box([0.10, 0.10, 1], 'wood', { in: st, at: [0, 0, 0.5], bevel: 0.0 }), gob = A.goblet(K, { floor: -0.07 }); void T; gob.scale.setScalar(GS); let th = null, tk = '';
      // three clear tubes: the same grains, in one of three places
      K.box([0.56, 0.17, 0.022], 'wood', { at: [0, TY, TZ0 - 0.011], bevel: 0.003 }); [-0.25, 0.25].forEach(x => K.box([0.020, 0.15, TZ0 - 0.022], 'wood', { at: [x, TY, (TZ0 - 0.022) / 2], bevel: 0.003 }));
      const tb3 = TB.map((x, i) => { const v = K.vessel([[0, 0.006], [0.044, 0.006], [0.046, 0.010], [0.046, 0.36]], { at: [x, TY, TZ0], t: 0.002 }); K.cyl(0.056, 0.008, 'plastic', { at: [x, TY, TZ0], m: { color: ['#7A5CC8', '#2E86D8', '#D8622E'][i] } }); return v; }); void tb3; const gr = K.swarm(110, 0.0142, 'gloss', { m: { color: '#FFFFFF', roughness: 0.35 }, seg: 18 }), tint = ['#B79CFF', '#5FB4FF', '#FF9A5C'];
      return s => {
        const q = s.p, RR = runOf(s), a = ballNow(s), b = ballAt(a.x), br = s.hit, nu = !br && RR.touch != null && s.ts > RR.touch ? RR.nudge : 0; bl.position.set(b[0], 0, b[2]); bl.rotation.y = -Math.asin(clamp(a.x / BALL.L, -0.9, 0.9)); wire.position.set(b[0], 0, b[2] + BALL.r); const dv = [-b[0], 0, PZ - b[2]], L = Math.hypot(dv[0], dv[2]); wire.quaternion.setFromUnitVectors(new K.T.Vector3(0, 0, 1), new K.T.Vector3(dv[0] / L, 0, dv[2] / L)); wire.scale.z = L - BALL.r;
        const c0 = ballAt(-q.x0), gx = c0[0] - BALL.r - GR - 0.0012, h = Math.max(0.02, c0[2] - 0.135 * GS); { const k = q.x0 + '|' + s.go; if (tk !== k) { tk = k; if (th) { th.geometry.dispose(); th.parent.remove(th); th = null; } if (!s.go) th = K.rod([c0[0] - BALL.r * 0.75, 0.03, c0[2] + BALL.r * 0.62], [-POST, 0.30, c0[2] + 0.10], 0.0022, 'paper', { seg: 8, m: { color: '#F2E6C4' } }); } } st.position.set(gx, 0, 0); ped.scale.z = h; ped.position.z = h / 2; gob.position.set(gx - nu * clamp((s.ts - (RR.touch || 0)) / 0.1, 0, 1), 0, h); gob.break(br ? (s.ts - hitT(s)) : -1);
        // a grain is 0.15 J in every run: a push adds grains, a small pull has few; the last grain in each tube is as big as what is left over
        const n = [a.PE, a.KE, a.Qa + a.Qb + a.Qp]; let k = 0; n.forEach((J, i) => { const m = Math.floor(J / GJ + 1e-6), f = Math.max(0, J / GJ - m); for (let j = 0; j <= m; j++) { const sz = j < m ? 1 : Math.cbrt(f); if (sz < 0.06) continue; const lay = Math.floor(j / 7), w = j % 7, an = w * TAU / 6 + lay * 0.52, rr = w === 6 ? 0 : 0.0288; gr.at(k, TB[i] + rr * Math.cos(an), TY + rr * Math.sin(an), TZ0 + 0.009 + 0.0142 * sz + lay * 0.0262, sz); gr.tint(k++, tint[i]); } }); if (a.Qg > 0) { const j = Math.ceil(n[2] / GJ - 1e-6), lay = Math.floor(j / 7), w = j % 7, an = w * TAU / 6 + lay * 0.52, rr = w === 6 ? 0 : 0.0288; gr.at(k, TB[2] + rr * Math.cos(an), TY + rr * Math.sin(an), TZ0 + 0.0232 + lay * 0.0262, 1); gr.tint(k++, '#DFF6FF'); } gr.done(k); s._cnt = n.concat([a.Qg]); s._ball = b; s._gx = gx;
      };
    }, { focus: [0, 0, 0.5], radius: 1.6, frame: [[-0.94, -0.18, 0.05], [0.84, 0.1, 0.92]], frameN: [[-0.99, -0.18, 0.0], [0.80, 0.1, 1.45]], view: { theta: -Math.PI / 2, phi: 0.10 } });
    G.draw(g, S, sc, { bg: '#93A6B2' }); if (!sc) return; const b = S._ball, c = S._cnt; const grab = [b[0] + BALL.r * 0.55, -0.09, b[2] - 0.02], cut = [b[0] - BALL.r * 0.75 + (-POST - (b[0] - BALL.r * 0.75)) * 0.62, 0.20, b[2] + 0.086]; let go = null; if (S.ts <= 0) { if (!S.go) G.handle(g, S, grab, 'ball', { r: nar ? 13 : 17 }); go = release(g, S, cut, p.push > 0 ? 'tap: cut and push' : 'tap: cut the thread'); }
    G.labels(g, S, [go, !S.go && { at: grab, text: 'pull: how far back?', sub: nar ? null : 'the glass follows, just touching it', side: 'r', r: 17, colour: '#FFE0A0' }]); tally(g, S, c, nar);
    const near = S.ts > tb - 0.35 && S.ts < tb + 0.45 || (S.ts > 3.5 && !S.hit && r.x + p.x0 < 0.05), d = r.x + p.x0; if (S.hit && S.ts < hitT(S) + 0.16) glassLens(g, S, -1, nar, false, 0); if (S.ts > 0.9 && near && !S.hit) glassLens(g, S, S.ts > tb ? gap : d, nar, S.ts > tb, R.touch != null && S.ts > R.touch ? R.nudge : 0);
    const back = S.ts >= tb, seenIt = returned(S);
    K0.header(g, S.ts <= 0 ? 'A 6 kg bowling ball touches the glass. Let go?' : S.hit ? 'Smash. The push gave it extra energy, so it could go further' : !back ? (r.x < 0 && S.ts > 1.6 ? 'Here it comes back' : 'Height becomes movement, and movement becomes height again') : R.touch != null ? (R.nudge < 1e-4 ? 'It only just touched the glass: too little energy to break it' : 'It bumped the glass ' + mm(R.nudge) + ' back: too little energy to break it') : gap > 0.02 ? (r.PE + r.KE < 0.01 * R.E0 ? 'At rest: all ' + R.E0.toFixed(1) + ' J is warmth now' : 'On its first return it stopped ' + mm(gap) + ' short') : 'It missed the glass by ' + (gap * 1000 < 0.05 ? 'less than 0.1 mm' : mm(gap)),
      S.ts <= 0 ? (p.push > 0 ? 'a thread holds it back; as it is cut the ball gets a push of ' + p.push.toFixed(1) + ' m/s' : 'a thread holds it back; cut it and it is only let go, with no push') + (nar ? '' : ' · each grain is ' + GJ + ' J of energy') : !seenIt ? 'watch the grains move from tube to tube' : 'it always adds up to ' + R.E0.toFixed(2) + ' J · each swing leaves a little more warmth in ' + (p.mag !== 'off' ? 'the metal plate and the air' : 'the air') + (S.hit ? ' · breaking the glass took ' + r.Qg.toFixed(2) + ' J' : ''));
  }
  /* the energy account above the tubes, in the tubes' own colours */
  function tally(g, S, n, nar) {
    if (g.labels === false) return; const c = g.ctx, q = window.GL3.at(S, [0.86, 0, 0.5]), names = ['height', 'movement', 'warmth'].concat(S.hit ? ['broken glass'] : [], returned(S) ? ['together'] : []), nr = names.length; if (!q.ok) return; const fs = nar ? 11.5 : 13.5, h = fs + 8, w = nar ? 146 : 168, x = g.w - w - (nar ? 6 : 14), y0 = nar ? 62 : 70; c.save(); c.textBaseline = 'middle'; c.fillStyle = 'rgba(9,13,23,.88)'; c.beginPath(); c.roundRect(x, y0, w, nr * h, 6); c.fill();
    const tot = +(n[0] + n[1] + n[2] + n[3]).toFixed(2), a0 = +n[0].toFixed(2), a2 = +n[2].toFixed(2), a3 = +n[3].toFixed(2), val = { height: a0, movement: Math.max(0, tot - a0 - a2 - a3), warmth: a2, 'broken glass': a3, together: tot }, col = { height: '#B79CFF', movement: '#5FB4FF', warmth: '#FF9A5C', 'broken glass': '#DFF6FF' };
    names.forEach((t, i) => { const y = y0 + h * (i + 0.5), v = val[t], end = t === 'together'; c.font = (end ? '700 ' : '600 ') + fs + 'px "IBM Plex Sans",sans-serif'; if (!end) { c.fillStyle = col[t]; c.beginPath(); c.arc(x + 11, y, 4, 0, TAU); c.fill(); } else { c.strokeStyle = 'rgba(231,237,251,.4)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 8, y0 + i * h); c.lineTo(x + w - 8, y0 + i * h); c.stroke(); } c.fillStyle = '#E7EDFB'; c.textAlign = 'left'; c.fillText(t, x + (end ? 8 : 20), y); c.textAlign = 'right'; c.fillText(v.toFixed(2) + ' J', x + w - 8, y); }); c.restore();
  }
  /* the last centimetres, magnified: the ball's edge against the glass's */
  function glassLens(g, S, d, nar, past, nudge) {
    const c = g.ctx, r = nar ? 50 : 84, q = window.GL3.at(S, [S._gx + GR, 0, S._ball[2]]), x = clamp(q.x - r * 0.2, r + 8, g.w - r - 8), y = clamp(q.y - r - (nar ? 60 : 90), 66 + r, g.h - r - 30), k = (nar ? 3 : 5) * (1 + 3 * Math.exp(-Math.max(0, d) * 1000 / 4)), x0 = x - r * 0.35; c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#DDE6EA'; c.fill(); c.save(); c.clip();
    const smash = d < -0.5, dd = smash ? Math.max(0, rowT(runOf(S).rows, S.ts).x + S.p.x0) : Math.max(0, d), e = x0 + (smash ? r * 0.42 : 0) + dd * 1000 * k, R0 = BALL.r * 1000 * k * (smash ? 0.45 : 1);
    if (!smash) { const wl = y - r * 0.35; c.fillStyle = 'rgba(240,126,26,.90)'; c.beginPath(); c.moveTo(x - r, wl); c.lineTo(x0 + 1 - 24 * Math.pow((wl - y) / r, 2), wl); c.quadraticCurveTo(x0 + 6, y + r * 0.1, x0 - 24, y + r); c.lineTo(x - r, y + r); c.fill(); c.strokeStyle = '#5E93A8'; c.lineWidth = 4; c.beginPath(); c.moveTo(x0 - 24, y - r); c.quadraticCurveTo(x0 + 24, y, x0 - 24, y + r); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x0 - 28, y - r); c.quadraticCurveTo(x0 + 19, y, x0 - 28, y + r); c.stroke(); }
    { const gr = c.createRadialGradient(e + r * 0.75, y - r * 0.55, r * 0.05, e + R0, y, R0); gr.addColorStop(0, '#8D97F2'); gr.addColorStop(Math.min(0.9, r * 0.9 / R0), '#3A41B4'); gr.addColorStop(1, '#1B2068'); c.fillStyle = gr; c.beginPath(); c.arc(e + R0, y, R0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(e + r * 0.62, y - r * 0.5, r * 0.10, r * 0.22, 0.5, 0, TAU); c.fill(); }
    if (smash) { const u = clamp((S.ts - hitT(S)) / 0.16, 0, 1), b = 0.35 + 0.9 * u; for (let i = 0; i < 26; i++) { const a = hsh(i, 21) * TAU, q = r * b * Math.sqrt(hsh(i, 22)), X = e - r * 0.15 + q * Math.cos(a) * 1.1 - r * 0.25 * u, Y = y + q * Math.sin(a) + r * 0.5 * u * u; c.fillStyle = '#F07E1A'; c.beginPath(); c.arc(X, Y, (nar ? 1.6 : 2.8) * (0.7 + 1.3 * hsh(i, 23)), 0, TAU); c.fill(); } for (let i = 0; i < 40; i++) { const a = hsh(i, 1) * TAU, q = r * b * (0.15 + 0.85 * hsh(i, 2)), X = e - r * 0.12 + q * Math.cos(a) - r * 0.2 * u, Y = y + q * Math.sin(a), z = (nar ? 5.5 : 10) * (0.6 + hsh(i, 7)), t = hsh(i, 8) * 6 + u * 5; c.fillStyle = 'rgba(214,240,250,.88)'; c.strokeStyle = '#3F7C94'; c.lineWidth = 1.2; c.beginPath(); for (let m = 0; m < 3; m++) c.lineTo(X + z * Math.cos(t + m * 2.1 + hsh(i, m)), Y + z * Math.sin(t + m * 2.1)); c.closePath(); c.fill(); c.stroke(); } }
    c.restore();
    c.strokeStyle = '#2B3340'; c.lineWidth = 7; c.beginPath(); c.arc(x, y, r + 2, 0, TAU); c.stroke(); c.strokeStyle = '#9AA6B5'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#1D2530'; c.font = '700 ' + (nar ? 13 : 17) + 'px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const cap = d < -0.5 ? 'smash!' : nudge ? (nudge < 1e-4 ? 'just touching' : 'pushed ' + mm(nudge)) : (past ? 'closest: ' : '') + (d * 1000 < 9.95 ? Math.max(0, d * 1000).toFixed(1) : (d * 1000).toFixed(0)) + ' mm', w = c.measureText(cap).width + 14; c.fillStyle = 'rgba(9,13,23,.86)'; c.beginPath(); c.roundRect(x - w / 2, y + r - 8, w, nar ? 20 : 24, 5); c.fill(); c.fillStyle = '#FFFFFF'; c.fillText(cap, x, y + r - 8 + (nar ? 10.5 : 12.5)); c.restore();
  }

  /* ---- where does it go at home? ---- */
  const WR = 0.33, WZ = 0.40, DR = 0.080, RL = 0.10, RX = -(WR + 0.017 + RL), LVR = [0.52, -0.02, 0.52], ir = S => S.p.view === 'ir';
  const SQ = ['', 'very gently', 'gently', 'firmly', 'more firmly', 'hard', 'very hard'];
  function drawEveryday(S, g) { ({ bike: drawBike, kettle: drawKettle, phone: drawPhone })[S.p.device](S, g); }
  function drawBike(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, nar = g.w < 560, R = runOf(S), r = rowT(R.rows, S.ts), endB = S.ts >= R.t - 1e-6, B = BRAKES[p.brake];
    const sc = G.scene(S, ['bike', p.brake].join(), K => {
      const A = window.A3_6C, T = K.T; K.lab({ w: 1.7, d: 0.8, top: 'slate' }); const w = K.group({ at: [0, 0, WZ] }), tor = (r0, r1, m, o) => K.mesh(new T.TorusGeometry(r0, r1, 18, 96).rotateX(Math.PI / 2), m, Object.assign({ in: w }, o)); tor(WR, 0.017, 'rubber', { m: { color: '#1A1D22' } }); const rim = tor(WR - 0.022, 0.0095, 'aluminium'); K.cyl(0.016, 0.075, 'aluminium', { in: w, at: [0, 0.0375, 0], dir: [0, -1, 0] });
      for (let i = 0; i < 32; i++) { const a = i * TAU / 32, b = a + (i % 2 ? 0.55 : -0.55), y = i % 4 < 2 ? 0.026 : -0.026; K.rod([0.016 * Math.sin(b), y, 0.016 * Math.cos(b)], [(WR - 0.026) * Math.sin(a), 0, (WR - 0.026) * Math.cos(a)], 0.00095, 'steel', { in: w, seg: 6 }); }
      const disc = K.group({ in: w }); let rot = null; if (p.brake === 'disc') { const s = new T.Shape(); s.absarc(0, 0, DR, 0, TAU); const h0 = new T.Path(); h0.absarc(0, 0, DR - 0.022, 0, TAU, true); s.holes.push(h0); for (let i = 0; i < 18; i++) { const h = new T.Path(), a = i * TAU / 18; h.absarc((DR - 0.011 + (i % 2 ? 0.004 : -0.004)) * Math.cos(a), (DR - 0.011 + (i % 2 ? 0.004 : -0.004)) * Math.sin(a), 0.0034, 0, TAU, true); s.holes.push(h); } rot = K.mesh(new T.ExtrudeGeometry(s, { depth: 0.002, bevelEnabled: false }).rotateX(Math.PI / 2), 'steel', { in: disc, at: [0, -0.030, 0] }); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; K.rod([0.014 * Math.cos(a), -0.031, 0.014 * Math.sin(a)], [(DR - 0.020) * Math.cos(a + 0.4), -0.031, (DR - 0.020) * Math.sin(a + 0.4)], 0.0032, 'steel', { in: disc, seg: 8 }); } }
      const val = K.rod([0, 0, WR - 0.028], [0, 0, WR - 0.066], 0.0022, 'brass', { in: w }); void val; [-1, 1].forEach(q => { K.rod([-0.17, q * 0.075, 0.012], [0, q * 0.052, WZ], 0.0075, 'steel'); K.rod([0.17, q * 0.075, 0.012], [0, q * 0.052, WZ], 0.0075, 'steel'); }); K.box([0.44, 0.022, 0.018], 'castIron', { at: [0, -0.080, 0.009], bevel: 0.004 }); K.box([0.44, 0.022, 0.018], 'castIron', { at: [0, 0.080, 0.009], bevel: 0.004 });
      // the heavy roller that stands in for the rider: the tyre turns it, and it turns the tyre
      const ro = K.group({ at: [RX, 0, WZ] }); K.cyl(RL, 0.15, 'steel', { in: ro, at: [0, 0.075, 0], dir: [0, -1, 0], seg: 72 }); [0, 1, 2, 3].forEach(i => K.cyl(0.013, 0.002, 'castIron', { in: ro, at: [0.060 * Math.cos(i * TAU / 4), -0.075, 0.060 * Math.sin(i * TAU / 4)], dir: [0, -1, 0] })); K.box([0.050, 0.0022, 0.012], 'plastic', { in: ro, at: [0.050, -0.0762, 0], m: { color: '#E8A33D' }, bevel: 0 }); K.cyl(0.018, 0.21, 'castIron', { in: ro, at: [0, 0.105, 0], dir: [0, -1, 0] }); [-1, 1].forEach(q => { K.box([0.055, 0.020, WZ + 0.02], 'castIron', { at: [RX, q * 0.098, (WZ + 0.02) / 2], bevel: 0.004 }); }); K.box([0.16, 0.26, 0.014], 'castIron', { at: [RX, 0, 0.007], bevel: 0.003 });
      // the caliper, at the disc or at the rim, and its cable to a lever on a bar
      const at = p.brake === 'disc' ? [DR * 0.80, -0.030, WZ + DR * 0.60] : [0.0, 0, WZ + WR - 0.02], cal = K.group({ at }); if (p.brake === 'disc') { K.box([0.040, 0.030, 0.052], 'plastic', { in: cal, m: { color: '#20262F' }, bevel: 0.006 }); K.rod([0, 0.0, 0], [-0.045, -0.018, 0.10], 0.006, 'steel', { in: cal }); } else { [-1, 1].forEach(q => { K.box([0.055, 0.010, 0.014], 'rubber', { in: cal, at: [0, q * 0.020, 0], bevel: 0.002, m: { color: '#5A2320' } }); K.box([0.018, 0.010, 0.060], 'aluminium', { in: cal, at: [0, q * 0.032, 0.020], bevel: 0.003 }); }); K.box([0.020, 0.075, 0.012], 'aluminium', { in: cal, at: [0, 0, 0.052], bevel: 0.003 }); }
      K.box([0.10, 0.10, 0.012], 'castIron', { at: [LVR[0] - 0.02, 0.04, 0.006], bevel: 0.003 }); K.cyl(0.009, LVR[2] - 0.02, 'steel', { at: [LVR[0] - 0.02, 0.04, 0.010] }); K.rod([LVR[0] - 0.09, 0.04, LVR[2]], [LVR[0] + 0.10, 0.04, LVR[2]], 0.011, 'steel'); K.rod([LVR[0] + 0.0, 0.04, LVR[2]], [LVR[0] + 0.105, 0.04, LVR[2]], 0.016, 'rubber'); K.box([0.028, 0.030, 0.030], 'plastic', { at: [LVR[0] - 0.035, 0.022, LVR[2]], m: { color: '#20262F' }, bevel: 0.004 }); const lv = K.group({ at: [LVR[0] - 0.035, 0.0, LVR[2]] }); K.tube([[0, 0, 0], [0.030, -0.020, 0], [0.080, -0.028, 0], [0.135, -0.022, 0]], 0.0050, 'aluminium', { in: lv }); K.cable([[LVR[0] - 0.05, 0.02, LVR[2]], [LVR[0] - 0.16, -0.02, LVR[2] + 0.05], [at[0] + 0.12, at[1] - 0.03, at[2] + 0.10], [at[0], at[1] - 0.02, at[2] + 0.03]], '#1C2026', { r: 0.0028 });
      const m1 = A.meter(K, p.brake === 'disc' ? 'BRAKE DISC' : 'WHEEL RIM', { at: [-0.30, -0.21, 0], rot: [0, 0, 0.16], w: 0.20, h: 0.115 }), m2 = A.meter(K, 'SPEED', { at: [0.32, -0.21, 0], rot: [0, 0, -0.12], w: 0.19, h: 0.115 }), dk = darts(K, 40);
      return s => {
        const q = s.p, RR = runOf(s), a = rowT(RR.rows, s.ts), b = BRAKES[q.brake], Tb = 20 + a.Qb * b.share / (b.m * b.c), on = s.ts > 0 && a.v > 0.01; const roll = Math.min(s.ta, 1e4) - s.tg; const x = (a.x || 0) + q.bv * 0.21 * roll; w.rotation.y = x / WR; ro.rotation.y = -x / RL; const fin = s.ts >= RR.t - 1e-6; lv.rotation.z = on ? 0.22 * (0.4 + q.decel / 6 * 0.6) : 0; if (rot) { rot.userData.temp = Tb; rot.material.emissive && rot.material.emissive.set('#FF4A12'); rot.material.emissiveIntensity = 0; } rim.userData.temp = q.brake === 'rim' ? Tb : 20.5; m1.show(fin ? Tb.toFixed(1) : '?', fin ? '°C' : '', '#FFB27A', fin ? 'up ' + (Tb - 20).toFixed(1) : ''); m2.show(a.v.toFixed(1), 'm/s', '#7CF0B0', '');
        let j = 0; if (fin) for (let i = 0; i < 18; i++) { const u = (hsh(i, 5) + s.ta * 0.5) % 1; dk.at(j++, at[0] + 0.07 * (hsh(i, 6) - 0.5), at[1] - 0.03, at[2] + 0.04 + 0.16 * u, 1.4 * Math.min(1, 5 * u, 3 * (1 - u))); } dk.done(j); dk.visible = !ir(s); s._lv = [LVR[0] + 0.095 - (on ? 0.004 : 0), -0.028, LVR[2]];
      };
    }, { focus: [0, 0, 0.3], radius: 0.9, frame: [[-0.60, -0.22, 0], [0.66, 0.05, 0.75]], frameN: [[-0.58, -0.22, -0.02], [0.68, 0.05, 0.80]], view: { theta: -Math.PI / 2 + 0.16, phi: 0.16 } });
    G.draw(g, S, sc, { bg: ir(S) ? '#0B0524' : BG, ir: ir(S) ? { lo: 19, hi: p.brake === 'disc' ? 80 : 35, room: 20 } : null }); if (!sc) return; G.handle(g, S, S._lv, 'lever', { r: 15 }); const go = release(g, S, [LVR[0] - 0.09, 0.03, LVR[2]], 'tap: brake now');
    G.labels(g, S, [go, !nar && S.ts <= 0 && { at: [RX, -0.08, WZ + 0.06], text: 'heavy roller', sub: 'as hard to stop as ' + p.bm + ' kg', side: 't', r: 14 }, { at: S._lv, text: 'squeeze: ' + SQ[p.decel], side: nar ? 't' : 'r', r: 15, colour: '#FFE0A0' }, !nar && { at: p.brake === 'disc' ? [DR * 0.5, -0.04, WZ - DR * 0.8] : [WR * 0.7, 0, WZ + WR * 0.7], text: B.name.replace(/[()]/g, '').replace('disc a', 'disc: a').replace('rim a', 'rim: a'), side: 'r' }]);
    const end = S.ts >= R.t - 1e-6; K0.header(g, S.ts <= 0 ? 'A wheel carries the movement of rider and bicycle, ' + p.bv.toFixed(0) + ' m/s' : !end ? 'Braking: ' + r.v.toFixed(1) + ' m/s left' : 'Stopped. The ' + (p.brake === 'disc' ? 'disc' : 'rim') + ' is ' + R.dT.toFixed(0) + ' °C warmer',
      end ? Math.round(100 * R.Qb / R.KE0) + ' % of the movement became warmth in the brake · the rest warmed the air and the tyre: none of it disappeared' + (ir(S) ? '' : ' · look with the thermal camera') : 'the heavy roller is as hard to stop as ' + p.bm + ' kg of rider and bicycle');
  }
  const KR = 0.075, KH = 0.20, kLevel = V => 0.028 + V * 1e-3 / (Math.PI * KR * KR);
  function drawKettle(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, nar = g.w < 560, R = runOf(S), r = rowT(R.rows, S.ts), end = S.ts >= R.t - 1e-6;
    const sc = G.scene(S, 'kettle' + p.lid, K => {
      const A = window.A3_6C, T = K.T; K.lab({ w: 1.3, d: 0.75, top: 'wood' }); K.lathe([[0, 0], [0.090, 0], [0.092, 0.004], [0.084, 0.018], [0, 0.018]], 'plastic', { m: { color: '#20262F' } }); const bd = K.group({ at: [0, 0, 0.018] }); K.lathe([[0, 0], [KR + 0.004, 0], [KR + 0.005, 0.006], [KR + 0.003, 0.022], [KR, 0.024], [0, 0.024]], 'steel', { in: bd }); const v = K.vessel([[0, 0.006], [KR * 0.98, 0.006], [KR, 0.012], [KR, KH * 0.8], [KR * 0.93, KH]], { in: bd, at: [0, 0, 0.022], t: 0.0022 });
      K.lathe([[KR * 0.93, 0], [KR * 0.97, 0], [KR * 0.97, 0.014], [KR * 0.93, 0.014]], 'steel', { in: bd, at: [0, 0, 0.022 + KH] }); if (p.lid) K.lathe([[0, 0], [KR * 0.96, 0], [KR * 0.90, 0.012], [0.016, 0.018], [0.016, 0.032], [0.012, 0.036], [0, 0.036]], 'plastic', { in: bd, at: [0, 0, 0.036 + KH], m: { color: '#20262F' } }); K.tube([[KR * 0.95, 0, 0.022 + KH * 0.96], [KR + 0.050, 0, 0.022 + KH * 0.98], [KR + 0.066, 0, KH * 0.60], [KR + 0.040, 0, 0.040], [KR, 0, 0.018]], 0.011, 'plastic', { in: bd, m: { color: '#20262F' }, steps: 60 }); K.extrude([[0, 0], [0, 0.052], [-0.036, 0.052], [-0.033, 0.043]], 0.026, 'steel', { in: bd, at: [-KR * 0.93, 0.013, KH - 0.022], rot: [Math.PI / 2, 0, 0], bevel: 0.002 });
      const el = K.tube(Array.from({ length: 40 }, (_, i) => [0.045 * Math.cos(i / 40 * TAU * 0.93), 0.045 * Math.sin(i / 40 * TAU * 0.93), 0.036]), 0.0042, 'steel', { in: bd, steps: 90, m: { emissive: '#FF3B0A', emissiveIntensity: 0 } }), bub = K.swarm(110, 0.0022, 'glass', { in: bd, m: { opacity: 0.55 }, order: 5, seg: 10 }), st = K.puffs(26, { at: [0, 0, KH + 0.06], spread: 0.028, rise: 0.22, size: 0.05, alpha: 0.30 });
      const th = window.A3_6C.thermo(K, { at: [-0.215, 0], tip: 0.03, z0: 0.06, len: 0.24, lo: 0, hi: 110, big: 20, small: 5, w: 0.048, r: 0.0042 }), m = A.meter(K, 'FROM THE PLUG', { at: [0.23, -0.06, 0], rot: [0, 0, -0.2], w: 0.145, h: 0.090 }); K.cable([[0.09, 0.02, 0.008], [0.16, 0.10, 0.004], [0.30, 0.16, 0.004], [0.42, 0.30, 0.004]], '#1C2026', { r: 0.0035 }); K.box([0.055, 0.08, 0.012], 'castIron', { at: [-0.215, 0.03, 0.006], bevel: 0.003 }); K.cyl(0.0045, 0.22, 'chrome', { at: [-0.215, 0.030, 0.01] }); K.tube([[-0.208, 0.0, 0.055], [-0.18, 0.01, 0.035], [-0.12, 0.02, 0.06], [-0.079, 0.01, 0.09]], 0.0016, 'rubber', { m: { color: '#1C2026' } }); void T;
      return s => { const q = s.p, a = rowT(runOf(s).rows, s.ts), on = s.ts > 0 && s.ts < runOf(s).t; v.fill(kLevel(q.kV), '#8CC4E4', 0.36); v.liquid.userData.temp = a.T; bd.userData.temp = 20 + (a.T - 20) * 0.7; el.material.emissiveIntensity = on ? 0.9 : 0; th.read(a.T); m.show((a.Ein / 1000).toFixed(0), 'kJ', on ? '#FFB27A' : '#7CF0B0', on ? 'on' : 'off'); const nb = on ? Math.round(110 * clamp((a.T - 40) / 60, 0.05, 1)) : 0, top = kLevel(q.kV); for (let i = 0; i < nb; i++) { const u = (hsh(i, 1) + s.ta * (0.6 + 0.5 * hsh(i, 2))) % 1, an = 6.28 * hsh(i, 3); bub.at(i, 0.055 * hsh(i, 4) * Math.cos(an), 0.055 * hsh(i, 4) * Math.sin(an), 0.060 + (top - 0.045) * u, (0.5 + 1.6 * clamp((a.T - 70) / 30, 0, 1)) * (0.6 + u)); } bub.done(nb); st.emit = (q.lid ? 0.25 : 1) * clamp((a.T - 55) / 45, 0, 1); st.step(s.ta); };
    }, { focus: [0, 0, 0.12], radius: 0.5, frame: [[-0.27, -0.09, 0], [0.31, 0.05, 0.36]], frameN: [[-0.25, -0.09, -0.02], [0.30, 0.05, 0.42]], view: { theta: -Math.PI / 2, phi: 0.20 } });
    G.draw(g, S, sc, { bg: ir(S) ? '#0B0524' : BG, ir: ir(S) ? { lo: 19, hi: 100, room: 20 } : null }); if (!sc) return; const lh = [KR * 0.80, -KR * 0.66, 0.040 + kLevel(p.kV)]; G.handle(g, S, lh, 'fill', { r: 14 }); const go = release(g, S, [0.045, -0.085, 0.020], 'tap: switch on, ' + p.kP + ' W', { side: 'b' });
    G.labels(g, S, [go, { at: lh, text: p.kV.toFixed(1) + ' litre' + (p.kV > 1 ? 's' : '') + ' of water', sub: nar ? null : 'about ' + Math.round(p.kV * 4) + (Math.round(p.kV * 4) === 1 ? ' cup' : ' cups'), side: 'r', r: 15, colour: '#FFE0A0' }]);
    K0.header(g, S.ts <= 0 ? 'Fill it, switch it on. Where will the energy go?' : !end ? 'The water is at ' + r.T.toFixed(0) + ' °C after ' + S.ts.toFixed(0) + ' s' : 'Boiling after ' + R.t.toFixed(0) + ' s, for ' + (R.Ein / 1000).toFixed(0) + ' kJ from the plug',
      end ? Math.round(100 * R.eff) + ' % went into the water · ' + Math.round(100 * R.Eb / R.Ein) + ' % into the kettle itself, the rest into the room and the steam' : 'pull the water level · electricity becomes warmth' + (p.lid ? '' : ' · the lid is off'));
  }
  function drawPhone(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, nar = g.w < 560, R = runOf(S), r = rowT(R.rows, S.ts), end = S.ts >= R.t - 1e-6, Tc = end ? R.Tpk : r.Tc;
    const sc = G.scene(S, 'phone' + p.charger, K => {
      const A = window.A3_6C; K.lab({ w: 1.1, d: 0.7, top: 'wood' }); const ph = K.group({ at: [0.075, 0.01, 0.012], rot: [0.62, 0, -0.12] }); K.box([0.074, 0.152, 0.0085], 'steel', { in: ph, at: [0, 0.055, 0], bevel: 0.004, m: { color: '#3A4048' } }); const s1 = K.screen(0.068, 0.145, { in: ph, at: [0, 0.055, 0.0045], px: 420 }); K.box([0.09, 0.07, 0.008], 'aluminium', { at: [0.079, 0.045, 0.004], bevel: 0.002 }); K.box([0.05, 0.008, 0.075], 'aluminium', { at: [0.090, 0.085, 0.040], rot: [-0.62 + 0.3, 0, -0.12], bevel: 0.002 });
      K.box([0.30, 0.055, 0.032], 'plastic', { at: [-0.17, 0.02, 0.016], m: { color: '#ECEAE4' }, bevel: 0.006 }); [0, 1].forEach(i => K.cyl(0.018, 0.002, 'plastic', { at: [-0.10 - i * 0.075, 0.02, 0.0315], m: { color: '#D9D6CE' } })); const big = p.charger === 'old', c = K.box(big ? [0.058, 0.046, 0.062] : p.charger === 'std' ? [0.044, 0.038, 0.052] : [0.032, 0.030, 0.040], 'plastic', { at: [-0.10, 0.02, 0.0325 + (big ? 0.031 : p.charger === 'std' ? 0.026 : 0.020)], m: { color: big ? '#22262C' : '#F6F5F1' }, bevel: 0.006 }), m = A.meter(K, 'CHARGER CASE', { at: [-0.10, -0.085, 0], w: 0.120, h: 0.074 }), m2 = A.meter(K, 'FROM THE WALL', { at: [0.185, -0.065, 0], rot: [0, 0, -0.25], w: 0.120, h: 0.074 });
      const inn = K.group(), out = K.group(); K.cable([[-0.10, 0.0, 0.05], [-0.10, -0.022, 0.048], [-0.045, -0.030, 0.006], [0.02, -0.010, 0.004], [0.058, 0.004, 0.012]], '#F2F0EA', { r: 0.0018, in: inn }); K.cable([[-0.10, 0.0, 0.05], [-0.10, -0.022, 0.048], [-0.045, -0.020, 0.006], [-0.022, -0.055, 0.003], [0.022, -0.072, 0.0035], [0.046, -0.050, 0.004]], '#F2F0EA', { r: 0.0018, in: out }); K.box([0.008, 0.014, 0.005], 'plastic', { in: out, at: [0.050, -0.045, 0.0045], rot: [0, 0, -0.45], m: { color: '#F2F0EA' }, bevel: 0.0015 }); K.box([0.0065, 0.007, 0.0026], 'steel', { in: out, at: [0.0545, -0.036, 0.0045], rot: [0, 0, -0.45], bevel: 0.0006 }); K.cable([[-0.32, 0.02, 0.016], [-0.37, 0.05, 0.006], [-0.42, 0.18, 0.004]], '#ECEAE4', { r: 0.0035 }); const dk = darts(K, 30), gr = K.swarm(14, 0.0024, 'glow', { m: { color: '#FFD54A' }, cast: false, seg: 10, order: 6 });
      return s => { const q = s.p, RR = runOf(s), a = rowT(RR.rows, s.ts), on = s.ts > 0 && s.ts < RR.t, fin = s.ts >= RR.t; inn.visible = !!s.go; out.visible = !s.go; const ls = RR.W * (1 / CHARGERS[q.charger].eta - 1), T1 = fin ? RR.Tpk : a.Tc; c.userData.temp = T1; ph.userData.temp = 20 + (s.ts > 0 ? (T1 - 20) / Math.max(1, RR.Tpk - 20) * RR.W * 0.25 : 0); m.show(T1.toFixed(0), '°C', '#FFB27A', fin ? 'at its hottest' : ''); m2.show((a.Ein / 3600).toFixed(1), 'Wh', '#7CF0B0', '');
        s1.paint(Math.round(a.soc * 100) + '|' + on, (x, W, H) => { const gd = x.createLinearGradient(0, 0, 0, H); gd.addColorStop(0, '#14284A'); gd.addColorStop(1, '#0A1428'); x.fillStyle = gd; x.fillRect(0, 0, W, H); x.strokeStyle = '#E7EDFB'; x.lineWidth = 7; x.beginPath(); x.roundRect(W * 0.28, H * 0.34, W * 0.44, H * 0.34, 16); x.stroke(); x.fillStyle = '#5BE08A'; const h = H * 0.32 * a.soc; x.fillRect(W * 0.30, H * 0.67 - h, W * 0.40, h); x.fillStyle = '#E7EDFB'; x.fillRect(W * 0.42, H * 0.315, W * 0.16, H * 0.022); x.font = '700 ' + W * 0.17 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(Math.round(a.soc * 100) + ' %', W / 2, H * 0.80); });
        let j = 0; if (on) for (let i = 0; i < Math.round(clamp(ls * 5, 2, 28)); i++) { const u = (hsh(i, 5) + s.ta * 0.45) % 1; dk.at(j++, -0.10 + 0.05 * (hsh(i, 6) - 0.5), 0.0, 0.09 + 0.09 * u, Math.min(1, 5 * u, 3 * (1 - u))); } dk.done(j); dk.visible = !ir(s); let k = 0; if (on) for (let i = 0; i < 12; i++) { const v = along3([[-0.10, -0.022, 0.048], [-0.045, -0.030, 0.008], [0.02, -0.010, 0.006], [0.058, 0.004, 0.014]], (i / 12 + s.ta * 0.5) % 1); gr.at(k++, v[0], v[1], v[2] + 0.003, 1); } gr.done(k); };
    }, { focus: [0, 0, 0.05], radius: 0.42, frame: [[-0.225, -0.125, 0.0], [0.235, 0.04, 0.190]], frameN: [[-0.195, -0.125, -0.01], [0.245, 0.06, 0.27]], view: { theta: -Math.PI / 2, phi: 0.46 } });
    G.draw(g, S, sc, { bg: ir(S) ? '#0B0524' : BG, ir: ir(S) ? { lo: 19, hi: 65, room: 20 } : null }); if (!sc) return; const pk = [-0.10, -0.004, 0.066]; G.handle(g, S, pk, 'charger', { r: 14 }); const go = release(g, S, [0.052, -0.041, 0.010], 'tap: plug in the phone (' + R.W + ' W)', { side: 'b' });
    G.labels(g, S, [go, { at: pk, text: 'tap: another charger', sub: nar ? null : CHARGERS[p.charger].name.split(' (')[0], side: 'l', r: 34, colour: '#FFE0A0' }]);
    K0.header(g, S.ts <= 0 ? 'The phone is at 10 %. Plug it in' : !end ? 'Charging: ' + Math.round(r.soc * 100) + ' %, and the charger’s case is at ' + Tc.toFixed(0) + ' °C' : 'Charged. ' + (R.Es / 3600).toFixed(1) + ' of ' + (R.Ein / 3600).toFixed(1) + ' Wh from the wall is in the battery',
      end ? 'the other ' + ((R.Ein - R.Es) / 3600).toFixed(1) + ' Wh became warmth · the case is shown at its hottest, ' + R.Tpk.toFixed(0) + ' °C' + (ir(S) ? '' : ' · look with the thermal camera') : 'electricity becomes chemical energy in the battery');
  }
  function drawStage(S, g) { ({ forms: drawForms, kinetic: drawKinetic, potential: drawPotential, chain: drawChain, conserve: drawConserve, everyday: drawEveryday })[S.p.setup](S, g); }

  /* how far along the line a → b (two points of the scene) the pointer is */
  function along(S, e, a, b) { const G = window.GL3, p = G.at(S, a), q = G.at(S, b), dx = q.x - p.x, dy = q.y - p.y; return ((e.x - p.x) * dx + (e.y - p.y) * dy) / Math.max(1e-6, dx * dx + dy * dy); }
  function onDrag(S, e) {
    const p = S.p, st = (v, q, a, b) => +clamp(Math.round(v / q) * q, a, b).toFixed(3), G = window.GL3, tap = f => { if (e.phase === 'start') S.pull = 0; if (e.phase === 'move') S.pull += Math.abs(e.dx) + Math.abs(e.dy); if (e.phase === 'end' && S.pull < 14) f(); };
    if (e.id === 'crank') { S.held = e.phase !== 'end'; const Y = LAY(S._nar), c = G.at(S, CPIV(Y)), a = Math.atan2(e.x - c.x, c.y - e.y); if (e.phase === 'start') { S.friend = false; p.friend = false; S.a0 = a; if (p.rev) { p.rev = false; S.got = 0; S.done = false; } } if (e.phase === 'move') { const d = Math.atan2(Math.sin(a - S.a0), Math.cos(a - S.a0)); S.a0 = a; S.angle += d; if (S.n < 20) S.spin = 0.3; S.n = Math.min(20, S.n + Math.abs(d) / TAU); S.tried[p.dev] = S.n; } }
    if (e.id === 'plug' && e.phase === 'move') { const Y = LAY(S._nar); let best = p.dev, b = 1e9; MACH.forEach(d => { const a = PLUG(Y, d, S._nar), q = G.at(S, [a[0], a[1], a[2] + 0.016]), v = Math.hypot(q.x - e.x, S._nar ? q.y - e.y : 0); if (v < b) { b = v; best = d; } }); if (best !== p.dev) { p.dev = best; p.rev = false; p.friend = false; setup(S); } }
    if (e.id === 'go') tap(() => { S.go = true; S.tg = 0; const R = window.__R; if (R && !R.playing && R.nodes && R.nodes.playBtn) R.nodes.playBtn.click(); });      // a paused lab starts with the tap
    if (e.id === 'friend') tap(() => { S.friend = true; });
    if (e.id === 'clear') tap(() => { const K1 = p.setup === 'kinetic'; if (K1) S.shots = []; else S.nails = []; (K1 ? ['S', 'M'] : ['H', 'X', 'W']).forEach(k => { p['sh' + k] = 'no'; S.said[k] = null; S.found[k] = false; }); setup(S); });
    if (e.id === 'shL' || e.id === 'shB') tap(() => { p[graphNow(S).key] = e.id === 'shL' ? 'line' : 'bend'; remember(S); });
    if (e.id === 'back') tap(() => { p.rev = true; });
    if (e.id === 'speed' && e.phase === 'move') { const v = st(along(S, e, [KC[0] + KC[2] * -0.035, KC[1], 0.045], [KC[0] + KC[2] * 0.455, KC[1], 0.045]) * 3, 0.2, 0.8, 2.4); if (v !== p.v) { p.v = v; setup(S); } }
    if (e.id === 'hoist' && e.phase === 'move') { const z = NZ(0) + WB / 2, x = -0.17 + 0.085, f = along(S, e, [x, -0.02, z], [x, -0.02, z + 0.6]) * 0.6, k = p.way === 'band' ? 'x' : 'h', v = p.way === 'band' ? st(f, 0.01, 0.04, 0.20) : st(f, 0.05, 0.10, 0.50); if (v !== p[k] || S.ts > 0) { p[k] = v; setup(S); } S.held = true; } if (e.id === 'hoist' && e.phase === 'end') { S.held = false; S.ta = 0; }
    if (e.id === 'tilt' && e.phase === 'move') { const c = G.at(S, [PNL[0], PNL[1] - 0.08, PNL[2]]), a = Math.atan2(e.y - c.y, e.x - c.x), t = st((a + Math.PI / 4) * 180 / Math.PI, 5, 0, 90); if (t !== p.tilt) { p.tilt = t; setup(S); } }
    if (e.id === 'ball') { S.held = e.phase !== 'end'; if (e.phase === 'move') { const q = G.at(S, [-0.2, -0.05, 0.3]), w = G.at(S, [-1.0, -0.05, 0.3]), v = st(0.2 + 0.8 * (e.x - q.x) / (w.x - q.x), 0.05, 0.2, 0.8); if (v !== p.x0) { p.x0 = v; setup(S); S.held = true; } } if (e.phase === 'end') S.ta = 0; }
    if (e.id === 'lever' && e.phase === 'move') { S.pull = (S.pull || 0) + e.dy; while (Math.abs(S.pull) >= 12) { const n = S.pull > 0 ? 1 : -1; S.pull -= 12 * n; const v = clamp(p.decel + n, 1, 6); if (v !== p.decel) { p.decel = v; setup(S); } } }
    if (e.id === 'fill' && e.phase === 'move') { const a = [KR * 0.80, -KR * 0.66, 0.040 + kLevel(0)], b = [a[0], a[1], 0.040 + kLevel(1.7)], v = st(along(S, e, a, b) * 1.7, 0.1, 0.3, 1.7); if (v !== p.kV) { p.kV = v; setup(S); } }
    if (e.id === 'charger') tap(() => { const L1 = Object.keys(CHARGERS); p.charger = L1[(L1.indexOf(p.charger) + 1) % L1.length]; setup(S); });
  }

  /* ============================================================
     PLOTS — a graph shows what has happened, never what will
     ============================================================ */
  const CO = { use: '#FFC23A', warm: '#FF8A5A', back: '#7CF0B0', height: '#B79CFF', move: '#5FB4FF', air: '#8FD0C8' }, f0 = v => v.toFixed(0), f1 = v => v.toFixed(1);
  /* bars lying down: a word, a bar, a number */
  function bars(g, rows, total, fmt, foot) {
    const c = g.ctx, T = g.theme; c.clearRect(0, 0, g.w, g.h); const n = rows.length, top = 12, bot = foot ? 40 : 10, rh = Math.min(44, (g.h - top - bot) / n), lw = Math.min(150, g.w * 0.36), x0 = lw + 14, w = g.w - x0 - 84; c.save(); c.textBaseline = 'middle';
    rows.forEach((r, i) => { const y = top + rh * (i + 0.5); c.font = '500 13px "IBM Plex Sans",sans-serif'; c.textAlign = 'right'; c.fillStyle = r.off ? T['text-3'] : T.text; c.fillText(r.label, lw + 4, y, lw - 4); c.fillStyle = g.alpha(T['text-3'], 0.16); c.beginPath(); c.roundRect(x0, y - rh * 0.30, w, rh * 0.60, 4); c.fill(); let x = x0; (r.parts || [{ v: r.v, c: r.c }]).forEach(q => { const d = clamp(q.v / total, 0, 1) * w; if (d > 0.4) { c.fillStyle = q.c; c.fillRect(x, y - rh * 0.30, d, rh * 0.60); x += d; } }); c.textAlign = 'left'; c.fillStyle = r.off ? T['text-3'] : T.text; c.font = '600 13px "IBM Plex Sans",sans-serif'; c.fillText(r.off ? '–' : r.txt ? r.txt : fmt(r.v == null ? r.parts.reduce((a, q) => a + q.v, 0) : r.v), x0 + w + 7, y, 60); });
    if (foot) { c.font = '500 12.5px "IBM Plex Sans",sans-serif'; c.fillStyle = T['text-2']; c.textAlign = 'left'; c.textBaseline = 'top'; kit().wrapText(c, foot, 14, top + rh * n + 8, g.w - 28, 16, 2); } c.restore();
  }
  function stack(P, rows, keys, cols) { const sum = (r, n) => keys.slice(0, n).reduce((a, k) => a + r[k], 0); for (let n = keys.length; n > 0; n--) P.area(rows.map(r => [r.X, sum(r, n)]), 0, cols[n - 1]); }
  /* one graph of the student's own dents or nails: points, their choice "straight or bent", and the line once there are enough of them */
  function shape(g, P, k, pts, choice, xm, x0, y0, dy) {
    const T = g.theme, Q = SHAPE[k], left = Q.n - pts.length, ok = left <= 0; if (ok && choice !== 'no') P.clip(() => { const pw = Q.truth === 'bend' ? 2 : 1, c = pts.reduce((a, q) => a + q[1] * Math.pow(q[0], pw), 0) / pts.reduce((a, q) => a + Math.pow(q[0], 2 * pw), 0), L1 = (n, f) => Array.from({ length: 61 }, (_, i) => [xm * i / 60, f(xm * i / 60)]); P.line(L1(0, x => c * Math.pow(x, pw)), g.alpha('#FFD36B', 0.7), 1.8); if (choice !== Q.truth) { const m = Math.max(...pts.map(q => q[0])), a = pts.find(q => q[0] === m), b = choice === 'line' ? 1 : 2; P.line(L1(0, x => a[1] * Math.pow(x / m, b)), g.alpha('#FF8A7A', 0.8), 1.3, [5, 4]); } });
    P.tag(x0, y0, !ok ? pts.length + ' of ' + Q.n + ' ' + Q.what + ' tried' + (choice === 'no' ? '' : '. Your guess: ' + SAY[choice]) : choice === 'no' ? 'Enough points: straight line or bend? Tap the board on the bench' : choice === Q.truth ? 'Yes, ' + SAY[choice] + ': ' + Q.yes : 'You said ' + SAY[choice] + ' (red). Your points make ' + SAY[Q.truth], !ok ? T['text-3'] : choice === 'no' || choice === Q.truth ? '#FFD36B' : '#FF8A7A');
    if (ok && choice !== 'no' && choice !== Q.truth) P.tag(x0, y0 - dy, Q.yes, T['text-2']);
  }
  function plot1(S, g) {
    const p = S.p, K = kit(), T = g.theme;
    if (p.setup === 'forms') {
      const D = Object.keys(DEVS), rows = D.map(d => { const n = d === p.dev ? S.n : (S.tried[d] || 0), C = crankRun(d, n); return { label: SHORT[d], off: !n, parts: [{ v: C.use, c: CO.use }, { v: C.warm, c: CO.warm }] }; }), tot = Math.max(40, ...rows.map(r => r.parts[0].v + r.parts[1].v)); bars(g, rows, tot, J0, 'Yellow: became what the machine is for. ' + (asked(S) ? 'Orange: left as warmth on the way.' : 'Orange: went somewhere else.')); return;
    }
    if (p.setup === 'kinetic') {
      const cur = speedsOf(S), ot = [REFK()].concat(seen(S, S.shots, sameShot(S))).filter(q => q.m !== p.m), top = topOf(Math.max(...cur.concat(ot).map(q => q.d * 1000), 0)), P = g.Plot({ xmin: 0, xmax: 2.6, ymin: 0, ymax: top, pad: { t: 18 }, xlabel: 'speed (m/s)', ylabel: 'dent in the clay (mm)', xticks: [0, 0.5, 1, 1.5, 2, 2.5], xfmt: f1, yfmt: f0 }).frame();
      P.tag(0.08, top * 0.92, 'gold: ' + g0(p.m) + (ot.length ? ' · grey: other masses' : ''), T['text-2']); shape(g, P, 'S', cur.map(q => [q.v, q.d * 1000]), p.shS, 2.6, 0.08, top * 0.82, top * 0.1); P.clip(() => { ot.forEach(q => P.dot(q.v, q.d * 1000, 4, g.alpha('#FFFFFF', 0.45))); cur.forEach(q => P.dot(q.v, q.d * 1000, 5, '#FFD36B', '#05080F')); }); return;
    }
    if (p.setup === 'potential') {
      const band = p.way === 'band', cur = tested(S, 'H', REFP()), ot = [REFP()].concat(seen(S, S.nails, sameNail(S))).filter(q => q.way === p.way && !cur.some(c => c.m === q.m && c.h === q.h && c.x === q.x && c.g === q.g)), X = q => (band ? q.x : q.h) * 100, xm = band ? 22 : 55, top = topOf(Math.max(...cur.concat(ot).map(q => q.d * 1000), 0));
      const P = g.Plot({ xmin: 0, xmax: xm, ymin: 0, ymax: top, pad: { t: 18 }, xlabel: band ? 'stretch (cm)' : 'height above the nail (cm)', ylabel: 'nail went in (mm)', xticks: band ? [0, 5, 10, 15, 20] : [0, 10, 20, 30, 40, 50], xfmt: f0, yfmt: f0 }).frame(); P.tag(xm * 0.03, top * 0.925, band ? 'the same band every time' : 'gold: ' + p.w + ' kg on ' + PLANETS[p.g].name + (ot.length ? ' · grey: other masses or worlds' : ''), T['text-2']); shape(g, P, band ? 'X' : 'H', cur.map(q => [X(q), q.d * 1000]), band ? p.shX : p.shH, xm, xm * 0.03, top * 0.825, top * 0.1); P.clip(() => { ot.forEach(q => P.dot(X(q), q.d * 1000, 4, g.alpha('#FFFFFF', 0.45))); cur.forEach(q => P.dot(X(q), q.d * 1000, 5, '#FFD36B', '#05080F')); }); return;
    }
    if (p.setup === 'chain') {
      const C = chainNow(S), N = C.N, H = C.night ? SOLAR.day + C.nH : C.sunH, val = h => h <= SOLAR.day ? N.stored * h / SOLAR.day : Math.max(0, N.stored - (h - SOLAR.day) * N.draw), P = g.Plot({ xmin: 0, xmax: 16, ymin: 0, ymax: 62, pad: { t: 18 }, xlabel: 'hours from the start of the sun', ylabel: 'in the battery (Wh)', xticks: [0, 2, 4, 6, 8, 10, 12, 14, 16], xfmt: f0, yfmt: f0 }).frame();
      P.clip(() => { P.area([[6, 62], [16, 62]], 0, 'rgba(40,60,120,0.22)'); const L1 = Array.from({ length: 121 }, (_, i) => i / 120 * H).map(h => [h, val(h)]); P.area(L1, 0, g.alpha(CO.use, 0.25)); P.line(L1, CO.use, 2.4); P.dot(H, val(H), 4.5, CO.use); }); P.tag(3, 57, 'sun', T['text-3'], 'center'); P.tag(11, 57, 'night', T['text-3'], 'center'); return;
    }
    if (p.setup === 'conserve') {
      const R = runOf(S), Kk = K.plotKey(g, [{ c: CO.height, label: 'height' }, { c: CO.move, label: 'movement' }, { c: CO.warm, label: S.hit ? 'warmth, broken glass' : 'warmth' }]), tE = Math.max(6, Math.min(30, S.ts)), ym = Math.ceil(R.E0 * 1.15), rows = R.rows.filter((r, i) => r.t <= S.ts + 1e-6 && r.t >= tE - 6 && i % 2 === 0).map(r => ({ X: r.t, Q: r.Qa + r.Qb + r.Qp + (R.hit != null && r.t >= R.hit ? GLASS_J : 0), KE: r.KE, PE: r.PE })), P = g.Plot({ xmin: tE - 6, xmax: tE, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'time (seconds)', ylabel: 'energy (J)', xfmt: f0, yfmt: v => v.toFixed(ym < 3 ? 1 : 0) }).frame();
      P.clip(() => { if (rows.length > 1) stack(P, rows, ['Q', 'KE', 'PE'], [CO.warm, CO.move, CO.height]); if (returned(S)) P.hline(R.E0, '#FFFFFF', [4, 3]); }); Kk.draw(P); return;
    }
    const R = runOf(S);
    if (p.device === 'bike') {
      const fin = S.ts >= R.t - 1e-6, Kk = K.plotKey(g, [{ c: CO.move, label: 'movement' }].concat(fin ? [{ c: CO.air, label: 'air and tyres' }, { c: CO.warm, label: 'warmth in the brake' }] : [{ c: '#8794AC', label: 'gone somewhere else' }])), rows = R.rows.filter(r => r.t <= S.ts + 1e-6).map(r => ({ X: r.t, Qb: r.Qb, O: r.Qa + r.Qr, KE: r.KE })), P = g.Plot({ xmin: 0, xmax: Math.max(R.t * 1.05, 1), ymin: 0, ymax: Math.ceil(R.KE0 * 1.12 / 100) * 100, pad: { t: Kk.t, l: 62 }, xlabel: 'time (seconds)', ylabel: 'energy (J)', xfmt: f1, yfmt: f0 }).frame(); P.clip(() => { if (rows.length > 1) stack(P, rows, ['Qb', 'O', 'KE'], fin ? [CO.warm, CO.air, CO.move] : ['#8794AC', '#8794AC', CO.move]); P.hline(R.KE0, '#FFFFFF', [4, 3]); }); Kk.draw(P); return;
    }
    const ket = p.device === 'kettle', fin = S.ts >= R.t - 1e-6, Kk = K.plotKey(g, !fin ? [{ c: '#8794AC', label: ket ? 'from the plug' : 'from the wall' }] : ket ? [{ c: CO.move, label: 'in the water' }, { c: CO.warm, label: 'kettle, air, steam' }] : [{ c: CO.back, label: 'in the battery' }, { c: CO.warm, label: 'warmth' }]), u = ket ? 1000 : 3600, xu = ket ? 1 : 60, rows = R.rows.filter(r => r.t <= S.ts + 1e-6).map(r => ket ? { X: r.t, a: r.Ew / u, b: (r.Eb + r.Eloss) / u } : { X: r.t / xu, a: r.Es / u, b: (r.Qc + r.Qcab + r.Qb) / u }), P = g.Plot({ xmin: 0, xmax: R.t / xu * 1.04, ymin: 0, ymax: R.Ein / u * 1.12, pad: { t: Kk.t, l: 58 }, xlabel: ket ? 'time (seconds)' : 'time (minutes)', ylabel: 'energy from the plug (' + (ket ? 'kJ' : 'Wh') + ')', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { if (rows.length > 1) stack(P, rows, ['a', 'b'], !fin ? ['#8794AC', '#8794AC'] : [ket ? CO.move : CO.back, CO.warm]); }); Kk.draw(P);
  }
  function plot2(S, g) {
    const p = S.p, T = g.theme;
    if (p.setup === 'forms') { const live = revOn(S) ? S.got / crankRun(p.dev, S.n).E : null; bars(g, Object.keys(DEVS).map(d => { const v = d === p.dev ? (live != null ? live : null) : S.asked[d]; return { label: SHORT[d], off: v == null, v: (v || 0) * 100, c: CO.back }; }), 100, v => f0(v) + ' %', 'How much of your work came back when you asked for it.'); return; }
    if (p.setup === 'kinetic') {
      const cur = tested(S, 'M', REFK()), top = topOf(Math.max(0, ...cur.map(q => q.d * 1000))), P = g.Plot({ xmin: 0, xmax: 650, ymin: 0, ymax: top, pad: { t: 18 }, xlabel: 'mass of the glider (g)', ylabel: 'dent in the clay (mm)', xticks: [0, 100, 200, 300, 400, 500, 600], xfmt: f0, yfmt: f0 }).frame(); P.tag(20, top * 0.92, 'all sent at ' + p.v.toFixed(1) + ' m/s', T['text-2']); shape(g, P, 'M', cur.map(q => [q.m * 1000, q.d * 1000]), p.shM, 650, 20, top * 0.82, top * 0.1); P.clip(() => cur.forEach(q => P.dot(q.m * 1000, q.d * 1000, 5, '#FFD36B', '#05080F'))); return;
    }
    if (p.setup === 'potential') {
      if (p.way === 'band') { const L1 = [REFP()].concat(seen(S, S.nails, sameNail(S))).map(q => { const R = pileRun({ way: q.way, m: q.m, h: q.h, x: q.x, g: PLANETS[q.g].g }); return { E: R.E, d: R.d * 1000, b: q.way === 'band' }; }), P = g.Plot({ xmin: 0, xmax: 20, ymin: 0, ymax: 80, pad: { t: 18 }, xlabel: 'energy stored before letting go (J)', ylabel: 'nail went in (mm)', xticks: [0, 5, 10, 15, 20], xfmt: f0, yfmt: f0 }).frame(); P.clip(() => L1.forEach(q => P.dot(q.E, q.d, 5, q.b ? '#FF8A7A' : '#FFD36B', '#05080F'))); P.tag(0.6, 74, 'red: band · gold: weight', T['text-2']); P.tag(0.6, 67, 'different stores, one measure: the energy', T['text-3']); return; }
      const cur = tested(S, 'W', REFP()), top = topOf(Math.max(0, ...cur.map(q => q.d * 1000))), P = g.Plot({ xmin: 0, xmax: 2.2, ymin: 0, ymax: top, pad: { t: 18 }, xlabel: 'mass of the weight (kg)', ylabel: 'nail went in (mm)', xticks: [0, 0.5, 1, 1.5, 2], xfmt: f1, yfmt: f0 }).frame(); P.tag(0.07, top * 0.92, 'all dropped from ' + (p.h * 100).toFixed(0) + ' cm on ' + PLANETS[p.g].name, T['text-2']); shape(g, P, 'W', cur.map(q => [q.m, q.d * 1000]), p.shW, 2.2, 0.07, top * 0.82, top * 0.1); P.clip(() => cur.forEach(q => P.dot(q.m, q.d * 1000, 5, '#FFD36B', '#05080F'))); return;
    }
    if (p.setup === 'chain') { const C = chainNow(S), N = C.N, eb = BATTS[p.batt].eta, wb = C.made * (1 - eb), wl = C.used - C.light; bars(g, [{ label: 'lamplight', v: C.light, c: CO.use }, { label: 'still in the battery', v: C.now, c: CO.back }, { label: 'warmed the panel', v: C.sun - C.made, c: CO.warm }, { label: 'warmed the battery', v: wb + Math.max(0, C.made * eb - C.stored), c: CO.warm }, { label: 'warmed the lamp', v: wl, c: CO.warm }], Math.max(40, N.sun), WH, 'All five together: ' + C.sun.toFixed(0) + ' Wh, just what the sunlight brought.'); return; }
    if (p.setup === 'conserve') {
      const R = runOf(S), L1 = R.turns.filter((q, i) => i % 2 === 1 && q.t <= S.ts), pts = L1.map((q, i) => [i + 1, (q.x + p.x0) * 1000]), hi = Math.max(10, ...pts.map(q => q[1])) * 1.2, lo = Math.min(0, ...pts.map(q => q[1])) * 1.3, P = g.Plot({ xmin: 0, xmax: 12, ymin: lo, ymax: hi, pad: { t: 18, l: 60 }, xlabel: 'return number', ylabel: returned(S) ? 'short of the glass (mm)' : 'distance from its start (mm)', xticks: [0, 2, 4, 6, 8, 10, 12], xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.hline(0, '#8FD0FF', [4, 3]); pts.forEach(q => { P.line([[q[0], 0], q], g.alpha('#FFD36B', 0.5), 1.3); P.dot(q[0], q[1], 4.5, '#FFD36B', '#05080F'); }); }); P.tag(0.2, hi * 0.92, pts.length ? 'dashed line: where the glass stands' : 'nothing measured yet', T['text-2']); return;
    }
    const R = runOf(S), r = rowT(R.rows, S.ts), pc = v => f0(v) + ' %', t = p.device === 'bike' ? r.Qb + r.Qa + r.Qr : r.Ein, sh = v => 100 * v / Math.max(1e-6, t), NM = { bike: 'bicycle brake', kettle: 'kettle', phone: 'phone charger' }, H = S.home || {};
    let rows = p.device === 'bike' ? [{ label: p.brake === 'disc' ? 'warmed the disc' : 'warmed the rim', v: sh(r.Qb * BRAKES[p.brake].share), c: CO.warm }, { label: 'warmed the pads', v: sh(r.Qb * (1 - BRAKES[p.brake].share)), c: CO.warm }, { label: 'stirred the air', v: sh(r.Qa), c: CO.air }, { label: 'warmed the tyres', v: sh(r.Qr), c: CO.air }] : p.device === 'kettle' ? [{ label: 'warmed the water', v: sh(r.Ew), c: CO.move }, { label: 'warmed the kettle', v: sh(r.Eb), c: CO.warm }, { label: 'room and steam', v: sh(r.Eloss), c: CO.warm }] : [{ label: 'in the battery', v: sh(r.Es), c: CO.back }, { label: 'warmed the charger', v: sh(r.Qc), c: CO.warm }, { label: 'warmed the cable', v: sh(r.Qcab), c: CO.warm }, { label: 'warmed the battery', v: sh(r.Qb), c: CO.warm }];
    const fin = S.ts >= R.t - 1e-6, side = Object.keys(NM).map(d => ({ label: NM[d], off: !H[d], parts: H[d] ? [{ v: 100 * H[d].want, c: CO.back }, { v: 100 * H[d].warm, c: CO.warm }] : [], txt: H[d] ? d === 'bike' ? 'all warmth' : f0(100 * H[d].want) + ' % useful' : '' }));
    bars(g, (fin ? rows : [{ label: 'where did it go?', off: true, parts: [] }]).concat(side), 100, pc, 'Below: your three machines. Green: did the job you wanted. Orange: warmth nobody asked for.');
  }

  /* ============================================================
     READOUTS, WORDS, EQUATION
     ============================================================ */
  function readouts(S) {
    const p = S.p;
    if (p.setup === 'forms') { const C = crankRun(p.dev, S.n); return [{ label: 'Turns of the crank', value: f1(S.n), hint: 'of ' + Math.max(p.turns, Math.ceil(S.n - 1e-6)), flag: 'accent' }, { label: 'Work done', value: f1(C.E), unit: 'J' }, { label: 'Became ' + { lamp: 'light', buzzer: 'sound', fan: 'moving air', lift: 'height', cell: 'stored energy', plate: 'warmth in the plate' }[p.dev], value: f1(C.use), unit: 'J' }, { label: asked(S) ? 'Warmth on the way' : 'Gone somewhere else', value: f1(C.warm), unit: 'J' }, { label: 'Given back', value: S.p.rev || S.asked[p.dev] != null ? f1(revOn(S) ? S.got : 0) : '–', unit: 'J' }]; }
    if (p.setup === 'kinetic') { const R = gliderRun({ m: p.m, v: p.v }), a = S.ts >= RUNT(S); return [{ label: 'Speed', value: f1(p.v), unit: 'm/s', flag: 'accent' }, { label: 'Mass', value: (p.m * 1000).toFixed(0), unit: 'g' }, { label: 'Dent', value: a ? f1(R.dent * 1000) : '–', unit: 'mm' }, { label: 'First block', value: f1(gliderRun(REF).dent * 1000), unit: 'mm', hint: '300 g at 1.2 m/s' }, { label: 'Blocks you dented', value: String(S.shots.length) }]; }
    if (p.setup === 'potential') { const R = nailOf(p), a = S.ts >= RUNT(S), b = p.way === 'band'; return [{ label: b ? 'Stretch' : 'Height above the nail', value: ((b ? p.x : p.h) * 100).toFixed(0), unit: 'cm', flag: 'accent' }, { label: b ? 'Pulled by' : 'Mass of the weight', value: b ? 'the band' : String(p.w), unit: b ? '' : 'kg' }, { label: 'Nail went in', value: a ? f1(R.d * 1000) : '–', unit: 'mm' }, { label: 'First nail', value: f1(pileRun(REFN).d * 1000), unit: 'mm', hint: '1 kg from 20 cm' }, { label: 'Nails you drove', value: String(S.nails.length) }]; }
    if (p.setup === 'chain') { const C = chainNow(S); return [{ label: C.night ? 'Hours of night' : 'Hours of sun', value: f1(C.night ? C.nH : C.sunH), unit: 'h', flag: 'accent' }, S.go ? { label: 'Sunlight on the panel', value: f1(C.sun), unit: 'Wh' } : { label: 'The panel would catch', value: f1(p.G * SOLAR.A * Math.max(0, Math.cos(p.tilt * Math.PI / 180))), unit: 'W', hint: 'of ' + f0(p.G * SOLAR.A) + ' W, if it faced the sun' }, { label: 'Made into electricity', value: f1(C.made), unit: 'Wh' }, { label: 'In the battery', value: f1(C.now), unit: 'Wh' }, { label: 'Lamp', value: !C.night ? 'waiting' : C.lit ? 'lit' : 'out', hint: 'uses ' + f1(C.N.draw) + ' Wh each hour', flag: C.night && !C.lit ? 'warn' : '' }]; }
    if (p.setup === 'conserve') { const R = runOf(S), r = ballNow(S), g1 = R.turns[1] && S.ts >= R.turns[1].t; return [{ label: 'Height energy', value: r.PE.toFixed(2), unit: 'J', flag: 'accent' }, { label: 'Movement energy', value: r.KE.toFixed(2), unit: 'J' }, { label: 'Warmth', value: (r.Qa + r.Qb + r.Qp + r.Qg).toFixed(2), hint: S.hit ? 'with ' + r.Qg.toFixed(2) + ' to break the glass' : '', unit: 'J' }, { label: 'All together', value: returned(S) ? R.E0.toFixed(2) : '–', unit: returned(S) ? 'J' : '', hint: returned(S) ? 'at every moment' : 'add them up yourself' }, { label: 'When it comes back', value: S.hit ? 'smash' : R.touch != null && S.ts >= R.touch ? 'bump' : g1 ? f1(gapOf(S) * 1000) : '–', unit: g1 && !S.hit && R.touch == null ? 'mm short' : '' }]; }
    const R = runOf(S), r = rowT(R.rows, S.ts);
    if (p.device === 'bike' && S.ts < R.t - 1e-6) return [{ label: 'Speed', value: f1(r.v), unit: 'm/s', flag: 'accent' }, { label: 'Movement energy', value: f0(r.KE), unit: 'J' }, { label: 'Gone somewhere else', value: f0(R.KE0 - r.KE), unit: 'J', hint: 'where? stop the wheel first' }];
    if (p.device === 'bike') return [{ label: 'Speed', value: f1(r.v), unit: 'm/s', flag: 'accent' }, { label: 'Movement energy', value: f0(r.KE), unit: 'J' }, { label: 'Into the brake', value: f0(r.Qb), unit: 'J' }, { label: 'Into air and tyres', value: f0(r.Qa + r.Qr), unit: 'J' }, { label: (p.brake === 'disc' ? 'Disc' : 'Rim') + ' warmer by', value: f1(r.Qb * BRAKES[p.brake].share / (BRAKES[p.brake].m * BRAKES[p.brake].c)), unit: '°C' }];
    if (S.ts < R.t - 1e-6) return p.device === 'kettle' ? [{ label: 'Water', value: f1(r.T), unit: '°C', flag: 'accent' }, { label: 'From the plug', value: f0(r.Ein / 1000), unit: 'kJ' }, { label: 'Where is it now?', value: '?', hint: 'let it boil first' }] : [{ label: 'Phone battery', value: f0(r.soc * 100), unit: '%', flag: 'accent' }, { label: 'From the wall', value: f1(r.Ein / 3600), unit: 'Wh' }, { label: 'Time', value: f0(r.t / 60), unit: 'min' }, { label: 'Where is it now?', value: '?', hint: 'charge it fully first' }];
    if (p.device === 'kettle') return [{ label: 'Water', value: f1(r.T), unit: '°C', flag: 'accent' }, { label: 'From the plug', value: f0(r.Ein / 1000), unit: 'kJ' }, { label: 'Into the water', value: f0(r.Ew / 1000), unit: 'kJ' }, { label: 'Into the kettle itself', value: f0(r.Eb / 1000), unit: 'kJ' }, { label: 'Into the room and steam', value: f0(r.Eloss / 1000), unit: 'kJ' }];
    return [{ label: 'Phone battery', value: f0(r.soc * 100), unit: '%', flag: 'accent' }, { label: 'From the wall', value: f1(r.Ein / 3600), unit: 'Wh' }, { label: 'Into the battery', value: f1(r.Es / 3600), unit: 'Wh' }, { label: 'Became warmth', value: f1((r.Qc + r.Qcab + r.Qb) / 3600), unit: 'Wh' }, { label: 'Time', value: f0(r.t / 60), unit: 'min' }];
  }
  const found = (S, k) => { remember(S); return !!(S.found && S.found[k]); };
  const PLAIN = {
    forms: S => { const A = Object.keys(S.asked || {}), st = A.filter(d => DEVS[d].back > 0), no = A.filter(d => !DEVS[d].back), nm = L1 => L1.map(d => SHORT[d]).join(L1.length > 2 ? ', ' : ' and the '); return 'Energy is what makes things happen: light, sound, movement, warmth. It changes from one form to another. ' + (st.length && no.length ? 'Some machines store it, like the ' + nm(st) + ', and part of it can be fetched back. From others, like the ' + nm(no) + ', it spreads out as warmth and cannot be gathered again.' : st.length ? 'The ' + nm(st) + ' stored some of it for you. Will every machine do that?' : no.length ? 'From the ' + nm(no) + ' it spread out as warmth, and nothing could be fetched back. Is that so for every machine?' : 'Ask a machine for it back.'); },
    kinetic: S => 'Moving things have energy. Scientists call it kinetic energy. The deeper the dent, the more energy the glider brought. ' + (found(S, 'S') ? 'Twice the speed has four times as much, so the graph against speed bends upward. ' : 'Try four speeds with one mass, then judge the graph. ') + (found(S, 'M') ? 'Twice the mass has twice as much: a straight line.' : 'Then keep one speed and try three masses.'),
    potential: S => 'Lifting or stretching stores energy, though nothing moves. Scientists call it potential energy. ' + (S.p.way === 'band' ? (found(S, 'X') ? 'Twice the stretch stores four times as much, so that graph bends upward.' : 'Try four stretches, then judge the graph.') : (found(S, 'H') ? 'Twice the height stores twice as much. ' : 'Try three heights with one weight, then judge the graph. ') + (found(S, 'W') ? 'Twice the mass stores twice as much. ' : 'Then keep one height and try three masses. ') + (S.p.g !== 'earth' ? 'On ' + PLANETS[S.p.g].name + ' the mass is the same but the pull is weaker, so the same height stores less.' : '')),
    chain: 'Energy passes from link to link: light, electricity, chemicals, electricity, light. At every link some turns into warmth. None is lost.',
    conserve: 'Energy changes form, but the total never changes. Scientists call this conservation of energy. A ball that is only let go cannot come back higher than it started, because it has no more energy than it began with.',
    everyday: S => S.ts < runOf(S).t - 1e-6 ? 'Let it run to the end, then follow the energy: where did it all go?' : ({ bike: 'The wheel stopped, but its energy did not: it is now warmth, most of it in the brake.', kettle: 'Here warmth is what we want. Most of it is in the water; the rest warmed the kettle and the room.', phone: 'The battery stores energy for later. What it did not store became warmth in the charger, the cable and the phone.' })[S.p.device] + ' ' + (Object.keys(S.home || {}).length >= 3 ? 'All three stories end with some warmth that spreads out and cannot be gathered again.' : 'Follow the energy in the other machines too, and compare.')
  };
  function equation(S) {
    const E = L.E, eq = ' ' + E.op('=') + ' ';
    return { forms: 'work you do' + eq + 'useful energy + warmth', kinetic: 'kinetic energy' + eq + E.frac('1', '2') + ' × mass × speed × speed', potential: S.p.way === 'band' ? 'energy in the band' + eq + E.frac('1', '2') + ' × stiffness × stretch × stretch' : 'potential energy' + eq + 'mass × gravity × height', chain: 'sunlight in' + eq + 'lamplight + still stored + warmth', conserve: 'height + movement + warmth' + eq + 'always the same', everyday: { bike: 'movement energy' + eq + 'warmth in brake, air and tyres', kettle: 'energy from the plug' + eq + 'water + kettle + room', phone: 'energy from the wall' + eq + 'battery + warmth' }[S.p.device] }[S.p.setup];
  }
  const EQ_NOTE = {
    forms: 'One turn against the crank’s steady drag takes 2 J of work. Its small generator turns 70 % of that into electricity, and when it runs backwards as a motor it loses about as much again. That is why even the battery gives back less than half. The light and the sound do not stay light and sound: they are soaked up by the walls, and warm them a little.',
    kinetic: 'Stretch, beyond this grade. Speed counts twice in the sum: twice as fast is 2 × 2 = 4 times the energy. The clay pushes back with a steady force, so the depth of the dent measures the energy. Here, trust the dents.',
    potential: 'Stretch, beyond this grade. The wood pushes back on the nail with a steady force, so the depth shows the energy. The weight also drops a little further while the nail goes in, so twice the mass goes slightly more than twice as deep. On the Moon the 1 kg is still 1 kg: same mass, weaker pull, so the same height stores less. The band pulls a striker of only 100 g; the lab counts the little that its fall adds.',
    chain: '1 Wh (watt-hour) is 3600 J. Every lamp here gives the same light: 1.75 W. An LED does it with 5 W of electricity, a filament bulb needs 35 W.',
    conserve: S => 'The ball is heavy, so the air hardly slows it. ' + (!returned(S) ? 'Let it go and see how near it comes. ' : smashes(S) ? 'Here the push carried it past its start.' : runOf(S).touch != null ? 'Here the push just carried it past its start.' : 'With these settings its first return is ' + mm(gapOf(S)) + ' short.') + ' A bigger sail or a magnet over a metal plate takes more energy away as warmth. A push adds energy, and that is what breaks the glass. Breaking it takes 0.15 J. With less than that to spare, the ball only pushes the glass back a little.',
    everyday: 'These are typical values, worked out with a simple model. A kettle is good at its job because warmth is what we want from it. In a charger or a brake, warmth is what is left over.'
  };

  /* what each set-up asks before it runs */
  const DEEP = [{ v: 'less', label: 'Less deep' }, { v: 'same', label: 'As deep' }, { v: 'half', label: '1½ times' }, { v: 'two', label: 'Twice' }, { v: 'three', label: '3 times' }, { v: 'four', label: '4 times or more' }], deep = k => k < 0.87 ? 'less' : k < 1.2 ? 'same' : k < 1.75 ? 'half' : k < 2.5 ? 'two' : k < 3.5 ? 'three' : 'four';
  const upTo = S => crankRun(S.p.dev, S.p.turns), PREDICT = {
    forms: { ask: S => 'The crank is turned ' + S.p.turns + ' times: ' + J0(upTo(S).E) + ' of work, into the ' + SHORT[S.p.dev] + '. Then you ask for the energy back. How much can come back to the crank?', about: S => S.p.dev, options: [{ v: 'all', label: 'All of it' }, { v: 'some', label: 'Some of it' }, { v: 'none', label: 'None of it' }],
      answer: S => { const C = upTo(S); return C.back <= 0 ? 'none' : C.back >= C.E * 0.98 ? 'all' : 'some'; }, now: S => S.n < S.p.turns - 1e-9 ? 'Drag the crank round, or tap the blue button and let a friend turn it.' : 'Now tap the green button: ask for it back.', done: S => S.done, why: S => ({ lamp: 'The light has warmed the walls. The energy still exists, but it is spread too thin to fetch.', buzzer: 'The sound died away into warmth in the room.', fan: 'The moving air slowed down and warmed the room a very little.', lift: 'Height is a store: let the weight down and it turns the crank’s motor. The rest had already left as warmth.', cell: 'A battery is a store. What did not come back had already left as warmth.', plate: 'The plate is warm, and warmth only spreads. It cannot turn a crank here.' })[S.p.dev] + ' Try the other machines.' },
    kinetic: { ask: S => 'The first block has a ' + mm(gliderRun(REF).dent) + ' dent: 300 g sent at 1.2 m/s. You send ' + g0(S.p.m) + ' at ' + S.p.v.toFixed(1) + ' m/s. Compared with the first, how deep will this dent be?', about: S => S.p.m + ',' + S.p.v, options: DEEP, answer: S => deep(gliderRun({ m: S.p.m, v: S.p.v }).dent / gliderRun(REF).dent), now: 'Now send it: tap the ring on the pusher.', done: S => S.done, why: S => { const k = gliderRun({ m: S.p.m, v: S.p.v }).dent / gliderRun(REF).dent; return 'It is ' + (k < 0.995 ? k.toFixed(2) : k.toFixed(1)) + ' times as deep. ' + (S.p.v === REF.v ? 'Only the mass changed.' : S.p.m === REF.m ? 'Only the speed changed.' : 'You changed the speed and the mass, so this one test cannot tell you which did what.') + ' Dent some more blocks and look at the two graphs.'; } },
    potential: { ask: S => 'The first nail went in ' + mm(pileRun(REFN).d) + ': 1 kg dropped from 20 cm on Earth. ' + (S.p.way === 'band' ? 'Now a band stretched ' + (S.p.x * 100).toFixed(0) + ' cm drives the nail.' : 'You drop ' + S.p.w + ' kg from ' + (S.p.h * 100).toFixed(0) + ' cm on ' + PLANETS[S.p.g].name + '.') + ' Compared with the first, how deep will your nail go?', about: S => [S.p.way, S.p.w, S.p.h, S.p.x, S.p.g].join(), options: DEEP, answer: S => deep(nailOf(S.p).d / pileRun(REFN).d), now: 'Now let go: tap the ring above the weight.', done: S => S.done, why: S => { const k = nailOf(S.p).d / pileRun(REFN).d; return 'It went ' + (k < 0.995 ? k.toFixed(2) : k.toFixed(1)) + ' times as deep. The energy was there before anything moved' + (S.p.way === 'band' ? ', as much as in 1 kg lifted ' + (nailOf(S.p).E / 9.81 * 100).toFixed(0) + ' cm. ' : '. ') + (S.p.way === 'band' ? 'Try half the stretch.' : 'Pull the weight to another height and drive another nail.'); } },
    chain: { ask: S => 'Six hours of ' + (S.p.G >= 800 ? 'bright' : S.p.G >= 500 ? 'hazy' : 'weak') + ' sun, with the panel turned ' + S.p.tilt + '° away from it, must light ' + (S.p.lamp === 'led' ? 'an LED' : 'a filament') + ' lantern for ten hours of night. Will it still be lit at sunrise?', about: S => [S.p.G, S.p.tilt, S.p.panel, S.p.batt, S.p.lamp].join(), options: [{ v: 'yes', label: 'Yes, until sunrise' }, { v: 'late', label: 'No, it goes out in the second half of the night' }, { v: 'early', label: 'No, it goes out in the first half' }],
      answer: S => { const h = nightRun(S.p).lasts; return h >= SOLAR.night ? 'yes' : h >= SOLAR.night / 2 ? 'late' : 'early'; }, now: 'Now start the day: tap the green button on the table.', done: S => { const C = chainNow(S); return C.night && (!C.lit || C.nH >= SOLAR.night - 0.01); }, why: S => { const h = nightRun(S.p).lasts; return h >= SOLAR.night ? 'More went into the battery than the night needed. Which link could you make cheaper and still reach sunrise?' : 'It lasted ' + h.toFixed(1) + ' of the 10 hours. Tilt the panel to the sun or change a link, and try again.'; } },
    conserve: { ask: S => 'You pull a 6 kg bowling ball back until it touches the glass, and let go. ' + (S.p.push > 0 ? 'You also push it away from the glass at ' + S.p.push.toFixed(1) + ' m/s.' : 'You do not push it.') + (S.p.sail !== 'none' ? ' It carries a paper sail.' : '') + (S.p.mag !== 'off' ? ' A magnet on it sweeps over a metal plate.' : '') + ' What happens when it swings back?', about: S => [S.p.x0, S.p.push, S.p.sail, S.p.mag].join(), options: [{ v: 'hit', label: 'It smashes the glass' }, { v: 'bump', label: 'It bumps the glass, but too gently to break it' }, { v: 'just', label: 'It only just misses' }, { v: 'short', label: 'It stops well short of the glass' }],
      answer: S => smashes(S) ? 'hit' : runOf(S).touch != null ? 'bump' : gapOf(S) < 0.02 ? 'just' : 'short', now: S => S.p.push > 0 ? 'Now push it: tap the ring on the ball.' : 'Now cut the thread that holds the ball back.', done: S => S.hit || S.ts >= runOf(S).turns[1].t + 0.25, why: S => !S.hit && runOf(S).touch != null ? 'Your push added a little energy, enough to reach the glass but not the 0.15 J that breaks it. ' + (S.p.sail !== 'none' || S.p.mag !== 'off' ? 'Take off what slows the ball, or push harder.' : 'Try a harder push.') : S.hit ? 'Your push added energy, so the ball could climb higher than where it began. Part of that extra broke the glass.' : 'It started with only the energy of its height, and a little became warmth on the way. ' + (S.p.push > 0 ? 'Even your push did not make up for that.' : '' + (S.p.sail === 'none' ? 'Now give it a small push, or fit the sail.' : 'Now give it a small push, or take off the sail.')) },
    everyday: { ask: S => ({ bike: 'A rider and bicycle, ' + S.p.bm + ' kg, brake from ' + S.p.bv + ' m/s to a stop. Where does most of the movement energy go?', kettle: 'You boil ' + S.p.kV.toFixed(1) + ' litre' + (S.p.kV > 1 ? 's' : '') + ' of water with the lid ' + (S.p.lid ? 'on' : 'off') + '. How much of the energy from the plug ends up in the water?', phone: 'You charge a phone with ' + { old: 'an old, heavy charger', std: 'an ordinary charger', gan: 'a small new charger' }[S.p.charger] + '. How much of the energy from the wall ends up in the battery?' })[S.p.device], about: S => keyOf(S.p), options: S => S.p.device === 'bike' ? [{ v: 'brake', label: 'It warms the brake' }, { v: 'air', label: 'Into the air and tyres' }, { v: 'gone', label: 'It is used up by stopping' }] : [{ v: 'all', label: 'All of it' }, { v: 'most', label: 'Most of it' }, { v: 'half', label: 'About half' }, { v: 'few', label: 'Very little' }],
      answer: S => { const R = runOf(S); if (S.p.device === 'bike') return R.Qb > R.Qa + R.Qr ? 'brake' : 'air'; const f = S.p.device === 'kettle' ? R.eff : R.Es / R.Ein; return f > 0.98 ? 'all' : f > 0.65 ? 'most' : f > 0.35 ? 'half' : 'few'; }, now: S => ({ bike: 'Now brake: tap the ring on the handlebar.', kettle: 'Now switch the kettle on.', phone: 'Now plug the phone in.' })[S.p.device], done: S => S.ts >= runOf(S).t - 1e-6, why: S => ({ bike: 'The brake rubs, and rubbing turns movement into warmth. Switch on the thermal camera and find it.', kettle: 'The kettle itself, the room and the steam take the rest. Try less water: does the share change?', phone: 'The rest became warmth in the charger, the cable and the battery. Try the other chargers.' })[S.p.device] }
  };

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const kg = v => (v * 1000).toFixed(0) + ' g', pick = o => Object.keys(o).map(k => ({ value: k, label: Cap(o[k].name) }));
  const SHOPT = [{ value: 'no', label: 'Not sure yet' }, { value: 'line', label: 'A straight line' }, { value: 'bend', label: 'A bend' }];
  L.register({
    id: 'g6c-energy-chain',
    grade: 6, unit: '6C', topics: ['C1'],
    subject: 'physics',
    chapter: 'Energy, Heat and Thermal Systems',
    name: 'The Energy Chain Bench — Forms, Stores and Transfers',
    exams: ['NGSS MS-PS3-1', 'NGSS MS-PS3-2', 'NGSS MS-PS3-5', 'CAST'],
    weight: 'Core',
    is3D: true,
    autoplay: true,
    stageHint: S => 'Drag to turn · scroll to zoom · ' + (S.p.setup === 'forms' ? 'gold rings: turn the crank, move the plug' : S.p.setup === 'kinetic' ? 'gold ring: set the speed' : S.p.setup === 'potential' ? (S.p.way === 'band' ? 'gold ring: stretch the band' : 'gold ring: lift the weight') : S.p.setup === 'chain' ? (S.ts <= DAYT ? 'gold ring: tilt the panel' : 'Reset, or change a link, for another day') : S.p.setup === 'conserve' ? (S.go ? 'Reset, or change something, to try again' : 'gold ring: pull the ball back') : { bike: 'gold ring: how hard to squeeze', kettle: 'gold ring: set the water level', phone: 'gold ring: change the charger' }[S.p.device]),
    predict: PREDICT, skipWord: 'Skip the guess',                              // nothing runs until the student lets it go
    plain: S => { const t = PLAIN[S.p.setup]; return typeof t === 'function' ? t(S) : t; },
    lede: 'A torch goes dim, a ball stops, tea goes cold. <b>Where does the energy go?</b> Turn a crank into light, sound or height, then <b>ask for it back</b>. Dent clay, drive nails, keep a lamp lit until morning, ' +
      'and let a heavy ball go <b>right beside a glass</b>. Each time, ask the same question.',
    params: preset({}),
    presets: [
      { name: 'Turn the crank into light', params: preset({}) },
      { name: 'Store your work in a battery, then ask for it back', params: preset({ dev: 'cell', auto: 'both' }) },
      { name: 'Lift 5 kg with 20 turns', params: preset({ dev: 'lift', turns: 20, auto: 'turn' }) },
      { name: 'Twice the speed', params: preset({ setup: 'kinetic' }) },
      { name: 'Twice the mass', params: preset({ setup: 'kinetic', v: 1.2, m: 0.6 }) },
      { name: 'Twice the height', params: preset({ setup: 'potential' }) },
      { name: 'A stretched band', params: preset({ setup: 'potential', way: 'band' }) },
      { name: 'The same drop on the Moon', params: preset({ setup: 'potential', g: 'moon' }) },
      { name: 'Panel laid flat, 45° from the sun', params: preset({ setup: 'chain' }) },
      { name: 'Panel square to the sun', params: preset({ setup: 'chain', tilt: 0 }) },
      { name: 'An old filament bulb', params: preset({ setup: 'chain', tilt: 0, lamp: 'filament' }) },
      { name: 'Only let go', params: preset({ setup: 'conserve' }) },
      { name: 'A small push', params: preset({ setup: 'conserve', push: 0.3 }) },
      { name: 'A magnet over a metal plate', params: preset({ setup: 'conserve', mag: 'strong' }) },
      { name: 'Brake hard, through a thermal camera', params: preset({ setup: 'everyday', decel: 6, view: 'ir' }) },
      { name: 'Boil two cups of water', params: preset({ setup: 'everyday', device: 'kettle', kV: 0.5 }) },
      { name: 'An old phone charger', params: preset({ setup: 'everyday', device: 'phone', charger: 'old', view: 'ir' }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, options: SETUPS }] },
      { group: 'The crank', when: is('forms'), items: [
        { key: 'dev', type: 'select', label: 'Plugged into', restructure: true, options: pick(DEVS) },
        { key: 'turns', label: 'Turns to do', min: 5, max: 20, step: 5, fmt: f0, restructure: true },
        { key: 'friend', type: 'toggle', label: 'A friend always turns it', restructure: false },
        { key: 'rev', type: 'toggle', label: 'Ask for the energy back', restructure: false }] },
      { group: 'The glider', when: is('kinetic'), items: [
        { key: 'v', label: 'Speed', min: 0.8, max: 2.4, step: 0.2, unit: 'm/s', fmt: f1, restructure: true },
        { key: 'm', label: 'Mass of the glider', min: 0.2, max: 0.6, step: 0.1, fmt: kg, restructure: true }] },
      { group: 'Your graphs: straight or bent?', when: is('kinetic'), items: [
        { key: 'shS', type: 'select', label: 'Dent against speed makes', display: true, options: SHOPT }, { key: 'shM', type: 'select', label: 'Dent against mass makes', display: true, options: SHOPT }] },
      { group: 'What drives the nail', when: is('potential'), items: [
        { key: 'way', type: 'select', label: 'How to load it', restructure: true, rebuild: true, options: [{ value: 'lift', label: 'Lift a weight' }, { value: 'band', label: 'Stretch a band' }] },
        { key: 'h', label: 'Height above the nail', min: 0.10, max: 0.50, step: 0.05, fmt: v => (v * 100).toFixed(0) + ' cm', restructure: true, when: S => S.p.way === 'lift' },
        { key: 'w', label: 'Mass of the weight', min: 0.5, max: 2, step: 0.5, unit: 'kg', fmt: f1, restructure: true, when: S => S.p.way === 'lift' },
        { key: 'x', label: 'Stretch of the band', min: 0.04, max: 0.20, step: 0.01, fmt: v => (v * 100).toFixed(0) + ' cm', restructure: true, when: S => S.p.way === 'band' },
        { key: 'g', type: 'select', label: 'Where', restructure: true, options: ['earth', 'moon', 'mars'].map(k => ({ value: k, label: Cap(PLANETS[k].name) })), when: S => S.p.way === 'lift' }] },
      { group: 'Your graphs: straight or bent?', when: is('potential'), items: [
        { key: 'shH', type: 'select', label: 'Nail against height makes', display: true, options: SHOPT, when: S => S.p.way === 'lift' }, { key: 'shX', type: 'select', label: 'Nail against stretch makes', display: true, options: SHOPT, when: S => S.p.way === 'band' }, { key: 'shW', type: 'select', label: 'Nail against mass makes', display: true, options: SHOPT, when: S => S.p.way === 'lift' }] },
      { group: 'The sun and the panel', when: is('chain'), items: [
        { key: 'tilt', label: 'Panel turned away from the sun', min: 0, max: 90, step: 5, unit: '°', fmt: f0, restructure: true },
        { key: 'G', label: 'Strength of the sunlight', min: 200, max: 1000, step: 50, unit: 'W/m²', fmt: f0, restructure: true }] },
      { group: 'The links', when: is('chain'), items: [
        { key: 'panel', type: 'select', label: 'Panel: share of the light it turns into electricity', restructure: true, options: [{ value: 'mono', label: '21 %' }, { value: 'poly', label: '17 %' }, { value: 'thin', label: '8 %' }] },
        { key: 'batt', type: 'select', label: 'Battery: share it keeps of what goes in', restructure: true, options: [{ value: 'liion', label: '95 %' }, { value: 'nimh', label: '80 %' }] },
        { key: 'lamp', type: 'select', label: 'Lamp (both equally bright)', restructure: true, options: [{ value: 'led', label: 'LED: 35 % becomes light' }, { value: 'filament', label: 'Filament bulb: 5 %' }] }] },
      { group: 'Letting go', when: is('conserve'), items: [
        { key: 'x0', label: 'Pulled back', min: 0.2, max: 0.8, step: 0.05, fmt: v => (v * 100).toFixed(0) + ' cm', restructure: true },
        { key: 'push', label: 'Push it as you let go', min: 0, max: 0.5, step: 0.1, unit: 'm/s', fmt: f1, restructure: true }] },
      { group: 'Slow it down', when: is('conserve'), items: [
        { key: 'sail', type: 'select', label: 'Paper sail', restructure: true, options: [{ value: 'none', label: 'None' }, { value: 'card', label: 'Small' }, { value: 'big', label: 'Large' }] },
        { key: 'mag', type: 'select', label: 'Magnet over a metal plate', restructure: true, options: [{ value: 'off', label: 'None' }, { value: 'weak', label: 'Weak magnet' }, { value: 'strong', label: 'Strong magnet' }] }] },
      { group: 'At home', when: is('everyday'), items: [
        { key: 'device', type: 'select', label: 'Look at', restructure: true, rebuild: true, options: [{ value: 'bike', label: 'A bicycle brake' }, { value: 'kettle', label: 'A kettle' }, { value: 'phone', label: 'A phone on charge' }] },
        { key: 'view', type: 'select', label: 'Look with', display: true, options: [{ value: 'eye', label: 'Your eyes' }, { value: 'ir', label: 'A thermal camera' }] }] },
      { group: 'The bicycle', when: isDev('bike'), items: [
        { key: 'decel', label: 'Squeeze', min: 1, max: 6, step: 1, fmt: v => SQ[v], restructure: true },
        { key: 'bv', label: 'Speed before braking', min: 3, max: 12, step: 1, unit: 'm/s', fmt: f0, restructure: true },
        { key: 'bm', label: 'Rider and bicycle', min: 50, max: 110, step: 10, unit: 'kg', fmt: f0, restructure: true },
        { key: 'brake', type: 'select', label: 'Brake', restructure: true, options: [{ value: 'disc', label: 'On a thin steel disc' }, { value: 'rim', label: 'On the wheel’s rim' }] }] },
      { group: 'The kettle', when: isDev('kettle'), items: [
        { key: 'kV', label: 'Water', min: 0.3, max: 1.7, step: 0.1, unit: 'litres', fmt: f1, restructure: true },
        { key: 'kP', label: 'Power', min: 1000, max: 3000, step: 500, unit: 'W', fmt: f0, restructure: true },
        { key: 'lid', type: 'toggle', label: 'Lid on', restructure: true }] },
      { group: 'The charger', when: isDev('phone'), items: [
        { key: 'charger', type: 'select', label: 'Charger', restructure: true, rebuild: true, options: [{ value: 'old', label: 'Old and heavy' }, { value: 'std', label: 'Ordinary' }, { value: 'gan', label: 'Small and new' }] },
        { key: 'cW', label: 'Charges at', min: 5, max: 25, step: 5, unit: 'W', fmt: f0, restructure: true, when: S => S.p.charger !== 'old' }] }
    ],
    setup,
    step,
    drawStage, onDrag, bloom: false,
    onPointer(S, x, y, down, type) { if (type === 'pointerdown' && window.KITMS) window.KITMS.chipHit(S, x, y); },
    plots: [
      { title: S => ({ forms: 'Where your work went, machine by machine', kinetic: 'Dent against speed', potential: S.p.way === 'band' ? 'Nail against stretch' : 'Nail against height', chain: 'What the battery holds, hour by hour', conserve: 'Height, movement and warmth, stacked', everyday: { bike: 'The movement energy, second by second', kettle: 'The energy from the plug, second by second', phone: 'The energy from the wall, minute by minute' }[S.p.device] })[S.p.setup], draw(S, g) { plot1(S, g); } },
      { title: S => ({ forms: 'What came back', kinetic: 'Dent against mass', potential: S.p.way === 'band' ? 'Nail against stored energy' : 'Nail against mass', chain: 'Where all the sunlight is now', conserve: 'Where it turns back, each time', everyday: 'Where it went, and your three machines' })[S.p.setup], draw(S, g) { plot2(S, g); } }
    ],
    readouts,
    equation,
    eqNote: S => { const n = EQ_NOTE[S.p.setup]; return typeof n === 'function' ? n(S) : n; },
    problems: [
      { source: 'NGSS MS-PS3-5 · CAST pattern: accounting for energy',
        q: 'You do 40 J of work on the crank, and 14 J of it raises the 5 kg weight. How much energy left as warmth on the way?',
        params: preset({ dev: 'lift', turns: 20, auto: 'turn' }),
        predict: { label: 'warmth', unit: 'J', tol: 0.02 },
        measure: S => crankRun('lift', 20).warm,
        working: 'None of it can vanish. 40 J went in and 14 J is now height, so 40 − 14 = <b>26 J</b> became warmth in the crank, the wires and the winch.' },
      { source: 'NGSS MS-PS3-1 · CAST pattern: reading a relationship from data',
        q: 'Dent a block at 0.8 m/s and another at 2.4 m/s, both with 300 g. That is three times as fast. How many times as deep is the second dent?',
        params: preset({ setup: 'kinetic', v: 0.8 }),
        predict: { label: 'deep dent ÷ shallow dent', unit: 'times', tol: 0.05 },
        measure: S => gliderRun({ m: 0.3, v: 2.4 }).dent / gliderRun({ m: 0.3, v: 0.8 }).dent,
        working: 'The dents are 21.3 mm and 2.35 mm. 21.3 ÷ 2.35 = <b>about 9 times</b>. Three times the speed carries nine times the energy: 3 × 3.' },
      { source: 'NGSS MS-PS3-1 · CAST pattern: using a relationship to predict',
        q: '300 g at 1.2 m/s makes a 5.3 mm dent. Predict the dent from 600 g at the same speed.',
        params: preset({ setup: 'kinetic', v: 1.2, m: 0.6 }),
        predict: { label: 'dent', unit: 'mm', tol: 0.05 },
        measure: S => gliderRun({ m: 0.6, v: 1.2 }).dent * 1000,
        working: 'Twice the mass at the same speed has twice the energy, so the dent is twice as deep: 2 × 5.3 = <b>10.6 mm</b>. The lab reads 10.7 mm: the air slows the heavier glider a little less.' },
      { source: 'NGSS MS-PS3-2 · CAST pattern: two ways to store the same energy',
        q: 'A 1 kg weight dropped from 40 cm drives a nail about 16 mm. From what height must a 2 kg weight fall to drive it as deep?',
        params: preset({ setup: 'potential' }),
        predict: { label: 'height', unit: 'cm', tol: 0.05 },
        measure: S => 100 * pileRun({ way: 'lift', m: 1, h: 0.4 }).d * (NAIL.F - 2 * G_EARTH) / (2 * G_EARTH),
        working: 'Twice the mass needs half the height for the same energy: 40 ÷ 2 = <b>20 cm</b>. The lab’s own answer is 19 cm, because the heavier one also gives a little more as the nail goes in.' },
      { source: 'NGSS MS-ETS1 · CAST pattern: testing a design against a limit',
        q: 'With this sun (900 W/m²) and the best links, how far may you turn the panel from the sun, in steps of 5°, and still have light at sunrise?',
        params: preset({ setup: 'chain', tilt: 45 }),
        predict: { label: 'largest angle', unit: '°', tol: 0.05 },
        measure: S => { let a = 0; while (nightRun(Object.assign({}, S.p, { setup: 'chain', G: 900, panel: 'mono', batt: 'liion', lamp: 'led', tilt: a + 5 })).lasts >= SOLAR.night) a += 5; return a; },
        working: 'At 25° the lamp lasts 9.8 hours, at 20° it lasts 10.1 hours. So <b>20°</b> is the most.' },
      { source: 'NGSS MS-PS3-5 · CAST pattern: an argument about where energy went',
        q: 'The ball starts 60 cm back with 6.9 J of height energy. A strong magnet over the metal plate brings it to rest, hanging straight down. How much warmth has it made?',
        params: preset({ setup: 'conserve', mag: 'strong' }),
        predict: { label: 'warmth', unit: 'J', tol: 0.03 },
        measure: S => ballRun({ x0: 0.6, push: 0, sail: 0, brake: MAGN.strong, tEnd: 1 }).E0,
        working: 'At rest at the bottom it has no movement energy and no height energy left. The total never changes, so all <b>6.9 J</b> is warmth now, nearly all of it in the plate.' },
      { source: 'NGSS MS-PS3-5 · CAST pattern: reading an energy account',
        q: 'Charge the phone with the ordinary charger until it is full. How much of the energy from the wall became warmth?',
        params: preset({ setup: 'everyday', device: 'phone' }),
        predict: { label: 'warmth', unit: 'Wh', tol: 0.04 },
        measure: S => { const R = phoneRun({ W: 20, cap: 15, charger: 'std' }); return (R.Ein - R.Es) / 3600; },
        working: '17.2 Wh came from the wall and 13.4 Wh is in the battery. 17.2 − 13.4 = <b>3.8 Wh</b> warmed the charger, the cable and the battery.' },
      { source: 'Stretch · beyond this grade: an energy sum',
        q: 'The energy of movement is ½ × mass × speed × speed. Find it for a rider and bicycle of 80 kg at 8 m/s.',
        params: preset({ setup: 'everyday' }),
        predict: { label: 'energy', unit: 'J', tol: 0.02 },
        measure: S => 0.5 * 80 * 8 * 8,
        working: '½ × 80 × 8 × 8 = <b>2560 J</b>. All of it has to go somewhere when the brakes go on: here about 2460 J into the brake.' }
    ],
    walkthrough: [
      { title: 'One arm, six machines', live: true, ask: 'Turn the crank, then move the red plug from machine to machine. What does your work turn into?',
        reveal: '<b>Light, sound, movement, height, chemical energy and warmth.</b> The work was the same. The machine decides the form. Some leaves as warmth every time.', params: preset({}) },
      { title: 'Ask for it back', live: true, ask: 'When the turns are done, tap the green button. Then try the lamp the same way. Which one can pay you back?',
        reveal: '<b>The battery can, and so can the lifted weight. The lamp cannot.</b> A store holds energy where you can fetch it. Light, sound and warmth spread out. The energy still exists, but you cannot gather it.', params: preset({ dev: 'cell', auto: 'turn' }) },
      { title: 'Twice as fast', ask: 'The first block was dented by 300 g at 1.2 m/s. This glider goes twice as fast. Guess the dent before it hits.',
        reveal: '<b>Four times as deep, not twice.</b> That is why a car at twice the speed needs about four times the distance to brake.', params: preset({ setup: 'kinetic' }) },
      { title: 'Straight or bent?', live: true, ask: 'Keep 300 g and send it at 0.8, 1.2, 1.6, 2.0 and 2.4 m/s. Then tap the graph board: do your points make a straight line or a bend?',
        reveal: '<b>No, they bend upward.</b> Each step in speed adds more energy than the step before. Now keep the speed and change the mass: that graph is a straight line.', params: preset({ setup: 'kinetic', v: 0.8 }) },
      { title: 'Energy with nothing moving', ask: 'The weight hangs still. Has it any energy? How could you tell?',
        reveal: '<b>Yes: let it go and it drives a nail.</b> Twice the height drives it twice as deep. A stretched band stores energy too, with next to nothing to lift.', params: preset({ setup: 'potential' }) },
      { title: 'Keep the lamp lit', live: true, ask: 'Left like this, the lamp goes out before sunrise. Pull the panel’s ring until it faces the sun, then tap the green button to start the day. Is it enough?',
        reveal: '<b>Yes: 20° or less from square will do.</b> Then try a filament bulb: equally bright, but most of what it uses becomes warmth, and it goes out in under two hours.', params: preset({ setup: 'chain' }) },
      { title: 'Would you stand there?', ask: 'The ball touches the glass and is only let go. Will the glass survive?',
        reveal: '<b>It survives, with about 2 mm to spare.</b> The ball has no more energy than it began with, so it cannot swing past its start. Give it a push of 0.3 m/s and the glass breaks.', params: preset({ setup: 'conserve' }) },
      { title: 'Find the warmth', ask: 'The rider stops. The thermal camera is on. Where has the movement gone?',
        reveal: '<b>Into the brake disc, now about 35 °C warmer.</b> Look at the kettle and the phone charger too. Nearly every energy story ends in a little warmth, spread out.', params: preset({ setup: 'everyday', view: 'ir' }) }
    ],
    quiz: [
      { q: 'A torch goes dim. What happened to the energy that was in its battery?', options: ['It was used up', 'It became light and then warmth in the room', 'It went back into the battery', 'It turned into nothing'], answer: 1,
        why: 'Energy is never used up. It moved out of the battery and spread out.' },
      { q: 'A scooter goes from 2 m/s to 4 m/s. How does its energy of movement change?', options: ['It stays the same', 'It is 2 times as much', 'It is 4 times as much', 'It is half as much'], answer: 2,
        why: 'Twice the speed means four times the energy, like the dent in the clay.' },
      { q: 'You draw a graph of kinetic energy against speed. What does it look like?', options: ['A straight line going up', 'A line that bends upward', 'A flat line', 'A line that bends downward'], answer: 1,
        why: 'Each extra step in speed adds more energy than the last. Against mass, the graph is a straight line.' },
      { q: 'Which of these has stored energy while nothing is moving?', options: ['A flat, slack rubber band', 'A book on a high shelf', 'A ball lying on the ground', 'An empty battery'], answer: 1,
        why: 'The book can fall. Lifting it stored energy, just like the weight above the nail.' },
      { q: 'A heavy ball is let go from your nose, with no push. It swings back. Why does it not hit you?', options: ['It runs out of energy', 'It is too heavy', 'It cannot rise higher than where it started', 'The air stops it'], answer: 2,
        why: 'It has only the energy it started with, less a little warmth. (Never try it with a push, and keep your head still!)' },
      { q: 'A filament bulb and an LED are equally bright. The bulb uses 7 times as much electricity. Where does the extra go?', options: ['Into brighter light', 'Into warmth', 'It is lost for ever', 'Back to the battery'], answer: 1,
        why: 'Only 5 % of the bulb’s energy becomes light. The rest warms the bulb and the air.' }
    ],
    notes: '<b>Where this shows up.</b><ul>' +
      '<li><b>Roads.</b> At twice the speed a car carries four times the energy, so its brakes must take away four times as much.</li>' +
      '<li><b>Power for the evening.</b> Pumped-water stations lift water uphill when there is plenty of electricity, and let it fall when people need it: the lifted weight, as big as a lake.</li>' +
      '<li><b>Electric cars and trains.</b> They turn the motor backwards to slow down, as you did when you asked for your work back, and put part of the energy in the battery.</li></ul>' +
      '<b>What the lab leaves out.</b> The crank’s drag and the shares that become light, sound or warmth are typical round numbers. The clay and the wood push back with one steady force. The sun stays equally strong for its six hours, and the battery leaks nothing at night. The glider, the weight and the ball are shown slowed down so that you can watch. Grains are a way of counting energy, not things you could see.' +
      '<div class="pyq"><em>Misconception to catch</em> “It ran out of energy.” Energy moves and spreads; it never runs out of the world. Ask where it went.</div>'
  });

  const MODEL = { GLIDE, gliderRun, SOLAR, nightRun, CRANK, DEVS, crankRun, NAIL, BAND, pileRun, BALL, ballRun, kettleRun, bikeRun, phoneRun, PLANETS, PANELS, BATTS, LAMPS, BRAKES, CHARGERS, chainNow, nailOf, gapOf, smashes, hitT, PREDICT, SETUPS, BASE: () => preset({}) };
  L.models = L.models || {};
  L.models['g6c-energy-chain'] = MODEL;
})(window.InsightLab);
