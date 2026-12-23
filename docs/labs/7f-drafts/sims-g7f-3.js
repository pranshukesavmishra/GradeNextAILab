/* ============================================================
   GRADE 7 · UNIT F · NATURAL HAZARDS AND ENGINEERING SOLUTIONS
   7F-3  The Shake-Table Engineering Studio
   (F3.1-F3.5, F4.1-F4.5, F5.1-F5.5; MS-ETS1-1 to 1-4)

   IN WORK: the audited model only. It lives here, not in smartlab/, because every script there is shipped to students.
   ============================================================ */
(function (L) {
  'use strict';
  /* >>> audited model */
  const SHAKE = (() => {
/* 7F-3 The Shake-Table Engineering Studio: the model alone. Plain functions on Q; no DOM, no Float32Array, no Math.random, no Date.
   Units: metres, seconds, kg, N inside; a name says when it is cm, g (parts of gravity) or % . Ground acceleration in m/s2.
   [S#] = numbered source in sources-7f3.md;  EST = our own estimate, never to be shown as measured.
   Straight-line ("bends and springs back") frames: past Q.MARKS stop the real building would yield, so the lab must end the run there. */
const Q = {};
const G = 9.81, TAU = 2 * Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, f) => a + (b - a) * f;
const F64 = n => new Float64Array(n);
/** seeded generator (mulberry32): Q.rng(7)() -> 0..1 */
Q.rng = seed => { let a = (Math.imul(seed | 0, 2654435761) ^ 0x9E3779B9) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = (t + Math.imul(t ^ t >>> 7, 61 | t)) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

/* ============================== 1. BUILDINGS ==============================
   T1 = beat (natural period) of the plain building, s. h = storey height, m. m = mass of one storey, kg (floor area x t/m2: EST 1.0 concrete, 0.12 shed roof).
   Published beats: measured in Californian earthquakes, Goel & Chopra 1997 [S1]; code rule 0.1 s a storey, ASCE 7 [S2]. */
Q.TYPES = {
  hospital: { label: 'hospital', n: 6, h: 3.5, m: 1.6e6, T1: 0.75, z: 0.05, taper: 0.4, wide: 60, deep: 27 }, // concrete frame
  school:   { label: 'school', n: 3, h: 3.5, m: 0.9e6, T1: 0.42, z: 0.05, taper: 0.3, wide: 50, deep: 18 },     // concrete frame, before a hall is opened
  shed:     { label: 'store shed', n: 1, h: 6, m: 0.9e5, T1: 0.45, z: 0.03, taper: 0, wide: 30, deep: 25 },    // one-storey steel frame, light roof
  tower:    { label: 'tower', n: 6, h: 3.0, m: 0.5e6, T1: 0, z: 0.03, taper: 0.4, wide: 25, deep: 20 },          // the towers of `beat`; T1 0 = 0.1 s a storey
};
/** published beats, s. H in metres (the fits are in feet). best = middle of the measured ones, low/high = lines that hold nearly all */
Q.beatRule = (H, kind = 'concrete') => { const f = H / 0.3048, c = { concrete: [0.018, 0.016, 0.023, 0.9], steel: [0.035, 0.028, 0.045, 0.8], braced: [0.02, 0.02, 0.02, 0.75] }[kind]; const p = Math.pow(f, c[3]); return { best: c[0] * p, low: c[1] * p, high: c[2] * p }; };
Q.beatOfStoreys = n => 0.1 * n; // ASCE 7 rule for frames up to 12 storeys [S2]
/** real buildings measured in earthquakes [S1 tables 1 and 2]: storeys, height m, seconds one way, seconds the other */
Q.MEASURED = [ ['San Bernardino', 'steel', 3, 12.6, 0.50, 0.46], ['Pomona', 'concrete', 2, 9.1, 0.27, 0.29], ['San Jose', 'concrete', 5, 19.8, 0.83, 0.83], ['Van Nuys', 'concrete', 7, 20.0, 0.79, 0.88], ['San Bruno', 'concrete', 6, 23.8, 0.85, 1.10], ['Burbank', 'steel', 6, 25.1, 1.36, 1.38], ['Los Angeles', 'concrete', 9, 43.0, 1.39, 1.28], ['Los Angeles', 'concrete', 12, 48.5, null, 1.33], ['North Hollywood', 'concrete', 20, 51.5, 2.60, 2.62], ['San Jose', 'steel', 13, 56.9, 2.22, 2.22], ['Los Angeles', 'steel', 19, 82.3, 3.43, 3.41] ];

/* a set of braces in every bay of one storey (level 1) adds BRACE times that storey's own stiffness: EST, chosen so a fully braced hospital beats at about 0.38 s
   (code low line for braced steel frames 0.48 s [S2]). An oil brake adds damping c = 2 z k / w1 in its storey: EST. */
Q.HALL = 0.25; // design.soft of a ground storey opened into a hall: a quarter of the stiffness, EST
Q.BRACE = 3; Q.STOP_K = 25; // the kerb round the feet is STOP_K times stiffer than all the feet together, at least period 0.12 s: EST

/* symmetric eigenproblem, cyclic Jacobi; returns values ascending with vectors in columns */
function eigSym(A, n) { const a = A.slice(), v = F64(n * n); for (let i = 0; i < n; i++) v[i * n + i] = 1;
  for (let sw = 0; sw < 40; sw++) { let off = 0, dg = 0; for (let i = 0; i < n; i++) { dg += a[i * n + i] ** 2; for (let j = i + 1; j < n; j++) off += a[i * n + j] ** 2; } if (off < 1e-22 * dg) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) { const g = a[p * n + q]; if (Math.abs(g) < 1e-300) continue; const th = (a[q * n + q] - a[p * n + p]) / (2 * g), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const x = a[k * n + p], y = a[k * n + q]; a[k * n + p] = c * x - s * y; a[k * n + q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = a[p * n + k], y = a[q * n + k]; a[p * n + k] = c * x - s * y; a[q * n + k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = v[k * n + p], y = v[k * n + q]; v[k * n + p] = c * x - s * y; v[k * n + q] = s * x + c * y; } } }
  const o = [...Array(n).keys()].sort((i, j) => a[i * n + i] - a[j * n + j]), V = F64(n * n), w = o.map(i => a[i * n + i]); o.forEach((i, k) => { for (let r = 0; r < n; r++) V[r * n + k] = v[r * n + i]; }); return { w, V }; }
function inverse(A, n) { const a = A.slice(), b = F64(n * n); for (let i = 0; i < n; i++) b[i * n + i] = 1;
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(a[r * n + c]) > Math.abs(a[p * n + c])) p = r; if (p !== c) for (let k = 0; k < n; k++) { let t = a[c * n + k]; a[c * n + k] = a[p * n + k]; a[p * n + k] = t; t = b[c * n + k]; b[c * n + k] = b[p * n + k]; b[p * n + k] = t; }
    const d = 1 / a[c * n + c]; for (let k = 0; k < n; k++) { a[c * n + k] *= d; b[c * n + k] *= d; } for (let r = 0; r < n; r++) if (r !== c) { const f = a[r * n + c]; if (f) for (let k = 0; k < n; k++) { a[r * n + k] -= f * a[c * n + k]; b[r * n + k] -= f * b[c * n + k]; } } } return b; }
const chainK = (k, n) => { const K = F64(n * n); for (let i = 0; i < n; i++) { K[i * n + i] += k[i]; if (i) { K[(i - 1) * n + i - 1] += k[i]; K[i * n + i - 1] -= k[i]; K[(i - 1) * n + i] -= k[i]; } } return K; };
function modes(m, k) { const n = m.length, K = chainK(k, n), A = F64(n * n); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) A[i * n + j] = K[i * n + j] / Math.sqrt(m[i] * m[j]); const E = eigSym(A, n);
  return { w: E.w.map(x => Math.sqrt(Math.max(0, x))), phi: (i, j) => E.V[i * n + j] / Math.sqrt(m[i]) }; } // mass-normalised
/** the frame of one design.
 design = { type, n, h, T1, z (own damping), soft: how stiff the ground storey is, 1 = like the others, 0.25 = open hall,
   braces: [level per storey, 0 to 1], brakes: [extra damping per storey, 0 to 0.4], feet: { T s, z, gap m } or null, weight: { mu share of the building, tune, z } or null } */
Q.frame = d => { const P = Object.assign({}, Q.TYPES[d.type || 'hospital'], d), n = clamp(Math.round(P.n), 1, 30), T1 = P.T1 || Q.beatOfStoreys(n), at = (a, i) => a ? (typeof a === 'number' ? a : a[i] || 0) : 0;
  const m = Array(n).fill(P.m), k0 = m.map((_, i) => n > 1 ? 1 - P.taper * i / (n - 1) : 1), w0 = modes(m, k0).w[0], s = (TAU / T1 / w0) ** 2, base = k0.map(x => x * s), k = base.map((x, i) => x * (i === 0 ? P.soft || 1 : 1) + x * Q.BRACE * clamp(at(P.braces, i), 0, 1));
  const M = modes(m, k), C = F64(n * n); // the frame's own damping: the same share z in every mode
  for (let j = 0; j < n; j++) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) C[a * n + b] += 2 * P.z * M.w[j] * m[a] * M.phi(a, j) * m[b] * M.phi(b, j);
  const cb = k.map((x, i) => 2 * clamp(at(P.brakes, i), 0, 1) * base[i] / M.w[0]);
  for (let i = 0; i < n; i++) { C[i * n + i] += cb[i]; if (i) { C[(i - 1) * n + i - 1] += cb[i]; C[i * n + i - 1] -= cb[i]; C[(i - 1) * n + i] -= cb[i]; } }
  const feet = P.feet && P.feet.T > 0 ? Object.assign({ z: 0.15, gap: 0.4 }, P.feet) : null, wt = P.weight && P.weight.mu > 0 ? Object.assign({ tune: 0, z: 0 }, P.weight) : null, f = feet ? 1 : 0, N = n + f + (wt ? 1 : 0);
  const MM = F64(N), KK = F64(N * N), CC = F64(N * N), K = chainK(k, n), put = (A, S) => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = S[i * n + j]; A[(i + f) * N + j + f] += v; if (f) { A[(i + 1) * N] -= v; A[j + 1] -= v; A[0] += v; } } };
  put(KK, K); put(CC, C); for (let i = 0; i < n; i++) MM[i + f] = m[i]; let kb = 0, kc = 0, cc = 0, Mt = n * P.m + (f ? P.m : 0);
  if (f) { MM[0] = P.m; const w = TAU / feet.T; kb = Mt * w * w; KK[0] += kb; CC[0] += 2 * feet.z * Mt * w; kc = Math.max(Q.STOP_K * kb, Mt * (TAU / 0.5) ** 2); cc = 2 * 0.1 * Math.sqrt(kc * Mt); }
  let wT = null; if (wt) { // Den Hartog's best tuning for a weight hung in a building shaken at its foot, unless told otherwise [S14]; the weight hangs from the roof
    const g = M.phi(n - 1, 0) ** 2, mu = wt.mu * n * P.m * g, tune = wt.tune || 1 / (1 + mu), z = wt.z || Math.sqrt(3 * mu / (8 * (1 + mu))), mw = wt.mu * n * P.m, w = M.w[0] * tune, a = N - 1, r = N - 2; // mu = effective share in the first mode
    MM[a] = mw; for (const [A, v] of [[KK, mw * w * w], [CC, 2 * z * mw * w]]) { A[a * N + a] += v; A[r * N + r] += v; A[a * N + r] -= v; A[r * N + a] -= v; } wT = { T: TAU / w, z, kg: mw, long: G / (w * w) }; }
  return { P, n, N, f, h: P.h, m: MM, k, base, K: KK, C: CC, T1: TAU / M.w[0], T: M.w.map(w => TAU / w), shape: Array.from({ length: n }, (_, i) => M.phi(i, 0) / M.phi(n - 1, 0)), feet, wt: wT, kb, kc, cc, gap: feet ? feet.gap : 0, mass: Mt }; };
