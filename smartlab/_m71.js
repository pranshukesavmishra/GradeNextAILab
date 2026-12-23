/* ============================================================
   7A-1 "The Particle Detective" — THE MODEL, alone. No drawing, no page, no clock, no unseeded chance.
   Six blocks: 1 REVIEW · 2 SHARPER · 3 EVIDENCE · 4 ATOMS · 5 SCALE · 6 CUT.
   SI inside unless the name says otherwise (_um, _cm, _mL, _nm); temperatures in °C (Tc).
   Every constant carries its source. "estimate" = no published number found; do not quote it to a student as a fact.
   Opened and read for this file: Tang et al. 2014 (bromine D), MPI-Mainz atlas (Br₂ colour), NIST/Stull (bromine vapour), Cheng 2008,
   Le Blanc 1907, Langmuir's Table I (reprinted in arXiv 1703.02066), CRC conductivity row, BioNumbers, Harvard mixing demonstration.
   Handbook values quoted from memory, not re-opened (standard, but check before printing one as a citation): Svehla 1962, CRC densities, cell
   edges and ion conductivities, IAPWS viscosity, Segur & Oberstar 1951, Weisenberger & Schumpe 1996, steam tables, USGS oxygen table.
   ============================================================ */
(function () {
  'use strict';
  const M = {};

  /* CODATA 2018 (kB, NA, R exact by definition; F derived), standard gravity, standard atmosphere */
  const KB = 1.380649e-23, NA = 6.02214076e23, RG = 8.314462618, FAR = 96485.33212, G0 = 9.80665, ATM = 101325;
  const TAU = 2 * Math.PI, K0 = 273.15;
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  Object.assign(M, { KB, NA, RG, FAR, G0, ATM });

  /* ---------- seeded chance ---------- (mulberry32: full 32 bits. The old xorshift % 1000003 gave only a
     million different values, so no Gaussian step could exceed 5.3 sigma and long runs repeated steps.) */
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function gauss(r) { let u = 0; while (u < 1e-12) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); }
  function expo(r) { let u = 0; while (u < 1e-15) u = r(); return -Math.log(u); }
  M.rng = rng; M.gauss = gauss;

  /* Abramowitz & Stegun 7.1.26, |error| < 1.5e-7 */
  function erf(x) { const s = x < 0 ? -1 : 1, z = Math.abs(x), t = 1 / (1 + 0.3275911 * z); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z)); }

  /* ============================================================
     1. REVIEW — bromine let into the lower of two gas jars, mouth to mouth
     ------------------------------------------------------------
     WHAT IS IN THE JARS. Two jars, each 6 cm across and 15 cm high. Both are pumped to `air` × 1 atm. Then bromine is let into
     the LOWER one until its own share of the pressure is PBR = 0.02 atm (2 kPa): 0.35 mmol, 56 mg, 0.018 mL of the liquid,
     about one small drop. (Its vapour pressure is 0.23 atm at 20 °C, 0.09 at 0 °C, so all of it is gas at any setting.)
     At that amount the lower jar is plainly orange-brown (brownRGB below).

     IS DIFFUSION THE RIGHT EQUATION? With air: yes. A molecule is knocked every ~24 nm, a 6-millionth of the jar.
     The gases mix at one uniform pressure P, so the mole fraction x obeys dx/dt = D(P) d²x/dz², with D from the
     air–bromine pair whatever the mixture (Chapman–Enskog, first approximation).
     With no air: NO. And the molecules do not fly freely from jar to jar either: at 2 kPa bromine molecules hit EACH
     OTHER every ~2.5 µm. Such hits share out the momentum but cannot stop the crowd, so the bromine rushes up as a
     wind at about the speed of its molecules. Only bromine too thin to see (< ~1e-7 atm) would fly wall to wall.
     Either way the brown is at the top in a thousandth of a second or two (0.6 ms as a wind, 2.6 ms as free fliers); a
     visible amount then sloshes and is even in about two hundredths. (A hand needs 200 ms to draw the plate: here it vanishes at once.)
     So the model has two parts:
       (a) the RUSH, some milliseconds, in which the lower jar's extra pressure pushes the gas up until P is even;
           solved for the airless jar as a kinetic (BGK) equation, molecules on a velocity grid with hits;
       (b) DIFFUSION at the final uniform pressure P = air + PBR/2.
     In the limit of little air (a) fills both jars alone; in the limit of much air (a) moves almost nothing. The old
     model used one diffusion equation with D → Knudsen value in the vacuum: right order (2 ms) by luck, wrong shape,
     and a wrong time for 0.01–0.001 atm, where the bromine's own pressure matters.
     ============================================================ */
  const BR = { M: 0.159808, rhoLiq: 3102.8,                      // kg/mol (IUPAC); kg/m³ at 20 °C (CRC)
    sig: 4.296e-10 };                                             // m, Lennard-Jones diameter, Svehla, NASA TR R-132 (1962)
  const AIR = { M: 0.0289647 };                                  // kg/mol, US Standard Atmosphere 1976
  const JAR = { d: 0.06, h: 0.15, L: 0.30, N: 60, pBr: 0.02 };
  M.BR = BR; M.AIR = AIR; M.JAR = JAR;

  /* bromine vapour pressure, Pa: Antoine, Stull (1947) as in the NIST WebBook; P in bar, T in K; 224–331 K */
  M.brVapour = Tc => 1e5 * Math.pow(10, 2.94529 - 638.258 / (Tc + K0 - 115.144));
  /* mean speed √(8RT/πM), m/s */
  const vbar = (Tc, Mol) => Math.sqrt(8 * RG * (Tc + K0) / (Math.PI * (Mol || BR.M)));
  M.vbar = vbar;

  /* D of bromine in air, m²/s, at total pressure pAtm. Fuller, Schettler & Giddings (1966) with diffusion volumes Br₂ 67.2,
     air 20.1: 0.0911 cm²/s at 293 K. Measured: Andrew (1955) 69 ± 3 Torr cm²/s at 293 K = 0.0908 cm²/s; Brockett (1966) 80 at 301 K;
     Lugg (1968) 81 ± 1 at 298 K (all in Tang, Cox & Kalberer, Atmos. Chem. Phys. 14, 9233, 2014). So D is known to about 12 %. */
  const FUL = 1e-7 * Math.sqrt(1 / (BR.M * 1e3) + 1 / (AIR.M * 1e3)) / Math.pow(Math.cbrt(67.2) + Math.cbrt(20.1), 2);
  const Dfuller = (Tc, pAtm) => FUL * Math.pow(Tc + K0, 1.75) / pAtm;
  /* flight between the side walls, Knudsen D = v̄d/3, joined by Bosanquet 1/D = 1/D_gas + 1/D_wall. At the
     stated amount of bromine the wall term is below 0.1 % at every setting; it is kept so that a trace amount is right too. */
  const Dgas = (Tc, pTot) => 1 / (1 / Dfuller(Tc, Math.max(pTot, 1e-12)) + 3 / (vbar(Tc) * JAR.d));
  M.Dfuller = Dfuller; M.Dgas = Dgas;

  /* Knocks. The collision diameter is the one that makes hard spheres diffuse exactly as measured (Chapman–Enskog,
     D = 3/(8nσ²)·√(kT/2πμ)), so the followed molecule and the brown cloud agree. σ ≈ 0.455 nm; Lennard-Jones
     diameters (Br₂ 0.430, air 0.371, mean 0.400 nm) give a path of 31 nm instead of 24. "Billions a second" either way.
     The old model had 60 nm: it used √2, which is right only among equal molecules. A heavy molecule among light ones
     is hit √(1 + M_Br/M_air) = 2.55 times per own-path, not 1.41 times. */
  const MU = BR.M * AIR.M / (BR.M + AIR.M) / NA;                  // reduced mass, kg
  function sigmaAir(Tc) { const kT = KB * (Tc + K0), n = ATM / kT; return Math.sqrt(3 / (8 * n * Dfuller(Tc, 1)) * Math.sqrt(kT / (TAU * MU))); }
  M.sigmaAir = sigmaAir;
  /* knocks a second on one bromine molecule: from air at pAir atm, from other bromine at pBr atm */
  function hits(Tc, pAir, pBr) {
    const kT = KB * (Tc + K0), s = sigmaAir(Tc), mB = BR.M / NA;
    const air = pAir * ATM / kT * Math.PI * s * s * Math.sqrt(8 * kT / (Math.PI * MU));
    const own = (pBr || 0) * ATM / kT * Math.PI * BR.sig * BR.sig * Math.sqrt(16 * kT / (Math.PI * mB));
    return { air, own, all: air + own, path: vbar(Tc) / (air + own) };
  }
  M.hits = hits;                                                  // {air, own, all: per second; path: mean distance between knocks, m}

  /* ---------- the followed molecule, in one second: flown and ended ---------- */
  M.flew = (Tc, t) => vbar(Tc) * t;                                                    // m of zigzag path
  M.wander = (Tc, pTot, t) => Math.sqrt(16 * Dgas(Tc, pTot) * t / Math.PI);         // m, MEAN straight distance from the start (3-D), no walls

  /* ---------- how brown ----------
     Absorption cross-sections of Br₂ vapour at 298 K, m²: Maric, Burrows & Moortgat (1994), MPI-Mainz Spectral Atlas:
     600 nm 1.758e-24, 550 nm 8.678e-24, 450 nm 4.876e-23. Light left after `path` m of gas, for red, green, blue. */
  const SIG_RGB = [1.758e-24, 8.678e-24, 4.876e-23];
  M.brownRGB = (c, Tc, pBr, path) => { const n = c * (pBr == null ? JAR.pBr : pBr) * ATM / (KB * ((Tc == null ? 20 : Tc) + K0)); return SIG_RGB.map(s => Math.exp(-s * n * (path || JAR.d))); };

  /* ---------- (a) the rush: kinetic equation for bromine alone ----------
     17 speeds k·Δ (k = −8…8, Δ = s/2, s = √(kT/m)); one step moves speed k by exactly k cells, so free flight has no
     numerical smearing. Then the hits: molecules relax to the local Maxwell spread, keeping number and drift (their own hits)
     or losing the drift (hits with the side wall, rate from D_wall = v̄d/3; in dense gas the wall's drag is felt only in a
     thin layer: factor 1/(1 + d/path), estimate). One temperature throughout: a gas that rushes into an empty closed
     vessel ends as warm as it began (Joule). How fast the sloshing dies is approximate (the grid damps it). */
  const NK = 240, KV = 8, NS = 2 * KV + 1, WK = new Float64Array(NS); let WS = 0;
  for (let j = 0; j < NS; j++) { WK[j] = Math.exp(-(j - KV) * (j - KV) / 8); WS += WK[j]; }
  function rushStart(Tc, pBr) {
    const s = Math.sqrt(RG * (Tc + K0) / BR.M), dt = JAR.L / NK / (0.5 * s), f = new Float64Array(NS * NK), h = hits(Tc, 0, pBr);
    for (let j = 0; j < NS; j++) for (let i = 0; i < NK / 2; i++) f[j * NK + i] = WK[j] / WS;
    const rho = new Float64Array(NK); for (let i = 0; i < NK / 2; i++) rho[i] = 1;
    return { f, g: new Float64Array(NS * NK), eo: 1 - Math.exp(-h.own * dt), ew: 1 - Math.exp(-dt * s * s / (vbar(Tc) * JAR.d / 3) / (1 + JAR.d / h.path)), dt, t: 0, rho, prev: rho.slice() };
  }
  function rushStep(R) {
    const f = R.f, g = R.g, eo = R.eo, ew = R.ew; g.fill(0);
    for (let j = 0; j < NS; j++) { const k = j - KV, a = j * NK, m = (NS - 1 - j) * NK; for (let i = 0; i < NK; i++) { const q = i + k; if (q < 0) g[m - 1 - q] += f[a + i]; else if (q >= NK) g[m + 2 * NK - 1 - q] += f[a + i]; else g[a + q] += f[a + i]; } }
    const old = R.prev; R.prev = R.rho; R.rho = old;
    for (let i = 0; i < NK; i++) {
      let r = 0, p = 0; for (let j = 0; j < NS; j++) { const v = g[j * NK + i]; r += v; p += v * (j - KV); }
      old[i] = r; if (r <= 1e-300) continue;
      const u = clamp(p / r, -5, 5), e = Math.exp(u / 4); let z = 0, pw = Math.exp(-KV * u / 4);   // Maxwell spread about the drift u
      for (let j = 0; j < NS; j++) { z += WK[j] * pw; pw *= e; }
      pw = Math.exp(-KV * u / 4); const ro = r / z, rw = r / WS;
      for (let j = 0; j < NS; j++) { const q = j * NK + i; let v = g[q]; v += eo * (ro * WK[j] * pw - v); g[q] = v + ew * (rw * WK[j] - v); pw *= e; }
    }
    R.f = g; R.g = f; R.t += R.dt;
  }
  M.rushStart = rushStart; M.rushStep = rushStep;
  /* time for the top of the upper jar to reach half its final brown in the airless pair, s, at 20 °C (from rushStep; tested).
     Every time in the airless jar goes as 1/speed, so it scales by √(293.15/T). RUSH_EVEN: brown even to ±10 % of the start value. */
  const RUSH_HALF20 = 6.0e-4, RUSH_EVEN20 = 2.2e-2;
  const rushScale = Tc => Math.sqrt(293.15 / (Tc + K0));

  /* ---------- the pair of jars as one state ----------
     gasNew({Tc, air, pBr}) → G; gasAt(G, dt) moves it on by dt real seconds, any size, and returns G.
     G.c: 60 cells bottom → top, brown as a share of the lower jar's brown at the start (1 = start, 0.5 = the even end).
     air: atm left after pumping (1 … 0). Below 1e-4 atm the air layer left at the top is thinner than 2 mm and clears
     faster than the rush itself, so only the rush is solved. */
  const NOAIR = 1e-4;
  function gasNew(o) {
    o = o || {}; const Tc = o.Tc == null ? 20 : o.Tc, air = Math.max(0, o.air == null ? 1 : o.air), pBr = o.pBr || JAR.pBr, N = JAR.N;
    const G = { Tc, air, pBr, P: air + pBr / 2, t: 0, c: new Float64Array(N), rush: null };
    for (let i = 0; i < N / 2; i++) G.c[i] = 1;
    if (air < NOAIR) { G.mode = 'rush'; G.rush = rushStart(Tc, pBr); G.even = false; return G; }
    /* diffusion is solved on cells of equal NUMBER of gas molecules, 0…1 from the floor; after the rush these are equal volumes */
    G.mode = 'diffuse'; G.xi0 = (air + pBr) / (2 * air + pBr); G.x = new Float64Array(N);
    for (let i = 0; i < N; i++) G.x[i] = clamp(G.xi0 * N - i, 0, 1) * pBr / (air + pBr);
    gasDraw(G); return G;
  }
  /* implicit (backward Euler) diffusion: stable at any step, exact in amount */
  const _b = new Float64Array(600);
  function diffuse(x, lam) {
    const n = x.length; let bp = 1 + lam; _b[0] = bp;
    for (let i = 1; i < n; i++) { const m = -lam / bp; bp = 1 + (i < n - 1 ? 2 : 1) * lam + m * lam; _b[i] = bp; x[i] -= m * x[i - 1]; }
    x[n - 1] /= bp; for (let i = n - 2; i >= 0; i--) x[i] = (x[i] + lam * x[i + 1]) / _b[i];
  }
  /* put the cells back in the jars: during the rush the lower jar's gas has swollen only part of the way (time constant 1 ms, from rushStep) */
  function gasDraw(G) {
    const N = JAR.N, x = G.x, zi = G.xi0 + (0.5 - G.xi0) * Math.exp(-G.t / (1e-3 * rushScale(G.Tc)));
    const cum = xi => { const q = clamp(xi, 0, 1) * N, i = Math.min(N - 1, Math.floor(q)); let s = 0; for (let k = 0; k < i; k++) s += x[k]; return s + x[i] * (q - i); };
    const xiOf = z => z <= zi ? G.xi0 * z / zi : G.xi0 + (1 - G.xi0) * (z - zi) / (1 - zi);
    let a = 0; for (let i = 0; i < N; i++) { const b = cum(xiOf((i + 1) / N)); G.c[i] = (b - a) * G.P / G.pBr; a = b; }
  }
  function gasAt(G, dt) {
    if (!(dt > 0)) return G;
    G.t += dt;
    if (G.mode === 'diffuse') {
      const dz = JAR.L / JAR.N, D = Dgas(G.Tc, G.P), lam = D * dt / (dz * dz), n = clamp(Math.ceil(lam / 0.5), 1, 200);
      for (let k = 0; k < n; k++) diffuse(G.x, lam / n);
      gasDraw(G); return G;
    }
    const R = G.rush, r = NK / JAR.N;
    if (!G.even) { let k = 0; while (R.t < G.t && k < 40) { rushStep(R); k++; } }
    if (G.even || R.t < G.t) {                                   // more than 0.8 ms asked for in one call: glide to the even end
      const q = Math.exp(-(G.even ? dt : G.t - R.t) / (6e-3 * rushScale(G.Tc)));
      for (let i = 0; i < NK * NS; i++) { const m = WK[(i / NK) | 0] / WS * 0.5; R.f[i] = m + (R.f[i] - m) * q; }
      for (let i = 0; i < NK; i++) { R.rho[i] = 0.5 + (R.rho[i] - 0.5) * q; R.prev[i] = R.rho[i]; }
      R.t = G.t; if (q < 1e-3 || G.t > 0.1) G.even = true;
    }
    const w = clamp((R.t - G.t) / R.dt, 0, 1);
    for (let i = 0; i < JAR.N; i++) { let s = 0; for (let k = 0; k < r; k++) s += R.prev[i * r + k] * w + R.rho[i * r + k] * (1 - w); G.c[i] = s / r; }
    return G;
  }
  /* brown at the very top as a share of its final value: 0 … 1 (in the airless pair it overshoots 1 for some ms, as the gas sloshes) */
  const topShare = G => G.c[JAR.N - 1] / 0.5;
  /* how far up the UPPER jar the brown reaches, 0 … 1: where it falls to `level` of the starting brown (default 0.25, half the final brown) */
  function brownReach(G, level) { const c = G.c, N = JAR.N, L = level || 0.25; let i = N - 1; while (i >= 0 && c[i] < L) i--; if (i < 0) return 0; const z = i >= N - 1 ? 1 : (i + 0.5 + (c[i] - L) / Math.max(1e-12, c[i] - c[i + 1])) / N; return clamp(2 * z - 1, 0, 1); }
  Object.assign(M, { gasNew, gasAt, topShare, brownReach });
  M.gasAmount = G => G.c.reduce((a, b) => a + b, 0) / JAR.N;    // must stay 0.5

  /* s for the top to become half as brown as it will end. Diffusion part exact (cosine series), rush part from rushStep. */
  function halfTime(Tc, air, pBr) {
    pBr = pBr || JAR.pBr; const rush = RUSH_HALF20 * rushScale(Tc); if (!(air >= NOAIR)) return rush;
    const xi = (air + pBr) / (2 * air + pBr), top = q => { let s = xi; for (let n = 1; n < 400; n++) { const e = Math.exp(-n * n * Math.PI * Math.PI * q); if (e < 1e-14) break; s += 2 / (n * Math.PI) * Math.sin(n * Math.PI * xi) * (n % 2 ? -1 : 1) * e; } return s; };
    let a = 1e-9, b = 1; for (let k = 0; k < 60; k++) { const m = Math.sqrt(a * b); if (top(m) < xi / 2) a = m; else b = m; }
    return rush + b * JAR.L * JAR.L / Dgas(Tc, air + pBr / 2);
  }
  M.halfTime = halfTime; M.rushTimes = Tc => ({ half: RUSH_HALF20 * rushScale(Tc), even: RUSH_EVEN20 * rushScale(Tc) });
  /* gravity: density of bromine at the top over the bottom once settled, no stirring, e^(−MgL/RT): 0.99981. "Heavy" does not matter in a jar. */
  M.topOverBottom = Tc => Math.exp(-BR.M * G0 * JAR.L / (RG * (Tc + K0)));

  /* ---------- one tagged molecule, knock by knock, in 3-D ----------
     Each free flight is drawn from the exponential distribution with the knock rate at the molecule's present speed; each knock is a
     hard-sphere hit with a partner drawn from the moving gas. A heavy molecule is only nudged by one air molecule, so it keeps
     most of its direction: turning it at random at every knock (the usual shortcut) would make it wander 4.5 times too slowly.
     flightNew({seed, Tc, pAir, pBr, jar, at}): jar true = inside the 6 × 30 cm glass (walls send molecules back in a random
     direction at the wall's temperature); false = open gas. flightNext(F) → {x, y, z, t, len, by}: end of the next straight
     flight, m and s, by: 'air' | 'bromine' | 'wall'. F.flown (m), F.knocks. */
  function rateAt(v, n, sig, mp, kT) { const a = Math.sqrt(2 * kT / mp), s = Math.max(1e-6, v / a); return n * Math.PI * sig * sig * a / Math.sqrt(Math.PI) * (Math.exp(-s * s) + (2 * s + 1 / s) * Math.sqrt(Math.PI) / 2 * erf(s)); }
  function flightNew(o) {
    const F = { r: rng(o.seed || 1), Tc: o.Tc == null ? 20 : o.Tc, pAir: o.pAir == null ? 1 : o.pAir, pBr: o.pBr || 0, jar: !!o.jar, t: 0, flown: 0, knocks: 0 };
    const p = o.at || [0, 0, 0]; F.x = p[0]; F.y = p[1]; F.z = p[2];
    const s = Math.sqrt(RG * (F.Tc + K0) / BR.M); F.vx = s * gauss(F.r); F.vy = s * gauss(F.r); F.vz = s * gauss(F.r); return F;
  }
  function flightNext(F) {
    const r = F.r, kT = KB * (F.Tc + K0), mB = BR.M / NA, mA = AIR.M / NA, s = Math.sqrt(kT / mB), v = Math.hypot(F.vx, F.vy, F.vz) || 1e-9;
    const nuA = F.pAir > 0 ? rateAt(v, F.pAir * ATM / kT, sigmaAir(F.Tc), mA, kT) : 0, nuB = F.pBr > 0 ? rateAt(v, F.pBr * ATM / kT, BR.sig, mB, kT) : 0;
    let len = nuA + nuB > 0 ? expo(r) * v / (nuA + nuB) : Infinity, by = r() * (nuA + nuB) < nuA ? 'air' : 'bromine', wall = 0;
    const ux = F.vx / v, uy = F.vy / v, uz = F.vz / v;
    if (F.jar) {
      const R = JAR.d / 2, a = ux * ux + uy * uy, b = F.x * ux + F.y * uy, c = F.x * F.x + F.y * F.y - R * R;
      const side = a > 1e-18 ? (-b + Math.sqrt(Math.max(0, b * b - a * c))) / a : Infinity, end = uz > 0 ? (JAR.L - F.z) / uz : uz < 0 ? -F.z / uz : Infinity;
      const w = Math.max(0, Math.min(side, end)); if (w <= len) { len = w; by = 'wall'; wall = side < end ? 1 : 2; }
    } else if (!isFinite(len)) len = 1;                            // open and empty: just fly 1 m
    F.x += ux * len; F.y += uy * len; F.z += uz * len; F.t += len / v; F.flown += len; F.knocks++;
    if (by === 'wall') {
      const vn = s * Math.sqrt(2 * expo(r)), v1 = s * gauss(r), v2 = s * gauss(r);
      if (wall === 2) { const up = F.z < JAR.L / 2; F.z = up ? 0 : JAR.L; F.vz = up ? vn : -vn; F.vx = v1; F.vy = v2; }
      else { const R = Math.hypot(F.x, F.y) || 1, nx = F.x / R, ny = F.y / R, k = JAR.d / 2 / R; F.x *= k; F.y *= k; F.vx = -nx * vn - ny * v1; F.vy = -ny * vn + nx * v1; F.vz = v2; }
    } else if (nuA + nuB > 0) {
      const mp = by === 'air' ? mA : mB, sp = Math.sqrt(kT / mp), top = v + 5 * sp; let wx, wy, wz, g;
      do { wx = sp * gauss(r); wy = sp * gauss(r); wz = sp * gauss(r); g = Math.hypot(F.vx - wx, F.vy - wy, F.vz - wz); } while (r() * top > g);
      const cz = 2 * r() - 1, sn = Math.sqrt(1 - cz * cz), ph = TAU * r(), q = mp / (mB + mp);
      F.vx = (mB * F.vx + mp * wx) / (mB + mp) + q * g * sn * Math.cos(ph); F.vy = (mB * F.vy + mp * wy) / (mB + mp) + q * g * sn * Math.sin(ph); F.vz = (mB * F.vz + mp * wz) / (mB + mp) + q * g * cz;
    }
    return { x: F.x, y: F.y, z: F.z, t: F.t, len, by };
  }
  /* the slowing to print on the picture: if one average flight takes `sec` seconds on screen, time is slowed this many times */
  const slowFor = (Tc, pAir, pBr, sec) => sec * hits(Tc, pAir, pBr).all;
  /* the same molecule seen from the bench (a gold thread through the jar): positions every dt, m, steps √(2D dt) an axis, glass reflects */
  function roamNew(o) { const p = o.at || [0, 0, 0.05]; return { r: rng(o.seed || 1), Tc: o.Tc == null ? 20 : o.Tc, P: (o.air == null ? 1 : o.air) + (o.pBr || JAR.pBr) / 2, x: p[0], y: p[1], z: p[2], t: 0 }; }
  function roamStep(W, dt) {
    const D = Dgas(W.Tc, W.P), n = clamp(Math.ceil(2 * D * dt / 2.5e-5), 1, 400), s = Math.sqrt(2 * D * dt / n), R = JAR.d / 2;
    for (let k = 0; k < n; k++) { W.x += s * gauss(W.r); W.y += s * gauss(W.r); W.z += s * gauss(W.r); const q = Math.hypot(W.x, W.y); if (q > R) { const m = Math.max(0, 2 * R - q) / q; W.x *= m; W.y *= m; } if (W.z < 0) W.z = -W.z; if (W.z > JAR.L) W.z = 2 * JAR.L - W.z; W.z = clamp(W.z, 0, JAR.L); }
    W.t += dt; return W;
  }
  Object.assign(M, { flightNew, flightNext, slowFor, roamNew, roamStep });

  /* ============================================================
     2. SHARPER — a sealed tube, 1 m tall, holding 100 mL (1 cm = 1 mL), full to the stopper
     ------------------------------------------------------------
     Densities of ethanol + water at 20 °C every 5 % by mass, g/mL: CRC Handbook, "Concentrative properties of aqueous solutions".
     Check used in the tests: the bar-room rule "50 mL ethanol + 53.65 mL water make 100 mL"; Harvard's 250 + 250 → 480 mL.
     ============================================================ */
  const RHO_EW = [0.99820, 0.98938, 0.98187, 0.97514, 0.96864, 0.96168, 0.95382, 0.94494, 0.93518, 0.92472, 0.91384, 0.90258, 0.89113, 0.87948, 0.86766, 0.85564, 0.84344, 0.83095, 0.81797, 0.80424, 0.78934];
  const RHO_W = RHO_EW[0], RHO_E = RHO_EW[20], ME = 46.069, MW = 18.015;
  function rhoEW(w) {                                             // cubic through the table; w = mass fraction of ethanol
    const x = clamp(w, 0, 1) * 20, i = Math.min(19, Math.floor(x)), u = x - i, y = RHO_EW, m = k => k <= 0 ? y[1] - y[0] : k >= 20 ? y[20] - y[19] : (y[k + 1] - y[k - 1]) / 2;
    return (2 * u * u * u - 3 * u * u + 1) * y[i] + (u * u * u - 2 * u * u + u) * m(i) + (3 * u * u - 2 * u * u * u) * y[i + 1] + (u * u * u - u * u) * m(i + 1);
  }
  const lerp = (X, Y, x) => { let i = 0; while (i < X.length - 2 && x > X[i + 1]) i++; return Y[i] + (Y[i + 1] - Y[i]) * clamp((x - X[i]) / (X[i + 1] - X[i]), 0, 1); };
  /* beads and sand: round grains shaken down fill 62 % of their space (loose 0.60 – dense 0.64 random packing), so 38 % is gaps; sand 60 %.
     Glass 2.50, quartz 2.65 g/cm³ (CRC). Furnas (1931): fine grains go into the gaps until the gaps are full. Needs sand at least ~7 times
     finer than the beads. */
  const PACK = { beads: 0.62, sand: 0.60, rhoGlass: 2.50, rhoQuartz: 2.65 };
  /* full mixing of a mL of the first with b mL of the second → {V mL, m g, rho, w} */
  function mixOf(pair, a, b) {
    if (pair === 'beads') { const m = a * PACK.beads * PACK.rhoGlass + b * PACK.sand * PACK.rhoQuartz, V = Math.max(a, b + PACK.beads * a); return { V, m, rho: V ? m / V : 0, w: 0 }; }
    const rA = pair === 'water' ? RHO_W : RHO_E, m = a * rA + b * RHO_W, w = pair === 'water' || !m ? 0 : a * rA / m, rho = rhoEW(w);
    return { V: m / rho, m, rho, w };
  }
  /* Warming. Heat of mixing at 25 °C, J per mole of mixture against mole fraction of ethanol: the shape of the measured curve (minimum about
     −0.8 kJ/mol near x = 0.15: experiment in fig. 5 of arXiv 2406.18707); single table values are estimates. Specific heat
     J/(g·K): water 4.18, ethanol 2.44 (CRC), between them estimates. Check: a bench 250 + 250 mL warms by about 8 °C (Harvard Natural
     Sciences Lecture Demonstrations, "Mixing ethanol and water"). The glass of the tube takes a share: see `glass`. */
  const HX = [0, 0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1], HE = [0, -490, -720, -780, -750, -600, -470, -380, -310, -240, -165, -85, 0];
  const CX = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1], CP = [4.18, 4.30, 4.31, 4.23, 4.08, 3.88, 3.63, 3.36, 3.08, 2.77, 2.44];
  function mixWarm(pair, a, b, glassJperK) {
    if (pair !== 'alcohol' || a <= 0 || b <= 0) return 0;
    const q = mixOf(pair, a, b), nE = a * RHO_E / ME, nW = b * RHO_W / MW;
    return -lerp(HX, HE, nE / (nE + nW)) * (nE + nW) / (q.m * lerp(CX, CP, q.w) + (glassJperK || 0));
  }
  /* swelling of the mixture, per K near 20–30 °C, against mass fraction: ends from CRC (water 0.21e-3, ethanol 1.09e-3), middle estimates */
  const swell = w => lerp([0, 0.2, 0.45, 0.7, 1], [0.21e-3, 0.46e-3, 0.84e-3, 1.0e-3, 1.09e-3], w);
  /* Mixing by turning the tube over: each turn mixes the same share of what is still unmixed. PER_TURN = 2.8 is an ESTIMATE
     (3 turns 66 % done, 10 turns 97 %): it sets how many turns, not how big the gap is. */
  const TUBE = { h: 1.0, V: 100, cmPerMl: 1, perTurn: 2.8 };
  const mixedAfter = n => 1 - Math.exp(-Math.max(0, n) / TUBE.perTurn);
  /* tubeAt({pair:'alcohol'|'water'|'beads', share (0…1 of the FIRST), turns, cooled 0…1}) */
  function tubeAt(o) {
    const pair = o.pair || 'alcohol', a = clamp(o.share == null ? 0.5 : o.share, 0, 1) * TUBE.V, b = TUBE.V - a, q = mixOf(pair, a, b), mixed = mixedAfter(o.turns || 0);
    const lost = (TUBE.V - q.V) * mixed, warm = mixWarm(pair, a, b, 0) * mixed * (1 - (o.cooled || 0)), sw = pair === 'beads' ? 0 : swell(q.w) * warm * q.V;
    return { gap_cm: Math.max(0, lost - sw), gapCool_cm: lost, gapEnd_cm: TUBE.V - q.V, mass_g: q.m, warm_C: warm, mixed, V_mL: TUBE.V - Math.max(0, lost - sw) };
  }
  /* the same molecules in the window: how many of each kind per 100, and the room each has before and after, nm³ */
  function windowOf(share) { const a = share * 100, b = 100 - a, nE = a * RHO_E / ME, nW = b * RHO_W / MW, q = mixOf('alcohol', a, b); return { ethanolPer100: 100 * nE / (nE + nW), waterPer100: 100 * nW / (nE + nW), roomBefore_nm3: 1e21 * 100 / ((nE + nW) * NA), roomAfter_nm3: 1e21 * q.V / ((nE + nW) * NA) }; }
  /* left standing, light alcohol on top of water: only diffusion mixes it. Cells of equal mass, alcohol kept exactly.
     D(w), m²/s: ends and the minimum near 25 mol % (Dullien & Shemilt 1961, Hammond & Stokes 1953 for the shape); values are estimates. */
  const DW = w => 1e-9 * 0.87 * lerp([0, 0.12, 0.22, 0.39, 0.52, 0.63, 0.79, 0.91, 1], [1.24, 0.90, 0.67, 0.42, 0.40, 0.45, 0.65, 0.93, 1.2], w);
  function standNew(share) { const N = 100, a = share * TUBE.V, mE = a * RHO_E, mW = (TUBE.V - a) * RHO_W, m = mE + mW, w = new Float64Array(N); for (let i = 0; i < N; i++) w[i] = 1 - clamp(mW / m * N - i, 0, 1); return { w, m, t: 0 }; }
  function standStep(S, dt) {                                    // any dt; ≤ 60 implicit sub-steps
    const w = S.w, N = w.length, dm = S.m / N, A = 1, n = clamp(Math.ceil(dt / 3600), 1, 60), h = dt / n, a = new Float64Array(N), b = new Float64Array(N), d = new Float64Array(N);
    for (let k = 0; k < n; k++) {                                 // tube 1 cm² across: mass per area = g/cm² → ×10 kg/m²
      for (let i = 0; i < N - 1; i++) { const m = (w[i] + w[i + 1]) / 2, r = rhoEW(m) * 1000; a[i] = r * r * DW(m) * h / Math.pow(dm / A * 10, 2); }
      a[N - 1] = 0; for (let i = 0; i < N; i++) { const l = i ? a[i - 1] : 0; b[i] = 1 + l + a[i]; d[i] = w[i]; if (i) { const q = l / b[i - 1]; b[i] -= q * a[i - 1]; d[i] += q * d[i - 1]; } }
      w[N - 1] = d[N - 1] / b[N - 1]; for (let i = N - 2; i >= 0; i--) w[i] = (d[i] + a[i] * w[i + 1]) / b[i];
    }
    S.t += dt; return S;
  }
  /* gap of a standing tube, cm: the unmixed volume of the same masses minus the volume cell by cell */
  function standGap(S) { let V = 0, V0 = 0; for (const x of S.w) { V += S.m / S.w.length / rhoEW(x); V0 += S.m / S.w.length * (x / RHO_E + (1 - x) / RHO_W); } return V0 - V; }
  Object.assign(M, { rhoEW, RHO_E, RHO_W, PACK, TUBE, mixOf, mixWarm, mixedAfter, tubeAt, windowOf, standNew, standStep, standGap });

  /* ============================================================
     3. EVIDENCE — a grain in water
     ------------------------------------------------------------
     Viscosity of water and of glycerol–water, Pa·s: Cheng, Ind. Eng. Chem. Res. 47, 3285 (2008), eqs 5, 12, 13, 21, 22, checked against
     the author's text; T in °C (0–100), g = mass fraction of glycerol. 95 % of measured points within 5 %.
     ============================================================ */
  function eta(Tc, g) {
    g = clamp(g || 0, 0, 1);
    const mw = 1.790 * Math.exp((-1230 - Tc) * Tc / (36100 + 360 * Tc)); if (!g) return mw * 1e-3;
    const mg = 12100 * Math.exp((-1233 + Tc) * Tc / (9900 + 70 * Tc)), a = 0.705 - 0.0017 * Tc, b = (4.9 + 0.036 * Tc) * Math.pow(a, 2.5), al = 1 - g + a * b * g * (1 - g) / (a * g + b * (1 - g));
    return Math.pow(mw, al) * Math.pow(mg, 1 - al) * 1e-3;
  }
  /* water density, kg/m³, 0–100 °C (Cheng 2008, eq. 26: within 0.02 %) */
  const rhoWater = Tc => 1000 * (1 - Math.pow(Math.abs(Tc - 4) / 622, 1.7));
  const grainD = (Tc, width_um, g) => KB * (Tc + K0) / (3 * Math.PI * eta(Tc, g) * width_um * 1e-6);     // m²/s, Stokes–Einstein; WIDTH, not radius
  /* mean straight hop on the slide in t s, µm: 2-D, mean = √(πDt); the root-mean-square is 13 % larger, √(4Dt) */
  const meanHop_um = (Tc, width_um, g, t) => 1e6 * Math.sqrt(Math.PI * grainD(Tc, width_um, g) * t);
  /* seeded walk: positions at any time step (µm), a mark every `every` s (exactly on time, whatever dt). n grains, each with its own path */
  function walkNew(o) {
    const W = { r: rng(o.seed || 1), Tc: o.Tc == null ? 20 : o.Tc, width_um: o.width_um || 1, g: o.g || 0, every: o.every || 30, t: 0, next: o.every || 30, hops: [], grains: [] }, n = o.n || 1, F = o.field_um || 0;
    for (let i = 0; i < n; i++) { const x = F ? (W.r() - 0.5) * F : 0, y = F ? (W.r() - 0.5) * F : 0; W.grains.push({ x, y, marks: [[x, y]] }); } return W;
  }
  function walkStep(W, dt) {                                     // returns true if marks were made in this step
    let left = dt, rang = false;
    while (left > 1e-12) {
      const h = Math.min(left, W.next - W.t), s = 1e6 * Math.sqrt(2 * grainD(W.Tc, W.width_um, W.g) * h);
      for (const q of W.grains) { q.x += s * gauss(W.r); q.y += s * gauss(W.r); }
      W.t += h; left -= h;
      if (W.t >= W.next - 1e-9) { rang = true; W.t = W.next; for (const q of W.grains) { const p = q.marks[q.marks.length - 1]; W.hops.push([q.x - p[0], q.y - p[1]]); q.marks.push([q.x, q.y]); } W.next += W.every; }
    }
    return rang;
  }
  const meanStep_um = W => W.hops.length ? W.hops.reduce((a, h) => a + Math.hypot(h[0], h[1]), 0) / W.hops.length : NaN;
  /* water molecules reaching a grain each second: number density × mean speed / 4 × area. For a crowded liquid good to the order of size. */
  const waterHits = (Tc, width_m) => rhoWater(Tc) / 0.018015 * NA * vbar(Tc, 0.018015) / 4 * Math.PI * width_m * width_m;
  /* settling speed, µm/s, of a grain of density rho kg/m³ (Stokes). Stone 2650: 1 µm 0.9, 5 µm 22 µm/s, so big stone grains lie on
     the glass within seconds and shiver there (there the glass slows them further, not modelled). */
  const settle_um_s = (Tc, width_um, rho, g) => 1e6 * (rho - rhoWater(Tc)) * G0 * Math.pow(width_um * 1e-6, 2) / (18 * eta(Tc, g));
  /* the dive: a real gold grain 5 nm wide. One screen frame stands for `frame` real seconds (default 1e-10 s: at 60 frames a second time is
     slowed 170 million times). Then the grain really moves ~0.2 nm a frame, and ~9 600 molecules strike it from each of four
     sides (left, right, below, above): count them truly, draw one in a thousand. The uneven part of the count (its size is √N, chance alone) and the move are tied: the
     grain goes the way it was hit more. Impulse check: √N hits of 2mv match what the drag law needs within a factor 2. */
  function diveNew(o) { o = o || {}; return { r: rng(o.seed || 1), Tc: o.Tc == null ? 20 : o.Tc, width: o.width || 5e-9, frame: o.frame || 1e-10, x: 0, y: 0, left: 0, right: 0, below: 0, above: 0, t: 0 }; }
  function diveStep(V) {
    const N = waterHits(V.Tc, V.width) * V.frame, s = Math.sqrt(2 * grainD(V.Tc, V.width * 1e6, 0) * V.frame), ax = gauss(V.r), ay = gauss(V.r), e = Math.sqrt(N / 2);
    V.fromLeft = Math.max(0, Math.round((N / 2 + e * ax) / 2)); V.fromRight = Math.max(0, Math.round((N / 2 - e * ax) / 2)); V.fromBelow = Math.max(0, Math.round((N / 2 + e * ay) / 2)); V.fromAbove = Math.max(0, Math.round((N / 2 - e * ay) / 2));
    V.left += V.fromLeft; V.right += V.fromRight; V.below += V.fromBelow; V.above += V.fromAbove; V.dx = s * ax; V.dy = s * ay; V.x += V.dx; V.y += V.dy; V.t += V.frame; return V;   // m
  }
  /* how uneven the crowd is: typical |left − right| over the total, in time t */
  const uneven = (Tc, width_m, t) => 1 / Math.sqrt(waterHits(Tc, width_m) * t);
  /* Go deeper — Perrin turned Einstein's law round (1908–09): N_A = RTt/(3πη·radius·⟨x²⟩). Pass the hops of a walk (µm) */
  function avogadro(W) { let s = 0; for (const h of W.hops) s += h[0] * h[0] + h[1] * h[1]; const x2 = s / (2 * W.hops.length) * 1e-12; return RG * (W.Tc + K0) * W.every / (3 * Math.PI * eta(W.Tc, W.g) * W.width_um * 0.5e-6 * x2); }
  Object.assign(M, { eta, rhoWater, grainD, meanHop_um, walkNew, walkStep, meanStep_um, waterHits, settle_um_s, diveNew, diveStep, uneven, avogadro });

  /* ============================================================
     4. ATOMS — water boiled, and water taken apart by electricity (Hofmann voltameter)
     ============================================================ */
  /* Conductivity of sodium sulfate, S/m at 20 °C against mol/L: CRC Handbook, "Electrical conductivity of aqueous solutions" (0.5, 1, 2, 5,
     10 % by mass: 5.9, 11.2, 19.8, 42.7, 71.3 mS/cm), as conductivity per mol/L; limit at zero from CRC ion conductivities (Na⁺ 50.1,
     ½SO₄²⁻ 80.0 S cm²/mol at 25 °C). Two per cent more per degree (usual for salts in water; estimate). "No salt" is distilled
     water that has met the air: 1 µS/cm (typical; estimate). */
  const KS = [0, 0.1879, 0.2663, 0.3786, 0.6058, 0.8758], KL = [23.4, 16.7, 15.8, 13.8, 11.6, 9.30];
  const kappa = (conc, Tc) => 1e-4 + conc * lerp(KS, KL, Math.sqrt(Math.max(0, conc))) * (1 + 0.02 * ((Tc == null ? 20 : Tc) - 20));
  /* the cell: 9 cm of solution, 1.6 cm² across (a school voltameter; estimate). Decomposition voltage of sodium sulfate on platinum about
     2.20 V (Le Blanc 1891, in his Text-book of Electro-chemistry, 1907; sulfuric acid 1.67). Around it the current climbs tenfold per 0.24 V
     (two Tafel slopes of 0.12 V; estimate); below 1.23 V, the least that can split water at 25 °C, none. */
  const CELL = { L: 0.09, A: 1.6e-4, E0: 1.229, Vd: 2.20, tafel: 0.24, Iref: 1e-3, armV: 50, armA: 1.6e-4, molSalt: 0.5 };
  function current(V, conc, Tc) {
    if (!(V > CELL.E0)) return 0; const R = CELL.L / (kappa(conc, Tc) * CELL.A); let a = -14, b = 1;
    for (let k = 0; k < 50; k++) { const m = (a + b) / 2, I = Math.pow(10, m), need = CELL.Vd + CELL.tafel * Math.log10(I / CELL.Iref) + I * R; if (Math.max(CELL.E0, need) < V) a = m; else b = m; }
    return Math.pow(10, a) < 2e-13 ? 0 : Math.pow(10, a);
  }
  /* water vapour pressure, Pa: Buck (1981, 1996 form) */
  const pWater = Tc => 611.21 * Math.exp((18.678 - Tc / 234.5) * (Tc / (257.14 + Tc)));
  /* the gas in a tube is wet: it holds water vapour too, so n mol fills nRT/(p − p_water). mL */
  const gasVol_mL = (mol, Tc, p) => mol * RG * (Tc + K0) / ((p || ATM) - pWater(Tc)) * 1e6;
  /* how much gas the water itself can keep, mol per litre and atm at 25 °C: O₂ 1.3e-3 (temperature term 1500 K), H₂ 7.8e-4 (500 K):
     Sander, Henry's-law compilation. Salt pushes gas out: Weisenberger & Schumpe (1996) ion values, 0.5 M sulfate keeps
     about 0.68 (O₂), 0.73 (H₂) of it. (The old fudge O2_DISSOLVES = 0.3 mL ignored hydrogen, warmth and salt.) */
  const HEN = { H: [7.8e-4, 500, -0.0218], O: [1.3e-3, 1500, 0] };
  const canHold = (gas, Tc, conc) => { const h = HEN[gas]; return h[0] * Math.exp(h[1] * (1 / (Tc + K0) - 1 / 298.15)) * Math.pow(10, -conc * (2 * (0.1143 + h[2]) + (0.1117 + h[2]))); };
  /* The state. salt 0…1 of the control = 0…0.5 mol/L. The liquid of each tube (50 mL) starts with what air leaves in it (O₂ at 0.21 atm, no H₂)
     and soaks up gas from the bubbles at KLA = 0.002 per second (estimate), never more than is made. `ready` 0…1: how nearly the
     water is already full of each gas because the machine ran before (default 0.75; 0 = fresh water, then oxygen reads 0.44 of the hydrogen
     at 10 mL instead of 0.48).
     Book-keeping: every molecule made is in the tube, in the water, or still counted as made. */
  const KLA = 0.002;
  function voltNew(o) { o = o || {}; const Tc = o.Tc == null ? 20 : o.Tc, conc = CELL.molSalt * (o.salt == null ? 1 : o.salt), rd = o.ready == null ? 0.75 : o.ready; return { Tc, conc, t: 0, q: 0, I: 0, V: o.V || 0, madeH: 0, madeO: 0, inH: 0, inO: 0, wetH: 0, wetO: 0, cH: rd * canHold('H', Tc, conc), cO: Math.max(0.21, rd) * canHold('O', Tc, conc), full: false }; }
  function voltStep(S, dt, V) {
    if (V != null) S.V = V; const n = clamp(Math.ceil(dt / 5), 1, 200), h = dt / n, L = CELL.armV * 1e-3;
    for (let k = 0; k < n && !S.full; k++) {
      S.I = current(S.V, S.conc, S.Tc); const dH = S.I * h / (2 * FAR), dO = dH / 2; S.q += S.I * h; S.madeH += dH; S.madeO += dO;
      const f = 1 - Math.exp(-KLA * h), sH = Math.min(dH, Math.max(0, canHold('H', S.Tc, S.conc) - S.cH) * L * f), sO = Math.min(dO, Math.max(0, canHold('O', S.Tc, S.conc) - S.cO) * L * f);
      S.cH += sH / L; S.cO += sO / L; S.wetH += sH; S.wetO += sO; S.inH += dH - sH; S.inO += dO - sO; S.t += h;
      if (gasVol_mL(S.inH, S.Tc) >= CELL.armV) S.full = true;
    }
    S.H_mL = gasVol_mL(S.inH, S.Tc); S.O_mL = gasVol_mL(S.inO, S.Tc);
    /* the ledger: atoms and electrons, mol; masses, g */
    S.water_mol = S.madeH; S.water_g = S.madeH * 18.01528; S.H2_g = S.madeH * 2.01588; S.O2_g = S.madeO * 31.9988; S.electrons_mol = S.q / FAR; return S;
  }
  Object.assign(M, { kappa, CELL, current, pWater, gasVol_mL, canHold, voltNew, voltStep });
  /* the spring scale, kJ/mol: one molecule out of liquid water 44.0 at 25 °C (40.7 at 100 °C); first O–H bond of water 497, mean of the two 461.5
     (CRC; Luo). Splitting water into H₂ + ½O₂ costs 285.8 net at 25 °C, less than the bonds because new H–H and O=O bonds pay back. */
  M.PULL = { molecule: 44.0, molecule100: 40.68, bondFirst: 497.1, bondMean: 461.5, split: 285.83 };
  /* energy for 1 g: boiling it from Tc (heat 4.19 J/gK, then 2257 J/g: steam tables) against splitting it; `supply` = electrical energy really used at V volts */
  const boil_kJ_g = Tc => 4.19e-3 * (100 - Tc) + 2.257, SPLIT_kJ_g = 285.83 / 18.01528;
  M.boil_kJ_g = boil_kJ_g; M.SPLIT_kJ_g = SPLIT_kJ_g; M.supply_kJ_g = V => 2 * FAR * V / 18.01528 / 1000;
  /* steam at 100 °C and 1 atm: 1.673 L a gram (steam tables), 1 603 times the water's volume at 100 °C, 1 670 at 20 °C */
  M.STEAM_L_g = 1.673;
  M.steamToWater_mL = steam_mL => steam_mL / 1.673 / 1000 / RHO_W;   // liquid left when the tube has cooled
  /* what is left in a sealed-over-water tube after cooling to Tc, mL. what: 'steam' (all condenses, the tube refills) or 'gas' (V measured at 100 °C, dry) */
  M.afterCooling_mL = (what, V100_mL, Tc) => what === 'steam' ? 0 : V100_mL * (Tc + K0) / 373.15 * ATM / (ATM - pWater(Tc));

  /* ============================================================
     5. SCALE — a drop of thinned oil on water
     ------------------------------------------------------------
     Room per molecule on the water: Langmuir, J. Am. Chem. Soc. 39, 1848 (1917), Table I: oleic acid 46, triolein 126 (× 10⁻¹⁶ cm²), film heights
     11.2 and 13.0 × 10⁻⁸ cm. Densities (CRC) 0.8935 and, olive oil, 0.911 g/mL. The film's height is NOT the length of the molecule: stretched
     out, oleic acid is about 2 nm long (1.97 nm on school sheets); in a film left free to spread it lies tilted and bent.
     Paraffin (mineral) oil has no end that holds on to water: spreading coefficient of hexadecane −8 to −9 mN/m. It sits as a lens.
     Lens tensions, mN/m: water 72.8 (CRC), oil 27.5, oil/water 53 (hexadecane, standing in for paraffin oil: estimate).
     ============================================================ */
  const OILS = { oleic: { name: 'oleic acid', Mol: 282.46, rho: 0.8935, a: 0.46e-18 }, olive: { name: 'olive oil', Mol: 885.4, rho: 0.911, a: 1.26e-18 }, paraffin: { name: 'paraffin oil', Mol: 226.4, rho: 0.85, a: 0 } };
  const TRAY = { w: 0.45, l: 0.60 }, POND = { area: 2023.4, spoon_mL: 5 };       // m; half an acre in m²; a modern teaspoon (Franklin's was 2 to 5 mL)
  const layer = oil => { const o = OILS[oil]; return o.a ? o.Mol / o.rho * 1e-6 / NA / o.a : NaN; };        // m, one layer of molecules
  /* a small non-spreading drop: two round caps, edge angles from the three tensions (Neumann); never thicker than the 3.4 mm a wide puddle has */
  function lens(V) {
    const w = 72.8, o = 27.5, i = 53, a = Math.acos((w * w + o * o - i * i) / (2 * w * o)), b = Math.asin(o * Math.sin(a) / i), cap = q => { const t = Math.tan(q / 2); return Math.PI / 6 * t * (3 + t * t); };
    let R = Math.cbrt(V / (cap(a) + cap(b))), h = R * (Math.tan(a / 2) + Math.tan(b / 2)); if (h > 3.4e-3) { h = 3.4e-3; R = Math.sqrt(V / h / Math.PI); } return { d: 2 * R, h };
  }
  /* dropsPerMl 50 (0.020 mL a drop) needs a dropper with a wide tip: alcohol holds together a third as well as water, and from a thin tip
     (2 mm across) falls at about 0.012 mL, 85 a mL. dropVol_mL gives Tate's law with the Harkins–Brown share 0.65 (estimate); alcohol 22.3 mN/m, 0.789. */
  const dropVol_mL = tipWidth => 0.65 * Math.PI * tipWidth * 0.0223 / (789 * G0) * 1e6;
  /* filmOf({oil, drops, dilution: 1 part in …, dropsPerMl, place:'tray'|'pond', spoon_mL}) — the film at rest */
  function filmOf(o) {
    const oil = o.oil || 'oleic', pond = o.place === 'pond', V = pond ? (o.spoon_mL || POND.spoon_mL) * 1e-6 : (o.drops || 0) / (o.dropsPerMl || 50) * 1e-6 / (o.dilution || 1000), room = TRAY.w * TRAY.l;
    if (oil === 'paraffin') { const q = lens(V); return { V, spreads: false, thick: q.h, d: q.d, area: Math.PI * q.d * q.d / 4, atWalls: false, full: false, layers: NaN, molecules: V * 0.85e6 / 226.4 * NA }; }
    /* the pond follows Franklin's own note, half an acre from one teaspoon, so the calm area grows with the oil and the depth stays about two layers */
    const h = layer(oil), free = V / h, full = !pond && free >= room, area = pond ? POND.area * V / (POND.spoon_mL * 1e-6) : full ? room : free, d = Math.sqrt(4 * area / Math.PI);
    return { V, spreads: true, thick: V / area, d, area, full, atWalls: !pond && d >= TRAY.w, layers: V / area / h, molecules: V * OILS[oil].rho * 1e6 / OILS[oil].Mol * NA };
  }
  /* the edge of the patch while it runs out: surface-tension spreading, R = (S²t³/ρη)^¼ (Fay 1969, his constant ~1), S = 30 mN/m; it stops at one layer. s → m */
  const patchAt = (film, t) => film.spreads ? Math.min(film.d, 2 * Math.pow(0.03 * 0.03 * t * t * t / (998 * 1.0e-3), 0.25)) : film.d;
  const patchTime = film => film.spreads ? Math.pow(Math.pow(film.d / 2, 4) * 998e-3 / 9e-4, 1 / 3) : 0;        // s to come to rest (0.3–1 s: show it slowed)
  /* what a student gets: volume over the area of a circle whose width was read with a ruler, m (width in cm, read to 0.5 cm unless `step_cm`) */
  const thickFromRuler = (V, width_cm, step_cm) => { const s = step_cm || 0.5, d = Math.round(width_cm / s) * s / 100; return V / (Math.PI * d * d / 4); };
  Object.assign(M, { OILS, TRAY, POND, layer, lens, dropVol_mL, filmOf, patchAt, patchTime, thickFromRuler });

  /* ============================================================
     6. CUT — a strip halved again and again
     ------------------------------------------------------------
     Distance between touching atoms at 20–25 °C, m, from X-ray cell edges (CRC Handbook, "Crystal structures and lattice parameters of the
     elements"): Au 4.0782, Cu 3.6146, Al 4.0496, Pb 4.9502 Å (edge/√2), Fe 2.8665 Å (edge·√3/2).
     ============================================================ */
  const METALS = { gold: 4.0782e-10 / Math.SQRT2, copper: 3.6146e-10 / Math.SQRT2, iron: 2.8665e-10 * Math.sqrt(3) / 2, aluminium: 4.0496e-10 / Math.SQRT2, lead: 4.9502e-10 / Math.SQRT2 };
  const STRIPS = [0.01, 0.28, 100, 4.0e7];                      // m; 40 000 km: round the Earth (40 075 km at the equator, WGS 84)
  const afterCuts = (L0, n, keep) => L0 * Math.pow(keep || 0.5, n);       // m, arithmetic only
  /* whole atoms along the strip after n cuts: a real knife passes between atoms, so the count is whole and never below one */
  const atomsAlong = (L0, metal, n, keep) => Math.max(1, Math.round(afterCuts(L0, n, keep) / METALS[metal || 'gold']));
  /* the cut that leaves one atom: the first n with fewer than 1.5 atom-widths left */
  function lastCut(L0, metal, keep) { let n = 0; while (afterCuts(L0, n, keep) / METALS[metal || 'gold'] >= 1.5) n++; return n; }
  /* real things, m. src in each line */
  const THINGS = [
    { key: 'nail', name: 'a small fingernail, across', size: 9e-3, src: 'nail widths 8.4–12.4 mm, adult women, all ten nails: J. Cosmet. Sci. 68 (2017) atlas' },
    { key: 'sand', name: 'a grain of sand', size: 0.25e-3, src: 'fine/medium border on the Wentworth scale' },
    { key: 'hair', name: 'a hair, across', size: 7e-5, src: '17–181 µm: BioNumbers 106856; 70 µm is a usual middle (estimate)' },
    { key: 'redcell', name: 'a red blood cell, across', size: 7.7e-6, src: 'BioNumbers 108239' },
    { key: 'bacterium', name: 'a gut bacterium (E. coli), long', size: 2.0e-6, src: '1.94–2.72 µm: BioNumbers 100001' },
    { key: 'virus', name: 'a flu virus, across', size: 1.0e-7, src: 'about 100 nm (review values 90–120 nm)' },
    { key: 'polio', name: 'a polio virus, one of the smallest', size: 3.0e-8, src: '28–30 nm (reviews of picornaviruses)' },
    { key: 'dna', name: 'the DNA thread, across', size: 2.0e-9, src: 'about 2 nm (Watson & Crick 1953: radius 1 nm)' },
    { key: 'atom', name: 'one gold atom', size: METALS.gold, src: 'CRC cell edge 4.0782 Å / √2' }
  ];
  /* the cut after which the strip is nearest in length (by ratio) to a thing, and the first cut that makes it shorter */
  const cutNear = (L0, size, keep) => Math.max(0, Math.round(Math.log(L0 / size) / -Math.log(keep || 0.5)));
  const cutBelow = (L0, size, keep) => { let n = 0; while (afterCuts(L0, n, keep) >= size) n++; return n; };
  /* beaten gold leaf is about 0.1 µm thick (estimate, commonly quoted): some 350 atoms. After cut 22 the 28 cm strip is shorter than it is thick. */
  const LEAF = 1.0e-7;
  Object.assign(M, { METALS, STRIPS, THINGS, LEAF, afterCuts, atomsAlong, lastCut, cutNear, cutBelow });

  if (typeof module !== 'undefined') module.exports = M;
})();
