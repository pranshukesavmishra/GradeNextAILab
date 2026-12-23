/* ============================================================
   GRADE 6 · UNIT E · REGIONAL CLIMATE, ORGANISMS AND HEREDITY
   6E-2  Circulation of Air and Ocean
   (E2.1 Convection cells from unequal heating; E2.2 Circulation cells and
    prevailing winds; E2.3 An introductory Coriolis effect; E2.4 Surface ocean
    currents; E2.5 Temperature, salinity and density in ocean water; E2.6 Heat
    redistribution: one combined model)

   Heat makes a loop in a tank; a planet has loops too, and its spin breaks and
   bends them; a turning floor shows why; wind drives the sea round between its
   coasts; salt and cold sink it; and together, wind and sea keep the planet
   liveable. The model (first part) runs without a page: the tests load it in a
   bare VM. The stages (second part) are drawn in GL3 with a3-g6e.js and the
   sky, sea and clouds of a3-g6e-air.js.
   ============================================================ */
(function (L) {
  'use strict';
  const { TAU, Camera } = L;
  const kit = () => window.KITMS, A3 = () => window.A3_6E, D3 = () => window.A3_6E;                             // the scenery: a3-g6e-air.js
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;

  /* ============================================================
     6E-2  Circulation of Air and Ocean: the model alone (no drawing, no page, no clock, no chance).
     SI units inside; seeded noise only. [law] = physics with published constants; [est.] = an estimate, said so.
     1 tank (convection)  2 loops of a planet  3 turning floor, sink, storm
     4 wind-driven ocean  5 sea water and the gate  6 the planet's heat  7 answers to the predictions
     ============================================================ */
  const M2 = (function () {
    'use strict';
    const G = 9.81, PI = Math.PI, TAU = 2 * PI, DEG = PI / 180;
    const OMEGA = 7.2921e-5, A_E = 6.371e6, YEAR = 3.156e7, DAY = 86400;
    const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
    function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1000003 + 0.5) / 1000003.5; }; }
  
    /* ---------- sea water -------------------------------------------------
       One-atmosphere equation of state EOS-80 (UNESCO 1981; Millero & Poisson 1981), kg/m3, S g/kg, T degC,
       fitted for 0-42 g/kg and -2..40 degC. Freezing point: Millero 1978 (4-40 g/kg). [law] */
    function rhoSW(S, T) {
      const rw = 999.842594 + T * (6.793952e-2 + T * (-9.095290e-3 + T * (1.001685e-4 + T * (-1.120083e-6 + T * 6.536332e-9))));
      if (!(S > 0)) return rw;
      return rw + S * (0.824493 + T * (-4.0899e-3 + T * (7.6438e-5 + T * (-8.2467e-7 + T * 5.3875e-9))))
        + S * Math.sqrt(S) * (-5.72466e-3 + T * (1.0227e-4 - 1.6546e-6 * T)) + 4.8314e-4 * S * S;
    }
    const freezeT = S => (S > 0 ? -0.0575 * S + 1.710523e-3 * S * Math.sqrt(S) - 2.154996e-4 * S * S : 0);
    const bottle = (S, T) => rhoSW(S, T);                       // grams in one litre (1 kg/m3 = 1 g/L)
  
    /* ---------- a box of moving water (used by the tank and by the gate) ----
       2-D Boussinesq flow, u on the upright faces, w on the level faces, everything else in the cells.
       Transport in flux form with van Leer's limiter (nothing is made or lost, no false extremes); pressure
       found exactly each step (cosine transform along x, tridiagonal in z), so the flow neither gathers nor
       thins. Glass floor and ends hold the water still; the surface is free. Eddies smaller than a cell:
       Smagorinsky, coefficient 0.17, which is nought where the water is still. Drag of the front and back glass 12 nu/W2. */
    function box(nx, nz, L, H, W) {
      const N = nx * nz, B = { nx, nz, L, H, W, dx: L / nx, dz: H / nz, u: new Float64Array((nx + 1) * nz), w: new Float64Array(nx * (nz + 1)),
        u2: new Float64Array((nx + 1) * nz), w2: new Float64Array(nx * (nz + 1)), b: new Float64Array(N), nuT: new Float64Array(N), r: new Float64Array(N), h: new Float64Array(N),
        flux: new Float64Array(N), cos: new Float64Array(nx * nx), tc: new Float64Array(N), td: new Float64Array(N), umax: 0, nuMax: 0 };
      for (let k = 0; k < nx; k++) for (let i = 0; i < nx; i++) B.cos[k * nx + i] = Math.cos(PI * k * (i + 0.5) / nx);
      const z2 = 1 / (B.dz * B.dz);
      for (let k = 0; k < nx; k++) {
        const lam = 2 * (Math.cos(PI * k / nx) - 1) / (B.dx * B.dx);
        for (let j = 0; j < nz; j++) {                                          // Thomas factors, one set for each wave k
          let d = lam - (j > 0 ? z2 : 0) - (j < nz - 1 ? z2 : 0); if (k === 0 && j === 0) d -= z2;   // k = 0: pin the free constant
          const den = d - (j > 0 ? z2 * B.tc[(j - 1) * nx + k] : 0);
          B.td[j * nx + k] = 1 / den; B.tc[j * nx + k] = j < nz - 1 ? z2 / den : 0;
        }
      }
      return B;
    }
    const CW = 0.03;                                                            // rubbing on the front and back glass: a flat plate at Re about 2000 (Blasius, 1.328/sqrt Re)
    /* what crosses a face between b and c (a before, d after), speed v, Courant number k */
    function face(v, k, a, b, c, d) {
      const e = c - b;
      if (v >= 0) { const q = b - a, m = q * e; return v * (m > 0 ? b + (1 - k) * m / (q + e) : b); }
      const q = d - c, m = q * e; return v * (m > 0 ? c - (1 + k) * m / (q + e) : c);
    }
    function solveP(B) {                                                        // B.r (div) -> B.r (pressure)
      const { nx, nz, r, h, cos, tc, td } = B, half = nx >> 1, z2 = 1 / (B.dz * B.dz);
      for (let j = 0; j < nz; j++) {
        const o = j * nx;
        for (let i = 0; i < half; i++) { const a = r[o + i], b = r[o + nx - 1 - i]; r[o + i] = a + b; r[o + nx - 1 - i] = a - b; }
        for (let k = 0; k < nx; k++) { let s = 0; const c = k * nx; if (k & 1) for (let i = 0; i < half; i++) s += r[o + nx - 1 - i] * cos[c + i]; else for (let i = 0; i < half; i++) s += r[o + i] * cos[c + i]; h[o + k] = s * (k ? 2 : 1) / nx; }
      }
      for (let k = 0; k < nx; k++) h[k] *= td[k];
      for (let j = 1; j < nz; j++) for (let k = 0, o = j * nx; k < nx; k++) h[o + k] = (h[o + k] - z2 * h[o + k - nx]) * td[o + k];
      for (let j = nz - 2; j >= 0; j--) for (let k = 0, o = j * nx; k < nx; k++) h[o + k] -= tc[o + k] * h[o + k + nx];
      for (let j = 0; j < nz; j++) {
        const o = j * nx;
        for (let i = 0; i < half; i++) { let e = 0, d = 0; for (let k = 0; k < nx; k += 2) e += h[o + k] * cos[k * nx + i]; for (let k = 1; k < nx; k += 2) d += h[o + k] * cos[k * nx + i]; r[o + i] = e + d; r[o + nx - 1 - i] = e - d; }
      }
    }
    /* one step of the flow; B.b = push of buoyancy in each cell, m/s2; nu = the fluid's own viscosity */
    function boxFlow(B, dt, nu) {
      const { nx, nz, dx, dz, u, w, u2, w2, b, nuT, r } = B, n1 = nx + 1, lam = 12 * nu / (B.W * B.W), rub = CW / B.W;
      const cs = 0.17 * 0.17 * dx * dz; let nm = 0;
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {               // small-scale stirring from the local shear
        const f = j * n1 + i, k = j * nx + i, jm = j > 0 ? n1 : 0, jp = j < nz - 1 ? n1 : 0, il = i > 0 ? 1 : 0, ir = i < nx - 1 ? 1 : 0;
        const ux = (u[f + 1] - u[f]) / dx, uz = (u[f + jp] + u[f + jp + 1] - u[f - jm] - u[f - jm + 1]) / (4 * dz), wx = (w[k + ir] + w[k + ir + nx] - w[k - il] - w[k - il + nx]) / (4 * dx);
        const s = cs * Math.sqrt(4 * ux * ux + (uz + wx) * (uz + wx)); nuT[k] = nu + s; if (s > nm) nm = s;
      }
      B.nuMax = nu + nm;
      // along-tank speed: control volumes centred on the upright faces
      const kx = dt / dx, kz = dt / dz;
      for (let j = 0; j < nz; j++) for (let i = 0; i <= nx; i++) u2[j * n1 + i] = u[j * n1 + i];
      for (let k = 0; k < w.length; k++) w2[k] = w[k];
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {               // flux of u through cell centres
        const f = j * n1 + i, v = 0.5 * (u[f] + u[f + 1]), F = face(v, v * kx, i > 0 ? u[f - 1] : u[f], u[f], u[f + 1], i < nx - 1 ? u[f + 2] : u[f + 1]) - 2 * nuT[j * nx + i] * (u[f + 1] - u[f]) / dx;
        u2[f] -= kx * F; u2[f + 1] += kx * F;
      }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {               // flux of w through cell centres
        const k = j * nx + i, v = 0.5 * (w[k] + w[k + nx]), F = face(v, v * kz, j > 0 ? w[k - nx] : w[k], w[k], w[k + nx], j < nz - 1 ? w[k + 2 * nx] : w[k + nx]) - 2 * nuT[k] * (w[k + nx] - w[k]) / dz;
        w2[k] -= kz * F; w2[k + nx] += kz * F;
      }
      for (let j = 1; j < nz; j++) for (let i = 1; i < nx; i++) {               // both through the corners inside
        const f = j * n1 + i, k = j * nx + i, wv = 0.5 * (w[k - 1] + w[k]), uv = 0.5 * (u[f - n1] + u[f]), nc = 0.25 * (nuT[k] + nuT[k - 1] + nuT[k - nx] + nuT[k - nx - 1]);
        const tau = nc * ((u[f] - u[f - n1]) / dz + (w[k] - w[k - 1]) / dx);
        const Fu = face(wv, wv * kz, j > 1 ? u[f - 2 * n1] : u[f - n1], u[f - n1], u[f], j < nz - 1 ? u[f + n1] : u[f]) - tau;
        const Fw = face(uv, uv * kx, i > 1 ? w[k - 2] : w[k - 1], w[k - 1], w[k], i < nx - 1 ? w[k + 1] : w[k]) - tau;
        u2[f - n1] -= kz * Fu; u2[f] += kz * Fu; w2[k - 1] -= kx * Fw; w2[k] += kx * Fw;
      }
      for (let i = 1; i < nx; i++) u2[i] -= kz * nuT[i] * 2 * u[i] / dz;         // the floor holds the water
      for (let j = 1; j < nz; j++) { w2[j * nx] -= kx * nuT[j * nx] * 2 * w[j * nx] / dx; const e = j * nx + nx - 1; w2[e] -= kx * nuT[e] * 2 * w[e] / dx; }
      for (let j = 1; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; const f = j * n1 + i, a = 0.25 * (u[f] + u[f + 1] + u[f - n1] + u[f - n1 + 1]); w2[k] = (w2[k] + dt * 0.5 * (b[k] + b[k - nx])) / (1 + dt * (lam + rub * Math.sqrt(w[k] * w[k] + a * a))); }
      for (let j = 0; j < nz; j++) { for (let i = 1; i < nx; i++) { const f = j * n1 + i, k = j * nx + i, a = 0.25 * (w[k] + w[k - 1] + w[k + nx] + w[k + nx - 1]); u2[f] /= 1 + dt * (lam + rub * Math.sqrt(u[f] * u[f] + a * a)); } u2[j * n1] = 0; u2[j * n1 + nx] = 0; }
      for (let i = 0; i < nx; i++) { w2[i] = 0; w2[nz * nx + i] = 0; }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const f = j * n1 + i, k = j * nx + i; r[k] = (u2[f + 1] - u2[f]) / dx + (w2[k + nx] - w2[k]) / dz; }
      solveP(B);
      let um = 0;
      for (let j = 0; j < nz; j++) for (let i = 1; i < nx; i++) { const f = j * n1 + i, k = j * nx + i; u[f] = u2[f] - (r[k] - r[k - 1]) / dx; }
          for (let j = 1; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; w[k] = w2[k] - (r[k] - r[k - nx]) / dz; }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const f = j * n1 + i, k = j * nx + i, a = Math.max(Math.abs(u[f]), Math.abs(u[f + 1])) / dx + Math.max(Math.abs(w[k]), Math.abs(w[k + nx])) / dz; if (a > um) um = a; }
      B.umax = um;                                                          // 1/s: Courant number per second
    }
    /* carry and spread something held in the cells (warmth, share of left water): books balance to the last digit */
    function boxCarry(B, q, dt, kap) {
      const { nx, nz, dx, dz, u, w, flux, nuT } = B, n1 = nx + 1, kx = dt / dx, kz = dt / dz, nu = B.nu0 || 0;
      flux.fill(0);
      for (let j = 0; j < nz; j++) for (let i = 1; i < nx; i++) {
        const k = j * nx + i, v = u[j * n1 + i], K = kap + 0.5 * (nuT[k] + nuT[k - 1]) - nu, F = (face(v, v * kx, i > 1 ? q[k - 2] : q[k - 1], q[k - 1], q[k], i < nx - 1 ? q[k + 1] : q[k]) - K * (q[k] - q[k - 1]) / dx) * kx;
        flux[k - 1] -= F; flux[k] += F;
      }
      for (let j = 1; j < nz; j++) for (let i = 0; i < nx; i++) {
        const k = j * nx + i, v = w[k], K = kap + 0.5 * (nuT[k] + nuT[k - nx]) - nu, F = (face(v, v * kz, j > 1 ? q[k - 2 * nx] : q[k - nx], q[k - nx], q[k], j < nz - 1 ? q[k + nx] : q[k]) - K * (q[k] - q[k - nx]) / dz) * kz;
        flux[k - nx] -= F; flux[k] += F;
      }
      for (let k = 0; k < q.length; k++) q[k] += flux[k];
    }
    function cellAt(B, q, x, z) {
      const { nx, nz } = B, fi = clamp(x / B.dx - 0.5, 0, nx - 1.000001), fj = clamp(z / B.dz - 0.5, 0, nz - 1.000001), i = fi | 0, j = fj | 0, a = fi - i, c = fj - j, k = j * nx + i;
      return (q[k] * (1 - a) + q[k + 1] * a) * (1 - c) + (q[k + nx] * (1 - a) + q[k + nx + 1] * a) * c;
    }
    function flowAt(B, x, z) {
      const { nx, nz, u, w } = B, n1 = nx + 1, X = clamp(x / B.dx, 0, nx - 1e-6), Z = clamp(z / B.dz, 0, nz - 1e-6);
      let i = X | 0, a = X - i, fj = clamp(Z - 0.5, 0, nz - 1.000001), j = fj | 0, c = fj - j, f = j * n1 + i;
      let U = (u[f] * (1 - a) + u[f + 1] * a) * (1 - c) + (u[f + n1] * (1 - a) + u[f + n1 + 1] * a) * c;
      if (Z < 0.5) U *= 2 * Z;                                                   // still water on the floor
      j = Z | 0; c = Z - j; const fi = clamp(X - 0.5, 0, nx - 1.000001); i = fi | 0; a = fi - i; f = j * nx + i;
      let V = (w[f] * (1 - a) + w[f + 1] * a) * (1 - c) + (w[f + nx] * (1 - a) + w[f + nx + 1] * a) * c;
      if (X < 0.5) V *= 2 * X; else if (X > nx - 0.5) V *= 2 * (nx - X);
      return [U, V];
    }
    function boxAdvect(B, x, z, dt) {                                            // midpoint rule in short hops
      const n = Math.max(1, Math.ceil(dt * B.umax / 0.7)), h = dt / n, e = 1e-3;
      for (let k = 0; k < n; k++) { const a = flowAt(B, x, z), c = flowAt(B, x + a[0] * h / 2, z + a[1] * h / 2); x = clamp(x + c[0] * h, e, B.L - e); z = clamp(z + c[1] * h, e, B.H - e); }
      return [x, z];
    }
    /* stream function at the corners, (nx+1) x (nz+1), m2/s: lines of equal value are the paths; > 0 turns clockwise as drawn */
    function stream(B) {
      const { nx, nz, u } = B, n1 = nx + 1, s = new Float64Array(n1 * (nz + 1));
      for (let j = 0; j < nz; j++) for (let i = 0; i <= nx; i++) s[(j + 1) * n1 + i] = s[j * n1 + i] + u[j * n1 + i] * B.dz;
      return s;
    }
  
    /* ============================================================
       1. THE TANK, 60 x 20 cm and 10 cm front to back: 12 litres.
       p.power is the heat that gets into the water. Ice floats as a raft 9 cm long at an end (300 g each) or lies in a tray
       under the whole glass floor ('below', 1200 g). Ice takes heat at 400 W/m2K (est., natural convection); through 4 mm of
       glass 130 W/m2K; melts at 334 J/g and its melt water is warmed as well. The surface loses 11 W/m2K plus steaming
       (Lewis relation with the vapour pressure of water), nought at room warmth. Water density from the equation above
       (heaviest at 4 degC). Syrup: 60 % sugar, 58.49 mPa s at 20 degC (NBS Circular 440, table 132) = 45 times water.
       ============================================================ */
    const TANK = { L: 0.60, H: 0.20, W: 0.10, nx: 72, nz: 24, room: 20, burnerW: 0.10, iceW: 0.09, iceG: 300, iceTray: 1200, T0: 20 };
    const FLUIDS = { water: { nu: 1.0e-6, kap: 1.43e-7, rc: 4.18e6, rho: T => rhoSW(0, T) },
      syrup: { nu: 4.5e-5, kap: 1.2e-7, rc: 3.6e6, rho: T => 1287 * (1 - 4e-4 * (T - 20)) } };          // nu law, kap, rc, expansion est.
    const es = T => 611 * Math.exp(17.27 * T / (T + 237.3));                      // Pa, vapour pressure (Magnus)
    const E20 = es(20);
    const surfLoss = T => 11 * (T - TANK.room) + 5 / 66 * (es(T) - E20);          // W/m2
    function tankStart(p) {
      p = p || {};
      const B = box(TANK.nx, TANK.nz, TANK.L, TANK.H, TANK.W), F = FLUIDS[p.fluid] || FLUIDS.water, n = TANK.nx * TANK.nz, r = rng(11);
      const K = Object.assign(B, { T: new Float64Array(n).fill(TANK.T0), t: 0, fluid: p.fluid === 'syrup' ? 'syrup' : 'water', F, nu0: F.nu, ice: {}, iceKind: 'none', iceStart: 0,
        in: 0, lost: 0, toIce: 0, noise: new Float64Array(TANK.nx).map(() => 1 + 0.1 * (r() - 0.5)), q: new Float64Array(TANK.nx), speed: 0 });
      setIce(K, p.ice || 'none');
      K.at = (x, z) => flowAt(K, x, z); K.tAt = (x, z) => cellAt(K, K.T, x, z);
      return K;
    }
    function setIce(K, kind) {
      K.iceKind = kind; const g = kind === 'below' ? TANK.iceTray : TANK.iceG;
      K.ice = kind === 'none' ? {} : kind === 'below' ? { below: g } : kind === 'left' ? { left: g } : kind === 'right' ? { right: g } : { left: g, right: g };
      K.iceStart = g;
    }
    /* watts into each column from the burners; the flame's heat fades to its edges */
    function burners(K, p) {
      const q = K.q; q.fill(0);
      const put = place => {
        const c = TANK.burnerW / 2 + clamp(+place || 0, 0, 1) * (TANK.L - TANK.burnerW); let s = 0; const a = [];
        for (let i = 0; i < K.nx; i++) { const d = ((i + 0.5) * K.dx - c) / (TANK.burnerW / 2), v = Math.abs(d) < 1 ? (1 - d * d) * K.noise[i] : 0; a.push(v); s += v; }
        for (let i = 0; i < K.nx; i++) q[i] += p.power * a[i] / s;
      };
      if (p.power > 0) { put(p.burner === undefined ? 0.5 : p.burner); if (p.burner2) put(p.place2 === undefined ? 1 : p.place2); }
      return q;
    }
    function tankStep(K, p, dt) {
      if ((p.ice || 'none') !== K.iceKind) setIce(K, p.ice || 'none');
      let left = Math.min(dt, 5), n = 0;
      while (left > 1e-9 && n++ < 200) {
        const h = Math.min(left, 0.4, 0.6 / Math.max(1e-3, K.umax), 0.2 * K.dx * K.dx / Math.max(K.nuMax, K.F.nu));
        tankSub(K, p, h); left -= h;
      }
      return K;
    }
    function tankSub(K, p, dt) {
      const { nx, nz, T, b, F } = K, rho = F.rho, r0 = rho(20), A = K.dx * TANK.W, cv = F.rc * A * K.dz;        // J/K in one cell
      for (let k = 0; k < T.length; k++) b[k] = -G * (rho(T[k]) - r0) / r0;
      boxFlow(K, dt, F.nu); boxCarry(K, T, dt, F.kap);
      const q = burners(K, p), row = p.top ? (nz - 1) * nx : 0, top = (nz - 1) * nx;
      for (let i = 0; i < nx; i++) {
        if (q[i]) { T[row + i] += q[i] * dt / cv; K.in += q[i] * dt; }
        const k = top + i, Q = surfLoss(T[k]) * A * dt; T[k] -= Q / cv; K.lost += Q;
      }
      for (const s in K.ice) {
        let g = K.ice[s]; if (!(g > 0)) continue;
        const below = s === 'below', o = below ? 0 : top, share = Math.pow(g / K.iceStart, below ? 0 : 2 / 3), hA = (below ? 130 : 400) * A * share * dt;
        for (let i = 0; i < nx && g > 0; i++) {
          const x = (i + 0.5) * K.dx; if (!below && (s === 'left' ? x > TANK.iceW : x < TANK.L - TANK.iceW)) continue;
          const k = o + i; if (T[k] <= 0) continue;
          let Q = Math.min(hA * T[k], cv * T[k]); const per = 334 + (below ? 0 : 4.18 * T[k]); Q = Math.min(Q, g * per);
          T[k] -= Q / cv; K.toIce += Q; g -= Q / per;
        }
        K.ice[s] = Math.max(0, g);
      }
      for (let k = 0; k < T.length; k++) if (T[k] > 100) { const Q = (T[k] - 100) * cv; T[k] = 100; K.lost += Q; }     // boils: goes off as steam
      K.t += dt;
    }
    function tankBooks(K) { let e = 0; const cv = K.F.rc * K.dx * K.dz * TANK.W; for (let k = 0; k < K.T.length; k++) e += (K.T[k] - TANK.T0) * cv; return { stored: e, in: K.in, lost: K.lost, toIce: K.toIce, error: K.in - K.lost - K.toIce - e }; }
    /* grams of a 5 cm cube with its middle at x (and at height z; left out: the mean of the whole column) */
    function cubeMass(K, x, z) {
      const s = 0.05, X = clamp(x, s / 2, K.L - s / 2), all = z === undefined || z === null, Z = all ? K.H / 2 : clamp(z, s / 2, K.H - s / 2), hz = all ? K.H : s;
      let m = 0; for (let j = 0; j < 12; j++) for (let i = 0; i < 6; i++) m += K.F.rho(cellAt(K, K.T, X - s / 2 + s * (i + 0.5) / 6, Z - hz / 2 + hz * (j + 0.5) / 12));
      return m / 72 * s * s * s * 1000;
    }
    function tankStats(K) {
      let e = 0, m = 0, fl = 0, T = 0; const n1 = K.nx + 1;
      for (let j = 0; j < K.nz; j++) for (let i = 0; i < K.nx; i++) { const f = j * n1 + i, k = j * K.nx + i, U = 0.5 * (K.u[f] + K.u[f + 1]), V = 0.5 * (K.w[k] + K.w[k + K.nx]), s = U * U + V * V; e += s; if (s > m) m = s; T += K.T[k]; }
      for (let i = 1; i < K.nx; i++) fl += Math.abs(K.at(i * K.dx, 0.01)[0]) / (K.nx - 1);
      return { rms: Math.sqrt(e / (K.nx * K.nz)), max: Math.sqrt(m), floor: fl, mean: T / (K.nx * K.nz) };
    }
    /* mean flow along the floor (1 cm up) between two places, m/s, + to the right */
    function floorFlow(K, x0, x1) { let s = 0; for (let i = 0; i < 20; i++) s += K.at(x0 + (x1 - x0) * (i + 0.5) / 20, 0.01)[0] / 20; return s; }
    /* how many great loops: turns of sense of the stream function at mid-height, ignoring weak ones */
    function tankLoops(K) {
      const s = stream(K), n1 = K.nx + 1, j = K.nz >> 1, sm = []; let mx = 0;
      for (let i = 0; i <= K.nx; i++) { let a = 0, c = 0; for (let d = -3; d <= 3; d++) if (i + d >= 0 && i + d <= K.nx) for (let e = -4; e <= 4; e += 2) { a += s[(j + e) * n1 + i + d]; c++; } sm.push(a / c); mx = Math.max(mx, Math.abs(a / c)); }
      if (mx < 2e-6 || tankStats(K).rms < 1.5e-3) return 0;                // slower than 1.5 mm/s on average: water that only trembles has no loop
      let n = 0, last = 0; for (const v of sm) if (Math.abs(v) > 0.3 * mx && Math.sign(v) !== last) { n++; last = Math.sign(v); }
      return n;
    }
    /* a ruler from the laboratory: Qiu & Tong 2001 (Phys. Rev. E 64, 036304), water, box as wide as high: u L/kappa = 1.1 Ra^0.45 */
    function labSpeed(dT, T) { const al = -(rhoSW(0, T + 0.5) - rhoSW(0, T - 0.5)) / rhoSW(0, T), Ra = G * al * dT * Math.pow(TANK.H, 3) / (0.9e-6 * 1.46e-7); return { Ra, u: 1.1 * Math.pow(Math.max(0, Ra), 0.45) * 1.46e-7 / TANK.H }; }
  
    /* ============================================================
       2. THE LOOPS OF A PLANET
       How far the first loop reaches: Held & Hou (1980) say sqrt(dT)/Omega for smooth air [law of that ideal]; whole-planet
       weather simulations with storms (Kaspi & Showman 2015, fig. 6a: 67, 46, 37, 26, 18, 13, 9 deg for 1/8, 1/4, 1/2, 1, 2, 4, 8
       times Earth's turning) follow its square root. Here: 30 deg * sqrt(day/24 h * sqrt(dT/50 K)), 30 deg being Earth's.
       One loop once it would pass 67 deg (their poleward second loop is lost between 4- and 8-day days). The number of outer
       loops, their equal widths, cloud, dryness and wind strengths are estimates; the count is odd, so that air sinks at a cold pole.
       ============================================================ */
    const EARTH = { day: 24, dT: 50, sunLat: 0 };
    const JETS = [[1 / 20, 34], [1 / 8, 43], [1 / 4, 50], [1 / 2, 43], [1, 32], [2, 25], [4, 22], [12, 12]];    // m/s, read off their fig. 6b
    const RUB = 1.5e-5, V0 = 7;                                                   // 1/s rubbing of the ground on the lowest air, m/s at 50 K: est.
    const heldHou = (day, dT) => Math.min(90, Math.sqrt(5 / 3 * G * 1.5e4 * dT / 288) / (TAU / (day * 3600) * A_E) / DEG);   // for "go deeper", 15 km of air
    function cells(p) {
      p = Object.assign({}, EARTH, p);
      const day = clamp(p.day, 6, 4800), dT = Math.max(0, p.dT), sun = clamp(p.sunLat || 0, -23.5, 23.5), Om = TAU / (day * 3600), spin = 24 / day;
      const raw = 30 * Math.sqrt(day / 24 * Math.sqrt(dT / 50)), one = raw >= 67;
      const n = dT <= 0 ? 0 : one ? 1 : clamp(2 * Math.round((90 / raw - 1) / 2) + 1, 3, 7), ph = one ? 90 : raw, sh = 0.35 * sun;      // the pattern follows about a third of the Sun's march, est.
      const base = [0]; if (n) { base.push(ph); for (let k = 1; k < n; k++) base.push(ph + (90 - ph) * k / (n - 1)); }
      const N = base.map(b => b + sh * (1 - b / 90)), S = base.map(b => -b + sh * (1 - b / 90));
      const find = lat => { const E = lat >= sh ? N : S; for (let k = 0; k < n; k++) { const a = E[k], b = E[k + 1]; if ((lat - a) * (lat - b) <= 0) return { k, a, b, s: (lat - a) / (b - a), hemi: lat >= sh ? 1 : -1 }; } return null; };
      const rises = lat => { const c = n && find(clamp(lat, -90, 90)); return c ? (c.k % 2 ? -1 : 1) * Math.cos(PI * c.s) : 0; };
      const wind = (lat, h) => {                                                  // h: height share, 0 ground ... 1 top of the weather
        const c = n && find(clamp(lat, -90, 90)); if (!c) return { east: 0, north: 0 };
        const out = (c.k % 2 ? 1 : -1) * c.hemi, amp = V0 * dT / 50 * Math.sin(PI * c.s), g = 2 * Om * Math.sin(lat * DEG) / RUB;   // toward the rising edge; turned: right in the north, left in the south [law]
        const v = out * amp / Math.sqrt(1 + g * g), e0 = g * v;
        if (!h) return { east: e0, north: v };
        return { east: e0 * (1 - h) + h * jetAt(lat), north: v * Math.cos(PI * h) };
      };
      let jet = 0;
      if (n) { const x = clamp(spin, 1 / 20, 12); for (let i = 0; i < JETS.length - 1; i++) if (x >= JETS[i][0] && x <= JETS[i + 1][0]) { const f = Math.log(x / JETS[i][0]) / Math.log(JETS[i + 1][0] / JETS[i][0]); jet = JETS[i][1] + f * (JETS[i + 1][1] - JETS[i][1]); }
        jet = Math.min(jet, uM(Om, 62)) * dT / 50; }                              // never more than the ground's own speed can give [law]
      const pj = Math.min(ph, 62), ring = l => Math.pow(Math.sin(l * DEG), 2) / Math.cos(l * DEG);
      const jetAt = lat => { const a = Math.abs(lat); return a <= pj ? jet * ring(a) / ring(pj) : jet * Math.pow((90 - a) / (90 - pj), 0.6); };
      return { n, edges: { N, S }, all: S.slice(1).reverse().concat(N), rises, wind, jet, jetLat: pj, jetAt, reach: n ? N[1] : 0, reachS: n ? S[1] : 0, middle: sh, Om, heldHou: heldHou(day, dT),
        cloud: lat => clamp(Math.pow(Math.max(0, rises(lat)), 1.5), 0, 1), dry: lat => clamp(Math.pow(Math.max(0, -rises(lat)), 1.2), 0, 1) };
    }
    const uM = (Om, lat) => Om * A_E * Math.pow(Math.sin(lat * DEG), 2) / Math.cos(lat * DEG);     // wind of air that keeps the equator's spin, Held & Hou 1980 [law]
    /* a balloon in the loop: rises where air rises, rides the upper wind, sinks at the loop's end, comes home along the ground.
       Same north-south wind as wind() at the ground, turned round aloft (what goes out must come back). [lat, lon, height share, hours] */
    function balloon(p, lat0, days) {
      const c = cells(p), out = []; let lat = clamp(lat0 || 0, -89, 89), lon = 0, h = 0.05, t = 0;
      if (!c.n) return [[lat, 0, 0, 0], [lat, 0, 0, 24]];
      const E = lat >= c.middle ? c.edges.N : c.edges.S; let k = 0; while (k < c.n - 1 && Math.abs(lat - E[0]) > Math.abs(E[k + 1] - E[0])) k++;
      const a = E[k], b = E[k + 1], w = Math.abs(b - a), lo = Math.min(a, b) + 0.02 * w, hi = Math.max(a, b) - 0.02 * w, in0 = 0.04 * w; lat = clamp(lat, lo + in0, hi - in0);
      const dt = 3 * 3600, end = (days || 400) * 24, m = PI / 180 * A_E; let turn = 0, th = null;
      const rate = (la, he) => {                                                  // up and down from what flows in below: no air made or lost, so the path closes
        const W = c.wind(la, he), d = 0.2, g = (c.wind(Math.min(la + d, hi + 0.02 * w), 0).north - c.wind(Math.max(la - d, lo - 0.02 * w), 0).north) / (Math.min(la + d, hi + 0.02 * w) - Math.max(la - d, lo - 0.02 * w)) / m;
        return [W.north / m, W.east / (m * Math.max(0.05, Math.cos(la * DEG))), -g * Math.sin(PI * he) / PI];
      };
      out.push([lat, lon, h, 0]);
      while (t < end) {
        const r = rate(lat, h), q = rate(clamp(lat + r[0] * dt / 2, lo, hi), clamp(h + r[2] * dt / 2, 0.01, 0.99));
        lat = clamp(lat + q[0] * dt, lo, hi); lon += q[1] * dt; h = clamp(h + q[2] * dt, 0.01, 0.99); t += dt / 3600; out.push([lat, lon, h, t]);
        const z = Math.atan2(h - 0.5, (lat - (a + b) / 2) / w); if (th !== null) turn += wrap(z - th); th = z; if (Math.abs(turn) >= TAU) break;      // once round: home
      }
      return out;
    }
  
    /* ============================================================
       3. THE TURNING FLOOR [law: exact]
       Disc of radius 3 m; + rpm turns anticlockwise seen from above. The friend stands on the edge at angle 0 (on the disc).
       'middle': thrower at the centre. 'edge': thrower on the edge opposite; the ball then also keeps the speed the rim gave it.
       aim 0 = straight at the friend, + = to the thrower's left. In the air no floor drags the ball: a straight line seen from above.
       ============================================================ */
    const wrap = a => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
    const REACH = 0.35;                                                           // m, an arm's reach: a catch (est.)
    function throwBall(p) {
      const R = p.R || 3, Om = (p.rpm || 0) * TAU / 60, v = Math.max(0.1, p.speed || 5), al = (p.aim || 0) * DEG, edge = p.from === 'edge';
      const x0 = edge ? -R : 0, vx = v * Math.cos(al), vy = v * Math.sin(al) + Om * x0, V2 = vx * vx + vy * vy;
      const T = edge ? Math.max(0, 2 * R * vx / V2) : R / v, n = 60, straight = [], onDisc = [];
      for (let i = 0; i <= n; i++) { const t = T * i / n, x = x0 + vx * t, y = vy * t, c = Math.cos(Om * t), s = Math.sin(Om * t); straight.push([x, y, t]); onDisc.push([x * c + y * s, -x * s + y * c, t]); }
      const e = straight[n], ball = Math.atan2(e[1], e[0]), gap = wrap(ball - Om * T), miss = Math.abs(gap) * R;      // + gap: the ball lands further round, anticlockwise
      const side = miss <= REACH ? 'hit' : Om === 0 ? 'beside' : gap * Om < 0 ? 'behind' : 'ahead';
      return { straight, onDisc, exit: T, friendAngle: Om * T / DEG, ballAngle: ball / DEG, gap: gap / DEG, miss, side, peak: G * T * T / 8 };   // peak: how high it must be lobbed to be caught at the height it left
    }
    /* where to aim so that ball and friend meet, degrees; null: no aim can do it */
    function leadAngle(p) {
      if (p.from !== 'edge') return (p.rpm || 0) * TAU / 60 * (p.R || 3) / p.speed / DEG;
      const g = a => throwBall(Object.assign({}, p, { aim: a })).gap; let best = null;
      for (let a = -89.5; a < 89.5; a += 0.5) { let l = a, h = a + 0.5, gl = g(l), gh = g(h); if (gl * gh > 0 || Math.abs(gl - gh) > 90) continue; for (let i = 0; i < 40; i++) { const m = (l + h) / 2, gm = g(m); if (gm * gl > 0) { l = m; gl = gm; } else h = m; } if (best === null || Math.abs(l) < Math.abs(best)) best = l; }
      return best;
    }
    /* A sink or tub: R 0.20 m, 0.15 m deep. A stir dies away by rubbing on the bottom: diffusion pi2 nu/4H2 and spin-down
       sqrt(nu w)/H [laws, simple shape est.]. Filling leaves a swirl of about 0.3 mm/s, either way (est.; why Shapiro waited a day).
       Earth: the floor turns at Omega sin(latitude). Sizes 1.83 m x 0.15 m, 3/8 inch hole: Shapiro 1962, Nature 196, 1080. */
    function sink(p) {
      const R = p.R || 0.2, H = p.H || 0.15, lat = Math.abs(p.lat === undefined ? 42 : p.lat), hemi = p.hemi === 'S' ? -1 : 1, nu = 1e-6, sec = (p.minutes || 0) * 60, stir = (p.stir || 0) / 1000;   // + anticlockwise from above
      const a = PI * PI * nu / (4 * H * H), die = v0 => { const w0 = Math.abs(v0) / R; if (!w0) return 0; const b = Math.sqrt(nu) / H, q = 1 / Math.sqrt(w0), y = (q + b / a) * Math.exp(a * sec / 2) - b / a; return Math.sign(v0) * R / (y * y); };
      const w = OMEGA * Math.sin(lat * DEG), earth = hemi * w * R, left = die(stir), noise = Math.abs(die(3e-4)), sum = left + earth;
      const by = Math.abs(sum) <= noise ? 'chance' : Math.abs(left) > Math.abs(earth) ? 'stir' : 'earth', hole = 4.76e-3;
      return { way: by === 'chance' ? 'either' : sum > 0 ? 'anticlockwise' : 'clockwise', by, stirLeft: left * 1000, earthSpeed: earth * 1000, noise: noise * 1000, times: Math.abs(earth) > 0 ? Math.abs(left / earth) : Infinity,
        degIn10s: w * 10 / DEG, degIn10sPole: OMEGA * 10 / DEG, secPerTurnAtHole: TAU / (w * Math.pow(R / hole, 2)) };      // drawn in to the hole keeping its spin [law]
    }
    /* how far the ground (and so the storm over it) turns in a day of 24 h */
    /* one stream of air on its way into a young storm, 330 km out, aimed at the middle: km, every five minutes.
       Pull of the low 8e-4 m/s2 [est., a depression of a few hPa], Coriolis 2 OMEGA sin(latitude) [law], friction over the sea 5e-5 1/s [est.].
       turned: how far round the middle it goes on its way in, degrees, + anticlockwise */
    const streamIn = lat => { const f = 2 * 7.292e-5 * Math.sin(lat * DEG), k = 5e-5, dt = 300; let x = 330e3, y = 0, u = 0, v = 0, a = 0; const P = [[330, 0]]; for (let i = 0; i < 900; i++) { const r = Math.hypot(x, y), g = 8e-4 * Math.min(1, r / 80e3) * Math.sqrt(80e3 / Math.max(r, 80e3)), du = -g * x / r + f * v - k * u, dv = -g * y / r - f * u - k * v, h = Math.atan2(y, x); u += du * dt; v += dv * dt; x += u * dt; y += v * dt; let d = Math.atan2(y, x) - h; d -= 2 * Math.PI * Math.round(d / 2 / Math.PI); a += d; P.push([x / 1000, y / 1000]); if (Math.hypot(x, y) < 40e3) break; } return { path: P, hours: P.length / 12, turned: a / DEG }; };
    const storm = p => { const d = OMEGA * DAY / DEG * Math.sin(Math.abs(p.lat) * DEG); return { degPerDay: d, hoursPerTurn: d ? 8640 / d : Infinity, way: p.lat > 0 ? 'anticlockwise' : p.lat < 0 ? 'clockwise' : 'none' }; };   // way round a low
  
    /* ============================================================
       4. THE WIND-DRIVEN OCEAN: Stommel (1948, Trans. AGU 29, 202) [law of a simple ocean]
         R del2 psi + beta psi_x = curl(tau)/rho, solved exactly, wave by wave in y; psi > 0 runs clockwise.
       Wind: 0.1 N/m2 (today's, about) in two belts, westward in the south, eastward in the north. Basin 5000 km from south to north, straight coasts.
       R = 1e-6 1/s (est.) gives a western stream of R/beta = 53 km; a stronger or wider ocean makes it wider, sqrt(u/beta) (Charney 1955). Surface speed = flow / 200 m (est., set to the Florida Current's core, 1.6 m/s: Archer et al. 2017).
       'west': only one coast, the water on its east is the whole rest of the way round the planet. 'none': wind against rubbing alone.
       x east, y north in metres from the south-west corner; speeds in m/s.
       ============================================================ */
    const SEA = { H: 5.0e6, rho: 1025, tau0: 0.1, R: 1.0e-6, D: 200, beta: 2 * OMEGA * Math.cos(35 * DEG) / A_E, around: TAU * A_E * Math.cos(35 * DEG), NX: 160, NY: 80, modes: 30 };
    function ocean(p) {
      p = Object.assign({ tauS: 1, tauN: 1, land: 'both', turn: true, width: 6000 }, p);
      const H = SEA.H, W = clamp(p.width, 500, 20000) * 1e3, beta = p.turn === false ? 0 : SEA.beta, NX = SEA.NX, NY = SEA.NY, L = p.land === 'both' ? W : SEA.around, pull = Math.max(Math.abs(p.tauS), Math.abs(p.tauN));
      const inflow = beta ? PI * PI * SEA.tau0 * pull * L / (SEA.rho * beta * H * H * SEA.D) : 0, R = p.land !== 'none' && beta ? Math.max(SEA.R, Math.sqrt(inflow * beta)) : SEA.R;      // width of the stream: rubbing, or its own momentum when that is wider
      const mix = y => { const s = 0.5 * (1 + Math.tanh((y / H - 0.5) / 0.06)); return p.tauS * (1 - s) + p.tauN * s; };        // one belt gives way to the other over ~600 km
      const wind = y => -SEA.tau0 * mix(y) * Math.cos(PI * y / H);                                                             // N/m2 toward the east
      const O = { p, H, width: W, L, nx: NX, ny: NY, wind, beta, R, D: SEA.D, delta: beta ? R / beta : null, wraps: p.land !== 'both', psi: new Float64Array((NX + 1) * (NY + 1)), xs: new Float64Array(NX + 1), ys: new Float64Array(NY + 1), fast: 0, at: [0, 0] };
      const a = p.land === 'none' ? 0 : Math.log(L * 0.55 / 8e3 / NX * 8), ea = Math.exp(a) - 1; O.a = a; O.ea = ea;
      for (let i = 0; i <= NX; i++) O.xs[i] = a ? L * (Math.exp(a * i / NX) - 1) / ea : L * i / NX;                             // fine by the western coast
      for (let j = 0; j <= NY; j++) O.ys[j] = H * j / NY;
      if (p.land === 'none') { let s = 0; for (let j = 0; j <= NY; j++) { if (j) for (let k = 0; k < 8; k++) s -= wind(H * (j - 1 + (k + 0.5) / 8) / NY) / (SEA.rho * R) * H / NY / 8; for (let i = 0; i <= NX; i++) O.psi[j * (NX + 1) + i] = s; } }
      else {
        const M = 400, curl = new Float64Array(M), h = H / M;
        for (let m = 0; m < M; m++) curl[m] = -(wind((m + 1) * h) - wind(m * h)) / h / SEA.rho;
        for (let n = 1; n <= SEA.modes; n++) {
          let f = 0; for (let m = 0; m < M; m++) f += 2 / M * curl[m] * Math.sin(n * PI * (m + 0.5) / M);
          if (Math.abs(f) < 1e-20) continue;
          const k2 = Math.pow(n * PI / H, 2), al = beta / R, rt = Math.sqrt(al * al / 4 + k2), A = k2 / (rt + al / 2), Bm = -al / 2 - rt, EB = Math.exp(Bm * L), EA = Math.exp(-A * L), pp = (1 - EB) / (1 - EB * EA), qq = 1 - pp * EA, c = f / (R * k2);
          for (let i = 0; i <= NX; i++) { const x = O.xs[i], X = i === 0 || i === NX ? 0 : c * (pp * Math.exp(A * (x - L)) + qq * Math.exp(Bm * x) - 1); for (let j = 1; j < NY; j++) O.psi[j * (NX + 1) + i] += X * Math.sin(n * PI * j / NY); }
        }
      }
      let mx = 0, mn = 0; for (const v of O.psi) { if (v > mx) mx = v; if (v < mn) mn = v; }
      O.max = mx / 1e6; O.min = mn / 1e6; O.transport = p.land === 'none' ? (mx - mn) / 1e6 : Math.max(mx, -mn) / 1e6;           // million m3/s
      O.sverdrup = beta && p.land !== 'none' ? SEA.tau0 * Math.abs(p.tauS + p.tauN) / 2 * PI * L / (SEA.rho * beta * H) / 1e6 : null;
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX && O.xs[i] < W; i++) { const x = (O.xs[i] + O.xs[i + 1]) / 2, y = (O.ys[j] + O.ys[j + 1]) / 2, V = seaAt(O, x, y), s = Math.hypot(V[0], V[1]); if (s > O.fast) { O.fast = s; O.at = [x, y]; } }
      O.uAt = (x, y) => seaAt(O, x, y); O.psiAt = (x, y) => { const c = seaCell(O, x, y); return psiIn(O, c); };
      return O;
    }
    function seaCell(O, x, y) {
      if (O.wraps && O.p.land === 'none') { x %= O.L; if (x < 0) x += O.L; }
      const X = clamp(x, 0, O.L), s = clamp((O.a ? Math.log(1 + X / O.L * O.ea) / O.a : X / O.L) * O.nx, 0, O.nx - 1e-9), i = s | 0, t = clamp(y / O.H * O.ny, 0, O.ny - 1e-9), j = t | 0;
      return [i, j, (X - O.xs[i]) / (O.xs[i + 1] - O.xs[i]), t - j];
    }
    const psiIn = (O, c) => { const n = O.nx + 1, k = c[1] * n + c[0], q = O.psi; return (q[k] * (1 - c[2]) + q[k + 1] * c[2]) * (1 - c[3]) + (q[k + n] * (1 - c[2]) + q[k + n + 1] * c[2]) * c[3]; };
    function seaAt(O, x, y) {                                                    // slopes of psi inside its own cell: no water made or lost, so ducks keep to their loop
      const c = seaCell(O, x, y), n = O.nx + 1, k = c[1] * n + c[0], q = O.psi, dx = O.xs[c[0] + 1] - O.xs[c[0]], dy = O.H / O.ny;
      return [-((q[k + n] - q[k]) * (1 - c[2]) + (q[k + n + 1] - q[k + 1]) * c[2]) / dy / O.D, ((q[k + 1] - q[k]) * (1 - c[3]) + (q[k + n + 1] - q[k + n]) * c[3]) / dx / O.D];
    }
    function advect(O, x, y, dtDays) {
      if (O.T) return boxAdvect(O, x, y, dtDays);                                // called with the tank: seconds
      let left = dtDays * DAY, n = 0; const e = 500;
      while (left > 1 && n++ < 240) {
        const a = seaAt(O, x, y), s = Math.abs(a[0]) + Math.abs(a[1]), h = Math.min(left, Math.max(3600, 1.2e4 / (s + 1e-6))), b = seaAt(O, x + a[0] * h / 2, y + a[1] * h / 2);
        x += b[0] * h; y = clamp(y + b[1] * h, e, O.H - e); left -= h;
        if (O.p.land === 'none') { if (x < 0) x += O.L; else if (x > O.L) x -= O.L; } else x = clamp(x, e, O.L - e);
      }
      return [x, y];
    }
    /* once round: on the line where psi has the given share of its greatest value, starting east of the loop's middle */
    function loopTime(O, share) {
      if (!O.transport) return { years: null, km: 0 };
      if (O.p.land === 'none') { const v = Math.abs(O.uAt(0, O.H * (share || 0.8))[0]); return { years: O.L / v / YEAR, km: O.L / 1e3 }; }
      let b = 0; for (let k = 0; k < O.psi.length; k++) if (Math.abs(O.psi[k]) > Math.abs(O.psi[b])) b = k;
      const n = O.nx + 1, y0 = O.ys[(b / n) | 0], big = O.psi[b]; let x = O.L * 0.99; while (x > O.xs[b % n] && O.psiAt(x, y0) / big < (share || 0.5)) x -= O.L / 500;
      let a = [x, y0], t = 0, km = 0, turn = 0, th = null;
      for (let i = 0; i < 20000; i++) {
        const c = advect(O, a[0], a[1], 4), d = Math.hypot(c[0] - a[0], c[1] - a[1]), h = Math.atan2(c[1] - a[1], c[0] - a[0]); km += d / 1e3; t += 4;
        if (d > 0) { if (th !== null) turn += wrap(h - th); th = h; } a = c; if (Math.abs(turn) >= TAU) return { years: t / 365.25, km };
      }
      return { years: null, km };
    }
  
    /* ============================================================
       5. THE GATE: a real solve of the flow, 60 x 15 cm, 12 cm front to back, 96 x 24 cells.
       Carried: the share c of left water. Salt and warmth are both carried by it, S = SR + (SL - SR)c and T likewise: exact while
       eddies stir both alike (over minutes; the slow salt fingers of later hours are left out). Weight of every mixture from the
       equation of state, so two waters of one weight do make a slightly heavier mixture where they touch (cabbeling).
       Ruler: each front runs at 0.5 sqrt(g'H) at most (Benjamin 1968); laboratory fronts over a real floor are a few per cent slower (Haertel, Meiburg & Necker 2000).
       ============================================================ */
    const GATE = { L: 0.60, H: 0.15, W: 0.12, nx: 96, nz: 24 };
    const EVEN = 0.05;                                                            // kg/m3: closer than this, neither dives within minutes
    function gateStart(p) {
      p = Object.assign({ SL: 35, TL: 25, SR: 0, TR: 5 }, p);
      const D = Object.assign(box(GATE.nx, GATE.nz, GATE.L, GATE.H, GATE.W), { p, c: new Float64Array(GATE.nx * GATE.nz), t: 0, nu0: 1e-6, tab: new Float64Array(257) });
      for (let k = 0; k < D.c.length; k++) D.c[k] = k % GATE.nx < GATE.nx / 2 ? 1 : 0;
      for (let i = 0; i <= 256; i++) { const c = i / 256; D.tab[i] = rhoSW(p.SR + (p.SL - p.SR) * c, p.TR + (p.TL - p.TR) * c); }
      D.rhoL = D.tab[256]; D.rhoR = D.tab[0]; D.dRho = D.rhoL - D.rhoR; D.dives = Math.abs(D.dRho) < EVEN ? 'neither' : D.dRho > 0 ? 'left' : 'right';
      D.gp = G * Math.abs(D.dRho) / Math.min(D.rhoL, D.rhoR); D.front = 0.5 * Math.sqrt(D.gp * GATE.H);
      let hv = 0; for (let i = 0; i <= 256; i++) hv = Math.max(hv, D.tab[i] - Math.max(D.rhoL, D.rhoR)); D.cabbel = hv;              // the most by which a mixture outweighs both, kg/m3
      const rho = c => { const x = clamp(c, 0, 1) * 256, i = Math.min(255, x | 0); return D.tab[i] + (D.tab[i + 1] - D.tab[i]) * (x - i); };
      D.rhoOf = rho; D.at = (x, z) => flowAt(D, x, z); D.mixAt = (x, z) => clamp(cellAt(D, D.c, x, z), 0, 1); D.rhoAt = (x, z) => rho(D.mixAt(x, z));
      D.sAt = (x, z) => p.SR + (p.SL - p.SR) * D.mixAt(x, z); D.tAt = (x, z) => p.TR + (p.TL - p.TR) * D.mixAt(x, z);
      return D;
    }
    function gateStep(D, p, dt) {                                                 // start it when the gate is pulled; p kept for the interface
      let left = Math.min(dt, 2), n = 0;
      while (left > 1e-9 && n++ < 200) {
        const h = Math.min(left, 0.05, 0.5 / Math.max(1e-3, D.umax), 0.2 * D.dx * D.dx / Math.max(D.nuMax, 1e-6)), r0 = D.rhoR;
        for (let k = 0; k < D.c.length; k++) D.b[k] = -G * (D.rhoOf(D.c[k]) - r0) / r0;
        boxFlow(D, h, 1e-6); boxCarry(D, D.c, h, 1.4e-7); D.t += h; left -= h;
      }
      return D;
    }
    /* where the tongues have got to: x of the heavier water's nose along the floor, of the lighter one's under the surface, m */
    function gateFronts(D) {
      const mid = GATE.nx / 2, top = (GATE.nz - 2) * GATE.nx, low = GATE.nx; let f = mid, s = mid;
      if (D.dRho >= 0) { while (f < GATE.nx && D.c[low + f] > 0.5) f++; while (s > 0 && D.c[top + s - 1] < 0.5) s--; } else { while (f > 0 && D.c[low + f - 1] < 0.5) f--; while (s < GATE.nx && D.c[top + s] > 0.5) s++; }
      return { floor: f * D.dx, top: s * D.dx, gone: Math.abs(f - mid) * D.dx };
    }
    /* up to four jars: which comes to lie on which. Poured from first (bottom) to last; a heavier jar on a lighter one turns over (and in life mixes a good deal) */
    function tower(list) {
      const jars = list.slice(0, 4).map((j, i) => ({ S: j.S, T: j.T, name: j.name, i, rho: rhoSW(j.S, j.T) })), order = jars.slice().sort((a, b) => b.rho - a.rho || a.i - b.i);
      return { order, names: order.map(o => o.name), rho: order.map(o => o.rho), steps: order.slice(1).map((o, k) => order[k].rho - o.rho), even: order.slice(1).map((o, k) => order[k].rho - o.rho < EVEN), turnsOver: jars.some((j, i) => i > 0 && j.rho > jars[i - 1].rho + EVEN) };
    }
    /* a share (0-0.6, by weight) of the water freezes. Young sea ice keeps about a sixth of the salt (6 of 35 g/kg, est.); the rest stays in the water */
    function freezeTop(S, T, share) {
      const f = clamp(share || 0, 0, 0.6), Si = f ? S * 6 / 35 : 0, Sw = (S - f * Si) / (1 - f), Tw = f > 0 ? freezeT(Sw) : T;
      return { S: Sw, T: Tw, iceS: Si, saltOut: (Sw * (1 - f) - S * (1 - f)), rho: rhoSW(Sw, Tw), before: rhoSW(S, T), heavier: rhoSW(Sw, Tw) - rhoSW(S, T), withinFit: Sw <= 42 };
    }
  
    /* ============================================================
       6. THE PLANET'S HEAT: a model in rings of equal area (North 1975, J. Atmos. Sci. 32, 2033)
         C dT/dt = Q s(x)(1 - albedo) - (A + B T) + d/dx[K(x)(1 - x2) dT/dx],  x = sin(latitude)
       The carrying K is shared between air and sea so that the sea's part is 22 % at 35 deg and half at 17 deg (Trenberth & Caron 2001,
       J. Climate 14, 3433: air 78 % at 35 N; the sea leads only between 0 and 17 N). Symmetric; the real south has 92 % by air.
       A 203.3 (here 204) and B 2.09 from satellites: North, Cahalan & Coakley 1981 (Rev. Geophys. 19, 91); white ice 0.62: Budyko, same review.
       Sunshine by latitude -5/16 (2 - 3 sin2 23.44) = -0.477 P2 [law]; ice-free whiteness est.; K fitted to today's warmth by latitude. Ice where the year's mean is below -10 degC. Stored heat: 160 m of water (est.: the warming layer of the sea), which settles in about 40 years.
       One hand load = 1 PW lifted out of the tropics and set down poleward of 35 deg, half of it in each hemisphere.
       ============================================================ */
    const EBM = { N: 120, A: 204, B: 2.09, S2: -0.477, a0: 0.32, a2: 0.16, aIce: 0.62, Tice: -10, C: 6.7e8, K: 0.70, S0: 1361 };
    const P2 = x => (3 * x * x - 1) / 2, EX = [], EDX = 2 / EBM.N; for (let i = 0; i < EBM.N; i++) EX.push(-1 + (i + 0.5) * EDX);
    const seaShare = lat => 0.62 / (1 + Math.pow(Math.abs(lat) / 28.3, 2.804));
    const ease = lat => (1 + 1.5 * Math.exp(-lat * lat / 400)) * (1 - 0.75 * lat * lat / 8100);   // carrying is easier in the tropics, harder at the poles: fitted to today's warmth by latitude
    const HMAX = 2 / (3 * Math.sqrt(3));                                          // greatest x(1 - x2), at 35.3 deg
    const kAt = (x, p) => { const la = Math.asin(clamp(x, -1, 1)) / DEG, s = seaShare(la); return EBM.K * ease(la) * (Math.max(0, p.air) * (1 - s) + Math.max(0, p.sea) * s + 0.04 * Math.min(1, (p.hand || 0) / 3)); };          // whoever carries heat also mixes neighbours a little, 4 % of today's carrying (est.): no frozen ring is left between two warm ones
    const epar = p => Object.assign({ air: 1, sea: 1, sun: 1, iceAlb: true, hand: 0 }, p);
    const white = (T, x, p) => { const a = EBM.a0 + EBM.a2 * P2(x); return p.iceAlb === false ? a : a + (EBM.aIce - a) * clamp((EBM.Tice + 0.5 - T) , 0, 1); };
    const TODAY = {};
    function ebmStart(p) { const E = { T: new Float64Array(EBM.N), years: 0, p: epar(p), acc: { s: 0, o: 0, e: 0 } }; if (!TODAY.T) { const q = epar({}), t = { T: new Float64Array(EBM.N).fill(14), years: 0, p: q, acc: { s: 0, o: 0, e: 0 } }; ebmStep(t, q, 200); TODAY.T = t.T; } E.T.set(TODAY.T); return ebmRead(E); }     // begins as today's planet
    function ebmStep(E, p, years) {
      p = epar(p); E.p = p; const N = EBM.N, T = E.T, Q = EBM.S0 / 4 * p.sun, nst = Math.max(1, Math.ceil(years / 0.25)), dt = years * YEAR / nst, m = EBM.C / dt;
      const w = new Float64Array(N + 1), c = new Float64Array(N), d = new Float64Array(N), H = new Float64Array(N + 1);
      for (let i = 1; i < N; i++) { const x = -1 + i * EDX; w[i] = kAt(x, p) * (1 - x * x) / (EDX * EDX); H[i] = p.hand / 2 * 1e15 * x * (1 - x * x) / HMAX; }
      const ring = TAU * A_E * A_E * EDX;
      for (let s = 0; s < nst; s++) {
        for (let i = 0; i < N; i++) {                                              // heat out and carrying taken at the new time: steady at any step
          const sun = Q * (1 + EBM.S2 * P2(EX[i])) * (1 - white(T[i], EX[i], p)), rhs = m * T[i] + sun - EBM.A + (H[i] - H[i + 1]) / ring, di = m + EBM.B + w[i] + w[i + 1], den = di - (i ? w[i] * c[i - 1] : 0);
          c[i] = w[i + 1] / den; d[i] = (rhs + (i ? w[i] * d[i - 1] : 0)) / den; E.acc.s += sun * dt / N;
        }
        for (let i = N - 1; i >= 0; i--) { const o = T[i]; T[i] = d[i] + (i < N - 1 ? c[i] * T[i + 1] : 0); E.acc.o += (EBM.A + EBM.B * T[i]) * dt / N; E.acc.e += EBM.C * (T[i] - o) / N; }
      }
      E.years += years; return ebmRead(E);
    }
    function ebmRead(E) {
      const N = EBM.N, T = E.T, p = E.p, at = lat => { const f = clamp((Math.sin(lat * DEG) + 1) / EDX - 0.5, 0, N - 1.000001), i = f | 0; return T[i] + (T[i + 1] - T[i]) * (f - i); };
      const edge = h => { let i = h > 0 ? N - 1 : 0; if (T[i] >= EBM.Tice) return h * 90; while (i >= 0 && i < N && T[i] < EBM.Tice) i -= h; if (h > 0 ? i < N / 2 : i >= N / 2) return 0; const f = (EBM.Tice - T[i]) / (T[i + h] - T[i]); return Math.asin(EX[i] + h * f * EDX) / DEG; };
      let m = 0; for (let i = 0; i < N; i++) m += T[i] / N;
      E.at = at; E.mean = m; E.tEq = at(0); E.t35 = at(35); E.t65 = at(65); E.iceN = edge(1); E.iceS = edge(-1); E.iceLat = { N: E.iceN, S: E.iceS };
      /* petawatts northward across a latitude */
      E.flow = lat => { const x = Math.sin(lat * DEG), h = 1.5 * EDX, g = (at(Math.asin(clamp(x + h, -0.999, 0.999)) / DEG) - at(Math.asin(clamp(x - h, -0.999, 0.999)) / DEG)) / (clamp(x + h, -0.999, 0.999) - clamp(x - h, -0.999, 0.999)), s = seaShare(lat), f = -TAU * A_E * A_E * (1 - x * x) * g * EBM.K * ease(lat) / 1e15; const air = f * (1 - s) * p.air, sea = f * s * p.sea, hand = p.hand / 2 * x * (1 - x * x) / HMAX; return { air, sea, hand, total: air + sea + hand }; };
      E.sunIn = lat => { const x = Math.sin(lat * DEG); return EBM.S0 / 4 * p.sun * (1 + EBM.S2 * P2(x)) * (1 - white(at(lat), x, p)); };          // W/m2 taken in
      E.out = lat => EBM.A + EBM.B * at(lat);                                      // W/m2 sent to space
      return E;
    }
    function ebmSettled(p, from) { const E = from || ebmStart(p); return ebmStep(E, p, 200); }
  
    /* ============================================================
       7. ANSWERS to the predictions, each read from a run of the model above
       ============================================================ */
    const AC = {}, memo = (k, f) => (k in AC ? AC[k] : (AC[k] = f()));
    /* red dye laid on the floor at x0 (default 8 cm from the left wall): 'toward' | 'away' | 'up' | 'stays' after secs */
    function floorDye(p, x0, secs, quick) {          // quick: stop as soon as the dye has gone 2.5 cm
      p = Object.assign({ burner: 0.5, power: 200, ice: 'none', top: false, fluid: 'water' }, p); x0 = x0 === undefined ? 0.08 : x0; secs = secs || 120;
      return memo('d' + JSON.stringify([p, x0, secs, !!quick]), () => {
        const K = tankStart(p), c = TANK.burnerW / 2 + p.burner * (TANK.L - TANK.burnerW), sg = c >= x0 ? 1 : -1; let d = [x0, 0.01]; let first = 0; const at = { toward: Infinity, away: Infinity };          // when the dye has first gone 2.5 cm, either way
        for (let t = 0; t < secs; t += 0.5) { tankStep(K, p, 0.5); d = boxAdvect(K, d[0], d[1], 0.5); { const w = (d[0] - x0) * sg; if (!first && Math.abs(w) > 0.012) first = Math.sign(w); if (w >= 0.025 && at.toward > t) at.toward = t + 0.5; if (w <= -0.025 && at.away > t) at.away = t + 0.5; } if (Math.abs(d[0] - x0) > 0.1 || d[1] > 0.06 || (quick && Math.min(at.toward, at.away) < Infinity)) break; }
        const over = !p.top && p.power >= 5 && [c, p.burner2 ? TANK.burnerW / 2 + p.place2 * (TANK.L - TANK.burnerW) : c].some(q => Math.abs(q - x0) < TANK.burnerW / 2 + 0.03);          // does the dye lie over a flame?
        const go = (d[0] - x0) * sg, up = d[1] - 0.01, key = Math.abs(go) < 0.01 && up < 0.01 ? (first > 0 ? 'toward' : first < 0 ? 'away' : 'stays') : up > Math.abs(go) && (over || Math.min(at.toward, at.away) === Infinity) ? 'up' : up > Math.abs(go) && first ? (first > 0 ? 'toward' : 'away') : go > 0 ? 'toward' : 'away'; return { key, cm: go * 100, upCm: up * 100, seconds: K.t, at, over };
      });
    }
    const bandsChange = (a, b) => { const x = cells(a), y = cells(b); return { key: y.n === 0 ? 'none' : y.n < x.n ? 'fewer' : y.n > x.n ? 'more' : 'same', from: x.n, to: y.n, reach: [x.reach, y.reach] }; };
    const throwAnswer = p => { const r = throwBall(p); return { key: r.side, miss: r.miss, friendAngle: r.friendAngle }; };
    /* ducks set down in a patch off the south-west coast: 'loop' | 'shore' | 'stays' | 'pole' (| 'round': no land, round the planet) */
    function crowdAnswer(p, years) {
      return memo('o' + JSON.stringify([p, years]), () => {
        const O = ocean(p), T = (years || 15) * 365; let round = 0, stay = 0, shore = 0, pole = 0, n = 0;
        for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
          let a = [(0.05 + 0.02 * i) * O.width, (0.12 + 0.03 * j) * O.H], s = a, far = 0, turn = 0, th = null, trip = 0;
          for (let t = 0; t < T; t += 10) { const b = advect(O, a[0], a[1], 10); let dx = b[0] - a[0]; if (O.p.land === 'none') { if (dx > O.L / 2) dx -= O.L; if (dx < -O.L / 2) dx += O.L; } trip += dx; if (dx || b[1] !== a[1]) { const h = Math.atan2(b[1] - a[1], dx); if (th !== null) turn += wrap(h - th); th = h; } a = b; far = Math.max(far, Math.hypot(a[0] - s[0], a[1] - s[1])); }
          n++; if (O.p.land === 'none' && Math.abs(trip) > O.L * 0.5) round++; else if (Math.abs(turn) > TAU * 0.9) round++; else if (far < 5e5) stay++; else if (a[1] > O.H * 0.93) pole++; else shore++;
        }
        const key = round >= n / 2 ? (O.p.land === 'none' ? 'round' : 'loop') : stay >= n / 2 ? 'stays' : pole >= n / 2 ? 'pole' : 'shore'; return { key, round: round / n, fast: O.fast, at: O.at };
      });
    }
    /* What becomes of ducks tipped in at the places `drops` (shares of width and height)? One rule for the verdict, the headline and the clock.
       A dozen ducks from each place are followed for up to 90 years, without eddies. 'loop': they come round; 'two': two groups go round in
       opposite senses; 'round': no land, right round the planet; 'stays': they never leave the neighbourhood; 'shore': they end at a coast.
       years: how long the slowest group needs for one round. */
    function duckFate(p, drops) {
      return memo('f' + JSON.stringify([p, drops]), () => {
        const O = ocean(p), none = p.land === 'none', W0 = none ? O.L : O.width, G = drops.map(c => {
          const R = []; for (let i = 0; i < 12; i++) {
            const r = 0.04 * Math.sqrt((i + 0.5) / 12), q = i * 2.39996; let a = [(c[0] + r * Math.cos(q)) * W0, (c[1] + 1.2 * r * Math.sin(q)) * O.H], th = null, turn = 0, trip = 0, far = 0, s = a, t = 0, way = 0; const h = O.fast > 0.3 ? 15 : 40;
            for (; t < 90 * 365; t += h) { const b = advect(O, a[0], a[1], h); let dx = b[0] - a[0]; if (none) { if (dx > O.L / 2) dx -= O.L; if (dx < -O.L / 2) dx += O.L; } trip += dx; way += Math.hypot(dx, b[1] - a[1]); far = Math.max(far, Math.hypot(trip, b[1] - s[1])); if (dx || b[1] !== a[1]) { const e = Math.atan2(b[1] - a[1], dx); if (th !== null) turn += wrap(e - th); th = e; } a = b; if (none ? Math.abs(trip) > 0.95 * O.L : Math.abs(turn) > 0.95 * TAU) break; }
            R.push({ came: none ? Math.abs(trip) > 0.95 * O.L : Math.abs(turn) > 0.95 * TAU, turn, far, t: t / 365, x: a[0] / O.width, trip });
          }
          const came = R.filter(q => q.came), m = came.map(q => q.t).sort((x, y) => x - y); return { came: came.length >= 7, plus: came.filter(q => q.turn > 0).length, minus: came.filter(q => q.turn < 0).length, sense: Math.sign(R.reduce((x, q) => x + (none ? q.trip : q.turn), 0)), years: m.length ? m[m.length >> 1] : null, slow: none ? R.map(q => q.t * O.L / Math.max(1, Math.abs(q.trip))).sort((x, y) => x - y)[6] : null, moved: R.filter(q => q.far > 0.12 * O.width).length >= 7, edge: R.filter(q => q.x < 0.05 || q.x > 0.95).length >= 7 };
        });
        if (none) G.forEach(q => { if (!q.came && q.slow < 200) { q.came = true; q.years = q.slow; } });          // slow winds: they would get round, only later
        const go = G.filter(q => q.came && (none || q.years < 90)), nP = G.reduce((s, q) => s + q.plus, 0), nM = G.reduce((s, q) => s + q.minus, 0), key = O.fast < 0.004 || !G.some(q => q.moved) ? 'stays' : none ? (go.length ? 'round' : 'stays') : go.length && Math.min(nP, nM) >= 0.25 * (nP + nM) ? 'two' : go.length ? 'loop' : G.some(q => q.edge) ? 'shore' : 'stays';
        return { key, groups: G, years: go.length ? Math.max(...go.map(q => q.years)) : null, partial: go.length > 0 && go.length < G.length, centre: key === 'stays' && O.fast > 0.02 };
      });
    }
    /* is the stream faster on the western side? speeds near both coasts at the height of the fastest water */
    function sides(O) { const y = O.at[1], v = x => { let m = 0; for (let k = 0; k < 40; k++) { const u = O.uAt(x(k / 40), y); m = Math.max(m, Math.hypot(u[0], u[1])); } return m; }; const w = v(f => 500 + f * 0.15 * O.width), e = v(f => O.width - 500 - f * 0.15 * O.width); return { west: w, east: e, ratio: w / Math.max(1e-6, e) }; }
    const gateAnswer = p => { const D = gateStart(p); return { key: D.dives, left: D.rhoL, right: D.rhoR, cabbel: D.cabbel }; };
    /* shut or change the taps for forty years: 'apart' (equator hotter, poles colder) | 'together' | 'colder' | 'hotter' | 'same' */
    function heatAnswer(p, years) {
      const a = ebmStart({}), t = [a.tEq, a.t35, a.t65, a.mean], E = ebmStep(a, p, years || 40), e = E.tEq - t[0], c = E.t65 - t[2];
      return { key: Math.abs(e) < 1 && Math.abs(c) < 1 ? 'same' : e > 0 && c < 0 ? 'apart' : e < 0 && c > 0 ? 'together' : e < 0 ? 'colder' : 'hotter', eq: [t[0], E.tEq], t35: [t[1], E.t35], t65: [t[2], E.t65], ice: E.iceN, mean: [t[3], E.mean] };
    }
  
    return { TANK, FLUIDS, EARTH, SEA, GATE, EBM, OMEGA, A_E, rng, rhoSW, freezeT, bottle,
      tankStart, tankStep, tankBooks, tankStats, tankLoops, floorFlow, cubeMass, labSpeed, surfLoss, stream, advect,
      cells, balloon, uM, heldHou, throwBall, leadAngle, sink, storm, streamIn, ocean, loopTime,
      gateStart, gateStep, gateFronts, tower, freezeTop, ebmStart, ebmStep, ebmSettled, seaShare,
      floorDye, bandsChange, throwAnswer, crowdAnswer, duckFate, sides, gateAnswer, heatAnswer };
  })();

  /* ============================================================
     THE EXPERIMENT — set-ups, settings, the run
     ============================================================ */
  const M = M2, PI = Math.PI;
  const SETUPS = [
    { value: 'convection', label: 'Heat a tank of water', teaches: ['E2.1'] },
    { value: 'cells', label: 'Brake the planet, watch its winds', teaches: ['E2.2'] },
    { value: 'coriolis', label: 'One throw on a turning floor', teaches: ['E2.3'] },
    { value: 'currents', label: 'Thousands of ducks at sea', teaches: ['E2.4'] },
    { value: 'density', label: 'Two waters and a gate', teaches: ['E2.5'] },
    { value: 'heat', label: 'Shut the planet’s taps', teaches: ['E2.6'] }
  ];
  const BASE = { setup: 'convection',
    burner: 0.5, power: 200, two: false, place2: 1, ice: 'ends', top: false, fluid: 'water', dyeX: 0.13, view: 'dye',
    day: 24, goal: 240, sunTo: 23, dTo: 0, dT: 50, sunLat: 0, slice: true, bal: 3,
    size: 'playground', rpm: 8, speed: 5, aim: 0, from: 'middle', seat: 'above', stir: 3, hemi: 'N', lat: 25,
    tauS: 1, tauN: 1, land: 'both', turn: true, width: 6000, drop: 'two',
    SL: 35, TL: 25, SR: 0, TR: 5, frz: 0, gate: false,
    plan: 'shut', airTo: 0.5, seaTo: 0.5, handTo: 12, air: 1, sea: 1, sun: 100, iceAlb: true, hand: 0 };
  /* What the student's hand moves in each experiment. A new run (Reset, Predict again, another setting) puts it back to where
     the experiment began: BASE, or the value its ready-made settings gave (kept in p.home). Everything else stays as it was set.
     A value that was given since the last picture (a preset, a link) is a new start and stays; one that the run has already shown is where the hand left it.
     A slider moved after a result (the clock S.t runs on) changes only itself: the month stays August while the soil gets deeper. */
  const HANDS = { cells: ['day', 'sunLat', 'dT'], heat: ['air', 'sea', 'hand'], density: ['gate'] };
  /* the student went on after the verdict: the next question is about the place where the hand stands now */
  const newAim = S => { const p = S.p, W = S.handWas; if (!S.stale || S.t > 0 || !W || S.staleFor !== planKey(p)) return; if (p.setup === 'cells') { const k = taskOf(p); if (W[k] !== p[k]) return; if (k === 'day' && Math.abs(p.day - 24) > .5) p.goal = p.day; if (k === 'sunLat' && Math.abs(p.sunLat) >= 3) p.sunTo = p.sunLat; if (k === 'dT' && p.dT !== 50) p.dTo = p.dT; }
    if (p.setup === 'heat' && W.air === p.air && W.sea === p.sea && W.hand === p.hand) { if (p.plan === 'hand') { if (p.hand > 0) p.handTo = p.hand; } else if (Math.abs(p.air - 1) > .05 || Math.abs(p.sea - 1) > .05) { p.plan = 'own'; p.airTo = p.air; p.seaTo = p.sea; p.hand = 0; S.planWas = 'own'; S.handWas.hand = 0; } } }, planKey = p => [p.setup, p.goal, p.plan].join();
  const preset = o => Object.assign({}, BASE, o, { home: Object.values(HANDS).flat().filter((k, i, a) => a.indexOf(k) === i && o && k in o).map(k => k + '=' + o[k]).join(';') });
  /* the right answer of a quiz question is written first above; here it moves to another place, a different one each time */
  const MIX = Q => Q.map((q, i) => { const k = [2, 0, 3, 1, 3, 1][i % 6] % q.options.length, o = q.options.filter((_, j) => j !== q.answer); o.splice(k, 0, q.options[q.answer]); return Object.assign({}, q, { options: o, answer: k }); });
  const noteHands = S => { const W = S.handWas = S.handWas || {}; Object.values(HANDS).flat().forEach(k => { W[k] = S.p[k]; }); };
  const taskOf = p => p.goal === 'sun' ? 'sunLat' : p.goal === 'warm' ? 'dT' : 'day';                                                 // the planet's one ring: the day, the Sun, or the warmth
  const goHome = S => { const p = S.p, hk = p.setup + (p.setup === 'cells' ? p.goal : ''), same = S.homeFor === hk, W = S.t > 0 && same ? null : S.handWas, H = {}; S.homeFor = hk; String(p.home || '').split(';').forEach(q => { const e = q.split('='); if (e[1] != null) H[e[0]] = +e[1]; }); (HANDS[p.setup] || []).filter(k => p.setup !== 'cells' || !same || k === taskOf(p)).forEach(k => { if (W && p[k] === W[k]) p[k] = k in H ? H[k] : BASE[k]; }); if (p.setup === 'heat') { if (p.plan === 'hand' && (S.planWas !== 'hand' || !(S.t > 0))) { p.air = p.sea = 0; p.hand = 0; } else if (S.planWas === 'hand' && p.plan !== 'hand') { p.air = p.sea = 1; p.hand = 0; } S.planWas = p.plan; } noteHands(S); };
  /* a slider or a switch tells the lab that something has changed, unless it says that it need not */
  /* choices that bring other controls with them: the deck is built again, and the button keeps the focus */
  const DECK = ['top', 'two', 'size', 'goal', 'land'], keepFocus = () => { const k = document.activeElement && document.activeElement.closest && document.activeElement.closest('.ctl'); if (!k) return; const key = k.dataset.key; requestAnimationFrame(() => { const b = document.querySelector('.ctl[data-key="' + key + '"] button[aria-pressed="true"], .ctl[data-key="' + key + '"] input'); if (b) b.focus({ preventScroll: true }); }); };
  const LIVE = G => G.map(g => Object.assign({}, g, { items: g.items.map(it => Object.assign({}, it, (!it.type || it.type === 'toggle') && it.restructure === undefined && !it.display ? { restructure: true } : null, DECK.indexOf(it.key) >= 0 ? { rebuild: true, onChange: keepFocus } : null)) }));
  const is = (...a) => S => a.indexOf(S.p.setup) >= 0;
  const gr = v => v.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });      // a litre in grams: 1,023.3
  const f0 = v => v.toFixed(0), f1 = v => v.toFixed(1), f2 = v => v.toFixed(2), neg = s => /^-0(\.0*)?$/.test(String(s)) ? String(s).slice(1) : String(s).replace('-', '−');
  const HOME = { convection: [-1.53, 0.24], cells: [-1.57, 0.20], coriolis: [-1.52, 1.20], currents: [-1.54, 0.82], density: [-1.53, 0.30], heat: [-1.57, 0.16] };
  const RATE = 8;                                                // the tank runs 8 times faster than life
  const hash = (i, j, k) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul((k || 0) | 0, 1440662683) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

  /* once the student has predicted, the lab waits for the student's hand: light the burner, throw, tip the ducks in, lift the gate, shut the taps */
  const mine = S => !!A3() && (['run', 'told', 'again'].indexOf(A3().asked(S)) >= 0 || stepAsks(S));
  /* after the result: has the hand gone on to something else than what was foretold? Then the old verdict gives way to a new question */
  const moveOn = S => { const p = S.p, A = A3(), told = A && A.asked(S) === 'told', now = p.setup === 'cells' ? [Math.log(p.day) * 6, p.dT / 5, p.sunLat / 4] : p.setup === 'heat' ? [p.air * 5, p.sea * 5, p.hand] : null; if (!told || !now) return; if (!S.toldAt) { S.toldAt = now; return; } if (!S.drag && now.some((v, i) => Math.abs(v - S.toldAt[i]) >= 1)) { S.stale = 1; S.staleFor = planKey(p); } };
  function setup(S) {
    const p = S.p; newAim(S); goHome(S); const key = p.setup + (p.setup === 'coriolis' ? p.size : '');
    if (!S.cam || S.camFor !== key) { const h = HOME[p.setup]; S.cam = Camera({ theta: h[0], phi: h[1], dist: 5, target: [0, 0, 0.2], fov: 0.66 }); S.camFor = key; const s = { convection: [.4, 4], density: [.4, 4], cells: [2.2, 14], heat: [2.2, 14], currents: [1.5, 14], coriolis: p.size === 'sink' ? [.4, 4] : [2, 26] }[p.setup]; S.cam.minDist = s[0]; S.cam.maxDist = s[1]; }
    S.ta = 0; S.toldAt = null; S.stale = 0;
    if (p.setup === 'convection') setTank(S);
    if (p.setup === 'cells') { S.dayE = typeof p.goal === 'number' ? 24 : p.day; S.sunE = p.goal === 'sun' ? 0 : p.sunLat; S.dTE = p.goal === 'warm' ? 50 : p.dT; S.target = p.goal; S.rot = 0; S.air = 0; S.bal = null; S.set = 0; S.cp = null; cellsNow(S); }
    if (p.setup === 'coriolis') { S.ang = 0; S.fly = 0; S.thrown = false; S.wait = 0; S.done = 0; S.B = M.throwBall(p); S.sink = sinkNow(p); S.sinks = ['N', 'S'].map(h => sinkNow(Object.assign({}, p, { hemi: h }))); S.storm = Math.abs(M.storm({ lat: p.lat }).degPerDay); S.plug = 0; S.dr = 0; S.blow = 0; S.go = false; }
    if (p.setup === 'currents') { S.O = oceanNow(p); S.lift = [p.land === 'none' ? 1 : 0, p.land === 'both' ? 0 : 1]; S.tip = 0; S.go = false; S.days = 0; S.wind = 0; S.lit = 0; S.n0 = 0; S.sail = 0; S.trail = []; S.trT = 0; S.ducks = ducksAt(p, S.O); S.dropFor = p.drop + '|' + S.O.key; }
    if (p.setup === 'density') { S.gk = null; gateNow(S); S.up = 0; S.gt = 0; S.spoon = null; S.open = p.gate; S.touch = 0; }
    if (p.setup === 'heat') { S.E = M.ebmStart({}); M.ebmStep(S.E, {}, 0.01); Object.assign(S.E.p, { air: p.air, sea: p.sea, hand: p.hand }); S.was = [S.E.tEq, S.E.t35, S.E.t65]; S.yr = 0; S.hist = [[0, S.E.tEq, S.E.t35, S.E.t65]]; S.shut = 0; S.rot = 0; heatRead(S); S.tk = [p.air, p.sea, p.sun, p.iceAlb, p.hand].join(); S.last = null; S.moved = p.plan === 'hand' ? p.hand > 0 : p.air !== 1 || p.sea !== 1 || p.hand > 0 || p.sun !== 100 || !p.iceAlb; S.ld = 6; }
  }
  /* ---------- the tank ---------- */
  const tankP = p => ({ burner: p.burner, power: p.power, burner2: p.two && !p.top, place2: p.place2, ice: p.ice, top: p.top, fluid: p.fluid });
  function setTank(S) {
    const p = S.p; S.K = M.tankStart(Object.assign({}, tankP(p), {})); S.T0 = 20; S.lit = false; S.fire = false; S.tf = 0; S.dyed = false; S.creep = 0; S.loops = 0; S.votes = []; S.weigh = 0; S.fr = 0; S.motes = Array.from({ length: NMOTE }, (_, i) => [.006 + .588 * hash(i, 4, 7), .004 + (TK.wl - .012) * hash(i, 5, 7), -.035 + .07 * hash(i, 6, 7)]); S.hi = S.lo = 20; S.bead = [M.TANK.L * 0.9, 0.012]; S.beadTr = []; S.beadHeld = false; S.hist = [[0, 0]]; S.tick = 0; S.floorV = 0; layDye(S); weighCubes(S);
    S.iceShare = i => { const g = S.K.ice[['left', 'right', 'below'][i]]; return g == null ? 0 : g / S.K.iceStart; };
  }
  function layDye(S) { const p = S.p; S.dyeAt = p.dyeX * M.TANK.L; S.dyeFor = p.dyeX; S.dye = []; for (let i = 0; i < 1500; i++) S.dye.push([clamp(S.dyeAt + (hash(i, 1, 2) - 0.5) * 0.036, 0.003, 0.597), 0.002 + 0.008 * hash(i, 2, 2), (hash(i, 3, 2) - 0.5) * 0.085]); S.creep = 0; S.dyeT = 0; }
  const NMOTE = 420;
  const burnX = p => M.TANK.burnerW / 2 + p.burner * (M.TANK.L - M.TANK.burnerW);
  function weighCubes(S) {
    /* the warm cube: the lightest water within 3 cm of a flame; the cold one: the heaviest near the floor. Water swirls, so both are averaged over about 20 s of the tank's time */
    const p = S.p, K = S.K, zH = p.top ? 0.17 : 0.05, at = p.top ? [0.30] : [burnX(p)].concat(p.two ? [M.TANK.burnerW / 2 + p.place2 * (M.TANK.L - M.TANK.burnerW)] : []); let c = 0.05, best = -1, h = at[0], low = 1e9;
    for (let x = 0.03; x < 0.58; x += 0.03) { const m = M.cubeMass(K, x, 0.04); if (m > best + 1e-9) { best = m; c = x; } }
    at.forEach(x0 => [-.03, 0, .03].forEach(d => { const x = clamp(x0 + d, .025, .575), m = M.cubeMass(K, x, zH); if (m < low - 1e-9) { low = m; h = x; } }));
    const N = { hot: low, cold: best, tHot: K.tAt(h, zH), tCold: K.tAt(c, 0.04) }, O = S.lit ? S.cubes : null, f = O ? .15 : 1; S.cubes = { xHot: h, xCold: c }; for (const k in N) S.cubes[k] = O ? O[k] + (N[k] - O[k]) * f : N[k];
  }
  function stepTank(S, dt) {
    const p = S.p, K = S.K; if (S.ta > 0.05) S.dyed = true; if (S.dyeFor !== p.dyeX) layDye(S); if (!S.fire) { if (!mine(S) && S.ta > 1.2) S.fire = true; return; } S.lit = true; S.tf += dt;
    M.tankStep(K, tankP(p), dt * RATE); const D = S.dye; let sx = 0; for (let i = 0; i < D.length; i++) { const d = D[i], n = M.advect(K, d[0], d[1], dt * RATE); d[0] = n[0]; d[1] = n[1]; sx += d[0]; }
    for (let i = 0; i < NMOTE; i++) { const d = S.motes[i], n = M.advect(K, d[0], d[1], dt * RATE); d[0] = n[0]; d[1] = n[1]; }
    if (!S.beadHeld) { const n = M.advect(K, S.bead[0], S.bead[1], dt * RATE); S.bead[0] = n[0]; S.bead[1] = n[1]; if (!S.beadTr.length || Math.hypot(n[0] - S.beadTr[S.beadTr.length - 1][0], n[1] - S.beadTr[S.beadTr.length - 1][1]) > .006) { S.beadTr.push([n[0], n[1]]); if (S.beadTr.length > 160) S.beadTr.shift(); } }
    S.dyeT += dt; const go = (sx / D.length - S.dyeAt) * (burnX(p) >= S.dyeAt ? 1 : -1); if (!S.creep && Math.abs(go) > 0.012) S.creep = Math.sign(go); S.weigh = Math.min(1, S.weigh + dt / 3);
    if ((S.tick = (S.tick || 0) + 1) % 15 === 0) { weighCubes(S); (S.votes = S.votes || []).push(M.tankLoops(K)); if (S.votes.length > 15) S.votes.shift(); { const n = {}; S.votes.forEach(v => { n[v] = (n[v] || 0) + 1; }); S.loops = +Object.keys(n).sort((a, b) => n[b] - n[a])[0]; } let a = -1e9, b = 1e9; for (let k = 0; k < K.T.length; k++) { if (K.T[k] > a) a = K.T[k]; if (K.T[k] < b) b = K.T[k]; } S.hi = a; S.lo = b; const st = M.tankStats(K); S.rms = st.rms; S.floorV = st.floor; if (K.t - S.hist[S.hist.length - 1][0] > 4) { S.hist.push([K.t, st.floor * 1000]); if (S.hist.length > 500) S.hist.splice(1, 1); } }
  }
  /* ---------- the planet's loops ---------- */
  function cellsNow(S) {
    const p = S.p, sun = Math.round(S.sunE), dT = Math.round(S.dTE), k = [Math.abs(S.dayE - p.day) < 1e-6 ? 'd' + p.day : Math.round(Math.log(S.dayE) * 40), dT, sun].join(); if (S.cp === k) return; S.cp = k;
    const C = M.cells({ day: S.dayE, dT, sunLat: sun }), lp = E => { const o = []; for (let i = 0; i < E.length - 1; i++) o.push({ a: E[i], b: E[i + 1], dir: i % 2 ? 1 : -1 }); return o; }; C.loops = C.n ? lp(C.edges.N).concat(lp(C.edges.S)) : []; C.key = k; S.C = C; S.bal = null;
  }
  /* how many loops there are before the hand moves anything */
  const startN = S => { const p = S.p; return M.cells({ day: typeof p.goal === 'number' ? 24 : p.day, dT: p.goal === 'warm' ? 50 : p.dT }).n; };
  function stepCells(S, dt) {
    const p = S.p, L0 = Math.log(S.dayE), L1 = Math.log(p.day), d = L1 - L0; S.braking = clamp(d, 0, 1); S.dayE = Math.abs(d) < 0.01 ? p.day : Math.exp(L0 + clamp(d, -0.35 * dt, 0.35 * dt)); const dS = p.sunLat - S.sunE, dW = p.dT - S.dTE; S.sunE += clamp(dS, -9 * dt, 9 * dt); S.dTE += clamp(dW, -16 * dt, 16 * dt); cellsNow(S); S.set = Math.abs(d) < 0.01 && Math.abs(dS) < .1 && Math.abs(dW) < .1 ? Math.min(1, S.set + dt / 2) : 0; if (S.set < 1) S.bal = null;
    S.rot += dt * clamp(0.32 * 24 / S.dayE, 0.004, 1.3); S.air += dt * (0.3 + 0.7 * Math.min(1, S.dTE / 50)) * (S.dTE > .5 ? 1 : 0);
    if (S.set >= 1 && !S.bal && S.C.n) { S.bal = { pts: M.balloon({ day: p.day, dT: p.dT, sunLat: p.sunLat }, clamp(p.goal === 'sun' ? Math.max(p.bal, S.C.middle + 3) : p.bal, 0, 85), 400), n: 0 }; S.balFor = p.bal; } if (S.bal) { if (S.balFor !== p.bal) S.bal = null; else S.bal.n = Math.min(S.bal.pts.length - 1, S.bal.n + dt * 14); }
  }
  /* ---------- the turning floor ---------- */
  const SLOW = 0.3;
  const sinkNow = p => { const q = M.sink({ stir: p.stir, hemi: p.hemi, minutes: 0 }); return { q, spin: q.by === 'stir' ? p.stir : 0, word: q.by === 'stir' ? q.way : 'none' }; };
  function throwNow(S) { const p = S.p; S.B = M.throwBall(p); S.thrown = true; S.fly = 0; S.ang0 = S.ang; S.done = 0; S.did = [p.rpm, p.speed, p.aim, p.from].join(); S.count = (S.count || 0) + 1; }
  function stepSpin(S, dt) {
    const p = S.p; if (p.size === 'sink') { if (!mine(S) && S.ta > 2 && !S.drag && S.plug < 1) S.plug = Math.min(1, S.plug + dt * 2); if (S.plug >= 1) S.dr += dt; return; } if (p.size === 'storm') { if (!mine(S) && S.ta > 2) S.go = true; if (S.go) S.blow = Math.min(1, S.blow + dt / 9); return; } const w = p.rpm * TAU / 60;
    if (S.thrown && S.did !== [p.rpm, p.speed, p.aim, p.from].join()) { S.thrown = false; S.wait = 0; S.fly = 0; }                     // a new setting: the disc starts again
    if (!S.thrown) { S.ang += w * dt * SLOW * 2; S.B = M.throwBall(p); if (!S.drag) S.wait += dt; if (S.wait > 4 && !mine(S)) throwNow(S); return; }
    if (S.fly < 1) { const T = Math.max(0.05, S.B.exit), u = Math.min(1 - S.fly, dt * SLOW / T); S.fly += u; S.ang += w * u * T; if (S.fly > 0.9999) S.fly = 1; } else S.done += dt;       // then the clock stops, so that the two trails can be compared
  }
  /* ---------- the ocean ---------- */
  const OC = {}; function oceanNow(p) { const k = [p.tauS, p.tauN, p.land, p.turn, p.width].join(); if (!OC[k]) { const ks = Object.keys(OC); if (ks.length > 40) delete OC[ks[0]]; const O = OC[k] = M.ocean({ tauS: p.tauS, tauN: p.tauN, land: p.land, turn: p.turn, width: p.width }); O.key = k; } return OC[k]; }
  /* where the ducks fall in, as shares of the ocean's width and height. Two ships by default: one on each side of the loop */
  const DROPS = { two: [[0.10, 0.10], [0.62, 0.80]], sw: [[0.10, 0.10]], ne: [[0.62, 0.80]], mid: [[0.45, 0.50]] }, NDK = 2600, NTR = 24, TRL = 170;
  const fateOf = p => M.duckFate({ tauS: p.tauS, tauN: p.tauN, land: p.land, turn: p.turn, width: p.width }, DROPS[p.drop] || DROPS.two);
  function ducksAt(p, O) { const G = DROPS[p.drop] || DROPS.two, o = []; for (let i = 0; i < NDK; i++) { const c = G[i % G.length], r = 0.042 * Math.sqrt(hash(i, 1, 9)), a = TAU * hash(i, 2, 9); o.push([clamp(c[0] + r * Math.cos(a), 0.012, 0.985) * seaW(O), clamp(c[1] + r * Math.sin(a) * 1.2, 0.02, 0.98) * O.H, a, 0]); } return o; }
  /* the clock: one full round of the slowest group takes 16 s, whatever the winds; share of the round done so far */
  const daysPerSecond = S => { const y = fateOf(S.p).years; return y ? clamp(y * 365 / 16, 20, 2600) : 240; }, roundDone = S => { const y = fateOf(S.p).years; return y ? S.days / (y * 365) : S.sail / 9; };
  function stepOcean(S, dt) {
    const p = S.p; S.O = oceanNow(p); const O = S.O, sig = p.drop + '|' + O.key; if (S.dropFor !== sig) { S.dropFor = sig; S.ducks = ducksAt(p, O); S.days = 0; S.sail = 0; S.trail = []; S.trT = 0; if (S.tip >= 1) S.tip = 0; }          // other winds: the ducks are tipped in again
    [p.land === 'none', p.land !== 'both'].forEach((on, i) => { S.lift[i] += clamp((on ? 1 : 0) - S.lift[i], -dt, dt); }); if (!S.go) { if (!mine(S) && S.ta > .6) S.go = true; return; } S.tip = Math.min(1, S.tip + dt / 2.5); if (S.tip < 1) return; S.wind = Math.min(1, S.wind + dt / 2); if (roundDone(S) > 2.5) return; S.sail += dt; const d = daysPerSecond(S) * dt; S.days += d; S.n0 = (S.n0 || 0) + 1;
    const K = Math.sqrt(2 * 300 * d * 86400);                      // small eddies jostle the ducks: 300 m²/s (est.)
    for (let i = 0; i < NDK; i++) { const e = S.ducks[i], x0 = e[0], y0 = e[1], n = M.advect(O, x0, y0, d); let dx = n[0] - x0; if (Math.abs(dx) < 1e6) { const h = Math.atan2(n[1] - y0, dx); let q = h - e[2]; q -= TAU * Math.round(q / TAU); e[2] += q * Math.min(1, dt * 4); } const s = S.n0 * 7 + i, f = i < NTR ? 0 : 1; n[0] += K * (hash(s, 1, 3) - 0.5) * 2 * f; n[1] += K * (hash(s, 2, 3) - 0.5) * 2 * f; if (p.land !== 'none') n[0] = clamp(n[0], 0.008 * O.width, 0.992 * O.width); e[0] = n[0]; e[1] = clamp(n[1], 0.008 * O.H, 0.992 * O.H); }
    if ((S.trT += dt) > .115) { S.trT = 0; S.trail.push(S.ducks.slice(0, NTR).map(e => [e[0], e[1]])); if (S.trail.length > TRL) S.trail.shift(); }          // two dozen ducks leave a wake
  }
  /* ---------- the gate ---------- */
  const rightOf = p => p.frz > 0 ? M.freezeTop(p.SR, p.TR, p.frz / 100) : { S: p.SR, T: p.TR };
  const gateP = p => { const r = rightOf(p); return { SL: p.SL, TL: p.TL, SR: r.S, TR: r.T }; };
  function gateNow(S) { const q = gateP(S.p), k = Object.values(q).join(); if (S.gk === k) return; S.gk = k; S.G = M.gateStart(q); S.gt = 0; S.q = q; }
  const GSLOW = 0.35;
  function stepGate(S, dt) { const p = S.p; gateNow(S); if (S.ta > 5 && !S.touch && !p.gate && !mine(S)) p.gate = true; if (p.gate) S.open = true; S.up += clamp((p.gate ? 1 : 0) - S.up, -dt * 2, dt * 2); if (S.up > 0.5) { M.gateStep(S.G, S.q, dt * GSLOW); S.gt += dt * GSLOW; } }
  /* ---------- the planet's heat ---------- */
  function heatRead(S) { const F = S.E.flow(35), G2 = S.E.flow(-35); S.peak = { air: Math.max(0, F.air), sea: Math.max(0, F.sea), hand: Math.max(0, F.hand) }; void G2; S.tLat = S.E.at; }
  const YEARS = 40;                                              // the question is about forty years: then the clock stands
  function stepHeat(S, dt) {
    const p = S.p, k = [p.air, p.sea, p.sun, p.iceAlb, p.hand].join(); S.rot += dt * 0.10; if (k !== S.tk) { S.tk = k; S.yr = 0; S.moved = true; S.hist = [[0, S.E.tEq, S.E.t35, S.E.t65]]; } if (p.plan === 'hand' && p.hand < p.handTo && p.hand > 0) { S.E.p.hand = p.hand; heatRead(S); return; }          // the years wait for the last load
    if (!S.moved || S.yr >= YEARS) return; const dy = Math.min(dt * 2.5, YEARS - S.yr);
    S.yr += dy; M.ebmStep(S.E, { air: p.air, sea: p.sea, sun: p.sun / 100, iceAlb: p.iceAlb, hand: p.hand }, dy); heatRead(S); if (S.yr - S.hist[S.hist.length - 1][0] > 0.5) S.hist.push([S.yr, S.E.tEq, S.E.t35, S.E.t65]);
  }
  function step(S, dt) { noteHands(S); moveOn(S); S.ta += dt; ({ convection: stepTank, cells: stepCells, coriolis: stepSpin, currents: stepOcean, density: stepGate, heat: stepHeat })[S.p.setup](S, dt); }
  const onPointer = () => {};
  /* a ring moves its thing also while the lab is paused */
  function onDrag(S, e) { const A = A3(); if (A && A.held(S)) return; drag(S, e); const R = window.__R; if (R && R.S === S && !R.playing) for (let i = 0; i < (S.drag ? 1 : 12); i++) step(S, .04); }
  function drag(S, e) {
    const p = S.p, A = A3(), end = e.phase === 'end' || e.phase === 'cancel', al = (a, b, x, y) => A.along(S, e, a, b, x, y); S.drag = !end;
    if (e.id === 'burner' || e.id === 'place2') { const z = e.id === 'burner' && p.top ? TK.z + TK.h + .10 : .05, w = M.TANK.burnerW / 2; p[e.id] = Math.round(al([KX(w), 0, z], [KX(M.TANK.L - w), 0, z], 0, 1) * 50) / 50; }
    if (e.id === 'plug') { const z = SINKB, u = al([0, 0, z], [0, 0, z + .10], 0, 1); S.plug = u > .85 || (end && u > .4) ? 1 : end ? 0 : Math.max(0, u); } if (e.id === 'blow') S.go = true;
    if (e.id === 'light') S.fire = true; if (e.id === 'tip0' || e.id === 'tip1') S.go = true;
    if (e.id === 'bead') { S.beadHeld = !end; S.bead = [clamp(al([KX(0), -.04, TK.z + .1], [KX(M.TANK.L), -.04, TK.z + .1], 0, M.TANK.L), .008, M.TANK.L - .008), clamp(al([0, -.04, TK.z + .003], [0, -.04, TK.z + .003 + TK.wl], 0, TK.wl), .008, TK.wl - .012)]; S.beadTr = []; }
    if (e.id === 'dye') p.dyeX = Math.round(al([KX(0), 0, TK.z + .02], [KX(M.TANK.L), 0, TK.z + .02], 0, 1) * 50) / 50;
    if (e.id === 'day') { const u = al([RL.x - RL.len / 2, RL.y - .03, RL.z + .08], [RL.x + RL.len / 2, RL.y - .03, RL.z + .08], 0, 1), h = DAYH(u); p.day = h < 48 ? Math.round(h) : h < 240 ? Math.round(h / 6) * 6 : Math.round(h / 24) * 24; }
    if (e.id === 'sunLat' || e.id === 'dT') { const u = al([RL.x - RL.len / 2, RL.y - .03, RL.z + .08], [RL.x + RL.len / 2, RL.y - .03, RL.z + .08], 0, 1), v = e.id === 'dT' ? u * 80 : u * 46 - 23; p[e.id] = e.id === 'dT' ? Math.round(v / 5) * 5 : Math.abs(v) < 1.5 ? 0 : Math.round(v); }
    if (e.id === 'aim') { if (S.thrown) return; const G = window.GL3, o = G.at(S, S.aimO || [0, 0, .95]), a = A.onPlane(S, e, .95), O = S.aimO || [0, 0, .95]; void o; let t = Math.atan2(a[1] - O[1], a[0] - O[0]) - S.ang; t -= TAU * Math.round(t / TAU); t = clamp(Math.round(t * 180 / PI), -90, 90); if (e.phase === 'start' || S.aim0 == null) { S.aim0 = p.aim; S.aimG = t; } p.aim = clamp(Math.abs(t - S.aimG) < 7 ? S.aim0 : S.aim0 + t - S.aimG, -90, 90); if (end) S.aim0 = null; S.wait = 0; if (end) throwNow(S); }
    if (e.id === 'again') { if (end || e.phase === 'start') { S.thrown = false; S.wait = 0; S.fly = 0; } }
    if (e.id === 'tauN' || e.id === 'tauS') { const y = (e.id === 'tauN' ? .56 : -.56) * OY; const v = al([-.36 - .34, y, .20], [-.36 + .34, y, .20], -2, 2); p[e.id] = Math.round((e.id === 'tauN' ? v : -v) * 10) / 10; }
    if ((e.id === 'land0' || e.id === 'land1') && end) p.land = p.land === 'none' ? 'both' : 'none';
    if (e.id === 'spoon') { const q = A.onPlane(S, e, SPZ); S.spoon = [clamp(q[0], -.5, .5), clamp(q[1], -.2, .2)]; if (end) { const x = S.spoon[0], k = Math.abs(x) < GT.w / 2 ? (x < 0 ? 'SL' : 'SR') : null; S.spoon = null; if (k && p[k] < 40) { p[k] = Math.min(40, p[k] + 5); p.gate = false; S.gk = null; setup(S); S.stir = { k, t: 0 }; } } }
    if (e.id === 'gate') { S.touch = 1; const z = GT.z + GT.h + .012, u = al([0, 0, z], [0, 0, z + .14], 0, 1); if (u > .35) p.gate = true; }
    if (e.id === 'air' || e.id === 'sea') { const s = e.id === 'air' ? -1 : 1; p[e.id] = Math.round(clamp(al([s * TAPX, TAPY, TAPZ], [s * TAPX, TAPY, TAPZ + TAPH], 0, 3), 0, 3) * 10) / 10; }
    if (e.id === 'load') { const u = al(loadAt(6), loadAt(58), 0, 1); S.ld = end ? 6 : 6 + 52 * clamp(u, 0, 1); if (end && u > .6) p.hand = Math.min(p.handTo, p.hand + LOAD); }
  }
  /* ============================================================
     THE STAGES
     ============================================================ */
  function drawStage(S, g) { noteHands(S); ({ convection: drawTank, cells: drawCells, coriolis: drawSpin, currents: drawOcean, density: drawGate, heat: drawHeat })[S.p.setup](S, g); }
  const UP = [Math.PI / 2, 0, 0], WHITE = '#F4F7FB', COOL = '#7CC8FF', HOT = '#FFB27A', GOOD = '#7CF0B0';

  /* ---------------- 1 · a loop in a tank ----------------
     The tank is 60 cm long, 10 cm across and holds 20 cm of water; the water moves by the solved equations. */
  const TK = { w: .60, d: .10, h: .225, z: .19, wl: .20 }, KX = x => x - TK.w / 2;
  function drawTank(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, held = A.held(S);
    const sc = G.scene(S, nar ? 'tankN' : 'tank', K => {
      const T = K.T; K.lab({ w: 2.0, d: 1.7 }); [-1, 1].forEach(s => { K.box([.02, .15, TK.z], 'castIron', { at: [s * (TK.w / 2 + .012), 0, TK.z / 2], bevel: .002 }); K.box([.05, .20, .012], 'castIron', { at: [s * (TK.w / 2 + .012), 0, .006], bevel: .002 }); }); [-.05, .05].forEach(y => K.rod([-TK.w / 2 - .02, y, TK.z - .006], [TK.w / 2 + .02, y, TK.z - .006], .004, 'steel'));
      const tk = K.tank(TK.w, TK.d, TK.h, { at: [0, 0, TK.z], base: '#9FB4BE' }); tk.fill(TK.wl, '#8CC8E8', .20);
      const warm = K.field(72, 24, TK.w - .006, TK.wl - .006, { at: [0, TK.d / 2 - .006, TK.z + TK.wl / 2], rot: UP, order: 3 });
      K.box([.62, .03, .008], 'steel', { at: [0, -.0, .004], bevel: .001 }); const burn = [0, 1].map(() => { const b = K.burner({ at: [0, 0, .008] }); b.scale.set(1, 1, .95); return b; }), lampTop = K.group({ at: [0, 0, TK.z + TK.h + .075] }); K.lathe([[.004, .05], [.018, .045], [.040, .006], [.042, 0], [.038, .001], [.030, .020], [.004, .04]], 'gloss', { in: lampTop, m: { color: '#C9462B', side: T.DoubleSide } }); const topGlow = K.sphere(.020, 'glow', { in: lampTop, at: [0, 0, .008], m: { color: '#FF8A3A' } }); K.rod([0, 0, .05], [0, .16, .05], .004, 'chrome', { in: lampTop }); K.rod([0, .16, .05], [0, .16, -.50], .005, 'chrome', { in: lampTop });
      const ice = [0, 1, 2].map(i => { const b = K.group(), m = K.box(i === 2 ? [.12, .10, .03] : [.105, .10, .045], 'ice', { in: b, m: { opacity: .55, color: '#E8F6FE' }, bevel: .008, order: 6 }); b.box = m; return b; });
      const nd = 1500, dye = K.swarm(nd, .0030, 'gloss', { seg: 6, cast: false, order: 4, m: { color: '#E0303A', emissive: '#A0121C', emissiveIntensity: .45, roughness: .5 } }), drop = K.group(); K.lathe([[.0008, 0], [.0022, .03], [.0045, .05], [.0045, .10], [.007, .105], [.008, .135], [.005, .15], [0, .152]], 'glass', { in: drop, m: { color: '#F3B9BE', opacity: .4 } }); K.sphere(.008, 'rubber', { in: drop, at: [0, 0, .148], m: { color: '#A4313A' } }); const bead = K.sphere(.008, 'gloss', { m: { color: '#F2C230', emissive: '#8A6200', emissiveIntensity: .5 } }), btr = K.swarm(160, .0024, 'gloss', { seg: 6, cast: false, order: 7, m: { color: '#FFD84A', emissive: '#B88A00', emissiveIntensity: .7 } });
      /* fine dust floats in the water: every speck is drawn as a streak, the longer the faster, coloured by the water it is in. It makes the loops visible */
      const nm = NMOTE, mote = K.swarm(nm, new T.CylinderGeometry(.0016, .0016, 1, 6).rotateX(PI / 2), 'gloss', { cast: false, order: 4, m: { color: '#FFFFFF', roughness: .7 } }), qm = new T.Quaternion(), zm = new T.Vector3(0, 0, 1), vm = new T.Vector3();
      /* two cubes of water, cut from the hot and the cold end, on a balance */
      const st = K.group({ at: nar ? [.20, -.74, 0] : [.485, .02, 0] }); K.box([.16, .12, .016], 'castIron', { in: st, at: [0, 0, .008], bevel: .004 }); K.cyl(.006, .36, 'brass', { in: st, at: [0, 0, .014] }); const arm = K.group({ in: st, at: [0, 0, .37] }); K.box([.25, .008, .012], 'brass', { in: arm, bevel: .002 }); K.sphere(.009, 'brass', { in: arm }); const needle = K.rod([0, -.006, 0], [0, -.006, -.12], .0016, 'steel', { in: arm }); void needle; const dial = A.plate(K, .08, .034, [['|', .8, '#26303C']], { in: st, at: [0, -.013, .245], rot: UP, bg: '#F4F0E4' }); void dial; const pan = [-1, 1].map(s => { const h = K.group({ in: st }); K.rod([0, 0, 0], [0, 0, -.13], .0008, 'steel', { in: h }); K.box([.050, .050, .050], 'glass', { in: h, at: [0, 0, -.155], bevel: .002, m: { opacity: .16 } }); const w = K.box([.046, .046, .044], 'liquid', { in: h, at: [0, 0, -.156], bevel: 0, m: { opacity: .62, color: s < 0 ? '#F0925A' : '#5CA8E8' } }); h.w = w; h.s = s; return h; });
      const m1 = K.meter('WARMEST AND COLDEST WATER', nar ? { at: [-.20, -.52, 0], rot: [0, 0, .06], w: .22, h: .125 } : { at: [-.19, -.17, 0], rot: [0, 0, .12], w: .15, h: .085 }), m2 = K.meter('COLD CUBE IS HEAVIER BY', nar ? { at: [-.20, -.76, 0], rot: [0, 0, .06], w: .22, h: .125 } : { at: [.47, -.17, 0], rot: [0, 0, -.12], w: .15, h: .085 }); let fk = -1;
      return s => {
        const q = s.p, C = s.K, lit = s.lit, P = lit ? q.power / 400 : 0; const BX = u => KX(M.TANK.burnerW / 2 + u * (TK.w - M.TANK.burnerW)); [q.burner, q.place2].forEach((u, i) => { const on = i ? q.two : 1; burn[i].visible = !!on && !q.top; burn[i].position.x = BX(u); burn[i].flame(on && !q.top ? P : 0, .95, s.ta + i); }); lampTop.visible = !!q.top; lampTop.position.x = BX(q.burner); topGlow.material.color.set(P > 0 ? '#FFB070' : '#5A3A30');
        const L = q.ice; ice.forEach((b, i) => { const on = i === 2 ? L === 'below' : L === 'ends' || L === (i ? 'right' : 'left'), left = lit ? s.iceShare(i) : 1; b.visible = on && left > .02; const k = Math.cbrt(left); b.scale.set(.55 + .45 * k, .55 + .45 * k, .3 + .7 * k); const u = lit ? Math.min(1, s.ta / .5) : 0; b.position.set(i === 2 ? KX(TK.w * .5) : (i ? 1 : -1) * (TK.w / 2 - .062), 0, i === 2 ? TK.z - .03 : lerp(TK.z + TK.h + .06, TK.z + TK.wl - .008, u * u)); });
        for (let i = 0; i < nd; i++) { const d = s.dye[i]; dye.at(i, KX(d[0]), d[2], TK.z + .003 + d[1]); } dye.done(s.dyed ? nd : 0); drop.visible = !s.dyed || s.ta < .8; drop.position.set(KX(s.dyeAt), 0, TK.z + .012 + Math.min(1, s.ta * 1.5) * .15); bead.position.set(KX(s.bead[0]), -TK.d / 2 + .02, TK.z + .003 + s.bead[1]); s.beadTr.forEach((q2, i) => btr.at(i, KX(q2[0]), -TK.d / 2 + .02, TK.z + .003 + q2[1])); btr.done(s.beadTr.length);
        for (let i = 0; i < nm; i++) { const d = s.motes[i], v = lit ? C.at(d[0], d[1]) : [0, 0], sp = Math.hypot(v[0], v[1]), len = clamp(sp * 2.6, .0034, .038); vm.set(v[0], 0, v[1]); if (sp > 1e-6) qm.setFromUnitVectors(zm, vm.normalize()); else qm.identity(); mote.at(i, KX(d[0]), d[2], TK.z + .003 + d[1], [1, 1, len], qm.clone()); if (i % 3 === s.fr % 3) mote.tint(i, A.css(dustC((C.tAt(d[0], d[1]) - s.T0) / 2.2))); } mote.done(lit ? nm : 0); s.fr = (s.fr || 0) + 1;
        const vw = q.view === 'warmth'; warm.visible = vw; if (vw && Math.floor(s.ta * 12) !== fk) { fk = Math.floor(s.ta * 12); for (let j = 0; j < 24; j++) for (let i = 0; i < 72; i++) { const c = heatC((C.tAt((i + .5) / 72 * TK.w, (j + .5) / 24 * TK.wl) - s.T0) / 6), o = (j * 72 + i) * 4; warm.data[o] = c[0]; warm.data[o + 1] = c[1]; warm.data[o + 2] = c[2]; warm.data[o + 3] = 205; } warm.done(); }
        const W = s.cubes, tl = clamp((W.cold - W.hot) * 2.2, -.22, .22) * (s.weigh || 0); arm.rotation.y = tl; pan.forEach(h => { h.position.set(h.s * .12 * Math.cos(tl), 0, .37 - h.s * .12 * Math.sin(tl)); }); pan[0].w.material.color.set(A.css(heatC((W.tHot - s.T0) / 6))); pan[1].w.material.color.set(A.css(heatC((W.tCold - s.T0) / 6)));
        const hd = A.held(s); m1.show(hd || !lit ? f1(s.T0) : f1(s.hi) + ' / ' + f1(s.lo), '°C', '#FFB27A'); m2.show(hd || !lit ? '0.000' : neg((W.cold - W.hot).toFixed(3)), 'g', WHITE);
      };
    }, { id: nar ? 'tankN' : 'tank', radius: .75, focus: [.08, nar ? -.2 : 0, .15], frame: nar ? [[-.36, -.86, .0], [.36, .06, .53]] : [[-.38, -.20, .03], [.63, .10, .46]], view: nar ? { theta: -PI / 2 + .02, phi: .56 } : { theta: -PI / 2 + .04, phi: .24 } });
    G.draw(g, S, sc, {}); if (!held) { if (!S.fire) G.handle(g, S, p.top ? [KX(burnX(p)) + .10, 0, TK.z + TK.h + .10] : [KX(burnX(p)) + .10, -.012, .03], 'light', { r: 13 }); if (!S.lit) G.handle(g, S, [KX(S.dyeAt), 0, TK.z + .02], 'dye', { r: 11 }); if (S.lit) G.handle(g, S, [KX(S.bead[0]), -.04, TK.z + .003 + S.bead[1]], 'bead', { r: 10 }); G.handle(g, S, p.top ? [KX(burnX(p)), 0, TK.z + TK.h + .10] : [KX(burnX(p)), -.012, .05], 'burner'); if (p.two && !p.top) G.handle(g, S, [KX(M.TANK.burnerW / 2 + p.place2 * (TK.w - M.TANK.burnerW)), -.012, .05], 'place2', { r: 11 }); }
    const L = S.loops, way = S.creep; G.labels(g, S, [!S.fire && !held ? { at: p.top ? [KX(burnX(p)) + .10, 0, TK.z + TK.h + .10] : [KX(burnX(p)) + .10, -.012, .03], r: 13, text: p.power ? (p.top ? 'switch it on' : 'light it') : 'no gas: start the clock', side: 'r', colour: '#FFE2A0' } : null, S.dyed && S.tf < 5 ? { at: [KX(S.dyeAt), 0, TK.z + .01], text: 'red dye on the floor', side: 'b', colour: '#FFA9AE' } : !S.dyed ? { at: [KX(S.dyeAt), 0, TK.z + .03], text: 'red dye goes here', side: 'l', colour: '#FFA9AE' } : null, nar || held ? null : { at: [.365, .02, .24], text: 'warm cube', sub: f1(S.cubes.tHot) + ' °C', side: 'b', colour: HOT }, nar || held ? null : { at: [.605, .02, .24], text: 'cold cube', sub: f1(S.cubes.tCold) + ' °C', side: 'b', colour: COOL }, p.ice !== 'none' ? { at: [p.ice === 'below' ? 0 : p.ice === 'right' ? .24 : -.24, 0, p.ice === 'below' ? TK.z - .03 : TK.z + TK.wl + .01], text: 'ice', side: 't' } : null, { at: [KX(S.bead[0]), -.04, TK.z + .003 + S.bead[1]], r: S.lit ? 10 : 0, text: S.lit ? (S.beadTr.length > 12 ? 'bead' : 'put the bead anywhere') : 'bead', side: 't', colour: '#FFE08A' }]);
    const off = p.power < 5; K0.header(g, held ? 'Still water, ' + (off ? 'no flame' : 'a cold burner') + ', and a line of red dye' : !S.lit ? 'The dye is down. ' + (off ? 'Start the clock' : p.top ? 'Switch the heater on' : 'Light the burner') : way === 0 ? (S.tf > 13 ? 'The dye hardly moves: ' + (p.top && !off ? 'the warm water already lies on top' : 'nothing pushes it') : off ? 'No flame, only the clock runs. Watch the dye' : 'The heat is on. Watch the dye') : dyeKey(S) === 'up' ? liftSay(S)[0] : 'Dye creeps ' + creepSay(S) + ' along the floor' + (L > 1 && S.tf > 11 ? ', round ' + L + ' loops' : ''), (p.fluid === 'syrup' ? 'syrup' : 'water') + ' · ' + f0(p.power) + ' W · ' + Math.floor(S.K.t / 60) + ' min ' + f0(Math.floor(S.K.t % 60)).padStart(2, '0') + ' s gone, ' + RATE + ' times faster than life');
  }
  /* which way the dye creeps, in words: toward one burner, or simply left and right when there are two flames or none */
  const sideWay = p => p.power < 5 || (p.two && !p.top), rightOfDye = p => burnX(p) >= p.dyeX * M.TANK.L, creepSay = S => sideWay(S.p) ? 'to the ' + ((S.creep > 0) === rightOfDye(S.p) ? 'right' : 'left') : (S.creep > 0 ? 'toward' : 'away from') + ' the heat';
  /* who moves the dye? The same dye is run with the ice alone and with the flame alone, and their speeds are compared: 'ice', 'flame', or 'both' when the slower would do at least four tenths of the faster */
  const WHO1 = {}, mover = (p, way) => { if (p.power < 5) return 'ice'; if (p.ice === 'none' || p.top) return 'flame'; const k = [p.power, p.burner, p.ice, p.fluid, p.dyeX, p.two, p.place2, way].join(); if (!(k in WHO1)) { const run = (o, q) => M.floorDye(tankP(Object.assign({}, p, o)), p.dyeX * M.TANK.L, 0, q), all = way, v = o => 1 / (run(o, true).at[all] || Infinity), ice = v({ power: 0 }), fl = v({ ice: 'none' }); WHO1[k] = ice > 2.5 * fl ? 'ice' : !(ice + fl) ? 'mix' : fl > 2.5 * ice ? 'flame' : 'both'; } return WHO1[k]; };
  const dustC = u => { const m = D3().mix3; return u < 0 ? m([64, 88, 108], [18, 74, 190], clamp(-u, 0, 1)) : m([64, 88, 108], [226, 84, 16], clamp(u, 0, 1)); };
  const heatC = u => { const S = [[-1, [40, 90, 200]], [-.3, [120, 180, 235]], [0, [214, 226, 232]], [.35, [250, 200, 110]], [.8, [236, 104, 50]], [1.6, [180, 24, 30]]]; if (u <= -1) return S[0][1]; for (let i = 1; i < S.length; i++) if (u <= S[i][0]) { const a = S[i - 1], b = S[i], f = (u - a[0]) / (b[0] - a[0]); return [0, 1, 2].map(k => a[1][k] + (b[1][k] - a[1][k]) * f); } return S[S.length - 1][1]; };

  /* ---------------- 2 · a planet whose day you can change ---------------- */
  const DAYU = h => Math.log(h / 6) / Math.log(4800 / 6), DAYH = u => 6 * Math.pow(800, clamp(u, 0, 1)), daySay = h => h < 48 ? f0(h) + ' hours' : f0(h / 24) + ' days';
  /* where the ring and the green pointer stand on the rail, 0 to 1 */
  const handU = p => ({ day: DAYU(p.day), sunLat: (p.sunLat + 23) / 46, dT: p.dT / 80 })[taskOf(p)], goalU = p => ({ day: DAYU(p.goal), sunLat: (p.sunTo + 23) / 46, dT: p.dTo / 80 })[taskOf(p)], latSay = v => Math.abs(v) < .5 ? 'the equator' : f0(Math.abs(v)) + '° ' + (v > 0 ? 'north' : 'south'), airR = h => 1.067 + h * .196;
  const stepAsks = S => { const R = window.__R; return !!(R && R.S === S && R.wtOn && !R.wtShown); };          // a guided step has asked, and its answer is still hidden
  const RL = { len: 1.95, x: .45, y: -1.05, z: -1.13 };
  function drawCells(S, g) {
    let C = S.C; const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, held = A.held(S), tk = taskOf(p), hush2 = held || stepAsks(S); if (held) { S.dTE = p.goal === 'warm' ? 50 : p.dT; S.sunE = p.goal === 'sun' ? 0 : p.sunLat; if (typeof p.goal !== 'number') S.dayE = p.day; cellsNow(S); C = S.C; }          // a slider moved while the question is open shows at once
    const sc = G.scene(S, 'cells', K => {
      const T = K.T; K.space(); const tilt = K.group(), spin = K.group({ in: tilt }), gl = A.globe(K, 1, { in: spin }), cv = document.createElement('canvas'); cv.width = 720; cv.height = 360; const cx = cv.getContext('2d'), tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; K.sc.trash.push(tx);
      const cl = K.mesh(new T.SphereGeometry(1.022, 96, 64).rotateX(PI / 2), new T.MeshPhysicalMaterial({ map: tx, transparent: true, depthWrite: false, roughness: 1, envMapIntensity: .3 }), { in: spin, order: 3 }); cl.castShadow = false;
      const atm = K.planet(1.001, 'air6e', (x, w, h) => { x.clearRect(0, 0, w, h); }, { atmosphere: '#7FB8FF', air: .06, px: 64, m: { transparent: true, opacity: 0, depthWrite: false } }); atm.ball.visible = false;
      const N1 = new Float32Array(720 * 360); for (let j = 0; j < 360; j++) for (let i = 0; i < 720; i++) { const a = i / 720 * TAU, r = 4, X = Math.cos(a) * r + 20, Y = Math.sin(a) * r + 20, y = j / 360 * 15; N1[j * 720 + i] = .6 * A.fbm(X + y * .3, y * 1.6 + Y * .35, 5, 3) + .4 * A.fbm(X * 3.1 + y * .8, Y * 3.1 + y * 2.2, 5, 9); }
      /* the wind at the ground: streaks that run with it */
      const ns = 520, st = K.swarm(ns, new T.BoxGeometry(1, .009, .005), new T.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: .9 }), { in: spin, cast: false, order: 4 }), W = []; for (let i = 0; i < ns; i++) W.push([Math.asin(2 * A.hash(i, 1, 5) - 1) * 180 / PI, A.hash(i, 2, 5) * 360, A.hash(i, 3, 5) * 3, 0]); const mm = new T.Matrix4(), X = new T.Vector3(), Y = new T.Vector3(), Zv = new T.Vector3(), Q = new T.Quaternion(), cn = new T.Color();
      /* a slice of the air, opened along the edge of the planet: loops of rising and sinking air */
      const sl = K.group({ in: tilt }), pane = [-1, 1].map(s => { const g2 = new T.RingGeometry(1.03, 1.29, 90, 1, s > 0 ? -PI / 2 : PI / 2, PI).rotateX(PI / 2); return K.mesh(g2, new T.MeshBasicMaterial({ color: '#16324E', transparent: true, opacity: .72, side: T.DoubleSide, depthWrite: false }), { in: sl, cast: false, receive: false, order: 2 }); }), nb = 620, bd = K.swarm(nb, .0135, 'gloss', { in: sl, seg: 8, cast: false, order: 5, m: { color: '#FFFFFF', roughness: .4, emissive: '#FFFFFF', emissiveIntensity: .25 } });
      const bl = K.group({ in: spin }); K.sphere(.030, 'gloss', { in: bl, at: [0, 0, .035], m: { color: '#F04A3A', emissive: '#7A1010', emissiveIntensity: .4 } }); K.box([.014, .014, .012], 'wood', { in: bl, at: [0, 0, -.006], bevel: .002 }); const tr = K.swarm(900, .0065, new T.MeshBasicMaterial({ color: '#FFD34D' }), { in: spin, seg: 6, cast: false });
      const sunAt = K.group({ in: tilt }); K.mesh(new T.TorusGeometry(1.012, .0075, 8, 160), new T.MeshBasicMaterial({ color: '#FFD34D' }), { in: sunAt, cast: false, receive: false }).name = 'ring'; const goal = K.mesh(new T.ConeGeometry(.040, .10, 20).rotateX(-PI / 2), 'gloss', { m: { color: '#7CF0B0', emissive: '#1F8A58', emissiveIntensity: .7 }, cast: false });          // a green pointer stands over the day that is planned
      const mkRail = ticks => A.rail(K, { at: [RL.x, RL.y, RL.z], rot: [.75, 0, 0], len: RL.len, w: .165, slim: true, ticks }), rails = { day: mkRail([6, 24, 72, 240, 1200].map(h => [DAYU(h), h < 48 ? h + ' h' : h / 24 + ' days'])), sunLat: mkRail([-23, -10, 0, 10, 23].map(v => [(v + 23) / 46, v ? Math.abs(v) + '° ' + (v > 0 ? 'N' : 'S') : 'equator'])), dT: mkRail([0, 20, 40, 50, 60, 80].map(v => [v / 80, v + ' °C'])) };
      /* the brake: a drilled steel disc on the planet's axle, and a red caliper that grips it, as on a bicycle */
      const axle = K.group({ in: spin }); K.rod([0, 0, .99], [0, 0, 1.44], .018, 'steel', { in: axle }); { const sh = new T.Shape(); sh.absarc(0, 0, .31, 0, TAU); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = i % 2 ? .25 : .17, h = new T.Path(); h.absarc(r * Math.cos(a), r * Math.sin(a), .022, 0, TAU, true); sh.holes.push(h); } K.mesh(new T.ExtrudeGeometry(sh, { depth: .012, bevelEnabled: false, curveSegments: 48 }), 'gloss', { m: { color: '#D3DBE2', emissive: '#5A646E', emissiveIntensity: .5 }, in: axle, at: [0, 0, 1.36] }); } K.cyl(.065, .05, 'brass', { in: axle, at: [0, 0, 1.345] });
      const shoe = K.group(); [-1, 1].forEach(s => { const h = K.group({ in: shoe }); h.s = s; K.box([.13, .12, .035], 'rubber', { in: h, at: [-.265, -.06, 0], bevel: .008, m: { color: '#1E1E22' } }); K.box([.17, .13, .045], 'gloss', { in: h, at: [-.295, -.06, s * .035], bevel: .014, m: { color: '#D8432F' } }); }); K.box([.05, .13, .19], 'gloss', { in: shoe, at: [-.395, -.06, 1.366], bevel: .014, m: { color: '#D8432F' } }); K.rod([-.41, -.06, 1.366], [-.90, -.06, 1.366], .016, 'steel', { in: shoe }); const JB = A.jobs(); let first = 1, ck = ''; const qz = new T.Quaternion();
      return s => { const tk2 = taskOf(s.p); goal.position.set((goalU(s.p) - .5) * RL.len + RL.x, RL.y - .03, RL.z + .25); for (const k2 in rails) rails[k2].visible = k2 === tk2; sunAt.visible = tk2 === 'sunLat' || Math.abs(s.sunE) > .5; { const a = s.sunE * PI / 180; sunAt.position.z = Math.sin(a) * 1.012; sunAt.scale.set(Math.cos(a), Math.cos(a), 1); }
        const q = s.p, C2 = s.C; gl.ready(); spin.rotation.z = s.rot; sl.visible = !!q.slice; const k = C2.key; if (ck !== k) { ck = k; JB.add('c', () => { const im = cx.createImageData(720, 360), D = im.data; for (let j = 0; j < 360; j++) { const lat = 90 - (j + .5) / 2, c = C2.cloud(lat); for (let i = 0; i < 720; i++) { const n = N1[j * 720 + i], a = A.sm(.60 - .34 * c, .82 - .30 * c, n) * (.25 + .75 * c), o = (j * 720 + i) * 4; D[o] = D[o + 1] = D[o + 2] = 255; D[o + 3] = 240 * a; } } cx.putImageData(im, 0, 0); tx.needsUpdate = true; }); } first || (window.__FX && window.__FX.pin) ? JB.all() : JB.run(4); first = 0; shoe.children.slice(0, 2).forEach(h => { h.position.z = 1.366 + h.s * ((s.braking || 0) > .02 ? .020 : .045); }); shoe.position.x = .003 * Math.sin(s.ta * 40) * (s.braking || 0);
        const dt = Math.min(.05, Math.max(0, s.ta - (st._t || 0))); if (s.ta < (st._l || 0)) W.forEach((w, i) => { w[0] = Math.asin(2 * A.hash(i, 1, 5) - 1) * 180 / PI; w[1] = A.hash(i, 2, 5) * 360; w[2] = A.hash(i, 3, 5) * 3; w[3] = 0; }); st._l = st._t = s.ta; for (let i = 0; i < ns; i++) { const w = W[i], v = C2.wind(w[0]), sp = Math.hypot(v.east, v.north); w[2] += dt; w[1] += v.east * dt * 1.6 / Math.max(.2, Math.cos(w[0] * PI / 180)); w[0] += v.north * dt * 1.6; if (w[2] > 3 || Math.abs(w[0]) > 86) { w[3]++; w[2] = 0; w[0] = Math.asin(2 * A.hash(i, w[3], 5) - 1) * 180 / PI; w[1] = A.hash(i, w[3], 6) * 360; } const L = clamp(sp * .016, 0, .16) * Math.min(1, w[2] * 3, (3 - w[2]) * 3); if (L < .008) { st.at(i, 0, 0, 0, .0001); continue; } const a = w[0] * PI / 180, b = w[1] * PI / 180, e = v.east / sp, n = v.north / sp; Zv.set(Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b), Math.sin(a)); X.set(-Math.sin(b) * e - Math.sin(a) * Math.cos(b) * n, Math.cos(b) * e - Math.sin(a) * Math.sin(b) * n, Math.cos(a) * n).normalize(); Y.crossVectors(Zv, X); mm.makeBasis(X, Y, Zv); Q.setFromRotationMatrix(mm); st.at(i, Zv.x * 1.034, Zv.y * 1.034, Zv.z * 1.034, [L, 1, 1], Q); st.tint(i, v.east > 0 ? '#FFE9A8' : '#A9F0FF'); } st.done();
        if (sl.visible) { const Lp = C2.loops; let n = 0; const per = Math.floor(nb / Math.max(1, Lp.length * 2)); [-1, 1].forEach(sd => Lp.forEach(e => { for (let i = 0; i < per; i++) { const ring = i % 3 === 0 ? .52 : 1, u = ((i / per * (ring < 1 ? 1 : 1) + s.air * .09 * e.dir) % 1 + 1) % 1, t = u * TAU, sq = v => Math.sign(v) * Math.pow(Math.abs(v), .62), X1 = -sq(Math.cos(t)), Y1 = -sq(Math.sin(t)), la = lerp(e.a, e.b, .5 + .43 * ring * X1), r = 1.165 + .098 * ring * Y1, a = la * PI / 180; if (n >= nb) return; bd.at(n, sd * r * Math.cos(a), -.004, r * Math.sin(a), ring < 1 ? .75 : 1); const vert = Math.abs(X1) > .80 && Math.abs(Y1) < .80, up = (X1 > 0) === (e.dir > 0); bd.tint(n, vert ? (up ? '#FF8A3A' : '#3F8CFF') : Y1 > 0 ? '#E8F2FB' : '#8FD8F5'); n++; } })); bd.done(n); void cn; }
        const B = s.bal; bl.visible = !!B; const nT = B ? Math.floor(B.n) : 0; if (B) { const e = B.pts[Math.min(B.pts.length - 1, nT)], c = A.onGlobe(e[0], e[1], airR(e[2])); bl.position.set(c[0], c[1], c[2]); Zv.set(c[0], c[1], c[2]).normalize(); qz.setFromUnitVectors(X.set(0, 0, 1), Zv); bl.quaternion.copy(qz); const stp = Math.max(1, Math.ceil(nT / 900)); let m = 0; for (let i = 0; i < nT && m < 900; i += stp) { const t = B.pts[i], c2 = A.onGlobe(t[0], t[1], airR(t[2])); tr.at(m++, c2[0], c2[1], c2[2]); } tr.done(m); } else tr.done(0); rails[tk2].mark(handU(q));
      };
    }, { env: .25, key: 2.6, rim: .4, light: [-.55, -.9, .35], focus: [0, 0, 0], radius: 1.6, frame: [[-1.44, -.6, -1.32], [1.44, .2, 1.40]], frameN: [[-1.40, -.6, -1.62], [1.40, .2, 1.42]], view: { theta: -PI / 2, phi: .20 } });
    G.draw(g, S, sc, { bg: '#05070E' }); const hx = (handU(p) - .5) * RL.len + RL.x; if (!held) G.handle(g, S, [hx, RL.y - .03, RL.z + .17], tk); const n = C.n, B = S.bal, be = B && B.pts[Math.min(B.pts.length - 1, Math.floor(B.n))];
    const LB = []; if (p.slice && C.n && !hush2) { const x = g.ctx; x.save(); x.font = '700 ' + (nar ? 11 : 13) + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < n; i++) { const la = (C.edges.N[i] + C.edges.N[i + 1]) / 2 * PI / 180, q = G.at(S, [1.165 * Math.cos(la), -.02, 1.165 * Math.sin(la)]); if (!q.ok) continue; x.fillStyle = 'rgba(8,16,30,.82)'; x.beginPath(); x.arc(q.x, q.y, nar ? 8 : 10, 0, TAU); x.fill(); x.fillStyle = '#FFFFFF'; x.fillText(String(i + 1), q.x, q.y + .5); } x.restore(); }          // every loop has its number, to count them
    if (!hush2 && p.slice && !nar && C.n) { const N = C.edges.N; N.forEach((e, i) => { if (i > 3 || (C.n > 3 && i > 2)) return; const la = Math.min(76, e) * PI / 180, up = i % 2 === 0, pole = e > 88; if ((pole || e > 58) && C.n > 1) return; LB.push({ at: [1.27 * Math.cos(la), 0, 1.27 * Math.sin(la)], text: up ? 'air rises' : 'air sinks', sub: up ? 'cloud and rain, near ' + neg(f0(e)) + '°' : pole ? 'cold and dry, at the poles' : 'dry: deserts, near ' + neg(f0(e)) + '°', side: 'r', colour: up ? '#FFC09A' : '#A9CCFF' }); }); }
    if (be) { const c = A.onGlobe(be[0], be[1] + S.rot * 180 / PI, airR(be[2])); if (c[1] < .1) LB.push({ at: c, text: 'balloon at ' + neg(f0(Math.abs(be[0]))) + '° ' + (be[0] >= 0 ? 'north' : 'south'), sub: be[2] > .5 ? 'high up' : 'near the ground', side: 'l', colour: '#FFB0A8' }); }
    LB.push({ at: [hx, RL.y - .03, RL.z + .17], r: 12, text: tk === 'day' ? 'a day lasts ' + daySay(p.day) : tk === 'sunLat' ? 'Sun overhead at ' + latSay(p.sunLat) : 'equator ' + f0(p.dT) + ' °C warmer', side: 't', colour: '#FFE2A0' }); if (Math.abs(handU(p) - goalU(p)) > .06) LB.push({ at: [(goalU(p) - .5) * RL.len + RL.x, RL.y - .03, RL.z + .28], text: 'your plan: ' + (tk === 'day' ? daySay(p.goal) : tk === 'sunLat' ? latSay(p.sunTo) : p.dTo < 1 ? 'no difference' : f0(p.dTo) + ' °C'), side: 't', colour: GOOD }); if (S.braking > .05 && !held) LB.push({ at: [-.30, -.06, 1.40], text: 'the brake grips', side: 'l', colour: '#FFB0A8' }); if (tk === 'sunLat' && !nar) { const a = S.sunE * PI / 180; LB.push({ at: [-Math.cos(a) * .78, -Math.cos(a) * .63, Math.sin(a)], text: 'the Sun is overhead here', side: 'l', colour: '#FFE08A' }); } G.labels(g, S, LB);
    K0.header(g, held ? 'A planet like Earth, and ' + (tk === 'day' ? 'its brake' : tk === 'sunLat' ? 'the Sun above it' : 'the warmth that drives its air') : S.dTE < 1 ? 'The same warmth everywhere: no loops, no wind' : S.set < 1 && (Math.abs(Math.log(p.day / S.dayE)) > .01 || Math.abs(p.sunLat - S.sunE) > .1 || Math.abs(p.dT - S.dTE) > .1) ? 'The air is settling' + (tk === 'day' ? ': one day of ' + daySay(S.dayE) : '') : tk === 'sunLat' ? (Math.abs(p.sunLat) < .5 ? 'March: the Sun and the rain belt both stand at the equator' : 'The Sun stands at ' + latSay(p.sunLat) + ', the rain belt at ' + latSay(Math.round(C.middle))) : tk === 'dT' ? 'The equator is ' + f0(p.dT) + ' °C warmer: ' + n + (n > 1 ? ' loops' : ' loop') + ' to each pole' : 'One day of ' + daySay(p.day) + ': ' + n + (n > 1 ? ' loops' : ' loop') + ' of air from the equator to each pole', 'streaks: wind at the ground, yellow from the west, blue from the east · the air is drawn about ' + '100 times too thick');
  }

  /* ---------------- 3 · one throw, two trails ---------------- */
  const DR = 3;                                                  // m: the merry-go-round's radius; 1 unit = 1 m
  function drawSpin(S, g) { if (S.p.size === 'sink') return drawSink(S, g); if (S.p.size === 'storm') return drawStorm(S, g);
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, held = A.held(S), B = S.B;
    const sc = G.scene(S, 'disc', K => {
      const T = K.T; const sky = K.sky({ elevation: 42, azimuth: 215, clouds: .35, haze: .6, r: 60 }); K.terrain(44, 44, 110, 110, (u, v) => { const r = Math.hypot(u - .5, v - .5) * 44; return -.36 + .5 * A.sm(7, 20, r) * A.fbm(u * 9, v * 9, 3, 2); }, (u, v) => { const n = A.fbm(u * 90, v * 90, 3, 5), r = Math.hypot(u - .5, v - .5) * 44, w = A.sm(3.4, 4.3, r + n); return A.css(D3().mix3([186, 160, 118], [88 + 34 * n, 116 + 40 * n, 62 + 20 * n], w)); }, { cast: false });
      const tr = []; for (let i = 0; i < 40; i++) { const a = .25 + 2.7 * A.hash(i, 1, 4), r = 11 + 9 * A.hash(i, 2, 4); tr.push([Math.cos(a) * r, Math.sin(a) * r, -.2, 2.4 + 2.2 * A.hash(i, 3, 4), i % 4 ? 1 : 0]); } A.grove(K, tr);
      { const nt = 1500, tf = A.plants(K, 'tuft', nt, { cast: false }); for (let i = 0; i < nt; i++) { const r = 4.0 + 7.5 * Math.pow(A.hash(i, 1, 17), .8), a = A.hash(i, 2, 17) * TAU, z = -.36 + .5 * A.sm(7, 20, r) * A.fbm((Math.cos(a) * r / 44 + .5) * 9, (Math.sin(a) * r / 44 + .5) * 9, 3, 2); tf.put(i, Math.cos(a) * r, Math.sin(a) * r, z, .12 + .20 * A.hash(i, 3, 17)); tf.tint(i, A.css([112 + 50 * A.hash(i, 4, 17), 150 + 45 * A.hash(i, 5, 17), 66 + 30 * A.hash(i, 6, 17)])); } tf.done(nt); }
      const disc = K.group(), cv = document.createElement('canvas'); cv.width = cv.height = 1024; const cx = cv.getContext('2d'), tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; K.sc.trash.push(tx); const base = () => { const R = 512; for (let i = 0; i < 12; i++) { cx.fillStyle = i % 2 ? '#2F6E9E' : '#3B86B8'; cx.beginPath(); cx.moveTo(R, R); cx.arc(R, R, R, i / 12 * TAU, (i + 1) / 12 * TAU); cx.fill(); } cx.strokeStyle = 'rgba(255,255,255,.35)'; cx.lineWidth = 3; [1, 2].forEach(m => { cx.beginPath(); cx.arc(R, R, m / 3 * R, 0, TAU); cx.stroke(); }); for (let i = 0; i < 5000; i++) { cx.fillStyle = 'rgba(20,40,60,' + .10 * A.hash(i, 3, 2) + ')'; cx.fillRect(A.hash(i, 1, 2) * 1024, A.hash(i, 2, 2) * 1024, 3, 2); } }; base();
      const top = K.mesh(new T.CircleGeometry(DR, 90), 'matt', { in: disc, at: [0, 0, .002], m: { map: tx, color: '#FFFFFF', roughness: .7, clearcoat: .2 } }); void top; K.lathe([[0, -.10], [DR, -.10], [DR + .03, -.07], [DR + .03, -.02], [DR, 0], [0, 0]], 'steel', { in: disc, seg: 90, m: { color: '#A7B2BC' } }); K.lathe([[0, -.36], [.5, -.36], [.4, -.10], [0, -.10]], 'castIron', {}); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .196, r = DR - .10; K.tube([[r * Math.cos(a - .13), r * Math.sin(a - .13), 0], [r * Math.cos(a - .12), r * Math.sin(a - .12), .62], [r * Math.cos(a), r * Math.sin(a), .72], [r * Math.cos(a + .12), r * Math.sin(a + .12), .62], [r * Math.cos(a + .13), r * Math.sin(a + .13), 0]], .025, 'gloss', { in: disc, m: { color: '#E8B62C' } }); }
      /* the friend's net on the edge, and the thrower's stand */
      const net = K.group({ in: disc }); K.rod([DR - .06, 0, 0], [DR - .06, 0, .78], .035, 'gloss', { in: net, m: { color: '#D8432F' } }); const hoop = K.mesh(new T.TorusGeometry(.28, .024, 12, 40), 'gloss', { in: net, at: [DR - .06, 0, 1.0], rot: [0, PI / 2, 0], m: { color: '#D8432F' } }); void hoop; const mesh2 = K.mesh(new T.SphereGeometry(.28, 18, 9, 0, TAU, 0, PI / 2), new T.MeshBasicMaterial({ color: '#F4F4F4', wireframe: true, transparent: true, opacity: .7 }), { in: net, at: [DR - .06, 0, 1.0], rot: [0, PI / 2, 0], cast: false }); void mesh2; K.rod([DR - .06, 0, .7], [DR - .06, 0, 1.75], .010, 'chrome', { in: net }); K.extrude([[0, 0], [.42, .13], [0, .26]], .01, 'gloss', { in: net, at: [DR - .06, 0, 1.46], rot: UP, m: { color: '#F07A2B' } });
      const gun = K.group({ in: disc }), bar = K.group({ in: gun, at: [0, 0, .92] }); K.cyl(.16, .05, 'castIron', { in: gun }); K.cyl(.045, .90, 'steel', { in: gun }); K.rod([-.25, 0, 0], [.34, 0, .02], .085, 'gloss', { in: bar, m: { color: '#2B3A4A' } }); K.lathe([[.085, 0], [.105, .01], [.105, .05], [.085, .06]], 'gloss', { in: bar, at: [.30, 0, .02], rot: [0, PI / 2, 0], m: { color: '#F07A2B' } });
      const ball = K.sphere(.11, 'gloss', { m: { color: '#F6F2E4' } }), air = K.swarm(140, .034, 'gloss', { seg: 10, cast: false, m: { color: '#FFFFFF', emissive: '#FFFFFF', emissiveIntensity: .5 } }), chalk = K.swarm(140, .042, 'matt', { in: disc, seg: 8, cast: false, m: { color: '#FFD25A', emissive: '#E09A10', emissiveIntensity: .4 } }), shade = K.mesh(new T.CircleGeometry(.13, 28), new T.MeshBasicMaterial({ color: '#0A1018', transparent: true, opacity: .55, depthWrite: false }), { cast: false, receive: false, order: 3 }), ghost = K.group(); K.rod([DR - .06, 0, 0], [DR - .06, 0, .78], .03, 'glass', { in: ghost, m: { opacity: .35, color: '#FFB0A0' } }); K.mesh(new T.TorusGeometry(.28, .020, 10, 36), 'glass', { in: ghost, at: [DR - .06, 0, 1.0], rot: [0, PI / 2, 0], m: { opacity: .55, color: '#FFB0A0' } });
      return s => { const q = s.p, B2 = s.B; disc.rotation.z = s.ang; net.rotation.z = 0; gun.position.x = q.from === 'edge' ? -(DR - .35) : 0; bar.rotation.z = q.aim * PI / 180; const u = s.fly, N = B2.straight.length, i = clamp(Math.floor(u * (N - 1)), 0, N - 1), P = B2.straight[i], fl = s.thrown, a0 = s.ang0 || 0, rt = (x, y) => [x * Math.cos(a0) - y * Math.sin(a0), x * Math.sin(a0) + y * Math.cos(a0)]; const zf = f => .97 + 4 * B2.peak * f * (1 - f); if (fl) { const c = rt(P[0], P[1]); ball.position.set(c[0], c[1], zf(i / (N - 1))); } else { const c = [gun.position.x + .30 * Math.cos(bar.rotation.z), .30 * Math.sin(bar.rotation.z)], a = s.ang; ball.position.set(c[0] * Math.cos(a) - c[1] * Math.sin(a), c[0] * Math.sin(a) + c[1] * Math.cos(a), .95); }
        const m = fl ? Math.floor(i / (N - 1) * 139) + 1 : 0; for (let k = 0; k < m; k++) { const j = Math.round(k / 139 * (N - 1)), e = B2.straight[j], c = rt(e[0], e[1]), d = B2.onDisc[Math.min(B2.onDisc.length - 1, j)]; air.at(k, c[0], c[1], .035); chalk.at(k, d[0], d[1], .012); } air.done(m); chalk.done(m); shade.visible = fl && u < 1; { const e = B2.straight[i], c = rt(e[0], e[1]); shade.position.set(c[0], c[1], .02); } ghost.visible = fl && u > .02; ghost.rotation.z = a0; sky.clouds(.35, s.ta * .004); };
    }, { id: 'disc' + p.seat, focus: [0, 0, 0], radius: 5.5, env: .7, light: [-.5, -.6, .95], frame: [[-3.2, -3.1, -.1], [3.2, 3.1, .9]], view: { theta: -PI / 2 + .05, phi: 1.20 } });
    const cam = S.cam, th = cam.theta; if (p.seat === 'disc') cam.theta = th + S.ang - (S.ang0c || 0); G.draw(g, S, sc, {}); const rA = a => [(DR - .06) * Math.cos(a), (DR - .06) * Math.sin(a)], fN = rA(S.ang), gun = p.from === 'edge' ? -(DR - .35) : 0, ha = S.ang + p.aim * PI / 180, gx = gun * Math.cos(S.ang), gy = gun * Math.sin(S.ang);
    S.aimO = [gx, gy, .95]; if (S.thrown && S.fly >= 1 && !held) G.handle(g, S, [gx, gy, .95], 'again', { r: 11 }); if (!S.thrown && !held) G.handle(g, S, [gx + .95 * Math.cos(ha), gy + .95 * Math.sin(ha), .95], 'aim'); const st = rA(S.ang0 || 0);
    G.labels(g, S, [{ at: [fN[0], fN[1], 1.72], text: 'your friend’s net', side: 't', colour: '#FFC2A0' }, S.thrown && S.fly > .5 && Math.abs(B.friendAngle) > 4 ? { at: [st[0], st[1], 1.0], text: 'where the net was', side: 'l' } : null, S.thrown && S.fly >= 1 && !nar ? { at: airMid(S), text: 'the ball’s own way', sub: 'straight over the ground', side: 'b' } : null, S.thrown && S.fly >= 1 && Math.abs(p.rpm) > .5 ? { at: chalkMid(S), text: 'its trail on the disc', sub: nar ? null : 'curved, because the floor turned', side: 't', colour: '#FFD98A' } : null, S.thrown && S.fly >= 1 && !nar ? { at: [gx, gy, .95], r: 11, text: 'throw again', side: 'l', colour: '#FFE2A0' } : null, !S.thrown ? { at: [gx + .95 * Math.cos(ha), gy + .95 * Math.sin(ha), .95], r: 12, text: held ? 'you throw from here' : 'aim, then let go', side: 'b', colour: '#FFE2A0' } : null]); if (p.seat === 'disc') cam.theta = th;
    const m = Math.abs(B.miss); K0.header(g, held || !S.thrown ? (Math.abs(p.rpm) < .05 ? 'The disc stands still. Throw to the net on its edge' : 'The disc turns ' + (p.rpm > 0 ? 'anticlockwise' : 'clockwise') + '. Throw to the net on its edge') : S.fly < 1 ? 'The ball is in the air' : B.side === 'hit' ? 'Caught! The net and the ball arrive together' : 'The ball crosses the edge ' + f1(m) + ' m ' + (B.side === 'beside' ? 'to one side of' : B.side) + ' the net', 'seen from ' + (p.seat === 'disc' ? 'a seat on the disc' : 'above the playground') + ' · ' + f1(Math.abs(p.rpm)) + ' turns a minute · ball at ' + f1(p.speed) + ' m/s' + (S.thrown && S.fly >= 1 ? ' · the net moved ' + f0(Math.abs(B.friendAngle)) + '° meanwhile' : ''));
  }
  const airMid = S => { const e = S.B.straight[Math.floor(S.B.straight.length * .55)], a = S.ang0 || 0; return [e[0] * Math.cos(a) - e[1] * Math.sin(a), e[0] * Math.sin(a) + e[1] * Math.cos(a), .04]; }, chalkMid = S => { const L = S.B.onDisc, e = L[Math.floor(L.length * .6)], a = S.ang; return [e[0] * Math.cos(a) - e[1] * Math.sin(a), e[0] * Math.sin(a) + e[1] * Math.cos(a), .02]; };
  /* Two basins stand side by side, one as in the northern and one as in the southern half of the Earth. Both are stirred alike, and one ring pulls both plugs.
     The pepper runs ten times faster than life: a stir of v at the rim, and faster the nearer to the drain, as v R / r. */
  const SKX = .34, SINKB = .30;                                    // m: how far the basins stand from the middle, and the height of the bar
  function drawSink(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), Q = S.sinks, nar = g.w < 640, held = A.held(S);
    const sc = G.scene(S, 'sink', K => {
      const T = K.T; K.lab({ w: 2.8, d: 1.5, top: 'tiles' }); const TWO = [-1, 1].map((sd, si) => { const at = K.group({ at: [sd * SKX, 0, 0] }); K.lathe([[.030, .02], [.12, .025], [.20, .055], [.245, .12], [.26, .19], [.30, .20], [.31, .205], [.31, .19], [.275, .18], [.255, .11], [.21, .04], [.12, .005], [.030, 0]], 'ceramic', { in: at, m: { side: T.DoubleSide } }); K.lathe([[.030, .021], [.034, .024], [.026, .024], [.024, .012], [.030, .012]], 'chrome', { in: at }); K.tube([[0, .36, 0], [0, .36, .30], [0, .33, .40], [0, .20, .43], [0, .14, .38], [0, .14, .34]], .020, 'chrome', { in: at }); [-.10, .10].forEach(x => { K.cyl(.022, .05, 'chrome', { in: at, at: [x, .36, 0] }); K.box([.07, .016, .014], 'chrome', { in: at, at: [x, .36, .06], bevel: .004 }); });
        const gb = A.globe(K, .052, { in: at, at: [sd * .27, -.255, .075] }); gb.rotation.x = si ? -.75 : 0; K.cyl(.030, .022, 'brass', { in: at, at: [sd * .27, -.255, 0] }); K.mesh(new T.TorusGeometry(.0535, .0022, 8, 60), 'glow', { in: gb, m: { color: '#FFD34D' }, cast: false }); const pin = K.sphere(.009, 'glow', { in: gb, at: A.onGlobe(si ? -42 : 42, -90, .055), m: { color: '#FF4A3A' } }); void pin;
        const nr = 26, na = 72, V = [], I = []; for (let j = 0; j <= nr; j++) for (let i = 0; i <= na; i++) V.push(0, 0, 0); for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const a = j * (na + 1) + i; I.push(a, a + na + 1, a + 1, a + 1, a + na + 1, a + na + 2); } const wG = new T.BufferGeometry(); wG.setAttribute('position', new T.Float32BufferAttribute(V, 3)); wG.setIndex(I); K.mesh(wG, 'liquid', { in: at, m: { color: '#8CC8E4', opacity: .55, side: T.DoubleSide }, cast: false }); const np = 420, pep = K.swarm(np, new T.SphereGeometry(.0034, 8, 6), 'matt', { in: at, m: { color: '#2B1D14' } }), qt = new T.Quaternion(), za = new T.Vector3(0, 0, 1), PP = []; for (let i = 0; i < np; i++) PP.push([.04 + .20 * Math.sqrt(A.hash(i, 1, 6 + si)), A.hash(i, 2, 6 + si) * TAU]);
        const plug = K.group({ in: at }); K.cyl(.029, .014, 'rubber', { in: plug, m: { color: '#20242A' } }); K.cyl(.006, .012, 'chrome', { in: plug, at: [0, 0, .012] }); const chain = K.swarm(30, new T.TorusGeometry(.0042, .0012, 6, 12), 'chrome', { in: at, cast: false }); return { gb, P: wG.attributes.position, wG, pep, PP, plug, chain, nr, na, qt, za }; }); let tl = 0;
      const bar = K.group(); K.rod([-SKX - .05, 0, 0], [SKX + .05, 0, 0], .009, 'brass', { in: bar }); [-1, 1].forEach(s => K.sphere(.014, 'brass', { in: bar, at: [s * (SKX + .05), 0, 0] }));
      return s => { const dr = s.dr, up = PLUG(s), dt = clamp(s.ta - tl, 0, .05); if (s.ta < tl) TWO.forEach((W, si) => W.PP.forEach((e, i) => { e[0] = .04 + .20 * Math.sqrt(A.hash(i, 1, 6 + si)); e[1] = A.hash(i, 2, 6 + si) * TAU; })); tl = s.ta; bar.position.set(0, 0, SINKB + up); const f0 = clamp(dr / 25, 0, 1), lv = lerp(.165, .075, f0), rO = lerp(.252, .205, f0);
        TWO.forEach((W, si) => { const Q = s.sinks[si], spin = Q.spin, dir = Math.sign(spin), v = 10 * Math.abs(spin) / 1000 * .2, dip = .055 * clamp(dr / 6, 0, 1) * Math.min(1, Math.abs(spin) * .5 + .15), zAt = r => lv - dip * Math.exp(-r / .045); W.gb.ready(); W.plug.position.set(0, 0, .026 + up); for (let i = 0; i < 30; i++) W.chain.at(i, 0, 0, lerp(.042, SINKB, i / 29) + up); W.chain.done();
          for (let j = 0; j <= W.nr; j++) { const r = .012 + (rO - .012) * Math.pow(j / W.nr, 1.5); for (let i = 0; i <= W.na; i++) { const a = i / W.na * TAU; W.P.setXYZ(j * (W.na + 1) + i, r * Math.cos(a), r * Math.sin(a), zAt(r)); } } W.P.needsUpdate = true; W.wG.computeVertexNormals();
          W.PP.forEach((e, i) => { const om = dr > 0 ? v / (e[0] * e[0] + .0004) : v / .04; e[1] += dir * dt * om; if (dr > 0) e[0] -= dt * .0011 / e[0]; if (e[0] < .02) e[0] = .20 + .04 * A.hash(i, Math.floor(s.ta * 9), 6); const r = Math.min(e[0], rO); W.pep.at(i, r * Math.cos(e[1]), r * Math.sin(e[1]), zAt(r) + .002, [1, 1 + clamp(om * r * 26, 0, 7), 1], W.qt.setFromAxisAngle(W.za, e[1]).clone()); }); W.pep.done(); }); };
    }, { radius: 1.0, focus: [0, 0, .1], frame: [[-.66, -.30, .05], [.66, .32, .28]], view: { theta: -PI / 2 + .04, phi: .80 } });
    G.draw(g, S, sc, {}); const hp = [0, 0, SINKB + PLUG(S)]; if (!held && S.plug < 1) G.handle(g, S, hp, 'plug', { r: 13 }); const seen = S.dr > 3; G.labels(g, S, [...[0, 1].map(i => ({ at: [(i ? 1 : -1) * SKX, -.27, .19], text: i ? 'southern half' : 'northern half', sub: !seen ? null : Q[i].word === 'none' ? 'no steady swirl' : 'swirls ' + Q[i].word, side: 'b', colour: i ? '#FFD9A0' : '#BFE3FF' })), held || S.plug >= 1 ? null : { at: hp, r: 13, text: 'pull both plugs', side: 't', colour: '#FFE2A0' }, nar || S.dr > 0 ? null : { at: [SKX + .10, -.12, .165], text: 'pepper on the water', side: 'r' }]);
    K0.header(g, S.dr <= 0 ? (Math.abs(p.stir) < .3 ? 'Two sinks that have stood still for a day' : 'Two sinks, both turning slowly from the same stir') : S.dr < 3 ? 'The plugs are out. Watch the pepper' : Q[0].word === 'none' ? 'Perfectly still water: Earth’s turning is far too weak to see here' : 'Both drain ' + Q[0].word + ', the way they were stirred', 'pepper on the water · ten times faster than life' + (S.dr < 3 ? '' : ' · in 10 s the Earth turns a sink by only ' + Q[0].q.degIn10s.toFixed(2) + '°'));
  }
  const PLUG = S => .10 * S.plug + Math.min(1.1, S.dr * .30);      // how far the bar with both plugs is lifted, m
  /* A young storm. Twelve streams of air start 330 km out, each aimed at the middle. The student lets them go: every one bends aside,
     misses the middle and goes round it. The cloud grows along with them. 1 unit = 240 km. */
  const STREAM = {}, streamNow = p => { const k = p.lat + p.hemi; return STREAM[k] || (STREAM[k] = M.streamIn((p.hemi === 'N' ? 1 : -1) * p.lat)); }, KM = 1 / 240, NS = 12, ND = 44;
  function drawStorm(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), sg = p.hemi === 'N' ? 1 : -1, held = A.held(S), St = streamNow(p), u0 = S.blow, side = sg > 0 ? 'right' : 'left', way = sg > 0 ? 'anticlockwise' : 'clockwise', nar = g.w < 640;
    const sc = G.scene(S, 'storm', K => { const T = K.T; K.sky({ elevation: 50, azimuth: 210, clouds: 0, haze: .5, r: 60 }); const sea = D3().sea(K, 36, 36, { at: [0, 0, 0], chop: .14, tile: 46, m: { color: '#1C5F86', opacity: .97 } }); K.plane(36, 36, 'matt', { at: [0, 0, -.02], m: { color: '#123F5C' }, cast: false });
      const cl = D3().cloud(K, { size: [3.6, 3.6, .42], at: [0, 0, .10], ns: .55, dens: 22, steps: 34, soft: .32, u: { rot: 0, sg: 1, gw: 0 }, shape: 'float r = length(p.xy), a = atan(p.y, p.x) * sg; float sp = cos(2.0 * (a + 3.1 * log(r + 0.08)) + rot); float arm = smoothstep(-0.25, 0.75, sp) * smoothstep(1.75, 0.6, r); float wall = smoothstep(0.42, 0.26, abs(r - 0.32) + 0.10) * 1.2; float eye = smoothstep(0.10, 0.20, r); float top = 1.0 - pow(p.z / sz.z / (0.45 + 0.55 * max(wall, arm * 0.7)), 2.0); return max(arm, wall) * eye * max(top, 0.0) * smoothstep(0.0, 1.0, gw) - (1.0 - gw) * 0.55;' });
      const dots = K.swarm(NS * ND, 1, 'gloss', { seg: 10, cast: false, m: { color: '#FFFFFF', emissive: '#C8DCF0', emissiveIntensity: .7 } }), head = K.swarm(NS, new T.ConeGeometry(.034, .10, 12).rotateX(PI / 2), 'gloss', { order: 8, m: { color: '#FFE2A0', emissive: '#7A5A20', emissiveIntensity: .5 } }), aim = K.swarm(16, new T.BoxGeometry(.050, .022, .006), 'gloss', { cast: false, m: { color: '#FF8A50', emissive: '#FF7A3A', emissiveIntensity: .8 } }), q0 = new T.Quaternion(), zv = new T.Vector3(0, 0, 1), dv = new T.Vector3();
      return s => { const q = s.p, W = streamNow(q), P = W.path, n = P.length - 1, u = s.blow, sg2 = q.hemi === 'N' ? 1 : -1; cl.u.rot = s.ta * .55; cl.u.sg = sg2; const gw = A.sm(.35, 1, u); cl.u.gw = gw; cl.visible = gw > .02; sea.step(s.ta); const at = f => { const x = clamp(f, 0, 1) * n, i = Math.min(n - 1, Math.floor(x)), e = x - i; return [lerp(P[i][0], P[i + 1][0], e) * KM, lerp(P[i][1], P[i + 1][1], e) * KM]; };
        for (let k = 0; k < NS; k++) { const a = -PI / 2 + k * TAU / NS, c = Math.cos(a), si = Math.sin(a), R = e => [e[0] * c - e[1] * si, e[0] * si + e[1] * c]; for (let j = 0; j < ND; j++) { const f = j / (ND - 1), e = R(at(Math.min(u, f))); dots.at(k * ND + j, e[0], e[1], .56, f <= u && u > 0 ? (k ? .011 : .020) : .0001); } const e = R(at(u)), e2 = R(at(Math.min(1, u + .02))), e3 = u > .97 ? R(at(.95)) : null; dv.set(e3 ? e[0] - e3[0] : e2[0] - e[0], e3 ? e[1] - e3[1] : e2[1] - e[1], 0).normalize(); q0.setFromUnitVectors(zv, dv); head.at(k, e[0], e[1], .57, Math.max(.001, (k ? 1 : 1.5) * A.sm(.16, .5, Math.hypot(e[0], e[1]))), q0.clone()); }
        dots.done(); head.done(); for (let j = 0; j < 16; j++) aim.at(j, 0, 0, .55, j ? 1 : .001); for (let j = 0; j < 16; j++) aim.at(j, 0, -(.08 + j * .08), .55, 1, q0.setFromAxisAngle(zv, PI / 2).clone()); aim.done(); }; }, { env: .8, radius: 3, frame: [[-1.35, -1.40, .3], [1.35, 1.40, .3]], view: { theta: -PI / 2 + .02, phi: 1.12 } });
    G.draw(g, S, sc, {}); const h0 = [0, -330 * KM, .56]; if (!held && u0 <= 0) G.handle(g, S, h0, 'blow', { r: 14 }); const pk = St.path[Math.round((St.path.length - 1) * Math.min(u0, .5))], done = u0 >= 1;
    G.labels(g, S, [held || u0 > 0 ? null : { at: h0, r: 14, text: 'let the air in', sub: nar ? null : 'twelve streams, all aimed at the middle', side: 'b', colour: '#FFE2A0' }, u0 > .3 ? { at: [pk[1] * KM, -pk[0] * KM, .56], text: 'bends to the ' + side, side: sg > 0 ? 'r' : 'l' } : null, done ? { at: [0, 0, .2], r: 34, text: 'the calm eye', side: sg > 0 ? 'l' : 'r' } : { at: [0, 0, .3], text: 'low pressure pulls air in', side: 't' }, u0 > .3 && !nar ? { at: [0, -.9, .55], text: 'where it was aimed', side: sg > 0 ? 'l' : 'r', colour: '#FF9A6A' } : null]);
    K0.header(g, held || u0 <= 0 ? 'A young storm: low pressure in the middle pulls air in from all sides' : !done ? 'Hour ' + f0(u0 * St.hours) + ': each stream is aimed at the middle' + (u0 > .35 ? ', and misses it' : '') : 'The storm turns ' + way + ': every stream was bent to the ' + side,
      '600 km across, at ' + f0(p.lat) + '° ' + (sg > 0 ? 'north' : 'south') + (u0 <= 0 || held ? '' : ' · in one day the Earth turns the ground here by ' + f0(S.storm) + '°') + ' · clouds drawn too tall');
  }

  /* ---------------- 4 · an ocean in a tray ----------------
     3 m of tray stand for the ocean's width; the ducks ride the solved currents. */
  const OX = 1.5, OY = 1.12;
  function duckGeo(T) { const A = A3(), G = []; const add = (g, c, d) => G.push(A.paint(T, g, c, d || c)); add(new T.SphereGeometry(.5, 10, 7).scale(1, .72, .58).translate(0, 0, .28), '#FFD21F', '#D99A08'); add(new T.SphereGeometry(.29, 9, 7).translate(.34, 0, .80), '#FFD21F', '#D99A08'); add(new T.ConeGeometry(.12, .26, 6).rotateZ(-PI / 2).translate(.70, 0, .76), '#F07A1A'); add(new T.ConeGeometry(.20, .40, 6).rotateZ(PI / 2).translate(-.52, 0, .42), '#FFD21F', '#D99A08'); return T.mergeGeometries(G); }
  function drawOcean(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, held = A.held(S), O = S.O;
    const sc = G.scene(S, 'ocean', K => {
      const T = K.T; K.lab({ w: 6.4, d: 6.4, top: 'wood', room: .55, at: [0, 0, -.10] }); K.box([2 * OX + .74, 2 * OY + .16, .09], 'wood', { at: [0, 0, -.055], bevel: .012, m: { color: '#6E4A30' } }); K.box([2 * OX + .66, 2 * OY, .01], 'matt', { at: [0, 0, -.008], bevel: 0, m: { color: '#0E3A5A' }, cast: false });
      const nx = 120, ny = 90, cv = document.createElement('canvas'); cv.width = nx; cv.height = ny; const cx = cv.getContext('2d'), tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.magFilter = T.LinearFilter; K.sc.trash.push(tx); const mp = K.mesh(new T.PlaneGeometry(2 * OX, 2 * OY), 'matt', { at: [0, 0, .002], m: { map: tx, color: '#FFFFFF', roughness: .8 }, cast: false }); const sea = D3().sea(K, 2 * OX, 2 * OY, { at: [0, 0, .028], chop: .28, m: { color: '#4FA7CC', opacity: .34 } });
      /* two pieces of land, like the two sides of a jigsaw */
      const landG = s => { const g2 = K.group(), n = 60, V = [], C = [], I = [], wd = .34, col = new T.Color(); for (let j = 0; j <= n; j++) { const v = j / n; const edge = .05 * Math.sin(v * 9 + s) + .028 * Math.sin(v * 23 + 2 * s) + .015 * Math.sin(v * 51); for (let i = 0; i <= 16; i++) { const u = i / 16, X = s * (OX + .33 - u * (.33 + .6 * edge)), sh = A.sm(1, .86, u), h = .05 * sh + .12 * A.sm(.75, .1, u) * A.fbm(u * 6 + s * 3, v * 14, 4, 3); V.push(X, (v - .5) * 2 * OY, h); const gr = A.fbm(u * 14 + s, v * 30, 3, 6), q = D3().mix3([122, 142, 74], [184, 160, 108], A.sm(.25, .7, gr + .35 * Math.sin(v * 5))); const c = u > .93 ? [222, 204, 158] : q; col.set(A.css(c)); C.push(col.r, col.g, col.b); if (i < 16 && j < n) { const a = j * 17 + i; if (s < 0) I.push(a, a + 1, a + 17, a + 1, a + 18, a + 17); else I.push(a, a + 17, a + 1, a + 1, a + 17, a + 18); } } } const G2 = new T.BufferGeometry(); G2.setAttribute('position', new T.Float32BufferAttribute(V, 3)); G2.setAttribute('color', new T.Float32BufferAttribute(C, 3)); G2.setIndex(I); G2.computeVertexNormals(); K.mesh(G2, 'matt', { in: g2, m: Object.assign({}, A.VC, { side: T.DoubleSide }) }); K.box([.05, 2 * OY, .055], 'wood', { in: g2, at: [s * (OX + .345), 0, .02], bevel: .004 }); return g2; }, land = [landG(-1), landG(1)];
      /* the key of the colours, printed on the tray's front edge */
      const ky = K.screen(1.02, .15, { at: [0, -OY - .22, -.04], rot: [.6, 0, 0], px: 1200, lit: false }); ky.paint('k', (x, W, H) => { x.fillStyle = '#F4F0E4'; x.fillRect(0, 0, W, H); for (let i = 0; i < 90; i++) { x.fillStyle = A.css(seaC(.003 * Math.pow(500, i / 89))); x.fillRect(W * (.03 + .94 * i / 90), H * .08, W * .94 / 90 + 1, H * .36); } x.fillStyle = '#1E2630'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * .36 + 'px ' + A.SANS; [[1, '1 cm a second'], [10, '10'], [100, '100']].forEach(([v, t]) => x.fillText(t, W * (.03 + .94 * Math.log(v / .3) / Math.log(500)), H * .73)); });
      const wake = K.swarm(NTR * TRL, .0085, 'gloss', { seg: 6, cast: false, m: { color: '#FFFFFF', emissive: '#FFFFFF', emissiveIntensity: .35 } });
      const nd = NDK, dk = K.swarm(nd, duckGeo(T), 'gloss', { m: Object.assign({}, A.VC, { roughness: .35, clearcoat: .5 }) }), qz = new T.Quaternion(), up = new T.Vector3(0, 0, 1), arr = [0, 1].map(i => K.arrow(i ? '#FFE9A8' : '#A9F0FF', .024)), arr2 = [0, 1].map(i => K.arrow(i ? '#FFE9A8' : '#A9F0FF', .024)), gb = A.globe(K, .17, { at: [1.60, -OY - .30, .13] }), foot = K.lathe([[0, 0], [.10, 0], [.10, .012], [.03, .03], [.018, .05], [.018, .10], [0, .10]], 'brass', { at: [1.60, -OY - .30, -.10] }), rodG = K.rod([1.60, -OY - .30, -.06], [1.60, -OY - .30, .34], .008, 'brass'), ships = [0, 1].map(() => { const h = K.group(); K.extrude([[-.15, -.030], [.10, -.030], [.17, 0], [.10, .030], [-.15, .030]], .042, 'gloss', { in: h, at: [0, 0, .008], m: { color: '#B23A2E' } }); K.box([.26, .062, .010], 'matt', { in: h, at: [-.018, 0, .054], bevel: .002, m: { color: '#E8E2D2' } }); K.box([.045, .056, .062], 'gloss', { in: h, at: [-.118, 0, .088], bevel: .004, m: { color: '#F6F4EC' } }); K.cyl(.010, .04, 'gloss', { in: h, at: [-.125, 0, .118], m: { color: '#2B3A4A' } }); const cs = ['#2F7FB8', '#E0A030', '#3E8E5A', '#C9523A', '#8A6BB0', '#4FA7B8']; for (let i = 0; i < 9; i++) K.box([.046, .024, .024], 'matt', { in: h, at: [-.062 + (i % 3) * .050, (Math.floor(i / 3) % 3 - 1) * .0, .072 + Math.floor(i / 3) * .025], bevel: .002, m: { color: cs[(i * 5) % 6] } }); return h; }), m1 = K.meter('FASTEST WATER', { at: [.98, -OY - .32, -.09], rot: [0, 0, -.08], w: .42, h: .24, tilt: .6 }), m2 = K.meter('TIME AT SEA', { at: [-.98, -OY - .32, -.09], rot: [0, 0, .08], w: .42, h: .24, tilt: .6 }); let ck = '';
      void foot; void rodG; return s => { const q = s.p, O2 = s.O; gb.ready(); if (q.turn) gb.rotation.z = s.ta * .9; if (ck !== O2.key) { ck = O2.key; const im = cx.createImageData(nx, ny), D = im.data; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const u = O2.uAt((i + .5) / nx * seaW(O2), (1 - (j + .5) / ny) * O2.H), c = seaC(Math.hypot(u[0], u[1])), o = (j * nx + i) * 4; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 255; } cx.putImageData(im, 0, 0); tx.needsUpdate = true; }
        [0, 1].forEach(i => { const on = i ? q.land === 'both' : q.land !== 'none', y = s.lift[i]; void on; land[i].position.set((i ? 1 : -1) * y * .55, 0, y * .75); land[i].visible = y < .98; });
        const wx = 1 + .20 * s.lift[0], W0 = seaW(O2); mp.scale.x = sea.scale.x = wx; const D = s.ducks; for (let i = 0; i < nd; i++) { const e = D[i]; if (!e || e[0] > W0) { dk.at(i, 0, 0, -5, .0001); continue; } qz.setFromAxisAngle(up, e[2]); const f = s.tip < 1 ? Math.max(0, s.tip * 1.6 - i / nd * .6) : 1; if (f <= 0) { dk.at(i, 0, 0, -5, .0001); continue; } dk.at(i, (e[0] / W0 - .5) * 2 * OX * wx, (e[1] / O2.H - .5) * 2 * OY, .022 + (1 - Math.min(1, f)) * .8, .026, qz); } dk.done(); { let k = 0; const Z = s.trail || []; for (let a = 0; a < Z.length; a++) for (let b = 0; b < NTR; b++) { const e = Z[a][b]; if (e[0] > W0) continue; wake.at(k++, (e[0] / W0 - .5) * 2 * OX * wx, (e[1] / O2.H - .5) * 2 * OY, .034, .45 + .55 * a / Z.length); } wake.done(k); }
        { const DP2 = DROPS[q.drop] || DROPS.two; ships.forEach((h, i) => { h.visible = i < DP2.length; if (!h.visible) return; const c = DP2[i], away = Math.min(1, Math.max(0, (s.sail || 0) - .4) / 3); h.position.set((c[0] - .5) * 2 * OX + .06, (c[1] - .5) * 2 * OY + (i ? .17 : -.13) * .9, .018 + .004 * Math.sin(s.ta * 1.6 + i)); h.rotation.set(.03 * Math.sin(s.ta * 1.3 + i), 0, i ? PI : 0); h.scale.setScalar(1 - away); if (away >= 1) h.visible = false; }); } const t = s.wind; [[arr, .10], [arr2, -.62]].forEach(([Q, x0]) => [0, 1].forEach(i => { const v = (i ? q.tauN : q.tauS) * (.6 + .4 * t), y = i ? .56 * OY : -.56 * OY; void t; const L = .17 * v * (s.lit ? 1 : 1); { const sg = i ? 1 : -1; Q[i].set([x0 + .26 - L * sg, y, .20], [x0 + .26 + L * sg, y, .20]); }; })); m1.show(A.held(s) ? '?' : (O2.fast < .1 ? f1 : f0)(O2.fast * 100), 'cm a second', '#FFE9A8'); m2.show(s.days < 1000 ? f0(s.days) : f1(s.days / 365), s.days < 1000 ? 'days' : 'years', WHITE); sea.step(s.ta); };
    }, { radius: 2.4, focus: [0, 0, 0], light: [-.6, -.5, .9], frame: [[-OX - .36, -OY - .42, -.05], [OX + .36, OY + .05, .20]], frameN: [[-OX - .30, -OY - .40, 0], [OX + .30, OY, .05]], view: { theta: -PI / 2 + .03, phi: nar ? 1.12 : .82 } });
    const DP = DROPS[p.drop] || DROPS.two, tipAt = DP.map(c => [(c[0] - .5) * 2 * OX, (c[1] - .5) * 2 * OY, .16]), F = fateOf(p), none = p.land === 'none', fin = roundDone(S) >= 1, SD = O.fast > .01 && !none ? M.sides(O) : { ratio: 1 }, yS = -.56 * OY, yN = .56 * OY, hN = -.36 + .17 * p.tauN, hS = -.36 - .17 * p.tauS;
    G.draw(g, S, sc, {}); if (!held) { if (!S.go) tipAt.forEach((q, i) => G.handle(g, S, q, 'tip' + i, { r: 13 })); G.handle(g, S, [hN, yN, .20], 'tauN'); G.handle(g, S, [hS, yS, .20], 'tauS'); if (!nar) [0, 1].forEach(i => { if (S.lift[i] < .5) G.handle(g, S, [(i ? 1 : -1) * (OX + .16), 0, .12], 'land' + i, { r: 11 }); }); }
    const at = [(O.at[0] / O.width - .5) * 2 * OX, (O.at[1] / O.H - .5) * 2 * OY, .04];
    G.labels(g, S, (S.go || held ? [] : tipAt.map((q, i) => ({ at: q, r: 13, text: i && nar ? 'and here' : 'tip the ducks in', side: DP[i][0] > .5 ? 'l' : 'r', colour: '#FFE2A0' }))).concat([(nar && S.go) || S.lift[0] > .3 ? null : { at: [hN, yN, .20], r: 12, text: 'northern wind', sub: windSay(p.tauN, true), side: nar ? 't' : 'l', colour: '#FFE9A8' }, (nar && S.go) || S.lift[0] > .3 ? null : { at: [hS, yS, .20], r: 12, text: 'southern wind', sub: windSay(p.tauS, false), side: nar ? 'r' : 'b', colour: '#A9F0FF' }, fin && !held && SD.ratio > 1.5 && S.lift[0] < .5 ? { at, text: 'fastest here', sub: f0(O.fast * 100) + ' cm a second', side: -.6 } : null, !nar && S.lift[0] < .5 && !held ? { at: [-OX - .16, .45, .13], text: 'land', sub: 'pull it out', side: 'l' } : null, nar ? null : { at: [1.60, -OY - .30, .31], text: p.turn ? 'this planet turns' : 'this planet stands still', side: 't' }]));
    const yr = S.days / 365.25, when = yr < 1 ? 'Day ' + f0(S.days) : 'Year ' + f0(Math.floor(yr));
    K0.header(g, held ? (none ? 'A still ocean without land, and two belts of wind' : 'A still ocean, and two belts of wind') : !S.go ? '2,600 bath ducks, ready to fall into the sea' : S.tip < 1 ? '2,600 ducks are in the sea. Where will they go?' : !fin ? when + ': follow the white wakes' : duckSay(F, p, SD),
      (none ? 'the whole way round, ' + (Math.round(O.L / 1e6) * 1000).toLocaleString('en-US') + ' km: off one side means back on the other' : 'an ocean ' + p.width.toLocaleString('en-US') + ' km wide' + (p.width === 6000 ? ', like the North Atlantic' : '')) + ' · one second here is ' + daysSay(daysPerSecond(S)) + (none ? '' : ' · ducks drawn giant'));
  }
  const seaW = O => O.p.land === 'none' ? O.L : O.width;            // how much sea the tray shows: from coast to coast, or the whole way round
  const daysSay = d => d < 45 ? f0(d) + ' days' : d < 545 ? f0(d / 30.4) + ' months' : f1(d / 365) + ' years';
  /* speed of the water as a colour: every step of ten counts the same, from 0.3 to 150 cm a second */
  const seaC = v => { const f = clamp(Math.log(Math.max(v, .003) / .003) / Math.log(500), 0, 1), m = D3().mix3; return f < .45 ? m([10, 44, 84], [24, 116, 160], f / .45) : f < .75 ? m([24, 116, 160], [70, 190, 180], (f - .45) / .3) : m([70, 190, 180], [246, 240, 176], (f - .75) / .25); };
  /* the finding, from the one rule (model: duckFate) that also gives the verdict */
  const duckSay = (F, p, SD) => F.key === 'stays' ? (F.centre ? 'The ducks fell on the still centre: the water goes round them' : 'With so little wind the ducks hardly move') : F.key === 'round' ? 'No land in the way: the ducks run on, right round the planet' : F.key === 'two' ? 'Two loops side by side, turning opposite ways' : F.key === 'shore' ? 'The ducks end on one shore' : F.partial ? 'The ducks ' + (F.groups[0].came ? 'of the south' : 'of the north') + ' go round in a loop, the others hardly move' : 'The ducks go round in one great loop, ' + (SD.ratio > 1.5 ? 'fastest along the western side' : 'as fast in the east as in the west');
  const windSay = (v, n) => Math.abs(v) < .05 ? 'none' : 'blows ' + ((v > 0) === n ? 'east' : 'west') + (Math.abs(v) > 1.4 ? ', strong' : Math.abs(v) < .6 ? ', weak' : '');

  /* ---------------- 5 · two waters and a gate ---------------- */
  const ARM = .345, grams = s => f1(s).replace('.0', '');          // m: the height of the balance's arm; salt with a decimal only where it has one
  const SPX = -.40, SPZ = .235, SPR = .094, BALX = n => n ? .17 : .535, BALY = n => n ? -.74 : .06;                       // the spoon lies across the rim of the jar until it is taken; the balance stands beside the tank, on a phone in front of it
  const GT = { w: .60, d: .12, h: .19, wl: .15, z: .06 };
  function drawGate(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, held = A.held(S), q = S.q, rL = M.rhoSW(q.SL, q.TL), rR = M.rhoSW(q.SR, q.TR);
    const sc = G.scene(S, nar ? 'gateN' : 'gate', K => {
      const T = K.T; K.lab({ w: 2.0, d: 1.7 }); K.box([GT.w + .06, GT.d + .05, .05], 'plastic', { at: [0, 0, .03], bevel: .006, m: { color: '#46586A' } }); const tk = K.tank(GT.w, GT.d, GT.h, { at: [0, 0, GT.z], base: '#C8D4DA' }); tk.fill(GT.wl, '#D6EEF6', .05);
      const nx = 120, nz = 32, lay = [-.35, -.12, .12, .35].map((y, i) => K.field(nx, nz, GT.w - .008, GT.wl - .006, { at: [0, y * GT.d, GT.z + GT.wl / 2 + .002], rot: UP, order: 3 - i * .1 })); const gate = K.group(); K.box([.006, GT.d - .006, GT.h - .005], 'plastic', { in: gate, at: [0, 0, GT.z + GT.h / 2], bevel: .001, m: { color: '#F0F3F5', roughness: .3 } }); K.box([.012, .06, .02], 'gloss', { in: gate, at: [0, 0, GT.z + GT.h + .008], bevel: .003, m: { color: '#2B3A4A' } });
      /* one litre of each on a balance */
      const st = K.group({ at: [BALX(nar), BALY(nar), 0] }); K.box([.17, .13, .018], 'castIron', { in: st, at: [0, 0, .009], bevel: .004 }); K.cyl(.008, .33, 'brass', { in: st, at: [0, 0, .014] }); const arm = K.group({ in: st, at: [0, 0, ARM] }); K.box([.30, .010, .014], 'brass', { in: arm, bevel: .002 }); K.sphere(.011, 'brass', { in: arm }); const pan = [-1, 1].map(s => { const h = K.group({ in: st }); [-1, 1].forEach(q => K.rod([0, 0, 0], [q * .058, 0, -.23], .0009, 'steel', { in: h })); K.lathe([[0, -.233], [.064, -.233], [.068, -.227], [.066, -.227], [.062, -.230], [0, -.230]], 'brass', { in: h }); const b = K.vessel([[0, .002], [.049, .002], [.052, .008], [.052, .118], [.018, .150], [.018, .176]], { in: h, at: [0, 0, -.230], t: .0018 }); b.fill(.124, '#C86A5A', .7); K.cyl(.0195, .014, 'plastic', { in: h, at: [0, 0, -.056], m: { color: '#2B3A4A' } }); h.b = b; h.s = s; return h; }); const cloth = (() => { const nu = 144, nv = 26, V = [], I = [], sq = (c, e) => Math.sign(c) * Math.pow(Math.abs(c), e); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = i / nu * TAU, cap = Math.min(1, j / 6), f = Math.max(0, (j - 6) / (nv - 6)), fold = 1 + .13 * f * (Math.sin(a * 13) * .6 + Math.sin(a * 7 + 1.3) * .5), R = Math.sin(cap * PI / 2); V.push(sq(Math.cos(a), .55) * (.190 + .030 * f) * R * fold, sq(Math.sin(a), .7) * (.072 + .035 * f) * R * fold, .372 - .020 * (1 - Math.cos(cap * PI / 2)) - .350 * f + .010 * Math.cos(a * 2) * cap * (1 - f)); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; I.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2); } const G2 = new T.BufferGeometry(); G2.setAttribute('position', new T.Float32BufferAttribute(V, 3)); G2.setIndex(I); G2.computeVertexNormals(); return K.mesh(G2, 'matt', { in: st, m: { color: '#7C8EA3', roughness: 1, side: T.DoubleSide } }); })();
      const m1 = K.meter('LEFT: ONE LITRE', nar ? { at: [-.21, -.52, 0], rot: [0, 0, .06], w: .22, h: .125 } : { at: [-.40, -.20, 0], rot: [0, 0, .22], w: .15, h: .085 }), m2 = K.meter('RIGHT: ONE LITRE', nar ? { at: [-.21, -.76, 0], rot: [0, 0, .06], w: .22, h: .125 } : { at: [.20, -.24, 0], rot: [0, 0, -.12], w: .15, h: .085 }), spoon = K.group({ at: [SPX, .06, 0] }), sp2 = K.group({ at: [SPX, .06, SPZ] }); K.rod([.012, 0, .004], [.10, 0, .05], .0035, 'steel', { in: sp2 }); { const b = K.sphere(.020, 'steel', { in: sp2 }); b.scale.set(1.2, 1, .45); } const heap = K.sphere(.016, 'matt', { in: sp2, at: [0, 0, .008], m: { color: '#FBFBF7' } }); heap.scale.set(1.1, .9, .7); K.jar(.040, .085, { in: spoon }).fill(.055, '#F4F4F0', .95); A.plate(K, .06, .022, [['SALT', .9, '#26303C']], { in: spoon, at: [0, -.0425, .045], rot: UP, bg: '#FFFFFF' }); let fk = -1;
      return s => { const D2 = s.G, q = s.q, cL = waterC(q.TL, q.SL, 0), cR = waterC(q.TR, q.SR, 1), f = Math.floor(s.ta * 15) + [q.SL, q.TL, q.SR, q.TR].join(); if (f !== fk) { fk = f; lay.forEach((L, li) => { const W = L.data; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const m = clamp(D2.mixAt((i + .5) / nx * GT.w, (j + .5) / nz * GT.wl), 0, 1), o = (j * nx + i) * 4; W[o] = lerp(cR[0], cL[0], m); W[o + 1] = lerp(cR[1], cL[1], m); W[o + 2] = lerp(cR[2], cL[2], m); W[o + 3] = 86 + 30 * m + li * 2; } L.done(); }); }
        sp2.position.set(s.spoon ? s.spoon[0] : SPX - .02, s.spoon ? s.spoon[1] : .06, s.spoon ? SPZ : SPR); sp2.rotation.y = s.spoon ? 0 : .10; gate.position.z = s.up * .14; gate.visible = s.up < .99; const a = M.rhoSW(q.SL, q.TL), b = M.rhoSW(q.SR, q.TR), hd = A.held(s) || !s.open; cloth.visible = hush(s); const tl = cloth.visible ? 0 : clamp((b - a) * .012, -.24, .24); arm.rotation.y = tl; pan.forEach(h => { h.position.set(h.s * .145 * Math.cos(tl), 0, ARM - h.s * .145 * Math.sin(tl)); }); [cL, cR].forEach((c, i) => { pan[i].b.liquid.material.color.set(A.css(c)); }); m1.show(cloth.visible ? '?' : gr(a), 'g', '#FFB9A8'); m2.show(cloth.visible ? '?' : gr(b), 'g', '#A9D6FF'); };
    }, { id: nar ? 'gateN' : 'gate', radius: .8, focus: [.08, nar ? -.2 : 0, .1], frame: nar ? [[-.40, -.86, 0], [.40, .06, .26]] : [[-.43, -.28, .04], [.735, .1, .37]], view: nar ? { theta: -PI / 2 + .02, phi: .60 } : { theta: -PI / 2 + .04, phi: .30 } });
    G.draw(g, S, sc, {}); if (!held) G.handle(g, S, S.spoon ? [S.spoon[0], S.spoon[1], SPZ] : [SPX - .02, .06, SPR + .01], 'spoon', { r: 11 }); if (S.up < .99 && !held) G.handle(g, S, [0, 0, GT.z + GT.h + .012 + S.up * .14], 'gate');
    const say = (T0, s) => f0(T0) + ' °C, ' + (s < .5 ? 'fresh' : grams(s) + ' g salt'); const go = S.up > .3, pt = s => [BALX(nar) + s * .145, BALY(nar), ARM + (s < 0 ? -1 : 1) * .145 * Math.sin(clamp((rL - rR) * .012, -.24, .24)) - .01]; G.labels(g, S, [{ at: go ? pt(-1) : [-.17, 0, GT.z + GT.wl - .02], text: (nar && go ? '' : 'left: ') + say(p.TL, p.SL), side: 't', colour: '#FFB9A8' }, { at: go ? pt(1) : [.17, 0, GT.z + GT.wl - .02], text: (nar && go ? '' : 'right: ') + say(q.TR, q.SR), side: 't', colour: '#A9D6FF' }, held ? null : S.up < .3 ? { at: [0, 0, GT.z + GT.h + .012], r: 12, text: 'pull the gate up', side: 't', colour: '#FFE2A0' } : !nar && S.ta > 3 && Math.abs(rL - rR) > .15 && !held ? { at: [clamp(M.gateFronts(S.G).floor, .05, .55) - GT.w / 2, 0, GT.z + .004], text: 'the heavier water', side: 'b' } : null, hush(S) && !nar ? { at: [BALX(nar), BALY(nar) - .1, .34], text: 'under the cloth: a litre of each', side: 't' } : null, held || nar && !S.spoon ? null : { at: S.spoon ? [S.spoon[0], S.spoon[1], SPZ] : [SPX - .02, .06, SPR + .01], r: 11, text: S.spoon ? (Math.abs(S.spoon[0]) < GT.w / 2 ? 'into the ' + (S.spoon[0] < 0 ? 'left' : 'right') + ' water' : 'over the tank, then let go') : 'a spoon of salt', sub: S.spoon || nar ? null : '5 g for each kg', side: 'l', colour: '#FFE2A0' }]);
    const dn = Math.abs(rL - rR) < .15 ? null : rL > rR, nm = l => (l ? (p.TL > q.TR + 2 ? 'warm' : p.TL < q.TR - 2 ? 'cold' : 'left') : (q.TR > p.TL + 2 ? 'warm' : q.TR < p.TL - 2 ? 'cold' : 'right')) + ((l ? p.SL - q.SR : q.SR - p.SL) > 2 ? ', salty' : (l ? q.SR - p.SL : p.SL - q.SR) > 2 ? ', fresher' : '');
    K0.header(g, !S.open ? 'Two waters, one gate' : dn == null ? 'Neither dives: a litre of each weighs almost the same' : S.gt < 1.5 ? 'The gate is up' : 'The ' + nm(dn) + ' water slides underneath: its litre is ' + f1(Math.abs(Math.round(rL * 10) - Math.round(rR * 10)) / 10) + ' g heavier', 'salt in grams for each kilogram of water · the sea has about 35' + (S.open ? ' · ' + f0(S.gt) + ' s since the gate opened, slowed three times' : ''));
  }
  const hush = S => { const A = A3(), a = A ? A.asked(S) : 'off'; return !!A && (A.held(S) || (S.up < .5 && (stepAsks(S) || ['run', 'again'].indexOf(a) >= 0))); };          // the weights stay covered until the gate is up
  const waterC = (T0, s, b) => { const c = b ? [70, 140, 214] : [226, 74, 60]; void T0; void s; return c; };

  /* ---------------- 6 · the planet moves its heat ---------------- */
  /* Two glass pipes run from the equator to both poles, one for the air, one for the sea, each through a tap. The orange loads in them are
     heat: as many as the model carries across 35°. What the student carries by hand goes over the front of the globe. */
  const TAPX = 1.64, TAPY = -.12, TAPZ = .17, TAPH = .70, LONC = -118;                   // the wheel sits on its valve at 0 % and rises as it opens
  const LOAD = 3, LOADS = 12, loadAt = la => A3().onGlobe(la, LONC, 1.17);
  function drawHeat(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, held = A.held(S), E = S.E, byHand = p.plan === 'hand';
    const sc = G.scene(S, 'heat', K => {
      const T = K.T; K.space(); const spin = K.group(), gl = A.globe(K, 1, { in: spin }), cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const cx = cv.getContext('2d'), tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; K.sc.trash.push(tx); K.mesh(new T.SphereGeometry(1.006, 96, 64).rotateX(PI / 2), new T.MeshPhysicalMaterial({ map: tx, transparent: true, roughness: .6, depthWrite: false }), { in: spin, order: 2, cast: false }); const N1 = new Float32Array(512 * 256); for (let j = 0; j < 256; j++) for (let i = 0; i < 512; i++) { const a = i / 512 * TAU; N1[j * 512 + i] = A.fbm(Math.cos(a) * 5 + 20, Math.sin(a) * 5 + 20 + j / 14, 4, 6); }
      const nb = 160, sw = ['#FF8A3A', '#FF5C86'].map((c, i) => K.swarm(nb, .036, 'gloss', { seg: 12, cast: false, m: { color: c, emissive: i ? '#B01448' : '#C8480C', emissiveIntensity: .75 } })), mine2 = K.swarm(40, .046, 'gloss', { seg: 14, cast: false, m: { color: '#FFD36B', emissive: '#B87A10', emissiveIntensity: .6 } });
      const V3 = q => new T.Vector3(q[0], q[1], q[2]), paths = [-1, 1].map(s => [1, -1].map(h => new T.CatmullRomCurve3([[s * .93, -.30, 0], [s * 1.22, TAPY - .06, 0], [s * TAPX, TAPY, 0], [s * 1.60, TAPY, h * .30], [s * 1.36, TAPY, h * .74], [s * .92, TAPY, h * 1.00], [s * .50, -.22, h * .86]].map(V3), false, 'centripetal')));
      const wheel = [-1, 1].map((s, i) => { paths[i].forEach(c => K.tube(c.getSpacedPoints(40).map(v => [v.x, v.y, v.z]), .054, 'glass', { m: { opacity: .22, color: i ? '#FFD0DC' : '#FFE2CC' }, order: 6 })); [[s * .95, -.29, 0], [s * .53, -.21, .87], [s * .53, -.21, -.87]].forEach(q => K.sphere(.072, 'brass', { at: q }));
        K.sphere(.115, 'brass', { at: [s * TAPX, TAPY, 0] }); K.cyl(.070, .12, 'brass', { at: [s * TAPX, TAPY, .05] }); K.cyl(.020, TAPZ + TAPH + .04, 'chrome', { at: [s * TAPX, TAPY, .05] }); const w = K.group({ at: [s * TAPX, TAPY, TAPZ] }); K.mesh(new T.TorusGeometry(.16, .024, 14, 48), 'gloss', { in: w, m: { color: s < 0 ? '#E0662A' : '#C93A62' } }); [0, 1, 2].forEach(k => { const a = k / 3 * TAU; K.rod([0, 0, 0], [.16 * Math.cos(a), .16 * Math.sin(a), 0], .013, 'steel', { in: w }); }); K.sphere(.036, 'steel', { in: w }); A.plate(K, .34, .12, [[s < 0 ? 'AIR' : 'SEA', .95, '#FFFFFF']], { at: [s * (TAPX + .12), TAPY - .12, -.20], rot: UP, bg: s < 0 ? '#A8441A' : '#8E2346' }); return w; });
      const mark = [-1, 1].map(s => K.mesh(new T.TorusGeometry(.075, .015, 12, 40), 'gloss', { at: [s * TAPX, TAPY, 0], m: { color: '#7CF0B0', emissive: '#1F8A58', emissiveIntensity: .8 }, cast: false }));          // green rings: where the plan wants the wheels
      const th = [5, 35, 65].map(la => { const c = A.onGlobe(la, -90 + 26, 1.0), t = K.group({ at: [c[0], c[1], c[2]] }); t.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), V3(c).normalize()); K.cyl(.026, .30, 'glass', { in: t, m: { opacity: .35 }, seg: 16 }); K.sphere(.034, 'gloss', { in: t, at: [0, 0, .02], m: { color: '#E0303A' } }); const b = K.mesh(new T.CylinderGeometry(.014, .014, 1, 10).rotateX(PI / 2).translate(0, 0, .5), 'gloss', { in: t, m: { color: '#E0303A', emissive: '#900', emissiveIntensity: .4 }, at: [0, 0, .02] }); return b; }); const JB = A.jobs(); let first = 1, ck = '';
      return s => { const q = s.p, e = s.E; gl.ready(); spin.rotation.z = s.rot; const k = e.T.map(v => Math.round(v)).join() + e.iceN.toFixed(0) + e.iceS.toFixed(0); if (ck !== k) { ck = k; JB.add('t', () => { const im = cx.createImageData(512, 256), D = im.data; for (let j = 0; j < 256; j++) { const lat = 90 - (j + .5) / 256 * 180, t = s.tLat(lat), c = A.tcol(t); for (let i = 0; i < 512; i++) { const n = N1[j * 512 + i], o = (j * 512 + i) * 4, ice = lat > 0 ? e.iceN < 89.5 && lat > e.iceN + (n - .5) * 12 : e.iceS > -89.5 && lat < e.iceS + (n - .5) * 12; if (ice) { const w = 226 + 28 * n; D[o] = w * .96; D[o + 1] = w * .99; D[o + 2] = w; D[o + 3] = 250; } else { D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 138 + 60 * clamp((t - 28) / 20, 0, 1); } } } cx.putImageData(im, 0, 0); tx.needsUpdate = true; }); } first || (window.__FX && window.__FX.pin) ? JB.all() : JB.run(4); first = 0;
        [s.peak.air, s.peak.sea].forEach((F, i) => { let m = 0; const n = Math.min(40, Math.round(F * 3)); paths[i].forEach((c, h) => { for (let b = 0; b < n; b++) { const u = ((b / n + s.ta * .085) % 1 + 1) % 1, v = c.getPointAt(u); sw[i].at(m++, v.x, v.y, v.z, Math.min(1, u * 14, (1 - u) * 14)); } }); sw[i].done(m); });
        { const n = Math.round(q.hand / 2 * 1.34); let m = 0; if (n > 0) for (let h = -1; h <= 1; h += 2) for (let b = 0; b < n; b++) { const u = ((b / n + s.ta * .10) % 1 + 1) % 1, c = A.onGlobe(h * lerp(6, 62, u), LONC, 1.06 + .10 * Math.sin(u * PI)); mine2.at(m++, c[0], c[1], c[2], Math.min(1, u * 10, (1 - u) * 10)); } mine2.done(m); }
        planOf(q).forEach((v, i) => { mark[i].position.z = TAPZ + TAPH * v / 3; mark[i].visible = Math.abs(v - (i ? q.sea : q.air)) > .1; }); [q.air, q.sea].forEach((v, i) => { wheel[i].rotation.z = -v * 4; wheel[i].position.z = TAPZ + TAPH * v / 3; }); [e.tEq, e.t35, e.t65].forEach((t, i) => th[i].scale.set(1, 1, clamp((t + 40) / 100, .05, 1) * .27)); };
    }, { env: .55, key: 3.2, rim: .4, light: [-.5, -1, .45], radius: 1.7, frame: [[-2.0, -.9, -1.10], [2.0, .3, 1.12]], view: { theta: -PI / 2, phi: .14 } });
    G.draw(g, S, sc, { bg: '#05070E' }); const L0 = loadAt(S.ld == null ? 6 : S.ld); if (!held) { [['air', -1], ['sea', 1]].forEach(([k, s]) => G.handle(g, S, [s * TAPX, TAPY, TAPZ + TAPH * p[k] / 3], k)); if (byHand && (p.hand < p.handTo || S.drag)) G.handle(g, S, L0, 'load', { r: 14 }); }
    const pt = la => A.onGlobe(la, -90 + 26, 1.30), t = v => neg(f0(v)) + ' °C', plan = planOf(p), todo = [p.air, p.sea].map((v, i) => Math.abs(plan[i] - v) > .1), k0 = todo[0] ? 0 : 1;
    G.labels(g, S, [[5, 'near the equator', E.tEq], [35, '35° north', E.t35], [65, '65° north', E.t65]].map(([la, n, v]) => ({ at: pt(la), text: (nar ? ['equator', '35°', '65°'][[5, 35, 65].indexOf(la)] : n) + ': ' + t(v), side: la === 5 ? 'b' : 'r' })).concat([
      { at: [-TAPX, TAPY, nar ? -.27 : TAPZ + TAPH * p.air / 3], r: nar ? 0 : 16, text: (nar ? '' : 'air tap ') + f0(p.air * 100) + ' % open', sub: nar ? null : 'lets ' + f1(S.peak.air) + ' loads through', side: nar ? 'b' : 't', colour: '#FFC09A' }, { at: [TAPX, TAPY, nar ? -.27 : TAPZ + TAPH * p.sea / 3], r: nar ? 0 : 16, text: (nar ? '' : 'sea tap ') + f0(p.sea * 100) + ' % open', sub: nar ? null : 'lets ' + f1(S.peak.sea) + ' loads through', side: nar ? 'b' : 't', colour: '#FFAEC2' },
      !held && byHand && p.hand < p.handTo ? { at: L0, r: 14, text: p.hand ? f0(p.hand) + ' of ' + f0(p.handTo) + ' loads' : 'carry heat to the pole', side: 'l', colour: '#FFE2A0' } : null,
      todo.some(Boolean) && !nar ? { at: [(k0 ? 1 : -1) * TAPX, TAPY, TAPZ + TAPH * plan[k0] / 3], text: 'your plan: ' + f0(plan[k0] * 100) + ' %', side: k0 ? 'r' : 'l', colour: GOOD } : null, E.iceN < 88 && !nar ? { at: A.onGlobe(Math.min(86, E.iceN + 5), -128, 1.01), text: 'ice down to ' + f0(E.iceN) + '°', side: 'l' } : null]));
    const now = 'equator ' + t(E.tEq) + ', 65° north ' + t(E.t65);
    K0.header(g, held ? (byHand ? 'The Earth today, and two taps that somebody has shut' : 'The Earth today, and two taps you can turn') : !S.moved ? (byHand ? 'Both taps are shut. Carry the heat yourself' : 'The Earth today, both taps as they are') : byHand && p.hand < p.handTo ? 'You carry ' + f0(p.hand) + ' of ' + f0(p.handTo) + ' loads. The years wait for the rest' : S.yr < .5 ? 'Something has changed. Now the years pass' : 'Year ' + f0(S.yr) + ': ' + now + (E.iceN < 88 ? ', ice down to ' + f0(E.iceN) + '°' : ', no ice left'), p.hand > 0 ? 'one load is a million billion watts of heat · you carry ' + f0(p.hand) + ', half to each pole' : 'orange and pink loads are heat, on its way from the equator to both poles · one load is a million billion watts');
  }

  /* ============================================================
     GRAPHS
     ============================================================ */
  function waiting(g, words) { const c = g.ctx; c.clearRect(0, 0, g.w, g.h); c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#A9B6D3'; c.font = '500 13px "IBM Plex Sans",sans-serif'; c.fillText(words || 'This graph appears with your result.', g.w / 2, g.h / 2, g.w - 20); c.restore(); }
  const late = S => { const A = A3(), a = A ? A.asked(S) : 'off'; return a === 'ask' || a === 'run' || (A && A.stepped(S)); };
  const LATS = []; for (let l = -88; l <= 88; l += 2) LATS.push(l);
  function plot1(S, g) {
    const p = S.p, K = kit();
    if (p.setup === 'convection') { const H = S.hist, tm = Math.max(60, H[H.length - 1][0] * 1.05), ym = Math.max(4, ...H.map(q => q[1])) * 1.15, Kk = K.plotKey(g, [{ c: '#7CC8FF', label: 'speed of the water along the floor' }]), P = g.Plot({ xmin: 0, xmax: tm, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'seconds since the burner was lit', ylabel: 'mm a second', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => P.line(H, '#7CC8FF', 2.4)); Kk.draw(P); return; }
    if (p.setup === 'cells') { const C = S.C, Kk = K.plotKey(g, [{ c: '#FFE08A', label: 'wind from the west' }, { c: '#8FE0F5', label: 'wind from the east' }]); if (late(S) && S.set < 1) { waiting(g); return; } const W = LATS.map(l => [l, C.wind(l).east]), ym = Math.max(6, ...W.map(q => Math.abs(q[1]))) * 1.15, P = g.Plot({ xmin: -90, xmax: 90, ymin: -ym, ymax: ym, pad: { t: Kk.t }, xlabel: 'south pole  ←  latitude, degrees  →  north pole', ylabel: 'wind at the ground, m/s', xticks: [-60, -30, 0, 30, 60], xfmt: v => neg(f0(v)), yfmt: v => f0(Math.abs(v)) }).frame(); P.clip(() => { P.hline(0, 'rgba(201,212,234,.5)', [3, 3]); W.forEach(q => P.bar(q[0], q[1], 1.7, 0, q[1] > 0 ? '#FFE08A' : '#8FE0F5')); }); Kk.draw(P); return; }
    if (p.setup === 'coriolis') { const Kk = K.plotKey(g, [{ c: '#FF9A6A', label: 'how far the ball misses, for each turn of the disc' }, { c: '#FFFFFF', dot: true, label: 'your throw' }]); if (late(S)) { waiting(g); return; } if (p.size !== 'playground') { plotBig(S, g); return; } const c = [], ym = 6; for (let r = -15; r <= 15; r += 0.5) { const b = M.throwBall(Object.assign({}, p, { rpm: r })); c.push([r, b.miss]); } const P = g.Plot({ xmin: -15, xmax: 15, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'clockwise  ←  turns a minute  →  anticlockwise', ylabel: 'miss, metres', xfmt: v => f0(Math.abs(v)), yfmt: f0 }).frame(); P.clip(() => { P.line(c, '#FF9A6A', 2.6); if (S.thrown) P.dot(p.rpm, S.B.miss, 6, '#FFFFFF', '#0B0F18'); }); Kk.draw(P); return; }
    if (p.setup === 'currents') { if (late(S)) { waiting(g); return; } const O = S.O, y = 0.5 * O.H, pt = [], Kk = K.plotKey(g, [{ c: '#6FD0F0', label: 'speed of the water, halfway up the ocean' }]); for (let i = 0; i <= 160; i++) { const x = Math.pow(i / 160, 2) * O.width, u = O.uAt(clamp(x, 100, O.width - 100), y); pt.push([x / 1000, Math.hypot(u[0], u[1]) * 100]); } const ym = Math.max(5, ...pt.map(q => q[1])) * 1.12, P = g.Plot({ xmin: 0, xmax: O.width / 1000, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'km from the western shore', ylabel: 'cm a second', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => P.line(pt, '#6FD0F0', 2.6)); Kk.draw(P); return; }
    if (p.setup === 'density') { const q = S.q, Kk = K.plotKey(g, [{ c: '#FF8A78', label: 'left water' }, { c: '#7CB8F5', label: 'right water' }]), a = M.rhoSW(q.SL, q.TL), b = M.rhoSW(q.SR, q.TR); if (late(S)) { waiting(g); return; } const lo = Math.min(995, a - 3, b - 3), hi = Math.max(1005, a + 3, b + 3), P = g.Plot({ xmin: .4, xmax: 2.6, ymin: lo, ymax: hi, pad: { t: Kk.t }, xlabel: 'one litre of each', ylabel: 'grams', xticks: [1, 2], xfmt: v => v < 1.5 ? 'left' : 'right', yfmt: f0 }).frame(); P.clip(() => { P.bar(1, a, .32, lo, '#FF8A78'); P.bar(2, b, .32, lo, '#7CB8F5'); P.tag(1, a, gr(a) + ' g', '#FFD2CA', 'left', -8); P.tag(2, b, gr(b) + ' g', '#CFE4FF', 'left', -8); }); Kk.draw(P); return; }
    const H = S.hist, tm = Math.max(20, H[H.length - 1][0] * 1.05), a = H.flatMap(q => [q[1], q[2], q[3]]), lo = Math.min(-20, ...a) - 4, hi = Math.max(35, ...a) + 4, Kk = K.plotKey(g, [{ c: '#FF7A4A', label: 'near the equator' }, { c: '#F2D06B', label: '35° north' }, { c: '#7CC8FF', label: '65° north' }]), P = g.Plot({ xmin: 0, xmax: tm, ymin: lo, ymax: hi, pad: { t: Kk.t }, xlabel: 'years since you moved a tap', ylabel: 'average temperature, °C', xfmt: f0, yfmt: v => neg(f0(v)) }).frame(); P.clip(() => { P.hline(0, 'rgba(201,212,234,.35)', [3, 3]); ['#FF7A4A', '#F2D06B', '#7CC8FF'].forEach((c, i) => P.line(H.map(q => [q[0], q[i + 1]]), c, 2.4)); }); Kk.draw(P);
  }
  /* sink: how far your stir and the Earth turn the water in ten seconds; storm: how far the ground turns in a day, at every latitude */
  function plotBig(S, g) {
    const p = S.p, K = kit(); if (p.size === 'sink') { const w = Math.abs(p.stir) / 250 * 180 / PI, e = S.sink.q.degIn10s / 10, top = Math.max(1, w * 10) * 1.15, Kk = K.plotKey(g, [{ c: '#FFB27A', label: 'your stir' }, { c: '#7CC8FF', label: 'the turning Earth' }]), P = g.Plot({ xmin: 0, xmax: 10, ymin: -top * .04, ymax: top, pad: { t: Kk.t }, xlabel: 'seconds', ylabel: 'water turned, degrees', xfmt: f0, yfmt: v => v < 0 ? '' : String(Math.round(v * 10) / 10) }).frame(); P.clip(() => { P.line([[0, 0], [10, w * 10]], '#FFB27A', 2.6); P.line([[0, 0], [10, e * 10]], '#7CC8FF', 2.6); }); Kk.draw(P); return; }
    const Kk = K.plotKey(g, [{ c: '#7CC8FF', label: 'the ground turns in one day' }, { c: '#FFFFFF', dot: true, label: 'your storm' }]), L = []; for (let a = 0; a <= 90; a += 2) L.push([a, 360 * Math.sin(a * PI / 180)]); const P = g.Plot({ xmin: 0, xmax: 90, ymin: 0, ymax: 380, pad: { t: Kk.t }, xlabel: 'latitude: 0 equator, 90 pole', ylabel: 'degrees in a day', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.line(L, '#7CC8FF', 2.6); P.dot(p.lat, S.storm, 5, '#FFFFFF', '#1A2436'); }); Kk.draw(P);
  }
  const BND = []; function plot2(S, g) {
    const p = S.p, K = kit(); if (late(S)) { waiting(g); return; }
    if (p.setup === 'convection') { const C = S.K, Kk = K.plotKey(g, [{ c: '#FFB27A', label: 'warmth 1 cm above the floor' }, { c: '#7CC8FF', label: 'warmth 1 cm below the surface' }]), r = z => { const o = []; for (let i = 1; i < 60; i++) o.push([i, C.tAt(i / 100, z)]); return o; }, a = r(.01), b = r(.19), y = a.concat(b).map(q => q[1]), lo = Math.floor(Math.min(...y)) - 1, hi = Math.ceil(Math.max(...y)) + 1, P = g.Plot({ xmin: 0, xmax: 60, ymin: lo, ymax: hi, pad: { t: Kk.t }, xlabel: 'cm along the tank', ylabel: '°C', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.line(a, '#FFB27A', 2.4); P.line(b, '#7CC8FF', 2.4); P.vline(burnX(p) * 100, 'rgba(255,178,122,.5)', [3, 3]); }); Kk.draw(P); return; }
    if (p.setup === 'cells') { const key = p.dT; if (BND.k !== key) { BND.k = key; BND.v = []; for (let i = 0; i <= 60; i++) { const h = DAYH(i / 60); BND.v.push([Math.log10(h), M.cells({ day: h, dT: p.dT, sunLat: 0 }).n]); } } const Kk = K.plotKey(g, [{ c: '#B9A6FF', label: 'loops from the equator to a pole' }, { c: '#FFFFFF', dot: true, label: 'your planet' }]), P = g.Plot({ xmin: Math.log10(6), xmax: Math.log10(4800), ymin: 0, ymax: 8, pad: { t: Kk.t }, xlabel: 'how long one day lasts', ylabel: 'loops', xticks: [12, 24, 120, 1200].map(Math.log10), xfmt: v => { const h = Math.round(Math.pow(10, v)); return h < 48 ? h + ' h' : h / 24 + ' days'; }, yfmt: f0 }).frame(); P.clip(() => { P.line(BND.v, '#B9A6FF', 2.6); P.dot(Math.log10(S.dayE), S.C.n, 6, '#FFFFFF', '#0B0F18'); }); Kk.draw(P); return; }
    if (p.setup === 'coriolis') { const Kk = K.plotKey(g, [{ c: '#A9C6FF', label: 'degrees the ground turns while you watch' }], 'each step is ten times more'), rows = [['sink, 10 s', 0.04 * Math.sin(42 * PI / 180)], ['ball game, 1 min', .16], ['storm, 1 day', Math.max(1, S.storm)]], P = g.Plot({ xmin: .4, xmax: 3.6, ymin: -3, ymax: 3, pad: { t: Kk.t }, xlabel: 'things on the turning Earth', ylabel: 'degrees', xticks: [1, 2, 3], xfmt: v => rows[Math.round(v) - 1] ? rows[Math.round(v) - 1][0] : '', yticks: [-2, -1, 0, 1, 2], yfmt: v => String(Math.pow(10, v)) }).frame(); P.clip(() => rows.forEach((r, i) => { P.bar(i + 1, Math.log10(r[1]), .3, -3, '#A9C6FF'); P.tag(i + 1, Math.log10(r[1]), r[1] < 1 ? r[1].toFixed(2) + '°' : f0(r[1]) + '°', '#DCE7FF', 'left', -8); })); Kk.draw(P); return; }
    if (p.setup === 'currents') { const O = S.O, Kk = K.plotKey(g, [{ c: '#FFE08A', label: 'push of the wind, east or west' }]), pt = []; for (let i = 0; i <= 60; i++) pt.push([i / 60 * 100, O.wind(i / 60 * O.H) * 10]); const P = g.Plot({ xmin: 0, xmax: 100, ymin: -2.2, ymax: 2.2, pad: { t: Kk.t }, xlabel: 'south edge  →  north edge of the ocean', ylabel: 'west  ←  push  →  east', xticks: [0, 50, 100], xfmt: v => v === 0 ? 'S' : v === 100 ? 'N' : 'middle', yfmt: v => neg(f0(v)) }).frame(); P.clip(() => { P.hline(0, 'rgba(201,212,234,.5)', [3, 3]); P.line(pt, '#FFE08A', 2.6); }); Kk.draw(P); return; }
    if (p.setup === 'density') { const q = S.q, Kk = K.plotKey(g, [{ c: '#F4F7FB', label: 'fresh water' }, { c: '#7CF0B0', label: 'with 35 g of salt' }]), ln = s => { const o = []; for (let t = 0; t <= 40; t += 1) o.push([t, M.rhoSW(s, t)]); return o; }, P = g.Plot({ xmin: -2, xmax: 40, ymin: 990, ymax: 1034, pad: { t: Kk.t }, xlabel: 'temperature, °C', ylabel: 'grams in one litre', xfmt: v => neg(f0(v)), yfmt: f0 }).frame(); P.clip(() => { P.line(ln(0), '#F4F7FB', 2.2); P.line(ln(35), '#7CF0B0', 2.2); [[q.SL, q.TL, '#FF6A58', 'left'], [q.SR, q.TR, '#5CA8F5', 'right']].forEach(r => { const y = M.rhoSW(r[0], r[1]); P.dot(r[1], y, 6, r[2], '#FFFFFF'); P.tag(r[1], y, r[3], '#FFFFFF', r[1] > 25 ? 'right' : 'left', -10); }); }); Kk.draw(P); return; }
    const E = S.E, Kk = K.plotKey(g, [{ c: '#FFD36B', label: 'sunshine taken in' }, { c: '#FF7A6A', label: 'heat sent to space' }]), a = LATS.map(l => [l, E.sunIn(l)]), b = LATS.map(l => [l, E.out(l)]), P = g.Plot({ xmin: -90, xmax: 90, ymin: 0, ymax: 360, pad: { t: Kk.t }, xlabel: 'latitude, degrees', ylabel: 'watts on each m²', xticks: [-60, -30, 0, 30, 60], xfmt: v => neg(f0(v)), yfmt: f0 }).frame(); P.clip(() => { P.line(a, '#FFD36B', 2.6); P.line(b, '#FF7A6A', 2.6); }); Kk.draw(P);
  }

  /* ============================================================
     READOUTS AND WORDS
     ============================================================ */
  function readouts(S) {
    const p = S.p, held = A3() && window.__R ? A3().held(S) : false, q = (label, value, unit, hint, flag) => held ? { label, value: '?', unit: '', hint: '' } : { label, value, unit, hint, flag };
    if (p.setup === 'convection') { const W = S.cubes; return [{ label: 'Time in the tank', value: f0(S.K.t), unit: 's', hint: RATE + ' times faster than life' }, q('Water along the floor', f1((S.floorV || 0) * 1000), 'mm a second', S.creep && dyeKey(S) !== 'up' ? creepSay(S) : '', 'accent'), q('Warmest and coldest', f1(S.hi) + ' and ' + f1(S.lo), '°C'), q('Cold cube is heavier by', neg((W.cold - W.hot).toFixed(3)), 'g', 'of about 125 g'), q('Loops', S.lit ? String(S.loops) : '—', '')]; }
    if (p.setup === 'cells') { const C = S.C, sf = C.wind(38), hw = C.wind(21), way = w => Math.hypot(w.east, w.north) < .3 ? 'calm' : 'from the ' + (Math.abs(w.north) > .35 * Math.abs(w.east) ? (w.north > 0 ? 'south' : 'north') : '') + (w.east > 0 ? 'west' : 'east'); return [{ label: 'One day lasts', value: S.dayE < 48 ? f1(S.dayE) : f1(S.dayE / 24), unit: S.dayE < 48 ? 'hours' : 'days' }, q('Loops, equator to pole', String(C.n), '', '', 'accent'), C.n && !stepAsks(S) ? q('First loop ends at', f0(C.reach), '° north', C.n === 1 ? 'at the pole' : 'sinking air: dry') : q('First loop ends at', '—', '', C.n ? '' : 'there is no loop'), q('Wind at 21° north', f1(Math.hypot(hw.east, hw.north)), 'm/s', way(hw)), p.goal === 'sun' ? q('Rain belt at', C.n ? f0(Math.abs(C.middle)) : '—', C.n ? '°' + (Math.abs(C.middle) < .5 ? ', the equator' : C.middle > 0 ? ' north' : ' south') : '') : q('Wind at 38° north', f1(Math.hypot(sf.east, sf.north)), 'm/s', way(sf))]; }
    if (p.setup === 'coriolis') { const B = S.B, dn = S.thrown && S.fly >= 1; if (p.size === 'sink') return [{ label: 'You stirred', value: neg(f1(Math.abs(p.stir))), unit: 'mm/s', hint: p.stir > 0 ? 'anticlockwise' : p.stir < 0 ? 'clockwise' : 'not at all' }, q('Both drain', S.dr > 3 ? (S.sink.word === 'none' ? 'either way' : S.sink.word) : '—', '', S.dr > 0 ? '' : 'pull the plugs', 'accent'), q('Earth’s own turning', Math.abs(S.sink.q.earthSpeed).toFixed(3), 'mm/s', 'at the rim of the sink'), q('Your stir is stronger by', isFinite(S.sink.q.times) && p.stir ? f0(S.sink.q.times) : '—', isFinite(S.sink.q.times) && p.stir ? 'times' : '')]; if (p.size === 'storm') return [{ label: 'Latitude', value: f0(p.lat), unit: '° ' + (p.hemi === 'N' ? 'north' : 'south') }, q('Ground turns in a day', f0(S.storm), '°'), q('The air has travelled', S.blow > 0 ? f0(S.blow * streamNow(p).hours) : '—', S.blow > 0 ? (Math.round(S.blow * streamNow(p).hours) === 1 ? 'hour' : 'hours') : ''), q('The storm turns', S.blow >= 1 ? (p.hemi === 'N' ? 'anticlockwise' : 'clockwise') : '—', '', S.go ? '' : 'let the air in', 'accent')]; return [{ label: 'The disc turns', value: f1(Math.abs(p.rpm)), unit: 'times a minute', hint: p.rpm > 0 ? 'anticlockwise' : p.rpm < 0 ? 'clockwise' : 'still' }, { label: 'Aim', value: neg(f0(p.aim)), unit: '°', hint: 'from the net; + is to the left' }, q('Ball in the air for', dn ? B.exit.toFixed(2) : '—', dn ? 's' : ''), q('The net moved', dn ? f0(Math.abs(B.friendAngle)) : '—', dn ? '°' : ''), q('Miss', dn ? (B.side === 'hit' ? '0' : f1(B.miss)) : '—', dn ? 'm' : '', dn ? (B.side === 'hit' ? 'caught!' : B.side) : 'throw to find out', 'accent')]; }
    if (p.setup === 'currents') { const O = S.O; return [{ label: 'Time at sea', value: S.days < 730 ? f0(S.days) : f1(S.days / 365.25), unit: S.days < 730 ? 'days' : 'years' }, q('Fastest water', f0(O.fast * 100), 'cm a second', p.land === 'none' ? '' : M.sides(O).ratio < 1.5 ? 'the same on both sides' : O.at[0] < 30e3 ? 'close to the western shore' : f0(O.at[0] / 1000) + ' km from the western shore', 'accent'), q('Middle of the ocean', f1(Math.hypot(...O.uAt(.5 * O.width, .3 * O.H)) * 100), 'cm a second'), { label: 'Ocean', value: p.land === 'none' ? (Math.round(O.L / 1e6) * 1000).toLocaleString('en-US') : p.width.toLocaleString('en-US'), unit: p.land === 'none' ? 'km round the planet' : 'km wide' }]; }
    if (p.setup === 'density') { const r = S.q, a = M.rhoSW(r.SL, r.TL), b = M.rhoSW(r.SR, r.TR), F = M.gateFronts(S.G), q = (label, value, unit, hint, flag) => hush(S) ? { label, value: '?', unit: '', hint: 'under the cloth' } : { label, value, unit, hint, flag }; return [q('One litre, left', gr(a), 'g'), q('One litre, right', gr(b), 'g'), q('Goes underneath', S.up < .5 ? '—' : S.G.dives === 'neither' ? 'neither' : 'the ' + S.G.dives + ' water', '', S.up < .5 ? 'pull up the gate' : '', 'accent'), q('Its tongue has gone', S.up > .5 ? f0(F.gone * 100) : '0', 'cm'), { label: 'Right water', value: f1(r.SR), unit: 'g salt', hint: 'at ' + neg(f1(r.TR)) + ' °C' + (p.frz ? ', after part froze' : '') }]; }
    const E = S.E; return [{ label: p.plan === 'hand' ? 'Years since your last load' : 'Years since a tap moved', value: f0(S.yr), unit: '' }, { label: 'Near the equator', value: neg(f1(E.tEq)), unit: '°C', flag: 'accent' }, { label: '35° north', value: neg(f1(E.t35)), unit: '°C' }, { label: '65° north', value: neg(f1(E.t65)), unit: '°C', flag: 'accent' }, { label: 'Carried across 35° north', value: f1(S.peak.air + S.peak.sea + S.peak.hand), unit: 'loads', hint: 'air ' + f1(S.peak.air) + ', sea ' + f1(S.peak.sea) + (p.hand ? ', you ' + f1(S.peak.hand) + ' (the other half goes south)' : '') }];
  }
  const PLAIN = {
    convection: 'heat one place → its water swells, gets lighter and rises → heavier cold water slides in underneath. That is a convection cell: a loop of rising and sinking.',
    cells: 'the longer the day, the further each loop of air reaches before the spin turns it aside, so fewer loops fit between the equator and the pole.',
    coriolis: 'how far the net moves = how fast the floor turns × how long the ball is in the air.',
    currents: 'wind pushes the water, land turns it, and the turning of the Earth squeezes the way back into a narrow, fast stream on the western side.',
    density: 'weight of a litre goes up with salt and down with warmth. The heavier litre goes underneath.',
    heat: 'temperature of a place = sunshine it takes in + heat carried in by wind and sea − heat it sends to space.' };
  const plainSay = S => { const p = S.p; return p.setup === 'cells' && p.goal === 'sun' ? 'air rises and rains where the Sun warms the planet most. That belt follows the Sun north and south through the year, but only part of the way: this gives many places a rainy and a dry season.' : p.setup === 'cells' && p.goal === 'warm' ? 'heat drives the air, spin only steers it. Take away the difference in warmth and the loops die, however fast the planet turns.' : p.setup === 'coriolis' && p.size === 'sink' ? 'the Earth turns, but far too slowly for a sink to feel. What was in the water before you pulled the plug decides which way it goes.' : p.setup === 'coriolis' && p.size === 'storm' ? 'air on its way to the middle of a storm travels for hours, and all that time the ground turns under it. It is bent aside, misses the middle, and goes round.' : PLAIN[p.setup]; };
  const GENERAL = { convection: 'push on a cube = (weight of the water around it) − (its own weight)', cells: 'reach of the first loop ≈ 30° × √(day ÷ 24 h) × (difference in warmth ÷ 50 °C)<sup>¼</sup>', coriolis: 'angle = turning speed × time', density: 'density = mass ÷ volume' };
  function equation(S) { return (late(S) || (S.p.setup === 'cells' && stepAsks(S))) && GENERAL[S.p.setup] ? GENERAL[S.p.setup] : equationNow(S); }
  function equationNow(S) {
    const p = S.p;
    if (p.setup === 'convection') return 'push on a cube = (weight of the water around it) − (its own weight) = ' + neg(((S.cubes.cold - S.cubes.hot) * 9.81 / 1000).toExponential(1).replace('e', ' × 10^')) + ' N';
    if (p.setup === 'cells') return 'reach of the first loop ≈ 30° × √(day ÷ 24 h) × (difference in warmth ÷ 50 °C)<sup>¼</sup> = ' + (S.C.n ? f0(S.C.reach) : '0') + '°' + (S.C.n === 1 ? ': one loop, all the way to the pole' : '');
    if (p.setup === 'coriolis') return p.size === 'playground' ? 'angle = turning speed × time = ' + f0(Math.abs(p.rpm) * 6) + '° a second × ' + S.B.exit.toFixed(2) + ' s = ' + f0(Math.abs(S.B.friendAngle)) + '°' : 'turning of the ground in a day = 360° × sin(latitude)';
    if (p.setup === 'currents') return '<i>R</i>∇²ψ + β ∂ψ/∂<i>x</i> = curl τ ÷ ρ (Stommel, 1948)';
    if (p.setup === 'density') return 'density = mass ÷ volume: left ' + gr(M.rhoSW(S.q.SL, S.q.TL)) + ' g/L, right ' + gr(M.rhoSW(S.q.SR, S.q.TR)) + ' g/L';
    return '<i>C</i> d<i>T</i>/d<i>t</i> = sunshine taken in − (203 + 2.09 <i>T</i>) + heat carried in';
  }
  const EQ_NOTE = S => ({
    convection: 'The water moves by the equations of flow on a grid of 72 by 24 cells, as a slice through the tank. The weights are tiny: the push is a few hundredths of a gram on a cube of 125 g, and it is enough.',
    cells: 'How the first loop grows with the length of the day follows whole-planet weather models. The number and width of the outer loops, the strength of the winds and how far the rain belt follows the Sun are estimates; over warm land, as in India, it goes much further. Real cloud bands are broken up by land and storms.',
    coriolis: 'The ball obeys one rule: nothing pushes it sideways, so it flies straight. Its curve on the floor is only the floor turning beneath it. Winds and ocean currents on the turning Earth seem to bend for the same reason: to the right in the northern half, to the left in the southern half.',
    currents: 'A simple ocean with two straight coasts and a flat floor. The western stream comes from one fact: the turning of the ground beneath your feet is stronger near the poles than near the equator. Switch that off and the stream is gone. The ducks are jostled by small eddies, an estimate.',
    density: 'The weights come from the measured equation for sea water. Two waters of the same weight can make a mixture that is slightly heavier than both, so a little may sink where they touch.',
    heat: 'The planet is divided into rings, each with one average temperature for the year; seasons, clouds and mountains are left out. One load is 10¹⁵ watts. Real wind and sea would also change if the planet did.' })[S.p.setup];

  /* ============================================================
     PREDICT FIRST
     ============================================================ */
  const iceSay = p => ({ none: 'There is no ice.', ends: 'Ice floats at both ends.', left: 'Ice floats at the left end.', right: 'Ice floats at the right end.', below: 'A tray of ice lies under the floor.' })[p.ice];
  /* the change of a planet in one word, judged by its average and by the gap between equator and 65° north */
  /* equator and 65°, each by its own change: only one of the five sentences can be true */
  /* nine cases of up, down and still for the two places, in seven sentences: 'one' only the equator changes, 'pole' only the poles */
  const heatKey = h => { const e = h.eq[1] - h.eq[0], c = h.t65[1] - h.t65[0]; return Math.abs(e) < 1 ? (Math.abs(c) < 1 ? 'same' : 'pole') : Math.abs(c) < 1 ? 'one' : e > 0 ? (c > 0 ? 'hotter' : 'apart') : c > 0 ? 'together' : 'colder'; };
  /* what the student is going to do with the two taps: [air, sea] */
  const PLANS = { shut: [0, 0], sea: [0, 1], air: [1, 0], three: [3, 3], hand: [0, 0] }, planOf = p => p.plan === 'own' ? [p.airTo, p.seaTo] : PLANS[p.plan] || PLANS.shut, atPlan = p => { const g = planOf(p); return Math.abs(p.air - g[0]) < .16 && Math.abs(p.sea - g[1]) < .16 && (p.plan !== 'hand' || p.hand >= p.handTo); };
  const planSay = p => ({ sea: 'You will shut the air tap and leave the sea tap as it is.', air: 'You will shut the sea tap and leave the air tap as it is.', three: 'You will open both taps three times as wide.', own: 'You will set the air tap to ' + f0(p.airTo * 100) + ' % and the sea tap to ' + f0(p.seaTo * 100) + ' %.', hand: 'Both taps are shut: wind and sea carry no heat. You will carry ' + f0(p.handTo) + ' loads of it yourself, from the equator toward the poles.' }[p.plan] || 'You will shut both taps, so that no wind and no currents carry heat any more.') + (p.plan !== 'hand' && p.hand > 0 ? ' You carry ' + f0(p.hand) + ' loads yourself.' : '') + (p.sun !== 100 ? ' The Sun shines with ' + f0(p.sun) + ' % of its strength.' : '') + (p.iceAlb ? '' : ' Ice is no longer white: it throws no sunshine back.');
  /* how far does the belt of rain go when the Sun moves? as a share of the Sun's own way */
  const rainMove = S => { const u = M.cells({ day: S.p.day, dT: Math.max(5, S.p.dT), sunLat: S.p.sunTo }).middle / S.p.sunTo; return u > .8 ? 'all' : u > .12 ? 'part' : u > -.12 ? 'stays' : 'south'; };
  const WORD = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'], loopSay = S => startN(S) ? 'Air goes round in ' + WORD[startN(S)] + (startN(S) > 1 ? ' loops' : ' loop') + ' from the equator to each pole. ' : 'Its air stands still. ';
  const loopsTo = (a, b) => { const x = M.cells(Object.assign({ sunLat: 0 }, a)).n, y = M.cells(Object.assign({ sunLat: 0 }, b)).n; return x === y ? 'same' : y === 0 ? 'none' : y < x ? 'fewer' : 'more'; };
  /* has the air come to rest where the hand has put the ring? and has the hand moved, but not far enough? */
  const settled = S => S.set >= 1 && Math.abs(Math.log(S.p.day / S.dayE)) < .01 && Math.abs(S.p.sunLat - S.sunE) < .1 && Math.abs(S.p.dT - S.dTE) < .1, onWay = S => !S.drag && settled(S) && (S.target === 'sun' ? Math.abs(S.p.sunLat) >= 1 : S.target === 'warm' ? S.p.dT !== 50 : Math.abs(S.p.day - 24) > 1);
  const fn1 = v => String(Math.round(v * 10) / 10);
  const spot = v => v < .12 ? 'left end' : v < .38 ? 'left part' : v <= .62 ? 'middle' : v <= .88 ? 'right part' : 'right end';
  const heatKeyNow = S => heatKey({ eq: [S.was[0], S.E.tEq], t65: [S.was[2], S.E.t65] });
  function heatWhy(S) {
    const p = S.p, k = heatKeyNow(S), L = S.peak.air + S.peak.sea, t = v => neg(f0(v)) + ' °C', say = 'The equator went from ' + t(S.was[0]) + ' to ' + t(S.E.tEq) + ', and 65° north from ' + t(S.was[2]) + ' to ' + t(S.E.t65) + '. ';
    if (p.plan === 'hand') return say + 'You bring each pole ' + fn1(p.hand / 2) + (Math.round(p.hand * 5) === 10 ? ' load' : ' loads') + '. Today wind and sea bring each of them 5.3 loads, but now their taps are shut. ' + (p.sun !== 100 ? 'And the Sun is ' + (p.sun < 100 ? 'weaker' : 'stronger') + ' than today. ' : '') + (p.iceAlb ? '' : 'Ice that is not white throws no sunshine back, and that warms the planet, most of all near the poles. ') + (k === 'together' && p.hand / 2 > 5.3 ? 'You carry more than they did, so the poles gain warmth and the equator loses it.' : k !== 'apart' && p.sun === 100 && p.iceAlb && p.hand / 2 > 4 ? (Math.max(Math.abs(S.E.tEq - S.was[0]), Math.abs(S.E.t65 - S.was[2])) < 3.5 ? 'Yours do nearly the same work, so this planet stays close to today’s.' : S.E.t65 > S.was[2] ? 'That is ' + (p.hand / 2 > 5.3 ? 'a little more than they did' : 'nearly as much') + '. The poles, which live on it, warm most' + (S.E.iceN >= 88 ? ', and their ice melts.' : '.') : '') : k === 'apart' && p.hand / 2 < 5.3 ? 'It is too little: the equator keeps heat that it could send away, and the poles go short.' : '');
    if (k === 'hotter') return say + (p.sun > 100 ? 'A stronger Sun warms the whole planet.' : p.iceAlb ? 'More heat stays on the planet than before.' : 'Without white ice the planet keeps more sunshine.');
    if (k === 'colder') return say + (p.sun < 100 ? 'A weaker Sun cools the whole planet.' : 'More white ice throws more sunshine back.');
    if (k === 'one' && S.E.tEq < S.was[0]) return say + (p.sun < 100 ? 'The weaker Sun cools the equator. ' : '') + 'Near the pole the heat that wind and sea bring makes up for it.';
    if (k === 'one') return say + (p.iceAlb ? '' : 'The bare ground near the pole takes in the sunshine that white ice would throw back, and that makes up for the heat that no longer comes. ') + 'At the equator more heat piles up than before.';
    if (k === 'pole' || k === 'same') return say + (p.sun !== 100 ? 'The Sun shines a little ' + (p.sun < 100 ? 'weaker' : 'stronger') + '. ' : '') + (k === 'same' ? 'Wind and sea carry ' + f1(L) + ' loads, about as much as before, so little changes.' : S.E.t65 < S.was[2] ? 'Wind and sea bring ' + (L < 5.25 ? 'less heat to the poles, ' + f1(L) + ' loads instead of 5.3' : 'the poles ' + f1(L) + ' loads') + (p.iceAlb ? '. The white ice grows, throws more sunshine back, and makes them colder still.' : '.') : 'More heat stays near the poles.' + (p.iceAlb ? ' White ice melts, the dark ground takes in more sunshine, and that warms them further.' : ''));
    if (p.plan === 'three') return say + 'The taps are three times as wide, but the heat that flows rose only from 5.3 to ' + f1(L) + ' loads: the smaller the difference in warmth, the less heat flows.';
    if (k === 'apart') return say + 'The equator takes in more sunshine than it sends away, and the poles less. ' + (p.plan === 'own' ? 'Wind and sea now carry ' + f1(L) + ' loads instead of 5.3.' : p.plan === 'shut' ? 'Nothing carries the extra across any more.' : (p.plan === 'sea' ? 'The sea now carries ' : 'The wind now carries ') + f1(L) + ' loads instead of ' + (p.plan === 'sea' ? '1.2' : '4.1') + ', because the difference in warmth has grown. But alone it is not enough.');
    return say + 'Wind and sea carry the extra sunshine of the equator toward the poles.';
  }
  /* the dye's way: foretold by the model, and once the run has shown it, read from the run */
  const dyeKey = S => { const k = M.floorDye(tankP(S.p), S.p.dyeX * M.TANK.L).key; return k === 'up' || !(S.tf > 8) ? k : S.creep ? (S.creep > 0 ? 'toward' : 'away') : S.tf > 19 ? 'stays' : k; };
  /* the dye goes up: over a flame, where two streams meet, or against a wall */
  const liftSay = S => { const p = S.p, r = M.floorDye(tankP(p), p.dyeX * M.TANK.L); return r.over ? ['The dye rises with the warm water over the flame', 'The dye lay right over the heat, where warm, light water rises.'] : p.dyeX < .15 || p.dyeX > .85 ? ['The stream along the floor meets the wall and lifts the dye', 'The stream along the floor runs against the wall here, and the dye can only go up.'] : p.ice === 'ends' ? ['Two cold streams meet and lift the dye', (p.power < 5 ? 'No flame was needed. ' : '') + 'Cold, heavy water sinks under the ice at both ends and spreads along the floor. The two streams meet here, and the dye can only go up.'] : ['Two streams meet on the floor and lift the dye', 'Two streams along the floor meet here, and the dye can only go up.']; };
  const PREDICT = {
    convection: { ask: S => { const p = S.p; return (p.top ? 'A heater hangs over the ' : 'A burner stands under the ') + spot(p.burner) + ' of the tank, ' + (p.two && !p.top ? 'and a second one under the ' + spot(p.place2) + ', ' : '') + (p.power >= 5 ? 'giving ' + f0(p.power) + ' W' + (p.two && !p.top ? ' each' : '') + '. ' : 'not lit. ') + iceSay(p) + ' Red dye lies on the floor, ' + Math.round(p.dyeX * 60) + ' cm from the left wall. Which way will the red dye creep first?'; }, options: S => [{ v: 'toward', label: 'Along the floor, ' + (sideWay(S.p) ? 'to the ' + (rightOfDye(S.p) ? 'right' : 'left') : 'toward the ' + (S.p.top ? 'heater' : 'burner')) }, { v: 'away', label: 'Along the floor, ' + (sideWay(S.p) ? 'to the ' + (rightOfDye(S.p) ? 'left' : 'right') : 'away from it') }, { v: 'up', label: 'Straight up' }, { v: 'stays', label: 'It hardly moves' }], about: S => [S.p.burner, S.p.power, S.p.ice, S.p.top, S.p.fluid, S.p.dyeX, S.p.two].join(),
      answer: S => dyeKey(S), now: S => (S.p.power >= 5 ? S.p.top ? 'Switch the heater on' : 'Light the burner' : 'Start the clock') + ', and watch the dye on the floor.', done: S => S.tf > (S.creep ? 8 : 19), why: S => dyeKey(S) === 'up' ? liftSay(S)[1] : S.p.power < 5 ? (S.p.ice === 'none' || dyeKey(S) === 'stays' ? 'No flame, no difference in warmth to speak of: no water is heavier than the rest, and nothing moves.' : 'No flame was needed. The ice chills the water beside it. That cold, heavy water sinks, spreads along the floor and carries the dye before it.') : S.p.ice !== 'none' && !S.p.top && ['toward', 'away'].indexOf(dyeKey(S)) >= 0 && mover(S.p, dyeKey(S)) !== 'flame' ? (mover(S.p, dyeKey(S)) === 'mix' ? 'Flame and ice each set the water turning, and where their streams push against each other the dye goes with the stronger one.' : mover(S.p, dyeKey(S)) === 'ice' ? 'The ice does nearly all of it. Its cold, heavy water sinks, spreads along the floor and carries the dye before it. The flame alone would hardly move it this way.' : 'Two things work together. Over the flame warm, light water rises. From the ice cold, heavy water sinks and spreads along the floor. Either one alone would move the dye this way.') : S.p.top && ['toward', 'away'].indexOf(dyeKey(S)) >= 0 ? 'Warm water spreads out along the top and pushes the cooler water about, so a slow stream creeps along the floor.' : ({ toward: 'Water over the burner warms, swells and gets lighter, so it rises. Heavier cold water slides along the floor to take its place, and brings the dye.', away: 'The flame sets the whole tank turning. Cooler, heavier water sank on this side, spread along the floor and carried the dye before it.', stays: !S.p.top && S.p.power >= 5 && S.p.power <= 20 ? 'So small a flame has hardly begun to stir the water here.' : !S.p.top && S.p.power >= 5 ? 'The flame does move water, but so far from it the water by the floor has hardly begun to stir.' : S.p.top ? 'Warm water is light. Made at the top, it stays at the top, and nothing below has a reason to move.' : 'With no difference in warmth, no water is heavier than the rest, and nothing moves.' })[dyeKey(S)] },
    cells: { ask: S => { const t = S.target || 240, p = S.p; if (t === 'sun') return 'It is March. The Sun stands overhead at the equator, and there the warmed air rises and it rains. You will move the Sun ' + (Math.abs(p.sunTo) === 23 ? 'to where it stands in ' + (p.sunTo > 0 ? 'June' : 'December') + ': overhead at ' : 'until it stands overhead at ') + latSay(p.sunTo) + '. ' + (p.day !== 24 ? 'One day lasts ' + daySay(p.day) + '. ' : '') + 'What will the belt of rain do?'; if (t === 'warm') return 'The equator of this planet is 50 °C warmer than its poles, and one day lasts ' + daySay(p.day) + '. ' + loopSay(S) + (p.dTo < 1 ? 'You will make the poles as warm as the equator.' : 'You will change that until the equator is ' + f0(p.dTo) + ' °C warmer than the poles.') + ' The planet keeps turning. What will the loops of air do?'; return 'This planet turns once in 24 hours, like the Earth. ' + loopSay(S) + (p.dT < 1 ? 'The poles are as warm as the equator. You will ' : p.dT !== 50 ? 'The equator is ' + f0(p.dT) + ' °C warmer than the poles. You will ' : p.sunLat ? 'The Sun is overhead at ' + latSay(p.sunLat) + '. You will ' : 'You will ') + (t > 24 ? 'brake it until one day lasts ' + daySay(t) : 'whip it round until one day lasts ' + daySay(t)) + (startN(S) ? '. What will the loops and cloud bands do?' : '. What will the air do?'); }, options: S => S.target === 'sun' ? [{ v: 'part', label: 'Follow the Sun, but only part of the way' }, { v: 'all', label: 'Move all the way with the Sun, to ' + latSay(S.p.sunTo) }, { v: 'stays', label: 'Stay on the equator' }, { v: 'south', label: 'Move the other way, ' + (S.p.sunTo > 0 ? 'south' : 'north') }] : !startN(S) ? [{ v: 'more', label: 'Start to go round in loops' }, { v: 'same', label: 'Stay still' }] : [{ v: 'more', label: 'More loops, narrower' }, { v: 'fewer', label: 'Fewer loops, wider' }, { v: 'same', label: 'Stay as they are' }, { v: 'none', label: 'Vanish: the air stands still' }], about: S => [S.target, S.p.sunTo, S.p.dTo, S.target === 'warm' ? '' : S.p.dT, S.target === 'sun' ? '' : S.p.sunLat, typeof S.target === 'number' ? '' : S.p.day, S.stale].join(),
      answer: S => S.target === 'sun' ? rainMove(S) : S.target === 'warm' ? loopsTo({ day: S.p.day, dT: 50 }, { day: S.p.day, dT: S.p.dTo }) : loopsTo({ day: 24, dT: S.p.dT }, { day: S.target || 240, dT: S.p.dT }), now: S => onWay(S) ? 'You are at ' + (S.target === 'sun' ? latSay(S.p.sunLat) : S.target === 'warm' ? f0(S.p.dT) + ' °C' : daySay(S.p.day)) + '. Pull the gold ring further, to the green pointer: ' + (S.target === 'sun' ? latSay(S.p.sunTo) : S.target === 'warm' ? f0(S.p.dTo) + ' °C' : daySay(S.target)) + '.' : S.target === 'sun' ? 'Pull the gold ring along the rail to ' + latSay(S.p.sunTo) + ', and follow the white belt.' : S.target === 'warm' ? 'Pull the gold ring slowly to ' + f0(S.p.dTo) + ' °C, and count the loops on the way.' : 'Pull the gold ring along the rail to ' + daySay(S.target || 240) + ' and let the air settle.', done: S => !S.drag && settled(S) && (S.target === 'sun' ? S.p.sunLat * Math.sign(S.p.sunTo) >= Math.abs(S.p.sunTo) * .85 : S.target === 'warm' ? (S.p.dTo < 1 ? S.p.dT < 1 : Math.abs(S.p.dT - S.p.dTo) < 3) : (S.target > 24 ? S.p.day >= S.target * .75 : S.p.day <= Math.max(6, S.target * 1.3)) && S.C.n === M.cells({ day: S.target, dT: S.p.dT }).n), why: S => S.target === 'sun' ? 'The Sun moved to ' + latSay(S.p.sunLat) + ', the belt of rain only to about ' + latSay(S.C.middle) + '. Land and above all the sea warm slowly: before they catch up, the Sun is on its way back. Places this belt crosses have a rainy season and a dry one.' : S.p.dT < 1 ? 'With the same warmth everywhere there is no reason for air to rise in one place and sink in another. Spin alone makes no wind: it only turns a wind that heat has started.' : S.target === 'warm' ? (S.C.n === startN(S) ? 'The loops are ' + (S.p.dTo < 50 ? 'weaker and a little narrower' : 'stronger and a little wider') + ', but there is still room for just as many.' : S.C.n > startN(S) ? 'Less difference in warmth drives weaker loops. They do not reach so far before the spin turns them aside, so more of them fit.' : 'More difference in warmth drives stronger loops. They reach further, so fewer of them fit.') : S.C.n === startN(S) ? 'Each loop changed its width a little, but not enough to make or break one.' : S.C.n === 1 ? 'Spin keeps air from going far north or south. With so little of it, one loop reaches all the way from the equator to the pole.' : S.C.n > startN(S) ? 'The faster the spin, the sooner moving air is turned aside. The loops are short, so more of them fit.' : 'With less spin the air gets further before it is turned aside. The loops are wider, so fewer of them fit.' },
    coriolis: { ask: S => { const p = S.p; return p.size === 'sink' ? 'Two sinks: one in the northern half of the Earth, one in the southern. ' + (Math.abs(p.stir) < .3 ? 'The water in both has stood still for a day.' : 'The water in both still turns slowly ' + (p.stir > 0 ? 'anticlockwise' : 'clockwise') + ', because someone stirred it.') + ' You pull both plugs. Which way will the water turn as it drains?' : p.size === 'storm' ? 'A storm 600 km wide forms at ' + f0(p.lat) + '° in the ' + (p.hemi === 'N' ? 'northern' : 'southern') + ' half of the Earth. Air streams in toward its middle from all sides, for ' + f0(streamNow(p).hours) + ' hours. Which way will the storm turn, seen from above?' : (Math.abs(p.rpm) < .05 ? 'The disc stands still' : 'The disc turns ' + (p.rpm > 0 ? 'anticlockwise' : 'clockwise') + ', ' + f0(Math.abs(p.rpm)) + ' times a minute') + '. ' + (p.seat === 'disc' ? 'You sit on it and turn with it. ' : '') + 'From the ' + (p.from === 'edge' ? 'far edge' : 'middle') + ' you throw ' + (p.aim === 0 ? 'straight at your friend’s net' : Math.abs(p.aim) + '° to the ' + (p.aim > 0 ? 'left' : 'right') + ' of the net') + ' on the edge, at ' + f0(p.speed) + ' m/s. Where will the ball cross the edge?'; }, options: S => S.p.size === 'playground' ? [{ v: 'hit', label: 'At the net' }, { v: 'behind', label: 'Behind the net, where it was before' }, { v: 'ahead', label: 'Ahead of the net' }] : S.p.size === 'sink' ? [{ v: 'opposite', label: 'Opposite ways: anticlockwise in the north, clockwise in the south' }, { v: 'anticlockwise', label: 'Anticlockwise in both' }, { v: 'clockwise', label: 'Clockwise in both' }, { v: 'either', label: 'Either way, by chance' }] : [{ v: 'anticlockwise', label: 'Anticlockwise' }, { v: 'clockwise', label: 'Clockwise' }, { v: 'either', label: 'Either way, by chance' }], about: S => S.p.size === 'playground' ? [S.p.rpm, S.p.speed, S.p.aim, S.p.from].join() : [S.p.size, S.p.size === 'sink' ? S.p.stir : [S.p.hemi, S.p.lat]].join(),
      answer: S => { if (S.p.size === 'sink') { const w = ['N', 'S'].map(h => sinkNow(Object.assign({}, S.p, { hemi: h })).q.way); return w[0] === w[1] ? w[0] : 'opposite'; } if (S.p.size === 'storm') return S.p.hemi === 'N' ? 'anticlockwise' : 'clockwise'; const b = M.throwBall(S.p); return b.side === 'beside' ? 'hit' : b.side; }, now: S => S.p.size === 'sink' ? 'Pull the gold ring up: it lifts both plugs. Watch the pepper.' : S.p.size === 'storm' ? 'Tap the gold ring to let the air in, and follow one stream.' : 'Take hold of the gold ring and let go: that is the throw.', done: S => S.p.size === 'sink' ? S.dr > 5 : S.p.size === 'storm' ? S.blow >= 1 : (S.thrown && S.fly >= 1 && S.done > .4), why: S => { if (S.p.size === 'sink') { const q = sinkNow(S.p).q; return (q.by === 'stir' ? 'Both turned the way they were stirred, north and south alike. ' : 'With nothing to start it, any small push decides, a draught or a crooked drain. ') + 'The Earth turns a sink by only ' + f2(q.degIn10s) + '° in ten seconds, far too little to matter in a sink.'; } if (S.p.size === 'storm') return 'A sink drains in a minute, but here air travels ' + f0(streamNow(S.p).hours) + ' hours on its way to the middle. In one day the turning Earth swings the ground there by ' + f0(Math.abs(M.storm({ lat: S.p.lat }).degPerDay)) + '°, so every storm this wide of the ' + (S.p.hemi === 'N' ? 'northern' : 'southern') + ' half turns the same way.'; const B = S.B; return Math.abs(S.p.rpm) < .05 ? 'Nothing turns, so the ball goes where it is aimed.' : B.side === 'hit' ? 'The ball flew straight to the place where the net was going to be.' : 'The ball flew straight. While it was in the air, the disc carried the net ' + f0(Math.abs(B.friendAngle)) + '° round. No force pushed the ball aside.'; } },
    currents: { ask: S => { const p = S.p, w = (v, n) => windSay(v, n).replace('none', 'is still'); return 'In the south the wind ' + w(p.tauS, false) + ', in the north it ' + w(p.tauN, true) + '. ' + (p.land === 'none' ? 'There is no land.' : 'Land lies on both sides.') + (p.turn ? '' : ' This planet does not turn.') + ({ two: ' Two ships lose 2,600 bath ducks, half in the south-west, half in the north-east.', sw: ' A ship loses 2,600 bath ducks in the south-west.', ne: ' A ship loses 2,600 bath ducks in the north-east.', mid: ' A ship loses 2,600 bath ducks in the middle.' })[p.drop] + ' Where will the wind and the water take the ducks?'; }, options: [{ v: 'loop', label: 'Round in one great loop' }, { v: 'two', label: 'Round in two loops, turning opposite ways' }, { v: 'shore', label: 'They pile up on one shore' }, { v: 'stays', label: 'They stay where they fell' }, { v: 'round', label: 'Straight on, round the planet' }], about: S => [S.p.tauS, S.p.tauN, S.p.land, S.p.turn, S.p.width, S.p.drop].join(),
      answer: S => fateOf(S.p).key, now: 'Tip the ducks in, and follow the white wakes for one full round.', done: S => S.tip >= 1 && roundDone(S) >= 1 && !S.drag, why: S => { const p = S.p, F = fateOf(p), SD = M.sides(oceanNow(p)), half = F.partial ? ' Only the ducks under the ' + (F.groups[0].came ? 'southern' : 'northern') + ' wind are carried; the others lie in calm water.' : '';
        return F.key === 'stays' ? (F.centre ? 'The water is moving, up to ' + f0(oceanNow(p).fast * 100) + ' cm a second. But they fell on the still centre, and the loop runs round them. Oceanographers find floating rubbish in such places.' : 'Hardly any wind pushes the water, so little moves.') : F.key === 'round' ? 'Nothing stops the water, so it runs on in the direction of the wind, right round the planet. Around Antarctica the sea does just that.' + half : F.key === 'two' ? 'Both winds push the same way along the two edges, and the water comes back through the middle. That makes two loops, one clockwise and one anticlockwise.' : F.key === 'shore' ? 'The water carries them to the coast and lets them lie there.' : 'The winds only blow east and west. But water that meets land must turn, and so it goes round. Oceanographers call such a loop a gyre.' + half + (p.turn ? '' : ' It needs no turning planet. But here the water is as fast in the east as in the west. The turning Earth squeezes the stream against the western shore.') + (p.turn && SD.ratio > 1.5 ? ' On its western side the stream is narrow and fast, because the Earth turns.' : ''); } },
    density: { ask: S => { const p = S.p, r = rightOf(p), s = v => v < .5 ? 'fresh' : 'with ' + grams(v) + ' g of salt in each kg'; return 'Left of the gate: water at ' + f0(p.TL) + ' °C, ' + s(p.SL) + '. Right: water at ' + neg(f0(r.T)) + ' °C, ' + s(r.S) + (p.frz ? ', because part of it froze' : '') + '. You pull the gate. Which water goes underneath?'; }, options: S => [{ v: 'left', label: 'The left, red water' }, { v: 'right', label: 'The right, blue water' }, { v: 'neither', label: 'Neither: they stay side by side' }], about: S => Object.values(gateP(S.p)).join(),
      answer: S => M.gateAnswer(gateP(S.p)).key, now: 'Pull the gate up by its gold ring.', done: S => S.up > .9 && S.gt > 3, why: S => { const q = S.q, a = M.rhoSW(q.SL, q.TL), b = M.rhoSW(q.SR, q.TR); return 'A litre of the left water weighs ' + gr(a) + ' g and of the right ' + gr(b) + ' g. ' + (S.G.dives === 'neither' ? 'That is the same to within a hair, so neither dives.' : 'The heavier one goes under, whatever made it heavy: ' + ((a > b) === (q.SL > q.SR) && Math.abs(q.SL - q.SR) > 1 && (a > b ? q.TL > q.TR : q.TR > q.TL) ? 'here its salt adds more than its warmth takes away.' : 'salt adds weight, and so does cold.')); } },
    heat: { ask: S => planSay(S.p) + ' How will the equator and the poles change in the next forty years?', options: [{ v: 'apart', label: 'The equator gets hotter, the poles colder' }, { v: 'together', label: 'The poles get warmer, the equator cooler' }, { v: 'hotter', label: 'Both get hotter' }, { v: 'colder', label: 'Both get colder' }, { v: 'one', label: 'Only the equator changes much' }, { v: 'pole', label: 'Only the poles change much' }, { v: 'same', label: 'Both stay about as they are' }], about: S => [S.p.plan, S.p.airTo, S.p.seaTo, S.p.handTo, S.p.plan === 'hand' ? '' : S.p.hand, S.p.sun, S.p.iceAlb, S.stale].join(),
      answer: S => S.yr > 39.9 && atPlan(S.p) ? heatKeyNow(S) : heatKey(M.heatAnswer({ air: planOf(S.p)[0], sea: planOf(S.p)[1], sun: S.p.sun / 100, iceAlb: S.p.iceAlb, hand: S.p.plan === 'hand' ? S.p.handTo : S.p.hand })), now: S => S.p.plan === 'hand' ? 'Take the gold ring at the equator and carry heat toward the pole, ' + WORD[Math.min(7, Math.ceil((S.p.handTo - (S.p.hand < S.p.handTo ? S.p.hand : 0)) / LOAD))] + ' times. Then watch the thermometers.' : ({ sea: 'Screw the air wheel down to 0 %', air: 'Screw the sea wheel down to 0 %', three: 'Screw both wheels up to 300 %', own: 'Screw both wheels to the green rings' }[S.p.plan] || 'Screw both wheels down to 0 %') + ', then watch the thermometers.', done: S => atPlan(S.p) && !S.drag && S.yr > 39.9, why: S => heatWhy(S) }
  };

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const play = S => S.p.size === 'playground';
  L.register({
    id: 'g6e-circulation',
    grade: 6, unit: '6E', topics: ['E2'],
    subject: 'earth',
    name: 'Circulation of Air and Ocean',
    chapter: 'Regional Climate, Organisms and Heredity',
    exams: ['NGSS MS-ESS2-6', 'NGSS MS-ESS2-D', 'CAST'],
    weight: 'Unit anchor',
    is3D: true, bloom: false, autoplay: true,
    stepWait: 'Press Play, then use the gold ring.',
    stageHint: S => (A3() && A3().held(S) ? 'Guess first, then pull' : { convection: !S.fire ? (S.p.power < 5 ? 'Gold ring: start the clock' : S.p.top ? 'Gold ring: switch the heater on' : 'Gold ring: light the burner') : 'Gold rings: move the heat, or the bead', cells: { day: 'Gold ring: brake it or speed it up', sunLat: 'Gold ring: move the Sun', dT: 'Gold ring: warm the poles' }[taskOf(S.p)], coriolis: S.p.size === 'sink' ? (S.plug < 1 ? 'Gold ring: pull both plugs' : 'Reset: put the plugs back') : S.p.size === 'storm' ? (S.go ? 'Follow one stream of air' : 'Gold ring: let the air in') : S.thrown ? 'Tap the ring to throw again' : 'Gold ring: aim, then let go', currents: S.go ? 'Follow the white wakes' : 'Gold ring: tip the ducks in', density: S.up > .9 ? 'The gate is up: watch the two waters' : 'Gold rings: a spoon of salt, and the gate', heat: S.p.plan === 'hand' ? 'Gold ring: carry heat to the pole' : 'Gold rings: open or shut the two taps' }[S.p.setup]) + ' · drag to turn',
    predict: A3() ? A3().calm(PREDICT) : PREDICT,
    plain: S => plainSay(S),
    lede: 'Why does wind blow sideways when heat rises? Light a burner under a tank and <b>watch the floor</b>. Brake a planet with your hand until its <b>cloud bands melt together</b>. Throw a ball on a turning floor and see <b>one throw leave two trails</b>. Tip thousands of bath ducks into an ocean. Make <b>warm water sink</b>. Then shut off the wind and the sea, and see what they do for us.',

    params: preset({}),
    presets: [
      { name: 'A flame and ice', params: preset({}) },
      { name: 'No flame, only ice', params: preset({ power: 0 }) },
      { name: 'No ice, only a flame', params: preset({ ice: 'none', power: 300 }) },
      { name: 'Burner at one end, ice at the other', params: preset({ burner: 0, ice: 'right', dyeX: 0.8 }) },
      { name: 'Heat on top, ice below', params: preset({ top: true, ice: 'below' }) },
      { name: 'Two burners', params: preset({ burner: 0.2, two: true, place2: 0.8, dyeX: 0.36, ice: 'none' }) },
      { name: 'Brake it to a 10-day day', params: preset({ setup: 'cells' }) },
      { name: 'Whip it to 10 hours, like Jupiter', params: preset({ setup: 'cells', goal: 10 }) },
      { name: 'Make the poles as warm', params: preset({ setup: 'cells', goal: 'warm' }) },
      { name: 'Move the Sun from March to June', params: preset({ setup: 'cells', goal: 'sun' }) },
      { name: 'Throw on a turning disc', params: preset({ setup: 'coriolis' }) },
      { name: 'The disc stands still', params: preset({ setup: 'coriolis', rpm: 0 }) },
      { name: 'Aim ahead of the net', params: preset({ setup: 'coriolis', aim: 29 }) },
      { name: 'Watch from a seat on the disc', params: preset({ setup: 'coriolis', seat: 'disc' }) },
      { name: 'Two sinks, north and south', params: preset({ setup: 'coriolis', size: 'sink' }) },
      { name: 'Two sinks left alone for a day', params: preset({ setup: 'coriolis', size: 'sink', stir: 0 }) },
      { name: 'A storm as wide as a state', params: preset({ setup: 'coriolis', size: 'storm' }) },
      { name: 'Two ships lose their ducks', params: preset({ setup: 'currents' }) },
      { name: 'Lift out the land', params: preset({ setup: 'currents', land: 'none' }) },
      { name: 'The southern wind turned round', params: preset({ setup: 'currents', tauS: -1 }) },
      { name: 'A planet that does not turn', params: preset({ setup: 'currents', turn: false }) },
      { name: 'Warm salty against cold fresh', params: preset({ setup: 'density' }) },
      { name: 'Same weight, different water', params: preset({ setup: 'density', SR: 29.5, TR: 5 }) },
      { name: 'A river meets the sea', params: preset({ setup: 'density', SL: 0, TL: 15, SR: 35, TR: 15 }) },
      { name: 'Sea water freezes on the right', params: preset({ setup: 'density', SL: 35, TL: 2, SR: 35, TR: 2, frz: 30 }) },
      { name: 'Shut both taps', params: preset({ setup: 'heat' }) },
      { name: 'Only the sea carries heat', params: preset({ setup: 'heat', plan: 'sea' }) },
      { name: 'Both taps at three times', params: preset({ setup: 'heat', plan: 'three' }) },
      { name: 'You carry it by hand', params: preset({ setup: 'heat', plan: 'hand', air: 0, sea: 0 }) }
    ],

    controls: LIVE([
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'The heat', when: is('convection'), items: [
        { key: 'burner', label: 'Place, left to right', min: 0, max: 1, step: 0.02, unit: '', restructure: false, fmt: v => f0(v * 100) + ' %' },
        { key: 'power', label: 'Strength', min: 0, max: 400, step: 10, unit: 'W', fmt: f0, restructure: false },
        { key: 'top', type: 'toggle', label: 'Heat from above', restructure: true },
        { key: 'two', type: 'toggle', label: 'A second burner', restructure: true, when: S => !S.p.top },
        { key: 'place2', label: 'Second burner at', min: 0, max: 1, step: 0.02, unit: '', restructure: false, when: S => S.p.two && !S.p.top, fmt: v => f0(v * 100) + ' %' }] },
      { group: 'The tank', when: is('convection'), items: [
        { key: 'ice', type: 'select', label: 'Ice', restructure: true, options: [{ value: 'none', label: 'none' }, { value: 'ends', label: 'at both ends' }, { value: 'left', label: 'at the left end' }, { value: 'right', label: 'at the right end' }, { value: 'below', label: 'under the floor' }] },
        { key: 'fluid', type: 'select', label: 'Fill it with', restructure: true, options: [{ value: 'water', label: 'water' }, { value: 'syrup', label: 'sugar syrup, 45 times thicker' }] },
        { key: 'dyeX', label: 'Lay the dye at', min: 0.05, max: 0.95, step: 0.01, unit: '', restructure: false, fmt: v => f0(v * 60) + ' cm' },
        { key: 'view', type: 'select', label: 'See', display: true, options: [{ value: 'dye', label: 'the dye' }, { value: 'warmth', label: 'the dye and the warmth' }] }] },
      { group: 'The planet', when: is('cells'), items: [
        { key: 'goal', type: 'select', label: 'Your plan', restructure: true, options: [{ value: 240, label: 'brake it to a 10-day day' }, { value: 10, label: 'whip it to a 10-hour day' }, { value: 'sun', label: 'move the Sun to June' }, { value: 'warm', label: 'change the warmth' }] },
        { key: 'day', label: 'One day lasts', min: 6, max: 4800, step: 1, unit: '', restructure: false, fmt: v => daySay(v) },
        { key: 'dT', label: 'Equator warmer than poles by', min: 0, max: 80, step: 5, unit: '°C', fmt: f0, restructure: false, when: S => S.p.goal !== 'sun' },
        { key: 'sunLat', label: 'Sun overhead at', min: -23, max: 23, step: 1, unit: '°', fmt: v => f0(Math.abs(v)) + (v > 0 ? '° north' : v < 0 ? '° south' : '°, the equator'), restructure: false }] },
      { group: 'Look closer', when: is('cells'), items: [
        { key: 'slice', type: 'toggle', label: 'Open a slice of the air', display: true },
        { key: 'bal', label: 'Let the balloon go at', min: 0, max: 80, step: 1, unit: '° north', fmt: f0, restructure: false }] },
      { group: 'What turns', when: is('coriolis'), items: [
        { key: 'size', type: 'select', label: 'Size', restructure: true, options: [{ value: 'playground', label: 'a playground disc, 6 m' }, { value: 'sink', label: 'two kitchen sinks' }, { value: 'storm', label: 'a storm, 600 km' }] },
        { key: 'rpm', label: 'Turns a minute', min: -15, max: 15, step: 0.5, unit: '', when: play, fmt: v => f1(Math.abs(v)) + (v > 0 ? ' anticlockwise' : v < 0 ? ' clockwise' : '') },
        { key: 'stir', label: 'Stir the water', min: -5, max: 5, step: 0.5, unit: 'mm/s', when: S => S.p.size === 'sink', fmt: v => f1(Math.abs(v)) + (v > 0 ? ' anticlockwise' : v < 0 ? ' clockwise' : '') },
        { key: 'hemi', type: 'select', label: 'Half of the Earth', restructure: true, when: S => S.p.size === 'storm', options: [{ value: 'N', label: 'northern' }, { value: 'S', label: 'southern' }] },
        { key: 'lat', label: 'Latitude', min: 10, max: 60, step: 1, unit: '°', fmt: f0, when: S => S.p.size === 'storm' }] },
      { group: 'The throw', when: S => is('coriolis')(S) && play(S), items: [
        { key: 'aim', label: 'Aim, from the net', min: -90, max: 90, step: 1, unit: '°', restructure: false, fmt: v => f0(Math.abs(v)) + '°' + (v > 0 ? ' to the left' : v < 0 ? ' to the right' : '') },
        { key: 'speed', label: 'Speed of the ball', min: 2, max: 10, step: 0.5, unit: 'm/s', fmt: f1 },
        { key: 'from', type: 'select', label: 'Thrown from', restructure: true, options: [{ value: 'middle', label: 'the middle' }, { value: 'edge', label: 'the far edge' }] },
        { key: 'seat', type: 'select', label: 'You watch from', restructure: true, options: [{ value: 'above', label: 'above the playground' }, { value: 'disc', label: 'a seat that turns with the disc' }] }] },
      { group: 'The winds', when: is('currents'), items: [
        { key: 'tauN', label: 'Northern wind', min: -2, max: 2, step: 0.1, unit: '', restructure: false, fmt: v => f1(Math.abs(v)) + ' × ' + (v >= 0 ? 'east' : 'west') },
        { key: 'tauS', label: 'Southern wind', min: -2, max: 2, step: 0.1, unit: '', restructure: false, fmt: v => f1(Math.abs(v)) + ' × ' + (v >= 0 ? 'west' : 'east') }] },
      { group: 'The ocean', when: is('currents'), items: [
        { key: 'land', type: 'select', label: 'Land', restructure: true, options: [{ value: 'both', label: 'on both sides' }, { value: 'none', label: 'none' }] },
        { key: 'turn', type: 'toggle', label: 'The Earth turns', restructure: true },
        { key: 'width', label: 'Width of the ocean', min: 2000, max: 10000, step: 500, unit: 'km', when: S => S.p.land !== 'none', fmt: v => v.toLocaleString('en-US') },
        { key: 'drop', type: 'select', label: 'Tip the ducks in', restructure: true, options: [{ value: 'two', label: 'from two ships' }, { value: 'sw', label: 'in the south-west' }, { value: 'ne', label: 'in the north-east' }, { value: 'mid', label: 'in the middle' }] }] },
      { group: 'Left water', when: is('density'), items: [
        { key: 'SL', label: 'Salt', min: 0, max: 40, step: 0.5, unit: 'g per kg', fmt: f1 }, { key: 'TL', label: 'Temperature', min: 0, max: 40, step: 1, unit: '°C', fmt: f0 }] },
      { group: 'Right water', when: is('density'), items: [
        { key: 'SR', label: 'Salt', min: 0, max: 40, step: 0.5, unit: 'g per kg', fmt: f1 }, { key: 'TR', label: 'Temperature', min: 0, max: 40, step: 1, unit: '°C', fmt: f0 }, { key: 'frz', label: 'Part of it freezes', min: 0, max: 50, step: 5, unit: '%', fmt: f0 }] },
      { group: 'The gate', when: is('density'), items: [{ key: 'gate', type: 'toggle', label: 'Gate up', restructure: false }] },
      { group: 'The two taps', when: is('heat'), items: [
        { key: 'plan', type: 'select', label: 'Your plan', restructure: true, options: [{ value: 'shut', label: 'shut both' }, { value: 'sea', label: 'leave only the sea' }, { value: 'air', label: 'leave only the air' }, { value: 'three', label: 'both three times as wide' }, { value: 'own', label: 'your own setting' }, { value: 'hand', label: 'carry it by hand' }] },
        { key: 'air', label: 'Air tap, how wide open', min: 0, max: 3, step: 0.1, unit: '', restructure: false, fmt: v => f0(v * 100) + ' %' },
        { key: 'sea', label: 'Sea tap, how wide open', min: 0, max: 3, step: 0.1, unit: '', restructure: false, fmt: v => f0(v * 100) + ' %' },
        { key: 'hand', label: 'Loads you carry yourself', min: 0, max: 15, step: 1, unit: '', fmt: f0, restructure: false }] },
      { group: 'Sun and ice', when: is('heat'), items: [
        { key: 'sun', label: 'Strength of the Sun', min: 90, max: 110, step: 1, unit: '% of today', fmt: f0, restructure: false },
        { key: 'iceAlb', type: 'toggle', label: 'White ice throws sunshine back', restructure: false }] }
    ]),

    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ convection: 'How fast the floor water runs', cells: 'Wind at the ground, pole to pole', coriolis: 'Faster disc, bigger miss', currents: 'Across the ocean, west to east', density: 'The weight of one litre', heat: 'Three places, year by year' })[S.p.setup], draw: plot1 },
      { title: S => ({ convection: 'Warmth along the tank', cells: 'Longer days, fewer loops', coriolis: 'Sink, ball game, storm', currents: 'The push of the wind', density: 'Warmth makes water lighter, salt heavier', heat: 'Sunshine in, heat out' })[S.p.setup], draw: plot2 }
    ],
    readouts, equation, eqNote: EQ_NOTE,

    problems: [
      { source: 'CAST pattern · speed', params: preset({}),
        q: 'A bead goes 20 cm along the floor of a tank in 40 s. How many centimetres does it go each second?',
        predict: { label: 'Speed', unit: 'cm a second', tol: 0.03 }, measure: () => 20 / 40,
        working: '20 cm ÷ 40 s = <b>0.5 cm</b> each second.' },
      { source: 'NGSS MS-ESS2-6 · reading a graph', params: preset({ setup: 'cells' }),
        q: 'Read off the stage at which latitude the first loop ends. One degree of latitude is 111 km. How many kilometres from the equator does the air sink?',
        predict: { label: 'Distance', unit: 'km', tol: 0.05 }, measure: () => Math.round(M.cells({ day: 24, dT: 50, sunLat: 0 }).reach) * 111,
        working: 'The first loop ends at about 30 degrees, and 30 × 111 = <b>3,330 km</b>. Sinking air is dry: many of the great deserts lie near there.' },
      { source: 'CAST pattern · rates', params: preset({ setup: 'coriolis', rpm: 10 }),
        q: 'A faster disc turns 60° each second, and a ball is in the air for 0.6 s. How many degrees ahead of the net must you aim?',
        predict: { label: 'Aim ahead by', unit: 'degrees', tol: 0.04 }, measure: () => 60 * 0.6,
        working: 'While the ball flies, the net moves 60 × 0.6 = <b>36</b> degrees. Aim there and it is caught.' },
      { source: 'CAST pattern · distance and time', params: preset({ setup: 'currents' }),
        q: 'The great loop is about 11,000 km round. A duck drifts 3 km a day on average. About how many years does one round take?',
        predict: { label: 'One round', unit: 'years', tol: 0.05 }, measure: () => 11000 / 3 / 365,
        working: '11,000 ÷ 3 is about 3,670 days, and 3,670 ÷ 365 is about <b>10</b> years.' },
      { source: 'CAST pattern · density', params: preset({ setup: 'density' }),
        q: 'Run the test, then read both meters. How many grams more do 10 litres of the warm salty water weigh than 10 litres of the cold fresh water?',
        predict: { label: 'Difference', unit: 'g', tol: 0.05 }, measure: S => Math.round(M.rhoSW(S.p.SL, S.p.TL) * 10) - Math.round(M.rhoSW(S.p.SR, S.p.TR) * 10),
        working: 'One litre: 1,023.3 − 1,000.0 = 23.3 g. Ten litres: <b>233 g</b>. The warm water goes underneath, because of its salt.' },
      { source: 'NGSS MS-ESS2-6 · sharing out', params: preset({ setup: 'heat' }),
        q: 'Of every 100 loads of heat that cross 35° north, 78 go by air. How many go by sea?',
        predict: { label: 'By sea', unit: 'loads', tol: 0.03 }, measure: S => 100 * S.peak.sea / (S.peak.sea + S.peak.air),
        working: '100 − 78 = <b>22</b>. The wind carries most of the heat here; nearer the equator the sea carries about half.' }
    ],

    walkthrough: [
      { title: 'Two cubes on a balance', live: true, ask: 'Two cubes of water, one cut from over the burner and one from the cold side, hang on the balance. Which one is heavier, and why does that make the dye creep?', reveal: 'The cold one, by a few hundredths of a gram. That is enough: heavy water slides in under the light water and lifts it. The sideways flow along the floor is what we call wind, when it happens in air.', params: preset({}) },
      { title: 'Heat in the wrong place', ask: 'The heater now hangs above the water and the ice lies below. Will there be a loop?', reveal: 'Hardly any movement. Warm water is made at the top, where light water belongs, and the cold water is already at the bottom. A loop needs heat below, or heat at one side.', params: preset({ top: true, ice: 'below' }) },
      { title: 'Ride the balloon', live: true, ask: 'The balloon rises near the equator and drifts north, high up. At about which latitude does it come down?', reveal: 'Near 30° north. On the way it is turned more and more to the east, because the ground near the equator moves faster than the ground further north. Then it sinks and comes back along the ground: that is the <b>trade wind</b>.', params: preset({ setup: 'cells' }) },
      { title: 'Lead your friend', live: true, ask: 'The net keeps moving while the ball is in the air. Where must you aim to hit it?', reveal: 'Ahead of the net, by the angle the disc turns while the ball flies: about 29° here. The ball never curves; only its trail on the floor does. This is the <b>Coriolis effect</b>.', params: preset({ setup: 'coriolis' }) },
      { title: 'Which way does a sink drain?', ask: 'One sink is in the northern half of the Earth, the other in the southern. Both were stirred clockwise. Which way will each one drain?', reveal: 'Both clockwise: the way they were stirred, in either half of the Earth. While a sink drains, the Earth turns it by less than a degree. Your hand is hundreds of times stronger.', params: preset({ setup: 'coriolis', size: 'sink', stir: -3 }) },
      { title: 'Why a storm turns', live: true, ask: 'Twelve streams of air are aimed at the middle of a young storm. Let them in and follow the big dots. Which way does the stream bend, and which way does the whole storm turn?', reveal: 'Each stream bends to its right, because the ground turns under it for hours. So every one passes the middle on the same side, and together they go round <b>anticlockwise</b>. South of the equator it is the mirror picture: they bend left, and storms turn clockwise.', params: preset({ setup: 'coriolis', size: 'storm' }) },
      { title: 'No land in the way', ask: 'All land has been lifted out. Will the ducks still go round in a loop?', reveal: 'No. With nothing to turn it, the water runs on with the wind, right round the planet. Around Antarctica the sea does exactly that.', params: preset({ setup: 'currents', land: 'none' }) },
      { title: 'Ice makes salty water', ask: 'Both sides hold the same sea water, but on the right a third of it has frozen. Which side goes underneath now?', reveal: 'The right side. Ice leaves most of its salt behind, so the water that is left is saltier, and heavier. Near the poles this water sinks to the bottom of the sea and creeps along it for hundreds of years.', params: preset({ setup: 'density', SL: 35, TL: 2, SR: 35, TR: 2, frz: 30 }) },
      { title: 'Which tap matters more?', ask: 'Only the air tap has been shut. Will 65° north cool more than if only the sea tap were shut?', reveal: 'Yes. At these latitudes the air carries more than three loads for each one the sea carries. Try it: open the air tap and shut the sea tap instead.', params: preset({ setup: 'heat', air: 0 }) }
    ],

    quiz: MIX([
      { q: 'A tank is heated under its middle. Along the floor, the water moves', options: ['toward the heat', 'away from the heat', 'not at all', 'round and round on the spot'], answer: 0, why: 'Warm water rises over the heat, and heavier cold water slides in along the floor to replace it.' },
      { q: 'Why does air sink near 30° north and south?', options: ['the spin of the Earth stops it going further, and it cools', 'the Sun pushes it down', 'mountains block it', 'the sea pulls it down'], answer: 0, why: 'Air leaving the equator is turned aside until it can go no further. It cools, gets heavier and sinks. That dry air makes deserts.' },
      { q: 'A ball is thrown across a turning disc. Seen from above, its path through the air is', options: ['a straight line', 'a curve to the left', 'a circle', 'a zigzag'], answer: 0, why: 'Nothing pushes it sideways. Its trail on the floor is curved because the floor turns.' },
      { q: 'What turns ocean currents into great loops?', options: ['belts of wind, and land in the way', 'the pull of the Moon, as in the tides', 'warm water rising from the sea floor', 'the turning Earth alone, without any wind'], answer: 0, why: 'Belts of wind push the water east and west, and at the coasts it must turn. The turning Earth does one thing more: it squeezes the stream on the western side, so that it is narrow and fast.' },
      { q: 'Which water is heaviest, litre for litre?', options: ['cold and salty', 'cold and fresh', 'warm and salty', 'warm and fresh'], answer: 0, why: 'Cold makes water heavier and so does salt.' },
      { q: 'If wind and sea carried no heat, the equator would be', options: ['much hotter than today', 'much colder than today', 'just the same', 'frozen'], answer: 0, why: 'It takes in more sunshine than it sends to space. Wind and sea carry the extra away.' }
    ]),

    notes: '<p><b>Convection.</b> Where a fluid is heated it swells, gets lighter and rises. Cooler, heavier fluid slides in below. The loop is called a convection cell, and its sideways part, in air, is wind.</p>' +
      '<p><b>Winds of the planet.</b> Air rises near the equator and sinks near 30°. The Earth’s spin breaks one big loop into three in each half, and turns the wind along the ground: trade winds from the east, then westerlies, then easterlies near the poles.</p>' +
      '<p><b>The Coriolis effect.</b> Things that move freely over a turning floor seem to curve, because the floor turns beneath them. It takes hours to matter, so it steers currents and makes every wide storm of the northern half turn anticlockwise, but it never decides about a sink.</p>' +
      '<p><b>Surface currents.</b> Winds push the sea, coasts turn it, and great loops carry warm water toward the poles along the western side of each ocean.</p>' +
      '<p><b>Density.</b> Salt and cold both make sea water heavier. Heavy water sinks, wherever it is made.</p>' +
      '<p><b>Together.</b> Air and sea carry heat from the equator toward the poles. Without them the tropics would bake and the ice would reach far south.</p>' +
      '<div class="pyq"><em>Misconception to catch</em> “The Earth’s spin decides which way a sink drains.” In ten seconds the Earth turns the sink by a few hundredths of a degree. The water drains the way it was stirred.</div>'
  });

  L.models = L.models || {};
  L.models['g6e-circulation'] = Object.assign({}, M, { PREDICT, preset, setup, step, throwNow, BASE });
})(window.InsightLab);
