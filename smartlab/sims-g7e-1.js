/* ============================================================
   GRADE 7 · UNIT E · EARTH'S MATERIALS AND MOVING PLATES
   7E-1  The Rock Cycle Machine
   (E1.1 Igneous rock; E1.2 Sedimentary rock; E1.3 Metamorphic rock;
    E1.4 Identifying a sample from evidence; E1.5 The energy that drives
    the cycle)

   One instrument runs through all five set-ups: the window, a thin slice of
   rock between crossed polarisers, where crystals show colour and melt,
   glass and water stay dark.
     igneous      one ladle of melt, two batches, each put where the student
                  likes in a crust cut open to 10 km. Heat flows out of each
                  sheet into its walls; seeds form and grow by the melt's own
                  undercooling; crystals stop where they meet.
     sedimentary  cups of gravel, sand, mud and shells poured into a tube, put
                  under kilometres of rock and fed with ground water. Squeezing
                  empties the gaps; mineral left by the water glues the grains.
     metamorphic  a block of mudstone, sandstone or limestone taken down and
                  pushed from a chosen side. Flakes turn and regrow across the
                  push; a chisel shows how the new rock splits.
     identify     nine stones, three trays, one clue at a time.
     energy       a slice of the Earth 600 km wide and one marked crystal: what
                  wears it down, carries it, buries it, melts it, lifts it.
   Registration and every model load without a page (the tests run them in a
   bare VM); only the drawing uses window.GL3, A3_7E (a3-g7e.js) and KITMS.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
  const kit = () => window.KITMS, lerp = (a, b, t) => a + (b - a) * t;
  const fmtN = (v, d) => v.toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  /* 7E-1 THE ROCK CYCLE MACHINE: the physics alone. Plain ES2020, no drawing, deterministic.
     SI inside, UI units in the parameter objects. "estimate" marks a number with no source found. */
  const M1 = (function () { 'use strict';
    const YR = 3.156e7, MYR = 3.156e13, RG = 8.314;
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const T_TOP = 15, T_KM = 25;                    // surface 15 C, 25 C hotter each km down (ordinary continental gradient)
    const rockT = km => T_TOP + T_KM * km;

    /* ================= 1. IGNEOUS =================
       Half a sheet, heart (cell 0) to rim (cell 23), then wall rock in cells that widen outward. Heat moves by implicit
       conduction and is booked cell by cell, so energy is exact. In every cell crystals seed and grow with rates that
       depend on the REAL undercooling of the melt that is left; they give back latent heat as they form.
       A sheet in the open cools from both faces alike (half a lava lake is the half under its own top crust). */
    const ig = (function () {
      const N = 24, NW = 26, WIN = 11;              // window: halfway from heart to rim
      const KAP = 0.5e-6;                           // m2/s, Turcotte & Schubert, Geodynamics (dike example)
      const RHO = 2700, CP = 1200;                  // kg/m3; J/kg K, Turcotte & Schubert
      const K = KAP * RHO * CP;                     // W/m K
      const SIG = 5.67e-8, EMI = 0.95;              // radiation; emissivity of basalt about 0.95
      const H_AIR = 40, H_SEA = 2500;               // W/m2 K, wind and boiling sea water: estimate
      const MELT = {
        // dark: liquidus 1200, solidus 980 C (Kilauea Iki: solid at about 980); latent 320 kJ/kg (Turcotte & Schubert)
        dark: { T0: 1200, Tl: 1200, Ts: 980, L: 3.2e5, water: 0, g0: 7e-5, i0: 4.5, n: 1.9, m: 0.7, eref: 1.7 },
        // pale: 850 C is where a melt with 4 % water begins to set; without its water it begins about 175 C higher
        // (Westrich, Stockman & Eichelberger 1988, Inyo). Latent 270 kJ/kg: estimate.
        pale: { T0: 850, Tl: 850, Ts: 680, L: 2.7e5, water: 4, g0: 1.5e-5, i0: 2.2e-2, n: 1.9, m: 0.93, eref: 4.8 }
      };
      // Stiffness, log10 of Pa s. Pale: Hess & Dingwell 1996, T in kelvin, w = water in % by weight.
      const visPale = (TK, w) => { const l = Math.log(w); return -3.545 + 0.833 * l + (9601 - 2368 * l) / Math.max(1, TK - 195.7 - 32.25 * l); };
      // Dark: VFT curve through about 50 Pa s at 1200 C and 1e12 Pa s at 670 C (glass point of basalt): fitted, estimate
      const visDark = TK => -4.0 + 5000 / Math.max(1, TK - 595);
      // Water a pale melt can hold: 0.41 % x sqrt(pressure in MPa) (Henry law for rhyolite), never more than the 4 % it has
      const waterAt = d => clamp(0.411 * Math.sqrt(26.5 * d), 0.1, 4);
      const isOpen = (h, th) => !(h.depth > 0) || h.depth * 1000 < th / 2;   // a batch thicker than its cover breaks the surface

      function start(p) {
        const M = MELT[p.melt] || MELT.pale, B = {
          melt: p.melt === 'dark' ? 'dark' : 'pale', thick: clamp(p.thick, 0.05, 2000), t: 0, tMove: 0, moves: 0,
          T: new Float64Array(N), Xc: new Float64Array(N), Rc: new Float64Array(N), n0: new Float64Array(N),
          n1: new Float64Array(N), n2: new Float64Array(N), Tw: new Float64Array(NW), dw: new Float64Array(NW),
          uc: new Float64Array(N), sl: new Float64Array(N).fill(1), out: 0, given: 0, moved: 0,
          births: [], nv: 0, aBig: 0, nvBig: 0, b0: 0, b1: 0, b2: 0, setAt: -1, winAt: -1, firstAt: -1, home: null
        };
        B.T.fill(M.T0); B.dx = B.thick / 2 / N;
        moveTo(B, { depth: p.depth, medium: p.medium || 'air' }, true); derive(B); return B;
      }
      // New surroundings. The batch keeps its heat and crystals. h.thick (optional) = it spreads out as a thinner sheet.
      function moveTo(B, h, first) {
        const M = MELT[B.melt];
        if (h.thick && h.thick !== B.thick) { B.thick = clamp(h.thick, 0.05, 2000); B.dx = B.thick / 2 / N; }
        B.home = { depth: h.depth, medium: h.medium || 'air', thick: B.thick };
        B.open = isOpen(h, B.thick); B.sea = B.open && h.medium === 'water';
        B.wall = B.open ? T_TOP : rockT(h.depth);
        B.water = M.water ? (B.open ? 0.1 : waterAt(h.depth)) : 0;
        B.Tl = M.Tl + (M.water ? 175 * (1 - B.water / 4) : 0); B.Ts = B.Tl - (M.Tl - M.Ts);
        B.Tw.fill(B.wall); let d = B.dx; for (let i = 0; i < NW; i++) { B.dw[i] = d; d *= 1.25; }
        B.dt = 1e-3 * B.dx * B.dx / KAP; B.sl.fill(0.01); B.wallHeat = 0;
        if (!first) { B.moves++; B.tMove = B.t; B.nvBig = B.nv; B.aBig = B.Xc[WIN]; B.b0 = B.n0[WIN]; B.b1 = B.n1[WIN]; B.b2 = B.n2[WIN]; }
      }
      // Seed and growth rates in a melt undercooled by u at T (C): both bell shaped, since cold melt is stiff
      const rt = { G: 0, I: 0 };
      function rates(B, u, T) {
        if (u <= 0) { rt.G = rt.I = 0; return rt; }
        const M = MELT[B.melt], TK = T + 273.15, e = B.melt === 'pale' ? visPale(TK, B.water) : visDark(TK);
        const mob = Math.pow(10, -M.m * (e - M.eref));
        rt.G = M.g0 * (1 - Math.exp(-0.005 * u)) * 5 * mob;                 // mm/s
        rt.I = M.i0 * Math.pow(u / 50, M.n) * mob;             // seeds per mm2 of window per s
        return rt;
      }
      const PI = Math.PI;
      // One cell loses heat evenly from T* (temperature it would have with no new crystals) over dt.
      function cell(B, i, dH, dt) {
        const M = MELT[B.melt], LC = M.L / CP, w = B.Tl - B.Ts;
        if (B.Xc[i] >= 1) { B.T[i] += dH; return; }
        let left = dH, s = 0; const tCold = B.melt === 'pale' ? 380 : 600;
        if (dH >= 0 || B.T[i] < tCold) { B.T[i] += dH; return; }         // warming: crystals keep (they do not melt back here)
        if (B.T[i] > B.Tl) { const j = Math.max(dH, B.Tl - B.T[i]); B.T[i] += j; left -= j; }
        while (left < -1e-12 && s++ < 3000) {                            // small slices while the first seeds decide the pattern
          const x = B.Xc[i], dh = Math.max(left, -B.sl[i], x > 0.1 ? -2.5 : -1), h = dt * dh / dH;
          const Tn = B.T[i] + dh, X0 = B.Xc[i], u0 = B.Tl - X0 * w - Tn;   // undercooling if nothing grew in this slice
          if (u0 <= 0 || Tn < tCold) { B.T[i] = Tn; left -= dh; continue; }
          const R0 = B.Rc[i], a0 = B.n0[i], a1 = B.n1[i], a2 = B.n2[i];
          const xe0 = PI * (a0 * R0 * R0 - 2 * a1 * R0 + a2);
          // implicit: find the undercooling u at the end of the slice that agrees with the crystals grown during it
          let lo = 0, hi = u0, u = B.uc[i] > 0 ? Math.min(u0, B.uc[i]) : u0, X = X0, R = R0, b0 = a0, b1 = a1, b2 = a2, xe = xe0;
          for (let k = 0; k < 40; k++) {
            const r = rates(B, u, Tn); R = R0 + r.G * h; const b = r.I * h, Rm = R0 + r.G * h * 0.5, v = r.G * h;
            b0 = a0 + b; b1 = a1 + b * Rm; b2 = a2 + b * (Rm * Rm + v * v / 12);
            xe = PI * (b0 * R * R - 2 * b1 * R + b2); X = 1 - Math.exp(-xe);
            const f = u0 - (w + LC) * (X - X0) - u;            // falls as u rises
            if (Math.abs(f) < 1e-3 * u || (u === u0 && f > -1e-3 * u)) break;
            if (f > 0) lo = u; else hi = u;
            if (hi - lo < 0.002 * hi) break;
            u = lo === 0 ? (k < 3 ? hi / 2 : hi / 6) : hi / lo > 4 ? Math.sqrt(lo * hi) : hi === u0 && k < 3 ? Math.min(u0, lo * 2) : (lo + hi) / 2;
            if (u === lo) break;
          }
          if (b0 > 1.25 * a0 && xe > 1e-6 && B.sl[i] > 1e-7) { B.sl[i] = Math.min(B.sl[i], -dh) / 4; continue; }   // too coarse: again, finer
          B.uc[i] = u; B.sl[i] = Math.min(2.5, Math.max(B.sl[i], 1e-7) * 1.7); left -= dh;
          if (xe > 7) X = 1;
          const dX = X - X0; B.T[i] = Tn + LC * dX; B.given += dX * M.L * RHO * B.dx;
          if (i === WIN) {                                       // the window's own record
            const free = 1 - (X0 + X) / 2, db = b0 - a0; B.nv += db * free;
            if (B.moves) { const g = r => PI * (B.b0 * r * r - 2 * B.b1 * r + B.b2); B.aBig += (g(R) - g(R0)) * free; }
            if (B.firstAt < 0 && X > 0.01) B.firstAt = B.t;
            if (db > 0) note(B, R, b0);
          }
          B.Rc[i] = R; B.n0[i] = b0; B.n1[i] = b1; B.n2[i] = b2; B.Xc[i] = X;
          if (X >= 1) { B.T[i] += left; left = 0; }
        }
      }
      // births: [growth radius R_i in mm, seeds per mm2 so far]. A crystal born at R_i has radius R - R_i now.
      // Seeds that fall inside a grown crystal are counted here too (the Johnson-Mehl rule: draw them, they stay hidden).
      function note(B, R, n) {
        const b = B.births, l = b.length;
        if (l > 1 && n < b[l - 2][1] * 1.02 + 1e-12 && R - b[l - 2][0] < 0.02 * (R + 1e-6)) { b[l - 1][0] = R; b[l - 1][1] = n; return; }
        b.push([R, n]);
        if (b.length > 400) for (let i = b.length - 3; i > 0; i -= 2) b.splice(i, 1);
      }
      const NT = N + NW, a = new Float64Array(NT), c = new Float64Array(NT), d = new Float64Array(NT), q = new Float64Array(NT + 1);
      function conduct(B, dt) {                                  // one implicit step; returns the largest change in the sheet
        const M = MELT[B.melt], w = B.Tl - B.Ts, dx = B.dx, open = B.open, nt = open ? N : NT;
        const Tof = i => i < N ? B.T[i] : B.Tw[i - N], wid = i => i < N ? dx : B.dw[i - N];
        let hs = 0; if (open) { const s = B.T[N - 1], Ts = B.Tface === undefined ? s : B.Tface, A = Ts + 273.15, E = T_TOP + 273.15;
          const h0 = (B.sea ? H_SEA : H_AIR) + EMI * SIG * (A * A + E * E) * (A + E); hs = 1 / (1 / h0 + dx / 2 / K); B._h0 = h0; }
        const gLast = open ? hs : K / (B.dw[NW - 1] / 2);
        let gl = 0;
        for (let i = 0; i < nt; i++) {
          const gr = i === nt - 1 ? gLast : K * 2 / (wid(i) + wid(i + 1)), T = Tof(i);
          let ce = CP; if (i < N && B.Xc[i] < 1 && T < B.Tl && T > B.Ts - 60 && B.Xc[i] > 0.002) ce += M.L / w;   // melt at work gives heat
          const m = RHO * ce * wid(i) / dt; let bb = m + gl + gr, dd = m * T; if (i === nt - 1) dd += gr * B.wall;
          if (i) { const f = bb - gl * c[i - 1]; c[i] = gr / f; d[i] = (dd + gl * d[i - 1]) / f; } else { c[0] = gr / bb; d[0] = dd / bb; }
          a[i] = gr; gl = gr;
        }
        for (let i = nt - 2; i >= 0; i--) d[i] += c[i] * d[i + 1];
        q[0] = 0; for (let i = 0; i < nt; i++) q[i + 1] = a[i] * (d[i] - (i === nt - 1 ? B.wall : d[i + 1]));
        if (open) B.Tface = B.wall + q[nt] / B._h0;
        B.out += q[N] * dt; let big = 0;
        for (let i = N; i < nt; i++) B.Tw[i - N] += (q[i] - q[i + 1]) * dt / (RHO * CP * wid(i));
        for (let i = 0; i < N; i++) { const h = (q[i] - q[i + 1]) * dt / (RHO * CP * dx); if (Math.abs(h) > big && i < N - 2) big = Math.abs(h); cell(B, i, h, dt); }
        if (!open) B.Tface = (B.T[N - 1] + B.Tw[0]) / 2;
        return big;
      }
      const glassT = B => { if (B.melt === 'dark') return 670; return -273.15 + 195.7 + 32.25 * Math.log(B.water) + (9601 - 2368 * Math.log(B.water)) / (12 + 3.545 - 0.833 * Math.log(B.water)); };
      const solid = (B, i) => B.Xc[i] >= 0.97 || B.T[i] < glassT(B);
      function derive(B) {
        const M = MELT[B.melt], X = B.Xc[WIN];
        B.Theart = B.T[0]; B.Trim = B.Tface === undefined ? B.T[N - 1] : B.Tface; B.Twin = B.T[WIN]; B.X = X; B.R = B.Rc[WIN];
        B.winSet = solid(B, WIN); B.set = true; let gl = 0; for (let i = 0; i < N; i++) { const s = solid(B, i); if (!s) B.set = false; if (s) gl += 1 - B.Xc[i]; }
        B.glassShare = gl / N;                                   // share of the whole sheet that set as glass
        B.glassRim = 0; for (let i = N - 1; i >= 0 && solid(B, i) && B.Xc[i] < 0.5; i--) B.glassRim += B.dx * 1000;   // mm
        B.glass = B.winSet && X < 0.5;
        if (B.winSet && B.winAt < 0) B.winAt = B.t; if (B.set && B.setAt < 0) B.setAt = B.t;
        const eq = (A, n) => n > 1e-12 && A > 1e-4 ? 2 * Math.sqrt(A / (PI * n)) : 0;
        B.size = eq(X, B.nv);
        B.big = B.moves ? eq(B.aBig, B.nvBig) : B.size; B.fine = B.moves ? eq(Math.max(0, X - B.aBig), B.nv - B.nvBig) : 0;
        B.bigShare = B.moves ? B.aBig : X;                        // area share of the crystals that were there before the last move
        B.mixed = B.moves > 0 && B.bigShare > 0.03 && B.bigShare < 0.9 && B.big > 4 * B.fine;   // big crystals in a fine or glassy paste
        B.under = Math.max(0, B.Tl - X * (B.Tl - B.Ts) - B.Twin);
        B.homeAt = B.t - B.tMove; return B;
      }
      const same = (B, h) => h.depth === B.home.depth && (h.medium || 'air') === B.home.medium && (!h.thick || h.thick === B.home.thick);
      function step(B, home, dt) {
        if (home && !same(B, home)) moveTo(B, home);
        let left = dt, g = 0;
        while (left > 0 && g++ < 4000) {
          const cap = B.set ? Infinity : 0.02 * (B.t - B.tMove) + 2e-3 * B.dx * B.dx / KAP;
          const h = Math.min(left, B.dt, Math.max(cap, 1e-6)), big = conduct(B, h); left -= h; B.t += h;
          B.dt = h * clamp(8 / (big + 0.01), 0.3, 1.5); if (h < left && h >= B.dt) B.dt = h * 0.9;
          if (B.setAt < 0) derive(B);
          if (B.set && B.Theart - B.wall < 1) { B.t += left; break; }
        }
        return derive(B);
      }
      const memo = new Map();
      function run(p) {                                          // to the end: all solid (cached; treat as read only)
        const k = [p.melt, p.thick, p.depth, p.medium || 'air'].join(); if (memo.has(k)) return memo.get(k);
        const B = start(p); let h = 1e-3 * B.thick * B.thick / KAP;
        for (let i = 0; i < 400 && !B.set; i++) { step(B, null, h); h *= 1.12; }
        if (memo.size > 60) memo.clear(); memo.set(k, B); return B;
      }
      const setTime = p => run(p).setAt;                         // seconds until the heart is solid
      const table = (o = {}) => [1, 10, 100, 1000].map(th => { const B = run({ melt: o.melt || 'dark', depth: o.depth === undefined ? 6 : o.depth, thick: th, medium: 'air' }); return { thick: th, size: B.size, glass: B.glass, years: B.setAt / YR }; });
      // The shared clock: elapsed = END x (watched/25)^8. It reaches 1 minute at about 1.2 s, 1 day at 2.9 s, 1 year at 6.1 s, 1,000 years at 14.4 s.
      const END = 2.6e12, POW = 8;
      function clock(tau) { const s = Math.max(0, tau) / 25, t = END * Math.pow(s, POW); return { t, rate: END * POW * Math.pow(s, POW - 1) / 25 }; }
      const unclock = t => 25 * Math.pow(Math.max(0, t) / END, 1 / POW);   // watched seconds at which an elapsed time is reached
      const heat = B => { let e = 0; for (let i = 0; i < N; i++) e += RHO * B.dx * (CP * B.T[i] - MELT[B.melt].L * B.Xc[i]); return e; };   // J/m2, half sheet
      return { N, WIN, MELT, start, step, run, setTime, table, clock, unclock, rates, heat, rockT, isOpen, viscosity: (melt, T, w) => melt === 'dark' ? visDark(T + 273.15) : visPale(T + 273.15, w || 4) };
    })();

    /* ================= 2. SEDIMENTARY =================
       One square centimetre of core, so 1 cm of thickness = 1 cm3. Each cup is grains + glue + water, bottom to top. */
    const sed = (function () {
      // p0, c: gaps at the surface and how fast they close with depth in km: gaps = p0 x e^(-c z).
      //   mud 0.63, 0.51 and sand 0.49, 0.27: Sclater & Christie 1980 (shale, sandstone). gravel, shells: estimate.
      // D grain size mm. tau: Myr to settle to its new gaps. flow: how much ground water gets through (sand = 1): estimate.
      // self: share of the grain faces free to take new quartz.
      const CUP = {
        gravel: { p0: 0.40, c: 0.20, D: 10, tau: 0.03, flow: 1.3, self: 1 },
        sand: { p0: 0.49, c: 0.27, D: 0.25, tau: 0.05, flow: 1, self: 1 },
        mud: { p0: 0.63, c: 0.51, D: 0.004, tau: 0.6, flow: 0.01, self: 0 },
        shells: { p0: 0.55, c: 0.35, D: 3, tau: 0.1, flow: 1.2, self: 0 }
      };
      const GRAIN = 2.65, GLUE = { lime: 2.71, silica: 2.65, iron: 4.2, plain: 2.65 };   // g/cm3 (iron glue: goethite about 4.2)
      const DEEP = 10;                                           // cm of settled cup
      const target = (kind, z) => CUP[kind].p0 * Math.exp(-CUP[kind].c * z);   // Athy's law
      // New quartz on sand: 1.98e-22 x 10^(0.022 T) mol per cm2 per s (Walderhaug 1996); 22.7 cm3 per mol
      const quartz = T => 1.98e-22 * Math.pow(10, 0.022 * T) * 22.7 * MYR;     // cm of quartz per Myr
      function start(cups) {
        const L = cups.map(k => { const c = CUP[k], g = DEEP * (1 - c.p0); return { kind: k, g, g0: g, glue: 0, glueOwn: 0, w: DEEP * c.p0, w0: DEEP * c.p0, glueGrams: 0 }; });
        const C = { t: 0, layers: L, out: 0, depth: 0, water: 'plain', T: T_TOP, broughtIn: 0 };
        L.forEach(tell); C.total = DEEP * L.length; return C;
      }
      function step(C, h, dtMyr) {
        const z = clamp(h.depth, 0, 6), T = C.T = rockT(z), wat = h.water || 'plain'; C.depth = z; C.water = wat;
        let left = Math.max(0, dtMyr);
        while (left > 1e-12) {
          const dt = Math.min(left, 0.02); left -= dt; C.t += dt;
          for (const l of C.layers) {
            const c = CUP[l.kind], th = l.g + l.glue + l.w;
            // 1 squeezing: gaps close towards Athy's value and never open again; a glued frame holds them open
            const gapAll = (l.w + l.glue) / th, want = target(l.kind, z), lock = 1 - smooth(0.02, 0.10, l.glue / l.w0);
            if (gapAll > want && lock > 0) {
              const p = want + (gapAll - want) * Math.exp(-dt * lock / c.tau), v = l.g * p / (1 - p);   // gaps + glue left
              const o = Math.min(l.w, l.w + l.glue - v); if (o > 0) { l.w -= o; C.out += o; }
            }
            // 2 glue. Its rate follows the gaps still open, because new mineral needs a free face and moving water
            const open = l.w / l.w0, face = 6 / (c.D / 10) * l.g / th;         // cm2 of grain face per cm3
            // own glue: grain corners dissolve and set in the gaps. Nothing is added; the grains lose what the gaps gain
            let own = c.self * quartz(T) * face * l.w / (l.w + l.glue + 1e-9) * th * dt;
            if (l.kind === 'shells') own = 0.002 * z * l.w / (l.w + l.glue + 1e-9) * th * dt;         // shells dissolve and set again more easily: estimate
            own = Math.min(own, l.w); l.g -= own; l.glue += own; l.glueOwn += own; l.w -= own; C.out += own;
            // glue brought by the water. Time to fill: estimate, set so that glued sandstone takes some millions of years
            let r = 0;
            if (wat === 'lime') r = 0.22 * (0.5 + 0.5 * Math.min(1, T / 60)) * (l.kind === 'shells' ? 1.4 : 1);
            else if (wat === 'silica') r = 0.02 + 0.10 * smooth(20, 90, T);
            else if (wat === 'iron') r = 0.12 * Math.max(0, 1 - l.glue / (0.22 * l.w0));   // iron coats the grains, then the gaps stay open
            const inn = Math.min(l.w, r * c.flow * open * l.w * dt * (l.kind === 'gravel' ? 0.7 : 1));
            l.glue += inn; l.w -= inn; C.out += inn;
            if (inn > 0) { C.broughtIn += inn * GLUE[wat]; l.glueGrams += inn * GLUE[wat]; }
          }
        }
        C.layers.forEach(tell); C.total = C.layers.reduce((s, l) => s + l.thick, 0); return C;
      }
      // Strength when wet, MPa. Mud: 2.922 x gaps^-0.96 (Horsrud 2001, shales), brought to zero at 55 % gaps because loose mud
      // has none (estimate). Grains: grows with glue^2.2, about 0.5 MPa at 2 % of the rock (tests on sands glued by lime need
      // over 3 % by weight for 0.5 MPa) and about 80 MPa at 20 % (hard sandstone): the power is an estimate.
      function strength(l) {
        const th = l.g + l.glue + l.w, gap = l.w / th, sh = l.glue / th;
        const pack = l.kind === 'mud' ? 2.922 * Math.pow(Math.max(gap, 0.03), -0.96) * Math.pow(clamp((0.55 - gap) / 0.35, 0, 1), 2) : 0;
        const g = 2700 * Math.pow(sh, 2.2); return { pack, glue: g / (1 + g / 200) };   // no rock here passes about 200 MPa
      }
      const NEED = 0.5;                                          // MPa a wet layer needs to stand after one rinse: estimate
      function stands(l) { const s = strength(l); return { stands: s.pack + s.glue >= NEED, why: s.pack >= NEED ? 'packed' : s.pack + s.glue >= NEED ? 'glue' : 'neither' }; }
      function tell(l) {
        const s = strength(l), a = stands(l); l.thick = l.g + l.glue + l.w; l.gaps = 100 * l.w / l.thick;
        l.cement = 100 * l.glue / l.w0;                          // % of the first gaps now filled with glue
        l.cementNow = 100 * l.glue / (l.glue + l.w);             // % of the gaps of today that hold glue
        l.strength = s.pack + s.glue; l.stands = a.stands; l.why = a.why; l.lost = DEEP - l.thick; l.D = CUP[l.kind].D; return l;
      }
      function run(cups, h, tMyr) { const C = start(cups); return step(C, h, tMyr); }
      const table = (kinds = ['mud', 'sand']) => [0, 1, 2, 3, 4, 5, 6].map(z => ({ z, gaps: kinds.map(k => 100 * target(k, z)) }));
      return { CUP, DEEP, GRAIN, start, step, run, stands, strength, target, quartz, table };
    })();

    /* ================= 3. METAMORPHIC =================
       A 10 cm block with flat beds (angle 0). The push direction is `angle` degrees up from the beds: 0 = from left and right,
       along the beds; 90 = straight down on them. Flat strain: what the block loses along the push it gains across it. */
    const met = (function () {
      const ROCK = {
        // soft: how easily it creeps against quartz sandstone (limestone and mudstone are weaker: estimate). melt: C where melting begins.
        // mudstone: wet melting and mica breakdown at 660 to 700 C. sandstone: quartz with water, about 1080 C (Kennedy et al. 1962).
        // limestone: above 1200 C (estimate). d0: first grain, mm.
        mudstone: { soft: 4, melt: 700, full: 1000, d0: 0.004, flat: true },
        limestone: { soft: 4, melt: 1250, full: 1400, d0: 0.03, flat: false },
        sandstone: { soft: 1, melt: 1080, full: 1500, d0: 0.25, flat: false }
      };
      const PUSH = { none: [0, 0], gentle: [25, 0.03], strong: [70, 0.0718] };    // [uneven stress in MPa, fastest shortening per Myr the jaws allow]: estimate
      const RHO = 2800, G = 9.81, NF = 80, D2 = Math.PI / 180;
      const gpa = z => RHO * G * z * 1000 / 1e9;                 // 40 km = 1.1 GPa
      // Creep of wet quartz rock: rate per s = 10^-11.2 x stress^4 x water pressure x exp(-135000/RT), MPa (Hirth, Teyssier & Dunlap 2001)
      const creep = (S, T, z) => Math.pow(10, -11.2) * S ** 4 * Math.max(10, 9.81 * z) * Math.exp(-135000 / (RG * (T + 273.15))) * MYR;
      // Grain growth: d^3 grows as K e^(-Q/RT) t. Q = 210 kJ/mol fitted to hand specimens: slate too fine to see (0.02 mm at 315 C),
      // schist near 1 mm (500 C), gneiss a few mm (650 C), all after 10 million years: estimate
      const GROW = { mudstone: [3.4, 210e3], limestone: [9, 190e3], sandstone: [0.6, 190e3] };   // mm3 per 10 Myr at 550 C; J/mol
      const grow = (rock, T) => { const g = GROW[rock]; return g[0] / 10 * Math.exp(-g[1] / RG * (1 / (T + 273.15) - 1 / 823.15)); };
      function start(p) {
        const Q = { rock: ROCK[p.rock] ? p.rock : 'mudstone', t: 0, F: [1, 0, 0, 1], flakes: new Float64Array(NF), fresh: new Uint8Array(NF), regrown: 0, strain: 0, work: 0,
          peak: T_TOP, d3: 0, bands: 0, T: T_TOP, P: 0, depth: 0, angle: 0, squeeze: 'none', extra: 0 };
        // Mud flakes settle at every angle, a little flatter than chance: angles from the beds, -90 to 90
        for (let i = 0; i < NF; i++) { const u = (i + 0.5) / NF * 180 - 90; Q.flakes[i] = u - 10 * Math.sin(2 * u * D2); }
        Q.d3 = ROCK[Q.rock].d0 ** 3; return tell(Q);
      }
      // the same well mixed order every time: flake i regrows when the share of new flakes passes rank(i)
      const rank = i => ((i * 0.6180339887498949) % 1);
      function step(Q, h, dtMyr) {
        const z = clamp(h.depth || 0, 0, 40), T = rockT(z) + clamp(h.extra || 0, 0, 500), R = ROCK[Q.rock], [S, vmax] = PUSH[h.squeeze || 'none'], ang = clamp(h.angle || 0, 0, 90);
        Q.depth = z; Q.T = T; Q.P = gpa(z); Q.angle = ang; Q.squeeze = h.squeeze || 'none'; Q.extra = h.extra || 0;
        let left = Math.max(0, dtMyr);
        while (left > 1e-12) {
          const dt = Math.min(left, 0.05); left -= dt; Q.t += dt;
          let e = 0; if (S > 0) { const c = R.soft * creep(S, T, z); e = 1 / (1 / c + 1 / vmax); }   // rock creeps no faster than it can, nor faster than the jaws close
          Q.rate = e;
          if (e > 0) {                                           // shorten along p, lengthen across it
            const de = e * dt, a = ang * D2, c = Math.cos(a), s = Math.sin(a), k = Math.exp(-de), m = Math.exp(de);
            const A = k * c * c + m * s * s, B = (k - m) * c * s, D = k * s * s + m * c * c, F = Q.F;
            Q.F = [A * F[0] + B * F[2], A * F[1] + B * F[3], B * F[0] + D * F[2], B * F[1] + D * F[3]]; Q.strain += de;
            // flakes turn as thin plates carried by the flow (Jeffery, very thin plate = March); angle from the direction of stretching
            // plus regrowth: new flakes grow lying across the push, from about 200 C
            const lie = ang + 90, g = 2.2 * de * smooth(180, 400, T) + 0.08 * dt * smooth(380, 550, T); if (R.flat) Q.regrown += (1 - Q.regrown) * (1 - Math.exp(-g));
            for (let i = 0; i < NF; i++) {
              const d = (Q.flakes[i] - lie) * D2, tn = Math.tan(d) * Math.exp(-2 * de * 0.99); let n = Math.atan(tn);
              if (R.flat && rank(i) < Q.regrown) { Q.fresh[i] = 1; n += (rank(i * 7 + 3) * 0.24 - 0.12 - n) * (1 - Math.exp(-dt / 0.15)); }
              Q.flakes[i] = wrap(n / D2 + lie);
            }
          }
          // How far the rock has changed: minerals follow the heat with a lag of about 0.5 Myr, and never change back
          if (T > 200 && T > Q.peak) Q.peak += (T - Math.max(Q.peak, 200)) * (1 - Math.exp(-dt / 0.5)) + Math.max(0, 200 - Q.peak);
          if (T > 200) Q.d3 += grow(Q.rock, T) * dt;
          if (R.flat && T > 560) Q.bands = Math.min(1, Q.bands + e * dt * 4 * smooth(560, 640, T));   // pale and dark minerals part while the rock flows
        }
        return tell(Q);
      }
      const wrap = a => { while (a > 90) a -= 180; while (a <= -90) a += 180; return a; };
      function tell(Q) {
        const R = ROCK[Q.rock], [a, b, c, d] = Q.F;
        // the once round spot: F F' gives its axes
        const p = a * a + b * b, q = a * c + b * d, r = c * c + d * d, m = (p + r) / 2, k = Math.hypot((p - r) / 2, q);
        Q.long = Math.sqrt(m + k); Q.short = Math.sqrt(Math.max(1e-9, m - k)); Q.tilt = k < 1e-6 ? 0 : wrap(Math.atan2(2 * q, p - r) / 2 / D2);   // tilt of the long axis from the first beds' line
        Q.volume = a * d - b * c; Q.beds = wrap(Math.atan2(c, a) / D2);          // the angle the old beds have now
        let x = 0, y = 0; for (const f of Q.flakes) { x += Math.cos(2 * f * D2); y += Math.sin(2 * f * D2); }
        Q.order = Math.hypot(x, y) / NF; Q.lie = wrap(Math.atan2(y, x) / 2 / D2);   // how lined up the flakes are, 0 to 1, and which way they lie
        Q.grain = Math.min(Math.cbrt(Q.d3), 8); const T = Q.peak;
        Q.melt = clamp((Q.T - R.melt) / (R.full - R.melt), 0, 1); Q.melted = Math.max(Q.melted || 0, Q.melt);
        Q.oldBeds = Q.melted > 0 ? 0 : 1 - (R.flat ? smooth(220, 540, T) : smooth(300, 600, T)) * 0.97;
        const lined = R.flat && Q.order >= 0.45;
        let g = 'unchanged';
        if (Q.melted > 0.002) g = 'melting';
        else if (Q.rock === 'limestone') g = Q.grain > 0.15 && T > 250 ? 'marble' : 'unchanged';
        else if (Q.rock === 'sandstone') g = T > 300 && Q.d3 > R.d0 ** 3 * 1.05 ? 'quartzite' : 'unchanged';
        else if (T >= 200 && lined) g = T < 400 ? 'slate' : T >= 600 && Q.bands > 0.35 ? 'gneiss' : 'schist';
        else if (T >= 350) g = 'baked';                          // heat with no uneven push: hornfels, hard and even all round
        Q.grade = g; Q.quality = g === 'gneiss' ? 'bands' : g === 'melting' || !lined ? 'lumps' : Q.order >= 0.65 && g !== 'unchanged' ? 'sheets' : 'poor';
        Q.splits = Q.quality === 'lumps' ? null : Q.lie;          // angle of the split, from the first beds' line
        return Q;
      }
      // What the chisel does. angle: the split plane, from the beds as they lie now. way: along or across the old layers.
      // With slanting jaws the old beds turn too, so the split keeps its angle to the jaws and to level, not to the beds.
      function split(Q) {
        if (Q.melted > 0.002) return { kind: 'melting', angle: null, way: null, why: 'part of it is melt' };
        if (Q.splits === null) return { kind: 'lumps', angle: null, way: null, why: ROCK[Q.rock].flat ? (Q.squeeze === 'none' ? 'no uneven push' : 'too cold or too little squeezing') : 'no flat flakes to line up' };
        const d = Math.abs(wrap(Q.splits - Q.beds));
        return { kind: Q.quality, angle: Q.splits, fromBeds: d, fromLevel: Math.abs(Q.splits), way: d < 12 ? 'along' : d > 65 ? 'across' : 'slanting', why: 'flakes lie across the push' };
      }
      function run(p) { return step(start(p), p, p.t === undefined ? 10 : p.t); }
      return { ROCK, start, step, split, run, gpa, creep };
    })();

    /* ================= 4. IDENTIFY ================= */
    const idn = (function () {
      // [name, made, colour group, density of our stone, range found for that rock, nail scratches it, fizzes, window pattern, grain mm]
      // Density ranges g/cm3: LibreTexts (gneiss, marble, slate, shale, sandstone), Victoria stone fact sheet (basalt, granite, rhyolite, limestone).
      // Our nine are chosen inside the ranges. A steel nail is about 5.5 on Mohs' scale: calcite 3 and clay 2 to 3 are scratched; feldspar 6, quartz 7 are not.
      const RAW = [
        ['rhyolite', 'melted', 'white', 2.5, 2.4, 2.6, false, false, 'locked', 0.05],
        ['limestone', 'laid', 'white', 2.7, 2.3, 2.7, true, true, 'grains', 0.5],
        ['marble', 'squeezed', 'white', 2.7, 2.6, 2.75, true, true, 'locked', 2],
        ['basalt', 'melted', 'black', 2.8, 2.7, 3.0, false, false, 'locked', 0.2],
        ['shale', 'laid', 'black', 2.5, 2.06, 2.67, true, false, 'grains', 0.004],
        ['slate', 'squeezed', 'black', 2.8, 2.7, 2.84, 'borderline', false, 'lined', 0.02],
        ['granite', 'melted', 'pink', 2.7, 2.5, 2.8, false, false, 'locked', 5],
        ['sandstone', 'laid', 'pink', 2.5, 2.0, 2.6, false, false, 'grains', 0.3],
        ['gneiss', 'squeezed', 'pink', 2.7, 2.59, 2.84, false, false, 'lined', 3]
      ];
      const ROCKS = RAW.map(r => ({ name: r[0], made: r[1], colour: r[2], density: r[3], range: [r[4], r[5]], nail: r[6], fizz: r[7], window: r[8], grain: r[9] }));
      const MADE = ['melted', 'laid', 'squeezed'];
      const READ = { colour: r => r.colour, weight: r => r.density.toFixed(1), window: r => r.window, acid: r => r.fizz, nail: r => r.nail === true || r.nail === 'borderline' };
      // The best any rule can do: stones with the same reading must go in the same tray, so each reading earns its fullest tray.
      // Slate gives an honest "maybe" to the nail; it is counted as scratched, and then as not scratched, and the worse count is kept.
      function best(clue) {
        const keys = clue.split('+'), one = nail => {
          const g = {}; for (const r of ROCKS) { const k = keys.map(c => c === 'nail' && r.nail === 'borderline' ? nail : READ[c](r)).join('|'); (g[k] = g[k] || { melted: 0, laid: 0, squeezed: 0 })[r.made]++; }
          return Object.values(g).reduce((s, o) => s + Math.max(...MADE.map(m => o[m])), 0);
        };
        return Math.min(one(true), one(false));
      }
      // Weight again, for any nine stones of these kinds (each rock spread evenly over its range, read to 0.1): expected number right
      function bestWeightRange() {
        const g = {}; for (const r of ROCKS) { const n = 200; for (let i = 0; i < n; i++) { const k = (r.range[0] + (r.range[1] - r.range[0]) * (i + 0.5) / n).toFixed(1); (g[k] = g[k] || { melted: 0, laid: 0, squeezed: 0 })[r.made] += 1 / n; } }
        return Object.values(g).reduce((s, o) => s + Math.max(...MADE.map(m => o[m])), 0);
      }
      // Count the stones a student has in the right tray: trays = { name: 'melted'|'laid'|'squeezed' }
      const count = trays => ROCKS.reduce((s, r) => s + (trays[r.name] === r.made ? 1 : 0), 0);
      return { ROCKS, MADE, CLUES: ['colour', 'weight', 'window', 'window+acid', 'window+nail', 'acid', 'nail'], best, bestWeightRange, count, chance: 3 };
    })();

    /* ================= 5. ENERGY =================
       A slice 600 km wide. Land 0 to 300 (crest at 100), shelf 300 to 360, slope to the trench at 420, deep floor to 600 sliding in.
       Lifting: crust is thickened by the closing plates, in step with inside heat. Wearing: grows with sunlight (rain), height and
       steepness. The crust floats, so 6 m of rock added or worn off moves the ground by only 1 m. */
    const wld = (function () {
      const DX = 5, N = 121, CREST = 100, SHORE = 300, EDGE = 360, TRENCH = 420, HILL = 384;
      const FLOAT = 1 - 2750 / 3300;                             // crust 2750 on mantle 3300 kg/m3: 1/6 of a change in thickness shows
      const V0 = 50;                                             // km per Myr = 5 cm a year at 100 % heat (plates: 2 to 10 cm a year)
      const WEAR = 0.0185, STEEP = 0.02;                         // per Myr, and slope: set so that mean wear is about 0.06 mm a year (59 m per Myr from worn craters, Earth Surf. Dynam. 7, 459, 2019)
      const HMAX = 6000;                                         // m, crust is too weak to carry a wide range much higher (Tibet about 5,000): estimate
      const FAN = 40, SCRAPE = 0.4, ONSHELF = 0.06, OOZE = 0.005; // km reach of trench sand; top share scraped off; share kept by the shelf; km/Myr of deep sea mud: estimates
      const HEAT_TW = 47, SUN_TW = 173000;                       // Davies & Davies 2010; sunlight arriving at Earth
      const LAVA = 0.2;                                          // share of melt that reaches the open air (most sets underground): estimate
      const X = new Float64Array(N); for (let i = 0; i < N; i++) X[i] = i * DX;
      const base = x => {                                        // today's surface, m
        if (x <= SHORE) return 3180 * Math.exp(-(((x - CREST) / 38) ** 2)) + 290 * (1 - x / SHORE);
        if (x <= EDGE) return -130 * (x - SHORE) / (EDGE - SHORE);
        if (x <= TRENCH) return -130 - 6870 * smooth(EDGE + 20, TRENCH, x) - 200 * (x - EDGE) / 60;
        return -7200 + 2200 * smooth(TRENCH, TRENCH + 70, x);
      };
      const B0 = X.map(base);
      const slabY = x => { const s = TRENCH - x; return -7.2 - 103 * Math.pow(Math.max(0, s) / 320, 1.5); };   // km, top of the sinking plate: 110 km down under the crest
      const land = W => { let s = 0, n = 0; for (let i = 0; X[i] < SHORE; i++) { s += Math.max(0, W.h[i]); n++; } return s / n; };
      function wearInto(h, sun, E) {
        for (let i = 0; i < N; i++) {
          if (h[i] <= 0 || X[i] >= TRENCH) { E[i] = 0; continue; }
          let g = 0; for (let j = Math.max(0, i - 6); j <= Math.min(N - 1, i + 6); j++) if (j !== i) { const d = (h[i] - Math.max(0, h[j])) / (Math.abs(i - j) * DX * 1000); if (d > g) g = d; }
          E[i] = WEAR * sun * h[i] * (1 + g / STEEP);            // m of rock per Myr
        }
      }
      function start(p) {
        const W = { t: 0, X, h: new Float64Array(N), sand: new Float64Array(N), lift: new Float64Array(N), wear: new Float64Array(N), U0: new Float64Array(N), root: new Float64Array(N),
          worn: 0, onShelf: 0, accreted: 0, under: 0, off: 0, raised: 0, passport: [], sun: 1, heat: 1, seq: 0, end: false };
        for (let i = 0; i < N; i++) W.h[i] = B0[i];
        wearInto(W.h, 1, W.U0);                                  // the world starts in balance: lifting equals wearing at 100 % and 100 %
        let flux = 0; for (let i = 0; i < N; i++) flux += W.U0[i] * DX / 1000;   // km2 of slice per Myr
        for (let i = 0; i < N; i++) if (X[i] >= TRENCH) W.sand[i] = flux * (1 - ONSHELF) / V0 * Math.exp(-(X[i] - TRENCH) / FAN);
        W.sand0 = sum(W.sand); W.first = Float64Array.from(W.sand);
        let x = clamp(p.x, 0, 595), z = Math.max(0, p.z || 0); if (x < CREST) x = CREST;   // the slice shows the seaward rivers, so drops behind the crest go on the crest
        const c = W.c = { x, y: 0, below: z, mode: 'rock', home: '', above: 0 };
        if (x < SHORE) { if (z < 0.05) c.below = 0.05; }
        else if (x <= EDGE + 5) c.mode = 'shelf'; else if (x < TRENCH) c.mode = 'shelf'; else if (z > 0.6) c.mode = 'slab'; else c.mode = 'floor';
        stats(W); place(W);
        const g = W.h[idx(x)]; stamp(W, c.mode === 'shelf' ? (z > 0.1 ? 'buried' : x < SHORE + 10 ? 'beach' : 'shelf') : c.mode === 'floor' ? 'deep sea floor' : c.mode === 'slab' ? 'buried' : z > 8 ? 'squeezed' : z > 0.3 ? 'buried' : g > 1000 ? 'peak' : 'river', null);
        if (c.mode === 'rock' && c.home === 'river') { c.mode = 'river'; c.below = 0; }
        if (c.home === 'beach') { c.mode = 'beach'; c.wait = 0.5; }
        return W;
      }
      const sum = a => { let s = 0; for (const v of a) s += v * DX; return s; }, idx = x => clamp(Math.round(x / DX), 0, N - 1);
      const at = (a, x) => { const f = clamp(x / DX, 0, N - 1.001), i = Math.floor(f); return a[i] + (a[i + 1] - a[i]) * (f - i); };
      const stamp = (W, home, paidBy, also) => { if (W.c.home === home) return; W.c.home = home; W.passport.push({ t: W.t, home, paidBy, also: also || null, x: W.c.x }); };
      // Which of many equal grains ours is: a fixed even sequence, so the same drop always tells the same story
      const lot = W => { W.seq++; return (0.13 + W.seq * 0.6180339887) % 1; };
      const place = W => { const c = W.c; if (c.mode === 'slab' || c.mode === 'melt' || c.mode === 'wedge') c.below = Math.max(0, at(W.h, c.x) / 1000 - c.y); else c.y = at(W.h, c.x) / 1000 - c.below; };

      function step(W, k, dtMyr) {
        const heat = clamp(k.heat === undefined ? 100 : k.heat, 0, 200) / 100, sun = clamp(k.sun === undefined ? 100 : k.sun, 0, 150) / 100;
        W.heat = heat; W.sun = sun; W.v = V0 * heat;
        let left = Math.max(0, dtMyr);
        while (left > 1e-9) {
          const dt = Math.min(left, 0.05); left -= dt; W.t += dt;
          const { h, wear, lift, sand, U0 } = W; wearInto(h, sun, wear); let q = 0;
          // 1 ground: lifting against wearing; what is worn off goes to the sea
          const acc = SCRAPE * Math.min(W.sandIn || 0, 1e9);     // km2 per Myr scraped off last slice of time
          for (let i = 0; i < N; i++) {
            let u = 0; if (U0[i] > 0 && X[i] <= SHORE) { const b = B0[i], r = 1 - (b / HMAX) ** 4; u = U0[i] * heat * Math.max(0, 1 - (Math.max(0, h[i]) / HMAX) ** 4) / r; }
            if (X[i] > EDGE - 40 && X[i] < TRENCH) u += 1000 * acc * Math.exp(-(((X[i] - HILL) / 22) ** 2)) / (22 * 1.7725) * (X[i] < TRENCH - 5 ? 1 : 0);   // the scraped pile thickens the outer edge
            lift[i] = u; const e = Math.min(wear[i], h[i] > 0 ? h[i] / FLOAT / dt * 0.5 : 0); wear[i] = e;
            h[i] += FLOAT * (u - e) * dt; q += e * DX / 1000; W.raised += u * DX / 1000 * dt;
          }
          W.worn += q * dt; W.flux = q;
          // 2 sea: a little stays on the shelf, the rest runs down to the trench and spreads out as a fan
          const keep = q * ONSHELF * dt; W.onShelf += keep; W.shelfRate = q * ONSHELF / (EDGE - SHORE);   // km per Myr
          let put = q * (1 - ONSHELF) * dt, ws = 0; const v = W.v, i0 = idx(TRENCH), reach = FAN + 110 * clamp((h[i0] + 6500) / 3000, 0, 1); W.reach = reach;   // a filled trench lets sand run further out
          for (let i = i0; i < N; i++) { rm[i] = Math.exp(-(X[i] - TRENCH) / reach) * room(W, i); ws += rm[i]; } W.fan = ws > 0 ? put / dt / ws / DX : 0;
          if (ws > 1e-6) for (let i = i0; i < N; i++) sand[i] += put / DX * rm[i] / ws; else W.off += put;
          // 3 the sea floor carries its sand to the trench
          let inn = 0; if (v > 0) { const cr = v * dt / DX; inn = sand[i0] * cr * DX; for (let i = i0; i < N; i++) sand[i] += cr * ((i < N - 1 ? sand[i + 1] : 0) - sand[i]); }
          W.sandIn = inn / dt; W.accreted += SCRAPE * inn; W.under += (1 - SCRAPE) * inn;
          for (let i = i0; i < N; i++) h[i] = B0[i] + 440 * (sand[i] - W.first[i]);                   // sand is lighter than mantle: the floor sinks under it, 0.44 shows
          crystal(W, dt, heat, sun, v);
        }
        stats(W); return W;
      }
      const rm = new Float64Array(N), room = (W, i) => clamp((-200 - W.h[i]) / 1500, 0, 1);
      function crystal(W, dt, heat, sun, v) {
        const c = W.c, x = c.x, hx = at(W.h, x);
        if (c.mode === 'rock') {
          c.below -= at(W.wear, x) * dt / 1000;                  // uncovered at the speed the ground above is worn away
          if (c.scraped && hx > 0) { c.scraped = 0; stamp(W, 'scraped on to land', 'heat'); }                  // the scraped pile has risen out of the sea
          const T = rockT(c.below) + (Math.abs(x - CREST) < 40 ? 150 * Math.min(1, heat) : 0);              // hot rock rises under the crest
          if (T > 715 && heat > 0) { c.mode = 'melt'; stamp(W, 'melted', 'heat'); }
          else if (c.below <= 0) { c.below = 0; c.mode = 'river'; c.wait = 0; if (c.home !== 'peak' && c.home !== 'lava' && hx > 1000 && c.x < SHORE) stamp(W, 'peak', 'heat', 'sun'); stamp(W, 'river', 'sun'); }
          else if (c.below < 0.3 && hx > 1000 && x < SHORE && c.home !== 'lava') stamp(W, 'peak', 'heat', 'sun');   // lifted by heat, uncovered by rain
        } else if (c.mode === 'river') {                         // 100 km per Myr with its long rests in river plains: estimate
          const d = 100 * sun * dt; c.x += d; c.below = 0; if (at(W.h, c.x) <= 0 || (x < SHORE && c.x >= SHORE)) { c.mode = 'beach'; c.wait = 0.5; stamp(W, 'beach', 'sun'); }
        } else if (c.mode === 'beach') { c.wait -= dt * sun; if (c.wait <= 0) { if (x < EDGE && lot(W) < ONSHELF) c.mode = 'drift', c.to = SHORE + 30; else c.mode = 'drift', c.to = TRENCH + 8; } }
        else if (c.mode === 'drift') {                           // waves and undersea slides
          c.x += 60 * Math.max(0.3, sun) * dt; c.below = 0; if (c.x > SHORE + 5 && c.home === 'beach' && c.x < EDGE) stamp(W, 'shelf', 'sun');
          if (c.x >= c.to) { c.x = c.to; if (c.to < EDGE) c.mode = 'shelf'; else { c.mode = 'floor'; const s = at(W.sand, c.x); c.above = lot(W) * s; c.below = 0; stamp(W, 'deep sea floor', 'sun'); } }
        } else if (c.mode === 'shelf') { c.below += (W.shelfRate || 0) * dt; if (c.below > 0.1) stamp(W, 'buried', 'sun'); if (x > EDGE - 5 && hx > 0) c.mode = 'rock'; }
        else if (c.mode === 'floor') {                           // rides the sliding floor while mud and trench sand settle on it
          const s0 = Math.exp(-(x - TRENCH) / (W.reach || FAN)) * room(W, idx(x)) * (W.fan || 0) * dt; c.above += s0; c.below += s0 + OOZE * dt * Math.min(1, sun);
          if (c.below > 0.1) stamp(W, 'buried', 'sun');
          c.x -= v * dt; if (c.x <= TRENCH) { c.x = TRENCH; const s = at(W.sand, TRENCH); place(W); c.mode = s > 0.05 && c.above < SCRAPE * s ? 'wedge' : 'slab'; }
        } else if (c.mode === 'wedge') {                         // scraped off: pushed up into the outer hills, never deeper than about 3 km
          const d = 0.2 * v * dt; c.x = Math.max(HILL, x - d); const gd = 3 * smooth(TRENCH, HILL, c.x), yt = at(W.h, c.x) / 1000 - Math.max(0.2, gd); c.y += clamp(yt - c.y, -d, d);
          if (c.x <= HILL && Math.abs(yt - c.y) < 0.05) { c.mode = 'rock'; c.below = at(W.h, HILL) / 1000 - c.y; c.scraped = 1; }
        } else if (c.mode === 'slab') {
          const dy = slabY(x - 0.5) - slabY(x), k = 0.5 / Math.hypot(0.5, dy), y0 = c.y - slabY(x); c.x = Math.max(CREST, x - v * dt * k); c.y = slabY(c.x) + y0;
          const dp = at(W.h, c.x) / 1000 - c.y; if (dp > 15) stamp(W, 'squeezed', 'heat'); if (c.x <= CREST) { c.mode = 'melt'; stamp(W, 'melted', 'heat'); }
        } else if (c.mode === 'melt') {
          if (c.goal === undefined) c.goal = lot(W) < LAVA ? 0 : 7;                                            // most melt sets about 7 km down
          if (heat <= 0) { c.mode = 'rock'; place(W); c.below = hx / 1000 - c.y; stamp(W, 'set underground', null); c.goal = undefined; }
          else { c.y += 50 * dt; const b = hx / 1000 - c.y; if (b <= c.goal) { c.mode = 'rock'; c.below = Math.max(c.goal, 0.02); stamp(W, c.goal ? 'set underground' : 'lava', 'heat'); c.goal = undefined; } }
        }
        place(W);
      }
      function stats(W) {
        W.mean = land(W); let u = 0, e = 0, n = 0; for (let i = 0; X[i] < SHORE; i++) { u += W.lift[i]; e += W.wear[i]; n++; } W.meanLift = u / n / 1000; W.meanWear = e / n / 1000;   // mm of rock a year
        W.crest = W.h[idx(CREST)]; W.hill = W.h[idx(HILL)]; for (let i = 0; i < N; i++) W.root[i] = 35 + W.h[i] / FLOAT / 1000;   // km of crust under each place
        W.v = V0 * W.heat; W.stuck = W.heat === 0 && ['floor', 'shelf', 'slab', 'wedge'].includes(W.c.mode);
      }
      // Two easy sums a student can check: Sun against inside heat, and mean land height over wear with and without floating up
      const facts = { ratio: SUN_TW / HEAT_TW, plain: 840 / 0.05 / 1000, floating: 840 / 0.05 / 1000 / FLOAT };   // Myr
      function run(p, tMyr = 200) { const W = start(p); step(W, p, tMyr); return W; }
      return { DX, N, X, CREST, SHORE, EDGE, TRENCH, HILL, FLOAT, HEAT_TW, SUN_TW, start, step, run, facts, slabY, base };
    })();

    return { YR, MYR, rockT, ig, sed, met, idn, wld };
  })();

  /* ============================================================
     1 · ONE LADLE OF MELT, TWO HOMES
     ============================================================ */
  const YR = 3.156e7, DAY = 86400;
  const ageSay = s => s < 90 ? Math.round(s) + ' s' : s < 5400 ? Math.round(s / 60) + ' minutes' : s < 1.7 * DAY ? Math.round(s / 3600) + ' hours' : s < 100 * DAY ? Math.round(s / DAY) + ' days' : s < 1.8 * YR ? Math.round(s / YR * 12) + ' months' : fmtN(+(s / YR).toPrecision(2)) + ' years';
  const thickSay = m => m < 1 ? (m * 100).toFixed(0) + ' cm' : fmtN(m) + ' m';
  const mmSay = v => v < 0.05 ? 'too small to see' : v < 1 ? v.toFixed(1) + ' mm' : v < 10 ? v.toFixed(1) + ' mm' : v.toFixed(0) + ' mm';
  const homeOf = (p, k) => ({ depth: p['d' + k], medium: p.medium });
  const batchP = (p, k) => Object.assign({ thick: p['t' + k], melt: p.melt }, homeOf(p, k));
  const placeSay = (p, k) => p['d' + k] <= 0 ? (p.medium === 'water' ? 'on the sea floor' : 'in the open air') : p['d' + k] + ' km down';
  /* the end of a run, as the model finds it: what the predictions are marked against */
  const igEnd = (p, k) => { const b = batchP(p, k), key = JSON.stringify([b, k === 'B' ? p.lift : 0]); igEnd.C = igEnd.C || {}; const C = igEnd.C; if (C[key]) return C[key]; const B = k === 'B' && p.lift > 0 ? runLift(b, p.lift / 100) : M1.ig.run(b); return (C[key] = { size: B.glass ? 0 : B.size, glass: !!B.glass, t: B.t }); };
  function runLift(b, share) { const B = M1.ig.start(b); let tau = 0, home = { depth: b.depth, medium: b.medium }, up = false; for (let k = 0; k < 4000 && !B.set; k++) { M1.ig.step(B, home, M1.ig.clock(tau + 0.05).t - M1.ig.clock(tau).t); tau += 0.05; if (!up && B.X >= share) { up = true; tau = 0; home = { depth: 0, medium: b.medium }; } } return B; }
  function igSetup(S) { const p = S.p; S.run = (S.run || 0) + 1; S.ig = { A: M1.ig.start(batchP(p, 'A')), B: M1.ig.start(batchP(p, 'B')) }; S.tau = { A: 0, B: 0 }; S.el = { A: 0, B: 0 }; S.clk = 0; S.was = { A: p.dA, B: p.dB }; S.setT = {}; S.after = 0; S.moved = {}; S.lifted = null; S.hist = [[0, 0, 0, S.ig.A.Theart, S.ig.B.Theart]]; S.hold = 1.2; }
  function igStep(S, dt) {
    const p = S.p; ['A', 'B'].forEach(k => { if (p['d' + k] !== S.was[k]) { if (S.ig[k].set || S.ta < S.hold) { const keep = S.was; igSetup(S); S.was = { A: p.dA, B: p.dB }; S.fresh = true; } else { S.was[k] = p['d' + k]; S.tau[k] = 0; S.moved[k] = S.ig[k].X; } } });
    if (S.ta < S.hold) return;                                        // the ladle has just been emptied
    if (S.ig.A.set && S.ig.B.set) { S.after = (S.after || 0) + dt; if (S.after > 5) return; }      // both are solid: let them cool
    /* one clock for both: it runs at the pace of the batch that was moved last, faster and faster */
    const tau = Math.min(S.tau.A, S.tau.B), step = M1.ig.clock(tau + dt).t - M1.ig.clock(tau).t; S.clk += step;
    ['A', 'B'].forEach(k => { const B = S.ig[k]; S.tau[k] += dt; if (B.set && S.setT[k] == null) S.setT[k] = S.clk; const had = B.set; M1.ig.step(B, k === 'B' && S.lifted ? { depth: 0, medium: p.medium } : homeOf(p, k), step); S.el[k] = S.clk; if (B.set && !had) S.setT[k] = S.clk; });
    if (p.lift > 0 && !S.lifted && !S.ig.B.set && S.ig.B.X >= p.lift / 100) { S.lifted = S.clk; S.moved.B = S.ig.B.X; S.tau.A = S.tau.B = 0; }
    const H = S.hist, last = H[H.length - 1]; if (S.ta - (last[5] || 0) > 0.12) H.push([S.clk, S.ig.A.X, S.ig.B.X, S.ig.A.Theart, S.ig.B.Theart, S.ta]);
  }
  /* the crystals of a melt: pale melt sets as quartz, two feldspars and mica; dark melt as feldspar, pyroxene and olivine */
  /* 24 temperatures from heart to rim, then 24 more at equal steps out into the wall */
  function profOf(b) { const o = b._pr || (b._pr = new Array(48)); for (let i = 0; i < 24; i++) o[i] = b.T[i]; let c = 0, e = b.dw[0]; for (let j = 0; j < 24; j++) { const x = (j + 0.5) * b.dx; while (x > e && c < b.dw.length - 1) { c++; e += b.dw[c]; } o[24 + j] = b.open ? 15 : b.Tw[c]; } return o; }
  const kindOf = (melt, u) => melt === 'pale' ? (u < 0.32 ? 0 : u < 0.64 ? 1 : u < 0.89 ? 2 : 3) : (u < 0.50 ? 2 : u < 0.90 ? 4 : 5);
  const LONG = [1, 1.5, 2.0, 2.6, 1.5, 1.2];
  const FINEST = 0.09;                                               // mm: crystals closer than this are drawn as a paste
  /* bring a window up to date with its batch: each new seed in the model's record is set down in the window, in order */
  function growWindow(q, B, S, k) {
    const A = window.A3_7E; let room = 5000; if (q.run !== S.run) { q.run = S.run; q.P.clear(); q.sown = 0; q.n = 0; room = 1e6; }
    const W = 28, area = W * W, rec = B.births, MAX = 120000, was = k === 'A' ? 31 : 77;
    while (q.sown < rec.length && room > 0) { const [R, dens] = rec[q.sown], want = Math.min(MAX, Math.floor(dens * area)); for (; q.n < want && room > 0; q.n++, room--) { const i = q.n, kd = kindOf(S.p.melt, A.hash(i, 3, was)); q.P.stamp((A.hash(i, 1, was) - 0.5) * W, (A.hash(i, 2, was) - 0.5) * W, R, A.hash(i, 4, was), LONG[kd], kd ? 1 : 0.6, kd, A.hash(i, 5, was)); } if (q.n >= want) q.sown++; }
    if (rec.length < q.sown) q.sown = rec.length; if (q.sown === rec.length && rec.length) q.sown = Math.max(0, rec.length - 1);   // the last entry may still grow
    q.sync({ R: B.X > 0 ? B.R : -1, light: S.p.light === 'crystal' ? 1 : 0, hot: B.Twin, turn: S.p.turn * Math.PI / 180, fine: 0, gap: 0 });
  }
  const PZ = 0.062, CR = { w: 0.52, d: 0.34, km: 10, s: 0.034, at: [0, 0, 0.062] }, WX = 0.438, WZ = 0.350, WR = 0.150;
  const batchZ = d => PZ + 0.34 - d * 0.034, batchR = t => 0.014 + 0.0052 * Math.log10(t / 0.05);
  function drawIgneous(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, B = S.ig;
    const sc = G.scene(S, 'igneous', K => {
      K.lab({ top: 'slate', room: 0.6, w: 1.7, d: 0.9 });
      K.box([CR.w + 0.02, CR.d + 0.02, PZ], 'wood', { at: [0, 0, PZ / 2], m: { color: '#8A6A4C' }, bevel: 0.006 }); const L = A.crust10(K, CR), fy = L.front - 0.001, xs = { A: L.shaft[0], B: L.shaft[1] }; L.scaleX = 0;
      // the shafts: a dark bore in the face with a mark at every kilometre, and the depth board between them
      ['A', 'B'].forEach(k => { K.box([0.0065, 0.002, 0.34], 'matt', { at: [xs[k], fy, PZ + 0.17], bevel: 0, m: { color: '#1B1714' }, cast: false }); });
      A.card(K, 0.072, 0.315, (x, w, h) => { x.fillStyle = '#17212E'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + w * 0.125 + 'px "IBM Plex Sans",sans-serif'; x.fillText('km', w * 0.24, h * 0.030); x.fillText('rock', w * 0.70, h * 0.030); for (let i = 0; i <= 10; i++) { const y = h * (0.085 + i * 0.0885); x.fillStyle = '#17212E'; x.font = '700 ' + w * 0.16 + 'px "IBM Plex Sans",sans-serif'; x.fillText(String(i), w * 0.24, y); x.fillStyle = '#A8371C'; x.font = '600 ' + w * 0.145 + 'px "IBM Plex Sans",sans-serif'; x.fillText(15 + 25 * i + ' °C', w * 0.70, y); x.fillStyle = 'rgba(23,33,46,.55)'; x.fillRect(0, y - 1, w * 0.07, 3); x.fillRect(w * 0.93, y - 1, w * 0.07, 3); } }, { at: [0, L.front - 0.004, PZ + 0.1766], px: 512 });
      const win = {}, bat = {}, met = {}, wire = {}, pool = {}, steam = {};
      ['A', 'B'].forEach((k, i) => { const sx = i ? 1 : -1; win[k] = A.scope(K, { at: [sx * WX, -0.02, 0], h: WZ, r: WR, n: 720, mm: 25 }); win[k].print('BATCH ' + k, 'this circle is 25 mm of rock'); bat[k] = A.batch(K, { at: [xs[k], fy, 0.2], seed: i + 3 }); met[k] = K.meter(k + ' · THERMOMETER', { at: [sx * WX, -0.20, 0], w: 0.125, h: 0.074, rot: [0, 0, sx * -0.10] }); wire[k] = K.cyl(0.0011, 1, 'chrome', { at: [xs[k], fy - 0.004, 0.3], bevel: 0 });
        pool[k] = K.box([0.105, 0.07, 0.020], 'liquid', { at: [xs[k], L.front + 0.035, PZ + 0.352], bevel: 0, m: { color: '#2F86B4', opacity: 0.55 }, order: 4 }); steam[k] = K.puffs(16, { at: [xs[k], fy, PZ + 0.36], spread: 0.02, rise: 0.09, size: 0.030, alpha: 0.30, life: 2.4 });
        K.cable([[xs[k], fy - 0.004, PZ + 0.345], [xs[k] + sx * 0.05, fy - 0.03, PZ + 0.352], [sx * 0.258, fy - 0.03, 0.30], [sx * 0.272, -0.20, 0.06], [sx * (WX - 0.06), -0.17, 0.006], [sx * (WX - 0.01), -0.165, 0.02]], '#20262F', { r: 0.0016 }); });
      const pot = A.crucible(K, { at: [-0.205, -0.27, 0] }), clock = K.meter('TIME SINCE THE POUR', { at: [0.215, -0.265, 0], w: 0.140, h: 0.068 }); A.card(K, 0.235, 0.044, ['rock and mountains to one scale,', 'batches drawn larger than life'], { at: [0, L.front - 0.013, 0.031], px: 2048 });
      return s => {
        const q = s.p; ['A', 'B'].forEach(k => {
          const b = s.ig[k], up = k === 'B' && s.lifted, d = up ? 0 : q['d' + k], r = batchR(q['t' + k]), top = d <= 0, z = top ? PZ + 0.343 + r * 0.32 : batchZ(d);
          bat[k].position.set(xs[k], top ? fy + 0.030 : fy, z); bat[k].scale.set(r * 1.5, top ? r * 1.3 : r * 0.42, top ? r * 0.62 : r * 0.95); bat[k].halo.visible = !top; bat[k].show({ prof: profOf(b), X: b.X, glass: b.glass, dark: q.melt === 'dark', t: s.ta, grain: b.size > 1.5 ? 26 : 70 });
          const zt = PZ + 0.345; wire[k].visible = !top; wire[k].scale.z = Math.max(0.001, zt - z); wire[k].position.z = z; const wet = q.medium === 'water'; pool[k].visible = wet; steam[k].visible = top; steam[k].emit = top ? clamp((b.Trim - 100) / 500, 0, 1) * (wet ? 1 : 0.22) : 0; steam[k].step(s.ta); if (s.ta < s.hold) steam[k].emit = 0;
          growWindow(win[k], b, s, k); met[k].show(b.Theart.toFixed(0), '°C', b.Theart > 700 ? '#FF9A4A' : b.Theart > 300 ? '#FFD36B' : '#7CF0B0', 'in the middle of ' + k); });
        const hot = clamp(1 - s.ta / 30, 0.25, 1); pot.heat(q.melt === 'pale' ? (hot > 0.6 ? '#F0661E' : '#B53A10') : '#FFB04A', hot); const [v, un] = s.clk < 1 ? ['0', 'seconds'] : clockSay(s.clk); clock.show(v, un, '#8FD0FF', s.ig.A.set && s.ig.B.set ? 'both have set' : s.ta < s.hold ? 'just poured' : 'this clock speeds up');
      };
    }, { radius: 0.75, env: 0.62, key: 2.6, focus: [0, 0, 0.18], frame: [[-0.575, -0.06, -0.045], [0.575, 0.0, 0.51]], view: { theta: -1.57, phi: 0.16 } });
    G.draw(g, S, sc, { bg: '#141A24' });
    const nar = g.w < K0.NARROW, xs = { A: (0.27 - 0.5) * CR.w, B: (0.73 - 0.5) * CR.w }, LB = [];
    ['A', 'B'].forEach(k => { const up = k === 'B' && S.lifted, d = up ? 0 : p['d' + k], r = batchR(p['t' + k]); const z = d <= 0 ? PZ + 0.343 + r * 0.5 : batchZ(d); LB.push({ at: [xs[k] + (k === 'A' ? -1 : 1) * r * 1.4, -CR.d / 2, z], text: k + ' · ' + thickSay(p['t' + k]) + ' thick', sub: nar ? null : up ? 'lifted out' : placeSay(p, k), side: k === 'A' ? 't' : d > 4 ? 'b' : 't', colour: k === 'A' ? '#8FD0FF' : '#FFC56B', r: 4 }); G.handle(g, S, [xs[k], -CR.d / 2 - 0.012, z], 'deep' + k); });
    if (!nar) LB.push({ at: [-0.205, -0.27, 0.045], text: 'the ladle', sub: 'one melt filled both', side: 'l' });
    if (nar) LB.push({ at: [-WX, -0.03, WZ - WR], text: 'each circle: 25 mm of rock', side: 'b' });
    G.labels(g, S, LB, { avoid: [A.cardRect(S, 0.072, 0.315, [0, -CR.d / 2 - 0.004, PZ + 0.1766])] });
    const a = B.A, b = B.B, say = (k, q) => q.glass ? k + ' has set as black glass, with no crystals' : k + ' has set with crystals ' + (q.size < FINEST ? 'too small to see' : mmSay(q.size) + ' across');
    K0.header(g, S.ta < S.hold || S.clk < 1 ? 'One melt at ' + a.Theart.toFixed(0) + ' °C, two homes: A ' + placeSay(p, 'A') + ', B ' + placeSay(p, 'B') : a.set && b.set ? (a.glass && b.glass ? 'Both set as glass: neither had time to grow crystals' : Math.abs(a.size - b.size) < 0.12 * Math.max(a.size, b.size) ? 'Same melt, same cooling time: both have crystals about ' + mmSay(a.size) + ' across' : 'Same melt: A has ' + (a.glass ? 'no crystals' : sizeSay(a)) + ', B has ' + (b.glass ? 'no crystals' : sizeSay(b))) : S.lifted ? 'B was lifted out half set: its large crystals now sit in melt that is setting much faster' : a.set ? say('A', a) + '; B is still melt at ' + b.Theart.toFixed(0) + ' °C' : b.set ? say('B', b) + '; A is still melt at ' + a.Theart.toFixed(0) + ' °C' : a.X > 0.02 || b.X > 0.02 ? 'Crystals have begun to grow in ' + (a.X > 0.02 && b.X > 0.02 ? 'both' : a.X > 0.02 ? 'A' : 'B') : 'Both are melt: no crystals yet',
      (S.setT.A ? 'A took ' + ageSay(S.setT.A) + ' to set' : 'A is cooling') + ' · ' + (S.setT.B ? 'B took ' + ageSay(S.setT.B) : 'B is cooling') + (p.light === 'crystal' ? ' · in this light, crystals show colour; melt and glass stay dark' : ' · daylight'));
  }
  const sizeSay = b => b.mixed ? 'large crystals in a fine paste' : b.size < FINEST ? 'crystals too small to see' : 'crystals ' + mmSay(b.size) + ' across';
  const clockSay = s => s < 90 ? [s.toFixed(0), 'seconds'] : s < 5400 ? [(s / 60).toFixed(0), 'minutes'] : s < 1.7 * DAY ? [(s / 3600).toFixed(0), 'hours'] : s < 1.4 * YR ? [(s / DAY).toFixed(0), 'days'] : [fmtN(+(s / YR).toPrecision(3)), 'years'];

  /* ============================================================
     4 · NINE STONES, ONE CLUE
     ============================================================ */
  const TRAYS = [{ v: 'melted', name: 'MELTED', sub: 'cooled from melt', x: -0.420, c: '#FF9A5A' }, { v: 'laid', name: 'LAID DOWN', sub: 'grains, then glue', x: -0.165, c: '#F0D28C' }, { v: 'squeezed', name: 'SQUEEZED', sub: 'changed while solid', x: 0.090, c: '#9FC8FF' }];
  const CLUE = { colour: { name: 'colour', short: 'colour' }, weight: { name: 'weight for its size', short: 'weight' }, window: { name: 'how the grains fit', short: 'the window' }, acid: { name: 'a drop of weak acid', short: 'acid' }, 'window+acid': { name: 'the window and the acid', short: 'window + acid' }, 'window+nail': { name: 'the window and a steel nail', short: 'window + nail' } };
  const SKIN = { rhyolite: 'rhyolite', limestone: 'paleLime', marble: 'marble', basalt: 'basalt', shale: 'blackshale', slate: 'blackslate', granite: 'granite', sandstone: 'pinkstone', gneiss: 'pinkgneiss' };
  const WIDE = { rhyolite: 2, limestone: 6, marble: 15, basalt: 3, shale: 0.1, slate: 0.2, granite: 25, sandstone: 3, gneiss: 25 };
  const ORDER = ['granite', 'slate', 'limestone', 'basalt', 'marble', 'sandstone', 'gneiss', 'rhyolite', 'shale'];      // the places on the rack: colours and makings well mixed
  const hasClue = (p, k) => p.clue.split('+').includes(k);
  const slotAt = i => [-0.420 + (i % 3) * 0.255 - 0.034, 0.170 - Math.floor(i / 3) * 0.122, 0.140 - Math.floor(i / 3) * 0.070];
  const traySlot = (t, i) => [TRAYS[t].x + ((i % 3) - 1) * 0.076 - 0.010, -0.180 - Math.floor(i / 3) * 0.052, 0.010];
  function idnSetup(S) { S.run = (S.run || 0) + 1; S.tray = {}; S.pos = {}; S.sel = S.sel || 'granite'; S.held = null; S.scores = S.scores || {}; S.counted = false; S.mine = false; S.cT = 0; ORDER.forEach((n, i) => { S.pos[n] = slotAt(i).slice(); }); S.plan = bestPlan(S.p.clue); }
  /* the best rule for a clue: stones that read alike must share a tray, and each reading takes its fullest tray */
  function bestPlan(clue) { const R = M1.idn.ROCKS, read = r => clue.split('+').map(c => ({ colour: r.colour, weight: r.density.toFixed(1), window: r.window, acid: r.fizz, nail: r.nail !== false })[c]).join('|'), G = {}; R.forEach(r => { const k = read(r); (G[k] = G[k] || []).push(r); }); const o = {}; Object.keys(G).forEach(k => { const n = {}; G[k].forEach(r => { n[r.made] = (n[r.made] || 0) + 1; }); const b = Object.keys(n).sort((a, c) => n[c] - n[a])[0]; G[k].forEach(r => { o[r.name] = b; }); }); return o; }
  const placed = S => ORDER.filter(n => S.tray[n]).length;
  function idnStep(S, dt) {
    if (S.p.hand === 'lab' && !S.counted) { const k = Math.floor((S.ta - 0.8) / 0.75); for (let i = 0; i <= Math.min(k, 8); i++) { const n = ORDER[i]; if (!S.tray[n]) { S.tray[n] = S.plan[n]; S.sel = n; } } }
    const fill = [0, 0, 0]; ORDER.forEach((n, i) => { let to = slotAt(i); if (S.tray[n]) { const t = TRAYS.findIndex(q => q.v === S.tray[n]); to = traySlot(t, fill[t]++); } if (S.held === n) return; const P = S.pos[n], u = 1 - Math.exp(-dt * 9), far = Math.hypot(to[0] - P[0], to[1] - P[1]); P[0] += (to[0] - P[0]) * u; P[1] += (to[1] - P[1]) * u; P[2] += (to[2] + Math.min(0.10, far * 0.5) - P[2]) * u; });
    if (placed(S) === 9 && !S.held) { S.cT += dt; if (S.cT > 0.7 && !S.counted) { S.counted = true; const c = M1.idn.count(S.tray); S.last = c; S.scores[S.p.clue] = Math.max(S.scores[S.p.clue] || 0, c); } } else { S.cT = 0; S.counted = false; }
  }
  function drawIdentify(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, R = M1.idn.ROCKS, by = n => R.find(r => r.name === n);
    const sc = G.scene(S, 'identify', K => {
      const T = K.T; K.lab({ w: 1.7, d: 0.95 });
      for (let r = 0; r < 3; r++) K.box([0.78, 0.118, Math.max(0.004, 0.140 - r * 0.070)], 'wood', { at: [-0.165, 0.170 - r * 0.122, Math.max(0.004, 0.140 - r * 0.070) / 2 - 0.0002], bevel: 0.002, m: { color: '#D8B48C' } });
      TRAYS.forEach(t => { const q = K.group({ at: [t.x, -0.215, 0] }); K.box([0.245, 0.150, 0.006], 'plastic', { in: q, at: [0, 0, 0.003], m: { color: '#2C3644', roughness: 0.6 }, bevel: 0.002 }); [[0, -0.076, 0.245, 0.005], [0, 0.076, 0.245, 0.005], [-0.122, 0, 0.005, 0.15], [0.122, 0, 0.005, 0.15]].forEach(([x, y, w, d]) => K.box([w, d, 0.020], 'plastic', { in: q, at: [x, y, 0.010], m: { color: '#2C3644', roughness: 0.6 }, bevel: 0.0015 })); const f = K.screen(0.225, 0.046, { in: q, at: [0, -0.0945, 0.018], rot: [Math.PI / 2 - 0.5, 0, 0], px: 768 }); K.box([0.235, 0.004, 0.050], 'plastic', { in: q, at: [0, -0.0915, 0.0165], rot: [-0.5, 0, 0], m: { color: '#10151D' }, bevel: 0.001 }); f.paint('t', (x, w, h) => { x.fillStyle = '#10151D'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = t.c; x.font = '700 ' + h * 0.50 + 'px "IBM Plex Sans",sans-serif'; x.fillText(t.name, w / 2, h * 0.32); x.fillStyle = '#DCE4F2'; x.font = '600 ' + h * 0.30 + 'px "IBM Plex Sans",sans-serif'; x.fillText(t.sub, w / 2, h * 0.78); }); });
      const st = {}, sl = {}, fz = {}, sc2 = {}; ORDER.forEach((n, i) => { const flat = n === 'slate' || n === 'shale'; const r = A.rock(K, SKIN[n], { size: 0.045, seed: i * 3 + 5, dim: flat ? [1, 0.8, 0.5] : [1, 0.85, 0.78], res: 256, detail: 34, layer: i }); r.rotation.z = i * 1.3; st[n] = r; sl[n] = A.slide(K, 0.031, n, i + 1, WIDE[n]); fz[n] = K.puffs(10, { spread: 0.012, rise: 0.022, size: 0.012, alpha: 0.75, life: 0.9, seed: i + 3 }); sc2[n] = K.rod([-0.014, 0, 0], [0.014, 0, 0.004], 0.0007, 'glow', { m: { color: '#F4F6F8' }, cast: false }); });
      const win = A.scope(K, { at: [0.470, 0.06, 0], h: 0.315, r: 0.150, n: 480, mm: 10, tilt: 0.38 }), bal = K.balance({ at: [0.300, -0.190, 0], rot: [0, 0, 0.0] }); bal.scale.setScalar(0.78);
      // the board where every clue keeps its count
      const bd = K.group({ at: [0.490, -0.205, 0] }), scr = K.screen(0.215, 0.135, { in: bd, at: [0, -0.0034, 0.070], rot: [Math.PI / 2 - 0.42, 0, 0], px: 900 }); K.box([0.227, 0.006, 0.146], 'plastic', { in: bd, at: [0, 0.0012, 0.0705], rot: [-0.42, 0, 0], m: { color: '#EDEAE1' }, bevel: 0.002 }); K.box([0.16, 0.05, 0.006], 'plastic', { in: bd, at: [0, 0.02, 0.003], m: { color: '#EDEAE1' } }); K.keep(scr, 0.19, 0.118, 0.01);
      return s => {
        const c = s.p.clue, w = hasClue(s.p, 'window'), ac = hasClue(s.p, 'acid'), nl = hasClue(s.p, 'nail'); ORDER.forEach(n => { const P = s.pos[n], r = by(n), q = st[n], t = !!s.tray[n], k = t && s.held !== n ? 0.62 : 1; q.scale.setScalar(k); q.position.set(P[0], P[1], P[2] + q.low * k); sl[n].visible = w; sl[n].scale.setScalar(k); sl[n].position.set(P[0] + 0.066 * k * (t ? 0.62 : 1), P[1] - (t ? 0.012 : 0.022), P[2]); sl[n].mat.U.light.value = s.p.light === 'crystal' ? 1 : 0; sl[n].mat.U.turn.value = sl[n].mat.U.turn.b0 == null ? (sl[n].mat.U.turn.b0 = sl[n].mat.U.turn.value) : sl[n].mat.U.turn.b0 + s.p.turn * Math.PI / 180; const top = P[2] + q.low * k * 1.55; fz[n].visible = ac && r.fizz; fz[n].position.set(P[0], P[1] - 0.006, top); fz[n].step(s.ta); sc2[n].visible = nl && r.nail !== false; sc2[n].position.set(P[0], P[1] - 0.036 * k, P[2] + q.low * k * 1.35); });
        const n = s.sel, key = n + '|' + w; if (win.key !== key) { win.key = key; if (w) { win.P.W = win.mat.U.W.value = WIDE[n]; win.q = A.slice(win.P, n, ORDER.indexOf(n) + 1); win.ruler(WIDE[n]); } else { win.P.clear(); win.q = { R: -1, Rb: -1, gap: 0, glue: 0, turn: 0 }; } win.print(w ? 'STONE ' + (ORDER.indexOf(n) + 1) + ', SAWN THIN' : 'WINDOW NOT IN USE', w ? 'this circle is ' + WIDE[n] + ' mm of it' : 'the clue today: ' + CLUE[c].short); } win.sync(Object.assign({}, win.q, { turn: win.q.turn + s.p.turn * Math.PI / 180, light: s.p.light === 'crystal' ? 1 : 0, hot: 20 }));
        const wt = hasClue(s.p, 'weight'); bal.show(wt ? by(n).density.toFixed(1) : '–', wt ? 'g / cm³' : '');
        scr.paint(JSON.stringify(s.scores) + c + s.counted, (x, W, H) => { x.fillStyle = '#0A1612'; x.fillRect(0, 0, W, H); x.textBaseline = 'middle'; x.fillStyle = '#CFE8DC'; x.font = '700 ' + H * 0.105 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'left'; x.fillText('IN THE RIGHT TRAY', W * 0.05, H * 0.10); const L = ['colour', 'weight', 'window', 'acid', 'window+acid', 'window+nail']; L.forEach((k, i) => { const y = H * (0.25 + i * 0.128), on = k === c; if (on) { x.fillStyle = 'rgba(255,211,107,.16)'; x.fillRect(0, y - H * 0.06, W, H * 0.12); } x.fillStyle = on ? '#FFD36B' : '#A9C6BA'; x.font = '600 ' + H * 0.10 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'left'; x.fillText(CLUE[k].short, W * 0.05, y); x.textAlign = 'right'; x.fillStyle = s.scores[k] == null ? '#54685F' : '#7CF0B0'; x.fillText(s.scores[k] == null ? '–' : s.scores[k] + ' of 9', W * 0.95, y); }); });
      };
    }, { radius: 0.8, focus: [0, 0, 0.1], frame: [[-0.535, -0.30, 0.0], [0.60, 0.05, 0.40]], view: { theta: -1.57, phi: 0.50 } });
    G.draw(g, S, sc, { bg: '#141A24' });
    const nar = g.w < K0.NARROW, LB = []; ORDER.forEach((n, i) => { const r = by(n), P = S.pos[n], bits = []; if (S.counted) { const ok = S.tray[n] === r.made; LB.push({ at: [P[0], P[1], P[2] + 0.045], text: (ok ? '✓ ' : '✗ ') + n, side: 't', colour: ok ? '#7CF0B0' : '#FF9A8A' }); return; } if (hasClue(p, 'weight')) bits.push(r.density.toFixed(1)); if (hasClue(p, 'acid') && r.fizz) bits.push('fizzes'); if (hasClue(p, 'nail') && r.nail !== false) bits.push('scratched'); LB.push({ at: [P[0], P[1], P[2] + 0.062], text: String(i + 1) + (bits.length ? ' · ' + bits.join(' · ') : ''), side: 't' }); });
    if (nar && hasClue(p, 'window')) LB.push({ at: [0.470, 0.02, 0.17], text: WIDE[S.sel] + ' mm wide', side: 'b' });
    if (!S.counted || !nar) G.labels(g, S, LB, { avoid: TRAYS.map(t => A.cardRect(S, 0.235, 0.05, [t.x, -0.305, 0.018])) }); ORDER.forEach(n => { const P = S.pos[n], q = G.at(S, [P[0], P[1], P[2] + 0.030]); if (!q.ok) return; if (S.sel === n) G.handle(g, S, [P[0], P[1], P[2] + 0.030], 'stone-' + n, { r: nar ? 14 : 27 }); else g.handle(q.x, q.y, nar ? 13 : 26, 'stone-' + n); });
    const k = placed(S), tried = Object.keys(S.scores).length;
    K0.header(g, S.counted ? (S.p.hand === 'lab' ? 'The best this clue can do' : 'Your trays') + ': ' + S.last + ' of 9 stones in the right tray, using ' + CLUE[p.clue].name : k ? k + ' of 9 stones placed, using only ' + CLUE[p.clue].name : 'Nine stones: how was each one made? The only clue you may use is ' + CLUE[p.clue].name,
      S.counted ? 'blind guessing would get about 3' + ' · now try another clue, and compare the counts' : 'drag each stone to a tray · its name stays hidden until all nine are placed' + (tried ? ' · ' + tried + ' clue' + (tried > 1 ? 's' : '') + ' tried' : ''));
  }

  /* ============================================================
     3 · PUSH FROM THE SIDE
     ============================================================ */
  const MROCK = { mudstone: 'mudstone', limestone: 'limestone', sandstone: 'sandstone' };
  const GRADE = { baked: 'baked, hard and even', unchanged: 'unchanged', slate: 'slate', schist: 'schist', gneiss: 'gneiss', marble: 'marble', quartzite: 'quartzite', melting: 'part melted' };
  const DOWN = 2.4, SQZ = 15, UP = 1.6, MYRS = 10;
  function metPhase(S) { const t = S.ta; return { down: clamp(t / DOWN, 0, 1), sq: clamp((t - DOWN) / SQZ, 0, 1), up: clamp((t - DOWN - SQZ) / UP, 0, 1), tap: clamp((t - DOWN - SQZ - UP) / 0.9, 0, 1), open: clamp((t - DOWN - SQZ - UP - 0.6) / 2.2, 0, 1), done: t > DOWN + SQZ + UP + 2.8 }; }
  const homeM = p => ({ depth: p.mdepth, extra: p.extra, squeeze: p.squeeze, angle: p.aim });
  function metSetup(S) { S.run = (S.run || 0) + 1; S.met = M1.met.start({ rock: S.p.rock }); S.hist = []; }
  function metStep(S, dt) { const F = metPhase(S); if (F.down < 1 || F.up > 0) return; M1.met.step(S.met, homeM(S.p), dt / SQZ * MYRS); const l = S.hist[S.hist.length - 1]; if (!l || S.ta - l[0] > 0.12) S.hist.push([S.ta, S.met.t, S.met.order, S.met.short, S.met.grain]); }
  const metEnd = p => { const k = JSON.stringify([p.rock, homeM(p)]); if (metEnd.k === k) return metEnd.v; const Q = M1.met.start({ rock: p.rock }); for (let i = 0; i < 100; i++) M1.met.step(Q, homeM(p), MYRS / 100); metEnd.k = k; return (metEnd.v = Q); };
  /* the window: each flake as the model turned it; the lighter grains lie between them */
  function metWindow(q, S) {
    const A = window.A3_7E, Q = S.met, mud = Q.rock === 'mudstone', key = S.run + '|' + Math.round(Q.order * 40) + '|' + Math.round(Q.grain * 60) + '|' + Q.grade + '|' + Math.round(Q.melt * 12); if (q.key === key || (q.at0 != null && S.ta > q.at0 && S.ta - q.at0 < 0.16)) return; q.key = key; q.at0 = S.ta; const P = q.P; P.clear(); P.W = q.mat.U.W.value = 10;
    const gn = Q.grade === 'gneiss' || Q.grade === 'melting', big = clamp(Q.grain, 0.05, 3), m = Math.round(clamp(mud ? 26 / Math.pow(1 + big * 3.0, 0.55) : 34 / Math.pow(1 + big * 5, 0.62), 8, 30)), pa = (Q.lie - 90) * Math.PI / 180, cp = Math.cos(pa), spn = Math.sin(pa);
    for (let a = 0; a < m; a++) for (let b = 0; b < m; b++) { const h = k => A.hash(a, b, 60 + k), x = ((b + 0.5 * (a % 2) + 0.7 * (h(1) - 0.5) + 0.25) / m - 0.5) * 11.6, y = ((a + 0.5 + 0.7 * (h(2) - 0.5)) / m - 0.5) * 11.6, i = (a * m + b) % Q.flakes.length, band = Math.sin((x * cp + y * spn) * 1.55 + 1.2 * A.noise(x * 0.35 + 9, y * 0.35, 5)) > 0.05; let kd, lg, an = h(4);
      if (mud) { const fl = gn ? (band ? h(6) < 0.88 : h(6) < 0.05) : h(6) < 0.80; kd = fl ? (Q.grade === 'unchanged' ? 7 : Q.grade === 'slate' || Q.grade === 'baked' ? (h(8) < 0.5 ? 7 : 8) : h(8) < 0.55 ? 8 : 3) : (h(8) < 0.6 ? 0 : 2); lg = fl ? 4.6 : 1 + 0.9 * Q.order; an = fl || Q.order > 0.5 ? Q.flakes[i] / 180 : an; if (Q.grade === 'schist' && h(9) > 0.985) { P.stamp(x, y, -0.62, 0, 1, 0.5, 10, 0.4, 3); continue; } }
      else { kd = Q.rock === 'limestone' ? (Q.grade === 'unchanged' && h(8) < 0.3 ? 11 : 6) : 0; lg = Q.rock === 'limestone' && kd === 11 ? 3 : 1 + 0.4 * (1 - Q.short); an = kd === 11 ? h(4) : an; }
      P.stamp(x, y, (h(3) - 0.5) * 0.10, an, lg, kd === 0 || kd === 6 ? 0.7 : 1, kd, h(7), 5); }
    q.sync({ R: Q.melt > 0.01 ? P.reach(1 - Q.melt) : 1e5, Rb: 1e5, gap: 0, hot: 20 + (Q.melt > 0.01 ? Q.T : 0), light: S.p.light === 'crystal' ? 1 : 0, turn: (mud && Q.order > 0.12 ? Math.PI / 4 - Q.lie * Math.PI / 180 : 0.4) + S.p.turn * Math.PI / 180 });
    const mm = mud ? (Q.grade === 'unchanged' || Q.grade === 'slate' ? 0.5 : Q.grade === 'baked' ? 2 : 10) : 10; S.winMM = mm; q.ruler(mm); q.print(Q.grade === 'unchanged' ? Q.rock.toUpperCase() : 'IT WAS ' + Q.rock.toUpperCase(), 'this circle is ' + mm + ' mm of it');
  }
  const BX = 0.0, BZ = 0.272, BR = 0.099, BD = 0.085, RR = 0.236, CX = -0.460, CH = 0.44, CZ = 0.012;
  const depZ = d => CZ + CH - 0.012 - d / 40 * (CH - 0.024);
  function drawMetamorphic(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, Q = S.met, F = metPhase(S);
    const sc = G.scene(S, 'met' + p.rock, K => {
      const T = K.T; K.lab({ w: 1.7, d: 0.95, top: 'slate', room: 0.75 });
      // a column of the crust, 40 km tall, with the block on its way down
      const col = K.group({ at: [CX, 0.02, 0] }); K.box([0.150, 0.11, 0.012], 'wood', { in: col, at: [0, 0, 0.006], bevel: 0.003 }); A.crustColumn(K, 0.118, 0.085, CH, { in: col, at: [0, 0, CZ] });
      A.card(K, 0.046, CH - 0.004, (x, w, h) => { x.fillStyle = '#17212E'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i <= 8; i++) { const y = h * (0.022 + i / 8 * 0.956); x.fillStyle = '#17212E'; x.font = '700 ' + w * 0.36 + 'px "IBM Plex Sans",sans-serif'; if (i % 2 === 0) x.fillText(i * 5 + (i ? '' : ' km'), w * 0.5, clamp(y, w * 0.2, h - w * 0.2), w * 0.8); x.fillRect(w * 0.86, y - 2, w * 0.14, 4); } }, { at: [CX - 0.090, -0.02, CZ + CH / 2], px: 200 });
      const mini = K.group({ at: [CX, -0.030, depZ(0)] }); K.box([0.026, 0.020, 0.020], 'stone', { in: mini, m: { color: '#C9BFA8' }, bevel: 0.002 }); const cage = K.cyl(0.0012, 1, 'chrome', { at: [CX, -0.030, 0.4], bevel: 0 }); K.rod([CX, 0.02, CH + 0.055], [CX, -0.030, CH + 0.055], 0.004, 'steel'); K.cyl(0.004, 0.05, 'steel', { at: [CX, 0.02, CH + 0.008] });
      // the press: a ring with degree marks, two rams that turn round it
      const ring = K.group({ at: [BX, 0.03, BZ] }); K.mesh(new T.TorusGeometry(RR, 0.014, 20, 120).rotateX(Math.PI / 2), 'castIron', { in: ring, m: { color: '#46505C', roughness: 0.45 } }); const tk = K.swarm(72, new T.BoxGeometry(0.0016, 0.002, 0.010), 'glow', { in: ring, m: { color: '#E8EDF4' }, cast: false }), qq = new T.Quaternion(), ay = new T.Vector3(0, 1, 0); for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; qq.setFromAxisAngle(ay, a); tk.at(i, Math.sin(a) * RR, -0.0142, Math.cos(a) * RR, i % 6 ? 0.55 : 1, qq); } tk.done();
      K.box([0.16, 0.14, 0.018], 'castIron', { at: [BX, 0.03, 0.009], bevel: 0.004 }); [-1, 1].forEach(q => K.rod([BX + q * 0.055, 0.03, 0.015], [BX + q * 0.105, 0.03, BZ - 0.21], 0.010, 'castIron')); K.contact(0.16, { at: [BX, 0.03, 0.0] });
      const arm = K.group({ at: [BX, 0.0, BZ] }), rams = [-1, 1].map(q => { const r = K.group({ in: arm, rot: [0, q > 0 ? Math.PI / 2 : -Math.PI / 2, 0] }); K.cyl(0.026, 0.050, 'steel', { in: r, at: [0, 0.02, RR - 0.052], m: { color: '#C79A3E', metalness: 0.6, roughness: 0.35 } }); const pis = K.group({ in: r }); K.cyl(0.0135, 0.075, 'chrome', { in: pis, at: [0, 0.0, 0.012] }); K.box([0.115, 0.070, 0.014], 'steel', { in: pis, at: [0, 0, 0.007], bevel: 0.003 }); return pis; });
      const block = A.squeezed(K, { at: [BX, 0.0, BZ], r: BR, d: BD, rock: p.rock }), arrows = [0, 1].map(() => K.arrow('#FF9A4A', 0.0052));
      const win = A.scope(K, { at: [0.455, 0.0, 0], h: 0.330, r: 0.140, n: 448, mm: 10 }), th = K.meter('BLOCK', { at: [0.325, -0.175, 0], w: 0.115, h: 0.068 }), tm = K.meter('TIME DOWN THERE', { at: [0.475, -0.175, 0], w: 0.130, h: 0.068 });
      const chis = K.group({ at: [BX, -0.01, BZ + 0.2] }); K.lathe([[0, 0], [0.0008, 0], [0.0062, 0.030], [0.0066, 0.034], [0.0066, 0.092], [0.0085, 0.096], [0.0085, 0.102], [0, 0.104]], 'steel', { in: chis, seg: 8 }).scale.set(1.5, 0.7, 1);
      return s => {
        const Q = s.met, F = metPhase(s), a = s.p.aim * Math.PI / 180, d = s.p.mdepth * F.down * (1 - F.up), push = s.p.squeeze === 'none' ? 0 : s.p.squeeze === 'gentle' ? 0.5 : 1, act = push * clamp(F.down * 3 - 2, 0, 1) * (F.up > 0 ? 0 : 1);
        block.show({ Q, F, t: s.ta }); mini.position.z = depZ(d); cage.position.z = depZ(d); cage.scale.z = Math.max(0.01, CH + 0.055 - depZ(d)); arm.rotation.y = -a; const face = block.rim(a), back = push ? 0.003 + (0.150 - face) * F.up : 0.030; rams.forEach(r => { r.position.z = face + back; });
        arrows.forEach((r, i) => { const q = i ? 1 : -1, u = [Math.cos(a) * q, Math.sin(a) * q], L0 = RR + 0.088, L1 = RR + 0.088 - 0.066 * act; r.visible = act > 0; if (act > 0) r.set([BX + u[0] * L0, -0.02, BZ + u[1] * L0], [BX + u[0] * L1, -0.02, BZ + u[1] * L1]); });
        metWindow(win, s); const Tn = F.down < 1 ? 15 + (homeT(s.p) - 15) * F.down : F.up > 0 ? lerp(homeT(s.p), 15, F.up) : homeT(s.p); th.show(Tn.toFixed(0), '°C', Tn > 600 ? '#FF7A4A' : Tn > 200 ? '#FFD36B' : '#7CF0B0', d.toFixed(0) + ' km down'); tm.show(Q.t.toFixed(1), 'million yr', '#8FD0FF', F.up > 0 ? 'lifted out' : '');
        const ta = s.p.tap * Math.PI / 180, ux = Math.cos(ta), uz = Math.sin(ta), rr = block.rim(ta), hit = F.tap > 0 && F.tap < 0.55 ? Math.abs(Math.sin(F.tap * 11)) : 0; chis.visible = F.up > 0.4 && F.open < 0.35; chis.position.set(BX + ux * (rr + 0.004 + 0.02 * hit), -0.028, BZ + uz * (rr + 0.004 + 0.02 * hit)); chis.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(ux, 0, uz));
      };
    }, { radius: 0.8, focus: [0, 0, 0.2], env: 0.66, key: 2.7, frame: [[-0.56, -0.17, 0.0], [0.585, -0.05, 0.515]], view: { theta: -1.57, phi: 0.20 } });
    G.draw(g, S, sc, { bg: '#141A24' });
    const nar = g.w < K0.NARROW, a = p.aim * Math.PI / 180, LB = [], d = p.mdepth * F.down * (1 - F.up); LB.push({ at: [CX + 0.014, -0.04, depZ(d)], text: d.toFixed(0) + ' km down', side: 'r', colour: '#FFC56B' });
    if (!nar) { if (F.up <= 0) LB.push({ at: [BX + BR * (-0.20 * Q.F[0] + 0.22 * Q.F[1]), -0.05, BZ + BR * (-0.20 * Q.F[2] + 0.22 * Q.F[3])], text: 'a ' + (p.rock === 'limestone' ? 'dark' : 'pale') + ' spot, round at the start', sub: 'now ' + (20 * Q.short).toFixed(0) + ' mm by ' + (20 * Q.long).toFixed(0) + ' mm', side: 2.3, r: 88 }); if (F.open >= 1) LB.push({ at: [BX, -0.06, BZ + 0.05], text: { sheets: 'it opens in sheets', bands: 'it breaks along its bands', poor: 'it splits badly', lumps: 'it breaks in lumps' }[Q.quality], side: 't', r: 60 }); }
    if (nar) LB.push({ at: [0.455, -0.02, 0.19], text: (S.winMM || 0.5) + ' mm wide', side: 'b' });
    G.labels(g, S, LB); G.handle(g, S, [CX, -0.045, depZ(p.mdepth)], 'mdepth'); if (p.squeeze !== 'none' && F.up <= 0) G.handle(g, S, [BX + Math.cos(a) * (RR + 0.012), -0.02, BZ + Math.sin(a) * (RR + 0.012)], 'aim');
    const T1 = homeT(p), gr = GRADE[Q.grade];
    K0.header(g, F.open > 0.6 ? { sheets: 'One tap, and it opens in flat sheets, lying across the push', bands: 'It breaks along pale and dark bands, lying across the push', poor: 'It splits badly: its flakes are only partly lined up', lumps: 'It breaks in lumps: nothing in it is lined up' }[Q.quality] + (Q.grade === 'melting' ? '. Part of it had melted' : '') : F.up > 0 ? 'Lifted out and cooled: now the chisel' : F.down < 1 ? 'Going down: a block of ' + p.rock + ' with a round spot in it' : Q.grade === 'melting' ? 'Too hot: at ' + T1.toFixed(0) + ' °C the block has begun to melt' : Q.t < 0.3 ? 'At ' + T1.toFixed(0) + ' °C, ' + p.mdepth + ' km down: solid, and ' + (p.squeeze === 'none' ? 'pressed evenly from every side' : 'pushed from two sides') : Q.grade === 'unchanged' && T1 < 260 ? 'At ' + T1.toFixed(0) + ' °C it is not hot enough: after ' + Q.t.toFixed(1) + ' million years nothing has changed' : p.rock === 'mudstone' ? (p.squeeze === 'none' ? 'Solid all the time: new crystals grow, but they point every way' : 'Solid all the time: its flakes are turning to lie across the push') : 'Solid all the time: its crystals rebuild, larger and locked together',
      'the old beds lie flat · ' + (p.squeeze === 'none' ? 'no sideways push' : p.squeeze + ' push, ' + p.aim + '° from the beds') + ' · ' + (F.down < 1 ? 'the ring holds a close-up of the block' : Q.t.toFixed(1) + ' million years of ' + MYRS));
  }
  const homeT = p => 15 + 25 * p.mdepth + p.extra;

  /* ============================================================
     2 · POUR, BURY, GLUE
     ============================================================ */
  const CUPS = { gravel: { name: 'gravel', loose: 'looseGravel', rock: 'conglomerate', mm: 40, c: '#D98A6A' }, sand: { name: 'sand', loose: 'looseSand', rock: 'sandstone', mm: 2, c: '#F0D28C' }, mud: { name: 'mud', loose: 'looseMud', rock: 'shale', mm: 0.05, c: '#A9A6B8' }, shells: { name: 'shells', loose: 'looseShells', rock: 'limestone', mm: 20, c: '#F6EAD6' } };
  const WATERS = { plain: { name: 'plain water', c: '#8CC4E4', kind: 0 }, lime: { name: 'lime-rich water', c: '#CFE3D2', kind: 6 }, silica: { name: 'silica-rich water', c: '#B9CDE8', kind: 0 }, iron: { name: 'iron-rich water', c: '#D8A47C', kind: 9 } };
  const cupsOf = p => [p.c1, p.c2, p.c3, p.c4].filter(c => c && c !== 'none');
  const POUR = 1.15, SINK = 2.2, AGE = 13, OUT = 2.6;                   // seconds of watching: one cup, the burial, the ages, the core sliding out
  function sedPhase(S) { const n = S.cups.length, t = S.ta, a = n * POUR, b = a + SINK, c = b + AGE; return { n, poured: clamp(t / POUR, 0, n), bury: clamp((t - a) / SINK, 0, 1), age: clamp((t - b) / AGE, 0, 1), out: clamp((t - c - 0.6) / OUT, 0, 1), rinse: clamp((t - c - 0.6 - OUT) / 1.8, 0, 1), done: t > c + 0.6 + OUT + 1.8 }; }
  const outML = C => C.out * Math.PI * 25, WHY = { packed: 'its flakes are packed tight', glue: 'new mineral glues its grains', neither: 'nothing holds its grains' };      // a tube 10 cm across
  const lookOf = S => clamp(Math.round(S.p.look), 1, Math.max(1, S.cups.length)) - 1;
  function sedSetup(S) { S.run = (S.run || 0) + 1; S.cups = cupsOf(S.p); S.sed = M1.sed.start(S.cups); S.myr = 0; S.hist = []; }
  function sedStep(S, dt) {
    const p = S.p, F = sedPhase(S), C = S.sed; if (F.out > 0) return; const depth = p.depth * F.bury;
    if (F.bury > 0) { const d = F.age > 0 ? p.ages * dt / AGE : 0.0; const step = Math.min(d, p.ages - S.myr); M1.sed.step(C, { depth, water: p.water }, Math.max(1e-5, step)); S.myr += Math.max(0, step); }
    const last = S.hist[S.hist.length - 1]; if (F.bury > 0 && (!last || S.ta - last[0] > 0.15)) S.hist.push([S.ta, S.myr, depth].concat(C.layers.map(l => l.gaps)));
  }
  const sedEnd = p => { const k = JSON.stringify([cupsOf(p), p.depth, p.water, p.ages]); if (sedEnd.k === k) return sedEnd.v; const C = M1.sed.start(cupsOf(p)); M1.sed.step(C, { depth: p.depth, water: p.water }, 1e-5); for (let i = 0; i < 60; i++) M1.sed.step(C, { depth: p.depth, water: p.water }, p.ages / 60); sedEnd.k = k; return (sedEnd.v = C.layers.map(l => ({ kind: l.kind, thick: l.thick, gaps: l.gaps, cement: l.cement, stands: l.stands, why: l.why }))); };
  /* the window on one layer: grains pressed closer as the gaps close, then new mineral growing out from every grain */
  function sedWindow(q, S, i) {
    const A = window.A3_7E, l = S.sed.layers[i]; if (!l) return; const kd = l.kind, tot = Math.round(clamp(100 * (l.glue + l.w) / l.thick, 2, 80) * 1.2) / 1.2, key = S.run + '|' + i + '|' + kd + '|' + Math.round(tot * 1.2);
    if (q.key !== key && S.ta - (q.at0 || -9) > 0.18 || q.lay !== S.run + '|' + i) { q.key = key; q.at0 = S.ta; q.lay = S.run + '|' + i; const P = q.P; P.clear(); P.W = q.mat.U.W.value = 10; const flat = clamp(1 - tot / 63, 0, 0.85), sq = 1 - 0.32 * clamp(1 - tot / 50, 0, 1);
      const put = (n, long, sq2, kindF, r, sd, lay) => { const m = Math.ceil(Math.sqrt(n)); for (let a = 0; a < m; a++) for (let b = 0; b < m; b++) { const h = k => A.hash(a, b, sd + k), x = ((b + 0.5 * (a % 2) + 0.30 * (h(1) - 0.5) + 0.25) / m - 0.5) * 11.4, y = ((a + 0.5 + 0.30 * (h(2) - 0.5)) / m - 0.5) * 11.4, rr = r * (0.72 + 0.55 * h(3)); P.stamp(x, y, -rr, lay ? lay(h(4)) : h(4), long * (0.8 + 0.5 * h(5)), sq2, kindF(h(6)), h(7), rr * 2.2); } };
      if (kd === 'sand') put(150, 1.15, 0.25, u => u < 0.72 ? 0 : u < 0.86 ? 1 : u < 0.97 ? 2 : 3, 0.48, 11); else if (kd === 'gravel') put(56, 1.35, 0.12, () => 12, 0.80, 21); else if (kd === 'mud') put(900, 5.5 - 0.5 * flat, 0.8, u => u < 0.9 ? 7 : 0, 0.15, 31, u => (u - 0.5) * (1 - flat * 0.92)); else put(90, 3.4, 0.05, u => u < 0.86 ? 11 : 6, 0.42, 41, u => (u - 0.5) * (0.9 - 0.5 * flat)); q.base = P.reach(1 - tot / 100); void sq; q.cem = -1; }
    const cem = clamp(l.cementNow / 100, 0, 1); if (q.cem !== cem) { q.cem = cem; q.top = cem > 0.004 ? q.P.reach(1 - tot / 100 * (1 - cem)) : q.base; }
    q.sync({ R: q.top, Rb: q.base, gap: 1, glue: l.glueOwn > 0.5 * l.glue ? (kd === 'shells' ? 6 : 0) : WATERS[S.p.water].kind, light: S.p.light === 'crystal' ? 1 : 0, hot: 20, turn: S.p.turn * Math.PI / 180 }); q.ruler(CUPS[kd].mm); q.print(CUPS[kd].name.toUpperCase() + ' · CUP ' + (i + 1), 'this circle is ' + CUPS[kd].mm + ' mm of it');
  }
  const TB = { x: 0.0, r: 0.054, h: 0.40, z0: 0.055 }, LZ = 0.082, CM = LZ / 10, SHX = -0.455, TRY = -0.20, TRX = -0.09;   // CM: metres of bench for each centimetre of layer
  const DISC = 0.0135;
  const SHELF = ['gravel', 'sand', 'mud', 'shells'];
  function drawSedimentary(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, C = S.sed, F = sedPhase(S), look = lookOf(S);
    const sc = G.scene(S, 'sed' + S.cups.join(), K => {
      const T = K.T; K.lab({ w: 1.7, d: 0.95 }); const base = K.group({ at: [TB.x, 0, 0] });
      // the tube in its press: base plate, two columns, a crosshead, a porous piston under kilometres of rock
      K.box([0.21, 0.17, 0.040], 'castIron', { in: base, at: [0, 0.01, 0.020], bevel: 0.006 }); K.cyl(TB.r + 0.012, 0.016, 'steel', { in: base, at: [0, 0, 0.040] }); [-1, 1].forEach(q => K.cyl(0.0065, 0.505, 'chrome', { in: base, at: [q * 0.088, 0.045, 0.038] })); K.box([0.225, 0.030, 0.022], 'castIron', { in: base, at: [0, 0.045, 0.545], bevel: 0.004 });
      const tube = K.group({ in: base }); K.lathe([[TB.r + 0.0045, TB.z0], [TB.r + 0.0045, TB.z0 + TB.h], [TB.r + 0.0005, TB.z0 + TB.h], [TB.r + 0.0005, TB.z0]], 'glass', { in: tube, order: 6, m: { opacity: 0.06 } }); const tape = K.screen(0.016, TB.h, { in: tube, at: [0, -TB.r - 0.006, TB.z0 + TB.h / 2], rot: [Math.PI / 2, 0, 0], px: 96, clear: true, lit: false, order: 7 });
      tape.paint('t', (x, w, h) => { x.fillStyle = 'rgba(250,250,244,.88)'; x.fillRect(0, 0, w, h); x.fillStyle = '#1B2430'; for (let i = 0; i <= 50; i++) { const y = h - i * CM / TB.h * h; if (y < 0) break; x.fillRect(0, y - 1.5, i % 5 ? w * 0.28 : w * 0.45, 3); if (i % 10 === 0 && i) { x.font = '700 38px "IBM Plex Sans",sans-serif'; x.textAlign = 'right'; x.textBaseline = 'middle'; x.fillText(String(i), w * 0.98, y); } } }); tape.position.x = TB.r * 0.72; tape.position.y = -TB.r * 0.76; tape.rotation.y = 0;
      const wat = K.cyl(TB.r - 0.0005, 1, 'liquid', { in: base, at: [0, 0, TB.z0], bevel: 0, order: 3, m: { color: WATERS.plain.c, opacity: 0.26 } });
      const drums = S.cups.map((c, i) => { const q = A.drum(K, CUPS[c].loose, TB.r - 0.002, LZ, { in: base, seed: i + 2, layer: i * 9 }), r = A.drum(K, CUPS[c].rock, TB.r - 0.002, LZ, { in: base, seed: i + 2, layer: i * 9 }); r.visible = false; return { q, r }; });
      const piston = K.group({ in: base }); K.cyl(TB.r - 0.0012, 0.008, 'steel', { in: piston, m: { roughness: 0.5 } }); const km = ['shale', 'sandstone', 'limestone', 'shale', 'sandstone', 'limestone'].map((t, i) => A.drum(K, t, TB.r - 0.004, DISC - 0.0006, { in: piston, at: [0, 0, 0.0085 + i * DISC], seed: 20 + i, layer: i * 5 }));
      // the cups on their shelf
      K.box([0.30, 0.10, 0.012], 'wood', { at: [SHX + 0.035, 0.06, 0.140], bevel: 0.002 }); [-1, 1].forEach(q => K.box([0.012, 0.09, 0.136], 'wood', { at: [SHX + 0.035 + q * 0.125, 0.06, 0.068], bevel: 0.002 })); const cups = {};
      SHELF.forEach((c, i) => { const at = i < 2 ? [SHX - 0.035 + i * 0.14, 0.055, 0.147] : [SHX - 0.035 + (i - 2) * 0.14, -0.045, 0]; const b = K.beaker(0.036, 0.095, { at }); A.drum(K, CUPS[c].loose, 0.0345, 0.060, { in: b, at: [0, 0, 0.0025], seed: 9 + i }); cups[c] = b; });
      const hand = K.beaker(0.036, 0.095, { at: [0, 0, 0] }), fall = K.swarm(260, 0.0026, 'matt', { seg: 7, m: { roughness: 0.9 } });
      // the water pressed out, and the bottle that feeds the gaps
      const jug = K.cylinderGrad(0.024, 0.20, { at: [TB.x + 0.135, 0.02, 0] }), spout = K.tube([[TB.x + TB.r + 0.004, 0, TB.z0 + TB.h - 0.012], [TB.x + 0.105, 0.012, TB.z0 + TB.h - 0.02], [TB.x + 0.132, 0.02, 0.34], [TB.x + 0.135, 0.02, 0.205]], 0.0034, 'glass', { m: { opacity: 0.22 }, order: 5 }); void spout;
      const bot = K.group({ at: [TB.x + 0.205, 0.05, 0] }), bl = K.vessel([[0, 0.002], [0.032, 0.002], [0.034, 0.008], [0.034, 0.085], [0.014, 0.108], [0.012, 0.128], [0.0135, 0.131]], { in: bot }); const lab2 = K.screen(0.050, 0.034, { in: bot, at: [0, -0.0362, 0.050], rot: [Math.PI / 2, 0, 0], px: 384, lit: false }); K.cable([[TB.x + 0.205, 0.05, 0.12], [TB.x + 0.19, 0.06, 0.16], [TB.x + 0.13, 0.08, 0.09], [TB.x + TB.r + 0.012, 0.02, 0.050]], '#9FC3D6', { r: 0.0028 });
      const win = A.scope(K, { at: [0.445, 0.0, 0], h: 0.315, r: 0.140, n: 448, mm: 10 }), gm = K.meter('GAPS LEFT', { at: [0.325, -0.175, 0], w: 0.115, h: 0.068 }), tm = K.meter('TIME BURIED', { at: [0.475, -0.175, 0], w: 0.130, h: 0.068 });
      // the tray the core slides on to
      const tray = K.group({ at: [TRX, TRY, 0] }); K.box([0.50, 0.150, 0.008], 'steel', { in: tray, at: [0, 0, 0.004], bevel: 0.002, m: { roughness: 0.42 } }); [-1, 1].forEach(q => { K.box([0.50, 0.006, 0.022], 'steel', { in: tray, at: [0, q * 0.075, 0.011], bevel: 0.002 }); K.box([0.006, 0.150, 0.022], 'steel', { in: tray, at: [q * 0.25, 0, 0.011], bevel: 0.002 }); });
      const core = K.group({ at: [TRX, TRY, 0] }), parts = S.cups.map((c, i) => { const g1 = K.group({ in: core }), rock = A.drum(K, CUPS[c].rock, TB.r - 0.002, LZ, { in: g1, seed: i + 2, layer: i * 9, rot: [0, Math.PI / 2, 0] }), solid = A.drum(K, CUPS[c].loose, TB.r - 0.002, LZ, { in: g1, seed: i + 2, layer: i * 9, rot: [0, Math.PI / 2, 0] });
        const pts = []; for (let k = 0; k <= 14; k++) { const u = k / 14; pts.push([0.098 * u * (1 + 0.0 * u), 0.034 * Math.pow(Math.cos(u * Math.PI / 2), 1.3)]); } pts.unshift([0, 0]); const heap = K.lathe([[0.0, 0.034]].concat(pts.slice(2)).reverse(), 'matt', { in: g1, m: { color: '#FFFFFF' } }); heap.visible = false; const hs = A.slab(K, CUPS[c].loose, 0.20, 0.20, { in: g1, disc: 1, res: 512, seed: i + 2, geo: (() => { const gg = new T.CircleGeometry(0.098, 64, 0, TAU), q = new T.PlaneGeometry(0.196, 0.196, 40, 40), P = q.attributes.position; for (let k = 0; k < P.count; k++) { let x = P.getX(k), y = P.getY(k); const mx = Math.max(Math.abs(x), Math.abs(y)), rr = Math.hypot(x, y) || 1, f = mx / rr; x *= f; y *= f; const u = Math.min(1, Math.hypot(x, y) / 0.098); P.setXYZ(k, x, y, 0.036 * Math.pow(Math.cos(u * Math.PI / 2), 1.25) + 0.0022 * (A.noise(x * 90, y * 90, i) - 0.5) * (1 - u)); } q.computeVertexNormals(); gg.dispose(); return q; })() }); g1.remove(heap); heap.geometry.dispose(); return { g1, rock, solid, hs }; });
      const can = K.group({ at: [TRX, TRY + 0.02, 0.27] }), rose = K.swarm(200, 0.0016, 'liquid', { seg: 6, m: { opacity: 0.8, color: '#CDE9F8' } }); K.lathe([[0, 0], [0.024, 0], [0.028, 0.004], [0.010, 0.022], [0.007, 0.03], [0, 0.03]], 'chrome', { in: can }); K.tube([[0, 0, 0.028], [0, 0.03, 0.055], [0, 0.10, 0.07]], 0.006, 'chrome', { in: can });
      return s => {
        const F = sedPhase(s), C = s.sed, w = WATERS[s.p.water], out = F.out, slid = out * out * (3 - 2 * out); let z = 0; const mv = (g, i) => 0;
        drums.forEach((d, i) => { const l = C.layers[i], k = clamp(F.poured - i, 0, 1), h = (l ? l.thick * CM : LZ) * k, hard = l && l.stands && F.age > 0.55; d.q.visible = k > 0.02 && out <= 0 && !hard; d.r.visible = k > 0.02 && out <= 0 && hard; [d.q, d.r].forEach(q => { q.position.z = TB.z0 + z; q.scale.z = Math.max(0.01, h / LZ); }); z += h; }); void mv;
        const zt = TB.z0 + z, up = TB.z0 + TB.h - 0.02; wat.visible = out <= 0; wat.scale.z = TB.h - 0.02; wat.material.color.set(F.bury > 0.5 ? w.c : WATERS.plain.c); wat.material.opacity = 0.24; tube.position.z = 0;
        piston.position.z = F.bury > 0 ? lerp(up + 0.06, zt, clamp(F.bury * 1.6, 0, 1)) : up + 0.06; piston.visible = F.bury > 0 && out < 1; const nk = s.p.depth * clamp(F.bury * 1.3 - 0.3, 0, 1); km.forEach((q, i) => { const f = clamp(nk - i, 0, 1); q.visible = f > 0.05; q.scale.z = Math.max(0.05, f); });
        // the cup being poured
        const ip = Math.min(F.n - 1, Math.floor(F.poured)), pouring = F.poured < F.n && s.ta > 0; hand.visible = pouring; const u = F.poured - ip, col = pouring ? CUPS[s.cups[ip]].c : '#FFFFFF'; if (pouring) { const lift = clamp(u * 5, 0, 1), tip = clamp((u - 0.15) * 4, 0, 1); hand.position.set(TB.x - 0.075 + 0.0 * lift, 0, TB.z0 + TB.h + 0.035 + 0.03 * lift); hand.rotation.set(0, tip * 1.9, 0); let n = 0; for (let i = 0; i < 260; i++) { const f = (A.hash(i, 1, 3) + s.ta * 1.9) % 1, zz = lerp(TB.z0 + TB.h + 0.05, TB.z0 + z, f); if (u < 0.18 || u > 0.97) continue; const a = A.hash(i, 2, 3) * TAU, rr = Math.sqrt(A.hash(i, 3, 3)) * TB.r * 0.75 * Math.min(1, f * 3); fall.at(n, TB.x + Math.cos(a) * rr, Math.sin(a) * rr, zz, s.cups[ip] === 'gravel' ? 1.9 : s.cups[ip] === 'mud' ? 0.45 : 1); fall.tint(n++, col); } fall.done(n); } else fall.done(0);
        SHELF.forEach((c, i) => { const h0 = i < 2 ? [SHX - 0.035 + i * 0.14, 0.055, 0.147] : [SHX - 0.035 + (i - 2) * 0.14, -0.045, 0], k = s.carry && s.carry.kind === c; cups[c].position.set(k ? s.carry.x : h0[0], k ? -0.05 : h0[1], k ? Math.max(0, s.carry.z - 0.04) : h0[2]); }); jug.fill(0.012 + 0.16 * clamp(outML(C) / 1500, 0, 1), '#8CC4E4', 0.5); bl.fill(0.082, w.c, s.p.water === 'plain' ? 0.30 : 0.62); lab2.paint(s.p.water, (x, W, H) => { x.fillStyle = '#F6F4EC'; x.fillRect(0, 0, W, H); x.fillStyle = '#1B2430'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * 0.30 + 'px "IBM Plex Sans",sans-serif'; const [a, b] = w.name.split(' '); x.fillText(a, W / 2, H * 0.33, W * 0.94); x.fillText(b, W / 2, H * 0.68); });
        // the core on its tray: what is rock stays a drum, what is not slumps when it is rinsed
        const Lc = C.layers.map(l => l.thick * CM), tot = Lc.reduce((a, b) => a + b, 0); let x0 = -tot / 2 - 0.0; core.visible = out > 0; core.position.set(lerp(TB.x - 0.0, TRX, slid), lerp(-0.02, TRY, slid), 0); parts.forEach((q, i) => { const l = C.layers[i], hh = Lc[i], gap = 0.02 * F.rinse, st = l.stands, sl = clamp(F.rinse * 1.5 - 0.15, 0, 1); q.g1.position.set(x0 + (i - (parts.length - 1) / 2) * gap, 0, 0.008); q.rock.visible = st; q.solid.visible = !st && sl < 0.98; q.hs.visible = !st && sl > 0.02; [q.rock, q.solid].forEach(d => { d.scale.set(1, 1, hh / LZ); d.position.set(0, 0, (TB.r - 0.002) * (st ? 1 : 1 - 0.75 * sl)); }); if (!st) { q.solid.scale.x = 1 - 0.75 * sl; } q.hs.position.set(hh / 2, 0, 0); q.hs.scale.set((0.55 + 0.45 * sl) * clamp(hh / 0.075, 0.6, 1.15), 0.62 + 0.20 * sl, 0.3 + 0.7 * sl); x0 += hh; });
        const wet = F.rinse > 0 && F.rinse < 1; can.visible = out > 0.5; let n2 = 0; if (wet) for (let i = 0; i < 200; i++) { const f = (A.hash(i, 5, 3) + s.ta * 2.2) % 1; rose.at(n2++, TRX + (A.hash(i, 6, 3) - 0.5) * (0.04 + 0.40 * f), TRY + 0.02 + (A.hash(i, 7, 3) - 0.5) * (0.03 + 0.07 * f), 0.27 - f * 0.22); } rose.done(n2);
        const lk = lookOf(s); if (F.poured > lk + 0.5) sedWindow(win, s, lk); else { win.P.clear(); win.lay = null; win.sync({ R: -1, gap: 1, light: s.p.light === 'crystal' ? 1 : 0 }); win.print('CUP ' + (lk + 1), 'not poured yet'); }
        const l = C.layers[lk]; gm.show(F.poured > lk + 0.9 && l ? l.gaps.toFixed(0) : '–', '%', '#8FD0FF', l ? 'of the ' + CUPS[l.kind].name : ''); tm.show(s.myr.toFixed(1), 'million yr', '#FFD36B', 'under ' + (s.p.depth * F.bury).toFixed(1) + ' km of rock');
      };
    }, { radius: 0.8, focus: [0, 0, 0.2], frame: [[-0.555, -0.17, 0.0], [0.575, -0.05, 0.52]], view: { theta: -1.57, phi: 0.30 } });
    G.draw(g, S, sc, { bg: '#141A24' });
    const nar = g.w < K0.NARROW, LB = []; let z = TB.z0; const wide = !nar;
    if (F.out <= 0) C.layers.forEach((l, i) => { const h = l.thick * CM * clamp(F.poured - i, 0, 1); if (F.poured > i + 0.6) LB.push({ at: [TB.x - TB.r, -0.01, z + h / 2], text: CUPS[l.kind].name + (F.bury > 0 ? '  ' + l.thick.toFixed(1) + ' cm' : ''), side: 'l', colour: CUPS[l.kind].c }); z += h; });
    else { const Lc = C.layers.map(l => l.thick * CM), tot = Lc.reduce((a, b) => a + b, 0); let x = TRX - tot / 2; C.layers.forEach((l, i) => { if (F.rinse > 0.75) LB.push({ at: [x + Lc[i] / 2 + (i - (Lc.length - 1) / 2) * 0.02, TRY - 0.03, l.stands ? 0.10 : 0.035], text: CUPS[l.kind].name + (l.stands ? ': rock' : ': loose'), side: 't', colour: CUPS[l.kind].c }); x += Lc[i]; }); }
    if (wide && F.out <= 0) SHELF.forEach((c, i) => LB.push({ at: i < 2 ? [SHX - 0.035 + i * 0.14, 0.055, 0.25] : [SHX - 0.035 + (i - 2) * 0.14, -0.06, 0.095], text: CUPS[c].name, side: 't' }));
    if (wide && F.bury > 0.6 && F.out <= 0 && p.depth > 0) LB.push({ at: [TB.x + TB.r, 0, z + 0.012 + DISC * 0.6 * p.depth], text: p.depth.toFixed(1) + ' km of rock above', sub: 'each disc stands for 1 km', side: 'r' });
    if (wide && F.age > 0.05 && F.out <= 0) LB.push({ at: [TB.x + 0.135, 0.02, 0.06], text: 'water squeezed out', sub: outML(C).toFixed(0) + ' mL', side: 'r' });
    if (nar) LB.push({ at: [0.445, -0.02, 0.18], text: CUPS[S.cups[look]].name + ', ' + CUPS[S.cups[look]].mm + ' mm wide', side: 'b' });
    G.labels(g, S, LB);
    if (true) { SHELF.forEach((c, i) => { const at = S.carry && S.carry.kind === c ? [S.carry.x, -0.08, S.carry.z] : i < 2 ? [SHX - 0.035 + i * 0.14, 0.02, 0.19] : [SHX - 0.035 + (i - 2) * 0.14, -0.08, 0.035]; G.handle(g, S, at, 'cup-' + c, { r: 11 }); }); if (F.out <= 0) G.handle(g, S, [TB.x, -0.02, F.bury > 0 ? z + 0.012 + DISC * p.depth : TB.z0 + TB.h + 0.075], 'bury'); }
    const st = C.layers.filter(l => l.stands), names = a => a.map(l => CUPS[l.kind].name).filter((v, i, q) => q.indexOf(v) === i).join(' and ');
    K0.header(g, F.rinse > 0.75 ? (st.length === C.layers.length ? 'Every layer stands: the whole core has turned to rock' : st.length ? 'The ' + names(st) + ' stands as rock; the ' + names(C.layers.filter(l => !l.stands)) + ' ' + (C.layers.filter(l => !l.stands).map(l => l.kind).filter((v, i, q) => q.indexOf(v) === i).some(k => k === 'shells') || C.layers.filter(l => !l.stands).map(l => l.kind).filter((v, i, q) => q.indexOf(v) === i).length > 1 ? 'fall' : 'falls') + ' apart' : 'Nothing stands: this core was never rock') : F.out > 0 ? 'The core slides out, and is rinsed once' : F.age > 0 ? 'Under ' + p.depth.toFixed(1) + ' km of rock: ' + CUPS[C.layers[look].kind].name + ' has ' + C.layers[look].gaps.toFixed(0) + ' % gaps left' : F.bury > 0 ? 'Going down: the weight of the rock above squeezes the water out' : F.poured > 0 ? 'Pouring cup ' + Math.min(F.n, Math.floor(F.poured) + 1) + ' of ' + F.n + ': the first one poured lies at the bottom' : 'An empty tube of sea water, and ' + F.n + (F.n > 1 ? ' cups' : ' cup') + ' to pour',
      S.myr.toFixed(1) + ' million years of ' + p.ages + ' · ' + WATERS[p.water].name + ' in the gaps · rock at ' + (15 + 25 * p.depth).toFixed(0) + ' °C');
  }

  /* ============================================================
     5 · ONE CRYSTAL, TWO ENGINES
     ============================================================ */
  const CUTT = 3, WLDEND = 200;                                      // million years before the change; the length of a run
  const HOMES = { peak: 'on a peak', river: 'in a river', beach: 'on a beach', shelf: 'on the sea shelf', 'deep sea floor': 'on the deep sea floor', buried: 'buried', squeezed: 'squeezed deep down', melted: 'melted', 'set underground': 'set underground', lava: 'poured out as lava', 'scraped on to land': 'scraped on to land' };
  const PACE = { rock: 9, river: 0.9, beach: 0.5, drift: 0.8, shelf: 9, floor: 1.0, wedge: 1.2, slab: 1.1, melt: 0.7 };
  const cutOn = (p, t) => p.cut !== 'none' && t >= CUTT, driveOf = (p, t) => ({ heat: p.cut === 'heat' && t >= CUTT ? 0 : p.heat, sun: p.cut === 'sun' && t >= CUTT ? 0 : p.sun });
  function wldSetup(S) { S.run = (S.run || 0) + 1; S.wld = M1.wld.start({ x: S.p.px, z: S.p.pz }); M1.wld.step(S.wld, driveOf(S.p, 0), 1e-6); S.pace = 1; S.path = [[S.wld.c.x, S.wld.c.below]]; S.hist = [[0, S.wld.mean, 0, S.p.pz]]; S.wt = 0; }
  function wldStep(S, dt) {
    if (S.ta < 1.4) return; const W = S.wld, p = S.p; if (W.t >= WLDEND) { S.wt += dt; return; } const want = W.stuck || (W.c.mode === 'slab' && !W.heat) ? 11 : PACE[W.c.mode] || 4; S.pace += (want - S.pace) * Math.min(1, dt * 2.5); S.wt += dt; let left = Math.min(S.pace * dt, WLDEND - W.t);
    while (left > 1e-9) { const d = Math.min(left, 0.25); M1.wld.step(W, driveOf(p, W.t), d); left -= d; } const L = S.path[S.path.length - 1]; if (Math.hypot(W.c.x - L[0], (W.c.below - L[1]) * 2) > 2.5) S.path.push([W.c.x, W.c.below]); if (S.path.length > 900) S.path.splice(0, 300);
    const h = S.hist[S.hist.length - 1]; if (W.t - h[0] > 0.8) S.hist.push([W.t, W.mean, W.meanWear, W.c.below]);
  }
  const wldEnd = p => { const k = JSON.stringify([p.px, p.pz, p.heat, p.sun, p.cut]); if (wldEnd.k === k) return wldEnd.v; const W = M1.wld.start({ x: p.px, z: p.pz }), h0 = W.mean; let t = 0; while (t < CUTT + 100) { M1.wld.step(W, driveOf(p, t + 1e-6), 1); t += 1; } wldEnd.k = k; return (wldEnd.v = { h0, h: W.mean, stuck: W.stuck, mode: W.c.mode, homes: W.passport.map(q => q.home) }); };
  const EB = { w: 1.62, d: 0.62, ex: 9, deep: 120 }, SUNP = [-0.62, 0.05], HT = [-0.865, -0.33, -0.30, 0.24], PAY = { sun: '#FFD34D', heat: '#FF6B4A' };
  function drawEnergy(S, g) {
    S.narrow = g.w < kit().NARROW; const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, W = S.wld, D = driveOf(p, W.t), sunZ = v => 0.13 + 0.17 * v / 150;
    const sc = G.scene(S, 'energy', K => {
      const T = K.T, B = window.A3_7E, sky = K.sky({ elevation: 40, azimuth: 215, clouds: 0, haze: 0.5 }), back = B.backdrop(K), E = A.slice600(K, EB); void back;
      // the marked crystal: a red garnet that shines, its halo, and the path it has taken
      const gem = K.group(), gg = new T.OctahedronGeometry(0.0155, 0); K.mesh(gg, 'gloss', { in: gem, m: { color: '#FF1F3A', emissive: '#FF1030', emissiveIntensity: 0.9, roughness: 0.1, flatShading: true } }); const halo = K.glow('#FF5A6A', 0.10, { in: gem, alpha: 0.85 }); const path = Array.from({ length: 4 }, () => K.track(900, '#FFD9DE', { alpha: 0.95 }));
      const cl = B.cloud(K, { at: [E.X(110), 0.0, 0.115], size: [0.62, 0.52, 0.13], ns: 0.26, dens: 34, u: { amt: 1 }, shape: 'vec2 q = p.xy / (sz.xy * 0.5); float r = 1.0 - dot(q, q); if (r <= 0.0 || amt < 0.02) return 0.0; return min(1.0, r * 1.6) * (0.30 + 0.75 * amt) * smoothstep(0.0, 0.02, p.z) * smoothstep(1.0, 0.25, p.z / (sz.z * (0.35 + 0.65 * r)));' }), rain = B.rain(K, 320, { at: [E.X(110), 0], w: 0.40, d: 0.42, z1: 0.14, z0: 0.0, len: 0.022, r: 0.0008, alpha: 0.7 });
      const halo2 = (() => { const h = new T.Sprite(new T.SpriteMaterial({ map: K.tex.puff(), color: '#FFE9AE', transparent: true, depthWrite: false })); h.scale.setScalar(0.24); h.renderOrder = 1; K.root.add(h); return h; })(), disc = K.sphere(0.034, 'glow', { m: { color: '#FFF6D8' }, cast: false });
      const lift = [60, 100, 145].map(x => ({ x, a: K.arrow('#FF5A3A', 0.0055) })), wear = [72, 128, 190].map(x => ({ x, a: K.arrow('#FFD34D', 0.0045) })), plate = K.arrow('#FFFFFF', 0.0042), erup = K.puffs(18, { at: [E.X(100), 0.02, 0.05], spread: 0.014, rise: 0.12, size: 0.05, alpha: 0.42, life: 3.2, color: '#D8D2CC' });
      // the passport: every home the crystal has had, stamped with what paid for the move
      const pw = 1.62, phh = 0.165, pass = K.group({ at: [0, -EB.d / 2 - 0.02, -EB.deep * E.s - 0.10] }); K.box([pw, 0.006, phh], 'plastic', { in: pass, m: { color: '#EFE8D6', roughness: 0.8 }, bevel: 0.002 }); const ps = K.screen(pw, phh, { in: pass, at: [0, -0.0036, 0], rot: [Math.PI / 2, 0, 0], px: 2600, lit: true });
      // the lever for the Earth's own heat
      K.cyl(0.0125, HT[3] + 0.02, 'glass', { at: [HT[0], HT[1], HT[2] - 0.01], bevel: 0.004, order: 5, m: { opacity: 0.22 } }); K.sphere(0.021, 'gloss', { at: [HT[0], HT[1], HT[2] - 0.018], m: { color: '#FF5A2E', emissive: '#FF3A10', emissiveIntensity: 0.6 } }); const hc = K.cyl(0.0075, 1, 'gloss', { at: [HT[0], HT[1], HT[2] - 0.01], bevel: 0, m: { color: '#FF5A2E', emissive: '#FF3A10', emissiveIntensity: 0.6 } });
      let lt = 0;
      return s => {
        const W = s.wld, D = driveOf(s.p, W.t), c = W.c, dt = Math.max(0, s.ta - lt); lt = s.ta; W.heat = D.heat / 100; W.sun = D.sun / 100; E.show(W, s.ta, dt);
        const el = D.sun <= 0 ? -8 : 12 + 32 * D.sun / 150, li = 0.25 + 0.75 * clamp((el + 6) / 26, 0, 1); sky.sun(el, 215); back.set(clamp((el + 7) / 30, 0, 1)); K.sc.scene.environmentIntensity = Math.max(0.34, K.sc.scene.environmentIntensity * 1); const sz = sunZ(s.p.sun); halo2.position.set(SUNP[0], SUNP[1], sz); disc.position.set(SUNP[0], SUNP[1], sz); disc.visible = halo2.visible = D.sun > 0; halo2.material.opacity = 0.3 + 0.6 * D.sun / 150;
        const am = clamp(D.sun / 100, 0, 1.2); cl.visible = am > 0.02; cl.u.amt = am * 0.9; cl.sunTo(sky.dir); cl.u.lit.setRGB(li, li, li); cl.u.shd.setRGB(0.55 * li, 0.61 * li, 0.70 * li); cl.drift(s.ta * 0.02, 0, 0); rain.step(s.ta, am * 0.85, 0.35, 0.05); erup.emit = D.heat > 0 ? 0.35 + 0.65 * Math.min(1, D.heat / 100) : 0; erup.position.z = E.top(W)(100); erup.step(s.ta);
        const yF = -EB.d / 2 - 0.016, z = E.Zof(W, c.x, c.below); gem.position.set(E.X(c.x), yF, z + (c.below < 0.05 ? 0.010 : 0)); gem.rotation.set(s.ta * 0.9, s.ta * 1.3, 0); halo.material.opacity = 0.7 + 0.3 * Math.sin(s.ta * 4); const pts = s.path.map(q => [E.X(q[0]), yF + 0.006, E.Zof(W, q[0], q[1])]); path.forEach((q, i) => q.set(pts.map(r => [r[0] + (i % 2) * 0.0012, r[1], r[2] + (i > 1 ? 0.0012 : 0)])));
        const tm = E.top(W); lift.forEach(q => { const u = W.lift[Math.round(q.x / 5)] || 0, l = clamp(u / 550, 0, 1.6) * 0.075; q.a.visible = l > 0.004; if (q.a.visible) q.a.set([E.X(q.x), yF, tm(q.x) - 0.018 - l], [E.X(q.x), yF, tm(q.x) - 0.018]); }); wear.forEach(q => { const u = W.wear[Math.round(q.x / 5)] || 0, l = clamp(u / 350, 0, 1.6) * 0.055; q.a.visible = l > 0.004; const s1 = q.x < 100 ? -1 : 1; if (q.a.visible) { const x1 = E.X(q.x) + s1 * l * 1.2; q.a.set([E.X(q.x), yF, tm(q.x) + 0.022], [x1, yF, tm(q.x + s1 * l * 1.2 / E.s) + 0.016]); } });
        hc.scale.z = Math.max(0.004, 0.010 + HT[3] * D.heat / 200); const v = D.heat / 100; plate.visible = v > 0.02; if (v > 0.02) plate.set([E.X(560), yF, -0.100], [E.X(560) - 0.10 * v, yF, -0.100]);
        const P = W.passport; const few = s.narrow; ps.paint(s.run + '|' + P.length + few, (x, w, h) => { x.fillStyle = '#EFE8D6'; x.fillRect(0, 0, w, h); x.fillStyle = '#5A4630'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = '700 ' + h * 0.15 + 'px "IBM Plex Sans",sans-serif'; if (!few) x.fillText('THE CRYSTAL’S PASSPORT', h * 0.12, h * 0.12); x.textAlign = 'right'; x.font = '600 ' + h * (few ? 0.22 : 0.135) + 'px "IBM Plex Sans",sans-serif'; x.fillText(few ? 'yellow: moved by the Sun · red: moved by inside heat' : 'yellow stamp: moved by the Sun’s energy · red stamp: moved by heat from inside the Earth', w - h * 0.12, h * 0.12, w - h * 0.3); const n = few ? 4 : 8, L = P.slice(-n), cw = (w - h * 0.2) / n; L.forEach((q, i) => { const X = h * 0.1 + i * cw, c = q.paidBy ? PAY[q.paidBy] : '#C9BFA8'; x.fillStyle = c; x.globalAlpha = 0.92; x.beginPath(); x.roundRect(X + 6, h * 0.24, cw - 12, h * 0.68, 18); x.fill(); x.globalAlpha = 1; x.strokeStyle = 'rgba(60,40,20,.55)'; x.lineWidth = 4; x.setLineDash([12, 8]); x.beginPath(); x.roundRect(X + 14, h * 0.28, cw - 28, h * 0.60, 12); x.stroke(); x.setLineDash([]); x.fillStyle = '#23180C'; x.textAlign = 'center'; x.font = '700 ' + h * (few ? 0.27 : 0.165) + 'px "IBM Plex Sans",sans-serif'; const W2 = HOMES[q.home].split(' '); let a = '', b = ''; W2.forEach(t => { if (!b && x.measureText(a + ' ' + t).width < cw - 50) a = (a + ' ' + t).trim(); else b = (b + ' ' + t).trim(); }); x.fillText(a, X + cw / 2, h * (b ? (few ? 0.45 : 0.40) : few ? 0.58 : 0.48), cw - 40); if (b) x.fillText(b, X + cw / 2, h * (few ? 0.73 : 0.57), cw - 40); if (few) return; x.font = '600 ' + h * 0.14 + 'px "IBM Plex Mono",monospace'; x.fillText(i === 0 && P.length <= n ? 'start' : q.t.toFixed(q.t < 10 ? 1 : 0) + ' Myr', X + cw / 2, h * 0.76); }); });
      };
    }, { radius: 1.1, focus: [0, 0, 0], frame: [[-0.85, -0.31, -0.50], [0.81, 0.10, 0.30]], view: { theta: -1.57, phi: 0.20 }, frameN: [[-0.87, -0.31, -0.52], [0.81, 0.0, 0.28]] });
    G.draw(g, S, sc, {});
    const nar = g.w < K0.NARROW, s = EB.w / 600, X = km => (km / 600 - 0.5) * EB.w, zt = km => { const f = clamp(km / 5, 0, 119.99), i = Math.floor(f); return lerp(W.h[i], W.h[i + 1], f - i) / 1000 * s * EB.ex; }, yF = -EB.d / 2 - 0.016, LB = [], c = W.c;
    if (!nar) LB.push({ at: [HT[0], HT[1], HT[2] - 0.02], text: 'inside heat', side: 'b' });
    LB.push({ at: [X(c.x), yF, zt(c.x) - c.below * s], text: 'the marked crystal', sub: nar ? null : HOMES[c.home] || '', side: c.below > 40 ? 'r' : 't', colour: '#FFB3BD', r: 8 });
    if (!nar) { LB.push({ at: [X(100), yF, -0.028 + zt(100) - 0.02], text: D.heat > 0 ? 'lifted ' + W.meanLift.toFixed(2) + ' mm a year' : 'nothing lifts it now', side: 'l', colour: '#FF9A84', r: 40 }, { at: [X(190), yF, zt(190) + 0.02], text: D.sun > 0 ? 'worn ' + W.meanWear.toFixed(2) + ' mm a year' : 'no rain: nothing wears it', side: 't', colour: '#FFE08A' }, { at: [X(540), yF, -0.115], text: D.heat > 0 ? 'the sea floor slides under the land' : 'the sea floor has stopped', sub: D.heat > 0 ? (5 * D.heat / 100).toFixed(0) + ' cm a year' : null, side: 'b' }, { at: [X(100), yF, -7.5 * s + zt(100)], text: D.heat > 0 ? 'melted rock' : 'the melt has set', side: 'r', colour: '#FFC08A', r: 34 }); }
    G.labels(g, S, LB); if (p.cut !== 'sun' || W.t < CUTT) G.handle(g, S, [SUNP[0], SUNP[1], sunZ(p.sun)], 'sunE', { r: 17 }); G.handle(g, S, [X(c.x), yF, zt(c.x) - c.below * s], 'gem', { r: 15 }); if (p.cut !== 'heat' || W.t < CUTT) G.handle(g, S, [HT[0], HT[1], HT[2] + HT[3] * p.heat / 200], 'heatE', { r: 13 });
    const cutS = p.cut === 'heat' ? 'heat from inside the Earth' : 'the Sun', off = cutOn(p, W.t), h0 = S.hist[0][1];
    K0.header(g, W.t < 0.05 ? 'One red crystal, ' + HOMES[c.home] + ': where will it be in 200 million years?' : off && W.t < CUTT + 4 ? 'Now ' + cutS + ' is switched off' : off && p.cut === 'heat' ? 'With no heat from inside, nothing lifts the land: its mean height has gone from ' + h0.toFixed(0) + ' m to ' + W.mean.toFixed(0) + ' m' : off ? 'With no Sun there is no rain and no river: nothing wears down, and the crystal is ' + HOMES[c.home] : 'After ' + W.t.toFixed(W.t < 10 ? 1 : 0) + ' million years the crystal is ' + HOMES[c.home],
      (nar ? 'heights drawn 9 times too tall · ' : '') + W.t.toFixed(0) + ' of 200 million years · mean height of the land ' + W.mean.toFixed(0) + ' m · ' + S.pace.toFixed(S.pace < 3 ? 1 : 0) + ' million years pass each second · land and sea floor drawn 9 times too tall');
  }

  /* ============================================================
     THE LAB — set-ups, the clock, the hands
     ============================================================ */
  const SETUPS = [
    { value: 'igneous', label: 'One melt, two homes', teaches: ['E1.1'] },
    { value: 'sedimentary', label: 'Pour, bury, glue', teaches: ['E1.2'] },
    { value: 'metamorphic', label: 'Push from the side', teaches: ['E1.3'] },
    { value: 'identify', label: 'Nine stones, one clue', teaches: ['E1.4'] },
    { value: 'energy', label: 'One crystal, two engines', teaches: ['E1.5'] }
  ];
  const BASE = {
    setup: 'igneous', light: 'crystal', turn: 0,
    melt: 'pale', medium: 'air', dA: 0, tA: 5, dB: 6, tB: 1000, lift: 0,
    c1: 'sand', c2: 'mud', c3: 'sand', c4: 'mud', depth: 2, water: 'plain', ages: 10, look: 1,
    rock: 'mudstone', mdepth: 12, extra: 0, squeeze: 'strong', aim: 0, tap: 90,
    clue: 'colour', hand: 'me',
    px: 100, pz: 0, heat: 100, sun: 100, cut: 'heat'
  };
  const preset = o => Object.assign({}, BASE, o);
  const START = { igneous: igSetup, sedimentary: sedSetup, metamorphic: metSetup, identify: idnSetup, energy: wldSetup }, STEP = { igneous: igStep, sedimentary: sedStep, metamorphic: metStep, identify: idnStep, energy: wldStep };
  function setup(S) { if (!S.cam) S.cam = Camera({ theta: -1.57, phi: 0.2, dist: 2, fov: 0.62 }); S.ta = 0; S.carry = null; START[S.p.setup](S); }
  function step(S, dt) { S.ta += dt; STEP[S.p.setup](S, dt); }
  function drawStage(S, g) { ({ igneous: drawIgneous, sedimentary: drawSedimentary, metamorphic: drawMetamorphic, identify: drawIdentify, energy: drawEnergy })[S.p.setup](S, g); }

  /* where a finger is, on a line in the scene (0…1), or on a flat plane of it */
  function along(S, a, b, e) { const G = window.GL3, p = G.at(S, a), q = G.at(S, b), dx = q.x - p.x, dy = q.y - p.y; return clamp(((e.x - p.x) * dx + (e.y - p.y) * dy) / Math.max(1, dx * dx + dy * dy), 0, 1); }
  function onPlane(S, o, u, v, e) { const G = window.GL3; let a = 0, b = 0; for (let k = 0; k < 6; k++) { const P = (x, y) => G.at(S, [0, 1, 2].map(i => o[i] + u[i] * x + v[i] * y)), p = P(a, b), q = P(a + 0.01, b), r = P(a, b + 0.01), A = (q.x - p.x) / 0.01, B = (r.x - p.x) / 0.01, C = (q.y - p.y) / 0.01, D = (r.y - p.y) / 0.01, det = A * D - B * C || 1, X = e.x - p.x, Y = e.y - p.y; a += clamp((X * D - Y * B) / det, -1, 1); b += clamp((A * Y - C * X) / det, -1, 1); } return [a, b]; }
  function onDrag(S, e) {
    const p = S.p, id = e.id;
    if (id === 'deepA' || id === 'deepB') { if (e.phase !== 'move') return; const k = id.slice(4), x = ((k === 'A' ? 0.27 : 0.73) - 0.5) * CR.w, v = Math.round(along(S, [x, -CR.d / 2, batchZ(0)], [x, -CR.d / 2, batchZ(10)], e) * 20) / 2; if (v !== p['d' + k]) p['d' + k] = v; return; }
    if (id.startsWith('cup-')) {
      const kind = id.slice(4), at = onPlane(S, [0, -0.05, 0], [1, 0, 0], [0, 0, 1], e); if (e.phase !== 'end') { S.carry = { kind, x: at[0], z: at[1] }; return; }
      const near = S.carry && Math.abs(S.carry.x - TB.x) < 0.14; S.carry = null; if (!near) return; let L = cupsOf(p); if (L.length >= 4) L = []; const n = L.length; L.push(kind); ['c1', 'c2', 'c3', 'c4'].forEach((c, i) => { p[c] = L[i] || 'none'; }); p.look = Math.min(p.look, L.length); sedSetup(S); S.ta = n * POUR; return;
    }
    if (id === 'bury') { if (e.phase === 'start') { S.v0 = p.depth; S.pull = 0; return; } if (e.phase !== 'move') return; S.pull += e.dy; const v = clamp(Math.round((S.v0 + S.pull * 0.03) * 2) / 2, 0, 6); if (v !== p.depth) { p.depth = v; sedSetup(S); S.ta = S.cups.length * POUR; } return; }
    if (id === 'mdepth') { if (e.phase !== 'move') return; const v = Math.round(along(S, [CX, -0.045, depZ(0)], [CX, -0.045, depZ(40)], e) * 40); if (v !== p.mdepth) { p.mdepth = v; setup(S); } return; }
    if (id === 'aim') { if (e.phase !== 'move') return; const c = window.GL3.at(S, [BX, -0.02, BZ]), v = clamp(Math.round(Math.atan2(c.y - e.y, e.x - c.x) * 180 / Math.PI / 5) * 5, 0, 90); if (v !== p.aim) { p.aim = v; setup(S); } return; }
    if (id.startsWith('stone-')) {
      const n = id.slice(6); S.sel = n; if (e.phase === 'start') { S.held = n; S.drag0 = 0; return; } const at = onPlane(S, [0, 0, 0.075], [1, 0, 0], [0, 1, 0], e);
      if (e.phase === 'move') { S.held = n; S.drag0 += Math.abs(e.dx) + Math.abs(e.dy); if (S.drag0 > 5) S.pos[n] = [clamp(at[0], -0.56, 0.24), clamp(at[1], -0.30, 0.24), 0.075]; return; }
      S.held = null; if ((S.drag0 || 0) <= 5) return; const P = S.pos[n], t = P[1] < -0.115 ? TRAYS.find(q => Math.abs(P[0] - q.x) < 0.13) : null; if (t) S.tray[n] = t.v; else delete S.tray[n]; S.counted = false; S.cT = 0; return;
    }
    if (id === 'sunE') { if (e.phase !== 'move') return; const z = v => [SUNP[0], SUNP[1], 0.13 + 0.17 * v / 150]; p.sun = Math.round(along(S, z(0), z(150), e) * 30) * 5; return; }
    if (id === 'heatE') { if (e.phase !== 'move') return; p.heat = Math.round(along(S, [HT[0], HT[1], HT[2]], [HT[0], HT[1], HT[2] + HT[3]], e) * 20) * 10; return; }
    if (id === 'gem') { if (e.phase !== 'move' && e.phase !== 'end') return; const yF = -EB.d / 2 - 0.016, s = EB.w / 600, at = onPlane(S, [0, yF, 0], [1, 0, 0], [0, 0, 1], e), km = clamp(Math.round((at[0] / EB.w + 0.5) * 120) * 5, 100, 590), h = M1.wld.base(km) / 1000 * s * EB.ex, dp = clamp(Math.round((h - at[1]) / s), 0, 40), z = dp < 4 ? 0 : dp; if (km !== p.px || z !== p.pz) { p.px = km; p.pz = z; setup(S); } }
  }
  function onPointer(S, x, y, down, type) { if (type === 'pointerdown' && kit()) kit().chipHit(S, x, y); }

  /* ============================================================
     THE GRAPHS
     ============================================================ */
  const CA = '#8FD0FF', CB = '#FFC56B', TT = [[0, '1 s'], [1.78, '1 min'], [3.556, '1 h'], [4.94, '1 day'], [6.42, '1 month'], [7.5, '1 yr'], [9.5, '100 yr'], [11.5, '10,000 yr']];
  const STC = ['#F0D28C', '#A9B8E8', '#E8A07C', '#8FE0B8'];
  function plot1(S, g) {
    const p = S.p, K = kit();
    if (p.setup === 'igneous') {
      const H = S.hist.filter(q => q[0] > 0.5), Kk = K.plotKey(g, [{ c: CA, label: 'middle of A' }, { c: CB, label: 'middle of B' }], 'each step of time is far longer than the last'), top = p.melt === 'pale' ? 900 : 1250, P = g.Plot({ xmin: 0, xmax: 12, ymin: 0, ymax: top, pad: { t: Kk.t }, xticks: TT.filter((q, i) => g.w > 420 || i % 2 === 0).map(q => q[0]), xfmt: v => (TT.find(q => q[0] === v) || [0, ''])[1], xlabel: '', ylabel: 'temperature, °C', yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(H.map(q => [Math.log10(q[0]), q[3]]), CA, 2.4); P.line(H.map(q => [Math.log10(q[0]), q[4]]), CB, 2.4); [['A', CA], ['B', CB]].forEach(([k, c], i) => { if (S.setT[k]) { P.vline(Math.log10(Math.max(1, S.setT[k])), c, [3, 3]); P.tag(Math.log10(Math.max(1, S.setT[k])), top * (0.12 + 0.1 * i), k + ' has set', c, 'right', 0); } }); }); Kk.draw(P); return;
    }
    if (p.setup === 'sedimentary') {
      const H = S.hist, Kk = K.plotKey(g, S.cups.map((c, i) => ({ c: STC[i], label: 'cup ' + (i + 1) + ', ' + CUPS[c].name + (i === lookOf(S) ? ' (in the window)' : '') }))), P = g.Plot({ xmin: 0, xmax: p.ages, ymin: 0, ymax: 70, pad: { t: Kk.t }, xlabel: 'million years buried', ylabel: 'gaps left, %', xfmt: v => +v.toFixed(1) + '', yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => S.cups.forEach((c, i) => P.line(H.map(q => [q[1], q[3 + i]]), STC[i], i === lookOf(S) ? 3.6 : 2, i > 1 && c === S.cups[i - 2] ? [6, 4] : null))); Kk.draw(P); return;
    }
    if (p.setup === 'metamorphic') {
      const H = S.hist, Kk = K.plotKey(g, [{ c: '#8FD0FF', label: 'how well its flakes line up, %' }, { c: '#C8E6A8', label: 'width of the spot, % of its start' }]), P = g.Plot({ xmin: 0, xmax: MYRS, ymin: 0, ymax: 108, pad: { t: Kk.t }, xlabel: 'million years down there', ylabel: '%', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(H.map(q => [q[1], q[2] * 100]), '#8FD0FF', 2.4); P.line(H.map(q => [q[1], q[3] * 100]), '#C8E6A8', 2.4); }); Kk.draw(P); return;
    }
    if (p.setup === 'identify') {
      const L = ['colour', 'weight', 'window', 'acid', 'window+acid', 'window+nail'], nar = g.w < 460, P = g.Plot({ xmin: -0.6, xmax: 5.6, ymin: 0, ymax: 9.6, xticks: [], yticks: [0, 3, 6, 9], ylabel: 'stones in the right tray', yfmt: v => v.toFixed(0), pad: { b: 40 } }).frame();
      P.clip(() => { P.hline(3, 'rgba(255,214,107,.7)', [4, 3]); P.tag(5.5, 3, 'blind guessing: about 3', '#FFD66B', 'right', -8); L.forEach((k, i) => { if (S.scores[k] != null) { P.bar(i, S.scores[k], 0.34, 0, k === p.clue ? '#FFD36B' : '#7FB8E8'); P.tag(i, S.scores[k], String(S.scores[k]), '#FFFFFF', 'center', -9); } else P.tag(i, 0.5, '?', '#7E8CAF', 'center', 0); }); }); const x = g.ctx; x.save(); x.fillStyle = g.theme['text-2']; x.font = '500 ' + (nar ? 8.5 : 10) + 'px "IBM Plex Mono",monospace'; x.textAlign = 'center'; x.textBaseline = 'top'; L.forEach((k, i) => { CLUE[k].short.split(' + ').forEach((t, j) => x.fillText((j ? '+ ' : '') + t, P.X(i), P.y0 + 6 + j * 11)); }); x.restore(); return;
    }
    const H = S.hist, Kk = K.plotKey(g, [{ c: '#FFB08A', label: 'mean height of the land, m' }]), ym = Math.max(1200, ...H.map(q => q[1])) * 1.1, P = g.Plot({ xmin: 0, xmax: WLDEND, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'million years', ylabel: 'metres above the sea', xfmt: v => v.toFixed(0), yfmt: v => fmtN(v) }).frame();
    P.clip(() => { if (p.cut !== 'none' && S.wld.t >= CUTT) { P.vline(CUTT, '#FFD66B', [3, 3]); P.tag(CUTT, ym * 0.08, p.cut === 'heat' ? 'inside heat off' : 'Sun off', '#FFD66B', 'left', 0); } P.line(H.map(q => [q[0], q[1]]), '#FFB08A', 2.6); }); Kk.draw(P);
  }
  const SIZEC = {};
  function sizeCurve(melt, depth, medium) { const k = [melt, depth, medium].join(); if (SIZEC[k]) return SIZEC[k]; const o = []; for (let e = -1; e <= 3.01; e += 0.25) { const B = M1.ig.run({ melt, depth, medium, thick: Math.pow(10, e) }); o.push([e, B.glass || B.size < 0.02 ? null : Math.log10(B.size)]); } return (SIZEC[k] = o); }
  const mudMap = [[0, 'nothing changes', '#5A6478'], [9.8, 'slate', '#7E93B8'], [15.4, 'schist', '#B8B39A'], [23.4, 'banded gneiss', '#D0A08A'], [27.4, 'begins to melt', '#E8683A']];
  function plot2(S, g) {
    const p = S.p, K = kit();
    if (p.setup === 'igneous') {
      const Kk = K.plotKey(g, [{ c: '#E0707A', label: 'laid ' + (p.medium === 'water' ? 'on the sea floor' : 'in the open air') }, { c: '#7CC7A8', label: '6 km down' }]), TH = [[-1, '10 cm'], [0, '1 m'], [1, '10 m'], [2, '100 m'], [3, '1,000 m']], YS = [[-1.7, '0.02'], [-1, '0.1'], [-0.3, '0.5'], [0, '1'], [0.699, '5']], P = g.Plot({ xmin: -1.05, xmax: 3.05, ymin: -1.7, ymax: 1, pad: { t: Kk.t }, xticks: TH.map(q => q[0]), xfmt: v => (TH.find(q => q[0] === v) || [0, ''])[1], xlabel: 'thickness of the batch', yticks: YS.map(q => q[0]), yfmt: v => (YS.find(q => q[0] === v) || [0, ''])[1], ylabel: 'crystal size, mm' }).frame(), both = S.setT.A && S.setT.B;
      P.clip(() => { if (!both) { P.tag(1, -0.3, 'shows when both have set', '#A9B6D3', 'center', 0); return; } [[0, '#E0707A'], [6, '#7CC7A8']].forEach(([d, c]) => { let run = []; sizeCurve(p.melt, d, p.medium).forEach(q => { if (q[1] == null) { P.line(run, c, 2.2); run = []; } else run.push(q); }); P.line(run, c, 2.2); }); if (p.melt === 'pale') P.tag(-0.95, -1.45, 'thin pale lava sets as glass', '#E0707A', 'left', 0); [['A', CA], ['B', CB]].forEach(([k, c]) => { const b = S.ig[k], x = Math.log10(p['t' + k]), y = b.glass || b.size < 0.02 ? -1.62 : Math.log10(b.size); P.dot(x, y, 5, c, '#0B0F18'); P.tag(x, y, k, c, 'left', -10); }); }); Kk.draw(P); return;
    }
    if (p.setup === 'sedimentary') {
      const Kk = K.plotKey(g, [{ c: '#A9B8E8', label: 'mud' }, { c: '#F0D28C', label: 'sand' }], 'squeezed only, no glue'), P = g.Plot({ xmin: 0, xmax: 6, ymin: 0, ymax: 70, pad: { t: Kk.t }, xlabel: 'km of rock above', ylabel: 'gaps left, %', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(), c = k => { const o = []; for (let z = 0; z <= 6.01; z += 0.25) o.push([z, 100 * M1.sed.target(k, z)]); return o; };
      P.clip(() => { P.line(c('mud'), '#A9B8E8', 2.4); P.line(c('sand'), '#F0D28C', 2.4); P.vline(p.depth, '#FFD66B', [3, 3]); P.tag(p.depth, 66, 'your core', '#FFD66B', p.depth > 4 ? 'right' : 'left', 0); }); Kk.draw(P); return;
    }
    if (p.setup === 'metamorphic') {
      const P = g.Plot({ xmin: 0, xmax: 40, ymin: 0, ymax: 1, yticks: [], xlabel: 'km down, where rock is 25 °C hotter with each km', xfmt: v => v.toFixed(0), pad: { l: 18 } }).frame(), eq = p.mdepth + p.extra / 25, known = metPhase(S).open > 0.6 || S.p.rock !== 'mudstone';
      P.clip(() => { if (!known) { P.tag(20, 0.5, 'shows after the tap', '#A9B6D3', 'center', 0); return; } mudMap.forEach((q, i) => { const x1 = i < 4 ? mudMap[i + 1][0] : 40; g.ctx.save(); g.ctx.fillStyle = q[2]; g.ctx.globalAlpha = 0.55; g.ctx.fillRect(P.X(q[0]), P.Y(0.80), P.X(x1) - P.X(q[0]), P.Y(0.25) - P.Y(0.80)); g.ctx.restore(); P.tag(q[0] + 0.3, i % 2 ? 0.70 : 0.38, q[1], '#FFFFFF', 'left', 0); }); P.vline(Math.min(39.6, eq), '#FFD66B', [3, 3]); P.tag(Math.min(39.6, eq), 0.92, p.extra ? 'as hot as this deep' : 'your block', '#FFD66B', eq > 26 ? 'right' : 'left', 0); P.tag(0.5, 0.10, 'mudstone, pushed hard for 10 million years', '#C9D4EA', 'left', 0); }); return;
    }
    if (p.setup === 'identify') {
      const R = M1.idn.ROCKS, on = hasClue(p, 'weight') || S.counted, P = g.Plot({ xmin: 2.3, xmax: 3.05, ymin: 0.2, ymax: 9.8, xlabel: 'grams in each cm³', ylabel: 'stone', yticks: [1, 3, 5, 7, 9], xfmt: v => v.toFixed(1), yfmt: v => v.toFixed(0) }).frame(), C = { melted: '#FF9A5A', laid: '#F0D28C', squeezed: '#9FC8FF' };
      P.clip(() => { if (!on) { P.tag(2.67, 5, 'choose the weight clue to fill this graph', '#A9B6D3', 'center', 0); return; } ORDER.forEach((n, i) => { const r = R.find(q => q.name === n); P.dot(r.density, i + 1, 5, S.counted ? C[r.made] : '#D5DEEF', '#0B0F18'); if (S.counted) P.tag(r.density, i + 1, n, C[r.made], 'left', 0); }); }); return;
    }
    const H = S.hist, P = g.Plot({ xmin: 0, xmax: WLDEND, ymin: -125, ymax: 6, xlabel: 'million years', ylabel: 'km below the ground', xfmt: v => v.toFixed(0), yfmt: v => String(Math.abs(Math.round(v))) }).frame(); P.clip(() => { P.line(H.map(q => [q[0], -(q[3] || 0)]), '#FF8FA0', 2.4); const e = H[H.length - 1]; P.dot(e[0], -(e[3] || 0), 4.5, '#FF4A62', '#0B0F18'); });
  }

  /* ============================================================
     READOUTS, THE RELATION IN WORDS, THE EQUATIONS
     ============================================================ */
  function readouts(S) {
    const p = S.p;
    if (p.setup === 'igneous') { const o = []; ['A', 'B'].forEach(k => { const b = S.ig[k], done = S.setT[k] != null; o.push({ label: k + ': middle', value: b.Theart.toFixed(0), unit: '°C', hint: thickSay(p['t' + k]) + ' thick, ' + (k === 'B' && S.lifted ? 'lifted out' : placeSay(p, k)) + (k === 'B' && p.lift > 0 && p.dB > 0 && !S.lifted ? ', to be lifted at ' + p.lift + ' % crystals' : '') }, { label: k + ': crystals', value: b.glass ? 'none' : done ? (b.mixed ? mmSay(b.big) : mmSay(b.size)) : (100 * b.X).toFixed(0), unit: b.glass ? 'it is glass' : done ? (b.mixed ? 'in a fine paste' : 'across') : '% of the window', flag: 'accent' }, { label: k + ': time to set', value: done ? ageSay(S.setT[k]) : 'still melt', unit: '' }); }); return o; }
    if (p.setup === 'sedimentary') { const C = S.sed, F = sedPhase(S), o = [{ label: 'Rock above', value: (p.depth * F.bury).toFixed(1), unit: 'km', hint: (15 + 25 * p.depth).toFixed(0) + ' °C there' }, { label: 'Buried for', value: S.myr.toFixed(1), unit: 'million years', hint: 'of ' + p.ages }, { label: 'Water squeezed out', value: outML(C).toFixed(0), unit: 'mL' }, { label: 'In the window', value: 'cup ' + (lookOf(S) + 1), unit: CUPS[S.cups[lookOf(S)]].name }]; C.layers.forEach((l, i) => o.push({ label: 'Cup ' + (i + 1) + ', ' + CUPS[l.kind].name, value: F.poured > i + 0.9 ? l.thick.toFixed(1) : '–', unit: 'cm thick', hint: F.rinse > 0.75 ? (l.stands ? 'stands: ' : 'falls apart: ') + WHY[l.why] : l.gaps.toFixed(0) + ' % gaps' + (l.cement > 1 ? ', ' + l.cement.toFixed(0) + ' % of them glued' : ''), flag: F.rinse > 0.75 && l.stands ? 'accent' : null })); return o; }
    if (p.setup === 'metamorphic') { const Q = S.met, F = metPhase(S); return [{ label: 'Depth', value: String(p.mdepth), unit: 'km', hint: 'rock there: ' + (15 + 25 * p.mdepth) + ' °C' }, { label: 'Hottest it gets', value: homeT(p).toFixed(0), unit: '°C', flag: 'accent', hint: p.extra ? p.extra + ' °C added by melt nearby' : null }, { label: 'Time down there', value: Q.t.toFixed(1), unit: 'million years' }, { label: 'The spot', value: (20 * Q.short).toFixed(0) + ' × ' + (20 * Q.long).toFixed(0), unit: 'mm', hint: 'it was 20 mm round' }, { label: 'Flakes lined up', value: Q.rock === 'mudstone' ? (100 * Q.order).toFixed(0) : 'no flakes', unit: Q.rock === 'mudstone' ? '%' : '', hint: Q.rock === 'mudstone' ? '100 % = all one way' : p.rock + ' has none' }, { label: 'Crystal size', value: Q.grain < 0.05 ? 'too small to see' : Q.grain.toFixed(1), unit: Q.grain < 0.05 ? '' : 'mm' }, { label: 'It has become', value: F.open > 0.6 ? GRADE[Q.grade] : '?', unit: '', hint: F.open > 0.6 ? null : 'tap it to find out' }, { label: 'Chisel held at', value: String(p.tap), unit: '° round the block' }]; }
    if (p.setup === 'identify') { const r = M1.idn.ROCKS.find(q => q.name === S.sel), i = ORDER.indexOf(S.sel) + 1, y = (k, v) => hasClue(p, k) ? v : 'not in use'; return [{ label: 'Clue in use', value: CLUE[p.clue].short, unit: '' }, { label: 'Stones placed', value: String(placed(S)), unit: 'of 9', flag: 'accent' }, { label: 'In your hand', value: S.counted ? S.sel : 'stone ' + i, unit: '' }, { label: 'Weight for its size', value: y('weight', r.density.toFixed(1)), unit: hasClue(p, 'weight') ? 'g in each cm³' : '' }, { label: 'A drop of acid', value: y('acid', r.fizz ? 'fizzes' : 'nothing'), unit: '' }, { label: 'A steel nail', value: y('nail', r.nail === true ? 'scratches it' : r.nail ? 'just marks it' : 'no scratch'), unit: '' }, { label: 'In the right tray', value: S.counted ? String(S.last) : '?', unit: S.counted ? 'of 9' : '', hint: S.counted ? 'the best with this clue: ' + M1.idn.best(p.clue) : 'place all nine first' }, { label: 'Slice turned by', value: String(p.turn), unit: '°' }]; }
    const W = S.wld, D = driveOf(p, W.t); return [{ label: 'The crystal is', value: HOMES[W.c.home], unit: '', flag: 'accent' }, { label: 'Below the ground', value: W.c.below.toFixed(W.c.below < 10 ? 1 : 0), unit: 'km' }, { label: 'Time', value: W.t.toFixed(1), unit: 'million years', hint: p.cut === 'none' ? 'both engines stay on' : (p.cut === 'heat' ? 'inside heat' : 'the Sun') + (W.t < CUTT ? ' goes off at ' + CUTT : ' is off') }, { label: 'Mean height of the land', value: W.mean.toFixed(0), unit: 'm' }, { label: 'Lifted', value: W.meanLift.toFixed(3), unit: 'mm a year', hint: 'inside heat at ' + D.heat + ' %' }, { label: 'Worn away', value: W.meanWear.toFixed(3), unit: 'mm a year', hint: 'sunlight at ' + D.sun + ' %' }, { label: 'Homes so far', value: String(W.passport.length), unit: 'stamps' }, { label: 'Moves the Sun paid for', value: String(W.passport.filter(q => q.paidBy === 'sun').length), unit: '', hint: 'inside heat paid for ' + W.passport.filter(q => q.paidBy === 'heat').length }];
  }
  const PLAIN = {
    igneous: 'Crystals grow only while there is melt to feed them. The longer a batch takes to set, the larger its crystals. If it sets too fast, none grow, and it is glass.',
    sedimentary: 'Loose grains become rock when something holds them. Mud flakes hold once they are packed tight. Round grains need new mineral, left by water, to glue them.',
    metamorphic: 'Heat lets the crystals rebuild while the rock stays solid. A stronger push from one side turns flat flakes until they lie across the push.',
    identify: 'Crystals locked together point to melt. Grains with glue point to layers laid down. Crystals lined up point to a squeeze. Check with a second clue.',
    energy: 'Height of the land = what heat from inside the Earth lifts − what sunlight, through rain and rivers, wears away.'
  };
  function equation(S) {
    const p = S.p;
    if (p.setup === 'igneous') return '<i>t</i> ≈ <i>L</i>² ÷ κ: ' + ['A', 'B'].map(k => k + ' ' + fmtN(p['t' + k] / 2, p['t' + k] < 2 ? 3 : 1) + '² m² ÷ 0.5 × 10⁻⁶ m²/s ≈ <b>' + ageSay(p['t' + k] * p['t' + k] / 4 / 0.5e-6) + '</b>').join(' · ');
    if (p.setup === 'sedimentary') { const z = p.depth, a = 100 * M1.sed.target('mud', z), b = 100 * M1.sed.target('sand', z); return 'gaps = φ<sub>0</sub> e<sup>−<i>cz</i></sup> at ' + z.toFixed(1) + ' km: mud 63 % × e<sup>−0.51 × ' + z.toFixed(1) + '</sup> = <b>' + a.toFixed(0) + ' %</b>; sand 49 % × e<sup>−0.27 × ' + z.toFixed(1) + '</sup> = <b>' + b.toFixed(0) + ' %</b>'; }
    if (p.setup === 'metamorphic') return '<i>T</i> = 15 + 25 × ' + p.mdepth + (p.extra ? ' + ' + p.extra : '') + ' = <b>' + homeT(p).toFixed(0) + ' °C</b> · spot: ' + S.met.short.toFixed(2) + ' × ' + S.met.long.toFixed(2) + ' = <b>' + (S.met.short * S.met.long).toFixed(2) + '</b> (its area stays the same)';
    if (p.setup === 'identify') { const r = M1.idn.ROCKS.find(q => q.name === S.sel); return hasClue(p, 'weight') ? 'ρ = <i>m</i> ÷ <i>V</i> = ' + (r.density * 50).toFixed(0) + ' g ÷ 50 cm³ = <b>' + r.density.toFixed(1) + ' g/cm³</b>' : 'clue: ' + CLUE[p.clue].short + ' · placed <b>' + placed(S) + '</b> of 9' + (S.counted ? ' · right <b>' + S.last + '</b>' : ''); }
    const W = S.wld; return 'd<i>h</i>/d<i>t</i> = ⅙ (lift − wear) = ⅙ (' + W.meanLift.toFixed(3) + ' − ' + W.meanWear.toFixed(3) + ') = <b>' + ((W.meanLift - W.meanWear) / 6).toFixed(4) + ' mm a year</b>';
  }
  const EQ_NOTE = S => ({
    igneous: 'L is half the thickness and κ says how quickly heat spreads through rock. Ten times thicker takes a hundred times longer. The simple rule leaves out the heat that crystals give off as they form, which the lab counts. In the open air a pale melt also loses its water, turns stiff, and sets as glass even when it is metres thick: that is obsidian. Class words: rock that sets underground is <b>intrusive</b>; rock that sets at the surface is <b>extrusive</b>.',
    sedimentary: 'φ is the share of gaps, measured in wells by Sclater and Christie (1980). Class words: squeezing is <b>compaction</b>; gluing is <b>cementation</b>. Below about 3 km the sand in this model begins to glue itself: the corners of its grains dissolve and set again in the gaps. How fast each water leaves its glue is an estimate.',
    metamorphic: 'The rock never melts: atoms move along its crystals’ edges and build new ones. The same weight of rock on every side does not line flakes up; only a stronger push from one side does. Class words: rock changed while solid is <b>metamorphic</b>; its sheets are <b>foliation</b>. The speed of the jaws was set so that slate forms in ten million years.',
    identify: 'These nine were chosen so that colour cannot help. In the field, colour is a weak hint, not a useless one. The slice is 0.03 to 0.1 mm thick, between two crossed polarising filters: melt, glass and water stay dark, crystals show colour. The colours come from how each crystal lies, not from its own colour.',
    energy: 'Sunlight brings the Earth 173,000 million million watts; the inside gives out 47. Rock floats on the hot rock below it, so when 6 m is worn off, the land drops by only about 1 m. That is why mountains last so long. The rates of lifting and wearing are averages, and real plates would not stop at once.'
  })[S.p.setup];

  /* ============================================================
     PREDICT FIRST
     ============================================================ */
  const listSay = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1], uniq = a => a.filter((v, i) => a.indexOf(v) === i);
  const sizeWin = p => { const a = igEnd(p, 'A'), b = igEnd(p, 'B'); return a.size < 0.02 && b.size < 0.02 ? 'none' : Math.abs(a.size - b.size) < 0.12 * Math.max(a.size, b.size) ? 'same' : a.size > b.size ? 'A' : 'B'; };
  const standKey = p => { const E = sedEnd(p), ks = uniq(E.map(l => l.kind)), st = ks.filter(k => E.some(l => l.kind === k && l.stands)); return st.length === ks.length ? 'all' : !st.length ? 'none' : st.length === 1 ? st[0] : 'some'; };
  const splitKey = p => { const Q = metEnd(p), s = M1.met.split(Q); return s.kind === 'melting' ? 'melt' : s.kind === 'lumps' ? 'lumps' : s.way; };
  const landKey = p => { const E = wldEnd(p); return E.h < 0.62 * E.h0 ? 'low' : E.h > 1.15 * E.h0 ? 'up' : 'same'; };
  const PREDICT = {
    igneous: { ask: S => 'A is ' + thickSay(S.p.tA) + ' thick, ' + placeSay(S.p, 'A') + '. B is ' + thickSay(S.p.tB) + ' thick, ' + placeSay(S.p, 'B') + (S.p.lift > 0 ? ', and will be lifted out when ' + S.p.lift + ' % of it is crystals' : '') + '. Both came from the same ladle. When both are hard, which has the larger crystals?', about: S => ['dA', 'tA', 'dB', 'tB', 'melt', 'medium', 'lift'].map(k => S.p[k]).join(),
      options: [{ v: 'A', label: 'A' }, { v: 'B', label: 'B' }, { v: 'same', label: 'The same: it is the same melt' }, { v: 'none', label: 'Neither will have crystals' }], answer: S => sizeWin(S.p), done: S => S.setT.A != null && S.setT.B != null,
      why: S => { const a = igEnd(S.p, 'A'), b = igEnd(S.p, 'B'), k = sizeWin(S.p), sl = a.t > b.t ? 'A' : 'B'; return k === 'none' ? 'Both set so fast that no crystal had time to grow. That is glass.' : k === 'same' ? 'They had about the same time to grow.' : (k === sl ? k + ' took longer to set (' + ageSay(k === 'A' ? a.t : b.t) + ', against ' + ageSay(k === 'A' ? b.t : a.t) + '), so each crystal had longer to grow.' : 'Time is not the only thing: in the open air a pale melt loses its water, turns stiff, and its crystals hardly grow.') + ' Now move one of them, or change its thickness.'; } },
    sedimentary: { ask: S => { const p = S.p; return 'Cups of ' + listSay(uniq(cupsOf(p)).map(k => CUPS[k].name)) + ' go under ' + p.depth + ' km of rock for ' + p.ages + ' million years, with ' + WATERS[p.water].name + ' in the gaps. Then the core slides out and is rinsed once. What stands?'; }, about: S => [cupsOf(S.p).join(), S.p.depth, S.p.water, S.p.ages].join(),
      options: S => { const k = uniq(cupsOf(S.p)); return [{ v: 'all', label: k.length > 1 ? 'Every layer' : 'The ' + CUPS[k[0]].name }].concat(k.length > 1 ? k.map(q => ({ v: q, label: 'Only the ' + CUPS[q].name })) : [], k.length > 2 ? [{ v: 'some', label: 'Some other mix' }] : [], [{ v: 'none', label: k.length > 1 ? 'Nothing: it never melted' : 'Nothing' }]); },
      answer: S => standKey(S.p), done: S => sedPhase(S).rinse > 0.8, why: S => { const E = sedEnd(S.p), said = {}; E.forEach(l => { said[l.kind] = l; }); return Object.keys(said).map(k => (CUPS[k].name[0].toUpperCase() + CUPS[k].name.slice(1)) + ': ' + WHY[said[k].why] + '.').join(' ') + ' Now change the water, or the depth.'; } },
    metamorphic: { ask: S => { const p = S.p; return 'A block of ' + p.rock + ', its old beds lying flat, goes ' + p.mdepth + ' km down, to ' + homeT(p).toFixed(0) + ' °C, ' + (p.squeeze === 'none' ? 'with no extra push from the side' : 'with a ' + p.squeeze + ' push ' + (p.aim === 0 ? 'from left and right' : p.aim === 90 ? 'from top and bottom' : 'at ' + p.aim + '° to its beds')) + '. Afterwards you tap it with a chisel. How will it split?'; }, about: S => [S.p.rock, S.p.mdepth, S.p.extra, S.p.squeeze, S.p.aim].join(),
      options: [{ v: 'along', label: 'In flat sheets, along the old beds' }, { v: 'across', label: 'In upright sheets, across the old beds' }, { v: 'slanting', label: 'In slanting sheets' }, { v: 'lumps', label: 'In lumps, any way' }, { v: 'melt', label: 'It cannot: some of it has melted' }], answer: S => splitKey(S.p), done: S => metPhase(S).open > 0.8,
      why: S => { const k = splitKey(S.p), Q = metEnd(S.p); return k === 'melt' ? 'Above about ' + { mudstone: 700, sandstone: 1080, limestone: 1250 }[S.p.rock] + ' °C this rock begins to melt. Then it is no longer a rock changed while solid.' : k === 'lumps' ? (S.p.rock !== 'mudstone' ? 'A ' + S.p.rock + ' has no flat flakes to line up. Its crystals only grow larger and lock together.' : S.p.squeeze === 'none' ? 'Heat alone rebuilds crystals, but they point every way.' : 'It was too cold, or pushed too little, for its flakes to turn.') : 'It never melted. Its flakes turned, and new ones grew, until they lay flat to the push, like cards between your palms. ' + (Q.oldBeds > 0.15 ? 'The old beds are still there as faint stripes.' : '') + ' Now aim the jaws another way.'; } },
    identify: { ask: 'You may use one clue to sort all nine stones by how they were made. Which clue will put the most in the right tray?', options: [{ v: 'colour', label: 'Their colour' }, { v: 'weight', label: 'Their weight for their size' }, { v: 'window', label: 'How their grains fit together' }, { v: 'same', label: 'All three do equally well' }], now: 'Sort all nine by colour, then by weight, then with the window. You can also let the lab sort them.',
      answer: () => { const b = ['colour', 'weight', 'window'].map(k => [k, M1.idn.best(k)]).sort((a, c) => c[1] - a[1]); return b[0][1] === b[1][1] ? 'same' : b[0][0]; }, done: S => ['colour', 'weight', 'window'].every(k => S.scores[k] != null), why: () => 'At best, colour places ' + M1.idn.best('colour') + ' of the nine, weight ' + M1.idn.best('weight') + ' and the window ' + M1.idn.best('window') + '. How the grains fit is a record of how the stone was made. Which stone does the window get wrong? Add a drop of acid and see.' },
    energy: { ask: S => S.p.cut === 'heat' ? 'The Sun gives the Earth over 3,000 times more energy than its own inside does. After ' + CUTT + ' million years the inside heat is switched off, and the Sun shines on. What happens in the next 100 million years?' : S.p.cut === 'sun' ? 'After ' + CUTT + ' million years the Sun is switched off: no rain, no rivers. The heat inside the Earth stays on. What happens to the land?' : 'The crystal starts ' + HOMES[M1.wld.start({ x: S.p.px, z: S.p.pz }).c.home] + '. Will it melt at any time in the next 200 million years?', about: S => [S.p.cut, S.p.cut === 'none' ? S.p.px + '|' + S.p.pz : '', S.p.heat, S.p.sun].join(),
      options: S => S.p.cut === 'none' ? [{ v: 'melts', label: 'Yes, it melts' }, { v: 'never', label: 'No, it moves but never melts' }, { v: 'stays', label: 'It never moves at all' }] : [{ v: 'same', label: 'Hardly any change' }, { v: 'low', label: 'The land is worn low' }, { v: 'up', label: 'The land grows higher' }, { v: 'all', label: 'All change stops at once' }],
      answer: S => { if (S.p.cut !== 'none') return landKey(S.p); const k = S.p.px + '|' + S.p.pz + '|' + S.p.heat + '|' + S.p.sun; if (PREDICT.k !== k) { const W = M1.wld.start({ x: S.p.px, z: S.p.pz }); for (let t = 0; t < WLDEND; t++) M1.wld.step(W, { heat: S.p.heat, sun: S.p.sun }, 1); PREDICT.k = k; PREDICT.v = W.passport.some(q => q.home === 'melted') ? 'melts' : W.passport.length > 1 ? 'never' : 'stays'; } return PREDICT.v; },
      done: S => S.p.cut === 'none' ? S.wld.passport.some(q => q.home === 'melted') || S.wld.t >= WLDEND - 0.01 : S.wld.t >= CUTT + 100,
      why: S => { if (S.p.cut === 'none') return 'Where it starts decides its story. Drop it 100 km further out, or nearer the shore, and compare the passports.'; const E = wldEnd(S.p); return S.p.cut === 'heat' ? 'Sunlight cannot push rock up. It lifts water, and falling water wears the land down: from ' + E.h0.toFixed(0) + ' m to ' + E.h.toFixed(0) + ' m on average.' + (E.stuck ? ' The crystal is stuck in the sea floor, with nothing to bring it back.' : '') : 'With no rain or rivers nothing wears the land, and heat from inside goes on lifting it: from ' + E.h0.toFixed(0) + ' m to ' + E.h.toFixed(0) + ' m.'; } }
  };

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const is = v => S => S.p.setup === v, THICK = [[0.05, '5 cm'], [1, '1 m'], [5, '5 m'], [20, '20 m'], [100, '100 m'], [1000, '1,000 m']].map(q => ({ value: q[0], label: q[1] })), CUPO = none => (none ? [{ value: 'none', label: 'none' }] : []).concat(SHELF.map(k => ({ value: k, label: CUPS[k].name })));
  const LIGHT = { key: 'light', type: 'select', label: 'Light behind the window', display: true, options: [{ value: 'crystal', label: 'crystal light' }, { value: 'day', label: 'daylight' }] };
  L.register({
    id: 'g7e-rock-cycle', grade: 7, unit: '7E', topics: ['E1'], subject: 'earth', name: 'The Rock Cycle Machine', chapter: 'Earth’s Materials and Moving Plates', exams: ['NGSS MS-ESS2-1', 'CAST'], weight: 'Unit anchor',
    is3D: true, bloom: false, autoplay: true, predict: PREDICT, plain: S => PLAIN[S.p.setup],
    stageHint: S => ({ igneous: 'Gold rings: drag A or B up or down, even while it is cooling', sedimentary: 'Drag a cup to the tube, or pull the weight down', metamorphic: 'Gold rings: the depth, and the aim of the push', identify: 'Drag each stone to a tray', energy: 'Drag the crystal anywhere · gold rings: Sun, inside heat' })[S.p.setup] + ' · drag to turn',
    lede: 'Make every kind of rock yourself. Pour <b>one melt</b> in two places and watch crystals grow, or not. Turn loose <b>sand and mud</b> into stone. Squeeze a rock until it <b>splits like a book</b>. Sort nine strangers by a single clue. Then follow <b>one red crystal</b> for 200 million years.',
    params: BASE,
    presets: [
      { name: 'One ladle, two homes', params: preset({}) },
      { name: 'Small and deep, large and shallow', params: preset({ melt: 'dark', dA: 5, tA: 1, dB: 0, tB: 100 }) },
      { name: 'Changed its mind half-way', params: preset({ lift: 50 }) },
      { name: 'Twins at the same depth', params: preset({ melt: 'dark', dA: 6, tA: 20, dB: 6, tB: 20 }) },
      { name: 'Dark lava meets the sea', params: preset({ melt: 'dark', medium: 'water', dA: 0, tA: 0.05, dB: 0, tB: 5 }) },
      { name: 'Two kilometres under', params: preset({ setup: 'sedimentary' }) },
      { name: 'The same core, other water', params: preset({ setup: 'sedimentary', water: 'lime' }) },
      { name: 'Gravel, sand, mud and shells', params: preset({ setup: 'sedimentary', c1: 'gravel', c2: 'sand', c3: 'mud', c4: 'shells', water: 'iron' }) },
      { name: 'Hardly buried at all', params: preset({ setup: 'sedimentary', depth: 0.5 }) },
      { name: 'Push from left and right', params: preset({ setup: 'metamorphic' }) },
      { name: 'Aim the push at 30°', params: preset({ setup: 'metamorphic', aim: 30, mdepth: 18 }) },
      { name: 'Hot, but not pushed', params: preset({ setup: 'metamorphic', squeeze: 'none', mdepth: 18 }) },
      { name: 'Deeper and hotter', params: preset({ setup: 'metamorphic', mdepth: 24 }) },
      { name: 'Limestone in the same press', params: preset({ setup: 'metamorphic', rock: 'limestone', mdepth: 18 }) },
      { name: 'Nine stones, one clue', params: preset({ setup: 'identify' }) },
      { name: 'Saw them all open', params: preset({ setup: 'identify', clue: 'window' }) },
      { name: 'Watch the lab sort by weight', params: preset({ setup: 'identify', clue: 'weight', hand: 'lab' }) },
      { name: 'Two clues together', params: preset({ setup: 'identify', clue: 'window+acid', hand: 'lab' }) },
      { name: 'Switch off the inside heat', params: preset({ setup: 'energy' }) },
      { name: 'Switch off the Sun', params: preset({ setup: 'energy', cut: 'sun' }) },
      { name: 'Dropped near the shore side', params: preset({ setup: 'energy', cut: 'none', px: 430 }) },
      { name: 'Dropped a little further out', params: preset({ setup: 'energy', cut: 'none', px: 530 }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'The ladle', when: is('igneous'), items: [{ key: 'melt', type: 'select', label: 'Melt', restructure: true, options: [{ value: 'pale', label: 'pale, 850 °C' }, { value: 'dark', label: 'dark, 1,200 °C' }] }, { key: 'medium', type: 'select', label: 'At 0 km it meets', restructure: true, when: S => S.p.dA <= 0 || S.p.dB <= 0 || S.p.lift > 0, options: [{ value: 'air', label: 'open air' }, { value: 'water', label: 'sea water' }] }] },
      { group: 'Batch A', when: is('igneous'), items: [{ key: 'dA', label: 'How deep', min: 0, max: 10, step: 0.5, unit: 'km', fmt: v => v.toFixed(1) }, { key: 'tA', type: 'select', label: 'How thick', restructure: true, options: THICK }] },
      { group: 'Batch B', when: is('igneous'), items: [{ key: 'dB', label: 'How deep', min: 0, max: 10, step: 0.5, unit: 'km', fmt: v => v.toFixed(1) }, { key: 'tB', type: 'select', label: 'How thick', restructure: true, options: THICK }, { key: 'lift', label: 'Lift B out when it is (0 = never)', min: 0, max: 80, step: 10, unit: '% crystals', restructure: true, when: S => S.p.dB > 0 }] },
      { group: 'The cups, first one lowest', when: is('sedimentary'), items: [{ key: 'c1', type: 'select', label: 'Cup 1', restructure: true, options: CUPO(false) }, { key: 'c2', type: 'select', label: 'Cup 2', restructure: true, options: CUPO(true) }, { key: 'c3', type: 'select', label: 'Cup 3', restructure: true, options: CUPO(true) }, { key: 'c4', type: 'select', label: 'Cup 4', restructure: true, options: CUPO(true) }] },
      { group: 'The burial', when: is('sedimentary'), items: [{ key: 'depth', label: 'Rock above', min: 0, max: 6, step: 0.5, unit: 'km', restructure: true, fmt: v => v.toFixed(1) }, { key: 'water', type: 'select', label: 'Water in the gaps', restructure: true, options: Object.keys(WATERS).map(k => ({ value: k, label: WATERS[k].name.replace(' water', '') })) }, { key: 'ages', label: 'Time buried', min: 1, max: 20, step: 1, unit: 'million years', restructure: true }] },
      { group: 'The block', when: is('metamorphic'), items: [{ key: 'rock', type: 'select', label: 'Starts as', restructure: true, options: Object.keys(MROCK).map(k => ({ value: k, label: k })) }, { key: 'mdepth', label: 'How deep', min: 0, max: 40, step: 1, unit: 'km', restructure: true }, { key: 'extra', label: 'Extra heat from melt nearby', min: 0, max: 500, step: 25, unit: '°C', restructure: true }] },
      { group: 'The press and the chisel', when: is('metamorphic'), items: [{ key: 'squeeze', type: 'select', label: 'Push', restructure: true, options: ['none', 'gentle', 'strong'].map(k => ({ value: k, label: k })) }, { key: 'aim', label: 'Aim, from the beds', min: 0, max: 90, step: 5, unit: '°', restructure: true, when: S => S.p.squeeze !== 'none' }, { key: 'tap', label: 'Tap here, round the block', min: 0, max: 180, step: 10, unit: '°' }] },
      { group: 'The clue', when: is('identify'), items: [{ key: 'clue', type: 'select', label: 'You may use', restructure: true, options: Object.keys(CLUE).map(k => ({ value: k, label: CLUE[k].short })) }, { key: 'hand', type: 'select', label: 'Who sorts', restructure: true, options: [{ value: 'me', label: 'I do' }, { value: 'lab', label: 'the lab, as well as this clue allows' }] }] },
      { group: 'The two engines', when: is('energy'), items: [{ key: 'heat', label: 'Heat from inside the Earth', min: 0, max: 200, step: 10, unit: '% of today' }, { key: 'sun', label: 'Sunlight', min: 0, max: 150, step: 5, unit: '% of today' }, { key: 'cut', type: 'select', label: 'After ' + CUTT + ' million years', restructure: true, options: [{ value: 'none', label: 'change nothing' }, { value: 'heat', label: 'inside heat off' }, { value: 'sun', label: 'Sun off' }] }] },
      { group: 'The crystal starts', when: is('energy'), items: [{ key: 'px', label: 'Distance across', min: 100, max: 590, step: 5, unit: 'km', restructure: true }, { key: 'pz', label: 'Below the ground', min: 0, max: 40, step: 1, unit: 'km', restructure: true }] },
      { group: 'The window', when: S => S.p.setup !== 'energy' && !(S.p.setup === 'identify' && !hasClue(S.p, 'window')), items: [{ key: 'look', label: 'Look at cup', min: 1, max: 4, step: 1, unit: '', display: true, when: S => S.p.setup === 'sedimentary' && cupsOf(S.p).length > 1 }, LIGHT, { key: 'turn', label: 'Turn the slice', min: 0, max: 90, step: 5, unit: '°', display: true, when: S => S.p.light === 'crystal' }] }
    ],
    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ igneous: 'Cooling, on a clock that speeds up', sedimentary: 'The gaps close', metamorphic: 'Lining up', identify: 'How far each clue gets you', energy: 'The height of the land' })[S.p.setup], draw: plot1 },
      { title: S => ({ igneous: 'Thicker batches, larger crystals', sedimentary: 'Squeezing mud and sand', metamorphic: 'What mudstone turns into', identify: 'The nine stones, weighed', energy: 'How deep the crystal has been' })[S.p.setup], draw: plot2 }
    ],
    readouts, equation, eqNote: EQ_NOTE,
    problems: [
      { source: 'CAST pattern · a pattern in data', params: preset({ melt: 'dark', dA: 6, tA: 100, dB: 6, tB: 1000 }), q: 'Dark melt, 6 km down. A batch 100 m thick grows crystals 0.86 mm across. A batch 1,000 m thick grows crystals 2.5 mm across. The batch is 10 times thicker. How many times larger are its crystals?', predict: { label: 'Times larger', unit: 'times', tol: 0.05 }, measure: S => igEnd(S.p, 'B').size / igEnd(S.p, 'A').size, working: '2.5 ÷ 0.86 = <b>2.9 times</b>. Larger, but nowhere near 10 times. The thick batch cools much longer, but growing slows down as the melt is used up.' },
      { source: 'NGSS MS-ESS2-1 · reading the window', params: preset({}), q: 'The window shows a circle of rock 25 mm wide. The crystals in B are about 4.7 mm across. About how many fit side by side across the middle of the window?', predict: { label: 'Crystals across the window', unit: '', tol: 0.08 }, measure: S => 25 / igEnd(S.p, 'B').size, working: '25 ÷ 4.7 = <b>5.3</b>, so about five. In fine lava with crystals of 0.15 mm, more than 160 would fit.' },
      { source: 'CAST pattern · before and after', params: preset({ setup: 'sedimentary' }), q: 'Under 2 km of rock, a layer of mud goes from 10.0 cm to 4.8 cm. How many centimetres of water were squeezed out of it?', predict: { label: 'Water lost', unit: 'cm', tol: 0.03 }, measure: S => 10 - sedEnd(S.p).find(l => l.kind === 'mud').thick, working: '10.0 − 4.8 = <b>5.2 cm</b>. No grains were lost: only the water between them.' },
      { source: 'CAST pattern · comparing two layers', params: preset({ setup: 'sedimentary' }), q: 'Under the same 2 km, sand goes from 10.0 cm to 7.1 cm, and mud from 10.0 cm to 4.8 cm. How many more centimetres did the mud lose?', predict: { label: 'Extra lost by the mud', unit: 'cm', tol: 0.04 }, measure: S => { const E = sedEnd(S.p); return E.find(l => l.kind === 'sand').thick - E.find(l => l.kind === 'mud').thick; }, working: 'Mud lost 5.2 cm and sand 2.9 cm: 5.2 − 2.9 = <b>2.3 cm</b>. Flat flakes pack down far more than round grains.' },
      { source: 'CAST pattern · reading a shape', params: preset({ setup: 'metamorphic' }), q: 'A pale spot was round, 20 mm across. After the push it is 10 mm wide and 40 mm long. How many times longer than wide is it now?', predict: { label: 'Length ÷ width', unit: 'times', tol: 0.05 }, measure: S => { const Q = metEnd(S.p); return Q.long / Q.short; }, working: '40 ÷ 10 = <b>4 times</b>. It was pushed along its short side: left and right.' },
      { source: 'CAST pattern · a steady rule', params: preset({ setup: 'metamorphic', mdepth: 18 }), q: 'The ground is 15 °C at the top, and rock is 25 °C hotter for every kilometre down. How hot is a block 18 km down?', predict: { label: 'Temperature', unit: '°C', tol: 0.01 }, measure: S => homeT(S.p), working: '18 × 25 = 450, and 450 + 15 = <b>465 °C</b>. Mudstone begins to melt near 700 °C, so this block stays solid.' },
      { source: 'CAST pattern · weight for its size', params: preset({ setup: 'identify', clue: 'weight' }), q: 'A stone weighs 135 g. Lowered into a full jug, it pushes out 50 cm³ of water. How many grams is each cubic centimetre of it?', predict: { label: 'Weight for its size', unit: 'g/cm³', tol: 0.02 }, measure: () => M1.idn.ROCKS.find(r => r.name === 'granite').density, working: '135 ÷ 50 = <b>2.7 g/cm³</b>. Four of the nine stones weigh the same for their size, so this clue alone cannot name it.' },
      { source: 'CAST pattern · judging evidence', params: preset({ setup: 'identify', clue: 'window' }), q: 'At best, the window places 8 stones of 9 and colour places 3 of 9. How many more stones does the window place?', predict: { label: 'More stones', unit: 'stones', tol: 0.01 }, measure: () => M1.idn.best('window') - M1.idn.best('colour'), working: '8 − 3 = <b>5 stones</b>. The one it misses is marble: its locked crystals look as if they came from melt.' },
      { source: 'NGSS MS-ESS2-1 · comparing energy', params: preset({ setup: 'energy' }), q: 'For every 47 units of heat that leave the inside of the Earth, the Sun brings 173,000. How many times more energy comes from the Sun?', predict: { label: 'Times more', unit: 'times', tol: 0.02 }, measure: () => M1.wld.facts.ratio, working: '173,000 ÷ 47 = <b>3,680 times</b>. Yet only the small one can lift a mountain.' },
      { source: 'CAST pattern · slow change adds up', params: preset({ setup: 'energy', cut: 'none' }), q: 'Rain and rivers wear off 0.06 mm of rock a year, on average. How many metres is that in 10 million years?', predict: { label: 'Rock worn off', unit: 'm', tol: 0.05 }, measure: S => { const W = M1.wld.start({ x: 100, z: 0 }); M1.wld.step(W, { heat: 100, sun: 100 }, 0.01); return W.meanWear * 1e7 / 1000; }, working: '0.06 mm × 10,000,000 = 600,000 mm = <b>600 m</b>. The land would soon be gone if nothing lifted it.' }
    ],
    walkthrough: [
      { title: 'A rock with two homes', ask: 'This rock will have a few large crystals sitting in a paste too fine to see. What must have happened to it?', reveal: 'It had two homes. Deep down it cooled slowly, and a few crystals grew large. Then it was lifted out, and the rest set too fast for crystals to grow large. Two sizes of crystal record two speeds of cooling.', params: preset({ lift: 50 }) },
      { title: 'Deep, or slow?', ask: 'A is only 1 m thick but 5 km down. B lies in the open air but is 100 m thick. Is it depth that makes crystals large?', reveal: 'No, it is time. A sets in about a week, B in about 50 years. Deep rock is often coarse because deep batches are usually huge and lie wrapped in warm rock.', params: preset({ melt: 'dark', dA: 5, tA: 1, dB: 0, tB: 100 }) },
      { title: 'Which cup is oldest?', ask: 'Four cups were poured, one after another. Which layer has been there longest?', reveal: 'The bottom one. Each cup landed on the one before. Layers of rock keep this order for millions of years, so a stack of them can be read from the bottom up.', params: preset({ setup: 'sedimentary', c1: 'gravel', c2: 'sand', c3: 'mud', c4: 'shells', water: 'lime' }) },
      { title: 'Limestone in the press', ask: 'Limestone has no flat flakes. Push it as hard as the mudstone. Will it split into sheets?', reveal: 'No. Its crystals grow larger and lock together: it is marble. Look at it in the window. It could easily be taken for a rock that cooled from melt.', params: preset({ setup: 'metamorphic', rock: 'limestone', mdepth: 18 }) },
      { title: 'Two black, flat stones', ask: 'Stones 2 and 9 are both black, fine and flat. What would you look for in their slices?', reveal: 'Which way the flakes lie. In slate (2) they all lie one way, tightly, because it was squeezed. In shale (9) they are loose mud flakes with other grains between, just as they settled.', params: preset({ setup: 'identify', clue: 'window' }) },
      { title: 'Bring it back up', ask: 'The crystal lies on the deep sea floor. Which energy could bring it to the top of a mountain?', reveal: 'Only heat from inside the Earth. It carries the sea floor under the land, melts rock, and lifts mountains. Sunlight, through rain and rivers, can only bring the crystal down again.', params: preset({ setup: 'energy', cut: 'none', px: 530 }) }
    ],
    quiz: [
      { q: 'Half Dome’s granite has crystals you can see from a metre away. What does this tell you?', options: ['it cooled slowly, wrapped in rock', 'it poured out of a volcano', 'it was squeezed until crystals formed', 'it is older than all other rocks'], answer: 0, why: 'Large crystals need a long time to grow. Melt in the open air sets too fast.' },
      { q: 'Under a lens, a rock shows round sand grains with white mineral between them. What happened last?', options: ['water left mineral in the gaps', 'the grains melted together', 'the grains were laid down', 'a volcano baked it'], answer: 0, why: 'Grains first, glue after. If they had melted, no round grains would be left.' },
      { q: 'What must stay true for a rock to change the way slate does?', options: ['it stays solid', 'it melts and cools', 'it breaks into sand', 'it lies at the surface'], answer: 0, why: 'Its crystals rebuild while it is solid. Once it melts, a new rock begins from melt.' },
      { q: 'Which is the best evidence that a rock cooled from melt?', options: ['its crystals lock together with no glue, pointing every way', 'it is dark', 'it is heavy', 'it is very hard'], answer: 0, why: 'Crystals that grew in melt fill every gap and stop only where they meet. Then use a second test: marble can look the same.' },
      { q: 'Which pair is matched correctly?', options: ['sunlight: wind and rain that wear rock · inside heat: lifting and melting', 'sunlight: melts rock deep down · inside heat: makes rain', 'sunlight: lifts mountains · inside heat: runs rivers', 'both do the same work'], answer: 0, why: 'Sunlight drives the weather, which wears rock down. Heat from inside moves plates, melts rock and lifts the land.' }
    ],
    notes: '<p><b>From melt.</b> Crystals grow while a melt cools. Slow cooling gives large crystals (granite), fast cooling small ones (basalt), very fast cooling none (obsidian, a glass). Rock from melt is <b>igneous</b>.</p>' +
      '<p><b>From pieces.</b> Rock wears into gravel, sand and mud, which settle in layers. The weight of later layers squeezes out water, and minerals left by water glue the grains. This is <b>sedimentary</b> rock.</p>' +
      '<p><b>From another rock.</b> Heat and pushing rebuild a rock’s crystals while it stays solid. Flat flakes line up across the push. This is <b>metamorphic</b> rock.</p>' +
      '<p><b>Two engines.</b> Heat from inside the Earth lifts, squeezes and melts rock. Sunlight, through rain, wind and rivers, wears it away and carries it off. Gravity brings it down.</p>' +
      '<div class="pyq"><em>Misconception to catch</em> “The rock cycle goes round in order: melted, laid down, squeezed, melted again.” There is no order and no first step. Any rock can become any other, and a crystal can pass through many rocks without ever melting.</div>'
  });

  L.models = L.models || {};
  L.models['g7e-rock-cycle'] = Object.assign({}, M1, { igEnd, sedEnd, metEnd, wldEnd, bestPlan, PREDICT, BASE });
})(window.InsightLab);