/** the beats of the whole thing on its feet, s, longest first (damping left out) */
Q.beats = d => { const F = d.N ? d : Q.frame(d), n = F.N, A = F64(n * n); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) A[i * n + j] = F.K[i * n + j] / Math.sqrt(F.m[i] * F.m[j]); return eigSym(A, n).w.map(x => TAU / Math.sqrt(Math.max(x, 1e-12))); };

/* stepping: Newmark, average acceleration (keeps energy exactly for a straight-line frame). step(ag) takes the ground acceleration at the END of the step.
   u, v = movement and speed relative to the ground; A = floor acceleration as a sensor on the floor reads it (absolute), m/s2. */
Q.live = (d, dt = 0.01) => { const F = d.N ? d : Q.frame(d), N = F.N, n = F.n, f = F.f, S = F64(N * N); let q = dt * dt / 4, hd = dt / 2;
  const make = (kc, cc) => { for (let i = 0; i < N * N; i++) S[i] = hd * F.C[i] + q * F.K[i]; for (let i = 0; i < N; i++) S[i * N + i] += F.m[i]; S[0] += q * kc + hd * cc; return inverse(S, N); };
  let I0 = make(0, 0), I1 = f ? make(F.kc, F.cc) : null, fine = null; const u = F64(N), v = F64(N), a = F64(N), up = F64(N), vp = F64(N), r = F64(N), an = F64(N), A = F64(n + 1);
  const L = { F, t: 0, u, v, a, A, drift: F64(n), foot: 0, swing: 0, hit: false, base: 0, E: { in: 0, lost: 0, kin: 0, spring: 0 }, ag: 0 };
  const solve = Inv => { for (let i = 0; i < N; i++) { let s = 0; const o = i * N; for (let j = 0; j < N; j++) s += Inv[o + j] * r[j]; an[i] = s; } };
  L.reset = () => { u.fill(0); v.fill(0); a.fill(0); A.fill(0); L.drift.fill(0); L.t = L.foot = L.swing = L.base = L.ag = 0; L.hit = false; L.E = { in: 0, lost: 0, kin: 0, spring: 0 }; return L; };
  // near the kerb a step is cut in eight, so that a bump neither makes nor loses energy
  L.step = (ag, push = 0) => { if (f && Math.abs(u[0]) + 1.5 * dt * Math.abs(v[0]) > F.gap) { if (!fine) { const D = dt; dt = D / 8; q = dt * dt / 4; hd = dt / 2; const a0 = make(0, 0), a1 = make(F.kc, F.cc); dt = D; q = dt * dt / 4; hd = dt / 2; fine = [a0, a1]; }
      const D = dt, b0 = I0, b1 = I1, g0 = L.ag; dt = D / 8; q = dt * dt / 4; hd = dt / 2; I0 = fine[0]; I1 = fine[1]; let hit = false; for (let k = 1; k <= 8; k++) { one(g0 + (ag - g0) * k / 8, push); hit = hit || L.hit; } L.hit = hit; dt = D; q = dt * dt / 4; hd = dt / 2; I0 = b0; I1 = b1; return L; } return one(ag, push); };
  const one = (ag, push) => { let i, j; for (i = 0; i < N; i++) { up[i] = u[i] + dt * v[i] + q * a[i]; vp[i] = v[i] + hd * a[i]; } // push = wind, m/s2 on every storey's mass
    for (i = 0; i < N; i++) { let s = -F.m[i] * ag; if (push && i >= f && i < n + f) s += F.m[i] * push; const o = i * N; for (j = 0; j < N; j++) s -= F.C[o + j] * vp[j] + F.K[o + j] * up[j]; r[i] = s; }
    solve(I0); let hit = false; if (f) { const x = up[0] + q * an[0]; if (Math.abs(x) > F.gap) { const g = Math.sign(x) * F.gap; r[0] -= F.kc * (up[0] - g) + F.cc * vp[0]; solve(I1); hit = true; } }
    let win = 0, lost = 0; for (i = 0; i < N; i++) { const vn = vp[i] + hd * an[i]; win -= dt * F.m[i] * (v[i] + vn) / 2 * ((ag + L.ag) / 2 - (push && i >= f && i < n + f ? push : 0)); r[i] = (v[i] + vn) / 2; v[i] = vn; u[i] = up[i] + q * an[i]; a[i] = an[i]; }
    for (i = 0; i < N; i++) { const o = i * N; let s = 0; for (j = 0; j < N; j++) s += F.C[o + j] * r[j]; lost += dt * r[i] * s; } if (hit) lost += dt * F.cc * r[0] * r[0];
    L.E.in += win; L.E.lost += lost; L.ag = ag; L.t += dt; L.hit = hit; A[0] = (f ? a[0] : 0) + ag; for (i = 0; i < n; i++) { A[i + 1] = a[i + f] + ag; L.drift[i] = (u[i + f] - (i + f ? u[i + f - 1] : 0)) / F.h * 100; } // % = cm of lean for each metre
    L.foot = f ? u[0] : 0; L.swing = F.wt ? u[N - 1] - u[N - 2] : 0; L.base = f ? F.kb * u[0] : F.k[0] * u[0]; return L; };
  L.energy = () => { let kin = 0, sp = 0; for (let i = 0; i < N; i++) { kin += F.m[i] * v[i] * v[i] / 2; for (let j = 0; j < N; j++) sp += u[i] * F.K[i * N + j] * u[j] / 2; } if (f && Math.abs(u[0]) > F.gap) sp += F.kc * (Math.abs(u[0]) - F.gap) ** 2 / 2; L.E.kin = kin; L.E.spring = sp; return L.E; };
  return L; };
