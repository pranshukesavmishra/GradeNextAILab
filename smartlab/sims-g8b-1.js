/* ============================================================
   GRADE 8 · UNIT B · ENERGY IN MOVING SYSTEMS
   8B-1  The Energy Launcher (B1 Kinetic energy, B2 Potential energy in a system)

   You cannot see energy, so every bench makes it do something you can measure: dig, stop, sink, climb.
     mass, speed, curve — after 's Gravesande (1722): brass balls, thrown into packing foam. Its push is steady,
                   so the tunnel is as long as the ball's energy is large; the block opens like a book.
     why         — two carts under one brake, photographed by a flash every tenth of a second.
     crash       — two test cars and a foam target: what is left at the place where the slower one stopped.
     gravity     — a drop tower on Earth, the Moon, Mars and an imagined planet; the same box of soil.
     elastic     — a spring catapult under an airless glass tower: floors 1, 4 and 9.
     system      — two magnets on carts: open the latch of the one you never touched.
     arrangement — a flat track with a magnet hidden under it: a hill that cannot be seen.
     tradeoff    — a sandbag on a cord: three stores and one total.
   The model and the registration load without a page (the tests run them in a bare VM); only the drawing uses
   window.GL3, A3_8B and KITMS.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;

  /* ============================================================
     THE ENERGY LAUNCHER — the physics alone. SI units: m, kg, s, N, J.
     Every run returns { rows, dt, … }; rows[i].t = i·dt, except that the last row is the exact end of the run.
     Every row's energies add up to run.E0. "estimate" marks a number with no published source.
     ============================================================ */
  const G0 = 9.81, MU0 = 4e-7 * Math.PI, hyp = (a, b) => Math.sqrt(a * a + b * b);   // m/s², T·m/A
  /* the state of a run at time t: straight lines between rows, held at both ends */
  function rowAt(run, t) {
    const R = run.rows, n = R.length - 1, u = Math.max(0, Math.min(n, t / run.dt)), i = Math.min(Math.floor(u), Math.max(0, n - 1)), a = R[i], b = R[Math.min(n, i + 1)];
    const f = b.t > a.t ? Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))) : 0, o = {};
    for (const k in a) o[k] = typeof a[k] === 'number' ? a[k] + (b[k] - a[k]) * f : a[k];
    return o;
  }
  const rowsOf = (tEnd, dt, f) => { const rows = []; for (let i = 0; i * dt < tEnd - 1e-9; i++) rows.push(f(i * dt)); rows.push(f(tEnd)); return rows; };

  /* ---------- 1 · a ball into clay: one steady push from the moment it touches ---------- */
  const FOAM = { F: 50, D: 0.030, lane: 0.20 };                       // chosen, not measured: 50 N on a 30 mm ball is a flow pressure of 71 kPa
  const brassWall = (m, D = FOAM.D) => { const c = 1 - m / (8500 * Math.PI * D ** 3 / 6); return c < 0 ? null : D / 2 * (1 - Math.cbrt(c)); };   // wall of the hollow ball; null = heavier than solid brass
  function clayShot({ m, v, F = FOAM.F, lane = FOAM.lane }) {
    if (!(v > 0)) return { rows: [{ t: 0, x: 0, v: 0, KE: 0, heat: 0 }], dt: 0.01, E0: 0, F, depth: 0, need: 0, tStop: 0, through: false, vExit: 0, KEexit: 0 };
    const a = F / m, E0 = m * v * v / 2, need = E0 / F, through = need > lane + 1e-12, vExit = through ? Math.sqrt(v * v - 2 * a * lane) : 0, tStop = (v - vExit) / a, dt = tStop / 200;
    const rows = rowsOf(tStop, dt, t => { const u = Math.max(0, v - a * t), x = v * t - a * t * t / 2; return { t, x, v: u, KE: m * u * u / 2, heat: F * x }; });
    return { rows, dt, E0, F, depth: Math.min(need, lane), need, tStop, through, vExit, KEexit: m * vExit * vExit / 2 };   // need = depth in a long enough block
  }

  /* ---------- 2 · the spring launcher ---------- */
  const SPRING = { k: 2500, xMax: 0.16 };
  function launcher(v, m, { k = SPRING.k, xMax = SPRING.xMax } = {}) {
    const x = v * Math.sqrt(m / k);
    return { x, F: k * x, E: m * v * v / 2, ok: x <= xMax + 1e-9, vMax: xMax * Math.sqrt(k / m), tPush: Math.PI / 2 * Math.sqrt(m / k) };
  }

  /* ---------- 3 · two carts, one brake force ---------- */
  function brakePair({ v1, v2, F, m = 1, track = 5, every = 0.1, dt = 0.01 }) {
    const a = F / m, one = v => {
      const d = v * v / (2 * a), hit = d > track + 1e-9, vHit = hit ? Math.sqrt(v * v - 2 * a * track) : 0, tEnd = (v - vHit) / a, E = m * v * v / 2;
      const at = t => { if (t >= tEnd) return { x: Math.min(d, track), v: 0, KE: 0, heat: F * Math.min(d, track), buf: m * vHit * vHit / 2 }; const u = v - a * t, x = v * t - a * t * t / 2; return { x, v: u, KE: m * u * u / 2, heat: F * x, buf: 0 }; };
      const strobe = []; for (let i = 0; i * every < tEnd - 1e-9; i++) strobe.push({ t: i * every, ...at(i * every) }); strobe.push({ t: tEnd, ...at(tEnd) });
      return { E, at, d: Math.min(d, track), need: d, tStop: tEnd, hit, vHit, vMean: tEnd > 0 ? Math.min(d, track) / tEnd : 0, strobe };
    };
    const A = one(v1), B = one(v2), first = Math.min(A.tStop, B.tStop);
    const rows = rowsOf(Math.max(A.tStop, B.tStop), dt, t => { const p = A.at(t), q = B.at(t); return { t, x1: p.x, v1: p.v, KE1: p.KE, heat1: p.heat, buf1: p.buf, x2: q.x, v2: q.v, KE2: q.KE, heat2: q.heat, buf2: q.buf }; });
    return { rows, dt, a, E0: A.E + B.E, one: A, two: B, tiles: B.need / A.need, vOther: (A.tStop < B.tStop ? B : A).at(first).v };   // vOther = how fast the second cart still goes when the first one stops
  }

  /* ---------- 4 · a car stops, or does not ---------- */
  const ROAD = { dry: { mu: 0.75, name: 'dry road' }, wet: { mu: 0.45, name: 'wet road' } };
  const MPH = 0.44704;                                                // m/s in one mile per hour
  function carStop({ mph, react = 1, road = 'dry', gap = Infinity, m = 1200, dt = 0.02 }) {
    const v = mph * MPH, a = ROAD[road].mu * G0, F = m * a, dReact = v * react, dBrake = v * v / (2 * a), total = dReact + dBrake, hit = gap < total - 1e-6;
    const vHit = !hit ? 0 : gap <= dReact ? v : Math.sqrt(v * v - 2 * a * (gap - dReact)), tEnd = v <= 0 ? 0 : !hit ? react + v / a : gap <= dReact ? gap / v : react + (v - vHit) / a, E0 = m * v * v / 2;
    const rows = rowsOf(tEnd, dt, t => { const b = Math.max(0, t - react), u = Math.max(0, v - a * b), xb = v * b - a * b * b / 2; return { t, x: v * Math.min(t, react) + xb, v: u, mph: u / MPH, KE: m * u * u / 2, heat: F * xb }; });
    return { rows, dt, E0, F, dReact, dBrake, total, stops: !hit, spare: gap - total, vHit, mphHit: vHit / MPH, Ehit: m * vHit * vHit / 2, left: E0 > 0 ? vHit * vHit / (v * v) : 0, fall: vHit * vHit / (2 * G0), braked: !hit || gap > dReact, tEnd };   // left = share of the energy still there at the hit
  }

  /* ---------- 5 · the probe drop ---------- */
  const WORLD = { earth: { g: G0, name: 'Earth' }, moon: { g: 1.62, name: 'the Moon' }, mars: { g: 3.73, name: 'Mars' }, double: { g: 2 * G0, name: 'an imagined planet with twice Earth\u2019s pull' } };
  const SOIL = { R: 8000, box: 0.40, D: 0.070 };                      // chosen: 8 kN on a 70 mm spike is 2.1 MPa, firm clay (sand would grip less on a weak-gravity world)
  function probeDrop({ m, h, world = 'earth', R = SOIL.R, box = SOIL.box, dt = 0.005 }) {
    // z = height of the spike's tip above the soil; the steady push R is all the soil does; the probe's weight goes on working while it sinks
    const g = WORLD[world].g, E0 = m * g * h, vHit = Math.sqrt(2 * g * h), tFall = vHit / g, a = R / m - g, need = vHit * vHit / (2 * a), floor = need > box + 1e-12;
    const depth = Math.min(need, box), vFloor = floor ? Math.sqrt(vHit * vHit - 2 * a * box) : 0, tEnd = tFall + (vHit - vFloor) / a;
    const rows = rowsOf(tEnd, dt, t => {
      if (t <= tFall) { const v = g * t, z = h - g * t * t / 2; return { t, z, v, sunk: 0, PE: m * g * z, KE: m * v * v / 2, heat: 0 }; }
      const u = t - tFall, v = Math.max(0, vHit - a * u), s = vHit * u - a * u * u / 2; return { t, z: -s, v, sunk: s, PE: -m * g * s, KE: m * v * v / 2, heat: R * s };
    });
    return { rows, dt, E0, g, vHit, tFall, tEnd, depth, need, simple: E0 / R, extra: m * g * depth, floor, vFloor, KEfloor: m * vFloor * vFloor / 2 };   // simple = mgh ÷ R; extra = energy from the last bit of sinking
  }

  /* ---------- 6 · the drop-tower catapult (no air) ---------- */
  const TOWER = { roof: 31, floor: 3, stiff: 157000, soft: 78500, m: 400, xMax: 1.3 };   // m, m, N/m, N/m, kg, m
  function tower({ k = TOWER.stiff, x, m = TOWER.m, g = G0, dt = 0.005 }) {
    // y = height above the spring's natural length (floor 0). The capsule rests on the spring plate and leaves it where the push ends, y = 0
    const w = Math.sqrt(k / m), sag = m * g / k, state = x <= sag ? 'sits' : x <= 2 * sag + 0.001 ? 'bobs' : 'flies', goes = state === 'flies', x0 = Math.max(x, sag);   // its weight alone holds the spring down by sag
    const E0 = k * x0 * x0 / 2 - m * g * x0, vOut = goes ? Math.sqrt(2 * E0 / m) : 0, tOut = goes ? Math.acos(-sag / (x - sag)) / w : Math.PI / w;
    const free = vOut * vOut / (2 * g), roof = free > TOWER.roof, vRoof = roof ? Math.sqrt(vOut * vOut - 2 * g * TOWER.roof) : 0, top = goes ? Math.min(free, TOWER.roof) : x0 - 2 * sag, tTop = tOut + (goes ? (vOut - vRoof) / g : 0);
    const at = t => { let y, v; if (t < tOut || !goes) { y = -sag - (x0 - sag) * Math.cos(w * t); v = (x0 - sag) * w * Math.sin(w * t); } else { const u = t - tOut; y = vOut * u - g * u * u / 2; v = vOut - g * u; } return { t, y, v, Ue: y < 0 ? k * y * y / 2 : 0, PE: m * g * y, KE: m * v * v / 2 }; };
    return { rows: rowsOf(tTop, dt, at), dt, E0, state, leaves: goes, stored: k * x * x / 2, F: k * x, vOut, tOut, tTop, top, floors: top / TOWER.floor, floor: Math.max(0, Math.round(top / TOWER.floor)), roof, vRoof, would: goes ? free : top, sag, gPush: Math.max(0, k * x / (m * g) - 1), simple: k * x * x / (2 * m * g) };   // gPush = greatest speeding-up in g; simple = ½kx² ÷ mg, counted from the drawn-down capsule: top = simple − x
  }

  /* ---------- 7 · two magnets on carts ---------- */
  const MAGNET = { B: 1.303, r: 0.0125, L: 0.006 };                    // neodymium discs 25 mm across, 6 mm thick, facing each other
  const CART = { m: 0.25, mu: 0.001, stick: 0.015, pad: 0.005, end: 0.44 };   // rolling loss; grip that must be beaten to start (estimate); felt pad between the faces; how far each may roll
  const magSign = kind => kind === 'repel' ? 1 : kind === 'attract' ? -1 : 0, magC = M => Math.PI * M.r * M.r * M.B * M.B / (2 * MU0);
  /* force pushing the two apart (N) and stored energy (J, zero when far apart) at a gap x between the faces; far away this is 3μ₀m²/2πr⁴ */
  const magnetF = (x, kind = 'repel', M = MAGNET) => { const f = z => z / hyp(z, M.r); return magSign(kind) * magC(M) * (2 * f(x + M.L) - f(x + 2 * M.L) - f(x)); };
  const magnetU = (x, kind = 'repel', M = MAGNET) => magSign(kind) * magC(M) * (hyp(x, M.r) + hyp(x + 2 * M.L, M.r) - 2 * hyp(x + M.L, M.r));
  const magnetMoment = (M = MAGNET) => M.B * Math.PI * M.r * M.r * M.L / MU0;                                                        // A·m²
  function magnetPair({ gap0 = 0.03, kind = 'repel', which = 'both', m1 = CART.m, m2 = CART.m, tEnd = 4, dt = 0.005 }) {
    // x1, x2 = the two facing faces, 0 in the middle of the starting gap. A latched cart does not move
    const n = 25, h = dt / n, C = CART, U0 = magnetU(gap0, kind), rows = [], f = [C.mu * m1 * G0, C.mu * m2 * G0], g = [C.stick * m1 * G0, C.stick * m2 * G0], m = [m1, m2], x = [-gap0 / 2, gap0 / 2], v = [0, 0], open = [which !== 'right', which !== 'left'], tEndOf = [null, null], start = gap0 / 2;
    let q = 0, F = magnetF(gap0, kind), tMeet = null;
    const row = t => { const U = magnetU(x[1] - x[0], kind), KE1 = m1 * v[0] * v[0] / 2, KE2 = m2 * v[1] * v[1] / 2; return { t, x1: x[0], x2: x[1], v1: v[0], v2: v[1], gap: x[1] - x[0], F, U, dU: U - U0, KE1, KE2, heat: q }; };
    const kick = i => {                                               // rolling loss is a brake: it can stop a cart, never push it; what it takes is booked as heat
      if (!open[i]) return; const P = i ? F : -F; if (v[i] === 0 && Math.abs(P) <= g[i]) return;
      const u = v[i] + P / m[i] * h / 2, b = f[i] / m[i] * h / 2, w = Math.abs(u) <= b ? 0 : u - Math.sign(u) * b; q += m[i] * (u * u - w * w) / 2; v[i] = w;
    };
    rows.push(row(0)); let best = rows[0];
    for (let i = 1, N = Math.round(tEnd / h); i <= N; i++) {
      if (tMeet == null) {
        kick(0); kick(1); x[0] += v[0] * h; x[1] += v[1] * h;
        for (let j = 0; j < 2; j++) if (open[j] && Math.abs(x[j]) >= start + C.end) { q += m[j] * v[j] * v[j] / 2; v[j] = 0; open[j] = false; tEndOf[j] = i * h; }   // felt end stop
        F = magnetF(x[1] - x[0], kind); kick(0); kick(1);
        if (x[1] - x[0] <= C.pad) {                                    // they snap together on the pad and stay
          const K = m1 * v[0] * v[0] / 2 + m2 * v[1] * v[1] / 2, was = magnetU(x[1] - x[0], kind), over = C.pad - (x[1] - x[0]); best = row(i * h);
          if (open[0] && open[1]) { x[0] -= over / 2; x[1] += over / 2; } else x[open[0] ? 0 : 1] += open[0] ? -over : over;
          q += K + was - magnetU(C.pad, kind); v[0] = v[1] = 0; F = magnetF(C.pad, kind); tMeet = i * h;
        }
      }
      if (i % n === 0) { const r = row(i * h); rows.push(r); if (tMeet == null && r.KE1 + r.KE2 > best.KE1 + best.KE2) best = r; }
    }
    return { rows, dt, E0: U0, best, v1: Math.abs(best.v1), v2: Math.abs(best.v2), tMeet, tEnd1: tEndOf[0], tEnd2: tEndOf[1], moves: best.t > 0 };   // best = the row of greatest motion: quote these speeds
  }

  /* ---------- 8 · the roller track with a hidden magnet ---------- */
  /* start ramp 0–0.45 m, real hill or dip centred at 0.675, flat with the magnet under 1.25, end ramp 1.60–2.05 */
  const TRACK = { len: 2.05, foot: 0.45, xHill: 0.675, wHill: 0.225, xMag: 1.25, far: 1.60, rampH: 0.14, m: 0.2, mom: 3.296, loss: 0.0003 };   // mom: moment of each magnet (A·m²), a 25 × 6.4 mm disc of 1.32 T
  function trackCurve(hill = 0) {                                     // height z, slope dz and second slope ddz at x
    const T = TRACK, w = T.wHill, k = Math.PI / w;
    return x => {
      if (x < T.foot) { const u = 1 - x / T.foot; return { z: T.rampH * u * u, dz: -2 * T.rampH * u / T.foot, ddz: 2 * T.rampH / (T.foot * T.foot) }; }
      if (x > T.far) { const L = T.len - T.far, u = (x - T.far) / L; return { z: T.rampH * u * u, dz: 2 * T.rampH * u / L, ddz: 2 * T.rampH / (L * L) }; }
      const e = x - T.xHill; return Math.abs(e) < w ? { z: hill * (1 + Math.cos(k * e)) / 2, dz: -hill * k * Math.sin(k * e) / 2, ddz: -hill * k * k * Math.cos(k * e) / 2 } : { z: 0, dz: 0, ddz: 0 };
    };
  }
  /* stored energy of the cart's magnet and the one d below it (centre to centre), and its slope along the track: two upright dipoles */
  const trackMag = (d, kind) => { const c = magSign(kind) * MU0 * TRACK.mom * TRACK.mom / (4 * Math.PI); return x => { const e = x - TRACK.xMag, r2 = e * e + d * d, r5 = r2 * r2 * Math.sqrt(r2); return { U: c * (2 * d * d - e * e) / r5, dU: c * e * (3 * e * e - 12 * d * d) / (r5 * r2) }; }; };
  const trackStart = h => TRACK.foot * (1 - Math.sqrt(h / TRACK.rampH));                                                             // where on the start ramp the height is h
  function trackRun({ h0 = 0.05, x0 = null, hill = 0, d = 0.03, kind = 'none', m = TRACK.m, loss = TRACK.loss, g = G0, tEnd = 20, dt = 0.02 }) {
    // s = distance along the rail. PE = mgz (zero on the flat), U = the magnet pair, store = both. The cart has light wheels and grips the rail from below
    const curve = trackCurve(hill), mag = trackMag(d, kind), NX = 2050, dx = TRACK.len / NX, S = [0]; let w0 = hyp(1, curve(0).dz);
    for (let i = 1; i <= NX; i++) { const w1 = hyp(1, curve(i * dx).dz); S.push(S[i - 1] + dx * (w0 + w1) / 2); w0 = w1; }
    const Ltot = S[NX], NS = 2050, ds = Ltot / NS, X = [], Q = [], A = [], Z = [], V = [], ac = [];
    for (let i = 0, j = 0; i <= NS; i++) { const s = i * ds; while (j < NX - 1 && S[j + 1] < s) j++; const x = (j + (s - S[j]) / (S[j + 1] - S[j])) * dx, c = curve(x), u = mag(x), w = hyp(1, c.dz); X.push(x); Q.push(c.dz / w); A.push(u.dU / w / m); Z.push(i ? Z[i - 1] + ds * (Q[i - 1] + Q[i]) / 2 : c.z); V.push(i ? V[i - 1] + m * ds * (A[i - 1] + A[i]) / 2 : u.U); ac.push(-g * Q[i] - A[i]); }
    // heights and energies are the exact integrals of the slopes the cart feels, so none leaks
    const row = () => { const u = s / ds, i = Math.max(0, Math.min(NS - 1, Math.floor(u))), f = u - i, z = Z[i] + ds * f * (Q[i] + (Q[i + 1] - Q[i]) * f / 2), U = V[i] + m * ds * f * (A[i] + (A[i + 1] - A[i]) * f / 2), PE = m * g * z; return { t, s, x: X[i] + (X[i + 1] - X[i]) * f, z, v, PE, U, store: PE + U, KE: m * v * v / 2, heat }; };
    const pull = () => { const u = s / ds, i = Math.max(0, Math.min(NS - 1, Math.floor(u))); return ac[i] + (ac[i + 1] - ac[i]) * (u - i); }, n = 20, h = dt / n, hold = loss * g;
    const xs = x0 == null ? trackStart(h0) : x0, ix = Math.min(NX - 1, Math.floor(xs / dx)); let s = S[ix] + (S[ix + 1] - S[ix]) * (xs / dx - ix), v = 0, heat = 0, t = 0, a = pull(), rest = false, vBefore = null, vMag = null, vAfter = null, dir = 0;
    const kick = () => { if (v === 0 && Math.abs(a) <= hold + 1e-6) return; const u = v + a * h / 2, b = hold * h / 2, w = Math.abs(u) <= b ? 0 : u - Math.sign(u) * b; heat += m * (u * u - w * w) / 2; v = w; };
    const rows = [row()], turns = [], E0 = rows[0].store, xA = 0.95, xB = 1.55; let px = rows[0].x;
    for (let i = 1, N = Math.round(tEnd / h); i <= N; i++) {
      const was = v; kick(); s = Math.max(0, Math.min(Ltot, s + v * h)); t = i * h; a = pull(); kick();
      if (vAfter == null && v > 0) { const j = Math.min(NS - 1, Math.floor(s / ds)), x = X[j]; if (px < xA && x >= xA) vBefore = v; if (px < TRACK.xMag && x >= TRACK.xMag) vMag = v; if (px < xB && x >= xB) vAfter = v; px = x; }
      if (was * v < 0 || (was !== 0 && v === 0)) { const r = row(); turns.push({ t, x: r.x, z: r.z, store: r.store }); }
      if (v === 0 && Math.abs(a) <= hold + 1e-6) { rest = true; rows.push(row()); break; }
      if (i % n === 0) rows.push(row());
    }
    let reach = 0; for (const r of rows) reach = Math.max(reach, r.x); const back = turns.length && turns[0].x < TRACK.far ? turns[0] : null;
    const two = turns.slice(-2), trapped = two.length === 2 && two.every(p => p.x > TRACK.foot && p.x < TRACK.far);
    return { rows, dt, E0, trapped, curve, start: rows[0], startH: E0 / (m * g), vBefore, vMag, vAfter, passes: vAfter != null, turnedAt: back ? (back.x > 0.95 ? 'magnet' : 'hill') : null, turns, reach, rest, magH: mag(TRACK.xMag).U / (m * g), hillH: hill, tEnd: t };   // magH = height of a real hill worth the same as the magnet
  }

  /* ---------- 9 · the sandbag and the cord ---------- */
  const CORD = { EA: 2750, H: 50, ribbon: 2 };                        // N of pull at 100 % stretch, the same for any length of this cord; metres from bridge to river
  function bungee({ m, L, EA = CORD.EA, H = CORD.H, g = G0, dt = 0.02 }) {
    // y = metres below the bridge. Three exact pieces: free fall to y = L, a swing on the cord, free flight up again. No air drag, no warming of the cord
    const k = EA / L, w = Math.sqrt(k / m), sag = m * g / k, E0 = m * g * H, tTaut = Math.sqrt(2 * L / g), vTaut = Math.sqrt(2 * g * L), amp = hyp(sag, vTaut / w), ph = Math.atan2(vTaut / w, sag);
    const need = L + sag + amp, hit = need > H + 1e-9, tLow = tTaut + (Math.PI - ph) / w, tSlack = tTaut + 2 * (Math.PI - ph) / w, tBack = tSlack + tTaut;
    const swing = t => ({ y: L + sag - amp * Math.cos(w * (t - tTaut) + ph), v: amp * w * Math.sin(w * (t - tTaut) + ph) });
    const tRiver = !hit ? null : H <= L ? Math.sqrt(2 * H / g) : tTaut + (Math.acos((L + sag - H) / amp) - ph) / w;
    const at = t => { let y, v; if (t <= tTaut) { v = g * t; y = g * t * t / 2; } else if (t < tSlack) ({ y, v } = swing(t)); else { const u = tBack - t; v = -g * u; y = g * u * u / 2; } const s = Math.max(0, y - L), Ug = m * g * (H - y), Ue = k * s * s / 2, KE = m * v * v / 2; return { t, y, v, T: k * s, Ug, Ue, KE, total: Ug + Ue + KE }; };
    const yFast = L + sag, tFast = tTaut + (Math.PI / 2 - ph) / w, inWater = hit && yFast >= H, vRiver = hit ? Math.abs(at(tRiver).v) : 0, lowest = Math.min(need, H);
    return { rows: rowsOf(hit ? tRiver : tBack, dt, at), dt, E0, k, lowest, need, clear: H - need, tTaut, vTaut, tLow: hit ? null : tLow, tBack: hit ? null : tBack, yFast: inWater ? H : yFast, vFast: inWater ? vRiver : amp * w, tFast: inWater ? tRiver : tFast, neverFast: inWater, times: need / L, TMax: k * Math.max(0, lowest - L), gMax: k * Math.max(0, lowest - L) / (m * g), hit, tRiver, vRiver, hang: yFast, ribbon: !hit && need >= H - CORD.ribbon - 0.05 };   // neverFast: it was still speeding up at the water; hang = where the pull equals the weight
  }

  const MODEL0 = { G0, MPH, FOAM, SPRING, ROAD, WORLD, SOIL, TOWER, MAGNET, CART, TRACK, CORD, rowAt, brassWall, clayShot, launcher, brakePair, carStop, probeDrop, tower, magnetF, magnetU, magnetMoment, magnetPair, trackCurve, trackMag, trackStart, trackRun, bungee };


  /* ============================================================
     SET-UPS AND STATE
     ============================================================ */
  const SETUPS = [
    { value: 'mass', label: 'Same speed, heavier ball', teaches: ['B1.1'] },
    { value: 'speed', label: 'Same ball, faster and faster', teaches: ['B1.2'] },
    { value: 'curve', label: 'Land on the chalk line', teaches: ['B1.4'] },
    { value: 'why', label: 'Why speed counts so much', teaches: ['B1.3'] },
    { value: 'crash', label: 'Only 5 mph over', teaches: ['B1.5'] },
    { value: 'gravity', label: 'The drop tower on four worlds', teaches: ['B2.1'] },
    { value: 'elastic', label: 'The spring catapult', teaches: ['B2.2'] },
    { value: 'system', label: 'Whose energy is it?', teaches: ['B2.3'] },
    { value: 'arrangement', label: 'A flat track with a hill', teaches: ['B2.4'] },
    { value: 'tradeoff', label: 'The bungee sandbag', teaches: ['B2.5'] }
  ];
  const BASE = {
    setup: 'mass',
    v: 10, balls: 'four',
    vt: 20, m: 0.04,
    vc: 10, mc: 0.04, line: 0.08,
    v1: 2, v2: 4, F: 4,
    s1: 30, s2: 35, gap: 26, road: 'dry', react: 1, load: 1200,
    mp: 20, h: 2, world: 'earth',
    pull: 0.8, k: 157000, mb: 400,
    gm: 0.03, pair: 'repel', open: 'right',
    h0: 0.05, hill: 0, dm: 0.030, pole: 'repel',
    L: 20, bag: 70
  };
  const preset = o => Object.assign({}, BASE, o);
  const is = (...v) => S => v.indexOf(S.p.setup) >= 0;
  const BENCH = is('mass', 'speed', 'curve');
  const f0 = v => v.toFixed(0), f1 = v => v.toFixed(1), f2 = v => v.toFixed(2), cm = d => (d * 100).toFixed(d < 0.0995 && Math.abs(d * 100 - Math.round(d * 100)) > 0.049 ? 1 : 0) + ' cm', sm = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const times = r => { const q = Math.abs(r - Math.round(r)) < 0.05 ? Math.round(r).toFixed(0) : r.toFixed(1); return q === '1' ? 'the same' : q + ' times'; };
  const BG = '#141A24', gl = () => window.GL3, art = () => window.A3_8B, kit = () => window.KITMS;
  /* a run is solved once for its settings and then looked up by time */
  function memo(S, key, f) { if (S._m && S._m.key === key) return S._m.v; S._m = { key, v: f() }; return S._m.v; }

  /* ============================================================
     THE FOAM BENCH — mass, speed, curve
     A plunger throws same-size brass balls into a block of light packing foam made in two halves. Crushing foam pushes back with
     one steady force, so a tunnel's length is the energy the ball carried. The block opens like a book.
     ============================================================ */
  const BLOCK = { n: 4, pitch: 0.048, L: FOAM.lane, r: 0.015, h: 0.028, z: 0.050 }, REST = -0.115, MYST = 0.05;
  const laneX = i => (i - (BLOCK.n - 1) / 2) * BLOCK.pitch;
  const depthOf = (m, v) => v <= 0 ? 0 : clayShot({ m, v }).need;
  const shotOf = (lane, m, v, q) => Object.assign({ lane, m, v, d: depthOf(m, v), E: m * v * v / 2 }, q);
  function benchShots(p) {
    if (p.setup === 'mass') return [0.02, 0.04, 0.06, p.balls === 'mystery' ? MYST : 0.08].map((m, i) => shotOf(i, m, p.v, { myst: i === 3 && p.balls === 'mystery' }));
    return [1, 2, 3, 4].map(k => shotOf(k - 1, p.m, p.vt * k / 4));
  }
  const REF = 20;                                                   // curve: the tunnel already open, 20 m/s
  function benchSetup(S) {
    const p = S.p, first = !S.t || S.forB !== p.setup;
    if (p.setup === 'curve') {
      const cond = p.mc + '|' + p.line; if (first || S.condB !== cond) { S.condB = cond; S.tries = [shotOf(0, p.mc, REF)]; S.own = false; }
      S.b = { mode: 'show', t: 0, lid: 1, dug: [null, null, null, null], queue: [], n: 0 }; S.tries.forEach(q => { S.b.dug[q.lane] = q; });
      const fire = first || S.vWas !== p.vc; S.vWas = p.vc; S.b.mode = 'wait'; S.b.queue = fire ? [null] : [];                          // the shot is worked out when it is fired: the student may still be pulling the plunger
    } else {
      const all = benchShots(p), ref = p.setup === 'mass' ? 0 : 1; S.b = { mode: 'wait', t: 0, lid: 1, dug: [null, null, null, null], queue: all.filter((q, i) => i !== ref), n: 0, all };
      S.b.dug[ref] = all[ref];
    }
    S.forB = p.setup; S.hold = null; S.gate = null;
  }
  const SLOW = 60;                                                  // the flight is shown 60 times slower than it happens
  const slowOf = v => Math.max(v / SLOW, 0.055);                    // m on the stage each second; the slowest balls are helped along
  const T_SLIDE = 0.45, T_PULL = 0.55, T_PUSH = 0.10;
  function shotTimes(q) { const w = slowOf(q.v), fly = (-REST - BLOCK.r) / w, dig = 2 * Math.min(q.d, BLOCK.L + 0.05) / w; return { w, fly, dig, end: T_SLIDE + T_PULL + T_PUSH + fly + dig + 0.35 }; }
  function benchStep(S, dt) {
    const p = S.p, b = S.b; if (S.hold != null) return; b.t += dt;
    const go = m => { b.mode = m; b.t = 0; };
    if (b.mode === 'wait' && b.t > 0.7 && b.queue.length) go('close');
    else if (b.mode === 'close') { b.lid = 1 - sm(b.t / 0.8); if (b.t >= 0.8) { b.lid = 0; next(); } }
    else if (b.mode === 'shot') { const T = shotTimes(b.cur); if (b.t > T_SLIDE + T_PULL + T_PUSH + T.fly * 0.6) S.gate = b.cur.v; if (b.t >= T.end) { b.dug[b.cur.lane] = b.cur; if (p.setup === 'curve') { S.tries.push(b.cur); if (S.tries.length > 4) S.tries.splice(1, 1); } b.cur = null; b.queue.length ? next() : go('open'); } }
    else if (b.mode === 'open') { b.lid = sm(b.t / 0.9); if (b.t >= 0.9) { b.lid = 1; go('show'); b.n++; } }
    function next() {
      let q = b.queue.shift();
      if (p.setup === 'curve') { const lane = [1, 2, 3].find(i => !b.dug[i]) || 1 + (S.tries.length ? (S.lastLane || 0) % 3 : 0); S.lastLane = lane; const ask = typeof window !== 'undefined' && window.__R && window.__R.ask, own = ask && ask.state === 'run' && S.tries.length === 1 && +ask.guess; if (own) { p.vc = S.vWas = own; } const v = p.vc; q = shotOf(lane, p.mc, v); b.dug[lane] = null; S.tries = S.tries.filter(t => t.lane !== lane); }
      b.cur = q; go('shot');
    }
  }
  const shown = S => S.b && S.b.mode === 'show' && S.b.t > 0.15;    // the block is open and the last shots can be read
  const hitLine = (S, q) => Math.abs(q.d - S.p.line) <= 0.0051;
  const ballAt = q => q.d > BLOCK.L ? BLOCK.L + 0.052 : q.d - BLOCK.r;   // the ball's centre when it has stopped
  /* the ball in flight: where its centre is, and how far the plunger is drawn */
  function flight(b) {
    const q = b.cur, t = b.t, T = shotTimes(q), pl = q.v > 0 ? launcher(q.v, q.m).x : 0, t1 = T_SLIDE, t2 = t1 + T_PULL, t3 = t2 + T_PUSH, prev = b.x0 == null ? 0 : b.x0;
    const x = prev + (laneX(q.lane) - prev) * sm(t / T_SLIDE), d = pl * (t < t1 ? 0 : t < t2 ? sm((t - t1) / (T_PULL * 0.85)) : t < t3 ? Math.cos((t - t2) / T_PUSH * Math.PI / 2) : 0);
    let y = REST - d; if (t > t3) { const w = T.w, s = t - t3; y = s < T.fly ? REST + w * s : -BLOCK.r + (() => { const u = Math.min(s - T.fly, T.dig), a = q.d > 0 ? w * w / (2 * q.d) : 0; return w * u - a * u * u / 2; })(); }
    if (q.v === 0) y = t < t1 ? REST : Math.min(-BLOCK.r, REST + (t - t1) * 0.1);
    return { x, d, y };
  }
  const lanesText = p => p.setup === 'mass' ? benchShots(p).map(q => q.myst ? '? g' : f0(q.m * 1000) + ' g') : p.setup === 'speed' ? benchShots(p).map(q => q.v.toFixed(q.v % 1 ? 1 : 0) + ' m/s') : ['first', 'try 1', 'try 2', 'try 3'];
  function drawBench(S, g) {
    const p = S.p, G = gl(), K0 = kit(), A = art(), mode = p.setup, Z = BLOCK.z;
    const sc = G.scene(S, 'bench-' + (mode === 'curve' ? 'c' : 'a'), K => {
      K.lab({ w: 1.5, d: 0.9, at: [0, 0.0, 0] });
      const cl = A.clay(K, { at: [0, 0, Z], n: BLOCK.n, pitch: BLOCK.pitch, L: BLOCK.L, r: BLOCK.r, h: BLOCK.h }), W = cl.W;
      K.box([W + 0.03, BLOCK.L + 0.03, Z - BLOCK.h - 0.004], 'wood', { at: [0, BLOCK.L / 2, (Z - BLOCK.h - 0.004) / 2], bevel: 0.003 });
      // where each lane begins: its ball or its speed, printed under the foam
      const strip = K.screen(W, 0.020, { at: [0, -0.0158, (Z - BLOCK.h) / 2 + 0.001], rot: [Math.PI / 2, 0, 0], px: 1024, lit: false });
      const rul = K.group({ at: [W / 2 + 0.020, 0, Z - BLOCK.h - 0.004] }); rul.rotation.z = Math.PI / 2; const R0 = K.ruler(BLOCK.L, { in: rul, every: 2 });
      // the plunger on its cross-slide
      [-0.17, -0.30].forEach(y => { K.rod([-0.115, y, 0.008], [0.115, y, 0.008], 0.0045, 'chrome'); [-1, 1].forEach(s => K.box([0.016, 0.024, 0.018], 'castIron', { at: [s * 0.115, y, 0.009], bevel: 0.002 })); });
      const car = K.group(); K.box([0.050, 0.170, 0.008], 'aluminium', { in: car, at: [0, -0.235, 0.0165], bevel: 0.0015 }); [-0.165, -0.30].forEach(y => K.cyl(0.006, 0.007, 'brass', { in: car, at: [0, y, 0.0205] }));
      const pl = A.plunger(K, { in: car, at: [0, REST, Z], r: BLOCK.r, free: 0.19 }), gate = A.gate(K, { in: car, at: [0, -0.048, Z], down: Z - 0.004 });
      const ball = K.sphere(BLOCK.r, 'brass'), rest = [0, 1, 2, 3].map(() => K.sphere(BLOCK.r, 'brass')), wait = [0, 1, 2, 3].map(i => K.sphere(BLOCK.r, 'brass', { at: [0.165, -0.345 + i * 0.040, 0.0255] }));
      // the rack the balls wait in
      K.box([0.046, 0.165, 0.016], 'wood', { at: [0.165, -0.285, 0.008], bevel: 0.002 }); const rack = K.screen(0.160, 0.013, { at: [0.1883, -0.285, 0.008], rot: [Math.PI / 2, Math.PI / 2, 0], px: 1024, lit: false, clear: true });
      const m = K.meter('LIGHT GATE', { at: [0.205, -0.085, 0], rot: [0, 0, 0.75], w: 0.105, h: 0.060 }); K.cable([[0.032, -0.048, 0.006], [0.08, -0.06, 0.003], [0.15, -0.045, 0.003], [0.195, -0.06, 0.006]]);
      // a padded box behind the foam catches a ball that comes through
      K.box([W + 0.02, 0.004, 0.075], 'glass', { at: [0, BLOCK.L + 0.100, 0.0375], bevel: 0, m: { opacity: 0.16 } }); [-1, 1].forEach(s => K.box([0.004, 0.090, 0.075], 'glass', { at: [s * (W / 2 + 0.012), BLOCK.L + 0.057, 0.0375], bevel: 0, m: { opacity: 0.16 } })); K.box([W + 0.02, 0.084, 0.030], 'foam', { at: [0, BLOCK.L + 0.058, 0.015], m: { color: '#5E6B7A' }, bevel: 0.004 });
      const pins = [0, 1, 2, 3].map(() => { const q = K.group(); K.cyl(0.0008, 0.014, 'steel', { in: q }); K.sphere(0.0030, 'gloss', { in: q, at: [0, 0, 0.015], m: { color: '#2F6FED' } }); return q; }), line = A.thread(K, 40, 0.0009, 'matt', { m: { color: '#FFFFFF' }, seg: 6 });
      let chalk = null, board = null;
      if (mode === 'curve') {
        chalk = K.box([W, 0.0018, 0.0006], 'matt', { m: { color: '#FFFFFF' }, bevel: 0, cast: false });
        const bd = K.group({ at: [-0.075, 0.40, 0], rot: [0, 0, 0.80] }); K.box([0.30, 0.012, 0.010], 'castIron', { in: bd, at: [0, 0, 0.005], bevel: 0.002 }); [-1, 1].forEach(s => K.rod([s * 0.146, 0, 0], [s * 0.146, 0, 0.235], 0.003, 'chrome', { in: bd })); K.box([0.30, 0.003, 0.21], 'glass', { in: bd, at: [0, 0, 0.125], bevel: 0, m: { opacity: 0.55, color: '#1B2A38', roughness: 0.1 } }); board = K.screen(0.29, 0.20, { in: bd, at: [0, -0.0022, 0.125], rot: [Math.PI / 2, 0, 0], px: 1024, clear: true });
      }
      return s => {
        const b = s.b, q = s.p, open = b.lid; cl.open(open); const names = lanesText(q);
        strip.paint(names.join(), (x, w, h) => { x.fillStyle = '#F4F0E4'; x.fillRect(0, 0, w, h); x.fillStyle = '#1B2230'; x.font = '700 ' + h * 0.66 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; names.forEach((t, i) => x.fillText(t, (i + 0.5) / 4 * w, h * 0.54)); });
        const cur = b.mode === 'shot' ? b.cur : null, fl = cur ? flight(b) : null, digging = cur && fl.y + BLOCK.r > 0;
        for (let i = 0; i < 4; i++) { const u = b.dug[i], d = cur && cur.lane === i ? (digging ? Math.min(cur.d, fl.y + BLOCK.r) : 0) : u ? u.d : 0; cl.lane(i, d > BLOCK.L ? BLOCK.L + BLOCK.r + 1e-3 : d); rest[i].visible = !!u && !(cur && cur.lane === i); if (u) rest[i].position.set(laneX(i), ballAt(u), u.d > BLOCK.L ? 0.046 : Z); }
        const nextQ = b.queue[0] || null, lane = cur ? cur.lane : nextQ ? nextQ.lane : q.setup === 'curve' ? (b.dug.findIndex(z => !z) + 4) % 4 || 1 : 3;
        const cx = cur ? fl.x : s.hold != null ? laneX(lane) : b.x0 == null ? 0 : b.x0; if (cur && b.t > T_SLIDE) b.x0 = laneX(cur.lane); car.position.x = cx; const d = s.hold != null ? s.hold : cur ? fl.d : 0; pl.pull(d);
        ball.visible = !!cur || s.hold != null; if (ball.visible) ball.position.set(cx, cur ? fl.y : REST - d, Z); gate.cut(cur && Math.abs(fl.y + 0.048) < BLOCK.r);
        const left = b.queue.length; wait.forEach((w, i) => { w.visible = q.setup === 'curve' ? i < 3 : b.queue.some(z => z && z.lane === i); }); rack.paint(names.join() + left, (x, w, h) => { x.fillStyle = '#2A1C0E'; x.font = '700 ' + h * 0.9 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const mm = q.setup === 'mass' ? names : [0, 1, 2, 3].map(() => f0((q.setup === 'speed' ? q.m : q.mc) * 1000) + ' g'); mm.forEach((t, i) => x.fillText(t, (i + 0.5) / 4 * w, h * 0.55)); });
        m.show(s.gate == null ? '– –' : s.gate.toFixed(1), 'm/s', '#7CF0B0', s.gate == null ? 'no ball yet' : 'speed at the foam');
        // the string through the tunnels' ends, once the block is open
        const all = shown(s) && b.t > 0.6 && q.setup !== 'curve', D = b.dug; pins.forEach((n, i) => { n.visible = all && !!D[i] && D[i].d <= BLOCK.L; if (n.visible) n.position.set(laneX(i), D[i].d + 0.001, Z - 0.001); });
        if (all) { const top = D[3], P = [], F = u => q.setup === 'mass' ? D[0].d * u : D[1].d * u * u / 4, uMax = q.setup === 'mass' ? (q.balls === 'mystery' ? 3 : 4) : 4, gr = clamp((b.t - 0.6) / 0.8, 0, 1); for (let k = 0; k <= 40; k++) { const u = 0.5 + (uMax - 0.5) * k / 40 * gr, y = F(u); if (y > BLOCK.L) break; P.push([laneX(u - 1), y + 0.001, Z + 0.0135]); } line.visible = P.length > 1; if (P.length > 1) line.set(P); } else line.visible = false;
        if (chalk) { chalk.position.set(0, q.line, Z + 0.0004); chalk.visible = open > 0.02; const T = s.tries.slice(); board.paint(T.map(z => z.v + ':' + z.d).join() + q.line + q.mc, (x, w, h) => paintGlass(x, w, h, T, q)); }
      };
    }, { focus: [0.02, 0.0, 0.05], radius: 0.55, frame: mode === 'curve' ? [[-0.10, -0.34, 0], [0.15, 0.36, 0.20]] : [[-0.12, -0.34, 0], [0.14, 0.24, 0.10]], frameN: mode === 'curve' ? [[-0.10, -0.33, 0], [0.13, 0.33, 0.18]] : [[-0.12, -0.33, 0], [0.13, 0.22, 0.10]], view: { theta: -0.62, phi: mode === 'curve' ? 0.52 : 0.62 } });
    G.draw(g, S, sc, { bg: BG });
    const b = S.b, L = [], ok = b.lid > 0.98 && b.mode !== 'close', nar = g.w < 560;
    if (ok) b.dug.forEach((q, i) => { if (!q) return; const out = q.d > BLOCK.L; L.push({ at: [laneX(i), out ? BLOCK.L + 0.052 : Math.max(0.004, q.d - 0.004), Z + 0.004], text: out ? 'burst out' : cm(q.d), sub: nar ? null : mode === 'mass' ? (q.myst ? 'mystery ball' : f0(q.m * 1000) + ' g') : q.v.toFixed(1) + ' m/s', side: 't', colour: mode === 'curve' && i && hitLine(S, q) ? '#8DF0B4' : null }); });
    if (mode === 'curve' && ok) L.push({ at: [-0.09, p.line, Z], text: 'chalk line ' + cm(p.line), side: 'l' });
    if (S.hold != null) L.push({ at: [laneX(3), REST - S.hold, Z], text: 'pulled ' + cm(S.hold), sub: 'gives ' + (S.aim || 0).toFixed(1) + ' m/s', side: 'r' });
    else if (b.mode === 'shot' && b.cur.v > 0 && b.t < T_SLIDE + T_PULL + T_PUSH && !nar) L.push({ at: [laneX(b.cur.lane), REST, Z + 0.012], text: b.cur.myst ? 'mystery ball' : f0(b.cur.m * 1000) + ' g ball', side: 'r' });
    if (b.mode === 'show' || b.mode === 'wait' || S.hold != null) { const x = benchX(S); S.knob = [x, REST + (-BLOCK.r - 0.012 - 0.19) - 0.045 - (S.hold || 0), Z]; G.handle(g, S, S.knob, 'plunger'); }
    if (mode === 'curve' && ok) G.handle(g, S, [0.108, p.line, Z], 'chalk', { r: 11 });
    G.labels(g, S, L);
    benchHeader(S, g, K0);
  }
  const benchX = S => { const b = S.b; if (S.hold != null) { const n = b.queue[0]; return laneX(n ? n.lane : S.p.setup === 'curve' ? (b.dug.findIndex(z => !z) + 4) % 4 || 1 : 3); } return b.x0 == null ? 0 : b.x0; };
  /* the graph on the glass: speed along, depth (and so energy) up */
  function paintGlass(x, w, h, T, p) {
    const x0 = w * 0.13, x1 = w * 0.97, y0 = h * 0.84, y1 = h * 0.08, X = v => x0 + (x1 - x0) * v / 25, Y = d => y0 - (y0 - y1) * d / 0.20; x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.moveTo(x0, y1); x.lineTo(x0, y0); x.lineTo(x1, y0); x.stroke();
    x.fillStyle = '#FFFFFF'; x.font = '600 ' + h * 0.055 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'top'; [5, 10, 15, 20, 25].forEach(v => { x.fillText(String(v), X(v), y0 + h * 0.015); x.globalAlpha = 0.25; x.fillRect(X(v) - 1, y1, 2, y0 - y1); x.globalAlpha = 1; }); x.fillText('speed (m/s)', (x0 + x1) / 2, h * 0.925);
    x.textAlign = 'right'; x.textBaseline = 'middle'; [0, 0.05, 0.10, 0.15, 0.20].forEach(d => { x.fillText(f0(d * 100), x0 - w * 0.012, Y(d)); }); x.save(); x.translate(w * 0.028, (y0 + y1) / 2); x.rotate(-Math.PI / 2); x.textAlign = 'center'; x.fillText('tunnel (cm)', 0, 0); x.restore();
    x.setLineDash([14, 10]); x.strokeStyle = '#FFFFFF'; x.beginPath(); x.moveTo(x0, Y(p.line)); x.lineTo(x1, Y(p.line)); x.stroke(); x.setLineDash([]);
    if (T.length > 2) { x.strokeStyle = '#7CC8FF'; x.lineWidth = 5; x.beginPath(); for (let v = 0; v <= 25; v += 0.5) { const d = depthOf(p.mc, v); if (d > 0.205) break; v ? x.lineTo(X(v), Y(d)) : x.moveTo(X(v), Y(d)); } x.stroke(); }
    T.forEach((q, i) => { x.fillStyle = i ? '#FFB45A' : '#FFFFFF'; x.beginPath(); x.arc(X(q.v), Y(Math.min(q.d, 0.20)), h * 0.026, 0, TAU); x.fill(); });
  }
  function benchHeader(S, g, K0) {
    const p = S.p, b = S.b, D = b.dug, cur = b.cur, note = 'the foam pushes back with a steady ' + f0(FOAM.F) + ' N';
    if (S.hold != null) return K0.header(g, 'Pulled back ' + cm(S.hold) + ': the ball will leave at ' + (S.aim || 0).toFixed(1) + ' m/s', 'let go to throw it');
    if (p.setup === 'curve') {
      const last = S.tries.length > 1 ? S.tries[S.tries.length - 1] : null, r = S.tries[0];
      if (b.mode === 'show' && last) { const e = last.d - p.line; return K0.header(g, last.d > BLOCK.L ? last.v.toFixed(1) + ' m/s bursts out of the back: the foam ran out before the energy did' : hitLine(S, last) ? last.v.toFixed(1) + ' m/s lands on the line, ' + cm(last.d) + ' deep' : last.v.toFixed(1) + ' m/s digs ' + cm(last.d) + ': ' + cm(Math.abs(e)) + (e < 0 ? ' short of' : ' past') + ' the line', hitLine(S, last) ? 'the line is ' + f0(p.line / r.d * 100) + ' % of the way to the first tunnel’s end, but the speed is ' + f0(last.v / REF * 100) + ' % of 20 m/s' : 'pull the plunger and try again · ' + note); }
      return K0.header(g, cur ? 'Aiming for ' + cm(p.line) + ' with ' + cur.v.toFixed(1) + ' m/s' : 'At 20 m/s this ball dug ' + (r.d > BLOCK.L ? 'right through the block' : cm(r.d)) + '. Now land on the chalk line at ' + cm(p.line), 'a ' + f0(p.mc * 1000) + ' g ball · ' + note);
    }
    const A = b.all, a = A[p.setup === 'mass' ? 0 : 1], z = A[3];
    if (b.mode === 'show') {
      if (p.setup === 'mass') return p.v === 0 ? K0.header(g, 'Set down at 0 m/s, not one ball leaves a mark', 'heavy or light, a ball that is not moving has no energy of motion') : p.balls === 'mystery' ? K0.header(g, 'The mystery ball dug ' + cm(z.d) + '; the 20 g ball dug ' + cm(a.d), 'the longer the tunnel, the heavier the ball: read its mass from the foam') : K0.header(g, z.d > BLOCK.L ? 'The 80 g ball burst out of the back: the foam ran out before the energy did' : '4 times the mass, 4 times the tunnel: ' + cm(a.d) + ' and ' + cm(z.d), 'every ball went in at ' + p.v.toFixed(1) + ' m/s · ' + note);
      return K0.header(g, z.d > BLOCK.L ? z.v.toFixed(1) + ' m/s bursts out of the back, still doing ' + clayShot({ m: z.m, v: z.v }).vExit.toFixed(0) + ' m/s' : 'Twice the speed, 4 times the tunnel: ' + cm(a.d) + ' and ' + cm(z.d), 'the same ' + f0(p.m * 1000) + ' g ball every time · ' + note);
    }
    if (cur) return K0.header(g, (cur.myst ? 'Mystery' : f0(cur.m * 1000) + ' g') + ' ball' + (cur.v === 0 ? ', set down gently against the foam' : S.gate != null && b.t > 1.2 ? ': ' + cur.v.toFixed(1) + ' m/s at the light gate' : ' on the launcher'), cur.v === 0 ? 'no speed at all' : 'the flight is shown about ' + SLOW + ' times slower than it happens');
    if (b.mode === 'close' || b.mode === 'wait') return K0.header(g, p.setup === 'mass' ? 'One ball has been thrown: 20 g at ' + p.v.toFixed(1) + ' m/s dug ' + cm(a.d) : 'One ball has been thrown: ' + a.v.toFixed(1) + ' m/s dug ' + cm(a.d), p.setup === 'mass' ? 'three more balls, the same size but heavier, will go in at the same speed' : 'the same ball will now go in slower and faster');
    return K0.header(g, 'Opening the block', note);
  }
  function benchDrag(S, e) {
    const p = S.p, G = gl();
    if (e.id === 'plunger') {
      const m = p.setup === 'mass' ? (S.b.all[3].m) : p.setup === 'speed' ? p.m : p.mc, top = p.setup === 'mass' ? 15 : 25, k = p.setup === 'mass' ? 'v' : p.setup === 'speed' ? 'vt' : 'vc', lo = p.setup === 'mass' ? 0 : p.setup === 'speed' ? 8 : 3;
      if (e.phase === 'start') { S.hold = 0; S.grab = S.knob.slice(); S.aim = 0; S.pulled = 0; }
      const a = G.at(S, S.grab), z = G.at(S, [S.grab[0], S.grab[1] - 0.16, S.grab[2]]), dx = z.x - a.x, dy = z.y - a.y, u = clamp(((e.x - a.x) * dx + (e.y - a.y) * dy) / (dx * dx + dy * dy) * 0.16, 0, launcher(top, m).x);
      if (e.phase === 'move') { S.aim = clamp(Math.round(u / launcher(1, m).x * 2) / 2, 0, top); S.hold = launcher(S.aim, m).x; S.pulled = Math.max(S.pulled, S.hold); }
      if (e.phase === 'end') { const v = S.aim; S.hold = null; if (S.pulled > 0.004 && (v >= lo || p.setup === 'mass')) { p[k] = v; const t = S.t; if (!S.t) S.t = 1e-3; benchSetup(S); S.b.t = 0.5; } }
    }
    if (e.id === 'chalk') { const a = G.at(S, [0.108, 0, BLOCK.z]), z = G.at(S, [0.108, BLOCK.L, BLOCK.z]), dx = z.x - a.x, dy = z.y - a.y; const v = clamp(Math.round(((e.x - a.x) * dx + (e.y - a.y) * dy) / (dx * dx + dy * dy) * BLOCK.L * 200) / 200, 0.02, 0.18); if (Math.abs(v - p.line) > 1e-6) { p.line = v; benchSetup(S); } }
  }

  /* ============================================================
     WHY — two carts, one brake, a flash every tenth of a second
     ============================================================ */
  const WHY = { slow: 8, pre: 0.32, len: 0.30 };                     // shown 8 times slower; both carts roll in at full speed before the brakes bite at 0
  const whyRun = S => { const p = S.p; return memo(S, ['why', p.v1, p.v2, p.F].join(), () => brakePair({ v1: p.v1, v2: Math.max(p.v2, p.v1), F: p.F })); };
  const whyT = S => S.ta / WHY.slow - WHY.pre;                       // seconds on the track
  const whyEnd = S => { const R = whyRun(S); return Math.max(R.one.tStop, R.two.tStop); };
  const whyDone = S => whyT(S) > whyEnd(S) + 0.06;
  const ratio = S => whyRun(S).two.v0 || Math.max(S.p.v2, S.p.v1) / S.p.v1;
  const whole = S => { const r = ratio(S); return Math.abs(r - Math.round(r)) < 0.02 && r < 6.1 ? Math.round(r) : 0; };   // whole number of times as fast: the triangles then fit exactly
  function drawWhy(S, g) {
    const p = S.p, G = gl(), K0 = kit(), A = art(), R = whyRun(S), v2 = Math.max(p.v2, p.v1), D = clamp(R.two.d, 0.5, 5), Tm = Math.max(R.two.tStop, 0.2), W = Math.max(1.5, D + 0.62), Hb = W * 0.31, sx = (W * 0.86) / Tm, sz = Hb * 0.84 / v2, x0 = 0.02, zB = 0.20 + 0.070 * W, yB = 0.42;
    const nF = Math.min(60, R.two.strobe.length + R.one.strobe.length);
    const sc = G.scene(S, ['why', p.v1, v2, p.F].join(), K => {
      K.lab({ w: Math.max(3.2, W + 1.8), d: 1.6, top: 'slate', room: 0.10, at: [W / 2 - 0.2, 0.05, 0] });
      const len = 5.1, tr = [-0.16, 0.10].map(y => A.track(K, len, { at: [0 - 0.55 + 0.55, y, 0.055], every: 20 }));
      [-0.16, 0.10].forEach(y => { K.box([0.60, 0.094, 0.014], 'aluminium', { at: [-0.302, y, 0.047] }); A.gate(K, { at: [0, y, 0.10], rot: [0, 0, Math.PI / 2], w: 0.135, up: 0.03, down: 0.085 }); });
      if (R.two.hit || D > 4.4) [-0.16, 0.10].forEach(y => K.box([0.05, 0.10, 0.09], 'rubber', { at: [5 + 0.18, y, 0.10] }));
      const col = ['#F2A33C', '#4FA8F0'], carts = [0, 1].map(i => A.cart(K, { colour: col[i], l: WHY.len, w: 0.088, wr: 0.017 }));
      // what each flash caught: ghosts of the carts, left where they were
      const T = K.T, gm = i => new T.MeshBasicMaterial({ color: col[i], transparent: true, opacity: 0.30, depthWrite: false, toneMapped: false }), gh = [0, 1].map(i => K.swarm(40, new T.RoundedBoxGeometry(WHY.len, 0.086, 0.030, 2, 0.006), gm(i), { cast: false, order: 4 + i })), gt = [0, 1].map(i => K.swarm(40, new T.BoxGeometry(0.0045, 0.092, 0.0315), new T.MeshBasicMaterial({ color: col[i], toneMapped: false }), { cast: false }));
      // the board behind: a post for every flash, as tall as the speed at that moment
      const bd = K.group({ at: [x0, yB, zB] }); K.box([W * 1.0, 0.012, Hb * 1.24], 'plastic', { in: bd, at: [W * 0.45, 0.010, Hb * 0.40], m: { color: '#10161F', roughness: 0.7 }, bevel: 0.003 }); [0.05, 0.85].forEach(u => K.rod([x0 + W * u, yB + 0.02, 0], [x0 + W * u, yB + 0.02, zB], 0.006, 'chrome'));
      const ax = K.mat('glow', { color: '#8FA0B8' }); K.box([W * 0.90, 0.002, 0.003], ax, { in: bd, at: [W * 0.45, 0.002, 0], bevel: 0, cast: false }); K.box([0.003, 0.002, Hb * 0.92], ax, { in: bd, at: [0, 0.002, Hb * 0.46], bevel: 0, cast: false });
      const cap = K.screen(W * 0.90, 0.075 * W, { in: bd, at: [W * 0.45, 0.0030, -0.041 * W], rot: [Math.PI / 2, 0, 0], px: 2048, clear: true }); cap.paint('c', (x, w, h) => { x.fillStyle = '#C6D2E6'; x.font = '600 ' + h * 0.40 + 'px "IBM Plex Sans",sans-serif'; x.textBaseline = 'middle'; const st = Tm > 1.6 ? 0.5 : Tm > 0.5 ? 0.2 : 0.1; for (let t = 0; t <= Tm + 1e-6; t += st) { x.textAlign = t ? 'center' : 'left'; x.fillText(t.toFixed(1), Math.min(w * 0.97, t * sx / (W * 0.90) * w), h * 0.26); } x.textAlign = 'center'; x.fillText('seconds after the brakes bite', w / 2, h * 0.72); });
      const post = [0, 1].map(i => K.swarm(40, new T.BoxGeometry(0.011 * W, 0.004, 1).translate(0, 0, 0.5), new T.MeshBasicMaterial({ color: col[i], toneMapped: false }), { in: bd, cast: false }));
      // triangle tiles: the slow cart's triangle, copied into the fast cart's
      const a = R.one.tStop * sx, h = p.v1 * sz, sh = new T.Shape([new T.Vector2(0, 0), new T.Vector2(1, 0), new T.Vector2(0, 1)]), tg = new T.ExtrudeGeometry(sh, { depth: 0.005, bevelEnabled: false }).rotateX(Math.PI / 2), tile = K.swarm(40, tg, 'gloss', { in: bd, m: { color: '#FFFFFF', roughness: 0.35, emissive: '#8A5A18', emissiveIntensity: 0.35, side: T.DoubleSide } }), qI = new T.Quaternion(), qR = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI);
      const cells = []; { const r = whole(S); for (let j = 0; j < r; j++) for (let i = 0; i + j < r; i++) { cells.push([i, j, 0]); if (i + j < r - 1) cells.push([i, j, 1]); } }
      const fl = K.lamp('#DCE9FF', 0, { at: [W * 0.4, -1.1, 1.1] });
      return s => {
        const t = whyT(s), Q = whyRun(s), one = [Q.one, Q.two], n = Math.floor(t / 0.1 + 1e-6);
        [0, 1].forEach(i => { const q = one[i], c = carts[i], v = i ? v2 : s.p.v1, x = t < 0 ? v * t : q.at(t).x; c.position.set(x, i ? 0.10 : -0.16, 0.055); c.roll(x); let k = 0; if (t >= 0) q.strobe.forEach((f, j) => { if (f.t > t + 1e-9 || k >= 40) return; gh[i].at(k, f.x, i ? 0.10 : -0.16, 0.090); gt[i].at(k, f.x + WHY.len / 2, i ? 0.10 : -0.16, 0.090); post[i].at(k, f.t * sx + (i ? 0.0058 : -0.0058) * W, i ? 0.001 : -0.004, 0, [1, 1, Math.max(1e-4, f.v * sz)]); k++; }); gh[i].done(k); gt[i].done(k); post[i].done(k); });
        const f = t >= 0 && t < whyEnd(s) + 0.05 ? Math.exp(-(t / 0.1 - n) * 5) : 0; fl.intensity = 1.2 + 2.2 * f;
        const m = whyDone(s) ? Math.min(s.tiles || 0, cells.length) : 0; let k = 0; if (whyDone(s)) { for (let j = 0; j < m; j++) { const [i, jj, up] = cells[j]; tile.at(k, (i + up) * a, -0.012, (jj + up) * h, [a * 0.985, 1, h * 0.985], up ? qR : qI); tile.tint(k, up ? '#FFD9A0' : '#F2A33C'); k++; } if (cells.length > 1 && s.drag3) { const d = s.drag3; tile.at(k, d[0], -0.030, d[1], [a, 1, h], qI); tile.tint(k, '#FFE7C2'); k++; } } tile.done(k); tile.visible = k > 0;
      };
    }, { focus: [W / 2, 0.1, 0.1], radius: W * 0.75, env: 0.20, key: 1.1, rim: 0.4, frame: [[-0.12, -0.20, 0.04], [W - 0.04, yB, zB + Hb * 0.98]], refit: true, view: { theta: -1.50, phi: 0.27 } });
    G.draw(g, S, sc, { bg: '#0C1118' });
    const t = whyT(S), a = R.one, b = R.two, q1 = a.at(Math.max(0, t)), q2 = b.at(Math.max(0, t)), s1 = t < 0 ? p.v1 : q1.v, s2 = t < 0 ? v2 : q2.v, L = [], nar = g.w < 560, X1 = t < 0 ? p.v1 * t : q1.x, X2 = t < 0 ? v2 * t : q2.x, done = whyDone(S), same = v2 === p.v1, r = v2 / p.v1;
    L.push({ at: [X1, -0.20, 0.10], text: t >= a.tStop ? 'stopped: ' + f2(a.d) + ' m, ' + f2(a.tStop) + ' s' : s1.toFixed(1) + ' m/s', side: 'b', colour: '#FFC36B' });
    L.push({ at: [X2, 0.10, 0.13], text: t >= b.tStop ? (b.hit ? 'hit the end at ' + b.vHit.toFixed(1) + ' m/s' : 'stopped: ' + f2(b.d) + ' m, ' + f2(b.tStop) + ' s') : s2.toFixed(1) + ' m/s', side: 't', colour: '#8CCBFF' });
    if (done && !nar) L.push({ at: [x0 + 0.004, yB, zB + v2 * sz * 0.96], text: 'height = speed', side: 'l' });
    const n2 = whole(S) * whole(S);
    if (done && n2 > 1 && !b.hit) { const m = S.tiles || 0; if (m < n2) { S.tileAt = [x0 + R.one.tStop * sx * 0.33, yB - 0.03, zB + p.v1 * sz * 0.33]; G.handle(g, S, S.drag3 ? [x0 + S.drag3[0] + R.one.tStop * sx * 0.33, yB - 0.03, zB + S.drag3[1] + p.v1 * sz * 0.33] : S.tileAt, 'tile'); } L.push({ at: [x0 + b.tStop * sx * 0.62, yB, zB + v2 * sz * 0.42], text: m >= n2 ? n2 + ' slow triangles fill the fast one' : (m || 'no') + ' of the slow cart’s triangles laid', side: 0.2 - 1.2 }); }
    G.labels(g, S, L);
    K0.header(g, t < 0 ? 'Slow cart ' + p.v1.toFixed(1) + ' m/s, fast cart ' + v2.toFixed(1) + ' m/s: the brakes bite at the light gates' : t < a.tStop && t < b.tStop ? t.toFixed(1) + ' s: slow cart ' + s1.toFixed(1) + ' m/s, fast cart ' + s2.toFixed(1) + ' m/s' : !done && !same && t < b.tStop ? 'Slow cart stopped at ' + f2(a.tStop) + ' s. The fast one is still doing ' + s2.toFixed(1) + ' m/s' : same ? 'Same speed, same brake: both stop after ' + f2(a.d) + ' m' : b.hit ? 'The fast cart ran out of track, still doing ' + b.vHit.toFixed(1) + ' m/s' : cap(times(r)) + ' the time × ' + times(r) + ' the average speed = ' + times(r * r) + ' the distance',
      done && !same && n2 > 1 && !b.hit && (S.tiles || 0) < n2 ? 'pick up the slow cart’s triangle and fill the fast cart’s with copies' : 'the same ' + p.F.toFixed(1) + ' N brake on both 1 kg carts · a flash every 0.1 s · shown 8 times slower');
  }
  const cap = t => t[0].toUpperCase() + t.slice(1);
  function whyDrag(S, e) {
    if (e.id !== 'tile' || !S.tileAt) return; const G = gl(), p = S.p, R = whyRun(S), A0 = S.tileAt, a = G.at(S, A0), x = G.at(S, [A0[0] + 0.1, A0[1], A0[2]]), z = G.at(S, [A0[0], A0[1], A0[2] + 0.1]), ux = [(x.x - a.x) * 10, (x.y - a.y) * 10], uz = [(z.x - a.x) * 10, (z.y - a.y) * 10], det = ux[0] * uz[1] - ux[1] * uz[0], dx = e.x - a.x, dy = e.y - a.y;
    const u = (dx * uz[1] - dy * uz[0]) / det, w = (ux[0] * dy - ux[1] * dx) / det; if (e.phase === 'start') { S.drag3 = [0, 0]; S.far = 0; } if (e.phase === 'move') { S.drag3 = [u, w]; S.far = Math.max(S.far, Math.hypot(u, w)); }
    if (e.phase === 'end') { S.drag3 = null; if (S.far > 0.03 || true) S.tiles = Math.min(whole(S) * whole(S), (S.tiles || 0) + 1); }
  }

  /* ============================================================
     CRASH — two driverless test cars and a foam target
     ============================================================ */
  const RS = 0.05, LANE = 1.9, ROLL = 0.7;                          // the test track is drawn at 1 : 20 of the scene's metre; the cars come in for 0.7 s before they "see" the target
  const crashRun = S => { const p = S.p; return memo(S, ['crash', p.s1, p.s2, p.gap, p.road, p.react, p.load].join(), () => { const f = mph => carStop({ mph, react: p.react, road: p.road, gap: p.gap, m: p.load }); return { a: f(p.s1), b: f(p.s2) }; }); };
  const crashRate = S => { const R = crashRun(S); return clamp((Math.max(R.a.tEnd, R.b.tEnd) + ROLL) / 9, 0.2, 1); };
  const crashT = S => S.ta * crashRate(S) - ROLL;
  const crashDone = S => { const R = crashRun(S); return crashT(S) > Math.max(R.a.tEnd, R.b.tEnd) + 0.12; };
  const FB = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 3; k++) FB.push([i, j, k]);   // the foam target: 36 blocks
  function drawCrash(S, g) {
    const p = S.p, G = gl(), K0 = kit(), A = art(), R = crashRun(S), wet = p.road === 'wet', lenR = 130;
    const sc = G.scene(S, 'crash' + p.road, K => {
      const T = K.T, w = K.group(); w.scale.setScalar(RS);
      K.sky({ elevation: wet ? 16 : 34, azimuth: 215, clouds: wet ? 0.95 : 0.45, haze: wet ? 1 : 0.4, r: 60 });
      K.terrain(30, 26, 90, 70, (u, v) => { const x = (u - 0.5) * 30, y = (v - 0.5) * 26, d = Math.max(0, Math.abs(y - 0) - 1.4), e = Math.max(0, Math.hypot(x, y) - 7); return -0.012 + (d > 0 ? 0.012 * Math.sin(x * 2.3) * Math.sin(y * 1.7) * Math.min(1, d) : 0) + Math.pow(e / 8, 2) * (1.0 + 0.7 * Math.sin(x * 0.55 + 1) + 0.6 * Math.cos(y * 0.7)); }, (u, v, z) => { const n = A.hsh(Math.floor(u * 90), Math.floor(v * 70)); return z > 0.25 ? (n > 0.5 ? '#3E5F3A' : '#48693F') : n > 0.6 ? '#6F9150' : n > 0.3 ? '#668A4B' : '#7A9A58'; }, { receive: true });
      // the road: dark asphalt with a painted edge, dashes, and distances on boards
      const road = K.box([lenR, 9.4, 0.12], 'slate', { in: w, at: [lenR / 2 - 32, 0, -0.06], bevel: 0, m: { color: wet ? '#6B7078' : '#9A9EA6', roughness: wet ? 0.10 : 0.85, envMapIntensity: wet ? 1.7 : 0.6, clearcoat: wet ? 1 : 0, clearcoatRoughness: 0.08 } }); road.material.map = road.material.map.clone(); road.material.map.repeat.set(26, 2); road.material.map.needsUpdate = true; K.sc.trash.push(road.material.map);
      const wh = K.mat('matt', { color: '#F2F2EC' }); [-4.4, 4.4].forEach(y => K.box([lenR, 0.14, 0.012], wh, { in: w, at: [lenR / 2 - 32, y, 0.006], bevel: 0, cast: false })); for (let x = -30; x < 98; x += 6) K.box([3, 0.12, 0.012], wh, { in: w, at: [x + 1.5, 0, 0.006], bevel: 0, cast: false });
      for (let x = 0; x <= 90; x += 10) { const q = K.group({ in: w, at: [x, 5.6, 0] }); K.cyl(0.035, 1.0, 'aluminium', { in: q }); const s = K.screen(0.95, 0.5, { in: q, at: [0, -0.04, 1.2], rot: [Math.PI / 2, 0, 0], px: 256, lit: false }); K.box([1.02, 0.03, 0.56], 'plastic', { in: q, at: [0, 0, 1.2], m: { color: '#20262F' } }); s.paint(x, (c, W, H) => { c.fillStyle = '#F6D64A'; c.fillRect(0, 0, W, H); c.fillStyle = '#15181E'; c.font = '700 ' + H * 0.72 + 'px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(x + ' m', W / 2, H * 0.54); }); }
      // cones along the far edge, trees beyond, and the line where the cars first see the target
      for (let x = -4; x < 96; x += 5) { const q = K.group({ in: w, at: [x + 2.4, 4.9, 0] }); K.lathe([[0.16, 0.03], [0.035, 0.52], [0, 0.52]], 'plastic', { in: q, seg: 20, m: { color: '#F0642A' } }); K.lathe([[0.112, 0.20], [0.082, 0.31]], 'plastic', { in: q, seg: 20, m: { color: '#FFFFFF' } }); K.box([0.36, 0.36, 0.03], 'plastic', { in: q, at: [0, 0, 0.015], m: { color: '#F0642A' } }); }
      for (let i = 0; i < 46; i++) { const x = -34 + i * 3.1 + A.hsh(i, 2) * 3, y = 14 + A.hsh(i, 3) * 26, h = 4 + A.hsh(i, 4) * 5; K.cyl(0.18, h * 0.45, 'wood', { in: w, at: [x, y, -0.2], seg: 8, m: { color: '#5A4634', map: null } }); K.blob(h * 0.33, (a, b, c) => 1 + 0.16 * Math.sin(a * 7 + i) * Math.sin(b * 6) + 0.12 * Math.sin(c * 9 + i * 2), 'leaf', { in: w, at: [x, y, h * 0.62], seg: 18, m: { color: ['#3F6B34', '#4F7D3C', '#5B8743'][i % 3], roughness: 0.9, sheen: 0 } }); }
      K.box([0.5, 8.8, 0.013], K.mat('matt', { color: '#FFD84A' }), { in: w, at: [0, 0, 0.007], bevel: 0, cast: false });
      const strip = c => K.box([1, 1.05, 0.010], K.mat('matt', { color: c, roughness: 0.8 }), { in: w, bevel: 0, cast: false }), st = [0, 1].map(() => [strip('#3D8BE0'), strip('#F0812E')]), sk = [0, 1].map(() => [-1, 1].map(() => K.box([1, 0.20, 0.004], K.mat('rubber', { color: '#0C0D10' }), { in: w, bevel: 0, cast: false })));
      const cars = [A.car(K, { in: w, colour: '#2E63B8', plate: 'CAR A' }), A.car(K, { in: w, colour: '#C2332E', plate: 'CAR B' })];
      const foam = [0, 1].map(i => { const s = K.swarm(36, new T.RoundedBoxGeometry(0.60, 0.44, 0.46, 2, 0.05), 'foam', { in: w }); FB.forEach(([a, b, c], n) => s.tint(n, (a + b + c) % 2 ? '#F4F4F0' : '#E8453A')); return s; }), eu = new T.Euler(), qn = new T.Quaternion();
      const spray = [0, 1].map(() => K.puffs(18, { in: w, spread: 0.5, rise: 0.7, size: 1.0, life: 0.5, alpha: 0.30, color: wet ? '#E8F0F6' : '#CFCBC2' }));
      return s => {
        const q = s.p, Q = crashRun(s), t = crashT(s), rr = [Q.a, Q.b];
        rr.forEach((r, i) => {
          const sgn = i ? -1 : 1, v0 = (i ? q.s2 : q.s1) * MPH, u = t < 0 ? { x: v0 * t, v: v0 } : rowAt(r, t), c = cars[i], hit = !r.stops, th = t - r.tEnd, y = sgn * LANE; let x = u.x, push = 0;
          if (hit && th > 0) { const d = Math.min(3.2, r.vHit * r.vHit / 26); push = d * (1 - Math.exp(-th * r.vHit / Math.max(0.3, d))); x = q.gap + push; }
          c.position.set(x - 4.1, y, 0); c.roll(x); const br = t > q.react && (t < r.tEnd); c.brake(t > q.react); c.dip(br ? 0.022 * sm((t - q.react) * 6) : 0); 
          const xr = Math.min(r.dReact, x), xb = Math.max(0, x - r.dReact); const [s0, s1] = st[i]; s0.visible = x > 0.05; s0.scale.x = Math.max(0.01, clamp(xr, 0, q.gap)); s0.position.set(clamp(xr, 0, q.gap) / 2, y, 0.012); s1.visible = xb > 0.05 && r.braked; const eb = Math.min(xb, q.gap - r.dReact); s1.scale.x = Math.max(0.01, eb); s1.position.set(r.dReact + eb / 2, y, 0.012); sk[i].forEach((m, k) => { m.visible = xb > 1 && r.braked; m.scale.x = Math.max(0.01, eb); m.position.set(r.dReact + eb / 2 - 0.8, y + (k ? 0.76 : -0.76), 0.020); });
          spray[i].position.set(x - 3.4, y, 0.15); spray[i].emit = br ? Math.min(1, u.v / 8) * (wet ? 1 : 0.5) : 0; spray[i].step(s.ta);
          FB.forEach(([a, b, cc], n) => { const hx = A.hsh(n, 5 + i), hy = A.hsh(n, 7 + i) - 0.5, hz = A.hsh(n, 9 + i), x0 = q.gap + 0.32 + a * 0.62, y0 = y + (b - 1.5) * 0.45, z0 = 0.24 + cc * 0.47; if (!hit || th <= 0) { foam[i].at(n, x0, y0, z0); return; } const T1 = Math.max(0, th - a * 0.03), vx = r.vHit * (0.55 + 0.6 * hx), vy = hy * r.vHit * 0.55, vz = r.vHit * (0.10 + 0.32 * hz), tf = (vz + Math.sqrt(vz * vz + 2 * G0 * (z0 - 0.23))) / G0, tt = Math.min(T1, tf), sl = Math.max(0, T1 - tf), dr = 1 - Math.exp(-sl * 2.2); const zz = z0 + vz * tt - G0 * tt * tt / 2, xx = Math.max(x0 + vx * tt * 0.8 + vx * 0.22 * dr, x + 0.35), yy = y0 + vy * tt + vy * 0.25 * dr; eu.set(hy * 5 * tt, hx * 6 * tt, hz * 4 * tt); foam[i].at(n, xx, yy, Math.max(0.23, zz), null, qn.setFromEuler(eu)); }); foam[i].done(36);
        });
      };
    }, { focus: [p.gap * RS - 0.4, 0, 0.05], radius: 1.7, env: 0.5, frame: [[(p.gap - 11) * RS, -3.4 * RS, 0], [(p.gap + 4.5) * RS, 3.6 * RS, 2.3 * RS]], refit: true, view: { theta: -0.62, phi: 0.20 }, id: 'crash' });
    if (sc) { const f = p.gap * RS - 0.35, r = sc.sun._r; if (sc._fx !== f) { sc._fx = f; const d = sc.sun.position.clone().sub(sc.sun.target.position); sc.sun.target.position.set(f, 0, 0.05); sc.sun.position.copy(sc.sun.target.position).add(d); } sc.o.frame = [[(p.gap - 11) * RS, -3.4 * RS, 0], [(p.gap + 4.5) * RS, 3.6 * RS, 2.3 * RS]]; }
    G.draw(g, S, sc, { bg: BG });
    const t = crashT(S), nar = g.w < 560, L = [], res = [R.a, R.b], sp = [p.s1, p.s2], now = res.map((r, i) => t < 0 ? sp[i] : t >= r.tEnd ? 0 : rowAt(r, t).mph), xs = res.map((r, i) => t < 0 ? sp[i] * MPH * t : rowAt(r, t).x), done = crashDone(S);
    res.forEach((r, i) => { const y = i ? -LANE : LANE, end = t >= r.tEnd, x = Math.min(xs[i], p.gap); L.push({ at: [(x - 2.2) * RS, y * RS, 1.55 * RS], text: 'car ' + 'AB'[i] + ': ' + (end ? (r.stops ? 'stopped' : 'hit at ' + r.mphHit.toFixed(0) + ' mph') : now[i].toFixed(0) + ' mph'), sub: nar ? null : 'began at ' + sp[i] + ' mph', side: 't', colour: i ? '#FF9C92' : '#9CC8FF' }); });
    if (done && !nar) { const i = 0, r = R.a; L.push({ at: [r.dReact / 2 * RS, LANE * RS, 0.01], text: 'thinking ' + r.dReact.toFixed(1) + ' m', side: 'l', colour: '#8CC2FF' }); if (r.braked) L.push({ at: [(r.dReact + Math.min(r.dBrake, p.gap - r.dReact) / 2) * RS, LANE * RS, 0.01], text: 'braking ' + Math.min(r.dBrake, p.gap - r.dReact).toFixed(1) + ' m', side: 'l', colour: '#FFB27A' }); }
    G.handle(g, S, [(p.gap + 0.9) * RS, 0, 0.9 * RS], 'foam'); if (t <= -ROLL + 0.02) L.push({ at: [(p.gap + 0.4) * RS, -LANE * RS, 1.3 * RS], text: 'foam targets', sub: nar ? null : p.gap + ' m from the yellow line', side: 'r' });
    G.labels(g, S, L);
    const A1 = R.a, B1 = R.b, r2 = p.react.toFixed(1), one = A1.stops !== B1.stops, H = one ? (A1.stops ? B1 : A1) : B1;
    K0.header(g, t <= -ROLL + 0.02 ? 'Two test cars, ' + p.s1 + ' and ' + p.s2 + ' mph, ' + p.gap + ' m from the foam' : t < 0 ? 'Side by side at ' + p.s1 + ' and ' + p.s2 + ' mph' : t < p.react && !done ? 'Thinking time: ' + (p.react - t).toFixed(1) + ' s before the brakes go on' : !done ? 'Braking: car A now at ' + now[0].toFixed(0) + ' mph, car B at ' + now[1].toFixed(0) + ' mph' : A1.stops && B1.stops ? 'Both stopped in time, ' + (Math.min(A1.spare, B1.spare) < 1 ? 'the closer one with only ' + (Math.min(A1.spare, B1.spare) * 100).toFixed(0) + ' cm to spare' : 'the closer one with ' + Math.min(A1.spare, B1.spare).toFixed(0) + ' m to spare') : one ? 'One car stopped. The other hit at ' + H.mphHit.toFixed(0) + ' mph, with ' + (H.left * 100).toFixed(0) + ' % of its energy left' : 'Both hit: car A at ' + A1.mphHit.toFixed(0) + ' mph, car B at ' + B1.mphHit.toFixed(0) + ' mph',
      ROAD[p.road].name + ' · ' + r2 + ' s to react · ' + (crashRate(S) < 0.97 ? 'shown ' + (1 / crashRate(S)).toFixed(1) + ' times slower · ' : '') + 'blue: thinking, orange: braking');
  }
  function crashDrag(S, e) { if (e.id !== 'foam') return; const G = gl(), a = G.at(S, [0, 0, 0.9 * RS]), z = G.at(S, [S.p.gap * RS, 0, 0.9 * RS]), x1 = G.at(S, [(S.p.gap - 1) * RS, 0, 0.9 * RS]); if (e.phase !== 'move') return; const dx = z.x - x1.x, dy = z.y - x1.y, u = ((e.dx) * dx + e.dy * dy) / Math.max(1, dx * dx + dy * dy); S.gapF = (S.gapF == null || Math.abs(S.gapF - S.p.gap) > 1 ? S.p.gap : S.gapF) + clamp(u, -6, 6); const v = clamp(Math.round(S.gapF), 10, 90); if (v !== S.p.gap) { S.p.gap = v; setup(S); } }

  /* two cameras on one scene: the whole place on the left, a close-up on the right. o.box is what the second camera must
     hold, in the scene's units; o.cap names it on the picture */
  function split(S, g, sc, o) {
    const G = gl(), nar = g.w < 560, wr = Math.round(g.w * (nar ? 0.42 : 0.36)), a = { x: 0, y: 0, w: g.w - wr, h: g.h }, b = { x: g.w - wr + 2, y: 46, w: wr - 2, h: g.h - 46 };
    G.draw(g, S, sc, { bg: o.bg || BG, rect: a });
    if (!S.cam2 || S.cam2._for !== S.p.setup) { S.cam2 = Camera({ theta: o.theta, phi: o.phi, dist: 1, target: [0, 0, 0], fov: 0.5 }); S.cam2._for = S.p.setup; S.cam2.minDist = 0.001; S.cam2.maxDist = 50; }
    const c = S.cam2, B = o.box, k = Math.min(b.w, b.h) / (2 * Math.tan(c.fov / 2)), W = B[1][0] - B[0][0], H = B[1][2] - B[0][2], keep = S._gl3; c.target = [0, 1, 2].map(i => (B[0][i] + B[1][i]) / 2); c.dist = Math.max(W * k / b.w, H * k / b.h) * 1.12 + (B[1][1] - B[0][1]) / 2;
    if (sc) { const f = sc.o.frame; G.draw(g, S, sc, { bg: o.bg || BG, rect: b, cam: c }); sc.o.frame = f; S._gl3 = keep || sc; }
    const x = g.ctx; x.save(); x.strokeStyle = 'rgba(231,237,251,.75)'; x.lineWidth = 2; x.strokeRect(b.x, b.y, b.w - 1, b.h - 1); x.font = '600 ' + (nar ? 11 : 12) + 'px "IBM Plex Sans",sans-serif'; const tw = x.measureText(o.cap).width + 14; x.fillStyle = 'rgba(9,13,23,.86)'; x.fillRect(b.x + 1, b.y + b.h - 24, Math.min(tw, b.w - 2), 23); x.fillStyle = '#E7EDFB'; x.textBaseline = 'middle'; x.fillText(o.cap, b.x + 8, b.y + b.h - 12, b.w - 12); x.restore();
    return { a, b, cam: c };
  }
  /* a plain sky for worlds that are not Earth: one colour overhead, another at the horizon */
  function dome(K, top, low, r) { const T = K.T, c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'), q = x.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, top); q.addColorStop(0.36, top); q.addColorStop(0.5, low); q.addColorStop(1, low); x.fillStyle = q; x.fillRect(0, 0, 4, 256); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; K.sc.trash.push(t); const m = new T.Mesh(new T.SphereGeometry(r || 40, 32, 32).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ map: t, side: T.BackSide, depthWrite: false, toneMapped: false })); m.renderOrder = -10; m.frustumCulled = false; K.root.add(m); return m; }

  /* ============================================================
     GRAVITY — one probe, one box of soil, four worlds
     ============================================================ */
  const GS = 0.2, LIFT = 2.0, HANG = 1.0, GSLOW = 4, TOP = 0.50, REFD = { m: 40, h: 1 };       // drawn at 1 : 5; soil surface 0.50 m above the ground; the first drop is 40 kg from 1 m on Earth
  const dropRun = S => { const p = S.p; return memo(S, ['g', p.mp, p.h, p.world].join(), () => ({ now: probeDrop({ m: p.mp, h: p.h, world: p.world }), ref: probeDrop({ m: REFD.m, h: REFD.h, world: 'earth' }) })); };
  const dropPhase = S => { const R = dropRun(S).now, t = S.ta; if (S.lift != null) return { ph: 'lift', z: S.lift, sunk: 0 }; if (S.p.h <= 0) return { ph: 'end', z: 0, sunk: R.depth }; if (t < LIFT) return { ph: 'lift', z: S.p.h * sm(t / LIFT), sunk: 0 }; if (t < LIFT + HANG) return { ph: 'hang', z: S.p.h, sunk: 0 }; const u = (t - LIFT - HANG) / GSLOW; if (u < R.tFall) { const r = rowAt(R, u); return { ph: 'fall', z: r.z, v: r.v, sunk: 0 }; } const w = (u - R.tFall) * GSLOW / 0.7, s = R.depth * (1 - Math.pow(1 - clamp(w, 0, 1), 2)); return { ph: w >= 1.25 ? 'end' : 'sink', z: -s, sunk: s }; };
  const PLACE = {
    earth: { sky: '#', ground: ['#7E9A57', '#6E8C4C', '#8AA463'], bump: 0.10, name: 'Earth', key: 3.0 },
    moon: { ground: ['#8C8A86', '#7B7975', '#A09D98'], bump: 0.5, name: 'the Moon', key: 3.6, env: 0.10 },
    mars: { top: '#A7785A', low: '#E2B58C', ground: ['#A9572F', '#94492A', '#BD6B3E'], bump: 0.35, name: 'Mars', key: 2.6, env: 0.42 },
    double: { top: '#1C4A57', low: '#8FCFC4', ground: ['#5C5470', '#4D4660', '#6F6687'], bump: 0.8, name: 'an imagined planet with twice Earth’s pull', key: 2.8, env: 0.42 } };
  function drawGravity(S, g) {
    const p = S.p, G = gl(), K0 = kit(), A = art(), W = PLACE[p.world], Hm = Math.max(3, Math.ceil(p.h) + 1), hs = Math.max(p.h, S.lift || 0);
    const sc = G.scene(S, ['grav', p.world, Hm].join(), K => {
      const T = K.T, w = K.group(); w.scale.setScalar(GS); const hh = A.hsh;
      if (p.world === 'earth') K.sky({ elevation: 40, azimuth: 215, clouds: 0.5, r: 26 }); else if (p.world === 'moon') { K.space({ r: 26 }); const e = K.group({ at: [-7.5, 17, 5.2], rot: [0.4, 0.2, 0.6] }); K.planet(1.35, 'earth8b', (x, a, b) => { x.fillStyle = '#1B4E8C'; x.fillRect(0, 0, a, b); for (let i = 0; i < 240; i++) { const u = hh(i % 9, 1) * a + (hh(i, 2) - 0.5) * 190, v = b * (0.2 + 0.6 * hh(i % 9, 3)) + (hh(i, 4) - 0.5) * 120; x.fillStyle = ['#4E7A3E', '#7C8A4C', '#A58F5E', '#3F6B3A'][i % 4]; x.globalAlpha = 0.8; x.beginPath(); x.ellipse(u, v, 16 + hh(i, 5) * 44, 8 + hh(i, 6) * 26, hh(i, 7) * 3, 0, TAU); x.fill(); } x.fillStyle = '#FFFFFF'; for (let i = 0; i < 420; i++) { x.globalAlpha = 0.16 + 0.3 * hh(i, 8); x.beginPath(); x.ellipse(hh(i, 9) * a, hh(i, 10) * b, 14 + hh(i, 11) * 60, 3 + hh(i, 12) * 10, (hh(i, 13) - 0.5) * 0.8, 0, TAU); x.fill(); } x.globalAlpha = 0.95; x.fillRect(0, 0, a, b * 0.06); x.fillRect(0, b * 0.92, a, b * 0.08); x.globalAlpha = 1; }, { in: e, atmosphere: '#7FB8FF', m: { emissive: '#223344', emissiveIntensity: 0.4 } }); }
      else dome(K, W.top, W.low, 26);
      // the ground: flat round the tower, hills (and on the Moon, craters) beyond
      const cr = Array.from({ length: 26 }, (_, i) => { const a = hh(i, 21) * TAU, r = 1.4 + hh(i, 22) * 9; return [Math.cos(a) * r, Math.sin(a) * r, 0.18 + hh(i, 23) * 0.9]; });
      K.terrain(34, 34, 150, 150, (u, v) => { const x = (u - 0.5) * 34, y = (v - 0.5) * 34, d = Math.hypot(x, y), f = clamp((d - 0.9) / 3, 0, 1); let z = f * W.bump * (0.10 * Math.sin(x * 1.7 + 1) * Math.cos(y * 1.3) + 0.05 * Math.sin(x * 4.1 + y * 2.7)) + Math.pow(Math.max(0, d - 7) / 9, 1.8) * W.bump * 2.6 * (0.55 + 0.45 * Math.sin(Math.atan2(y, x) * 5 + 0.7 * Math.sin(Math.atan2(y, x) * 11))); if (p.world === 'moon' || p.world === 'mars') cr.forEach(([a, b, r], i) => { if (p.world === 'mars' && i % 3) return; const q = Math.hypot(x - a, y - b) / r; if (q < 1.6) z += r * 0.22 * (q < 1 ? q * q - 0.75 : 0.25 * Math.exp(-(q - 1) * 5)) * Math.min(1, d); }); return z - 0.002; }, (u, v, z, s) => { const n = hh(Math.floor(u * 150), Math.floor(v * 150) + 3), c = W.ground; return n > 0.66 ? c[2] : n > 0.33 ? c[0] : c[1]; });
      const rk = K.swarm(90, new T.DodecahedronGeometry(1, 0), 'stone', { m: { color: W.ground[1], roughness: 1, map: null, bumpMap: null } }), q0 = new T.Quaternion(), eu = new T.Euler(); for (let i = 0; i < 90; i++) { const a = hh(i, 31) * TAU, r = 0.7 + Math.pow(hh(i, 32), 1.6) * 9, s = 0.012 + 0.05 * Math.pow(hh(i, 33), 3) * (1 + r * 0.3); eu.set(i, i * 2, i * 3); rk.at(i, Math.cos(a) * r, Math.sin(a) * r, s * 0.3 + (r > 4 ? 0.03 : 0), [s, s * 0.8, s * 0.7], q0.setFromEuler(eu)); if (p.world === 'earth') rk.tint(i, '#8C8A84'); } rk.done(90);
      if (p.world === 'earth') for (let i = 0; i < 26; i++) { const a = 0.4 + i / 26 * 2.4, r = 5.5 + hh(i, 41) * 5, x = Math.cos(a) * r, y = Math.sin(a) * r, h = 0.9 + hh(i, 42) * 0.8; K.cyl(0.04, h * 0.5, 'wood', { at: [x, y, 0], seg: 8, m: { map: null, color: '#5A4634' } }); K.blob(h * 0.36, (a, b, c) => 1 + 0.16 * Math.sin(a * 7 + i) * Math.sin(b * 6) + 0.12 * Math.sin(c * 9 + i * 2), 'leaf', { at: [x, y, h * 0.75], seg: 20, m: { color: ['#3F6B34', '#4F7D3C', '#5B8743'][i % 3], roughness: 0.9, sheen: 0 } }); }
      // the box of test soil that travels with the tower: a glass front, a cut face, two bays
      const Y = -0.13, bx = K.group({ in: w }); K.box([1.24, 0.46, 0.05], 'steel', { in: bx, at: [-0.27, Y + 0.20, 0.055], bevel: 0.008 }); [[-0.87, 0], [-0.27, 0], [0.33, 0]].forEach(([x]) => K.box([0.03, 0.44, 0.46], 'steel', { in: bx, at: [x, Y + 0.20, 0.31], bevel: 0.006 })); K.box([1.24, 0.03, 0.46], 'steel', { in: bx, at: [-0.27, Y + 0.41, 0.31], bevel: 0.006 });
      const soil = K.sc && K.screen(1.17, 0.42, { in: bx, at: [-0.27, Y, 0.29], rot: [Math.PI / 2, 0, 0], px: 1400, lit: false, rough: 0.95 }); soil.paint('s', (x, a, b) => { x.fillStyle = '#8A5F3F'; x.fillRect(0, 0, a, b); for (let i = 0; i < 9000; i++) { x.fillStyle = ['#A3764F', '#6E4A30', '#93683F', '#5E3F29', '#B58A62'][i % 5]; x.globalAlpha = 0.5; const s = 1 + hh(i, 51) * 5; x.fillRect(hh(i, 52) * a, hh(i, 53) * b, s, s * 0.8); } x.globalAlpha = 1; });
      K.box([1.17, 0.40, 0.42], 'soil', { in: bx, at: [-0.27, Y + 0.2005, 0.29], bevel: 0, m: { color: '#C79A74' } });
      K.box([1.20, 0.012, 0.44], 'glass', { in: bx, at: [-0.27, Y - 0.10, 0.30], bevel: 0, m: { opacity: 0.05 } });
      const ru = [-0.80, -0.20].map(x => { const s = K.screen(0.11, 0.42, { in: bx, at: [x, Y - 0.107, 0.29], rot: [Math.PI / 2, 0, 0], px: 256, clear: true }); s.paint('r', (c, a, b) => { c.fillStyle = 'rgba(12,16,24,.72)'; c.fillRect(0, 0, a, b); c.fillStyle = '#FFFFFF'; c.font = '700 ' + a * 0.26 + 'px "IBM Plex Sans",sans-serif'; c.textBaseline = 'middle'; for (let d = 0; d <= 40; d++) { const y = d / 42 * b; c.fillRect(0, y, a * (d % 5 ? 0.18 : 0.38), d % 5 ? 2 : 4); if (d % 10 === 0) c.fillText(d + (d ? '' : ' cm'), a * 0.42, Math.max(a * 0.15, y)); } }); return s; });
      const probe = (m, x) => { const q = K.group({ in: w, at: [x, Y, 0] }), l = m / (7850 * Math.PI * 0.0121); K.lathe([[0, 0], [0.004, 0.002], [0.034, 0.10], [0.035, 0.11], [0.035, 0.43], [0, 0.43]], 'steel', { in: q }); K.cyl(0.055, 0.02, 'castIron', { in: q, at: [0, 0, 0.43] }); K.cyl(0.11, l, 'gloss', { in: q, at: [0, 0, 0.45], m: { color: m > 30 ? '#2E63B8' : m > 15 ? '#D8622B' : '#D9A92E', roughness: 0.3, metalness: 0.2 }, bevel: 0.006 }); K.tube([[-0.03, 0, 0.45 + l], [-0.03, 0, 0.49 + l], [0.03, 0, 0.49 + l], [0.03, 0, 0.45 + l]], 0.007, 'chrome', { in: q, tension: 0.2 }); q.top = 0.495 + l; const lb = K.screen(0.15, 0.06, { in: q, at: [0, -0.1115, 0.45 + Math.max(l / 2, 0.03)], rot: [Math.PI / 2, 0, 0], px: 256, clear: true }); lb.paint(m, (c, a, b) => { c.fillStyle = '#FFFFFF'; c.font = '700 ' + b * 0.85 + 'px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(m + ' kg', a / 2, b * 0.55); }); return q; };
      const ref = probe(REFD.m, -0.57), mov = {}; [10, 20, 40].forEach(m => { mov[m] = probe(m, 0.03); });
      // the tower: a lattice mast in one-metre sections behind the box, a pulley arm, a winch with a crank
      const mast = K.group({ in: w, at: [0.03, 0.62, 0] }), st = K.mat('steel', { color: '#D9DEE4' }), leg = [[-0.16, -0.10], [0.16, -0.10], [0, 0.16]], ht = Hm + 0.55; leg.forEach(([x, y]) => K.rod([x, y, 0], [x, y, ht], 0.022, st, { in: mast, seg: 12 }));
      const nb = Math.round(ht / 0.5), br = K.swarm(nb * 6, new T.CylinderGeometry(0.010, 0.010, 1, 6).rotateX(Math.PI / 2).translate(0, 0, 0.5), st, { in: mast }), zz = new T.Vector3(0, 0, 1), dv = new T.Vector3(), qq = new T.Quaternion(); let bi = 0; for (let k = 0; k < nb; k++) for (let e = 0; e < 3; e++) { const a = leg[e], b = leg[(e + 1) % 3], z0 = k * ht / nb, z1 = (k + 1) * ht / nb; [[a, z0, b, z1], [a, z0, b, z0]].forEach(([u, za, v, zb]) => { dv.set(v[0] - u[0], v[1] - u[1], zb - za); const l = dv.length(); qq.setFromUnitVectors(zz, dv.normalize()); br.at(bi++, u[0], u[1], za, [1, 1, l], qq); }); } br.done(bi);
      for (let k = 1; k <= Hm; k++) { const s = K.screen(0.34, 0.15, { in: mast, at: [0.34, -0.12, k + TOP], rot: [Math.PI / 2, 0, 0], px: 256, lit: false }); K.box([0.36, 0.02, 0.17], 'plastic', { in: mast, at: [0.34, -0.105, k + TOP], m: { color: '#20262F' } }); s.paint(k, (c, a, b) => { c.fillStyle = '#F6D64A'; c.fillRect(0, 0, a, b); c.fillStyle = '#14181F'; c.font = '700 ' + b * 0.86 + 'px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k + ' m', a / 2, b * 0.55); }); }
      K.box([0.10, 0.98, 0.07], st, { in: mast, at: [0, -0.34, ht], bevel: 0.01 }); K.cyl(0.07, 0.03, 'brass', { in: mast, at: [-0.015, -0.75, ht - 0.07], dir: [1, 0, 0] }); K.box([0.8, 0.7, 0.05], 'steel', { in: w, at: [0.03, 0.62, 0.02], bevel: 0.01 });
      const wx = 0.62, wn = K.group({ in: w, at: [wx, 0.30, 0.38] }); K.box([0.34, 0.24, 0.30], 'gloss', { in: w, at: [wx, 0.30, 0.17], m: { color: '#3B4656' }, bevel: 0.02 }); K.cyl(0.10, 0.22, 'castIron', { in: wn, at: [-0.11, 0, 0.05], dir: [1, 0, 0] }); const crank = K.group({ in: wn, at: [0.16, 0, 0.05] }); K.rod([-0.05, 0, 0], [0.05, 0, 0], 0.014, 'chrome', { in: crank }); K.box([0.02, 0.03, 0.24], 'chrome', { in: crank, at: [0.05, 0, 0.10] }); K.rod([0.05, 0, 0.20], [0.17, 0, 0.20], 0.018, 'gloss', { in: crank, m: { color: '#C2332E' } });
      const cb = A.thread(K, 3, 0.008, 'rubber', { in: w, m: { color: '#22262D' } }), dust = K.puffs(16, { in: w, at: [0.03, Y - 0.02, TOP], spread: 0.12, rise: 0.22, size: 0.16, life: 1.1, alpha: 0.5, color: '#B98F68' });
      return s => {
        const q = s.p, R = dropRun(s), P = dropPhase(s); ref.position.z = TOP - R.ref.depth; [10, 20, 40].forEach(m => { mov[m].visible = m === q.mp; }); const z = TOP + P.z; mov[q.mp].position.z = z; crank.rotation.x = (P.ph === 'lift' ? P.z : q.h) * 9; const on = P.ph === 'lift' || P.ph === 'hang', yh = on ? z + mov[q.mp].top : ht - 0.22; cb.set([[wx, 0.30, 0.52], [0.03, 0.62 - 0.55, ht - 0.03], [0.03, Y, ht - 0.12], [0.03, Y, yh]]);
        const td = s.ta - LIFT - HANG - R.now.tFall * GSLOW; dust.emit = q.world !== 'moon' && td > 0 && td < 1.0 && s.lift == null && q.h > 0.05 ? 1 - td : 0; dust.step(Math.max(0, td));
      };
    }, { focus: [0, 0, 0.1], radius: Math.max(0.6, Hm * GS * 0.62), env: W.env || 0.55, key: W.key, light: [-0.6, -0.75, p.world === 'moon' ? 0.55 : 0.95], frame: [[-0.95 * GS, -0.2 * GS, 0], [0.85 * GS, 0.5 * GS, (Math.max(hs, 1.4) + 1.15) * GS]], refit: true, view: { theta: -1.25, phi: 0.12 } });
    if (sc && S.lift == null) sc.o.frame = [[-0.95 * GS, -0.2 * GS, 0], [0.85 * GS, 0.5 * GS, (Math.max(hs, 1.4) + 1.15) * GS]];
    const V = split(S, g, sc, { theta: -1.57, phi: 0.10, cap: 'close-up: the box of soil', box: [[-0.84 * GS, -0.2 * GS, 0.16 * GS], [0.27 * GS, -0.1 * GS, (TOP + 0.36) * GS]] }), R = dropRun(S), P = dropPhase(S), n = R.now, L = [], nar = g.w < 560, end = P.ph === 'end';
    if (P.ph !== 'fall' && P.ph !== 'sink') G.handle(g, S, [0.03 * GS, -0.25 * GS, (TOP + P.z + 0.5) * GS], 'probe');
    if (!nar || !end) L.push({ at: [0.14 * GS, -0.15 * GS, (TOP + P.z + 0.62) * GS], text: p.mp + ' kg', sub: P.ph === 'lift' || P.ph === 'hang' ? 'up ' + P.z.toFixed(1) + ' m' : P.ph === 'fall' ? P.v.toFixed(1) + ' m/s' : null, side: 'r', r: 6 });
    G.labels(g, S, L, { rect: V.a });
    const M = [{ at: [-0.57 * GS, -0.17 * GS, (TOP - R.ref.depth) * GS], text: cm(R.ref.depth), sub: nar ? null : '40 kg from 1 m, Earth', side: 'b' }]; if (end) M.push({ at: [0.03 * GS, -0.17 * GS, (TOP - n.depth) * GS], text: n.floor ? 'hit the floor' : (n.depth * 100).toFixed(1) + ' cm', sub: nar ? null : p.mp + ' kg from ' + p.h.toFixed(1) + ' m', side: 'b', colour: '#FFC58A' }); G.labels(g, S, M, { rect: V.b, cam: V.cam, avoid: [] });
    const near = Math.abs(n.depth / R.ref.depth - 1) < 0.065, two = (n.depth * 100).toFixed(1) + ' cm';
    K0.header(g, P.ph === 'lift' ? 'Winding ' + p.mp + ' kg up: ' + P.z.toFixed(1) + ' m' : P.ph === 'hang' ? 'Hanging still at ' + p.h.toFixed(1) + ' m: energy is stored by the probe and ' + (p.world === 'double' ? 'the planet' : W.name) : P.ph === 'fall' ? 'Stored energy is turning into motion: ' + P.z.toFixed(1) + ' m to go' : !end ? 'The soil is stopping it' : p.h <= 0 ? 'Not lifted at all: resting there, it makes almost no hole' : n.floor ? 'Through 40 cm of soil and into the steel floor at ' + n.vFloor.toFixed(1) + ' m/s' : p.mp + ' kg from ' + p.h.toFixed(1) + ' m: ' + two + '. 40 kg from 1 m on Earth: ' + (R.ref.depth * 100).toFixed(1) + ' cm' + (near ? '. Nearly level' : ''),
      'on ' + W.name + (p.world === 'earth' ? '' : p.world === 'double' ? '' : ', which pulls with ' + (WORLD[p.world].g / G0).toFixed(2) + ' of Earth’s pull') + ' · the fall is shown ' + GSLOW + ' times slower');
  }
  function gravityDrag(S, e) {
    if (e.id !== 'probe') return; const G = gl(), a = G.at(S, [0.03 * GS, -0.25 * GS, (TOP + 0.5) * GS]), z = G.at(S, [0.03 * GS, -0.25 * GS, (TOP + 1.5) * GS]), h = clamp(Math.round((e.y - a.y) / (z.y - a.y) * 10) / 10, 0, 12);
    if (e.phase === 'start') { S.lift = dropPhase(S).z < 0 ? 0 : dropPhase(S).z; S.moved = false; } if (e.phase === 'move') { S.lift = h; S.moved = true; } if (e.phase === 'end') { const m = S.moved; if (m) S.p.h = S.lift; S.lift = null; if (m) { if (!S.t) S.t = 1e-3; setup(S); S.ta = LIFT; } }
  }

  /* ============================================================
     ELASTIC — a spring catapult under an airless glass shaft
     ============================================================ */
  const ES = 0.1, WIND = 2.2, READY = 1.0, PUSH = 0.9, ESLOW = 2, NF = 10, PITD = 3.3, CAPH = 2.2;     // drawn at 1 : 10. The 0.08 s push is stretched to 0.9 s; the flight is shown at half speed
  const REFX = 0.4;
  const towRun = S => { const p = S.p; return memo(S, ['e', p.pull, p.k, p.mb].join(), () => ({ now: tower({ k: p.k, x: p.pull, m: p.mb }), ref: tower({ k: p.k, x: REFX, m: p.mb }) })); };
  const towPhase = S => { const R = towRun(S).now, p = S.p, t = S.ta, y0 = -p.pull; if (S.lift != null) return { ph: 'wind', y: -S.lift, v: 0 }; if (t < WIND) return { ph: 'wind', y: y0 * sm(t / WIND), v: 0 }; if (t < WIND + READY) return { ph: 'ready', y: y0, v: 0 }; const u = t - WIND - READY; if (!R.leaves) { const r = rowAt(R, u / 6); return { ph: u > 2.5 ? 'end' : 'stuck', y: r.y, v: 0 }; } if (u < PUSH) { const r = rowAt(R, u / PUSH * R.tOut); return { ph: 'push', y: r.y, v: r.v }; } const w = R.tOut + (u - PUSH) / ESLOW; if (w < R.tTop) { const r = rowAt(R, w); return { ph: 'rise', y: r.y, v: r.v }; } return { ph: w > R.tTop + 0.25 ? 'end' : 'top', y: R.top, v: 0 }; };
  const flo = R => R.roof ? 'the roof' : Math.round(R.floors) <= 0 ? 'not even floor 1' : 'floor ' + Math.round(R.floors);
  function drawElastic(S, g) {
    const p = S.p, G = gl(), K0 = kit(), A = art();
    const sc = G.scene(S, 'elastic', K => {
      const T = K.T, w = K.group(), hh = A.hsh; w.scale.setScalar(ES); const X = 34, zT = 31;
      // the hall: ten galleries with glass rails and warm lamps, a back wall, a polished floor, a pit for the spring
      const wall = K.mat('plaster', { color: '#5C6675' }), slab = K.mat('matt', { color: '#D9D6CE' }), dk = K.mat('plastic', { color: '#2A323E', roughness: 0.5 }); K.box([2 * X, 0.5, zT + 6], wall, { in: w, at: [0, 9, zT / 2 - 1], bevel: 0, cast: false });
      for (let i = 0; i <= NF; i++) { const z = i * 3; if (i) { K.box([2 * X, 4.6, 0.30], slab, { in: w, at: [0, 6.6, z - 0.15], bevel: 0.03 }); K.box([2 * X, 0.06, 0.9], 'glass', { in: w, at: [0, 4.36, z + 0.5], bevel: 0, m: { opacity: 0.16 } }); K.box([2 * X, 0.10, 0.07], 'chrome', { in: w, at: [0, 4.36, z + 0.98], bevel: 0.02 }); } }
      const lampG = K.swarm(NF * 16, new T.BoxGeometry(1.5, 0.12, 0.05), new T.MeshBasicMaterial({ color: '#FFE2B0', toneMapped: false }), { in: w, cast: false }), door = K.swarm(NF * 14, new T.BoxGeometry(1.2, 0.06, 2.1), dk, { in: w }), pic = K.swarm(NF * 14, new T.BoxGeometry(1.7, 0.06, 1.1), 'matt', { in: w }), pot = K.swarm(NF * 8, new T.CylinderGeometry(0.30, 0.22, 0.6, 14).rotateX(Math.PI / 2), 'ceramic', { in: w }), bush = K.swarm(NF * 8, new T.IcosahedronGeometry(0.55, 2), 'leaf', { in: w }); let a = 0, b = 0, c = 0, d = 0;
      for (let i = 0; i < NF; i++) { for (let k = 0; k < 16; k++) lampG.at(a++, -30 + k * 4, 7.0, i * 3 + 2.66); for (let k = 0; k < 14; k++) { const x = -31 + k * 4.7 + hh(i, k) * 1.2; if (hh(i * 20 + k, 2) > 0.45) door.at(b++, x, 8.7, i * 3 + 1.05); else { pic.at(c, x, 8.7, i * 3 + 1.45); pic.tint(c++, ['#C97B4A', '#4F8FB8', '#D9B44A', '#6FA06A', '#A65E78'][(i + k) % 5]); } } for (let k = 0; k < 8; k++) { const x = -29 + k * 8 + hh(i, k + 40) * 4; if (Math.abs(x) < 2.2) continue; pot.at(d, x, 4.95, i * 3 + 0.3); bush.at(d++, x, 4.95, i * 3 + 0.95, 0.8 + 0.4 * hh(i, k + 60)); } } lampG.done(a); door.done(b); pic.done(c); pot.done(d); bush.done(d);
      const fl = K.mat('ceramic', { color: '#8E98A5', roughness: 0.16 }); [[-X / 2 - 0.65, X - 1.3, 24, -3], [X / 2 + 0.65, X - 1.3, 24, -3]].forEach(([x, ww, dd, y]) => K.box([ww, dd, 0.3], fl, { in: w, at: [x, y, -0.15], bevel: 0 })); K.box([2.6, 7.2, 0.3], fl, { in: w, at: [0, 5.4, -0.15], bevel: 0 });
      // the pit wall, seen where the floor is cut away
      K.box([2.6, 0.2, PITD], 'stone', { in: w, at: [0, 1.7, -PITD / 2 - 0.05], bevel: 0 }); [-1, 1].forEach(s => K.box([0.2, 3.0, PITD], 'stone', { in: w, at: [s * 1.4, 0.3, -PITD / 2 - 0.05], bevel: 0 })); K.box([3.0, 3.0, 0.2], 'castIron', { in: w, at: [0, 0.3, -PITD - 0.1], bevel: 0.02 });
      for (let i = 1; i <= NF; i++) { [-1].forEach(s => { const q = K.group({ in: w, at: [s * 2.35, 4.22, i * 3 + 0.55] }); K.box([1.7, 0.06, 1.25], 'gloss', { in: q, m: { color: '#F6C945' }, bevel: 0.02 }); const sg = K.screen(1.6, 1.15, { in: q, at: [0, -0.035, 0], rot: [Math.PI / 2, 0, 0], px: 128, lit: true, clear: true }); sg.paint(i, (x, W, H) => { x.fillStyle = '#12161D'; x.font = '700 ' + H * 0.92 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(i, W / 2, H * 0.55); }); }); }
      // the shaft: glass in steel hoops, with pads under the roof
      const R0 = 0.95; K.mesh(new T.CylinderGeometry(R0, R0, zT + 0.4, 56, 1, true).rotateX(Math.PI / 2), 'glass', { in: w, at: [0, 0, zT / 2 + 0.2], order: 5, m: { opacity: 0.07, side: T.DoubleSide } }); for (let z = 0; z <= zT; z += 1.5) K.lathe([[R0 + 0.01, 0], [R0 + 0.09, 0], [R0 + 0.09, 0.10], [R0 + 0.01, 0.10], [R0 + 0.01, 0]], 'steel', { in: w, at: [0, 0, z], seg: 48 }); [[-1, 0], [1, 0], [0, 1]].forEach(([x, y]) => K.rod([x * (R0 + 0.1), y * (R0 + 0.1), 0], [x * (R0 + 0.1), y * (R0 + 0.1), zT + 0.3], 0.05, 'steel', { in: w })); K.cyl(R0 + 0.3, 0.8, 'steel', { in: w, at: [0, 0, zT + 0.45] }); K.cyl(R0 - 0.05, 0.45, 'foam', { in: w, at: [0, 0, zT + CAPH - CAPH], m: { color: '#C2453C' } });
      // the spring, its plate and the winch rods; the capsule
      const sp = A.spring(K, 0.62, 0.075, 9, { in: w, at: [0, 0, -PITD] , mat: 'steel' }), plate = K.cyl(0.80, 0.12, 'aluminium', { in: w }), rods = [-1, 1].map(s => K.cyl(0.035, 1, 'chrome', { in: w, at: [s * 0.74, 0, -PITD] }));
      const ca = K.group({ in: w }); K.lathe([[0, 0], [0.26, 0], [0.40, 0.14], [0.40, 1.62], [0.36, 1.86], [0.22, 2.09], [0.08, 2.19], [0, 2.2]], 'gloss', { in: ca, m: { color: '#F4F5F2', roughness: 0.25 } }); K.cyl(0.405, 0.20, 'gloss', { in: ca, at: [0, 0, 0.22], m: { color: '#EE7A22' } }); K.cyl(0.405, 0.09, 'gloss', { in: ca, at: [0, 0, 1.52], m: { color: '#EE7A22' } }); const port = K.sphere(0.17, new T.MeshBasicMaterial({ color: '#8FE6FF', toneMapped: false }), { in: ca, at: [0, -0.33, 1.05] }); port.scale.y = 0.5; K.lathe([[0.16, 0], [0.21, 0], [0.21, 0.05], [0.16, 0.05], [0.16, 0]], 'chrome', { in: ca, at: [0, -0.40, 1.05], dir: [0, -1, 0] }); const wt = K.lathe([[0.41, 0], [0.47, 0], [0.47, 0.34], [0.41, 0.34], [0.41, 0]], 'castIron', { in: ca, at: [0, 0, 0.60] });
      const ring = c => { const r = K.lathe([[R0 + 0.10, 0], [R0 + 0.30, 0], [R0 + 0.30, 0.16], [R0 + 0.10, 0.16], [R0 + 0.10, 0]], new T.MeshBasicMaterial({ color: c, toneMapped: false }), { in: w, cast: false }); return r; }, m0 = ring('#7CC8FF'), m1 = ring('#FFB45A'), gl0 = K.lamp('#9BE4FF', 0.05, { in: ca, at: [0, -0.8, 1.2] });
      // the ruler beside the spring
      const ru = K.screen(0.34, 1.6, { in: w, at: [-1.10, -0.55, -0.70], rot: [Math.PI / 2, 0, 0], px: 256, lit: false }); K.box([0.36, 0.03, 1.62], 'plastic', { in: w, at: [-1.10, -0.53, -0.70], m: { color: '#20262F' }, bevel: 0.005 }); ru.paint('r', (x, W, H) => { x.fillStyle = '#F6D64A'; x.fillRect(0, 0, W, H); x.fillStyle = '#14181F'; x.font = '700 ' + W * 0.30 + 'px "IBM Plex Sans",sans-serif'; x.textBaseline = 'middle'; for (let i = 0; i <= 15; i++) { const y = (0.1 + i * 0.1) / 1.6 * H; x.fillRect(W * 0.78, y - 2, W * 0.22, 4); if (i % 2 === 0) x.fillText((i / 10).toFixed(1), W * 0.12, y); } });
      const mt = K.meter('PULL ON THE SPRING', { in: w, at: [1.28, -0.75, -0.02], w: 1.25, h: 0.80, tilt: 0.12 });
      return s => {
        const q = s.p, Q = towRun(s), P = towPhase(s), yp = P.ph === 'wind' || P.ph === 'ready' || P.ph === 'stuck' || (P.ph === 'end' && !Q.now.leaves) ? P.y : P.ph === 'push' ? P.y : 0, z = P.y; ca.position.z = z; plate.position.z = yp - 0.12; sp.len(PITD + yp - 0.12); rods.forEach(r => { r.scale.z = PITD + yp - 0.10; }); wt.visible = q.mb > 500;
        m0.position.z = clamp(Q.ref.top, -0.1, zT) - 0.08; m1.position.z = clamp(Q.now.top, -0.1, zT) - 0.08; m1.visible = P.ph === 'end' && Q.now.leaves; m0.visible = Q.ref.leaves;
        const f = P.ph === 'rise' || P.ph === 'top' ? 0 : q.k * Math.max(0, -yp) / 1000; mt.show(f.toFixed(0), 'kN', '#FFB27A', 'force in the spring');
      };
    }, { focus: [0, 0.2, 1.4], radius: 2.3, env: 0.55, key: 1.6, light: [-0.35, -1, 0.7], frame: [[-0.55, -0.15, -0.10], [0.55, 0.6, 3.22]], view: { theta: -1.36, phi: 0.10 } });
    const V = split(S, g, sc, { theta: -1.42, phi: 0.16, cap: 'close-up: the spring in its pit', box: [[-1.35 * ES, -0.1, -1.75 * ES], [1.95 * ES, 0, 1.15 * ES]] }), R = towRun(S), n = R.now, P = towPhase(S), nar = g.w < 560, L = [], end = P.ph === 'end';
    if (P.ph === 'wind' || P.ph === 'ready' || end) { const y = P.ph === 'end' ? 0 : P.y; G.handle(g, S, [0, -0.08, (y - 0.06) * ES], 'pull', { cam: V.cam }); }
    if (P.ph !== 'end') L.push({ at: [0.05, -0.05, (P.y + 1.3) * ES], text: P.ph === 'rise' ? P.v.toFixed(0) + ' m/s' : 'capsule', sub: nar ? null : p.mb + ' kg', side: 'r', r: 8 });
    if (R.ref.leaves && (P.ph !== 'end' || Math.abs(n.top - R.ref.top) > 1.2)) L.push({ at: [0.12, -0.05, R.ref.top * ES], text: flo(R.ref), sub: nar ? null : 'pulled ' + REFX.toFixed(1) + ' m', side: 'r', colour: '#8CCBFF' });
    if (end && n.leaves) L.push({ at: [0.12, -0.05, Math.min(31, n.top) * ES], text: n.roof ? 'the padded roof' : flo(n), sub: nar ? null : 'pulled ' + p.pull.toFixed(2).replace(/0$/, '') + ' m', side: 'r', colour: '#FFC58A' });
    G.labels(g, S, L, { rect: V.a }); if (P.ph !== 'rise' && P.ph !== 'top' && !end) G.labels(g, S, [{ at: [-0.06, -0.06, (P.y - 0.05) * ES], text: 'pulled ' + (-Math.min(0, P.y)).toFixed(2) + ' m', side: 'b' }], { rect: V.b, cam: V.cam });
    const xr = p.pull / REFX, kn = (p.k * p.pull / 1000).toFixed(0);
    K0.header(g, P.ph === 'wind' ? 'Winding the spring down: ' + (-P.y).toFixed(2) + ' m' : P.ph === 'ready' ? 'Pulled ' + p.pull.toFixed(2) + ' m, pushing back with ' + kn + ' kN: energy is waiting in the spring' : P.ph === 'push' ? 'Let go: the stored energy becomes motion' : P.ph === 'rise' ? 'Passing floor ' + Math.max(0, Math.floor(P.y / 3)) + ' at ' + P.v.toFixed(0) + ' m/s' : !n.leaves ? 'Too small a pull: the capsule never leaves the spring' : n.roof ? 'Into the padded roof, still doing ' + n.vRoof.toFixed(0) + ' m/s' : R.ref.leaves && Math.abs(xr - 1) > 0.02 ? 'Pulled ' + (Math.abs(xr - Math.round(xr)) < 0.02 ? Math.round(xr) + ' times' : xr.toFixed(1) + ' times') + ' as far: ' + flo(n) + ' instead of ' + flo(R.ref) : 'It stops, for a moment, at ' + flo(n),
      'no air in the shaft · ' + (p.k > 1e5 ? 'stiff' : 'soft') + ' spring, ' + p.mb + ' kg capsule · clamps catch it at the top');
  }
  function elasticDrag(S, e) {
    if (e.id !== 'pull' || !S.cam2) return; const G = gl(), at = y => G.at(S, [0, -0.08, (y - 0.06) * ES], S.cam2), a = at(0), z = at(-1), u = clamp(Math.round((e.y - a.y) / (z.y - a.y) * 20) / 20, 0.1, 1.3);
    if (e.phase === 'start') { S.lift = Math.max(0, -Math.min(0, towPhase(S).y)); S.moved = false; } if (e.phase === 'move') { S.lift = u; S.moved = true; } if (e.phase === 'end') { const m = S.moved; if (m) S.p.pull = S.lift; S.lift = null; if (m) { if (!S.t) S.t = 1e-3; setup(S); S.ta = WIND; } }
  }

  /* ============================================================
     SYSTEM — two magnets on carts: whose energy is it?
     ============================================================ */
  const PUSHT = 1.9, HOLDT = 1.0, SSLOW = 3, LC = 0.11, MZ = 0.034, GATE = 0.22;    // cart length, height of the magnets above the track, where the light gates stand
  const pairRun = S => { const p = S.p; return memo(S, ['s', p.gm, p.pair, p.open].join(), () => magnetPair({ gap0: p.gm, kind: p.pair, which: p.open })); };
  const pairPhase = S => { const p = S.p, g0 = p.gm, t = S.ta; if (S.lift != null) return { ph: 'push', x1: g0 / 2 - S.lift, x2: g0 / 2, u: 0 }; if (t < PUSHT) { const far = p.pair === 'attract' ? 0.005 : g0 + 0.14, u = sm(t / PUSHT); return { ph: 'push', x1: g0 / 2 - (far + (g0 - far) * u), x2: g0 / 2, u: 0 }; } if (t < PUSHT + HOLDT) return { ph: 'hold', x1: -g0 / 2, x2: g0 / 2, u: 0 }; const u = (t - PUSHT - HOLDT) / SSLOW, r = rowAt(pairRun(S), u); return { ph: u > 1.15 ? 'end' : 'go', x1: r.x1, x2: r.x2, v1: r.v1, v2: r.v2, u, r }; };
  /* a line of the field from one pole to another, worked out from two small poles on each magnet; in the half-plane (x along the axis, r out from it) */
  function fieldLines(x1, x2, kind) {
    const hp = 0.007, C = [[x1 - 0.002, 1], [x1 - 0.002 - 2 * hp, -1]]; if (kind === 'repel') C.push([x2 + 0.002, 1], [x2 + 0.002 + 2 * hp, -1]); if (kind === 'attract') C.push([x2 + 0.002, -1], [x2 + 0.002 + 2 * hp, 1]);
    const B = (x, r) => { let a = 0, b = 0; for (const [c, q] of C) { const d = x - c, k = q / Math.pow(d * d + r * r, 1.5); a += k * d; b += k * r; } const l = Math.hypot(a, b) || 1; return [a / l, b / l]; }, out = [];
    C.filter(c => c[1] > 0).forEach(([c]) => { for (let i = 1; i <= 8; i++) { const an = i / 9 * Math.PI, P = []; let x = c + 0.004 * Math.cos(an), r = 0.004 * Math.sin(an); for (let k = 0; k < 44; k++) { P.push([x, r]); const h = 0.0035 + 0.05 * Math.min(0.10, Math.min(...C.map(q => Math.hypot(x - q[0], r)))) * 2, a = B(x, r), b = B(x + a[0] * h / 2, r + a[1] * h / 2); x += b[0] * h; r += b[1] * h; if (r < 0 || Math.abs(x) > 0.7 || C.some(q => q[1] < 0 && Math.hypot(x - q[0], r) < 0.0045)) break; } out.push(P); } }); return out;
  }
  function drawSystem(S, g) {
    const p = S.p, G = gl(), K0 = kit(), A = art();
    const sc = G.scene(S, 'system' + p.pair, K => {
      const T = K.T; K.lab({ w: 1.9, d: 0.9, top: 'slate', room: 0.28 }); const z0 = 0.050, tr = A.track(K, 1.16, { at: [-0.58, 0, z0], every: 10 });
      const cols = ['#2C6BB0', '#D8622B'], mk = i => { const c = A.cart(K, { colour: cols[i], l: LC, w: 0.072, wr: 0.012 }), s = i ? -1 : 1, plain = i && p.pair === 'plain', flip = i && p.pair === 'attract'; K.box([0.012, 0.050, 0.044], 'plastic', { in: c, at: [s * (LC / 2 - 0.010), 0, 0.038], m: { color: '#20262F' }, bevel: 0.002 }); const disc = (x, col, t) => K.cyl(0.0125, t, plain ? 'brass' : 'gloss', { in: c, at: [x, 0, MZ], dir: [s, 0, 0], m: plain ? null : { color: col, roughness: 0.25 }, bevel: 0.0008 }); const near = i ? (flip ? '#2F62D8' : '#D8312C') : '#D8312C', far = near === '#D8312C' ? '#2F62D8' : '#D8312C'; disc(s * (LC / 2 - 0.004), far, 0.004); disc(s * LC / 2, near, 0.004); c.face = s * (LC / 2 + 0.004);
        const q = K.screen(0.05, 0.020, { in: c, at: [0, -0.0362, 0.0235], rot: [Math.PI / 2, 0, 0], px: 256, clear: true }); q.paint('n', (x, w, h) => { x.fillStyle = '#FFFFFF'; x.font = '700 ' + h * 0.8 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(i ? 'RIGHT' : 'LEFT', w / 2, h * 0.55, w); }); return c; }, cs = [mk(0), mk(1)];
      // a latch on the near side for each: a pin that stands up in front of the cart, with a lamp
      const la = [0, 1].map(i => { const q = K.group({ at: [0, -0.060, z0 - 0.004] }), pin = K.group({ in: q }); K.box([0.030, 0.018, 0.020], 'castIron', { in: q, at: [0, 0, -0.004], bevel: 0.002 }); K.cyl(0.0032, 0.040, 'chrome', { in: pin }); K.rod([0, 0, 0.034], [0, 0.024, 0.034], 0.0032, 'chrome', { in: pin }); const l = K.sphere(0.0045, K.mat('gloss', { color: '#101010', emissive: '#FF3B2E', emissiveIntensity: 2 }), { in: q, at: [0, -0.010, 0.004] }); return { q, pin, l }; });
      const hand = K.group(); K.rod([0, 0, 0], [-0.34, 0, 0], 0.004, 'chrome', { in: hand }); K.lathe([[0, 0], [0.011, 0], [0.013, 0.02], [0.010, 0.05], [0.013, 0.085], [0.009, 0.10], [0, 0.10]], 'wood', { in: hand, at: [-0.34, 0, 0], dir: [-1, 0, 0] });
      [-1, 1].forEach(s => { A.gate(K, { at: [s * GATE, 0, z0 + 0.052], rot: [0, 0, Math.PI / 2], w: 0.13, up: 0.02, down: 0.098 }); K.box([0.016, 0.09, 0.05], 'rubber', { at: [s * (0.44 + LC + 0.02), 0, z0 + 0.025] }); });
      const mt = [-1, 1].map(s => K.meter((s < 0 ? 'LEFT' : 'RIGHT') + ' CART', { at: [s * 0.31, -0.155, 0], rot: [0, 0, -s * 0.18], w: 0.12, h: 0.066 }));
      const N = 16 * 4 * 44, seg = K.swarm(N, new T.CylinderGeometry(1, 1, 1, 5, 1).rotateX(Math.PI / 2).translate(0, 0, 0.5), new T.MeshBasicMaterial({ color: '#6FD8FF', transparent: true, opacity: 0.8, toneMapped: false, depthWrite: false }), { cast: false, order: 6 }), zz = new T.Vector3(0, 0, 1), d = new T.Vector3(), qn = new T.Quaternion(), AZ = [Math.PI / 2, Math.PI / 2 - 0.95, Math.PI / 2 + 0.95, Math.PI / 2 - 1.75]; let last = '';
      const lamp = K.lamp('#6FD8FF', 0, { at: [0, -0.06, z0 + 0.10] });
      return s => {
        const q = s.p, P = pairPhase(s), R = pairRun(s); [P.x1, P.x2].forEach((x, i) => { const c = cs[i]; c.position.set(x - c.face, 0, z0); c.roll(x); const open = (q.open === 'both' || q.open === (i ? 'right' : 'left')) && (P.ph === 'go' || P.ph === 'end'), rest = i === 0 && P.ph === 'push'; la[i].q.position.x = (i ? 1 : -1) * (q.gm / 2 + LC / 2 + 0.004); la[i].pin.rotation.x = open || rest ? 1.45 : 0; la[i].l.material.emissive.set(open ? '#35E06A' : '#FF3B2E'); });
        hand.visible = P.ph === 'push'; hand.position.set(P.x1 - LC - 0.004, 0, z0 + 0.03);
        const out = [P.v1 != null && Math.abs(P.x1) > GATE ? R.v1 : null, P.v2 != null && P.x2 > GATE ? R.v2 : null], end = P.ph === 'end'; mt.forEach((m, i) => { const v = out[i] != null ? out[i] : end ? 0 : null; m.show(v == null ? '– –' : v.toFixed(2), 'm/s', i ? '#FFB27A' : '#8FC4FF', v == null ? 'speed at the gate' : v ? 'at the light gate' : 'did not pass'); });
        const key = P.x1.toFixed(3) + '|' + P.x2.toFixed(3); lamp.intensity = q.pair === 'plain' ? 0 : 0.10 * Math.min(1, 0.03 / Math.max(0.01, P.x2 - P.x1)); if (key !== last) { last = key; let n = 0; const F = fieldLines(P.x1, P.x2, q.pair), gap = P.x2 - P.x1; F.forEach(L0 => AZ.forEach(az => { const cy = -Math.cos(az), cz = Math.sin(az); for (let k = 0; k < L0.length - 1 && n < N; k++) { const a = L0[k], b = L0[k + 1], za = MZ + z0 + a[1] * cz; if (za < z0 + 0.004) continue; d.set(b[0] - a[0], (b[1] - a[1]) * cy, (b[1] - a[1]) * cz); const l = d.length(); if (l < 1e-7) continue; qn.setFromUnitVectors(zz, d.multiplyScalar(1 / l)); const w = 0.00042 + 0.0006 * Math.exp(-a[1] / 0.02); seg.at(n++, a[0], a[1] * cy, za, [w, w, l * 1.05], qn); } })); seg.done(n); }
      };
    }, { focus: [0, 0, 0.05], radius: 0.7, env: 0.34, key: 1.9, frame: [[-0.42, -0.15, 0.0], [0.42, 0.05, 0.155]], view: { theta: -1.50, phi: 0.36 } });
    G.draw(g, S, sc, { bg: '#0D131C' });
    const P = pairPhase(S), R = pairRun(S), L = [], nar = g.w < 560, gap = P.x2 - P.x1, z0 = 0.05, who = { left: 'left', right: 'right', both: 'both' }[p.open], v1 = R.v1, v2 = R.v2;
    if (P.ph === 'push' || P.ph === 'hold' || P.ph === 'end') { const x = P.ph === 'end' && P.x1 < -0.3 ? -0.3 : P.x1 - LC / 2; S.pushAt = [x, -0.045, z0 + 0.02]; G.handle(g, S, S.pushAt, 'push'); }
    if (P.ph !== 'end') L.push({ at: [(P.x1 + P.x2) / 2, 0, z0 + MZ + 0.012], text: 'gap ' + (gap * 100).toFixed(1) + ' cm', side: 't', r: 34 });
    if (p.pair !== 'plain' && !nar) L.push({ at: [P.x1 - 0.010, 0, z0 + MZ + 0.045], text: 'the field, drawn', sub: 'real, but invisible to you', side: -2.2 });
    if (P.ph === 'hold' && !nar) L.push({ at: [p.gm / 2 + LC / 2, -0.06, z0], text: p.open === 'left' ? 'this one stays latched' : 'this latch opens next', side: 0.6, colour: '#FFC58A' });
    G.labels(g, S, L);
    const vv = p.open === 'left' ? v1 : v2, nm = p.open === 'left' ? 'left' : 'right';
    K0.header(g, P.ph === 'push' ? (p.pair === 'attract' ? 'Pulling the left cart away: gap ' : 'Pushing the left cart in: gap ') + (gap * 100).toFixed(1) + ' cm' : P.ph === 'hold' ? (p.pair === 'plain' ? 'Gap ' + (p.gm * 100).toFixed(1) + ' cm. The right cart carries plain brass' : 'Both carts still, gap ' + (p.gm * 100).toFixed(1) + ' cm: energy is stored by the two magnets together') : P.ph === 'go' ? (p.open === 'both' ? 'Both latches open' : 'The ' + nm + ' latch is open; the ' + (nm === 'left' ? 'right' : 'left') + ' cart stays latched') : !R.moves ? (p.pair === 'plain' ? 'Nothing moves: one magnet and a piece of brass store no energy' : 'Nothing moves: at ' + (p.gm * 100).toFixed(1) + ' cm the push is too weak to start the cart') : p.pair === 'attract' ? (R.tMeet != null ? 'They snap together: pulling them apart had stored the energy' : 'They are creeping together') : p.open === 'both' ? v1.toFixed(2) + ' m/s each: they shared one store of energy' : p.open === 'right' ? 'Right cart: ' + v2.toFixed(2) + ' m/s. You never touched it' : 'Left cart: ' + v1.toFixed(2) + ' m/s, the same as the right one would get',
      p.pair === 'plain' ? 'left: a magnet · right: plain brass' : 'two equal 250 g carts, ' + (p.pair === 'repel' ? 'like poles facing' : 'unlike poles facing') + (P.ph === 'go' || P.ph === 'end' ? ' · shown 3 times slower' : ''));
  }
  function systemDrag(S, e) {
    if (e.id !== 'push' || !S.pushAt) return; const G = gl(), A0 = S.grabP || S.pushAt; if (e.phase === 'start') { S.grabP = S.pushAt.slice(); const P = pairPhase(S); S.gap0 = P.ph === 'end' ? S.p.gm : P.x2 - P.x1; S.lift = S.gap0; S.moved = false; return; }
    const a = G.at(S, A0), z = G.at(S, [A0[0] + 0.1, A0[1], A0[2]]), dx = z.x - a.x, dy = z.y - a.y, u = ((e.x - a.x) * dx + (e.y - a.y) * dy) / (dx * dx + dy * dy) * 0.1, gp = clamp(Math.round((S.gap0 - u) * 1000) / 1000, 0.02, 0.11);
    if (e.phase === 'move') { S.lift = gp; S.moved = true; } if (e.phase === 'end') { const m = S.moved; if (m) S.p.gm = S.lift; S.lift = null; S.grabP = null; if (m) { if (!S.t) S.t = 1e-3; setup(S); S.ta = PUSHT; } }
  }

  /* ============================================================
     ARRANGEMENT — a flat track with a hill nobody can see
     ============================================================ */
  const HOLDA = 1.0, ASLOW = 2.5, ZR = 0.150, CMAG = 0.011, BZ = 0.33, BH = 0.42, HTOP = 0.14;     // rail height above the bench; the cart's magnet above the rail; the glass board's foot and height; the board shows stores up to a 14 cm hill
  const arrRun = S => { const p = S.p; return memo(S, ['a', p.h0, p.hill, p.dm, p.pole].join(), () => { const R = trackRun({ h0: p.h0, hill: p.hill, d: p.dm, kind: p.pole, tEnd: 14 }); let x = 0; const i = R.rows.findIndex(r => (x = Math.max(x, r.x)) > 1.585 || false); R.tPass = i >= 0 ? R.rows[i].t : null; R.tTurn = R.turns.length ? R.turns[0].t : null; return R; }); };
  const arrT = S => Math.max(0, S.ta - HOLDA) / ASLOW;
  const arrDone = S => { const R = arrRun(S), t = arrT(S); return R.passes ? t > R.tPass + 0.1 : R.tTurn != null ? t > R.tTurn + 0.45 : t > 5; };
  const storeH = (S, x) => { const p = S.p, k = trackMag(p.dm, p.pole)(x).U / (TRACK.m * G0); return trackCurve(p.hill)(x).z + (p.pole === 'none' ? 0 : k); };    // the stored energy at x, as the height of a real hill
  function drawArrangement(S, g) {
    const p = S.p, G = gl(), K0 = kit(), A = art(), LT = TRACK.len;
    const sc = G.scene(S, ['arr', p.hill, p.dm, p.pole].join(), K => {
      const T = K.T; K.lab({ w: 2.7, d: 1.0, at: [LT / 2, 0.1, 0], room: 0.75 }); const zc = trackCurve(p.hill), pts = Array.from({ length: 124 }, (_, i) => { const x = LT * i / 123; return [x, zc(x).z + ZR]; });
      [-1, 1].forEach(s => K.tube(pts.map(q => [q[0], s * 0.019, q[1]]), 0.0045, 'chrome', { steps: 420, seg: 10 })); K.tube(pts.map(q => [q[0], 0, q[1] - 0.012]), 0.006, 'gloss', { steps: 420, seg: 10, m: { color: '#2F5D9C' } });
      const tie = K.swarm(60, new T.BoxGeometry(0.004, 0.040, 0.004), 'steel'); for (let i = 0; i < 60; i++) { const x = LT * (i + 0.5) / 60; tie.at(i, x, 0, zc(x).z + ZR - 0.006); } tie.done(60);
      [0.03, 0.24, 0.45, 0.675, 0.92, 1.58, 1.80, 2.02].forEach(x => { const h = zc(x).z + ZR - 0.016; K.cyl(0.006, h, 'aluminium', { at: [x, 0, 0] }); K.cyl(0.024, 0.006, 'castIron', { at: [x, 0, 0] }); });
      // the hidden magnet on its little jack
      const zm = ZR + CMAG - p.dm, col = p.pole === 'repel' ? '#D8312C' : '#2F62D8'; if (p.pole !== 'none') { K.cyl(0.0125, 0.0032, 'gloss', { at: [TRACK.xMag, 0, zm], m: { color: col, roughness: 0.25 } }); K.cyl(0.0125, 0.0032, 'gloss', { at: [TRACK.xMag, 0, zm - 0.0032], m: { color: col === '#D8312C' ? '#2F62D8' : '#D8312C', roughness: 0.25 } }); }
      const jt = zm - (p.pole === 'none' ? 0.02 : 0.0032); K.box([0.075, 0.055, 0.005], 'aluminium', { at: [TRACK.xMag, 0, jt - 0.0025], bevel: 0.001 }); K.box([0.085, 0.065, 0.007], 'castIron', { at: [TRACK.xMag, 0, 0.0035], bevel: 0.001 }); [-0.022, 0.022].forEach(y => { [[-1, 1], [1, -1]].forEach(([a, b]) => K.rod([TRACK.xMag + a * 0.030, y, 0.008], [TRACK.xMag + b * 0.030, y, jt - 0.006], 0.0025, 'steel')); }); K.rod([TRACK.xMag - 0.04, -0.03, jt / 2], [TRACK.xMag - 0.04, -0.055, jt / 2], 0.007, 'gloss', { m: { color: '#22262D' } });
      // the hill that is not there: how high a real hill would have to be to store the same energy
      const ghosts = []; if (p.pole !== 'none') { const f = (u, v) => { const x = 0.95 + 0.60 * u; return [x, (v - 0.5) * 0.052, ZR + storeH(S, x) + 0.0015]; }, gh = A.sheet(K, f, 80, 6, new T.MeshBasicMaterial({ color: '#FFC25A', transparent: true, opacity: 0.50, depthWrite: false, side: T.DoubleSide, toneMapped: false }), { cast: false, order: 5 }), wall = A.sheet(K, (u, v) => { const x = 0.95 + 0.60 * u; return [x, -0.026, ZR + storeH(S, x) * v + 0.0015 * v]; }, 80, 3, new T.MeshBasicMaterial({ color: '#FFB23E', transparent: true, opacity: 0.26, depthWrite: false, side: T.DoubleSide, toneMapped: false }), { cast: false, order: 5 }); ghosts.push([gh, 6 * 6], [wall, 3 * 6]); }
      const cart = K.group(), c = A.cart(K, { in: cart, colour: '#D8622B', l: 0.10, w: 0.046, wr: 0.0085 }); K.cyl(0.0125, 0.0032, 'gloss', { in: cart, at: [0, 0, CMAG - 0.0032], m: { color: '#2F62D8' } }); K.cyl(0.0125, 0.0032, 'gloss', { in: cart, at: [0, 0, CMAG], m: { color: '#D8312C' } }); [-1, 1].forEach(a => [-1, 1].forEach(b => { K.box([0.008, 0.003, 0.026], 'castIron', { in: cart, at: [a * 0.030, b * 0.027, 0.0] }); K.cyl(0.0055, 0.006, 'plastic', { in: cart, at: [a * 0.030, b * 0.024, -0.0125], dir: [0, b, 0], m: { color: '#E9E6DE' } }); }));
      [0.95, TRACK.xMag, 1.55].forEach(x => A.gate(K, { at: [x, 0, ZR + 0.022], rot: [0, 0, Math.PI / 2], w: 0.086, up: 0.012, down: ZR + 0.018 }));
      // the glass board: the student's model, drawn by the cart itself
      const yB = 0.30; K.box([LT, 0.006, BH], 'glass', { at: [LT / 2, yB + 0.004, BZ + BH / 2], bevel: 0, m: { color: '#14202E', opacity: 0.80, roughness: 0.1 } }); [0.02, LT - 0.02].forEach(x => K.rod([x, yB + 0.012, 0], [x, yB + 0.012, BZ + BH + 0.02], 0.008, 'chrome')); const bd = K.screen(LT, BH, { at: [LT / 2, yB, BZ + BH / 2], rot: [Math.PI / 2, 0, 0], px: 2048, clear: true }), dot = K.sphere(0.012, new T.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }), { cast: false });
      return s => {
        const R = arrRun(s), t = arrT(s), r = s.lift != null ? { x: trackStart(s.lift), z: s.lift, store: 0 } : rowAt(R, t), th = Math.atan(zc(r.x).dz); cart.position.set(r.x, 0, ZR + zc(r.x).z + 0.0045); cart.rotation.y = -th; c.roll(r.x);
        let reach = 0, back = 9; for (const q of R.rows) { if (q.t > t + 1e-9) break; reach = Math.max(reach, q.x); back = Math.min(back, q.x); } if (s.lift != null || t <= 0) { reach = back = 0; }
        ghosts.forEach(([m, k]) => { const n = clamp(Math.floor((reach - 0.95) / 0.60 * 80), 0, 80); m.visible = n > 0; m.geometry.setDrawRange(0, n * k); }); const st = storeH(s, r.x), Y = h => BZ + BH * (0.12 + 0.80 * h / HTOP); dot.position.set(r.x, yB - 0.008, Y(Math.min(HTOP, st)));
        bd.paint([reach.toFixed(2), back.toFixed(2), s.p.h0].join(), (x, W, H) => { const X = q => q / LT * W, Yb = h => H * (0.88 - 0.80 * h / HTOP); x.fillStyle = '#E7EDFB'; x.font = '600 ' + H * 0.070 + 'px "IBM Plex Sans",sans-serif'; x.textBaseline = 'top'; x.fillText('energy stored at each place along the track', W * 0.30, H * 0.035); x.fillRect(0, Yb(0), W, 2);
          if (reach > 0) { const a = back, b = reach; x.beginPath(); x.moveTo(X(a), Yb(-0.012)); for (let q = a; q <= b + 1e-6; q += 0.01) x.lineTo(X(q), Yb(clamp(storeH(s, q), -0.02, HTOP))); x.lineTo(X(b), Yb(-0.012)); x.closePath(); x.fillStyle = 'rgba(255,178,62,.55)'; x.fill(); x.lineWidth = 6; x.strokeStyle = '#FFD08A'; x.beginPath(); for (let q = a; q <= b + 1e-6; q += 0.01) { const y = Yb(clamp(storeH(s, q), -0.02, HTOP)); q > a ? x.lineTo(X(q), y) : x.moveTo(X(q), y); } x.stroke(); }
          x.setLineDash([22, 14]); x.lineWidth = 5; x.strokeStyle = '#7CF0B0'; x.beginPath(); x.moveTo(0, Yb(s.p.h0)); x.lineTo(W, Yb(s.p.h0)); x.stroke(); x.setLineDash([]); x.fillStyle = '#7CF0B0'; x.textBaseline = 'bottom'; x.textAlign = 'right'; x.fillText('all the energy it has', W * 0.985, Yb(s.p.h0) - 6); x.textAlign = 'left'; });
      };
    }, { focus: [LT / 2, 0.05, 0.15], radius: 1.25, env: 0.55, frame: [[-0.02, -0.06, 0.02], [LT + 0.02, 0.30, BZ + BH]], view: { theta: -1.46, phi: 0.16 } });
    G.draw(g, S, sc, { bg: BG });
    const R = arrRun(S), t = arrT(S), r = S.lift != null ? { x: trackStart(S.lift), v: 0 } : rowAt(R, t), L = [], nar = g.w < 560, zc = trackCurve(p.hill), done = arrDone(S), hold = t <= 0;
    if (hold || done) G.handle(g, S, hold ? [r.x, -0.03, ZR + zc(r.x).z + 0.030] : [trackStart(p.h0), -0.03, ZR + p.h0 + 0.030], 'start'); G.handle(g, S, [TRACK.xHill, -0.02, ZR + p.hill - 0.012], 'hill'); if (p.pole !== 'none') G.handle(g, S, [TRACK.xMag, -0.02, ZR + CMAG - p.dm - 0.012], 'mag');
    if (!hold && !done) L.push({ at: [r.x, 0, ZR + zc(r.x).z + 0.030], text: Math.abs(r.v).toFixed(2) + ' m/s', side: 't', r: 8 });
    const sp = [[0.95, R.vBefore], [TRACK.xMag, R.vMag], [1.55, R.vAfter]]; if (done || !hold) sp.forEach(([x, v]) => { if (v == null) return; const q = R.rows.find(z => z.x >= x); if (!q || q.t > t) return; L.push({ at: [x, -0.04, ZR - 0.03], text: v.toFixed(2) + ' m/s', side: 'b', colour: '#8DF0B4' }); });
    if (hold && !nar) { L.push({ at: [r.x, -0.02, ZR + zc(r.x).z + 0.02], text: 'starts ' + ((S.lift != null ? S.lift : p.h0) * 100).toFixed(1) + ' cm up', side: 'r' }); if (p.pole !== 'none') L.push({ at: [TRACK.xMag + 0.013, 0, ZR + CMAG - p.dm], text: (p.pole === 'repel' ? 'repelling' : 'attracting') + ' magnet', sub: f0(p.dm * 1000) + ' mm below the cart’s own', side: 0.9 }); L.push({ at: [TRACK.xHill, 0, ZR + p.hill], text: p.hill > 0 ? 'a real hill, ' + cm(p.hill) : p.hill < 0 ? 'a real dip, ' + cm(-p.hill) : 'pull here to raise a hill', side: -1.9 }); }
    G.labels(g, S, L);
    const near = Math.abs(r.x - TRACK.xMag) < 0.09, mh = R.magH;
    K0.header(g, hold ? 'Ready: the cart waits ' + (p.h0 * 100).toFixed(1) + ' cm up, holding all its energy in store' : done ? (R.passes ? R.vBefore.toFixed(2) + ' m/s before the magnet' + (p.pole === 'none' ? '’s place' : '') + ', ' + R.vAfter.toFixed(2) + ' m/s after it' : R.turnedAt === 'magnet' ? 'Turned back: the magnet is worth a hill of ' + (mh * 100).toFixed(1) + ' cm, and the cart started ' + (p.h0 * 100).toFixed(1) + ' cm up' : R.turnedAt === 'hill' ? 'Turned back: the hill is ' + (p.hill * 100).toFixed(1) + ' cm and the cart started ' + (p.h0 * 100).toFixed(1) + ' cm up' : 'The cart is trapped') : near && p.pole !== 'none' ? 'Over the magnet: ' + Math.abs(r.v).toFixed(2) + ' m/s' + (p.pole === 'repel' ? ', much of its energy stored' : ', extra energy of motion') : Math.abs(r.v).toFixed(2) + ' m/s on the way',
      done && p.pole === 'repel' && R.passes ? 'the flat track hides a hill ' + (mh * 100).toFixed(1) + ' cm high; the glowing hill is drawn at its true size' : 'one 200 g cart · the board shows the store as the height of a real hill · shown 2.5 times slower');
  }
  function arrDrag(S, e) {
    const G = gl(), p = S.p, re = () => { if (!S.t) S.t = 1e-3; setup(S); };
    if (e.id === 'start') { let best = p.h0, bd = 1e9; for (let h = 0.02; h <= 0.1201; h += 0.002) { const q = G.at(S, [trackStart(h), -0.03, ZR + h + 0.030]), d = Math.hypot(q.x - e.x, q.y - e.y); if (d < bd) { bd = d; best = h; } } if (e.phase === 'start') S.moved = false; if (e.phase === 'move') { S.lift = Math.round(best * 1000) / 1000; S.moved = true; } if (e.phase === 'end') { if (S.moved) { p.h0 = S.lift; S.lift = null; re(); } S.lift = null; } return; }
    if (e.phase === 'start') { S.v0 = e.id === 'hill' ? p.hill : p.dm; S.y0 = e.y; return; } if (e.phase !== 'move') return; const a = G.at(S, [TRACK.xMag, 0, 0.1]), z = G.at(S, [TRACK.xMag, 0, 0.2]), u = (e.y - S.y0) / (z.y - a.y) * 0.1;
    if (e.id === 'hill') { const v = clamp(Math.round((S.v0 + u) * 200) / 200, -0.06, 0.10); if (v !== p.hill) { p.hill = v; re(); } } if (e.id === 'mag') { const v = clamp(Math.round((S.v0 - u) * 1000) / 1000, 0.025, 0.060); if (v !== p.dm) { p.dm = v; re(); } }
  }

  /* ============================================================
     TRADEOFF — a sandbag, a cord and a canyon
     ============================================================ */
  const CS = 0.04, WAITB = 1.0, BSLOW = 2, HB = CORD.H;                 // drawn at 1 : 25; the fall is shown at half speed
  const bunRun = S => { const p = S.p; return memo(S, ['b', p.L, p.bag].join(), () => bungee({ m: p.bag, L: p.L })); };
  const bunT = S => Math.max(0, S.ta - WAITB) / BSLOW;
  const bunEnd = R => R.hit ? R.tRiver : R.tLow;
  const bunDone = S => bunT(S) > bunEnd(bunRun(S)) + 0.25;
  function drawTradeoff(S, g) {
    const p = S.p, G = gl(), K0 = kit(), A = art();
    const sc = G.scene(S, 'canyon', K => {
      const T = K.T, w = K.group(), hh = A.hsh; w.scale.setScalar(CS); K.sky({ elevation: 48, azimuth: 235, clouds: 0.35, haze: 0.5, r: 30 });
      // the canyon: terraces of layered rock down to a river
      const mid = y => 5 * Math.sin(y * 0.030) * clamp((y - 6) / 25, 0, 1), bed = [[0, -52], [9, -51.4], [11.5, -48], [14, -43], [16.5, -30], [20, -28.5], [22, -14], [25.5, -12.5], [27.5, -0.8], [31, 0.2], [70, 3.5]], pf = A.curve(bed);
      const z = (x, y) => { const q = Math.abs(x - mid(y)) + 2.2 * Math.sin(y * 0.16 + x * 0.05) + 1.3 * Math.sin(y * 0.41 + 2) + 0.8 * Math.sin(y * 0.9 + x * 0.3), u = Math.abs(y) < 5 ? 0.35 : 1, a = Math.abs(x - mid(y)); return pf(Math.max(0, a + (q - a) * u * clamp(a / 10, 0, 1))); };
      const lay = ['#B4663E', '#C9835A', '#A6552F', '#D79B6C', '#9C4E30', '#C27348', '#E0B083', '#AF5E3A'];
      const land = K.terrain(150, 190, 260, 170, (u, v) => z((u - 0.5) * 150, (v - 0.28) * 190), (u, v, zz, s) => { if (zz > -1.6 && s < 0.35) return hh(Math.floor(u * 260), Math.floor(v * 170)) > 0.5 ? '#8E8A55' : '#7C8049'; if (zz < -49.5) return '#8F7A5C'; const n = Math.floor((zz + 60 + 0.7 * Math.sin(u * 40)) / 2.3); return lay[((n % 8) + 8) % 8]; }, { in: w, at: [0, (0.5 - 0.28) * 190, 0] });
      const rv = K.water(34, 190, { in: w, at: [0, (0.5 - 0.28) * 190, -HB], ripple: 0.10, m: { color: '#2C7F8C', opacity: 0.86, roughness: 0.12 } });
      const bs = K.swarm(120, new T.IcosahedronGeometry(1, 1), 'leaf', { in: w, m: { color: '#6C7F45', roughness: 1, sheen: 0 } }); for (let i = 0; i < 120; i++) { const s = i % 2 ? 1 : -1, y = -8 + hh(i, 1) * 90, x = mid(y) + s * (29 + hh(i, 2) * 22), k = 0.5 + hh(i, 3) * 1.3; bs.at(i, x, y, z(x, y) + k * 0.4, [k, k, k * 0.8]); bs.tint(i, ['#6C7F45', '#5C7340', '#7F8A4E'][i % 3]); } bs.done(120);
      // a steel arch bridge with a jump platform in the middle
      const st = K.mat('steel', { color: '#B8443A', metalness: 0.4, roughness: 0.5 }), arch = x => -2.2 - 15 * Math.pow(x / 27, 2); [-1.6, 1.6].forEach(y => { K.tube(Array.from({ length: 25 }, (_, i) => { const x = -27 + i * 2.25; return [x, y, arch(x)]; }), 0.42, st, { in: w, steps: 80, seg: 8 }); for (let i = -12; i <= 12; i++) { const x = i * 2.25; K.rod([x, y, arch(x)], [x, y, -0.6], 0.14, st, { in: w, seg: 8 }); if (i < 12) K.rod([x, y, arch(x)], [x + 2.25, y, -0.6], 0.09, st, { in: w, seg: 6 }); } });
      K.box([62, 4.6, 0.55], 'stone', { in: w, at: [0, 0, -0.35], bevel: 0.05, m: { color: '#9FA3A8' } }); [-2.2, 2.2].forEach(y => { [0.6, 1.1].forEach(q => K.rod([-31, y, q - 0.1], [31, y, q - 0.1], 0.05, 'chrome', { in: w, seg: 8 })); for (let i = -15; i <= 15; i++) K.rod([i * 2, y, -0.1], [i * 2, y, 1.0], 0.05, 'chrome', { in: w, seg: 6 }); }); K.box([2.6, 2.4, 0.22], 'aluminium', { in: w, at: [0, -3.3, -0.12] }); K.rod([0, -2, 3.0], [0, -4.2, 3.0], 0.10, 'chrome', { in: w }); K.rod([0, -2.0, 0], [0, -2.0, 3.0], 0.12, 'chrome', { in: w });
      // a measuring line with a board every 5 m, and the ribbon 2 m above the water
      const xm = 3.4; K.rod([xm, -4.2, 0], [xm, -4.2, -HB + 0.5], 0.05, 'steel', { in: w, seg: 8 }); K.rod([0.8, -3.6, -0.1], [xm, -4.2, -0.1], 0.08, 'steel', { in: w, seg: 8 }); for (let d = 5; d < 50; d += 5) { const big = d % 10 === 0, W0 = big ? 2.7 : 1.7, s = K.screen(W0, W0 * 0.48, { in: w, at: [xm + W0 / 2, -4.28, -d], rot: [Math.PI / 2, 0, 0], px: 256, lit: false }); K.box([W0 + 0.1, 0.06, W0 * 0.48 + 0.1], 'plastic', { in: w, at: [xm + W0 / 2, -4.24, -d], m: { color: '#20262F' } }); s.paint(d, (x, a, b) => { x.fillStyle = '#F6D64A'; x.fillRect(0, 0, a, b); x.fillStyle = '#14181F'; x.font = '700 ' + b * 0.8 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(d + ' m', a / 2, b * 0.55); }); }
      K.box([22, 0.10, 0.34], new T.MeshBasicMaterial({ color: '#FF4C8B', toneMapped: false }), { in: w, at: [0, -4.2, -HB + 2], cast: false }); [-11, 11].forEach(x => K.rod([x, -4.2, -52], [x, -4.2, -HB + 2.6], 0.10, 'steel', { in: w, seg: 8 }));
      // the sandbag
      const bag = K.group({ in: w }); K.blob(0.62, (x, y, zz) => (1 + 0.05 * Math.sin(x * 9 + zz * 5) + 0.04 * Math.sin(y * 11)) * (zz > 0.72 ? 1.05 : 1), 'matt', { in: bag, at: [0, 0, -0.95], m: { color: '#C8A66B', roughness: 0.95 } }).scale.set(0.72, 0.72, 1.12); K.cyl(0.13, 0.26, 'matt', { in: bag, at: [0, 0, -0.32], m: { color: '#B08D55' } }); K.lathe([[0.13, 0], [0.19, 0], [0.19, 0.08], [0.13, 0.08], [0.13, 0]], 'gloss', { in: bag, at: [0, 0, -0.26], m: { color: '#C2332E' } }); const tg = K.screen(0.62, 0.32, { in: bag, at: [0, -0.475, -0.95], rot: [Math.PI / 2, 0, 0], px: 256, clear: true });
      const cord = A.thread(K, 48, 0.085, 'rubber', { in: w, seg: 8, m: { color: '#F2F0E8', roughness: 0.7 } }), sp = K.puffs(40, { in: w, at: [0, -3.9, -HB], spread: 2.2, rise: 7, size: 2.6, life: 1.3, alpha: 0.75, color: '#EAF6FA' }), rip = [0, 1, 2].map(() => K.lathe([[0.93, 0], [1, 0.02], [1.04, 0], [0.93, 0]], new T.MeshBasicMaterial({ color: '#DDF3F7', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), { in: w, at: [0, -3.9, -HB + 0.12], cast: false, order: 6 }));
      return s => {
        const q = s.p, R = bunRun(s), t = bunT(s), r = rowAt(R, t), y = r.y, B0 = [0, -4.0, 2.9]; bag.position.set(0, -4.0, -y); tg.paint(q.bag, (x, a, b) => { x.fillStyle = '#3A2C18'; x.font = '700 ' + b * 0.7 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(q.bag + ' kg', a / 2, b * 0.55); });
        // a slack cord hangs in a loop; a tight one is straight, and thinner the more it is stretched
        const Lx = q.L, P = [], top = 0; if (y >= Lx) { for (let i = 0; i <= 12; i++) P.push([0, -4.0, top - y * i / 12]); cord.set(P, Math.sqrt(Lx / Math.max(y, Lx))); } else { const lo = (Lx + y) / 2, wd = Math.min(1.6, 0.12 * (Lx - y) + 0.25); for (let i = 0; i <= 24; i++) P.push([wd * sm(i / 24) * (i / 24 > 0.9 ? 1 : 1), -4.0, -lo * i / 24]); for (let i = 1; i <= 24; i++) P.push([wd * (1 - sm(i / 24)), -4.0, -lo + (lo - y) * i / 24]); cord.set(P, 1); }
        rv.step(s.ta * 0.8); const th = R.hit ? t - R.tRiver : -1; sp.emit = th > 0 && th < 1.2 ? 1 - th / 1.2 : 0; sp.step(Math.max(0, th) * 1.4); bag.visible = !(th > 0.05); cord.visible = true; const near = R.hit ? th : t - R.tLow, ok = R.hit || R.clear < 4; rip.forEach((m, i) => { const u = near - i * 0.35; m.material.opacity = ok && u > 0 && u < 2.4 ? 0.7 * (1 - u / 2.4) : 0; m.scale.setScalar(0.5 + Math.max(0, u) * 3.4); });
      };
    }, { focus: [0, 0.6, -1.0], radius: 2.6, env: 0.62, frame: [[-27 * CS, -6 * CS, -51.5 * CS], [27 * CS, 2 * CS, 3.5 * CS]], view: { theta: -1.40, phi: 0.045 }, light: [-0.35, -0.9, 0.9] });
    const R = bunRun(S), t = bunT(S), r = rowAt(R, t), V = split(S, g, sc, { theta: -1.42, phi: 0.05, cap: 'a camera that rides with the bag', box: [[-2.6 * CS, -4.2 * CS, (-r.y - 3.4) * CS], [6.4 * CS, -4 * CS, (-r.y + 3.2) * CS]] }), L = [], nar = g.w < 560, done = bunDone(S), wait = t <= 0;
    if (wait || done) { S.tieAt = [0.9 * CS, -4 * CS, -Math.max(2, p.L / 2) * CS]; if (wait) G.handle(g, S, S.tieAt, 'cord'); else G.handle(g, S, [0, -4 * CS, 1.2 * CS], 'cord'); }
    if (wait) L.push({ at: [0.4 * CS, -4 * CS, -p.L / 2 * CS], text: p.L + ' m cord', side: 'l' }); else L.push({ at: [0, -4 * CS, (-r.y - 0.9) * CS], text: R.hit && t >= R.tRiver ? 'splash' : r.v > 0.3 || t < R.tLow - 0.05 || r.v < -0.3 ? Math.abs(r.v).toFixed(1) + ' m/s' : 'stopped, for a moment', side: 'l', r: 6 });
    if (!nar && !wait) L.push({ at: [-3 * CS, -4.2 * CS, (-HB + 2) * CS], text: 'ribbon, 2 m above the water', side: -2.3, colour: '#FF9CC0' });
    if (t > R.tTaut) L.push({ at: [0, -4 * CS, -p.L * CS], text: 'cord goes tight', sub: nar ? null : R.vTaut.toFixed(1) + ' m/s, ' + p.L + ' m down', side: 'l' }); if (!R.neverFast && t > R.tFast + 0.35) L.push({ at: [0, -4 * CS, -R.yFast * CS], text: 'fastest', sub: nar ? null : R.vFast.toFixed(1) + ' m/s, ' + f0(R.yFast) + ' m down', side: 'l', colour: '#8DF0B4' });
    G.labels(g, S, L, { rect: V.a }); bars(g, V, r, R, nar);
    const past = t > R.tTaut && !R.neverFast;
    K0.header(g, wait ? p.bag + ' kg of sand, a ' + p.L + ' m cord, 50 m of air' : R.hit && t >= R.tRiver ? 'Splash at ' + R.vRiver.toFixed(1) + ' m/s: the cord would have needed ' + f0(R.need) + ' m' : t < R.tTaut ? f0(r.y) + ' m down: ' + r.v.toFixed(1) + ' m/s, the cord still slack' : t < R.tFast ? f0(r.y) + ' m down: ' + r.v.toFixed(1) + ' m/s, the cord is pulling but the bag still speeds up' : !R.hit && Math.abs(t - R.tLow) < 0.12 ? 'Stopped at ' + R.lowest.toFixed(1) + ' m: the energy is in the cord' : !done ? f0(r.y) + ' m down: ' + r.v.toFixed(1) + ' m/s and slowing' : R.ribbon ? 'It brushed the ribbon: ' + R.lowest.toFixed(1) + ' m down' : 'Fastest ' + R.vFast.toFixed(1) + ' m/s, ' + f0(R.yFast) + ' m down: ' + (R.yFast - p.L).toFixed(1) + ' m after the cord went tight',
      R.hit || !past ? 'air drag and warming of the cord are left out · shown at half speed' : 'lowest point ' + R.lowest.toFixed(1) + ' m · air drag and warming of the cord are left out');
  }
  /* three stores and their total, as bars that trade */
  function bars(g, V, r, R, nar) {
    const x = g.ctx, w = nar ? 108 : 176, h = nar ? 78 : 112, x0 = 10, y0 = 66, E = R.E0, B = [['height', r.Ug, '#7CC8FF'], ['motion', r.KE, '#7CF0B0'], ['cord', r.Ue, '#FFB45A']]; x.save(); x.fillStyle = 'rgba(9,13,23,.84)'; x.strokeStyle = 'rgba(150,170,210,.28)'; x.beginPath(); x.roundRect(x0, y0, w, h, 7); x.fill(); x.stroke(); const fs = nar ? 10 : 12, bw = nar ? 44 : 78, lx = x0 + (nar ? 48 : 58); x.font = '600 ' + fs + 'px "IBM Plex Sans",sans-serif'; x.textBaseline = 'middle';
    B.forEach(([n, v, c], i) => { const y = y0 + (nar ? 13 : 18) + i * (nar ? 17 : 24); x.fillStyle = '#E7EDFB'; x.textAlign = 'left'; x.fillText(n, x0 + 8, y); x.fillStyle = 'rgba(255,255,255,.10)'; x.fillRect(lx, y - 5, bw, 10); x.fillStyle = c; x.fillRect(lx, y - 5, bw * clamp(v / E, 0, 1), 10); if (!nar) { x.fillStyle = '#C6D2E6'; x.textAlign = 'right'; x.fillText((v / 1000).toFixed(1), x0 + w - 8, y); } });
    const y = y0 + h - (nar ? 13 : 18); let q = lx; x.fillStyle = '#FFFFFF'; x.textAlign = 'left'; x.fillText('total', x0 + 8, y); B.forEach(([, v, c]) => { const k = bw * clamp(v / E, 0, 1); x.fillStyle = c; x.fillRect(q, y - 5, k, 10); q += k; }); if (!nar) { x.fillStyle = '#FFFFFF'; x.textAlign = 'right'; x.fillText((E / 1000).toFixed(1) + ' kJ', x0 + w - 8, y); } x.restore();
  }
  function bungeeDrag(S, e) { if (e.id !== 'cord') return; if (e.phase === 'start') { S.v0 = S.p.L; S.y0 = e.y; return; } if (e.phase !== 'move') return; const G = gl(), a = G.at(S, [0, 0, 0]), z = G.at(S, [0, 0, -10 * CS]), v = clamp(Math.round(S.v0 + (e.y - S.y0) / (z.y - a.y) * 20), 10, 45); if (v !== S.p.L) { S.p.L = v; if (!S.t) S.t = 1e-3; setup(S); } }

  function setup(S) { const p = S.p; if (BENCH(S)) benchSetup(S); S.ta = 0; S.tiles = 0; S.drag3 = null; S.lift = null; if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -1.45, phi: 0.7, dist: 0.9, target: [0, 0, 0.05], fov: 0.72 }); S.cam.minDist = 0.2; S.cam.maxDist = 12; S.camFor = p.setup; } }
  function step(S, dt) { S.ta = (S.ta || 0) + dt; if (BENCH(S)) benchStep(S, dt); }
  function drawStage(S, g) { (({ why: drawWhy, crash: drawCrash, gravity: drawGravity, elastic: drawElastic, system: drawSystem, arrangement: drawArrangement, tradeoff: drawTradeoff })[S.p.setup] || drawBench)(S, g); }
  L.register({ id: 'g8b-launcher', grade: 8, unit: '8B', topics: ['B1', 'B2'], subject: 'physics', chapter: 'Energy in Moving Systems', name: 'The Energy Launcher', is3D: true, bloom: false, params: preset({}), presets: [], controls: [{ group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, options: SETUPS }] }], setup, step, drawStage, onDrag(S, e) { ({ why: whyDrag, crash: crashDrag, gravity: gravityDrag, elastic: elasticDrag, system: systemDrag, arrangement: arrDrag, tradeoff: bungeeDrag }[S.p.setup] || benchDrag)(S, e); }, plots: [], problems: [], walkthrough: [], quiz: [] });
})(window.InsightLab);
