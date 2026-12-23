/* ============================================================
   GRADE 7 · UNIT B · CHEMICAL REACTIONS AND CONSERVATION OF MATTER
   7B-3  Heating Curves and Particle Forces — Where Is the Energy Going?
   (B4.1 Energy added and particle motion; B4.2 Forces between particles;
    B4.3 Reading a heating curve; B4.4 Why temperature plateaus; B4.5 Predicting
    a heating curve for a new substance)

     motion   shake a tray of particles, and photograph them by long exposure
     forces   take hold of one particle and pull it off its neighbours
     read     drive a pen along a heating curve, then put a finger on it to go back
     plateau  pull the heater out in mid-melt, and spend energy grain by grain
     predict  draw the curve of a substance before it is heated
   Two engines: a real molecular dynamics of round particles in one layer, and a
   heating bench with real warming, melting and boiling energies. They load
   without a page; drawing is GL3 with a3-g7b.js.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
  const kit = () => window.KITMS;
/* >>> model */
/* 7B-3 Heating Curves and Particle Forces — two engines (no drawing, no DOM, no random, no clock). Stands alone.
   A. win   — a particle window: round particles in ONE layer, solved by Newton's laws with a real pair force.
              Units: length = one ball (σ), mass = one ball, energy = the depth of one neighbour's pull at pull 1 (ε), temperature in ε per particle.
   B. bench — a heater on a real sample: enthalpy method, SI-like (g, J, W, s, °C).
   Tags: [NIST] WebBook, read for this file; [WP] Wikipedia, read for this file; [GE] Giauque & Egan 1937 data as printed in arXiv 1403.4403, read for this file;
   [CRC] from memory of the tables; [EST] an estimate. */
