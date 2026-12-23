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
     PIANO — 480 kg on a rope. The winch changes the rope's speed steadily over ps seconds
     ============================================================ */
  const PIANO = {
    m: 480, rope: 6000,                                         // kg (makers' sheets print 450 to 500); N, the rope's limit (estimate)
    hold: 1, top: 20, low: -13, mats: -15, ease: 1              // s of hanging still first; m from the start: highest and lowest stop, top of the mats; m/s lost each second at a stop
  };
  PIANO.W = PIANO.m * G;                                        // 4,709 N
  const pianoPull = a => Math.max(0, PIANO.m * (G + a));         // the rope's pull while the piano gains a m/s each second
  /* the student's drawing: the net force on it, what a real 480 kg would then do, and what is wrong with it */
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
        else if (stop) { a = -way * K.v * K.v / (2 * gap); if (Math.abs(a * h) >= Math.abs(K.v)) a = -K.v / h; K.phase = 'slow'; }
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
        if (C.tilt >= Math.PI / 2) { C.tilt = Math.PI / 2; C.w = 0; C.down = true; }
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
  function shapeOf(d) {
    /* what five noses in a row make: level (all within 0.15 m), line (climbs, and no nose is farther than 4 % of the climb from
       the straight line between first and last), bend (climbs less and less), steep (climbs more and more), fall, or mixed */
    const lo = Math.min(...d), hi = Math.max(...d), all = d[4] - d[0];
    if (hi - lo < 0.15) return 'level';
    const off = d.map((x, i) => x - (d[0] + all * i / 4)), worst = Math.max(...off.map(Math.abs)), up = d.every((x, i) => !i || x >= d[i - 1] - 0.05), dn = d.every((x, i) => !i || x <= d[i - 1] + 0.05);
    if (dn) return 'fall';
    if (!up) return 'mixed';
    if (worst <= 0.04 * all) return 'line';
    return off.every(x => x > -0.04 * all) ? 'bend' : off.every(x => x < 0.04 * all) ? 'steep' : 'mixed';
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
    { id: 1, say: 'A bigger motor makes a sled faster.', ok: false, why: 'true, but how much? No one can check it' },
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
    cloth(p) { const o = clothEnd(p).out; return o === 'off' ? 'leave' : o; },       // leave | fall | stand | still (never: the cloth always drags it a little)
    pods(p) {                                                   // A | B | tie (within 1 % of the time) | none (neither is pushed)
      const e = podsEnd(p), a = e.a.t, b = e.b.t;
      return a === Infinity && b === Infinity ? 'none' : Math.abs(a - b) <= 0.01 * Math.min(a, b) ? 'tie' : a < b ? 'A' : 'B';
    },
    sleds: p => shapeOf([1, 2, 3, 4, 5].map(i => { const o = laneOf(p, i); return SUM.from(o.F / o.m, p.stop); })),    // the plan itself, chance and gust left out
    gap(p) {                                                    // past (never) | at (within 10 cm) | short | still
      const r = gapRow(p, p.gf); return r.stuck ? 'still' : r.gap <= 0.1 ? 'at' : 'short';
    },
    robot(p) {                                                  // none = does not start | same (every nose within 0.2 m) | line | bend
      const e = robotEnd(p); if (!e.start) return 'none';
      return e.worst <= 0.2 ? 'same' : e.shape === 'line' || e.shape === 'level' ? 'line' : 'bend';
    }
  };
  function ANSWER(p, which) {
    const w = which || p.setup;
    if (w) return ANS[w](p);
    const all = {}; for (const k of Object.keys(ANS)) all[k] = ANS[k](p);
    return all;
  }

  const MODEL = { G, LBF, SUM, RINK, rinkSlow, rinkStart, rinkStep, rinkEnd, PIANO, pianoPull, pianoDraw, pianoStart, pianoStep, pianoSnaps, pianoGentlest, CLOTH, glassOf, edgeOf, clothSlowest, clothStart, clothStep, clothEnd, PODS, podTime, podsStart, podsStep, podsEnd, SLED, laneOf, gusted, sledsStart, sledsStep, sledsEnd, sledsFair, shapeOf, GAP, gapHidden, gapRow, gapTable, gapMatch, gapStart, gapStep, CARD, ROBOT, CLAIMS, robotPlan, robotAt, robotStart, robotStep, robotEnd, ANSWER };