/** one whole run -> peaks. a = ground acceleration m/s2 every dt s; scale = strength dial. The record is read at half steps (0.01 s) between its points.
 { lean: % per storey, leanMax, leanAt (storey, 0 = ground), jolt: g per floor (0 = lowest slab, n = roof), joltMax, joltTop, footCm, roofCm (roof against the lowest slab), swingCm, hits, baseShare (sideways force / weight), first: {key: s}, energyErr }.
 trace: true adds t, roof, foot, jolt lists every record step */
Q.run = (d, a, dt = 0.02, o = {}) => { const L = Q.live(d, dt / 2), F = L.F, n = F.n, s = o.scale == null ? 1 : o.scale, lean = F64(n), jolt = F64(n + 1), R = { lean, jolt, footCm: 0, roofCm: 0, swingCm: 0, hits: 0, baseShare: 0, first: {} }, tr = o.trace ? { foot: [], roof: [], top: [], lean: [] } : null, marks = o.marks; let was = false, p = 0, dm = 0;
  for (let i = 0; i < a.length; i++) { const b = a[i] * s; for (let h = 0; h < 2; h++) { L.step(h ? b : (p + b) / 2);
      for (let j = 0; j < n; j++) { const x = Math.abs(L.drift[j]); if (x > lean[j]) { lean[j] = x; if (marks) for (const k in marks) if (marks[k].lean && x > marks[k].lean && R.first[k] == null) R.first[k] = L.t; } }
      for (let j = 0; j <= n; j++) { const x = Math.abs(L.A[j]) / G; if (x > jolt[j]) { jolt[j] = x; if (marks) for (const k in marks) if (marks[k].jolt && x > marks[k].jolt && R.first[k] == null) R.first[k] = L.t; } }
      const w = Math.abs(L.foot); if (w > R.footCm) R.footCm = w; const top = Math.abs(L.u[n - 1 + F.f] - (F.f ? L.u[0] : 0)); if (top > dm) dm = top; if (L.swing > R.swingCm || -L.swing > R.swingCm) R.swingCm = Math.abs(L.swing); if (L.hit && !was) R.hits++; was = L.hit; const bs = Math.abs(L.base) / (F.mass * G); if (bs > R.baseShare) R.baseShare = bs; }
    p = b; if (tr) { tr.foot.push(L.foot * 100); tr.roof.push((L.u[n - 1 + F.f]) * 100); tr.top.push(L.A[n] / G); let m = 0; for (let j = 0; j < n; j++) if (Math.abs(L.drift[j]) > Math.abs(m)) m = L.drift[j]; tr.lean.push(m); } }
  R.footCm *= 100; R.swingCm *= 100; R.roofCm = dm * 100; R.leanMax = Math.max(...lean); R.leanAt = lean.indexOf(R.leanMax); R.joltMax = Math.max(...jolt); R.joltTop = jolt[n]; R.T1 = F.T1; const E = L.energy(); R.E = E; R.energyErr = Math.abs(E.in - E.lost - E.kin - E.spring) / Math.max(E.in, E.lost, 1e-9); if (tr) R.trace = tr; return R; };

/* ============================== 2. THE TABLE AND THE GROUND ============================== */
/** the largest real table, E-Defense (Japan): 20 x 15 m, carries 1200 t, sideways 9 m/s2, 2 m/s, 1 m each way [S5]. So one real 6-storey building of a small plan; ours, with three hospitals on it, is a drawing */
Q.TABLE = { a: 9, v: 2, d: 1, load: 1.2e6, wide: 20, deep: 15 };
/** the longest stroke (m, middle to end) the table can give at f turns a second */
Q.strokeMax = f => Math.min(Q.TABLE.d, Q.TABLE.v / (TAU * f), Q.TABLE.a / (TAU * f) ** 2);
/** the hand crank. step(dt, f Hz 0-8, stroke m) -> table {x, v, a}. The wheel is heavy: speed and stroke follow the hand in about 0.3 s, so the table never jumps. It gives at most 0.82 of the table's limit */
Q.crank = (lag = 0.3) => { const c = { x: 0, v: 0, a: 0, f: 0, s: 0, ph: 0, turns: 0 }; let f1 = 0, s1 = 0; c.step = (dt, f, s) => { f = clamp(f, 0, 8); const k = 1 - Math.exp(-2 * dt / lag); f1 += (f - f1) * k; const fo = c.f; c.f += (f1 - c.f) * k; const so = c.s; const top = .82 * Q.strokeMax(Math.max(c.f, f1, f, .05)); s1 += (Math.min(s, top) - s1) * k; c.s += (s1 - c.s) * k; const cap = .9 * Q.strokeMax(Math.max(c.f, .05)); if (c.s > cap) c.s = cap; c.ph += TAU * (fo + c.f) / 2 * dt; c.turns = c.ph / TAU; const x = c.s * Math.sin(c.ph), v = 2 * (x - c.x) / dt - c.v, vn = c.s * TAU * c.f * Math.cos(c.ph) + (c.s - so) / dt * Math.sin(c.ph); c.a = clamp((vn - c.v) / dt, -12, 12); c.v = vn; c.x = x; return c; }; return c; };
/** textbook: steady sway of a one-weight building over the table's stroke, shaken once every Tg s (T own beat, z damping) */
Q.swayTimes = (T, Tg, z) => { const r = T / Tg; return r * r / Math.sqrt((1 - r * r) ** 2 + (2 * z * r) ** 2); };

/* Boore & Atkinson 2008: how hard a one-weight building of each beat is pushed (5 % damping), g. Middle of many records, fault type unspecified [S3].
   rows: beat s | c1 c2 c3 h | e1 e5 e6 e7 Mh | site blin b1 b2. Same family as lab 1's peaks (Q.peaks is only for tests: in the lab hand over lab 1's pgaG and pgvCms). */
