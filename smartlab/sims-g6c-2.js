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
    mat: 'water', pv: 'cut',
    slide: 'stone', size: 1, Tw: 20, lamp: 100, year: false, sv: 'scope',
    gas: 'ar', h: 0.21, look: 'tube',
    gA: 'ar', gB: 'ar', TB: 300, tv: 'race',
    mV: 0.2, mT: 95, bV: 2, bT: 20,
    bulb: 0.3, tube: 0.5, bath: 'air', lens: 'bench'
  };
  function preset(o) { return Object.assign({}, BASE, o); }
  const is = (...v) => S => v.indexOf(S.p.setup) >= 0;
  const TA = 20;                                                     // lane A's oven never changes

  /* ---- the penguins: the two runs behind the picture, worked out once for each pair of settings ---- */
  /* The clock: quick, then quicker. What decides the matter, up to a little after the lines cross, takes 10 seconds to watch; the slow end 4 */
  function iceOf(S) {
    const p = S.p, key = [p.mV, p.mT, p.bV, p.bT].join(); if (S._ice && S._ice.key === key) return S._ice;
    const m = IC.run({ vessel: 'mug', V: p.mV, Tc: p.mT }), b = IC.run({ vessel: 'bowl', V: p.bV, Tc: p.bT }), end = Math.max(m.done || 60, b.done || 60), cross = IC.crossing(m, b), a = IC.answer({ V: p.mV, Tc: p.mT }, { V: p.bV, Tc: p.bT }), turn = cross != null && cross < end * 0.8 ? cross + 60 : null;
    const half = turn == null ? end * 0.35 : turn, r5 = v => Math.max(5, Math.round(v / 5) * 5); return (S._ice = { key, m, b, end, cross, ans: a, half, f1: r5(half / 10), f2: r5((end - half) / 4), fm: IC.final(p.mV, p.mT), fb: IC.final(p.bV, p.bT) });
  }
  const iceRate = S => { const I = iceOf(S); return S.ts < I.half ? I.f1 : I.f2; };
  const rowT = (rows, t) => { let lo = 0, hi = rows.length - 1; if (t >= rows[hi].t) return rows[hi]; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (rows[m].t <= t) lo = m; else hi = m; } const a = rows[lo], b = rows[hi], f = clamp((t - a.t) / Math.max(1e-9, b.t - a.t), 0, 1), o = {}; Object.keys(a).forEach(k => { o[k] = a[k] + (b[k] - a[k]) * f; }); return o; };

  const HOLD = 0.35;                                                 // a breath between the tap and the start: seconds watched
  function setup(S) {
    const p = S.p; S.ts = 0; S.ta = 0; S.tg = 0; S.out = false; S.lift = 0; S.done = false; S.held = false; S.wtWas = false;
    // everything the student has tried is kept: through Reset, Predict again and every tab, until the lab is opened afresh
    if (!S.log || !S.cam) S.log = { ice: [], race: [], bars: [], cuts: {}, scale: {}, seen: {}, tries: 0 };
    S.go = p.auto === 'go'; p.auto = '';
    if (START[p.setup]) START[p.setup](S);
    camAt(S);
  }
  /* each place has its own way of looking at it */
  function camAt(S) { const p = S.p, k = [p.setup, p.setup === 'brownian' ? p.sv : p.setup === 'temperature' ? p.tv : p.setup === 'thermometer' ? p.lens : p.setup === 'particles' ? p.pv : ''].join(); if (S.cam && S.camFor === k) return; S.cam = Camera({ theta: -Math.PI / 2, phi: 0.25, dist: 1.5, target: [0, 0, 0.1], fov: 0.72 }); S.cam.minDist = 0.2; S.cam.maxDist = 12; S.camFor = k;
  }
  const START = {};
  const STEP = {};
  /* what "run it yourself" means for the set-ups that have no green button */
  const ONGO = { phases: S => { S.p.h = -0.05; }, thermometer: S => { S.p.bath = 'boil'; }, particles: S => { S.auto = true; } };
  function step(S, dt) {
    S.ta += dt; if (S.held) return;
    { const R = window.__R; if (S.wtWas && R && !R.wtHeld) { S.wtWas = false; S.go = true; if (ONGO[S.p.setup]) ONGO[S.p.setup](S); } }      // a guided step that waited for an answer runs by itself once it is revealed
    if (S.go) S.tg += dt;
    if (STEP[S.p.setup]) STEP[S.p.setup](S, dt);
  }
  /* ---- one step of each set-up ---- */
  STEP.total = (S, dt) => {
    if (!S.go || S.tg < 1.4) return; const I = iceOf(S); S.lift += clamp((S.out ? 1 : 0) - S.lift, -1.6 * dt, 1.6 * dt); if (S.lift > 0.02) return;      // lifted out, nothing melts
    S.ts = Math.min(I.end, S.ts + dt * iceRate(S));
    if (S.ts >= I.end && !S.done) { S.done = true; const p = S.p, one = (V, T, r) => { const id = V + ',' + T; S.log.ice = S.log.ice.filter(q => q.id !== id).concat([{ id, V, T, left: r.end * 1000 }]); }; one(p.mV, p.mT, I.m); one(p.bV, p.bT, I.b); }
  };

  /* the balloon: h is where the student wants the tip of the tube, S.hn where it is; its clock runs faster in the slow stretches */
  const GOAL = 300;                                                  // the challenge: all liquid for five minutes of the balloon's time
  START.phases = S => { const p = S.p, ran = S.B && S.B.t > 0; S.B = PH.balloonNew(p.gas); S.hn = 0.21; if (!S.go && ran) p.h = 0.21; if (S.go && p.h >= 0.2) p.h = -0.05; S.tr = [{ t: 0, T: 293.15 }]; S.wet = 0; S.best = 0; S.cold = 0; S.paths = {}; S.fast = 2; };
  STEP.phases = (S, dt) => {
    const p = S.p, B = S.B, hv = 0.30 * dt; S.hn += clamp(p.h - S.hn, -hv, hv); const mixed = B.g < 0.9999, inMist = S.hn > 0 && S.hn < 0.2;
    S.fast = S.hn <= 0 || mixed && !inMist ? 2 : 15; if (!mixed && S.hn >= 0.2 && B.T > 292.9) S.fast = 0; if (S.fast) PH.balloonStep(B, S.hn, dt * S.fast); S.ts = B.t;
    const q = S.tr[S.tr.length - 1]; if (B.t - q.t >= Math.max(0.5, B.t / 400)) S.tr.push({ t: B.t, T: B.T });
    if (B.l > 0.999) { S.wet += dt * S.fast; S.best = Math.max(S.best, S.wet); S.log.wet = Math.max(S.log.wet || 0, S.best); } else S.wet = 0;
    if (S.done && B.g > 0.9999 && B.T > 280) S.log.back = true; if (B.s > 0.999) S.cold += dt; if (p.gas === 'he' && B.T < 78.6) S.cold += dt; if (S.cold > 2.5) S.done = true;
  };

  /* the race: a tunnel 60 cm long, atoms' own clock 4,000 times slower. 100 atoms are drawn in each lane, 4,000 are counted */
  const TUN = 0.6, DRAWN = 100, COUNTED = 4000, LAST = 2.6;
  START.temperature = S => { S.log.runs = (S.log.runs || 0) + (S.raced ? 1 : 0); S.raced = false; S.lanes = null; if (!S.log.rul) S.log.rul = [1.6, 1.6]; };
  function lanesOf(S) {
    const p = S.p, key = [p.gA, p.gB, p.TB, S.log ? S.log.runs : 0].join(); if (S.lanes && S.lanes.key === key) return S.lanes;
    const one = (gas, T, seed) => { const v = RA.speeds(gas, T, COUNTED, seed), n = RA.runNumber(gas, v); let s = 0; for (const q of v) s += q; return { gas, T, v, mean: s / v.length, num: n.value }; };
    const runs = S.log ? S.log.runs || 0 : 0; const A = one(p.gA, TA, 2 * runs + 101), B = one(p.gB, p.TB, 2 * runs + 102); const t = LAST * TUN / Math.min(A.mean, B.mean), slow = [4000, 2000, 1000].find(k => t * k <= 16) || 1000, last = TUN / Math.min(...A.v.slice(0, DRAWN), ...B.v.slice(0, DRAWN)) * slow; return (S.lanes = { key, A, B, slow, end: t * slow, last: Math.min(last, 3 * t * slow) + 0.6 });
  }
  STEP.temperature = (S, dt) => {
    if (!S.go || S.p.tv !== 'race') return; const Q = lanesOf(S); if (S.tg < 0.35) return; S.ts = Math.min(Math.max(Q.end, Q.last), S.ts + dt);
    if (S.ts >= Q.end && !S.done) { S.done = true; S.raced = true; [Q.A, Q.B].forEach((q, i) => S.log.race.push({ gas: q.gas, T: q.T, num: q.num, mean: q.mean, lane: i })); if (S.p.TB !== TA && Q.A.gas === Q.B.gas) { const d = S.log.duel = S.log.duel || { n: 0, cold: 0 }, cold = TA < S.p.TB ? Q.A : Q.B, hot = cold === Q.A ? Q.B : Q.A; d.n++; if (cold.v[0] > hot.v[0]) d.cold++; } }
  };
  /* one point for each gas and temperature: the average of all its runs */
  const racePts = S => { const o = {}; ((S.log && S.log.race) || []).forEach(q => { const k = q.gas + q.T, e = o[k] = o[k] || { gas: q.gas, T: q.T, s: 0, n: 0 }; e.s += q.num; e.n++; }); return Object.keys(o).map(k => ({ gas: o[k].gas, T: o[k].T, y: o[k].s / o[k].n, n: o[k].n })).sort((a, b) => a.T - b.T); };
  const RX = [-385, 530];                                            // where the ruler's two ends lie on the graph, °C
  const rulerZero = S => { const [a, b] = (S.log && S.log.rul) || [1.6, 1.6]; return Math.abs(b - a) < 0.02 ? null : RX[0] - a * (RX[1] - RX[0]) / (b - a); };
  const rulerFits = S => { const P = racePts(S), [a, b] = (S.log && S.log.rul) || [1.6, 1.6]; if (P.length < 3 || P[P.length - 1].T - P[0].T < 200) return false; return P.every(q => Math.abs(a + (b - a) * (q.T - RX[0]) / (RX[1] - RX[0]) - q.y) < 0.10); };

  /* the thermometer: five places to dip it. The student writes 0 and 100 on the board; the marks belong to that bulb and tube */
  const BATHS = { ice: { name: 'melting ice', T: 0 }, boil: { name: 'boiling water', T: 100 }, a: { name: 'juice', T: 8, mL: 200, c: '#F2A93B' }, b: { name: 'milk', T: 37, mL: 100, c: '#F4F1E6' }, c: { name: 'a doll’s cup of tea', T: 62, mL: 5, c: '#A65A24' } }, QUICK = 5;
  const kindOf = p => p.bulb + '/' + p.tube, marksOf = S => (S.log && S.log.scale[kindOf(S.p)]) || {}, redH = S => TH.heightAt(S.p.bulb, S.p.tube, S.Tb), over = S => redH(S) >= TH.TUBE_LEN - 0.001;
  const ownScale = S => { const m = marksOf(S); return m.h0 == null || m.h100 == null || m.h100 - m.h0 < 0.002 ? null : h => TH.reading(h, m.h0, m.h100); };
  START.thermometer = S => { S.Tb = 20; S.Td = { a: 8, b: 37, c: 62 }; S.xn = null; S.dip = 0; S.tr = []; S.still = 0; S.tb = 0; S.saw = false; if (!S.go && S.ts0) S.p.bath = 'air'; S.ts0 = 0; if (S.go && S.p.bath === 'air') S.p.bath = 'boil'; if (!S.log.wrote) S.log.wrote = {}; S.tr = [{ t: 0, T: 20 }]; S.bt = S.p.bath; };
  STEP.thermometer = (S, dt) => {
    const p = S.p, b = BATHS[p.bath], near = S.xn == null || Math.abs(S.xn - S.xw) < 0.004; if (p.bath !== S.bt) { S.bt = p.bath; S.tr = [{ t: 0, T: S.Tb }]; S.tb = 0; S.still = 0; } S.dip = clamp(S.dip + (p.bath !== 'air' && near ? dt : -dt) * 2.2, 0, 1); if (S.xn != null && !near && S.dip < 0.05) S.xn += clamp(S.xw - S.xn, -0.7 * dt, 0.7 * dt);
    const q = dt * QUICK, B = TH.bulb(p.bulb); if (S.dip > 0.6 && b) { const Td = b.mL ? S.Td[p.bath] : b.T, k = 1 - Math.exp(-q / B.tau), dT = (Td - S.Tb) * k; S.Tb += dT; if (b.mL) S.Td[p.bath] -= dT * B.heat / (b.mL * 4.186); } else S.Tb += (20 - S.Tb) * (1 - Math.exp(-q / (B.tau * 14)));
    if (S.dip > 0.6) { S.tb += q; const l = S.tr[S.tr.length - 1]; if (S.tb - l.t > 1.5) S.tr.push({ t: S.tb, T: S.Tb }); const Td = b && b.mL ? S.Td[p.bath] : b ? b.T : 20; S.still = Math.abs(Td - S.Tb) < 0.5 ? S.still + dt : 0; }
    S.ts += dt; if (p.bath !== 'air') S.ts0 = 1; if (p.bath === 'boil' && S.Tb > 95 || over(S) && p.bath === 'boil' && S.Tb > 60) S.done = true;
  };
  /* which marks were written too soon; told once a reading on that scale has been written down and looks wrong */
  const hasty = S => { const m = marksOf(S), k = kindOf(S.p), w = S.log && Object.values(S.log.wrote || {}).some(q => q.kind === k); return !w ? '' : m.bad0 && m.bad100 ? '0 and your 100 were' : m.bad0 ? '0 was' : m.bad100 ? '100 was' : ''; };
  const goodRead = S => { const k = kindOf(S.p); return !!S.log && Object.values(S.log.wrote || {}).some(q => q.kind === k && Math.abs(q.read - q.was) < 3); };
  const writeMark = S => { const p = S.p, k = kindOf(p), m = S.log.scale[k] = S.log.scale[k] || {}, h = redH(S); if (p.bath === 'ice' || p.bath === 'boil' && !over(S)) Object.keys(S.log.wrote).forEach(q => { if (S.log.wrote[q].kind === k) delete S.log.wrote[q]; });      // readings made with the old marks go with them
    if (p.bath === 'ice') { m.h0 = h; m.T0 = S.Tb; m.bad0 = Math.abs(S.Tb) > 1.5; } if (p.bath === 'boil' && !over(S)) { m.h100 = h; m.T100 = S.Tb; m.bad100 = Math.abs(S.Tb - 100) > 1.5; } };

  /* the specks: a film of 10 seconds. The bars come from 1,600 stretches of 10 s: 40 specks filmed forty times as long (germs: five times). Film 1 is given: pollen, 1 µm, 20 °C */
  const FILM = 10, FPS = 30, SLN = { pollen: 'pollen', stone: 'stone', soot: 'soot', germs: 'germs' }, SLC = { pollen: '#E0B437', stone: '#9AA3AE', soot: '#3A3F47', germs: '#4FB477' }, SLK = Object.keys(SLN);
  const REFB = { slide: 'pollen', size: 1, Tw: 20, lamp: 100, year: false };
  const FACTS = ['slide', 'size', 'Tw', 'lamp', 'year'], differ = (a, b) => FACTS.filter(k => a[k] !== b[k] && !(k === 'slide' && a.slide !== 'germs' && b.slide !== 'germs' && a.slide === b.slide));
  /* a film is a fair test of one thing if an earlier film differs from it in that thing alone */
  const fairTests = S => { const L1 = [REFB].concat((S.log && S.log.bars) || []), o = {}; L1.forEach((f, i) => { for (let j = 0; j < i; j++) { const d = differ(f, L1[j]); if (d.length === 1) { const k = d[0]; (o[k] = o[k] || []).push([L1[j], f]); } } }); return o; };
  const filmKey = p => [p.slide, p.size, p.Tw, p.lamp, p.year].join(), REEL = {};
  function reel(p) { const k = filmKey(p); if (REEL[k]) return REEL[k]; const ks = Object.keys(REEL); if (ks.length > 8) delete REEL[ks[0]]; const tr = BR.tracks({ slide: p.slide, d: p.size, Tc: p.Tw, n: 40, frames: 5 * FILM * FPS, fps: FPS, seed: 11 + p.lamp + Math.round(p.size * 10), year: p.year }); const m = p.slide === 'germs' ? BR.meanOf(tr, FILM * FPS, true) : BR.meanOf(BR.tracks({ slide: p.slide, d: p.size, Tc: p.Tw, n: 40, frames: 40, fps: 1 / FILM, seed: 71 + p.lamp + Math.round(p.size * 10), year: p.year }), 1, true); return (REEL[k] = { tr, mean: m.mean, err: m.err }); }
  START.brownian = S => { S.knock = null; S.knocks = 0; if (S.ranFilm && S.p.sv === 'dive') S.p.sv = 'scope'; S.ranFilm = false; };
  STEP.brownian = (S, dt) => { if (S.p.sv === 'dive') return; if (!S.go || S.tg < 0.4) return; S.ts = Math.min(FILM, S.ts + dt); if (S.ts >= FILM && !S.done) { S.done = S.ranFilm = true; const p = S.p, id = filmKey(p), R = reel(p); S.log.bars = S.log.bars.filter(q => q.id !== id).concat([{ id, slide: p.slide, size: p.size, Tw: p.Tw, lamp: p.lamp, year: p.year, mean: R.mean, err: R.err }]); if (S.knock != null) S.log.knocked = true; } };
  /* the drop: S.n cuts are done, S.cu is how far the blade is through the next one */
  const NEXT = S => PT.MARKS.find(q => PT.cutsTo(q.w) > S.n) || null, lastOf = S => PT.lastCut(S.p.mat);
  START.particles = S => { S.n = 0; S.cu = 0; S.cutting = 0; S.flag = 12; S.hits = {}; S.want = 0; S.moved = false; S.nx = -0.5; S.p.pv = 'cut'; S.felt = []; S.cal = 2.45; S.jawed = false; S.auto = S.go; };
  STEP.particles = (S, dt) => {
    if (S.p.pv === 'needle') return;
    const N = lastOf(S); if (S.n >= N) { S.cu = 0; if (!S.done) { S.done = true; S.log.cuts[S.p.mat] = N; } return; } if (S.auto) S.want = 1; if (!S.want && S.cu <= 0) { S.rate = 2; return; }
    S.rate = Math.min(5, (S.rate || 2) + dt * 0.8); S.cu += dt * S.rate; if (S.cu >= 1) { S.cu = S.want ? S.cu - 1 : 0; const q = NEXT(S); S.n++; if (q && PT.cutsTo(q.w) <= S.n) { S.hits[q.key] = { said: S.moved ? S.flag : null, was: Math.round(PT.cutsTo(q.w)) }; if (S.moved) S.log.flags = (S.log.flags || []).concat([{ key: q.key, said: S.flag, was: Math.round(PT.cutsTo(q.w)) }]).slice(-8); S.moved = false; S.flag = Math.min(S.n + 10, 95); } if (S.want === 2) S.want = 0; }
  };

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
  /* the layout for a phone; a small laptop's stage is as narrow, but much wider than it is tall, and takes the wide one */
  const narrow = g => g.w < 560 || g.w < 640 && g.w < 1.35 * g.h;
  const small = g => !narrow(g) && g.w < 800;                        // the wide layout on a small laptop: room for the hint line below, shorter words
  const DRAW = {};

  /* ---- cut a drop in half ---- */
  const RP = 0.055;                                                  // the piece is always drawn this big: the world grows instead
  const SPIN = (i, k) => 2 * hsh(i, k) - 1;
  /* places for the last pieces: a neat stack for gold, a jumble for water, far apart for air. In particle widths from the middle, nearest first */
  const HEAP = {};
  function heap(mat) {
    if (HEAP[mat]) return HEAP[mat]; const P = [], n = 9; if (mat === 'air') { for (let i = 0; P.length < 1200; i++) { const q = [SPIN(i, 1), SPIN(i, 2), SPIN(i, 3)], r = Math.hypot(...q); if (r < 0.88 && (P.length > 4 || r < 0.55)) P.push(q); } return (HEAP[mat] = P); }
    const a = Math.SQRT2; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (let k = -n; k <= n; k++) if ((i + j + k) % 2 === 0) { const w = mat === 'water' ? 0.30 : 0, q = P.length, s = mat === 'water' ? 1.10 : 1; P.push([(i * a / 2 + w * SPIN(q, 4)) * s, (j * a / 2 + w * SPIN(q, 5)) * s, (k * a / 2 + w * SPIN(q, 6)) * s]); } P.sort((p, q) => p[0] * p[0] + p[1] * p[1] + p[2] * p[2] - q[0] * q[0] - q[1] * q[1] - q[2] * q[2]); P.length = 1500; return (HEAP[mat] = P);
  }
  const LUMPS = { water: 60, gold: 61, air: 50 };                    // from this cut on the separate particles are drawn
  const LW = v => v < 0.9995e-6 ? (v * 1e9 < 9.95 ? (v * 1e9).toFixed(1) : (v * 1e9).toFixed(0)) + ' nm' : v < 0.9995e-3 ? (v * 1e6 < 9.95 ? (v * 1e6).toFixed(1) : (v * 1e6).toFixed(0)) + ' µm' : (v * 1e3).toFixed(1) + ' mm';
  const TAPE = 36, tapeU = (S, n) => (n - Math.max(0, S.n - 4)) / TAPE;
  function tapePaint(x, W, H, S, big) {
    const n0 = Math.max(0, S.n - 4), X = n => (n - n0) / TAPE * W; x.fillStyle = '#F6D66B'; x.fillRect(0, 0, W, H); x.strokeStyle = x.fillStyle = '#1D2530'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.font = '700 ' + H * 0.40 + 'px "IBM Plex Sans",sans-serif'; for (let n = Math.ceil(n0); n <= n0 + TAPE; n++) { const t = n % 10 === 0, f = n % 5 === 0; x.lineWidth = t ? 6 : 3; x.beginPath(); x.moveTo(X(n), H); x.lineTo(X(n), H * (t ? 0.62 : f ? 0.72 : 0.82)); x.stroke(); if (t) x.fillText(n, clamp(X(n), W * 0.03, W * 0.97), H * 0.34); }
    x.fillStyle = 'rgba(200,60,40,.92)'; x.fillRect(X(S.n + S.cu) - 5, 0, 10, H); Object.keys(S.hits).forEach(k => { const h = S.hits[k]; if (h.was >= n0) { x.fillStyle = '#1F6F4A'; x.beginPath(); x.arc(X(h.was), H * 0.80, H * 0.11, 0, TAU); x.fill(); } }); void big;
  }
  /* things from the world beside the piece, each at its true size against it */
  function landmarks(K, G0) {
    const T = K.T, o = {}; o.hair = K.cyl(0.5, 14, 'skin', { in: G0, at: [0, 0, 0], dir: [0.10, 1, 0], bevel: 0, seg: 48, m: { color: '#4A2E1C', roughness: 0.6, bumpMap: K.tex.grainBump(), bumpScale: 0.5 } }); { const g = o.hair; g.geometry.translate(0, 0, -5); }
    o.cell = K.lathe([[0, -0.055], [0.10, -0.060], [0.24, -0.115], [0.38, -0.150], [0.47, -0.105], [0.5, 0], [0.47, 0.105], [0.38, 0.150], [0.24, 0.115], [0.10, 0.060], [0, 0.055]], 'gloss', { in: G0, m: { color: '#B62A2A', roughness: 0.42 }, seg: 72 });
    o.germ = K.group({ in: G0 }); K.mesh(new T.CapsuleGeometry(0.5, 1.1, 16, 40), 'gloss', { in: o.germ, rot: [0, 0, 1.75], m: { color: '#5AA873', roughness: 0.5 } }); [0, 1, 2, 3].forEach(i => K.tube(Array.from({ length: 14 }, (_, k) => [0.95 + k * 0.16, 0.15 + 0.14 * Math.sin(k * 0.9 + i * 1.7) + (i - 1.5) * 0.12, 0.10 * Math.cos(k * 0.9 + i * 1.7) + (i - 1.5) * 0.16]), 0.018, 'gloss', { in: o.germ, m: { color: '#8CCB9E' }, steps: 60, seg: 6 }));
    o.virus = K.group({ in: G0 }); K.sphere(0.40, 'matt', { in: o.virus, m: { color: '#7A6BB8', roughness: 0.7 }, seg: 48 }); { const N = 54, sp = K.swarm(N, new T.CylinderGeometry(0.030, 0.012, 0.11, 12), 'matt', { in: o.virus, m: { color: '#D3764F' } }), kn = K.swarm(N, 0.036, 'matt', { in: o.virus, m: { color: '#D98A66' }, seg: 16 }), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), v = new T.Vector3(); for (let i = 0; i < N; i++) { const z = 1 - 2 * (i + 0.5) / N, a = i * 2.39996, r = Math.sqrt(1 - z * z); v.set(r * Math.cos(a), r * Math.sin(a), z); q.setFromUnitVectors(up, v); sp.at(i, v.x * 0.45, v.y * 0.45, v.z * 0.45, 1, q.clone()); kn.at(i, v.x * 0.50, v.y * 0.50, v.z * 0.50, 1); } sp.done(N); kn.done(N); } return o;
  }
  const SIDE = { hair: 1, cell: -1, germ: 1, virus: -1 }, THICK = { hair: 1, cell: 0.30, germ: 1, virus: 1 }, HALFX = { hair: 0.5, cell: 0.5, germ: 1.08, virus: 0.52 };
  function drawCut(S, g) {
    const p = S.p, K0 = kit(), G = G3(), nar = narrow(g), N = lastOf(S), deep = S.n >= 8, TW = nar ? 0.36 : 0.56, TY = -0.150, TH1 = nar ? 0.048 : 0.046, PZ = RP + 0.002; S._nar = nar;
    const cu = S.cu, blade = cu < 0.30 ? cu / 0.30 : cu < 0.45 ? 1 : 1 - (cu - 0.45) / 0.55, apart = clamp((cu - 0.24) / 0.30, 0, 1), grow = ease(clamp((cu - 0.54) / 0.46, 0, 1)), nn = S.n + (cu > 0.54 ? grow : 0), wide = PT.widthAt(nn), k0 = 2 * RP / wide;
    const sc = G.scene(S, ['drop', nar, small(g), p.mat, deep].join(), K => {
      const A = window.A3_6C, T = K.T; if (!deep) { K.lab({ w: 1.7, d: 0.9, at: [0, 0.12, -0.030], top: 'slate', room: 0.85 }); K.box([1.5, 0.52, 0.026], 'glass', { at: [0, 0.13, -0.0145], m: { opacity: 0.30, color: '#D7ECF5' }, bevel: 0.002 }); K.box([0.26, 0.515, 0.0015], 'paper', { at: [-0.62, 0.13, 0], bevel: 0 }); }
      else { K.fluid('#101C2C', '#2C4A66'); K.box([3, 1.6, 0.02], 'glass', { at: [0, 0.688, -0.012], m: { opacity: 0.20, color: '#9FC4DC' }, bevel: 0 }); }
      const rul = !deep ? K.group({ at: [0, -0.02, 0] }) : null; if (rul) { const s = K.screen(1.6, 0.09, { in: rul, at: [0, -0.052, 0.003], px: 2000, lit: false }); rul.s = s; }
      const lm = K.group(), M = landmarks(K, lm), mat = p.mat === 'gold' ? 'gold' : p.mat === 'air' ? 'glass' : 'liquid', mm = p.mat === 'air' ? { opacity: 0.10, color: '#EAF6FF', userData: { rim: 1.0 } } : p.mat === 'gold' ? {} : { opacity: 0.42, color: '#A9D8F2', roughness: 0.03 };
      const sq = p.mat === 'water' ? 0.74 : 1, whole = K.sphere(RP, mat, { m: mm, seg: 72, order: 3 }), half = [-1, 1].map(q => { const g0 = K.group(); K.lathe([[0, 0], [RP * 0.98, 0], ...Array.from({ length: 24 }, (_, i) => [RP * Math.cos(i / 23 * Math.PI / 2), RP * Math.sin(i / 23 * Math.PI / 2)])], mat, { in: g0, dir: [q, 0, 0], m: mm, seg: 64, order: 3 }); return g0; }); whole.scale.set(1, 1, sq);
      const hp = heap(p.mat), sw = K.swarm(1500, 1, p.mat === 'gold' ? 'gold' : 'gloss', { seg: 18, m: p.mat === 'gold' ? { color: '#F2C24A' } : { color: p.mat === 'air' ? '#BFD6F2' : '#6DB3E2', roughness: 0.62 } });
      const bl = K.group(); K.box([0.0030, 0.150, 0.110], 'steel', { in: bl, at: [0, 0, 0.066], bevel: 0.0008 }); K.extrude([[-0.0015, 0.011], [0.0015, 0.011], [0, 0]], 0.150, 'chrome', { in: bl, at: [0, 0.075, 0], rot: [Math.PI / 2, 0, 0], bevel: 0 }); K.box([0.016, 0.160, 0.040], 'plastic', { in: bl, at: [0, 0, 0.138], m: { color: '#C8412F' }, bevel: 0.004 });
      const tp = K.group({ at: [0, TY, -0.028] }); K.box([TW + 0.012, 0.004, TH1 + 0.012], 'steel', { in: tp, at: [0, 0.003, TH1 / 2], rot: [-0.30, 0, 0], bevel: 0.0014 }); const ts = K.screen(TW, TH1, { in: tp, at: [0, 0.0004, TH1 / 2], rot: [Math.PI / 2 - 0.30, 0, 0], px: 1300, lit: false, receive: false }), fl = K.group({ in: tp }); K.cyl(0.0016, 0.070, 'chrome', { in: fl, at: [0, -0.006, TH1 * 0.5] }); K.extrude([[0, 0], [0.034, 0.010], [0, 0.020]], 0.0012, 'gloss', { in: fl, at: [0.001, -0.006, TH1 * 0.5 + 0.048], rot: [Math.PI / 2, 0, 0], m: { color: '#2F9E5B' } }); K.keep(tp, TW, 0.02, 0.06); void A; void T;
      return s => {
        const c = s.cu, d = s._d, last = s.n >= lastOf(s), lump = d.nn >= LUMPS[s.p.mat] - 0.01, one = last; bl.visible = !one; bl.position.set(0, 0, lerpN(0.140, -0.001, d.blade)); whole.visible = !lump && c < 0.24; whole.position.set(0, 0, RP * sq);
        half.forEach((h, i) => { const q = i ? 1 : -1; h.visible = !lump && c >= 0.24 && (i === 0 || d.apart < 1 || d.grow < 0.6); const off = 0.004 + 0.030 * d.apart; if (i === 0) { const r = Math.pow(0.5, (1 - d.grow) / 3) / Math.pow(0.5, 1 / 3), kk = lerpN(1, 1 / Math.pow(0.5, 1 / 3) * 1, d.grow); h.position.set(q * off * (1 - d.grow) + RP * 0.0, 0, RP * sq); h.scale.set(d.grow > 0 ? lerpN(1, 1, d.grow) : 1, 1, sq); void r; void kk; } else { h.position.set(off + 0.35 * ease(clamp((c - 0.5) / 0.5, 0, 1)), 0, RP * sq * (1 - 0.2 * d.grow)); h.scale.set(1 - 0.9 * d.grow, 1 - 0.9 * d.grow, sq * (1 - 0.9 * d.grow)); } }); if (!lump && c > 0.54) { half[0].visible = false; whole.visible = true; const u = d.grow; whole.scale.set(lerpN(0.55, 1, u), lerpN(0.92, 1, u), sq * lerpN(0.92, 1, u)); whole.position.set(-0.030 * (1 - u), 0, RP * sq); } else whole.scale.set(1, 1, sq);
        /* the last pieces, particle by particle */
        let n = 0; if (lump) { const cnt = PT.leftAt(s.p.mat, s.n), nx = PT.leftAt(s.p.mat, Math.min(lastOf(s), s.n + 1)), dr = PT.MAT[s.p.mat].d * d.k / 2, air = s.p.mat === 'air', f = air ? RP : 2 * dr, cut = c > 0.24 && !last; if (cut && s._ho !== cnt + s.p.mat) { s._ho = cnt + s.p.mat; s._hs = Array.from({ length: Math.min(1500, cnt) }, (_, i) => i).sort((a, b) => hp[a][0] - hp[b][0]); }
          for (let i = 0; i < cnt && i < 1500; i++) { const a = hp[cut ? s._hs[i] : i], keep = i < nx; let x = a[0], y = a[1], z = a[2]; if (cut && keep) { const b = hp[i], u = d.grow; x = lerpN(x, b[0], u); y = lerpN(y, b[1], u); z = lerpN(z, b[2], u); } const w = air ? 0 : 0.05; x = x * f + dr * w * 2 * Math.sin(s.ta * 7 + i * 1.7); y = y * f + dr * w * 2 * Math.sin(s.ta * 8 + i * 2.3); z = z * f + dr * w * 2 * Math.sin(s.ta * 6.3 + i * 3.1); if (cut) x += keep ? -0.012 * d.apart * (1 - d.grow) : 0.012 * d.apart + 0.34 * ease(clamp((c - 0.45) / 0.45, 0, 1)); if (cut && !keep && c > 0.88) continue; sw.at(n++, x, y, z + PZ, air ? Math.max(dr, 0.0011) : dr);} } sw.done(n);
        if (s.p.mat === 'air' && lump) { whole.visible = true; whole.scale.set(1, 1, 1); whole.position.set(0, 0, PZ); half.forEach(h => { h.visible = false; }); }
        PT.MARKS.forEach(q => { const o = M[q.key], v = q.w * d.k, big = v > (q.key === 'hair' ? 1.6 : 1.1); o.visible = v > 0.0016 && !big; if (o.visible) { o.scale.setScalar(v); o.position.set(SIDE[q.key] * (RP * 1.35 + v * HALFX[q.key] + 0.012), v * 0.25 + (q.key === 'hair' ? -0.1 : 0), v * THICK[q.key] / 2 + 0.001); } }); if (rul) { const z = d.k; rul.s.paint('mm' + z.toFixed(1), (x, W, H) => { x.fillStyle = '#EFE7D2'; x.fillRect(0, 0, W, H); x.fillStyle = x.strokeStyle = '#1D2530'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * 0.40 + 'px "IBM Plex Sans",sans-serif'; const u = z * 0.001 * W / 1.6; for (let i = -40; i <= 40; i++) { const X = W / 2 + i * u; if (X < 0 || X > W) continue; x.lineWidth = i % 5 ? 4 : 7; x.beginPath(); x.moveTo(X, 0); x.lineTo(X, H * (i % 5 ? 0.24 : 0.36)); x.stroke(); if (i && (u > 90 || i % 5 === 0)) x.fillText(Math.abs(i), X, H * 0.62); } x.fillText('0 mm', W / 2, H * 0.62); }); }
        ts.paint([s.n, c.toFixed(2), JSON.stringify(s.hits)].join(), (x, W, H) => tapePaint(x, W, H, s, nar)); const u = tapeU(s, s.flag); fl.visible = !!NEXT(s) && u <= 1 && u >= 0; fl.position.x = (u - 0.5) * TW;
      };
    }, { focus: [0, 0, 0.06], radius: 0.4, frame: nar ? [[-0.19, -0.16, -0.035], [0.19, 0.05, 0.270]] : [[-0.295, -0.16, small(g) ? -0.062 : -0.035], [0.295, 0.05, 0.282]], view: { theta: -Math.PI / 2, phi: 0.30 }, env: deep ? 0.9 : undefined });
    S._d = { blade, apart, grow, nn, k: k0 }; G.draw(g, S, sc, { bg: BG }); if (!sc) return; const last = S.n >= N, w8 = waiting(), nx = NEXT(S), bz = lerpN(0.140, -0.001, blade) + 0.138; if (!last) G.handle(g, S, [0, -0.082, bz], 'blade', { r: 15 }); const fu = tapeU(S, S.flag), fp = [(fu - 0.5) * TW, TY - 0.004, nar ? 0.030 : 0.058]; if (nx && fu <= 1) G.handle(g, S, fp, 'flag', { r: 11 });
    const vis = PT.MARKS.map(q => ({ q, v: q.w * k0 })).filter(e => e.v > 0.008 && e.v < (e.q.key === 'hair' ? 1.0 : 0.85)).sort((a, b) => Math.abs(Math.log(a.v / 0.12)) - Math.abs(Math.log(b.v / 0.12))).slice(0, nar ? 1 : 2), cnt = PT.leftAt(p.mat, S.n), lump = S.n >= LUMPS[p.mat];
    const kn = [nar ? 0.02 : 0.165, -0.085, 0.004]; if (last) G.handle(g, S, kn, 'needle', { r: 12 });
    G.labels(g, S, [last && { at: kn, text: nar || small(g) ? 'how do we know?' : 'tap: how do we know they are there?', side: nar ? 'b' : small(g) ? 'r' : 't', r: 14, colour: RUNG }, !last && !w8 && { at: [0, -0.082, bz], text: S.n === 0 ? 'hold: cut in half, again and again' : S.want ? 'cutting' : 'hold to cut', side: 'r', r: 18, colour: RUNG }, nx && fu <= 1 && !S.want && { at: fp, text: (nar ? 'as thin as ' : 'your flag: as thin as ') + nx.name + ' after ' + S.flag, side: nar ? 'b' : fu < 0.5 ? 'l' : 'r', r: 14, colour: '#A8F0B8' }].concat(vis.map(e => ({ at: [SIDE[e.q.key] * (RP * 1.35 + 0.012 + Math.min(0.12, e.v * HALFX[e.q.key])), 0, Math.min(0.16, e.v * THICK[e.q.key] * 0.8)], text: e.q.name, sub: nar ? null : LW(e.q.w) + ' wide', side: SIDE[e.q.key] > 0 ? 'r' : 'l', r: 6 }))));
    const nm = PT.MAT[p.mat].name, mk = PT.MARKS.filter(q => S.hits[q.key]).pop(), h = mk && S.hits[mk.key], pr = p.mat === 'air' ? 'particles of the air' : 'particles of ' + nm;
    K0.header(g, last ? 'After ' + N + ' cuts: one particle of ' + nm : S.n === 0 ? 'A ' + (p.mat === 'water' ? 'drop of water' : p.mat === 'gold' ? 'bead of gold' : 'bubble of air') + ', 0.05 mL. Keep cutting it in half' : lump ? S.n + ' cuts: ' + cnt.toLocaleString('en-US') + ' ' + pr + ' left' : S.n + (S.n === 1 ? ' cut' : ' cuts') + ': a piece ' + LW(PT.widthAt(S.n)) + ' wide',
      last ? (S.hits && bestFlag(S) != null ? 'your closest flag was ' + (bestFlag(S) ? bestFlag(S) + (bestFlag(S) === 1 ? ' cut' : ' cuts') + ' off' : 'exactly right') + ' · ' : '') + (p.mat === 'gold' ? 'cut this and it is not gold any more' : p.mat === 'water' ? 'cut this and it is not water any more · one particle is not wet and has no drops in it' : 'the rest of the piece was empty space') : h && !lump ? 'as thin as ' + mk.name + ' after ' + h.was + ' cuts' + (h.said != null ? '; you said ' + h.said : '') + ' · the piece is always drawn the same size, so the world grows' : lump ? 'particles drawn as plain balls · an imagined blade: no real one is this sharp' : 'the piece is always drawn the same size, so the world around it grows');
  }
  const bestFlag = S => { const L1 = ((S.log && S.log.flags) || []).map(q => Math.abs(q.said - q.was)); return L1.length ? Math.min(...L1) : null; };
  /* ---- the needle: a real way to feel the particles of a flat gold surface. The needle ends in one atom and is drawn along a row ---- */
  const AU = 0.034, NEAR = 7.5, bump = x => { let z = 0; for (let i = Math.floor(x) - 1; i <= Math.floor(x) + 2; i++) z = Math.max(z, Math.sqrt(Math.max(0, 1 - (x - i) * (x - i)))); return z; };      // height of the needle's last atom above the row, in atom widths
  const feltSpan = S => { const f = S.felt || []; let n = 0; for (let i = 0; i < 300; i++) if (f[i]) n++; return n / 20; };
  /* the measuring marks on the screen: the white one stands on the first bump the needle has crossed, the yellow one is the student's */
  const jaw0 = S => { const f = S.felt || []; for (let n = -7; n <= 7; n++) if (f[Math.round((n + 7.5) * 20)]) return n; return 0; }, jawX = (S, cal, MW, NX) => ((jaw0(S) + cal + NX) / (2 * NX) * 0.92 + 0.04 - 0.5) * MW, hitOf = S => feltSpan(S) >= 4 && Math.round(S.cal) >= 1 && Math.abs(S.cal - Math.round(S.cal)) < 0.09;
  function drawNeedle(S, g) {
    const K0 = kit(), G = G3(), nar = narrow(g), NX = nar ? 5 : NEAR, MW = nar ? 0.36 : 0.50, MH = nar ? 0.150 : 0.170; S._nar = nar; S.nx = clamp(S.nx, -NX, NX);
    const sc = G.scene(S, 'needle' + nar + small(g), K => {
      const A = window.A3_6C; K.lab({ w: 1.4, d: 0.9, at: [0, 0.05, -0.12], top: 'slate', room: 0.7 }); const col = Math.ceil(NX) + 1, sw = K.swarm(700, AU / 2, 'gold', { seg: 26, m: { color: '#F0C04A', roughness: 0.28 } }); let n = 0; for (let l = 0; l < 3; l++) for (let j = -4; j <= 3; j++) for (let i = -col; i <= col; i++) sw.at(n++, (i + ((j + l * 1) & 1 ? 0.5 : 0) + (l % 3 === 2 ? 0.0 : 0)) * AU, (j * 0.866 + l * 0.577) * AU, -l * 0.816 * AU, 1); sw.done(n);
      K.box([2 * col * AU + 0.03, 8.4 * 0.866 * AU, 0.03], 'steel', { at: [0, -0.01, -2.4 * AU - 0.016], bevel: 0.003 }); const nd = K.group(); K.sphere(AU / 2, 'steel', { in: nd, m: { color: '#AEB9C6' }, seg: 30 }); K.lathe([[0, 0], [AU * 0.42, AU * 0.30], [AU * 0.62, AU * 1.1], [AU * 0.95, AU * 2.4], [AU * 1.25, AU * 3.6], [0, AU * 3.6]], 'steel', { in: nd, at: [0, 0, AU * 0.1], m: { color: '#C3CCD6' }, seg: 48 }); K.box([0.075, 0.05, 0.022], 'castIron', { in: nd, at: [0, 0, AU * 3.6 + 0.012], bevel: 0.004 }); K.rod([0, 0.02, AU * 3.6 + 0.012], [0, 0.17, AU * 3.6 + 0.012], 0.007, 'chrome', { in: nd });
      const mo = A.monitor(K, { at: [0, 0.20, -0.12], w: MW, h: MH, z: nar ? 0.31 : 0.295, px: 1200 });
      return s => { const x = s.nx, z = bump(x) * AU; nd.position.set(x * AU, 0, z); const f = s.felt || []; mo.paint([x.toFixed(3), feltSpan(s), s.cal].join(), (c, W, H) => { c.fillStyle = '#071018'; c.fillRect(0, 0, W, H); const X = v => W * 0.04 + (v + NX) / (2 * NX) * W * 0.92, Y = v => H * 0.66 - (v - 0.866) / 0.134 * H * 0.40; c.strokeStyle = '#17303F'; c.lineWidth = 2; for (let i = -Math.floor(NX); i <= NX; i++) { c.beginPath(); c.moveTo(X(i), H * 0.10); c.lineTo(X(i), H * 0.74); c.stroke(); } c.strokeStyle = '#7CF0B0'; c.lineWidth = 7; c.lineJoin = 'round'; let on = false; c.beginPath(); for (let i = 0; i < 300; i++) { const v = -7.5 + i / 20; if (f[i] && Math.abs(v) <= NX) { c[on ? 'lineTo' : 'moveTo'](X(v), Y(bump(v))); on = true; } else on = false; } c.stroke(); if (feltSpan(s) >= 4) { const a = jaw0(s), q = a + s.cal; c.strokeStyle = '#FFFFFF'; c.lineWidth = 5; c.beginPath(); c.moveTo(X(a), H * 0.12); c.lineTo(X(a), H * 0.76); c.stroke(); c.strokeStyle = '#FFD36B'; c.beginPath(); c.moveTo(X(q), H * 0.12); c.lineTo(X(q), H * 0.80); c.moveTo(X(a), H * 0.16); c.lineTo(X(q), H * 0.16); c.stroke(); } c.fillStyle = '#FFD36B'; c.beginPath(); c.arc(X(x), Y(bump(x)), 12, 0, TAU); c.fill(); const nm = 1 / 0.2884; c.fillStyle = '#C9D4E3'; const bx = W * 0.06; c.fillRect(bx, H * 0.88, nm / (2 * NX) * W * 0.92, 6); c.font = '600 ' + H * (nar ? 0.13 : 0.11) + 'px "IBM Plex Sans",sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText('1 nm', bx + nm / (2 * NX) * W * 0.92 + 14, H * 0.87); c.textAlign = 'right'; if (!nar) c.fillText('height of the needle', W * 0.96, H * 0.87); }); };
    }, { focus: [0, 0, 0.05], radius: 0.4, frame: nar ? [[-0.21, -0.12, -0.13], [0.21, 0.12, 0.345]] : [[-0.31, -0.12, small(g) ? -0.145 : -0.10], [0.31, 0.12, 0.345]], view: { theta: -Math.PI / 2, phi: 0.30 } });
    G.draw(g, S, sc, { bg: BG }); if (!sc) return; const nh = [S.nx * AU, -0.02, bump(S.nx) * AU + AU * 3.6 + 0.012], bk = nar ? [0.15, -0.115, -0.10] : [0.25, -0.115, -0.08], sp = feltSpan(S), ok = sp >= 4; G.handle(g, S, nh, 'tip', { r: 16 }); G.handle(g, S, bk, 'needle', { r: 12 }); const jw = [jawX(S, S.cal, MW, NX), 0.196, (nar ? 0.31 : 0.295) - 0.12 + MH * 0.86]; if (ok) G.handle(g, S, jw, 'jaw', { r: 13 });
    G.labels(g, S, [ok && !hitOf(S) && { at: [jw[0], 0.196, (nar ? 0.31 : 0.295) - 0.12 + 0.012], text: S.jawed ? (S.cal > Math.max(1, Math.round(S.cal)) ? 'a little back' : 'a little further') : 'slide to the next bump', side: 'b', r: 4, colour: RUNG }, sp < 1.5 && { at: nh, text: 'drag the needle along', side: 't', r: 18, colour: RUNG }, { at: bk, text: nar ? 'back' : 'tap: back to the blade', side: 'l', r: 14, colour: RUNG }]);
    const nb = Math.round(S.cal), hit = ok && nb >= 1 && Math.abs(S.cal - nb) < 0.09, one = (S.cal * 0.2884 / Math.max(1, nb)).toFixed(2); if (hit && !S.jawOn) S.log.felt = true; K0.header(g, hit ? (nb === 1 ? 'You measured it: a bump every ' + one + ' nm' : nb + ' bumps in ' + (S.cal * 0.2884).toFixed(2) + ' nm: one every ' + one + ' nm') : ok ? 'Bump, bump, bump. How far is it from one to the next?' : 'A flat piece of gold, felt with the finest needle there is', hit ? 'if gold were smooth all the way down, the line would be flat · each bump is one gold particle' : ok ? 'slide the yellow mark on the screen from the top of one bump to the next' : 'the needle ends in a single atom · bumps drawn taller than real');
  }
  DRAW.particles = (S, g) => (S.p.pv === 'needle' ? drawNeedle : drawCut)(S, g);
  /* ---- the dancing specks ---- */
  const VIEW = 36;                                                   // the round picture is 36 µm wide
  const SPOT = i => [VIEW * 0.92 * (hsh(i, 21) - 0.5), VIEW * 0.92 * (hsh(i, 22) - 0.5), 9 * (hsh(i, 23) - 0.5)];
  const TAGS = [[0, '#FFD54A'], [1, '#5FD3FF']], TAGAT = [[-6.5, 2.5, 0], [6, -3.5, 0]];
  function filmPaint(x, W, H, q, t, knock, done, note, big) {
    const R = reel(q), px = Math.min(W, H) * (big ? 0.92 : 0.97), u = px / VIEW, cx = px / 2 + W * 0.012, cy = H * 0.5, lamp = q.lamp / 100, f = Math.min(5 * FILM * FPS, Math.round(t * FPS)), kx = knock == null ? 0 : BR.knockAt(t - knock); x.fillStyle = '#05070B'; x.fillRect(0, 0, W, H);
    x.save(); x.beginPath(); x.arc(cx, cy, px / 2, 0, TAU); x.clip(); const b = 0.30 + 0.70 * lamp, bg = x.createRadialGradient(cx - px * 0.1, cy - px * 0.1, px * 0.1, cx, cy, px * 0.55), c1 = (r, g1, b1) => 'rgb(' + [r, g1, b1].map(v => Math.round(v * b)).join() + ')'; bg.addColorStop(0, c1(226, 236, 224)); bg.addColorStop(0.75, c1(196, 212, 204)); bg.addColorStop(1, c1(128, 146, 146)); x.fillStyle = bg; x.fillRect(0, 0, W, H);
    const at = (i, k) => { const s = i < 2 ? TAGAT[i] : SPOT(i), a = R.tr[i], w = v => ((v + VIEW * 0.75) % (VIEW * 1.5) + VIEW * 1.5) % (VIEW * 1.5) - VIEW * 0.75, free = i > 1; return [free ? w(s[0] + a[3 * k] + kx) : s[0] + a[3 * k] + kx, free ? w(s[1] + a[3 * k + 1]) : s[1] + a[3 * k + 1], clamp(s[2] + 0.35 * a[3 * k + 2], -7, 7)]; }, germ = q.slide === 'germs', col = { pollen: [120, 92, 30], stone: [84, 92, 104], soot: [22, 24, 28], germs: [40, 104, 70] }[q.slide];
    for (let i = 39; i >= 0; i--) { const P = at(i, f), X = cx + P[0] * u, Y = cy + P[1] * u, bl = Math.abs(P[2]) / 7, r = q.size / 2 * u * (1 + 0.55 * bl), al = 0.92 - 0.62 * bl; x.save(); x.translate(X, Y); if (germ) { const j = Math.max(0, f - 4), a = R.tr[i]; x.rotate(Math.atan2(a[3 * f + 1] - a[3 * j + 1], a[3 * f] - a[3 * j] || 1e-6)); x.scale(1.7, 0.62); } const gr = x.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.05, 0, 0, r * 1.25), k = (m, a) => 'rgba(' + col.map(v => Math.round(Math.min(255, v * m) * b)).join() + ',' + a + ')'; gr.addColorStop(0, k(1.9, al)); gr.addColorStop(0.55, k(1, al)); gr.addColorStop(clamp(0.82 - 0.25 * bl, 0.56, 0.9), k(0.55, al * 0.9)); gr.addColorStop(1, k(0.5, 0)); x.fillStyle = gr; x.beginPath(); x.arc(0, 0, r * 1.25, 0, TAU); x.fill(); x.restore(); }
    TAGS.forEach(([i, c]) => { x.strokeStyle = 'rgba(10,16,24,.65)'; x.lineJoin = 'round'; [[big ? 7 : 6, 'rgba(10,16,24,.55)'], [big ? 4 : 3, c]].forEach(([w, cc]) => { x.lineWidth = w; x.strokeStyle = cc; x.beginPath(); for (let k = 0; k <= f; k += 3) { const s = TAGAT[i], a = R.tr[i], sh = knock == null ? 0 : BR.knockAt(k / FPS - knock); x[k ? 'lineTo' : 'moveTo'](cx + (s[0] + a[3 * k] + sh) * u, cy + (s[1] + a[3 * k + 1]) * u); } x.stroke(); }); const e = at(i, f), s = TAGAT[i]; x.fillStyle = '#FFFFFF'; x.strokeStyle = '#0A1018'; x.lineWidth = 3; x.beginPath(); x.arc(cx + s[0] * u, cy + s[1] * u, big ? 9 : 7, 0, TAU); x.fill(); x.stroke(); x.strokeStyle = c; x.lineWidth = big ? 6 : 5; x.beginPath(); x.arc(cx + e[0] * u, cy + e[1] * u, q.size / 2 * u + 9, 0, TAU); x.stroke(); });
    x.fillStyle = '#0D1420'; x.fillRect(cx - 5 * u, cy + px * 0.405, 10 * u, H * 0.012); x.font = '700 ' + H * (big ? 0.085 : 0.060) + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'bottom'; x.fillText('10 µm', cx, cy + px * 0.398); x.restore(); x.strokeStyle = '#39434F'; x.lineWidth = 6; x.beginPath(); x.arc(cx, cy, px / 2, 0, TAU); x.stroke();
    const tx = cx + px / 2 + W * 0.022, tw = W - tx - W * 0.015; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; const F = (k, w) => { x.font = (w || 600) + ' ' + H * k + 'px "IBM Plex Sans",sans-serif'; }, k1 = big ? 1.55 : 1.12; x.fillStyle = '#8FA3C0'; F(0.050 * k1); note.forEach((s, i) => { x.fillStyle = i ? '#C9D4E3' : '#FFFFFF'; F((i ? 0.050 : 0.064) * k1, i ? 600 : 700); x.fillText(s, tx, H * (0.12 + i * 0.074 * k1), tw); }); x.fillStyle = '#7CF0B0'; F(big ? 0.125 : 0.110, 700); x.fillText(t.toFixed(1) + ' s', tx, H * (big ? 0.66 : 0.68), tw); if (done) { x.fillStyle = '#FFFFFF'; F(big ? 0.080 : 0.054); x.fillText(big ? 'strayed' : 'strayed, on average', tx, H * 0.785, tw); x.fillStyle = '#FFD36B'; F(big ? 0.125 : 0.110, 700); x.fillText(R.mean.toFixed(1) + ' µm', tx, H * 0.92, tw); }
  }
  const slideNote = q => [q.year ? 'sealed for a year' : { pollen: 'from pollen', stone: 'ground stone', soot: 'soot', germs: 'live germs' }[q.slide]].concat(q.year ? [{ pollen: 'from pollen', stone: 'ground stone', soot: 'soot', germs: 'germs' }[q.slide]] : []).concat([q.size + ' µm wide', q.Tw + ' °C' + (q.lamp < 100 ? ', dim' : '')]);
  function drawSpecks(S, g) {
    const p = S.p, K0 = kit(), G = G3(), nar = narrow(g), MX = nar ? 0 : 0.115, MW = nar ? 0.47 : 0.52, MH = nar ? 0.315 : 0.325, MZ = nar ? 0.200 : 0.070, TS = nar ? 0.104 : 0.066, TX = nar ? 0 : 0.115, TY = nar ? -0.165 : -0.115, si = SLK.indexOf(p.slide), run = S.go && S.tg > 0.4; S._nar = nar;
    const sc = G.scene(S, 'specks' + nar + small(g), K => {
      const A = window.A3_6C; K.lab({ w: nar ? 0.95 : 1.4, d: 0.8, at: [0, 0.03, 0], top: 'wood' }); const sx = nar ? -0.165 : -0.285, sco = A.scope(K, { at: [sx, nar ? -0.06 : -0.01, 0], rot: [0, 0, nar ? 0.3 : 0.45] }), mo = A.monitor(K, { at: [MX, 0.09, 0], w: MW, h: MH, z: MZ, px: 1300 }); if (nar) sco.scale.setScalar(0.62); const kk = nar ? 0.62 : 1; K.cable([[sx, -0.01 * kk + (nar ? -0.055 : 0), 0.342 * kk], [sx + 0.02, 0.05, 0.37 * kk], [sx + 0.07, 0.12, 0.25 * kk], [sx + 0.09, 0.15, 0.03], [MX - 0.10, 0.15, 0.006], [MX, 0.14, 0.02]], '#1C2026', { r: 0.0022 });
      const cd = nar ? null : A.card(K, nar ? 0.170 : 0.150, nar ? 0.052 : 0.044, [' '], { at: nar ? [-0.020, -0.085, 0] : [sx - 0.005, -0.150, 0] }), tr = A.slideTray(K, { at: [TX, TY, 0], names: SLK.map(k => SLN[k]), cols: SLK.map(k => SLC[k]), step: TS, big: nar }); const ml = K.group({ at: nar ? [0.150, -0.238, 0] : [-0.045, -0.172, 0], rot: [0, 0, 0.35] }); K.cyl(0.0042, 0.11, 'wood', { in: ml, at: [0, 0, 0.012], dir: [-1, 0, 0] }); K.lathe([[0, 0], [0.011, 0], [0.013, 0.003], [0.013, 0.033], [0.011, 0.036], [0, 0.036]], 'rubber', { in: ml, at: [0, 0.018, 0.012], dir: [0, -1, 0], m: { color: '#A5402F' } });
      return s => { const q = s.p, on = s.go && s.tg > 0.4, k = SLK.indexOf(q.slide); sco.lamp(q.lamp / 100); if (cd) { const nt = slideNote(q); cd.paint(nt.join(), (x, W, H) => { x.fillStyle = '#F4F1E6'; x.fillRect(0, 0, W, H); x.fillStyle = '#1D2530'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * 0.40 + 'px "IBM Plex Sans",sans-serif'; x.fillText({ pollen: 'from pollen', stone: 'ground stone', soot: 'soot', germs: 'live germs' }[q.slide] + (q.year ? ', a year old' : ''), W / 2, H * 0.29, W * 0.95); x.font = '600 ' + H * 0.36 + 'px "IBM Plex Sans",sans-serif'; x.fillText(nt.slice(-2).join(', '), W / 2, H * 0.74, W * 0.95); }); } sco.slide(SLC[q.slide]); tr.pick(k); const hit = s.knock == null ? 0 : clamp(1 - (s.ts - s.knock) / 0.25, 0, 1); ml.position.z = 0.035 * (hit > 0 ? Math.sin(Math.PI * hit) : 0); sco.position.x = sx + 0.002 * BR.knockAt(s.knock == null ? -1 : s.ts - s.knock) / 6;
        const F0 = on ? q : REFB, t = on ? s.ts : FILM; mo.paint([on, filmKey(F0), t.toFixed(3), s.knock, s.done].join(), (x, W, H) => filmPaint(x, W, H, F0, t, on ? s.knock : null, on ? s.done : true, (on ? ['YOUR FILM'] : ['FIRST FILM']).concat(slideNote(F0)), nar)); };
    }, { focus: [0, 0, 0.2], radius: 0.6, frame: nar ? [[-0.245, -0.255, -0.030], [0.245, 0.08, 0.535]] : [[-0.36, -0.19, small(g) ? -0.045 : 0], [0.385, 0.06, 0.405]], view: { theta: -Math.PI / 2, phi: nar ? 0.30 : 0.17 } });
    G.draw(g, S, sc, { bg: BG }); if (!sc) return; const sp = [TX + (si - 1.5) * TS, TY - 0.012, 0.040], ko = nar ? [0.140, -0.242, 0.02] : [-0.055, -0.175, 0.02], go = release(g, S, nar ? [-0.150, -0.085, 0.215] : [-0.285, -0.055, 0.322], nar ? 'film it' : 'tap: film it for 10 s', { side: nar ? 'l' : 't' });
    if (!run || S.done) G.handle(g, S, sp, 'slide', { r: nar ? 11 : 13 }); if (run && !S.done) G.handle(g, S, ko, 'knock', { r: 12 }); const dv = nar ? [0.120, 0.06, 0.160] : [MX + MW / 2 - 0.035, 0.085, MZ - 0.022]; const can = S.done && p.slide !== 'germs'; if (can) G.handle(g, S, dv, 'dive', { r: 12 });
    G.labels(g, S, [go, !run && !nar && { at: sp, text: small(g) ? 'another slide' : 'drag along the tray: another slide', side: 'b', r: 15, colour: RUNG }, run && !S.done && { at: ko, text: S.knock == null ? 'tap: knock the table' : 'knock again', side: 'l', r: 14, colour: RUNG }, can && { at: dv, text: nar || small(g) ? 'dive in' : 'tap: dive in beside one speck', side: nar || small(g) ? 'r' : 'l', r: 14, colour: RUNG }]);
    const R1 = reel(REFB), Rn = run && S.done ? reel(p) : null, r = Rn ? Rn.mean / R1.mean : 1, vd = p.slide === 'germs' ? 'The germs swam off in runs: ' + (Rn ? Rn.mean.toFixed(0) : '') + ' µm in 10 s' : r > 1.12 ? 'They danced more: ' + (Rn ? Rn.mean.toFixed(1) : '') + ' µm, against 3.7' : r < 0.9 ? 'They still danced, but less: ' + (Rn ? Rn.mean.toFixed(1) : '') + ' µm, against 3.7' : 'They danced just as much as the pollen specks';
    K0.header(g, !run ? 'Specks from pollen, in water. They never keep still' : S.done ? vd : S.knock != null && S.ts - S.knock < 2.5 ? 'A knock moves every speck the same way, together' : 'Follow the two ringed specks: do they go the same way?', !run ? 'white dot: where each ringed speck started · all specks kept in mid-water' : S.done ? 'distance from the start after 10 s, averaged over ' + (p.slide === 'germs' ? '200' : '1,600') + ' stretches' : S.knock == null ? 'real speed · tap the mallet to test the table' : 'then each goes its own way again');
  }
  /* beside one speck: a ball among round water particles that really hit it. The ball moves only by the sum of their pushes */
  function drawDive(S, g) {
    const K0 = kit(), G = G3(), nar = narrow(g), U1 = 0.020; let M = BOX.dive; if (!M) { M = BOX.dive = BR.diveNew({ seed: 3 }); M.way = []; } { const R = window.__R; if (!R || R.playing) { BR.diveStep(M, 12); M.way.push(M.ball.d.slice()); if (M.way.length > 1500) M.way.shift(); } } if (!M.push) M.push = [0, 0, 0]; const ps = M.ps = (M.ps || [0, 0, 0]).map((v, i) => v + (M.push[i] - v) * 0.12); S._nar = nar;
    const sc = G.scene(S, 'dive' + nar, K => {
      K.fluid('#0C2A44', '#1F5E82'); const L = M.L, R = M.ball.r, ball = K.sphere(R * U1, 'matt', { seg: 64, m: { color: '#A9ADB3', roughness: 0.95, bumpMap: K.tex.grainBump(), bumpScale: 0.6 } }), sw = K.swarm(M.N, 0.5 * U1, 'gloss', { seg: 14, m: { color: '#FFFFFF', roughness: 0.25 }, cast: false }), ar = K.arrow('#FFD54A', 0.0042, {}), A1 = new K.T.Color('#6FC0EE'), A2 = new K.T.Color('#FF9A5A'), C = new K.T.Color(); void L;
      return s => { const m = BOX.dive, l = m.L, b = m.ball, w = (v, k) => { let d = v - b.x[k]; d -= l[k] * Math.round(d / l[k]); return d; }; let n = 0; ball.material.color.set({ pollen: '#C9A64C', stone: '#A9ADB3', soot: '#4A5058', germs: '#6DB58A' }[s.p.slide]); ball.position.set(b.d[0] * U1, b.d[1] * U1, b.d[2] * U1); for (let i = 0; i < m.N; i++) { const x = w(m.x[3 * i], 0), y = w(m.x[3 * i + 1], 1), z = w(m.x[3 * i + 2], 2), d = Math.hypot(x, y, z); if (y < -0.6 && Math.hypot(x, z) < 5.4) continue; const h = clamp((b.r + 0.85 - d) / 0.35, 0, 1); sw.at(n, (x + b.d[0]) * U1, (y + b.d[1]) * U1, (z + b.d[2]) * U1, 1); sw.tint(n, C.copy(A1).lerp(A2, h)); n++; } sw.done(n);
        const f = m.ps, F = Math.hypot(f[0], f[2]); ar.visible = F > 0.4; if (F > 0.4) { const u = [f[0] / F, 0, f[2] / F], a = [b.d[0] * U1 - u[0] * 0.03, b.d[1] * U1 - b.r * U1 - 0.012, b.d[2] * U1 - u[2] * 0.03], q = Math.min(0.10, 0.02 + F * 0.0035); ar.set(a, [a[0] + u[0] * q, a[1], a[2] + u[2] * q]); } void s; };
    }, { focus: [0, 0, 0], radius: 0.3, frame: nar ? [[-0.125, -0.05, -0.125], [0.125, 0.05, 0.125]] : [[-0.17, -0.05, -0.118], [0.17, 0.05, 0.118]], view: { theta: -Math.PI / 2, phi: 0.10 }, env: 0.8 });
    G.draw(g, S, sc, { bg: '#0C2A44' }); if (!sc) return; const bk = nar ? [0.095, -0.06, -0.105] : [0.145, -0.06, -0.10]; G.handle(g, S, bk, 'dive', { r: 13 });
    G.labels(g, S, [{ at: bk, text: nar ? 'back' : 'tap: back to the bench', side: 'l', r: 15, colour: RUNG }, { at: [0.035, -0.07, 0.045], text: 'the speck', sub: nar ? '8 particles wide here' : 'a model 8 particles wide; a real one is about 3,000', side: 'r', r: 4 }]);
    { const R = window.__R, asks = R && R.wtOn && !R.wtShown; K0.header(g, asks ? 'Beside one speck, among particles of water' : 'Water particles batter the speck from every side', 'slowed about 450 billion times · yellow arrow: the push on the speck just now'); }
  }
  DRAW.brownian = (S, g) => (S.p.sv === 'dive' ? drawDive : drawSpecks)(S, g);
  /* ============================================================
     THE ATOM WINDOW'S BOXES — real moving atoms, kept between tabs. Solid, liquid and gas are three boxes made apart:
     a small box of atoms does not change state on cue, so the lab changes boxes when the argon in the tube has changed.
     ============================================================ */
  const BOX = {}, WINM = PH.WIN.map(v => v * 1e9);
  const boxOf = (key, T, gas) => BOX[key] || (BOX[key] = PH.boxNew({ state: key.slice(0, key.indexOf('-') < 0 ? 9 : key.indexOf('-')), T, gas: gas || 'ar', seed: 5 }));
  const prepBoxes = n => { const a = boxOf('solid', PH.LN2), b = boxOf('liquid', 85.5), c = a.ready ? b.ready ? null : b : a; if (c) PH.boxRun(c, n); };
  const readyBox = (key, T, gas) => { const M = boxOf(key, T, gas); while (!M.ready) PH.boxRun(M, 100); return M; };
  /* keep a box at the temperature of the thing it shows; a gas also takes more or less room */
  function tuneBox(M, T) { if (Math.abs(T - M.TK) < 0.004 * M.TK) return; if (M.state === 'gas') { const k = Math.cbrt(T / M.TK); if (Math.abs(k - 1) > 0.02) { const q = clamp(k, 0.98, 1.02); for (let i = 0; i < 3 * M.N; i++) { M.x[i] *= q; M.lx[i] *= q; } M.L = M.L.map(v => v * q); M.TK *= q * q * q; } else M.TK = T; const v = Math.sqrt(T / M.S.T / Math.max(1e-6, G6C2.md.T(M))); for (let i = 0; i < 3 * M.N; i++) M.v[i] *= clamp(v, 0.9, 1.1); } else M.TK = T; M.Ts = T / M.S.T; }
  /* atoms further back stand in deeper shade, so that the eye reads the depth */
  const SHADE = {}, shade = (c, u) => { const k = c + Math.round(clamp(u, 0, 1) * 8); if (SHADE[k]) return SHADE[k]; const n = parseInt(c.slice(1), 16), f = 1 - 0.62 * Math.round(clamp(u, 0, 1) * 8) / 8; return (SHADE[k] = 'rgb(' + [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v * f)).join() + ')'); };
  const STEPS = 4;                                                   // steps of the atoms' own clock for one picture
  const ARC = '#8E9BF0', ARC2 = '#7B88E6', HEC = '#F2B36B', TAG = '#FFD54A';

  /* ---- a balloon in the cold ---- */
  const LVL = 0.100, LIPZ = 0.300;
  const stateIn = S => { const B = S.B; return S.p.look === 'balloon' ? 'gas' : B.s > 0.03 ? 'solid' : B.l > 0.03 ? 'liquid' : 'gas'; };
  const TC = T => T - 273.15, spd = (gas, T) => RA.mean(gas, TC(T));
  /* the tube's tip through a lens: liquid and ice against a millilitre scale */
  function tubeLens(g, S, x, y, r, nar) {
    const c = g.ctx, B = S.B, q = G3().at(S, [S._bx, 0, LVL + S.hn + 0.006]), V = (B.V.liquid + B.V.solid) * 1e6; if (!q.ok) return; c.save(); c.strokeStyle = 'rgba(231,237,251,.75)'; c.lineWidth = 1.4; const a = Math.atan2(q.y - y, q.x - x); c.beginPath(); c.moveTo(x + r * Math.cos(a), y + r * Math.sin(a)); c.lineTo(q.x, q.y); c.stroke(); c.beginPath(); c.arc(q.x, q.y, nar ? 5 : 7, 0, TAU); c.stroke();
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); const bg = c.createRadialGradient(x, y, r * 0.2, x, y, r); bg.addColorStop(0, '#32465C'); bg.addColorStop(1, '#16202E'); c.fillStyle = bg; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    const w = r * 0.34, by = y + r * 0.62, up = r * 0.92, H = v => { const cap = 0.55 * w; return by - (v <= 0 ? 0 : cap * Math.min(1, v / 0.12) + (Math.max(0, v - 0.12) / 1.2) * up); }, tube = (k, top) => { c.beginPath(); c.moveTo(x - k, top); c.lineTo(x - k, by - k); c.arc(x, by - k, k, Math.PI, 0, true); c.lineTo(x + k, top); };
    if (V > 0.004) { const zt = H(V), zs = H(B.V.solid * 1e6); c.save(); tube(w, y - r * 1.2); c.clip(); const lg = c.createLinearGradient(x - w, 0, x + w, 0); lg.addColorStop(0, '#7FB2D8'); lg.addColorStop(0.35, '#CFE8F8'); lg.addColorStop(1, '#6FA3CC'); c.globalAlpha = 0.75; c.fillStyle = lg; c.fillRect(x - w, zt, 2 * w, by - zt); c.globalAlpha = 1; if (B.V.solid > 0) { const sg = c.createLinearGradient(x - w, 0, x + w, 0); sg.addColorStop(0, '#C9D8E4'); sg.addColorStop(0.35, '#FFFFFF'); sg.addColorStop(1, '#B4C6D6'); c.fillStyle = sg; c.fillRect(x - w, zs, 2 * w, by - zs); c.strokeStyle = 'rgba(120,150,180,.55)'; c.lineWidth = 1; for (let i = 0; i < 16; i++) { const u = x - w + 2 * w * hsh(i, 1), v = zs + (by - zs) * hsh(i, 2), d = r * 0.13; c.beginPath(); c.moveTo(u, v); c.lineTo(u + d * (hsh(i, 3) - 0.5) * 2, v + d * (hsh(i, 4) - 0.5) * 2); c.stroke(); } } c.fillStyle = 'rgba(255,255,255,.75)'; if (B.l > 0.02) c.fillRect(x - w, zt - 1, 2 * w, 2.2); c.restore(); }
    c.strokeStyle = 'rgba(235,245,255,.92)'; c.lineWidth = r * 0.045; tube(w + r * 0.03, y - r * 1.2); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = r * 0.05; c.beginPath(); c.moveTo(x - w * 0.6, y - r); c.lineTo(x - w * 0.6, by - w); c.stroke();
    c.fillStyle = c.strokeStyle = '#FFFFFF'; c.lineWidth = 1.6; c.font = '700 ' + (nar ? 11 : 13) + 'px "IBM Plex Sans",sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'left'; [0.5, 1].forEach(v => { const u = H(v); c.beginPath(); c.moveTo(x + w * 0.45, u); c.lineTo(x + w * 1.05, u); c.stroke(); c.fillText(v === 1 ? '1 mL' : '½', x + w * 1.22, u); });
    c.restore(); c.save(); c.strokeStyle = '#2B3340'; c.lineWidth = 6; c.beginPath(); c.arc(x, y, r + 2, 0, TAU); c.stroke(); c.strokeStyle = '#9AA6B5'; c.lineWidth = 1.5; c.stroke(); c.restore();
  }
  DRAW.phases = (S, g) => {
    const p = S.p, K0 = kit(), G = G3(), nar = narrow(g), B = S.B, BXX = nar ? -0.125 : -0.265, sd = nar ? -1 : -1, WX = nar ? 0.128 : 0.225, WW = nar ? 0.215 : 0.330, WZ = nar ? 0.392 : 0.300; S._nar = nar; S._bx = BXX;
    const cap = waiting(), stt = stateIn(S), key = stt === 'gas' ? 'gas-' + p.gas : stt; let M = null;
    if (!cap) { M = readyBox(key, B.T, p.gas); tuneBox(M, B.T); const R = window.__R; if (!R || R.playing) { PH.boxRun(M, STEPS); track(S, stt, M); } else if (!S.paths[stt]) track(S, stt, M); } if (!M || M.ready) prepBoxes(10);
    const sc = G.scene(S, 'balloon' + nar + small(g) + p.gas, K => {
      const A = window.A3_6C; K.lab({ w: nar ? 0.95 : 1.5, d: 0.85, at: [0, 0.03, 0], top: 'slate', room: 0.55 }); const dw = A.dewar(K, { at: [BXX, 0, 0], r: 0.082, h: LIPZ, z0: 0.026, level: LVL }); void dw;
      const rx = BXX + sd * 0.150; K.box([0.085, 0.15, 0.013], 'castIron', { at: [rx, 0.010, 0.0065], bevel: 0.003 }); K.cyl(0.0060, 0.62, 'chrome', { at: [rx, 0.010, 0.012] });
      const stp = K.group({ at: [rx, 0.010, 0] }); K.lathe([[0.0062, -0.006], [0.0125, -0.006], [0.0125, 0.006], [0.0062, 0.006]], 'plastic', { in: stp, m: { color: '#C8412F' } }); K.rod([0, -0.008, 0], [0, -0.022, 0], 0.0028, 'chrome', { in: stp }); const bt = A.balloonTube(K, { at: [BXX, 0, LVL], colour: p.gas === 'he' ? '#2F7FD6' : '#E0452F', side: sd, reach: 0.150, hook: 0.195 }), m = A.meter(K, 'IN THE TUBE', { at: nar ? [BXX + 0.030, -0.180, 0] : [BXX + 0.045, -0.190, 0], w: nar ? 0.205 : 0.180, h: nar ? 0.114 : 0.100 });
      const aw = A.atomWindow(K, { at: [WX, 0.02, WZ], w: WW, d: WW * PH.WIN[2] / PH.WIN[0], n: 800, base: 0, rim: nar ? 0.027 : 0.020 });
      const fall = K.puffs(38, { at: [BXX, 0, LIPZ - 0.004], spread: 0.088, rise: -0.27, size: 0.075, life: 5, alpha: 0.62, grow: 1.4 }), pool = K.puffs(22, { at: [BXX, -0.02, 0.012], spread: 0.17, rise: 0.015, size: 0.13, life: 7, alpha: 0.42, grow: 1.6, seed: 4 }), mist = K.puffs(16, { at: [BXX, 0, LVL + 0.004], spread: 0.045, rise: 0.17, size: 0.075, life: 4, alpha: 0.42, grow: 1.2, seed: 8 }), bub = K.swarm(60, 0.0016, 'glass', { m: { opacity: 0.6 }, seg: 8, order: 4 });
      K.lamp('#FFB98A', 0.10, { at: [BXX - 0.25, -0.35, 0.62] }); K.lamp('#8FC4FF', 0.05, { at: [BXX + 0.05, -0.16, 0.12] });
      return s => {
        const q = s.p, b = s.B; bt.position.z = LVL + s.hn; stp.position.z = LVL + q.h + 0.085 + 0.195 - 0.024; bt.set(b.V.gas * 1000, clamp((250 - b.T) / 160, 0, 1)); const v = (b.V.liquid + b.V.solid); bt.tube.fill(v > 1e-9 ? 0.0011 + 0.0045 * Math.min(1, v / 0.12e-6) + v / 1.45e-4 : 0, b.s > 0.5 ? '#F4F9FD' : '#BFE0F4', b.s > 0.02 ? 0.45 + 0.5 * b.s : 0.55);
        m.show('−' + Math.abs(TC(b.T)).toFixed(Math.abs(TC(b.T)) > 150 ? 1 : 0).replace(/^0$/, '0'), '°C', TC(b.T) > 0 ? '#FFB27A' : '#9AD0FF', ''); if (TC(b.T) >= -0.5) m.show(TC(b.T).toFixed(0), '°C', '#FFB27A', '');
        const warm = s.hn < 0.03 ? clamp((b.T - 78) / 100, 0, 1) + (b.g < 1 && b.T > 78 ? 0.4 : 0) : 0; fall.emit = 0.75 + 0.6 * Math.min(1, warm); fall.step(s.ta); pool.emit = 0.9; pool.step(s.ta); mist.emit = 0.8 + warm; mist.step(s.ta * (1 + 0.5 * warm)); const nb = Math.round(8 + 50 * Math.min(1, warm)); for (let i = 0; i < nb; i++) { const u = (hsh(i, 1) + s.ta * (0.5 + 0.6 * hsh(i, 2))) % 1, an = TAU * hsh(i, 3), r = s.hn < 0 ? 0.012 + 0.012 * hsh(i, 4) : 0.07 * hsh(i, 4); bub.at(i, BXX + r * Math.cos(an), r * Math.sin(an), 0.030 + (LVL - 0.032) * u, 0.7 + u); } bub.done(nb);
        aw.cap(!!s._cap); if (s._cap) aw.plate(' '); else { const W = s._win; aw.plate(W.text); aw.put(W.list); }
      };
    }, { focus: [0, 0, 0.25], radius: 0.6, frame: nar ? [[-0.29, -0.23, -0.035], [0.265, 0.05, 0.62]] : [[-0.44, -0.23, small(g) ? -0.040 : 0], [0.42, 0.05, 0.60]], view: { theta: -Math.PI / 2, phi: 0.13 } });
    S._cap = cap; if (!cap) { const k = WW / WINM[0], rad = (p.gas === 'he' && stt === 'gas' ? 0.128 : 0.165) * k, tg = tagOf(S, stt, M); S._win = { text: stt === 'gas' ? 'mostly empty: watch' : '4 nm wide', list: PH.inWindow(M).map(a => [(a.p[0] - WINM[0] / 2) * k, (a.p[2] - WINM[2] / 2) * k * 0.85, (a.p[1] - WINM[1] / 2) * k, rad, a.i === tg ? TAG : shade(p.gas === 'he' ? HEC : a.i % 3 ? ARC : ARC2, a.p[2] / WINM[2])]) }; S._n = S._win.list.length; }
    G.draw(g, S, sc, { bg: BG }); if (!sc) return;
    const hk = [BXX + sd * 0.110, 0, LVL + S.hn + 0.085 + 0.195]; G.handle(g, S, hk, 'lift', { r: 15 }); const seen = cap ? '' : { solid: 'argon ice', liquid: 'liquid argon', gas: Cap(PH.LJ[p.gas].name) + ' gas' }[stt];
    const VB = B.V.gas * 1e6, lk = p.look === 'tube' ? [BXX, -0.008, LVL + S.hn + 0.010] : [BXX, -0.04, LVL + S.hn + 0.085 + 0.055]; void lk;
    G.labels(g, S, [{ at: hk, text: S.ts <= 0 && S.hn > 0.2 ? (nar ? 'pull it down' : 'pull: lower it into the cold') : S.hn < 0.02 ? 'pull it up again' : 'lower or lift', side: 't', r: 18, colour: RUNG }, !nar && { at: [BXX + 0.045, -0.02, LVL + S.hn + 0.085 + Math.max(0.03, 0.10 * Math.cbrt(B.V.gas * 1000))], text: VB > 995 ? '1 litre of ' + PH.LJ[p.gas].name : VB < 3 ? 'no gas left' : VB.toFixed(0) + ' mL of gas', side: 'l', r: 16 }, !cap && { at: [WX, -0.06, WZ + WW / 2 + 0.012], text: nar ? seen : seen + (p.look === 'balloon' ? ' in the balloon' : ' in the tube'), side: 't', r: 4 }]);
    if (B.V.liquid + B.V.solid > 4e-9) { const r = nar || small(g) ? 46 : 60, q = G.at(S, nar ? [0.165, -0.10, 0.105] : [-0.062, -0.05, 0.150]); tubeLens(g, S, q.x, q.y, r, nar || small(g)); }
    const cond = B.V.liquid + B.V.solid, d = TC(B.T), Tt = '−' + Math.abs(d).toFixed(0) + ' °C'; void cond;
    K0.header(g, S.wet >= GOAL && B.l > 0.999 ? 'Challenge met: all liquid for five minutes' : B.t <= 0 ? 'A litre of ' + PH.LJ[p.gas].name + ', and a flask at −196 °C' : B.s > 0.999 ? 'The whole balloon is now ' + (B.V.solid * 1e6).toFixed(1) + ' mL of ice' : B.s > 0 ? (S.hn < 0.02 || PH.mistT(S.hn) < 83.8 ? 'The liquid is freezing' : 'The ice is melting') : B.l > 0.999 ? 'The whole balloon is now ' + (B.V.liquid * 1e6).toFixed(1) + ' mL of liquid' : B.l > 0 ? (PH.mistT(S.hn) < 87.3 ? 'The gas is turning to liquid' : 'The liquid is boiling away') : d > 19.5 ? 'It is all back: 1 litre again' : (S.hn < 0.1 ? (B.T < 78.6 ? 'Still a gas. It stopped shrinking at ' : 'The gas is shrinking: ') : 'The gas is spreading out: ') + VB.toFixed(0) + ' mL',
      B.t <= 0 ? 'liquid nitrogen boils at −196 °C · done by a trained adult with gloves and goggles' : (S.fast > 0 ? 'balloon ' + S.fast + ' times faster' : 'balloon at rest') + ', atoms 400 billion times slower · ' + (S.wet >= GOAL && !S.done ? 'now push it under and freeze it' : S.wet > 0.5 ? 'all liquid for ' + S.wet.toFixed(0) + ' of ' + GOAL + ' s' : B.t.toFixed(0) + ' s on the balloon’s clock'));
  };
  /* one atom is followed in each state; its way is kept for the graph */
  const tagOf = (S, stt, M) => { const P = S.paths[stt]; if (P && P.M === M && P.i != null) return P.i; return -1; };
  function track(S, stt, M) {
    let P = S.paths[stt]; const k = M.S.L * 1e9; if (!P || P.M !== M) { let best = 0, b = 1e9; if (M.state !== 'gas') PH.inWindow(M).forEach(a => { const d = Math.hypot(a.p[0] - WINM[0] / 2, a.p[1] - WINM[1] / 2, a.p[2] - 0.35); if (d < b) { b = d; best = a.i; } }); P = S.paths[stt] = { M, i: best, pts: [], n: 0 }; }
    if (M.state === 'gas') { const L1 = PH.inWindow(M), at = L1.find(a => a.i === P.i); if (!at && L1.length) { P.i = L1[0].i; P.pts = []; } if (at) P.pts.push(at.p.slice(0, 2)); }
    else if (P.n++ % 2 === 0) { const a = PH.at(M, P.i); if (!P.o) P.o = a; P.pts.push([(a[0] - P.o[0]) * k, (a[1] - P.o[1]) * k]); } if (P.pts.length > 900) P.pts.shift();
  }
  /* ---- the atom race ---- */
  const GCOL = { he: HEC, ne: '#7ED9A6', ar: ARC, xe: '#D487E8' }, NSL = 12, SLW = 0.0225, BALL = 0.0050;
  const topSpeed = S => { const m = Math.max(RA.mean(S.p.gA, TA), RA.mean(S.p.gB, S.p.TB)); return [600, 1200, 1500, 1800, 2400, 3000, 3600, 4800, 6000].find(v => v >= 2.1 * m) || 6000; };
  /* the lanes' places; on a phone each rack stands under the end of its tunnel */
  const RACE = nar => nar ? { x0: -0.215, lane: [{ y: -0.12, z: 0 }, { y: 0.10, z: 0.300 }], rack: L1 => [0.115, L1.y - 0.075, L1.z + 0.074], frame: [[-0.385, -0.24, -0.030], [0.395, 0.0, 0.535]] } : { x0: -0.360, lane: [{ y: -0.12, z: 0 }, { y: 0.10, z: 0.235 }], rack: L1 => [0.262, L1.y - 0.010, L1.z + 0.060], frame: [[-0.53, -0.2, -0.015], [0.54, 0.0, 0.44]] };
  function drawRace(S, g) {
    const p = S.p, K0 = kit(), G = G3(), nar = narrow(g), Y = RACE(nar), Q = lanesOf(S), mx = topSpeed(S), ot = 0.112; S._nar = nar;
    const sc = G.scene(S, 'race' + nar, K => {
      const A = window.A3_6C; K.lab({ w: nar ? 1.15 : 1.6, d: 0.85, at: [0, 0.06, 0], top: 'wood' }); const up = Y.lane[1].z; K.box([nar ? 1.0 : 1.32, 0.20, 0.018], 'laminate', { at: [0, Y.lane[1].y + 0.01, up - 0.009], bevel: 0.003 }); [-1, 1].forEach(q => K.box([0.02, 0.19, up - 0.018], 'laminate', { at: [q * (nar ? 0.485 : 0.645), Y.lane[1].y + 0.01, (up - 0.018) / 2], bevel: 0.003 }));
      const L1 = Y.lane.map((l, i) => { const ov = A.gasOven(K, { at: [Y.x0 - 0.098, l.y, l.z], lo: -150, hi: 500, fixed: i === 0, plain: nar }), tu = A.tunnel(K, { at: [Y.x0, l.y, l.z + ot], len: TUN, z: ot }), R = Y.rack(l), rk = A.slots(K, { at: R, n: NSL, w: SLW, h: nar ? 0.150 : 0.165, lab: nar ? 0.066 : 0.054 }), sw = K.swarm(DRAWN, BALL, 'gloss', { seg: 14 }), me = K.sphere(BALL * 1.35, 'gloss', { m: { color: TAG, emissive: TAG, emissiveIntensity: 0.35 } }); return { ov, tu, rk, R, sw, me }; }); void L1;
      return s => {
        const q = s.p, W = lanesOf(s), m = topSpeed(s), op = s.go ? clamp(s.tg / 0.3, 0, 1) : 0;
        L1.forEach((o, i) => {
          const V = i ? W.B : W.A, l = Y.lane[i], T = i ? q.TB : TA, gas = i ? q.gB : q.gA; o.ov.set(T, RA.GAS[gas].name.toUpperCase(), s.ta, RA.mean(gas, T) / 700); o.ov.colour(GCOL[gas]); o.tu.gate(op); o.rk.label(m, 'speed (m/s)', nar); o.sw.material.color.set(GCOL[gas]);
          const tall = new Array(NSL).fill(0); for (let k = 0; k < DRAWN; k++) tall[Math.min(NSL - 1, Math.floor(V.v[k] / m * NSL))]++; const pit = Math.min(BALL * 1.86, ((nar ? 0.150 : 0.165) - 2 * BALL) / Math.max(1, Math.ceil(Math.max(...tall) / 2) - 1)), cnt = new Array(NSL).fill(0), ord = Array.from({ length: DRAWN }, (_, k) => k).sort((a, b) => V.v[b] - V.v[a]); let n = 0; o.me.visible = !!s.go;
          ord.forEach(k => { const v = V.v[k], t = s.go ? s.ts / W.slow * v : 0, bin = Math.min(NSL - 1, Math.floor(v / m * NSL)), tr = TUN / v * W.slow, wy = l.y + 0.022 * (hsh(k, 1) - 0.5) * 2, wz = l.z + ot + 0.022 * (hsh(k, 2) - 0.5) * 2; let P;
            if (!s.go) return; if (t < TUN) P = [Y.x0 + t, wy, wz]; else { const c = cnt[bin]++, u = clamp((s.ts - tr) / 0.45, 0, 1), e = u * u * (3 - 2 * u), tx = o.R[0] + (bin + (c % 2 ? 0.74 : 0.27)) * SLW, tz = o.R[2] + BALL + Math.floor(c / 2) * pit, ty = o.R[1] + 0.008; P = [lerpN(Y.x0 + TUN, tx, Math.min(1, u * 1.4)), lerpN(wy, ty, e), lerpN(wz + 0.05 * Math.sin(Math.PI * u) * 1, tz, u * u)]; }
            if (k === 0) o.me.position.set(P[0], P[1] - 0.002, P[2]); else o.sw.at(n++, P[0], P[1], P[2], 1); }); o.sw.done(n);
        });
      };
    }, { focus: [0, 0, 0.2], radius: 0.7, frame: Y.frame, view: { theta: -Math.PI / 2, phi: 0.16 } });
    G.draw(g, S, sc, { bg: BG }); if (!sc) return; const OV = Y.lane[1], kn = [Y.x0 - 0.098 - 0.066 + 0.132 * (p.TB + 150) / 650, OV.y - 0.0758, OV.z + 0.0587]; G.handle(g, S, kn, 'oven', { r: nar ? 11 : 13 });
    const go = release(g, S, [Y.x0 + 0.02, Y.lane[1].y - 0.04, Y.lane[1].z + ot + 0.02], 'tap: open both gates', { side: 't' }), lead = (V, i) => { const l = Y.lane[i], x = S.ts / Q.slow * V.v[0]; return x < TUN ? { at: [Y.x0 + x, l.y, l.z + ot + 0.006], text: i ? 'your atom in B' : 'your atom in A', side: 't', r: 9, colour: '#FFE79A' } : null; }, enough = racePts(S).length >= 3, GP = nar ? [Y.x0 - 0.10, -0.235, 0.004] : [Y.x0 + 0.30, -0.18, 0.004];
    if (S.done) G.handle(g, S, GP, 'graph', { r: 12 });
    G.labels(g, S, [go, !S.go && !nar && { at: kn, text: 'slide: how hot is oven B?', side: 'b', r: 16, colour: RUNG }, S.go && !S.done && S.ts > 0.3 && !nar && lead(Q.A, 0), S.go && !S.done && S.ts > 0.3 && !nar && lead(Q.B, 1), S.done && { at: GP, text: enough ? 'tap: your graph is ready' : 'tap: see your graph', side: 'r', r: 14, colour: RUNG }]);
    const an = RA.answer({ gas: p.gA, Tc: TA }, { gas: p.gB, Tc: p.TB }), f = v => v.toFixed(0) + ' m/s', w = i => Math.round(100 * (i ? 1 - RA.beats(p.gA, TA, p.gB, p.TB) : RA.beats(p.gA, TA, p.gB, p.TB))); void an; void w; void mx;
    const nm = p.gA === p.gB ? RA.GAS[p.gA].name + ' at 20 °C and at ' + deg(p.TB) : RA.GAS[p.gA].name + ' at 20 °C, ' + RA.GAS[p.gB].name + ' at ' + deg(p.TB);
    K0.header(g, !S.go ? 'Two ovens, two empty tunnels: ' + nm : !S.done ? 'The gates are open: who arrives first?' : 'Average speed: ' + f(Q.A.mean) + ' in A, ' + f(Q.B.mean) + ' in B', !S.go ? 'slide oven B, then open the gates · atoms are drawn far too big' : !S.done ? 'atoms slowed ' + Q.slow.toLocaleString('en-US') + ' times' : S.ts < Q.last - 0.1 ? 'the last few are still flying' : S.log.duel && p.gA === p.gB ? 'the cooler lane’s gold atom has won ' + S.log.duel.cold + ' of ' + S.log.duel.n + (S.log.duel.n === 1 ? ' race' : ' races') : 'averages of 4,000 atoms in each lane');
  }
  /* the graph on an easel: average movement energy of one atom against temperature, and a ruler to lay through the points */
  const GXT = [-400, 550], GYT = [0, 3], gu = T => 0.12 + 0.85 * (T - GXT[0]) / (GXT[1] - GXT[0]), gv = y => 0.17 + 0.74 * y / 3;
  function racePaper(x, W, H, S) {
    const X = T => gu(T) * W, Y = y => (1 - gv(y)) * H, F = (k, w) => { x.font = (w || 600) + ' ' + H * k + 'px "IBM Plex Sans",sans-serif'; }, big = S._nar; x.fillStyle = '#F7F5EE'; x.fillRect(0, 0, W, H); x.strokeStyle = '#DCE3EA'; x.lineWidth = 2; for (let T = -300; T <= 500; T += 50) { x.beginPath(); x.moveTo(X(T), Y(0)); x.lineTo(X(T), Y(3)); x.stroke(); } for (let y = 0; y <= 3; y += 0.25) { x.beginPath(); x.moveTo(X(-400), Y(y)); x.lineTo(X(550), Y(y)); x.stroke(); }
    x.strokeStyle = '#28303B'; x.lineWidth = 6; x.beginPath(); x.moveTo(X(-400), Y(3)); x.lineTo(X(-400), Y(0)); x.lineTo(X(550), Y(0)); x.stroke(); x.fillStyle = '#1D2530'; x.textBaseline = 'middle'; x.textAlign = 'center'; F(big ? 0.056 : 0.046, 700); (big ? [-300, -100, 100, 300, 500] : [-300, -200, -100, 0, 100, 200, 300, 400, 500]).forEach(T => x.fillText((T < 0 ? '−' : '') + Math.abs(T), X(T), H * 0.880)); x.textAlign = 'right'; [0, 1, 2, 3].forEach(y => x.fillText(y, X(-400) - W * 0.014, Y(y))); F(big ? 0.052 : 0.044, 600); x.textAlign = 'right'; x.fillText('temperature (°C)', X(550), H * 0.955); x.textAlign = 'left'; x.fillText(big ? 'movement energy of one atom' : 'average movement energy of one atom (1 = at 20 °C)', X(-400) - W * 0.03, H * 0.048);
    racePts(S).forEach(q => { x.fillStyle = { he: '#D9822B', ne: '#2F9E68', ar: '#4B57D6', xe: '#A544C0' }[q.gas]; x.beginPath(); x.arc(X(q.T), Y(q.y), H * 0.016, 0, TAU); x.fill(); x.strokeStyle = '#FFFFFF'; x.lineWidth = 4; x.stroke(); F(big ? 0.050 : 0.040, 700); x.textAlign = 'left'; });
    const gs = [...new Set(racePts(S).map(q => q.gas))]; F(big ? 0.050 : 0.042, 700); x.textAlign = 'left'; gs.forEach((k, i) => { x.fillStyle = { he: '#D9822B', ne: '#2F9E68', ar: '#4B57D6', xe: '#A544C0' }[k]; x.fillText('● ' + RA.GAS[k].name, X(-375), Y(2.72) + i * H * 0.062); });
  }
  function drawRaceGraph(S, g) {
    const K0 = kit(), G = G3(), nar = narrow(g), BW = nar ? 0.40 : 0.62, BH = nar ? 0.34 : 0.36; S._nar = nar;
    const sc = G.scene(S, 'raceG' + nar, K => {
      const A = window.A3_6C; K.lab({ w: 1.5, d: 0.8, top: 'wood' }); const ez = A.easel(K, { at: [0, 0.06, 0], w: BW, h: BH, z: 0.040, px: 1700 }), hs = 0.004, ru = K.group({ in: ez.board });
      K.box([1, 0.0022, 0.026], 'glass', { in: ru, at: [0, -hs, 0.013], bevel: 0, m: { opacity: 0.20, color: '#CFE6F2' } }); K.box([1, 0.0008, 0.0016], 'gloss', { in: ru, at: [0, -hs - 0.0012, 0], bevel: 0, m: { color: '#C4211B' }, cast: false }); K.box([1, 0.0006, 0.0006], 'plastic', { in: ru, at: [0, -hs - 0.0012, 0.026], bevel: 0, m: { color: '#5E6B7A' }, cast: false });
      return s => { const R = s.log.rul; ez.paint(JSON.stringify(racePts(s)), (x, W, H) => racePaper(x, W, H, s)); const a = ez.local(gu(RX[0]), gv(R[0]), 0), b = ez.local(gu(RX[1]), gv(R[1]), 0), dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz); ru.position.set((a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2); ru.rotation.y = -Math.atan2(dz, dx); ru.scale.x = l + 0.03; s._gAt = (T, y) => ez.at(gu(T), gv(y), 0.006); s._r0 = s._gAt(RX[0], R[0]); s._r1 = s._gAt(RX[1], R[1]); };
    }, { focus: [0, 0, 0.2], radius: 0.6, frame: [[-BW / 2 - 0.02, -0.125, -0.012], [BW / 2 + 0.02, 0.08, BH + 0.075]], view: { theta: -Math.PI / 2, phi: 0.16 } });
    G.draw(g, S, sc, { bg: BG }); if (!sc) return; G.handle(g, S, S._r0, 'r0', { r: 13 }); G.handle(g, S, S._r1, 'r1', { r: 13 }); const bk = [BW / 2 - 0.03, -0.10, 0.004]; G.handle(g, S, bk, 'race', { r: 12 });
    const P = racePts(S), z = rulerZero(S), ok = rulerFits(S), sp = P.length ? P[P.length - 1].T - P[0].T : 0, on = z != null && z > -345 && z < 545;
    G.labels(g, S, [{ at: bk, text: 'tap: back to the race', side: 'l', r: 14, colour: RUNG }, P.length >= 2 && on && { at: S._gAt(z, 0), text: 'no movement at ' + deg(z), sub: ok ? null : 'if your ruler were right', side: z < 0 ? 'r' : 'l', r: 12, colour: ok ? '#A8F0B8' : null }]);
    K0.header(g, P.length < 2 ? 'Race first: each oven setting gives one point' : ok ? 'Your ruler says: all movement would stop at ' + deg(z) : P.length < 3 || sp < 200 ? P.length + ' points so far. Race at ' + (sp < 200 && P.length >= 3 ? 'temperatures further apart' : 'another temperature') : 'Lay the ruler’s red edge through your points', P.length < 2 ? 'the average movement energy of an atom, against the temperature' : ok ? 'nothing can be colder than that · scientists find −273 °C' : 'drag the two gold rings · every point is the average of 4,000 atoms');
  }
  DRAW.temperature = (S, g) => (S.p.tv === 'graph' ? drawRaceGraph : drawRace)(S, g);
  /* ---- two ice penguins ---- */
  const MUG = { x: -0.175, r: Math.sqrt(IC.VESSEL.mug.area / Math.PI), h: 0.112 }, BWL = { x: 0.130, r: Math.sqrt(IC.VESSEL.bowl.area / Math.PI), h: 0.164 }, FLOOR = 0.010, UP = 0.182;
  /* how deep the water stands, m, with `ice` kg of penguin in it; V: litres poured in */
  const deepOf = (ves, V, ice, inn) => { const A = Math.PI * ves.r * ves.r, w = (V + IC.ICE - ice) / 1000, w0 = V / 1000; if (!inn) return w0 / A; const f = Math.cbrt(ice / IC.ICE), tall = IC.TALL * f, foot = f ? ice / IC.RHOI / tall : 0; return Math.min(w / (A - foot), w / A + ice / 1000 / A); };
  const dropOf = S => !S.go ? 0 : clamp((S.tg - 0.2) / 1.1, 0, 1), ease = u => u * u * (3 - 2 * u);
  /* a board behind the bench: how much water against how warm, one mark for each water the student has tried */
  function iceBoard(S, x, W, H, big, dark) {
    const I = iceOf(S), p = S.p, L0 = W * 0.115, R0 = W * 0.97, T0 = H * 0.13, B0 = H * (big ? 0.745 : 0.80), X = v => L0 + v / 100 * (R0 - L0), Y = v => B0 - v / 3.2 * (B0 - T0), F = (k, w) => { x.font = (w || 600) + ' ' + H * k + 'px "IBM Plex Sans",sans-serif'; };
    x.fillStyle = '#F7F5EE'; x.fillRect(0, 0, W, H); const u1 = dark ? 0.4 : 1; x.strokeStyle = '#D9E0E7'; x.lineWidth = 2 * u1; for (let v = 0; v <= 100; v += 10) { x.beginPath(); x.moveTo(X(v), T0); x.lineTo(X(v), B0); x.stroke(); } for (let v = 0; v <= 3; v += 0.5) { x.beginPath(); x.moveTo(L0, Y(v)); x.lineTo(R0, Y(v)); x.stroke(); }
    if (S.done) [[p.bV, p.bT, '#2E86D8'], [p.mV, p.mT, '#E0662A']].forEach(([V, T, c]) => { x.fillStyle = rgba(c, 0.30); x.fillRect(L0, Y(V), X(T) - L0, B0 - Y(V)); x.strokeStyle = c; x.lineWidth = 5 * u1; x.strokeRect(L0, Y(V), X(T) - L0, B0 - Y(V)); });
    x.strokeStyle = '#28303B'; x.lineWidth = 5 * u1; x.beginPath(); x.moveTo(L0, T0 * 0.8); x.lineTo(L0, B0); x.lineTo(R0, B0); x.stroke(); x.fillStyle = '#1D2530'; x.textBaseline = 'middle'; x.textAlign = 'center'; F(big ? 0.110 : 0.080, 700); [20, 40, 60, 80].forEach(v => x.fillText(v, X(v), B0 + H * 0.055)); x.textAlign = 'right'; [1, 2, 3].forEach(v => x.fillText(v, L0 - W * 0.012, Y(v)));
    F(big ? 0.110 : 0.080, 600); x.textAlign = 'right'; x.fillText('temperature (°C)', X(72), H * 0.945); x.textAlign = 'left'; x.fillText('litres', W * 0.012, H * 0.065);
    F(big ? 0.110 : 0.082, 700); x.textAlign = 'center'; const used = []; S.log.ice.slice(-10).forEach(q => { const u = X(q.T), v = Y(q.V), k = H * 0.030; if (q.left < 5) { x.strokeStyle = '#1F8F4E'; x.lineWidth = 8 * u1; x.beginPath(); x.moveTo(u - k, v - k); x.lineTo(u + k, v + k); x.moveTo(u + k, v - k); x.lineTo(u - k, v + k); x.stroke(); } else { x.fillStyle = '#B8412E'; x.beginPath(); x.arc(u, v, k, 0, TAU); x.fill(); x.fillStyle = '#7C2A1D'; const t = q.left.toFixed(0) + ' g', tw = x.measureText(t).width / 2 + 6, th = H * (big ? 0.055 : 0.042), P1 = [[0, -H * 0.080], [-tw - k * 1.6, 0], [tw + k * 1.6, 0], [0, H * 0.080], [-tw, -H * 0.085], [tw, H * 0.085]].map(([a, b]) => [clamp(u + a, L0 + tw, R0 - tw), clamp(v + b, T0, B0 - th)]), ok = P1.find(([a, b]) => used.every(z => Math.abs(z[0] - a) > z[2] + tw || Math.abs(z[1] - b) > z[3] + th) && S.log.ice.every(z => z === q || Math.abs(X(z.T) - a) > tw + k || Math.abs(Y(z.V) - b) > th + k)); if (ok) { used.push([ok[0], ok[1], tw, th]); x.fillText(t, ok[0], ok[1]); } } });
    if (!S.log.ice.length) { F(big ? 0.095 : 0.080, 600); x.fillStyle = '#5B6675'; x.textAlign = 'center'; x.fillText('Each water you', (L0 + R0) / 2, H * 0.42, R0 - L0); x.fillText('try goes here', (L0 + R0) / 2, H * 0.53, R0 - L0); } else { F(big ? 0.088 : 0.070, 600); x.textAlign = 'right'; x.fillStyle = '#1F8F4E'; x.fillText('✕ gone', R0 - W * 0.01, T0 * 0.55); x.fillStyle = '#B8412E'; x.fillText('● some left', R0 - W * (dark ? 0.18 : 0.19), T0 * 0.55); }
    void I;
  }
  DRAW.total = (S, g) => {
    const p = S.p, K0 = kit(), G = G3(), nar = narrow(g), I = iceOf(S), dn = ease(dropOf(S)) * (1 - ease(S.lift)), a = rowT(I.m.rows, S.ts), b = rowT(I.b.rows, S.ts); S._nar = nar;
    const CY = -0.170, CW = nar ? 0.262 : 0.225, MX = nar ? -0.145 : MUG.x, BX = nar ? 0.135 : BWL.x;
    const sc = G.scene(S, 'ice' + nar + small(g), K => {
      const A = window.A3_6C; K.lab({ w: nar ? 1.1 : 1.6, d: 0.9, at: [0, 0.02, 0], top: 'wood' });
      const ves = [[MX, MUG], [BX, BWL]].map(([x, V]) => { const q = K.group({ at: [x, 0, 0] }); const v = K.vessel([[0, FLOOR], [V.r * 0.94, FLOOR], [V.r, FLOOR + 0.006], [V.r, V.h]], { in: q, t: 0.0010, m: { opacity: 0.05 }, lip: false }); const R = V.r + 0.007; K.lathe([[0, 0], [R * 0.96, 0], [R, 0.004], [R, V.h - 0.003], [R - 0.002, V.h + 0.0015], [V.r + 0.001, V.h]], 'glass', { in: q, order: 5, m: { opacity: 0.07 } }); K.tube(Array.from({ length: 30 }, (_, i) => [(R - 0.003) * Math.cos(i / 30 * TAU), (R - 0.003) * Math.sin(i / 30 * TAU), V.h]), 0.0016, 'glass', { in: q, closed: true, steps: 90, seg: 8, order: 6, m: { opacity: 0.4 } }); return v; });
      K.tube([[MX - MUG.r - 0.005, 0, 0.090], [MX - MUG.r - 0.032, 0, 0.084], [MX - MUG.r - 0.034, 0, 0.044], [MX - MUG.r - 0.005, 0, 0.032]], 0.0052, 'glass', { m: { opacity: 0.30 }, order: 5, steps: 50 });
      // the frame, its cord and the bar that carries both cradles
      const X0 = MX - 0.10, X1 = BX + 0.125, top = 0.425; [[X0], [X1]].forEach(([x]) => { K.box([0.060, 0.15, 0.012], 'castIron', { at: [x, 0.055, 0.006], bevel: 0.003 }); K.cyl(0.0055, top, 'chrome', { at: [x, 0.055, 0.010] }); }); K.rod([X0 - 0.012, 0.055, top], [X1 + 0.012, 0.055, top], 0.0055, 'chrome');
      const bar = K.group(), xm = (MX + BX) / 2; K.rod([MX - 0.050, 0, 0], [BX + 0.050, 0, 0], 0.0042, 'aluminium', { in: bar }); K.box([0.030, 0.014, 0.018], 'plastic', { in: bar, at: [xm, 0, 0.004], m: { color: '#2F6FB3' }, bevel: 0.002 });
      const HC = 0.155, cr = [MX, BX].map(x => A.cradle(K, { in: bar, at: [x, 0, -HC], r: 0.0375, h: HC })); const CX = nar ? 0.212 : 0.234, cords = [-CX, CX].map(q => K.cyl(0.0009, 1, 'plastic', { at: [xm + q, 0, 0], m: { color: '#E9E3D2' }, bevel: 0 })); K.rod([xm - CX - 0.006, 0, 0], [xm + CX + 0.006, 0, 0], 0.0040, 'aluminium', { in: bar }); [-CX, CX].forEach(q => { K.lathe([[0.004, 0], [0.011, 0.001], [0.009, 0.005], [0.011, 0.009], [0.004, 0.010]], 'brass', { at: [xm + q - 0.005, 0.004, top - 0.016], dir: [1, 0, 0] }); K.rod([xm + q, 0.055, top], [xm + q, 0.0, top], 0.0032, 'chrome'); });
      const pg = [MX, BX].map((x, i) => A.penguin(K, { at: [x, 0, 0], rot: [0, 0, i ? -0.45 : 0.45], tall: IC.TALL }));
      const str = [[MX, MUG], [BX, BWL]].map(([x, V], i) => A.stirrer(K, { at: [x + V.r - 0.0095, 0.018, V.h + 0.004], deep: V.h - 0.024, out: 0.011, big: i ? 1.5 : 1 }));
      const con = [['°C', MX], ['°C', BX]].map(([t, x]) => A.console(K, { at: [x, CY, 0], w: CW, title: t, max: 124, step: 50, small: 10, huge: true }));
      const bd = K.group({ at: [xm, 0.13, nar ? 0.186 : 0.190], rot: [-0.06, 0, 0] }), BW = nar ? 0.40 : 0.44, BH = nar ? 0.225 : 0.225; K.box([BW + 0.018, 0.010, BH + 0.018], 'plastic', { in: bd, at: [0, 0.006, BH / 2], m: { color: '#2B3444' }, bevel: 0.003 }); [-1, 1].forEach(q => K.rod([q * BW * 0.36, 0.012, BH * 0.8], [q * BW * 0.36, 0.020, nar ? -0.181 : -0.185], 0.0045, 'steel', { in: bd })); const scn = K.screen(BW, BH, { in: bd, at: [0, 0, BH / 2], rot: [Math.PI / 2, 0, 0], px: 1100, lit: false, receive: false });
      const steam = K.puffs(16, { at: [MX, 0, MUG.h], spread: 0.022, rise: 0.12, size: 0.034, alpha: 0.26 }), dr = K.swarm(8, 0.0016, 'liquid', { m: { opacity: 0.8 }, seg: 10 });
      return s => {
        const q = s.p, J = iceOf(s), d = ease(dropOf(s)) * (1 - ease(s.lift)), r = [rowT(J.m.rows, s.ts), rowT(J.b.rows, s.ts)], zb = lerpN(UP, FLOOR + 0.004, d); bar.position.z = zb + HC; cords.forEach(c => { c.position.z = zb + HC; c.scale.z = Math.max(0.001, top - 0.02 - zb - HC); });
        [[MUG, q.mV, 0], [BWL, q.bV, 1]].forEach(([V, vol, i]) => { const ice = r[i].ice, f = Math.cbrt(ice / IC.ICE), dp = lerpN(deepOf(V, vol, IC.ICE, false), deepOf(V, vol, ice, true), d); ves[i].fill(FLOOR + dp, '#8CC4E4', 0.34); const zs = FLOOR + dp - 0.917 * IC.TALL * f; pg[i].set(s.done && !(i ? J.b : J.m).end ? 0 : f); pg[i].position.z = zb + 0.001 + (d > 0.99 ? Math.max(0, zs - zb) : 0); str[i].turn(s.ta * 9 + i); });
        con[0].show((s.done ? J.fm.T : r[0].T).toFixed(0), '°C', ''); con[1].show((s.done ? J.fb.T : r[1].T).toFixed(0), '°C', ''); con[0].set(q.mT); con[1].set(q.bT);
        steam.emit = clamp((r[0].T - 45) / 50, 0, 1); steam.step(s.ta); let n = 0; if (d < 0.02) for (let i = 0; i < 6; i++) { const u = (s.ta * 0.35 + hsh(i, 2)) % 1, x = i % 2 ? BX : MX; if (u < 0.35) dr.at(n++, x + 0.03 * (hsh(i, 5) - 0.5), 0.02 * (hsh(i, 6) - 0.5) - 0.01, zb - 1.3 * u * u, 1); } dr.done(n);
        bd.visible = !!s.done && d > 0.9; if (bd.visible) scn.paint(JSON.stringify([s.log.ice, s.done && [q.mV, q.mT, q.bV, q.bT]]), (x, W, H) => iceBoard(s, x, W, H, true));
      };
    }, { focus: [0, 0, 0.18], radius: 0.6, frame: nar ? [[-0.275, -0.22, -0.035], [0.275, 0.05, 0.445]] : [[-0.335, -0.20, small(g) ? -0.030 : 0.012], [0.290, 0.05, 0.412]], view: { theta: -Math.PI / 2, phi: 0.24 } });
    G.draw(g, S, sc, { bg: BG }); if (!sc) return; const set = !S.go, lv = [[MX - MUG.r * 0.87, -MUG.r * 0.5, FLOOR + deepOf(MUG, p.mV, IC.ICE, false)], [BX + BWL.r * 0.87, -BWL.r * 0.5, FLOOR + deepOf(BWL, p.bV, IC.ICE, false)]], kn = [knobAt([MX, CY, 0], CW, p.mT / 124), knobAt([BX, CY, 0], CW, p.bT / 124)];
    if (set) { G.handle(g, S, lv[0], 'lvM', { r: 12 }); G.handle(g, S, lv[1], 'lvB', { r: 12 }); G.handle(g, S, kn[0], 'tpM', { r: 11 }); G.handle(g, S, kn[1], 'tpB', { r: 11 }); }
    const bz = lerpN(UP, FLOOR + 0.004, dn) + 0.159, up = [(MX + BX) / 2, -0.008, bz]; if (S.go && S.ts > 0) G.handle(g, S, up, 'out', { r: 13 });
    const go = release(g, S, [(MX + BX) / 2, -0.008, UP + 0.159], 'tap: lower them both'), gr = r => S.done && !(r === b ? I.b : I.m).end || r.ice < 0.0005 ? 'gone' : ((S.done ? (r === b ? I.b : I.m).end : r.ice) * 1000).toFixed(0) + ' g', T1 = i => { const r = i ? b : a, V = i ? BWL : MUG, vol = i ? p.bV : p.mV; return [i ? BX : MX, 0, S.go && dn > 0.5 ? FLOOR + deepOf(V, vol, r.ice, true) : UP + IC.TALL * Math.cbrt(r.ice / IC.ICE)]; };
    G.labels(g, S, [go, S.go && S.ts > 0 && { at: up, text: S.out ? 'tap: back in the water' : S.done ? 'tap: lift them out' : 'tap: lift them out to look', side: S.done && !S.out ? 'b' : 't', r: 15, colour: RUNG }, set && { at: lv[0], text: amount(p.mV), side: 'l', r: 14, colour: RUNG }, set && { at: lv[1], text: amount(p.bV), side: 'r', r: 14, colour: RUNG }, S.go && (dn > 0.9 || dn < 0.1 && S.ts > 0) && { at: T1(0), text: gr(a), sub: S.done ? 'at the end' : 'so far', side: 'l', r: 14 }, S.go && (dn > 0.9 || dn < 0.1 && S.ts > 0) && { at: T1(1), text: gr(b), sub: S.done ? 'at the end' : 'so far', side: 'r', r: 14 }]);
    const mn = S.ts / 60, end = { mug: 'The mug melted more', bowl: 'The bowl melted more', same: 'They melted the same amount', 'both gone': 'Both penguins are gone', neither: 'Neither melted' }[I.ans], TF = v => v.toFixed(v < 9.95 && v > 0.05 && Math.abs(v - Math.round(v)) > 0.15 ? 1 : 0), lead = Math.abs(a.ice - b.ice) < 0.004 ? 'neck and neck' : a.ice < b.ice ? 'the mug is ahead so far' : 'the bowl is ahead so far';
    K0.header(g, !S.go ? 'Two penguins, 300 g of ice each. Which water melts more?' : dropOf(S) < 1 ? 'Down they go' : S.done ? end + ': ' + (I.ans === 'both gone' ? 'no ice left' : (I.m.end ? gr(a) : 'none') + ' left in the mug, ' + (I.b.end ? gr(b) : 'none') + ' in the bowl') : 'After ' + mn.toFixed(mn < 9.95 ? 1 : 0) + ' min, ' + lead,
      !S.go ? 'pull the water levels and slide the temperatures · double-walled glass keeps the warmth in' : S.done ? 'the water ended at ' + TF(I.fm.T) + ' °C in the mug and ' + TF(I.fb.T) + ' °C in the bowl' : S.out ? 'out of the water nothing melts: the clock is stopped' : 'shown ' + iceRate(S) + ' times faster · a paddle stirs each water');
  };
  /* ---- a thermometer with no numbers ---- */
  const ORDER = ['ice', 'boil', 'a', 'b', 'c'], TLEN = TH.TUBE_LEN, STEM = 0.055, TIP = 0.018, LIFT = 0.095;
  const bathX = (k, nar) => { const i = ORDER.indexOf(k); return (nar ? -0.176 : -0.375) + (i < 0 ? 2 : i) * (nar ? 0.088 : 0.094); };
  /* the red liquid, close up: a block of the same particles all the time. As it warms, they jostle harder and the block needs more room, so
     its top climbs in the window. (Real kerosene particles are chains; they are drawn as plain balls.) */
  const RED = { w: 9.6, h: 9.0, d: 5.6, n: 387, view: 10.4 };
  function redBox(T) {
    let M = BOX.red; if (!M) { M = BOX.red = G6C2.md.raw({ N: RED.n, box: [RED.w, RED.h, RED.d], rc: Math.pow(2, 1 / 6), T: 1, dt: 0.004, seed: 9, bath: 0.6, skin: 0.35 }); M.Tc = 0; for (let i = 0; i < 300; i++) G6C2.md.step(M); }
    let go = Math.abs(T - M.Tc) > 6 ? 90 : 1; while (Math.abs(T - M.Tc) > 0.4 && go-- > 0) { if (go) G6C2.md.step(M); const d = clamp(T - M.Tc, -1.5, 1.5), q = (1 + TH.LIQ.kerosene.b * (M.Tc + d)) / (1 + TH.LIQ.kerosene.b * M.Tc); for (let i = 0; i < M.N; i++) { M.x[3 * i + 1] *= q; M.lx[3 * i + 1] *= q; } M.L[1] *= q; M.Tc += d; } M.T = (M.Tc + 273.15) / 273.15; return M;
  }
  const redTop = T => RED.h * (1 + TH.LIQ.kerosene.b * T) + 0.35;           // the top of the block, in particle widths
  function redList(M, w) { const k = w / RED.view, out = []; for (let i = 0; i < M.N; i++) { const p = [0, 1, 2].map(a => { const l = M.L[a], q = M.x[3 * i + a]; return q - l * Math.floor(q / l); }); out.push([(p[0] - RED.w / 2) * k, (p[2] - RED.d / 2) * k * 0.86, (p[1] + 0.45) * k - w / 2, 0.49 * k, shade(i % 5 ? '#E4483F' : '#F0685C', p[2] / RED.d)]); } return out; }
  const signed = v => { const t = Math.abs(v).toFixed(0); return (v < 0 && t !== '0' ? '−' : '') + t; };
  function drawThermo(S, g) {
    const p = S.p, K0 = kit(), G = G3(), nar = narrow(g), big = p.lens === 'bulb', B = TH.bulb(p.bulb), L = 3 * B.D, VX = k => bathX(k, nar), WW = nar ? 0.30 : big ? 0.30 : 0.235, WX = nar ? 0 : big ? 0.02 : 0.265, WZ = nar || big ? 0.225 : 0.235; S._nar = nar; S.xw = S.grab ? S.xn : VX(p.bath === 'air' ? 'a' : p.bath); if (S.xn == null) S.xn = S.xw;
    const cap = waiting(), show = !cap && (big || !nar); if (show) { const M = redBox(S.Tb), R = window.__R; if (!R || R.playing) for (let i = 0; i < 3; i++) G6C2.md.step(M); S._list = redList(M, WW); if (S.Tb > 90 || over(S)) S.saw = true; } S._cap = cap;
    const sc = G.scene(S, ['thermo', nar, big, p.bulb, p.tube].join(), K => {
      const A = window.A3_6C, T = K.T; K.lab({ w: nar ? 0.9 : 1.4, d: 0.75, at: [0, 0.04, 0], top: 'laminate' }); const aw = big || !nar ? A.atomWindow(K, { at: [WX, 0.03, WZ], w: WW, d: WW * RED.d / RED.view, n: 400, base: 0 }) : null; if (big) return s => { aw.cap(!!s._cap); if (!s._cap) { aw.put(s._list); aw.plate('inside the bulb'); aw.marks(redTop(20) / RED.view * WW, redTop(s.Tb) / RED.view * WW); } };
      const r = 0.033, h = 0.078, X = k => VX(k); A.iceJar(K, { at: [X('ice'), 0, 0], r, h }); K.box([0.082, 0.090, 0.020], 'plastic', { at: [X('boil'), 0, 0.010], m: { color: '#E4E2DB' }, bevel: 0.004 }); const hp = K.cyl(0.034, 0.003, 'castIron', { at: [X('boil'), 0, 0.020], m: { emissive: '#FF3B0A', emissiveIntensity: 0.25 } }); void hp; const bk = K.beaker(r, h, { at: [X('boil'), 0, 0.023], scale: false }); bk.fill(h * 0.74, '#9CCBE6', 0.30); const bub = K.swarm(70, 0.0020, 'glass', { m: { opacity: 0.6 }, seg: 8, order: 4 }), st = K.puffs(18, { at: [X('boil'), 0, 0.105], spread: 0.022, rise: 0.13, size: 0.040, alpha: 0.30 });
      ['a', 'b', 'c'].forEach(k => { const t = k === 'c', R = t ? 0.0102 : r * 0.93, H = t ? 0.034 : k === 'b' ? 0.060 : 0.078, z = t ? 0.040 : 0, v = K.vessel([[0, 0.003], [R * 0.88, 0.003], [R, 0.010], [R, H]], { at: [X(k), 0, z], t: 0.0011, m: { opacity: 0.07 } }); v.fill(t ? 0.021 : k === 'b' ? 0.040 : 0.066, BATHS[k].c, k === 'b' ? 0.82 : 0.60); if (t) K.box([0.05, 0.05, 0.040], 'wood', { at: [X(k), 0, 0.020], bevel: 0.004 }); });
      const names = ORDER.map(k => A.card(K, nar ? 0.080 : 0.082, nar ? 0.024 : 0.021, [' '], { at: [X(k), -0.072, 0] }));
      const rz = 0.392, x0 = X('ice') - 0.052, x1 = X('c') + 0.052; [x0, x1].forEach(x => { K.box([0.045, 0.11, 0.011], 'castIron', { at: [x, 0.085, 0.0055], bevel: 0.003 }); K.cyl(0.0050, rz, 'chrome', { at: [x, 0.085, 0.010] }); }); K.rod([x0 - 0.01, 0.085, rz], [x1 + 0.01, 0.085, rz], 0.0050, 'chrome');
      const car = K.group(), th = A.blankThermo(K, { in: car, bulb: { D: B.D, L }, bore: p.tube, stem: STEM, len: TLEN, w: nar ? 0.074 : 0.076, rod: 0.024 }), sl = K.group(); K.box([0.030, 0.026, 0.026], 'castIron', { in: sl, at: [0, 0.085, rz], bevel: 0.003 }); K.rod([0, 0.085, rz], [0, 0.020, rz], 0.0036, 'chrome', { in: sl }); const cb = K.cyl(0.0016, 1, 'plastic', { in: sl, at: [0, 0.020, 0], bevel: 0, m: { color: '#E9E3D2' } });
      return s => {
        const u = ease(s.dip), z = (s.p.bath === 'c' ? 0.044 : s.p.bath === 'boil' ? TIP + 0.022 : TIP); const zt = lerpN(TIP + LIFT, z, u); car.position.set(s.xn, 0, zt); sl.position.x = s.xn; const top = zt + th.e + TLEN + 0.022; cb.position.z = top; cb.scale.z = Math.max(0.001, rz - top); s._th = { z: zt, e: th.e };
        names.forEach((c, i) => { const on = ORDER[i] === s.p.bath; c.paint(on ? 'on' : 'off', (x, W, H) => { x.fillStyle = on ? '#FFD36B' : '#F4F1E6'; x.fillRect(0, 0, W, H); x.fillStyle = '#1D2530'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * 0.74 + 'px "IBM Plex Sans",sans-serif'; x.fillText(['ice', 'boiling', 'juice', 'milk', 'tiny tea'][i], W / 2, H * 0.54, W * 0.96); }); });
        const m = marksOf(s), hr = redH(s), ov = over(s); th.red(Math.max(-STEM * 0.8, hr), ov ? s.ta : 0);
        th.paint([m.h0, m.h100].join(), (x, W, H) => { const Y = h1 => H - (h1 + 0.008) / (TLEN + 0.016) * H, cx = W / 2; x.fillStyle = x.strokeStyle = '#1D2530'; x.textBaseline = 'middle'; x.textAlign = 'right'; const line = (h1, a, b, w) => { x.lineWidth = w; [-1, 1].forEach(q => { x.beginPath(); x.moveTo(cx + q * W * a, Y(h1)); x.lineTo(cx + q * W * b, Y(h1)); x.stroke(); }); }, F = k => { x.font = '700 ' + W * k + 'px "IBM Plex Sans",sans-serif'; };
          const num = (t, h1) => { F(0.235); x.textAlign = 'right'; x.fillText(t, cx - W * 0.170, Y(h1), W * 0.32); };
          if (m.h0 != null) { line(m.h0, 0.08, 0.18, 9); num('0', m.h0); } if (m.h100 != null) { line(m.h100, 0.08, 0.18, 9); num('100', m.h100); }
          if (m.h0 != null && m.h100 != null && m.h100 - m.h0 > 0.002) { const d = (m.h100 - m.h0) / 100, pxd = d / (TLEN + 0.016) * H, fine = pxd > 5 ? 1 : pxd > 2.4 ? 2 : pxd > 1 ? 5 : 10, nst = pxd > 2.8 ? 20 : 50; for (let v = -20; v <= 130; v += fine) { const h1 = m.h0 + v * d; if (h1 < -0.006 || h1 > TLEN) continue; const b1 = v % nst === 0; line(h1, 0.08, b1 ? 0.18 : v % (nst / 2) === 0 ? 0.15 : 0.12, b1 ? 6 : 2.4); if (b1 && v !== 0 && v !== 100) num((v < 0 ? '−' : '') + Math.abs(v), h1); } } });
        for (let i = 0; i < 70; i++) { const w = (hsh(i, 1) + s.ta * (0.9 + 0.8 * hsh(i, 2))) % 1, a = TAU * hsh(i, 3), d = 0.029 * Math.sqrt(hsh(i, 4)); bub.at(i, X('boil') + d * Math.cos(a), d * Math.sin(a), 0.027 + 0.054 * w, 0.6 + 1.1 * w); } bub.done(70); st.step(s.ta);
        if (aw) { aw.cap(!!s._cap); if (!s._cap) { aw.put(s._list); aw.plate('inside the bulb'); aw.marks(redTop(20) / RED.view * WW, redTop(s.Tb) / RED.view * WW); } }
      };
    }, { focus: [0, 0, 0.2], radius: 0.6, frame: big ? [[WX - WW / 2 - 0.03, -0.06, 0], [WX + WW / 2 + 0.03, 0.05, WZ + WW / 2 + 0.03]] : nar ? [[-0.228, -0.09, -0.045], [0.228, 0.05, 0.415]] : [[-0.435, -0.09, 0], [0.415, 0.05, 0.415]], view: { theta: -Math.PI / 2, phi: big ? 0.08 : 0.16 } });
    G.draw(g, S, sc, { bg: BG }); if (!sc) return;
    const m = marksOf(S), rd = ownScale(S), ov = over(S), b = BATHS[p.bath], inn = S.dip > 0.95;
    if (big) { const bk = [WX + WW / 2 + 0.01, -0.09, 0.004]; G.handle(g, S, bk, 'lens', { r: 12 }); G.labels(g, S, [{ at: bk, text: 'tap: back to the bench', side: 'l', r: 14, colour: RUNG }]); }
    else {
      const zc = S._th.z + S._th.e + TLEN + 0.012, hd = [S.xn, 0.0, zc], hz = S._th.z + S._th.e + redH(S), mk = [S.xn + 0.030, -0.006, hz]; G.handle(g, S, hd, 'carry', { r: 14 }); const can = inn && !cap && (p.bath === 'ice' && (m.h0 == null || Math.abs(m.h0 - redH(S)) > 0.0008) || p.bath === 'boil' && !ov && (m.h100 == null || Math.abs(m.h100 - redH(S)) > 0.0008)), wr = inn && rd && b && b.mL && !(S.log.wrote[kindOf(p) + p.bath] && Math.abs(S.log.wrote[kindOf(p) + p.bath].T - S.Tb) < 0.6); if (can) greenRing(g, S, mk, 'mark', 12); if (wr) greenRing(g, S, mk, 'note', 12);
      if (nar && !cap) { G.handle(g, S, [S.xn, -0.01, S._th.z + L * 0.6], 'lens', { r: 11 }); }
      const w = S.log.wrote[kindOf(p) + p.bath];
      G.labels(g, S, [nar && !cap && !S.saw && S.Tb > 88 && { at: [S.xn, -0.01, S._th.z + L * 0.6], text: 'tap: look inside the bulb', side: 'r', r: 13, colour: RUNG }, { at: hd, text: p.bath === 'air' ? 'drag it over a jar and let go' : 'drag it on', side: p.bath === 'a' || p.bath === 'air' || nar ? 't' : 'r', r: 17, colour: RUNG }, can && { at: mk, text: p.bath === 'ice' ? 'tap: write 0 here' : 'tap: write 100 here', side: S.xn > 0.05 && nar ? 'l' : 'r', r: 15, colour: '#A8F0B8' }, wr && { at: mk, text: 'tap: write down ' + signed(rd(redH(S))), side: S.xn > 0.05 && nar ? 'l' : 'r', r: 15, colour: '#A8F0B8' }, inn && w && !wr && { at: [S.xn + ((nar ? S.xn > 0.05 : S.xn > -0.14) ? -0.041 : 0.041), 0.004, S._th.z + S._th.e + 0.115], text: 'you read ' + signed(w.read), sub: nar || small(g) ? 'really ' + w.was.toFixed(0) + ' °C' : 'a lab thermometer: ' + w.was.toFixed(0) + ' °C before', side: (nar ? S.xn > 0.05 : S.xn > -0.14) ? 'l' : 'r', r: 6 }]);
    }
    const mm1 = (redH(S) * 1000).toFixed(0), what = b ? b.name : 'the air';
    K0.header(g, ov ? 'The red has run out of the top of the tube' : p.bath === 'air' ? (rd ? 'Your thermometer is ready to use' : 'A bulb, a tube, and a board with no numbers') : rd && b && b.mL ? 'In ' + what + ' it reads ' + signed(rd(redH(S))) + (S.still > 0.6 ? '' : ', still moving') : 'In ' + what + ': the red stands ' + mm1 + ' mm up' + (S.still > 0.6 ? ' and holds still' : ', still moving'),
      ov ? 'too much liquid for so fine a tube: choose a smaller bulb or a wider tube' : p.bath === 'air' ? 'melting ice is 0 and boiling water is 100: that is all you need to make a scale' : hasty(S) ? 'your ' + hasty(S) + ' written too soon: go back and mark ' + (/and/.test(hasty(S)) ? 'them' : 'it') + ' again' : 'shown ' + QUICK + ' times faster, the particles 300 billion times slower');
  }
  const greenRing = (g, S, at, id, r) => { G3().handle(g, S, at, id, { r }); const q = G3().at(S, at), c = g.ctx; if (q.ok) { c.save(); c.strokeStyle = '#59D98A'; c.lineWidth = 3; c.beginPath(); c.arc(q.x, q.y, r, 0, TAU); c.stroke(); c.restore(); } };
  DRAW.thermometer = drawThermo;
  function drawStage(S, g) { const R = window.__R; if (R && R.wtHeld) S.wtWas = true; camAt(S); DRAW[S.p.setup](S, g); }
  /* how far along the line a → b (two points of the scene) the pointer is */
  function along(S, e, a, b) { const G = G3(), p = G.at(S, a), q = G.at(S, b), dx = q.x - p.x, dy = q.y - p.y; return ((e.x - p.x) * dx + (e.y - p.y) * dy) / Math.max(1e-6, dx * dx + dy * dy); }
  const wake = () => { const R = window.__R; if (R && !R.playing && !waiting() && R.nodes && R.nodes.playBtn) R.nodes.playBtn.click(); };      // a paused lab starts with the tap
  function onDrag(S, e) {
    const p = S.p, nar = S._nar, id = e.id, mv = e.phase === 'move', tap = f => { if (e.phase === 'start') S.pull = 0; if (mv) S.pull += Math.abs(e.dx) + Math.abs(e.dy); if (e.phase === 'end' && S.pull < 14) f(); };
    const put = (k, v) => { if (v !== p[k]) { p[k] = v; setup(S); } };
    if (id === 'go') return tap(() => { if (waiting()) return; S.go = true; S.tg = 0; wake(); });
    if (id === 'out') return tap(() => { S.out = !S.out; });
    if (id === 'blade') { if (waiting()) return; if (e.phase === 'start') { S.want = 1; S.auto = false; S.go = true; wake(); } if (e.phase === 'end') S.want = 0; return; }
    if (id === 'needle') return tap(() => { p.pv = p.pv === 'needle' ? 'cut' : 'needle'; camAt(S); });
    if (id === 'tip' && mv) { const NX = nar ? 5 : NEAR, z = AU * 4.6, u = along(S, e, [-NX * AU, -0.02, z], [NX * AU, -0.02, z]), a = S.nx, b = clamp(-NX + 2 * NX * u, -NX, NX); S.nx = b; S.felt = S.felt || []; for (let v = Math.min(a, b); v <= Math.max(a, b) + 1e-9; v += 0.025) S.felt[clamp(Math.round((v + 7.5) * 20), 0, 299)] = true; return; }
    if (id === 'jaw') { S.jawOn = e.phase !== 'end'; S.jawed = e.phase === 'end'; if (e.phase === 'end') { const n = Math.round(S.cal); if (n >= 1 && Math.abs(S.cal - n) < 0.33) S.cal = n; } }
    if (id === 'jaw' && mv) { const NX = nar ? 5 : NEAR, MW = nar ? 0.36 : 0.50, z = (nar ? 0.31 : 0.295) - 0.12 + (nar ? 0.150 : 0.170) * 0.86, u = along(S, e, [jawX(S, 0, MW, NX), 0.196, z], [jawX(S, 4, MW, NX), 0.196, z]); S.cal = +clamp(4 * u, 0.2, Math.min(4, NX - jaw0(S))).toFixed(2); return; }
    if (id === 'flag' && mv) { const TW = nar ? 0.36 : 0.56, u = along(S, e, [-TW / 2, -0.154, nar ? 0.030 : 0.058], [TW / 2, -0.154, nar ? 0.030 : 0.058]); S.flag = Math.round(clamp(Math.max(0, S.n - 4) + u * TAPE, S.n + 1, Math.max(0, S.n - 4) + TAPE)); S.moved = true; return; }
    if (id === 'slide' && mv) { const TS = nar ? 0.104 : 0.066, TX = nar ? 0 : 0.115, TY = nar ? -0.177 : -0.127, u = along(S, e, [TX - 1.5 * TS, TY, 0.04], [TX + 1.5 * TS, TY, 0.04]); return put('slide', SLK[Math.round(clamp(u, 0, 1) * 3)]); }
    if (id === 'knock') return tap(() => { S.knock = S.ts; S.log.knocked = true; });
    if (id === 'dive') return tap(() => { p.sv = p.sv === 'dive' ? 'scope' : 'dive'; camAt(S); });
    if (id === 'lift') { if (waiting()) return; if (e.phase === 'start') wake(); if (mv) { const x = (nar ? -0.125 : -0.265) - 0.110, z = LVL + 0.280; p.h = st(along(S, e, [x, 0, z - 0.05], [x, 0, z + 0.21]) * 0.26 - 0.05, 0.002, -0.05, 0.21); S.go = true; } return; }
    if (id === 'oven' && mv) { const Y = RACE(nar), l = Y.lane[1], x = Y.x0 - 0.098, u = along(S, e, [x - 0.066, l.y - 0.0758, l.z + 0.0587], [x + 0.066, l.y - 0.0758, l.z + 0.0587]); return put('TB', st(-150 + 650 * u, 10, p.gB === 'xe' ? -100 : -150, 500)); }
    if (id === 'graph' || id === 'race') return tap(() => { p.tv = id; camAt(S); });
    if ((id === 'r0' || id === 'r1') && mv && S._gAt) { const T = RX[id === 'r0' ? 0 : 1], u = along(S, e, S._gAt(T, 0), S._gAt(T, 3)); S.log.rul[id === 'r0' ? 0 : 1] = clamp(3 * u, -0.6, 3.1); return; }
    if ((id === 'lvM' || id === 'lvB') && mv) { const m = id === 'lvM', V = m ? MUG : BWL, x = m ? (nar ? -0.145 : MUG.x) - MUG.r * 0.87 : (nar ? 0.135 : BWL.x) + BWL.r * 0.87, y = -V.r * 0.5, lo = m ? 0.1 : 0.5, hi = m ? 0.25 : 3, u = along(S, e, [x, y, FLOOR + deepOf(V, lo, IC.ICE, false)], [x, y, FLOOR + deepOf(V, hi, IC.ICE, false)]); return put(m ? 'mV' : 'bV', st(lo + (hi - lo) * u, m ? 0.05 : 0.25, lo, hi)); }
    if ((id === 'tpM' || id === 'tpB') && mv) { const m = id === 'tpM', CW = nar ? 0.262 : 0.225, at = [m ? (nar ? -0.145 : MUG.x) : (nar ? 0.135 : BWL.x), -0.170, 0], u = along(S, e, knobAt(at, CW, 0), knobAt(at, CW, 1)); return put(m ? 'mT' : 'bT', st(u * 124, 5, 5, 95)); }
    if (id === 'carry') { if (waiting()) return; if (e.phase === 'start') { S.grab = true; p.bath = 'air'; wake(); } if (mv) { const z = 0.36, a = bathX('ice', nar), b = bathX('c', nar); S.xn = lerpN(a, b, clamp(along(S, e, [a, 0, z], [b, 0, z]), -0.05, 1.05)); } if (e.phase === 'end') { S.grab = false; let k0 = 'a', d = 1e9; ORDER.forEach(k => { const v = Math.abs(bathX(k, nar) - S.xn); if (v < d) { d = v; k0 = k; } }); p.bath = k0; S.go = true; } return; }
    if (id === 'mark') return tap(() => writeMark(S));
    if (id === 'note') return tap(() => { const r = ownScale(S); if (r) S.log.wrote[kindOf(p) + p.bath] = { bath: p.bath, kind: kindOf(p), T: S.Tb, read: r(redH(S)), h: redH(S), was: BATHS[p.bath].T }; });
    if (id === 'lens') return tap(() => { p.lens = p.lens === 'bulb' ? 'bench' : 'bulb'; camAt(S); });
  }
  /* ============================================================
     PLOTS — a graph shows what has happened, never what will
     ============================================================ */
  const GOLD = '#FFD36B', RUN = S => S.go || S.ts > 0;
  const say = (g, t, y) => { const c = g.ctx; c.save(); c.font = '500 13px "IBM Plex Sans",sans-serif'; c.fillStyle = g.theme['text-2']; c.textAlign = 'center'; c.textBaseline = 'middle'; kit().wrapText(c, t, g.w / 2, y == null ? g.h / 2 : y, g.w - 40, 18, 4); c.restore(); };
  /* bars lying down: a word, a bar with its likely error, a number */
  function bars(g, rows, total, foot) {
    const c = g.ctx, T = g.theme; c.clearRect(0, 0, g.w, g.h); const n = rows.length, top = 10, bot = foot ? 42 : 10, rh = Math.min(42, (g.h - top - bot) / n), lw = Math.min(176, g.w * 0.40), x0 = lw + 14, w = g.w - x0 - 82; c.save(); c.textBaseline = 'middle';
    rows.forEach((r, i) => { const y = top + rh * (i + 0.5); c.font = '500 13px "IBM Plex Sans",sans-serif'; c.textAlign = 'right'; c.fillStyle = r.off ? T['text-3'] : T.text; c.fillText(r.label, lw + 4, y, lw - 4); c.fillStyle = g.alpha(T['text-3'], 0.16); c.beginPath(); c.roundRect(x0, y - rh * 0.30, w, rh * 0.60, 4); c.fill(); if (!r.off) { const d = clamp(r.v / total, 0, 1) * w; c.fillStyle = r.c; c.fillRect(x0, y - rh * 0.30, d, rh * 0.60); if (r.err) { c.strokeStyle = '#FFFFFF'; c.lineWidth = 1.6; const a = clamp((r.v - 2 * r.err) / total, 0, 1) * w, b = clamp((r.v + 2 * r.err) / total, 0, 1) * w; c.beginPath(); c.moveTo(x0 + a, y); c.lineTo(x0 + b, y); [a, b].forEach(u => { c.moveTo(x0 + u, y - 4); c.lineTo(x0 + u, y + 4); }); c.stroke(); } } c.textAlign = 'left'; c.fillStyle = r.off ? T['text-3'] : T.text; c.font = '600 13px "IBM Plex Sans",sans-serif'; c.fillText(r.off ? '–' : r.txt, x0 + w + 7, y, 72); });
    if (foot) { c.font = '500 12.5px "IBM Plex Sans",sans-serif'; c.fillStyle = T['text-2']; c.textAlign = 'left'; c.textBaseline = 'top'; kit().wrapText(c, foot, 14, top + rh * n + 8, g.w - 28, 16, 2); } c.restore();
  }
  const POW = { '-2': '1 cm', '-3': '1 mm', '-4': '0.1 mm', '-5': '10 µm', '-6': '1 µm', '-7': '100 nm', '-8': '10 nm', '-9': '1 nm', '-10': '0.1 nm' };
  function plot1(S, g) {
    const p = S.p, T = g.theme;
    if (p.setup === 'particles') {
      const hi = Math.max(20, Math.ceil((S.n + 4) / 10) * 10), P = g.Plot({ xmin: 0, xmax: hi, ymin: -10, ymax: -2, pad: { t: 14, l: 62 }, xlabel: 'cuts', ylabel: 'width of the piece', yticks: [-9, -8, -7, -6, -5, -4, -3, -2], yfmt: v => POW[Math.round(v)] || '', xfmt: f0 }).frame(), Y = n => Math.log10(PT.widthAt(n)), pts = Array.from({ length: S.n + 1 }, (_, i) => [i, Y(i)]);
      P.clip(() => { if (pts.length > 1) P.line(pts, GOLD, 2.4); P.dot(S.n, Y(S.n), 5, GOLD, '#05080F'); PT.MARKS.forEach(q => { const h = S.hits[q.key]; if (!h) return; P.dot(PT.cutsTo(q.w), Math.log10(q.w), 4, '#7CF0B0', '#05080F'); if (h.said != null) { P.line([[h.said, Math.log10(q.w)], [PT.cutsTo(q.w), Math.log10(q.w)]], '#7CF0B0', 1.2, [3, 3]); P.dot(h.said, Math.log10(q.w), 4.5, '#05080F', '#7CF0B0'); }; }); }); PT.MARKS.forEach(q => { if (S.hits[q.key]) P.tag(PT.cutsTo(q.w) + hi * 0.02, Math.log10(q.w) + 0.35, q.name.replace(/^a /, ''), T['text-2']); }); if (S.n >= 20) P.tag(hi * 0.02, -9.6, 'every 10 cuts: 10 times thinner', GOLD); return;
    }
    if (p.setup === 'brownian') {
      const on = S.go && S.tg > 0.4, F0 = on ? p : REFB, R = reel(F0), f = on ? Math.round(S.ts * FPS) : FILM * FPS, w = F0.slide === 'germs' ? 80 : 14, kx = k => on && S.knock != null ? BR.knockAt(k / FPS - S.knock) : 0, P = g.Plot({ xmin: -w, xmax: w, ymin: -w * 0.62, ymax: w * 0.62, pad: { t: 14 }, xlabel: 'to the side (µm)', ylabel: 'up or down (µm)', xfmt: f0, yfmt: f0 }).frame();
      P.clip(() => { TAGS.forEach(([i, c]) => { const a = R.tr[i], L1 = []; for (let k = 0; k <= f; k += 3) L1.push([a[3 * k] + kx(k), -a[3 * k + 1]]); if (L1.length > 1) P.line(L1, c, 1.6); P.dot(a[3 * f] + kx(f), -a[3 * f + 1], 5, c, '#05080F'); }); P.dot(0, 0, 4, '#FFFFFF', '#05080F'); }); P.tag(-w * 0.97, w * 0.53, (on ? 'your film' : 'the first film') + ': both ringed specks, moved to one start', T['text-2']); return;
    }
    if (p.setup === 'phases') {
      const L1 = S.tr.concat([{ t: S.B.t, T: S.B.T }]), mx = Math.max(30, S.B.t * 1.06), P = g.Plot({ xmin: 0, xmax: mx, ymin: -210, ymax: 40, pad: { t: 14, l: 56 }, xlabel: 'time on the balloon’s clock (seconds)', ylabel: 'temperature in the tube (°C)', yticks: [-200, -150, -100, -50, 0], xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.hline(-195.8, '#8FC4FF', [4, 3]); if (L1.length > 1) P.line(L1.map(q => [q.t, TC(q.T)]), GOLD, 2.4); P.dot(S.B.t, TC(S.B.T), 5, GOLD, '#05080F'); }); P.tag(mx * 0.02, -204, 'dashed: the liquid nitrogen', T['text-3']); if (S.done && p.gas === 'ar') P.tag(mx * 0.98, 26, 'a flat step: the argon is changing state', GOLD, 'right'); return;
    }
    if (p.setup === 'temperature') {
      if (!S.done) { g.ctx.clearRect(0, 0, g.w, g.h); say(g, 'Open the gates. When the race is over, both crowds are counted here: how many atoms at each speed.'); return; } const Q = lanesOf(S), mx = topSpeed(S), n = 24, h = q => { const c = new Array(n).fill(0); q.v.forEach(v => { const i = Math.floor(v / mx * n); if (i < n) c[i]++; }); return c.map((v, i) => [(i + 0.5) * mx / n, 100 * v / q.v.length]); }, a = h(Q.A), b = h(Q.B), top = Math.ceil(Math.max(...a.concat(b).map(q => q[1])) / 5 + 0.6) * 5, P = g.Plot({ xmin: 0, xmax: mx, ymin: 0, ymax: top, pad: { t: 16 }, xlabel: 'speed (m/s)', ylabel: 'atoms at this speed (in 100)', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.area(a, 0, g.alpha('#5FB4FF', 0.30)); P.area(b, 0, g.alpha('#FF8A5A', 0.30)); P.line(a, '#5FB4FF', 2.2); P.line(b, '#FF8A5A', 2.2); }); P.tag(mx * 0.98, top * 0.93, 'A: ' + RA.GAS[p.gA].name + ', 20 °C', '#8FCBFF', 'right'); P.tag(mx * 0.98, top * 0.84, 'B: ' + RA.GAS[p.gB].name + ', ' + deg(p.TB), '#FFB08A', 'right'); return;
    }
    if (p.setup === 'total') {
      const I = iceOf(S), t = S.ts, mx = Math.max(5, Math.ceil(I.end / 60 * 1.04)), cut = r => r.rows.filter(q => q.t <= t).map(q => [q.t / 60, q.ice * 1000]).concat([[t / 60, rowT(r.rows, t).ice * 1000]]), P = g.Plot({ xmin: 0, xmax: S.go ? mx : 20, ymin: 0, ymax: 330, pad: { t: 14 }, xlabel: 'time (minutes)', ylabel: 'ice left (g)', yticks: [0, 100, 200, 300], xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { if (S.go && t > 0) { const a = cut(I.m), b = cut(I.b); P.line(a, '#FF8A5A', 2.4); P.line(b, '#5FB4FF', 2.4); P.dot(a[a.length - 1][0], a[a.length - 1][1], 5, '#FF8A5A', '#05080F'); P.dot(b[b.length - 1][0], b[b.length - 1][1], 5, '#5FB4FF', '#05080F'); } }); P.tag((S.go ? mx : 20) * 0.98, 306, 'orange: the mug’s penguin', '#FFB08A', 'right'); P.tag((S.go ? mx : 20) * 0.98, 278, 'blue: the bowl’s penguin', '#8FCBFF', 'right'); return;
    }
    const m = marksOf(S), rd = ownScale(S), H = 200, P = g.Plot({ xmin: -10, xmax: 110, ymin: 0, ymax: H, pad: { t: 14 }, xlabel: 'your own scale (0 = ice, 100 = boiling)', ylabel: 'height of the red (mm)', xticks: [0, 20, 40, 60, 80, 100], xfmt: f0, yfmt: f0 }).frame(), W = Object.values(S.log.wrote).filter(q => q.kind === kindOf(p)); P.clip(() => { if (rd) P.line([[-10, 1000 * (m.h0 - 0.1 * (m.h100 - m.h0))], [110, 1000 * (m.h0 + 1.1 * (m.h100 - m.h0))]], g.alpha(GOLD, 0.7), 1.8); if (m.h0 != null) P.dot(0, m.h0 * 1000, 5, '#8FC4FF', '#05080F'); if (m.h100 != null) P.dot(100, m.h100 * 1000, 5, '#FF8A5A', '#05080F'); W.forEach(q => { P.line([[q.read, 0], [q.read, q.h * 1000]], '#7CF0B0', 1.2, [4, 3]); P.dot(q.read, q.h * 1000, 4.5, '#7CF0B0', '#05080F'); }); }); P.tag(-7, H * 0.93, m.h0 == null && m.h100 == null ? 'no marks yet' : !rd ? 'one mark: you need the other' : 'your two marks, and the line between them', T['text-2']); W.forEach((q, i) => P.tag(-7, H * (0.84 - 0.09 * i), BATHS[q.bath].name.replace(/^a /, '') + ': ' + signed(q.read), '#7CF0B0'));
  }
  function plot2(S, g) {
    const p = S.p, T = g.theme;
    if (p.setup === 'particles') { const C = S.log.cuts, cnt = Object.keys(C).length; bars(g, ['water', 'gold', 'air'].map(k => ({ label: k === 'water' ? 'drop of water' : k === 'gold' ? 'bead of gold' : 'bubble of air', off: C[k] == null, v: C[k] || 0, txt: (C[k] || 0) + ' cuts', c: k === 'water' ? '#5FB4FF' : k === 'gold' ? GOLD : '#C7D6E8' })), 80, C.air && (C.water || C.gold) ? 'Air runs out about 10 cuts sooner: the same space holds about 1,000 times fewer particles.' : cnt ? 'All three start as 0.05 mL. Try the others.' : 'Cuts until one particle is left. All three start as 0.05 mL.'); return; }
    if (p.setup === 'brownian') { const nm = q => { const w = []; if (q.size !== 1) w.push(q.size + ' µm'); if (q.Tw !== 20) w.push(q.Tw + ' °C'); if (q.lamp !== 100) w.push('lamp dim'); if (q.year) w.push('a year on'); return SLN[q.slide] + (w.length ? ', ' + w.join(', ') : ''); }, L1 = [Object.assign({}, REFB, { mean: reel(REFB).mean, err: reel(REFB).err, ref: 1 })].concat(S.log.bars.slice(-6)), tot = Math.max(8, ...L1.filter(q => q.slide !== 'germs').map(q => q.mean * 1.15)); bars(g, L1.map(q => ({ label: q.ref ? 'first film: pollen' : nm(q), v: q.mean, err: q.err, txt: q.mean.toFixed(1) + ' µm', c: q.slide === 'germs' ? '#4FB477' : q.ref ? '#8794AC' : GOLD })), tot, 'How far a speck strays in 10 s, on average. White: the likely error. ' + (L1.some(q => q.slide === 'germs') ? 'The germs’ bar runs off the end.' : 'If the white lines overlap, the difference may be chance.')); return; }
    if (p.setup === 'phases') { prints(S, g); return; }
    if (p.setup === 'temperature') { const R = racePts(S), r = S.log.rul, P = g.Plot({ xmin: -350, xmax: 520, ymin: 0, ymax: 3, pad: { t: 16 }, xlabel: 'temperature (°C)', ylabel: 'movement energy of one atom', xticks: [-300, -200, -100, 0, 100, 200, 300, 400, 500], yticks: [0, 1, 2, 3], xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { if (R.length >= 2) P.line([[RX[0], r[0]], [RX[1], r[1]]], '#FF6A5A', 1.6); R.forEach(q => P.dot(q.T, q.y, 5, GCOL[q.gas], '#05080F')); }); P.tag(-335, 2.80, R.length ? 'average of each crowd, 1 = at 20 °C' : 'each race adds two points', T['text-2']); if (R.length >= 2) P.tag(-335, 2.55, 'red: your ruler. Turn it on the easel', T['text-3']); [...new Set(R.map(q => q.gas))].forEach((k, i) => P.tag(-335, 2.28 - 0.22 * i, RA.GAS[k].name, GCOL[k])); return; }
    if (p.setup === 'total') { const c = g.ctx; c.save(); c.clearRect(0, 0, g.w, g.h); iceBoard(S, c, g.w, g.h, false, true); c.restore(); return; }
    const hh = T1 => Math.min(200, 1000 * TH.heightAt(p.bulb, p.tube, T1)), L1 = S.tr, mx = Math.max(60, S.tb * 1.06), P = g.Plot({ xmin: 0, xmax: mx, ymin: 0, ymax: 200, pad: { t: 14 }, xlabel: 'seconds since you dipped it', ylabel: 'height of the red (mm)', yticks: [0, 50, 100, 150, 200], xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { if (L1.length) P.line(L1.map(q => [q.t, hh(q.T)]).concat([[S.tb, hh(S.Tb)]]), GOLD, 2.4); P.dot(S.tb, hh(S.Tb), 5, GOLD, '#05080F'); }); P.tag(mx * 0.98, 184, S.p.bath === 'air' ? 'in the air' : 'in ' + BATHS[p.bath].name + (S.still > 0.6 ? ': steady now' : ''), T['text-2'], 'right');
  }
  /* three prints: the way of one atom in the gas, the liquid and the ice, each seen for the same few moments */
  function prints(S, g) {
    const c = g.ctx, T = g.theme, W = [['gas', 'gas'], ['liquid', 'liquid'], ['solid', 'ice']], w = (g.w - 40) / 3, h = Math.min(w, g.h - 62), y0 = 30; c.clearRect(0, 0, g.w, g.h); c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
    W.forEach(([k, nm], i) => { const x0 = 10 + i * (w + 10) + (w - h) / 2, P = S.paths && S.paths[k]; c.fillStyle = '#0D1628'; c.fillRect(x0, y0, h, h); c.strokeStyle = g.alpha(T['text-3'], 0.6); c.strokeRect(x0, y0, h, h); c.fillStyle = T.text; c.font = '600 13px "IBM Plex Sans",sans-serif'; c.fillText(nm, x0 + h / 2, 15); if (!P || P.pts.length < 2) { c.fillStyle = T['text-3']; c.font = '500 12.5px "IBM Plex Sans",sans-serif'; c.fillText('not seen yet', x0 + h / 2, y0 + h / 2, h - 8); return; } const s = h / WINM[0], M = k === 'gas' ? q => [x0 + q[0] * s, y0 + h - q[1] * s] : q => [x0 + h / 2 + q[0] * s, y0 + h / 2 - q[1] * s]; c.save(); c.beginPath(); c.rect(x0, y0, h, h); c.clip(); if (k !== 'gas') { c.fillStyle = 'rgba(142,155,240,.30)'; c.beginPath(); c.arc(...M([0, 0]), 0.17 * s, 0, TAU); c.fill(); } c.strokeStyle = TAG; c.lineWidth = 1.4; c.lineJoin = 'round'; c.beginPath(); P.pts.forEach((q, j) => { const v = M(q); c[j ? 'lineTo' : 'moveTo'](v[0], v[1]); }); c.stroke(); c.restore(); });
    c.fillStyle = T['text-2']; c.font = '500 12.5px "IBM Plex Sans",sans-serif'; c.fillText('The way of one gold atom. Each square is 4 nm wide.', g.w / 2, y0 + h + 17, g.w - 20); c.restore();
  }

  /* ============================================================
     READOUTS, WORDS, EQUATION
     ============================================================ */
  function readouts(S) {
    const p = S.p, no = '–';
    if (p.setup === 'particles' && p.pv === 'needle') return [{ label: 'Needle has crossed', value: f1(feltSpan(S)), unit: 'atoms', flag: 'accent' }, { label: 'Between your two marks', value: feltSpan(S) >= 4 ? (S.cal * 0.2884).toFixed(2) : no, unit: 'nm' }];
    if (p.setup === 'particles') { const lump = S.n >= LUMPS[p.mat]; return [{ label: 'Cuts so far', value: String(S.n), flag: 'accent' }, { label: 'Width of the piece', value: LW(PT.widthAt(S.n)).split(' ')[0], unit: LW(PT.widthAt(S.n)).split(' ')[1] }, { label: 'Particles left', value: lump ? PT.leftAt(p.mat, S.n).toLocaleString('en-US') : no, hint: lump ? '' : 'too many to see one yet' }, NEXT(S) ? { label: 'Next landmark', value: NEXT(S).name.replace(/^a (red )?/, ''), hint: 'your flag: ' + S.flag + ' cuts' } : { label: 'Your closest flag', value: bestFlag(S) == null ? no : String(bestFlag(S)), unit: bestFlag(S) == null ? '' : bestFlag(S) === 1 ? 'cut off' : 'cuts off' }]; }
    if (p.setup === 'brownian') { if (p.sv === 'dive') return [{ label: 'Model speck', value: '8', unit: 'particles wide' }, { label: 'A real one', value: 'about 3,000', unit: 'wide' }]; const on = S.go && S.tg > 0.4, d = S.done && on; return [{ label: 'On the microscope', value: SLN[p.slide], flag: 'accent' }, { label: 'Film', value: f1(on ? S.ts : 0), unit: 's of 10' }, { label: 'Strayed in 10 s', value: d ? f1(reel(p).mean) : no, unit: 'µm', hint: d ? 'give or take ' + (2 * reel(p).err).toFixed(1) : '' }, { label: 'First film: pollen', value: f1(reel(REFB).mean), unit: 'µm' }]; }
    if (p.setup === 'phases') { const B = S.B, V = B.V.all * 1e6, w = waiting(); return [{ label: 'In the tube', value: (B.T < 273 ? '−' : '') + Math.abs(TC(B.T)).toFixed(1), unit: '°C', flag: 'accent' }, { label: 'Room it takes', value: V > 9.95 ? f0(V) : V.toFixed(2), unit: 'mL' }, { label: 'Average speed of its atoms', value: w ? '?' : f0(spd(p.gas, B.T)), unit: 'm/s' }, { label: 'Atoms in the window now', value: w ? '?' : String(S._n == null ? 0 : S._n), hint: w ? '' : 'a window 4 nm wide' }].concat(p.gas === 'ar' ? [{ label: 'All liquid, longest', value: f0(S.log.wet || 0), unit: 's', hint: (S.log.wet || 0) >= GOAL ? 'challenge met' : 'challenge: ' + GOAL + ' s' }] : []); }
    if (p.setup === 'temperature') { const Q = lanesOf(S), d = S.done, z = rulerZero(S); return [{ label: 'A: average speed', value: d ? f0(Q.A.mean) : no, unit: 'm/s', flag: 'accent' }, { label: 'B: average speed', value: d ? f0(Q.B.mean) : no, unit: 'm/s' }, { label: 'A: average movement energy', value: d ? Q.A.num.toFixed(2) : no, hint: '1 is the average at 20 °C' }, { label: 'B: average movement energy', value: d ? Q.B.num.toFixed(2) : no }, { label: 'Your ruler meets zero at', value: racePts(S).length >= 2 && z != null && z > -999 && z < 999 ? deg(z) : no, hint: racePts(S).length + ' points' }]; }
    if (p.setup === 'total') { const I = iceOf(S), a = rowT(I.m.rows, S.ts), b = rowT(I.b.rows, S.ts), gr = (r, R) => f0((S.done ? R.end : r.ice) * 1000); return [{ label: 'Mug: ice left', value: gr(a, I.m), unit: 'g', flag: 'accent' }, { label: 'Mug: water', value: f0(S.done ? I.fm.T : a.T), unit: '°C', hint: amount(p.mV) + ', started at ' + p.mT + ' °C' }, { label: 'Bowl: ice left', value: gr(b, I.b), unit: 'g' }, { label: 'Bowl: water', value: f0(S.done ? I.fb.T : b.T), unit: '°C', hint: amount(p.bV) + ', started at ' + p.bT + ' °C' }, { label: 'Time', value: f1(S.ts / 60), unit: 'min' }]; }
    const rd = ownScale(S); return [{ label: 'Height of the red', value: over(S) ? 'out of the top' : f0(redH(S) * 1000), unit: over(S) ? '' : 'mm', flag: 'accent' }, { label: 'On your own scale', value: rd && !over(S) ? signed(rd(redH(S))) : no, hint: rd ? '' : 'mark 0 and 100 first' }, { label: 'Dipped for', value: p.bath === 'air' ? no : f0(S.tb), unit: 's' }, { label: 'Marks on your board', value: String((marksOf(S).h0 != null ? 1 : 0) + (marksOf(S).h100 != null ? 1 : 0)), unit: 'of 2' }];
  }
  const tried = (S, f) => S.log && S.log.bars.some(f);
  const PLAIN = {
    particles: S => { const C = (S.log && S.log.cuts) || {}; return !C.water && !C.gold && !C.air ? 'Cut a thing in half, and in half again. Keep cutting and see what you meet on the way down.' : 'Everything is made of particles, too small to see even with a school microscope. Cutting comes to an end at one particle. ' + (S.log.felt ? 'A needle that ends in one atom can feel them. ' : '') + (C.air && (C.water || C.gold) ? 'Air ends sooner, because a gas is nearly all empty space.' : 'Now cut the other things. Do they all end after the same number of cuts?'); },
    brownian: S => {
      const t = fairTests(S), k = S.log && S.log.knocked, said = [], n0 = S.log ? S.log.bars.length : 0; if (t.slide) said.push(t.slide.some(q => q.some(f => f.slide === 'germs')) && !t.slide.some(q => q.every(f => f.slide !== 'germs')) ? 'Live germs swim; the other specks do not.' : 'Specks that were never alive dance just as much as pollen.'); if (t.lamp) said.push('Dimming the lamp changes nothing.'); if (t.year) said.push('A year on a sealed slide changes nothing.'); if (k) said.push('A knock moves all the specks together; the dance moves each its own way.'); if (t.Tw) said.push('In warmer water they dance more.'); if (t.size) said.push('Smaller specks dance more.'); const last = S.log && S.log.bars[S.log.bars.length - 1], d = last ? differ(last, REFB) : [], lone = last && [REFB].concat(S.log.bars.slice(0, -1)).some(f => differ(last, f).length === 1), n = ['slide', 'lamp', 'year'].filter(q => t[q]).length + (k ? 1 : 0);
      return (said.length ? said.join(' ') : 'The specks never keep still. Are they alive? Is it the lamp, or the table? Test your suspects.') + (d.length > 1 && !lone ? ' Compared with the first film, your last one changed ' + d.length + ' things at once, so it cannot tell which of them did what. Change one thing at a time.' : '') + (n >= 3 ? ' What is left? The water itself: its particles never stop moving, and they jostle each speck unevenly from all sides. Scientists call this Brownian motion.' : n0 || k ? ' Which suspects are left?' : '');
    },
    phases: S => { return !S.done ? 'What are the atoms of a thing doing when it is a gas, a liquid, ice? Lower the balloon and watch.' : S.p.gas === 'he' ? 'Helium is still a gas here: its atoms hold on to each other too weakly. The gas takes less room because its atoms are slower.' : 'In the ice every atom keeps its place, and shakes. It never stops. In the liquid they touch and slide past each other. In the gas they fly freely, far apart. ' + (S.log.back ? 'And nothing was lost: the litre came back.' : 'Is anything lost? Lift it out and see.'); },
    temperature: S => { const n = racePts(S).length; return !S.done && n < 2 ? 'Is every atom in hot air faster than every atom in cold air? Race them and see.' : 'At any temperature some atoms are slow and some are fast. Temperature tells the average movement energy of the crowd, not of one atom. ' + (rulerFits(S) ? 'Lay a ruler through the points, and it reaches no movement at about −273 °C: the coldest anything can be.' : n >= 3 ? 'Open your graph and lay the ruler through the points.' : 'Race at other temperatures and collect points for your graph.'); },
    total: S => !(S.log && S.log.ice.length) ? 'Which can melt more ice: a little very hot water, or a lot of cool water? Test it.' : 'Temperature tells how much movement energy each particle has on average. Thermal energy is what they all have together. ' + (S.log.ice.length >= 4 ? 'Hotter water gives more, and more water gives more. A lot of cool water can beat a little hot water.' : 'Try other amounts and temperatures, and fill in your map.'),
    thermometer: S => !S.done ? 'A thermometer has to be made. Someone had to decide where the numbers go. Now it is you.' : 'Warm liquid needs more room, because its particles move more. They do not swell. The red climbs until the bulb is as warm as the drink: a thermometer only ever tells its own temperature' + (ownScale(S) ? ', so wait until it holds still.' : '.') + (hasty(S) ? ' Your ' + hasty(S) + ' written while the red was still moving, so your scale is wrong. Go back and mark it again.' : '')
  };
  function equation(S) {
    const E = L.E, eq = ' ' + E.op('=') + ' ';
    return { particles: 'particles left' + eq + 'particles at the start, halved once for each cut', brownian: 'the dance' + eq + 'all the pushes of the water’s particles, added up', phases: 'same atoms' + eq + 'gas, liquid or solid', temperature: 'temperature' + eq + 'average movement energy of the particles', total: 'energy it can give' + eq + 'amount of water × how far above 0 °C', thermometer: 'climb of the red' + eq + E.frac('extra room the liquid needs', 'inside of the tube') }[S.p.setup];
  }
  const EQ_NOTE = {
    particles: 'A drop of 0.05 mL has about 1,670,000,000,000,000,000,000 particles. Yet 70 halvings are enough, because each cut takes away half of all that is left. Hair, cell, germ and virus are typical sizes: real ones vary by about two times.',
    brownian: 'Stretch, beyond this grade. In 1905 Albert Einstein worked out how far a speck should stray if water is made of moving particles. The lab uses his result. The stuff the speck is made of is not in it: only its size, the warmth and how easily the water flows. Real particles sealed in tiny drops inside very old quartz rock are still dancing.',
    phases: 'Argon freezes at −189 °C and boils at −186 °C, so it is liquid only in a narrow band. Liquid nitrogen is colder than both. The atoms in the window really push and pull each other in the computer, with a clock 400 billion times slower; gas, liquid and ice are three separate boxes, and the lab shows the one that matches the tube.',
    temperature: 'The number 1 on the graph is the average movement energy of an atom at 20 °C. Real ovens with an open gate let the fast atoms out more easily. To be fair, the lab turns every atom to face down its tunnel. Stretch: at one temperature helium and argon atoms have the same average movement energy. The lighter ones must be faster.',
    total: 'Stretch, beyond this grade. Each gram of water gives 4.2 J for each °C it cools, and each gram of ice needs 334 J to melt. We count only the energy the water can give before it is as cold as the ice. Water at 0 °C still has plenty of thermal energy: its particles are still moving.',
    thermometer: 'The red liquid is dyed kerosene (lamp oil), because alcohol would boil before 100 °C. For each °C it needs about a thousandth more room. A thousandth of a bulb is a long way in a fine tube. Water boils at 100 °C only near sea level.'
  };

  /* what each set-up asks before it runs */
  const danceOf = p => { if (p.slide === 'germs' && p.Tw <= 50) return 'swim'; const r = BR.meanDist(p.size, p.Tw, FILM) / BR.meanDist(1, 20, FILM); return r < 0.88 ? 'less' : r > 1.12 ? 'more' : 'same'; };
  const slideWords = p => ({ pollen: 'specks from pollen', stone: 'ground stone, which was never alive', soot: 'soot from a flame', germs: 'live germs' }[p.slide]) + ', ' + p.size + ' µm wide, in water at ' + p.Tw + ' °C' + (p.lamp < 100 ? ', with the lamp turned down' : '') + (p.year ? ', on a slide that was sealed a year ago' : '');
  const vess = p => amount(p.mV) + ' at ' + p.mT + ' °C or ' + amount(p.bV) + ' at ' + p.bT + ' °C';
  const PREDICT = {
    particles: { ask: S => 'You cut ' + { water: 'a drop of water', gold: 'a bead of gold', air: 'a bubble of air' }[S.p.mat] + ' in half and throw one half away. Then you cut the rest in half, and go on and on. What happens?', about: S => S.p.mat, options: [{ v: 'few', label: 'It ends after fewer than 20 cuts' }, { v: 'tens', label: 'It ends after 50 to 100 cuts' }, { v: 'thou', label: 'It ends after thousands of cuts' }, { v: 'mil', label: 'It ends after millions of cuts' }, { v: 'never', label: 'It never ends' }],
      answer: S => { const n = lastOf(S); return n < 20 ? 'few' : n <= 100 ? 'tens' : n < 1e5 ? 'thou' : 'mil'; }, now: 'Now hold the red handle of the blade. You can also drag the green flag: when will the piece be as thin as a hair?', done: S => S.done, why: S => 'It ended after ' + lastOf(S) + ' cuts, at one particle. Each cut takes away half of everything that is left, so even a huge number runs out fast. ' + (S.p.mat === 'air' ? 'Most of the bubble was empty space.' : 'Now try ' + (S.log.cuts.air ? 'the others.' : 'a bubble of air.')) },
    brownian: { ask: S => 'The first film shows specks from pollen that never keep still. Your slide holds ' + slideWords(S.p) + '. What will these specks do?', about: S => filmKey(S.p), options: [{ v: 'still', label: 'Lie still' }, { v: 'less', label: 'Dance, but less' }, { v: 'same', label: 'Dance just as much' }, { v: 'more', label: 'Dance more' }, { v: 'swim', label: 'Swim away in runs' }],
      answer: S => danceOf(S.p), now: S => S.p.sv === 'dive' ? 'Go back to the bench and film the slide.' : 'Now film it: tap the ring on the camera.', done: S => S.done, why: S => { const p = S.p, d = differ(p, REFB), a = danceOf(p); if (d.length > 1 && a !== 'swim') return 'But you changed ' + d.length + ' things since the first film: ' + d.map(k => ({ slide: 'the slide', size: 'the size', Tw: 'the water’s temperature', lamp: 'the lamp', year: 'the year' })[k]).join(', ') + '. Which of them did it? One film cannot tell. Change one thing at a time.'; return ({ same: d[0] === 'slide' ? Cap(SLN[p.slide]) + ' was never alive, and it dances like the pollen. So life is not the cause.' : d[0] === 'lamp' ? 'The lamp is not the cause.' : d[0] === 'year' ? 'After a year nothing has run down.' : 'The same film again: the same dance.', less: d[0] === 'size' ? 'A bigger speck is harder to push about.' : 'In colder water the dance is weaker. But it did not stop.', more: d[0] === 'size' ? 'A smaller speck is easier to push about.' : d[0] === 'slide' ? 'So life is not what makes them dance.' : 'In warmer water the dance is stronger.', swim: 'Germs go straight for a while, then turn. That is what alive looks like. The other specks do nothing of the kind.' })[a] +' Which suspect will you test next?'; } },
    phases: { ask: S => S.p.gas === 'ar' ? 'You push a balloon of argon gas into liquid nitrogen, until all the argon is frozen solid. What will its atoms be doing then?' : 'You push a balloon of helium gas into liquid nitrogen at −196 °C and wait. What will become of the helium?', about: S => S.p.gas, options: S => S.p.gas === 'ar' ? [{ v: 'stop', label: 'They have stopped moving' }, { v: 'shake', label: 'They shake, each in its own place' }, { v: 'fly', label: 'They fly about as before' }, { v: 'shrink', label: 'They have shrunk' }] : [{ v: 'ice', label: 'It turns to ice' }, { v: 'liq', label: 'It turns to liquid' }, { v: 'gas', label: 'It stays a gas and takes less room' }, { v: 'gone', label: 'It disappears' }],
      answer: S => S.p.gas === 'ar' ? 'shake' : 'gas', now: S => S.p.gas === 'he' ? 'Now pull the gold ring down, right under, and wait.' : S.wet >= GOAL ? 'Challenge met. Now push it right under and freeze it.' : 'Now pull the gold ring down, right under, and wait until it is all ice. Watch the atom window.', done: S => S.done, why: S => S.p.gas === 'ar' ? 'The ice’s atoms still have an average speed of about 200 m/s, half of what they had in the warm balloon. Only now each stays in its place. Challenge: can you find the height that keeps it all liquid for ' + GOAL + ' s?' : 'It shrank to about a quarter and stopped there. Helium turns to liquid only at −269 °C.' },
    temperature: { ask: S => { const p = S.p; return (p.gA === p.gB ? 'The same gas, ' + RA.GAS[p.gA].name + ', in two ovens: A at 20 °C and B at ' + deg(p.TB) : 'Oven A holds ' + RA.GAS[p.gA].name + ' at 20 °C. Oven B holds ' + RA.GAS[p.gB].name + ' at ' + deg(p.TB)) + '. Both gates open at the same moment. Whose atoms win the race?'; }, about: S => [S.p.gA, S.p.gB, S.p.TB].join(), options: [{ v: 'allB', label: 'Every atom from B beats every atom from A' }, { v: 'B', label: 'Most from B win, but some from A beat some from B' }, { v: 'same', label: 'Neither: the two crowds look the same' }, { v: 'A', label: 'Most from A win, but some from B beat some from A' }, { v: 'allA', label: 'Every atom from A beats every atom from B' }],
      answer: S => ({ same: 'same', 'mostly A': 'A', 'mostly B': 'B' })[RA.answer({ gas: S.p.gA, Tc: TA }, { gas: S.p.gB, Tc: S.p.TB })], now: S => S.p.tv === 'graph' ? 'Go back to the race and open the gates.' : 'Now open the gates: tap the green ring.', done: S => S.done, why: S => { const p = S.p, a = RA.beats(p.gA, TA, p.gB, p.TB), lo = Math.min(a, 1 - a), n = Math.round(lo * 100); return Math.abs(a - 0.5) < 0.02 ? 'The same gas at the same temperature: the same crowd. Yet in each crowd some atoms are slow and some fast.' : 'If you pick one atom from each oven, the slower crowd’s atom still wins ' + (n < 1 ? 'less than once' : n === 1 ? 'about once' : 'about ' + n + ' times') + ' in 100. ' + (p.gA === p.gB ? 'So one atom has no temperature of its own: temperature belongs to the whole crowd.' : Math.abs(p.TB - TA) < 0.5 ? 'Both ovens are equally warm, so the average movement energy is the same. The lighter atoms must be faster.' : (() => { const lB = RA.GAS[p.gB].m < RA.GAS[p.gA].m, hB = p.TB > TA; return lB === hB ? 'Two things helped the ' + (lB ? RA.GAS[p.gB].name : RA.GAS[p.gA].name) + ': its atoms are lighter, and its oven is warmer.' : 'You changed two things that pull against each other: ' + (lB ? RA.GAS[p.gB].name : RA.GAS[p.gA].name) + ' has the lighter atoms, but the other oven is warmer. Here ' + ((a > 0.5) === !lB ? 'being light' : 'being warm') + ' won.'; })()); } },
    total: { ask: S => 'Two penguins, each 300 g of ice at 0 °C. One goes into ' + vess(S.p).replace(' or ', ' in the mug, the other into ') + ' in the bowl. In the end, which water has melted more ice?', about: S => [S.p.mV, S.p.mT, S.p.bV, S.p.bT].join(), options: [{ v: 'mug', label: 'The mug’s water' }, { v: 'bowl', label: 'The bowl’s water' }, { v: 'same', label: 'Both the same' }, { v: 'neither', label: 'Neither melts any' }],
      answer: S => { const a = iceOf(S).ans; return a === 'both gone' ? 'same' : a; }, now: 'Now lower them: tap the green ring on the bar.', done: S => S.done, why: S => { const I = iceOf(S), p = S.p; return I.ans === 'both gone' ? 'Both had enough energy to melt all 300 g. Use less water, or cooler water, to see a difference.' : I.ans === 'same' ? 'Different water, the same amount of melting.' : (I.cross ? 'The mug was ahead at first: it melts fast while it is hot. Then its water ran out of warmth. ' : '') + (I.ans === 'bowl' && p.bT < p.mT ? 'Each particle in the bowl brings less energy, but there are ' + (p.bV / p.mV).toFixed(0) + ' times as many of them.' : I.ans === 'mug' && p.mV < p.bV ? 'There was more water in the bowl, but it was too cool to make up for that.' : p.mT === p.bT ? 'Both waters were equally warm, but the ' + (I.ans === 'bowl' ? 'bowl' : 'mug') + ' had more of it: more particles to give energy.' : p.mV === p.bV ? 'The amounts were equal, but each particle of the warmer water had more to give.' : 'It had more particles, and each of them had more to give.'); } },
    thermometer: { ask: 'You dip the bulb in boiling water, and the red climbs up the tube. What has happened inside the bulb?', about: () => 'x', options: [{ v: 'made', label: 'More red liquid was made' }, { v: 'swell', label: 'Its particles swelled up' }, { v: 'room', label: 'Its particles move more and need more room' }, { v: 'rise', label: 'Heat rises and pulled it up' }],
      answer: () => 'room', now: S => S.p.lens === 'bulb' && S.p.bath === 'air' ? 'Go back to the bench and dip the bulb in the boiling water.' : S.done && !S.saw ? (S.Tb > 90 ? 'Now tap the ring on the bulb and look inside.' : 'Dip it in the boiling water again. Then tap the ring on the bulb and look inside.') : 'Now drag the thermometer over the boiling water and let go. Watch what happens inside the bulb.', done: S => S.done && !!S.saw || goodRead(S), why: 'The particles in the window are the same ones and the same size. But they jostle harder and push each other further apart, so together they need more room. The only way out is up the tube. Now write 0 and 100 on the board.' }
  };
  /* ============================================================
     REGISTRATION
     ============================================================ */
  const gases = Object.keys(RA.GAS).map(k => ({ value: k, label: Cap(RA.GAS[k].name) }));
  L.register({
    id: 'g6c-particle-box',
    grade: 6, unit: '6C', topics: ['C2'],
    subject: 'physics',
    chapter: 'Energy, Heat and Thermal Systems',
    name: 'The Particle Box — Matter, Motion and Temperature',
    exams: ['NGSS MS-PS1-4', 'NGSS MS-PS3-4', 'NGSS MS-PS1-1', 'CAST'],
    weight: 'Core',
    is3D: true,
    autoplay: true,
    stageHint: S => { const p = S.p; return 'Drag to turn · scroll to zoom · ' + { particles: p.pv === 'needle' ? 'gold ring: drag the needle' : S.n >= lastOf(S) ? 'Reset, or choose something else to cut' : 'gold rings: hold the blade, drag the flag', brownian: p.sv === 'dive' ? 'gold ring: back to the bench' : S.go && !S.done ? 'gold ring: knock the table' : 'gold ring: change the slide', phases: 'gold ring: lower or lift the balloon', temperature: p.tv === 'graph' ? 'gold rings: turn the ruler' : 'gold ring: how hot is oven B', total: S.done ? 'change the water to try again' : S.go ? 'gold ring: lift them out to look' : 'gold rings: water levels and temperatures', thermometer: p.lens === 'bulb' ? 'gold ring: back to the bench' : 'gold ring: carry the thermometer' }[p.setup]; },
    predict: PREDICT,
    skipWord: 'Skip the guess',
    plain: S => { const t = PLAIN[S.p.setup]; return typeof t === 'function' ? t(S) : t; },
    lede: '<b>What is everything made of, and is it ever still?</b> Cut a drop in half, and in half again, and see where it leads. Find out what makes dust dance in water. Push a balloon into liquid nitrogen, ' +
      'race atoms out of two ovens, melt two ice penguins and <b>make your own thermometer</b>.',
    params: preset({}),
    presets: [
      { name: 'Cut a drop of water', params: preset({}) },
      { name: 'Cut a bead of gold', params: preset({ mat: 'gold' }) },
      { name: 'Cut a bubble of air', params: preset({ mat: 'air' }) },
      { name: 'Film ground stone', params: preset({ setup: 'brownian' }) },
      { name: 'A slide sealed for a year', params: preset({ setup: 'brownian', slide: 'pollen', year: true }) },
      { name: 'Specks in hot water', params: preset({ setup: 'brownian', slide: 'soot', Tw: 60 }) },
      { name: 'Freeze a balloon of argon', params: preset({ setup: 'phases' }) },
      { name: 'Try to freeze helium', params: preset({ setup: 'phases', gas: 'he' }) },
      { name: 'Race: 20 °C against 300 °C', params: preset({ setup: 'temperature' }) },
      { name: 'Race: 20 °C against −150 °C', params: preset({ setup: 'temperature', TB: -150 }) },
      { name: 'Race: argon against helium, both 20 °C', params: preset({ setup: 'temperature', gB: 'he', TB: 20 }) },
      { name: 'A hot mug against a cool bowl', params: preset({ setup: 'total' }) },
      { name: 'The bowl nearly ice-cold', params: preset({ setup: 'total', bT: 5 }) },
      { name: 'Both at 40 °C, twice as much in the bowl', params: preset({ setup: 'total', mV: 0.25, mT: 40, bV: 0.5, bT: 40 }) },
      { name: 'Make a thermometer', params: preset({ setup: 'thermometer' }) },
      { name: 'A big bulb on a fine tube', params: preset({ setup: 'thermometer', bulb: 1.0 }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, options: SETUPS }] },
      { group: 'What to cut', when: is('particles'), items: [
        { key: 'mat', type: 'select', label: '0.05 mL of', restructure: true, options: [{ value: 'water', label: 'Water' }, { value: 'gold', label: 'Gold' }, { value: 'air', label: 'Air' }] }] },
      { group: 'The slide', when: is('brownian'), items: [
        { key: 'slide', type: 'select', label: 'In the water', restructure: true, options: [{ value: 'pollen', label: 'Specks from pollen' }, { value: 'stone', label: 'Ground stone' }, { value: 'soot', label: 'Soot' }, { value: 'germs', label: 'Live germs' }] },
        { key: 'size', label: 'Width of a speck', min: 0.5, max: 5, step: 0.5, unit: 'µm', fmt: f1, restructure: true },
        { key: 'year', type: 'toggle', label: 'Sealed for a year', restructure: true }] },
      { group: 'Suspects', when: is('brownian'), items: [
        { key: 'Tw', label: 'Temperature of the water', min: 2, max: 60, step: 1, unit: '°C', fmt: f0, restructure: true },
        { key: 'lamp', label: 'Brightness of the lamp', min: 20, max: 100, step: 20, unit: '%', fmt: f0, restructure: true }] },
      { group: 'The balloon', when: is('phases'), items: [
        { key: 'gas', type: 'select', label: 'Filled with', restructure: true, options: [{ value: 'ar', label: 'Argon' }, { value: 'he', label: 'Helium' }] },
        { key: 'h', label: 'Tip of the tube above the liquid', min: -0.05, max: 0.21, step: 0.002, display: true, fmt: v => (v < 0 ? '−' : '') + Math.abs(v * 100).toFixed(1) + ' cm' }, { key: 'look', type: 'select', label: 'Atom window looks into', display: true, options: [{ value: 'tube', label: 'The tip of the tube' }, { value: 'balloon', label: 'The gas that is left' }] }] },
      { group: 'Oven A, 20 °C', when: is('temperature'), items: [{ key: 'gA', type: 'select', label: 'Gas in A', restructure: true, options: gases }] },
      { group: 'Oven B', when: is('temperature'), items: [
        { key: 'gB', type: 'select', label: 'Gas in B', restructure: true, rebuild: true, options: gases },
        { key: 'TB', label: 'Temperature of B', min: -150, max: 500, step: 10, unit: '°C', fmt: v => (v < 0 ? '−' : '') + Math.abs(v), restructure: true },
        { key: 'tv', type: 'select', label: 'Look at', display: true, options: [{ value: 'race', label: 'The race' }, { value: 'graph', label: 'Your graph and the ruler' }] }] },
      { group: 'The mug', when: is('total'), items: [
        { key: 'mV', label: 'Water in the mug', min: 0.1, max: 0.25, step: 0.05, fmt: amount, restructure: true },
        { key: 'mT', label: 'Its temperature', min: 5, max: 95, step: 5, unit: '°C', fmt: f0, restructure: true }] },
      { group: 'The bowl', when: is('total'), items: [
        { key: 'bV', label: 'Water in the bowl', min: 0.5, max: 3, step: 0.25, fmt: amount, restructure: true },
        { key: 'bT', label: 'Its temperature', min: 5, max: 95, step: 5, unit: '°C', fmt: f0, restructure: true }] },
      { group: 'Your thermometer', when: is('thermometer'), items: [
        { key: 'bulb', type: 'select', label: 'Bulb', restructure: true, options: [{ value: 0.1, label: 'Small, 0.1 mL' }, { value: 0.3, label: 'Middle, 0.3 mL' }, { value: 1, label: 'Big, 1 mL' }] },
        { key: 'tube', type: 'select', label: 'Inside of the tube', restructure: true, options: [{ value: 0.5, label: 'Fine, 0.5 mm' }, { value: 0.7, label: 'Middle, 0.7 mm' }, { value: 1, label: 'Wide, 1 mm' }] }] },
      { group: 'Where to dip it', when: is('thermometer'), items: [
        { key: 'bath', type: 'select', label: 'Bulb in', display: true, options: [{ value: 'air', label: 'The air' }, { value: 'ice', label: 'Melting ice' }, { value: 'boil', label: 'Boiling water' }, { value: 'a', label: 'Juice' }, { value: 'b', label: 'Milk' }, { value: 'c', label: 'A tiny cup of tea' }] },
        { key: 'lens', type: 'select', label: 'Look at', display: true, options: [{ value: 'bench', label: 'The bench' }, { value: 'bulb', label: 'The window into the bulb' }] }] }
    ],
    setup,
    step,
    drawStage, onDrag, bloom: false,
    onPointer(S, x, y, down, type) { if (type === 'pointerdown' && window.KITMS) window.KITMS.chipHit(S, x, y); },
    plots: [
      { title: S => ({ particles: 'How thin the piece is', brownian: 'Two specks, one start', phases: 'Temperature in the tube', temperature: 'Two crowds of atoms', total: 'Ice left, minute by minute', thermometer: 'Your scale' })[S.p.setup], draw(S, g) { plot1(S, g); } },
      { title: S => ({ particles: 'Cuts until one is left', brownian: 'How far they stray: your tests', phases: 'The way of one atom', temperature: 'Movement energy and temperature', total: 'Your map: how much, how warm', thermometer: 'Waiting for the bulb' })[S.p.setup], draw(S, g) { plot2(S, g); } }
    ],
    readouts,
    equation,
    eqNote: S => EQ_NOTE[S.p.setup],
    problems: [
      { source: 'NGSS MS-PS1-1 · CAST pattern: scale and quantity',
        q: 'Water needs 70 cuts to come down to one particle. How many does the same bubble of air need?',
        params: preset({ mat: 'air' }),
        predict: { label: 'cuts', unit: '', tol: 0.02 },
        measure: S => PT.lastCut('air'),
        working: 'Cut the bubble to the end: <b>60 cuts</b>. Ten cuts fewer means about 1,000 times fewer particles in the same space: a gas is nearly all empty.' },
      { source: 'NGSS SEP 4 · CAST pattern: comparing two results',
        q: 'Film ground stone, 1 µm wide, at 20 °C and again at 60 °C. How many times as far do the specks stray in hot water?',
        params: preset({ setup: 'brownian', Tw: 60 }),
        predict: { label: 'far ÷ near', unit: 'times', tol: 0.12 },
        measure: S => BR.meanDist(1, 60, 10) / BR.meanDist(1, 20, 10),
        working: 'The films give about 5.7 µm and 3.7 µm. 5.7 ÷ 3.7 = <b>about 1.5 times</b>. Your own films may differ a little: the dance is a matter of chance.' },
      { source: 'NGSS MS-PS1-4 · CAST pattern: reading a graph of temperature against time',
        q: 'Lower the argon balloon right under. On the first graph the line runs flat for a while as the gas turns to liquid. At what temperature?',
        params: preset({ setup: 'phases' }),
        predict: { label: 'temperature', unit: '°C', tol: 0.02 },
        measure: S => PH.AR.boil - 273.15,
        working: 'The first flat step is at <b>−186 °C</b>. While the gas is turning to liquid it gives away energy, but its temperature stands still. The second step, at −189 °C, is the freezing.' },
      { source: 'NGSS MS-PS1-4 · CAST pattern: using a model of particles',
        q: 'Lower the helium balloon right under and wait. How many millilitres does the litre of gas become?',
        params: preset({ setup: 'phases', gas: 'he' }),
        predict: { label: 'volume', unit: 'mL', tol: 0.05 },
        measure: S => 1000 * PH.LN2 / PH.ROOM,
        working: '<b>264 mL</b>, about a quarter. The atoms are slower, push less on the rubber, and the balloon closes in on them. No atom has left.' },
      { source: 'NGSS MS-PS1-4 · CAST pattern: temperature as an average',
        q: 'Race argon at 20 °C against helium at 20 °C. How many times as fast is the average helium atom?',
        params: preset({ setup: 'temperature', gB: 'he', TB: 20 }),
        predict: { label: 'helium ÷ argon', unit: 'times', tol: 0.05 },
        measure: S => RA.mean('he', 20) / RA.mean('ar', 20),
        working: 'The averages are 1,245 and 394 m/s. 1,245 ÷ 394 = <b>about 3.2 times</b>. Yet both read about 1.00 for movement energy: same temperature, same average energy.' },
      { source: 'NGSS MS-PS3-4 · CAST pattern: amount and temperature together',
        q: 'Half a litre of water at 40 °C goes into the bowl. How many grams of its 300 g penguin are left when it is over?',
        params: preset({ setup: 'total', bV: 0.5, bT: 40, mT: 80 }),
        predict: { label: 'ice left in the bowl', unit: 'g', tol: 0.06 },
        measure: S => IC.final(0.5, 40).left * 1000,
        working: 'The bowl leaves <b>49 g</b>. A mug with 250 mL at 80 °C leaves the same: half the water, twice as warm.' },
      { source: 'NGSS MS-ETS1 · CAST pattern: a design and its limits',
        q: 'Make a thermometer with the big bulb and the middle tube. Dip it in all five places: ice, boiling water, juice, milk and tea. In how many of them does the red stay inside the tube?',
        params: preset({ setup: 'thermometer', bulb: 1, tube: 0.7 }),
        predict: { label: 'places it can measure', unit: 'of 5', tol: 0.02 },
        measure: S => Object.values(BATHS).filter(b => TH.heightAt(1, 0.7, b.T) < TH.TUBE_LEN - 0.001).length,
        working: 'In boiling water the red runs out of the top; everywhere else it stays inside: <b>4 of 5</b>. A big bulb makes small differences easy to see, but its range is short. That suits a sick child, not a kettle.' },
      { source: 'Stretch · beyond this grade: an energy sum',
        q: 'Each gram of water gives 4.2 J for each °C it cools, and 334 J melt 1 g of ice. How much ice can 200 g of water at 95 °C melt?',
        params: preset({ setup: 'total' }),
        predict: { label: 'ice melted', unit: 'g', tol: 0.03 },
        measure: S => IC.could(0.2, 95) * 1000,
        working: '200 × 4.2 × 95 = 79,800 J. 79,800 ÷ 334 = <b>about 239 g</b>. The mug’s penguin had 300 g, so about 62 g is left.' }
    ],
    walkthrough: [
      { title: 'Half, and half again', live: true, ask: 'Hold the red handle and keep cutting. Drag the green flag to guess when the piece will be as thin as a hair, a cell, a germ. What do you come to?',
        reveal: '<b>After 70 cuts, to one particle.</b> It is not a tiny wet drop: one particle has no wetness and no shape of a drop. How do we know they are there? Tap the ring beside it, and feel some.', params: preset({}) },
      { title: 'Is it alive?', ask: 'Pollen specks dance in water. Now there is ground stone on the slide. Will it dance too?',
        reveal: '<b>Yes, just as much.</b> So it is not life. Test the other suspects: the lamp, a knock on the table, a year in a sealed slide. Which one stops the dance?', params: preset({ setup: 'brownian' }) },
      { title: 'Who is pushing?', live: true, ask: 'You are beside one speck now, in the water. Watch the yellow arrow. Why does the speck not keep still?',
        reveal: '<b>Water particles hit it from every side, never quite evenly.</b> The pushes do not cancel, so it is shoved this way and that. We cannot see the particles, but we can see the dance.', params: preset({ setup: 'brownian', sv: 'dive' }) },
      { title: 'Freeze a gas', ask: 'The balloon goes into liquid nitrogen until the argon is ice. What will its atoms be doing in the ice?',
        reveal: '<b>Shaking, each in its own place.</b> They never stop. Their average speed is still about 200 m/s. Now lift the balloon out: does it come back? Then try to keep it all liquid for 300 s.', params: preset({ setup: 'phases' }) },
      { title: 'Hot against cold', ask: 'Argon at 20 °C races argon at 300 °C. Will every hot atom win?',
        reveal: '<b>No. Most hot atoms win, but some cold ones beat some hot ones.</b> One atom has no temperature of its own. Temperature is about the average of the crowd.', params: preset({ setup: 'temperature' }) },
      { title: 'How cold can it get?', live: true, ask: 'Race at −100 °C, and at 300 °C, then open your graph. Lay the ruler’s red edge through the points. Where would all movement stop?',
        reveal: '<b>Near −273 °C.</b> No atom can move less than not at all, so nothing can be colder. Helium’s points fall on the same line as argon’s.', params: preset({ setup: 'temperature', TB: -100 }) },
      { title: 'Little and hot, or much and cool?', ask: '200 mL at 95 °C against 2 litres at 20 °C. Which water melts more ice in the end?',
        reveal: '<b>The cool bowl.</b> The mug’s penguin still has 62 g left; the bowl’s is gone. Temperature is each particle’s share. Thermal energy is what all of them have together.', params: preset({ setup: 'total' }) },
      { title: 'Give it numbers', live: true, ask: 'Dip the bulb in ice, wait until the red holds still, and tap to write 0. Do the same in boiling water for 100. Now measure the three drinks.',
        reveal: '<b>About 8, 37 and 62.</b> In the tiny cup of tea you read a little less, because the bulb cooled it. If a reading is off, did you wait long enough?', params: preset({ setup: 'thermometer' }) }
    ],
    quiz: [
      { q: 'You read a thermometer one second after putting it in hot soup. The reading is…', options: ['too high', 'too low', 'exactly right', 'the temperature of the air'], answer: 1,
        why: 'The thermometer shows its own temperature. It needs time to become as warm as the soup.' },
      { q: 'You cut a drop of water in half about 70 times, throwing one half away each time. What is left?', options: ['A very tiny wet drop', 'One particle of water', 'Nothing at all', 'You could go on for ever'], answer: 1,
        why: 'Matter is made of particles. Half of one water particle would not be water.' },
      { q: 'Soot specks jiggle in still water, even in a sealed slide. What makes them move?', options: ['They are alive', 'The light of the lamp', 'Moving water particles that hit them', 'Someone shaking the table'], answer: 2,
        why: 'The hits from all sides are never quite even, so the speck is always being pushed a little.' },
      { q: 'What are the particles doing in an ice cube?', options: ['Nothing: they have stopped', 'Shaking, each in its own place', 'Flying about freely', 'Melting one by one'], answer: 1,
        why: 'Particles never stop moving. In a solid each one stays in its place and shakes.' },
      { q: 'Two rooms have air at the same temperature. What is the same in both?', options: ['The speed of every particle', 'The average movement energy of the particles', 'The number of particles', 'The total thermal energy'], answer: 1,
        why: 'Temperature tells the average. Single particles differ, and a bigger room has more particles and more thermal energy in all.' },
      { q: 'A swimming pool at 20 °C and a cup of tea at 80 °C. Which has more thermal energy?', options: ['The tea, because it is hotter', 'The pool, because it has far more particles', 'They have the same', 'Neither has any'], answer: 1,
        why: 'Each tea particle has more on average, but the pool has millions of times as many particles.' }
    ],
    notes: '<b>Where this shows up.</b><ul>' +
      '<li><b>Hospitals.</b> Nurses wait until a thermometer has settled. A fever thermometer covers only a few degrees, so that each tenth is easy to read.</li>' +
      '<li><b>The sea.</b> Cool sea water stores far more thermal energy than hot air over a desert, simply because there is so much of it. It keeps coasts mild.</li>' +
      '<li><b>Rockets and welding.</b> Gases are carried as cold liquids, because a litre of liquid argon holds more than 800 litres of gas.</li></ul>' +
      '<b>What the lab leaves out.</b> No real blade could cut a germ, and the last pieces are drawn as plain balls. All specks are kept in mid-water, though stone would slowly sink. The dive shows a speck 8 particles wide; a real one is about 3,000. The times of the balloon and of the melting ice are estimates; the amounts at the end are not. The rubber’s own squeeze is left out. The three atom boxes are prepared separately. The tiny cup of tea is covered, so only the bulb cools it.' +
      '<div class="pyq"><em>Misconception to catch</em> “Hotter means more heat.” Ask: how hot is each particle, and how many are there?</div>'
  });

  const MODEL = { G6C2, LUMPS, fairTests, bestFlag, bump, redTop, PLAIN, danceOf, lanesOf, racePts, rulerZero, rulerFits, iceOf, reel, REFB, stateIn, marksOf, ownScale, writeMark, redH, over, BATHS, lastOf, NEXT, heap, PREDICT, SETUPS, STEPS, BASE: () => preset({}) };
  L.models = L.models || {};
  L.models['g6c-particle-box'] = MODEL;
})(window.InsightLab);
