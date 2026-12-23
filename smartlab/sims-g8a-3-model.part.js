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
    track: 26, rho: 1.2, cart: 1.0, ball: 0.47, dense: 1100     // m to the buffer at the end of the track; kg/m³ of air; the cart's drag area m², a ball's drag number, kg/m³ of the balls (estimates)
  };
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

  const MODEL = { G, MPH, SUM, THROW, throwDir, throwStroke, ballR, throwStart, throwStep, throwEnd, TRAIN, trainGrip, trainForces, trainPairs, lassoOf, coupleStart, coupleStep, RAM, ramMass, ramForce, ramStart, ramStep, ramEnd, CAR, BLOCK, blocksOf, buildOf, orderOf, lengthOf, foldOf, mass, bill, foldsAt, forceAt, press, legform, crashStart, crashStep, crashRun, fastestSafe, gentlest, JOB, limits, passes, designs, marks, trialNext, trialCount, mapOf, BUYER, givenUp, promiseEnd, ANSWER, WAIT };