const BA = [[0, -.6605, .1197, -.01151, 1.35, -.53804, .28805, -.10164, 0, 6.75, -.36, -.64, -.14], [.05, -.717, .1317, -.01151, 1.35, -.28476, .06369, -.15752, 0, 6.75, -.29, -.64, -.11], [.075, -.7205, .1237, -.01151, 1.55, .00767, .0117, -.17051, 0, 6.75, -.23, -.64, -.11], [.1, -.7081, .1117, -.01151, 1.68, .20109, .04697, -.15948, 0, 6.75, -.25, -.6, -.13], [.15, -.6961, .09884, -.01113, 1.86, .46128, .1799, -.14539, 0, 6.75, -.28, -.53, -.18], [.2, -.583, .04273, -.00952, 1.98, .5718, .52729, -.12964, .00102, 6.75, -.31, -.52, -.19], [.25, -.5726, .02977, -.00837, 2.07, .51884, .6088, -.13843, .08607, 6.75, -.39, -.52, -.16], [.3, -.5543, .01955, -.0075, 2.14, .43825, .64472, -.15694, .10601, 6.75, -.44, -.52, -.14], [.4, -.6443, .04394, -.00626, 2.24, .3922, .7861, -.07843, .02262, 6.75, -.5, -.51, -.1], [.5, -.6914, .0608, -.0054, 2.32, .18957, .76837, -.09054, 0, 6.75, -.6, -.5, -.06], [.75, -.7408, .07518, -.00409, 2.46, -.21338, .75179, -.14053, .10302, 6.75, -.69, -.47, 0], [1, -.8183, .1027, -.00334, 2.54, -.46896, .6788, -.18257, .05393, 6.75, -.7, -.44, 0], [1.5, -.8303, .09793, -.00255, 2.66, -.86271, .70689, -.2595, .19082, 6.75, -.72, -.4, 0], [2, -.8285, .09432, -.00217, 2.73, -1.22652, .77989, -.29657, .29888, 6.75, -.73, -.38, 0], [3, -.7844, .07282, -.00191, 2.83, -1.82979, .77966, -.45384, .67466, 6.75, -.74, -.34, 0], [4, -.6854, .03758, -.00191, 2.89, -2.24656, 1.24961, -.35874, .79508, 6.75, -.75, -.31, 0], [5, -.5096, -.02391, -.00191, 2.93, -1.28408, .14271, -.39006, 0, 8.5, -.75, -.291, 0], [7.5, -.3724, -.06568, -.00191, 3, -1.43145, .52407, -.37578, 0, 8.5, -.692, -.247, 0]];
const BAV = [0, -.8737, .1006, -.00334, 2.54, 5.00121, .18322, -.12736, 0, 8.5, -.6, -.5, -.06];
const baRock = (c, M, d) => { const R = Math.hypot(d, c[4]), m = M - c[9]; return Math.exp((m <= 0 ? c[5] + c[6] * m + c[7] * m * m : c[5] + c[8] * m) + (c[1] + c[2] * (M - 4.5)) * Math.log(R) + c[3] * (R - 1)); };
const baSite = (c, vs, p) => { const b1 = c[11], b2 = c[12], bn = vs <= 180 ? b1 : vs <= 300 ? (b1 - b2) * Math.log(vs / 300) / Math.log(0.6) + b2 : vs < 760 ? b2 * Math.log(vs / 760) / Math.log(300 / 760) : 0; let f; if (p <= .03) f = bn * Math.log(.6); else if (p <= .09) { const dx = Math.log(3), dy = bn * Math.log(1.5), A = (3 * dy - bn * dx) / dx ** 2, B = -(2 * dy - bn * dx) / dx ** 3, L = Math.log(p / .03); f = bn * Math.log(.6) + A * L * L + B * L ** 3; } else f = bn * Math.log(p / .1); return Math.exp(c[10] * Math.log(vs / 760) + f); };
Q.VS = { rock: 760, mud: 150 };
Q.peaks = (M, km, site) => { const vs = Q.VS[site] || site, p = baRock(BA[0], M, km); return { pgaG: p * baSite(BA[0], vs, p), pgvCms: baRock(BAV, M, km) * baSite(BAV, vs, p) }; };
/** published push (g) on a one-weight building of beat T s, 5 % damping */
Q.published = (T, M, km, site) => { const vs = Q.VS[site] || site, p = baRock(BA[0], M, km), at = i => baRock(BA[i], M, km) * baSite(BA[i], vs, p), e = BA.length - 1; T = clamp(T, 0, 7.5); if (T <= BA[1][0]) { return lerp(at(0), at(1), clamp((T - .02) / .03, 0, 1)); } let i = 1; while (i < e - 1 && BA[i + 1][0] < T) i++; const f = Math.log(T / BA[i][0]) / Math.log(BA[i + 1][0] / BA[i][0]); return Math.exp(lerp(Math.log(at(i)), Math.log(at(i + 1)), f)); };

/* the push on one-weight buildings: exact step for a record that is straight between its points */
const sdof = (a, dt, T, z) => { const w = TAU / T, wd = w * Math.sqrt(1 - z * z), e = Math.exp(-z * w * dt), s = Math.sin(wd * dt), c = Math.cos(wd * dt), r = z / Math.sqrt(1 - z * z), w2 = w * w, tz = 2 * z / (w * dt);
  const A = e * (r * s + c), B = e * s / wd, Cc = (tz + e * (((1 - 2 * z * z) / (wd * dt) - r) * s - (1 + tz) * c)) / w2, D = (1 - tz + e * ((2 * z * z - 1) / (wd * dt) * s + tz * c)) / w2, A1 = -e * w / Math.sqrt(1 - z * z) * s, B1 = e * (c - r * s), C1 = (-1 / dt + e * ((w / Math.sqrt(1 - z * z) + r / dt) * s + c / dt)) / w2, D1 = (1 - e * (r * s + c)) / (w2 * dt);
  let u = 0, v = 0, m = 0; for (let i = 1; i < a.length; i++) { const p = -a[i - 1], q = -a[i], un = A * u + B * v + Cc * p + D * q; v = A1 * u + B1 * v + C1 * p + D1 * q; u = un; const x = u < 0 ? -u : u; if (x > m) m = x; } return m * w2; };
/** push (g) = w^2 x largest sway, for a list of beats */
Q.spectrum = (a, dt, Ts, z = .05) => Ts.map(T => sdof(a, dt, T, z) / G);
/** largest speed cm/s, largest movement cm, acceleration g, and how the record ends */
Q.motion = (a, dt) => { let v = 0, x = 0, V = 0, X = 0, A = 0; for (let i = 0; i < a.length; i++) { const p = i ? a[i - 1] : 0, vn = v + (p + a[i]) / 2 * dt; x += v * dt + (p / 3 + a[i] / 6) * dt * dt; v = vn; V = Math.max(V, Math.abs(v)); X = Math.max(X, Math.abs(x)); A = Math.max(A, Math.abs(a[i])); } return { pgaG: A / G, pgvCms: V * 100, pgdCm: X * 100, endV: v * 100, endX: x * 100 }; };
/* take away a slow drift so that the ground ends at rest where it began (two smooth curves in speed) */
function rest(a, dt) { const n = a.length, D = (n - 1) * dt; let v = 0, x = 0; for (let i = 1; i < n; i++) { x += v * dt + (a[i - 1] / 3 + a[i] / 6) * dt * dt; v += (a[i - 1] + a[i]) / 2 * dt; } const b = 2 * (x - v * D / 2) / D; // speed taken away: v*(1-cos(pi t/D))/2 + b*sin^2(pi t/D)
  for (let i = 0; i < n; i++) { const t = i * dt; a[i] -= v * Math.PI / D / 2 * Math.sin(Math.PI * t / D) + b * Math.PI / D * Math.sin(TAU * t / D); } return a; }
Q.TONES = 200;
/** the ground's record for the table: { a: acceleration m/s2 every dt = 0.02 s, dt, dur, pgaG, pgvCms, pgdCm, spec: [[beat, ours g, published g]] }.
 o = { site: 'rock' | 'mud', M, km, pgaG, pgvCms (lab 1's own peaks for that town), seed, dur }.
 200 tones 0.2 to 24 Hz with seeded phases; their sizes are turned until every beat is pushed as hard as published; then both peaks are set exactly. */
