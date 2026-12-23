/* ============================================================
   8A-1 · THE MOTION TRACK — Describing motion · Acceleration and motion graphs
   (California Integrated Science, Grade 8 · Unit A, topics A1 and A2 · MS-PS2-2)

   Seven places, not one track. In all of them a ghost is a pale copy of the
   moving thing left behind at equal ticks of time, a green arrow is velocity,
   and an orange arrow is acceleration: the velocity gained each second.
     rover   two roads on Mars to one rock: distance, displacement, velocity
     ribbon  a lift on a 326 m cliff draws its own position-time graph
     frames  one ball popped up in a moving train, seen from two places
     pass    a van over a mountain pass against a van that never changes speed
     area    a velocity-time line whose area stacks up under the lift
     drop    132 m down a shaft that can be emptied of air
     brake   stopping inside your own headlights
   Drawn in GL3 with the unit's own apparatus, a3-g8a.js.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, lerp, Camera } = L;

  /* ============================================================
     THE MODEL — SI units (m, s, m/s) inside; no drawing, no page.
     Every state is a plain object; every step function changes it and hands it back.
     ============================================================ */
  const lim = (x, a, b) => x < a ? a : x > b ? b : x;
  const MPH = 0.44704;                                          // m/s in one mile an hour (exact)
  const memo = {};                                              // small stores of finished runs, by the settings that made them
  function kept(name, key, make) {
    const m = memo[name] || (memo[name] = new Map());
    if (!m.has(key)) { if (m.size > 23) m.delete(m.keys().next().value); m.set(key, make()); }
    return m.get(key);
  }

  /* ============================================================
     ROVER — two roads round a crater. The ground is invented; the top speed is a real rover's
     ============================================================ */
  const MARS = {
    lander: [0, 0], rock: [100, 0], cx: 50, cy: 0,
    rim: 29, floorR: 12, rimH: 2.5, floorZ: -7, skirt: 7,       // m: rim crest radius, flat floor radius, rim height, floor, width of the outer bank
    limit: 30,                                                  // degrees: the rover stops itself on anything steeper (estimate)
    top: 4.2                                                    // cm/s (JPL robotics, 2023 Rapid Traverse)
  };
  const PEGS = { a1x: 5, a1y: 47, a2x: 42, a2y: 71, a3x: 80, a3y: 45 };   // the opening road A: 190 m, and nowhere farther than 100 m from the lander
  const PEGS_B = [[18, -23.5], [50, -37], [82, -23.5]];             // road B, fixed, 130 m
  function marsZ(x, y) {
    const r = Math.hypot(x - MARS.cx, y - MARS.cy);
    let bowl, sand = 1;
    if (r >= MARS.rim) { const u = (r - MARS.rim) / MARS.skirt; bowl = MARS.rimH * Math.exp(-u * u); }
    else {
      const u = lim((r - MARS.floorR) / (MARS.rim - MARS.floorR), 0, 1), s = u * u * (3 - 2 * u);
      bowl = MARS.floorZ + (MARS.rimH - MARS.floorZ) * s; sand = 0.25 + 0.75 * s;   // little dune sand lies in the crater
    }
    const dunes = 0.42 * Math.sin(0.21 * x + 0.09 * y + 0.7) + 0.35 * Math.sin(0.13 * y - 0.08 * x + 2.1) + 0.16 * Math.sin(0.31 * y + 0.17 * x);
    return bowl + sand * dunes;
  }
  function marsSlope(x, y) {                                    // degrees, the steepest way down at that point
    const e = 0.1;
    return Math.atan(Math.hypot(marsZ(x + e, y) - marsZ(x - e, y), marsZ(x, y + e) - marsZ(x, y - e)) / (2 * e)) * 180 / Math.PI;
  }
  function road(points) {
    /* a smooth curve through the points (centripetal Catmull–Rom, which makes no loops or cusps between pegs),
       measured finely, then set down again every half metre */
    const Q = [];
    for (const q of points) { const l = Q[Q.length - 1]; if (!l || Math.hypot(q[0] - l[0], q[1] - l[1]) > 0.5) Q.push([q[0], q[1]]); else if (q === points[points.length - 1] && Q.length > 1) Q[Q.length - 1] = [q[0], q[1]]; }
    if (Q.length < 2) Q.push([Q[0][0] + 0.5, Q[0][1]]);
    const n = Q.length, G = [[2 * Q[0][0] - Q[1][0], 2 * Q[0][1] - Q[1][1]], ...Q, [2 * Q[n - 1][0] - Q[n - 2][0], 2 * Q[n - 1][1] - Q[n - 2][1]]];
    const X = [Q[0][0]], Y = [Q[0][1]], S = [0];
    for (let i = 1; i < n; i++) {
      const a = G[i - 1], b = G[i], c = G[i + 1], d = G[i + 2], k = (u, w) => Math.sqrt(Math.hypot(w[0] - u[0], w[1] - u[1]));
      const t1 = k(a, b), t2 = t1 + k(b, c), t3 = t2 + k(c, d), m = Math.max(8, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.1));
      for (let j = 1; j <= m; j++) {
        const t = t1 + (t2 - t1) * j / m, at = [0, 0];
        for (let e = 0; e < 2; e++) {
          const A1 = ((t1 - t) * a[e] + t * b[e]) / t1, A2 = ((t2 - t) * b[e] + (t - t1) * c[e]) / (t2 - t1), A3 = ((t3 - t) * c[e] + (t - t2) * d[e]) / (t3 - t2);
          const B1 = ((t2 - t) * A1 + t * A2) / t2, B2 = ((t3 - t) * A2 + (t - t1) * A3) / (t3 - t1);
          at[e] = ((t2 - t) * B1 + (t - t1) * B2) / (t2 - t1);
        }
        const q = X.length - 1; S.push(S[q] + Math.hypot(at[0] - X[q], at[1] - Y[q])); X.push(at[0]); Y.push(at[1]);
      }
    }
    const len = S[S.length - 1], N = Math.max(2, Math.round(len / 0.5)), P = [];
    for (let i = 0, j = 0; i <= N; i++) {
      const s = len * i / N; while (j < S.length - 2 && S[j + 1] < s) j++;
      const f = lim((s - S[j]) / (S[j + 1] - S[j] || 1), 0, 1);
      P.push([X[j] + (X[j + 1] - X[j]) * f, Y[j] + (Y[j + 1] - Y[j]) * f, s]);
    }
    const H = P.map((q, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); });
    const at = s => {
      const u = lim(s / len, 0, 1) * N, i = Math.min(N - 1, Math.floor(u)), f = u - i;
      const dh = Math.atan2(Math.sin(H[i + 1] - H[i]), Math.cos(H[i + 1] - H[i]));
      return { x: P[i][0] + (P[i + 1][0] - P[i][0]) * f, y: P[i][1] + (P[i + 1][1] - P[i][1]) * f, h: H[i] + dh * f };
    };
    let steep = Infinity, worst = 0;                            // where the road first gets too steep, and its steepest place
    for (const q of P) { const a = marsSlope(q[0], q[1]); if (a > worst) worst = a; if (a > MARS.limit && steep === Infinity) steep = q[2]; }
    return { P, len, at, steep, worst };
  }
  const roadA = p => kept('roadA', [p.a1x, p.a1y, p.a2x, p.a2y, p.a3x, p.a3y].join(), () => road([MARS.lander, [p.a1x, p.a1y], [p.a2x, p.a2y], [p.a3x, p.a3y], MARS.rock]));
  const roadB = () => kept('roadB', 'b', () => road([MARS.lander, ...PEGS_B, MARS.rock]));
  function roverPut(o, r) {                                     // from metres driven to a place on the ground
    const home = o.s > r.len, q = r.at(home ? 2 * r.len - o.s : o.s);
    o.x = q.x; o.y = q.y; o.h = home ? q.h + Math.PI : q.h; o.out = !home; o.disp = Math.hypot(q.x, q.y);
    return o;
  }
  function roverStart(p) {
    const one = r => roverPut({ s: 0, x: 0, y: 0, h: 0, v: p.rv / 100, stop: p.rv > 0 ? null : 'still', out: true, disp: 0, t: 0 }, r);
    return { t: 0, a: one(roadA(p)), b: one(roadB()) };
  }
  function roverStep(R, p, dt) {
    /* a rover reaches 4 cm/s within a wheel's breadth, so its speed is steady from the start; each step ends exactly at
       the rock, at the steep place or at sunset, whichever comes first */
    const v = p.rv / 100, T = p.sun * 3600, h = lim(T - R.t, 0, dt);
    for (const k of ['a', 'b']) {
      const o = R[k], r = k === 'a' ? roadA(p) : roadB();
      if (o.stop === 'still' && v > 0) o.stop = null;
      if (o.stop) continue;
      if (!(v > 0)) { o.v = 0; o.stop = 'still'; o.t = R.t; continue; }
      const goal = p.trip === 'back' ? 2 * r.len : r.len, end = Math.min(goal, r.steep), need = (end - o.s) / v;
      o.v = v;
      if (need <= h) { o.s = end; o.stop = r.steep < goal ? 'slope' : 'park'; o.t = R.t + need; }
      else { o.s += v * h; o.t = R.t + h; if (R.t + h >= T) o.stop = 'sunset'; }
      if (o.stop) o.v = 0;
      roverPut(o, r);
    }
    R.t += h;
    return R;
  }
  function roverEnd(p) {
    const R = roverStep(roverStart(p), p, p.sun * 3600), f = o => ({ s: o.s, disp: o.disp, stop: o.stop, t: o.t });
    return { a: f(R.a), b: f(R.b) };
  }

  /* ============================================================
     LIFT — 326 m of cliff, at most 5 m/s, speed changed by at most 1 m/s each second (estimate)
     ============================================================ */
  const LIFT = { top: 326, vmax: 5, amax: 1, leg: 30 };
  /* the greatest speed from which the lift can still stop smoothly in d metres (slowing 0.9 m/s each second, easing in the last metre) */
  function glide(d) {
    const a = 0.9, k = 0.9, m = Math.abs(d), v = m <= a / (k * k) ? k * m : Math.sqrt(2 * a * (m - a / (2 * k * k)));
    return Math.min(LIFT.vmax, v) * (d < 0 ? -1 : 1);
  }
  const legV = p => [p.v1, p.v2, p.v3].map(v => lim(v, -LIFT.vmax, LIFT.vmax));
  function legWant(V, t) {
    /* the programme's order at time t. A change of speed is spread evenly about the join of two legs (half before it,
       half after), so that it moves no metres: only the start from rest does */
    if (t >= 3 * LIFT.leg) return 0;
    const k = Math.floor(t / LIFT.leg);
    return k < 2 && LIFT.leg * (k + 1) - t <= Math.abs(V[k + 1] - V[k]) / (2 * LIFT.amax) ? V[k + 1] : V[k];
  }
  const liftStart = () => ({ t: 0, z: 0, v: 0, a: 0, stop: null, bump: 0, want: 0, lag: 0 });
  function liftStep(L, p, dt) {
    const n = Math.max(1, Math.ceil(dt / 0.01 - 1e-9)), h = dt / n, hand = p.mode === 'hand', V = legV(p), T = LIFT.top;
    for (let i = 0; i < n; i++) {
      const ask = hand ? glide(lim(p.hand, 0, T) - L.z) : legWant(V, L.t + h / 2);
      const w = lim(ask, -glide(L.z), glide(T - L.z)), v0 = L.v;         // the stations: it brakes in time for both
      L.v = v0 + lim(w - v0, -LIFT.amax * h, LIFT.amax * h);
      L.z += (v0 + L.v) / 2 * h; L.a = (L.v - v0) / h; L.t += h; L.want = ask; L.stop = null;
      if (L.z < 0.02 && ask <= 0) { L.bump = Math.max(L.bump, L.v < -0.1 ? -L.v : 0); L.z = 0; L.v = 0; L.a = 0; L.stop = 'pit'; }
      else if (L.z > T - 0.02 && ask >= 0) { L.bump = Math.max(L.bump, L.v > 0.1 ? L.v : 0); L.z = T; L.v = 0; L.a = 0; L.stop = 'top'; }
      else if (!hand && L.t >= 3 * LIFT.leg && Math.abs(L.v) < 1e-9) { L.v = 0; L.stop = 'end'; }
    }
    L.lag = hand ? lim(p.hand, 0, T) - L.z : 0;                 // metres between the hand and the lift
    return L;
  }
  function legEnd(p, k) {                                       // the ideal height at the end of leg k (1, 2, 3): speeds changed in no time
    let z = 0; const V = legV(p);
    for (let i = 0; i < k; i++) z = lim(z + V[i] * LIFT.leg, 0, LIFT.top);
    return z;
  }
  const liftRun = p => kept('lift', legV(p).join(), () => {     // the whole programme: true heights at 30, 60, 90 s, true slopes, where it rests
    const q = { mode: 'prog', v1: p.v1, v2: p.v2, v3: p.v3 }, L = liftStart(), ends = [], H = [[0, 0, 0]];
    for (let i = 1; i <= 1100; i++) {
      liftStep(L, q, 0.1);
      H.push([i / 10, L.z, L.v]);
      if (i % 300 === 0 && i <= 900) ends.push(L.z);
    }
    return { ends, top: Math.max(...H.map(q => q[1])), slopes: [0, 1, 2].map(k => legMark(H, k).v), rest: L.z };
  });
  /* leg k's slope, measured on the line itself: from 9 s to 21 s of the leg. Only if a station holds the lift inside that window,
     the part before it is held; or, if there is no such part, the level line. H: [t, z, v], … */
  function legMark(H, k) {
    const L = H.filter(q => q[0] >= 30 * k + 0.9 && q[0] <= 30 * k + 29.6); if (L.length < 9) return null;
    const at = t => { let i = 1; while (i < L.length - 1 && L[i][0] < t) i++; const c = L[i - 1], q = L[i], u = lim((t - c[0]) / Math.max(1e-6, q[0] - c[0]), 0, 1); return [t, c[1] + (q[1] - c[1]) * u]; };
    const still = q => Math.abs(q[2]) < 0.02, held = q => still(q) && (q[1] > LIFT.top - 0.05 || q[1] < 0.05), W = L.filter(q => q[0] >= 30 * k + 9 && q[0] <= 30 * k + 21); let t0 = 30 * k + 9, t1 = 30 * k + 21, stop = '';
    const m = L.reduce((a, q) => Math.abs(q[2]) > Math.abs(a) ? q[2] : a, 0), e = W[W.length - 1], slowed = e && Math.abs(m) > 0.1 && Math.abs(e[2] - m) > 0.12 && (e[1] < 13 || e[1] > LIFT.top - 13);      // or slows for a station it is coming to
    if (W.some(held) || slowed) {
      stop = e[1] > 13 ? 'top' : 'pit'; const M = L.filter(q => !held(q) && Math.abs(q[2] - m) < 0.05), n = M.length ? Math.floor(M[M.length - 1][0] - M[0][0]) : 0;
      if (Math.abs(m) > 0.1 && n >= 1 && M[0][0] < 30 * k + 9) { t0 = M[0][0]; t1 = t0 + Math.min(12, n); } else if (W.some(held)) { const f = L.find(held); t0 = Math.max(t0, f[0]); t1 = Math.max(t1, t0 + 4); } else stop = '';
    }
    { /* only the straight part: where the speed is within 0.1 m/s of the middle one */ const w = L.filter(q => q[0] >= t0 && q[0] <= t1), c = w.length ? w[w.length >> 1][2] : 0; if (w.length > 4 && w.some(q => Math.abs(q[2] - c) > 0.1)) { let best = [t0, t1, 0]; for (let i = 0; i < w.length; i++) { let j = i; while (j + 1 < w.length && Math.abs(w[j + 1][2] - w[i][2]) < 0.05) j++; if (w[j][0] - w[i][0] > best[2]) best = [w[i][0], w[j][0], w[j][0] - w[i][0]]; i = Math.max(i, j); } if (best[2] >= 1) { t0 = best[0]; t1 = best[0] + Math.floor(best[2]); } } }
    const a = at(t0), b = at(t1), v = (b[1] - a[1]) / (t1 - t0); return { t0, t1, z0: a[1], z1: b[1], v: Math.abs(v) < 0.02 ? 0 : v, held: Math.abs(v) < 0.02, stop };
  }
  const legTrue = (p, k) => liftRun(p).ends[k - 1];
  /* the slope of the line on each leg, m/s with its sign: read on the steady part, 5 to 25 s into the leg. It is 0 where the pit or the top holds the lift */
  const slopes = p => liftRun(p).slopes.slice();

  /* ============================================================
     AREA — the same lift, driven by a velocity line with four corners at 0, 20, 40 and 60 s
     ============================================================ */
  const corners = p => [p.c0, p.c1, p.c2, p.c3];
  function areaV(p, t) {
    const c = corners(p), u = lim(t, 0, 60) / 20, k = Math.min(2, Math.floor(u));
    return c[k] + (c[k + 1] - c[k]) * (u - k);
  }
  function areaZ(p, t) {                                        // the area between line and axis so far, metres; below the axis it counts as taken away
    const T = lim(t, 0, 60); let z = 0;
    for (let k = 0; k < 3 && T > 20 * k; k++) { const b = Math.min(T, 20 * (k + 1)); z += (areaV(p, 20 * k) + areaV(p, b)) / 2 * (b - 20 * k); }
    return z;
  }
  const areaStart = p => ({ t: 0, z: 0, v: Math.max(0, p.c0), line: p.c0, a: (p.c1 - p.c0) / 20, stop: p.c0 < 0 ? 'pit' : null, bump: Math.max(0, -p.c0), lost: 0, max: 0 });
  function areaStep(L, p, dt) {
    /* the line sets the lift's velocity at every moment. Each step is cut at the corners and where the line crosses zero,
       so every piece is one arc of a parabola and the step is exact. In the pit the buffer holds the lift until the line is above zero again */
    const c = corners(p), end = Math.min(60, L.t + dt), cut = [end];
    for (let k = 0; k < 3; k++) {
      cut.push(20 * k); if (c[k] * c[k + 1] < 0) cut.push(20 * k + 20 * c[k] / (c[k] - c[k + 1]));
    }
    cut.sort((a, b) => a - b);
    for (const t1 of cut) {
      if (t1 <= L.t || t1 > end) continue;
      const t0 = L.t, v0 = areaV(p, t0), v1 = areaV(p, t1), z = L.z + (v0 + v1) / 2 * (t1 - t0);
      if (z < 1e-9) {                                           // it is in the pit by the end of this piece: how fast did it meet the buffer?
        if (L.z > 1e-9) { const g = (v1 - v0) / (t1 - t0), sq = Math.sqrt(Math.max(0, v0 * v0 - 2 * g * L.z)); if (sq > 0.01) L.bump = Math.max(L.bump, sq); }
        L.lost += Math.max(0, -z); L.z = 0;
      } else L.z = lim(z, 0, LIFT.top);
      if (L.z > L.max) L.max = L.z;
      L.t = t1;
    }
    const k = Math.min(2, Math.floor(L.t / 20)), held = L.z <= 1e-9 && areaV(p, L.t) < 0;
    L.line = areaV(p, L.t); L.v = held ? 0 : L.line; L.a = held ? 0 : (c[k + 1] - c[k]) / 20;
    L.stop = L.t >= 60 ? 'end' : held ? 'pit' : null;
    return L;
  }
  function areaEnd(p) {
    const L = areaStep(areaStart(p), p, 60), off = L.z - p.deck;
    return { z: L.z, v: L.v, max: L.max, bump: L.bump, lost: L.lost, off, over: L.max > p.deck + 1, moving: Math.abs(L.v) > 0.05, ok: Math.abs(off) <= 1 && Math.abs(L.v) <= 0.05 };
  }
  function blocks(p) {
    /* the sheet of glass is ruled into cells 10 s wide and 1 m/s tall, worth 10 m each. share = the part of a cell that lies between
       the line and the axis (1 = a whole block; less where the slanting line cuts it). v0 is the cell's edge nearer the axis. */
    const B = [], above = (a, b, j) => {                        // mean over the column of how far a straight line a→b stands above j, at most 1
      const F = x => { const u = lim(x - j, 0, 1); return u * u / 2 + Math.max(0, x - j - 1); };
      return Math.abs(b - a) < 1e-9 ? lim(a - j, 0, 1) : (F(b) - F(a)) / (b - a);
    };
    for (let i = 0; i < 6; i++) {
      const a = areaV(p, 10 * i), b = areaV(p, 10 * i + 10);
      for (const sign of [1, -1]) for (let j = 0; j < 5; j++) {
        const share = above(sign * a, sign * b, j);
        if (share > 1e-9) B.push({ t0: 10 * i, v0: sign * j, sign, share });
      }
    }
    return B;
  }

  /* ============================================================
     FRAMES — one ball, seen from the seat and from the platform. No air is counted inside the train
     ============================================================ */
  const POP = {                                                 // heights in m above the popper's mouth, which is level with the cup's rim
    g: 9.8, ceil: 1.2, table: -0.2, floor: -0.95,               // estimates
    tableHalf: 0.6, cup: 0.045,                                 // m: half the table's length, the cup's radius (estimates)
    car: 25.0, wall: 12.0,                                      // carriage length (JR, N700S middle car); popper to the inside of each end wall (estimate)
    train: 83.3
  };
  const popUp = p => p.pop != null ? p.pop : p.up;                 // 'pop' if the lab names it so (the pass also has an 'up')
  function popStart(p) {
    return { t: 0, x: 0, z: 0, X: 0, Xt: 0, vx: p.vt + p.along, vz: popUp(p), vt: p.vt, out: null, done: false, top: 0, tl: null, Xl: null, xl: null };
  }
  function popStep(B, p, dt) {
    const n = Math.max(1, Math.ceil(dt / 0.002 - 1e-9)), h = dt / n;
    for (let i = 0; i < n; i++) {
      let run = h, v1 = B.vt + p.drv * h;                       // the train: its speed never goes below zero
      if (v1 < 0) { run = p.drv < 0 ? B.vt / -p.drv : 0; v1 = 0; }
      B.Xt += (B.vt + v1) / 2 * run; B.vt = v1; B.t += h;
      if (B.done) { B.X = B.Xt + B.x; B.vx = B.vt; continue; }   // the ball now rides along
      const z0 = B.z, x0 = B.x;
      B.X += B.vx * h; B.z += B.vz * h - POP.g * h * h / 2; B.vz -= POP.g * h;
      B.x = B.X - B.Xt; if (B.z > B.top) B.top = B.z;
      if (B.z >= POP.ceil && B.vz > 0) { B.z = POP.ceil; B.top = POP.ceil; B.vz *= -0.5; B.out = B.out || 'ceiling'; }
      if (Math.abs(B.x) >= POP.wall) { B.x = POP.wall * Math.sign(B.x); B.X = B.Xt + B.x; B.vx = B.vt - 0.4 * (B.vx - B.vt); B.out = B.out || 'wall'; }
      const over = y => z0 > y && B.z <= y, land = (y, what) => {
        const f = (z0 - y) / (z0 - B.z);
        B.x = x0 + (B.x - x0) * f; B.z = y; B.X = B.Xt + B.x; B.vf = B.vx; B.vx = B.vt; B.vz = 0; B.out = B.out || what; B.done = true;
        B.tl = B.t - h * (1 - f); B.xl = B.x; B.Xl = B.X - B.vt * h * (1 - f);
      };
      const side = B.x < 0 ? 'behind' : 'front';
      if (over(0) && Math.abs(B.x) <= POP.cup) land(0, 'cup');
      else if (over(POP.table) && Math.abs(B.x) <= POP.tableHalf) land(POP.table, side);
      else if (over(POP.floor)) land(POP.floor, side);
    }
    return B;
  }
  function popEnd(p) {
    const B = popStart(p); for (let i = 0; i < 400 && !B.done; i++) popStep(B, p, 0.01);
    return { out: B.out, t: B.tl, x: B.xl, X: B.Xl, top: B.top };
  }

  /* ============================================================
     PASS — 500 m of road up, 500 m down. Each leg is driven at one steady speed and the change is taken as instant,
     so that times and average are exactly distance ÷ speed
     ============================================================ */
  const PASS = { leg: 500, all: 1000 };
  const per = (d, v) => v > 0 ? d / v : Infinity;
  const legs = p => ({ up: per(PASS.leg, p.up), rest: p.rest, down: per(PASS.leg, p.down) });
  const passTime = p => { const l = legs(p); return l.up + l.rest + l.down; };
  const passAvg = p => PASS.all / passTime(p);                     // 0 when it never arrives
  const passStart = p => ({ t: 0, you: { s: 0, v: p.up, leg: 'up', t1: null }, ghost: { s: 0, v: p.ghost, t1: null }, wait: 0 });
  function passStep(S, p, dt) {
    let left = dt; const y = S.you, g = S.ghost;
    for (let i = 0; i < 4 && left > 0 && y.leg !== 'done'; i++) {
      if (y.leg === 'rest') {
        const u = Math.min(left, Math.max(0, p.rest - S.wait)); S.wait += u; left -= u; y.v = 0;
        if (S.wait >= p.rest - 1e-9) y.leg = 'down';
      } else {
        const end = y.leg === 'up' ? PASS.leg : PASS.all, v = y.leg === 'up' ? p.up : p.down, need = per(end - y.s, v);
        y.v = v;
        if (need > left) { y.s += v * left; left = 0; }
        else { y.s = end; left -= need; if (y.leg === 'up') y.leg = 'rest'; else { y.leg = 'done'; y.v = 0; y.t1 = S.t + dt - left; } }
      }
    }
    if (g.t1 == null) {
      const need = per(PASS.all - g.s, p.ghost); g.v = p.ghost;
      if (need > dt) g.s += p.ghost * dt; else { g.s = PASS.all; g.t1 = S.t + need; g.v = 0; }
    }
    S.t += dt;
    return S;
  }
  /* how fast the way down must be driven for the whole pass to average `avg` m/s; Infinity when the time is already used up */
  function downFor(p, avg) { const left = PASS.all / avg - per(PASS.leg, p.up) - p.rest; return left > 1e-9 ? PASS.leg / left : Infinity; }

  /* ============================================================
     DROP — 132 m down the shaft of the Zero Gravity Research Facility (NASA Glenn)
     ============================================================ */
  const DROP = {
    H: 132, g: { earth: 9.8, mars: 3.7, moon: 1.6 },
    top: { bowling: 78, tennis: 22, shuttle: 6.8 }              // m/s in full air; shuttlecock Peastrel et al. 1980; the two balls are estimates
  };
  const airOf = p => p.place === 'earth' ? lim(p.air, 0, 100) / 100 : 0;
  const dropAcc = (p, obj, v) => DROP.g[p.place] * (1 - airOf(p) * v * v / (DROP.top[obj] * DROP.top[obj]));
  const topSpeed = (p, obj) => airOf(p) > 0 ? DROP.top[obj] / Math.sqrt(airOf(p)) : Infinity;
  function dropStart(p) {
    const one = obj => ({ y: 0, v: 0, a: dropAcc(p, obj, 0), land: false, tl: null, vl: null, sec: [0], t: 0 });
    return { t: 0, l: one(p.objL), r: one(p.objR), gate: { l: null, r: null, at: p.gate } };
  }
  function dropStep(D, p, dt) {
    if (D.gate.at !== p.gate) D.gate = { l: null, r: null, at: p.gate };      // a gate that is moved starts afresh
    const end = D.t + dt;
    for (const k of ['l', 'r']) {
      const o = D[k], obj = k === 'l' ? p.objL : p.objR;
      while (!o.land && o.t < end - 1e-9) {
        const h = Math.min(0.005, end - o.t, o.sec.length - o.t);
        const a0 = dropAcc(p, obj, o.v), vm = o.v + a0 * h / 2, v1 = o.v + dropAcc(p, obj, vm) * h, y1 = o.y + (o.v + 4 * vm + v1) / 6 * h;
        const when = y => (y - o.y) / (y1 - o.y);
        if (o.y < p.gate && y1 >= p.gate) D.gate[k] = o.v + (v1 - o.v) * when(p.gate);
        if (y1 >= DROP.H) { const f = when(DROP.H); o.vl = o.v + (v1 - o.v) * f; o.tl = o.t + h * f; o.y = DROP.H; o.v = 0; o.a = 0; o.land = true; break; }
        o.y = y1; o.v = v1; o.t += h; o.a = dropAcc(p, obj, v1);
        if (o.sec.length - o.t < 1e-9) { o.t = o.sec.length; o.sec.push(v1); }
      }
    }
    D.t = end;
    return D;
  }
  const dropEnd = p => kept('drop', [p.air, p.place, p.objL, p.objR, p.gate].join(), () => {
    const D = dropStart(p); while (!(D.l.land && D.r.land) && D.t < 60) dropStep(D, p, 0.25);
    const f = o => ({ tl: o.tl, vl: o.vl, sec: o.sec.slice() });
    return { l: f(D.l), r: f(D.r), gate: { l: D.gate.l, r: D.gate.r } };
  });
  /* the speed gained in the n-th second (n = 1, 2, …), m/s; null once it has landed before that second is over */
  function gained(p, who, n) { const s = dropEnd(p)[who === 'l' ? 'l' : 'r'].sec; return n >= 1 && n < s.length ? s[n] - s[n - 1] : null; }
  const speedAt = (p, who, y) => dropEnd(Object.assign({}, p, { gate: y })).gate[who === 'l' ? 'l' : 'r'];

  /* ============================================================
     BRAKE — reaction, then a steady loss of speed. 0.67 s and 6.55 m/s² reproduce the UK Highway Code's table (rule 126)
     ============================================================ */
  const BRAKE = {
    a: { dry: 6.55, wet: 6.55 / 2, ice: 6.55 / 10 },            // m/s lost each second: wet road twice the distance, ice ten times
    light: { low: 30, high: 107 }, mphA: 20, react: 0.67         // m (California Vehicle Code 24407: 100 ft and 350 ft)
  };
  function stopping(mph, react, on) {
    const v = mph * MPH, think = v * react, brake = v * v / (2 * BRAKE.a[on]);
    return { think, brake, total: think + brake };
  }
  /* x = 0 is where the driver first can see the tree: the tree has just come into the headlights, or was in them all along. So the
     tree stands at x = min(tree, light range) and both cars start at x = −max(0, tree − light range), still in the dark. */
  const lightOf = p => BRAKE.light[p.lights], sight = p => Math.min(p.tree, BRAKE.light[p.lights]);
  function brakeStart(p) {
    const d = sight(p), one = mph => ({ x: d - p.tree, v: mph * MPH, a: 0, phase: d < p.tree ? 'cruise' : 'react', x0: 0, x1: mph * MPH * p.react, hitV: null, t1: null });
    return { t: 0, tree: d, start: d - p.tree, a: one(BRAKE.mphA), b: one(p.mph) };
  }
  function brakeStep(C, p, dt) {
    const acc = BRAKE.a[p.road];
    for (const k of ['a', 'b']) {
      const o = C[k]; let left = dt;
      for (let i = 0; i < 4 && left > 1e-12 && o.phase !== 'stop' && o.phase !== 'hit'; i++) {
        if (o.phase === 'brake') {
          const ts = o.v / acc, gap = C.tree - o.x, reach = o.v * o.v / (2 * acc);
          const need = reach > gap ? (o.v - Math.sqrt(Math.max(0, o.v * o.v - 2 * acc * gap))) / acc : ts, h = Math.min(left, need);
          o.x += o.v * h - acc * h * h / 2; o.v = Math.max(0, o.v - acc * h); o.a = -acc; left -= h;
          if (need <= h) {
            o.t1 = C.t + dt - left; o.a = 0;
            if (reach > gap) { o.phase = 'hit'; o.hitV = o.v; o.x = C.tree; } else o.phase = 'stop';
            o.v = 0;
          }
        } else {
          const to = o.phase === 'cruise' ? Math.min(o.x0, C.tree) : Math.min(o.x1, C.tree), need = (to - o.x) / o.v, h = Math.min(left, need);
          o.x += o.v * h; left -= h; o.a = 0;
          if (need <= h) {
            o.x = to;
            if (to >= C.tree && (o.phase === 'cruise' || o.x1 >= C.tree)) { o.hitV = o.v; o.v = 0; o.phase = 'hit'; o.t1 = C.t + dt - left; }
            else o.phase = o.phase === 'cruise' ? 'react' : 'brake';
          }
        }
      }
    }
    C.t += dt;
    return C;
  }
  function brakePress(C, p) {                                   // the student calls "brake" before the lights find the tree: the reaction starts here
    for (const k of ['a', 'b']) { const o = C[k]; if (o.phase === 'cruise') { o.phase = 'react'; o.x0 = o.x; o.x1 = o.x + o.v * p.react; } }
    return C;
  }
  function brakeEnd(p) {
    const C = brakeStep(brakeStart(p), p, 1000), f = o => ({ x: o.x, phase: o.phase, hitV: o.hitV, x1: o.x1, t1: o.t1 });
    return { tree: C.tree, a: f(C.a), b: f(C.b) };
  }
  function fastest(p) {                                         // mph: the greatest speed that stops inside the lights
    const a = BRAKE.a[p.road], r = p.react;
    return a * (Math.sqrt(r * r + 2 * BRAKE.light[p.lights] / a) - r) / MPH;
  }
  /* the numbers of the prediction's options: car A's braking distance (same), stretched as the speed is (double), stretched as the
     speed is, twice over (four), and the metres of B's reaction, which are no part of braking */
  function brakeOptions(p) {
    const k = p.mph / BRAKE.mphA, a = stopping(BRAKE.mphA, p.react, p.road).brake;
    return { times: k, same: a, double: a * k, four: a * k * k, react: stopping(p.mph, p.react, p.road).think };
  }

  /* ============================================================
     ANSWER — the right option of each prediction, worked out from the settings. ANSWER(p, 'rover') gives one id;
     with no name and no p.setup it gives all seven
     ============================================================ */
  const whoStops = e => (e.a.phase === 'stop' ? e.b.phase === 'stop' ? 'both' : 'A' : e.b.phase === 'stop' ? 'B' : 'none');
  const asksRatio = p => p.lights === 'high' && brakeEnd(p).b.phase === 'stop';
  const brakeKey = p => [p.mph, p.road, p.lights, p.tree, p.react].join();
  const ANS = {
    rover(p) {                                                  // the same = within 1 m; zero = both within 1 m of the lander
      const e = roverEnd(p), a = e.a.disp, b = e.b.disp;
      return a < 1 && b < 1 ? 'zero' : Math.abs(a - b) <= 1 ? 'same' : a > b ? 'A' : 'B';
    },
    ribbon(p) {                                                 // the slopes the lift really makes; equal = within 0.2 m/s
      const s = slopes(p).map(Math.abs), m = Math.max(...s), top = s.filter(v => m - v <= 0.2);
      return top.length > 1 ? 'tie' : 'l' + (s.indexOf(m) + 1);
    },
    frames(p) { const o = popEnd(p).out; return o === 'ceiling' || o === 'wall' ? 'hits' : o; },
    pass(p) {                                                   // together = finish times within 1 %; a van that never arrives has lost
      const y = passTime(p), g = per(PASS.all, p.ghost);
      return y === Infinity && g === Infinity ? 'tie' : y < Infinity && Math.abs(y - g) <= 0.01 * Math.min(y, g) ? 'tie' : y < g ? 'you' : 'ghost';
    },
    area(p) {                                                   // what the lift does from 40 to 60 s, the pit included; less than 0.1 m is standing still
      const L = areaStep(areaStart(p), p, 40); let tu = 0, td = 0;                                       // seconds of rising and of sinking; the rest it stands still
      for (let i = 0; i < 200; i++) { const z = L.z; areaStep(L, p, 0.1); if (L.z - z > 1e-3) tu += 0.1; else if (z - L.z > 1e-3) td += 0.1; }
      const rest = 20 - tu - td; return [tu, td, rest].filter(t => t > 0.45).length > 1 ? 'turn' : tu > 10 ? 'up' : td > 10 ? 'down' : 'still';
    },
    drop(p, who) {                                              // 4th second against the 1st: same = within 3 %, almost nothing = under 5 %
      const r = gained(p, who || 'r', 4) / gained(p, who || 'r', 1);
      return r > 1.03 ? 'more' : r >= 0.97 ? 'same' : r >= 0.05 ? 'less' : 'none';
    },
    brake(p) {                                                  // who stops before the tree: both | A | B | none. With high beams and room to spare the question
      if (!asksRatio(p)) return whoStops(brakeEnd(p));          // is B's braking distance, worked out, against the options; within 5 %
      const o = brakeOptions(p), b = stopping(p.mph, p.react, p.road).brake;
      return ['same', 'double', 'four'].find(k => Math.abs(b / o[k] - 1) < 0.05) || 'four';
    }
  };
  function ANSWER(p, which) {
    const w = which || p.setup;
    if (w) return ANS[w](p);
    const all = {}; for (const k of Object.keys(ANS)) all[k] = ANS[k](p);
    return all;
  }

  /* ============================================================
     THE RUN — one step function for the seven places
     ============================================================ */
  const kit = () => window.KITMS, A3 = () => window.A3_8A;
  const RATE = { rover: 250, ribbon: 5, frames: 0.1, pass: 8, area: 3, drop: 0.5, brake: 0.4 };       // seconds of the scene in one second of yours
  const P0 = Object.assign({ setup: 'rover' }, PEGS, { rv: 4.2, sun: 2, trip: 'one', peel: 0,
    mode: 'prog', v1: 4, v2: 1.5, v3: -5, hand: 0,
    vt: 8, pop: 4, along: 0, drv: 0, stand: 'platform',
    up: 5, rest: 0, down: 15, ghost: 10,
    c0: 0, c1: 4, c2: 4, c3: 0, deck: 120,
    air: 100, place: 'earth', objL: 'bowling', objR: 'shuttle', gate: 60,
    mph: 40, react: 0.67, road: 'dry', lights: 'low', tree: 80 });
  const preset = o => Object.assign({}, P0, { pre: 1 }, o);
  const HOME = { rover: [-1.5, 0.60], ribbon: [-1.57, 0.05], frames: [-1.60, 0.055], pass: [-1.57, 0.31], area: [-1.57, 0.05], drop: [-1.57, 0.03], brake: [-2.32, 0.27] };
  function setup(S) {
    const p = S.p;
    if (!S.cam || S.camFor !== p.setup) { const H = HOME[p.setup]; S.cam = Camera({ theta: H[0], phi: H[1], dist: 1, target: [0, 0, 0], fov: 0.62 }); S.camFor = p.setup; S.cam.minDist = { ribbon: 1, area: 1, frames: 2 }[p.setup] || 12; S.cam.maxDist = { ribbon: 22, area: 26, frames: 90 }[p.setup] || 700; S.zoom = null; }
    S.ta = 0; S.over = false; S.overAt = null; S.hist = []; S.gh = []; S.gh2 = [];
    if (p.setup === 'rover') { p.peel = 0; S.peel = 0; S.R = roverStart(p); S.hist = [[0, 0, 0, 0, 0]]; S.gh = [Object.assign({}, S.R.a)]; S.gh2 = [Object.assign({}, S.R.b)]; }
    if (p.setup === 'ribbon') { S.L = liftStart(p); S.hist = [[0, 0, 0]]; S.fast = 0; S.asked = 0; }
    if (p.setup === 'frames') { S.B = popStart(p); S.pre = 0.16; }
    if (p.setup === 'pass') { S.V = passStart(p); S.hist = [[0, 0, 0]]; }
    if (p.setup === 'area') { S.L = areaStart(p); S.hist = [[0, 0, areaV(p, 0)]]; S.fly = []; S.sent = 0; }
    if (p.setup === 'drop') { S.D = dropStart(p); S.hist = [[0, 0, 0, 0, 0]]; }
    if (p.setup === 'brake') { S.tap = S.seen === brakeKey(p) && p.tree > lightOf(p); S.C = brakeStart(p); S.hist = [[0, S.C.a.v, S.C.b.v, 0, 0]]; }
  }
  function step(S, dt) {
    const p = S.p, k = RATE[p.setup]; S.ta += dt; if (S.over && S.overAt == null) S.overAt = S.ta; let h = dt * k; const H = S.hist, last = H[H.length - 1];
    if (p.setup === 'rover') {
      S.peel += clamp(p.peel / 100 - S.peel, -dt * 0.9, dt * 0.9);
      if (S.over) return; const R = S.R; for (let i = 0; i < 4; i++) { roverStep(R, p, h / 4); if (R.t >= 600 * S.gh.length) { if (!R.a.stop) S.gh.push(Object.assign({}, R.a)); else S.gh.push(null); if (!R.b.stop) S.gh2.push(Object.assign({}, R.b)); else S.gh2.push(null); } }
      if (R.t - last[0] >= 40 || (R.a.stop && R.b.stop)) H.push([R.t, R.a.s, R.a.disp, R.b.s, R.b.disp, R.a.stop ? null : R.a.h, R.a.v]); S.over = !!(R.a.stop && R.b.stop) && (p.rv > 0 || S.ta > 3);
    } else if (p.setup === 'ribbon') {
      if (S.over) return; const E = S.L; if (E.t < 90) h = Math.min(h, 90 - E.t); liftStep(E, p, h); S.fast = Math.max(S.fast, Math.abs(E.v)); if (p.mode === 'hand') S.asked = Math.max(S.asked, Math.abs(E.lag));
      if (E.t - last[0] >= 0.15) H.push([E.t, E.z, E.v]); if (E.t >= 89.999 && (p.mode === 'hand' || Math.abs(E.v) < 0.02 || E.t > 98)) S.over = true;
    } else if (p.setup === 'frames') {
      if (S.over) return; if (S.pre > 0) { S.pre -= h; return; } const B = S.B; popStep(B, p, h); if (B.done) { B.Xt -= B.vt * (B.t - B.tl); B.t = B.tl; B.X = B.Xl; }      // the picture is held at the landing
      const n = Math.floor(B.t / 0.05 + 1e-6); while (S.gh.length <= n && !B.done) S.gh.push([B.x, B.z, B.X, B.vx, B.vz, B.vt, B.Xt]); if (B.done) { S.gh.push([B.xl, B.z, B.Xl, B.vx, B.vz, B.vt, B.Xt]); S.over = true; } H.push([B.t, B.x, B.X, B.z, B.vx, B.vt]);
    } else if (p.setup === 'pass') {
      const V = S.V; if (S.over) return; if (V.you.t1 != null || V.ghost.t1 != null) h *= 3; passStep(V, p, h); if (V.t - last[0] >= 0.5) H.push([V.t, V.you.s, V.ghost.s]); const never = passTime(p) === Infinity; S.over = V.ghost.t1 != null && (V.you.t1 != null || never && V.t > 60);
      if (V.t >= 10 * S.gh.length) { S.gh.push(V.you.s); S.gh2.push(V.ghost.s); }
    } else if (p.setup === 'area') {
      const E = S.L; S.fly.forEach(f => { f.u += dt / 1.7; }); S.fly = S.fly.filter(f => f.u < 1); if (S.over) return; const t0 = E.t; areaStep(E, p, h); if (E.t - last[0] >= 0.15 || E.t >= 60) H.push([E.t, E.z, areaV(p, E.t)]);
      /* one small cube of glass for every metre of area the bar has swept */
      let sw = S.sent; const v0 = areaV(p, t0), v1 = areaV(p, E.t); if (!(E.stop === 'pit' && v1 < 0)) sw += Math.abs(v0 + v1) / 2 * (E.t - t0); const n = Math.floor(sw) - Math.floor(S.sent); S.sent = sw; for (let i = 0; i < n; i++) S.fly.push({ u: 0, t: E.t, v: v1 * ((S.fly.length * 0.37 + i * 0.61 + 0.2) % 1), s: v1 < 0 ? -1 : 1, z: E.z, k: S.sent + i }); if (E.t >= 60) S.over = true;
    } else if (p.setup === 'drop') {
      const D = S.D; if (S.over) return; if (D.t > 6) h *= 2.4; dropStep(D, p, h); H.push([D.t, D.l.land ? null : D.l.v, D.r.land ? null : D.r.v, D.l.y, D.r.y]); thin(H); const n = Math.floor(D.t / 0.5 + 1e-6); while (S.gh.length <= n) S.gh.push([D.l.land ? null : D.l.y, D.r.land ? null : D.r.y]); S.over = D.l.land && D.r.land;
    } else {
      const C = S.C; if (S.over) return; if (C.t > 5) h *= 3; brakeStep(C, p, h); H.push([C.t, C.a.v, C.b.v, C.a.x, C.b.x]); thin(H); const n = Math.floor(C.t / 0.5 + 1e-6); while (S.gh.length <= n) S.gh.push([C.a.t1 != null ? null : C.a.x, C.b.t1 != null ? null : C.b.x]); S.over = C.a.t1 != null && C.b.t1 != null; if (S.over) S.seen = brakeKey(p);
    }
  }
  const thin = H => { if (H.length > 900) for (let i = H.length - 2; i > 0; i -= 2) H.splice(i, 1); };

  /* ---------------- words ---------------- */
  const f0 = v => (Math.abs(v) < 0.5 ? 0 : v).toFixed(0), f1 = v => (Math.abs(v) < 0.05 ? 0 : v).toFixed(1).replace('-', '−'), f2 = v => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2).replace('-', '−'), sg = v => (v > 0.05 ? '+' : '') + f1(v);
  const num = v => f1(v).replace(/\.0$/, ''), num2 = v => f2(v).replace(/\.?0+$/, '');
  const clock = s => s < 5400 ? f0(s / 60) + ' min' : Math.floor(s / 3600 + 1e-6) + ' h ' + String(Math.round(s % 3600 / 60)).padStart(2, '0') + ' min';
  const WAY = ['east', 'north-east', 'north', 'north-west', 'west', 'south-west', 'south', 'south-east'], way = h => WAY[((Math.round(h / (Math.PI / 4)) % 8) + 8) % 8];
  const OBJ = { bowling: 'bowling ball', tennis: 'tennis ball', shuttle: 'shuttlecock' }, WHERE = { earth: 'Earth', mars: 'Mars', moon: 'the Moon' };
  const CA = '#FF8F66', CB = '#7CC7FF', GO = '#4FE39A', AC = '#FFA53A', DS = '#C9A2FF', AMB = '#FFC24D', BLU = '#6FC6FF';

  /* ============================================================
     DRAWING — shared by the seven places
     ============================================================ */
  /* the point (a, b) of the plane o + a·u + b·v that lies under the finger */
  function onPlane(S, e, o, u, v, a, b) {
    const G = window.GL3, P = (a, b) => G.at(S, [0, 1, 2].map(i => o[i] + a * u[i] + b * v[i]));
    for (let k = 0; k < 8; k++) { const d = 0.01 * (S.cam.dist || 1), q = P(a, b), qa = P(a + d, b), qb = P(a, b + d), ax = (qa.x - q.x) / d, ay = (qa.y - q.y) / d, bx = (qb.x - q.x) / d, by = (qb.y - q.y) / d, D = ax * by - ay * bx; if (Math.abs(D) < 1e-9) break; const ex = e.x - q.x, ey = e.y - q.y; a += (ex * by - ey * bx) / D; b += (ey * ax - ex * ay) / D; }
    return [a, b];
  }
  const phone = g => g.w < 640, soft = t => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k); }, since = S => S.overAt == null ? 0 : S.ta - S.overAt;
  const BG = '#141A24';
  /* on a phone the small line has no room for it: a plate in the corner says how fast time runs */
  const plate = (g, k) => { if (!phone(g) || !k) return; const x = g.ctx, t = 'time ' + (k >= 1 ? '× ' + num(k) : '÷ ' + num(1 / k)); x.save(); x.font = '700 11px "IBM Plex Sans",sans-serif'; const w = x.measureText(t).width + 16, y = (kit().HDR || 58) + 4; x.fillStyle = 'rgba(9,13,23,.88)'; x.strokeStyle = 'rgba(150,170,210,.35)'; x.beginPath(); x.roundRect(g.w - w - 6, y, w, 21, 6); x.fill(); x.stroke(); x.fillStyle = '#E7EDFB'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, g.w - 6 - w / 2, y + 11); x.restore(); };
  const setPos = (o, x, y, z) => o.position.set(x, y, z);

  /* ---------------- 1 · two roads on Mars ---------------- metres; rovers drawn 5 times too big */
  const BIG = 5, TW = 0.98 * BIG;
  function drawRover(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), R = S.R, ra = roadA(p), rb = roadB();
    const sc = G.scene(S, 'rover', K => {
      A.dome(K, { r: 1500, low: '#D9AE86', high: '#86604C', glow: '#CFE2EE', sun: [-0.75, 0.6, 0.28] });
      const near = (x, y, s) => s > 0.6 && (Math.hypot(x, y) < 14 || Math.hypot(x - 100, y) < 13) ;
      const M = A.mars(K, { z: marsZ, box: [-130, -120, 240, 210], out: 520, m: 280, n: 250, rocks: 1500, clear: near });
      for (const [x, y, s, r] of [[-150, 330, 120, 0], [60, 400, 170, 1], [300, 340, 130, 2]]) K.blob(s, (a, b, c) => 0.8 + 0.35 * A.fbm(a * 2 + r, b * 2, c * 2, 4), 'matt', { at: [x, y, -s * 0.72], m: { color: '#A2694A', roughness: 1 }, cast: false });
      const l = A.lander(K, { at: [-4, 0, marsZ(-4, 0)] }); l.scale.setScalar(3.2);
      // the rock they are sent to: a dark, layered block with a flag
      K.blob(5.2, (x, y, z) => (1 + 0.28 * (A.fbm(x * 2 + 4, y * 2, z * 2, 4) - 0.5) * 2) * (1 - 0.32 * Math.abs(z)), 'matt', { at: [103, 6, marsZ(103, 6) + 1.4], m: { color: '#4E4A52', roughness: 0.9, flatShading: true } }); K.rod([103, 6, 4], [103, 6, 13], 0.16, 'aluminium'); K.box([0.1, 4.4, 2.6], 'paper', { at: [103, 3.8, 11.6], m: { color: '#F2F0E8' } });
      const cleat = A.pic(K, 'cleat', 128, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(74,40,26,.92)'; x.fillRect(0, 4, w, h - 8); for (let i = 0; i < 4; i++) { x.fillStyle = '#2C1710'; x.fillRect(i * 32 + 4, 6, 15, h - 12); x.fillStyle = '#D29A6C'; x.fillRect(i * 32 + 20, 6, 4, h - 12); } });
      const trk = n => [-1, 1].map(() => A.ribbon(K, n, 'matt', { m: { color: '#FFFFFF', map: cleat, transparent: true, alphaTest: 0.3, roughness: 1, side: K.T.DoubleSide }, cast: true }));
      const TA = trk(1200), TB = trk(700), plan = K.swarm(900, 0.55, 'glow', { seg: 8, m: { color: '#FFE2C4' }, cast: false, receive: false }); const planB = K.swarm(400, 0.5, 'glow', { seg: 8, m: { color: '#CFE8FF' }, cast: false, receive: false });
      const rA = A.rover(K, { name: 'A', stripe: '#C2412E' }), rB = A.rover(K, { name: 'B', stripe: '#2F6FB5' }); [rA, rB].forEach(q => q.scale.setScalar(BIG));
      const bake = A.bake(K, rA, { min: 0.12 }), gA = A.ghosts(K, 20, bake, '#FFC3A6', { alpha: 0.55 }), gB = A.ghosts(K, 20, bake, '#B9DEFF', { alpha: 0.55 });
      const vA = Array.from({ length: 18 }, () => K.arrow(GO, 0.42)), vB = Array.from({ length: 12 }, () => K.arrow(GO, 0.42)), vnA = K.arrow(GO, 0.7), vnB = K.arrow(GO, 0.7), dA = K.arrow(DS, 0.85), dB = K.arrow(DS, 0.6);
      const pegs = [0, 1, 2].map(() => { const q = K.group(); K.rod([0, 0, 0], [0, 0, 7], 0.22, 'aluminium', { in: q }); K.extrude([[0, 0], [4, 1.1], [0, 2.4]], 0.08, 'gloss', { in: q, at: [0, 0, 6.8], rot: [Math.PI / 2, 0, 0], m: { color: '#FFC53D', side: K.T.DoubleSide } }); return q; });
      const mt = [['A HAS DRIVEN', 0], ['B HAS DRIVEN', 28], ['A’S VELOCITY', 62], ['A’S DISPLACEMENT', 90]].map(([t, x]) => A.bigMeter(K, t, 185, { at: [x + 4, -66, marsZ(x + 4, -66) - 0.4] }));
      let key = '';
      return s => {
        const q = s.p, a = s.R.a, b = s.R.b, RA = roadA(q), RB = roadB(), pl = s.peel, k2 = [q.a1x, q.a1y, q.a2x, q.a2y, q.a3x, q.a3y].join();
        if (k2 !== key) { key = k2; let n = 0; for (let d = 2; d < RA.len && n < 900; d += 3.2) { const c = RA.at(d); plan.at(n++, c.x, c.y, M.z(c.x, c.y) + 0.6); } plan.done(n); n = 0; for (let d = 2; d < RB.len; d += 3.2) { const c = RB.at(d); planB.at(n++, c.x, c.y, M.z(c.x, c.y) + 0.6); } planB.done(n); [[q.a1x, q.a1y], [q.a2x, q.a2y], [q.a3x, q.a3y]].forEach((c, i) => setPos(pegs[i], c[0], c[1], M.z(c[0], c[1]))); }
        [[rA, a, vnA, RA, -7, 13], [rB, b, vnB, RB, -12, -21]].forEach(([r, o0, v, RD, px, py]) => { const k = q.trip === 'one' ? soft((o0.s - RD.len + 18) / 18) : 0, o = Object.assign({}, o0, { x: o0.x + px * k, y: o0.y + py * k }), z = M.z(o.x, o.y), dx = Math.cos(o.h) * 5, dy = Math.sin(o.h) * 5, up = Math.atan2(M.z(o.x + dx, o.y + dy) - M.z(o.x - dx, o.y - dy), 10); setPos(r, o.x, o.y, z); r.rotation.set(0, 0, 0); r.rotateZ(o.h); r.rotateY(-up); r.roll(o.s / BIG); v.set([o.x + Math.cos(o.h) * 8, o.y + Math.sin(o.h) * 8, z + 6.5], [o.x + Math.cos(o.h) * (8 + (o.stop ? 0 : 300 * o.v)), o.y + Math.sin(o.h) * (8 + (o.stop ? 0 : 300 * o.v)), z + 6.5]); });
        /* the tracks: pressed into the sand while they are made; then lifted and laid straight beside the arrow */
        const lay = (T, o, RD, side, h0) => { const len = Math.min(o.s, RD.len), n = Math.max(2, Math.min(T === TA ? 1200 : 700, Math.ceil(len / 0.45))), e = pl; T.forEach((t, w) => { t.material.emissive.set(T === TA ? CA : CB); t.material.emissiveIntensity = 0.75 * e; t.visible = len > 0.5; if (len <= 0.5) return; const sd = w ? 1 : -1; t.set(n, i => { const d = len * i / (n - 1), c = RD.at(d), nx = -Math.sin(c.h), ny = Math.cos(c.h), u = clamp(e * 1.9 - 0.9 * (1 - d / Math.max(1, len)), 0, 1), m = u * u * (3 - 2 * u), x = c.x + nx * sd * TW, y = c.y + ny * sd * TW, z = M.z(x, y) + 0.16, X = d, Y = side + sd * 2.6, Z = h0, hump = 10 * Math.sin(Math.PI * m); const wx = lerp(nx, 0, m), wy = lerp(ny, 1, m), wl = Math.hypot(wx, wy) || 1, W = 1.05 * (1 + 0.9 * m); return [lerp(x, X, m), lerp(y, Y, m), lerp(z, Z, m) + hump, wx / wl * W, wy / wl * W, 0, d / 4.2]; }); }); };
        lay(TA, a, RA, -9, 13); lay(TB, b, RB, -19, 13);
        const gho = (G2, V2, L2, rv, end) => { const at0 = o => end.stop && Math.hypot(o.x - rv.position.x, o.y - rv.position.y) < 16; let n = 0; L2.forEach((o, i) => { if (!o || i >= 18 || at0(o) || q.trip === 'one' && Math.hypot(o.x - 100, o.y) < 25) return; G2.put(n++, o.x, o.y, M.z(o.x, o.y), o.h, BIG * 0.98); }); G2.done(n); V2.forEach((v, i) => { const o = L2[i]; if (!o || o.stop || at0(o) || i === 0 && !(q.rv > 0) || q.trip === 'one' && Math.hypot(o.x - 100, o.y) < 25) { v.visible = false; return; } const z = M.z(o.x, o.y) + 11.5, l = 300 * o.v; v.set([o.x, o.y, z], [o.x + Math.cos(o.h) * l, o.y + Math.sin(o.h) * l, z]); }); };
        gho(gA, vA, s.gh, rA, a); gho(gB, vB, s.gh2, rB, b);
        const zz = 13; dA.set([0, 0, zz], [a.x, a.y, a.disp > 2 ? lerp(zz, M.z(a.x, a.y) + 13, 1) : zz]); dB.set([0, -1.5, zz - 1.5], [b.x, b.y - 1.5, M.z(b.x, b.y) + 11.5]); if (b.disp < 3) dB.visible = false; if (a.disp < 3) dA.visible = false;
        mt[0].show(f0(a.s), 'm', CA, 'odometer'); mt[1].show(f0(b.s), 'm', CB, 'odometer'); mt[2].show(num(a.v * 100), 'cm/s', GO, a.v > 0 ? 'heading ' + way(a.h) : 'stopped'); mt[3].show(f0(a.disp), 'm', DS, a.disp < 1 ? 'back where it began' : way(Math.atan2(a.y, a.x)) + ' of the lander');
      };
    }, { radius: 115, focus: [50, 5, 0], env: 0.42, key: 3.0, keyColour: '#FFE0BE', light: [-0.75, -0.35, 0.62], refit: true, frame: [[-16, -72, 0], [116, 74, 6]], view: { theta: HOME.rover[0], phi: HOME.rover[1] } });
    if (sc) { const w = S.peel, far = Math.max(116, ra.len + 6, 116), y1 = Math.max(70, p.a1y + 4, p.a2y + 4, p.a3y + 4), y0 = -72; sc.o.frame = [[-16, y0, 0], [lerp(116, S.R.a.s > 110 ? far : 116, Math.round(w * 12) / 12), y1, 6]]; }
    G.draw(g, S, sc, { bg: '#C99D78' });
    const pk = (o, len, px, py) => { const k = p.trip === 'one' ? soft((o.s - len + 18) / 18) : 0; return [o.x + px * k, o.y + py * k]; }, nar = phone(g), a = R.a, b = R.b, za = marsZ(a.x, a.y), qa = pk(a, ra.len, -7, 13), qb = pk(b, rb.len, -12, -21), LB = [];
    if (S.peel > 0.9) { LB.push({ at: [Math.min(a.s, ra.len) * 0.62, -9, 13], text: (a.s > ra.len + 1 ? 'A’s tracks: ' + f0(ra.len) + ' m, driven twice' : 'A’s tracks, pulled straight: ' + f0(Math.min(a.s, ra.len)) + ' m'), colour: CA, side: 'b' }, { at: [Math.min(b.s, rb.len) * 0.3, -19, 13], text: 'B’s: ' + f0(Math.min(b.s, rb.len)) + ' m', colour: CB, side: 'b' }); if (a.disp > 3) LB.push({ at: [a.x * 0.5, a.y * 0.5, 13], text: 'displacement ' + f0(a.disp) + ' m', colour: DS, side: 't' }); }
    else { if (a.disp > 12) LB.push({ at: [a.x * 0.55, a.y * 0.55, 13], text: 'A’s displacement ' + f0(a.disp) + ' m', colour: DS, side: 't' }); if (b.disp > 12 && Math.abs(a.disp - b.disp) > 2) LB.push({ at: [b.x * 0.55, b.y * 0.55 - 1.5, 11.5], text: 'B’s displacement ' + f0(b.disp) + ' m', colour: DS, side: 'b' }); if (!nar) LB.push({ at: [qa[0], qa[1], za + 9], text: 'rover A', colour: CA, side: 'r', r: 16 }, { at: [qb[0], qb[1], marsZ(b.x, b.y) + 9], text: 'rover B', colour: CB, side: 'b', r: 16 }); }
    if (!nar) LB.push({ at: [-4, 0, marsZ(-4, 0) + 9], text: 'lander', side: 'l' }, { at: [103, 6, 10], text: S.over && p.trip === 'one' && a.stop === 'park' && b.stop === 'park' ? 'the rock: both are parked at it' : 'the rock', side: 'r' }); if (!nar && !S.over && R.t < 900) LB.push({ at: [50, 0, -6], text: 'crater, 9 m deep', sub: 'walls too steep to drive', side: 'b' });
    G.labels(g, S, LB);
    if (S.peel < 0.02) [['a1', p.a1x, p.a1y], ['a2', p.a2x, p.a2y], ['a3', p.a3x, p.a3y]].forEach(([id, x, y]) => G.handle(g, S, [x, y, marsZ(x, y) + 7], id));
    if (S.over && a.s > 5) { const e = roadA(p).at(Math.min(a.s, ra.len) * 0.86), m = S.peel; G.handle(g, S, [lerp(e.x, Math.min(a.s, ra.len) * 0.86, m), lerp(e.y, -9, m), lerp(marsZ(e.x, e.y) + 1, 13, m)], 'peel', { r: 15 }); }
    const say = o => ({ park: p.trip === 'back' ? 'is home again' : 'has parked at the rock', sunset: 'was caught by sunset', slope: 'has stopped itself: the ground ahead is too steep', still: 'has not moved' })[o.stop];
    const head = !S.over ? (R.t < 1 ? 'Two rovers, one rock, two different roads' : 'After ' + clock(R.t) + ' A has driven ' + f0(a.s) + ' m and is ' + f0(a.disp) + ' m from the lander') : p.rv <= 0 ? 'Wheel speed 0: distance 0, displacement 0' : a.stop === b.stop && a.stop === 'park' ? (p.trip === 'back' ? 'A drove ' + f0(a.s) + ' m and B ' + f0(b.s) + ' m, and both ended where they began: displacement 0' : 'A drove ' + f0(a.s) + ' m, B ' + f0(b.s) + ' m. Both have a displacement of ' + f0(a.disp) + ' m, ' + way(Math.atan2(a.y, a.x))) : 'A ' + say(a) + '. B ' + say(b);
    K0.header(g, head, (S.over && S.peel < 0.02 && a.s > 5 ? 'now pull the gold ring on A’s tracks: peel them off the sand' : 'rovers drawn 5 times too big') + ' · ' + clock(R.t) + ' of driving · time runs 250 times faster · ghosts every 10 min');
  }

  /* ---------------- 2 and 5 · the lift on the cliff ---------------- 1 unit = 100 m */
  const CY = -0.40, SEC = 0.045, X1 = -0.24;                     // the plane of the graph; units of width for one second; where the pen writes
  function cliffScene(K, A) { const sk = K.sky({ elevation: 4, azimuth: 238, clouds: 0.35, haze: 0.6, r: 60 }); const C = A.cliff(K, {}), car = A.liftCar(K, { at: [0, CY, 0] }); return { sk, C, car }; }
  const CLIFF = { radius: 4.4, env: 0.46, key: 2.7, keyColour: '#FFBE86', focus: [-1.6, 0, 1.4], light: [-0.8, -0.7, 0.5] };
  const glowLine = (A, K, n, c, w) => { const b = A.ribbon(K, n, new K.T.MeshBasicMaterial({ color: c, side: K.T.DoubleSide, toneMapped: false }), { cast: false, flat: true }), h = A.ribbon(K, n, new K.T.MeshBasicMaterial({ color: c, side: K.T.DoubleSide, toneMapped: false, transparent: true, opacity: 0.22, depthWrite: false }), { cast: false, flat: true });
    /* pts(i) → [x, z]; the ribbon lies in the plane of the graph, square to its own direction */
    return { set: (k, pts, y) => { [[b, w, 0], [h, w * 3.4, 0.004]].forEach(([r, W, dy]) => { r.set(k, i => { const p = pts(i), a = pts(Math.max(0, i - 1)), c2 = pts(Math.min(k - 1, i + 1)), dx = c2[0] - a[0], dz = c2[1] - a[1], l = Math.hypot(dx, dz) || 1; return [p[0], y + dy, p[1], -dz / l * W, 0, dx / l * W]; }); }); } }; };
  function sheetOfLight(K, A, o) {                              // graph paper made of light: x0…x1, z0…z1, lines across at `rows`, names painted on the left
    const g = K.group(), T = K.T; K.mesh(new T.PlaneGeometry(o.x1 - o.x0, o.z1 - o.z0).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: '#07131F', transparent: true, opacity: o.dim == null ? 0.52 : o.dim, side: T.DoubleSide, depthWrite: false }), { in: g, at: [(o.x0 + o.x1) / 2, CY + 0.02, (o.z0 + o.z1) / 2], cast: false, receive: false, order: 1 });
    o.rows.forEach(r => { K.mesh(new T.PlaneGeometry(o.x1 - o.x0, r[2] || 0.006).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: r[3] || '#9CC4DE', transparent: true, opacity: r[3] ? 0.95 : 0.42, side: T.DoubleSide, depthWrite: false }), { in: g, at: [(o.x0 + o.x1) / 2, CY + 0.012, r[0]], cast: false, receive: false, order: 2 }); if (r[1] != null) A.words(K, 0.52 * (o.f || 1), 0.16 * (o.f || 1), r[1], { in: g, at: [o.x0 - 0.29 * (o.f || 1), CY, r[0]], rot: [Math.PI / 2, 0, 0], glow: true, px: 256, ink: r[3] || '#D6E8F4', size: 0.74 }); });
    const n = o.cols, c = K.swarm(n, new T.BoxGeometry(0.006, 0.002, o.z1 - o.z0), new T.MeshBasicMaterial({ color: '#9CC4DE', transparent: true, opacity: 0.42, depthWrite: false }), { in: g, cast: false, receive: false, order: 2 }); g.cols = c; if (o.title) A.words(K, Math.min(o.x1 - o.x0, (o.tw || 2.0) * (o.f || 1)), 0.19 * (o.f || 1), o.title, { in: g, at: [o.tx == null ? (o.x0 + o.x1) / 2 : o.tx, CY, o.z1 + 0.14 * (o.f || 1)], rot: [Math.PI / 2, 0, 0], glow: true, px: 1024, ink: '#EAF4FB', size: 0.7 }); return g;
  }
  function drawRibbon(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), E = S.L, W = 98 * SEC;
    const F = phone(g) ? 1.9 : 1, sc = G.scene(S, 'ribbon' + F, K => {
      const { C, car } = cliffScene(K, A), sh = sheetOfLight(K, A, { f: F, x0: X1 - W, x1: X1, z0: 0, z1: 3.26, rows: [[0, '0 m', 0.012], [0.5, '50'], [1, '100'], [1.5, '150'], [2, '200'], [2.5, '250'], [3, '300 m']], cols: 10, title: 'height above the pit, against time', tw: 2.6 });
      const ln = glowLine(A, K, 1200, '#FFD98A', 0.017), pen = K.sphere(0.045, 'glow', { m: { color: '#FFF4D6' }, cast: false }), hal = K.glow('#FFD98A', 0.42, { at: [0, 0, 0] }), v = K.arrow(GO, 0.026), arm = K.rod([X1, CY, 0], [-0.13, CY, 0], 0.009, 'steel'), ph = K.sphere(0.055, 'glow', { m: { color: '#FFC53D' }, cast: false });
      const over = w => { w.material.depthTest = false; w.renderOrder = 3; return w; }, tick = Array.from({ length: 10 }, (_, i) => over(A.words(K, 0.36 * F, 0.13 * F, i * 10 + ' s', { at: [0, CY, -0.10 * F], rot: [Math.PI / 2, 0, 0], glow: true, px: 128, ink: '#D6E8F4' }))), tri = [0, 1, 2].map(() => [glowLine(A, K, 3, GO, 0.007)]);
      const m1 = A.bigMeter(K, 'HEIGHT', 5.6, { at: [0.66, -1.05, -0.10] }), m2 = A.bigMeter(K, 'VELOCITY', 5.6, { at: [1.27, -1.05, -0.10] });
      return (s, gg) => {
        m1.visible = m2.visible = !phone(gg); const E = s.L, H = s.hist, z = E.z * 0.01, x = t => X1 - (E.t - t) * SEC; setPos(car, 0, CY, z - 0.12); let i0 = 0; while (i0 < H.length && x(H[i0][0]) < X1 - W) i0++; const n = Math.min(1200, H.length - i0 + 1), at = i => i + i0 < H.length ? [x(H[i + i0][0]), H[i + i0][1] * 0.01] : [X1, z]; ln.set(n, at, CY - 0.01); setPos(pen, X1, CY - 0.012, z); setPos(hal, X1, CY - 0.03, z); setPos(arm, X1, CY, z);
        for (let i = 0; i < 10; i++) { const X = x(i * 10), on = X <= X1 + 1e-6 && X >= X1 - W - 0.01; sh.cols.at(i, X, CY + 0.01, 1.63, on ? 1 : 0.0001); tick[i].visible = on && (i % 2 === 0 || !phone(gg)); tick[i].position.x = X; } sh.cols.done();
        v.set([0.24, CY - 0.1, z], [0.24, CY - 0.1, z + E.v * 0.12]); ph.visible = s.p.mode === 'hand' && Math.abs(E.lag) > 3; setPos(ph, 0, CY - 0.2, s.p.hand * 0.01);
        tri.forEach(([l], k) => { const on = s.p.mode === 'prog' && E.t > 30 * k + 29.6, m = on && legMark(H, k); l.set(m && !m.held ? 3 : 0, i => i === 0 ? [x(m.t0), m.z0 * 0.01] : i === 1 ? [x(m.t1), m.z0 * 0.01] : [x(m.t1), m.z1 * 0.01], CY - 0.012); });
        m1.show(f0(E.z), 'm', '#FFD98A', f0(E.t) + ' s'); m2.show(sg(E.v), 'm/s', GO, E.v > 0.05 ? 'going up' : E.v < -0.05 ? 'going down' : 'standing still');
      };
    }, Object.assign({ frame: [[-5.1, CY, -0.2], [1.55, CY, 3.45]], frameN: [[-5.45, CY, -0.4], [0.75, CY, 3.7]], view: { theta: HOME.ribbon[0], phi: HOME.ribbon[1] } }, CLIFF));
    G.draw(g, S, sc, { bg: BG });
    const LB = [], x = t => X1 - (E.t - t) * SEC, V = slopes(p), nar = phone(g); if (p.mode === 'prog') [0, 1, 2].forEach(k => { if (E.t < 30 * k + 29.6) return; const m = legMark(S.hist, k); if (!m) return; const dz = m.z1 - m.z0, dt = m.t1 - m.t0, v = m.v; LB.push({ at: [x((m.t0 + m.t1) / 2), CY, (m.z0 + m.z1) / 200], text: m.held ? (nar ? '' : m.stop === 'top' ? 'held at the top: ' : m.stop === 'pit' ? 'in the pit: ' : 'standing still: ') + 'slope 0' + (nar ? '' : ' m/s') : (nar ? '' : 'slope: ' + f0(dz).replace('-', '−') + ' m in ' + f0(dt) + ' s = ') + sg(v) + ' m/s', colour: GO, side: (m.z0 + m.z1) / 2 > 235 ? 'b' : v >= 0 ? 't' : 'r' }); });
    const AV = [], low = p.mode === 'prog' && liftRun(p).top < 150; if (low && g.labels !== false) { const x = g.ctx, N = LB.splice(0), y0 = S.cam.project([X1 - 1, CY, 2.95]).y, y1 = S.cam.project([X1 - 1, CY, 2.45]).y; x.save(); x.font = '600 ' + (nar ? 11 : 12.5) + 'px "IBM Plex Sans",sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'center'; N.forEach((q, i) => { const o = S.cam.project(q.at), y = i % 2 ? y0 : y1, w2 = x.measureText(q.text).width + 16, X = clamp(o.x, w2 / 2 + 4, g.w - w2 / 2 - 4); x.strokeStyle = GO; x.globalAlpha = 0.75; x.lineWidth = 1.2; x.beginPath(); x.moveTo(o.x, o.y); x.lineTo(o.x, y + 11); x.stroke(); x.globalAlpha = 1; x.fillStyle = GO; x.beginPath(); x.arc(o.x, o.y, 3, 0, Math.PI * 2); x.fill(); x.fillStyle = 'rgba(9,13,23,.88)'; x.beginPath(); x.roundRect(X - w2 / 2, y - 11, w2, 22, 5); x.fill(); x.fillStyle = GO; x.fillText(q.text, X, y); AV.push({ x: X - w2 / 2, y: y - 12, w: w2, h: 24 }); }); x.restore(); }
    if (!nar) LB.push({ at: [0.14, CY, E.z * 0.01 + (E.z < 60 && Math.abs(E.v) < 0.05 && E.t > 5 ? 0.12 : 0)], text: 'the lift, drawn 8 times too big', side: E.z < 60 && Math.abs(E.v) < 0.05 && E.t > 5 ? 't' : 'r' }); if (!nar && E.t < 25) LB.push({ at: [0.4, 0.2, 3.3], text: '326 m up', side: 'r' });
    G.labels(g, S, LB, { avoid: AV }); G.handle(g, S, [0, CY - 0.13, (p.mode === 'hand' ? p.hand : E.z) * 0.01], 'lift', { r: 15 });
    const hi = S.hist.reduce((a, q) => q[1] > a[1] + 0.5 ? q : a, [0, 0]), hiLeg = Math.min(2, Math.floor(Math.max(0, hi[0] - 3) / 30)), st = V.map(Math.abs), mx = Math.max(...st), top = st.filter(v => mx - v <= 0.2).length, head = p.mode === 'hand' ? (S.over ? 'Your journey, written on the sky. Steepest slope: ' + f1(S.fast) + ' m/s' : E.t < 0.5 ? 'You drive: pull the gold ring up and down' : Math.abs(E.lag) > 25 ? 'The ring is ' + f0(Math.abs(E.lag)) + ' m ahead: the lift needs time to get there' : 'At ' + f0(E.t) + ' s the lift is ' + f0(E.z) + ' m up') : S.over ? (mx < 0.05 ? 'A level line: time went on, the height did not change' : top > 1 ? 'Equal speeds draw equally steep lines: ' + f1(mx) + ' m each second. Up is +, down is −' : 'Leg ' + (st.indexOf(mx) + 1) + ' is the steepest, ' + sg(V[st.indexOf(mx)]) + ' m/s' + (nar ? '' : ': ' + f1(mx) + ' m of height in every second') + (hiLeg !== st.indexOf(mx) ? (nar ? '. The top is only the highest place' : '. The top of the line is only the highest place') : '')) : E.stop === 'pit' && E.t > 1 ? 'The lift is in its pit: height 0, so the line is level' : E.stop === 'top' ? 'The lift is held at the top station: the line is level' : E.t < 0.5 ? 'A lift, a lamp, and a sheet of light sliding past it' : 'Leg ' + Math.min(3, Math.floor(E.t / 30) + 1) + ': at ' + f0(E.t) + ' s the lift is ' + f0(E.z) + ' m up';
    K0.header(g, head, (nar ? 'lift drawn 8 times too big · ' : '') + 'the lift only goes up and down · the sheet slides 4.5 m to the left each second, so sideways means time · 5 times faster than life');
  }

  /* where the velocity graph stands, and its metres for 1 m/s: beside the height on a wide stage, above it on a phone */
  const secAt = n => n ? 0.098 : SEC, areaAt = n => n ? [X1 - 60 * secAt(n), 5.08, 0.21] : [-6.75, 1.62, 0.27];
  function drawArea(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), E = S.L, SEC = secAt(phone(g)), W = 60 * SEC, PX = X1 - W, [VX, VZ, VU] = areaAt(phone(g)); S.nar = phone(g);
    const F = phone(g) ? 1.9 : 1, sc = G.scene(S, 'area' + F, K => {
      const T = K.T, { car } = cliffScene(K, A), over = w => { w.material.depthTest = false; w.renderOrder = 3; return w; };
      sheetOfLight(K, A, { f: F, x0: PX, x1: X1, z0: 0, z1: 3.26, rows: [[0, '0 m', 0.012], [0.5, '50'], [1, '100'], [1.5, '150'], [2, '200'], [2.5, '250'], [3, '300 m']], cols: 1, title: F > 1 ? 'height' : 'height, against time', tw: F > 1 ? 0.7 : 1.9 }).cols.done(0); sheetOfLight(K, A, { f: F, x0: VX, x1: VX + W, z0: VZ - 5 * VU, z1: VZ + 5 * VU, rows: [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map(v => [VZ + v * VU, v % 2 && (F > 1 || v !== 5 && v !== -5) ? null : v === 0 ? '0' : (v > 0 ? '+' : '−') + Math.abs(v), v ? 0.006 : 0.016, v ? null : '#F2F6FA']), cols: 1, title: F > 1 ? 'velocity, m/s' : 'velocity in m/s, against time', tw: F > 1 ? 1.3 : 2.5 }).cols.done(0);
      const col = K.swarm(14, new T.BoxGeometry(0.006, 0.002, 1), new T.MeshBasicMaterial({ color: '#9CC4DE', transparent: true, opacity: 0.42, depthWrite: false }), { cast: false, receive: false, order: 2 }); for (let i = 0; i <= 6; i++) { col.at(i, VX + i * 10 * SEC, CY + 0.01, VZ, [1, 1, 10 * VU]); col.at(7 + i, PX + i * 10 * SEC, CY + 0.01, 1.63, [1, 1, 3.26]); if (i % 2 === 0) for (const x of [VX, PX]) over(A.words(K, 0.36 * F, 0.13 * F, i * 10 + ' s', { at: [x + i * 10 * SEC, CY, (x === VX ? VZ - 5 * VU : 0) - 0.10 * F], rot: [Math.PI / 2, 0, 0], glow: true, px: 128, ink: '#D6E8F4' })); } col.done();
      const glass = (c, o) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: T.DoubleSide, depthWrite: false, toneMapped: false }), D = 0.16;
      const fill = [['#3FC9B4', 1], ['#FF6D6D', -1]].map(([c, s]) => ({ s, f: A.ribbon(K, 200, glass(c, 0.50), { cast: false, flat: true, order: 4 }), t: A.ribbon(K, 200, glass(c, 0.85), { cast: false, flat: true, order: 4 }), b: A.ribbon(K, 200, glass(c, 0.40), { cast: false, flat: true, order: 3 }) }));
      const vl = glowLine(A, K, 61, GO, 0.02), pl = glowLine(A, K, 500, '#FFD98A', 0.017), gridF = K.swarm(18, new T.BoxGeometry(1, 0.002, 1), new T.MeshBasicMaterial({ color: '#04211D', transparent: true, opacity: 0.55, depthWrite: false }), { cast: false, receive: false, order: 5 }), now = [0, 1].map(() => K.box([0.014, 0.02, 1], 'glow', { bevel: 0, cast: false, m: { color: '#FFFFFF' } }));
      const cube = K.swarm(60, new T.RoundedBoxGeometry(1, 1, 1, 2, 0.12), new T.MeshPhysicalMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.82, roughness: 0.1, emissive: '#3FC9B4', emissiveIntensity: 0.35 }), { cast: false });
      const slab = K.swarm(34, new T.RoundedBoxGeometry(1, 1, 1, 2, 0.05), new T.MeshPhysicalMaterial({ color: '#4FD9C4', transparent: true, opacity: 0.78, roughness: 0.08, emissive: '#2FA896', emissiveIntensity: 0.4 }), { cast: false }), deck = K.group(); K.box([0.62, 0.26, 0.03], 'steel', { in: deck, at: [0.42, -0.04, 0] }); K.box([0.62, 0.02, 0.09], 'gloss', { in: deck, at: [0.42, -0.17, 0.02], bevel: 0, m: { color: '#E0A526' } });
      const m1 = A.bigMeter(K, 'HEIGHT', 5.6, { at: [0.66, -1.05, -0.10] }), m2 = A.bigMeter(K, 'VELOCITY', 5.6, { at: [1.27, -1.05, -0.10] }), q0 = new T.Quaternion(), ax = new T.Vector3(0.3, 0.8, 0.5).normalize();
      return (s, gg) => {
        m1.visible = m2.visible = !phone(gg); const q = s.p, E = s.L, t = E.t, z = E.z * 0.01, x = u => VX + u * SEC; setPos(car, 0, CY, z); vl.set(61, i => [x(i), VZ + areaV(q, i) * VU], CY - 0.10);
        fill.forEach(o => { const h = v => Math.max(0, v * o.s) * o.s * VU, N = 120, at = (a, i) => a + (60 - a) * i / (N - 1); const front = (r, a, yy) => r.set(a < 60 ? N : 0, i => { const u = at(a, i), v = h(areaV(q, u)); return [x(u), yy, VZ + v / 2, 0, 0, v / 2]; }); front(o.f, t, CY - D / 2); o.b.set(t > 0.3 ? N : 0, i => { const u = t * i / (N - 1), v = h(areaV(q, u)); return [x(u), CY - 0.005, VZ + v / 2, 0, 0, v / 2]; }); o.t.set(t < 60 ? N : 0, i => { const u = at(t, i), v = h(areaV(q, u)); return [x(u), CY - 0.02 , VZ + v, 0, D / 2 - 0.01, 0]; }); });
        { let n = 0; for (let i = 1; i < 6; i++) { const v = areaV(q, i * 10); if (Math.abs(v) > 0.05) gridF.at(n++, x(i * 10), CY - D / 2 - 0.006, VZ + v * VU / 2, [0.02, 1, Math.abs(v) * VU]); } for (let v = -4; v <= 4; v++) { if (!v) continue; let a = null, b = null; for (let u = 0; u <= 60; u++) if (areaV(q, u) * Math.sign(v) >= Math.abs(v)) { if (a == null) a = u; b = u; } if (a != null && b > a) gridF.at(n++, x((a + b) / 2), CY - D / 2 - 0.006, VZ + v * VU, [(b - a) * SEC, 1, 0.014]); } gridF.done(n); }
        now[0].scale.z = 10 * VU + 0.2; setPos(now[0], x(t), CY - 0.12, VZ); now[1].scale.z = 3.4; setPos(now[1], PX + t * SEC, CY - 0.05, 1.63); const H = s.hist, n = Math.min(499, H.length); pl.set(n + 1, i => i < n ? [PX + H[i][0] * SEC, H[i][1] * 0.01] : [PX + t * SEC, z], CY - 0.02);
        let k = 0; for (; k * 10 < E.z - 0.05 && k < 33; k++) { const th = Math.min(10, E.z - k * 10); slab.at(k, 0, CY, k * 0.1 + th * 0.005, [0.25, 0.25, Math.max(0.004, th * 0.01 - 0.010)]); } slab.done(k);
        s.fly.forEach((f, i) => { if (i >= 60) return; const u = f.s > 0 ? f.u : 1 - f.u, e = u * u * (3 - 2 * u), a = [x(f.t), CY - 0.12, VZ + f.v * VU], b = [0, CY - 0.05, f.z * 0.01]; q0.setFromAxisAngle(ax, e * 5 + f.k); const c = 0.085; cube.at(i, lerp(a[0], b[0], e), lerp(a[1], b[1], e) - 0.7 * Math.sin(Math.PI * e), lerp(a[2], b[2], e) + 0.55 * Math.sin(Math.PI * e), c, q0.clone()); cube.tint(i, f.s > 0 ? '#7FF0DC' : '#FF8A8A'); }); cube.done(s.fly.length);
        deck.position.set(0, CY, q.deck * 0.01); m1.show(f0(E.z), 'm', '#FFD98A', f0(t) + ' s'); m2.show(sg(E.v), 'm/s', GO, E.stop === 'pit' ? 'the line asks for ' + sg(E.line) : E.v > 0.05 ? 'going up' : E.v < -0.05 ? 'going down' : 'standing still');
      };
    }, Object.assign({ frame: [[-7.35, CY, -0.05], [1.35, CY, 3.4]], frameN: [[-6.75, CY, -0.75], [0.55, CY, 6.35]], view: { theta: HOME.area[0], phi: HOME.area[1] } }, CLIFF, { focus: [-3, 0, 1.4], radius: 5.4 }));
    G.draw(g, S, sc, { bg: BG });
    const nar = phone(g), LB = [{ at: [0.70, CY - 0.17, p.deck * 0.01], text: (nar ? 'deck ' : 'your deck: ') + p.deck + ' m', colour: '#FFD36B', side: 't' }], X = u => VX + u * SEC, c = [p.c0, p.c1, p.c2, p.c3], seg = Math.min(2, Math.floor(E.t / 20)); if (!nar && E.t > 1 && E.t < 60) { const m = (c[seg + 1] - c[seg]) / 20; LB.push({ at: [X(E.t), CY - 0.1, VZ + areaV(p, E.t) * VU], text: 'slope = acceleration ' + (m > 0 ? '+' : '') + num2(m) + ' m/s each second', colour: AC, side: 'b' }, { at: [PX + E.t * SEC, CY, E.z * 0.01], text: 'slope = velocity ' + sg(E.v) + ' m/s', colour: GO, side: E.z > 180 ? 'b' : 't' }); }
    if (E.stop === 'pit' && areaV(p, E.t) < -0.05 && !S.over) LB.push({ at: [0.14, CY - 0.1, 0.12], text: 'nothing left to take away', colour: '#FF9A9A', side: nar ? 't' : 'r' });
    if (S.over) { let up = 0, dn = 0, ux = 0, dx = 0; for (let u = 0.5; u < 60; u++) { const v = areaV(p, u); if (v > 0) { up += v; ux += v * u; } else { dn -= v; dx -= v * u; } } if (up > 5) LB.push({ at: [X(ux / up), CY - 0.12, VZ + areaV(p, ux / up) * VU * 0.45], text: num(up / 10) + (nar ? '' : ' blocks sent up'), colour: '#9FF0E2', side: 'b' }); if (dn > 5) LB.push({ at: [X(dx / dn), CY - 0.12, VZ + areaV(p, dx / dn) * VU * 0.45], text: num(dn / 10) + (nar ? '' : ' to take away'), colour: '#FF9A9A', side: 'b' }); if (E.z > 5) LB.push({ at: [-0.13, CY - 0.13, E.z * 0.005], text: num(E.z / 10) + (nar ? '' : ' blocks in the stack'), colour: '#9FF0E2', side: 'l' }); }
    if (!nar && !S.hist[3]) LB.push({ at: [X(27), CY - 0.1, VZ + areaV(p, 27) * VU * 0.5], text: 'one square = 1 m/s for 10 s = 10 m', colour: '#9FF0E2', side: 'b' }); G.labels(g, S, LB);
    c.forEach((v, i) => G.handle(g, S, [X(i * 20), CY - 0.11, VZ + v * VU], 'c' + i, { r: nar ? 9 : 13 })); G.handle(g, S, [nar ? 0.16 : 0.52, CY - 0.18, p.deck * 0.01], 'deck');
    const en = areaEnd(p), bl = Math.round(E.z / 10 * 10) / 10, head = !S.over ? (E.t < 0.3 ? 'Shape the velocity line. The area under it will lift the lift' : E.stop === 'pit' ? 'The line is below zero, but the lift is already in its pit' : areaV(p, E.t) < -0.05 ? 'Below zero: every block now takes 10 m away' : 'Every 1 m/s for 10 s sends 10 m of blocks under the lift') : en.moving ? 'At 60 s the lift is at ' + f0(E.z) + ' m and still moving at ' + sg(areaV(p, 60)) + ' m/s' : en.ok ? 'Stopped dead level with the deck: ' + num(bl) + ' blocks, ' + f0(E.z) + ' m' : E.z < 0.5 ? 'Nothing left in the stack: the lift is in its pit' : num(bl) + ' blocks of 10 m: the lift stops at ' + f0(E.z) + ' m, ' + f0(Math.abs(en.off)) + ' m ' + (en.off > 0 ? 'above' : 'below') + ' the deck';
    K0.header(g, head, (nar ? 'lift and blocks drawn too wide · ' : '') + 'gold rings: four corners and the deck · white bars: the same moment on both graphs · 3 times faster than life · lift and blocks drawn too wide');
  }

  /* ---------------- 3 · one ball, two paths ---------------- metres; the platform's floor is z = 0 */
  const MZ = 0.95, PY = -0.95;                                    // the popper's mouth, and its line through the carriage
  const landX = p => { const E = popEnd(p); return E.X; };
  function drawFrames(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), B = S.B, seat = p.stand === 'seat', far = landX(p), long = Math.max(16, Math.ceil(far / 12) * 12 + 8), low = Math.min(-14, Math.floor(far / 12) * 12 - 8), nar = phone(g);
    const sc = G.scene(S, 'frames' + long + '|' + low, K => {
      const T = K.T; A.dome(K, { r: 700, low: '#2A3A5A', high: '#070B16', glow: '#000000', stars: 1 }); const world = K.group(), train = K.group(); A.station(K, { in: world, x0: low - 22, x1: long + 30, benches: [low - 6] });
      const cars = [-2, -1, 0, 1, 2].map(k => A.carriage(K, { in: train, at: [25 * k, 0, 0], plain: k !== 0, dark: k !== 0 }));
      const pop = A.popper(K, MZ, { in: train, at: [0, PY, 0] }), ball = K.group(); K.sphere(0.075, 'gloss', { in: ball, m: { color: '#FFFFFF', emissive: '#FFFFFF', emissiveIntensity: 0.35 } });
      const mk = (c, par, n) => A.ghosts(K, n, new T.SphereGeometry(0.07, 20, 12), c, { in: par, alpha: 0.95 }), gs = mk(BLU, train, 60), gw = mk(AMB, world, 60), ls = K.tube([[0, 0, 0], [0, 0, 1]], 0.006, 'glow', { in: train, m: { color: BLU }, cast: false }); ls.visible = false;
      const pw = glowLine2(A, K, world, 420, AMB, 0.028), ps = glowLine2(A, K, train, 420, BLU, 0.028), aim = K.arrow('#FFD36B', 0.014, { in: train }), vw = K.arrow(GO, 0.022), aw = K.arrow(AC, 0.018), cup = K.arrow(GO, 0.012);
      const m2 = A.bigMeter(K, 'FROM THE PLATFORM', 7.5, { in: world, at: [0, -2.2, 0.42] }), post = K.cyl(0.03, 0.42, 'steel', { in: world, at: [0, -2.2, 0] }), m1 = A.bigMeter(K, 'FROM THE SEAT', 7.5, { in: train, at: [-1.15, -1.25, 0.62] }); K.lamp('#FFE6C2', 34, { in: world, at: [8, -5, 4.2], range: 34 }); K.lamp('#DCE8FF', 30, { in: world, at: [4, 6.5, 3.4], range: 30 });
      /* drawn twice for each picture: once as the platform sees it, once as the seat does. S.eye says which */
      return (s, gg) => {
        const q = s.p, B = s.B, st = s.eye === 'seat', X = s.pre > 0 ? -q.vt * s.pre : B.Xt, V = s.view2 && s.view2[s.eye] || { big: 1, thick: 1, a: -2 }; train.position.x = X; cars.forEach(c => c.axles.forEach(a => { a.rotation.y = X / 0.43; }));
        const gx = s.pre > 0 ? X : B.X; setPos(ball, gx, PY, MZ + B.z); ball.scale.setScalar(V.big); let n = 0, m = 0; s.gh.forEach(h => { if (st && n < 60) gs.put(n++, h[0], PY, MZ + h[1], 0, V.big); if (!st && m < 60) gw.put(m++, h[2], PY - 0.004, MZ + h[1], 0, V.big); }); gs.done(n); gw.done(m);
        const H = s.hist, N = Math.min(419, H.length); pw.set(st ? 0 : N, i => [H[i][2], MZ + H[i][3]], PY, V.thick); ps.set(st ? N : 0, i => [H[i][1], MZ + H[i][3]], PY + 0.002, V.thick);
        const a = 0.2, fly = !(s.pre > 0) && !B.done; aim.visible = s.pre > 0 || !s.gh.length; if (aim.visible) aim.set([0, PY, MZ + 0.05], [q.along * a, PY, MZ + 0.05 + q.pop * a]);
        if (fly) { const v = st ? B.vx - B.vt : B.vx; vw.set([gx, PY - 0.06, MZ + B.z], [gx + v * 0.10, PY - 0.06, MZ + B.z + B.vz * 0.10]); aw.set([gx, PY - 0.05, MZ + B.z], [gx, PY - 0.05, MZ + B.z - 0.42]); } else vw.visible = aw.visible = false; const cv = st || B.done ? 0 : B.vt; cup.set([X, PY - 0.10, MZ - 0.14], [X + cv * 0.10, PY - 0.10, MZ - 0.14]);
        m2.visible = !st && !phone(gg) && V.h > 170; m1.visible = st && !phone(gg); m2.position.x = post.position.x = V.a + 1.15; post.visible = m2.visible; { const xm = V.a - X + 1.15, po = Math.round(xm / 3.0625) * 3.0625; m1.position.x = Math.abs(xm - po) < 0.62 && Math.abs(po) > 0.1 ? po + 0.62 : xm; } m1.show(f1(s.pre > 0 ? 0 : (B.done ? B.vf : B.vx) - B.vt), 'm/s', BLU, B.done ? 'ball, as it landed' : 'ball, along the train'); m2.show(f1(s.pre > 0 ? q.vt : B.done ? B.vf : B.vx), 'm/s', AMB, B.done ? 'ball, as it landed' : 'ball, along the platform');
      };
    }, { radius: 11, focus: [3, 0, 0.5], env: 0.62, key: 1.5, rim: 0.6, keyColour: '#E6ECFF', light: [-0.3, -0.9, 0.9] });
    if (!sc) { G.draw(g, S, sc, {}); return; }
    /* two strips under the header. The platform's strip follows a long flight and shows it whole at the end, growing thinner so that the train fills it */
    const X = S.pre > 0 ? -p.vt * S.pre : B.Xt, up = p.along * 0.2, PE = popEnd(p), w = PE.x, cupX = PE.X - PE.x, top = K0.HDR || 58, H = g.h - top, gap = 3, a1 = Math.min(-2.2, far - 1.2, up - 0.6), b1 = Math.max(2.4, far + 1.3, up + 0.8, cupX + 1.2), now = S.pre > 0 ? X : B.X, e = b1 - a1 <= 14 ? 0 : 1 - soft((since(S) - 0.5) / 1.8);
    const pa = lerp(a1, now - 2.6, e), pb = lerp(b1, now + 9.4, e), W1 = pb - pa, h1 = Math.round(clamp(g.w * 3.7 / W1, H * 0.24, H * (seat ? 0.36 : 0.52))), r1 = { x: 0, y: top, w: g.w, h: h1 }, r2 = { x: 0, y: top + h1 + gap, w: g.w, h: H - h1 - gap };
    const sa = Math.min(-1.7, up - 0.5, w < -1.2 ? w - 2.0 : w - 0.5), sb = Math.max(1.7, up + 0.5, w + 0.5), side = w < 0 ? 1 : -1, c1 = S.cam2 = S.cam2 || Camera({ fov: 0.62 }), c2 = S.cam; if (S.dSet && Math.abs(c2.dist / S.dSet - 1) > 1e-6) S.zf = clamp((S.zf || 1) * c2.dist / S.dSet, 0.4, 6); if (S.camFor2 !== c2) { S.camFor2 = c2; S.zf = 1; }
    const see = (cam, rr, a, b, z0, z1, k) => { cam.fov = 2 * Math.atan(0.40 * Math.min(rr.w, rr.h) / rr.w); cam.setViewport(rr.w, rr.h); const d = Math.max((b - a) / rr.w, (z1 - z0) / rr.h) * cam._k; cam.target = [(a + b) / 2, PY, (z0 + z1) / 2]; cam.dist = d * k; cam.update(); const ppm = cam._k / cam.dist; return { a: cam.target[0] - rr.w / ppm / 2, big: Math.max(1.35, (nar ? 5 : 8) / (0.07 * ppm)), thick: Math.max(1, 4 / (0.028 * ppm)), h: rr.h, d }; };
    c1.theta = c2.theta; c1.phi = c2.phi; const zf = S.zf || 1, vs = see(c2, r2, X + sa, X + sb, S.over && Math.abs(w) > 0.6 ? -0.95 : -0.15, 2.62, zf), vp = see(c1, r1, pa, pb, -0.35, 2.75, zf); vs.big = Math.min(vs.big, 2.2); S.view2 = { seat: vs, platform: vp }; S.dSet = c2.dist; c2.home = { theta: HOME.frames[0], phi: HOME.frames[1], dist: vs.d };
    g.ctx.save(); g.ctx.fillStyle = '#05070C'; g.ctx.fillRect(0, 0, g.w, g.h); g.ctx.restore();
    S.eye = 'platform'; G.draw(g, S, sc, { rect: r1, cam: c1, bg: '#05070C' }); const LB = [], L2 = [], wide = !nar;
    if (S.gh.length > 5) { const h = S.gh[Math.min(S.gh.length - 1, 8)]; LB.push({ at: [h[2], PY, MZ + h[1]], text: wide ? 'its path, seen from the platform' : 'path', colour: AMB, side: 't' }); } if (S.over && Math.abs(w) > 0.6 && !nar) LB.push({ at: [X, PY - 0.05, MZ - 0.05], text: 'the cup is here now', side: w < 0 ? 'r' : 'l', r: 14 }); if (S.over) LB.push({ at: [S.B.Xl, PY, MZ + B.z], text: 'lands ' + f1(Math.abs(B.Xl)) + ' m along', colour: AMB, side: w < -0.6 && !nar ? 'r' : 'b' });
    if (wide && S.pre <= 0 && !B.done && S.gh.length > 1) LB.push({ at: [B.X + B.vx * 0.10, PY, MZ + B.z + B.vz * 0.10], text: 'velocity', colour: GO, side: 'r' }, { at: [B.X, PY, MZ + B.z - 0.42], text: 'gains 9.8 m/s each second, down', colour: AC, side: 'r' });
    G.labels(g, S, LB, { cam: c1, rect: { x: 0, y: top - 58, w: g.w, h: h1 + 58 }, avoid: [{ x: 0, y: top, w: 190, h: 30 }] });
    S.eye = 'seat'; G.draw(g, S, sc, { rect: r2, cam: c2, bg: '#05070C' });
    if (S.pre > 0 || !S.gh.length) L2.push({ at: [X + up, PY, MZ + 0.05 + p.pop * 0.2], text: 'fire at ' + num(p.pop) + ' m/s up' + (p.along ? ', ' + num(Math.abs(p.along)) + ' m/s ' + (p.along > 0 ? 'forward' : 'backward') : ''), colour: '#FFD36B', side: 'r' }); else if (S.gh.length > 5) { const h = S.gh[Math.min(S.gh.length - 1, S.over ? Math.max(5, Math.round(S.gh.length * 0.45)) : 5)]; L2.push({ at: [X + h[0], PY, MZ + h[1]], text: wide ? 'its path, seen from the seat' : 'path', colour: BLU, side: S.over && w < -0.02 ? 'l' : 'r' }); }
    if (wide) L2.push({ at: [X, PY - 0.05, MZ - 0.05], text: 'the cup', side: 'b', r: 16 }); G.labels(g, S, L2, { cam: c2, rect: { x: 0, y: r2.y - 58, w: g.w, h: r2.h + 58 }, avoid: [{ x: 0, y: r2.y, w: 170, h: 30 }] }); if (S.pre > 0 || !S.gh.length || S.over) G.handle(g, S, [X + up + (S.over ? 0.36 * side : 0), PY, MZ + 0.05 + p.pop * 0.2], 'pop', { r: S.over ? 11 : 14, cam: c2 });
    const x = g.ctx, tag = (t, c, y) => { x.save(); x.font = '700 ' + (nar ? 11 : 13) + 'px "IBM Plex Sans",sans-serif'; const w3 = x.measureText(t).width + 18; x.fillStyle = 'rgba(9,13,23,.88)'; x.fillRect(0, y, w3, 24); x.fillStyle = c; x.fillRect(0, y, 4, 24); x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText(t, 11, y + 12.5); x.restore(); }; x.save(); x.fillStyle = '#05070C'; x.fillRect(0, r2.y - gap - 1, g.w, gap + 2.5); x.fillRect(0, top - 2, g.w, 4); x.restore(); tag('SEEN FROM THE PLATFORM', AMB, top); tag('SEEN FROM THE SEAT', BLU, r2.y);
    const dv = p.drv, tr = p.vt === 0 && dv <= 0 ? 'train parked' : 'train ' + num(p.vt) + ' m/s, ' + (dv > 0 ? 'gaining 0.7 m/s each second' : dv < 0 ? 'losing 0.7 m/s each second' : 'steady'), miss = Math.abs(B.xl || 0), o = B.out, dist = miss < 1 ? f0(miss * 100) + ' cm' : f1(miss) + ' m';
    const head = S.pre > 0 ? 'The popper is loaded. The train is ' + (p.vt > 0 ? 'moving at ' + num(p.vt) + ' m/s' : 'standing still') : !B.done ? 'One ball: ' + f1(B.vx - B.vt) + ' m/s along the train, ' + f1(B.vx) + ' m/s along the platform' : o === 'cup' ? (p.vt > 0.5 ? 'In the cup. The platform saw it travel ' + f1(B.Xl) + ' m, and the cup too' : 'In the cup: with the train parked, both views agree') : o === 'ceiling' ? 'It hit the ceiling: too fast for this carriage' : o === 'wall' ? 'It hit the end wall of the carriage' : Math.abs(p.vt + p.along) < 0.3 && p.vt > 0.5 && !dv ? 'From the platform it went straight up and down. From the seat it flew ' + dist + ' back' : 'It came down ' + dist + ' ' + (o === 'behind' ? 'behind' : 'in front of') + ' the cup';
    K0.header(g, head, (nar ? 'ball drawn ' + num(2 * vp.big) + ' times too big, 10 times slower' : 'two reference frames, one flight · ' + tr + ' · 10 times slower than life · ball drawn ' + num(2 * vp.big) + ' times too big above, ' + num(2 * vs.big) + ' below'));
  }
  const glowLine2 = (A, K, par, n, c, w) => { const r = A.ribbon(K, n, new K.T.MeshBasicMaterial({ color: c, side: K.T.DoubleSide, toneMapped: false, transparent: true, opacity: 0.9, depthTest: false }), { cast: false, flat: true, in: par, order: 3 }); return { set: (k, pts, y, m) => r.set(k, i => { const p = pts(i), a = pts(Math.max(0, i - 1)), b = pts(Math.min(k - 1, i + 1)), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, W = w / 2 * (m || 1); return [p[0], y, p[1], -dz / l * W, 0, dx / l * W]; }) }; };

  /* ---------------- 4 · over the pass ---------------- metres; vans drawn 3 times too big */
  /* where a van is drawn: on the road, and once it is over, on the grass by the line, the first one farther on */
  function parked(S, i) {
    const R = A3().passRoad(), V = S.V, o = i ? V.ghost : V.you, u = i ? V.you : V.ghost, c = R.at(o.s); c.k = 0; if (o.t1 == null) return c;
    const first = u.t1 == null || o.t1 < u.t1 || o.t1 === u.t1 && !i; c.k = soft((V.t - o.t1 + since(S) * 12) / 9); c.x += (first ? -7 : -30) * c.k; c.y += (first ? -24 : 6) * c.k; c.h *= 1 - c.k; c.g *= 1 - c.k; c.z += (first ? 1.2 : 0.6) * c.k; return c;
  }
  function drawPass(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), V = S.V, R = A.passRoad(), VK = 5.4;
    const sc = G.scene(S, 'pass' + (phone(g) ? 'n' : ''), K => {
      const T = K.T; K.sky({ elevation: 6, azimuth: 236, clouds: 0.4, r: 1800 }); const small = phone(g); const HL = A.pass(K, { clear: (x, y) => y < -88 && y > -205 && Math.abs(x) < 220 }); const you = A.van(K, {}), gh = A.van(K, { ghost: true, colour: '#7FD4FF' }); [you, gh].forEach(v => v.scale.setScalar(VK)); you.position.y = 0;
      const ROW = [-120, -142]; const rz = Math.max(...[-100, -50, 0, 50, 100].map(x => HL.z(x, -120))) + 5; const lm = K.lamp('#FFE9B8', 900, { in: you, at: [6, 0, 1.4], range: 60 }), gl = K.glow('#8FDcFF', 18, { in: gh, at: [0, 0, 1.2], alpha: 0.35 }); gl.scale.setScalar(6); void lm;
      const dots = K.swarm(120, 0.9, 'glow', { m: { color: '#FFB07A' }, cast: false, receive: false }), dg = K.swarm(120, 0.9, 'glow', { m: { color: '#9FE0FF' }, cast: false, receive: false });
      /* three boards beside the road, turned to the viewer */
      const gate = (s, c, t, dx, dy) => { const q = R.at(s), x = q.x + dx, y = q.y + dy, z = HL.z(x, y), o = K.group({ at: [x, y, z] }); for (const e of [-14, 14]) K.box([0.9, 0.9, 16], 'gloss', { in: o, at: [e, 0, 8], m: { color: '#5B636B' } }); K.box([42, 0.8, 11], 'gloss', { in: o, at: [0, 0, 19], m: { color: c } }); A.words(K, 40, 10, t, { in: o, at: [0, -0.5, 19], rot: [Math.PI / 2, 0, 0], back: c, glow: true, ink: '#101318', px: 512 }); if (small) o.scale.setScalar(2); return o; }; gate(0, '#F2F0E8', 'START', 0, 16); gate(500, '#FFD36B', small ? 'TOP' : 'TOP, 500 m', 0, 16); gate(998, '#F2F0E8', 'FINISH', 0, 16);
      // the ropes of time, laid out along the meadow: 1 second = 1.5 m
      const BX = -104,  rope = (c, y) => { const m = K.box([1, 6, 6], 'glow', { bevel: 0, cast: false, m: { color: c } }); m.y0 = y; return m; }, r1 = rope('#FF9A5E', 0), r2 = rope('#FFE08A', 0), r3 = rope('#FFC09A', 0), rg = rope('#8FDCFF', -1), put = (m, a, b, row) => { m.visible = b > a + 0.01; m.scale.x = Math.max(0.001, (b - a) * 0.95); setPos(m, BX + (a + b) / 2 * 0.95, ROW[row], rz + (row ? 1 : 4)); };
      const m1 = A.bigMeter(K, 'YOUR TIME', 520, { at: [-139, -168, HL.z(-139, -168) - 1] }), m2 = A.bigMeter(K, 'GHOST’S TIME', 520, { at: [120, -168, HL.z(120, -168) - 1] });
      return (s, gg) => {
        const q = s.p, V = s.V; [[you, V.you, -5.2], [gh, V.ghost, 5.2]].forEach(([v, o, e], i) => { const c = parked(s, i); setPos(v, c.x - Math.sin(c.h) * e * -1, c.y + Math.cos(c.h) * e * -1, c.z + 0.1); v.rotation.set(0, 0, 0); v.rotateZ(c.h); v.rotateY(-Math.atan(c.g)); v.roll((o.s + (o.t1 != null ? 14 * c.k : 0)) / VK); });
        const lay = (D, L2) => { let n = 0; L2.forEach(d => { if (n < 120 && d < 999) { const c = R.at(d); D.at(n++, c.x, c.y, c.z + 0.9); } }); D.done(n); }; lay(dots, s.gh); lay(dg, s.gh2);
        const l = legs(q), t = V.t, a = Math.min(t, l.up), b = Math.min(t, l.up + q.rest), c = Math.min(t, passTime(q)); put(r1, 0, Math.min(a, 220), 0); put(r2, l.up, Math.min(b, 220), 0); put(r3, l.up + q.rest, Math.min(c, 220), 0); put(rg, 0, Math.min(V.ghost.t1 == null ? t : V.ghost.t1, 220), 1);
        gl.visible = V.ghost.t1 == null; s.ropeZ = rz + 5; m1.visible = m2.visible = !phone(gg); m1.show(f0(Math.min(t, V.you.t1 == null ? 1e9 : V.you.t1)), 's', '#FFB07A', V.you.t1 != null ? 'finished' : V.you.leg === 'rest' ? 'resting' : num(V.you.v) + ' m/s now'); m2.show(f0(Math.min(t, V.ghost.t1 == null ? 1e9 : V.ghost.t1)), 's', '#8FDCFF', V.ghost.t1 != null ? 'finished' : num(q.ghost) + ' m/s always');
      };
    }, { radius: 250, focus: [0, 0, 20], env: 0.5, key: 2.7, keyColour: '#FFC79A', light: [-0.8, -0.7, 0.55], frame: [[-178, -168, -26], [178, 24, 128]], frameN: [[-205, -168, -26], [205, 24, 128]], view: { theta: HOME.pass[0], phi: HOME.pass[1] } });
    G.draw(g, S, sc, { bg: BG });
    const nar = phone(g), y = V.you, gq = parked(S, 1), yq = parked(S, 0), l = legs(p), LB = [{ at: [yq.x, yq.y, yq.z + 8], text: 'you', colour: '#FFB07A', side: S.over ? 'l' : 't', r: 0 }, { at: [gq.x, gq.y, gq.z + 8], text: 'the ghost', colour: '#8FDCFF', side: S.over ? 'r' : 'b', r: 8 }]; const T = Math.min(V.t, l.up); if (T > 12) LB.push({ at: [-104 + Math.min(T, 220) * 0.475, -120, S.ropeZ || 0], text: (nar ? '' : 'climb: ') + f0(T) + ' s', colour: '#FF9A5E', side: 't' }); { const tg2 = V.ghost.t1 == null ? V.t : V.ghost.t1; if (tg2 > 12) LB.push({ at: [-104 + Math.min(tg2, 220) * 0.475, -142, (S.ropeZ || 0) - 4], text: 'ghost: ' + f0(tg2) + ' s', colour: '#8FDCFF', side: 'b' }); } const d0 = l.up + p.rest, d1 = Math.min(V.t, passTime(p)); if (d1 - d0 > 10) LB.push({ at: [-104 + (d0 + d1) / 2 * 0.95, -120, S.ropeZ || 0], text: (nar ? '' : 'descent: ') + f0(d1 - d0) + ' s', colour: '#FFC09A', side: 't' });
    G.labels(g, S, LB); G.handle(g, S, [gq.x + (S.over ? 20 : 0), gq.y, gq.z + (S.over ? 14 : 8)], 'ghost', { r: 13 });
    const t1 = passTime(p), tg = 1000 / p.ghost, av = passAvg(p), w = ANSWER(p, 'pass'); const head = !S.over ? (V.t < 1 ? 'Up at ' + num(p.up) + ' m/s, down at ' + num(p.down) + ' m/s, against a steady ' + num(p.ghost) + ' m/s' : y.leg === 'rest' && p.rest > 0 ? 'You are resting at the top. The clock is not' : y.t1 != null ? 'You are over in ' + f0(y.t1) + ' s. The ghost is still driving' : V.ghost.t1 != null ? 'The ghost is over in ' + f0(V.ghost.t1) + ' s. You are still driving' : 'After ' + f0(V.t) + ' s you have gone ' + f0(y.s) + ' m, the ghost ' + f0(V.ghost.s) + ' m') : t1 === Infinity ? 'A leg at 0 m/s never ends: you do not arrive' : w === 'tie' ? 'A tie! 1,000 m ÷ ' + f0(t1) + ' s: your average speed is ' + num(av) + ' m/s' : (w === 'you' ? 'You win' : 'The ghost wins') + ': you took ' + f0(t1) + ' s, it took ' + f0(tg) + ' s. Now make them tie';
    K0.header(g, head, (nar ? 'vans drawn 5 times too big · ' : '') + 'road: 500 m up and 500 m down · ' + (V.you.t1 != null || V.ghost.t1 != null ? 24 : 8) + ' times faster than life · dots every 10 s · vans drawn 5 times too big, the road twice too wide' + (S.over && w !== 'tie' && t1 < Infinity ? ' · gold ring: the ghost’s speed' : ''));
  }

  /* ---------------- 6 · the drop ---------------- metres of depth; the shaft drawn 4 times too wide */
  const SX = 5.4, SYZ = 3.2, STAIRS = { earth: 2.0, mars: 3.3, moon: 5 };                         // where they hang; units of step height for each m/s
  function drawDrop(S, g) {
    const p = S.p, STAIR = STAIRS[p.place], ROWS = p.place === 'moon' ? [5, 10, 15, 20] : p.place === 'mars' ? [10, 20, 30] : [10, 20, 30, 40, 50], G = window.GL3, K0 = kit(), A = A3(), D = S.D, en = dropEnd(p), NS = [en.l, en.r].map(o => Math.max(6, Math.ceil(o.tl || 0)));
    const sc = G.scene(S, ['drop', p.place, p.objL, p.objR, NS[0], NS[1], phone(g)].join('|'), K => { const small = phone(g);
      const T = K.T, R = 13, H = 132, place = p.place; if (place === 'earth') K.sky({ elevation: 34, azimuth: 205, clouds: 0.45, r: 1500 }); else if (place === 'mars') A.dome(K, { r: 1500, low: '#D9AE86', high: '#86604C', glow: '#CFE2EE', sun: [-0.6, 0.7, 0.4] }); else A.dome(K, { r: 1500, low: '#05060A', high: '#020308', glow: '#FFFFFF', sun: [-0.6, 0.7, 0.45], stars: 1 });
      A.shaft(K, { H, R, W: 290, place }); K.box([900, 2, 200], 'matt', { at: [0, 4, -H - 118], bevel: 0, cast: false, m: { color: place === 'earth' ? '#3B2E22' : place === 'mars' ? '#5A3526' : '#2E2E30' } }); const obj = [p.objL, p.objR].map((k, i) => A.ball(K, k, { at: [(i ? 1 : -1) * SX, SYZ, 0], r: 3 })), gh = [p.objL, p.objR].map((k, i) => { const t = A.ball(K, k, { r: 1 }); const b = A.bake(K, t, {}); t.visible = false; return A.ghosts(K, 60, b, i ? '#BFE6FF' : '#E6C9FF', { alpha: 0.5 }); });
      const spec = K.swarm(900, 0.24, 'glow', { seg: 6, m: { color: '#CFEBFF', transparent: true, opacity: 0.55 }, cast: false, receive: false }), r = A.rng(8), P = Array.from({ length: 900 }, () => { const a = Math.PI * r(), d = R * Math.sqrt(r()) * 0.94; return [Math.cos(a) * d, 0.5 + Math.sin(a) * d * 0.9, -H * r()]; });
      const av = [0, 1].map(() => K.arrow(GO, 0.75)), aa = [0, 1].map(() => K.arrow(AC, 0.9)), gate = K.group(); K.box([2 * R - 1, 0.3, 0.5], 'glow', { in: gate, at: [0, 1.2, 0], bevel: 0, cast: false, m: { color: '#FF5A4A' } }); for (const s of [-1, 1]) K.box([2.2, 2.4, 3.2], 'plastic', { in: gate, at: [s * (R - 0.4), 0.6, 0], m: { color: '#22262C' } });
      // the pump: a pipe from the chamber, a hand wheel and a gauge
      K.tube([[R, 0.5, 4], [R + 7, -1.5, 4], [R + 10, -2, 1], [R + 10, -2, -3]], 0.9, 'steel', {}); const wh = K.group({ at: [R + 10, -3.4, 1] }); K.tube(Array.from({ length: 25 }, (_, i) => [Math.cos(i / 24 * 6.2832) * 3.6, 0, Math.sin(i / 24 * 6.2832) * 3.6]), 0.42, 'gloss', { in: wh, m: { color: '#C2332B' } }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; K.rod([0, 0, 0], [Math.cos(a) * 3.6, 0, Math.sin(a) * 3.6], 0.3, 'gloss', { in: wh, m: { color: '#C2332B' } }); }
      const mk = (t, x, z) => A.bigMeter(K, t, small ? 420 : 230, { at: [x, -6, z] }), m1 = mk('AIR IN SHAFT', small ? 70 : 48, 8.6), ml = mk('SPEED AT GATE', small ? -62 : -34, 8.6), mr = K.group(); void mr;
      // the stairs of speed: one step for each second
      const WS = NS.map(n => small ? Math.min(13, 78 / n) : Math.min(16, 96 / n)), base = -H, blue = i => i ? '#5DB4E8' : '#B48AE0', st = [0, 1].map(i => ({ low: K.swarm(NS[i], new T.BoxGeometry(1, 1, 1), 'plastic', { m: { color: blue(i), roughness: 0.4 }, cast: true }), top: K.swarm(NS[i], new T.BoxGeometry(1, 1, 1), 'plastic', { m: { color: AC, roughness: 0.35, emissive: AC, emissiveIntensity: 0.35 } }) }));
      for (const s of [-1, 1]) K.box([110, 5, 1.2], 'plaster', { at: [s * 72, -2.2, base - 0.6], m: { color: '#D8D4CA' } }); for (const s of [-1, 1]) for (const v of ROWS) { K.box([108, 0.12, 0.3], 'glow', { at: [s * 72, 0.15, base + v * STAIR], bevel: 0, cast: false, m: { color: '#E8E2D6', transparent: true, opacity: 0.5 } }); if (small ? s > 0 && ROWS.indexOf(v) % 2 === 1 : true) A.words(K, small ? 37 : 24, small ? 11.7 : 7.6, v + ' m/s', { at: [small ? 125 : s * 132, small ? -5 : -0.2, base + v * STAIR + (small ? 7 : 0)], rot: [Math.PI / 2, 0, 0], glow: true, px: 256, ink: '#FFF6E4' }); }
      return s => {
        const q = s.p, D = s.D, n = Math.round(airOf(q) * 900); P.forEach((c, i) => { if (i < n) spec.at(i, c[0], c[1], c[2]); }); spec.done(n); gate.position.z = -q.gate; wh.rotation.y = q.air * 0.06;
        [D.l, D.r].forEach((o, i) => { const x = (i ? 1 : -1) * SX, z = -o.y; obj[i].position.z = z; if (!i || q.objR !== 'shuttle') obj[i].spin.rotation.x = i && q.objR === 'shuttle' ? 0 : 0.15; av[i].set([x + (i ? 4.4 : -4.4), SYZ - 3.4, z], [x + (i ? 4.4 : -4.4), SYZ - 3.4, z - o.v * 0.45]); aa[i].set([x, SYZ - 3.6, z - 2], [x, SYZ - 3.6, z - 2 - (o.land || !s.gh.length ? 0 : o.a * 1.1)]);
          let k = 0; s.gh.forEach((h, j) => { if (h[i] != null && k < 60 && (j < s.gh.length - 1 || h[i] < o.y - 1)) gh[i].put(k++, x, SYZ + 0.5, -h[i], 0, 2.9); }); gh[i].done(k);
          const w = WS[i], X = j => i ? 24 + w * (j + 0.5) : -20 - w * (NS[0] - j - 0.5), sec = o.sec; let m = 0; for (let j = 0; j < Math.min(NS[i], sec.length); j++) { const a = sec[j], b = j + 1 < sec.length ? sec[j + 1] : o.land ? null : o.v; if (b == null) break; st[i].low.at(m, X(j), -2, base + a * STAIR / 2, [w * 0.94, 4, Math.max(0.01, a * STAIR)]); st[i].top.at(m, X(j), -2, base + (a + b) * STAIR / 2, [w * 0.94, 4.1, Math.max(0.05, (b - a) * STAIR)]); m++; } st[i].low.done(m); st[i].top.done(m); });
        m1.show(q.place === 'earth' ? f0(q.air) : '0', '%', '#9FE0FF', q.place === 'earth' ? 'of normal air' : 'none there'); const gt = D.gate; ml.show((gt.l == null ? '––' : f1(gt.l)) + ' | ' + (gt.r == null ? '––' : f1(gt.r)), 'm/s', '#FF8A7A', 'left | right');
      };
    }, { radius: 105, focus: [0, 0, -60], env: 0.5, key: 2.3, frame: [[-140, 0, -134], [140, 0, 20]], view: { theta: HOME.drop[0], phi: HOME.drop[1] } });
    G.draw(g, S, sc, { bg: BG });
    const nar = phone(g), LB = [], ST = []; [[D.l, -1, 0], [D.r, 1, 1]].forEach(([o, s, k]) => { const w = nar ? Math.min(13, 78 / NS[k]) : Math.min(16, 96 / NS[k]); for (let n = 1; n < o.sec.length; n++) { const v = o.sec[n] - o.sec[n - 1], show = w > (nar ? 9.5 : 12) ? n <= 6 : n <= 4; if (show && w <= (nar ? 9.5 : 12)) { if (nar && (n === 3 || n > 4)) continue; ST.push([[s > 0 ? 24 + w * (n - 0.5) : -20 - w * (NS[0] - n + 0.5), -4, -132 + o.sec[n] * STAIR], (n === 1 ? '1st' + (nar ? ': ' : ' s: ') : n === 2 ? '2nd: ' : n === 3 ? '3rd: ' : '4th: ') + (v < 0.01 ? (nar ? '< 0.01' : 'under 0.01') : '+' + (v < 0.095 ? f2(v) : f1(v))), s]); continue; } if (show && (!nar || n === 1 || n === 4)) LB.push({ at: [s > 0 ? 24 + w * (n - 0.5) : -20 - w * (NS[0] - n + 0.5), -4, -132 + o.sec[n] * STAIR], text: (nar ? '' : (n === 1 ? '1st s: ' : n === 2 ? '2nd: ' : n === 3 ? '3rd: ' : n + 'th: ')) + (v < 0.01 ? 'under 0.01' : '+' + (v < 0.095 ? f2(v) : f1(v))), colour: AC, side: 't' }); } });
    if (!nar) [[D.l, -1, p.objL], [D.r, 1, p.objR]].forEach(([o, s, k]) => { if (!o.land && o.y < 104) LB.push({ at: [s * (SX + 3), SYZ, -o.y], text: OBJ[k], side: s < 0 ? 'l' : 'r' }); });
    /* flat stairs: the first four steps named one above another, in the free earth over them */
    const AV = []; if (g.labels !== false) for (const s of [-1, 1]) { const Q = ST.filter(q => q[2] === s).map(q => [S.cam.project(q[0]), q[1]]); if (!Q.length) continue; const x = g.ctx, y0 = Math.min(...Q.map(q => q[0].y)) - 34; x.save(); x.font = '600 12.5px "IBM Plex Sans",sans-serif'; x.textBaseline = 'middle'; Q.forEach(([q, t], i) => { const y = y0 - (Q.length - 1 - i) * 25, w = x.measureText(t).width + 16; x.strokeStyle = 'rgba(255,165,58,.9)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(q.x, q.y); x.lineTo(q.x, y + 10); x.stroke(); x.fillStyle = AC; x.beginPath(); x.arc(q.x, q.y, 3, 0, Math.PI * 2); x.fill(); x.fillStyle = 'rgba(9,13,23,.88)'; x.beginPath(); x.roundRect(q.x - 4, y - 10.5, w, 21, 5); x.fill(); x.fillStyle = AC; x.fillText(t, q.x + 4, y); AV.push({ x: q.x - 6, y: y - 12, w: w + 4, h: 24 }); }); x.restore(); }
    G.labels(g, S, LB, { avoid: AV }); G.handle(g, S, [13, 0, -p.gate], 'gate'); if (p.place === 'earth') G.handle(g, S, [23, -3.6, 1], 'air', { r: 16 });
    const a = airOf(p), l = D.l, r = D.r, name = k => 'the ' + OBJ[k], cap = t => t[0].toUpperCase() + t.slice(1), same = p.objL === p.objR || a === 0; const head = D.t < 0.05 ? 'Ready to fall 132 m ' + (a > 0 ? 'through air' : 'with no air at all') : S.over ? (same ? 'They landed together, after ' + f1(l.tl) + ' s, at ' + f0(l.vl) + ' m/s' : cap(name(l.tl < r.tl ? p.objL : p.objR)) + ' landed first, after ' + f1(Math.min(l.tl, r.tl)) + ' s; ' + name(l.tl < r.tl ? p.objR : p.objL) + ' took ' + f1(Math.max(l.tl, r.tl)) + ' s') : r.land ? cap(name(p.objL)) + ' is still falling, at ' + f1(l.v) + ' m/s' : r.a < 0.05 * DROP.g[p.place] && a > 0 ? cap(name(p.objR)) + ' falls at a steady ' + f1(r.v) + ' m/s: it gains almost nothing now' : 'After ' + f1(D.t) + ' s: ' + (l.land ? 'landed' : f1(l.v) + ' m/s') + ' on the left, ' + f1(r.v) + ' m/s on the right';
    K0.header(g, head, (nar ? 'shaft 4 × too wide, falling things 30 × too big · ' : '') + 'orange step: the speed gained in one second, its acceleration · shaft 4 times too wide, falling things about 30 times too big · ' + (D.t > 6 ? 'a little faster than life' : 'half speed') + (p.place === 'earth' ? '' : ' · on ' + WHERE[p.place] + ', imagined'));
  }

  /* ---------------- 7 · the night road ---------------- metres, true size. The tree is drawn at x = p.tree; the model counts from where it is first seen */
  const LA = 2.3, LB_ = -2.3;
  function drawBrake(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), C = S.C, off = -C.start, sb = stopping(p.mph, p.react, p.road), sa = stopping(20, p.react, p.road), reach = Math.min(p.tree + 60, Math.max(p.tree, off + sb.total, 40)), len = Math.ceil((reach + 40) / 40) * 40, lit = BRAKE.light[p.lights];
    const sc = G.scene(S, ['brake', len, p.road, Math.round(reach / 8)].join('|'), K => {
      const T = K.T; A.dome(K, { r: 1500, low: '#141D31', high: '#04060C', glow: '#5F74A0', sun: [0.5, 0.5, 0.5], stars: 1 }); const rd = A.road(K, { len: len + 90 }); if (p.road !== 'dry') { rd.top.material.roughness = p.road === 'wet' ? 0.18 : 0.10; rd.top.material.color.set(p.road === 'wet' ? '#9AA2AC' : '#C9D8E6'); rd.top.material.clearcoat = 0.8; rd.top.material.clearcoatRoughness = 0.12; rd.top.material.bumpScale = p.road === 'wet' ? 0.5 : 0.15; }
      const cars = [A.car(K, { colour: '#D9A521', plate: 'A 20' }), A.car(K, { colour: '#2F6FB5', plate: 'B' })], bk = A.bake(K, cars[0], { min: 0.18 }), gh = [A.ghosts(K, 40, bk, '#FFE1A0', { alpha: 0.4 }), A.ghosts(K, 40, bk, '#A9D4FF', { alpha: 0.4 })], tree = A.log(K, {});
      const beamT = A.pic(K, 'beam', 512, 128, (x, w, h) => { const im = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i / w, v = (j / h - 0.5) * 2, e = 0.24 + 0.76 * Math.min(1, u * 1.5), a = Math.pow(clamp(1 - Math.abs(v) / e, 0, 1), 0.7) * Math.min(1, u * 14) * (1 - Math.pow(u, 7)) * (0.92 - 0.42 * u), q = (j * w + i) * 4; im.data[q] = 255; im.data[q + 1] = 244; im.data[q + 2] = 214; im.data[q + 3] = 255 * a; } x.putImageData(im, 0, 0); });
      const beam = [LA, LB_].map(() => { const m = new T.Mesh(new T.PlaneGeometry(1, 1).translate(0.5, 0, 0), new T.MeshBasicMaterial({ map: beamT, transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); m.renderOrder = 2; K.root.add(m); return m; }), spots = [0, 1].map(() => { const l = new T.SpotLight('#FFF2D0', 900, 0, 0.30, 0.6, 1.6), t = new T.Object3D(); K.root.add(l, t); l.target = t; return l; });
      const paint = c => { const m = new T.Mesh(new T.PlaneGeometry(1, 2.5).translate(0.5, 0, 0), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.86, depthWrite: false, toneMapped: false })); m.renderOrder = 3; K.root.add(m); return m; }, am = [paint('#FFB02E'), paint('#FFB02E')], re = [paint('#FF3B2F'), paint('#FF3B2F')], more = paint('#B0392F'), cut = K.swarm(14, new T.BoxGeometry(0.22, 2.7, 0.02), 'glow', { cast: false, receive: false, m: { color: '#FFFFFF' }, order: 4 });
      const vv = [0, 1].map(() => K.arrow(GO, 0.16)), aa = [0, 1].map(() => K.arrow(AC, 0.16)); for (let x = 0; x <= len + 40; x += 20) { const s = K.group({ at: [x, 6.9, 0], rot: [0, 0, -0.66] }); for (const e of [-1.2, 1.2]) K.rod([e, 0.08, 0], [e, 0.08, 2.0], 0.05, 'steel', { in: s }); K.box([3.5, 0.08, 1.55], 'matt', { in: s, at: [0, 0.05, 2.5], bevel: 0.03, m: { color: '#143A5C' } }); A.words(K, 3.3, 1.4, x + ' m', { in: s, at: [0, -0.02, 2.5], rot: [Math.PI / 2, 0, 0], glow: true, px: 256, back: '#143A5C' }); } cars.forEach(c => K.lamp('#C8D6FF', 7, { in: c, at: [-3.4, -2.6, 3.2], range: 10 }));
      const mB = A.bigMeter(K, 'CAR B', 1, { rot: [0, 0, -0.75] }), mR = A.bigMeter(K, 'B’S BRAKING', 1, { rot: [0, 0, -0.75] }); const hitT = K.screen(6.4, 2.0, { at: [0, LB_, 2.6], rot: [Math.PI / 2, 0, 0], px: 512, clear: true, side: T.DoubleSide });
      return s => {
        const q = s.p, C = s.C, off = -C.start, L1 = BRAKE.light[q.lights]; tree.position.set(q.tree + 0.45, 0, 0);
        [C.a, C.b].forEach((o, i) => { const y = i ? LB_ : LA, x = o.x + off; cars[i].position.set(o.phase === 'hit' ? x - 0.75 : x, y, 0); cars[i].roll(x); cars[i].brake(o.phase === 'brake'); beam[i].position.set(x + 0.2, y, 0.03); beam[i].scale.set(Math.max(0.5, Math.min(L1, q.tree - 0.2 - x)), q.lights === 'low' ? 9 : 13, 1); spots[i].position.set(x - 0.2, y, 0.75); spots[i].target.position.set(x + 26, y, 0.5);
          const bite = Math.min(C.tree, o.x1), e = Math.min(o.x, bite); am[i].position.set(o.x0 + off, y, 0.022); am[i].visible = e > o.x0 + 0.02 && o.phase !== 'cruise'; am[i].scale.x = Math.max(0.001, e - o.x0); re[i].position.set(o.x1 + off, y, 0.024); re[i].visible = o.x > o.x1 + 0.02; re[i].scale.x = Math.max(0.001, o.x - o.x1);
          vv[i].set([x + 0.3, y, 1.9], [x + 0.3 + o.v * 0.38, y, 1.9]); aa[i].set([x - 2, y, 2.25], [x - 2 + (o.phase === 'brake' ? o.a * 0.7 : 0), y, 2.25]); let k = 0; s.gh.forEach((h, j) => { if (h[i] != null && k < 40 && h[i] < o.x - 1.4) gh[i].put(k++, h[i] + off, y, 0, 0, 0.995); }); gh[i].done(k); });
        const need = stopping(q.mph, q.react, q.road), g0 = Math.max(C.b.x1, C.tree); more.visible = C.b.phase === 'hit'; more.position.set(g0 + off + 0.9, LB_, 0.023); more.scale.x = Math.max(0.001, Math.min(need.total + C.b.x0, C.tree + 58) - g0 - 0.9); const A1 = stopping(20, q.react, q.road).brake; let n = 0; if (C.b.x > C.b.x1) for (let k = 0; k <= 12; k++) { const X = C.b.x1 + k * A1; if (X <= C.b.x + 0.01) cut.at(n++, X + off, LB_, 0.04); } cut.done(n);
        const W = s.fW || 60, x0 = s.fL || 0; mB.scale.setScalar(W * 0.95); mR.scale.setScalar(W * 0.95); mB.position.set(x0 + W * 0.13, -W * 0.20 - 4, 0); mR.position.set(x0 + W * 0.13 + W * 0.086, -W * 0.20 - 4 - W * 0.082, 0); mB.show(f0(C.b.v / MPH), 'mph', CB, { cruise: 'driving', react: 'driver reacting', brake: 'brakes on', stop: 'stopped', hit: 'hit the tree' }[C.b.phase]); mR.show(f0(Math.max(0, C.b.x - C.b.x1)), 'm', '#FF8A7A', 'brakes on until now'); hitT.visible = C.b.hitV != null; if (hitT.visible) { { const k = clamp((s.fW || 60) / 44, 1, 3.2); hitT.scale.setScalar(k); hitT.position.set(q.tree + 1.5, LB_ - 1.2 * k, 2.6 + 2.0 * k); } hitT.rotation.y = 0; hitT.paint(f0(C.b.hitV / MPH), (x, w, h) => { x.fillStyle = '#C2211A'; x.beginPath(); x.roundRect(0, 0, w, h, 30); x.fill(); x.fillStyle = '#FFFFFF'; x.font = '800 ' + h * 0.62 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('HIT at ' + f0(C.b.hitV / MPH) + ' mph', w / 2, h * 0.54, w * 0.90); }); }
      };
    }, { radius: Math.max(40, reach * 0.62), focus: [reach / 2, 0, 0], env: 0.13, key: 0.42, rim: 0.3, keyColour: '#AFC4FF', light: [0.5, -0.6, 0.8], refit: true, frame: [[-5, -4, 0], [reach, 4, 1]], view: { theta: HOME.brake[0], phi: HOME.brake[1] } });
    if (sc) { /* the whole road first; then B and what its light can reach; at the end the metres it still needed */
      const b = C.b, bx = b.x + off, e = soft(C.t / 1.1), x0 = lerp(-5.5, b.phase === 'cruise' || b.x0 + off > bx ? bx - 7 : b.x0 + off - 7, e), xe = lerp(p.tree + 6, Math.min(p.tree + 6, bx + lit + 6), e), more = b.phase === 'hit' ? soft(since(S) / 1.2) * clamp(sb.total + b.x0 - C.tree, 0, 58) : 0; S.fL = x0; S.fW = xe + more - x0; sc.o.frame = [[x0, -4.2, 0], [xe + more, 4.2, 1.5]]; }
    G.draw(g, S, sc, { bg: '#04060B' });
    const nar = phone(g), b = C.b, a = C.a, LB = [], X = x => x + off; if (b.x > b.x1 + 2) LB.push({ at: [X((b.x1 + b.x) / 2), LB_ - 1.2, 0], text: 'B braking: ' + f0(b.x - b.x1) + ' m', colour: '#FF8A7A', side: 'b' }); if (b.phase !== 'cruise' && Math.min(b.x, b.x1) - b.x0 > 3) LB.push({ at: [X((b.x0 + Math.min(b.x, b.x1)) / 2), LB_ - 1.2, 0], text: (nar ? '' : 'B reacting: ') + f0(Math.min(b.x, b.x1) - b.x0) + ' m', colour: AMB, side: 'b' });
    if (a.x > a.x1 + 1.5) LB.push({ at: [X((a.x1 + a.x) / 2), LA + 1.2, 0], text: 'A braking: ' + f0(a.x - a.x1) + ' m', colour: '#FF8A7A', side: 't' }); if (!nar) LB.push({ at: [X(a.x) - 2, LA, 1.5], text: a.t1 != null ? (a.phase === 'hit' ? 'A hit it too' : 'A has stopped') : 'A: ' + f0(a.v / MPH) + ' mph', colour: '#FFE1A0', side: 't' }, { at: [X(b.x) - 2, LB_, 1.5], text: b.t1 != null ? '' : 'B: ' + f0(b.v / MPH) + ' mph', colour: CB, side: 't' }); if (!nar && b.phase === 'cruise') LB.push({ at: [X(b.x) + lit, LB_ - 1, 0], text: 'end of the light, ' + lit + ' m ahead', side: 'b', colour: '#FFF2D0' }); if (!nar && S.over && p.tree > lit && !C.pressed) LB.push({ at: [X(0), LB_ - 1.2, 0], text: 'first seen from here', side: 'l', colour: '#FFF2D0' });
    if (b.phase === 'hit' && sb.total + b.x0 - C.tree > 1) LB.push({ at: [X(Math.min(sb.total + b.x0, C.tree + 50) * 0.5 + C.tree * 0.5), LB_ - 1.2, 0], text: (nar ? '' : 'still needed: ') + f0(sb.total + b.x0 - C.tree) + ' m' + (sb.total + b.x0 > C.tree + 58 ? ' →' : ''), colour: '#FF8A7A', side: 'b' });
    G.labels(g, S, LB); G.handle(g, S, [p.tree + 0.4, LA + 2.6, 0.9], 'tree', { r: 15 }); if (C.t < 0.05) G.handle(g, S, [X(b.x) + 0.3 + p.mph * MPH * 0.38, LB_, 1.9], 'mph'); if (S.tap && b.phase === 'cruise' && C.t > 0.2) { G.handle(g, S, [X(b.x) - 2, LB_ - 1.1, 0.6], 'pedal', { r: 17 }); }
    const head = !S.over ? (C.t < 0.05 ? 'Car A at 20 mph, car B at ' + p.mph + ' mph, and a tree across the road' : b.phase === 'cruise' ? 'The tree is ' + f0(C.tree - b.x) + ' m ahead of B, still in the dark' + (S.tap ? '. Tap the ring on B to brake' : '') : b.phase === 'react' ? (C.pressed ? 'You called “brake”: the driver is still reacting' : 'B’s driver has seen it and is still reacting: no brakes yet') : b.phase === 'brake' ? 'Car B loses ' + (BRAKE.a[p.road] / MPH < 9.95 ? f1(BRAKE.a[p.road] / MPH) : f0(BRAKE.a[p.road] / MPH)) + ' mph each second: now ' + f0(b.v / MPH) + ' mph' : (b.phase === 'hit' ? 'Car B has hit the tree' : 'Car B has stopped') + '. A is still braking') : b.phase === 'hit' ? 'B hits the tree at ' + f0(b.hitV / MPH) + ' mph: ' + (C.pressed ? 'even braking early, it needed ' + f0(sb.total) + ' m and had ' + f0(C.tree - b.x0) + ' m' : 'it needed ' + f0(sb.total) + ' m and ' + (p.tree > lit ? 'could see ' : 'had ') + f0(C.tree) + ' m') : C.pressed ? 'B stopped, because you knew where the tree was. Its driver could not see it yet' : 'B stops in ' + f0(sb.total) + ' m: ' + f0(sb.think) + ' m reacting + ' + f0(sb.brake) + ' m braking. ' + (C.a.phase === 'hit' ? 'A hit the tree too' : 'A brakes in ' + f0(sa.brake) + ' m');
    K0.header(g, head, 'green: velocity · orange: velocity lost each second (deceleration) · white marks: A’s braking distance, laid end to end · ' + (C.t > 5 ? '1.2 times' : '0.4 of') + ' real speed · ' + { dry: 'dry road', wet: 'wet road', ice: 'ice' }[p.road]);
  }
  function drawStage(S, g) {
    ({ rover: drawRover, ribbon: drawRibbon, frames: drawFrames, pass: drawPass, area: drawArea, drop: drawDrop, brake: drawBrake })[S.p.setup](S, g);
    plate(g, ({ rover: () => 250, ribbon: () => 5, frames: () => 0, pass: () => S.V.you.t1 != null || S.V.ghost.t1 != null ? 24 : 8, area: () => 3, drop: () => S.D.t > 6 ? 1.2 : 0.5, brake: () => S.C.t > 5 ? 1.2 : 0.4 })[S.p.setup]());
  }

  function onDrag(S, e) {
    const p = S.p, set = (k, v) => { if (p[k] !== v) { p[k] = v; setup(S); return true; } }; if (e.phase === 'start') { S.pull = 0; S.v0 = Object.assign({}, p); if (e.id === 'pedal' && S.tap && S.C && S.C.b.phase === 'cruise') { brakePress(S.C, p); S.C.pressed = true; } return; } if (e.phase !== 'move') return;
    if (/^a[123]$/.test(e.id)) { const x = p[e.id + 'x'], y = p[e.id + 'y'], q = onPlane(S, e, [0, 0, marsZ(x, y) + 7], [1, 0, 0], [0, 1, 0], x, y), n = Math.round(clamp(q[0], -5, 115)), m = Math.round(clamp(q[1], -42, 85)); if (n !== x || m !== y) { p[e.id + 'x'] = n; p[e.id + 'y'] = m; setup(S); } }
    if (e.id === 'peel') { S.pull += Math.hypot(e.dx, e.dy) * (e.dy < 0 || e.dx > 0 ? 1 : -1); p.peel = Math.round(clamp(S.v0.peel + S.pull * 0.7, 0, 100)); }
    if (e.id === 'lift') { const z = Math.round(clamp(onPlane(S, e, [0, CY - 0.13, 0], [1, 0, 0], [0, 0, 1], 0, p.hand * 0.01)[1] * 100, 0, 326)); if (p.mode !== 'hand') { p.mode = 'hand'; setup(S); } p.hand = z; }
    if (e.id === 'pop') { const X = S.over ? S.B.Xt : -p.vt * Math.max(0, S.pre), q = onPlane(S, e, [X, PY, MZ + 0.05], [1, 0, 0], [0, 0, 1], p.along * 0.2, p.pop * 0.2), a = Math.round(clamp(q[0] / 0.2, -15, 15) * 2) / 2, u = Math.round(clamp(q[1] / 0.2, 2, 5) * 10) / 10; if (a !== p.along || u !== p.pop) { p.along = a; p.pop = u; setup(S); } }
    if (e.id === 'ghost') { S.pull += e.dx - e.dy; set('ghost', Math.round(clamp(S.v0.ghost + S.pull * 0.03, 2, 25) * 2) / 2); }
    if (/^c[0-3]$/.test(e.id)) { const i = +e.id[1], [ax, az, au] = areaAt(S.nar), q = onPlane(S, e, [ax + i * 20 * secAt(S.nar), CY - 0.11, az], [1, 0, 0], [0, 0, 1], 0, p[e.id] * au); set(e.id, Math.round(clamp(q[1] / au, -5, 5) * 2) / 2); }
    if (e.id === 'deck') p.deck = Math.round(clamp(onPlane(S, e, [0.52, CY - 0.18, 0], [1, 0, 0], [0, 0, 1], 0, p.deck * 0.01)[1] * 100, 40, 200) / 10) * 10;
    if (e.id === 'gate') { const v = Math.round(clamp(-onPlane(S, e, [13, 0, 0], [1, 0, 0], [0, 0, 1], 0, -p.gate)[1], 1, 131)); if (v !== p.gate) { p.gate = v; setup(S); } }
    if (e.id === 'air') { S.pull += e.dx - e.dy; set('air', Math.round(clamp(S.v0.air + S.pull * 0.7, 0, 100) / 5) * 5); }
    if (e.id === 'tree') { const v = Math.round(clamp(onPlane(S, e, [0, LA + 2.6, 0.9], [1, 0, 0], [0, 1, 0], p.tree, 0)[0], 20, 150)); set('tree', v); }
    if (e.id === 'mph') { const v = onPlane(S, e, [S.C.b.x - S.C.start + 0.3, LB_, 1.9], [1, 0, 0], [0, 1, 0], p.mph * MPH * 0.38, 0)[0] / 0.38 / MPH; set('mph', Math.round(clamp(v, 30, 70))); }
  }
  function onPointer(S, x, y, down, type) { if (type === 'pointerdown' && kit()) kit().chipHit(S, x, y); }

  /* ============================================================
     GRAPHS, READOUTS, WORDS
     ============================================================ */
  const waits = (g, text) => { const c = g.ctx; c.clearRect(0, 0, g.w, g.h); c.save(); c.fillStyle = g.theme['text-2']; c.font = '500 13px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, g.w / 2, g.h / 2, g.w - 24); c.restore(); };
  const f0m = v => f0(v).replace('-', '−'), f1m = v => num(v);
  function plot1(S, g) {
    const p = S.p, K = kit(), H = S.hist, end = H[H.length - 1];
    if (p.setup === 'rover') {
      const k = K.plotKey(g, [{ c: CA, label: 'A: distance driven' }, { c: CB, label: 'B: distance driven' }, { c: CA, label: 'A: displacement', dash: [4, 3] }, { c: CB, label: 'B: displacement', dash: [4, 3] }]), ym = Math.max(100, end[1], end[3]) * 1.1, P = g.Plot({ xmin: 0, xmax: Math.max(20, end[0] / 60 * 1.05), ymin: 0, ymax: ym, pad: { t: k.t }, xlabel: 'minutes of driving', ylabel: 'metres', xfmt: f0m, yfmt: f0m }).frame();
      P.clip(() => { P.line(H.map(q => [q[0] / 60, q[1]]), CA, 2.4); P.line(H.map(q => [q[0] / 60, q[3]]), CB, 2.4); P.line(H.map(q => [q[0] / 60, q[2]]), CA, 1.8, [4, 3]); P.line(H.map(q => [q[0] / 60, q[4]]), CB, 1.8, [4, 3]); }); k.draw(P);
    } else if (p.setup === 'ribbon' || p.setup === 'area') {
      const T = p.setup === 'area' ? 60 : Math.max(90, end[0]), P = g.Plot({ xmin: 0, xmax: T, ymin: 0, ymax: p.setup === 'area' ? Math.max(200, p.deck + 20, end[1] + 20) : 326, xlabel: 'seconds', ylabel: 'height, m', xfmt: f0m, yfmt: f0m }).frame();
      P.clip(() => { if (p.setup === 'area') { P.hline(p.deck, 'rgba(255,211,107,.6)', [4, 3]); P.tag(1, p.deck, 'deck', '#FFD36B', 'left', -8); } P.line(H.map(q => [q[0], q[1]]), '#FFD98A', 2.6); P.dot(end[0], end[1], 4, '#FFD98A', '#0B0F18'); });
    } else if (p.setup === 'frames') {
      if (H.length < 3) return waits(g, 'The two paths are drawn here as the ball flies'); const X = H.flatMap(q => [q[1], q[2]]), a = Math.min(-0.5, ...X), b = Math.max(0.5, ...X), d = (b - a) * 0.06, k = K.plotKey(g, [{ c: BLU, label: 'seen from the seat' }, { c: AMB, label: 'seen from the platform' }]), P = g.Plot({ xmin: a - d, xmax: b + d, ymin: Math.min(0, ...H.map(q => q[3])) * 1.05, ymax: 1.3, pad: { t: k.t }, xlabel: 'metres along', ylabel: 'metres above the cup', xfmt: f1m, yfmt: f1m }).frame();
      P.clip(() => { P.line(H.map(q => [q[2], q[3]]), AMB, 2.4); P.line(H.map(q => [q[1], q[3]]), BLU, 2.4); }); k.draw(P);
    } else if (p.setup === 'pass') {
      const k = K.plotKey(g, [{ c: '#FFB07A', label: 'you' }, { c: '#8FDCFF', label: 'the ghost' }]), P = g.Plot({ xmin: 0, xmax: Math.max(40, end[0] * 1.05), ymin: 0, ymax: 1050, pad: { t: k.t }, xlabel: 'seconds', ylabel: 'metres of road', xfmt: f0m, yfmt: f0m }).frame(); P.clip(() => { P.hline(500, 'rgba(255,211,107,.4)', [3, 3]); P.tag(1, 500, 'the top', '#FFD36B', 'left', -8); P.line(H.map(q => [q[0], q[1]]), '#FFB07A', 2.4); P.line(H.map(q => [q[0], q[2]]), '#8FDCFF', 2.4); }); k.draw(P);
    } else if (p.setup === 'drop') {
      const k = K.plotKey(g, [{ c: '#C9A2FF', label: 'left: ' + OBJ[p.objL] }, { c: CB, label: 'right: ' + OBJ[p.objR] }]), ym = Math.max(10, ...H.map(q => Math.max(q[1] || 0, q[2] || 0))) * 1.12, P = g.Plot({ xmin: 0, xmax: Math.max(3, end[0] * 1.05), ymin: 0, ymax: ym, pad: { t: k.t }, xlabel: 'seconds', ylabel: 'speed, m/s', xfmt: f1m, yfmt: f0m }).frame(); P.clip(() => { P.line(H.filter(q => q[1] != null).map(q => [q[0], q[1]]), '#C9A2FF', 2.6); P.line(H.filter(q => q[2] != null).map(q => [q[0], q[2]]), CB, 2.4, p.objL === p.objR || airOf(p) === 0 ? [6, 5] : null); }); k.draw(P);
    } else {
      const k = K.plotKey(g, [{ c: '#FFD061', label: 'car A' }, { c: CB, label: 'car B' }]), P = g.Plot({ xmin: 0, xmax: Math.max(3, end[0] * 1.05), ymin: 0, ymax: p.mph * MPH * 1.12, pad: { t: k.t }, xlabel: 'seconds', ylabel: 'velocity, m/s', xfmt: f1m, yfmt: f0m }).frame(); P.clip(() => { P.line(H.map(q => [q[0], q[1]]), '#FFD061', 2.4); P.line(H.map(q => [q[0], q[2]]), CB, 2.4); }); k.draw(P);
    }
  }
  function plot2(S, g) {
    const p = S.p, K = kit(), H = S.hist, end = H[H.length - 1];
    if (p.setup === 'rover') {
      const q = H.filter(h => h[5] != null), deg = h => { let d = h * 180 / Math.PI; while (d > 180) d -= 360; while (d < -180) d += 360; return d; }; if (q.length < 3) return waits(g, 'A’s speed and direction are drawn here as it drives');
      const k = K.plotKey(g, [{ c: GO, label: 'A’s direction' }, { c: '#E7EDFB', label: 'A’s speed: ' + num(p.rv) + ' cm/s, a level line', dash: [4, 3] }]), P = g.Plot({ xmin: 0, xmax: Math.max(20, end[0] / 60 * 1.05), ymin: -180, ymax: 180, pad: { t: k.t }, xlabel: 'minutes of driving', ylabel: 'A is heading', xfmt: f0m, yticks: [-180, -90, 0, 90, 180], yfmt: v => ({ '-180': 'west', '-90': 'south', 0: 'east', 90: 'north', 180: 'west' })[v] || '' }).frame(); const seg = [[]]; q.forEach(h => { const d = deg(h[5]), l = seg[seg.length - 1]; if (l.length && Math.abs(l[l.length - 1][1] - d) > 200) seg.push([]); seg[seg.length - 1].push([h[0] / 60, d]); }); P.clip(() => { P.hline(140, '#E7EDFB', [4, 3]); seg.forEach(l => P.line(l, GO, 2.4)); }); k.draw(P);
    } else if (p.setup === 'ribbon' || p.setup === 'area') {
      const T = p.setup === 'area' ? 60 : Math.max(90, end[0]), P = g.Plot({ xmin: 0, xmax: T, ymin: -5.6, ymax: 5.6, xlabel: 'seconds', ylabel: 'velocity, m/s', xfmt: f0m, yticks: [-5, -2.5, 0, 2.5, 5], yfmt: v => sg(v).replace('.0', '') }).frame(); const L2 = p.setup === 'area' ? Array.from({ length: 61 }, (_, i) => [i, areaV(p, i)]) : H.map(q => [q[0], q[2]]);
      P.clip(() => { if (p.setup === 'area') { const D = L2.filter(q => q[0] <= S.L.t); P.area(D.map(q => [q[0], Math.max(0, q[1])]), 0, 'rgba(79,217,196,.40)'); P.area(D.map(q => [q[0], Math.min(0, q[1])]), 0, 'rgba(255,109,109,.40)'); P.vline(S.L.t, 'rgba(255,255,255,.6)'); } P.hline(0, 'rgba(231,237,251,.5)'); P.line(L2, GO, 2.6); });
    } else if (p.setup === 'frames') {
      if (!S.over) return waits(g, 'After the flight: what the driver does to the landing place'); const key = [p.vt, p.pop, p.along].join(); if (!S.dv || S.dv.key !== key) { const a = []; for (let d = -0.7; d <= 0.7001; d += 0.1) a.push([d, popEnd(Object.assign({}, p, { drv: Math.abs(d) < 1e-9 ? 0 : d })).x * 100]); S.dv = { key, a }; } const Y = S.dv.a.map(q => q[1]), a = Math.min(-10, ...Y), b = Math.max(10, ...Y), d = (b - a) * 0.1, P = g.Plot({ xmin: -0.75, xmax: 0.75, ymin: a - d, ymax: b + d, xlabel: 'train’s change of speed, m/s each second', ylabel: 'lands ahead of the cup, cm', xfmt: v => sg(v), yfmt: f0m }).frame(); P.clip(() => { P.hline(0, 'rgba(255,211,107,.5)', [4, 3]); P.tag(-0.7, 0, 'the cup', '#FFD36B', 'left', -8); P.line(S.dv.a, AMB, 2.4); P.dot(p.drv, S.B.xl * 100, 5, '#FFFFFF', '#0B0F18'); });
    } else if (p.setup === 'pass') {
      if (!S.over) return waits(g, 'After the race: how the way down changes your average'); const a = []; for (let v = 0.5; v <= 25; v += 0.5) a.push([v, passAvg(Object.assign({}, p, { down: v }))]); const ym = Math.max(12, ...a.map(q => q[1])) * 1.15, P = g.Plot({ xmin: 0, xmax: 25, ymin: 0, ymax: ym, xlabel: 'speed on the way down, m/s', ylabel: 'average speed, m/s', xfmt: f0m, yfmt: f0m }).frame(); P.clip(() => { P.line(a, '#FFB07A', 2.4); P.line([[0, p.up / 2], [25, (p.up + 25) / 2]], '#8E9CC0', 1.6, [4, 3]); P.tag(3, (p.up + 3) / 2, 'middle of the two speeds', '#A9B6D3', 'left', -12); P.dot(p.down, passAvg(p), 5, '#FFFFFF', '#0B0F18'); });
    } else if (p.setup === 'drop') {
      const D = S.D, n = Math.max(D.l.sec.length, D.r.sec.length) - 1; if (n < 1) return waits(g, 'The speed gained in each second is drawn here'); const G2 = o => o.sec.slice(1).map((v, i) => v - o.sec[i]), a = G2(D.l), b = G2(D.r), k = K.plotKey(g, [{ c: '#C9A2FF', box: true, label: 'left' }, { c: CB, box: true, label: 'right' }]), m = Math.max(5, n), P = g.Plot({ xmin: 0.4, xmax: m + 0.6, ymin: 0, ymax: DROP.g[p.place] * 1.15, pad: { t: k.t }, xlabel: 'which second of the fall', ylabel: 'speed gained, m/s', xticks: Array.from({ length: m }, (_, i) => i + 1).filter(v => m < 10 || v % 2), xfmt: f0m, yfmt: f1m }).frame(); P.clip(() => { a.forEach((v, i) => P.bar(i + 0.8, v, 0.18, 0, '#C9A2FF')); b.forEach((v, i) => P.bar(i + 1.2, v, 0.18, 0, CB)); }); k.draw(P);
    } else {
      if (!S.over) return waits(g, 'After the stop: braking distance at every speed'); const c = v => stopping(v, p.react, p.road).brake, a = []; for (let v = 0; v <= 72; v += 2) a.push([v, c(v)]); const P = g.Plot({ xmin: 0, xmax: 72, ymin: 0, ymax: c(72), xlabel: 'speed, mph', ylabel: 'braking distance, m', xfmt: f0m, yfmt: f0m }).frame(); P.clip(() => { P.line(a, '#FF8A7A', 2.6); P.dot(20, c(20), 5, '#FFD061', '#0B0F18'); P.tag(20, c(20), 'A', '#FFD061', 'left', -10); P.dot(p.mph, c(p.mph), 5, CB, '#0B0F18'); P.tag(p.mph, c(p.mph), 'B', CB, 'right', -10); });
    }
  }
  function readouts(S) {
    const p = S.p, q = '?', r = (label, value, unit, hint, flag) => ({ label, value: String(value), unit: value === q ? '' : unit, hint, flag });
    if (p.setup === 'rover') { const a = S.R.a, b = S.R.b; return [r('A has driven', f0(a.s), 'm', 'road laid: ' + f0(roadA(p).len) + ' m', 'accent'), r('A’s displacement', f0(a.disp), 'm', 'straight from the lander'), r('B has driven', f0(b.s), 'm', 'road: 130 m'), r('B’s displacement', f0(b.disp), 'm', 'straight from the lander'), r('Speed of both', num(p.rv), 'cm/s', 'the same all the way'), r('Driving time', clock(S.R.t), '', (p.trip === 'back' ? 'there and back, ' : 'one way, ') + 'sunset after ' + num2(p.sun) + ' h')]; }
    if (p.setup === 'ribbon') { const E = S.L, at = k => { const m = E.t > 30 * k + 29.6 && legMark(S.hist, k); return m ? sg(m.v) : q; }; return [r('Height', f0(E.z), 'm', 'of 326 m', 'accent'), r('Velocity', sg(E.v), 'm/s', 'up is +'), r('Time', f0(E.t), 's')].concat(p.mode === 'prog' ? [0, 1, 2].map(k => r('Slope of leg ' + (k + 1), at(k), 'm/s', 'planned: ' + sg([p.v1, p.v2, p.v3][k]) + ' m/s')) : [r('Hand ahead by', f0(E.lag).replace('-', '−'), 'm', 'the lift cannot pass 5 m/s'), r('Steepest slope so far', f1(S.fast), 'm/s')]); }
    if (p.setup === 'frames') { const B = S.B, d = B.done; return [r('Ball, from the seat', f1((d ? B.vf : B.vx) - B.vt), 'm/s along', d ? 'as it landed' : 'forward is +'), r('Ball, from the platform', f1(d ? B.vf : B.vx), 'm/s along', d ? 'as it landed' : 'forward is +', 'accent'), r('Train', f1(B.vt), 'm/s'), r('Highest point', d ? f2(B.top) : q, 'm above the cup'), r('In the air for', d ? f2(B.tl) : q, 's'), r('Moved along the platform', d ? f1(B.Xl) : q, 'm')]; }
    if (p.setup === 'pass') { const l = legs(p), o = S.over, t = v => v === Infinity ? 'never ends' : f0(v); return [r('Climb took', S.V.t >= l.up ? t(l.up) : q, 's', '500 m at ' + num(p.up) + ' m/s'), r('Rest', num(p.rest), 's'), r('Descent took', o ? t(l.down) : q, l.down === Infinity ? '' : 's', '500 m at ' + num(p.down) + ' m/s'), r('Your average speed', o ? num2(passAvg(p)) : q, 'm/s', 'all the metres ÷ all the seconds', 'accent'), r('Ghost’s time', S.V.ghost.t1 != null ? f0(S.V.ghost.t1) : q, 's', 'steady ' + num(p.ghost) + ' m/s')]; }
    if (p.setup === 'area') { const E = S.L, k = Math.min(2, Math.floor(E.t / 20)), c = [p.c0, p.c1, p.c2, p.c3], a = (c[k + 1] - c[k]) / 20; return [r('Height', f0(E.z), 'm', 'the blocks stacked so far', 'accent'), r('Velocity on the line', sg(areaV(p, E.t)), 'm/s'), r('Acceleration', (a > 0 ? '+' : '') + num2(a), 'm/s each second', 'slope of the velocity line'), r('Blocks', num(E.z / 10), '', '10 m each'), r('Time', f0(E.t), 's of 60')]; }
    if (p.setup === 'drop') { const D = S.D, ls = o => o.sec.length > 1 ? '+' + num2(o.sec[o.sec.length - 1] - o.sec[o.sec.length - 2]) : q; return [r('Left: speed', D.l.land ? 'landed' : f1(D.l.v), D.l.land ? '' : 'm/s', OBJ[p.objL]), r('Left: gained in its last full second', ls(D.l), 'm/s'), r('Right: speed', D.r.land ? 'landed' : f1(D.r.v), D.r.land ? '' : 'm/s', OBJ[p.objR], 'accent'), r('Right: gained in its last full second', ls(D.r), 'm/s'), r('At the gate, ' + p.gate + ' m down', (D.gate.l == null ? '–' : f1(D.gate.l)) + ' and ' + (D.gate.r == null ? '–' : f1(D.gate.r)), 'm/s', 'left and right'), r('Time', f1(D.t), 's')]; }
    const C = S.C, b = C.b, s = stopping(p.mph, p.react, p.road), dn = b.x > b.x1; return [r('Car B', f0(b.v / MPH), 'mph', f1(b.v) + ' m/s', 'accent'), r('B: reaction distance', b.x >= Math.min(b.x1, C.tree) && b.phase !== 'cruise' ? f0(Math.min(b.x1, C.tree) - b.x0) : q, 'm', 'before the brakes come on'), r('B: braking distance', b.t1 != null ? (b.phase === 'hit' ? 'hit the tree' : f0(s.brake)) : q, b.phase === 'hit' ? '' : 'm', dn ? 'loses ' + num2(BRAKE.a[p.road]) + ' m/s each second' : null), r('A: braking distance', C.a.t1 != null ? (C.a.phase === 'hit' ? 'hit the tree' : f0(stopping(20, p.react, p.road).brake)) : q, C.a.phase === 'hit' ? '' : 'm', 'from 20 mph'), r('Light reaches', BRAKE.light[p.lights], 'm'), r('Tree', p.tree, 'm from the start')];
  }
  /* the run on which the student may brake: what is possible on this road, and what this run did */
  const canStop = p => stopping(p.mph, p.react, p.road).total < p.tree;
  const brakeWhy = S => { const p = S.p, C = S.C, need = f0(stopping(p.mph, p.react, p.road).total), can = canStop(p), ok = C.b.phase === 'stop'; return 'B needs ' + need + ' m to stop, reaction and braking together, and the tree is ' + p.tree + ' m from the start, so ' + (can ? 'an early call can stop it. ' : 'even a call at once comes too late. ') + (C.pressed ? 'You called with ' + f0(C.tree - C.b.x0) + ' m left' + (ok ? ' and it stopped.' : can ? ': too late this time. Reset and call sooner.' : '.') : ok ? 'It stopped without your call.' : 'You did not call, so B hit the tree' + (can ? ' this time. Reset and tap the ring on B.' : '.')); };
  const PLAIN = {
    rover: 'distance = every metre of road driven. displacement = how far, and which way, you end from where you began',
    ribbon: 'velocity = metres climbed ÷ seconds taken: the steepness of the position-time line',
    frames: 'the place you measure from is your reference frame. speed seen from the platform = speed seen in the train + speed of the train',
    pass: 'average speed = all the distance ÷ all the time, stops included',
    area: 'height gained = velocity × time, added up piece by piece: the area under the velocity line',
    drop: 'acceleration = velocity gained ÷ seconds taken: the velocity gained each second',
    brake: 'stopping distance = distance while reacting + distance while braking'
  };
  function equation(S) {
    const p = S.p;
    if (p.setup === 'rover') { const e = roverEnd(p), v = S.over; return 'distance = <i>v</i> × <i>t</i> = ' + num(p.rv) + ' cm/s × ' + f0(S.R.a.t || S.R.t) + ' s = <b>' + f0(S.R.a.s) + ' m</b>' + (v ? ', but displacement = <b>' + f0(e.a.disp) + ' m</b>' : ''); }
    if (p.setup === 'ribbon') return 'slope = Δ<i>x</i> ÷ Δ<i>t</i> &nbsp; now <b>' + sg(S.L.v) + ' m/s</b>';
    if (p.setup === 'frames') return '<i>v</i><sub>platform</sub> = <i>v</i><sub>in train</sub> + <i>v</i><sub>train</sub> = ' + num(p.along) + ' + ' + num(p.vt) + ' = <b>' + num(p.along + p.vt) + ' m/s</b> at launch';
    if (p.setup === 'pass') { const l = legs(p); return 'average = 1,000 m ÷ (500 ÷ ' + num(p.up) + ' + ' + num(p.rest) + ' + 500 ÷ ' + num(p.down) + ') s' + (S.over ? ' = <b>' + num2(passAvg(p)) + ' m/s</b>' : '') + (l.up === Infinity || l.down === Infinity ? ' (never arrives)' : ''); }
    if (p.setup === 'area') return '<i>x</i> = area = ½(<i>v</i><sub>1</sub> + <i>v</i><sub>2</sub>)<i>t</i>, piece by piece. So far <b>' + f0(S.L.z) + ' m</b>';
    if (p.setup === 'drop') return '<i>a</i> = <i>g</i>(1 − air × <i>v</i>² ÷ <i>v</i><sub>top</sub>²), <i>g</i> = ' + DROP.g[p.place] + ' m/s². Right-hand object now: <b>' + f2(S.D.r.a) + ' m/s²</b>';
    const s = stopping(p.mph, p.react, p.road); return '<i>d</i> = <i>v t</i><sub>reaction</sub> + <i>v</i>² ÷ 2<i>a</i>, with <i>v</i> = ' + f1(p.mph * MPH) + ' m/s and <i>a</i> = ' + num2(BRAKE.a[p.road]) + ' m/s²' + (S.over ? ': ' + f0(s.think) + ' + ' + f0(s.brake) + ' = <b>' + f0(s.total) + ' m</b>' : '');
  }
  const EQ_NOTE = S => ({
    rover: 'Mars’s ground and both roads are invented; the top speed, 4.2 cm/s, is that of a real rover. The ghosts’ arrows are all one length: one speed. They point different ways: a changing velocity.',
    ribbon: 'The lift is modelled on the 326 m Bailong Elevator in China, which climbs at about 5 m/s. It changes speed by at most 1 m/s each second, so the corners of its line are a little rounded.',
    frames: 'Air inside the train moves with the train, so it is left out. Gravity is 9.8 m/s². The cup’s mouth is 9 cm wide.',
    pass: 'The van is taken to change speed in no time, so that each leg has one speed. The pass is invented.',
    area: 'A piece of the line below zero counts as height taken away. The pit is at 0 m, with a spring buffer: the lift cannot go lower.',
    drop: 'The shaft is modelled on NASA’s Zero Gravity Research Facility: 132 m, about 5.2 s with the air pumped out. The shuttlecock’s top speed, 6.8 m/s, was measured; those of the two balls are estimates.',
    brake: 'Reaction 0.67 s and a loss of 6.55 m/s each second give the distances in the UK Highway Code. Wet road is taken as twice the braking distance, ice as ten times.'
  })[S.p.setup];

  /* ---------------- predict first ---------------- */
  const opt = (v, label) => ({ v, label });
  const PREDICT = {
    rover: { ask: S => { const p = S.p, e = roverEnd(p), L1 = roadA(p).len, back = p.trip === 'back', can = p.rv / 100 * p.sun * 3600; return (back ? 'Both rovers drive to the rock at ' + num(p.rv) + ' cm/s and home again, A by a road of ' + f0(L1) + ' m, B by one of 130 m. ' : 'Both rovers set out at ' + num(p.rv) + ' cm/s for the same rock. A’s road is ' + f0(L1) + ' m long, B’s is 130 m. ') + (e.a.stop === 'slope' ? 'A’s road crosses the crater, and a rover stops itself on ground that is too steep. ' : '') + (p.rv <= 0 ? '' : e.a.stop === 'sunset' || e.b.stop === 'sunset' ? 'The Sun sets after ' + num2(p.sun) + ' h: time for ' + f0(can) + ' m of driving. ' : e.a.stop === 'park' && e.b.stop === 'park' ? 'Both will be done before sunset. ' : '') + 'When they stop, which has the greater displacement from the lander?'; }, options: [opt('A', 'Rover A'), opt('B', 'Rover B'), opt('same', 'The same'), opt('zero', 'Both have zero')], about: S => [S.p.a1x, S.p.a1y, S.p.a2x, S.p.a2y, S.p.a3x, S.p.a3y, S.p.rv, S.p.sun, S.p.trip].join(),
      answer: S => ANSWER(S.p, 'rover'), done: S => S.over, why: S => { const e = roverEnd(S.p), w = ANSWER(S.p, 'rover'); return S.p.rv <= 0 ? 'Neither rover moved.' : w === 'same' && !(e.a.stop === 'park' && e.b.stop === 'park') ? 'By chance both were about ' + f0(e.a.disp) + ' m from the lander when they stopped.' : w === 'same' ? 'Displacement is the straight line from start to finish. A drove ' + f0(e.a.s) + ' m and B ' + f0(e.b.s) + ' m, but both ended ' + f0(e.a.disp) + ' m from the lander, in the same direction.' : w === 'zero' ? 'Both ended where they began. However far a rover drives, coming home brings its displacement back to 0.' : 'A stopped ' + f0(e.a.disp) + ' m from the lander and B ' + f0(e.b.disp) + ' m. Only the straight line from start to finish counts, not the metres driven.'; } },
    ribbon: { ask: S => S.p.mode === 'hand' ? 'You drive the lift by hand, and it draws its height against time. Could you make the line of light stand straight up?' : 'Leg 1: ' + sg(S.p.v1) + ' m/s. Leg 2: ' + sg(S.p.v2) + ' m/s. Leg 3: ' + sg(S.p.v3) + ' m/s, each for 30 s. The lift starts at the bottom, at 0 m. Where will the line of light be steepest?', options: S => S.p.mode === 'hand' ? [opt('yes', 'Yes, if I pull fast enough'), opt('no', 'No, never'), opt('stop', 'Yes, but only going down')] : [opt('l1', 'On leg 1'), opt('l2', 'On leg 2'), opt('l3', 'On leg 3'), opt('tie', 'Two or more equally steep')], about: S => S.p.mode === 'hand' ? 'hand' : [S.p.v1, S.p.v2, S.p.v3].join(), now: S => S.p.mode === 'hand' ? 'Pull the gold ring on the lift, up and down, and try.' : 'Watch the line grow.',
      answer: S => S.p.mode === 'hand' ? 'no' : ANSWER(S.p, 'ribbon'), done: S => S.p.mode === 'hand' ? S.L.t > 45 && S.fast > 2 : S.over, why: S => { if (S.p.mode === 'hand') return 'A line straight up would mean two heights at one moment. The lift takes time to climb, however hard you pull: its best is 5 m each second.'; const V = slopes(S.p).map(Math.abs), w = ANSWER(S.p, 'ribbon'); return Math.max(...V) < 0.05 ? 'No leg has a slope: the lift stood still.' : w === 'tie' ? 'Equal speeds draw equally steep lines. Up is +, down is −.' : 'Steepness is speed. On leg ' + w[1] + ' the lift moved ' + f1(V[+w[1] - 1]) + ' m each second, more than on the others. How high the line stands has nothing to do with it.'; } },
    frames: { ask: S => (S.p.vt === 0 ? S.p.drv > 0 ? 'The train is just pulling away' : 'The train is parked in the station' : 'The train runs at ' + num(S.p.vt) + ' m/s' + (S.p.drv > 0 ? ' and is gaining speed' : S.p.drv < 0 ? ' and is slowing down' : ', steady')) + '. The popper fires the ball ' + (S.p.along ? 'up at ' + num(S.p.pop) + ' m/s and ' + num(Math.abs(S.p.along)) + ' m/s ' + (S.p.along > 0 ? 'toward the front' : 'toward the back') : 'straight up at ' + num(S.p.pop) + ' m/s') + '. Where will it land?', options: [opt('behind', 'Behind the cup'), opt('cup', 'In the cup'), opt('front', 'In front of the cup'), opt('hits', 'It hits something first')], about: S => [S.p.vt, S.p.pop, S.p.along, S.p.drv].join(),
      answer: S => ANSWER(S.p, 'frames'), done: S => S.over, why: S => { const w = ANSWER(S.p, 'frames'), p = S.p; return w === 'cup' ? (p.vt > 0.5 ? 'The ball kept the train’s ' + num(p.vt) + ' m/s after it left the popper, so the cup and the ball moved along together.' : 'Nothing moved it sideways, so it came straight down.') + (p.drv && p.vt > 0.5 ? ' The train’s change of speed was too small to matter in so short a flight.' : '') : w === 'hits' ? 'It rose or flew too far for the carriage.' : p.along ? 'It was given its own speed along the train, so it moved away from the cup.' : 'The train changed its speed during the flight, and the ball kept the old one. The cup moved, not the ball.'; } },
    pass: { ask: S => 'You drive 500 m up at ' + num(S.p.up) + ' m/s' + (S.p.rest ? ', rest for ' + num(S.p.rest) + ' s' : '') + ' and 500 m down at ' + num(S.p.down) + ' m/s. The ghost does ' + num(S.p.ghost) + ' m/s all the way. Who finishes first?', options: [opt('you', 'You'), opt('ghost', 'The ghost'), opt('tie', 'Together')], about: S => [S.p.up, S.p.rest, S.p.down, S.p.ghost].join(),
      answer: S => ANSWER(S.p, 'pass'), done: S => S.over, why: S => { const t = passTime(S.p), l = legs(S.p); return t === Infinity ? 'At 0 m/s a leg never ends.' : 'You needed ' + f0(l.up) + (S.p.rest ? ' + ' + num(S.p.rest) : '') + ' + ' + f0(l.down) + ' = ' + f0(t) + ' s for 1,000 m: an average of ' + num2(passAvg(S.p)) + ' m/s' + (Math.abs(passAvg(S.p) - (S.p.up + S.p.down) / 2) < 0.02 ? '. It equals the middle of your two speeds, because each lasted the same time.' : ', not the ' + num2((S.p.up + S.p.down) / 2) + ' in the middle of your two speeds.') + (Math.abs(l.up - l.down) > 5 ? ' The slow half takes more of the clock.' : ''); } },
    area: { ask: S => 'Look at the last part of the green line. From 40 s to 60 s the velocity ' + (S.p.c2 === S.p.c3 ? 'stays at ' + sg(S.p.c2) : 'goes from ' + sg(S.p.c2) + ' to ' + sg(S.p.c3)) + ' m/s. In those 20 s the lift…', options: [opt('up', 'goes up the whole time'), opt('down', 'goes down the whole time'), opt('turn', 'changes part-way'), opt('still', 'stands still')], about: S => [S.p.c0, S.p.c1, S.p.c2, S.p.c3].join(),
      answer: S => ANSWER(S.p, 'area'), done: S => S.over, why: S => ({ up: S.p.c2 < 0 ? 'The lift was already in its pit, so it could only go up once the line was above zero.' : 'The line stayed above zero, so blocks went on arriving' + (S.p.c3 < S.p.c2 ? ', fewer each second. Falling velocity is not falling down.' : '.'), down: 'The line was below zero, so blocks were being taken away.', turn: 'The lift changed what it was doing part-way: it turned where the line crossed zero, or the pit held it.', still: S.p.c2 < 0 || S.p.c3 < 0 ? 'The line was below zero, but the lift was already in its pit, so it stood still.' : 'No area, no blocks: the height did not change.' })[ANSWER(S.p, 'area')] },
    drop: { ask: S => { const w = gained(S.p, 'r', 1); return (S.p.place === 'earth' ? S.p.air > 0 ? 'The shaft holds ' + num(S.p.air) + ' % of normal air. ' : 'The air has been pumped out. ' : 'On ' + WHERE[S.p.place] + ', with no air in the shaft, ') + (S.p.place === 'earth' ? 'In' : 'in') + ' its first second the ' + OBJ[S.p.objR] + ' on the right gains ' + f1(w) + ' m/s of speed. How much will it gain in its fourth second?'; }, options: [opt('more', 'More'), opt('same', 'The same'), opt('less', 'Less, but still plenty'), opt('none', 'Almost nothing')], about: S => [S.p.air, S.p.place, S.p.objR].join(),
      answer: S => ANSWER(S.p, 'drop'), done: S => S.D.r.sec.length > 4, why: S => { const w = gained(S.p, 'r', 4), a = ANSWER(S.p, 'drop'); return 'It gained ' + (w < 0.01 ? 'less than 0.01' : w < 0.095 ? f2(w) : f1(w)) + ' m/s in its fourth second. ' + (a === 'same' ? airOf(S.p) > 0 ? 'The air is too thin to hold this ball back much, so its steps are almost equal.' : 'With nothing to hold it back, it gains the same every second: constant acceleration.' : 'The faster it goes, the harder the air pushes back, so each step is smaller than the last. ' + (a === 'none' ? 'It is going its fastest and hardly accelerating at all.' : '')); } },
    brake: { ask: S => { const p = S.p, o = brakeOptions(p), on = { dry: 'dry road', wet: 'wet road', ice: 'icy road' }[p.road]; return S.tap && !asksRatio(p) ? 'You have seen this road, so this time you may call “brake” for B yourself, before its driver sees the tree. B does ' + p.mph + ' mph and the tree is ' + p.tree + ' m ahead. Can you stop B in time?' : asksRatio(p) ? 'On this ' + on + ' car A needs ' + f0(o.same) + ' m of braking to stop from 20 mph. Car B does ' + p.mph + ' mph with the same brakes. How long is B’s braking distance?' : 'Night, ' + (p.road === 'ice' ? 'an ' : 'a ') + on + ', and a tree across it ' + p.tree + ' m ahead. The headlights show ' + lightOf(p) + ' m of road. Car A does 20 mph, car B ' + p.mph + '. Who will stop before the tree?'; }, options: S => { const o = brakeOptions(S.p); return S.tap && !asksRatio(S.p) ? [opt('yes', 'Yes, if I call early enough'), opt('no', 'No, not on this road')] : asksRatio(S.p) ? [opt('same', 'The same, ' + f0(o.same) + ' m'), opt('double', f0(o.double) + ' m'), opt('four', f0(o.four) + ' m'), opt('none', 'It depends on how fast the driver reacts')] : [opt('both', 'Both cars'), opt('A', 'Only car A'), opt('B', 'Only car B'), opt('none', 'Neither car')]; }, about: S => [S.p.mph, S.p.road, S.p.lights, S.p.tree, S.p.react, S.tap && !asksRatio(S.p) ? 'you' : ''].join(),
      answer: S => asksRatio(S.p) ? 'four' : S.tap ? canStop(S.p) ? 'yes' : 'no' : ANSWER(S.p, 'brake'), done: S => S.over, why: S => { if (S.tap && !asksRatio(S.p)) return brakeWhy(S); const p = S.p, o = brakeOptions(p), k = o.times, clear = p.tree <= lightOf(p), a = stopping(BRAKE.mphA, p.react, p.road).total, b = stopping(p.mph, p.react, p.road).total, see = sight(p); if (asksRatio(p)) return 'B goes ' + num2(k) + ' times as fast. It takes ' + num2(k) + ' times as long to stop, and covers, on average, ' + num2(k) + ' times as much road in each second of it: ' + num2(k) + ' × ' + num2(k) + ' = ' + num2(k * k) + ' times the distance.'; const w = ANSWER(p, 'brake'); return (S.C.pressed ? 'Without your early call: ' : '') + (clear ? 'The lights showed the tree at once, ' + f0(see) + ' m ahead. A needs ' : 'From the first sight of the tree there were ' + f0(see) + ' m. A needs ') + f0(a) + ' m to stop, reaction and braking together, and B needs ' + f0(b) + ' m. ' + (w === 'none' ? 'On ' + (p.road === 'ice' ? 'ice' : 'this road') + ' even 20 mph is too fast for these lights.' : w === 'both' ? 'Both stop inside their own light.' : clear ? (p.road === 'dry' ? 'B was too fast for the room it had.' : p.road === 'wet' ? 'The wet road doubled the braking distance.' : 'Ice makes the braking distance ten times as long.') : 'B was faster than its lights could show.'); } }
  };

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const is = v => S => S.p.setup === v, R1 = true;
  /* the right answers are written first and then spread over the four places */
  const spread = Q => Q.map((q, i) => { const k = [2, 0, 3, 1, 1, 3, 0, 2][i % 8], o = q.options.slice(), a = o.shift(); o.splice(k, 0, a); return Object.assign({}, q, { options: o, answer: k }); });
  const SETUPS = [
    { value: 'rover', label: 'Two roads on Mars: distance and displacement', teaches: ['A1.1', 'A1.2'] },
    { value: 'ribbon', label: 'A lift that draws its own graph', teaches: ['A1.3'] },
    { value: 'frames', label: 'One ball, two paths: the moving train', teaches: ['A1.4'] },
    { value: 'pass', label: 'Race your own average over a mountain', teaches: ['A1.5'] },
    { value: 'area', label: 'Build a journey out of blocks', teaches: ['A2.2', 'A2.5'] },
    { value: 'drop', label: 'Fall 132 metres, with or without air', teaches: ['A2.1', 'A2.3'] },
    { value: 'brake', label: 'Can you stop inside your own headlights?', teaches: ['A2.4'] }
  ];
  const HINT = { rover: S => S.over ? S.p.peel < 60 ? 'Gold ring on A’s tracks: peel them off the sand' : 'Move a flag and drive again' : 'Gold rings: three flags lay A’s road', ribbon: () => 'Gold ring: drive the lift by hand', frames: () => 'Gold ring: aim the popper', pass: () => 'Gold ring: the ghost’s speed', area: () => 'Gold rings: the line’s corners, the deck', drop: S => S.p.place === 'earth' ? 'Gold rings: the pump’s wheel and the light gate' : 'Gold ring: the light gate', brake: S => S.C && S.tap && S.C.b.phase === 'cruise' && S.C.t > 0.2 ? 'Gold ring on B: tap it to brake now' : S.over && S.p.tree > BRAKE.light[S.p.lights] ? 'Reset, and brake for B yourself' : S.C && !S.over && S.C.t > 0.05 ? 'Gold ring: the tree' : 'Gold rings: the tree and B’s speed' };
  /* a control that moves in whole steps shows whole numbers */
  const WHOLE = C => C.map(c => Object.assign({}, c, { items: c.items.map(i => i.step >= 1 && !i.fmt && i.step % 1 === 0 ? Object.assign({}, i, { fmt: v => Math.round(v).toLocaleString('en').replace('-', '−') }) : i) }));
  L.register({
    id: 'g8a-motion-track', grade: 8, unit: '8A', topics: ['A1', 'A2'], subject: 'physics', name: 'The Motion Track', chapter: 'Motion, Forces and Collisions',
    exams: ['NGSS MS-PS2-2', 'CAST'], weight: 'Unit anchor', is3D: true, bloom: false, autoplay: true,
    stageHint: S => HINT[S.p.setup](S) + ' · drag to turn',
    predict: PREDICT, plain: S => PLAIN[S.p.setup],
    lede: 'Seven places to catch motion in the act. Lay a road on <b>Mars</b> and peel the wheel tracks off the sand. Drive a <b>glass lift</b> that writes its own graph on the sky. Toss a ball in a <b>train</b> and stand in two places at once. Race your own <b>average</b> over a mountain, stack a journey out of <b>blocks</b>, pump the air out of a <b>132 m shaft</b>, and find out if you can stop <b>inside your own headlights</b>.',
    params: preset({}),
    presets: [
      { name: 'Two roads to one rock', params: preset({}) },
      { name: 'The straightest road', params: preset({ a1x: 14, a1y: 25, a2x: 50, a2y: 39, a3x: 86, a3y: 25 }) },
      { name: 'The grand tour', params: preset({ a1x: -4, a1y: 52, a2x: 45, a2y: 84, a3x: 104, a3y: 52, sun: 3 }) },
      { name: 'There and back', params: preset({ trip: 'back', sun: 3 }) },
      { name: 'Caught by sunset', params: preset({ sun: 1 }) },
      { name: 'Straight over the crater wall', params: preset({ a1x: 25, a1y: 0, a2x: 50, a2y: 0, a3x: 75, a3y: 0 }) },
      { name: 'Three legs of a lift', params: preset({ setup: 'ribbon' }) },
      { name: 'Up, wait, down', params: preset({ setup: 'ribbon', v1: 5, v2: 0, v3: -3 }) },
      { name: 'Same speed, up and down', params: preset({ setup: 'ribbon', v1: 4, v2: 0, v3: -4 }) },
      { name: 'Drive it by hand', params: preset({ setup: 'ribbon', mode: 'hand' }) },
      { name: 'A toss in a moving train', params: preset({ setup: 'frames' }) },
      { name: 'The same toss, train parked', params: preset({ setup: 'frames', vt: 0 }) },
      { name: 'The same toss from the seat', params: preset({ setup: 'frames', stand: 'seat' }) },
      { name: 'Bullet train, 83 m/s', params: preset({ setup: 'frames', vt: 83 }) },
      { name: 'Cancel the train', params: preset({ setup: 'frames', vt: 10, along: -10 }) },
      { name: 'The driver speeds up', params: preset({ setup: 'frames', drv: 0.7, stand: 'seat' }) },
      { name: 'Up at 5, down at 15', params: preset({ setup: 'pass' }) },
      { name: 'Ten all the way', params: preset({ setup: 'pass', up: 10, down: 10 }) },
      { name: 'A long rest at the top', params: preset({ setup: 'pass', up: 10, down: 10, rest: 50 }) },
      { name: 'Climb at 5, then race down', params: preset({ setup: 'pass', down: 25 }) },
      { name: 'Aim for the deck', params: preset({ setup: 'area' }) },
      { name: 'A smooth ride to 160 m', params: preset({ setup: 'area', deck: 160 }) },
      { name: 'One steady velocity', params: preset({ setup: 'area', c0: 3, c1: 3, c2: 3, c3: 3 }) },
      { name: 'Up and back home', params: preset({ setup: 'area', c0: 4, c1: 4, c2: -4, c3: -4 }) },
      { name: 'Into the pit', params: preset({ setup: 'area', c0: 0, c1: 3, c2: -5, c3: -5 }) },
      { name: 'A shaft full of air', params: preset({ setup: 'drop' }) },
      { name: 'Pump out the air', params: preset({ setup: 'drop', air: 0 }) },
      { name: 'Half the air', params: preset({ setup: 'drop', air: 50 }) },
      { name: 'The same fall on the Moon', params: preset({ setup: 'drop', place: 'moon' }) },
      { name: 'Tennis ball', params: preset({ setup: 'drop', objR: 'tennis' }) },
      { name: 'Can you stop inside this light?', params: preset({ setup: 'brake' }) },
      { name: '20 mph against 40', params: preset({ setup: 'brake', lights: 'high', tree: 60 }) },
      { name: 'Outrun your headlights', params: preset({ setup: 'brake', mph: 65 }) },
      { name: 'Slow down to 30', params: preset({ setup: 'brake', mph: 30 }) },
      { name: 'A wet road', params: preset({ setup: 'brake', lights: 'high', road: 'wet', tree: 60 }) },
      { name: 'Black ice', params: preset({ setup: 'brake', road: 'ice', mph: 30 }) },
      { name: 'A tired driver', params: preset({ setup: 'brake', lights: 'high', react: 2, tree: 80 }) }
    ],
    controls: WHOLE([
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: R1, rebuild: true, options: SETUPS }] },
      { group: 'The rovers', when: is('rover'), items: [
        { key: 'rv', label: 'Wheel speed', min: 0, max: 4.2, step: 0.1, unit: 'cm/s', restructure: R1, fmt: v => v.toFixed(1) },
        { key: 'sun', label: 'Time before sunset', min: 0.5, max: 3, step: 0.25, unit: 'h', restructure: R1, fmt: v => num2(v) },
        { key: 'trip', type: 'select', label: 'Trip', restructure: R1, options: [{ value: 'one', label: 'to the rock' }, { value: 'back', label: 'there and back' }] }] },
      { group: 'A’s road', when: is('rover'), items: [
        { key: 'a2y', label: 'Middle flag, metres north', min: -42, max: 85, step: 1, unit: 'm', restructure: R1 },
        { key: 'peel', label: 'Pull the tracks straight', min: 0, max: 100, step: 1, unit: '%', display: true, when: S => S.over }] },
      { group: 'The lift', when: is('ribbon'), items: [
        { key: 'mode', type: 'select', label: 'Driven by', restructure: R1, options: [{ value: 'prog', label: 'a plan of three legs' }, { value: 'hand', label: 'your hand' }] },
        ...[1, 2, 3].map(k => ({ key: 'v' + k, label: 'Leg ' + k, min: -5, max: 5, step: 0.5, unit: 'm/s', restructure: R1, when: S => S.p.mode === 'prog', fmt: v => sg(v) })),
        { key: 'hand', label: 'Your hand is at', min: 0, max: 326, step: 1, unit: 'm', when: S => S.p.mode === 'hand' }] },
      { group: 'The train', when: is('frames'), items: [
        { key: 'vt', label: 'Speed of the train', min: 0, max: 83, step: 1, unit: 'm/s', restructure: R1 },
        { key: 'drv', type: 'select', label: 'The driver', restructure: R1, options: [{ value: 0, label: 'keeps a steady speed' }, { value: 0.7, label: 'speeds up, 0.7 m/s each second' }, { value: -0.7, label: 'slows down, 0.7 m/s each second' }] }] },
      { group: 'The popper', when: is('frames'), items: [
        { key: 'pop', label: 'Fires up at', min: 2, max: 5, step: 0.1, unit: 'm/s', restructure: R1, fmt: v => v.toFixed(1) },
        { key: 'along', label: 'And along the train at', min: -15, max: 15, step: 0.5, unit: 'm/s', restructure: R1, fmt: v => sg(v) }] },
      { group: 'Where you stand', when: is('frames'), items: [{ key: 'stand', type: 'select', label: 'Larger picture', display: true, options: [{ value: 'platform', label: 'from the platform' }, { value: 'seat', label: 'from the seat, riding along' }] }] },
      { group: 'Your van', when: is('pass'), items: [
        { key: 'up', label: 'Up at', min: 0, max: 20, step: 0.5, unit: 'm/s', restructure: R1, fmt: num }, { key: 'rest', label: 'Rest at the top', min: 0, max: 120, step: 5, unit: 's', restructure: R1 }, { key: 'down', label: 'Down at', min: 0, max: 25, step: 0.5, unit: 'm/s', restructure: R1, fmt: num }] },
      { group: 'The ghost van', when: is('pass'), items: [{ key: 'ghost', label: 'One steady speed', min: 2, max: 25, step: 0.5, unit: 'm/s', restructure: R1, fmt: num }] },
      { group: 'The velocity line', when: is('area'), items: [0, 1, 2, 3].map(k => ({ key: 'c' + k, label: 'At ' + k * 20 + ' s', min: -5, max: 5, step: 0.5, unit: 'm/s', restructure: R1, fmt: v => sg(v) })) },
      { group: 'The target', when: is('area'), items: [{ key: 'deck', label: 'Deck', min: 40, max: 200, step: 10, unit: 'm' }] },
      { group: 'The shaft', when: is('drop'), items: [
        { key: 'place', type: 'select', label: 'Where', restructure: R1, options: [{ value: 'earth', label: 'Earth' }, { value: 'mars', label: 'Mars, an imagined shaft' }, { value: 'moon', label: 'the Moon, an imagined shaft' }] },
        { key: 'air', label: 'Air in the shaft', min: 0, max: 100, step: 5, unit: '% of normal', restructure: R1, when: S => S.p.place === 'earth' },
        { key: 'gate', label: 'Light gate, which times what passes', min: 1, max: 131, step: 1, unit: 'm', restructure: R1 }] },
      { group: 'What falls', when: is('drop'), items: [['objL', 'Left'], ['objR', 'Right']].map(([key, label]) => ({ key, type: 'select', label, restructure: R1, options: Object.keys(OBJ).map(value => ({ value, label: OBJ[value] })) })) },
      { group: 'Car B', when: is('brake'), items: [
        { key: 'mph', label: 'Speed', min: 30, max: 70, step: 1, unit: 'mph', restructure: R1 }, { key: 'lights', type: 'select', label: 'Headlights of both cars', restructure: R1, options: [{ value: 'low', label: 'low, 30 m' }, { value: 'high', label: 'high, 107 m' }] }] },
      { group: 'Driver, road and tree', when: is('brake'), items: [
        { key: 'react', label: 'Drivers’ reaction time', min: 0.4, max: 2.5, step: 0.01, unit: 's', restructure: R1, fmt: v => v.toFixed(2) }, { key: 'road', type: 'select', label: 'Road', restructure: R1, options: [{ value: 'dry', label: 'dry' }, { value: 'wet', label: 'wet' }, { value: 'ice', label: 'black ice' }] }, { key: 'tree', label: 'Fallen tree, metres ahead', min: 20, max: 150, step: 1, unit: 'm', restructure: R1 }] }
    ]),
    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ rover: 'Driven, and displaced', ribbon: 'Height against time', frames: 'One ball, two paths', pass: 'The race', area: 'Height against time', drop: 'Speed against time', brake: 'Velocity against time' })[S.p.setup], draw: plot1 },
      { title: S => ({ rover: 'Steady speed, turning velocity', ribbon: 'Velocity against time', frames: 'When the driver changes speed', pass: 'What the way down can do', area: 'Velocity against time: the area is height', drop: 'Speed gained in each second', brake: 'Faster means much farther' })[S.p.setup], draw: plot2 }
    ],
    readouts, equation, eqNote: EQ_NOTE,
    problems: [
      { source: 'CAST pattern · distance and displacement', params: preset({}), q: 'Rover A drives 190 m of winding road to a rock 100 m due east of the lander. How many metres farther did it drive than its displacement?', predict: { label: 'Extra metres', unit: 'm', tol: 0.02 }, measure: S => { const e = roverEnd(S.p).a; return e.s - e.disp; }, working: 'Distance 190 m, displacement 100 m east. 190 − 100 = <b>90 m</b>. Displacement counts only the straight line from start to finish.' },
      { source: 'CAST pattern · there and back', params: preset({ trip: 'back', sun: 3 }), q: 'Rover B drives 130 m to the rock and 130 m home, at 4.2 cm/s all the way. How many minutes does it take? And what is its displacement at the end?', predict: { label: 'Time', unit: 'min', tol: 0.02 }, measure: S => roverEnd(S.p).b.t / 60, working: '260 m is 26,000 cm. 26,000 ÷ 4.2 = 6,190 s, and 6,190 ÷ 60 = <b>103 min</b>. Its displacement is zero: it ended where it began.' },
      { source: 'NGSS MS-PS2-2 · slope of a position-time graph', params: preset({ setup: 'ribbon', v1: 4, v2: 0, v3: -3 }), q: 'The lift’s line passes 28 m at 9 s and 76 m at 21 s. What was its velocity?', predict: { label: 'Velocity', unit: 'm/s', tol: 0.02 }, measure: S => slopes(S.p)[0], working: '76 − 28 = 48 m in 21 − 9 = 12 s. 48 ÷ 12 = <b>4 m/s</b> upward.' },
      { source: 'CAST pattern · reference frames', params: preset({ setup: 'frames', vt: 20 }), q: 'A train runs at 20 m/s. A ball popped straight up from a table is in the air for 0.82 s. How far does someone on the platform see it move along?', predict: { label: 'Along the platform', unit: 'm', tol: 0.03 }, measure: S => popEnd(S.p).X, working: 'The ball keeps the train’s 20 m/s. 20 × 0.82 = <b>16.4 m</b>. The cup moves just as far, so the ball lands in it.' },
      { source: 'CAST pattern · adding velocities', params: preset({ setup: 'frames', vt: 30, along: -1.5 }), q: 'A train goes east at 30 m/s. The popper also throws the ball at 1.5 m/s toward the back of the train. How fast does the ball go along the platform?', predict: { label: 'Seen from the platform', unit: 'm/s east', tol: 0.01 }, measure: S => S.p.vt + S.p.along, working: '30 − 1.5 = <b>28.5 m/s</b> east.' },
      { source: 'CAST pattern · average speed', params: preset({ setup: 'pass' }), q: 'You drive 500 m at 5 m/s and then 500 m at 15 m/s. What is your average speed?', predict: { label: 'Average speed', unit: 'm/s', tol: 0.02 }, measure: S => passAvg(S.p), working: '500 ÷ 5 = 100 s and 500 ÷ 15 = 33.3 s. 1,000 m ÷ 133.3 s = <b>7.5 m/s</b>. It is not 10: you spent three times as long going slowly.' },
      { source: 'CAST pattern · a stop counts', params: preset({ setup: 'pass', up: 10, down: 10, rest: 50 }), q: 'You drive 1,000 m at 10 m/s, but rest for 50 s on the way. What is your average speed?', predict: { label: 'Average speed', unit: 'm/s', tol: 0.02 }, measure: S => passAvg(S.p), working: '1,000 ÷ 10 = 100 s of driving, and 50 s of rest: 150 s. 1,000 ÷ 150 = <b>6.7 m/s</b>.' },
      { source: 'NGSS MS-PS2-2 · area under a velocity-time graph', params: preset({ setup: 'area', c0: 0, c1: 3, c2: 3, c3: 0, deck: 120 }), q: 'A lift gains speed evenly from 0 to 3 m/s in 20 s, keeps 3 m/s for 20 s, then slows evenly to 0 in 20 s. How high does it get?', predict: { label: 'Height', unit: 'm', tol: 0.02 }, measure: S => areaZ(S.p, 60), working: 'First 20 s: half of 3 × 20 = 30 m. Middle: 3 × 20 = 60 m. Last: 30 m. 30 + 60 + 30 = <b>120 m</b>.' },
      { source: 'CAST pattern · acceleration', params: preset({ setup: 'drop', air: 0 }), q: 'With no air in the shaft a ball reaches 29.4 m/s, 3 s after it is let go. How much speed does it gain each second?', predict: { label: 'Acceleration', unit: 'm/s each second', tol: 0.02 }, measure: S => dropEnd(S.p).l.sec[3] / 3, working: '29.4 ÷ 3 = <b>9.8 m/s</b> gained each second. Scientists write 9.8 m/s².' },
      { source: 'CAST pattern · slowing down', params: preset({ setup: 'brake', lights: 'high', mph: 44, tree: 100 }), q: 'A car at 19.7 m/s brakes and loses 6.55 m/s each second. How many seconds of braking until it stops?', predict: { label: 'Braking time', unit: 's', tol: 0.02 }, measure: S => S.p.mph * MPH / BRAKE.a[S.p.road], working: '19.7 ÷ 6.55 = <b>3.0 s</b>. Its acceleration points backward, against its velocity.' },
      { source: 'CAST pattern · reaction', params: preset({ setup: 'brake', lights: 'high', mph: 45, react: 1.67, tree: 100 }), q: 'At 20 m/s, a glance at a phone adds 1 s to the driver’s reaction. How much farther does the car go before the brakes come on?', predict: { label: 'Extra distance', unit: 'm', tol: 0.03 }, measure: S => stopping(S.p.mph, S.p.react, S.p.road).think - stopping(S.p.mph, S.p.react - 1, S.p.road).think, working: '20 m/s × 1 s = <b>20 m</b>, the length of between four and five cars.' }
    ],
    walkthrough: [
      { title: 'A longer road', ask: 'A’s road is now much longer. Which will not change: the distance A drives, or its displacement at the rock?', reveal: 'Displacement. It runs straight from the lander to the rock, whatever road you lay. The distance grows with every bend. When A has parked, pull the gold ring on its tracks and see how long they are laid straight.', params: preset({ a1x: -4, a1y: 52, a2x: 45, a2y: 84, a3x: 104, a3y: 52, sun: 3 }) },
      { title: 'Steady speed, steady velocity?', ask: 'The speed of A stays at 4.2 cm/s all the way. Does its velocity stay the same too?', reveal: 'No. Velocity is speed <b>and direction</b>. The green arrows are all one length, but every bend turned them.', params: preset({}) },
      { title: 'A level line', ask: 'In the middle leg the plan says 0 m/s. What will the line of light do for those 30 s?', reveal: 'It runs level. Time goes on, the height does not. A level line on a position-time graph means standing still.', params: preset({ setup: 'ribbon', v1: 5, v2: 0, v3: -3 }) },
      { title: 'Can a thrown ball go straight up and down?', ask: 'Train forward at 10 m/s, ball fired backward at 10 m/s. What path will the platform see?', reveal: 'Straight up and straight down: 10 − 10 = 0. From the seat the same ball flies off toward the back. Both views are right.', params: preset({ setup: 'frames', vt: 10, along: -10 }) },
      { title: 'Chase an average of 10', ask: 'You climb the 500 m at 5 m/s. How fast must you come down to average 10 m/s for the whole pass?', reveal: 'It cannot be done. 1,000 m at 10 m/s allows 100 s, and the climb has used all of them. Even at 25 m/s you average only 8.3.', params: preset({ setup: 'pass', down: 25 }) },
      { title: 'Stop level with the deck', ask: 'The deck is at 120 m. This line stops at 160 m. Which corners would you lower, and to what?', reveal: 'Set the two middle corners to 3 m/s: 30 + 60 + 30 = 120 m, twelve blocks. There are many other ways, as long as the area is twelve blocks and the line ends at 0.', params: preset({ setup: 'area', deck: 120 }) },
      { title: 'Take the air away', ask: 'The pump has emptied the shaft. What will the shuttlecock’s stairs of speed look like now?', reveal: 'Every step is 9.8 m/s, the same as the bowling ball’s. The same gain each second is <b>constant acceleration</b>. Air was what made the steps shrink.', params: preset({ setup: 'drop', air: 0 }) },
      { title: 'Stop inside your own light', ask: 'Low lights show 30 m of road. Car B does 40 mph. Will it stop inside its own light?', reveal: 'No. It needs 36 m and sees 30. Now pull B’s gold ring and find the fastest speed that does stop in time: it is 35 mph. At 36 it just touches the tree. At 65 mph it would need 84 m.', params: preset({ setup: 'brake' }) },
      { title: 'Two arrows while braking', ask: 'Car B is braking. Which way will its velocity arrow point, and which way its acceleration arrow?', reveal: 'Velocity points forward: it is still moving that way. Acceleration points <b>backward</b>, because the forward velocity is shrinking. Slowing down like this is often called <b>deceleration</b>.', params: preset({ setup: 'brake', lights: 'high', tree: 60 }) }
    ],
    quiz: spread([
      { q: 'You run one lap of a 400 m track in 80 s and stop where you began. Your average speed is 5 m/s. Your displacement is', options: ['0 m', '400 m', '200 m', '5 m'], answer: 0, why: 'You ended where you began, so the straight line from start to finish has no length.' },
      { q: 'On a position-time graph, a steep line going down means', options: ['moving fast, back toward the start', 'going downhill', 'slowing down', 'standing still'], answer: 0, why: 'Steepness is speed. Going down means the position is getting smaller.' },
      { q: 'You are asleep in a train moving at 60 m/s. Your speed is', options: ['0 seen from the next seat, 60 m/s seen from the track', '60 m/s for everyone', '0 for everyone', 'impossible to say'], answer: 0, why: 'Speed is always measured from somewhere. Both answers are right.' },
      { q: 'A sprinter ran 100 m in 9.58 s, and passed 12 m/s on the way. His average speed was', options: ['10.4 m/s', '12 m/s', '6 m/s', '9.58 m/s'], answer: 0, why: '100 ÷ 9.58 = 10.4 m/s. The slow start counts.' },
      { q: 'On a velocity-time graph, a level line above zero means', options: ['moving at a steady velocity', 'standing still', 'speeding up', 'moving along flat ground'], answer: 0, why: 'The velocity keeps one value, so the position goes on changing steadily.' },
      { q: 'Which has the greatest acceleration?', options: ['a cat, 0 to 8 m/s in 1 s', 'a bus, 0 to 10 m/s in 5 s', 'a jet at a steady 250 m/s', 'they are equal'], answer: 0, why: 'The cat gains 8 m/s in a second, the bus 2, the jet none. Fast is not the same as speeding up.' },
      { q: 'A ball is thrown straight up. At the very top its velocity is 0. Its acceleration there is', options: ['still 9.8 m/s each second, downward', '0', 'upward', 'it has none until it falls'], answer: 0, why: 'Its velocity is changing from up to down at that moment, so it is accelerating.' },
      { q: 'From 20 mph a car brakes in 6 m. From 60 mph the same car needs about', options: ['55 m', '18 m', '6 m', '36 m'], answer: 0, why: 'Three times the speed takes three times as long and covers, on average, three times the road in each second: 3 × 3 = 9 times.' }
    ]),
    notes: '<p><b>Distance and displacement.</b> Distance is every metre of the path. Displacement is the straight line from start to finish, with its direction. Come home and it is zero.</p><p><b>Speed and velocity.</b> Velocity is speed with a direction. It can change while the speed stays the same.</p><p><b>Seen from where?</b> A speed is always measured from somewhere. From the platform, add the train’s velocity.</p><p><b>Two graphs.</b> The slope of a position-time line is velocity. The slope of a velocity-time line is acceleration, and the area under it is the displacement.</p><p><b>Acceleration</b> is the velocity gained each second. It can point backward: that is braking.</p>' +
      '<div class="pyq"><em>Misconception to catch</em> “A graph is a picture of the road.” The lift only ever went up and down. The sideways part of its line is time. And “falling line, going down”: a falling <i>velocity</i> line above zero belongs to something still moving forward, only slower.</div>'
  });

  L.models = L.models || {};
  L.models['g8a-motion-track'] = { MPH, MARS, PEGS, marsZ, marsSlope, road, roadA, roadB, roverStart, roverStep, roverEnd, LIFT, liftStart, liftStep, legEnd, legTrue, legMark, slopes, areaV, areaZ, areaStart, areaStep, areaEnd, blocks, POP, popStart, popStep, popEnd, PASS, legs, passTime, passAvg, passStart, passStep, downFor, DROP, airOf, dropAcc, topSpeed, dropStart, dropStep, dropEnd, gained, speedAt, BRAKE, stopping, sight, brakeStart, brakeStep, brakePress, brakeEnd, fastest, brakeOptions, ANSWER, PREDICT, P0 };
})(window.InsightLab);
