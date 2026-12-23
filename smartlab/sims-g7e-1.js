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
        dark: { T0: 1200, Tl: 1200, Ts: 980, L: 3.2e5, water: 0, g0: 9e-6, i0: 0.12, n: 1.9, m: 0.7, eref: 1.7 },
        // pale: 850 C is where a melt with 4 % water begins to set; without its water it begins about 175 C higher
        // (Westrich, Stockman & Eichelberger 1988, Inyo). Latent 270 kJ/kg: estimate.
        pale: { T0: 850, Tl: 850, Ts: 680, L: 2.7e5, water: 4, g0: 6e-6, i0: 5e-4, n: 1.9, m: 0.8, eref: 4.8 }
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
      // The shared clock: elapsed = END x (watched/25)^8. 1 s watched = seconds, 3 s = half a day, 7 s = a year, 17 s = 1,000 years.
      const END = 1.4e12, POW = 8;
      function clock(tau) { const s = Math.max(0, tau) / 25, t = END * Math.pow(s, POW); return { t, rate: END * POW * Math.pow(s, POW - 1) / 25 }; }
      const unclock = t => 25 * Math.pow(Math.max(0, t) / END, 1 / POW);   // watched seconds at which an elapsed time is reached
      const heat = B => { let e = 0; for (let i = 0; i < N; i++) e += RHO * B.dx * (CP * B.T[i] - MELT[B.melt].L * B.Xc[i]); return e; };   // J/m2, half sheet
      return { N, WIN, MELT, start, step, run, setTime, table, clock, unclock, rates, heat, rockT, isOpen, viscosity: (melt, T, w) => melt === 'dark' ? visDark(T + 273.15) : visPale(T + 273.15, w || 4) };
    })();

    return { YR, MYR, rockT, ig };
  })();

  if (!M1.sed) M1.sed = { start: cups => ({ t: 0, waterOut: 0, layers: cups.map(k => ({ kind: k, thick: 10, gaps: { mud: 63, sand: 49, gravel: 40, shells: 55 }[k], cement: 0, stands: false, why: 'nothing holds the grains' })) }), step(C, o, d) { C.t += d; let w = 0; C.layers.forEach(l => { const a = { mud: 0.63, sand: 0.49, gravel: 0.40, shells: 0.55 }[l.kind], c = { mud: 0.51, sand: 0.27, gravel: 0.2, shells: 0.5 }[l.kind], f = a * Math.exp(-c * o.depth); l.total = f * 100; l.thick = 10 * (1 - a) / (1 - f); l.cement = l.kind === 'mud' || o.water === 'plain' ? 0 : Math.min(95, 12 * C.t); l.gaps = f * 100 * (1 - l.cement / 100); l.stands = l.cement > 25 || (l.kind === 'mud' && f < 0.3); l.why = l.cement > 25 ? 'glued by new mineral' : l.stands ? 'flakes packed tight' : 'no glue between its grains'; w += (10 - l.thick) * 105; }); C.waterOut = w; return C; } };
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
    const W = 17, area = W * W, rec = B.births, MAX = 70000, was = k === 'A' ? 31 : 77;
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
      ['A', 'B'].forEach((k, i) => { const sx = i ? 1 : -1; win[k] = A.scope(K, { at: [sx * WX, -0.02, 0], h: WZ, r: WR, n: 640, mm: 15 }); win[k].print('BATCH ' + k, 'this circle is 15 mm of rock'); bat[k] = A.batch(K, { at: [xs[k], fy, 0.2], seed: i + 3 }); met[k] = K.meter(k + ' · THERMOMETER', { at: [sx * WX, -0.20, 0], w: 0.125, h: 0.074, rot: [0, 0, sx * -0.10] }); wire[k] = K.cyl(0.0011, 1, 'chrome', { at: [xs[k], fy - 0.004, 0.3], bevel: 0 });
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
    }, { radius: 0.75, env: 0.62, key: 2.6, focus: [0, 0, 0.18], frame: [[-0.575, -0.06, 0.03], [0.575, 0.0, 0.51]], view: { theta: -1.57, phi: 0.16 } });
    G.draw(g, S, sc, { bg: '#141A24' });
    const nar = g.w < K0.NARROW, xs = { A: (0.27 - 0.5) * CR.w, B: (0.73 - 0.5) * CR.w }, LB = [];
    ['A', 'B'].forEach(k => { const up = k === 'B' && S.lifted, d = up ? 0 : p['d' + k], r = batchR(p['t' + k]); const z = d <= 0 ? PZ + 0.343 + r * 0.5 : batchZ(d); LB.push({ at: [xs[k] + (k === 'A' ? -1 : 1) * r * 1.4, -CR.d / 2, z], text: k + ' · ' + thickSay(p['t' + k]) + ' thick', sub: nar ? null : up ? 'lifted out' : placeSay(p, k), side: k === 'A' ? 't' : d > 4 ? 'b' : 't', colour: k === 'A' ? '#8FD0FF' : '#FFC56B', r: 4 }); G.handle(g, S, [xs[k], -CR.d / 2 - 0.012, z], 'deep' + k); });
    if (!nar) LB.push({ at: [-0.205, -0.27, 0.045], text: 'the ladle', sub: 'one melt filled both', side: 'l' });
    G.labels(g, S, LB, { avoid: [A.cardRect(S, 0.072, 0.315, [0, -CR.d / 2 - 0.004, PZ + 0.1766])] });
    const a = B.A, b = B.B, say = (k, q) => q.glass ? k + ' has set as black glass, with no crystals' : k + ' has set with crystals ' + (q.size < FINEST ? 'too small to see' : mmSay(q.size) + ' across');
    K0.header(g, S.ta < S.hold || S.clk < 1 ? 'One melt at ' + a.Theart.toFixed(0) + ' °C, two homes: A ' + placeSay(p, 'A') + ', B ' + placeSay(p, 'B') : a.set && b.set ? (a.glass && b.glass ? 'Both set as glass: neither had time to grow crystals' : Math.abs(a.size - b.size) < 0.12 * Math.max(a.size, b.size) ? 'Same melt, same cooling time: both have crystals about ' + mmSay(a.size) + ' across' : 'Same melt: A has ' + (a.glass ? 'no crystals' : sizeSay(a)) + ', B has ' + (b.glass ? 'no crystals' : sizeSay(b))) : S.lifted ? 'B was lifted out half set: its large crystals now sit in melt that is cooling fast' : a.set ? say('A', a) + '; B is still melt at ' + b.Theart.toFixed(0) + ' °C' : b.set ? say('B', b) + '; A is still melt at ' + a.Theart.toFixed(0) + ' °C' : a.X > 0.02 || b.X > 0.02 ? 'Crystals have begun to grow in ' + (a.X > 0.02 && b.X > 0.02 ? 'both' : a.X > 0.02 ? 'A' : 'B') : 'Both are melt: no crystals yet',
      (S.setT.A ? 'A took ' + ageSay(S.setT.A) + ' to set' : 'A is cooling') + ' · ' + (S.setT.B ? 'B took ' + ageSay(S.setT.B) : 'B is cooling') + (p.light === 'crystal' ? ' · in this light, crystals show colour; melt and glass stay dark' : ' · daylight'));
  }
  const sizeSay = b => b.mixed ? 'large crystals in a fine paste' : b.size < FINEST ? 'crystals too small to see' : 'crystals ' + mmSay(b.size) + ' across';
  const clockSay = s => s < 90 ? [s.toFixed(0), 'seconds'] : s < 5400 ? [(s / 60).toFixed(0), 'minutes'] : s < 1.7 * DAY ? [(s / 3600).toFixed(0), 'hours'] : s < 1.4 * YR ? [(s / DAY).toFixed(0), 'days'] : [fmtN(+(s / YR).toPrecision(3)), 'years'];

  /* ============================================================
     2 · POUR, BURY, GLUE
     ============================================================ */
  const CUPS = { gravel: { name: 'gravel', loose: 'looseGravel', rock: 'conglomerate', mm: 40, c: '#D98A6A' }, sand: { name: 'sand', loose: 'looseSand', rock: 'sandstone', mm: 2, c: '#F0D28C' }, mud: { name: 'mud', loose: 'looseMud', rock: 'shale', mm: 0.05, c: '#A9A6B8' }, shells: { name: 'shells', loose: 'looseShells', rock: 'limestone', mm: 20, c: '#F6EAD6' } };
  const WATERS = { plain: { name: 'plain water', c: '#8CC4E4', kind: 0 }, lime: { name: 'lime-rich water', c: '#CFE3D2', kind: 6 }, silica: { name: 'silica-rich water', c: '#B9CDE8', kind: 0 }, iron: { name: 'iron-rich water', c: '#D8A47C', kind: 9 } };
  const cupsOf = p => [p.c1, p.c2, p.c3, p.c4].filter(c => c && c !== 'none');
  const POUR = 1.15, SINK = 2.2, AGE = 13, OUT = 2.6;                   // seconds of watching: one cup, the burial, the ages, the core sliding out
  function sedPhase(S) { const n = S.cups.length, t = S.ta, a = n * POUR, b = a + SINK, c = b + AGE; return { n, poured: clamp(t / POUR, 0, n), bury: clamp((t - a) / SINK, 0, 1), age: clamp((t - b) / AGE, 0, 1), out: clamp((t - c - 0.6) / OUT, 0, 1), rinse: clamp((t - c - 0.6 - OUT) / 1.8, 0, 1), done: t > c + 0.6 + OUT + 1.8 }; }
  function sedSetup(S) { S.run = (S.run || 0) + 1; S.cups = cupsOf(S.p); S.sed = M1.sed.start(S.cups); S.myr = 0; S.hist = []; }
  function sedStep(S, dt) {
    const p = S.p, F = sedPhase(S), C = S.sed; if (F.out > 0) return; const depth = p.depth * F.bury;
    if (F.bury > 0) { const d = F.age > 0 ? p.ages * dt / AGE : 0.0; const step = Math.min(d, p.ages - S.myr); M1.sed.step(C, { depth, water: p.water }, Math.max(1e-5, step)); S.myr += Math.max(0, step); }
    const last = S.hist[S.hist.length - 1]; if (F.bury > 0 && (!last || S.ta - last[0] > 0.15)) S.hist.push([S.ta, S.myr, depth].concat(C.layers.map(l => l.gaps)));
  }
  const sedEnd = p => { const k = JSON.stringify([cupsOf(p), p.depth, p.water, p.ages]); if (sedEnd.k === k) return sedEnd.v; const C = M1.sed.start(cupsOf(p)); M1.sed.step(C, { depth: p.depth, water: p.water }, 1e-5); for (let i = 0; i < 60; i++) M1.sed.step(C, { depth: p.depth, water: p.water }, p.ages / 60); sedEnd.k = k; return (sedEnd.v = C.layers.map(l => ({ kind: l.kind, thick: l.thick, gaps: l.gaps, cement: l.cement, stands: l.stands, why: l.why }))); };
  /* the window on one layer: grains pressed closer as the gaps close, then new mineral growing out from every grain */
  function sedWindow(q, S, i) {
    const A = window.A3_7E, l = S.sed.layers[i]; if (!l) return; const ph = Math.round(l.gaps * (1 + l.cement / 100 * 0) * 1), kd = l.kind, tot = clamp((l.total == null ? l.gaps / Math.max(0.05, 1 - l.cement / 100) : l.total), 2, 80), key = S.run + '|' + i + '|' + kd + '|' + Math.round(tot * 1.2);
    if (q.key !== key && S.ta - (q.at0 || -9) > 0.18 || q.lay !== S.run + '|' + i) { q.key = key; q.at0 = S.ta; q.lay = S.run + '|' + i; const P = q.P; P.clear(); P.W = q.mat.U.W.value = 10; const flat = clamp(1 - tot / 63, 0, 0.85), sq = 1 - 0.32 * clamp(1 - tot / 50, 0, 1);
      const put = (n, long, sq2, kindF, r, sd, lay) => { const m = Math.ceil(Math.sqrt(n)); for (let a = 0; a < m; a++) for (let b = 0; b < m; b++) { const h = k => A.hash(a, b, sd + k), x = ((b + 0.5 * (a % 2) + 0.30 * (h(1) - 0.5) + 0.25) / m - 0.5) * 11.4, y = ((a + 0.5 + 0.30 * (h(2) - 0.5)) / m - 0.5) * 11.4, rr = r * (0.72 + 0.55 * h(3)); P.stamp(x, y, -rr, lay ? lay(h(4)) : h(4), long * (0.8 + 0.5 * h(5)), sq2, kindF(h(6)), h(7), rr * 2.2); } };
      if (kd === 'sand') put(150, 1.15, 0.25, u => u < 0.72 ? 0 : u < 0.86 ? 1 : u < 0.97 ? 2 : 3, 0.48, 11); else if (kd === 'gravel') put(56, 1.35, 0.12, () => 12, 0.80, 21); else if (kd === 'mud') put(900, 5.5 - 0.5 * flat, 0.8, u => u < 0.9 ? 7 : 0, 0.15, 31, u => (u - 0.5) * (1 - flat * 0.92)); else put(90, 3.4, 0.05, u => u < 0.86 ? 11 : 6, 0.42, 41, u => (u - 0.5) * (0.9 - 0.5 * flat)); q.base = P.reach(1 - tot / 100); void sq; q.cem = -1; }
    const cem = clamp(l.cement / 100, 0, 1); if (q.cem !== cem) { q.cem = cem; q.top = cem > 0.004 ? q.P.reach(1 - tot / 100 * (1 - cem)) : q.base; }
    q.sync({ R: q.top, Rb: q.base, gap: 1, glue: WATERS[S.p.water].kind === 0 && l.selfGlue === false ? 0 : WATERS[S.p.water].kind, light: S.p.light === 'crystal' ? 1 : 0, hot: 20, turn: S.p.turn * Math.PI / 180 }); q.print(CUPS[kd].name.toUpperCase() + ' · CUP ' + (i + 1), 'this circle is ' + CUPS[kd].mm + ' mm of it');
  }
  const TB = { x: 0.0, r: 0.054, h: 0.375, z0: 0.055 }, LZ = 0.075, CM = LZ / 10, SHX = -0.455, TRY = -0.20, TRX = -0.09;   // CM: metres of bench for each centimetre of layer
  const DISC = 0.0135;
  const SHELF = ['gravel', 'sand', 'mud', 'shells'];
  function drawSedimentary(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, C = S.sed, F = sedPhase(S), look = clamp(p.look, 1, Math.max(1, S.cups.length)) - 1;
    const sc = G.scene(S, 'sed' + S.cups.join(), K => {
      const T = K.T; K.lab({ w: 1.7, d: 0.95 }); const base = K.group({ at: [TB.x, 0, 0] });
      // the tube in its press: base plate, two columns, a crosshead, a porous piston under kilometres of rock
      K.box([0.21, 0.17, 0.040], 'castIron', { in: base, at: [0, 0.01, 0.020], bevel: 0.006 }); K.cyl(TB.r + 0.012, 0.016, 'steel', { in: base, at: [0, 0, 0.040] }); [-1, 1].forEach(q => K.cyl(0.0065, 0.485, 'chrome', { in: base, at: [q * 0.088, 0.045, 0.038] })); K.box([0.225, 0.030, 0.022], 'castIron', { in: base, at: [0, 0.045, 0.525], bevel: 0.004 });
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
        jug.fill(0.012 + 0.16 * clamp((C.waterOut || 0) / 1400, 0, 1), '#8CC4E4', 0.5); bl.fill(0.082, w.c, s.p.water === 'plain' ? 0.30 : 0.62); lab2.paint(s.p.water, (x, W, H) => { x.fillStyle = '#F6F4EC'; x.fillRect(0, 0, W, H); x.fillStyle = '#1B2430'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * 0.30 + 'px "IBM Plex Sans",sans-serif'; const [a, b] = w.name.split(' '); x.fillText(a, W / 2, H * 0.33, W * 0.94); x.fillText(b, W / 2, H * 0.68); });
        // the core on its tray: what is rock stays a drum, what is not slumps when it is rinsed
        const Lc = C.layers.map(l => l.thick * CM), tot = Lc.reduce((a, b) => a + b, 0); let x0 = -tot / 2 - 0.0; core.visible = out > 0; core.position.set(lerp(TB.x - 0.0, TRX, slid), lerp(-0.02, TRY, slid), 0); parts.forEach((q, i) => { const l = C.layers[i], hh = Lc[i], gap = 0.012 * F.rinse, st = l.stands, sl = clamp(F.rinse * 1.5 - 0.15, 0, 1); q.g1.position.set(x0 + (i - (parts.length - 1) / 2) * gap, 0, 0.008); q.rock.visible = st; q.solid.visible = !st && sl < 0.98; q.hs.visible = !st && sl > 0.02; [q.rock, q.solid].forEach(d => { d.scale.set(1, 1, hh / LZ); d.position.set(0, 0, (TB.r - 0.002) * (st ? 1 : 1 - 0.75 * sl)); }); if (!st) { q.solid.scale.x = 1 - 0.75 * sl; } q.hs.position.set(hh / 2, 0, 0); q.hs.scale.set((0.55 + 0.45 * sl) * clamp(hh / 0.075, 0.6, 1.15), 0.62 + 0.20 * sl, 0.3 + 0.7 * sl); x0 += hh; });
        const wet = F.rinse > 0 && F.rinse < 1; can.visible = out > 0.5; let n2 = 0; if (wet) for (let i = 0; i < 200; i++) { const f = (A.hash(i, 5, 3) + s.ta * 2.2) % 1; rose.at(n2++, TRX + (A.hash(i, 6, 3) - 0.5) * (0.04 + 0.40 * f), TRY + 0.02 + (A.hash(i, 7, 3) - 0.5) * (0.03 + 0.07 * f), 0.27 - f * 0.22); } rose.done(n2);
        const lk = clamp(s.p.look, 1, Math.max(1, F.n)) - 1; if (F.poured > lk + 0.5) sedWindow(win, s, lk); else { win.P.clear(); win.lay = null; win.sync({ R: -1, gap: 1, light: s.p.light === 'crystal' ? 1 : 0 }); win.print('CUP ' + (lk + 1), 'not poured yet'); }
        const l = C.layers[lk]; gm.show(F.poured > lk + 0.9 && l ? l.gaps.toFixed(0) : '–', '%', '#8FD0FF', l ? 'of the ' + CUPS[l.kind].name : ''); tm.show(s.myr.toFixed(1), 'million yr', '#FFD36B', 'under ' + (s.p.depth * F.bury).toFixed(1) + ' km of rock');
      };
    }, { radius: 0.8, focus: [0, 0, 0.2], frame: [[-0.555, -0.17, 0.0], [0.575, -0.05, 0.505]], view: { theta: -1.57, phi: 0.30 } });
    G.draw(g, S, sc, { bg: '#141A24' });
    const nar = g.w < K0.NARROW, LB = []; let z = TB.z0; const wide = !nar;
    if (F.out <= 0) C.layers.forEach((l, i) => { const h = l.thick * CM * clamp(F.poured - i, 0, 1); if (F.poured > i + 0.6) LB.push({ at: [TB.x - TB.r, -0.01, z + h / 2], text: CUPS[l.kind].name + (F.bury > 0 ? '  ' + l.thick.toFixed(1) + ' cm' : ''), side: 'l', colour: CUPS[l.kind].c }); z += h; });
    else { const Lc = C.layers.map(l => l.thick * CM), tot = Lc.reduce((a, b) => a + b, 0); let x = TRX - tot / 2; C.layers.forEach((l, i) => { if (F.rinse > 0.75) LB.push({ at: [x + Lc[i] / 2 + (i - (Lc.length - 1) / 2) * 0.012, TRY - 0.03, l.stands ? 0.10 : 0.035], text: l.stands ? CUPS[l.kind].name + ': rock' : CUPS[l.kind].name + ': falls apart', sub: wide ? l.why : null, side: 't', colour: CUPS[l.kind].c }); x += Lc[i]; }); }
    if (wide && F.out <= 0) SHELF.forEach((c, i) => LB.push({ at: i < 2 ? [SHX - 0.035 + i * 0.14, 0.055, 0.25] : [SHX - 0.035 + (i - 2) * 0.14, -0.06, 0.095], text: CUPS[c].name, side: 't' }));
    if (wide && F.bury > 0.6 && F.out <= 0 && p.depth > 0) LB.push({ at: [TB.x + TB.r, 0, z + 0.012 + DISC * 0.6 * p.depth], text: p.depth.toFixed(1) + ' km of rock above', sub: 'each disc stands for 1 km', side: 'r' });
    if (wide && F.age > 0.05 && F.out <= 0) LB.push({ at: [TB.x + 0.135, 0.02, 0.06], text: 'water squeezed out', sub: (C.waterOut || 0).toFixed(0) + ' mL', side: 'r' });
    G.labels(g, S, LB);
    if (F.out <= 0) { SHELF.forEach((c, i) => { const at = i < 2 ? [SHX - 0.035 + i * 0.14, 0.02, 0.19] : [SHX - 0.035 + (i - 2) * 0.14, -0.08, 0.035]; G.handle(g, S, at, 'cup-' + c, { r: 11 }); }); G.handle(g, S, [TB.x, -0.02, F.bury > 0 ? z + 0.012 + DISC * p.depth : TB.z0 + TB.h + 0.075], 'bury'); }
    const st = C.layers.filter(l => l.stands), names = a => a.map(l => CUPS[l.kind].name).filter((v, i, q) => q.indexOf(v) === i).join(' and ');
    K0.header(g, F.rinse > 0.75 ? (st.length === C.layers.length ? 'Every layer stands: the whole core has turned to rock' : st.length ? 'The ' + names(st) + ' stands as rock; the ' + names(C.layers.filter(l => !l.stands)) + ' ' + (C.layers.filter(l => !l.stands).map(l => l.kind).filter((v, i, q) => q.indexOf(v) === i).some(k => k === 'shells') || C.layers.filter(l => !l.stands).map(l => l.kind).filter((v, i, q) => q.indexOf(v) === i).length > 1 ? 'fall' : 'falls') + ' apart' : 'Nothing stands: this core was never rock') : F.out > 0 ? 'The core slides out, and is rinsed once' : F.age > 0 ? 'Under ' + p.depth.toFixed(1) + ' km of rock: ' + CUPS[C.layers[look].kind].name + ' has ' + C.layers[look].gaps.toFixed(0) + ' % gaps left' : F.bury > 0 ? 'Going down: the weight of the rock above squeezes the water out' : F.poured > 0 ? 'Pouring cup ' + Math.min(F.n, Math.floor(F.poured) + 1) + ' of ' + F.n + ': the first one poured lies at the bottom' : 'An empty tube of sea water, and ' + F.n + ' cups to pour',
      S.myr.toFixed(1) + ' million years of ' + p.ages + ' · ' + WATERS[p.water].name + ' in the gaps · rock at ' + (15 + 25 * p.depth).toFixed(0) + ' °C');
  }
  const SETUPS = [{ value: 'igneous', label: 'One melt, two homes', teaches: ['E1.1'] }, { value: 'sedimentary', label: 'Pour, bury, glue', teaches: ['E1.2'] }];
  const BASE = { setup: 'igneous', dA: 0, tA: 5, dB: 6, tB: 1000, melt: 'pale', medium: 'air', lift: 0, light: 'crystal', turn: 0, c1: 'sand', c2: 'mud', c3: 'sand', c4: 'shells', depth: 2, water: 'plain', ages: 10, look: 1 };
  const preset = o => Object.assign({}, BASE, o);
  function setup(S) { S.cam = S.cam || Camera({ theta: -1.57, phi: 0.2, dist: 2, fov: 0.62 }); S.ta = 0; ({ igneous: igSetup, sedimentary: sedSetup })[S.p.setup](S); }
  function step(S, dt) { S.ta += dt; ({ igneous: igStep, sedimentary: sedStep })[S.p.setup](S, dt); }
  const drawStage = (S, g) => ({ igneous: drawIgneous, sedimentary: drawSedimentary })[S.p.setup](S, g);
  L.register({ id: 'g7e-rock-cycle', grade: 7, unit: '7E', topics: ['E1'], subject: 'earth', name: 'The Rock Cycle Machine', chapter: 'Earth’s Materials and Moving Plates', exams: ['NGSS MS-ESS2-1', 'CAST'], is3D: true, bloom: false, autoplay: true, params: preset({}), presets: [], controls: [{ group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] }], setup, step, drawStage, onDrag() {}, plots: [], readouts: () => [], equation: () => '', problems: [], walkthrough: [], quiz: [], notes: '' });
})(window.InsightLab);