Q.quake = (o = {}) => { const site = o.site || 'rock', M = o.M || 6.9, km = o.km == null ? (site === 'mud' ? 40 : 20) : o.km, P = Q.peaks(M, km, site), pga = (o.pgaG || P.pgaG) * G, pgv = (o.pgvCms || P.pgvCms) / 100, seed = o.seed || 1, dt = .02, soft = site === 'mud', strong = o.strong || clamp(Math.exp(.9368 * M - 2.2393 + (1.5686 - .1953 * M) * Math.log(Math.hypot(km, 3.9)) - .3478 * Math.log(Q.VS[site] || site) - .11), 6, 24), t0 = 2.5, tail = soft ? 5 : 3, dur = o.dur || Math.min(50, Math.ceil(t0 + strong + tail * 3.2)), n = Math.round(dur / dt) + 1; // strong shaking, s: Bommer et al. 2009 [S4]
  const key = [site, M, km, pga.toFixed(4), pgv.toFixed(5), seed, dur].join('|'), store = Q.quake.c || (Q.quake.c = new Map()); if (store.has(key)) return store.get(key);
  const r = Q.rng(seed * 101 + (soft ? 7 : 3)), J = Q.TONES, f = [], amp = F64(J), W = []; const env = t => (t < t0 ? (t / t0) ** 2 : t < t0 + strong ? 1 : Math.exp(-(t - t0 - strong) / tail)) * (t > dur - 2 ? .5 - .5 * Math.cos(Math.PI * (dur - t) / 2) : 1);
  const E = F64(n); for (let i = 0; i < n; i++) E[i] = env(i * dt);
  for (let j = 0; j < J; j++) { const x = .2 * Math.pow(120, (j + r()) / J), ph = r() * TAU, w = F64(n), c = 2 * Math.cos(TAU * x * dt); f.push(x); w[0] = Math.sin(ph); w[1] = Math.sin(ph + TAU * x * dt); for (let i = 2; i < n; i++) w[i] = c * w[i - 1] - w[i - 2]; for (let i = 0; i < n; i++) w[i] *= E[i]; W.push(w); }
  const T = []; for (let i = 0; i < 34; i++) T.push(.05 * Math.pow(6 / .05, i / 33)); const kA = pga / G / P.pgaG, want = T.map(x => Q.published(x, M, km, site) * kA);
  const pub = x => Q.published(x, M, km, site) * kA; f.forEach((x, j) => { amp[j] = pub(1 / x) * G * .1; }); const a = F64(n), sum = () => { a.fill(0); for (let j = 0; j < J; j++) { const w = W[j], q = amp[j]; for (let i = 0; i < n; i++) a[i] += q * w[i]; } rest(a, dt); };
  const fix = () => T.map((x, i) => Math.log(want[i] * G / sdof(a, dt, x, .05))), at = (R, x) => { const u = clamp(Math.log(x / .05) / Math.log(120) * 33, 0, 32.999), i = Math.floor(u); return lerp(R[i], R[i + 1], u - i); };
  for (let it = 0; it < 9; it++) { sum(); const R = fix(); for (let j = 0; j < J; j++) amp[j] *= Math.exp(clamp(at(R, 1 / f[j]), -1, 1) * .8); }
  // both peaks: a short push (0.12 s) is added or taken away at the instant of the hardest jolt, a slow one (1.6 s) at the instant of the fastest movement, until both are lab 1's
  let mo; const bump = (i0, size, per, sig) => { const k = Math.ceil(4 * sig / dt); for (let i = Math.max(1, i0 - k); i < Math.min(n - 1, i0 + k); i++) { const x = (i - i0) * dt; a[i] += size * Math.exp(-x * x / (2 * sig * sig)) * Math.cos(TAU * x / per); } };
  const slow = (i0, dv) => { const per = 1.6, sig = .45, k = Math.ceil(4 * sig / dt), g = t => Math.exp(-t * t / (2 * sig * sig)) * Math.cos(TAU * t / per); for (let i = Math.max(1, i0 - k); i < Math.min(n - 1, i0 + k); i++) { const x = (i - i0) * dt; a[i] += dv * (g(x + dt / 2) - g(x - dt / 2)) / dt; } };
  for (let it = 0; it < 160; it++) { mo = Q.motion(a, dt); const ea = pga / G / mo.pgaG - 1, ev = pgv * 100 / mo.pgvCms - 1; if (Math.abs(ea) < .003 && Math.abs(ev) < .003) break; let v = 0, iv = 0, ia = 0, mv = 0, ma = 0, vs = 1; for (let i = 1; i < n; i++) { v += (a[i - 1] + a[i]) / 2 * dt; if (Math.abs(v) > mv) { mv = Math.abs(v); iv = i; vs = Math.sign(v); } if (Math.abs(a[i]) > ma) { ma = Math.abs(a[i]); ia = i; } }
    if (Math.abs(ev) >= .003) slow(iv, vs * clamp(ev, -.1, .1) * mo.pgvCms / 100); if (Math.abs(ea) >= .003) bump(ia, Math.sign(a[ia]) * clamp(ea, -.1, .1) * mo.pgaG * G, .12, .05); rest(a, dt); }
  const s = pga / G / mo.pgaG; for (let i = 0; i < n; i++) a[i] *= s; mo = Q.motion(a, dt); const out = Object.assign({ a, dt, dur, site, strong, M, km }, mo, { spec: T.map((x, i) => [x, sdof(a, dt, x, .05) / G, want[i]]) }); if (store.size > 12) store.clear(); store.set(key, out); return out; };
/** the strength dial: 1 = "your record as it was". The label must say "your record, 3 times as strong" */
Q.DIAL = { min: .5, max: 5, step: .25 };

