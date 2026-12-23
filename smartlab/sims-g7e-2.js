/* ============================================================
   GRADE 7 · UNIT E · EARTH'S MATERIALS AND MOVING PLATES
   7E-2  The Stream Table
   (E2.1 Physical weathering; E2.2 Chemical weathering; E2.3 Agents of
    erosion; E2.4 Where sediment ends up; E2.5 Soil formation)

   One question, asked five times: where did the rock go?
     physical   two cracked boulders and a winter. Cold comes down from the
                top by conduction, water in the crack freezes, swells by 9 %
                and pushes; the crack keeps part of each opening.
     chemical   a hill of limestone, granite or sandstone with cracks sawn
                where the student likes. Rain, made sourer by the soil,
                dissolves the walls; the spring carries the rock away, and a
                cup of it is dried on a hot plate.
     agents     a river, a wind and a glacier with the same five loads.
     deposit    a sand table with a real height map: water finds its own way
                down the student's groove, picks up and drops gravel, sand and
                mud; a knife cuts the delta open.
     soil       two strips of one hillside, wild and farmed; a spade opens a
                pit anywhere.
   The same five sizes have the same colours in every set-up: mud blue-grey,
   sand yellow, gravel red, cobbles brown, boulders pale granite.
   Registration and every model load without a page (the tests run them in a
   bare VM); only the drawing uses window.GL3, A3_7E (a3-g7e.js) and KITMS.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
  const kit = () => window.KITMS, lerp = (a, b, t) => a + (b - a) * t;
  const fmtN = (v, d) => v.toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  const GRAIN = { mud: '#7F93A8', sand: '#E8C45C', gravel: '#C8503C', cobbles: '#9A6A44', boulder: '#D8CFC4' };
/* 7E-2 THE STREAM TABLE: the physics alone. Plain ES2020, no drawing, deterministic.
   SI inside, UI units in the parameter objects. "estimate" marks a number with no source found. */
