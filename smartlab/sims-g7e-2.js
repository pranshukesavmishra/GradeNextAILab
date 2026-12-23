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
      const ROOT = 0.45e6, GROW = 1.5e-3 / YR, THREAD = 0.001;    // a root 1 mm thick at first, thickens 1.5 mm a year when warm, pushes up to about 0.45 MPa: estimate
      const shape = a => 1.12 + a * (-0.231 + a * (10.55 + a * (-21.72 + a * 30.39)));   // edge crack in a block of finite size (Tada, Paris & Irwin)
      const MASS = R => R.rho * 4 / 3 * Math.PI * 0.75 ** 3;
      function start(p) {
        const R = ROCK[p.rock] || ROCK.granite, B = { rock: ROCK[p.rock] ? p.rock : 'granite', agent: p.agent || 'water', topup: !!p.topup, fill: clamp(p.fill, 0, 100) / 100, t: 0,
          T: new Float64Array(N).fill(4), ice: new Float64Array(N), z: new Float64Array(N), width: new Float64Array(N), depth: DEEP0, open: WIDE0, open0: WIDE0,
          eased: 0, peak: 0, turns: 0, cold: false, best: 0, split: false, day: null, mass: MASS(R), root: p.agent === 'root' ? THREAD : 0, warm: 0, push: 0, pressure: 0, strongest: 0 };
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
          B.frozen = vw > 0 ? vi / vw : 0; const cell1 = vw > 0 ? B.frozen : T[1] < -0.2 ? 1 : 0;
          // a turn: ice grows by 15 points at least, then at least that much (and 40 % of it) melts again
          if (B.cold) { B.best = Math.max(B.best, cell1); if (cell1 < B.best - Math.max(0.15, 0.4 * B.best)) { B.cold = false; B.turns++; B.best = cell1; } } else { B.best = Math.min(B.best, cell1); if (cell1 > B.best + 0.15) { B.cold = true; B.best = cell1; } }
          if (B.split) continue;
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
          if (s >= 1 || B.depth >= JOIN) { B.split = true; B.day = B.t / DAY; B.depth = TALL; B.pressure = 0; B.push = 0; B.ice.fill(0); B.vol = 0; }
        }
        tell(B, airT(h, B.t)); return B;
      }
      function topOf(B, w) {                                     // depth of the water's top, m: volume below z in the crack is room x (1 - z/depth)^1.5
        const f = B.vol / Math.max(1e-12, room(B, w)); return B.depth * (1 - Math.pow(clamp(f, 0, 1), 2 / 3)); }
      const below = (B, w, z) => z >= B.depth ? 0 : room(B, w) * Math.pow(1 - z / B.depth, 1.5);
      const cellWater = (B, i, w, level) => { const a = Math.max(level, i * DZ), b = (i + 1) * DZ; return b <= a || a >= B.depth ? 0 : below(B, w, a) - below(B, w, b); };
      function tell(B, Ts) {
        const w = B.open + B.push; for (let i = 0; i < N; i++) B.width[i] = B.split ? 1000 * B.open : B.z[i] < B.depth ? 1000 * w * Math.sqrt(1 - B.z[i] / B.depth) : 0;   // mm
        B.air = Ts; B.days = B.t / DAY; B.mouth = 1000 * w; B.opened = 1000 * (B.open - B.open0); B.need = B.split ? 0 : need(B) / 1e6;   // mm, mm kept, MPa that would split it now
        B.waterTop = B.agent === 'root' || B.split ? null : topOf(B, w); B.pieces = B.split ? [0.46 * B.mass, B.mass - 0.46 * B.mass] : [B.mass]; return B;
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
        C.cup = C.spring; C.gone = C.rockLost / 1e6; C.carried = C.out / 1e6;  // tonnes from the strip; they must agree
        return C;
      }
      // The three smooth looks of a crack: points along it with their width. from top to foot, m
      const profile = e => Array.from(e.w);
      function run(p, h, years = 1e5) { const C = start(p); step(C, h, years); return C; }
      return { WIDE, HIGH, STRIP, NC, start, step, run, full, profile, COVER };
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
      function put(A, name, from, to) { const a = A.lanes[from].find(l => l.name === name), b = A.lanes[to].find(l => l.name === name); a.here = false; b.here = true; b.x = 0; b.moving = false; b.arrived = null; b.speed = 0; return A; }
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
        const u = clamp(h.river || 0, 0, 8), v = clamp(h.wind || 0, 0, 40), g = clamp(h.ice || 0, 0, 3) / DAY, sandy = A.lanes.wind[1].here; A.river = u; A.wind = v; A.ice = g * DAY;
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
       far more slowly than the water, so each small time of building uses a shorter time of flow. Grains: light gravel 1.5 mm,
       sand 0.2 mm, mud 0.01 mm. Nothing in the rule knows what a delta is. */
    const dep = (function () {
      const LX = 2.4, LY = 1.2, LAND = 0.55, TOP = 0.075, FLOORZ = 0.01, MAXL = 28;   // land for 55 % of the length: 7.5 cm of sand; sea floor 1 cm of old sand
      const NMAN = 0.015, HC = 0.012;                                    // Manning number of smooth fine sand; the sea is treated as 1.2 cm deep when waves of level run across it (faster sums, same resting state)
      // 0 gravel, 1 sand, 2 mud. pack: kg of dry grains in 1 m3 of bed. tc: push that starts it, Pa. near: m the river needs to pick up or drop its load
      // sand: Shields 0.047 x 1650 x g x 0.0002 = 0.15 Pa. light gravel (1.5 mm, crushed coal or plastic, 1400 kg/m3): Shields 0.056, 0.33 Pa. mud: 0.4 Pa once settled: estimate
      const KIND = [{ pack: 850, tc: 0.33, near: 0.05 }, { pack: 1600, tc: 0.152, near: 0.08 }, { pack: 700, tc: 0.4, near: 0.1 }];
      const D = [0.0015, 0.0002, 0.00001], RHOS = [1400, 2650, 2650];
      const SINK = 6.9e-5;                                                         // m/s, mud 0.01 mm in fresh water at 10 C (Stokes)
      const STILL = 0.06;                                                          // Pa: mud settles where the push is weaker than this: estimate
      const P73 = new Float64Array(2000); for (let i = 0; i < 2000; i++) P73[i] = Math.pow((i + 0.5) / 20000, -7 / 3);     // table of depth^(-7/3)
      const REP = [0.62, 0.9];                                                     // steepest slope: loose under water 32 degrees, damp above water 42
      function start(p) {
        const nx = p.nx || 96, ny = p.ny || 48, n = nx * ny, dx = LX / nx, f = () => new Float64Array(n), S = { nx, ny, n, dx, dy: LY / ny, t: 0, tilt: clamp(p.tilt === undefined ? 2 : p.tilt, 0, 6), sea: clamp(p.sea === undefined ? 5 : p.sea, 0, 10),
          z: f(), h: f(), qx: new Float64Array(n + ny), qy: f(), speed: f(), eta: f(), push: f(), wall: null, land0: 0,
          L: new Float64Array(n * MAXL * 4), nl: new Float64Array(n), carry: [f(), f(), f()], inlet: [], fed: [0, 0, 0], out: [0, 0, 0], start: [0, 0, 0], pots: [], ord: Array.from({ length: n }, (_, i) => i), water: 0, waves: 0, mix: null, substeps: 0 };
        S.mixp = norm(p.mix); const base = x => { const e = LAND * LX; return x < e ? TOP : Math.max(FLOORZ, TOP - (x - e) * 0.45); };
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) S.z[j * nx + i] = base((i + 0.5) * dx);
        carve(S, p.channel && p.channel.length > 1 ? p.channel : [[0, 0.5], [LAND, 0.5]]);
        for (let k = 0; k < n; k++) { S.nl[k] = 1; const o = k * MAXL * 4; S.L[o] = 0; S.L[o + 1] = S.z[k]; S.L[o + 2] = 0; S.L[o + 3] = -1; }     // old sand, time -1
        S.z0 = Float64Array.from(S.z); [0, 1, 2].forEach(g => S.start[g] = stored(S, g)); setDam(S, p.dam === undefined ? null : p.dam); fill(S);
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
        const F = S.feedK || (S.feedK = [0, 0, 0]); for (let g = 0; g < 3; g++) { const m = feed * S.mixp[g] * dt; F[g] = m; S.fed[g] += m; for (const k of S.inlet) carry[g][k] += m / S.inlet.length; }
        const done = S.done || (S.done = new Float64Array(n)), mark = ++S.substeps;
        for (let a = 0; a < n; a++) { const k = ord[a]; done[k] = mark; const m0 = carry[0][k], m1 = carry[1][k], m2 = carry[2][k], tau = push[k], d = h[k]; if (m0 + m1 + m2 <= 0 && tau < 0.15) continue;
          const i = k % nx, qe = i < nx - 1 ? Math.max(0, qx[k]) * dy : 0, qw = i ? Math.max(0, -qx[k - 1]) * dy : 0, qs = k + nx < n ? Math.max(0, qy[k]) * dx : 0, qn = k >= nx ? Math.max(0, -qy[k - nx]) * dx : 0, edge = i === nx - 1 ? Math.max(0, i ? qx[k - 1] : 0) * dy : 0, Q = qe + qw + qs + qn + edge;
          const T = top(S, k); const sh0 = shr[0], sh1 = shr[1], sh2 = shr[2], most = 0.35 * d + 2e-4; let rise = 0;
          for (let g = 0; g < 3; g++) { const K = KIND[g], M = g === 0 ? m0 : g === 1 ? m1 : m2, share = g === 0 ? sh0 : g === 1 ? sh1 : sh2; let go;
            if (g < 2) { const cap = Q > 1e-9 ? share * 0 + roll(g, tau) * dx * dt : 0, can = cap * (M > 0 || share > 0 ? 1 : 0), r = 1 - Math.exp(-dx / K.near), sup = can * share; go = M > can ? M - (M - can) * r : M + Math.max(0, sup - M) * r; if (Q <= 1e-9) go = 0; }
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
      }
      // the books, in grams: fed = stored (more than at the start) + out + still moving
      function books(S) { const n = ['gravel', 'sand', 'mud'], o = {}; n.forEach((m, g) => { let c = 0; for (const v of S.carry[g]) c += v; o[m] = { fed: S.fed[g] * 1000, stored: (stored(S, g) - S.start[g]) * 1000, out: S.out[g] * 1000, moving: c * 1000 }; }); return o; }
      // Grams of new land and beds beyond the first shore, and grams held behind the wall
      function where(S) { const a = S.dx * S.dy * 1000, s0 = Math.floor(LAND * S.nx); let sea = 0, pond = 0, landArea = 0, tip = 0; for (let k = 0; k < S.n; k++) { const i = k % S.nx, m = (newIn(S, k, 0) * 850 + newIn(S, k, 1) * 1600 + newIn(S, k, 2) * 700) * a; if (i >= s0) { sea += m; if (S.z[k] + S.lift[i] > S.sea / 100 - 1e-3 && S.z[k] > S.z0[k] + 2e-3) { landArea += S.dx * S.dy; tip = Math.max(tip, (i + 0.5) * S.dx - s0 * S.dx); } } else if (S.damCol && S.dam !== null && i < S.damCol) pond += m; } return { sea, pond, newLand: landArea * 1e4, reach: tip * 100 }; }   // g, g, cm2, cm
      // The knife: x, y from 0 to 1. For each of n columns the layers from the bottom up, heights in m above the table
      function section(S, x0, y0, x1, y1, n) {
        const o = []; for (let c = 0; c < n; c++) { const f = n > 1 ? c / (n - 1) : 0, i = clamp(Math.floor((x0 + (x1 - x0) * f) * S.nx), 0, S.nx - 1), j = clamp(Math.floor((y0 + (y1 - y0) * f) * S.ny), 0, S.ny - 1), k = j * S.nx + i, b = k * MAXL * 4, col = []; let z = 0;
          for (let q = 0; q < S.nl[k]; q++) { const a = b + q * 4, T = S.L[a] + S.L[a + 1] + S.L[a + 2]; if (T < 1e-9) continue; col.push({ z0: z, z1: z + T, gravel: S.L[a] / T, sand: S.L[a + 1] / T, mud: S.L[a + 2] / T, t: S.L[a + 3] }); z += T; } o.push(col); } return o;
      }
      function run(p, k, minutes, frame = 0.12) { const S = start(p); for (let t = 0; t < minutes - 1e-9; t += frame) step(S, k, Math.min(frame, minutes - t)); return S; }
      const sinkMud = m => m / SINK / 3600;                       // hours for mud to sink m metres
      return { LX, LY, LAND, TOP, KIND, start, step, section, books, where, run, sinkMud, setDam };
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
      function strip(slope, h0, cover, life) { const s = { h: new Float64Array(N).fill(h0), r: new Float64Array(N), dark: new Float64Array(N), clay: new Float64Array(N), age: new Float64Array(N), made: 0, lost: 0, trough: 0, dissolved: 0, rock: 0, cover, life, h0, start: h0 * DX * SOILD * N };
        if (h0 > 0) { s.dark.fill(life ? Math.min(h0, 0.22) : 0); s.clay.fill(0.4 * Math.max(0, h0 - 0.22)); }   // soil that is there at the start is old soil
        let z = 0; const t = Math.tan(slope * Math.PI / 180); for (let i = N - 1; i >= 0; i--) { s.r[i] = z - h0; z += DX * t * (i >= 30 ? 0.12 + 0.528 * ((N - i) / 10 - 0.1) : 1); } return s; }   // rock surface, m
      function start(p) { const h0 = p.soil === undefined ? 0 : p.soil / 100; return tell({ t: 0, slope: clamp(p.slope, 0, 30), rock: ROCK[p.rock] ? p.rock : 'granite', rain: p.rain === undefined ? 1000 : p.rain,
        wild: strip(clamp(p.slope, 0, 30), h0, 95, p.life !== false), yours: strip(clamp(p.slope, 0, 30), h0, p.cover === undefined ? 95 : p.cover, p.life !== false) }); }    // soil: cm at the start
      const fl = new Float64Array(N + 1);
      function grow(s, Q, dt) {
        const K = ROCK[Q.rock], w = wet(Q.rain), h = s.h; let made = 0, lost = 0; const life = s.life ? 1 : 0.5, cov = Math.exp(-COVER * s.cover);
        // slope wash and creep across each cell's lower edge, kg per m of width per year; the strip can only lose the soil it has
        fl[0] = 0; for (let i = 0; i < N; i++) { const a = s.r[i] + h[i], b = i < N - 1 ? s.r[i + 1] + h[i + 1] : a - Math.max(0, (s.r[i - 1] + h[i - 1] - a)) * 0.8, S = Math.max(0, (a - b) / DX), x = (i + 1) * DX;
          const creep = ((s.life ? CREEP : CREEP * 0.3) + PLOUGH * Math.max(0, 1 - s.cover / 50)) * S / (1 - Math.min(0.9, (S / 1.2) ** 2)) * SOILD * Math.min(1, h[i] / 0.1);
          const room = WASH * Q.rain * Math.pow(S, POW) * Math.pow(x / 20, LEN) * cov * x * 1;                     // what the running water can carry past this edge
          const have = fl[i] + h[i] * DX * SOILD / dt * 0.5; fl[i + 1] = Math.min(creep + room, have); }
        for (let i = 0; i < N; i++) {
          const p = MADE0 * K.speed * w * life * Math.exp(-h[i] / BLANKET), rock = p * dt, net = (fl[i] - fl[i + 1]) * dt / DX / SOILD;          // m of rock turned; m of soil gained from the slope
          const up = rock * ROCKD / SOILD * K.keep; h[i] += up + net; if (h[i] < 0) h[i] = 0; s.r[i] -= rock; s.rock += rock * ROCKD * DX; s.dissolved += rock * ROCKD * DX * (1 - K.keep); made += rock * ROCKD / SOILD * K.keep; if (i >= 4 && i < 24) lost -= net;
          // dark top: rotted plants mix down to about 25 cm in some hundreds of years; wash takes it first. Clay washes down over thousands
          const want = s.life ? Math.min(h[i], 0.25 * Math.min(1, 0.15 + s.cover / 100) * Math.min(1, Q.rain / 500)) : 0; s.dark[i] += Math.min(0, net) + (want - s.dark[i]) * (1 - Math.exp(-dt / 300)); s.dark[i] = clamp(s.dark[i], 0, h[i]);
          const cw = 0.45 * Math.max(0, h[i] - s.dark[i]); s.clay[i] += (cw - s.clay[i]) * (1 - Math.exp(-dt * w / 4000)); s.clay[i] = clamp(s.clay[i], 0, Math.max(0, h[i] - s.dark[i])); }
        s.trough += fl[N] * dt; s.made = made / N / dt * 1000; s.lost = lost / 20 / dt * 1000;
      }
      function step(Q, k, dtYears) {
        if (k.cover !== undefined) Q.yours.cover = clamp(k.cover, 0, 100); if (k.rain !== undefined) Q.rain = clamp(k.rain, 0, 3000); if (k.life !== undefined) Q.yours.life = !!k.life;
        let left = Math.max(0, dtYears); while (left > 1e-9) { const dt = Math.min(left, 5); left -= dt; grow(Q.wild, Q, dt); grow(Q.yours, Q, dt); Q.t += dt; } return tell(Q);
      }
      // made and lost: mm of soil a year (made: whole strip; lost: middle of the slope). trough: kg caught at the foot since the start
      // thickness and layers of each cell, cm. Dark top (A), clay rich (B), broken rock (C); mass books in kg
      function tell(Q) {
        for (const s of [Q.wild, Q.yours]) { let m = 0, top = 0, foot = 0; s.cells = Array.from({ length: N }, (_, i) => { const h = 100 * s.h[i], A = 100 * s.dark[i], B = 100 * s.clay[i]; m += s.h[i] * DX * SOILD; if (i >= 4 && i < 24) top += h / 20; if (i >= 33 && i < 39) foot += h / 6; return { cm: h, dark: A, clay: B, broken: h - A - B, z: s.r[i] + s.h[i] }; });
          s.kg = m; s.mid = top; s.foot = foot; s.gap = s.start + s.rock - s.dissolved - s.trough - m; }              // gap must stay 0
        return Q;
      }
      // Years for the rock below to make `cm` of soil under a cover of `under` cm
      const yearsToMake = (cm, under, o = {}) => { const K = ROCK[o.rock || 'granite']; return cm / 100 / (MADE0 * K.speed * wet(o.rain === undefined ? 1000 : o.rain) * (o.life === false ? 0.5 : 1) * Math.exp(-under / 100 / BLANKET) * ROCKD / SOILD * (o.full ? 1 : K.keep)); };
      function run(p, k, years) { const Q = start(p); return step(Q, k || {}, years); }
      return { N, DX, start, step, run, yearsToMake, MADE0, BLANKET };
    })();

    return { YR, DAY, phy, che, age, dep, soi };
  })();


  /* ============================================================
     3 · RIVER, WIND, ICE: ONE RACE
     ============================================================ */
  const LU = 0.0245, LX0 = -0.80, LANE = { river: -0.330, wind: 0.010, ice: 0.350 }, LW = 0.26, BIGX = 2.4, LOADS = ['mud', 'sand', 'gravel', 'cobbles', 'boulder'], AGET = 25, LNAME = { river: 'the river', wind: 'the wind', ice: 'the glacier' };
  function ageSetup(S) { S.run = (S.run || 0) + 1; S.age = M2.age.start({ stone: S.p.bigstone }); S.clk = 0; S.slid = 0; M2.age.step(S.age, S.p, 0); S.hist = []; }
  const ageH = p => ({ river: p.river, wind: p.wind, ice: p.ice });
  function ageStep(S, dt) { const p = S.p; if (S.ta < 1 || S.ta > AGET + 1.05) return; const a = M2.age.clock(S.ta - 1 - dt, { ice: p.ice }).t, b = M2.age.clock(S.ta - 1, { ice: p.ice }).t; let left = b - a; const n = Math.max(1, Math.min(24, Math.ceil(left / 0.4))); for (let i = 0; i < n; i++) M2.age.step(S.age, ageH(p), left / n); S.clk = b; S.slid += p.ice / 86400 * (b - a); }
  const ageEnd = p => M2.age.movers(p.bigstone, ageH(p));
  const longSay = s => s < 100 ? s.toFixed(0) + ' seconds' : s < 5400 ? (s / 60).toFixed(0) + ' minutes' : s < 172800 ? (s / 3600).toFixed(0) + ' hours' : (s / 86400).toFixed(0) + ' days', HOW = { stay: 'stays put', hop: 'hops', roll: 'rolls', hang: 'hangs in it', ride: 'rides, frozen in' };
  function drawAgents(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, Q = S.age;
    const sc = G.scene(S, 'agents' + p.bigstone, K => {
      const T = K.T, sky = K.sky({ elevation: 42, azimuth: 218, clouds: 0.25, haze: 0.45 }), back = A.backdrop(K); void back; void sky; const w = 1.86, d = 1.12, X = m => LX0 + m * LU;
      const inL = (y, c) => Math.abs(y - c) / (LW / 2), hf = (u, v) => { const x = (u - 0.5) * w, y = (v - 0.5) * d + 0.02, r = inL(y, LANE.river), i = inL(y, LANE.ice), n = A.fbm(x * 9, y * 9, 4, 3) - 0.45; let z = 0.020 * n; z -= 0.040 * A.smooth(1.0, 0.72, r); z -= 0.022 * A.smooth(1.05, 0.90, i); z += 0.10 * A.smooth(1.05, 1.5, i) * (0.4 + A.ridge(x * 3 + 2, y * 3, 5, 41)) * (y > LANE.ice ? 1.6 : 0.15); const wd = A.smooth(1.0, 0.8, inL(y, LANE.wind)); z = z * (1 - wd) + wd * (0.004 + 0.0035 * Math.sin(x * 95 + 4 * A.noise(x * 6, y * 9, 7))); return z; };
      const tint = (u, v, z, s, n) => { const x = (u - 0.5) * w, y = (v - 0.5) * d + 0.02, f = A.fbm(x * 8, y * 8, 4, 20), f2 = A.fbm(x * 40, y * 40, 2, 25), k = 0.86 + 0.28 * n; let c = A.mix3([104, 130, 66], [146, 150, 88], A.smooth(0.35, 0.65, f)); c = A.mix3(c, [150, 134, 104], A.smooth(0.98, 0.75, inL(y, LANE.river))); c = A.mix3(c, [222, 194, 140], A.smooth(1.15, 0.95, inL(y, LANE.wind) + 0.2 * (f2 - 0.5))); const i = A.smooth(1.7, 1.1, inL(y, LANE.ice)) ; c = A.mix3(c, [142, 138, 134], Math.max(i, A.smooth(0.46, 0.52, y))); c = A.mix3(c, [238, 243, 249], A.smooth(0.05, 0.10, z + 0.05 * (f - 0.5)) * A.smooth(1.8, 1.0, s)); return [c[0] * k, c[1] * k, c[2] * k]; };
      const st = A.strata({ s: 0.03, len: w }), L = A.land(K, { w, d, nx: 300, ny: 150, base: -0.12, h: hf, tint, px: 1200, grain: 14, at: [0, 0.02, 0], cut: { s: st, e: st, w: st, n: st } });
      // the river: moving water between its banks. The faster it runs, the whiter it is
      const wm = A.water(K, { tile: 5, ar: 0.5, chop: 0.5, m: { color: '#2F7FA0', opacity: 0.62, roughness: 0.10 } }), rw = K.mesh(new T.PlaneGeometry(w - 0.002, LW * 0.93), wm, { at: [0, LANE.river, -0.008], order: 3, cast: false }), foam = K.swarm(260, 0.0030, new T.MeshBasicMaterial({ color: '#F4FBFF', transparent: true, opacity: 0.55, depthWrite: false }), { seg: 6, cast: false, order: 4 }), wf = K.plane(LW * 0.93, 0.030, 'liquid', { at: [w / 2 + 0.0006, LANE.river, -0.024], rot: [Math.PI / 2, Math.PI / 2, 0], order: 3, m: { color: '#2F7FA0', opacity: 0.6 }, cast: false }); void wf;
      // wind: streaks of blown dust
      const dust = K.swarm(300, new T.CylinderGeometry(0.0006, 0.0006, 1, 5).rotateZ(Math.PI / 2), new T.MeshBasicMaterial({ color: '#FFF3D8', transparent: true, opacity: 0.5, depthWrite: false }), { cast: false, order: 4 });
      // the glacier: a tongue of blue-white ice, cracked across, dirty along its sides, with the stones frozen in it
      const iceG = new T.PlaneGeometry(1.52, LW * 1.02, 190, 34), IP = iceG.attributes.position; const iceZ = (x, y) => { const e = 1 - Math.pow(Math.abs(y - LANE.ice) / (LW * 0.51), 3.2), sn = A.smooth(X(61.5), X(52), x); return -0.018 + 0.135 * Math.sqrt(Math.max(0, e)) * Math.pow(sn, 0.55); }; const crv = (x, y) => { const q = (x + 0.10 * Math.cos((y - LANE.ice) / LW * 2.6)) * 17 + 0.8 * A.noise(x * 7, y * 9, 5), f = Math.abs(q - Math.round(q)); return A.smooth(0.10, 0.02, f) * A.smooth(0.35, 0.6, A.noise(Math.round(q) * 3.1, 2, 6)); };
      const ice = K.mesh(iceG, new T.MeshPhysicalMaterial({ color: '#FFFFFF', vertexColors: true, roughness: 0.38, clearcoat: 0.35, envMapIntensity: 0.9 }), { at: [0, 0, 0] }), ic = new T.BufferAttribute(new Float32Array(IP.count * 3), 3); iceG.setAttribute('color', ic); let ilast = -9; const x0i = X(-2) + 0.76; const iceSet = s => { for (let i = 0; i < IP.count; i++) { const gx = (i % 191) / 190 * 1.52 + X(-2), gy = LANE.ice + (0.5 - Math.floor(i / 191) / 34) * LW * 1.02, m = gx - s * LU, c = crv(m, gy), z = iceZ(gx, gy) - 0.020 * c + 0.006 * (A.fbm(m * 22, gy * 22, 3, 8) - 0.5), ed = Math.abs(gy - LANE.ice) / (LW * 0.51), dirt = A.smooth(0.72, 1.0, ed + 0.12 * A.noise(m * 30, gy * 30, 3)) * 0.65 + A.smooth(X(55), X(61), gx) * 0.35; IP.setXYZ(i, gx, gy, z); const b = A.mix3(A.mix3([0.86, 0.92, 0.97], [0.36, 0.66, 0.84], c), [0.36, 0.33, 0.30], dirt); ic.setXYZ(i, Math.pow(b[0], 1.9), Math.pow(b[1], 1.9), Math.pow(b[2], 1.9)); } IP.needsUpdate = ic.needsUpdate = true; iceG.computeVertexNormals(); }; void x0i;
      // the loads: the small ones as many grains, drawn far larger than life; the big stone at its true size
      const N = 54, R = { mud: 0.0030, sand: 0.0040, gravel: 0.0068, cobbles: 0.0125 }, sw = {}, big = {}; ['river', 'wind', 'ice'].forEach(l => { sw[l] = {}; LOADS.slice(0, 4).forEach(k => { sw[l][k] = K.swarm(k === 'cobbles' ? 16 : N, k === 'cobbles' ? new T.IcosahedronGeometry(R[k], 1) : R[k], 'matt', { seg: 8, m: { color: GRAIN[k], roughness: 0.8 } }); }); const r = Math.max(0.05, p.bigstone / 2) * LU * BIGX; big[l] = A.rock(K, 'granite', { size: r, seed: 6, round: 14, res: 256, detail: 30, dim: [1, 0.9, 0.85] }); });
      // the start line and the finish, where each heap is caught
      [0, 60].forEach(m => { const q = K.box([0.004, d * 0.94, 0.0012], 'plastic', { at: [X(m), 0.02, 0.026], m: { color: m ? '#E8483A' : '#F4F6F8' }, bevel: 0, cast: false }); q.visible = false; [-1, 1].forEach(e => { K.cyl(0.0035, 0.13, 'plastic', { at: [X(m), 0.02 + e * d * 0.485, -0.005], m: { color: '#F4F6F8' } }); K.box([0.050, 0.002, 0.030], 'plastic', { at: [X(m) + 0.026, 0.02 + e * d * 0.485, 0.108], m: { color: m ? '#E8483A' : '#2FA860' }, bevel: 0 }); }); });
      const mt = {}; [['river', 'RIVER'], ['wind', 'WIND'], ['ice', 'GLACIER']].forEach(([l, n], i) => { mt[l] = K.meter(n, { at: [-0.62 + i * 0.165, -0.62, -0.12], w: 0.150, h: 0.080 }); }); const ck = K.meter('TIME', { at: [0.02, -0.62, -0.12], w: 0.165, h: 0.080 }); K.box([1.0, 0.12, 0.012], 'wood', { at: [-0.32, -0.61, -0.126], bevel: 0.003 });
      let lt = 0, ph = 0;
      return s => { const Q = s.age, t = s.ta, dt = Math.max(0, t - lt); lt = t; ph += dt * Math.min(1.6, s.p.river * 0.35); wm.flow.offset.set(-ph * 1.4, 0); rw.visible = wf.visible = s.p.river > 0; wm.normalScale.set(0.2 + s.p.river * 0.14, 0.2 + s.p.river * 0.14); let n = 0; const fn = Math.round(260 * clamp((s.p.river - 0.8) / 4, 0, 1)); for (let i = 0; i < fn; i++) { const f = (A.hash(i, 1, 21) + ph * (0.7 + 0.5 * A.hash(i, 2, 21)) * 0.6) % 1; foam.at(n++, -w / 2 + f * w, LANE.river + (A.hash(i, 3, 21) - 0.5) * LW * 0.84, -0.006, [1 + s.p.river * 0.5, 1, 0.3]); } foam.done(n);
        n = 0; const wn = Math.round(300 * clamp((s.p.wind - 2) / 28, 0, 1)); for (let i = 0; i < wn; i++) { const f = (A.hash(i, 4, 21) + t * (0.10 + 0.020 * s.p.wind) * (0.7 + 0.6 * A.hash(i, 5, 21))) % 1; dust.at(n++, -w / 2 + f * w, LANE.wind + (A.hash(i, 6, 21) - 0.5) * LW * 0.95, 0.012 + 0.085 * Math.pow(A.hash(i, 7, 21), 1.8), [0.02 + 0.0022 * s.p.wind, 1, 1]); } dust.done(n);
        if (Math.abs(s.slid - ilast) > 0.12 || s.slid < ilast) { ilast = s.slid; iceSet(s.slid); }
        ['river', 'wind', 'ice'].forEach(l => { const LA = Q.lanes[l]; LA.forEach((q, k) => { const yl = LANE[l], arr = q.arrived != null, slot = l === 'ice' ? 0 : (k === 4 ? 0 : 0); void slot; if (k === 4) { const r = Math.max(0.05, q.d / 2) * LU * BIGX, xx = X(arr ? 63.2 : Math.max(2.2, q.x)), g0 = l === 'ice' ? (arr ? -0.004 : Math.max(-0.012, iceZ(xx, yl) - r * 0.35)) : l === 'river' ? -0.036 : 0.003; big[l].position.set(xx, yl + (l === 'ice' ? 0.0 : 0.0), g0 + big[l].low * 0.94); big[l].rotation.set(0, l !== 'ice' && q.how === 'roll' ? q.x * LU / r : 0.3, 0.5); return; }
            const S2 = sw[l][LOADS[k]], cnt = k === 3 ? 16 : N, yk = yl + [0.095, 0.052, -0.052, -0.095][k], hopH = q.how === 'hop' ? (l === 'wind' ? 0.030 : 0.010) : 0, sus = q.how === 'hang'; for (let i = 0; i < cnt; i++) { const h = m => A.hash(i, m, 30 + k), a = h(1) * TAU, rr = Math.sqrt(h(2)) * (k === 3 ? 0.030 : 0.025), pile = (0.025 - rr) * 0.8; let x, y, z; const base = l === 'river' ? -0.036 : l === 'wind' ? 0.004 : 0;
              if (l === 'ice') { const mx = arr ? 60.6 + 3.0 * h(3) : q.x + (rr * Math.cos(a)) / LU; x = X(mx); y = yl + (arr ? (h(4) - 0.5) * LW * 0.75 : yk - yl + rr * Math.sin(a)); z = arr ? -0.004 + 0.022 * h(5) * (1 - Math.abs(y - yl) / (LW * 0.5)) : iceZ(x, y) + R[LOADS[k]] * 0.4; }
              else if (arr) { const sx = [6.8, 5.0, 2.8, 1.4][k] + 0; x = X(60 + (l === 'wind' && k === 1 ? 2.6 : sx) + rr * Math.cos(a) / LU * 0.55); y = yl + rr * Math.sin(a) * 3.4; z = base + pile + R[LOADS[k]] * 0.5; }
              else { const go = q.speed > 0, sp = go ? Math.min(14, 2 + q.x * 0.30) : 0, f = (h(6) + t * 1.7) % 1; x = X(clamp(q.x + (h(7) - 0.5) * sp + (go ? 0 : rr * Math.cos(a) / LU), -1.5, 60)); y = yk + rr * Math.sin(a) * (go ? 1.5 : 1); z = base + (go ? (sus ? (l === 'wind' ? 0.02 + 0.07 * h(8) : 0.004 + 0.022 * h(8)) : hopH * 4 * f * (1 - f) + R[LOADS[k]] * 0.6) : pile + R[LOADS[k]] * 0.5); }
              S2.at(i, x, y, z); } S2.done(cnt); }); });
        mt.river.show(s.p.river.toFixed(1), 'm/s', '#8FD0FF', 'water speed'); mt.wind.show(s.p.wind.toFixed(0), 'm/s', '#FFE0A0', 'wind speed'); mt.ice.show(s.p.ice.toFixed(1), 'm a day', '#DCEBFF', 'ice speed'); const [v, u] = longSay(s.clk).split(' '); ck.show(v, u, '#7CF0B0', 'this clock speeds up'); };
    }, { radius: 1.1, focus: [0, 0, 0], frame: [[-0.86, -0.50, -0.10], [0.90, 0.36, 0.10]], view: { theta: -1.38, phi: 0.58 } });
    G.draw(g, S, sc, {});
    const nar = g.w < K0.NARROW, X = m => LX0 + m * LU, LB = []; ['river', 'wind', 'ice'].forEach(l => { const b = Q.lanes[l][4]; const x = b.arrived != null ? 63.2 : Math.max(2.2, b.x); LB.push({ at: [X(x), LANE[l], l === 'ice' ? 0.14 : 0.05], text: nar ? (b.arrived != null ? 'home' : HOW[b.how]) : 'the big stone ' + (b.arrived != null ? 'got here in ' + longSay(b.arrived) : HOW[b.how]), side: 't', r: 6, colour: l === 'river' ? '#8FD0FF' : l === 'wind' ? '#FFE0A0' : '#DCEBFF' }); if (!nar) { const got = Q.lanes[l].filter((q, i) => i < 4 && q.arrived != null).map(q => q.name); LB.push({ at: [X(58), LANE[l] - 0.05, 0.02], text: got.length ? got.join(', ') + (got.length > 1 ? ' have' : ' has') + ' arrived' : '', side: 'b' }); } });
    if (!nar && S.ta < 1.5) LOADS.slice(0, 4).forEach((k, i) => LB.push({ at: [X(0), LANE.river + [0.095, 0.052, -0.052, -0.095][i], -0.02], text: k + ['', '', ', 1 cm', ', 10 cm'][i], side: 'l', colour: GRAIN[k] }));
    G.labels(g, S, LB); [['river', p.river / 8], ['wind', p.wind / 40], ['ice', p.ice / 3]].forEach(([l, f], i) => G.handle(g, S, [-0.62 + i * 0.165 - 0.065 + 0.13 * f, -0.665, -0.10], 'speed-' + l, { r: nar ? 9 : 11 }));
    const who = ['river', 'wind', 'ice'].filter(l => Q.lanes[l][4].arrived != null), kg = Q.mass, end = S.ta > AGET + 1;
    K0.header(g, S.ta < 1 ? 'Three lanes, 60 m long, and the same five loads: who can move the big stone?' : who.length ? 'The big stone has been carried 60 m by ' + who.map(l => LNAME[l]).join(' and by ') : end ? 'Nobody moved the big stone' : S.clk < 200 ? 'In the first minutes: ' + (Q.lanes.river[1].how === 'stay' ? 'the river moves nothing' : 'the river has sorted its load by size') + (Q.lanes.wind[1].how === 'stay' ? ', and the wind cannot lift even sand' : ', and the wind takes only sand and dust') : p.ice > 0 ? 'After ' + longSay(S.clk) + ' the ice has crept ' + S.slid.toFixed(0) + ' m, with everything still in it' : 'The ice stands still: nothing in it moves',
      longSay(S.clk) + ' · the stone is ' + p.bigstone.toFixed(1) + ' m across and weighs ' + (kg < 1000 ? kg.toFixed(0) + ' kg' : (kg / 1000).toFixed(0) + ' tonnes') + ' · stones drawn 2.4 times too large, small grains far larger');
  }

  /* ============================================================
     2 · WHERE DID THE ROCK GO?
     ============================================================ */
  const HILLU = 0.0125, HX = -0.1325, HD = 0.36, CHE_END = 1e5, GROW = 19, LAYS = { meet: [[30, 0, 54, 62], [74, 0, 54, 62]], apart: [[26, 0, 26, 80], [66, 0, 66, 80]], cross: [[22, 10, 70, 70], [68, 0, 34, 85], [84, 0, 84, 50]], one: [[50, 0, 50, 80]], none: [] };
  const COVERS = { bare: { name: 'bare rock', what: 'bare rock' }, grass: { name: 'grass', what: 'grass and soil' }, forest: { name: 'forest', what: 'forest and deep soil' } }, STONES = { limestone: 'limestone', granite: 'granite', sandstone: 'quartz sandstone' };
  const cutsOf = p => p.cuts ? p.cuts.split(';').filter(Boolean).map(q => { const v = q.split(',').map(Number); return { x0: v[0] / 100, z0: v[1] / 100, x1: v[2] / 100, z1: v[3] / 100 }; }) : [];
  const cutsSay = a => a.map(q => q.map(Math.round).join(',')).join(';');
  function cheSetup(S) { S.run = (S.run || 0) + 1; S.che = M2.che.start({ rock: S.p.hill, cover: S.p.cover, cracks: cutsOf(S.p) }); S.yr = 0; S.cup = null; S.dry = 0; S.hist = [[0, 0, 0]]; S.auto = true; }
  const yearsAt = t => CHE_END * Math.pow(clamp(t / GROW, 0, 1), 2.2);
  function cheStep(S, dt) {
    const p = S.p; if (S.cup) { S.dry = Math.min(1, S.dry + dt / 3.2); } if (S.ta < 1.2) return; const a = yearsAt(S.ta - 1.2 - dt), b = yearsAt(S.ta - 1.2), d = b - a; if (d > 0 && S.yr < CHE_END) { M2.che.step(S.che, { rain: p.rain }, d); S.yr += d; S.rate = d / dt; const h = S.hist[S.hist.length - 1]; if (S.ta - (h[3] || 0) > 0.15) S.hist.push([S.yr, S.che.room, S.che.gone, S.ta]); }
    if (S.yr >= CHE_END - 1 && !S.cup) carryCup(S);
  }
  function carryCup(S) { S.cup = { mg: S.che.spring, at: S.ta, rain: S.p.rain }; S.dry = 0; }
  const cheEnd = p => { const k = JSON.stringify([p.hill, p.cover, p.cuts, p.rain]); if (cheEnd.k === k) return cheEnd.v; const C = M2.che.run({ rock: p.hill, cover: p.cover, cracks: cutsOf(p) }, { rain: p.rain }, CHE_END); cheEnd.k = k; return (cheEnd.v = { room: C.room, mg: C.spring, gone: C.gone, carried: C.carried, low: C.lowered, skin: C.skin }); };
  const wideSay = m => m < 0.01 ? (m * 1000).toFixed(1) + ' mm' : m < 1 ? (m * 100).toFixed(0) + ' cm' : m.toFixed(1) + ' m', yrSay = y => y < 1000 ? y.toFixed(0) + ' years' : fmtN(Math.round(y / 100) * 100) + ' years';
  const BN = { cupX: 0.560, plateX: 0.600 };
  function drawChemical(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, C = S.che;
    const sc = G.scene(S, 'chem' + p.hill + p.cover, K => {
      const T = K.T; K.lab({ w: 1.8, d: 0.95 }); K.box([1.50, HD + 0.02, 0.035], 'wood', { at: [HX, 0.06, 0.0175], bevel: 0.005, m: { color: '#9C7A58' } }); const H = A.caveHill(K, { at: [HX, 0.06, 0.035 + 0.04], u: HILLU, d: HD, rock: p.hill, cover: p.cover });
      // the spring runs off the block into a cup; the cup goes to a hot plate, and what is left goes on the scales
      const m = [HX + H.mouth[0], 0.06 + H.mouth[1], 0.075 + H.mouth[2]], fall = (() => { const w = A.water(K, { tile: 1, chop: 1.0, m: { opacity: 0.85, side: T.DoubleSide } }); w.flow.repeat.set(1, 2); return K.mesh(new T.PlaneGeometry(0.020, 1).translate(0, -0.5, 0), w, { at: [m[0], m[1] - 0.006, m[2] + 0.004], rot: [Math.PI / 2, 0, 0], order: 4, cast: false }); })(), basin = K.beaker(0.040, 0.050, { at: [m[0], m[1] - 0.012, 0], scale: false });
      const plate = K.hotplate({ at: [0.765, -0.10, 0] }), cup = K.group(), glass = K.beaker(0.046, 0.075, { in: cup, scale: false }), crust = K.cyl(0.0415, 0.0024, 'plaster', { in: cup, at: [0, 0, 0.0022], bevel: 0, m: { color: '#F6F1E4', bumpMap: K.tex.stone(), bumpScale: 3 } }), rimC = K.lathe([[0.0442, 0.004], [0.0448, 0.024], [0.0438, 0.024], [0.0432, 0.004]], 'plaster', { in: cup, m: { color: '#F6F1E4', transparent: true, opacity: 0.8 } }), steam = K.puffs(18, { spread: 0.018, rise: 0.12, size: 0.036, alpha: 0.32, life: 2.0 });
      const mt = K.meter('LEFT IN THE CUP', { at: [-0.390, -0.225, 0], w: 0.150, h: 0.080 }), tm = K.meter('TIME', { at: [-0.750, -0.225, 0], w: 0.150, h: 0.080 }), cal = K.meter('WIDEST PLACE', { at: [-0.570, -0.225, 0], w: 0.150, h: 0.080 });
      const win = A.scope(K, { at: [0.765, 0.14, 0], h: 0.385, r: 0.125, n: 384, mm: 1 }); win.print('THE WALL OF A CRACK', 'this circle is 1 mm across'); const P = win.P, grn = p.hill === 'granite', sst = p.hill === 'sandstone'; for (let a = 0; a < 15; a++) for (let b = 0; b < 15; b++) { const h = k => A.hash(a, b, 300 + k), x = ((b + 0.5 * (a % 2) + 0.6 * (h(1) - 0.5)) / 14 - 0.5) * 1.1, y = ((a + 0.6 * (h(2) - 0.5)) / 14 - 0.5) * 1.1, wall = Math.max(0, 0.10 + 0.05 * Math.sin(y * 9) - x); void wall; P.stamp(x, y, (x > -0.02 + 0.05 * Math.sin(y * 9) ? 0 : 5) + 0.02 * h(3), h(4), 1.2 + 0.4 * h(5), 0.8, sst ? 0 : grn ? (h(6) < 0.35 ? 0 : h(6) < 0.82 ? 1 : 3) : 6, h(7)); } win.lost = 0;
      const ions = K.swarm(90, 0.0022, 'gloss', { seg: 8, m: { color: '#FFFFFF', emissive: '#FFF2D0', emissiveIntensity: 0.6 }, cast: false });
      return s => {
        const C = s.che, r = s.p.rain, t = s.ta; H.show(C, t, r); const on = r > 0; fall.visible = on; fall.scale.y = m[2] - 0.012; fall.material.flow.offset.y = t * 1.6; basin.fill(on ? 0.034 : 0, '#9FD3E8', 0.30);
        const cu = s.cup, u = cu ? clamp((t - cu.at) / 1.0, 0, 1) : 0, e = u * u * (3 - 2 * u), px = s.carry ? s.carry.x : lerp(m[0] - 0.115, 0.765, e), pz = s.carry ? s.carry.z : lerp(0, 0.063, e) + 0.12 * Math.sin(Math.PI * u) * (cu ? 1 : 0); cup.position.set(px, lerp(m[1] - 0.050, -0.09, e), Math.max(0, pz)); const wet = cu ? clamp(1 - (s.dry - 0.30) / 0.55, 0, 1) : on ? 1 : 0; glass.fill(0.004 + 0.054 * wet, '#A9D9EC', 0.32); const amt = cu ? clamp(cu.mg / 250, 0, 1.2) * clamp((s.dry - 0.45) / 0.5, 0, 1) : 0; crust.visible = amt > 0.02; crust.scale.set(1, 1, Math.max(0.1, 1.8 * amt)); rimC.visible = amt > 0.15; steam.position.copy(cup.position); steam.position.z += 0.05; steam.emit = cu && s.dry > 0.2 && s.dry < 0.92 ? 1 : 0; steam.visible = steam.emit > 0; steam.step(t); plate.heat(cu ? 320 : 40);
        mt.show(cu && s.dry >= 0.98 ? cu.mg.toFixed(0) : '?', 'mg', '#FFD36B', cu ? 'from each litre of spring water' : 'dry the cup to find out'); tm.show(fmtN(Math.round(s.yr / 100) * 100), 'years', '#8FD0FF', 'of 100,000'); cal.show(C.room < 1 ? (C.room * 100).toFixed(C.room < 0.01 ? 2 : 0) : C.room.toFixed(1), C.room < 1 ? 'cm' : 'm', '#C8E6A8', C.edges.length ? 'of any crack' : 'no crack cut');
        // the wall itself: the rock's edge draws back as its particles go into the water, one by one
        const lime = s.p.hill === 'limestone' && on, ph = lime ? (t * 0.020) % 0.16 : 0; win.sync({ R: 1, Rb: 1, gap: 1, glue: 0, light: 0, zoom: 1, turn: 0 }); if (win.phase !== Math.floor(t * 5)) { win.phase = Math.floor(t * 5); for (let j = 0; j < 384; j++) for (let i = 0; i < 384; i++) { const x = i / 384 - 0.5, y = j / 384 - 0.5, q = j * 384 + i, ed = -0.02 + 0.05 * Math.sin(y * 9) + ph + (lime ? 0.02 * Math.sin(y * 31 + 1) : 0); if (win.D0 == null) { win.D0 = P.D.slice(); } P.D[q] = x > ed ? 0 : 9; } P.dirty = true; win.mat.sync(); }
        let n = 0; if (lime || (on && grn)) for (let i = 0; i < (lime ? 90 : 12); i++) { const f = (A.hash(i, 1, 9) + t * (0.10 + 0.08 * A.hash(i, 2, 9))) % 1, y = (A.hash(i, 3, 9) - 0.5) * 0.21 - f * 0.05, x0 = (-0.02 + 0.05 * Math.sin(y / 0.25 * 9) + ph) * 0.25; const X = x0 - f * 0.090, r2 = Math.hypot(X, y); if (r2 > 0.118) continue; ions.at(n++, 0.765 + X, 0.14 - 0.0175, 0.385 + y, f < 0.1 ? f * 10 : 1 - f * 0.5); } ions.done(n);
      };
    }, { radius: 0.95, focus: [0, 0, 0.2], frame: [[-0.87, -0.20, 0.0], [0.90, 0.0, 0.60]], view: { theta: -1.57, phi: 0.20 } });
    G.draw(g, S, sc, { bg: '#141A24' });
    const nar = g.w < K0.NARROW, LB = [], hx = m => HX + (m - 59) * HILLU, hz = z => 0.075 + (1 - z) * 40 * HILLU, yF = 0.06 - HD / 2 - 0.004, cuts = cutsOf(p);
    if (C.widest && C.room > 0.4) LB.push({ at: [hx(C.widest.x * 100), yF, hz(C.widest.z)], text: (C.room > 1.6 ? 'a cave ' : 'a passage ') + wideSay(C.room) + ' wide', side: 'l', r: 14, colour: '#FFE3B0' });
    if (!nar) { LB.push({ at: [hx(6), yF, hz(0) + 0.01], text: COVERS[p.cover].what, sub: p.hill === 'sandstone' ? 'on quartz sandstone' : 'on ' + p.hill, side: 't' }, { at: [hx(109), yF, 0.10], text: 'the spring', sub: p.rain > 0 ? 'the water runs clear' : 'dry', side: 't', colour: '#BFE2FF' }); if (S.cup && S.dry > 0.95) LB.push({ at: [0.765, -0.09, 0.075], text: S.cup.mg > 30 ? 'a white crust: the missing rock' : S.cup.mg > 0 ? 'hardly anything left' : 'an empty cup', side: 'b', colour: '#FFF3D0' }); if (S.ta < 1.3) LB.push({ at: [hx(109) - 0.115, -0.18, 0.05], text: 'the cup', side: 'b' }); }
    G.labels(g, S, LB); if (S.ta < 1.3 || S.yr >= CHE_END - 1) cuts.forEach((c, i) => { G.handle(g, S, [hx(c.x0 * 100), yF, hz(c.z0)], 'cut-' + i + '-0', { r: nar ? 8 : 10 }); G.handle(g, S, [hx(c.x1 * 100), yF, hz(c.z1)], 'cut-' + i + '-1', { r: nar ? 8 : 10 }); });
    if (!S.cup && p.rain > 0) { const q = S.carry || { x: HX + (109 - 59) * HILLU - 0.115, z: 0.03 }; G.handle(g, S, [q.x, yF - 0.02, q.z + 0.03], 'cup', { r: 12 }); }
    const rk = STONES[p.hill], done = S.cup && S.dry >= 0.98;
    K0.header(g, done ? (S.cup.mg > 30 ? 'The clear water was full of rock: ' + S.cup.mg.toFixed(0) + ' mg came out of every litre' : 'The cup is almost empty: ' + S.cup.mg.toFixed(0) + ' mg in every litre') : S.cup ? 'The spring water boils away: what will be left?' : S.ta < 1.3 ? 'A hill of ' + rk + ' under ' + COVERS[p.cover].name + (cuts.length ? ', with ' + cuts.length + (cuts.length > 1 ? ' cracks' : ' crack') + ' as thin as a hair' : ', with no crack in it') : p.rain <= 0 ? 'No rain: nothing happens to the rock' : p.hill !== 'limestone' ? (p.hill === 'granite' ? 'No cave: the granite’s walls only grow a skin of soft clay and rust, ' + C.skin.toFixed(1) + ' mm thick' : 'No cave: quartz hardly dissolves') : !cuts.length ? 'With no crack to run through, the rain only lowers the top of the hill' : C.room < 0.1 ? 'Water trickles down the cracks: the widest is ' + wideSay(C.room) : 'One path took most of the water, and it is now ' + wideSay(C.room) + ' wide',
      yrSay(S.yr) + ' · ' + p.rain + ' mm of rain a year · ' + (nar ? '' : 'hill and cracks to one scale · ') + fmtN(Math.round(C.gone)) + ' tonnes of rock gone from the hill = ' + fmtN(Math.round(C.carried)) + ' tonnes carried out by the water');
  }

  /* ============================================================
     4 · CARVE A RIVER, CUT A DELTA
     ============================================================ */
  const TW = 1.56, TD = 0.78, ZS = 2.6, TZ = 0.075, COURSES = { bends: '0,50;14,36;28,60;42,40;56,50', straight: '0,50;56,50', side: '0,30;20,28;40,60;56,74' }, FLAG = { A: 0.64, B: 0.77, C: 0.90 }, HRS = 180, DEPT = 25;      // TW ÷ 2.4 m = 0.65 of life size; heights 4 times that
  const lineOf = p => p.course.split(';').map(q => q.split(',').map(v => +v / 100)), damOf = p => p.dam === 'none' ? null : p.dam === 'hills' ? 0.30 : 0.50, mixOf = p => ({ gravel: p.mG, sand: p.mS, mud: p.mM });
  function depSetup(S) { const p = S.p; S.run = (S.run || 0) + 1; S.dep = M2.dep.start({ nx: 96, ny: 48, channel: lineOf(p), tilt: p.tilt, sea: p.sea, mix: mixOf(p), dam: damOf(p) }); S.mins = 0; S.hist = [[0, 0, 0, 0]]; S.wh = null; S.wt = -9; }
  function depStep(S, dt) {
    if (S.ta < 1 || S.mins >= HRS) return; const p = S.p, d = Math.min(HRS / DEPT * dt, HRS - S.mins); let left = d; while (left > 1e-9) { const q = Math.min(left, 0.13); M2.dep.step(S.dep, { flow: p.flow, feed: p.feed, sea: p.sea, tilt: p.tilt, mix: mixOf(p), dam: damOf(p), waves: p.waves }, q); left -= q; } S.mins += d;
    if (S.ta - S.wt > 0.5) { S.wt = S.ta; S.wh = M2.dep.where(S.dep); S.hist.push([S.mins, S.dep.pots[0].total, S.dep.pots[1].total, S.dep.pots[2].total, S.wh.newLand]); }
  }
  const mudShare = q => q.total > 0.5 ? 100 * q.mud / q.total : 0;
  function drawDeposit(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, D = S.dep, KN = p.knife / 100 * 0.9;
    const sc = G.scene(S, 'deposit' + p.dam, K => {
      const T = K.T; K.lab({ w: 2.0, d: 1.25, top: 'wood', room: 0.9 }); const tb = K.group(), box = K.group({ in: tb }); K.box([TW + 0.05, TD + 0.05, 0.022], 'wood', { in: box, at: [0, 0, TZ - 0.012], bevel: 0.004, m: { color: '#A98660' } }); K.box([TW + 0.05, 0.016, 0.300], 'wood', { in: box, at: [0, TD / 2 + 0.010, TZ + 0.120], bevel: 0.004, m: { color: '#B08C64' } }); [-1, 1].forEach(q => K.box([0.016, TD + 0.04, 0.300], 'wood', { in: box, at: [q * (TW / 2 + 0.010), 0, TZ + 0.120], bevel: 0.004, m: { color: '#B08C64' } })); const pane = K.box([TW + 0.02, 0.005, 0.255], 'glass', { in: box, at: [0, -TD / 2 - 0.006, TZ + 0.110], bevel: 0, order: 7, m: { opacity: 0.05 } }); K.box([TW + 0.05, 0.012, 0.014], 'wood', { in: box, at: [0, -TD / 2 - 0.008, TZ + 0.004], bevel: 0.003 });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => K.box([0.05, 0.05, TZ], 'wood', { at: [a * (TW / 2 - 0.08), b * (TD / 2 - 0.06), TZ / 2 - 0.01], m: { color: '#8A6A48' } }));
      const sand = A.sandTable(K, { nx: 96, ny: 48, w: TW, d: TD, zs: ZS, in: tb, at: [0, 0, TZ] }); K.box([TW, 0.0004, 0.0004], 'plastic', { in: tb, at: [0, 0, -1], cast: false });
      // the tap, and the hopper that feeds gravel, sand and mud
      const y0 = (lineOf(p)[0][1] - 0.5) * TD, tap = K.group({ in: tb, at: [-TW / 2, 0, TZ] }); K.tube([[-0.06, 0.02, 0.36], [0.00, 0.02, 0.37], [0.030, 0.02, 0.35], [0.034, 0.02, 0.29]], 0.0085, 'brass', { in: tap }); K.mesh(new T.TorusGeometry(0.020, 0.004, 10, 28), 'gloss', { in: tap, at: [-0.02, 0.02, 0.395], m: { color: '#2F6FED' } }); K.cyl(0.004, 0.03, 'brass', { in: tap, at: [-0.02, 0.02, 0.367] }); const jet = K.cyl(0.0050, 1, 'liquid', { in: tap, at: [0.034, 0.02, 0.29], dir: [0, 0, -1], bevel: 0, m: { color: '#8FCBE8', opacity: 0.6 } });
      const hop = K.group({ in: tb, at: [-TW / 2 + 0.055, -0.035, TZ + 0.25] }); K.lathe([[0.009, 0], [0.010, 0.02], [0.052, 0.085], [0.055, 0.085], [0.0125, 0.018], [0.0115, 0]], 'steel', { in: hop, m: { side: T.DoubleSide, roughness: 0.4 } }); const pile = K.swarm(240, 0.0042, 'matt', { in: hop, seg: 7 }); let pk = ''; const fall = K.swarm(70, 0.0026, 'matt', { in: tb, seg: 6 }); K.rod([-0.05, 0.03, 0.04], [0.0, 0.0, 0.04], 0.004, 'steel', { in: hop });
      const fl = {}; Object.keys(FLAG).forEach(k => { const f = K.group({ in: tb }); K.cyl(0.0022, 0.24, 'chrome', { in: f }); K.box([0.060, 0.0016, 0.040], 'plastic', { in: f, at: [0.031, 0, 0.215], m: { color: { A: '#D8483A', B: '#E8B83C', C: '#4F7FC8' }[k] }, bevel: 0 }); const s = K.screen(0.05, 0.036, { in: f, at: [0.031, -0.0012, 0.215], rot: [Math.PI / 2, 0, 0], px: 128, clear: true, lit: false }); s.paint(k, (x, w, h) => { x.fillStyle = '#fff'; x.font = '800 ' + h * 0.9 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(k, w / 2, h * 0.55); }); fl[k] = f; });
      const dam = p.dam === 'none' ? null : K.box([0.018, TD, 0.19], 'plaster', { in: tb, at: [(damOf(p) - 0.5) * TW, 0, TZ + 0.095], m: { color: '#C9C4B8' }, bevel: 0.003 }); if (dam) { K.box([0.020, 0.085, 0.03], 'matt', { in: tb, at: [(damOf(p) - 0.5) * TW, 0, TZ + 0.182], m: { color: '#8F897C' }, bevel: 0.002 }); }
      const blade = K.box([TW + 0.01, 0.0025, 0.012], 'steel', { in: tb, at: [0, 0, TZ + 0.30], bevel: 0.0005 }), h1 = K.cyl(0.010, 0.09, 'plastic', { in: tb, at: [0, 0, TZ + 0.305], m: { color: '#B4483A' } });
      return s => {
        const D = s.dep, kn = s.p.knife / 100 * 0.9, tl = Math.tan(D.tilt * Math.PI / 180); tb.rotation.y = 0; box.rotation.y = 0; sand.show(D, s.ta, kn); tb.position.z = 0; void tl;
        pane.visible = kn <= 0; const on = s.p.flow > 0; jet.visible = on; const zi = sand.zAt(D, 0.01, lineOf(s.p)[0][1]); tap.position.y = y0; hop.position.y = y0 - 0.045; jet.scale.set(0.6 + s.p.flow * 0.35, 0.6 + s.p.flow * 0.35, Math.max(0.01, 0.29 - zi));
        const mk = [s.p.mG, s.p.mS, s.p.mM].join(); if (mk !== pk) { pk = mk; const t = s.p.mG + s.p.mS + s.p.mM || 1; for (let i = 0; i < 240; i++) { const a = A.hash(i, 1, 3) * TAU, z = 0.030 + 0.052 * A.hash(i, 3, 3), r = Math.sqrt(A.hash(i, 2, 3)) * (0.010 + (z - 0.02) * 0.62), u = A.hash(i, 4, 3) * t; pile.at(i, Math.cos(a) * r, Math.sin(a) * r, z, u < s.p.mG ? 1.25 : 0.75); pile.tint(i, u < s.p.mG ? GRAIN.gravel : u < s.p.mG + s.p.mS ? GRAIN.sand : GRAIN.mud); } pile.done(); }
        let n = 0; if (on && s.p.feed > 0 && s.mins < HRS && s.ta > 1) for (let i = 0; i < Math.min(70, s.p.feed * 0.8); i++) { const f = (A.hash(i, 5, 3) + s.ta * 1.7) % 1, t = s.p.mG + s.p.mS + s.p.mM || 1, u = A.hash(i, 6, 3) * t; fall.at(n, -TW / 2 + 0.055 + (A.hash(i, 7, 3) - 0.5) * 0.012, y0 - 0.080 + (A.hash(i, 8, 3) - 0.5) * 0.012, TZ + lerp(0.25, zi, f)); fall.tint(n++, u < s.p.mG ? GRAIN.gravel : u < s.p.mG + s.p.mS ? GRAIN.sand : GRAIN.mud); } fall.done(n);
        Object.keys(FLAG).forEach((k, i) => { const q = D.pots[i]; fl[k].position.set((q.x - 0.5) * TW, (q.y - 0.5) * TD + 0.03, TZ + sand.zAt(D, q.x, q.y) - 0.01); }); const yk = -TD / 2 + kn * TD; blade.position.y = h1.position.y = yk - 0.002; blade.position.z = TZ + (kn > 0 ? 0.215 : 0.285); h1.position.z = blade.position.z + 0.004;
      };
    }, { radius: 1.1, focus: [0, 0, 0.1], frame: [[-0.80, -0.36, 0.06], [0.80, 0.30, 0.40]], view: { theta: -1.46, phi: 0.52 } });
    G.draw(g, S, sc, { bg: '#141A24' });
    const nar = g.w < K0.NARROW, LB = [], X = u => (u - 0.5) * TW, Y = v => (v - 0.5) * TD, late = S.mins > HRS * 0.25; Object.keys(FLAG).forEach((k, i) => { const q = D.pots[i]; LB.push({ at: [X(q.x) + 0.03, Y(q.y) + 0.03, TZ + 0.30], text: 'pot ' + k + (late ? ': ' + q.total.toFixed(0) + ' g' : ''), sub: nar || !late ? null : q.total > 0.5 ? (S.mins >= HRS ? mudShare(q).toFixed(0) + ' % of it mud' : '') : null, side: 't', colour: { A: '#FFB3A8', B: '#FFE0A0', C: '#BFD6FF' }[k] }); });
    if (!nar && S.ta < 1.4) LB.push({ at: [X(0.28), Y(0.55), TZ + 0.13], text: 'the groove you ploughed', side: 't' }, { at: [X(0.93), Y(0.2), TZ + 0.09], text: 'the sea', side: 'r' }); if (!nar && p.knife > 0) LB.push({ at: [X(0.66), -TD / 2 + KN * TD, TZ + 0.06], text: 'the cut: every layer, as it was laid', side: 'b', r: 30 });
    G.labels(g, S, LB); const yk = -TD / 2 + KN * TD; G.handle(g, S, [0, yk, TZ + (KN > 0 ? 0.26 : 0.34)], 'knife', { r: 14 }); if (S.ta < 1.4 || S.mins >= HRS) { const ln = lineOf(p); G.handle(g, S, [X(0) + 0.03, Y(ln[0][1]), TZ + 0.15], 'plough', { r: 13 }); }
    const h = Math.floor(S.mins / 60), m = Math.floor(S.mins % 60), W = S.wh, lines = S.plough;
    K0.header(g, lines ? 'Plough the river’s course down to the sea, then let go' : S.ta < 1 ? 'A dry groove, a mixed load of gravel, sand and mud, and three pots on the sea floor' : p.flow <= 0 ? 'No flow: nothing travels, and the pots stay empty' : S.mins >= HRS ? (p.knife > 0 ? 'Cut open: sloping layers of gravel and sand, and mud beyond them' : 'The delta has grown for three hours. Now pull the knife through it') : p.dam !== 'none' && S.mins > 40 ? 'The wall holds back the sand: ' + (W ? W.pond.toFixed(0) : 0) + ' g lies in the pond behind it' : S.mins < 12 ? 'The water finds the groove and starts to move the sand' : 'The river meets the sea, slows down, and drops its load: new land is growing',
      h + ' h ' + m + ' min of 3 h · ' + p.flow.toFixed(1) + ' L a minute · ' + (W ? W.newLand.toFixed(0) + ' cm² of new land · ' : '') + 'heights drawn 4 times too tall · fresh-water table: light 1.5 mm grit stands for gravel');
  }
  /* ============================================================
     1 · TWO BOULDERS, ONE WINTER
     ============================================================ */
  const EX = 20, ENDS = { water: 150, root: 5 * 365 }, deg = v => (v < 0 ? '−' : '') + Math.abs(Math.round(v)) + ' °C';
  const skyP = (p, k) => ({ day: p['day' + k], night: p['night' + k] });
  const rockP = (p, k) => ({ rock: p.stone, fill: p['fill' + k], topup: p.topup, agent: p.agent });
  function phySetup(S) { S.run = (S.run || 0) + 1; S.b = { A: M2.phy.start(rockP(S.p, 'A')), B: M2.phy.start(rockP(S.p, 'B')) }; S.fall = { A: 0, B: 0 }; S.gone = { A: 0, B: 0 }; S.days = 0; S.tn = {}; S.hist = [[0, 0, 0]]; S.air = []; }
  /* the first two days pass slowly enough to follow; then faster and faster */
  const pace = (p, d) => p.agent === 'root' ? clamp(8 + d * 1.2, 8, 110) : d < 2 ? 0.45 : clamp(0.45 + (d - 2) * 1.3, 0.45, 12);
  function phyStep(S, dt) {
    const p = S.p, end = ENDS[p.agent]; if (S.ta < 0.8) return; ['A', 'B'].forEach(k => { if (S.b[k].split) { if (S.tn[k] == null) S.tn[k] = S.b[k].turns; S.fall[k] = Math.min(1, S.fall[k] + dt / 1.1); S.gone[k] += dt; } }); if (S.days >= end) return;
    const d = Math.min(pace(p, S.days) * dt, end - S.days); S.rate = d / dt; ['A', 'B'].forEach(k => M2.phy.step(S.b[k], skyP(p, k), d)); S.days += d; const h = S.hist[S.hist.length - 1]; if (S.days - h[0] > (p.agent === 'root' ? 8 : Math.max(0.05, S.days / 160))) S.hist.push([S.days, S.b.A.opened, S.b.B.opened]);
    if (S.days < 6.2) S.air.push([S.days, S.b.A.air, S.b.B.air]);
  }
  const phyEnd = (p, k) => { const key = JSON.stringify([rockP(p, k), skyP(p, k)]); phyEnd.C = phyEnd.C || {}; if (!phyEnd.C[key]) { const B = M2.phy.run(rockP(p, k), skyP(p, k), ENDS[p.agent]); phyEnd.C[key] = { opened: B.opened, split: B.split, day: B.day, turns: B.turns, strongest: B.strongest }; } return phyEnd.C[key]; };
  const BXX = { A: -0.435, B: 0.435 }, BS = 0.295, TX = { A: -0.072, B: 0.072 }, TY = -0.10;
  function drawPhysical(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E;
    const sc = G.scene(S, 'physical' + p.stone, K => {
      const T = K.T, sky = K.sky({ elevation: 34, azimuth: 222, clouds: 0.35, haze: 0.5 }), back = A.backdrop(K, { top: '#BFD9EC', mid: '#A9C7DC', low: '#8FA9B8' }); void back; void sky;
      const hf = (u, v) => { const x = (u - 0.5) * 4.4, y = (v - 0.5) * 3.0 + 0.75; const near = A.smooth(1.0, 0.45, Math.abs(x)) * A.smooth(0.75, 0.20, y); const far = A.smooth(0.35, 1.8, y); return (1 - near) * 0.035 * (A.fbm(x * 3, y * 3, 4, 3) - 0.45) + far * (0.06 + 0.62 * Math.pow(A.ridge(x * 0.75 + 5, y * 0.75 + 2, 6, 17), 1.5)) - 0.03 * A.smooth(0, -0.7, y); };
      const tint = (u, v, z, s, n) => { const x = (u - 0.5) * 4.4, y = (v - 0.5) * 3.0, f = A.fbm(x * 5, y * 5, 4, 20), f2 = A.fbm(x * 22, y * 22, 2, 25), k = 0.84 + 0.32 * n; let c = A.mix3([150, 142, 128], [126, 122, 96], A.smooth(0.40, 0.62, f)); c = A.mix3(c, [104, 116, 70], A.smooth(0.52, 0.66, f2 * 0.6 + f * 0.4) * 0.75); c = A.mix3(c, [168, 162, 152], A.smooth(0.5, 1.0, s)); c = A.mix3(c, [240, 244, 249], A.smooth(0.24, 0.34, z + 0.08 * (f - 0.5)) * A.smooth(2.4, 1.2, s)); return [c[0] * k, c[1] * k, c[2] * k]; };
      const L = A.land(K, { w: 4.4, d: 3.0, nx: 200, ny: 140, base: -0.3, h: hf, tint, px: 1200, grain: 16, at: [0, 0.75, 0], cut: {} }), tr = []; for (let i = 0; i < 500; i++) { const x = (A.hash(i, 1, 5) - 0.5) * 4.0, y = 0.55 + 1.5 * A.hash(i, 2, 5), z = L.z(x, y - 0.75); if (z > 0.30 || A.fbm(x * 3, y * 3, 3, 31) < 0.46) continue; tr.push([x, y, z - 0.004, 0.17 + 0.05 * A.hash(i, 3, 5), 0]); } A.trees(K, tr);
      const bo = {}, th = {}, mt = {}, tn = {}, plant = {}; ['A', 'B'].forEach((k, i) => {
        const q = i ? 1 : -1; bo[k] = A.boulder(K, { s: BS, rock: p.stone, seed: i ? 9 : 4, at: [BXX[k], 0, 0], lean: i ? 1 : -1 }); K.contact(BS * 1.5, { at: [BXX[k], 0.02, 0.002] }); th[k] = A.weatherglass(K, { at: [TX[k], TY, 0], lo: -25, hi: 15, h: 0.40, z0: 0.07 });
        mt[k] = K.meter(k + ' · CRACK OPENED', { at: [BXX[k] - 0.082, -0.260, 0], w: 0.150, h: 0.080 }); tn[k] = K.meter('FREEZE-THAW TURNS', { at: [BXX[k] + 0.086, -0.260, 0], w: 0.150, h: 0.080 });
        for (let j = 0; j < 9; j++) { const r = 0.012 + 0.022 * A.hash(j, 3, 40 + i), s = A.rock(K, p.stone, { size: r, seed: j + 20 + i * 9, res: 96, detail: 10 }); s.position.set(BXX[k] + (A.hash(j, 1, 40 + i) - 0.5) * 0.75, (A.hash(j, 2, 40 + i) - 0.62) * 0.40 + (j % 2 ? 0.26 : -0.06), s.low - r * 0.25); }
        // a small pine that grows out of the crack when a root is chosen
        plant[k] = K.group({ at: [BXX[k], -0.02, 0] }); A.trees(K, [[0, 0, 0, 0.16, 0]], { in: plant[k] }); void q; });
      // a survey rod, 1.5 m tall, so that the size is plain
      const rod = K.screen(0.020, 0.468, { at: [-0.79, -0.05, 0.234], rot: [Math.PI / 2, 0, 0], px: 64, lit: false }), rh = 2 * bo.A.M * 0.75; rod.scale.y = rh / 0.468; rod.position.z = rh / 2; rod.paint('r', (x, w, h) => { for (let i = 0; i < 15; i++) { x.fillStyle = i % 2 ? '#F4F2EA' : '#D2362C'; x.fillRect(0, h - (i + 1) / 15 * h, w, h / 15 + 1); } }); K.box([0.021, 0.006, rh], 'wood', { at: [-0.79, -0.046, rh / 2], bevel: 0.001 });
      return s => { ['A', 'B'].forEach(k => { const b = s.b[k], cold = (s.p['day' + k] + s.p['night' + k]) / 2; bo[k].show({ width: b.width, ice: b.ice, level: b.waterTop, depth: Math.min(b.depth, 1.4), root: b.root * 1000, fall: s.fall[k], ex: EX, snow: s.p['day' + k] <= 0 ? 0.95 : cold < 1.5 ? 0.30 : 0, since: s.gone[k], t: s.ta }); th[k].read(b.air); mt[k].show(b.split ? 'open' : b.opened.toFixed(2), b.split ? '' : 'mm', b.split ? '#FF9A6A' : '#8FD0FF', b.split ? 'split on day ' + b.day.toFixed(0) : 'wider than at first'); tn[k].show(String(s.tn[k] == null ? b.turns : s.tn[k]), '', '#FFD36B', s.p.agent === 'root' ? 'no frost needed' : 'day ' + s.days.toFixed(0)); plant[k].visible = s.p.agent === 'root'; plant[k].position.z = bo[k].top - 0.012; plant[k].scale.setScalar(0.6 + 0.8 * clamp(b.root * 1000 / 9, 0, 1)); plant[k].rotation.y = (k === 'A' ? -1 : 1) * 0.35 * s.fall[k]; S.bz = bo[k]; }); };
    }, { radius: 1.05, focus: [0, 0, 0.2], env: 0.6, frame: [[-0.80, -0.20, 0.0], [0.80, 0.0, 0.50]], view: { theta: -1.50, phi: 0.20 } });
    G.draw(g, S, sc, {}); const nar = g.w < K0.NARROW, B = S.bz, LB = [], day = S.days;
    ['A', 'B'].forEach(k => { const b = S.b[k], q = k === 'A' ? -1 : 1, c = k === 'A' ? '#8FD0FF' : '#FFC56B', zt = T => 0.07 + (clamp(T, -25, 15) + 25) / 40 * 0.40 * 0.92 + 0.02;
      LB.push({ at: [BXX[k], 0, B ? B.top : 0.45], text: 'Boulder ' + k, sub: nar ? null : b.split ? (b.pieces[0] / 1000).toFixed(1) + ' t and ' + (b.pieces[1] / 1000).toFixed(1) + ' t: still ' + p.stone : (b.mass / 1000).toFixed(1) + ' tonnes of ' + p.stone, side: 't', colour: c });
      if (!nar && !b.split && B) { if (p.agent === 'water') LB.push({ at: [BXX[k] + 0.006, B.yF, B.zAt(Math.min(0.30, (b.waterTop || 0) + 0.10))], text: p['fill' + k] <= 0 ? 'dry crack' : b.frozen > 0.95 ? 'ice' : b.frozen > 0.05 ? 'ice above, water below' : 'water', side: 'r', r: 22 }); else LB.push({ at: [BXX[k] + 0.006, B.yF, B.zAt(0.2)], text: 'a pine root', sub: (b.root * 1000).toFixed(1) + ' mm thick', side: 'r', r: 22 }); }
      G.handle(g, S, [TX[k] + q * 0.034, TY - 0.01, zt(p['day' + k])], 'day' + k, { r: nar ? 9 : 11 }); G.handle(g, S, [TX[k] + q * 0.034, TY - 0.01, zt(p['night' + k])], 'night' + k, { r: nar ? 9 : 11 });
      if (!nar) LB.push({ at: [TX[k] + q * 0.034, TY - 0.01, zt(p['day' + k])], text: 'day ' + deg(p['day' + k]), side: k === 'A' ? 'l' : 'r', r: 6, colour: '#FFD9A0' }, { at: [TX[k] + q * 0.034, TY - 0.01, zt(p['night' + k])], text: 'night ' + deg(p['night' + k]), side: k === 'A' ? 'l' : 'r', r: 6, colour: '#BFDDFF' });
      if (p.agent === 'water' && !b.split && B && S.ta < 0.9) G.handle(g, S, [BXX[k], B.yF, B.zAt(b.waterTop == null ? 0.38 : b.waterTop)], 'fill' + k, { r: nar ? 9 : 12 }); });
    if (!nar) LB.push({ at: [-0.79, -0.05, 0.44], text: '1.5 m', side: 't' }); G.labels(g, S, LB);
    const a = S.b.A, b = S.b.B, w = S.p.agent === 'root' ? 'root' : 'ice', nm = k => 'Boulder ' + k;
    K0.header(g, S.ta < 0.9 ? 'Two cracked boulders, one winter: which crack will open more?' : a.split && b.split ? 'Both have split: ' + (w === 'root' ? 'the roots pushed them apart' : 'A on day ' + a.day.toFixed(0) + ', B on day ' + b.day.toFixed(0)) : a.split || b.split ? nm(a.split ? 'A' : 'B') + ' has split in two on day ' + (a.split ? a : b).day.toFixed(0) + (w === 'root' ? ', pushed by a root' : ' after ' + (S.tn[a.split ? 'A' : 'B'] || b.turns) + ' freeze-thaw turns') : S.days >= ENDS[p.agent] ? 'The time is up: neither boulder has split' : w === 'root' ? 'On every warm day the root grows a little thicker and pushes' : day < 2.2 ? (a.frozen > 0.05 || b.frozen > 0.05 ? 'Cold comes in from above: the top of the water freezes first, like a cork' : 'The first day: the water in the crack is still liquid') : Math.abs(a.opened - b.opened) < 0.05 ? 'Day ' + day.toFixed(0) + ': neither crack is winning yet' : 'Day ' + day.toFixed(0) + ': crack ' + (a.opened > b.opened ? 'A' : 'B') + ' has opened ' + Math.max(a.opened, b.opened).toFixed(1) + ' mm, the other ' + Math.min(a.opened, b.opened).toFixed(1) + ' mm',
      'cracks drawn ' + EX + ' times too wide · ' + (p.agent === 'root' ? (S.days / 365).toFixed(1) + ' of 5 years' : 'day ' + S.days.toFixed(S.days < 3 ? 1 : 0) + ' of 150') + ' · ' + (p.agent === 'root' ? 'about ' + ((S.rate || 8) / 30).toFixed(0) + ' months' : (S.rate || 0.45) < 1 ? 'half a day' : (S.rate || 1).toFixed(0) + ' days') + ' pass each second');
  }

  /* ============================================================
     5 · DIG ON BOTH SIDES OF THE FENCE
     ============================================================ */
  const SU = 0.0066, SEXX = 18, RUNS = { old: { cm: 40, years: 300, name: '40 cm of old soil' }, bare: { cm: 0, years: 10000, name: 'bare rock' } }, SOT = 22, SDD = 0.34, SB = 0.10, SOILC = { dark: [0.20, 0.135, 0.085], clay: [0.60, 0.37, 0.21], broken: [0.63, 0.52, 0.38] };
  const soiP = p => ({ slope: p.slope, rock: p.bed, life: p.life, cover: p.plants, rain: p.wet, soil: RUNS[p.begin].cm });
  function soiSetup(S) { S.run = (S.run || 0) + 1; S.soi = M2.soi.start(soiP(S.p)); S.yrs = 0; S.hist = [[0, S.soi.wild.mid, S.soi.yours.mid]]; S.lost25 = null; }
  function soiStep(S, dt) { const p = S.p, end = RUNS[p.begin].years; if (S.ta < 1 || S.yrs >= end) return; const f = t => end * Math.pow(clamp(t / SOT, 0, 1), p.begin === 'old' ? 1.2 : 2), d = f(S.ta - 1) - f(S.ta - 1 - dt); M2.soi.step(S.soi, { cover: p.plants, rain: p.wet, life: p.life }, d); S.yrs += d; const h = S.hist[S.hist.length - 1]; if (S.ta - (h[3] || 0) > 0.15) S.hist.push([S.yrs, S.soi.wild.mid, S.soi.yours.mid, S.ta]); if (S.lost25 == null && p.begin === 'old' && S.hist[0][2] - S.soi.yours.mid >= 2.5) S.lost25 = S.yrs; }
  const remake = (p, cm) => M2.soi.yearsToMake(cm, 40, { rock: p.bed, rain: p.wet, life: p.life }), pitI = p => clamp(Math.round(p.pit / 2.5 - 0.5), 0, 39);
  function drawSoil(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, Q = S.soi, i0 = pitI(p);
    const sc = G.scene(S, 'soil' + p.slope + p.bed, K => {
      const T = K.T; K.lab({ w: 2.0, d: 1.0 }); const H = A.ridge2(K, { u: SU, ex: SEXX, d: SDD, base: SB, rock: p.bed, slope: p.slope, at: [0, 0.10, 0] }), col = {}; ['wild', 'yours'].forEach((k, i) => { col[k] = A.soilColumn(K, { at: [(i ? 1 : -1) * 0.845, -0.07, 0], rock: p.bed, w: 0.155, h: 0.46, cm: 80, wild: !i }); });
      const mw = K.meter('WILD SIDE', { at: [-0.35, -0.265, 0], w: 0.150, h: 0.080 }), my = K.meter('YOUR SIDE', { at: [0.35, -0.265, 0], w: 0.150, h: 0.080 }), tm = K.meter('TIME', { at: [0, -0.265, 0], w: 0.165, h: 0.080 }); const pail = {}; ['wild', 'yours'].forEach((k, i) => { const q = K.group({ at: [(i ? 1 : -1) * 0.705, 0.10, 0] }); K.box([0.050, SDD * 0.94, 0.004], 'steel', { in: q, at: [0, 0, 0.022], bevel: 0.001 }); [[-0.025, 0, 0.003, SDD * 0.94], [0.025, 0, 0.003, SDD * 0.94]].forEach(([x, y, a, b]) => K.box([a, b, 0.034], 'steel', { in: q, at: [x, y, 0.038], bevel: 0.001 })); [-1, 1].forEach(e => K.box([0.05, 0.003, 0.034], 'steel', { in: q, at: [0, e * SDD * 0.47, 0.038], bevel: 0.001 })); pail[k] = K.box([0.044, SDD * 0.92, 1], 'soil', { in: q, at: [0, 0, 0.024], bevel: 0 }); });
      const sp = ['wild', 'yours'].map(() => { const q = K.group(); K.cyl(0.0042, 0.150, 'wood', { in: q, at: [0, 0, 0.040] }); K.rod([-0.016, 0, 0.190], [0.016, 0, 0.190], 0.0040, 'wood', { in: q }); K.extrude([[-0.016, 0.045], [0.016, 0.045], [0.0155, 0.008], [0, -0.008], [-0.0155, 0.008]], 0.0022, 'steel', { in: q, rot: [Math.PI / 2, 0, 0], at: [0, 0.001, 0] }); return q; });
      return s => { const Q = s.soi, i = pitI(s.p); H.show(Q, s.p, s.ta); ['wild', 'yours'].forEach((k, j) => { const c = Q[k].cells[i]; col[k].show(c, s.p); pail[k].scale.z = clamp(Q[k].trough / 60000, 0.0005, 0.03); const [x, z] = H.at(j ? 1 : -1, (i + 0.5) * 2.5, Q); sp[j].position.set(x, 0.10 - SDD / 2 - 0.004, z - 0.006); }); mw.show(Q.wild.cells[i].cm.toFixed(0), 'cm', '#A8E08A', 'of soil at the spade'); my.show(Q.yours.cells[i].cm.toFixed(0), 'cm', '#FFC56B', 'of soil at the spade'); tm.show(fmtN(Math.round(s.yrs)), 'years', '#8FD0FF', 'of ' + fmtN(RUNS[s.p.begin].years)); S.hh = H; };
    }, { radius: 1.1, focus: [0, 0, 0.15], frame: [[-0.93, -0.22, 0.0], [0.93, 0.05, 0.56]], view: { theta: -1.57, phi: 0.24 } });
    G.draw(g, S, sc, { bg: '#141A24' });
    const nar = g.w < K0.NARROW, LB = [], w = Q.wild, y = Q.yours, H = S.hh, cw = w.cells[i0], cy = y.cells[i0], yF = 0.10 - SDD / 2 - 0.006, end = RUNS[p.begin].years;
    [['wild', -1, cw], ['yours', 1, cy]].forEach(([k, q, c]) => { const z0 = 0.46; if (!nar) { let z = z0 - 0.02; const row = (cm, t, col) => { if (cm < 1.2) return; const h = cm / 80 * 0.44; LB.push({ at: [q * 0.845 - q * 0.078, -0.12, z - h / 2], text: t + ' ' + cm.toFixed(0) + ' cm', side: q > 0 ? 'l' : 'r', colour: col }); z -= h; }; row(c.dark, 'dark top soil', '#E0C8A8'); row(c.clay, 'clay-rich', '#FFC49A'); row(c.broken, 'broken rock', '#E8D8B8'); } });
    if (H) { const a = H.at(-1, 38, Q), b = H.at(1, 38, Q), c = H.at(1, 94, Q); LB.push({ at: [a[0], yF + 0.1, a[1] + 0.03], text: 'left wild', side: 't', colour: '#A8E08A' }, { at: [b[0], yF + 0.1, b[1] + 0.02], text: 'yours: ' + (p.plants <= 5 ? 'ploughed bare' : p.plants + ' % covered'), side: 't', colour: '#FFC56B' }); if (!nar) LB.push({ at: [c[0], yF, c[1] + 0.01], text: 'soil lost: ' + fmtN(Math.round(y.trough)) + ' kg', side: 't', colour: '#FFD9A0' }); }
    G.labels(g, S, LB); if (H) { const [x, z] = H.at(1, (i0 + 0.5) * 2.5, Q); G.handle(g, S, [x, yF, z + 0.185], 'spade', { r: 13 }); } const lost = S.hist[0][2] - y.mid;
    K0.header(g, S.ta < 1 ? (p.begin === 'old' ? 'One hill, one fence: 40 cm of soil on each side, and your side is ' + (p.plants <= 5 ? 'ploughed bare' : p.plants + ' % covered') : 'One hill of bare ' + p.bed + ': where will soil come from?') : p.begin === 'old' ? (y.mid < 2 ? 'Your side is down to bare rock; the wild side still has ' + w.mid.toFixed(0) + ' cm of soil' : S.lost25 != null ? 'Your slope lost 2.5 cm in ' + S.lost25.toFixed(0) + ' years. The rock below needs about ' + fmtN(Math.round(remake(p, 2.5) / 10) * 10) + ' years to make that again' : lost > 0.4 ? 'Your slope has lost ' + lost.toFixed(1) + ' cm of soil' : 'So far both sides look alike') : p.wet <= 0 ? 'No rain: the rock hardly changes' : w.mid < 1 ? 'The first grains of soil are made from the rock below' : 'The rock breaks up from below: ' + w.mid.toFixed(0) + ' cm of soil on the wild side after ' + fmtN(Math.round(S.yrs)) + ' years',
      fmtN(Math.round(S.yrs)) + ' of ' + fmtN(end) + ' years · slope ' + p.slope + '° · soil drawn ' + SEXX + ' times too thick · made ' + w.made.toFixed(2) + ' mm a year, lost from your slope ' + Math.max(0, y.lost).toFixed(2) + ' mm a year');
  }
  const SETUPS = [{ value: 'physical', label: 'Two boulders, one winter', teaches: ['E2.1'] }, { value: 'chemical', label: 'Where did the rock go?', teaches: ['E2.2'] }, { value: 'agents', label: 'River, wind, ice: one race', teaches: ['E2.3'] }, { value: 'deposit', label: 'Carve a river, cut a delta', teaches: ['E2.4'] }, { value: 'soil', label: 'Dig on both sides of the fence', teaches: ['E2.5'] }];
  const BASE = { setup: 'physical', dayA: -5, nightA: -20, fillA: 100, dayB: 6, nightB: -4, fillB: 100, stone: 'granite', topup: true, agent: 'water', hill: 'limestone', cover: 'grass', rain: 1000, cuts: cutsSay(LAYS.meet), course: COURSES.bends, flow: 1.5, feed: 60, tilt: 1, sea: 5, mG: 1, mS: 1, mM: 1, dam: 'none', waves: 0, knife: 0, river: 3, wind: 30, ice: 0.5, bigstone: 2, slope: 8, bed: 'granite', plants: 0, wet: 1000, life: true, begin: 'old', pit: 45 };
  const preset = o => Object.assign({}, BASE, o);
  const START = { physical: phySetup, chemical: cheSetup, deposit: depSetup, agents: ageSetup, soil: soiSetup }, STEP = { physical: phyStep, chemical: cheStep, deposit: depStep, agents: ageStep, soil: soiStep }, DRAW = { physical: drawPhysical, chemical: drawChemical, deposit: drawDeposit, agents: drawAgents, soil: drawSoil };
  function setup(S) { if (!S.cam) S.cam = Camera({ theta: -1.57, phi: 0.2, dist: 2, fov: 0.62 }); S.ta = 0; START[S.p.setup](S); }
  function step(S, dt) { S.ta += dt; STEP[S.p.setup](S, dt); }
  L.register({ id: 'g7e-stream-table', grade: 7, unit: '7E', topics: ['E2'], subject: 'earth', name: 'The Stream Table', chapter: 'Earth’s Materials and Moving Plates', exams: ['NGSS MS-ESS2-2', 'CAST'], is3D: true, bloom: false, autoplay: true, params: preset({}), presets: [], controls: [{ group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] }], setup, step, drawStage: (S, g) => DRAW[S.p.setup](S, g), onDrag() {}, plots: [], readouts: () => [], equation: () => '', problems: [], walkthrough: [], quiz: [], notes: '' });
})(window.InsightLab);
