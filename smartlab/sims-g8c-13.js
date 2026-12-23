/* ===========================================================================
   8C-3 · Gravity and Fields: the physics, with no drawing (window.G8C_M3).
   SI units inside unless a line says so; a lab parameter p keeps the units printed on its slider.
   Every state is a plain object, changed in place and returned. The only chance is a seeded one.

   Sources (looked up December 2026; "estimate" = ours; "from memory" = believed standard, not looked up):
   [C] Cavendish, Phil. Trans. 88 (1798) 469: weights 2,439,000 grains (158 kg), 8.85 inches from ball to weight, deal rod 73.3 inches and
       2,400 grains; one "vibration" of the second wire 7 min 0 s. His vibration runs from one end of the swing to the other, so a whole swing is
       14 min (Wikipedia, "Cavendish experiment", gives 7.5 min as the period). Small balls 0.73 kg: Wikipedia.
   [G22] GRAVITY Collaboration, Astron. Astrophys. 657 (2022) L12 = arXiv 2112.07478: orbits of S2, S38 and S55 fitted to 1992-2021 positions;
       4.30 million Suns at 8,277 pc; S2 passes at 7,700 km/s and 120 au.
   [P] PREM, Dziewonski & Anderson, Phys. Earth Planet. Inter. 25 (1981) 297: density of the Earth's layers (core layers checked, the rest from
       memory; the sum is tested against the Earth's mass).
   [K] Klotz, Am. J. Phys. 83 (2015) 231: fall through a PREM Earth 38 min 11 s, through an even one 42 min 12 s; strongest pull 1.09 of the surface's.
   [J] NASA NSSDC Jupiter Fact Sheet: 1.89813e27 kg, 13.06 km/s. Gravity 24.79, 3.71 (Mars): Universe Today's table; Moon 1.62 from memory.
   [L] Lineweaver & Norman, "The Potato Radius", arXiv 1004.1091: round above about 200 km radius for ice, 300 km for rock.
   [W] C. Michael (Univ. of Liverpool), "Magnetic imaging of shipwrecks", arXiv 1105.3136: a ship of several thousand tons gives several thousand nT near by;
       fields fall as distance cubed; ships keep some magnetism of their own.
   [F] Feynman Lectures II, 1-1: two people at arm's length, one electron in a hundred too many: they push apart with the weight of an Earth.
   [O] OpenStax College Physics: electric pull / gravity between electron and proton = 2.27e39.
   =========================================================================== */