/* 17 January 1994, 4:31 in the morning, Los Angeles: REAL records, public data of the California Geological Survey through CESMD [S6]. Acceleration every 0.02 s, 30 s.
   Must be credited: "Data: California Geological Survey (CSMIP) and USGS, Center for Engineering Strong Motion Data". */
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', unpack = (s, lsb) => { const a = F64(s.length / 2); for (let i = 0; i < a.length; i++) a[i] = (B64.indexOf(s[2 * i]) * 64 + B64.indexOf(s[2 * i + 1]) - 2048) * lsb / 100; const n = a.length; for (let i = 0; i < 100; i++) a[n - 1 - i] *= i / 100; for (let i = 0; i < 12; i++) a[i] *= i / 12; return rest(a, .02); };
Q.REAL = {
  usc: { label: 'the ground beside the university hospital on rubber feet, Los Angeles', station: 'CSMIP 24605, 5 deg', pgaG: .493, pgvCms: 31.1, lsb: .25, s: 'fSfrfnese4fxhFg0f8frg1fYhIgienflfOgigqgAf4hwi0iiigjhimhif2eZcDaqbcbOejiLkTlelNj0gLc1eDh3fsaLaZYmWzYcZZbXjmqhuCtxrKrNn8dOZhaEZmX0aheNeHb5llfZgFZCdPgEfrjnmclggbcgdbbrcNidkxkSllh3bBa4hVkOeUgejegJeUcJbofFgHfoh6iThri0e_c0iBligfekcHY5ZodGfGe1hAkmk3jgivkHjdkPj6iQgwdVeieReig_ejbEX6aicxdmh6mJovn_lXgvcWaza4bZcKdlgmhffPeTfkg9hzhjgBfTgBiIf8eyf5h1hFgheoaWdtgqjdjDiJgKhmeubmbyc8eqhbgrf1eDhClmnaoRoNoRjBbJWfVWYobwhQjMixiegKeYemc6ZedjjRlKlgiZizjdgTd1bHedgHeXflflfljBkTiGd4e8imiUiUhIgcfyf6frdtbIZdbSaRabeEhvhIhqf3fQh_gqgVg2gbhpgDgNiMhwgZhbeJcfeJfoewfHgqgJgbejeXh7jTjBlPn6oBlaihhMfPgBggchdFhJfBf-m_o4kmXPRwQVQtV-gFj-n5ufu-rkiDaddheziioelzcOTaPnMwNEPNQKQHV0b_l1xA4g3k4k-N4Bw9m1gscET4RrRLL3RQZIb_X-XLczh7k9lUiAeagKjKk4oVoRl3kpiRffcTc7czcdbrd8dTeAmgpSnLkJjdiifTeie5cVaSdIdLZrZfaycwe2e-efgKjokUjaiWi4ioiFhZgliIgvguf9eUdWbbb7fyhvg4gogFe6c8dTgwjikElSnbmWiSgdjykMfyc2cYbQaJcYfJgrgJgUfWcQanb6eKdldPfEgbf8f4hciChohsgKeTdncPdAgdh5hYhIhWgdgHh2kXl-k2kEkajFikhQgOfOdydfc5b_aKZaaub-eQiRl0mUmYlKjAiAhCgkgGh5hVfdfjfCcZakZ-ZFZ7axc-fjg7hwhHhShBf9flegedeleugWisjEiriJhGiOigg2f_gefzgcf6eYd4ere0dIcidyebejeWg9jekAjyjSjfi1h6g1hAhfiuiHf2ejeffOgfgehfg2fCeyd3eKeweYd4dodverfif6gYgTgKgkg9gqg8hhhRgxgshCgafqfWf5gZgLgFfzgPgihIgKfNfffHfngyhTgugshZh_g-fBetfIeFdWd4dfeTgigRf5hIiHiaiThxh7iyiviAgXfle5dDcAb7bzccd3e_fEe5fxg1hMgTgGhOg1gGfjfvfrfog_hhhAg6gNf6gGfafCewfcf0f_hSiUiHiIh_hKgJgRg0g3foebdxeTgwhZgDfjfkfPd3eAfygZg5hPg_gygff3e_eygPhchehdgbeseae3eIdmc3cVcrcucnd7fZgmhViBi9jkjsi9iHhpg8fxe0epfNfjfVgFhah5hHgafGd7ekete_gHg1hkhghNhZhahgiXiahHgegRgAgYgggWf8fifmfofJeieBeSeYeufcgBf_f1fqfmfqfWe_e5fIfvf5gehUhhhEgggTf4fdf1gSg5gvgZf5fcfnfhfOgBgshVhohUgofzfsgAgthVhliCiCgtfSfSfMe2fIegdYdqeQdvcjcweKe_fcgOgNgJgYgtg3g_hNhPhWh7iEiai8iah4g3gCf5gKgMgfgfgNf6ftfmfsfmfXeseSeEeLe2fAe2eveze8egeoe9fDfagZhriTiVh0grgRgpgwhKhghVgegRgsgcgYfyfNfSf1fqe_euesfGfKfQfdfcf4gphChMhIgcf4f9gVhBhNhMhTg3f3fYfJe0fWgEgOfyf6f3fcfoflfLfDe1fAfVfofvfffvgVgdg3hDg9hIhHhKhJg5gkfufQfGe3e8eoegeyfafsftgMgMfrflfyf3fsfrf1gMgVgqg2gYgTf_fkftfhfdfugGgOgagtgshThnhqhyhfg6gagRf5fbf3gWgggTgNgZgtgKflfMeleSeceReceyfFfigJgbgig2gxgyg6gXfsf0f3f5fofKfHereje4fXf3f9fofzgTghgcgPfnfbf9gWgWgcgpg3gxgbgEf7gHgIgWglgrhChOg9gmfxfKfXflfsfffNfMfifpfRe9e5fRfygMgbgtgzgogrhIhXhjhrhYhMhDg1gpghgKfwfkfVfCfIfZfifyfzgAf9fjfgfpfyf3gHgZgKgIgagSf-fmfZfQfFfBfSfpgCgXgZf-fvfqgCgUgcgZgQgJgYgYgOgMgTgDf0f3f_f8gGgOgegigVghgigZglgRgPgpgpgdf5fPe-fFfbflfqf7gAgDfofXfFe3e0e7fBfRfWfygHfvfZfZfRfdfygBgSgmgxgegNgNgag0hGhOhOhZhUgxgEfcfGfIfOfugDgOgXgTgGgJf_fsf5f1fpgGgDf0gBgQgggngzgtgLftfpfrfrf6gcgjgtgwgpgjgcgigLfZfOfLe7emeue6fHfpgCgRgrg2gvgsgoglgbf7fmfafPfBepene5fFfDfDfOfif4f8gCgAf0fofcfRfffsfrgAf-gGgQgTgagqg2hFhKhFhBg6grgug2hChOhThbhIgfgGf0fZfVfpgCgNgYgcgDf2f7f0fmfjfnfrfkfgfpfvf3gFgSgCf4gBgSgjghgWgcgpgkgZgTgQgGgJgCfqfZfTfgfhfhfjfffkfuf4f_gKgTgWgOgHgAfyfufyf5gAgLgHf6frfpfdfjfnfofofuf5f_gBgFgLgUgXgWgSgLf1fnfpfyfqfkfnfmfjfufxfsf2gFgHgMgRgSgUgWgegsg4g4gtgegPf-f7gAgGgDgDgBf_f_f-f1fzftfofkfofxf3gFgTgZgSgOgGf8f7gCgNgZghgjgVgMgFf_gBgGf-gAgAfvflflftf5f3fxf2f6f3f1f1fwfmfhfcfqgEgQgVgagXgCf0fxfyfvfxfzf1fxfzf2f1f3f3f1gAgFgPgMgPgNgJf_f-' },
  sylmar: { label: 'the ground beside the rebuilt hospital, Sylmar', station: 'CSMIP 24514, 360 deg', pgaG: .843, pgvCms: 128.9, lsb: .45, s: 'gOgLgIgHgGgUgfgfgSf_fpfxgEgCf-gJgKgBgMgbgPflflgAf7gMgOgEfpfPfagEgTgUhOg4f7fXfEgAhOgRfLfwgXgeggg0fxejf7hFg1gogffgete7fFfehDhoh0hGfHfdgIgHgXg5hGhYhOg_gCehewfAgJhAhugbfXhQiBgwfjg4g7gTfhf_gWgIe-fDfZeNeqgYhvgVeOfThSiCgaf6hRhkf8eQgiiYgWd7gQj1kchSfEexdYdSgki6icgUf9gFeUd9fOgjgzh5hNeoeggXfeelehfZf4gih8iEhfhciagqgChXhYf1gBgUfwf9g9hSgPfDdmcCaiZlYSW3VoUpUMT3TzTWS2SrRzQMPKPlQMQUQ5UVbnjtq1wGze2f3G1Tz9xay_m4QwL7OmRxTdW0eMm_tGwA1x8n8t2tzUy0wquJs8pkgKX1V-Yod_hekBl2oOoQjffcexfAegc-bWaUeDjxmRmfjdhTg2e3dDcgcCbMZYXkWqWaW0Xsa5fRhXhkgzfXdicTayaIZaaDdWfyg6hPh9kqkkhMflezdga6b7fDgEfqdjbeahcHdtebfrh7jCizixi6jDhrg3gmfqdlcXcfcQbSaeaPaOasbod2hjkumdmVk0jRhvgVe2drcwcCbycyfBg4iJijimiMhJfRdEaWX1WVYreBijlUl_kzh6fPeefqhcjplenRoaojn6mkldlZl1l3k8kbkIi_iXjilEkzjljDiXhHgAgiiDithtfkdncdcFb4bLaBZBYcX7aLf4lRpOrTrtqymphkdHZ8ZHYqYEW4WPWsXzYBYYZcZrZRZUavcoeIfegjhahTggg7itj8kJkSk0lQj4hRfneqdicocUcadPe4hXj6lQlolymJmSmJlbkTi8hjgBfJewedeLdtdcdzeofBfUf0gPgRf5fgfpgMgWgOgThGiHiWhwgfe_eMd_eAdyeSgYiPizi6iVhNgyg7grfXeceNdrdAc2dcd2d0dxd4d6ejfygMfwfMe_emeAdmdteugAhHiGiuizh7gmfReDdfeEfggSgmg-hXhghhhohqhahHg9gngFfde7eUdmdSdaeTgHh5jTkCkUjrikh5hXgTexdIcacZdrfhhMigi_izhkfqdydDdLdgeLe1fNfUfof9gGf3fYfKfZfgfnfnfmfgfdfwgDgIf7ftf7gehMhth3iIiii0ixiiiSh6hYhEhDg8grgcgUgOfzfCeLdidHcydBeff_glg8hUhmhphOgwgagKgHgVgkgqgpgmgXgGgDgDfue6eWebfPf7gDgNgVgSf0fBebeMeVeoewe6fOfefhfKe9fBfGfDfNfugEf3fnfqf7gQgmgqgSfzfhfhfqgbhWhuhphjhshzhqhhhkhXg7gagDf3fzflfAeXeCeEeefJfwgDgFgOgohChEgxgaf_fkfef6gfgwg0gzgvgjgVgBfvfYfCfBfOfTfOfafnfzfpfofufqflfpftfjfYfSfSfhf1gMgzhQhjhihZhLgzgLflfPfDe2evere4fSf4gNgKf4fygAgQgng2gzgcgMgDgDgMgXgig1hHhKg1gXgMgTgZgGfufdfWfUfkf7gIgDf4gAgagsg0g7g6grgLfpfTfQfbfygMgfgcf2fNe-e8e6fBfQfqgHgmg5gygmghgjgug5g9g7g_hEhCg3gngSf3fafKe9e0e0fIfcfnf5gPgcgegdgkgngogVgPgOgLf_fwfpfhflfpfsfyf3gCgRgfguhBhLhOg8gkgQf_fyfffQfDfGfSfkfygBgDf5fufpfvf0f_gJgFf5fufofzgFgVgbgSgJgLgQgHfwfefUfafwgDgOgFf4f0f7f2fpfZfJfFfZgAgcgegJfufZfVfaflftfvf3gCgTgbgsg9hFhMhEg2gngkgrgogjgXgOgIgIgJgEf5fufifZfNfIfSfgfnfuf1f7f8f-gFgQgYgRgIgJgCf1ftfyf6gAf9f4f1fqfZfLfBe7fDfQfWfgfygFgVgkgygwgogbgagggpg0g-hAg7gygyg3hAg7gwgdgKgCfyfffMfBfIfXfqf6f-fwfkfbfRfGfTfjfuf0f6f8f3f7f-f3f2f6gFgSgZgagTgNgEf7fyfsfsfwf1f2f2fxfvf3f1f4fufrfpftf1f8f9f8gDgNgYgcgagPgGgKgFgAf9f1fzf4f-f9f6f0fvfvfyfxfnfgfrgDgQgPgHf8ftfvf2f-gCf-f_f9f6f8gAgAf6fufrfufrfnfuf5f4f0f4fvfpfzgBgNgYgogugmgUgMgIgHgNgJf9fwf4gOgagWgUgYgMgEf1fkfNfAfLfef5gTglgzg8g1gfgMf6fzf4f5gAgHgTgUgVgSgOgSgYgZgRgGf6fwfuftfxfsftf0f_gKgQgMgBf8gGgnhFg8gMfufxgCgTgkgmgbgZgQgGgRgegagIf6fjfSfHfNfef2gEf_f2fzf6gGgLgHgJgTgbgUgXgbgagOf_fufnftf5gAfyfpfefafefqfufxf4gAgDgEgLgGf_gDgJgMgXgWgSgLf8fyfsfufvfzf1f4f7gKgdgkgigWgLf_f5fzf5gCgLgQgVgagYgOgEf-gEgQgbgggagRgCf9f3frflfmfsfsfsfrfofifhfjfofyf9gGgMgQgOgKgBf8f2fwfzfwfxfpfkfhfgfiflfofvfyf4gCgPgVgTgNgIgNgQgXgZgNgCf_gFgNgXgYgWgRgOgKgEgDf8f0f1f1f3f8f9f9f7f_gDgKgLgKgLgJgMgIgKgJf9fzfufsftfofjfffifuf6gEgIgDgCgEgHgQgSgZgdgggfgdgagVgXgagZgYgSgJf-f2fwfsfqfmflflfmfsfwfsfwfxfuftf4gCgNgOgLgNgMgTgWgZgWgOgIgCf9f0fxfvfzf9gCgDf-f2fvfwfzf3f5f9gDgIgIgLgJgHgHgHgGf-f5fzfxfuf3f-gIgQgWgbgagagXgTgRgQgOgHf9fxfufuf5f-f9f8f2f0f2' } };
