/* ============================================================
   GRADE 6 · UNIT C · ENERGY, HEAT AND THERMAL SYSTEMS
   6C-2  The Particle Box — Matter, Motion and Temperature
   (C2.1 Matter is made of particles; C2.2 Evidence for particle motion;
    C2.3 Particle movement in solids, liquids and gases; C2.4 Temperature as
    average kinetic energy; C2.5 Temperature vs total thermal energy;
    C2.6 Measuring temperature)

   One idea in six experiments: everything is made of particles that never
   stop moving. Temperature tells how much movement energy each one has on
   average; thermal energy tells how much they all have together.
     particles   — a drop cut in half again and again: it ends.
     brownian    — specks that dance in water: four suspects, one test each.
     phases      — a balloon of argon in the cold: gas, liquid, ice and back.
     temperature — atoms from two ovens race down a tunnel.
     total       — a hot mug against a cool bowl: which melts more ice?
     thermometer — a glass tube with no numbers: the student makes the scale.
   The models come first (sources: docs/labs/6c-2/report.md), then the set-ups;
   drawing is GL3 with a3-g6c.js. Registration loads without a page.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
  const kit = () => window.KITMS;

  /* ============================================================
     THE MODELS — six groups, one for each set-up. SI units inside unless a name ends in a unit (Tc = °C, um = micrometre,
     g, mL). A seed gives one run. "est." marks an estimate; sources and checks are in docs/labs/6c-2/.
     ============================================================ */
  const G6C2 = (function () {
  const TAU = 2 * Math.PI, KB = 1.380649e-23, NA = 6.02214076e23, U = 1.66053907e-27, R = KB * NA, K0 = 273.15, ATM = 101325;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  /* Mulberry32, a small 32-bit generator; the seed is mixed first so that seeds 1, 2, 3 give unrelated runs */
  function rng(seed) { let s = Math.imul((seed >>> 0) + 1, 2654435761) >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function gauss(r) { const u = Math.max(1e-12, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); }
  function table(xs, ys, x) { const n = xs.length; if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1]; let i = 0; while (xs[i + 1] < x) i++; return ys[i] + (ys[i + 1] - ys[i]) * (x - xs[i]) / (xs[i + 1] - xs[i]); }

  /* water, used by set-ups 1, 2 and 5. Density: Kell-type fit (kg/m3, 0–100 °C). Viscosity: Kestin, Sokolov, Wakeham 1978 (Pa·s). */
  const rhoWater = Tc => 1000 * (1 - (Tc + 288.9414) / (508929.2 * (Tc + 68.12963)) * (Tc - 3.9863) * (Tc - 3.9863));
  const etaWater = Tc => { const d = 20 - Tc; return 1.002e-3 * Math.pow(10, d / (Tc + 96) * (1.2378 - 1.303e-3 * d + 3.06e-6 * d * d + 2.55e-8 * d * d * d)); };

  /* ============================================================
     1 · PARTICLES — cut 0.05 mL in half, keep one half, again and again
     Law: n cuts leave N / 2^n particles. Width = the diameter of a ball with the piece's volume (each piece
     is redrawn round). Simplified: the piece keeps its everyday density to the end.
     ============================================================ */
  const particles = (function () {
    const V0 = 0.05e-6, W0 = Math.cbrt(6 * V0 / Math.PI), T0 = 293.15;                   // 0.05 mL, a 4.57 mm ball, 20 °C
    /* n: particles per m3; d: how wide one particle is drawn (m) */
    const MAT = {
      water: { name: 'water', n: rhoWater(20) / 18.015e-3 * NA, d: 0.28e-9 },
      gold: { name: 'gold', n: 19283 / 196.967e-3 * NA, d: 0.2884e-9 },
      air: { name: 'air', n: ATM / (KB * T0), d: 0.37e-9 }
    };
    /* landmarks: typical sizes, m (each varies by a factor of about 2 in nature) */
    const MARKS = [
      { key: 'hair', name: 'a hair', w: 80e-6 }, { key: 'cell', name: 'a red blood cell', w: 7.7e-6 },
      { key: 'germ', name: 'a germ', w: 1e-6 }, { key: 'virus', name: 'a virus', w: 0.1e-6 }
    ];
    const count = mat => MAT[mat].n * V0;
    const lastCut = mat => Math.floor(Math.log2(count(mat)));                              // after this many cuts one particle is left
    const widthAt = n => W0 * Math.pow(2, -n / 3);                                         // m, the same for all three materials
    const cutsTo = w => 3 * Math.log2(W0 / w);
    const leftAt = (mat, n) => n >= lastCut(mat) ? 1 : Math.floor(count(mat) / Math.pow(2, n));       // an odd one out goes with the half thrown away
    const spacing = mat => Math.cbrt(1 / MAT[mat].n);                                      // centre to centre, on average, m
    const gapRatio = mat => spacing(mat) / MAT[mat].d;                                     // particle widths from one centre to the next
    const filled = mat => MAT[mat].n * Math.PI * Math.pow(MAT[mat].d, 3) / 6;              // share of the space that is particle
    /* one row for the panel and the readouts */
    const at = (mat, n) => { const k = Math.min(n, lastCut(mat)); return { cuts: k, width: widthAt(k), left: leftAt(mat, k), last: k >= lastCut(mat), zoom: W0 / widthAt(k) }; };
    return { V0, W0, MAT, MARKS, count, lastCut, widthAt, cutsTo, leftAt, spacing, gapRatio, filled, at };
  })();

  /* ============================================================
     2 · BROWNIAN — specks in water, moved by the water's own particles
     Law: Stokes–Einstein, D = kT / (3 pi eta d). In a time t the picture (2 directions) shows on average
     sqrt(pi D t), root-mean-square sqrt(4 D t). Simplified: specks are round, far from the glass and from
     each other. What the speck is made of is not in the law at all.
     ============================================================ */
  const brownian = (function () {
    /* rho is only used for sinking. est. for pollen specks and soot */
    const SLIDES = {
      pollen: { name: 'specks from inside pollen', rho: 1300 }, stone: { name: 'ground stone', rho: 2650 },
      soot: { name: 'soot', rho: 1800 }, germs: { name: 'live germs', rho: 1100, swims: true }
    };
    const D = (dUm, Tc) => KB * (Tc + K0) / (3 * Math.PI * etaWater(Tc) * dUm * 1e-6);     // m2/s
    const meanDist = (dUm, Tc, t) => Math.sqrt(Math.PI * D(dUm, Tc) * t) * 1e6;            // um, the plain average of many specks
    const rmsDist = (dUm, Tc, t) => Math.sqrt(4 * D(dUm, Tc) * t) * 1e6;                   // um, root-mean-square: 13 % more
    /* the table's knock: everything on the slide goes together, a dying swing (um at time t after it). est. size and time */
    const knockAt = t => t < 0 ? 0 : 12 * Math.exp(-t / 0.6) * Math.sin(TAU * 2.5 * t);
    /* Tracks of n specks, um: x, y across the picture and z in depth, one row per frame. o = { slide, d (um), Tc, n, frames,
       fps, seed, knock (s, or null), year, lamp }. The lamp has no place in the law. A sealed year has none either: `year`
       only asks for another stretch of the same dance (other random kicks, the same size). */
    function tracks(o) {
      const S = SLIDES[o.slide], h = 1 / (o.fps || 30), n = o.n || 40, F = o.frames || 300, r = rng((o.seed || 11) * 7919 + (o.year ? 104729 : 0) + 31 * Object.keys(SLIDES).indexOf(o.slide));
      const s = Math.sqrt(2 * D(o.d, o.Tc) * h) * 1e6, out = [];
      for (let b = 0; b < n; b++) {
        const tr = new Float64Array(3 * (F + 1)); let x = 0, y = 0, z = 0, run = 0, v = 0, ux = 0, uy = 0, uz = 0;
        for (let f = 1; f <= F; f++) {
          if (S.swims) {                                                                   // run about 1 s, tumble about 0.1 s, then a new direction
            run -= h; if (run <= -0.1) run = -Math.log(Math.max(1e-9, r())) * 0.9, v = Math.max(8, 27 + 5 * gauss(r)) * swimT(o.Tc), [ux, uy, uz] = aim(r);
            if (run > 0) { x += ux * v * h; y += uy * v * h; z += uz * v * h; }
          }
          x += gauss(r) * s; y += gauss(r) * s; z += gauss(r) * s;
          tr[3 * f] = x + (o.knock == null ? 0 : knockAt(f * h - o.knock)); tr[3 * f + 1] = y; tr[3 * f + 2] = z;
        }
        out.push(tr);
      }
      return out;
    }
    function aim(r) { const c = 2 * r() - 1, a = TAU * r(), q = Math.sqrt(1 - c * c); return [q * Math.cos(a), q * Math.sin(a), c]; }
    /* germs slow down in the cold and are killed by heat. est.: a straight line to nothing at 0 °C, none above 50 °C */
    const swimT = Tc => Tc > 50 ? 0 : clamp(Tc / 25, 0, 1.3);
    /* the plain average distance across the picture between frames f0 and f0 + lag; `every`: use all the separate stretches of that length */
    function meanOf(trs, lag, every) { let s = 0, n = 0; for (const t of trs) for (let f = 0; f + lag <= t.length / 3 - 1; f += lag) { s += Math.hypot(t[3 * (f + lag)] - t[3 * f], t[3 * (f + lag) + 1] - t[3 * f + 1]); n++; if (!every) break; } return { mean: s / n, n, err: s / n * 0.5227 / Math.sqrt(n) }; }
    /* Would you see it? The speck must move a tenth of its own width in the time you watch. Law: sqrt(pi D t) = share · d. → um */
    const tooBig = (Tc, t, share) => { const q = Math.PI * D(1, Tc) * t * 1e12 / ((share || 0.1) * (share || 0.1)); return Math.cbrt(q); };
    /* sinking (Stokes), um/s, and the height the kicks can lift a speck off the glass, um */
    const sink = (slide, dUm, Tc) => (SLIDES[slide].rho - rhoWater(Tc)) * 9.81 * Math.pow(dUm * 1e-6, 2) / (18 * etaWater(Tc)) * 1e6;
    const lift = (slide, dUm, Tc) => KB * (Tc + K0) / ((SLIDES[slide].rho - rhoWater(Tc)) * 9.81 * Math.PI * Math.pow(dUm * 1e-6, 3) / 6) * 1e6;
    /* With no more kicks a speck would coast this far (m) and this long (s): why the dance needs water particles at every moment */
    const coast = (dUm, Tc) => { const m = 1050 * Math.PI * Math.pow(dUm * 1e-6, 3) / 6, tau = m / (3 * Math.PI * etaWater(Tc) * dUm * 1e-6), v = Math.sqrt(3 * KB * (Tc + K0) / m); return { time: tau, dist: v * tau, speed: v }; };

    /* THE DIVE — one ball among round particles that really hit it. The ball moves only by the sum of those pushes.
       Model units: particle width 1, particle mass 1, kT = 1. o = { across: how many particles wide the ball is, seed } */
    function diveNew(o) {
      const w = (o && o.across) || 8, L = w + 6, rho = 0.6, Vb = Math.PI * w * w * w / 6, N = Math.round(rho * (L * L * L - Math.PI * Math.pow(w + 1, 3) / 6));
      const M = mdRaw({ N, box: [L, L, L], rc: Math.pow(2, 1 / 6), seed: (o && o.seed) || 3, T: 1, dt: 0.004, skin: 0.35, bath: 0.3, ball: { r: w / 2, m: rho * Vb * 1.2 } });
      M.across = w; for (let i = 0; i < 300; i++) mdStep(M); M.bath = 5; M.steps = 0; mdMark(M); return M;
    }
    /* n steps; `push` is the average push on the ball over them (kT per particle width) */
    function diveStep(M, n) { let a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { mdStep(M); a += M.ball.f[0]; b += M.ball.f[1]; c += M.ball.f[2]; } M.push = [a / n, b / n, c / n]; return M; }
    return { SLIDES, D, meanDist, rmsDist, knockAt, tracks, meanOf, tooBig, sink, lift, coast, swimT, diveNew, diveStep, etaWater };
  })();

  /* ============================================================
     THE ATOM BOX — molecular dynamics in three dimensions
     Law: Newton's second law for every atom, with the Lennard-Jones force between pairs, 4e[(s/r)^12 − (s/r)^6],
     cut at rc; velocity Verlet steps; box repeats at its sides. Units inside: s, e, atom mass (scales() gives SI).
     Simplified: the tail beyond rc is left out; a very gentle bath (mdBath) holds the temperature.
     ============================================================ */
  function mdRaw(o) {
    const N = o.N, r = rng(o.seed || 7), M = { N, L: o.box.slice(), rc: o.rc || 2.5, dt: o.dt || 0.005, skin: o.skin || 0.42, T: o.T, bath: o.bath || 0, t: 0, pe: 0, steps: 0, builds: 0,
      x: new Float64Array(3 * N), v: new Float64Array(3 * N), f: new Float64Array(3 * N), w: new Int32Array(3 * N), x0: new Float64Array(3 * N), lx: new Float64Array(3 * N), pairs: new Int32Array(N * 60 + 64), first: new Int32Array(N), last: new Int32Array(N), ball: null };
    const [A, B, C] = M.L, x = M.x;
    if (o.ball) M.ball = { r: o.ball.r, m: o.ball.m, x: [A / 2, B / 2, C / 2], v: [0, 0, 0], f: [0, 0, 0], d: [0, 0, 0] };
    if (o.sites) for (let i = 0; i < 3 * N; i++) x[i] = o.sites[i];
    else {                                                                                 // spread over a fine grid of free places, as far apart as the number allows
      const V = A * B * C; let a = Math.cbrt(V / N) * 1.05, S; do { S = []; const nx = Math.floor(A / a), ny = Math.floor(B / a), nz = Math.floor(C / a); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) { const p = [(i + 0.5) * A / nx, (j + 0.5) * B / ny, (k + 0.5) * C / nz]; if (!M.ball || Math.hypot(p[0] - A / 2, p[1] - B / 2, p[2] - C / 2) > M.ball.r + 0.52) S.push(p); } a *= 0.985; } while (S.length < N);
      for (let i = 0; i < N; i++) { const j = i + Math.floor(r() * (S.length - i)), q = S[j]; S[j] = S[i]; x[3 * i] = q[0]; x[3 * i + 1] = q[1]; x[3 * i + 2] = q[2]; }
    }
    for (let i = 0; i < 3 * N; i++) M.v[i] = gauss(r) * Math.sqrt(o.T);
    mdStill(M); mdScale(M, o.T); M.r = r; mdList(M); mdForce(M); mdMark(M); return M;
  }
  /* no drift of the whole box */
  function mdStill(M) { const p = [0, 0, 0]; for (let i = 0; i < 3 * M.N; i++) p[i % 3] += M.v[i]; for (let i = 0; i < 3 * M.N; i++) M.v[i] -= p[i % 3] / M.N; }
  const mdKE = M => { let s = 0; for (let i = 0; i < 3 * M.N; i++) s += M.v[i] * M.v[i]; const b = M.ball; return 0.5 * s + (b ? 0.5 * b.m * (b.v[0] * b.v[0] + b.v[1] * b.v[1] + b.v[2] * b.v[2]) : 0); };
  const mdT = M => 2 * mdKE(M) / (3 * M.N - 3 + (M.ball ? 3 : 0));
  const mdE = M => mdKE(M) + M.pe;
  function mdScale(M, T) { const k = Math.sqrt(T / Math.max(1e-9, mdT(M))); for (let i = 0; i < 3 * M.N; i++) M.v[i] *= k; if (M.ball) for (let a = 0; a < 3; a++) M.ball.v[a] *= k; }
  /* The list of pairs that can meet before the next listing. For atom i its partners are pairs[first[i] .. last[i]), times 3; each pair is listed once. */
  function mdList(M) {
    const N = M.N, x = M.x, [A, B, C] = M.L, R2 = (M.rc + M.skin) * (M.rc + M.skin), hA = A / 2, hB = B / 2, hC = C / 2; let P = M.pairs, n = 0;
    const cs = M.rc + M.skin, nx = Math.floor(A / cs), ny = Math.floor(B / cs), nz = Math.floor(C / cs), cells = nx > 3 && ny > 3 && nz > 3; let head, next;
    const wrap = (d, L, h) => d > h ? d - L : d < -h ? d + L : d;
    const cell = i => Math.min(nx - 1, Math.floor(x[3 * i] / A * nx)) + nx * (Math.min(ny - 1, Math.floor(x[3 * i + 1] / B * ny)) + ny * Math.min(nz - 1, Math.floor(x[3 * i + 2] / C * nz)));
    if (cells) { head = new Int32Array(nx * ny * nz).fill(-1); next = new Int32Array(N); for (let i = 0; i < N; i++) { const c = cell(i); next[i] = head[c]; head[c] = i; } }
    for (let i = 0; i < N; i++) {
      const X = x[3 * i], Y = x[3 * i + 1], Z = x[3 * i + 2]; M.first[i] = n;
      if (n + N > P.length) { const Q = new Int32Array(P.length * 2 + N); Q.set(P); P = M.pairs = Q; }
      if (cells) {
        const c = cell(i), ci = c % nx, cj = Math.floor(c / nx) % ny, ck = Math.floor(c / (nx * ny));
        for (let dk = -1; dk < 2; dk++) for (let dj = -1; dj < 2; dj++) for (let di = -1; di < 2; di++) for (let j = head[(ci + di + nx) % nx + nx * ((cj + dj + ny) % ny + ny * ((ck + dk + nz) % nz))]; j >= 0; j = next[j]) { if (j <= i) continue; const a = wrap(X - x[3 * j], A, hA), b = wrap(Y - x[3 * j + 1], B, hB), e = wrap(Z - x[3 * j + 2], C, hC); if (a * a + b * b + e * e < R2) P[n++] = 3 * j; }
      } else for (let q = 3 * i + 3; q < 3 * N; q += 3) {
        let c = Z - x[q + 2]; if (c > hC) c -= C; else if (c < -hC) c += C; c = c * c; if (c >= R2) continue; let a = X - x[q]; if (a > hA) a -= A; else if (a < -hA) a += A; c += a * a; if (c >= R2) continue;
        let b = Y - x[q + 1]; if (b > hB) b -= B; else if (b < -hB) b += B; if (c + b * b < R2) P[n++] = q;
      }
      M.last[i] = n;
    }
    M.lx.set(x); M.builds++;
  }
  function mdForce(M) {
    const N = M.N, x = M.x, f = M.f, P = M.pairs, F0 = M.first, F1 = M.last, [A, B, C] = M.L, hA = A / 2, hB = B / 2, hC = C / 2, r2c = M.rc * M.rc, i6c = 1 / (r2c * r2c * r2c), sh = 4 * i6c * (i6c - 1); let pe = 0;
    f.fill(0);
    for (let i = 0, o = 0; i < N; i++, o += 3) {
      const X = x[o], Y = x[o + 1], Z = x[o + 2], e = F1[i]; let fa = 0, fb = 0, fc = 0;
      for (let k = F0[i]; k < e; k++) {
        const j = P[k]; let a = X - x[j], b = Y - x[j + 1], c = Z - x[j + 2];
        if (a > hA) a -= A; else if (a < -hA) a += A; if (b > hB) b -= B; else if (b < -hB) b += B; if (c > hC) c -= C; else if (c < -hC) c += C;
        const r2 = a * a + b * b + c * c; if (r2 >= r2c) continue;
        const i2 = 1 / r2, i6 = i2 * i2 * i2, g = 24 * i6 * (2 * i6 - 1) * i2, ga = g * a, gb = g * b, gc = g * c; pe += 4 * i6 * (i6 - 1) - sh;
        fa += ga; fb += gb; fc += gc; f[j] -= ga; f[j + 1] -= gb; f[j + 2] -= gc;
      }
      f[o] += fa; f[o + 1] += fb; f[o + 2] += fc;
    }
    const Q = M.ball; M.hits = 0;
    if (Q) {                                                                               // a hard round ball: the same steep push, measured from its skin
      const fb = Q.f; fb[0] = fb[1] = fb[2] = 0; const rm = Q.r - 0.5, rc = Math.pow(2, 1 / 6), R2 = (rm + rc) * (rm + rc);
      for (let i = 0; i < 3 * N; i += 3) { let a = x[i] - Q.x[0], b = x[i + 1] - Q.x[1], c = x[i + 2] - Q.x[2]; a -= A * Math.round(a / A); b -= B * Math.round(b / B); c -= C * Math.round(c / C); const r2 = a * a + b * b + c * c; if (r2 >= R2) continue; const d = Math.sqrt(r2), s = Math.max(0.75, d - rm), i6 = Math.pow(s, -6), g = 24 * i6 * (2 * i6 - 1) / s / d; pe += 4 * i6 * (i6 - 1) + 1; M.hits++; f[i] += g * a; f[i + 1] += g * b; f[i + 2] += g * c; fb[0] -= g * a; fb[1] -= g * b; fb[2] -= g * c; }
    }
    M.pe = pe;
  }
  /* one step of velocity Verlet. M.bath > 0: the speeds are eased towards M.T in about `bath` time units */
  function mdStep(M) {
    const n = 3 * M.N, x = M.x, v = M.v, f = M.f, w = M.w, lx = M.lx, L = M.L, h = M.dt, hh = h / 2, Q = M.ball, lim = M.skin * M.skin / 4; let far = 0;
    for (let i = 0; i < n; i += 3) {
      const a = v[i] += hh * f[i], b = v[i + 1] += hh * f[i + 1], c = v[i + 2] += hh * f[i + 2], p = x[i] += h * a, q = x[i + 1] += h * b, s = x[i + 2] += h * c;
      const d = p - lx[i], e = q - lx[i + 1], g = s - lx[i + 2], d2 = d * d + e * e + g * g; if (d2 > far) far = d2;
    }
    if (Q) for (let a = 0; a < 3; a++) { Q.v[a] += 0.5 * h * Q.f[a] / Q.m; const d = h * Q.v[a]; Q.x[a] += d; Q.d[a] += d; if (Q.x[a] >= L[a]) Q.x[a] -= L[a]; else if (Q.x[a] < 0) Q.x[a] += L[a]; }
    if (far > lim) { for (let i = 0; i < n; i++) { const l = L[i % 3]; if (x[i] >= l) { x[i] -= l; w[i]++; } else if (x[i] < 0) { x[i] += l; w[i]--; } } mdList(M); }   // sides are crossed only here, so the list stays true
    mdForce(M);
    for (let i = 0; i < n; i++) v[i] += 0.5 * h * f[i];
    if (Q) for (let a = 0; a < 3; a++) Q.v[a] += 0.5 * h * Q.f[a] / Q.m;
    if (M.bath > 0) { const k = Math.sqrt(1 + h / M.bath * (M.T / Math.max(1e-9, mdT(M)) - 1)); for (let i = 0; i < n; i++) v[i] *= k; }
    M.t += h; M.steps++;
  }
  /* start measuring from here */
  function mdMark(M) { for (let i = 0; i < 3 * M.N; i++) M.x0[i] = M.x[i] + M.w[i] * M.L[i % 3]; M.t0 = M.t; if (M.ball) M.ball.d = [0, 0, 0]; }
  /* where atom i really is, counting the box sides it has crossed since the start */
  const mdAt = (M, i) => [M.x[3 * i] + M.w[3 * i] * M.L[0], M.x[3 * i + 1] + M.w[3 * i + 1] * M.L[1], M.x[3 * i + 2] + M.w[3 * i + 2] * M.L[2]];

  /* ============================================================
     3 · PHASES — a balloon in the cold, and the atoms in it
     ============================================================ */
  const phases = (function () {
    /* the force model: argon s = 0.3405 nm, e/k = 119.8 K; helium 0.2556 nm, 10.2 K */
    const LJ = { ar: { name: 'argon', s: 0.3405e-9, eK: 119.8, m: 39.948 }, he: { name: 'helium', s: 0.2556e-9, eK: 10.2, m: 4.0026 } };
    /* what the bench needs. J/(mol K), J/mol, K. cpS is est.; Lb, cpL, cpG from the NIST tables, the rest Wikipedia */
    const AR = { M: 39.948e-3, melt: 83.81, boil: 87.30, Lm: 1180, Lb: 6437, cpS: 32, cpL: 44.6, cpG: 21.0 };
    const HE = { M: 4.0026e-3, cpG: 20.79 };
    const LN2 = 77.35, ROOM = 293.15;
    const rhoSolid = T => 1000 * (1.74974 + 4.349e-4 * T - 2.338e-5 * T * T);              // kg/m3, X-ray fit 60–83 K
    const rhoLiquid = T => table([83.81, 84.77, 85.66, 86.48, 87.30], [1416.8, 1410.9, 1405.5, 1400.4, 1395.4], T);
    const rhoGas = (gas, T) => ATM * (gas === 'ar' ? AR.M : HE.M) / (R * T);               // ideal gas at 1 atmosphere
    const stateAt = T => T < AR.melt ? 'solid' : T < AR.boil ? 'liquid' : 'gas';
    const vrms = (gas, T) => Math.sqrt(3 * KB * T / (LJ[gas].m * U));

    /* The window: 7 × 7 × 4 crystal cells of argon at −196 °C, 3.81 × 3.81 × 2.18 nm. All three states are looked at through it. */
    const aSolid = T => Math.cbrt(4 * AR.M / (NA * rhoSolid(T)));
    const CELLS = [7, 7, 4], WIN = CELLS.map(n => n * aSolid(LN2));
    const winV = WIN[0] * WIN[1] * WIN[2];
    /* how many atoms the window should hold on average */
    const expected = (state, T, gas) => winV * NA * (state === 'solid' ? rhoSolid(T) / AR.M : state === 'liquid' ? rhoLiquid(T) / AR.M : rhoGas(gas || 'ar', T) / (gas === 'he' ? HE.M : AR.M));
    function scales(gas) { const g = LJ[gas], m = g.m * U, t = g.s * Math.sqrt(m / (g.eK * KB)); return { L: g.s, t, v: g.s / t, T: g.eK }; }
    /* A box ready to be settled. o = { state, T (K), gas, seed }. Solid: a perfect crystal at the measured density. Liquid: the
       measured density, first shaken far too hot, so that no trace of the crystal is left, then cooled. Gas: 64 atoms at one
       atmosphere in a box of their own, about 14 nm wide when warm; the window is a hole cut in the middle of it. */
    function boxNew(o) {
      const gas = o.gas || 'ar', S = scales(gas), T = o.T, Ts = T / S.T; let M;
      if (o.state === 'gas') { const n = rhoGas(gas, T) / (LJ[gas].m * U), L = Math.cbrt(64 / n) / S.L; M = mdRaw({ N: 64, box: [L, L, L], T: Ts, seed: o.seed || 5, bath: 20, dt: 0.005 }); M.need = 200; }
      else {
        const a = (o.state === 'solid' ? aSolid(T) : aSolid(LN2)) / S.L, [nx, ny, nz] = CELLS, s = [], r = rng((o.seed || 5) + 40);
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) for (const q of [[0.25, 0.25, 0.25], [0.75, 0.75, 0.25], [0.75, 0.25, 0.75], [0.25, 0.75, 0.75]]) s.push([(i + q[0]) * a, (j + q[1]) * a, (k + q[2]) * a]);
        const N = o.state === 'solid' ? s.length : Math.round(expected('liquid', T)); while (s.length > N) s.splice(Math.floor(r() * s.length), 1);
        M = mdRaw({ N, box: [nx * a, ny * a, nz * a], sites: s.flat(), T: o.state === 'solid' ? 2 * Ts : 2.2, seed: o.seed || 5, bath: 0.4, dt: 0.005 }); M.need = o.state === 'solid' ? 600 : 1800;
      }
      M.state = o.state; M.gas = gas; M.TK = T; M.S = S; M.Ts = Ts; M.ready = false; settleBath(M); return M;
    }
    function settleBath(M) {
      if (M.state === 'liquid') { const hot = M.steps < 700; M.T = hot ? 2.2 : M.Ts; M.bath = M.steps < M.need ? 0.4 : 5; } else { M.T = M.Ts; M.bath = M.state === 'gas' ? 20 : M.steps < M.need ? 0.4 : 5; }
      if (!M.ready && M.steps >= M.need) { mdMark(M); M.ready = true; }
    }
    /* Advance by up to n steps, or until ms milliseconds are used (give a clock, e.g. performance.now): call it in small slices. */
    function boxRun(M, n, ms, clock) { const t0 = clock ? clock() : 0; let i = 0; for (; i < n; i++) { settleBath(M); mdStep(M); if (clock && clock() - t0 >= ms) { i++; break; } } settleBath(M); return i; }
    const progress = M => clamp(M.steps / M.need, 0, 1);
    /* --- what tells the three states apart --- */
    /* neighbours: atoms within 0.464 nm (half-way between the first and second shell of the crystal), averaged; and the average distance to the nearest one, nm */
    function crowd(M) {
      const N = M.N, x = M.x, L = M.L, R1 = Math.pow(0.464e-9 / M.S.L, 2); let n = 0, near = 0;
      for (let i = 0; i < N; i++) { let m = 1e9; for (let j = 0; j < N; j++) if (j !== i) { let s = 0; for (let a = 0; a < 3; a++) { let d = x[3 * i + a] - x[3 * j + a]; d -= L[a] * Math.round(d / L[a]); s += d * d; } if (s < R1) n++; if (s < m) m = s; } near += Math.sqrt(m); }
      return { neighbours: n / N, nearest: near / N * M.S.L * 1e9 };
    }
    /* how far the atoms are, on average (rms), from where they were when the box was ready or last marked, nm, and how long ago, ps */
    function strayed(M) { let s = 0; for (let i = 0; i < M.N; i++) { const p = mdAt(M, i); for (let a = 0; a < 3; a++) { const d = p[a] - M.x0[3 * i + a]; s += d * d; } } return { nm: Math.sqrt(s / M.N) * M.S.L * 1e9, ps: (M.t - M.t0) * M.S.t * 1e12 }; }
    /* rows or a jumble? In rows every neighbour has another one straight across. 0 = perfect rows, near 0.1 a shaking crystal, 0.3 and more a jumble */
    function jumble(M) {
      const N = M.N, x = M.x, L = M.L; let tot = 0; if (N < 100) return 1;
      for (let i = 0; i < N; i++) {
        const q = []; for (let j = 0; j < N; j++) if (j !== i) { const d = [0, 0, 0]; let s = 0; for (let a = 0; a < 3; a++) { d[a] = x[3 * j + a] - x[3 * i + a]; d[a] -= L[a] * Math.round(d[a] / L[a]); s += d[a] * d[a]; } if (s < 5) q.push([s, d]); }
        q.sort((a, b) => a[0] - b[0]); q.length = Math.min(12, q.length); let c = 0, w = 0;
        for (const p of q) { w += p[0]; let m = 1e9; for (const g of q) { const e = (p[1][0] + g[1][0]) ** 2 + (p[1][1] + g[1][1]) ** 2 + (p[1][2] + g[1][2]) ** 2; if (e < m) m = e; } c += m; }
        tot += c / w;
      }
      return tot / N;
    }
    const tempK = M => mdT(M) * M.S.T, speed = M => Math.sqrt(3 * mdT(M)) * M.S.v;          // rms speed, m/s
    /* positions in the window, nm from its corner: every atom of a liquid or solid box, the few of a gas that happen to be inside */
    function inWindow(M) {
      const out = [], k = M.S.L * 1e9, W = WIN.map(w => w * 1e9), off = M.state === 'gas' ? M.L.map((l, a) => (l * k - W[a]) / 2) : [0, 0, 0];
      for (let i = 0; i < M.N; i++) { const p = [0, 1, 2].map(a => { const l = M.L[a]; let q = M.x[3 * i + a]; q -= l * Math.floor(q / l); return q * k - off[a]; }); if (M.state !== 'gas' || p.every((q, a) => q >= 0 && q < W[a])) out.push({ i, p }); }
      return out;
    }

    /* --- the bench: one lump of gas in a balloon and tube, at one temperature, at one atmosphere --- 
       Law: heat in = U·A·(cold − lump) per second; the lump's energy fixes its temperature, and while it condenses or freezes the
       temperature stands still. Volume: gas n R T / P, liquid and solid from their densities. Simplified: no pressure from the
       rubber, the whole lump at one temperature, the cold taken where the tip of the tube is. */
    const FLASK = { depth: 0.20, scale: 0.05 };                                            // est.: room air at the lip, 20 cm above the liquid
    /* the mist: cold gas streams slowly up while warmth leaks down; the steady answer is an exponential. T in K at height h (m) */
    const mistT = h => h <= 0 ? LN2 : h >= FLASK.depth ? ROOM : LN2 + (ROOM - LN2) * Math.expm1(h / FLASK.scale) / Math.expm1(FLASK.depth / FLASK.scale);
    const heightFor = T => FLASK.scale * Math.log1p((T - LN2) / (ROOM - LN2) * Math.expm1(FLASK.depth / FLASK.scale));
    const HX = { mist: 8, liquid: 150, wetOver: 0.04, tube: 75e-4, skin: 8 };              // est.: W/m2K in mist and in liquid; m of depth to be fully under; m2; J/K of rubber and glass
    /* energy ladder in J for n moles plus rubber and glass: solid | melting | liquid | boiling | gas; zero where solid begins to melt */
    function ladder(n, gas) { if (gas === 'he') return null; const c = HX.skin, l1 = n * AR.Lm, l2 = l1 + (n * AR.cpL + c) * (AR.boil - AR.melt), l3 = l2 + n * AR.Lb; return { l1, l2, l3, cs: n * AR.cpS + c, cl: n * AR.cpL + c, cg: n * AR.cpG + c }; }
    function readH(H, n, gas) {
      if (gas === 'he') return { T: H / (n * HE.cpG + HX.skin), s: 0, l: 0, g: 1 };
      const q = ladder(n, gas);
      if (H <= 0) return { T: AR.melt + H / q.cs, s: 1, l: 0, g: 0 };
      if (H < q.l1) return { T: AR.melt, s: 1 - H / q.l1, l: H / q.l1, g: 0 };
      if (H <= q.l2) return { T: AR.melt + (H - q.l1) / q.cl, s: 0, l: 1, g: 0 };
      if (H < q.l3) { const g = (H - q.l2) / (q.l3 - q.l2); return { T: AR.boil, s: 0, l: 1 - g, g }; }
      return { T: AR.boil + (H - q.l3) / q.cg, s: 0, l: 0, g: 1 };
    }
    const Hof = (T, n, gas) => { if (gas === 'he') return T * (n * HE.cpG + HX.skin); const q = ladder(n, gas); return T < AR.melt ? (T - AR.melt) * q.cs : T < AR.boil ? q.l1 + (T - AR.melt) * q.cl : q.l3 + (T - AR.boil) * q.cg; };
    function volumes(st, n, gas) { const m = n * (gas === 'he' ? HE.M : AR.M), g = n * st.g * R * st.T / ATM, l = st.l ? m * st.l / rhoLiquid(st.T) : 0, s = st.s ? m * st.s / rhoSolid(Math.min(st.T, 83.81)) : 0; return { gas: g, liquid: l, solid: s, all: g + l + s }; }
    /* a new balloon: 1 litre at 20 °C */
    function balloonNew(gas, V) { const n = ATM * (V || 1e-3) / (R * ROOM); const B = { gas: gas || 'ar', n, H: Hof(ROOM, n, gas || 'ar'), t: 0, heat: 0, h: 0.25 }; B.H0 = B.H; return balloonRead(B); }
    function balloonRead(B) { const st = readH(B.H, B.n, B.gas); B.T = st.T; B.s = st.s; B.l = st.l; B.g = st.g; B.V = volumes(st, B.n, B.gas); B.mass = B.n * (B.gas === 'he' ? HE.M : AR.M); return B; }
    /* advance dt seconds with the tip of the tube h metres above the liquid nitrogen (below 0: under it) */
    function balloonStep(B, h, dt) {
      B.h = h; const wet = clamp(-h / HX.wetOver, 0, 1), k = Math.max(1, Math.ceil(dt / 0.05)), d = dt / k;
      for (let i = 0; i < k; i++) { const area = HX.tube + 4.836 * Math.pow(B.V.gas, 2 / 3), q = area * (wet * HX.liquid * (LN2 - B.T) + (1 - wet) * HX.mist * (mistT(h) - B.T)); B.H += q * d; B.heat += q * d; B.t += d; balloonRead(B); }
      return B;
    }
    return { LJ, AR, HE, LN2, ROOM, rhoSolid, rhoLiquid, rhoGas, stateAt, vrms, CELLS, WIN, winV, expected, scales, boxNew, boxRun, progress, crowd, strayed, jumble, tempK, speed, inWindow, mark: mdMark, at: mdAt, energy: mdE, step: mdStep,
      FLASK, HX, mistT, heightFor, readH, Hof, balloonNew, balloonStep };
  })();

  /* ============================================================
     4 · TEMPERATURE — an atom race
     Law: in a gas at temperature T each of the three parts of an atom's velocity is a random number with spread sqrt(kT/m)
     (Maxwell–Boltzmann). Average movement energy = 3/2 kT, whatever the gas. Simplified: each atom keeps its own speed
     and is turned to face straight down the empty tunnel; atoms do not meet; gravity (0.03 mm in the race) is left out.
     ============================================================ */
  const temperature = (function () {
    const GAS = { he: { name: 'helium', m: 4.0026, min: -150 }, ne: { name: 'neon', m: 20.180, min: -150 }, ar: { name: 'argon', m: 39.948, min: -150 }, xe: { name: 'xenon', m: 131.29, min: -100 } };
    const TUNNEL = 1, T20 = 293.15, SLOW = 4000;
    const mean = (gas, Tc) => Math.sqrt(8 * KB * (Tc + K0) / (Math.PI * GAS[gas].m * U));
    const rms = (gas, Tc) => Math.sqrt(3 * KB * (Tc + K0) / (GAS[gas].m * U));
    const energy = Tc => 1.5 * KB * (Tc + K0);                                             // J per atom
    const number = Tc => (Tc + K0) / T20;                                                  // the same, with 1.00 at 20 °C
    /* n atoms leave the oven: speeds in m/s, in the order they were drawn. Give every pull of the lever a new seed: with the same
       seed another temperature or gas only stretches the same heap */
    function speeds(gas, Tc, n, seed) { const r = rng(seed || 1), s = Math.sqrt(KB * (Tc + K0) / (GAS[gas].m * U)), v = new Float64Array(n); for (let i = 0; i < n; i++) v[i] = Math.hypot(gauss(r), gauss(r), gauss(r)) * s; return v; }
    const times = v => Array.from(v, q => TUNNEL / q);                                     // s
    const share = (gas, Tc, v) => { const a = v / Math.sqrt(2 * KB * (Tc + K0) / (GAS[gas].m * U)); return erf(a) - 2 / Math.sqrt(Math.PI) * a * Math.exp(-a * a); };   // of atoms slower than v
    function erf(x) { let s = x, t = x; for (let n = 1; n < 200; n++) { t *= -x * x / n; const d = t / (2 * n + 1); s += d; if (Math.abs(d) < 1e-15) break; } return x > 5 ? 1 : 2 / Math.sqrt(Math.PI) * s; }
    /* the chance that a random atom of A beats a random atom of B. Exact: the ratio of their (v²/spread²) follows Fisher's F(3,3) */
    function beats(gasA, TA, gasB, TB) { const q = (TB + K0) / GAS[gasB].m * GAS[gasA].m / (TA + K0), th = Math.atan(Math.sqrt(q)); return 1 - (2 / Math.PI) * (th - Math.sin(4 * th) / 4); }
    /* the average movement energy of a run, as a number with 1.00 at 20 °C, and its likely error */
    function runNumber(gas, v) { let s = 0; for (const q of v) s += q * q; const k = 0.5 * GAS[gas].m * U * s / v.length / energy(20); return { value: k, err: k * Math.sqrt(2 / 3 / v.length) }; }
    /* the ruler: a straight line through the points { Tc, value }; where does it meet zero (°C)? */
    function ruler(pts) { const n = pts.length, mx = pts.reduce((a, p) => a + p.Tc, 0) / n, my = pts.reduce((a, p) => a + p.value, 0) / n; let sxy = 0, sxx = 0; for (const p of pts) { sxy += (p.Tc - mx) * (p.value - my); sxx += (p.Tc - mx) ** 2; } const slope = sxy / sxx; return { slope, zero: mx - my / slope }; }
    /* the right answer to the prediction, from the settings. A is lane A, B is lane B */
    function answer(A, B) { const p = beats(A.gas, A.Tc, B.gas, B.Tc); return Math.abs(p - 0.5) < 0.02 ? 'same' : p > 0.5 ? 'mostly A' : 'mostly B'; }
    return { GAS, TUNNEL, SLOW, mean, rms, energy, number, speeds, times, share, beats, runNumber, ruler, answer };
  })();

  /* ============================================================
     5 · TOTAL — two ice penguins
     Law: the water gives up m c (T − 0 °C) before it is ice-cold; every 334 J melts 1 g. How fast: free convection on an upright
     surface (Churchill and Chu), driven by water's own density change, together with a slow stirring of 0.1 m/s, weakened by the
     melting itself, ln(1 + S)/S. Simplified: water stirred to one temperature, ice at 0 °C from the start, no loss to the room or the vessel, amounts measured cold (1 mL = 1 g).
     The final amounts follow from the energy account alone; the minutes are est., good to perhaps a third.
     ============================================================ */
  const total = (function () {
    const C = 4186, LF = 334000, RHOI = 917, ICE = 0.300, TALL = 0.11;
    const A0 = (() => { const S = ICE / RHOI / TALL; return 2 * Math.sqrt(Math.PI * S) * TALL + 2 * S; })();     // m2: the skin of a plain post of the same height and mass, 0.027
    const VESSEL = { mug: { area: 64e-4 }, bowl: { area: 230e-4 } };                       // m2 of water surface: 9 cm and 17 cm across inside (a deep bowl)
    const STIR = 0.10;                                                                     // m/s: a slow paddle in each vessel, the same in both
    const could = (V, Tc) => V * C * Math.max(0, Tc) / LF;                                 // kg of ice the water could melt; V in litres
    const enough = Tc => ICE * LF / (C * Tc);                                              // litres that just melt all of it
    /* W/m2K between water at T and ice of height L */
    function hMelt(T, L) {
      if (T <= 0.01) return 100; const Tf = T / 2, nu = etaWater(Tf) / rhoWater(Tf), k = 0.561 + 0.0019 * Tf - 7e-6 * Tf * Tf, al = k / (rhoWater(Tf) * 4190), Pr = nu / al;
      const dr = ((T > 3.98 ? 999.97 : rhoWater(T)) - Math.min(rhoWater(T), rhoWater(0))) / 1000, Ra = 9.81 * dr * L * L * L / (nu * al);
      const Nu = Math.pow(0.825 + 0.387 * Math.pow(Ra, 1 / 6) / Math.pow(1 + Math.pow(0.492 / Pr, 9 / 16), 8 / 27), 2), S = C * T / LF;
      const Re = STIR * L / nu, Nf = 0.664 * Math.sqrt(Re) * Math.cbrt(Pr);                 // stirred water sliding along the ice (flat plate)
      return Math.cbrt(Nu ** 3 + Nf ** 3) * k / L * Math.log1p(S) / S;
    }
    /* o = { V (litres), Tc, vessel, UA (W/K to a 20 °C room, 0 unless asked) } → rows { t, ice, T } every dt0 seconds until the end */
    function run(o) {
      const area = VESSEL[o.vessel].area, UA = o.UA || 0, rows = [], every = o.every || 5; let mw = o.V, T = o.Tc, ice = ICE, t = 0, room = 0; const E0 = mw * C * T, end = Math.max(0, ICE - could(o.V, o.Tc)), dt = 0.25;
      let done = null, first = null;
      for (let i = 0; i <= 4 * 7200; i++) {
        if (i % (4 * every) === 0) rows.push({ t, ice, T }); if (Math.abs(t - 60) < 1e-9) first = ice;
        if (done == null && (ice <= 0 || (!UA && ice - end < 0.001))) { done = t; }
        if (done != null && t >= done + 2 * every && t >= 60) break;
        const f = ice > 0 ? Math.cbrt(ice / ICE) : 0, tall = TALL * f, foot = f ? ice / RHOI / tall : 0, deep = Math.min((mw / 1000) / (area - foot), (mw / 1000 + ice / RHOI) / area), wet = tall ? Math.min(0.917, deep / tall) : 0;
        let q = ice > 0 ? hMelt(T, Math.max(0.01, tall * wet)) * A0 * f * f * wet * Math.max(0, T) : 0, m = Math.min(ice, q * dt / LF); q = m * LF; const loss = UA * (T - 20) * dt;
        T = (mw * C * T - q - loss) / ((mw + m) * C); mw += m; ice -= m; room += loss; t += dt;
      }
      return { rows, done, end, at60: first, Tend: rows[rows.length - 1].T, melted: ICE - ice, account: { start: E0, water: mw * C * T, melting: (ICE - ice) * LF, room } };
    }
    /* the end state without running: grams left and the water's last temperature */
    function final(V, Tc) { const m = Math.min(ICE, could(V, Tc)); return { left: ICE - m, T: (V * C * Tc - m * LF) / ((V + m) * C) }; }
    /* the right answer, for every setting. Less than 5 g apart counts as the same (a kitchen balance and drops of water) */
    function answer(mug, bowl) { const a = final(mug.V, mug.Tc).left, b = final(bowl.V, bowl.Tc).left; if (a > ICE - 0.005 && b > ICE - 0.005) return 'neither'; if (Math.abs(a - b) < 0.005) return a < 1e-9 && b < 1e-9 ? 'both gone' : 'same'; return a < b ? 'mug' : 'bowl'; }
    /* where the answer flips: the bowl temperature at which the bowl does exactly the mug's job (°C) */
    const flipT = (mug, Vbowl) => Math.min(mug.V * mug.Tc, ICE * LF / C) / Vbowl;
    /* when does the slower one overtake? the time the two ice lines cross, s (null: they never do) */
    function crossing(a, b) {
      const m = Math.max(a.rows.length, b.rows.length), g = (Q, i) => Q.rows[Math.min(i, Q.rows.length - 1)].ice; let s = 0;
      for (let i = 1; i < m; i++) { const d = g(a, i) - g(b, i), q = Math.abs(d) < 5e-4 ? 0 : Math.sign(d); if (q && s && q !== s) return (a.rows[i] || b.rows[i]).t; if (q) s = q; }
      return null;
    }
    return { C, LF, ICE, TALL, RHOI, A0, VESSEL, STIR, could, enough, hMelt, run, final, answer, flipT, crossing };
  })();

  /* ============================================================
     6 · THERMOMETER — a bulb of kerosene on a fine tube
     Law: the liquid needs V·b·(T − T0) more room and can only find it up the tube: rise = V (b − g) (T − T0) / tube area (g: the glass
     bulb grows a little too). It shows its own temperature, which nears the drink's in a time tau; the heat it takes cools the drink.
     Simplified: b is the same at all temperatures (so the scale is even), the tube's own liquid is at the bulb's temperature.
     ============================================================ */
  const thermometer = (function () {
    const LIQ = { kerosene: { b: 0.00099, rho: 800, c: 2010, k: 0.145 } }, GLASS = { g: 1e-5, rhoc: 1.8e6 };        // 1/K; kg/m3; J/kgK; W/mK; borosilicate glass: 1/K, J/m3K
    const BULBS = [0.1, 0.3, 1.0], TUBES = [0.5, 0.7, 1.0], TUBE_LEN = 0.200, ICE_AT = 0.015, LIP = 0.003;              // mL; mm; m of tube above the bulb; where the red stands at 0 °C; last 3 mm
    const area = dmm => Math.PI * (dmm * 1e-3) ** 2 / 4;
    const rise = (VmL, dmm) => VmL * 1e-6 * (LIQ.kerosene.b - GLASS.g) / area(dmm);         // m per °C
    const heightAt = (VmL, dmm, Tc) => ICE_AT + rise(VmL, dmm) * Tc;                       // m above the bulb; may be more than the tube: see fits()
    /* what the eye makes of it: 'over' (runs out of the top before 100 °C), 'flat' (under 0.3 mm a degree), or 'good' */
    const fits = (VmL, dmm) => heightAt(VmL, dmm, 100) > TUBE_LEN - LIP ? 'over' : rise(VmL, dmm) < 0.3e-3 ? 'flat' : 'good';
    const overAt = (VmL, dmm) => (TUBE_LEN - ICE_AT) / rise(VmL, dmm);                     // °C at which the red reaches the open top
    /* the bulb: a round-ended rod three times as long as wide, glass 0.5 mm thick, with 1 cm of stem in the drink (est. shape) */
    function bulb(VmL) {
      const L = LIQ.kerosene, D = Math.cbrt(4 * VmL * 1e-6 / (3 * Math.PI)), skin = 3 * Math.PI * D * D + Math.PI * D * D / 4;
      const heat = VmL * 1e-6 * L.rho * L.c + (skin * 0.5e-3 + 0.19e-6) * GLASS.rhoc;      // J per °C: liquid, glass, stem
      const inside = D * D / 4 / (5.78 * L.k / (L.rho * L.c)), outside = heat / (1500 * skin);       // s: warmth soaking in to the middle of a rod; through still drink, 1500 W/m2K (est.)
      return { D, skin, heat, tau: inside + outside };
    }
    /* Marking: the student taps 0 in melting ice and 100 in boiling water; a reading is read off between the marks */
    const reading = (h, h0, h100) => 100 * (h - h0) / (h100 - h0);
    /* Dip it. o = { V (mL bulb), drink (mL), Tc (drink), T0 (thermometer before, °C), UA (W/K, drink to a 20 °C room), tEnd } → rows { t, red, drink } */
    function dip(o) {
      const B = bulb(o.V), Cd = o.drink * 4.186, UA = o.UA == null ? drinkUA(o.drink) : o.UA, G = B.heat / B.tau, dt = 0.05, tEnd = o.tEnd || 180, T0 = o.T0 == null ? 20 : o.T0, rows = []; let Td = o.Tc, Tb = T0, room = 0, still = null;
      const n = Math.round(tEnd / dt); for (let i = 0; i <= n; i++) { if (i % 10 === 0) rows.push({ t: i * dt, red: Tb, drink: Td }); if (still == null && Math.abs(Tb - Td) < 0.5) still = i * dt; const q = G * (Td - Tb), l = UA * (Td - 20); Td -= (q + l) * dt / Cd; Tb += q * dt / B.heat; room += l * dt; }
      return { rows, still, meet: (Cd * o.Tc + B.heat * T0) / (Cd + B.heat), cools: (Cd * o.Tc - Cd * (Cd * o.Tc + B.heat * T0) / (Cd + B.heat)) / Cd, tau: B.tau, account: { gave: Cd * (o.Tc - Td), took: B.heat * (Tb - T0), room } };
    }
    const drinkUA = mL => 0.30 * Math.pow(mL / 250, 2 / 3);                                // est.: a covered cup; a 250 mL mug at 70 °C loses about 0.9 °C a minute
    /* in the window: how many of 1,000 particles still fit in the same piece of space at Tc */
    const stillFit = Tc => 1000 / (1 + LIQ.kerosene.b * Tc);
    return { LIQ, GLASS, BULBS, TUBES, TUBE_LEN, ICE_AT, area, rise, heightAt, fits, overAt, bulb, reading, dip, drinkUA, stillFit };
  })();

  return { KB, NA, U, R, K0, rng, gauss, rhoWater, etaWater, particles, brownian, phases, temperature, total, thermometer, md: { raw: mdRaw, step: mdStep, KE: mdKE, T: mdT, E: mdE } };
})();

