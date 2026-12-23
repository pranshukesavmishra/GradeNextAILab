/* ============================================================
   GRADE 8 · UNIT D · WAVES AND INFORMATION
   8D-1  Waves on a Rope, a Spring and a Tank
   (D1.1 amplitude, wavelength, frequency, period; D1.2 wave speed; D1.3 amplitude and energy;
    D1.4 transverse and longitudinal; D1.5 modelling wave behaviour from data)

     properties — a cord shaken by a crank or by the student's hand; time stops, flags measure it.
     speed      — two cords, two clocks: what makes a wave arrive sooner?
     energy     — a wave tank, a nodding duck and 25 lamps: energy goes with height × height.
     types      — one long spring shaken along or across, and a bead in water waves.
     data       — crests over a hidden sea floor: spacing gives speed, speed gives depth.
   Registration and the models load without a page; only the drawing uses window.
   ============================================================ */
(function (L) {
  'use strict';
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  /* ============================================================
     8D-1 MODELS — a cord, a long spring, a wave flume and a bay.
     Pure functions, SI units, no page: Math, Array, Float64Array and Object only.
     ============================================================ */
  const G9 = 9.81, W2PI = 2 * Math.PI, RHOW = 1000;
  const lim8 = (v, a, b) => v < a ? a : v > b ? b : v;
  const sst = (a, b, v) => { const u = lim8((v - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };

  /* ------------------------------------------------------------
     THE LINE: S y_xx = mu y_tt + mu g y_t, stepped by leapfrog at 0.98 of the stability limit whatever dt the
     stage asks for (the drawing interpolates), so slow motion changes nothing. The energy account is exact.
     ------------------------------------------------------------ */
  function lineNew(o) {
    // o = { L, nodes, S (pull, N), mu (kg/m), gamma (1/s), end: 'absorb' | 'fixed' | 'free' }
    const n = o.nodes || 240, z = () => new Float64Array(n);
    const R = { L: o.L, n, dx: o.L / (n - 1), S: o.S, mu: o.mu, gamma: o.gamma || 0, end: o.end || 'absorb', ymax: o.ymax || 0.15,
      y: z(), v: z(), p0: z(), p1: z(), t: 0, ti: 0, in: 0, lost: 0, out: 0, probes: [], hand: { y: 0, v: 0, to: 0 } };
    return lineSet(R, {});
  }
  function lineSet(R, o) {
    // change the pull or the cord while it runs; stored energy changes with the pull, so the account restarts from now
    if (o.S != null) R.S = o.S; if (o.mu != null) R.mu = o.mu; if (o.end) R.end = o.end; if (o.gamma != null) R.gamma = o.gamma;
    R.c = Math.sqrt(R.S / R.mu); R.dt = 0.98 * R.dx / R.c; R.in = lineEnergy(R).E; R.lost = R.out = 0; return R;
  }
  function lineEnergy(R) {
    // the leapfrog's own energy (kinetic at the half step, stretch between the two steps): conserved to rounding
    const { n, p0, p1, v, dx } = R, m = R.mu * dx; let KE = 0, PE = 0;
    for (let i = 1; i < n; i++) { KE += v[i] * v[i] * (i === n - 1 ? 0.5 : 1); PE += (p0[i] - p0[i - 1]) * (p1[i] - p1[i - 1]); }
    KE *= 0.5 * m; PE *= 0.5 * R.S / dx; return { KE, PE, E: KE + PE, in: R.in, lost: R.lost, out: R.out };
  }
  function lineSub(R, y0) {
    // one inner step; the driven end goes to y0
    const { n, p0, p1, v, dx, dt } = R, m = R.mu * dx, r = R.S / dx * dt / m, h = R.gamma * dt / 2, q1 = 1 - h, q2 = 1 / (1 + h), N = n - 1;
    const v0 = (y0 - p1[0]) / dt, F0 = -R.S * (p1[1] - p1[0]) / dx; R.in += F0 * 0.5 * (v[0] + v0) * dt; v[0] = v0;
    let s = 0;
    if (h) for (let i = 1; i < N; i++) { const a = v[i], b = (q1 * a + r * (p1[i - 1] - 2 * p1[i] + p1[i + 1])) * q2; v[i] = b; s += (a + b) * (a + b); }
    else for (let i = 1; i < N; i++) v[i] += r * (p1[i - 1] - 2 * p1[i] + p1[i + 1]);
    if (R.end === 'fixed') v[N] = 0;
    else {
      const Z = R.end === 'absorb' ? Math.sqrt(R.S * R.mu) : 0, e = Z * dt / m, a = v[N];   // half a node of cord, and the felt: force = -Z v
      const b = ((1 - h - e) * a - 2 * r * (p1[N] - p1[N - 1])) / (1 + h + e), w = (a + b) / 2; v[N] = b; R.out += Z * w * w * dt; s += 0.5 * (a + b) * (a + b);
    }
    if (h) R.lost += m * R.gamma * s / 4 * dt;
    p0.set(p1); p1[0] = y0; for (let i = 1; i < n; i++) p1[i] += v[i] * dt;
    R.ti += dt; for (const p of R.probes) probeSub(R, p);
  }
  function lineStep(R, dt, drive) {
    // drive: a function of time (a machine: followed exactly) or a number (a hand: smoothed, and never faster than half the wave speed)
    const t1 = R.t + dt, H = R.hand, from = H.to, isF = typeof drive === 'function', to = isF ? 0 : lim8(+drive || 0, -R.ymax, R.ymax), w = 1 / (2 * R.dt), vm = 0.5 * R.c, d = R.dt;
    while (R.ti < t1 - 1e-12) {
      if (isF) { const y = drive(R.ti + d); H.v = (y - R.p1[0]) / d; H.y = y; }
      else { const g = from + (to - from) * lim8((R.ti + d - R.t) / dt, 0, 1); H.v = lim8(H.v + d * (w * w * (g - H.y) - 2 * w * H.v), -vm, vm); H.y += H.v * d; }
      lineSub(R, H.y);
    }
    H.to = isF ? H.y : to; R.t = t1;
    const a = lim8((R.ti - t1) / d, 0, 1), { y, p0, p1, n } = R; for (let i = 0; i < n; i++) y[i] = p1[i] + (p0[i] - p1[i]) * a;
  }
  const lineAt = (R, x, f) => { const u = lim8(x / R.dx, 0, R.n - 1.000001), i = u | 0, a = u - i, y = f || R.y; return y[i] * (1 - a) + y[i + 1] * a; };
  const lineSlope = (R, x) => { const i = lim8(Math.round(x / R.dx), 1, R.n - 2); return (R.y[i + 1] - R.y[i - 1]) / (2 * R.dx); };
  /* J per metre at every node */
  function lineDensity(R, out) {
    const n = R.n, D = out || new Float64Array(n), y = R.y, v = R.v;
    for (let i = 0; i < n; i++) { const a = i ? i - 1 : 0, b = i < n - 1 ? i + 1 : i, s = (y[b] - y[a]) / ((b - a) * R.dx); D[i] = 0.5 * R.mu * v[i] * v[i] + 0.5 * R.S * s * s; }
    return D;
  }

  /* a watcher tied to one place: when the front came (first 1 % of the amplitude A), its period, how many full bobs, its history */
  function probe(R, x, o) {
    o = o || {}; const u = lim8(x / R.dx, 0, R.n - 1.000001), p = { x, i: u | 0, a: u - (u | 0), A: o.A || 0, t1: null, max: 0, min: 0, ups: [], n: 0, st: 0, T: null, t: [], y: [], next: 0, every: o.every || 0.004, keep: o.keep || 4000 };
    R.probes.push(p); return p;
  }
  function probeSub(R, p) {
    const i = p.i, a = p.a, y0 = R.p0[i] * (1 - a) + R.p0[i + 1] * a, y = R.p1[i] * (1 - a) + R.p1[i + 1] * a, t = R.ti, d = R.dt;
    if (y > p.max) p.max = y; if (y < p.min) p.min = y;
    const A = p.A || Math.max(p.max, -p.min, 1e-4), th = 0.01 * A;
    if (p.t1 == null && Math.abs(y) > th) p.t1 = t - d * lim8((Math.abs(y) - th) / Math.max(1e-15, Math.abs(y - y0)), 0, 1);
    if (p.st === 0 && y > 0.3 * A) p.st = 1; else if (p.st === 1 && y < -0.3 * A) p.st = 2;
    else if (p.st === 2 && y > -0.02 * A) { p.st = 0; p.n++; p.ups.push(t - d * lim8((y + 0.02 * A) / Math.max(1e-15, y - y0), 0, 1)); if (p.ups.length > 1) p.T = p.ups[p.ups.length - 1] - p.ups[p.ups.length - 2]; if (p.ups.length > 50) p.ups.shift(); }
    if (t >= p.next) { p.t.push(t); p.y.push(y); p.next = t + p.every; if (p.t.length > p.keep) { p.t.splice(0, p.keep >> 2); p.y.splice(0, p.keep >> 2); } }
  }
  /* the race clock: from the hand's own first 1 % to the far lamp's first 1 %, so a taller or quicker shake gets no head start */
  const clock = (near, far) => near.t1 == null || far.t1 == null ? null : far.t1 - near.t1;

  /* a crank: n whole shakes that begin and end at rest (n = 0: non-stop). o.A and o.f may be changed while it turns */
  function shaker(o, t0) {
    const D = { o, ph: 0, t: t0 || 0, A: o.A, f: o.f, done: false };
    const fn = t => {
      const dt = Math.max(0, t - D.t), q = 1 - Math.exp(-dt * o.f / 0.15), n = o.n || 0; D.t = t; D.f += (o.f - D.f) * q; D.A += (o.A - D.A) * q;
      if (D.done) return 0; D.ph += D.f * dt;
      if (n && D.ph >= n) { D.done = true; return 0; }
      if (o.kind === 'pulse') { if (D.ph >= 1) { D.done = true; return 0; } return D.A * 0.5 * (1 - Math.cos(W2PI * D.ph)); }
      return D.A * Math.sin(W2PI * D.ph) * sst(0, 0.1, D.ph) * (n ? sst(0, 0.1, n - D.ph) : 1);
    };
    fn.D = D; return fn;
  }
  /* crest places along any row of heights: local tops above min, set between the nodes by a parabola; sign -1 finds troughs */
  function crests(y, dx, o) {
    o = o || {}; const s = o.sign || 1, n = o.n || y.length, C = []; let top = 0; for (let i = 0; i < n; i++) top = Math.max(top, s * y[i]);
    const min = o.min != null ? o.min : 0.5 * top; if (!(top > 1e-6)) return C;
    for (let i = 1; i < n - 1; i++) { const a = s * y[i - 1], b = s * y[i], c = s * y[i + 1]; if (b > min && b > a && b >= c) { const q = a - 2 * b + c, e = q ? 0.5 * (a - c) / q : 0; C.push({ x: (i + e) * dx, y: s * (b - 0.25 * (a - c) * e) }); } }
    return C;
  }
  /* crest to crest, averaged; null when fewer than two crests are on the cord */
  /* the moment of each top in a record of height against time: one top for each swing above the rest line, however flat it is.
     t need not be evenly spaced. A top counts only when the line has come back down */
  function topTimes(t, y, th) { const U = []; let k = -1; for (let i = 0; i < y.length; i++) { if (y[i] > th && (k < 0 || y[i] > y[k])) k = i; if (k >= 0 && y[i] < 0) { let j = k; while (j + 1 < y.length && y[j + 1] > y[k] * 0.9995) j++; const a = y[k - 1], b = y[k], c = y[k + 1], q = a - 2 * b + c; U.push(j > k + 1 || !(q < 0) ? (t[k] + t[j]) / 2 : t[k] + 0.25 * (a - c) / q * (t[k + 1] - t[k - 1])); k = -1; } } return U; }
  /* the wavelength on a line now, from the places where it crosses the rest line (they are not moved by the wave dying away): null if there are not two */
  function waveOn(R, a, b) { let p = null, q = null, n = 0; for (let i = 1; i < R.n; i++) { const u = R.y[i - 1], v = R.y[i]; if (!(u * v < 0)) continue; const x = (i - 1 + u / (u - v)) * R.dx; if (x < a || x > b) continue; if (p == null) p = x; q = x; n++; } return n > 1 ? 2 * (q - p) / (n - 1) : null; }
  const spacing = C => C.length < 2 ? null : (C[C.length - 1].x - C[0].x) / (C.length - 1);

  /* ------------------------------------------------------------ THE CORD */
  const CORD = { L: 4.0, heavy: 0.020, light: 0.005, T: 2, nodes: 240 };
  const ropeNew = o => lineNew({ L: o.L || CORD.L, nodes: o.nodes || CORD.nodes, S: o.T, mu: o.mu, gamma: o.gamma, end: o.end, ymax: o.ymax });
  const ropeSet = (R, o) => lineSet(R, { S: o.T, mu: o.mu, end: o.end, gamma: o.gamma });
  const cordSpeed = (T, mu) => Math.sqrt(T / mu), cordPower = (mu, A, f, v) => 0.5 * mu * (W2PI * f * A) * (W2PI * f * A) * v;
  /* how far the still cord hangs below the straight line between its ends */
  const cordSag = (x, L, T, mu) => mu * G9 * x * (L - x) / (2 * T);
  /* The equation is for gentle slopes. On a real, steep cord the pattern runs at √(T/mu) along the cord itself, so along the
     room it is slower by (length ÷ arc length). s = greatest slope = 2πfA/v. Returns the fraction by which the speed is over-stated */
  function steepness(A, f, v) { const s = W2PI * f * A / v, n = 400; let a = 0; for (let i = 0; i < n; i++) { const c = s * Math.cos(W2PI * (i + 0.5) / n); a += Math.sqrt(1 + c * c); } return { slope: s, over: a / n - 1 }; }

  /* ------------------------------------------------------------
     THE SPRING: the same line twice, along and across. Along: S = k L. Across: S = k (L − L0).
     ------------------------------------------------------------ */
  const COIL = { L: 3.0, coils: 90, k: 0.90, m: 0.225, L0: 0.061, dia: 0.07, f: 4 };
  function springNew(o) {
    const q = Object.assign({}, COIL, o || {}), mu = q.m / q.L, n = 2 * q.coils + 1, mk = S => lineNew({ L: q.L, nodes: n, S, mu, gamma: q.gamma, end: q.end, ymax: q.ymax || 0.15 });
    return { o: q, along: mk(q.k * q.L), across: mk(q.k * (q.L - q.L0)), pull: q.k * (q.L - q.L0), t: 0 };
  }
  /* move the hand's end along the spring and/or across it: each a function of time or a number (a hand) */
  function springStep(S, dt, along, across) { lineStep(S.along, dt, along || 0); lineStep(S.across, dt, across || 0); S.t += dt; }
  /* where the piece of spring that rests at X is now: [along the floor, across the floor] */
  const springAt = (S, X) => [X + lineAt(S.along, X), lineAt(S.across, X)];
  /* all the coils, x then y, coil 0 at the hand */
  function springCoils(S, out) { const N = S.o.coils, D = out || new Float64Array(2 * N); for (let i = 0; i < N; i++) { const j = 2 * i + 1; D[2 * i] = j * S.along.dx + S.along.y[j]; D[2 * i + 1] = S.across.y[j]; } return D; }
  /* middles of the squeezed places, where they are on the floor now, with how much closer the coils are there (0.3 = 30 %) */
  function squeezes(S, o) {
    const R = S.along, n = R.n, q = new Float64Array(n); for (let i = 1; i < n - 1; i++) q[i] = (R.y[i - 1] - R.y[i + 1]) / (2 * R.dx); q[0] = 2 * q[1] - q[2]; q[n - 1] = 2 * q[n - 2] - q[n - 3];
    return crests(q, R.dx, Object.assign({ min: 0.02 }, o || {})).map(c => ({ x: c.x + lineAt(R, c.x), X: c.x, squeeze: c.y }));
  }
  const springSpeeds = o => { const q = Object.assign({}, COIL, o || {}); return { along: q.L * Math.sqrt(q.k / q.m), across: Math.sqrt(q.k * (q.L - q.L0) * q.L / q.m), pull: q.k * (q.L - q.L0) }; };

  /* ------------------------------------------------------------
     WATER: w² = g k tanh(k h) (surface tension matters only under a few cm of wavelength)
     ------------------------------------------------------------ */
  function waveK(T, h) {
    const w = W2PI / T, y = w * w * h / G9; let x = y < 1 ? Math.sqrt(y) : y;                       // x = k h, by Newton
    for (let i = 0; i < 12; i++) { const th = Math.tanh(x), d = (x * th - y) / (th + x * (1 - th * th)); x -= d; if (Math.abs(d) < 1e-12 * x) break; }
    return x / h;
  }
  function water(T, h) { const k = waveK(T, h), w = W2PI / T, c = w / k, q = 2 * k * h, cg = 0.5 * c * (1 + (q > 60 ? 0 : q / Math.sinh(q))); return { k, w, lambda: W2PI / k, c, cg }; }
  /* the depth that gives waves of period T the speed c; null when even bottomless water is not that fast */
  function depthFrom(c, T) { const w = W2PI / T, q = w * c / G9; return !(c > 0) || q >= 1 ? null : 0.5 * Math.log((1 + q) / (1 - q)) * c / w; }
  const waterPower = (A, T, h, rho) => 0.5 * (rho || RHOW) * G9 * A * A * water(T, h).cg;              // W per metre of crest
  /* a bit of water that rests at depth z (z ≤ 0) under eta = A cos(kx − wt): how far it is from home, forward and up */
  function orbit(A, T, h, z, x, t) { const { k, w } = water(T, h), p = k * x - w * t, s = Math.sinh(k * h); return [-A * Math.cosh(k * (z + h)) / s * Math.sin(p), A * Math.sinh(k * (z + h)) / s * Math.cos(p)]; }
  /* the loops do not quite close: Stokes drift at depth z, less the return flow of a closed channel, in m/s */
  function drift(A, T, h, z) { const { k, w } = water(T, h), s = Math.sinh(k * h); return A * A * w * k * Math.cosh(2 * k * (z + h)) / (2 * s * s) - A * A * w / (2 * h * Math.tanh(k * h)); }
  /* full stroke at still-water level of a paddle hinged on the floor (Biésel) */
  function paddleStroke(A, T, h) { const q = waveK(T, h) * h, s = Math.sinh(q); return 2 * A * q * (Math.sinh(2 * q) + 2 * q) / (4 * s * (q * s - Math.cosh(q) + 1)); }

  /* ------------------------------------------------------------
     THE FLUME: every stretch of wave keeps the amplitude the paddle gave it and travels at the GROUP speed.
     The duck takes a fixed share of the power over its own length; the rest runs on to the beach.
     ------------------------------------------------------------ */
  const FLUME = { L: 16, W: 1, h: 2, T: 2, xd: 8, ld: 1.2, take: 0.90, elec: 0.81, slew: 0.0625, ref: 0.05 };
  function flumeNew(o) {
    // o = { A (already running everywhere from the start, m; 0 = still), duck: true | false } and any of FLUME
    const q = Object.assign({}, FLUME, { A: 0, duck: true }, o || {}), w = water(q.T, q.h), dh = 0.02, N = Math.ceil(q.L / w.cg / dh) + 4;
    const F = Object.assign({ o: q, dh, N, hA: new Float64Array(N).fill(q.A), hD: new Float64Array(N).fill(q.duck ? 1 : 0), m: 0, t: 0, A: q.A, dk: q.duck ? 1 : 0, in: 0, duck: 0, elec: 0, beach: 0, full: 0, E0: 0 }, w, { lampW: q.elec * waterPower(q.ref, q.T, q.h) * q.W });
    F.E0 = flumeStored(F); return F;
  }
  const flumeHist = (F, H, age) => { const u = lim8(age / F.dh + (F.t / F.dh - F.m), 0, F.N - 2), i = Math.floor(u), a = u - i, N = F.N, j = F.m % N; return H[(j - i + 2 * N) % N] * (1 - a) + H[(j - i - 1 + 2 * N) % N] * a; };
  /* amplitude of the passing waves at x, m */
  function flumeAmp(F, x) {
    const q = F.o, A = flumeHist(F, F.hA, x / F.cg), s = lim8((x - q.xd) / q.ld + 0.5, 0, 1);
    return s ? A * Math.sqrt(1 - q.take * s * flumeHist(F, F.hD, Math.max(0, x - q.xd - q.ld / 2) / F.cg)) : A;
  }
  const flumeEta = (F, x) => flumeAmp(F, x) * Math.cos(F.k * x - F.w * F.t);
  const flumeP = (F, A) => 0.5 * RHOW * G9 * A * A * F.cg * F.o.W;
  const flumeStored = F => { let s = 0; const n = 640, d = F.o.L / n; for (let i = 0; i < n; i++) { const a = flumeAmp(F, (i + 0.5) * d); s += a * a; } return 0.5 * RHOW * G9 * s * d * F.o.W; };
  function flumeStep(F, dt, A, duck) {
    // the paddle walks to amplitude A at the slew rate (25 cm in 4 s); lifting the duck out or in takes a second
    const q = F.o, t1 = F.t + dt; if (duck != null) q.duck = !!duck; if (A == null) A = F.A;
    while (F.t < t1 - 1e-12) {
      const d = Math.min((F.m + 1) * F.dh - F.t, t1 - F.t), st = q.slew * d; F.A += lim8(A - F.A, -st, st); F.dk += lim8((q.duck ? 1 : 0) - F.dk, -d, d);
      F.t += d; if (F.t > (F.m + 1) * F.dh - 1e-9) { F.m++; F.t = F.m * F.dh; F.hA[F.m % F.N] = F.A; F.hD[F.m % F.N] = F.dk; }
      let a = 0; for (let i = 0; i < 4; i++) { const u = flumeHist(F, F.hA, (q.xd + ((i + 0.5) / 4 - 0.5) * q.ld) / F.cg); a += u * u / 4; }
      const D = flumeP(F, Math.sqrt(a)) * q.take * F.dk; F.in += flumeP(F, F.A) * d; F.duck += D * d; F.elec += D * d * q.elec / q.take; F.beach += flumeP(F, flumeAmp(F, q.L)) * d; F.Pduck = D;
      if (A > 0 && Math.abs(flumeHist(F, F.hA, q.xd / F.cg) / A - 1) < 0.02) F.full += d / q.T; else F.full = 0;    // full-height waves that have come to the duck
    }
  }
  /* what the meters read now: W arriving at the duck, W to the lamps, lamps lit, amplitude before and behind */
  function flumeRead(F) {
    const q = F.o, a = flumeAmp(F, q.xd - q.ld / 2 - 0.05), b = flumeAmp(F, q.xd + q.ld / 2 + 0.05), P = flumeP(F, a), E = (F.Pduck || 0) * q.elec / q.take;
    return { arriving: P, electric: E, lamps: lim8(Math.floor(E / F.lampW + 0.04), 0, 25), before: a, behind: b, past: a > 0 ? b * b / (a * a) : 0 };
  }

  /* ------------------------------------------------------------
     THE BAY: x along the shore 0–600 m, y from the open sea (0) to the beach (400). Depths in metres.
     ------------------------------------------------------------ */
  const BAY = { W: 600, D: 400, nx: 241, ny: 161, deep: 8, edge: 20, shore: 350, ship: 300, jetty: { x: 300, y: 345 },
    1: { top: 2.5, y0: 130, y1: 250, gap: 400, gw: 120 }, 2: { top: 4.0, y0: 130, y1: 250, gap: 190, gw: 120 }, 3: { top: 20, y0: 80, y1: 300 } };
  function bayDepth(bay, x, y) {
    // y0..y1 is the foot-to-foot width, with 20 m of slope inside each edge; the gap is 120 m wide at half height
    const b = BAY[bay], e = BAY.edge, on = sst(b.y0, b.y0 + e, y) * (1 - sst(b.y1 - e, b.y1, y)), g = b.gw ? sst(b.gw / 2 - e / 2, b.gw / 2 + e / 2, Math.abs(x - b.gap)) : 1;
    return BAY.deep + (b.top - BAY.deep) * on * g - 7 * sst(BAY.shore, BAY.D + 10, y);
  }
  /* seconds for a crest to come from the open edge to every place: |grad tau| = 1/c(depth), by fast sweeping */
  function bayNew(o) {
    // o = { bay, T, A (m), nx, ny }
    const nx = o.nx || BAY.nx, ny = o.ny || BAY.ny, d = BAY.W / (nx - 1), N = nx * ny, h = new Float64Array(N), s = new Float64Array(N), tau = new Float64Array(N).fill(1e9), tb = [];
    for (let i = 0; i <= 420; i++) tb.push(1 / water(o.T, Math.max(0.05, i * 0.05)).c);                       // slowness every 5 cm of depth
    for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) { const z = !i || (j * d > BAY[o.bay].y0 && j * d < BAY[o.bay].y1) ? bayDepth(o.bay, i * d, j * d) : h[k - 1], u = lim8(z * 20, 1, 419.99), m = u | 0; h[k] = z; s[k] = (tb[m] + (tb[m + 1] - tb[m]) * (u - m)) * d; }
    for (let i = 0; i < nx; i++) tau[i] = 0;
    let sweeps = 0;
    for (let it = 0, ch = 1; it < 12 && ch > 1e-3; it++) {
      ch = 0;
      for (let q = 0; q < 4; q++) {
        const di = q === 0 || q === 3 ? 1 : -1, dj = q < 2 ? 1 : -1, i0 = di > 0 ? 0 : nx - 1; sweeps++;
        for (let jj = 1, j = dj > 0 ? 1 : ny - 1; jj < ny; jj++, j += dj) for (let ii = 0, i = i0, k = j * nx + i0; ii < nx; ii++, i += di, k += di) {
          const l = i > 0 ? tau[k - 1] : 1e9, r = i < nx - 1 ? tau[k + 1] : 1e9, u = tau[k - nx], w = j < ny - 1 ? tau[k + nx] : 1e9, a = l < r ? l : r, b = u < w ? u : w, t0 = tau[k]; if (a >= t0 && b >= t0) continue;
          const f = s[k], e = a - b, v = e >= f ? b + f : e <= -f ? a + f : 0.5 * (a + b + Math.sqrt(2 * f * f - e * e)); if (v < t0 - 1e-9) { if (t0 - v > ch) ch = t0 - v; tau[k] = v; }
        }
      }
    }
    return { bay: o.bay, T: o.T, A: o.A || 0.5, nx, ny, d, h, tau, sweeps, outer: water(o.T, BAY.deep), hidden: water(o.T, BAY[o.bay].top) };
  }
  const bayTau = (B, x, y) => { const u = lim8(x / B.d, 0, B.nx - 1.000001), v = lim8(y / B.d, 0, B.ny - 1.000001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * B.nx + i, q = B.tau; return (q[k] * (1 - a) + q[k + 1] * a) * (1 - b) + (q[k + B.nx] * (1 - a) + q[k + B.nx + 1] * a) * b; };
  /* whole waves since the first crest came by: an integer is a crest; negative: the swell has not come yet */
  const phaseAt = (B, x, y, t) => (t - bayTau(B, x, y)) / B.T;
  /* the water's height; the swell's front is eased in over one wave. Height is not changed by depth (left out, say so) */
  const bayEta = (B, x, y, t) => { const p = phaseAt(B, x, y, t); return p <= -0.5 ? 0 : B.A * Math.cos(W2PI * p) * sst(-0.5, 0.5, p); };
  function bayGrad(B, x, y) { const e = B.d, xa = Math.max(0, x - e), xb = Math.min(BAY.W, x + e), ya = Math.max(0, y - e), yb = Math.min(BAY.D, y + e); return [(bayTau(B, xb, y) - bayTau(B, xa, y)) / (xb - xa), (bayTau(B, x, yb) - bayTau(B, x, ya)) / (yb - ya)]; }
  /* the crest nearest to a flag, found along the way the wave runs; null where no crest has come */
  function snapCrest(B, x0, y0, t) {
    const m = Math.round(phaseAt(B, x0, y0, t));
    for (const n of [m, m - 1, m + 1]) {                                  // the next one along if the nearest is still outside the bay
      if (n < 0) continue; const goal = t - n * B.T; let x = x0, y = y0; if (goal < 0) continue;
      for (let i = 0; i < 16; i++) { const g = bayGrad(B, x, y), q = g[0] * g[0] + g[1] * g[1], e = goal - bayTau(B, x, y); if (Math.abs(e) < 1e-4) break; x = lim8(x + e * g[0] / q, 0, BAY.W); y = lim8(y + e * g[1] / q, 0, BAY.D); }
      if (Math.abs(goal - bayTau(B, x, y)) < 0.05) return { x, y, n };
    }
    return null;
  }
  /* crest places up one line x = const (for drawing the crest lines) */
  function bayCrests(B, x, t) { const C = []; let p = phaseAt(B, x, 0, t); for (let j = 1; j < B.ny; j++) { const q = phaseAt(B, x, j * B.d, t), n = Math.floor(p); if (n >= 0 && n > q - 1e-12 && n <= p) C.push({ y: (j - 1 + (p - n) / Math.max(1e-12, p - q)) * B.d, n }); p = q; } return C; }
  /* skew: degrees between the flag line and the way the wave runs. Beside the gap the crests bend, and a slanted pair reads too
     deep (`depth`); `across` is the depth from the spacing taken square to the crests. */
  /* two flags: metres apart, how many waves lie between them, and what a notebook row says if the student calls it one wave */
  function flagRow(B, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, dist = Math.sqrt(dx * dx + dy * dy), waves = Math.abs(bayTau(B, b.x, b.y) - bayTau(B, a.x, a.y)) / B.T, g = bayGrad(B, (a.x + b.x) / 2, (a.y + b.y) / 2);
    const speed = dist / B.T, cos = dist ? Math.abs(g[0] * dx + g[1] * dy) / dist / Math.sqrt(g[0] * g[0] + g[1] * g[1]) : 1;
    return { dist, waves, n: Math.round(waves), one: Math.abs(waves - 1) < 0.08, skew: Math.acos(Math.min(1, cos)) * 180 / Math.PI, speed, depth: depthFrom(speed, B.T), across: depthFrom(speed * cos, B.T) };
  }
  /* the ship: from the front edge to the jetty, bent so that it crosses the hidden place at x = xm */
  function shipPath(bay, xm, n) { const b = BAY[bay], P = []; n = n || 139; for (let i = 0; i <= n; i++) { const y = BAY.jetty.y * i / n, s = sst(0, b.y0, y) * (1 - sst(b.y1, BAY.jetty.y, y)); P.push({ x: BAY.ship + (xm - BAY.ship) * s, y }); } return P; }
  /* least water on the way, and where a ship that needs `draught` metres stops (null: it gets there) */
  function shipRun(bay, P, draught) { let least = 1e9, at = null, stop = null; for (const p of P) { const h = bayDepth(bay, p.x, p.y); if (h < least) { least = h; at = p; } if (!stop && h < draught) stop = p; } return { least, at, stop, ok: !stop }; }

  const MODEL0 = { CORD, COIL, FLUME, BAY, lineNew, lineSet, lineStep, lineEnergy, lineDensity, lineAt, lineSlope, probe, clock, shaker, crests, topTimes, waveOn, spacing,
    ropeNew, ropeSet, ropeStep: lineStep, ropeEnergy: lineEnergy, cordSpeed, cordPower, cordSag, steepness,
    springNew, springStep, springAt, springCoils, squeezes, springSpeeds,
    waveK, water, depthFrom, waterPower, orbit, drift, paddleStroke, flumeNew, flumeStep, flumeAmp, flumeEta, flumeStored, flumeRead,
    bayDepth, bayNew, bayTau, phaseAt, bayEta, snapCrest, bayCrests, flagRow, shipPath, shipRun };

  /* ============================================================
     THE EXPERIMENTS: state, clock and hands
     ============================================================ */
  const SETUPS = [
    { value: 'properties', label: 'Measure a wave', teaches: ['D1.1'] },
    { value: 'speed', label: 'Race two waves', teaches: ['D1.2'] },
    { value: 'energy', label: 'Light lamps with waves', teaches: ['D1.3'] },
    { value: 'types', label: 'Which way does it move?', teaches: ['D1.4'] },
    { value: 'data', label: 'Read the sea floor', teaches: ['D1.5'] }
  ];
  const BASE = { setup: 'properties', drive: 'machine', pn: 3, pf: 5, pA: 5, freeze: false, load: 2, cord: 'heavy', bA: 5, bf: 5, eA: 15, duck: 'in', where: 'spring', dir: 'along', tA: 8, view: 'beside', bay: 1, T: 8, draught: 3, course: 300, send: false, drain: false, at: '' };
  const preset = o => Object.assign({}, BASE, o);
  const RATE = { properties: 0.1, speed: 1 / 30, energy: 1, types: 0.1, data: 4 };      // seconds of the experiment in one second on the stage
  const rateOf = p => p.setup === 'types' && p.where === 'water' ? 1 : RATE[p.setup];
  const slowText = p => ({ properties: 'Slowed 10 times', speed: 'Slowed 30 times · heights 2 × too tall', energy: 'Real time', types: p.where === 'water' ? 'Real time' : 'Slowed 10 times', data: 'Time 4 × faster · heights 10 × too tall' })[p.setup];
  const CL = 4.0, MU = { heavy: 0.020, light: 0.005, very: 0.045 }, WHITE = { load: 2, cord: 'heavy', A: 2, f: 5 }, NON = 7, TALL = 2;      // the cord bench: length, mass of each metre, and the white lane that never changes
  const CORDN = { heavy: 'heavy', light: 'light', very: 'very heavy' }, vOf = (load, cord) => Math.sqrt(load / MU[cord]);
  const ropeStep = lineStep, yAt = (R, x) => lineAt(R, x);
  /* the crests and troughs of a cord right now: [{ x, kind: 1 | −1 }] */
  function turns(R) { let m = 0; for (let i = 0; i < R.n; i++) m = Math.max(m, Math.abs(R.y[i])); if (m < 0.002) return []; return crests(R.y, R.dx, { min: 0.45 * m }).map(c => ({ x: c.x, kind: 1 })).concat(crests(R.y, R.dx, { min: 0.45 * m, sign: -1 }).map(c => ({ x: c.x, kind: -1 }))).sort((a, b) => a.x - b.x); }
  /* what two flags stand on, in words a student can check against the picture */
  function flagWord(S) {
    const p = S.p, k = turns(S.cord), on = x => k.find(q => Math.abs(q.x - x) < 0.07), a = on(S.fa), b = on(S.fb); if (!a || !b || a === b) return { d: Math.abs(S.fa - S.fb), text: 'flags not on crests yet' };
    const lo = Math.min(a.x, b.x), hi = Math.max(a.x, b.x), between = k.filter(q => q.x > lo + 0.02 && q.x < hi - 0.02).length, half = between + 1;
    return { d: Math.abs(S.fa - S.fb), a, b, half, text: half === 1 ? (a.kind > 0 ? 'crest to trough: half a wave' : 'trough to crest: half a wave') : half === 2 ? (a.kind > 0 ? 'crest to next crest: 1 wave' : 'trough to next trough: 1 wave') : half % 2 ? (half / 2).toFixed(1) + ' waves' : half / 2 + ' waves, not one' };
  }

  /* a steep shake is a different physics (a real cord would run slower): amplitude × frequency is kept to 50 cm each second */
  const gentle = (a, f, keep) => S => { const p = S.p; if (p[a] * p[f] > 50) { if (keep === a) p[f] = Math.max(3, Math.floor(50 / p[a])); else p[a] = Math.floor(50 / p[f]); } };

  function setup(S) {
    const p = S.p; gentle('pA', 'pf', 'pf')(S); gentle('bA', 'bf', 'bf')(S); const tab = S.for !== p.setup, fresh = !S.t || tab; if (tab && !p.at) p.freeze = p.send = p.drain = false; S.for = p.setup; S.tm = 0; S.ta = 0; S.owe = 0; S.done = false; S.press = null; S.quiet = false; S.guide = false; S.wl = null;
    if (fresh) { S.races = []; S.tries = []; S.rows = []; S.fa = 1.0; S.fb = 1.4; S.touched = false; }
    if (p.setup === 'properties') {
      S.cord = ropeNew({ T: 2, mu: MU.heavy }); S.rib = probe(S.cord, 2, { A: p.drive === 'hand' ? 0 : p.pA / 100, every: 0.002, keep: 1200 }); S.drv = shaker({ A: p.pA / 100, f: p.pf, n: p.pn < NON ? p.pn : 0 }); S.hand = 0; S.handMax = 0; S.lastMove = null; S.hold = p.freeze ? (p.pn < NON ? Math.min(0.40, 0.16 + p.pn / p.pf * 0.5) : 0.42) : null;
    }
    if (p.setup === 'speed') {
      S.white = ropeNew({ T: WHITE.load, mu: MU.heavy }); S.blue = ropeNew({ T: p.load, mu: MU[p.cord] }); S.dw = shaker({ A: WHITE.A / 100, f: WHITE.f, n: 0 }); S.db = shaker({ A: p.bA / 100, f: p.bf, n: 0 });
      S.pw = [probe(S.white, 0, { A: WHITE.A / 100 }), probe(S.white, CL, { A: WHITE.A / 100 })]; S.pb = [probe(S.blue, 0, { A: p.bA / 100 }), probe(S.blue, CL, { A: p.bA / 100 })]; S.fronts = []; S.tw = S.tb = null; S.hold = p.freeze ? 0.70 : null;
    }
    if (p.setup === 'energy') { S.flume = flumeNew({ L: 9.6, xd: XD, A: 0.05, duck: p.duck === 'in' }); S.hist = []; S.calm = 0; flumeStep(S.flume, 0.02, 0.05, p.duck === 'in'); if (S.lift == null || fresh) S.lift = p.duck === 'out' ? 1 : 0; }
    if (p.setup === 'types') { S.spring = springNew({}); S.drv = shaker({ A: p.tA / 100, f: COIL.f, n: 0 }); S.red = probe(p.dir === 'along' ? S.spring.along : S.spring.across, COIL.L / 2, { A: p.tA / 100 }); S.pen = []; S.slide = 0; S.grab = null; S.hold = null; }
    if (p.setup === 'data') {
      const key = p.bay + '|' + p.T; if (S.bayKey !== key || fresh) { if (S.bayKey !== key && !p.at && !tab) p.send = p.drain = false; S.bayKey = key; S.B = bayNew({ bay: p.bay, T: p.T }); S.rows = []; S.flags = [{ x: 172, y: 26 }, { x: 197, y: 26 }]; }
      S.level = 0; S.ship = 0; S.heel = 0; S.route = shipRun(p.bay, shipPath(p.bay, p.course), p.draught); S.shipEnd = null; S.hold = p.freeze ? shownAt(S) + 0.6 * p.T : null;
    }
    if (p.at) { jump(S); p.at = ''; }
    const H = HOME[p.setup === 'types' && p.where === 'water' ? 'water' : p.setup], k = p.setup + (p.setup === 'types' ? p.where : '');
    if (!S.cam || S.camFor !== k) { S.cam = L.Camera({ theta: H[0], phi: H[1], dist: 3, target: [0, 0, 0.2], fov: 0.72 }); S.cam.minDist = 0.4; S.cam.maxDist = 14; S.camFor = k; }
    if (!S.camIn) S.camIn = L.Camera({ theta: Math.PI, phi: 0.0, dist: 0.30, target: [0, 0, 0.05], fov: 1.15 });
  }
  /* a guided step speaks of a moment: run the model on to it, and hold it there */
  function jump(S) {
    const p = S.p, go = (t, h) => { for (let i = 0; i < 4000 && S.tm < t; i++) step(S, h); };
    if (p.setup === 'properties') { S.hold = 0.42; go(0.42, 0.05); const k = turns(S.cord), i = k.findIndex(q => q.kind > 0 && q.x > 0.3); if (i >= 0 && k[i + 1]) { S.fa = k[i].x; S.fb = k[i + 1].x; } S.done = true; }
    if (p.setup === 'speed') { S.hold = 0.70; go(0.70, 0.1); }
    if (p.setup === 'energy') { S.flume = flumeNew({ L: 9.6, xd: XD, A: p.eA / 100, duck: p.duck === 'in' }); S.lift = p.duck === 'out' ? 1 : 0; S.tm = 6; go(9.4, 0.05); }
    if (p.setup === 'types') { S.hold = 0.62; go(0.62, 0.05); }
    if (p.setup === 'data') { S.tm = S.hold = shownAt(S) + 0.6 * p.T; S.guide = true; }
    S.stopped = S.hold != null; S.quiet = true;
  }
  const HOME = { properties: [-2.18, 0.20], speed: [-0.98, 0.26], energy: [-1.86, 0.16], types: [-2.02, 0.62], water: [-1.5708, 0.07], data: [-1.86, 0.52] };
  const XD = 6;                                                     // the duck floats 6 m from the paddle
  const ETA = (F, x) => flumeEta(F, x + XD) * (x > 1.9 ? 1 - 0.92 * clamp((x - 1.9) / 1.6, 0, 1) : 1);      // the foam beach soaks up what is left
  const flumeAt = F => { const r = flumeRead(F); return { Ain: r.before, Aout: r.behind, power: r.arriving, elec: r.electric }; };
  /* the hidden place in each bay, and the moment three crests have crossed it */
  const HID = { 1: { x: 200, y: 190 }, 2: { x: 400, y: 190 }, 3: { x: 200, y: 190 } }, T0 = 0.6, sea = S => S.tm + T0 * S.p.T;
  const shownAt = S => bayTau(S.B, HID[S.p.bay].x, HID[S.p.bay].y) + (3 - T0) * S.p.T, bayShown = S => !!S.B && S.tm >= shownAt(S);

  function step(S, dt) {
    const p = S.p; S.ta += dt; const real = dt * rateOf(p);
    if (p.setup === 'energy') S.lift += ((p.duck === 'out' ? 1 : 0) - S.lift) * (1 - Math.exp(-dt / 0.5));
    if (p.setup === 'data') stepBay(S, dt);
    if (S.hold != null && S.tm >= S.hold) { S.stopped = true; return; } S.stopped = false;
    if (p.setup === 'properties') {
      S.tm += real; ropeStep(S.cord, real, p.drive === 'hand' ? S.hand : S.drv); const y0 = Math.abs(S.cord.y[0]); S.handMax = Math.max(S.handMax, y0); if (y0 > 0.012) S.lastMove = S.tm;
      if (!S.done) S.done = p.drive === 'hand' ? S.handMax > 0.012 && S.rib.max > 0.01 && S.tm - S.lastMove > 0.30 : p.pA === 0 ? S.ta > 4 : p.pn >= NON ? S.rib.n >= 5 : S.tm > 0.25 + p.pn / p.pf;
    }
    if (p.setup === 'speed') {
      if (S.ta < 0.9) return; S.tm += real; ropeStep(S.white, real, S.dw); ropeStep(S.blue, real, S.db); const F = S.fronts; S.xw = frontOf(S.pw, 10, S.tm); S.xb = frontOf(S.pb, S.blue.c, S.tm); if (!F.length || S.tm - F[F.length - 1][0] > 0.003) F.push([S.tm, S.xw, S.xb]);
      if (S.tw == null) S.tw = clock(S.pw[0], S.pw[1]); if (S.tb == null) S.tb = clock(S.pb[0], S.pb[1]);
      if (S.tw != null && S.tb != null && !S.done) { S.done = true; S.finAt = S.ta; const r = { load: p.load, cord: p.cord, v: CL / S.tb, A: p.bA, f: p.bf }; S.races = S.races.filter(q => !(q.load === r.load && q.cord === r.cord && q.A === r.A && q.f === r.f)); S.races.push(r); }
    }
    if (p.setup === 'energy') {
      S.tm += real; flumeStep(S.flume, real, S.tm < 1 ? 0.05 : p.eA / 100, p.duck === 'in'); const r = flumeAt(S.flume); if (!S.hist.length || S.tm - S.hist[S.hist.length - 1].t > 0.1) { S.hist.push(Object.assign({ t: S.tm }, r)); if (S.hist.length > 900) S.hist.shift(); }
      const goal = p.duck === 'in' ? S.flume.lampW * p.eA * p.eA / 25 : 0; S.level5 = Math.abs(r.elec - goal) < 0.02 * S.flume.lampW + 0.012 * goal && Math.abs(S.flume.A - p.eA / 100) < 1e-4; S.calm = S.level5 && S.tm > 4.4 ? S.calm + dt : 0; if (!S.done && S.calm > 2) { S.done = true; S.tries = S.tries.filter(q => q.A !== p.eA || q.duck !== p.duck); S.tries.push({ A: p.eA, duck: p.duck, W: r.elec }); }
    }
    if (p.setup === 'types') {
      const w = p.where === 'water'; if (S.ta < 0.6 && !S.grab) return; S.tm += real;
      if (!w) { const d = S.grab ? null : S.drv; if (S.grab) springStep(S.spring, real, S.grab[0], S.grab[1]); else springStep(S.spring, real, p.dir === 'along' ? d : 0, p.dir === 'along' ? 0 : d); }
      if (S.grab) return; const q = penAt(S), e = S.pen[S.pen.length - 1]; if (S.pen.length < 1500 && (w ? S.tm > 2.2 : true) && (!e || S.tm - e.t > (w ? 0.04 : 0.004))) S.pen.push({ t: S.tm, a: q[0], b: q[1] });
      if (!S.done && penCount(S) >= 3) { S.done = true; S.finAt = S.ta; } if (S.done) S.slide = clamp((S.ta - S.finAt - 0.4) / 1.6, 0, 1);
    }
    if (p.setup === 'data') S.tm += real;
  }
  const frontOf = (P, v, t) => P[0].t1 == null ? 0 : clamp(v * (t - P[0].t1), 0, CL);
  /* the pen: how far the red coil (along, across) or the red bead (forward, up) is from home, in metres */
  const penAt = S => { const p = S.p; if (p.where === 'water') { const e = sst(0, 2, S.tm), o = orbit(p.tA / 100, 2, 2, 0, 0, S.tm); return [o[0] * e, o[1] * e]; } return [lineAt(S.spring.along, COIL.L / 2), lineAt(S.spring.across, COIL.L / 2)]; };
  const penCount = S => S.p.where === 'water' ? Math.max(0, Math.floor((S.tm - 2.2) / 2)) : S.red.n;
  function stepBay(S, dt) {
    const p = S.p, ok = bayShown(S); if (p.send && ok && !p.drain) { const R = S.route, end = R.stop ? R.stop.y : BAY.jetty.y; if (S.ship < end) S.ship = Math.min(end, S.ship + dt * 48); else { S.shipEnd = R.stop ? 'aground' : 'landed'; if (R.stop) S.heel = Math.min(1, S.heel + dt / 1.2); } }
    if (p.drain && ok) S.level = Math.min(1, S.level + dt / 6); else if (!p.drain) S.level = Math.max(0, S.level - dt / 2);
    if (p.drain && ok && S.hold == null) S.hold = S.tm;
  }

  /* ============================================================
     THE STAGES
     ============================================================ */
  const BG = '#141A24', kit = () => window.KITMS, G8 = () => window.A3_8D, fm = v => v.toFixed(2) + ' m';
  /* what speed time runs at: a plate that is always there; buttons a finger can press */
  function plate(g, text) { const K0 = kit(), ctx = g.ctx, nar = g.w < K0.NARROW, h = nar ? 20 : 24; ctx.save(); ctx.font = '600 ' + (nar ? 10.5 : 12) + 'px "IBM Plex Sans",sans-serif'; const w = ctx.measureText(text).width + 20, x = g.w - w - 10, y = K0.HDR + 8; K0.card(ctx, x, y, w, h, { fill: 'rgba(40,30,8,.86)', stroke: 'rgba(255,207,110,.55)' }); ctx.fillStyle = '#FFE2A3'; ctx.textBaseline = 'middle'; ctx.fillText(text, x + 10, y + h / 2 + 0.5); ctx.restore(); return { x, y, w, h }; }
  function buttons(S, g, list) { const ctx = g.ctx, nar = g.w < 640, h = nar ? 30 : 32; ctx.save(); ctx.font = '700 ' + (nar ? 12 : 13) + 'px "IBM Plex Sans",sans-serif'; S._btn = []; let x = g.w - 10; const y = g.h - h - 10 - (nar ? 34 : 0); list.slice().reverse().forEach(b => { const w = ctx.measureText(b.text).width + 26; x -= w; ctx.globalAlpha = b.off ? 0.55 : 1; ctx.fillStyle = b.on ? '#FFD36B' : '#2F6FED'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = b.on ? '#1B1405' : '#FFFFFF'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillText(b.text, x + w / 2, y + h / 2 + 0.5); if (!b.off) S._btn.push({ x, y, w, h, go: b.go }); x -= 8; }); ctx.restore(); return { x: x + 8, y, w: g.w - x, h: h + 10 }; }
  const say = (g, S, list, o) => window.GL3.labels(g, S, list, o);
  const boxOf = (S, P) => { const q = P.map(p => window.GL3.at(S, p)), x = q.map(a => a.x), y = q.map(a => a.y), x0 = Math.min(...x) - 6, y0 = Math.min(...y) - 6; return { x: x0, y: y0, w: Math.max(...x) + 6 - x0, h: Math.max(...y) + 6 - y0 }; };
  const press = S => { S.p.freeze = !S.p.freeze; frz(S); };
  const frz = S => { const p = S.p; S.hold = p.freeze ? S.tm : null; };
  const sag = (x, v, z) => z;            // drawn level: a real cord pulled this gently would hang 20 cm lower in the middle and hide the wave (said in the notes)

  function drawProperties(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = G8(), Z = 0.50, X0 = -CL / 2, v = 10, rest = x => sag(x, v, Z), zm = rest(2), PW = 1.44, PH = 0.36;
    const sc = G.scene(S, 'cord1', K => {
      K.lab({ w: 4.75, d: 0.98, top: 'slate', at: [-0.17, 0.02, 0], room: 0.42, turn: 1.1, tint: '#C9DCF2', cabinet: '#39454F' }).wall.scale.setScalar(1.5);
      const cr = A.crank(K, { at: [X0, 0, 0], z: Z }), cord = A.flex(K, 240, 0.0075, 'matt', { lay: 7, c1: '#F1E3C6', c2: '#C99A5B', seg: 9, m: { roughness: 0.8 } }), rl = K.track(60, '#8FB4DE', { alpha: 0.55 }); rl.set(Array.from({ length: 60 }, (_, i) => { const x = i / 59 * CL; return [X0 + x, 0.012, rest(x)]; }));
      A.post(K, Z + 0.05, { at: [-X0, 0.0, 0] }); K.box([0.07, 0.05, 0.022], 'foam', { at: [-X0 - 0.03, 0, Z + 0.017], m: { color: '#7B4A8C' }, bevel: 0.005 }); K.box([0.07, 0.05, 0.022], 'foam', { at: [-X0 - 0.03, 0, Z - 0.017], m: { color: '#7B4A8C' }, bevel: 0.005 });
      A.pulley(K, { at: [-X0 + 0.13, 0, Z - 0.030], r: 0.030 }); K.box([0.16, 0.014, 0.014], 'steel', { at: [-X0 + 0.06, 0.045, Z - 0.03], bevel: 0.002 }); K.tube([[-X0, 0, Z], [-X0 + 0.13, 0, Z], [-X0 + 0.150, 0, Z - 0.007], [-X0 + 0.161, 0, Z - 0.030], [-X0 + 0.161, 0, Z - 0.13]], 0.006, 'matt', { m: { color: '#E2C99B' } }); const ms = A.masses(K, { at: [-X0 + 0.161, 0, Z - 0.135] }); ms.scale.setScalar(1.35); ms.set(2);
      A.rail(K, CL, { at: [X0, -0.06, 0] }); const fa = A.flag(K, '#4FC3F7', 'A', { at: [0, -0.06, 0] }), fb = A.flag(K, '#A6E36B', 'B', { at: [0, -0.06, 0] });
      // the red ribbon, tied at the middle, and the straw that carries its movement up to a pen on a moving paper roll
      const rb = K.group(), kn = K.lathe([[0.004, -0.016], [0.0125, -0.012], [0.0135, 0], [0.0125, 0.012], [0.004, 0.016]], 'matt', { in: rb, dir: [1, 0, 0], m: { color: '#E0202C' } }); void kn;
      const tails = [-1, 1].map(q => { const n = 12, geo = new K.T.PlaneGeometry(0.022, 0.13, 1, n), me = K.mesh(geo, 'matt', { m: { color: '#E0202C', side: K.T.DoubleSide, roughness: 0.75 } }); me.frustumCulled = false; return { q, geo, me, n }; });
      const zP = Z + 0.13, ch = A.chart(K, PW, PH, { at: [0.0, 0.10, zP], legs: zP }), stw = K.cyl(0.0028, zP + PH / 2 - zm, 'plastic', { m: { color: '#F6F2E6' } }), pen = K.group(); K.cyl(0.006, 0.05, 'plastic', { in: pen, at: [0, 0.05, 0], dir: [0, 1, 0], m: { color: '#E0202C' } }); K.cyl(0.006, 0.02, 'plastic', { in: pen, at: [0, 0.098, 0], dir: [0, 1, 0], r2: 0.001, m: { color: '#1B1F26' } }); K.box([0.01, 0.06, 0.008], 'plastic', { in: pen, at: [0, 0.028, 0], m: { color: '#F6F2E6' } });
      const mt = K.meter('BETWEEN THE FLAGS', { at: [-0.46, 0.26, 0.80], rot: [0, 0, -0.45], w: 0.50, h: 0.27, tilt: 0.12 }), mk = K.meter('CLOCK', { at: [-1.12, 0.26, 0.80], rot: [0, 0, -0.45], w: 0.46, h: 0.27, tilt: 0.12 }); [-0.46, -1.12].forEach(x => { K.cyl(0.012, 0.80, 'aluminium', { at: [x, 0.30, 0] }); K.cyl(0.05, 0.010, 'castIron', { at: [x, 0.30, 0] }); });
      return s => {
        const q = s.p, R = s.cord, yy = x => yAt(R, x); cord.set((i, u) => [X0 + u * CL, 0, rest(u * CL) + R.y[i]]);
        s.yh = R.y[0]; const ph = s.drv.D.ph; if (q.drive === 'machine') cr.pose(s.yh, TAU * ph - Math.PI / 2, Math.max(0.0001, s.drv.D.A)); else cr.pose(s.yh, 0, 0);
        const N = Math.min(q.pn, Math.floor(ph + 1e-6)); cr.show(q.drive === 'hand' ? 'YOUR HAND' : q.pf.toFixed(1) + ' each second', q.drive === 'hand' ? (s.yh * 100).toFixed(0) + ' cm' : q.pn >= NON ? 'shake ' + (s.tm <= 0 ? 0 : Math.floor(ph) + 1) : N + ' of ' + q.pn + ' shakes');
        [[fa, s.fa], [fb, s.fb]].forEach(([f, x], i) => f.to(X0 + x, rest(x) + yy(x), rest(x) + 0.19 + i * 0.05));
        const y = yy(2), vy = (yy(2 - 0.02) - yy(2 + 0.02)) / 0.04; rb.position.set(0, 0, rest(2) + y); tails.forEach(o => { const P = o.geo.attributes.position; for (let j = 0; j <= o.n; j++) { const u = j / o.n, w = 0.03 * Math.sin(u * 3 + s.ta * 1.1 + o.q) * u, lag = -vy * 0.10 * u * u; for (let e = 0; e < 2; e++) P.setXYZ(j * 2 + e, (e - 0.5) * 0.024 * (1 - 0.15 * u) + o.q * (0.004 + 0.030 * u) + w * 0.5, -0.012 - 0.018 * u + w, rest(2) + y - 0.010 - 0.125 * u + lag * 0.35); } P.needsUpdate = true; o.geo.computeVertexNormals(); });
        const dz = zP + PH / 2 + y; stw.position.set(0, -0.004, rest(2) + y); pen.position.set(0, 0, dz);
        const keep = PW / 1.55, tq = Math.round(s.tm * 300) / 300; ch.paper.paint(tq + '|' + q.drive, (x, W, H) => {       // 1.55 m of paper each second: the student sees time as a length
          const sx = W / PW, sy = H / PH; x.fillStyle = '#FBF8EF'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(70,120,170,.25)'; x.lineWidth = 1.5; for (let z = -0.10; z <= 0.101; z += 0.05) { x.beginPath(); x.moveTo(0, H / 2 - z * sy); x.lineTo(W, H / 2 - z * sy); x.stroke(); }
          x.font = '600 ' + H * 0.115 + 'px ' + '"IBM Plex Sans",sans-serif'; x.textAlign = 'center'; for (let k = Math.ceil((s.tm - keep) * 10); k / 10 <= s.tm + 1e-6; k++) { if (k < 0) continue; const u = (s.tm - k / 10) * 1.55 * sx; x.strokeStyle = 'rgba(70,120,170,.45)'; x.beginPath(); x.moveTo(u, H * 0.10); x.lineTo(u, H * 0.87); x.stroke(); x.fillStyle = '#31506E'; if (u > 24 && u < W - 24) x.fillText((k / 10).toFixed(1) + ' s', u, H * 0.965); }
          x.strokeStyle = '#D3202C'; x.lineWidth = 7; x.lineJoin = 'round'; x.beginPath(); let on = false; x.moveTo(0, H / 2 - y * sy); on = true; for (let i = s.rib.t.length - 1; i >= 0; i--) { const u = Math.max(0, s.tm - s.rib.t[i]) * 1.55 * sx, w = H / 2 - s.rib.y[i] * sy; on ? x.lineTo(u, w) : x.moveTo(u, w); on = true; if (u > W) break; } x.stroke(); x.fillStyle = '#5B3A3A'; x.textAlign = 'right'; x.font = '700 ' + H * 0.165 + 'px "IBM Plex Sans",sans-serif'; x.fillText('the ribbon’s height against TIME', W * 0.985, H * 0.155);
        });
        const w = flagWord(s); mt.show(w.d.toFixed(2), 'm', w.half === 2 ? '#7CF0B0' : '#FFD28A'); mk.show(s.tm.toFixed(3), 's', '#8FD0FF');
      };
    }, { focus: [0, 0, 0.3], radius: 2.6, light: [-0.35, -0.75, 1.1], frame: [[-2.20, -0.10, 0.16], [2.02, 0.10, Z + 0.56]], frameN: [[-2.12, -0.20, 0.0], [2.08, 0.12, Z + 0.62]], view: { theta: HOME.properties[0], phi: HOME.properties[1] } });
    G.draw(g, S, sc, { bg: BG }); const nar0 = g.w < 640, pl = plate(g, slowText(p) + (S.stopped ? ' · now stopped' : '')), bt = buttons(S, g, [{ text: nar0 ? 'Again' : 'Shake again', off: p.drive === 'hand', go: () => { p.freeze = false; if (p.pn >= NON) p.pn = 3; setup(S); } }, { text: 'Keep shaking', on: p.pn >= NON && p.drive === 'machine', go: () => { p.drive = 'machine'; p.freeze = false; p.pn = NON; setup(S); } }, { text: S.p.freeze ? 'Let time run' : 'Freeze time', on: S.p.freeze, go: () => press(S) }]), nar = g.w < K0.NARROW, y0 = S.yh, bobs = S.rib.n,  fw = flagWord(S), R = S.cord, front = Math.min(CL, 10 * S.tm);
    G.handle(g, S, [X0 + 0.004, 0, Z + y0], 'hand'); [['fa', S.fa, 0.15], ['fb', S.fb, 0.20]].forEach(([id, x, dz]) => G.handle(g, S, [X0 + x, -0.10, 0.022], id, { r: 11 }));
    say(g, S, [{ at: [0, -0.02, rest(2) + yAt(R, 2) - 0.13], text: nar ? null : 'red ribbon', side: 'b', r: 16, colour: '#FF9AA0' }, nar || S.tm > 0.02 && p.drive !== 'hand' ? null : { at: [X0, 0, Z + y0], text: p.drive === 'hand' ? 'your hand' : 'the crank shakes this end', side: 't', r: 14 }, !nar && S.tm <= 0 ? { at: [-X0 - 0.03, 0, Z + 0.03], text: 'felt pad', sub: 'soaks up the wave: no echo', side: 'b', r: 30 } : null].concat(S.p.freeze && fw.half ? [{ at: [X0 + S.fa, -0.09, rest(S.fa) + yAt(R, S.fa)], text: Math.abs(yAt(R, S.fa) * 100).toFixed(1) + (fw.a && fw.a.kind > 0 ? ' cm from rest: the amplitude' : ' cm from rest'), side: 'l', colour: '#9BDDFB' }] : []), { avoid: [pl, bt] });
    const nw = p.pn === 1 ? '1 shake' : p.pn + ' shakes', head = p.drive === 'hand' ? (S.handMax < 0.008 ? 'Take the gold ring on the cord’s end and shake it up and down' : S.stopped ? 'Your wave, stopped in mid-air' : 'The cord carries your own movement away at 10 m each second') :
      p.pA === 0 ? (S.tm > 0 ? 'The crank turns but does not lift the cord: no wave' : 'A cord at rest') : S.tm <= 0 ? 'A cord at rest, a crank, and a red ribbon at the middle' : S.stopped ? (fw.half === 2 ? 'One whole wave is ' + fw.d.toFixed(2) + ' m long' : fw.half === 1 ? (S.quiet ? 'Time has stopped, with a wave in mid-air' : 'Crest to trough is ' + fw.d.toFixed(2) + ' m: that is only half a wave') : turns(R).length < 3 ? 'No whole wave on the cord now: press Keep shaking, then Freeze time' : 'Time has stopped: drag flags A and B on to the crests') :
      front < 2 ? 'The wave has run ' + front.toFixed(1) + ' m along the cord; the ribbon hangs still' : S.done && p.pn >= NON ? bobs + ' waves have run past, and the ribbon is still bobbing in the same place' : S.done ? 'The wave has gone on; the ribbon went up and down ' + bobs + (bobs === 1 ? ' time' : ' times') + ' and is back where it began' : 'The ribbon goes up and down in one place while the wave runs past it';
    K0.header(g, head, (p.drive === 'hand' ? 'your shakes are played 10 times faster on the cord' : (p.pn >= NON ? 'shaking non-stop' : nw) + ' · ' + p.pf.toFixed(1) + ' each second · ' + p.pA + ' cm above and below the rest line') + ' · a cord pulled by 2 N, so waves run at 10 m each second');
  }

  function drawSpeed(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = G8(), Z = 0.50, X0 = -CL / 2, Y = [0.30, -0.30], vb = vOf(p.load, p.cord), fin = S.done ? clamp((S.ta - S.finAt) / 0.8, 0, 1) : 0;
    const sc = G.scene(S, 'race' + p.cord, K => {
      K.lab({ w: 4.70, d: 1.35, top: 'slate', at: [-0.20, 0.0, 0], room: 0.42, turn: 2.3, tint: '#C9DCF2', cabinet: '#39454F' }).wall.scale.setScalar(1.5);
      const lane = Y.map((y, i) => {
        const blue = i === 1, col = blue ? '#3E8BFF' : '#F4F1E8', thin = blue && p.cord === 'light', r = thin ? 0.0046 : blue && p.cord === 'very' ? 0.0118 : 0.0078, cr = A.crank(K, { at: [X0, y, 0], z: Z, colour: blue ? '#1F4E9E' : '#8A929B' }), cord = A.flex(K, 240, r, 'matt', { lay: 7, c1: blue ? '#4C97FF' : '#FFFFFF', c2: blue ? '#1E55B8' : '#C9C5B8', seg: 9, m: { roughness: 0.7 } });
        A.post(K, Z + 0.05, { at: [-X0, y, 0] }); [-1, 1].forEach(q => K.box([0.07, 0.05, 0.022], 'foam', { at: [-X0 - 0.03, y, Z + q * 0.017], m: { color: '#7B4A8C' }, bevel: 0.005 }));
        A.pulley(K, { at: [-X0 + 0.13, y, Z - 0.030], r: 0.030 }); K.box([0.16, 0.014, 0.014], 'steel', { at: [-X0 + 0.06, y + 0.045, Z - 0.03], bevel: 0.002 }); K.tube([[-X0, y, Z], [-X0 + 0.13, y, Z], [-X0 + 0.150, y, Z - 0.007], [-X0 + 0.161, y, Z - 0.030], [-X0 + 0.161, y, Z - 0.13]], r * 0.85, 'matt', { m: { color: col } }); const ms = A.masses(K, { at: [-X0 + 0.161, y, Z - 0.135] }); ms.scale.setScalar(1.5);
        K.box([4.0, 0.030, 0.004], 'plastic', { at: [0, y, 0.002], bevel: 0, m: { color: blue ? '#2A6BE0' : '#E9E6DC', roughness: 0.8 } });
        // the touch lamp: a feather switch on the cord, and a globe on the post
        K.cyl(0.024, 0.03, 'castIron', { at: [-X0, y + 0.022, Z + 0.02] }); const bl = K.sphere(0.045, 'gloss', { at: [-X0, y + 0.022, Z + 0.092], m: { color: '#5A6472', emissive: blue ? '#59A5FF' : '#FFE7A8', emissiveIntensity: 0 } }), ha = K.glow(blue ? '#6FB2FF' : '#FFE3A0', 0.42, { at: [-X0, y, Z + 0.092], alpha: 0 });
        const mt = K.meter(blue ? 'BLUE' : 'WHITE', { at: [blue ? 0.98 : 1.46, y - (blue ? 0.24 : 0.20), 0], rot: [0, 0, 0.50], w: 0.48, h: 0.26, body: blue ? '#BFD6FA' : '#F1EEE6' });
        return { cr, cord, ms, bl, ha, mt, y, blue };
      });
      // the reason, on a board behind the finish: three neighbouring bits of cord at the front of the wave
      const bd = A.chart(K, 1.66, 0.70, { at: [-1.02, 0.60, 0.60], legs: 0.60, px: 1536 }); Y.forEach(y => { const t = K.track(2, '#8FB4DE', { alpha: 0.6 }); t.set([[X0, y + 0.012, Z], [-X0, y + 0.012, Z]]); });
      return s => {
        const q = s.p; lane.forEach(o => {
          const R = o.blue ? s.blue : s.white, W = o.blue ? { A: q.bA, f: q.bf, load: q.load, v: vOf(q.load, q.cord) } : { A: WHITE.A, f: WHITE.f, load: 2, v: 10 }; o.cord.set((i, u) => [X0 + u * CL, o.y, sag(u * CL, W.v, Z) + TALL * R.y[i]]); o.cr.pose(TALL * R.y[0], TAU * (o.blue ? s.db : s.dw).D.ph - Math.PI / 2, TALL * W.A / 100); o.cr.show(W.f.toFixed(1) + ' each second', W.A + ' cm high'); o.ms.set(W.load);
          const t = o.blue ? s.tb : s.tw, on = t != null, t0 = (o.blue ? s.pb : s.pw)[0].t1; o.bl.material.emissiveIntensity = on ? 2.2 : 0; o.bl.material.color.set(on ? (o.blue ? '#9CC8FF' : '#FFF1C9') : '#5A6472'); o.ha.material.opacity = on ? 0.85 : 0; o.mt.show((on ? t : t0 == null ? 0 : s.tm - t0).toFixed(2), 's', on ? '#7CF0B0' : o.blue ? '#8FC0FF' : '#F1E9D0');
        });
        bd.visible = s.done; if (s.done) bd.paper.paint([q.load, q.cord, q.bA, q.bf].join(), (x, W, H) => whyBoard(x, W, H, q));
      };
    }, { focus: [0, 0, 0.3], radius: 2.7, light: [0.35, -0.8, 1.1], frame: [[-2.12, -0.36, 0.12], [2.20, 0.40, Z + 0.62]], frameN: [[-2.05, -0.45, 0], [2.20, 0.36, Z + 0.24]], view: { theta: HOME.speed[0], phi: HOME.speed[1] } });
    G.draw(g, S, sc, { bg: BG }); const pl = plate(g, slowText(p) + (S.stopped ? ' · now stopped' : '')), bt = buttons(S, g, [{ text: 'Race again', go: () => { setup(S); } }, { text: p.freeze ? 'Let time run' : 'Freeze time', on: p.freeze, go: () => press(S) }]), nar = g.w < K0.NARROW, xb = S.xb || 0, xw = S.xw || 0;
    G.handle(g, S, [2.161, Y[1], Z - 0.24], 'load'); if (!nar) G.handle(g, S, [X0 - 0.21, Y[1] - 0.01, Z + TALL * p.bA / 100], 'arm');
    const lamb = (v, f) => (v / f).toFixed(2) + ' m';
    say(g, S, [{ at: [2.0, Y[0], Z + 0.13], text: 'White', sub: nar ? null : '2 N · heavy cord', side: 't' }, { at: [2.161, Y[1], Z - 0.24], text: 'Blue: ' + p.load + ' N', sub: nar ? null : CORDN[p.cord] + ' cord', side: 'b', colour: '#A9CDFF', r: 26 }].concat(S.p.freeze && S.stopped && !nar ? [{ at: [X0 + Math.min(1.6, xw * 0.5), Y[0], Z - 0.10], text: 'White’s wavelength ' + lamb(10, 5), side: 't' }, { at: [X0 + Math.min(1.6, xb * 0.5), Y[1], Z - 0.10], text: S.quiet ? 'Blue’s wave' : 'Blue’s wavelength ' + lamb(vb, p.bf), side: 'b', colour: '#A9CDFF' }] : S.tm > 0 && !S.done && !nar ? [{ at: [X0 + xw, Y[0], sag(xw, 10, Z)], text: 'front of White’s wave', side: 't' }, { at: [X0 + xb, Y[1], sag(xb, vb, Z)], text: 'front of Blue’s wave', side: 'b', colour: '#A9CDFF' }] : []), { avoid: [pl, bt].concat(Y.map(y => boxOf(S, [[1.94, y, Z - 0.04], [2.17, y, Z + 0.16]]))) });
    const tie = Math.abs(vb / 10 - 1) < 0.02;
    K0.header(g, S.tm <= 0 ? 'Two cords, two cranks, one start' : S.done ? (tie ? 'A tie: both waves took ' + S.tw.toFixed(2) + ' s to run 4 m' : 'Blue’s wave took ' + S.tb.toFixed(2) + ' s, White’s took ' + S.tw.toFixed(2) + ' s') : S.tb != null ? 'Blue’s lamp is lit; White’s wave is still on its way' : S.tw != null ? 'White’s lamp is lit; Blue’s wave is still on its way' : 'White’s wave has run ' + xw.toFixed(1) + ' m, Blue’s ' + xb.toFixed(1) + ' m',
      nar && S.done ? raceLine(p) : 'Blue: ' + p.load + ' N, ' + CORDN[p.cord] + ' cord, ' + p.bA + ' cm high, ' + p.bf.toFixed(0) + ' each second · White: 2 N, heavy cord, ' + WHITE.A + ' cm high, 5 each second');
  }
  /* why: the raised bit of cord pulls up the next bit. How hard, how far it must go, how heavy it is */
  function whyBoard(x, W, H, q) {
    x.fillStyle = '#FBF8EF'; x.fillRect(0, 0, W, H); const col = ['#6B6558', '#1F62D6'], F = (w, s) => w + ' ' + H * s + 'px "IBM Plex Sans",sans-serif'; x.textBaseline = 'middle';
    [{ load: 2, cord: 'heavy', A: WHITE.A }, { load: q.load, cord: q.cord, A: q.bA }].forEach((o, i) => {
      const x0 = W * (0.02 + 0.49 * i), c = col[i], up = H * (0.12 + 0.068 * o.A), y0 = H * 0.655, r = { heavy: 0.062, light: 0.038, very: 0.090 }[o.cord] * H, xa = x0 + W * 0.055, xb = x0 + W * 0.175, xc = x0 + W * 0.330, L = H * (0.05 + 0.115 * Math.min(4.4, o.A / 2 * o.load / 2) * 0.72); x.fillStyle = c; x.textAlign = 'left'; x.font = F(700, 0.115); x.fillText(i ? 'Blue' : 'White', x0 + W * 0.20, H * 0.085);
      x.strokeStyle = '#7A8594'; x.setLineDash([14, 11]); x.lineWidth = 4; [y0, y0 - up].forEach(y => { x.beginPath(); x.moveTo(xa, y); x.lineTo(xc + W * 0.01, y); x.stroke(); }); x.setLineDash([]); x.lineWidth = 6; x.beginPath(); x.moveTo(xc - W * 0.012, y0 - 6); x.lineTo(xc - W * 0.012, y0 - up + 6); x.stroke(); [[y0 - 4, -1], [y0 - up + 4, 1]].forEach(([y, s]) => { x.beginPath(); x.moveTo(xc - W * 0.012, y); x.lineTo(xc - W * 0.022, y + s * 20); x.lineTo(xc - W * 0.002, y + s * 20); x.fillStyle = '#7A8594'; x.fill(); }); x.fillStyle = '#4A5464'; x.font = F(700, 0.098); x.fillText('how far', xc + W * 0.004, y0 - up / 2 - H * 0.055); x.fillText('to go', xc + W * 0.004, y0 - up / 2 + H * 0.055);
      x.strokeStyle = x.fillStyle = c; x.lineWidth = 11; x.beginPath(); x.moveTo(xa, y0 - up); x.lineTo(xb, y0); x.stroke(); [[xa, y0 - up], [xb, y0]].forEach(a => { x.beginPath(); x.arc(a[0], a[1], r, 0, TAU); x.fill(); }); x.textAlign = 'center'; x.font = F(700, 0.092); x.fillText('next bit of cord', xb, y0 + r + H * 0.062);
      x.strokeStyle = x.fillStyle = '#D2571E'; x.lineWidth = 18; const ay = y0 - r - 4; x.beginPath(); x.moveTo(xb + W * 0.045, y0); x.lineTo(xb + W * 0.045, y0 - L); x.stroke(); x.beginPath(); x.moveTo(xb + W * 0.045 - 28, y0 - L); x.lineTo(xb + W * 0.045 + 28, y0 - L); x.lineTo(xb + W * 0.045, y0 - L - 36); x.fill(); void ay; x.textAlign = 'left'; x.font = F(700, 0.105); x.fillText('pull', xb + W * 0.062, y0 - H * 0.05);
    });
    x.textAlign = 'center'; x.fillStyle = '#1D222A'; x.font = F(700, 0.100); x.fillText(raceLine(q), W * 0.5, H * 0.94, W * 0.97);
  }
  function raceLine(q) {
    const tm = v => (Math.abs(v - Math.round(v)) < 0.04 ? v.toFixed(0) : v.toFixed(1)) + ' ×', far = q.bA / WHITE.A, pull = far * q.load / WHITE.load, kg = MU[q.cord] / MU.heavy, late = Math.sqrt(kg * WHITE.load / q.load);
    return 'Blue: ' + (Math.abs(pull - 1) < 0.02 ? 'the same pull' : tm(pull) + ' the pull') + ', ' + (Math.abs(far - 1) < 0.02 ? 'just as far' : tm(far) + ' as far') + (kg === 1 ? '' : ', ' + (kg < 1 ? '¼ of the weight' : tm(kg) + ' the weight')) + ': ' + (Math.abs(late - 1) < 0.02 ? 'same time' : late < 1 ? 'less time' : 'more time');
  }
  /* why a wave three times as high carries nine times as much: layers of water, and how many steps each is lifted */
  function liftBoard(x, W, H, n) {
    x.fillStyle = '#FBF8EF'; x.fillRect(0, 0, W, H); const SC = ['#F3C64B', '#F2994A', '#EB6A45', '#D94A6B', '#A44BC0'], u = Math.min(H * 0.135, W * 0.060, H * 0.72 / (n * 1.62)), y0 = H * 0.90; x.textAlign = 'center'; x.textBaseline = 'middle';
    [[1, 0.16], [n, 0.60]].forEach(([k, c]) => { const cx = W * c, w = u * 2.6; x.strokeStyle = '#7FA9BF'; x.lineWidth = 4; for (let i = 0; i <= k; i++) { x.globalAlpha = i ? 0.45 : 1; x.beginPath(); x.moveTo(cx - w * 0.95, y0 - i * u); x.lineTo(cx + w * 0.62 + u * 1.7, y0 - i * u); x.stroke(); } x.globalAlpha = 1;
      // k layers of water, standing k steps above the trough they were taken from
      for (let i = 0; i < k; i++) { const lw = w * (1 - 0.10 * i); x.fillStyle = SC[i]; x.fillRect(cx - w * 0.9 + (w - lw) / 2, y0 - k * u - (i + 1) * u * 0.62, lw, u * 0.56); } const ax = cx + w * 0.62; x.strokeStyle = x.fillStyle = '#1F62D6'; x.lineWidth = 12; x.beginPath(); x.moveTo(ax, y0); x.lineTo(ax, y0 - k * u + 20); x.stroke(); x.beginPath(); x.moveTo(ax - 20, y0 - k * u + 24); x.lineTo(ax + 20, y0 - k * u + 24); x.lineTo(ax, y0 - k * u - 6); x.fill();
      x.fillStyle = '#1D222A'; x.font = '700 ' + H * 0.095 + 'px "IBM Plex Sans",sans-serif'; x.fillText(5 * k + ' cm waves', cx, H * 0.075); x.fillStyle = '#1F62D6'; x.textAlign = 'left'; x.font = '700 ' + H * 0.082 + 'px "IBM Plex Sans",sans-serif'; x.fillText(k === 1 ? '1 step' : k + ' steps', ax + 26, y0 - k * u / 2); x.fillStyle = '#B0531E'; x.fillText(k === 1 ? '1 layer' : k + ' layers', ax + 26, Math.min(y0 - k * u * 1.31, y0 - k * u / 2 - H * 0.10)); x.textAlign = 'center'; });
  }

  function drawEnergy(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = G8(), q = 0.25, now = flumeAt(S.flume), n = p.eA / 5;
    const sc = G.scene(S, 'flume', K => {
      K.lab({ w: 5.2, d: 3.0, top: 'tiles', at: [-0.3, 0, -0.06], room: 0.45, turn: 0.7, tint: '#C9DCF2', cabinet: '#51616E' }).wall.scale.setScalar(1.6);
      const ch = A.channel(K, { a: -6, b: 3.6, d: 2, w: 1, q, posts: 6 }), W = ch.half, D = 2 * q;
      // the paddle: a hinged plate, its push rod and the motor; the beach: a slope of foam blocks
      const pd = K.group({ at: [-5.96 * q, 0, 0.01] }); K.box([0.016, W * 1.92, D + 0.16], 'steel', { in: pd, at: [0, 0, (D + 0.16) / 2], bevel: 0.003, m: { color: '#C9793A', metalness: 0.4 } }); [-0.6, 0, 0.6].forEach(u => K.box([0.02, 0.012, D + 0.13], 'castIron', { in: pd, at: [-0.012, u * W, (D + 0.13) / 2], bevel: 0.002 }));
      K.box([0.20, 0.20, 0.17], 'plastic', { at: [-6 * q - 0.40, 0, D + 0.085], bevel: 0.012, m: { color: '#2D3948' } }); K.box([0.24, 0.26, D], 'castIron', { at: [-6 * q - 0.40, 0, D / 2], bevel: 0.01, m: { color: '#5A6672' } }); const rod = K.cyl(0.011, 1, 'chrome', { bevel: 0, dir: [1, 0, 0] });
      const foam = K.extrude([[2.0 * q, 0.003], [3.56 * q, 0.003], [3.56 * q, D + 0.07]], W * 1.9, 'foam', { at: [0, W * 0.95, 0], rot: [Math.PI / 2, 0, 0], m: { color: '#3C4650' } }); void foam;
      const dk = A.duck(K, { at: [0, 0, D - 0.03 * q], q, w: 0.94 }), hk = K.group(); K.cyl(0.004, 0.9, 'steel', { in: hk }); K.box([0.10, 0.016, 0.016], 'castIron', { in: hk, at: [0, 0, 0], bevel: 0.003 }); [-1, 1].forEach(e => K.cyl(0.0025, 0.13, 'steel', { in: hk, at: [e * 0.045, 0, -0.13] }));
      const LX = 0.21, lw = A.lampWall(K, 5, { at: [LX, W + 0.12, D + 0.20], s: 0.098 }); [0.03, 0.40].forEach(x => K.cyl(0.010, D + 0.20, 'steel', { at: [LX + x, W + 0.15, 0] })); A.print(K, 0.56, 0.050, 'times as much water', { at: [LX + 0.245, W + 0.1185, D + 0.20 - 0.082], rot: [Math.PI / 2, 0, 0] });
      const cb = K.cable([[0.02, W + 0.03, D], [0.05, W + 0.10, D - 0.1], [0.12, W + 0.17, D * 0.4], [0.17, W + 0.16, D + 0.12], [0.20, W + 0.14, D + 0.24]], '#B23A2C', { r: 0.007 }); void cb;
      const wb = A.chart(K, 0.98, 0.46, { at: [-1.22, W + 0.16, D + 0.17], legs: D + 0.17, px: 1300 }); const m1 = K.meter('WAVES BRING', { at: [-0.86, -0.34, -0.06], rot: [0, 0, -0.22], w: 0.42, h: 0.23 }), m2 = K.meter('TO THE LAMPS', { at: [0.30, -0.34, -0.06], rot: [0, 0, -0.22], w: 0.42, h: 0.23 });
      // a scale on the glass, 5 cm to a line, and the slices of water that stand above the still line
      const y = -W - 0.011, xr = -3.55, sx = xr * q; K.box([0.082, 0.003, 0.72 * q], 'plastic', { at: [sx - 0.003, y + 0.003, D], bevel: 0, m: { color: '#FBF8EF' } }); for (let c = -30; c <= 30; c += 5) K.box([(c % 10 ? 0.022 : 0.034), 0.004, 0.0022], 'plastic', { at: [sx + (c % 10 ? 0.012 : 0.018), y, D + c / 100 * q], bevel: 0, m: { color: '#20262F' } }); [30, 20, 10, -10, -20].forEach(c => A.print(K, 0.036, 0.020, String(c).replace('-', '−'), { at: [sx - 0.024, y, D + c / 100 * q], rot: [Math.PI / 2, 0, 0], px: 128, k: 0.95, ink: '#20262F' }));
      K.box([5.9 * q, 0.002, 0.0016], 'glow', { at: [-2.95 * q, y, D], bevel: 0, m: { color: '#DFF3FF' }, cast: false });
      const NS = 90, sl = K.swarm(NS * 5, new K.T.BoxGeometry(1, 1, 1), 'glow', { m: { color: '#FFFFFF', transparent: true, opacity: 0.9 }, cast: false, order: 8 }), SC = ['#FFE08A', '#FFB65C', '#FF8A5B', '#F2607D', '#C15BD6'];
      return s => {
        const F = s.flume, eta = x => ETA(F, x); ch.wave(eta);
        pd.rotation.y = Math.atan(paddleStroke(F.A, 2, 2) / 2 * Math.sin(F.w * F.t) / 2); const px = -5.96 * q + Math.sin(pd.rotation.y) * (D + 0.09), pz = 0.01 + Math.cos(pd.rotation.y) * (D + 0.09); rod.position.set(-6 * q - 0.31, 0, D + 0.095); rod.scale.z = Math.max(0.01, px + 6 * q + 0.31); void pz; s.padX = px;
        const lf = s.lift * s.lift * (3 - 2 * s.lift); dk.position.z = D - 0.03 * q + lf * 0.40; dk.nod(lf > 0.02 ? 0 : 1.5 * flumeAmp(F, XD - 0.6) * F.k * Math.sin(F.w * F.t - F.k * XD)); hk.position.set(0, 0, D + 0.17 + lf * 0.40); hk.visible = true; s.hookZ = hk.position.z;
        const kn = Math.round(s.p.eA / 5); wb.visible = s.done && kn > 1 && s.p.duck === 'in'; if (wb.visible) wb.paper.paint('n' + kn, (x, W, H) => liftBoard(x, W, H, kn)); const r = flumeAt(F); lw.power(r.elec / F.lampW + 0.0001); m1.show(r.power.toFixed(0), 'W', '#8FD0FF'); m2.show(r.elec.toFixed(0), 'W', '#FFD27A');
        let k = 0; const x0 = -3.35, w = 2.3 / NS; if (s.done) for (let i = 0; i < NS; i++) { const x = x0 + (i + 0.5) * w, h = eta(x); for (let j = 0; j < 5 && h > j * 0.05; j++) { const hh = Math.min(0.05, h - j * 0.05); sl.at(k, x * q, y - 0.001, D + (j * 0.05 + hh / 2) * q, [w * q * 1.02, 0.0015, hh * q * 0.93]); sl.tint(k, SC[j]); k++; } } sl.done(k); sl.visible = k > 0;
      };
    }, { focus: [-0.3, 0, 0.4], radius: 1.9, light: [-0.45, -0.75, 0.9], frame: [[-1.60, -0.36, 0.0], [0.86, 0.22, 1.20]], frameN: [[-1.66, -0.40, -0.06], [0.80, 0.25, 1.38]], view: { theta: HOME.energy[0], phi: HOME.energy[1] } });
    G.draw(g, S, sc, { bg: BG }); const pl = plate(g, slowText(p)), nar = g.w < K0.NARROW, D = 0.5, lit = Math.round(now.elec / S.flume.lampW), hA = v => { const c = v * 100; return (Math.abs(c - Math.round(c)) < 0.05 || c > 9.95 ? c.toFixed(0) : c.toFixed(1)) + ' cm'; };
    G.handle(g, S, [S.padX || -1.49, 0, D + 0.10], 'stroke'); G.handle(g, S, [0, 0, S.hookZ || 0.67], 'hook', { r: 12 });
    say(g, S, [nar ? null : { at: [-2.05 * q, -0.135, D + now.Ain * q], text: 'in front: ' + hA(now.Ain) + ' high', sub: nar ? null : 'from the still line to a crest', side: 't' }, nar ? null : { at: [1.35 * q, -0.13, D], text: 'behind: ' + hA(now.Aout) + ' high', side: 'b' }, nar || S.done && p.duck === 'in' ? null : { at: [-0.10, -0.12, D + 0.02 + S.lift * S.lift * (3 - 2 * S.lift) * 0.40], text: 'nodding duck', sub: S.lift > 0.5 ? 'hanging out of the water' : 'turns waves into electricity', side: S.lift > 0.5 ? 'l' : 'b', r: S.lift > 0.5 ? 40 : 0, colour: '#FFE08A' }, S.done && p.duck === 'in' && n >= 2 ? { at: [0.21 + 0.245, 0.24, D + 0.20 + 0.52], text: n + ' × ' + n + ' = ' + n * n + ' lamps', side: 't', colour: '#FFE08A' } : null, nar ? null : { at: [S.padX || -1.49, 0, D + 0.10], text: 'paddle', sub: 'pull its ring for higher waves', side: 't', r: 14 }], { avoid: [pl, boxOf(S, [[-3.80 * q, -0.14, D - 0.10], [-3.32 * q, -0.14, D + 0.10]])] });
    const start = S.tm < 1.2 && !S.done, still = start || S.level5, high = start ? 5 : p.eA, want = p.duck === 'in' ? (high / 5) * (high / 5) : 0;
    K0.header(g, !still ? 'The waves are changing: the new ones are on their way to the duck' : p.duck === 'out' ? 'The duck hangs above the water: no lamp is lit' : high === 0 ? 'The water is flat: no lamp is lit' : 'Waves ' + high + ' cm high keep ' + want + (want === 1 ? ' lamp lit' : ' lamps lit'),
      p.eA === 0 && !start ? 'the paddle has stopped · the tank is 2 m deep and 1 m wide' : 'a wave comes every 2 seconds, crests 6 m apart · the tank is 2 m deep and 1 m wide');
  }
  const TINT = { hot: [1.0, 0.50, 0.16], cool: [0.30, 0.56, 1.0], mid: [0.80, 0.83, 0.87] };
  function drawTypes(S, g) {
    if (S.p.where === 'water') return drawBead(S, g);
    const p = S.p, K0 = kit(), G = window.GL3, A = G8(), X0 = -COIL.L / 2, zc = 0.046, along = p.dir === 'along', inside = p.view === 'inside';
    const sc = G.scene(S, 'spring' + inside, K => {
      K.lab({ w: 4.1, d: 1.7, top: 'slate', at: [0.05, -0.16, 0], room: 0.42, turn: 0.2, tint: '#C9DCF2', cabinet: '#39454F' }).wall.scale.setScalar(1.5);
      const sp = A.spring(K, COIL.coils, COIL.dia / 2, 0.0034, { per: inside ? 40 : 16, seg: inside ? 10 : 6, tint: true, m: { metalness: 0.75, roughness: 0.26, vertexColors: true, color: '#FFFFFF' } }), red = A.flex(K, 85, 0.0052, 'gloss', { seg: 9, m: { color: '#E0202C', emissive: '#7A0A10', emissiveIntensity: 0.5 } });
      const pad = K.group({ at: [-X0, 0, 0] }); K.box([0.022, 0.11, 0.10], 'foam', { in: pad, at: [0.012, 0, 0.056], m: { color: '#7B4A8C' }, bevel: 0.004 }); K.box([0.03, 0.05, 0.04], 'castIron', { in: pad, at: [0.036, 0, 0.056], bevel: 0.004 }); K.rod([-X0 + 0.036, -0.24, 0.056], [-X0 + 0.036, 0.24, 0.056], 0.007, 'chrome'); [-1, 1].forEach(q => { K.cyl(0.028, 0.008, 'castIron', { at: [-X0 + 0.036, q * 0.24, 0] }); K.cyl(0.009, 0.075, 'castIron', { at: [-X0 + 0.036, q * 0.24, 0] }); });
      const hd = K.group(); K.cyl(0.047, 0.016, 'gloss', { in: hd, at: [-0.016, 0, 0], dir: [1, 0, 0], m: { color: '#2F6FED' } }); K.rod([-0.016, 0, 0], [-0.13, 0, 0.0], 0.013, 'rubber', { in: hd }); K.sphere(0.0165, 'rubber', { in: hd, at: [-0.13, 0, 0], seg: 20 });
      const pp = K.group(); K.box([0.40, 0.40, 0.0016], 'paper', { in: pp, at: [0, 0, 0.0012], bevel: 0 }); const tr = A.flex(K, 300, 0.0062, 'plastic', { in: pp, seg: 6, m: { color: '#1C4FC4' }, cast: false }), rl = K.ruler(0.30, { in: pp, at: [-0.15, -0.024, 0.0022] }), rl2 = K.ruler(0.30, { in: pp, at: [0.024, -0.15, 0.0022], rot: [0, 0, Math.PI / 2] }), pen = K.group(); K.cyl(0.0026, zc - 0.012, 'plastic', { in: pen, at: [0, 0, 0.010], m: { color: '#E0202C' } }); K.lathe([[0, 0], [0.0030, 0.009], [0, 0.009]], 'plastic', { in: pen, at: [0, 0, 0.002], m: { color: '#1C4FC4' } });
      const c = [0, 0, 0], mix = (a, b, u, o) => { o[0] = a[0] + (b[0] - a[0]) * u; o[1] = a[1] + (b[1] - a[1]) * u; o[2] = a[2] + (b[2] - a[2]) * u; }; void c;
      return s => {
        const Sp = s.spring, at = u => { const q = springAt(Sp, u * COIL.L); return [X0 + q[0], q[1], zc]; }, nn = COIL.coils * 14; sp.coil(at);
        const R = Sp.along, k0 = 1 / Math.max(0.12, TAU / 1.5 * 0.08); sp.paint((i, u, o) => { const x = clamp(u * COIL.L, 0.03, COIL.L - 0.03), q = -(lineAt(R, x + 0.02) - lineAt(R, x - 0.02)) / 0.04 * k0, a = s.grab && s.farDir === 'across' || !s.grab && s.p.dir === 'across' ? 0 : Math.min(1, Math.abs(q) * 1.15); mix(TINT.mid, q > 0 ? TINT.hot : TINT.cool, a, o); }); void nn;
        red.set((i, u) => { const uu = 0.5 + (u - 0.5) * 3.2 / COIL.coils, q = at(uu), a = uu * COIL.coils * TAU, r = COIL.dia / 2 + 0.0006; return [q[0], q[1] + Math.cos(a) * r, q[2] + Math.sin(a) * r]; });
        const e = at(0), z = at(1); pad.position.set(z[0] + 0.004, z[1], 0); hd.position.set(e[0], e[1], zc); const m = penAt(s), sl = s.slide * s.slide * (3 - 2 * s.slide); pp.position.y = -0.62 * sl; pp.scale.setScalar(1 + 0.9 * sl); pp.scale.z = 1; pen.position.set(m[0], m[1], sl > 0 ? 0.008 : 0); rl.visible = sl > 0.5 && s.p.dir === 'along'; rl2.visible = sl > 0.5 && s.p.dir !== 'along';
        const P = s.pen, n = P.length; tr.visible = n > 1; if (n > 1) tr.set(i => { const q = P[Math.min(n - 1, n <= 300 ? i : Math.floor(i / 299 * (n - 1)))]; return [q.a, q.b, 0.0065]; });
      };
    }, { focus: [0, 0, 0.05], radius: 1.8, light: [-0.4, -0.7, 0.85], frame: [[-1.62, -0.80, 0], [1.30, 0.16, 0.10]], frameN: [[-1.68, -0.90, 0], [1.56, 0.20, 0.12]], view: { theta: HOME.types[0], phi: HOME.types[1] }, id: 'spring' });
    let cam = null; if (inside) { cam = S.camIn; const q = springAt(S.spring, 0.75), w = springAt(S.spring, 0.95); cam.target = [X0 + q[0] + 0.30, q[1] + (w[1] - q[1]) * 0.25, zc + 0.004]; cam.theta = Math.PI; cam.phi = 0.01; cam.dist = 0.30; }
    G.draw(g, S, sc, { bg: BG, cam }); const pl = plate(g, slowText(p)), bt = buttons(S, g, [{ text: inside ? 'Step outside' : 'Stand inside the spring', on: inside, go: () => { p.view = inside ? 'beside' : 'inside'; } }]), nar = g.w < K0.NARROW, sq = along ? squeezes(S.spring) : [], n = penCount(S), len = S.done ? (Math.max(...S.pen.map(q => along ? q.a : q.b)) - Math.min(...S.pen.map(q => along ? q.a : q.b))) * 100 : 0;
    if (!inside) {
      const e = springAt(S.spring, 0); G.handle(g, S, [X0 + e[0] - 0.13, e[1], zc], 'end', { r: 15 });
      say(g, S, [{ at: [X0 + e[0] - 0.13, e[1], zc], text: 'pull this ring', side: 't', r: 16, colour: '#FFE2A3' }, { at: [springAt(S.spring, 1.5)[0] + X0, springAt(S.spring, 1.5)[1], zc + 0.04], text: 'red coils, with a pen', side: 't', colour: '#FF9AA0' }].concat((S.quiet || S.grab && S.farDir === 'across' ? [] : sq).slice(0, 2).map(q => ({ at: [X0 + q.x, 0, zc + 0.036], text: 'squeezed', side: 't', colour: '#FFB47A' }))).concat(S.slide > 0.6 ? [{ at: [-0.38, -0.62, 0.006], text: 'the pen drew ' + len.toFixed(0) + ' cm', sub: (along ? 'along the spring' : 'across the spring') + ' · paper shown larger', side: 'l', r: 12, colour: '#BFD4FF' }] : []), { avoid: [pl, bt] });
    } else say(g, S, [], { avoid: [pl, bt] });
    const act = along ? 'forward and back' : 'from side to side';
    K0.header(g, S.quiet ? 'The wave is stopped, half-way along the spring' : S.grab ? 'You are moving the end yourself' : S.tm <= 0 ? 'A steel spring at rest, with a pen on its red coils' : inside ? (along ? 'Squeezed places run past you; each coil only moves forward and back' : 'The bends run past you; each coil only moves from side to side') : !S.red.max ? 'The wave is on its way to the red coils' : S.done ? 'The wave runs on to the far end, but the red coils only moved ' + act + ', ' + len.toFixed(0) + ' cm in all' : 'The red coils move ' + act + ' while the wave runs past them',
      S.grab ? (S.farDir === 'across' ? 'across the floor, so bends will run along it' : 'along the spring, so squeezed places will run along it') : 'the end moves ' + (along ? 'along the spring' : 'across the floor') + ' 4 times each second, ' + p.tA + ' cm each way' + (along ? (S.quiet ? '' : ' · orange: squeezed · blue: stretched') : ' · waves run at ' + springSpeeds().across.toFixed(1) + ' m each second') );
  }

  const BEADS = [0, -0.4, -0.8, -1.2, -1.6];
  function drawBead(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = G8(), q = 0.55, env = () => sst(0, 2, S.tm);
    const sc = G.scene(S, 'bead', K => {
      K.lab({ w: 5.0, d: 3.0, top: 'tiles', at: [0, 0, -0.06], room: 0.45, turn: 0.7, tint: '#C9DCF2' }).wall.scale.setScalar(1.5); const ch = A.channel(K, { a: -2.5, b: 2.5, d: 2, w: 1, q, posts: 4, n: 160, back: '#5E93AB' }), y = -ch.half; ch.front.material.opacity = 0.62;
      const bd = BEADS.map((z, i) => K.sphere(i ? 0.024 : 0.040, 'gloss', { at: [0, y - 0.030, (2 + z) * q], order: 10, m: { color: i ? '#FFFFFF' : '#E0202C', emissive: i ? '#6B7F8C' : '#7A0A10', emissiveIntensity: 0.6 } })), tr = BEADS.map((z, i) => A.flex(K, 180, i ? 0.0045 : 0.0080, 'glow', { seg: 6, m: { color: i ? '#EAF6FF' : '#FF4B55' }, cast: false, order: 9 }));
      K.box([0.006, 0.004, 0.36], 'plastic', { at: [-0.42, y - 0.012, 2 * q], bevel: 0, m: { color: '#1B2A38' } }); for (let c = -30; c <= 30; c += 5) K.box([c % 10 ? 0.025 : 0.045, 0.004, 0.003], 'plastic', { at: [-0.42 + 0.022, y - 0.012, (2 + c / 100) * q], bevel: 0, m: { color: '#1B2A38' } }); [20, 10, 0, -10, -20].forEach(c => A.print(K, 0.07, 0.034, String(c).replace('-', '−'), { at: [-0.465, y - 0.012, (2 + c / 100) * q], rot: [Math.PI / 2, 0, 0], px: 128, k: 0.95, ink: '#1B2A38' }));
      return s => { const Q = s.p.tA / 100, e = sst(0, 2, s.tm), w = water(2, 2); ch.wave(x => Q * e * Math.cos(w.k * x - w.w * s.tm)); const n = s.pen.length, t0 = 2.2; BEADS.forEach((z, i) => { const o = orbit(Q, 2, 2, z, 0, s.tm); bd[i].position.set(o[0] * e * q, y - 0.030, (2 + z + o[1] * e) * q); tr[i].visible = n > 1; if (n > 1) tr[i].set((k, u) => { const c = orbit(Q, 2, 2, z, 0, t0 + u * Math.min(2, Math.max(0, s.tm - t0))); return [c[0] * q, y - 0.014, (2 + z + c[1]) * q]; }); }); };
    }, { focus: [0, 0, 0.6], radius: 1.9, light: [-0.35, -0.85, 0.8], frame: [[-0.95, -0.28, 0.30], [0.95, 0.28, 1.34]], frameN: [[-0.62, -0.28, 0.02], [0.62, 0.28, 1.36]], view: { theta: HOME.water[0], phi: HOME.water[1] }, id: 'bead' });
    G.draw(g, S, sc, { bg: BG }); const pl = plate(g, slowText(p)), nar = g.w < K0.NARROW, n = penCount(S), o = penAt(S);
    say(g, S, [{ at: [o[0] * q, -0.25, (2 + o[1]) * q + 0.03], text: 'red bead', sub: nar ? null : 'floats in the top of the water', side: 'r', r: 74, colour: '#FF9AA0' }].concat(S.done ? [{ at: [0, -0.25, 0.8 * q], text: 'deeper water moves less', side: 'r' }] : []), { avoid: [pl] });
    K0.header(g, S.tm <= 0 ? 'Still water, 2 m deep, and a red bead at the top' : n < 1 ? 'The waves are coming; the bead begins to move' : S.done ? 'The bead goes round in a loop ' + (2 * p.tA) + ' cm high, and ends almost where it began' : 'The bead has gone round ' + n + (n === 1 ? ' time' : ' times'), 'waves ' + p.tA + ' cm above the still line, one every 2 seconds · white beads hang deeper down');
  }

  const SEA = [[-4.5, [96, 124, 62]], [-2.6, [126, 146, 84]], [-1.9, [226, 206, 156]], [0.4, [222, 198, 146]], [3.5, [232, 210, 158]], [6.2, [196, 176, 128]], [8.2, [118, 124, 98]], [13, [86, 98, 92]], [20, [62, 74, 78]]];
  const U = 1 / 200, bx = x => (x - 300) * U, by = y => (y - 200) * U, bz = d => -d * 0.05;      // the bay: 200 m to a unit, heights ten times too tall
  function drawBay(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = G8(), B = S.B, w = TAU / p.T, hid = HID[p.bay];
    const sc = G.scene(S, 'bay' + p.bay + p.T, K => {
      const YM = 500, ZB = p.bay === 3 ? -1.16 : -0.60, sky = K.sky({ elevation: 34, azimuth: 262, clouds: 0.32, haze: 0.5 }); void sky; const hs = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, ns = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b); return (hs(i, j) * (1 - s) + hs(i + 1, j) * s) * (1 - t) + (hs(i, j + 1) * (1 - s) + hs(i + 1, j + 1) * s) * t; };
      const depth = (x, y) => y <= 400 ? bayDepth(p.bay, x, y) : bayDepth(p.bay, x, 400) - 3.2 * sst(392, 470, y) - 1.1 * sst(430, 490, y) * ns(x / 34, y / 22);
      K.terrain(3, YM * U, 150, 125, (u, v) => bz(depth(u * 600, v * YM)) + 0.006 * ns(u * 40, v * 34), (u, v, z) => { const d = -z / 0.05, n = ns(u * 60, v * 50) * 0.6 + ns(u * 150, v * 125) * 0.4; let i = 1; while (i < SEA.length - 1 && d > SEA[i][0]) i++; const f = clamp((d - SEA[i - 1][0]) / (SEA[i][0] - SEA[i - 1][0]), 0, 1), c = [0, 1, 2].map(k => Math.round(clamp((SEA[i - 1][1][k] + (SEA[i][1][k] - SEA[i - 1][1][k]) * f) * (0.86 + 0.28 * n), 0, 255))); return 'rgb(' + c.join() + ')'; }, { at: [0, by(YM / 2), 0], skirt: ZB });
      const sea = A.sea(K, 3, 412 * U, 200, 150, (x, y) => { const X = clamp(x / U + 300, 0, 600), Y = clamp((y + 206 * U) / U, 0, 400), a = 9, f = (i, j) => bayTau(B, clamp(X + i, 0, 600), clamp(Y + j, 0, 400)); return (2 * f(0, 0) + f(a, 0) + f(-a, 0) + f(0, a) + f(0, -a)) / 6 / p.T; }, { at: [0, by(206), 0] });
      // the cut edges of the water: a skin that follows the waves, so the murk hides the floor from the side as well
      const NE = 150, EP = Array.from({ length: NE }, (_, i) => { const u = i / (NE - 1) * 1424, y = u < 412 ? 412 - u : u < 1012 ? 0 : u - 1012, x = u < 412 ? 0 : u < 1012 ? u - 412 : 600; return [x, y, u < 412 ? -0.016 : u < 1012 ? 0 : 0.016, y === 0 ? -0.016 : 0]; }), WP = new Float32Array(NE * 6), wg = new K.T.BufferGeometry(), wi = []; for (let i = 0; i < NE - 1; i++) wi.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3); wg.setAttribute('position', new K.T.BufferAttribute(WP, 3)); wg.setIndex(wi); const wc = new Float32Array(NE * 6); for (let i = 0; i < NE; i++) { const v = 0.92 + 0.16 * hs(i, 3); [0.055 * v, 0.30 * v, 0.34 * v, 0.004, 0.030, 0.045].forEach((c, k) => { wc[6 * i + k] = c; }); } wg.setAttribute('color', new K.T.BufferAttribute(wc, 3)); const wall = new K.T.Mesh(wg, new K.T.MeshBasicMaterial({ vertexColors: true, side: K.T.DoubleSide })); wall.frustumCulled = false; K.root.add(wall);
      const lines = Array.from({ length: 16 }, () => A.flex(K, 61, 0.0036, 'glow', { seg: 5, m: { color: '#FFFFFF' }, cast: false })); lines.forEach(l => { l.visible = false; });
      const fl = [A.marker(K, '#4FC3F7', 'A', 0.24), A.marker(K, '#A6E36B', 'B', 0.24)], tape = A.flex(K, 14, 0.0048, 'glow', { seg: 6, m: { color: '#FFE169' }, cast: false }), by1 = A.buoy(K, '#E8502E'), by2 = A.buoy(K, '#F2B705'); by1.scale.setScalar(0.085); by2.scale.setScalar(0.085);
      const ship = A.ship(K); ship.scale.setScalar(0.29); const dots = K.swarm(60, 0.0068, 'glow', { seg: 10, m: { color: '#FFFFFF' }, cast: false }); A.jetty(K, 0.52, 0.055, { at: [bx(BAY.jetty.x + 14), by(BAY.jetty.y), 0] });
      const TR = 46, trunk = K.swarm(TR, new K.T.CylinderGeometry(0.004, 0.006, 0.05, 7).rotateX(Math.PI / 2), 'wood', { m: { color: '#7A5B3C' } }), crown = K.swarm(TR * 3, new K.T.IcosahedronGeometry(0.030, 1), 'leaf', { m: { flatShading: true, color: '#FFFFFF' } }); for (let i = 0; i < TR; i++) { const x = 14 + hs(i, 1) * 572, y = 468 + hs(i, 2) * 28, z = bz(depth(x, y)); trunk.at(i, bx(x), by(y), z + 0.022); for (let j = 0; j < 3; j++) { crown.at(i * 3 + j, bx(x) + (hs(i, j + 5) - 0.5) * 0.030, by(y) + (hs(i, j + 9) - 0.5) * 0.026, z + 0.052 + j * 0.017, 1 - j * 0.22); crown.tint(i * 3 + j, ['#4C7A3A', '#5E8C44', '#3F6B35'][(i + j) % 3]); } } trunk.done(); crown.done();
      let lk = null;
      return s => {
        const q = s.p, t = s.tm + T0 * q.T, lv = s.level, z0 = (ZB + 0.03) * lv, still = clamp(1 - lv * 9, 0, 1), A0 = 0.026 * still, eta = (x, y) => bayEta(s.B, clamp(x, 0, 600), clamp(y, 0, 400), t) / s.B.A * A0;
        sea.clock(t * TAU / q.T, A0); sea.position.z = z0; sea.visible = lv < 0.995; wall.visible = lv < 0.985; EP.forEach((e, i) => { const x = bx(e[0]) + e[2], y = by(e[1]) + e[3], k = 6 * i; WP[k] = x - e[2]; WP[k + 1] = y - e[3]; WP[k + 3] = x; WP[k + 4] = y; WP[k + 2] = z0 + eta(e[0], e[1]); WP[k + 5] = Math.min(z0, ZB + 0.004); }); wg.attributes.position.needsUpdate = true; if (lv !== s._sun) { s._sun = lv; sky.sun(34 - 20 * lv, 262 - 14 * lv); }
        const show = s.stopped || lv > 0; if (show) { const key = s.tm.toFixed(3) + s.bayKey; if (key !== lk) { lk = key; const by0 = {}; for (let i = 0; i < 61; i++) bayCrests(s.B, i * 10, t).filter((c, k, a) => !k || a[k - 1].n !== c.n).forEach(c => { (by0[c.n] = by0[c.n] || []).push([bx(i * 10), by(c.y), 0.027]); }); const Ks = Object.keys(by0).map(Number).sort((a, b) => a - b); lines.forEach((l, i) => { const P = by0[Ks[i]]; l._ok = !!P && P.length > 3; if (l._ok) l.set(k => P[Math.min(P.length - 1, k)]); }); } } lines.forEach(l => { l.visible = show && !!l._ok; });
        fl.forEach(f => { f.visible = !(lv > 0.3); }); tape.visible = !(lv > 0.3); s.flags.forEach((f, i) => { const z = lv > 0 ? 0 : eta(f.x, f.y); fl[i].position.set(bx(f.x), by(f.y), z); f.z = z; }); { const a = s.flags[0], b = s.flags[1]; tape.set((i, u) => { const x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u; return [bx(x), by(y), 0.034]; }); }
        const h = HID[q.bay], bo = (o, x, y) => { const f = bz(bayDepth(q.bay, x, y)); o.position.set(bx(x), by(y), Math.max(f + 0.02, z0 + eta(x, y))); o.rotation.y = lv > 0.3 ? 0.5 : 0.12 * Math.sin(t * TAU / q.T); }; bo(by1, BUOY.x, BUOY.y); bo(by2, h.x, h.y);
        const P = shipPath(q.bay, q.course), at = y => { const u = clamp(y / BAY.jetty.y, 0, 1) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(u)), a = u - i; return [P[i].x + (P[i + 1].x - P[i].x) * a, P[i].y + (P[i + 1].y - P[i].y) * a]; }, m = at(Math.max(6, s.ship)), m2 = at(Math.max(6, s.ship) + 6), fz = bz(bayDepth(q.bay, m[0], m[1]));
        ship.position.set(bx(m[0]), by(m[1]), Math.max(fz + 0.012, z0 + eta(m[0], m[1]) * 0.7)); ship.rotation.z = Math.atan2(m2[1] - m[1], m2[0] - m[0]) - Math.PI / 2; ship.body.rotation.y = 0.30 * s.heel * (lv > 0 ? 1.25 : 1); ship.body.rotation.x = -0.06 * s.heel; let k = 0; for (let i = 0; i < 46; i++) { const c = at(6 + i * 7.4); if (c[1] < s.ship + 26) continue; dots.at(k++, bx(c[0]), by(c[1]), 0.036); } dots.done(k);
      };
    }, { focus: [0, 0.1, -0.2], radius: 2.1, light: [-0.8, -0.3, 0.5], env: 0.55, key: 3, frame: [[-1.50, -1.0, -0.34], [1.50, 1.42, 0.14]], frameN: [[-1.02, -1.0, -0.35], [1.02, 1.05, 0.1]], view: { theta: HOME.data[0], phi: HOME.data[1] } });
    G.draw(g, S, sc, {}); const nar = g.w < K0.NARROW, pl = plate(g, nar ? '4 × faster · 10 × too tall' : slowText(p)), ok = bayShown(S), t = sea(S), cnt = (x, y) => Math.max(0, Math.floor(phaseAt(B, x, y, t)) + 1), R = S.route, crs = n => n < 2 ? (n ? '1 crest so far' : 'no crest yet') : 'a crest every ' + p.T.toFixed(1) + ' s', good = S.rows.filter(q => q.one && q.skew < 12).length, may = ok && (good >= 2 || S.guide || p.drain), dry = S.level > 0.3; S.may = may;
    const bt = buttons(S, g, [{ text: p.freeze ? 'Let the sea run' : 'Freeze the sea', on: p.freeze, off: p.drain, go: () => press(S) }, { text: p.send ? 'Call the ship back' : 'Send the ship', on: p.send, off: !ok || p.drain, go: () => { p.send = !p.send; sendShip(S); } }, { text: p.drain ? 'Fill the sea' : 'Drain the sea', on: p.drain, off: !may, go: () => { p.drain = !p.drain; pull(S); } }]);
    const slot = dry ? null : K0.cardSlot(g, S, 'Notebook', 330, { x: 12, y: g.h - 46 - (42 + 17 * Math.max(1, Math.min(4, S.rows.length))) }); if (slot) notebook(g, S, slot); const av = [pl, bt]; if (slot) av.push({ x: slot.x, y: slot.y, w: slot.w, h: 42 + 17 * Math.max(1, Math.min(4, S.rows.length)) });
    if (!dry) S.flags.forEach((f, i) => G.handle(g, S, [bx(f.x), by(f.y), f.z || 0], i ? 'flB' : 'flA', { r: 12 })); const cy = p.bay === 3 ? 190 : 190; if (!dry && (!p.send || S.ship < cy - 30)) G.handle(g, S, [bx(p.course), by(cy), 0.03], 'course', { r: 12 });
    const F = flagJudge(S);
    if (!dry) S.flags.forEach(f => av.push(boxOf(S, [[bx(f.x) - 0.02, by(f.y), 0.02], [bx(f.x) + 0.16, by(f.y), 0.25]])));
    if (dry) say(g, S, [{ at: p.bay === 3 ? trench() : [bx(hid.x) + 0.06, by(hid.y), bz(bayDepth(p.bay, hid.x, hid.y))], text: 'crests ' + B.hidden.lambda.toFixed(0) + ' m apart', sub: (p.bay === 3 ? 'this trench: ' : '') + BAY[p.bay].top + ' m deep', side: 't', r: 16, colour: '#FFE08A' }, { at: [bx(BUOY.x) + 0.06, by(BUOY.y), bz(bayDepth(p.bay, BUOY.x, BUOY.y))], text: 'crests ' + B.outer.lambda.toFixed(0) + ' m apart', sub: BAY.deep + ' m deep', side: 'r', r: 16, colour: '#FFB39E' }], { avoid: av });
    else say(g, S, [{ at: [bx((S.flags[0].x + S.flags[1].x) / 2), by((S.flags[0].y + S.flags[1].y) / 2), 0.0], text: F.dist.toFixed(0) + ' m', sub: nar ? null : S.stopped && !F.good ? (F.why || 'between flags A and B') : 'between flags A and B', side: 'b', r: 26, colour: '#FFE169' }, S.level > 0 ? null : { at: [bx(BUOY.x), by(BUOY.y), 0.06], text: crs(cnt(BUOY.x, BUOY.y)), sub: nar ? null : 'timed at this buoy', side: 'r', colour: '#FFB39E' }, S.level > 0 ? null : { at: [bx(hid.x), by(hid.y), 0.06], text: crs(cnt(hid.x, hid.y)), sub: nar ? null : 'timed at this buoy', side: 't', colour: '#FFE08A' }, nar ? null : { at: [bx(p.course), by(cy), 0.03], text: 'the ship’s course', side: 'r', r: 12 }], { avoid: av });
    const row = S.rows[S.rows.length - 1];
    K0.header(g, p.drain && S.level > 0.55 ? (p.bay === 3 ? 'The sea is gone: a trench ' + BAY[3].top + ' m deep lies where the crests were wide apart' : 'The sea is gone: a sandbar stands where the crests crowded together') : p.drain && ok ? 'The sea is draining away; the white lines stay where the crests were' : S.shipEnd === 'aground' ? 'Stuck on the sand: the ship needs ' + p.draught.toFixed(1) + ' m of water, and here there is less' : S.shipEnd === 'landed' ? 'The ship has reached the jetty; its shallowest water was ' + R.least.toFixed(1) + ' m' : p.send && ok ? 'The ship is crossing: it needs ' + p.draught.toFixed(1) + ' m of water' : !ok ? (cnt(hid.x, hid.y) === 0 ? 'The first waves are running in over water you cannot see through' : 'Waves are crossing the hidden place') : S.stopped ? (F.good ? 'Crest to crest is ' + F.dist.toFixed(0) + ' m, so the waves run ' + F.speed.toFixed(1) + ' m each second here' : F.n >= 2 && F.on ? F.dist.toFixed(0) + ' m holds ' + F.n + ' waves: put the flags on neighbouring crests' : row ? 'Now measure another place: put A and B on two neighbouring crests' : 'The sea stands still: put flags A and B on two crests, one behind the other') : 'Look at the crests: where are they close, where are they wide?',
      'a crest every ' + p.T + ' s · speed = spacing ÷ ' + p.T + ' s · ' + (S.level > 0 ? 'white lines: the last crests' : 'the water is murky: the floor is hidden'));
  }
  const BUOY = { x: 470, y: 60 };
  /* the lowest part of the trench's far wall that the home view can see over the near shelf */
  let tr3 = null; const trench = () => { if (!tr3) { let y = 260; while (y < 330 && bayDepth(3, 150, y) > 14.5) y++; tr3 = [bx(150), by(y) - 0.01, bz(bayDepth(3, 150, y))]; } return tr3; };
  const sendShip = S => { S.ship = 0; S.shipEnd = null; S.heel = 0; if (S.p.send && S.p.freeze) { S.p.freeze = false; S.hold = null; } };
  const pull = S => { if (S.p.drain) S.hold = bayShown(S) ? S.tm : null; else S.hold = S.p.freeze ? S.tm : null; };
  /* are the two flags a fair reading: both on crests, one wave apart, one straight behind the other? */
  function flagJudge(S) { const [a, b] = S.flags, t = sea(S), F = flagRow(S.B, a, b), on = f => { const q = phaseAt(S.B, f.x, f.y, t); return q > -0.05 && Math.abs(q - Math.round(q)) < 0.05; }, A = on(a), B = on(b); F.on = A && B; F.good = F.on && F.one && F.skew < 12; F.why = !A && !B ? 'flags not on crests yet' : !A ? 'flag A is not on a crest yet' : !B ? 'flag B is not on a crest yet' : F.n === 0 ? 'both flags are on the same crest' : F.n > 1 ? F.n + ' waves lie between them' : F.skew >= 12 ? 'slanted: put B straight behind A' : ''; return F; }
  function notebook(g, S, b) {
    const K0 = kit(), ctx = g.ctx, R = S.rows.slice(-4), h = 34 + 17 * Math.max(1, R.length) + 8, one = r => r.one && r.skew < 12; K0.card(ctx, b.x, b.y, b.w, h, { fill: 'rgba(250,246,234,.96)', stroke: 'rgba(120,100,60,.5)' }); ctx.save(); ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = '#5A4A28'; ctx.font = '700 11px "IBM Plex Sans",sans-serif'; const c = [10, b.w * 0.25, b.w * 0.43, b.w * 0.73]; ['from front', 'spacing', '÷ ' + S.p.T + ' s = speed', 'chart says'].forEach((t, i) => ctx.fillText(t, b.x + c[i], b.y + 13)); ctx.strokeStyle = 'rgba(120,100,60,.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(b.x + 8, b.y + 24); ctx.lineTo(b.x + b.w - 8, b.y + 24); ctx.stroke();
    ctx.fillStyle = '#20242C'; ctx.font = '500 12px "IBM Plex Sans",sans-serif'; if (!R.length) ctx.fillText('your notebook: no readings yet', b.x + 10, b.y + 37); R.forEach((r, i) => { const y = b.y + 37 + i * 17; ctx.fillText(r.y.toFixed(0) + ' m', b.x + c[0], y); ctx.fillText(r.dist.toFixed(0) + ' m', b.x + c[1], y); if (one(r)) { ctx.fillText(r.speed.toFixed(1) + ' m/s', b.x + c[2], y); ctx.fillText(r.depth == null ? 'off the chart' : r.depth.toFixed(1) + ' m deep', b.x + c[3], y); } else ctx.fillText(r.n > 1 ? r.n + ' waves, not one' : 'slanted: try again', b.x + c[2], y); }); ctx.restore();
  }

  /* when a guided step's answer is revealed, what the stage was keeping back may be shown */
  const unquiet = S => { const R = window.__R, now = !!(R && R.wtShown); if (S.quiet && now && S.wtWas === false) S.quiet = false; S.wtWas = now; };
  function drawStage(S, g) { unquiet(S); ({ properties: drawProperties, speed: drawSpeed, energy: drawEnergy, types: drawTypes, data: drawBay })[S.p.setup](S, g); }

  /* a finger on the stage, read back as a place on a flat plane through o with sides u and v (stage units) */
  function onPlane(S, e, o, u, v) { let a = 0, b = 0; const at = (i, j) => window.GL3.at(S, [0, 1, 2].map(k => o[k] + u[k] * i + v[k] * j)); for (let n = 0; n < 6; n++) { const q = at(a, b), h = 1e-3, qa = at(a + h, b), qb = at(a, b + h); if (!q.ok || !qa.ok || !qb.ok) break; const m = [(qa.x - q.x) / h, (qb.x - q.x) / h, (qa.y - q.y) / h, (qb.y - q.y) / h], D = m[0] * m[3] - m[1] * m[2]; if (Math.abs(D) < 1e-6) break; const rx = e.x - q.x, ry = e.y - q.y; a += clamp((m[3] * rx - m[1] * ry) / D, -2, 2); b += clamp((m[0] * ry - m[2] * rx) / D, -2, 2); } return [a, b]; }
  const onLine = (S, e, a, b) => { const at = u => window.GL3.at(S, [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * u)); let u = 0.5; for (let n = 0; n < 16; n++) { const q = at(u), r = at(u + 1e-3), dx = (r.x - q.x) * 1e3, dy = (r.y - q.y) * 1e3, d2 = dx * dx + dy * dy; if (!q.ok || !r.ok || d2 < 1e-6) break; u += clamp(((e.x - q.x) * dx + (e.y - q.y) * dy) / d2, -0.3, 0.3); } return u; };
  function onDrag(S, e) {
    const p = S.p, X0 = -CL / 2, move = e.phase === 'move';
    if (e.id === 'hand') { if (e.phase === 'start') { if (p.drive !== 'hand' || p.freeze) { p.drive = 'hand'; p.freeze = false; setup(S); } } if (move) S.hand = clamp(onLine(S, e, [X0, 0, 0.5], [X0, 0, 0.6]) * 0.1, -0.12, 0.12); if (e.phase === 'end') S.hand = 0; }
    if ((e.id === 'fa' || e.id === 'fb') && move) { let x = clamp(onLine(S, e, [X0, -0.1, 0.022], [-X0, -0.1, 0.022]) * CL, 0, CL); if (S.stopped) { const k = turns(S.cord).find(q => Math.abs(q.x - x) < 0.06); if (k) x = k.x; } S[e.id] = x; S.quiet = false; }
    const steps = (key, d, size, lo, hi, step) => { if (e.phase === 'start') S.acc = 0; if (!move) return; S.acc += d; const n = Math.trunc(S.acc / size); if (n) { S.acc -= n * size; const v = clamp(p[key] + n * step, lo, hi); if (v !== p[key]) { p[key] = v; setup(S); } } };
    if (e.id === 'load') steps('load', e.dy || 0, 22, 2, 8, 2); if (e.id === 'arm') steps('bA', -(e.dy || 0), 18, 2, 5, 1); if (e.id === 'stroke') steps('eA', Math.abs(e.dx || 0) > Math.abs(e.dy || 0) ? -(e.dx || 0) : -(e.dy || 0), 28, 0, 25, 5);
    if (e.id === 'hook') { if (e.phase === 'start') S.acc = 0; if (move) S.acc += e.dy || 0; if (e.phase === 'end') { const want = Math.abs(S.acc) < 6 ? (p.duck === 'in' ? 'out' : 'in') : S.acc < 0 ? 'out' : 'in'; if (want !== p.duck) { p.duck = want; setup(S); } } }
    if (e.id === 'end') {
      const o = [-COIL.L / 2 - 0.13, 0, 0.046]; if (e.phase === 'start') { S.grab = [0, 0]; S.far = 0; S.farDir = null; S.pen = []; S.slide = 0; S.quiet = false; S.hold = null; } if (move && S.grab) { const q = onPlane(S, e, o, [1, 0, 0], [0, 1, 0]), al = Math.abs(q[0]) > Math.abs(q[1]); S.grab = [clamp(al ? q[0] : q[0] * 0.15, -0.13, 0.13), clamp(al ? q[1] * 0.15 : q[1], -0.13, 0.13)]; const m = Math.hypot(S.grab[0], S.grab[1]); if (m > S.far) { S.far = m; S.farDir = al ? 'along' : 'across'; } }
      if (e.phase === 'end') { const m = S.far; S.grab = null; if (m > 0.012) { p.dir = S.farDir; p.tA = clamp(Math.round(m * 100), 2, 12); setup(S); } }
    }
    if (e.id === 'course' && move) { p.course = Math.round(clamp(onLine(S, e, [bx(0), by(190), 0.03], [bx(600), by(190), 0.03]) * 600, 40, 560) / 10) * 10; S.route = shipRun(p.bay, shipPath(p.bay, p.course), p.draught); if (p.send) sendShip(S); }
    if (e.id === 'flA' || e.id === 'flB') { const f = S.flags[e.id === 'flA' ? 0 : 1]; if (move) { const q = onPlane(S, e, [bx(300), by(200), 0], [1, 0, 0], [0, 1, 0]); f.x = clamp(q[0] / U + 300, 20, 580); f.y = clamp(q[1] / U + 200, 6, 340); } if (e.phase === 'end' && S.stopped) { const c = snapCrest(S.B, f.x, f.y, sea(S)); if (c && Math.hypot(c.x - f.x, c.y - f.y) < 22) { f.x = c.x; f.y = c.y; } note(S); } }
  }
  /* two flags on two crests make a row in the notebook */
  function note(S) { const [a, b] = S.flags, t = sea(S), on = f => { const q = phaseAt(S.B, f.x, f.y, t); return q > -0.05 && Math.abs(q - Math.round(q)) < 0.05; }; if (!on(a) || !on(b)) return; const r = flagRow(S.B, a, b); if (!r.n || r.dist < 8) return; r.y = (a.y + b.y) / 2; r.x = (a.x + b.x) / 2; S.rows = S.rows.filter(q => Math.abs(q.y - r.y) > 4 || Math.abs(q.x - r.x) > 12); S.rows.push(r); if (S.rows.length > 8) S.rows.shift(); }

  /* ============================================================
     GRAPHS, READOUTS, WORDS
     ============================================================ */
  const GR = S => S.rows.filter(r => r.one && r.skew < 12), C = { red: '#FF5A64', blue: '#5AA2FF', white: '#F1EBDC', gold: '#FFD27A', green: '#8FE07A', cyan: '#4FC3F7' };
  /* the period, timed from one top of the ribbon's movement to the next */
  const peaks = S => { const P = S.rib; return topTimes(P.t, P.y, 0.3 * Math.max(0.004, P.max)); };
  const period = S => { const u = peaks(S); return u.length > 1 ? u[u.length - 1] - u[u.length - 2] : null; };
  function plot1(S, g) {
    const p = S.p, K = kit(), T = g.theme; void T;
    if (p.setup === 'properties') {
      const Kk = K.plotKey(g, [{ c: C.red, label: 'the ribbon' }]), t1 = Math.max(1, Math.ceil(S.tm * 5) / 5), t0 = Math.max(0, t1 - 1.6), P = g.Plot({ xmin: t0, xmax: t1, ymin: -13, ymax: 13, pad: { t: Kk.t }, xlabel: 'time (s)', ylabel: 'height from rest (cm)', xfmt: v => v.toFixed(1), yfmt: v => v.toFixed(0), yticks: [-10, -5, 0, 5, 10] }).frame();
      P.clip(() => { P.hline(0, '#8E9CC0', [4, 4]); P.line(S.rib.t.map((t, i) => [t, S.rib.y[i] * 100]), C.red, 2.4); }); const u = peaks(S); if (u.length > 1 && u[u.length - 2] >= t0) { const a = u[u.length - 2], b = u[u.length - 1]; P.clip(() => { P.vline(a, '#FFD27A', [3, 3]); P.vline(b, '#FFD27A', [3, 3]); }); P.tag((a + b) / 2, 11.4, 'period ' + (b - a).toFixed(2) + ' s', C.gold, 'center'); } Kk.draw(P); return;
    }
    if (p.setup === 'speed') {
      const Kk = K.plotKey(g, [{ c: C.white, label: 'White' }, { c: C.blue, label: 'Blue' }]), t1 = Math.max(0.42, S.tb || 0, S.tw || 0), P = g.Plot({ xmin: 0, xmax: t1, ymin: 0, ymax: 4.2, pad: { t: Kk.t }, xlabel: 'time (s)', ylabel: 'front of the wave (m)', xfmt: v => v.toFixed(1), yfmt: v => v.toFixed(0), yticks: [0, 1, 2, 3, 4] }).frame();
      P.clip(() => { P.hline(4, '#8E9CC0', [4, 4]); P.line(S.fronts.map(r => [r[0], r[1]]), C.white, 4); P.line(S.fronts.map(r => [r[0], r[2]]), C.blue, 2.2); }); Kk.draw(P); return;
    }
    if (p.setup === 'energy') {
      const H = S.hist, Kk = K.plotKey(g, [{ c: C.cyan, label: 'waves bring' }, { c: C.gold, label: 'to the lamps' }]), t1 = Math.max(20, H.length ? H[H.length - 1].t : 0), mx = Math.max(60, ...H.map(r => r.power)) * 1.12, P = g.Plot({ xmin: Math.max(0, t1 - 40), xmax: t1, ymin: 0, ymax: mx, pad: { t: Kk.t }, xlabel: 'time (s)', ylabel: 'watts', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(H.map(r => [r.t, r.power]), C.cyan, 2.2); P.line(H.map(r => [r.t, r.elec]), C.gold, 2.6); }); Kk.draw(P); return;
    }
    if (p.setup === 'types') {
      const w = p.where === 'water', Kk = K.plotKey(g, [{ c: C.gold, label: w ? 'forward and back' : 'along the spring' }, { c: C.green, label: w ? 'up and down' : 'across the spring' }]), R = S.pen, t0 = w ? 2.2 : 0, t1 = Math.max(w ? 9 : 1.1, R.length ? R[R.length - 1].t : 0), P = g.Plot({ xmin: t0, xmax: t1, ymin: -14, ymax: 14, pad: { t: Kk.t }, xlabel: 'time (s)', ylabel: w ? 'red bead (cm)' : 'red coils (cm)', xfmt: v => v.toFixed(w ? 0 : 1), yfmt: v => v.toFixed(0), yticks: [-10, -5, 0, 5, 10] }).frame();
      P.clip(() => { P.line(R.map(r => [r.t, r.a * 100]), C.gold, 2.4); P.line(R.map(r => [r.t, r.b * 100]), C.green, 2.4); }); Kk.draw(P); return;
    }
    // the chart a navigator prints: how fast a crest runs over each depth
    const Kk = K.plotKey(g, [{ c: C.cyan, label: 'waves that come every ' + p.T + ' s' }, { c: C.gold, label: 'your readings' }]), dm = 24, sp = d => water(p.T, d).c, P = g.Plot({ xmin: 0, xmax: dm, ymin: 0, ymax: Math.ceil(sp(dm) + 1), pad: { t: Kk.t }, xlabel: 'depth of water (m)', ylabel: 'speed (m each second)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0), xticks: [0, 4, 8, 12, 16, 20, 24] }).frame();
    P.clip(() => { P.line(Array.from({ length: 80 }, (_, i) => { const d = 0.05 + (dm - 0.05) * i / 79; return [d, sp(d)]; }), C.cyan, 2.4); GR(S).forEach((r, i, a) => { const last = i === a.length - 1, d = r.depth; if (d == null || d > dm) return; if (last) { P.line([[0, r.speed], [d, r.speed], [d, 0]], C.gold, 1.6, [4, 3]); } P.dot(d, r.speed, last ? 5 : 3.6, C.gold); }); });
    if (!GR(S).length) P.tag(dm * 0.55, 1.0, 'freeze the sea and put A and B on neighbouring crests', '#B4C0DC', 'center'); Kk.draw(P);
  }
  function plot2(S, g) {
    const p = S.p, K = kit();
    if (p.setup === 'properties') {
      const Kk = K.plotKey(g, [{ c: '#E7C48D', label: 'the cord now' }]), P = g.Plot({ xmin: 0, xmax: 4, ymin: -13, ymax: 13, pad: { t: Kk.t }, xlabel: 'distance from your hand (m)', ylabel: 'height from rest (cm)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0), xticks: [0, 1, 2, 3, 4], yticks: [-10, -5, 0, 5, 10] }).frame();
      P.clip(() => { P.hline(0, '#8E9CC0', [4, 4]); P.line(Array.from({ length: S.cord.n }, (_, i) => [i * S.cord.dx, S.cord.y[i] * 100]), '#E7C48D', 2.4); P.vline(S.fa, C.cyan, [3, 3]); P.vline(S.fb, C.green, [3, 3]); P.dot(2, yAt(S.cord, 2) * 100, 4.5, C.red); }); P.tag(S.fa, 11.4, 'A', C.cyan, 'center'); P.tag(S.fb, 11.4, 'B', C.green, 'center'); Kk.draw(P); return;
    }
    if (p.setup === 'speed') {
      const Kk = K.plotKey(g, [{ c: '#5AA2FF', label: 'heavy' }, { c: '#FF9F5A', label: 'light' }, { c: '#B9A3FF', label: 'very heavy' }], 'a dot for every race'), P = g.Plot({ xmin: 0, xmax: 9, ymin: 0, ymax: 44, pad: { t: Kk.t }, xlabel: 'weight on the hook (N)', ylabel: 'speed (m each second)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0), xticks: [0, 2, 4, 6, 8], yticks: [0, 10, 20, 30, 40] }).frame();
      P.clip(() => S.races.forEach((r, i) => { const n = S.races.slice(0, i).filter(q => q.load === r.load && q.cord === r.cord).length; P.dot(r.load + n * 0.16, r.v, 4.6, { heavy: '#5AA2FF', light: '#FF9F5A', very: '#B9A3FF' }[r.cord]); })); if (!S.races.length) P.tag(4.5, 22, 'finish a race to place a dot', '#B4C0DC', 'center'); Kk.draw(P); return;
    }
    if (p.setup === 'energy') {
      const Kk = K.plotKey(g, [{ c: C.gold, label: 'duck in the water' }, { c: '#9AA8BF', label: 'duck lifted out' }], 'a dot for every try'), P = g.Plot({ xmin: 0, xmax: 27, ymin: 0, ymax: 27, pad: { t: Kk.t }, xlabel: 'amplitude: height above still water (cm)', ylabel: 'lamps lit', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0), xticks: [0, 5, 10, 15, 20, 25], yticks: [0, 5, 10, 15, 20, 25] }).frame();
      const pts = [{ A: 5, duck: 'in', W: S.flume.lampW }].concat(S.tries); P.clip(() => pts.forEach(q => P.dot(q.A, q.W / S.flume.lampW, 5, q.duck === 'in' ? C.gold : '#9AA8BF'))); Kk.draw(P); return;
    }
    if (p.setup === 'types') {
      if (p.where === 'water') { const Kk = K.plotKey(g, [{ c: C.red, label: 'path of the red bead' }]), P = g.Plot({ xmin: -28, xmax: 28, ymin: -14, ymax: 14, pad: { t: Kk.t }, xlabel: 'forward (cm)', ylabel: 'up (cm)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { P.line(S.pen.map(r => [r.a * 100, r.b * 100]), C.red, 2.4); const e = S.pen[S.pen.length - 1]; if (e) P.dot(e.a * 100, e.b * 100, 4.5, C.red); }); Kk.draw(P); return; }
      const al = p.dir === 'along', R = al ? S.spring.along : S.spring.across, Kk = K.plotKey(g, [{ c: al ? '#FF9F5A' : C.green, label: al ? 'coils in each 10 cm of floor' : 'how far across each coil is' }]), P = g.Plot({ xmin: 0, xmax: 3, ymin: al ? 0 : -14, ymax: al ? 6.5 : 14, pad: { t: Kk.t }, xlabel: 'distance along the spring (m)', ylabel: al ? 'coils in 10 cm' : 'across (cm)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0), xticks: [0, 1, 2, 3], yticks: al ? [0, 2, 4, 6] : [-10, -5, 0, 5, 10] }).frame();
      P.clip(() => { if (al) P.hline(3, '#8E9CC0', [4, 4]); else P.hline(0, '#8E9CC0', [4, 4]); const Q = []; for (let i = 1; i < R.n - 1; i++) Q.push(al ? [i * R.dx + R.y[i], 3 / Math.max(0.2, 1 + (R.y[i + 1] - R.y[i - 1]) / (2 * R.dx))] : [i * R.dx, R.y[i] * 100]); P.line(Q, al ? '#FF9F5A' : C.green, 2.4); const m = COIL.L / 2; P.dot(m + (al ? lineAt(R, m) : 0), al ? 3 / Math.max(0.2, 1 + lineSlope(R, m)) : lineAt(R, m) * 100, 4.5, C.red); }); Kk.draw(P); return;
    }
    const path = shipPath(p.bay, p.course), seen = S.level > 0.9, dm = p.bay === 3 ? 24 : 12, Kk = K.plotKey(g, [{ c: '#D8B679', label: seen ? 'the sea floor' : 'the sea floor: hidden' }, { c: C.gold, label: 'your readings' }, { c: C.red, label: 'the ship needs' }]), P = g.Plot({ xmin: 0, xmax: 345, ymin: -dm, ymax: 0.5, pad: { t: Kk.t }, xlabel: 'distance along the ship’s course (m)', ylabel: 'below the surface (m)', xfmt: v => v.toFixed(0), yfmt: v => Math.abs(v).toFixed(0), xticks: [0, 100, 200, 300] }).frame();
    P.clip(() => { P.hline(0, C.cyan); if (seen) P.area(path.map(q => [q.y, -bayDepth(p.bay, q.x, q.y)]), -dm, g.alpha('#D8B679', 0.75)); P.hline(-p.draught, C.red, [5, 4]); S.rows.forEach(r => { if (r.depth != null && r.one && r.skew < 12) P.dot(r.y, -Math.min(dm, r.depth), 5, C.gold); }); if (S.ship > 0) P.vline(S.ship, '#FFFFFF', [2, 3]); }); if (!seen) P.tag(172, -dm * 0.92, 'take readings at A and B, or drain the sea', '#B4C0DC', 'center'); Kk.draw(P);
  }

  function readouts(S) {
    const p = S.p;
    if (p.setup === 'properties') { const w = flagWord(S), m = p.drive === 'machine', T = period(S); return [{ label: 'Clock', value: S.tm.toFixed(3), unit: 's', hint: S.stopped ? 'time has stopped' : p.freeze ? 'stops with a wave in mid-air' : 'running' }, { label: 'Highest the end has moved', value: (S.handMax * 100).toFixed(1), unit: 'cm', hint: m ? 'amplitude set: ' + p.pA + ' cm' : 'your hand' }, { label: 'Ribbon has bobbed', value: String(S.rib.n), unit: S.rib.n === 1 ? 'time' : 'times' }, { label: 'Period, from the ribbon', value: T ? T.toFixed(3) : '–', unit: 's', hint: T ? 'top to next top · 1 ÷ ' + T.toFixed(3) + ' = ' + (1 / T).toFixed(1) + ' each second' : 'wait for two bobs' }, { label: 'Flag A to flag B', value: w.d.toFixed(2), unit: 'm', hint: w.text, flag: 'accent' }]; }
    if (p.setup === 'speed') { const v = S.tb ? CL / S.tb : null, lam = vOf(p.load, p.cord) / p.bf, far = lam > CL * 1.001, w = S.done || S.tb ? waveOn(S.blue, 0.05, CL - 0.05) : null; if (w) S.wl = w; const sp = S.quiet || far ? null : S.wl; return [{ label: 'White took', value: S.tw ? S.tw.toFixed(2) : '–', unit: 's' }, { label: 'Blue took', value: S.tb ? S.tb.toFixed(2) : '–', unit: 's', flag: 'accent' }, { label: 'Blue’s speed', value: v ? v.toFixed(1) : '–', unit: 'm/s', hint: '4.0 m ÷ its time' }, { label: 'Blue’s wavelength', value: sp ? sp.toFixed(2) : '–', unit: 'm', hint: S.quiet ? 'work it out first' : far ? 'the wave is longer than the cord' : sp ? (sp > CL / 2 + 0.01 ? 'half a wave, measured and doubled' : 'crest to crest, measured') : 'when the race is over' }, { label: 'Frequency × wavelength', value: sp ? (p.bf * sp).toFixed(1) : '–', unit: 'm/s', hint: sp ? p.bf + ' × ' + sp.toFixed(2) : '' }]; }
    if (p.setup === 'energy') { const r = flumeAt(S.flume); return [{ label: 'Wave height in front', value: (r.Ain * 100).toFixed(1), unit: 'cm' }, { label: 'Waves bring', value: r.power.toFixed(0), unit: 'W', flag: 'accent' }, { label: 'To the lamps', value: r.elec.toFixed(0), unit: 'W' }, { label: 'Lamps lit', value: Math.max(0, r.elec / S.flume.lampW).toFixed(1), hint: 'one lamp needs ' + S.flume.lampW.toFixed(0) + ' W' }, { label: 'Wave height behind', value: (r.Aout * 100).toFixed(1), unit: 'cm' }]; }
    if (p.setup === 'types') {
      const w = p.where === 'water', P = S.pen, sp = (f) => P.length ? (Math.max(...P.map(f)) - Math.min(...P.map(f))) * 100 : 0; if (w) return [{ label: 'Bead: forward and back', value: sp(q => q.a).toFixed(1), unit: 'cm' }, { label: 'Bead: up and down', value: sp(q => q.b).toFixed(1), unit: 'cm' }, { label: 'Times round', value: String(penCount(S)), flag: 'accent' }, { label: 'Waves run at', value: water(2, 2).c.toFixed(1), unit: 'm/s' }];
      const al = p.dir === 'along', R0 = al ? S.spring.along : S.spring.across, v0 = springSpeeds()[al ? 'along' : 'across'], w1 = S.grab ? null : S.tm > COIL.L / v0 || S.hold != null ? waveOn(R0, 0.05, COIL.L - 0.05) : null; if (w1) S.wl = w1; const d = S.grab ? null : S.wl; return [{ label: 'Red coil: along the spring', value: sp(r => r.a).toFixed(1), unit: 'cm' }, { label: 'Red coil: across', value: sp(r => r.b).toFixed(1), unit: 'cm' }, { label: 'Back and forth', value: String(S.red.n), unit: S.red.n === 1 ? 'time' : 'times', flag: 'accent' }, { label: S.quiet ? 'Wavelength' : al ? 'Squeezed place to the next' : 'Crest to next crest', value: S.quiet ? '–' : d ? d.toFixed(2) : '–', unit: 'm' }, { label: 'Speed', value: d && !S.quiet ? (4 * d).toFixed(1) : '–', unit: 'm/s', hint: d && !S.quiet ? '4 each second × ' + d.toFixed(2) + ' m' : '' }];
    }
    const F = flagJudge(S), G = GR(S);
    return [{ label: 'Flag A to flag B', value: F.dist.toFixed(0), unit: 'm', hint: S.stopped ? F.good ? 'crest to next crest' : F.why : p.freeze ? 'the sea stops when the waves have crossed' : 'freeze the sea to measure', flag: 'accent' }, { label: 'So the waves run at', value: F.good ? F.speed.toFixed(1) : '–', unit: 'm/s', hint: F.good ? F.dist.toFixed(0) + ' ÷ ' + p.T : '' }, { label: 'The chart says', value: F.good && F.depth != null ? F.depth.toFixed(1) : '–', unit: 'm deep' }, { label: 'Shallowest on the course', value: S.level > 0.9 ? S.route.least.toFixed(1) : p.drain ? 'draining' : 'hidden', unit: S.level > 0.9 ? 'm' : '', hint: G.length + (G.length === 1 ? ' good reading' : ' good readings') }, { label: 'Ship needs', value: p.draught.toFixed(1), unit: 'm', hint: S.shipEnd === 'aground' ? 'it is stuck on the sand' : S.shipEnd === 'landed' ? 'it reached the jetty' : 'course crosses at ' + p.course + ' m' }];
  }
  function equation(S) {
    const p = S.p, E = L.E, eq = ' ' + E.op('=') + ' ';
    if (p.setup === 'properties') return E.v('T') + eq + E.frac('1', E.v('f')) + eq + E.frac('1', E.n(p.pf.toFixed(1))) + eq + E.n((1 / p.pf).toFixed(2), 's');
    if (p.setup === 'speed') return E.v('v') + eq + '√(pull ÷ mass of each metre)' + eq + '√(' + p.load + ' ÷ ' + MU[p.cord].toFixed(3) + ')' + eq + E.n(vOf(p.load, p.cord).toFixed(1), 'm/s');
    if (p.setup === 'energy') return 'power' + eq + '½ ρ ' + E.v('g') + ' ' + E.v('A') + E.sup('2') + ' × speed of the energy' + eq + E.n(waterPower(p.eA / 100, 2, 2).toFixed(0), 'W');
    if (p.setup === 'types') return E.v('v') + eq + E.v('f') + ' × ' + E.v('λ') + eq + (p.where === 'water' ? E.n(water(2, 2).c.toFixed(2), 'm/s') : '4 × ' + (p.dir === 'along' ? '1.50' : '1.48') + eq + E.n(springSpeeds()[p.dir].toFixed(1), 'm/s'));
    return 'speed' + eq + '√(9.8 × depth)' + ' &nbsp; for long waves in shallow water';
  }
  const EQ_NOTE = {
    properties: 'Period is the time for one whole shake. Frequency is how many shakes fit in one second, so each is 1 divided by the other.',
    speed: 'Only the pull and the mass of each metre of cord are in it. The size and the rate of the shaking are not.',
    energy: 'A is the wave height above still water. It is multiplied by itself, which is why 3 times the height brings 9 times the power.',
    types: 'The same rule holds for both kinds of wave: speed = frequency × wavelength.',
    data: 'Shorter waves in deeper water run slower than this. The chart on this page uses the full rule for waves that come every ' + 'few seconds.'
  };
  const PLAIN = {
    properties: 'period = 1 second ÷ the number of shakes in a second',
    speed: 'speed = frequency × wavelength. The cord and the pull on it set the speed; your hand sets the frequency; the wavelength fits.',
    energy: 'energy carried grows with height × height: 2 times as high carries 4 times as much, 3 times as high carries 9 times as much',
    types: 'transverse: the stuff moves across the way the wave runs. Longitudinal: it moves along the same line.',
    data: 'speed = spacing of the crests ÷ time between crests. Slower waves mean shallower water.'
  };

  const words = q => q === 1 ? '1 time' : q + ' times', cordWords = o => CORDN[o.cord] + ' cord, ' + o.load + ' N weight, shaken ' + o.A + ' cm high, ' + o.f + ' times a second';
  const rise = S => S.p.bay !== 3;
  const PREDICT = {
    properties: {
      ask: S => { const p = S.p; return p.drive === 'hand' ? 'You will shake the end of the cord with the gold ring, then let go. A red ribbon is tied to the middle. When your waves have gone by, where will the ribbon be?' : 'The crank will ' + (p.pA === 0 ? 'turn, but lift the cord 0 cm' : 'shake the end of the cord, and waves will run along it') + '. A red ribbon is tied to the middle. When a wave has gone by, where will the ribbon be?'; },
      options: [{ v: 'far', label: 'At the far end' }, { v: 'part', label: 'Part of the way to the far end' }, { v: 'back', label: 'Back where it started' }, { v: 'none', label: 'It will never move' }],
      answer: S => S.p.drive === 'machine' && S.p.pA === 0 ? 'none' : 'back', done: S => S.done || S.stopped && S.rib.n > 0, about: S => S.p.drive + (S.p.pA === 0), now: S => S.p.drive === 'hand' ? 'Drag the gold ring on the end of the cord up and down, then let go.' : 'Watch the red ribbon as the waves run past it.',
      why: S => S.p.drive === 'machine' && S.p.pA === 0 ? 'No shake, so there is nothing to pass on.' : 'Each piece of cord pulls the next piece up and down, then comes back to rest. The movement travels; the cord stays. Now press Keep shaking, then Freeze time, and measure a wave.' },
    speed: {
      ask: S => 'Same start. <b>White</b>: ' + cordWords(WHITE) + '. <b>Blue</b>: ' + cordWords({ cord: S.p.cord, load: S.p.load, A: S.p.bA, f: S.p.bf }) + '. Whose wave lights its lamp first?', options: [{ v: 'blue', label: 'Blue' }, { v: 'white', label: 'White' }, { v: 'tie', label: 'Both together' }],
      answer: S => { const r = vOf(S.p.load, S.p.cord) / 10; return Math.abs(r - 1) < 0.02 ? 'tie' : r > 1 ? 'blue' : 'white'; }, done: S => S.done,
      why: S => { const p = S.p, r = vOf(p.load, p.cord) / 10; return Math.abs(r - 1) < 0.02 ? 'A higher shake pulls the next bit of cord harder, but that bit has farther to go. So both waves arrive together.' : r < 1 ? 'A heavier cord is slower to follow: there is more of it to move.' : p.cord === 'light' ? 'Lighter bits of cord' + (p.load > 2 ? ', pulled harder,' : '') + ' follow sooner.' : p.cord === 'very' ? 'The extra pull more than makes up for the extra weight of the cord.' : 'More weight on the hook pulls the next bit of cord harder, over the same distance. It follows sooner.'; } },
    energy: {
      ask: S => { const n = S.p.eA / 5; return S.p.duck === 'out' ? 'The duck is lifted out of the water, and the waves rise ' + S.p.eA + ' cm. How many lamps will light?' : n === 0 ? 'Waves that rise 5 cm above the still water light 1 lamp. The paddle now stops. How many lamps will light?' : n === 1 ? 'Waves that rise 5 cm above the still water light 1 lamp. You keep them at 5 cm. How many lamps will light?' : 'Waves that rise 5 cm above the still water light 1 lamp. You make them rise ' + S.p.eA + ' cm, ' + n + ' times as high. How many lamps will light?'; },
      options: S => { const n = S.p.eA / 5, o = S.p.duck === 'out' ? [0, 1, n * n] : n === 0 ? [0, 1] : n === 1 ? [0, 1, 2] : [1, n, 2 * n, n * n]; return [...new Set(o)].map(v => ({ v, label: v === 0 ? 'None' : v === 1 && n !== 1 ? 'Still 1' : String(v) })); },
      answer: S => S.p.duck === 'out' ? 0 : (S.p.eA / 5) * (S.p.eA / 5), done: S => S.done, now: 'Watch the new waves travel to the duck, and count the lamps.',
      why: S => { const n = S.p.eA / 5; return S.p.duck === 'out' ? 'Nothing takes the energy out of the waves, so it all runs on to the beach.' : n === 0 ? 'No waves, no energy.' : n === 1 ? 'The same waves bring the same energy each second.' : n + ' times as high means ' + n + ' times as much water, lifted ' + n + ' times as far. ' + n + ' × ' + n + ' = ' + n * n + '.'; } },
    types: {
      ask: S => S.p.where === 'water' ? 'A red bead floats in the top of the water. Waves pass. What path will it draw on the glass?' : (S.p.dir === 'along' ? 'You will push the end of the spring in and pull it out, again and again.' : 'You will swing the end of the spring left and right, again and again.') + ' A pen is fixed to the red coils in the middle. What will it draw on the paper?',
      options: S => S.p.where === 'water' ? [{ v: 'up', label: 'A short line up and down' }, { v: 'loop', label: 'A loop' }, { v: 'far', label: 'A long line to the beach' }, { v: 'snake', label: 'A wavy line' }] : [{ v: 'across', label: 'A short line across the spring' }, { v: 'along', label: 'A short line along the spring' }, { v: 'far', label: 'A long line to the far end' }, { v: 'snake', label: 'A wavy line' }],
      answer: S => S.p.where === 'water' ? 'loop' : S.p.dir, done: S => S.done,
      why: S => S.p.where === 'water' ? 'At the surface the water goes round: up, forward, down, back. It does both, and ends almost where it began.' : S.p.dir === 'along' ? 'The coil moves the same way the wave runs: forward, then back. That is a longitudinal wave. Sound is one.' : 'The coil moves across; the wave runs along. That is a transverse wave.' },
    data: {
      ask: S => 'Waves enter the bay every ' + S.p.T + ' s. Somewhere ahead, hidden, the sea floor ' + (rise(S) ? 'rises' : 'drops away') + '. What will the crests do there?', options: [{ v: 'close', label: 'Get closer together' }, { v: 'wide', label: 'Get farther apart' }, { v: 'same', label: 'Keep the same spacing' }, { v: 'stop', label: 'Stop' }],
      answer: S => { const r = S.B.hidden.lambda / S.B.outer.lambda; return r < 0.97 ? 'close' : r > 1.03 ? 'wide' : 'same'; }, done: S => bayShown(S),
      why: S => 'Waves run ' + (rise(S) ? 'slower in shallow' : 'faster in deep') + ' water, but they still come every ' + S.p.T + ' s. So each one gets ' + (rise(S) ? 'less' : 'more') + ' distance before the next one starts. Now freeze the sea and measure.' }
  };

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const is = k => S => S.p.setup === k, spr = S => S.p.setup === 'types' && S.p.where === 'spring';
  L.register({
    id: 'g8d-waves', grade: 8, unit: '8D', topics: ['D1'], subject: 'physics', chapter: 'Waves and Information',
    name: 'Waves on a Rope, a Spring and a Tank', exams: ['NGSS MS-PS4-1', 'CAST'], weight: 'Core model', is3D: true, autoplay: true, bloom: false,
    stageHint: S => ({ properties: 'Drag the gold ring on the cord’s end to shake it yourself', speed: 'Pull the ring on Blue’s weights for more pull', energy: 'Pull the paddle’s ring · tap the hook to lift the duck', types: S.p.where === 'water' ? 'Drag to turn · scroll to zoom' : 'Pull the spring’s ring along or across', data: S.level > 0.3 ? 'Drag to turn the bay' : S.may || S.p.drain ? 'Drag flags A and B on to crests' : 'Measure with A and B twice, then drain' })[S.p.setup],
    predict: PREDICT, plain: S => PLAIN[S.p.setup],
    lede: 'Shake a cord and stop time with the wave in mid-air. Race two waves. Light lamps with a sea. Stand inside a spring while a wave runs through it. ' +
      'Then use what you know to <b>read the shape of a sea floor nobody can see</b>, send a ship across it, and pull out the plug.',
    params: preset({}),
    presets: [
      { name: 'Three shakes and stop', params: preset({}) },
      { name: 'Shake it with your own hand', params: preset({ drive: 'hand' }) },
      { name: 'Tight against slack', params: preset({ setup: 'speed', load: 8, bA: 2 }) },
      { name: 'Light cord against heavy', params: preset({ setup: 'speed', cord: 'light', bA: 2 }) },
      { name: 'Storm: 25 cm waves', params: preset({ setup: 'energy', eA: 25 }) },
      { name: 'Lift the duck out', params: preset({ setup: 'energy', duck: 'out' }) },
      { name: 'Stand inside a squeezing wave', params: preset({ setup: 'types', view: 'inside' }) },
      { name: 'A bead on deep water', params: preset({ setup: 'types', where: 'water' }) },
      { name: 'Bay 2: can a 5 m ship cross?', params: preset({ setup: 'data', bay: 2, draught: 5 }) },
      { name: 'Bay 3: something else is down there', params: preset({ setup: 'data', bay: 3 }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, options: SETUPS }] },
      { group: 'The shaker', when: is('properties'), items: [
        { key: 'drive', type: 'select', label: 'Shaken by', restructure: true, rebuild: true, options: [{ value: 'machine', label: 'The crank' }, { value: 'hand', label: 'Your hand' }] },
        { key: 'pn', label: 'Number of shakes', min: 1, max: NON, step: 1, fmt: v => v >= NON ? 'non-stop' : v.toFixed(0), restructure: true, when: S => S.p.drive === 'machine' },
        { key: 'pf', label: 'Frequency: shakes each second', min: 3, max: 10, step: 0.5, unit: 'Hz', fmt: v => v.toFixed(1), restructure: true, onChange: gentle('pA', 'pf', 'pf'), when: S => S.p.drive === 'machine' },
        { key: 'pA', label: 'Amplitude: height of a shake', min: 0, max: 5, step: 1, unit: 'cm', fmt: v => v.toFixed(0), restructure: true, onChange: gentle('pA', 'pf', 'pA'), when: S => S.p.drive === 'machine' }] },
      { group: 'Time', when: S => S.p.setup === 'properties' && S.p.drive === 'machine', items: [{ key: 'freeze', type: 'toggle', label: 'Freeze time', onChange: frz }] },
      { group: 'Blue’s cord', when: is('speed'), items: [
        { key: 'load', label: 'Weight on the hook', min: 2, max: 8, step: 2, unit: 'N', fmt: v => v.toFixed(0), restructure: true },
        { key: 'cord', type: 'select', label: 'Cord', restructure: true, options: [{ value: 'light', label: 'Light, 5 g a metre' }, { value: 'heavy', label: 'Heavy, 20 g a metre' }, { value: 'very', label: 'Very heavy, 45 g a metre' }] }] },
      { group: 'Blue’s crank', when: is('speed'), items: [
        { key: 'bA', label: 'Amplitude: height of a shake', min: 2, max: 5, step: 1, unit: 'cm', fmt: v => v.toFixed(0), restructure: true, onChange: gentle('bA', 'bf', 'bA') },
        { key: 'bf', label: 'Frequency: shakes each second', min: 3, max: 10, step: 1, unit: 'Hz', fmt: v => v.toFixed(0), restructure: true, onChange: gentle('bA', 'bf', 'bf') }] },
      { group: 'Time ', when: is('speed'), items: [{ key: 'freeze', type: 'toggle', label: 'Freeze time', onChange: frz }] },
      { group: 'The tank', when: is('energy'), items: [
        { key: 'eA', label: 'Amplitude: height above still water', min: 0, max: 25, step: 5, unit: 'cm', fmt: v => v.toFixed(0), restructure: true },
        { key: 'duck', type: 'select', label: 'The nodding duck', restructure: true, options: [{ value: 'in', label: 'In the water' }, { value: 'out', label: 'Lifted out' }] }] },
      { group: 'The wave', when: is('types'), items: [
        { key: 'where', type: 'select', label: 'Wave on', restructure: true, rebuild: true, onChange: S => { S.p.view = 'beside'; }, options: [{ value: 'spring', label: 'A steel spring' }, { value: 'water', label: 'Water' }] },
        { key: 'dir', type: 'select', label: 'Shake the end', restructure: true, when: spr, options: [{ value: 'along', label: 'Along the spring' }, { value: 'across', label: 'Across the floor' }] },
        { key: 'tA', label: 'Amplitude', min: 2, max: 12, step: 1, unit: 'cm', fmt: v => v.toFixed(0), restructure: true },
        { key: 'view', type: 'select', label: 'Watch from', display: true, when: spr, options: [{ value: 'beside', label: 'Beside it' }, { value: 'inside', label: 'Inside the spring' }] }] },
      { group: 'The sea', when: is('data'), items: [
        { key: 'bay', type: 'select', label: 'Bay', restructure: true, options: [1, 2, 3].map(v => ({ value: v, label: 'Bay ' + v })) },
        { key: 'T', label: 'A wave comes every', min: 6, max: 12, step: 1, unit: 's', fmt: v => v.toFixed(0), restructure: true },
        { key: 'freeze', type: 'toggle', label: 'Freeze the sea', onChange: frz },
        { key: 'drain', type: 'toggle', label: 'Drain the sea', onChange: pull }] },
      { group: 'The ship', when: is('data'), items: [
        { key: 'course', label: 'Course crosses the bay at', min: 40, max: 560, step: 10, unit: 'm', fmt: v => v.toFixed(0), restructure: true },
        { key: 'draught', label: 'Water the ship needs', min: 1, max: 6, step: 0.5, unit: 'm', fmt: v => v.toFixed(1), restructure: true },
        { key: 'send', type: 'toggle', label: 'Send the ship', onChange: sendShip }] }
    ],
    setup, step, drawStage, onDrag,
    onPointer(S, x, y, down, type) { if (type !== 'pointerdown') return; const b = (S._btn || []).find(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h); if (b) { S._btn = []; b.go(); return; } if (window.KITMS) window.KITMS.chipHit(S, x, y); },
    plots: [
      { title: S => ({ properties: 'One place on the cord: height against time', speed: 'How far each wave has run', energy: 'Energy each second', types: S.p.where === 'water' ? 'Which way the red bead moves' : 'Which way the red coils move', data: 'The navigator’s chart: read the depth from the speed' })[S.p.setup], draw(S, g) { plot1(S, g); } },
      { title: S => ({ properties: 'One moment on the cord: height against distance', speed: 'Your races: what changes the speed?', energy: 'Your tries: lamps against wave height', types: S.p.where === 'water' ? 'The path of the bead' : S.p.dir === 'along' ? 'Where the coils are squeezed' : 'The shape of the spring', data: 'The floor under the ship’s course' })[S.p.setup], draw(S, g) { plot2(S, g); } }
    ],
    readouts, equation, eqNote: S => EQ_NOTE[S.p.setup],
    problems: [
      { source: 'NGSS MS-PS4-1 · CAST pattern: speed, frequency and wavelength', q: 'You shake a cord 5 times each second. Waves run along it at 10 m/s. You hang on more weight, and now they run at 20 m/s. You still shake 5 times each second. What is the wavelength now?', params: preset({ setup: 'speed', load: 8, freeze: true, at: 'moment' }), predict: { label: 'wavelength', unit: 'm', tol: 0.03 }, measure: S => vOf(S.p.load, S.p.cord) / S.p.bf, working: 'In one second the first wave runs 20 m, and 5 waves share that length: 20 ÷ 5 = <b>4.0 m</b>. It was 10 ÷ 5 = 2.0 m before. The speed doubled and the shaking did not, so the waves are twice as long.' },
      { source: 'NGSS MS-PS4-1 · CAST pattern: reading a graph', q: 'The ribbon goes up and down 8 times in 2.0 s. What is the period of the wave?', params: preset({ pf: 4, pn: NON }), predict: { label: 'period', unit: 's', tol: 0.02 }, measure: S => 1 / S.p.pf, working: '2.0 ÷ 8 = <b>0.25 s</b> for each wave. That is 4 waves in a second. At 10 m/s the crests are 2.5 m apart.' },
      { source: 'NGSS MS-PS4-1 · CAST pattern: amplitude and energy', q: 'Waves with an amplitude of 5 cm bring 21 watts to a wave machine. A storm raises the amplitude to 20 cm. How many watts arrive now?', params: preset({ setup: 'energy', eA: 20 }), predict: { label: 'power', unit: 'W', tol: 0.03 }, measure: S => waterPower(S.p.eA / 100, 2, 2), working: '20 ÷ 5 = 4 times as high, so 4 × 4 = 16 times the energy each second. 16 × 21 = <b>336 W</b>.' },
      { source: 'NGSS MS-PS4-1 · CAST pattern: using a model', q: 'You push and pull a spring 4 times each second. The squeezed places are 1.5 m apart. How long does one take to travel 3.0 m?', params: preset({ setup: 'types' }), predict: { label: 'time', unit: 's', tol: 0.03 }, measure: () => COIL.L / springSpeeds().along, working: 'Speed = 4 × 1.5 = 6.0 m/s. Time = 3.0 ÷ 6.0 = <b>0.50 s</b>. No coil makes that trip: each one only moves a few centimetres.' },
      { source: 'NGSS MS-PS4-1 · CAST pattern: using data to make a decision', q: 'Waves reach a bay every 8.0 s. In one place the crests are 48 m apart. The chart says: 5 m/s means 2.7 m deep, 6 m/s means 4 m, 7 m/s means 5.6 m, 8 m/s means 7.7 m. A ship needs 5 m of water. How deep is it there?', params: preset({ setup: 'data', bay: 2, draught: 5, course: 400 }), predict: { label: 'depth', unit: 'm', tol: 0.05 }, measure: S => bayDepth(S.p.bay, S.p.course, 190), working: '48 ÷ 8.0 = 6.0 m/s, and the chart says 6 m/s means <b>4 m</b>. The ship needs 5 m, so it must not cross here.' }
    ],
    walkthrough: [
      { title: 'One wavelength', ask: 'The wave is frozen. Flag A is on a crest and flag B is on the next trough. The plate reads 1.00 m. What is the wavelength?', reveal: '<b>2.0 m.</b> A wavelength is one whole wave: crest to next crest. Crest to trough is only half. Drag flag B on to the next crest and read it.', params: preset({ pn: NON, freeze: true, at: 'moment' }) },
      { title: 'Twice as fast a shake', ask: 'Blue is shaken twice as fast as White: 10 times a second, not 5. The cords are the same. Which is different on Blue: the speed or the wavelength?', reveal: '<b>The wavelength: 1.0 m, not 2.0 m.</b> The speed stays 10 m/s: 10 × 1.0 = 5 × 2.0. Twice as many waves share the same length of cord.', params: preset({ setup: 'speed', bf: 10, bA: 2 }) },
      { title: 'What got past the duck?', ask: '15 cm waves arrive. Behind the duck they are under 5 cm high. Roughly what share of the energy got past: a half, a third or a tenth?', reveal: '<b>About a tenth.</b> A third of the height carries only ⅓ × ⅓ = 1/9 of the energy. The rest is in the lamps, or has warmed the machine.', params: preset({ setup: 'energy', at: 'moment' }) },
      { title: 'A wave with no crests', ask: 'In this wave there are no crests. Which two places would you measure between to find the wavelength?', reveal: '<b>From the middle of one squeezed place to the middle of the next.</b> A longitudinal wave has squeezed and stretched places instead of crests and troughs.', params: preset({ setup: 'types', at: 'moment' }) },
      { title: 'Shallow or deep?', ask: 'Far out the crests are 65 m apart. Over one strip they are only 39 m apart. Is the water in the strip deeper or shallower? Work out both speeds first.', reveal: '<b>Shallower.</b> 65 ÷ 8 is about 8 m/s; 39 ÷ 8 is about 5 m/s. Slower waves mean less water: about 2.5 m. Drain the sea to check.', params: preset({ setup: 'data', freeze: true, at: 'moment' }) }
    ],
    quiz: [
      { q: 'The amplitude of a wave on a cord is the distance from…', options: ['the bottom of a trough to the top of a crest', 'the rest line to the top of a crest', 'one crest to the next crest', 'your hand to the far end'], answer: 1, why: 'Amplitude says how far the cord moves from rest. Trough to crest is twice that; crest to crest is the wavelength.' },
      { q: 'You want a wave to reach the far end of a rope sooner. What should you do?', options: ['Shake it harder', 'Shake it more times each second', 'Pull the rope tighter', 'Use a heavier rope'], answer: 2, why: 'Speed belongs to the rope and its pull. Your hand sets only the amplitude and the frequency.' },
      { q: 'The amplitude of a wave doubles. Its frequency stays the same. The energy it carries is…', options: ['twice as much', 'the same, because the speed is the same', 'half as much', '4 times as much'], answer: 3, why: 'Energy goes with amplitude × amplitude: 2 × 2 = 4.' },
      { q: 'In a longitudinal wave on a spring, each coil…', options: ['moves forward and back along the spring', 'travels with the wave to the far end', 'moves from side to side', 'stays still while the wave slides through'], answer: 0, why: 'The coil moves along the same line as the wave, but only a few centimetres, and it comes back.' },
      { q: 'Waves pass from deep water into shallow water and slow down. What stays the same?', options: ['Their wavelength', 'Their frequency', 'Their speed', 'All three'], answer: 1, why: 'Every wave that arrives must also leave, so the number each second cannot change. The wavelength shrinks to fit the slower speed.' }
    ],
    notes: '<b>Where this shows up.</b><ul>' +
      '<li><b>Reading a beach from the air.</b> Before the landings of 1944, one way to work out the depth of water off a beach was to see, in photographs taken from aeroplanes, how much the waves slowed down. The answers were useful, but not always exact.</li>' +
      '<li><b>Salter’s duck.</b> Stephen Salter of Edinburgh designed the nodding duck in 1974 to make electricity from the sea.</li>' +
      '<li><b>Guitars.</b> Tightening a string makes waves run faster along it, and the note goes up.</li></ul>' +
      '<b>What the lab leaves out.</b> The far ends soak up the waves, so there are no echoes. In the race the waves are drawn twice as high as they are. The cord is drawn thicker than life, and its equation is for gentle slopes. A real cord pulled by 2 N would hang 20 cm lower in the middle; we draw it level so that you can see the wave. Waves in the bay do not grow taller, break or bend round the ends of the bar, as real ones do. The spring slides without rubbing on the floor, and its far end slides on a rail. The duck’s share, 90 % of the wave taken and 81 % turned into electricity, is a good day for a model duck.' +
      '<div class="pyq"><em>Misconception to catch</em> “A wave carries the rope, or the water, along with it.” The ribbon and the coil end where they began, and the bead almost does (real water creeps forward a little with each wave): a wave carries energy, not stuff. And “shake harder and it gets there sooner”: the speed belongs to the cord.</div>'
  });

  L.models = L.models || {};
  L.models['g8d-waves'] = Object.assign({}, MODEL0, { BASE: () => preset({}), SETUPS });
})(window.InsightLab);
