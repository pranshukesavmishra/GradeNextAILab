/* ============================================================
   8A-2 · NEWTON'S LAWS BENCH — The First Law · Forces, mass and change in motion
   (California Integrated Science, Grade 8 · Unit A, topics A3 and A4 · MS-PS2-1, MS-PS2-2)

   Same language as the first lab of the unit: ghosts at equal ticks of time, a
   green arrow for velocity, orange for acceleration. New here: a red arrow is a
   force, and it always touches the thing it pushes.
     rink    a stone let go once, on a floor the student lays, out into space
     piano   a grand piano on a rope, beside a glass one that obeys the student's drawing
     cloth   the tablecloth trick, fifty times slower
     pods    cargo pushed in orbit, where nothing weighs anything
     sleds   five hovering sleds whose noses are the graph: planning a fair test
     gap     a sum turned into a glass sled, racing the real one
     robot   a robot repeats the test from the student's report card alone
   Drawn in GL3 with the unit's own apparatus, a3-g8a.js.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, lerp, Camera } = L;

  /* ============================================================
     THE MODEL — SI units (m, s, kg, N) inside; no drawing, no page.
     Every state is a plain object; every step function changes it and hands it back.
     ============================================================ */
  const lim = (x, a, b) => x < a ? a : x > b ? b : x;
  const G = 9.81;                                               // N on each kilogram
  const LBF = 4.4482;                                           // newtons in one pound of force
  /* the sums the problems use */
  const SUM = {
    weight: m => m * G, accel: (F, m) => F / m, force: (m, a) => m * a, massFrom: (F, a) => F / a,
    stopTime: (v, a) => a > 0 ? v / a : Infinity, stopDist: (v, a) => a > 0 ? v * v / (2 * a) : v > 0 ? Infinity : 0,
    from: (a, t) => a * t * t / 2                               // metres from rest
  };
  /* the same small "chance" every time: a number from −1 to 1 for each pair of names */
  const chance = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7 + 4.7) * 43758.5453; return 2 * (s - Math.floor(s)) - 1; };
  const middle = a => { const b = a.slice().sort((x, y) => x - y), n = b.length; return n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2; };

  /* ============================================================
     RINK — a granite stone, let go once, on six tiles of 5 m
     ============================================================ */
  const RINK = {
    tile: 5, n: 6, len: 30,
    /* friction as a share of the stone's weight. Ice about 0.01 (curling); the others are estimates; an air cushion is taken as none at all */
    mu: { concrete: 0.65, wood: 0.3, ice: 0.01, air: 0 }
  };
  const tiles = p => [p.t1, p.t2, p.t3, p.t4, p.t5, p.t6];
  const rinkSlow = (p, i) => i < RINK.n ? RINK.mu[tiles(p)[i]] * G : 0;     // m/s lost each second on tile i; beyond the door there is nothing to rub on
  const rinkStart = p => rinkFeel({ t: 0, x: 0, v: p.rv, F: 0, a: 0, tile: 0, stop: !(p.rv > 0), tl: p.rv > 0 ? null : 0 }, p);
  function rinkFeel(R, p) { R.a = R.stop ? 0 : -rinkSlow(p, R.tile); if (R.a === 0) R.a = 0; R.F = p.rm * R.a; return R; }   // F < 0: the push of the floor on the stone, backward
  function rinkStep(R, p, dt) {                                 // each piece ends exactly at a seam or where the stone stops
    let left = dt;
    for (let i = 0; i < 9 && left > 0 && !R.stop; i++) {
      const a = rinkSlow(p, R.tile), gap = R.tile < RINK.n ? RINK.tile * (R.tile + 1) - R.x : Infinity;
      const halts = a > 0 && R.v * R.v <= 2 * a * gap;
      const need = halts ? R.v / a : gap === Infinity ? Infinity : a > 0 ? 2 * gap / (R.v + Math.sqrt(R.v * R.v - 2 * a * gap)) : gap / R.v;
      if (need > left) { R.x += R.v * left - a * left * left / 2; R.v -= a * left; left = 0; }
      else {
        left -= need;
        if (halts) { R.x += R.v * R.v / (2 * a); R.v = 0; R.stop = true; R.tl = R.t + dt - left; }
        else { R.v = Math.sqrt(Math.max(0, R.v * R.v - 2 * a * gap)); R.tile++; R.x = RINK.tile * R.tile; }
      }
    }
    R.t += dt;
    return rinkFeel(R, p);
  }
  function rinkEnd(p) {                                         // stops: did it stop in the hall; v: its speed there or at the door; seams: its speed at each seam it reached
    let v2 = p.rv * p.rv; const seams = [p.rv];
    for (let i = 0; i < RINK.n; i++) {
      const a = rinkSlow(p, i);
      if (v2 <= 2 * a * RINK.tile || v2 <= 0) return { stops: true, x: RINK.tile * i + (a > 0 ? v2 / (2 * a) : 0), v: 0, tile: i, seams };
      v2 -= 2 * a * RINK.tile; seams.push(Math.sqrt(v2));
    }
    return { stops: false, x: Infinity, v: Math.sqrt(v2), tile: RINK.n, seams };
  }

  /* ============================================================
     PIANO — 500 kg on a rope. The winch changes the rope's speed steadily over ps seconds
     ============================================================ */
  const PIANO = {
    m: 500, rope: 6000,                                         // kg (concert grands: about 480 to 570); N, the rope's limit (estimate)
    hold: 1, top: 20, low: -13, mats: -15, ease: 1              // s of hanging still first; m from the start: highest and lowest stop, top of the mats; m/s lost each second at a stop
  };
  PIANO.W = PIANO.m * G;                                        // 4,900 N
  const pianoPull = a => Math.max(0, PIANO.m * (G + a));         // the rope's pull while the piano gains a m/s each second
  /* the student's drawing: the net force on it, what a real 500 kg would then do, and what is wrong with it */
  function pianoDraw(p) {
    const net = p.dt + p.df - p.dw;
    return {
      net, a: net / PIANO.m, balanced: Math.abs(net) <= 25, empty: !(p.dw || p.dt || p.df),
      weightOk: Math.abs(p.dw - PIANO.W) <= 100, ropeOk: Math.abs(p.dt - PIANO.W) <= 100, extra: Math.abs(p.df) > 0,
      right: Math.abs(p.dw - PIANO.W) <= 100 && Math.abs(p.dt - PIANO.W) <= 100 && Math.abs(net) <= 25 && !p.df    // for a steady rise, a steady fall or hanging still
    };
  }
  function pianoStart() {
    return { t: 0, z: 0, v: 0, a: 0, T: PIANO.W, net: 0, phase: 'hang', snap: null, hit: null, to: 0, rate: 0, g: { z: 0, v: 0, a: 0, on: false, gap: 0, out: null } };
  }
  function pianoStep(K, p, dt) {
    /* the glass piano is one with the real one until the winch runs steadily (or the rope snaps). From then on only the arrows
       of the drawing move it, starting from the same place at the same speed */
    const n = Math.max(1, Math.ceil(dt / 0.005 - 1e-9)), h = dt / n, g = K.g;
    for (let i = 0; i < n; i++) {
      if (K.phase === 'fall' || K.phase === 'mats') {
        K.T = 0;
        if (K.phase === 'fall') {
          K.a = -G; K.z += K.v * h - G * h * h / 2; K.v -= G * h;
          if (K.z <= PIANO.mats) { K.hit = Math.sqrt(Math.max(0, K.v * K.v - 2 * G * (PIANO.mats - K.z))); K.z = PIANO.mats; K.v = 0; K.a = 0; K.phase = 'mats'; }
        }
      } else if (K.t + 1e-9 < PIANO.hold) K.phase = 'hang';
      else {
        if (p.pv !== K.to) { K.to = p.pv; K.rate = Math.max(-G, (p.pv - K.v) / p.ps); K.phase = 'start'; g.on = false; }
        let a = 0;
        const way = Math.sign(K.v || K.to), gap = way > 0 ? PIANO.top - K.z : K.z - PIANO.low, stop = K.v !== 0 && K.v * way > 0 && gap <= K.v * K.v / (2 * PIANO.ease);
        if (stop && gap < 1e-4 || !K.v && way && gap < 1e-4) { K.v = 0; K.phase = 'end'; }
        else if (stop) { a = -way * K.v * K.v / (2 * gap); if (Math.abs(a * h) >= Math.abs(K.v)) a = -K.v / h; a = lim(a, -1.5 * PIANO.ease, 1.5 * PIANO.ease); K.phase = 'slow'; }
        else if (Math.abs(K.to - K.v) > 1e-9) { a = K.rate; if (Math.abs(K.to - K.v) <= Math.abs(a) * h) a = (K.to - K.v) / h; K.phase = 'start'; }
        else K.phase = 'steady';
        if (pianoPull(a) > PIANO.rope) { K.snap = K.t; K.phase = 'fall'; K.T = 0; K.a = -G; g.on = true; g.z = K.z; g.v = K.v; continue; }
        K.z += K.v * h + a * h * h / 2; K.v += a * h; if (Math.abs(K.v) < 1e-9) K.v = 0;
        K.a = a; K.T = pianoPull(a);
      }
      K.t += h; K.net = K.T - (K.phase === 'mats' ? 0 : PIANO.W);
      if (K.phase === 'steady' && !g.on) { g.on = true; g.z = K.z; g.v = K.v; }
      else if (g.on && !g.out && !((K.phase === 'slow' || K.phase === 'end') && Math.abs(g.gap) < 0.1)) {
        const a = pianoDraw(p).a; g.z += g.v * h + a * h * h / 2; g.v += a * h; g.a = a;
        if (g.z <= PIANO.mats) { g.z = PIANO.mats; g.v = 0; g.a = 0; g.out = 'down'; } else if (g.z > 40) g.out = 'up';
      } else if (!g.out) { g.z = K.z; g.v = K.v; g.a = K.a; }
      g.gap = g.z - K.z;                                        // metres between the drawing and the truth
    }
    return K;
  }
  const pianoSnaps = p => pianoPull(p.pv / p.ps) > PIANO.rope;
  const pianoGentlest = v => v > 0 ? v / (PIANO.rope / PIANO.m - G) : 0;       // the shortest start, in s, the rope can bear for a speed v

  /* ============================================================
     CLOTH — friction drags the glass with the cloth until the cloth's far hem has passed under it, then the bare table slows it
     ============================================================ */
  const CLOTH = {
    mu: { silk: 0.1, cotton: 0.3, linen: 0.5 }, table: 0.3,     // share of the glass's weight (estimates)
    depth: 0.80, height: 0.75,                                  // m: table front to back, and off the floor. The cloth's far hem lies at the back edge
    /* half-width of the foot r, height of the balance point h, k² = turning inertia about the foot's edge ÷ mass (m, m, m²); mass kg.
       r ÷ h is the pull, as a share of its weight, at which it starts to tip: tumbler 0.70, wine glass 0.40, candlestick 0.35 (estimates) */
    glass: {
      tumbler: { e: [0.030, 0.043, 0.0037, 0.25], f: [0.030, 0.046, 0.0039, 0.45] },
      wine: { e: [0.034, 0.085, 0.0130, 0.15], f: [0.034, 0.097, 0.0141, 0.30] },
      candle: { e: [0.042, 0.120, 0.0220, 0.60], f: [0.042, 0.120, 0.0220, 0.60] }
    }
  };
  function glassOf(p) { const a = CLOTH.glass[p.cg][p.cfull ? 'f' : 'e']; return { r: a[0], h: a[1], k2: a[2], m: a[3], tips: a[0] / a[1] }; }
  const edgeOf = p => CLOTH.depth - p.ce;                       // metres of table between the glass and the front edge
  const clothSlowest = p => Math.sqrt(2 * CLOTH.mu[p.cm] * G * p.ce);      // slower than this and the cloth never gets out from under it
  const clothStart = p => ({ t: 0, xc: 0, x: 0, v: 0, a: 0, F: 0, y: 0, on: 'cloth', left: p.ce, tilt: 0, w: 0, tiltMax: 0, down: false, out: null, tOut: null, xOut: null, vOut: null });
  function clothStep(C, p, dt) {
    /* on: 'cloth' (it slips under the glass), 'ride' (they go together), 'table', 'air' (over the edge). out, once settled:
       'stand' | 'fall' (tipped over, or past its balance when it reached the edge) | 'leave' (went over the edge with the cloth) | 'off' (cloth was out, but it slid over the edge) */
    const q = glassOf(p), n = Math.max(1, Math.ceil(dt / 0.0005 - 1e-9)), h = dt / n, muC = CLOTH.mu[p.cm] * G, edge = edgeOf(p);
    for (let i = 0; i < n; i++) {
      C.t += h; C.xc += p.cv * h;
      if (C.on === 'air') { if (C.y > -CLOTH.height) { C.x += C.v * h; C.w0 = (C.w0 || 0) + G * h; C.y = Math.max(-CLOTH.height, C.y - C.w0 * h); } continue; }
      let a = 0, u = h;
      if (C.on === 'cloth') {
        a = muC;
        const need = (p.cv - C.v) / a;                          // it catches the cloth up
        if (need <= h) { C.x += C.v * need + a * need * need / 2 + p.cv * (h - need); C.left -= (p.cv - C.v) * need / 2; C.v = p.cv; C.on = 'ride'; }
        else {
          const gain = (p.cv - C.v) * h - a * h * h / 2;
          if (gain >= C.left) { const f = C.left / gain; C.x += C.v * h * f; C.v += a * h * f; C.left = 0; C.on = 'table'; C.tOut = C.t - h * (1 - f); C.xOut = C.x; C.vOut = C.v; u = h * (1 - f); }
          else { C.left -= gain; C.x += C.v * h + a * h * h / 2; C.v += a * h; }
        }
      } else if (C.on === 'ride') { C.x += p.cv * h; C.v = p.cv; }
      if (C.on === 'table' && C.v > 0) {
        a = -CLOTH.table * G;
        const s = Math.min(u, C.v / -a); C.x += C.v * s + a * s * s / 2; C.v = Math.max(0, C.v + a * s);
        if (C.v < 1e-9) C.v = 0;
      }
      C.a = C.on === 'ride' || C.on === 'table' && C.v === 0 ? 0 : a; C.F = q.m * C.a;
      /* rocking on the edge of its foot: the foot is pulled from under it, its weight sets it back */
      if (!C.down) {
        const s = Math.sin(C.tilt), c = Math.cos(C.tilt), acc = (q.h * (C.a * c + G * s) - q.r * (G * c - C.a * s)) / q.k2;
        if (C.tilt > 0 || acc > 0) { C.w += acc * h; C.tilt += C.w * h; if (C.tilt <= 0) { C.tilt = 0; C.w = 0; } }
        C.tiltMax = Math.max(C.tiltMax, C.tilt);
        if (C.tilt >= Math.PI / 2) { C.tilt = Math.PI / 2; C.w = 0; C.down = true; C.tDown = C.t; }
      }
      if (C.x >= edge) { C.out = C.out || (C.down || C.tilt > Math.atan(q.tips) ? 'fall' : C.on === 'table' ? 'off' : 'leave'); C.on = 'air'; C.a = 0; C.F = 0; }
      else if (C.on === 'table' && C.v === 0 && !C.out && (C.down || C.tilt === 0)) C.out = C.down ? 'fall' : 'stand';
    }
    return C;
  }
  function clothEnd(p) {
    const C = clothStart(p); for (let i = 0; i < 400 && !C.out; i++) clothStep(C, p, 0.02);
    return { out: C.out, x: C.x, tOut: C.tOut, xOut: C.xOut, vOut: C.vOut, tiltMax: C.tiltMax * 180 / Math.PI };
  }

  /* ============================================================
     RIDE — a test van brakes. A crash-test dummy sits on a seat that rubs a little; a ball on a shelf rolls freely
     ============================================================ */
  const RIDE = { mu: 0.3, room: 0.55, slack: 0.05, floor: 2.0, first: 0.4 };       // seat's friction (share of weight), metres to the padded dash, of play in the belt, from ball to front; s before the brakes (estimates)
  const rideStart = p => ({ t: 0, x: 0, v: p.sv, a: 0, d: { x: 0, v: p.sv, a: 0, by: null }, b: { x: 0, v: p.sv, a: 0, by: null }, done: false });
  function rideStep(R, p, dt) {                                 // x of the dummy and the ball: how far they have moved forward inside the van
    const n = Math.max(1, Math.ceil(dt / 0.001 - 1e-9)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const v0 = R.v; R.a = R.t >= RIDE.first - 1e-9 && R.v > 0 ? -p.sa : 0; R.v = Math.max(0, R.v + R.a * h); R.x += (v0 + R.v) / 2 * h; R.t += h;
      for (const [o, mu, room] of [[R.d, RIDE.mu * G, p.belt ? RIDE.slack : RIDE.room], [R.b, 0, RIDE.floor]]) {
        const u0 = o.v; if (o.by === 'belt' || o.by === 'dash' || o.by === 'front') { o.v = R.v; o.a = (o.v - u0) / h; continue; }
        o.v = u0 > R.v + 1e-12 ? Math.max(R.v, u0 - mu * h) : R.v; o.a = (o.v - u0) / h; o.by = mu && o.a < 0 ? 'seat' : null; o.x += (u0 + o.v) / 2 * h - (v0 + R.v) / 2 * h;
        if (o.x >= room) { o.x = room; o.hit = o.v - R.v; o.at = o.v; o.th = R.t; o.v = R.v; o.by = mu ? p.belt ? 'belt' : 'dash' : 'front'; }
      }
      if (R.v === 0 && R.d.v === 0 && !R.end) R.end = R.t;
    }
    R.done = R.v === 0 && R.d.v === 0; return R;
  }
  /* what the dummy does, seen from the road: with the van, or it slows less and slides forward. Exactly one of the options is true at any setting */
  const rideSays = p => p.belt || p.sa <= RIDE.mu * G ? 'with' : 'less';
  const rideTime = p => RIDE.first + p.sv / p.sa;                // s until the van stands
  const rideRate = p => clamp((rideTime(p) + 0.2) / 15, 0.08, 1);

  /* ============================================================
     PODS — nothing but one push each; 20 m to the dock
     ============================================================ */
  const PODS = { dock: 20 };
  const podTime = (F, m) => F > 0 ? Math.sqrt(2 * PODS.dock * m / F) : Infinity;
  const podsStart = p => ({ t: 0, a: { x: 0, v: 0, a: p.fa / p.ma, t1: null, v1: null }, b: { x: 0, v: 0, a: p.fb / p.mb, t1: null, v1: null } });
  function podsStep(S, p, dt) {
    for (const k of ['a', 'b']) {
      const o = S[k], acc = p['f' + k] / p['m' + k]; o.a = o.t1 == null ? acc : 0;
      if (o.t1 != null || !(acc > 0 || o.v > 0)) continue;
      const gap = PODS.dock - o.x, go = o.v * dt + acc * dt * dt / 2;
      if (go < gap) { o.x += go; o.v += acc * dt; }
      else { o.v1 = Math.sqrt(o.v * o.v + 2 * acc * gap); o.t1 = S.t + 2 * gap / (o.v + o.v1); o.x = PODS.dock; o.v = 0; o.a = 0; }     // the dock catches it
    }
    S.t += dt;
    return S;
  }
  const podsEnd = p => ({ a: { a: p.fa / p.ma, t: podTime(p.fa, p.ma) }, b: { a: p.fb / p.mb, t: podTime(p.fb, p.mb) } });

  /* ============================================================
     SLEDS — five hovering sleds, one clock. A motor pushes 100 N and has a mass of 50 kg
     ============================================================ */
  const SLED = {
    push: 100, motor: 50, frame: 150, all: 400,                 // N, kg, kg (sled with its first lead), kg with all five motors aboard
    massMotors: 4, massMin: 350,                                // "change the mass": four motors on in every lane, so nothing lighter than 350 kg can be built
    gust: 100, g0: 1, g1: 2.5, gustRun: 1                       // N against the sled from 1 s to 2.5 s of its first run, when the door is open
  };
  function laneOf(p, i) {                                       // lane i = 1…5: the push and the whole mass
    if (p.vary === 'mass') return { n: SLED.massMotors, F: SLED.massMotors * SLED.push, m: Math.max(SLED.massMin, p['m' + i]) };
    const n = p['n' + i];
    return { n, F: n * SLED.push, m: p.src === 'aboard' ? SLED.all : SLED.frame + SLED.motor * n };
  }
  /* no run is perfect: the push differs by up to 0.5 %, the mark by up to 1.5 cm. The same lane and run always differ in the same way */
  const slip = (i, r, a, T) => a * (1 + 0.005 * chance(i, r)) + 2 * 0.015 * chance(i + 20, r) / (T * T);
  const gusted = (p, i, r) => p.door === i && r === SLED.gustRun;
  function sledsStart(p, run) {
    const r = run || 1;
    return { t: 0, run: r, stop: false, lanes: [1, 2, 3, 4, 5].map(i => Object.assign(laneOf(p, i), { x: 0, v: 0, a: 0, gust: gusted(p, i, r) })) };
  }
  function sledsStep(S, p, dt) {                                // cut at the gust's beginning and end and at the clock, so exact at any dt
    const end = Math.min(p.stop, S.t + dt);
    for (const t1 of [SLED.g0, SLED.g1, end].sort((a, b) => a - b)) {
      if (t1 <= S.t || t1 > end) continue;
      const h = t1 - S.t, blow = S.t >= SLED.g0 - 1e-9 && S.t < SLED.g1 - 1e-9;
      S.lanes.forEach((o, k) => {
        o.a = slip(k + 1, S.run, o.F / o.m, p.stop) - (o.gust && blow ? SLED.gust / o.m : 0);
        o.x += o.v * h + o.a * h * h / 2; o.v += o.a * h;
      });
      S.t = t1;
    }
    if (S.t >= p.stop - 1e-9) S.stop = true;                     // all freeze where they are: v keeps the speed at that moment
    return S;
  }
  function sledsEnd(p) {
    /* per lane: the plan without chance, all its runs, their middle, the middle of the runs with no "door open" beside them,
       and where a fair plan (400 kg in every lane) would have put it */
    const T = p.stop, runs = []; for (let r = 1; r <= p.rep; r++) runs.push(sledsStep(sledsStart(p, r), p, T).lanes.map(o => o.x));
    return [1, 2, 3, 4, 5].map(i => {
      const o = laneOf(p, i), all = runs.map(r => r[i - 1]), log = all.map((d, k) => gusted(p, i, k + 1) ? 'door open' : ''), good = all.filter((d, k) => !log[k]);
      return { n: o.n, F: o.F, m: o.m, a: o.F / o.m, plan: SUM.from(o.F / o.m, T), runs: all, log, mid: middle(all), good: good.length ? middle(good) : null, fair: SUM.from(o.F / (p.vary === 'mass' ? o.m : SLED.all), T) };
    });
  }
  const sledsFair = p => p.vary === 'mass' || p.src === 'aboard' || new Set([1, 2, 3, 4, 5].map(i => laneOf(p, i).m)).size === 1;
  const blownBack = p => { if (!p.door) return false; const L = sledsEnd(p)[p.door - 1]; return Math.abs(L.mid - L.plan) > 0.15; };       // the gust shows in the lane's kept result
  function shapeOf(d) {
    /* what five noses in a row make: level (all within 0.15 m), line (climbs, and no nose is farther than 4 % of the climb from
       the straight line between first and last), bend (climbs less and less), steep (climbs more and more), fall, or mixed */
    const lo = Math.min(...d), hi = Math.max(...d), all = d[4] - d[0];
    if (hi - lo < 0.15) return 'level';
    const off = d.map((x, i) => x - (d[0] + all * i / 4)), worst = Math.max(...off.map(Math.abs)), up = d.every((x, i) => !i || x >= d[i - 1] - 0.05), dn = d.every((x, i) => !i || x <= d[i - 1] + 0.05);
    if (dn) return 'fall';
    if (!up) return 'mixed';
    if (worst <= 0.04 * all) return 'line';
    const st = [1, 2, 3, 4].map(i => d[i] - d[i - 1]), less = st.every((v, i) => !i || v <= st[i - 1] + 0.03 * all), more = st.every((v, i) => !i || v >= st[i - 1] - 0.03 * all);      // every step smaller than the last, or every step bigger
    return less && !more ? 'bend' : more && !less ? 'steep' : 'mixed';
  }

  /* ============================================================
     GAP — a sum turned into a glass sled, beside a real one with wheels
     ============================================================ */
  const GAP = { T: 4, mu: { hover: 0, hard: 0.005, soft: 0.02, flat: 0.05 } };       // rolling friction as a share of the weight (estimates)
  const gapHidden = p => GAP.mu[p.gw] * p.gm * G;                  // N: the most the wheels can hold back
  const gapNet = (F, back) => Math.max(0, F - back);
  const gapRow = (p, F) => {                                     // flag: where F ÷ m says; got: the real sled; guess: the glass sled with the student's hidden force
    const at = back => SUM.from(gapNet(F, back) / p.gm, GAP.T), want = at(0), got = at(gapHidden(p));
    return { F, want, got, guess: at(p.hid || 0), gap: want - got, stuck: got === 0 };
  };
  const gapTable = p => [100, 200, 300, 400, 500].map(F => gapRow(p, F));
  const gapMatch = p => gapTable(p).every(r => Math.abs(r.guess - r.got) <= 0.1);    // the guess is right when every run agrees within 10 cm
  function gapStart(p) {
    return { t: 0, stop: false, flag: gapRow(p, p.gf).want, real: { x: 0, v: 0, a: 0, F: p.gf, back: Math.min(p.gf, gapHidden(p)), net: gapNet(p.gf, gapHidden(p)) }, glass: { x: 0, v: 0, a: 0, F: p.gf, back: Math.min(p.gf, p.hid || 0), net: gapNet(p.gf, p.hid || 0) } };
  }
  function gapStep(S, p, dt) {
    const h = lim(GAP.T - S.t, 0, dt);
    for (const k of ['real', 'glass']) {
      const o = S[k], hold = k === 'real' ? gapHidden(p) : p.hid || 0;
      o.F = p.gf; o.back = o.v > 0 ? hold : Math.min(p.gf, hold); o.net = o.F - o.back; o.a = o.net / p.gm;
      const s = o.a < 0 ? Math.min(h, o.v / -o.a) : h; o.x += o.v * s + o.a * s * s / 2; o.v = Math.max(0, o.v + o.a * s);
    }
    S.t += h; if (S.t >= GAP.T - 1e-9) S.stop = true;
    return S;
  }

  /* ============================================================
     ROBOT — it knows only what the card says. The student's own test: 100 to 500 N, 400 kg in every lane, 4 s, hovering, three runs
     ============================================================ */
  const CARD = ['r_mass', 'r_same', 'r_force', 'r_unit', 'r_stop', 'r_surf', 'r_runs'];
  const ROBOT = { mass: 800, stop: 3, mu: 0.02, one: 100, runs: 3, hall: 20 };       // its habits when a line is missing; m of floor before the end net
  const CLAIMS = [
    { id: 1, say: 'A bigger motor makes a sled faster.', ok: false, why: 'it gives no numbers to check' },
    { id: 2, say: 'With 400 kg in every lane, each extra 100 N adds 0.25 m/s every second.', ok: true, why: 'it can be checked: the push is shared among the same kilograms' },
    { id: 3, say: 'Twice the push gives four times the distance.', ok: false, why: 'the noses say twice: 2 m, then 4 m' },
    { id: 4, say: 'The noses stopped at 2, 4, 6, 8 and 10 m.', ok: false, why: 'that is evidence, not a claim' }
  ];
  function robotPlan(p) {
    const missing = CARD.filter(k => !p[k]), start = missing.length < CARD.length, all = p.r_mass ? SLED.all : ROBOT.mass;
    const lanes = [1, 2, 3, 4, 5].map(i => ({
      /* no force line: one 100 N motor in every lane. No unit: it reads the number as pounds. No "same mass": it adds motors from the rack,
         and only the fifth sled comes to the full mass */
      F: (p.r_force ? 100 * i : ROBOT.one) * (p.r_force && !p.r_unit ? LBF : 1), m: p.r_same ? all : all - SLED.motor * (5 - i),
      back: p.r_surf ? 0 : ROBOT.mu * G * (p.r_same ? all : all - SLED.motor * (5 - i))
    }));
    return { start, missing, lanes, stop: p.r_stop ? 4 : ROBOT.stop, runs: p.r_runs ? ROBOT.runs : 1 };
  }
  /* one run of one lane at time t. In the robot's hall a door blows open during the first run of lane 3: with three runs the middle
     one hides it, with one run nobody can know */
  function robotRun(L, i, r, t, T, hall) {
    const a = slip(i + hall, r, gapNet(L.F, L.back) / L.m, T), u = lim(t, 0, T);
    let x = L.F > L.back ? a * u * u / 2 : 0;
    if (hall && i === 3 && r === 1 && x > 0) {
      const S = [SLED.g0, SLED.g1, u].filter(q => q <= u).sort((c, d) => c - d); let v = 0, s = 0, z = 0;
      for (const e of S) { const h = e - s, b = s >= SLED.g0 && s < SLED.g1 ? a - SLED.gust / L.m : a, k = b < 0 ? Math.min(h, v / -b) : h; z += v * k + b * k * k / 2; v = Math.max(0, v + b * h); s = e; }
      x = z;
    }
    return x;
  }
  function robotAt(p, t) {                                       // both halls at time t: the noses of the middle runs
    const R = robotPlan(p), T = R.stop, five = [1, 2, 3, 4, 5];
    const mid = (L, i, runs, hall, T1) => {                      // the run that ends in the middle, followed from the start
      const ends = []; for (let r = 1; r <= runs; r++) ends.push({ r, d: robotRun(L, i, r, T1, T1, hall) });
      ends.sort((a, b) => a.d - b.d); return robotRun(L, i, ends[(runs - 1) >> 1].r, t, T1, hall);
    };
    return { yours: five.map(i => mid({ F: 100 * i, m: SLED.all, back: 0 }, i, 3, 0, 4)), robot: five.map(i => R.start ? mid(R.lanes[i - 1], i, R.runs, 40, T) : 0) };
  }
  const robotStart = p => Object.assign({ t: 0, stop: false }, robotAt(p, 0));
  function robotStep(S, p, dt) { S.t = Math.min(4, S.t + dt); S.stop = S.t >= 4 - 1e-9; return Object.assign(S, robotAt(p, S.t)); }
  function robotEnd(p) {
    const R = robotPlan(p), d = robotAt(p, 9), off = d.robot.map((x, i) => x - d.yours[i]);
    return {
      start: R.start, missing: R.missing, stop: R.stop, runs: R.runs, lanes: R.lanes.map((L, i) => Object.assign({ d: d.robot[i], shown: Math.min(d.robot[i], ROBOT.hall), over: d.robot[i] > ROBOT.hall }, L)),
      yours: d.yours, robot: d.robot, off, worst: Math.max(...off.map(Math.abs)), shape: shapeOf(d.robot), claimOk: !!(CLAIMS[p.claim - 1] || {}).ok
    };
  }

  /* ============================================================
     ANSWER — the right option of each prediction, worked out from the settings. ANSWER(p, 'rink') gives one id;
     with no name and no p.setup it gives all seven
     ============================================================ */
  const ANS = {
    rink(p) {                                                   // the last 10 m: stop = never gets there | slow | keep | speed (never)
      const e = rinkEnd(p); if (e.stops && e.x < 20 + 1e-9) return 'stop';
      return rinkSlow(p, 4) + rinkSlow(p, 5) > 0 ? 'slow' : 'keep';
    },
    piano: p => pianoSnaps(p) ? 'none' : 'same',                  // steady speed, up, down or nought, needs just the weight: more and less are never right
    cloth(p) { const e = clothEnd(p), o = e.out; return o === 'off' ? 'leave' : o === 'stand' && e.x < 0.001 ? 'still' : o; },       // leave | fall | stand | still (never: the cloth always drags it a little)
    van: rideSays,                                              // speeding up, and not slowing at all, are never right
    pods(p) {                                                   // A | B | tie (within 1 % of the time) | none (neither is pushed)
      const e = podsEnd(p), a = e.a.t, b = e.b.t;
      return a === Infinity && b === Infinity ? 'none' : Math.abs(a - b) <= 0.01 * Math.min(a, b) ? 'tie' : a < b ? 'A' : 'B';
    },
    sleds: p => shapeOf([1, 2, 3, 4, 5].map(i => { const o = laneOf(p, i); return SUM.from(o.F / o.m, p.stop); })),    // the plan itself, chance and gust left out
    gap(p) {                                                    // past (never) | at (within 10 cm) | short | still
      const r = gapRow(p, p.gf); return r.stuck ? 'still' : r.gap <= 0.1 ? 'at' : 'short';
    },
    robot(p) {                                                  // none = does not start | same (every nose within 0.2 m) | far (some reach the net) | line | bend
      const e = robotEnd(p); if (!e.start || Math.max(...e.robot) < 0.05) return 'none';
      return e.worst <= 0.2 ? 'same' : e.lanes.some(l => l.over) ? 'far' : e.shape === 'line' || e.shape === 'level' ? 'line' : 'bend';
    }
  };
  function ANSWER(p, which) {
    const w = which || p.setup;
    if (w) return ANS[w](p);
    const all = {}; for (const k of Object.keys(ANS)) all[k] = ANS[k](p);
    return all;
  }

  /* ============================================================
     THE RUN
     ============================================================ */
  const kit = () => window.KITMS, A3 = () => window.A3_8A;
  const P0 = { setup: 'rink', t1: 'ice', t2: 'ice', t3: 'air', t4: 'air', t5: 'air', t6: 'air', rv: 2, rm: 20,
    pv: 2, ps: 2, dw: 4900, dt: 0, df: 0,
    cv: 3, cm: 'cotton', cg: 'tumbler', cfull: false, ce: 0.4,
    sv: 12, sa: 7, belt: false,
    fa: 100, ma: 100, fb: 200, mb: 200,
    vary: 'force', src: 'rack', n1: 1, n2: 2, n3: 3, n4: 4, n5: 5, m1: 400, m2: 600, m3: 800, m4: 1200, m5: 1600, stop: 4, rep: 1, door: 0,
    gf: 300, gm: 400, gw: 'soft', hid: 0,
    r_mass: false, r_same: true, r_force: true, r_unit: true, r_stop: true, r_surf: true, r_runs: true, claim: 1 };
  const preset = o => Object.assign({}, P0, { pre: 1 }, o);
  const HOME = { rink: [-2.32, 0.17], piano: [-1.75, 0.03], cloth: [-1.42, 0.30], van: [-1.50, 0.13], pods: [-1.80, 0.36], sleds: [-1.80, 0.62], gap: [-1.85, 0.175], robot: [-1.62, 0.40] };
  const five = [1, 2, 3, 4, 5], podT = p => { const e = podsEnd(p), t = [e.a.t, e.b.t].filter(isFinite); return t.length ? Math.max(...t) : 0; };
  const podRate = p => clamp(podT(p) / 11, 0.5, 5);
  function setup(S) {
    const p = S.p; if (!S.cam || S.camFor !== p.setup) { const H = HOME[p.setup]; S.cam = Camera({ theta: H[0], phi: H[1], dist: 1, target: [0, 0, 0], fov: 0.62 }); S.camFor = p.setup; S.cam.minDist = p.setup === 'cloth' ? 0.5 : 3; S.cam.maxDist = p.setup === 'cloth' ? 6 : 160; }
    S.ta = 0; S.over = false; S.overAt = null; S.hist = []; S.gh = [];
    if (p.setup === 'rink') { S.R = rinkStart(p); S.gh = [0]; S.hist = [[0, p.rv, 0]]; }
    if (p.setup === 'piano') { S.K = pianoStart(p); S.hist = [[0, S.K.T, 0, 0]]; }
    if (p.setup === 'cloth') { S.C = clothStart(p); S.hist = [[0, 0, 0, 0]]; S.wait = 1.2; }
    if (p.setup === 'van') { S.V = rideStart(p); S.gh = [[0, 0]]; S.hist = [[0, p.sv, p.sv, p.sv, 0, 0]]; }
    if (p.setup === 'pods') { S.O = podsStart(p); S.gh = [[0, 0]]; S.hist = [[0, 0, 0]]; }
    if (p.setup === 'sleds') { S.D = sledsStart(p, 1); S.runs = []; S.hold = 0; }
    if (p.setup === 'gap') { S.Q = gapStart(p); const k = p.gm + p.gw; if (S.triedFor !== k) { S.triedFor = k; S.tried = {}; } S.hist = [[0, 0, 0]]; }
    if (p.setup === 'robot') { S.B = robotStart(p); S.E = robotEnd(p); }
  }
  function step(S, dt) {
    const p = S.p, H = S.hist, last = H[H.length - 1]; S.ta += dt; if (S.over) { if (S.overAt == null) S.overAt = S.ta; return; }
    if (p.setup === 'rink') { const R = S.R; rinkStep(R, p, dt * 1.5); while (S.gh.length <= Math.floor(R.t + 1e-6) && !R.stop) S.gh.push(R.x); if (R.t - last[0] >= 0.05) H.push([R.t, R.v, R.x]); S.over = R.stop && S.ta > 1.5 || R.x > 47; }
    else if (p.setup === 'piano') { const K = S.K; pianoStep(K, p, dt); if (K.t - last[0] >= 0.05) H.push([K.t, K.T, K.v, K.phase]); if (H.length > 900) for (let i = H.length - 2; i > 0; i -= 2) H.splice(i, 1); }
    else if (p.setup === 'cloth') { if (S.wait > 0) { S.wait -= dt; return; } const C = S.C; clothStep(C, p, dt / 50 * (C.out ? 2.5 : 1)); if (C.t - last[0] >= 0.002) H.push([C.t, C.x, C.v, Math.min(p.cv, p.cv)]); S.over = !!C.out && C.t > (S.end || (S.end = C.t + 0.05)) && (C.on !== 'air' || C.y <= -CLOTH.height + 1e-6); if (!C.out) S.end = null; if (C.t > 1.2) S.over = true; }
    else if (p.setup === 'van') { const V = S.V; rideStep(V, p, dt * rideRate(p)); const e = Math.max(0.1, rideTime(p) / 22); while (S.gh.length <= Math.floor(V.t / e + 1e-6) && !V.done) S.gh.push([V.x, V.d.x]); H.push([V.t, V.v, V.d.v, V.b.v, V.d.x, V.b.x]); if (H.length > 900) for (let i = H.length - 2; i > 0; i -= 2) H.splice(i, 1); S.over = V.done && V.t > V.end + 0.12; }
    else if (p.setup === 'pods') { const O = S.O, h = dt * podRate(p); podsStep(O, p, h); while (S.gh.length <= Math.floor(O.t + 1e-6)) S.gh.push([O.a.t1 == null ? O.a.x : null, O.b.t1 == null ? O.b.x : null]); if (O.t - last[0] >= 0.05) H.push([O.t, O.a.x, O.b.x]); S.over = O.t > 1 && O.t > podT(p) + 0.6 && S.ta > 4; }
    else if (p.setup === 'sleds') { const D = S.D; if (D.stop) { S.hold += dt; if (S.runs.length < p.rep && S.hold > 0.5) { S.D = sledsStart(p, S.runs.length + 1); S.hold = 0; } else if (S.runs.length >= p.rep && S.hold > 0.3) S.over = true; return; } sledsStep(D, p, dt * (D.run > 1 ? 1.4 : 0.55)); if (D.stop) S.runs.push(D.lanes.map(o => o.x)); }
    else if (p.setup === 'gap') { const Q = S.Q; gapStep(Q, p, dt * 0.5); H.push([Q.t, Q.real.x, Q.glass.x]); if (Q.stop) { const r = gapRow(p, p.gf), j = r.stuck || p.gw === 'hover' && 0 ? 0 : 0.035 * chance(p.gf / 100 + 7, p.gm / 50); Q.real.x = Math.max(0, r.got + j); S.tried[p.gf] = [r.want, Q.real.x]; S.over = true; } /* a measured place is never quite the same */ }
    else { const B = S.B; robotStep(B, p, dt * 0.5); if (B.stop) S.over = true; }
  }

  /* ---------------- words ---------------- */
  const f0 = v => (Math.abs(v) < 0.5 ? 0 : v).toFixed(0).replace('-', '−'), f1 = v => (Math.abs(v) < 0.05 ? 0 : v).toFixed(1).replace('-', '−'), f2 = v => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2).replace('-', '−'), num = v => f1(v).replace(/\.0$/, ''), num2 = v => f2(v).replace(/\.?0+$/, ''), big = v => Math.round(v).toLocaleString('en').replace('-', '−');
  const FLOOR = { concrete: 'concrete', wood: 'wood', ice: 'ice', air: 'air cushion' }, WARE = { tumbler: 'tumbler', wine: 'wine glass', candle: 'candlestick' }, WHEEL = { hover: 'hovering', hard: 'hard wheels', soft: 'soft wheels', flat: 'flat tyres' };
  const ONF = { concrete: 'concrete', wood: 'wood', ice: 'ice', air: 'an air cushion' };
  const GO = '#4FE39A', AC = '#FFA53A', RED = '#FF5548', CA = '#FFB07A', CB = '#7CC7FF', GLASS = '#8FE0FF', GOLD = '#FFD36B';
  const CARDSAY = { r_mass: 'Total mass: 400 kg', r_same: 'Same mass in every lane', r_force: 'Push: 100, 200, 300, 400, 500', r_unit: 'Unit of the push: newtons', r_stop: 'Clock stopped at 4 s', r_surf: 'Hovering: nothing rubs', r_runs: 'Three runs, middle one kept' };
  const CARDGAP = { r_mass: 'Total mass:  ______ kg', r_same: 'Same mass in every lane?  ______', r_force: 'Push:  ___,  ___,  ___,  ___,  ___', r_unit: 'Unit of the push:  __________', r_stop: 'Clock stopped at  ____ s', r_surf: 'Surface:  __________', r_runs: 'Runs:  ______' };
  const hN = v => big(Math.round(v / 100) * 100);
  const cap = t => t[0].toUpperCase() + t.slice(1);

  /* ============================================================
     DRAWING
     ============================================================ */
  const soft = t => { const k = clamp(t, 0, 1); return k * k * (3 - 2 * k); };
  function onPlane(S, e, o, u, v, a, b) {                          // the point (a, b) of the plane o + a·u + b·v under the finger
    const G3 = window.GL3, P = (a, b) => G3.at(S, [0, 1, 2].map(i => o[i] + a * u[i] + b * v[i]));
    for (let k = 0; k < 8; k++) { const d = 0.01 * (S.cam.dist || 1), q = P(a, b), qa = P(a + d, b), qb = P(a, b + d), ax = (qa.x - q.x) / d, ay = (qa.y - q.y) / d, bx = (qb.x - q.x) / d, by = (qb.y - q.y) / d, D = ax * by - ay * bx; if (Math.abs(D) < 1e-9) break; const ex = e.x - q.x, ey = e.y - q.y; a += (ex * by - ey * bx) / D; b += (ey * ax - ex * ay) / D; }
    return [a, b];
  }
  const phone = g => g.w < 640, BG = '#0B111C', at3 = (o, x, y, z) => o.position.set(x, y, z);

  /* ---------------- 1 · the floor that never stops you ---------------- metres; stone drawn 5 times too big */
  const SB = 5, root = F => 0.36 * Math.sqrt(Math.abs(F));         // small forces are drawn longer than their share, or ice would show none
  function drawRink(S, g) {
    const p = S.p, G3 = window.GL3, K0 = kit(), A = A3(), R = S.R, T6 = [p.t1, p.t2, p.t3, p.t4, p.t5, p.t6];
    const sc = G3.scene(S, 'rink' + T6.join(), K => {
      K.space({ r: 240 }); const W = 4.6; T6.forEach((k, i) => A.tile(K, k, 5, W, { at: [5 * i, 0, 0] })); A.tile(K, 'wood', 5, W, { at: [-5, 0, 0] });
      const h = K.group(); K.box([58, 0.25, 6.2], 'plaster', { in: h, at: [1.5, 5.1, 2.9], bevel: 0, m: { color: '#5D6B78' } }); K.box([58, 2.6, 0.1], 'gloss', { in: h, at: [1.5, 3.7, -0.12], bevel: 0, m: { color: '#3A444E', roughness: 0.35 } }); K.box([22.5, 5.2, 0.1], 'gloss', { in: h, at: [-16.25, 0, -0.121], bevel: 0, m: { color: '#3A444E', roughness: 0.35 } }); K.box([58, 6.4, 0.1], 'gloss', { in: h, at: [1.5, -5.5, -0.12], bevel: 0, m: { color: '#3A444E', roughness: 0.35 } });
      for (let x = -25; x < 28; x += 4.2) { K.box([3.0, 0.05, 1.9], 'glow', { in: h, at: [x + 1.6, 4.95, 3.7], bevel: 0, cast: false, m: { color: '#7FA3C8' } }); K.box([0.3, 0.4, 6.2], 'steel', { in: h, at: [x - 0.4, 4.9, 2.9], m: { color: '#6F7C88' } }); K.box([0.22, 9.6, 0.3], 'steel', { in: h, at: [x - 0.4, 0.3, 6.1], m: { color: '#6F7C88' }, cast: false }); K.box([2.0, 0.18, 0.06], 'glow', { in: h, at: [x + 1.6, 2.4, 5.9], bevel: 0, cast: false, m: { color: '#FFF3DC' } }); }
      // the far wall and its open door, then nothing at all
      for (const s of [1]) K.box([0.3, 2.3, 6.2], 'plaster', { in: h, at: [30.2, s * 3.75 + 0.3, 2.9], bevel: 0, m: { color: '#5D6B78' } }); K.box([0.3, 7.6, 2.2], 'plaster', { in: h, at: [30.2, 1.3, 4.9], bevel: 0, m: { color: '#5D6B78' } }); const post = [-1, 1].map(s => K.box([0.4, 0.14, 3.8], 'gloss', { in: s < 0 ? K.group() : h, at: [30.2, s * 2.55 + 0.02, 1.9], m: { color: '#E8B12B', emissive: '#E8B12B', emissiveIntensity: 0.25, transparent: s < 0 } }))[0]; K.box([0.4, 5.2, 0.14], 'gloss', { in: h, at: [30.2, 0, 3.82], m: { color: '#E8B12B', emissive: '#E8B12B', emissiveIntensity: 0.25 } }); A.weld(K, h);
      const vy = A.voyager(K, { at: [34, 15, 3.4] }); vy.scale.setScalar(1.5);
      const st = A.stone(K, {}), gh = A.ghosts(K, 60, A.bake(K, st, {}), '#BFE0FF', { alpha: 0.55 }); st.scale.setScalar(SB); const fr = K.arrow(RED, 0.10), vv = K.arrow(GO, 0.08);
      for (let i = 0; i <= 6; i++) A.words(K, 1.1, 0.5, i * 5 + ' m', { at: [i * 5, -2.75, -0.06], ink: '#DCE9F2', glow: true, px: 128 }); K.lamp('#FFF0D8', 40, { at: [8, -3, 5], range: 26 }); K.lamp('#FFF0D8', 40, { at: [22, -3, 5], range: 26 });
      const m1 = A.bigMeter(K, 'SPEED', 15, { at: [0, 0, 0], rot: [0, 0, 0.75] }), m2 = A.bigMeter(K, 'FRICTION', 15, { at: [0, 0, 0], rot: [0, 0, 0.75] });
      return s => { const R = s.R, q = s.p, x0 = s.ta < 0.02 ? -0.55 * q.rv : 0; at3(st, R.x + x0, 0, 0); let n = 0; s.gh.forEach(x => { if (n < 60 && x < R.x - 0.7) gh.put(n++, x, 0, 0, 0, SB * 0.98); }); gh.done(n); const w = R.F < 0 ? Math.max(1.3, root(R.F)) : 0; fr.set([R.x - 0.1, -0.95, 0.10], [R.x - 0.1 - (R.t > 0.05 ? w : 0), -0.95, 0.10]); vv.set([R.x + x0 + 0.3, 0, 1.15], [R.x + x0 + 0.3 + R.v * 0.9, 0, 1.15]); vy.position.x = 33 + s.ta * 0.12; { const o = 1 - 0.8 * soft((R.x - 25.5) / 1.5) * (1 - soft((R.x - 32.5) / 1.5)); post.material.opacity = o; post.material.depthWrite = o > 0.95; post.castShadow = o > 0.95; } const mx = clamp(R.x, 5, 24); at3(m1, mx - 0.8, -4.9, 0); at3(m2, mx + 2.0, -4.2, 0); m1.rotation.z = m2.rotation.z = s.cam.theta + Math.PI / 2; { const t = s.cam.theta, ux = -Math.sin(t), uy = Math.cos(t), ex = Math.cos(t), ey = Math.sin(t), k = s.over ? soft((s.ta - (s.overAt == null ? s.ta : s.overAt)) / 0.8) : 1 - soft((R.t - 0.05) / 0.9), put = (m, d0, d1, z0) => { const d = lerp(d0, d1 + (s.over ? 0 : 0.95), k), e = lerp(1.9, s.over ? 5.6 : 3.7, k); at3(m, Math.min(27, R.x + ux * d + ex * e), uy * d + ey * e, z0 * (1 - k)); m.scale.setScalar(15 * lerp(1, s.over ? 0.78 : 0.62, k)); }; /* one on the other while it slides; side by side in front while the floors can be tapped */ put(m1, 2.9, 0.75, 1.06); put(m2, 2.9, 2.2, 0); m1.visible = m2.visible = R.x < 26.4; void mx; } m1.show(f2(R.v), 'm/s', GO, R.stop ? 'stopped' : 'of the stone'); m2.show(R.stop ? '0' : -R.F >= 10 ? f0(-R.F) : f1(-R.F), 'N', '#FF8A7A', R.stop ? 'standing still' : R.F === 0 ? 'nothing rubs' : 'backward'); };
    }, { radius: 24, focus: [14, 0, 0], env: 0.42, key: 1.7, light: [-0.25, -0.75, 1], refit: true, frame: [[-3.4, -2.2, 0], [12, 2.5, 3.4]], view: { theta: HOME.rink[0], phi: HOME.rink[1] } });
    if (sc) { /* it starts beside the stone, looking down the hall, goes along with it and swings round to look out of the door */
      const u = soft(R.x / 30), base = lerp(phone(g) ? -2.58 : -2.32, -0.78, u), e = S.over && !(R.x > 30) ? 0 : 1; if (S.thR == null || S.camRk !== S.cam) { S.camRk = S.cam; S.thR = HOME.rink[0]; } S.cam.theta += base - S.thR; S.thR = base; sc.o.view = { theta: base, phi: HOME.rink[1] };
      const w = R.t < 0.05 ? 0 : soft((R.t - 0.05) / 2.2); sc.o.frame = S.over && R.x > 30 ? [[lerp(R.x - 8, 22, soft((S.ta - (S.overAt || S.ta)) / 1.6)), -2.2, 0], [R.x + 1.2, 2.5, 4.4]] : [[R.x - lerp(3.6, 6.5, w), -2.2, 0.1], [R.x + lerp(phone(g) ? 12.5 : 12.6, 9, w), 2.5, 3.2]]; void e; }
    G3.draw(g, S, sc, { bg: BG }); const nar = phone(g), LB = [];
    if (R.F < 0 && !R.stop && R.t > 0.05) LB.push({ at: [R.x - 0.1 - Math.max(1.3, root(R.F)), -0.95, 0.1], text: 'push of the ' + FLOOR[T6[R.tile]] + ' on the stone', colour: '#FF8A7A', side: 'b' }); else if (!R.stop && R.t > 0.5) LB.push({ at: [R.x, 0, 0.2], text: 'no push along the floor', colour: '#CFE0EE', side: 'b', r: 14 });
    if (!nar) { T6.forEach((k, i) => { if ((!i || T6[i - 1] !== k) && Math.abs(5 * i + 2.5 - R.x) > (R.t < 0.05 || S.over ? 3.4 : 8)) LB.push({ at: [5 * i + 2.5, 2.3, 0], text: FLOOR[k], side: 't', colour: '#C8D6E4' }); }); if (R.x > 20) LB.push({ at: [33 + S.ta * 0.12, 15, 0.6], text: 'Voyager 1, coasting at 17 km/s', sub: 'no engine pushes it along', side: 'b' }); } G3.labels(g, S, LB);
    if (R.t < 0.05 || S.over) { T6.forEach((k, i) => { const c = [5 * i + 2.5, 1.7, 0.05], q = S.cam.project(c); if (q.x > 8 && q.x < g.w - 8) G3.handle(g, S, c, 't' + (i + 1), { r: 11 }); }); G3.handle(g, S, [R.t < 0.05 ? -0.55 * p.rv - 0.75 : -0.55 * p.rv - 0.75, 0, 0.6], 'rv'); }
    const e = rinkEnd(p); const head = p.rv <= 0 ? 'Not pushed at all: it stays where it is' : R.t < 0.05 ? 'One push, then nothing: how far will it go?' : R.stop ? 'Stopped after ' + (R.x < 10 ? f1(R.x) : f0(R.x)) + ' m by the push of the ' + FLOOR[T6[R.tile]] : R.x > 30 ? 'Out of the door at ' + f2(R.v) + ' m/s, and nothing left to stop it' : R.F === 0 ? 'Nothing rubs: it keeps its ' + f2(R.v) + ' m/s. That is inertia' : 'The ' + FLOOR[T6[R.tile]] + ' pushes back with ' + (-R.F >= 10 ? f0(-R.F) : f1(-R.F)) + ' N: now ' + f2(R.v) + ' m/s'; void e;
    K0.header(g, head, (R.stop || R.x > 29.5 ? 'no red arrow ever pointed forward: nothing pushed it on' : 'red: a force on the stone · green: its velocity') + ' · ghosts every second, 1.5 times faster than life · stone drawn 5 times too big');
  }

  /* ---------------- 2 · a grand piano on a rope ---------------- metres; the street moves, the camera rides with the piano */
  const RX = -1.55, TX = 2.15, FS = 1 / 2900, PYY = -1.6;          // where the two pianos hang; metres of arrow for one newton
  function drawPiano(S, g) {
    const p = S.p, G3 = window.GL3, K0 = kit(), A = A3(), K1 = S.K, d = pianoDraw(p);
    const sc = G3.scene(S, 'piano', K => {
      const T = K.T; A.dome(K, { r: 400, low: '#2C3658', high: '#080C18', glow: '#5A6FA0', sun: [0.4, 0.8, 0.2], stars: 1 }); const st = K.group(); A.street(K, { in: st, at: [0, 3.2, 0], z0: PIANO.mats - 1.6, z1: 34, w: 26 }); for (let i = 0; i < 4; i++) K.box([4.4, 3.2, 0.38], 'foam', { in: st, at: [RX + 0.08 * Math.sin(i * 3), PYY, PIANO.mats - 0.95 - 0.40 * i + 0.4], bevel: 0.1, m: { color: ['#2F6FB5', '#D8DDE2'][i % 2] } });
      const re = K.group({ at: [RX, PYY, 0] }), rp = A.piano(K, { in: re }), tw = K.group({ at: [TX, PYY, 0] }); A.piano(K, { in: tw, glass: true }); re.rotation.z = -0.42; tw.rotation.z = -0.42; const tp = rp.top;
      const rope = K.cyl(0.028, 1, 'rubber', { m: { color: '#C9A86A', roughness: 1 } }), hook = K.group({ in: re, at: [tp[0], tp[1], tp[2]] }); K.tube([[0, 0, 0.18], [0.05, 0, 0.12], [0.07, 0, 0.03], [0, 0, -0.03], [-0.06, 0, 0.02]], 0.02, 'steel', { in: hook }); const dl = A.dial(K, 0.62, 6000, { at: [RX, PYY - 0.35, 3.0] }); K.lamp('#FFE2B8', 14, { at: [0, -5, 3], range: 16 });
      const tR = K.arrow(RED, 0.055), wR = K.arrow(RED, 0.055), tG = K.arrow(RED, 0.055), wG = K.arrow(RED, 0.055), fG = K.arrow('#FF9AD0', 0.055), mR = K.arrow(RED, 0.055), aR = K.arrow(AC, 0.05), vR = K.arrow(GO, 0.05);
      return s => { const k = s.K, q = s.p, y = PYY - 0.95; st.position.z = -k.z; const sn = k.snap != null; rope.visible = dl.visible = true; rope.scale.z = 9; at3(rope, RX, PYY - 0.07, sn ? 2.3 : 1.5); dl.show(Math.round(k.T / 100) * 100); hook.visible = !sn; tw.position.z = clamp(k.g.gap, -3.2, 3.2); tw.rotation.y = 0;
        const see = q.dt > 0 && q.dw > 0 || k.phase === 'mats' ? 1 : 0; tR.set([RX, y, 0.35], [RX, y, 0.35 + k.T * FS * see]); wR.set([RX + 0.14, y, -0.15], [RX + 0.14, y, -0.15 - PIANO.W * FS * see]); mR.set([RX - 0.3, y, 0.1], [RX - 0.3, y, 0.1 + (k.phase === 'mats' ? PIANO.W * FS : 0)]); aR.set([RX - 1.2, y, 0], [RX - 1.2, y, clamp(k.a, -3, 3) * 0.9]); vR.set([RX - 1.5, y, 0], [RX - 1.5, y, clamp(k.v, -4, 4) * 0.45]);
        const z = Math.abs(k.g.gap) > 1.2 ? 0 : tw.position.z; tw.visible = k.phase !== 'fall' && k.phase !== 'mats'; if (rp.slings) { const sl = k.snap != null; rp.slings.scale.z = sl ? 0.28 : 1; rp.slings.position.z = sl ? 0.24 : 0; } const on = tw.visible ? FS : 0; tG.set([TX, y, z + 0.35], [TX, y, z + 0.35 + q.dt * on]); wG.set([TX + 0.14, y, z - 0.15], [TX + 0.14, y, z - 0.15 - q.dw * on]); fG.set([TX + 1.05, y, z], [TX + 1.05, y, z + q.df * on]); };
    }, { radius: 7, focus: [0.3, -1.5, 0], env: 0.42, key: 1.8, keyColour: '#DCE6FF', light: [-0.4, -1, 0.7], frame: [[-3.6, PYY, -2.3], [4.1, PYY, 3.65]], frameN: [[-3.3, PYY, -2.9], [4.2, PYY, 3.65]], view: { theta: HOME.piano[0], phi: HOME.piano[1] } });
    G3.draw(g, S, sc, { bg: BG }); const nar = phone(g), y = PYY - 0.95, zg = clamp(K1.g.gap, -3.2, 3.2), lost = Math.abs(K1.g.gap) > 1.2, z = lost ? 0 : zg, gone = K1.phase === 'fall' || K1.phase === 'mats', LB = [];
    const see = p.dt > 0 && p.dw > 0 || K1.phase === 'mats'; if (K1.phase === 'mats') LB.push({ at: [RX - 0.3, y, 0.1 + PIANO.W * FS], text: (nar ? '' : 'push of the mats on the piano ') + hN(PIANO.W) + ' N', colour: '#FF8A7A', side: 'l' }); if (!see) { if (!nar) LB.push({ at: [RX, y, 0.3], text: 'the real one', colour: '#E7EDFB', side: 'l' }); } else if (!nar) LB.push({ at: [RX, y, 0.35 + K1.T * FS * 0.9], text: K1.T > 1 ? 'pull of the rope on the piano ' + hN(K1.T) + ' N' : 'the rope pulls with nothing', colour: '#FF8A7A', side: 'l' }, { at: [RX + 0.14, y, -0.15 - PIANO.W * FS * 0.9], text: 'pull of Earth on the piano ' + hN(PIANO.W) + ' N', colour: '#FF8A7A', side: 'l' }); else LB.push({ at: [RX, y, 1], text: hN(K1.T) + ' N', colour: '#FF8A7A', side: 'l' });
    if (!gone) LB.push({ at: [TX + 0.6, PYY, z + 0.2], text: lost ? (nar ? 'try again' : 'your drawing. Pull a ring to try again') : nar ? 'draw here' : d.empty || !p.dt ? 'glass piano: draw its forces' : 'it obeys your drawing', colour: GLASS, side: 'r' }); if (nar && !gone) LB.push({ at: [TX, y, z + 0.35 + Math.max(0.15, p.dt * FS)], text: 'rope', colour: GOLD, side: 't', r: 14 }, { at: [TX + 0.14, y, z - 0.15 - Math.max(0.15, p.dw * FS)], text: 'weight', colour: GOLD, side: 'l', r: 14 }, { at: [TX + 1.05, y, z + p.df * FS], text: 'motion?', colour: GOLD, side: 'b', r: 12 }); if (!nar && !gone) { if (p.dt) LB.push({ at: [TX, y, z + 0.35 + p.dt * FS], text: 'rope: ' + big(p.dt) + ' N', side: 'r', colour: '#FF8A7A', r: 14 }); if (p.dw) LB.push({ at: [TX + 0.14, y, z - 0.15 - p.dw * FS], text: 'weight: ' + big(p.dw) + ' N', side: 'r', colour: '#FF8A7A', r: 14 }); if (!p.dt) LB.push({ at: [TX, y, z + 0.5], text: 'pull here: rope', side: 't', colour: GOLD, r: 14 }); if (!p.df) LB.push({ at: [TX + 1.05, y, z], text: 'pull here: “force of motion”?', side: 'b', colour: GOLD, r: 12 }); if (p.df) LB.push({ at: [TX + 1.05, y, z + p.df * FS], text: '“force of motion”: ' + big(p.df) + ' N', side: 'r', colour: '#FF9AD0', r: 14 }); } if (Math.abs(K1.a) > 0.05 && !nar && K1.phase !== 'mats') LB.push({ at: [RX - 1.2, y, clamp(K1.a, -3, 3) * 0.9], text: f1(Math.abs(K1.a)) + ' m/s each second, ' + (K1.a > 0 ? 'upward' : 'downward'), colour: AC, side: 'l' });
    G3.labels(g, S, LB); if (!gone) { G3.handle(g, S, [TX, y, z + 0.35 + Math.max(0.15, p.dt * FS)], 'dt'); G3.handle(g, S, [TX + 0.14, y, z - 0.15 - Math.max(0.15, p.dw * FS)], 'dw'); G3.handle(g, S, [TX + 1.05, y, z + p.df * FS], 'df', { r: 11 }); }
    const ph = K1.phase, up = K1.v > 0.01, dn = K1.v < -0.01, off = Math.abs(K1.g.gap) > 0.25, dir = up ? 'rising' : 'sinking'; const net = hN(K1.T < 1 ? PIANO.W : Math.abs(K1.T - PIANO.W)), still = Math.abs(K1.v) < 0.01, hold = still ? 'Hanging still: ' : cap(dir) + ' at a steady ' + num(Math.abs(K1.v)) + ' m/s: ', even = hN(K1.T) + ' N up, ' + hN(PIANO.W) + ' N down, balanced', judge = d.right ? 'Your drawing is right: ' + even : p.df && d.balanced ? 'It keeps up, but what is pushing with that “force of motion”? Nothing is' : d.balanced ? (d.empty ? 'It keeps up, but Earth does pull, with 4,900 N. Draw that too' : 'It keeps up, but Earth pulls with 4,900 N, not ' + big(p.dw)) : off ? 'Your arrows leave ' + big(Math.abs(d.net)) + ' N over, so the glass piano ' + (d.net > 0 ? 'shoots up' : 'drops') : '';
    const head = ph === 'fall' ? 'Snap! Starting that fast needed ' + hN(pianoPull(p.pv / p.ps)) + ' N, and the rope holds 6,000 N' : ph === 'mats' ? 'Caught by the crash mats. Start more gently: at least ' + f1(Math.ceil(pianoGentlest(p.pv) * 10 + 0.05) / 10) + ' s for ' + num(p.pv) + ' m/s' : ph === 'start' && Math.abs(K1.a) > 0.05 ? 'Net force ' + net + ' N ' + (K1.a > 0 ? 'up: it gains upward speed' : 'down: it gains downward speed') : ph === 'slow' ? 'Net force ' + net + ' N ' + (K1.a > 0 ? 'up' : 'down') + ': it slows to a stop' : K1.g.on && judge ? judge : hold + even;
    void up; void dn; K0.header(g, head || 'The winch turns', 'piano 500 kg · green: velocity · orange: change in velocity each second · red: a force on the piano · we ride along with it');
  }

  /* ---------------- 3 · the tablecloth trick ---------------- metres, true size; time 50 times slower */
  const TH = 0.75, EX = 0.40;                                       // table height, its right-hand edge
  function drawCloth(S, g) {
    const p = S.p, G3 = window.GL3, K0 = kit(), A = A3(), C = S.C, x0 = p.ce - 0.40;
    const sc = G3.scene(S, ['cloth', p.cg, p.cfull, p.cm, phone(g)].join(), K => { const MX = phone(g) ? -0.24 : 0;
      const T = K.T, wl = new T.Mesh(new T.CylinderGeometry(3.4, 3.4, 3.4, 72, 1, true).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ map: K.tex.room(), side: T.BackSide, color: new T.Color('#9A6A48').multiplyScalar(0.95), toneMapped: false })); wl.position.z = 1.2; wl.rotation.z = 0.5; K.root.add(wl); const boards = K.tex.wood().clone(); boards.repeat.set(4, 4); boards.needsUpdate = true; K.sc.trash.push(boards); K.mesh(new T.CircleGeometry(3.4, 48), 'wood', { m: { map: boards, color: '#6E4A33' }, at: [0, 0, 0] });
      K.box([0.80, 1.30, 0.035], 'wood', { at: [0, 0, TH - 0.0175], bevel: 0.008, m: { color: '#C98A58', roughness: 0.35 } }); K.box([0.70, 1.18, 0.07], 'wood', { at: [0, 0, TH - 0.07], m: { color: '#A56B40' } }); for (const a of [-1, 1]) for (const b of [-1, 1]) K.lathe([[0.020, 0], [0.026, 0.05], [0.020, 0.10], [0.033, 0.35], [0.024, 0.52], [0.034, 0.60], [0.034, 0.70]], 'wood', { at: [a * 0.32, b * 0.55, 0], m: { color: '#A56B40' } }); K.ruler(0.8, { at: [-0.40, -0.625, TH] });
      const m = 96, n = 26, geo = A.sheet(K, m, n, (i, j) => [i / m, j / n, 0]), col = { silk: '#F2E4EE', cotton: '#F7F5EF', linen: '#D9C8A4' }[p.cm], weave = A.pic(K, 'weave' + p.cm, 256, 256, (x, w, h) => { x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, w, h); const s = p.cm === 'linen' ? 8 : p.cm === 'cotton' ? 4 : 2; for (let i = 0; i < w; i += s) { x.fillStyle = 'rgba(0,0,0,' + (p.cm === 'silk' ? 0.03 : 0.09) + ')'; x.fillRect(i, 0, s / 2, h); x.fillRect(0, i, w, s / 2); } }).clone(); weave.repeat.set(p.cm === 'linen' ? 10 : 16, p.cm === 'linen' ? 12 : 18); weave.needsUpdate = true; K.sc.trash.push(weave);
      const cl = K.mesh(geo, 'matt', { m: { color: col, map: weave, roughness: p.cm === 'silk' ? 0.32 : 0.9, sheen: 0.6, side: T.DoubleSide, emissive: col, emissiveIntensity: 0.06 } }), P = geo.attributes.position; cl.frustumCulled = false; const bar = K.rod([0, -0.62, 0], [0, 0.62, 0], 0.011, 'steel'), cord = K.rod([0, 0, 0], [1.6, 0, 0], 0.005, 'rubber', { m: { color: '#C2332B' } });
      const ware = [-0.36, 0, 0.36].map(y => { const q = K.group(); q.y0 = y; const t = A.tableware(K, p.cg, p.cfull, { in: q }); q.t = t; return q; }), r = glassOf(p).r, fr = K.arrow(RED, 0.0062), vv = K.arrow(GO, 0.0062), plates = [0, 1].map(() => { const q = K.group(); K.lathe([[0, 0.002], [0.055, 0.002], [0.06, 0.004], [0.092, 0.012], [0.098, 0.016], [0.094, 0.017], [0.060, 0.008], [0, 0.006]], 'ceramic', { in: q, m: { color: '#F4F1EA', roughness: 0.18, side: T.DoubleSide } }); K.lathe([[0.090, 0.0145], [0.094, 0.0168], [0.0925, 0.0172], [0.0885, 0.0150]], 'brass', { in: q }); for (const [y, w] of [[-0.012, 0.0024], [0, 0.0024], [0.012, 0.0024]]) K.rod([0.035, y, 0.012], [0.062, y, 0.013], w * 0.5, 'chrome', { in: q }); K.rod([-0.06, 0, 0.012], [0.030, 0, 0.0125], 0.0032, 'chrome', { in: q }); K.box([0.004, 0.028, 0.002], 'chrome', { in: q, at: [0.033, 0, 0.012] }); return q; }), spill = K.group(); for (let i = 0; i < 9; i++) K.mesh(new T.CircleGeometry(1, 40), 'gloss', { in: spill, m: { color: p.cg === 'wine' ? '#6A0E22' : '#D98A2E', roughness: 0.05, transparent: true, opacity: 0.94 }, cast: false }); spill.visible = false; const start = K.swarm(3, new T.RingGeometry(r * 0.96, r * 1.1, 40), 'glow', { m: { color: '#FFD36B', side: T.DoubleSide }, cast: false });
      for (const y of [-0.44, 0.48]) K.lamp('#FFC98A', p.cg === 'candle' ? 0.6 : 0.35, { at: [0.0, y, TH + 0.55], range: 3 }); const m1 = A.bigMeter(K, 'CLOTH TOUCHES FOR', 2.0, { at: [0.40 + MX, 0.84, TH + 0.04] }), m2 = A.bigMeter(K, 'GLASS HAS MOVED', 2.0, { at: [0.64 + MX, 0.84, TH + 0.04] }); K.box([0.56, 0.16, 0.02], 'wood', { at: [0.52 + MX, 0.84, TH + 0.03], m: { color: '#7A5236' } }); K.cyl(0.02, TH + 0.02, 'castIron', { at: [0.52 + MX, 0.84, 0] });
      const LEN = 1.02; return s => { const q = s.p, c = s.C, xc = c.xc, W = s.wait > 0 ? 0 : 1, lead = EX + (LEN - 0.80), rode = c.out === 'leave' || c.on === 'ride', oi = -0.40 + q.ce + c.x - EX, sag = rode ? Math.min(0.15, -c.y) : 0, sagAt = o => sag > 0 ? sag * Math.exp(-Math.pow((o - oi) / 0.17, 2)) * Math.min(1, o / 0.10) : 0, down = rode && oi > 0 ? -sagAt(oi) - 0.10 * oi * oi : c.y;
        /* the cloth: its hem starts at the left edge. What lies on the table is flat with travelling ripples; what has left it streams out behind the bar */
        for (let i = 0; i <= m; i++) { const u = i / m, x = -0.40 + u * LEN + xc; for (let j = 0; j <= n; j++) { const y = (j / n - 0.5) * 1.22, off = x - EX, wv = Math.sin(u * 26 - xc * 34 + 2 * Math.sin(y * 5)) , amp = W * Math.min(1, xc * 8) * 0.0035 * (1 + 0.6 * Math.sin(y * 9 + u * 7)); let z = TH + 0.0060 + amp * Math.max(0, wv) * (off > 0 ? 0 : 1); if (off > 0) z = TH + 0.0060 - sagAt(off) - 0.10 * Math.pow(Math.max(0, off - 0.012), 2) * (s.wait > 0 ? 1.8 : 1) + 0.026 * Math.min(1, off * 4) * Math.sin(off * 15 - xc * 20 + y * 5) * Math.min(1, xc * 5); P.setXYZ(i * (n + 1) + j, x, y + 0.012 * Math.sin(u * 9 + y * 3) * Math.min(1, xc * 4), z); } } P.needsUpdate = true; geo.computeVertexNormals();
        const bx = lead + xc + 0.012, bz = P.getZ(m * (n + 1)); at3(bar, bx, -0.62, bz); at3(cord, bx, 0, bz); const G0 = glassOf(q), gx = -0.40 + q.ce; ware.forEach((w, k) => { const tl = rode && oi > 0 ? Math.min(1.35, oi * (2.6 + k * 0.7)) : 0; at3(w, gx + c.x + (tl ? G0.r : -G0.r), w.y0, TH + 0.0065 + down); w.rotation.set(0, tl || -c.tilt, 0); if (w.t.liquid0) w.t.liquid0.visible = !(c.down || c.tilt > 1.2 || tl > 1); w.t.position.x = tl ? -G0.r : G0.r; start.at(k, gx, w.y0, TH + 0.0075); }); start.done(3);
        const lost = c.on === 'air' || c.down || c.tilt > 1, f = lost ? 0 : c.F, X = gx + c.x; fr.set([X, -0.36 - 0.05, TH + 0.012], [X + clamp(f * 0.16, -0.3, 0.3), -0.36 - 0.05, TH + 0.012]); vv.set([X + 0.04, -0.40, TH + 0.075], [X + 0.04 + (lost ? 0 : c.v * 0.30), -0.40, TH + 0.075]); plates.forEach((pl, k) => at3(pl, gx - 0.02 + Math.min(c.x, c.on === 'air' ? c.x : 9), [-0.18, 0.18][k], TH + 0.0065 + down)); spill.visible = q.cfull && c.down && c.on !== 'air'; if (spill.visible) { const k = soft((c.t - c.tDown) / 0.10 + 0.2 + (s.over ? (s.ta - (s.overAt || s.ta)) / 0.9 : 0)); ware.forEach((w, i) => { const px = Math.max(-0.26, X - G0.r - (q.cg === 'wine' ? 0.20 : 0.095) - 0.045); [0, 1, 2].forEach(j => { const m = spill.children[i * 3 + j], sz = [[0.105, 0.062], [0.065, 0.050], [0.050, 0.040]][j]; at3(m, px + [0, -0.055, 0.045][j] * k, w.y0 + [0, 0.032, -0.036][j] * k, TH + 0.0070 + j * 0.0002); m.scale.set(sz[0] * k, sz[1] * k, 1); }); }); } m1.show(f2(c.tOut != null ? c.tOut : c.t), 's', '#FF8A7A', c.on === 'cloth' || c.on === 'ride' ? 'still touching' : 'cloth is out'); m2.show(c.x < 0.01 ? f1(c.x * 1000) : f1(c.x * 100), c.x < 0.01 ? 'mm' : 'cm', GOLD, 'from the ring'); };
    }, { radius: 1.1, focus: [0, 0, 0.7], env: 0.38, key: 2.0, keyColour: '#FFD6A2', light: [-0.6, -0.55, 0.9], frame: [[-0.40, -0.52, 0.72], [0.60, 0.50, 0.99]], frameN: [[-0.36, -0.50, 0.70], [0.46, 0.50, 1.02]], refit: true, view: { theta: HOME.cloth[0], phi: HOME.cloth[1] } });
    if (sc) { const go = C.on === 'ride' || C.out === 'leave' ? clamp(x0 + C.x - (phone(g) ? 0.05 : 0.12), 0, phone(g) ? 0.60 : 0.36) : 0; const near = S.wait > 0 ? 0 : S.over ? 1 - soft((S.ta - (S.overAt == null ? S.ta : S.overAt) - 0.6) / 1.2) : soft(C.t / 0.03); /* on a phone the picture is wide enough for the ring that pulls, and closes in as the cloth goes */ sc.o.frame = phone(g) ? [[-0.36 + go, -0.50, 0.70], [lerp(0.70, 0.46, near) + go, 0.50, 1.02]] : [[-0.40 + go, -0.52, 0.72], [0.60 + go, 0.50, 0.99]]; if (phone(g)) sc.o.frameN = sc.o.frame; }
    G3.draw(g, S, sc, { bg: '#1A110C' }); const nar = phone(g), X = x0 + C.x, LB = []; if (Math.abs(C.F) > 1e-6 && C.on !== 'air') LB.push({ at: [X + clamp(C.F * 0.16, -0.3, 0.3), -0.415, TH + 0.012], text: 'push of the ' + (C.F > 0 ? 'cloth' : 'table') + (nar ? '' : ' on the glass'), colour: '#FF8A7A', side: nar ? 'b' : C.F > 0 ? 'r' : 'l' }); if (!nar) LB.push({ at: [x0, -0.36 - 0.03, TH], text: 'where it began', colour: GOLD, side: 'b' }); G3.labels(g, S, LB);
    const bx = EX + 0.22 + (S.wait > 0 || S.over ? 0 : C.xc) + 0.02 + p.cv * 0.03; if (S.wait > 0 || S.over || C.t < 0.01) G3.handle(g, S, [bx, 0, TH], 'cv', { r: 15 }); if (S.wait > 0 || S.over) G3.handle(g, S, [x0, 0, TH + 0.05], 'ce');
    const cm = v => f1(v * 100).replace(/\.0$/, ''), nm = (p.cg === 'candle' ? 'candlestick' : p.cg === 'wine' ? 'wine glass' : 'tumbler'), o = C.out; const head = S.wait > 0 ? 'Ready: the ' + p.cm + ' cloth will be pulled at ' + num(p.cv) + ' m/s' : o === 'stand' ? C.x < 0.001 ? 'It moved less than a millimetre: the cloth touched it for just ' + f2(C.tOut) + ' s' : (C.x > 0.2 ? 'It slid ' : 'Only ') + cm(C.x) + ' cm: the cloth touched it for just ' + f2(C.tOut) + ' s' : o === 'fall' ? 'Over it goes: the foot was dragged away and the top kept its place' : o === 'leave' ? 'Too slow: the ' + nm + ' caught up with the cloth and rode off with it' : o === 'off' ? 'The cloth came out, but the ' + nm + ' slid over the edge' : C.on === 'cloth' ? 'The cloth pushes the ' + nm + ' along: it has reached ' + f2(C.v) + ' m/s' : C.on === 'ride' ? 'The ' + nm + ' now moves as fast as the cloth' : C.on === 'table' ? 'The cloth is gone. The bare table slows the ' + nm : 'Over the edge';
    K0.header(g, head, f0(C.t * 1000) + ' thousandths of a second · 50 times slower than life · red: the force on the glass · green: its velocity');
  }

  /* ---------------- 4 · the van that brakes ---------------- metres, true size; the camera goes along */
  function drawVan(S, g) {
    const p = S.p, G3 = window.GL3, K0 = kit(), A = A3(), V = S.V, end = p.sv * RIDE.first + p.sv * p.sv / (2 * p.sa), len = Math.ceil(end / 15) * 15 + 6, nar = phone(g);
    const sc = G3.scene(S, ['van', len, nar].join(), K => {
      A.testHall(K, { x0: -16, x1: len, w: 9 }); K.box([len + 30, 0.10, 0.004], 'matt', { at: [len / 2 - 2, -1.55, 0.004], bevel: 0, cast: false, m: { color: '#E8E4D8' } }); for (let x = 0; x <= len; x += 2) { K.box([0.05, 0.5, 0.005], 'matt', { at: [x, -1.8, 0.004], bevel: 0, cast: false, m: { color: '#2A3036' } }); A.words(K, 0.9, 0.34, x + ' m', { at: [x, -3.35, 0.006], ink: '#2A3036', px: 128 }); }
      const v = A.shuttle(K, { name: 'TEST', trim: '#2F6FB5', seats: [-1.62, -2.50] }); K.extrude([[-0.02, -0.78], [0.42, -0.70], [0.56, -0.45], [0.60, 0], [0.56, 0.45], [0.42, 0.70], [-0.02, 0.78]], 0.55, 'gloss', { in: v, at: [0, 0, 0.36], bevel: 0.05, m: { color: '#E9ECEF', roughness: 0.28, clearcoat: 0.9 } }); for (const s2 of [-1, 1]) K.sphere(0.09, 'glow', { in: v, at: [0.52, s2 * 0.52, 0.66], cast: false, m: { color: '#FFF4D8' } });
      K.box([0.24, 1.14, 0.46], 'foam', { in: v, at: [-0.75, 0.10, 1.20], bevel: 0.07, m: { color: '#E8772E' } }); const strap = K.group({ in: v }); K.tube([[-1.53, -0.50, 1.50], [-1.26, -0.38, 1.24], [-1.10, -0.28, 1.12], [-1.08, -0.16, 1.00]], 0.026, 'rubber', { in: strap, m: { color: '#C2332B' } }); K.tube([[-1.38, -0.56, 0.86], [-1.12, -0.44, 0.96], [-1.10, -0.18, 0.97], [-1.36, -0.05, 0.86]], 0.026, 'rubber', { in: strap, m: { color: '#C2332B' } }); if (v.belt) v.belt.visible = false;
      K.box([2.5, 0.26, 0.03], 'aluminium', { in: v, at: [-1.66, -0.64, 1.03], bevel: 0.01 }); K.box([2.5, 0.015, 0.05], 'aluminium', { in: v, at: [-1.62, -0.77, 1.05], bevel: 0 }); const ball = A.ball(K, 'tennis', { r: 0.12 }), gh = A.ghosts(K, 30, A.bake(K, v.dummy, { min: 0.03 }), '#FFE27A', { alpha: 0.5 }), tv = K.swarm(40, new K.T.BoxGeometry(0.07, 0.34, 0.02), 'glow', { cast: false, receive: false, m: { color: '#5FA8E8' } }), td = K.swarm(40, new K.T.BoxGeometry(0.07, 0.34, 0.02), 'glow', { cast: false, receive: false, m: { color: '#FFC72E' } });
      const vv = K.arrow(GO, 0.055), dv = K.arrow(GO, 0.045), fr = K.arrow(RED, 0.05), MS = nar ? 7.2 : 9.5, m1 = A.bigMeter(K, 'VAN', MS), m2 = A.bigMeter(K, 'DUMMY', MS), m3 = A.bigMeter(K, 'BALL', MS);
      return s => { const R = s.V, q = s.p; at3(v, R.x, 0, 0); v.roll(R.x); v.dummy.position.x = -1.60 + R.d.x; strap.visible = q.belt; strap.position.x = R.d.x - 0.28; at3(ball, R.x - 2.76 + R.b.x, -0.64, 1.165); if (ball.spin) ball.spin.rotation.y = R.b.x / 0.12; let n = 0, k = 0; s.gh.forEach(h => { if (k < 40) { tv.at(k, h[0], -1.95, 0.02); td.at(k++, h[0] + h[1], -2.45, 0.02); } if (n < 30 && h[0] + h[1] < R.x + R.d.x - 0.35 && h[0] + h[1] < R.x - 2.2) gh.put(n++, h[0] + h[1] - 1.60, -0.30, 0.90, 0, 1); }); gh.done(n); tv.done(k); td.done(k);
        vv.set([R.x - 0.4, 0, 2.28], [R.x - 0.4 + R.v * 0.13, 0, 2.28]); const dx = R.x - 1.60 + R.d.x; dv.set([dx + 0.16, -0.92, 1.72], [dx + 0.16 + R.d.v * 0.13, -0.92, 1.72]); const f = R.d.a < -0.05 ? Math.min(1.4, 0.35 + -Math.max(R.d.a, -9) * 0.09) : 0; fr.set([dx - 0.05, -0.92, 1.30], [dx - 0.05 - f, -0.92, 1.30]);
        v.dummy.up.rotation.y = -0.16 + (R.d.th != null ? (R.d.by === 'belt' ? 0.14 : 0.32) * (1 - Math.exp(-(R.t - R.d.th) / 0.06)) : 0); [[m1, nar ? -2.65 : -3.5, R.v, CB], [m2, nar ? -1.62 : -2.2, R.d.v, '#FFD45A'], [m3, nar ? -0.59 : -0.9, R.b.v, '#D6F25A']].forEach(([m, x, val, c]) => { at3(m, R.x + x, -3.9, 0); m.show(f1(val), 'm/s', c, 'seen from the road'); }); };
    }, { radius: 7, focus: [0, 0, 1], env: 0.6, key: 1.9, light: [-0.3, -0.8, 1], refit: true, frame: [[-5.0, -3.1, 0], [2.6, 0, 2.5]], view: { theta: HOME.van[0], phi: HOME.van[1] } });
    if (sc) { sc.o.frame = [[V.x - (nar ? 3.9 : 4.9), -2.9, 0], [V.x + (nar ? 1.0 : 1.9), 0, 2.45]]; if (sc.sun) { const L2 = sc.sun.position, T2 = sc.sun.target.position, dx = V.x - T2.x; L2.x += dx; T2.x += dx; } }
    G3.draw(g, S, sc, { bg: BG }); const LB = [], D = V.d, dx = V.x - 1.60 + D.x, by = { seat: 'friction of the seat on the dummy', belt: 'pull of the belt on the dummy', dash: 'push of the padded dash on the dummy' }[D.by]; if (D.a < -0.05 && by) LB.push({ at: [dx - 0.05 - Math.min(1.4, 0.35 + Math.min(9, -D.a) * 0.09), -0.92, 1.30], text: nar ? { seat: 'seat’s friction', belt: 'pull of the belt', dash: 'push of the dash' }[D.by] : by, colour: '#FF8A7A', side: 'l' });
    if (!nar) { if (D.v > 0.05) LB.push({ at: [dx + 0.16 + D.v * 0.13, -0.92, 1.72], text: 'the dummy: ' + f1(D.v) + ' m/s', colour: '#FFD45A', side: 'r' }); if (D.by !== 'dash' && !(V.b.at != null && V.b.v > 0.05)) LB.push({ at: [V.x - 0.75, -0.50, 1.40], text: 'padded dash', colour: '#FFB27A', side: 't', r: 14 }); if ((V.b.v > 0.05 || V.b.at != null) && V.t > RIDE.first) LB.push({ at: [V.x - 2.76 + V.b.x, -0.64, 1.28], text: V.b.at != null ? 'the front stopped the ball' : 'a ball on a shelf: ' + f1(V.b.v) + ' m/s', colour: '#D6F25A', side: V.b.at != null ? 'r' : 'l' }); if (V.v > 0.05) LB.push({ at: [V.x - 0.4 + V.v * 0.13, 0, 2.28], text: 'the van: ' + f1(V.v) + ' m/s', colour: CB, side: 'r' }); if (S.over && S.gh.length > 4) { const e = f1(Math.max(0.1, rideTime(p) / 22)), clear = S.gh.filter(q => q[0] > V.x - 0.05), h = clear.length ? clear[Math.floor(clear.length / 2)] : S.gh[S.gh.length - 1], h2 = S.gh.find(q => q[0] + q[1] > V.x - 0.05 && q !== h) || S.gh[S.gh.length - 1]; LB.push({ at: [h[0], -1.95, 0.02], text: 'the van every ' + e + ' s', colour: CB, side: 't' }, { at: [h2[0] + h2[1], -2.45, 0.02], text: 'the dummy every ' + e + ' s', colour: '#FFD45A', side: 'b' }); } }
    const rings = V.t < 0.02 || S.over, rs = [V.x - 0.4 + Math.max(0.3, (S.over ? 0 : p.sv) * 0.13), 0, 2.28], rb = [V.x - 1.96, -0.62, 1.34]; if (rings) LB.push({ at: rs, text: nar ? 'speed' : 'the van’s speed', colour: GOLD, side: S.over ? 'l' : 'b', r: 15 }, { at: rb, text: p.belt ? 'belt: tap to take it off' : 'belt: tap to put it on', colour: GOLD, side: nar ? 'b' : 'l', r: 15 }); G3.labels(g, S, LB); if (rings) { G3.handle(g, S, rs, 'sv'); G3.handle(g, S, rb, 'belt', { r: 13 }); }
    const says = ANSWER(p, 'van'), slid = f0(D.x * 100) + ' cm', head = V.t < RIDE.first ? 'Van, dummy and ball: all at ' + num(p.sv) + ' m/s' : S.over ? (says === 'less' && !(D.at > 0.5 * p.sv) ? 'The seat slowed the dummy, but not as fast as the brakes slowed the van' : D.by === 'dash' || D.hit != null && !p.belt ? 'Nothing pushed the dummy forward. It kept going until the padded dash stopped it' : says === 'with' && p.belt ? (p.sa <= RIDE.mu * G ? 'The seat alone held the dummy: the belt was not needed. ' : 'The belt slowed the dummy with the van. ') + (V.b.at != null ? 'The ball kept its speed until the front stopped it' : 'The ball had no belt: it rolled on') : 'A gentle stop: the friction of the seat was enough to slow the dummy') : D.by === 'dash' ? 'The dash has caught the dummy: now it slows down with the van' : D.by === 'belt' ? 'The belt pulls back: dummy and van slow down together' : V.d.v > V.v + 0.05 ? 'The van slows. The dummy slows less, and slides ' + slid + ' forward' : V.v > 0 ? 'The brakes are gentle: the seat’s friction holds the dummy' : 'The van has stopped';
    const k = rideRate(p); K0.header(g, head, 'a crash-test dummy, no people · green: velocity, seen from the road · red: the force on the dummy · ' + (k < 0.95 ? num(1 / k) + ' times slower than life' : 'real speed'));
  }

  /* ---------------- 5 · cargo in orbit ---------------- metres */
  const LY = 2.5, FA = 1 / 90;
  function drawPods(S, g) {
    const p = S.p, G3 = window.GL3, K0 = kit(), A = A3(), O = S.O;
    const sc = G3.scene(S, ['pods', p.ma, p.mb].join(), K => {
      const T = K.T; K.space({ r: 1500 }); const e = A.earth(K, 230, { at: [30, 150, -262] }); e.rotation.set(1.25, 0.35, 2.1);
      const pd = [[p.ma, LY, '#E8622C'], [p.mb, -LY, '#3E8FD8']].map(([m, y, c]) => A.pod(K, m / 100, { at: [0, y, 0], colour: c })), gh = pd.map((q, i) => A.ghosts(K, 40, A.bake(K, q, { min: 0.1 }), i ? '#A9D4FF' : '#FFC9A6', { alpha: 0.34 }));
      const dk = K.group({ at: [20, 0, 0] }); for (const y of [-LY, LY]) { K.lathe([[0.42, 0], [0.62, 0], [0.70, 0.4], [1.0, 0.6], [1.0, 1.0], [0.42, 1.0]], 'plastic', { in: dk, at: [0.02, y, 0], dir: [1, 0, 0], m: { color: '#E9ECEF', side: T.DoubleSide } }); K.lathe([[0.95, 0.58], [1.02, 0.60], [1.02, 0.66], [0.95, 0.66]], 'glow', { in: dk, at: [0.02, y, 0], dir: [1, 0, 0], m: { color: '#7CF0B0' } }); } K.cyl(1.05, 11, 'plastic', { in: dk, at: [2.1, -5.5, 0], dir: [0, 1, 0], m: { color: '#DDE1E5', roughness: 0.4 } }); for (let i = -5; i <= 5; i++) K.lathe([[1.05, -0.05], [1.09, -0.04], [1.09, 0.04], [1.05, 0.05]], 'aluminium', { in: dk, at: [2.1, i, 0], dir: [0, 1, 0] }); for (const s of [-1, 1]) for (const k of [0, 1]) { K.box([0.05, 2.0, 8.5], 'gloss', { in: dk, at: [2.4, s * (7.6 + k * 2.2), 0], bevel: 0, m: { color: '#1A2C60', roughness: 0.2, metalness: 0.4 } }); K.rod([2.1, s * 5.4, 0], [2.4, s * 11, 0], 0.08, 'aluminium', { in: dk }); } A.weld(K, dk);
      for (const y of [-LY, LY]) for (let x = 0; x <= 20; x += 5) { K.box([0.05, 1.8, 0.05], 'glow', { at: [x, y, -1.15], bevel: 0, cast: false, m: { color: '#9FC4E4' } }); if (y < 0) A.words(K, 1.7, 0.7, x + ' m', { at: [x, y - 1.7, -1.15], ink: '#CFE4F6', glow: true, px: 128 }); } for (const y of [-LY - 0.9, -LY + 0.9, LY - 0.9, LY + 0.9]) K.box([20, 0.03, 0.03], 'glow', { at: [10, y, -1.15], bevel: 0, cast: false, m: { color: '#4F6E8C' } });
      const ff = [0, 1].map(() => K.arrow(RED, 0.10)), aa = [0, 1].map(() => K.arrow(AC, 0.08)), sh = [0, 1].map(() => Array.from({ length: 8 }, () => K.arrow(RED, 0.045)));
      return s => { const o = s.O, q = s.p; [[o.a, q.fa, q.ma, LY], [o.b, q.fb, q.mb, -LY]].forEach(([b, F, m, y], i) => { pd[i].position.x = b.x; const on = b.t1 == null && F > 0; const go = s.O.t > 0.02; pd[i].fire(on && go ? F : 0, s.ta); let n = 0; s.gh.forEach(h => { if (h[i] != null && n < 40 && h[i] < b.x - 0.6) gh[i].put(n++, h[i], y, 0, 0, 0.99); }); gh[i].done(n); const X = b.x - 3.5; ff[i].set([X - F * FA, y, 0.95], [X, y, 0.95]); if (!on) ff[i].visible = s.O.t < 0.02 && F > 0; aa[i].set([b.x + 0.2, y, 0.95], [b.x + 0.2 + (on && go ? F / m : 0) * 1.6, y, 0.95]); sh[i].forEach((a, k) => { const on2 = on && go && k < Math.ceil(m / 100 - 1e-6); a.visible = on2; if (on2) { const bx = b.x - 0.86 - (k % 4) * 0.66, by = y + (k >= 4 ? 0.36 : -0.36), l = Math.min(1.5, F / m * 0.5); a.set([bx - l / 2, by, 0.62], [bx + l / 2, by, 0.62]); } }); }); };
    }, { radius: 15, focus: [9, 0, 0], env: 0.24, key: 3.4, rim: 0.5, light: [-0.35, -1, 0.75], refit: true, frame: [[-5.5, -4.2, -1.2], [21.5, 3.6, 1.4]], view: { theta: HOME.pods[0], phi: HOME.pods[1] } });
    if (sc) sc.o.frame = [[Math.min(S.O.a.x, S.O.b.x, 13) - 4.7 - Math.max(p.fa, p.fb) * FA, -4.0, -1.2], [21.5, 3.4, 1.4]]; G3.draw(g, S, sc, { bg: '#02040A' }); const nar = phone(g), LB = []; [[O.a, p.fa, p.ma, LY, 'A', CA], [O.b, p.fb, p.mb, -LY, 'B', CB]].forEach(([b, F, m, y, n, c]) => { LB.push({ at: [b.x - 0.1, y, y > 0 ? 0.4 : -0.4], text: n + ': ' + num(m) + ' kg', colour: c, side: y > 0 ? 't' : 'b', r: 10 }); if (!nar) LB.push({ at: [b.x - 3.5 - F * FA * 0.6, y, 0.95], text: n + ': ' + (F > 0 ? 'push ' + num(F) + ' N' : 'no push'), colour: c, side: y > 0 ? 't' : 'b' }); }); if (!nar && O.t < 1.5) LB.push({ at: [12, -LY, -1.15], text: 'a scale would read 0: pod and scale fall together', sub: 'gravity is still here, and so is the mass', side: 'b', colour: '#CFE0EE' }); G3.labels(g, S, LB); if (O.t < 0.05 || S.over) { const X = b => b.x - 3.5; G3.handle(g, S, [X(O.a) - Math.max(0.3, p.fa * FA), LY, 0.95], 'fa'); G3.handle(g, S, [X(O.b) - Math.max(0.3, p.fb * FA), -LY, 0.95], 'fb'); }
    const e = podsEnd(p), w = ANSWER(p, 'pods'), per = F => (F >= 0.095 ? num2(F) : f2(F)); const head = O.t < 0.05 ? 'Two cargo pods in orbit, 20 m from the dock' : S.over ? (w === 'none' ? 'No push, no change: both pods stay where they are' : w === 'tie' ? 'Together, after ' + f1(e.a.t) + ' s: ' + (Math.abs(p.fa / p.ma - p.fb / p.mb) < 1e-9 ? 'each kilogram got ' + per(p.fa / p.ma) + ' N in both pods' : 'almost the same share for each kilogram') : 'Pod ' + w + ' docks first: ' + per(w === 'A' ? e.a.a : e.b.a) + ' N for each kilogram, against ' + per(w === 'A' ? e.b.a : e.a.a) + ' N') : 'After ' + f1(O.t) + ' s: A ' + (O.a.t1 != null ? 'has docked' : 'at ' + f1(O.a.v) + ' m/s') + ', B ' + (O.b.t1 != null ? 'has docked' : 'at ' + f1(O.b.v) + ' m/s');
    K0.header(g, head, 'large red: the whole push · small red: each 100 kg’s share · ghosts every second · ' + (podRate(p) < 0.95 ? (Math.abs(podRate(p) - 0.5) < 0.12 ? 'about half speed' : num(1 / podRate(p)) + ' times slower than life') : podRate(p) < 1.05 ? 'real speed' : num(podRate(p)) + ' times faster than life'));
  }

  /* ---------------- 5 · the graph made of sleds ---------------- metres */
  const LN = 1.62, laneY = i => (i - 3) * LN;
  const leadOf = (p, i) => { const o = laneOf(p, i); return p.vary === 'mass' ? Math.max(0, o.m - 150 - 200) : p.src === 'aboard' ? 0 : 0; };
  function noseLine(A, K, c) { const r = A.ribbon(K, 5, new K.T.MeshBasicMaterial({ color: c, side: K.T.DoubleSide, toneMapped: false }), { cast: false, flat: true, order: 5 }); return { set: (xs, z, w) => r.set(xs ? 5 : 0, i => { const a = xs[Math.max(0, i - 1)], b = xs[Math.min(4, i + 1)], dy = (Math.min(4, i + 1) - Math.max(0, i - 1)) * LN, l = Math.hypot(b - a, dy); return [xs[i], laneY(i + 1), z, dy / l * w, -(b - a) / l * w, 0]; }) }; }
  const XM = p => { let m = 6; sledsEnd(p).forEach(o => { m = Math.max(m, o.plan, o.fair); }); return Math.ceil(m / 2) * 2 + 1; };
  function drawSleds(S, g) {
    const p = S.p, G3 = window.GL3, K0 = kit(), A = A3(), D = S.D, xm = Math.min(18, XM(p)), E = sledsEnd(p), mass = p.vary === 'mass';
    const sc = G3.scene(S, 'sleds' + xm, K => {
      A.hall(K, { x0: -5.5, x1: xm + 4, w: 13, span: 8.6 }); for (let i = 0; i <= 5; i++) K.box([xm + 3, 0.035, 0.006], 'glow', { at: [xm / 2, (i - 2.5) * LN, 0.003], bevel: 0, cast: false, m: { color: '#5D88A8' } });
      const sl = five.map(i => A.sled(K, { at: [0, laneY(i), 0], no: i })), gh = A.ghosts(K, 25, new K.T.SphereGeometry(0.07, 16, 10), '#9FC9E8', { alpha: 0.95 }), fair = K.swarm(5, new K.T.RingGeometry(0.10, 0.17, 32), 'glow', { m: { color: '#7CF0B0', side: K.T.DoubleSide, transparent: true, opacity: 0.95 }, cast: false }), ln = noseLine(A, K, '#FFD98A'), lf = noseLine(A, K, '#4FBF8A'), dots = K.swarm(5, 0.09, 'glow', { m: { color: '#FFF1C8' }, cast: false }); for (const x of [2, xm * 0.75]) K.lamp('#FFF2DC', 60, { at: [x, -2, 5.4], range: 22 }); const wind = K.arrow('#BFE6FF', 0.08), ck = A.bigMeter(K, 'CLOCK', 19, { at: [xm * 0.55, 5.2, 0] });
      return s => { const q = s.p, d = s.D, T = s.ta; d.lanes.forEach((o, k) => { sl[k].position.x = o.x; const ms = q.vary === 'mass', ab = ms ? 4 : q.src === 'aboard' ? 5 : o.n; sl[k].set(d.stop && s.over ? 0 : o.n, ab, ms ? o.m - 350 : 0, T); }); let n = 0; s.runs.forEach(r => { if (r !== s.runs[s.runs.length - 1] || !s.over && s.D.t < 0.01) r.forEach((x, k) => { if (n < 25) gh.put(n++, x, laneY(k + 1) + 0.62, 0.02); }); }); gh.done(n); const go = s.over, L = go ? sledsEnd(q) : null, xs = go ? L.map(o => o.mid) : null; ln.set(xs, 0.42, 0.045); dots.done(0); if (go) { xs.forEach((x, k) => dots.at(k, x, laneY(k + 1), 0.43)); dots.done(5); } const sf = go && !sledsFair(q); lf.set(sf ? L.map(o => o.fair) : null, 0.50, 0.045); if (sf) L.forEach((o, k) => fair.at(k, o.fair, laneY(k + 1), 0.51)); fair.done(sf ? 5 : 0);
        const gu = q.door && d.lanes[q.door - 1].gust && d.t > SLED.g0 && d.t < SLED.g1; if (gu) { const o = d.lanes[q.door - 1]; wind.set([o.x + 1.9, laneY(q.door), 0.4], [o.x + 0.5, laneY(q.door), 0.4]); } else wind.visible = false; ck.show(f1(d.t), 's', '#7CF0B0', 'run ' + d.run + ' of ' + q.rep); };
    }, { radius: 11, focus: [xm / 2, 0, 0], env: 0.46, key: 1.7, light: [-0.3, -0.6, 1], refit: true, frame: [[-3.2, -4.7, 0], [xm + 0.6, 5.2, 1.4]], view: { theta: HOME.sleds[0], phi: HOME.sleds[1] } });
    if (sc) sc.o.frame = [[phone(g) ? -5.4 : -3.2, -4.7, 0], [xm + 0.6, 5.2, 1.4]]; G3.draw(g, S, sc, { bg: BG }); const nar = phone(g), LB = [];
    five.forEach(i => { const o = D.lanes[i - 1], L = E[i - 1]; if (S.over) LB.push({ at: [L.mid, laneY(i), 0.45], text: f1(L.mid) + ' m', colour: GOLD, side: 'r' }); if (!nar) LB.push({ at: [Math.max(o.x - 2.75, -2.75), laneY(i), 0.25], text: (mass ? '' : big(o.F) + ' N, ') + big(o.m) + ' kg', side: 'l', colour: '#CFE0EE', col: false }); }); if (S.over && !sledsFair(p) && !nar) LB.push({ at: [E[0].fair, laneY(1), 0.5], text: 'green: a fair test, 400 kg in every lane', colour: '#7CF0B0', side: 'l' }); const gu = p.door && D.lanes[p.door - 1].gust && D.t > SLED.g0 && D.t < SLED.g1; if (gu) LB.push({ at: [D.lanes[p.door - 1].x + 1.6, laneY(p.door), 0.4], text: 'a door has blown open', colour: '#BFE6FF', side: 't' }); G3.labels(g, S, LB); if (nar && g.labels !== false) { const x = g.ctx; x.save(); x.font = '600 9.5px "IBM Plex Sans",sans-serif'; x.textAlign = 'right'; x.textBaseline = 'middle'; five.forEach(i => { const o = D.lanes[i - 1], q = S.cam.project([-2.95, laneY(i), 0.2]), t = mass ? big(o.m) + ' kg' : big(o.F) + ' N, ' + big(o.m) + ' kg'; x.lineWidth = 3; x.strokeStyle = 'rgba(8,12,20,.85)'; x.strokeText(t, Math.max(66, q.x), q.y); x.fillStyle = '#E3EDF8'; x.fillText(t, Math.max(66, q.x), q.y); }); x.restore(); } if (D.t < 0.05 || S.over) five.forEach(i => G3.handle(g, S, [(S.over ? D.lanes[i - 1].x : 0) - 2.15, laneY(i), 0.55], (mass ? 'm' : 'n') + i, { r: nar ? 7 : 12 }));
    const four = p.door ? E.map((o, k) => [k + 1, o.mid]).filter(q => q[0] !== p.door) : null, blown = blownBack(p), k4 = four && four.reduce((a, q) => a + q[1] * q[0], 0) / four.reduce((a, q) => a + q[0] * q[0], 0), four1 = blown && !mass && four.every(q => Math.abs(q[1] - k4 * q[0]) < 0.08 * k4 + 0.02); const sh = blown ? 'blown' : shapeOf(E.map(o => o.mid)), say = { blown: four1 ? 'Four noses make a line. Lane ' + p.door + ' is out of place: why?' : 'Lane ' + p.door + ' was blown back' + (p.rep === 2 ? '. Two runs disagree, and you cannot tell which is right' : '. One run cannot be trusted: run it again'), line: 'The five noses make a straight, climbing line', bend: mass ? 'The noses bend away: twice the mass, half the distance' : 'The line of noses bends: it climbs less and less', level: 'The noses are almost level: hardly any difference from lane to lane', fall: mass ? 'More mass, less distance: twice the mass, half the way' : 'The line of noses falls away', steep: 'The line of noses climbs more and more', mixed: p.door && p.src === 'aboard' && !mass ? 'Four noses make a line. Lane ' + p.door + ' is out of place: why?' : 'The noses make no simple shape' }[sh]; const head = D.t < 0.05 && !S.runs.length ? (mass ? 'Five sleds, one push of 400 N, five different masses' : p.src === 'rack' ? 'Each lane has one motor more, taken from the rack' : 'Every sled carries five motors; only some are switched on') : S.over ? say : 'Run ' + D.run + ': ' + f1(D.t) + ' s of ' + num(p.stop) + ' s';
    K0.header(g, head, (mass ? 'changed: the mass · kept the same: the push' : 'changed: the push' + (!S.over ? '' : sledsFair(p) ? ' · kept the same: the mass' : ' · and the mass too: is that fair?')) + ' · all freeze when the clock stops · ' + (D.run > 1 ? '1.4 times real speed' : 'half speed'));
  }

  /* ---------------- 6 · race your own prediction ---------------- metres, on a salt flat */
  function drawGap(S, g) {
    const p = S.p, G3 = window.GL3, K0 = kit(), A = A3(), Q = S.Q, rows = gapTable(p), xm = Math.max(6, Math.ceil(rows[4].want) + 1), li = Math.round(p.gf / 100), yl = () => 0, YG = -1.75;
    const sc = G3.scene(S, ['gap', xm, p.gw].join(), K => {
      const T = K.T; K.sky({ elevation: 5, azimuth: 60, clouds: 0.25, haze: 0.7, r: 340 }); const salt = A.pic(K, 'salt', 1024, 1024, (x, w, h, r) => { x.fillStyle = '#EDE8E2'; x.fillRect(0, 0, w, h); const P = []; for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) P.push([(i + 0.5 + 0.7 * (r() - 0.5)) / 7, (j + 0.5 + 0.7 * (r() - 0.5)) / 7]); const im = x.getImageData(0, 0, w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let a = 9, b = 9; for (const q of P) { let dx = Math.abs(i / w - q[0]), dy = Math.abs(j / h - q[1]); if (dx > 0.5) dx = 1 - dx; if (dy > 0.5) dy = 1 - dy; const d = Math.sqrt(dx * dx + dy * dy); if (d < a) { b = a; a = d; } else if (d < b) b = d; } const e = Math.exp(-Math.pow((b - a) * 95, 2)), n = 10 * A.fbm(i * 0.05, j * 0.05, 3, 3), k = (j * w + i) * 4; im.data[k] = 226 + 24 * e + n - 6; im.data[k + 1] = 220 + 28 * e + n - 6; im.data[k + 2] = 216 + 34 * e + n - 4; } x.putImageData(im, 0, 0); }).clone(); salt.repeat.set(34, 34); salt.needsUpdate = true; K.sc.trash.push(salt);
      K.plane(260, 260, 'matt', { at: [60, 40, 0], m: { map: salt, bumpMap: salt, bumpScale: 4, color: '#FFFFFF', roughness: 0.9, emissive: '#8A7468', emissiveIntensity: 0.18 } }); K.mesh(A.sheet(K, 220, 14, (i, j) => { const a = -0.4 + 4 * i / 220, u = j / 14, R = 128 + 34 * u, h = 8 * Math.pow(A.fbm(a * 5 + 3, 1, 2, 5), 1.6) * 2.4 + 2.5 * A.fbm(a * 30, u * 5, 4, 3); return [8 + Math.cos(a) * R, Math.sin(a) * R, h * Math.sin(Math.PI * Math.min(1, u * 1.1) * 0.62) - 0.5]; }), 'matt', { cast: false, receive: false, m: { color: '#6E6684', flatShading: true, side: T.DoubleSide } });
      const nums = []; for (let x = 0; x <= xm; x++) { K.box([x % 2 ? 0.02 : 0.05, 6.6, 0.004], 'matt', { at: [x, 0.45, 0.003], bevel: 0, cast: false, m: { color: '#3A4650' } }); if (x % 2 === 0) nums.push(A.words(K, 0.95, 0.44, x + ' m', { at: [x, -3.25, 0.005], ink: '#26303A', px: 128 })); }
      const re = A.sled(K, { accent: '#E8622C', no: '' }), gl = A.sled(K, { glass: '#1F8BFF' }), W = p.gw === 'hover' ? [] : A.sledWheels(K, re, { hard: p.gw === 'hard', flat: p.gw === 'flat' }); if (W.length) re.children.forEach(c => { if (!W.includes(c)) c.position.z += 0.06; });
      const flag = (c) => { const f = K.group(); K.rod([0, 0, 0], [0, 0, 1.15], 0.018, 'aluminium', { in: f }); K.extrude([[0, 0], [0.55, 0.15], [0, 0.32]], 0.012, 'gloss', { in: f, at: [0, 0, 0.80], rot: [Math.PI / 2, 0, 0], m: { color: c, side: T.DoubleSide } }); return f; }, F = five.map(() => flag('#2FA8E0')), P2 = five.map(() => flag('#E8622C')), fr = K.arrow(RED, 0.05), bk = K.arrow(RED, 0.05), hg = K.arrow('#8FE0FF', 0.05), l1 = K.track(5, '#2FA8E0', { width: 3 }), l2 = K.track(5, '#E8622C', { width: 3 }); void l1; void l2; const m1 = A.bigMeter(K, 'HIDDEN FORCE', 13, { at: [0, 0, 0], rot: [0, 0, -0.3] });
      return s => { const q = s.p, o = s.Q, y = yl(q.gf); nums.forEach(m => { m.visible = !s.narG; }); at3(re, o.real.x, y, 0); at3(m1, Math.max(o.flag, o.glass.x) + 1.5, 2.2, 0); at3(gl, o.glass.x, YG, 0.01); re.set(o.stop ? 0 : li2(q), li2(q), Math.max(0, q.gm - 200), s.ta); gl.set(0, li2(q), 0, s.ta); W.forEach(w => { w.rotation.y = o.real.x / w.r; }); five.forEach((k, i) => { const t = s.tried[k * 100], w = k * 100 === q.gf ? [s.Q.flag, null] : null, v = t || w; F[i].visible = !!v; if (v) at3(F[i], v[0], YG - 0.75, 0); P2[i].visible = !!t; if (t) at3(P2[i], t[1], yl(k * 100) + 0.75, 0); });
        const a = 1 / 220, Y = y - 0.62; fr.set([o.real.x + 0.1, Y, 0.35], [o.real.x + 0.1 + q.gf * a, Y, 0.35]); const known = s.over && (q.gw === 'hover' || q.hid > 0 && gapMatch(q)); bk.set([o.real.x - 2.45, Y, 0.35], [o.real.x - 2.45 - (known ? o.real.back * a : 0), Y, 0.35]); hg.set([o.glass.x - 2.2, YG - 0.66, 0.25], [o.glass.x - 2.2 - q.hid * a, YG - 0.66, 0.25]); m1.show(known ? f0(o.real.back) : '?', known ? 'N' : '', '#FF8A7A', known ? 'backward' : 'find it'); };
    }, { radius: 11, focus: [xm / 2, 0, 0], env: 0.95, key: 3.2, keyColour: '#FFC08A', light: [0.75, -0.55, 0.5], refit: true, frame: [[-3.4, -5.4, 0], [xm, 5, 1.2]], view: { theta: HOME.gap[0], phi: HOME.gap[1] } });
    void li; const yy = yl(p.gf), wide = S.over && Object.keys(S.tried).length >= 3; { /* the camera goes up a little when three runs or more lie side by side */ const b = HOME.gap[1] + (wide ? 0.18 * soft((S.ta - (S.overAt == null ? S.ta : S.overAt)) / 0.9) : 0); if (S.phG == null || S.camGp !== S.cam) { S.camGp = S.cam; S.phG = HOME.gap[1]; } S.cam.phi += b - S.phG; S.phG = b; if (sc) sc.o.view = { theta: HOME.gap[0], phi: b }; } if (sc) sc.o.frame = wide ? [[-1.2, -3.5, 0], [Math.max(xm - 0.3, 6) + 0.8, 1.6, 2.0]] : [[Math.min(Q.real.x, Q.glass.x) - 3.1, -3.4, 0], [lerp(phone(g) ? 1.7 : 2.9, Math.max(Q.flag, Q.glass.x) + 2.0, soft(Q.t / 1.6)), lerp(0.8, 1.4, soft(Q.t / 1.6)), lerp(1.5, 2.0, soft(Q.t / 1.6))]]; S.narG = phone(g); G3.draw(g, S, sc, { bg: '#B9A6A0' }); if (S.narG) { /* on a phone the metre marks are written on the picture, large enough to read */ const x = g.ctx; x.save(); x.font = '700 11.5px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#1B242D'; for (let m = 0; m <= xm; m += 2) { const q = S.cam.project([m, -3.35, 0]); if (q.x > 14 && q.x < g.w - 16) x.fillText(m + ' m', q.x, q.y + 4); } x.restore(); }
    const nar = phone(g), y = yl(p.gf), r = gapRow(p, p.gf), LB = [{ at: [Q.flag, YG - 0.75, 1.0], text: (nar ? '' : 'your flag: ') + f1(Q.flag) + ' m', colour: '#7FD0F5', side: 't' }]; if (S.over) LB.push({ at: [Q.real.x, y + 0.75, 1.0], text: (nar ? '' : 'at 4 s: ') + f1(Q.real.x) + ' m', colour: '#FFB08A', side: 't' }); if (!nar && !wide) { LB.push({ at: [Q.glass.x - 1.6, YG, 0.4], text: p.hid ? 'your sum, with ' + num(p.hid) + ' N held back' : 'your sum, as a glass sled', colour: '#D8F4FF', side: 'b', r: 16 }, { at: [Q.real.x - 1.6, y + 0.4, 0.4], text: 'the real sled, on ' + WHEEL[p.gw].replace('hovering', 'an air cushion'), colour: '#FFB08A', side: 't', r: 16 }); if (S.over && p.gw !== 'hover' && p.hid > 0 && gapMatch(p)) LB.push({ at: [Q.real.x - 2.45 - Q.real.back / 220, y - 0.62, 0.35], text: 'push of the ground on the wheels', colour: '#FF8A7A', side: 'l' }); } if ((Q.t < 0.05 || S.over) && !p.hid) LB.push({ at: [Q.glass.x - 2.4, YG - 0.66, 0.25], text: nar || wide ? 'hidden force' : 'pull here: hidden force', colour: GOLD, side: 'b', r: wide ? (nar ? 38 : 46) : 15 }); if (wide && g.labels !== false) { /* the same gap at every push: a thin line from each orange flag to where its sum said */ const x = g.ctx, T = five.map(k => S.tried[k * 100]).filter(Boolean); x.save(); x.strokeStyle = '#FFE27A'; x.lineWidth = 2; T.forEach(t => { const a = S.cam.project([t[1], 0.75, 0.02]), b = S.cam.project([t[0], 0.75, 0.02]), c = S.cam.project([t[0], YG - 0.75, 0.02]); x.setLineDash([]); x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); for (const e of [a, b]) { x.moveTo(e.x, e.y - 5); x.lineTo(e.x, e.y + 5); } x.stroke(); x.setLineDash([3, 4]); x.beginPath(); x.moveTo(b.x, b.y); x.lineTo(c.x, c.y); x.stroke(); }); x.restore(); const m = T[Math.floor(T.length / 2)]; if (Math.abs(m[0] - m[1]) > 0.05) LB.push({ at: [(m[0] + m[1]) / 2, 0.75, 0.02], text: f1(Math.abs(m[0] - m[1])) + ' m', colour: '#FFE27A', side: 't', r: nar ? 60 : 78 }); }
    { /* the flag is often still out of the picture at the start: say where it is */ const q = S.cam.project([Q.flag, YG - 0.75, 1.0]); if (g.labels !== false && q.x > g.w - 8) { const x = g.ctx, t = (nar ? 'flag: ' : 'your flag: ') + f1(Q.flag) + ' m  →', y0 = S.cam.project([Math.min(3, Q.flag), YG - 0.75, nar ? 1.9 : 0.4]).y; x.save(); x.font = '600 ' + (nar ? 11.5 : 13) + 'px "IBM Plex Sans",sans-serif'; const w = x.measureText(t).width + 18; x.fillStyle = 'rgba(9,13,23,.88)'; x.beginPath(); x.roundRect(g.w - w - 6, y0 - 12, w, 24, 6); x.fill(); x.fillStyle = '#7FD0F5'; x.textBaseline = 'middle'; x.fillText(t, g.w - w + 3, y0); x.restore(); } }
    G3.labels(g, S, LB);
    if (Q.t < 0.05 || S.over) { G3.handle(g, S, [Q.glass.x - 2.2 - Math.max(0.2, p.hid / 220), YG - 0.66, 0.25], 'hid'); G3.handle(g, S, [Q.real.x + 0.1 + p.gf / 220 * (nar && wide ? 0.72 : 1), y - 0.62, 0.35], 'gf', nar && wide ? { r: 9 } : {}); }
    const n = Object.keys(S.tried).length, ok = gapMatch(p), stuck = r.stuck; const head = Q.t < 0.05 ? big(p.gf) + ' N on ' + big(p.gm) + ' kg: your sum says ' + f1(Q.flag) + ' m in 4 s' : !S.over ? 'After ' + f1(Q.t) + ' s: glass at ' + f1(Q.glass.x) + ' m, steel at ' + f1(Q.real.x) + ' m' : stuck ? 'The real sled never moved: the wheels hold back all ' + big(p.gf) + ' N' : p.hid > 0 && ok && p.gw === 'hover' ? 'Nothing is hidden here. Set the hidden force back to 0' : p.hid > 0 && ok ? 'Glass and steel agree in every run: about ' + num(p.hid) + ' N was hidden in the wheels' : r.gap < 0.1 ? 'On target: nothing is hidden here' : (Math.abs(r.guess - r.got) < 0.1 && p.hid > 0 ? 'Glass and steel agree in this run. Try another push' : 'The real sled is ' + f1(Math.abs(Q.flag - Q.real.x)) + ' m short of your flag' + (n > 1 && Object.keys(S.tried).every(k => Math.abs(S.tried[k][0] - S.tried[k][1] - r.gap) < 0.1) ? ', and about the same in all ' + n + ' runs' : ''));
    K0.header(g, head, 'blue flags: your sums · orange flags: where it really was after 4 s · red: forces on the steel sled · half speed · ' + WHEEL[p.gw]);
  }
  const li2 = p => Math.round(p.gf / 100);

  /* ---------------- 7 · the robot that reads only your card ---------------- metres */
  const CB0 = { x: 5.2, y: 5.05, z: 2.9, w: 11.4, h: 5.0 };
  const lineZ = i => CB0.z + CB0.h / 2 - 1.08 - i * 0.58;
  function drawRobot(S, g) {
    const p = S.p, G3 = window.GL3, K0 = kit(), A = A3(), B = S.B, E = S.E, xm = clamp(Math.ceil(Math.max(10, ...E.lanes.map(l => l.shown)) / 2) * 2 + 1, 12, 21);
    S.nar = phone(g); const sc = G3.scene(S, 'robot' + xm, K => {
      A.hall(K, { x0: -5.5, x1: xm + 4, w: 14, span: 8.6 }); for (let i = 0; i <= 5; i++) K.box([xm + 3, 0.035, 0.006], 'glow', { at: [xm / 2, (i - 2.5) * LN, 0.003], bevel: 0, cast: false, m: { color: '#5D88A8' } }); for (const x of [2, xm * 0.75]) K.lamp('#FFF2DC', 60, { at: [x, -2, 5.4], range: 22 });
      const you = five.map(i => A.sled(K, { at: [0, laneY(i) + 0.14, 0], no: i })), rb = five.map(i => A.sled(K, { at: [0, laneY(i) - 0.30, 0], glass: '#FF9A5E' })), l1 = noseLine(A, K, '#FFD98A'), l2 = noseLine(A, K, '#FF8A4E');
      K.box([CB0.w + 0.3, 0.14, CB0.h + 0.3], 'gloss', { at: [CB0.x, CB0.y + 0.10, CB0.z], bevel: 0.05, m: { color: '#8A5A34' } }); const card = K.screen(CB0.w, CB0.h, { at: [CB0.x, CB0.y, CB0.z], rot: [Math.PI / 2, 0, 0], px: 1536 }); K.box([1.1, 0.12, 0.34], 'steel', { at: [CB0.x, CB0.y - 0.02, CB0.z + CB0.h / 2 + 0.1], bevel: 0.04 });
      const ar = A.arm(K, { at: [-2.6, 4.6, 0] }); ar.scale.setScalar(1.75); if (xm > 19) { for (let i = 0; i < 24; i++) K.rod([20.1, -5 + i * 0.42, 0], [20.1, -5 + i * 0.42, 2], 0.02, 'rubber', { m: { color: '#E0E6EA' } }); for (let i = 0; i < 6; i++) K.rod([20.1, -5, 0.35 * i + 0.1], [20.1, 5, 0.35 * i + 0.1], 0.02, 'rubber', { m: { color: '#E0E6EA' } }); }
      return s => { const q = s.p, b = s.B, e = s.E; five.forEach((i, k) => { you[k].position.x = b.yours[k]; you[k].set(b.stop ? 0 : i, 5, 0, s.ta); rb[k].visible = e.start; rb[k].position.x = Math.min(b.robot[k], ROBOT.hall); rb[k].set(0, q.r_same ? 5 : i, 0, s.ta); }); l1.set(s.over ? b.yours : null, 0.42, 0.045); l2.set(s.over && e.start ? b.robot.map(x => Math.min(x, ROBOT.hall)) : null, 0.46, 0.045); const w = Math.sin(s.ta * 0.8); ar.pose(-0.05 + 0.05 * w, 0.25 + 0.03 * w, 0.02, 0.05);
        card.paint(CARD.map(k => +q[k]).join('') + q.claim + s.nar, (x, W, H) => { const u = W / CB0.w; x.fillStyle = '#F6F1E3'; x.fillRect(0, 0, W, H); if (s.nar) { const M = CARD.filter(k => !q[k]); x.textBaseline = 'middle'; x.fillStyle = '#26303A'; x.font = '800 ' + 0.72 * u + 'px "IBM Plex Sans",sans-serif'; x.fillText(M.length ? 'MISSING FROM MY REPORT' : 'MY REPORT', 0.5 * u, 0.7 * u, 10.4 * u); x.fillStyle = M.length ? '#B3372C' : '#1D6B47'; x.font = '700 ' + (M.length > 4 ? 0.46 : 0.68) * u + 'px "IBM Plex Sans",sans-serif'; (M.length ? M.map(k => CARDGAP[k]) : ['All seven facts are here']).forEach((t, i) => x.fillText(t, 0.5 * u, (1.65 + i * (M.length > 4 ? 0.5 : 0.88)) * u, 10.4 * u)); return; } x.fillStyle = '#26303A'; x.textBaseline = 'middle'; x.font = '800 ' + 0.40 * u + 'px "IBM Plex Sans",sans-serif'; x.fillText('MY REPORT', 0.35 * u, 0.38 * u); x.strokeStyle = '#C2332B'; x.lineWidth = 3; x.beginPath(); x.moveTo(0.3 * u, 0.68 * u); x.lineTo(W - 0.3 * u, 0.68 * u); x.stroke(); CARD.forEach((k, i) => { const y = (1.08 + i * 0.58) * u; x.fillStyle = q[k] ? '#1D6B47' : '#B3372C'; x.font = (q[k] ? '700 ' : '600 ') + 0.36 * u + 'px "IBM Plex Sans",sans-serif'; x.fillText(q[k] ? CARDSAY[k] : CARDGAP[k], 1.45 * u, y); x.strokeStyle = '#26303A'; x.lineWidth = 4; x.strokeRect(0.92 * u, y - 0.16 * u, 0.32 * u, 0.32 * u); if (q[k]) { x.strokeStyle = '#1D6B47'; x.lineWidth = 9; x.beginPath(); x.moveTo(0.97 * u, y); x.lineTo(1.06 * u, y + 0.10 * u); x.lineTo(1.24 * u, y - 0.16 * u); x.stroke(); } }); x.fillStyle = '#26303A'; x.font = '700 ' + 0.27 * u + 'px "IBM Plex Sans",sans-serif'; x.fillText('MY CLAIM', 7.7 * u, 1.08 * u); x.font = '500 ' + 0.32 * u + 'px "IBM Plex Sans",sans-serif'; const words = CLAIMS[q.claim - 1].say.split(' '); let l = '', y = 1.55 * u; words.forEach(t => { if (x.measureText(l + ' ' + t).width > 3.4 * u) { x.fillText(l, 7.7 * u, y); y += 0.40 * u; l = t; } else l = l ? l + ' ' + t : t; }); x.fillText(l, 7.7 * u, y); }); };
    }, { radius: 11, focus: [xm / 2, 0, 0], env: 0.46, key: 1.7, light: [-0.3, -0.6, 1], refit: true, frame: [[-3.4, -4.7, 0], [xm, 4.6, 5.0]], view: { theta: HOME.robot[0], phi: HOME.robot[1] } });
    if (sc) sc.o.frame = [[-3.4, -4.7, 0], [xm, 4.6, 5.2]]; G3.draw(g, S, sc, { bg: BG }); const nar = phone(g), LB = []; if (S.over) { [1, 3, 5].forEach(i => { const L = E.lanes[i - 1]; if (E.start && Math.abs(L.d - B.yours[i - 1]) > 0.2) LB.push({ at: [L.shown, laneY(i), 0.48], text: (nar ? '' : 'robot ') + (L.over ? 'in the net' : f1(L.d) + ' m'), colour: '#FFB08A', side: L.d > B.yours[i - 1] ? 'r' : 'l' }); LB.push({ at: [B.yours[i - 1], laneY(i), 0.45], text: (nar ? '' : 'you ') + f1(B.yours[i - 1]) + ' m', colour: GOLD, side: 'b' }); }); }
    G3.labels(g, S, LB); if (!nar) CARD.forEach((k, i) => G3.handle(g, S, [CB0.x - CB0.w / 2 + 0.50, CB0.y - 0.02, lineZ(i)], k, { r: nar ? 5 : 7 }));
    const miss = E.missing, WHY = { r_mass: 'it loaded 800 kg', r_same: 'it took motors from the rack, so the mass changed too', r_force: 'it used one motor in every lane', r_unit: 'it read pounds, not newtons', r_stop: 'it stopped the clock at 3 s', r_surf: 'it used wheels that rub', r_runs: 'it ran once, and a door blew open in lane 3' }; const head = B.t < 0.05 ? (miss.length ? miss.length === CARD.length ? 'An empty card. What will the robot do?' : miss.length + (miss.length > 1 ? ' facts are' : ' fact is') + ' missing from your card' : 'Your card tells the robot everything') : !S.over ? 'The robot builds the test from your card alone' : !E.start ? 'The robot stands still: the card tells it nothing' : Math.max(...E.robot) < 0.05 ? 'One motor cannot beat the wheels: no sled moves' : E.worst <= 0.2 ? 'Same result: a stranger could repeat your test. ' + (E.claimOk ? 'Your claim can be checked too' : 'But your claim: ' + CLAIMS[p.claim - 1].why) : miss.length === 1 ? 'Not the same: ' + WHY[miss[0]] : 'Not the same: ' + miss.length + ' facts were missing';
    K0.header(g, head, 'steel sleds: your test · orange glass: the robot’s copy · gold rings: put a fact on the card or take it off · half speed');
  }
  function drawStage(S, g) { ({ rink: drawRink, piano: drawPiano, cloth: drawCloth, van: drawVan, pods: drawPods, sleds: drawSleds, gap: drawGap, robot: drawRobot })[S.p.setup](S, g); }

  function onDrag(S, e) {
    const p = S.p, set = (k, v) => { if (p[k] !== v) { p[k] = v; setup(S); } };
    if (e.phase === 'start') { S.pull = 0; S.v0 = Object.assign({}, p); if (/^t[1-6]$/.test(e.id)) { const K = ['ice', 'air', 'concrete', 'wood']; set(e.id, K[(K.indexOf(p[e.id]) + 1) % 4]); } if (/^r_/.test(e.id)) set(e.id, !p[e.id]); if (e.id === 'belt') set('belt', !p.belt); return; } if (e.phase !== 'move') return;
    if (e.id === 'rv') { const x = onPlane(S, e, [0, 0, 0.6], [1, 0, 0], [0, 0, 1], -0.55 * p.rv - 0.75, 0)[0]; set('rv', Math.round(clamp((-x - 0.75) / 0.55, 0, 4) * 10) / 10); }
    if (e.id === 'dt' || e.id === 'dw' || e.id === 'df') { S.pull -= e.dy; const a = window.GL3.at(S, [TX, PYY, 0]), b = window.GL3.at(S, [TX, PYY, 1]), m = Math.max(20, Math.abs(a.y - b.y)), dN = S.pull / m / FS, v = e.id === 'dw' ? S.v0.dw - dN : S.v0[e.id] + dN, r = Math.round((e.id === 'df' ? clamp(v, -2000, 2000) : clamp(v, 0, 6000)) / 100) * 100; if (p[e.id] !== r) { p[e.id] = r; const k = S.K; if (k.g) { k.g.z = k.z; k.g.v = k.v; k.g.gap = 0; k.g.out = null; } } }
    if (e.id === 'sv') { S.pull += e.dx; set('sv', Math.round(clamp(S.v0.sv + S.pull * 0.05, 5, 15))); }
    if (e.id === 'cv') { S.pull += e.dx; set('cv', Math.round(clamp(S.v0.cv + S.pull * 0.03, 0.5, 6) * 10) / 10); }
    if (e.id === 'ce') { const x = onPlane(S, e, [0, 0, TH + 0.05], [1, 0, 0], [0, 1, 0], p.ce - 0.4, 0)[0]; set('ce', Math.round(clamp(x + 0.4, 0.10, 0.50) * 50) / 50); }
    if (e.id === 'fa' || e.id === 'fb') { const o = e.id === 'fa' ? S.O.a : S.O.b, y = e.id === 'fa' ? LY : -LY, x = onPlane(S, e, [o.x - 3.5, y, 0.95], [1, 0, 0], [0, 0, 1], -p[e.id] * FA, 0)[0]; set(e.id, Math.round(clamp(-x / FA, 0, 400) / 10) * 10); }
    if (/^n[1-5]$/.test(e.id)) { S.pull += e.dx * 0.6 - e.dy; set(e.id, clamp(Math.round(S.v0[e.id] + S.pull / 26), 1, 5)); }
    if (/^m[1-5]$/.test(e.id)) { S.pull += e.dx * 0.6 - e.dy; set(e.id, clamp(Math.round((S.v0[e.id] + S.pull * 7) / 50) * 50, 350, 1600)); }
    if (e.id === 'hid') { S.pull -= e.dx; set('hid', Math.round(clamp(S.v0.hid + S.pull * 1.1, 0, 400) / 2) * 2); }
    if (e.id === 'gf') { S.pull += e.dx; set('gf', Math.round(clamp(S.v0.gf + S.pull * 2, 100, 500) / 100) * 100); }
  }
  function onPointer(S, x, y, down, type) { if (type === 'pointerdown' && kit()) kit().chipHit(S, x, y); }

  /* ============================================================
     GRAPHS, READOUTS, WORDS
     ============================================================ */
  const waits = (g, text) => { const c = g.ctx; c.clearRect(0, 0, g.w, g.h); c.save(); c.fillStyle = g.theme['text-2']; c.font = '500 13px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, g.w / 2, g.h / 2, g.w - 24); c.restore(); };
  function plot1(S, g) {
    const p = S.p, K = kit(), H = S.hist, end = H[H.length - 1];
    if (p.setup === 'rink') { const xm = Math.max(10, end[2] * 1.03), P = g.Plot({ xmin: 0, xmax: Math.min(47, xm), ymin: 0, ymax: Math.max(1, p.rv) * 1.15, xlabel: 'metres from the start', ylabel: 'speed, m/s', xfmt: f0, yfmt: num }).frame(); P.clip(() => { [p.t1, p.t2, p.t3, p.t4, p.t5, p.t6].forEach((k, i) => { if (i * 5 < xm) { P.vline(5 * i, 'rgba(150,170,210,.25)'); P.tag(5 * i, Math.max(1, p.rv) * 1.07, FLOOR[k], '#98A6C6', 'left', 0); } }); if (xm > 30) { P.vline(30, '#E8B12B', [4, 3]); P.tag(30, p.rv * 0.2, 'the door', '#E8B12B', 'left', 0); } P.line(H.map(q => [q[2], q[1]]), GO, 2.6); }); return; }
    if (p.setup === 'piano') { const k = K.plotKey(g, [{ c: '#FF8A7A', label: 'pull of the rope' }, { c: '#A9B6D3', label: 'weight, 4,900 N', dash: [4, 3] }]), P = g.Plot({ xmin: 0, xmax: Math.max(6, end[0] * 1.04), ymin: 0, ymax: 6400, pad: { t: k.t }, xlabel: 'seconds', ylabel: 'newtons', xfmt: f0, yfmt: big }).frame(); P.clip(() => { P.hline(PIANO.W, '#A9B6D3', [4, 3]); P.hline(6000, 'rgba(255,85,72,.6)', [2, 3]); P.tag(0, 6000, 'the rope snaps', '#FF8A7A', 'left', 9); P.line(H.map(q => [q[0], q[1]]), '#FF8A7A', 2.6); }); k.draw(P); return; }
    if (p.setup === 'cloth') { const k = K.plotKey(g, [{ c: GO, label: 'speed of the glass' }, { c: '#F7F5EF', label: 'speed of the cloth', dash: [4, 3] }]), P = g.Plot({ xmin: 0, xmax: Math.max(0.2, end[0]) * 1000 * 1.05, ymin: 0, ymax: Math.max(1, p.cv) * 1.12, pad: { t: k.t }, xlabel: 'thousandths of a second', ylabel: 'm/s', xfmt: f0, yfmt: num }).frame(); P.clip(() => { P.hline(p.cv, '#F7F5EF', [4, 3]); P.line(H.map(q => [q[0] * 1000, q[2]]), GO, 2.6); if (S.C.tOut != null) { P.vline(S.C.tOut * 1000, 'rgba(255,211,107,.6)', [3, 3]); P.tag(S.C.tOut * 1000, p.cv * 0.6, 'cloth is out', GOLD, 'left', 0); } }); k.draw(P); return; }
    if (p.setup === 'van') { const k = K.plotKey(g, [{ c: CB, label: 'van' }, { c: '#FFD45A', label: 'dummy' }, { c: '#B9D94A', label: 'ball', dash: [4, 3] }]), P = g.Plot({ xmin: 0, xmax: Math.max(rideTime(p) + 0.1, end[0]), ymin: 0, ymax: p.sv * 1.15, pad: { t: k.t }, xlabel: 'seconds', ylabel: 'velocity seen from the road, m/s', xfmt: num, yfmt: num }).frame(); P.clip(() => { P.vline(RIDE.first, 'rgba(255,211,107,.6)', [3, 3]); P.tag(RIDE.first, p.sv * 0.12, 'brakes on', GOLD, 'left', 0); P.line(H.map(q => [q[0], q[3]]), '#B9D94A', 1.8, [4, 3]); P.line(H.map(q => [q[0], q[1]]), CB, 2.6); P.line(H.map(q => [q[0], q[2]]), '#FFD45A', 2.6); }); k.draw(P); return; }
    if (p.setup === 'pods') { const k = K.plotKey(g, [{ c: CA, label: 'pod A' }, { c: CB, label: 'pod B' }]), P = g.Plot({ xmin: 0, xmax: Math.max(4, end[0] * 1.03), ymin: 0, ymax: 21, pad: { t: k.t }, xlabel: 'seconds', ylabel: 'metres', xfmt: num, yfmt: f0 }).frame(); P.clip(() => { P.hline(20, 'rgba(124,240,176,.5)', [4, 3]); P.line(H.map(q => [q[0], q[1]]), CA, 3); P.line(H.map(q => [q[0], q[2]]), CB, 2.4, ANSWER(p, 'pods') === 'tie' ? [7, 6] : null); }); k.draw(P); return; }
    if (p.setup === 'sleds') { if (!S.over) return waits(g, 'Your results are plotted when the clock stops'); const E = sledsEnd(p), mass = p.vary === 'mass', X = E.map(o => mass ? o.m : o.F), ym = Math.max(...E.map(o => Math.max(...o.runs, o.fair))) * 1.15, k = K.plotKey(g, [{ c: '#CFE0EE', label: 'each run' }, { c: GOLD, label: 'middle run' }].concat(sledsFair(p) ? [] : [{ c: '#7CF0B0', label: 'a fair test', dash: [4, 3] }])), P = g.Plot({ xmin: 0, xmax: mass ? 1700 : 550, ymin: 0, ymax: ym, pad: { t: k.t }, xlabel: mass ? 'mass, kg' : 'push, N', ylabel: 'metres in ' + num(p.stop) + ' s', xfmt: f0, yfmt: num }).frame(); P.clip(() => { const o2 = X.map((x, i) => i).sort((a, b) => X[a] - X[b]); if (!sledsFair(p)) P.line(o2.map(i => [X[i], E[i].fair]), '#7CF0B0', 1.8, [4, 3]); P.line(o2.map(i => [X[i], E[i].mid]), GOLD, 2.2); E.forEach((o, i) => { o.runs.forEach((d, r) => P.dot(X[i], d, 3, o.log[r] ? '#FF8A7A' : '#CFE0EE')); P.dot(X[i], o.mid, 4.5, GOLD, '#0B0F18'); }); }); k.draw(P); return; }
    if (p.setup === 'gap') { const T = Object.keys(S.tried).map(Number).sort((a, b) => a - b), rows = gapTable(p), k = K.plotKey(g, [{ c: '#7FD0F5', label: 'your sum' }, { c: '#FF9A6A', label: 'measured' }]), P = g.Plot({ xmin: 0, xmax: 550, ymin: 0, ymax: rows[4].want * 1.12, pad: { t: k.t }, xlabel: 'push, N', ylabel: 'metres in 4 s', xfmt: f0, yfmt: num }).frame(); P.clip(() => { P.line([[0, 0]].concat(rows.map(r => [r.F, r.want])), '#7FD0F5', 1.8, [4, 3]); const M = T.map(F => [F, S.tried[F][1]]); P.line(M, '#FF9A6A', 2.2); M.forEach(q => { P.line([[q[0], q[1]], [q[0], S.tried[q[0]][0]]], 'rgba(255,211,107,.8)', 1.4); P.dot(q[0], q[1], 4.5, '#FF9A6A', '#0B0F18'); }); }); k.draw(P); return; }
    if (!S.over) return waits(g, 'Both sets of results are plotted when the clock stops'); const E = S.E, F = five.map(i => i * 100), k = K.plotKey(g, [{ c: GOLD, label: 'you' }, { c: '#FF9A5E', label: 'the robot' }]), P = g.Plot({ xmin: 0, xmax: 550, ymin: 0, ymax: Math.max(11, ...E.lanes.map(l => l.shown)) * 1.08, pad: { t: k.t }, xlabel: 'push on your card, N', ylabel: 'metres', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.line(F.map((f, i) => [f, E.yours[i]]), GOLD, 2.4); if (E.start) P.line(F.map((f, i) => [f, E.lanes[i].shown]), '#FF9A5E', 2.4, E.worst <= 0.2 ? [6, 5] : null); F.forEach((f, i) => { P.dot(f, E.yours[i], 4, GOLD, '#0B0F18'); if (E.start) P.dot(f, E.lanes[i].shown, 4, '#FF9A5E', '#0B0F18'); }); }); k.draw(P);
  }
  function plot2(S, g) {
    const p = S.p, K = kit();
    if (p.setup === 'rink') { if (!S.over && S.R.t < 6) return waits(g, 'Later: the friction on each floor'); const L2 = ['concrete', 'wood', 'ice', 'air'], P = g.Plot({ xmin: -0.6, xmax: 3.6, ymin: 0, ymax: RINK.mu.concrete * G * p.rm * 1.2, xticks: [0, 1, 2, 3], xfmt: v => FLOOR[L2[v]] || '', ylabel: 'push back, N', yfmt: f0 }).frame(); L2.forEach((k, i) => { const F = RINK.mu[k] * G * p.rm; P.bar(i, F, 0.32, 0, { concrete: '#A5A39C', wood: '#C98A58', ice: '#BFE4F4', air: '#93A2B0' }[k]); P.tag(i, F, F >= 10 ? f0(F) + ' N' : f1(F) + ' N', '#E7EDFB', 'center', -9); }); return; }
    if (p.setup === 'piano') { const H = S.hist, ym = Math.max(1.5, ...H.map(q => Math.abs(q[2]))) * 1.2, P = g.Plot({ xmin: 0, xmax: Math.max(6, H[H.length - 1][0] * 1.04), ymin: -ym, ymax: ym, xlabel: 'seconds', ylabel: 'velocity, m/s', xfmt: f0, yfmt: num }).frame(); P.clip(() => { P.hline(0, 'rgba(231,237,251,.45)'); P.line(H.map(q => [q[0], q[2]]), GO, 2.6); }); return; }
    if (p.setup === 'cloth') { if (!S.over) return waits(g, 'After the pull: how far it slides at every speed'); const key = [p.cm, p.cg, p.cfull, p.ce].join(); if (S.swK !== key) { S.swK = key; S.sw = []; for (let v = 0.5; v <= 6.001; v += 0.25) { const e = clothEnd(Object.assign({}, p, { cv: v })); S.sw.push([v, e.out === 'leave' || e.out === 'off' ? null : e.x * 100, e.out]); } } const P = g.Plot({ xmin: 0, xmax: 6.2, ymin: 0, ymax: 45, xlabel: 'speed of the cloth, m/s', ylabel: 'glass slides, cm', xfmt: num, yfmt: f0 }).frame(); P.clip(() => { const bad = S.sw.filter(q => q[1] == null), f = S.sw.filter(q => q[2] === 'fall'); if (bad.length) { const x = bad[bad.length - 1][0] + 0.12; P.area([[0, 45], [x, 45]], 0, 'rgba(255,85,72,.18)'); P.tag(0.05, 40, 'off the table', '#FF8A7A', 'left', 0); } P.line(S.sw.filter(q => q[1] != null).map(q => [q[0], q[1]]), GOLD, 2.4); f.forEach(q => P.dot(q[0], q[1], 3.5, '#FF8A7A')); const e = S.C; if (e.on !== 'air') P.dot(p.cv, e.x * 100, 5, '#FFFFFF', '#0B0F18'); }); return; }
    if (p.setup === 'van') { const H = S.hist, P = g.Plot({ xmin: 0, xmax: Math.max(rideTime(p) + 0.1, H[H.length - 1][0]), ymin: 0, ymax: 220, xlabel: 'seconds', ylabel: 'moved forward in the van, cm', xfmt: num, yfmt: f0 }).frame(); P.clip(() => { if (!p.belt) { P.hline(RIDE.room * 100, 'rgba(232,119,46,.8)', [4, 3]); P.tag(0, RIDE.room * 100, 'the padded dash', '#F0A060', 'left', -8); } P.line(H.map(q => [q[0], q[5] * 100]), '#B9D94A', 1.8, [4, 3]); P.line(H.map(q => [q[0], q[4] * 100]), '#FFD45A', 2.6); }); return; }
    if (p.setup === 'pods') { if (!S.over) return waits(g, 'After the race: push for each kilogram'); const v = [p.fa / p.ma, p.fb / p.mb], P = g.Plot({ xmin: -0.7, xmax: 1.7, ymin: 0, ymax: Math.max(0.5, ...v) * 1.3, xticks: [0, 1], xfmt: i => (i ? 'B: ' : 'A: ') + num(i ? p.fb : p.fa) + ' N on ' + num(i ? p.mb : p.ma) + ' kg', ylabel: 'N for each kg', yfmt: num2 }).frame(); v.forEach((q, i) => { P.bar(i, q, 0.3, 0, i ? CB : CA); P.tag(i, q, num2(q) + ' N per kg', '#E7EDFB', 'center', -9); }); return; }
    if (p.setup === 'sleds') { const E = five.map(i => laneOf(p, i)), ym = Math.max(...E.map(o => o.m)) * 1.25, P = g.Plot({ xmin: 0.4, xmax: 5.6, ymin: 0, ymax: ym, xticks: five, xlabel: 'lane', ylabel: 'mass, kg', xfmt: f0, yfmt: f0 }).frame(); E.forEach((o, i) => { P.bar(i + 1, o.m, 0.32, 0, '#7D8E9C'); P.tag(i + 1, o.m, big(o.F) + ' N', '#FF8A7A', 'center', -9); }); return; }
    if (p.setup === 'gap') { const T = Object.keys(S.tried).map(Number).sort((a, b) => a - b); if (!T.length) return waits(g, 'After each run: how far short it was'); const ym = Math.max(1, ...T.map(F => S.tried[F][0] - S.tried[F][1])) * 1.4, P = g.Plot({ xmin: 0, xmax: 550, ymin: 0, ymax: ym, xlabel: 'push, N', ylabel: 'metres short of the flag', xfmt: f0, yfmt: num }).frame(); P.clip(() => T.forEach(F => { const d = S.tried[F][0] - S.tried[F][1]; P.bar(F, d, 26, 0, GOLD); P.tag(F, d, f1(d), '#E7EDFB', 'center', -9); })); return; }
    if (!S.over || !S.E.start) return waits(g, S.over ? 'No card, no test' : 'After the test: how far each copy is off'); const o = S.E.off.map((d, i) => S.E.lanes[i].shown - S.E.yours[i]), ym = Math.max(0.5, ...o.map(Math.abs)) * 1.3, P = g.Plot({ xmin: 0.4, xmax: 5.6, ymin: -ym, ymax: ym, xticks: five, xlabel: 'lane', ylabel: 'robot minus you, m', xfmt: f0, yfmt: num }).frame(); P.clip(() => { P.hline(0, 'rgba(231,237,251,.45)'); o.forEach((d, i) => P.bar(i + 1, d, 0.32, 0, '#FF9A5E')); });
  }
  function readouts(S) {
    const p = S.p, q = '?', r = (label, value, unit, hint, flag) => ({ label, value: String(value), unit: value === q ? '' : unit, hint, flag });
    if (p.setup === 'rink') { const R = S.R; return [r('Speed', f2(R.v), 'm/s', null, 'accent'), r('Gone', f1(R.x), 'm', [p.t1, p.t2, p.t3, p.t4, p.t5, p.t6].reduce((a, k, i, T) => { if (!i || T[i - 1] !== k) a.push([k, 5]); else a[a.length - 1][1] += 5; return a; }, []).map(q => FLOOR[q[0]] + ' ' + q[1] + ' m').join(', ')), r('Push of the floor on it', R.stop ? '0' : -R.F >= 10 ? f0(-R.F) : f1(-R.F), 'N backward', R.stop ? 'it is standing still' : R.tile < 6 ? 'on ' + FLOOR[[p.t1, p.t2, p.t3, p.t4, p.t5, p.t6][R.tile]] : 'past the door'), r('Push forward', R.stop || R.x > 29.5 ? '0' : q, 'N', 'the hand let go at the start'), r('Loses', f2(-R.a), 'm/s each second'), r('Stone', num(p.rm), 'kg')]; }
    if (p.setup === 'piano') { const K = S.K, d = pianoDraw(p); return [r('Pull of the rope', hN(K.T), 'N', 'the rope can hold 6,000 N', 'accent'), r('Pull of Earth', hN(PIANO.W), 'N', 'its weight, always'), r('Net force', hN(K.net), 'N', 'up is +'), r('Velocity', f1(K.v), 'm/s', 'up is +'), r('Your drawing: net force', d.empty ? q : big(d.net), 'N', d.empty ? 'nothing drawn yet' : 'rope ' + (p.df ? '+ “motion” ' : '') + '− weight'), r('Glass piano is off by', d.empty ? q : Math.abs(K.g.gap) > 3 ? 'over 3' : f1(Math.abs(K.g.gap)), 'm')]; }
    if (p.setup === 'cloth') { const C = S.C, w = glassOf(p); return [r('Cloth touched it for', C.tOut != null ? f0(C.tOut * 1000) : q, 'thousandths of a second', null, 'accent'), r('Push of the cloth on it', f2(CLOTH.mu[p.cm] * G * w.m), 'N', 'on ' + num2(w.m * 1000) + ' g'), r('Top speed of the glass', C.vOut != null ? f2(C.vOut) : q, 'm/s', 'cloth: ' + num(p.cv) + ' m/s'), r('Glass has moved', C.x < 0.01 ? f1(C.x * 1000) : f1(C.x * 100), C.x < 0.01 ? 'mm' : 'cm'), r('Tipped, at most', C.out ? f0(C.tiltMax * 57.3) : q, '°')]; }
    if (p.setup === 'van') { const V = S.V, D = V.d; return [r('Van', f1(V.v), 'm/s', 'loses ' + num(p.sa) + ' m/s each second'), r('Dummy', f1(D.v), 'm/s', D.a < -0.05 ? 'loses ' + f1(Math.min(p.sa, -D.a)) + ' m/s each second' : 'loses nothing now', 'accent'), r('Ball on the shelf', f1(V.b.v), 'm/s', 'almost nothing rubs on it'), r('Dummy slid forward', f0(D.x * 100), 'cm', p.belt ? 'belt on' : 'no belt'), r('What slows the dummy', D.a < -0.05 ? { seat: 'the seat', belt: 'the belt', dash: 'the dash' }[D.by] || 'nothing' : 'nothing', ''), r('Push forward on it', S.over ? '0' : q, 'N', 'at any moment')]; }
    if (p.setup === 'pods') { const O = S.O, e = podsEnd(p), o = S.over; return [r('A gains', o ? num2(e.a.a) : q, 'm/s each second', num(p.fa) + ' N on ' + num(p.ma) + ' kg', 'accent'), r('B gains', o ? num2(e.b.a) : q, 'm/s each second', num(p.fb) + ' N on ' + num(p.mb) + ' kg'), r('A docks after', O.a.t1 != null ? f1(O.a.t1) : o ? 'never' : q, O.a.t1 != null ? 's' : ''), r('B docks after', O.b.t1 != null ? f1(O.b.t1) : o ? 'never' : q, O.b.t1 != null ? 's' : ''), r('A scale would read', '0', 'N', 'under both pods, all the way')]; }
    if (p.setup === 'sleds') { const E = sledsEnd(p); return five.map(i => r('Lane ' + i, S.over ? f1(E[i - 1].mid) : q, 'm', big(E[i - 1].F) + ' N, ' + big(E[i - 1].m) + ' kg', i === 5 ? 'accent' : null)).concat([r('Runs', p.rep, '', p.rep > 1 ? 'the middle one is kept' : S.over && p.door ? 'log: a door blew open in lane ' + p.door : 'one run only')]); }
    if (p.setup === 'gap') { const x = gapRow(p, p.gf); return [r('Your flag', f1(x.want), 'm', big(p.gf) + ' N ÷ ' + big(p.gm) + ' kg = ' + num2(p.gf / p.gm) + ' m/s each second', 'accent'), r('Real sled at 4 s', S.over ? f2(S.Q.real.x) : q, 'm', 'no two runs agree to the centimetre'), r('Short by', S.over ? f2(Math.max(0, x.want - S.Q.real.x)) : q, 'm'), r('Glass sled at 4 s', S.over ? f1(x.guess) : q, 'm', 'hidden force: ' + num(p.hid) + ' N'), r('Runs so far', Object.keys(S.tried).length, 'of 5 pushes')]; }
    const E = S.E; return [r('Facts on the card', CARD.length - E.missing.length, 'of 7', null, 'accent'), r('Farthest apart', S.over && E.start ? f1(Math.max(...E.lanes.map((l, i) => Math.abs(l.shown - E.yours[i])))) : q, 'm'), r('Robot’s lane 1', S.over && E.start ? f1(E.lanes[0].shown) : q, 'm', 'yours: 2.0 m'), r('Robot’s lane 5', S.over && E.start ? (E.lanes[4].over ? 'net' : f1(E.lanes[4].shown)) : q, S.over && E.lanes[4].over ? '' : 'm', 'yours: 10.0 m'), r('Your claim', S.over ? (E.claimOk ? 'can be checked' : 'weak') : 'no. ' + p.claim, '', S.over ? CLAIMS[p.claim - 1].why : null)];
  }
  const PLAIN = {
    rink: 'no net force: the velocity stays as it is. A thing slows only while something pushes back on it',
    piano: 'net force = pull up − weight. Net force zero: steady velocity, whether still, rising or sinking',
    cloth: 'velocity gained = (push ÷ mass) × time. A short push gives little speed',
    van: 'everything keeps the velocity it has until a force changes it. That is inertia',
    pods: 'velocity gained each second = push ÷ mass: the push shared among the kilograms',
    sleds: 'change one thing, measure one thing, keep everything else the same',
    gap: 'velocity gained each second = net force ÷ mass, and the net force counts every push, hidden ones too',
    robot: 'a report is complete when a stranger can repeat the test and get the same result'
  };
  function equation(S) {
    const p = S.p;
    if (p.setup === 'rink') return '<i>a</i> = <i>F</i><sub>net</sub> ÷ <i>m</i> = ' + (S.R.F < 0 ? '−' + num2(-S.R.F) : '0') + ' N ÷ ' + num(p.rm) + ' kg = <b>' + f2(S.R.a) + ' m/s²</b>';
    if (p.setup === 'piano') return '<i>F</i><sub>net</sub> = <i>T</i> − <i>mg</i> = ' + hN(S.K.T) + ' − ' + hN(PIANO.W) + ' = <b>' + hN(S.K.T - PIANO.W) + ' N</b>, &nbsp; <i>a</i> = <i>F</i><sub>net</sub> ÷ 500 kg';
    if (p.setup === 'cloth') return 'Δ<i>v</i> = μ<i>g</i>Δ<i>t</i> = ' + CLOTH.mu[p.cm] + ' × 9.8 × ' + f2(S.C.tOut != null ? S.C.tOut : S.C.t) + ' s. The mass cancels';
    if (p.setup === 'van') return 'van: <i>a</i> = −' + num(p.sa) + ' m/s² &nbsp; dummy on its seat: at most μ<i>g</i> = 0.3 × 9.8 = <b>2.9 m/s²</b>, unless a belt helps';
    if (p.setup === 'pods') return '<i>a</i> = <i>F</i> ÷ <i>m</i>: &nbsp; A ' + num(p.fa) + ' ÷ ' + num(p.ma) + ', &nbsp; B ' + num(p.fb) + ' ÷ ' + num(p.mb) + (S.over ? ' = <b>' + num2(p.fa / p.ma) + '</b> and <b>' + num2(p.fb / p.mb) + ' m/s²</b>' : '');
    if (p.setup === 'sleds') return '<i>d</i> = ½(<i>F</i> ÷ <i>m</i>)<i>t</i>², with <i>t</i> = ' + num(p.stop) + ' s';
    if (p.setup === 'gap') return '<i>a</i> = (<i>F</i> − <i>F</i><sub>hidden</sub>) ÷ <i>m</i> = (' + num(p.gf) + ' − ' + num(p.hid) + ') ÷ ' + num(p.gm) + ' = <b>' + num2(Math.max(0, p.gf - p.hid) / p.gm) + ' m/s²</b> for the glass sled';
    return 'with 400 kg: <i>a</i> = <i>F</i> ÷ 400, so <i>d</i> = 8 × <i>a</i> metres in 4 s';
  }
  const EQ_NOTE = S => ({
    rink: 'Friction is taken as a share of the weight: concrete 0.65, wood 0.3, ice 0.01, air cushion none. These are typical values, not measurements. On real ice the share changes a little with speed. Small red arrows are drawn longer than their share, so that ice can be seen.',
    piano: 'A concert grand has a mass of about 500 kg. Air pushes on it too little to matter here. The rope’s limit is chosen for this lab. The glass piano follows the real one until the speed is steady; after that only your arrows move it.',
    cloth: 'Friction shares, silk 0.1, cotton 0.3, linen 0.5, and the table 0.3, are estimates. Friction and mass grow together, so a full glass slides exactly as far as an empty one. Tipping depends on how tall and narrow it is.',
    van: 'The seat’s friction, 0.3 of the weight, and the 55 cm to the dash are estimates. The ball rolls, so almost nothing slows it. In a real car a belt also stretches a little, to make the stop last longer.',
    pods: 'In orbit everything falls together, so a scale reads 0. The mass is still there, and it is mass that makes a thing hard to speed up. Astronauts weigh themselves this way: a known push, and a measured change of velocity.',
    sleds: 'Each motor pushes with 100 N and has a mass of 50 kg. Runs differ by a few centimetres, as real ones do. The sleds hover, so friction is left out. A small gust costs a sled most of a metre.',
    gap: 'Wheels hold back a steady share of the weight: hard 0.005, soft 0.02, flat 0.05 (typical values). The gap is the same for every push, as long as the sled moves at all.',
    robot: 'What the robot does when a line is missing is built into this lab. In 1999 a Mars probe was lost because one program wrote its pushes in pounds and another read them as newtons.'
  })[S.p.setup];

  /* ---------------- predict first ---------------- */
  const opt = (v, label) => ({ v, label });
  const cardMiss = p => { const m = CARD.filter(k => !p[k]); return m.length === 0 ? 'nothing' : m.length === CARD.length ? 'everything' : m.map(k => ({ r_mass: 'the total mass', r_same: 'that every lane had the same mass', r_force: 'the pushes', r_unit: 'the unit of the pushes', r_stop: 'when the clock stopped', r_surf: 'that the sleds hovered', r_runs: 'how many runs you did' })[k]).join(', and '); };
  /* a falling row of noses: does it fall less and less? The middle ones then lie well below the straight line between the ends */
  const easing = d => { const all = d[0] - d[4], off = d.map((x, i) => x - (d[0] - all * i / 4)); return Math.min(...off) < -0.04 * all; };
  const PREDICT = {
    rink: { ask: S => 'You let the stone go at ' + num(S.p.rv) + ' m/s, and nothing pushes it after that. The last 10 m of floor are ' + (S.p.t5 === S.p.t6 ? ONF[S.p.t5] : ONF[S.p.t5] + ', then ' + ONF[S.p.t6]) + '. What will the stone do there?', options: [opt('stop', 'It stops before it gets there'), opt('slow', 'It loses speed there'), opt('keep', 'It keeps one speed'), opt('speed', 'It speeds up')], about: S => [S.p.t1, S.p.t2, S.p.t3, S.p.t4, S.p.t5, S.p.t6, S.p.rv].join(),
      answer: S => ANSWER(S.p, 'rink'), done: S => S.R.stop && S.ta > 1 || S.R.x > 29.5, why: S => ({ stop: S.p.rv > 0 ? 'Friction pushed it back, and nothing pushed it forward.' : 'With no push it never started.', slow: 'Some of that floor pushes back, so it loses speed there.', keep: 'No force along the floor, so no change: it left the door at ' + f2(S.R.v) + ' m/s. Moving needs no push. Only changing does.' })[ANSWER(S.p, 'rink')] },
    piano: { ask: S => S.p.pv === 0 ? 'The piano hangs still. Its weight is about 4,900 N. What does the rope’s dial show?' : 'Hanging still, the rope’s dial shows about 4,900 N. The winch then takes ' + num(S.p.ps) + ' s to get the piano ' + (S.p.pv > 0 ? 'rising' : 'sinking') + ' at a steady ' + num(Math.abs(S.p.pv)) + ' m/s. What will the dial show once the speed is steady?', options: [opt('more', 'More than 4,900 N'), opt('less', 'Less than 4,900 N'), opt('same', 'The same, 4,900 N'), opt('none', 'Nothing: the rope snaps')], about: S => [S.p.pv, S.p.ps].join(), now: 'Watch the dial. The glass piano has only its weight drawn: what is missing?',
      answer: S => ANSWER(S.p, 'piano'), done: S => S.K.phase === 'mats' || S.K.t > 1 + (S.p.pv ? S.p.ps : 0) + 1.5, why: S => ANSWER(S.p, 'piano') === 'none' ? 'Starting that fast needs ' + hN(pianoPull(S.p.pv / S.p.ps)) + ' N, and the rope holds 6,000. Give it more time to get going.' : S.p.pv === 0 ? 'Nothing changes, so the two pulls are equal.' : 'The pull was different only while the speed was changing. At a steady speed the two pulls are equal again. The glass piano has only its weight, so it drops: draw the rope’s arrow until it stays beside the real one.' },
    cloth: { ask: S => 'The ' + S.p.cm + ' cloth is pulled at ' + num(S.p.cv) + ' m/s from under ' + (S.p.cg === 'candle' ? 'three candlesticks' : (S.p.cfull ? 'three full ' : 'three empty ') + (S.p.cg === 'wine' ? 'wine glasses' : 'tumblers')) + ', with ' + f0(S.p.ce * 100) + ' cm of cloth behind them. What will they do?', options: [opt('leave', 'Go over the edge, still upright'), opt('fall', 'Tip over'), opt('stand', 'Slide, then stand'), opt('still', 'Hardly move: less than 1 mm')], about: S => [S.p.cm, S.p.cv, S.p.cg, S.p.cfull, S.p.ce].join(),
      answer: S => ANSWER(S.p, 'cloth'), done: S => S.over, why: S => ({ still: 'The cloth pushed for only ' + f2(S.C.tOut || 0) + ' s, so they gained almost no speed.', stand: S.C.x >= 0.2 ? 'The cloth pushed for ' + f2(S.C.tOut || 0) + ' s, long enough to carry them ' + f0(S.C.x * 100) + ' cm, but they stopped before the edge.' : 'They did move, ' + f1(S.C.x * 100) + ' cm: the cloth pushed them for ' + f2(S.C.tOut || 0) + ' s. That is too short a time to gain much speed.', fall: 'The cloth dragged the foot along, but the top tended to stay where it was.', leave: 'The slower the cloth, the longer it pushes. They gained enough speed to go over the edge.' })[ANSWER(S.p, 'cloth')] || '' },
    van: { ask: S => 'A test van does ' + num(S.p.sv) + ' m/s. Then its brakes take off ' + num(S.p.sa) + ' m/s every second. The dummy ' + (S.p.belt ? 'wears its belt' : 'wears no belt, and its seat rubs only a little') + '. Seen from the road, what will the dummy do?', options: [opt('thrown', 'It is pushed forward, and speeds up'), opt('less', 'It slows less than the van, so it slides forward'), opt('with', 'It slows down together with the van'), opt('never', 'It does not slow at all until it hits something')], about: S => [S.p.sv, S.p.sa, S.p.belt].join(),
      answer: S => ANSWER(S.p, 'van'), done: S => S.over || S.V.d.by === 'dash' || S.V.d.by === 'belt', why: S => S.p.belt && S.p.sa <= RIDE.mu * G ? 'These brakes are gentle: the seat alone held the dummy, and the belt was not needed. The ball had no belt and no seat: it kept its speed until the front stopped it.' : S.p.belt ? 'The belt pulled it back, so it lost speed as fast as the van. The ball had no belt: it kept its speed until the front stopped it.' : S.p.sa <= RIDE.mu * G ? 'These brakes are gentle. The friction of the seat, which can take off 2.9 m/s each second, was enough.' : 'Nothing pushed it forward. The brakes took ' + num(S.p.sa) + ' m/s from the van each second, but the seat’s friction only 2.9 from the dummy. So the dummy slowed less, and slid ' + (S.V.d.at != null ? 'into the padded dash, which took the last ' + f1(S.V.d.at) + ' m/s.' : f0(S.V.d.x * 100) + ' cm forward.') + ' You feel “thrown forward” because your seat slows down faster than you do. Only the ball, with almost nothing rubbing, kept all its speed.' },
    pods: { ask: S => 'Pod A: ' + num(S.p.fa) + ' N on ' + num(S.p.ma) + ' kg. Pod B: ' + num(S.p.fb) + ' N on ' + num(S.p.mb) + ' kg. In orbit a scale under each would read 0. Which reaches the dock, 20 m away, first?', options: [opt('A', 'Pod A'), opt('B', 'Pod B'), opt('tie', 'Together'), opt('none', 'Neither will move')], about: S => [S.p.fa, S.p.ma, S.p.fb, S.p.mb].join(),
      answer: S => ANSWER(S.p, 'pods'), done: S => S.over, why: S => { const w = ANSWER(S.p, 'pods'), a = num2(S.p.fa / S.p.ma), b = num2(S.p.fb / S.p.mb); return w === 'none' ? 'With no push nothing changes, for ever.' : (S.p.fa === 0) !== (S.p.fb === 0) ? 'The pod with no push never moved. The other did, however small its push: ' + (S.p.fa ? a : b) + ' N for each kilogram still changes its motion, a little every second.' : w === 'tie' ? (Math.abs(S.p.fa / S.p.ma - S.p.fb / S.p.mb) < 1e-9 ? 'Each kilogram got the same push, ' + a + ' N, so both pods gained speed at the same rate.' : 'Almost the same share for each kilogram, ' + a + ' N and ' + b + ' N, so almost together.') : 'Share each push among the kilograms: A gets ' + a + ' N for each, B gets ' + b + ' N. The bigger share wins, not the bigger push. A scale reading of 0 does not mean no mass.'; } },
    sleds: { ask: S => S.p.vary === 'mass' ? 'Every sled is pushed with 400 N. Their masses are ' + five.map(i => big(laneOf(S.p, i).m)).join(', ') + ' kg. When the clock stops at ' + num(S.p.stop) + ' s, seen from above, what line will the five noses make?' : 'The five sleds have ' + five.map(i => S.p['n' + i]).join(', ') + ' motors on, 100 N each. ' + (S.p.src === 'rack' ? 'Each extra motor comes from the rack and adds its 50 kg.' : 'Every sled carries all five motors, so all have 400 kg.') + ' When the clock stops at ' + num(S.p.stop) + ' s, seen from above, what line will the five noses make?' + (S.p.door ? ' In the first run a door blows open beside lane ' + S.p.door + (S.p.rep > 1 ? ', but you do ' + S.p.rep + ' runs and keep the middle one.' : ', and you do only one run.') : ''), options: S => S.p.vary === 'mass' ? [opt('drop', 'A straight falling line'), opt('ease', 'A line that falls, then flattens out'), opt('level', 'A level line'), opt('other', 'Some other shape')] : [opt('line', 'A straight climbing line'), opt('bend', 'A line that climbs less and less'), opt('level', 'A level line'), opt('other', 'Some other shape')], about: S => [S.p.vary, S.p.src, S.p.stop, S.p.door, S.p.rep].concat(five.map(i => S.p['n' + i]), five.map(i => S.p['m' + i])).join(),
      answer: S => { const d = sledsEnd(S.p).map(o => o.mid), a = shapeOf(d); return blownBack(S.p) ? 'other' : S.p.vary === 'mass' ? a === 'level' ? 'level' : a === 'fall' ? easing(d) ? 'ease' : 'drop' : 'other' : ['line', 'bend', 'level'].includes(a) ? a : 'other'; }, done: S => S.over, why: S => { const a = shapeOf(sledsEnd(S.p).map(o => o.mid)); return blownBack(S.p) ? 'Lane ' + S.p.door + ' was blown back, and its nose spoils the shape. ' + (S.p.rep === 2 ? 'Two runs disagree, and you cannot tell which is right. Do a third, and keep the middle one.' : 'One run cannot tell bad luck from a bad plan. Do three runs or more, and keep the middle one.') : S.p.vary === 'mass' ? (a === 'level' ? 'Same push, same mass, same distance.' : 'The same push is shared among more kilograms, so heavier sleds fall behind: twice the mass, half the distance.') : a === 'line' ? 'Only the push was changed. Twice the push, twice the distance: a fair test makes a clear shape.' : a === 'level' ? 'Every lane had the same push and the same mass.' : S.p.src === 'rack' ? 'Each extra motor pushed more but also added 50 kg. Two things changed at once, so the test was not fair. Carry all five motors in every lane.' : 'The shape follows the pushes you chose.'; } },
    gap: { ask: S => big(S.p.gf) + ' N on ' + big(S.p.gm) + ' kg: your sum plants the flag at ' + f1(gapRow(S.p, S.p.gf).want) + ' m. The sled is on ' + (S.p.gw === 'hover' ? 'an air cushion' : WHEEL[S.p.gw]) + '. Where will it really be after 4 s?', options: [opt('past', 'Past the flag'), opt('at', 'At the flag'), opt('short', 'Short of the flag'), opt('still', 'Still at the start')], about: S => [S.p.gf, S.p.gm, S.p.gw].join(),
      answer: S => ANSWER(S.p, 'gap'), done: S => S.over, why: S => ({ at: 'Nothing rubbed, so your sum left nothing out.', short: 'The wheels push backward, and your sum left that out. Try other pushes: is the gap always the same? Then pull the glass sled’s ring until glass and steel agree.', still: 'The wheels can hold back more than the motors push. The net force was zero.' })[ANSWER(S.p, 'gap')] },
    robot: { ask: S => 'A robot will repeat your test from your card alone. The card leaves out ' + cardMiss(S.p) + '. In the robot’s hall a door sometimes blows open during a run. What will its five sleds do?', options: S => [opt('same', 'End on yours'), opt('line', 'Make a straight line, but not on yours'), opt('bend', 'Make a line that bends or has a dent'), opt('far', 'Shoot far past yours')].concat([opt('none', 'Not start at all')]), about: S => CARD.map(k => +S.p[k]).join(''),
      answer: S => ANSWER(S.p, 'robot'), done: S => S.over, why: S => { const w = ANSWER(S.p, 'robot'); return w === 'same' ? 'Seven facts, and a stranger can repeat your test: its sleds sit on yours, within a few centimetres. That is what a report is for.' : w === 'none' ? (S.E.start ? 'With no pushes on the card it used one motor, 100 N, and its wheels can hold back more than that.' : 'It had nothing to go on.') : 'It filled the gap with its own habit, and could not know that it was wrong. Put the missing fact on the card with its gold ring.'; } }
  };

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const is = v => S => S.p.setup === v, R1 = true, KINDS = Object.keys(FLOOR).map(value => ({ value, label: FLOOR[value] }));
  /* the right answers are written first and then spread over the four places */
  const spread = Q => Q.map((q, i) => { const k = [1, 3, 0, 2, 3, 0, 2, 1][i % 8], o = q.options.slice(), a = o.shift(); o.splice(k, 0, a); return Object.assign({}, q, { options: o, answer: k }); });
  const SETUPS = [
    { value: 'rink', label: 'How far will one push take it?', teaches: ['A3.1', 'A3.4'] },
    { value: 'piano', label: 'A grand piano on a rope: draw its forces', teaches: ['A3.2', 'A3.3'] },
    { value: 'cloth', label: 'The tablecloth trick, slowed fifty times', teaches: ['A3.1', 'A3.5'] },
    { value: 'van', label: 'The van stops. What stops you?', teaches: ['A3.5'] },
    { value: 'pods', label: 'Pushing cargo where a scale reads zero', teaches: ['A4.2'] },
    { value: 'sleds', label: 'A graph made of sleds: plan a fair test', teaches: ['A4.1', 'A4.3'] },
    { value: 'gap', label: 'Race your own prediction', teaches: ['A4.4'] },
    { value: 'robot', label: 'The robot that reads only your report', teaches: ['A4.5'] }
  ];
  const HINT = { rink: 'Gold rings: pull the stone back, tap a floor to change it', piano: 'Gold rings: stretch the three forces', cloth: 'Gold rings: the pull, the glass’s place', van: 'Gold rings: the van’s speed, and the belt', pods: 'Gold rings: the two pushes', sleds: 'Gold rings: motors or mass in each lane', gap: 'Gold rings: the push, and the hidden force', robot: S => S.nar ? 'Switch the facts on and off below' : 'Gold rings: tap a fact on or off the card' };
  /* a control that moves in whole steps shows whole numbers */
  const WHOLE = C => C.map(c => Object.assign({}, c, { items: c.items.map(i => i.step >= 1 && !i.fmt && i.step % 1 === 0 ? Object.assign({}, i, { fmt: big }) : i) }));
  L.register({
    id: 'g8a-newton-bench', grade: 8, unit: '8A', topics: ['A3', 'A4'], subject: 'physics', name: 'Newton’s Laws Bench', chapter: 'Motion, Forces and Collisions',
    exams: ['NGSS MS-PS2-1', 'NGSS MS-PS2-2', 'CAST'], weight: 'Unit anchor', is3D: true, bloom: false, autoplay: true,
    stageHint: S => { const h = HINT[S.p.setup]; return (typeof h === 'function' ? h(S) : h) + ' · drag to turn'; }, predict: PREDICT, plain: S => PLAIN[S.p.setup],
    lede: 'What does a force really do? Lay a floor so smooth that a stone <b>never stops</b>. Hang a <b>grand piano</b> on a rope beside a glass one that obeys your drawing. Pull a <b>tablecloth</b> from under a dinner, fifty times slower than life. Brake a <b>test van</b> and see who stops. Shove cargo <b>in orbit</b>. Then run one investigation from plan to report: five sleds that <b>become the graph</b>, a sum that races the real thing, and a <b>robot</b> that knows only what you wrote down.',
    params: preset({}),
    presets: [
      { name: 'Ice, then an air cushion', params: preset({}) },
      { name: 'All wood', params: preset({ t1: 'wood', t2: 'wood', t3: 'wood', t4: 'wood', t5: 'wood', t6: 'wood', rv: 4 }) },
      { name: 'All ice', params: preset({ t3: 'ice', t4: 'ice', t5: 'ice', t6: 'ice' }) },
      { name: 'Concrete first', params: preset({ t1: 'concrete' }) },
      { name: 'Twice the stone', params: preset({ rm: 40, t3: 'ice', t4: 'ice', t5: 'ice', t6: 'ice' }) },
      { name: 'Lift it steadily', params: preset({ setup: 'piano' }) },
      { name: 'Just hang there', params: preset({ setup: 'piano', pv: 0 }) },
      { name: 'Lower it steadily', params: preset({ setup: 'piano', pv: -2 }) },
      { name: 'Snatch the rope', params: preset({ setup: 'piano', pv: 3, ps: 0.5 }) },
      { name: 'A drawing with a “force of motion”', params: preset({ setup: 'piano', dt: 4900, df: 800 }) },
      { name: 'A clean pull', params: preset({ setup: 'cloth' }) },
      { name: 'Too timid', params: preset({ setup: 'cloth', cv: 1.2 }) },
      { name: 'Full wine glasses, rough linen', params: preset({ setup: 'cloth', cm: 'linen', cg: 'wine', cfull: true, cv: 2, ce: 0.3 }) },
      { name: 'The same pull, full glasses', params: preset({ setup: 'cloth', cfull: true }) },
      { name: 'Silk and candlesticks', params: preset({ setup: 'cloth', cm: 'silk', cg: 'candle' }) },
      { name: 'Braking with no belt', params: preset({ setup: 'van' }) },
      { name: 'The same stop, belt on', params: preset({ setup: 'van', belt: true }) },
      { name: 'A gentle stop, no belt', params: preset({ setup: 'van', sa: 2.5 }) },
      { name: 'Twice the push, twice the mass', params: preset({ setup: 'pods' }) },
      { name: 'Same mass, twice the push', params: preset({ setup: 'pods', mb: 100 }) },
      { name: 'Same push, twice the mass', params: preset({ setup: 'pods', fb: 100 }) },
      { name: 'A truckload, and one finger', params: preset({ setup: 'pods', fa: 10, ma: 800, fb: 0, mb: 50 }) },
      { name: 'Motors from the rack', params: preset({ setup: 'sleds' }) },
      { name: 'All five aboard, some switched on', params: preset({ setup: 'sleds', src: 'aboard' }) },
      { name: 'Now change only the mass', params: preset({ setup: 'sleds', vary: 'mass' }) },
      { name: 'A door blows open: one run', params: preset({ setup: 'sleds', src: 'aboard', door: 3 }) },
      { name: 'The same door, three runs', params: preset({ setup: 'sleds', src: 'aboard', door: 3, rep: 3 }) },
      { name: 'Soft wheels', params: preset({ setup: 'gap' }) },
      { name: 'Hovering', params: preset({ setup: 'gap', gw: 'hover' }) },
      { name: 'Flat tyres, a small push', params: preset({ setup: 'gap', gw: 'flat', gf: 100 }) },
      { name: 'The wheels counted in', params: preset({ setup: 'gap', hid: 78 }) },
      { name: 'You forgot the mass', params: preset({ setup: 'robot' }) },
      { name: 'You forgot the unit', params: preset({ setup: 'robot', r_mass: true, r_unit: false }) },
      { name: 'You forgot “same mass”', params: preset({ setup: 'robot', r_mass: true, r_same: false }) },
      { name: 'Everything written down', params: preset({ setup: 'robot', r_mass: true, claim: 2 }) },
      { name: 'An empty card', params: preset({ setup: 'robot', r_same: false, r_force: false, r_unit: false, r_stop: false, r_surf: false, r_runs: false }) }
    ],
    controls: WHOLE([
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: R1, rebuild: true, options: SETUPS }] },
      { group: 'The stone', when: is('rink'), items: [{ key: 'rv', label: 'Let go at', min: 0, max: 4, step: 0.1, unit: 'm/s', restructure: R1, fmt: num }, { key: 'rm', label: 'Mass', min: 10, max: 40, step: 5, unit: 'kg', restructure: R1 }] },
      { group: 'The floor, 5 m at a time', when: is('rink'), items: [1, 2, 3, 4, 5, 6].map(i => ({ key: 't' + i, type: 'select', label: (i - 1) * 5 + ' to ' + i * 5 + ' m', restructure: R1, options: KINDS })) },
      { group: 'The winch', when: is('piano'), items: [{ key: 'pv', label: 'Steady speed, up is +', min: -3, max: 3, step: 0.5, unit: 'm/s', restructure: R1, fmt: num }, { key: 'ps', label: 'Time to reach it', min: 0.5, max: 5, step: 0.1, unit: 's', restructure: R1, fmt: num }] },
      { group: 'Your drawing of the forces', when: is('piano'), items: [{ key: 'dt', label: 'Rope, upward', min: 0, max: 6000, step: 100, unit: 'N' }, { key: 'dw', label: 'Weight, downward', min: 0, max: 6000, step: 100, unit: 'N' }, { key: 'df', label: 'A “force of motion”', min: -2000, max: 2000, step: 100, unit: 'N' }] },
      { group: 'The pull', when: is('cloth'), items: [{ key: 'cv', label: 'Cloth speed', min: 0.5, max: 6, step: 0.1, unit: 'm/s', restructure: R1, fmt: num }, { key: 'cm', type: 'select', label: 'Cloth', restructure: R1, options: [{ value: 'silk', label: 'silk, slippery' }, { value: 'cotton', label: 'cotton' }, { value: 'linen', label: 'rough linen' }] }] },
      { group: 'On the table', when: is('cloth'), items: [{ key: 'cg', type: 'select', label: 'Three', restructure: R1, options: [{ value: 'tumbler', label: 'tumblers' }, { value: 'wine', label: 'wine glasses' }, { value: 'candle', label: 'candlesticks' }] }, { key: 'cfull', type: 'toggle', label: 'Filled', restructure: R1, when: S => S.p.cg !== 'candle' }, { key: 'ce', label: 'Cloth still to pass under them', min: 0.1, max: 0.5, step: 0.02, unit: 'm', restructure: R1, fmt: v => v.toFixed(2) }] },
      { group: 'The test van', when: is('van'), items: [{ key: 'sv', label: 'Speed', min: 5, max: 15, step: 1, unit: 'm/s', restructure: R1 }, { key: 'sa', label: 'Brakes take off, each second', min: 1, max: 9, step: 0.5, unit: 'm/s', restructure: R1, fmt: num }, { key: 'belt', type: 'toggle', label: 'Belt on the dummy', restructure: R1 }] },
      { group: 'Pod A', when: is('pods'), items: [{ key: 'fa', label: 'Push', min: 0, max: 400, step: 10, unit: 'N', restructure: R1 }, { key: 'ma', label: 'Mass', min: 50, max: 800, step: 50, unit: 'kg', restructure: R1 }] },
      { group: 'Pod B', when: is('pods'), items: [{ key: 'fb', label: 'Push', min: 0, max: 400, step: 10, unit: 'N', restructure: R1 }, { key: 'mb', label: 'Mass', min: 50, max: 800, step: 50, unit: 'kg', restructure: R1 }] },
      { group: 'Your plan', when: is('sleds'), items: [{ key: 'vary', type: 'select', label: 'Change', restructure: R1, options: [{ value: 'force', label: 'the push' }, { value: 'mass', label: 'the mass' }] }, { key: 'src', type: 'select', label: 'Extra motors', restructure: R1, when: S => S.p.vary === 'force', options: [{ value: 'rack', label: 'come from the rack' }, { value: 'aboard', label: 'already ride along, switched off' }] }, { key: 'stop', label: 'Clock stops at', min: 2, max: 5, step: 0.5, unit: 's', restructure: R1, fmt: num }, { key: 'rep', label: 'Runs', min: 1, max: 5, step: 1, unit: '', restructure: R1 }, { key: 'door', type: 'select', label: 'A door blows open in the first run', restructure: R1, options: [{ value: 0, label: 'no' }, { value: 1, label: 'lane 1' }, { value: 3, label: 'lane 3' }, { value: 5, label: 'lane 5' }] }] },
      { group: 'Motors on, in each lane', when: S => S.p.setup === 'sleds' && S.p.vary === 'force', items: five.map(i => ({ key: 'n' + i, label: 'Lane ' + i, min: 1, max: 5, step: 1, unit: '', restructure: R1 })) },
      { group: 'Mass in each lane', when: S => S.p.setup === 'sleds' && S.p.vary === 'mass', items: five.map(i => ({ key: 'm' + i, label: 'Lane ' + i, min: 350, max: 1600, step: 50, unit: 'kg', restructure: R1 })) },
      { group: 'The real sled', when: is('gap'), items: [{ key: 'gf', label: 'Motors push', min: 100, max: 500, step: 100, unit: 'N', restructure: R1 }, { key: 'gm', label: 'Mass', min: 200, max: 800, step: 50, unit: 'kg', restructure: R1 }, { key: 'gw', type: 'select', label: 'It rides on', restructure: R1, options: [{ value: 'hover', label: 'an air cushion' }, { value: 'hard', label: 'hard wheels' }, { value: 'soft', label: 'soft wheels' }, { value: 'flat', label: 'flat tyres' }] }] },
      { group: 'The glass sled', when: is('gap'), items: [{ key: 'hid', label: 'Hidden force you suspect', min: 0, max: 400, step: 2, unit: 'N', restructure: R1 }] },
      { group: 'Facts on your card', when: is('robot'), items: CARD.map(key => ({ key, type: 'toggle', label: CARDSAY[key], restructure: R1 })) },
      { group: 'Your claim', when: is('robot'), items: [{ key: 'claim', type: 'select', label: 'I claim', options: CLAIMS.map(c => ({ value: c.id, label: c.say })) }] }
    ]),
    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ rink: 'Speed along the floor', piano: 'The rope’s dial', cloth: 'How fast the glass gets', van: 'Velocity, seen from the road', pods: 'The race', sleds: 'Your results', gap: 'Sums and measurements', robot: 'Two sets of results' })[S.p.setup], draw: plot1 },
      { title: S => ({ rink: 'How hard each floor pushes back', piano: 'Velocity of the piano', cloth: 'Every speed of pull', van: 'Sliding forward inside the van', pods: 'The push, shared out', sleds: 'What each lane carries', gap: 'The gap', robot: 'How far off the copy is' })[S.p.setup], draw: plot2 }
    ],
    readouts, equation, eqNote: EQ_NOTE,
    problems: [
      { source: 'NGSS MS-PS2-2 · no net force', params: preset({ t3: 'ice', t4: 'ice', t5: 'ice', t6: 'ice' }), q: 'On ice, a stone moving at 2.0 m/s loses about 0.1 m/s every second. How many seconds until it stops?', predict: { label: 'Time to stop', unit: 's', tol: 0.03 }, measure: S => S.p.rv / rinkSlow(S.p, 0), working: '2.0 ÷ 0.1 = <b>20 s</b>. On the air cushion it loses nothing each second, so it never stops there.' },
      { source: 'CAST pattern · balanced forces', params: preset({ setup: 'piano' }), q: 'A 500 kg piano rises at a steady 2 m/s. Earth pulls on each kilogram with 9.8 N. How hard does the rope pull?', predict: { label: 'Pull of the rope', unit: 'N', tol: 0.02 }, measure: () => PIANO.W, working: '500 × 9.8 = <b>4,900 N</b>. Its velocity is steady, so the forces are balanced: the rope pulls exactly as hard as Earth does.' },
      { source: 'CAST pattern · net force', params: preset({ setup: 'piano', pv: 2, ps: 2 }), q: 'The piano’s weight is 4,900 N. For two seconds the rope pulls up with 5,400 N. What is the net force, upward?', predict: { label: 'Net force', unit: 'N', tol: 0.03 }, measure: S => pianoPull(S.p.pv / S.p.ps) - PIANO.W, working: '5,400 − 4,900 = <b>500 N</b> upward. Shared among 500 kg that is 1 N for each kilogram, so it gains 1 m/s each second.' },
      { source: 'CAST pattern · a short push', params: preset({ setup: 'cloth' }), q: 'The cloth gives the tumbler 2.9 m/s for each second it touches. It touches for 0.14 s. What speed does the tumbler reach?', predict: { label: 'Speed', unit: 'm/s', tol: 0.05 }, measure: S => clothEnd(S.p).vOut, working: '2.9 × 0.14 = <b>0.41 m/s</b>. The cloth went 3 m/s. There was a force on the glass, but not for long.' },
      { source: 'CAST pattern · inertia in a vehicle', params: preset({ setup: 'van' }), q: 'A van brakes and loses 7 m/s each second. Its dummy wears no belt, and the seat takes only 2.9 m/s from it each second. After half a second of braking, how much faster is the dummy than the van?', predict: { label: 'Faster by', unit: 'm/s', tol: 0.04 }, measure: S => (S.p.sa - RIDE.mu * G) * 0.5, working: 'The van has lost 7 × 0.5 = 3.5 m/s, the dummy 2.9 × 0.5 = 1.45 m/s. 3.5 − 1.45 = <b>2.05 m/s</b>. Nobody pushed the dummy: the van slowed under it.' },
      { source: 'NGSS MS-PS2-2 · force, mass and change in motion', params: preset({ setup: 'pods', fa: 300, ma: 150 }), q: 'In orbit, 300 N pushes a pod of 150 kg. How much velocity does it gain each second?', predict: { label: 'Gains', unit: 'm/s each second', tol: 0.01 }, measure: S => podsEnd(S.p).a.a, working: '300 ÷ 150 = <b>2 m/s</b> each second.' },
      { source: 'CAST pattern · weighing without weight', params: preset({ setup: 'pods', fb: 150, mb: 300 }), q: 'A mystery pod is pushed with 150 N and gains 0.5 m/s each second. What is its mass?', predict: { label: 'Mass', unit: 'kg', tol: 0.01 }, measure: S => S.p.fb / podsEnd(S.p).b.a, working: 'Mass = push ÷ velocity gained each second = 150 ÷ 0.5 = <b>300 kg</b>. Space crews measure their own mass this way.' },
      { source: 'NGSS MS-PS2-2 · repeated runs', params: preset({ setup: 'sleds', src: 'aboard', door: 3, rep: 3 }), q: 'Three runs of lane 3 stop at about 5.2, 6.0 and 6.0 m. The log says “door open” beside the first. Which distance would you keep?', predict: { label: 'Keep', unit: 'm', tol: 0.03 }, measure: S => sledsEnd(S.p)[2].good, working: 'Leave out the 5.2, with the reason written down, and keep <b>6.0 m</b>. A result may be rejected for a cause you can name, never because it looks wrong.' },
      { source: 'CAST pattern · prediction and data', params: preset({ setup: 'gap', gm: 400, gf: 300 }), q: 'Your motors push with 300 N, and the wheels push back with 78 N. The sled has 400 kg. How much velocity does it gain each second?', predict: { label: 'Gains', unit: 'm/s each second', tol: 0.02 }, measure: S => (S.p.gf - gapHidden(S.p)) / S.p.gm, working: 'Net force 300 − 78 = 222 N. 222 ÷ 400 = <b>0.555 m/s</b> each second, not the 0.75 of the first sum.' },
      { source: 'NGSS MS-PS2-2 · using your claim', params: preset({ setup: 'robot', r_mass: true, claim: 2 }), q: 'In your test each extra 100 N adds 2 m to the distance in 4 s. The pushes were 100 to 500 N. How far would 350 N take the 400 kg sled?', predict: { label: 'Distance', unit: 'm', tol: 0.03 }, measure: () => SUM.from(350 / SLED.all, 4), working: '100 N gives 2 m, so 350 N gives 3.5 × 2 = <b>7 m</b>. A good claim lets you predict a case you never tried.' }
    ],
    walkthrough: [
      { title: 'Which arrow pushes it on?', ask: 'The hand has let go and the stone is sliding over ice. Is any arrow pushing it forward?', reveal: 'None. The only force along the floor is friction, and it points <b>back</b>. The stone moves on because nothing has stopped it yet. Keeping its motion is called <b>inertia</b>.', params: preset({}) },
      { title: 'Twice the stone', ask: 'This stone has 40 kg, twice as much. On all this ice, will it stop sooner, later, or in the same place?', reveal: 'In the same place, about 20 m. The ice pushes back twice as hard, but there is twice the mass to slow.', params: preset({ rm: 40, t3: 'ice', t4: 'ice', t5: 'ice', t6: 'ice' }) },
      { title: 'A “force of motion”?', ask: 'This drawing has the right rope and the right weight, plus an arrow called “force of motion”. The real piano rises steadily. What will the glass piano do?', reveal: 'It leaves the real one and goes up faster and faster. An extra arrow means a net force, and a net force changes the velocity. A steady speed needs no arrow of its own.', params: preset({ setup: 'piano', dt: 4900, df: 800 }) },
      { title: 'Going down steadily', ask: 'The piano sinks at a steady 2 m/s. Which is longer now, the rope’s arrow or the weight’s?', reveal: 'Neither. The velocity is steady, so the forces are balanced, just as when it hangs still. They differ only while the speed is changing.', params: preset({ setup: 'piano', pv: -2 }) },
      { title: 'Fill the glasses', ask: 'Full tumblers this time, nearly twice as heavy. Will they slide less than empty ones?', reveal: 'No, just as far. The heavier glass is gripped harder by the cloth, but it is also harder to get moving, and the two cancel. Shake a ketchup bottle down and stop it: the ketchup keeps going, by the same law.', params: preset({ setup: 'cloth', cfull: true }) },
      { title: 'What does the belt do?', ask: 'The same van, the same brakes, and now the dummy wears its belt. What does the belt change: does it hold back a push from behind?', reveal: 'There is no push from behind. The belt gives the backward pull that the seat cannot, so the dummy slows down <b>with</b> the van. The ball on its shelf shows what happens without it. A headrest does the same job when a car is hit from behind.', params: preset({ setup: 'van', belt: true }) },
      { title: 'Double the mass', ask: 'Both pods get 100 N. B has twice the mass. How will its gain in speed compare?', reveal: 'Half as much each second. The same push is shared among twice as many kilograms.', params: preset({ setup: 'pods', fb: 100 }) },
      { title: 'Mend the plan', ask: 'Now every sled carries all five motors, and only some are switched on. Why is this plan better?', reveal: 'Every lane has 400 kg, so only the push changes. The noses make a straight line: twice the push, twice the distance. That is a <b>fair test</b>.', params: preset({ setup: 'sleds', src: 'aboard' }) },
      { title: 'Is the sum wrong?', ask: 'The real sled stops short of your flag. Is “push ÷ mass” wrong?', reveal: 'No. It works when you use the <b>net</b> force. Run all five pushes: the gap is about 1.6 m every time, give or take a few centimetres. A gap that never changes has a cause, and here it is the wheels.', params: preset({ setup: 'gap' }) },
      { title: 'What did you forget?', ask: 'The card says 100, 200, 300, 400, 500, but not of what. What will the robot do?', reveal: 'It reads pounds. A pound of force is 4.45 newtons, so its sleds shoot far past yours. A number without its unit is not a fact.', params: preset({ setup: 'robot', r_mass: true, r_unit: false }) }
    ],
    quiz: spread([
      { q: 'A puck glides on perfect ice at 3 m/s. The force needed to keep it at 3 m/s is', options: ['none', 'a small steady one', 'its weight', 'more the longer it glides'], answer: 0, why: 'With no friction nothing changes its motion. A force is needed only to change velocity.' },
      { q: 'A parachutist falls at a steady 5 m/s. The forces are', options: ['balanced', 'bigger downward', 'bigger upward', 'all zero'], answer: 0, why: 'Steady velocity means no net force: air pushes up as hard as Earth pulls down.' },
      { q: 'Which arrow does not belong on the free-body diagram of a rolling ball?', options: ['the force of its motion', 'its weight', 'the push of the floor', 'friction'], answer: 0, why: 'Every force on a diagram is the push or pull of some other thing. Motion is not a thing that pushes.' },
      { q: 'A bus stops suddenly and you lurch forward. What pushed you forward?', options: ['nothing: you kept your motion while the bus slowed', 'the brakes', 'the seat', 'the force of motion'], answer: 0, why: 'That is inertia. Your feet slowed with the bus; the rest of you tended to keep going.' },
      { q: 'You double the push and double the mass. The velocity gained each second is', options: ['the same', 'doubled', 'four times as big', 'halved'], answer: 0, why: 'Each kilogram still gets the same share of the push.' },
      { q: 'You want to test how mass changes the motion. What must stay the same?', options: ['the push', 'the mass', 'the result', 'nothing'], answer: 0, why: 'Change one thing at a time, or you cannot tell which one made the difference.' },
      { q: 'Every measured distance is 1.6 m shorter than predicted. The best reading is', options: ['a steady force was left out of the sum', 'bad luck', 'the law is wrong', 'the ruler should be changed to fit'], answer: 0, why: 'Chance scatters both ways. A steady gap has a cause you can look for.' },
      { q: 'Which is a claim that others can check?', options: ['With 400 kg, each extra 100 N adds 0.25 m/s every second', 'Bigger motors are better', 'It worked', 'The third sled was fast'], answer: 0, why: 'It gives the numbers, the units and what was kept the same.' }
    ]),
    notes: '<p><b>The First Law.</b> A thing at rest stays at rest, and a moving thing keeps its velocity, unless a net force acts on it. Things around us stop because friction pushes back on them.</p><p><b>Inertia every day.</b> When a car brakes, you go on at your old speed until a belt slows you. When it is hit from behind, the headrest takes your head along. Loads on a truck are tied down for the same reason.</p><p><b>Balanced forces</b> add up to nothing. They go with standing still <i>and</i> with moving at a steady velocity.</p><p><b>The Second Law: force, mass and motion.</b> The velocity gained each second is the net force shared among the kilograms: more push, more change; more mass, less change.</p><p><b>A fair test</b> changes one thing, measures one thing and keeps the rest the same. Repeat it, reject a run only for a reason you can name, and write down everything a stranger would need, units too.</p>' +
      '<div class="pyq"><em>Misconception to catch</em> “A moving thing needs a force to keep it moving.” It needs one only to <b>change</b> its motion. On the diagram of something moving steadily there is no arrow for “the force of its motion”, because no thing is pushing it.</div>'
  });

  L.models = L.models || {};
  L.models['g8a-newton-bench'] = { G, LBF, SUM, RINK, rinkSlow, rinkStart, rinkStep, rinkEnd, PIANO, pianoPull, pianoDraw, pianoStart, pianoStep, pianoSnaps, pianoGentlest, CLOTH, glassOf, edgeOf, clothSlowest, clothStart, clothStep, clothEnd, RIDE, rideStart, rideStep, rideSays, rideTime, PODS, podTime, podsStart, podsStep, podsEnd, SLED, laneOf, gusted, sledsStart, sledsStep, sledsEnd, sledsFair, shapeOf, blownBack, GAP, gapHidden, gapRow, gapTable, gapMatch, gapStart, gapStep, CARD, ROBOT, CLAIMS, robotPlan, robotAt, robotStart, robotStep, robotEnd, ANSWER, PREDICT, P0 };
})(window.InsightLab);
