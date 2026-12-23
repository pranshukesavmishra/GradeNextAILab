/* ============================================================
   8A-3 · COLLISIONS AND THE THIRD LAW — Newton's Third Law · Engineering a collision solution
   (California Integrated Science, Grade 8 · Unit A, topics A5 and A6 · MS-PS2-1, MS-ETS1-1, MS-ETS1-2)

   Same language as the unit's other labs. New: a force pair is two red arrows of
   one length on two different things, joined by a white thread. Test rigs,
   sensors and crash-test dummies only. Tabs 4 to 7 are one design job, and the
   designs P, Q and R follow the student from tab to tab.
     throw    a cart that throws balls in a vacuum chamber: what a rocket pushes on
     couple   a train and a line of light drawn round part of it
     ram      a heavy and a light trolley meet: one push, two very different changes
     crumple  a strong front against a soft one; force and time as slabs of glass
     build    the workshop: a nose of blocks, a garage door, a purse and a press
     trial    three designs against one wall, and the marks that choose between them
     promise  a report signed only if a customer's crash bears it out
   Drawn in GL3 with the unit's own apparatus, a3-g8a.js.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, lerp, Camera } = L;

  /* ============================================================
     THE MODEL — SI units (m, s, kg, N) inside; kN, t, mph only where a setting is given in them. No drawing, no page.
     Every state is a plain object; every step function changes it and hands it back.
     ============================================================ */
  const lim = (x, a, b) => x < a ? a : x > b ? b : x;
  const G = 9.81, MPH = 0.44704;
  const memo = {};                                              // small stores of finished runs, by the settings that made them
  function kept(name, key, make) {
    const m = memo[name] || (memo[name] = new Map());
    if (!m.has(key)) { if (m.size > 60) m.delete(m.keys().next().value); m.set(key, make()); }
    return m.get(key);
  }
  /* the sums the problems use */
  const SUM = {
    change: (F, t, m) => F * t / m,                              // m/s gained or lost
    accel: (F, m) => F / m, gs: (F, m) => F / m / G,
    push: (m, v) => m * v,                                      // N·s: force × time needed to stop or start it
    timeFor: (m, v, F) => m * v / F, together: (m1, v1, m2, v2) => (m1 * v1 + m2 * v2) / (m1 + m2)
  };

  /* ============================================================
     THROW — a cart that throws balls, in NASA's big vacuum chamber
     ============================================================ */
  const THROW = {
    push: 0.1, first: 0.4, every: 0.4, high: 1.5,               // s of steady push, s of the first shot, s from shot to shot, m of the jaws above the floor
    track: 22.6, rho: 1.2, cart: 1.0, ball: 0.47, dense: 1100     // m to the buffer at the end of the track; kg/m³ of air; the cart's drag area m², a ball's drag number, kg/m³ of the balls (estimates)
  };
  /* which way the ball is pushed, and which way the cart: one wording for dials, readouts, headline and question */
  const throwWays = p => p.taim <= 15 ? { ball: 'back', cart: 'forward' } : p.taim <= 60 ? { ball: 'back and down', cart: 'forward and up' } : { ball: 'down', cart: 'up' };
  const throwDir = p => ({ back: Math.cos(p.taim * Math.PI / 180), down: Math.sin(p.taim * Math.PI / 180) });
  const throwStroke = p => p.tF * THROW.push * THROW.push / (2 * p.tm);   // m the jaws must reach to go on pushing for 0.1 s
  const ballR = m => Math.cbrt(3 * m / (4 * Math.PI * THROW.dense));
  /* M: the cart, its machine and the balls still aboard. While a ball is in the jaws it is counted apart: ball and cart push each other */
  const throwStart = p => ({ t: 0, x: 0, v: 0, a: 0, M: p.tc + p.tn * p.tm, left: p.tn, shot: false, F: 0, Fb: 0, drag: 0, rail: 0, end: false, balls: [] });
  function throwStep(S, p, dt) {
    const d = throwDir(p), stop = S.t + dt, kB = p.tair ? 0.5 * THROW.rho * THROW.ball * Math.PI * ballR(p.tm) ** 2 : 0, kC = p.tair ? 0.5 * THROW.rho * THROW.cart : 0;
    const edge = t => {                                         // the next moment at which a push begins or ends
      const k = S.balls.length; if (S.shot) return S.balls[k - 1].t0 + THROW.push;
      return p.tF > 0 && S.left > 0 && !S.end ? Math.max(t, THROW.first + THROW.every * k) : Infinity;
    };
    for (let i = 0; i < 4000 && S.t < stop - 1e-12; i++) {
      const e = edge(S.t);
      if (e <= S.t + 1e-12) {
        if (S.shot) S.shot = false;
        else { S.shot = true; S.left--; S.M -= p.tm; S.balls.push({ t0: S.t, x: S.x, z: THROW.high, vx: S.v, vz: 0, vl: null, land: false, m: p.tm }); }
        continue;
      }
      const h = Math.min(stop - S.t, e - S.t, p.tair || S.balls.length ? 0.004 : dt), now = S.shot ? S.balls[S.balls.length - 1] : null, F = now ? p.tF : 0;
      S.F = F; S.Fb = F;                                        // push of the machine on the ball, push of the ball on the machine
      S.balls.forEach(b => {
        if (b.land) return;
        const sp = Math.hypot(b.vx, b.vz), f = b === now ? F : 0, ax = -f * d.back / b.m - kB * sp * b.vx / b.m, az = -f * d.down / b.m - (b === now ? 0 : G) - kB * sp * b.vz / b.m;
        b.x += b.vx * h + ax * h * h / 2; b.z += b.vz * h + az * h * h / 2; b.vx += ax * h; b.vz += az * h;
        if (b.z <= 0) { b.z = 0; b.vz = 0; if (b !== now) { b.vl = b.vx; b.vx = 0; b.land = true; } }      // the floor catches it; vl keeps the speed it brought
      });
      S.drag = kC * S.v * Math.abs(S.v);
      S.a = S.end ? 0 : (F * d.back - S.drag) / S.M;
      S.x += S.v * h + S.a * h * h / 2; S.v += S.a * h; S.t += h;
      if (S.x >= THROW.track && !S.open) { S.x = THROW.track; S.v = 0; S.a = 0; S.end = true; }
    }
    S.rail = S.shot ? p.tF * d.down : 0;                         // N upward on the cart, which its rail holds down
    return S;
  }
  function throwEnd(p) {                                        // without air: exact, ball by ball
    const d = throwDir(p), gains = []; let M = p.tc + p.tn * p.tm, v = 0;
    if (p.tF > 0) for (let k = 0; k < p.tn; k++) { M -= p.tm; const g = p.tF * d.back * THROW.push / M; gains.push(g); v += g; }
    if (p.tair && p.tF > 0) v = kept('throw', [p.tF, p.tm, p.tn, p.tc, p.taim].join(), () => throwStep(Object.assign(throwStart(p), { open: true }), p, THROW.first + THROW.every * (p.tn - 1) + THROW.push + 1e-6).v);
    return { v, gains, ball: p.tF * THROW.push / p.tm, first: p.tc + (p.tn - 1) * p.tm };      // ball: m/s each ball gains; first: kg the first ball pushes on
  }

  /* ============================================================
     COUPLE — a locomotive, its wagons, and a line drawn round some of them. Rolling resistance and air are left out
     ============================================================ */
  const TRAIN = { loco: 80000, wagon: 40000, dry: 0.25, oil: 0.05, spin: 4000, fast: 12 };   // kg; grip as a share of the locomotive's weight (oily: estimate); kg the turning wheels act as; m/s of slip at most
  const trainGrip = p => (p.oil ? TRAIN.oil : TRAIN.dry) * TRAIN.loco * G;
  function trainForces(p) {
    const ask = p.cF * 1000, grip = trainGrip(p), slip = ask > grip, F = slip ? grip : ask, n = p.cw, a = F / (TRAIN.loco + n * TRAIN.wagon);
    const pull = []; for (let i = 0; i < n; i++) pull.push((n - i) * TRAIN.wagon * a);     // the coupling in front of wagon i + 1 moves all that hangs behind it
    return { ask, grip, slip, F, a, pull };
  }
  const nameOf = i => i ? 'wagon ' + i : 'locomotive';
  function trainPairs(p) {                                      // every pair of pushes and pulls along the track: two arrows, two objects
    const f = trainForces(p), P = [{ kind: 'rail', a: { on: 'locomotive', by: 'rails', F: f.F }, b: { on: 'rails', by: 'locomotive', F: -f.F } }];
    f.pull.forEach((T, i) => P.push({ kind: 'coupling', a: { on: nameOf(i + 1), by: nameOf(i), F: T }, b: { on: nameOf(i), by: nameOf(i + 1), F: -T } }));
    return P;
  }
  function lassoOf(p, which) {
    /* only a force that comes from outside the line on to something inside it counts; a pair with both ends inside moves nothing */
    const w = which || p.lasso, all = [nameOf(0)], list = [], within = []; for (let i = 1; i <= p.cw; i++) all.push(nameOf(i));
    const inside = w === 'loco' ? all.slice(0, 1) : w === 'wagons' ? all.slice(1) : all, has = q => inside.indexOf(q) >= 0;
    for (const q of trainPairs(p)) { if (has(q.a.on) && has(q.b.on)) within.push(q); else for (const r of [q.a, q.b]) if (has(r.on)) list.push(r); }
    const net = list.reduce((s, r) => s + r.F, 0), mass = inside.reduce((s, q) => s + (q === nameOf(0) ? TRAIN.loco : TRAIN.wagon), 0);
    return { inside, list, within, net, mass, a: net / mass };
  }
  const coupleStart = p => Object.assign({ t: 0, x: 0, v: 0, rim: 0 }, trainForces(p));      // rim: how much faster the wheels' rims run than the train
  function coupleStep(S, p, dt) {
    const f = trainForces(p); Object.assign(S, f);
    S.x += S.v * dt + f.a * dt * dt / 2; S.v += f.a * dt; S.t += dt;
    S.rim = f.slip ? Math.min(TRAIN.fast, S.rim + (f.ask - f.grip) / TRAIN.spin * dt) : Math.max(0, S.rim - f.grip / TRAIN.spin * dt);
    return S;
  }

  /* ============================================================
     RAM — two test trolleys with folding noses. One contact force, felt by both
     ============================================================ */
  const RAM = {
    F0: 186e3, on: 0.05, fold: 0.13, wave: 0.10, soft: 1.1, hard: 1.4e7, ease: 1.2,   // N; m of first give; m from one fold of the nose to the next, and how much the force sways with it; m of soft nose, then N/m² of stiff frame; m/s (all invented)
    kBall: 37000, eBall: 0.75, light: 10, lead: 0.1             // N/m and bounce of a tennis ball (estimates); kg under which the right one is a ball; s before they touch
  };
  const ramMass = p => ({ L: p.mL * 1000, R: p.mR * 1000 });
  /* the push between the noses, from how deep they are crushed (c) and how fast they still close (u). It dies away as the closing
     ends, so the trolleys stay together; a tennis ball springs back */
  function ramForce(c, u, ball, u0) {
    if (c <= 0) return 0;
    if (ball) return Math.max(0, RAM.kBall * c * (1 + RAM.chi * u / u0));
    const e = Math.max(0, c - RAM.soft);
    return u <= 0 ? 0 : (RAM.F0 * (1 - Math.exp(-c / RAM.on)) * (1 + RAM.wave * Math.sin(2 * Math.PI * c / RAM.fold)) + RAM.hard * e * e) * Math.tanh(u / RAM.ease);
  }
  RAM.chi = 0.5;                                                 // the ball's inner rubbing, set so that it bounces off at 0.75 of the closing speed
  function ramStart(p) {                                         // x: each nose; they touch at x = 0 after 0.1 s; v and a are positive to the right
    return { t: 0, met: false, done: false, meet: p.vL + p.vR > 0 ? RAM.lead : null, ball: p.mR * 1000 < RAM.light, c: 0, F: 0, J: 0, tEnd: null, peak: 0, u0: p.vL + p.vR,
      L: { x: -p.vL * RAM.lead, v: p.vL, a: 0, F: 0, g: 0 }, R: { x: p.vR * RAM.lead, v: -p.vR, a: 0, F: 0, g: 0 } };
  }
  function ramStep(S, p, dt) {
    const m = ramMass(p), end = S.t + dt;
    for (let i = 0; i < 60000 && S.t < end - 1e-13; i++) {
      const L = S.L, R = S.R; let h;
      if (!S.met || S.done) {
        h = !S.met && S.meet != null && S.meet > S.t ? Math.min(end - S.t, S.meet - S.t) : end - S.t;
        L.x += L.v * h; R.x += R.v * h; S.t += h; S.F = 0;
        if (!S.met && S.meet != null && S.t >= S.meet - 1e-12) S.met = true;
        continue;
      }
      h = Math.min(5e-5, end - S.t);
      const c = L.x - R.x, u = L.v - R.v, k = 1 / m.L + 1 / m.R, f0 = ramForce(c, u, S.ball, S.u0);
      const f = ramForce(c + u * h / 2, u - f0 * k * h / 2, S.ball, S.u0);       // the same number for both, one arrow each way
      L.x += L.v * h - f / m.L * h * h / 2; R.x += R.v * h + f / m.R * h * h / 2; L.v -= f / m.L * h; R.v += f / m.R * h;
      S.F = f; S.J += f * h; S.t += h; S.c = L.x - R.x; if (f > S.peak) S.peak = f;
      if (S.ball ? S.c <= 0 && u < 0 : L.v - R.v < 0.004) {
        if (!S.ball) { const v = SUM.together(m.L, L.v, m.R, R.v); L.v = v; R.v = v; }       // the last 4 mm/s: they now go on as one
        S.done = true; S.tEnd = S.t; S.F = 0;
      }
    }
    S.L.F = S.F ? -S.F : 0; S.R.F = S.F; S.L.a = S.L.F / m.L; S.R.a = S.F / m.R; S.L.g = Math.abs(S.L.a) / G; S.R.g = S.R.a / G;
    return S;
  }
  /* the whole crash as two curves: t from the first touch, F; peak, the mean over the time in which 95 % of the push is given, changes of velocity */
  const ramEnd = p => kept('ram', [p.mL, p.mR, p.vL, p.vR].join(), () => {
    if (!(p.vL + p.vR > 0)) return { met: false, t: [0], F: [0], peak: 0, mean: 0, time: 0, J: 0, dvL: 0, dvR: 0, vL: 0, vR: 0, gL: 0, gR: 0, crush: 0 };
    const S = ramStart(p), h = p.mR * 1000 < RAM.light ? 1e-4 : 1e-3, t = [], F = [], J = []; ramStep(S, p, RAM.lead);
    for (let i = 0; i < 4000 && !S.done; i++) { ramStep(S, p, h); t.push(S.t - RAM.lead); F.push(S.F); J.push(S.J); }
    const i = J.findIndex(j => j >= 0.95 * S.J), m = ramMass(p);
    return { met: true, t, F, peak: S.peak, time: t[i], mean: J[i] / t[i], J: S.J, dvL: S.L.v - p.vL, dvR: S.R.v + p.vR, vL: S.L.v, vR: S.R.v, gL: S.peak / m.L / G, gR: S.peak / m.R / G, crush: S.ball ? 0 : S.c };
  });

  /* ============================================================
     THE CRASH MODEL of tabs 4 to 7 — 1,400 kg against a rigid wall. A front is a row of blocks; each folds at its own steady
     force, by three quarters of its length. The weakest folds first wherever it sits, for all of them carry the same push.
     When none is left, the stiff cabin meets the wall. The dummy moves with the cabin: no belt stretch, no airbag
     ============================================================ */
  const CAR = { m: 1400, cabin: 3000e3, share: 0.75, cube: 0.20, leg: 90e3 };    // kg; N; share of a block that can fold; m; N that a leg may meet (cabin, leg: estimates)
  const BLOCK = {                                               // folding force N, kg, $ (all estimates)
    foam: { F: 40e3, m: 1, cost: 20 }, paper: { F: 90e3, m: 2, cost: 40 }, alu: { F: 250e3, m: 3, cost: 120 },
    tube: { F: 500e3, m: 8, cost: 60 }, solid: { F: Infinity, m: 60, cost: 50 }
  };
  /* a design may be 'foam,alu,alu', ['foam','alu'] (from the outside in; 'none' is left out), or { strength: kN, length: m } for one plain front */
  function blocksOf(d) {
    if (d && d.strength != null) return [{ i: 0, k: 'front', F: d.strength * 1000, len: d.length, fold: CAR.share * d.length }];
    return (Array.isArray(d) ? d : String(d || '').split(',')).map(s => String(s).trim()).filter(s => BLOCK[s]).map((k, i) => ({ i, k, F: BLOCK[k].F, len: CAR.cube, fold: k === 'solid' ? 0 : CAR.share * CAR.cube }));
  }
  const buildOf = p => [p.b1, p.b2, p.b3, p.b4, p.b5, p.b6].filter(k => k && k !== 'none').join();
  const orderOf = B => B.filter(b => b.fold > 0 && b.F < CAR.cabin).sort((a, b) => a.F - b.F || a.i - b.i);      // equals: the outer one first
  const lengthOf = d => blocksOf(d).reduce((s, b) => s + b.len, 0), foldOf = d => blocksOf(d).reduce((s, b) => s + b.fold, 0);
  const mass = d => blocksOf(d).reduce((s, b) => s + (BLOCK[b.k] ? BLOCK[b.k].m : 0), 0);
  const bill = d => blocksOf(d).reduce((s, b) => s + (BLOCK[b.k] ? BLOCK[b.k].cost : 0), 0);
  function foldsAt(d, x) {                                      // metres folded by each block when the front is x shorter
    const B = blocksOf(d), f = B.map(() => 0); let left = x;
    for (const b of orderOf(B)) { const u = Math.min(left, b.fold); f[b.i] = u; left -= u; if (left <= 0) break; }
    return f;
  }
  function forceAt(d, x) { let e = 0; for (const b of orderOf(blocksOf(d))) { e += b.fold; if (x < e - 1e-9) return b.F; } return CAR.cabin; }
  function press(d, squeeze) {
    /* the workshop's slow press: F is what every meter between two blocks reads; now = the block that is folding, -1 when all are flat */
    const B = blocksOf(d), O = orderOf(B), all = foldOf(d), x = lim(squeeze, 0, all); let e = 0, now = -1;
    for (const b of O) { e += b.fold; if (x < e - 1e-9) { now = b.i; break; } }
    return { F: squeeze > 0 ? forceAt(d, x) : 0, fold: foldsAt(d, x), order: O.map(b => b.i), now, flat: now < 0, len: lengthOf(d) - x, max: all };
  }
  function legform(d) { const b = blocksOf(d)[0], F = b ? Math.min(b.F, CAR.cabin) : CAR.cabin; return { F, ok: F <= CAR.leg }; }
  /* live crash: x = metres the car has gone past first touch (below 0 while it is still coming, from `gap` metres away) */
  function crashStart(design, mph, gap) {
    const v = mph * MPH, plan = orderOf(blocksOf(design)).map(b => ({ i: b.i, F: b.F, fold: b.fold }));
    return { design, plan, n: blocksOf(design).length, t: v > 0 ? -(gap || 0) / v : 0, x: -(gap || 0), v, v0: v, F: 0, a: 0, g: 0, J: 0, peak: 0, total: foldOf(design), used: 0, left: foldOf(design), folds: blocksOf(design).map(() => 0), bottomed: false, cabin: 0, stop: !(v > 0), tStop: v > 0 ? null : 0 };
  }
  function crashPiece(C) {                                       // the force now, and how far it goes on
    let e = 0; for (const b of C.plan) { e += b.fold; if (C.x < e - 1e-12) return { F: b.F, to: e }; }
    return { F: CAR.cabin, to: Infinity };
  }
  function crashStep(C, dt) {                                    // cut wherever one block is flat and the next begins, so each piece has one steady force
    let left = dt;
    for (let i = 0; i < 12 && left > 1e-15 && !C.stop; i++) {
      if (C.x < 0) { const h = Math.min(left, -C.x / C.v); C.x += C.v * h; if (C.x > -1e-12) C.x = 0; C.t += h; left -= h; continue; }
      const q = crashPiece(C), a = q.F / CAR.m, gap = q.to - C.x, halts = C.v * C.v <= 2 * a * gap;
      const need = halts ? C.v / a : 2 * gap / (C.v + Math.sqrt(C.v * C.v - 2 * a * gap)), h = Math.min(left, need);
      C.F = q.F; C.a = -a; C.g = a / G; if (C.g > C.peak) C.peak = C.g; if (q.to === Infinity) C.bottomed = true;
      C.J += q.F * h; C.t += h; left -= h;
      if (h < need) { C.x += C.v * h - a * h * h / 2; C.v -= a * h; }
      else if (halts) { C.x += C.v * C.v / (2 * a); C.v = 0; C.stop = true; C.tStop = C.t; }
      else { C.v = Math.sqrt(Math.max(0, C.v * C.v - 2 * a * gap)); C.x = q.to; }
    }
    if (C.stop && left > 1e-15) { C.F = 0; C.a = 0; C.g = 0; C.t += left; }
    C.used = lim(C.x, 0, C.total); C.left = C.total - C.used; C.cabin = Math.max(0, C.x - C.total);
    let u = C.used; for (const b of C.plan) { const f = Math.min(u, b.fold); C.folds[b.i] = f; u -= f; }
    return C;
  }
  const keyOf = d => d && d.strength != null ? d.strength + '/' + d.length : blocksOf(d).map(b => b.k).join();
  /* the finished crash: curves t, x, v, F (every 0.25 ms and at each corner, so F against t is a true slab of area J = mass × change of velocity) */
  const crashRun = (design, mph) => kept('crash', keyOf(design) + '@' + mph, () => {
    const C = crashStart(design, mph), t = [0], x = [0], v = [C.v], F = [0], held = [];
    for (let i = 0; i < 9000 && !C.stop; i++) {
      const q = crashPiece(C), a = q.F / CAR.m, gap = q.to - C.x, need = C.v * C.v <= 2 * a * gap ? C.v / a : 2 * gap / (C.v + Math.sqrt(C.v * C.v - 2 * a * gap));
      if (F[F.length - 1] !== q.F) { t.push(C.t); x.push(C.x); v.push(C.v); F.push(q.F); }
      const h = Math.min(0.00025, need); crashStep(C, need - h < 1e-9 ? need : h);
      t.push(C.t); x.push(C.x); v.push(C.v); F.push(q.F); held.push([C.g || q.F / CAR.m / G, h]);
    }
    if (C.v0 > 0) { t.push(C.t); x.push(C.x); v.push(0); F.push(0); }
    held.sort((a, b) => b[0] - a[0]); let sum = 0, clip = 0;     // the highest level the dial holds for 3 ms in all
    for (const q of held) { sum += q[1]; clip = q[0]; if (sum >= 0.003 - 1e-9) break; } if (sum < 0.003 - 1e-9) clip = 0;
    return { t, x, v, F, fold: C.folds.slice(), peak: C.peak, clip, used: C.used, left: C.left, total: C.total, tStop: C.tStop || 0, bottomed: C.bottomed, J: C.J };
  });
  function fastestSafe(d, dial) {                                // mph: the fastest wall speed that ends before the front is used up (and, if given, with the dial at or below `dial`)
    const top = (dial || Infinity) * G * CAR.m; let s = 0;
    for (const b of orderOf(blocksOf(d))) { if (b.F > top) break; s += b.F * b.fold; }
    return Math.sqrt(2 * s / CAR.m) / MPH;
  }
  const gentlest = (len, mph) => CAR.m * Math.pow(mph * MPH, 2) / (2 * CAR.share * len) / 1000;      // kN: the front that uses all its folding, and no more

  /* ============================================================
     BUILD, TRIAL, PROMISE
     ============================================================ */
  const JOB = { door: 1.2, purse: 700, needle: 40, bv: 35, P: 'foam,alu,alu,alu,alu,alu', Q: 'tube,tube,tube', R: 'foam,tube,tube,tube' };   // suggested opening job and designs
  const or = (v, d) => v == null ? d : v;
  function limits(p, design, mph) {                             // the lines a design may not cross
    const s = or(mph, or(p.bv, JOB.bv)), c = crashRun(design, s), len = lengthOf(design), cost = bill(design), leg = legform(design), door = or(p.door, JOB.door), purse = or(p.purse, JOB.purse), needle = or(p.needle, JOB.needle);
    return [
      { what: 'length', unit: 'm', limit: door, value: len, ok: len <= door + 1e-9 }, { what: 'cost', unit: '$', limit: purse, value: cost, ok: cost <= purse },
      { what: 'dial', unit: 'g', limit: needle, value: c.peak, ok: c.peak <= needle }, { what: 'leg', unit: 'kN', limit: CAR.leg / 1000, value: leg.F / 1000, ok: leg.ok }
    ];
  }
  const passes = (p, design, mph) => limits(p, design, mph).every(q => q.ok);
  const designs = p => ({ P: or(p.dP, JOB.P), Q: or(p.dQ, JOB.Q), R: or(p.dR, JOB.R) });
  /* marks from 0 to 10: gentle 10 g → 10, 60 g → 0; short 0.2 m → 10, 1.4 m → 0; cheap $0 → 10, $800 → 0; light 0 kg → 10, 50 kg → 0 */
  const mark = (v, best, worst) => lim(10 * (worst - v) / (worst - best), 0, 10);
  function marks(p) {                                            // the balance beam: weights × marks; a design over a limit cannot win
    const D = designs(p), w = { gentle: or(p.wG, 1), short: or(p.wS, 1), cheap: or(p.wC, 1), light: or(p.wL, 1) }, s = or(p.tv, 35);
    const rows = ['P', 'Q', 'R'].map(k => {
      const c = crashRun(D[k], s), m = { gentle: mark(c.peak, 10, 60), short: mark(lengthOf(D[k]), 0.2, 1.4), cheap: mark(bill(D[k]), 0, 800), light: mark(mass(D[k]), 0, 50) }, L = limits(p, D[k], s);
      return { k, marks: m, total: w.gentle * m.gentle + w.short * m.short + w.cheap * m.cheap + w.light * m.light, limits: L, ok: L.every(q => q.ok), run: c };
    });
    const in_ = rows.filter(r => r.ok).sort((a, b) => b.total - a.total);
    return { rows, winner: !in_.length ? null : in_.length > 1 && in_[0].total - in_[1].total < 0.05 ? 'tie' : in_[0].k };
  }
  const trialNext = p => or(p.tv, 35) + 5;                        // the prediction of the trial asks about a run 5 mph faster
  function trialCount(p, mph) { const D = designs(p), n = or(p.needle, JOB.needle); return ['P', 'Q', 'R'].filter(k => crashRun(D[k], mph).peak <= n).length; }   // dummies that pass: the dial only
  function mapOf(list, mph) {                                    // the floor map; edge = no other design on it is at least as short and as gentle, and better in one of the two
    const A = list.map(d => { const c = crashRun(d, or(mph, 35)); return { design: d, len: lengthOf(d), g: c.peak, cost: bill(d), mass: mass(d), used: c.used, left: c.left, bottomed: c.bottomed, leg: legform(d).ok, fastest: fastestSafe(d) }; });
    A.forEach(a => { a.edge = !A.some(b => b.len <= a.len + 1e-9 && b.g <= a.g + 1e-9 && (b.len < a.len - 1e-9 || b.g < a.g - 1e-9)); });
    return A;
  }
  /* what each customer cannot do without (invented): the longest front, the highest dial, the lowest speed worth promising; in the city also a front soft enough for a leg */
  const BUYER = { city: { len: 0.9, dial: 40, mph: 30, leg: true }, long: { len: 1.4, dial: 25, mph: 35 }, rescue: { len: 1.4, dial: 40, mph: 40 } };
  function givenUp(p, k) {                                       // which prices design k really pays: over 5 % worse than the best of the three at 35 mph
    const D = designs(p), val = { length: lengthOf, gentle: d => crashRun(d, 35).peak, cost: bill }, out = [];
    for (const q of ['length', 'gentle', 'cost']) { const all = ['P', 'Q', 'R'].map(j => val[q](D[j])); if (val[q](D[k]) > 1.05 * Math.min(...all)) out.push(q); }
    return out;
  }
  function promiseEnd(p) {
    const d = designs(p)[p.pick], b = BUYER[p.who], c = crashRun(d, p.say), e = p.evid > 0 ? crashRun(d, p.evid) : null, gave = givenUp(p, p.pick);
    const checks = [
      { what: 'held', ok: !c.bottomed && c.peak <= b.dial, value: c.peak, limit: b.dial },                  // the customer's own crash, at the promised speed
      { what: 'evidence', ok: !!e && p.evid >= p.say && !e.bottomed, value: p.evid, limit: p.say },          // a run at least that fast, with folding left
      { what: 'price', ok: gave.length ? gave.indexOf(p.gave) >= 0 : p.gave === 'none', value: p.gave, limit: gave },   // what was given up, truly
      { what: 'length', ok: lengthOf(d) <= b.len + 1e-9, value: lengthOf(d), limit: b.len }, { what: 'leg', ok: !b.leg || legform(d).ok, value: legform(d).F / 1000, limit: b.leg ? CAR.leg / 1000 : null }, { what: 'speed', ok: p.say >= b.mph, value: p.say, limit: b.mph }
    ];
    return { design: d, run: c, proof: e, checks, signed: checks.every(q => q.ok), fastest: fastestSafe(d) };
  }

  /* ============================================================
     ANSWER — the right option of each prediction, worked out from the settings. ANSWER(p, 'throw') gives one id; with no name and no
     p.setup it gives all seven. WAIT(p, name) says why a question makes no sense yet (null = it does)
     ============================================================ */
  const base = p => p.evid > 0 ? p.evid : 35;                    // the run a promise is compared with
  const ANS = {
    throw: () => 'same', couple: () => 'same', ram: () => 'same',  // zero | less | same | more · none | less | same | more · bigger | smaller | same | moving
    crumple(p) {                                                // A | B | same (peaks within 2 %)
      const a = crashRun({ strength: p.sA, length: p.lA }, p.cv).peak, b = crashRun({ strength: p.sB, length: p.lB }, p.cv).peak;
      return Math.abs(a - b) <= 0.02 * Math.min(a, b) ? 'same' : a < b ? 'A' : 'B';
    },
    build: p => orderOf(blocksOf(buildOf(p))).length ? 'weakest' : 'none',       // outer | inner | weakest | all
    trial: p => ['none', 'one', 'two', 'all'][trialCount(p, trialNext(p))],
    promise(p) {                                                // the peak at the promised speed against the run before: same = within 5 %, many = at least double
      const d = designs(p)[p.pick], a = crashRun(d, base(p)).peak, b = crashRun(d, p.say).peak, r = b / a;
      return r < 0.95 ? 'less' : r <= 1.05 ? 'same' : r < 2 ? 'little' : 'many';
    }
  };
  function ANSWER(p, which) {
    const w = which || p.setup;
    if (w) return ANS[w](p);
    const all = {}; for (const k of Object.keys(ANS)) all[k] = ANS[k](p);
    return all;
  }
  function WAIT(p, which) {
    const w = which || p.setup;
    if (w === 'throw') return p.tF > 0 ? null : 'push';         // no push: both forces are nought
    if (w === 'couple') return p.cF > 0 ? null : 'throttle';
    if (w === 'ram') return p.vL + p.vR > 0 ? null : 'meet';
    if (w === 'build') {
      const B = blocksOf(buildOf(p)), O = orderOf(B); if (!O.length) return 'nofold';
      const low = O.filter(b => b.F === O[0].F); if (low.length > 1 && low.length === B.length) return 'equal';
      return low.some(b => b.i === 0) ? 'outer' : low.some(b => b.i === B.length - 1) ? 'inner' : null;      // the weakest is also the outer (or the inner) one: two options would be true
    }
    if (w === 'promise') return base(p) === p.say ? 'speed' : null;
    return null;
  }

  /* ============================================================
     THE RUN
     ============================================================ */
  const kit = () => window.KITMS, A3 = () => window.A3_8A;
  const P0 = { setup: 'throw', tF: 1000, tm: 5, tn: 10, tc: 100, tair: false, taim: 0,
    cF: 120, cw: 1, oil: false, lasso: 'wagons',
    mL: 10, mR: 1, vL: 10, vR: 10, part: 0,
    sA: 800, lA: 0.8, sB: 100, lB: 0.8, cv: 35, scrub: 100,
    b1: 'alu', b2: 'tube', b3: 'foam', b4: 'alu', b5: 'none', b6: 'none', door: 1.2, purse: 700, needle: 40, bv: 35, park: 'none',
    dP: JOB.P, dQ: JOB.Q, dR: JOB.R, tv: 40, wG: 1, wS: 1, wC: 1, wL: 1,
    pick: 'P', who: 'long', say: 40, evid: 35, gave: 'length' };
  const preset = o => Object.assign({}, P0, { pre: 1 }, o);
  const HOME = { throw: [-1.57, 0.10], couple: [-1.70, 0.07], ram: [-1.57, 0.12], crumple: [-1.50, 0.13], build: [-1.42, 0.22], trial: [-1.52, 0.10], promise: [-1.75, 0.34] };
  const soft = t => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k); }, since = S => S.overAt == null ? 0 : S.ta - S.overAt;
  const DSG = ['P', 'Q', 'R'], front = (p, k) => ({ strength: p['s' + k], length: p['l' + k] });
  const GAPM = 1.6;                                              // m from the nose to the wall when the picture starts
  function setup(S) {
    const p = S.p; if (!S.cam || S.camFor !== p.setup) { const H = HOME[p.setup]; S.cam = Camera({ theta: H[0], phi: H[1], dist: 1, target: [0, 0, 0], fov: 0.62 }); S.camFor = p.setup; S.cam.minDist = 2; S.cam.maxDist = 140; }
    S.ta = 0; S.over = false; S.overAt = null; S.hist = []; S.gh = []; S.vEnd = null;
    S.parked = p.setup === 'build' && p.park !== 'none' ? p.park : null; if (S.parked) p['d' + S.parked] = buildOf(p);      // the workshop's front takes that place in the trial
    if (p.setup === 'throw') { S.T = throwStart(p); S.T2 = p.tair ? throwStart(p) : null; S.hist = [[0, 0, 0]]; }
    if (p.setup === 'couple') { S.K = coupleStart(p); S.hist = [[0, 0]]; }
    if (p.setup === 'ram') { p.part = 0; S.pt = 0; S.M = ramStart(p); S.hist = [[0, 0]]; }
    if (p.setup === 'crumple') { p.scrub = 100; S.X = ['A', 'B'].map(k => crashStart(front(p, k), p.cv, GAPM)); }
    if (p.setup === 'build') { S.pT = 0; S.sq = 0; S.Pz = press(buildOf(p), 0); S.leg = 0; S.hist = [[0, 0]]; }
    if (p.setup === 'trial') S.X = DSG.map(k => crashStart(p['d' + k], p.tv, GAPM));
    if (p.setup === 'promise') S.X = [crashStart(p['d' + p.pick], p.say, GAPM)];
  }
  const crashEnd = X => Math.max(...X.map(c => c.tStop != null ? c.tStop : 0));
  function step(S, dt) {
    const p = S.p, H = S.hist, last = H[H.length - 1]; S.ta += dt; if (S.over && S.overAt == null) S.overAt = S.ta;
    if (p.setup === 'ram') S.pt += clamp(p.part / 100 - S.pt, -dt, dt); if (S.over) return;
    if (p.setup === 'throw') {                                    // the first push 20 times slower than life, the later ones 5 times
      const T = S.T, n = T.balls.length, near = !T.shot && T.left > 0 && p.tF > 0 && THROW.first + THROW.every * n - T.t < 0.012; throwStep(T, p, dt * (T.shot || near ? (n <= 1 ? 0.05 : 0.2) : 0.7)); if (T.v > 0) S.vEnd = T.v; if (S.T2) { const q = Object.assign({}, p, { tair: false }); let g = 0; while (S.T2.t < T.t - 1e-9 && g++ < 50) throwStep(S.T2, q, T.t - S.T2.t); if (S.T2.v > 0) S.vEnd2 = S.T2.v; } while (S.gh.length <= Math.floor(T.t / 0.5 + 1e-6)) S.gh.push(T.x); if (T.t - last[0] >= 0.02) H.push([T.t, T.v, T.F]); S.over = T.end || T.t > 9 || (!T.left && !T.shot && Math.abs(T.v) < 0.01 && T.balls.length > 0 && T.t > T.balls[T.balls.length - 1].t0 + 1.1) || (p.tF === 0 && S.ta > 5);
    } else if (p.setup === 'couple') { const K = S.K; coupleStep(K, p, dt); if (K.t - last[0] >= 0.05) H.push([K.t, K.v]); while (S.gh.length <= Math.floor(K.t + 1e-6)) S.gh.push(K.x); S.over = K.t >= 12; }
    else if (p.setup === 'ram') { const M = S.M; if (M.meet == null) { S.over = S.ta > 4; return; } const e = ramEnd(p), near = M.t >= M.meet - 1e-6 && !M.done, T = Math.max(0.004, (e.t[e.t.length - 1] || 0.1)); ramStep(M, p, near || M.done ? dt * (near ? T / 9 : 0.02) : Math.min(dt * 0.045, Math.max(1e-7, M.meet - M.t))); H.push([M.t - 0.1, M.F]); if (H.length > 900) for (let i = H.length - 2; i > 0; i -= 2) H.splice(i, 1); S.over = M.done && M.t > M.tEnd + (M.ball ? 0.03 : 0.012); }
    else if (p.setup === 'build') { const d = buildOf(p), all = foldOf(d); if (S.ta < 0.6) return; if (S.leg < 1) { S.leg = Math.min(1, S.leg + dt * 0.9); return; } S.pT += dt; if (S.pT < 1.1) return; S.sq = Math.min(all, S.sq + dt * Math.max(0.06, all / 10)); S.Pz = press(d, S.sq); H.push([S.sq, S.Pz.F]); if (S.sq >= all && S.pT > 1.4) S.over = true; }      // first the leg on the whole front, then the press
    else { const X = S.X, t = X[0].t, slow = X.some(c => c.x > -0.02 && !c.stop); X.forEach(c => crashStep(c, dt * (slow ? 0.0105 : 0.05))); S.over = X.every(c => c.stop) && X[0].t > crashEnd(X) + 0.004; void t; if (p.setup === 'crumple') p.scrub = 100; }
  }
  /* the crash as it stood at a chosen moment: the student slides back and forth through it once it is over */
  function crashNow(S, i, d, mph) { const p = S.p; if (p.setup !== 'crumple' || !S.over || p.scrub >= 100) return S.X[i]; const t0 = -GAPM / (mph * MPH), t = lerp(t0 * 0.3, crashEnd(S.X), p.scrub / 100), C = crashStart(d, mph, GAPM); return crashStep(C, t - t0); }

  /* ---------------- words ---------------- */
  const f0 = v => (Math.abs(v) < 0.5 ? 0 : v).toFixed(0).replace('-', '−'), f1 = v => (Math.abs(v) < 0.05 ? 0 : v).toFixed(1).replace('-', '−'), f2 = v => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2).replace('-', '−'), num = v => f1(v).replace(/\.0$/, ''), num2 = v => f2(v).replace(/\.?0+$/, ''), big = v => Math.round(v).toLocaleString('en').replace('-', '−');
  const kN = F => (F / 1000 >= 9.95 || F === 0 ? f0(F / 1000).replace(/(\d)(\d{3})$/, '$1,$2') : f1(F / 1000)) + ' kN', ms = t => f0(t * 1000);
  const NAME = { foam: 'foam', paper: 'paper honeycomb', alu: 'aluminium honeycomb', tube: 'steel tube', solid: 'solid steel', none: 'empty' }, WHO = { city: 'city shuttle', long: 'long-road shuttle', rescue: 'rescue truck' }, GAVE = { length: 'it is longer', gentle: 'it stops harder', cost: 'it costs more', none: 'nothing at all' };
  const GO = '#4FE39A', AC = '#FFA53A', RED = '#FF4A3C', CA = '#FFB07A', CB = '#7CC7FF', CC = '#B8F08A', GOLD = '#FFD36B', PINK = '#FF9A90', DC = { P: '#7CC7FF', Q: '#FFB07A', R: '#B8F08A' }, cap = t => t[0].toUpperCase() + t.slice(1);
  const loadKg = p => p.mR < 0.01 ? 'a tennis ball' : num(p.mR) + ' t';

  /* ============================================================
     DRAWING
     ============================================================ */
  function onPlane(S, e, o, u, v, a, b) {                          // the point (a, b) of the plane o + a·u + b·v under the finger
    const G3 = window.GL3, P = (a, b) => G3.at(S, [0, 1, 2].map(i => o[i] + a * u[i] + b * v[i]));
    for (let k = 0; k < 8; k++) { const d = 0.01 * (S.cam.dist || 1), q = P(a, b), qa = P(a + d, b), qb = P(a, b + d), ax = (qa.x - q.x) / d, ay = (qa.y - q.y) / d, bx = (qb.x - q.x) / d, by = (qb.y - q.y) / d, D = ax * by - ay * bx; if (Math.abs(D) < 1e-9) break; const ex = e.x - q.x, ey = e.y - q.y; a += (ex * by - ey * bx) / D; b += (ey * ax - ex * ay) / D; }
    return [a, b];
  }
  const phone = g => g.w < 640, BG = '#0E141E', at3 = (o, x, y, z) => o.position.set(x, y, z);
  /* a force pair: two arrows of one length pointing apart, and the thread between their tails */
  const pairOf = (K, r) => { const a = K.arrow(RED, r), b = K.arrow(RED, r), t = K.cyl(r * 0.35, 1, 'glow', { m: { color: '#FFFFFF' }, cast: false, bevel: 0 }); return { set: (pa, da, pb, db) => { const on = da[0] || da[1] || da[2]; a.set(pa, [pa[0] + da[0], pa[1] + da[1], pa[2] + da[2]]); b.set(pb, [pb[0] + db[0], pb[1] + db[1], pb[2] + db[2]]); const d = new K.T.Vector3(pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]), l = d.length(); t.visible = !!on && l > 0.01; if (t.visible) { t.position.set(pa[0], pa[1], pa[2]); t.quaternion.setFromUnitVectors(new K.T.Vector3(0, 0, 1), d.normalize()); t.scale.z = l; } }, dim: (o, k) => {}, a, b, t }; };

  /* ---------------- 1 · what does a rocket push against? ---------------- metres; the cart and balls drawn 2.4 times too big */
  const X0 = -11.5, TB = 2.4, FL = 1 / 330;
  function drawThrow(S, g) {
    const p = S.p, G3 = window.GL3, K0 = kit(), A = A3(), T = S.T, r = ballR(p.tm);
    S.nar3 = phone(g); const sc = G3.scene(S, ['throw', p.tm, phone(g)].join(), K => { const sm = phone(g);
      A.chamber(K, {}); K.box([27.5, 1.1, 0.10], 'steel', { at: [2.0, 0, 0.05], m: { color: '#59646E' } }); for (const s of [-1, 1]) K.box([27.5, 0.10, 0.16], 'chrome', { at: [2.0, s * 0.42, 0.14] }); K.box([0.5, 2.4, 2.0], 'foam', { at: [15.0 - 0.1, 0, 1.0], m: { color: '#D9544A' } });
      const net = K.group({ at: [-13.6, 0, 0] }); for (let i = -6; i <= 6; i++) K.rod([0, i * 0.35, 0], [0, i * 0.35, 5], 0.02, 'rubber', { in: net, m: { color: '#EDEDE6' } }); for (let i = 0; i <= 14; i++) K.rod([0, -2.1, i * 0.357], [0, 2.1, i * 0.357], 0.02, 'rubber', { in: net, m: { color: '#EDEDE6' } }); A.weld(K, net);
      const car = K.group(), pc = A.pitcher(K, r, { in: car }); car.scale.setScalar(TB); const balls = K.swarm(10, r * TB, 'gloss', { m: { color: '#E8622C' } }), gh = A.ghosts(K, 30, A.bake(K, pc, { min: 0.1 }), '#9FD0FF', { alpha: 0.3 }), pr = pairOf(K, 0.11), v = K.arrow(GO, 0.10), twin = A.ghosts(K, 1, A.bake(K, pc, { min: 0.05 }), '#7FD4FF', { alpha: 0.75 }), specks = K.swarm(700, 0.07, 'glow', { seg: 6, m: { color: '#DCEFFF', transparent: true, opacity: 0.6 }, cast: false, receive: false }), q = A.rng(3), P = Array.from({ length: 700 }, () => { const a = Math.PI * q(), d = 14.5 * Math.sqrt(q()); return [Math.cos(a) * d, Math.sin(a) * d - 1.5, 0.4 + 17 * q()]; }); P.forEach((c, i) => specks.at(i, c[0], c[1], c[2]));
      const wh = K.group({ at: [8.4, 9.6, 3.4] }); K.tube(Array.from({ length: 25 }, (_, i) => [Math.cos(i / 24 * 6.2832) * 0.8, 0, Math.sin(i / 24 * 6.2832) * 0.8]), 0.10, 'gloss', { in: wh, m: { color: '#2F8F5A' } }); for (let i = 0; i < 4; i++) K.rod([0, 0, 0], [Math.cos(i * 1.571) * 0.8, 0, Math.sin(i * 1.571) * 0.8], 0.06, 'gloss', { in: wh, m: { color: '#2F8F5A' } }); K.tube([[8.4, 9.8, 3.4], [8.4, 10.3, 3.4], [8.4, 10.5, 2.4], [8.4, 10.5, 0]], 0.24, 'steel');
      const m1 = A.bigMeter(K, sm ? ' ' : 'ON THE BALL', 32, { at: [-5.2, -4.2, 0] }), m2 = A.bigMeter(K, sm ? ' ' : 'ON THE CART', 32, { at: [-1.4, -4.2, 0] }), m3 = A.bigMeter(K, sm ? ' ' : 'CART’S SPEED', 32, { at: [3.6, -4.2, 0] });
      return s => { const T = s.T, c = s.p, X = X0 + T.x, d = throwDir(c), z = THROW.high * 1.0; at3(car, X, 0, 0.02); pc.rack(Math.max(0, T.left)); pc.aim(c.taim * Math.PI / 180); pc.spin(s.ta * (c.tF / 60)); let n = 0; T.balls.forEach((b, i) => { const now = T.shot && i === T.balls.length - 1, stroke = X - (T.x - b.x) , bx = Math.max(-13.4, X0 + b.x), zz = now ? 1.0 * TB - (THROW.high - b.z) : bx <= -13.4 ? r * TB + 0.3 * (i % 3) : Math.max(r * TB, b.z + 0.9 * clamp(b.z / THROW.high, 0, 1)); void stroke; const down = d.back < 0.02 && b.land; balls.at(n++, down ? X + 0.4 + (i % 5 - 2) * 0.95 : bx, down ? -2.5 - 0.95 * Math.floor(i / 5) : bx <= -13.4 ? (i % 5 - 2) * 0.6 : 0, down ? r * TB : zz); }); balls.done(n); specks.done(c.tair ? 700 : 0); let k = 0; s.gh.forEach(x => { if (k < 30 && x < T.x - 1.2) gh.put(k++, X0 + x, 0, 0.02, 0, TB * 0.99); }); gh.done(k); if (s.T2) twin.put(0, X0 + s.T2.x, 3.2, 0.02, 0, TB); twin.done(s.T2 ? 1 : 0);
        const b = T.shot ? T.balls[T.balls.length - 1] : null; if (b && c.tF > 0) { const l = c.tF * FL, bx = Math.max(-13.4, X0 + b.x), y = -0.9; pr.set([bx, y, 1.0 * TB], [-l * d.back, 0, -l * d.down], [X + 0.2, y, 1.0 * TB], [l * d.back, 0, l * d.down]); } else pr.set([0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]);
        v.set([X + 2.6, 0, 1.0], [X + 2.6 + T.v * 0.6, 0, 1.0]); wh.rotation.y = c.tair ? 2.2 : 0; const cx = s.fL == null ? 0 : (s.fL + s.fR) / 2, w = s.fL == null ? 28 : s.fR - s.fL, ks = clamp(w / 28, 0.45, 1), end = s.over && T.balls.length, F = T.shot || end ? c.tF : 0, lay = (m, u) => { m.scale.setScalar((s.nar3 ? 40 : 32) * ks); at3(m, cx + u * ks, -4.2 * (0.55 + 0.45 * ks), 0); }; lay(m1, s.nar3 ? -6 : -5.2); lay(m2, s.nar3 ? -1.2 : -1.4); lay(m3, 3.6); s.mAt = [m1, m2, m3].map(m => m.position.toArray()); const wd = t => s.nar3 ? '' : t; m1.show(big(F), 'N', PINK, wd(end ? 'last push, ' + throwWays(c).ball : F ? 'pushed ' + throwWays(c).ball : 'between pushes')); m2.show(big(F), 'N', PINK, wd(end ? 'last push, ' + throwWays(c).cart : F ? 'pushed ' + throwWays(c).cart : 'between pushes')); m3.show(f1(end ? s.vEnd || 0 : T.v), 'm/s', GO, wd(end ? 'the highest' : T.balls.length + ' of ' + c.tn + ' thrown')); };
    }, { radius: 17, focus: [0, 0, 3], env: 0.55, key: 2.0, light: [-0.35, -0.8, 0.9], refit: true, frame: [[-14.0, -4.2, 0], [14.6, 0, 8.4]], view: { theta: HOME.throw[0], phi: HOME.throw[1] } });
    if (sc) { /* the whole chamber first and last; in between the camera goes along with the cart */ const e = S.over ? 1 - soft((since(S) - 0.3) / 1.4) : soft((T.t - 0.12) / 0.26), x = X0 + T.x; S.fL = lerp(-14.0, clamp(x - 6.5, -14, 2), e); S.fR = lerp(phone(g) ? 16.5 : 15.2, clamp(x + 6.5, -1, 15.5), e); sc.o.frame = [[S.fL, -4.2, 0], [S.fR, 0, lerp(8.4, 4.6, e)]]; }
    G3.draw(g, S, sc, { bg: BG }); if (phone(g) && S.mAt) { /* on a phone the names of the meters are written on the picture: painted on the plates they are a blur */ const x = g.ctx; x.save(); x.font = '700 11.5px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'top'; x.lineJoin = 'round'; x.lineWidth = 3.5; x.strokeStyle = 'rgba(5,8,15,.85)'; S.mAt.forEach((m, i) => { const q = S.cam.project([m[0], m[1] - 0.6, 0]), t = ['on ball', 'on cart', 'speed'][i]; x.fillStyle = i < 2 ? PINK : '#7CF0B0'; x.strokeText(t, q.x, q.y + 3); x.fillText(t, q.x, q.y + 3); }); x.restore(); }
    const nar = phone(g), X = X0 + T.x, b = T.shot ? T.balls[T.balls.length - 1] : null, l = p.tF * FL, d = throwDir(p), LB = [];
    if (b && p.tF > 0) LB.push({ at: [Math.max(-13.4, X0 + b.x) - l * d.back * 0.8, -0.9, TB - l * d.down * 0.8], text: nar ? 'machine → ball ' + big(p.tF) + ' N' : 'push of the machine on the ball ' + big(p.tF) + ' N', colour: PINK, side: 't' }, { at: [X + 0.2 + l * d.back * 0.8, -0.9, TB + l * d.down * 0.8], text: nar ? 'ball → machine ' + big(p.tF) + ' N' : 'push of the ball on the cart ' + big(p.tF) + ' N', colour: PINK, side: 't' }); if (S.T2 && T.t > 0.6) LB.push({ at: [X0 + S.T2.x, 3.2, 3.6], text: nar ? 'in a vacuum' : 'the same cart in a vacuum: ' + f1(S.over ? S.vEnd2 || 0 : S.T2.v) + ' m/s', colour: '#9FDCFF', side: 't' }); if (!nar && T.t < 0.3) LB.push({ at: [-13.6, 0, 4], text: 'a net to catch the balls', side: 'r' }, { at: [6, 12, 20], text: 'NASA’s big vacuum chamber', sub: '30 m across, 37 m high', side: 't' }, { at: [8.4, 9.6, 4.4], text: p.tair ? 'air valve: open' : 'air valve: shut, the air is pumped out', side: 't', colour: '#BFE6FF' }); G3.labels(g, S, LB);
    if (T.t < 0.3 || S.over) { G3.handle(g, S, [X + 0.1, -1.0, TB], 'tF', { r: 15 }); G3.handle(g, S, [8.4, 9.6, 3.4], 'tair', { r: 16 }); }
    const n = T.balls.length, head = p.tF === 0 ? 'No push: ball and cart both stay' : T.t < 0.39 ? 'A loaded cart. ' + (p.tair ? 'The chamber is full of ordinary air' : 'All the air has been pumped out') : T.shot && n === 1 ? 'A force pair: the machine pushes the ball ' + throwWays(p).ball + ', the ball pushes the machine ' + throwWays(p).cart + ', equally hard' : S.over ? (d.back < 0.02 ? 'Thrown straight down: the floor’s rail takes the push, and the cart goes nowhere' : S.T2 ? f1(S.vEnd || T.v) + ' m/s in air, ' + f1(S.vEnd2 || S.T2.v) + ' in a vacuum: the air did not push the cart, it only held it back' : f1(S.vEnd || T.v) + ' m/s with no air at all: the cart had only its ' + (n > 1 ? n + ' balls' : 'one ball') + ' to push against') : n + (n > 1 ? ' balls' : ' ball') + ' thrown: ' + f1(T.v) + ' m/s';
    K0.header(g, head, (T.shot && n === 1 ? 'this push: 20 times slower than life' : 'later pushes 5 times slower than life') + ' · cart and balls drawn 2.4 times too big · ghosts every half second');
  }

  /* ---------------- 2 · how does a train start? ---------------- metres; we ride along with it */
  const wagX = i => -10.95 - (i - 1) * 8.55, KN = 1 / 24, RL = -8.3;          // the front of wagon i; metres of arrow for one kN
  function drawCouple(S, g) {
    const p = S.p, G3 = window.GL3, K0 = kit(), A = A3(), Q = S.K, end = wagX(p.cw) - 8.2;
    const sc = G3.scene(S, 'couple' + p.cw, K => {
      const T = K.T; A.dome(K, { r: 700, low: '#2B3756', high: '#070B16', glow: '#000000', stars: 1 }); const w = K.group(); K.box([190, 110, 0.3], 'stone', { in: w, at: [-15, -28, -0.35], bevel: 0, m: { color: '#6E6A66' } }); const sl = K.swarm(440, new T.BoxGeometry(0.24, 2.6, 0.14), 'matt', { in: w, m: { color: '#5C4433' } }); for (let i = 0; i < 440; i++) sl.at(i, -80 + (i % 220) * 0.6, i < 220 ? 0 : -7.2, -0.16); sl.done(); for (const y of [-0.75, 0.75, -7.95, -6.45]) K.box([140, 0.07, 0.15], 'steel', { in: w, at: [-15, y, -0.08], bevel: 0.01 });
      for (let i = -6; i < 6; i++) { const b = K.group({ in: w, at: [i * 12, 9, 0] }); K.box([11.8, 0.6, 14], 'plaster', { in: b, at: [0, 0, 7], bevel: 0, m: { color: '#7A5A48' } }); K.box([4.6, 0.1, 5.2], 'gloss', { in: b, at: [0, -0.32, 2.6], bevel: 0, m: { color: '#1F2A38' } }); K.box([3.8, 0.08, 1.1], 'glow', { in: b, at: [0, -0.38, 4.3], bevel: 0, cast: false, m: { color: '#FFD08A' } }); for (const x of [-3.4, 0, 3.4]) K.box([1.9, 0.1, 2.0], 'glow', { in: b, at: [x, -0.32, 9.2], bevel: 0, cast: false, m: { color: (i + x + 40) % 3 < 1.2 ? '#C98F4E' : '#1B2536' } }); K.box([12, 0.5, 0.35], 'plaster', { in: b, at: [0, -0.2, 7.3], bevel: 0, m: { color: '#8F6C57' } }); K.box([0.4, 0.4, 14], 'plaster', { in: b, at: [5.9, -0.35, 7], m: { color: '#8F6C57' } }); K.rod([4.2, -4, 0], [4.2, -4, 5.4], 0.07, 'steel', { in: b }); K.rod([4.2, -4, 5.4], [4.2, -5.6, 5.7], 0.05, 'steel', { in: b }); K.box([0.3, 0.7, 0.12], 'glow', { in: b, at: [4.2, -5.6, 5.62], cast: false, m: { color: '#FFF0CE' } }); } A.weld(K, w);
      K.lamp('#FFE0B0', 60, { at: [-3, -5, 6], range: 26 }); K.lamp('#FFE0B0', 60, { at: [wagX(1) - 4, -5, 6], range: 26 });
      const lo = A.loco(K, {}), ws = Array.from({ length: p.cw }, (_, i) => A.wagon(K, { at: [wagX(i + 1), 0, 0], colour: ['#8A3F2E', '#4E6B45', '#7A6A3A', '#5A5672'][i] })); const dl = ws.map((_, i) => { const x = i ? wagX(i) - 8.2 : -10.6, q = K.group({ at: [x - 0.17, -1.25, 1.05] }); K.box([0.9, 0.22, 0.22], 'castIron', { in: q, at: [0, 1.1, 0] }); return x - 0.17; });
      const Pn = 0.13, pr = dl.map(() => [K.arrow('#FF4A3C', Pn), K.arrow('#FF4A3C', Pn)]), pg = dl.map(() => [K.arrow('#8A5A58', Pn * 0.8), K.arrow('#8A5A58', Pn * 0.8)]), rail = K.arrow('#FF4A3C', Pn), rg = K.arrow('#8A5A58', Pn * 0.8), back = K.arrow('#8A5A58', Pn * 0.8), v = K.arrow(GO, 0.11), th = dl.map(x => K.box([1, 0.05, 0.05], 'glow', { at: [x, -1.75, 1.5], bevel: 0, cast: false, m: { color: '#FFFFFF' } })); const loop = [0.055, 0.17].map((r, i) => K.mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: '#FFE27A', toneMapped: false, transparent: i > 0, opacity: i ? 0.25 : 1, depthWrite: !i }), { cast: false })); let lk = '';
      const mt = dl.map((x, i) => A.bigMeter(K, 'COUPLING ' + (i + 1), 24, { at: [x, -4.3, -0.2] }));
      return s => { const c = s.p, q = s.K; w.position.x = -(q.x % 12); const turn = (g2, x) => g2.wheels.forEach(o => { o.rotation.y = x / g2.wheels.r; }); s.spin = (s.spin || 0) + q.rim * 0.016; turn(lo, q.x + s.spin); ws.forEach(o => turn(o, q.x));
        const lit = lassoOf(c), has = (on, by) => lit.list.some(r => r.on === on && r.by === by), nm = i => i ? 'wagon ' + i : 'locomotive', y = -1.75; dl.forEach((x, i) => { const F = q.pull[i] / 1000 * KN, a = has(nm(i + 1), nm(i)), b = has(nm(i), nm(i + 1)), kn = q.t > 5; /* each arrow lies on the body it acts on; the thread joins the two tails */ [pr, pg].forEach((L, k) => { const on1 = k ? !a : a, on2 = (k ? !b : b) && kn; L[i][0].set([x - 0.7 - F, y, 1.5], on1 ? [x - 0.7, y, 1.5] : [x - 0.7 - F, y, 1.5]); L[i][1].set([x + 0.7 + F, y, 1.5], on2 ? [x + 0.7, y, 1.5] : [x + 0.7 + F, y, 1.5]); }); th[i].visible = kn && F > 0.02; th[i].scale.x = 2 * F + 1.4; mt[i].show(f0(q.pull[i] / 1000), 'kN', PINK, kn ? 'on each side' : 'pulls the wagon'); mt[i].visible = !s.strip || (s.strip === 2 && !i); });
        const F = q.F / 1000 * KN, rl = has('locomotive', 'rails'); rail.set([RL, y, 0.45], rl ? [RL + F, y, 0.45] : [RL, y, 0.45]); rg.set([RL, y, 0.45], rl ? [RL, y, 0.45] : [RL + F, y, 0.45]); back.set([RL + F, -2.75, -0.05], [RL, -2.75, -0.05]); v.set([0.6, 0, 2.3], [0.6 + q.v * 0.5, 0, 2.3]);
        const key = c.lasso + c.cw; if (key !== lk) { lk = key; const xa = c.lasso === 'wagons' ? -10.78 : 0.45, xb = c.lasso === 'loco' ? -10.74 : wagX(c.cw) - 8.45, z0 = -0.05, z1 = 4.15, rr = 0.8, pts = [], add = (cx, cz, a0) => { for (let i = 0; i <= 8; i++) { const a = a0 + i / 8 * Math.PI / 2; pts.push(new T.Vector3(cx + Math.cos(a) * rr, -1.62, cz + Math.sin(a) * rr)); } }; add(xa - rr, z1 - rr, 0); add(xb + rr, z1 - rr, Math.PI / 2); add(xb + rr, z0 + rr, Math.PI); add(xa - rr, z0 + rr, Math.PI * 1.5); const cv = new T.CatmullRomCurve3(pts, true, 'catmullrom', 0.1); loop.forEach((m, i) => { m.geometry.dispose(); m.geometry = new T.TubeGeometry(cv, 200, i ? 0.17 : 0.055, 8, true); }); } };
    }, { radius: 17, focus: [end / 2, 0, 1], env: 0.6, key: 2.1, keyColour: '#BFD0FF', light: [-0.3, -0.9, 0.9], refit: true, frame: [[end - 0.6, -3.3, -0.2], [3.2, 0, 4.6]], view: { theta: HOME.couple[0], phi: HOME.couple[1] } });
    const nar = phone(g), two = !!sc && p.cw > 1, c = S.cam, x = g.ctx, top = K0.HDR || 58, gap = 4, H = g.h - top - 28, h1 = Math.round(H * (nar ? 0.27 : 0.34)), R1 = { x: 0, y: top, w: g.w, h: h1 }, R2 = { x: 0, y: top + h1 + gap, w: g.w, h: H - h1 - gap };
    /* a long train: the whole of it above, its first coupling close up below; both strips are one scene */
    const strip = (r, xa, xb, zc) => { c.fov = 2 * Math.atan(0.44 * Math.min(r.w, r.h) / g.w); c.setViewport(r.w, r.h); const d = Math.max((xb - xa) / r.w, 5.6 / r.h) * c._k; c.target = [(xa + xb) / 2, -1.5, zc]; c.dist = d * (S.zf || 1); S.dSet = c.dist; c.home = { theta: HOME.couple[0], phi: HOME.couple[1], dist: d }; G3.draw(g, S, sc, { rect: r, cam: c, bg: BG }); };
    if (two) { if (S.camT !== c || !S.cTwo) { S.camT = c; S.cTwo = 1; S.zf = 1; S.dSet = 0; c.theta = HOME.couple[0]; c.phi = HOME.couple[1]; c.minDist = 1; } if (S.dSet && Math.abs(c.dist / S.dSet - 1) > 1e-6) S.zf = clamp((S.zf || 1) * c.dist / S.dSet, 0.4, 6); x.save(); x.fillStyle = '#0E141E'; x.fillRect(0, 0, g.w, g.h); x.restore(); S.strip = 1; strip(R1, end - 1.2, 3.8, 2.2); } else { S.strip = 0; if (S.cTwo) { S.cTwo = 0; c.fov = 1; c._fit = ''; } if (sc) sc.o.frame = nar ? [[-19.5, -3.3, -0.2], [1.6, 0, 4.6]] : [[end + 0.4, -2.2, 0.7], [2.0, -1.2, 5.6]]; G3.draw(g, S, sc, { bg: BG }); }
    const LS = lassoOf(p), y = -1.75, LB = [], x1 = -10.77, T1 = Q.pull[0] / 1000, l = T1 * KN;
    const kn = Q.t > 5; if (l > 0.02) LB.push({ at: [x1 - 0.7 - l, y, 1.5], text: (nar ? 'loco → wagon ' : 'pull of the locomotive on wagon 1: ') + kN(Q.pull[0]), colour: PINK, side: 't' }, { at: [x1 + 0.7 + l * (kn ? 1 : 0.5), y, 1.5], text: (nar ? 'wagon → loco ' : 'pull of wagon 1 on the locomotive: ') + (kn ? kN(Q.pull[0]) : '?'), colour: PINK, side: 't', r: two ? 12 : 40 }); if (p.cF && !(nar && two)) LB.push({ at: [RL + Q.F / 1000 * KN * (nar ? 0 : two ? 1 : 0.5), -2.75, -0.05], text: (nar ? 'loco → rails ' : 'the locomotive pushes the rails: ') + kN(Q.F), colour: '#C99A96', side: 'b' }); if (p.cF) LB.push({ at: [RL + Q.F / 1000 * KN, y, 0.45], text: (nar ? 'rails → loco ' : 'the rails push the locomotive: ') + kN(Q.F), colour: PINK, side: two ? (nar ? 'b' : 'r') : 't' });
    const shut = cam => { if (!p.cF) return []; const F = Q.F / 1000 * KN, a = spot(cam, [RL, y, 0.45]), b = spot(cam, [RL + F, y, 0.45]), e = spot(cam, [RL, -2.75, -0.05]), h = spot(cam, [RL + Math.max(0.5, F) + 0.35, y, 0.45]); return [{ x: a.x, y: a.y - 6, w: b.x - a.x, h: 12 }, { x: e.x, y: e.y - 6, w: b.x - a.x, h: 12 }, { x: h.x - 16, y: h.y - 16, w: 32, h: 32 }]; };
    const mbox = cam => { const P = [[-1.35, -0.3], [1.35, -0.3], [-1.35, 1.7], [1.35, 1.7]].map(q => spot(cam, [x1 + q[0], -4.3, q[1]])), a = Math.min(...P.map(q => q.x)), b = Math.max(...P.map(q => q.x)), u = Math.min(...P.map(q => q.y)), v = Math.max(...P.map(q => q.y)); return { x: a, y: u, w: b - a, h: v - u }; };
    const inn = LS.list.map(q => f0(Math.abs(q.F) / 1000)), lx = p.lasso === 'loco' ? -5 : p.lasso === 'wagons' ? (x1 + end) / 2 : end / 2; LB.push({ at: [lx, -1.62, 4.15], text: !kn && p.lasso !== 'wagons' ? 'which forces act on what is inside?' : (nar ? '' : 'inside the line: ') + (inn.length > 1 ? inn.join(' − ') + ' = ' : '') + kN(LS.net) + ' on ' + num(LS.mass / 1000) + ' t', colour: '#FFE27A', side: 't' });
    if (two) { const said = LB.pop().text; if (nar && T1 > 0 && g.labels !== false) Q.pull.forEach((F, i) => { const q = spot(c, [(i ? wagX(i) - 8.2 : -10.6) - 0.17, y, 0.4]); bare(g, f0(F / 1000), q.x, q.y + 3, PINK, 'center', 11.5); }); const tag = (r, t, col) => { x.save(); x.fillStyle = 'rgba(9,13,23,.88)'; x.font = '700 ' + (nar ? 11 : 13) + 'px "IBM Plex Sans",sans-serif'; x.fillRect(0, r.y, x.measureText(t).width + 20, 23); x.fillStyle = col; x.textBaseline = 'middle'; x.fillText(t, 10, r.y + 12); x.restore(); }; if (!nar) G3.labels(g, S, Q.pull.map((F, i) => ({ at: [(i ? wagX(i) - 8.2 : -10.6) - 0.17, y, 1.5], text: nar ? f0(F / 1000) : kN(F), colour: PINK, side: 'b' })).filter(() => T1 > 0), { cam: c, rect: R1 }); tag(R1, said, '#FFE27A'); G3.handle(g, S, [lx + 3, -1.62, 4.15], 'lasso', { r: 13, cam: c }); S.strip = 2; strip(R2, nar ? -16.2 : -19.5, nar ? 0.4 : 3.4, nar ? 0.9 : 1.2); G3.labels(g, S, LB, { cam: c, rect: { x: 0, y: R2.y - 58, w: g.w, h: R2.h + 58 }, avoid: shut(c).concat([mbox(c), { x: 0, y: R2.y, w: nar ? 140 : 190, h: 25 }]) }); if (nar && p.cF && g.labels !== false) { const q = spot(c, [RL, -2.75, -0.05]); bare(g, 'loco → rails ' + kN(Q.F), q.x + 38, q.y + 22, '#D9A5A0', 'right', 10.5); } x.save(); x.fillStyle = '#0E141E'; x.fillRect(0, R2.y - gap - 1, g.w, gap + 2); x.restore(); tag(R2, 'close up of coupling 1' , '#C9D3DC'); }
    else { const said = nar ? LB.pop().text : ''; G3.labels(g, S, LB, { avoid: [mbox(S.cam)].concat(shut(S.cam)) }); if (nar) { x.save(); x.font = '700 12px "IBM Plex Sans",sans-serif'; const w = x.measureText(said).width + 20; x.fillStyle = 'rgba(9,13,23,.88)'; x.fillRect(0, top + 4, w, 24); x.fillStyle = '#FFE27A'; x.textBaseline = 'middle'; x.fillText(said, 10, top + 16); x.restore(); } G3.handle(g, S, [lx + 3, -1.62, 4.15], 'lasso', { r: 15 }); } G3.handle(g, S, [RL + Math.max(0.5, Q.F / 1000 * KN) + 0.35, y, 0.45], 'cF', { cam: c });
    const f = trainForces(p), head = p.cF === 0 ? 'Throttle shut: every push and pull is zero' : f.slip ? 'The wheels slip: these rails can push with only ' + kN(f.grip) : !kn ? 'The train gains speed. Which forces act on what is inside the line?' : p.lasso === 'all' ? 'The whole train: the coupling pulls are inside the line, and move nothing' : p.lasso === 'loco' ? 'The locomotive: ' + kN(f.F) + ' forward, ' + kN(f.pull[0]) + ' back' : (p.cw > 1 ? 'The wagons: ' : 'The wagon: ') + kN(f.pull[0]) + ' forward, and nothing pulls ' + (p.cw > 1 ? 'them' : 'it') + ' back';
    K0.header(g, head + (p.cF && kn ? (p.lasso === 'wagons' && p.cw > 1 ? '. They gain ' : '. It gains ') + num2(f.a) + ' m/s each second' : ''), 'bright red: forces from outside the line on what is inside it · dull red: all the others · now ' + f1(Q.v) + ' m/s · we ride along');
  }

  /* ---------------- 3 · a heavy and a light trolley ---------------- metres */
  const NOSE = 0.6, YF = -1.45;
  function drawRam(S, g) {
    const p = S.p, G3 = window.GL3, K0 = kit(), A = A3(), M = S.M, e = ramEnd(p), ball = p.mR < 0.01;
    const kL = clamp(Math.pow(p.mL, 1 / 3) * 0.52, 0.42, 1.42), kR = ball ? 0.5 : clamp(Math.pow(p.mR, 1 / 3) * 0.52, 0.42, 1.42), LL = 2.6 * kL + 0.4, LR = ball ? 1 : 2.6 * kR + 0.4, GZ = 4.05, GW = 5.0, GH = 0.82;
    const sc = G3.scene(S, ['ram', p.mL, p.mR].join(), K => {
      const T = K.T; A.testHall(K, { x0: -13, x1: 13, w: 9.5 }); K.box([24, 0.5, 0.02], 'matt', { at: [0, 0, 0.01], bevel: 0, m: { color: '#E8B12B' } }); A.ticks(K, -6, 6, -2.4, {}); const zN = Math.min(0.62 * kL + 0.12, ball ? 9 : 0.62 * kR + 0.12) + 0.06;
      const mk = (t, c) => { const q = K.group(), u = K.group({ in: q }), tr = A.trolley(K, t, { in: u, colour: c }); const nb = A.block(K, 'alu', NOSE, { in: u, at: [0, 0, tr.noseZ], w: 0.95 * Math.max(0.7, tr.k), h: 0.44 * Math.max(0.7, tr.k) }); return { g: q, u, tr, nb }; };
      const a = mk(p.mL, '#C8463A'), b = ball ? null : mk(p.mR, '#3E8FD8'); if (b) b.u.rotation.z = Math.PI; const bl = ball ? A.ball(K, 'tennis', { r: 0.033 * 6 }) : null;
      const back = K.group(); K.mesh(new T.PlaneGeometry(GW + 0.7, GH * 2 + 1.0).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: '#0A111C', transparent: true, opacity: 0.93, side: T.DoubleSide, depthWrite: false }), { in: back, at: [0, 0.4, GZ], cast: false, receive: false, order: 1 }); K.box([GW, 0.01, 0.014], 'glow', { in: back, at: [0, 0.36, GZ], bevel: 0, cast: false, m: { color: '#DCE9F2' } }); const w1 = A.words(K, 2.3, 0.24, 'push on the ' + (ball ? 'ball' : 'right one') + '  →', { in: back, at: [1.4, 0.35, GZ + GH + 0.27], rot: [Math.PI / 2, 0, 0], glow: true, ink: '#BFE0FF', px: 768 }); const w2 = A.words(K, 2.3, 0.24, '←  push on the left one', { in: back, at: [1.4, 0.35, GZ - GH - 0.27], rot: [Math.PI / 2, 0, 0], glow: true, ink: '#FFC9B8', px: 768 }); w1.renderOrder = w2.renderOrder = 5;
      const mm = new T.MeshBasicMaterial({ color: '#FF5548', transparent: true, opacity: 0.62, side: T.DoubleSide, depthWrite: false, toneMapped: false }), up = A.ribbon(K, 400, mm, { cast: false, flat: true, order: 4 }), dn = A.ribbon(K, 400, mm.clone(), { cast: false, flat: true, order: 4 }), pr = pairOf(K, 0.06), SHG = [Math.round(p.mL * 2), ball ? 0 : Math.max(1, Math.round(p.mR * 2))].map((n0, k) => { const n = Math.min(40, n0), rows = n <= 3 ? n : Math.min(5, Math.ceil(n / 6)); return { n, cols: Math.ceil(n / Math.max(1, rows)), Wd: (k ? LR : LL) * 0.92 }; }), SHC = Math.min(...SHG.filter(q => q.n).map(q => q.n * q.Wd / q.cols * 0.84)), SH = [[], []].map(() => Array.from({ length: 0 }, () => K.arrow('#FFB04A', clamp(SHC / q.n * 0.15, 0.012, 0.034)))), va = K.arrow(GO, 0.05), vb = K.arrow(GO, 0.05), m1 = A.bigMeter(K, 'LEFT DUMMY', 13, { at: [-2.4, -2.9, 0] }), m2 = ball ? null : A.bigMeter(K, 'RIGHT DUMMY', 13, { at: [2.4, -2.9, 0] });
      return s => { const c = s.p, q = s.M, e = ramEnd(c), h = q.ball ? 0 : Math.min(q.c / 2, NOSE * 0.9), pull = s.pt * 1.3, xL = q.L.x - NOSE + (q.ball ? 0 : 0) - pull, tip = q.L.x - (q.ball ? 0 : q.c / 2), xR = q.R.x + NOSE + pull; at3(a.g, xL, 0, 0); a.tr.roll(q.L.x); a.nb.fold(h / NOSE); if (b) { at3(b.g, xR, 0, 0); b.tr.roll(-q.R.x); b.nb.fold(h / NOSE); } else at3(bl, q.R.x + 0.2 + pull, 0, a.tr.noseZ);
        const F = q.F / Math.max(1, e.peak) * 1.25, y = YF; if (q.F > 0 || (s.pt > 0.02 && e.met)) { const f = q.F > 0 ? F : 1.25 * (s.pt > 0.02 ? 1 : 0); pr.set([tip + 0.02 + pull, y, zN], [f, 0, 0], [tip - 0.02 - pull, y, zN], [-f, 0, 0]); } else pr.set([0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]);
        SH.forEach((L2, k) => { const G2 = SHG[k], z0 = 0.62 * (k ? kR : kL) + 0.42; L2.forEach((a, i) => { a.visible = s.pt > 0.5 && !ball; if (a.visible) { const c = i % G2.cols, rw = Math.floor(i / G2.cols), x = (k ? xR + 0.2 : xL - 0.2 - G2.Wd) + (c + (k ? 0.08 : 0.92)) * G2.Wd / G2.cols, z = z0 + rw * 0.24, l = SHC / G2.n * (k ? 1 : -1); a.set([x, YF + 0.1, z], [x + l, YF + 0.1, z]); } }); });
        const vs = 0.10; va.set([xL - 0.6, 0, 1.75 * kL + 0.55], [xL - 0.6 + q.L.v * vs, 0, 1.75 * kL + 0.55]); vb.set([xR + 0.6, 0, 1.75 * kR + 0.55], [xR + 0.6 + q.R.v * vs, 0, 1.75 * kR + 0.55]); if (s.pt > 0.5) va.visible = vb.visible = false;
        const H = s.hist, N = Math.min(399, H.length), t1 = Math.max(0.002, e.t[e.t.length - 1] || 0.1), X = t => -GW / 2 + clamp(t / t1, 0, 1) * GW, sc2 = GH / Math.max(1, e.peak), st = Math.max(1, Math.floor(H.length / 399)); const row = (R, sg) => R.set(N, i => { const o = H[Math.min(H.length - 1, i * st)], z = o[0] < 0 ? 0 : o[1] * sc2; return [X(o[0]), 0.33, GZ + sg * z / 2, 0, 0, z / 2]; }); row(up, 1); row(dn, -1); const gd = v => v >= 100 ? f0(v) : v > 0.004 && v < 0.095 ? f2(v) : f1(v); m1.show(gd(s.over ? e.gL : q.L.g), 'g', '#FFC9B8', s.over ? 'the highest it read' : 'dial, now'); if (m2) m2.show(gd(s.over ? e.gR : q.R.g), 'g', '#BFE0FF', s.over ? 'the highest it read' : 'dial, now'); };
    }, { radius: 7, focus: [0, 0, 1.4], env: 0.55, key: 1.9, light: [-0.35, -0.8, 1], frame: [[-Math.max(3.4, LL * 0.85 + 0.6) - (phone(g) ? 1.2 : 0), -2.9, phone(g) ? -2.4 : 0], [Math.max(3.4, LR * 0.85 + 0.6) + (phone(g) ? 1.2 : 0), 0, 5.0]], view: { theta: HOME.ram[0], phi: HOME.ram[1] } });
    G3.draw(g, S, sc, { bg: BG }); const nar = phone(g), LB = [], tip = M.L.x - (M.ball ? 0 : M.c / 2), pull = S.pt * 1.3, zN = Math.min(0.62 * kL + 0.12, ball ? 9 : 0.62 * kR + 0.12) + 0.06, sh = M.F > 0 ? M.F : S.pt > 0.02 ? e.peak : 0, f = M.F > 0 ? M.F / Math.max(1, e.peak) * 1.25 : 1.25; const FS = F => F < 1000 ? f0(F) + ' N' : kN(F);
    if (sh > 0 && e.met) LB.push({ at: [tip - pull - f, YF, zN], text: (nar ? (ball ? 'ball → trolley ' : 'right → left ') : 'push on the left one ') + FS(sh), colour: PINK, side: nar ? S.pt > 0.5 ? -2 : 'b' : 'l', r: nar && S.pt > 0.5 ? 46 : 0 }, { at: [tip + pull + f, YF, zN], text: (nar ? (ball ? 'trolley → ball ' : 'left → right ') : ball ? 'push on the ball ' : 'push on the right one ') + FS(sh), colour: PINK, side: nar ? S.pt > 0.5 ? -1.14 : 'b' : 'r', r: nar && S.pt > 0.5 ? 46 : 0 }); if (!nar || S.pt < 0.5) { LB.push({ at: [M.L.x - NOSE - pull - LL * 0.55, 0, 1.4 * kL + 0.2], text: num(p.mL) + ' t', colour: '#FFC9B8', side: 't' }); if (!nar || !ball) LB.push({ at: [M.R.x + pull + (ball ? 0.2 : NOSE + LR * 0.55), 0, ball ? zN + 0.15 : 1.4 * kR + 0.2], text: ball ? 'tennis ball, drawn 6 times too big' : num(p.mR) + ' t', colour: '#BFE0FF', side: 't' }); }
    const N2 = [Math.max(1, Math.round(p.mL * 2)), Math.max(1, Math.round(p.mR * 2))], cards = S.pt > 0.5 && !ball && e.met, cw2 = nar ? Math.floor((g.w - 30) / 2) : Math.min(250, Math.floor(g.w * 0.29)), ch2 = nar ? 74 : 92, CY2 = nar ? g.h - 114 : 78, CR = [nar ? 10 : 16, g.w - cw2 - (nar ? 10 : 16)];
    G3.labels(g, S, LB, cards ? { avoid: CR.map(x => ({ x, y: CY2, w: cw2, h: ch2 })) } : undefined); if (cards) { /* one block of half a tonne from each trolley, with its share of the push */ const x = g.ctx, Lm = cw2 - (nar ? 62 : 84), k1 = Math.min(1, N2[0] / N2[1]), k2 = Math.min(1, N2[1] / N2[0]); x.save(); x.globalAlpha = clamp((S.pt - 0.5) * 2.4, 0, 1); CR.forEach((X, i) => { const col = i ? '#BFE0FF' : '#FFC9B8', L3 = Math.max(9, Lm * (i ? k1 : k2)), b = nar ? 34 : 46, bx = i ? X + 12 : X + cw2 - 12 - b, by = CY2 + ch2 - b - 8, yy = by + b / 2; x.fillStyle = 'rgba(9,13,23,.92)'; x.beginPath(); x.roundRect(X, CY2, cw2, ch2, 8); x.fill(); x.strokeStyle = col; x.lineWidth = 1.5; x.stroke(); x.fillStyle = col; x.font = '600 ' + (nar ? 10.5 : 12.5) + 'px "IBM Plex Sans",sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'left'; const sh1 = e.peak / N2[i]; x.fillText(N2[i] === 1 ? 'all on one half-tonne: ' + FS(sh1) : (nar ? 'each half-tonne: ' : 'each of its ' + N2[i] + ' half-tonnes gets ') + FS(sh1), X + 10, CY2 + 16, cw2 - 18); x.fillStyle = '#6E7781'; x.beginPath(); x.roundRect(bx, by, b, b, 5); x.fill(); x.fillStyle = '#E7EDF4'; x.font = '700 ' + (nar ? 10 : 12) + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.fillText('½ t', bx + b / 2, yy); const s1 = i ? bx + b + 3 : bx - 3, d = i ? 1 : -1, hd = Math.min(12, L3 * 0.6); x.fillStyle = x.strokeStyle = '#FF5A4A'; x.lineWidth = nar ? 5 : 7; if (L3 > hd + 1) { x.beginPath(); x.moveTo(s1, yy); x.lineTo(s1 + d * (L3 - hd + 1), yy); x.stroke(); } x.beginPath(); x.moveTo(s1 + d * L3, yy); x.lineTo(s1 + d * (L3 - hd), yy - hd * 0.62); x.lineTo(s1 + d * (L3 - hd), yy + hd * 0.62); x.fill(); }); x.restore(); }
    if (M.t < 0.004) { G3.handle(g, S, [M.L.x - NOSE - 0.6 + p.vL * 0.10, 0, 1.75 * kL + 0.55], 'vL'); G3.handle(g, S, [M.R.x + NOSE + 0.6 - p.vR * 0.10, 0, 1.75 * kR + 0.55], 'vR'); } if (S.over && e.met) G3.handle(g, S, [tip, YF, zN], 'part', { r: 15 });
    const dv = v => Math.abs(v) > 0 && Math.abs(v) < 0.001 ? 'less than 0.001' : Math.abs(v) < 0.05 ? num2(Math.abs(v)) === '0' ? 'less than 0.01' : num2(Math.abs(v)) : f1(Math.abs(v)), head = !e.met ? 'Nobody moves, so nobody meets: no force at all' : !M.met ? num(p.mL) + ' t meets ' + loadKg(p) + ', at ' + num(p.vL) + ' and ' + num(p.vR) + ' m/s' : !M.done ? 'They push each other with ' + FS(M.F) + ', both ways' : 'Newton’s Third Law: the same push on both. Velocity changed by ' + dv(e.dvL) + ' m/s on the left, ' + dv(e.dvR) + ' on the right';
    K0.header(g, head, (M.met && !M.done ? 'about ' + big(9 / Math.max(0.004, e.t[e.t.length - 1])) + ' times slower than life' : 'approach 22 times slower than life') + (nar ? ' · g: times gravity' : '') + ' · test trolleys with folding noses · dials in g: times the pull of gravity' + (S.over && e.met && S.pt < 0.05 ? ' · gold ring: pull them apart' : ''));
  }

  /* ---------------- the crash bay, tabs 4, 6 and 7 ---------------- the wall's cells face −X at x = 0 */
  function noseOf(A, K, sh, d, o) {                                  // the blocks of a design, bolted to the bulkhead, outermost last in the row
    const no = o && o.num, B = blocksOf(d), n = B.length, g = K.group({ in: sh, at: [0, 0, 0.62] }), R = B.map(b => A.block(K, b.k === 'front' ? (b.F > 450e3 ? 'solid' : b.F > 180e3 ? 'alu' : 'paper') : b.k, b.len, Object.assign({ in: g }, o))); if (no) R.forEach((q, i) => A.words(K, 0.17, 0.26, String(i + 1), { in: q, at: [B[i].len / 2, -0.60, 0], rot: [Math.PI / 2, 0, 0], ink: B[i].k === 'solid' ? '#FFFFFF' : '#14181D', px: 128 })); return { set: folds => { let x = 0; for (let i = n - 1; i >= 0; i--) { R[i].position.x = x; const f = (folds[i] || 0) / B[i].len; R[i].fold(f); x += B[i].len * (1 - f); } return x; }, R, B };
  }
  const PANES = 26, LANEY = [60, 0];                                // one pane = 1,000 N for 1 s; at 40 mph a stop takes 25
  const panesAt = (u, o) => { let a = 0; for (let k = 1; k < u.t.length && u.t[k] <= o.t + 1e-9; k++) a += (u.F[k] + u.F[k - 1]) / 2 * (u.t[k] - u.t[k - 1]); return Math.min(PANES, Math.round(a / 1000)); };
  const ARMAX = 1.7, arrowOf = F => Math.min(ARMAX, F / 1e6 * 1.7);  // metres of arrow: 1.7 for 1,000 kN; the cabin's are cut short, and say so
  /* the scales of the graph grow only when the curve does: they may not tell what is coming */
  const scaleOf = (C, RU) => { let F = 1000e3, t = 0.06; C.forEach((o, i) => { const u = RU[i]; for (let k = 0; k < u.t.length && u.t[k] <= o.t + 1e-9; k++) F = Math.max(F, u.F[k]); t = Math.max(t, Math.min(o.t, u.tStop)); }); return [t * 1.05, F]; };
  const place = (C, len) => C.x - len;                              // where the bulkhead stands
  function drawCrumple(S, g) {
    const p = S.p, G3 = window.GL3, K0 = kit(), A = A3(), KS = ['A', 'B'], CC2 = KS.map((k, i) => crashNow(S, i, front(p, k), p.cv)), RU = KS.map(k => crashRun(front(p, k), p.cv)), nar = phone(g), [tMax, Fm] = scaleOf(CC2, RU), LEN = [p.lA, p.lB], COL = [CA, CB];
    const sc = G3.scene(S, ['crumple', p.sA, p.lA, p.sB, p.lB, nar].join(), K => {
      const T = K.T; K.box([70, 130, 0.2], 'plaster', { at: [-4, 30, -0.1], bevel: 0, m: { color: '#A7ADB2', roughness: 0.62 } });
      const bay = KS.map((k, i) => { const Y = LANEY[i], q = K.group({ at: [0, Y, 0] }); K.box([34, 0.2, 7], 'plaster', { in: q, at: [-5, 2.7, 3.5], bevel: 0, cast: false, m: { color: '#74808B' } }); K.box([34, 0.03, 0.55], 'gloss', { in: q, at: [-5, 2.58, 0.6], bevel: 0, cast: false, m: { color: i ? '#2F6FB5' : '#C2622A' } }); for (let x = -20; x < 10; x += 2.5) { K.box([0.14, 0.12, 7], 'steel', { in: q, at: [x, 2.55, 3.5], cast: false, m: { color: '#5D6974' } }); K.box([2.0, 0.04, 0.8], 'glow', { in: q, at: [x + 1.25, 2.58, 3.1], bevel: 0, cast: false, m: { color: '#8FACC6' } }); } A.weld(K, q); A.ticks(K, -4, -0.1, Y - 1.45, {});
        const w = A.crashWall(K, 3.0, 1.75, { at: [0, Y, 0], d: 1.7 }), car = A.shuttle(K, { at: [0, Y, 0], name: k, trim: i ? '#2F7FC8' : '#D8702E' }), ns = noseOf(A, K, car, front(p, k)), mt = A.bigMeter(K, 'DUMMY ' + k, nar ? 11 : 12.5, { at: [2.52, Y - 0.9, 0.5] }); K.cyl(0.04, 0.5, 'steel', { at: [2.52, Y - 0.85, 0] });
        const pr = pairOf(K, 0.05); [pr.a, pr.b, pr.t].forEach(o => o.traverse(m => { if (m.material) { m.material.depthTest = false; m.renderOrder = 6; } })); return { w, car, ns, mt, pr }; });
      return s => { const c = s.p, C = KS.map((k, i) => crashNow(s, i, front(c, k), c.cv)); sunTo(scC, LANEY[s.lane || 0]);
        bay.forEach((b, i) => { const o = C[i], len = i ? c.lB : c.lA, f = arrowOf(o.F), y = LANEY[i] - 1.02; b.car.position.x = Math.min(o.x - len, -len + o.total + 0.03); b.car.roll(o.x); b.ns.set(o.folds); if (o.F > 0 && !o.stop && (s.lane || 0) === i) b.pr.set([-0.02, y, 0.32], [-f, 0, 0], [0.04, y, 0.32], [f, 0, 0]); else b.pr.set([0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]); b.w.press([{ y: 0, z: 0.62, w: 1.25, h: 0.65, k: o.stop || !(o.t > 0) ? 0 : Math.min(1, 0.25 + o.F / 1e6) }]); b.mt.show(f0(o.t > 0 ? o.peak : 0), 'g', COL[i], s.over ? 'highest of the crash' : o.t > 0 ? 'highest so far' : 'on its way'); }); };
    }, { radius: 7, focus: [-1.2, 0, 1], env: 0.58, key: 1.9, light: [-0.5, -0.8, 1] });
    if (!sc) { G3.draw(g, S, sc, {}); return; } scC = sc;
    const top = K0.HDR || 58, gap = 3, H = g.h - top - (nar ? 40 : 32), WL = nar ? g.w : Math.round(g.w * 0.62), hs = nar ? Math.round(H * 0.315) : Math.floor((H - gap) / 2), c = S.cam, x = g.ctx, far = Math.max(p.lA, p.lB), xa = Math.max(-3.35 - far - (nar ? 0 : 0.2), -4.6) - Math.min(1.2, Math.max(0, -CC2[0].x)), xb = nar ? 3.25 : 3.5; if (S.camT !== c) { S.camT = c; S.zf = 1; S.dSet = 0; } c.minDist = 1; if (S.dSet && Math.abs(c.dist / S.dSet - 1) > 1e-6) S.zf = clamp((S.zf || 1) * c.dist / S.dSet, 0.4, 6);
    x.save(); x.fillStyle = '#0E141E'; x.fillRect(0, 0, g.w, g.h); x.restore(); const rings = CC2[0].x < -1.4 || S.over;
    KS.forEach((k, i) => { const r = { x: 0, y: top + i * (hs + gap), w: WL, h: hs }, Y = LANEY[i], o = CC2[i], LB = [], f = arrowOf(o.F), short = o.F / 1e6 * 1.7 > ARMAX + 1e-9; c.fov = 2 * Math.atan(0.44 * Math.min(r.w, r.h) / r.w); c.setViewport(r.w, r.h); const d = Math.max((xb - xa) / r.w, 2.45 / r.h) * c._k; c.target = [(xa + xb) / 2, Y - 0.6, nar ? 0.86 : 0.92]; c.dist = d * (S.zf || 1); S.dSet = c.dist; c.home = { theta: HOME.crumple[0], phi: HOME.crumple[1], dist: d };
      S.lane = i; G3.draw(g, S, sc, { rect: r, cam: c, bg: BG });
      if (o.F > 0 && !o.stop && g.labels !== false) { /* the two names stand in one row on the floor, under the two arrows */ const a = spot(c, [-0.02, Y - 1.02, 0.32]), y2 = Math.min(a.y + (nar ? 14 : 21), r.y + hs - 8), t1 = (nar ? 'wall → ' + k + ' ' : 'the wall pushes car ' + k + ': ') + kN(o.F), t2 = (nar ? k + ' → wall ' : 'car ' + k + ' pushes the wall: ') + kN(o.F) + (short && !nar ? ' (arrows cut short)' : ''); bare(g, t1, a.x - 7, y2, PINK, 'right', nar ? 11 : 13); bare(g, t2, a.x + 9, y2, PINK, 'left', nar ? 11 : 13); }
      if (!nar && o.t <= 0) LB.push({ at: [Math.min(o.x, 0) - LEN[i] * 0.5, Y - 0.3, 0.42], text: 'crumple zone', colour: COL[i], side: 'b', r: 14 });
      G3.labels(g, S, LB, { cam: c, rect: { x: 0, y: r.y - 58, w: WL, h: hs + 58 }, avoid: [{ x: 0, y: r.y, w: nar ? 150 : 330, h: 26 }] });
      if (rings) { const xn = Math.min(o.x, 0), xk = Math.min(o.x - LEN[i], -LEN[i] + o.total + 0.03); G3.handle(g, S, [xn, Y - 0.62, 0.62], 'l' + k, { cam: c, r: nar ? 10 : 12 }); G3.handle(g, S, [(xn + xk) / 2, Y, 0.93 + p['s' + k] / 1000 * 0.7], 's' + k, { cam: c, r: nar ? 10 : 12 }); }
      x.save(); x.fillStyle = '#0E141E'; x.fillRect(0, r.y - gap - 1, WL, gap + 2); x.font = '700 ' + (nar ? 11 : 13) + 'px "IBM Plex Sans",sans-serif'; const t = (nar ? k : 'CAR ' + k) + ': folds at ' + p['s' + k] + ' kN' + (o.t > 0 && !nar ? ' · folded ' + f0(o.used * 100) + ' of ' + f0(o.total * 100) + ' cm' : ''), tw = x.measureText(t).width + 20; x.fillStyle = 'rgba(9,13,23,.88)'; x.fillRect(0, r.y, tw, 23); x.fillStyle = COL[i]; x.fillRect(0, r.y, 4, 23); x.textBaseline = 'middle'; x.fillText(t, 11, r.y + 12); x.restore(); });
    /* the graph: how hard the wall pushes, against time; and the same area laid out as panes of glass */
    const R = nar ? { x: 0, y: top + 2 * (hs + gap), w: g.w, h: H - 2 * (hs + gap) } : { x: WL + gap, y: top, w: g.w - WL - gap, h: H }; x.save(); x.fillStyle = '#0A111C'; x.fillRect(R.x, R.y, R.w, R.h + 1); const fs = nar ? 10 : 12.5, font = (w, k) => { x.font = w + ' ' + fs * (k || 1) + 'px "IBM Plex Sans",sans-serif'; }; x.textBaseline = 'middle';
    const pw = nar ? 88 : Math.min(120, R.w * 0.30), gx = R.x + (nar ? 40 : 52), gw = R.w - pw - (nar ? 58 : 78), gy = R.y + (nar ? 24 : 78), gb = R.y + R.h - (nar ? 34 : 86), gh = gb - gy, X = t => gx + t / tMax * gw, Yv = F => gb - F / Fm * gh; font(700); x.fillStyle = '#EAF4FB'; x.textAlign = 'left'; x.fillText(nar ? 'push of the wall, kN' : 'push of the wall in kN, against time', R.x + 12, R.y + (nar ? 12 : 22), gw + 30);
    font(500, 0.92); const st = Fm > 1.5e6 ? 1000 : 250; for (let q = 0; q * 1000 <= Fm * 1.001; q += st) { if (nar && q % (st * 2)) continue; x.strokeStyle = 'rgba(160,190,220,.22)'; x.lineWidth = 1; x.beginPath(); x.moveTo(gx, Yv(q * 1000)); x.lineTo(gx + gw, Yv(q * 1000)); x.stroke(); x.fillStyle = '#A9BBD0'; x.textAlign = 'right'; x.fillText(big(q), gx - 6, Yv(q * 1000)); } const tt = tMax > 0.11 ? 0.04 : 0.02; x.textAlign = 'center'; for (let t = 0; t <= tMax; t += tt) x.fillText(f0(t * 1000), X(t), gb + 11); x.fillText(nar ? 'ms' : 'thousandths of a second', nar ? gx + gw - 4 : gx + gw / 2, gb + (nar ? 23 : 27));
    x.strokeStyle = '#DCE9F2'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(gx, gy - 4); x.lineTo(gx, gb); x.lineTo(gx + gw, gb); x.stroke();
    KS.forEach((k, i) => { const u = RU[i], o = CC2[i], n = u.t.length, stp = Math.max(1, Math.floor(n / 500)); let m = 0; x.beginPath(); x.moveTo(X(0), gb); let last = 0; for (let q = 0; q < n && u.t[q] <= o.t + 1e-9; q += stp) { last = u.t[q]; x.lineTo(X(last), Yv(u.F[q])); m++; } if (m < 2) return; if (o.t >= u.tStop) last = u.tStop; x.lineTo(X(last), gb); x.closePath(); x.globalAlpha = 0.36; x.fillStyle = COL[i]; x.fill(); x.globalAlpha = 1; x.strokeStyle = COL[i]; x.lineWidth = 2; x.stroke(); });
    const px = R.x + R.w - pw - (nar ? 6 : 12), bw = pw * 0.36, ph = gh / PANES; KS.forEach((k, i) => { const n = panesAt(RU[i], CC2[i]), X0p = px + (i ? pw * 0.54 : pw * 0.08); x.fillStyle = COL[i]; for (let q = 0; q < n; q++) x.fillRect(X0p, gb - (q + 1) * ph + 1, bw, Math.max(1, ph - 1.6)); x.strokeStyle = 'rgba(160,190,220,.35)'; x.strokeRect(X0p - 2, gy, bw + 4, gh + 1); font(700); x.textAlign = 'center'; x.fillStyle = COL[i]; x.fillText(k + ': ' + n, X0p + bw / 2, gb + 11); }); font(500, 0.92); x.fillStyle = '#A9BBD0'; x.textAlign = 'center'; x.fillText('panes', px + pw / 2, gb + (nar ? 23 : 27)); if (!nar) { x.textAlign = 'left'; x.fillText('one pane = 1 kN for 1 second', R.x + 12, R.y + R.h - 34, R.w - 24); KS.forEach((k, i) => { const u = RU[i], o = CC2[i]; font(700); x.fillStyle = COL[i]; const pk = o.bottomed ? ', then the stiff cabin: ' + kN(Math.max(...u.F.filter((f, q) => u.t[q] <= o.t + 1e-9))) : ''; if (o.t > 0) x.fillText(k + ': ' + p['s' + k] + ' kN' + pk + (o.stop ? ', stopped in ' + ms(u.tStop) + ' ms' : ''), R.x + 12, R.y + 42 + i * 18, R.w - 24); }); } x.restore();
    const w = ANSWER(p, 'crumple'), t = CC2[0].t, hit = CC2.some(o => o.t > 0), now = CC2.map(o => o.bottomed), both = RU[0].bottomed && RU[1].bottomed, head = !hit ? 'Same car, same wall, ' + num(p.cv) + ' mph: a front of ' + p.sA + ' kN and one of ' + p.sB + ' kN' : !S.over ? (now[1] && !CC2[1].stop ? 'B’s front is used up: now the stiff cabin meets the wall' : now[0] && !CC2[0].stop ? 'A’s front is used up: now the stiff cabin meets the wall' : ms(Math.max(0, t)) + ' thousandths of a second after touching') : both ? 'Both fronts ran out: ' + f0(RU[0].peak) + ' g on dummy A, ' + f0(RU[1].peak) + ' g on dummy B' : w === 'same' ? 'Both dummies felt ' + f0(RU[0].peak) + ' g' : 'Peak on dummy A ' + f0(RU[0].peak) + ' g, on dummy B ' + f0(RU[1].peak) + ' g' + (RU.some(r => r.bottomed) ? ': a front that runs out is no help' : ': the longer stop is the gentler one');
    K0.header(g, head, nar ? 'g: times the pull of gravity · one pane = 1 kN for 1 second' : 'crumple zones: the parts made to fold · g = times the pull of gravity · 95 times slower than life');
  }

  /* ---------------- 5 · the front workshop ---------------- metres: the bulkhead at x = 0, the nose grows to +X */
  const BAY = i => 0.5 + i * 0.95;                                  // the floor bays P, Q, R
  const slotX = (B, i) => { let x = 0; for (let k = B.length - 1; k > i; k--) x += 0.2; return x; };
  function drawBuild(S, g) {
    const p = S.p, G3 = window.GL3, K0 = kit(), A = A3(), d = buildOf(p), B = blocksOf(d), Z = S.Pz, L4 = limits(p, d), len = lengthOf(d);
    const sc = G3.scene(S, 'build' + d, K => {
      const T = K.T; A.testHall(K, { x0: -7, x1: 7, w: 8 }); const sh = A.shuttle(K, { name: '', trim: '#2F6FB5' }), N = noseOf(A, K, sh, d, { num: true }); K.box([1.6, 1.4, 0.05], 'steel', { at: [0.75, 0, 0.29], m: { color: '#7E8994' } }); for (const x of [0.15, 1.35]) for (const y of [-0.6, 0.6]) K.rod([x, y, 0], [x, y, 0.27], 0.03, 'steel');
      const ds = K.group(); for (const s of [-1, 1]) K.box([0.10, 0.12, 2.5], 'steel', { in: ds, at: [0, s * 1.35, 1.25], m: { color: '#59646E' } }); K.box([0.34, 2.9, 0.34], 'steel', { in: ds, at: [0, 0, 2.55], m: { color: '#59646E' } }); const pn = K.group({ in: ds }); for (let i = 0; i < 6; i++) K.box([0.05, 2.6, 0.36], 'gloss', { in: pn, at: [0, 0, 0.18 + i * 0.37], bevel: 0.015, m: { color: '#D8DDE2', transparent: true, opacity: 0.72 } }); K.box([0.07, 2.6, 0.06], 'rubber', { in: pn, at: [0, 0, 0.02] });
      const pl = K.group(); K.box([0.09, 1.3, 0.7], 'steel', { in: pl, at: [0.045, 0, 0.62] }); K.cyl(0.10, 2.2, 'chrome', { in: pl, at: [0.09, 0, 0.62], dir: [1, 0, 0] }); K.box([0.9, 0.5, 0.5], 'gloss', { at: [3.0, 0, 0.62], m: { color: '#E0A526' } }); K.box([0.7, 0.9, 0.38], 'castIron', { at: [3.0, 0, 0.19] });
      const lg = K.group({ at: [0, -0.35, 1.75] }); K.rod([0, 0, 0], [0, 0, -0.50], 0.022, 'steel', { in: lg }); K.tube([[0, 0, -0.45], [0.01, 0, -0.9], [0, 0, -1.32]], 0.062, 'plastic', { in: lg, m: { color: '#E8B62C' } }); K.sphere(0.075, 'plastic', { in: lg, at: [0, 0, -0.88], m: { color: '#24272B' } }); K.box([0.22, 0.09, 0.07], 'plastic', { in: lg, at: [0.05, 0, -1.36], bevel: 0.03, m: { color: '#24272B' } }); K.sphere(0.05, 'steel', { in: lg });
      const stand = K.group(); K.box([0.5, 0.36, 0.05], 'castIron', { in: stand, at: [0.10, -1.02, 0.025] }); K.cyl(0.035, 2.05, 'steel', { in: stand, at: [0.10, -1.02, 0.03] }); K.rod([0.10, -1.06, 2.05], [0.0, -0.30, 1.97], 0.03, 'steel', { in: stand }); K.cyl(0.06, 0.16, 'steel', { in: stand, at: [0, -0.43, 1.95], dir: [0, 1, 0] });
      const coins = K.swarm(40, new T.CylinderGeometry(0.085, 0.085, 0.022, 28).rotateX(Math.PI / 2), 'gold', {}), coinG = K.swarm(40, new T.CylinderGeometry(0.085, 0.085, 0.022, 28).rotateX(Math.PI / 2), 'glass', { m: { color: '#FFE9A8', opacity: 0.12 }, cast: false }); K.box([0.62, 0.46, 0.72], 'wood', { at: [-1.0, -1.65, 0.36] }); const dl = A.dial(K, 0.34, 100, { unit: 'g', div: 20, step: 1, at: [-2.0, -1.55, 1.05] }); K.cyl(0.03, 0.75, 'castIron', { at: [-2.0, -1.5, 0] }); K.cyl(0.16, 0.03, 'castIron', { at: [-2.0, -1.5, 0] }); const nd = K.box([0.012, 0.01, 0.30], 'glow', { bevel: 0, m: { color: '#FF3B2F' }, cast: false });
      const rack = K.group({ at: [3.3, 3.0, 0] }); ['foam', 'paper', 'alu', 'tube', 'solid'].forEach((k, i) => { K.box([0.05, 0.6, 1.2], 'steel', { in: rack, at: [-1.5 + i * 0.62, 0, 0.6], m: { color: '#4F5A64' } }); A.block(K, k, 0.2, { in: rack, at: [-1.32 + i * 0.62, 0, 0.95], w: 0.5, h: 0.36 }); A.block(K, k, 0.2, { in: rack, at: [-1.32 + i * 0.62, 0, 0.45], w: 0.5, h: 0.36 }); }); for (const z of [0.25, 0.75, 1.2]) K.box([3.2, 0.62, 0.03], 'steel', { in: rack, at: [-0.25, 0, z], m: { color: '#6E7982' } });
      DSG.forEach((k, i) => { K.box([0.72, 0.72, 0.012], 'matt', { at: [BAY(i), -2.5, 0.006], bevel: 0, m: { color: { P: '#2F6FB5', Q: '#C2622A', R: '#4E8A33' }[k] } }); A.words(K, 0.5, 0.5, k, { at: [BAY(i), -2.5, 0.016], ink: '#FFFFFF', px: 128 }); }); const ar = Array.from({ length: Math.max(1, B.length + 1) }, () => pairOf(K, 0.026));
      return s => { const c = s.p, z = s.Pz, D = buildOf(c), n = blocksOf(D).length, end = n ? N.set(z.fold) : 0; at3(ds, c.door + 0.03, 0, 0); const fit = lengthOf(D) <= c.door + 1e-9; pn.position.z = fit ? (s.ta < 0.8 ? 2.1 * (1 - s.ta / 0.8) : 2.1 * Math.min(1, (s.ta - 0.8) * 0.8)) : Math.max(1.0, 2.1 * (1 - s.ta / 0.8)); const far = Math.max(c.door, end) + 0.55, pz = s.over ? end + Math.min(1, (s.ta - (s.overAt || s.ta)) * 1.2) * 0.5 : s.sq > 0 ? end : lerp(far, end, soft((s.pT - 0.35) / 0.75)); pl.position.x = pz; const u = s.leg, a = u < 0.55 ? -1.15 * Math.cos(u / 0.55 * Math.PI / 2) : -0.16 * Math.sin((u - 0.55) / 0.45 * Math.PI); at3(lg, end + 0.10, -0.35, 1.95); lg.rotation.y = a; lg.visible = u > 0 && s.pT < 0.35 || s.ta < 0.6; at3(stand, end + 0.10, 0, 0); stand.visible = lg.visible; const bl = Math.round(bill(D) / 20), pu = Math.round(c.purse / 20); for (let i = 0; i < 40; i++) { coins.at(i, -1.14 + (i % 2) * 0.26, -1.65, 0.735 + Math.floor(i / 2) * 0.024); coinG.at(i, -1.14 + (i % 2) * 0.26, -1.65, 0.735 + Math.floor(i / 2) * 0.024); } coins.done(Math.min(40, bl)); coinG.done(Math.min(40, pu)); const pk = crashRun(D, c.bv).peak; dl.show(s.over ? pk : 0); const an = Math.PI * 0.75 + c.needle / 100 * Math.PI * 1.5; nd.position.set(-2.0 + Math.cos(an) * 0.24, -1.56, 1.05 - Math.sin(an) * 0.24); nd.rotation.y = an + Math.PI / 2 ;
        const Fk = Math.min(0.42, 0.08 + z.F / 1000e3 * 0.55); let x = 0; const blk = blocksOf(D); for (let i = n; i >= 0; i--) { const on = s.sq > 0 && !s.over && z.F > 0; const o = ar[i]; if (o) { if (on) { const zz = 0.98 + (i % 2) * 0.13; o.set([x + 0.02, -0.66, zz], [Fk * 0.6, 0, 0], [x - 0.02, -0.66, zz], [-Fk * 0.6, 0, 0]); } else o.set([0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]); } if (i > 0) x += 0.2 - (z.fold[i - 1] || 0); } void blk; };
    }, { radius: 4.5, focus: [0.4, 0, 0.8], env: 0.6, key: 1.9, light: [-0.3, -0.8, 1], frame: [[-2.4, -2.6, 0], [2.7, 1.2, 2.3]], frameN: [[-2.5, -3.9, 0], [2.6, 1.2, 3.6]], view: { theta: HOME.build[0], phi: HOME.build[1] } });
    G3.draw(g, S, sc, { bg: BG }); const nar = phone(g), LB = [], bad = L4.filter(q => !q.ok), xs = B.map((b, i) => { let x = 0; for (let k = B.length - 1; k > i; k--) x += 0.2 - Z.fold[k]; return x + (0.2 - Z.fold[i]) / 2; });
    if (S.over && !nar) LB.push({ at: [BAY(1), -2.9, 0], text: 'tap a bay: park this front as P, Q or R', colour: GOLD, side: 'b' });  if (nar || !(S.sq > 0 && !S.over)) LB.push({ at: [p.door, -1.35, nar ? 2.75 : 2.25], text: (nar ? '' : 'garage door: longest front ') + p.door.toFixed(1) + ' m', colour: L4[0].ok ? '#CFE0EE' : '#FF8A7A', side: 'r' }); LB.push({ at: [-1.0, -1.7, 0.76 + Math.min(40, bill(d) / 20) / 2 * 0.024], text: '$' + big(bill(d)) + (nar ? '' : ' of $' + big(p.purse)), colour: L4[1].ok ? GOLD : '#FF8A7A', side: 't' }); if (S.over) LB.push({ at: [-2.0, -1.55, 1.38], text: (nar ? '' : 'at ' + p.bv + ' mph: ') + f0(L4[2].value) + ' g', colour: L4[2].ok ? '#7CF0B0' : '#FF8A7A', side: 't' }); if (S.leg > 0.5 && !(nar && S.pT > 0.4)) LB.push({ at: [(xs[0] != null ? xs[0] : 0) + 0.12, -0.45, 0.40], text: (nar ? 'leg: ' : 'test leg: ') + kN(L4[3].value * 1000) + (nar ? '' : ', limit 90 kN') + (L4[3].ok ? ': soft enough' : ': too hard'), colour: L4[3].ok ? '#7CF0B0' : '#FF8A7A', side: 'b', r: 16 }); G3.labels(g, S, LB, !nar && S.sq === 0 ? { avoid: [{ x: 0, y: 58, w: g.w, h: 32 }] } : undefined);
    if (S.over) DSG.forEach((k, i) => G3.handle(g, S, [BAY(i), -2.5, 0.02], 'park' + k, { r: 13 })); if (S.sq === 0 || S.over) { const X6 = i => { let x = 0; for (let k = B.length - 1; k > i; k--) x += 0.24; return x + 0.12; }, full = [p.b1, p.b2, p.b3, p.b4, p.b5, p.b6]; let i = 0, ex = 0; full.forEach((k, n) => { if (k !== 'none') { G3.handle(g, S, [S.over ? X6(i) : xs[i], nar && i % 2 ? -0.6 : 0, nar && i % 2 ? 0.12 : S.over ? 1.22 : 0.98], 'b' + (n + 1), { r: S.over && !nar ? 11 : 9 }); i++; } else if (!ex) { ex = 1; G3.handle(g, S, [S.over ? B.length * 0.24 + 0.14 : len + 0.12, nar ? -0.6 : 0, nar ? 0.12 : S.over ? 1.22 : 0.98], 'b' + (n + 1), { r: 9 }); } }); } G3.handle(g, S, [p.door + 0.03, -1.35, nar ? 2.45 : 1.95], 'door');
    { const x = g.ctx, f1x = (w, n) => { x.font = w + ' ' + n + 'px "IBM Plex Sans",sans-serif'; }; x.save(); x.textBaseline = 'middle';
      if (!nar && B.length && S.sq === 0) { /* the blocks in the order they are seen, the cabin on the left */ f1x(600, 12.5); const t = B.map((b, i) => (i + 1) + ' ' + b.k.replace('alu', 'aluminium').replace('solid', 'solid steel').replace('tube', 'steel tube').replace('paper', 'paper') + (b.k === 'solid' ? '' : ' ' + b.F / 1000 + ' kN')).reverse().join('  ·  '), A1 = 'cabin  |  ', A2 = '  |  outside'; for (let n = 12.5; n > 9.5 && x.measureText(A1 + t + A2).width > g.w - 40; n -= 0.5) f1x(600, n); const tw = x.measureText(A1 + t + A2).width + 20, X = Math.max(4, g.w - tw - 14), Y = 62; x.fillStyle = 'rgba(9,13,23,.88)'; x.beginPath(); x.roundRect(X, Y, tw, 23, 5); x.fill(); x.textAlign = 'left'; x.fillStyle = '#9FB1C8'; x.fillText(A1, X + 10, Y + 12); const w1 = x.measureText(A1).width; x.fillStyle = '#E7EDFB'; x.fillText(t, X + 10 + w1, Y + 12); x.fillStyle = '#9FB1C8'; x.fillText(A2, X + 10 + w1 + x.measureText(t).width, Y + 12); }
      if (S.sq > 0 && !S.over && Z.F > 0 && B.length > 1) { /* one joint, magnified */ const W = nar ? 200 : clamp(Math.floor(g.w * 0.27), 208, 268), Hh = nar ? 88 : 116, X = nar ? 8 : g.w - W - 16, Y = nar ? 66 : 76, i = clamp(Z.now >= 0 ? Z.now : 0, 0, B.length - 2), J = S.cam.project([(xs[i] + xs[i + 1]) / 2, -0.6, 0.72]), cy = Y + Hh * 0.52, u = W / 268, bw = 58 * u, gp = 9 * u, mx = X + W / 2, CO = k => A.BLOCK[k], len2 = 74 * u; x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(X + 6, Y + Hh - 4); x.lineTo(J.x, J.y); x.stroke(); x.beginPath(); x.arc(J.x, J.y, 9, 0, Math.PI * 2); x.stroke(); x.fillStyle = 'rgba(9,13,23,.95)'; x.beginPath(); x.roundRect(X, Y, W, Hh, 9); x.fill(); x.stroke(); f1x(700, nar ? 10.5 : 13); x.fillStyle = '#EAF4FB'; x.textAlign = 'center'; x.fillText(nar ? 'one joint, magnified' : 'one joint: two equal pushes', mx, Y + 13 * Math.max(0.9, u), W - 14); [[B[i + 1], -1, i + 2, i + 1], [B[i], 1, i + 1, i + 2]].forEach(([b, d, no, by]) => { const x0 = mx + d * gp / 2 + (d < 0 ? -bw : 0); x.fillStyle = CO(b.k); x.beginPath(); x.roundRect(x0, cy - 25 * u, bw, 50 * u, 4); x.fill(); f1x(800, 15 * Math.max(0.8, u)); x.fillStyle = '#141A22'; x.fillText(no, x0 + bw / 2, cy - 12 * u); const y1 = cy + 8 * u, s0 = mx + d * gp / 2, e0 = s0 + d * len2; x.strokeStyle = x.fillStyle = '#FF3B2A'; x.lineWidth = 6 * u; x.beginPath(); x.moveTo(s0, y1); x.lineTo(e0 - d * 10 * u, y1); x.stroke(); x.beginPath(); x.moveTo(e0, y1); x.lineTo(e0 - d * 13 * u, y1 - 8 * u); x.lineTo(e0 - d * 13 * u, y1 + 8 * u); x.fill(); f1x(700, nar ? 10 : W < 240 ? 10.8 : 12); x.fillStyle = PINK; x.fillText(by + ' pushes ' + no + ': ' + kN(Z.F), mx + d * W * 0.25, Y + Hh - 13 * Math.max(0.9, u)); }); }
      x.restore(); }
    const O = orderOf(B), now = Z.now, head = S.parked && S.ta < 3 ? 'Parked as design ' + S.parked + '. It goes to the trial with the other two' : !B.length ? 'No front at all: the cabin itself would meet the wall' : S.ta < 0.8 ? 'Your front: ' + B.length + (B.length > 1 ? ' blocks, ' : ' block, ') + len.toFixed(1) + ' m, $' + big(bill(d)) : S.leg < 1 ? 'First the leg test: a knock on the outer block' : S.pT < 1.1 && !S.over ? 'Now the press squeezes it slowly' : !O.length ? 'Solid steel does not fold at all: the dial jumps to ' + f0(L4[2].value) + ' g' : !S.over && S.sq < Z.max ? (now >= 0 ? 'The ' + NAME[B[now].k] + ' is folding, block ' + (now + 1) + ' from the outside, at ' + kN(Z.F) : 'All flat') : S.over ? (bad.some(q => q.what === 'dial') && crashRun(d, p.bv).bottomed ? 'This front is used up before the car stops at ' + p.bv + ' mph: dial ' + f0(L4[2].value) + ' g' : bad.length ? 'It breaks ' + (bad.length > 1 ? bad.length + ' constraints: ' : 'a constraint: ') + bad.map(q => ({ length: 'too long', cost: 'too expensive', dial: 'dummy’s dial over ' + p.needle + ' g', leg: 'too hard for a leg' })[q.what]).join(', ') : 'It keeps every constraint (limit). Park it as P, Q or R') : 'All flat';
    K0.header(g, head, nar ? 'g: times the pull of gravity' : 'gold rings: tap a block, slide the door · at every joint the two blocks push each other equally · g = times the pull of gravity');
  }

  /* ---------------- 6 · three designs, one wall ---------------- */
  /* one scene, three cameras: every design has its own bay and its own strip of the stage, so that the three noses and the three bars can be compared */
  const BAYY = [120, 60, 0], AIM = [['wG', 'gentle', '#8FD8FF'], ['wS', 'short', '#C9A2FF'], ['wC', 'cheap', '#FFD36B'], ['wL', 'light', '#9FE0A8']];
  function drawTrial(S, g) {
    const p = S.p, G3 = window.GL3, K0 = kit(), A = A3(), X = S.X, MK = marks(p), nar = phone(g), LX = nar ? -7.0 : -10.0, LONG = nar ? 2.7 : 5.1, full = Math.max(30, ...MK.rows.map(r => r.total)), mk = LONG / full;
    const sc = G3.scene(S, ['trial', p.dP, p.dQ, p.dR, p.tv, nar].join('|'), K => {
      const T = K.T; K.box([70, 190, 0.2], 'plaster', { at: [-4, 50, -0.1], bevel: 0, m: { color: '#A7ADB2', roughness: 0.62 } }); const len = DSG.map(k => lengthOf(p['d' + k])), REF = DSG.map(k => crashRun(p['d' + k], p.tv - 5).peak);
      const bay = DSG.map((k, i) => { const Y = BAYY[i], q = K.group({ at: [0, Y, 0] }), col = { P: '#2F7FC8', Q: '#D8702E', R: '#5B9A3A' }[k]; K.box([34, 0.2, 5], 'plaster', { in: q, at: [-5, 2.7, 2.5], bevel: 0, cast: false, m: { color: '#74808B' } }); K.box([34, 0.03, 0.42], 'gloss', { in: q, at: [-5, 2.58, 0.75], bevel: 0, cast: false, m: { color: col } }); for (let x = -20; x < 10; x += 2.5) { K.box([0.14, 0.12, 5], 'steel', { in: q, at: [x, 2.55, 2.5], cast: false, m: { color: '#5D6974' } }); K.box([2.0, 0.04, 0.5], 'glow', { in: q, at: [x + 1.25, 2.58, 2.55], bevel: 0, cast: false, m: { color: '#8FACC6' } }); } A.weld(K, q); A.ticks(K, -4, -0.1, Y - 1.35, {});
        const w = A.crashWall(K, 3.0, 1.75, { at: [0, Y, 0], d: 0.8 }), car = A.shuttle(K, { at: [0, Y, 0], name: k, trim: col }), ns = noseOf(A, K, car, p['d' + k]), mt = A.bigMeter(K, 'DUMMY ' + k, nar ? 14 : 17, { at: [nar ? 1.95 : 2.3, Y - 0.9, 0.35] }); K.cyl(0.04, 0.36, 'steel', { at: [nar ? 1.95 : 2.3, Y - 0.85, 0] });
        const bars = AIM.map(a => K.box([1, 0.5, 0.62], 'gloss', { at: [0, Y - 1.0, 0.36], bevel: 0, m: { color: a[2] } })); K.box([LONG + 0.3, 0.7, 0.04], 'steel', { at: [LX + LONG / 2, Y - 1.0, 0.02], m: { color: '#59646E' } }); return { w, car, ns, mt, bars }; });
      return s => { const c = s.p, i = s.lane || 0, M = marks(c), Y = BAYY[i]; { const a = sc0.sun; if (a) { a.position.y += Y - a.target.position.y; a.target.position.y = Y; } }
        bay.forEach((b, k) => { const o = s.X[k]; b.car.position.x = Math.min(o.x - len[k], -len[k] + o.total + 0.03); b.car.roll(o.x); b.ns.set(o.folds); b.mt.show(f0(o.t > 0 ? o.peak : REF[k]), 'g', o.t > 0 ? (s.over && o.peak > c.needle ? '#FF6A5A' : DC[DSG[k]]) : '#C9D3DC', s.over ? 'highest of the crash' : o.t > 0 ? 'highest so far' : 'at ' + (c.tv - 5) + ' mph'); b.w.press([{ y: 0, z: 0.62, w: 1.25, h: 0.65, k: o.stop || !(o.t > 0) ? 0 : Math.min(1, 0.25 + o.F / 1e6) }]);
          const q = M.rows[k].marks, W2 = [c.wG * q.gentle, c.wS * q.short, c.wC * q.cheap, c.wL * q.light], u = s.over ? soft((since(s) - 1.8) / 1.2) : 0; let x = LX; const sc1 = LONG / Math.max(30, ...M.rows.map(r => r.total)); b.bars.forEach((m, n) => { const l = W2[n] * sc1 * u; m.visible = l > 0.01; m.scale.x = Math.max(0.001, l); m.position.x = x + l / 2; x += l; }); }); };
    }, { radius: 8, focus: [-2.4, 0, 1], env: 0.6, key: 1.9, light: [-0.5, -0.8, 1] });
    if (!sc) { G3.draw(g, S, sc, {}); return; } sc0 = sc;
    const top = K0.HDR || 58, chip = nar ? 26 : 32, y0 = top + chip, H = g.h - y0 - (nar ? 34 : 30), gap = 2, h = Math.floor((H - 2 * gap) / 3), c = S.cam, x = g.ctx; c.fov = 2 * Math.atan(0.44 * h / g.w); c.minDist = 1; if (S.dSet && S.camT === c && Math.abs(c.dist / S.dSet - 1) > 1e-6) S.zf = clamp((S.zf || 1) * c.dist / S.dSet, 0.4, 6); if (S.camT !== c) { S.camT = c; S.zf = 1; }
    x.save(); x.fillStyle = '#0E141E'; x.fillRect(0, 0, g.w, g.h); x.restore(); const flags = MK.rows.filter(r => !r.ok).map(r => r.k), w = MK.winner, hit = X.some(o => o.t > 0);
    DSG.forEach((k, i) => { const r = { x: 0, y: y0 + i * (h + gap), w: g.w, h }, Y = BAYY[i], o = X[i], m = MK.rows[i], len = lengthOf(p['d' + k]), LB = []; c.setViewport(r.w, r.h); const why = S.over && !m.ok ? (nar ? '' : 'breaks a limit: ') + m.limits.filter(q => !q.ok).map(q => ({ length: 'too long', cost: 'too expensive', dial: 'dial over ' + p.needle + ' g', leg: 'too hard for a leg' })[q.what]).join(', ') : ''; const xa = LX - (nar ? 0.15 : 0.4), xb = nar ? 2.95 : 3.6, d = Math.max((xb - xa) / r.w, 2.5 / r.h) * c._k; const zm = !hit ? 0 : S.over ? 1 - soft((since(S) - 1.6) / 1.2) : soft(o.t / 0.004); c.target = [lerp((xa + xb) / 2, nar ? 0.2 : 0.35, zm), Y - 0.6, lerp(1.05, 0.95, zm)]; c.dist = lerp(d, Math.max(3.9 / r.w, 1.98 / r.h) * c._k, zm) * (S.zf || 1); S.dSet = c.dist; c.home = { theta: HOME.trial[0], phi: HOME.trial[1], dist: d };
      S.lane = i; G3.draw(g, S, sc, { rect: r, cam: c, bg: BG }); const all = f0(o.used * 100) + ' of ' + f0(o.total * 100) + ' cm', fold = hit && !why ? (nar ? '' : 'folded ') + all : '';
      if (S.over && zm < 0.5 && !nar) { const e = LX + m.total * mk; LB.push({ at: [e, Y - 1.0, 0.68], text: f0(m.total) + (nar ? '' : ' marks') + (w === k ? (nar ? ' ★' : ', best for you') : ''), colour: w === k ? GOLD : '#E7EDFB', side: 't' }); }
      G3.labels(g, S, LB, { cam: c, rect: { x: 0, y: r.y - 58, w: g.w, h: h + 58 }, avoid: [{ x: g.w - (nar ? 190 : 380), y: r.y, w: nar ? 190 : 380, h: 26 }] });
      x.save(); x.fillStyle = '#0E141E'; x.fillRect(0, r.y - gap - 1, g.w, gap + 2); x.font = '700 ' + (nar ? 11 : 13) + 'px "IBM Plex Sans",sans-serif'; const t = nar ? k : 'DESIGN ' + k, t0 = x.measureText(t).width, tail = why || fold, tw = t0 + (tail ? 14 + x.measureText(tail).width : 0) + 18; if (nar && S.over && zm < 0.5) { const q = spot(c, [LX + m.total * mk, Y - 1.0, 0.68]); x.font = '800 15px "IBM Plex Sans",sans-serif'; x.textAlign = 'left'; x.lineWidth = 3; x.strokeStyle = 'rgba(8,12,20,.9)'; const tm = f0(m.total) + (w === k ? ' ★' : ''); x.strokeText(tm, q.x + 5, q.y + 6); x.fillStyle = w === k ? GOLD : '#F2F6FC'; x.fillText(tm, q.x + 5, q.y + 6); x.font = '700 11px "IBM Plex Sans",sans-serif'; } const X0t = g.w - tw; x.fillStyle = 'rgba(9,13,23,.88)'; x.fillRect(X0t, r.y, tw, 23); x.fillStyle = DC[k]; x.fillRect(g.w - 4, r.y, 4, 23); x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(t, X0t + 9, r.y + 12); if (tail) { x.fillStyle = why ? '#FF8A7A' : '#DCE6F4'; x.fillText(tail, X0t + 21 + t0, r.y + 12); } x.restore(); });
    /* what each aim is worth to the student: four chips, a gold ring on each */
    x.save(); x.fillStyle = '#0E141E'; x.fillRect(0, top - 1, g.w, chip + 1); x.textBaseline = 'middle'; x.font = '600 ' + (nar ? 11 : 13) + 'px "IBM Plex Sans",sans-serif'; const cy = top + chip / 2; let cx = nar ? 6 : 16; if (!nar) { x.fillStyle = '#A9B6D3'; x.fillText('what matters to you:', cx, cy); cx += x.measureText('what matters to you:').width + 14; } AIM.forEach(([key, name, col]) => { const t = name + ' × ' + p[key], tw = x.measureText(t).width; x.fillStyle = 'rgba(255,211,107,.18)'; x.strokeStyle = '#FFD36B'; x.lineWidth = 2; x.beginPath(); x.arc(cx + 9, cy, nar ? 8 : 10, 0, Math.PI * 2); x.fill(); x.stroke(); x.fillStyle = col; x.beginPath(); x.arc(cx + 9, cy, nar ? 4 : 5, 0, Math.PI * 2); x.fill(); x.fillText(t, cx + (nar ? 20 : 25), cy); g.handle(cx + 9, cy, nar ? 13 : 15, key); cx += tw + (nar ? 29 : 48); }); x.restore();
    const head = !hit ? 'Three fronts, one wall, ' + num(p.tv) + ' mph' : !S.over ? ms(X[0].t) + ' thousandths of a second after touching' : w == null ? 'Every design breaks a limit: none may be sold' : flags.length === 2 ? 'Only ' + w + ' keeps every limit, so it wins whatever matters to you' : (w === 'tie' ? 'A tie for the best' : 'With what matters to you, ' + w + ' is best') + (flags.length ? '. ' + flags[0] + ' breaks a limit, whatever its marks' : '');
    K0.header(g, head, nar ? (S.over ? 'bars: marks for each criterion (aim)' : 'g: times the pull of gravity') : S.over && flags.length === 2 && p.tv > 35 ? 'a broken constraint (limit) counts more than any marks. Try 35 mph: then your choice of aims decides' : 'bars: marks for each criterion (aim) × how much it matters to you · a broken constraint (limit) cannot win · g = times the pull of gravity');
  }
  const spot = (c, p) => { const q = c.project(p), o = c._rect || { x: 0, y: 0 }; return { x: q.x + o.x, y: q.y + o.y }; };      // where a point of the scene lies on the whole stage
  /* on a phone: bare words with a dark edge, for places with no room for a label */
  const bare = (g, t, X, Y, col, al, px) => { const x = g.ctx; x.save(); x.font = '700 ' + (px || 11) + 'px "IBM Plex Sans",sans-serif'; x.textAlign = al; x.textBaseline = 'middle'; x.lineWidth = 3.5; x.lineJoin = 'round'; x.strokeStyle = 'rgba(8,12,20,.92)'; x.strokeText(t, X, Y); x.fillStyle = col; x.fillText(t, X, Y); x.restore(); };
  let sc0 = null, scC = null; const sunTo = (sc, Y) => { const a = sc && sc.sun; if (a) { a.position.y += Y - a.target.position.y; a.target.position.y = Y; } };

  /* ---------------- 7 · sign for it ---------------- */
  const EXTRA = ['foam,foam,foam', 'foam,paper,alu', 'alu,alu,alu', 'foam,alu,alu,alu', 'paper,alu,tube', 'foam,alu,tube,tube', 'tube,tube', 'foam,paper,alu,alu,alu', 'paper,alu,alu,alu,alu,alu,alu', 'foam,tube,tube', 'alu,alu,alu,alu'];
  const SIGN = p => !p.evid || p.evid === p.say;                    // then the question is not the dial but whether the customer signs
  const FAIL = (p, k) => ({ held: 'it did not hold at ' + p.say + ' mph', evidence: p.evid ? 'the evidence stops at ' + p.evid : 'there is no evidence', price: 'the card hides what you gave up', length: 'the front is too long for this customer', leg: 'it is too hard for a leg in the city', speed: 'this customer drives faster than that' })[k];
  const MX = l => -9.4 + (l - 0.2) / 1.2 * 3.6, MY = gg => -2.4 + clamp((gg - 10) / 50, 0, 1.06) * 4.2;
  function drawPromise(S, g) {
    const p = S.p, G3 = window.GL3, K0 = kit(), A = A3(), o = S.X[0], E = promiseEnd(p), d = p['d' + p.pick];
    S.nar = phone(g); const sc = G3.scene(S, ['promise', p.dP, p.dQ, p.dR, p.pick].join('|'), K => {
      const T = K.T; A.testHall(K, { x0: -11.5, x1: 4, w: 9.5 }); const w = A.crashWall(K, 3.4, 1.75, { at: [0, -0.6, 0] }), sh = A.shuttle(K, { at: [0, -0.6, 0], name: p.pick, trim: { P: '#2F7FC8', Q: '#D8702E', R: '#5B9A3A' }[p.pick] }), ns = noseOf(A, K, sh, d), len = lengthOf(d), mt = A.bigMeter(K, 'DUMMY', 13, { at: [-1.4, -3.0, 0] });
      K.box([5.8, 5.7, 0.03], 'gloss', { at: [-8.05, -0.5, 0.0], bevel: 0.01, m: { color: '#1D2A38', roughness: 0.5 } }); for (let l = 0.2; l <= 1.41; l += 0.2) { K.box([0.012, 4.5, 0.004], 'glow', { at: [MX(l), -0.25, 0.02], bevel: 0, cast: false, m: { color: '#5D7C96' } }); A.words(K, 0.58, 0.30, l.toFixed(1), { at: [MX(l), -2.72, 0.024], ink: '#DCE9F2', glow: true, px: 128 }); } A.words(K, 2.9, 0.72, 'dial, g   →', { at: [-10.46, -0.3, 0.024], rot: [0, 0, Math.PI / 2], ink: '#FFE2A8', glow: true, px: 256 }); for (let q = 10; q <= 60; q += 10) { K.box([3.9, 0.012, 0.004], 'glow', { at: [-7.6, MY(q), 0.02], bevel: 0, cast: false, m: { color: '#5D7C96' } }); if (q % 20 === 0) A.words(K, 0.62, 0.50, String(q), { at: [-9.64, MY(q) + 0.02, 0.024], ink: '#DCE9F2', glow: true, px: 128 }); } A.words(K, 4.2, 0.34, 'length of the front, m   →', { at: [-7.6, -3.08, 0.024], ink: '#FFE2A8', glow: true, px: 768 });
      const all = mapOf(EXTRA.concat([p.dP, p.dQ, p.dR]), 35), little = A.shuttle(K, {}); little.scale.setScalar(1); const geo = A.bake(K, little, { min: 0.1 }); little.visible = false; const small = K.swarm(all.length, geo, 'gloss', { m: { color: '#FFFFFF', roughness: 0.4, side: T.DoubleSide } }), q0 = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), 0.0); all.forEach((m, i) => { const me = i - EXTRA.length, k = me >= 0 ? 0.20 : 0.115; small.at(i, MX(m.len) + 0.28 * (me >= 0 ? 1 : 0.6), MY(m.g), 0.02, k, q0); small.tint(i, me >= 0 ? DC[DSG[me]] : m.edge ? '#E8E2D2' : '#7F8A94'); }); small.done(); const ed = all.filter(m => m.edge).sort((a, b) => a.len - b.len); if (ed.length > 1) K.tube(ed.map(m => [MX(m.len), MY(m.g), 0.035]), 0.016, 'glow', { m: { color: '#FFD36B' }, cast: false, tension: 0.05 });
      const me = all[EXTRA.length + DSG.indexOf(p.pick)], bm = K.mesh(new T.CylinderGeometry(0.24, 0.52, 1.7, 40, 1, true).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: '#FFF0C0', transparent: true, opacity: 0.06, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }), { at: [MX(me.len), MY(me.g), 0.85], cast: false, receive: false }); void bm;
      K.box([5.5, 0.10, 2.88], 'gloss', { at: [-3.9, 4.3, 2.55], bevel: 0.04, m: { color: '#8A5A34' } }); const cd = K.screen(5.28, 2.64, { at: [-3.9, 4.24, 2.55], rot: [Math.PI / 2, 0, 0], px: 1400 });
      return s => { const c = s.p, q = s.X[0], e = promiseEnd(c); sh.position.x = Math.min(q.x - len, -len + q.total + 0.03); sh.roll(q.x); ns.set(q.folds); w.press([{ y: 0, z: 0.62, w: 1.25, h: 0.65, k: q.stop || !(q.t > 0) ? 0 : Math.min(1, 0.25 + q.F / 1e6) }]); mt.show(f0(q.t > 0 ? q.peak : 0), 'g', DC[c.pick], s.over ? 'highest of the crash' : q.t > 0 ? 'highest so far' : 'customer’s test');
        cd.paint([c.pick, c.who, c.say, c.evid, c.gave, s.over, s.nar].join(), (x, W, H) => { const u = W / 4.4; x.fillStyle = '#F6F1E3'; x.fillRect(0, 0, W, H); if (s.nar) { x.textBaseline = 'middle'; [['Safe up to ' + c.say + ' mph', 'held'], [c.evid ? 'Tested at ' + c.evid + ' mph' : 'Not tested', 'evidence'], ['Trade-off: ' + { length: 'longer', gentle: 'harder stop', cost: 'dearer', none: 'none' }[c.gave], 'price']].forEach(([t, k], i) => { const y = (0.36 + i * 0.52) * u, ok = e.checks.find(z => z.what === k).ok; x.textAlign = 'left'; x.fillStyle = '#1D3A5C'; x.font = '800 ' + 0.36 * u + 'px "IBM Plex Sans",sans-serif'; x.fillText(t, 0.16 * u, y, W * 0.80); if (s.over) { x.textAlign = 'right'; x.fillStyle = ok ? '#1D7A4C' : '#C2261C'; x.font = '800 ' + 0.44 * u + 'px "IBM Plex Sans",sans-serif'; x.fillText(ok ? '✓' : '✗', W - 0.14 * u, y); } }); if (s.over) { x.textAlign = 'center'; x.fillStyle = e.signed ? '#1D7A4C' : '#C2261C'; x.font = '800 ' + 0.46 * u + 'px "IBM Plex Sans",sans-serif'; x.fillText(e.signed ? 'SIGNED' : 'SENT BACK', W / 2, 1.92 * u, W * 0.92); } x.textAlign = 'left'; return; } const line = (t, y, px, col, w2) => { x.fillStyle = col || '#26303A'; x.font = (w2 || 600) + ' ' + px * u + 'px "IBM Plex Sans",sans-serif'; x.textBaseline = 'middle'; x.fillText(t, 0.18 * u, y * u); }; line('PROMISE TO THE ' + WHO[c.who].toUpperCase(), 0.22, 0.19, '#1D3A5C', 800); const rows = [['Front ' + c.pick + ' is safe up to ' + c.say + ' mph', 'held'], ['Evidence: ' + (c.evid ? 'our own crash at ' + c.evid + ' mph' : 'none'), 'evidence'], ['Trade-off, what we gave up: ' + GAVE[c.gave], 'price']]; rows.forEach(([t, k], i) => { const y = 0.62 + i * 0.36, ok = e.checks.find(z => z.what === k).ok; line(t, y, 0.185); if (s.over) { x.fillStyle = ok ? '#1D7A4C' : '#C2261C'; x.font = '800 ' + 0.26 * u + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'right'; x.fillText(ok ? '✓' : '✗', W - 0.2 * u, y * u); x.textAlign = 'left'; } }); if (s.over) { x.save(); x.translate(3.05 * u, 1.86 * u); x.rotate(-0.10); x.strokeStyle = x.fillStyle = e.signed ? '#1D7A4C' : '#C2261C'; x.lineWidth = 8; x.strokeRect(-1.0 * u, -0.22 * u, 2.0 * u, 0.44 * u); x.font = '800 ' + 0.26 * u + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.fillText(e.signed ? 'SIGNED' : 'SENT BACK', 0, 0.01 * u); x.restore(); } else line('customer’s own crash: running …', 1.86, 0.15, '#7A746A', 500); }); };
    }, { radius: 8, focus: [-4, 0, 1], env: 0.55, key: 1.9, light: [-0.5, -0.7, 1], frame: [[-10.8, -3.1, 0], [0.6, 4.2, 2.6]], view: { theta: HOME.promise[0], phi: HOME.promise[1] } });
    G3.draw(g, S, sc, { bg: BG }); const nar = phone(g), all = mapOf([p.dP, p.dQ, p.dR], 35), LB = all.map((m, i) => ({ at: [MX(m.len), MY(m.g), 0.35], text: DSG[i] + (nar ? '' : ': ' + f0(m.g) + ' g, ' + m.len.toFixed(1) + ' m'), colour: DC[DSG[i]], side: nar && DSG[i] === 'Q' ? -2.3 : 't', r: DSG[i] === 'R' && !nar ? 44 : 12 })); if (o.t > 0 && !nar) LB.push({ at: [Math.min(0, o.x) - 0.3, -1.2, 0.9], text: f0(o.left * 100) + ' cm of folding left', colour: o.bottomed ? '#FF8A7A' : '#7CF0B0', side: 'b' }); G3.labels(g, S, LB); all.forEach((m, i) => G3.handle(g, S, [MX(m.len) - 0.25, MY(m.g), 0.05], 'pick' + DSG[i], { r: 10 })); ['say', 'evid', 'gave'].forEach((k, i) => G3.handle(g, S, nar ? [-6.86, 4.2, 2.55 + 1.32 - (0.36 + i * 0.52) * 1.2] : [-6.75, 4.2, 2.55 + 1.32 - (0.62 + i * 0.36) * 1.2], k, { r: nar ? 7 : 9 }));
    const bad = E.checks.filter(q => !q.ok), head = !(o.t > 0) ? 'You promise the ' + WHO[p.who] + ': safe up to ' + p.say + ' mph. The customer tests it' : !S.over ? (o.bottomed ? 'The front is used up, and the car is still moving' : ms(o.t) + ' thousandths of a second after touching') : E.signed ? 'Signed: the crash held, the evidence backs it, and the price is on the card' : 'Sent back: ' + bad.slice(0, 2).map(q => FAIL(p, q.what)).join(', and ');
    K0.header(g, head, nar ? 'floor map: every front tested at 35 mph' : 'floor map at 35 mph · grey: other fronts tested · gold line: nothing beats these on both · g = times the pull of gravity');
  }
  function drawStage(S, g) { ({ throw: drawThrow, couple: drawCouple, ram: drawRam, crumple: drawCrumple, build: drawBuild, trial: drawTrial, promise: drawPromise })[S.p.setup](S, g); }

  function onDrag(S, e) {
    const p = S.p, set = (k, v) => { if (p[k] !== v) { p[k] = v; setup(S); } };
    if (e.phase === 'start') { S.pull = 0; S.v0 = Object.assign({}, p); if (e.id === 'tair') set('tair', !p.tair); if (e.id === 'lasso') { const K = ['wagons', 'loco', 'all']; p.lasso = K[(K.indexOf(p.lasso) + 1) % 3]; } if (/^b[1-6]$/.test(e.id)) { const K = ['foam', 'paper', 'alu', 'tube', 'solid', 'none']; set(e.id, K[(K.indexOf(p[e.id]) + 1) % 6]); } if (/^pick/.test(e.id)) set('pick', e.id[4]); if (/^park/.test(e.id)) set('park', p.park === e.id[4] ? 'none' : e.id[4]); if (/^w[GSCL]$/.test(e.id)) p[e.id] = (p[e.id] + 1) % 4; if (e.id === 'say') { const V = [25, 30, 35, 40, 45]; set('say', V[(V.indexOf(p.say) + 1) % 5]); } if (e.id === 'evid') { const V = [0, 30, 35, 40]; set('evid', V[(V.indexOf(p.evid) + 1) % 4]); } if (e.id === 'gave') { const V = Object.keys(GAVE); set('gave', V[(V.indexOf(p.gave) + 1) % V.length]); } return; } if (e.phase !== 'move') return;
    if (e.id === 'tF') { S.pull += e.dx - e.dy; set('tF', Math.round(clamp(S.v0.tF + S.pull * 5, 0, 1000) / 50) * 50); }
    if (e.id === 'cF') { const x = onPlane(S, e, [RL, -1.75, 0.45], [1, 0, 0], [0, 0, 1], p.cF * KN, 0)[0]; set('cF', Math.round(clamp((x - 0.35) / KN, 0, 200) / 5) * 5); }
    if (e.id === 'vL') { S.pull += e.dx; set('vL', Math.round(clamp(S.v0.vL + S.pull * 0.08, 0, 20) * 2) / 2); } if (e.id === 'vR') { S.pull -= e.dx; set('vR', Math.round(clamp(S.v0.vR + S.pull * 0.08, 0, 20) * 2) / 2); }
    if (e.id === 'part') { S.pull += Math.abs(e.dx) * Math.sign(e.dx); p.part = Math.round(clamp(S.v0.part + S.pull * 0.6, 0, 100)); }
    if (/^l[AB]$/.test(e.id)) { S.pull += e.dx; set(e.id, Math.round(clamp(S.v0[e.id] + S.pull * 0.006, 0.2, 1.2) * 20) / 20); } if (/^s[AB]$/.test(e.id)) { S.pull -= e.dy; set(e.id, Math.round(clamp(S.v0[e.id] + S.pull * 5, 50, 1000) / 10) * 10); }
    if (e.id === 'door') { const x = onPlane(S, e, [0.03, -1.35, 1.95], [1, 0, 0], [0, 0, 1], p.door, 0)[0]; set('door', Math.round(clamp(x, 0.4, 1.4) * 10) / 10); }
  }
  function onPointer(S, x, y, down, type) { if (type === 'pointerdown' && kit()) kit().chipHit(S, x, y); }

  /* ============================================================
     GRAPHS, READOUTS, WORDS
     ============================================================ */
  const waits = (g, text) => { const c = g.ctx; c.clearRect(0, 0, g.w, g.h); c.save(); c.fillStyle = g.theme['text-2']; c.font = '500 13px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, g.w / 2, g.h / 2, g.w - 24); c.restore(); };
  const sgn = v => (v > 0.05 ? '+' : '') + f1(v);
  function plot1(S, g) {
    const p = S.p, K = kit(), H = S.hist, end = H[H.length - 1];
    if (p.setup === 'throw') { const P = g.Plot({ xmin: 0, xmax: Math.max(3, end[0] * 1.04), ymin: 0, ymax: Math.max(1, ...H.map(q => q[1])) * 1.15, xlabel: 'seconds', ylabel: 'speed of the cart, m/s', xfmt: num, yfmt: num }).frame(); P.clip(() => P.line(H.map(q => [q[0], q[1]]), GO, 2.6)); return; }
    if (p.setup === 'couple') { const f = trainForces(p), P = g.Plot({ xmin: 0, xmax: 12, ymin: 0, ymax: Math.max(1, f.a * 12) * 1.12, xlabel: 'seconds', ylabel: 'speed of the train, m/s', xfmt: f0, yfmt: num }).frame(); P.clip(() => P.line(H.map(q => [q[0], q[1]]), GO, 2.6)); return; }
    if (p.setup === 'ram') { const e = ramEnd(p); if (!e.met) return waits(g, 'They never meet, so there is no force to plot'); const pk = e.peak >= 1e6 ? [1e6, 'MN'] : e.peak >= 1000 ? [1000, 'kN'] : [1, 'N'], T = (e.t[e.t.length - 1] || 0.1) * 1000, ym = e.peak / pk[0] * 1.15, k = K.plotKey(g, [{ c: CB, label: 'push on the ' + (p.mR < 0.01 ? 'ball' : 'right one') }, { c: CA, label: 'push on the left one' }]), P = g.Plot({ xmin: 0, xmax: T, ymin: -ym, ymax: ym, pad: { t: k.t }, xlabel: 'thousandths of a second', ylabel: pk[1], xfmt: num, yfmt: v => f1(v).replace(/\.0$/, '') }).frame(); P.clip(() => { const L2 = H.filter(q => q[0] >= 0); P.hline(0, 'rgba(231,237,251,.5)'); P.line(L2.map(q => [q[0] * 1000, q[1] / pk[0]]), CB, 2.4); P.line(L2.map(q => [q[0] * 1000, -q[1] / pk[0]]), CA, 2.4); }); k.draw(P); return; }
    if (p.setup === 'build') { const d = buildOf(p), all = foldOf(d); if (!all) return waits(g, 'Nothing here folds'); const ym = Math.max(...blocksOf(d).filter(b => b.fold > 0).map(b => b.F)) / 1000 * 1.25, P = g.Plot({ xmin: 0, xmax: all * 100, ymin: 0, ymax: ym, xlabel: 'cm squeezed', ylabel: 'push of the press, kN', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => P.line(H.filter((q, i) => i).map(q => [q[0] * 100, q[1] / 1000]), PINK, 2.6)); return; }
    const L3 = p.setup === 'crumple' ? [['A', front(p, 'A'), CA], ['B', front(p, 'B'), CB]] : p.setup === 'trial' ? DSG.map(k => [k, p['d' + k], DC[k]]) : [[p.pick, p['d' + p.pick], DC[p.pick]]], mph = p.setup === 'crumple' ? p.cv : p.setup === 'trial' ? p.tv : p.say, R = L3.map(q => crashRun(q[1], mph)), seen = R.map((r, i) => { const now = S.X[i] ? S.X[i].t : 0; let m = 0; for (let j = 0; j < r.t.length && r.t[j] <= now; j++) m = Math.max(m, r.F[j] / CAR.m / G); return m; }), tm = Math.max(60, ...S.X.map(c => Math.min(c.t, c.tStop != null ? c.tStop : c.t) * 1000)) * 1.08, ym = Math.max(60, ...seen) * 1.12, k = K.plotKey(g, L3.map((q, i) => ({ c: q[2], label: q[0] })), p.setup === 'promise' ? 'at the promised ' + p.say + ' mph' : 'at ' + mph + ' mph'), P = g.Plot({ xmin: 0, xmax: tm, ymin: 0, ymax: ym, pad: { t: k.t }, xlabel: 'thousandths of a second', ylabel: 'dummy’s dial, g', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { if (p.setup === 'trial') { P.hline(p.needle, 'rgba(255,85,72,.7)', [4, 3]); P.tag(tm * 0.98, p.needle, 'limit', '#FF8A7A', 'right', -8); } R.forEach((r, i) => { const now = S.X[i] ? S.X[i].t : 0, pts = []; for (let j = 0; j < r.t.length; j++) if (r.t[j] <= now) pts.push([r.t[j] * 1000, r.F[j] / CAR.m / G]); P.line(pts, L3[i][2], 2.4); }); }); k.draw(P);
  }
  function plot2(S, g) {
    const p = S.p, K = kit();
    if (p.setup === 'throw') { const e = throwEnd(p), n = S.T.balls.length; if (!n || !e.gains.length) return waits(g, 'What each ball adds to the cart’s speed is drawn here'); const P = g.Plot({ xmin: 0.4, xmax: p.tn + 0.6, ymin: 0, ymax: Math.max(0.1, ...e.gains) * 1.2, xticks: Array.from({ length: p.tn }, (_, i) => i + 1), xlabel: 'ball number', ylabel: 'speed gained, m/s', xfmt: f0, yfmt: num2 }).frame(); e.gains.slice(0, n).forEach((v, i) => P.bar(i + 1, v, 0.34, 0, GO)); return; }
    if (p.setup === 'couple') { if (S.K.t <= 5) return waits(g, 'After you answer: the same sum for three lines'); const W3 = ['wagons', 'loco', 'all'], R = W3.map(w => lassoOf(p, w)), P = g.Plot({ xmin: -0.6, xmax: 2.6, ymin: 0, ymax: Math.max(0.1, ...R.map(r => r.a)) * 1.35, xticks: [0, 1, 2], xfmt: i => ['round the wagons', 'round the locomotive', 'round it all'][i] || '', ylabel: 'gained each second, m/s', yfmt: num2 }).frame(); R.forEach((r, i) => { P.bar(i, r.a, 0.3, 0, W3[i] === p.lasso ? '#FFE27A' : '#7D8E9C'); P.tag(i, r.a, kN(r.net) + ' ÷ ' + num(r.mass / 1000) + ' t', '#E7EDFB', 'center', -9); }); return; }
    if (p.setup === 'ram') { if (!S.over) return waits(g, 'After the crash: how much each velocity changed'); const e = ramEnd(p), v = [Math.abs(e.dvL), Math.abs(e.dvR)], P = g.Plot({ xmin: -0.7, xmax: 1.7, ymin: 0, ymax: Math.max(0.5, ...v) * 1.3, xticks: [0, 1], xfmt: i => i ? p.mR < 0.01 ? 'tennis ball' : 'right, ' + num(p.mR) + ' t' : i === 0 ? 'left, ' + num(p.mL) + ' t' : '', ylabel: 'change of velocity, m/s', yfmt: num }).frame(); v.forEach((q, i) => { P.bar(i, q, 0.3, 0, i ? CB : CA); P.tag(i, q, (q < 0.05 && q > 0 ? 'under 0.05' : f1(q)) + ' m/s', '#E7EDFB', 'center', -9); }); return; }
    if (p.setup === 'crumple') { if (!S.over) return waits(g, 'After the crash: the dial for every strength of front'); const ln = p.lB, a = []; for (let s = 50; s <= 1000; s += 10) a.push([s, crashRun({ strength: s, length: ln }, p.cv).peak]); const P = g.Plot({ xmin: 0, xmax: 1000, ymin: 0, ymax: 230, xlabel: 'strength of a front ' + ln.toFixed(2).replace(/0$/, '') + ' m long, kN', ylabel: 'dial’s peak, g', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.line(a, '#E7EDFB', 2.2); P.dot(p.sB, crashRun(front(p, 'B'), p.cv).peak, 5, CB, '#0B0F18'); P.tag(p.sB, crashRun(front(p, 'B'), p.cv).peak, 'B', CB, 'left', -10, 5); if (p.lA === p.lB) { P.dot(p.sA, crashRun(front(p, 'A'), p.cv).peak, 5, CA, '#0B0F18'); P.tag(p.sA, crashRun(front(p, 'A'), p.cv).peak, 'A', CA, 'left', -10, 5); } }); return; }
    if (p.setup === 'build') { if (!S.over) return waits(g, 'After the press: how close you are to each limit'); const L4 = limits(p, buildOf(p)), P = g.Plot({ xmin: -0.6, xmax: 3.6, ymin: 0, ymax: 1.6, xticks: [0, 1, 2, 3], xfmt: i => ['length', 'cost', 'dummy’s dial', 'leg test'][i] || '', ylabel: 'share of the limit', yfmt: v => f0(v * 100) + ' %' }).frame(); P.clip(() => { L4.forEach((q, i) => { const v = Math.min(1.55, q.value / q.limit); P.bar(i, v, 0.32, 0, q.ok ? '#5FC78F' : '#FF6A5A'); P.tag(i, v, (q.unit === '$' ? '$' + big(q.value) : (q.what === 'length' ? q.value.toFixed(1) : f0(q.value)) + ' ' + q.unit), '#E7EDFB', 'center', -9); }); P.hline(1, 'rgba(255,85,72,.8)', [4, 3]); }); return; }
    if (!S.over) return waits(g, 'After the crash: the dial at every speed'); const L3 = p.setup === 'trial' ? DSG : [p.pick], a = L3.map(k => { const r = []; for (let v = 10; v <= 50; v += 0.5) r.push([v, crashRun(p['d' + k], v).peak]); return r; }), k2 = K.plotKey(g, L3.map(k => ({ c: DC[k], label: k }))), P = g.Plot({ xmin: 10, xmax: 50, ymin: 0, ymax: 100, pad: { t: k2.t }, xlabel: 'speed into the wall, mph', ylabel: 'dial’s peak, g', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { const v = p.setup === 'trial' ? p.tv : p.say; P.vline(v, 'rgba(255,211,107,.6)', [4, 3]); P.tag(v, 92, v + ' mph', GOLD, 'left', 0); if (p.setup === 'promise' && p.evid) { P.vline(p.evid, 'rgba(124,240,176,.6)', [2, 3]); P.tag(p.evid, 80, 'tested', '#7CF0B0', 'right', 0); } a.forEach((r, i) => P.line(r, DC[L3[i]], 2.4)); }); k2.draw(P);
  }
  function readouts(S) {
    const p = S.p, q = '?', r = (label, value, unit, hint, flag) => ({ label, value: String(value), unit: value === q ? '' : unit, hint, flag });
    if (p.setup === 'throw') { const T = S.T, F = T.shot ? p.tF : 0; return [r('Machine pushes ball', big(F), 'N ' + throwWays(p).ball, F ? 'for 0.1 s' : 'between pushes'), r('Ball pushes machine', big(F), 'N ' + throwWays(p).cart, F ? 'for 0.1 s' : 'between pushes', 'accent'), r('Speed of the cart', f2(T.v), 'm/s'), r('Each ball gains', num(p.tF * 0.1 / p.tm), 'm/s', 'in 0.1 s of push'), r('Cart, machine and balls', f0(T.M), 'kg', T.left + ' balls left'), r('Air', p.tair ? 'normal' : 'none', '')]; }
    if (p.setup === 'couple') { const f = S.K, l = lassoOf(p); const kn = S.K.t > 5; return [r('Net force inside the line', kn ? f0(l.net / 1000) : q, 'kN', 'forward', 'accent'), r('Mass inside the line', num(l.mass / 1000), 't'), r('It gains', kn ? num2(l.a) : q, 'm/s each second', 'net force ÷ mass'), r('Rails push the locomotive', f0(f.F / 1000), 'kN', f.slip ? 'the wheels slip' : 'the wheels grip'), r('First coupling', f0(f.pull[0] / 1000), 'kN', S.K.t > 5 ? 'on each side of it' : 'pulls the wagon forward'), r('Speed', f1(f.v), 'm/s')]; }
    if (p.setup === 'ram') { const M = S.M, e = ramEnd(p), o = S.over && e.met, FS = F => F < 1000 ? [f0(F), 'N'] : [F / 1000 < 9.95 ? f1(F / 1000) : f0(F / 1000), 'kN']; return [r('Push on the left one', FS(M.F)[0], FS(M.F)[1], 'to the left'), r('Push on the right one', FS(M.F)[0], FS(M.F)[1], 'to the right', 'accent'), r('Left: velocity', sgn(M.L.v), 'm/s', num(p.mL) + ' t'), r('Right: velocity', sgn(M.R.v), 'm/s', loadKg(p)), r('Highest push', o ? FS(e.peak)[0] : q, o ? FS(e.peak)[1] : '', o ? 'the same for both' : null), r('They touched for', o ? ms(e.t[e.t.length - 1]) : q, 'ms', 'thousandths of a second')]; }
    if (p.setup === 'crumple') { const R = ['A', 'B'].map(k => crashRun(front(p, k), p.cv)), o = S.over; return ['A', 'B'].flatMap((k, i) => [r('Dummy ' + k + ': peak', o ? f0(R[i].peak) : q, 'g', p['s' + k] + ' kN, ' + p['l' + k] + ' m front', i ? null : 'accent'), r(k + ' stopped in', o ? ms(R[i].tStop) : q, 'ms'), r(k + ': folding left', o ? f0(R[i].left * 100) : q, 'cm', o && R[i].bottomed ? 'the front ran out' : null)]); }
    if (p.setup === 'build') { const d = buildOf(p), L4 = limits(p, d), o = S.over; return [r('Length', lengthOf(d).toFixed(1), 'm', 'limit ' + p.door.toFixed(1) + ' m', 'accent'), r('Cost', '$' + big(bill(d)), '', 'limit $' + big(p.purse)), r('Dummy’s dial at ' + p.bv + ' mph', o ? f0(L4[2].value) : q, 'g', 'limit ' + p.needle + ' g'), r('Push on the test leg', o || S.leg >= 1 ? big(L4[3].value) : q, 'kN', 'limit 90 kN'), r('Adds', mass(d), 'kg', 'an aim: lighter is better'), r('Every joint reads', f0(S.Pz.F / 1000), 'kN'), r('Parked as', S.parked || 'not yet', '', 'for the trial')]; }
    if (p.setup === 'trial') { const M = marks(p), o = S.over; return M.rows.map(x => r('Design ' + x.k, o ? f0(x.run.peak) : q, 'g', o ? f0(x.total) + ' marks' + (x.ok ? '' : ', over a limit') : p['d' + x.k].split(',').length + ' blocks')).concat([r('Best for you', o ? (M.winner == null ? 'none' : M.winner === 'tie' ? 'a tie' : M.winner) : q, '', 'over a limit cannot win', 'accent')]); }
    const E = promiseEnd(p), o = S.over; return [r('Promised', p.say, 'mph', 'to the ' + WHO[p.who], 'accent'), r('Customer’s dial', o ? f0(E.run.peak) : q, 'g', 'their limit ' + BUYER[p.who].dial + ' g'), r('Folding left', o ? f0(E.run.left * 100) : q, 'cm'), r('Your evidence', p.evid ? p.evid + ' mph' : 'none', '', p.evid ? f0(E.proof.peak) + ' g' : null), r('Front ' + p.pick, lengthOf(p['d' + p.pick]).toFixed(1), 'm', '$' + big(bill(p['d' + p.pick])))];
  }
  const PLAIN = {
    throw: 'push of A on B = push of B on A, the other way. A rocket pushes on what it throws out',
    couple: 'only forces from outside the line, on what is inside it, change its motion',
    ram: 'the push is the same on both; velocity gained = push × time ÷ mass',
    crumple: 'push × time = mass × change of velocity. More time to stop means a smaller push',
    build: 'a limit is a line you may not cross; an aim is something you want more of',
    trial: 'first strike out what breaks a limit, then add up marks × how much each aim matters',
    promise: 'a promise is worth the evidence behind it, and it names its price'
  };
  function equation(S) {
    const p = S.p;
    if (p.setup === 'throw') return '<i>F</i><sub>ball on cart</sub> = −<i>F</i><sub>cart on ball</sub>. Cart gains <i>Ft</i> ÷ <i>m</i> = ' + big(p.tF) + ' × 0.1 ÷ ' + f0(p.tc + (p.tn - 1) * p.tm) + ' = <b>' + num2(p.tF * 0.1 / (p.tc + (p.tn - 1) * p.tm)) + ' m/s</b> from the first ball';
    if (p.setup === 'couple') { if (S.K.t <= 5) return '<i>a</i> = <i>F</i><sub>net</sub> ÷ <i>m</i>, for whatever is inside the line'; const l = lassoOf(p); return '<i>a</i> = <i>F</i><sub>net</sub> ÷ <i>m</i> = ' + big(l.net) + ' N ÷ ' + big(l.mass) + ' kg = <b>' + num2(l.a) + ' m/s²</b>'; }
    if (p.setup === 'ram') { const e = ramEnd(p); return '<i>m</i><sub>1</sub>Δ<i>v</i><sub>1</sub> = −<i>m</i><sub>2</sub>Δ<i>v</i><sub>2</sub>' + (S.over && e.met ? ': impulse <b>' + big(e.J) + ' N·s</b> on each, opposite ways' : ' (momentum is conserved)'); }
    if (p.setup === 'crumple') return 'impulse <i>F</i>Δ<i>t</i> = <i>m</i>Δ<i>v</i> = 1,400 × ' + f1(p.cv * MPH) + ' = <b>' + big(CAR.m * p.cv * MPH) + ' N·s</b> for every front';
    if (p.setup === 'build') return '<i>a</i> = <i>F</i><sub>fold</sub> ÷ <i>m</i>: a joint at ' + f0(S.Pz.F / 1000) + ' kN means <b>' + f0(S.Pz.F / CAR.m / G) + ' g</b> for a car of 1,400 kg';
    if (p.setup === 'trial') { const m = marks(p).rows[0].marks; return 'marks for P = ' + p.wG + ' × ' + num(m.gentle) + ' + ' + p.wS + ' × ' + num(m.short) + ' + ' + p.wC + ' × ' + num(m.cheap) + ' + ' + p.wL + ' × ' + num(m.light) + (S.over ? ' = <b>' + f0(marks(p).rows[0].total) + '</b>' : ''); }
    const c = crashRun(p['d' + p.pick], p.say); return 'fastest speed this front can stop' + (S.over ? ': <b>' + f0(fastestSafe(p['d' + p.pick])) + ' mph</b>, with ' + f0(c.total * 100) + ' cm of folding' : ', from its folding length and the push of each block');
  }
  const EQ_NOTE = S => ({
    throw: 'The chamber is NASA’s largest, 30.5 m wide and 37.2 m high. The cart is imagined. The balls fall, because the chamber is on Earth; with the air pumped out nothing else touches them.',
    couple: 'A locomotive of 80 t and wagons of 40 t. Dry rails can push with about a quarter of the locomotive’s weight, oily ones with a twentieth. Rolling friction and air are left out.',
    ram: 'The trolleys, and the way their noses fold, are invented; the two pushes come from one contact force, so they are equal at every moment. The dummies ride with the trolleys, with no belt or airbag.',
    crumple: 'A car of 1,400 kg against a wall that does not move. A front folds at one steady push and can lose three quarters of its length; then the stiff cabin meets the wall. The dummy moves with the cabin, with no belt or airbag. No real car is modelled.',
    build: 'Folding forces, prices and masses of the blocks are chosen for this lab. In a real car the parts are shaped so that they fold in a planned order, and belts and airbags do part of the work.',
    trial: 'Marks run from 0 to 10: gentle 10 g is full marks, 60 g none; short 0.2 m, 1.4 m; cheap $0, $800; light 0 kg, 50 kg. The United States tests new cars at 35 mph into a wall.',
    promise: 'The customers and their needs are invented. The dial goes up in steps, because each kind of block folds at its own steady push.'
  })[S.p.setup];

  /* ---------------- predict first ---------------- */
  const opt = (v, label) => ({ v, label });
  const buildOpts = p => { const B = blocksOf(buildOf(p)); return B.map((b, i) => opt('b' + i, (B.length === 1 ? 'The only block' : i === 0 ? 'The outer block' : i === B.length - 1 ? 'The one by the cabin' : 'Block ' + (i + 1)) + ', ' + NAME[b.k])).concat([opt('all', B.length > 1 ? 'All together' : 'It folds at once, everywhere'), opt('none', 'Nothing folds')]); };
  const PREDICT = {
    throw: { ask: S => (S.p.tair ? 'There is air in the chamber. ' : 'All the air has been pumped out. ') + 'The machine pushes a ' + num(S.p.tm) + ' kg ball ' + throwWays(S.p).ball + ' with ' + big(S.p.tF) + ' N. How hard does the ball push the ' + f0(S.p.tc + (S.p.tn - 1) * S.p.tm) + ' kg cart?', options: S => [opt('zero', 'Not at all'), opt('less', 'With less than ' + big(S.p.tF) + ' N'), opt('same', 'With exactly ' + big(S.p.tF) + ' N'), opt('more', 'With more than ' + big(S.p.tF) + ' N')].filter(o => S.p.tF > 0 || o.v === 'zero' || o.v === 'more'), about: S => [S.p.tF, S.p.tm, S.p.tn, S.p.tc, S.p.tair, S.p.taim].join(),
      answer: S => S.p.tF > 0 ? 'same' : 'zero', done: S => S.T.balls.length >= 2 || S.over, why: S => S.p.tF > 0 ? 'Both dials read ' + big(S.p.tF) + ' N. Pushes come in pairs, of one size and opposite ways: Newton’s Third Law. ' + (S.p.taim >= 90 ? 'This pair points up and down, so the cart gains no speed along the track.' : S.p.tair ? 'The air has nothing to do with it.' : 'No air is needed: the cart pushes on the ball it throws, as a rocket pushes on its own exhaust.') : 'No push on the ball, so no push back.' },
    couple: { ask: S => { const f = trainForces(S.p); return S.p.cF > 0 ? 'The train is speeding up. The locomotive pulls the first wagon forward with ' + kN(f.pull[0]) + '. How hard does the wagon pull the locomotive back?' : 'The throttle is shut and the train stands still. How hard does the wagon pull the locomotive back?'; }, options: S => S.p.cF > 0 ? [opt('none', 'Not at all'), opt('less', 'With less, or it could not start'), opt('same', 'With exactly ' + kN(trainForces(S.p).pull[0])), opt('more', 'With more')] : [opt('none', 'Not at all'), opt('some', 'With its full weight')], about: S => [S.p.cF, S.p.cw, S.p.oil].join(),
      now: 'Compare the two arrows at the coupling. Tap the gold ring to draw the line of light round something else.', answer: S => S.p.cF > 0 ? 'same' : 'none', done: S => S.K.t > 5, why: S => S.p.cF > 0 ? 'Always the same. They are a force pair, and they do not cancel, because they pull on two different things. The locomotive gets going because the rails push it harder than the wagon holds it back.' : 'Nothing pulls forward, so nothing pulls back.' },
    ram: { ask: S => { const p = S.p, L2 = num(p.mL) + ' t trolley', R2 = p.mR < 0.01 ? 'tennis ball' : num(p.mR) + ' t trolley'; return (p.vL <= 0 && p.vR <= 0 ? 'A ' + L2 + ' and a ' + R2 + ' both stand still.' : p.vR <= 0 ? 'A ' + L2 + ' at ' + num(p.vL) + ' m/s runs into a parked ' + R2 + '.' : p.vL <= 0 ? 'A ' + R2 + ' at ' + num(p.vR) + ' m/s runs into a parked ' + L2 + '.' : 'A ' + L2 + ' at ' + num(p.vL) + ' m/s and a ' + R2 + ' at ' + num(p.vR) + ' m/s head for each other.') + ' While they touch, the push on the ' + (S.p.mR < 0.01 ? 'ball' : 'right one') + ' is…'; }, options: S => [opt('bigger', 'bigger than on the left one'), opt('smaller', 'smaller'), opt('same', 'the same'), opt('never', 'they never touch')], about: S => [S.p.mL, S.p.mR, S.p.vL, S.p.vR].join(),
      answer: S => S.p.vL + S.p.vR > 0 ? 'same' : 'never', done: S => S.over, why: S => { const e = ramEnd(S.p); return !e.met ? 'Neither is moving.' : 'One push, felt by both: the two curves mirror each other all the way.' + (S.p.mR === S.p.mL ? ' With equal masses the changes of velocity are equal too.' : ' What differs is the change of velocity, because ' + (S.p.mR < S.p.mL ? 'the right one' : 'the left one') + ' has fewer kilograms to share it. Now pull them apart with the gold ring.'); } },
    crumple: { ask: S => 'Same car, same wall, ' + num(S.p.cv) + ' mph. Front A folds at ' + S.p.sA + ' kN and can fold ' + f0(S.p.lA * 75) + ' cm. Front B folds at ' + S.p.sB + ' kN and can fold ' + f0(S.p.lB * 75) + ' cm. Which dummy’s dial peaks lower?', options: [opt('A', 'Dummy A'), opt('B', 'Dummy B'), opt('same', 'The same: same speed, same wall')], about: S => [S.p.sA, S.p.lA, S.p.sB, S.p.lB, S.p.cv].join(),
      answer: S => ANSWER(S.p, 'crumple'), done: S => S.over, why: S => { const R = ['A', 'B'].map(k => crashRun(front(S.p, k), S.p.cv)), b = R.map(r => r.bottomed); return b[0] !== b[1] ? 'Front ' + (b[0] ? 'A' : 'B') + ' was used up before the car had stopped, and the stiff cabin met the wall. Soft is good only while some of it is left.' : b[0] ? 'Both fronts were used up, and both cabins met the wall.' : ANSWER(S.p, 'crumple') === 'same' ? 'The same push for the same time.' : 'Both cars lost the same speed. The front that took longer needed the smaller push.'; } },
    build: { ask: S => { const B = blocksOf(buildOf(S.p)); return B.length ? 'A press squeezes this front slowly. From the outside in: ' + B.map(b => NAME[b.k]).join(', ') + '. Which folds first?' : 'There are no blocks on the front of the cabin. What will the press fold?'; }, options: S => buildOpts(S.p), about: S => buildOf(S.p),
      answer: S => { const O = orderOf(blocksOf(buildOf(S.p))); return O.length ? 'b' + O[0].i : 'none'; }, done: S => S.sq > 0.03 || S.over, why: S => { const B = blocksOf(buildOf(S.p)), O = orderOf(B); if (!O.length) return 'Nothing here can fold.'; const w = O[0], n = B.filter(b => b.F === w.F).length; return 'The weakest goes first, wherever it sits: ' + NAME[w.k] + ', at ' + kN(w.F) + '. ' + (n > 1 && n === B.length ? 'They are all alike here, so it starts at the outside. ' : '') + 'Each block pushes on the next exactly as hard as it is pushed, so every joint carries the same push.'; } },
    trial: { ask: S => { const p = S.p, v0 = p.tv - 5, D = DSG.map(k => crashRun(p['d' + k], v0)); return 'At ' + v0 + ' mph the dummies read ' + DSG.map((k, i) => k + ' ' + f0(D[i].peak) + ' g').join(', ') + ', and ' + DSG.map((k, i) => k + (D[i].bottomed ? ' had used up its front' : (i ? ' ' : ' used ') + f0(D[i].used * 100) + ' of its ' + f0(D[i].total * 100) + ' cm')).join(', ') + '. The limit is ' + p.needle + ' g. At ' + p.tv + ' mph, how many of the three will stay within it?'; }, options: [opt('none', 'None'), opt('one', 'One'), opt('two', 'Two'), opt('all', 'All three')], about: S => [S.p.dP, S.p.dQ, S.p.dR, S.p.tv, S.p.needle].join('|'),
      answer: S => ['none', 'one', 'two', 'all'][trialCount(S.p, S.p.tv)], done: S => S.over, why: S => { const D = DSG.map(k => crashRun(S.p['d' + k], S.p.tv)), b = DSG.filter((k, i) => D[i].bottomed), hard = DSG.filter((k, i) => !D[i].bottomed && D[i].peak > S.p.needle); return 'The peaks were ' + DSG.map((k, i) => k + ' ' + f0(D[i].peak) + ' g').join(', ') + '. ' + (b.length === 3 ? 'All three used up their folding before the car had stopped. ' : b.length ? b.join(' and ') + ' used up all of ' + (b.length > 1 ? 'their folding' : 'its folding') + ' before the car had stopped. ' : '') + (hard.length ? hard.join(' and ') + (hard.length > 1 ? ' fold' : ' folds') + ' too hard for your limit of ' + S.p.needle + ' g, with folding to spare.' : !b.length ? 'None used up its front. Try 5 mph more, and see whose does.' : ''); } },
    promise: { ask: S => { const p = S.p, e = p.evid || 35, c = crashRun(p['d' + p.pick], e); if (SIGN(p)) return 'You promise the ' + WHO[p.who] + ' that front ' + p.pick + ' is safe up to ' + p.say + ' mph. They need ' + BUYER[p.who].mph + ' mph, a front of at most ' + BUYER[p.who].len.toFixed(1) + ' m and a dial under ' + BUYER[p.who].dial + ' g. Read the card. Will they sign it?'; return (p.evid ? 'Front ' + p.pick + ' read ' : 'The floor map shows front ' + p.pick + ' at ') + f0(c.peak) + ' g at ' + e + ' mph, ' + (c.bottomed ? 'with no folding left' : 'with ' + f0(c.left * 100) + ' cm of folding left') + '. You promise ' + p.say + ' mph. In the customer’s crash the dial’s peak will be…'; }, options: S => SIGN(S.p) ? [opt('yes', 'Yes'), opt('hold', 'No: the front will not hold'), opt('proof', 'No: the evidence is missing or too slow'), opt('card', 'No: the card hides a price, or the front does not suit them')] : [opt('less', 'lower'), opt('same', 'about the same'), opt('little', 'a little higher'), opt('many', 'at least twice as high')], about: S => [S.p['d' + S.p.pick], S.p.say, S.p.evid, S.p.who, S.p.gave].join('|'),
      answer: S => { if (!SIGN(S.p)) return ANSWER(S.p, 'promise'); const E = promiseEnd(S.p), bad = E.checks.filter(q => !q.ok).map(q => q.what); return !bad.length ? 'yes' : bad.includes('held') ? 'hold' : bad.includes('evidence') ? 'proof' : 'card'; }, done: S => S.over, why: S => { const p = S.p, d = p['d' + p.pick], a = crashRun(d, p.evid || 35), b = crashRun(d, p.say); if (SIGN(p)) { const bad = promiseEnd(p).checks.filter(q => !q.ok); return bad.length ? 'Sent back: ' + bad.map(q => FAIL(p, q.what)).join(', and ') + '.' : 'The crash held, a run of yours at that speed backs it, and the card says what was given up. A promise is worth the evidence behind it.'; } const now = 'It read ' + f0(b.peak) + ' g' + (b.bottomed ? '' : ', with ' + f0(b.left * 100) + ' cm of folding left') + '. '; return b.bottomed && !a.bottomed ? 'The last block was used up, and the cabin met the wall: ' + f0(b.peak) + ' g. A front works level, level, level, and then not at all. So promise no more than you have tested.' : now + (b.bottomed && a.bottomed ? 'Both crashes used up the front.' : b.peak < a.peak * 0.95 ? 'At the lower speed only the softer blocks were needed.' : b.peak > a.peak * 1.05 ? 'The softer blocks were used up, and the next, stronger block had to fold.' : p.say < (p.evid || 35) ? 'The same block folds, but less of it.' : 'The same blocks fold at the same push, for longer.'); } }
  };

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const is = v => S => S.p.setup === v, R1 = true, KINDS = ['none', 'foam', 'paper', 'alu', 'tube', 'solid'].map(value => ({ value, label: value === 'none' ? 'nothing' : value === 'solid' ? 'solid steel, does not fold, $50' : NAME[value] + ', ' + BLOCK[value].F / 1000 + ' kN, $' + BLOCK[value].cost }));
  const STACKS = [JOB.P, JOB.Q, JOB.R, 'foam,alu,alu,alu', 'foam,alu,tube,tube', 'foam,alu,alu,tube', 'foam,paper,alu,tube,tube', 'alu,alu,alu,alu', 'solid,solid'];
  const stackSay = d => { const n = {}; d.split(',').forEach(k => { n[k] = (n[k] || 0) + 1; }); return Object.keys(n).map(k => n[k] + ' ' + ({ foam: 'foam', paper: 'paper', alu: 'aluminium', tube: 'tube', solid: 'solid' })[k]).join(' + '); };
  const SETUPS = [
    { value: 'throw', label: 'What does a rocket push against?', teaches: ['A5.1', 'A5.2'] },
    { value: 'couple', label: 'If the wagon pulls back as hard, how does a train start?', teaches: ['A5.2'] },
    { value: 'ram', label: 'Heavy meets light: who feels the bigger push?', teaches: ['A5.3'] },
    { value: 'crumple', label: 'Is a stronger front a safer front?', teaches: ['A6.2', 'A5.4'] },
    { value: 'build', label: 'The workshop: limits, aims and a front of your own', teaches: ['A6.1', 'A6.3', 'A5.4'] },
    { value: 'trial', label: 'Three designs, one wall', teaches: ['A5.5', 'A6.4'] },
    { value: 'promise', label: 'Sign for it: the best design and its price', teaches: ['A6.5', 'A5.5'] }
  ];
  const HINT = { throw: S => !S.T || S.T.t < 0.3 || S.over ? 'Gold rings: the push, and the air valve' : 'Watch the two dials', couple: 'Gold rings: the line of light, and the throttle', ram: S => S.over ? 'Gold ring: pull the two apart' : S.M && S.M.t > 0.004 ? 'Watch the two curves' : 'Gold rings: the two speeds', crumple: S => S.over || !S.X || S.X[0].x < -1.4 ? 'Gold rings: length and strength of each front' : 'Watch the two fronts fold', build: S => S.over ? 'Gold rings: park it as P, Q or R' : 'Gold rings: tap a block, slide the door', trial: 'Gold rings: how much each aim matters', promise: 'Gold rings: choose a front, change a line of the card' };
  const optsD = S => { const L2 = STACKS.slice(); DSG.forEach(k => { if (S && S.p && S.p['d' + k] && !L2.includes(S.p['d' + k])) L2.push(S.p['d' + k]); }); return L2.map(d => ({ value: d, label: stackSay(d) })); };
  /* a control that moves in whole steps shows whole numbers */
  const WHOLE = C => C.map(c => Object.assign({}, c, { items: c.items.map(i => i.step >= 1 && !i.fmt && i.step % 1 === 0 ? Object.assign({}, i, { fmt: big }) : i) }));
  L.register({
    id: 'g8a-collisions', grade: 8, unit: '8A', topics: ['A5', 'A6'], subject: 'physics', name: 'Collisions and the Third Law', chapter: 'Motion, Forces and Collisions',
    exams: ['NGSS MS-PS2-1', 'NGSS MS-ETS1-1', 'NGSS MS-ETS1-2', 'CAST'], weight: 'Unit anchor', is3D: true, bloom: false, autoplay: true,
    stageHint: S => { const h = HINT[S.p.setup]; return (typeof h === 'function' ? h(S) : h) + ' · drag to turn'; }, predict: PREDICT, plain: S => PLAIN[S.p.setup],
    lede: 'You cannot push without being pushed. Throw balls from a cart in a <b>vacuum</b> and find out what a rocket pushes on. Draw a <b>line of light</b> round part of a train. Stop a crash in mid-air and pull the two sides apart. Then take on one engineering job, from first crush to signed promise: a <b>front that folds</b>, built block by block and tested on a <b>crash-test dummy</b>.',
    params: preset({}),
    presets: [
      { name: 'Throwing balls in a vacuum', params: preset({}) },
      { name: 'Let the air in', params: preset({ tair: true }) },
      { name: 'One heavy ball', params: preset({ tm: 10, tn: 1 }) },
      { name: 'Four times the cart', params: preset({ tc: 400 }) },
      { name: 'Throw them straight down', params: preset({ taim: 90 }) },
      { name: 'One wagon', params: preset({ setup: 'couple' }) },
      { name: 'Four wagons', params: preset({ setup: 'couple', cw: 4 }) },
      { name: 'Oily rails', params: preset({ setup: 'couple', oil: true, lasso: 'loco' }) },
      { name: 'A line round the whole train', params: preset({ setup: 'couple', lasso: 'all' }) },
      { name: 'Ten tonnes meets one', params: preset({ setup: 'ram' }) },
      { name: 'The light one is parked', params: preset({ setup: 'ram', vR: 0 }) },
      { name: 'Equal twins', params: preset({ setup: 'ram', mL: 2, mR: 2 }) },
      { name: 'Truck against tennis ball', params: preset({ setup: 'ram', mR: 0.00006, vR: 20 }) },
      { name: 'Strong front, soft front', params: preset({ setup: 'crumple' }) },
      { name: 'Just right', params: preset({ setup: 'crumple', sB: 290 }) },
      { name: 'A longer nose', params: preset({ setup: 'crumple', sA: 290, sB: 200, lB: 1.2 }) },
      { name: 'The same fronts at 15 mph', params: preset({ setup: 'crumple', cv: 15 }) },
      { name: 'A mixed front', params: preset({ setup: 'build' }) },
      { name: 'Soft outside, strong inside', params: preset({ setup: 'build', b1: 'foam', b2: 'alu', b3: 'tube', b4: 'tube' }) },
      { name: 'Too long and too expensive', params: preset({ setup: 'build', b1: 'foam', b2: 'alu', b3: 'alu', b4: 'alu', b5: 'alu', b6: 'alu', door: 1.0, purse: 500 }) },
      { name: 'Solid steel', params: preset({ setup: 'build', b1: 'solid', b2: 'solid', b3: 'none', b4: 'none' }) },
      { name: 'The trial at 40 mph', params: preset({ setup: 'trial' }) },
      { name: 'The same three at 35 mph', params: preset({ setup: 'trial', tv: 35 }) },
      { name: 'Gentle matters most', params: preset({ setup: 'trial', tv: 35, wG: 3 }) },
      { name: 'A promise of 40 mph', params: preset({ setup: 'promise' }) },
      { name: 'A careful promise', params: preset({ setup: 'promise', say: 35 }) },
      { name: 'A rescue truck', params: preset({ setup: 'promise', pick: 'R', who: 'rescue', say: 40, evid: 40, gave: 'gentle' }) },
      { name: 'No evidence', params: preset({ setup: 'promise', say: 35, evid: 0 }) }
    ],
    controls: WHOLE([
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: R1, rebuild: true, options: SETUPS }] },
      { group: 'The pitching machine', when: is('throw'), items: [{ key: 'tF', label: 'Push on each ball', min: 0, max: 1000, step: 50, unit: 'N', restructure: R1 }, { key: 'taim', label: 'Aim, from straight back to straight down', min: 0, max: 90, step: 15, unit: '°', restructure: R1 }, { key: 'tm', label: 'Each ball', min: 4, max: 10, step: 1, unit: 'kg', restructure: R1 }, { key: 'tn', label: 'Balls', min: 1, max: 10, step: 1, unit: '', restructure: R1 }] },
      { group: 'Cart and chamber', when: is('throw'), items: [{ key: 'tc', label: 'Empty cart', min: 100, max: 400, step: 50, unit: 'kg', restructure: R1 }, { key: 'tair', type: 'toggle', label: 'Air in the chamber', restructure: R1 }] },
      { group: 'The train', when: is('couple'), items: [{ key: 'cF', label: 'Push of the rails you ask for', min: 0, max: 200, step: 5, unit: 'kN', restructure: R1 }, { key: 'cw', label: 'Wagons, 40 t each', min: 1, max: 4, step: 1, unit: '', restructure: R1 }, { key: 'oil', type: 'toggle', label: 'Oil on the rails', restructure: R1 }] },
      { group: 'The line of light', when: is('couple'), items: [{ key: 'lasso', type: 'select', label: 'Goes round', options: [{ value: 'wagons', label: 'the wagons' }, { value: 'loco', label: 'the locomotive' }, { value: 'all', label: 'the whole train' }] }] },
      { group: 'Left trolley', when: is('ram'), items: [{ key: 'mL', label: 'Mass', min: 1, max: 20, step: 1, unit: 't', restructure: R1 }, { key: 'vL', label: 'Speed', min: 0, max: 20, step: 0.5, unit: 'm/s', restructure: R1, fmt: num }] },
      { group: 'Right trolley', when: is('ram'), items: [{ key: 'mR', type: 'select', label: 'It is', restructure: R1, options: [{ value: 0.00006, label: 'a tennis ball, 60 g' }, { value: 0.5, label: '0.5 t' }, { value: 1, label: '1 t' }, { value: 2, label: '2 t' }, { value: 5, label: '5 t' }, { value: 10, label: '10 t' }, { value: 20, label: '20 t' }] }, { key: 'vR', label: 'Speed', min: 0, max: 20, step: 0.5, unit: 'm/s', restructure: R1, fmt: num }, { key: 'part', label: 'Pull them apart', min: 0, max: 100, step: 1, unit: '%', display: true, when: S => S.over }] },
      ...['A', 'B'].map(k => ({ group: 'Front ' + k, when: is('crumple'), items: [{ key: 's' + k, label: 'Folds at', min: 50, max: 1000, step: 10, unit: 'kN', restructure: R1 }, { key: 'l' + k, label: 'Length', min: 0.2, max: 1.2, step: 0.05, unit: 'm', restructure: R1, fmt: v => v.toFixed(2) }] })),
      { group: 'The test', when: is('crumple'), items: [{ key: 'cv', label: 'Speed into the wall', min: 10, max: 40, step: 1, unit: 'mph', restructure: R1 }, { key: 'scrub', label: 'Slide back through the crash', min: 0, max: 100, step: 1, unit: '%', display: true, when: S => S.over }] },
      { group: 'Your front, from the outside in', when: is('build'), items: [1, 2, 3, 4, 5, 6].map(i => ({ key: 'b' + i, type: 'select', label: 'Block ' + i, restructure: R1, options: KINDS })) },
      { group: 'The job: lines you may not cross', when: is('build'), items: [{ key: 'door', label: 'Longest front', min: 0.4, max: 1.4, step: 0.1, unit: 'm', restructure: R1, fmt: v => v.toFixed(1) }, { key: 'purse', label: 'Budget', min: 200, max: 1000, step: 50, unit: '$', restructure: R1 }, { key: 'needle', label: 'Dummy’s dial may read', min: 15, max: 60, step: 5, unit: 'g', restructure: R1 }, { key: 'bv', label: 'Test speed', min: 20, max: 45, step: 5, unit: 'mph', restructure: R1 }] },
      { group: 'Keep this front', when: is('build'), items: [{ key: 'park', type: 'select', label: 'Send it to the trial as', restructure: R1, options: [{ value: 'none', label: 'not yet' }, { value: 'P', label: 'P' }, { value: 'Q', label: 'Q' }, { value: 'R', label: 'R' }] }] },
      { group: 'The trial', when: is('trial'), items: [{ key: 'tv', label: 'Speed into the wall', min: 15, max: 45, step: 1, unit: 'mph', restructure: R1 }].concat(DSG.map(k => ({ key: 'd' + k, type: 'select', label: 'Design ' + k, restructure: R1, options: STACKS.map(d => ({ value: d, label: stackSay(d) })) }))) },
      { group: 'How much each aim matters', when: is('trial'), items: [['wG', 'Gentle on the dummy'], ['wS', 'Short'], ['wC', 'Cheap'], ['wL', 'Light']].map(([key, label]) => ({ key, label, min: 0, max: 3, step: 1, unit: '' })) },
      { group: 'Your choice', when: is('promise'), items: [{ key: 'pick', type: 'select', label: 'Front', restructure: R1, options: DSG.map(k => ({ value: k, label: 'design ' + k })) }, { key: 'who', type: 'select', label: 'For a', restructure: R1, options: Object.keys(WHO).map(k => ({ value: k, label: WHO[k] + ' (front up to ' + BUYER[k].len + ' m, ' + BUYER[k].dial + ' g)' })) }] },
      { group: 'Your card', when: is('promise'), items: [{ key: 'say', label: 'Safe up to', min: 15, max: 50, step: 1, unit: 'mph', restructure: R1 }, { key: 'evid', type: 'select', label: 'Evidence', restructure: R1, options: [{ value: 0, label: 'none' }].concat([20, 25, 30, 35, 40, 45].map(v => ({ value: v, label: 'our crash at ' + v + ' mph' }))) }, { key: 'gave', type: 'select', label: 'What we gave up', restructure: R1, options: Object.keys(GAVE).map(value => ({ value, label: GAVE[value] })) }] }
    ]),
    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ throw: 'Speed of the cart', couple: 'The train gets going', ram: 'The two pushes', crumple: 'What each dummy feels', build: 'The press', trial: 'What each dummy feels', promise: 'What the dummy feels' })[S.p.setup], draw: plot1 },
      { title: S => ({ throw: 'What each ball adds', couple: 'Three places to draw the line', ram: 'Change of velocity', crumple: 'Every strength of front', build: 'Your front against the limits', trial: 'Every speed', promise: 'The dial at every speed' })[S.p.setup], draw: plot2 }
    ],
    readouts, equation, eqNote: EQ_NOTE,
    problems: [
      { source: 'NGSS MS-PS2-1 · force pairs', params: preset({}), q: 'The machine pushes a 5 kg ball backward with 1,000 N for 0.1 s. The cart that is pushed the other way has a mass of 145 kg. How much speed does the cart gain?', predict: { label: 'Speed gained', unit: 'm/s', tol: 0.03 }, measure: S => throwEnd(S.p).gains[0], working: 'The push on the cart is 1,000 N too. 1,000 ÷ 145 = 6.9 m/s each second, and it lasts 0.1 s: <b>0.69 m/s</b>. The ball gains 20 m/s from the same push.' },
      { source: 'CAST pattern · which forces count', params: preset({ setup: 'couple', lasso: 'loco' }), q: 'The rails push an 80 t (80,000 kg) locomotive forward with 120,000 N, and its wagon pulls it back with 40,000 N. How much speed does it gain each second?', predict: { label: 'Gains', unit: 'm/s each second', tol: 0.02 }, measure: S => lassoOf(S.p, 'loco').a, working: 'Net force on the locomotive: 120,000 − 40,000 = 80,000 N. 80,000 ÷ 80,000 = <b>1 m/s</b> each second. The wagon gains the same: they are coupled.' },
      { source: 'NGSS MS-PS2-1 · Third Law in a collision', params: preset({ setup: 'ram' }), q: 'In the crash the 10 t trolley changes its velocity by 1.8 m/s. The other trolley has one tenth of the mass. By how much does its velocity change?', predict: { label: 'Change of velocity', unit: 'm/s', tol: 0.03 }, measure: S => Math.abs(ramEnd(S.p).dvR), working: 'Same push, same time, one tenth of the mass: ten times the change. 10 × 1.82 = <b>18.2 m/s</b>.' },
      { source: 'CAST pattern · more time, less force', params: preset({ setup: 'crumple', sB: 290 }), q: 'A car hits a wall at 15.6 m/s. Its front lets it stop in 0.0755 s. How much velocity does it lose each second?', predict: { label: 'Loses', unit: 'm/s each second', tol: 0.03 }, measure: S => { const r = crashRun(front(S.p, 'B'), S.p.cv); return S.p.cv * MPH / r.tStop; }, working: '15.6 ÷ 0.0755 = <b>207 m/s</b> each second, about 21 g. Front A stops it in 0.027 s: nearly three times as much.' },
      { source: 'NGSS MS-ETS1-1 · criteria and constraints', params: preset({ setup: 'build', b1: 'foam', b2: 'alu', b3: 'tube', b4: 'tube' }), q: 'Foam costs $20, aluminium honeycomb $120, a steel tube $60. Your front is one foam, one aluminium and two tubes. How far below the $700 limit is it?', predict: { label: 'Money left', unit: '$', tol: 0.01 }, measure: S => S.p.purse - bill(buildOf(S.p)), working: '20 + 120 + 60 + 60 = $260. 700 − 260 = <b>$440</b>. The $700 is a limit; “as cheap as possible” would be an aim.' },
      { source: 'NGSS MS-ETS1-2 · systematic evaluation', params: preset({ setup: 'trial', tv: 35 }), q: 'At 35 mph dummy P reads 18 g and dummy R 36 g. How many times harder is R’s stop than P’s?', predict: { label: 'Times harder', unit: 'times', tol: 0.03 }, measure: S => crashRun(S.p.dR, S.p.tv).peak / crashRun(S.p.dP, S.p.tv).peak, working: '36 ÷ 18 = <b>2</b>. But P is 1.2 m long and costs $620, and R is 0.8 m and $200. Marks, and how much each aim matters to you, put such things on one scale.' },
      { source: 'NGSS MS-ETS1-2 · evidence and trade-off', params: preset({ setup: 'promise', say: 35 }), q: 'Front P can fold 90 cm and used 81 cm in the crash at 35 mph. How many centimetres were left?', predict: { label: 'Folding left', unit: 'cm', tol: 0.05 }, measure: S => crashRun(S.p.dP, S.p.say).left * 100, working: '90 − 81 = <b>9 cm</b>. That is enough for 37 mph, and not for 40. Your evidence stops at 35, so your promise should too.' }
    ],
    walkthrough: [
      { title: 'The partner of a push', ask: '“The machine pushes the ball.” What is the partner of that push?', reveal: '“The ball pushes the machine.” Swap the two names and you have the pair. Not the ball’s weight: that is Earth pulling the ball, and its partner is the ball pulling Earth.', params: preset({}) },
      { title: 'Let the air in', ask: 'Now there is air behind the cart to push on. Will it go faster than in the vacuum?', reveal: 'No, a little slower. The air only drags. The cart was never pushing on air: it pushes on the balls.', params: preset({ tair: true }) },
      { title: 'Equal pulls, and still it goes', ask: 'The two pulls at the coupling are equal and opposite. Why do they not cancel?', reveal: 'Because they act on two different things. Put the line round the locomotive: only one of the two is on it, and the rails push harder. Put it round the whole train: both pulls are inside, and move nothing.', params: preset({ setup: 'couple', lasso: 'loco' }) },
      { title: 'Parked, and hit', ask: 'The light trolley is parked. Does it push the heavy one less hard than the heavy one pushes it?', reveal: 'No. The curves are still mirror images. It does not matter who was moving, or who is heavier: one push, two ends.', params: preset({ setup: 'ram', vR: 0 }) },
      { title: 'The gentlest front', ask: 'Front B now folds at 290 kN. Will its dummy do better than dummy A, behind 800 kN?', reveal: 'Much better: about 21 g against 58. It uses nearly all its length, and has a little left. Stronger than this stops the car too quickly; softer runs out.', params: preset({ setup: 'crumple', sB: 290 }) },
      { title: 'Limit or aim?', ask: 'This front is well inside the budget, but it is 1.2 m long and the door is at 1.0 m. Does a good price make up for it?', reveal: 'No. A <b>limit</b> (a constraint) is a line you may not cross. Being cheap or gentle is an <b>aim</b> (a criterion): more is better, but it buys nothing back once a limit is broken.', params: preset({ setup: 'build', b1: 'foam', b2: 'tube', b3: 'tube', b4: 'tube', b5: 'foam', b6: 'foam', door: 1.0 }) },
      { title: 'Five miles an hour more', ask: 'At 35 mph P was by far the gentlest. At 40 mph?', reveal: 'P runs out of front, and its dial leaps past 200 g. One test at one speed is not enough to know a design.', params: preset({ setup: 'trial', tv: 40 }) },
      { title: 'Say what it cost', ask: 'P is the gentlest front. What must an honest report say next to that?', reveal: 'What you gave up for it: 40 cm more length than R, and three times the price. Choosing one good thing over another is a <b>trade-off</b>, and hiding it makes the report useless.', params: preset({ setup: 'promise', say: 35 }) }
    ],
    quiz: [
      { q: 'A fly hits the windscreen of a moving truck. The push on the fly, compared with the push on the windscreen, is', options: ['bigger', 'equal', 'smaller', 'zero'], answer: 1, why: 'One push with two ends. The fly comes off worse because it has so little mass to share it.' },
      { q: 'Earth pulls a book down. The partner of that pull is', options: ['the table pushing the book up', 'the weight of the table', 'the book pushing the table down', 'the book pulling Earth up'], answer: 3, why: 'Swap the names: Earth pulls book, book pulls Earth. The table belongs to a different pair.' },
      { q: 'Equal and opposite pushes of a pair do not cancel, because', options: ['they act on different things', 'one comes first', 'one is always a little bigger', 'they last different times'], answer: 0, why: 'Only forces on the same thing can balance each other.' },
      { q: 'In empty space a rocket speeds up by pushing on', options: ['the ground it left', 'the air', 'the exhaust it throws out', 'nothing: it coasts'], answer: 2, why: 'It pushes its exhaust backward, and the exhaust pushes it forward.' },
      { q: 'The same car stops from the same speed in twice the time. The push that stops it is, on average,', options: ['twice as big', 'half as big', 'the same', 'four times smaller'], answer: 1, why: 'Push × time is fixed by the car and its speed. Double one, halve the other.' },
      { q: 'Why is the softest front not the safest?', options: ['it costs too much', 'it bounces', 'it pushes the wall harder', 'it is used up before the car has stopped'], answer: 3, why: 'Then the stiff cabin meets the wall, and the rest of the stop takes almost no time.' },
      { q: '“It must cost less than $600” is', options: ['a constraint: a limit', 'a criterion: an aim', 'a trade-off', 'a result'], answer: 0, why: 'It is a line you may not cross. “The cheaper the better” would be a criterion.' },
      { q: 'You want to know what the foam block does. You should', options: ['change every block and test again', 'test only the best design', 'change only that block and test again', 'ask which looks strongest'], answer: 2, why: 'Change one thing, and the difference in the result belongs to it.' }
    ],
    notes: '<p><b>The Third Law.</b> When A pushes B, B pushes A just as hard, the other way, for just as long. Name the pair by swapping the two names.</p><p><b>Two things, not one.</b> The two pushes act on different things, so they never cancel. What one thing does depends only on the forces on <i>it</i>.</p><p><b>Same push, different change.</b> The lighter of two things that collide changes its velocity more, because there are fewer kilograms to share the push.</p><p><b>Time softens a stop.</b> A crumple zone makes the stop last longer, so the push is smaller. It must be weak enough to fold and long enough not to run out.</p><p><b>Engineering.</b> Constraints are lines you may not cross; criteria are aims you compare. Test several designs in the same way, change one thing at a time, and report the best with its trade-off.</p>' +
      '<div class="pyq"><em>Misconception to catch</em> “The bigger one pushes harder.” Never. A truck and a fly push each other equally. What is unequal is the <b>change of motion</b>, and that is what does the damage.</div>'
  });

  L.models = L.models || {};
  L.models['g8a-collisions'] = { G, MPH, SUM, THROW, throwDir, throwStroke, ballR, throwWays, throwStart, throwStep, throwEnd, TRAIN, trainGrip, trainForces, trainPairs, lassoOf, coupleStart, coupleStep, RAM, ramMass, ramForce, ramStart, ramStep, ramEnd, CAR, BLOCK, blocksOf, buildOf, orderOf, lengthOf, foldOf, mass, bill, foldsAt, forceAt, press, legform, crashStart, crashStep, crashRun, fastestSafe, gentlest, JOB, limits, passes, designs, marks, trialNext, trialCount, mapOf, BUYER, givenUp, promiseEnd, ANSWER, WAIT, PREDICT, P0 };
})(window.InsightLab);