(function () {
  "use strict";
  const GN = 6.6743e-11, GM = 3.986004e14, RE = 6371, AU = 1.495979e11, YR = 3.15576e7, TAU = Math.PI * 2, DEG = Math.PI / 180;      // GM of the Earth; RE in km
  const sqrt = Math.sqrt, abs = Math.abs, exp = Math.exp, sin = Math.sin, cos = Math.cos;
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x, num = (x, d) => (x === undefined || x === null || isNaN(+x) ? d : +x);
  function rng(seed) {                                                 // mulberry32
    let s = ((seed | 0) * 2654435761 + 1013904223) | 0;
    return function () { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  /* ---------------------------------------------------------------- 1 · attractive: rubble
     Length unit: the radius of the starting cloud, which is 5 times that of the solid ball it would make. Time in hours. Each stone stands for very many.
     Stones that touch join into a lump (moving mass, momentum and spin are kept, the lost motion energy is heat), unless the lump would spin
     itself apart: then they only bump. Pulls are summed with a Barnes-Hut tree (far groups count as one body); the tiny leftover push is taken out. */
  const MATS = { rock: { rho: 3340, name: "rock", potato: 300 }, ice: { rho: 917, name: "ice", potato: 200 }, iron: { rho: 7870, name: "iron", potato: 400 } };        // kg/m3; km [L], iron: estimate
  const RUB = { max: 2000, wide: 5, theta: 0.9, step: 0.01, cool: 3, cp: 1000, glow: 1800 };         // cool: hours for the glow to fade; glow: degrees of heating that count as 1 (estimates)
  function rubbleStart(p) {
    const n = clamp(Math.round(num(p.n, 2000)), 0, RUB.max), mat = MATS[p.mat] || MATS.rock, size = clamp(num(p.size, 1700), 1, 10000), r = rng(num(p.seed, 1) + 300), C = RUB.max;
    const A = () => new Float64Array(C), s = {
      t: 0, n: 0, x: A(), y: A(), z: A(), heat: A(), n0: Math.max(n, 1), size, mat: p.mat || "rock", gm: 4 / 3 * Math.PI * GN * mat.rho / 125 * 3600 * 3600,              // G x whole mass, in cloud radii3 per hour2: the same for every size
      ms: 5 * size * 1000 / 3600, r1: 0.2 / Math.cbrt(Math.max(n, 1)), rand: r,                      // ms: metres a second in one unit of speed; r1: radius of a stone
      X: A(), Y: A(), Z: A(), U: A(), V: A(), W: A(), M: A(), R: A(), LX: A(), LY: A(), LZ: A(), AX: A(), AY: A(), AZ: A(), own: new Int32Array(C), next: new Int32Array(C), tail: new Int32Array(C), live: [],
      ox: A(), oy: A(), oz: A(), tr: A(), u: A(), dirty: new Float64Array(C), cnt: new Int32Array(C), job: [], pair: [], done: 0, f: 1, H: 0, begun: false,
      lumps: 0, biggest: 0, share: 0, spin: 0, round: false, vImpact: 0, lost: 0, hot: 0, bind: 0, merges: 0, top: 0, tHalf: null,
    };
    const om = num(p.stir, 0) / 100 * sqrt(2 * s.gm);                  // 100 %: the rim moves at the speed that never comes back
    for (let i = 0; i < n; i++) {
      let x, y, z, q; do { x = 2 * r() - 1; y = 2 * r() - 1; z = 2 * r() - 1; q = x * x + y * y + z * z; } while (q > 1); put(s, x, y, z, -om * z, 0, om * x);
    }
    centre(s); return stats(s);
  }
  function put(s, x, y, z, u, v, w) {                                  // spin axis: y (up)
    const i = s.n++; s.X[i] = s.x[i] = x; s.Y[i] = s.y[i] = y; s.Z[i] = s.z[i] = z; s.U[i] = u; s.V[i] = v; s.W[i] = w; s.M[i] = 1 / s.n0; s.R[i] = s.r1; s.own[i] = i; s.next[i] = -1; s.tail[i] = i; s.cnt[i] = 1;
    s.LX[i] = s.LY[i] = s.LZ[i] = s.ox[i] = s.oy[i] = s.oz[i] = s.tr[i] = s.u[i] = s.heat[i] = s.dirty[i] = 0; s.AX[i] = s.AY[i] = s.AZ[i] = 0; s.live.push(i); return i;
  }
  function centre(s) { let m = 0, a = 0, b = 0, c = 0; s.live.forEach((i) => { m += s.M[i]; a += s.M[i] * s.U[i]; b += s.M[i] * s.V[i]; c += s.M[i] * s.W[i]; }); if (m) s.live.forEach((i) => { s.U[i] -= a / m; s.V[i] -= b / m; s.W[i] -= c / m; }); }
  // a late handful: n stones, at rest, sprinkled round a place. Returns how many there was room for
  function addHandful(s, x, y, z, n) { const r = s.rand, k = Math.min(n, RUB.max - s.n), w = 0.02 + 0.05 * Math.cbrt(k / 50); for (let i = 0; i < k; i++) { let a, b, c; do { a = 2 * r() - 1; b = 2 * r() - 1; c = 2 * r() - 1; } while (a * a + b * b + c * c > 1); put(s, x + a * w, y + b * w, z + c * w, 0, 0, 0); } stats(s); return k; }

  // a hand swings the cloud round its upright axis: turns = how far it moved; one full turn adds as much spin as a stir of 60 %
  function stirBy(s, turns) { const w = turns * 0.6 * sqrt(2 * s.gm); for (let k = 0; k < s.live.length; k++) { const i = s.live[k], c = 1 / Math.max(1, sqrt(s.X[i] * s.X[i] + s.Z[i] * s.Z[i])); s.U[i] -= w * s.Z[i] * c; s.W[i] += w * s.X[i] * c; } return s; }

  const NN = 12000, KID = new Int32Array(NN * 8), NM = new Float64Array(NN), NX = new Float64Array(NN), NY = new Float64Array(NN), NZ = new Float64Array(NN), NS = new Float64Array(NN), UP = new Int32Array(NN), STK = new Int32Array(4096);
  let TREE = null;
  function newNode(k, size, up) { NM[k] = NX[k] = NY[k] = NZ[k] = 0; NS[k] = size; UP[k] = up; const o = k * 8; for (let i = 0; i < 8; i++) KID[o + i] = -1; }
  // the tree is built once a step; the pulls (AX, AY, AZ) and the touching pairs are then found a share at a time, so that no picture has to wait
  function grow(s) {
    const L = s.job, X = s.X, Y = s.Y, Z = s.Z, M = s.M; let H = 0; s.pair = []; s.done = 0; for (let q = 0; q < L.length; q++) { const i = L[q]; H = Math.max(H, abs(X[i]), abs(Y[i]), abs(Z[i])); } H *= 1.001; H += 1e-9;
    let nn = 1; newNode(0, 2 * H, -1);
    for (let q = 0; q < L.length; q++) {                               // hang each body in the tree
      const b = L[q], x = X[b], y = Y[b], z = Z[b]; let k = 0, h = H, cx = 0, cy = 0, cz = 0;
      for (let d = 0; d < 40; d++) {
        NM[k] += M[b]; NX[k] += M[b] * x; NY[k] += M[b] * y; NZ[k] += M[b] * z;
        const e = (x > cx ? 1 : 0) + (y > cy ? 2 : 0) + (z > cz ? 4 : 0), o = k * 8 + e, c = KID[o]; h /= 2; cx += e & 1 ? h : -h; cy += e & 2 ? h : -h; cz += e & 4 ? h : -h;
        if (c === -1) { KID[o] = -2 - b; break; } if (c >= 0) { k = c; continue; }
        if (nn >= NN - 1) break; const w = -2 - c; newNode(nn, 2 * h, k); KID[o] = nn; NM[nn] = M[w]; NX[nn] = M[w] * X[w]; NY[nn] = M[w] * Y[w]; NZ[nn] = M[w] * Z[w];                       // split
        KID[nn * 8 + (X[w] > cx ? 1 : 0) + (Y[w] > cy ? 2 : 0) + (Z[w] > cz ? 4 : 0)] = c; k = nn++;
      }
    }
    for (let k = 0; k < nn; k++) { NX[k] /= NM[k]; NY[k] /= NM[k]; NZ[k] /= NM[k]; }
    TREE = s;
  }
  function pulls(s, upto) {
    if (TREE !== s) { const d = s.done, P = s.pair; grow(s); s.done = d; s.pair = P; }                                  // another cloud has used the tree meanwhile
    const L = s.job, X = s.X, Y = s.Y, Z = s.Z, M = s.M, R = s.R, PAIR = s.pair, G = s.gm, t2 = RUB.theta * RUB.theta;
    for (; s.done < upto; s.done++) {
      const i = L[s.done], x = X[i], y = Y[i], z = Z[i], Ri = R[i]; let ax = 0, ay = 0, az = 0, sp = 1; STK[0] = 0;
      while (sp > 0) {
        const k = STK[--sp]; let dx = NX[k] - x, dy = NY[k] - y, dz = NZ[k] - z, d2 = dx * dx + dy * dy + dz * dz;
        if (NS[k] * NS[k] < t2 * d2) { const g = NM[k] / (d2 * sqrt(d2)); ax += g * dx; ay += g * dy; az += g * dz; continue; }
        const o = k * 8; for (let e = 0; e < 8; e++) {
          const c = KID[o + e]; if (c === -1) continue; if (c >= 0) { STK[sp++] = c; continue; }
          const j = -2 - c; if (j === i) continue; dx = X[j] - x; dy = Y[j] - y; dz = Z[j] - z; d2 = dx * dx + dy * dy + dz * dz; const rr = Ri + R[j]; if (i < j && d2 < rr * rr) PAIR.push(i, j);
          if (d2 < 0.25 * rr * rr) d2 = 0.25 * rr * rr; const g = M[j] / (d2 * sqrt(d2)); ax += g * dx; ay += g * dy; az += g * dz;
        }
      }
      ax *= G; ay *= G; az *= G; s.AX[i] = ax; s.AY[i] = ay; s.AZ[i] = az;
    }
    if (s.done < L.length) return;
    let px = 0, py = 0, pz = 0, m = 0; for (let q = 0; q < L.length; q++) { const i = L[q]; px += M[i] * s.AX[i]; py += M[i] * s.AY[i]; pz += M[i] * s.AZ[i]; m += M[i]; } px /= m; py /= m; pz /= m; for (let q = 0; q < L.length; q++) { const i = L[q]; s.AX[i] -= px; s.AY[i] -= py; s.AZ[i] -= pz; }                              // every pull has its equal twin: none left over
    const big = 4 * s.r1; for (let q = 0; q < L.length; q++) { const i = L[q]; if (R[i] > big) for (let w = 0; w < L.length; w++) { const j = L[w]; if (j === i || (R[j] > big && j < i)) continue; const dx = X[j] - X[i], dy = Y[j] - Y[i], dz = Z[j] - Z[i], rr = R[i] + R[j]; if (dx * dx + dy * dy + dz * dz < rr * rr) PAIR.push(i, j); } }
  }
  function touch(s, a, b) {
    if (s.M[a] === 0 || s.M[b] === 0) return; if (s.M[b] > s.M[a]) { const t = a; a = b; b = t; }
    const { X, Y, Z, U, V, W, M, R } = s, dx = X[b] - X[a], dy = Y[b] - Y[a], dz = Z[b] - Z[a], d = sqrt(dx * dx + dy * dy + dz * dz) + 1e-12; if (d > R[a] + R[b]) return;
    const vx = U[b] - U[a], vy = V[b] - V[a], vz = W[b] - W[a], m = M[a] + M[b], mu = M[a] * M[b] / m, v2 = vx * vx + vy * vy + vz * vz, E = 0.5 * mu * v2, hit = sqrt(v2) * s.ms;
    const lx = s.LX[a] + s.LX[b] + mu * (dy * vz - dz * vy), ly = s.LY[a] + s.LY[b] + mu * (dz * vx - dx * vz), lz = s.LZ[a] + s.LZ[b] + mu * (dx * vy - dy * vx), rad = Math.cbrt(R[a] * R[a] * R[a] + R[b] * R[b] * R[b]);
    const om = sqrt(lx * lx + ly * ly + lz * lz) / (0.4 * m * rad * rad), most = 0.8 * sqrt(s.gm * m / (rad * rad * rad)); if (hit > s.vImpact) s.vImpact = hit;
    if (om > most) {                                                   // too much spin to stay one: a dull bump
      const nx = dx / d, ny = dy / d, nz = dz / d, vn = vx * nx + vy * ny + vz * nz; if (vn < 0) { const J = -1.2 * vn * mu; U[a] -= J * nx / M[a]; V[a] -= J * ny / M[a]; W[a] -= J * nz / M[a]; U[b] += J * nx / M[b]; V[b] += J * ny / M[b]; W[b] += J * nz / M[b]; const Q = 0.5 * mu * vn * vn * (1 - 0.04); s.hot += Q; warm(s, a, b, Q); }
      const o = R[a] + R[b] - d; X[a] -= nx * o * M[b] / m; Y[a] -= ny * o * M[b] / m; Z[a] -= nz * o * M[b] / m; X[b] += nx * o * M[a] / m; Y[b] += ny * o * M[a] / m; Z[b] += nz * o * M[a] / m; return;
    }
    s.hot += E; s.bind += s.gm * M[a] * M[b] / d; warm(s, a, b, E); s.merges++;
    const fa = M[b] / m, fb = M[a] / m; shift(s, a, -dx * fa, -dy * fa, -dz * fa); shift(s, b, dx * fb, dy * fb, dz * fb);
    s.AX[a] += (s.AX[b] - s.AX[a]) * fa; s.AY[a] += (s.AY[b] - s.AY[a]) * fa; s.AZ[a] += (s.AZ[b] - s.AZ[a]) * fa; X[a] += dx * fa; Y[a] += dy * fa; Z[a] += dz * fa; U[a] += vx * fa; V[a] += vy * fa; W[a] += vz * fa; M[a] = m; M[b] = 0; R[a] = rad; s.LX[a] = lx; s.LY[a] = ly; s.LZ[a] = lz;
    for (let i = b; i >= 0; i = s.next[i]) s.own[i] = a; s.next[s.tail[a]] = b; s.tail[a] = s.tail[b]; s.cnt[a] += s.cnt[b]; if (!s.dirty[a]) s.dirty[a] = s.t + 1e-9;
  }
  function shift(s, a, x, y, z) { for (let i = a; i >= 0; i = s.next[i]) { s.ox[i] += x; s.oy[i] += y; s.oz[i] += z; } }
  // half the heat goes to the stones that fell, half to the whole lump they fell on
  function warm(s, a, b, E) { const k = s.ms * s.ms, qb = 0.5 * E / s.M[b] * k, qa = 0.5 * E / s.M[a] * k; for (let i = b; i >= 0; i = s.next[i]) s.u[i] += qb; for (let i = a; i >= 0; i = s.next[i]) s.u[i] += qa; }
  // stones of a lump settle until they fill it evenly: a ball if it is big enough to pull itself round, a potato if not
  function pack(s, a) {
    const L = []; for (let i = a; i >= 0; i = s.next[i]) L.push(i); const d = s.tr, k = L.length; L.forEach((i) => { d[i] = s.ox[i] * s.ox[i] + s.oy[i] * s.oy[i] + s.oz[i] * s.oz[i]; }); L.sort((p, q) => d[p] - d[q] || p - q);
    const km = s.R[a] * 5 * s.size, pot = (MATS[s.mat] || MATS.rock).potato, w = 1 - clamp((km / pot - 0.6) / 0.8, 0, 1), f = (a % 97) / 97 * TAU, ax = cos(f), az = sin(f);
    for (let q = 0; q < k; q++) { const i = L[q], r = sqrt(d[i]) + 1e-9, c = (s.ox[i] * ax + s.oz[i] * az) / r, e = s.oy[i] / r; d[i] = s.R[a] * Math.cbrt((q + 0.5) / k) * (1 + w * (0.5 * c * c - 0.28 * e * e + 0.16 * c - 0.05)); }
    s.dirty[a] = 0;
  }
  /* Steps of fixed length H, however short the pictures between them: half a push, coast to the end of the step, find the pulls there, half a push.
     The coasting is shown while the pulls are being found, so the world is the same at any frame rate. */
  function rubbleStep(s, p, hours) {
    if (!(hours > 0)) return s; if (!s.live.length) { s.t += hours; return s; } const H = RUB.step * sqrt(0.0968 / s.gm); let left = hours;                        // iron falls faster, ice slower: steps to match
    if (!s.begun) { s.begun = true; s.job = s.live.slice(); grow(s); pulls(s, s.job.length); s.pair = []; s.f = 1; }
    while (left > 1e-12) {
      if (s.f >= 1) { const L = s.job = s.live.slice(); s.f = 0; s.H = H; for (let k = 0; k < L.length; k++) { const i = L[k]; s.U[i] += s.AX[i] * H / 2; s.V[i] += s.AY[i] * H / 2; s.W[i] += s.AZ[i] * H / 2; s.X[i] += s.U[i] * H; s.Y[i] += s.V[i] * H; s.Z[i] += s.W[i] * H; } grow(s); }
      const g = Math.min(left, (1 - s.f) * H), L = s.job; s.f += g / H; if (s.f > 1 - 1e-9) s.f = 1; left -= g; s.t += g; pulls(s, Math.min(L.length, Math.ceil(s.f * L.length)));
      if (s.f >= 1) { for (let k = 0; k < L.length; k++) { const i = L[k]; s.U[i] += s.AX[i] * H / 2; s.V[i] += s.AY[i] * H / 2; s.W[i] += s.AZ[i] * H / 2; } const was = s.merges, P = s.pair; for (let k = 0; k < P.length; k += 2) touch(s, P[k], P[k + 1]); if (s.merges !== was) s.live = s.live.filter((i) => s.M[i] > 0); }
    }
    place(s, hours); return stats(s);
  }
  function place(s, h) {                                               // turn each lump, settle its stones, cool them
    const fade = exp(-h / RUB.cool), ease = 1 - exp(-h / 0.06), L = s.live, back = (1 - s.f) * (s.H || 0);
    for (let k = 0; k < L.length; k++) {
      const a = L[k], X0 = s.X[a] - s.U[a] * back, Y0 = s.Y[a] - s.V[a] * back, Z0 = s.Z[a] - s.W[a] * back; if (s.cnt[a] === 1) { s.x[a] = X0; s.y[a] = Y0; s.z[a] = Z0; s.u[a] *= fade; s.heat[a] = clamp(s.u[a] / RUB.cp / RUB.glow, 0, 1); continue; }
      if (s.dirty[a] && s.t > s.dirty[a] + (s.cnt[a] > 100 ? 0.02 : 0)) pack(s, a);
      const I = 0.4 * s.M[a] * s.R[a] * s.R[a], wx = s.LX[a] / I, wy = s.LY[a] / I, wz = s.LZ[a] / I, w = sqrt(wx * wx + wy * wy + wz * wz), c = cos(w * h), g = sin(w * h), nx = w ? wx / w : 0, ny = w ? wy / w : 1, nz = w ? wz / w : 0;
      for (let i = a; i >= 0; i = s.next[i]) {
        let x = s.ox[i], y = s.oy[i], z = s.oz[i]; const d = (nx * x + ny * y + nz * z) * (1 - c), X = x * c + (ny * z - nz * y) * g + nx * d, Y = y * c + (nz * x - nx * z) * g + ny * d, Z = z * c + (nx * y - ny * x) * g + nz * d, r = sqrt(X * X + Y * Y + Z * Z) + 1e-12, f = 1 + (s.tr[i] - r) / r * (s.dirty[a] ? 0 : ease);
        s.ox[i] = X * f; s.oy[i] = Y * f; s.oz[i] = Z * f; s.x[i] = X0 + s.ox[i]; s.y[i] = Y0 + s.oy[i]; s.z[i] = Z0 + s.oz[i]; s.u[i] *= fade; s.heat[i] = clamp(s.u[i] / RUB.cp / RUB.glow, 0, 1);
      }
    }
  }
  function stats(s) {
    let b = -1, c = 0, m = 0; for (const i of s.live) { m += s.M[i]; if (s.cnt[i] >= 3) c++; if (b < 0 || s.M[i] > s.M[b]) b = i; } if (b < 0) return s;
    s.lumps = c; s.top = b; s.biggest = s.share = s.M[b] / m; const I = 0.4 * s.M[b] * s.R[b] * s.R[b]; s.spin = sqrt(s.LX[b] * s.LX[b] + s.LY[b] * s.LY[b] + s.LZ[b] * s.LZ[b]) / I / TAU;                     // turns an hour of the biggest lump
    s.round = s.share > 0.1 && s.R[b] * 5 * s.size > (MATS[s.mat] || MATS.rock).potato; if (s.tHalf === null && s.share >= 0.5) s.tHalf = s.t;
    let out = 0, cx = 0, cy = 0, cz = 0; for (const i of s.live) { cx += s.M[i] * s.X[i]; cy += s.M[i] * s.Y[i]; cz += s.M[i] * s.Z[i]; } cx /= m; cy /= m; cz /= m;
    for (const i of s.live) { const x = s.X[i] - cx, y = s.Y[i] - cy, z = s.Z[i] - cz, r = sqrt(x * x + y * y + z * z), v2 = s.U[i] * s.U[i] + s.V[i] * s.V[i] + s.W[i] * s.W[i]; if (r > 1.3 && v2 > 2 * s.gm * m / r && x * s.U[i] + y * s.V[i] + z * s.W[i] > 0) out += s.M[i]; } s.lost = out / m; return s;                      // moving too fast ever to come back
  }
  // the k strongest pulls on stone i: [j, fx, fy, fz] in newtons, strongest first
  function pullsOn(s, i, k) {
    const m = 4 / 3 * Math.PI * Math.pow(s.size * 1000, 3) * (MATS[s.mat] || MATS.rock).rho / s.n0, u = 5 * s.size * 1000, g = GN * m * m / (u * u), L = [], e2 = 4 * s.r1 * s.r1;
    for (let j = 0; j < s.n; j++) if (j !== i) { const x = s.x[j] - s.x[i], y = s.y[j] - s.y[i], z = s.z[j] - s.z[i], d0 = x * x + y * y + z * z, d2 = Math.max(d0, e2), f = g / (d2 * sqrt(Math.max(d0, 1e-18))); L.push([j, f * x, f * y, f * z, g / d2]); }
    L.sort((a, b) => b[4] - a[4] || a[0] - b[0]); return L.slice(0, k === undefined ? L.length : k).map((q) => q.slice(0, 4));
  }
  function rubbleSums(s) {                                             // for the books: momentum, spin, energies in the model's own units
    const o = { px: 0, py: 0, pz: 0, L: 0, kin: 0, pot: 0, hot: s.hot, bind: s.bind, m: 0 }; const L = s.live;
    for (let a = 0; a < L.length; a++) { const i = L[a], m = s.M[i]; o.m += m; o.px += m * s.U[i]; o.py += m * s.V[i]; o.pz += m * s.W[i]; o.L += m * (s.Z[i] * s.U[i] - s.X[i] * s.W[i]) + s.LY[i]; o.kin += 0.5 * m * (s.U[i] * s.U[i] + s.V[i] * s.V[i] + s.W[i] * s.W[i]); for (let b = 0; b < a; b++) { const j = L[b]; o.pot -= s.gm * m * s.M[j] / Math.hypot(s.X[i] - s.X[j], s.Y[i] - s.Y[j], s.Z[i] - s.Z[j]); } }
    return o;
  }
  const fallTime = (mat) => sqrt(3 * Math.PI / (32 * GN * (MATS[mat] || MATS.rock).rho / 125)) / 3600;                                     // h, for a still, even cloud: textbook

  /* ---------------------------------------------------------------- 2 · massdistance (no real material could build the tower; it stands on the pole, so spin plays no part) */
  const gAt = (h, mass) => num(mass, 1) * GM / Math.pow((RE + Math.max(0, num(h, 0))) * 1000, 2);      // N for each kg; h km
  const scaleReading = (p) => (p.falling ? 0 : num(p.load, 1) * gAt(p.h, p.planet));
  const stationSpeed = (h, mass) => sqrt(num(mass, 1) * GM / ((RE + num(h, 400)) * 1000));            // m/s, to keep missing the ground
  const cabinStart = (p) => ({ t: 0, h: num(p.h, 400), v: 0, state: "hung", scale: scaleReading(p), pull: scaleReading(p), tFall: 0, vHit: 0 });
  // p = {h km, load kg, planet, cut}. Hung: follows p.h. Cut: falls (air left out); the scale reads 0 but `pull` goes on. dt in s, up to a minute
  function cabinStep(s, p, dt) {
    const M = num(p.planet, 1); s.t += dt;
    if (!p.cut) { s.state = "hung"; s.h = num(p.h, s.h); s.v = 0; s.tFall = 0; } else if (s.state !== "ground") {
      s.state = "fall"; const n = Math.max(1, Math.ceil(dt / 0.5)), k = dt / n; for (let i = 0; i < n; i++) { const a = gAt(s.h, M), h = s.h - (s.v * k + a * k * k / 2) / 1000; if (h <= 0) { s.vHit = sqrt(s.v * s.v + 2 * a * s.h * 1000); s.h = 0; s.v = 0; s.state = "ground"; break; } s.v += (a + gAt(h, M)) / 2 * k; s.h = h; s.tFall += k; }
    }
    s.pull = num(p.load, 1) * gAt(s.h, M); s.scale = s.state === "fall" ? 0 : s.pull; return s;        // N
  }
  /* the board. pins = [{h, load, planet, N, falling}]. claim: 'planet' | 'load' | 'distance' (true) | 'air' | 'space' (false).
     missing: 'none' no pins | 'one' a second is needed | 'falling' taken while falling | 'same' nothing differs in that | 'also:…' the best pair also differs in … |
     'against' these pins speak against it (a, b show it) | 'high' for air or space: a reading above 100 km is needed */
  function judgePins(pins, claim) {
    const no = (missing, a, b) => ({ ok: false, missing, a: a === undefined ? null : a, b: b === undefined ? null : b }); if (!pins || !pins.length) return no("none");
    if (claim === "air" || claim === "space") { const i = pins.findIndex((q) => q.h > 100 && !q.falling), j = pins.findIndex((q) => q.h <= 100 && !q.falling); return i < 0 ? no("high") : no("against", j < 0 ? i : j, i); }
    if (pins.length < 2) return no("one", 0); const K = { planet: (q) => num(q.planet, 1), load: (q) => num(q.load, 1), distance: (q) => q.h }, far = (k, a, b) => abs(K[k](a) - K[k](b)) > (k === "distance" ? 5 : 1e-6); if (!K[claim]) return no("none"); let best = null, fell = null;
    for (let i = 0; i < pins.length; i++) for (let j = i + 1; j < pins.length; j++) {
      const a = pins[i], b = pins[j]; if (!far(claim, a, b)) continue; if (a.falling || b.falling) { fell = [i, j]; continue; } const also = Object.keys(K).filter((k) => k !== claim && far(k, a, b));
      if (!also.length && abs(a.N - b.N) > 0.02 * Math.max(a.N, b.N)) return { ok: true, missing: null, a: i, b: j }; if (also.length && (!best || also.length < best.also.length)) best = { i, j, also };
    }
    return best ? no("also:" + best.also.join("+"), best.i, best.j) : fell ? no("falling", fell[0], fell[1]) : no("same");
  }

  /* ---------------------------------------------------------------- 3 · unnoticed [C]
     Small balls 0.73 kg at the ends of a 1.862 m rod; whole swing 14 min. The spot is the travel of the arm's end, mm, + toward side 1. */
  const CAV = { m: 0.73, d: 0.931, rod: 0.1555, T: 840, damp: 0.12, wall: 0.012 };                     // damp (part of critical) and room to the case's side, m: estimates
  const BIG = { lead: 158, iron: 158 * 7870 / 11340, hollow: 5 };                                    // kg; hollow: estimate
  CAV.I = 2 * CAV.m * CAV.d * CAV.d + CAV.rod * 4 * CAV.d * CAV.d / 12; CAV.k = CAV.I * TAU * TAU / (CAV.T * CAV.T);                    // kg m2; N m per radian of the wire
  const cavPull = (big, gap) => GN * (BIG[big] || BIG.lead) * CAV.m / (gap * gap);                   // N on one ball; gap in metres between centres
  const cavStart = (seed) => ({ t: 0, ang: 0, w: 0, spot: 0, F: 0, T: CAV.T, wind: 0, rand: rng(num(seed, 1) + 900), hit: false });
  function cavStep(s, p, dt) {                                         // p = {big, side -1|0|1, gap cm, door: true = open}; dt in real seconds, up to a minute
    const n = Math.max(1, Math.ceil(dt / 2)), h = dt / n, side = Math.sign(num(p.side, 0)), g = num(p.gap, 22.5) / 100, c = 2 * CAV.damp * sqrt(CAV.k * CAV.I), open = p.door === true || p.door === "open" || p.door === 1;
    for (let i = 0; i < n; i++) {
      const x = s.ang * CAV.d, near = side ? cavPull(p.big, Math.max(0.178, g - side * x)) : 0, cross = near * Math.pow(g / Math.hypot(g, 2 * CAV.d), 3); s.F = near;          // the other big ball, 1.9 m off, pulls back a little
      s.wind = open ? s.wind * exp(-h / 40) + (s.rand() * 2 - 1) * 100 * 1.5e-7 * sqrt(h / 20) : 0;                                                                            // a draught pushes some hundred times harder than gravity (estimate)
      s.w += ((2 * side * (near - cross) + s.wind) * CAV.d - CAV.k * s.ang - c * s.w) / CAV.I * h; s.ang += s.w * h; const m = CAV.wall / CAV.d; s.hit = abs(s.ang) >= m; if (s.hit) { s.ang = Math.sign(s.ang) * m; s.w = 0; } s.t += h;
    }
    s.spot = s.ang * CAV.d * 1000; return s;
  }
  const grams = (N) => N / 9.81 * 1000, SALT = 6e-5;                   // g: a grain of table salt, estimate
  const PULLS = [
    ["friend", "You and a friend, 1 m apart", 60, 1], ["ship", "A 100,000-ton ship, 100 m off", 1e8, 100], ["everest", "Mount Everest, from 10 km", 8e14, 1e4], ["moon", "The Moon", 7.346e22, 3.844e8], ["earth", "The Earth", 5.972e24, 6.371e6],
  ].map((q) => { const N = GN * 60 * q[2] / (q[3] * q[3]); return { id: q[0], name: q[1], kg: q[2], m: q[3], N, g: grams(N), salt: grams(N) / SALT }; });        // on a 60 kg person. Everest: a cone 4 km high and 8 km in radius, estimate (web pages say 2 to 8 e14 kg)

  /* ---------------------------------------------------------------- 4 · massweight. Buoyancy left out */
  const WORLDS = { earth: { name: "Earth", g: 9.81 }, moon: { name: "Moon", g: 1.62 }, mars: { name: "Mars", g: 3.71 }, jupiter: { name: "Jupiter's cloud tops", g: 24.79 }, station: { name: "Space station", g: 0 } };   // N for each kg on a scale there [J]
  const gOf = (w) => (WORLDS[w] || WORLDS.earth).g, weigh = (w, kg) => kg * gOf(w), springScale = (w, kg) => ({ N: Math.min(500, weigh(w, kg)), stop: weigh(w, kg) > 500 });
  const kgFor = (w, order) => (gOf(w) ? order * WORLDS.earth.g / gOf(w) : Infinity);                 // kg poured by a spring scale marked in Earth kilograms
  // tilt in degrees, + = the gold's side down; the world's pull works on both pans alike, so it drops out
  const balanceRead = (w, kg, brass) => (gOf(w) === 0 ? "cannot tell" : clamp(60 * (kg - brass) / Math.max(kg + brass, 0.1), -15, 15));
  const CART = { k: 400, damp: 0.02 }, cartPeriod = (kg) => TAU * sqrt(kg / CART.k);                  // N/m; s. The cart's own mass is taken off
  const cartStart = (p) => ({ t: 0, x: num(p.pull, 5) / 100, v: 0, swings: 0, T: null, mark: 0 });
  function cartStep(s, p, dt) {                                        // the same on every world: p.world is not used
    const m = Math.max(0.1, num(p.kg, 10)), w = sqrt(CART.k / m), g = CART.damp * w, q = sqrt(w * w - g * g), n = Math.max(1, Math.ceil(dt / 0.005)), h = dt / n, e = exp(-g * h), c = cos(q * h), z = sin(q * h);
    for (let i = 0; i < n; i++) { const x = s.x, v = s.v, b = (v + g * x) / q; s.x = e * (x * c + b * z); s.v = e * (v * c - (g * b + q * x) * z); s.t += h; if (v > 0 && s.v <= 0) { const at = s.t - h * (s.v / (s.v - v)); s.T = at - s.mark; s.mark = at; s.swings++; } }                 // timed at the far end of each swing
    return s;
  }
  const shove = (kg, N, sec) => N * sec / kg;                          // m/s

  /* ---------------------------------------------------------------- 5 · apply. One solver: Runge-Kutta 4, its step shrinking close in */
  function kepler(s, mu, dt, cx, cy, cz) {                             // s = {x,y,z,vx,vy,vz}, any consistent units
    let left = dt, guard = 0; const a = [0, 0, 0], f = (x, y, z) => { const dx = x - cx, dy = y - cy, dz = z - cz, r2 = Math.max(dx * dx + dy * dy + dz * dz, 1e-12), k = -mu / (r2 * sqrt(r2)); a[0] = k * dx; a[1] = k * dy; a[2] = k * dz; };
    while (left > 1e-15 && guard++ < 20000) {
      const r = Math.hypot(s.x - cx, s.y - cy, s.z - cz), h = mu > 0 ? Math.min(left, 0.04 * r * sqrt(r / mu)) : left, { x, y, z, vx, vy, vz } = s; f(x, y, z); const a1 = a[0], b1 = a[1], c1 = a[2];
      const u2 = vx + a1 * h / 2, v2 = vy + b1 * h / 2, w2 = vz + c1 * h / 2; f(x + vx * h / 2, y + vy * h / 2, z + vz * h / 2); const a2 = a[0], b2 = a[1], c2 = a[2], u3 = vx + a2 * h / 2, v3 = vy + b2 * h / 2, w3 = vz + c2 * h / 2; f(x + u2 * h / 2, y + v2 * h / 2, z + w2 * h / 2);
      const a3 = a[0], b3 = a[1], c3 = a[2], u4 = vx + a3 * h, v4 = vy + b3 * h, w4 = vz + c3 * h; f(x + u3 * h, y + v3 * h, z + w3 * h);
      s.x += h / 6 * (vx + 2 * u2 + 2 * u3 + u4); s.y += h / 6 * (vy + 2 * v2 + 2 * v3 + v4); s.z += h / 6 * (vz + 2 * w2 + 2 * w3 + w4); s.vx += h / 6 * (a1 + 2 * a2 + 2 * a3 + a[0]); s.vy += h / 6 * (b1 + 2 * b2 + 2 * b3 + a[1]); s.vz += h / 6 * (c1 + 2 * c2 + 2 * c3 + a[2]); left -= h;
    }
    return s;
  }
  const MU = 4 * Math.PI * Math.PI, KMS = AU / YR / 1000;              // au3 per year2 for one Sun; km/s in 1 au a year
  // the Earth, on a circle until the middle's mass becomes s.mass Suns (it may be changed on the way). au, years
  function orbitStart(p) { return orbitRead({ t: 0, x: 1, y: 0, z: 0, vx: 0, vy: TAU, vz: 0, mass: num(p && p.mass, 1), turns: 0, path: [[1, 0]] }); }
  function orbitRead(s) {
    const mu = MU * s.mass, r = Math.hypot(s.x, s.y), v2 = s.vx * s.vx + s.vy * s.vy, h = s.x * s.vy - s.y * s.vx, E = v2 / 2 - (mu ? mu / r : 0), e = mu ? sqrt(Math.max(0, 1 + 2 * E * h * h / (mu * mu))) : Infinity; s.r = r; s.v = sqrt(v2) * KMS; s.E = E; s.ecc = e;
    s.state = E < -1e-4 ? "round" : "away"; s.near = mu ? h * h / mu / (1 + e) : null; s.far = E < -1e-4 ? h * h / mu / (1 - e) : null; s.year = E < -1e-4 ? TAU * mu / Math.pow(-2 * E, 1.5) : null; return s;      // near, far au; year = time of one round, years
  }
  function orbitStep(s, dt) { const a = Math.atan2(s.y, s.x); kepler(s, MU * s.mass, dt, 0, 0, 0); let d = Math.atan2(s.y, s.x) - a; d -= TAU * Math.round(d / TAU); s.turns += d / TAU; s.t += dt; const L = s.path[s.path.length - 1]; if (Math.hypot(s.x - L[0], s.y - L[1]) > 0.02) { s.path.push([s.x, s.y]); if (s.path.length > 3000) s.path.splice(0, 500); } return orbitRead(s); }
  /* the stars of the galaxy's middle [G22]: a in arcseconds, angles in degrees, year of closest pass; seen from: first and last year with positions.
     The dots are worked out from these published orbits: they are not the raw measurements. x = east, y = north on the sky, arcsec; z away from us */
  const S2 = { R0: 8277, M: 4.30, ly: 27000 }, STARS = {
    S2: { a: 0.12495, e: 0.88441, i: 134.70, node: 228.19, peri: 66.25, tp: 2018.3789, from: 1992.2, to: 2021.6 },
    S38: { a: 0.14254, e: 0.8145, i: 166.65, node: 109.45, peri: 27.17, tp: 2022.7044, from: 2004.2, to: 2021.6 },
    S55: { a: 0.10440, e: 0.7267, i: 158.52, node: 314.94, peri: 322.78, tp: 2021.694, from: 2004.5, to: 2021.6 },
  };
  const auOf = (sec) => sec * S2.R0, lightHours = (au) => au * 499.0048 / 3600;                      // 1 arcsec at R0 parsecs is R0 au
  function starAt(name, year) {                                        // place and speed (arcsec, arcsec a year, along x east, y north, z away)
    const o = STARS[name] || STARS.S2, A = auOf(o.a), n = sqrt(MU * S2.M * 1e6 / (A * A * A)), M0 = n * (year - o.tp), M = M0 - TAU * Math.round(M0 / TAU); let E = M + 0.8 * o.e * Math.sign(sin(M)); for (let k = 0; k < 40; k++) { const d = (E - o.e * sin(E) - M) / (1 - o.e * cos(E)); E -= clamp(d, -1, 1); if (abs(d) < 1e-14) break; }
    const b = sqrt(1 - o.e * o.e), X = o.a * (cos(E) - o.e), Y = o.a * b * sin(E), k = n * o.a / (1 - o.e * cos(E)), U = -k * sin(E), V = k * b * cos(E), w = o.peri * DEG, O = o.node * DEG, I = o.i * DEG, cw = cos(w), sw = sin(w), cO = cos(O), sO = sin(O), ci = cos(I), si = sin(I);
    const A1 = cw * cO - sw * sO * ci, B1 = cw * sO + sw * cO * ci, C1 = sw * si, F1 = -sw * cO - cw * sO * ci, G1 = -sw * sO + cw * cO * ci, H1 = cw * si;
    return { x: X * B1 + Y * G1, y: X * A1 + Y * F1, z: X * C1 + Y * H1, vx: U * B1 + V * G1, vy: U * A1 + V * F1, vz: U * C1 + V * H1, r: o.a * (1 - o.e * cos(E)) };
  }
  const starYear = (name) => sqrt(Math.pow(auOf((STARS[name] || STARS.S2).a), 3) / (S2.M * 1e6));
  function dots(name, years) { const o = STARS[name] || STARS.S2; if (!years) { years = []; for (let y = o.from; y <= o.to; y += 0.7) years.push(y); for (let y = o.tp; y > o.from; y -= starYear(name)) if (y < o.to) years.push(y); years.sort((a, b) => a - b); } return years.map((year) => { const q = starAt(name, year), v = Math.hypot(q.vx, q.vy, q.vz); return { year, x: q.x, y: q.y, z: q.z, au: auOf(q.r), hours: lightHours(auOf(q.r)), kms: auOf(v) * KMS }; }); }
  /* p = {M million Suns, x, y arcsec: where the unseen mass is put (at the true depth), star, to: last year}. The star starts from its first dot, moving as it did.
     misfit: average miss of the dots, arcsec. verdict: 'fits' | 'place' (mass in the wrong place) | 'light' | 'heavy' | 'away' (the star flies off) */
  function fitPath(p) {
    const name = p.star || "S2", o = STARS[name] || STARS.S2, D = p.dots || dots(name), s = starAt(name, D[0].year), k = 1 / Math.pow(S2.R0, 3), mu = MU * Math.max(0, num(p.M, 0)) * 1e6 * k, cx = num(p.x, 0), cy = num(p.y, 0), end = num(p.to, D[D.length - 1].year), path = [[s.x, s.y, D[0].year]]; let t = D[0].year, q = 1, sum = 0, near = Infinity;
    const E = (s.vx * s.vx + s.vy * s.vy + s.vz * s.vz) / 2 - mu / Math.hypot(s.x - cx, s.y - cy, s.z), step = 0.1;
    while (t < end - 1e-9 && path.length < 2000) { const dot = q < D.length ? D[q].year : Infinity, u = Math.min(end, t + step, dot); kepler(s, mu, u - t, cx, cy, 0); t = u; path.push([s.x, s.y, t]); near = Math.min(near, Math.hypot(s.x - cx, s.y - cy, s.z)); if (abs(t - dot) < 1e-9) { sum += Math.pow(s.x - D[q].x, 2) + Math.pow(s.y - D[q].y, 2); q++; } }
    const misfit = sqrt(sum / Math.max(1, q - 1)), off = Math.hypot(cx, cy), verdict = misfit < 0.015 ? "fits" : E >= 0 ? "away" : off > 0.006 ? "place" : p.M < S2.M ? "light" : "heavy"; return { path, misfit, verdict, near: auOf(near) };
  }
  /* the second board. evidence = [{k: 'fit' | 'miss' | 'close' | 'second' (fit of a second star, same mass and place), M, …}]; claim 'nothing' | 'unseen' | 'cluster' | 'push'.
     missing: 'none' | 'fit' | 'close' (why not many stars?) | 'against:fit' | 'against:close' ; also: 'second' would make it stronger */
  function judgeCentre(evidence, claim) {
    const has = (k) => (evidence || []).some((e) => e.k === k), no = (missing) => ({ ok: false, missing }); if (!evidence || !evidence.length) return no("none");
    if (claim === "nothing" || claim === "push") return no(has("fit") ? "against:fit" : "fit"); if (claim === "cluster") return no(has("close") ? "against:close" : "close");
    if (!has("fit")) return no("fit"); if (!has("close")) return no("close"); return { ok: true, missing: null, also: has("second") ? null : "second" };
  }

  /* ---------------------------------------------------------------- 6 · field [P]: outer radius km; density g/cm3 = a + b x + c x2 + d x3, x = r / 6371 */
  const LAYERS = [[1221.5, 13.0885, 0, -8.8381, 0], [3480, 12.5815, -1.2638, -3.6426, -5.5281], [5701, 7.9565, -6.4761, 5.5283, -3.0807], [5771, 5.3197, -1.4836, 0, 0], [5971, 11.2494, -8.0298, 0, 0], [6151, 7.1089, -3.8045, 0, 0], [6346.6, 2.6910, 0.6924, 0, 0], [6356, 2.9, 0, 0, 0], [6368, 2.6, 0, 0, 0], [6371, 1.02, 0, 0, 0]];
  const cum = (L, r) => { const x = r / RE, x3 = x * x * x; return 4 * Math.PI * 1000 * Math.pow(RE * 1000, 3) * x3 * (L[1] / 3 + L[2] * x / 4 + L[3] * x * x / 5 + L[4] * x3 / 6); }, BASE = [0];
  LAYERS.forEach((L, i) => BASE.push(BASE[i] + cum(L, L[0]) - cum(L, i ? LAYERS[i - 1][0] : 0)));
  const MASS = BASE[LAYERS.length];                                    // kg: comes out at 5.97e24
  function massInside(r) { if (r >= RE) return MASS; let i = 0; while (r > LAYERS[i][0]) i++; return BASE[i] + cum(LAYERS[i], r) - cum(LAYERS[i], i ? LAYERS[i - 1][0] : 0); }
  function gInside(r, uniform) { r = abs(r); if (r < 1e-6) return 0; const M = uniform && r < RE ? MASS * Math.pow(r / RE, 3) : massInside(r); return GN * M / Math.pow(r * 1000, 2); }                    // N for each kg; good outside too
  function densityAt(r) { if (r > RE) return 0; const L = LAYERS.find((q) => r <= q[0]), x = r / RE; return L[1] + x * (L[2] + x * (L[3] + x * L[4])); }
  function fieldAt(x, y, z, uniform) { const r = Math.hypot(x, y, z), g = gInside(r, uniform); return r < 1e-6 ? [0, 0, 0] : [-g * x / r, -g * y / r, -g * z / r]; }                                        // km; N for each kg
  const fallStart = (p) => ({ t: 0, z: num(p && p.z, RE), v: 0, vmax: 0, uniform: !!(p && p.uniform), g: 0, trips: 0, top: num(p && p.z, RE), trip: null, mark: 0, centre: false });
  // z km, + the northern half; v m/s. trips = times it has come to rest at an end; trip = seconds the last one took
  function fallStep(s, dt) {
    const n = Math.max(1, Math.ceil(dt / 1)), h = dt / n, acc = (z) => -Math.sign(z) * gInside(z, s.uniform);
    for (let i = 0; i < n; i++) { const a = acc(s.z), v0 = s.v, z = s.z + (s.v * h + a * h * h / 2) / 1000; s.v += (a + acc(z)) / 2 * h; if (s.z * z < 0) s.centre = true; s.z = z; s.t += h; if (abs(s.v) > s.vmax) s.vmax = abs(s.v); if (v0 * s.v < 0 && s.t > 10) { s.trips++; const at = s.t - h * s.v / (s.v - v0); s.trip = at - s.mark; s.mark = at; } }
    s.g = gInside(s.z, s.uniform); return s;
  }

  /* ---------------------------------------------------------------- 7 · map: a sea 1.5 km square (x east, y north, m, from its middle), 20 m deep.
     Mid-northern place: Earth's field 50,000 nT, dipping 65°. The drone's own iron and motion are left out. */
  const SEA = { half: 750, deep: 20, B: 50000, dip: 65, pins: 24 };
  function seaStart(seed, thing) {
    const r = rng(num(seed, 1) + 500), K = ["ship", "ore", "cave"], k = K.indexOf(thing) >= 0 ? thing : K[Math.floor(r() * 3)], s = { thing: k, x: (r() - 0.5) * 1.5 * SEA.half, y: (r() - 0.5) * 1.5 * SEA.half, head: r() * TAU, z: 0, m: [0, 0, 0], M: 0, R: 0 };
    if (k === "ship") { s.z = -SEA.deep; s.M = 4.4e6; const m = 5e5; s.m = [0.9 * m * cos(s.head), 0.9 * m * sin(s.head), -0.44 * m]; }     // A m2: size after [W]; 9 parts along the hull, kept from the yard where it was built, 4 parts downward (estimate). M: 5,000 tons of steel less the water it pushes out
    else { s.R = k === "ore" ? 100 : 80; s.z = -SEA.deep - (k === "ore" ? 110 : 90); s.M = 4 / 3 * Math.PI * Math.pow(s.R, 3) * (k === "ore" ? 2000 : -1600); }                                     // kg more or less than the rock it replaces: heavy ore; a cave full of water
    return s;
  }
  function magAt(s, x, y, h) {                                         // nT: change in the strength of the whole field, which is what such a sensor reads
    const dx = x - s.x, dy = y - s.y, dz = h - s.z, r2 = dx * dx + dy * dy + dz * dz, r = sqrt(r2), q = 3 * (s.m[0] * dx + s.m[1] * dy + s.m[2] * dz) / r2, k = 1e-7 / (r2 * r) * 1e9, c = cos(SEA.dip * DEG), g = -sin(SEA.dip * DEG); return k * ((q * dy - s.m[1]) * c + (q * dz - s.m[2]) * g);
  }
  const gravAt = (s, x, y, h) => { const dx = x - s.x, dy = y - s.y, dz = h - s.z, r2 = dx * dx + dy * dy + dz * dz; return GN * s.M * dz / (r2 * sqrt(r2)) * 1e5; };       // mGal, + = pulls down harder
  const millionths = (mGal) => mGal * 1e-5 / 9.81 * 1e6;               // parts in a million of the whole pull
  // the best guess between pins and how unsure it is, 0..1 ("kriging"). pins = [{x, y, v}]; far from every pin it says "normal" and "not sure". Row 0 = south
  function guessMap(pins, nx, ny, reach) {
    const n = pins.length, L = num(reach, 200), H = SEA.half, k = (a, b, c, d) => exp(-((a - c) * (a - c) + (b - d) * (b - d)) / (2 * L * L)), C = [], v = new Float64Array(nx * ny), u = new Float64Array(nx * ny).fill(1); if (!n) return { v, u, nx, ny };
    for (let i = 0; i < n; i++) { C.push(new Float64Array(n)); for (let j = 0; j <= i; j++) { let q = k(pins[i].x, pins[i].y, pins[j].x, pins[j].y) + (i === j ? 1e-4 : 0); for (let m = 0; m < j; m++) q -= C[i][m] * C[j][m]; C[i][j] = i === j ? sqrt(Math.max(q, 1e-12)) : q / C[j][j]; } }
    const solve = (b) => { for (let i = 0; i < n; i++) { let q = b[i]; for (let m = 0; m < i; m++) q -= C[i][m] * b[m]; b[i] = q / C[i][i]; } return b; }, w = solve(pins.map((q) => q.v)); for (let i = n - 1; i >= 0; i--) { let q = w[i]; for (let m = i + 1; m < n; m++) q -= C[m][i] * w[m]; w[i] = q / C[i][i]; }
    const b = new Float64Array(n); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = ((i + 0.5) / nx * 2 - 1) * H, y = ((j + 0.5) / ny * 2 - 1) * H; let q = 0; for (let m = 0; m < n; m++) { b[m] = k(x, y, pins[m].x, pins[m].y); q += w[m] * b[m]; } solve(b); let e = 1; for (let m = 0; m < n; m++) e -= b[m] * b[m]; v[j * nx + i] = q; u[j * nx + i] = sqrt(clamp(e, 0, 1)); }
    return { v, u, nx, ny };
  }
  const flagMiss = (s, x, y) => Math.hypot(x - s.x, y - s.y);          // m

  /* ---------------------------------------------------------------- 8 · evidence
     A 6 cm magnetised steel needle on a thread; the level part of Earth's field, 0.02 mT, holds it. Loudspeaker magnets behind the wall: 40 A m2 in all;
     the trolley's plastic: 2.5 millionths of a coulomb (estimates, all). Wall, glass, copper and vacuum let a steady magnetic field through unchanged.
     The mesh (joined up all round) and the steel box keep the electric field out; steel, 5 mm thick, lets a few hundredths of the magnetic one in. */
  const CAUSES = ["steps", "draught", "plastic", "magnet"], NEEDLE = { hold: 2e-7, earth: 2e-5, soft: 2.9e-16, speaker: 40, plastic: 2.5e-6, steel: 0.03 };   // N m; T; C2 m2/J: how easily its charge shifts along it (long-needle formula)
  function sourceTurn(p) {                                             // deg, away from north; dist m; flip = source turned round. The charge pulls whichever way it faces: flipping changes nothing
    const d = Math.max(0.3, num(p.dist, 1)), cover = p.cover || "none";
    if (p.cause === "magnet") return Math.atan(1e-7 * NEEDLE.speaker / (d * d * d) * (cover === "steel" ? NEEDLE.steel : 1) / NEEDLE.earth) / DEG * (p.flip ? -1 : 1);
    if (p.cause === "plastic") { if (cover !== "none") return 0; const E = 8.9875e9 * NEEDLE.plastic / (d * d), k = 0.5 * NEEDLE.soft * E * E / NEEDLE.hold, to = 60 * DEG; let a = 0, b = to; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (k * sin(2 * (to - m)) > sin(m)) a = m; else b = m; } return a / DEG; }      // pulled to point at the plastic, 60° off north
    return 0;
  }
  const ghostStart = (seed) => ({ seed: num(seed, 1), cause: CAUSES[Math.floor(rng(num(seed, 1) + 70)() * 4)], dist: 1, nights: [], k: 0 });
  /* one night, 20:00 to 23:00. p = {feet: foam feet on, air: 'in' | 'out', cover, twin}. The box and the mesh have the same gaps at the foot as the glass case, so they do not stop a draught */
  function nightRun(s, p) {
    const o = { feet: !!p.feet, air: p.air === "out" || p.air === 0 || p.air === false ? "out" : "in", cover: p.cover || "none", twin: !!p.twin }, r = rng(s.seed * 97 + 13 * (++s.k)), c = s.cause, trace = [], twinTrace = o.twin ? [] : null, wob = (q) => 0.7 * sin(q * 7.1 + s.k) + 0.6 * (r() - 0.5); let most = 0, twinMost = 0, g1 = 0, g2 = 0;
    const turn = c === "magnet" || c === "plastic" ? sourceTurn({ cause: c, cover: o.cover, dist: s.dist }) : 0;
    for (let i = 0; i <= 180; i++) {
      const hour = 20 + i / 60, on = clamp((hour - 21) / 0.15, 0, 1) * clamp((22.2 - hour) / 0.2, 0, 1); let a = turn * on, b = c === "plastic" ? 0.9 * turn * on : 0;        // brass has charge that shifts too, but no magnetism
      if (c === "steps" && !o.feet) { const q = 14 * exp(-Math.max(0, hour - 21) / 0.25) * (hour >= 21 ? 1 : 0); a += q * cos((hour - 21) * 60); b += 0.9 * q * cos((hour - 21) * 57 + 0.4); }
      if (c === "draught" && o.air === "in") { g1 += (r() - 0.5) * 3 - g1 * 0.1; g2 += (r() - 0.5) * 3 - g2 * 0.1; a += (13 + g1) * on; b += (12 + g2) * on; }
      a += wob(hour); b += wob(hour + 3); trace.push([hour, a]); if (twinTrace) twinTrace.push([hour, b]); if (abs(a) > most) most = abs(a); if (abs(b) > twinMost) twinMost = abs(b);
    }
    const out = { set: o, trace, twinTrace, turned: most > 5, twinTurned: o.twin ? twinMost > 5 : null, most }; s.nights.push(out); return out;
  }
  /* what the nights so far prove. For each: struck = suspects ruled out by it; code:
     'plain' nothing changed | 'ruled' still turned, so what was shut out is not to blame | 'named' one thing shut out and it hung still |
     'which' two or more shut out and it hung still: one of them did it, but which? (steel alone gives this too) ; twin: 'twin-magnet' | 'twin-not-magnet' */
  function suspects(s) {
    const left = new Set(CAUSES), list = s.nights.map((n) => {
      const o = n.set, shut = []; if (o.feet) shut.push("steps"); if (o.air === "out") shut.push("draught"); if (o.cover !== "none") shut.push("plastic"); if (o.cover === "steel") shut.push("magnet"); let struck = [], twin = null;
      const code = !shut.length ? "plain" : n.turned ? "ruled" : shut.length === 1 ? "named" : "which"; if (n.turned) struck = shut.slice(); else if (shut.length) struck = CAUSES.filter((c) => shut.indexOf(c) < 0);
      if (o.twin && n.turned) { twin = n.twinTurned ? "twin-not-magnet" : "twin-magnet"; struck = struck.concat(n.twinTurned ? ["magnet"] : ["steps", "draught", "plastic"]); } struck = struck.filter((c, i) => struck.indexOf(c) === i); struck.forEach((c) => left.delete(c)); return { shut, struck, code, twin };
    });
    return { nights: list, left: Array.from(left), solved: left.size === 1 ? Array.from(left)[0] : null };
  }

  /* ---------------------------------------------------------------- 9 · energy: past Jupiter [J]. x along Jupiter's motion, y away from the Sun.
     Solved in Jupiter's seat; the Sun's own pull over these few weeks is left out. The craft comes as one from the Earth would: far from Jupiter it moves
     at 11.2 km/s seen from the Sun, 10 km/s seen from Jupiter. aim = closest distance from Jupiter's centre in Jupiter radii, + behind, - in front. */
  const JUP = { mu: 1.26687e17, R: 7.1492e7, V: 13060, M: 1.89813e27, from: 5.2038 }, CRAFT = { m: 800, wx: -5560, wy: 8312, start: 150 };
  const sunEscape = (au) => sqrt(2 * 1.32712e20 / (num(au, JUP.from) * AU));                         // m/s: enough never to come back
  function flybyStart(p) {
    const held = !!p.held, V = held ? 0 : JUP.V, wx = CRAFT.wx + JUP.V - V, wy = CRAFT.wy, w = Math.hypot(wx, wy), aim = num(p.aim, 5), rp = Math.max(0.05, abs(aim)) * JUP.R, side = aim >= 0 ? 1 : -1, e = 1 + rp * w * w / JUP.mu, turn = 2 * Math.asin(1 / e), bb = rp * sqrt(1 + 2 * JUP.mu / (rp * w * w));
    // start on the true hyperbola, 150 radii out. ux, uy: the way it comes; q: to its left, where it passes when it goes behind
    const ux = wx / w, uy = wy / w, qx = -uy * side, qy = ux * side, R = CRAFT.start * JUP.R, h = bb * w, v2 = w * w + 2 * JUP.mu / R, vt = h / R, vr = -sqrt(v2 - vt * vt), nu = -Math.acos(clamp((h * h / JUP.mu / R - 1) / e, -1, 1)), nuInf = -Math.acos(-1 / e), da = nu - nuInf;     // turned by da already
    const r1 = [-ux * cos(da) + qx * sin(da), -uy * cos(da) + qy * sin(da)], t1 = [ux * sin(da) + qx * cos(da), uy * sin(da) + qy * cos(da)];
    const s = { t: 0, held, V, aim, x: R * r1[0], y: R * r1[1], z: 0, vx: vr * r1[0] + vt * t1[0], vy: vr * r1[1] + vt * t1[1], vz: 0, state: "in", turn: turn / DEG, trail: [], near: R / JUP.R };
    const a = -side * turn, ox = wx * cos(a) - wy * sin(a), oy = wx * sin(a) + wy * cos(a); s.before = Math.hypot(wx + V, wy); s.after = Math.hypot(ox + V, oy); s.jupSlows = held ? 0 : CRAFT.m * (ox - wx) / JUP.M; s.w0 = [wx, wy]; return flybyRead(s);        // before, after: far from Jupiter, seen from the Sun, m/s
  }
  function flybyRead(s) {
    const r = Math.hypot(s.x, s.y), m = CRAFT.m; s.r = r / JUP.R; s.jx = s.V * s.t; s.sx = s.x + s.jx; s.sy = s.y; s.speedJup = Math.hypot(s.vx, s.vy); s.sunVx = s.vx + s.V; s.sunVy = s.vy; s.speedSun = Math.hypot(s.sunVx, s.sunVy);
    const motion = 0.5 * m * s.speedSun * s.speedSun, stored = -m * JUP.mu / r, jupiter = -m * s.V * (s.vx - s.w0[0]); s.energy = { motion, stored, jupiter, sum: motion + stored + jupiter }; return s;      // J; jupiter = change in Jupiter's own motion energy (it takes the opposite push)
  }
  function flybyStep(s, dtHours) {                                     // state 'in' | 'out' | 'burnt' (met the clouds) ; near = closest so far, radii
    if (s.state === "burnt") return s; const n = Math.max(1, Math.ceil(dtHours / 0.5)), h = dtHours * 3600 / n;
    for (let i = 0; i < n; i++) { const was = s.x * s.vx + s.y * s.vy, r0 = Math.hypot(s.x, s.y), k = r0 < 12 * JUP.R ? Math.max(1, Math.ceil(h / 120)) : 1; for (let j = 0; j < k; j++) { kepler(s, JUP.mu, h / k, 0, 0, 0); const r = Math.hypot(s.x, s.y) / JUP.R; if (r < s.near) s.near = r; if (r <= 1) { s.state = "burnt"; break; } } s.t += h; if (s.state === "burnt") break; if (was < 0 && s.x * s.vx + s.y * s.vy >= 0) s.state = "out"; s.trail.push([s.x, s.y, s.x + s.V * s.t, Math.hypot(s.vx + s.V, s.vy)]); if (s.trail.length > 4000) s.trail.splice(0, 500); }
    return flybyRead(s);
  }

  /* ---------------------------------------------------------------- 10 · unify. A thought experiment: each switch is given its one plain effect at each size */
  const FACTS = {
    ratio: 8.98755e9 * 1.602177e-19 * 1.602177e-19 / (GN * 9.10938e-31 * 1.672622e-27),              // electric pull / gravity, electron and proton [O]
    // one electron in a hundred gone from each of two 60 kg people, 0.6 m apart [F]; 3.3e26 electrons in a kg of person (a little over half the count of protons and neutrons)
    onePercent: (function () { const q = 0.01 * 60 * 3.3e26 * 1.602177e-19, F = 8.98755e9 * q * q / 0.36; return { kg: 60, m: 0.6, coulombs: q, N: F, earths: F / (5.972e24 * 9.81) }; })(),
  };
  // off: what the world does when that switch is thrown. Codes for the page: 'none' nothing you can see
  const SCALES = [
    { id: "atom", m: 1e-10, holds: "electric", off: { gravity: "none", electric: "electrons drift away", magnetic: "none" } },
    { id: "you", m: 1, holds: "electric", off: { gravity: "things float at a nudge", electric: "everything comes apart", magnetic: "none" } },
    { id: "earth", m: 1.3e7, holds: "gravity", off: { gravity: "sea and air leave", electric: "everything comes apart", magnetic: "compass lost, solar wind reaches the air" } },
    { id: "sun", m: 1e13, holds: "gravity", off: { gravity: "planets go off straight", electric: "no planet turns aside", magnetic: "no planet turns aside" } },
  ];

  window.G8C_M3 = {
    GN, GM, RE, AU, YR, rng, MATS, RUB, rubbleStart, rubbleStep, rubbleSums, addHandful, stirBy, pullsOn, fallTime,
    gAt, scaleReading, stationSpeed, cabinStart, cabinStep, judgePins, CAV, BIG, cavPull, cavStart, cavStep, PULLS, grams,
    WORLDS, weigh, springScale, kgFor, balanceRead, cartPeriod, cartStart, cartStep, shove,
    orbitStart, orbitStep, S2, STARS, starAt, starYear, dots, fitPath, auOf, lightHours, judgeCentre,
    LAYERS, MASS, densityAt, gInside, fieldAt, fallStart, fallStep, SEA, seaStart, magAt, gravAt, millionths, guessMap, flagMiss,
    CAUSES, sourceTurn, ghostStart, nightRun, suspects, JUP, CRAFT, sunEscape, flybyStart, flybyStep, FACTS, SCALES,
  };
})();