const M2 = (function () { 'use strict';
  const YR = 3.156e7, DAY = 86400, G = 9.81;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* ================= 1. PHYSICAL =================
     A boulder 1.5 m across, already cracked: 40 cm deep and 3 mm wide at the mouth. An old hairline comes up from below to 65 cm
     under the top (assumed), so the boulder falls apart when the crack gets there, or sooner if the push beats the rock at the tip. Depth grid: 30 cells of 5 cm, top to bottom.
     Cold and warmth come in from the top by conduction, so the water freezes from the top down. */
  const phy = (function () {
    const N = 30, DZ = 0.05, TALL = 1.5, DEEP0 = 0.4, JOIN = 0.65, WIDE0 = 0.003;          // 3 mm mouth (the granite test of Jia, Leith & Krautblatter 2017 used 4 mm)
    // e: stiffness Pa. k: toughness, Pa m^0.5 (a crack runs when 1.12 to 3 x push x root(pi x depth) reaches it). rho kg/m3. pull: strength of whole rock, MPa.
    // granite 2.5 measured on Adelaide black granite, 1 to 2.5 usual; whole granite pulls apart at 6 to 11 MPa. Sandstone values: estimate.
    const ROCK = { granite: { e: 50e9, k: 2.0e6, rho: 2650, pull: 9, cond: 2.8 }, sandstone: { e: 18e9, k: 0.65e6, rho: 2300, pull: 3, cond: 2.6 } };
    const CRHO = 2.2e6;                                        // J/m3 K, rock
    const LAT = 3.34e8, SIDE = 0.7;                            // J/m3 of water to freeze it; metres of rock, both sides together, that share the heat of the crack (heat goes about 0.4 m in half a day)
    const SWELL = 0.09;                                        // ice needs 1.09 times the room of water
    const TRAP = 0.38;                                         // share of the swelling that really wedges; the rest squeezes up and out: estimate
    const KEEP = 0.4;                                         // share of each opening that stays (grit and shifted walls): estimate
    const EASE = 1.5 * DAY;                                    // ice creeps and the push fades in about half a day: estimate
    const CREEP = 0.13 / DAY, POW = 8;                        // slow growth of a crack below its breaking push, m/s at the limit: estimate
    const ROOT = 0.45e6, GROW = 0.2e-3 / YR, THREAD = 0.001;    // a root 1 mm thick at first. ROOT RATE: thickens 0.2 mm a year when warm (rings 0.1 mm wide, a small tree on bare rock): estimate; pushes up to about 0.45 MPa: estimate
    const shape = a => 1.12 + a * (-0.231 + a * (10.55 + a * (-21.72 + a * 30.39)));   // edge crack in a block of finite size (Tada, Paris & Irwin)
    const MASS = R => R.rho * 4 / 3 * Math.PI * 0.75 ** 3;
    function start(p) {
      const R = ROCK[p.rock] || ROCK.granite, B = { rock: ROCK[p.rock] ? p.rock : 'granite', agent: p.agent || 'water', topup: !!p.topup, fill: clamp(p.fill, 0, 100) / 100, t: 0,
        T: new Float64Array(N).fill(4), ice: new Float64Array(N), z: new Float64Array(N), width: new Float64Array(N), depth: DEEP0, open: WIDE0, open0: WIDE0,
        eased: 0, peak: 0, turns: 0, cold: false, best: 0, split: false, day: null, mass: MASS(R), root: p.agent === 'root' ? THREAD : 0, warm: 0, push: 0, pressure: 0, strongest: 0,
        pushes: 0, pushSum: 0, lo: 0, idle: 0, why: '', lastWhy: '', most: 0, least: 1, hi: 0, low: 1, wasOpen: WIDE0 };
      for (let i = 0; i < N; i++) B.z[i] = (i + 0.5) * DZ;
      B.vol = room(B, B.open) * B.fill; tell(B, 0); return B;
    }
    const room = (B, w) => w * B.depth * 2 / 3;                // m3 per metre of crack: width falls as root(1 - z/depth)
    const need = B => { const R = ROCK[B.rock]; return R.k / (shape(Math.min(0.95, B.depth / TALL)) * Math.sqrt(Math.PI * B.depth)); };   // Pa
    const give = B => 5.8 * B.depth / ROCK[B.rock].e / (1 - Math.min(0.9, B.depth / TALL));                                               // m of mouth opening per Pa
    const airT = (h, t) => { const hi = Math.max(h.day, h.night), lo = Math.min(h.day, h.night); return (hi + lo) / 2 + (hi - lo) / 2 * Math.sin(2 * Math.PI * (t / DAY - 0.25)); };   // coldest at midnight
    function step(B, h, dtDays) {
      let left = Math.max(0, dtDays) * DAY; const R = ROCK[B.rock], K = R.cond, r = K / (DZ * DZ);
      while (left > 1e-6) {
        const dt = Math.min(left, 600); left -= dt; B.t += dt; const Ts = airT(h, B.t), T = B.T, w = B.open + B.push;
        // water lies in the bottom of the crack: find its top level
        const level = topOf(B, w); B.level = level; let vi = 0, vw = 0, prev = Ts, prevG = 2 * r;
        for (let i = 0; i < N; i++) {                          // conduction, each cell keeps its own heat book
          const Ti = T[i], up = i ? r * (prev - Ti) : 2 * r * (Ts - Ti), dn = i < N - 1 ? r * (T[i + 1] - Ti) : 0; prev = Ti;
          const wc = B.split || B.agent === 'root' ? 0 : cellWater(B, i, w, level), heat = (up + dn) * dt; let Tn = Ti, ic = B.ice[i];
          const L = LAT * wc / (DZ * SIDE);                    // J per m3 of rock to freeze this cell's water
          if (L <= 0) { Tn = Ti + heat / CRHO; ic = Ti < 0 && B.agent === 'water' ? ic * 0 : 0; }
          else {
            let e = CRHO * Ti - ic * L + heat; if (e >= 0) { ic = 0; Tn = e / CRHO; } else if (e <= -L) { ic = 1; Tn = (e + L) / CRHO; } else { ic = -e / L; Tn = 0; }
          }
          T[i] = Tn; B.ice[i] = ic; vi += wc * ic; vw += wc;
        }
        if (B.split) continue;                                 // broken: every count stands still
        B.frozen = vw > 0 ? vi / vw : 0; const cell1 = B.frozen; if (vw > 0) { if (B.cold) B.hi = Math.max(B.hi, cell1); else { B.lo = Math.min(B.lo, cell1); B.hi = Math.max(B.lo, cell1); } B.most = Math.max(B.most, cell1); if (cell1 > 0.15) B.icy = true; else if (cell1 < 0.02 && B.icy) { B.icy = false; B.melts = (B.melts || 0) + 1; } if (B.cold || B.turns) B.least = Math.min(B.least, B.cold ? 1 : cell1); }
        // a turn: ice grows by 15 points at least, then at least that much (and 40 % of it) melts again
        if (B.cold) { B.best = Math.max(B.best, cell1); if (cell1 < B.best - Math.max(0.15, 0.4 * B.best)) { B.cold = false; B.turns++; B.best = cell1; closeTurn(B, false); } } else { B.best = Math.min(B.best, cell1); if (cell1 > B.best + 0.15) { B.cold = true; B.best = cell1; } }
        let p = 0;
        if (B.agent === 'root') { if (T[2] > 5) { B.warm += dt; B.root = Math.min(B.root + GROW * dt, B.open + ROOT * give(B)); } p = clamp((B.root - B.open) / give(B), 0, ROOT); B.push = p * give(B); }   // it must fill the crack first
        else {
          // the ice needs more room than the crack has: the part that cannot escape becomes a push on the walls
          const spare = room(B, B.open) - B.vol, e = Math.max(0, SWELL * vi - spare) * TRAP;      // m2
          if (e < B.eased) B.eased = e; const live = e - B.eased; B.eased += live * (1 - Math.exp(-dt / EASE));
          const soft = give(B) * B.depth * 0.785 + B.vol / 9e9; p = live / soft; B.push = p * give(B);
          if (live < 1e-12) B.peak = 0;
          if (B.push > B.peak) { B.open += KEEP * (B.push - B.peak); B.peak = B.push; }             // the ratchet: part of every new opening stays
          if (B.topup && B.frozen < 0.02 && Ts > 0) B.vol = Math.max(B.vol, room(B, B.open) * B.fill);   // melt water runs into the wider crack
        }
        B.pressure = p / 1e6; if (B.pressure > B.strongest) B.strongest = B.pressure;
        const s = p / need(B); if (s > 0.2 && s < 1) { B.depth = Math.min(TALL * 0.97, B.depth + CREEP * Math.pow(s, POW) * dt); }
        if (s >= 1 || B.depth >= JOIN) { if (B.agent === 'water') closeTurn(B, true); B.split = true; B.day = B.t / DAY; B.depth = TALL; B.pressure = 0; B.push = 0; B.ice.fill(0); B.vol = 0; }
      }
      tell(B, airT(h, B.t)); return B;
    }
    /* A turn is one freeze and thaw. Only some turns PUSH: the crack must be full, freeze, and drive the walls further than before.
       pushes counts those, in FULL ones: a night that freezes half the water is half a push,
       and one that follows a day when the ice did not all melt (so no new water got in) counts a quarter. idle counts turns that did nothing; lastWhy says why the last idle turn did nothing */
    const PUSHED = 2e-6;                                       // m of new width that counts as a push
    function closeTurn(B, now) {
      if (B.open - B.wasOpen >= PUSHED) { /* free: ice that only fills the empty part of the crack */ const free = clamp((room(B, B.open) / Math.max(1e-12, B.vol) - 1) / SWELL, 0, 1); B.pushSum += Math.max(0, B.hi - Math.max(free, B.lo)) * (B.lo < 0.02 ? 1 : 0.25); B.pushes = Math.round(B.pushSum); B.wasOpen = B.open; } else if (!now) { B.idle++; B.lastWhy = pushes(100 * B.vol / room(B, B.open)) ? 'never melted' : 'not full'; }
      B.lo = B.hi = B.frozen; B.lastTurn = B.t;
    }
    // Why the crack has opened as it has, in one word: pushed, never froze, never melted, not full, empty, root
    function reason(B) {
      if (B.agent === 'root') return 'root'; if (B.split) return 'pushed'; if (B.fill <= 0) return 'empty'; if (B.t - (B.lastTurn || 0) > 4 * DAY) return B.frozen > 0.15 ? 'never melted' : 'never froze'; if (B.pushes > 3 && B.pushes >= B.idle) return 'pushed'; if (B.most < 0.15) return 'never froze';
      if (B.turns === 0 && B.t > 2 * DAY) return 'never melted'; return B.idle ? B.lastWhy : B.pushes ? 'pushed' : 'too early';
    }
    function topOf(B, w) {                                     // depth of the water's top, m: volume below z in the crack is room x (1 - z/depth)^1.5
      const f = B.vol / Math.max(1e-12, room(B, w)); return B.depth * (1 - Math.pow(clamp(f, 0, 1), 2 / 3)); }
    const below = (B, w, z) => z >= B.depth ? 0 : room(B, w) * Math.pow(1 - z / B.depth, 1.5);
    const cellWater = (B, i, w, level) => { const a = Math.max(level, i * DZ), b = (i + 1) * DZ; return b <= a || a >= B.depth ? 0 : below(B, w, a) - below(B, w, b); };
    function tell(B, Ts) {
      const w = B.open + B.push; for (let i = 0; i < N; i++) B.width[i] = B.split ? 1000 * B.open : B.z[i] < B.depth ? 1000 * w * Math.sqrt(1 - B.z[i] / B.depth) : 0;   // mm
      B.air = Ts; B.days = B.t / DAY; B.mouth = 1000 * w; B.opened = 1000 * (B.open - B.open0); B.need = B.split ? 0 : need(B) / 1e6;   // mm, mm kept, MPa that would split it now
      B.why = reason(B); B.waterTop = B.agent === 'root' || B.split ? null : topOf(B, w); B.pieces = B.split ? [0.46 * B.mass, B.mass - 0.46 * B.mass] : [B.mass]; return B;
    }
    function run(p, h, days = 150) { const B = start(p); step(B, h, days); return B; }
    // Does a crack filled to `fill` % push when all its water has frozen? (100 mL crack, 80 mL water: 87 mL of ice, no)
    const pushes = fill => fill * (1 + SWELL) > 100;
    return { N, DZ, ROCK, start, step, run, pushes, airT, need };
  })();

  /* ================= 2. CHEMICAL =================
     A hill 100 m wide and 40 m high, cut open; x 0..1 left to right, z 0 (ground) to 1 (level of the spring, at the right).
     The slice stands for a strip of hill 20 m deep, whose water gathers into the student's cracks. A natural hairline seam runs along
     the foot to the spring, and hairlines join cracks to the ground above and to that seam below, as in any real limestone. */
  const che = (function () {
    const WIDE = 100, HIGH = 40, STRIP = 20, AREA = WIDE * STRIP, SEAM = 0.97, NC = 20;
    const SAW = 3e-4, HAIR = 1e-4, CHANNEL = 1;                // m: saw cut, natural hairline; water in a tight crack runs in a strip 1 m broad: estimate
    // kind of ground: carbon dioxide in its air (share of pressure) and share of rain that gets underground: estimate, usual textbook ranges
    const COVER = { bare: { co2: 4e-4, sink: 0.7, early: 0.5 }, grass: { co2: 0.02, sink: 0.5, early: 0.6 }, forest: { co2: 0.045, sink: 0.42, early: 0.6 } };
    // most lime (CaCO3) that water can hold, mg per litre = g per m3: about 65 with clean air, growing as the cube root of the carbon dioxide (White 1984)
    const full = cover => 65 * Math.cbrt(COVER[cover].co2 / 4e-4);
    // wall loses 4e-11 mol per cm2 per s while the water is fresh, (about 0.05 cm a year; Palmer 1991: 0.01 to 0.1), falling as the
    // water fills up; past 90 % full it slows with the fourth power (Dreybrodt)
    const K1 = 0.5 * 4e-11 * 1e4 * 100 * YR;                   // g per m2 per year for water that can hold 200 mg per litre, in step with what it can hold; half, since the stream wets its walls only part of the year: estimate
    const RHO = { limestone: 2.7e6, granite: 2.65e6, sandstone: 2.3e6 };                 // g per m3
    const LOAD = { granite: 20, sandstone: 8 };                // mg per litre picked up from slow rocks: estimate
    const SKIN = 0.1e-3;                                       // mm a year at 1,800 mm of rain, granite skin of clay and rust (tropical rinds 0.08 to 0.18 mm per 1,000 years)
    const MIX = 0.12;                                          // new appetite when two equal streams of different water mix (Bogli's mixing corrosion), share of full: estimate

    function start(p) {
      const C = { rock: RHO[p.rock] ? p.rock : 'limestone', cover: COVER[p.cover] ? p.cover : 'grass', t: 0, edges: [], nodes: [], cracks: [], out: 0, rockLost: 0, low: 0, skin: 0, spring: 0, flow: 0, wall: 0 };
      build(C, (p.cracks || []).slice(0, 4)); flows(C, 1000); tell(C); return C;
    }
    // turn the saw cuts into a network: split them where they cross, tie loose ends to the ground and to the seam with hairlines
    function build(C, cuts) {
      const seg = cuts.map((k, i) => { let a = { x: clamp(k.x0, 0, 1), z: clamp(k.z0, 0, SEAM) }, b = { x: clamp(k.x1, 0, 1), z: clamp(k.z1, 0, SEAM) }; if (a.z > b.z) [a, b] = [b, a]; return { a, b, crack: i, w: SAW }; }).filter(s => Math.hypot((s.a.x - s.b.x) * WIDE, (s.a.z - s.b.z) * HIGH) > 1);
      const lines = seg.slice(), crossed = seg.map(() => false);
      const hit = (p, q) => { const d1x = p.b.x - p.a.x, d1z = p.b.z - p.a.z, d2x = q.b.x - q.a.x, d2z = q.b.z - q.a.z, D = d1x * d2z - d1z * d2x; if (Math.abs(D) < 1e-9) return null;
        const t = ((q.a.x - p.a.x) * d2z - (q.a.z - p.a.z) * d2x) / D, u = ((q.a.x - p.a.x) * d1z - (q.a.z - p.a.z) * d1x) / D; return t >= -1e-6 && t <= 1 + 1e-6 && u >= -1e-6 && u <= 1 + 1e-6 ? { t: clamp(t, 0, 1), u: clamp(u, 0, 1) } : null; };
      for (const s of seg) { if (s.a.z > 0.01) lines.push({ a: { x: s.a.x, z: 0 }, b: { ...s.a }, crack: -1, w: HAIR }); if (s.b.z < SEAM - 0.005) lines.push({ a: { ...s.b }, b: { x: s.b.x, z: SEAM }, crack: -1, w: HAIR }); }
      if (seg.length) lines.push({ a: { x: Math.min(...seg.map(s => Math.min(s.a.x, s.b.x))), z: SEAM }, b: { x: 1, z: SEAM }, crack: -2, w: HAIR });
      const node = (x, z) => { for (let i = 0; i < C.nodes.length; i++) if (Math.hypot((C.nodes[i].x - x) * WIDE, (C.nodes[i].z - z) * HIGH) < 0.4) return i; C.nodes.push({ x, z, head: 0, top: z < 0.012, out: false, inn: 0 }); return C.nodes.length - 1; };
      if (seg.length) C.nodes[C.springNode = 0] = { x: 1, z: SEAM, head: 0, top: false, out: true, inn: 0 };
      for (const L of lines) { const cut = [0, 1]; for (const M of lines) if (M !== L) { const h = hit(L, M); if (h) cut.push(h.t); } cut.sort((a, b) => a - b);
        for (let i = 1; i < cut.length; i++) { const P = t => [L.a.x + (L.b.x - L.a.x) * t, L.a.z + (L.b.z - L.a.z) * t], p = P(cut[i - 1]), q = P(cut[i]), m = node(...p), n = node(...q); if (m === n || C.edges.some(e => (e.m === m && e.n === n) || (e.m === n && e.n === m))) continue;
          const A = C.nodes[m], B = C.nodes[n], len = Math.hypot((A.x - B.x) * WIDE, (A.z - B.z) * HIGH); C.edges.push({ m, n, crack: L.crack, len, w: new Float64Array(NC).fill(L.w), w0: L.w, c: new Float64Array(NC), q: 0, dx: len / NC, fast: 0 }); } }
      C.cracks = cuts.map((k, i) => C.edges.filter(e => e.crack === i));
    }
    // water: tight cracks pass the cube of their width; when they could swallow more than the rain gives, they share the rain by their pull
    const COND = 1000 * G / (12 * 1.3e-3) * YR;                // m3 per year per m: w^3 x breadth / length x head (water at 10 C)
    const broad = w => Math.max(CHANNEL, w);                    // once wider than its strip a channel grows round
    function flows(C, rain) {
      const n = C.nodes.length, supply = rain / 1000 * COVER[C.cover].sink * AREA; C.supply = supply; C.taken = 0; if (!n) return;
      for (const e of C.edges) { let r = 0; for (const w of e.w) r += e.dx / (Math.min(w, 0.02) ** 3 * broad(w)); e.g = COND / r; e.q = 0; }
      if (supply <= 0) { for (const N of C.nodes) N.inn = 0; return; }
      const solve = fixTop => {                                 // small dense system, Gaussian elimination
        const A = [], b = []; for (let i = 0; i < n; i++) { A.push(new Float64Array(n)); b.push(0); }
        for (const e of C.edges) { A[e.m][e.m] += e.g; A[e.n][e.n] += e.g; A[e.m][e.n] -= e.g; A[e.n][e.m] -= e.g; }
        for (let i = 0; i < n; i++) { const N = C.nodes[i]; if (N.out || (fixTop && N.top)) { A[i].fill(0); A[i][i] = 1; b[i] = N.out ? 0 : (SEAM - N.z) * HIGH; } else b[i] = N.top ? N.inn : 0; }
        for (let i = 0; i < n; i++) { let p = i; for (let j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j; [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]]; const v = A[i][i] || 1e-30; for (let j = i + 1; j < n; j++) { const f = A[j][i] / v; if (f) { for (let k = i; k < n; k++) A[j][k] -= f * A[i][k]; b[j] -= f * b[i]; } } }
        for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let k = i + 1; k < n; k++) s -= A[i][k] * C.nodes[k].head; C.nodes[i].head = s / (A[i][i] || 1e-30); }
        for (const e of C.edges) e.q = e.g * (C.nodes[e.m].head - C.nodes[e.n].head);
      };
      solve(true); let want = 0; for (const N of C.nodes) N.inn = 0;
      for (const e of C.edges) { if (C.nodes[e.m].top) C.nodes[e.m].inn += e.q; if (C.nodes[e.n].top) C.nodes[e.n].inn -= e.q; }
      for (const N of C.nodes) if (N.top) { N.inn = Math.max(0, N.inn); want += N.inn; }
      if (want > supply) { for (const N of C.nodes) if (N.top) N.inn *= supply / want; solve(false); want = supply; }
      C.taken = want;
    }
    function step(C, h, dtYears) {
      const rain = clamp(h.rain, 0, 3000), cov = COVER[C.cover], lime = C.rock === 'limestone', rho = RHO[C.rock]; C.rain = rain; let left = Math.max(0, dtYears);
      const cq = lime ? full(C.cover) : LOAD[C.rock] / (1 - 0) / 0.9, c0 = lime ? cov.early * cq : LOAD[C.rock];                          // g per m3 already in the water when it leaves the soil
      while (left > 1e-9) {
        flows(C, rain); let dt = Math.min(left, 60);
        // follow the water down: nodes from the highest head to the spring
        const order = C.nodes.map((_, i) => i).sort((a, b) => C.nodes[b].head - C.nodes[a].head), Q = new Float64Array(C.nodes.length), S = new Float64Array(C.nodes.length), P = new Float64Array(C.nodes.length), Z = new Float64Array(C.nodes.length);
        for (let i = 0; i < C.nodes.length; i++) if (C.nodes[i].top) { Q[i] = C.nodes[i].inn; S[i] = C.nodes[i].inn * c0; }
        let fast = 0;
        for (const i of order) { const c = Q[i] > 0 ? S[i] / Q[i] : c0; if (lime && Q[i] > 1 && P[i] > 0) Z[i] += MIX * (P[i] / Q[i]) * 2; C.nodes[i].c = c; const cqn = cq * (1 + Z[i]);   // two waters that meet can dissolve a little more
          for (const e of C.edges) { const down = e.q >= 0; if ((down ? e.m : e.n) !== i) continue; const q = Math.abs(e.q), to = down ? e.n : e.m; let cc = c; if (!e.r) e.r = new Float64Array(NC);
            for (let k = 0; k < NC; k++) { const j = down ? k : NC - 1 - k, w = e.w[j], b = broad(w), full0 = w < 0.02, face = 2 * CHANNEL * (full0 ? 1 : clamp(Math.sqrt(q / 1000), 0.1, 2)) * e.dx; let loss = 0;
              if (lime && q > 1e-9) { const x = K1 * face / 200 / q; let s = cc / cqn, s1 = s;                                         // exact along the cell for both laws
                if (s < 0.9) { s1 = 1 - (1 - s) * Math.exp(-x); if (s1 > 0.9) { const x1 = Math.log((1 - s) / 0.1); s1 = after(0.9, x - x1); } } else s1 = after(s, x); loss = Math.max(0, s1 - s) * cqn * q; cc += loss / q; }
              e.r[j] = loss; e.c[j] = cc; const g = loss / rho / e.dx / (w > CHANNEL ? 2 * w : b), r = g / (w * 0.15 + 1e-4); if (r > fast) fast = r; }
            P[to] = Math.max(P[to], Math.min(q, Q[to])); Q[to] += q; S[to] += q * cc; if (Z[i] > Z[to]) Z[to] = Z[i]; } }
        dt = Math.min(dt, Math.max(0.05, 1 / Math.max(1e-9, fast)));
        let gone = 0; for (const e of C.edges) if (e.r) for (let j = 0; j < NC; j++) { const v = e.r[j] * dt / rho / e.dx, w = e.w[j]; let A = area(w) + v; e.w[j] = width(A); gone += v * e.dx; }
        const run = C.supply - C.taken, sp = C.nodes.length ? S[0] : 0;                                                              // water the cracks cannot take trickles off through the soil
        C.out += (sp + run * c0) * dt; const top = C.supply * c0 * dt / rho; C.wall += gone * rho; C.rockLost += (gone + top) * rho; C.low += top / AREA;
        C.spring = C.supply > 0 ? (sp + run * c0) / C.supply : 0; C.flow = C.supply;
        if (C.rock === 'granite') C.skin += SKIN * rain / 1800 * dt;
        C.t += dt; left -= dt;
      }
      tell(C); return C;
    }
    const after = (s, x) => { const u = (1 - s) / 0.1; return 1 - 0.1 / Math.cbrt(1 / (u * u * u) + 3 * x); };       // d(1-s)/dx = -0.1 u^4
    const area = w => w <= CHANNEL ? w * CHANNEL : w * w, width = A => A <= CHANNEL * CHANNEL ? A / CHANNEL : Math.sqrt(A);
    function tell(C) {
      let big = 0; C.widest = null; for (const e of C.edges) { e.flow = Math.abs(e.q); e.wide = Math.max(...e.w); if (e.wide > big) { big = e.wide; const j = e.w.indexOf(e.wide), f = (j + 0.5) / NC, a = C.nodes[e.m], b = C.nodes[e.n]; C.widest = { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, w: big, crack: e.crack }; } }
      C.room = big; C.lowered = C.low * 1000; C.skinMm = C.skin;             // m, mm, mm
      // per crack: widest point, mean width, flow in m3 a year
      C.byCrack = C.cracks.map(es => ({ wide: es.length ? Math.max(...es.map(e => e.wide)) : 0, mean: es.length ? es.reduce((s, e) => s + e.w.reduce((a, b) => a + b, 0) / NC * e.len, 0) / es.reduce((s, e) => s + e.len, 0) : 0, flow: es.length ? Math.max(...es.map(e => e.flow)) : 0 }));
      C.fromCracks = C.wall / 1e6; C.fromTop = (C.rockLost - C.wall) / 1e6;                    // tonnes: eaten out of the cracks, and off the top of the hill; they add up to `gone`
      C.cup = C.spring; C.gone = C.rockLost / 1e6; C.carried = C.out / 1e6;  // tonnes from the strip; they must agree
      return C;
    }
    // The three smooth looks of a crack: points along it with their width. from top to foot, m
    const profile = e => Array.from(e.w);
    /* The same cracks as a smooth picture: `looks(C, n)` gives for every edge n + 1 points { x, z, w } from top to foot, w in m. Widths run on
       through a crossing without a step, and swell into a round room where two waters meet. The room each edge has lost is the same as in e.w */
    const REACH = 4;                                           // m each side of a crossing over which widths are joined: estimate, for the picture
    function looks(C, n = 48) {
      const at = C.nodes.map(() => ({ a: 0, l: 0, meet: 0 })); for (const e of C.edges) { const k = Math.min(NC, Math.max(1, Math.round(REACH / e.dx))); let p = 0, q = 0; for (let j = 0; j < k; j++) { p = Math.max(p, area(e.w[j])); q = Math.max(q, area(e.w[NC - 1 - j])); } for (const [i, v] of [[e.m, p], [e.n, q]]) { at[i].a = Math.max(at[i].a, v); if (Math.abs(e.q) > 1) at[i].meet++; } }
      return C.edges.map(e => {
        const A = C.nodes[e.m], B = C.nodes[e.n], raw = s => { const f = clamp(s / e.dx - 0.5, 0, NC - 1), i = Math.min(NC - 2, Math.floor(f)), t = f - i, u = t * t * (3 - 2 * t); return area(e.w[i]) * (1 - u) + area(e.w[i + 1]) * u; }, o = [], v = []; let have = 0;
        for (const w of e.w) have += area(w) * e.dx; const R = Math.min(REACH, e.len * 0.45), end = (N, i) => at[i].a * (at[i].meet >= 3 && !N.top && !N.out ? 1.25 : 1);
        for (let i = 0; i <= n; i++) { const s = e.len * i / n; let S = 0, W = 0; for (let d = -2; d <= 2; d++) { const g = [6, 4, 1][Math.abs(d)]; S += g * raw(clamp(s + d * e.dx * 0.6, 0, e.len)); W += g; } let y = S / W; const p = smooth(R, 0, s), q = smooth(R, 0, e.len - s); y = y * (1 - p) * (1 - q) + end(A, e.m) * p + end(B, e.n) * q * (1 - p); v.push(y); }
        let is = 0, mid = 0; const h = e.len / n, wt = i => 1 - Math.max(smooth(R, 0, h * i), smooth(R, 0, e.len - h * i)); for (let i = 0; i < n; i++) { is += (v[i] + v[i + 1]) / 2 * h; mid += (v[i] * wt(i) + v[i + 1] * wt(i + 1)) / 2 * h; } const f = mid > 0 ? clamp(1 + (have - is) / mid, 0.15, 4) : 1;
        for (let i = 0; i <= n; i++) { const t = i / n; o.push({ x: A.x + (B.x - A.x) * t, z: A.z + (B.z - A.z) * t, w: width(v[i] * (1 + (f - 1) * wt(i))) }); } o.crack = e.crack; o.m = e.m; o.n = e.n; return o; });
    }
    function run(p, h, years = 1e5) { const C = start(p); step(C, h, years); return C; }
    return { WIDE, HIGH, STRIP, NC, start, step, run, full, profile, looks, COVER };
  })();

  /* ================= 3. AGENTS =================
     Three lanes 60 m long. The same five loads wait at each start: mud 0.01 mm, sand 0.3 mm, gravel 1 cm, cobbles 10 cm, one big stone. */
  const age = (function () {
    const LONG = 60, NAMES = ['mud', 'sand', 'gravel', 'cobbles', 'boulder'], SIZE = [1e-5, 3e-4, 0.01, 0.1], RHO = 2650, AIR = 1.2, DEEP = 1;   // m, kg/m3, river 1 m deep over sand
    const LANES = ['river', 'wind', 'ice'];
    // Sinking speed in water: Ferguson & Church 2004, natural grains (m/s); in air the same formula with air
    const sink = (d, air) => { const R = air ? RHO / AIR : 1.65, nu = air ? 1.5e-5 : 1.3e-6; return R * G * d * d / (18 * nu + Math.sqrt(0.75 * R * G * d ** 3)); };
    // Water speed (mean) that just starts a loose grain.
    //  up to 1 cm: push on the bed (Shields number 0.036 sand, 0.030 gravel) and the log law for water 1 m deep: sand 0.33, gravel 1.08 m/s (Hjulstrom: 1.05 for 10 mm)
    //  from 5 cm: Costa 1983, 0.18 x (size in mm)^0.487, fitted to flood boulders 0.05 to 3.2 m; between them a smooth join. Settled mud clings: 1.0 m/s (Hjulstrom range 0.7 to 1.5)
    const bed = (d, th) => Math.sqrt(th * 1.65 * G * d) * 2.5 * Math.log(12 * DEEP / (2.5 * d));
    const costa = d => 0.18 * Math.pow(1000 * d, 0.487);
    function startWater(d) { if (d < 6e-5) return 1.0; if (d <= 0.01) return bed(d, d < 0.002 ? 0.036 : 0.03); if (d >= 0.05) return costa(d); const f = Math.log(d / 0.01) / Math.log(5); return Math.exp((1 - f) * Math.log(bed(0.01, 0.03)) + f * Math.log(costa(0.05))); }
    // Wind, 10 m up, that just starts a grain. Bagnold: rubbing speed 0.1 x root(density ratio x g x size), and the log law over ground as rough as size/30 (at least 0.1 mm)
    // Settled dust clings and needs about twice as much, but hopping sand grains knock it up: then sand's own start counts
    const up10 = d => 2.5 * Math.log(10 / Math.max(1e-4, d / 30));
    const startWind = d => d < 6e-5 ? 0.1 * Math.sqrt(RHO / AIR * G * 3e-4) * up10(3e-4) : 0.1 * Math.sqrt(RHO / AIR * G * d) * up10(d);
    const DUST = 16;                                           // m/s to lift settled dust with no sand about (Shao & Lu 2000)
    const mass = d => RHO * Math.PI / 6 * d ** 3;              // kg
    function start(p) {
      const s = clamp(p.stone, 0.1, 3), A = { t: 0, stone: s, mass: mass(s), size: [...SIZE, s], lanes: {}, end: null };
      for (const L of LANES) A.lanes[L] = NAMES.map((n, k) => ({ name: n, d: A.size[k], x: 0, speed: 0, how: 'stay', moving: false, here: true, arrived: null, start: L === 'river' ? startWater(A.size[k]) : L === 'wind' ? startWind(A.size[k]) : 0 }));
      return A;
    }
    // Move a load from lane to lane by hand: it goes to the start of the new lane and leaves the old one
    function put(A, name, from, to, i) { const a = i > 4 ? A.lanes[from][i] : A.lanes[from].find(l => l.name === name), b = A.lanes[to].find(l => l.name === name); if (!a || a === b || !a.here || a.arrived !== null) return A; if (i > 4) A.lanes[from].splice(i, 1); a.here = false; a.moving = false; a.speed = 0; a.how = 'stay'; if (b.here || b.arrived !== null) { A.lanes[to].push({ ...a, guest: true, x: 0, here: true, arrived: null, start: b.start }); return A; } b.here = true; b.how = 'stay'; b.x = 0; b.moving = false; b.arrived = null; b.speed = 0; return A; }
    // how a load moves in a stream of speed u. keep = the lower speed at which it stops again (about 0.8 of the start; Hjulstrom 0.80 against 1.05 m/s at 10 mm)
    function river(l, u) {
      const keep = l.d < 6e-5 ? 0.01 : 0.76 * l.start; l.moving = u >= l.start || (l.moving && u >= keep); if (!l.moving) return ['stay', 0];
      const rub = u / (2.5 * Math.log(12 * DEEP / 0.003)), w = sink(l.d);   // rubbing speed of the river over its bed
      if (rub > w) return ['hang', 0.85 * u];
      if (l.d < 0.002) return ['hop', 0.4 * (u - keep) + 0.02]; return ['roll', (l.d > 0.3 ? 0.15 : 0.3) * (u - keep) + 0.01];                                                                                                          // share of the river's speed: estimate
    }
    function wind(l, u, sandy) {
      const s = l.d < 6e-5 && !sandy ? DUST : l.start, keep = l.d < 6e-5 ? 1 : 0.82 * s; l.moving = u >= s || (l.moving && u >= keep); if (!l.moving) return ['stay', 0];   // 0.82: hopping keeps itself going (Bagnold 1937)
      if (l.d < 6e-5) return ['hang', 0.8 * u]; if (l.d < 0.002) return ['hop', 0.12 * (u - keep) + 0.05]; return ['roll', 0.005 * (u - keep)];                       // estimate
    }
    function step(A, h, dt) {
      const u = clamp(h.river || 0, 0, 8), v = clamp(h.wind || 0, 0, 40), g = clamp(h.ice || 0, 0, 3) / DAY, sandy = A.lanes.wind[1].here; if (A.t === 0 && !(dt > 0)) { A.heaps = heaps(A); return A; }            // before the start nothing moves, and nothing is said
      A.river = u; A.wind = v; A.ice = g * DAY;
      for (const L of LANES) for (const l of A.lanes[L]) {
        if (!l.here || l.arrived !== null) { l.speed = 0; continue; }
        const [how, s] = L === 'river' ? river(l, u) : L === 'wind' ? wind(l, v, sandy) : g > 0 ? ['ride', g] : ['stay', 0];   // frozen in, everything rides at the speed of the ice
        l.how = how; l.speed = s; const x = l.x + s * dt; if (x >= LONG) { l.arrived = A.t + (LONG - l.x) / s; l.x = LONG; } else l.x = x;
      }
      A.t += dt; A.heaps = heaps(A); return A;
    }
    // What lies at each finish, in order of arrival. sorted: the sizes did not come together
    function heaps(A) { const o = {}; for (const L of LANES) { const in_ = A.lanes[L].filter(l => l.arrived !== null).sort((a, b) => a.arrived - b.arrived); o[L] = { loads: in_.map(l => l.name), sorted: !(L === 'ice' && in_.length > 1), biggest: in_.reduce((m, l) => Math.max(m, l.d), 0) }; } return o; }
    // Which lanes would bring the big stone to the finish (empty: none of them)
    const movers = (stone, h) => [h.river >= startWater(stone) && 'river', h.wind >= startWind(stone) && 'wind', h.ice > 0 && 'ice'].filter(Boolean);
    // Clock from seconds to months: elapsed = end x (watched/25)^6. end defaults to the time the ice needs, with a little to spare
    function clock(tau, o = {}) { const end = o.end || (o.ice > 0 ? 1.08 * LONG / (o.ice / DAY) : 120 * DAY), s = Math.max(0, tau) / 25; return { t: end * s ** 6, rate: end * 6 * s ** 5 / 25 }; }
    const SLIDE = 35;                                          // degrees at which loose stones go with no help
    return { LONG, NAMES, LANES, start, step, put, movers, startWater, startWind, sink, mass, clock, SLIDE };
  })();

  /* ================= 4. DEPOSIT =================
     The table is a real height map, 2.4 m long (x, down to the sea) and 1.2 m wide. Water is solved as a thin sheet that speeds up
     down its own surface slope and is held back by the bed (local inertial shallow flow, Bates, Horritt & Fewtrell 2010; Manning 0.015). The bed changes
     far more slowly than the water, so each small time of building uses a shorter time of flow. Grains: fine gravel 2 mm,
     sand 0.2 mm, mud 0.01 mm. Nothing in the rule knows what a delta is. */
  const dep = (function () {
    const LX = 2.4, LY = 1.2, LAND = 0.55, TOP = 0.075, FLOORZ = 0.01, MAXL = 28;   // land for 55 % of the length: 7.5 cm of sand; sea floor 1 cm of old sand
    const NMAN = 0.015, HC = 0.012;                                    // Manning number of smooth fine sand; the sea is treated as 1.2 cm deep when waves of level run across it (faster sums, same resting state)
    // 0 gravel, 1 sand, 2 mud. pack: kg of dry grains in 1 m3 of bed. tc: push that starts it, Pa. near: m the river needs to pick up its load; far: m it needs to let go of it.
    // sand: Shields 0.047 x 1650 x g x 0.0002 = 0.15 Pa. gravel 2 mm: 1.5 Pa in a bed of its own, less where big grains stand proud of sand: 0.6 Pa (estimate). mud: 0.4 Pa once settled: estimate
    // Where the water slows, the grain that sinks fastest stops first: gravel sinks about 10 times faster than sand, mud hundreds of times slower.
    // So gravel is dropped within 2 cm, sand is carried on over half a metre, mud drifts on (SINK below). The two lengths are an estimate for this small table
    const KIND = [{ pack: 1600, tc: 0.6, near: 0.02, far: 0.02 }, { pack: 1600, tc: 0.152, near: 0.08, far: 0.5 }, { pack: 700, tc: 0.4, near: 0.1 }];
    const D = [0.002, 0.0002, 0.00001], RHOS = [2650, 2650, 2650];
    const HOPPER = 0.06;                                                         // m: the spout of the hopper; a heap that high under it shuts it
    const LEFT = 0.15;                                                           // the sea counts as full when less than this share of it is left
    const SINK = 6.9e-5;                                                         // m/s, mud 0.01 mm in fresh water at 10 C (Stokes)
    const STILL = 0.06;                                                          // Pa: mud settles where the push is weaker than this: estimate
    const P73 = new Float64Array(2000); for (let i = 0; i < 2000; i++) P73[i] = Math.pow((i + 0.5) / 20000, -7 / 3);     // table of depth^(-7/3)
    const REP = [0.62, 0.9];                                                     // steepest slope: loose under water 32 degrees, damp above water 42
    function start(p) {
      const nx = p.nx || 96, ny = p.ny || 48, n = nx * ny, dx = LX / nx, f = () => new Float64Array(n), S = { nx, ny, n, dx, dy: LY / ny, t: 0, tilt: clamp(p.tilt === undefined ? 2 : p.tilt, 0, 6), sea: clamp(p.sea === undefined ? 5 : p.sea, 0, 10),
        z: f(), h: f(), qx: new Float64Array(n + ny), qy: f(), speed: f(), eta: f(), push: f(), wall: null, land0: 0,
        L: new Float64Array(n * MAXL * 4), nl: new Float64Array(n), carry: [f(), f(), f()], inlet: [], fed: [0, 0, 0], out: [0, 0, 0], start: [0, 0, 0], pots: [], ord: Array.from({ length: n }, (_, i) => i), water: 0, waves: 0, mix: null, substeps: 0, choked: false, full: false, seaLeft: 1, refused: 0, log: [], p0: { ...p, nx, ny } };
      S.mixp = norm(p.mix); const base = x => { const e = LAND * LX; return x < e ? TOP : Math.max(FLOORZ, TOP - (x - e) * 0.45); };
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) S.z[j * nx + i] = base((i + 0.5) * dx);
      carve(S, p.channel && p.channel.length > 1 ? p.channel : [[0, 0.5], [LAND, 0.5]]);
      for (let k = 0; k < n; k++) { S.nl[k] = 1; const o = k * MAXL * 4; S.L[o] = 0; S.L[o + 1] = S.z[k]; S.L[o + 2] = 0; S.L[o + 3] = -1; }     // old sand, time -1
      S.z0 = Float64Array.from(S.z); [0, 1, 2].forEach(g => S.start[g] = stored(S, g)); setDam(S, p.dam === undefined ? null : p.dam); fill(S); S.sea0 = S.isSea.reduce((a, b) => a + b, 0);
      // three pots 12 cm square on the sea floor, near, middle and far from the mouth
      const jm = S.mouth; S.pots = [0.64, 0.77, 0.9].map(x => ({ x, y: jm, cells: cellsIn(S, x, jm, 0.06), gravel: 0, sand: 0, mud: 0, total: 0 }));
      tell(S); return S;
    }
    const norm = m => { const a = m ? [m.gravel || 0, m.sand || 0, m.mud || 0] : [1, 1, 1], s = a[0] + a[1] + a[2] || 1; return a.map(v => v / s); };
    const cellsIn = (S, x, y, r) => { const o = []; for (let j = 0; j < S.ny; j++) for (let i = 0; i < S.nx; i++) if (Math.abs((i + 0.5) * S.dx - x * LX) < r && Math.abs((j + 0.5) * S.dy - y * LY) < r) o.push(j * S.nx + i); return o; };
    function carve(S, line) {                                  // the groove: 1.4 cm deep, 8 cm across, from the first point to the last
      const { nx, ny, dx, dy } = S, P = line.map(q => [clamp(q[0], 0, 1) * LX, clamp(q[1], 0.04, 0.96) * LY]); P[0][0] = 0; S.channel = line; S.mouth = clamp(P[P.length - 1][1] / LY, 0.1, 0.9);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i + 0.5) * dx, y = (j + 0.5) * dy; let d = 9; for (let k = 1; k < P.length; k++) { const [ax, ay] = P[k - 1], [bx, by] = P[k], l = (bx - ax) ** 2 + (by - ay) ** 2 || 1, t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l, 0, 1); d = Math.min(d, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay))); }
        if (d < 0.05 && x < (LAND + 0.03) * LX) S.z[j * nx + i] = Math.max(0.005, S.z[j * nx + i] - 0.014 * Math.min(1, 1.6 * (1 - (d / 0.05) ** 2))); }
      const jy = clamp(Math.floor(P[0][1] / dy), 1, ny - 2); S.inlet = [jy - 1, jy, jy + 1].map(j => j * nx);
    }
    function setDam(S, x) {                                    // a wall across the table, 3 cm above the land, with a spillway 1 cm lower in the middle of the river
      S.dam = x; S.wall = null; if (x === null || x === undefined) return; const i = clamp(Math.round(x * S.nx), 2, S.nx - 2), W = new Float64Array(S.n); let jc = 0, lo = 9;
      for (let j = 0; j < S.ny; j++) if (S.z[j * S.nx + i] < lo) { lo = S.z[j * S.nx + i]; jc = j; }
      for (let j = 0; j < S.ny; j++) W[j * S.nx + i] = TOP + (Math.abs(j - jc) <= 1 ? 0.02 : 0.03); S.wall = W; S.damCol = i;
    }
    const drop = (S, i) => (LX - (i + 0.5) * S.dx) * Math.tan(S.tilt * Math.PI / 180);   // how much the tilted table lifts column i
    function fill(S) {                                         // lay the sea level: every low cell joined to the far edge
      const { nx, ny, n, h, z } = S, lev = S.sea / 100, seen = new Float64Array(n), st = []; S.lift = new Float64Array(nx); for (let i = 0; i < nx; i++) S.lift[i] = drop(S, i);
      const bed = k => z[k] + S.lift[k % nx], old = S.isSea; S.isSea = seen; for (let j = 0; j < ny; j++) if (bed(j * nx + nx - 1) < lev) { st.push(j * nx + nx - 1); seen[j * nx + nx - 1] = 1; }
      while (st.length) { const k = st.pop(), i = k % nx, j = (k - i) / nx; for (const m of [i ? k - 1 : -1, i < nx - 1 ? k + 1 : -1, j ? k - nx : -1, j < ny - 1 ? k + nx : -1]) if (m >= 0 && !seen[m] && bed(m) < lev && !(S.wall && S.wall[m])) { seen[m] = 1; st.push(m); } }
      for (let k = 0; k < n; k++) if (seen[k]) h[k] = lev - bed(k); else if (old && old[k]) h[k] = 0; S.qx.fill(0); S.qy.fill(0); S.seaSet = S.sea; S.tiltSet = S.tilt;
    }
    // ---- water: many short steps of 0.05 s
    function flowWater(S, Q, steps) {
      const { nx, ny, n, dx, dy, h, qx, qy, eta, z, lift, wall } = S, dt = 0.05, gd = G * dt, n2 = gd * NMAN * NMAN, seaL = S.sea / 100, add = Q * dt / (dx * dy) / S.inlet.length;
      const zb = S.bed || (S.bed = new Float64Array(n)); for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) zb[k] = (wall && wall[k] > z[k] ? wall[k] : z[k]) + lift[i];
      const lim = 0.5 * dx / dt;
      for (let s = 0; s < steps; s++) {
        for (const k of S.inlet) h[k] += add;
        for (let k = 0; k < n; k++) eta[k] = zb[k] + h[k];
        for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) {
          if (i < nx - 1) { const a = eta[k], b = eta[k + 1]; let q = 0; if (h[k] > 1e-5 || h[k + 1] > 1e-5) { const hf = (a > b ? a : b) - (zb[k] > zb[k + 1] ? zb[k] : zb[k + 1]); if (hf > 5e-5) { const q0 = qx[k], hc = hf < HC ? hf : HC; q = (q0 - gd * hc * (b - a) / dx) / (1 + n2 * (q0 < 0 ? -q0 : q0) * P73[hf > 0.0999 ? 1999 : hf * 20000 | 0]); const m = lim * (q > 0 ? h[k] : h[k + 1]); if (q > m) q = m; else if (q < -m) q = -m; } } qx[k] = q; }
          if (j < ny - 1) { const a = eta[k], b = eta[k + nx]; let q = 0; if (h[k] > 1e-5 || h[k + nx] > 1e-5) { const hf = (a > b ? a : b) - (zb[k] > zb[k + nx] ? zb[k] : zb[k + nx]); if (hf > 5e-5) { const q0 = qy[k], hc = hf < HC ? hf : HC; q = (q0 - gd * hc * (b - a) / dy) / (1 + n2 * (q0 < 0 ? -q0 : q0) * P73[hf > 0.0999 ? 1999 : hf * 20000 | 0]); const m = lim * (q > 0 ? h[k] : h[k + nx]); if (q > m) q = m; else if (q < -m) q = -m; } } qy[k] = q; }
        }
        const rx = dt / dx, ry = dt / dy; let away = 0;
        for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) {
          let v = h[k] + rx * ((i ? qx[k - 1] : 0) - (i < nx - 1 ? qx[k] : 0)) + ry * ((j ? qy[k - nx] : 0) - (j < ny - 1 ? qy[k] : 0)); if (v < 0) v = 0;
          if (i === nx - 1) { const lv = seaL - zb[k], w = lv > 0 ? lv : 0; away += v - w; v = w; }                                         // the far edge holds the sea at its level
          h[k] = v; }
        S.away = away * dx * dy / dt;                          // m3/s leaving over the far edge
      }
    }
    // ---- bed made of layers: [gravel, sand, mud (each m of thickness), time in minutes]
    function add(S, k, g, th, share) {
      if (th <= 0) return; const L = S.L, o = k * MAXL * 4; let m = S.nl[k], a = o + (m - 1) * 4; S.z[k] += th;
      const T = L[a] + L[a + 1] + L[a + 2], fresh = L[a + 3] < 0 || (T > 5e-4 && (S.t - L[a + 3] > S.slab || (L[a + g] / T < 0.25 && T > 1e-3)));
      if (m === 0 || fresh) { if (m === MAXL) { squeeze(S, k); m = S.nl[k]; } a = o + m * 4; L[a] = L[a + 1] = L[a + 2] = 0; L[a + 3] = S.t; S.nl[k] = m + 1; }
      L[a + g] += th;
    }
    function squeeze(S, k) {                                   // join the two neighbours that make the thinnest pair
      const L = S.L, o = k * MAXL * 4; let best = 9, at = 1; for (let i = 1; i < MAXL - 2; i++) { const a = o + i * 4, t = L[a] + L[a + 1] + L[a + 2] + L[a + 4] + L[a + 5] + L[a + 6]; if (t < best) { best = t; at = i; } }
      const a = o + at * 4; L[a] += L[a + 4]; L[a + 1] += L[a + 5]; L[a + 2] += L[a + 6]; L[a + 3] = L[a + 7]; L.copyWithin(a + 4, a + 8, o + MAXL * 4); S.nl[k] = MAXL - 1;
    }
    function take(S, k, th, got) {                              // take th metres off the top; got = metres of each kind
      const L = S.L, o = k * MAXL * 4; got[0] = got[1] = got[2] = 0;
      while (th > 1e-12 && S.nl[k] > 0) { const a = o + (S.nl[k] - 1) * 4, T = L[a] + L[a + 1] + L[a + 2]; if (T <= 1e-12) { if (S.nl[k] === 1) break; S.nl[k]--; continue; }
        const f = th >= T ? 1 : th / T; for (let g = 0; g < 3; g++) { const v = L[a + g] * f; got[g] += v; L[a + g] -= v; } S.z[k] -= T * f; th -= T * f; if (f === 1 && S.nl[k] > 1) S.nl[k]--; }
    }
    function pick(S, k, g, th) {                                // take one kind out of the top 2 mm; returns metres taken
      const L = S.L, o = k * MAXL * 4; let deep = 0, got = 0; for (let i = S.nl[k] - 1; i >= 0 && deep < 2e-3 && got < th; i--) { const a = o + i * 4, T = L[a] + L[a + 1] + L[a + 2], v = Math.min(L[a + g], th - got); L[a + g] -= v; got += v; deep += T; if (T - v < 1e-9 && i === S.nl[k] - 1 && i > 0) S.nl[k]--; }
      S.z[k] -= got; return got;
    }
    const shr = [0, 0, 0];
    function top(S, k) {                                        // shares of the top 2 mm
      const L = S.L, o = k * MAXL * 4; let T = 0; shr[0] = shr[1] = shr[2] = 0; for (let i = S.nl[k] - 1; i >= 0 && T < 2e-3; i--) { const a = o + i * 4; shr[0] += L[a]; shr[1] += L[a + 1]; shr[2] += L[a + 2]; T = shr[0] + shr[1] + shr[2]; } if (T > 0) { shr[0] /= T; shr[1] /= T; shr[2] /= T; } return T;
    }
    // Load a stream can roll along, kg per m of width per second: 3.97 (push - start)^1.5 (Meyer-Peter & Mueller as corrected by Wong & Parker 2006)
    const roll = (g, tau) => { const s = (RHOS[g] - 1000) * G * D[g], x = (tau - KIND[g].tc) / s; return x <= 0 ? 0 : 3.97 * Math.pow(x, 1.5) * Math.sqrt((RHOS[g] / 1000 - 1) * G * D[g] ** 3) * RHOS[g]; };
    function moveBed(S, dt, feed) {                             // feed: kg per s. One sweep down the water, each cell hands its load on, so not a grain is lost
      const { nx, ny, n, dx, dy, h, qx, qy, eta, speed, push, ord, carry } = S, A = dx * dy;
      for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) {
        const w = i ? qx[k - 1] : 0, e = i < nx - 1 ? qx[k] : w, s = j ? qy[k - nx] : 0, t = j < ny - 1 ? qy[k] : 0, d = h[k];
        if (d < 2e-4) { speed[k] = 0; push[k] = 0; continue; } const u = Math.min(1.2, Math.hypot((w + e) / 2, (s + t) / 2) / d); speed[k] = u; push[k] = 1000 * G * NMAN * NMAN * u * u / Math.cbrt(d); }
      downhill(ord, eta);
      let open = 0; for (const k of S.inlet) if (S.z[k] - S.z0[k] < HOPPER) open++; S.choked = feed > 0 && open < S.inlet.length; S.refused += feed * dt * (1 - open / S.inlet.length) * 1000;   // g the hopper could not let out
      for (let g = 0; g < 3; g++) { const m = feed * S.mixp[g] * dt / S.inlet.length; for (const k of S.inlet) if (S.z[k] - S.z0[k] < HOPPER) { carry[g][k] += m; S.fed[g] += m; } }
      const done = S.done || (S.done = new Float64Array(n)), mark = ++S.substeps;
      for (let a = 0; a < n; a++) { const k = ord[a]; done[k] = mark; const m0 = carry[0][k], m1 = carry[1][k], m2 = carry[2][k], tau = push[k], d = h[k]; if (m0 + m1 + m2 <= 0 && tau < 0.15) continue;
        const i = k % nx, qe = i < nx - 1 ? Math.max(0, qx[k]) * dy : 0, qw = i ? Math.max(0, -qx[k - 1]) * dy : 0, qs = k + nx < n ? Math.max(0, qy[k]) * dx : 0, qn = k >= nx ? Math.max(0, -qy[k - nx]) * dx : 0, edge = i === nx - 1 ? Math.max(0, i ? qx[k - 1] : 0) * dy : 0, Q = qe + qw + qs + qn + edge;
        const T = top(S, k); const sh0 = shr[0], sh1 = shr[1], sh2 = shr[2], most = 0.35 * d + 2e-4; let rise = 0;
        for (let g = 0; g < 3; g++) { const K = KIND[g], M = g === 0 ? m0 : g === 1 ? m1 : m2, share = g === 0 ? sh0 : g === 1 ? sh1 : sh2; let go;
          if (g < 2) { const cap = Q > 1e-9 ? roll(g, tau) * dx * dt : 0, can = cap * (M > 0 || share > 0 ? 1 : 0), r = 1 - Math.exp(-dx / (M > can ? K.far : K.near)), sup = can * share; go = M > can ? M - (M - can) * r : M + Math.max(0, sup - M) * r; if (Q <= 1e-9) go = 0; }
          else { const sett = SINK * A * Math.max(0, 1 - tau / STILL), lift = tau > K.tc ? share * 5e-4 * (tau / K.tc - 1) * A * dt : 0, V = Q * dt + d * A; go = (M + lift) * V / (V + sett * dt); if (Q <= 1e-9 && d < 2e-4) go = 0; }
          let ex = (M - go) / K.pack / A;                       // metres laid (+) or taken (-)
          if (ex > 0) { if (g < 2) { const room = Math.max(0, most - rise); if (ex > room && Q > 1e-9) { ex = room; go = M - ex * K.pack * A; } } add(S, k, g, ex); rise += ex; }
          else if (ex < 0) { const got = pick(S, k, g, Math.min(-ex, most)); go = M + got * K.pack * A; }
          carry[g][k] = 0; if (go <= 0) continue;
          if (g === 2) { const keep = go * d * A / (Q * dt + d * A); carry[2][k] = keep; go -= keep; if (Q <= 1e-9) { carry[2][k] += go; continue; } }                    // still water keeps its cloud
          const c = go / Q; if (qe) carry[g][k + 1] += c * qe; if (qw) carry[g][k - 1] += c * qw; if (qs) carry[g][k + nx] += c * qs; if (qn) carry[g][k - nx] += c * qn; if (edge) S.out[g] += c * edge;
        }
      }
    }
    // highest water first: a counting sort in steps of about 0.02 mm
    const NB = 16384, cnt = new Float64Array(NB + 1);
    function downhill(o, e) { let lo = 1e9, hi = -1e9; const n = o.length; for (let i = 0; i < n; i++) { const v = e[i]; if (v < lo) lo = v; if (v > hi) hi = v; } const f = (NB - 1) / (hi - lo + 1e-12); cnt.fill(0); for (let i = 0; i < n; i++) cnt[((hi - e[i]) * f | 0) + 1]++; for (let i = 1; i <= NB; i++) cnt[i] += cnt[i - 1]; for (let i = 0; i < n; i++) o[cnt[(hi - e[i]) * f | 0]++] = i; }
    const got = [0, 0, 0];
    function slump(S, dt) {                                     // steep faces slide; a fast stream eats its banks; small waves drag the shore out
      const { nx, ny, z, h, push, lift } = S, seaL = S.sea / 100;
      for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) for (let s = 0; s < 2; s++) {
        if (s ? j === ny - 1 : i === nx - 1) continue; const m = s ? k + nx : k + 1, L = s ? S.dy : S.dx; if (S.wall && (S.wall[k] || S.wall[m])) continue;
        const za = z[k] + lift[i], zb = z[m] + lift[s ? i : i + 1], hi = za > zb ? k : m, lo = hi === k ? m : k, dz = Math.abs(za - zb), wet = h[hi] > 1e-3; let mv = 0; const lim = REP[wet ? 0 : 1] * L;
        if (dz > lim) mv = 0.35 * (dz - lim);
        const tb = push[lo] > push[hi] ? push[lo] : push[hi]; if (tb > 0.2 && dz > 2e-3 && h[lo] > 4e-4) mv += Math.min(0.1 * dz, 2.5e-5 * (tb / 0.152 - 1) * dt * dz / L);                              // bank eaten by the stream: rate estimate
        if (S.waves > 0) { const y = Math.max(za, zb) - seaL; if (y < 0.012 && Math.min(za, zb) - seaL > -0.03 && y > -0.015 && (S.isSea[lo] || S.isSea[hi])) mv += Math.min(0.1 * dz, S.waves * 8e-5 * dt * dz / L); }
        if (mv > 1e-6) { take(S, hi, mv, got); for (let g = 0; g < 3; g++) add(S, lo, g, got[g]); }
      }
    }
    function step(S, k, dtMin) {
      const key = JSON.stringify([k.flow, k.feed, k.sea, k.tilt, k.mix, k.waves, k.dam, k.slab]); if (key !== S.key) { S.key = key; S.log.push([S.t, { ...k, mix: k.mix && { ...k.mix } }]); }
      const Q = clamp(k.flow || 0, 0, 3) / 6e4, feed = Math.max(0, k.feed || 0) / 6e4; if (k.mix) S.mixp = norm(k.mix); if (k.waves !== undefined) S.waves = clamp(k.waves, 0, 1);
      if (k.sea !== undefined) S.sea = clamp(k.sea, 0, 10); if (k.tilt !== undefined) S.tilt = clamp(k.tilt, 0, 6); if (k.dam !== undefined && k.dam !== S.dam) setDam(S, k.dam);
      if (S.sea !== S.seaSet || S.tilt !== S.tiltSet) fill(S); if (Q === 0) S.t += dtMin; S.slab = k.slab || 12;
      S.flow = Q * 6e4; let left = dtMin * 60; if (Q === 0) { flowWater(S, 0, 8); for (let c = 0; c < 3 && left > 0; c++) moveBed(S, Math.min(left / 3, 60), 0); tell(S); return S; }
      while (left > 1e-6) { const dt = left > 4.2 ? Math.max(3.6, left / Math.ceil(left / 4)) : left; left -= dt; flowWater(S, Q, 9); moveBed(S, dt, feed); slump(S, dt); S.t += dt / 60; }
      tell(S); return S;
    }
    function stored(S, g) { let s = 0; const L = S.L; for (let k = 0; k < S.n; k++) { const o = k * MAXL * 4 + g; for (let i = 0; i < S.nl[k]; i++) s += L[o + i * 4]; } return s * KIND[g].pack * S.dx * S.dy; }   // kg
    const newIn = (S, k, g) => { const L = S.L, o = k * MAXL * 4; let s = 0; for (let i = 0; i < S.nl[k]; i++) if (L[o + i * 4 + 3] >= 0) s += L[o + i * 4 + g]; return s; };                                  // metres of kind g laid since the start
    function tell(S) {
      for (const p of S.pots) { p.gravel = p.sand = p.mud = 0; for (const k of p.cells) { p.gravel += newIn(S, k, 0) * KIND[0].pack; p.sand += newIn(S, k, 1) * KIND[1].pack; p.mud += newIn(S, k, 2) * KIND[2].pack; } const a = S.dx * S.dy * 1000; p.gravel *= a; p.sand *= a; p.mud *= a; p.total = p.gravel + p.sand + p.mud; }   // grams
      let left = 0; const lev = S.sea / 100; for (let k = 0; k < S.n; k++) if (S.isSea[k] && S.z[k] + S.lift[k % S.nx] < lev - 1e-3) left++; S.seaLeft = S.sea0 ? left / S.sea0 : 0; S.full = S.seaLeft < LEFT;   // share of the first sea still under water
    }
    // the books, in grams: fed = stored (more than at the start) + out + still moving
    function books(S) { const n = ['gravel', 'sand', 'mud'], o = {}; n.forEach((m, g) => { let c = 0; for (const v of S.carry[g]) c += v; o[m] = { fed: S.fed[g] * 1000, stored: (stored(S, g) - S.start[g]) * 1000, out: S.out[g] * 1000, moving: c * 1000 }; }); return o; }
    // Grams of new land and beds beyond the first shore, and grams held behind the wall
    function where(S) { const a = S.dx * S.dy * 1000, s0 = Math.floor(LAND * S.nx); let sea = 0, pond = 0, landArea = 0, tip = 0; for (let k = 0; k < S.n; k++) { const i = k % S.nx, m = (newIn(S, k, 0) * KIND[0].pack + newIn(S, k, 1) * 1600 + newIn(S, k, 2) * 700) * a; if (i >= s0) { sea += m; if (S.z[k] + S.lift[i] > S.sea / 100 - 1e-3 && S.z[k] > S.z0[k] + 2e-3) { landArea += S.dx * S.dy; tip = Math.max(tip, (i + 0.5) * S.dx - s0 * S.dx); } } else if (S.damCol && S.dam !== null && i < S.damCol) pond += m; } return { sea, pond, newLand: landArea * 1e4, reach: tip * 100 }; }   // g, g, cm2, cm
    // The knife: x, y from 0 to 1. For each of n columns the layers from the bottom up, heights in m above the table
    function section(S, x0, y0, x1, y1, n) {
      const o = []; for (let c = 0; c < n; c++) { const f = n > 1 ? c / (n - 1) : 0, i = clamp(Math.floor((x0 + (x1 - x0) * f) * S.nx), 0, S.nx - 1), j = clamp(Math.floor((y0 + (y1 - y0) * f) * S.ny), 0, S.ny - 1), k = j * S.nx + i, b = k * MAXL * 4, col = []; let z = 0;
        for (let q = 0; q < S.nl[k]; q++) { const a = b + q * 4, T = S.L[a] + S.L[a + 1] + S.L[a + 2]; if (T < 1e-9) continue; col.push({ z0: z, z1: z + T, gravel: S.L[a] / T, sand: S.L[a + 1] / T, mud: S.L[a + 2] / T, t: S.L[a + 3] }); z += T; } o.push(col); } return o;
    }
    /* The same cut as clean sloping beds, one for every `every` minutes of the run, so the edges between them are the old faces of the delta.
       kind = its name by the usual field rule: `gravel` from 30 % gravel up, `mud` from half mud up, else `sand`. pure = the share of that kind.
       n = which bed in time (0 = first), old = the sand that was there before */
    const named = l => l.gravel >= 0.3 ? 'gravel' : l.mud >= 0.5 ? 'mud' : 'sand';
    function beds(S, x0, y0, x1, y1, n, every = 30) {
      return section(S, x0, y0, x1, y1, n).map(col => { const o = []; for (const l of col) { const h = l.z1 - l.z0, b = l.t < 0 ? -1 : Math.floor(l.t / every), a = o[o.length - 1], thin = a && a.n >= 0 && (a.z1 - a.z0 < 5e-4 || h < 5e-4);
          if (a && (a.n === b || (thin && b >= 0))) { const H = a.z1 - a.z0; for (const g of ['gravel', 'sand', 'mud']) a[g] = (a[g] * H + l[g] * h) / (H + h); a.z1 = l.z1; if (h > H) a.n = b; } else o.push({ ...l, n: b, old: b < 0 }); }
        for (const a of o) { a.kind = named(a); a.pure = a[a.kind]; } return o; });
    }
    /* The same run without the wall. twin(S) starts again with every setting S has had, at the same minutes, but no wall. It takes as long to sum as the run itself,
       so let it catch up a little in each frame: chase(T, S, steps) takes up to `steps` steps and says true once it is level with S. Then read where(T) */
    function twin(S) { const T = start({ ...S.p0, dam: null }); T.noWall = true; return T; }
    function chase(T, S, steps = 1) { for (let i = 0; i < steps && T.t < S.t - 1e-6; i++) { let k = S.log[0][1], next = S.t; for (const [t, q] of S.log) { if (t <= T.t + 1e-6) k = q; else { next = Math.min(next, t); break; } } step(T, { ...k, dam: null }, Math.min(0.12, next - T.t, S.t - T.t)); } return T.t >= S.t - 1e-6; }
    function run(p, k, minutes, frame = 0.12) { const S = start(p); for (let t = 0; t < minutes - 1e-9; t += frame) step(S, k, Math.min(frame, minutes - t)); return S; }
    const sinkMud = m => m / SINK / 3600;                       // hours for mud to sink m metres
    return { LX, LY, LAND, TOP, KIND, HOPPER, start, step, section, beds, twin, chase, books, where, run, sinkMud, setDam };
  })();

  /* ================= 5. SOIL =================
     Two strips of one hillside, 100 m from top to foot, each 1 m wide, 40 cells of 2.5 m. The last quarter flattens out. */
  const soi = (function () {
    const N = 40, DX = 2.5, LONG = 100;
    const ROCKD = 2650, SOILD = 1300;                          // kg/m3: rock and dry soil, so rock swells to about twice its room
    // Soil made from the rock below: 0.077 mm of rock a year when bare, falling to 1/e under 43 cm (Heimsath et al. 1997, Marin, California).
    // speed: granite 1, basalt faster, limestone faster; keep: share that stays as soil, the rest leaves dissolved. All but the granite speed are estimates
    const MADE0 = 0.077e-3, BLANKET = 0.435, ROCK = { granite: { speed: 1, keep: 0.85 }, limestone: { speed: 1.4, keep: 0.12 }, basalt: { speed: 1.6, keep: 0.75 } };
    const CREEP = 0.005;                                       // m2 a year, slow downhill creep (0.001 to 0.01 usual): estimate
    const PLOUGH = 0.03;                                       // m2 a year more on bare ploughed ground: each pass of the plough throws soil downhill: estimate
    const WASH = 0.035, POW = 1.3, LEN = 0.4;                   // rain wash: kg per m2 a year = WASH x rain mm x slope^1.3 x (distance/20 m)^0.4 x cover: set to give a few mm a year on a gentle ploughed field (1 to 4 mm)
    const COVER = 0.06;                                        // loss falls as e^(-0.06 x cover %) (published range 0.02 to 0.08); full cover cuts it 400 times
    const wet = rain => rain <= 0 ? 0 : 1.6 * rain / (rain + 600);                       // rock rots faster with rain, 1 at 1,000 mm: estimate
    function strip(slope, h0, cover, life, now) { const s = { h: new Float64Array(N).fill(h0), r: new Float64Array(N), dark: new Float64Array(N), clay: new Float64Array(N), age: new Float64Array(N), made: 0, lost: 0, trough: 0, dissolved: 0, rock: 0, cover, life: now === undefined ? life : now, h0, start: h0 * DX * SOILD * N };
      if (h0 > 0) { s.dark.fill(life ? Math.min(h0, 0.22) : 0); s.clay.fill(0.4 * Math.max(0, h0 - 0.22)); }   // soil that is there at the start is old soil
      let z = 0; const t = Math.tan(slope * Math.PI / 180); for (let i = N - 1; i >= 0; i--) { s.r[i] = z - h0; z += DX * t * (i >= 30 ? 0.12 + 0.528 * ((N - i) / 10 - 0.1) : 1); } return s; }   // rock surface, m
    function start(p) { const h0 = p.soil === undefined ? 0 : p.soil / 100; return tell({ t: 0, slope: clamp(p.slope, 0, 30), rock: ROCK[p.rock] ? p.rock : 'granite', rain: p.rain === undefined ? 1000 : p.rain,
      wild: strip(clamp(p.slope, 0, 30), h0, 95, true), yours: strip(clamp(p.slope, 0, 30), h0, p.cover === undefined ? 95 : p.cover, true, p.life !== false) }); }    // soil: cm at the start
    const fl = new Float64Array(N + 1), MID0 = 4, MID1 = 24;   // cells of the middle of the slope, 10 to 60 m from the top: `made`, `lost` and `mid` are all taken there
    const TICK = 0.5;                                          // years: the sums' own step, so the caller's does not matter
    function grow(s, Q, dt) {
      const K = ROCK[Q.rock], w = wet(Q.rain), h = s.h; let made = 0, lost = 0; const life = s.life ? 1 : 0.5, cov = Math.exp(-COVER * s.cover);
      // slope wash and creep across each cell's lower edge, kg per m of width per year; the strip can only lose the soil it has
      fl[0] = 0; for (let i = 0; i < N; i++) { const a = s.r[i] + h[i], b = i < N - 1 ? s.r[i + 1] + h[i + 1] : a - Math.max(0, (s.r[i - 1] + h[i - 1] - a)) * 0.8, S = Math.max(0, (a - b) / DX), x = (i + 1) * DX;
        const creep = ((s.life ? CREEP : CREEP * 0.3) + PLOUGH * Math.max(0, 1 - s.cover / 50)) * S / (1 - Math.min(0.9, (S / 1.2) ** 2)) * SOILD * Math.min(1, h[i] / 0.1);
        const room = WASH * Q.rain * Math.pow(S, POW) * Math.pow(x / 20, LEN) * cov * x * 1;                     // what the running water can carry past this edge
        const have = fl[i] + h[i] * DX * SOILD / dt * 0.5; fl[i + 1] = Math.min(creep + room, have); }
      for (let i = 0; i < N; i++) {
        const p = MADE0 * K.speed * w * life * Math.exp(-h[i] / BLANKET), rock = p * dt, net = (fl[i] - fl[i + 1]) * dt / DX / SOILD;          // m of rock turned; m of soil gained from the slope
        const up = rock * ROCKD / SOILD * K.keep; h[i] += up + net; if (h[i] < 0) h[i] = 0; s.r[i] -= rock; s.rock += rock * ROCKD * DX; s.dissolved += rock * ROCKD * DX * (1 - K.keep); if (i >= MID0 && i < MID1) { made += up; lost -= net; } (s.lostAt || (s.lostAt = new Float64Array(N)))[i] = -net / dt * 1000;
        // dark top: rotted plants mix down to about 25 cm in some hundreds of years; wash takes it first. Clay washes down over thousands
        const want = s.life ? Math.min(h[i], 0.25 * Math.min(1, 0.15 + s.cover / 100) * Math.min(1, Q.rain / 500)) : 0; s.dark[i] += Math.min(0, net) + (want - s.dark[i]) * (1 - Math.exp(-dt / 300)); s.dark[i] = clamp(s.dark[i], 0, h[i]);
        const cw = 0.45 * Math.max(0, h[i] - s.dark[i]); s.clay[i] += (cw - s.clay[i]) * (1 - Math.exp(-dt * w / 4000)); s.clay[i] = clamp(s.clay[i], 0, Math.max(0, h[i] - s.dark[i])); }
      s.trough += fl[N] * dt; s.made = made / (MID1 - MID0) / dt * 1000; s.lost = lost / (MID1 - MID0) / dt * 1000;
    }
    function step(Q, k, dtYears) {
      if (k.cover !== undefined) Q.yours.cover = clamp(k.cover, 0, 100); if (k.rain !== undefined) Q.rain = clamp(k.rain, 0, 3000); if (k.life !== undefined) Q.yours.life = !!k.life;
      Q.owed = (Q.owed || 0) + Math.max(0, dtYears); while (Q.owed >= TICK - 1e-9) { Q.owed -= TICK; grow(Q.wild, Q, TICK); grow(Q.yours, Q, TICK); Q.n = (Q.n || 0) + 1; Q.t = Q.n * TICK; } return tell(Q);
    }
    // made and lost: mm of soil a year, both over the middle of the slope. trough: kg caught at the foot since the start
    // thickness and layers of each cell, cm. Dark top (A), clay rich (B), broken rock (C); mass books in kg
    function tell(Q) {
      for (const s of [Q.wild, Q.yours]) { let m = 0, top = 0, foot = 0; s.cells = Array.from({ length: N }, (_, i) => { const h = 100 * s.h[i], A = 100 * s.dark[i], B = 100 * s.clay[i]; m += s.h[i] * DX * SOILD; if (i >= MID0 && i < MID1) top += h / (MID1 - MID0); if (i >= 33 && i < 39) foot += h / 6; return { cm: h, dark: A, clay: B, broken: h - A - B, z: s.r[i] + s.h[i] }; });
        s.kg = m; s.mid = top; s.foot = foot; s.gap = s.start + s.rock - s.dissolved - s.trough - m; }              // gap must stay 0
      if (Q.peg) { Q.wild.back = Q.wild.mid - Q.peg.wild; Q.yours.back = Q.yours.mid - Q.peg.yours; Q.since = Q.t - Q.peg.t; }
      return Q;
    }
    /* Every term of the two sums at one cell (default: the middle of the slope), so that a page can print them and get the printed result.
       made = bare x stone x rain x life x blanket x swell x keep, mm of soil a year. lost = what leaves past the lower edge less what comes in from above, mm a year */
    function terms(Q, who = 'yours', i = 14) {
      const s = Q[who], K = ROCK[Q.rock], h = s.h[i], T = { cell: i, at: (i + 0.5) * DX, soil: 100 * h, bare: MADE0 * 1000, stone: K.speed, rain: wet(Q.rain), life: s.life ? 1 : 0.5, blanket: Math.exp(-h / BLANKET), swell: ROCKD / SOILD, keep: K.keep };
      T.rock = T.bare * T.stone * T.rain * T.life * T.blanket; T.made = T.rock * T.swell * T.keep;
      const a = s.r[i] + h, b = i < N - 1 ? s.r[i + 1] + s.h[i + 1] : a, S = Math.max(0, (a - b) / DX), x = (i + 1) * DX; T.slope = S; T.washRate = WASH; T.fall = Q.rain; T.steep = Math.pow(S, POW); T.long = Math.pow(x / 20, LEN); T.cover = Math.exp(-COVER * s.cover); T.wash = WASH * Q.rain * T.steep * T.long * T.cover;   // kg per m2 a year that rain could carry off, were there soil enough
      T.creep = ((s.life ? CREEP : CREEP * 0.3) + PLOUGH * Math.max(0, 1 - s.cover / 50)) * S / (1 - Math.min(0.9, (S / 1.2) ** 2)) * SOILD * Math.min(1, h / 0.1); T.lost = s.lostAt ? s.lostAt[i] : 0; T.net = T.made - T.lost; return T;
    }
    // Put a peg in the soil: from now on `back` = cm gained since (minus = lost), `since` = years. For the walk back after a loss: peg(Q), then step(Q, { cover: 95 }, years)
    function peg(Q) { Q.peg = { t: Q.t, wild: Q.wild.mid, yours: Q.yours.mid }; return tell(Q); }
    // Years for YOUR strip to win back `cm` from where it stands, with this cover on (tried out on a copy; null if it does not come back in `most` years)
    function comeBack(Q, cm, cover = 95, most = 5000) { const C = JSON.parse(JSON.stringify(Q)); for (const k of ['wild', 'yours']) for (const f of ['h', 'r', 'dark', 'clay', 'age', 'lostAt']) if (Q[k][f]) C[k][f] = Float64Array.from(Q[k][f]); const h0 = Q.yours.mid; for (let y = 0; y < most; y += 5) { step(C, { cover }, 5); if (C.yours.mid - h0 >= cm) return C.t - Q.t; } return null; }
    // Years for the rock below to make `cm` of soil under a cover of `under` cm
    const yearsToMake = (cm, under, o = {}) => { const K = ROCK[o.rock || 'granite']; return cm / 100 / (MADE0 * K.speed * wet(o.rain === undefined ? 1000 : o.rain) * (o.life === false ? 0.5 : 1) * Math.exp(-under / 100 / BLANKET) * ROCKD / SOILD * (o.full ? 1 : K.keep)); };
    function run(p, k, years) { const Q = start(p); return step(Q, k || {}, years); }
    return { N, DX, start, step, run, terms, peg, comeBack, yearsToMake, ROCK, MADE0, BLANKET };
  })();

  return { YR, DAY, phy, che, age, dep, soi };
})();

  /* ============================================================
     3 · RIVER, WIND, ICE: ONE RACE
     ============================================================ */
  const LU = 0.0245, LX0 = -0.80, LANE = { river: -0.330, wind: 0.010, ice: 0.350 }, LW = 0.26, BIGX = 2.4, LOADS = ['mud', 'sand', 'gravel', 'cobbles', 'boulder'], AGET = 25, LNAME = { river: 'the river', wind: 'the wind', ice: 'the glacier' };
  function ageSetup(S) { S.run = (S.run || 0) + 1; S.age = M2.age.start({ stone: S.p.bigstone }); S.clk = 0; S.slid = 0; M2.age.step(S.age, S.p, 0); S.hist = []; S.lift = null; }
  const DKX = i => -0.615 + i * 0.41, DKY = -0.660;                       // the desk: three speeds and the clock
  const ageH = p => ({ river: p.river, wind: p.wind, ice: p.ice });
  /* a stone put on late is still on its way when the clock of the race ends: the clock then runs on until it is home */
  const ageLate = S => { const w = ageEnd(S.p); return w.flatMap(l => S.age.lanes[l].slice(4).filter(q => q.here !== false && q.arrived == null).map(q => ({ l, q }))); }, ageOver = S => S.ta > AGET + 1 && !ageLate(S).length;
  function ageRun(S, dt) { const L = ageLate(S); if (!L.length) { S.late = 0; return; } if (L.some(v => !(v.q.speed > 0))) M2.age.step(S.age, ageH(S.p), 1e-6); const need = Math.max(...L.map(v => (M2.age.LONG - v.q.x) / Math.max(1e-9, v.q.speed))); if (!S.late) S.late = need * 1.002 / 5; const d = Math.min(need * 1.001, S.late * dt); if (!(d > 0) || !isFinite(d)) return; M2.age.step(S.age, ageH(S.p), d); S.clk += d; S.slid += S.p.ice / 86400 * d; }
  function ageStep(S, dt) { const p = S.p; if (S.ta > AGET + 1.05) { ageRun(S, dt); return; } if (S.ta < 1) return; const a = M2.age.clock(S.ta - 1 - dt, { ice: p.ice }).t, b = M2.age.clock(S.ta - 1, { ice: p.ice }).t; let left = b - a; const n = Math.max(1, Math.min(24, Math.ceil(left / 0.4))); for (let i = 0; i < n; i++) M2.age.step(S.age, ageH(p), left / n); S.clk += b - a; S.slid += p.ice / 86400 * (b - a); }
  const ageEnd = p => M2.age.movers(p.bigstone, ageH(p));
  const longSay = s => s < 100 ? s.toFixed(0) + ' seconds' : s < 5400 ? (s / 60).toFixed(0) + ' minutes' : s < 172800 ? (s / 3600).toFixed(0) + ' hours' : (s / 86400).toFixed(0) + ' days', HOW = { stay: 'stays put', hop: 'hops', roll: 'rolls', hang: 'hangs in it', ride: 'rides, frozen in' };
  const aheadBy = (LA, r, k = 4) => LA[k] && LA[k].arrived != null ? 0 : Math.max(0, LA.length - 1 - k) * r * 2.25, bigR = d => Math.max(0.05, d / 2) * LU * BIGX;               // when more stones ride in one lane, they ride in a row, its own in front
  const HEAPX = { river: [69.0, 66.6, 63.8, 61.2], wind: [66.5, 63.0, 61.0, 60.6] };                                // where each heap comes to rest: fine things furthest
  function drawAgents(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, Q = S.age, nar0 = g.w < K0.NARROW;
    const sc = G.scene(S, 'agents' + p.bigstone + nar0, K => {
      const T = K.T, sky = K.sky({ elevation: 42, azimuth: 218, clouds: 0.25, haze: 0.45 }), back = A.backdrop(K); void back; void sky; const w = 1.86, d = 1.12, X = m => LX0 + m * LU;
      const inL = (y, c) => Math.abs(y - c) / (LW / 2), hf = (u, v) => { const x = (u - 0.5) * w, y = (v - 0.5) * d + 0.02, r = inL(y, LANE.river), i = inL(y, LANE.ice), n = A.fbm(x * 9, y * 9, 4, 3) - 0.45; let z = 0.020 * n; z -= 0.040 * A.smooth(1.0, 0.72, r); z -= 0.022 * A.smooth(1.05, 0.90, i); z += 0.10 * A.smooth(1.05, 1.5, i) * (0.4 + A.ridge(x * 3 + 2, y * 3, 5, 41)) * (y > LANE.ice ? 1.6 : 0.15); const wd = A.smooth(1.0, 0.8, inL(y, LANE.wind)); z = z * (1 - wd) + wd * (0.004 + 0.0035 * Math.sin(x * 95 + 4 * A.noise(x * 6, y * 9, 7))); return z; };
      const tint = (u, v, z, s, n) => { const x = (u - 0.5) * w, y = (v - 0.5) * d + 0.02, f = A.fbm(x * 8, y * 8, 4, 20), f2 = A.fbm(x * 40, y * 40, 2, 25), k = 0.86 + 0.28 * n; let c = A.mix3([104, 130, 66], [146, 150, 88], A.smooth(0.35, 0.65, f)); c = A.mix3(c, [150, 134, 104], A.smooth(0.98, 0.75, inL(y, LANE.river))); c = A.mix3(c, [222, 194, 140], A.smooth(1.15, 0.95, inL(y, LANE.wind) + 0.2 * (f2 - 0.5))); const i = A.smooth(1.7, 1.1, inL(y, LANE.ice)) ; c = A.mix3(c, [142, 138, 134], Math.max(i, A.smooth(0.46, 0.52, y))); c = A.mix3(c, [238, 243, 249], A.smooth(0.05, 0.10, z + 0.05 * (f - 0.5)) * A.smooth(1.8, 1.0, s)); return [c[0] * k, c[1] * k, c[2] * k]; };
      const st = A.strata({ s: 0.03, len: w }), L = A.land(K, { w, d, nx: 300, ny: 150, base: -0.12, h: hf, tint, px: 1200, grain: 14, at: [0, 0.02, 0], cut: { s: st, e: st, w: st, n: st } });
      // the river: moving water between its banks. The faster it runs, the whiter it is
      const wm = A.water(K, { tile: 5, ar: 0.5, chop: 0.5, m: { color: '#4FA6C0', opacity: 0.34, roughness: 0.08 } }), rw = K.mesh(new T.PlaneGeometry(X(59.6) + w / 2, LW * 0.93), wm, { at: [(X(59.6) - w / 2) / 2, LANE.river, -0.008], order: 3, cast: false }), foam = K.swarm(260, 0.0030, new T.MeshBasicMaterial({ color: '#F4FBFF', transparent: true, opacity: 0.55, depthWrite: false }), { seg: 6, cast: false, order: 4 }), wf = K.plane(LW * 0.93, 0.030, 'liquid', { at: [X(59.6), LANE.river, -0.024], rot: [Math.PI / 2, Math.PI / 2, 0], order: 3, m: { color: '#2F7FA0', opacity: 0.6 }, cast: false }); void wf;
      // wind: streaks of blown dust
      const dust = K.swarm(300, new T.CylinderGeometry(0.0006, 0.0006, 1, 5).rotateZ(Math.PI / 2), new T.MeshBasicMaterial({ color: '#FFF3D8', transparent: true, opacity: 0.5, depthWrite: false }), { cast: false, order: 4 });
      // the glacier: a tongue of blue-white ice, cracked across, dirty along its sides, with the stones frozen in it
      const iceG = new T.PlaneGeometry(1.52, LW * 1.02, 190, 34), IP = iceG.attributes.position; const iceZ = (x, y) => { const e = 1 - Math.pow(Math.abs(y - LANE.ice) / (LW * 0.51), 3.2), sn = A.smooth(X(61.5), X(52), x); return -0.018 + 0.135 * Math.sqrt(Math.max(0, e)) * Math.pow(sn, 0.55); }; const crv = (x, y) => { const q = (x + 0.10 * Math.cos((y - LANE.ice) / LW * 2.6)) * 17 + 0.8 * A.noise(x * 7, y * 9, 5), f = Math.abs(q - Math.round(q)); return A.smooth(0.10, 0.02, f) * A.smooth(0.35, 0.6, A.noise(Math.round(q) * 3.1, 2, 6)); };
      const ice = K.mesh(iceG, new T.MeshPhysicalMaterial({ color: '#FFFFFF', vertexColors: true, roughness: 0.38, clearcoat: 0.35, envMapIntensity: 0.9 }), { at: [0, 0, 0] }), ic = new T.BufferAttribute(new Float32Array(IP.count * 3), 3); iceG.setAttribute('color', ic); let ilast = -9; const x0i = X(-2) + 0.76; const iceSet = s => { for (let i = 0; i < IP.count; i++) { const gx = (i % 191) / 190 * 1.52 + X(-2), gy = LANE.ice + (0.5 - Math.floor(i / 191) / 34) * LW * 1.02, m = gx - s * LU, c = crv(m, gy), z = iceZ(gx, gy) - 0.020 * c + 0.006 * (A.fbm(m * 22, gy * 22, 3, 8) - 0.5), ed = Math.abs(gy - LANE.ice) / (LW * 0.51), dirt = A.smooth(0.72, 1.0, ed + 0.12 * A.noise(m * 30, gy * 30, 3)) * 0.65 + A.smooth(X(55), X(61), gx) * 0.35; IP.setXYZ(i, gx, gy, z); const b = A.mix3(A.mix3([0.86, 0.92, 0.97], [0.36, 0.66, 0.84], c), [0.36, 0.33, 0.30], dirt); ic.setXYZ(i, Math.pow(b[0], 1.9), Math.pow(b[1], 1.9), Math.pow(b[2], 1.9)); } IP.needsUpdate = ic.needsUpdate = true; iceG.computeVertexNormals(); }; void x0i;
      // the loads: the small ones as many grains, drawn far larger than life; the big stone at its true size
      const N = 54, R = { mud: 0.0030, sand: 0.0040, gravel: 0.0068, cobbles: 0.0125 }, sw = {}, big = {}; ['river', 'wind', 'ice'].forEach(l => { sw[l] = {}; LOADS.slice(0, 4).forEach(k => { sw[l][k] = (k === 'cobbles' || k === 'gravel' ? A.pebbles(K, k === 'cobbles' ? 16 : N, R[k], GRAIN[k]) : K.swarm(N, R[k], 'matt', { seg: 8, m: { color: GRAIN[k], roughness: 0.8 } })); }); const r = Math.max(0.05, p.bigstone / 2) * LU * BIGX; big[l] = A.rock(K, 'granite', { size: r, seed: 6, round: 14, res: 256, detail: 30, dim: [1, 0.9, 0.85] }); big[l].more = [0, 1].map(i => A.rock(K, 'granite', { size: r, seed: 8 + i * 5, round: 14, res: 128, detail: 24, dim: [1, 0.9, 0.85] })); });
      // the start line and the finish, where each heap is caught
      [0, 60].forEach(m => { const q = K.box([0.004, d * 0.94, 0.0012], 'plastic', { at: [X(m), 0.02, 0.026], m: { color: m ? '#E8483A' : '#F4F6F8' }, bevel: 0, cast: false }); q.visible = false; (m ? [1] : [-1, 1]).forEach(e => { K.cyl(0.0035, 0.13, 'plastic', { at: [X(m), 0.02 + e * d * 0.485, -0.005], m: { color: '#F4F6F8' } }); K.box([0.050, 0.002, 0.030], 'plastic', { at: [X(m) + 0.026, 0.02 + e * d * 0.485, 0.108], m: { color: m ? '#E8483A' : '#2FA860' }, bevel: 0 }); }); });
      const HP = {}; ['river', 'wind', 'ice'].forEach(l => { HP[l] = {}; (l === 'ice' ? ['all'] : LOADS.slice(0, 4)).forEach((k, i) => { const big = l === 'ice', r = big ? 0.085 : [0.040, 0.044, 0.042, 0.038][i], h = big ? 0.050 : [0.018, 0.028, 0.028, 0.026][i], pts = []; for (let q = 0; q <= 14; q++) { const u = q / 14; pts.push([r * u, h * Math.pow(1 - u, 1.15) * (1 + 0.18 * Math.sin(u * 9))]); } const m = K.lathe(pts.reverse(), 'matt', { seg: 40, m: { color: big ? '#8C8378' : GRAIN[k], roughness: 0.95 } }); const P = m.geometry.attributes.position; for (let q = 0; q < P.count; q++) { const x = P.getX(q), y = P.getY(q), f = 1 + 0.22 * (A.noise(x * 90 + 9 + i, y * 90 + 4, 6) - 0.5); P.setXYZ(q, x * f, y * f * (big ? 1.15 : 1.5), P.getZ(q) * (0.9 + 0.25 * A.noise(x * 60 + 3, y * 60 + i, 8))); } m.geometry.computeVertexNormals(); m.visible = false; HP[l][k] = Object.assign(m, { hr: r, hh: h }); }); });
      const mt = {}; [['river', 'RIVER, m/s'], ['wind', 'WIND, m/s'], ['ice', 'GLACIER, m a day']].forEach(([l, n], i) => { mt[l] = K.meter(n, { at: [DKX(i), DKY + 0.02, -0.12], w: 0.330, h: 0.130 }); mt[l].visible = !nar0; }); [0, 1, 2].forEach(i => { K.rod([DKX(i) - 0.155, DKY - 0.085, -0.104], [DKX(i) + 0.155, DKY - 0.085, -0.104], 0.0042, 'chrome'); }); const ck = K.meter('TIME', { at: [DKX(3), DKY + 0.02, -0.12], w: 0.360, h: 0.130 }); ck.visible = !nar0; K.box([1.70, 0.26, 0.012], 'wood', { at: [0.0, DKY - 0.015, -0.126], bevel: 0.003 });
      let lt = 0, ph = 0;
      return s => { const Q = s.age, t = s.ta, dt = Math.max(0, t - lt); lt = t; ph += dt * Math.min(1.6, s.p.river * 0.35); wm.flow.offset.set(-ph * 1.4, 0); rw.visible = wf.visible = s.p.river > 0; wm.normalScale.set(0.2 + s.p.river * 0.14, 0.2 + s.p.river * 0.14); let n = 0; const fn = Math.round(260 * clamp((s.p.river - 2) / 6, 0, 1)); for (let i = 0; i < fn; i++) { const f = (A.hash(i, 1, 21) + ph * (0.7 + 0.5 * A.hash(i, 2, 21)) * 0.6) % 1; foam.at(n++, -w / 2 + f * (X(59) + w / 2), LANE.river + (A.hash(i, 3, 21) - 0.5) * LW * 0.84, -0.006, [1 + s.p.river * 0.5, 1, 0.3]); } foam.done(n);
        n = 0; const wn = Math.round(300 * clamp((s.p.wind - 2) / 28, 0, 1)); for (let i = 0; i < wn; i++) { const f = (A.hash(i, 4, 21) + t * (0.10 + 0.020 * s.p.wind) * (0.7 + 0.6 * A.hash(i, 5, 21))) % 1; dust.at(n++, -w / 2 + f * w, LANE.wind + (A.hash(i, 6, 21) - 0.5) * LW * 0.95, 0.012 + 0.085 * Math.pow(A.hash(i, 7, 21), 1.8), [0.02 + 0.0022 * s.p.wind, 1, 1]); } dust.done(n);
        if (Math.abs(s.slid - ilast) > 0.12 || s.slid < ilast) { ilast = s.slid; iceSet(s.slid); }
        ['river', 'wind', 'ice'].forEach(l => { const LA = Q.lanes[l]; if (l === 'ice') { const m = HP.ice.all, on = LA.filter((q, k) => k < 4 && q.arrived != null).length; m.visible = on > 0; m.position.set(X(62.0), LANE.ice, -0.012); m.scale.setScalar(0.5 + 0.125 * on); } big[l].more.forEach((m, i) => { m.visible = !!LA[5 + i]; }); LA.forEach((q, k) => { if (k > 4) { const m = big[l].more[k - 5]; if (!m) return; const r = Math.max(0.05, q.d / 2) * LU * BIGX, xx = X(q.arrived != null ? 63.6 : Math.max(2.2, q.x)) + aheadBy(LA, r, k), yy = LANE[l] + (q.arrived != null ? (k === 5 ? -1 : 1) * r * 1.12 : 0); if (s.lift && s.lift.l === l && s.lift.i === k && s.lift.at) { m.position.set(s.lift.at[0], s.lift.at[1], 0.12); return; } m.position.set(xx, yy, (l === 'ice' ? (q.arrived != null ? -0.004 : Math.max(-0.012, iceZ(xx, yy) - r * 0.35)) : l === 'river' ? -0.036 : 0.003) + m.low * 0.94); return; } const yl = LANE[l], arr = q.arrived != null, hp = l === 'ice' ? null : HP[l][LOADS[k]]; if (hp) { hp.visible = arr; hp.position.set(X(HEAPX[l][k]), yl, l === 'river' ? -0.037 : 0.002); } const gone = q.here === false; if (k === 4) { big[l].visible = !gone && true; if (s.lift && s.lift.l === l && !(s.lift.i > 4) && s.lift.at) { big[l].position.set(s.lift.at[0], s.lift.at[1], 0.12); return; } const r = Math.max(0.05, q.d / 2) * LU * BIGX, xx = X(arr ? 63.2 : Math.max(2.2, q.x)) + aheadBy(LA, r), g0 = l === 'ice' ? (arr ? -0.004 : Math.max(-0.012, iceZ(xx, yl) - r * 0.35)) : l === 'river' ? -0.036 : 0.003; big[l].position.set(xx, yl + (l === 'ice' ? 0.0 : 0.0), g0 + big[l].low * 0.94); big[l].rotation.set(0, l !== 'ice' && q.how === 'roll' ? q.x * LU / r : 0.3, 0.5); return; }
            const S2 = sw[l][LOADS[k]], cnt = k === 3 ? 16 : N, yk = yl + [0.095, 0.052, -0.052, -0.095][k], hopH = q.how === 'hop' ? (l === 'wind' ? 0.030 : 0.010) : 0, sus = q.how === 'hang'; for (let i = 0; i < cnt; i++) { const h = m => A.hash(i, m, 30 + k), a = h(1) * TAU, rr = Math.sqrt(h(2)) * (k === 3 ? 0.030 : 0.025), pile = (0.025 - rr) * 0.8; let x, y, z; const base = l === 'river' ? -0.036 : l === 'wind' ? 0.004 : 0;
              if (l === 'ice') { const mx = arr ? 60.6 + 3.0 * h(3) : q.x + (rr * Math.cos(a)) / LU; if (arr) { const hr = 0.088 * Math.sqrt(h(2)); x = X(62.0) + hr * Math.cos(a); y = yl + hr * Math.sin(a) * 1.15; z = -0.012 + 0.050 * Math.pow(Math.max(0, 1 - hr / 0.088), 1.15) + R[LOADS[k]] * 0.35; } else { x = X(mx); y = yk + rr * Math.sin(a); z = iceZ(x, y) + R[LOADS[k]] * 0.4; } }
              else if (arr) { const hr = hp.hr * Math.sqrt(h(2)) * 1.02, hz = hp.hh * Math.pow(Math.max(0, 1 - hr / hp.hr), 1.15); x = X(HEAPX[l][k]) + hr * Math.cos(a); y = yl + hr * Math.sin(a) * 1.5; z = base + hz + R[LOADS[k]] * 0.30; }
              else { const go = q.speed > 0, sp = go ? Math.min(14, 2 + q.x * 0.30) : 0, f = (h(6) + t * 1.7) % 1; x = X(clamp(q.x + (h(7) - 0.5) * sp + (go ? 0 : rr * Math.cos(a) / LU), -1.5, 60)); y = yk + rr * Math.sin(a) * (go ? 1.5 : 1); z = base + (go ? (sus ? (l === 'wind' ? 0.02 + 0.07 * h(8) : 0.004 + 0.022 * h(8)) : hopH * 4 * f * (1 - f) + R[LOADS[k]] * 0.6) : pile + R[LOADS[k]] * 0.5); }
              S2.at(i, x, y, z); } S2.done(cnt); }); });
        mt.river.show(s.p.river.toFixed(1), '', '#8FD0FF'); mt.wind.show(s.p.wind.toFixed(0), '', '#FFE0A0'); mt.ice.show(s.p.ice.toFixed(1), '', '#DCEBFF'); ck.show(longSay(s.clk), '', '#7CF0B0'); };
    }, { radius: 1.1, focus: [0, 0, 0], frame: [[-0.84, -0.76, -0.12], [0.88, 0.50, 0.10]], view: { theta: -1.46, phi: 0.60 }, frameN: [[-0.86, -0.76, -0.12], [0.92, 0.50, 0.10]] });
    if (nar0) sc.o.view = { theta: -1.50, phi: 0.98 };
    G.draw(g, S, sc, {});
    const nar = g.w < K0.NARROW, X = m => LX0 + m * LU, LB = []; ['river', 'wind', 'ice'].forEach(l => { const all = Q.lanes[l].slice(4).filter(q => q.here !== false), b = all[0]; if (!b || (S.lift && S.lift.l === l && S.lift.at)) return; const x = b.arrived != null ? 63.2 : Math.max(2.2, b.x), told = b.arrived != null || (S.ta > 5 && (b.x > 0.4 || S.clk > 60)); const many = all.length > 1 ? all.length + ' big stones' : 'the big stone'; LB.push({ at: [X(x) + aheadBy(Q.lanes[l], bigR(b.d)), LANE[l], l === 'ice' ? 0.14 : 0.05], text: !told ? (nar ? 'big stone' : many) : nar ? (b.arrived != null ? 'home' : HOW[b.how]) : many + ' ' + (b.arrived != null ? 'got here after ' + longSay(b.arrived) : all.length > 1 ? { 'stays put': 'stay put', 'rides, frozen in': 'ride, frozen in', rolls: 'roll' }[HOW[b.how]] || HOW[b.how] : HOW[b.how]), side: 't', r: 6, colour: l === 'river' ? '#8FD0FF' : l === 'wind' ? '#FFE0A0' : '#DCEBFF' }); if (!nar) { const got = Q.lanes[l].filter((q, i) => i < 4 && q.arrived != null).map(q => q.name); LB.push({ at: [X(l === 'ice' ? 60 : 62), LANE[l] - 0.05, 0.02], text: got.length === 4 ? (l === 'ice' ? 'all of it, in one jumbled heap' : 'all four small loads, sorted by size') : got.length ? got.join(' and ') + (got.length > 1 ? ' are' : ' is') + ' home' : '', side: 'b' }); } });
    if (!nar && S.ta < 1.5) LOADS.slice(0, 4).forEach((k, i) => LB.push({ at: [X(0), LANE.river + [0.095, 0.052, -0.052, -0.095][i], -0.02], text: k + ['', '', ', 1 cm', ', 10 cm'][i], side: 'l', colour: GRAIN[k] }));
    if (nar) [['river', 'river ' + (+p.river).toFixed(1), p.river / 8, '#8FD0FF'], ['wind', 'wind ' + p.wind, p.wind / 40, '#FFE0A0'], ['ice', 'ice ' + (+p.ice).toFixed(1), p.ice / 3, '#DCEBFF']].forEach(([l, t, f, c], i) => LB.push({ at: [DKX(i) + 0.02, DKY + 0.05, -0.104], text: t, side: 't', r: 2, colour: c }));
    G.labels(g, S, LB); [['river', p.river / 8], ['wind', p.wind / 40], ['ice', p.ice / 3]].forEach(([l, f], i) => G.handle(g, S, [DKX(i) - 0.155 + 0.31 * f, DKY - 0.085, -0.104], 'speed-' + l, { r: nar ? 10 : 12 })); ['river', 'wind', 'ice'].forEach(l => Q.lanes[l].forEach((b, k) => { if (k < 4 || b.here === false || b.arrived != null) return; const r = bigR(b.d), L1 = S.lift && S.lift.l === l && (S.lift.i || 4) === k && S.lift.at; G.handle(g, S, L1 ? [S.lift.at[0], S.lift.at[1], 0.14] : [X(Math.max(2.2, b.x)) + aheadBy(Q.lanes[l], r, k), LANE[l], l === 'ice' ? 0.10 : 0.03], 'big-' + l + (k > 4 ? '-' + k : ''), { r: nar ? 9 : 14 }); }));
    const who = ['river', 'wind', 'ice'].filter(l => Q.lanes[l][4].arrived != null), kg = Q.mass, end = ageOver(S), late = S.ta > AGET + 1 && !end;
    K0.header(g, S.ta < 1 ? (nar ? 'Who moves the big stone?' : 'Three lanes, 60 m long, and the same five loads: who can move the big stone?') : S.clk < 20 && S.ta < 6 ? 'They are off: watch what each lane takes' : who.length ? (nar ? 'Big stone home, by ' : 'The big stone has been carried 60 m by ') + who.map(l => LNAME[l]).join(' and by ') : end ? 'Nobody moved the big stone' : late && S.clk > 900 ? 'Still on its way: the big stone has gone ' + Math.max(...ageLate(S).map(v => v.q.x)).toFixed(0) + ' of 60 m' : S.clk < 900 ? (Q.lanes.river[1].how === 'stay' && Q.lanes.river[1].arrived == null ? (nar ? 'Too slow to move even sand' : 'The river is too slow to move even sand') : (nar ? 'River takes ' : 'The river rolls what it can: ') + LOADS.filter((k, i) => i < 4 && Q.lanes.river[i].start <= p.river).join(', ')) + (nar ? '' : Q.lanes.wind[1].start > p.wind ? '; the wind cannot lift even sand' : '; the wind takes only ' + (Q.lanes.wind[2].start > p.wind ? 'sand and dust' : 'the small stones')) : p.ice > 0 ? 'After ' + longSay(S.clk) + (nar ? ': ice crept ' : ' the ice has crept ') + S.slid.toFixed(S.slid < 3 ? 1 : 0) + ' m' + (nar ? '' : ', with everything still in it') : 'The ice stands still: nothing in it moves',
      (nar ? 'stones 2.4 times too large, grains more · ' : 'stones drawn 2.4 times too large, small grains far larger · ') + longSay(S.clk) + ' · the big stone is ' + p.bigstone.toFixed(1) + ' m across and weighs ' + (kg < 1000 ? kg.toFixed(0) + ' kg' : (kg / 1000).toFixed(0) + ' tonnes'));
  }

  /* ============================================================
     2 · WHERE DID THE ROCK GO?
     ============================================================ */
  const HILLU = 0.0125, HX = -0.1325, HD = 0.36, CHE_END = 1e5, GROW = 19, LAYS = { meet: [[30, 0, 54, 62], [74, 0, 54, 62]], apart: [[26, 0, 26, 80], [66, 0, 66, 80]], cross: [[22, 10, 70, 70], [68, 0, 34, 85], [84, 0, 84, 50]], one: [[50, 0, 50, 80]], none: [] };
  const COVERS = { bare: { name: 'bare rock', what: 'bare rock' }, grass: { name: 'grass', what: 'grass and soil' }, forest: { name: 'forest', what: 'forest and deep soil' } }, STONES = { limestone: 'limestone', granite: 'granite', sandstone: 'quartz sandstone' };
  const cutsOf = p => p.cuts ? p.cuts.split(';').filter(Boolean).map(q => { const v = q.split(',').map(Number); return { x0: v[0] / 100, z0: v[1] / 100, x1: v[2] / 100, z1: v[3] / 100 }; }) : [];
  const cutsSay = a => a.map(q => q.map(Math.round).join(',')).join(';');
  function cheSetup(S) { S.run = (S.run || 0) + 1; S.che = M2.che.start({ rock: S.p.hill, cover: S.p.cover, cracks: cutsOf(S.p) }); M2.che.step(S.che, { rain: S.p.rain }, 1e-3); S.yr = 0; S.cup = null; S.dry = 0; S.hist = [[0, 0, 0]]; S.auto = true; }
  const yearsAt = t => CHE_END * Math.pow(clamp(t / GROW, 0, 1), 2.2);
  function cheStep(S, dt) {
    const p = S.p; if (S.cup) { S.dry = Math.min(1, S.dry + dt / 3.2); } if (S.ta < 1.2) return; const a = yearsAt(S.ta - 1.2 - dt), b = yearsAt(S.ta - 1.2), d = b - a; if (d > 0 && S.yr < CHE_END) { M2.che.step(S.che, { rain: p.rain }, d); S.yr += d; S.rate = d / dt; const h = S.hist[S.hist.length - 1]; if (S.ta - (h[3] || 0) > 0.15) S.hist.push([S.yr, S.che.room, S.che.gone, S.ta]); }
    if (S.yr >= CHE_END - 1 && !(S.cup && S.cup.yr >= CHE_END - 1)) carryCup(S);
  }
  function carryCup(S) { S.cup = { mg: S.che.spring, at: S.ta, rain: S.p.rain, yr: S.yr }; S.dry = 0; }
  const cheEnd = p => { const k = JSON.stringify([p.hill, p.cover, p.cuts, p.rain]); if (cheEnd.k === k) return cheEnd.v; const C = M2.che.run({ rock: p.hill, cover: p.cover, cracks: cutsOf(p) }, { rain: p.rain }, CHE_END); cheEnd.k = k; return (cheEnd.v = { room: C.room, mg: C.spring, gone: C.gone, carried: C.carried, low: C.lowered, skin: C.skin, cracks: C.wall / 1e6 }); };
  const wideSay = m => m < 0.01 ? (m * 1000).toFixed(1) + ' mm' : m < 1 ? (m * 100).toFixed(0) + ' cm' : m.toFixed(1) + ' m', yrSay = y => y < 1000 ? y.toFixed(0) + ' years' : fmtN(Math.round(y / 100) * 100) + ' years';
  /* inside the widest place, once a person fits: the same width the model has reached, in a passage one tenth of true size */
  const FITS = 1.8, inCave = S => S.p.setup === 'chemical' && S.p.look === 'cave' && S.che && S.che.room >= FITS;
  function drawCave(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, C = S.che, nar = g.w < K0.NARROW, UU = 0.1, W = Math.round(C.room * 10) / 10;
    const sc = G.scene(S, 'cave' + p.cover, K => { const R = A.caveRoom(K, { k: UU }); return s => { R.show({ W: s.che.room, t: s.ta, wet: s.p.rain > 0 ? 1 : 0, bare: s.p.cover === 'bare', eye: s.cam && s.cam.eye }); s.cave = R; }; }, { radius: 1, focus: [0, 0.1, 0.2], env: 0, key: 0.01, rim: 0, view: { theta: -1.60, phi: 0.035 } });
    const w2 = clamp(W * 0.42, 1.05, 2.3) * UU; sc.o.id = 'cave' + Math.round(W * 2); sc.o.frame = [[-w2, 0.0, 0.02], [w2, 0.14, clamp(1.35 + W * 0.36, 2.0, 3.6) * UU]]; sc.o.frameN = [[-w2 * 0.8, 0.0, 0.0], [w2 * 0.8, 0.14, clamp(1.35 + W * 0.40, 2.0, 3.9) * UU]];
    if (S.cam && S.cam._fit) { S.cam.theta = clamp(S.cam.theta, -1.74, -1.46); S.cam.phi = clamp(S.cam.phi, 0.0, 0.13); }      // in here only the head turns: the walls stay round the viewer
    G.draw(g, S, sc, { bg: '#0B0E12' }); const R = S.cave, LB = []; if (R) { LB.push({ at: R.head, text: nar ? '1.75 m tall' : 'a person, 1.75 m tall', side: 't', r: 14 }); if (!nar && W > 2.6) { LB.push({ at: [-0.25 * UU, 1.4 * UU, R.high * 0.93], text: 'day comes down the shaft', sub: 'the crack you sawed', side: 'r', r: 26, colour: '#FFF1CC' }); LB.push({ at: [-R.half * 0.75, -0.02, 0.022], text: p.rain > 0 ? 'the stream carries the rock out' : 'the stream has dried up', sub: p.rain > 0 ? 'and looks perfectly clear' : null, side: 'b', r: 10, colour: '#BFE2FF' }); LB.push({ at: [-R.half * 0.80, 0.16, R.high * 0.50], text: 'hollows left by running water', side: 'l', r: 22 }); } }
    G.labels(g, S, LB); if (R) G.handle(g, S, [0, 0.62, 0.17], 'enter', { r: nar ? 11 : 13 });
    K0.header(g, nar ? 'Your crack is now ' + wideSay(C.room) + ' wide' : 'This room was a crack as thin as a hair. Now it is ' + wideSay(C.room) + ' wide', (nar ? 'person to scale · ' : 'room drawn from its width, person to scale · ') + yrSay(S.yr) + (nar ? '' : ' · the rock went out one particle at a time, in clear water'));
  }
  function drawChemical(S, g) {
    if (inCave(S)) { drawCave(S, g); return; }
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, C = S.che, nar = g.w < K0.NARROW;
    const sc = G.scene(S, 'chem' + p.hill + p.cover + nar, K => {
      const T = K.T; K.lab({ w: 1.8, d: nar ? 1.6 : 0.95 }); K.box([1.50, HD + 0.02, 0.035], 'wood', { at: [HX, 0.06, 0.0175], bevel: 0.005, m: { color: '#9C7A58' } }); const H = A.caveHill(K, { at: [HX, 0.06, 0.035 + 0.04], u: HILLU, d: HD, rock: p.hill, cover: p.cover });
      // the spring runs off the block into a cup; the cup goes to a hot plate, and what is left goes on the scales
      const m = [HX + H.mouth[0], 0.06 + H.mouth[1], 0.075 + H.mouth[2]], fall = (() => { const w = A.water(K, { tile: 1, chop: 1.0, m: { opacity: 0.85, side: T.DoubleSide } }); w.flow.repeat.set(1, 2); return K.mesh(new T.PlaneGeometry(0.020, 1).translate(0, -0.5, 0), w, { at: [m[0], m[1] - 0.006, m[2] + 0.004], rot: [Math.PI / 2, 0, 0], order: 4, cast: false }); })(), basin = K.beaker(0.040, 0.050, { at: [m[0], m[1] - 0.012, 0], scale: false });
      const plate = K.hotplate({ at: [0.765, -0.10, 0] }), cup = K.group(), glass = K.beaker(0.046, 0.075, { in: cup, scale: false }), crust = K.cyl(0.0415, 0.0024, 'plaster', { in: cup, at: [0, 0, 0.0022], bevel: 0, m: { color: '#F6F1E4', bumpMap: K.tex.stone(), bumpScale: 3 } }), rimC = K.lathe([[0.0442, 0.004], [0.0448, 0.024], [0.0438, 0.024], [0.0432, 0.004]], 'plaster', { in: cup, m: { color: '#F6F1E4', transparent: true, opacity: 0.8 } }), steam = K.puffs(18, { spread: 0.018, rise: 0.12, size: 0.036, alpha: 0.32, life: 2.0 });
      const tm = K.meter('YEARS', { at: [nar ? -0.42 : -0.640, nar ? -0.62 : -0.365, 0], w: nar ? 0.44 : 0.270, h: nar ? 0.20 : 0.118 }), cal = K.meter('WIDEST PLACE', { at: [nar ? 0.10 : -0.345, nar ? -0.62 : -0.365, 0], w: nar ? 0.44 : 0.270, h: nar ? 0.20 : 0.118 }), mt = K.meter('LEFT BY A LITRE, mg', { at: [-0.050, -0.365, 0], w: 0.270, h: 0.118 }); mt.visible = !nar;
      const win = A.scope(K, { at: [0.765, 0.14, 0], h: 0.385, r: 0.125, n: 384, mm: 1 }); win.print('THE WALL OF A CRACK', 'this circle is 1 mm across'); const P = win.P, grn = p.hill === 'granite', sst = p.hill === 'sandstone'; for (let a = 0; a < 15; a++) for (let b = 0; b < 15; b++) { const h = k => A.hash(a, b, 300 + k), x = ((b + 0.5 * (a % 2) + 0.6 * (h(1) - 0.5)) / 14 - 0.5) * 1.1, y = ((a + 0.6 * (h(2) - 0.5)) / 14 - 0.5) * 1.1, wall = Math.max(0, 0.10 + 0.05 * Math.sin(y * 9) - x); void wall; P.stamp(x, y, (x > -0.02 + 0.05 * Math.sin(y * 9) ? 0 : 5) + 0.02 * h(3), h(4), 1.2 + 0.4 * h(5), 0.8, sst ? 0 : grn ? (h(6) < 0.35 ? 0 : h(6) < 0.82 ? 1 : 3) : 6, h(7)); } win.lost = 0;
      const ions = K.swarm(90, 0.0022, 'gloss', { seg: 8, m: { color: '#FFFFFF', emissive: '#FFF2D0', emissiveIntensity: 0.6 }, cast: false });
      return s => {
        const C = s.che, r = s.p.rain, t = s.ta; H.show(C, t, r, M2.che.looks(C, 19)); s.room = H.room; const on = r > 0; fall.visible = on; fall.scale.y = m[2] - 0.012; fall.material.flow.offset.y = t * 1.6; basin.fill(on ? 0.034 : 0, '#9FD3E8', 0.30);
        const cu = s.cup, u = cu ? clamp((t - cu.at) / 1.0, 0, 1) : 0, e = u * u * (3 - 2 * u), px = s.carry ? s.carry.x : lerp(m[0] - 0.115, 0.765, e), pz = s.carry ? s.carry.z : lerp(0, 0.063, e) + 0.12 * Math.sin(Math.PI * u) * (cu ? 1 : 0); cup.position.set(px, lerp(m[1] - 0.050, -0.09, e), Math.max(0, pz)); const wet = cu ? clamp(1 - (s.dry - 0.30) / 0.55, 0, 1) : on ? 1 : 0; glass.fill(0.004 + 0.054 * wet, '#A9D9EC', 0.32); const amt = cu ? clamp(cu.mg / 250, 0, 1.2) * clamp((s.dry - 0.45) / 0.5, 0, 1) : 0; crust.visible = amt > 0.02; crust.scale.set(1, 1, Math.max(0.1, 1.8 * amt)); rimC.visible = amt > 0.15; steam.position.copy(cup.position); steam.position.z += 0.05; steam.emit = cu && s.dry > 0.2 && s.dry < 0.92 ? 1 : 0; steam.visible = steam.emit > 0; steam.step(t); plate.heat(cu ? 320 : s.carry ? 120 : 40);
        mt.show(cu && s.dry >= 0.98 ? cu.mg.toFixed(0) : '?', '', '#FFD36B'); tm.show(fmtN(Math.round(s.yr / 100) * 100), '', '#8FD0FF'); cal.show(C.edges.length ? wideSay(C.room) : 'none', '', '#C8E6A8');
        // the wall itself: the rock's edge draws back as its particles go into the water, one by one
        const lime = s.p.hill === 'limestone' && on, ph = lime ? (t * 0.020) % 0.16 : 0; win.sync({ R: 1, Rb: 1, gap: 1, glue: 0, light: 0, zoom: 1, turn: 0 }); if (win.phase !== Math.floor(t * 5)) { win.phase = Math.floor(t * 5); for (let j = 0; j < 384; j++) for (let i = 0; i < 384; i++) { const x = i / 384 - 0.5, y = j / 384 - 0.5, q = j * 384 + i, ed = -0.02 + 0.05 * Math.sin(y * 9) + ph + (lime ? 0.02 * Math.sin(y * 31 + 1) : 0); if (win.D0 == null) { win.D0 = P.D.slice(); } P.D[q] = x > ed ? 0 : 9; } P.dirty = true; win.mat.sync(); }
        let n = 0; if (lime || (on && grn)) for (let i = 0; i < (lime ? 90 : 12); i++) { const f = (A.hash(i, 1, 9) + t * (0.10 + 0.08 * A.hash(i, 2, 9))) % 1, y = (A.hash(i, 3, 9) - 0.5) * 0.21 - f * 0.05, x0 = (-0.02 + 0.05 * Math.sin(y / 0.25 * 9) + ph) * 0.25; const X = x0 - f * 0.090, r2 = Math.hypot(X, y); if (r2 > 0.118) continue; ions.at(n++, 0.765 + X, 0.14 - 0.0175, 0.385 + y, f < 0.1 ? f * 10 : 1 - f * 0.5); } ions.done(n);
      };
    }, { radius: 0.95, focus: [0, 0, 0.2], frame: [[-0.87, -0.36, 0.0], [0.90, 0.0, 0.60]], frameN: [[-0.87, -0.62, 0.0], [0.90, 0.0, 0.60]], view: { theta: -1.57, phi: 0.20 } });
    G.draw(g, S, sc, { bg: '#141A24' });
    const LB = [], fin = S.yr >= CHE_END - 1, fits = C.room >= FITS, hx = m => HX + (m - 59) * HILLU, hz = z => 0.075 + (1 - z) * 40 * HILLU, yF = 0.06 - HD / 2 - 0.004, cuts = cutsOf(p);
    const RM = S.room; if (C.widest && C.room > 0.4) LB.push({ at: RM ? [hx(RM.x), yF, 0.075 + (RM.y + 4) * HILLU] : [hx(C.widest.x * 100), yF, hz(C.widest.z)], text: (C.room > 1.6 ? 'a cave ' : 'a passage ') + wideSay(C.room) + ' wide', side: 'l', r: 14, colour: '#FFE3B0' });
    if (!nar) { LB.push({ at: [hx(6), yF, hz(0) + 0.01], text: COVERS[p.cover].what, sub: p.hill === 'sandstone' ? 'on quartz sandstone' : 'on ' + p.hill, side: 't' }, { at: [hx(109), yF, 0.10], text: 'the spring', sub: p.rain > 0 ? 'the water runs clear' : 'dry', side: 't', colour: '#BFE2FF' }); if (S.cup && S.dry > 0.95) LB.push({ at: [0.765, -0.09, 0.075], text: S.cup.mg > 30 ? 'a white crust: the missing rock' : S.cup.mg > 0 ? 'hardly anything left' : 'an empty cup', side: 'b', colour: '#FFF3D0' }); if (C.low > 0.4) LB.push({ at: [hx(38), yF, 0.075 + 40 * HILLU], text: 'the old hilltop', sub: C.low.toFixed(1) + ' m has gone', side: 't', r: 46 }); if (RM) LB.push({ at: [hx(RM.x), yF - 0.004, 0.075 + (RM.y + 0.6) * HILLU], text: 'click: step inside', sub: 'a person fits now', side: 'r', r: 22, colour: '#FFE08A' }); if (S.ta < 1.3) LB.push({ at: [hx(109) - 0.115, -0.18, 0.05], text: 'the cup', side: 'b' }); }
    G.labels(g, S, LB); if (S.ta < 1.3) cuts.forEach((c, i) => { G.handle(g, S, [hx(c.x0 * 100), yF, hz(c.z0)], 'cut-' + i + '-0', { r: nar ? 8 : 10 }); G.handle(g, S, [hx(c.x1 * 100), yF, hz(c.z1)], 'cut-' + i + '-1', { r: nar ? 8 : 10 }); });
    if (RM && fits) G.handle(g, S, [hx(RM.x), yF - 0.004, 0.075 + (RM.y + 1.2) * HILLU], 'enter', { r: nar ? 13 : 16 }); if (S.miss != null && S.ta - S.miss < 3 && !S.carry) LB.miss = 1;
    if ((!S.cup || S.dry >= 0.98) && p.rain > 0) { const q = S.carry || { x: HX + (109 - 59) * HILLU - 0.115, z: 0.03 }; G.handle(g, S, [q.x, yF - 0.02, q.z + 0.03], 'cup', { r: 12 }); }
    const rk = STONES[p.hill], done = S.cup && S.dry >= 0.98;
    K0.header(g, S.carry ? (nar ? 'Set it on the hot plate' : 'Carry the cup to the hot plate, and let go anywhere near it') : S.miss != null && S.ta - S.miss < 3 ? (nar ? 'Not on the plate: try again' : 'That was not the hot plate: the cup went back under the spring. Try again') : p.look === 'cave' && !fits ? (cuts.length && p.hill === 'limestone' && p.rain > 0 ? (nar ? 'Nobody fits yet: ' + wideSay(C.room) + ' wide' : 'You wait beside the hill: nobody fits into a gap ' + wideSay(C.room) + ' wide') : 'There is no cave to stand in') : done ? (S.cup.mg > 30 ? (nar ? S.cup.mg.toFixed(0) + ' mg of rock in every clear litre' : 'The clear water was full of rock: ' + S.cup.mg.toFixed(0) + ' mg came out of every litre') : 'The cup is almost empty: ' + S.cup.mg.toFixed(0) + ' mg in every litre') : S.cup ? 'The spring water boils away: what will be left?' : S.ta < 1.3 ? nar ? 'Rain on a hill of ' + rk : 'A hill of ' + rk + ' under ' + COVERS[p.cover].name + (cuts.length ? ', with ' + cuts.length + (cuts.length > 1 ? ' cracks' : ' crack') + ' as thin as a hair' : ', with no crack in it') : p.rain <= 0 ? 'No rain: nothing happens to the rock' : p.hill !== 'limestone' ? nar ? 'No cave: ' + rk + ' hardly dissolves' : (p.hill === 'granite' ? 'No cave: the granite’s walls only grow a skin of soft clay and rust, ' + C.skin.toFixed(1) + ' mm thick' : 'No cave: quartz hardly dissolves') : !cuts.length ? (nar ? 'No crack: only the top wears down' : 'With no crack to run through, the rain only lowers the top of the hill') : C.room < 0.1 ? (nar ? 'Water trickles in: ' + wideSay(C.room) + ' wide' : 'Water trickles down the cracks: the widest is ' + wideSay(C.room)) : nar ? 'One path won: ' + wideSay(C.room) + ' wide' : 'One path took most of the water, and it is now ' + wideSay(C.room) + ' wide',
      (nar ? 'one true scale · ' : 'hill and cave to one true scale · ') + yrSay(S.yr) + ' · carried off: ' + fmtN(Math.round(C.wall / 1e6)) + ' t from the cracks' + (nar ? '' : ', ' + fmtN(Math.round(C.gone - C.wall / 1e6)) + ' t from the hilltop'));
  }

  /* ============================================================
     4 · CARVE A RIVER, CUT A DELTA
     ============================================================ */
  const TW = 1.56, TD = 0.78, ZS = 2.6, TZ = 0.075, COURSES = { bends: '0,50;14,36;28,60;42,40;56,50', straight: '0,50;56,50', side: '0,30;20,28;40,60;56,74' }, FLAG = { A: 0.64, B: 0.77, C: 0.90 }, HRS = 180, DEPT = 25, TICK = 0.12, SHZ = 0.205;      // TW ÷ 2.4 m = 0.65 of life size; heights 4 times that
  const lineOf = p => p.course.split(';').map(q => q.split(',').map(v => +v / 100)), damOf = p => p.dam === 'none' ? null : p.dam === 'hills' ? 0.30 : 0.50, mixOf = p => ({ gravel: p.mG, sand: p.mS, mud: p.mM });
  function depSetup(S) { const p = S.p; S.run = (S.run || 0) + 1; S.dep = M2.dep.start({ nx: 96, ny: 48, channel: lineOf(p), tilt: p.tilt, sea: p.sea, mix: mixOf(p), dam: damOf(p) }); S.mins = 0; S.hist = [[0, 0, 0, 0]]; S.wh = null; S.wt = -9; S.twin = null; S.level = false; S.beds = null; S.bk = ''; S.owed = 0; }
  function depStep(S, dt) {
    const p = S.p; if (S.mins >= HRS && S.twin && !S.level) S.level = M2.dep.chase(S.twin, S.dep, 8); if (S.ta < 1 || S.mins >= HRS) return; const d = Math.min(HRS / DEPT * dt, HRS - S.mins); S.owed += d; const last = S.mins + d >= HRS - 1e-9; while (S.owed >= TICK - 1e-6 || (last && S.owed > 1e-6)) { M2.dep.step(S.dep, { flow: p.flow, feed: p.feed, sea: p.sea, tilt: p.tilt, mix: mixOf(p), dam: damOf(p), waves: p.waves }, Math.min(TICK, S.owed)); S.owed -= Math.min(TICK, S.owed); } S.mins += d;   // whole ticks, so that the same settings give the same delta at any speed of the screen
    if (p.dam !== 'none') { if (!S.twin) S.twin = M2.dep.twin(S.dep); S.level = M2.dep.chase(S.twin, S.dep, 2) && S.mins >= HRS; } else S.twin = null;
    if (S.ta - S.wt > 0.5 || S.mins >= HRS) { S.wt = S.ta; S.wh = M2.dep.where(S.dep); S.hist.push([S.mins, S.dep.pots[0].total, S.dep.pots[1].total, S.dep.pots[2].total, S.wh.newLand]); }
  }
  /* the section the knife shows: the layers as they lie, thin ones joined to their neighbours */
  function bedsAt(S, v) { const k = v.toFixed(3) + '|' + Math.floor(S.mins / 3) + '|' + S.run; if (S.bk !== k) { S.bk = k; const y = clamp(v, 0.012, 0.985); S.beds = M2.dep.section(S.dep, 0.5 / 96, y, 1 - 0.5 / 96, y, 96); } return S.beds; }
  function cutSay(S) {                                                  // which kind lies nearest the river, which farthest out, read from the section itself
    const B = S.beds; if (!B) return ''; const far = { gravel: -1, sand: -1, mud: -1 }; B.forEach((c, i) => ['gravel', 'sand', 'mud'].forEach(k => { let h = 0; c.forEach(l => { if (l.t >= 0 && l[k] > 0.5) h += l.z1 - l.z0; }); if (h > 0.0006) far[k] = i; }));
    const on = Object.keys(far).filter(k => far[k] >= 0).sort((a, b) => far[a] - far[b]); if (!on.length) return 'Cut open: nothing new has been laid down here'; if (on.length === 1) return 'Cut open: only ' + on[0] + ' was laid down here';
    if (mixed(S) && (S.dep.full || S.p.sea <= 2.5)) return S.stageNar ? 'Cut open: the sea filled up' : S.p.sea <= 2.5 ? 'Cut open: the sea was so shallow that it filled up, and the river ran on over it' : 'Cut open: the river brought so much that it filled the sea, and ran on over it'; if (mixed(S)) return (S.stageNar ? 'Cut open: all carried this far' : 'Cut open: the river ran so fast that it carried gravel, sand and mud all this way'); if (far.gravel < 0 && far.sand >= 0 && far.mud >= 0) return S.stageNar ? 'No gravel here: sand, then mud' : 'Cut open: no gravel in this slice. The sand stopped here, and the mud went on'; if (S.stageNar) return 'Cut open: ' + on.join(', then ');
    if (far[on[on.length - 1]] - far[on[0]] < 4) return 'Cut open: ' + on.join(' and ') + ' stopped in the same place'; return 'Cut open: the ' + on[0] + ' stopped first' + (on.length > 2 ? ', the ' + on[1] + ' got further' : '') + ', the ' + on[on.length - 1] + ' farthest of all';
  }
  /* where the new layers lie along the cut, so that the eye can go close: the middle and the width, in the table's own units */
  function cutWhere(S) { const B = S.beds; let a = 1, b = 0; if (B) B.forEach((c, i) => { const u = (i + 0.5) / B.length; if (u < 0.46) return; let h = 0; c.forEach(l => { if (l.t >= 0) h += l.z1 - l.z0; }); if (h > 0.0035) { a = Math.min(a, u); b = Math.max(b, u); } }); if (b <= a) { a = 0.5; b = 0.72; } const w = clamp((b - a) * TW * 1.32, 0.42, 1.2); return { x: ((a + b) / 2 - 0.5) * TW, w }; }
  const mixed = S => { const b = S.dep.pots; return b.every(q => q.total > 1) && Math.max(...b.map(mudShare)) < 80; };
  const mudShare = q => q.total > 0.5 ? 100 * q.mud / q.total : 0;
  function drawDeposit(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, D = S.dep, KN = p.knife / 100 * 0.9;
    const sc = G.scene(S, 'deposit' + p.dam, K => {
      const T = K.T; K.lab({ w: 2.0, d: 1.25, top: 'wood', room: 0.9 }); const tb = K.group(), box = K.group({ in: tb }); K.box([TW + 0.05, TD + 0.05, 0.022], 'wood', { in: box, at: [0, 0, TZ - 0.012], bevel: 0.004, m: { color: '#A98660' } }); K.box([TW + 0.05, 0.016, 0.300], 'wood', { in: box, at: [0, TD / 2 + 0.010, TZ + 0.120], bevel: 0.004, m: { color: '#B08C64' } }); [-1, 1].forEach(q => K.box([0.016, TD + 0.04, 0.300], 'wood', { in: box, at: [q * (TW / 2 + 0.010), 0, TZ + 0.120], bevel: 0.004, m: { color: '#B08C64' } })); const pane = K.box([TW + 0.02, 0.005, 0.255], 'glass', { in: box, at: [0, -TD / 2 - 0.006, TZ + 0.110], bevel: 0, order: 7, m: { opacity: 0.05 } }); K.box([TW + 0.05, 0.012, 0.014], 'wood', { in: box, at: [0, -TD / 2 - 0.008, TZ + 0.004], bevel: 0.003 });
      const legs = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => K.box([0.05, 0.05, TZ], 'wood', { at: [a * (TW / 2 - 0.08), b * (TD / 2 - 0.06), TZ / 2 - 0.01], m: { color: '#8A6A48' } }));
      const sand = A.sandTable(K, { nx: 96, ny: 48, w: TW, d: TD, zs: ZS, in: tb, at: [0, 0, TZ] }); K.box([TW, 0.0004, 0.0004], 'plastic', { in: tb, at: [0, 0, -1], cast: false });
      // the tap, and the hopper that feeds gravel, sand and mud
      const y0 = (lineOf(p)[0][1] - 0.5) * TD, tap = K.group({ in: tb, at: [-TW / 2, 0, TZ] }); K.tube([[-0.06, 0.02, 0.36], [0.00, 0.02, 0.37], [0.030, 0.02, 0.35], [0.034, 0.02, 0.29]], 0.0085, 'brass', { in: tap }); K.mesh(new T.TorusGeometry(0.020, 0.004, 10, 28), 'gloss', { in: tap, at: [-0.02, 0.02, 0.395], m: { color: '#2F6FED' } }); K.cyl(0.004, 0.03, 'brass', { in: tap, at: [-0.02, 0.02, 0.367] }); const jet = K.cyl(0.0050, 1, 'liquid', { in: tap, at: [0.034, 0.02, 0.29], dir: [0, 0, -1], bevel: 0, m: { color: '#8FCBE8', opacity: 0.6 } });
      const hop = K.group({ in: tb, at: [-TW / 2 + 0.055, -0.035, TZ + 0.25] }); K.lathe([[0.009, 0], [0.010, 0.02], [0.052, 0.085], [0.055, 0.085], [0.0125, 0.018], [0.0115, 0]], 'steel', { in: hop, m: { side: T.DoubleSide, roughness: 0.4 } }); const pile = K.swarm(240, 0.0042, 'matt', { in: hop, seg: 7 }); let pk = ''; const fall = K.swarm(70, 0.0026, 'matt', { in: tb, seg: 6 }); K.rod([-0.05, 0.03, 0.04], [0.0, 0.0, 0.04], 0.004, 'steel', { in: hop });
      const fl = {}; Object.keys(FLAG).forEach(k => { const f = K.group({ in: tb }); K.cyl(0.0022, 0.24, 'chrome', { in: f }); K.box([0.060, 0.0016, 0.040], 'plastic', { in: f, at: [0.031, 0, 0.215], m: { color: { A: '#D8483A', B: '#E8B83C', C: '#4F7FC8' }[k] }, bevel: 0 }); const s = K.screen(0.05, 0.036, { in: f, at: [0.031, -0.0012, 0.215], rot: [Math.PI / 2, 0, 0], px: 128, clear: true, lit: false }); s.paint(k, (x, w, h) => { x.fillStyle = '#fff'; x.font = '800 ' + h * 0.9 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(k, w / 2, h * 0.55); }); fl[k] = f; });
      const dam = p.dam === 'none' ? null : K.box([0.018, TD, 0.19], 'plaster', { in: tb, at: [(damOf(p) - 0.5) * TW, 0, TZ + 0.095], m: { color: '#C9C4B8' }, bevel: 0.003 }); if (dam) { K.box([0.020, 0.085, 0.03], 'matt', { in: tb, at: [(damOf(p) - 0.5) * TW, 0, TZ + 0.182], m: { color: '#8F897C' }, bevel: 0.002 }); }
      // three jars: what the diver brought up from each pot, one kind of grain on another
      const jars = {}; Object.keys(FLAG).forEach(k => { const q = K.group(); K.lathe([[0, 0], [0.040, 0], [0.040, 0.092], [0.037, 0.092], [0.037, 0.003], [0, 0.003]], 'glass', { in: q, order: 8, m: { opacity: 0.22 } }); jars[k] = { q, l: ['gravel', 'sand', 'mud'].map(c => K.cyl(0.0365, 1, 'matt', { in: q, bevel: 0, m: { color: GRAIN[c] } })) }; });
      const shelf = K.group(), plank = K.box([1, 0.11, 0.006], 'steel', { in: shelf, at: [0, 0, -0.003], bevel: 0.001 }), grip = K.cyl(0.013, 0.10, 'plastic', { in: shelf, dir: [1, 0, 0], m: { color: '#B4483A' } }); shelf.visible = false;
      const blade = K.box([TW + 0.01, 0.0025, 0.012], 'steel', { in: tb, at: [0, 0, TZ + 0.30], bevel: 0.0005 }), h1 = K.cyl(0.010, 0.09, 'plastic', { in: tb, at: [0, 0, TZ + 0.305], m: { color: '#B4483A' } });
      return s => {
        const D = s.dep, kn = s.p.knife / 100 * 0.9, tl = Math.tan(D.tilt * Math.PI / 180); tb.rotation.y = 0; box.rotation.y = 0; sand.show(D, s.ta, kn, kn > 0 ? bedsAt(s, kn) : null); tb.matrixAutoUpdate = false; { const c = s.cutAt, sl = c ? 4 * tl : 0; tb.matrix.set(1, 0, 0, 0, 0, 1, 0, 0, -sl, 0, 1, c ? sl * c.x : 0, 0, 0, 0, 1); tb.matrixWorldNeedsUpdate = true; }   // cut open, the table is shown at its tilt, heights four times too tall like everything on it, so that the sea lies level
        pane.visible = kn <= 0; const on = s.p.flow > 0; jet.visible = on; const zi = sand.zAt(D, 0.01, lineOf(s.p)[0][1]); tap.position.y = y0; hop.position.y = y0 - 0.045; jet.scale.set(0.6 + s.p.flow * 0.35, 0.6 + s.p.flow * 0.35, Math.max(0.01, 0.29 - zi));
        const mk = [s.p.mG, s.p.mS, s.p.mM].join(); if (mk !== pk) { pk = mk; const t = s.p.mG + s.p.mS + s.p.mM || 1; for (let i = 0; i < 240; i++) { const a = A.hash(i, 1, 3) * TAU, z = 0.030 + 0.052 * A.hash(i, 3, 3), r = Math.sqrt(A.hash(i, 2, 3)) * (0.010 + (z - 0.02) * 0.62), u = A.hash(i, 4, 3) * t; pile.at(i, Math.cos(a) * r, Math.sin(a) * r, z, u < s.p.mG ? 1.25 : 0.75); pile.tint(i, u < s.p.mG ? GRAIN.gravel : u < s.p.mG + s.p.mS ? GRAIN.sand : GRAIN.mud); } pile.done(); }
        let n = 0; if (on && s.p.feed > 0 && s.mins < HRS && s.ta > 1) for (let i = 0; i < Math.min(70, s.p.feed * 0.8); i++) { const f = (A.hash(i, 5, 3) + s.ta * 1.7) % 1, t = s.p.mG + s.p.mS + s.p.mM || 1, u = A.hash(i, 6, 3) * t; fall.at(n, -TW / 2 + 0.055 + (A.hash(i, 7, 3) - 0.5) * 0.012, y0 - 0.080 + (A.hash(i, 8, 3) - 0.5) * 0.012, TZ + lerp(0.25, zi, f)); fall.tint(n++, u < s.p.mG ? GRAIN.gravel : u < s.p.mG + s.p.mS ? GRAIN.sand : GRAIN.mud); } fall.done(n);
        const cv = s.cutAt, jon = !!cv; shelf.visible = jon; legs.forEach(q => { q.visible = !jon; }); blade.visible = h1.visible = !jon; if (jon) { shelf.position.set(cv.x, -TD / 2 + kn * TD + 0.02, TZ + SHZ); plank.scale.x = cv.w * 0.90; grip.position.set(cv.w * 0.44, 0, -0.003); } Object.keys(FLAG).forEach((k, i) => { const q = D.pots[i], J = jars[k]; J.q.visible = jon; fl[k].visible = !jon; if (!jon) return; J.q.position.set(cv.x + (i - 1) * cv.w * 0.32, -TD / 2 + kn * TD + 0.02, TZ + SHZ); J.q.scale.setScalar(clamp(cv.w / 0.55, 0.85, 1.4)); let z = 0.004; ['gravel', 'sand', 'mud'].forEach((c, n) => { const h = Math.min(0.09 - z, q[c] / 700 * 0.082); J.l[n].visible = h > 2e-4; J.l[n].position.z = z; J.l[n].scale.z = Math.max(1e-4, h); z += Math.max(0, h); }); });
        Object.keys(FLAG).forEach((k, i) => { const q = D.pots[i]; fl[k].position.set((q.x - 0.5) * TW, (q.y - 0.5) * TD + 0.03, TZ + sand.zAt(D, q.x, q.y) - 0.01); }); const yk = -TD / 2 + kn * TD; blade.position.y = h1.position.y = yk - 0.002; blade.position.z = TZ + (kn > 0 ? 0.215 : 0.285); h1.position.z = blade.position.z + 0.004;
      };
    }, { radius: 1.1, focus: [0, 0, 0.1], frame: [[-0.80, -0.36, 0.06], [0.80, 0.30, 0.40]], view: { theta: -1.46, phi: 0.52 } });
    const cut = p.knife > 0 && !S.knifeHeld, yq = -TD / 2 + KN * TD; if (cut) { bedsAt(S, KN); if (!S.cutAt || S.cutK !== p.knife + '|' + S.run + '|' + Math.floor(S.mins / 30)) { S.cutK = p.knife + '|' + S.run + '|' + Math.floor(S.mins / 30); S.cutAt = cutWhere(S); } } else S.cutAt = null; const cv = S.cutAt; sc.o.id = cut ? 'cut' + S.cutK : 'table'; sc.o.frame = cut ? [[cv.x - cv.w / 2, yq - 0.01, TZ + 0.0], [cv.x + cv.w / 2, yq + 0.05, TZ + SHZ + 0.10]] : [[-0.80, -0.36, 0.06], [0.80, 0.30, 0.40]]; sc.o.view = cut ? { theta: -1.55, phi: 0.10 } : { theta: -1.46, phi: 0.52 };
    G.draw(g, S, sc, { bg: '#141A24' });
    const nar = S.stageNar = g.w < K0.NARROW, LB = [], X = u => (u - 0.5) * TW, Y = v => (v - 0.5) * TD, late = S.mins > HRS * 0.25; Object.keys(FLAG).forEach((k, i) => { const q = D.pots[i]; LB.push({ at: cv ? [cv.x + (i - 1) * cv.w * 0.32, yq + 0.02, TZ + SHZ + 0.095] : [X(q.x) + 0.03, Y(q.y) + 0.03, TZ + 0.30], r: cv ? 6 : undefined, text: nar ? k + (late ? ' ' + q.total.toFixed(0) + ' g' : '') : 'pot ' + k + (late ? ': ' + q.total.toFixed(0) + ' g' : ''), sub: nar || !late ? null : q.total > 0.5 ? (S.mins >= HRS ? mudShare(q).toFixed(0) + ' % of it mud' : '') : null, side: 't', colour: { A: '#FFB3A8', B: '#FFE0A0', C: '#BFD6FF' }[k] }); });
    if (!nar && S.ta < 1.4) LB.push({ at: [X(0.28), Y(0.55), TZ + 0.13], text: 'the groove you ploughed', side: 't' }, { at: [X(0.93), Y(0.2), TZ + 0.09], text: 'the sea', side: 'r' }); if (!nar && cv && S.mins > 20) LB.push({ at: [cv.x - cv.w * 0.12, yq, TZ + 0.06], text: 'a dark line every 15 minutes', side: 'b', r: 40 }, { at: [cv.x - cv.w * 0.40, yq + 0.02, TZ + SHZ], text: 'the knife', side: 'b', r: 14 });
    G.labels(g, S, LB); const yk = -TD / 2 + KN * TD; G.handle(g, S, cv ? [cv.x + cv.w * 0.47, yk, TZ + SHZ] : [0, yk, TZ + (KN > 0 ? 0.22 : 0.34)], 'knife', { r: 14 }); if (!cut) G.handle(g, S, [-TW / 2 - 0.02, Y(lineOf(p)[0][1]) + 0.02, TZ + 0.385 + 0.07 * p.flow / 3], 'tap', { r: 12 }); if (S.ta < 1.4 || S.mins >= HRS) { const ln = lineOf(p); G.handle(g, S, [X(0) + 0.03, Y(ln[0][1]), TZ + 0.15], 'plough', { r: 13 }); }
    const h = Math.floor(S.mins / 60), m = Math.floor(S.mins % 60), W = S.wh, lines = S.plough;
    const wall = p.dam !== 'none', tw = S.twin && S.level ? M2.dep.where(S.twin).newLand : null;
    K0.header(g, lines ? (nar ? 'Plough down to the sea, let go' : 'Plough the river’s course down to the sea, then let go') : S.ta < 1 ? (nar ? 'A dry groove, a mixed load, three pots' : 'A dry groove, a mixed load of gravel, sand and mud, and three pots on the sea floor') : p.knife > 0 && S.mins > 5 ? cutSay(S) : p.flow <= 0 ? (nar ? 'No flow: nothing travels' : 'No flow: nothing travels, and the pots stay empty') : D.choked ? (nar ? 'Too little water: the sand piles up' : 'Too little water for this load: sand has piled up to the mouth of the hopper') : D.full ? (nar ? 'The sea is full of sand and mud' : 'The sea is full of sand and mud: there is no water left to build into') : S.mins >= HRS ? (wall && tw != null && W ? (nar ? 'Wall: ' + fmtN(Math.round(W.newLand)) + ' cm². No wall: ' + fmtN(Math.round(tw)) + ' cm²' : 'With the wall, ' + fmtN(Math.round(W.newLand)) + ' cm² of new land. The same river without it: ' + fmtN(Math.round(tw)) + ' cm²') : (nar ? 'Now pull the red knife through it' : 'The delta has grown for three hours. Now pull the red knife through it')) : wall && S.mins > 40 ? (nar ? 'Held behind the wall: ' + (W ? W.pond.toFixed(0) : 0) + ' g' : 'The wall holds back the sand: ' + (W ? W.pond.toFixed(0) : 0) + ' g lies in the pond behind it') : S.mins < 12 ? (nar ? 'The water finds the groove' : 'The water finds the groove and starts to move the sand') : (nar ? 'It slows in the sea and drops its load' : 'The river meets the sea, slows down, and drops its load: new land is growing'),
      'heights drawn 4 times too tall · ' + (cut && !nar ? 'table tilted ' + p.tilt.toFixed(1) + '° · ' : '') + h + ' h ' + m + ' min of 3 h' + (nar ? '' : ' · ' + (W ? fmtN(Math.round(W.newLand)) + ' cm² of new land · ' : '') + 'the “gravel” is a light 1.5 mm grit'));
  }
  /* ============================================================
     1 · TWO BOULDERS, ONE WINTER
     ============================================================ */
  const EX = 20, ENDS = { water: 150, root: 15 * 365 }, deg = v => (v < 0 ? '−' : '') + Math.abs(Math.round(v)) + ' °C';
  const skyP = (p, k) => ({ day: p['day' + k], night: p['night' + k] });
  const rockP = (p, k) => ({ rock: p.stone, fill: p['fill' + k], topup: p.topup, agent: p.agent });
  function phySetup(S) { S.run = (S.run || 0) + 1; S.b = { A: M2.phy.start(rockP(S.p, 'A')), B: M2.phy.start(rockP(S.p, 'B')) }; S.fall = { A: 0, B: 0 }; S.gone = { A: 0, B: 0 }; S.days = 0; S.tn = {}; S.hist = [[0, 0, 0]]; S.air = []; }
  /* the first two days pass slowly enough to follow; then faster and faster */
  const pace = (p, d) => p.agent === 'root' ? clamp(12 + d * 1.2, 12, 270) : d < 2 ? 0.45 : clamp(0.45 + (d - 2) * 1.3, 0.45, 12);
  function phyStep(S, dt) {
    const p = S.p, end = ENDS[p.agent]; if (S.ta < 0.8) return; ['A', 'B'].forEach(k => { if (S.b[k].split) { if (S.tn[k] == null) S.tn[k] = S.b[k].turns; S.fall[k] = Math.min(1, S.fall[k] + dt / 1.1); S.gone[k] += dt; } }); if (S.days >= end) return;
    const d = Math.min(pace(p, S.days) * dt, end - S.days); S.rate = d / dt; ['A', 'B'].forEach(k => M2.phy.step(S.b[k], skyP(p, k), d)); S.days += d; const h = S.hist[S.hist.length - 1]; if (S.days - h[0] > (p.agent === 'root' ? 8 : Math.max(0.05, S.days / 160))) S.hist.push([S.days, S.b.A.opened, S.b.B.opened]);
    if (S.days < 6.2) S.air.push([S.days, S.b.A.air, S.b.B.air]);
  }
  const phyEnd = (p, k) => { const key = JSON.stringify([rockP(p, k), skyP(p, k)]); phyEnd.C = phyEnd.C || {}; if (!phyEnd.C[key]) { const B = M2.phy.run(rockP(p, k), skyP(p, k), ENDS[p.agent]); phyEnd.C[key] = { opened: B.opened, split: B.split, day: B.day, turns: B.turns, pushes: B.pushes, why: B.why, melts: B.melts || 0, most: B.most, strongest: B.strongest, root: B.root * 1000 }; } return phyEnd.C[key]; };
  const BXX = { A: -0.435, B: 0.435 }, BS = 0.295, TX = { A: -0.072, B: 0.072 }, TY = -0.10;
  function drawPhysical(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, nar = g.w < K0.NARROW;
    const sc = G.scene(S, 'physical' + p.stone + p.agent + nar, K => {
      const T = K.T, sky = K.sky({ elevation: 34, azimuth: 222, clouds: 0.35, haze: 0.5 }), back = A.backdrop(K, { top: '#BFD9EC', mid: '#A9C7DC', low: '#8FA9B8' }); void back; void sky;
      const hf = (u, v) => { const x = (u - 0.5) * 4.4, y = (v - 0.5) * 3.6 + 0.45; const near = A.smooth(1.0, 0.45, Math.abs(x)) * A.smooth(0.75, 0.20, y); const far = A.smooth(0.35, 1.8, y); return (1 - near) * 0.035 * (A.fbm(x * 3, y * 3, 4, 3) - 0.45) + far * (0.06 + 0.62 * Math.pow(A.ridge(x * 0.75 + 5, y * 0.75 + 2, 6, 17), 1.5)) - 0.03 * A.smooth(0, -0.7, y); };
      const tint = (u, v, z, s, n) => { const x = (u - 0.5) * 4.4, y = (v - 0.5) * 3.6, f = A.fbm(x * 5, y * 5, 4, 20), f2 = A.fbm(x * 22, y * 22, 2, 25), k = 0.84 + 0.32 * n; let c = A.mix3([150, 142, 128], [126, 122, 96], A.smooth(0.40, 0.62, f)); c = A.mix3(c, [104, 116, 70], A.smooth(0.52, 0.66, f2 * 0.6 + f * 0.4) * 0.75); c = A.mix3(c, [168, 162, 152], A.smooth(0.5, 1.0, s)); c = A.mix3(c, [240, 244, 249], A.smooth(0.24, 0.34, z + 0.08 * (f - 0.5)) * A.smooth(2.4, 1.2, s)); return [c[0] * k, c[1] * k, c[2] * k]; };
      const L = A.land(K, { w: 4.4, d: 3.6, nx: 200, ny: 160, base: -0.3, h: hf, tint, px: 1200, grain: 16, at: [0, 0.45, 0], cut: {} }), tr = []; for (let i = 0; i < 500; i++) { const x = (A.hash(i, 1, 5) - 0.5) * 4.0, y = 0.55 + 1.5 * A.hash(i, 2, 5), z = L.z(x, y - 0.45); if (z > 0.30 || A.fbm(x * 3, y * 3, 3, 31) < 0.46) continue; tr.push([x, y, z - 0.004, 0.17 + 0.05 * A.hash(i, 3, 5), 0]); } A.trees(K, tr);
      const bo = {}, th = {}, mt = {}, tn = {}, plant = {}; ['A', 'B'].forEach((k, i) => {
        const q = i ? 1 : -1; bo[k] = A.boulder(K, { s: BS, rock: p.stone, seed: i ? 9 : 4, at: [BXX[k], 0, 0], lean: i ? 1 : -1 }); K.contact(BS * 1.5, { at: [BXX[k], 0.02, 0.002] }); th[k] = A.weatherglass(K, { at: [TX[k], TY, 0], lo: -25, hi: 15, h: 0.40, z0: 0.07 });
        mt[k] = K.meter(k + ': CRACK OPENED, mm', { at: [BXX[k] - (nar ? 0 : 0.118), nar ? -0.52 : -0.330, 0], w: nar ? 0.46 : 0.225, h: nar ? 0.20 : 0.104 }); tn[k] = K.meter(p.agent === 'root' ? 'ROOT, mm THICK' : 'TIMES PUSHED WIDER', { at: [BXX[k] + 0.118, -0.330, 0], w: 0.225, h: 0.104 }); tn[k].visible = !nar;
        for (let j = 0; j < 9; j++) { const r = 0.012 + 0.022 * A.hash(j, 3, 40 + i), s = A.rock(K, p.stone, { size: r, seed: j + 20 + i * 9, res: 96, detail: 10 }); s.position.set(BXX[k] + (A.hash(j, 1, 40 + i) - 0.5) * 0.75, (A.hash(j, 2, 40 + i) - 0.62) * 0.40 + (j % 2 ? 0.26 : -0.06), s.low - r * 0.25); }
        // a small pine that grows out of the crack when a root is chosen
        plant[k] = K.group({ at: [BXX[k], -0.02, 0] }); A.trees(K, [[0, 0, 0, 0.16, 0]], { in: plant[k] }); void q; });
      const chips = K.swarm(120, new T.TetrahedronGeometry(1.3, 0), 'matt', { m: { color: '#FFFFFF', roughness: 0.7 } }), cq = Array.from({ length: 120 }, (_, i) => new T.Quaternion().setFromEuler(new T.Euler(A.hash(i, 31, 3) * 6, A.hash(i, 32, 3) * 6, A.hash(i, 33, 3) * 6))); for (let i = 0; i < 120; i++) chips.tint(i, i % 3 === 0 ? ['#E4F0F6', '#CFE3EE'][i % 2] : p.stone === 'granite' ? ['#9C7566', '#6F6862', '#8A7468'][i % 5 % 3] : ['#B09A74', '#8F7852', '#A08C68'][i % 5 % 3]); chips.done(0);
      // a survey rod, 1.5 m tall, so that the size is plain
      const rod = K.screen(0.020, 0.468, { at: [-0.79, -0.05, 0.234], rot: [Math.PI / 2, 0, 0], px: 64, lit: false }), rh = 2 * bo.A.M * 0.75; rod.scale.y = rh / 0.468; rod.position.z = rh / 2; rod.paint('r', (x, w, h) => { for (let i = 0; i < 15; i++) { x.fillStyle = i % 2 ? '#F4F2EA' : '#D2362C'; x.fillRect(0, h - (i + 1) / 15 * h, w, h / 15 + 1); } }); K.box([0.021, 0.006, rh], 'wood', { at: [-0.79, -0.046, rh / 2], bevel: 0.001 });
      return s => { let nc = 0; ['A', 'B'].forEach((k, j) => { if (!s.b[k].split || s.gone[k] <= 0) return; for (let i = 0; i < 60; i++) { const h = m => A.hash(i, m, 77 + j), t = s.gone[k] - 0.25 * h(5), z0 = 0.05 + 0.32 * h(1), fl = Math.sqrt(2 * z0 / 1.1), u = clamp(t / fl, 0, 1), r = 0.0050 + 0.016 * Math.pow(h(4), 1.8), far = h(6) > 0.75, x = BXX[k] + (far ? 0.02 + (h(2) - 0.35) * (0.03 + 0.42 * u) : 0.085 + (h(2) - 0.4) * 0.17 * u), y = far ? -0.12 - 0.14 * h(3) * u : -0.015 - 0.09 * h(3) * u, z9 = far ? r * 0.35 : r * 0.35 + 0.075 * h(9) * (1 - Math.abs(h(2) - 0.4) * 1.4); if (t <= 0) continue; if (s.p.agent === 'root' && i % 3 === 0) continue; chips.at(nc, x, y, lerp(z0, z9, u * u), [r * (0.8 + h(7)), r, r * (0.35 + 0.3 * h(8))], cq[i + j * 60]); nc++; } }); chips.done(nc); ['A', 'B'].forEach(k => { const b = s.b[k], cold = (s.p['day' + k] + s.p['night' + k]) / 2; bo[k].show({ width: b.width, ice: b.ice, level: b.waterTop, depth: Math.min(b.depth, 1.4), root: b.root * 1000, fall: s.fall[k], ex: EX, snow: s.p['day' + k] <= 0 ? 0.95 : cold < 1.5 ? 0.30 : 0, since: s.gone[k], t: s.ta }); th[k].read(b.air); mt[k].show(b.split ? 'split' : b.opened.toFixed(2), '', b.split ? '#FF9A6A' : '#8FD0FF'); tn[k].show(s.p.agent === 'root' ? (b.root * 1000).toFixed(1) : s.p['fill' + k] <= 0 ? 'dry' : String(b.pushes), '', '#FFD36B'); plant[k].visible = s.p.agent === 'root'; plant[k].position.z = bo[k].top - 0.012; plant[k].scale.setScalar(0.6 + 0.8 * clamp(b.root * 1000 / 9, 0, 1)); plant[k].rotation.y = (k === 'A' ? -1 : 1) * 0.35 * s.fall[k]; S.bz = bo[k]; }); };
    }, { radius: 1.05, focus: [0, 0, 0.2], env: 0.6, frame: [[-0.70, -0.33, 0.0], [0.72, 0.0, 0.50]], view: { theta: -1.50, phi: 0.20 }, frameN: [[-0.80, -0.38, 0.0], [0.92, 0.0, 0.54]] });
    G.draw(g, S, sc, {}); const B = S.bz, LB = [], day = S.days;
    ['A', 'B'].forEach(k => { const b = S.b[k], q = k === 'A' ? -1 : 1, c = k === 'A' ? '#8FD0FF' : '#FFC56B', zt = T => 0.07 + (clamp(T, -25, 15) + 25) / 40 * 0.40 * 0.92 + 0.02;
      LB.push({ at: [BXX[k], 0, B ? B.top : 0.45], text: nar && p.agent === 'water' ? k + ': ' + b.pushes + (b.pushes === 1 ? ' push' : ' pushes') : 'Boulder ' + k, sub: nar ? null : b.split ? (b.pieces[0] / 1000).toFixed(1) + ' t and ' + (b.pieces[1] / 1000).toFixed(1) + ' t: still ' + p.stone : g.w < 780 ? null : (b.mass / 1000).toFixed(1) + ' tonnes of ' + p.stone + ' before the saw cut', side: 't', colour: c });
      if (!nar && !b.split && B) { if (p.agent === 'water') LB.push({ at: [BXX[k] + 0.006, B.yF, B.zAt(Math.min(0.30, (b.waterTop || 0) + 0.10))], text: p['fill' + k] <= 0 ? 'dry crack' : b.frozen > 0.95 ? 'ice' : b.frozen > 0.05 ? 'ice above, water below' : 'water', side: 'r', r: 22 }); else LB.push({ at: [BXX[k] + 0.006, B.yF, B.zAt(0.2)], text: 'a pine root', sub: (b.root * 1000).toFixed(1) + ' mm thick', side: 'r', r: 22 }); }
      G.handle(g, S, [TX[k] + q * 0.034, TY - 0.01, zt(p['day' + k])], 'day' + k, { r: nar ? 9 : 11 }); G.handle(g, S, [TX[k] + q * 0.034, TY - 0.01, zt(p['night' + k])], 'night' + k, { r: nar ? 9 : 11 });
      if (!nar) LB.push({ at: [TX[k] + q * 0.034, TY - 0.01, zt(p['day' + k])], text: 'day ' + deg(p['day' + k]), side: k === 'A' ? 'l' : 'r', r: 6, colour: '#FFD9A0' }, { at: [TX[k] + q * 0.034, TY - 0.01, zt(p['night' + k])], text: 'night ' + deg(p['night' + k]), side: k === 'A' ? 'l' : 'r', r: 6, colour: '#BFDDFF' });
      if (p.agent === 'water' && !b.split && B && S.ta < 0.9) G.handle(g, S, [BXX[k], B.yF, B.zAt(b.waterTop == null ? 0.38 : b.waterTop)], 'fill' + k, { r: nar ? 9 : 12 }); });
    if (!nar) LB.push({ at: [-0.79, -0.05, 0.44], text: '1.5 m', side: 't' }); G.labels(g, S, LB);
    const a = S.b.A, b = S.b.B, w = S.p.agent === 'root' ? 'root' : 'ice', nm = k => 'Boulder ' + k;
    K0.header(g, S.ta < 0.9 ? (nar ? 'Which crack will open more?' : 'Two cracked boulders, one winter: which crack will open more?') : a.split && b.split ? 'Both have split: ' + (w === 'root' ? 'the roots pushed them apart' : 'A on day ' + a.day.toFixed(0) + ', B on day ' + b.day.toFixed(0)) : a.split || b.split ? nm(a.split ? 'A' : 'B') + ' has split' + (nar ? ' ' : ' in two ') + (w === 'root' ? 'after ' + ((a.split ? a : b).day / 365).toFixed(0) + ' years' : 'on day ' + (a.split ? a : b).day.toFixed(0)) + (nar ? '' : w === 'root' ? ', pushed by a root' : ' after ' + (a.split ? a : b).pushes + ' pushes') : S.days >= ENDS[p.agent] ? (Math.abs(a.opened - b.opened) < 0.05 ? (nar ? 'Neither boulder has split' : 'Neither boulder has split, and neither crack has won') : (nar ? 'Crack ' : 'Neither has split, but crack ') + (a.opened > b.opened ? 'A' : 'B') + ' opened ' + Math.max(a.opened, b.opened).toFixed(1) + ' mm' + (nar ? ', no split' : ' and the other only ' + Math.min(a.opened, b.opened).toFixed(1) + ' mm')) : w === 'root' ? (nar ? 'Each warm day the root pushes' : 'On every warm day the root grows a little thicker and pushes') : day < 2.2 ? (a.frozen > 0.05 || b.frozen > 0.05 ? (nar ? 'The top freezes first, like a cork' : 'Cold comes in from above: the top of the water freezes first, like a cork') : (nar ? 'Day 1: the water is still liquid' : 'The first day: the water in the crack is still liquid')) : Math.abs(a.opened - b.opened) < 0.05 ? 'Day ' + day.toFixed(0) + ': neither crack is winning yet' : 'Day ' + day.toFixed(0) + ': crack ' + (a.opened > b.opened ? 'A' : 'B') + ' has opened ' + Math.max(a.opened, b.opened).toFixed(1) + ' mm' + (nar ? '' : ', the other ' + Math.min(a.opened, b.opened).toFixed(1) + ' mm'),
      'cracks drawn ' + EX + ' times too wide · ' + (p.agent === 'root' ? (S.days / 365).toFixed(1) + ' of 15 years' : 'day ' + S.days.toFixed(S.days < 3 ? 1 : 0) + ' of 150') + (nar ? '' : ' · each second is ' + (p.agent === 'root' ? ((S.rate || 8) < 45 ? 'about a month' : 'about ' + ((S.rate || 8) / 30).toFixed(0) + ' months') : (S.rate || 0.45) < 0.75 ? 'half a day' : (S.rate || 1) < 1.5 ? 'one day' : (S.rate || 1).toFixed(0) + ' days')));
  }

  /* ============================================================
     5 · DIG ON BOTH SIDES OF THE FENCE
     ============================================================ */
  const SU = 0.0066, SEXX = 6, RUNS = { old: { cm: 40, years: 900, name: '40 cm of old soil' }, bare: { cm: 0, years: 10000, name: 'bare rock' } }, SOT = 22, SDD = 0.34, SB = 0.10, SOILC = { dark: [0.20, 0.135, 0.085], clay: [0.60, 0.37, 0.21], broken: [0.63, 0.52, 0.38] };
  const soiP = p => ({ slope: p.slope, rock: p.bed, life: p.life, cover: p.plants, rain: p.wet, soil: RUNS[p.begin].cm });
  const soiEnd = p => p.begin === 'old' ? (p.then === 'plough' ? 300 : RUNS.old.years) : RUNS.bare.years;
  function soiSetup(S) { S.dead5 = false; S.run = (S.run || 0) + 1; S.soi = M2.soi.start(soiP(S.p)); S.yrs = 0; S.hist = [[0, S.soi.wild.mid, S.soi.yours.mid, 0]]; S.lost25 = null; S.cov = S.p.plants; S.covP = S.p.plants; S.low = null; S.back = null; S.over = null; }
  /* cover, rain and living things act on the run as it goes. When 2.5 cm has gone the student's side is left to the plants, and the clock runs on until the rock has made it again */
  function soiStep(S, dt) {
    const p = S.p, end = soiEnd(p), Q = S.soi; if (p.plants !== S.covP) { S.covP = S.cov = p.plants; } if (S.ta < 1 || S.yrs >= end || (S.back != null && S.ta - S.over > 0.2)) return; let d;
    if (p.begin === 'bare') { const f = t => end * Math.pow(clamp(t / SOT, 0, 1), 2); d = f(S.ta - 1) - f(S.ta - 1 - dt); } else d = Math.min(end - S.yrs, dt * (S.low != null ? Math.min(70, 5 + (S.yrs - S.lost25) * 0.8) : p.then === 'plough' && S.lost25 != null ? 20 : Math.min(60, 1.6 * Math.exp(S.yrs / 22))));
    if (!p.life && S.low != null && S.back == null) S.dead5 = true; M2.soi.step(Q, { cover: S.cov, rain: p.wet, life: p.life }, d); S.yrs += d; S.pace = d / dt; const h = S.hist[S.hist.length - 1]; if (S.ta - h[3] > 0.15) S.hist.push([S.yrs, Q.wild.mid, Q.yours.mid, S.ta]);
    if (p.begin !== 'old') return; const m = Q.yours.mid; if (S.lost25 == null && S.hist[0][2] - m >= 2.5) { S.lost25 = S.yrs; if (p.then !== 'plough') { S.cov = 95; S.low = m; } } if (S.low != null) { S.low = Math.min(S.low, m); if (S.back == null && m - S.low >= 2.5) { S.back = S.yrs; S.over = S.ta; } }
  }
  const remake = (p, cm) => M2.soi.yearsToMake(cm, 40, { rock: p.bed, rain: p.wet, life: p.life }), pitI = p => clamp(Math.round(p.pit / 2.5 - 0.5), 0, 39);
  function drawSoil(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, Q = S.soi, i0 = pitI(p), nar = g.w < K0.NARROW;
    const sc = G.scene(S, 'soil' + p.slope + p.bed + nar, K => {
      const T = K.T; K.lab({ w: 2.0, d: 1.0 }); const H = A.ridge2(K, { u: SU, ex: SEXX, d: SDD, base: SB, rock: p.bed, slope: p.slope, at: [0, 0.10, 0] }), col = {}; ['wild', 'yours'].forEach((k, i) => { col[k] = A.soilColumn(K, { at: nar ? [(i ? 1 : -1) * 0.40, 0.42, 0.20] : [(i ? 1 : -1) * 0.845, -0.09, 0], rock: p.bed, w: nar ? 0.30 : 0.185, h: 0.62, cm: 80, wild: !i }); });
      if (nar) K.box([1.24, 0.24, 0.20], 'wood', { at: [0, 0.42, 0.10], m: { color: '#8A6A48' } }); const mw = K.meter(nar ? 'WILD, cm' : 'WILD SIDE, cm OF SOIL', { at: [nar ? -0.44 : -0.36, -0.30, 0], w: nar ? 0.42 : 0.290, h: nar ? 0.19 : 0.125 }), my = K.meter(nar ? 'YOURS, cm' : 'YOUR SIDE, cm OF SOIL', { at: [nar ? 0.44 : 0.36, -0.30, 0], w: nar ? 0.42 : 0.290, h: nar ? 0.19 : 0.125 }), tm = K.meter('YEARS', { at: [0, -0.30, 0], w: nar ? 0.42 : 0.290, h: nar ? 0.19 : 0.125 }); const pail = {}; ['wild', 'yours'].forEach((k, i) => { const q = K.group({ at: [(i ? 1 : -1) * 0.705, 0.10, 0] }); K.box([0.050, SDD * 0.94, 0.004], 'steel', { in: q, at: [0, 0, 0.022], bevel: 0.001 }); [[-0.025, 0, 0.003, SDD * 0.94], [0.025, 0, 0.003, SDD * 0.94]].forEach(([x, y, a, b]) => K.box([a, b, 0.034], 'steel', { in: q, at: [x, y, 0.038], bevel: 0.001 })); [-1, 1].forEach(e => K.box([0.05, 0.003, 0.034], 'steel', { in: q, at: [0, e * SDD * 0.47, 0.038], bevel: 0.001 })); pail[k] = K.box([0.044, SDD * 0.92, 1], 'soil', { in: q, at: [0, 0, 0.024], bevel: 0 }); });
      const sp = ['wild', 'yours'].map(() => { const q = K.group(); K.cyl(0.0042, 0.150, 'wood', { in: q, at: [0, 0, 0.040] }); K.rod([-0.016, 0, 0.190], [0.016, 0, 0.190], 0.0040, 'wood', { in: q }); K.extrude([[-0.016, 0.045], [0.016, 0.045], [0.0155, 0.008], [0, -0.008], [-0.0155, 0.008]], 0.0022, 'steel', { in: q, rot: [Math.PI / 2, 0, 0], at: [0, 0.001, 0] }); return q; });
      return s => { const Q = s.soi, i = pitI(s.p); const lp = Object.assign({}, s.p, { plants: s.cov }); H.show(Q, lp, s.ta); ['wild', 'yours'].forEach((k, j) => { const c = Q[k].cells[i]; col[k].show(c, lp); pail[k].scale.z = clamp(Q[k].trough / 60000, 0.0005, 0.03); const [x, z] = H.at(j ? 1 : -1, (i + 0.5) * 2.5, Q); sp[j].position.set(x, 0.10 - SDD / 2 - 0.004, z - 0.006); }); mw.show(Q.wild.cells[i].cm.toFixed(1), '', '#A8E08A'); my.show(Q.yours.cells[i].cm.toFixed(1), '', '#FFC56B'); tm.show(fmtN(Math.round(s.yrs)), '', '#8FD0FF'); S.hh = H; };
    }, { radius: 1.1, focus: [0, 0, 0.15], frame: [[-0.93, -0.30, 0.0], [0.93, 0.05, 0.68]], frameN: [[-0.68, -0.30, 0.0], [0.68, 0.05, 0.86]], view: { theta: -1.57, phi: 0.27 } });
    G.draw(g, S, sc, { bg: '#141A24' });
    const LB = [], w = Q.wild, y = Q.yours, H = S.hh, cw = w.cells[i0], cy = y.cells[i0], yF = 0.10 - SDD / 2 - 0.006, end = soiEnd(p), cv = S.cov;
    [['wild', -1, cw], ['yours', 1, cy]].forEach(([k, q, c]) => { const tot = c.dark + c.clay + c.broken; if (nar) LB.push({ at: [q * 0.40, 0.40, 0.83], text: tot < 1 ? 'no soil left' : tot.toFixed(0) + ' cm', side: 't', colour: q < 0 ? '#D8E8B0' : '#FFD8A0' }); else LB.push({ at: [q * 0.845, -0.14, 0.632], text: tot < 1 ? 'no soil left' : tot.toFixed(0) + ' cm of soil', sub: tot < 1 ? 'bare rock' : [['dark', c.dark], ['clay-rich', c.clay], ['broken rock', c.broken]].filter(r => r[1] >= 0.5).map(r => r[0] + ' ' + r[1].toFixed(0)).join(' · '), side: 't', colour: q < 0 ? '#D8E8B0' : '#FFD8A0' }); });
    if (H) { const a = H.at(-1, 38, Q), b = H.at(1, 38, Q), c = H.at(1, 94, Q); if (!nar) LB.push({ at: [a[0], yF + 0.1, a[1] + 0.03], text: 'left wild', side: 't', colour: '#A8E08A' }, { at: [b[0], yF + 0.1, b[1] + 0.02], text: 'yours' + (p.life ? '' : ', nothing alive') + ': ' + (S.low != null && cv >= 95 ? (p.life ? 'left to the plants' : 'under a straw mat') : cv <= 5 ? 'ploughed bare' : cv + (p.life ? ' % covered' : ' % under straw')), side: 't', colour: '#FFC56B' }); if (!nar) LB.push({ at: [c[0], yF, c[1] + 0.01], text: 'soil lost: ' + fmtN(Math.round(y.trough)) + ' kg', side: 't', colour: '#FFD9A0' }); }
    G.labels(g, S, LB); if (H) { const [x, z] = H.at(1, (i0 + 0.5) * 2.5, Q); G.handle(g, S, [x, yF, z + 0.185], 'spade', { r: 13 }); } const lost = S.hist[0][2] - y.mid;
    const mmLost = y.trough / 130;                                       // kg on 100 m² of soil at 1,300 kg a cubic metre
    const bk = S.low != null ? Math.max(0, y.mid - S.low) : 0;
    K0.header(g, S.ta < 1 ? (p.begin === 'old' ? 'One hill, one fence: 40 cm of soil on each side, and your side is ' + (p.plants <= 5 ? 'ploughed bare' : p.plants + ' % covered') : 'One hill of bare ' + p.bed + ': where will soil come from?') : p.begin === 'old' ? (S.back != null ? 'Lost in ' + S.lost25.toFixed(0) + ' years, made again in ' + fmtN(Math.round((S.back - S.lost25) / 10) * 10) + ': 2.5 cm of soil' : S.low != null && S.yrs >= end ? (bk < 0.4 && S.cov < 40 ? (nar ? 'Plants gone again, soil gone' : 'You took the plants away again: ' + (y.mid < 2 ? 'now your side is down to bare rock' : 'the soil goes on shrinking')) : bk < 0.4 ? nar ? p.slope + '°: it never came back' : 'On a slope of ' + p.slope + '° it never came back: it washes off as fast as it is made' : nar ? bk.toFixed(1) + ' of 2.5 cm back' + (p.life ? '' : ', without life') : 'In ' + fmtN(Math.round(S.yrs - S.lost25)) + ' years only ' + bk.toFixed(1) + ' of the 2.5 cm have come back' + (p.life ? '' : ', with nothing alive to help')) : S.low != null && S.cov < 40 ? (nar ? 'Plants gone again, soil goes' : 'You took the plants away again, and the soil goes on shrinking: ' + y.mid.toFixed(0) + ' cm left') : S.low != null ? '2.5 cm went in ' + S.lost25.toFixed(0) + ' years. Now ' + (p.life ? 'plants hold' : 'a straw mat holds') + ' the slope: ' + bk.toFixed(1) + ' cm has been made again in ' + fmtN(Math.round(S.yrs - S.lost25)) + ' years' : y.mid < 2 ? 'Your side is down to bare rock; the wild side still has ' + w.mid.toFixed(0) + ' cm of soil' : lost > 0.4 ? 'Your slope has lost ' + lost.toFixed(1) + ' cm of soil in ' + fmtN(Math.round(S.yrs)) + ' years' : S.yrs >= end ? 'In ' + fmtN(end) + ' years this slope lost ' + (mmLost < 0.5 ? 'less than a millimetre of soil' : 'only ' + (mmLost < 9.5 ? mmLost.toFixed(1) + ' mm' : (mmLost / 10).toFixed(1) + ' cm') + ' of soil') + (nar ? '' : p.slope <= 0 ? ': it is flat' : p.wet <= 0 ? ': no rain falls' : S.cov >= 40 ? (p.life ? ': the plants hold it' : ': the straw mat holds it') : '') : 'So far both sides look alike') : p.wet <= 0 ? 'No rain: the rock hardly changes' : w.mid < 1 ? 'The first grains of soil are made from the rock below' : nar ? w.mid.toFixed(0) + ' cm of new soil in ' + fmtN(Math.round(S.yrs)) + ' years' : 'The rock breaks up from below: ' + w.mid.toFixed(0) + ' cm of soil on the wild side after ' + fmtN(Math.round(S.yrs)) + ' years',
      'hill to scale, its soil drawn ' + SEXX + ' times too thick · slope ' + p.slope + '°' + (nar ? '' : ' · on your slope: made ' + Q.yours.made.toFixed(2) + ' mm, lost ' + Math.max(0, y.lost).toFixed(2) + ' mm a year'));
  }

  /* ============================================================
     THE LAB — set-ups, the clock, the hands
     ============================================================ */
  const SETUPS = [
    { value: 'physical', label: 'Two boulders, one winter', teaches: ['E2.1'] },
    { value: 'chemical', label: 'Where did the rock go?', teaches: ['E2.2'] },
    { value: 'agents', label: 'River, wind, ice: one race', teaches: ['E2.3'] },
    { value: 'deposit', label: 'Carve a river, cut a delta', teaches: ['E2.4'] },
    { value: 'soil', label: 'Dig on both sides of the fence', teaches: ['E2.5'] }
  ];
  const BASE = {
    setup: 'physical', dayA: -5, nightA: -20, fillA: 100, dayB: 6, nightB: -4, fillB: 100, stone: 'granite', topup: true, agent: 'water',
    hill: 'limestone', cover: 'grass', rain: 1000, cuts: cutsSay(LAYS.meet), look: 'hill',
    river: 3, wind: 30, ice: 0.5, bigstone: 2,
    course: COURSES.bends, flow: 1.5, feed: 60, tilt: 2, sea: 5, mG: 1, mS: 1, mM: 1, dam: 'none', waves: 0, knife: 0,
    slope: 8, bed: 'granite', plants: 0, wet: 1000, life: true, begin: 'old', then: 'cover', pit: 45
  };
  const preset = o => Object.assign({}, BASE, o);
  const START = { physical: phySetup, chemical: cheSetup, agents: ageSetup, deposit: depSetup, soil: soiSetup }, STEP = { physical: phyStep, chemical: cheStep, agents: ageStep, deposit: depStep, soil: soiStep }, DRAW = { physical: drawPhysical, chemical: drawChemical, agents: drawAgents, deposit: drawDeposit, soil: drawSoil };
  function setup(S) { if (!S.cam) S.cam = Camera({ theta: -1.57, phi: 0.2, dist: 2, fov: 0.62 }); S.ta = 0; S.carry = null; S.miss = null; S.plough = null; START[S.p.setup](S); }
  function step(S, dt) { S.ta += dt; STEP[S.p.setup](S, dt); }
  const drawStage = (S, g) => DRAW[S.p.setup](S, g);

  /* where a finger is, on a line in the scene (0…1), or on a flat plane of it */
  function along(S, a, b, e) { const G = window.GL3, p = G.at(S, a), q = G.at(S, b), dx = q.x - p.x, dy = q.y - p.y; return clamp(((e.x - p.x) * dx + (e.y - p.y) * dy) / Math.max(1, dx * dx + dy * dy), 0, 1); }
  function onPlane(S, o, u, v, e) { const G = window.GL3; let a = 0, b = 0; for (let k = 0; k < 6; k++) { const P = (x, y) => G.at(S, [0, 1, 2].map(i => o[i] + u[i] * x + v[i] * y)), p = P(a, b), q = P(a + 0.01, b), r = P(a, b + 0.01), A = (q.x - p.x) / 0.01, B = (r.x - p.x) / 0.01, C = (q.y - p.y) / 0.01, D = (r.y - p.y) / 0.01, det = A * D - B * C || 1, X = e.x - p.x, Y = e.y - p.y; a += clamp((X * D - Y * B) / det, -1, 1); b += clamp((A * Y - C * X) / det, -1, 1); } return [a, b]; }
  function onDrag(S, e) {
    const p = S.p, id = e.id, mv = e.phase === 'move', set = (k, v) => { if (p[k] !== v) { p[k] = v; setup(S); } };
    if (/^(day|night)[AB]$/.test(id)) { if (!mv) return; const k = id.slice(-1), q = k === 'A' ? -1 : 1, z = T => 0.07 + (T + 25) / 40 * 0.40 * 0.92 + 0.02, x = TX[k] + q * 0.034, lo = -25, hi = 15; let v = Math.round(lo + along(S, [x, TY - 0.01, z(lo)], [x, TY - 0.01, z(hi)], e) * (hi - lo)); v = id[0] === 'd' ? Math.max(v, p['night' + k]) : Math.min(v, p['day' + k]); set(id, id[0] === 'd' ? clamp(v, -15, 15) : clamp(v, -25, 10)); return; }
    if (id === 'fillA' || id === 'fillB') { if (!mv || !S.bz) return; const k = id.slice(-1), B = S.bz, d = along(S, [BXX[k], B.yF, B.zAt(0)], [BXX[k], B.yF, B.zAt(0.4)], e); set(id, Math.round(100 * Math.pow(1 - d, 1.5) / 5) * 5); return; }
    if (id.startsWith('cut-')) { if (!mv) return; const [, i, j] = id.split('-').map(Number), yF = 0.06 - HD / 2 - 0.004, at = onPlane(S, [0, yF, 0], [1, 0, 0], [0, 0, 1], e), c = cutsOf(p).map(q => [q.x0 * 100, q.z0 * 100, q.x1 * 100, q.z1 * 100]); if (!c[i]) return; const ox = c[i][j * 2], oz = c[i][j * 2 + 1], nx = clamp(Math.round((at[0] - HX) / HILLU + 59), 4, 84), nz = clamp(Math.round((1 - (at[1] - 0.075) / (40 * HILLU)) * 100), 0, 90); c.forEach(q => [0, 2].forEach(m => { if (q[m] === ox && q[m + 1] === oz) { q[m] = nx; q[m + 1] = nz; } })); set('cuts', cutsSay(c)); return; }
    if (id === 'cup') { const at = onPlane(S, [0, -0.15, 0], [1, 0, 0], [0, 0, 1], e); if (e.phase !== 'end') { S.carry = { x: at[0], z: Math.max(0, at[1] - 0.03) }; return; } const near = at[0] > 0.50; S.carry = null; if (near) { S.miss = null; carryCup(S); } else if (Math.abs(at[0] - 0.3775) > 0.05 || at[1] > 0.15) S.miss = S.ta; return; }
    if (id === 'enter') { if (e.phase === 'end') p.look = p.look === 'cave' ? 'hill' : 'cave'; return; }
    if (id.startsWith('speed-')) { if (!mv) return; const l = id.slice(6), i = ['river', 'wind', 'ice'].indexOf(l), x0 = DKX(i) - 0.155, y = DKY - 0.085, f = along(S, [x0, y, -0.104], [x0 + 0.31, y, -0.104], e); p[l] = l === 'river' ? Math.round(f * 40) / 5 : l === 'wind' ? Math.round(f * 40) : Math.round(f * 30) / 10; return; }
    if (id.startsWith('big-')) { const l = id.split('-')[1], i = +(id.split('-')[2] || 4), a = onPlane(S, [0, 0, 0.03], [1, 0, 0], [0, 1, 0], e); if (e.phase === 'start') { S.lift = { l, i, at: undefined }; return; } if (mv) { S.lift = { l, i, at: [a[0], a[1]] }; return; } const q = S.lift; S.lift = null; if (!q || !q.at) return; const to = ['river', 'wind', 'ice'].reduce((m, k) => Math.abs(LANE[k] - q.at[1]) < Math.abs(LANE[m] - q.at[1]) ? k : m, 'river'); if (to !== l) M2.age.put(S.age, 'boulder', l, to, i); return; }
    if (id === 'tap') { if (!mv) return; const y = (lineOf(p)[0][1] - 0.5) * TD + 0.02; p.flow = Math.round(30 * along(S, [-TW / 2 - 0.02, y, TZ + 0.385], [-TW / 2 - 0.02, y, TZ + 0.455], e)) / 10; return; }
    if (id === 'knife') { S.knifeHeld = e.phase !== 'end'; if (!mv) return; const z = TZ + (p.knife > 0 ? 0.26 : 0.34), f = along(S, [0, -TD / 2, z], [0, -TD / 2 + 0.9 * TD, z], e); p.knife = Math.round(f * 100); return; }
    if (id === 'plough') { const at = onPlane(S, [0, 0, TZ + 0.19], [1, 0, 0], [0, 1, 0], e), u = clamp(at[0] / TW + 0.5, 0, 0.56), v = clamp(at[1] / TD + 0.5, 0.06, 0.94); if (e.phase === 'start') { S.plough = [[0, v]]; return; } if (!S.plough) return; const L = S.plough, l = L[L.length - 1]; if (u > l[0] + 0.035) L.push([u, v]); if (e.phase === 'end') { S.plough = null; if (L.length > 2) { if (L[L.length - 1][0] < 0.55) L.push([0.56, L[L.length - 1][1]]); set('course', L.map(q => q.map(t => Math.round(t * 100)).join(',')).join(';')); } } return; }
    if (id === 'spade') { if (!mv || !S.hh) return; const H = S.hh, a = H.at(1, 2, S.soi), b = H.at(1, 98, S.soi), yF = 0.10 - SDD / 2; p.pit = Math.round(along(S, [a[0], yF, a[1] + 0.185], [b[0], yF, b[1] + 0.185], e) * 96 / 2.5) * 2.5 + 2.5; p.pit = clamp(p.pit, 2.5, 97.5); }
  }
  function onPointer(S, x, y, down, type) { if (type === 'pointerdown' && kit()) kit().chipHit(S, x, y); }

  /* ============================================================
     THE GRAPHS
     ============================================================ */
  const CA = '#8FD0FF', CB = '#FFC56B', LGS = [[-5, '0.01 mm'], [-3.523, '0.3 mm'], [-2, '1 cm'], [-1, '10 cm'], [0, '1 m']], LGT = [[0, '1 s'], [1.78, '1 min'], [3.556, '1 h'], [4.94, '1 day'], [6.41, '1 month']];
  const CUPC = {}; const cupOf = p => { const k = p.hill + p.rain; if (!CUPC[k]) CUPC[k] = ['bare', 'grass', 'forest'].map(c => M2.che.run({ rock: p.hill, cover: c, cracks: [{ x0: 0.3, z0: 0, x1: 0.54, z1: 0.62 }] }, { rain: p.rain }, 2000).spring); return CUPC[k]; };
  function plot1(S, g) {
    const p = S.p, K = kit();
    if (p.setup === 'physical') { const H = S.hist, end = ENDS[p.agent], yr = p.agent === 'root', ym = Math.max(0.5, ...H.map(q => Math.max(q[1], q[2]))) * 1.15, Kk = K.plotKey(g, [{ c: CA, label: 'crack A' }, { c: CB, label: 'crack B' }]), P = g.Plot({ xmin: 0, xmax: yr ? end / 365 : end, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: yr ? 'years' : 'days', ylabel: 'mm wider than at first', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(1) }).frame(), f = yr ? 365 : 1; P.clip(() => { P.line(H.map(q => [q[0] / f, q[1]]), CA, 2.4); P.line(H.map(q => [q[0] / f, q[2]]), CB, 2.4); [['A', CA], ['B', CB]].forEach(([k, c]) => { if (S.b[k].split) { P.vline(S.b[k].day / f, c, [3, 3]); P.tag(S.b[k].day / f, ym * 0.9, k + ' splits', c, 'right', 0); } }); }); Kk.draw(P); return; }
    if (p.setup === 'chemical') { const H = S.hist, ym = Math.max(0.5, S.che.room) * 1.15, P = g.Plot({ xmin: 0, xmax: CHE_END, ymin: 0, ymax: ym, xlabel: 'thousand years', ylabel: 'metres across, widest place', xfmt: v => (v / 1000).toFixed(0), yfmt: v => v.toFixed(1) }).frame(); P.clip(() => { P.line(H.map(q => [q[0], q[1]]), '#C8E6A8', 2.6); const e = H[H.length - 1]; P.dot(e[0], e[1], 4.5, '#C8E6A8', '#0B0F18'); }); return; }
    if (p.setup === 'agents') { const Kk = K.plotKey(g, [{ c: CA, label: 'water' }, { c: '#FFE0A0', label: 'wind' }], 'speed that just starts it moving'), YS = [[-1, '0.1'], [0, '1'], [1, '10'], [2, '100']], P = g.Plot({ xmin: -5.1, xmax: 0.55, ymin: -1, ymax: 2.1, pad: { t: Kk.t }, xticks: LGS.map(q => q[0]), xfmt: v => (LGS.find(q => q[0] === v) || [0, ''])[1], xlabel: 'size of the grain or stone', yticks: YS.map(q => q[0]), yfmt: v => (YS.find(q => q[0] === v) || [0, ''])[1], ylabel: 'm/s' }).frame(), cur = f => { const o = []; for (let e = -5; e <= 0.5; e += 0.05) o.push([e, Math.log10(f(Math.pow(10, e)))]); return o; };
      P.clip(() => { P.line(cur(M2.age.startWater), CA, 2.4); P.line(cur(M2.age.startWind), '#FFE0A0', 2.4); if (p.river > 0.1) { P.hline(Math.log10(p.river), CA, [3, 4]); P.tag(0.5, Math.log10(p.river), 'your river', CA, 'right', -8); } if (p.wind > 0.1) { P.hline(Math.log10(p.wind), '#FFE0A0', [3, 4]); P.tag(0.5, Math.log10(p.wind), 'your wind', '#FFE0A0', 'right', -8); } P.dot(Math.log10(p.bigstone), Math.log10(M2.age.startWater(p.bigstone)), 5, '#D8CFC4', '#0B0F18'); }); Kk.draw(P); return; }
    if (p.setup === 'deposit') { const H = S.hist, ym = Math.max(50, ...H.map(q => Math.max(q[1], q[2], q[3]))) * 1.15, Kk = K.plotKey(g, [{ c: '#FF8A78', label: 'pot A, near' }, { c: '#FFD36B', label: 'pot B' }, { c: '#8FB4FF', label: 'pot C, far' }]), P = g.Plot({ xmin: 0, xmax: HRS, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'minutes', ylabel: 'grams caught', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => ['#FF8A78', '#FFD36B', '#8FB4FF'].forEach((c, i) => P.line(H.map(q => [q[0], q[1 + i]]), c, 2.4))); Kk.draw(P); return; }
    const H = S.hist, end = Math.max(100, p.begin === 'old' ? (S.yrs >= 300 ? S.yrs * 1.05 : 300) : RUNS.bare.years), ym = Math.max(20, ...H.map(q => Math.max(q[1], q[2]))) * 1.15, Kk = K.plotKey(g, [{ c: '#A8E08A', label: 'wild side' }, { c: CB, label: 'your side' }], 'middle of the slope'), P = g.Plot({ xmin: 0, xmax: end, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'years', ylabel: 'soil, cm', xfmt: v => fmtN(v), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { P.line(H.map(q => [q[0], q[1]]), '#A8E08A', 2.4); P.line(H.map(q => [q[0], q[2]]), CB, 2.4); }); Kk.draw(P);
  }
  function plot2(S, g) {
    const p = S.p, K = kit();
    if (p.setup === 'physical') { const root = p.agent === 'root', Kk = K.plotKey(g, [{ c: CA, label: 'air at A' }, { c: CB, label: 'air at B' }]), P = g.Plot({ xmin: 0, xmax: 4, ymin: -27, ymax: 17, pad: { t: Kk.t }, xlabel: 'the first days', ylabel: 'temperature, °C', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(), w = k => { const o = []; for (let d = 0; d <= 4; d += 0.05) o.push([d, M2.phy.airT(skyP(p, k), d * 86400)]); return o; }; P.clip(() => { P.hline(0, '#EAF6FF', [4, 3]); P.tag(3.95, 0, root ? 'water freezes here' : 'water freezes and melts here', '#EAF6FF', 'right', -8); P.line(w('A'), CA, 2.2); P.line(w('B'), CB, 2.2); }); Kk.draw(P); return; }
    if (p.setup === 'chemical') { const known = S.cup && S.dry >= 0.98, v = known ? cupOf(p) : [0, 0, 0], N = ['bare rock', 'grass', 'forest'], P = g.Plot({ xmin: -0.6, xmax: 2.6, ymin: 0, ymax: Math.max(60, ...v) * 1.2, xticks: [], ylabel: 'mg left by one litre', yfmt: q => q.toFixed(0), pad: { b: 26 } }).frame(); P.clip(() => { if (!known) { P.tag(1, 30, 'shows when a cup has been dried', '#A9B6D3', 'center', 0); return; } v.forEach((q, i) => { P.bar(i, q, 0.32, 0, ['bare', 'grass', 'forest'][i] === p.cover ? '#FFD36B' : '#9FC9A8'); P.tag(i, q, q.toFixed(0), '#FFFFFF', 'center', -9); }); }); const x = g.ctx; x.save(); x.fillStyle = g.theme['text-2']; x.font = '500 10px "IBM Plex Mono",monospace'; x.textAlign = 'center'; x.textBaseline = 'top'; N.forEach((t, i) => x.fillText(t, P.X(i), P.y0 + 7)); x.restore(); return; }
    if (p.setup === 'agents') { const Q = S.age, P = g.Plot({ xmin: 0, xmax: 7.6, ymin: 0.4, ymax: 3.6, xticks: LGT.map(q => q[0]), xfmt: v => (LGT.find(q => q[0] === v) || [0, ''])[1], xlabel: 'time to go 60 m', yticks: [1, 2, 3], yfmt: v => ['', 'ice', 'wind', 'river'][v] || '', pad: { l: 46 } }).frame(); P.clip(() => ['ice', 'wind', 'river'].forEach((l, r) => Q.lanes[l].forEach((q, k) => { if (q.arrived != null) P.dot(Math.log10(Math.max(1, q.arrived)), r + 1 + (l === 'ice' ? (k - 2) * 0.13 : 0), k === 4 ? 7 : 5, GRAIN[LOADS[k]], '#0B0F18'); }))); if (S.ta < 1.5) P.tag(3.8, 2.5, 'each dot is a load that has arrived', '#A9B6D3', 'center', 0); return; }
    if (p.setup === 'deposit') { const D = S.dep, Kk = K.plotKey(g, [{ c: GRAIN.gravel, box: true, label: 'gravel' }, { c: GRAIN.sand, box: true, label: 'sand' }, { c: GRAIN.mud, box: true, label: 'mud' }]), P = g.Plot({ xmin: -0.6, xmax: 2.6, ymin: 0, ymax: 100, xticks: [0, 1, 2], xfmt: v => ['A', 'B', 'C'][v], ylabel: '% of what the pot holds', yfmt: v => v.toFixed(0), pad: { t: Kk.t } }).frame(); P.clip(() => { const any = D.pots.some(q => q.total > 0.5); if (!any) P.tag(1, 50, 'the pots are still empty', '#A9B6D3', 'center', 0); D.pots.forEach((q, i) => { if (q.total <= 0.5) return; let y = 0; ['gravel', 'sand', 'mud'].forEach(k => { const h = 100 * q[k] / q.total; g.ctx.save(); g.ctx.fillStyle = GRAIN[k]; g.ctx.fillRect(P.X(i - 0.3), P.Y(y + h), P.X(i + 0.3) - P.X(i - 0.3), P.Y(y) - P.Y(y + h)); g.ctx.restore(); y += h; }); }); }); Kk.draw(P); return; }
    const mk = c => 10 / Math.max(1e-9, M2.soi.yearsToMake(1, c, { rock: p.bed, rain: Math.max(1, p.wet), life: p.life })), top = mk(0) * 1.25, P = g.Plot({ xmin: 0, xmax: 80, ymin: 0, ymax: Math.max(0.05, top), xlabel: 'soil already there, cm', ylabel: 'made by the rock, mm a year', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(2) }).frame(), o = []; for (let c = 0; c <= 80; c += 2) o.push([c, mk(c)]); P.clip(() => { P.line(o, '#E8D8B8', 2.4); [['wild', '#A8E08A', 'wild'], ['yours', CB, 'yours']].forEach(([k, c, t], i) => { const h = S.soi[k].mid; P.dot(h, mk(h), 5, c, '#0B0F18'); P.tag(h, mk(h), t, c, 'left', i ? 12 : -10); }); });
  }

  /* ============================================================
     READOUTS, THE RELATION IN WORDS, THE EQUATIONS
     ============================================================ */
  function readouts(S) {
    const p = S.p;
    if (p.setup === 'physical') { const o = []; ['A', 'B'].forEach(k => { const b = S.b[k]; o.push({ label: k + ': crack opened', value: b.split ? 'split' : b.opened.toFixed(2), unit: b.split ? 'on day ' + b.day.toFixed(0) : 'mm', flag: 'accent', hint: deg(p['day' + k]) + ' by day, ' + deg(p['night' + k]) + ' by night' }, { label: k + (p.agent === 'root' ? ': root' : ': times pushed wider'), value: p.agent === 'root' ? (b.root * 1000).toFixed(1) : String(b.pushes), unit: p.agent === 'root' ? 'mm thick' : '', hint: p.agent === 'root' ? null : b.pushes === 0 && b.strongest > 0.05 ? 'one long push that never lets go' : 'a half-frozen night counts as half' }, { label: k + ': hardest push', value: b.strongest.toFixed(2), unit: 'MPa', hint: p.agent === 'root' ? 'by the root' : 'melted right through ' + (b.melts || 0) + (b.melts === 1 ? ' time' : ' times') }); }); o.push({ label: 'Weight of each boulder', value: (S.b.A.mass / 1000).toFixed(1), unit: 'tonnes', hint: 'whole or in pieces' }, { label: 'Day', value: S.days.toFixed(0), unit: 'of ' + ENDS[p.agent], hint: p.agent === 'water' ? (p.topup ? 'melt water refills the cracks' : 'no water is added') : null }); return o; }
    if (p.setup === 'chemical') { const C = S.che, n = cutsOf(p).length; return [{ label: 'Years', value: fmtN(Math.round(S.yr)), unit: 'of 100,000' }, { label: 'Widest place', value: n ? wideSay(C.room) : 'no crack', unit: '', flag: 'accent', hint: n + ' cracks cut' }, { label: 'Rock gone from the hill', value: fmtN(Math.round(C.gone)), unit: 'tonnes' }, { label: 'Carried out by water', value: fmtN(Math.round(C.carried)), unit: 'tonnes', hint: 'the two must agree' }, { label: 'One litre leaves', value: S.cup && S.dry >= 0.98 ? S.cup.mg.toFixed(0) : '?', unit: S.cup && S.dry >= 0.98 ? 'mg when dried' : 'dry a cup to see' }, { label: 'Top of the hill lowered', value: C.lowered < 1000 ? C.lowered.toFixed(0) : (C.lowered / 1000).toFixed(1), unit: C.lowered < 1000 ? 'mm' : 'm' }, { label: 'Soft skin on the walls', value: C.skin.toFixed(2), unit: 'mm', hint: p.hill === 'granite' ? 'clay and rust' : 'granite only' }, { label: 'Rain', value: String(p.rain), unit: 'mm a year' }]; }
    if (p.setup === 'agents') { const over = ageOver(S), Q = S.age, o = [{ label: 'The big stone', value: Q.mass < 1000 ? Q.mass.toFixed(0) : (Q.mass / 1000).toFixed(1), unit: Q.mass < 1000 ? 'kg' : 'tonnes', hint: p.bigstone.toFixed(1) + ' m across' }, { label: 'Time', value: longSay(S.clk).split(' ')[0], unit: longSay(S.clk).split(' ')[1] }]; ['river', 'wind', 'ice'].forEach(l => { const b = Q.lanes[l][4]; o.push({ label: 'Big stone in ' + LNAME[l], value: b.here === false ? 'carried off' : b.arrived != null ? 'arrived' : S.ta > 5 && (b.x > 0.4 || S.clk > 60) ? HOW[b.how] : 'at the start', unit: b.here === false ? 'by you, to another lane' : b.arrived != null ? 'in ' + longSay(b.arrived) : '', flag: b.arrived != null ? 'accent' : null, hint: b.here === false ? null : l === 'ice' ? 'ice at ' + p.ice.toFixed(1) + ' m a day' : over ? 'needs ' + b.start.toFixed(1) + ' m/s; now ' + (+p[l]).toFixed(1) : 'now ' + (+p[l]).toFixed(1) + ' m/s' }); }); o.push({ label: 'Loads home', value: ['river', 'wind', 'ice'].map(l => Q.lanes[l].filter(q => q.arrived != null).length).join(' · '), unit: 'river · wind · ice' }); return o; }
    if (p.setup === 'deposit') { const D = S.dep, b = D.pots, W = S.wh || { newLand: 0, pond: 0 }, fed = (D.fed[0] + D.fed[1] + D.fed[2]) * 1000; return [{ label: 'Pot A, near', value: b[0].total.toFixed(0), unit: 'g', hint: mudShare(b[0]).toFixed(0) + ' % mud' }, { label: 'Pot B, middle', value: b[1].total.toFixed(0), unit: 'g', hint: mudShare(b[1]).toFixed(0) + ' % mud' }, { label: 'Pot C, far', value: b[2].total.toFixed(0), unit: 'g', hint: mudShare(b[2]).toFixed(0) + ' % mud' }, { label: 'New land in the sea', value: W.newLand.toFixed(0), unit: 'cm²', flag: 'accent' }, { label: 'Load fed to the river', value: (fed / 1000).toFixed(2), unit: 'kg', hint: p.feed + ' g a minute' }, { label: 'Held behind the wall', value: p.dam === 'none' ? 'no wall' : W.pond.toFixed(0), unit: p.dam === 'none' ? '' : 'g' }, { label: 'Table', value: p.tilt.toFixed(1), unit: '° tilt', hint: 'sea ' + p.sea.toFixed(1) + ' cm deep, waves ' + (p.waves > 0 ? (p.waves * 100).toFixed(0) + ' %' : 'off') }, { label: 'Knife', value: String(p.knife), unit: '% of the way in' }]; }
    const Q = S.soi, i = pitI(p), w = Q.wild.cells[i], y = Q.yours.cells[i]; return [{ label: 'Wild pit', value: w.cm.toFixed(0), unit: 'cm of soil', hint: 'dark top ' + w.dark.toFixed(0) + ' cm' }, { label: 'Your pit', value: y.cm.toFixed(0), unit: 'cm of soil', flag: 'accent', hint: 'dark top ' + y.dark.toFixed(0) + ' cm' }, { label: 'Pit dug at', value: (i * 2.5 + 1.25).toFixed(0), unit: 'm below the fence' }, { label: 'Made on your side', value: Q.yours.made.toFixed(3), unit: 'mm a year' }, { label: 'Lost from your slope', value: Math.max(0, Q.yours.lost).toFixed(2), unit: 'mm a year' }, { label: 'Caught at your foot', value: fmtN(Math.round(Q.yours.trough)), unit: 'kg', hint: 'wild side ' + fmtN(Math.round(Q.wild.trough)) + ' kg' }, { label: 'To make 2.5 cm again', value: S.back != null || p.begin === 'bare' || S.yrs >= soiEnd(p) ? (p.wet > 0 ? fmtN(Math.round(remake(p, 2.5) / 10) * 10) : 'never') : '?', unit: p.wet > 0 ? 'years' : '', hint: 'under 40 cm of soil' }, { label: 'Living things', value: p.life ? 'yes' : 'none', unit: p.life ? '' : 'on your side', hint: p.begin === 'old' ? (p.then === 'plough' ? 'no rest for your side' : (p.life ? 'after 2.5 cm is lost: plants on both sides' : 'after 2.5 cm is lost: a straw mat on your side')) : null }];
  }
  const PLAIN = {
    physical: 'Water needs about 9 % more room as ice. A full crack is pushed each time its water freezes, and opens a little more when the ice melts, fresh water runs in, and it freezes again. The lab counts how often the crack was pushed wider than before; a night that freezes half the water counts as half.',
    chemical: 'Rock carried out = what each litre holds × the litres that run through. Soil makes rain water sourer, so it can hold more rock.',
    agents: 'Water and wind move a stone only if they are fast enough for its size. Ice moves everything frozen into it, at the speed of the ice.',
    deposit: 'Fast water carries large grains; slow water carries only small ones. Where a river meets the sea it slows down, so the large grains drop first and the mud drifts on.',
    soil: 'Change in the soil = what the rock below makes − what washes and creeps away.'
  };
  function equation(S) {
    const p = S.p;
    if (p.setup === 'physical') return '<i>V</i><sub>ice</sub> = 1.09 × <i>V</i><sub>water</sub>: ' + ['A', 'B'].map(k => k + ' ' + p['fill' + k] + ' % × 1.09 = <b>' + (p['fill' + k] * 1.09).toFixed(0) + ' %</b> of the crack').join(' · ');
    if (p.setup === 'chemical') { const C = S.che; return 'CaCO<sub>3</sub> + H<sub>2</sub>O + CO<sub>2</sub> → Ca<sup>2+</sup> + 2 HCO<sub>3</sub><sup>−</sup> · ' + (p.hill === 'limestone' && p.rain > 0 ? 'load × flow = ' + C.spring.toFixed(0) + ' g/m³ × ' + fmtN(Math.round(C.supply || 0)) + ' m³ a year = <b>' + fmtN(C.spring * (C.supply || 0) / 1000) + ' kg of rock a year</b>' : 'no lime to dissolve here'); }
    if (p.setup === 'agents' && !ageOver(S)) return 'the speed a river needs to start a stone: <i>v</i><sub>start</sub> ≈ 0.18 <i>d</i><sup>0.487</sup>, with <i>d</i> in mm · worked out here for your stone when the race is over';
    if (p.setup === 'agents') return '<i>v</i><sub>start</sub> ≈ 0.18 <i>d</i><sup>0.487</sup> (<i>d</i> in mm) = 0.18 × ' + fmtN(p.bigstone * 1000) + '<sup>0.487</sup> = <b>' + M2.age.startWater(p.bigstone).toFixed(1) + ' m/s</b> · ice: 60 m ÷ ' + p.ice.toFixed(1) + ' m a day = <b>' + (p.ice > 0 ? (60 / p.ice).toFixed(0) + ' days' : 'never') + '</b>';
    if (p.setup === 'deposit') { const D = S.dep, f = (D.fed[0] + D.fed[1] + D.fed[2]) * 1000; return 'fed = laid down + lost over the edge + still moving · ' + p.feed + ' g/min × ' + S.mins.toFixed(0) + ' min = <b>' + fmtN(Math.round(f)) + ' g</b> · mud sinks at 0.07 mm/s, sand at 20 mm/s'; }
    const Q = S.soi, t = M2.soi.terms(Q, 'yours', pitI(p)); return 'at the spade: made = 0.077 × ' + (t.stone * t.rain * t.life).toFixed(2) + ' (rock, rain, life) × e<sup>−' + t.soil.toFixed(0) + '/43.5</sup> × ' + (t.swell * t.keep).toFixed(2) + ' (it swells) = <b>' + t.made.toFixed(3) + ' mm a year</b> · lost = <b>' + t.lost.toFixed(3) + ' mm a year</b>';
  }
  const EQ_NOTE = S => ({
    physical: 'Class word: breaking rock without changing what it is made of is <b>physical weathering</b>. The boulders were already cracked, 40 cm deep, with an old hairline below. Whole granite pulls apart near 10 MPa, but at the tip of a crack about 1 MPa is enough. In real cold winters, ice can also grow by drawing water through damp rock, which this model leaves out. How much each push opens the crack for good is an estimate, and so is the pace of the root, 0.2 mm thicker each year.',
    chemical: 'Class word: rock changed into something else, or dissolved, is <b>chemical weathering</b>. Clean rain is already a weak acid (pH about 5.6), because it takes carbon dioxide from the air. Soil air holds far more. In granite the pale crystals turn slowly to clay and the dark ones rust; the quartz stays. Speeds of dissolving follow Palmer and Dreybrodt; the share of rain that sinks in is an estimate.',
    agents: 'Class word: carrying weathered rock away is <b>erosion</b>. The speed that starts a stone in water follows Costa’s flood boulders and Hjulström’s curve; wind follows Bagnold. Settled mud is harder to start than sand, because its flakes cling together. Gravity needs no helper at all where a slope is steeper than about 35°. How fast each stone then travels is an estimate.',
    deposit: 'Class word: dropping what was carried is <b>deposition</b>. Nothing in this table knows what a delta is: water runs to where the sand is lowest, picks up what it can and drops what it cannot. The gravel is a light grit, because three litres a minute could not move stones. In salt water mud flakes clump and sink faster.',
    soil: 'Measured on hills in Marin, California (Heimsath, 1997): bare rock turns to soil at 0.077 mm a year, and more slowly the thicker the soil above it. When rock turns to soil it takes up about twice the room. Fresh volcanic ash turns to soil much faster, and in river valleys floods bring soil from elsewhere. The wash of rain on bare ground is set to lose a few millimetres a year, as ploughed fields do.'
  })[S.p.setup];

  /* ============================================================
     PREDICT FIRST
     ============================================================ */
  const crackWin = p => { const a = phyEnd(p, 'A'), b = phyEnd(p, 'B'), va = a.split ? 9 + 1 / a.day : a.opened, vb = b.split ? 9 + 1 / b.day : b.opened; return va < 0.05 && vb < 0.05 ? 'none' : a.split && b.split ? (Math.abs(a.day - b.day) < 8 ? 'same' : a.day < b.day ? 'A' : 'B') : Math.abs(va - vb) < 0.12 * Math.max(va, vb) ? 'same' : va > vb ? 'A' : 'B'; };
  const limey = p => p.hill === 'limestone' && p.rain > 0 && cutsOf(p).length > 0;
  const potKey = S => { const b = S.dep.pots, m = b.map(mudShare); if (b.every(q => q.total < 1)) return 'none'; const k = m.indexOf(Math.max(...m)); return Math.max(...m) < 80 ? 'same' : 'ABC'[k]; };
  /* did a big stone reach the finish in this lane, its own or one carried there? */
  const homeBy = (S, l) => S.age.lanes[l].slice(4).some(q => q.arrived != null);
  const OPEN_LAND = 4440;                                             // cm² of new land after three hours at the lab's own first settings, with no wall
  const loadSay = p => { const P = [['gravel', p.mG], ['sand', p.mS], ['mud', p.mM]].filter(q => q[1] > 0), n = P.map(q => q[0]), t = n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1] : n[0]; return p.feed <= 0 || !P.length ? 'Nothing is fed into the river: it can carry only what it digs up.' : P.length === 1 ? 'The river carries only ' + t + ' to the sea.' : 'The river carries ' + (P.every(q => q[1] === P[0][1]) ? 'equal shares of ' + t : P.map(q => q[1] + (q[1] === 1 ? ' part ' : ' parts ') + q[0]).join(', ')) + ' to the sea.'; };
  const PREDICT = {
    physical: { ask: S => { const p = S.p; return p.agent === 'root' ? 'A pine has seeded itself in each crack. There is ' + (Math.min(p.nightA, p.nightB) < 0 ? 'some' : 'no') + ' frost. In the next 15 years, can a root split a boulder that weighs as much as a truck?' : 'Crack A is ' + p.fillA + ' % full of water: ' + deg(p.dayA) + ' by day, ' + deg(p.nightA) + ' by night. Crack B is ' + p.fillB + ' % full: ' + deg(p.dayB) + ' by day, ' + deg(p.nightB) + ' by night. After one winter, which crack has opened more?'; }, about: S => ['dayA', 'nightA', 'dayB', 'nightB', 'fillA', 'fillB', 'stone', 'topup', 'agent'].map(k => S.p[k]).join(),
      options: S => S.p.agent === 'root' ? [{ v: 'yes', label: 'Yes' }, { v: 'open', label: 'It opens the crack, but no more' }, { v: 'none', label: 'Not in 15 years' }] : [{ v: 'A', label: 'A' }, { v: 'B', label: 'B' }, { v: 'same', label: 'Both the same' }, { v: 'none', label: 'Neither opens' }],
      answer: S => { if (S.p.agent !== 'root') return crackWin(S.p); const a = phyEnd(S.p, 'A'), b = phyEnd(S.p, 'B'); return a.split || b.split ? 'yes' : Math.max(a.opened, b.opened) >= 0.05 ? 'open' : 'none'; }, done: S => S.days >= ENDS[S.p.agent] || (S.fall.A >= 1 && S.fall.B >= 1) || (S.p.agent === 'root' && (S.fall.A >= 1 || S.fall.B >= 1)),
      why: S => { const p = S.p; if (p.agent === 'root') { const e = ['A', 'B'].map(k => phyEnd(p, k)), d = Math.min(...e.map(q => q.split ? q.day : 1e9)), m = Math.max(...e.map(q => q.opened)); return 'A root thickens a little on every warm day and pushes without a rest. It needs no frost, only warmth and time. ' + (d < 1e8 ? 'Here it took about ' + (d / 365).toFixed(0) + ' years.' : m >= 0.05 ? 'Here it opened the crack ' + m.toFixed(m < 0.95 ? 2 : 1) + ' mm in 15 years: it would need longer to split the rock.' : Math.max(...e.map(q => q.root)) > 1.15 ? 'Here the thicker one grew from 1 to ' + Math.max(...e.map(q => q.root)).toFixed(1) + ' mm in 15 years, and has not filled its crack yet: until it touches both walls it cannot push.' : 'Here it was too cold for the root to grow. That does not make roots weak: give the tree warmer days, and run it again.'); } const k = crackWin(p), ran = S.b && (S.days >= ENDS[p.agent] || S.b.A.split || S.b.B.split), a = ran ? S.b.A : phyEnd(p, 'A'), b = ran ? S.b.B : phyEnd(p, 'B'); if (k === 'none') { const own = (q, c) => 'Crack ' + c + ' ' + ({ 'never froze': 'never froze', 'never melted': q.melts > 0 ? 'hardly ever melted right through' : 'froze once and never melted again', 'not full': 'had room to spare, so its ice never touched both walls', empty: 'was dry' }[q.why] || (q.pushes > 0 ? 'was pushed ' + q.pushes + (q.pushes === 1 ? ' time' : ' times') + ', but too weakly to open' : 'was never pushed')); return own(a, 'A') + '. ' + own(b, 'B') + '. Ice can split rock, but only when a full crack freezes, melts and freezes again, many times.'; } if (k === 'same') return 'Both cracks were pushed about equally: ' + a.pushes + ' and ' + b.pushes + ' times.'; { const w = k === 'A' ? a : b, l = k === 'A' ? b : a, o = k === 'A' ? 'B' : 'A'; return 'The ice pushed crack ' + k + ' wider ' + w.pushes + (w.pushes === 1 ? ' time' : ' times') + ', crack ' + o + ' ' + (l.pushes ? l.pushes + (l.pushes === 1 ? ' time' : ' times') : l.why === 'never melted' && l.strongest > 0.05 ? 'never: it made one long push and stayed' : 'never') + '. ' + ({ 'never melted': !(l.melts > 0) && !p.topup ? 'In crack ' + o + ' the ice stayed, so it pushed only once. Cold alone is not enough.' : !(l.melts > 0) ? 'Crack ' + o + ' never melted right through, so no new water could run in to fill the wider gap. Cold alone is not enough.' : 'Crack ' + o + ' melted right through ' + l.melts + (l.melts === 1 ? ' time' : ' times') + ', crack ' + k + ' ' + (w.melts || 0) + '. ' + (l.melts < (w.melts || 0) ? 'Only a full melt lets new water run in.' : 'Its nights froze less of the water, so each push was smaller.'), 'not full': 'Crack ' + o + ' had room to spare, so its ice never pressed on both walls.', 'never froze': 'The water in crack ' + o + ' never froze.', empty: 'Crack ' + o + ' was dry.' }[l.why] || 'Each time the ice melts, water fills the wider crack, and the next frost pushes again.') + (p['fill' + o] < p['fill' + k] && l.why === 'pushed' ? ' Crack ' + o + ' was only ' + p['fill' + o] + ' % full, so its ice had more room before it pushed.' : '') + ' Count the pushes, not the cold.'; }; } },
    chemical: { ask: S => limey(S.p) ? 'In 100,000 years the rain will open these cracks into a cave. The spring at the foot will run perfectly clear all the time. Where will the missing rock be?' : 'The hill is ' + STONES[S.p.hill] + ', with ' + S.p.rain + ' mm of rain a year. After 100,000 years a cup of the clear spring water is boiled dry. What is left in it?', about: S => [S.p.hill, S.p.cover, S.p.rain, S.p.cuts].join(),
      options: S => limey(S.p) ? [{ v: 'sand', label: 'As sand on the cave floor' }, { v: 'water', label: 'In the clear water' }, { v: 'gas', label: 'Turned to gas, gone for good' }, { v: 'push', label: 'Nowhere: the crack was pushed wider' }] : [{ v: 'crust', label: 'A white crust' }, { v: 'little', label: 'Almost nothing' }, { v: 'empty', label: 'There is no water' }],
      now: 'Watch the cracks. You can also carry a cup from the spring to the hot plate yourself.', answer: S => limey(S.p) ? 'water' : S.p.rain <= 0 ? 'empty' : cheEnd(S.p).mg > 40 ? 'crust' : 'little', done: S => S.yr >= CHE_END - 1 && !!S.cup && S.cup.yr >= CHE_END - 1 && S.dry >= 0.98,
      why: S => limey(S.p) ? 'Rain is a very weak acid. It took the rock apart particle by particle, too small to see, and carried it out: ' + fmtN(Math.round(cheEnd(S.p).cracks)) + ' tonnes from the cracks, and ' + fmtN(Math.round(cheEnd(S.p).gone - cheEnd(S.p).cracks)) + ' more from the hilltop. Dissolved does not mean gone. ' + (S.p.cover === 'forest' ? 'Now try bare rock on top: the air in it holds less of the gas that makes rain an acid.' : S.p.cover === 'bare' ? 'Now try a forest on top: air in deep soil makes the water a stronger acid.' : 'Now try bare rock or a forest on top.') : S.p.rain <= 0 ? 'No rain, no spring, no change.' : S.p.hill === 'limestone' ? 'Even without a crack the rain dissolves the top of the hill, and carries it off.' : S.p.hill === 'sandstone' ? 'This sandstone is made of quartz grains, and quartz hardly dissolves. So there is no cave.' : 'Granite changes slowly into clay and rust instead of dissolving away. So there is no cave.' },
    agents: { ask: S => { const p = S.p, m = M2.age.mass(p.bigstone); return 'The big stone is ' + p.bigstone.toFixed(1) + ' m across and weighs ' + (m < 1000 ? m.toFixed(0) + ' kg' : (m / 1000).toFixed(0) + ' tonnes') + '. The river runs at ' + p.river.toFixed(1) + ' m/s, the wind blows at ' + p.wind + ' m/s, and the ice creeps ' + p.ice.toFixed(1) + ' m a day. Which gets it to the finish?'; }, about: S => [S.p.river, S.p.wind, S.p.ice, S.p.bigstone].join(),
      options: [{ v: 'river', label: 'The river' }, { v: 'wind', label: 'The wind' }, { v: 'ice', label: 'The glacier' }, { v: 'many', label: 'More than one of them' }, { v: 'none', label: 'None of them' }], answer: S => { const w = S.age && ageOver(S) ? ['river', 'wind', 'ice'].filter(l => homeBy(S, l)) : ageEnd(S.p); return w.length > 1 ? 'many' : w.length ? w[0] : 'none'; }, done: S => ageOver(S),
      why: S => { const w = ['river', 'wind', 'ice'].filter(l => homeBy(S, l)), n = M2.age.startWater(S.p.bigstone).toFixed(1), took = S.age.lanes.ice[4].here === false; return (took && !w.includes('ice') ? 'You took the stone off the ice, so the ice had none to bring. Put it back and run again. ' : w.includes('ice') ? 'The slowest one brings the biggest stone, because it does not have to push it: the stone is frozen in, and rides. ' : S.p.ice > 0 ? 'The ice did not carry a big stone this time. ' : 'The ice is not moving, so nothing in it moves. ') + 'Water would need about ' + n + ' m/s for this stone. ' + (S.p.river >= 1 || S.p.wind >= 10 ? 'Look at the heaps: which is sorted by size, and which is a jumble?' : 'Give the river and the wind some speed, and compare the heaps: which is sorted by size?'); } },
    deposit: { ask: S => S.p.dam === 'none' ? loadSay(S.p) + ' Pot A stands near the mouth, B further out, C far out. After three hours, which pot will hold almost nothing but mud?' : 'A wall now stands across the river. A second table runs the same river with no wall. After three hours, will the walled river have built more or less new land in the sea?', about: S => [S.p.course, S.p.dam === 'none', S.p.mG, S.p.mS, S.p.mM, S.p.feed > 0].join(),
      options: S => S.p.dam === 'none' ? [{ v: 'A', label: 'A: mud is sticky and stops first' }, { v: 'B', label: 'B' }, { v: 'C', label: 'C' }, { v: 'same', label: 'None of them will be nearly all mud' }, { v: 'none', label: 'None: nothing gets there at all' }] : [{ v: 'more', label: 'More' }, { v: 'as', label: 'About the same' }, { v: 'less', label: 'Less' }], answer: S => { if (S.p.dam === 'none') return potKey(S); const v = M2.dep.where(S.dep).newLand, w = S.twin ? M2.dep.where(S.twin).newLand : OPEN_LAND; return v > w * 1.15 + 20 ? 'more' : v < w * 0.85 - 20 ? 'less' : 'as'; }, done: S => S.mins >= HRS && (S.p.dam === 'none' || !!S.level),
      why: S => S.p.dam === 'none' ? (S.p.flow <= 0 ? 'Without moving water nothing travels.' : S.p.feed <= 0 || S.p.mG + S.p.mS + S.p.mM <= 0 ? 'Nothing was fed in. All that lies in the pots the river dug from its own bed: ' + S.dep.pots.map(q => q.total.toFixed(0) + ' g').join(', ') + '.' : S.p.mM <= 0 ? 'No mud was fed in, so no pot can fill with mud. ' + (S.p.mS > 0 ? 'Sand' : 'Gravel') + ' is too heavy to stay in slow water: it drops near the mouth.' + (S.p.mS <= 0 && S.dep.pots[0].sand > 5 ? ' You fed no sand: the ' + S.dep.pots[0].sand.toFixed(0) + ' g of sand in pot A the river dug from its own bed.' : '') :  potKey(S) === 'none' ? 'Hardly a grain reached the pots. Give the river more water, more tilt or something to carry.' : potKey(S) === 'same' && (S.dep.choked || S.dep.pots[2].total < 1) ? 'This river is too weak for its load. ' + (S.dep.choked ? 'Sand has piled up as far as the hopper' : 'It dropped most of it on the way') + ', and pot C holds only ' + S.dep.pots[2].total.toFixed(0) + ' g. Give it more water or more tilt, and the pots will sort themselves.' : potKey(S) === 'same' && (S.dep.full || S.p.sea <= 2.5) ? (S.p.sea <= 2.5 ? 'The sea was so shallow that it filled up, and the river ran on over the new land, as far as pot C. Make the sea deeper, and the pots will sort themselves.' : 'The river brought so much, so fast, that it filled the sea and ran on over the new land, as far as pot C. Give it less tilt, less water or less to carry, and the pots will sort themselves.') : potKey(S) === 'same' ? 'Here the river ran so fast that it carried sand' + (S.dep.pots[2].gravel > 5 ? ' and even gravel' : '') + ' as far as pot C, so no pot holds only mud: C is ' + mudShare(S.dep.pots[2]).toFixed(0) + ' % mud. Give it less tilt or less water, and the pots will sort themselves.' : 'Where the river meets the sea it slows. ' + (S.p.mG + S.p.mS > 0 ? 'Gravel and sand drop at once and build land. ' : 'You fed it only mud: the sand here was dug by the river from its own bed. ') + 'Some mud is trapped with the sand near the mouth, ' + S.dep.pots[0].mud.toFixed(0) + ' g of it in pot A; but a mud flake sinks so slowly that ' + (potKey(S) === 'C' ? (mudShare(S.dep.pots[2]) >= 97 ? 'only mud gets as far as pot C.' : 'pot C is nearly all mud, ' + mudShare(S.dep.pots[2]).toFixed(0) + ' %.') : 'most of it drifts on past the pots.') + ' Pull the knife through the delta to see its layers.') : (S.p.flow <= 0 ? 'Without moving water nothing travels, wall or no wall.' : 'The water slows in the pond behind the wall and drops its load there: ' + (S.wh ? S.wh.pond.toFixed(0) : '0') + ' g. ' + (S.p.dam === 'hills' ? 'Below the wall the clear water digs into its own bed, and what new land there is comes mostly from that. A wall in the hills can starve a beach far away. ' : 'The wall stands close to the shore, so hardly any sand is left to feed the new land. ') + (S.p.waves > 0 ? 'The waves eat at the shore all the time, and there is no new sand to mend it.' : 'Turn on the waves and look again.')) },
    soil: { ask: S => S.p.begin === 'old' ? 'Your side has 40 cm of soil and is ' + (S.p.plants <= 5 ? 'ploughed bare' + (S.p.life ? '' : ', with nothing alive in it') : S.p.plants + ' % covered with ' + (S.p.life ? 'plants' : 'a straw mat, with nothing alive on it')) + '. Suppose it loses 2.5 cm. How long will the rock below take to make those 2.5 cm again?' : 'This hill is bare rock. In 10,000 years soil can grow on it. Where will that soil come from?', about: S => [S.p.begin, S.p.slope, S.p.bed].join(),
      options: S => S.p.begin === 'old' ? [{ v: 'year', label: 'About a year' }, { v: 'life', label: 'About a lifetime' }, { v: 'cent', label: 'Several hundred years' }, { v: 'thou', label: 'Thousands of years' }, { v: 'never', label: 'It will never be made again here' }] : [{ v: 'below', label: 'Mostly from the rock underneath' }, { v: 'leaves', label: 'Only from dead leaves' }, { v: 'dust', label: 'Dust that falls on top' }, { v: 'none', label: 'No soil will form' }],
      answer: S => { const p = S.p; if (p.begin === 'old') { const y = p.wet > 0 ? remake(p, 2.5) : 1e9; return y < 5 ? 'year' : y < 130 ? 'life' : y < 1000 ? 'cent' : y < 20000 ? 'thou' : 'never'; } return p.wet <= 0 ? 'none' : 'below'; }, done: S => S.p.begin === 'old' ? S.back != null || S.yrs >= soiEnd(S.p) : S.yrs > 6000,
      why: S => { const p = S.p; return p.begin === 'old' ? (p.wet > 0 ? 'The rock below makes 2.5 cm in about ' + fmtN(Math.round(remake(p, 2.5) / 10) * 10) + ' years, if none washes away. ' + (p.bed === 'limestone' ? 'Limestone leaves little soil, because most of it dissolves. ' : '') : 'Rock needs water to turn into soil, and here no rain falls. ') + 'Soil is made from below, and the soil on top slows the work like a blanket.' + (() => { if (S.lost25 == null) return p.slope <= 0 ? ' Your ground is flat, so its soil stays, with plants or without.' : p.wet <= 0 ? ' No rain washes it, but ' + (p.plants < 40 ? 'ploughing and ' : '') + 'its own weight still move' + (p.plants < 40 ? '' : 's') + ' it slowly downhill.' : p.plants >= 40 ? ' With this cover the slope loses very little.' : ' Your slope has not lost 2.5 cm yet.'; const a = ' Your slope lost it in ' + S.lost25.toFixed(0) + ' years'; if (S.back != null) return a + '. You watched it come back in ' + fmtN(Math.round((S.back - S.lost25) / 10) * 10) + (Math.round((S.back - S.lost25) / 10) > Math.round(remake(p, 2.5) / 10) ? (S.dead5 && p.life ? ': longer, because for part of that time nothing lived in it.' : ': longer, because a little still washes off while it grows.') : '.'); if (p.then === 'plough') return a + ', and you went on as before, so it kept shrinking.'; if (S.low != null && S.cov < 40 && S.soi.yours.mid - S.low < 0.4) return a + '. The plants were bringing it back, but you took them away again.'; const got = S.low != null ? S.soi.yours.mid - S.low : 0; return a + '. ' + (got > 1.2 ? 'In the time you watched, ' + got.toFixed(1) + ' cm came back: ' + (p.life ? 'on a slope it takes longer.' : 'without living things the rock turns into soil only half as fast.') : got > 0.4 ? 'Only ' + got.toFixed(1) + ' cm came back: ' + (p.life ? '' : 'without living things soil is made only half as fast, and ') + 'on this slope much of it washes off as it is made.' : 'On this slope it does not come back: it washes off about as fast as it is made' + (p.life ? '.' : ', and without living things it is made only half as fast.')); })() : p.wet <= 0 ? 'Without water the rock hardly changes.' : !p.life ? 'On your side nothing lives: only water and air change the rock, half as fast, and there is no dark layer. Over the fence roots and small animals help, and dead plants add the dark layer at the top. Dig on both sides, and compare.' : 'Water, roots and small animals break and change the rock from the top down, so the soil grows from below. Dead plants add the dark layer at the top. Dig near the top and at the foot, and compare.'; } }
  };

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const is = v => S => S.p.setup === v, T4 = (k, label, lo, hi) => ({ key: k, label, min: lo, max: hi, step: 1, unit: '°C', restructure: true }), wat = S => S.p.agent === 'water';
  L.register({
    id: 'g7e-stream-table', grade: 7, unit: '7E', topics: ['E2'], subject: 'earth', name: 'The Stream Table', chapter: 'Earth’s Materials and Moving Plates', exams: ['NGSS MS-ESS2-2', 'CAST'],
    is3D: true, bloom: false, autoplay: true, predict: PREDICT, plain: S => PLAIN[S.p.setup],
    stageHint: S => ({ physical: 'Drag the day and night marks', chemical: inCave(S) ? 'Click the gold ring to go outside again' : S.p.look === 'cave' && limey(S.p) && S.yr < CHE_END - 1 ? 'Wait until a person fits' : S.che && S.che.room >= FITS ? 'Click the ring in the cave to step inside' : S.ta < 1.3 ? 'Drag the ends of the cracks' : 'Carry the cup from the spring to the hot plate', agents: 'Carry a stone, or slide a speed', deposit: S.p.knife > 0 ? 'Push the knife further in, or back out' : S.mins >= HRS ? 'Pull the red knife through the delta' : S.ta < 1.4 ? 'Drag the lower ring to plough a new course' : 'Lift the ring on the tap for more water', soil: 'Drag the spade along the slope' })[S.p.setup] + ' · drag to turn',
    lede: 'Ask one question five times: <b>where did the rock go?</b> Split a boulder with a winter. Grow a <b>cave</b> where you sawed a crack, and find the missing rock in clear water. Race a river, a wind and a glacier. Plough a river to the sea, then <b>cut its delta open</b>. Dig on both sides of a fence.',
    params: BASE,
    presets: [
      { name: 'Two winters', params: preset({}) },
      { name: 'Not quite full', params: preset({ dayA: 6, nightA: -4, fillA: 80 }) },
      { name: 'Colder still, or just crossing', params: preset({ dayA: 12, nightA: -18, dayB: 5, nightB: -3 }) },
      { name: 'A pine moves in', params: preset({ agent: 'root', dayA: 15, nightA: 5, dayB: 4, nightB: -2 }) },
      { name: 'A cup of clear water', params: preset({ setup: 'chemical' }) },
      { name: 'Under a forest', params: preset({ setup: 'chemical', cover: 'forest' }) },
      { name: 'Cracks that cross', params: preset({ setup: 'chemical', cuts: cutsSay(LAYS.cross) }) },
      { name: 'A hill of granite', params: preset({ setup: 'chemical', hill: 'granite' }) },
      { name: 'The slow lane', params: preset({ setup: 'agents' }) },
      { name: 'A river in flood', params: preset({ setup: 'agents', river: 8 }) },
      { name: 'A quiet day', params: preset({ setup: 'agents', river: 0.2, wind: 5, ice: 0 }) },
      { name: 'Plough and pour', params: preset({ setup: 'deposit' }) },
      { name: 'A wall in the hills', params: preset({ setup: 'deposit', dam: 'hills' }) },
      { name: 'A wall by the shore, and waves', params: preset({ setup: 'deposit', dam: 'shore', waves: 1 }) },
      { name: 'Steep and fast', params: preset({ setup: 'deposit', tilt: 4, flow: 2.5 }) },
      { name: 'Both sides of the fence', params: preset({ setup: 'soil' }) },
      { name: 'Go on ploughing', params: preset({ setup: 'soil', then: 'plough' }) },
      { name: 'Keep a crop on it', params: preset({ setup: 'soil', plants: 80 }) },
      { name: 'Ten thousand years from bare rock', params: preset({ setup: 'soil', begin: 'bare', plants: 95 }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'Boulder A', when: is('physical'), items: [T4('dayA', 'Day', -15, 15), T4('nightA', 'Night', -25, 10), { key: 'fillA', label: 'Crack filled', min: 0, max: 100, step: 5, unit: '%', restructure: true, when: wat }] },
      { group: 'Boulder B', when: is('physical'), items: [T4('dayB', 'Day', -15, 15), T4('nightB', 'Night', -25, 10), { key: 'fillB', label: 'Crack filled', min: 0, max: 100, step: 5, unit: '%', restructure: true, when: wat }] },
      { group: 'Both boulders', when: is('physical'), items: [{ key: 'agent', type: 'select', label: 'In the crack', restructure: true, options: [{ value: 'water', label: 'water' }, { value: 'root', label: 'a tree root' }] }, { key: 'stone', type: 'select', label: 'Rock', restructure: true, options: [{ value: 'granite', label: 'granite' }, { value: 'sandstone', label: 'sandstone' }] }, { key: 'topup', type: 'toggle', label: 'Melt water refills the cracks', restructure: true, when: wat }] },
      { group: 'The hill', when: is('chemical'), items: [{ key: 'hill', type: 'select', label: 'Rock', restructure: true, options: Object.keys(STONES).map(k => ({ value: k, label: STONES[k] })) }, { key: 'cover', type: 'select', label: 'On top', restructure: true, options: Object.keys(COVERS).map(k => ({ value: k, label: COVERS[k].name })) }, { key: 'rain', label: 'Rain', min: 0, max: 3000, step: 100, unit: 'mm a year', restructure: true }] },
      { group: 'Where you stand', when: is('chemical'), items: [{ key: 'look', type: 'select', label: 'You stand', display: true, options: [{ value: 'hill', label: 'beside the hill' }, { value: 'cave', label: 'inside the cave' }] }] },
      { group: 'The saw', when: is('chemical'), items: [{ key: 'cuts', type: 'select', label: 'Cracks', restructure: true, options: [['meet', 'two that meet'], ['apart', 'two apart'], ['cross', 'three that cross'], ['one', 'one'], ['none', 'none']].map(q => ({ value: cutsSay(LAYS[q[0]]), label: q[1] })) }] },
      { group: 'The three lanes', when: is('agents'), items: [{ key: 'river', label: 'River', min: 0, max: 8, step: 0.2, unit: 'm/s', fmt: v => v.toFixed(1) }, { key: 'wind', label: 'Wind', min: 0, max: 40, step: 1, unit: 'm/s' }, { key: 'ice', label: 'Glacier', min: 0, max: 3, step: 0.1, unit: 'm a day', fmt: v => v.toFixed(1) }, { key: 'bigstone', label: 'The big stone', min: 0.2, max: 3, step: 0.1, unit: 'm across', restructure: true, fmt: v => v.toFixed(1) }] },
      { group: 'The river', when: is('deposit'), items: [{ key: 'course', type: 'select', label: 'Groove', restructure: true, options: [{ value: COURSES.bends, label: 'winding' }, { value: COURSES.straight, label: 'straight' }, { value: COURSES.side, label: 'to one side' }] }, { key: 'flow', label: 'Tap', min: 0, max: 3, step: 0.1, unit: 'L a minute', fmt: v => v.toFixed(1) }, { key: 'dam', type: 'select', label: 'A wall across it', options: [{ value: 'none', label: 'none' }, { value: 'hills', label: 'in the hills' }, { value: 'shore', label: 'near the shore' }] }] },
      { group: 'The load', when: is('deposit'), items: [{ key: 'feed', label: 'Fed in', min: 0, max: 120, step: 5, unit: 'g a minute' }, { key: 'mG', label: 'Gravel', min: 0, max: 4, step: 1, unit: 'parts' }, { key: 'mS', label: 'Sand', min: 0, max: 4, step: 1, unit: 'parts' }, { key: 'mM', label: 'Mud', min: 0, max: 4, step: 1, unit: 'parts' }] },
      { group: 'The table', when: is('deposit'), items: [{ key: 'tilt', label: 'Tilt', min: 0, max: 6, step: 0.5, unit: '°', fmt: v => v.toFixed(1) }, { key: 'sea', label: 'Depth of the sea', min: 1, max: 7, step: 0.5, unit: 'cm', fmt: v => v.toFixed(1) }, { key: 'waves', label: 'Waves', min: 0, max: 1, step: 0.25, unit: '', fmt: v => v <= 0 ? 'none' : (v * 100).toFixed(0) + ' %' }, { key: 'knife', label: 'Knife pulled in', min: 0, max: 100, step: 5, unit: '%', display: true }] },
      { group: 'Your side', when: is('soil'), items: [{ key: 'plants', label: 'Plant cover', min: 0, max: 100, step: 5, unit: '%' }, { key: 'then', type: 'select', label: 'When 2.5 cm has gone', restructure: true, when: S => S.p.begin === 'old', options: [{ value: 'cover', label: 'cover it, and leave it alone' }, { value: 'plough', label: 'go on as before' }] }, { key: 'pit', label: 'Dig below the fence at', min: 2.5, max: 97.5, step: 2.5, unit: 'm' }] },
      { group: 'The whole hill', when: is('soil'), items: [{ key: 'begin', type: 'select', label: 'Starts as', restructure: true, options: [{ value: 'old', label: '40 cm of old soil' }, { value: 'bare', label: 'bare rock, for 10,000 years' }] }, { key: 'slope', label: 'Slope', min: 0, max: 25, step: 1, unit: '°', restructure: true }, { key: 'wet', label: 'Rain', min: 0, max: 2500, step: 100, unit: 'mm a year' }, { key: 'bed', type: 'select', label: 'Rock below', restructure: true, options: ['granite', 'limestone', 'basalt'].map(k => ({ value: k, label: k })) }, { key: 'life', type: 'toggle', label: 'Living things' }] }
    ],
    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ physical: 'How far each crack has opened', chemical: 'The cave grows', agents: 'How fast is fast enough?', deposit: 'What each pot has caught', soil: 'The depth of the soil' })[S.p.setup], draw: plot1 },
      { title: S => ({ physical: 'Crossing the freezing line', chemical: 'What each hill’s water carries', agents: 'Who arrived, and when', deposit: 'What the pots are filled with', soil: 'Thick soil slows its own making' })[S.p.setup], draw: plot2 }
    ],
    readouts, equation, eqNote: EQ_NOTE,
    problems: [
      { source: 'CAST pattern · does it fit?', params: preset({ dayA: 6, nightA: -4, fillA: 80 }), q: 'A crack can hold 100 mL. 80 mL of water runs in and freezes. As ice it takes 1.09 times as much room. How many millilitres of ice is that?', predict: { label: 'Room the ice takes', unit: 'mL', tol: 0.02 }, measure: S => S.p.fillA * 1.09, working: '80 × 1.09 = <b>87 mL</b>. The crack holds 100 mL, so there are 13 mL to spare, and the ice never pushes.' },
      { source: 'CAST pattern · nothing is lost', params: preset({}), q: 'A boulder of 4.7 tonnes splits in two. One piece weighs 2.2 tonnes. How many tonnes is the other?', predict: { label: 'The other piece', unit: 'tonnes', tol: 0.03 }, measure: () => { const m = M2.phy.start({ rock: 'granite', fill: 100 }).mass / 1000; return 0.54 * m; }, working: '4.7 − 2.2 = <b>2.5 tonnes</b>. It is still granite, and none of it has gone.' },
      { source: 'CAST pattern · rates', params: preset({ setup: 'chemical' }), q: 'One litre of this spring’s water leaves 186 mg of rock when it is boiled dry. How many milligrams do 4 litres carry?', predict: { label: 'Rock in 4 litres', unit: 'mg', tol: 0.03 }, measure: S => 4 * cheEnd(S.p).mg, working: '4 × 186 = <b>744 mg</b>. That is about three quarters of a gram, hidden in water that looks empty.' },
      { source: 'CAST pattern · comparing data', params: preset({ setup: 'chemical', cover: 'bare' }), q: 'Water from under grass leaves about 186 mg a litre. Water from bare rock leaves about 45 mg. How many times more rock does the water under grass carry?', predict: { label: 'Times more', unit: 'times', tol: 0.06 }, measure: S => cheEnd(preset({ setup: 'chemical', cover: 'grass' })).mg / cheEnd(preset({ setup: 'chemical', cover: 'bare' })).mg, working: '186 ÷ 45 = <b>4.1 times</b>. Rotting plants make the soil water sourer, so it dissolves more.' },
      { source: 'CAST pattern · slow but sure', params: preset({ setup: 'agents' }), q: 'The glacier moves 0.5 m a day. How many days does it need for 60 m?', predict: { label: 'Days', unit: 'days', tol: 0.02 }, measure: S => 60 / S.p.ice, working: '60 ÷ 0.5 = <b>120 days</b>. A snail could do it in a day, but a snail cannot carry 11 tonnes.' },
      { source: 'NGSS MS-ESS2-2 · reading a graph', params: preset({ setup: 'agents' }), q: 'Use the graph “How fast is fast enough?”. About how fast must a river run to start a cobble 10 cm across?', predict: { label: 'River speed', unit: 'm/s', tol: 0.15 }, measure: () => M2.age.startWater(0.1), working: 'Above 10 cm the blue line stands at about <b>1.7 m/s</b>, a fast walk. A 2 m boulder needs about 7 m/s.' },
      { source: 'CAST pattern · where is the rest?', params: preset({ setup: 'deposit', dam: 'hills' }), q: 'A river brings 90 g of sand in an hour. After a wall is built, only 20 g an hour reaches the sea. How many grams an hour stay behind the wall?', predict: { label: 'Stays behind the wall', unit: 'g', tol: 0.02 }, measure: () => 90 - 20, working: '90 − 20 = <b>70 g</b> every hour. The pond fills with sand, and the beach gets less.' },
      { source: 'CAST pattern · adding up a load', params: preset({ setup: 'deposit' }), q: 'The hopper feeds 60 g of gravel, sand and mud a minute. How many kilograms is that in three hours?', predict: { label: 'Total load', unit: 'kg', tol: 0.02 }, measure: S => S.p.feed * 180 / 1000, working: '60 × 180 minutes = 10,800 g = <b>10.8 kg</b>. All of it can be found again: in the river bed, the delta, or the sea.' },
      { source: 'CAST pattern · using up a store', params: preset({ setup: 'soil' }), q: 'A bare field loses 2 mm of soil a year. Its soil is 40 cm deep. In how many years is it gone?', predict: { label: 'Years', unit: 'years', tol: 0.02 }, measure: () => 400 / 2, working: '40 cm = 400 mm, and 400 ÷ 2 = <b>200 years</b>. The rock below makes only about a tenth of a millimetre a year at best.' },
      { source: 'NGSS MS-ESS2-2 · making it again', params: preset({ setup: 'soil' }), q: 'Under 40 cm of soil, granite makes about 0.053 mm of new soil a year. How many years for 25 mm?', predict: { label: 'Years', unit: 'years', tol: 0.03 }, measure: S => remake(S.p, 2.5), working: '25 ÷ 0.053 = <b>470 years</b>. The bare slope lost those 25 mm in a few years.' }
    ],
    walkthrough: [
      { title: 'No frost at all', ask: 'It never freezes here. Yet a rock with a young pine in its crack will split. What does the pushing?', reveal: 'The root. On every warm day it grows a little thicker and presses on both walls. It is slower than ice, but it never lets go. The pieces are still the same rock.', params: preset({ agent: 'root', dayA: 15, nightA: 5, dayB: 15, nightB: 5 }) },
      { title: 'What does the soil do?', ask: 'The same rain falls on bare limestone and on limestone under a forest. Which will have the wider cave?', reveal: 'The one under the forest. Rotting leaves and roots fill the soil with carbon dioxide, and the water becomes a stronger acid. It then carries about five times more rock.', params: preset({ setup: 'chemical', cover: 'forest' }) },
      { title: 'The lonely boulder', ask: 'A granite boulder sits alone on a bare rock dome in Yosemite. It is a different granite from the dome. Which lane brought it?', reveal: 'The ice lane. No river ran up there, and no wind can move it. A glacier carried it, then melted and set it down.', params: preset({ setup: 'agents', bigstone: 3, river: 4 }) },
      { title: 'If the sea rose', ask: 'The sea is raised from 5 cm to 7 cm. Where will the river drop its gravel now?', reveal: 'Further up the valley. A river drops its load where it meets still water, and that place has moved inland. So a stack of layers remembers where the shore was.', params: preset({ setup: 'deposit', sea: 7 }) },
      { title: 'One thing you may change', ask: 'The slope must still grow food. What one change would save the most soil?', reveal: 'Keep it covered. Plants and their roots break the fall of the rain and hold the ground. At 80 % cover the slope loses about a hundredth of what bare ground loses.', params: preset({ setup: 'soil', plants: 80 }) }
    ],
    quiz: [
      { q: 'Which of these is physical weathering?', options: ['marble fizzes in acid', 'iron in a rock turns to rust', 'ice splits a cliff into blocks of the same rock', 'rain hollows out a limestone cave'], answer: 2, why: 'The rock is broken but not changed. In the others it turns into something else, or dissolves.' },
      { q: 'How is a dissolved cave different from a frost-split cliff?', options: ['the rock itself was changed and carried off in the water', 'the cave took more time', 'the cave needs ice', 'there is no difference'], answer: 0, why: 'Dissolved rock leaves as particles too small to see. Split rock is still lying there.' },
      { q: 'A river slows from 3 m/s to 0.5 m/s. What happens to its load?', options: ['it drops everything', 'it drops only the mud', 'nothing changes', 'it drops the cobbles and gravel and keeps mud and some sand moving'], answer: 3, why: 'Slower water can carry only smaller grains. The largest fall first.' },
      { q: 'Why does a river drop its load where it meets a lake?', options: ['the lake is colder', 'the water slows and can no longer carry it', 'the lake pushes it back', 'the river runs out of water'], answer: 1, why: 'Speed is what carries grains. In still water even mud sinks in the end.' },
      { q: 'What is soil made of?', options: ['ground-up rock only', 'dead leaves only', 'broken and changed rock, dead plants, living things, air and water', 'mud left by floods'], answer: 2, why: 'It is made from the rock below and from what lives on it, over hundreds and thousands of years.' }
    ],
    notes: '<p><b>Breaking.</b> Ice, roots and tumbling break rock into smaller pieces of the same rock. This is physical weathering. Ice does most where water freezes and melts again and again.</p>' +
      '<p><b>Changing.</b> Rain is a weak acid. It dissolves limestone and turns some minerals to clay and rust. This is chemical weathering. Soil and plants make the water sourer.</p>' +
      '<p><b>Carrying.</b> Rivers, wind, ice and gravity move the pieces: erosion. Rivers and wind sort them by size. Ice carries everything, from mud to boulders.</p>' +
      '<p><b>Dropping.</b> When water slows down, it drops its load: first gravel, then sand, last mud. Layers build up where rivers meet lakes and seas.</p>' +
      '<p><b>Soil</b> forms from the rock below, with water, air and living things. It takes hundreds of years to make a few centimetres, and a few years to lose them.</p>' +
      '<div class="pyq"><em>Misconception to catch</em> “When rock wears away, it is gone.” It is always somewhere: as blocks at the foot of a cliff, as particles far too small to see in clear water, as sand on a beach, or as mud on the sea floor. Ask where the rock went, and you can follow it.</div>'
  });

  L.models = L.models || {};
  L.models['g7e-stream-table'] = Object.assign({}, M2, { phyEnd, cheEnd, ageEnd, crackWin, cutsSay, cutsOf, LAYS, remake, PREDICT, BASE });
})(window.InsightLab);
