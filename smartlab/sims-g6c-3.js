/* ============================================================
   GRADE 6 · UNIT C · ENERGY, HEAT AND THERMAL SYSTEMS
   6C-3  The Heat Transfer Bench — Conduction, Convection, Radiation
   (C3.1 Energy flows hot to cold; C3.2 Conduction; C3.3 Convection;
    C3.4 Radiation; C3.5 Conductors and insulators; C3.6 Thermal equilibrium)

   Six benches, one energy ledger each:
     direction   — two blocks pressed together on a heat-flux sensor: the flow
                   always runs from the hotter to the colder, whichever side is
                   which; "cold" never flows anywhere.
     conduction  — Ingen-Housz's rods (1789): six rods of real metals and glass
                   and wood, wax beads along each, one end in a hot bath. The
                   heat equation with side losses runs on every rod; the melted
                   lengths squared come out in the ratio of the conductivities.
     convection  — a glass tank of water with a heater: a 2D Boussinesq flow
                   (vorticity–stream function) carries warm water up and dye
                   with it. Heat it from the top and nothing turns over.
     radiation   — Leslie's cube (1804): one hot cube, four faces, a thermopile
                   that reads εσ(T⁴ − T₀⁴); the thermal camera sees the same.
     materials   — why metal feels colder than wood at the same temperature
                   (contact temperature from effusivity), and the ice-melting
                   blocks: aluminium against plastic.
     equilibrium — the method of mixtures in a cup that leaks: heat lost by the
                   hot equals heat gained by the cold, and both end at one
                   temperature.
   Registration and every model load without a page (the tests run them in a
   bare VM); only the drawing uses window.G6C, MEAS, BENCH, R3, RX and KITMS.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
  const kit = () => window.KITMS, ART = () => window.G6C;
  const SIGMA = 5.670374e-8, T0K = 273.15;

  /* real room-temperature properties: k W/m·K, ρ kg/m³, c J/kg·K */
  const MAT = {
    copper: { name: 'copper', k: 401, rho: 8960, c: 385, colour: '#D2793F', eps: 0.05 },
    alu: { name: 'aluminium', k: 237, rho: 2700, c: 897, colour: '#C9D0D8', eps: 0.09 },
    brass: { name: 'brass', k: 109, rho: 8530, c: 380, colour: '#D9A441', eps: 0.06 },
    steel: { name: 'stainless steel', k: 16, rho: 8000, c: 500, colour: '#9AA3AE', eps: 0.16 },
    iron: { name: 'iron', k: 80, rho: 7870, c: 450, colour: '#7A7F88', eps: 0.3 },
    glass: { name: 'glass', k: 1.0, rho: 2500, c: 840, colour: '#BFE2F5', eps: 0.92 },
    granite: { name: 'granite', k: 2.8, rho: 2700, c: 790, colour: '#8E8A86', eps: 0.9 },
    acrylic: { name: 'acrylic plastic', k: 0.19, rho: 1180, c: 1470, colour: '#2F3744', eps: 0.9 },
    wood: { name: 'pine wood', k: 0.12, rho: 500, c: 1700, colour: '#B98A4A', eps: 0.9 },
    foam: { name: 'polystyrene foam', k: 0.033, rho: 25, c: 1300, colour: '#ECEEF0', eps: 0.9 },
    water: { name: 'water', k: 0.6, rho: 998, c: 4186, colour: '#5FA8E8', eps: 0.96 },
    skin: { name: 'skin', k: 0.37, rho: 1100, c: 3400 }
  };
  const eff = m => Math.sqrt(m.k * m.rho * m.c);                     // thermal effusivity, J/(m²·K·s^½)

  /* ============================================================
     DIRECTION — two blocks on a heat-flux sensor
     ============================================================ */
  const CONTACT = { paste: { G: 4.0, name: 'thermal paste' }, dry: { G: 0.8, name: 'dry metal on metal' }, card: { G: 0.06, name: 'a card between them' } };
  function blocksRun(o) {
    // o = { mA, TA, matA, mB, TB, matB, contact }: two lumped blocks, conductance G between, each losing to a 20 °C room
    const A = MAT[o.matA], B = MAT[o.matB], CA = o.mA * A.c, CB = o.mB * B.c, G = CONTACT[o.contact].G;
    const hA = m => 10 * 6 * Math.pow(m / 2700, 2 / 3);                           // 10 W/m²K over a cube's surface
    const LA = hA(o.mA) * 0.3, LB = hA(o.mB) * 0.3;                                 // the faces not touching, insulated base: 30 % exposed
    let TA = o.TA, TB = o.TB, Q = 0, t = 0;
    const rows = [], dt = 0.5;
    for (let i = 0; i <= 2400; i++) {
      const q = G * (TA - TB);
      if (i % 4 === 0) rows.push({ t, TA, TB, q, Q });
      TA += (-q - LA * (TA - 20)) / CA * dt; TB += (q - LB * (TB - 20)) / CB * dt; Q += q * dt; t += dt;
    }
    return { rows, CA, CB, G, Tmix: (CA * o.TA + CB * o.TB) / (CA + CB) };
  }

  /* ============================================================
     CONDUCTION — Ingen-Housz's rods: the fin equation on each rod
     ============================================================ */
  const RODS = ['copper', 'alu', 'brass', 'iron', 'steel', 'glass', 'wood'];
  const ROD = { L: 0.60, n: 121, dip: 0.03 };                        // 60 cm rods, 3 cm in the bath
  function rodsRun(o) {
    // o = { Tb, d (mm), h (W/m²K), Tw (wax melt °C), tEnd }: ρc ∂T/∂t = k ∂²T/∂x² − (hP/A)(T − Ta), T = Tb in the bath
    const d = o.d / 1000, PA = 4 / d, Ta = 20, dx = ROD.L / (ROD.n - 1), tEnd = o.tEnd || 900;
    const out = {};
    RODS.forEach(key => {
      const M = MAT[key], a = M.k / (M.rho * M.c), loss = o.h * PA / (M.rho * M.c);
      const dt = Math.min(0.5, 0.4 * dx * dx / a), T = new Float64Array(ROD.n).fill(Ta), T2 = new Float64Array(ROD.n);
      const frames = []; let t = 0, next = 0;
      const melt = () => { for (let i = ROD.n - 1; i >= 0; i--) if (T[i] >= o.Tw) return i < ROD.n - 1 ? (i + (T[i] - o.Tw) / Math.max(1e-9, T[i] - T[i + 1])) * dx : i * dx; return 0; };
      while (t <= tEnd + 1e-9) {
        if (t >= next - 1e-9) { frames.push({ t, T: Float64Array.from(T), x: melt() }); next += 5; }
        for (let i = 0; i < ROD.n; i++) {
          if (i * dx <= ROD.dip) { T2[i] = o.Tb; continue; }
          const l = T[i - 1], r = i < ROD.n - 1 ? T[i + 1] : T[i - 1];          // the far end insulated
          T2[i] = T[i] + dt * (a * (l - 2 * T[i] + r) / (dx * dx) - loss * (T[i] - Ta));
        }
        T.set(T2); t += dt;
      }
      const m = Math.sqrt(o.h * PA / M.k), xs = Math.max(0, Math.log((o.Tb - Ta) / (o.Tw - Ta)) / m) + ROD.dip;
      out[key] = { frames, xSteady: Math.min(ROD.L, xs), m };
    });
    return out;
  }
  const rodFrame = (R, t) => R.frames[clamp(Math.round(t / 5), 0, R.frames.length - 1)];

  /* ============================================================
     CONVECTION — a 2D Boussinesq tank: vorticity, stream function, temperature
     ============================================================ */
  const TANK = { W: 0.30, H: 0.18, D: 0.05, nx: 80, ny: 48 };
  const LIQS = { water: { nu: 1.0e-6, kappa: 1.43e-7, beta: 2.1e-4, rhoc: 998 * 4186, name: 'water' }, glycerol: { nu: 9.0e-5, kappa: 0.95e-7, beta: 5.0e-4, rhoc: 1221 * 2620, name: 'syrupy glycerol' } };
  const NU_GRID = 4.0e-6, KA_GRID = 1.0e-6;                          // the little mixing a 4 mm grid cannot follow
  function rngT(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100003) / 100003; }; }
  const heaterX = pos => pos === 'left' ? 0.0403 : TANK.W / 2, heaterZ = pos => pos === 'top' ? TANK.H - 0.013 : 0.009;
  function tankNew(o) {
    // temperature in nx × ny cells; stream function and spin at the (nx+1) × (ny+1) corners, so the flow
    // through every cell face balances exactly and no energy is made or lost by the arithmetic
    const nc = TANK.nx * TANK.ny, nn = (TANK.nx + 1) * (TANK.ny + 1), H = [], cx = heaterX(o.pos) / TANK.W * TANK.nx, cz = heaterZ(o.pos) / TANK.H * TANK.ny;
    for (let j = 0; j < TANK.ny; j++) for (let i = 0; i < TANK.nx; i++) if (Math.abs(i + 0.5 - cx) < 5 && Math.abs(j + 0.5 - cz) < 1.1) H.push(j * TANK.nx + i);
    return { o, H, T: new Float64Array(nc).fill(o.T0 == null ? 20 : o.T0), T2: new Float64Array(nc), w: new Float64Array(nn), w2: new Float64Array(nn), psi: new Float64Array(nn), t: 0, heat: 0, lost: 0, umax: 0, dye: [], r: rngT(o.seed || 3), owed: 0, ev: {} };
  }
  /* the water's velocity at a point (m from the left wall, m above the floor) */
  function tankVel(K, x, z) {
    const nx = TANK.nx, N = nx + 1, dx = TANK.W / nx, dz = TANK.H / TANK.ny, i = clamp(Math.floor(x / dx), 0, nx - 1), j = clamp(Math.floor(z / dz), 0, TANK.ny - 1), a = clamp(x / dx - i, 0, 1), b = clamp(z / dz - j, 0, 1), k = j * N + i, p = K.psi;
    return [((p[k + N] - p[k]) * (1 - a) + (p[k + N + 1] - p[k + 1]) * a) / dz, -((p[k + 1] - p[k]) * (1 - b) + (p[k + N + 1] - p[k + N]) * b) / dx];
  }
  function tankT(K, x, z) {
    const nx = TANK.nx, u = clamp(x / TANK.W * nx - 0.5, 0, nx - 1.001), v = clamp(z / TANK.H * TANK.ny - 0.5, 0, TANK.ny - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * nx + i, T = K.T;
    return (T[k] * (1 - a) + T[k + 1] * a) * (1 - b) + (T[k + nx] * (1 - a) + T[k + nx + 1] * a) * b;
  }
  function tankStep(K, dt) {
    const L1 = LIQS[K.o.liq], d = Math.min(TANK.W / TANK.nx, TANK.H / TANK.ny), nu = L1.nu + NU_GRID, dmax = Math.min(0.2 * d * d / nu, 0.35 * d / Math.max(1e-6, K.umax));
    const n = Math.max(1, Math.ceil(dt / dmax)); for (let i = 0; i < n; i++) tankStep1(K, dt / n);
  }
  const lim = (a, b) => a * b <= 0 ? 0 : 2 * a * b / (a + b);          // van Leer: a sharp edge stays sharp and never overshoots
  function tankStep1(K, dt) {
    const o = K.o, Lq = LIQS[o.liq], nx = TANK.nx, ny = TANK.ny, N = nx + 1, dx = TANK.W / nx, dz = TANK.H / ny, nu = Lq.nu + NU_GRID, ka = Lq.kappa + KA_GRID, gb = 9.81 * Lq.beta, drag = 12 * Lq.nu / (TANK.D * TANK.D);
    const { T, T2, w, w2, psi } = K, ix = 1 / (dx * dx), iz = 1 / (dz * dz), c0 = 1 / (2 * ix + 2 * iz);
    for (let it = 0, m = o.liq === 'water' ? 14 : 6; it < m; it++) for (let j = 1; j < ny; j++) for (let i = 1, k = j * N + 1; i < nx; i++, k++) psi[k] += 1.85 * (((psi[k - 1] + psi[k + 1]) * ix + (psi[k - N] + psi[k + N]) * iz + w[k]) * c0 - psi[k]);
    for (let i = 0; i <= nx; i++) { w[i] = -2 * psi[N + i] * iz; w[ny * N + i] = 0; }                 // the floor grips the water, the surface does not
    for (let j = 0; j <= ny; j++) { w[j * N] = -2 * psi[j * N + 1] * ix; w[j * N + nx] = -2 * psi[j * N + nx - 1] * ix; }
    let um = 0;
    for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) {
      const k = j * N + i, c = j * nx + i, u = (psi[k + N] - psi[k - N]) / (2 * dz), v = -(psi[k + 1] - psi[k - 1]) / (2 * dx), s = u * u + v * v; if (s > um) um = s;
      const adv = (u > 0 ? w[k] - w[k - 1] : w[k + 1] - w[k]) / dx * u + (v > 0 ? w[k] - w[k - N] : w[k + N] - w[k]) / dz * v;
      const lap = (w[k - 1] - 2 * w[k] + w[k + 1]) * ix + (w[k - N] - 2 * w[k] + w[k + N]) * iz;
      w2[k] = w[k] + dt * (-adv + nu * lap - drag * w[k] + gb * (T[c] + T[c - nx] - T[c - 1] - T[c - nx - 1]) / (2 * dx));
    }
    for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) w[j * N + i] = w2[j * N + i];
    // energy: what leaves one cell enters the next
    T2.set(T);
    for (let j = 0; j < ny; j++) for (let i = 1; i < nx; i++) {
      const c = j * nx + i, k = j * N + i, u = (psi[k + N] - psi[k]) / dz, up = u > 0 ? c - 1 : c, dn = u > 0 ? c : c - 1, far = u > 0 ? (i > 1 ? c - 2 : c - 1) : (i < nx - 1 ? c + 1 : c);
      const f = (u * (T[up] + 0.5 * (1 - Math.abs(u) * dt / dx) * lim(T[up] - T[far], T[dn] - T[up])) - ka * (T[c] - T[c - 1]) / dx) * dt / dx; T2[c - 1] -= f; T2[c] += f;
    }
    for (let j = 1; j < ny; j++) for (let i = 0; i < nx; i++) {
      const c = j * nx + i, k = j * N + i, v = -(psi[k + 1] - psi[k]) / dx, up = v > 0 ? c - nx : c, dn = v > 0 ? c : c - nx, far = v > 0 ? (j > 1 ? c - 2 * nx : c - nx) : (j < ny - 1 ? c + nx : c);
      const f = (v * (T[up] + 0.5 * (1 - Math.abs(v) * dt / dz) * lim(T[up] - T[far], T[dn] - T[up])) - ka * (T[c] - T[c - nx]) / dz) * dt / dz; T2[c - nx] -= f; T2[c] += f;
    }
    const Cc = Lq.rhoc * dx * dz * TANK.D, per = o.P / K.H.length;
    for (let i = 0, c = (ny - 1) * nx; i < nx; i++, c++) { const q = 12 * dx * TANK.D * (T[c] - 20); T2[c] -= q * dt / Cc; K.lost += q * dt; }
    K.H.forEach(c => { T2[c] += per * dt / Cc; }); K.heat += o.P * dt;
    K.T = T2; K.T2 = T; K.t += dt; K.umax = Math.sqrt(um);
    // a crystal of purple dye beside the heater dissolves for two minutes; its dye goes only where the water goes
    const r = K.r, hx = heaterX(o.pos), hz = heaterZ(o.pos); if (K.t < 130) K.owed += dt * 14;
    while (K.owed >= 1 && K.dye.length < 1800) { K.owed--; K.dye.push([hx + (r() - 0.5) * 0.034, hz + 0.004 + r() * 0.004]); }
    const s = Math.sqrt(2 * 2.5e-8 * dt) * 3.4;
    K.dye.forEach(p => { const v = tankVel(K, p[0], p[1]), m = tankVel(K, p[0] + v[0] * dt / 2, p[1] + v[1] * dt / 2); p[0] = clamp(p[0] + m[0] * dt + (r() - 0.5) * s, 0.002, TANK.W - 0.002); p[1] = clamp(p[1] + m[1] * dt + (r() - 0.5) * s, 0.002, TANK.H - 0.002); });
    // what has happened so far, read off the dye itself
    const E = K.ev, D = K.dye, some = f => { let n = 0; for (const p of D) if (f(p) && ++n > 5) return true; return false; };
    if (o.pos !== 'top') { if (!E.top && some(p => p[1] > TANK.H * 0.88)) E.top = K.t; if (E.top && !E.far && some(p => p[0] > TANK.W * 0.86)) E.far = K.t; if (E.far && !E.loop && some(p => p[0] > TANK.W * 0.6 && p[1] < TANK.H * 0.3)) E.loop = K.t; }
  }
  const PROBE = { x: TANK.W - 0.014, top: TANK.H - 0.014, bot: 0.014 };  // where the two thermometers really hang
  function tankStats(K) {
    let all = 0; for (let k = 0; k < K.T.length; k++) all += K.T[k];
    return { top: tankT(K, PROBE.x, PROBE.top), bot: tankT(K, PROBE.x, PROBE.bot), mean: all / K.T.length, umax: K.umax || 0, C: LIQS[K.o.liq].rhoc * TANK.W * TANK.H * TANK.D };
  }

  /* ============================================================
     RADIATION — Leslie's cube and a thermopile
     ============================================================ */
  const FACES = { black: { name: 'matt black paint', eps: 0.95, line: '#B79BFF', colour: '#16181C' }, white: { name: 'white paint', eps: 0.91, line: '#FFFFFF', colour: '#F2F2EE' }, dull: { name: 'dull aluminium', eps: 0.20, line: '#45C4DE', colour: '#A8AFB8' }, shiny: { name: 'polished aluminium', eps: 0.05, line: '#FFD36B', colour: '#E4E9EF' } };
  const LESLIE = { side: 0.10, det: 4e-4, sens: 0.11 };            // a 10 cm cube; a 2 cm × 2 cm thermopile giving 0.11 mV per mW
  function leslie(o) {
    // o = { Tw (°C), face, d (m), Troom }: the face's net radiance to the detector, as a disc source seen at distance d
    const F = FACES[o.face], T = o.Tw + T0K, Tr = (o.Troom == null ? 20 : o.Troom) + T0K;
    const M = F.eps * SIGMA * (Math.pow(T, 4) - Math.pow(Tr, 4));              // W/m² leaving net, as exitance
    const A = LESLIE.side * LESLIE.side, view = A / (Math.PI * (o.d * o.d + A / Math.PI));   // a disc of the face's area, on axis
    const P = M * view * LESLIE.det;                                            // W on the thermopile
    return { M, P, mV: P * 1000 * LESLIE.sens, view };
  }

  /* ============================================================
     MATERIALS — touch, and the ice-melting blocks
     ============================================================ */
  const contactT = (mA, TA, mB, TB) => (eff(mA) * TA + eff(mB) * TB) / (eff(mA) + eff(mB));
  const FILM = 1.0e-4;                                              // a 0.1 mm film of meltwater between the ice and the block
  const PLATE = { nr: 18, nz: 7, a: Math.sqrt(4e-4 / Math.PI), b: 0.0508, h: 0.02, probe: 0.044 };
  function iceBlock(o) {
    // o = { mat, Troom, tEnd }: a 2 cm thick block, 81 cm² of face, with a 10 g ice cube (0 °C) on 4 cm² of it.
    // Heat reaches the ice from the whole block, so it must travel inward: rings (r) × layers (z), explicit in time.
    const M = MAT[o.mat], { nr, nz, a, b, h } = PLATE, dr = a / 4, dz = h / nz, al = M.k / (M.rho * M.c), mIce = 0.010, tEnd = o.tEnd || 1200, n = nr * nz;
    const dt = Math.min(0.5, 0.2 * Math.min(dr, dz) ** 2 / al), T = new Float64Array(n).fill(o.Troom), D = new Float64Array(n), A = i => Math.PI * ((i + 1) ** 2 - i * i) * dr * dr, ip = Math.min(nr - 1, Math.floor(PLATE.probe / dr));
    const rows = []; let t = 0, melted = 0, next = 0, out = 0, air = 0, tMelt = null;
    const Gr = i => M.k * TAU * (i + 1) * dr * dz / dr, Cc = i => M.rho * M.c * A(i) * dz, gz = i => M.k * A(i) / dz, gi = i => A(i) / (dz / (2 * M.k) + FILM / 0.6);
    const GR = [], GZ = [], CC = [], GI = [], HA = []; for (let i = 0; i < nr; i++) { GR.push(Gr(i)); GZ.push(gz(i)); CC.push(Cc(i)); GI.push(i < 4 ? gi(i) : 0); HA.push(i < 4 ? 0 : 8 * A(i)); }
    const Hs = 8 * TAU * nr * dr * dz;
    while (t <= tEnd + 1e-9) {
      if (t >= next - 1e-9) { rows.push({ t, melted: Math.min(mIce, melted), Ttop: T[(nz - 1) * nr + ip], Tice: T[(nz - 1) * nr] }); next += 5; }
      if (melted >= mIce) { t = next; continue; }
      D.fill(0); let q = 0;
      for (let j = 0; j < nz; j++) for (let i = 0; i < nr; i++) {
        const k = j * nr + i; if (i < nr - 1) { const f = GR[i] * (T[k] - T[k + 1]); D[k] -= f; D[k + 1] += f; } else { const f = Hs * (o.Troom - T[k]); D[k] += f; air += f * dt; }
        if (j < nz - 1) { const f = GZ[i] * (T[k] - T[k + nr]); D[k] -= f; D[k + nr] += f; }
        else { const f = GI[i] * T[k]; D[k] -= f; q += f; const g = HA[i] * (o.Troom - T[k]); D[k] += g; air += g * dt; }
      }
      for (let k = 0; k < n; k++) T[k] += D[k] * dt / CC[k % nr];
      q = Math.max(0, q); out += q * dt; melted += (q + 8 * 5 * 4e-4 * Math.max(0, o.Troom)) * dt / 334000; t += dt;   // plus what the air hands the cube itself
      if (melted >= mIce && tMelt == null) tMelt = t;
    }
    let left = 0; for (let k = 0; k < n; k++) left += (o.Troom - T[k]) * CC[k % nr];
    return { rows, tMelt, mIce, out, air, gave: left };
  }

  /* ============================================================
     EQUILIBRIUM — the method of mixtures in a leaky cup
     ============================================================ */
  const CUPS = { foam: { name: 'foam cup with a lid', UA: 0.05, C: 6 }, glass: { name: 'glass beaker', UA: 0.45, C: 90 }, steel: { name: 'steel mug', UA: 0.8, C: 150 } };
  const RCUP = 0.048, RCAN = 0.030, UW = 300;                       // the cup, the can standing in it, and still water against thin metal (W/m²K)
  function mixGeom(o) {
    // how high the water stands, and how much metal the two share
    if (o.add === 'cold') { const lv = o.mH / 998 / (Math.PI * (RCUP * RCUP - RCAN * RCAN)), can = o.mC / 998 / (Math.PI * RCAN * RCAN), wet = Math.min(lv, can + 0.0005); return { level: lv, can, area: TAU * RCAN * wet + Math.PI * RCAN * RCAN }; }
    const V = o.mC / MAT[o.add].rho, side = Math.min(0.062, 1.35 * Math.cbrt(V)), ht = V / (side * side), lv = (o.mH / 998 + V) / (Math.PI * RCUP * RCUP), wet = Math.min(lv, ht); return { level: lv, side, ht, area: 4 * side * wet + (lv > ht ? side * side : 0) };
  }
  function mixRun(o) {
    // o = { mH, TH, add ('cold' = cold water in a thin metal can | a block's material), mC, TC, cup, tEnd }: two bodies joined by the
    // surface they share, the cup losing to the room
    const cH = 4186, cC = o.add === 'cold' ? 4186 : MAT[o.add].c, CH = o.mH * cH + CUPS[o.cup].C, CC = o.mC * cC, geo = mixGeom(o), G = (o.add === 'cold' ? UW : 2 * UW) * geo.area, UA = CUPS[o.cup].UA;
    let TH = o.TH, TC = o.TC, t = 0, lostH = 0, gainC = 0, toRoom = 0, tEq = null; const rows = [], dt = 0.05, tEnd = o.tEnd || 900;
    for (let i = 0; t <= tEnd + 1e-9; i++) {
      if (i % 20 === 0) rows.push({ t, TH, TC, lostH, gainC, toRoom });
      const q = G * (TH - TC), l = UA * (TH - 20);
      TH += (-q - l) / CH * dt; TC += q / CC * dt; lostH += (q + l) * dt; gainC += q * dt; toRoom += l * dt; t += dt;
      if (tEq == null && Math.abs(TH - TC) < 1) tEq = t;
    }
    return { rows, CH, CC, G, geo, tEq, Tideal: (CH * o.TH + CC * o.TC) / (CH + CC) };
  }

  const MODEL0 = { MAT, eff, CONTACT, blocksRun, RODS, ROD, rodsRun, rodFrame, TANK, LIQS, PROBE, tankNew, tankStep, tankStats, tankVel, tankT, FACES, LESLIE, leslie, contactT, iceBlock, CUPS, mixRun, mixGeom, SIGMA };

  /* ============================================================
     SET-UPS, STATE
     ============================================================ */
  const SETUPS = [
    { value: 'direction', label: 'Which way does the energy go?', teaches: ['C3.1'] },
    { value: 'conduction', label: 'Ingen-Housz’s rods: conduction', teaches: ['C3.2'] },
    { value: 'convection', label: 'A tank of water: convection', teaches: ['C3.3'] },
    { value: 'radiation', label: 'Leslie’s cube: radiation', teaches: ['C3.4'] },
    { value: 'materials', label: 'Metal feels colder: conductors and insulators', teaches: ['C3.5'] },
    { value: 'equilibrium', label: 'Mix them: thermal equilibrium', teaches: ['C3.6'] }
  ];
  const BASE = {
    setup: 'conduction', view: 'eye',
    matA: 'alu', mA: 0.5, TA: 80, matB: 'copper', mB: 0.5, TB: 10, contact: 'paste',
    Tb: 95, d: 6, h: 10, wax: 58,
    P: 30, pos: 'left', liq: 'water', show: 'dye',
    Tw: 90, face: 'black', dist: 0.10, Troom: 20,
    mat1: 'alu', mat2: 'acrylic', Tr: 20,
    mH: 0.1, TH: 80, add: 'cold', mC: 0.1, TC: 20, cup: 'foam'
  };
  function preset(o) { return Object.assign({}, BASE, o); }
  const is = (...v) => S => v.indexOf(S.p.setup) >= 0;
  const END = { direction: 1200, conduction: 1800, materials: 1200, equilibrium: 900 };
  /* how fast the clock runs: whatever the settings, the change being taught takes 10 to 25 s to watch */
  function rateOf(S) {
    const p = S.p;
    if (p.setup === 'conduction') return 40;
    if (p.setup === 'materials') return 10;
    if (p.setup === 'convection') return 8;
    const R = runOf(S); return p.setup === 'direction' ? clamp(0.28 / (R.G * (1 / R.CA + 1 / R.CB)), 2, 40) : clamp((R.tEq || 900) / 15, 5, 40);
  }
  const FACE_ORDER = ['black', 'white', 'dull', 'shiny'];
  const WAXES = { 34: 'cocoa butter (34 °C)', 58: 'paraffin wax (58 °C)', 63: 'beeswax (63 °C)' };

  function runOf(S) {
    const p = S.p;
    let key, f;
    if (p.setup === 'direction') { key = ['d', p.matA, p.mA, p.TA, p.matB, p.mB, p.TB, p.contact]; f = () => blocksRun({ mA: p.mA, TA: p.TA, matA: p.matA, mB: p.mB, TB: p.TB, matB: p.matB, contact: p.contact }); }
    else if (p.setup === 'conduction') { key = ['c', p.Tb, p.d, p.h, p.wax]; f = () => rodsRun({ Tb: p.Tb, d: p.d, h: p.h, Tw: p.wax, tEnd: 1800 }); }
    else if (p.setup === 'materials') { key = ['m', p.mat1, p.mat2, p.Tr]; f = () => ({ a: iceBlock({ mat: p.mat1, Troom: p.Tr, tEnd: 1200 }), b: iceBlock({ mat: p.mat2, Troom: p.Tr, tEnd: 1200 }) }); }
    else if (p.setup === 'equilibrium') { key = ['e', p.mH, p.TH, p.add, p.mC, p.TC, p.cup]; f = () => mixRun({ mH: p.mH, TH: p.TH, add: p.add, mC: p.mC, TC: p.TC, cup: p.cup, tEnd: END.equilibrium }); }
    else return null;
    key = key.join('|');
    if (S._run && S._run.key === key) return S._run.R;
    S._run = { key, R: f() }; return S._run.R;
  }
  const rowNear = (rows, t) => { let lo = 0, hi = rows.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (rows[m].t <= t) lo = m; else hi = m; } return rows[lo]; };

  function setup(S) {
    const p = S.p;
    if (p.matA === p.matB && p.mA === p.mB && p.TA === p.TB) p.TB = p.TA - 1;          // two identical blocks at one temperature teach nothing: offset one by a degree
    if (p.mat1 === p.mat2) p.mat2 = p.mat1 === 'alu' ? 'acrylic' : 'alu';
    S.ts = 0; S.ta = 0; S.owe = 0; S._run = null; S.tankRows = [];
    S.tank = p.setup === 'convection' ? tankNew({ liq: p.liq, P: p.P, pos: p.pos, seed: 3 }) : null;
    // the faces already measured stay on the graph while the cube is turned; a new bench condition clears them
    const cond = [p.Tw, p.dist, p.Troom].join(); if (!S.t || S.cond !== cond || p.setup !== 'radiation') { S.cond = cond; S.seenF = {}; }
    const fresh = !S.t || S.camFor !== p.setup; if (S.mv == null || fresh) S.mv = 0;
    if (p.setup === 'radiation' && fresh && p.face === 'black') S.seenF.black = S.mv = leslie({ Tw: p.Tw, face: 'black', d: p.dist, Troom: p.Troom }).mV;   // the question gives the black face's reading, so the meter shows it
    const H = { direction: [-1.5, 0.36], conduction: [-1.22, 0.56], convection: [-1.55, 0.16], radiation: [-0.80, 0.36], materials: [-1.57, 0.5], equilibrium: [-1.57, 0.3] }[p.setup];
    if (!S.cam || S.camFor !== p.setup) {
      S.cam = Camera({ theta: H[0], phi: H[1], dist: 0.8, target: [0, 0, 0.05], fov: 0.72 });
      S.cam.minDist = 0.3; S.cam.maxDist = 4; S.camFor = p.setup; S._nar = null;
    }
  }
  /* before the clock starts: the two blocks are pushed together (JOIN); the fingers touch both blocks while both
     are still at room temperature, then lift, and only then the ice comes down (LIFT, ICE). So the skin is
     compared on blocks at ONE temperature: a finger left on while the ice cooled the metal would teach the
     very mistake this experiment is here to undo. Nothing is shown before the student has guessed. */
  const JOIN = 0.9, LAND = 0.5, LIFT = 4.6, ICE = 5.8;
  const touch = (S, k) => 33 + (contactT(MAT.skin, 33, MAT[k], S.p.Tr) - 33) * clamp(((S.ta || 0) - LAND) / 0.8, 0, 1);      // at first touch, and kept
  const skinNow = (S, k) => S.ta < LIFT ? touch(S, k) : 33 + (touch(S, k) - 33) * Math.exp(-(S.ta - LIFT) / 9);              // the skin warms up again once it is lifted
  /* two things in contact have met once; what the room does to them afterwards does not undo it */
  const metAt = S => { const R = runOf(S); if (S.p.setup === 'equilibrium') return R.tEq; if (R.tMeet === undefined) { const r = R.rows.find(q => Math.abs(q.TA - q.TB) < 1.5); R.tMeet = r ? r.t : null; } return R.tMeet; };
  const liq = p => p.liq === 'glycerol' ? 'glycerol' : 'water';
  const PLACE = 1.8;                                                // seconds to lower the can or the block in, before the clock starts
  function step(S, dt) {
    const p = S.p; S.ta = (S.ta || 0) + dt;
    if (p.setup === 'convection' && S.tank) {
      S.owe = Math.min(0.6, S.owe + dt * rateOf(S)); while (S.owe >= 0.1 - 1e-9) { S.owe -= 0.1; tankStep(S.tank, 0.1); }
      const st = tankStats(S.tank), R = S.tankRows; if (!R.length || S.tank.t - R[R.length - 1].t > 0.95) R.push({ t: S.tank.t, top: st.top, bot: st.bot }); if (R.length > 2500) R.shift();
      S.ts = S.tank.t; return;
    }
    if (p.setup === 'radiation') {                                  // a thermopile takes a second or two to settle
      const v = leslie({ Tw: p.Tw, face: p.face, d: p.dist, Troom: p.Troom }).mV; S.mv += (v - S.mv) * (1 - Math.exp(-dt / 0.55)); if (Math.abs(S.mv - v) < 0.01 * Math.max(0.3, Math.abs(v))) { S.mv = v; S.seenF[p.face] = v; } return;
    }
    if (S.ta < ({ equilibrium: PLACE, direction: JOIN, materials: ICE }[p.setup] || 0)) return;
    S.ts = Math.min(END[p.setup], S.ts + dt * rateOf(S));
  }

  /* ============================================================
     THE STAGES — drawn in GL3 (docs/GL3_GUIDE.md). Each scene is built once
     per geometry and moved every frame from the run.
     ============================================================ */
  const fJ = J => { const a = Math.abs(J); if (a < 1e-9) return '0 J'; return a >= 1e6 ? (J / 1e6).toFixed(2) + ' MJ' : a >= 1e3 ? (J / 1e3).toFixed(a >= 1e4 ? 1 : 2) + ' kJ' : J.toFixed(a >= 100 ? 0 : 1) + ' J'; };
  const cap = t => t[0].toUpperCase() + t.slice(1);
  const fT = s => s >= 120 ? (s / 60).toFixed(1) + ' min' : s.toFixed(0) + ' s';
  function irOf(S, lo, hi) { return S.p.view === 'ir' ? { lo, hi, room: 20 } : null; }
  /* what each material looks like, for GL3.mat */
  const LOOK = { copper: ['copper'], alu: ['aluminium'], brass: ['brass'], steel: ['steel'], iron: ['iron'], glass: ['glass', { opacity: 0.30 }], granite: ['stone'], acrylic: ['gloss', { color: '#262C38' }], wood: ['wood'], foam: ['foam'] };
  const look = (K, k) => K.mat(LOOK[k][0], LOOK[k][1]);
  /* a bare metal hides its temperature from a thermal camera: it shows mostly the room. Black tape does not. */
  const seen = (T, eps) => Math.pow(eps * Math.pow(T + T0K, 4) + (1 - eps) * Math.pow(20 + T0K, 4), 0.25) - T0K;
  const TAPE = { color: '#0D0E11', roughness: 0.95 };
  const hsh = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const BG = '#141A24';
  /* a wall turned on the lathe and cut open toward the student: prof is the closed outline [r, z] of the wall */
  function cutShell(K, prof, mat, half, o) {
    const T = K.T, g = K.group(o), lg = new T.LatheGeometry(prof.concat([prof[0]]).map(q => new T.Vector2(q[0], q[1])), 96, half, TAU - 2 * half), m = K.mat(mat, Object.assign({ side: T.DoubleSide }, (o && o.m) || {}));
    lg.rotateX(Math.PI / 2); K.mesh(lg, m, { in: g });
    [half, -half].forEach(a => { const sh = new T.Shape(prof.map(q => new T.Vector2(q[0], q[1]))), sg = new T.ShapeGeometry(sh), P = sg.attributes.position; for (let i = 0; i < P.count; i++) { const r = P.getX(i), z = P.getY(i); P.setXYZ(i, r * Math.sin(a), -r * Math.cos(a), z); } sg.computeVertexNormals(); K.mesh(sg, m, { in: g }); });
    return g;
  }
  const apart = S => { const u = clamp((S.ta || 0) / JOIN, 0, 1); return 0.020 * (1 - u * u * (3 - 2 * u)); };      // the two blocks slide the last 2 cm together
  function drawDirection(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, R = runOf(S), r = rowNear(R.rows, S.ts), ir = irOf(S, Math.min(p.TA, p.TB, 15) - 5, Math.max(p.TA, p.TB, 25) + 5);
    const side = (m, k) => Math.cbrt(m / MAT[k].rho), sA = side(p.mA, p.matA), sB = side(p.mB, p.matB), sm = Math.min(sA, sB), xA = -0.006 - sA / 2, xB = 0.006 + sB / 2, zb = 0.018, wA = Math.max(0.132, sA + 0.082), wB = Math.max(0.132, sB + 0.082);
    const sc = G.scene(S, ['dir', p.matA, p.mA, p.matB, p.mB, p.contact].join(), K => {
      K.lab({ w: 1.1, d: 0.6 });
      K.box([0.20, 0.13, 0.018], 'foam', { at: [0, 0.01, 0.009], m: { color: '#EDEFF1' } });
      const own = fn => { const n0 = K.root.children.length; const v = fn(); return [v, K.root.children.slice(n0)]; }, sideOf = [K.group(), K.group()];
      const blk = (k, s, x) => { const b = K.box([s, s, s], look(K, k), { at: [x, 0, zb + s / 2], bevel: 0.0016 }); [0.006].forEach(q => K.cyl(0.0022, 0.004, 'rubber', { in: b, at: [0, 0, s / 2 - 0.002] })); return b; };
      const [a, ga] = own(() => blk(p.matA, sA, xA)), [b, gb] = own(() => blk(p.matB, sB, xB)); ga.forEach(o => sideOf[0].add(o)); gb.forEach(o => sideOf[1].add(o)); K.keep(a, sA, sA, sA); K.keep(b, sB, sB, sB);
      // a needle probe in the top of each, wired to its meter
      [[xA, sA, -wA / 1.39], [xB, sB, wB / 1.39]].forEach(([x, s, mx], i) => own(() => { const e = K.probe([x, 0, zb + s - 0.004], [mx > 0 ? 0.25 : -0.25, 0.1, 1], 0.062); K.cable([e, [e[0] + mx * 0.4, 0.03, zb + s + 0.055], [mx * 1.25, 0.03, 0.05], [mx * 1.33, -0.01, 0.03]]); })[1].forEach(o => sideOf[i].add(o)));
      const sen = K.box([0.012, sm * 0.92, sm * 0.92], p.contact === 'card' ? 'paper' : p.contact === 'paste' ? 'plastic' : 'castIron', { at: [0, 0, zb + sm * 0.5], m: { color: p.contact === 'card' ? '#D8C9A4' : '#2C3440' }, bevel: 0.0008 });
      const tape = [[xA, sA], [xB, sB]].map(([x, s], i) => K.box([s * 0.4, 0.0004, s * 0.4], 'matt', { in: sideOf[i], at: [x, -s / 2 - 0.0002, zb + s * 0.5], m: TAPE, bevel: 0 }));
      K.cable([[0, -sm * 0.4, zb + 0.004], [0.004, -0.07, 0.008], [0.0, -0.09, 0.012]], '#8A2D2D');
      const mA = K.meter(MAT[p.matA].name, { at: [-wA, -0.050, 0], rot: [0, 0, 0.30], w: 0.092, h: 0.056 }), mB = K.meter(MAT[p.matB].name, { at: [wB, -0.050, 0], rot: [0, 0, -0.30], w: 0.092, h: 0.056 }), mq = K.meter('ENERGY CROSSING · ' + CONTACT[p.contact].name.toUpperCase(), { at: [0.0, -0.105, 0], w: 0.092, h: 0.044, tilt: 0.85 });
      // the energy itself: grains that cross from hot to cold, as many as the power says
      const zt = zb + Math.max(sA, sB) + 0.013;
      const n = 110, dots = K.swarm(n, 0.0017, 'glow', { m: { color: '#FF8A3C' }, cast: false, seg: 10 }), ar = K.arrow('#FF7A2E', 0.0038);
      return s => {
        const Q = runOf(s), q = rowNear(Q.rows, s.ts), on = s.ta >= JOIN, P = on ? Math.abs(q.q) : 0, f = clamp(P / 280, 0, 1), sg = q.q >= 0 ? 1 : -1, l = 0.012 + 0.078 * f;
        const gap = apart(s); sideOf[0].position.x = -gap; sideOf[1].position.x = gap;
        a.userData.temp = seen(q.TA, MAT[p.matA].eps); b.userData.temp = seen(q.TB, MAT[p.matB].eps); sen.userData.temp = on ? (q.TA + q.TB) / 2 : 20; tape[0].userData.temp = q.TA; tape[1].userData.temp = q.TB;
        P > 0.05 ? ar.set([-sg * l, -0.012, zt], [sg * l, -0.012, zt]) : ar.set([0, 0, -1], [0, 0, -1.001]);
        const vis = P < 0.05 ? 0 : Math.max(1, Math.round(f * n)), x0 = -(sg > 0 ? sA : sB) * 0.95, x1 = (sg > 0 ? sB : sA) * 0.95;
        for (let i = 0; i < vis; i++) { const u = (hsh(i, 1) + s.ta * 0.32) % 1, x = sg * (x0 + (x1 - x0) * u), side = x < -0.006 ? sA : x > 0.006 ? sB : sm; dots.at(i, x, -side / 2 - 0.0026, zb + sm * (0.08 + 0.84 * hsh(i, 2)), Math.min(1, Math.sin(u * Math.PI) * 2)); }
        dots.done(vis);
        mA.show(q.TA.toFixed(1), '°C', q.TA > q.TB ? '#FFB27A' : '#8FD0FF'); mB.show(q.TB.toFixed(1), '°C', q.TB > q.TA ? '#FFB27A' : '#8FD0FF'); mq.show(!on ? '– –' : P < 0.05 ? '0.0' : (q.q >= 0 ? '→ ' : '← ') + P.toFixed(1), 'W', '#FFB27A', on ? 'joules each second' : 'not touching yet');
      };
    }, { focus: [0, 0, 0.05], radius: 0.4, frame: [[-wA - 0.040 - (wA - 0.132) * 0.45, -0.11, 0], [wB + 0.040 + (wB - 0.132) * 0.45, 0.04, Math.max(0.115, zb + Math.max(sA, sB) + 0.03)]], refit: true, view: { theta: -1.5, phi: 0.36 } });
    G.draw(g, S, sc, { ir, bg: ir ? '#0B0524' : BG });
    // the arrow is the answer and the meters are the readings: no label may stand on any of them. The arrow's
    // place is kept at its longest from the start, so no label has to jump when it appears
    const keepOff = [{ x: 0, y: 0, w: g.w, h: K0.HDR }], off = pts => { const q = pts.map(c => G.at(S, c)), x0 = Math.min(...q.map(c => c.x)) - 3, y0 = Math.min(...q.map(c => c.y)) - 2; keepOff.push({ x: x0, y: y0, w: Math.max(...q.map(c => c.x)) + 3 - x0, h: Math.max(...q.map(c => c.y)) + 2 - y0 }); };
    [[-wA, 0.30], [wB, -0.30]].forEach(([x, a]) => off([[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([i, k]) => [x + i * 0.046 * Math.cos(a), -0.050 + i * 0.046 * Math.sin(a) + k * 0.016, 0.004 + k * 0.056])));
    { const l = 0.012 + 0.078 * clamp(R.rows.reduce((m, q) => Math.max(m, Math.abs(q.q)), 0) / 280, 0, 1), za = zb + Math.max(sA, sB) + 0.013; off([[-l, -0.012, za - 0.011], [l, -0.012, za - 0.011], [-l, -0.012, za + 0.011], [l, -0.012, za + 0.011]]); }
    G.labels(g, S, [{ at: [xA - sA * 0.32 - apart(S), -sA / 2, zb + sA * 0.88], text: MAT[p.matA].name, sub: p.mA + ' kg · ' + r.TA.toFixed(1) + ' °C', side: sA < 0.045 ? -2.1 : 'l' }, { at: [xB + sB * 0.32 + apart(S), -sB / 2, zb + sB * 0.88], text: MAT[p.matB].name, sub: p.mB + ' kg · ' + r.TB.toFixed(1) + ' °C', side: sB < 0.045 ? -1.0 : 'r' }], { avoid: keepOff });
    const hot = r.TA > r.TB ? MAT[p.matA].name : MAT[p.matB].name, cold = r.TA > r.TB ? MAT[p.matB].name : MAT[p.matA].name;
    const P = Math.abs(r.q), gap = Math.abs(r.TA - r.TB), mid = ((r.TA + r.TB) / 2).toFixed(1), tm = metAt(S), after = tm != null && S.ts > tm + 1, rm = after ? rowNear(R.rows, tm) : r, mm = (rm.TA + rm.TB) / 2;
    K0.header(g, S.ts <= 0 ? cap(MAT[p.matA].name) + ' at ' + p.TA + ' °C and ' + MAT[p.matB].name + ' at ' + p.TB + ' °C, about to touch' : p.TA === p.TB && S.ts < 1 ? 'Both blocks are at ' + p.TA + ' °C: nothing crosses' : p.TA === p.TB && P >= 0.05 && S.ts < tm * 1.5 + 21 ? 'They began level. The room ' + (p.TA > 20 ? 'cools' : 'warms') + ' the ' + (p.TA > 20 ? cold : hot) + ' faster, so ' + P.toFixed(1) + ' W crosses' : P < 0.05 ? 'Level at ' + mid + ' °C: the flow has stopped' : after && S.ts > tm * 1.5 + 20 ? (p.TA === p.TB ? 'They began level' : 'They met near ' + mm.toFixed(0) + ' °C') + '; now both ' + (mm > 20 ? 'cool' : 'warm') + ' together to the room’s 20 °C' : gap < 1.5 ? (Math.abs(p.TA - p.TB) < 1.5 ? 'They began only ' + Math.abs(p.TA - p.TB) + ' °C apart: ' + P.toFixed(1) + ' W crosses' : 'Nearly level at ' + mid + ' °C: the flow has dropped to ' + P.toFixed(1) + ' W') : 'Energy is moving from the hotter ' + hot + ' into the cooler ' + cold + ': ' + P.toFixed(P < 10 ? 1 : 0) + ' W',
      (S.ts <= 0 ? 'a sensor between them will measure the energy that crosses' : 'after ' + fT(r.t) + ' · ' + fJ(Math.abs(r.Q)) + ' has crossed so far') + (after && P >= 0.05 ? ' · ' + P.toFixed(1) + ' W still crosses' : '') + (ir ? ' · bare metal mirrors the room; the black tape shows its true temperature' : ''));
  }

  const ATOM = { nx: 27, nz: 5, d: 0.0150 };
  const RY = i => -0.126 + i * 0.042, RZ = 0.088, RX0 = -0.10, RLEN = ROD.L - ROD.dip;
  function drawConduction(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, R = runOf(S), ir = irOf(S, 18, p.Tb), rr = p.d / 2000;
    const sc = G.scene(S, 'rods' + p.d, K => {
      K.lab({ w: 1.5, d: 0.78 });
      // the bath: a steel trough with real walls, water in it, an immersion heater, steam
      const bx = -0.19, bw = 0.17, bd = 0.32, bh = 0.13, w = 0.0025, tr = K.group({ at: [bx, 0, 0] });
      [[bw, w, 0, -bd / 2], [bw, w, 0, bd / 2], [w, bd, -bw / 2, 0], [w, bd, bw / 2, 0]].forEach(([a, b, x, y]) => K.box([a, b, bh], 'steel', { in: tr, at: [x, y, bh / 2], bevel: 0.0008 }));
      K.box([bw, bd, w], 'steel', { in: tr, at: [0, 0, w / 2], bevel: 0 }); K.tube([[-bw / 2, -bd / 2, bh], [bw / 2, -bd / 2, bh], [bw / 2, bd / 2, bh], [-bw / 2, bd / 2, bh]], 0.0032, 'chrome', { in: tr, closed: true, tension: 0.02, steps: 160 });
      const wt = K.box([bw - 0.006, bd - 0.006, bh * 0.86], 'liquid', { in: tr, at: [0, 0, bh * 0.44], bevel: 0, order: 2, m: { opacity: 0.45, color: '#5FA9CC', side: K.T.FrontSide } });
      const el = K.tube([[-0.05, 0.12, 0.17], [-0.05, 0.12, 0.03], [-0.05, -0.11, 0.03], [-0.02, -0.11, 0.03], [-0.02, 0.10, 0.03], [-0.02, 0.12, 0.17]], 0.0036, 'iron', { in: tr, tension: 0.15, m: { emissive: '#FF3A10', emissiveIntensity: 0.5 } }); K.box([0.06, 0.03, 0.035], 'plastic', { in: tr, at: [-0.035, 0.12, 0.185] });
      const st = K.puffs(26, { at: [bx, 0, bh * 0.88], spread: 0.075, rise: 0.17, size: 0.05, alpha: 0.13, life: 3.2 });
      const bub = K.swarm(70, 0.0022, 'glass', { m: { opacity: 0.45 }, seg: 8, order: 3 });
      const body = [], beads = [], tape = [], marks = [], rods = RODS.map((k, i) => {
        // each rod in slices so the thermal camera can see the temperature along it
        const g0 = K.group(), n = 24; for (let j = 0; j < n; j++) { const a = RX0 - 0.055 + j / n * (RLEN + 0.055), b = K.rod([a, RY(i), RZ], [a + (RLEN + 0.055) / n + 0.0004, RY(i), RZ], rr, look(K, k), { in: g0, bevel: j === n - 1 ? rr * 0.3 : 0, seg: 24 }); body.push([b, i, a - RX0]); }
        const nt = 24; for (let j = 0; j < nt; j++) { const a = RX0 + (j + 0.5) / nt * RLEN; tape.push([K.box([RLEN / nt + 0.0003, rr * 0.45, 0.0005], 'matt', { at: [a, RY(i), RZ + rr + 0.0001], m: TAPE, bevel: 0, cast: false }), i, a - RX0]); }
        const nb = 27, sw = K.swarm(nb, 0.0040, 'wax', { seg: 14 }); beads.push(sw);
        marks.push(K.cyl(rr + 0.0042, 0.0030, 'gloss', { dir: [1, 0, 0], m: { color: '#18A8FF', emissive: '#18A8FF', emissiveIntensity: 0.45 } })); marks[i].userData.lit = true; return g0;
      });
      // the frame that holds them, and a label strip at the far end
      [0.06, 0.40].forEach(x => { K.box([0.008, 0.32, 0.006], 'aluminium', { at: [x, 0, RZ - rr - 0.0035], bevel: 0.001 }); [-0.152, 0.152].forEach(y => { K.cyl(0.004, RZ - rr - 0.004, 'aluminium', { at: [x, y, 0] }); K.cyl(0.012, 0.004, 'castIron', { at: [x, y, 0] }); }); });
      K.box([0.62, 0.34, 0.0016], 'steel', { at: [0.20, 0, 0.0008], bevel: 0 });         // the drip tray
      K.ruler(0.6, { at: [RX0, -0.186, 0.0016] });
      // inside the copper: its particles, magnified, shaking as hard as that part of the rod is hot
      const px = RX0 + 0.05, pz = 0.190, pw = ATOM.nx * ATOM.d + 0.02, ph = ATOM.nz * ATOM.d + 0.016, xm = px + pw / 2;
      const magn = K.group(); K.box([pw, 0.006, ph], 'slate', { in: magn, at: [xm, 0.252, pz + ph / 2], m: { color: '#1C2636' }, bevel: 0.002 }); [-1, 1].forEach(q => K.cyl(0.004, pz, 'aluminium', { in: magn, at: [xm + q * (pw / 2 - 0.02), 0.254, 0] }));
      const at = K.swarm(ATOM.nx * ATOM.nz, 0.0066, 'plastic', { seg: 18, m: { color: '#FFFFFF', roughness: 0.35 } }), cA = new K.T.Color('#7FB4F2'), cB = new K.T.Color('#FF8A3C'), cc = new K.T.Color(); K.keep(K.group({ at: [xm, 0.25, pz + ph / 2] }), pw, 0.01, ph);
      const mt = K.meter('BATH', { at: [-0.215, -0.225, 0], rot: [0, 0, 0.12] }), fallen = [];
      return s => {
        const Q = runOf(s), cam = s.p.view === 'ir'; magn.visible = at.visible = !cam; beads.forEach(b => { b.visible = !cam; });      // the magnified view is a drawing, not a thing a camera could see
        st.emit = clamp((s.p.Tb - 45) / 50, 0, 1.1); st.step(s.ta); wt.userData.temp = s.p.Tb; tr.userData.temp = s.p.Tb * 0.75;
        for (let i = 0; i < 70; i++) { const u = (i * 0.618 + s.ta * (0.5 + (i % 5) * 0.12)) % 1; bub.at(i, bx - 0.05 + ((i * 13) % 10) * 0.004, -0.11 + ((i * 29) % 70) / 70 * 0.23, 0.034 + u * 0.075, 0.5 + u); } bub.done(s.p.Tb >= 98 ? 70 : s.p.Tb > 85 ? 26 : 0);
        body.forEach(([m, i, x]) => { const f = rodFrame(Q[RODS[i]], s.ts), k = clamp(Math.round((x + ROD.dip) / ROD.L * (ROD.n - 1)), 0, ROD.n - 1); m.userData.temp = seen(x < 0 ? s.p.Tb : f.T[k], MAT[RODS[i]].eps); });
        RODS.forEach((k, i) => { const F = Q[k], x = Math.max(0, rodFrame(F, s.ts).x - ROD.dip), sw = beads[i]; for (let j = 0; j < 27; j++) { const bx1 = 0.02 + j * 0.02, on = x < bx1; let z = RZ - rr - 0.0032, sc1 = 1, dy = 0; if (!on) { const since = clamp((s.ts - (F._tf = F._tf || {})[j]) / 30, 0, 9), t0 = F._tf[j]; if (t0 == null) { const fr = F.frames.find(f => f.x - ROD.dip >= bx1); F._tf[j] = fr ? fr.t : 0; } const tt = clamp((s.ts - F._tf[j]) / 40, 0, 9); z = Math.max(0.0028, z - 4.9 * tt * tt * 0.06); if (z <= 0.0029) sc1 = [1.5, 1.4, 0.42]; } sw.at(j, RX0 + bx1, RY(i) + dy, z, sc1); } sw.done(); });
        tape.forEach(([m, i, x]) => { m.scale.y = s.p.view === 'ir' ? 0.020 / (rr * 0.45) : 1; m.position.z = RZ + rr + (s.p.view === 'ir' ? 0.0010 : 0.0001); const f = rodFrame(Q[RODS[i]], s.ts); m.userData.temp = f.T[clamp(Math.round((x + ROD.dip) / ROD.L * (ROD.n - 1)), 0, ROD.n - 1)]; });
        marks.forEach((m, i) => { const x = rodFrame(Q[RODS[i]], s.ts).x - ROD.dip; m.visible = x > 0.002; m.position.set(RX0 + x, RY(i), RZ); });
        const Fc = rodFrame(Q.copper, s.ts); for (let i = 0; i < ATOM.nx; i++) { const T = Fc.T[clamp(Math.round((ROD.dip + (i + 0.5) / ATOM.nx * RLEN) / ROD.L * (ROD.n - 1)), 0, ROD.n - 1)], u = clamp((T - 20) / 75, 0, 1), am = 0.00035 + 0.0034 * u; cc.copy(cA).lerp(cB, u); for (let j = 0; j < ATOM.nz; j++) { const k = j * ATOM.nx + i, w = 17 + 9 * hsh(k, 3); at.at(k, px + 0.010 + (i + 0.5) * ATOM.d + am * Math.sin(s.ta * w + 6 * hsh(k, 1)), 0.243, pz + 0.008 + (j + 0.5) * ATOM.d + am * Math.sin(s.ta * w * 1.13 + 6 * hsh(k, 2))); at.tint(k, cc); } } at.done();
        mt.show(s.p.Tb.toFixed(0), '°C', '#FFB27A', s.p.Tb > 100 ? 'hot oil' : 'hot water');
      };
    }, { focus: [0.08, 0, 0.05], radius: 0.6, frame: [[-0.31, -0.24, 0], [0.60, 0.25, 0.27]], frameN: [[-0.27, -0.22, 0], [0.545, 0.25, 0.26]], view: { theta: -1.22, phi: 0.56 } });
    G.draw(g, S, sc, { ir, bg: ir ? '#0B0524' : BG });
    const nar = g.w < K0.NARROW, cm = k => ((rodFrame(R[k], S.ts).x - ROD.dip) * 100);
    const nm = k => MAT[k].name.replace('stainless ', '').replace('pine ', ''), len = k => Math.max(0, cm(k)).toFixed(1) + ' cm';
    G.labels(g, S, RODS.map((k, i) => ({ at: [RX0 + RLEN, RY(i), RZ], text: nm(k) + '  ' + len(k), side: 'r', col: true, colour: MAT[k].k > 60 ? '#FFD9A8' : '#CFE3FF' })).concat([{ at: [-0.19, -0.16, 0.10], text: nar ? null : (p.Tb > 100 ? 'oil at ' : 'water at ') + p.Tb + ' °C', side: 'l' }, { at: nar ? [RX0 + 0.05 + ATOM.nx * ATOM.d * 0.5, 0.243, 0.280] : [RX0 + 0.050, 0.243, 0.255], text: ir ? null : 'inside the copper, magnified', sub: nar ? null : 'the hot end shakes harder and jostles the next', side: nar ? 't' : 'l' }]), { avoid: [{ x: 0, y: 0, w: g.w, h: K0.HDR }] });
    const far = RODS.reduce((a, b) => cm(b) > cm(a) ? b : a), any = cm(far) > 0.05;
    K0.header(g, S.ts < 1 ? 'Seven rods, one ' + (p.Tb > 100 ? 'oil' : 'water') + ' bath, every wax bead still in place' : !any ? 'After ' + fT(S.ts) + ' no wax has melted yet' : 'After ' + fT(S.ts) + ' the wax has melted ' + len(far) + ' along the ' + nm(far) + ' and ' + len('steel') + ' along the steel',
      ir ? 'black tape shows each rod’s true temperature · bare metal only mirrors the room' : 'blue rings mark how far the wax has melted · ' + WAXES[p.wax] + ' · rods ' + p.d + ' mm across');
  }

  function drawConvection(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, st0 = tankStats(S.tank), hx = heaterX(p.pos) - TANK.W / 2, hz = heaterZ(p.pos) + 0.003;
    const NX = 144, NY = 90, sc = G.scene(S, 'tank' + p.pos, K => {
      K.lab({ w: 1.2, d: 0.6 });
      const tk = K.tank(TANK.W + 0.008, TANK.D + 0.008, TANK.H + 0.022, { at: [0, 0, 0.004], liquid: { opacity: 0.20, color: '#7CCBF0' } }); tk.fill(TANK.H + 0.004);
      K.box([TANK.W + 0.05, 0.004, TANK.H + 0.05], 'paper', { at: [0, 0.075, TANK.H / 2 + 0.025], m: { color: '#F6FAFC', emissive: '#C9DCE6', emissiveIntensity: 0.35 }, bevel: 0.001 });   // a white card behind, so the dye shows
      const fld = [-0.012, 0, 0.012].map((y, i) => K.field(NX, NY, TANK.W, TANK.H, { at: [0, y, TANK.H / 2 + 0.008], rot: [Math.PI / 2, 0, 0], order: 3 }));
      const coil = []; for (let i = 0; i <= 120; i++) { const u = i / 120; coil.push([hx - 0.018 + u * 0.036, Math.cos(u * TAU * 6) * 0.0055, hz + 0.004 + Math.sin(u * TAU * 6) * 0.0055]); }
      const he = K.tube(coil, 0.0011, 'chrome', { steps: 360, seg: 8, m: { emissive: '#FF4A12', emissiveIntensity: 1.6 } }), gl = K.glow('#FF7A30', 0.075, { at: [hx, 0, hz + 0.004], alpha: 0.6 });
      // the heater's leads lie along the floor of the tank, climb the left corner and go to the supply; two probes hang on the right
      const xl = -TANK.W / 2 + 0.006; [-1, 1].forEach(q => K.cable(p.pos === 'top' ? [[hx + q * 0.018, 0.004, hz + 0.004], [hx + q * 0.02, 0.02, hz + 0.03], [xl - 0.02, 0.03, TANK.H + 0.045], [xl - 0.04, 0.03, TANK.H * 0.5], [-0.235, 0.03, 0.02]] : [[hx + q * 0.018, 0.004, hz + 0.004], [hx + q * 0.018 - 0.004, 0.03, 0.012], [xl, 0.034 + q * 0.002, 0.014], [xl, 0.034 + q * 0.002, TANK.H + 0.03], [xl - 0.028, 0.032, TANK.H + 0.034], [xl - 0.036, 0.03, TANK.H * 0.5], [-0.235, 0.03, 0.02]], q > 0 ? '#A83232' : '#22262D', { r: 0.0013 }));
      const mP = K.meter('HEATER', { at: [-0.235, -0.03, 0], rot: [0, 0, 0.25], w: 0.09, h: 0.055 }), mT = K.meter('TOP PROBE', { at: [0.235, -0.03, 0], rot: [0, 0, -0.25], w: 0.09, h: 0.055 });
      [[0.018, PROBE.top + 0.008], [0.021, PROBE.bot + 0.008]].forEach(([y, z], i) => { const xr = PROBE.x - TANK.W / 2 + (i ? 0.004 : -0.003); K.sphere(0.0026, 'chrome', { at: [xr, y, z] }); K.rod([xr, y, z], [xr, y, TANK.H + 0.03], 0.0011, 'chrome'); K.cable([[xr, y, TANK.H + 0.03], [xr + 0.02, y, TANK.H + 0.05], [xr + 0.06, 0.035, TANK.H * 0.6], [0.235, 0.03, 0.02]], '#22262D', { r: 0.0013 }); });
      const n = 60, ar = K.swarm(n, (() => { const T = K.T, sh = new T.Shape(); [[-0.0011, -0.010], [0.0011, -0.010], [0.0011, 0.001], [0.0042, 0.001], [0, 0.0095], [-0.0042, 0.001], [-0.0011, 0.001]].forEach((q, i) => i ? sh.lineTo(q[0], q[1]) : sh.moveTo(q[0], q[1])); return new T.ExtrudeGeometry(sh, { depth: 0.0008, bevelEnabled: false }); })(), 'glow', { m: { color: '#0F4C78', transparent: true, opacity: 0.85 }, cast: false, order: 6 }), up = new K.T.Vector3(0, 1, 0), qd = new K.T.Quaternion(), dv = new K.T.Vector3(), flat = new K.T.Quaternion().setFromAxisAngle(new K.T.Vector3(1, 0, 0), Math.PI / 2), ax = new K.T.Vector3(0, -1, 0);
      // why it moves: the same box of water, warm and cool. The same 64 particles: when the heater warms them they shake more and take up more room.
      const box = [-1, 1].map(q => { const x = q * 0.235, z = 0.112, a = 0.056; K.cyl(0.003, z, 'aluminium', { at: [x, 0.03, 0] }); K.box([a + 0.006, a + 0.006, 0.003], 'aluminium', { at: [x, 0.03, z] }); K.box([a, a, a], 'glass', { at: [x, 0.03, z + 0.002 + a / 2], m: { opacity: 0.14 }, order: 4 }); K.keep(K.group({ at: [x, 0.03, z + a / 2] }), a, a, a); return { sw: K.swarm(64, 0.0040, 'gloss', { seg: 14, m: { color: '#FFFFFF' } }), x, z: z + 0.004, a: a - 0.004, hot: q < 0 }; });
      const crys = [[0, 0, 0.0030], [0.0042, 0.001, 0.0022], [-0.0038, -0.001, 0.0024], [0.0015, -0.003, 0.0019]].map(([x, y, r]) => K.mesh(new K.T.IcosahedronGeometry(r, 0), 'gloss', { at: [hx + 0.026 + x, -0.014 + y, (p.pos === 'top' ? hz : 0.008) + r * 0.8], m: { color: '#6A1296', flatShading: true } }));
      const pC = new K.T.Color('#3E8FE0'), pH = new K.T.Color('#FF7A3A'), pc = new K.T.Color();
      const den = new Float32Array(NX * NY), tmp = new Float32Array(NX * NY), ker = []; for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const e = (i * i + j * j) / 5.5; if (e < 4.4) ker.push([i, j, Math.exp(-e)]); }
      return s => {
        const Kt = s.tank, show = s.p.show; crys.forEach(c => { c.scale.setScalar(Math.max(0.001, 1 - Kt.t / 120)); });      // it dissolves over two minutes
        let tm = -1e9; for (let i = 0; i < Kt.T.length; i++) if (Kt.T[i] > tm) tm = Kt.T[i]; s.near = clamp((tm - 20) / 5, 0, 1);
        box.forEach((b, bi) => { const u = b.hot ? s.near : 0, d = b.a / 4 * (0.74 + 0.22 * u), am = 0.0005 + 0.0016 * u; pc.copy(pC).lerp(pH, u); let k = 0; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let l = 0; l < 4; l++, k++) { const w = 7 + 5 * hsh(k, bi + 4), t = s.ta * w * (0.7 + 0.7 * u); b.sw.at(k, b.x + (i - 1.5) * d + am * Math.sin(t + k), 0.03 + (j - 1.5) * d + am * Math.cos(t * 1.1 + 2 * k), b.z + 0.0045 + (l + 0.5) * d + am * Math.sin(t * 0.9 + 3 * k)); b.sw.tint(k, pc); } b.sw.done(); });
        if (fld._t !== Kt.t || fld._show !== show || fld._K !== Kt) {
          fld._t = Kt.t; fld._show = show; fld._K = Kt; let lo = 1e9, hi = -1e9; Kt.T.forEach(v => { if (v < lo) lo = v; if (v > hi) hi = v; }); hi = Math.max(hi * 0.4 + tankStats(Kt).top * 0.6, lo + 0.5);
          den.fill(0); Kt.dye.forEach(d => { const a = Math.round(d[0] / TANK.W * NX), b = Math.round(d[1] / TANK.H * NY); for (const [i, j, e] of ker) { const x = a + i, y = b + j; if (x >= 0 && y >= 0 && x < NX && y < NY) den[y * NX + x] += e; } });
          for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const k = y * NX + x; tmp[k] = (den[k] * 2 + den[x ? k - 1 : k] + den[x < NX - 1 ? k + 1 : k] + den[y ? k - NX : k] + den[y < NY - 1 ? k + NX : k]) / 6; }
          const D = fld[0].data;
          for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
            const u = clamp((tankT(Kt, (x + 0.5) / NX * TANK.W, (y + 0.5) / NY * TANK.H) - lo) / (hi - lo), 0, 1), q = (y * NX + x) * 4;
            if (show === 'temp') { D[q] = 40 + u * 215; D[q + 1] = 90 + Math.sin(u * Math.PI) * 100 - 20 * u; D[q + 2] = 230 - u * 195; D[q + 3] = 85 + 70 * u; }
            else { const c = (1 - Math.exp(-tmp[y * NX + x] * 0.20)) * 0.72, w = show === 'both' ? Math.pow(u, 0.8) * 0.40 : 0, m = c + w + 1e-6; D[q] = (112 * c + 255 * w) / m; D[q + 1] = (14 * c + 118 * w) / m; D[q + 2] = (150 * c + 40 * w) / m; D[q + 3] = (1 - (1 - c) * (1 - w)) * 255; }
          }
          fld[1].data.set(D); fld[2].data.set(D); fld.forEach(f => f.done());
        }
        // the flow, as a grid of needles that point and grow with the water's speed
        let m = 0; const um = Math.max(1.5e-3, Kt.umax || 0); for (let j = 0; j < 6; j++) for (let i = 0; i < 10; i++) { const x = (i + 0.5) / 10 * TANK.W, z = (j + 0.5) / 6 * TANK.H, v = tankVel(Kt, x, z), sp = Math.hypot(v[0], v[1]); if (sp < 0.05 * um) continue; qd.setFromAxisAngle(ax, Math.atan2(v[1], v[0]) - Math.PI / 2).multiply(flat); ar.at(m++, x - TANK.W / 2, -0.019, z + 0.008, 0.45 + 0.9 * Math.min(1, sp / um), qd); } ar.done(m);
        const t = tankStats(Kt), pw = s.p.P / 100; he.material.emissiveIntensity = 0.5 + pw * 3.5; gl.material.opacity = 0.18 + 0.5 * pw; mP.show(s.p.P.toFixed(0), 'W', '#FFB27A'); mT.show(t.top.toFixed(1), '°C', '#FFB27A', 'bottom ' + t.bot.toFixed(1) + ' °C');
      };
    }, { focus: [0, 0, 0.08], radius: 0.4, light: [-0.45, -0.9, 0.9], frame: [[-0.285, -0.05, 0], [0.285, 0.05, TANK.H + 0.03]], view: { theta: -1.55, phi: 0.16 } });
    G.draw(g, S, sc, { bg: BG });
    const E = S.tank.ev, nar = g.w < K0.NARROW, slow = S.tank.umax * 1000;
    G.labels(g, S, [{ at: [hx, -0.02, hz + 0.004], text: p.P + ' W heater', side: p.pos === 'top' ? 't' : 'b', r: 12, colour: '#FFC79A' }, { at: [-0.235, 0.0, 0.17], text: nar ? 'by the heater' : liq(p) + ' by the heater, magnified', sub: nar ? 'exaggerated' : ((S.near || 0) > 0.12 ? 'warmer: takes more room, so lighter' : 'not warm yet') + ' · exaggerated', side: 't', colour: (S.near || 0) > 0.12 ? '#FFC79A' : '#BFE2FF' }, { at: [0.235, 0.0, 0.17], text: nar ? 'far away' : liq(p) + ' far away, magnified', sub: nar ? 'exaggerated' : 'the same 64 particles' + ((S.near || 0) > 0.12 ? ', packed closer' : ''), side: 't', colour: '#BFE2FF' }].concat(S.tank.t < 6 ? [{ at: [hx + 0.028, -0.014, (p.pos === 'top' ? hz : 0.008) + 0.004], text: nar ? 'dye crystal' : 'a crystal of purple dye', side: 'r', colour: '#E2B8F5' }] : [], p.liq === 'glycerol' ? [{ at: [0.09, -0.055, 0.035], text: 'glycerol, thick as syrup', side: 'b' }] : []), { avoid: [{ x: 0, y: 0, w: g.w, h: K0.HDR }] });
    G.handle(g, S, [hx, -0.02, hz + 0.004], 'heater');
    K0.header(g, S.tank.t < 1 ? 'A still tank of ' + liq(p) + ', a heater, and a crystal of purple dye' : p.pos === 'top' ? (st0.top - st0.bot > 0.3 ? 'The warm ' + liq(p) + ' lies on top, ' + (st0.top - st0.bot).toFixed(1) + ' °C above the bottom, and the dye has not sunk' : 'The heater is warming the ' + liq(p) + ' around it, at the top') : E.loop ? (p.pos === 'centre' ? 'The dye has come down both sides: the ' + liq(p) + ' turns in two loops' : 'The dye has come down the far side: the ' + liq(p) + ' is going round and round') : E.far ? (p.pos === 'centre' ? 'The dye has spread along the surface to the walls' : 'The dye has crossed the surface and reached the far wall') : E.top ? 'The warm ' + liq(p) + ' has reached the surface and is spreading sideways' : 'The ' + liq(p) + ' by the heater is warming and starting to rise',
      fT(S.tank.t) + ' · fastest ' + liq(p) + ' ' + slow.toFixed(1) + ' mm each second · ' + fJ(S.tank.heat) + ' given by the heater');
  }

  const PY = -0.049;                                                // where the thermopile's post stands, behind its horn
  function drawRadiation(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, ir = irOf(S, Math.min(p.Troom, 15) - 2, Math.max(p.Tw, 40) + 5), L0 = leslie({ Tw: p.Tw, face: p.face, d: p.dist, Troom: p.Troom });
    const sc = G.scene(S, 'leslie', K => {
      K.lab({ w: 1.2, d: 1.0, at: [0, -0.16, 0], turn: 1.5 });
      const tt = K.group(), s = LESLIE.side, z0 = 0.022; K.cyl(0.074, 0.008, 'castIron', { at: [0, 0, 0] }); K.cyl(0.066, 0.010, 'wood', { at: [0, 0, 0.009] }); K.cyl(0.005, 0.006, 'brass', { at: [0.070, 0, 0.010] });
      K.box([s * 0.985, s * 0.985, s * 0.985], 'aluminium', { in: tt, at: [0, 0, z0 + s / 2], bevel: 0.004 });
      const fm = { black: ['matt', { color: '#0E0F12', roughness: 1 }], white: ['matt', { color: '#F4F3EE', roughness: 0.8 }], dull: ['aluminium', { roughness: 0.72, color: '#A9AFB7' }], shiny: ['chrome', { roughness: 0.03 }] };
      const faces = FACE_ORDER.map((f, i) => { const h = K.group({ in: tt, rot: [0, 0, -i * Math.PI / 2] }), m = K.box([s * 0.9, 0.0016, s * 0.9], fm[f][0], { in: h, at: [0, -s / 2 + 0.0002, z0 + s / 2], m: fm[f][1], bevel: 0.0006 }); return [f, m]; });
      K.cyl(0.016, 0.012, 'aluminium', { in: tt, at: [0, 0, z0 + s - 0.002] }); K.cyl(0.0125, 0.014, 'wood', { in: tt, at: [0, 0, z0 + s + 0.008], r2: 0.0145 }); const th = K.thermometer(0.13, { in: tt, at: [0, 0, z0 + s - 0.01] });
      const st = K.puffs(7, { at: [0.012, 0.012, z0 + s + 0.02], spread: 0.008, rise: 0.09, size: 0.022, alpha: 0.10 });
      // the thermopile: a polished horn on a rod that slides along a rail
      K.box([0.014, 0.30, 0.010], 'aluminium', { at: [0.0, -0.235, 0.005], bevel: 0.002 });
      const pile = K.group(); K.box([0.032, 0.03, 0.02], 'castIron', { in: pile, at: [0, PY, 0.014], bevel: 0.003 }); K.cyl(0.0042, z0 + s / 2 - 0.0165 - 0.018, 'chrome', { in: pile, at: [0, PY, 0.018] }); K.cyl(0.0185, 0.012, 'castIron', { in: pile, at: [0, PY + 0.006, z0 + s / 2], dir: [0, -1, 0] }); K.cyl(0.0068, 0.010, 'castIron', { in: pile, at: [0, PY, z0 + s / 2 - 0.026] }); K.cyl(0.0022, 0.014, 'brass', { in: pile, at: [0.006, PY, z0 + s / 2 - 0.021], dir: [1, 0, 0] });
      K.lathe([[0.0225, 0], [0.0125, 0.030], [0.0115, 0.030], [0.0215, 0]], 'chrome', { in: pile, at: [0, 0, z0 + s / 2], dir: [0, -1, 0], m: { side: K.T.DoubleSide } }); K.lathe([[0, 0.028], [0.0165, 0.028], [0.0165, 0.066], [0.013, 0.070], [0, 0.070]], 'brass', { in: pile, at: [0, 0, z0 + s / 2], dir: [0, -1, 0] }); K.cyl(0.0113, 0.002, 'matt', { in: pile, at: [0, -0.028, z0 + s / 2], dir: [0, 1, 0], m: { color: '#08090B' } });
      const mt = K.meter('THERMOPILE', { at: [0.150, -0.300, 0], rot: [0, 0, 0.85], w: 0.11 }), _ = 0; K.cable([[0.012, -0.24, 0.012], [0.05, -0.27, 0.004], [0.09, -0.27, 0.004], [0.13, -0.285, 0.014]], '#22262D');
      // radiant heat: wave trains leaving the face, their brightness the face's own emission
      const waves = []; for (let i = 0; i < 5; i++) { const n = 60, geo = new K.T.BufferGeometry(); geo.setAttribute('position', new K.T.BufferAttribute(new Float32Array(n * 3), 3)); const l = new K.T.Line(geo, new K.T.LineBasicMaterial({ color: '#FF4A1C', transparent: true, opacity: 0.7, toneMapped: false })); l.frustumCulled = false; l.renderOrder = 6; K.root.add(l); waves.push([l, n]); }
      let turn = null;
      return s2 => {
        const q = s2.p, L1 = leslie({ Tw: q.Tw, face: q.face, d: q.dist, Troom: q.Troom }), want = FACE_ORDER.indexOf(q.face) * Math.PI / 2; if (turn == null) turn = want; let d = want - turn; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; turn += d * 0.16; if (Math.abs(d) < 0.002) turn = want; tt.rotation.z = turn;
        pile.position.y = -s / 2 - q.dist; faces.forEach(([f, m]) => { m.userData.temp = seen(q.Tw, FACES[f].eps); }); tt.userData.temp = seen(q.Tw, 0.12); th.read(q.Tw, 0, 110); st.emit = clamp((q.Tw - 50) / 40, 0, 1); st.step(s2.ta);
        const a = clamp(L1.M / 700, 0, 1); waves.forEach(([l, n], i) => { const P = l.geometry.attributes.position, ox = (i - 2) * 0.017, oz = z0 + s / 2 + ((i * 2) % 5 - 2) * 0.014; for (let k = 0; k < n; k++) { const u = k / (n - 1), sp = 1 - u * 0.62; P.setXYZ(k, ox * sp + 0.0026 * Math.sin(u * (18 + q.dist * 130) - s2.ta * 9 + i), -s / 2 - 0.002 - u * (q.dist - 0.004), z0 + s / 2 + (oz - z0 - s / 2) * sp); } P.needsUpdate = true; l.material.opacity = 0.08 + a * 0.9; l.visible = L1.M > 4 && Math.abs(d) < 0.4; });
        mt.show((s2.mv || 0).toFixed(2), 'mV', '#7CF0B0', FACES[q.face].name);
      };
    }, { focus: [0, -0.08, 0.05], radius: 0.42, frame: [[-0.06, -0.345, 0], [0.16, 0.07, 0.225]], view: { theta: -0.66, phi: 0.34 } });
    G.draw(g, S, sc, { ir, bg: ir ? '#0B0524' : BG });
    const zc = 0.022 + LESLIE.side / 2;
    G.labels(g, S, [{ at: [-0.03, -0.0505, zc + 0.03], text: FACES[p.face].name, side: 't' }, { at: [0, 0, 0.022 + LESLIE.side + 0.055], text: 'water at ' + p.Tw + ' °C', side: 'r' }, { at: [0, -0.05 - p.dist - 0.05, zc + 0.016], text: 'thermopile', sub: (p.dist * 100).toFixed(0) + ' cm away', side: 'l' }], { avoid: [{ x: 0, y: 0, w: g.w, h: K0.HDR }] });
    G.handle(g, S, [0.017, -0.05 - p.dist + PY, 0.018], 'pile'); G.handle(g, S, [0.070, 0, 0.016], 'turn');
    const others = Object.keys(S.seenF).filter(f => f !== p.face), settled = S.seenF[p.face] != null, nmF = f => FACES[f].name;
    K0.header(g, !settled ? (S.mv ? 'The thermopile is settling in front of the ' : 'The thermopile is about to measure the ') + nmF(p.face) : (p.Tw === p.Troom ? 'The cube is as warm as the room, so the ' + nmF(p.face) + ' gives 0.00 mV' : Math.abs(S.mv) < 0.02 ? 'The ' + nmF(p.face) + ' gives almost nothing: ' + Math.abs(S.mv).toFixed(2) + ' mV' : S.mv < 0 ? 'The ' + nmF(p.face) + ' is colder than the room and cools the thermopile: −' + Math.abs(S.mv).toFixed(2) + ' mV' : 'The ' + nmF(p.face) + ' warms the thermopile: ' + S.mv.toFixed(2) + ' mV') + (others.length ? '; the ' + nmF(others[others.length - 1]) + ' gave ' + S.seenF[others[others.length - 1]].toFixed(2) + ' mV' : ''),
      'one cube, one tank of ' + p.Tw + ' °C water, four faces' + (ir ? ' · the camera sees the polished face as cold: it mirrors the room' : ''));
  }

  function drawMaterials(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, R = runOf(S), ra = rowNear(R.a.rows, S.ts), rb = rowNear(R.b.rows, S.ts), X = [-0.062, 0.062], ir = irOf(S, -2, 45), skin = k => touch(S, k), up = clamp((S.ta - LIFT) / 0.7, 0, 1) + clamp(1 - S.ta / LAND, 0, 1) * 0.5;
    const sc = G.scene(S, 'ice' + p.mat1 + p.mat2, K => {
      K.lab({ w: 1.0, d: 0.56 });
      const pink = new K.T.Color('#D9977C'), pale = new K.T.Color('#B9AFC6');
      const parts = [p.mat1, p.mat2].map((k, i) => {
        const q = i ? 1 : -1, b = K.box([0.09, 0.09, 0.02], look(K, k), { at: [X[i], 0, 0.010], bevel: 0.0016 }), ice = K.box([1, 1, 1], 'ice', { at: [X[i], 0, 0.03], bevel: 0.13, order: 4 });
        const pd = K.lathe([[0, 0], [0.5, 0], [0.94, 0.25], [1, 0.55], [0.93, 0.85], [0.8, 1], [0, 1.05]], 'liquid', { at: [X[i], 0, 0.0201], order: 3, m: { opacity: 0.30, color: '#A9D8EE' } });
        for (let j = 0; j < 9; j++) K.sphere(0.0009, 'glass', { in: ice, at: [((j * 37) % 17 / 17 - 0.5) * 0.7, ((j * 53) % 19 / 19 - 0.5) * 0.7, ((j * 29) % 13 / 13 - 0.5) * 0.7], m: { opacity: 0.6 }, seg: 8 }).scale.setScalar(26);
        const tape = K.box([0.022, 0.0004, 0.012], 'matt', { at: [X[i], -0.0452, 0.010], m: TAPE, bevel: 0 });
        // the probe rests on the block 4.4 cm from the ice, and its meter reads that spot
        const e = K.probe([X[i] - q * 0.028, 0.034, 0.0195], [-q * 0.32, 0.30, 1], 0.055), mt = K.meter(MAT[k].name, { at: [X[i] * 1.72, 0.095, 0], rot: [0, 0, -q * 0.10], w: 0.086, h: 0.053 }); K.cable([e, [e[0] + q * 0.004, 0.075, 0.085], [X[i] * 1.1, 0.135, 0.05], [X[i] * 1.6, 0.13, 0.03]]);
        // a fingertip pressed on the outer corner of each block
        const T = K.T, dir = new T.Vector3(q * 0.90, -0.16, 0.40).normalize(), up = new T.Vector3(0, 0, 1).addScaledVector(dir, -dir.z).normalize(), side = new T.Vector3().crossVectors(up, dir), fg = K.group({ at: [X[i] + q * 0.0215, -0.022, 0.0236] }); fg.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(side, up, dir));
        K.keep(K.group({ in: fg, at: [0, 0, 0.045] }), 0.018, 0.016, 0.085); K.keep(K.group({ at: [X[i], 0, 0.03] }), 0.026, 0.026, 0.02);
        // two finger bones: the tip lies on the block, the finger bends at the joint and rises out of the picture
        const SK = '#D9977C', skinM = K.mat('skin', { color: SK, roughness: 0.58 }), fin = K.group({ in: fg });
        K.lathe([[0, 0], [0.0030, 0.0004], [0.0054, 0.0016], [0.0070, 0.0042], [0.0079, 0.0084], [0.0082, 0.0130], [0.0079, 0.0190], [0.0075, 0.0250], [0.0076, 0.0300], [0.0081, 0.0345], [0.0083, 0.0385], [0.0080, 0.0430], [0.0079, 0.0520], [0.0084, 0.0600], [0.0090, 0.0700], [0.0098, 0.0800], [0.0100, 0.0900], [0.0097, 0.0980], [0.0088, 0.1060], [0.0070, 0.1140], [0.0040, 0.1210], [0, 0.1240]], skinM, { in: fin }).scale.set(1.0, 0.88, 1);
        const nl = K.sphere(1, 'gloss', { in: fin, at: [0, 0.00505, 0.0082], m: { color: '#F0C3B2', roughness: 0.22, clearcoat: 0.6 } }); nl.scale.set(0.0052, 0.0024, 0.0071); nl.rotation.x = -0.10;
        const cu = K.sphere(1, 'skin', { in: fin, at: [0, 0.0050, 0.0150], m: { color: '#C9826A' } }); cu.scale.set(0.0052, 0.0021, 0.0022);
        [0.0330, 0.0350, 0.0372].forEach((z, c) => { const rr = 0.0083; K.tube([-0.9, -0.45, 0, 0.45, 0.9].map(a => [Math.sin(a) * rr, Math.cos(a) * rr * 0.885, z + 0.0006 * Math.cos(a * 3 + c)]), 0.00022, 'skin', { in: fin, m: { color: '#A8654F' }, cast: false }); });
        // the rest of the hand: three fingers folded behind, the thumb toward us, the back of the hand, a sleeve
        const kn = (pts, r) => { K.tube(pts, r, skinM, { in: fin, steps: 40, seg: 18 }); [pts[0], pts[pts.length - 1]].forEach(e2 => K.sphere(r, skinM, { in: fin, at: e2 })); };
        [[0.0185, 0.0086, 0], [0.0355, 0.0084, -0.0015], [0.0510, 0.0074, -0.0040]].forEach(([sd, r, dz]) => { kn([[sd, 0.001 + dz, 0.0960], [sd * 1.01, 0.001 + dz, 0.0720], [sd, -0.010 + dz, 0.0590], [sd * 0.98, -0.0225 + dz, 0.0650], [sd * 0.97, -0.0245 + dz, 0.0840]], r); });
        kn([[-0.0040, -0.012, 0.1320], [-0.0150, -0.0145, 0.1060], [-0.0135, -0.0175, 0.0800], [-0.0040, -0.0190, 0.0620]], 0.0092); const tn = K.sphere(1, 'gloss', { in: fin, at: [-0.0068, -0.0112, 0.0640], m: { color: '#F0C3B2', roughness: 0.25 } }); tn.scale.set(0.0050, 0.0024, 0.0062);
        const palm = K.sphere(1, skinM, { in: fin, at: [0.0225, -0.0075, 0.1200] }); palm.scale.set(0.0375, 0.0165, 0.0440); const wr = K.sphere(1, skinM, { in: fin, at: [0.0215, -0.0080, 0.1560] }); wr.scale.set(0.0255, 0.0165, 0.0420);
        K.lathe([[0.0285, 0], [0.0335, 0.001], [0.0345, 0.006], [0.0345, 0.120], [0.0290, 0.120], [0.0285, 0.004], [0.0285, 0]], 'matt', { in: fin, at: [0.0215, -0.0080, 0.1640], m: { color: '#3E6EA8', roughness: 0.95 } }).scale.set(1, 0.74, 1);
        // for the thermal camera: the fingertip in rings, coldest where it touched, fading into the warm finger
        const F0 = [[0, 0], [0.0030, 0.0004], [0.0054, 0.0016], [0.0070, 0.0042], [0.0079, 0.0084], [0.0082, 0.0130], [0.0079, 0.0190], [0.0075, 0.0250], [0.0076, 0.0300], [0.0081, 0.0345]], at0 = z => { for (let j = 1; j < F0.length; j++) if (z <= F0[j][1]) { const [r0, z0] = F0[j - 1], [r1, z1] = F0[j]; return r0 + (r1 - r0) * (z - z0) / (z1 - z0); } return 0.0081; };
        const cold = K.group({ in: fin }), rings = Array.from({ length: 11 }, (_, j) => { const a = j * 0.0031, b = a + 0.0032, m = K.lathe([0, 0.25, 0.5, 0.75, 1].map(u => [at0(a + (b - a) * u) + 0.00035, a + (b - a) * u - 0.0002]), skinM, { in: cold }); m.scale.set(1, 0.90, 1); return m; });
        const hang = K.group({ at: [X[i], 0, 0] }), thr = [-1, 1].map(w => K.rod([w * 0.007, 0, 0], [0, 0, 0.16], 0.0004, 'paper', { in: hang, m: { color: '#F2EFE6' } }));
        const pad = K.sphere(1, 'skin', { in: fg, at: [0, -0.0014, 0.0080], m: { color: SK, roughness: 0.6 } }); pad.scale.set(0.0078, 0.0064, 0.0080);
        return { b, ice, pd, mt, tape, fin, pad, k, q, fg, base: fg.position.clone(), cold, rings, tips: [nl, cu], hang };
      });
      return s => { const Q = runOf(s), rows = [rowNear(Q.a.rows, s.ts), rowNear(Q.b.rows, s.ts)], sm = u => u * u * (3 - 2 * u), dn = sm(clamp((s.ta - LIFT - 0.3) / (ICE - LIFT - 0.4), 0, 1)), hop = sm(clamp((s.ta - LIFT) / 0.7, 0, 1)), pre = sm(clamp(1 - s.ta / LAND, 0, 1)), cam = s.p.view === 'ir'; parts.forEach((o, i) => {
        o.fg.position.set(o.base.x + o.q * 0.020 * hop, o.base.y - 0.004 * hop, o.base.z + 0.016 * hop + 0.007 * pre);
        const f = clamp(1 - rows[i].melted / Q.a.mIce, 0, 1), c = 0.0221 * Math.cbrt(f), w = 1 - f; o.ice.visible = f > 0.002; const fl = 1 + 0.25 * (1 - f); o.ice.scale.set(c * fl, c * fl, c / (fl * fl)); const hi = 0.011 * (1 - dn); o.ice.position.z = 0.0201 + c / (fl * fl) / 2 + 0.0004 + hi; o.hang.position.z = 0.0201 + c + hi; o.hang.visible = dn < 1; o.ice.userData.temp = 0; o.pd.visible = w > 0.004; const r = 0.013 + 0.018 * Math.cbrt(w); o.pd.scale.set(r, r * 0.95, 0.0013 + 0.0014 * w); o.pd.userData.temp = 3;
        o.b.userData.temp = seen(rows[i].Ttop, MAT[o.k].eps); o.tape.userData.temp = rows[i].Ttop; o.mt.show(rows[i].Ttop.toFixed(1), '°C', '#8FD0FF', 'block, at the probe');
        const Ts = skinNow(s, o.k); o.cold.visible = cam; o.rings.forEach((m, j) => { const u = clamp(j / 10, 0, 1); m.userData.temp = Ts + (33 - Ts) * u * u * (3 - 2 * u); }); o.tips.forEach((m, j) => { m.userData.temp = o.rings[j ? 4 : 2].userData.temp; }); o.pad.material.color.copy(pink).lerp(pale, clamp((33 - Ts) / 13, 0, 1)); o.fin.userData.temp = 33; o.pad.userData.temp = Ts;
      }); };
    }, { focus: [0, 0, 0.03], radius: 0.3, frame: [[-0.196, -0.055, 0], [0.196, 0.10, 0.070]], frameN: [[-0.150, -0.055, 0], [0.150, 0.10, 0.065]], view: { theta: -Math.PI / 2, phi: 0.5 } });
    G.draw(g, S, sc, { ir, bg: ir ? '#0B0524' : BG });
    const pc = (r, Q) => Math.min(100, 100 * r.melted / Q.mIce), say = (r, Q) => Q.tMelt != null && S.ts >= Q.tMelt ? 'ice gone in ' + fT(Q.tMelt) : pc(r, Q).toFixed(0) + ' % of the ice melted', lab = (r, Q, k) => g.w > 560 ? (S.ts <= 0 ? 'at ' + p.Tr.toFixed(1) + ' °C' : say(r, Q)) : (S.ta < LIFT ? 'skin ' : 'first touch ') + skin(k).toFixed(1) + ' °C', n1 = MAT[p.mat1].name, n2 = MAT[p.mat2].name, tip = i => [X[i] + (i ? 1 : -1) * (0.03 + 0.020 * clamp(up, 0, 1)), -0.028, 0.026 + 0.016 * clamp(up, 0, 1)], word = S.ta < LIFT ? 'skin here ' : 'at first touch ';
    G.labels(g, S, [{ at: [X[0], -0.045, 0.012], text: n1, sub: lab(ra, R.a, p.mat1), side: 'b' }, { at: [X[1], -0.045, 0.012], text: n2, sub: lab(rb, R.b, p.mat2), side: 'b' }, ...(g.w > 560 ? [{ at: tip(0), text: word + skin(p.mat1).toFixed(1) + ' °C', side: 't', r: 16, colour: '#FFCBB8' }, { at: tip(1), text: word + skin(p.mat2).toFixed(1) + ' °C', side: 't', r: 16, colour: '#FFCBB8' }] : [])], { avoid: [{ x: 0, y: 0, w: g.w, h: K0.HDR }] });
    const same = k => skin(k).toFixed(1) === '33.0', d1 = R.a.tMelt != null && S.ts >= R.a.tMelt, d2 = R.b.tMelt != null && S.ts >= R.b.tMelt;
    K0.header(g, S.ta < LAND + 0.8 ? 'Both blocks have been in the same ' + p.Tr + ' °C room all day' : S.ts <= 0 ? 'Both blocks are at ' + p.Tr + ' °C, yet the skin ' + (same(p.mat1) || same(p.mat2) ? 'is ' : (p.Tr > 33 ? 'warms' : 'cools') + ' to ') + (same(p.mat1) ? 'still ' : '') + skin(p.mat1).toFixed(1) + ' °C on ' + n1 + ' and ' + (same(p.mat2) ? 'still ' : '') + skin(p.mat2).toFixed(1) + ' °C on ' + n2 : d1 && d2 ? 'Both cubes are gone: ' + fT(R.a.tMelt) + ' on ' + n1 + ', ' + fT(R.b.tMelt) + ' on ' + n2 : d1 || d2 ? 'The ice on the ' + (d1 ? n1 : n2) + ' is gone; on the ' + (d1 ? n2 : n1) + ' only ' + pc(d1 ? rb : ra, d1 ? R.b : R.a).toFixed(0) + ' % has melted' : 'After ' + fT(S.ts) + ': ' + pc(ra, R.a).toFixed(0) + ' % of the ice melted on ' + n1 + ', ' + pc(rb, R.b).toFixed(0) + ' % on ' + n2,
      ir ? 'black tape shows each block’s true temperature · bare metal only mirrors the room' : S.ts <= 0 ? 'first a 33 °C fingertip on each block, then the same 10 g ice cube' : 'the same 10 g cube on each · both blocks began at ' + p.Tr + ' °C; the ice is cooling them');
  }

  function drawEquilibrium(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, R = runOf(S), r = rowNear(R.rows, S.ts), solid = p.add !== 'cold', geo = R.geo, rc = RCUP, ir = irOf(S, 0, 95), z0 = 0.005;
    const hc = solid ? geo.ht : Math.max(0.055, geo.can + 0.010, geo.level + 0.010), h = Math.max(0.085, geo.level + 0.022, (solid ? 0 : hc) + 0.010), lift0 = p.mH / 998 / (Math.PI * rc * rc) + 0.010, rim = solid ? Math.max(geo.ht + 0.004, geo.level + 0.006) : hc - 0.004, liftNow = s => { const u = clamp(s.ta / PLACE, 0, 1); return (1 - u * u * (3 - 2 * u)) * lift0; };   // held just above the water, inside the cup, then lowered in
    const sc = G.scene(S, ['mix', p.cup, p.add, p.mH, p.mC].join(), K => {
      K.lab({ w: 1.1, d: 0.6 });
      const cut = 0.74, v = K.vessel([[0, z0 - 0.001], [rc * 0.94, z0 - 0.001], [rc, z0 + 0.007], [rc, h]], { t: 0.0010, mat: 'glass' });      // the clear window the cup is cut open behind
      let shell = null, lid = null;
      if (p.cup === 'foam') { const a = rc + 0.0012; shell = cutShell(K, [[0.0005, 0], [a + 0.0030, 0], [a + 0.0105, h], [a + 0.0125, h + 0.0015], [a + 0.0125, h + 0.005], [a, h + 0.005], [a, z0 - 0.0015], [0.0005, z0 - 0.0015]], 'foam', cut, { m: { color: '#F4F5F3' } });
        lid = K.group(); K.lathe([[0, 0], [a + 0.014, 0], [a + 0.016, 0.002], [a + 0.016, 0.006], [a + 0.012, 0.009], [0, 0.009]], 'foam', { in: lid, m: { color: '#FAFAF7' } }); }
      if (p.cup === 'steel') { const a = rc + 0.0012, t = 0.0016; shell = cutShell(K, [[0.0005, 0], [a - 0.002, 0], [a + t, 0.004], [a + t, h], [a + t + 0.0012, h + 0.0016], [a, h + 0.0016], [a, z0 - 0.0015], [0.0005, z0 - 0.0015]], 'steel', cut);
        K.tube([[rc + 0.001, 0.012, h * 0.84], [rc + 0.020, 0.018, h * 0.88], [rc + 0.032, 0.022, h * 0.68], [rc + 0.031, 0.022, h * 0.42], [rc + 0.018, 0.018, h * 0.22], [rc + 0.001, 0.012, h * 0.25]], 0.0036, 'steel', { steps: 60 }); }
      const body = K.group(); let cw = null, slug = null;
      if (solid) { slug = K.box([geo.side, geo.side, geo.ht], look(K, p.add), { in: body, at: [0, 0, geo.ht / 2], bevel: 0.0015 }); K.box([geo.side * 0.45, 0.0004, geo.ht * 0.5], 'matt', { in: body, at: [0, -geo.side / 2 - 0.0003, geo.ht / 2], m: TAPE, bevel: 0 }); }
      else { const a = RCAN, t = 0.0007; cutShell(K, [[0.0005, 0], [a, 0], [a + t, 0.002], [a + t, hc], [a, hc], [a, 0.0012], [0.0005, 0.0012]], 'aluminium', cut * 0.8, { in: body }); K.tube(Array.from({ length: 24 }, (_, i) => [(a + 0.0006) * Math.cos(i / 24 * TAU), (a + 0.0006) * Math.sin(i / 24 * TAU), hc]), 0.0010, 'aluminium', { in: body, closed: true, steps: 90 });
        cw = K.cyl(a - 0.0004, geo.can, 'liquid', { in: body, at: [0, 0, 0.0014], bevel: 0, order: 3, m: { opacity: 0.72, color: '#3FA2EA' } }); }
      // for the thermal camera the water is cut open like the cup, so the can or block inside it is seen
      // whole below the can, a ring around it
      const ri0 = solid ? geo.side * 0.72 : RCAN + 0.0012, iw = cutShell(K, [[ri0, 0], [rc, 0], [rc, 1], [ri0, 1]], 'matt', cut, { at: [0, 0, z0] }), iu = cutShell(K, [[0.0004, 0], [rc, 0], [rc, 1], [0.0004, 1]], 'matt', cut, { at: [0, 0, z0] });
      const thr = [-1, 1].map(q => K.rod([q * 0.012, 0, solid ? geo.ht : hc], [0, 0, (solid ? geo.ht : hc) + 0.16], 0.0005, 'paper', { in: body, m: { color: '#F2EFE6' } }));
      // a steel probe with a red grip for the hot water; for the can, a short tip on a soft lead that hangs over its rim
      const zp = z0 + Math.min(geo.level * 0.5, 0.03), d1 = new K.T.Vector3(-0.05, 0.12, 1).normalize(), on1 = k => [-0.0395 + d1.x * k, 0.004 + d1.y * k, zp + d1.z * k], L1 = h + 0.045, wet = Math.max(0.004, (z0 + p.mH / 998 / (Math.PI * rc * rc) - zp) / d1.z), e1 = on1(L1);
      const tip1 = K.rod(on1(0), on1(wet), 0.0014, 'chrome'); K.rod(on1(wet), on1(L1 * 0.72), 0.0014, 'chrome'); K.rod(on1(L1 * 0.72), e1, 0.0042, 'plastic', { m: { color: '#B4452B' } });
      const pt = [solid ? Math.min(0.012, geo.side * 0.2) : 0.012, 0.004, solid ? geo.ht - 0.006 : Math.max(0.006, geo.can * 0.5)]; if (solid) K.cyl(0.0024, 0.0006, 'rubber', { in: body, at: [pt[0], pt[1], geo.ht - 0.0001], bevel: 0 });      // in a drilled hole; the grip stays dry
      K.rod(pt, [pt[0] + 0.004, pt[1] + 0.002, rim], 0.0014, 'chrome', { in: body }); const grip = K.rod([pt[0] + 0.004, pt[1] + 0.002, rim], [pt[0] + 0.005, pt[1] + 0.003, rim + 0.012], 0.0030, 'plastic', { in: body, m: { color: '#2E6FC4' } }); grip.userData.temp = 20;
      const m1 = K.meter('HOT WATER', { at: [-0.128, -0.005, 0], rot: [0, 0, 0.25], w: 0.088, h: 0.055 }), m2 = K.meter(solid ? MAT[p.add].name.toUpperCase() + ' BLOCK' : 'COLD WATER', { at: [0.128, -0.005, 0], rot: [0, 0, -0.25], w: 0.088, h: 0.055 });
      K.cable([e1, [e1[0] - 0.03, 0.05, h + 0.06], [-0.10, 0.06, 0.08], [-0.128, 0.03, 0.03]]);
      const lead = K.cable([[0, 0, 0], [0.01, 0, 0.01], [0.02, 0, 0]]), V3 = K.T.Vector3; let led = -1;                                                     // one end moves with the can, the other stays in its meter
      const drape = l => { if (Math.abs(l - led) < 1e-5) return; led = l; const a = z0 + l + rim + 0.011, top = Math.max(a + 0.014, h + 0.024), x0 = pt[0] + 0.005, y0 = pt[1] + 0.003; lead.geometry.dispose(); lead.geometry = new K.T.TubeGeometry(new K.T.CatmullRomCurve3([[x0, y0, a], [x0 + 0.002, y0 + 0.001, (a + top) / 2 + 0.002], [x0 + 0.012, y0 + 0.006, top], [0.062, 0.036, Math.max(0.075, top * 0.72)], [0.104, 0.050, 0.060], [0.128, 0.028, 0.030]].map(q => new V3(q[0], q[1], q[2])), false, 'centripetal'), 90, 0.0016, 10, false); };
      const st = K.puffs(12, { at: [0, 0, h * 0.85], spread: 0.03, rise: 0.10, size: 0.03, alpha: 0.10 }), hot = new K.T.Color('#F2694A'), mid = new K.T.Color('#A67BD8'), cool = new K.T.Color('#3FA2EA'), c = new K.T.Color(), tint = T => { const w = clamp((T - 10) / 80, 0, 1); return w < 0.5 ? c.copy(cool).lerp(mid, w * 2) : c.copy(mid).lerp(hot, w * 2 - 1); };
      const n = 46, dots = K.swarm(n, 0.0013, 'glow', { m: { color: '#FFB25E' }, cast: false, seg: 8, order: 6 });
      return s => {
        const Q = runOf(s), q = rowNear(Q.rows, s.ts), u = clamp(s.ta / PLACE, 0, 1), lift = liftNow(s); drape(lift);
        body.position.z = z0 + lift;
        const A = Math.PI * rc * rc, lv0 = p.mH / 998 / A, dip = clamp(1 - lift / lv0, 0, 1), lv = lv0 + (geo.level - lv0) * dip;
        v.fill(z0 + lv, null, 0.42); v.liquid.material.color.copy(tint(q.TH)); v.liquid.userData.temp = q.TH; v.userData.temp = 20 + (q.TH - 20) * 0.8; { const cam = s.p.view === 'ir'; v.visible = !cam; const under = Math.min(lv, lift); iw.visible = cam && lv - under > 0.0005; iw.position.z = z0 + under; iw.scale.z = Math.max(0.0005, lv - under); iu.visible = cam && under > 0.0005; iu.scale.z = Math.max(0.0005, under); iw.userData.temp = iu.userData.temp = tip1.userData.temp = q.TH; } if (shell) shell.userData.temp = p.cup === 'foam' ? 20 + (q.TH - 20) * 0.12 : seen(q.TH, 0.16);
        if (cw) { cw.material.color.copy(tint(q.TC)); cw.userData.temp = q.TC; body.userData.temp = q.TC; } else { slug.userData.temp = seen(q.TC, MAT[p.add].eps); body.userData.temp = q.TC; }
        thr.forEach(t => { t.visible = u < 1; }); if (lid) { lid.position.set(0, 0, h + 0.005 + (1 - clamp((s.ta - PLACE) / 0.7, 0, 1)) * 0.10); lid.visible = s.ta > PLACE; }
        // energy going in through the metal: as many grains as the power says
        const P = Math.abs(Q.G * (q.TH - q.TC)), P0 = Q.G * Math.abs(Q.rows[0].TH - Q.rows[0].TC), vis = u < 1 ? 0 : Math.round(n * clamp(P / Math.max(1, P0), 0, 1)), ri = solid ? geo.side / 2 : RCAN, dn = q.TH >= q.TC ? 1 : -1;
        for (let i = 0; i < vis; i++) { let f = (hsh(i, 1) + s.ta * 0.35) % 1; if (dn < 0) f = 1 - f; const a = -Math.PI / 2 + (hsh(i, 2) - 0.5) * 2.0, rr = rc * 0.96 + (ri * 0.55 - rc * 0.96) * f; dots.at(i, rr * Math.cos(a), rr * Math.sin(a), z0 + 0.003 + (Math.min(geo.level, solid ? geo.ht : geo.can) - 0.004) * hsh(i, 3), Math.min(1, 2 * Math.sin(f * Math.PI))); } dots.done(vis);
        st.emit = p.cup === 'foam' && s.ta > PLACE + 0.5 ? 0 : clamp((q.TH - 45) / 40, 0, 1); st.step(s.ta);
        m1.show(q.TH.toFixed(1), '°C', '#FFB27A'); m2.show(q.TC.toFixed(1), '°C', '#8FD0FF');
      };
    }, { focus: [0, 0, 0.07], radius: 0.34, frame: [[-0.172, -0.055, 0], [0.172, 0.04, Math.max(h + 0.056, z0 + lift0 + rim + 0.034)]], view: { theta: -Math.PI / 2, phi: 0.22 } });
    G.draw(g, S, sc, { ir, bg: ir ? '#0B0524' : BG });
    const thing = solid ? MAT[p.add].name + ' block' : 'cold water', m0 = R.tEq != null && S.ts > 0 && S.ts >= R.tEq, rE = m0 ? rowNear(R.rows, R.tEq) : r, mT = ((rE.TH + rE.TC) / 2).toFixed(1);
    const held = S.ta < PLACE, gH = (p.mH * 1000).toFixed(0) + ' g of hot water', gC = (p.mC * 1000).toFixed(0) + ' g ' + (solid ? MAT[p.add].name + ' block' : 'cold, in a thin can');
    // the can's whole way down is what the student watches: the water, the can and the grains stay uncovered from the start.
    // Its label steps aside while it is lowered, and comes back once, in its last place
    const zt = Math.min(h, z0 + Math.max(geo.level, lift0 + (solid ? geo.ht : geo.can))), wq = [0, 1, 2, 3, 4, 5, 6, 7].map(i => G.at(S, [i & 1 ? rc * 0.9 : -rc * 0.9, i & 2 ? rc * 0.9 : -rc * 0.9, i & 4 ? zt : z0])), wx = Math.min(...wq.map(c => c.x)), wy = Math.min(...wq.map(c => c.y)), clear = [{ x: 0, y: 0, w: g.w, h: K0.HDR }, { x: wx, y: wy, w: Math.max(...wq.map(c => c.x)) - wx, h: Math.max(...wq.map(c => c.y)) - wy }];
    if (g.w < 760) G.labels(g, S, [{ at: [0.0, -(held ? rc : solid ? geo.side / 2 : RCAN) * 0.8, z0 + 0.010], text: held ? gH : gC, sub: held ? 'the ' + (solid ? 'block is ' : 'can holds ') + (p.mC * 1000).toFixed(0) + ' g' + (solid ? '' : ' of cold') : 'in ' + gH, side: 'b' }], { avoid: clear });   // the meters name the two waters
    else G.labels(g, S, [{ at: [-rc * 0.80, -rc * 0.5, z0 + geo.level * 0.45], text: 'hot water, ' + (p.mH * 1000).toFixed(0) + ' g', sub: 'in a ' + (p.cup === 'foam' && S.ta < PLACE ? 'foam cup, lid still off' : CUPS[p.cup].name), side: 2.2, colour: '#FFC79A' }, S.ta > 0.02 && S.ta < PLACE ? null : { at: [solid ? geo.side * 0.3 : 0.016, solid ? -geo.side / 2 : -0.022, z0 + liftNow(S) + (solid ? geo.ht : geo.can) * 0.4], text: thing + ', ' + (p.mC * 1000).toFixed(0) + ' g', sub: solid ? null : 'in a thin metal can', side: 0.95, colour: '#BFE2FF' }], { avoid: clear });
    K0.header(g, S.ts <= 0 ? (solid ? 'The ' + thing + ' goes in at ' + p.TC + ' °C; the hot water is at ' + p.TH + ' °C' : 'A can of cold water, ' + p.TC + ' °C, goes into hot water at ' + p.TH + ' °C') : m0 ? (S.ts < R.tEq * 1.4 + 15 ? 'They have met, at ' + mT + ' °C: thermal equilibrium' : 'They met at ' + mT + ' °C. Now both ' + (+mT > 20 ? 'cool' : 'warm') + ' together to the room’s 20 °C') : 'The hot water has cooled to ' + r.TH.toFixed(1) + ' °C and the ' + thing + ' has warmed to ' + r.TC.toFixed(1) + ' °C',
      m0 && r.TC > r.TH + 0.25 ? 'after ' + fT(S.ts) + ' · the outer water loses heat to the room first, so a little energy now comes back out of the ' + (solid ? 'block' : 'can') : S.ts <= 0 ? 'one thermometer in each · the clock starts when the ' + (solid ? 'block' : 'can') + ' is in' : 'after ' + fT(S.ts) + ' · the hot water has lost ' + fJ(r.lostH) + ' · the ' + thing + ' has gained ' + fJ(r.gainC) + ' · the room took ' + fJ(r.toRoom) + (ir && solid ? ' · black tape shows the block’s true temperature' : ''));
  }
  function drawStage(S, g) {
    const p = S.p;
    ({ direction: drawDirection, conduction: drawConduction, convection: drawConvection, radiation: drawRadiation, materials: drawMaterials, equilibrium: drawEquilibrium })[p.setup](S, g);
  }
  /* the gold rings: slide the thermopile along its rail, carry the heater to the corner, the middle or the top */
  function onDrag(S, e) {
    const p = S.p, c = S.cam;
    if (e.id === 'pile') { const a = window.GL3.at(S, [0.017, -0.05 + PY, 0.018]), b = window.GL3.at(S, [0.017, -0.30 + PY, 0.018]), dx = b.x - a.x, dy = b.y - a.y; p.dist = clamp(Math.round(((e.x - a.x) * dx + (e.y - a.y) * dy) / (dx * dx + dy * dy) * 0.25 * 100) / 100, 0.05, 0.25); S.seenF = {}; S.cond = [p.Tw, p.dist, p.Troom].join(); }
    // the turntable: a tap turns the next face to the thermopile, a pull turns it a face for every 45 pixels
    if (e.id === 'turn') { const go = n => { p.face = FACE_ORDER[(FACE_ORDER.indexOf(p.face) + n + 4) % 4]; }; if (e.phase === 'start') { S.pull = 0; S.turned = false; } if (e.phase === 'move') { S.pull += e.dx; while (Math.abs(S.pull) > 45) { const n = S.pull > 0 ? 1 : -1; go(n); S.pull -= 45 * n; S.turned = true; } } if (e.phase === 'end' && !S.turned) go(1); }
    if (e.id === 'heater' && e.phase !== 'start') { const l = window.GL3.at(S, [-TANK.W / 2 + 0.04, -0.02, 0.014]), m = window.GL3.at(S, [0, -0.02, 0.014]), t = window.GL3.at(S, [0, -0.02, TANK.H - 0.01]), d = q => Math.hypot(e.x - q.x, e.y - q.y), n = [['left', d(l)], ['centre', d(m)], ['top', d(t)]].sort((a, b) => a[1] - b[1])[0][0]; if (n !== p.pos) { p.pos = n; setup(S); } }
  }

  /* ============================================================
     PLOTS
     ============================================================ */
  const past = (rows, S) => rows.filter(r => r.t <= S.ts + 1e-6);           // a graph shows what has happened, never what will
  const met = S => { const t = metAt(S); return t != null && S.ts > 0 && S.ts >= t; };
  const ROD_COL = { copper: '#F0703A', alu: '#E8EDF4', brass: '#F5CF3D', iron: '#97A1AE', steel: '#6F8FF0', glass: '#7FE3F5', wood: '#7CC77A' };
  function plot1(S, g) {
    const p = S.p, K = kit(), T = g.theme;
    if (p.setup === 'direction') {
      const R = runOf(S), Kk = K.plotKey(g, [{ c: MAT[p.matA].colour, label: MAT[p.matA].name }, { c: MAT[p.matB].colour, label: MAT[p.matB].name }, { c: '#E8EEF8', label: 'shared temperature, no losses', dash: [4, 3] }]);
      const lo = Math.min(p.TA, p.TB, 20) - 5, hi = Math.max(p.TA, p.TB, 20) + 5;
      const P = g.Plot({ xmin: 0, xmax: Math.min(20, 25 * rateOf(S) / 60), ymin: lo, ymax: hi, pad: { t: Kk.t }, xlabel: 'minutes', ylabel: '°C', xfmt: v => v.toFixed(1), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { if (met(S)) P.hline(R.Tmix, '#E8EEF8', [4, 3]); P.line(past(R.rows, S).map(r => [r.t / 60, r.TA]), MAT[p.matA].colour, 2.4); P.line(past(R.rows, S).map(r => [r.t / 60, r.TB]), MAT[p.matB].colour, 2.4); });
      Kk.draw(P); return;
    }
    if (p.setup === 'conduction') {
      const R = runOf(S), Kk = K.plotKey(g, RODS.map(k => ({ c: ROD_COL[k], label: MAT[k].name.replace('stainless ', '') })));
      const P = g.Plot({ xmin: 0, xmax: 30, ymin: 0, ymax: Math.max(25, (R.copper.frames[R.copper.frames.length - 1].x - ROD.dip) * 110), pad: { t: Kk.t }, xlabel: 'minutes', ylabel: 'wax melted (cm)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { RODS.forEach(k => P.line(R[k].frames.filter(f => f.t <= S.ts).map(f => [f.t / 60, Math.max(0, f.x - ROD.dip) * 100]), ROD_COL[k], 2.2)); });
      Kk.draw(P); return;
    }
    if (p.setup === 'convection') {
      const rows = S.tankRows, Kk = K.plotKey(g, [{ c: '#FF7A45', label: 'top probe' }, { c: '#5FA8E8', label: 'bottom probe' }]);
      const t1 = Math.max(60, rows.length ? rows[rows.length - 1].t : 60), lo = 19.9, hi = Math.max(20.6, ...rows.map(r => Math.max(r.top, r.bot))) + 0.1;
      const P = g.Plot({ xmin: 0, xmax: t1, ymin: lo, ymax: hi, pad: { t: Kk.t }, xlabel: 'seconds', ylabel: '°C', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(1) }).frame();
      P.clip(() => { P.line(rows.map(r => [r.t, r.top]), '#FF7A45', 2); P.line(rows.map(r => [r.t, r.bot]), '#5FA8E8', 2); });
      Kk.draw(P); return;
    }
    if (p.setup === 'radiation') {
      const vals = FACE_ORDER.map(f => f === p.face ? S.mv : S.seenF[f]), ymax = Math.max(0.5, leslie({ Tw: p.Tw, face: 'black', d: p.dist, Troom: p.Troom }).mV) * 1.2;
      const P = g.Plot({ xmin: -0.5, xmax: 3.5, ymin: 0, ymax, pad: { t: 14 }, xlabel: 'face turned to the thermopile', ylabel: 'reading (mV)', xticks: [0, 1, 2, 3], xfmt: v => ['black', 'white', 'dull', 'polished'][Math.round(v)] || '', yfmt: v => v.toFixed(1) }).frame();
      P.clip(() => vals.forEach((v, i) => { if (v != null) P.area([[i - 0.3, Math.max(v, 0)], [i + 0.3, Math.max(v, 0)]], 0, g.alpha(FACE_ORDER[i] === p.face ? '#FF7A45' : '#9AA4B4', 0.8)); }));
      vals.forEach((v, i) => P.tag(i, (v == null ? 0 : Math.max(v, 0)) + ymax * 0.05, v == null ? (g.w < 480 ? '?' : 'not measured yet') : v.toFixed(2), T['text-2'], 'center'));
      return;
    }
    if (p.setup === 'materials') {
      const R = runOf(S), Kk = K.plotKey(g, [{ c: MAT[p.mat1].colour, label: 'ice on ' + MAT[p.mat1].name }, { c: MAT[p.mat2].colour === '#2F3744' ? '#8E98A6' : MAT[p.mat2].colour, label: 'ice on ' + MAT[p.mat2].name }]);
      const P = g.Plot({ xmin: 0, xmax: 20, ymin: 0, ymax: 10.5, pad: { t: Kk.t }, xlabel: 'minutes', ylabel: 'ice melted (g)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(past(R.a.rows, S).map(r => [r.t / 60, r.melted * 1000]), MAT[p.mat1].colour, 2.4); P.line(past(R.b.rows, S).map(r => [r.t / 60, r.melted * 1000]), MAT[p.mat2].colour === '#2F3744' ? '#8E98A6' : MAT[p.mat2].colour, 2); });
      Kk.draw(P); return;
    }
    const R = runOf(S), Kk = K.plotKey(g, [{ c: '#FFB27A', label: 'hot water' }, { c: '#7CC8FF', label: p.add === 'cold' ? 'cold water' : MAT[p.add].name }, { c: '#E8EEF8', label: 'if none leaked away', dash: [4, 3] }]);
    const P = g.Plot({ xmin: 0, xmax: 25 * rateOf(S) / 60, ymin: Math.min(p.TC, 20) - 3, ymax: p.TH + 3, pad: { t: Kk.t }, xlabel: 'minutes', ylabel: '°C', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
    P.clip(() => { if (met(S)) P.hline(R.Tideal, '#E8EEF8', [4, 3]); P.line(past(R.rows, S).map(r => [r.t / 60, r.TH]), '#FFB27A', 2.4); P.line(past(R.rows, S).map(r => [r.t / 60, r.TC]), '#7CC8FF', 2.4); });
    Kk.draw(P);
  }
  function plot2(S, g) {
    const p = S.p, K = kit(), T = g.theme;
    if (p.setup === 'direction') {
      const CA = p.mA * MAT[p.matA].c, cB = MAT[p.matB].c, pts = []; for (let m = 0.05; m <= 2.001; m += 0.05) pts.push([m, (CA * p.TA + m * cB * p.TB) / (CA + m * cB)]);
      const Kk = K.plotKey(g, [{ c: '#FFB27A', label: 'where they meet, against the mass of ' + MAT[p.matB].name }, { c: '#FFD36B', label: 'yours', dot: true }]);
      const P = g.Plot({ xmin: 0, xmax: 2, ymin: Math.min(p.TA, p.TB) - 3, ymax: Math.max(p.TA, p.TB) + 3, pad: { t: Kk.t }, xlabel: 'mass of the ' + MAT[p.matB].name + ' block (kg)', ylabel: '°C', xfmt: v => v.toFixed(1), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(pts, '#FFB27A', 2); if (met(S)) P.dot(p.mB, runOf(S).Tmix, 5, '#FFD36B', '#05080F'); });
      Kk.draw(P); return;
    }
    if (p.setup === 'conduction') {
      const R = runOf(S), x = k => Math.max(0, rodFrame(R[k], S.ts).x - ROD.dip) * 100, Kk = K.plotKey(g, [{ c: '#FFD36B', label: 'each rod, now', dot: true }]);
      const P = g.Plot({ xmin: 0, xmax: 28, ymin: 0, ymax: Math.max(5, (R.copper.frames[R.copper.frames.length - 1].x - ROD.dip) * 115), pad: { t: Kk.t }, xlabel: 'how well it conducts (steel = 1)', ylabel: 'wax melted (cm)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      const rel = k => MAT[k].k / MAT.steel.k; if (S.ts < 45) { P.tag(14, P.cfg.ymax * 0.5, 'fills in as the wax melts', T['text-3'], 'center'); Kk.draw(P); return; }
      P.clip(() => RODS.forEach(k => P.dot(rel(k), x(k), 5.5, ROD_COL[k], '#05080F')));
      RODS.slice(0, 5).forEach(k => P.tag(rel(k), x(k), MAT[k].name.replace('stainless ', ''), T['text-2'], k === 'iron' ? 'right' : 'left', 0, 5)); P.tag(0.6, (x('glass') + x('wood')) / 2, 'glass, wood', T['text-2'], 'left', 0);
      Kk.draw(P); return;
    }
    if (p.setup === 'convection') {
      const nx = TANK.nx, ny = TANK.ny, prof = []; for (let j = 0; j < ny; j++) { let s = 0; for (let i = 1; i < nx - 1; i++) s += S.tank.T[j * nx + i]; prof.push([s / (nx - 2), (j + 0.5) / ny * TANK.H * 100]); }
      const lo = Math.min(...prof.map(q => q[0])), hi = Math.max(lo + 0.3, ...prof.map(q => q[0]));
      const P = g.Plot({ xmin: lo - 0.05, xmax: hi + 0.05, ymin: 0, ymax: TANK.H * 100, pad: { t: 14 }, xlabel: 'mean temperature across the tank (°C)', ylabel: 'height (cm)', xfmt: v => v.toFixed(2), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => P.line(prof, '#FF7A45', 2.4));
      P.tag(lo, TANK.H * 92, p.pos === 'top' ? 'warm on top, cool below' : 'floor to surface, averaged across', T['text-3'], 'left');
      return;
    }
    if (p.setup === 'radiation') {
      const Kk = K.plotKey(g, FACE_ORDER.map(f => ({ c: FACES[f].line, label: FACES[f].name })).concat([{ c: '#FF7A45', label: 'yours', dot: true }]));
      const pts = f => { const out = []; for (let T = 20; T <= 100.001; T += 2) out.push([T, leslie({ Tw: T, face: f, d: p.dist, Troom: p.Troom }).mV]); return out; };
      const ymax = leslie({ Tw: 100, face: 'black', d: p.dist, Troom: p.Troom }).mV * 1.1 + 0.05;
      const P = g.Plot({ xmin: 20, xmax: 100, ymin: Math.min(0, leslie({ Tw: 20, face: 'black', d: p.dist, Troom: p.Troom }).mV), ymax, pad: { t: Kk.t }, xlabel: 'water in the cube (°C)', ylabel: 'thermopile (mV)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(1) }).frame();
      P.clip(() => { FACE_ORDER.filter(f => S.seenF[f] != null).forEach(f => P.line(pts(f), FACES[f].line, 2)); P.dot(p.Tw, S.mv, 5, '#FF7A45', '#05080F'); });
      P.tag(24, ymax * 0.9, 'hotter water: the line gets steeper', T['text-3']);
      Kk.draw(P); return;
    }
    if (p.setup === 'materials') {
      const ks = [p.mat1, p.mat2].concat(['alu', 'steel', 'granite', 'glass', 'acrylic', 'wood', 'foam'].filter(k => k !== p.mat1 && k !== p.mat2)).slice(0, 7).sort((a, b) => contactT(MAT.skin, 33, MAT[a], p.Tr) - contactT(MAT.skin, 33, MAT[b], p.Tr)), v = ks.map(k => contactT(MAT.skin, 33, MAT[k], p.Tr)), lo = Math.floor(Math.min(p.Tr, 33) - 2);
      const P = g.Plot({ xmin: -0.5, xmax: 6.5, ymin: lo, ymax: Math.max(36, p.Tr + 2), pad: { t: 14 }, xlabel: 'every block is at ' + p.Tr + ' °C', ylabel: 'skin touching it (°C)', xticks: [0, 1, 2, 3, 4, 5, 6], xfmt: i => ks[Math.round(i)] ? MAT[ks[Math.round(i)]].name.replace('stainless ', '').split(' ')[0] : '', yfmt: q => q.toFixed(0) }).frame();
      P.clip(() => { if (S.ta > LAND + 0.8) v.forEach((q, i) => P.area([[i - 0.3, q], [i + 0.3, q]], lo, g.alpha(ks[i] === p.mat1 || ks[i] === p.mat2 ? '#FF9E7A' : '#9AA4B4', 0.8))); P.hline(p.Tr, '#7CC8FF', [4, 3]); });
      if (S.ta > LAND + 0.8) v.forEach((q, i) => P.tag(i, q + 0.8, q.toFixed(1), T['text-2'], 'center')); return;
    }
    const R = runOf(S), e = R.rows[R.rows.length - 1], r = rowNear(R.rows, S.ts);
    const vals = [['lost by the hot', r.lostH, '#FFB27A'], ['gained by the cold', r.gainC, '#7CC8FF'], ['to the room', r.toRoom, '#9AA4B4']], ymax = Math.max(1, e.lostH) * 1.15;
    const P = g.Plot({ xmin: -0.5, xmax: 2.5, ymin: 0, ymax: ymax / 1000, pad: { t: 14 }, xlabel: '', ylabel: 'kJ', xticks: [0, 1, 2], xfmt: v => (vals[Math.round(v)] || [''])[0], yfmt: v => v.toFixed(1) }).frame();
    P.clip(() => vals.forEach((v, i) => P.area([[i - 0.3, v[1] / 1000], [i + 0.3, v[1] / 1000]], 0, g.alpha(v[2], 0.85))));
    vals.forEach((v, i) => P.tag(i, v[1] / 1000 + ymax / 1000 * 0.04, fJ(v[1]), T['text-2'], 'center'));
  }

  /* ============================================================
     READOUTS, EQUATION
     ============================================================ */
  function readouts(S) {
    const p = S.p;
    if (p.setup === 'direction') {
      const R = runOf(S), r = rowNear(R.rows, S.ts);
      return [{ label: MAT[p.matA].name + ' block', value: r.TA.toFixed(1), unit: '°C', flag: 'accent' }, { label: MAT[p.matB].name + ' block', value: r.TB.toFixed(1), unit: '°C' },
        { label: 'Energy crossing each second', value: S.ts > 0 ? Math.abs(r.q).toFixed(1) : '–', unit: 'J', hint: S.ts <= 0 ? 'not touching yet' : Math.abs(r.q) < 0.05 ? 'level' : (r.q >= 0 ? MAT[p.matA].name + ' → ' + MAT[p.matB].name : MAT[p.matB].name + ' → ' + MAT[p.matA].name) }, { label: 'Crossed so far', value: fJ(Math.abs(r.Q)) },
        { label: 'To warm each block by 1 °C', value: R.CA.toFixed(0) + ' · ' + R.CB.toFixed(0), unit: 'J', hint: MAT[p.matA].name + ' · ' + MAT[p.matB].name }];
    }
    if (p.setup === 'conduction') {
      const R = runOf(S), out = [{ label: 'Time', value: fT(S.ts), flag: 'accent' }];
      RODS.forEach(k => out.push({ label: MAT[k].name.replace('stainless ', '').replace('pine ', ''), value: (Math.max(0, rodFrame(R[k], S.ts).x - ROD.dip) * 100).toFixed(1), unit: 'cm', hint: S.ts < 600 ? '' : k === 'steel' ? 'the others are compared with this' : 'conducts ' + (MAT[k].k / MAT.steel.k).toFixed(MAT[k].k > 60 ? 0 : MAT[k].k > 0.5 ? 2 : 3) + ' × steel' })); return out;
    }
    if (p.setup === 'convection') {
      const st = tankStats(S.tank);
      return [{ label: 'Top probe', value: st.top.toFixed(2), unit: '°C' }, { label: 'Bottom probe', value: st.bot.toFixed(2), unit: '°C' }, { label: 'Fastest ' + liq(p), value: (st.umax * 1000).toFixed(1), unit: 'mm/s' },
        { label: 'Energy put in', value: fJ(S.tank.heat) }, { label: 'Whole tank warmer by', value: (st.mean - 20).toFixed(2), unit: '°C', hint: 'on average' }];
    }
    if (p.setup === 'radiation') {
      const L0 = leslie({ Tw: p.Tw, face: p.face, d: p.dist, Troom: p.Troom });
      return [{ label: 'Thermopile', value: S.mv.toFixed(2), unit: 'mV', flag: 'accent' }, { label: 'Face', value: FACES[p.face].name }, { label: 'Leaves each square metre', value: L0.M.toFixed(0), unit: 'J each second' }, { label: 'Distance', value: (p.dist * 100).toFixed(0), unit: 'cm' }, { label: 'Faces measured', value: Object.keys(S.seenF).length + ' of 4' }];
    }
    if (p.setup === 'materials') {
      const R = runOf(S), a = rowNear(R.a.rows, S.ts), b = rowNear(R.b.rows, S.ts);
      return [{ label: 'Time', value: fT(S.ts), flag: 'accent' }, { label: 'Skin, first touch on ' + MAT[p.mat1].name, value: S.ta > LAND ? touch(S, p.mat1).toFixed(1) : '–', unit: '°C' }, { label: 'Skin, first touch on ' + MAT[p.mat2].name, value: S.ta > LAND ? touch(S, p.mat2).toFixed(1) : '–', unit: '°C' },
        { label: 'Ice melted on ' + MAT[p.mat1].name, value: (a.melted * 1000).toFixed(1), unit: 'g' }, { label: 'Ice melted on ' + MAT[p.mat2].name, value: (b.melted * 1000).toFixed(1), unit: 'g' }];
    }
    const R = runOf(S), r = rowNear(R.rows, S.ts);
    return [{ label: 'Hot water', value: r.TH.toFixed(1), unit: '°C', flag: 'accent' }, { label: p.add === 'cold' ? 'Cold water' : MAT[p.add].name + ' block', value: r.TC.toFixed(1), unit: '°C' }, { label: 'Lost by the hot water', value: fJ(r.lostH) }, { label: 'Gained by the cold side', value: fJ(r.gainC) }, { label: 'Leaked to the room', value: fJ(r.toRoom), hint: CUPS[p.cup].name }];
  }
  /* the relation in words, for everyone; the symbols are behind "Go deeper" */
  const PLAIN = {
    direction: 'Energy moves from the hotter thing to the cooler thing until both are at the same temperature. The bigger the temperature difference, the faster it moves. Cold never moves.',
    conduction: 'In a solid, hot particles shake hard and jostle their neighbours, passing energy along. In metals tiny loose electrons carry it too, so metals pass it on fastest.',
    convection: 'Warm water spreads out a little, so a cupful of it is lighter than a cupful of cool water. The cool water sinks under it and pushes it up. That keeps the water going round.',
    radiation: 'Every warm surface sends out invisible infrared light, even across empty space. Painted surfaces send out a lot. Shiny bare metal sends out very little.',
    materials: 'Both blocks begin at the same temperature. The metal takes energy from your finger, or gives it to the ice, much faster. Fast energy loss is what your skin feels as cold.',
    equilibrium: 'The energy lost by the hot water = the energy gained by the cold side + what leaks to the room. When both reach one temperature, the flow between them stops.'
  };
  function equation(S) {
    const p = S.p, E = L.E, eq = ' ' + E.op('=') + ' ';
    if (p.setup === 'direction') return 'energy each second' + eq + E.v('G') + ' × (' + E.v('T') + E.sub('hot') + ' − ' + E.v('T') + E.sub('cool') + ')';
    if (p.setup === 'conduction') return 'energy each second' + eq + E.v('k') + ' × ' + E.frac('area', 'length') + ' × (' + E.v('T') + E.sub('hot') + ' − ' + E.v('T') + E.sub('cool') + ')';
    if (p.setup === 'convection') return 'push upward' + eq + 'weight of the cool water moved aside − weight of the warm water';
    if (p.setup === 'radiation') { const L0 = leslie({ Tw: p.Tw, face: p.face, d: p.dist, Troom: p.Troom }); return 'energy from each square metre each second' + eq + E.v('ε') + ' σ (' + E.v('T') + '⁴ − ' + E.v('T') + E.sub('room') + '⁴)' + eq + E.n(L0.M.toFixed(0), 'J'); }
    if (p.setup === 'materials') return E.v('T') + E.sub('touch') + eq + E.frac(E.v('e') + E.sub('skin') + E.v('T') + E.sub('skin') + ' + ' + E.v('e') + E.sub('block') + E.v('T') + E.sub('block'), E.v('e') + E.sub('skin') + ' + ' + E.v('e') + E.sub('block'));
    return E.v('m') + E.sub('hot') + E.v('c') + E.sub('hot') + ' × (drop)' + eq + E.v('m') + E.sub('cold') + E.v('c') + E.sub('cold') + ' × (rise) + leak';
  }
  const EQ_NOTE = {
    direction: 'G says how good the contact is: thermal paste is best, a sheet of card is poor. The block that needs more energy for each degree changes temperature less, so the meeting point is nearer to where it started.',
    conduction: 'k is the conductivity: how well the material passes energy along. Copper’s is 401, steel’s 16, wood’s 0.12. A rod also loses energy to the air from its sides, so in the end the wax stops melting. For long rods, a material that conducts 4 times as well melts its wax twice as far.',
    convection: 'The moving water in this tank is computed on a grid of 4 mm squares from exactly this push, the water’s own stickiness and the energy it carries. Heat it from the top and the light water is already on top, so there is nothing to push.',
    radiation: 'ε is the emissivity, from 0 to 1: black paint 0.95, white paint 0.91, dull aluminium 0.20, polished aluminium 0.05. T is in kelvin (°C + 273). Your eyes judge paint by the light it reflects; the thermopile judges it by the infrared it sends out, and there white paint is almost as strong as black.',
    materials: 'e is large when a material conducts well and also stores a lot of energy: 24 000 for aluminium, 1 200 for skin, 320 for wood. The touching surfaces settle nearer to the one with the larger e, so aluminium drags your skin down almost to its own temperature.',
    equilibrium: 'c is the energy that warms 1 kg by 1 °C: 4186 J for water, 450 J for iron. That is why 100 g of iron at 20 °C cools 100 g of water at 80 °C by only about 6 °C. A foam cup with a lid leaks least.'
  };

  /* what each set-up asks before it runs */
  const share = S => { const R = runOf(S), i = R.rows.findIndex(r => Math.abs(r.TH - r.TC) < 1), r = R.rows[i < 0 ? R.rows.length - 1 : i]; return ((r.TH + r.TC) / 2 - S.p.TC) / (S.p.TH - S.p.TC); };
  const nm0 = k => MAT[k].name;
  const farthest = S => { const R = runOf(S), x = k => { const f = R[k].frames; return f[f.length - 1].x - ROD.dip; }, k = ['copper', 'iron', 'glass', 'wood'].reduce((a, b) => x(b) > x(a) ? b : a); return x(k) < 0.0005 ? 'none' : k; };
  const mvOf = (S, face) => { const v = leslie({ Tw: S.p.Tw, face, d: S.p.dist, Troom: S.p.Troom }).mV; return (v < 0 ? '−' : '') + Math.abs(v).toFixed(2); };
  const PREDICT = {
    direction: { ask: S => 'The ' + nm0(S.p.matA) + ' is at ' + S.p.TA + ' °C and the ' + nm0(S.p.matB) + ' at ' + S.p.TB + ' °C. They touch. What crosses between them?',
      options: S => { const p = S.p, h = p.TA >= p.TB; return p.TA === p.TB ? [{ v: 'a', label: 'Energy, from the ' + nm0(p.matA) }, { v: 'b', label: 'Energy, from the ' + nm0(p.matB) }, { v: 'none', label: 'Nothing' }] : [{ v: 'cold', label: 'Cold, from the ' + nm0(h ? p.matB : p.matA) }, { v: 'heat', label: 'Energy, from the ' + nm0(h ? p.matA : p.matB) }, { v: 'both', label: 'Some of each' }, { v: 'none', label: 'Nothing' }]; },
      answer: S => S.p.TA === S.p.TB ? 'none' : 'heat', done: S => S.p.TA === S.p.TB ? S.ta > 1.5 : S.ta > 7,
      why: S => S.p.TA === S.p.TB ? 'No temperature difference, no flow. Later the room cools or warms one block a little faster than the other, and a little energy starts to cross.' : 'The orange grains and the sensor show one flow only, from hot to cool. The cool block warms because energy arrives.' },
    conduction: { ask: S => 'The bath is at ' + S.p.Tb + ' °C and the wax melts at ' + S.p.wax + ' °C. Which rod will melt its wax the furthest?', options: [{ v: 'copper', label: 'Copper' }, { v: 'iron', label: 'Iron' }, { v: 'glass', label: 'Glass' }, { v: 'wood', label: 'Wood' }, { v: 'none', label: 'None of them' }],
      answer: farthest, done: S => S.ts >= 600, why: S => farthest(S) === 'none' ? 'Even next to the bath the rods stay below ' + S.p.wax + ' °C, because they lose heat to the air. No wax can melt.' : 'Copper passes energy along about 5 times as well as iron and thousands of times as well as wood.' },
    convection: { ask: S => (S.p.pos === 'top' ? 'The heater is at the top of the ' : 'The heater is on the floor of the ') + liq(S.p) + (S.p.pos === 'centre' ? ', in the middle' : '') + ', beside a crystal of purple dye. Where will the dye go?',
      options: S => [{ v: 'round', label: S.p.pos === 'centre' ? 'Up, out and down both sides' : 'Up, across and down the far side' }, { v: 'stay', label: 'It stays level with the heater' }, { v: 'down', label: S.p.pos === 'top' ? 'Straight down' : 'Straight along the floor' }],
      answer: S => S.p.pos === 'top' ? 'stay' : 'round', done: S => S.p.pos === 'top' ? S.tank.t > 130 : !!S.tank.ev.loop || S.tank.t > 600, why: S => S.p.pos === 'top' ? 'What is warm is lighter, and it is already on top. Nothing pushes it down.' : 'The warmed ' + liq(S.p) + ' is lighter, so cool ' + liq(S.p) + ' slides under it and pushes it up. More keeps rising behind it, so what is on top is pushed across and down, and round it goes.' },
    radiation: { ask: S => S.p.Tw === S.p.Troom ? 'The cube is as warm as the room, ' + S.p.Tw + ' °C, and the black face gives 0.00 mV. What will the white painted face give?' : 'The water is at ' + S.p.Tw + ' °C and the room at ' + S.p.Troom + ' °C. The matt black face gives ' + mvOf(S, 'black') + ' mV. What will the white painted face give?',
      options: S => S.p.Tw === S.p.Troom ? [{ v: 'nil', label: '0.00 mV as well' }, { v: 'more', label: 'A small reading' }, { v: 'lots', label: 'A strong reading' }] : [{ v: 'same', label: 'Nearly the same' }, { v: 'half', label: 'About half' }, { v: 'none', label: 'Almost nothing' }], answer: S => S.p.Tw === S.p.Troom ? 'nil' : 'same',
      now: 'Turn the cube to its white face: tap the gold ring on its turntable.', done: S => S.seenF.white != null, why: S => S.p.Tw === S.p.Troom ? 'Both faces send out as much as they take in from a room at the same temperature, so nothing is left to measure.' : 'In infrared, white paint is nearly as strong as black.' + (S.seenF.shiny != null ? ' The polished face sends out hardly any.' : ' Now try the polished face.') },
    materials: { ask: S => 'Both blocks have been in a ' + S.p.Tr + ' °C room all day. Whose ice cube will melt faster?', options: S => [{ v: S.p.mat1, label: 'On the ' + nm0(S.p.mat1) }, { v: S.p.mat2, label: 'On the ' + nm0(S.p.mat2) }, { v: 'tie', label: 'Both the same' }],
      answer: S => { const R = runOf(S), a = R.a.tMelt || 1e9, b = R.b.tMelt || 1e9, m = Q => Q.rows[Q.rows.length - 1].melted; return a !== b ? (a < b ? S.p.mat1 : S.p.mat2) : m(R.a) > m(R.b) ? S.p.mat1 : S.p.mat2; },
      done: S => { const R = runOf(S); return S.ts >= Math.min(R.a.tMelt || 600, R.b.tMelt || 600); }, why: S => 'The ' + nm0(PREDICT.materials.answer(S)) + ' was no warmer, but it hands its energy to the ice faster. It took energy from your finger faster too, so it felt colder.' },
    equilibrium: { ask: S => (S.p.mH * 1000).toFixed(0) + ' g of water at ' + S.p.TH + ' °C, and ' + (S.p.mC * 1000).toFixed(0) + ' g of ' + (S.p.add === 'cold' ? 'water' : nm0(S.p.add)) + ' at ' + S.p.TC + ' °C. Where will they meet?', options: [{ v: 'hot', label: 'Nearer the hot one' }, { v: 'mid', label: 'About halfway' }, { v: 'cool', label: 'Nearer the cool one' }],
      answer: S => { const f = share(S); return f > 0.58 ? 'hot' : f < 0.42 ? 'cool' : 'mid'; }, done: S => met(S), why: S => { const R = runOf(S), r = rowNear(R.rows, R.tEq || 0), dn = (S.p.TH - r.TH).toFixed(0), up = (r.TC - S.p.TC).toFixed(0); return 'The hot water cooled by ' + dn + ' °C and the ' + (S.p.add === 'cold' ? 'cold water' : nm0(S.p.add)) + ' warmed by ' + up + ' °C. ' + (S.p.add === 'cold' ? 'Equal amounts of water meet about halfway; more water on one side pulls the meeting point its way.' : 'Gram for gram, water needs far more energy than ' + nm0(S.p.add) + ' for each degree, so it changes less.'); } }
  };

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const matOpts = keys => keys.map(k => ({ value: k, label: MAT[k].name[0].toUpperCase() + MAT[k].name.slice(1)  }));
  L.register({
    id: 'g6c-heat-transfer',
    grade: 6, unit: '6C', topics: ['C3'],
    subject: 'physics',
    chapter: 'Energy, Heat and Thermal Systems',
    name: 'The Heat Transfer Bench — Conduction, Convection, Radiation',
    exams: ['NGSS MS-PS3-3', 'NGSS MS-PS3-4', 'NGSS MS-PS3-5', 'CAST'],
    weight: 'Core model',
    is3D: true,
    autoplay: true,
    stageHint: S => 'Drag to turn the bench · scroll to zoom' + ({ convection: ' · drag the gold ring to move the heater', radiation: ' · tap the turntable’s ring to turn the cube' }[S.p.setup] || (S.p.view === 'ir' ? ' · you are looking through the thermal camera' : ' · try the thermal camera')),
    predict: PREDICT,
    plain: S => PLAIN[S.p.setup],
    lede: 'Heat moves in three ways, and you can watch each one on the apparatus that first showed it: wax falling from <b>Ingen-Housz’s seven rods</b>, purple dye riding a <b>current in a tank</b>, and <b>Leslie’s cube</b> warming a sensor across empty air. ' +
      'Then use them to answer three puzzles: does cold move, why does metal feel colder than wood, and where do hot and cold meet?',
    params: preset({ setup: 'direction' }),                          // the lab opens on its first tab
    presets: [
      { name: 'Ingen-Housz’s rods in 95 °C water', params: preset({}) },
      { name: 'The same rods through the thermal camera', params: preset({ view: 'ir' }) },
      { name: 'A fan blowing on the rods', params: preset({ h: 35 }) },
      { name: 'Hot aluminium on cold copper', params: preset({ setup: 'direction' }) },
      { name: 'Swap them: cold aluminium, hot copper', params: preset({ setup: 'direction', TA: 10, TB: 80 }) },
      { name: 'A card between the blocks', params: preset({ setup: 'direction', contact: 'card' }) },
      { name: 'Heater at the bottom corner', params: preset({ setup: 'convection' }) },
      { name: 'Heater at the top', params: preset({ setup: 'convection', pos: 'top' }) },
      { name: 'Syrupy glycerol instead of water', params: preset({ setup: 'convection', liq: 'glycerol' }) },
      { name: 'Leslie’s cube: black face', params: preset({ setup: 'radiation' }) },
      { name: 'The polished face through the thermal camera', params: preset({ setup: 'radiation', face: 'shiny', view: 'ir' }) },
      { name: 'Ice on aluminium and on plastic', params: preset({ setup: 'materials' }) },
      { name: 'Ice on steel and on wood', params: preset({ setup: 'materials', mat1: 'steel', mat2: 'wood' }) },
      { name: 'A can of cold water in hot water', params: preset({ setup: 'equilibrium' }) },
      { name: 'A cold iron block into hot water, in a steel mug', params: preset({ setup: 'equilibrium', add: 'iron', mC: 0.2, cup: 'steel' }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, onChange: S => { S.p.view = 'eye'; }, options: SETUPS }] },
      { group: 'Block A', when: is('direction'), items: [
        { key: 'matA', type: 'select', label: 'Material', restructure: true, options: matOpts(['copper', 'alu', 'iron', 'granite']) },
        { key: 'mA', label: 'Mass', min: 0.1, max: 2, step: 0.05, unit: 'kg', fmt: v => v.toFixed(2), restructure: true },
        { key: 'TA', label: 'Starts at', min: -20, max: 100, step: 1, unit: '°C', fmt: v => v.toFixed(0), restructure: true }] },
      { group: 'Block B', when: is('direction'), items: [
        { key: 'matB', type: 'select', label: 'Material', restructure: true, options: matOpts(['copper', 'alu', 'iron', 'granite']) },
        { key: 'mB', label: 'Mass', min: 0.1, max: 2, step: 0.05, unit: 'kg', fmt: v => v.toFixed(2), restructure: true },
        { key: 'TB', label: 'Starts at', min: -20, max: 100, step: 1, unit: '°C', fmt: v => v.toFixed(0), restructure: true },
        { key: 'contact', type: 'select', label: 'Between them', restructure: true, options: Object.keys(CONTACT).map(k => ({ value: k, label: CONTACT[k].name[0].toUpperCase() + CONTACT[k].name.slice(1) })) }] },
      { group: 'The bath and rods', when: is('conduction'), items: [
        { key: 'Tb', label: 'Bath temperature', min: 60, max: 150, step: 1, unit: '°C', fmt: v => v.toFixed(0) + (v > 100 ? ' (oil)' : ''), restructure: true },
        { key: 'd', label: 'Rod diameter', min: 3, max: 12, step: 0.5, unit: 'mm', fmt: v => v.toFixed(1), restructure: true },
        { key: 'h', label: 'Air cooling the rods', min: 5, max: 40, step: 1, fmt: v => v > 20 ? 'a fan (' + v.toFixed(0) + ')' : 'still air (' + v.toFixed(0) + ')', restructure: true },
        { key: 'wax', type: 'select', label: 'Coated with', restructure: true, options: Object.keys(WAXES).map(k => ({ value: +k, label: WAXES[k][0].toUpperCase() + WAXES[k].slice(1) })) }] },
      { group: 'The tank', when: is('convection'), items: [
        { key: 'P', label: 'Heater power', min: 5, max: 60, step: 1, unit: 'W', fmt: v => v.toFixed(0), restructure: true },
        { key: 'pos', type: 'select', label: 'Heater at', restructure: true, options: [{ value: 'left', label: 'Bottom, near the left wall' }, { value: 'centre', label: 'Bottom, in the middle' }, { value: 'top', label: 'The top' }] },
        { key: 'liq', type: 'select', label: 'Liquid', restructure: true, options: Object.keys(LIQS).map(k => ({ value: k, label: LIQS[k].name[0].toUpperCase() + LIQS[k].name.slice(1) })) },
        { key: 'show', type: 'select', label: 'Show', display: true, options: [{ value: 'dye', label: 'Purple dye' }, { value: 'temp', label: 'Temperature' }, { value: 'both', label: 'Both' }] }] },
      { group: 'Leslie’s cube', when: is('radiation'), items: [
        { key: 'Tw', label: 'Water in the cube', min: 20, max: 100, step: 1, unit: '°C', fmt: v => v.toFixed(0), restructure: true },
        { key: 'face', type: 'select', label: 'Face turned to the detector', restructure: true, options: FACE_ORDER.map(k => ({ value: k, label: FACES[k].name[0].toUpperCase() + FACES[k].name.slice(1) })) },
        { key: 'dist', label: 'Detector distance', min: 0.05, max: 0.25, step: 0.01, fmt: v => (v * 100).toFixed(0) + ' cm', restructure: true },
        { key: 'Troom', label: 'Room', min: 0, max: 35, step: 1, unit: '°C', fmt: v => v.toFixed(0), restructure: true }] },
      { group: 'The two blocks', when: is('materials'), items: [
        { key: 'mat1', type: 'select', label: 'Left block', restructure: true, options: matOpts(['alu', 'copper', 'steel', 'granite', 'glass']) },
        { key: 'mat2', type: 'select', label: 'Right block', restructure: true, options: matOpts(['acrylic', 'wood', 'foam', 'glass', 'steel']) },
        { key: 'Tr', label: 'Room (and blocks)', min: 5, max: 32, step: 1, unit: '°C', fmt: v => v.toFixed(0), restructure: true }] },
      { group: 'The hot water', when: is('equilibrium'), items: [
        { key: 'mH', label: 'Hot water', min: 0.1, max: 0.3, step: 0.01, fmt: v => (v * 1000).toFixed(0) + ' g', restructure: true },
        { key: 'TH', label: 'At', min: 40, max: 95, step: 1, unit: '°C', fmt: v => v.toFixed(0), restructure: true },
        { key: 'cup', type: 'select', label: 'In', restructure: true, options: Object.keys(CUPS).map(k => ({ value: k, label: CUPS[k].name[0].toUpperCase() + CUPS[k].name.slice(1) })) }] },
      { group: 'Add', when: is('equilibrium'), items: [
        { key: 'add', type: 'select', label: 'What goes in', restructure: true, options: [{ value: 'cold', label: 'Cold water, in a thin can' }].concat(matOpts(['copper', 'alu', 'iron', 'granite'])) },
        { key: 'mC', label: 'Its mass', min: 0.05, max: 0.2, step: 0.01, fmt: v => (v * 1000).toFixed(0) + ' g', restructure: true },
        { key: 'TC', label: 'At', min: 0, max: 30, step: 1, unit: '°C', fmt: v => v.toFixed(0), restructure: true }] },
      { group: 'Camera', when: is('direction', 'conduction', 'radiation', 'materials', 'equilibrium'), items: [
        { key: 'view', type: 'select', label: 'Look with', display: true, options: [{ value: 'eye', label: 'Your eyes' }, { value: 'ir', label: 'A thermal camera' }] }] }
    ],
    setup,
    step,
    drawStage, onDrag, bloom: false,
    onPointer(S, x, y, down, type) { if (type === 'pointerdown' && window.KITMS) window.KITMS.chipHit(S, x, y); },
    plots: [
      { title: S => ({ direction: 'Both temperatures, minute by minute', conduction: 'How far the wax has melted along each rod', convection: 'The two thermometers in the tank', radiation: 'The faces you have measured', materials: 'Ice melting on each block', equilibrium: 'Hot and cold, meeting' })[S.p.setup], draw(S, g) { plot1(S, g); } },
      { title: S => ({ direction: 'Where they meet, for a lighter or heavier second block', conduction: 'Better conductors melt their wax further', convection: 'The temperature from floor to surface', radiation: 'Thermopile against temperature, every face', materials: 'A 33 °C fingertip on other blocks in the same room', equilibrium: 'Where the energy went' })[S.p.setup], draw(S, g) { plot2(S, g); } }
    ],
    readouts,
    equation,
    eqNote: S => EQ_NOTE[S.p.setup],
    problems: [
      { source: 'NGSS MS-PS3-4 · CAST pattern: comparing two changes',
        q: 'A 0.50 kg aluminium block at 80 °C touches a 0.50 kg copper block at 10 °C. With no heat leaking away they would meet at 59.0 °C. How many more degrees does the copper change by than the aluminium?',
        params: preset({ setup: 'direction' }),
        predict: { label: 'extra change', unit: '°C', tol: 0.03 },
        measure: S => { const T = runOf(S).Tmix; return (T - S.p.TB) - (S.p.TA - T); },
        working: 'Copper warms by 59.0 − 10 = 49.0 °C. Aluminium cools by 80 − 59.0 = 21.0 °C. The difference is <b>28.0 °C</b>. The same energy left one block and entered the other, so copper needs less energy for each degree than the same mass of aluminium.' },
      { source: 'NGSS MS-PS3-3 · CAST pattern: using a model',
        q: 'After 30 minutes in the bath, the wax on the copper rod has melted 17.3 cm along. Copper conducts 25 times as well as stainless steel, and a rod that conducts 25 times as well melts its wax 5 times as far. How far has the wax melted on the steel rod?',
        params: preset({}),
        predict: { label: 'melted length', unit: 'cm', tol: 0.06 },
        measure: S => { const f = runOf(S).steel.frames; return (f[f.length - 1].x - ROD.dip) * 100; },
        working: '17.3 ÷ 5 = <b>3.5 cm</b>. The lab’s steel rod reads 3.3 cm: the far end of the copper rod holds in a little extra heat, so copper runs slightly long.' },
      { source: 'Stretch · beyond MS-PS3-3: an energy sum',
        q: 'The tank holds 2.7 kg of water, and its heater gives 30 J of energy every second. The current carries the warm water round the tank. If no energy leaks out, by how much does the water warm in 10 minutes, on average? Each kilogram needs 4,186 J to warm by 1 °C.',
        params: preset({ setup: 'convection' }),
        predict: { label: 'average rise', unit: '°C', tol: 0.03 },
        measure: S => S.p.P * 600 / tankStats(S.tank).C,
        working: 'Energy: 30 × 600 = 18,000 J. The water needs 2.7 × 4,186 = 11,300 J for each degree. 18,000 ÷ 11,300 = <b>1.6 °C</b>. Without a current all of that energy would stay in the water next to the heater, which would become far hotter while the rest stayed cold.' },
      { source: 'NGSS MS-PS3-3 · CAST pattern: analysing data',
        q: 'Leslie’s cube holds water at 90 °C in a 20 °C room. The thermopile, 10 cm away, reads 5.73 mV from the matt black face. White paint sends out 96 % as much infrared as matt black. What does it read from the white face?',
        params: preset({ setup: 'radiation', face: 'white' }),
        predict: { label: 'reading', unit: 'mV', tol: 0.02 },
        measure: S => leslie({ Tw: S.p.Tw, face: S.p.face, d: S.p.dist, Troom: S.p.Troom }).mV,
        working: '5.73 × 0.96 = <b>5.50 mV</b>. White paint is nearly as strong as black in the infrared. The polished face sends out only a twentieth as much, and gives 0.30 mV.' },
      { source: 'NGSS MS-PS3-3 · CAST pattern: explaining a phenomenon',
        q: 'A fingertip is at 33 °C. When it first touches an aluminium block its skin falls to 20.6 °C; on a pine block at the same temperature it falls to 30.2 °C. How many more degrees does the skin cool on the aluminium than on the pine?',
        params: preset({ setup: 'materials', mat2: 'wood' }),
        predict: { label: 'extra cooling', unit: '°C', tol: 0.03 },
        measure: S => contactT(MAT.skin, 33, MAT.wood, S.p.Tr) - contactT(MAT.skin, 33, MAT.alu, S.p.Tr),
        working: 'On aluminium: 33 − 20.6 = 12.4 °C. On pine: 33 − 30.2 = 2.8 °C. The difference is <b>9.6 °C</b>, although both blocks are at 20 °C. The aluminium draws energy from the skin about 4 times as fast.' },
      { source: 'NGSS MS-PS3-4 · CAST pattern: analysing an investigation',
        q: 'The same 10 g ice cube melts in 107 s on the aluminium block and in 295 s on the stainless steel block. How many times as long does it take on the steel?',
        params: preset({ setup: 'materials', mat2: 'steel' }),
        predict: { label: 'times as long', unit: '×', tol: 0.03 },
        measure: S => runOf(S).b.tMelt / runOf(S).a.tMelt,
        working: '295 ÷ 107 = <b>2.8 times</b> as long. Both blocks began at 20 °C, the same size, with the same cube. Only the material changed, so the material made the difference: aluminium passes energy to the ice faster.' },
      { source: 'NGSS MS-PS3-4 · CAST pattern: equilibrium',
        q: 'A thin can holding 100 g of water at 20 °C stands in 100 g of water at 80 °C, in a foam cup with a lid. If no energy leaks out, at what temperature do they meet?',
        params: preset({ setup: 'equilibrium' }),
        predict: { label: 'mixture', unit: '°C', tol: 0.01 },
        measure: S => runOf(S).Tideal,
        working: 'Equal masses of the same liquid: what one loses the other gains, so they meet halfway: (80 + 20) ÷ 2 = <b>50 °C</b>. The lab’s answer is 50.2 °C because the warm cup hands over a little energy too.' }
    ],
    walkthrough: [
      { title: 'Does cold flow?', ask: 'A hot aluminium block (80 °C) touches a cold copper one (10 °C). Which way will the sensor point?',
        reveal: '<b>From the aluminium to the copper: from hot to cool, always.</b> Swap the temperatures and the arrow swaps. Nothing called “cold” moves. The cool block warms because energy arrives.', params: preset({ setup: 'direction' }) },
      { title: 'Which rod drops its beads first?', ask: 'Seven rods stand in the same hot bath. Put them in order: whose wax melts furthest?',
        reveal: '<b>Copper, aluminium, brass, iron, steel, glass, wood.</b> The better a rod passes energy along, the further its wax melts. Look at the shaking particles behind the rods to see how.', params: preset({}) },
      { title: 'See it with a thermal camera', ask: 'You are now looking through a thermal camera. Where along the copper rod is it hot, and where is it cool?',
        reveal: '<b>Hot at the bath, then cooler and cooler along the rod.</b> The black tape shows this. Bare copper would look cold all along, because it mirrors the cool room. Engineers use the same tape.', params: preset({ view: 'ir' }) },
      { title: 'Heat the top', ask: 'The heater is now at the top of the tank. Will the warm water travel down?',
        reveal: '<b>No, it stays on top.</b> Warm water is lighter, and it is already on top. A current needs heating from below, or cooling from above.', params: preset({ setup: 'convection', pos: 'top' }) },
      { title: 'Is black best?', ask: 'Turn Leslie’s cube: black, white, dull and polished. Which faces send out the most?',
        reveal: '<b>Black and white almost equally; polished aluminium about a twentieth as much.</b> For the heat a surface sends out, paint against bare metal matters far more than colour.', params: preset({ setup: 'radiation' }) },
      { title: 'Same temperature, different feel', ask: 'Both blocks have been in the same room all day. Why does the aluminium feel colder, and melt ice faster?',
        reveal: '<b>It passes energy much faster: out of your finger, and into the ice.</b> Your skin senses its own temperature. Watch the first touch, before the ice: 20.6 °C on aluminium, but 30.2 °C on pine.', params: preset({ setup: 'materials', mat2: 'wood' }) },
      { title: 'Equilibrium', ask: 'A can with 100 g of water at 20 °C stands in 100 g at 80 °C. Where do they end, and where did the energy go?',
        reveal: '<b>They meet close to 50 °C.</b> What the hot water lost is what the cold water gained, plus a little that leaked to the room.', params: preset({ setup: 'equilibrium' }) }
    ],
    quiz: [
      { q: 'You hold a cold can of drink. What actually moves?', options: ['Cold moves from the can into your hand', 'Energy moves from your hand into the can', 'Nothing moves', 'Cold and heat swap'], answer: 1,
        why: 'Energy flows from hotter to colder. Your hand loses energy; that is what “cold” feels like.' },
      { q: 'Ingen-Housz’s wax melts furthest along a copper rod because copper…', options: ['is a better conductor of heat', 'holds more heat', 'is shinier', 'is heavier'], answer: 0,
        why: 'Copper passes energy along better than any other rod here, so more of it gets hot enough to melt wax.' },
      { q: 'A heater at the top of a tank of water…', options: ['makes strong convection currents', 'warms only the top layer, with little mixing', 'boils the bottom first', 'works exactly like one at the bottom'], answer: 1,
        why: 'Warm water rises; if it is already on top, there is nothing to drive circulation.' },
      { q: 'Which face of Leslie’s cube radiates least?', options: ['Matt black', 'White paint', 'Polished aluminium', 'They are all the same'], answer: 2,
        why: 'Bare polished metal sends out very little infrared. Paint of any colour sends out a lot.' },
      { q: 'A metal bench and a wooden bench have been outside all night. The metal feels colder because…', options: ['it is colder', 'it conducts heat away from your skin faster', 'metal makes cold', 'wood is warmer inside'], answer: 1,
        why: 'Both are at the air temperature; the metal takes energy from your skin faster, so your skin cools more.' }
    ],
    notes: '<b>Where this shows up.</b><ul>' +
      '<li><b>Ingen-Housz (1789)</b> compared metals with wax-coated rods; the same idea measures conductivities today, with thermocouples instead of wax.</li>' +
      '<li><b>Convection</b> drives sea breezes, hot-water heating, the circulation in a pan of soup and the mantle under our feet.</li>' +
      '<li><b>Leslie’s cube (1804)</b> showed that a surface’s finish decides how much heat it sends out. It is why space blankets are shiny.</li>' +
      '<li><b>Ice-melting blocks</b> are sold as a classroom puzzle: the “colder-feeling” block melts ice faster.</li></ul>' +
      '<b>What the lab leaves out.</b> Each block in the first experiment has one temperature all through. The tank is worked out as a flat slice, so real eddies are more ragged. The can’s thin wall stores no energy of its own. The fingertip does not warm the block it touches. Particle sizes, shaking and spacing are drawn far larger than life.' +
      '<div class="pyq"><em>Misconception to catch</em> “Cold flows in” and “metal is colder than wood at the same temperature.” Only energy flows, always from hotter to colder; metal only feels colder because it conducts energy away from your skin faster.</div>'
  });

  const MODEL = Object.assign({}, MODEL0, { BASE: () => preset({}), SETUPS });
  L.models = L.models || {};
  L.models['g6c-heat-transfer'] = MODEL;
})(window.InsightLab);