/** the 1994 ground: Q.jan1994('usc' | 'sylmar') -> same shape as Q.quake */
Q.jan1994 = (id = 'usc') => { const R = Q.REAL[id]; if (R.q) return R.q; const a = unpack(R.s, R.lsb); return (R.q = Object.assign({ a, dt: .02, dur: a.length * .02, site: id, real: true }, Q.motion(a, .02))); };

/* ============================== 3. WHAT BREAKS, AND WHEN ==============================
   by 'lean' = % of the storey height (cm for each metre), 'jolt' = g on that floor. kind: 'published' = the number is printed for this; 'ours' = our choice near published numbers. */
Q.BREAKS = [
  { key: 'tiles', what: 'the first ceiling tiles and pipe joints work loose', by: 'jolt', at: .3, kind: 'published', src: 'HAZUS high-code, slight [S8]' },
  { key: 'walls', what: 'plaster walls crack', by: 'lean', at: .4, kind: 'published', src: 'HAZUS, slight [S8]' },
  { key: 'rock', what: 'free-standing cupboards start to rock', by: 'jolt', at: .45, kind: 'published', src: 'shake-table tests of two hospital cupboards, 0.37 to 0.61 g [S9]' },
  { key: 'pipes', what: 'pipes part and ceiling panels fall', by: 'jolt', at: .6, kind: 'published', src: 'HAZUS high-code, moderate [S8]' },
  { key: 'walls2', what: 'walls are badly cracked, doors jam', by: 'lean', at: .8, kind: 'published', src: 'HAZUS, moderate [S8]; the doors are ours' },
  { key: 'bend', what: 'the frame begins to bend for good', by: 'lean', at: 1, kind: 'published', src: 'FEMA 356 table C1-3: concrete frames stay usable to 1 %, steel to 0.7 % [S7]' },
  { key: 'topple', what: 'free-standing cupboards fall', by: 'jolt', at: 1.05, kind: 'published', src: 'the same cupboards fell at 0.97 to 1.24 g [S9]' },
  { key: 'roof', what: 'the fans and the water tank on the roof break loose', by: 'jolt', at: 1.2, floor: 'roof', kind: 'published', src: 'HAZUS high-code, extensive [S8]; that it is the tank is ours' },
  { key: 'stop', what: 'the model stops: the real frame would be damaged for good', by: 'lean', at: 2, kind: 'published', src: 'FEMA 356: concrete frame, life safety 2 % (steel 2.5 %) [S7]' } ];
/** what has broken in one run, in order of the dial: [{key, what, floor or storey, dial: the strength at which it starts}]. R = Q.run at strength s. Straight-line frame: twice the shaking, twice the sway (not true once the feet hit the kerb) */
Q.broken = (R, s = 1) => Q.BREAKS.map(b => { const A = b.by === 'lean' ? R.lean : R.jolt; let v = 0, w = 0; for (let i = b.floor === 'roof' ? A.length - 1 : 0; i < A.length; i++) if (A[i] > v) { v = A[i]; w = i; } return Object.assign({ at0: w, value: v, dial: v > 0 ? s * b.at / v : Infinity, done: v >= b.at }, b); }).sort((a, b) => a.dial - b.dial);
/** marks to be met: ours, set beside published levels. hospital = must stay open; school = everyone walks out, repairs later; shed = only must stand */
Q.MARKS = { hospital: { lean: .5, jolt: .6 }, school: { lean: 1, jolt: 1 }, shed: { lean: 2.5, jolt: 9 }, stop: { hospital: 2, school: 2, shed: 2.5, tower: 2 } };

/** a cupboard as a stiff block that can only rock (Housner 1963 [S10]). wide = depth in the shaking direction, tall, m. It lifts when the floor jolt passes wide/tall (in g).
 step(floor acceleration m/s2, dt) -> tilt in rad (sign = side); down = true once it has fallen */
Q.block = (wide = .45, tall = 1.8) => { const al = Math.atan(wide / tall), R = Math.hypot(wide, tall) / 2, p2 = 3 * G / (4 * R), e = 1 - 1.5 * Math.sin(al) ** 2, b = { tilt: 0, w: 0, down: false, liftG: wide / tall, alpha: al, hits: 0 }; let sg = 0;
  const acc = (th, s, ag) => -p2 * (Math.sin(al * s - th) + ag / G * Math.cos(al * s - th)); b.reset = () => { b.tilt = b.w = 0; b.down = false; sg = 0; return b; };
  b.step = (ag, dt) => { if (b.down) return b; const m = Math.max(1, Math.ceil(dt / .0025)), h = dt / m; for (let i = 0; i < m; i++) { if (!sg) { if (Math.abs(ag) / G > b.liftG) sg = ag > 0 ? -1 : 1; else break; } const a0 = acc(b.tilt, sg, ag), tm = b.tilt + b.w * h / 2, wm = b.w + a0 * h / 2, a1 = acc(tm, sg, ag), n = b.tilt + wm * h; b.w += a1 * h; if (n * sg <= 0) { b.tilt = 0; b.w *= e; b.hits++; sg = b.w > 0 ? 1 : -1; if (Math.abs(b.w) < .004) { b.w = 0; sg = 0; } } else b.tilt = n; if (Math.abs(b.tilt) > Math.PI / 2 * .98 || Math.abs(b.tilt) > 3 * al) { b.down = true; b.tilt = Math.sign(b.tilt) * Math.PI / 2; b.w = 0; break; } } return b; }; return b; };

/** a cupboard on one floor of a building (floor counted from 0 = lowest slab; default the top one) through a whole run -> { lifts (it rocks), falls, at (s), tilt: farthest lean as a share of the balance point } */
Q.cupboard = (d, a, scale = 1, o = {}) => { const L = Q.live(d), n = L.F.n, fl = o.floor == null ? n : o.floor, b = Q.block(o.wide || .36, o.tall || 1.39), r = { lifts: false, falls: false, at: null, tilt: 0 }; let p = 0; for (let i = 0; i < a.length && !b.down; i++) { const x = a[i] * scale; for (let h = 0; h < 2; h++) { L.step(h ? x : (p + x) / 2); b.step(L.A[fl], .01); r.tilt = Math.max(r.tilt, Math.abs(b.tilt) / b.alpha); } p = x; } r.lifts = r.tilt > 0; if (b.down) { r.falls = true; r.at = L.t; r.tilt = 1; } return r; };

/* ============================== 4. STORM WIND ==============================
   Steady push plus gusts (Davenport's method with the Kaimal gust spectrum [S11]); the whole building on its feet, first beat only. V = 10-minute wind at the roof, m/s. */