const M = (function () {
  const { sqrt, abs, max, min, exp, log, floor, ceil, round, pow, cos, sin, hypot } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  /* ============================================================ A. THE PARTICLE WINDOW ============================================================
     Pair energy: 4[(a/r)^8 − (a/r)^4], deepest at 1.12 balls, with a small hump at 1.55 (0.5 ε, width 0.18) that makes a neat six-neighbour pattern cheaper than a
     loose one; cut smoothly to zero (energy and force) at 3 balls; scaled so the bottom is exactly −1. The hump is a modelling choice: without it one layer of round
     particles melts so gradually that there is no flat part to see. pull multiplies the whole curve: then every temperature scales with it exactly. */
  const RC = 3, NT = 6000, RC2 = RC * RC, SKIN = 0.45, TU = new Float64Array(NT + 2), TF = new Float64Array(NT + 2);
  let FMAX = 0, RMIN = 0;
  (() => {
    const a = 1.12 / pow(2, 0.25), u = r => { const s = pow(a / r, 4); return 4 * (s * s - s) + 0.5 * exp(-pow((r - 1.55) / 0.18, 2)); }, d = r => (u(r + 1e-5) - u(r - 1e-5)) / 2e-5, uc = u(RC), dc = d(RC), full = r => u(r) - uc - dc * (r - RC);
    let lo = 0; for (let r = 0.9; r < 1.5; r += 0.0005) { const v = full(r); if (v < lo) { lo = v; RMIN = r; } }
    for (let i = 0; i <= NT; i++) { const r = sqrt(max(0.25, i / NT * RC2)); TU[i] = i >= NT ? 0 : full(r) / -lo; TF[i] = i >= NT ? 0 : -(d(r) - dc) / r / -lo; if (r > RMIN) FMAX = max(FMAX, -TF[i] * r); }
  })();
  const pairU = r => { if (r >= RC) return 0; const q = r * r / RC2 * NT, m = q | 0; return TU[m] + (TU[m + 1] - TU[m]) * (q - m); };
  const pairF = r => { if (r >= RC) return 0; const q = r * r / RC2 * NT, m = q | 0; return (TF[m] + (TF[m + 1] - TF[m]) * (q - m)) * r; };   // + pushes apart
  const WALL = 250, NEAR2 = 1.42 * 1.42, H0 = 0.01;                     // stiffness of the tray's edge; "touching" distance squared; one time step at pull ≤ 1
  /* model temperatures at pull 1, measured on this engine (test3): the flat part of melting and where half the particles have left the clump */
  const TMELT = 0.51, TBOIL = 0.62;
  const win = {
    TMELT, TBOIL, FMAX, RMIN, pairU, pairF,
    /* p: {N, box:[x,y], pull, state:'solid'|'liquid'|'gas', T, seed, full (true: the tray is filled edge to edge, so the state cannot change), g} */
    init(p) {
      p = Object.assign({ state: 'solid', pull: 1, seed: 1, g: 0.01, full: false }, p);
      const box = p.box || (p.full ? [25, 16.7] : [40, 27]), Lx = box[0], Ly = box[1], T = p.T != null ? p.T : (p.state === 'solid' ? 0.25 : p.state === 'liquid' ? 0.56 : 1.1) * p.pull;
      let N = p.N, a = RMIN * 0.995, pos = [];
      if (p.full && p.state === 'solid') {                                 // a whole number of columns and rows from edge to edge
        const nx = floor((Lx - 1.7) / a + 0.5), ny = floor((Ly - 1.7) / (a * 0.866)) + 1, ax = (Lx - 1.7) / (nx - 0.5), ay = (Ly - 1.7) / (ny - 1); for (let r = 0; r < ny; r++) for (let c = 0; c < nx; c++) pos.push([0.85 + c * ax + (r % 2) * ax / 2, 0.85 + r * ay]); N = pos.length;
      } else if (p.full || p.state === 'gas') { N = N || (p.state === 'gas' ? round(Lx * Ly * 0.10) : round(Lx * Ly * 0.66)); const nx = ceil(sqrt(N * Lx / Ly)), ny = ceil(N / nx); for (let i = 0; i < N; i++) pos.push([1 + ((i % nx) + 0.5) * (Lx - 2) / nx, 1 + (((i / nx) | 0) + 0.5) * (Ly - 2) / ny]); }
      else { N = N || 180; const nx = min(floor((Lx - 3) / a), ceil(sqrt(N * 1.5))), w = nx * a; for (let i = 0; i < N; i++) { const r = (i / nx) | 0; pos.push([Lx / 2 - w / 2 + (i % nx + 0.25) * a + (r % 2) * a / 2, 0.95 + r * a * 0.866]); } }
      const F = () => new Float64Array(N), s = { N, Lx, Ly, x: F(), y: F(), z: F(), vx: F(), vy: F(), fx: F(), fy: F(), bx: F(), by: F(), nb: new Uint8Array(N), solid: new Uint8Array(N), list: new Int32Array(N * 64), np: 0,
        pull: p.pull, g: p.g, full: p.full, rs: (p.seed * 2654435761) >>> 0, t: 0, tau: 0, K: 0, Up: 0, Uo: 0, Q: 0, W: 0, yf: 0, ph: 0, finger: null, T, Tavg: T, moving: 0, apart: 0, movingAvg: 0, apartAvg: 0, Ucold: 0, bonds: 0, gauge: 0, peak: 0, skipped: 0, sh: { s: 1, l: 0, g: 0 }, _floor: 0, ran: 0 };
      pos.forEach((q, i) => { s.x[i] = q[0]; s.y[i] = q[1]; }); win._list(s); win._force(s);
      if (p.state === 'solid') { for (let k = 0; k < 500; k++) win._sub(s, H0, { quench: 0.9 }); s.Ucold = s.Up; } else s.Ucold = -2.95 * p.pull * N;   // at rest: what "pulled apart" is counted from
      const rnd = () => { s.rs = (Math.imul(s.rs, 1664525) + 1013904223) >>> 0; return (s.rs + 0.5) / 4294967296; };
      for (let i = 0; i < N; i++) { const A = sqrt(-2 * log(rnd()) * T * (p.state === 'solid' ? 2 : 1)), th = 6.283185 * rnd(); s.vx[i] = A * cos(th); s.vy[i] = A * sin(th); }
      const warm = p.state === 'solid' ? 800 : p.state === 'liquid' && !p.full ? 2500 : 1200; if (p.state === 'liquid' && !p.full) for (let k = 0; k < 1500; k++) win._sub(s, win._h(s), { T: 0.62 * p.pull, ct: 1 });
      for (let k = 0; k < warm; k++) win._sub(s, win._h(s), { T, ct: 1 });
      s.Q = s.W = 0; s.tau = 0; s.E0 = s.K + s.Up + s.Uo; win.look(s); s.Tavg = s.K / N; s.movingAvg = s.moving; s.apartAvg = s.apart; return s;
    },
    _h: s => H0 / sqrt(max(1, s.pull, s.K / s.N / 1.2)),                   // finer steps for a stronger pull or a hot gas
    _list(s) { const { N, x, y, bx, by, list } = s, L = (RC + SKIN) * (RC + SKIN), cap = list.length - 2; let n = 0; for (let i = 0; i < N; i++) { const xi = x[i], yi = y[i]; bx[i] = xi; by[i] = yi; for (let j = i + 1; j < N; j++) { const dy = yi - y[j]; if (dy > 3.45 || dy < -3.45) continue; const dx = xi - x[j]; if (dx * dx + dy * dy < L && n < cap) { list[n++] = i; list[n++] = j; } } } s.np = n; },
    _force(s) {
      const { N, x, y, fx, fy, list, np, Lx, Ly, g, pull, yf } = s; let u = 0, o = 0, fl = 0;
      for (let i = 0; i < N; i++) { fx[i] = 0; fy[i] = -g; }
      for (let k = 0; k < np; k += 2) { const i = list[k], j = list[k + 1], dx = x[i] - x[j], dy = y[i] - y[j], r2 = dx * dx + dy * dy; if (r2 < RC2) { const q = r2 * (NT / RC2), m = q | 0, w = q - m, f = pull * (TF[m] + (TF[m + 1] - TF[m]) * w), X = f * dx, Y = f * dy; u += TU[m] + (TU[m + 1] - TU[m]) * w; fx[i] += X; fy[i] += Y; fx[j] -= X; fy[j] -= Y; } }
      for (let i = 0; i < N; i++) { let e = 0.85 - x[i]; if (e > 0) { fx[i] += WALL * e; o += WALL * e * e / 2; } e = x[i] - Lx + 0.85; if (e > 0) { fx[i] -= WALL * e; o += WALL * e * e / 2; } e = 0.85 - y[i] + yf; if (e > 0) { fy[i] += WALL * e; o += WALL * e * e / 2; fl += WALL * e; } e = y[i] - Ly + 0.85; if (e > 0) { fy[i] -= WALL * e; o += WALL * e * e / 2; } o += g * y[i]; }
      const c = s.finger; if (c) { const dx = c.x - x[c.i], dy = c.y - y[c.i]; c.fx = c.k * dx; c.fy = c.k * dy; fx[c.i] += c.fx; fy[c.i] += c.fy; o += c.k * (dx * dx + dy * dy) / 2;
        for (let k = 0; k < c.pins.length; k += 3) { const i = c.pins[k], X = c.pins[k + 1] - x[i], Y = c.pins[k + 2] - y[i]; fx[i] += 60 * X; fy[i] += 60 * Y; o += 30 * (X * X + Y * Y); } }
      s.Up = u * pull; s.Uo = o; s._floor = fl;
    },
    _sub(s, h, o) {
      const { N, x, y, vx, vy, fx, fy, bx, by } = s, hh = h / 2; let far = 0;
      for (let i = 0; i < N; i++) { vx[i] += hh * fx[i]; vy[i] += hh * fy[i]; x[i] += h * vx[i]; y[i] += h * vy[i]; const a = x[i] - bx[i], b = y[i] - by[i], d = a * a + b * b; if (d > far) far = d; }
      const fl0 = s._floor, y0 = s.yf; let gx = 0, gy = 0, c = s.finger, f0x = 0, f0y = 0;
      if (o.shake > 0 || s.yf !== 0) { s.ph += o.shake > 0 ? 7 * h : 0; const to = o.shake > 0 ? (s.full ? 0.045 : 0.32) * o.shake * (1 - cos(s.ph)) : 0; s.yf += clamp(to - s.yf, -2.5 * h, 2.5 * h); if (!(o.shake > 0)) s.ph = 0; }
      if (c) { f0x = c.fx || 0; f0y = c.fy || 0; const dx = c.tx - c.x, dy = c.ty - c.y, d = hypot(dx, dy), m = min(1, 4 * h / max(1e-9, d)); gx = dx * m; gy = dy * m; c.x += gx; c.y += gy; }      // the finger glides, at most 4 balls per time unit
      if (far > SKIN * SKIN / 4) win._list(s);
      win._force(s); let K = 0; if (c) s.W += (gx * (f0x + c.fx) + gy * (f0y + c.fy)) / 2; if (s.yf !== y0) s.W += (s.yf - y0) * (fl0 + s._floor) / 2;    // work done by the hand and by the floor
      for (let i = 0; i < N; i++) { vx[i] += hh * fx[i]; vy[i] += hh * fy[i]; K += vx[i] * vx[i] + vy[i] * vy[i]; } K /= 2;
      if (o.quench) { for (let i = 0; i < N; i++) { const p = vx[i] * fx[i] + vy[i] * fy[i]; if (p < 0) { vx[i] = vy[i] = 0; } else { vx[i] *= 0.995; vy[i] *= 0.995; } } }
      else {
        let e = 0; if (o.T != null) e += (N * o.T - K) * h * (o.ct || 0.4); if (o.Tmax != null && K > N * o.Tmax) e -= (K - N * o.Tmax) * h; if (o.e) e += o.e * h;                                       // a bath at T, or a steady heater of e energy a time unit
        if (e) {
          if (o.floor) { let Kf = 0; for (let i = 0; i < N; i++) if (y[i] < 2.6) Kf += vx[i] * vx[i] + vy[i] * vy[i]; Kf /= 2; if (Kf > 0) { const f = sqrt(clamp(1 + e / Kf, 0.8, 1.2)); for (let i = 0; i < N; i++) if (y[i] < 2.6) { vx[i] *= f; vy[i] *= f; } const add = Kf * (f * f - 1); K += add; s.Q += add; } }
          else if (K > 0) { const f = sqrt(max(0.8, 1 + e / K)); for (let i = 0; i < N; i++) { vx[i] *= f; vy[i] *= f; } const add = K * (f * f - 1); K += add; s.Q += add; }
        }
        if (o.cold > 0) { let Kc = 0, n = 0; for (let i = 0; i < N; i++) if (o.side ? x[i] < 2.6 : y[i] < 2.6) { Kc += vx[i] * vx[i] + vy[i] * vy[i]; n++; } Kc /= 2; const gone = max(0, Kc - n * (o.coldT || 0.1)) * min(0.5, 2 * o.cold * h); if (gone > 0) { const f = sqrt(1 - gone / Kc); for (let i = 0; i < N; i++) if (o.side ? x[i] < 2.6 : y[i] < 2.6) { vx[i] *= f; vy[i] *= f; } K -= gone; s.Q -= gone; } }
      }
      if (o.track) { let v = 0; for (let i = 0; i < N; i++) v += sqrt(vx[i] * vx[i] + vy[i] * vy[i]); s.ran += v / N * h; }       // how far a particle has run, in ball widths, averaged over all
      s.K = K; s.tau += h;
    },
    /* controls: {rate: time units for each second on screen (default 14), max: most sub-steps in one call (40)
         T: bath temperature | heat: energy for each particle each second (− cools), where:'all'|'floor' | shake 0..1 (the floor plate; a full tray needs only a small one) | Tmax: a ceiling, so that shaking cannot change the state | track: true adds up s.ran, the length of an average path | cold 0..1 (a cold block: on the left side of a full tray, under the clump otherwise), coldT} */
    step(s, o, dt) {
      o = o || {}; const rate = o.rate || 14, h = win._h(s), want = rate * dt / h, n = min(max(1, round(want)), o.max || 40); s.skipped = max(0, want - n) / max(1, want);
      const c = { T: o.T, ct: 0.4, e: o.heat ? o.heat * s.N / rate : 0, floor: o.where === 'floor', shake: clamp(+o.shake || 0, 0, 1), Tmax: o.Tmax, cold: clamp(+o.cold || 0, 0, 1), coldT: o.coldT, side: s.full, track: o.track };
      for (let k = 0; k < n; k++) { win._sub(s, h, c); if (s.finger) { const f = hypot(s.finger.fx, s.finger.fy) / FMAX; s.gauge += (f - s.gauge) * 0.05; if (s.gauge > s.peak) s.peak = s.gauge; } }
      s.t += dt; win.look(s); const a = 1 - exp(-dt / 2); s.Tavg += (s.T - s.Tavg) * a; s.movingAvg += (s.moving - s.movingAvg) * a; s.apartAvg += (s.apart - s.apartAvg) * a; return s;
    },
    /* neighbours, six-fold order, shares of solid / liquid / gas; called by step */
    look(s) {
      const { N, x, y, nb, solid, list, np } = s, C = s._c || (s._c = new Float64Array(N)), S = s._s || (s._s = new Float64Array(N)), cn = s._n || (s._n = new Uint8Array(N)); nb.fill(0); C.fill(0); S.fill(0); cn.fill(0); let b = 0;
      for (let k = 0; k < np; k += 2) { const i = list[k], j = list[k + 1], dx = x[i] - x[j], dy = y[i] - y[j], r2 = dx * dx + dy * dy; if (r2 < NEAR2) { const c2 = (dx * dx - dy * dy) / r2, s2 = 2 * dx * dy / r2, c6 = c2 * (c2 * c2 - 3 * s2 * s2), s6 = s2 * (3 * c2 * c2 - s2 * s2); C[i] += c6; S[i] += s6; C[j] += c6; S[j] += s6; nb[i]++; nb[j]++; b++; } }
      for (let i = 0; i < N; i++) { const m = hypot(C[i], S[i]); if (nb[i] && m / nb[i] > 0.6) { C[i] /= m; S[i] /= m; } else C[i] = S[i] = 0; }
      for (let k = 0; k < np; k += 2) { const i = list[k], j = list[k + 1], dx = x[i] - x[j], dy = y[i] - y[j]; if (dx * dx + dy * dy < NEAR2 && C[i] * C[j] + S[i] * S[j] > 0.8) { cn[i]++; cn[j]++; } }
      let q = 0, g = 0; for (let i = 0; i < N; i++) { const a = cn[i] >= 3 ? 1 : 0; solid[i] = a; q += a; if (!a && nb[i] <= 1) g++; }
      s.sh.s = q / N; s.sh.g = g / N; s.sh.l = 1 - (q + g) / N; s.bonds = b; s.T = s.K / N; s.moving = s.K / N; s.apart = (s.Up - s.Ucold) / N; s.E = s.K + s.Up + s.Uo; s.drift = s.E - s.E0 - s.Q - s.W; return s;
    },
    /* 0 solid … 1 liquid … 2 gas; the shares are in s.sh. A cold clump reads about 0.05 because its rim is loose; hot gas about 1.7 */
    phase: s => s.sh.l + 2 * s.sh.g,
    word: s => s.sh.g > 0.5 ? 'gas' : s.sh.s > 0.5 ? 'solid' : 'liquid',
    /* the student's finger: a spring from the finger to particle i. Call at every pointer move. s.gauge = its force now (1 = the strongest pull of one neighbour at pull 1), s.peak = the most so far */
    grab(s, i, x, y) { if (!s.finger || s.finger.i !== i) { win.release(s); s.finger = { i, x: s.x[i], y: s.y[i], tx: x, ty: y, k: 9, fx: 0, fy: 0, W0: s.W, pins: [] }; s.gauge = s.peak = 0;
      if (s.sh.s > 0.4) { let lo = 1e9; for (let j = 0; j < s.N; j++) if (s.solid[j]) lo = min(lo, s.y[j]); for (let j = 0; j < s.N; j++) if (j !== i && s.y[j] < lo + 1.4 && s.nb[j] >= 2) s.finger.pins.push(j, s.x[j], s.y[j]); } }   /* a clamp holds the two lowest rows while you pull, or the whole block would slide along */ s.finger.tx = clamp(x, 0.8, s.Lx - 0.8); s.finger.ty = clamp(y, 0.8, s.Ly - 0.8); return s.finger; },
    release(s) { const c = s.finger; if (!c) return 0; let e = c.k * (pow(c.x - s.x[c.i], 2) + pow(c.y - s.y[c.i], 2)) / 2; for (let k = 0; k < c.pins.length; k += 3) { const i = c.pins[k], X = c.pins[k + 1] - s.x[i], Y = c.pins[k + 2] - s.y[i]; e += 30 * (X * X + Y * Y); s.fx[i] -= 60 * X; s.fy[i] -= 60 * Y; } s.W -= e; s.Uo -= e; s.fx[c.i] -= c.fx; s.fy[c.i] -= c.fy; const w = s.W - c.W0; s.finger = null; s.gauge = 0; return w; },   // returns the energy the hand put in
    free: (s, i) => s.nb[i] === 0,
    /* a clump that is part solid, part liquid: a bath held near the melting temperature, a little warmer or cooler as the solid share is above or below the one wanted */
    share(s, want, dt, max) { return win.step(s, { T: clamp(TMELT * s.pull + 1.1 * (s.sh.s - want), 0.44, 0.65), max }, dt); },
    half(p) { const s = win.init(Object.assign({ state: 'solid', T: 0.44, g: 0.10 }, p)); for (let k = 0; k < 180 && (k < 80 || abs(s.sh.s - 0.5) > 0.03); k++) win.share(s, 0.5, 1 / 15, 60); return s; },
    /* the fate of a grain of GRAIN energy, all grains the same size, told GRAIN_T seconds after it was given. o = {i, held (at the gift), least}; call watch at every step.
       'apart': at some moment most of what held the particle was gone; 'move': it stayed among its neighbours */
    GRAIN: 6.2, GRAIN_T: 1.8, watch(s, o) { o.least = min(o.least == null ? 1 : o.least, win.hold(s, o.i) / max(0.01, o.held)); return o; }, fate: o => o.least < 0.35 ? 'apart' : 'move',
    pick(s, x, y) { let b = -1, d = 1e9; for (let i = 0; i < s.N; i++) { const q = pow(s.x[i] - x, 2) + pow(s.y[i] - y, 2); if (q < d) { d = q; b = i; } } return b; },
    where: (s, i) => s.nb[i] === 0 ? 'gas' : s.sh.s < 0.4 ? 'liquid' : s.nb[i] >= 6 ? 'inside' : s.nb[i] <= 3 ? 'corner' : 'edge',
    /* what holds particle i now: energy to lift it right out of its place */
    hold(s, i) { let u = 0; for (let j = 0; j < s.N; j++) if (j !== i) u += pairU(hypot(s.x[i] - s.x[j], s.y[i] - s.y[j])); return -u * s.pull; },
    /* one grain of energy e handed to particle i: outward from its neighbours */
    give(s, i, e) { let ax = 0, ay = 0; for (let j = 0; j < s.N; j++) if (j !== i) { const dx = s.x[i] - s.x[j], dy = s.y[i] - s.y[j]; if (dx * dx + dy * dy < NEAR2) { ax += dx; ay += dy; } } let m = hypot(ax, ay); if (m < 0.6) { ax = s.vx[i]; ay = s.vy[i]; m = hypot(ax, ay) || 1; } ax /= m; ay /= m; const v = s.vx[i] * ax + s.vy[i] * ay, w = -v + sqrt(v * v + 2 * e); s.vx[i] += w * ax; s.vy[i] += w * ay; s.Q += e; s.K += e; },
    audit: s => ({ perParticle: s.drift / s.N, ofHeat: s.drift / max(1e-9, abs(s.Q) + abs(s.W)) }),
    /* tab 1 only (trays filled edge to edge): °C → model temperature. In each state proportional to the count from −273 °C, so speeds change by the right factor; the three scales are not joined up */
    fromC: (C, state) => (state === 'gas' ? 0.0029 : state === 'liquid' ? 0.00262 : 0.00170) * (C + 273.15),
    /* one time unit is 0.53 ps for a water-sized particle (0.275 nm, 18 u) whose melting is at 273 K: at rate 14 the window runs about 1.3 × 10¹¹ times slower than life */
    slower: rate => 1 / ((rate || 14) * 2.75e-10 * sqrt(2.99e-26 / (1.380649e-23 * 273.15 / TMELT)))
  };
  /* true speeds of water molecules, m/s: rms √(3RT/M) and mean √(8RT/πM) */
  const speed = { rms: C => sqrt(3 * 8.314 * (C + 273.15) / 0.018015), mean: C => sqrt(8 * 8.314 * (C + 273.15) / Math.PI / 0.018015) };

  /* ============================================================ B. THE HEATING BENCH ============================================================
     cs, cl, cg in J/(g K); Lf, Lv in J/g; sub: solid turns straight to gas (Lv is then the heat of that step). Constant between changes. */
  const SUB = {
    water:    { name: 'water', M: 18.015, Tm: 0, Tb: 100, cs: 2.09, cl: 4.18, cg: 2.0, Lf: 334, Lv: 2257, from: -20, to: 120 },                                       // CRC, steam tables
    stearic:  { name: 'stearic acid', M: 284.48, Tm: 69.3, Tb: 361, cs: 1.90, cl: 2.30, cg: 2, Lf: 215, Lv: 330, from: 20, to: 110, est: ['cs', 'cl', 'cg', 'Lv'] },    // WP 69.3; NIST: 61.3 kJ/mol (other workers 58–68), solid 1.76 at 25 °C and rising. Never boiled here
    nitrogen: { name: 'nitrogen', M: 28.014, Tm: -210, Tb: -195.8, cs: 1.58, cl: 2.03, cg: 1.04, Lf: 25.7, Lv: 199, from: -220, to: 25 },                              // WP: 0.72 and 5.57 kJ/mol, solid 926.9 e^(0.0093 T) J/(kg K) = 1.58 at 57 K; liquid 56–57.6 J/(mol K), NIST J. Res. 96
    ethanol:  { name: 'ethanol', M: 46.07, Tm: -114, Tb: 78.3, cs: 1.6, cl: 2.3, cg: 1.7, Lf: 107, Lv: 837, from: -130, to: 120, est: ['cs', 'cl'] },                   // NIST: 4.6–5.0 kJ/mol, 38.56 kJ/mol, liquid 2.44 at 25 °C (less when cold); WP vapour 78.3 J/(mol K)
    co2:      { name: 'carbon dioxide', M: 44.009, Tm: null, Tb: -78.48, sub: true, cs: 1.17, cl: 0, cg: 0.80, Lf: 0, Lv: 573, from: -120, to: 25, est: ['cg'] },          // GE: 25,230 J/mol at 194.67 K = −78.48 °C; solid 54.6 J/(mol K) = 1.24 at −83 °C, 1.1 at −120: 1.17 between
    gallium:  { name: 'gallium', M: 69.723, Tm: 29.8, Tb: 2229, cs: 0.37, cl: 0.40, cg: 0.3, Lf: 80.2, Lv: 3640, from: 0, to: 120, est: ['cg', 'Lv'] }                    // WP 5.59 kJ/mol, 29.76 °C, 0.37; NIST liquid 28 J/(mol K). Boiling point: tables disagree, 2,204–2,400
  };
  /* heat content h (J/g, zero = solid at T0ref) ↔ temperature and shares */
  const REF = -273.15;
  const segs = S => S._seg || (S._seg = S.sub ? { a: S.cs * (S.Tb - REF), b: 0, c: 0, d: S.Lv } : { a: S.cs * (S.Tm - REF), b: S.Lf, c: S.cl * (S.Tb - S.Tm), d: S.Lv });
  function stateOf(S, h) {
    const q = segs(S), T1 = S.sub ? S.Tb : S.Tm; if (h <= q.a) return { T: REF + h / S.cs, s: 1, l: 0, g: 0 };
    h -= q.a; if (!S.sub) { if (h < q.b) return { T: T1, s: 1 - h / q.b, l: h / q.b, g: 0 }; h -= q.b; if (h <= q.c) return { T: T1 + h / S.cl, s: 0, l: 1, g: 0 }; h -= q.c; }
    if (h < q.d) { const f = h / q.d; return { T: S.Tb, s: S.sub ? 1 - f : 0, l: S.sub ? 0 : 1 - f, g: f }; } return { T: S.Tb + (h - q.d) / S.cg, s: 0, l: 0, g: 1 };
  }
  const heatOf = (S, T, side) => { const q = segs(S), e = 1e-9; if (S.sub) return T < S.Tb - e || (T <= S.Tb + e && side !== 'hot') ? S.cs * (T - REF) : q.a + q.d + S.cg * (T - S.Tb); if (T < S.Tm - e || (T <= S.Tm + e && side !== 'hot')) return S.cs * (T - REF); if (T < S.Tb - e || (T <= S.Tb + e && side !== 'hot')) return q.a + q.b + S.cl * (T - S.Tm); return q.a + q.b + q.c + q.d + S.cg * (T - S.Tb); };
  const word = q => q.s > 0.999 ? 's' : q.l > 0.999 ? 'l' : q.g > 0.999 ? 'g' : q.s > 0 && q.l > 0 ? 'sl' : q.s > 0 ? 'sg' : 'lg';    // what is there: solid, solid+liquid, …
  const bench = {
    SUB, stateOf, heatOf, word,
    /* an open, stirred, insulated beaker. p: {sub, m (g), T0 (°C) or melted 0..1, loss W/K (default 0.1), Cb J/K (beaker, default 0: "useful power"), stop g (5)} */
    init(p) {
      p = Object.assign({ sub: 'water', m: 50, loss: 0.1, Cb: 0, stop: 5, lag: 2, room: 20 }, p); const S = SUB[p.sub], T0 = p.T0 == null ? S.from : p.T0;
      const h = p.melted != null ? segs(S).a + p.melted * S.Lf : heatOf(S, T0, p.hot ? 'hot' : 'cold'), q = stateOf(S, h), s = { t: 0, sub: p.sub, m: p.m, m0: p.m, h, T: q.T, probe: q.T, solid: 0, liquid: 0, gone: 0, loss: p.loss, Cb: p.Cb, stop: p.stop, lag: p.lag, room: p.room, Ein: 0, Elost: 0, Eout: 0, Eadd: 0, done: false, what: word(q), H0: 0, warmed: 0, apart: 0 };
      s.H0 = s.m * h + s.Cb * s.T; bench._see(s, q); return s;
    },
    _see(s, q) { s.T = q.T; s.solid = s.m * q.s; s.liquid = s.m * q.l; s.what = word(q); },
    /* o: {W} −200 … +400 W; cooling stops at −30 °C */
    step(s, o, dt) {
      const S = SUB[s.sub], n = max(1, ceil(dt / 0.25)), h = dt / n; let W = s.done ? 0 : clamp(o && o.W || 0, -200, 600);
      for (let k = 0; k < n; k++) {
        const w = W < 0 && s.T < -29 ? W * clamp(s.T + 30, 0, 1) : W, l = s.loss * (s.T - s.room); let q = (w - l) * h; s.Ein += w * h; s.Elost += l * h; const T0 = s.T, sol = s.solid;
        if (s.Cb > 0) { const E = s.m * s.h + s.Cb * s.T + q; let a = s.h + min(0, q / s.m), b = s.h + max(0, q / s.m); for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (s.m * c + s.Cb * stateOf(S, c).T < E) a = c; else b = c; } q = ((a + b) / 2 - s.h) * s.m; }   // the beaker keeps the sample's temperature and takes its share
        s.h += q / s.m; let st = stateOf(S, s.h);
        if (st.g > 0) { const dm = s.m * st.g, hv = heatOf(S, S.Tb, 'hot'); s.h = S.sub ? segs(S).a : hv - S.Lv; s.m -= dm; s.gone += dm; s.Eout += dm * hv; st = stateOf(S, s.h); st.T = S.Tb; if (s.m <= s.stop) { s.done = true; W = 0; } s.boiling = true; s.apart += dm * S.Lv; } else { s.boiling = false; s.warmed += q; }
        bench._see(s, st); const lat = (sol - s.solid) * S.Lf; if (!s.boiling && lat) { s.apart += lat; s.warmed -= lat; }
      }
      if (s.boiling) s.what = S.sub ? 'sg' : 'lg'; s.probe += (s.T - s.probe) * (1 - exp(-dt / s.lag)); s.t += dt; return s;
    },
    /* tip in dm grams more of the same substance at T */
    add(s, dm, T) { const S = SUB[s.sub], e = dm * heatOf(S, T, 'cold'); s.h = (s.h * s.m + e) / (s.m + dm); s.m += dm; s.m0 += dm; s.Eadd += e; bench._see(s, stateOf(S, s.h)); return s; },
    audit(s) { const H = s.m * s.h + s.Cb * s.T; return { massErr: (s.m + s.gone) / s.m0 - 1, energyErr: (H - s.H0 - (s.Ein - s.Elost - s.Eout + s.Eadd)) / max(1000, abs(s.Ein)) }; },
    /* the guess of tab 4: what will the thermometer do in the next 30 s? */
    answer(s, W, secs) { const c = Object.assign({}, s); for (let t = 0; t < (secs || 30); t++) bench.step(c, { W }, 1); const d = c.T - s.T; return d > 0.05 ? 'up' : d < -0.05 ? 'down' : 'same'; }
  };

  /* ---- the magic cell of tab 5: steady power, nothing lost, gas kept under a free lid (12 cm bore, 1 atm) ---- */
  const LID = Math.PI * 36;                                             // cm²
  function curve(p) {
    const S = SUB[p.sub], m = p.m || 1, P = p.P || 10, a = p.from == null ? S.from : p.from, b = p.to == null ? S.to : p.to, h0 = heatOf(S, a, 'cold'), h1 = heatOf(S, b, 'cold'), end = max(0, (h1 - h0) * m / P), at = t => { const h = h0 + clamp(t, 0, end) * P / m, q = stateOf(S, h); return { t, T: q.T, s: q.s, l: q.l, g: q.g, what: word(q), lid_cm: q.g * m / S.M * 8.314 * (q.T + 273.15) / 101.325 * 1000 / LID }; };
    const pts = [{ t: 0, T: a }], flats = [], tAt = h => (h - h0) * m / P, put = (T, L, kind) => { if (T > a && T < b) { const t = tAt(heatOf(S, T, 'cold')); pts.push({ t, T }, { t: t + L * m / P, T }); flats.push({ T, from: t, to: t + L * m / P, secs: L * m / P, kind }); } };
    if (!S.sub) put(S.Tm, S.Lf, 'sl'); put(S.Tb, S.Lv, S.sub ? 'sg' : 'lg'); pts.push({ t: end, T: b }); return { pts, flats, count: flats.length, end, at, what: t => at(t).what };
  }
  /* the student's pins [{T}] for the flats, in order: heights within tol °C, right number, and which is longer */
  function score(p, pins, tol) { const c = curve(p), t = tol || 5, near = pins.map((q, i) => c.flats[i] ? abs(q.T - c.flats[i].T) <= t : false); return { number: pins.length === c.count, heights: near, all: pins.length === c.count && near.every(Boolean), longer: c.count < 2 || pins.length < 2 || pins.some(q => q.secs == null) ? null : (pins[0].secs < pins[1].secs) === (c.flats[0].secs < c.flats[1].secs) }; }
  /* tab 5 as a stepper: power may change on the way */
  const cell = {
    init(p) { const S = SUB[p.sub], T = p.from == null ? S.from : p.from, h = heatOf(S, T, 'cold'); return { t: 0, sub: p.sub, m: p.m || 1, h, to: p.to == null ? S.to : p.to, T, probe: T, s: 1, l: 0, g: 0, what: 's', lid_cm: 0, Ein: 0, h0: h, done: false }; },
    step(s, o, dt) { const S = SUB[s.sub], end = heatOf(S, s.to, 'cold'), dh = min(clamp(o && o.P != null ? o.P : 10, 0, 50) * dt / s.m, end - s.h); s.h += dh; s.Ein += dh * s.m; const q = stateOf(S, s.h); s.T = s.probe = q.T; s.s = q.s; s.l = q.l; s.g = q.g; s.what = word(q); s.lid_cm = q.g * s.m / S.M * 8.314 * (q.T + 273.15) / 101.325 * 1000 / LID; s.t += dt; s.done = s.h >= end - 1e-9; return s; },
    audit: s => ({ energyErr: (s.h - s.h0) * s.m - s.Ein, massErr: s.s + s.l + s.g - 1 })
  };
  /* ---- tab 3: four grey target strips. Each is a real run of the bench with a hidden lever: sched [{until s, W}], scaled so that any amount or substance fits ---- */
  function strip(k, p) {
    p = Object.assign({ sub: 'water', m: 50, loss: 0.1 }, p); const S = SUB[p.sub], u = p.m / 50, t = (J, W) => J / W, warmS = (S.Tm - S.from) * S.cs * p.m, melt = S.Lf * p.m, top = p.sub === 'water' ? 60 : 105, warmL = (top - S.Tm) * S.cl * p.m, w = 100 * u, plan = [];
    const run = W => plan.push(W); if (k === 1) [w].forEach(run); else if (k === 2) [2 * w, w / 2 * 1.2].forEach(run); else if (k === 3) [2 * w, -w].forEach(run); else [1.5 * w, 0, 1.5 * w].forEach(run);
    const s = bench.init(p), rows = [{ t: 0, T: s.T, what: s.what, W: plan[0] }], sched = []; let i = 0, mark = 0, hold = 0;
    for (let q = 0; q < 20000; q++) {
      const W = plan[i]; bench.step(s, { W }, 1); if (q % 2 === 1) rows.push({ t: s.t, T: s.T, what: s.what, W });
      const half = s.what === 'sl' && s.liquid > s.m / 2; let next = false;
      if (k === 1 || k === 2 || k === 4) { if (k === 2 && i === 0 && half) next = true; if (k === 4 && i === 0 && s.what === 'l' && s.T > (S.Tm + top) / 2) { next = true; hold = s.t; } if (k === 4 && i === 1 && s.t - hold >= 120) next = true; if (s.T >= top && i === plan.length - 1) { sched.push({ until: s.t, W }); break; } }
      else { if (i === 0 && s.T >= S.Tm + (top - S.Tm) * 0.4) next = true; if (i === 1 && s.T <= max(S.Tm - 8, S.from + 1)) { sched.push({ until: s.t, W }); break; } }
      if (next) { sched.push({ until: s.t, W }); i++; }
    }
    const mid = rows.filter(r => r.what === 'sl'), lo = rows.filter(r => r.what === 's'), li = rows.filter(r => r.what === 'l'), pick = a => a.length ? a[a.length >> 1].t : null;
    return { rows, sched, end: s.t, marks: { solid: pick(lo), both: pick(mid), liquid: pick(li), off: k === 4 ? hold + 60 : null }, at(x) { let a = 0, b = rows.length - 1; x = clamp(x, 0, rows[b].t); while (b - a > 1) { const m = (a + b) >> 1; if (rows[m].t <= x) a = m; else b = m; } const A = rows[a], B = rows[b], f = (x - A.t) / (B.t - A.t || 1); return { T: A.T + (B.T - A.T) * f, what: A.what, W: A.W }; } };
  }
  /* a snapshot, for the finger on the strip */
  const copy = s => { const o = {}; for (const k in s) { const v = s[k]; o[k] = ArrayBuffer.isView(v) ? v.slice() : Array.isArray(v) ? v.slice() : v && typeof v === 'object' ? copy(v) : v; } return o; };

  return { win, bench, cell, curve, score, strip, speed, SUB, copy };
})();
/* <<< model */
  /* ============================================================
     SET-UPS, STATE
     ============================================================ */
  const SETUPS = [
    { value: 'motion', label: 'Be the heater', teaches: ['B4.1'] },
    { value: 'forces', label: 'Pull one off', teaches: ['B4.2'] },
    { value: 'read', label: 'Drive the curve', teaches: ['B4.3'] },
    { value: 'plateau', label: 'Heat on, then what?', teaches: ['B4.4'] },
    { value: 'predict', label: 'Draw it first', teaches: ['B4.5'] }
  ];
  const BASE = {
    setup: 'motion', state: 'solid', Ts: -5, Tl: 25, Tg: 120, expo: 2, snap: false, follow: true,
    pull: 2, view: 'hand', order: 'none',
    strip: 3, sub: 'water', m: 50, W: 0, sp: 10, slope: 'none',
    at: 'melting', sub4: 'water', m4: 50, W4: 100, grains: 'heater', went: 'none',
    card: 'co2', m5: 1, P5: 10, nf: 0, f1: -100, f2: 0, f3: 100, go: 0, who: 'none'
  };
  function preset(o) { return Object.assign({}, BASE, o); }
  const is = (...v) => S => v.indexOf(S.p.setup) >= 0;
  const hsh = (i, k) => { const v = Math.sin(i * 12.9898 + (k || 0) * 78.233) * 43758.5453; return v - Math.floor(v); };
  const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const st = (v, q, a, b) => +clamp(Math.round(v / q) * q, a, b).toFixed(4);
  const f0 = v => (Math.abs(v) < 0.5 ? 0 : v).toFixed(0).replace('-', '−'), f1 = v => (Math.abs(v) < 0.05 ? 0 : v).toFixed(1).replace('-', '−'), Cap = s => s[0].toUpperCase() + s.slice(1);
  const LINES = {
    motion: 'Energy in: the particles move faster. Cold never means still',
    forces: 'Particles pull on their neighbours. The stronger the pull, the hotter they melt',
    read: 'Sloping: one state, warming or cooling. Flat while energy goes in or out: two states there together',
    plateau: 'On the flat part energy pulls particles apart. It does not speed them up',
    predict: 'One flat part for each change of state, at a height set by the pull'
  };
  const earn = (S, k) => { S.file = S.file || {}; S.file[k] = true; };

  const START = { solid: -5, liquid: 25, gas: 120 }, RANGE = { solid: [-60, -1], liquid: [1, 99], gas: [101, 200] }, TKEY = { solid: 'Ts', liquid: 'Tl', gas: 'Tg' }, tgt = p => p[TKEY[p.state]], WIN = M.win;
  const fresh = (S, k, o, how) => { const key = JSON.stringify(o), C = S._w = S._w || {}; if (!C[k] || C[k].key !== key) C[k] = { key, s: (how || WIN.init)(o) }; return M.copy(C[k].s); };       // settling a tray takes a moment, so a settled one is kept
  const stripOf = p => { const k = [p.strip, p.sub, p.m].join(); if (stripOf.k !== k) { stripOf.k = k; stripOf.R = M.strip(p.strip, { sub: p.sub, m: p.m, loss: 0 }); } return stripOf.R; };
  /* which particles still sit in the pattern (the model’s own test), smoothed over half a second, so that nothing flickers */
  function locked(w, dt) { const N = w.N, q = w._lk || (w._lk = Array.from(w.solid, v => v)), a = 1 - Math.exp(-dt / 0.5); for (let i = 0; i < N; i++) q[i] += ((w.solid[i] ? 1 : 0) - q[i]) * a; return q; }
  const BOX = { N: 150, box: [28, 18.9] };
  const MARK = { 1: 'both', 2: 'liquid', 3: 'both', 4: 'off' };
  const SUBX = c => c === 'x' ? 'ethanol' : c, END = { water: 120, nitrogen: 25, ethanol: 120, co2: 25, gallium: 120 };
  const cellP = p => ({ sub: SUBX(p.card), m: p.m5, P: p.P5, to: END[SUBX(p.card)] });

  const AUTO = () => (typeof window === 'undefined' || !!window.__NO_ASK);                    // a page that runs with nobody at it (the checks) moves by itself
  function setup(S) {
    const p = S.p; S.ta = 0; S.ts = 0; S.held = null; if (!S.file) S.file = {};
    if (p.setup === 'motion') { S.w = fresh(S, 'm', { state: p.state, full: true, T: WIN.fromC(START[p.state], p.state), seed: 3 }); S.Tc = START[p.state]; S.kv = null; S.shake = 0; S.cold = 0; if (!S.photos || typeof window === 'undefined' || window.__NO_ASK) S.photos = []; S.exp = null; S.off = [0, 0]; }
    if (p.setup === 'forces') { S.A = fresh(S, 'a', Object.assign({ state: 'solid', pull: 1, T: 0.22, seed: 5, g: 0.06 }, BOX)); S.B = fresh(S, 'b', Object.assign({ state: 'solid', pull: p.pull, T: 0.22, seed: 5, g: 0.06 }, BOX)); S.Th = p.view === 'heat' ? 0.22 : 0.24; S.tries = []; S.mA = S.mB = null; S.pk = null; S.freed = []; S.grab = null; S.lvh = AUTO() ? 1 : 0; }
    if (p.setup === 'read') { S.b = M.bench.init({ sub: p.sub, m: p.m, loss: 0 }); S.hist = [M.copy(S.b)]; S.rows = [{ t: 0, T: S.b.T }]; S.at = null; S.atQ = null; if (!AUTO()) p.W = 0; S.on = 0; S.off = 0; S.tags = {}; S.tg = null; S.go3 = AUTO(); }
    if (p.setup === 'plateau') { const half = { melting: { melted: 0.5 }, warm: { T0: 40 }, boiling: { T0: 100 } }[p.sub4 === 'stearic' && p.at !== 'melting' ? 'melting' : p.at]; S.q = M.bench.init(Object.assign({ sub: p.sub4, m: p.m4 }, half)); S.q0 = M.copy(S.q); S.w4 = p.grains === 'hand' ? fresh(S, 'ph', Object.assign({ state: 'solid', T: 0.38, seed: 9, g: 0.10 }, BOX)) : p.at !== 'melting' && p.sub4 === 'water' ? fresh(S, p.at, Object.assign({ state: 'liquid', T: p.at === 'warm' ? 0.56 : 0.60, seed: 9, g: 0.10 }, BOX)) : fresh(S, 'ps', Object.assign({ seed: 9 }, BOX), WIN.half); S.rows = [{ t: 0, T: S.q.T }]; S.hand4 = [0, 0]; S.given = []; S.in4 = AUTO() || p.W4 === 0 || p.grains === 'hand'; S.off4 = !S.in4; S.arm = p.W4 > 0 && S.in4 ? 0 : 1; S.gx = null; }
    if (p.setup === 'predict') { S.took = null; if (!AUTO()) p.go = 0; S.nfWas = p.nf; S.c = M.cell.init(cellP(p)); S.rows = [{ t: 0, T: S.c.T }]; }
    if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -Math.PI / 2, phi: 0.3, dist: 0.9, target: [0, 0, 0.1], fov: 0.72 }); S.cam.minDist = 0.2; S.cam.maxDist = 6; S.camFor = p.setup; }
  }

  /* tab 3: was the beaker, at the “?”, in the state the grey line shows? */
  const wantQ = p => { const G1 = stripOf(p); return G1.at(G1.marks[MARK[p.strip]]).what; }, hitQ = S => S.atQ != null && S.atQ === wantQ(S.p);
  function step(S, dt) {
    const p = S.p; S.ta += dt;
    if (p.setup === 'motion') {
      const w = S.w, R = RANGE[p.state], k = TKEY[p.state]; if (S.shake > 0.01) { S.Tc = Math.min(R[1], S.Tc + S.shake * dt * 30); p[k] = Math.round(S.Tc); S.shake *= Math.exp(-dt * 3); } else if (S.cold > 0.5) { S.Tc = Math.max(R[0], S.Tc - dt * 22); p[k] = Math.round(S.Tc); } else S.Tc += clamp(tgt(p) - S.Tc, -dt * 14, dt * 14);
      if (p.snap && !S.exp) { p.snap = false; w.ran = 0; S.exp = { t: 0, fr: [], Tc: S.Tc, state: p.state, n: w.N }; }
      const e = S.exp, cut = e ? Math.ceil(dt * 60 - 1e-6) : 1, bath = { T: WIN.fromC(S.Tc, p.state), shake: clamp(S.shake, 0, 1), track: !!e };              // while the shutter is open the model never skips and is looked at 60 times a second, whatever the computer does
      for (let q = 0; q < cut && (!e || S.exp); q++) { WIN.step(w, bath, dt / cut); if (e) { e.t += dt / cut; const a = new Array(w.N * 2); for (let i = 0; i < w.N; i++) { a[2 * i] = w.x[i]; a[2 * i + 1] = w.y[i]; } e.fr.push(a); if (e.t >= p.expo - 1e-6) { e.id = (S.pid = (S.pid || 0) + 1); e.L = [w.Lx, w.Ly]; e.F = followed(w).slice(); e.ran = w.ran; e.Tc = S.Tc; S.photos.push(e); if (S.photos.length > 3) S.photos.shift(); S.exp = null; if (Math.abs(e.Tc - START[p.state]) > 15) earn(S, 'motion'); } } }
      if (!S.kv || S.kv.length !== w.N) S.kv = new Array(w.N).fill(1); { const u = 2 * WIN.fromC(START[p.state], p.state), a = 1 - Math.exp(-dt / 0.35); for (let i = 0; i < w.N; i++) S.kv[i] += ((w.vx[i] * w.vx[i] + w.vy[i] * w.vy[i]) / u - S.kv[i]) * a; }
    }
    if (p.setup === 'forces') {
      const busy = w => w.sh.s < 0.90 && w.sh.s > 0.30; if (p.view === 'heat') S.Th = Math.min(1.45, S.Th + dt * (busy(S.A) || busy(S.B) ? 0.018 : 0.060) * S.lvh); [S.A, S.B].forEach(w => { WIN.step(w, { T: S.Th }, dt); locked(w, dt); });          // a melting tray drinks up the plate’s energy, so the plate climbs slowly then
      if (S.mA == null && S.A.sh.s < 0.40) S.mA = S.Th; if (S.mB == null && S.B.sh.s < 0.40) S.mB = S.Th; if (p.view === 'heat' && (S.mA != null && S.mB != null || S.Th >= 1.449)) earn(S, 'forces');
      if (S.pk && S.pk.i != null) { const w = S[S.pk.tr]; if (!S.pk.free) S.pk.peak = Math.max(S.pk.peak || 0, w.gauge || 0); if (!S.pk.free && WIN.free(w, S.pk.i) && S.pk.was > 0) { S.pk.free = true; S.freed.push({ was: S.pk.was, peak: S.pk.peak, tr: S.pk.tr }); S.tries.push({ was: S.pk.was, peak: S.pk.peak, free: true, tr: S.pk.tr }); } }
    }
    if (p.setup === 'read') {
      if (S.held === 'finger') return; if (S.at != null) { S.at = Math.min(S.hist.length - 1, S.at + dt * 6); if (S.at >= S.hist.length - 1) S.at = null; return; }
      const G1 = stripOf(p), b = S.b, end = G1.end * 1.02; if (p.W !== 0) S.go3 = true; if (S.go3 && b.t < end && !b.done) { const W = p.W, d = dt * p.sp; M.bench.step(b, { W }, d); S.rows.push({ t: b.t, T: b.probe }); if (S.rows.length > 4000) S.rows.splice(1, 800); if (b.t - S.hist[S.hist.length - 1].t >= G1.end / 160) S.hist.push(M.copy(b)); const e = Math.abs(b.probe - G1.at(b.t).T); S.dev = e; if (e < 3) S.on += d; else S.off += d; if (S.atQ == null && b.t > G1.marks[MARK[p.strip]]) S.atQ = b.what; if (S.atQ != null && hitQ(S)) earn(S, 'read'); }
    }
    if (p.setup === 'plateau') {
      const heat = p.grains === 'heater', W = heat ? p.W4 * (1 - S.arm > 0.5 ? 1 : 0) : 0, q = S.q; S.arm += ((S.off4 ? 1 : 0) - S.arm) * Math.min(1, dt * 6); if (S.in4 && S.ts < 180) { const d = dt * 4; M.bench.step(q, { W }, d); S.ts += d; S.rows.push({ t: S.ts, T: q.probe }); }
      const w = S.w4; if (!heat) WIN.step(w, {}, dt); else if (q.what === 'sl') WIN.share(w, q.solid / q.m, dt); else WIN.step(w, { T: w.T + (W > 0 ? 0.002 : -0.0005), Tmax: 0.7 }, dt); locked(w, dt);        // the window melts in step with the beaker
      if (S.ts > 30 && heat && p.went === 'apart') earn(S, 'plateau');
      S.given.forEach(g1 => { g1.t += dt; if (g1.done) return; WIN.watch(w, g1); if (g1.t > WIN.GRAIN_T) { g1.done = true; g1.kind = WIN.fate(g1); S.hand4[g1.kind === 'apart' ? 1 : 0]++; } });
    }
    if (p.setup === 'predict' && !p.go) {
      if (S.c.t > 0) { setup(S); S.took = p.card; } const A = typeof window !== 'undefined' && window.__R && window.__R.ask, C = M.curve(cellP(p)), a = C.pts[0].T, b = C.pts[C.pts.length - 1].T;
      if (S.took !== p.card && A && A.key === 'predict' && typeof A.guess === 'number' && p.card !== 'x') { S.took = p.card; p.nf = A.guess; }                    // the guess above the stage becomes the first drawing
      if (S.nfWas !== p.nf) { S.nfWas = p.nf; for (let i = 0; i < p.nf; i++) p['f' + (i + 1)] = Math.round(a + (b - a) * (i + 1) / (p.nf + 1)); }
    }
    if (p.setup === 'predict' && p.go) { const c = S.c, C = M.curve(cellP(p)); if (!c.done) { const d = Math.min(dt * C.end / 26, C.end); M.cell.step(c, { P: p.P5 }, d); S.rows.push({ t: c.t, T: c.T }); if (S.rows.length > 3000) S.rows.splice(1, 600); } else earn(S, 'predict'); }
  }
  /* ============================================================
     THE STAGES
     ============================================================ */
  const BG = '#141A24', SANS = '"IBM Plex Sans",sans-serif', INK = '#1D2530', RED = '#D8322E', SIGN = 'a model: round particles, one layer, slow motion', MODELN = { solid: 'a model solid', liquid: 'a model liquid', gas: 'a model gas' };
  function along(S, e, a, b) { const G = window.GL3, p = G.at(S, a), q = G.at(S, b), dx = q.x - p.x, dy = q.y - p.y; return ((e.x - p.x) * dx + (e.y - p.y) * dy) / Math.max(1e-6, dx * dx + dy * dy); }
  /* a point of a tilted board under the pointer: solved from three of its corners and one correction for depth */
  function onBoard(S, e, f) { const G = window.GL3; let u = 0.5, v = 0.5; for (let k = 0; k < 8; k++) { const a = G.at(S, f(u, v)), b = G.at(S, f(u + 0.01, v)), c = G.at(S, f(u, v + 0.01)), m = [(b.x - a.x) * 100, (c.x - a.x) * 100, (b.y - a.y) * 100, (c.y - a.y) * 100], D = m[0] * m[3] - m[1] * m[2]; if (Math.abs(D) < 1e-6) break; const X = e.x - a.x, Y = e.y - a.y; u += clamp((X * m[3] - Y * m[1]) / D, -1, 1); v += clamp((m[0] * Y - m[2] * X) / D, -1, 1); } return [u, v]; }
  const ICEC = '#E6F4FF', LIQC = '#3F8FE0', BALL = '#7FB4E8', FOL = ['#B04DFF', '#FFB03A', '#4FD08A'];
  const followed = w => { if (w._f) return w._f; const c = [w.Lx * 0.5, w.Ly * 0.5], P = [[-0.27, 0.05], [0.02, 0.22], [0.27, -0.12]].map(q => WIN.pick(w, c[0] + q[0] * w.Lx, c[1] + q[1] * w.Ly)); return (w._f = P); };

  /* ---- 1 · be the heater ---- */
  /* where things stand: side by side on a wide stage, one above the other on a phone */
  let NAR = false, TX1, TY1, PH1, BT1, DI1, DLB, LVB, RX3, RP3, LY3, BX3, BS3, BX4, BS4, CX4, TX4, TP4, CP4, GP4, RX5, CX5, LX5;
  function lay(n) {
    NAR = n; [TX1, TY1, BT1, DI1] = n ? [0.004, 0.060, [0.030, -0.285], [-0.140, -0.285]] : [-0.178, 0.030, [0.2555, 0.060], [0.110, -0.130]];
    PH1 = n ? { w: 0.122, cap: 0.036, at: [[-0.132, -0.150, 0.014], [0, -0.150, 0.014], [0.132, -0.150, 0.014]], tilt: 0.42 } : { w: 0.160, cap: 0.030, tilt: 0.36, at: [[-0.0835, 0.145], [0.0835, 0.145], [-0.0835, 0.004]], board: [0.180, 0.075, 0.012] };
    DLB = n ? [0.148, -0.120, 1.15] : [0.205, -0.105, 1.35]; LVB = n ? [0.018, -0.120, 1.35] : [0.094, -0.105, 1.25]; [RX3, BX3, RP3, LY3, BS3] = n ? [0, -0.120, [0.150, 0.125], -0.160, 1.45] : [0.095, -0.222, [0.050, 0], -0.120, 1.95];
    [BX4, CX4, TX4, BS4] = n ? [-0.120, 0.030, 0.066, 1.45] : [-0.212, -0.068, 0.155, 1.85]; TP4 = n ? [0.090, 0.155] : [0.030, 0]; CP4 = n ? [-0.030, 0.130] : [0.020, 0.205]; GP4 = n ? [0.155, -0.075] : [0.155, -0.120]; [RX5, CX5, LX5] = n ? [0.062, -0.165, 0.135] : [0.090, -0.215, 0.225];
  }
  lay(false);
  /* the long exposure: every particle writes its own path in light */
  function trails(x, W, H, e, w) {
    const ch = H * PH1.cap / (PH1.w * w.Ly / w.Lx + PH1.cap); H -= ch; x.fillStyle = '#F4F1E8'; x.fillRect(0, H, W, ch); x.fillStyle = '#04070E'; x.fillRect(0, 0, W, H); x.textAlign = 'center'; x.textBaseline = 'middle'; if (!e || !e.fr.length) { x.fillStyle = '#8FA3C4'; x.font = '600 ' + W * 0.105 + 'px ' + SANS; x.fillText('no photo yet', W / 2, H / 2); return; } const kx = W / (e.L ? e.L[0] : w.Lx), ky = H / (e.L ? e.L[1] : w.Ly), F = e.F || followed(w); x.save(); x.beginPath(); x.rect(0, 0, W, H); x.clip(); x.globalCompositeOperation = 'lighter'; x.lineCap = x.lineJoin = 'round';
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < e.n; i++) { const f = F.indexOf(i), col = f >= 0 ? FOL[f] : '#5F9BE8'; x.strokeStyle = col; x.globalAlpha = pass ? 0.85 : 0.22; x.lineWidth = (pass ? f >= 0 ? 3.4 : 2 : 7) * W / 900; x.beginPath(); e.fr.forEach((a, j) => { const X = a[2 * i] * kx, Y = H - a[2 * i + 1] * ky; j ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.stroke(); }
    // one followed particle, enlarged, in the corner
    { const i = F[1], k = e.state === 'solid' ? 7 : e.state === 'liquid' ? 2.4 : 1, R = H * 0.27, X0 = W - R - H * 0.05, Y0 = H - R - H * 0.05; if (k > 1) { let mx = 0, my = 0; e.fr.forEach(a => { mx += a[2 * i] / e.fr.length; my += a[2 * i + 1] / e.fr.length; }); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = '#0B1424'; x.strokeStyle = FOL[1]; x.lineWidth = W * 0.006; x.beginPath(); x.arc(X0, Y0, R, 0, TAU); x.fill(); x.stroke(); x.save(); x.clip(); x.strokeStyle = '#FFD08A'; x.lineWidth = W * 0.0065; x.beginPath(); e.fr.forEach((a, j) => { const X = X0 + (a[2 * i] - mx) * kx * k, Y = Y0 - (a[2 * i + 1] - my) * ky * k; j ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.stroke(); x.restore(); } }
    x.restore(); x.fillStyle = '#10151D'; x.font = '800 ' + ch * 0.44 + 'px ' + SANS; x.fillText(e.id ? MODELN[e.state].replace('a model ', '') + ', ' + f0(e.Tc) + ' °C' : 'shutter open…', W / 2, H + ch * 0.27, W * 0.96); if (e.ran) x.fillText('ran ' + f0(e.ran) + ' ball widths', W / 2, H + ch * 0.74, W * 0.96);
  }
  const speedOf = C => Math.round(M.speed.rms(C) / 10) * 10;
  const PALE = ['#285C9C', '#3A76BC', '#5592D6', '#7FB4E8', '#A9D0F4', '#D2E8FC', '#F4FAFF'], paleOf = v => PALE[clamp(Math.floor(v * 3.2), 0, 6)];            // slow … fast
  function drawMotion(S, g) {
    const p = S.p, G = window.GL3, nar = g.w < 640, w = S.w;
    const sc = G.scene(S, 'motion' + p.state + (nar ? 'n' : ''), K => {
      const A = window.A3_7B, T = K.T; K.lab({ w: 1.6, d: 0.9, room: 0.62 }); A.mat(K, 0.82, 0.42, { at: [0, 0.01, -0.0055], colour: '#5E6B78' }); const tr = A.ballTray(K, { w: 0.300, nx: w.Lx, ny: w.Ly, at: [TX1, TY1, nar ? 0.062 : 0] }), H = tr.h; if (nar) K.box([0.330, 0.090, 0.062], 'wood', { at: [TX1, TY1 + 0.025, 0.031], bevel: 0.003, m: { color: '#A9743F' } });
      // the floor plate the student shakes, and the cold block at the side
      const plate = K.group({ in: tr.face }); K.box([0.292, 0.012, 0.006], 'brass', { in: plate, at: [0, 0, 0.0015] }); K.rod([0.140, -0.004, 0.0015], [0.146, -0.022, 0.0015], 0.004, 'brass', { in: plate }); K.sphere(0.0085, 'gloss', { in: plate, at: [0.147, -0.026, 0.0015], m: { color: RED } }); const cold = K.group({ in: tr.face }); K.box([0.020, 0.018, H * 0.74], 'aluminium', { in: cold, at: [0, 0, H / 2], m: { color: '#8FC6EE' } }); K.sphere(0.0075, 'gloss', { in: cold, at: [-0.018, -0.006, H / 2], m: { color: '#2F7FD9' } });
      // three photos of one size, so that they can be compared; the newest is on the right or below
      const pw = PH1.w, ph = pw * w.Ly / w.Lx + PH1.cap, pic = (par, x, z) => { K.box([pw + 0.007, 0.004, ph + 0.007], 'paper', { in: par, at: [x, 0.0024, z + ph / 2], bevel: 0.0008, m: { color: '#F4F1E8' } }); return K.screen(pw, ph, { in: par, at: [x, -0.0004, z + ph / 2], rot: [Math.PI / 2, 0, 0], px: 900 }); }; let P;
      const btn = K.group(); if (nar) { P = PH1.at.map(a => { const f = K.group({ at: a }); f.rotation.x = -PH1.tilt; K.box([pw + 0.012, 0.006, ph + 0.012], 'wood', { in: f, at: [0, 0.0072, ph / 2], bevel: 0.002, m: { color: '#2B2F36' } }); return pic(f, 0, 0); }); btn.position.set(BT1[0], BT1[1], 0.007); }
      else { const f = K.group({ at: PH1.board }); f.rotation.x = -PH1.tilt; K.box([0.350, 0.010, 0.292], 'wood', { in: f, at: [0, 0.0100, 0.142], bevel: 0.003, m: { color: '#3A424E' } }); K.box([0.358, 0.030, 0.012], 'wood', { at: [PH1.board[0], PH1.board[1], 0.006], bevel: 0.002, m: { color: '#2B2F36' } }); P = PH1.at.map(a => pic(f, a[0], a[1])); f.add(btn); btn.position.set(0.0835, 0.004, 0.070); btn.rotation.x = Math.PI / 2; }
      K.box([0.084, 0.056, 0.014], 'plastic', { in: btn, at: [0, 0, 0.007], m: { color: '#1F2632' }, bevel: 0.004 }); K.cyl(0.021, 0.010, 'chrome', { in: btn, at: [-0.014, 0, 0.013] }); K.cyl(0.0165, 0.003, 'glass', { in: btn, at: [-0.014, 0, 0.022], m: { color: '#24406A', opacity: 0.9 } }); K.cyl(0.0085, 0.008, 'gloss', { in: btn, at: [0.026, 0.010, 0.013], m: { color: RED } });
      // the real thing the window stands for
      const dish = K.group({ at: [DI1[0], DI1[1], 0] }); dish.scale.setScalar(nar ? 1 : 1.12); if (p.state === 'solid') { K.lathe([[0, 0.001], [0.026, 0.0014], [0.034, 0.006], [0.0355, 0.006], [0.027, 0], [0, 0]].reverse(), 'ceramic', { in: dish, m: { side: T.DoubleSide, color: '#33485E' } }); K.mesh(new T.RoundedBoxGeometry(0.028, 0.028, 0.026, 4, 0.004), 'ice', { in: dish, at: [0, 0, 0.0155], m: { opacity: 0.55 } }); K.mesh(new T.IcosahedronGeometry(0.0085, 1), 'matt', { in: dish, at: [0, 0, 0.0155], cast: false, m: { color: '#FFFFFF', transparent: true, opacity: 0.5 } }); } else { const b = p.state === 'liquid' ? K.beaker(0.024, 0.056, { in: dish }) : K.roundFlask(0.024, 0.026, { in: dish, at: [0, 0, 0.003] }); if (p.state === 'liquid') b.fill(0.036, '#8CC9EE', 0.4); else { A.bung(K, 0.0088, { in: dish, at: [0, 0, 0.076] }); K.mesh(new T.TorusGeometry(0.014, 0.0035, 8, 30), 'rubber', { in: dish, at: [0, 0, 0.003] }); } } A.card(K, 0.074, 0.024, [{ solid: 'ice', liquid: 'water', gas: 'steam, sealed' }[p.state]], { in: dish, at: nar ? [0, -0.056, 0] : [0.082, 0, 0] });
      const m = nar ? null : K.meter('TEMPERATURE', { at: [-0.248, -0.128, 0], w: 0.124, h: 0.064 }), m2 = nar ? null : K.meter('TYPICAL SPEED', { at: [-0.082, -0.128, 0], w: 0.146, h: 0.064 }); const fol = followed(S.w);
      return s => { const q = s.w, off = [0.004 * s.shake * Math.sin(s.ta * 60), 0.006 * s.shake * Math.sin(s.ta * 47)], kv = s.kv || []; tr.put(q, i => { const f = s.p.follow ? fol.indexOf(i) : -1; return f >= 0 ? FOL[f] : paleOf(kv[i] == null ? 1 : kv[i]); }); plate.position.set(off[0], 0, off[1]); cold.position.x = -0.150 - 0.016 - 0.030 * (1 - s.cold); if (m) { m.show(f0(s.Tc), '°C', '#FFB27A'); m2.show(String(speedOf(s.Tc)), 'm/s', '#8FD0FF'); } s._btn1 = btn; s._T3 = T; const L = shots(s); P.forEach((f, i) => { const e = L[i]; f.paint(e ? (e.id || 'x') + '|' + e.fr.length : 'none', (x, W, H1) => trails(x, W, H1, e, q)); }); s._tr1 = tr; };
    }, { focus: [0, 0, 0.1], radius: 0.45, env: 0.5, frame: [[-0.362, -0.158, 0.0], [0.360, 0.07, 0.272]], frameN: [[-0.200, -0.375, 0.0], [0.202, 0.07, 0.262]], view: { theta: -Math.PI / 2, phi: 0.32 } });
    G.draw(g, S, sc, { bg: BG }); if (!sc) return; const tr = S._tr1, pl = tr.world(w.Lx * (0.5 + 0.147 / 0.300), 0.3, 0.030), cb = tr.world(-2.6 - 4 * (1 - S.cold), w.Ly / 2, 0.006), V = new S._T3.Vector3(0.026, 0.010, 0.024); S._btn1.updateWorldMatrix(true, false); S._btn1.localToWorld(V); const bt = [V.x, V.y, V.z]; G.handle(g, S, pl, 'shake', { r: nar ? 12 : 14 }); G.handle(g, S, cb, 'cold', { r: nar ? 11 : 13 }); G.handle(g, S, bt, 'shutter', { r: nar ? 11 : 13 });
    G.labels(g, S, [!nar && { at: pl, text: 'shake', side: 'b', r: 14 }, !nar && { at: cb, text: 'cold block', side: 't', r: 12 }, !nar && { at: bt, text: 'take a photo', side: 'b', r: 14 }], {});
    const v0 = START[p.state], d = S.Tc - v0, slow = '130 billion times slower than life';
    kit().header(g, S.exp ? 'The shutter is open: every particle is writing its own path in light' : S.shake > 0.05 ? 'You are shaking energy in: ' + f0(S.Tc) + ' °C and climbing' : S.cold > 0.5 ? 'The cold block is taking energy out: ' + f0(S.Tc) + ' °C' : Math.abs(S.Tc - tgt(p)) > 0.6 ? (tgt(p) > S.Tc ? 'Warming' : 'Cooling') + ' to ' + f0(tgt(p)) + ' °C: now ' + f0(S.Tc) + ' °C' : S.Tc >= RANGE[p.state][1] - 0.6 && p.state !== 'gas' ? f0(S.Tc) + ' °C: any more and it would start to ' + (p.state === 'solid' ? 'melt. That is tab 4' : 'boil') : S.Tc <= RANGE[p.state][0] + 0.6 && p.state !== 'solid' ? f0(S.Tc) + ' °C: any colder and it would start to ' + (p.state === 'liquid' ? 'freeze' : 'turn to liquid') : 'At ' + f0(S.Tc) + ' °C: typically ' + speedOf(S.Tc) + ' m/s' + (Math.abs(d) > 2 ? (d < 0 ? ', slower than before' : ', faster than before') : ''), Cap(MODELN[p.state]) + ': round balls, one layer, about ' + slow + ' · paler = faster at this moment');
  }
  const shots = S => S.photos.concat(S.exp && S.exp.fr.length > 3 ? [S.exp] : []).slice(-3);
  /* ---- 2 · pull one off ---- */
  const TXA = -0.160, TXB = 0.160, deg = T => Math.round(T * 100);
  const ORD = [['iwn', 'iron, water, nitrogen'], ['nwi', 'nitrogen, water, iron'], ['wni', 'water, nitrogen, iron']];
  function drawForces(S, g) {
    const p = S.p, G = window.GL3, nar = g.w < 640, W0 = 0.290;
    const sc = G.scene(S, 'forces' + (nar ? 'n' : ''), K => {
      const A = window.A3_7B; K.lab({ w: 1.6, d: 0.9, room: 0.62 }); A.mat(K, 0.82, 0.42, { at: [0, 0.01, -0.0055], colour: '#5E6B78' }); const tr = [TXA, TXB].map((x, i) => A.ballTray(K, { w: nar ? 0.400 : W0, nx: S.A.Lx, ny: S.A.Ly, at: nar ? [0, 0.030, i ? 0.020 : 0.325] : [x, 0.030, 0.026], tilt: nar ? 0.18 : undefined, metal: true, max: 170 })); if (nar) K.box([0.500, 0.022, 0.650], 'plastic', { at: [0, 0.128, 0.325], m: { color: '#E4E2DB' }, bevel: 0.005 }); else K.box([0.660, 0.170, 0.022], 'plastic', { at: [0, 0.060, 0.011], m: { color: '#E4E2DB' }, bevel: 0.005 }); const hot = K.box(nar ? [0.492, 0.004, 0.640] : [0.640, 0.150, 0.004], 'ceramic', { at: nar ? [0, 0.115, 0.320] : [0, 0.060, 0.024], m: { color: '#3A3F47', emissive: '#C22A08', emissiveIntensity: 0 } });
      const m = K.meter('HOT PLATE', nar ? { at: [-0.135, -0.115, 0], w: 0.166, h: 0.088 } : { at: [-0.066, -0.112, 0], w: 0.150, h: 0.070 }), gg = K.meter('YOUR PULL', nar ? { at: [-0.135, -0.115, 0], w: 0.166, h: 0.088 } : { at: [-0.066, -0.112, 0], w: 0.150, h: 0.070 }), dial = K.group({ at: [DLB[0], DLB[1], 0] }); dial.scale.setScalar(DLB[2]); K.box([0.120, 0.060, 0.034], 'plastic', { in: dial, at: [0, 0, 0.017], m: { color: '#E9E6DE' }, bevel: 0.005 }); const face = K.screen(0.112, 0.052, { in: dial, at: [0, 0, 0.0346], px: 900, lit: false, clear: true }); face.paint('f', (x, W, H) => { x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * 0.23 + 'px ' + SANS; [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].forEach(v => { const a = -2.3 + 4.6 * (v - 0.5) / 1.5, r = H * 0.44; x.fillText({ 0.5: '½', 1: '1', 1.5: '1½', 2: '2' }[v] || '·', W / 2 + r * Math.sin(a), H * 0.52 - r * Math.cos(a)); }); x.font = '700 ' + H * 0.21 + 'px ' + SANS; x.textAlign = 'left'; x.fillText('B’s', W * 0.02, H * 0.34); x.fillText('pull', W * 0.02, H * 0.62); }); const kn = K.group({ in: dial, at: [0, 0, 0.034] }); K.cyl(0.0125, 0.013, 'plastic', { in: kn, m: { color: '#2B3444' } }); K.box([0.0028, 0.011, 0.002], 'gloss', { in: kn, at: [0, 0.006, 0.0135], m: { color: RED } });
      const lv2 = K.group({ at: [LVB[0], LVB[1], 0] }); lv2.scale.setScalar(LVB[2]); K.box([0.032, 0.052, 0.020], 'plastic', { in: lv2, at: [0, 0, 0.010], m: { color: '#2B3444' }, bevel: 0.004 }); K.rod([0, 0.004, 0.018], [0, 0.004, 0.092], 0.0022, 'chrome', { in: lv2 }); K.box([0.012, 0.010, 0.004], 'castIron', { in: lv2, at: [0, 0.004, 0.092], bevel: 0.001 }); const kn2 = K.sphere(0.0098, 'gloss', { in: lv2, at: [0, 0.004, 0.026], m: { color: RED } }); const spring = K.track(26, '#FFD36B', { alpha: 0.9 }), tip = K.sphere(0.0052, 'gloss', { m: { color: '#FFD36B', emissive: '#FFB000', emissiveIntensity: 0.4 } }); if (!nar) A.goggles(K, { at: [0.40, 0.19, 0], rot: [0, 0, -0.3] });
      return s => { const k = s.pk; tr.forEach((q, i) => { const w = i ? s.B : s.A, me = k && k.i != null && k.tr === (i ? 'B' : 'A') ? k.i : -1; const lk = s.p.view === 'heat' && w._lk; q.put(w, j => j === me ? '#FF9A3A' : lk ? (lk[j] > 0.5 ? (i ? '#D5F6E6' : ICEC) : i ? '#2FA277' : LIQC) : i ? '#7FD0B0' : BALL); }); m.visible = s.p.view === 'heat'; gg.visible = !m.visible; m.show(String(deg(s.Th)), '', '#FFB27A'); lv2.visible = s.p.view === 'heat'; kn2.position.z = 0.026 + 0.058 * (s.lvh || 0); hot.material.emissiveIntensity = 0.9 * smooth(0.5, 1.4, s.Th); const w1 = k && s[k.tr]; gg.show(w1 && w1.finger ? w1.gauge.toFixed(1) : '0.0', '', '#FFD36B'); kn.rotation.z = -(-2.3 + 4.6 * (s.p.pull - 0.5) / 1.5); const f = w1 && w1.finger; spring.visible = tip.visible = !!f; if (f) { const q = tr[k.tr === 'B' ? 1 : 0], a = q.world(w1.x[k.i], w1.y[k.i], 0.004), b = q.world(f.x, f.y, 0.010); tip.position.set(b[0], b[1], b[2]); spring.set(Array.from({ length: 26 }, (_, i) => { const u = i / 25, z = Math.sin(u * 44) * 0.0022 * Math.sin(Math.PI * u); return [a[0] + (b[0] - a[0]) * u + z, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u + z]; })); } s._tr2 = tr; };
    }, { focus: [0, 0, 0.1], radius: 0.5, env: 0.5, frame: [[-0.318, -0.146, 0.0], [0.318, 0.07, 0.216]], frameN: [[-0.246, -0.170, 0.0], [0.246, 0.10, 0.650]], view: { theta: -Math.PI / 2, phi: nar ? 0.24 : 0.30 } });
    window.A3_7B.room(S, sc, p.view === 'heat' && S.mA != null && S.mB != null && Math.abs(p.pull - 1) > 0.01 ? 1 : 0, nar ? 0.20 : 0.10); G.draw(g, S, sc, { bg: BG }); if (!sc) return; const tr = S._tr2; [['A', S.A], ['B', S.B]].forEach(([k, w], i) => { if (p.view !== 'hand') return; for (let j = 0; j < w.N; j++) { const q = G.at(S, tr[i].world(w.x[j], w.y[j], 0.004)); if (q.ok) g.handle(q.x, q.y, 6, 'p' + k + j); } });
    if (S.pk && S[S.pk.tr].finger) { const f = S[S.pk.tr].finger; G.handle(g, S, tr[S.pk.tr === 'B' ? 1 : 0].world(f.x, f.y, 0.010), 'p' + S.pk.tr + S.pk.i, { r: 12 }); } G.handle(g, S, [DLB[0] + DLB[2] * 0.014 * Math.sin(-2.3 + 4.6 * (p.pull - 0.5) / 1.5), DLB[1] + DLB[2] * 0.014 * Math.cos(-2.3 + 4.6 * (p.pull - 0.5) / 1.5), 0.046 * DLB[2]], 'dial', { r: nar ? 11 : 13 }); if (p.view === 'heat') G.handle(g, S, [LVB[0], LVB[1] + 0.004 * LVB[2], (0.026 + 0.058 * S.lvh) * LVB[2]], 'plate', { r: nar ? 11 : 13 });
    const wd = (w, m) => m == null ? 'solid' : w.sh.g > 0.5 ? 'gas' : w.sh.g > 0.22 ? 'turning to gas' : 'liquid'; window.A3_7B.tag(g, S, tr[0].world(S.A.Lx * 0.5, S.A.Ly, 0), 'tray A: pull 1' + ' · ' + wd(S.A, S.mA), nar ? 9 : -31); window.A3_7B.tag(g, S, tr[1].world(S.B.Lx * 0.5, S.B.Ly, 0), 'tray B: pull ' + p.pull + ' · ' + wd(S.B, S.mB), nar ? 9 : -31); if (nar) window.A3_7B.tag(g, S, [DLB[0], DLB[1] - 0.030, 0.010], 'B’s pull', 6); G.labels(g, S, [!nar && p.view === 'heat' && S.lvh < 0.1 && { at: [0.088, -0.096, 0.026], text: 'push the hot plate up', side: 'r', r: 12 }], {});
    const k = S.pk, w = k && S[k.tr], hands = w && w.finger, nb = n => (n === 1 ? 'one neighbour' : ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][n] + ' neighbours'); const both = S.mA != null && S.mB != null;
    kit().header(g, p.view === 'hand' ? (k && k.free ? 'It is free: ' + nb(k.was) + ' held it, and it took a pull of ' + k.peak.toFixed(1) : hands ? 'It is held by ' + nb(k.was) + '. Your pull: ' + w.gauge.toFixed(1) + ' (1 = the most one neighbour can hold)' : k && k.was != null ? 'It snapped back: ' + nb(k.was) + ' held it' : 'Take hold of any particle and pull it away') : both ? (Math.abs(p.pull - 1) < 0.01 ? 'Both melted at about plate mark ' + deg(S.mA) : 'A melted at mark ' + deg(S.mA) + ', B at mark ' + deg(S.mB) + '. What does the pull have to do with it?') : S.mA != null ? 'Tray A melted at mark ' + deg(S.mA) + (S.A.sh.g > 0.22 ? ' and is now turning to gas' : '') + '. Tray B is still solid' : S.mB != null ? 'Tray B melted at mark ' + deg(S.mB) + (S.B.sh.g > 0.22 ? ' and is now turning to gas' : '') + '. Tray A is still solid' : S.lvh < 0.02 ? 'The hot plate is off. Push its lever up to heat both trays together' : 'Both trays warm together: plate mark ' + deg(S.Th),
      p.view === 'hand' ? 'your pull: 1 = the most that one neighbour can hold · a model: round balls in one layer that pull on each other' : 'pale = still locked in the pattern, dark = loose · plate marks are this model’s own scale, not °C');
    if (p.view === 'heat' && both && Math.abs(p.pull - 1) > 0.01) window.A3_7B.strip(g, S, { q: 'Iron melts at 1,538 °C, water at 0 °C, nitrogen at −210 °C. Weakest pull first:', opts: ORD, now: p.order, right: 'nwi', key: 'order', fold: true, say: p.order === 'nwi' ? 'In general, the hotter it must be to melt, the stronger the pull.' : 'Look at your trays: did the stronger pull melt first, or last?' });
  }

  /* ---- 3 · drive the curve ---- */
  const sheet = (x, W, H, o) => {                                     // squared paper with axes: o = { t1 (s), lo, hi }
    x.fillStyle = '#FBF7EA'; x.fillRect(0, 0, W, H); const m = o.t1 > 240, u = m ? 60 : 1, sx = [1, 2, 5, 10, 20, 30, 60].find(q => o.t1 / u / q <= 9) || 100, sy = [5, 10, 20, 50, 100].find(q => (o.hi - o.lo) / q <= 8) || 200, X = t => t / o.t1 * W, Y = T => H - (T - o.lo) / (o.hi - o.lo) * H; x.lineWidth = 1.4; x.strokeStyle = 'rgba(60,110,150,.22)'; x.beginPath(); for (let t = 0; t <= o.t1 / u; t += sx / 2) { x.moveTo(X(t * u), 0); x.lineTo(X(t * u), H); } for (let T = Math.ceil(o.lo / sy * 2) * sy / 2; T <= o.hi; T += sy / 2) { x.moveTo(0, Y(T)); x.lineTo(W, Y(T)); } x.stroke(); x.fillStyle = '#33475E'; x.font = '700 ' + H * 0.052 + 'px ' + SANS; x.textBaseline = 'middle'; x.textAlign = 'left'; for (let T = Math.ceil(o.lo / sy) * sy; T <= o.hi; T += sy) if (Y(T) > H * 0.04 && Y(T) < H * 0.93) x.fillText(f0(T) + (T + sy > o.hi ? ' °C' : ''), W * 0.008, Y(T) - H * 0.028); x.textAlign = 'center'; for (let t = sx; t < o.t1 / u * 0.97; t += sx) x.fillText(String(t) + (t + sx >= o.t1 / u * 0.97 ? (m ? ' min' : ' s') : ''), X(t * u), H * 0.965); return { X, Y };
  };
  const axes3 = p => { const G1 = stripOf(p); return { t1: G1.end * 1.04, lo: p.sub === 'water' ? -30 : 0, hi: p.sub === 'water' ? 80 : 120 }; };
  const WHATW = { s: 'only solid', sl: 'solid and liquid together', l: 'only liquid', lg: 'liquid turning to gas', g: 'only gas', sg: 'solid turning to gas' };
  /* three tags for the finished strip: what was in the student's own beaker along each part of the red line? */
  const TAGS = [['s', 'only solid'], ['sl', 'both together'], ['l', 'only liquid']], full3 = (S, G1) => S.b.t >= G1.end && (AUTO() || hitQ(S)), ownAt = (S, t) => { const H = S.hist; let i = 0; while (i < H.length - 1 && H[i + 1].t <= t) i++; return H[i]; }, tagGood = (S, G1, k) => { if (S.tags[k] == null) return false; const w = ownAt(S, S.tags[k]).what; return (w === 'lg' ? 'l' : w) === k; }, tagsOK = (S, G1) => full3(S, G1) && TAGS.every(q => tagGood(S, G1, q[0]));
  const SLOPES = [['less', 'Ice needs less energy per °C'], ['grew', 'A stronger heater'], ['pull', 'Ice pulls harder'], ['more', 'There was more ice']];
  function drawTags(S, g, R, ax, G1) {
    if (!full3(S, G1) || S.at != null) return; const p = S.p, G = window.GL3, nar = g.w < 640, c = g.ctx, w = nar ? 88 : 112, h = 24, y0 = g.h - (nar ? 60 : 62);
    if (tagsOK(S, G1) && p.sub === 'water' && +p.strip === 1) { const P1 = 2 * p.m, tw = c => 20 * c * p.m / P1;                      // strip 1 is drawn with 2 W for each gram
      window.A3_7B.strip(g, S, { q: 'Same heater, same ' + f0(p.m) + ' g: the ice took ' + f0(tw(M.SUB.water.cs)) + ' s to warm by 20 °C, the water ' + f0(tw(M.SUB.water.cl)) + ' s. Why?', opts: SLOPES, now: p.slope, right: 'less', key: 'slope', say: p.slope === 'less' ? 'That is why the line is steeper where there is only ice.' : 'The heater, the mass and the time are the same. What is different is the stuff.' }); }
    TAGS.forEach(([k, t], i) => { const on = S.tags[k], hold = S.tg && S.tg.k === k; let x, y; if (hold) { x = S.tg.x; y = S.tg.y; } else if (on != null) { const v = clamp((ownAt(S, on).probe - ax.lo) / (ax.hi - ax.lo), 0, 1), q = G.at(S, R.at(clamp(on / ax.t1, 0, 1), v)); x = q.x; y = q.y + (k === 'sl' ? 24 : -22); c.save(); c.strokeStyle = '#1D2530'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(x, y); c.stroke(); c.restore(); } else { x = g.w * 0.5 + (i - 1) * (w + 12); y = y0; }
      const ok = on != null && !hold ? tagGood(S, G1, k) : null; c.save(); c.fillStyle = ok === true ? '#1F6B3A' : ok === false ? '#8A2F28' : '#F6D64A'; c.strokeStyle = '#FFD36B'; c.lineWidth = 1.6; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, 6); c.fill(); c.stroke(); c.fillStyle = ok == null ? '#1D2530' : '#FFFFFF'; c.font = '700 ' + (nar ? 11 : 12.5) + 'px ' + SANS; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText((ok === false ? '✗ ' : ok ? '✓ ' : '') + t, x, y + 0.5, w - 6); c.restore(); if (!(tagsOK(S, G1))) g.handle(x, y, 15, 'tag' + k); });
  }
  function drawRead(S, g) {
    const p = S.p, G = window.GL3, nar = g.w < 640, G1 = stripOf(p), ax = axes3(p), b = S.at != null ? S.hist[Math.floor(S.at)] : S.b, mk = G1.marks[MARK[p.strip]], told = S.atQ != null, hit = hitQ(S), HAD = { s: 'only solid', sl: 'solid and liquid', l: 'only liquid', lg: 'boiling liquid' };
    const sc = G.scene(S, 'read' + p.sub + (nar ? 'n' : ''), K => {
      const A = window.A3_7B, T = K.T; K.lab({ w: 1.7, d: 0.9 }); A.mat(K, 0.82, 0.42, { at: [0, 0.01, -0.0055], colour: '#5E6B78' }); const R = A.recorder(K, { w: 0.400, h: 0.225, at: [RX3, RP3[0], RP3[1]] }), jk = nar ? 0.014 : 0.030, bk = A.meltBeaker(K, { at: [BX3, 0.010, jk], s: BS3, sub: p.sub });
      K.box([0.125 * BS3 / 1.95, 0.125 * BS3 / 1.95, jk], 'plastic', { at: [BX3, 0.010, jk / 2], m: { color: '#E9EDF0' }, bevel: 0.004 });
      // the insulating jacket is cut open at the front, with the cooling pipe inside it
      const arc = (pts, a, b) => { const q = new T.LatheGeometry(pts.map(z => new T.Vector2(z[0], z[1])), 40, a, b); q.rotateX(Math.PI / 2); return q; }; K.mesh(arc([[0.0345, 0], [0.0405, 0], [0.0405, 0.058], [0.0345, 0.058], [0.0345, 0]], Math.PI / 2 - 0.15, Math.PI + 0.30), 'foam', { in: bk, m: { color: '#3E5A7C', side: T.DoubleSide } }); [0.008, 0.018, 0.028, 0.038, 0.048].forEach(z => K.mesh(arc(Array.from({ length: 9 }, (_, q) => [0.0332 + 0.0011 * Math.cos(q * TAU / 8), z + 0.0011 * Math.sin(q * TAU / 8)]), Math.PI / 2, Math.PI), 'copper', { in: bk }));
      if (nar) K.box([0.440, 0.120, RP3[1]], 'wood', { at: [RX3, RP3[0] + 0.040, RP3[1] / 2], bevel: 0.004, m: { color: '#A9743F' } }); const el = A.element(K, 0.0085, 0.084, { in: bk, at: [-0.004, 0.002, 0.090] });
      const pt = [0.021, -0.013, 0.010], pr = K.probe(pt, [0.12, -0.03, 1], 0.112, { in: bk }), pw = bk.world(pr[0], pr[1], pr[2]), MP = nar ? [0.080, 0.030] : [BX3 - 0.004, -0.130], m = K.meter('TEMPERATURE', nar ? { at: [0.080, 0.030, 0], w: 0.170, h: 0.092 } : { at: [MP[0], MP[1], 0], w: 0.132, h: 0.066 }); K.cable(nar ? [pw, [pw[0] + 0.012, pw[1] - 0.004, pw[2] + 0.010], [BX3 + 0.070, -0.010, 0.09], [BX3 + 0.080, 0.010, 0.02], [0.000, 0.035, 0.02]] : [pw, [pw[0] + 0.012, pw[1] - 0.004, pw[2] + 0.010], [BX3 + 0.082, -0.030, 0.10], [BX3 + 0.080, -0.090, 0.012], [BX3 + 0.056, -0.112, 0.02]], '#2A2F38');
      // the lever: cooling to the left, heating to the right
      const L = K.group({ at: [RX3, LY3, 0] }); K.box([0.320, 0.056, 0.022], 'plastic', { in: L, at: [0, 0, 0.011], m: { color: '#DCD8CC' }, bevel: 0.004 }); const lf = K.screen(0.310, 0.026, { in: L, at: [0, -0.0138, 0.0222], px: 1500, lit: false, clear: true }); lf.paint('l', (x, W, H) => { x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * 0.62 + 'px ' + SANS; [[-200, 'cool 200'], [0, 'off'], [100, '100'], [200, '200'], [400, 'heat 400']].forEach(([v, t]) => x.fillText(t, clamp(W * lvU(v), W * 0.105, W * 0.895), H * 0.5)); }); K.box([0.290, 0.007, 0.003], 'castIron', { in: L, at: [0, 0.012, 0.0215] }); const kn = K.group({ in: L, at: [0, 0.010, 0.022] }); K.rod([0, 0, 0], [0, 0, 0.026], 0.003, 'chrome', { in: kn }); K.sphere(0.0092, 'gloss', { in: kn, at: [0, 0, 0.030], m: { color: RED } });
      const vh = 0.090, veil = K.group({ in: bk, at: [0, -0.037, 0] }); K.box([0.078, 0.0012, vh], 'paper', { in: veil, at: [0, 0, vh / 2], bevel: 0, m: { color: '#F6D64A' } }); const vt = K.screen(0.070, 0.060, { in: veil, at: [0, -0.0010, vh / 2], rot: [Math.PI / 2, 0, 0], px: 500, lit: false, clear: true }); vt.paint('v', (x, W, H) => { x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 ' + H * 0.7 + 'px ' + SANS; x.fillText('?', W / 2, H * 0.5); });
      return s => { const P = s.p, h = s.at != null ? s.hist[Math.floor(s.at)] : s.b, A3 = axes3(P), G2 = stripOf(P); veil.visible = !!s._veil; bk.put(h.solid, h.liquid, h.m0, s.ta, h.boiling ? 1 : 0);
        const W = s.at != null ? 0 : s.b.done ? 0 : P.W; el.on(W > 0 ? 0.25 + 0.75 * W / 400 : 0); m.show(f1(h.probe), '°C', '#FFB27A'); kn.position.x = (lvU(P.W) - 0.5) * 0.310; const u = h.t / A3.t1, v = (h.probe - A3.lo) / (A3.hi - A3.lo); R.pen(u, v);
        R.paint([P.strip, P.sub, P.m, s.rows.length, s.at == null ? '' : 'v', told2(s)].join(), (x, X, H) => { const a = sheet(x, X, H, A3), ln = (pts, c, w1) => { x.strokeStyle = c; x.lineWidth = w1; x.lineJoin = x.lineCap = 'round'; x.beginPath(); pts.forEach((r, i) => { i ? x.lineTo(a.X(r.t), a.Y(r.T)) : x.moveTo(a.X(r.t), a.Y(r.T)); }); x.stroke(); }; ln(G2.rows, 'rgba(120,130,145,.62)', 15); ln(s.rows, RED, 8); const mt = G2.marks[MARK[P.strip]], q2 = G2.at(mt); x.fillStyle = '#F6D64A'; x.strokeStyle = INK; x.lineWidth = 4; x.beginPath(); x.arc(a.X(mt), a.Y(q2.T), H * 0.045, 0, TAU); x.fill(); x.stroke(); x.fillStyle = INK; x.font = '800 ' + H * 0.062 + 'px ' + SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', a.X(mt), a.Y(q2.T) + 1); x.font = '700 ' + H * 0.056 + 'px ' + SANS; x.textAlign = 'right'; x.fillStyle = '#4A5665'; x.fillText('grey: the line to follow', X * 0.985, H * 0.07); }); s._R3 = R; s._bk3 = bk; };
    }, { focus: [0, 0, 0.1], radius: 0.5, frame: [[-0.300, -0.165, 0.0], [0.315, 0.08, 0.262]], frameN: [[-0.212, -0.245, 0.0], [0.212, 0.13, 0.385]], view: { theta: -Math.PI / 2, phi: 0.30 } });
    S._veil = false; window.A3_7B.room(S, sc, S.at == null && full3(S, G1) ? 1 : 0, 0.11); G.draw(g, S, sc, { bg: BG }); if (!sc) return; const R = S._R3, u = b.t / ax.t1, v = clamp((b.probe - ax.lo) / (ax.hi - ax.lo), 0, 1); G.handle(g, S, [RX3 + (lvU(p.W) - 0.5) * 0.310, LY3 + 0.010, 0.052], 'lever', { r: nar ? 13 : 15 }); if (S.b.t > 5) G.handle(g, S, R.at(u, v), 'finger', { r: nar ? 9 : 11 });
    G.labels(g, S, [!nar && S.b.t < 8 && { at: [RX3 + (lvU(p.W) - 0.5) * 0.310, LY3 + 0.010, 0.052], text: 'push the lever', side: 'r', r: 13 }], {});
    const near = S.dev < 3, W = p.W;
    kit().header(g, S.at != null ? 'Back at ' + clock(b.t) + ': ' + WHATW[b.what] + ', ' + f1(b.probe) + ' °C' : S.b.t < 1 && W === 0 ? 'The pen is waiting. Push the lever and follow the grey line' : told && !hit ? 'At the “?” your beaker held ' + HAD[S.atQ] + ', not what the grey line shows' : S.b.t >= G1.end ? tagsOK(S, G1) ? 'All three tags are right. Slide your finger along the red line to check' : S.held && S.held.slice(0, 3) === 'tag' ? 'Drop the tag on the part of the line it fits' : 'The strip is full. Put each tag on a part of the line that it fits' : b.what === 'sl' ? (W > 0 ? 'The coil is heating at ' + f0(W) + ' W, and the pen runs flat at ' + f1(b.T) + ' °C' : W < 0 ? 'Cooling at ' + f0(-W) + ' W, and the pen runs flat at ' + f1(b.T) + ' °C' : told ? 'Heater off, ' + f0(b.solid) + ' g of solid left at ' + f1(b.T) + ' °C' : 'Heater off, and the pen runs flat at ' + f1(b.T) + ' °C') : near ? 'On the line at ' + f1(b.probe) + ' °C' : b.probe > G1.at(b.t).T ? 'The pen is above the grey line' : 'The pen is below the grey line',
      told && !hit && S.at == null ? 'Put a finger on the red pen, slide back to before the “?”, then drive on from there with the lever' : (nar ? 'beaker drawn about twice its size · ' : '') + f0(p.m) + ' g of ' + M.SUB[p.sub].name + ' · on the line for ' + f0(S.on + S.off > 1 ? 100 * S.on / (S.on + S.off) : 0) + ' % of the way · ' + p.sp + ' times real speed' + (nar ? '' : ' · beaker drawn about twice its size'));
    drawTags(S, g, R, ax, G1);
  }
  const told2 = s => s.atQ != null ? 1 : 0, lvU = W => (W + 200) / 600 * 0.90 + 0.05, clock = s => s < 100 ? f0(s) + ' s' : Math.floor(s / 60) + ' min ' + f0(s % 60) + ' s';

  /* ---- 4 · heat on, then what? ---- */
  const HD4 = n => n ? { t: [0.010, 0.090, 0.140], w: 0.380, m: [-0.110, -0.110, 0], c: [0.030, -0.045, 0], ch: 0.112 } : { t: [0.075, 0.030, 0], w: 0.390, m: [-0.215, -0.110, 0], c: [-0.220, 0.030, 0], ch: 0.205 };         // the bench of grains: no beaker, a large window
  const beadJ = S => S.q0 && S.q0.what === 'sl' ? (S.p.m4 > 60 ? 200 : 100) : 500;             // melting takes far less energy than boiling, so its beads are smaller change; the size is always told
  /* while a state warms the particle window shows about 0.42 of each grain moving and 0.57 loosening the pulls; on a flat part all of it pulls apart */
  const purse = S => { const q = S.q, w = Math.max(0, q.warmed), a = Math.max(0, q.apart); const B = beadJ(S); return S.p.grains === 'hand' ? S.hand4.slice() : [0.42 * w / B, (a + 0.58 * w) / B]; };
  const WENT = [['room', 'Into the room'], ['apart', 'Pulling particles apart'], ['faster', 'Making them faster'], ['used', 'It was used up']], flat4 = S => S.q.what === 'sl' || S.q.boiling, know4 = S => S.p.grains === 'hand' || S.p.went !== 'none' || S.ts > 30 && !flat4(S);
  function drawPlateau(S, g) {
    const p = S.p, G = window.GL3, nar = g.w < 640, q = S.q, hand = p.grains === 'hand';
    const known = know4(S); const sc = G.scene(S, 'plat' + p.sub4 + known + hand + (nar ? 'n' : ''), K => {
      const A = window.A3_7B, T = K.T; K.lab({ w: 1.7, d: 0.9, room: 0.7 }); A.mat(K, 0.82, 0.42, { at: [0, 0.01, -0.0055], colour: '#5E6B78' }); const H0 = hand ? HD4(nar) : null, jk = nar ? 0.014 : 0.028, away = K.group(), bk = A.meltBeaker(K, { in: away, at: [BX4, 0.010, jk], s: BS4, sub: p.sub4 }); K.box([0.125 * BS4 / 1.95, 0.125 * BS4 / 1.95, jk], 'plastic', { in: away, at: [BX4, 0.010, jk / 2], bevel: 0.004, m: { color: '#3E5A7C' } });
      const X0 = BX4 - (nar ? 0.050 : 0.066); away.visible = !hand; K.stand(nar ? 0.24 : 0.30, { in: away, at: [X0, 0.075, 0] }); const arm = K.group({ in: bk }); K.rod([(X0 - BX4) / BS4, 0.145 / BS4, 0.004], [-0.004, 0.004, 0.004], 0.0022, 'chrome', { in: arm }); const el = A.element(K, 0.0085, 0.084, { in: arm, at: [-0.004, 0.002, 0] });
      const mist = K.puffs(16, { at: [BX4, 0.012, jk + BS4 * 0.082], spread: 0.030, rise: 0.09, size: 0.040, alpha: 0.30 }), pr = K.probe([0.021, -0.013, 0.010], [0.12, -0.03, 1], 0.112, { in: bk }), pw = bk.world(pr[0], pr[1], pr[2]), MP = nar ? [0.146, -0.100] : [BX4 - 0.006, -0.132], m = K.meter(hand ? 'PARTICLE WINDOW' : 'TEMPERATURE', { at: hand ? H0.m : [MP[0], MP[1], 0], w: nar ? (hand ? 0.138 : 0.108) : 0.136, h: nar ? (hand ? 0.080 : 0.066) : 0.068 }); K.cable([pw, [pw[0] + 0.012, pw[1] - 0.006, pw[2] + 0.010], [BX4 + (nar ? 0.070 : 0.084), -0.034, 0.10], [BX4 + (nar ? 0.066 : 0.082), -0.085, 0.012], [MP[0] + 0.056, MP[1] + 0.018, 0.02]], '#2A2F38', { in: away });
      if (nar) { K.box([0.300, 0.110, 0.010], 'wood', { at: [hand ? H0.t[0] : TX4, TP4[0] + 0.030, TP4[1] - 0.005], bevel: 0.002, m: { color: '#A9743F' } }); [-0.143, 0.143].forEach(x => K.box([0.012, 0.100, TP4[1] - 0.010], 'wood', { at: [(hand ? H0.t[0] : TX4) + x, TP4[0] + 0.030, (TP4[1] - 0.010) / 2], bevel: 0.002, m: { color: '#8A5B32' } })); }
      const col = A.columns(K, { at: hand ? H0.c : [CX4, CP4[0], 0], h: hand ? H0.ch : CP4[1], names: null, colours: ['#4FA8F0', '#FF9A3A'] }), tr = A.ballTray(K, { w: hand ? H0.w : nar ? 0.270 : 0.290, nx: S.w4.Lx, ny: S.w4.Ly, at: hand ? H0.t : [TX4, TP4[0], TP4[1]], max: 170 });
      const cup = K.group({ at: [GP4[0], GP4[1], 0] }); K.lathe([[0, 0.002], [0.020, 0.002], [0.025, 0.014], [0.0262, 0.014], [0.021, 0], [0, 0]].reverse(), 'ceramic', { in: cup, m: { side: T.DoubleSide } }); const heap = K.swarm(24, 0.0042, 'gloss', { in: cup, m: { color: '#FF9A3A', emissive: '#FF7A1A', emissiveIntensity: 0.3 }, seg: 14 }); for (let i = 0; i < 24; i++) { const a = i * 2.4, r = 0.0165 * Math.sqrt((i % 14 + 0.5) / 14); heap.at(i, r * Math.cos(a), r * Math.sin(a), 0.006 + (i > 13 ? 0.007 : 0)); } heap.done(); const bead = K.sphere(0.0050, 'gloss', { m: { color: '#FF9A3A', emissive: '#FF8A2A', emissiveIntensity: 0.7 } });
      return s => { const P = s.p, h = s.q, up = s.arm; bk.put(h.solid, h.liquid, h.m0, s.ta, h.boiling ? clamp(P.W4 / 300 * (up < 0.5 ? 1 : 0), 0, 1) : 0); mist.emit = h.boiling && up < 0.5 ? 0.9 : 0; mist.step(s.ta);
        const hnd = P.grains === 'hand', heating = !hnd && up < 0.5 ? P.W4 : 0; arm.position.z = 0.090 + 0.046 * up; el.on(heating > 0 ? 0.25 + 0.75 * P.W4 / 400 : 0); m.show(hnd ? deg(s.w4.Tavg).toFixed(0) : f1(h.probe), hnd ? '' : '°C', hnd ? '#9FE8FF' : '#FFB27A'); const c = purse(s), kk = hnd ? 6 : 1; col.fill(known ? Math.min(col.full, c[0] * kk) : 0, known ? Math.min(col.full, c[1] * kk) : 0); const fresh1 = {}; s.given.forEach(g1 => { if (g1.t < 3.5) fresh1[g1.i] = 1; }); const lk = s.w4._lk || s.w4.solid, sf = hnd ? 1 : h.solid / h.m, bar = sf > 0.15 ? 0.5 : 1 - 0.5 * sf / 0.15; tr.put(s.w4, i => fresh1[i] ? '#FF9A3A' : lk[i] > bar ? ICEC : LIQC); cup.visible = bead.visible = hnd; if (bead.visible) { const b = s.gx || [GP4[0], GP4[1], 0.026]; bead.position.set(b[0], b[1], b[2]); } s._tr4 = tr; s._bk4 = bk; };
    }, { focus: [0, 0, 0.1], radius: 0.5, env: 0.55, frame: [[-0.300, -0.168, 0.0], [0.312, 0.07, 0.296]], frameN: [[-0.200, -0.180, 0.0], [0.216, 0.12, hand ? 0.390 : 0.358]], view: { theta: -Math.PI / 2, phi: 0.32 } });
    window.A3_7B.room(S, sc, !hand && S.ts >= 30 && flat4(S) && p.W4 > 0 ? 1 : 0, 0.13); G.draw(g, S, sc, { bg: BG }); if (!sc) return; const tr = S._tr4, hp = S._bk4.world(-0.004, -0.004, 0.090 + 0.046 * S.arm + 0.012); if (!hand) G.handle(g, S, hp, 'heater', { r: nar ? 12 : 14 }); else G.handle(g, S, S.gx || [GP4[0], GP4[1], 0.026], 'grain', { r: nar ? 12 : 14 });
    const c = purse(S), flat = q.what === 'sl' || q.boiling, heating = !hand && S.arm < 0.5 && p.W4 > 0; G.labels(g, S, [!nar && !hand && { at: hp, text: S.arm < 0.5 ? 'pull the heater out' : S.in4 ? 'push it back in' : 'push the heater in', side: 'l', r: 12 }, !nar && hand && !S.gx && { at: [GP4[0], GP4[1], 0.026], text: 'carry a grain of energy to a particle', side: 'l', r: 14 }, ], {}); const CC = hand ? HD4(nar) : { c: [CX4, CP4[0]], ch: CP4[1] }; [-1, 1].forEach(q => window.A3_7B.tag(g, S, [CC.c[0] + q * (known ? nar ? 0.044 : 0.036 : 0.027), CC.c[1], CC.ch + 0.016], known ? q < 0 ? 'faster' : 'apart' : '?', nar ? -16 : -18));
    const sg1 = q.what === 'sl' ? (S.ts < 1 ? 'Half of it has melted: ' + f1(q.T) + ' °C' + (S.in4 ? '' : '. Push the heater in') : heating ? 'The heater gives ' + f0(p.W4) + ' W, and the thermometer still says ' + f1(q.T) + ' °C' : 'No heater: still ' + f1(q.T) + ' °C, and the melting has stopped') : q.boiling ? (heating ? 'Boiling hard at ' + f0(p.W4) + ' W, and still ' + f1(q.T) + ' °C' : 'The heater is out: the boiling stops') : heating ? 'One state only, and it warms: ' + f1(q.probe) + ' °C' : 'No heater: ' + f1(q.probe) + ' °C', last = S.given[S.given.length - 1];
    kit().header(g, hand ? (!last ? 'Carry a grain of energy to a particle: one on the edge, or one deep inside' : !last.done ? 'The grain has gone in: watch that particle' : last.kind === 'apart' ? 'It came apart from its neighbours: that grain went into pulling apart' : 'It shook, and passed the shaking on: that grain went into moving faster') : sg1, hand ? 'all grains are the same size · left column: moving faster, right: pulled apart · ' + S.given.length + ' given · the meter reads this window, on its own scale' : (q.what === 'sl' ? (q.solid < 0.5 ? 'almost all of it has melted' : f0(q.solid) + ' g of solid left') : q.boiling ? f0(q.gone) + ' g boiled away' : 'all liquid') + (q.what === 'sl' ? ' · pale = still locked in the pattern' : '') + ' · one bead = ' + beadJ(S) + ' J · ' + clock(S.ts) + ' since the start, 4 times real speed');
    if (!hand && S.ts >= 30 && flat4(S) && p.W4 > 0) window.A3_7B.strip(g, S, { q: 'The heater gave energy, but it got no hotter. Where did the energy go?', opts: WENT, now: p.went, right: 'apart', key: 'went', fold: true, say: p.went === 'apart' ? 'Almost all of it went into pulling particles away from their neighbours. Watch the right-hand column.' : 'Look at the two columns, faster and apart: which one is filling?' });
    void c; void flat; void tr;
  }

  /* ---- 5 · draw it first ---- */
  const CARD = { water: ['Water', '0 °C', '100 °C'], nitrogen: ['Nitrogen', '−210 °C', '−196 °C'], ethanol: ['Ethanol', '−114 °C', '78 °C'], co2: ['Dry ice', 'never, at normal pressure', '−78 °C'], gallium: ['Gallium (a metal)', '30 °C', 'above 2,000 °C'], x: ['Substance X', '?', '?'] };
  const XC = [['water', 'Water: 0, 100 °C'], ['nitrogen', 'Nitrogen: −210, −196'], ['ethanol', 'Ethanol: −114, 78'], ['gallium', 'Gallium: 30, 2,229']];
  const ax5 = p => { const C = M.curve(cellP(p)), a = C.pts[0].T, b = C.pts[C.pts.length - 1].T, d = b - a; return { t1: C.end * 1.05, lo: a - d * 0.08, hi: b + d * 0.10, C }; };
  /* the student's chalk line: from the start, a flat for each pin, then up to the end; every slope and every flat drawn equally long */
  function chalk(p) { const a = ax5(p), n = p.nf, F = [p.f1, p.f2, p.f3].slice(0, n), T0 = a.C.pts[0].T, T1 = a.C.pts[a.C.pts.length - 1].T, k = 2 * n + 1, P = [{ t: 0, T: T0 }]; F.forEach((T, i) => { P.push({ t: a.C.end * (2 * i + 1) / k, T }, { t: a.C.end * (2 * i + 2) / k, T }); }); P.push({ t: a.C.end, T: T1 }); return P; }
  const pinU = (p, i) => (2 * i + 1.5) / (2 * p.nf + 1) / 1.05;
  /* the lid moves by a few centimetres only: it is drawn higher, by a factor that is told */
  const LIDX = p => { const a = M.curve(cellP(p)).at(1e9).lid_cm; return a > 0 ? Math.min(4, Math.round(Math.min(4, 24 / a) * 10) / 10) : 1; };
  function drawPredict(S, g) {
    const p = S.p, G = window.GL3, nar = g.w < 640, c = S.c, a5 = ax5(p), C = a5.C, sub = SUBX(p.card), up5 = LIDX(p);
    const sc = G.scene(S, 'cell' + p.card + (nar ? 'n' : ''), K => {
      const A = window.A3_7B, T = K.T; K.lab({ w: 1.7, d: 0.9 }); A.mat(K, 0.82, 0.42, { at: [0, 0.01, -0.0055], colour: '#5E6B78' }); const R = A.recorder(K, { w: nar ? 0.290 : 0.390, h: 0.225, at: [RX5, 0.050, 0] }), H = 0.300, r = 0.050, z0 = 0.030; K.cyl(0.066, 0.026, 'plastic', { at: [CX5, 0.020, 0], m: { color: '#3B4654' }, bevel: 0.004 }); K.lathe([[r, z0], [r, z0 + H], [r + 0.0025, z0 + H], [r + 0.0025, z0]], 'glass', { at: [CX5, 0.020, 0], order: 6, m: { opacity: 0.08, userData: { rim: 0.65 } } }); K.cyl(r - 0.001, 0.004, 'matt', { at: [CX5, 0.020, z0 - 0.004], m: { color: '#22405F' } });
      const lid = K.group(); K.cyl(r - 0.0012, 0.010, 'aluminium', { in: lid }); K.rod([0, 0, 0.010], [0, 0, 0.030], 0.003, 'chrome', { in: lid }); K.sphere(0.007, 'gloss', { in: lid, at: [0, 0, 0.034], m: { color: RED } }); const rad = 0.029, wob = (x, y, z) => 1 + 0.10 * Math.sin(4 * x + 2 * y) + 0.07 * Math.cos(6 * z + 3 * x), chip = K.blob(rad, wob, sub === 'gallium' ? 'chrome' : sub === 'co2' ? 'foam' : 'ice', { at: [CX5, 0.020, z0], seg: 40, m: sub === 'gallium' ? { color: '#C9D2DC', roughness: 0.16 } : { color: '#F4FAFF' } }), pud = K.lathe([[0, 0], [0.040, 0], [0.042, 0.0030], [0.039, 0.0062], [0, 0.0070]], sub === 'gallium' ? 'chrome' : 'liquid', { at: [CX5, 0.020, z0], m: sub === 'gallium' ? { color: '#D5DCE4', roughness: 0.05 } : { color: '#7CC6EE', opacity: 0.7 } }), dots = K.swarm(70, 0.0026, 'gloss', { m: { color: '#BFD9FF', roughness: 0.3 }, seg: 12, cast: false });
      const bd = A.board(K, nar ? 0.120 : 0.150, nar ? 0.082 : 0.086, { at: nar ? [-0.022, -0.110, 0] : [-0.066, -0.120, 0], tilt: 0.55, px: 800 }), box = K.group({ at: [LX5, -0.126, 0] }); K.box([0.150, 0.056, 0.022], 'plastic', { in: box, at: [0, 0, 0.011], m: { color: '#DCD8CC' }, bevel: 0.004 }); const bt = K.screen(0.140, 0.022, { in: box, at: [0, -0.015, 0.0222], px: 900, lit: false, clear: true }); bt.paint('b', (x, W, H1) => { x.fillStyle = INK; x.font = '700 ' + H1 * 0.74 + 'px ' + SANS; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText('draw', W * 0.03, H1 * 0.5); x.textAlign = 'right'; x.fillText('START', W * 0.97, H1 * 0.5); }); const lv = K.group({ in: box, at: [0, 0.008, 0.022] }); K.rod([0, 0, 0], [0, 0, 0.034], 0.0034, 'chrome', { in: lv }); K.sphere(0.0092, 'gloss', { in: lv, at: [0, 0, 0.038], m: { color: '#2FA35A' } });
      const m = nar ? null : K.meter('TEMPERATURE', { at: [0.082, -0.122, 0], w: 0.118, h: 0.064 });
      return s => { const P = s.p, q = s.c, A5 = ax5(P), k = Math.cbrt(P.m5) * (P.m5 > 1.3 ? 0.92 : 1), sld = q.s, cs = k * Math.cbrt(Math.max(0.0001, sld)), top0 = sld > 0.004 ? rad * cs * 1.52 : q.l > 0.01 ? 0.008 : 0, lh = Math.min(0.262, q.lid_cm / 100 * LIDX(P)); lid.position.set(CX5, 0.020, z0 + Math.max(top0, lh) + 0.002); s._lid5 = lid.position.z; chip.visible = sld > 0.004; chip.scale.set(cs, cs, cs * 0.8); chip.position.z = z0 + rad * cs * 0.74; pud.visible = q.l > 0.01; const ps = Math.min(1.15, k * Math.sqrt(Math.max(0.001, q.l))); pud.scale.set(ps, ps, 1); if (sub !== 'gallium') pud.material.opacity = 0.7; const n = Math.round(70 * q.g), top = lid.position.z - z0 - 0.006; for (let i = 0; i < n; i++) { const a = s.ta * (0.5 + 0.8 * hsh(i, 1)) + 6.28 * hsh(i, 2), rr = (r - 0.004) * Math.sqrt(hsh(i, 3)), z = Math.abs(((s.ta * (0.10 + 0.12 * hsh(i, 4)) / Math.max(0.02, top) + hsh(i, 5)) % 2) - 1); dots.at(i, CX5 + rr * Math.cos(a), 0.020 + rr * Math.sin(a), z0 + 0.004 + z * Math.max(0.004, top), 1); } dots.done(n); if (m) m.show(f0(q.T), '°C', '#FFB27A'); lv.rotation.y = P.go ? 0.5 : -0.5;
        const cd = CARD[P.card]; bd.paint(P.card, (x, W, H1) => { x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = INK; x.font = '800 ' + H1 * 0.20 + 'px ' + SANS; x.fillText(cd[0], W * 0.05, H1 * 0.17, W * 0.9); x.font = '600 ' + H1 * 0.155 + 'px ' + SANS; if (P.card !== 'co2') { x.fillText('melts: ' + cd[1], W * 0.05, H1 * 0.44, W * 0.9); x.fillText('boils: ' + cd[2], W * 0.05, H1 * 0.66, W * 0.9); } else { x.fillText('melts: never', W * 0.05, H1 * 0.44, W * 0.9); x.fillText('solid to gas: −78 °C', W * 0.05, H1 * 0.66, W * 0.9); } x.fillStyle = '#4A5665'; x.font = '600 ' + H1 * 0.13 + 'px ' + SANS; x.fillText('at normal air pressure', W * 0.05, H1 * 0.87, W * 0.9); });
        R.pen(q.t / A5.t1, (q.T - A5.lo) / (A5.hi - A5.lo)); R.paint([P.card, P.m5, P.P5, P.nf, P.f1, P.f2, P.f3, s.rows.length].join(), (x, W, H1) => { const a = sheet(x, W, H1, A5), ln = (pts, col, w1, dash) => { x.strokeStyle = col; x.lineWidth = w1; x.lineJoin = x.lineCap = 'round'; x.setLineDash(dash || []); x.beginPath(); pts.forEach((r1, i) => { i ? x.lineTo(a.X(r1.t), a.Y(r1.T)) : x.moveTo(a.X(r1.t), a.Y(r1.T)); }); x.stroke(); x.setLineDash([]); }; ln(chalk(P), 'rgba(47,111,208,.75)', 12); ln(s.rows, RED, 8); x.font = '700 ' + H1 * 0.056 + 'px ' + SANS; x.textAlign = 'right'; x.textBaseline = 'middle'; x.fillStyle = '#2F6FD0'; x.fillText('blue: yours', W * 0.985, H1 * 0.84); x.fillStyle = RED; x.fillText('red: the real one', W * 0.985, H1 * 0.91); }); s._R5 = R; };
    }, { focus: [0, 0, 0.12], radius: 0.5, frame: [[-0.292, -0.165, 0.0], [0.312, 0.08, 0.325]], frameN: [[-0.232, -0.150, 0.0], [0.222, 0.08, 0.322]], view: { theta: -Math.PI / 2, phi: 0.28 } });
    window.A3_7B.room(S, sc, !p.go || p.card === 'x' && S.c.done ? 1 : 0, nar ? (p.go ? 0.12 : 0.07) : 0.125, !p.go); G.draw(g, S, sc, { bg: BG }); if (!sc) return; const R = S._R5, done = c.done; if (!p.go) for (let i = 0; i < p.nf; i++) G.handle(g, S, R.at(pinU(p, i), clamp(([p.f1, p.f2, p.f3][i] - a5.lo) / (a5.hi - a5.lo), 0.01, 0.99)), 'pin' + i, { r: nar ? 11 : 13 }); G.handle(g, S, [LX5 + (p.go ? 0.018 : -0.018), -0.118, 0.056], 'start', { r: nar ? 12 : 14 });
    const pins = [p.f1, p.f2, p.f3].slice(0, p.nf).map(T => ({ T })), sr = M.score(cellP(p), pins, 5), n = C.count, w = ['no flat part', 'one flat part', 'two flat parts', 'three flat parts'];
    G.labels(g, S, [!nar && !p.go && p.nf > 0 && { at: R.at(pinU(p, 0), clamp((p.f1 - a5.lo) / (a5.hi - a5.lo), 0.01, 0.99)), text: 'drag each flat part to its height', side: 't', r: 12 }, !nar && { at: [CX5 - 0.036, -0.010, 0.030 + (c.g > 0.6 ? Math.max(0.03, S._lid5 * 0.5) : c.s > 0.02 ? 0.020 : 0.006)], text: [c.s > 0.02 && 'solid', c.l > 0.02 && 'liquid', c.g > 0.02 && 'gas'].filter(Boolean).join(' and '), side: 'l' }], {});
    kit().header(g, !p.go && !p.nf ? 'How many flat parts will ' + CARD[p.card][0].replace(' (a metal)', '').toLowerCase().replace(' x', ' X') + '’s curve have? Choose, lift each to its height, then start' : !p.go ? 'You drew ' + w[p.nf] + ' for ' + CARD[p.card][0].toLowerCase().replace('x', 'X') + '. Move them, then start' : !done ? { s: 'Solid, warming: ', sl: 'Melting, and the pen runs flat: ', l: 'All liquid, warming: ', lg: 'Boiling, and the pen runs flat: ', g: 'All gas, warming: ', sg: 'Shrinking, with no liquid at all, and the pen runs flat: ' }[c.what] + f0(c.T) + ' °C' : p.card === 'x' && !p.nf ? 'X has ' + w[n] + '. Read how high they are, and find the card that fits' : sr.all ? 'Your curve fits: ' + w[n] + ', at the right ' + (n === 1 ? 'height' : 'heights') : sr.number ? 'Right number of flat parts (' + n + '), but not all within 5 °C' : 'The real curve has ' + w[n] + '. Yours has ' + ['none', 'one', 'two', 'three'][p.nf], (nar && c.lid_cm > 0.05 && up5 > 1.05 ? 'lid drawn ' + up5 + ' times as high · ' : '') + f1(p.m5) + ' g heated at ' + f0(p.P5) + ' W, and no energy is lost' + (c.lid_cm <= 0.05 ? ' · a free lid keeps the pressure normal' : ' · the gas has lifted the free lid ' + f1(c.lid_cm) + ' cm' + (up5 > 1.05 || up5 < 0.95 ? ', drawn ' + up5 + ' times as high' : '')));
    if (!p.go) window.A3_7B.strip(g, S, { q: 'Flat parts in my curve:', opts: [[0, 'none'], [1, 'one'], [2, 'two'], [3, 'three']], now: p.nf, plain: true, key: 'nf' });
    if (done && p.card === 'x') window.A3_7B.strip(g, S, { q: 'Read the two heights on the strip. Which card fits substance X?', opts: XC, now: p.who, right: 'ethanol', key: 'who', say: p.who === 'ethanol' ? 'Both heights match its card.' : 'Its heights do not match that card.' });
    void sub;
  }

  /* ============================================================
     THE HAND ON THE STAGE
     ============================================================ */
  function onDrag(S, e) {
    const p = S.p, G = window.GL3, on = e.phase !== 'end'; if (e.phase === 'start') { S.held = e.id; S.pull = 0; } if (e.phase === 'move') S.pull += Math.abs(e.dx) + Math.abs(e.dy); const tap = e.phase === 'end' && S.pull < 7;
    if (e.id === 'shake' && e.phase === 'move') S.shake = Math.min(1, S.shake + (Math.abs(e.dx) + Math.abs(e.dy)) / 220);
    if (e.id === 'cold') { S.cold = on ? 1 : 0; if (on) S.shake = 0; } if (e.id === 'shutter' && e.phase === 'end') p.snap = true;
    if (/^p[AB]\d/.test(e.id)) { const k = e.id[1], i = +e.id.slice(2), w = S[k], tr = S._tr2[k === 'A' ? 0 : 1]; if (e.phase === 'start') S.pk = { tr: k, i, was: w.nb[i], peak: 0 }; if (on) { const [u, v] = onBoard(S, e, (a, b) => tr.world(a * w.Lx, b * w.Ly, 0.010)); WIN.grab(w, i, u * w.Lx, v * w.Ly); } else { WIN.release(w); if (S.pk && !S.pk.free && S.pk.peak > 0.3) S.tries.push({ was: S.pk.was, peak: S.pk.peak, tr: S.pk.tr }); } }
    if (e.id === 'dial') { if (e.phase === 'start') S.dl = p.pull; if (e.phase === 'move') { S.dl = clamp(S.dl + (e.dx - e.dy) / 90, 0.5, 2); const v = st(S.dl, 0.25, 0.5, 2); if (v !== p.pull) { p.pull = v; const ta = S.ta; setup(S); S.ta = ta; S.held = 'dial'; } } }
    if (e.id === 'plate') { if (e.phase === 'move') S.lvh = clamp(S.lvh - e.dy / 60, 0, 1); if (tap) S.lvh = S.lvh > 0.5 ? 0 : 1; }
    if (e.id.slice(0, 3) === 'tag') { const k = e.id.slice(3), ax = axes3(p); if (on) S.tg = { k, x: e.x, y: e.y }; else { S.tg = null; if (!tap) { const [u, v] = onBoard(S, e, S._R3.at); if (u > -0.02 && u < 1.02 && v > -0.2 && v < 1.2) S.tags[k] = clamp(u * ax.t1, 0, stripOf(p).end); else delete S.tags[k]; } } }
    if (e.id === 'lever' && e.phase === 'start' && S.at != null) { const i = Math.floor(S.at); S.b = M.copy(S.hist[i]); S.hist.length = i + 1; S.rows = S.rows.filter(r => r.t <= S.b.t); S.at = null; S.tags = {}; S.on = S.off = 0; if (S.b.t <= stripOf(p).marks[MARK[p.strip]]) S.atQ = null; }          // drive on from the moment under the finger
    if (e.id === 'lever' && e.phase === 'move') { const u = along(S, e, [RX3 - 0.155, LY3 + 0.010, 0.052], [RX3 + 0.155, LY3 + 0.010, 0.052]), v = st((u - 0.05) / 0.90 * 600 - 200, 10, -200, 400); p.W = Math.abs(v) < 15 ? 0 : v; }
    if (e.id === 'finger' && on) { const ax = axes3(p), [u] = onBoard(S, e, S._R3.at), t = clamp(u * ax.t1, 0, S.b.t), H = S.hist; let i = 0; while (i < H.length - 1 && H[i + 1].t <= t) i++; S.at = i; } if (e.id === 'finger' && !on && S.at != null && S.at >= S.hist.length - 2) S.at = null;
    if (e.id === 'heater') { if (tap) S.off4 = !S.off4; else if (e.phase === 'move') { const u = along(S, e, S._bk4.world(0, 0, 0.102), S._bk4.world(0, 0, 0.148)); S.off4 = u > 0.5; } if (!S.off4) S.in4 = true; }
    if (e.id === 'grain') { const tr = S._tr4, w = S.w4; if (on) { const [u, v] = onBoard(S, e, (a, b) => tr.world(a * w.Lx, b * w.Ly, 0.012)); S.gx = tr.world(u * w.Lx, v * w.Ly, 0.012); S.gu = [u * w.Lx, v * w.Ly]; } else { const [x, y] = S.gu || [-9, -9]; S.gx = null; if (x > -1 && x < w.Lx + 1 && y > -1 && y < w.Ly + 1) { const i = WIN.pick(w, x, y); S.given.push({ i, was: w.nb[i], held: WIN.hold(w, i), t: 0 }); WIN.give(w, i, WIN.GRAIN); } S.gu = null; } }
    if (/^pin\d/.test(e.id) && on) { const a = ax5(p), [, v] = onBoard(S, e, S._R5.at), T = Math.round(clamp(a.lo + v * (a.hi - a.lo), a.C.pts[0].T, a.C.pts[a.C.pts.length - 1].T)); p['f' + (+e.id.slice(3) + 1)] = T; }
    if (e.id === 'start' && (tap || e.phase === 'end')) { if (p.go) { p.go = 0; setup(S); S.took = p.card; } else p.go = 1; }
    if (!on) S.held = null; void G;
  }
  function drawStage(S, g) { S._chips = null; lay(g.w < 640); ({ motion: drawMotion, forces: drawForces, read: drawRead, plateau: drawPlateau, predict: drawPredict })[S.p.setup](S, g); }

  /* ============================================================
     PLOTS
     ============================================================ */
  const OKC = '#9FE0A8', TAG = '#FFD36B';
  function two(c, t, x, y, w, lh) { t = String(t); if (c.measureText(t).width <= w || !t.includes(' ')) { c.fillText(t, x, y, w); return; } const W = t.split(' '); let a = '', i = 0; while (i < W.length && (!a || c.measureText(a + ' ' + W[i]).width <= w)) a = a ? a + ' ' + W[i++] : W[i++]; const b = W.slice(i).join(' '); if (!b) { c.fillText(a, x, y, w); return; } c.fillText(a, x, y - lh / 2, w); c.fillText(b, x, y + lh / 2, w); }
  function plot1(S, g) {
    const p = S.p, K = kit(), T = g.theme, c = g.ctx; c.clearRect(0, 0, g.w, g.h);
    if (p.setup === 'motion') {
      const w = S.w, n = 12, vm = p.state === 'gas' ? 2600 : 2000, H = new Array(n).fill(0), vt = Math.sqrt(2 * w.T || 1), real = M.speed.rms(S.Tc); for (let i = 0; i < w.N; i++) { const v = Math.hypot(w.vx[i], w.vy[i]) / vt * real; H[Math.min(n - 1, Math.floor(v / vm * n))]++; } S._h1 = S._h1 && S._h1.length === n ? S._h1.map((q, i) => q + (H[i] / w.N * 100 - q) * 0.08) : H.map(q => q / w.N * 100);
      const Kk = K.plotKey(g, [{ c: '#7FB4E8', label: 'share of the particles in each speed band', box: true }]), P = g.Plot({ xmin: 0, xmax: vm, ymin: 0, ymax: 35, pad: { t: Kk.t }, xlabel: 'speed (m/s, as for water molecules)', ylabel: 'particles (%)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { S._h1.forEach((q, i) => P.area([[i * vm / n + vm * 0.004, q], [(i + 1) * vm / n - vm * 0.004, q]], 0, '#7FB4E8')); P.vline(real, '#FFD36B', [5, 4]); }); P.tag(real + vm * 0.012, 32.5, 'typical: ' + speedOf(S.Tc), '#FFD36B'); Kk.draw(P); return;
    }
    if (p.setup === 'forces') {
      if (p.view === 'heat') { const t = S._cv = S._cv && S._cv.key === p.pull && S._cv.P.length && S._cv.P[S._cv.P.length - 1][0] <= S.Th ? S._cv : { key: p.pull, P: [] }; const last = t.P[t.P.length - 1]; if (!last || S.Th - last[0] > 0.008) t.P.push([S.Th, S.A.sh.s, S.B.sh.s]); const Kk = K.plotKey(g, [{ c: '#7FB4E8', label: 'tray A, pull 1' }, { c: '#7FD0B0', label: 'tray B, pull ' + p.pull }]), P = g.Plot({ xmin: 20, xmax: 146, ymin: 0, ymax: 105, pad: { t: Kk.t }, xlabel: 'plate mark (this model’s own scale)', ylabel: 'still solid (%)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { P.line(t.P.map(q => [deg(q[0]), q[1] * 100]), '#7FB4E8', 2.4); P.line(t.P.map(q => [deg(q[0]), q[2] * 100]), '#7FD0B0', 2.4); }); Kk.draw(P); return; }
      const by = {}; S.freed.forEach(f => { by[f.was] = Math.max(by[f.was] || 0, f.peak); }); const P = g.Plot({ xmin: 0.4, xmax: 6.6, ymin: 0, ymax: 10, pad: { t: 16 }, xlabel: 'neighbours it was touching', ylabel: 'hardest pull needed', xticks: [1, 2, 3, 4, 5, 6], xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => S.freed.forEach(f => P.dot(f.was, Math.min(9.7, f.peak), 6, '#FF9A3A', '#05080F'))); P.tag(3.5, 9.3, S.freed.length ? 'each particle you freed is a point' : 'free a particle, and it becomes a point here', T['text-3'], 'center'); return;
    }
    if (p.setup === 'read') { const G1 = stripOf(p), s = {}; if (!AUTO() && !tagsOK(S, G1)) { c.fillStyle = T['text-3']; c.font = '600 14px ' + SANS; c.textAlign = 'center'; c.textBaseline = 'middle'; two(c, full3(S, G1) ? 'Put the three tags on the strip, and this fills in' : 'First fill the strip, then put the three tags on it', g.w / 2, g.h / 2, g.w - 60, 20); return; } let tot = 0; S.rows.forEach((r, i) => { if (!i) return; const h = S.hist[Math.min(S.hist.length - 1, Math.round(i / S.rows.length * (S.hist.length - 1)))], d = r.t - S.rows[i - 1].t; s[h.what] = (s[h.what] || 0) + d; tot += d; }); const names = ['s', 'sl', 'l'], P = g.Plot({ xmin: -0.6, xmax: 2.6, ymin: 0, ymax: Math.max(60, G1.end * 0.7), pad: { t: 16, l: 58 }, xlabel: 'what was in the beaker', ylabel: 'seconds', xticks: [0, 1, 2], xfmt: v => (['only solid', 'both together', 'only liquid'])[v] || '', yfmt: v => v.toFixed(0) }).frame(); P.clip(() => names.forEach((n, i) => { if (s[n]) P.area([[i - 0.32, s[n]], [i + 0.32, s[n]]], 0, ['#BFE4FA', '#FFD36B', '#5FA8E8'][i]); })); names.forEach((n, i) => P.tag(i, (s[n] || 0) + G1.end * 0.03, (s[n] || 0).toFixed(0) + ' s', T.text, 'center')); void tot; return; }
    if (p.setup === 'plateau') { const v = S.rows.map(r => r.T), lo = Math.min(...v, S.q0.T) - 10, hi = Math.max(...v, S.q0.T) + 10, P = g.Plot({ xmin: 0, xmax: 180, ymin: lo, ymax: hi, pad: { t: 16, l: 54 }, xlabel: 'time (seconds)', ylabel: '°C', xticks: [0, 30, 60, 90, 120, 150, 180], xfmt: q => q.toFixed(0), yfmt: q => q.toFixed(0) }).frame(); P.clip(() => { P.line(S.rows.filter((r, i) => i % 3 === 0 || i === S.rows.length - 1).map(r => [r.t, r.T]), '#FFB27A', 2.6); P.dot(S.ts, S.q.probe, 5, '#FFB27A', '#05080F'); }); return; }
    const C = M.curve(cellP(p)), c1 = S.c, a = ax5(p), P = g.Plot({ xmin: 0, xmax: C.end * 1.02, ymin: a.lo, ymax: a.hi, pad: { t: 34, l: 58 }, xlabel: 'time (seconds)', ylabel: '°C', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { P.line(chalk(p).map(q => [q.t, q.T]), 'rgba(110,160,240,.8)', 3, [6, 4]); P.line(S.rows.map(r => [r.t, r.T]), '#FF8A7A', 2.6); if (c1.done) C.flats.forEach(f => P.hline(f.T, 'rgba(255,211,107,.6)', [3, 4])); }); if (c1.done) C.flats.forEach(f => P.tag((f.from + f.to) / 2, f.T + (a.hi - a.lo) * 0.045, f0(f.T) + ' °C, ' + f.secs.toFixed(0) + ' s', TAG, 'center')); K.plotKey(g, [{ c: '#6EA0F0', label: 'yours', dash: [6, 4] }, { c: '#FF8A7A', label: 'the real one' }]).draw(P);
  }
  function plot2(S, g) {
    const c = g.ctx, T = g.theme, F = S.file || {}; c.clearRect(0, 0, g.w, g.h); c.save(); c.textBaseline = 'middle'; const n = SETUPS.length, h = Math.min(54, (g.h - 12) / n);
    SETUPS.forEach((s, i) => { const y = 6 + h * (i + 0.5), on = s.value === S.p.setup, got = F[s.value]; if (on) { c.fillStyle = g.alpha(T.accent, 0.13); c.fillRect(6, y - h / 2 + 1, g.w - 12, h - 2); } c.strokeStyle = got ? OKC : g.alpha(T['text-3'], 0.7); c.lineWidth = 1.6; c.beginPath(); c.arc(22, y, 8, 0, TAU); c.stroke(); if (got) { c.beginPath(); c.moveTo(18, y); c.lineTo(21, y + 3.5); c.lineTo(26.5, y - 4); c.stroke(); } const fs = Math.min(13.5, h * 0.34); c.textAlign = 'left'; c.fillStyle = got ? T.text : T['text-3']; c.font = (got ? '600 ' : '500 ') + fs + 'px ' + SANS; two(c, got ? LINES[s.value] : s.label + ' — not answered yet', 40, y, g.w - 52, fs + 2); }); c.restore();
  }

  /* ============================================================
     READOUTS AND WORDS
     ============================================================ */
  function readouts(S) {
    const p = S.p;
    if (p.setup === 'motion') return [{ label: 'Temperature', value: f0(S.Tc), unit: '°C', flag: 'accent', hint: 'going to ' + f0(tgt(p)) + ' °C' }, { label: 'Typical speed', value: String(speedOf(S.Tc)), unit: 'm/s', hint: 'of a water molecule' }, { label: 'At the start', value: String(speedOf(START[p.state])), unit: 'm/s', hint: 'at ' + f0(START[p.state]) + ' °C' }, { label: 'State', value: p.state }, { label: 'Photos taken', value: String(S.photos.length), hint: 'shutter open for ' + p.expo.toFixed(1) + ' s' }];
    if (p.setup === 'forces') { const k = S.pk, w = k && S[k.tr]; if (p.view === 'hand') { const tk = S.pk ? S.pk.tr : 'A', L = (S.tries || []).filter(q => q.tr === tk), best = (f, m) => { const a = L.filter(f).map(q => q.peak); return a.length ? m(...a).toFixed(1) : '–'; }; return [{ label: 'On your finger', value: w && w.finger ? w.gauge.toFixed(1) : '0.0', flag: 'accent', hint: '1 = one neighbour’s most' }, { label: 'Its neighbours', value: k && k.was != null ? String(k.was) : '–', hint: 'when you took hold' }, { label: 'Outer one took', value: best(f => f.was <= 4 && f.free, Math.min), hint: 'tray ' + tk + ', 4 neighbours or fewer' }, { label: 'Inside one took', value: best(f => f.was >= 5, Math.max), hint: 'tray ' + tk + ', 5 or 6 neighbours' }, { label: 'Pull in tray B', value: String(p.pull), unit: '× tray A' }]; } return [{ label: 'Pull in tray B', value: String(p.pull), unit: '× tray A' }, { label: 'Plate mark', value: String(deg(S.Th)), flag: 'accent', hint: 'the model’s own scale' }, { label: 'A melted at', value: S.mA == null ? '–' : String(deg(S.mA)), hint: S.mA == null ? '' : 'plate mark' }, { label: 'B melted at', value: S.mB == null ? '–' : String(deg(S.mB)), hint: S.mB == null ? '' : 'plate mark' }, { label: 'Weakest pull first', value: p.order === 'none' ? '–' : ORD.find(q => q[0] === p.order)[1], hint: 'iron, water, nitrogen' }]; }
    if (p.setup === 'read') { const b = S.at != null ? S.hist[Math.floor(S.at)] : S.b; return [{ label: 'Time', value: clock(b.t) }, { label: 'Thermometer', value: f1(b.probe), unit: '°C', flag: 'accent' }, { label: 'Lever', value: f0(p.W), unit: 'W', hint: 'you drive' }, { label: 'Solid · liquid', value: told2(S) ? b.solid.toFixed(0) + ' · ' + b.liquid.toFixed(0) : '?', unit: told2(S) ? 'g' : '', hint: told2(S) ? '' : 'after the “?”' }, { label: 'On the grey line', value: S.on + S.off < 1 ? '–' : (100 * S.on / (S.on + S.off)).toFixed(0), unit: S.on + S.off < 1 ? '' : '% of the time', hint: 'strip ' + p.strip + ', ' + p.sp + '× speed' }]; }
    if (p.setup === 'plateau') { const q = S.q, c = purse(S); return [p.grains === 'hand' ? { label: 'Particle window', value: String(deg(S.w4.Tavg)), flag: 'accent', hint: 'temperature, on its own scale' } : { label: 'Thermometer', value: f1(q.probe), unit: '°C', flag: 'accent' }, { label: 'Heater', value: p.grains === 'hand' ? 'you' : S.arm < 0.5 ? f0(p.W4) : 'out', unit: p.grains !== 'hand' && S.arm < 0.5 ? 'W' : '' }, p.grains === 'hand' ? { label: 'Grains given', value: String(S.given.length), hint: 'all the same size' } : { label: 'Solid · liquid', value: q.solid.toFixed(0) + ' · ' + q.liquid.toFixed(0), unit: 'g', hint: f0(p.m4) + ' g of ' + M.SUB[p.sub4].name }, { label: know4(S) ? 'Moving faster' : 'Left column', value: know4(S) ? c[0].toFixed(0) : '?', unit: know4(S) ? (c[0].toFixed(0) === '1' ? 'grain' : 'grains') : '' }, { label: know4(S) ? 'Pulled apart' : 'Right column', value: know4(S) ? c[1].toFixed(0) : '?', unit: know4(S) ? (c[1].toFixed(0) === '1' ? 'grain' : 'grains') : '' }]; }
    const c = S.c, C = M.curve(cellP(p)), sr = M.score(cellP(p), [p.f1, p.f2, p.f3].slice(0, p.nf).map(T => ({ T })), 5); return [{ label: 'Substance', value: CARD[p.card][0], hint: p.card === 'x' && p.who !== 'none' ? (c.done ? (p.who === 'ethanol' ? 'ethanol: both heights match' : 'its heights do not match that card') : 'run it before you name it') : f1(p.m5) + ' g' }, { label: 'In the cell', value: f0(c.T), unit: '°C', flag: 'accent', hint: c.done ? 'finished' : p.go ? WHATW[c.what] : 'waiting' }, { label: 'Flat parts you drew', value: String(p.nf) }, { label: 'Flat parts there are', value: c.done ? String(C.count) : '?' }, { label: 'Your curve', value: !c.done || p.card === 'x' && !p.nf ? '–' : sr.all ? 'fits' : sr.number ? 'nearly' : 'not yet', hint: 'heights within 5 °C', flag: c.done && sr.all ? 'ok' : '' }];
  }
  const PLAIN = {
    motion: 'Adding energy makes particles move faster on average; taking energy away makes them slower. Temperature tells you how fast. Even in ice they never stop.',
    forces: 'Particles pull on their neighbours. To melt, they must move fast enough to slip past each other. The stronger the pull, the higher the temperature that takes.',
    read: 'A sloping line means one state is warming or cooling. The line is flat while energy goes in or out only when two states are there together. When the last solid has gone, the line climbs again.',
    plateau: 'During a change of state the heater keeps giving energy, yet the temperature stays the same. Temperature is how fast the particles move, so this energy is not making them faster. It has another job. Say which one, on the stage.',
    predict: 'Look up where a substance changes state. Each change on the way from start to end gives one flat part, at that temperature.'
  };
  const NOTE = {
    motion: 'The speeds are the typical (root-mean-square) speeds of water molecules at that temperature. From −5 to −60 °C is only a fifth of the way to the coldest possible, −273 °C, so they slow by only about a tenth. The balls in the tray follow Newton’s laws with a pull between neighbours, but they are not water: water’s molecules are bent, and ice has more empty room in it.',
    forces: 'The pull is worked out between every pair of balls, thousands of times a second. It is a model pull, shaped so that one layer melts sharply. Close up, the balls push each other away; a little further out they pull; far apart they hardly notice each other. In real substances the order is the same: nitrogen melts at −210 °C, water at 0, candle wax near 60, iron at 1,538.',
    read: 'Warming 1 g of water by 1 °C takes about 4.2 J, warming ice 2.1 J, and melting 1 g of ice 334 J. That is why the melting part of the strip is so long. Stearic acid, the main stuff of many candles, needs about 215 J to melt a gram (books give 204 to 241).',
    plateau: 'The energy that melts or boils without warming has an old name: latent heat, “hidden heat”. For water it is 334 J a gram to melt and 2,257 J a gram to boil. While one state warms, about half of each grain goes into moving faster and the rest into loosening the pulls; that share is taken from the particle window.',
    predict: 'The cell loses no energy, which no real one can do. Boiling needs far more energy than melting, because every particle has to be pulled right away from all its neighbours. Dry ice is solid carbon dioxide: at normal air pressure it never becomes a liquid.'
  };
  function equation(S) {
    const p = S.p, E = L.E, ar = ' ' + E.op('→') + ' ', eq = ' ' + E.op('=') + ' ';
    if (p.setup === 'motion') return 'more energy' + ar + 'faster on average' + ar + 'higher temperature';
    if (p.setup === 'forces') return S.mA != null && S.mB != null || S.file.forces ? 'stronger pull' + ar + 'higher melting point' : 'stronger pull' + ar + '?';
    if (p.setup === 'read') return told2(S) ? 'sloping' + eq + 'one state · flat while heating' + eq + 'two states' : 'sloping' + eq + '? · flat while heating' + eq + '?';
    if (p.setup === 'plateau') return know4(S) ? 'energy in' + eq + 'moving faster' + ' + ' + 'pulled apart' : 'energy in' + eq + '? + ?';
    return 'number of flat parts' + eq + 'changes of state on the way';
  }

  /* ============================================================
     PREDICT FIRST
     ============================================================ */
  const o = (v, label) => ({ v, label });
  /* tab 2 by hand: the easiest outer one freed, and the hardest inner one tried */
  const pair2 = S => { for (const k of ['A', 'B']) { const a = (S.freed || []).filter(f => f.tr === k && f.was <= 4 && f.was > 0).sort((x, y) => x.peak - y.peak)[0], b = (S.tries || []).filter(f => f.tr === k && f.was >= 5).sort((x, y) => y.peak - x.peak)[0]; if (a && b && b.peak > a.peak) return [a, b]; } return null; };
  /* tab 4 by hand: an edge particle that came apart, or an inside one that only shook */
  const gaveTo = (S, kind) => (S.given || []).find(q => q.done && q.kind === kind && (kind === 'apart' ? q.was >= 2 && q.was <= 4 : q.was >= 5));
  const AIM = { solid: [-60, -50], liquid: [80, 70], gas: [180, 170] };
  const PREDICT = {
    motion: { ask: S => { const a = START[S.p.state], b = AIM[S.p.state][0]; return 'You take ' + { solid: 'ice', liquid: 'water', gas: 'steam' }[S.p.state] + ' from ' + f0(a) + ' to ' + f0(b) + ' °C. Its particles will:'; }, options: [o('stop', 'Stop'), o('slow', 'Slow down, but keep moving'), o('same', 'Move just as before'), o('fast', 'Speed up')], about: S => S.p.state, answer: S => S.p.state === 'solid' ? 'slow' : 'fast', done: S => S.photos.some(e => S.p.state === 'solid' ? e.Tc <= AIM.solid[1] : e.Tc >= AIM[S.p.state][1]), now: S => (S.p.state === 'solid' ? 'Take a photo now. Then hold the cold block against the tray until it is below −50 °C, and take another.' : 'Take a photo now. Then shake the floor plate until it is above ' + AIM[S.p.state][1] + ' °C, and take another.'), why: S => { const e = S.photos.find(q => S.p.state === 'solid' ? q.Tc <= AIM.solid[1] : q.Tc >= AIM[S.p.state][1]) || { Tc: S.Tc }, a = speedOf(START[S.p.state]), b = speedOf(e.Tc); return a === b ? 'The same temperature means the same average speed.' : 'Temperature tells how fast they move on average: about ' + a + ' m/s before, ' + b + ' m/s now.' + (b < a ? ' They would have to be far colder than any freezer to be nearly still.' : ' Some are always faster and some slower.') + (S.photos.length > 1 && S.photos[0].ran ? ' In your photos a ball ran ' + f0(S.photos[S.photos.length - 2].ran) + ' ball widths, then ' + f0(S.photos[S.photos.length - 1].ran) + '.' : ''); } },
    forces: { ask: S => S.p.view === 'hand' ? 'You pull one particle off a corner of the block, then one from deep inside it. Which needs the harder pull?' : 'Tray B’s particles pull ' + (S.p.pull === 1 ? 'just as hard as' : S.p.pull === 2 ? 'twice as hard as' : S.p.pull === 0.5 ? 'half as hard as' : S.p.pull + ' times as hard as') + ' tray A’s. Both are heated together on one plate. B will melt:',
      options: S => S.p.view === 'hand' ? [o('edge', 'The one on the corner'), o('same', 'Both the same'), o('in', 'The one inside')] : [o('low', 'At a lower temperature'), o('same', 'At the same temperature'), o('high', 'At a higher temperature')], about: S => [S.p.view, S.p.view === 'hand' ? '' : S.p.pull].join(), answer: S => S.p.view === 'hand' ? 'in' : S.p.pull > 1.01 ? 'high' : S.p.pull < 0.99 ? 'low' : 'same',
      done: S => S.p.view === 'hand' ? !!pair2(S) : S.mA != null && S.mB != null || S.Th >= 1.449, now: S => S.p.view === 'hand' ? (S.freed.some(f => f.was <= 4) ? 'Now take hold of one deep inside the same tray’s block (tray ' + S.freed.filter(f => f.was <= 4).pop().tr + '), with six neighbours, and pull.' : 'Take hold of a particle at a corner or an edge, and pull it right off.') : 'Push the lever of the hot plate up, and watch which tray loses its pattern first.',
      why: S => { if (S.p.view === 'hand') { const q = pair2(S) || [{ was: 3, peak: 1 }, { was: 6, peak: 2 }]; return 'The outer one had ' + q[0].was + (q[0].was === 1 ? ' neighbour' : ' neighbours') + ' and took a pull of ' + q[0].peak.toFixed(1) + '. The inside one had ' + q[1].was + ' and ' + (q[1].free ? 'took ' : 'was still held at ') + q[1].peak.toFixed(1) + '. Every neighbour pulls, so more neighbours hold harder.'; } return (S.mB == null ? 'B has not melted even at the top of the plate. ' : '') + 'Melting means moving fast enough to slip past your neighbours. If they pull harder, the particles must move faster first, so it must be hotter.'; } },
    read: { ask: S => 'Look at the yellow “?” on the grey line. What will be in the beaker at that moment?', options: [o('s', 'Only solid'), o('sl', 'Solid and liquid together'), o('l', 'Only liquid'), o('lg', 'Liquid turning to gas')], about: S => [S.p.strip, S.p.sub].join(), answer: S => stripOf(S.p).at(stripOf(S.p).marks[MARK[S.p.strip]]).what, done: S => hitQ(S), now: S => S.atQ != null ? 'Your pen had left the grey line at the “?”, so your beaker was in another state. Slide the finger back along the red line, then drive on from there.' : 'Push the lever and drive the pen along the grey line, past the “?”.', why: S => ({ sl: 'Solid and liquid stay at one temperature while they are there together. When the last solid goes, the line climbs again. Why it stays flat is the next tab.', l: S.p.strip === 4 ? 'Flat here because the heater was off: all of it was liquid, just waiting. Look into the beaker: no solid.' : 'The line is climbing above the melting point, so all of it was liquid.', s: 'The line is below the melting point, so all of it was solid.', lg: 'It was at the boiling point.' })[stripOf(S.p).at(stripOf(S.p).marks[MARK[S.p.strip]]).what] },
    plateau: { ask: S => { const p = S.p; if (p.grains === 'hand') return 'You give the same grain of energy to a particle on the edge, then to one deep inside. What will they do?'; const a = p.sub4 === 'stearic' && p.at !== 'melting' ? 'melting' : p.at; return { melting: 'Half of the ' + (p.sub4 === 'water' ? 'ice' : 'stearic acid') + ' has melted, at ' + f0(M.SUB[p.sub4].Tm) + ' °C.', warm: 'The water is at 40 °C.', boiling: 'The water is boiling, at 100 °C.' }[a] + ' The heater ' + (p.W4 > 0 ? 'goes on at ' + f0(p.W4) + ' W' : 'stays off') + '. In the next 30 seconds the thermometer will:'; }, options: S => S.p.grains === 'hand' ? [o('both', 'Both come apart'), o('edge', 'Only the edge one comes apart'), o('in', 'Only the inside one comes apart'), o('none', 'Both only shake')] : [o('up', 'Go up'), o('same', 'Stay the same'), o('down', 'Go down')], about: S => S.p.grains === 'hand' ? 'hand' : [S.p.at, S.p.W4, S.p.m4, S.p.sub4, S.p.grains].join(), answer: S => S.p.grains === 'hand' ? 'edge' : M.bench.answer(S.q0, S.p.W4, 30), done: S => S.p.grains === 'hand' ? !!(gaveTo(S, 'apart') && gaveTo(S, 'move')) : S.ts >= 30 && !S.off4 && S.p.grains === 'heater', now: S => S.p.grains === 'hand' ? (!S.given.length ? 'Carry a grain from the dish to a particle on the edge.' : !gaveTo(S, 'apart') ? (S.given.some(q => q.done && q.was <= 4) ? 'That edge one just held on: a few do. Try another at the edge, near a top corner.' : 'Now give one to a particle at the edge, near the top.') : 'Now give one to a particle deep inside, with six neighbours.') : S.p.W4 > 0 ? 'Push the heater in by its gold ring, and watch the thermometer for 30 seconds.' : 'Watch the thermometer for 30 seconds.', why: S => { if (S.p.grains === 'hand') return 'The edge one had only ' + ['no', 'one', 'two', 'three', 'four'][gaveTo(S, 'apart').was] + ' neighbours, so the grain was enough to pull it away. The inside one was held by six: it could only shake, and it passed the shaking on. So the window got a little hotter.'; const w = S.q.what, a = M.bench.answer(S.q0, S.p.W4, 30); return a === 'same' && S.p.W4 === 0 ? S.p.sub4 === 'stearic' ? 'The heater gives nothing. Solid and liquid stay at 69 °C together while the liquid slowly sets.' : 'The heater gives nothing. Ice and water stay at 0 °C together, and the melting almost stops.' : a === 'same' ? 'The heater gave energy all that time, and the thermometer did not move. So where did the energy go? Say it on the stage.' : a === 'up' ? 'Here there is only one state, or the last solid has gone. So the energy makes the particles faster, and the temperature climbs.' : 'No energy is coming in, and the warm beaker gives some to the room.' + (w ? '' : ''); } },
    predict: { ask: S => { const C = M.curve(cellP(S.p)), d = CARD[S.p.card][0]; return S.p.card === 'x' ? 'The card of substance X is blank. What will you read off its curve to find out what it is?' : d + ' is heated from ' + f0(C.pts[0].T) + ' to ' + f0(C.pts[C.pts.length - 1].T) + ' °C. How many flat parts will its curve have?'; }, options: S => S.p.card === 'x' ? [o('long', 'How long the flat parts last'), o('high', 'How high the flat parts are'), o('steep', 'How steep the slopes are'), o('total', 'How long it all takes')] : [o(0, 'None'), o(1, 'One'), o(2, 'Two'), o(3, 'Three')], about: S => S.p.card, answer: S => S.p.card === 'x' ? 'high' : M.curve(cellP(S.p)).count, done: S => S.c.done, now: S => S.p.card === 'x' ? 'Push the start lever. Then read the heights and name it.' : 'Draw your curve in blue: how many flat parts, and how high. Then push the start lever.', why: S => { if (S.p.card === 'x') return 'Each height is a melting or a boiling point, and those belong to the substance. How long a flat part lasts changes with the amount and the heater. Now name X on the stage.'; const n = M.curve(cellP(S.p)).count; return 'One flat part for each change of state on the way. ' + (SUBX(S.p.card) === 'co2' ? 'Dry ice has only one: it turns from solid straight to gas, with never a drop of liquid.' : n === 1 ? 'The second change is far above the end of this chart.' : 'Its height is set by how strongly its particles pull.'); } }
  };

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const sel = (key, label, opts, x) => Object.assign({ key, type: 'select', label, restructure: true, options: opts.map(q => ({ value: q[0], label: q[1] })) }, x), deg1 = v => f0(v);
  const melted = (pull) => { const w = WIN.init({ state: 'solid', pull, T: 0.22, N: 150, seed: 5, box: [28, 18.9] }); let T = 0.22; while (w.sh.s >= 0.40 && T < 1.45) { T += w.sh.s < 0.90 ? 0.0018 : 0.004; WIN.step(w, { T }, 0.13); } return T; };
  L.register({
    id: 'g7b-heating-curves',
    grade: 7, unit: '7B', topics: ['B4'],
    subject: 'chemistry',
    chapter: 'Chemical Reactions and Conservation of Matter',
    name: 'Heating Curves and Particle Forces — Where Is the Energy Going?',
    exams: ['NGSS MS-PS1-4', 'NGSS SEP 2 · using models', 'NGSS SEP 4 · analysing data', 'CAST'],
    weight: 'Investigation',
    is3D: true, autoplay: true, bloom: false,
    stageHint: S => ({ motion: 'Gold rings: shake, cool, take a photo', forces: typeof window !== 'undefined' && window.innerWidth < 640 ? '' : S.p.view === 'hand' ? 'Take hold of any particle and pull' : S.mA != null && S.mB != null ? '' : 'Gold rings: the hot plate, tray B’s pull', read: S.b && S.b.t >= stripOf(S.p).end ? tagsOK(S, stripOf(S.p)) ? '' : 'Drag each tag on to the line' : 'Gold rings: the lever, and a finger on the red line', plateau: S.p.grains === 'hand' ? 'Gold ring: carry a grain of energy' : S.ts >= 30 && S.q && flat4(S) ? '' : S.in4 ? 'Gold ring: pull the heater out' : 'Gold ring: push the heater in', predict: !S.p.go || S.p.card === 'x' && S.c && S.c.done ? '' : 'Gold ring: stop and draw again' })[S.p.setup],
    predict: PREDICT,
    plain: S => PLAIN[S.p.setup],
    lede: 'The heater is on and the ice is melting. What does the thermometer do, and <b>where does the energy go</b>? Shake a tray of particles with your own hand, <b>pull one off its neighbours</b>, ' +
      'drive a pen along a heating curve, and then draw the curve of a substance you have never seen, <b>before</b> it is heated.',
    params: preset({}),
    presets: [
      { name: 'Ice, at −5 °C', params: preset({}) },
      { name: 'Water, at 25 °C', params: preset({ state: 'liquid' }) },
      { name: 'Steam, at 120 °C', params: preset({ state: 'gas' }) },
      { name: 'Pull one off by hand', params: preset({ setup: 'forces' }) },
      { name: 'Heat both: B pulls twice as hard', params: preset({ setup: 'forces', view: 'heat' }) },
      { name: 'Heat both: B pulls half as hard', params: preset({ setup: 'forces', view: 'heat', pull: 0.5 }) },
      { name: 'Strip 1: steady heating', params: preset({ setup: 'read', strip: 1 }) },
      { name: 'Strip 3: heat it, then cool it back', params: preset({ setup: 'read', strip: 3 }) },
      { name: 'Strip 4: two flat parts', params: preset({ setup: 'read', strip: 4 }) },
      { name: 'Melting ice, 100 W', params: preset({ setup: 'plateau' }) },
      { name: 'Melting ice, 200 W', params: preset({ setup: 'plateau', W4: 200 }) },
      { name: 'Boiling water, a bigger flame', params: preset({ setup: 'plateau', at: 'boiling', W4: 400 }) },
      { name: 'Spend the energy yourself', params: preset({ setup: 'plateau', grains: 'hand' }) },
      { name: 'Dry ice', params: preset({ setup: 'predict' }) },
      { name: 'Water, one gram', params: preset({ setup: 'predict', card: 'water' }) },
      { name: 'Gallium, a metal that melts in your hand', params: preset({ setup: 'predict', card: 'gallium' }) },
      { name: 'Substance X', params: preset({ setup: 'predict', card: 'x' }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, options: SETUPS }] },
      { group: 'The particles', when: is('motion'), items: [
        sel('state', 'Start with a', [['solid', 'Solid'], ['liquid', 'Liquid'], ['gas', 'Gas']]),
        { key: 'Ts', label: 'Take it to', min: -60, max: -1, step: 1, unit: '°C', fmt: deg1, restructure: false, when: S => S.p.state === 'solid' }, { key: 'Tl', label: 'Take it to', min: 1, max: 99, step: 1, unit: '°C', fmt: deg1, restructure: false, when: S => S.p.state === 'liquid' }, { key: 'Tg', label: 'Take it to', min: 101, max: 200, step: 1, unit: '°C', fmt: deg1, restructure: false, when: S => S.p.state === 'gas' }] },
      { group: 'The camera', when: is('motion'), items: [
        { key: 'expo', label: 'Shutter stays open', min: 0.5, max: 4, step: 0.5, unit: 's', fmt: v => v.toFixed(1), restructure: false },
        { key: 'snap', type: 'toggle', label: 'Take a photo now', restructure: false }, { key: 'follow', type: 'toggle', label: 'Follow three particles', display: true, restructure: false }] },
      { group: 'The two trays', when: is('forces'), items: [
        { key: 'pull', label: 'Tray B’s pull (tray A: 1)', min: 0.5, max: 2, step: 0.25, unit: '×', fmt: v => String(v), restructure: true },
        sel('view', 'What to do', [['hand', 'Pull by hand'], ['heat', 'Heat both']]),
        sel('order', 'Weakest pull to strongest', [['none', 'Not said yet']].concat(ORD), { restructure: false, when: S => S.p.view === 'heat' })] },
      { group: 'The strip', when: is('read'), items: [
        sel('strip', 'Line to follow', [[1, '1: steady'], [2, '2: fast, then slow'], [3, '3: heat, then cool'], [4, '4: two flat parts']])] },
      { group: 'The beaker', when: is('read'), items: [
        { key: 'W', label: 'Lever: cool to heat', min: -200, max: 400, step: 10, unit: 'W', fmt: f0, restructure: false },
        sel('sub', 'Substance', [['water', 'Water'], ['stearic', 'Stearic acid (candles)']]),
        { key: 'm', label: 'How much', min: 20, max: 100, step: 10, unit: 'g', fmt: f0, restructure: true },
        { key: 'sp', label: 'Times real speed', min: 5, max: 60, step: 5, unit: '×', fmt: f0, restructure: false }] },
      { group: 'The beaker', when: is('plateau'), items: [
        sel('at', 'Start at', [['melting', 'Half melted'], ['warm', 'Warm water'], ['boiling', 'Boiling']], { when: S => S.p.sub4 === 'water' && S.p.grains === 'heater' }),
        { key: 'W4', label: 'Heater', min: 0, max: 400, step: 50, unit: 'W', fmt: f0, restructure: false, when: S => S.p.grains === 'heater' },
        { key: 'm4', label: 'How much', min: 20, max: 100, step: 10, unit: 'g', fmt: f0, restructure: true, when: S => S.p.grains === 'heater' },
        sel('sub4', 'Substance', [['water', 'Water'], ['stearic', 'Stearic acid (candles)']], { when: S => S.p.grains === 'heater' })] },
      { group: 'The particles', when: is('plateau'), items: [sel('grains', 'Who gives the energy', [['heater', 'The heater'], ['hand', 'You, grain by grain']]), sel('went', 'On the flat part the energy goes', [['none', 'Not said yet']].concat(WENT), { restructure: false, when: S => S.p.grains === 'heater' })] },
      { group: 'The cell', when: is('predict'), items: [
        sel('card', 'Substance', [['co2', 'Dry ice'], ['water', 'Water'], ['nitrogen', 'Nitrogen'], ['ethanol', 'Ethanol'], ['gallium', 'Gallium'], ['x', 'Substance X']]),
        { key: 'm5', label: 'How much', min: 0.5, max: 2, step: 0.1, unit: 'g', fmt: v => v.toFixed(1), restructure: true }, { key: 'P5', label: 'Heater', min: 5, max: 20, step: 1, unit: 'W', fmt: f0, restructure: true }] },
      { group: 'Your curve, in blue', when: is('predict'), items: [
        sel('nf', 'Flat parts', [[0, 'None'], [1, 'One'], [2, 'Two'], [3, 'Three']], { restructure: false, rebuild: true }),
        { key: 'f1', label: 'Height of the first', min: -220, max: 120, step: 1, unit: '°C', fmt: f0, restructure: false, when: S => S.p.nf > 0 }, { key: 'f2', label: 'Height of the second', min: -220, max: 120, step: 1, unit: '°C', fmt: f0, restructure: false, when: S => S.p.nf > 1 }, { key: 'f3', label: 'Height of the third', min: -220, max: 120, step: 1, unit: '°C', fmt: f0, restructure: false, when: S => S.p.nf > 2 }] },
      { group: 'Run it', when: is('predict'), items: [
        sel('go', 'The heater', [[0, 'Off: still drawing'], [1, 'Start']], { restructure: false }),
        sel('who', 'Substance X is', [['none', 'Not sure yet'], ['water', 'Water'], ['nitrogen', 'Nitrogen'], ['ethanol', 'Ethanol'], ['gallium', 'Gallium']], { restructure: false, when: S => S.p.card === 'x' })] }
    ],
    setup, step, drawStage, onDrag,
    onPointer(S, x, y, down, type) { if (type === 'pointerdown' && window.A3_7B) window.A3_7B.hit(S, x, y); },
    plots: [
      { title: S => ({ motion: 'How fast are they all going?', forces: S.p.view === 'heat' ? 'How much of each tray is still solid?' : 'Which ones were hard to free?', read: 'How long was each in the beaker?', plateau: 'The thermometer, second by second', predict: 'Your curve and the real one' })[S.p.setup], draw(S, g) { plot1(S, g); } },
      { title: 'What the paper strip has told you', draw(S, g) { plot2(S, g); } }
    ],
    readouts, equation,
    eqNote: S => NOTE[S.p.setup],
    problems: [
      { source: 'NGSS MS-PS1-4 · CAST pattern: comparing two readings', q: 'A water molecule in ice typically moves at 610 m/s at −5 °C and at 540 m/s at −60 °C. How much slower is that?', params: preset({}), predict: { label: 'slower by', unit: 'm/s', tol: 0.05 }, measure: () => speedOf(-5) - speedOf(-60), working: '610 − 540 = <b>70 m/s</b>, only about a tenth. It is solid ice at both temperatures: slower is not the same as still.' },
      { source: 'NGSS MS-PS1-4 · CAST pattern: using a model', q: 'An inside particle of the crystal touches 6 neighbours. One at an edge touches 3. How many times as many pulls hold the inside one?', params: preset({ setup: 'forces' }), predict: { label: 'times as many', unit: '', tol: 0.01 }, measure: () => 6 / 3, working: '6 ÷ 3 = <b>2 times</b>. So the edges and corners of a solid melt first.' },
      { source: 'NGSS MS-PS1-4 · CAST pattern: reading a heating curve', q: 'On strip 1 the line for 50 g of ice is flat from 21 s to 188 s, with a 100 W heater. How long did the ice take to melt?', params: preset({ setup: 'read', strip: 1 }), predict: { label: 'melting time', unit: 's', tol: 0.02 }, measure: () => 50 * M.SUB.water.Lf / 100, working: '188 − 21 = <b>167 s</b>. All that time ice and water were in the beaker together, at 0 °C.' },
      { source: 'NGSS MS-PS1-4 · CAST pattern: comparing two parts of a curve', q: 'With the same 100 W heater, 50 g of water needs 209 s to warm from 0 to 100 °C, and 1,129 s to boil away. About how many times as long does boiling take?', params: preset({ setup: 'plateau', at: 'boiling' }), predict: { label: 'times as long', unit: '', tol: 0.08 }, measure: () => M.SUB.water.Lv / (M.SUB.water.cl * 100), working: '1129 ÷ 209 = <b>5.4 times</b>. Pulling the particles of a liquid right apart takes far more energy than warming it from freezing to boiling.' },
      { source: 'NGSS MS-PS1-4 · CAST pattern: predicting for a new substance', q: 'Nitrogen melts at −210 °C and boils at −196 °C. It is heated from −220 °C to room temperature. How many flat parts will its curve have?', params: preset({ setup: 'predict', card: 'nitrogen' }), predict: { label: 'flat parts', unit: '', tol: 0.01 }, measure: () => M.curve({ sub: 'nitrogen' }).count, working: 'Both changes of state lie between −220 and 25 °C: one for melting, one for boiling, so <b>2</b>. They are only 14 °C apart.' }
    ],
    walkthrough: [
      { title: 'Shake it yourself', live: true, ask: 'Take the gold ring on the floor plate and shake it. What happens to the thermometer, and to the next photo?', reveal: '<b>The temperature climbs, and the light trails grow longer.</b> Your hand gave the particles energy, just as a heater does.', params: preset({ state: 'liquid' }) },
      { title: 'Corner or inside?', live: true, ask: 'Pull a corner particle off tray A, then try one from the middle. Which holds harder, and why?', reveal: '<b>The inside one: six neighbours pull on it, not two or three.</b> There is no glue. Each particle simply pulls on the ones it touches.', params: preset({ setup: 'forces' }) },
      { title: 'Follow the line', live: true, ask: 'Push the lever until the pen runs along the grey line. On the flat part, can you push the pen off it?', reveal: '<b>No. However hard you heat, it stays at 0 °C until the last ice has gone.</b> More power only makes the flat part shorter.', params: preset({ setup: 'read', strip: 1 }) },
      { title: 'Take the heater away', live: true, ask: 'Push the heater in. Then pull it out while ice is still melting. What stops, and what stays the same?', reveal: '<b>The melting stops. The thermometer still says 0.0 °C.</b> The heater was not keeping it at 0 °C: ice and water together do that. It was only pulling particles apart.', params: preset({ setup: 'plateau' }) },
      { title: 'Draw before you heat', live: true, ask: 'Read the card for nitrogen. Choose how many flat parts, lift each one to its height, then push the lever.', reveal: '<b>Flats at −210 °C and −196 °C, close together.</b> The heights come from the card; how long each one lasts depends on how much there is and how strong the heater is.', params: preset({ setup: 'predict', card: 'nitrogen' }) }
    ],
    quiz: [
      { q: 'The particles in an ice cube in the freezer…', options: ['are perfectly still', 'shake in their places', 'float about freely', 'have melted'], answer: 1, why: 'Colder means slower, not still. In a solid each particle shakes about its own place.' },
      { q: 'Ice is melting in a beaker over a strong flame. The thermometer reads 0 °C and stays there. Why?', options: ['The thermometer is broken', 'The energy is pulling particles away from their neighbours', 'The flame is too weak', 'Ice cannot take in heat'], answer: 1, why: 'The energy goes into pulling apart, not into moving faster. Temperature is how fast.' },
      { q: 'Water is boiling. You turn the flame up. The water…', options: ['gets hotter than 100 °C', 'boils away sooner, still at 100 °C', 'cools down', 'stops boiling'], answer: 1, why: 'More energy each second frees more particles each second. They are no faster.' },
      { q: 'Substance P melts at 20 °C and substance Q at 800 °C. What does that tell you?', options: ['P’s particles pull on each other more strongly', 'Q’s particles pull on each other more strongly', 'Q’s particles are bigger', 'Nothing'], answer: 1, why: 'The stronger the pull, the faster the particles must move before they can slip past each other.' }
    ],
    notes: '<b>Where this shows up.</b><ul>' +
      '<li><b>Ice in a drink</b> keeps it at 0 °C until the last piece has gone: it takes in heat without warming until it has all melted.</li>' +
      '<li><b>Testing a medicine or a chocolate:</b> factories draw heating curves to check what a sample is and whether it is pure.</li>' +
      '<li><b>Dry ice</b> keeps food frozen on aeroplanes and leaves no puddle.</li></ul>' +
      '<b>What the lab leaves out.</b> The particle tray is a model: round balls in one layer, not water, in very slow motion, with a pull shaped so that it melts sharply. Its flat part wavers a little; the numbers come from the beaker. The insulated cell loses no energy, and its lid is drawn higher than true, by a factor the lab tells you. The small beaker is drawn about twice its real size so that you can see the ice. Some warming energies (stearic acid, solid ethanol) are estimates.' +
      '<div class="pyq"><em>Misconception to catch</em> “Heating always makes things hotter.” During a change of state it does not. The energy is at work, pulling particles apart.</div>'
  });

  L.models = L.models || {};
  L.models['g7b-heating-curves'] = Object.assign({}, M, { BASE: () => preset({}), SETUPS, melted, speedOf });
})(window.InsightLab);
