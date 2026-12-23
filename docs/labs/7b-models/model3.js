/* 7B-3 Heating Curves and Particle Forces — two engines (no drawing, no DOM, no random, no clock). Stands alone.
   A. win   — a particle window: round particles in ONE layer, solved by Newton's laws with a real pair force.
              Units: length = one ball (σ), mass = one ball, energy = the depth of one neighbour's pull at pull 1 (ε), temperature in ε per particle.
   B. bench — a heater on a real sample: enthalpy method, SI-like (g, J, W, s, °C).
   Tags: [NIST] WebBook, read for this file; [WP] Wikipedia, read for this file; [GE] Giauque & Egan 1937 data as printed in arXiv 1403.4403, read for this file;
   [CRC] from memory of the tables; [EST] an estimate. */
(function (root) {
  'use strict';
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

  root.M7B3 = { win, bench, cell, curve, score, strip, speed, SUB, copy };
})(typeof globalThis !== 'undefined' ? globalThis : this);