Q.STORM = { V: 30, name: 'a storm that comes about once in ten years' }; // EST: open city edge, 21 m up
/** -> { footCm: farthest the feet are pushed, steadyCm, roofCm, milliG: hardest sideways jolt people feel on the top floor } */
Q.wind = (d, o = {}) => { const F = d.N ? d : Q.frame(d), V = o.V || Q.STORM.V, H = F.n * F.h, W = F.P.wide, rho = 1.25, Cd = 1.3, I = .2, z = .67 * H, Lz = 100, push = .5 * rho * Cd * V * V * W * H / F.mass; // m/s2
  const T = Q.beats(F)[F.wt && !F.f ? 1 : 0], w = TAU / T, ze = F.f ? F.feet.z  : F.P.z * .4, st = push / (w * w), n0 = 1 / T; let bg = 0, rs = 0; // small sway: less damping than in a quake (EST, 0.4 of it)
  for (let i = 0; i < 160; i++) { const lf = Math.log(.002) + (Math.log(5) - Math.log(.002)) * (i + .5) / 160, n = Math.exp(lf), dn = n * (Math.log(5) - Math.log(.002)) / 160, x = n * Lz / V, S = 6.8 * x / Math.pow(1 + 10.2 * x, 5 / 3) / n, b = Math.sqrt(W * H), chi = 1 / (1 + 6 * n * b / V), r = n / n0, h2 = 1 / ((1 - r * r) ** 2 + (2 * ze * r) ** 2), q = 4 * I * I * S * chi * chi * dn; bg += q * h2; rs += q * h2 * r ** 4; }
  const top = F.f ? 1 + .3 * (F.T1 / T) ** 2 : 1.3, pk = st * (1 + 3.5 * Math.sqrt(bg)), a = 3.5 * Math.sqrt(rs) * push * top; return { footCm: F.f ? 100 * F.mass * push * (1 + 3.5 * Math.sqrt(bg)) / F.kb : 0, steadyCm: F.f ? 100 * F.mass * push / F.kb : 0, roofCm: 100 * pk * top, milliG: a / G * 1000, pushG: push / G }; };
/** marks for wind: feet not pushed farther than 5 cm (ours: pipes, steps and doors at the gap; the building code only asks that the feet do not creep more than a storey may lean), people on the top floor 15 milli-g (published range 10 to 15 for homes, 20 to 25 for offices, once in ten years [S12]) */
Q.WINDMARK = { footCm: 5, milliG: 15 };

/* ============================== 5. PRICE, MARKS, CHOICE ============================== */
/** price as a share (%) of what the plain building costs. Feet 3 %: three New Zealand hospitals 2.7 to 3 %, and 3 to 5 % quoted for Stanford [S13]; the rest EST */
Q.PRICE = { feet: 3, gapPer10cm: .25, brake: 2.5, braces: 2, weight: 1.5 };
Q.cost = d => { const F = d.N ? d : Q.frame(d), P = F.P, av = a => a ? (typeof a === 'number' ? a : a.reduce((p, x) => p + x, 0) / F.n) : 0, c = Q.PRICE; let s = av(P.braces) * c.braces + av(P.brakes) / .2 * c.brake; if (F.feet) s += c.feet + Math.max(0, Math.min(F.feet.gap, 1) - .2) * 10 * c.gapPer10cm + F.feet.z / .3 * .6; if (P.weight && P.weight.mu) s += c.weight * P.weight.mu / .02; return s; };
/** every mark at once: R = Q.run result, W = Q.wind result (or null). -> { ok, lean, jolt, gap, wind, money, stopped } */
Q.judge = (d, R, W, o = {}) => { const t = d.type || 'hospital', m = Object.assign({ money: 6 }, Q.MARKS[t] || Q.MARKS.hospital, o), g = d.feet && d.feet.T > 0, j = { lean: R.leanMax <= m.lean, jolt: R.joltMax <= m.jolt, gap: !g || R.hits === 0, wind: !W || (W.footCm <= Q.WINDMARK.footCm && W.milliG <= Q.WINDMARK.milliG), money: Q.cost(d) <= m.money, stopped: R.leanMax >= Q.MARKS.stop[t] }; j.ok = j.lean && j.jolt && j.gap && j.wind && j.money; return j; };
/** points 0 to 10 for the beam: 10 = no lean / no jolt / free / open at once, 5 = exactly on the mark, 0 = twice the mark or worse. open: from the jolt and lean together (a hospital with broken pipes and cracked walls closes): the worse of the two */
Q.points = (d, R, o = {}) => { const m = Object.assign({ money: 6 }, Q.MARKS[d.type || 'hospital'], o), p = (x, y) => Math.round(clamp(10 - 5 * x / y, 0, 10)); const lean = p(R.leanMax, m.lean), jolt = p(R.joltMax, m.jolt), price = p(Q.cost(d), m.money), open = R.hits ? Math.min(lean, jolt, 3) : Math.min(p(R.leanMax, Q.MARKS.hospital.lean), p(R.joltMax, Q.MARKS.hospital.jolt)); return { lean, jolt, price, open }; };
Q.weigh = (pts, w) => Object.keys(w).reduce((s, k) => s + w[k] * pts[k], 0);

/** the net of 5 x 5 hospitals: feet from hard (short beat) to soft (long), oil brake from weak to strong */
Q.NET = { T: [.5, 3.7], z: [.02, 1.2], n: 5, gap: .3, jolt: .3 }; // jolt: the mark for this act, g: "not even the first ceiling tile"
Q.net = (o = {}) => { const N = Object.assign({}, Q.NET, o), out = []; for (let j = 0; j < N.n; j++) for (let i = 0; i < N.n; i++) { const T = lerp(N.T[0], N.T[1], i / (N.n - 1)), z = N.z[0] * Math.pow(N.z[1] / N.z[0], j / (N.n - 1)); out.push({ i, j, T, z, d: { type: 'hospital', feet: { T, z, gap: N.gap } } }); } return out; };
/** test one design of the net. a = ground, scale = dial -> { R, W, J, jolt, score } ; score 0-100 = how far below the jolt mark, 0 when any mark is missed */
Q.test = (d, a, scale = 1, o = {}) => { const F = Q.frame(d), R = Q.run(F, a, .02, { scale }), W = Q.wind(F), J = Q.judge(d, R, W, o), mark = o.jolt || Q.MARKS[d.type || 'hospital'].jolt;  return { R, W, J, jolt: R.joltMax, score: J.ok ? 100 * (1 - R.joltMax / mark) : 0 }; };
/** a smaller net round a design, held inside the first net */
Q.closer = (net, best) => { const N = Object.assign({}, Q.NET, net), dT = (N.T[1] - N.T[0]) / (N.n - 1), q = Math.pow(N.z[1] / N.z[0], 1 / (N.n - 1)); return Object.assign({}, N, { T: [Math.max(Q.NET.T[0], best.T - dT), Math.min(Q.NET.T[1], best.T + dT)], z: [Math.max(Q.NET.z[0], best.z / q), Math.min(Q.NET.z[1], best.z * q)] }); };

/* ============================== 6. THE TWO HOSPITALS OF 17 JANUARY 1994 (measured, g) ============================== */
Q.NIGHT = { time: '4:31 in the morning, 17 January 1994', magnitude: 6.7,
  rebuilt: { place: 'Sylmar', storeys: 6, ground: .91, lowestFloor: .82, roof: 2.31, frame: 'only limited damage', open: false, why: 'the sprinkler and chilled-water pipes were damaged, and for a time the building could not be used' }, // [S15][S16]
  onFeet: { place: 'Los Angeles', storeys: 7, feet: 149, ground: .49, underFeet: .37, aboveFeet: .13, roof: .21, frame: 'no damage', open: true, why: 'no damage to the building or to what was in it' } }; // [S15][S6][S17]: 'open' is our reading of 'no damage'; no source read says it in those words
Q.YEAR1971 = { opened: 'December 1970', quake: '9 February 1971', storeys: 6, secondFloorLeftCm: 50, why: 'the two lowest storeys were much weaker and softer than those above, so nearly all the lean gathered there' }; // [S18][S19]: 'over 20 in.'
    return Q;
  })();
  /* <<< audited model */
  L.models = L.models || {};
  L.models['g7f-shake-table'] = { Q: SHAKE };
})(window.InsightLab);
