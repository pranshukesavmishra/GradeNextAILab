/* ============================================================
   GRADE 7 · UNIT A · ATOMS AND THE STRUCTURE OF MATTER
   7A-1  The Particle Detective
   (A1.1 Reviewing the particle model; A1.2 Why chemistry needs a sharper
    picture; A1.3 Evidence that particles are real; A1.4 Particles versus
    atoms; A1.5 Scale of the atom)

   Six cases, each asks matter one question:
     review   — two pairs of gas jars on one clock, one with normal air, one
                pumped: brown bromine wanders up in a quarter of an hour, or
                in a blink. Molecules fly fast; the air knocks them about.
     sharper  — 50 mL of alcohol on 50 mL of water in a flask full to the
                stopper. Turn it over: a gap of 3.5 mL opens and not a gram
                is missing. Dots that are all alike cannot do this.
     evidence — Brown's own test (1827): stone dust shivers in still water
                exactly like specks from a flower. Mark a grain every 30 s.
     atoms    — the bubbles in boiling water are water. The bubbles that
                electricity makes are two new gases, 2 to 1.
     scale    — one drop of thinned oil on a dusted tray, a ruler, and the
                film is one layer of molecules thick. Franklin's pond (1774).
     cut      — a strip of gold leaf halved again and again: about thirty
                cuts to one atom.
   The model (M) computes everything and draws nothing; it and the
   registration load without a page (the tests run them in a bare VM).
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;


  /* ============================================================
     THE MODEL — no drawing, no page, no clock, no unseeded chance. SI inside unless the name says
     otherwise (_um, _cm, _mL, _nm); temperatures in °C (Tc). Every constant carries its source;
     “estimate” = no published number found. Tests: app/src/curriculum/ms/g7a.test.ts
     ============================================================ */
  const M = (() => {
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
    return M;
  })();

  M.pull = { molecule: 1, bond: M.PULL.bondFirst / M.PULL.molecule };          // in pulls that free one whole molecule from the liquid
  M.atomsLong = (len, metal) => len / M.METALS[metal];
  M.fullDrop = () => 0.02e-6 / M.layer('oleic');                                 // m² that one unthinned drop would cover

  /* ============================================================
     SET-UPS AND STATE
     ============================================================ */
  const SETUPS = [
    { value: 'review', label: 'Brown gas in two jars', teaches: ['A1.1'] },
    { value: 'sharper', label: 'Turn the flask over', teaches: ['A1.2'] },
    { value: 'evidence', label: 'Is it alive?', teaches: ['A1.3'] },
    { value: 'atoms', label: 'What is in the bubbles?', teaches: ['A1.4'] },
    { value: 'scale', label: 'A drop on a tray', teaches: ['A1.5'] },
    { value: 'cut', label: 'Cut it in half, again', teaches: ['A1.5'] }
  ];
  const AIRS = [{ f: 1, say: 'normal air' }, { f: 0.5, say: 'half the air' }, { f: 0.25, say: 'a quarter of the air' }, { f: 0.1, say: 'a tenth of the air' }, { f: 0.01, say: 'a hundredth of the air' }, { f: 0.001, say: 'a thousandth of the air' }, { f: 0, say: 'almost no air' }];
  /* what each tab opens with: nothing done yet */
  const OPEN = {
    review: { plate: 'in', air: 0, TB: 20, film: 'fast', follow: true }, sharper: { pair: 'alcohol', share: 50, turns: 0 }, evidence: { dust: 'stone', wid: 1, Tw: 20, gly: 0, auto: 'hand' },
    atoms: { machine: 'flame', heat: 0.8, tube: 'hot', volts: 0, salt: 0.6, test: 'none' }, scale: { place: 'tray', drops: 0, oil: 'oleic', dil: 1000, spoon: 5, ruler: 'aside', mark: 0 }, cut: { strip: 'page', metal: 'gold', keep: 2, cuts: 0 }
  };
  const BASE = Object.assign({ setup: 'review', pre: 0, near: 'bench', live: 0 }, ...SETUPS.map(s => OPEN[s.value]));
  const preset = o => Object.assign({}, BASE, o, { pre: 1 });
  const is = (...v) => S => v.indexOf(S.p.setup) >= 0;
  const EVERY = 30, ERATE = 60, CUTS_MAX = 60;

  const REST = { plate: 'in', turns: 0, tube: 'hot', test: 'none', drops: 0, ruler: 'aside', mark: 0, cuts: 0 }, handOf = p => Object.keys(REST).map(k => p[k]).join();
  /* a new view is framed afresh: another tab, another machine or place, or a closer look at the molecules */
  const viewOf = p => [p.setup, p.setup === 'atoms' ? p.machine : p.setup === 'scale' ? p.place : '', p.near].join();
  const camFit = S => { const view = viewOf(S.p); if (!S.cam || S.camFor !== view) { S.cam = Camera({ theta: -1.5, phi: 0.2, dist: 0.9, target: [0, 0, 0.1], fov: 0.62 }); S.cam.minDist = 0.15; S.cam.maxDist = 6; S.camFor = view; } };
  /* what a run is made with: change any of it by hand and the run starts again from nothing done, so it can be predicted first */
  const MAKE = { review: ['air', 'TB', 'film'], sharper: ['pair', 'share'], evidence: [], atoms: ['machine', 'salt'], scale: ['place', 'oil', 'dil', 'spoon'], cut: ['strip', 'metal', 'keep'] }, makeOf = p => p.setup + MAKE[p.setup].map(k => p[k]).join();
  function setup(S) {
    const p = S.p;
    if (!p.pre && S.cam && S._su !== undefined && S._su !== p.setup) Object.assign(p, OPEN[p.setup], { near: 'bench' });          // another tab opens with nothing done
    else if (!p.pre && !S.t && S._su === p.setup && S._hand === handOf(p)) Object.assign(p, REST);      // Reset (nothing changed, the clock at zero) puts the hands back
    else if (!p.pre && S.cam && S._su === p.setup && S._make !== makeOf(p)) Object.assign(p, REST, { volts: 0 });
    S.live = !!p.live; p.live = 0; p.pre = 0; S._su = p.setup; S._hand = handOf(p); S.log = S.log || { review: {}, sharper: {}, evidence: {}, scale: {}, pull: {}, seen: {} };
    S.ts = 0; S.ta = 0; S.hist = [];
    ({ review: setReview, sharper: setSharper, evidence: setEvidence, atoms: setAtoms, scale: setScale, cut: setCut })[p.setup](S);
    S._make = makeOf(p); camFit(S);
  }
  const stepper = { review: stepReview, sharper: stepSharper, evidence: stepEvidence, atoms: stepAtoms, scale: stepScale, cut: stepCut };
  function step(S, dt) { S.ta += dt; stepper[S.p.setup](S, dt); S._hand = handOf(S.p); const k = seenKey(S.p); if (!S.log.seen[k] && ASK[S.p.setup](S).done(S)) S.log.seen[k] = 1; }
  /* the words, graphs and meters that would give a result away wait until the student has seen it happen */
  const seenKey = p => p.setup + (p.setup === 'atoms' ? p.machine : p.setup === 'scale' ? p.place : ''), seen = S => !!S.log && !!S.log.seen[seenKey(S.p)];
  const quat = r => { const u = r(), a = Math.sqrt(1 - u), b = Math.sqrt(u), v = r() * TAU, w = r() * TAU; return [a * Math.sin(v), a * Math.cos(v), b * Math.sin(w), b * Math.cos(w)]; };

  /* ---------- 1. review ---------- */
  const BOX = 260, NMS = 0.6;                                             // nm across the window; 1 m/s shown as 0.6 nm a second: 1.7 billion times slower
  function setReview(S) {
    const p = S.p, f = AIRS[p.air].f; S.plateU = p.plate === 'out' ? 1 : 0; S.outT = p.plate === 'out' ? 1 : 0;
    S.A = M.gasNew({ Tc: 20, air: 1 }); S.B = M.gasNew({ Tc: p.TB, air: f }); S.A.half = S.B.half = null; S.hA = M.halfTime(20, 1); S.hB = M.halfTime(p.TB, f);
    const h = M.JAR.h, st = [0.004, -0.006, h * 0.72]; S.walk = [[st], [st]]; S.roam = [M.roamNew({ seed: 11, Tc: 20, air: 1, at: st }), M.roamNew({ seed: 23, Tc: p.TB, air: f, at: st })]; S.wt = 0;
    const r = M.rng(77), m = [], n = Math.round(1300 * f), c = BOX / 2, v = 470 * NMS * 0.627; for (let i = 0; i < n; i++) m.push([r() * BOX, r() * BOX, r() * BOX, v * M.gauss(r), v * M.gauss(r), v * M.gauss(r)]);
    S.box = { m, F: M.flightNew({ seed: 5, Tc: p.TB, pAir: f, pBr: 0.01 }), p: [c, c, c], from: [c, c, c], to: null, u: 0, wp: [[c, c, c]], path: [[c, c, c], [c, c, c]], knocks: 0 }; boxNext(S.box);
  }
  /* the followed molecule, knock by knock from the model's own flights; the window travels with it */
  function boxNext(Q) { const F = Q.F, x = F.x, y = F.y, z = F.z, t = F.t; M.flightNext(F); Q.from = Q.p.slice(); Q.to = [F.x - x, F.y - y, F.z - z].map((d, i) => Q.p[i] + d * 1e9); Q.T = Math.max(1e-4, (F.t - t) * 1e9 * NMS); Q.u = 0; }
  function boxStep(S, dt) {
    const Q = S.box, c = BOX / 2; Q.m.forEach(a => { for (let k = 0; k < 3; k++) a[k] = ((a[k] + a[k + 3] * dt) % BOX + BOX) % BOX; });
    let left = dt, n = 0; while (left > 1e-9 && n++ < 40) { const h = Math.min(left, Q.T * (1 - Q.u)); Q.u += h / Q.T; left -= h; Q.p = Q.from.map((v, i) => v + (Q.to[i] - v) * Q.u); if (Q.u >= 1 - 1e-9) { Q.wp.push(Q.p.slice()); Q.knocks++; boxNext(Q); } }
    const g = 1 - Math.exp(-dt * 1.8), mv = (q, d) => { for (let i = 0; i < 3; i++) q[i] -= d[i]; }, d = Q.p.map(v => (v - c) * g); [Q.p, Q.from, Q.to].concat(Q.wp).forEach(q => mv(q, d)); Q.m.forEach(a => { for (let i = 0; i < 3; i++) a[i] = ((a[i] - d[i]) % BOX + BOX) % BOX; }); if (Q.wp.length > 260) Q.wp.shift();
    const inn = q => q.every(v => v > 1 && v < BOX - 1), P = Q.wp.concat([Q.p]); let i0 = P.length - 1; while (i0 > 0 && inn(P[i0 - 1])) i0--; Q.path = P.slice(i0);
    if (i0 > 0) { const a = P[i0], z = P[i0 - 1]; let t = 1; for (let j = 0; j < 3; j++) { const e = z[j] - a[j]; if (e > 0) t = Math.min(t, (BOX - a[j]) / e); else if (e < 0) t = Math.min(t, -a[j] / e); } Q.path = [a.map((v, j) => v + (z[j] - v) * Math.max(0, t))].concat(Q.path); }
  }
  function stepReview(S, dt) {
    const p = S.p; boxStep(S, dt);
    if (p.plate === 'out') { S.plateU = Math.min(1, S.plateU + dt / 0.5); if (S.plateU >= 1) S.outT += dt; } else return;
    if (S.plateU < 1) return;
    const slow = p.film === 'slow', h = dt * (slow ? 1 / 2000 : 60), END = slow ? 0.03 : Math.max(1500, 1.6 * S.hB); if (S.ts >= END) return;
    M.gasAt(S.A, h); M.gasAt(S.B, h); S.ts += h; if (S.A.half == null && S.ts >= S.hA) S.A.half = S.hA; if (S.B.half == null && S.ts >= S.hB) { S.B.half = S.hB; S.log.review[p.air + '|' + p.TB] = [AIRS[p.air].f, S.hB, p.TB]; }
    S.wt += h; if (!slow) while (S.wt >= 1) { S.wt -= 1; S.roam.forEach((W, i) => { if (AIRS[i ? p.air : 0].f < 0.05) return; M.roamStep(W, 1); S.walk[i].push([W.x, W.y, W.z]); if (S.walk[i].length > 900) S.walk[i].shift(); }); }
    const every = slow ? 2e-4 : 6; if (!S.hist.length || S.ts - S.hist[S.hist.length - 1][0] >= every) S.hist.push([S.ts, M.topShare(S.A), M.topShare(S.B)]);
  }

  /* ---------- 2. sharper ---------- */
  const TURN = 0.95;
  function relax(P, box, it) {                                              // soft balls pushed apart until they fit
    for (let k = 0; k < it; k++) for (let i = 0; i < P.length; i++) { const a = P[i]; for (let j = i + 1; j < P.length; j++) { const b = P[j], dx = b.p[0] - a.p[0], dy = b.p[1] - a.p[1], dz = b.p[2] - a.p[2], d0 = a.r + b.r, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= d0 * d0 || d2 < 1e-12) continue; const d = Math.sqrt(d2), f = (d0 - d) / d * 0.35; a.p[0] -= dx * f; a.p[1] -= dy * f; a.p[2] -= dz * f; b.p[0] += dx * f; b.p[1] += dy * f; b.p[2] += dz * f; } for (let c = 0; c < 3; c++) a.p[c] = clamp(a.p[c], a.lo[c] + a.r, a.hi[c] - a.r); }
  }
  /* the window: the two liquids' true numbers of molecules in the room they really fill, before (two layers) and after */
  const _pk = {};
  function packOf(p) {
    const key = p.pair + '|' + p.share; if (_pk[key]) return _pk[key]; const r = M.rng(5 + p.share * 7), W = 0.118, Z = 0.110, sc = 0.06, end = M.tubeAt({ pair: p.pair, share: p.share / 100, turns: 99 });
    if (p.pair === 'beads') {      // sand grains: as many as fill their share, then the same grains in the gaps and above the beads
      const zS = Z * p.share / 100, R = 0.0105, nB = Math.round(W * W * zS * M.PACK.beads / (4.18879 * R * R * R)), big = [], lo = [-W / 2, -W / 2, 0], hi = [W / 2, W / 2, Math.max(zS, 2 * R)]; for (let i = 0; i < nB; i++) big.push({ p: [(r() - 0.5) * W, (r() - 0.5) * W, r() * hi[2]], r: R, lo, hi }); relax(big, 0, 60);
      const s = 0.0040, zE = Z * end.V_mL / 100, out = [], free = [], a = 2 * s * 0.98, cl = (x, y, z) => big.every(b => Math.hypot(b.p[0] - x, b.p[1] - y, b.p[2] - z) > R + s * 0.55); let row = 0;
      for (let z = s; z < zE - s * 0.5; z += a * 0.82, row++) for (let x = -W / 2 + s + (row % 2) * s; x < W / 2 - s; x += a) for (let y = -W / 2 + s + (row % 2) * s; y < W / 2 - s; y += a) if (cl(x, y, z)) free.push([x, y, z]); for (let k = 0; free.length < 3400 && k < 6000; k++) { const q = [(r() - 0.5) * (W - 2 * s), (r() - 0.5) * (W - 2 * s), s + r() * (zE - 2 * s)]; if (cl(q[0], q[1], q[2])) free.push(q); }
      for (let z = zS + s, q = 0; z < Z - s * 0.4; z += a * 0.82, q++) for (let x = -W / 2 + s + (q % 2) * s; x < W / 2 - s; x += a) for (let y = -W / 2 + s + (q % 2) * s; y < W / 2 - s; y += a) out.push({ a: [x, y, z], h: r() }); const n = Math.min(out.length, 3400), pick = out.map(m => ({ a: m.a.map((v, i) => v + (r() - 0.5) * s * (i === 2 ? 0.5 : 0.9)), h: m.h })).slice(0, n); pick.forEach((m, i) => { m.b = free[Math.floor(i * free.length / n)].map((v, j) => v + (r() - 0.5) * s * (j === 2 ? 0.4 : 0.8)); });
      return (_pk[key] = { big: big.map(b => b.p), sm: pick });
    }
    const vol = W * W * Z / (sc * sc * sc), w = M.windowOf(p.pair === 'water' ? 0 : p.share / 100), n = vol / w.roomBefore_nm3 * 0.93, nE = p.pair === 'water' ? 0 : Math.round(n * w.ethanolPer100 / 100), nW = Math.round(n - nE), zb = Z * (1 - p.share / 100), P = [], Zend = Z * end.V_mL / 100;
    for (let i = 0; i < nE + nW; i++) { const e = i < nE, f = e || (p.pair === 'water' && i < nW * p.share / 100), R = (e ? 0.245 : 0.160) * sc, lo = [-W / 2, -W / 2, f ? zb : 0], hi = [W / 2, W / 2, f ? Z : zb]; P.push({ k: e ? 'etoh' : 'h2o', q: quat(r), h: r(), r: R, lo, hi, p: [(r() - 0.5) * W, (r() - 0.5) * W, lo[2] + r() * (hi[2] - lo[2])] }); }
    relax(P, 0, 45); const m = P.map(q => ({ k: q.k, q: q.q, h: q.h, a: q.p.slice() })); P.forEach(q => { q.lo = [-W / 2, -W / 2, 0]; q.hi = [W / 2, W / 2, Zend]; q.p = [(r() - 0.5) * W, (r() - 0.5) * W, r() * Zend]; }); relax(P, 0, 60); m.forEach((q, i) => { q.b = P[i].p.slice(); }); return (_pk[key] = { m });
  }
  function setSharper(S) { const p = S.p; S.pack = packOf(p); S.turned = S.live ? 0 : p.turns; S.turnA = 0; S.pull = 0; S.owe = 0; S.hist = []; for (let i = 0; i <= Math.round(S.turned); i++) S.hist.push([i, 100 - M.tubeAt({ pair: p.pair, share: p.share / 100, turns: mixTurns(i) }).gapCool_cm]); sharpLog(S); }
  const mixTurns = t => t >= 9.99 ? 40 : t;                                  // after ten turns it is mixed as far as anyone can read
  function sharpNow(S) { const q = M.tubeAt({ pair: S.p.pair, share: S.p.share / 100, turns: mixTurns(S.turned), cooled: 1 }); return { V: 100 - q.gapCool_cm, mass: q.mass_g, mixed: q.mixed, warm: M.tubeAt({ pair: S.p.pair, share: S.p.share / 100, turns: S.turned }).warm_C, end: q.gapEnd_cm }; }
  function sharpLog(S) { if (S.turned >= 9.99) S.log.sharper[S.p.pair + S.p.share] = [S.p.pair, S.p.share, 100 - sharpNow(S).V]; }
  function stepSharper(S, dt) {
    const p = S.p; S.ts += dt; if (S.turned > p.turns + 0.5) { S.turned = p.turns; S.turnA = 0; S.hist = S.hist.filter(h => h[0] <= p.turns); }
    if (S.turned < p.turns - 1e-6) { const was = Math.floor(S.turned + 1e-9); S.turned = Math.min(was + 1, S.turned + dt / TURN); const u = S.turned - was; S.turnA = u >= 1 - 1e-6 ? 0 : TAU * u * u * (3 - 2 * u); if (S.turnA === 0) { S.turned = was + 1; S.hist.push([was + 1, sharpNow(S).V]); sharpLog(S); } }
  }

  /* ---------- 3. evidence ---------- */
  const way = (x, y) => { const v = y > Math.abs(x) * 0.4 ? 'up' : y < -Math.abs(x) * 0.4 ? 'down' : '', h = x > Math.abs(y) * 0.4 ? 'right' : x < -Math.abs(y) * 0.4 ? 'left' : ''; return v && h ? v + ' and ' + h : v || (h ? 'to the ' + h : ''); };
  function setEvidence(S) {
    const p = S.p; S.W = M.walkNew({ seed: 40 + ['pollen', 'stone', 'soot'].indexOf(p.dust), Tc: p.Tw, width_um: p.wid, g: p.gly / 100, every: EVERY, n: 40, field_um: 56 }); S.grains = S.W.grains; const q = S.grains[0]; q.x = 0; q.y = 0; q.marks = [[0, 0]];
    S.grains.forEach((o, i) => { if (i && Math.hypot(o.x, o.y) < 9) { o.x += 22; o.marks = [[o.x, o.y]]; } }); S.bell = false; S.marked = 0; S.hops = []; S.sumHop = 0; S.nHop = 0; S.dive = diveSet(p);
  }
  function diveSet(p) {
    const d = 5 * p.wid, side = Math.max(10, 1.9 * d), r = M.rng(9), w = { r: d / 2, side, gx: side / 2, gy: side / 2, gz: side / 2, tx: side / 2, ty: side / 2, tz: side / 2, nx: 0, ny: 0, nz: 0, L: '–', R: '–', due: 0, m: [], rnd: r, V: M.diveNew({ seed: 5, Tc: p.Tw, width: d * 1e-9 }) }, n = 300;
    while (w.m.length < n) { const x = r() * side, y = r() * side, z = r() * side; if (Math.hypot(x - side / 2, y - side / 2, z - side / 2) < w.r + 0.2) continue; const v = side * 0.42; w.m.push({ x, y, z, vx: v * M.gauss(r) * 0.6, vy: v * M.gauss(r) * 0.6, vz: v * M.gauss(r) * 0.6, q: quat(r) }); } return w;
  }
  function diveGo(S, dt) {
    const w = S.dive, r = w.rnd, warm = Math.sqrt((S.p.Tw + 273.15) / 293.15), D = w.side; w.due -= dt;
    if (w.due <= 0) { w.due = 0.3; const V = M.diveStep(w.V); w.L = V.fromLeft; w.R = V.fromRight; const dx = V.dx * 1e9, dy = V.dy * 1e9; w.nx = dx / 0.02; w.ny = 0; w.nz = 0; w.tx = clamp(w.tx + dx, D * 0.40, D * 0.60); void dy; }
    const g = 1 - Math.exp(-dt * 9); w.gx += (w.tx - w.gx) * g; w.gz += (w.tz - w.gz) * g;
    w.m.forEach(a => { a.x += a.vx * dt * warm; a.y += a.vy * dt * warm; a.z += a.vz * dt * warm; ['x', 'y', 'z'].forEach(k => { const v = 'v' + k; if (a[k] < 0.1) { a[k] = 0.1; a[v] = Math.abs(a[v]); } if (a[k] > D - 0.1) { a[k] = D - 0.1; a[v] = -Math.abs(a[v]); } }); const dx = a.x - w.gx, dy = a.y - w.gy, dz = a.z - w.gz, d = Math.hypot(dx, dy, dz), R = w.r + 0.2; if (d < R) { const nx = dx / d, ny = dy / d, nz = dz / d, vn = a.vx * nx + a.vy * ny + a.vz * nz; if (vn < 0) { a.vx -= 2 * vn * nx; a.vy -= 2 * vn * ny; a.vz -= 2 * vn * nz; } a.x = w.gx + nx * R; a.y = w.gy + ny * R; a.z = w.gz + nz * R; } });
  }
  function markNow(S) { const q = S.grains[0].marks, n = ++S.marked, a = q[n - 1], b = q[n]; S.hops.push({ d: Math.hypot(b[0] - a[0], b[1] - a[1]), w: way(b[0] - a[0], b[1] - a[1]) }); S.bell = false; if (n >= 3) S.log.evidence[[S.p.wid, S.p.Tw, S.p.gly].join('|')] = [S.p.wid, S.sumHop / S.nHop, S.p.Tw, S.p.gly]; }
  function stepEvidence(S, dt) {
    diveGo(S, dt); const p = S.p; if (S.bell && p.near === 'inside') markNow(S); if (S.bell || S.marked >= 10) return;
    const n0 = S.W.hops.length; if (M.walkStep(S.W, dt * 10)) { for (let i = n0; i < S.W.hops.length; i++) { S.sumHop += Math.hypot(S.W.hops[i][0], S.W.hops[i][1]); S.nHop++; } if (p.auto === 'auto' || p.near === 'inside') markNow(S); else S.bell = true; } S.ts = S.W.t;
  }

  /* ---------- 4. atoms ---------- */
  function setAtoms(S) {
    const p = S.p; S.steam = 0; S.tubePos = p.tube === 'cold' && !S.live ? 1 : 0; if (S.live) S.steam = 14; else if (p.tube === 'cold') S.steam = 0.02; S.bk = seen(S) ? 1 : 0; S.tug = 0; S.tugMax = 0; S.tugHeld = false; S.tugFree = false; S.tugT = 0; S.tugD = [0.8, 0.6]; S.tugS = 1; S.snap = 0; S.boil = p.heat > 0.12 ? 1 : 0; S.V = M.voltNew({ Tc: 20, salt: p.salt, V: p.volts }); S.I = M.current(p.volts, S.V.conc, 20); S.Hv = S.Ov = 0; S.tests = { H: false, O: false }; S.pop = 0; S.blaze = 0; S.flame = 0.55; S.open = [0, 0]; S.spl = SPLREST.slice(); S.held = false; S.flameUp = 0; S.testing = p.test !== 'none' ? 0.01 : 0; S.mol = molSet(p.machine);
  }
  const SPLREST = [0.030, -0.110, 0.016, -0.25], TAPS = { left: [-0.045, -0.004, 0.356, 3.5], right: [0.045, -0.004, 0.356, -0.35] };
  /* the magnified water: molecules on loose sites, jostling; whole ones leave (boiling), or pairs come apart (electricity) */
  function molSet(machine) {
    const r = M.rng(31), m = [], hs = machine === 'flame' ? 0.078 : 0.148, a = 0.0158; let row = 0; for (let z = 0.011; z < hs; z += a * 0.86, row++) for (let x = -0.060 + (row % 2) * a / 2; x < 0.063; x += a) for (let y = -0.044 + (row % 2) * a / 2; y < 0.047; y += a) if (machine === 'flame' || !(y < 0.018 && Math.abs(x) < 0.050 && z > 0.040 && z < 0.122)) m.push({ k: 'h2o', x, y, z, sx: x + (r() - 0.5) * 0.005, sy: y + (r() - 0.5) * 0.005, sz: z + (r() - 0.5) * 0.004, q: quat(r), h: r() * 9, st: 'in' });
    return { m, r, made: 0, due: 0.8, top: hs, ev: null };
  }
  /* two water molecules come in, come apart, and their six atoms join again as two of hydrogen and one of oxygen: where each atom is at u = 0…1 */
  function splitAt(u) {
    const e = (a, b) => { const v = clamp((u - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, s = 0.05, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), cz = 0.080, y = -0.020, inn = e(0, 0.24), go = e(0.34, 0.62), up = e(0.80, 1), out = [];
    [-1, 1].forEach((q, i) => { const c = [q * 0.017, y, cz - 0.10 * (1 - inn)], O = [c[0], c[1], c[2] + 0.006 * s * 10 / 10], h = [[c[0] - 0.0757 * s, c[1], c[2] - 0.0526 * s], [c[0] + 0.0757 * s, c[1], c[2] - 0.0526 * s]]; const ox = [0.026 + q * 0.0605 * s + 0.010 * up, y, cz + 0.090 * up], hx = [-0.026 - 0.010 * up, y, cz - q * 0.0165 + 0.090 * up]; out.push(['O', ...mix(O, ox, go)]); h.forEach((p, j) => out.push(['H', ...mix(p, [hx[0] + (j ? 1 : -1) * 0.037 * s, hx[1], hx[2]], go)])); });
    return out;
  }
  function molGo(S, dt) {
    const Q = S.mol, p = S.p, r = Q.r, fl = p.machine === 'flame', t = S.ta;
    Q.m.forEach(a => {
      if (a.st === 'in') { const j = fl ? 0.0013 + 0.0009 * S.boil : 0.0012; a.x += (a.sx + j * Math.sin(t * 5 + a.h) - a.x) * Math.min(1, dt * 6); a.y += (a.sy + j * Math.sin(t * 4.3 + a.h * 2) - a.y) * Math.min(1, dt * 6); a.z += (a.sz + j * Math.sin(t * 4.7 + a.h * 3) - a.z) * Math.min(1, dt * 6); }
      else if (a.st === 'fly') { a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt; if (Math.abs(a.x) > 0.062) a.vx = -Math.sign(a.x) * Math.abs(a.vx); if (Math.abs(a.y) > 0.046) a.vy = -Math.sign(a.y) * Math.abs(a.vy); if (a.z > 0.145) a.st = 'gone'; }
    });
    Q.m = Q.m.filter(a => { if (a.st !== 'gone') return true; a.st = 'in'; a.x = a.sx; a.y = 0.05; a.z = -0.004; return true; });       // a new water molecule comes in from the rest of the liquid
    if (!fl) { if (!Q.ev && S.I > 1e-4) Q.ev = { u: 0, n: 0 }; if (Q.ev) { const was = Q.ev.u; Q.ev.u += dt / 3.4 * (Q.ev.u > 0.3 ? 1 : clamp(S.I / 0.05, 0.02, 1)); if (was < 0.66 && Q.ev.u >= 0.66) Q.made++; if (Q.ev.u >= 1) Q.ev = null; } return; }
    Q.due -= dt * S.boil * (0.3 + p.heat) * 3; if (Q.due > 0) return; Q.due = 1.3;
    { const up = Q.m.filter(a => a.st === 'in' && a.sz > Q.top - 0.022 && a.z > Q.top - 0.03); if (!up.length) return; const a = up[Math.floor(r() * up.length)]; a.st = 'fly'; a.vx = (r() - 0.5) * 0.05; a.vy = (r() - 0.5) * 0.04; a.vz = 0.05 + 0.03 * r(); return; }
  }
  /* the pull: the hand stretches the tie (tug 0…1), at 1 it gives way and the piece is free; it stays where it was put for a while */
  function tugStep(S, dt) { S.snap = Math.max(0, S.snap - dt / 0.5); if (S.tugHeld) { S.tugMax = Math.max(S.tugMax, S.tug); if (S.tug >= 1 && !S.tugFree) { S.tugFree = true; S.snap = 1; S.log.pull[S.p.machine] = 1; } S.tugT = 0; return; } if (S.tugFree) { S.tugT += dt; if (S.tugT > 4) S.tugFree = false; } else S.tug += (0 - S.tug) * Math.min(1, dt * 7); }
  function stepAtoms(S, dt) {
    const p = S.p; molGo(S, dt); S.bk = clamp(S.bk + (seen(S) ? 1 : -1) * dt / 1.4, 0, 1);
    if (p.machine === 'flame') {
      S.ts += dt; S.boil += ((p.heat > 0.12 ? 1 : 0) - S.boil) * Math.min(1, dt / 1.2); const to = p.tube === 'cold' ? 1 : 0; S.tubePos += clamp(to - S.tubePos, -dt / 2.6, dt / 2.6);
      if (S.tubePos < 0.02) S.steam = Math.min(15, S.steam + dt * 2.2 * p.heat * S.boil); else if (S.tubePos > 0.995) { S.steam *= Math.exp(-dt / 0.9); if (S.steam < 0.05) S.steam = 0; } tugStep(S, dt);
      if (!S.hist.length || S.ts - S.hist[S.hist.length - 1][0] > 0.2) S.hist.push([S.ts, S.steam]); return;
    }
    tugStep(S, dt);
    if (S.Hv < 49.5) { M.voltStep(S.V, dt * ERATE, p.volts); S.ts += dt * ERATE; } S.I = S.V.I; S.Hv = S.V.H_mL || 0; S.Ov = S.V.O_mL || 0; if (!S.hist.length || S.ts - S.hist[S.hist.length - 1][0] > 12) S.hist.push([S.ts, S.Hv, S.Ov]);
    S.pop = Math.max(0, S.pop - dt / 0.8); S.blaze = Math.max(0, S.blaze - dt / 2.5); S.flame += ((S.blaze > 0 ? 1.8 : 0.55) - S.flame) * Math.min(1, dt * 6); if (S.held) return;
    const T = p.test !== 'none' ? TAPS[p.test] : SPLREST, k = Math.min(1, dt * 5); S.spl = S.spl.map((v, i) => v + (T[i] - v) * k); const i = p.test === 'left' ? 0 : 1, near = p.test !== 'none' && Math.hypot(S.spl[0] - T[0], S.spl[2] - T[2]) < 0.006; S.open[0] += ((near && i === 0 ? 1 : 0) - S.open[0]) * k; S.open[1] += ((near && i === 1 ? 1 : 0) - S.open[1]) * k; S.flameUp = near ? 1 : 0;
    if (near && !S.testing) { S.testing = 1; const v = i ? S.Ov : S.Hv; if (v >= 1.5) { if (i) { S.blaze = 1; S.tests.O = true; } else { S.pop = 1; S.tests.H = true; } } } if (S.testing) { S.testing += dt; if (S.testing > 3.4) { S.testing = 0; p.test = 'none'; } }
  }

  /* ---------- 5. scale ---------- */
  const filmFor = (p, n) => M.filmOf({ oil: p.place === 'pond' ? 'olive' : p.oil, drops: n, dilution: p.dil, place: p.place, spoon_mL: p.spoon });
  function setScale(S) { const p = S.p; S.fell = S.live ? 1 : p.drops; S.film = filmFor(p, S.fell); S.patch = S.fell ? S.film.d : 0; S.still = S.fell ? 1 : 0; S.drop = { on: false, u: 0 }; S.away = p.ruler === 'across' ? 1 : 0; S.rul = p.ruler === 'across' ? 1 : 0; S.known = false; S.shake = 0; scaleLog(S); }
  /* the student's own reading: right when it is within a centimetre and a half of the edge */
  const readOK = S => S.p.mark > 0 && Math.abs(S.p.mark - S.film.d * 100) <= 1.5, thickRead = S => S.p.mark > 0 ? M.thickFromRuler(S.film.V, S.p.mark) * 1e9 : NaN;
  const scaleLog = S => { const p = S.p; if (p.place === 'tray' && S.fell && S.still > 0 && !S.film.atWalls && S.rul > 0.95 && readOK(S)) { S.known = true; S.log.scale[[p.oil, p.dil, S.fell].join('|')] = [S.fell, p.mark, thickRead(S), p.oil, p.dil]; } };
  function stepScale(S, dt) {
    const p = S.p, want = p.place === 'pond' ? Math.min(1, p.drops) : p.drops; S.ts += dt; if (S.fell > want) { S.fell = want; S.film = filmFor(p, S.fell); S.patch = S.fell ? S.film.d : 0; S.still = S.fell ? 1 : 0; }
    if (S.drop.on) { S.drop.u += dt / 0.38; if (S.drop.u >= 1) { S.drop.on = false; S.fell++; S.film = filmFor(p, S.fell); S.still = 0; p.mark = 0; S.known = false; } } else if (S.fell < want && (S.fell === 0 || S.patch > filmFor(p, S.fell).d * 0.97)) { if (p.place === 'pond') { S.fell = 1; S.film = filmFor(p, 1); S.still = 0; } else S.drop = { on: true, u: 0 }; }
    if (S.fell) { const d = S.film.d, tau = p.place === 'pond' ? 2.6 : 0.95; S.patch += (d * 1.02 - S.patch) * (1 - Math.exp(-dt / tau)); if (S.patch >= d) { S.patch = d; if (!S.drop.on && S.fell >= want) { S.still += dt; scaleLog(S); } } }
    const ac = p.ruler === 'across' ? 1 : 0; S.rul += clamp(ac - S.rul, -dt / 0.7, dt / 0.7); S.away += clamp((ac || S.still > 0.6 ? 1 : 0) - S.away, -dt / 0.8, dt / 0.8);
  }

  /* ---------- 6. cut ---------- */
  const cutsTo = p => M.lastCut(STRIP[p.strip].L, p.metal, 1 / p.keep);
  /* how high the tallest thing beside the strip stands: the camera draws back for it */
  const TALL = { earth: 0.96, pencil: 0.05, rice: 0.33, sand: 0.90, hair: 1.02, redcell: 0.35, bacterium: 0.52, flu: 1.02, virus: 1.02, dna: 1.0, h2o: 0.85 };
  const topOf = S => THINGS.reduce((m, q) => { const w = q.s * S.mag, P = standAt(q, w); return P && Math.abs(P[0]) < 0.30 ? Math.max(m, w * TALL[q.k] + (q.k === 'dna' && w > 0.10 ? 0.055 : 0)) : m; }, 0.075);
  const HALFW = { dna: 1.08, bacterium: 0.92 }, wideOf = S => THINGS.reduce((m, q) => { const w = q.s * S.mag, P = standAt(q, w); return P && HALFW[q.k] && w > 0.08 && Math.abs(P[0]) < 0.2 ? Math.max(m, Math.abs(P[0]) * 0.5 + w * HALFW[q.k]) : m; }, 0.150);
  function setCut(S) { if (typeof window !== 'undefined' && window.EARTH && !window.EARTH.ready()) window.EARTH.load(); const p = S.p, last = cutsTo(p); p.cuts = Math.min(Math.round(p.cuts), last + 1); const n = Math.min(p.cuts, last); S.cut = { n, f: 0, zoom: 0, L: STRIP[p.strip].L * Math.pow(1 / p.keep, n), busy: false, stuck: false, done31: p.cuts > last, trim: 1 }; if (S.cut.done31) p.cuts = last; cutNow(S); S.top = topOf(S); S.wide = wideOf(S); }
  function cutNow(S) { const c = S.cut, p = S.p; c.nA = M.atomsLong(c.L, p.metal); const fr = 1 / p.keep; S.mag = c.busy && !c.stuck && c.f > 0.35 ? LP / (c.L0) * (1 + (p.keep - 1) * c.zoom) : LP / (c.busy && !c.stuck ? c.L0 : c.L); S.mag = Math.min(S.mag, CAP / M.METALS[p.metal]); }
  function stepCut(S, dt) {
    const p = S.p, c = S.cut, last = cutsTo(p); S.ts += dt; if (p.cuts > last + 1) p.cuts = last + 1; if (c.n > p.cuts && !c.busy) { c.n = Math.round(p.cuts); c.L = STRIP[p.strip].L * Math.pow(1 / p.keep, c.n); c.done31 = false; c.trim = 1; }
    if (!c.busy && c.n < p.cuts && !c.done31) { c.busy = true; c.f = 0; c.zoom = 0; c.L0 = c.L; c.stuck = c.n >= last; if (!c.stuck) { c.L = c.L0 / p.keep; c.n++; } c.T = p.cuts - c.n > 2 ? 0.42 : 1.5; }
    if (c.busy) { c.f += dt / c.T; const u = clamp((c.f - 0.5) / 0.5, 0, 1); c.zoom = u * u * (3 - 2 * u); if (c.f >= 1) { c.busy = false; c.f = 0; c.zoom = 0; c.trim = 0; if (c.stuck) { c.done31 = true; c.stuck = false; p.cuts = last; } } }
    if (!c.busy && c.n >= last && c.trim < 1) c.trim = Math.min(1, c.trim + dt / 2.2); cutNow(S); { const g = 1 - Math.exp(-dt * 3.5); S.top += (topOf(S) - S.top) * g; S.wide += (wideOf(S) - S.wide) * g; }
  }

  /* ============================================================
     THE STAGES — GL3 (docs/GL3_GUIDE.md); the apparatus is in a3-g7a.js. Each scene is built once per
     geometry and moved every frame from the run.
     ============================================================ */
  const BG = '#141A24', kit = () => window.KITMS, A7 = () => window.A3_7A;
  const hsh = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const clock = s => s < 60 ? s.toFixed(0) + ' s' : Math.floor(s / 60) + ' min ' + String(Math.floor(s % 60)).padStart(2, '0') + ' s';
  const cap = t => t[0].toUpperCase() + t.slice(1);
  const many = (k, w) => k.toLocaleString('en-US') + ' ' + w + (k === 1 ? '' : 's');
  const nar = g => g.w < 480;                                               // a phone; a small laptop has room for the whole bench
  /* names with a fixed place: a label with a box stands outside that box, on the first of its sides (l r t b) that is free, and never
     over the things in `clear`. If no side is free it is left to the engine, or dropped when `drop` is set. */
  function names(g, S, list, clear) {
    if (g.labels === false) return; const G = window.GL3, ctx = g.ctx, fs = g.w < 640 ? 11 : 12.5, top = 62, F = 'px "IBM Plex Sans",sans-serif', out = [];
    const flat = B => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < 8; i++) { const q = G.at(S, [B[i & 1][0], B[i >> 1 & 1][1], B[i >> 2 & 1][2]]); if (!q.ok) return null; x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); } return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; };
    const hit = (u, v) => u.x < v.x + v.w && u.x + u.w > v.x && u.y < v.y + v.h && u.y + u.h > v.y, taken = (clear || []).map(flat).filter(Boolean).concat([{ x: 0, y: 0, w: g.w, h: top }, { x: 0, y: g.h - 36, w: Math.min(g.w, 460), h: 36 }]), rest = []; ctx.save();
    list.forEach(l => {
      if (!l.box || !l.text) { rest.push(l); return; } const R = flat(l.box); if (!R) return; const cl = (v, a, b) => Math.max(a, Math.min(b, v)), x0 = cl(R.x, 0, g.w), x1 = cl(R.x + R.w, 0, g.w), y0 = cl(R.y, top, g.h), y1 = cl(R.y + R.h, top, g.h), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
      ctx.font = '600 ' + fs + F; let w = ctx.measureText(l.text).width; if (l.sub) { ctx.font = '500 ' + (fs - 1.5) + F; w = Math.max(w, ctx.measureText(l.sub).width); } w += 16; const h = l.sub ? fs * 2.5 + 7 : fs + 10; let b = null;
      find: for (const s of l.side) for (const d of [12, 26, 96]) for (const k of [0, -0.5, 0.5, -1, 1]) { const c = s === 't' ? { x: mx - w / 2 + k * w, y: y0 - d - h } : s === 'b' ? { x: mx - w / 2 + k * w, y: y1 + d } : s === 'l' ? { x: x0 - d - w, y: my - h / 2 + k * h * 1.4 } : { x: x1 + d, y: my - h / 2 + k * h * 1.4 }; c.w = w; c.h = h; if (c.x < 6 || c.x + w > g.w - 6 || c.y < top + 2 || c.y + h > g.h - 6 || taken.some(t => hit(c, t))) continue; b = c; b.s = s; break find; }
      if (!b) { if (!l.drop) rest.push(Object.assign({}, l, { side: l.side[0] })); return; } taken.push(b); let P = null; if (l.to) { const q = G.at(S, l.to); if (q.ok) P = [q.x, q.y]; } if (!P) P = b.s === 't' || b.s === 'b' ? [cl(b.x + w / 2, x0, x1), b.s === 't' ? y0 : y1] : [b.s === 'l' ? x0 : x1, cl(b.y + h / 2, y0, y1)]; out.push([l, b, P]);
    });
    out.forEach(([l, b, P]) => { const c = l.colour || '#E7EDFB', tx = Math.max(b.x + 6, Math.min(b.x + b.w - 6, P[0])), ty = Math.max(b.y, Math.min(b.y + b.h, P[1])); ctx.strokeStyle = 'rgba(5,8,15,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(P[0], P[1]); ctx.lineTo(tx, ty); ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = 1.2; ctx.stroke(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(P[0], P[1], 2.6, 0, TAU); ctx.fill(); });
    out.forEach(([l, b]) => { const c = l.colour || '#E7EDFB'; ctx.fillStyle = 'rgba(9,13,23,.86)'; ctx.strokeStyle = 'rgba(150,170,210,.28)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 6); ctx.fill(); ctx.stroke(); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = c; ctx.font = '600 ' + fs + F; ctx.fillText(l.text, b.x + 8, b.y + (l.sub ? fs * 0.5 + 6 : b.h / 2)); if (l.sub) { ctx.fillStyle = '#A9B6D0'; ctx.font = '500 ' + (fs - 1.5) + F; ctx.fillText(l.sub, b.x + 8, b.y + fs * 1.5 + 9); } }); ctx.restore();
    G.labels(g, S, rest, { avoid: out.map(o => o[1]) });
  }
  /* a phone has no room for the bench and the block of molecules together: this button on the stage changes between them */
  function lookButton(g, S) {
    const p = S.p; if (!nar(g) || p.setup === 'cut' || p.setup === 'scale' && p.place === 'pond' || p.setup === 'atoms' && !seen(S) && p.near !== 'inside') return; const ctx = g.ctx, t = p.near === 'inside' ? '← Bench' : 'Close up', F = '600 12px "IBM Plex Sans",sans-serif'; ctx.save(); ctx.font = F; const w = ctx.measureText(t).width + 24, h = 30, x = g.w - w - 8, y = g.h - h - 8;
    ctx.fillStyle = 'rgba(9,13,23,.90)'; ctx.strokeStyle = '#FFD36B'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.roundRect(x, y, w, h, 15); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#FFE7AE'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x + w / 2, y + h / 2 + 0.5); ctx.restore(); g.handle(x + w * 0.28, y + h / 2, 14, 'near'); g.handle(x + w * 0.72, y + h / 2, 14, 'near2');
  }

  /* the box the camera frames: the bench, or a closer look at the block of molecules (x, y, width, height) */
  const look = (S, g, frame, frameN, view, cube, phi, right) => inside(S) ? { frame: [[cube[0] - cube[2] * 0.62, cube[1] - cube[2] * 0.6, 0], [cube[0] + (nar(g) && right || cube[2] * 0.62), cube[1] + cube[2] * 0.3, cube[3] + 0.018]], view: { theta: -1.5, phi: phi == null ? 0.16 : phi } } : { frame, frameN: nar(g) ? frameN : null, view };
  const inside = S => S.p.near === 'inside' && (S.p.setup !== 'atoms' || seen(S)), hideCube = (S, g) => nar(g) && !inside(S);

  /* ---------- 1. two pairs of jars on one clock ---------- */
  const JX = [-0.105, 0.045], CX = -0.285;
  function drawReview(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A7(), n = nar(g);
    const sc = G.scene(S, 'review' + p.near + n, K => {
      K.lab({ w: 1.2, d: 0.62 });
      const r = M.JAR.d / 2, h = M.JAR.h, jar = JX.map(x => A.jars(K, r, h, { at: [x, 0, 0], rot: [0, 0, -Math.PI / 2] })), gas = jar.map((j, i) => A.gas(K, r - 0.0006, 2 * h, { at: [JX[i], 0, j.base], k: 1.45, thin: '#DB8A34', deep: '#7A2A0C' }));
      const pu = A.pump(K, { at: [0.215, 0.05, 0] }), ga = A.gauge(K, { at: [0.155, -0.06, 0], r: 0.030, title: 'AIR LEFT', unit: 'in pair B', max: 1, step: 0.1, big: 0.5, fmt: v => v === 1 ? 'all' : v === 0 ? 'none' : 'half' });
      K.tube([[0.241, 0.05, 0.100], [0.238, 0.05, 0.140], [0.19, 0.045, 0.165], [0.135, 0.025, 0.105], [0.108, 0.004, 0.062]], 0.0042, 'rubber'); K.lathe([[0.0040, 0], [0.0058, 0], [0.0058, 0.026], [0.0040, 0.026]], 'glass', { at: [0.0745, 0, 0.060], dir: [1, 0, 0], order: 8, m: { opacity: 0.35 } }); K.lathe([[0.0030, 0], [0.0072, 0], [0.0080, 0.006], [0.0072, 0.012], [0.0030, 0.012]], 'rubber', { at: [0.097, 0, 0.060], dir: [1, 0, 0], m: { color: '#7A2B22' } });
      K.cable([[0.155, -0.045, 0.03], [0.165, -0.01, 0.01], [0.19, 0.03, 0.02]], '#333B46', { r: 0.0024 });
      const sw = K.meter('STOPWATCH', { at: [-0.030, -0.115, 0], w: 0.088, h: 0.050, tilt: 0.7 });
      const cu = A.cube(K, 0.13, 0.13, 0.13, { at: [CX, 0.0, 0], text: '× 500 000 · 1 AIR MOLECULE IN 500 DRAWN', dark: '#1B2533' }), at = K.swarm(1300, 0.00062, 'gloss', { in: cu.in, seg: 8, cast: false, m: { color: '#7FA6FF', emissive: '#3A62C8', emissiveIntensity: 0.5 } }), br = K.sphere(0.0022, 'gloss', { in: cu.in, m: { color: '#D2602A' } }), th = A.ribbon(K, 420, 0.0010, '#FFC93C', { in: cu.in }), hal = K.glow('#FFC93C', 0.020, { in: cu.in, alpha: 0.55 });
      const walk = JX.map((x, i) => A.ribbon(K, 1000, 0.0010, '#FFD34D', { in: K.group({ at: [x, 0, jar[i].base] }) }));
      return (s, g0) => {
        cu.visible = !hideCube(s, g0); const u = ease(s.plateU), out = clamp(s.outT / 0.7, 0, 1);
        jar.forEach((j, i) => { j.pull(u); j.plate.visible = true; if (out > 0) { const q = ease(out); j.plate.position.set(0.096 + 0.030 * q, (i ? 1 : -1) * 0.012 * q, j.zf + (0.004 - j.zf) * q); } gas[i].set(z => { const c = (i ? s.B : s.A).c, k = clamp(z * 60 - 0.5, 0, 59), a = Math.floor(k), b = Math.min(59, a + 1); return c[a] + (c[b] - c[a]) * (k - a); }); });
        ga.read(AIRS[s.p.air].f); sw.show(s.p.film === 'slow' ? (s.ts * 1000).toFixed(1) : clockFace(s.ts), s.p.film === 'slow' ? 'ms' : '', '#FFD27A', s.p.film === 'slow' ? 'thousandths of a second' : 'minutes : seconds');
        const Bx = s.box, k = 0.13 / BOX, hf = BOX / 2; Bx.m.forEach((m, i) => at.at(i, (m[0] - hf) * k, (m[1] - hf) * k, m[2] * k)); at.done(Bx.m.length); const f = Bx.p; br.position.set((f[0] - hf) * k, (f[1] - hf) * k, f[2] * k); hal.position.copy(br.position); th.visible = !!s.p.follow; if (s.p.follow) th.set(Bx.path.map(q => [(q[0] - hf) * k, (q[1] - hf) * k, q[2] * k]));
        walk.forEach((w, i) => { w.visible = !!s.p.follow && s.walk[i].length > 1; if (w.visible) w.set(s.walk[i]); });
      };
    }, Object.assign({ focus: [-0.03, 0, 0.12], radius: 0.5 }, look(S, g, [[-0.355, -0.15, 0], [0.285, 0.07, 0.318]], [[-0.175, -0.13, 0], [0.225, 0.05, 0.318]], { theta: -1.5, phi: 0.17 }, [CX, 0, 0.13, 0.146])));
    G.draw(g, S, sc, { bg: BG });
    if (p.plate === 'in' && !inside(S)) JX.forEach((x, i) => { if (i) G.handle(g, S, [x, -0.051 - 0.096 * ease(S.plateU), 0.160], 'plate'); });
    const slow = p.film === 'slow', bn = AIRS[p.air].say, hB = brownTop(S.B), hA = brownTop(S.A), eq = p.air === 0 && p.TB === 20;
    const tube = x => [[x - 0.030, 0, 0.255], [x + 0.030, 0, 0.300]], shut = inside(S);
    names(g, S, [{ box: tube(JX[0]), at: [JX[0], 0, 0.28], text: shut ? null : 'pair A', sub: 'normal air', side: 'l' }, { box: tube(JX[1]), at: [JX[1], 0, 0.28], text: shut ? null : 'pair B', sub: bn, side: 'r' },
      { box: [[CX - 0.065, -0.065, 0], [CX + 0.065, 0.065, 0.150]], at: [CX, -0.03, 0.12], text: hideCube(S, g) ? null : 'one bromine molecule', sub: (S.box.knocks ? 'knocked ' + many(S.box.knocks, 'time') : 'not knocked yet') + (shut ? AIRS[p.air].f > 0.05 ? ' · air drawn too large' : ' · hardly any air' : AIRS[p.air].f > 0.05 ? ' · drawn large' : ', hardly any air'), side: 't' }], [[[JX[0] - 0.034, -0.03, 0], [JX[0] + 0.034, 0.03, 0.15]]]);
    const tA = S.A.half, tB = S.B.half;
    K0.header(g, p.plate === 'in' ? 'Brown bromine gas below, a glass plate above it. Nobody will stir' :
      slow ? (S.ts <= 0 ? 'The plates have just gone. Nothing has moved yet' : tB != null ? 'In less than a thousandth of a second the brown is at the top of pair B' : 'Slowed 2,000 times: the brown in pair B ' + (hB > 28 ? 'is at the top' : 'has climbed to ' + hB.toFixed(0) + ' of 30 cm')) :
      S.plateU < 1 || S.ts < 30 ? 'The plates are out. Nobody stirs, nobody blows' : tA != null ? (eq ? 'It took ' + clock(tA) + ' for the top to turn half brown' : 'Pair A took ' + clock(tA) + ' to turn half brown at the top, pair B ' + (tB == null ? 'is still going' : tB < 1 ? 'a blink' : clock(tB))) :
      tB != null && !eq ? 'The top of pair B turned half brown after ' + (tB < 1 ? 'a blink' : clock(tB)) + '. Pair A has only reached ' + hA.toFixed(0) + ' cm' :
      Math.floor(S.ts / 60) + ' min. The brown has crept up from 15 cm to ' + (eq ? hA.toFixed(0) + ' cm' : hA.toFixed(0) + ' cm in pair A, ' + hB.toFixed(0) + ' cm in pair B'),
      p.plate === 'in' ? (n ? 'the same small drop of bromine was let into each lower jar' : 'the jars were pumped first, then the same small drop of bromine was let into each lower jar') : slow ? 'a slow replay of the first moments · pair A has hardly started'   : tA != null || tB != null ? 'half brown: half as brown as it will be in the end' : 'each molecule flies about ' + (Math.round(M.vbar(20) / 10) * 10) + ' m a second, and is knocked about');
  }
  const clockFace = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  /* how high the brown can be seen: where it is half as brown as it will be in the end, cm */
  const brownTop = Q => { for (let i = 59; i >= 0; i--) if (Q.c[i] >= 0.25) return (i + 1) * 0.5; return 0; };

  /* ---------- 2. a full flask, turned over ---------- */
  const PAIR = { alcohol: { a: 'alcohol', b: 'water' }, water: { a: 'water', b: 'water' }, beads: { a: 'glass beads', b: 'blue sand' } };
  const SHX = 0.185;
  function drawSharper(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A7(), n = nar(g), Q = sharpNow(S), beads = p.pair === 'beads';
    const sc = G.scene(S, 'sharper' + p.pair + (beads ? '' : p.share) + p.near + n, K => {
      K.lab({ w: 1.1, d: 0.6 }); const ba = K.balance({ at: [0, 0, 0] }), rd = K.meter('BALANCE', { at: [0, -0.158, 0], w: 0.104, h: 0.052, tilt: 0.62 }), fl = A.neckFlask(K, { at: [0, 0.02, 0.0555], zc: 0.098, straight: beads }), co = A.counter(K, { at: [-0.155, -0.075, 0], rot: [0, 0, 0.25] }); K.box([0.092, 0.0016, 0.150], 'paper', { at: [0.004, 0.066, 0.1405], bevel: 0, m: { color: '#FFFFFF' } }); K.box([0.050, 0.020, 0.006], 'castIron', { at: [0.004, 0.066, 0.0615] }); const gp = K.box([1, 1, 1], 'glow', { in: null, bevel: 0, order: 8, cast: false, m: { color: '#FFB42A', transparent: true, opacity: 0.55, depthWrite: false } }); fl.inner.add(gp); K.keep(K.group({ at: [0, -0.10, 0.03] }), 0.19, 0.06, 0.05);
      const cu = A.cube(K, 0.12, 0.12, 0.135, { at: [SHX, 0.0, 0], text: beads ? 'BEADS AND SAND × 2' : (p.pair === 'water' ? 'ONE KIND' : 'TWO KINDS') + ' OF MOLECULE × 60 000 000', dark: '#1B2533' });
      const at = beads ? null : A.atoms(K, { C: 130, H: 900, O: 260 }, { in: cu.in, s: 0.06e-3, k: 0.92, seg: 16 }), big = beads ? K.swarm(140, 0.0105, 'glass', { in: cu.in, m: { color: '#9FD6E8', opacity: 0.55, roughness: 0.05 }, seg: 24 }) : null, sm = beads ? K.swarm(3400, 0.0040, 'matt', { in: cu.in, m: { color: '#FFFFFF' }, seg: 8 }) : null;
      if (sm) for (let i = 0; i < 3400; i++) sm.tint(i, ['#3E6FC2', '#345FAE', '#5684D2', '#2C529A'][i % 4]); const band = K.box([0.117, 0.117, 1], 'glow', { in: cu.in, bevel: 0, order: 7, cast: false, m: { color: '#FFB42A', transparent: true, opacity: 0.38, depthWrite: false } }), line = K.tube([[-0.06, -0.06, 0], [0.06, -0.06, 0], [0.06, 0.06, 0], [-0.06, 0.06, 0]], 0.0009, 'glow', { in: cu.in, closed: true, tension: 0.01, steps: 120, m: { color: '#FF5A4D' } }), top = K.plane(0.118, 0.118, 'liquid', { in: cu.in, order: 6, m: { color: '#BFE4F5', opacity: beads ? 0 : 0.22 } });
      return (s, g0) => {
        const q = sharpNow(s), w = s.pack, z0 = 0.110, zt = z0 * q.V / 100; co.show(s.turned); ba.show(' ', ' '); rd.show(q.mass.toFixed(1), 'g', '#7CF0B0', 'what is in the flask'); line.position.z = z0; top.position.z = zt; band.visible = z0 - zt > 0.0004; band.scale.z = Math.max(1e-5, z0 - zt); band.position.z = (z0 + zt) / 2; co.visible = !n || inside(s) === false && !n; cu.visible = !hideCube(s, g0); { const a = fl.zOf(q.V), b = fl.zOf(100), w = fl.neckR * 2 * 0.96; gp.visible = 100 - q.V > 0.04 && s.turnA === 0; gp.scale.set(w, w, Math.max(1e-5, b - a)); gp.position.set(0, 0, (a + b) / 2); }
        const mix = q.mixed, bd = s.p.pair === 'beads', zb = zAtVol(fl, bd ? s.p.share : 100 - s.p.share), key = [s.p.pair, s.p.share, mix.toFixed(2), beads ? 'b' : ''].join();
        const cA = bd ? [150, 205, 222, 215] : s.p.pair === 'water' ? [214, 230, 246, 70] : [120, 196, 250, 190], cB = bd ? [222, 178, 100, 255] : [24, 92, 214, 245], sh = s.p.share / 100;
        fl.fill(q.V, z => { const f = ((z > zb) !== bd ? 1 : 0) * (1 - mix) + sh * mix; return [0, 1, 2, 3].map(i => clamp(cB[i] + (cA[i] - cB[i]) * f, 0, 255)); }, key); if (bd) fl.grains(sh, mix);
        fl.turn(s.turnA, 100 - q.V);
        if (at) { at.begin(); w.m.forEach((m, i) => { const u = ease((mix * 1.35 - 0.35 * m.h) / 1), j = 0.0006, t = s.ta * 5; const x = m.a[0] + (m.b[0] - m.a[0]) * u, y = m.a[1] + (m.b[1] - m.a[1]) * u, z = m.a[2] + (m.b[2] - m.a[2]) * u; at.put(m.k, x + j * Math.sin(t + i), y + j * Math.sin(t * 1.1 + i * 2), z + j * Math.sin(t * 0.9 + i * 3), m.q, 1); }); at.done(); }
        else { w.big.forEach((m, i) => big.at(i, m[0], m[1], m[2])); big.done(w.big.length); w.sm.forEach((m, i) => { const u = ease((mix * 1.35 - 0.35 * m.h) / 1); sm.at(i, m.a[0] + (m.b[0] - m.a[0]) * u, m.a[1] + (m.b[1] - m.a[1]) * u, m.a[2] + (m.b[2] - m.a[2]) * u); }); sm.done(w.sm.length); }
      };
    }, Object.assign({ focus: [0.03, 0, 0.14], radius: 0.42 }, look(S, g, [[-0.200, -0.17, 0], [0.265, 0.08, 0.250]], [[-0.105, -0.17, 0], [0.105, 0.07, 0.250]], { theta: -1.5, phi: 0.055 }, [SHX, 0, 0.12, 0.151], 0.03)));
    G.draw(g, S, sc, { bg: BG });
    const zc = 0.0555 + 0.098, a = S.turnA, H2 = 0.084; if (Math.round(p.turns) < 12 && !inside(S)) G.handle(g, S, [0, 0.02 - Math.sin(a) * H2, zc + Math.cos(a) * H2], 'turn');
    const gap = 100 - Q.V, sh = Math.round(p.share), still = S.turnA === 0;
    names(g, S, (inside(S) ? [{ at: [0, 0, 0], text: null }] : []).concat([{ box: [[-0.040, 0.02, zc - 0.082 + scZ(S, Q.V, beads)], [0.052, 0.02, zc - 0.074 + scZ(S, Q.V, beads)]], to: [0, 0.02, zc - 0.078 + scZ(S, Q.V, beads)], at: [0.006, 0.02, zc - 0.078 + scZ(S, Q.V, beads)], text: inside(S) ? null : S.turned < 0.01 ? 'full to the stopper' : still ? (gap < 0.05 ? 'still full' : gap.toFixed(1) + ' mL is empty') : null, sub: S.turned < 0.01 ? 'exactly 100 mL' : null, side: n ? 'rl' : 'lr' },
      { box: [[SHX - 0.066, -0.066, 0.02], [SHX + 0.066, 0.066, 0.158]], to: [SHX - 0.05, -0.06, 0.127], at: [SHX - 0.05, -0.06, 0.127], text: hideCube(S, g) ? null : gap > 0.05 ? 'amber: ' + gap.toFixed(1) + ' % is empty' : 'red line: where it began', sub: gap > 0.05 ? 'red line: where it began' : null, side: 't', colour: gap > 0.05 ? '#FFD27A' : null }, { at: [-0.155, -0.09, 0.05], text: n || inside(S) ? null : 'turns', side: 'l' }]));
    const nm = PAIR[p.pair], T = Math.round(S.turned);
    K0.header(g, S.turned < 0.01 ? sh + ' mL of ' + nm.a + (beads ? ' under ' : ' on ') + (100 - sh) + ' mL of ' + nm.b + ': full to the stopper, no air' : !still ? 'Over it goes: turn ' + Math.ceil(S.turned) :
      gap < 0.05 ? T + (T === 1 ? ' turn' : ' turns') + ' and the flask is still full: ' + Q.V.toFixed(1) + ' mL' :
      T >= 10 ? gap.toFixed(1) + ' mL is empty, yet nothing left the flask: ' + Q.mass.toFixed(1) + ' g before and after' : T + (T === 1 ? ' turn. ' : ' turns. ') + gap.toFixed(1) + ' mL is empty now',
      S.turned < 0.01 ? (inside(S) ? beads ? 'a comparison, not a liquid' : 'a model: numbers and room are true, places are drawn' : 'the stopper is sealed · the balance reads the ' + (beads ? 'grains' : 'liquids') + ' alone' + (n || beads ? '' : ' · block: numbers and room true, places drawn')) : beads ? 'a comparison, not a liquid: sand falls into the gaps' : p.pair === 'water' ? 'water on water: nothing new to fit together' + (n ? '' : ' · block: numbers and room true, places drawn') : inside(S) ? 'a model: numbers and room are true, places are drawn' : 'different molecules pull on each other and settle closer together' + (n ? '' : ' · block: numbers and room true, places drawn'));
  }
  const _zv = {}; function zAtVol(fl, v) { const k = fl.kind + v.toFixed(2); if (_zv[k] != null) return _zv[k]; let a = 0, b = fl.H; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (fl.volAt(m) < v) a = m; else b = m; } return (_zv[k] = a); }
  /* where the top of the liquid stands on the flask, from its foot: for the label */
  const scZ = (S, V, straight) => straight ? 0.156 * V / 100 + 0.004 : 0.0552 + (Math.max(90, V) - 90) * 0.01 + 0.004;


  /* ---------- 3. the grain that never sits still ---------- */
  const FR = 0.115, HALF = 34, UM = FR / HALF, FX = -0.045, DCX = 0.165;                 // the eyepiece shows 68 µm across
  const DUST = { pollen: { name: 'pollen specks', one: 'speck from a flower', c: '#D9962B' }, stone: { name: 'stone dust', one: 'speck of stone', c: '#7D8794' }, soot: { name: 'soot', one: 'speck of soot', c: '#22262C' } };
  const fieldAt = (x, y) => { const t = 0.45, z0 = FR * Math.cos(t) + 0.016, a = Math.PI / 2 - t; return [FX + x, y * Math.cos(a) - 0.0035 * Math.sin(a), z0 + y * Math.sin(a) + 0.0035 * Math.cos(a)]; };
  function drawEvidence(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A7(), n = nar(g), W = S.dive;
    const sc = G.scene(S, 'evidence' + p.dust + W.r.toFixed(2) + p.near + n, K => {
      K.lab({ w: 1.2, d: 0.62 }); A.scope(K, { at: [-0.265, 0.03, 0], rot: [0, 0, 0.35] }); A.bottle(K, [DUST[p.dust].name.toUpperCase(), 'in water'], { at: [-0.185, -0.085, 0], r: 0.017, h: 0.060, glass: '#CFE8EE', liquid: DUST[p.dust].c });
      K.cable([[-0.262, 0.075, 0.30], [-0.24, 0.12, 0.25], [-0.17, 0.12, 0.05], [-0.08, 0.05, 0.012]], '#20262F', { r: 0.0022 });
      const f = A.field(K, FR, { at: [FX, 0, 0], sq: 10 * UM }), T = K.T, geo = p.dust === 'stone' ? new T.IcosahedronGeometry(1, 0) : p.dust === 'soot' ? new T.DodecahedronGeometry(1, 0) : new T.SphereGeometry(1, 16, 10);
      const gr = K.swarm(40, geo, p.dust === 'pollen' ? 'gloss' : 'matt', { in: f.in, m: { color: '#FFFFFF' } }), one = A.ribbon(K, 60, 0.0011, '#D5281E', { in: f.in }), all = A.ribbon(K, 900, 0.0006, '#5B6B84', { in: f.in }), dots = K.swarm(420, 0.0013, 'glow', { in: f.in, m: { color: '#D5281E' }, seg: 10, cast: false }), bell = K.sphere(0.0085, 'glow', { in: f.in, at: [FR * 0.74, FR * 0.74, 0.006], m: { color: '#FFFFFF' }, cast: false }), bg = K.glow('#FFB42A', 0.06, { in: f.in, at: [FR * 0.74, FR * 0.74, 0.012] }); K.lathe([[0, 0], [0.012, 0], [0.012, 0.005], [0.0095, 0.007], [0, 0.007]], 'chrome', { in: f.in, at: [FR * 0.74, FR * 0.74, -0.004] }); const zz = 0;
      const cu = A.cube(K, 0.15, 0.15, 0.15, { at: [DCX, 0, 0], text: '× ' + Math.round(150 / W.side) + ' 000 000 · 1 WATER MOLECULE IN 1,000 DRAWN', dark: '#152234' }), s1 = 0.15 / W.side, wa = A.atoms(K, { O: 420, H: 840 }, { in: cu.in, s: s1 * 1e-3, seg: 12, cast: false });
      const na = Math.min(2400, Math.round(4 * Math.PI * W.r * W.r / 0.072)), ra = Math.sqrt(4 * Math.PI * W.r * W.r / na) * 0.56, gold = K.swarm(na, ra * s1, 'gold', { in: cu.in, seg: 12, m: { roughness: 0.26 } }), core = K.sphere((W.r - ra) * s1, 'gold', { in: cu.in, m: { color: '#9A6A12' } }), P = []; for (let i = 0; i < na; i++) { const z = 1 - 2 * (i + 0.5) / na, a = i * 2.399963, q = Math.sqrt(1 - z * z); P.push([Math.cos(a) * q, Math.sin(a) * q, z]); }
      const arr = K.arrow('#FF5A4D', 0.0024, { in: cu.in }), mt = K.meter('KNOCKS, LEFT · RIGHT', n ? { at: [DCX + 0.02, -0.115, 0], w: 0.100, h: 0.050, tilt: 0.7 } : { at: [DCX + 0.135, -0.055, 0], rot: [0, 0, -0.32], w: 0.100, h: 0.054, tilt: 0.45 });
      return (s, g0) => {
        cu.visible = !hideCube(s, g0); mt.visible = !n; const rg = Math.max(0.5 * s.p.wid * UM, 0.0011); s.grains.forEach((q, i) => { const on = Math.hypot(q.x, q.y) < HALF - 1.5; gr.at(i, q.x * UM, q.y * UM, rg + 0.0006, on ? p.dust === 'pollen' ? [rg * 1.35, rg * 0.8, rg * 0.8] : rg : 0); gr.tint(i, i ? DUST[p.dust].c : p.dust === 'soot' ? '#4A505A' : DUST[p.dust].c); }); gr.done(s.grains.length);
        const m0 = s.grains[0].marks, pt = q => [q[0] * UM, q[1] * UM, 0.0009]; one.set(m0.map(pt)); let k = 0; m0.forEach(q => { if (Math.hypot(q[0], q[1]) < HALF - 0.5) dots.at(k++, q[0] * UM, q[1] * UM, 0.0012); }); dots.done(k);
        all.visible = s.p.auto === 'auto'; if (all.visible) { let c = 0; const T3 = K.T, X = new T3.Vector3(1, 0, 0), v = new T3.Vector3(), qq = new T3.Quaternion(); s.grains.forEach((q, i) => { if (!i) return; for (let j = 1; j < q.marks.length && c < 900; j++) { const a = pt(q.marks[j - 1]), b = pt(q.marks[j]); if (Math.hypot(b[0], b[1]) > FR * 0.96 || Math.hypot(a[0], a[1]) > FR * 0.96) continue; v.set(b[0] - a[0], b[1] - a[1], 0); const l = v.length() || 1e-9; qq.setFromUnitVectors(X, v.divideScalar(l)); all.at(c++, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.0007, [l, 0.0006, 0.0003], qq); } }); all.done(c); }
        bell.material.color.set(s.bell ? '#FFB42A' : '#59616E'); bg.visible = s.bell; bg.material.opacity = 0.5 + 0.4 * Math.sin(s.ta * 9);
        const w = s.dive, c0 = w.side / 2; wa.begin(); w.m.forEach(m => wa.put('h2o', (m.x - c0) * s1, (m.y - c0) * s1, m.z * s1, m.q)); wa.done(); P.forEach((q, i) => gold.at(i, (w.gx - c0 + q[0] * (w.r - ra * 0.4)) * s1, (w.gy - c0 + q[1] * (w.r - ra * 0.4)) * s1, (w.gz + q[2] * (w.r - ra * 0.4)) * s1)); gold.done(); core.position.set((w.gx - c0) * s1, (w.gy - c0) * s1, w.gz * s1);
        const l = Math.hypot(w.nx, w.ny, w.nz) || 1e-9, ln = clamp(l * 0.03, 0, 0.020), o = [(w.gx - c0) * s1, (w.gy - c0) * s1, w.gz * s1], d = [w.nx / l, w.ny / l, w.nz / l], r0 = w.r * s1; arr.set(o.map((q, i) => q + d[i] * r0), o.map((q, i) => q + d[i] * (r0 + ln * 0.6 + 0.010))); mt.show(w.L + ' · ' + w.R, '', '#FFD27A', w.L === w.R ? 'even, for a moment' : w.L > w.R ? 'pushed to the right' : 'pushed to the left');
      };
    }, Object.assign({ focus: [-0.03, 0, 0.12], radius: 0.5 }, look(S, g, [[-0.315, -0.10, 0], [0.352, 0.08, 0.325]], [[-0.168, -0.10, 0], [0.080, 0.07, 0.26]], { theta: -1.5, phi: 0.2 }, [DCX, 0, 0.15, 0.166])));
    G.draw(g, S, sc, { bg: BG });
    const q = S.grains[0]; if (p.auto === 'hand' && S.bell && !inside(S)) G.handle(g, S, fieldAt(q.x * UM, q.y * UM), 'mark', { r: 12 });
    const m = q.marks.length - 1, lh = S.hops.length ? S.hops[S.hops.length - 1] : null, all40 = p.auto === 'auto', mean = S.nHop ? S.sumHop / S.nHop : 0;
    G.labels(g, S, [{ at: fieldAt(-FR * 0.6, -FR * 0.70), text: inside(S) ? null : '1 square = 10 µm', sub: 'a seventh of a hair', side: 'b' }, { at: [DCX + 0.066, 0, 0.160], text: hideCube(S, g) ? null : 'inside: a golden grain in water', sub: '200 times smaller than on the slide', side: -1.1 }, { at: fieldAt(FR * 0.74, FR * 0.80), text: S.bell && !all40 && !inside(S) ? 'the bell: mark it' : null, side: 't', colour: '#FFD27A' }]);
    const far = Math.max(0, ...q.marks.map(z => Math.hypot(z[0] - q.marks[0][0], z[1] - q.marks[0][1])));
    K0.header(g, m < 1 && !S.bell ? 'A ' + DUST[p.dust].one + ' in still water. The bell rings every 30 seconds' : S.bell && !all40 ? 'The bell has rung: tap the gold ring to mark where the ' + (p.dust === 'pollen' ? 'speck' : 'grain') + ' is' :
      m >= 10 ? (p.dust === 'pollen' && mean >= 0.7 * p.wid ? 'Ten marks, ten hops, no two alike. Now try stone' : mean < 0.7 * p.wid ? 'These grains hardly stir: a mean hop of ' + mean.toFixed(1) + ' µm, much less than their own width' : cap(DUST[p.dust].name) + ' dances like pollen. It is not alive: water you cannot see is pushing it') : all40 ? 'Mark ' + m + ' of 10. The average hop of 40 grains is ' + mean.toFixed(1) + ' µm' : inside(S) ? 'Mark ' + m + ' of 10: the microscope marks for you' : 'Mark ' + m + ' of 10. The last hop was ' + lh.d.toFixed(1) + ' µm, ' + lh.w,
      inside(S) && Number.isFinite(+W.L) ? (n ? 'golden grain: ' : 'golden grain, not the one on the slide: ') + W.L + ' knocks from the left, ' + W.R + ' from the right' : '1 µm is a thousandth of a millimetre · grains ' + p.wid + ' µm wide · water at ' + p.Tw + ' °C' + (p.gly ? ', ' + p.gly + ' % glycerine' : '') + (m > 1 && !all40 ? ' · farthest from the start ' + far.toFixed(0) + ' µm' : ''));
  }

  /* ---------- 4. what is in the bubbles ---------- */
  const HX = 0.0, SPL = { rest: [-0.02, -0.10, 0.012] };
  function drawAtoms(S, g) { (S.p.machine === 'flame' ? drawFlame : drawElec)(S, g); }
  /* the molecules: whole ones leaving the water, or ones that come apart */
  function molView(K, A, cu, k, split) {
    const at = A.atoms(K, { O: 460, H: 920 }, { in: cu.in, s: k * 1e-3, seg: 14, cast: !split, m: split ? { transparent: true, opacity: 0.20, depthWrite: false } : {} }), on = split ? A.atoms(K, { O: 2, H: 4 }, { in: cu.in, s: k * 1e-3, seg: 32 }) : null, gl = split ? [K.glow('#8FC3FF', 0.05, { in: cu.in, alpha: 0.5 }), K.glow('#FF9C8A', 0.05, { in: cu.in, alpha: 0.5 })] : [];
    const base = split ? 0.20 : 1; let was = base;
    return s => { const op = s.tugHeld || s.tugFree ? (split ? 0.06 : 0.22) : base; was += (op - was) * 0.25; Object.values(at.sw).forEach(q => { q.material.opacity = was; const tr = split || was < 0.98; if (q.material.transparent !== tr) { q.material.transparent = tr; q.material.depthWrite = !tr; q.material.needsUpdate = true; } }); at.begin(); s.mol.m.forEach(m => at.put('h2o', m.x, m.y, m.z, m.q)); at.done(); if (!split) return; const pulling = s.tugHeld || s.tugFree; on.visible = !pulling; const ev = pulling ? null : s.mol.ev, P = ev ? splitAt(ev.u) : []; on.begin(); P.forEach(q => on.atom(q[0], q[1], q[2], q[3], A.EL[q[0]].r * k * 1e-3 * 0.94)); on.done(); gl.forEach((q, i) => { q.visible = !!ev && ev.u > 0.62; if (q.visible) q.position.set(i ? 0.026 + 0.01 : -0.026, 0.0, P[0][3]); }); };
  }
  /* the pull. The dial climbs with the stretch; at the full stretch the tie gives way and the piece comes off. It goes the way the hand goes and stays inside the block */
  const tugFull = S => S.p.machine === 'flame' ? M.pull.molecule : M.pull.bond, tugE = S => S.tugFree ? tugFull(S) : tugFull(S) * S.tug * 0.96, opened = S => seen(S), TS = 5e-5;
  function tugPos(S) { const w = S.p.machine === 'flame', B = w ? [0.004, -0.050, 0.046] : [0, -0.050, 0.034], top = w ? 0.136 : 0.156, sd = S.tugS, q = w ? B.slice() : [B[0] + sd * 75.7 * TS, B[1], B[2] - 52.6 * TS], l = S.tugFree ? 0.016 + 0.034 * Math.min(1.4, S.tug) : w ? 0.018 * S.tug : 0.021 * S.tug, sh = w || S.tugFree ? 0 : 0.0006 * S.tug * Math.sin(S.ta * 60); return { B, at: [clamp(q[0] + S.tugD[0] * l + sh, -0.054, 0.054), q[1] - 0.10 * l, clamp(q[2] + S.tugD[1] * l, 0.012, top - 0.014)] }; }
  function tugMol(K, A, cu, whole) {
    const a = A.atoms(K, { O: 1, H: 2 }, { in: cu.in, s: TS, seg: 30 }), h = K.glow('#FFE08A', 0.040, { in: cu.in, alpha: 0.55 }), fl = K.glow('#FFFFFF', 0.06, { in: cu.in, alpha: 0.9 }), m = K.mat('glow', { color: '#FFE08A', transparent: true, opacity: 0.9 }), tie = K.cyl(1, 1, m, { in: cu.in, bevel: 0, seg: 12, cast: false }), Z = new K.T.Vector3(0, 0, 1), v = new K.T.Vector3();
    return s => { const P = tugPos(s), B = P.B, c = whole ? P.at : B; a.begin(); a.atom('O', c[0], c[1], c[2] + 6 * TS, 152 * TS * 0.94); [-1, 1].forEach(i => { const q = !whole && i === s.tugS ? P.at : [c[0] + i * 75.7 * TS, c[1], c[2] - 52.6 * TS]; a.atom('H', q[0], q[1], q[2], 110 * TS * 0.94); }); a.done(); h.position.set(P.at[0], P.at[1] + 0.006, P.at[2]);
      const D = [P.at[0] - B[0], P.at[1] - B[1], P.at[2] - B[2]], L = Math.hypot(D[0], D[1], D[2]); tie.visible = !s.tugFree && s.tug > 0.03 && L > 1e-4; if (tie.visible) { tie.position.set(B[0], B[1] - 0.009, B[2]); tie.quaternion.setFromUnitVectors(Z, v.set(D[0], D[1], D[2]).normalize()); const r = 0.0034 * (1 - 0.70 * s.tug); tie.scale.set(r, r, L); } fl.visible = s.snap > 0.02; if (fl.visible) { fl.position.set((B[0] + P.at[0]) / 2, B[1] - 0.012, (B[2] + P.at[2]) / 2); fl.scale.setScalar(0.03 + 0.07 * (1 - s.snap)); fl.material.opacity = s.snap; } };
  }
  /* where the block of molecules stands, and how much larger it is drawn on a wide stage: [x, times] */
  const BLK = { flame: [-0.262, 1.40, -0.215], electric: [-0.262, 1.55, -0.205] }, blk = S => S.nar ? [BLK[S.p.machine][2], 1] : BLK[S.p.machine], slide = S => -0.42 * (1 - ease(S.bk));
  const inBlk = (S, q) => { const [x, k] = blk(S); return [x + q[0] * k, q[1] * k, q[2] * k]; }, tugAt = S => { const q = tugPos(S).at; return inBlk(S, [q[0], q[1] - 0.008, 0.016 + q[2]]); };
  const PULLED = S => S.log.pull.flame && S.log.pull.electric;
  /* until the gas has been tested, the closer look is at the tube itself */
  const tubeClose = S => S.p.near === 'inside' && !seen(S);
  function drawFlame(S, g) {
    const wideL = (a, b) => +(a + (b - a) * ease(S.bk)).toFixed(3), p = S.p, G = window.GL3, K0 = kit(), A = A7(), n = nar(g); S.nar = n;
    const sc = G.scene(S, 'flame' + p.near + n, K => {
      K.lab({ w: 1.1, d: 0.6 }); const bx = -0.045, cx = 0.075, bz = 0.150;
      const bu = K.burner({ at: [bx, 0, 0] }); bu.scale.setScalar(0.80); [0, 1, 2].forEach(i => { const a = i * TAU / 3 + 0.5; K.rod([bx + Math.cos(a) * 0.062, Math.sin(a) * 0.062, 0], [bx + Math.cos(a) * 0.050, Math.sin(a) * 0.050, bz - 0.003], 0.0032, 'castIron'); }); K.lathe([[0.046, 0], [0.054, 0], [0.054, 0.004], [0.046, 0.004]], 'castIron', { at: [bx, 0, bz - 0.005] }); K.box([0.105, 0.105, 0.0012], 'steel', { at: [bx, 0, bz - 0.0006], bevel: 0, m: { color: '#A9AFB6' } });
      const hot = K.beaker(0.046, 0.092, { at: [bx, 0, bz] }), cold = K.beaker(0.046, 0.092, { at: [cx, 0.0, 0.0] }); hot.fill(0.072, '#8CC4E4', 0.30); cold.fill(0.072, '#6FB4E8', 0.36); const ice = A.things ? K.swarm(5, new K.T.RoundedBoxGeometry(0.018, 0.018, 0.015, 2, 0.003), 'ice', { at: [cx, 0, 0.069], order: 4 }) : null; for (let i = 0; i < 5; i++) ice.at(i, Math.cos(i * 1.9) * 0.028, Math.sin(i * 1.9) * 0.026, 0, 1); ice.done();
      const tb = K.group(), tl = 0.094, tr = 0.0090; K.lathe([[tr, 0], [tr + 0.0012, 0], [tr + 0.0012, tl - tr], [tr * 0.75, tl - tr * 0.28], [0, tl + 0.0012], [0, tl], [tr * 0.68, tl - tr * 0.30], [tr, tl - tr]], 'glass', { in: tb, order: 7 }); const wa = K.cyl(tr - 0.0003, 1, 'liquid', { in: tb, bevel: 0, order: 4, m: { color: '#6FB0DC', opacity: 0.55, side: K.T.FrontSide } }), men = K.cyl(tr - 0.0004, 0.0008, 'liquid', { in: tb, bevel: 0, order: 5, m: { color: '#E4F6FF', opacity: 0.9 } }); const bung = K.lathe([[0, -0.006], [0.0075, -0.006], [0.0092, 0.004], [0.0070, 0.006], [0, 0.006]], 'rubber', { in: tb, m: { color: '#D2452F' } }); K.lathe([[tr + 0.0014, 0], [tr + 0.0040, 0.001], [tr + 0.0040, 0.010], [tr + 0.0014, 0.011]], 'plastic', { in: tb, at: [0, 0, tl - 0.020], m: { color: '#2F6FD6' } });
      A.strip(K, 0.0125, 0.070, 16, 0, 2, 8, { in: tb, at: [0.019, -0.004, tl - 0.044], rot: [Math.PI / 2, 0, 0], ink: '#16324A', px: 120 });
      const bub = K.swarm(110, 0.0030, 'glass', { order: 5, seg: 14, m: { opacity: 0.10, color: '#EAF8FF', userData: { rim: 1.0 } } }), st = K.puffs(22, { at: [bx, 0, bz + 0.10], spread: 0.035, rise: 0.12, size: 0.035, alpha: 0.14, life: 2.6 });
      const cu = A.cube(K, 0.14, 0.11, 0.15, { at: [blk(S)[0], 0, 0], text: 'INSIDE THE BEAKER × ' + (n ? 50 : 70) + ' 000 000', dark: '#152234' }), mv = molView(K, A, cu, 0.05), tg = tugMol(K, A, cu, true), ga = A.gauge(K, { at: n ? [-0.112, -0.050, 0] : [-0.128, -0.110, 0], r: n ? 0.031 : 0.040, max: 12, step: 1, big: 4, title: 'ENERGY', unit: '', fmt: v => String(v) });
      const gx = ga.position.x, jar = n ? null : A.bottle(K, ['WATER', 'boiled: no air in it'], { at: [-0.170, -0.02, 0], r: 0.024, h: 0.085, glass: '#CFE8EE', liquid: '#8CC4E4' }); cu.scale.setScalar(blk(S)[1]); return (s, g0) => {
        cu.visible = !hideCube(s, g0) && opened(s); ga.visible = cu.visible; if (!n) { jar.visible = s.bk < 0.01; cu.position.x = blk(s)[0] + slide(s); ga.position.x = gx + slide(s); } tg(s); const b = s.boil, h = s.steam; bu.flame(s.p.heat, 1, s.ta); st.emit = b * (0.3 + s.p.heat); st.step(s.ta); let k = 0; for (let i = 0; i < 110; i++) { if (hsh(i, 5) > b * (0.25 + 0.75 * s.p.heat)) continue; const u = (hsh(i, 1) + s.ta * (0.7 + 0.5 * hsh(i, 2))) % 1, a = hsh(i, 3) * TAU, r = 0.036 * Math.sqrt(hsh(i, 4)) * (0.7 + 0.3 * u); bub.at(k++, bx + Math.cos(a) * r, Math.sin(a) * r, bz + 0.006 + u * 0.064, (0.35 + 0.95 * u) * (0.6 + 0.8 * hsh(i, 6))); } bub.done(k);
        const q = s.tubePos, P = tubeAt(q); tb.position.set(P[0], 0, P[2]); bung.visible = q > 0.04 && q < 0.97; const wl = tl - tr * 0.4 - clamp(h / 16, 0, 1) * 0.080; wa.scale.z = Math.max(0.001, wl); men.position.z = wl; men.visible = h > 0.05; mv(s); ga.read(tugE(s));
      };
    }, Object.assign({ refit: true, focus: [-0.03, 0, 0.13], radius: 0.45 }, look(S, g, [[wideL(-0.150, -0.375), -0.10, 0], [0.165, 0.08, 0.330]], [[-0.115, -0.08, 0], [0.145, 0.07, 0.330]], { theta: -1.5, phi: 0.16 }, n ? [-0.215, 0, 0.14, 0.166] : [-0.235, 0, 0.196, 0.232], null, 0.145)));
    sc.o.frame = look(S, g, [[wideL(-0.150, -0.375), -0.10, 0], [0.165, 0.08, 0.330]], null, null, [-0.235, 0, 0.196, 0.232]).frame; sc.o.frameN = null; if (n) { const N = look(S, g, null, [[-0.115, -0.08, 0], [0.145, 0.07, 0.330]], null, [-0.215, 0, 0.14, 0.166], null, 0.145); sc.o.frameN = N.frameN || N.frame; sc.o.frame = sc.o.frameN; } if (tubeClose(S) && (S.tubePos < 0.02 || S.tubePos > 0.9)) sc.o.frame = sc.o.frameN = S.tubePos < 0.5 ? [[-0.130, -0.05, 0.125], [0.040, 0.05, 0.315]] : [[-0.010, -0.05, 0], [0.160, 0.05, 0.190]];
    G.draw(g, S, sc, { bg: BG });
    const q = S.tubePos, tp = tubeAt(q); tp[2] += 0.080; tp[1] = -0.012; if (!inside(S) && (q < 0.02 && S.steam > 6 || q > 0.98 && S.steam < 0.5)) G.handle(g, S, tp, 'tube'); const cubeOn = !hideCube(S, g) && opened(S) && (n || S.bk > 0.98); if (cubeOn && !S.tugFree && !S.tugHeld) G.handle(g, S, tugAt(S), 'tug', { r: 13 });
    const cold = p.tube === 'cold', open = q > 0.995, done = cold && open && S.steam < 0.35, off = S.boil < 0.3, tm = S.tugMax;
    names(g, S, [{ at: [-0.045, 0, 0.245], text: inside(S) || q > 0.02 && q < 0.6 ? null : off ? 'hot water, not boiling' : 'boiling water, 100 °C', side: -2.2 }, { at: [0.12, 0, 0.05], text: inside(S) ? null : 'ice water', side: 'r' }, { box: q > 0.6 ? [[0.033, -0.04, 0], [0.118, 0.04, 0.120]] : null, to: [tp[0], 0, tp[2] + 0.018], at: [tp[0] + 0.006, 0, tp[2] - 0.02], text: inside(S) ? null : S.steam > 0.5 ? 'gas in the tube' : done ? 'the tube is full of water' : 'tube, full of water', sub: S.steam > 0.5 ? S.steam.toFixed(0) + ' mL' + (q > 0.04 && !open ? ', closed with a stopper' : '') : null, side: q > 0.6 ? 't' : 'r' }, { at: inBlk(S, [-0.030, -0.05, 0.150]), text: cubeOn ? 'its molecules' : null, sub: S.tugHeld || S.tugFree ? 'all but one are faded' : off ? 'jostling, none leaving' : 'some leave whole', side: 't' }, Object.assign({ at: tugAt(S), text: !cubeOn || S.tugHeld ? null : S.tugFree || tm >= 1 ? 'one molecule out: energy 1' : 'pull this molecule out', side: inside(S) ? 'r' : 'b', r: 6, colour: '#FFE08A' }, n ? { box: [0, 1].map(i => tugAt(S).map((v, j) => v + (i ? 1 : -1) * [0.014, 0.001, 0.014][j])), to: tugAt(S), side: 'tr' } : { box: [inBlk(S, [-0.075, -0.075, 0.03]), inBlk(S, [0.075, -0.075, 0.12])], to: tugAt(S), side: 'l' })]);
    K0.header(g, S.tugHeld || S.tugFree ? (S.tugFree ? 'It came away easily, and whole: energy 1' + (PULLED(S) ? '. One hydrogen off its oxygen: about ' + M.pull.bond.toFixed(0) : '') : 'Pulling one whole molecule away from its neighbours: energy ' + tugE(S).toFixed(1)) : done ? (n ? 'Only water is left. The bubbles were water' : 'It cooled and nothing but water is left. The bubbles were water all along') : cold && open ? 'The stopper is out, under ice water. The gas is shrinking: ' + S.steam.toFixed(1) + ' mL left' : cold && q < 0.02 ? 'The tube is full of gas. Next it is closed with a stopper and carried to the ice water' : cold ? 'Closed with a stopper under water, and carried across: ' + S.steam.toFixed(0) + ' mL of gas inside' : S.steam > 13 ? 'The tube is full of whatever the bubbles are. Carry it to the ice water' : off ? (p.heat < 0.12 ? 'The flame is off, and no big bubbles rise' : 'The water is coming to the boil') : 'Bubbles are filling the upside-down tube: ' + S.steam.toFixed(0) + ' mL',
      S.tugHeld || S.tugFree ? (S.tugFree ? 'the molecule itself is not harmed: boiling does this to every one of them' : 'one is the energy that frees one molecule') : done ? 'every molecule stayed whole' + (S.log.pull.flame ? ': it only moved away from its neighbours, and came back' : n && !inside(S) ? ' · tap “Close up” and pull one out' : ' · now pull one out of the water and watch the dial') : 'this water has boiled for a while, so the air that was in it is gone');
  }
  /* the way of the tube: straight up over the rim, across, and down into the ice water */
  function tubeAt(q) { const a = ease(q / 0.36), b = ease((q - 0.34) / 0.32), c = ease((q - 0.64) / 0.36), z0 = 0.150 + 0.016, z1 = 0.150 + 0.100, z2 = 0.014; return [-0.045 + 0.12 * b, 0, z0 + (z1 - z0) * a + (z2 - z1) * c]; }
  function drawElec(S, g) {
    const wideL = (a, b) => +(a + (b - a) * ease(S.bk)).toFixed(3), p = S.p, G = window.GL3, K0 = kit(), A = A7(), n = nar(g), I = S.I;
    const sc = G.scene(S, 'elec' + p.near + n, K => {
      K.lab({ w: 1.2, d: 0.62 }); const hf = A.hofmann(K, { at: [HX, 0, 0] }), su = A.supply(K, { at: [0.195, -0.01, 0], max: 12 }), t = su.term.map(q => [q[0] + 0.195, q[1] - 0.01, q[2]]); su.set(0);
      K.cable([t[0], [t[0][0] - 0.01, t[0][1] - 0.025, 0.004], [0.02, -0.085, 0.004], [-0.035, -0.045, 0.02], [-0.045, 0, 0.060]], '#20242B'); K.cable([t[1], [t[1][0], t[1][1] - 0.030, 0.004], [0.085, -0.072, 0.004], [0.052, -0.03, 0.02], [0.045, 0, 0.060]], '#C4342A');
      const sp = A.splint(K, {}), pop = K.glow('#CFE2FF', 0.10, { alpha: 0.9 }), cu = A.cube(K, 0.15, 0.11, 0.17, { at: [blk(S)[0], 0, 0], text: 'INSIDE THE TUBE × ' + (n ? 50 : 80) + ' 000 000', dark: '#152234' }), mv = molView(K, A, cu, 0.05, true), tg = tugMol(K, A, cu, false), ga = A.gauge(K, { at: n ? [-0.095, -0.055, 0] : [-0.100, -0.115, 0], r: n ? 0.031 : 0.044, max: 12, step: 1, big: 4, title: 'ENERGY', unit: '', fmt: v => String(v) });
      const gx = ga.position.x, jar = n ? null : A.bottle(K, ['SALT', 'table salt'], { at: [-0.170, -0.03, 0], r: 0.026, h: 0.085, glass: '#DDEFF2', liquid: '#F4F4F0' }); cu.scale.setScalar(blk(S)[1]); return (s, g0) => {
        cu.visible = !hideCube(s, g0) && opened(s); ga.visible = cu.visible; if (!n) { jar.visible = s.bk < 0.01; cu.position.x = blk(s)[0] + slide(s); ga.position.x = gx + slide(s); } tg(s); su.set(s.p.volts); su.show(s.p.volts.toFixed(1), s.I >= 0.001 ? s.I.toFixed(2) : '0.00', 'A'); hf.gas(s.Hv, s.Ov, clamp(s.I / 0.10, 0, 1), s.ta); hf.keys(s.open[0], s.open[1]); sp.position.set(s.spl[0], s.spl[1], s.spl[2]); sp.rotation.set(0, 0, s.spl[3]); sp.burn(0.6, s.flame, s.ta); pop.visible = s.pop > 0; pop.position.set(HX - 0.045, 0, 0.372); pop.scale.setScalar(0.05 + 0.16 * (1 - s.pop)); pop.material.opacity = s.pop; mv(s); ga.read(tugE(s));
      };
    }, Object.assign({ refit: true, focus: [0, 0, 0.18], radius: 0.55 }, look(S, g, [[wideL(-0.150, -0.385), -0.155, 0], [0.285, 0.10, 0.485]], [[-0.105, -0.155, 0], [0.27, 0.09, 0.485]], { theta: -1.5, phi: 0.13 }, n ? [-0.205, 0, 0.15, 0.186] : [-0.235, 0, 0.232, 0.288], null, 0.150)));
    sc.o.frame = look(S, g, [[wideL(-0.150, -0.385), -0.155, 0], [0.285, 0.10, 0.485]], null, null, [-0.235, 0, 0.232, 0.288]).frame; sc.o.frameN = null; if (n) { const N = look(S, g, null, [[-0.105, -0.155, 0], [0.27, 0.09, 0.485]], null, [-0.205, 0, 0.15, 0.186], null, 0.150); sc.o.frameN = N.frameN || N.frame; sc.o.frame = sc.o.frameN; } if (tubeClose(S)) sc.o.frame = sc.o.frameN = [[-0.110, -0.05, 0.150], [0.110, 0.05, 0.385]];
    G.draw(g, S, sc, { bg: BG });
    const cubeOn = !hideCube(S, g) && opened(S) && (n || S.bk > 0.98); if (cubeOn && !S.tugFree && !S.tugHeld) G.handle(g, S, tugAt(S), 'tug', { r: 13 }); if (S.flameUp <= 0 && !inside(S)) { G.handle(g, S, [S.spl[0] + 0.030 * Math.cos(S.spl[3]), S.spl[1] + 0.030 * Math.sin(S.spl[3]), S.spl[2]], 'splint'); } if (!inside(S)) { const a = (225 - 270 * p.volts / 12) * Math.PI / 180; G.handle(g, S, [0.195 + 0.044 + Math.cos(a) * 0.026, -0.080, 0.050 + Math.sin(a) * 0.026], 'knob', { r: 9 }); }
    const T = S.tests, both = T.H && T.O;
    names(g, S, [{ box: [[HX - 0.056, 0, n ? 0.215 : 0.290], [HX - 0.050, 0, n ? 0.221 : 0.296]], at: [HX - 0.045, 0, 0.293], text: inside(S) ? null : T.H ? 'hydrogen' : 'left tube', sub: S.Hv.toFixed(1) + ' mL', side: 'l', colour: T.H ? '#A9CBFF' : null }, { box: [[HX + 0.050, 0, 0.215], [HX + 0.056, 0, 0.221]], at: [HX + 0.045, 0, 0.217], text: inside(S) ? null : T.O ? 'oxygen' : 'right tube', sub: S.Ov.toFixed(1) + ' mL', side: 'r', colour: T.O ? '#FFB3A6' : null }, { at: inBlk(S, [-0.055, -0.05, 0.178]), text: cubeOn ? 'the molecules' : null, sub: S.tugHeld || S.tugFree ? 'all but one are faded' : S.mol.ev && S.mol.ev.u < 0.3 ? 'two water molecules…' : S.mol.ev && S.mol.ev.u < 0.62 ? 'come apart into six atoms…' : S.mol.made ? S.mol.made * 2 + ' water → ' + S.mol.made * 2 + ' hydrogen + ' + S.mol.made + ' oxygen' : S.I < 1e-4 ? 'none comes apart' : 'one pair at a time, slowed down', side: 't' }, Object.assign({ at: tugAt(S), text: !cubeOn || S.tugHeld ? null : S.tugFree || S.tugMax >= 1 ? 'one hydrogen off: energy about 11' : 'pull this hydrogen off', side: inside(S) ? 'r' : 'b', r: 6, colour: '#FFE08A' }, n ? { box: [0, 1].map(i => tugAt(S).map((v, j) => v + (i ? 1 : -1) * [0.014, 0.001, 0.014][j])), to: tugAt(S), side: 'tr' } : { box: [inBlk(S, [-0.075, -0.075, 0.03]), inBlk(S, [0.075, -0.075, 0.12])], to: tugAt(S), side: 'l' })], cubeOn ? [[inBlk(S, [-0.080, -0.075, 0]), inBlk(S, [0.080, 0.075, 0.176])]] : []);
    K0.header(g, S.tugHeld || S.tugFree ? (S.tugFree ? 'Snap! One hydrogen atom off: energy about ' + M.pull.bond.toFixed(0) + (PULLED(S) ? '. A whole molecule needed only 1' : '') : 'The tie stretches and holds: energy ' + tugE(S).toFixed(1) + '. Pull harder') : S.pop > 0 ? 'Pop! The gas in the left tube burns in a flash' : S.blaze > 0 ? 'The splint blazes up: the gas in the right tube feeds a flame' : I < 1e-4 && S.Hv < 0.05 ? (p.volts < 0.05 ? 'The supply is off. Turn the knob and watch the two metal strips' : p.volts < 1.9 ? p.volts.toFixed(1) + ' volts is too weak a push: no bubbles' : 'Almost nothing: pure water hardly lets the current through') :
      both ? 'Two different gases, ' + (S.Ov > 0.3 ? (S.Hv / S.Ov < 2.25 ? '2 to 1' : S.Hv.toFixed(0) + ' mL to ' + S.Ov.toFixed(0) + ' mL') : '2 to 1') + '. The water molecule came apart' : S.Hv.toFixed(1) + ' mL in the left tube, ' + S.Ov.toFixed(1) + ' mL in the right',
      S.tugHeld || S.tugFree ? (S.tugFree ? 'what is left is no longer water: electricity does this to both hydrogens' : S.log.pull.flame ? 'the same dial as before: 1 frees a whole molecule' : 'the dial shows the energy of the pull') : both && n && !S.log.pull.electric ? inside(S) ? 'now pull a hydrogen off, and watch the dial' : 'tap “Close up” and pull a hydrogen off' : both ? 'two hydrogen atoms for each oxygen atom · molecule: the smallest bit that is still water' : S.Hv > 3 ? 'at room temperature, and still gas · now hold the splint to each tap' : 'film speeded up ' + ERATE + ' times · a little salt in the water carries the current and is not used up');
  }


  /* ---------- 5. one drop on a wide tray, or a teaspoon on a pond ---------- */
  const TX = -0.075, FKX = 0.350, TW = M.TRAY.l, TD = M.TRAY.w;                                           // the tray's centre, the magnified film's
  function drawScale(S, g) { (S.p.place === 'pond' ? drawPond : drawTray)(S, g); }
  function drawTray(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A7(), n = nar(g), f = S.film, R = S.patch / 2;
    const x0 = d => TX - d / 2, sc = G.scene(S, 'tray' + p.oil + p.near + n, K => {
      K.lab({ w: 1.6, d: 0.9 }); const tr = A.tray(K, TW, TD, { at: [TX, 0, 0] }), zw = tr.z, N = 5200, du = K.swarm(N, 0.00125, 'matt', { m: { color: '#EFE6C8' }, seg: 6, cast: false }), P = []; for (let i = 0; i < N; i++) P.push([(hsh(i, 1) - 0.5) * TW * 0.995, (hsh(i, 2) - 0.5) * TD * 0.995, 0.6 + 0.8 * hsh(i, 3)]);
      const dr = A.dropper(K, { at: [TX, 0, zw + 0.07], arm: 0.262 }), dp = K.sphere(0.0017, 'liquid', { m: { color: '#FFE3A0', opacity: 0.8 } }), fm = K.mesh(new K.T.CircleGeometry(1, 72), 'liquid', { at: [TX, 0, zw + 0.0004], order: 3, m: { color: '#BFD8E8', opacity: 0.10 } }), ru2 = [0.4, 0.45].map(l => K.ruler(l, {})), mk = K.group(); K.stand(0.26, { at: [TX, 0.182, 0] }); K.box([0.011, 0.036, 0.0030], 'gloss', { in: mk, at: [0.0055, -0.014, 0.0052], bevel: 0.0008, m: { color: '#E8412E' } }); K.box([0.0014, 0.060, 0.0012], 'glow', { in: mk, at: [0, 0.006, 0.0056], bevel: 0, m: { color: '#FF5A4D' } });
      A.bottle(K, [p.oil === 'oleic' ? 'OLEIC ACID' : p.oil === 'olive' ? 'OLIVE OIL' : 'PARAFFIN OIL', 'a little, in alcohol'], { at: [FKX - 0.055, 0.14, 0], glass: '#8A4B1A', liquid: '#C98A2A' });
      const cu = A.cube(K, 0.165, 0.11, 0.125, { at: [FKX, -0.06, 0], text: 'WATER AND OIL, FROM THE SIDE × 30 000 000', dark: '#152234' }), k = 0.03, at = A.atoms(K, { O: 420, H: 1500, C: 700 }, { in: cu.in, s: k * 1e-3, seg: 12 }), wl = []; for (let i = 0; i < 130; i++) wl.push([(hsh(i, 1) - 0.5) * 0.135, (hsh(i, 2) - 0.5) * 0.09, 0.005 + 0.024 * hsh(i, 3), A.quat(hsh(i, 4), hsh(i, 5), hsh(i, 6))]);
      const q55 = a => { const h = a / 2; return [0, Math.sin(h), 0, Math.cos(h)]; }, bar = K.tube([[0.076, -0.050, 0.032], [0.076, -0.050, 0.032 + 1.14 * k]], 0.0008, 'glow', { in: cu.in, m: { color: '#FFD27A' } }), b2 = [0, 1].map(i => K.box([0.010, 0.0015, 0.0012], 'glow', { in: cu.in, at: [0.076, -0.050, 0.032 + i * 1.14 * k], bevel: 0, m: { color: '#FFD27A' } }));
      return (s, g0) => {
        cu.visible = !hideCube(s, g0); const R = s.patch / 2, W2 = TW / 2 - 0.002, D2 = TD / 2 - 0.002; for (let i = 0; i < N; i++) { const q = P[i], r = Math.hypot(q[0], q[1]) || 1e-6, no = 1 + 0.03 * Math.sin(Math.atan2(q[1], q[0]) * 5 + 1) * Math.min(1, R * 20), Rr = R * no, k2 = Math.sqrt(r * r + Rr * Rr) / r; let x = q[0] * k2, y = q[1] * k2; if (Math.abs(x) > W2 || Math.abs(y) > D2) { const c = Math.min(W2 / Math.abs(x), D2 / Math.abs(y)) * (0.965 + 0.035 * hsh(i, 5)); x *= c; y *= c; } du.at(i, TX + x, y, zw + 0.0006 + (s.shake ? 0.02 * (1 - s.shake) * hsh(i, 4) : 0), q[2]); } du.done();
        fm.visible = R > 0.001; fm.scale.set(Math.max(1e-4, R), Math.max(1e-4, R), 1); const d = s.drop; dr.squeeze(d.on ? 1 : 0); dp.visible = d.on; dp.position.set(TX, 0, zw + 0.068 * (1 - d.u * d.u)); dr.position.z = zw + 0.07; ru2.forEach((ru, i) => { const l = i ? 0.45 : 0.4; ru.visible = (s.film.d > 0.39) === !!i; ru.position.set((TX - l / 2) * (1 - s.rul) + (TX - s.film.d / 2) * s.rul, -0.262 * (1 - s.rul) - 0.014 * s.rul, 0.022 * s.rul + 0.002); }); mk.visible = s.rul > 0.95; mk.position.set(TX - s.film.d / 2 + s.p.mark / 100, -0.014, 0.024);
        at.begin(); wl.forEach((w, i) => at.put('h2o', w[0], w[1], w[2] + 0.0006 * Math.sin(s.ta * 3 + i), w[3])); const mono = p.oil !== 'paraffin', edge = s.fell ? -0.066 + 0.112 * clamp(s.patch / Math.max(1e-6, s.film.d), 0, 1) : -1; const nx = 6, ny = 4;
        if (mono) for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = -0.018 + i * 0.0172 + (j % 2) * 0.006; if (x - 0.03 > edge) continue; const wob = 0.05 * Math.sin(s.ta * 2 + i * 1.7 + j); at.put('oleic', x, -0.034 + j * 0.0225, 0.033, q55(-0.80 + wob), 1); }
        else if (s.fell) for (let i = 0; i < 40; i++) { const a = (hsh(i, 9) - 0.5) * 0.5; at.put('alkane', (i % 4 - 1.5) * 0.013 + 0.026, (Math.floor(i / 4) % 5 - 2) * 0.017, 0.038 + Math.floor(i / 20) * 0.024 + (i % 4) * 0.005, [0, Math.sin(-0.62 + a * 0.2), 0, Math.cos(-0.62 + a * 0.2)]); } at.done(); bar.visible = mono && s.known; b2.forEach(q => { q.visible = bar.visible; });
      };
    }, Object.assign({ focus: [0, 0, 0.03], radius: 0.75 }, look(S, g, [[-0.360, -0.262, 0], [0.430, 0.185, 0.080]], [[-0.345, -0.27, 0], [0.225, 0.20, 0.19]], { theta: -1.5, phi: 0.86 }, [FKX, -0.06, 0.165, 0.141])));
    G.draw(g, S, sc, { bg: BG });
    const zw = 0.018, wide = f.atWalls, laid = S.rul > 0.95, xm = x0(f.d) + p.mark / 100; if (!inside(S)) {
      if (Math.round(p.drops) < 8 && !S.drop.on) G.handle(g, S, [TX, 0, zw + 0.07 + 0.098], 'drop');
      if (laid) { G.handle(g, S, [xm, -0.050, 0.024], 'read'); if (S.known) G.handle(g, S, [x0(f.d) + (f.d > 0.39 ? 0.45 : 0.4) - 0.02, -0.014, 0.026], 'ruler', { r: 9 }); } else if (S.still > 0 && !wide && p.oil !== 'paraffin' && S.rul < 0.02) G.handle(g, S, [TX + 0.12, -0.262, 0.004], 'ruler'); }
    const cm = f.d * 100, known = S.known, tn = known ? thickRead(S) : 0, par = p.oil === 'paraffin';
    G.labels(g, S, [{ at: [TX + (n ? 0.1 : 0.19), 0.12, zw], text: S.fell < 1 && !inside(S) ? 'chalk dust on still water' : null, side: 't' }, { at: [TX - R * 0.6, R * 0.5, zw], text: inside(S) || !S.fell ? null : par && S.still > 0 ? 'a speck of oil' : S.patch > 0.05 ? 'clear patch' : null, sub: par ? 'half a millimetre wide, or so' : null, side: 't' }, { at: [xm, -0.02, 0.028], text: laid && p.mark > 0 && !inside(S) ? 'you read ' + p.mark.toFixed(p.mark % 1 ? 1 : 0) + ' cm' : null, side: 't', colour: '#FF9E92' },
      { at: [FKX + 0.076, -0.110, 0.016 + 0.033], text: hideCube(S, g) || !(known || par && S.still > 0) ? null : par ? 'many layers deep' : 'about ' + tn.toFixed(tn < 1.5 ? 0 : 1) + ' nanometre' + (tn < 1.5 ? '' : 's'), sub: par ? null : 'one layer of molecules', side: 'b', colour: '#FFD27A' }]);
    const oil = par ? 'paraffin oil' : p.oil === 'olive' ? 'olive oil' : 'oil';
    K0.header(g, !S.fell ? 'Still water, dusted with chalk. Squeeze the dropper: one tiny drop' : S.still <= 0 ? 'The dust rushes back, and the clear patch is still growing' : par ? 'This oil hardly spreads. It sits in a small lens, many molecules deep' : wide ? (f.full ? 'Oil enough for the whole tray: it has pushed the chalk against the walls' : 'The film has reached the walls in front and behind: more oil, so it is wider, not thinner') : known ? 'You read ' + p.mark.toFixed(p.mark % 1 ? 1 : 0) + ' cm. Oil ÷ area: the film is about ' + tn.toFixed(1) + ' nanometres deep' : laid ? (p.mark > 0 ? 'The red marker is not at the edge of the chalk yet' : 'Zero is at the left edge. Slide the red marker to the right edge of the patch') : S.rul > 0 ? 'The ruler goes across the clear patch' : 'It has stopped growing. Lay the ruler across the clear patch',
      S.fell ? S.fell + (S.fell === 1 ? ' drop' : ' drops') + ', each 1 part ' + oil + ' in ' + p.dil + ' parts alcohol' + (known ? ' · 1 nanometre is a millionth of a millimetre' : ' · the alcohol goes into the water and the air') : 'the oil is thinned with ' + p.dil.toLocaleString('en-US') + ' parts of alcohol, so a drop holds hardly any oil');
  }
  function drawPond(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A7(), n = nar(g), U = 1 / 40;          // 1 unit = 40 m
    const sc = G.scene(S, 'pond', K => {
      const sky = K.sky({ elevation: 38, azimuth: 235, clouds: 0.45, r: 60 }); const ell = (u, v) => Math.hypot((u - 0.5) * 10 / 1.75, (v - 0.5) * 10 / 1.25), no = (u, v) => Math.sin(u * 23 + 1) * Math.cos(v * 19) + 0.5 * Math.sin(u * 51 + v * 37); K.terrain(10, 10, 150, 150, (u, v) => { const e = ell(u, v) + 0.05 * no(u, v), b = clamp((e - 1) * 1.2, 0, 1); return e < 1 ? -0.05 * Math.min(1, (1 - e) * 12) : 0.03 * ease(b * 4) + 0.05 * b * (1 + 0.4 * no(u * 1.7, v * 1.3)) + 0.35 * ease((v - 0.72) / 0.25) * (0.7 + 0.2 * no(u * 0.6, v)); }, (u, v, z) => { const e = ell(u, v) + 0.05 * no(u, v), k = hsh(Math.round(u * 150), Math.round(v * 150)); return e < 1.03 ? '#6B5D40' : k < 0.33 ? '#5E8A3E' : k < 0.66 ? '#6A9646' : '#557F39'; });
      const T = K.T, w = A.ripples(K, 3.9, 2.9, { at: [0, 0, 0.004] });
      const ge = new T.RingGeometry(0.0001, 1, 120, 26), P = ge.attributes.position, C = new Float32Array(P.count * 4); for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), r = Math.hypot(x, y), a = Math.atan2(y, x), q = 1 + 0.05 * Math.sin(3 * a + 1) + 0.03 * Math.sin(7 * a) + 0.015 * Math.sin(17 * a); P.setXY(i, x * q, y * q); C[i * 4] = C[i * 4 + 1] = C[i * 4 + 2] = 1; C[i * 4 + 3] = 1 - ease((r - 0.80) / 0.20); } ge.setAttribute('color', new T.BufferAttribute(C, 4));
      const pa = K.mesh(ge, new T.MeshPhysicalMaterial({ color: '#2C6480', roughness: 0.03, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.94, vertexColors: true, depthWrite: false }), { at: [0, 0, 0.012], cast: false, order: 4 }), boat = A.boat(K, 4.5 * U * 1.6, { at: [0.03, -0.02, 0.006] });
      const ic = new T.IcosahedronGeometry(1, 3), Q = ic.attributes.position; for (let i = 0; i < Q.count; i++) { const x = Q.getX(i), y = Q.getY(i), z = Q.getZ(i), k = 0.78 + 0.26 * Math.sin(9 * x + 4 * z) * Math.cos(8 * y) + 0.24 * Math.sin(17 * z + 13 * x) * Math.sin(15 * y + 2); Q.setXYZ(i, x * k, y * k, z * k * 0.85); } ic.computeVertexNormals();
      const NT = 84, PER = 24, tr = K.swarm(NT * PER, ic, 'leaf', { m: { color: '#FFFFFF', roughness: 1, envMapIntensity: 0.35 } }), tk = K.swarm(NT, new T.CylinderGeometry(0.4, 0.6, 1, 7).rotateX(Math.PI / 2).translate(0, 0, 0.5), 'matt', { m: { color: '#4A3A2A' } }), qq = i => new T.Quaternion(...A.quat(hsh(i, 21), hsh(i, 22), hsh(i, 23))); let k = 0; for (let i = 0; i < NT; i++) { const a = -0.15 + 3.45 * hsh(i, 1), r = 1.36 + 1.3 * hsh(i, 2), x = Math.cos(a) * r * 1.55, y = Math.sin(a) * r * 1.25 + 0.05, h = 0.15 + 0.16 * hsh(i, 3), wd = 0.75 + 0.6 * hsh(i, 9); tk.at(i, x, y, 0.02, [0.012, 0.012, h * 0.6]); for (let j = 0; j < PER; j++) { const u = (j + 0.5) / PER, wr = h * 0.34 * wd * Math.pow(Math.sin(0.35 + 2.5 * u), 0.8) * Math.sqrt(hsh(k, 12)), b = j * 2.4 + i; tr.at(k, x + Math.cos(b) * wr, y + Math.sin(b) * wr, 0.02 + h * (0.36 + 0.66 * u), h * (0.085 + 0.075 * hsh(k, 6)), qq(k)); tr.tint(k++, ['#35592A', '#42702F', '#4F7E36', '#3B6330', '#587F3A'][(i + (j % 3)) % 5]); } } tr.done(k); tk.done();
      return s => { w.step(s.ta * 1.6); const R = Math.max(1e-4, s.patch / 2 * U); pa.visible = R > 0.004; pa.scale.set(R, R * 0.97, 1); boat.rotation.x = 0.03 * Math.sin(s.ta * 1.2) * (R > 0.05 ? 0.3 : 1); boat.rotation.z = 0.5; };
    }, { focus: [0, 0, 0], radius: 2.6, frame: [[-1.25, -0.80, 0], [1.25, 1.0, 0.30]], frameN: n ? [[-0.80, -0.8, 0], [0.80, 1.0, 0.3]] : null, view: { theta: -1.45, phi: 0.34 } });
    G.draw(g, S, sc, { bg: '#9CC3DA' });
    if (!S.fell) G.handle(g, S, [0.07, -0.03, 0.09], 'drop');
    const d = S.patch, done = S.still > 0, f = S.film, spn = p.spoon === 5 ? 'one teaspoon' : p.spoon === 10 ? 'two teaspoons' : p.spoon + ' mL', acre = f.area / 4046.9, acreSay = Math.abs(acre - 0.5) < 0.03 ? 'half an acre' : Math.abs(acre - 1) < 0.05 ? 'a whole acre' : acre.toFixed(1) + ' acres';
    G.labels(g, S, [{ at: [-d / 2 * U * 0.72, 0.1, 0.028], text: S.fell && d > 8 ? 'here the oil has stopped the ripples' : null, sub: d.toFixed(0) + ' m across', side: 't' }, { at: [0.05, 0, 0.06], text: S.fell ? null : (p.spoon === 5 ? 'a teaspoon' : p.spoon + ' mL') + ' of olive oil', side: 'r' }, { at: [n ? 0.62 : 1.05, -0.45, 0.02], text: S.fell ? 'ripples' : null, side: 'b' }]);
    K0.header(g, !S.fell ? 'A windy pond near London, 1774. Benjamin Franklin has a little oil' : !done ? 'The oil is racing over the water: ' + d.toFixed(0) + ' metres across already' : cap(spn) + (p.spoon === 10 ? ' have' : ' has') + ' calmed ' + acreSay + ': ' + d.toFixed(0) + ' metres across', !S.fell ? 'tap the gold ring to pour it from the boat' : done ? 'the film is only about ' + (f.thick * 1e9).toFixed(1) + ' nanometres deep: about ' + Math.round(f.layers) + ' layers of molecules · worked out from Franklin’s own note' : 'film speeded up');
  }

  /* ---------- 6. cut it in half, and again ---------- */
  const LP = 0.24, CAP = 0.090, YS = -0.045, KREST = [0.212, 0.062, 0.012, -0.16], KRESTN = [0.014, -0.228, 0.012, -1.45];
  /* things to stand beside the strip: true size in metres, where they stand (in units of their own size) */
  const THINGS = [
    { k: 'earth', s: 1.2742e7, t: 'the Earth', d: '12,742 km across' }, { k: 'pencil', s: 0.175, t: 'a pencil', d: '17.5 cm' }, { k: 'rice', s: 0.007, t: 'a grain of rice', d: '7 mm' }, { k: 'sand', s: 0.0005, t: 'a grain of sand', d: 'half a millimetre' }, { k: 'hair', s: 7e-5, t: 'a hair', d: '0.07 mm wide' }, { k: 'redcell', s: 7.5e-6, t: 'a red blood cell', d: '0.0075 mm across' }, { k: 'bacterium', s: 2e-6, t: 'a bacterium', d: '0.002 mm long' }, { k: 'flu', s: 1e-7, t: 'a flu virus', d: '100 nanometres' }, { k: 'virus', s: 3e-8, t: 'a polio virus', d: '30 nanometres' }, { k: 'dna', s: 2e-9, t: 'DNA, the thread of genes', d: '2 nanometres wide' }, { k: 'h2o', s: 2.9e-10, t: 'a water molecule', d: '0.3 nanometres' }];
  /* a thing of drawn size w comes in small at the right, grows to stand behind the strip, then passes out to the left */
  const standAt = (q, w) => { if (w < 0.006 || w > (q.k === 'dna' ? 0.30 : 0.62)) return null; if (q.k === 'h2o') return [0.128, 0.085 + 0.4 * w, 0]; const k = clamp((w - 0.03) / 0.12, 0, 1), x = 0.17 * (1 - k * k * (3 - 2 * k)) - Math.max(0, w - (q.k === 'earth' ? 0.33 : 0.262)) * 7; return [x + (q.k === 'bacterium' ? w * 0.12 : 0), 0.090 + (q.k === 'hair' ? 1.75 : q.k === 'dna' || q.k === 'pencil' ? 0.45 : 0.52) * w, 0]; };
  /* near the end the strip is a whole number of atoms long, and that is the length every label gives */
  const lenNow = S => { const c = S.cut; return c.nA < 64 ? Math.max(1, Math.round(c.nA)) * M.METALS[S.p.metal] : c.L; };
  /* the strip keeps its shape, about 4.6 times as long as wide, so its last rows are counted out */
  const rowsOf = n => Math.max(1, Math.round(n / 4.6));
  /* the wall scale behind the bench: every mark ten, a hundred or a thousand times shorter than the last; .x(length) is a place on it */
  const MARKS = [[1.27e7, 'Earth'], [1e5, '100 km'], [1e3, '1 km'], [10, '10 m'], [1, '1 m'], [0.1, '10 cm'], [0.01, '1 cm'], [0.001, '1 mm'], [7e-5, 'hair'], [7.5e-6, 'blood cell'], [1e-6, 'bacterium'], [1e-7, 'flu virus'], [1e-8, 'protein'], [2e-9, 'DNA'], [2.9e-10, 'atom']];
  function sizeScale(K, w, h, L0, n, o) { const a = Math.log10(L0) + 0.35, b = -9.95, g = K.group(o), u = L => (a - Math.log10(L)) / (a - b); K.box([w + 0.012, 0.006, h + 0.010], 'wood', { in: g, at: [0, 0.004, 0], bevel: 0.001, m: { color: '#5B3A24' } }); const s = K.screen(w, h, { in: g, at: [0, 0, 0], rot: [Math.PI / 2, 0, 0], px: 2048, lit: false }); s.paint('w' + L0 + n, (x, W, H) => { x.fillStyle = '#F6F0DF'; x.fillRect(0, 0, W, H); x.fillStyle = x.strokeStyle = '#16212E'; x.textAlign = 'center'; const Y0 = H * 0.36, fs = H * (n ? 0.40 : 0.27), row = n ? [0.86] : [0.66, 0.95], end = [-99, -99]; x.font = '700 ' + fs + 'px "IBM Plex Sans",sans-serif'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, Y0); x.lineTo(W, Y0); x.stroke(); for (let d = Math.ceil(b); d <= a; d++) { const X = u(Math.pow(10, d)) * W; x.lineWidth = 3; x.beginPath(); x.moveTo(X, Y0); x.lineTo(X, Y0 - H * 0.12); x.stroke(); } (n ? MARKS.filter(q => /1 km|1 m$|1 cm|hair|virus|atom|Earth/.test(q[1])) : MARKS).forEach(q => { const X = u(q[0]) * W; if (X < 10 || X > W - 6) return; const t = x.measureText(q[1]).width, xx = Math.max(t / 2 + 8, Math.min(W - t / 2 - 8, X)), r = end.findIndex((e, i) => i < row.length && xx - t / 2 > e + 16); if (r < 0) return; end[r] = xx + t / 2; x.lineWidth = 6; x.beginPath(); x.moveTo(X, Y0); x.lineTo(X, r ? Y0 + H * 0.07 : H * row[r] - fs * 0.80); x.stroke(); x.fillText(q[1], xx, H * row[r]); }); }); g.x = L => (u(L) - 0.5) * w; return g; }
  function drawCut(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A7(), n = nar(g), Q = S.cut;
    const L00 = STRIP[p.strip].L, ER = !!(window.EARTH && window.EARTH.ready()), sc = G.scene(S, 'cut' + p.metal + ER + n + p.strip, K => {
      K.lab({ w: 1.2, d: 0.7, top: 'slate', room: 0.7 }); K.box([n ? 0.29 : 0.33, 0.165, 0.010], 'rubber', { at: [0, YS + 0.006, 0.005], bevel: 0.002, m: { color: '#24463C', roughness: 0.85 } }); const z = 0.0104, mt = p.metal;
      const st = [0, 1].map(() => K.group()), sl = st.map((q, j) => { const ge = new K.T.PlaneGeometry(1, 0.052, 90, 14), P = ge.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getX(i) * 9 + j * 4.7, v = P.getY(i) * 60; P.setZ(i, 0.0009 + 0.00028 * Math.sin(u * 1.1 + v * 0.7 + 1.3 * Math.sin(u * 0.7)) + 0.00016 * Math.sin(u * 2.9 - v * 1.4 + 2 * Math.sin(v)) + 0.0001 * Math.sin(u * 7.1 + v * 3.3)); } ge.computeVertexNormals(); const N = ge.attributes.normal; for (let i = 0; i < N.count; i++) N.setX(i, N.getX(i) * 0.06); return K.mesh(ge, mt, { in: q, m: { roughness: 0.26, side: K.T.DoubleSide } }); });
      const CX2 = 2600, at = K.swarm(CX2, 1, p.metal, { seg: 30, m: { roughness: 0.22 } }), board = sizeScale(K, n ? 0.29 : 0.46, n ? 0.046 : 0.052, L00, n, { at: [0, n ? -0.160 : -0.168, 0.024], rot: [-0.95, 0, 0] }), mk = K.lathe([[0, 0], [0.0062, 0.0115], [0.0030, 0.0150], [0, 0.0150]], 'gloss', { in: board, at: [0, -0.007, 0.0078], m: { color: '#E8412E' } }), halo = K.glow('#FFD98A', 0.12, { at: [0, YS, z + 0.025], alpha: 0.40 }), kn = A.knife(K, {}); kn.rotation.order = 'ZYX'; const hd = (halo.material.depthTest = false), co = A.counter(K, { at: n ? [0.128, -0.270, 0] : [-0.208, 0.050, 0], rot: [0, 0, n ? -0.1 : 0.22] });
      const wo = K.group(), th = THINGS.map(q => { const h = K.group({ in: wo }); if (q.k === 'earth') { const e = K.planet(0.5, 'g7a-earth' + ER, paintEarth, { in: h, at: [0, 0, 0.5], atmosphere: '#7FB4FF' }); e.rotation.x = 0.41; } else if (q.k === 'h2o') { const q3 = A.atoms(K, { O: 1, H: 2 }, { in: h, s: 1 / 290, seg: 32 }); q3.begin(); q3.put('h2o', 0, 0, 0.40, [0, 0, 0, 1]); q3.done(); } else A.things[q.k](K, h); return h; }), bar = K.box([1, 0.0014, 0.0010], 'glow', { at: [0, YS - 0.038, z + 0.001], bevel: 0, m: { color: '#FFFFFF' } }), tk = [0, 1].map(() => K.box([0.0014, 0.010, 0.0012], 'glow', { at: [0, YS - 0.038, z + 0.001], bevel: 0, m: { color: '#FFFFFF' } }));
      return s => {
        const c = s.cut, f = c.f, fr = 1 / s.p.keep, len0 = LP, zoom = c.zoom;            // f: how far this cut has gone; zoom: how far the view has moved in
        const shown = len0 * (f > 0.35 ? fr + (1 - fr) * zoom : 1), away = f > 0.35 ? clamp((f - 0.35) / 0.35, 0, 1) : 0, nA = M.atomsLong(c.busy && !c.stuck ? c.L0 : c.L, s.p.metal), atom = nA < 64, X0 = -len0 / 2;
        // the piece that is kept, and the piece that slides away
        const kw = f > 0.35 ? shown : len0, span = atom ? Math.min(len0, Math.max(1, Math.round(nA)) * CAP) : len0; sl.forEach(q => { q.visible = !atom; }); st.forEach(q => q.position.set(0, YS, z)); sl[0].scale.x = Math.max(1e-6, f > 0.35 ? kw : len0 * fr); sl[0].position.x = f > 0.35 ? X0 + kw / 2 : X0 + len0 * fr / 2; sl[1].scale.x = len0 * (1 - fr); sl[1].position.x = X0 + len0 * fr + len0 * (1 - fr) / 2 + away * away * 0.30; sl[1].position.y = -away * away * 0.03; sl[1].rotation.z = -0.25 * away; sl[1].visible = !atom && away < 0.98;
        if (atom) { // the strip atom by atom: columns along its length, rows across its width; the zoom widens the rows as it would
          const nx = Math.max(1, Math.round(nA)), d = Math.min(len0 / nx, CAP), keep = c.stuck ? nx : Math.max(1, Math.round(nx * fr)), z1 = f > 0.35 && !c.stuck ? zoom : 0, d2 = Math.min(len0 / keep, CAP), D = d + (d2 - d) * z1, cutting = c.busy && !c.stuck, ny = rowsOf(nx), ny1 = cutting ? rowsOf(keep) : ny, j0 = Math.floor((ny - ny1) / 2), xc = z1 ? -(nx * d) / 2 + keep * d / 2 : 0, xm = xc * (1 - z1); let k = 0;
          for (let i = 0; i < nx && k < CX2; i++) { const go = i >= keep && f > 0.35 && !c.stuck; if (go && away > 0.98) continue; for (let j = 0; j < ny; j++) { const stay = !cutting || f <= 0.35 || (j >= j0 && j < j0 + ny1); if (!stay && away > 0.97) continue; const jA = j - (ny - 1) / 2, jB = j - j0 - (ny1 - 1) / 2, jc = jA + (jB - jA) * z1, o1 = (q, m) => m < 2 ? 0 : (q & 1 ? 0.25 : -0.25), o = (o1(j, ny) + (o1(j - j0, ny1) - o1(j, ny)) * z1) * D, x = f > 0.35 && !c.stuck ? (go ? -(nx * d) / 2 + (i + 0.5) * d + away * away * 0.34 : xm + (i - (keep - 1) / 2) * D) : (i - (nx - 1) / 2) * D; at.at(k++, x + o, YS + jc * D * 0.87 + (stay ? 0 : Math.sign(jA || 1) * away * away * 0.20), z + D / 2 + (stay ? 0 : 0.02 * away), D / 2); } } s.half = Math.max(1, ny + (ny1 - ny) * z1) * D * 0.435;
          at.done(k); at.visible = true; } else { at.visible = false; s.half = 0.026; } halo.visible = atom && nA < 1.5 && !c.busy; halo.scale.setScalar(0.21); halo.position.z = z + 0.045; mk.position.x = board.x(c.L * (c.busy && !c.stuck ? Math.pow(s.p.keep, 1 - zoom) : 1));
        // the knife: down through the strip and up again
        const R0 = s.nar ? KRESTN : KREST, inn = c.busy ? (f < 0.16 ? ease(f / 0.16) : f < 0.62 ? 1 : 1 - ease((f - 0.62) / 0.34)) : 0, dn = f < 0.16 ? 0 : f < 0.35 ? ease((f - 0.16) / 0.19) : f < 0.48 ? 1 : 1 - ease((f - 0.48) / 0.14), at0 = c.busy && atom ? Math.min(len0, Math.max(1, Math.round(M.atomsLong(c.L0, s.p.metal))) * CAP) : len0;
        const work = [c.stuck ? 0 : (fr - 0.5) * at0, YS - 0.02, z + (atom ? Math.max(0.070, CAP + 0.03) : 0.070) * (1 - dn) + (c.stuck ? CAP + 0.001 : 0.0015) * dn]; kn.position.set(R0[0] + (work[0] - R0[0]) * inn, R0[1] + (work[1] - R0[1]) * inn, R0[2] + (work[2] - R0[2]) * inn + 0.04 * Math.sin(Math.PI * inn) * (inn < 1 ? 1 : 0)); kn.rotation.set(0.16 * (1 - dn) * inn, (1 - inn) * 1.45, (R0[3]) * (1 - inn));
        co.show(c.n - (f > 0 && f < 1 ? 1 - ease(f) : 0) + 0); const mag = len0 / c.L * (f > 0.35 ? fr + (1 - fr) * zoom : 1) * (f > 0.35 ? 1 : 1);
        THINGS.forEach((q, i) => { const w = q.s * s.mag, h = th[i]; const P3 = standAt(q, w); h.visible = P3 !== null && !(s.nar && q.k === 'pencil' && w > 0.26); if (!h.visible) return; h.scale.setScalar(w); h.position.set(P3[0], P3[1], 0); });
        const nb = Math.max(1, Math.round(nA)), bw = atom ? (f > 0.35 && !c.stuck ? Math.min(len0, Math.max(1, Math.round(nb * fr)) * (Math.min(len0 / nb, CAP) * (1 - zoom) + Math.min(len0 / Math.max(1, Math.round(nb * fr)), CAP) * zoom)) : span) : shown; bar.scale.x = bw; bar.position.x = atom ? (f > 0.35 && !c.stuck ? (-span / 2 + bw / 2) * (1 - zoom) : 0) : X0 + bw / 2; bar.position.y = YS - s.half - 0.011; tk.forEach((q, i) => { q.position.x = bar.position.x + (i ? 1 : -1) * bw / 2; q.position.y = bar.position.y; }); s.barX = bar.position.x; s.barW = bw;
      };
    }, { refit: true, focus: [0, 0.02, 0.03], radius: 0.55, bloom: 0, frame: n ? [[-0.155, -0.240, 0], [0.155, +(0.03 + 0.55 * S.top).toFixed(3), +(S.top + 0.012).toFixed(3)]] : [[-0.245, -0.190, 0], [0.245, +(0.03 + 0.55 * S.top).toFixed(3), +(S.top + 0.012).toFixed(3)]], view: { theta: -1.55, phi: n ? 0.46 : 0.54 } });
    { const yb = +(0.03 + 0.55 * S.top).toFixed(3), zt = +(S.top + 0.012).toFixed(3); sc.o.frame = [[-0.245, -0.222, 0], [0.245, yb, zt]]; const xn = +Math.max(0.162, S.wide).toFixed(3); sc.o.frameN = n ? [[-xn, -0.285, 0], [xn, yb, +(zt + 0.05).toFixed(3)]] : null; if (n) sc.o.frame = sc.o.frameN; }
    S.nar = n; G.draw(g, S, sc, { bg: BG });
    const c = S.cut, one = c.nA < 1.6; if (!c.busy && !c.done31) G.handle(g, S, n ? [KRESTN[0] - 0.127, KRESTN[1] - 0.016, 0.022] : [KREST[0] - 0.021, KREST[1] - 0.128, 0.022], 'knife');
    const seen = THINGS.map(q => ({ q, w: q.s * S.mag, P: standAt(q, q.s * S.mag) })).filter(o => o.P && o.w > 0.012 && o.w < 0.32 && Math.abs(o.P[0]) < 0.25).sort((a, b) => b.w - a.w).slice(0, n ? 1 : 2);
    /* the whole outline: the bacterium with its tail, the hair with its length */
    const boxOf = o => { const k = o.q.k, l = o.w * (k === 'dna' ? 1.18 : k === 'bacterium' ? 1.05 : 0.5), t = o.w * (k === 'dna' ? 1.18 : k === 'bacterium' ? 0.55 : 0.5), e = k === 'hair' ? 1.75 * o.w : 0; return [[o.P[0] - l, o.P[1] - e, 0], [o.P[0] + t, o.P[1] + e, o.w * TALL[k]]]; };
    names(g, S, seen.map((o, i) => { const k = o.q.k, big = o.w > 0.10; return { box: boxOf(o), to: k === 'hair' ? [o.P[0], o.P[1] - 1.75 * o.w, o.w * 0.98] : k === 'bacterium' ? [o.P[0] - 0.36 * o.w, o.P[1], o.w * 0.36] : null, text: k === 'bacterium' && o.w < 0.030 ? null : o.q.t, sub: o.q.d, side: big ? 'tlr' : 'trl', drop: i > 0, at: [o.P[0], o.P[1], o.w * TALL[k]] }; }).concat([{ at: [(S.barX || 0) - (S.barW || LP) * 0.5, YS - (S.half || 0.026) - 0.011, 0.012], text: n ? null : one ? 'one ' + p.metal + ' atom: ' + sizeSay(lenNow(S)) : 'the strip is ' + sizeSay(lenNow(S)) + ' long', side: 'l', colour: '#FFFFFF' }]), [[[-LP / 2, YS - 0.030, 0], [LP / 2, YS + 0.030, 0.012]], n ? [[-0.15, -0.19, 0], [0.15, -0.14, 0.05]] : [[-0.24, -0.20, 0], [0.24, -0.14, 0.05]], n ? [[0.09, -0.29, 0], [0.155, -0.25, 0.05]] : [[-0.24, 0.03, 0], [-0.18, 0.07, 0.06]]].concat(n ? [] : [[[0.19, -0.09, 0], [0.235, 0.125, 0.02]]], seen.map(boxOf)));
    const past = c.L < 4e-7, sci = c.L < 3e-4;
    K0.header(g, c.done31 ? 'The knife stops. Split this atom and it is no longer ' + p.metal : one && !c.busy ? c.n + ' cuts, and one ' + p.metal + ' atom is left' + (n ? ', ' + sizeSay(lenNow(S)) : '') + '. Can you cut it again?' : c.n === 0 ? 'A strip of ' + p.metal + ' leaf, ' + STRIP[p.strip].say + '. Bring down the knife and keep ' + (p.keep === 2 ? 'a half' : 'a tenth') : 'Cut ' + c.n + (n ? ': ' + sizeSay(lenNow(S)) + ', ' : '. The strip is ') + (nearSay(c.L, c.nA)),
      (c.nA < 1.5 ? 'one atom, drawn as a ball: it has no colour of its own' : c.nA < 64 ? 'a cut has to pass between two atoms · atoms have no colour of their own' : past ? 'too small for any light microscope: drawn from here on · ' : sci ? 'no real knife cuts this fine: imagine a perfect one · ' : 'after each cut the view moves in, so the strip looks as long as before · ') + (c.nA < 64 ? '' : 'each piece is trimmed too, so its shape stays the same'));
  }
  /* the real map of the Earth, once it has loaded; plain blue until then */
  const paintEarth = (x, w, h) => { const E = window.EARTH; x.fillStyle = '#1D4F86'; x.fillRect(0, 0, w, h); if (!E || !E.ready()) return; const im = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = E.colourAt(90 - (j + 0.5) / h * 180, (i + 0.5) / w * 360 - 180), k = (j * w + i) * 4; im.data[k] = 14 + c[0] * 1.55; im.data[k + 1] = 16 + c[1] * 1.55; im.data[k + 2] = 20 + c[2] * 1.5; im.data[k + 3] = 255; } x.putImageData(im, 0, 0); };
  /* a length in words a twelve-year-old uses */
  function sizeSay(L) { const f = (v, u) => (v >= 100 ? Math.round(v).toLocaleString('en-US') : v >= 10 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : v.toFixed(2)) + ' ' + u; return L >= 1000 ? f(L / 1000, 'km') : L >= 1 ? f(L, 'm') : L >= 0.01 ? f(L * 100, 'cm') : L >= 1e-4 ? f(L * 1000, 'mm') : L >= 1e-7 ? f(L * 1e6, 'µm') : f(L * 1e9, 'nm'); }
  const NEAR = [[4e7, 'as long as the Earth is round'], [1.27e7, 'as long as the Earth is wide'], [4e6, 'as long as a continent is wide'], [1e6, 'as long as California'], [2.5e5, 'as long as a three-hour drive'], [6e4, 'as long as a wide city'], [1.5e4, 'as long as a long bridge'], [4e3, 'as long as an airport runway'], [1e3, 'as long as ten soccer fields'], [250, 'as long as a big ship'], [70, 'as long as a jumbo jet'], [25, 'as long as a blue whale'], [10, 'as long as a bus'], [4, 'as long as a car'], [1.6, 'as long as you are tall'], [0.7, 'as long as your arm'], [0.28, 'as long as a sheet of paper'], [0.14, 'as long as a pencil stub'], [0.07, 'as long as your finger'], [0.035, 'as long as a paper clip'], [0.017, 'as long as a small coin is wide'], [0.009, 'as long as your little fingernail is wide'], [0.0045, 'as short as a small ant'], [0.0022, 'as short as a pinhead is wide'], [0.0011, 'as short as a grain of coarse sand'], [5.5e-4, 'as short as a grain of sand'], [2.7e-4, 'as short as a grain of fine sand'], [1.4e-4, 'as short as two hairs side by side'], [6.8e-5, 'as short as a hair is wide'], [3.4e-5, 'half as long as a hair is wide'], [1.7e-5, 'as short as a white blood cell'], [8.5e-6, 'as short as a red blood cell is wide'], [4.3e-6, 'as short as a yeast cell'], [2.1e-6, 'as short as a bacterium'], [1.07e-6, 'half as long as a bacterium'], [5.3e-7, 'about as long as a wave of green light'], [2.7e-7, 'as short as the biggest viruses'], [1.3e-7, 'as short as a flu virus'], [6.7e-8, 'twice as long as a polio virus'], [3.3e-8, 'as short as a polio virus'], [1.7e-8, 'as short as a protein in your blood is long'], [8.3e-9, 'as short as the skin of a cell, its membrane, is thick']];
  function nearSay(L, nA) { if (nA < 24) { const k = Math.max(1, Math.round(nA)); return k === 1 ? 'one atom long' : k + ' atoms long'; } let best = NEAR[0], bd = 9; NEAR.forEach(q => { const d = Math.abs(Math.log(q[0] / L)); if (d < bd) { bd = d; best = q; } }); return best[1]; }
  const STRIP = { small: { L: 0.01, say: '1 cm long' }, page: { L: 0.28, say: '28 cm long' }, field: { L: 100, say: '100 m long' }, earth: { L: 4.0e7, say: '40,000 km long, right round the Earth' } };


  const hid = S => S.nar && S.p.near !== 'inside';
  function drawStage(S, g) { S.nar = nar(g); camFit(S); ({ review: drawReview, sharper: drawSharper, evidence: drawEvidence, atoms: drawAtoms, scale: drawScale, cut: drawCut })[S.p.setup](S, g); lookButton(g, S); }

  /* the gold rings */
  function onDrag(S, e) {
    const p = S.p, G = window.GL3, dn = e.phase === 'start', up = e.phase === 'end';
    if (dn) { S.dx = 0; S.dy = 0; } else { S.dx += e.dx || 0; S.dy += e.dy || 0; }
    const moved = Math.hypot(S.dx || 0, S.dy || 0);
    if (e.id === 'near' || e.id === 'near2') { if (up) p.near = p.near === 'inside' ? 'bench' : 'inside'; return; }
    if (e.id === 'plate') { if (p.plate !== 'in') return; if (up) { if (moved < 6 || S.plateU > 0.45) p.plate = 'out'; else S.plateU = 0; } else S.plateU = clamp(Math.hypot(S.dx, S.dy) / 70, 0, 0.98); }
    if (e.id === 'turn' && up && p.turns < 12) p.turns = Math.min(12, Math.round(p.turns) + 1);
    if (e.id === 'mark' && up && S.bell) markNow(S);
    if (e.id === 'tube') { if (up && (moved < 6 || (p.tube === 'hot' ? S.dx > 25 : S.dx < -25))) { p.tube = p.tube === 'hot' ? 'cold' : 'hot'; } }
    if (e.id === 'read') { const o = S.film.d / 2, a = G.at(S, [TX - o, -0.05, 0.024]), b = G.at(S, [TX - o + 0.3, -0.05, 0.024]); if (dn) S.mk0 = p.mark; else p.mark = clamp(Math.round((S.mk0 + S.dx / Math.max(1, b.x - a.x) * 30) * 2) / 2, 0, S.film.d > 0.39 ? 45 : 40); S.known = false; if (!up) S.still = Math.min(S.still, 1.3); }
    if (e.id === 'tug') { const fl = p.machine === 'flame'; if (dn) { S.tug = 0; S.tugFree = false; S.tugT = 0; } const d = Math.hypot(S.dx, S.dy); if (d > 3) { S.tugD = [S.dx / d, -S.dy / d]; if (!S.tugFree && S.tug < 0.2) S.tugS = S.dx < 0 ? -1 : 1; } S.tug = clamp(d / ((fl ? 45 : 110) * (S.nar ? 0.68 : 1)), 0, S.tugFree ? 1.4 : 1); S.tugHeld = !up; if (S.tug >= 1 && !S.tugFree) { S.tugFree = true; S.snap = 1; S.tugMax = 1; S.log.pull[p.machine] = 1; } }
    if (e.id === 'knob') { const c = G.at(S, [0.239, -0.080, 0.050]), a = Math.atan2(c.y - e.y, e.x - c.x) * 180 / Math.PI; let v = (225 - (a < -90 ? a + 360 : a)) / 270 * 12; if (!dn) p.volts = clamp(Math.round(clamp(v, 0, 12) * 2) / 2, 0, 12); }
    if (e.id === 'splint') { if (dn) { S.held = true; S.testing = 0; } const o = G.at(S, [0, -0.06, 0.2]), kx = o.s || 1000; if (!dn && !up) { S.spl[0] += e.dx / kx; S.spl[2] = Math.max(0.012, S.spl[2] - e.dy / kx); S.spl[1] += (-0.03 - S.spl[1]) * 0.2; } if (up) { S.held = false; S.testing = 0; p.test = S.spl[2] > 0.30 || moved < 6 ? (moved < 6 ? (S.tests.H ? 'right' : 'left') : S.spl[0] < 0 ? 'left' : 'right') : 'none'; } }
    if (e.id === 'drop' && up) { p.drops = Math.min(8, Math.round(p.drops) + 1); if (S.p.ruler === 'across') p.ruler = 'aside'; }
    if (e.id === 'ruler' && up) p.ruler = p.ruler === 'across' ? 'aside' : 'across';
    if (e.id === 'knife' && up && !S.cut.busy) p.cuts = S.cut.n + 1;
  }

  /* ============================================================
     GRAPHS — what has been measured, never what will be
     ============================================================ */
  const CA = '#FFB27A', CB = '#7CC8FF';
  function plot1(S, g) {
    const p = S.p, K = kit(), T = g.theme;
    if (p.setup === 'review') {
      const slow = p.film === 'slow', u = slow ? 1000 : 1 / 60, Kk = K.plotKey(g, [{ c: CA, label: 'pair A' }, { c: CB, label: 'pair B' }]), P = g.Plot({ xmin: 0, xmax: slow ? 30 : Math.max(25, S.ts / 60), ymin: 0, ymax: slow ? 160 : 105, pad: { t: Kk.t }, xlabel: slow ? 'thousandths of a second' : 'minutes', ylabel: 'brown at the top (%)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(S.hist.map(h => [h[0] * u, h[1] * 100]), CA, 2.4); P.line(S.hist.map(h => [h[0] * u, h[2] * 100]), CB, 2.4); }); Kk.draw(P); return;
    }
    if (p.setup === 'sharper') { const lo = Math.min(94, Math.floor(sharpNow(S).V / 5) * 5 - 1), P = g.Plot({ xmin: 0, xmax: 12, ymin: lo, ymax: 101, pad: { t: 14 }, xlabel: 'turns', ylabel: 'in the flask (mL)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { P.line(S.hist, CB, 2); S.hist.forEach(h => P.dot(h[0], h[1], 4, CB, '#05080F')); }); return; }
    if (p.setup === 'evidence') { const h = S.hops, ym = Math.max(12, ...h.map(q => q.d * 1.15)), P = g.Plot({ xmin: 0.4, xmax: 10.6, ymin: 0, ymax: ym, pad: { t: 14 }, xlabel: 'mark', ylabel: 'hop (µm)', xticks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], xfmt: v => String(Math.round(v)), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => h.forEach((q, i) => P.area([[i + 0.7, q.d], [i + 1.3, q.d]], 0, g.alpha(CA, 0.8)))); if (!h.length) P.tag(5.5, ym / 2, 'a bar for every hop you mark', T['text-3'], 'center'); return; }
    if (p.setup === 'atoms' && p.machine === 'flame') { const P = g.Plot({ xmin: 0, xmax: Math.max(20, S.ts), ymin: 0, ymax: 17, pad: { t: 14 }, xlabel: 'seconds', ylabel: 'gas in the tube (mL)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => P.line(S.hist, CB, 2.4)); return; }
    if (p.setup === 'atoms') { const Kk = K.plotKey(g, [{ c: CB, label: 'left tube' }, { c: CA, label: 'right tube' }]), P = g.Plot({ xmin: 0, xmax: Math.max(20, S.ts / 60), ymin: 0, ymax: Math.max(12, S.Hv * 1.1), pad: { t: Kk.t }, xlabel: 'minutes', ylabel: 'gas (mL)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { P.line(S.hist.map(h => [h[0] / 60, h[1]]), CB, 2.4); P.line(S.hist.map(h => [h[0] / 60, h[2]]), CA, 2.4); }); Kk.draw(P); return; }
    if (p.setup === 'scale') { const pts = Object.values(S.log.scale), P = g.Plot({ xmin: 0, xmax: 8.5, ymin: 0, ymax: 50, pad: { t: 14 }, xlabel: 'drops', ylabel: 'clear patch (cm wide)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => pts.forEach(q => P.dot(q[0], q[1], 5, q[3] === p.oil && q[4] === p.dil ? CA : '#7E8AA3', '#05080F'))); if (!pts.length) P.tag(4.2, 25, 'a dot for every patch you measure', T['text-3'], 'center'); return; }
    const n = S.cut.n, L0 = STRIP[p.strip].L, pts = []; for (let i = 0; i <= n; i++) pts.push([i, L0 / Math.pow(p.keep, i) * 100]); const P = g.Plot({ xmin: 0, xmax: Math.max(10, n), ymin: 0, ymax: L0 * 105, pad: { t: 14 }, xlabel: 'cuts', ylabel: 'length (cm)', xfmt: v => v.toFixed(0), yfmt: v => v >= 1e5 ? (v / 1e8).toFixed(0) + ' ×10⁸' : v.toFixed(L0 < 0.1 ? 1 : 0) }).frame(); P.clip(() => { P.line(pts, '#FFD36B', 1.6); pts.forEach(q => P.dot(q[0], q[1], 4, '#FFD36B', '#05080F')); }); if (n > 6) P.tag(Math.max(10, n) * 0.55, L0 * 40, 'after a few cuts this graph shows nothing', T['text-3'], 'center');
  }
  function plot2(S, g) {
    const p = S.p, K = kit(), T = g.theme;
    if (p.setup === 'review') { const pts = Object.values(S.log.review), Kk = K.plotKey(g, [{ c: CB, label: 'pair B, each run', dot: true }]), P = g.Plot({ xmin: 0, xmax: 105, ymin: 0, ymax: 18, pad: { t: Kk.t }, xlabel: 'air left (% of normal)', ylabel: 'minutes until brown', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => pts.forEach(q => P.dot(q[0] * 100, q[1] / 60, 5, CB, '#05080F'))); if (!pts.length) P.tag(52, 9, 'one dot for every run you finish', T['text-3'], 'center'); Kk.draw(P); return; }
    if (p.setup === 'sharper') { const pts = Object.values(S.log.sharper).filter(q => q[0] === p.pair), lo = p.pair === 'beads' ? 70 : 94, P = g.Plot({ xmin: 0, xmax: 100, ymin: lo, ymax: 101, pad: { t: 14 }, xlabel: 'share of ' + PAIR[p.pair].a + ' (%)', ylabel: 'after 10 turns (mL)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => pts.forEach(q => P.dot(q[1], 100 - q[2], 5, CB, '#05080F'))); if (!pts.length) P.tag(50, (lo + 101) / 2, 'a dot for every flask you turn ten times', T['text-3'], 'center'); return; }
    if (p.setup === 'evidence') { const pts = Object.values(S.log.evidence), P = g.Plot({ xmin: 0, xmax: 5.3, ymin: 0, ymax: Math.max(12, ...pts.map(q => q[1] * 1.15)), pad: { t: 14 }, xlabel: 'width of the grain (µm)', ylabel: 'mean hop, 40 grains (µm)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => pts.forEach(q => P.dot(q[0], q[1], 5, q[2] === p.Tw && q[3] === p.gly ? CA : '#7E8AA3', '#05080F'))); if (!pts.length) P.tag(2.6, 6, 'a dot after three marks', T['text-3'], 'center'); return; }
    if (p.setup === 'atoms' && p.machine === 'flame') { const L1 = S.log.pull, P = g.Plot({ xmin: -0.5, xmax: 1.5, ymin: 0, ymax: 13, pad: { t: 14 }, xlabel: '', ylabel: 'energy', xticks: [0, 1], xfmt: q => ['one molecule out', 'one atom off'][Math.round(q)] || '', yfmt: q => q.toFixed(0) }).frame(); [[L1.flame, 0, M.pull.molecule, CB, 'pull a molecule in the block'], [L1.electric, 1, M.pull.bond, CA, 'pull with electricity on']].forEach(q => { if (q[0]) { P.clip(() => P.area([[q[1] - 0.3, q[2]], [q[1] + 0.3, q[2]]], 0, g.alpha(q[3], 0.85))); P.tag(q[1], q[2] + 0.7, q[2] < 2 ? '1' : 'about ' + q[2].toFixed(0), T['text-2'], 'center'); } else P.tag(q[1], 5, q[1] ? 'not pulled yet' : 'not pulled yet', T['text-3'], 'center'); }); return; }
    if (p.setup === 'atoms') { const Kk = K.plotKey(g, [{ c: '#FFD36B', label: 'measured' }].concat(seen(S) ? [{ c: '#8E9CC0', label: 'exactly 2 to 1', dash: [4, 3] }] : [])), m = Math.max(6, S.Ov * 1.2), P = g.Plot({ xmin: 0, xmax: m, ymin: 0, ymax: 2 * m, pad: { t: Kk.t }, xlabel: 'right tube (mL)', ylabel: 'left tube (mL)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { if (seen(S)) P.line([[0, 0], [m, 2 * m]], '#8E9CC0', 1.4, [4, 3]); P.line(S.hist.map(h => [h[2], h[1]]), '#FFD36B', 2.4); }); Kk.draw(P); return; }
    if (p.setup === 'scale') { const pts = Object.values(S.log.scale).filter(q => q[3] !== 'paraffin'), P = g.Plot({ xmin: 0, xmax: 8.5, ymin: 0, ymax: 3, pad: { t: 14 }, xlabel: 'drops', ylabel: 'depth (nm)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => pts.forEach(q => P.dot(q[0], q[2], 5, q[3] === 'olive' ? '#9FD36B' : CA, '#05080F'))); if (!pts.length) P.tag(4.2, 1.5, 'oil volume ÷ patch area, for each patch', T['text-3'], 'center'); return; }
    const n = S.cut.n, L0 = STRIP[p.strip].L, e = v => Math.log10(v), y0 = -10, y1 = Math.ceil(e(L0)), P = g.Plot({ xmin: 0, xmax: Math.max(10, n), ymin: y0, ymax: y1, pad: { t: 14, l: 62 }, xlabel: 'cuts', ylabel: '', yticks: [-9, -6, -3, 0, 3, 6].filter(v => v <= y1), xfmt: v => v.toFixed(0), yfmt: v => ({ '-9': '1 nm', '-6': '1 µm', '-3': '1 mm', 0: '1 m', 3: '1 km', 6: '1000 km' })[Math.round(v)] || '' }).frame();
    P.clip(() => { for (let i = 0; i <= n; i++) P.dot(i, e(L0 / Math.pow(p.keep, i)), 4, '#FFD36B', '#05080F'); });
  }

  /* ============================================================
     READOUTS, WORDS, EQUATIONS
     ============================================================ */
  const mins = s => s == null ? '–' : s < 1 ? (s * 1000).toFixed(1) : s < 100 ? s.toFixed(1) : (s / 60).toFixed(1), minU = s => s == null ? '' : s < 1 ? 'ms' : s < 100 ? 's' : 'min';
  function readouts(S) {
    const p = S.p;
    if (p.setup === 'review') return [{ label: 'Time', value: p.film === 'slow' ? (S.ts * 1000).toFixed(1) : clockFace(S.ts), unit: p.film === 'slow' ? 'ms' : 'min:s', flag: 'accent' }, { label: 'Pair A, top half as brown as it will be', value: mins(S.A.half), unit: minU(S.A.half) }, { label: 'Pair B, the same', value: mins(S.B.half), unit: minU(S.B.half), hint: AIRS[p.air].say }, { label: 'A bromine molecule flies', value: M.vbar(p.TB).toFixed(0), unit: 'm each second' }, seen(S) ? { label: 'After one second it is only', value: AIRS[p.air].f < 0.05 ? '–' : (M.wander(p.TB, AIRS[p.air].f + 0.01, 1) * 1000).toFixed(0), unit: AIRS[p.air].f < 0.05 ? '' : 'mm from where it was', hint: AIRS[p.air].f < 0.05 ? 'it crosses the whole jar' : 'pair B' } : null].filter(Boolean);
    if (p.setup === 'sharper') { const q = sharpNow(S); return [{ label: 'Turns', value: S.turned.toFixed(0), flag: 'accent' }, { label: 'Liquid in the flask'.replace('Liquid', p.pair === 'beads' ? 'Grains' : 'Liquid'), value: q.V.toFixed(1), unit: 'mL' }, { label: 'Balance', value: q.mass.toFixed(1), unit: 'g' }].concat(S.turned < 0.99 ? [] : [{ label: 'Empty at the top', value: (100 - q.V).toFixed(1), unit: 'mL', hint: p.pair === 'alcohol' ? 'read when it has cooled again' : '' }, { label: 'Warmed by', value: q.warm.toFixed(1), unit: '°C', hint: p.pair === 'alcohol' ? 'just after the turns' : '' }]); }
    if (p.setup === 'evidence') { const h = S.hops, last = h[h.length - 1]; return [{ label: 'Time', value: clockFace(S.W.t), unit: 'min:s', flag: 'accent' }, { label: 'Marks', value: String(S.marked), unit: 'of 10' }, { label: 'Last hop', value: last ? last.d.toFixed(1) : '–', unit: 'µm', hint: last ? last.w : '' }, { label: 'Mean hop of 40 grains', value: S.marked ? (S.sumHop / S.nHop).toFixed(1) : '–', unit: 'µm' }, { label: 'In the dive: knocks', value: S.dive.L + ' · ' + S.dive.R, hint: 'from the left · from the right, in a ten-billionth of a second' }]; }
    if (p.setup === 'atoms' && p.machine === 'flame') return [{ label: 'Gas in the tube', value: S.steam.toFixed(1), unit: 'mL', flag: 'accent' }, { label: 'The tube is in', value: p.tube === 'cold' ? 'ice water' : 'boiling water' }].concat(seen(S) ? [{ label: 'To pull one molecule out', value: S.log.pull.flame ? '1' : '–', hint: S.log.pull.flame ? 'we call this energy 1' : 'pull it in the block of molecules' }, { label: 'Molecules broken', value: '0' }] : []);
    if (p.setup === 'atoms') return [{ label: 'Time', value: (S.ts / 60).toFixed(1), unit: 'min', flag: 'accent' }, { label: 'Left tube', value: S.Hv.toFixed(1), unit: 'mL', hint: S.tests.H ? 'pops: hydrogen' : 'not tested' }, { label: 'Right tube', value: S.Ov.toFixed(1), unit: 'mL', hint: S.tests.O ? 'feeds a flame: oxygen' : 'not tested' }].concat(seen(S) ? [{ label: 'To pull a hydrogen off', value: S.log.pull.electric ? 'about ' + M.pull.bond.toFixed(0) : '–', hint: S.log.pull.electric ? (S.log.pull.flame ? 'pulling a whole molecule out is 1' : 'try the same with one whole molecule: made by a flame') : 'pull it in the block of molecules' }, { label: 'Left ÷ right', value: S.Ov > 0.5 ? (S.Hv / S.Ov).toFixed(1) : '–', hint: 'a little oxygen stays in the water' }] : []);
    if (p.setup === 'scale') { const f = S.film, pond = p.place === 'pond', kn = pond ? S.still > 0 : S.known, th = pond ? f.thick * 1e9 : thickRead(S); return [{ label: pond ? 'Oil' : 'Drops', value: pond ? String(p.spoon) : String(S.fell), unit: pond ? 'mL' : '', flag: 'accent' }, { label: pond ? 'Calm patch' : 'Clear patch, your reading', value: !pond && p.mark > 0 ? p.mark.toFixed(p.mark % 1 ? 1 : 0) : !S.fell ? '–' : kn ? f.d.toFixed(0) : pond ? 'growing' : p.oil === 'paraffin' ? 'too small' : f.atWalls ? 'as wide as the tray' : 'measure it', unit: !pond && p.mark > 0 ? 'cm' : kn ? 'm wide' : '', hint: !pond && p.mark > 0 && !kn ? (S.fell ? 'not at the edge yet' : 'nothing to measure yet') : '' }, { label: pond ? 'Oil in it' : 'Oil in one drop', value: pond ? String(p.spoon) : (20 / p.dil).toFixed(3), unit: pond ? 'mL' : 'cubic mm', hint: pond ? '' : 'the rest is alcohol' }, { label: 'Depth = oil ÷ area', value: kn && f.spreads ? th.toFixed(1) : '–', unit: kn && f.spreads ? 'nm' : '', hint: S.still > 0 && !f.spreads ? 'it did not spread' : kn ? 'a nanometre is a millionth of a millimetre' : '' }]; }
    const c = S.cut; return [{ label: 'Cuts', value: String(c.n), flag: 'accent' }, { label: 'The strip is', value: sizeSay(lenNow(S)).split(' ')[0], unit: sizeSay(lenNow(S)).split(' ')[1] }, { label: 'Atoms along it', value: c.nA >= 64 && !seen(S) ? '–' : c.nA < 1.5 ? '1' : c.nA < 9999 ? Math.round(c.nA).toLocaleString('en-US') : c.nA < 1e6 ? Math.round(c.nA / 1000) + ' thousand' : c.nA < 1e9 ? (c.nA / 1e6).toFixed(0) + ' million' : c.nA < 1e12 ? (c.nA / 1e9).toFixed(1) + ' billion' : c.nA < 1e15 ? Math.round(c.nA / 1e9).toLocaleString('en-US') + ' billion' : Math.round(c.nA / 1e15).toLocaleString('en-US') + ' million billion', hint: c.nA >= 64 && !seen(S) ? 'counted when they can be seen' : 'in one row' }];
  }
  const PLAIN = {
    review: 'Everything is made of tiny particles that never stop moving, with empty space between them. In air a fast molecule is knocked off course again and again, so it wanders instead of flying straight. The less air, the sooner it arrives.',
    sharper: 'Matter is made of different kinds of molecule. When alcohol and water mix, their molecules pull on each other and settle closer together. The number of molecules and the mass stay the same; the room they fill gets smaller.',
    evidence: 'A tiny grain in water is hit from every side by moving water molecules. For a moment one side is hit a little more, and the grain hops that way. Smaller grain, warmer water or thinner liquid: bigger hops.',
    atoms: 'A molecule is the smallest bit that is still water. It is made of smaller pieces: two hydrogen atoms and one oxygen atom. Boiling only moves the molecules apart. Electricity can take the molecules themselves apart.',
    scale: 'Depth of the film = volume of oil ÷ area it covers. More drops make the patch wider, not thicker, because the oil always stops at one layer of molecules.',
    cut: 'Halving shrinks a thing very fast: ten cuts make it about a thousand times shorter. Thirty cuts make it a billion times shorter, and then one atom is left.'
  };
  /* the same place before the result: what is going on here, and nothing about how it ends */
  const BEFORE = {
    review: 'Bromine is a brown gas. Its molecules are far too small to see, but you can see where many of them are: there the jar is brown. Between them and around them are molecules of air.',
    sharper: 'The flask holds exactly 100 mL and is sealed. The balance under it weighs what is inside. Its narrow neck shows even a tenth of a millilitre.',
    evidence: 'A micrometre (µm) is a thousandth of a millimetre. These grains are about 1 µm wide, small enough to float for hours. You mark where one grain is every 30 seconds.',
    atoms: 'Bubbles are gas. A tube full of water, standing upside down, catches the gas so that you can test it.',
    scale: 'The oil is thinned with alcohol so that one drop holds a known, tiny amount of it. The alcohol goes away and leaves the oil. The chalk dust shows where the oil is.',
    cut: 'After each cut the view moves in, so what is left fills the same space again. Watch the things that come in beside it: they tell you how small it is now.'
  };
  function equation(S) {
    if (!seen(S)) return 'The rule appears here when you have seen the result';
    const p = S.p, E = L.E, eq = ' ' + E.op('=') + ' ';
    if (p.setup === 'review') return 'time to spread' + eq + E.frac('distance × distance', '2 × ' + E.v('D')) + ' , &nbsp; ' + E.v('D') + ' ∝ ' + E.frac('1', 'air pressure');
    if (p.setup === 'sharper') return 'volume' + eq + E.frac('mass', 'density of the mixture');
    if (p.setup === 'evidence') return 'mean hop' + eq + '√(π ' + E.v('D') + ' ' + E.v('t') + ')' + ' , &nbsp; ' + E.v('D') + eq + E.frac(E.v('R') + E.v('T'), '3π' + E.v('η') + ' × width × ' + E.v('N') + E.sub('A'));
    if (p.setup === 'atoms') return '2 H' + E.sub('2') + 'O → 2 H' + E.sub('2') + ' + O' + E.sub('2');
    if (p.setup === 'scale') return 'thickness' + eq + E.frac('volume of oil', 'π × (half the width)²');
    return 'length after ' + E.v('n') + ' cuts' + eq + E.frac('first length', S.p.keep + '<sup>' + 'n' + '</sup>');
  }
  const EQ_NOTE = {
    review: 'D says how fast a crowd spreads. In normal air bromine’s D is 0.09 cm² each second. Halve the air and D doubles. With no air this rule stops: the gas rushes up in a few thousandths of a second.',
    sharper: 'The densities of alcohol and water mixtures are measured ones. Half and half by volume gives 96.5 mL. The gap is widest a little above half alcohol.',
    evidence: 'Jean Perrin turned this rule round in 1908. He measured the hops and worked out how many molecules there must be: about 6 followed by 23 zeros in 18 grams of water. That convinced the last doubters.',
    atoms: 'The small 2 below the line counts atoms inside a molecule. The large 2 in front counts molecules. Lab 4 of this unit is about reading formulas like this one.',
    scale: 'The layer is about 1 nm deep although the molecule, stretched out, is about 2 nm long: in the film the molecules lean and bend.',
    cut: 'Counting backwards: one atom doubled 30 times is about a billion atoms in a row, and that is 28 cm of gold.'
  };

  /* ============================================================
     PREDICT FIRST
     ============================================================ */
  const hop0 = () => M.meanHop_um(20, 1, 0, EVERY), hopR = p => M.meanHop_um(p.Tw, p.wid, p.gly / 100, EVERY) / hop0(), std = p => p.wid === 1 && p.Tw === 20 && p.gly === 0;
  const ASK = {
    review: S => { const p = S.p, r = S.hB / S.hA, same = Math.abs(r - 1) < 0.03; return p.air === 0 ? {
      ask: () => 'Bromine molecules fly about 200 metres every second. Nobody stirs. How long until the brown reaches the top of the jars?', options: [{ v: 'blink', label: 'A blink' }, { v: 'secs', label: 'A few seconds' }, { v: 'mins', label: 'Many minutes' }, { v: 'never', label: 'Never: it is too heavy' }],
      answer: 'mins', done: () => S.A.half != null, about: () => [p.film, p.TB].join(), now: 'Pull the glass plate toward you: drag the gold ring.', why: 'Each molecule is knocked aside billions of times a second by the air. It flies fast but wanders, so the brown needs about a quarter of an hour. Now pump some air out of pair B.' } : {
      ask: () => 'Pair B has ' + AIRS[p.air].say + ' left. Compared with pair A, the brown in B will climb…', options: [{ v: 'slow', label: 'Slower: less air to carry it' }, { v: 'same', label: 'At the same speed' }, { v: 'fast', label: 'Faster' }],
      answer: () => same ? 'same' : r < 1 ? 'fast' : 'slow', done: () => S.B.half != null, about: () => [p.film, p.TB].join(), now: 'Pull the glass plates out: drag the gold ring.', why: 'Air does not carry the bromine. Air is what holds it back: fewer molecules in the way, fewer knocks, a straighter path.' }; },
    sharper: S => { const p = S.p, nm = PAIR[p.pair]; return { ask: () => 'The flask is full to the stopper: ' + p.share + ' mL of ' + nm.a + ' and ' + (100 - p.share) + ' mL of ' + nm.b + ', no air. You turn it over ten times. What will you see?', options: [{ v: 'full', label: 'It is still full' }, { v: 'gap', label: 'A gap opens at the top' }, { v: 'push', label: 'It pushes the stopper out' }],
      answer: () => sharpNow(S).end > 0.05 ? 'gap' : 'full', done: () => S.turned >= 9.99, now: 'Turn the flask over ten times: tap or drag its gold ring.', why: () => p.pair === 'water' ? 'Water on water: one kind of molecule, so nothing new to fit together. Now try alcohol on water.' : p.pair === 'beads' ? 'Sand slips into the gaps between the beads. It is only a comparison: grains fit into gaps, but molecules also pull on each other.' : 'Nothing leaked: the balance still reads ' + sharpNow(S).mass.toFixed(1) + ' g. Alcohol and water molecules pull on each other and settle closer together.' }; },
    evidence: S => { const p = S.p; return std(p) ? { ask: () => p.dust === 'pollen' ? 'These specks come from inside a grain of pollen. They lie in still water, with no current. What will one do?' : 'Specks from a living flower dance in still water. Now the water holds ' + DUST[p.dust].name + ', ground just as fine. What will the ' + DUST[p.dust].one + ' do?', options: [{ v: 'still', label: 'Lie still' }, { v: 'drift', label: 'Drift slowly to one side' }, { v: 'dance', label: 'Dance about, going nowhere' }], answer: 'dance', about: () => p.auto, done: () => S.marked >= 10, now: () => p.near === 'inside' ? 'Look on: the microscope marks for you in here.' : 'Tap the gold ring each time the bell rings.', why: () => p.dust === 'pollen' ? 'It hops every way and gets nowhere much. Is it alive? Test it with stone dust, as Robert Brown did in 1827.' : 'Stone is not alive, and there is no current: neighbours hop different ways. Moving water molecules push the grains, a little unevenly.' } : {
      ask: () => 'A 1 µm grain in plain water at 20 °C hops ' + hop0().toFixed(1) + ' µm in 30 seconds, on average. This one is ' + p.wid + ' µm wide, in ' + (p.gly ? p.gly + ' % glycerine' : 'plain water') + ' at ' + p.Tw + ' °C. Its hops will be…', options: [{ v: 'less', label: 'Shorter' }, { v: 'same', label: 'About the same' }, { v: 'more', label: 'Longer' }], answer: () => { const r = hopR(p); return r < 0.93 ? 'less' : r > 1.07 ? 'more' : 'same'; }, about: () => p.auto + p.dust, done: () => S.marked >= 5, now: 'Tap the gold ring at each bell, five times.', why: () => 'The mean hop of all 40 grains is ' + (S.nHop ? S.sumHop / S.nHop : 0).toFixed(1) + ' µm. Big grains are hit so often that the hits even out. Warm molecules hit harder. A thick liquid holds the grain back.' }; },
    atoms: S => { const p = S.p; return p.machine === 'flame' ? { ask: () => 'You collect the big bubbles from water that has been boiling for a while. What is in them?', options: [{ v: 'air', label: 'Air' }, { v: 'gases', label: 'Hydrogen and oxygen' }, { v: 'none', label: 'Nothing at all' }, { v: 'water', label: 'Water' }], answer: 'water', done: () => p.tube === 'cold' && S.tubePos > 0.995 && S.steam < 0.35, now: () => p.heat > 0.12 ? 'Let the tube fill, then carry it to the ice water: drag its gold ring.' : 'Turn the flame up first, then let the tube fill.', why: 'Air, hydrogen or oxygen would still be a gas in the ice water. This gas turned back into liquid water, so it was water: molecules far apart, every one whole.' } : {
      ask: () => 'Now electricity makes the bubbles, and the tubes stay at room temperature. What will collect in them?', options: [{ v: 'two', label: 'Gas, about twice as much on one side' }, { v: 'equal', label: 'The same amount of gas in both' }, { v: 'water', label: 'Only water, as before' }], answer: 'two', about: () => String(p.salt), done: () => S.Hv >= 10, now: () => p.salt < 0.02 ? 'Pure water hardly lets a current through: add some salt, then turn the knob up.' : 'Turn the knob: drag its gold ring round to 12 volts.', why: 'Two gases, and neither turns back into water when it is cool. The left has twice as much. Hold the splint to each tap to find out what they are.' }; },
    scale: S => { const p = S.p; return p.place === 'pond' ? { ask: () => 'Franklin pours ' + (p.spoon === 5 ? 'one teaspoon' : p.spoon + ' mL') + ' of olive oil on a windy pond. How much of the pond will the oil calm?', options: [{ v: 'boat', label: 'A patch as big as the boat' }, { v: 'class', label: 'A patch as big as a classroom' }, { v: 'half', label: p.spoon === 5 ? 'Half an acre, about a quarter of a soccer field' : (p.spoon / 10).toFixed(1) + ' acres: many classrooms' }], answer: 'half', done: () => S.still > 0.5, now: 'Tap the gold ring to pour the oil.', why: () => 'The oil spread ' + S.film.d.toFixed(0) + ' metres across. The film was only about ' + (S.film.thick * 1e9).toFixed(1) + ' nanometres deep. Franklin wrote it down in 1774, but nobody saw for a century that he had almost measured a molecule.' } : {
      ask: () => cap(p.oil === 'paraffin' ? 'paraffin oil' : 'oil') + ', thinned with alcohol, is dropped on a wide tray of still water. How far will it spread?', options: [{ v: 'drop', label: 'It stays a small drop' }, { v: 'stop', label: 'To a certain size, then it stops' }, { v: 'thin', label: 'On and on, thinner and thinner' }], about: () => String(p.dil), answer: () => p.oil === 'paraffin' ? 'drop' : 'stop', done: () => S.still > 1.2, now: 'Squeeze the dropper: tap the gold ring on its bulb.', why: () => p.oil === 'paraffin' ? 'Paraffin molecules have no end that holds on to water, so this oil keeps to itself in a small thick speck.' : S.film.atWalls ? 'This much oil would stop at a patch wider than the tray, so the walls stopped it first. It never got thinner than one layer of molecules. Use fewer drops and you see it stop by itself.' : 'It stops when the film is one layer of molecules deep. A molecule cannot be spread. Now measure the patch: lay the ruler across it and slide the red marker to its edge.' }; },
    cut: S => { const p = S.p, n = cutsTo(p); return p.strip === 'page' ? { ask: () => 'You cut a 28 cm strip of ' + p.metal + ', keep ' + (p.keep === 2 ? 'one half' : 'a tenth') + ', and cut again and again. After how many cuts is it one atom long?', options: p.keep === 2 ? [{ v: 'a', label: 'About 30' }, { v: 'b', label: 'About 1,000' }, { v: 'c', label: 'About a million' }, { v: 'd', label: 'Never: you can always cut again' }] : [{ v: 'a', label: 'About 10' }, { v: 'b', label: 'About 100' }, { v: 'c', label: 'About a million' }, { v: 'd', label: 'Never: you can always cut again' }], answer: 'a', done: () => S.cut.nA < 1.5 && !S.cut.busy, now: 'Bring down the knife: tap its gold ring, or slide “cuts” to run ahead.', why: () => 'It took ' + n + ' cuts. ' + (p.keep === 2 ? 'Every cut halves what is left, so ten cuts make the strip a thousand times shorter.' : 'Every cut leaves a tenth.') + ' Now try to cut once more.' } : {
      ask: () => 'The 28 cm strip needs ' + M.lastCut(0.28, p.metal, 1 / p.keep) + ' cuts to reach one atom. This strip is ' + STRIP[p.strip].say + '. How many now?', options: p.strip === 'small' ? [{ v: 'a', label: 'About ' + n }, { v: 'b', label: 'About 1' }, { v: 'c', label: 'Still ' + M.lastCut(0.28, p.metal, 1 / p.keep) }] : [{ v: 'a', label: 'About ' + (p.strip === 'earth' && p.keep === 2 ? 60 : n) }, { v: 'b', label: 'About 4,000' }, { v: 'c', label: 'About 4 billion' }], answer: 'a', done: () => S.cut.nA < 1.5 && !S.cut.busy, now: 'Tap the knife, or slide “cuts” to run ahead.', why: () => 'It took ' + n + '. ' + (p.strip === 'earth' ? 'Twenty-seven cuts bring a strip round the whole Earth down to about 30 cm. Then it is the same as before.' : 'A longer strip needs only a few more cuts, because each cut takes away half of everything.').replace('Twenty-seven cuts bring', p.keep === 2 ? 'Twenty-seven cuts bring' : 'Eight cuts bring') }; }
  };

  /* the engine reads one entry per tab; each question here depends on the state, so every field is worked out when it is asked for */
  const PREDICT = {}; Object.keys(ASK).forEach(k => { const f = q => S => { const v = ASK[k](S)[q]; return typeof v === 'function' ? v(S) : v; }; PREDICT[k] = { ask: f('ask'), options: f('options'), answer: f('answer'), done: f('done'), why: f('why'), now: S => { const p = S.p, k = p.setup, off = p.near === 'inside' && (k === 'review' ? p.plate === 'in' : k === 'sharper' ? S.turned < 0.01 : k === 'scale' ? p.place !== 'pond' && !S.fell : k === 'atoms'); return (off ? S.nar ? 'Tap “← Bench” first. ' : 'Set “Look at” to the bench first. ' : '') + f('now')(S); }, about: S => String(f('about')(S) || '') }; });

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const pc = v => v.toFixed(0);
  L.register({
    id: 'g7a-particle-detective',
    grade: 7, unit: '7A', topics: ['A1'],
    subject: 'chemistry',
    chapter: 'Atoms and the Structure of Matter',
    name: 'The Particle Detective — Evidence That Matter Is Made of Particles',
    exams: ['NGSS MS-PS1-1', 'CAST'],
    weight: 'Core model',
    is3D: true, autoplay: true, bloom: false,
    stageHint: S => 'Drag to turn the bench · scroll to zoom · ' + ({ review: S.p.plate === 'in' ? (S.p.near === 'inside' ? (S.nar ? 'pull the plates on the bench' : 'the plates are pulled on the bench') : 'drag the gold ring to pull the plates') : 'follow the gold thread', sharper: S.p.near === 'inside' ? (S.nar ? 'turn the flask on the bench' : 'the flask is turned on the bench') : 'tap the gold ring to turn the flask over', evidence: S.p.near === 'inside' ? (S.nar ? 'watch the red arrow' : 'the microscope marks for you while you look in here') : S.p.auto === 'auto' ? 'the microscope marks forty grains by itself' : 'tap the gold ring when the bell rings', atoms: S.p.near === 'inside' ? (seen(S) ? (S.p.machine === 'flame' ? (S.nar ? 'pull the ringed molecule' : 'pull the ringed molecule any way you like') : 'pull the ringed hydrogen, hard') : (S.nar ? 'test the gas on the bench' : 'the molecules appear when you have tested the gas')) : (S.p.machine === 'flame' ? 'gold ring: carry the tube' : 'gold rings: the knob and the splint') + (!seen(S) ? '' : S.nar ? ' · for the pull, tap “Close up”' : ', or pull in the block'), scale: S.p.place === 'pond' ? (S.fell ? 'the boat is 7 m long, drawn a little large' : 'tap the gold ring to pour') : S.p.near === 'inside' ? (S.nar ? 'measure on the bench' : 'the dropper and the ruler are on the bench') : S.rul > 0.95 ? 'slide the red marker along the ruler' : S.film && (S.film.atWalls || S.p.oil === 'paraffin') ? 'gold ring: the dropper' : 'gold rings: the dropper and the ruler', cut: 'tap the gold ring to cut' })[S.p.setup],
    predict: PREDICT,
    plain: S => seen(S) ? PLAIN[S.p.setup] : BEFORE[S.p.setup],
    lede: 'Nobody can see a molecule with their eyes. So how do we know? Six cases, each with a clue you can hold: a gas that takes its time, millilitres that go missing, <b>stone dust that dances</b>, bubbles that are not what they seem, a molecule-thin film measured with <b>a school ruler</b>, and a strip of gold cut in half until <b>one atom</b> is left.',
    params: Object.assign({}, BASE),
    presets: [
      { name: 'Pull the plates: normal air in both', params: preset({ setup: 'review', plate: 'out' }) },
      { name: 'Pair B with a tenth of the air', params: preset({ setup: 'review', air: 3, plate: 'out' }) },
      { name: 'Almost no air in pair B, slow film', params: preset({ setup: 'review', air: 6, film: 'slow', plate: 'out' }) },
      { name: 'Alcohol and water, ten turns', params: preset({ setup: 'sharper', turns: 10 }) },
      { name: 'Water on water', params: preset({ setup: 'sharper', pair: 'water', turns: 10 }) },
      { name: 'Glass beads and fine sand', params: preset({ setup: 'sharper', pair: 'beads', turns: 10 }) },
      { name: 'Brown’s first slide: specks from a flower', params: preset({ setup: 'evidence', dust: 'pollen' }) },
      { name: 'Forty grains of stone at once', params: preset({ setup: 'evidence', auto: 'auto' }) },
      { name: 'Tiny grains in hot water', params: preset({ setup: 'evidence', wid: 0.5, Tw: 80, auto: 'auto' }) },
      { name: 'Big grains in syrup', params: preset({ setup: 'evidence', wid: 3, gly: 60, auto: 'auto' }) },
      { name: 'Lift the bubbles into the ice water', params: preset({ setup: 'atoms', tube: 'cold' }) },
      { name: 'Electricity at 12 volts', params: preset({ setup: 'atoms', machine: 'electric', volts: 12, salt: 1 }) },
      { name: 'Electricity in water with no salt', params: preset({ setup: 'atoms', machine: 'electric', volts: 12, salt: 0 }) },
      { name: 'One drop, and the ruler', params: preset({ setup: 'scale', drops: 1, ruler: 'across' }) },
      { name: 'Four drops', params: preset({ setup: 'scale', drops: 4 }) },
      { name: 'Another oil: paraffin', params: preset({ setup: 'scale', oil: 'paraffin', drops: 1 }) },
      { name: 'Franklin’s pond, 1774', params: preset({ setup: 'scale', place: 'pond', drops: 1 }) },
      { name: 'Jump to cut 12', params: preset({ setup: 'cut', cuts: 12 }) },
      { name: 'Jump to cut 24', params: preset({ setup: 'cut', cuts: 24 }) },
      { name: 'Run the knife to the end', params: preset({ setup: 'cut', cuts: 30 }) },
      { name: 'A strip round the Earth', params: preset({ setup: 'cut', strip: 'earth', cuts: 2 }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Case', restructure: true, options: SETUPS },
        { key: 'near', type: 'select', label: 'Look at', display: true, when: S => S.p.setup !== 'cut' && !(S.p.setup === 'scale' && S.p.place === 'pond'), options: [{ value: 'bench', label: 'The bench' }, { value: 'inside', label: 'Close up' }] }] },
      { group: 'The jars', when: is('review'), items: [
        { key: 'plate', type: 'select', label: 'Glass plates', restructure: true, options: [{ value: 'in', label: 'In place' }, { value: 'out', label: 'Pulled out' }] },
        { key: 'air', type: 'select', label: 'Air left in pair B', restructure: true, options: [{ value: 0, label: 'All of it' }, { value: 1, label: 'Half' }, { value: 2, label: 'A quarter' }, { value: 3, label: '1/10' }, { value: 4, label: '1/100' }, { value: 5, label: '1/1000' }, { value: 6, label: 'Almost none' }] },
        { key: 'TB', label: 'Pair B is at', min: 0, max: 60, step: 5, unit: '°C', fmt: pc, restructure: true },
        { key: 'film', type: 'select', label: 'Film speed', restructure: true, options: [{ value: 'fast', label: '60 times faster' }, { value: 'slow', label: '2,000 times slower' }] },
        { key: 'follow', type: 'toggle', label: 'Follow one molecule (gold thread)', display: true }] },
      { group: 'The flask', when: is('sharper'), items: [
        { key: 'pair', type: 'select', label: 'Fill it with', restructure: true, options: [{ value: 'alcohol', label: 'Alcohol on water' }, { value: 'water', label: 'Water on water' }, { value: 'beads', label: 'Glass beads and sand' }] },
        { key: 'share', label: 'Share of the first', min: 10, max: 90, step: 5, unit: '%', fmt: pc, restructure: true },
        { key: 'turns', label: 'Turns', min: 0, max: 12, step: 1, fmt: pc }] },
      { group: 'The slide', when: is('evidence'), items: [
        { key: 'dust', type: 'select', label: 'Dust', restructure: true, options: [{ value: 'pollen', label: 'Specks from pollen' }, { value: 'stone', label: 'Ground stone' }, { value: 'soot', label: 'Soot' }] },
        { key: 'wid', label: 'Grains', min: 0.5, max: 5, step: 0.5, unit: 'µm wide', fmt: v => v.toFixed(1), restructure: true },
        { key: 'Tw', label: 'Water', min: 5, max: 80, step: 5, unit: '°C', fmt: pc, restructure: true },
        { key: 'gly', label: 'Glycerine, a clear syrup', min: 0, max: 60, step: 10, unit: '%', fmt: pc, restructure: true },
        { key: 'auto', type: 'select', label: 'Who marks?', restructure: true, options: [{ value: 'hand', label: 'I mark one grain' }, { value: 'auto', label: 'The microscope marks 40' }] }] },
      { group: 'The bubbles', when: is('atoms'), items: [
        { key: 'machine', type: 'select', label: 'Made by', restructure: true, rebuild: true, onChange: S => { S.p.near = 'bench'; }, options: [{ value: 'flame', label: 'A flame' }, { value: 'electric', label: 'Electricity' }] },
        { key: 'heat', label: 'Flame', min: 0, max: 1, step: 0.05, fmt: v => v < 0.03 ? 'off' : (v * 100).toFixed(0) + ' %', when: S => S.p.machine === 'flame' },
        { key: 'tube', type: 'select', label: 'The tube stands in', restructure: false, when: S => S.p.machine === 'flame', options: [{ value: 'hot', label: 'Boiling water' }, { value: 'cold', label: 'Ice water' }] },
        { key: 'volts', label: 'Supply', min: 0, max: 12, step: 0.5, unit: 'volts', fmt: v => v.toFixed(1), when: S => S.p.machine === 'electric' },
        { key: 'salt', label: 'Salt in the water', min: 0, max: 1, step: 0.05, fmt: v => v < 0.02 ? 'none' : v < 0.3 ? 'a pinch' : v < 0.8 ? 'half a spoon' : 'a spoon', restructure: true, when: S => S.p.machine === 'electric' },
        { key: 'test', type: 'select', label: 'Hold the burning splint to', restructure: false, when: S => S.p.machine === 'electric', options: [{ value: 'none', label: 'Nothing' }, { value: 'left', label: 'The left tap' }, { value: 'right', label: 'The right tap' }] }] },
      { group: 'The oil', when: is('scale'), items: [
        { key: 'place', type: 'select', label: 'Where', restructure: true, rebuild: true, options: [{ value: 'tray', label: 'A tray, 60 × 45 cm' }, { value: 'pond', label: 'Franklin’s pond' }] },
        { key: 'drops', label: 'Drops', min: 0, max: 8, step: 1, fmt: pc, when: S => S.p.place === 'tray' },
        { key: 'oil', type: 'select', label: 'Oil', restructure: true, when: S => S.p.place === 'tray', options: [{ value: 'oleic', label: 'Oleic acid, from olives' }, { value: 'olive', label: 'Olive oil' }, { value: 'paraffin', label: 'Paraffin oil' }] },
        { key: 'dil', label: 'Thinned: 1 part oil in', min: 500, max: 4000, step: 500, unit: 'parts', fmt: pc, restructure: true, when: S => S.p.place === 'tray' },
        { key: 'ruler', type: 'select', label: 'Ruler', restructure: false, rebuild: true, when: S => S.p.place === 'tray', options: [{ value: 'aside', label: 'Beside the tray' }, { value: 'across', label: 'Across the patch' }] },
        { key: 'mark', label: 'Your reading on the ruler', min: 0, max: 45, step: 0.5, unit: 'cm', fmt: v => v.toFixed(1), when: S => S.p.place === 'tray', onChange: S => { S.p.ruler = 'across'; } },
        { key: 'spoon', label: 'Oil poured', min: 2, max: 10, step: 1, unit: 'mL', fmt: pc, restructure: true, when: S => S.p.place === 'pond' }] },
      { group: 'The strip', when: is('cut'), items: [
        { key: 'strip', type: 'select', label: 'It starts', restructure: true, options: [{ value: 'small', label: '1 cm long' }, { value: 'page', label: '28 cm long' }, { value: 'field', label: '100 m long' }, { value: 'earth', label: 'Right round the Earth' }] },
        { key: 'metal', type: 'select', label: 'Metal', restructure: true, options: [{ value: 'gold', label: 'Gold' }, { value: 'copper', label: 'Copper' }, { value: 'iron', label: 'Iron' }] },
        { key: 'keep', type: 'select', label: 'Each time, keep', restructure: true, options: [{ value: 2, label: 'A half' }, { value: 10, label: 'A tenth' }] },
        { key: 'cuts', label: 'Cuts', min: 0, max: CUTS_MAX, step: 1, fmt: pc }] }
    ],
    setup, step, drawStage, onDrag,
    onPointer(S, x, y, down, type) { if (type === 'pointerdown' && window.KITMS) window.KITMS.chipHit(S, x, y); },
    plots: [
      { title: S => ({ review: 'How brown the top of each pair is', sharper: 'How much is in the flask, turn by turn', evidence: 'Every hop you marked', atoms: S.p.machine === 'flame' ? 'Gas in the collecting tube' : 'Gas in the two tubes', scale: 'Your readings: width of the patch', cut: 'Length after each cut' })[S.p.setup], draw(S, g) { plot1(S, g); } },
      { title: S => ({ review: 'Your runs: air and time', sharper: 'Your flasks, by share', evidence: 'Your slides, by width of grain', atoms: S.p.machine === 'flame' ? 'Energy for each pull you made' : 'One tube against the other', scale: 'Your readings: depth of the film', cut: 'The same cuts, one step for every ten times' })[S.p.setup], draw(S, g) { plot2(S, g); } }
    ],
    readouts, equation, eqNote: S => seen(S) ? EQ_NOTE[S.p.setup] : '',
    problems: [
      { source: 'NGSS MS-PS1-1 · CAST pattern: reading an instrument', q: 'A hair is 0.07 mm wide. Use the knife or the slider. After which cut is the 28 cm strip shorter than a hair is wide?', params: preset({ setup: 'cut', cuts: 5 }), predict: { label: 'cut', unit: '', tol: 0.02 }, measure: S => M.cutBelow(0.28, 7e-5), working: 'After cut 11 it is 0.14 mm, two hairs. After cut <b>12</b> it is 0.068 mm, just shorter than one hair is wide.' },
      { source: 'NGSS MS-PS1-1 · CAST pattern: using a pattern in data', q: 'In normal air the top of a jar pair is half brown after 15.6 minutes. Taking out half the air halves the time. How long will it take with a quarter of the air left?', params: preset({ setup: 'review', air: 2 }), predict: { label: 'time', unit: 'min', tol: 0.03 }, measure: S => M.halfTime(20, AIRS[S.p.air].f) / 60, working: 'Half the air: 15.6 ÷ 2 = 7.8 minutes. Half of that air again: 7.8 ÷ 2 = <b>3.9 minutes</b>. Fewer molecules in the way means fewer knocks.' },
      { source: 'NGSS MS-PS1-1 · CAST pattern: mass and volume', q: '50 mL of alcohol weighs 39.5 g and 50 mL of water weighs 49.9 g. You seal both in the flask and mix them. The liquid shrinks to 96.5 mL. What does the balance read now?', params: preset({ setup: 'sharper', turns: 10 }), predict: { label: 'balance', unit: 'g', tol: 0.005 }, measure: S => sharpNow(S).mass, working: '39.5 + 49.9 = <b>89.4 g</b>. The volume got smaller, but no molecule left the flask, so the mass is the same.' },
      { source: 'NGSS MS-PS1-1 · CAST pattern: a model and its limits', q: 'In a heap of glass beads 38 % of the space is gaps. You put 50 mL of fine blue sand on 50 mL of beads and turn the flask until the sand has filled the gaps. How big is the empty space at the top?', params: preset({ setup: 'sharper', pair: 'beads', turns: 10 }), predict: { label: 'gap', unit: 'mL', tol: 0.03 }, measure: S => sharpNow(S).end, working: '38 % of 50 mL is 0.38 × 50 = <b>19 mL</b> of gaps, and that much sand disappears into them. For alcohol and water this picture is only a comparison: molecules also pull on each other.' },
      { source: 'NGSS MS-PS1-1 · CAST pattern: planning an investigation', q: 'Grains 2 µm wide hop 4.5 µm in 30 seconds, on average. You want hops twice as long and may change only the width. Try the slider and read the graph. Which width do you need?', params: preset({ setup: 'evidence', wid: 2, auto: 'auto' }), predict: { label: 'width', unit: 'µm', tol: 0.05 }, measure: S => { const w = 2 * M.meanHop_um(20, 2, 0, 30); let a = 0.1, b = 2; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (M.meanHop_um(20, m, 0, 30) > w) a = m; else b = m; } return a; }, working: '1 µm grains hop 6.3 µm: not enough. Grains of <b>0.5 µm</b> hop 9.0 µm. That is a quarter of the width, not half.' },
      { source: 'NGSS MS-PS1-1 · CAST pattern: ratios', q: 'Electricity splits water into two parts hydrogen gas to one part oxygen gas. The two tubes hold 36 mL together, and none is lost in the water. How much of it is hydrogen?', params: preset({ setup: 'atoms', machine: 'electric', volts: 12, salt: 1 }), predict: { label: 'hydrogen', unit: 'mL', tol: 0.02 }, measure: S => 36 * S.V.madeH / (S.V.madeH + S.V.madeO), working: '2 parts + 1 part = 3 equal parts. 36 ÷ 3 = 12 mL is one part, so hydrogen is 2 × 12 = <b>24 mL</b>. Every water molecule gives two hydrogen atoms and one oxygen atom.' },
      { source: 'NGSS MS-PS1-1 · CAST pattern: designing a test', q: 'One drop makes a patch 15 cm wide. How many drops make a patch 30 cm wide? Try it on the tray.', params: preset({ setup: 'scale', drops: 1, ruler: 'across' }), predict: { label: 'drops', unit: '', tol: 0.02 }, measure: S => { const a = filmFor(S.p, 1), b = n => filmFor(S.p, n).d; let n = 1; while (b(n) < 2 * a.d * 0.995) n++; return n; }, working: 'Twice as wide is four times the area, because it is twice as wide <i>and</i> twice as long. The film is always one layer thick, so it needs <b>4 drops</b>.' },
      { source: 'NGSS MS-PS1-1 · Stretch: measuring a molecule', q: 'Stretch. One drop holds 0.020 cubic millimetres of oil. Its film covers 17,500 square millimetres. Divide to find the thickness, then turn it into nanometres (1 mm = 1,000,000 nm).', params: preset({ setup: 'scale', drops: 1, ruler: 'across' }), predict: { label: 'thickness', unit: 'nm', tol: 0.05 }, measure: S => S.film.thick * 1e9, working: '0.020 ÷ 17,500 = 0.00000114 mm. Times 1,000,000 gives <b>1.1 nm</b>: about eight atoms deep.' },
      { source: 'NGSS MS-PS1-1 · CAST pattern: reasoning about scale', q: 'A 28 cm strip of gold is one atom long after 30 cuts. A second strip is 8 times as long. How many more cuts does it need?', params: preset({ setup: 'cut' }), predict: { label: 'extra cuts', unit: '', tol: 0.02 }, measure: S => M.lastCut(8 * 0.28, S.p.metal, 0.5) - M.lastCut(0.28, S.p.metal, 0.5), working: '8 = 2 × 2 × 2, and each cut halves the strip. So <b>3 more cuts</b> bring it down to 28 cm, and from there it is the same.' }
    ],
    walkthrough: [
      { title: 'Four ideas about particles', ask: 'Pair B has a quarter of the air. Nobody stirs and nobody blows. Watch both pairs: which ideas about particles do they show?', reveal: 'The brown climbs in both, sooner in pair B. <b>Particles are tiny</b> (you never see one), they <b>never stop moving</b> (nobody stirs), and there is <b>empty space</b> between them (the bromine finds a way through). Warm pair B and the fourth appears: <b>warmer means faster</b>.', params: preset({ setup: 'review', air: 2, plate: 'out' }) },
      { title: 'Take the air away', ask: 'Pair B now has almost no air, and the film is slowed 2,000 times. How will the brown move?', reveal: '<b>It rushes up in a few thousandths of a second</b>, swings back a little and is even. In pair A nothing seems to have happened yet. So the air was never the carrier: it was the crowd in the way.', params: preset({ setup: 'review', air: 6, film: 'slow', plate: 'out' }) },
      { title: 'Water on water', ask: 'This flask holds blue water with clear water on top. After ten turns, will there be a gap?', reveal: '<b>No gap.</b> One kind of molecule, so nothing new has to fit together. The gap needs two <i>different</i> kinds. That is why chemistry needs more than a picture of identical dots.', params: preset({ setup: 'sharper', pair: 'water', turns: 10, live: 1 }) },
      { title: 'A current, or not?', ask: 'Forty grains lie side by side. If a current of water carried them, what would you see?', reveal: '<b>They would all go the same way.</b> They do not: neighbours hop left and right, up and down. Each grain is pushed by its own crowd of water molecules.', params: preset({ setup: 'evidence', auto: 'auto' }) },
      { title: 'Which molecules are different?', ask: 'The tube is full of gas from boiling water, and it goes over to the ice water. Ice, liquid water, this gas: in which of them are the molecules different?', reveal: '<b>In none.</b> It is the same molecule each time. Only the distance between the molecules and their motion change. To get a different substance you must take the molecule itself apart.', params: preset({ setup: 'atoms', tube: 'cold', live: 1 }) },
      { title: 'Thicker or wider?', ask: 'One drop has made its patch. Now three more drops fall. Will the film be thicker, or wider?', reveal: '<b>Wider.</b> The patch grows to 30 cm, and the thickness stays about 1 nanometre. The oil always stops at one layer.', params: preset({ setup: 'scale', drops: 4, live: 1 }) },
      { title: 'Ten cuts done', ask: 'After 10 cuts the strip is as short as a grain of sand. Are you nearly at one atom, or not?', reveal: '<b>Only a third of the way.</b> Twenty more halvings to go: past a hair, a blood cell, a bacterium, a virus and the thread of DNA.', params: preset({ setup: 'cut', cuts: 10 }) }
    ],
    quiz: [
      { q: 'Scientists call a drawing of tiny particles a model. What is a good model for?', options: ['It is an exact copy of the real thing', 'It explains what we see, and we improve it when it fails', 'It is a guess that nobody can test', 'It shows the true colours of atoms'], answer: 1, why: 'A model keeps what matters and leaves the rest out. When a test does not fit, the model gets better. That is what each case in this lab does.' },
      { q: 'Bromine molecules fly at about 200 metres a second. Why does the brown need a quarter of an hour to climb 30 cm of air?', options: ['Bromine is too heavy to rise', 'Air molecules keep knocking the bromine off course', 'The air has to carry it up', 'The molecules slow down and stop'], answer: 1, why: 'They stay fast, but each one is knocked aside billions of times a second, so it wanders. With the air pumped out the brown is at the top in a blink.' },
      { q: '50 mL of alcohol and 50 mL of water give 96.5 mL. What happened to the other 3.5 mL?', options: ['It evaporated', 'Some molecules were destroyed', 'Nothing left: the molecules sit closer together', 'It turned into air'], answer: 2, why: 'The flask is sealed and the balance does not change. The same molecules fill less room.' },
      { q: 'Stone dust dances in still water just as pollen specks do. This shows that…', options: ['stone dust is alive', 'the water is flowing', 'something in the water itself keeps pushing the grains', 'the microscope is shaking'], answer: 2, why: 'Stone is not alive and neighbours move different ways. Moving water molecules push the grains unevenly.' },
      { q: 'What is inside the big bubbles in boiling water?', options: ['Air', 'Hydrogen and oxygen', 'Nothing', 'Water, as a gas'], answer: 3, why: 'Cool the gas and it turns back into liquid water. The molecules were whole all the time.' },
      { q: 'Electricity makes 20 mL of hydrogen from water. About how much oxygen comes with it?', options: ['5 mL', '10 mL', '20 mL', '40 mL'], answer: 1, why: 'Two to one: each water molecule has two hydrogen atoms for one oxygen atom.' },
      { q: 'You put a second drop of oil on the tray. The film becomes…', options: ['twice as thick', 'larger, and just as thick', 'thinner', 'no different'], answer: 1, why: 'The oil spreads until it is one layer of molecules deep. More oil covers more water.' },
      { q: 'About how many times can you halve a 28 cm strip of gold before one atom is left?', options: ['30', '1,000', '1,000,000', 'There is no end'], answer: 0, why: 'Every cut halves what is left. Thirty halvings make it a billion times shorter, and that is one gold atom.' }
    ],
    notes: '<b>Where this shows up.</b><ul><li><b>Smells</b> cross a room mostly on moving air. In perfectly still air they would take days.</li><li><b>Robert Brown (1827)</b> tested specks from pollen, then soot and dust ground from the Sphinx. All of them danced. Jean Perrin measured the dance in 1908 and settled the argument about atoms.</li><li><b>Benjamin Franklin (1774)</b> calmed half an acre of pond with a teaspoon of oil. Agnes Pockles measured such films in a kitchen tray in 1891.</li><li><b>Gold leaf</b> is beaten to about a tenth of a thousandth of a millimetre, only a few hundred atoms thick.</li></ul>' +
      '<b>Safety.</b> Bromine is poisonous. Never use it outside a fume cupboard. Hydrogen explodes: only a teacher tests it, in small amounts.<br>' +
      '<b>What the lab leaves out.</b> The time for the brown to climb is known to about 13 %. Molecules are drawn as coloured balls; atoms have no colour of their own. In the golden grain’s cube only one water molecule in a thousand is drawn. When electricity splits water, charged pieces swim between the two metal strips; the lab shows only what goes in and what comes out. Nobody can cut metal finer than a blade’s edge, so after about nine cuts the knife is a thought. After about 22 cuts the strip is shorter than the leaf is thick; only its length is followed. Franklin’s oil is worked out from his own note, half an acre from a teaspoon.' +
      '<div class="pyq"><em>Misconception to catch</em> “Heavy gases stay down”, “bubbles in boiling water are air”, “you can cut matter for ever.” Particles move by themselves; boiling leaves molecules whole; and after about thirty halvings one atom is left, which cannot be cut and still be gold.</div>'
  });

  L.models = L.models || {};
  L.models['g7a-particle-detective'] = Object.assign({}, M, { SETUPS, BASE: () => preset({}), defs: { setup, step } });
})(window.InsightLab);
