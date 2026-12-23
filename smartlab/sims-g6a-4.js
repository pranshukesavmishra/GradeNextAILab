/* ============================================================
   GRADE 6 · UNIT A · SYSTEMS AND SUBSYSTEMS
   6A-4  One Event, Four Spheres
   (A4.5 Interactions among Earth's four spheres; A4.6 Modeling an
   Earth-system event)

   Four events, each a chain of interactions computed link by link, each
   link a published model, each chain checked against a real event:
     eruption  — SO₂ to the stratosphere → a veil of droplets → less sunlight →
                 a cooler world, a shrinking ocean, soils that breathe out
                 less CO₂; ash and lahars at home. Checked against Pinatubo.
     hurricane — warm sea → the strongest wind it can power → the storm tide
                 on the shelf → floods; marshes take the edge off; slow
                 storms drown the land in rain. Checked against Katrina,
                 Camille, Ike and Andrew.
     wildfire  — heat, dry air and wind → fire danger → a fire that runs with
                 the wind and up the slopes, into the crowns → bare soil → the
                 next storm runs off. Checked against Black Saturday and the
                 NRCS runoff tables.
     drought   — less rain, more evaporation → dry soil, thin crops → wells
                 pumping the aquifer down → the land sinks, for good.
                 Checked against Fresno's evaporation and the San Joaquin
                 Valley's subsidence.
   The landscapes are blocks cut open to show the ground underneath.
   Registration and every model load without a page (the tests run them in a
   bare VM); only the drawing uses window.TERRAIN, EARTH, GEO and KITMS.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
  const kit = () => window.KITMS, TR = () => window.TERRAIN, GE = () => window.GEO;

  /* ============================================================
     EVENT 1 — A VOLCANO ERUPTS (geosphere → atmosphere → hydrosphere, biosphere)
     SO₂ blasted into the stratosphere becomes sulfuric-acid droplets in about
     a month and falls out over about a year. The droplets' optical depth
     reflects sunlight (−25 W/m² per unit optical depth, Hansen et al.); a
     two-layer ocean (Geoffroy et al. 2013, the CMIP5 models' mean) cools and
     recovers; the ocean shrinks as it cools (0.12 m per 10²⁴ J); cooler soils
     breathe out less CO₂ (Q10 = 2 on 110 GtC a year of respiration).
     ============================================================ */
  const TROPO = 16;                                              // km: the tropopause over the tropics
  function stratFrac(plumeKm) { return clamp((plumeKm - (TROPO - 2)) / 4, 0, 1); }
  /* the eruption column's height from how fast magma erupts (Mastin et al. 2009: H = 2.00 V^0.241, V in m³/s DRE) */
  const plumeHeight = vdre => 2.00 * Math.pow(vdre, 0.241);
  function eruptionRun(o) {
    const M = o.so2 * stratFrac(o.plume), trop = Math.abs(o.lat) < 25;
    const tauC = 35 / 365, tauR = trop ? 1.0 : 0.7, conv = (98 / 64) / 0.75, kAOD = 0.0060, Fper = -25;
    const C = 7.3, CD = 106, lam = 1.13, gam = 0.73, RESP = 110, Q10 = 2;
    let S = M, A = 0, T = 0, TD = 0, H = 0, cumC = 0, t = 0;
    const dt = 1 / 365, rows = [];
    const years = o.years || 6;
    for (let k = 0; k <= 365 * years; k++) {
      const Aeff = A <= 30 ? A : 30 * Math.pow(A / 30, 2 / 3);   // big eruptions grow bigger, less reflective droplets
      const cover = trop ? 1 - 0.65 * Math.exp(-t / 0.3) : 0.5;  // the veil spreads from its latitude band
      const aod = kAOD * Aeff * cover, F = Fper * aod;
      const dR = RESP * (Math.pow(Q10, T / 10) - 1);
      if (k % 15 === 0) rows.push({ t, aod, F, T, TD, sl: H * 0.12e-24 * 0.9 * 1000, dR, dCO2: cumC / 2.124, rain: 3 * T, so2: S, aer: A });
      S += (-S / tauC) * dt; A += (S / tauC * conv - A / tauR) * dt;
      T += (F - lam * T - gam * (T - TD)) / C * dt; TD += gam * (T - TD) / CD * dt;
      H += (F - lam * T) * 5.1e14 * 3.156e7 * dt;
      cumC += dR * dt; t += dt;
    }
    return rows;
  }
  const peakOf = (rows, k) => rows.reduce((m, r) => r[k] < m[k] ? r : m, rows[0]);
  /* ash on the ground: thinning exponentially with distance (Pyle 1989), scaled with the eruption */
  const ashAt = (so2, rKm, down) => 0.6 * Math.pow(so2 / 17, 0.7) * Math.exp(-rKm / (12 * (down ? 1.6 : 0.7)));
  const ERUPTIONS = [                                            // SO₂ to the stratosphere (Mt) and the observed global cooling (°C)
    { name: 'Agung 1963', so2: 7, lat: -8, cool: [0.1, 0.3] },
    { name: 'El Chichón 1982', so2: 7, lat: 17, cool: [0.1, 0.3] },
    { name: 'Pinatubo 1991', so2: 17, lat: 15, cool: [0.3, 0.5] },
    { name: 'Krakatau 1883', so2: 30, lat: -6, cool: [0.3, 0.6] },
    { name: 'Tambora 1815', so2: 60, lat: -8, cool: [0.4, 1.0] }
  ];

  /* ============================================================
     EVENT 2 — A HURRICANE MAKES LANDFALL (hydrosphere → atmosphere → hydrosphere, geosphere, biosphere)
     Warm sea water sets the strongest wind a storm can reach (DeMaria &
     Kaplan 1994); the wind sets the central pressure (Atkinson & Holliday
     1977) and a Holland (1980) wind field. The storm surge is the
     bathystrophic storm tide (Freeman et al. 1957; Bodine 1971): wind stress
     and the Coriolis force on the alongshore current it drives pile water
     against the coast across the shelf, plus 1 cm for every hPa of low
     pressure and the breaking waves' setup. Marshes take ~7 cm off the surge
     per km (USACE); rain totals follow the Kraft rule, ×7 % per °C.
     ============================================================ */
  const PN = 1010, RHOA = 1.15, RHOW = 1025, G = 9.81, OMEGA = 7.292e-5;
  const mpi = sst => 28.2 + 55.8 * Math.exp(0.1813 * (sst - 30));          // m/s, 1-min sustained
  const pcOf = v => PN - Math.pow(v * 1.944 / 6.7, 1 / 0.644);              // hPa
  const catOf = v => v >= 70 ? 5 : v >= 58 ? 4 : v >= 50 ? 3 : v >= 43 ? 2 : v >= 33 ? 1 : 0;   // Saffir–Simpson, m/s
  const cdSea = V => Math.min(2.5e-3, (0.8 + 0.065 * V) * 1e-3);
  function hollandOf(Pc, Rmax, B) {
    const dP = (PN - Pc) * 100;
    return r => { const x = Math.pow(Rmax / Math.max(r, 0.5), B); return { P: Pc + (PN - Pc) * Math.exp(-x), V: Math.sqrt(B * dP / RHOA * x * Math.exp(-x)) }; };
  }
  const SHELVES = { wide: { L: 120, edge: 60, p: 2 }, narrow: { L: 15, edge: 60, p: 1 } };
  /* a shelf L km wide, 15 to 120: at the two ends it is exactly the narrow and the wide shelf above */
  const shelfOf = s => typeof s === 'number' ? { L: s, edge: 60, p: 1 + clamp((s - 15) / 105, 0, 1) } : SHELVES[s];
  /* the storm tide along a line out from the coast, Rmax to the right of the track, as the eye comes in */
  function stormTide(o) {
    const sh = shelfOf(o.shelf), L = sh.L * 1000, N = 80, dx = L / N, h0 = 2;
    const f = 2 * OMEGA * Math.sin(29 * Math.PI / 180), Cb = 0.0025, W = hollandOf(o.Pc, o.Rmax, 1.3), U = o.U;
    const x = [], h = [], Q = new Float64Array(N);
    for (let i = 0; i < N; i++) { x.push((i + 0.5) * dx); h.push(h0 + (sh.edge - h0) * Math.pow((i + 0.5) / N, sh.p)); }
    const yT = o.Rmax * 1000, wave = 0.1 * 0.2 * o.V;               // wave setup: a tenth of the waves' height, ≈ 0.2 V
    const hist = [], dt = 150, t0 = -24 * 3600, t1 = 8 * 3600;
    let best = { eta: -1 }, prof = null;
    for (let t = t0; t <= t1; t += dt) {
      const xc = -U * t, eta = new Float64Array(N);
      let e = 0;
      for (let i = N - 1; i >= 0; i--) {
        const rx = x[i] - xc, ry = yT, rr = Math.hypot(rx, ry), w = W(rr / 1000), V10 = w.V * 0.8;
        const ex = -ry / rr, ey = rx / rr, ix = -rx / rr, iy = -ry / rr, a = 0.35;
        const ux = V10 * (Math.cos(a) * ex + Math.sin(a) * ix), uy = V10 * (Math.cos(a) * ey + Math.sin(a) * iy);
        const s = RHOA * cdSea(V10) * V10, D = Math.max(0.5, h[i] + e);
        Q[i] += dt * (s * uy / RHOW - Cb * Math.abs(Q[i]) * Q[i] / (D * D));
        e -= (s * ux / RHOW + f * Q[i]) / (G * D) * dx; eta[i] = e;
      }
      const pc = W(Math.hypot(xc, yT) / 1000).P, ib = (PN - pc) * 100 / (RHOW * G);
      const near = Math.max(0, 1 - Math.hypot(xc, yT) / (4 * o.Rmax * 1000));
      const tot = e + ib + wave * near;
      if ((t - t0) % 1800 < dt) hist.push({ t: t / 3600, eta: tot, setup: e, ib, wave: wave * near });
      if (tot > best.eta) { best = { eta: tot, setup: e, ib, wave: wave * near, t: t / 3600 }; prof = Array.from(eta).map((v, i) => [x[i] / 1000, v + ib]); }
    }
    return { best, hist, prof, h };
  }
  /* below 26 °C storms seldom grow strong: from 26 down to 25 °C the wind falls steadily to a weak storm's 32 m/s, with no cliff */
  const windOf = sst => sst >= 26 ? mpi(sst) : Math.min(mpi(sst), 32 + (mpi(26) - 32) * clamp(sst - 25, 0, 1));
  function hurricaneRun(p) {
    const V = windOf(p.sst), Pc = pcOf(V);
    const tide = stormTide({ Pc, Rmax: p.rmax, U: p.speed, V, shelf: p.shelf });
    const atCoast = tide.best.eta, atTown = Math.max(0, atCoast - 0.07 * p.marsh);
    const rain = 2540 / (p.speed * 1.944) * Math.pow(1.07, p.sst - 28.5);    // Kraft: inches = 100 / forward speed (kt)
    return { V, Pc, cat: catOf(V), tide, atCoast, atTown, flood: Math.max(0, atTown - TOWN_Z), rain, overwash: atCoast > DUNE_Z };
  }
  const TOWN_Z = 3, DUNE_Z = 4;                                    // m above mean sea level
  const HURRICANES = [                                             // landfall pressure (hPa), Rmax (km), forward speed (m/s), shelf, peak surge measured (m)
    { name: 'Katrina 2005', Pc: 928, Rmax: 55, U: 6, shelf: 'wide', obs: [7.3, 8.5] },
    { name: 'Camille 1969', Pc: 909, Rmax: 18, U: 7, shelf: 'wide', obs: [6.9, 7.5] },
    { name: 'Ike 2008', Pc: 952, Rmax: 80, U: 5, shelf: 'wide', obs: [4.6, 6.1] },
    { name: 'Andrew 1992 (open coast)', Pc: 922, Rmax: 18, U: 8, shelf: 'narrow', obs: [1.5, 3.0] }
  ];

  /* ============================================================
     EVENT 3 — A WILDFIRE (atmosphere → biosphere → geosphere, hydrosphere)
     Fire weather is the McArthur forest fire danger index (Noble et al.
     1980). The fire spreads over the ground by minimum travel time with
     Rothermel's (1972) wind and slope factors for timber litter; above Van
     Wagner's (1977) intensity threshold it climbs into the crowns and runs
     3.34 times faster (Rothermel 1991). Byram's intensity and flame length.
     After it: bare, water-repellent soil — the NRCS curve number rises from
     55 to 85 — so a storm runs off instead of soaking in.
     ============================================================ */
  const ffdi = (T, RH, V, DF) => 2 * Math.exp(-0.45 + 0.987 * Math.log(Math.max(0.1, DF)) - 0.0345 * RH + 0.0338 * T + 0.0234 * V);
  const dangerOf = F => F >= 100 ? 'catastrophic' : F >= 75 ? 'extreme' : F >= 50 ? 'severe' : F >= 25 ? 'very high' : F >= 12 ? 'high' : 'low to moderate';
  const fuelMoisture = (T, H) => Math.max(1.5, 5.658 + 0.04651 * H + 0.0003151 * H * H * H / T - 0.1854 * Math.pow(T, 0.77));
  const etaM = m => { const r = Math.min(1, m / 25); return Math.max(0, 1 - 2.59 * r + 5.11 * r * r - 3.52 * r * r * r); };
  const RC = (() => { const sig = 1500; return { C: 7.47 * Math.exp(-0.133 * Math.pow(sig, 0.55)), B: 0.02526 * Math.pow(sig, 0.54), E: 0.715 * Math.exp(-3.59e-4 * sig) }; })();
  const phiWind = kmh => RC.C * Math.pow(kmh * 0.4 * 1000 / 60 * 3.281, RC.B) * Math.pow(0.5, -RC.E);
  const phiSlope = tanT => 5.275 * Math.pow(0.012, -0.3) * tanT * tanT;
  const FIRE = { R0: 0.4, fuel: 1.2, crownBase: 4, foliarMC: 100, heat: 18000 };   // m/min, kg/m² burned, m, %, kJ/kg
  const crownThreshold = () => Math.pow(0.010 * FIRE.crownBase * (460 + 25.9 * FIRE.foliarMC), 1.5);   // kW/m (Van Wagner 1977)
  /* head-fire speed (m/min) along a direction with this wind component and upslope */
  function headRos(p, windAlong, tanUp) {
    const base = FIRE.R0 * etaM(fuelMoisture(p.temp, p.rh)) * (0.4 + 0.6 * p.dry / 10);
    return base * (1 + phiWind(Math.max(0, windAlong)) + (tanUp > 0 ? phiSlope(tanUp) : 0));
  }
  const byram = rosMmin => FIRE.heat * FIRE.fuel * rosMmin / 60;                  // kW/m
  const flameLength = I => 0.0775 * Math.pow(I, 0.46);                             // m
  const scsRunoff = (Pmm, CN) => { const S = 25400 / CN - 254, Ia = 0.2 * S; return Pmm <= Ia ? 0 : (Pmm - Ia) * (Pmm - Ia) / (Pmm - Ia + S); };
  const CN_FOREST = 55, CN_BURNED = 85;

  /* ============================================================
     EVENT 4 — A DROUGHT (atmosphere → hydrosphere → biosphere, geosphere)
     A farming valley on Fresno's climate normals. Evaporation demand by
     Hargreaves (1985); the wild land's soil is a 150 mm bucket and its
     plants grow as Lieth's Montreal model says for the water they use;
     the farm's canal water comes from mountain snow and falls as the square
     of the rain; wells make up the rest. Pumping beyond what recharge
     replaces lowers the aquifer (effective storage 0.08), and every new low
     squeezes the clay: 1 m of sinking per 15 m of head, the San Joaquin
     Valley's own ratio (Poland et al. 1975).
     ============================================================ */
  const FRESNO = { P: [55, 52, 48, 25, 11, 5, 1, 1, 5, 17, 29, 45], T: [8.0, 10.6, 13.3, 16.3, 20.8, 24.9, 28.1, 27.4, 24.3, 18.7, 12.1, 7.6],
    TR: [9.5, 11, 13, 15, 16.5, 17.5, 18, 18, 17.5, 16, 12, 9], KC: [0.4, 0.4, 0.6, 0.9, 1.05, 1.1, 1.1, 1.05, 0.9, 0.6, 0.4, 0.4], lat: 36.8 };
  const MDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], MJ = [15, 46, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349];
  function raOf(m, lat) {                                          // extraterrestrial radiation, mm/day equivalent (FAO-56)
    const J = MJ[m], phi = lat * Math.PI / 180, dr = 1 + 0.033 * Math.cos(2 * Math.PI * J / 365), d = 0.409 * Math.sin(2 * Math.PI * J / 365 - 1.39);
    const ws = Math.acos(-Math.tan(phi) * Math.tan(d));
    return 0.408 * 24 * 60 / Math.PI * 0.0820 * dr * (ws * Math.sin(phi) * Math.sin(d) + Math.cos(phi) * Math.cos(d) * Math.sin(ws));
  }
  const et0Month = (m, dT) => 0.0023 * raOf(m, FRESNO.lat) * (FRESNO.T[m] + dT + 17.8) * Math.sqrt(FRESNO.TR[m]) * MDAYS[m];
  const montreal = aet => Math.max(0, 3000 * (1 - Math.exp(-0.0009695 * (aet - 20))));
  const BUCKET = 150, SY = 0.08, SUB_RATIO = 1 / 15;
  function droughtRun(p) {
    const yrs = 10, first = 2, rows = [];
    let W = 60, head = 0, low = 0, sub = 0;
    for (let y = 0; y < yrs; y++) {
      for (let m = 0; m < 12; m++) {
        const dr = y >= first && y < first + p.years, rf = dr ? p.rain / 100 : 1, dT = dr ? p.warm : 0;
        const P = FRESNO.P[m] * rf, e0 = et0Month(m, dT);
        const aet = Math.min(W + P, e0 * Math.min(1, (W + P) / (0.5 * BUCKET)));
        W = Math.min(BUCKET, W + P - aet);
        const need = Math.max(0, FRESNO.KC[m] * e0 - 0.7 * P), canal = 0.6 * need * rf * rf, wells = 0.4 * need;
        const extra = (need - canal - wells) * (p.pump === true ? 1 : +p.pump || 0), got = canal + wells + extra;
        head -= extra / 1000 / SY;
        if (!dr && head < 0) head = Math.min(0, head + 2 / 12 * 0.5);          // the aquifer refills slowly after
        if (head < low) { sub += (low - head) * SUB_RATIO; low = head; }
        rows.push({ t: y + (m + 0.5) / 12, dr, P, e0, aet, W, need, got, extra, head, sub, npp: montreal(aet * 12), crop: need > 0 ? got / need : 1 });
      }
    }
    return rows;
  }
  const yearOf = (rows, y) => { const r = rows.filter(q => Math.floor(q.t) === y); const s = k => r.reduce((a, q) => a + q[k], 0); return { P: s('P'), e0: s('e0'), aet: s('aet'), need: s('need'), got: s('got'), extra: s('extra'), head: r[11].head, sub: r[11].sub }; };

  /* ============================================================
     THE LAB
     ============================================================ */
  const SETUPS = [
    { value: 'eruption', label: 'A volcano erupts', teaches: ['A4.5', 'A4.6'] },
    { value: 'hurricane', label: 'A hurricane comes ashore', teaches: ['A4.5', 'A4.6'] },
    { value: 'wildfire', label: 'A wildfire, and the rain after it', teaches: ['A4.5', 'A4.6'] },
    { value: 'drought', label: 'A drought in a farming valley', teaches: ['A4.5', 'A4.6'] }
  ];
  const is = v => S => S.p.setup === v;
  const BASE = {
    setup: 'eruption',
    so2: 51, plume: 12, band: 'tropics',
    sst: 28.5, rmax: 40, speed: 5, shelf: 90, marsh: 0,
    temp: 35, rh: 15, wind: 30, dry: 9, windFrom: 'west', ignite: 'west', storm: 50, line: 2, day: 'hot',
    rain: 55, warm: 1, years: 4, pump: 0.75
  };
  function preset(o) { return Object.assign({}, BASE, o); }
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function hash2(i, j, s) { const v = Math.sin(i * 127.1 + j * 311.7 + (s || 0) * 74.7) * 43758.5453; return v - Math.floor(v); }
  function vnoise(x, y, s) {                                     // smooth value noise for the landscapes
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    return hash2(i, j, s) * (1 - a) * (1 - b) + hash2(i + 1, j, s) * a * (1 - b) + hash2(i, j + 1, s) * (1 - a) * b + hash2(i + 1, j + 1, s) * a * b;
  }

  /* ---------------- the eruption: the world over six years ---------------- */
  const ER_YEARS = 6;
  const bandLat = p => p.band === 'tropics' ? 15 : 60;
  function eruptionOf(S) {
    const p = S.p, key = [p.so2, p.plume, p.band].join('|');
    if (S._er && S._er.key === key) return S._er;
    const rows = eruptionRun({ so2: p.so2, plume: p.plume, lat: bandLat(p), years: ER_YEARS });
    const pk = peakOf(rows, 'T'), y2 = rows.filter(r => r.t >= 0.5 && r.t < 1.5);
    S._er = { key, rows, peak: pk, co2: y2.reduce((s, r) => s + r.dR, 0) / y2.length / 2.124, sl: peakOf(rows, 'sl').sl };
    return S._er;
  }
  const erAt = (E, t) => { const i = clamp(Math.floor(t / (15 / 365)), 0, E.rows.length - 2), a = E.rows[i], b = E.rows[i + 1], f = clamp((t - a.t) / (b.t - a.t), 0, 1); const o = {}; for (const k in a) o[k] = a[k] + (b[k] - a[k]) * f; return o; };
  /* the eruption's clock: the first days slowly, so the column can be watched, then a month a second */
  const erRate = t => 0.0022 + (1 / 12 - 0.0022) * smooth(0.03, 0.10, t);

  /* ---------------- the hurricane ---------------- */
  const HU_T0 = -24, HU_T1 = 8;
  function hurricaneOf(S) {
    const p = S.p, key = [p.sst, p.rmax, p.speed, p.shelf].join('|');
    if (S._hu && S._hu.key === key) return S._hu;
    S._hu = Object.assign({ key }, hurricaneRun({ sst: p.sst, rmax: p.rmax, speed: p.speed, shelf: p.shelf, marsh: 0 }));
    return S._hu;
  }
  const huAt = (Hh, t) => { const h = Hh.tide.hist; let i = 0; while (i < h.length - 2 && h[i + 1].t < t) i++; const a = h[i], b = h[i + 1], f = clamp((t - a.t) / (b.t - a.t), 0, 1); return a.eta + (b.eta - a.eta) * f; };
  const MARSH_LOSS = 0.07;                                       // m of surge lost per km of marsh (USACE)
  const townLevel = (eta, p) => Math.max(0, eta - MARSH_LOSS * p.marsh);

  /* ---------------- the wildfire: the landscape and the fire's arrival times ---------------- */
  const WF = { size: 8, n: 56, zBase: -0.55 };
  const wfHeight = (x, y) => 0.20 + 0.95 * smooth(0.5, 3.6, Math.abs(y + 0.25 * Math.sin(x * 0.6))) + 0.10 * vnoise(x * 0.9 + 3, y * 0.9 + 7, 1) - 0.06 * Math.exp(-Math.pow((y + 0.25 * Math.sin(x * 0.6)) / 0.18, 2));
  const wfCreek = (x, y) => Math.abs(y + 0.25 * Math.sin(x * 0.6)) < 0.09;
  const wfTown = (x, y) => x > 2.3 && x < 3.8 && Math.abs(y - 0.55) < 0.55;
  const IGNITE = { west: [-3.4, -0.3], slope: [-2.2, 1.5], ridge: [-1.2, -3.3] };
  const WIND_TO = { west: [1, 0], east: [-1, 0], south: [0, 1] };   // the wind blows from … toward …
  /* minimum travel time over the grid: each step between cells takes distance ÷ the fire's speed along it
     (Rothermel's wind and slope factors; backing and flanking fire at the no-wind rate; crowning above
     Van Wagner's threshold) */
  function fireOf(S) {
    const p = S.p, key = [p.temp, p.rh, p.wind, p.dry, p.windFrom, p.ignite, p.line].join('|');
    if (S._fire && S._fire.key === key) return S._fire;
    const n = WF.n, d = WF.size / n, N = n * n, x0 = -WF.size / 2;
    const zc = new Float32Array(N), kind = new Uint8Array(N);    // 0 forest, 1 grass, 2 town, 3 water
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = x0 + (i + 0.5) * d, y = x0 + (j + 0.5) * d, k = j * n + i;
      zc[k] = wfHeight(x, y);
      kind[k] = wfCreek(x, y) ? 3 : wfTown(x, y) ? 2 : zc[k] < 0.32 ? 1 : 0;
    }
    const T = new Float64Array(N).fill(Infinity), I = new Float64Array(N), crown = new Uint8Array(N), W = WIND_TO[p.windFrom], thr = crownThreshold();
    const [gx, gy] = IGNITE[p.ignite], si = clamp(Math.floor((gx - x0) / d), 0, n - 1), sj = clamp(Math.floor((gy - x0) / d), 0, n - 1);
    T[sj * n + si] = 0;
    const heap = [[0, sj * n + si]];
    const push = (t, k) => { heap.push([t, k]); let c = heap.length - 1; while (c > 0) { const pp = (c - 1) >> 1; if (heap[pp][0] <= heap[c][0]) break; [heap[pp], heap[c]] = [heap[c], heap[pp]]; c = pp; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let c = 0; for (;;) { const l = 2 * c + 1, r = l + 1; let m = c; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } } return top; };
    // the firebreak: bulldozers cut it from the south edge northward, two cells wide so that no slanting step jumps it. Fire stops
    // at a stretch that is already cut, and passes one that is not cut yet
    const lineI = p.line == null ? -9 : clamp(Math.floor((p.line - x0) / d), 0, n - 2), cutAt = j => (j + 0.5) * d / DOZER;
    const NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [2, 1], [1, 2], [-1, 2], [-2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1]];
    const done = new Uint8Array(N);
    while (heap.length) {
      const [t, k] = pop();
      if (done[k]) continue; done[k] = 1;
      const i = k % n, j = (k - i) / n;
      for (const [di, dj] of NB) {
        const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= n || jj >= n) continue;
        const k2 = jj * n + ii; if (done[k2] || kind[k2] === 3) continue;
        const L = Math.hypot(di, dj) * d, ux = di / Math.hypot(di, dj), uy = dj / Math.hypot(di, dj);
        const along = p.wind * (ux * W[0] + uy * W[1]), tanUp = (zc[k2] - zc[k]) / L;
        let r = headRos(p, along, tanUp);                                     // m/min
        if (kind[k2] === 1) r *= 1.8;                                         // grass burns faster, with less fuel
        if (kind[k2] === 2) r *= 0.5;                                         // gardens and roads slow it
        const Ib = byram(r) * (kind[k2] === 1 ? 0.35 : 1);
        if (kind[k2] === 0 && Ib > thr) { r *= 3.34; crown[k2] = 1; }        // it climbs into the crowns
        const tt = t + L * 1000 / r / 60;                                     // hours
        if ((ii === lineI || ii === lineI + 1) && tt >= cutAt(jj)) continue;
        if (tt < T[k2]) { T[k2] = tt; I[k2] = kind[k2] === 0 && crown[k2] ? byram(r / 3.34) * 3.34 : Ib; push(tt, k2); }
      }
    }
    S._fire = { key, T, I, crown, kind, zc, n, d };
    return S._fire;
  }
  const DOZER = 2;                                                // km of line cut in an hour, in this lab
  const FIRE_H = 10, BURN_H = 0.7;
  const burnedHa = (Fi, t) => { let c = 0; for (let k = 0; k < Fi.T.length; k++) if (Fi.T[k] <= t) c++; return c * Fi.d * Fi.d * 100; };
  /* the wildfire's clock: ten hours of fire in 11 s, then the storm in 6 s */
  function wfPhase(tw) { return tw < WF_FIRE ? { phase: 'fire', h: tw / WF_FIRE * FIRE_H } : tw < WF_FIRE + WF_RAIN ? { phase: 'storm', h: FIRE_H, s: (tw - WF_FIRE) / WF_RAIN } : { phase: 'end', h: FIRE_H, s: 1 }; }

  /* ---------------- the drought ---------------- */
  function droughtOf(S) {
    const p = S.p, key = [p.rain, p.warm, p.years, p.pump].join('|');
    if (S._dr && S._dr.key === key) return S._dr;
    const rows = droughtRun({ rain: p.rain, warm: p.warm, years: p.years, pump: p.pump });
    S._dr = { key, rows, years: Array.from({ length: 10 }, (_, y) => yearOf(rows, y)) };
    return S._dr;
  }
  const drAt = (D, t) => D.rows[clamp(Math.floor(t * 12), 0, D.rows.length - 1)];

  /* ---------------- set up and step ---------------- */
  const HOMES = {
    eruption: { theta: -2.05, phi: 0.36, dist: 84, target: [0, 0, 3], fov: 0.66, min: 25, max: 200 },
    hurricane: { theta: -2.45, phi: 0.36, dist: 80, target: [-2, 0, 0], fov: 0.66, min: 25, max: 200 },
    wildfire: { theta: -1.95, phi: 0.50, dist: 17.5, target: [0, 0, 0.3], fov: 0.66, min: 5, max: 40 },
    drought: { theta: -2.1, phi: 0.36, dist: 64, target: [0, 0, -0.5], fov: 0.66, min: 20, max: 160 }
  };
  const homeFor = (su, narrow) => { const h = HOMES[su]; return narrow ? Object.assign({}, h, { dist: h.dist * 1.3 }) : h; };
  function setup(S) {
    const p = S.p, home = isNew(p) ? { theta: -1.5708, phi: 0.09, dist: 24, target: [0, 0, -2], fov: 0.55, min: 4, max: 60 } : homeFor(p.setup, !!S._narrow);
    if (!S.cam || S.camFor !== p.setup) {
      S.cam = Camera(Object.assign({}, home, { target: home.target.slice() }));
      S.cam.minDist = home.min; S.cam.maxDist = home.max; S.camFor = p.setup; S._narrowCam = !!S._narrow;
    }
    S.seed = 20260925; S.ta = 0; S.done = false; S.after = 0; S.res = null;
    S.te = 0;                                                    // eruption: years since
    S.th = HT0;                                                // hurricane: hours to landfall
    S.tw = 0;                                                    // wildfire: the scripted clock, s
    S.td = DR_T0;                                                    // drought: years
    S._block = null;
    if (p.setup === 'eruption') { eruptionOf(S); if (typeof window !== 'undefined' && window.EARTH && window.EARTH.load && !window.EARTH.ready()) window.EARTH.load(); }
    if (p.setup === 'hurricane') hurricaneOf(S);
    if (p.setup === 'wildfire') fireOf(S);
    if (p.setup === 'drought') droughtOf(S);
  }
  function step(S, dt) {
    const p = S.p;
    S.ta += dt;
    if (p.setup === 'eruption') { S.te = Math.min(ER_T, S.te + dt * ER_T / ER_S); if (S.te >= ER_T) { if (!S.done) { const V = eruptionVerdict(p), k = [p.so2, p.band].join(); if (S.erKey !== k) { S.erKey = k; S.erLog = []; } S.erLog = S.erLog.filter(q => q.h !== p.plume).concat([{ h: p.plume, T: V.a }]); } S.done = true; S.after += dt; } }
    else if (p.setup === 'hurricane') { S.th = Math.min(HT1, S.th + dt); if (S.th >= HT1) { if (!S.done) { const V = hurricaneVerdict(p), k = [p.sst, p.rmax, p.speed].join(), u = shelfKm(p); if (S.huKey !== k) { S.huKey = k; S.huLog = [{ u: STEEP, v: V.b }]; } S.huLog = S.huLog.filter(q => q.u !== u).concat([{ u, v: V.a }]); } S.done = true; S.after += dt; } }
    else if (p.setup === 'wildfire') { S.tw = Math.min(WF_END, S.tw + dt); if (S.tw >= WF_END) { if (!S.done) { const V = wfVerdict(p), k = [p.temp, p.wind, p.storm].join(); if (S.wfKey !== k) { S.wfKey = k; S.wfLog = []; } S.wfLog = S.wfLog.filter(q => q.line !== p.line).concat([{ line: p.line, ha: V.ha, pools: V.pools, pools0: V.pools0 }]); } S.done = true; S.after += dt; } }
    else { const e = dryEnd(p); if (S.td < e) S.td = Math.min(e, S.td + dt * (e - DR_T0) / 20); if (S.td >= e) { if (!S.done) { const V = droughtVerdict(p), k = [p.rain, p.warm, p.years].join(), u = pc(pumpOf(p)); if (S.drKey !== k) { S.drKey = k; S.drLog = []; } S.drLog = S.drLog.filter(q => q.u !== u).concat([{ u, sub: V.sub * 100, crop: V.crop * 100 }]); } S.done = true; S.after += dt; } }
  }

  /* ============================================================
     THE LANDSCAPES — each a block of land cut open, in km (heights exaggerated, and said so)
     ============================================================ */
  const ER = { size: 36, n: 60, zBase: -3.0, vex: 3 };
  function erHeight(x, y, collapsed) {
    const r = Math.hypot(x, y), ang = Math.atan2(y, x);
    let z = 0.14 + 0.06 * vnoise(x * 0.25 + 11, y * 0.25 + 5, 2);                 // the plain
    z += 1.55 * Math.exp(-Math.pow(r / 5.2, 1.5));                                  // the stratovolcano
    const dA = Math.abs((((ang * 7 / TAU + 0.3) % 1) + 1) % 1 - 0.5) * TAU / 7;     // to the nearest of seven valleys
    z -= 0.12 * Math.exp(-Math.pow(dA * r / 0.9, 2)) * smooth(1.5, 4, r) * (1 - smooth(11, 17, r));
    if (collapsed) z -= 0.42 * Math.exp(-Math.pow(r / 1.35, 4));                   // the summit falls into a caldera
    z -= 0.32 * smooth(-12.5, -16.5, x);                                            // the coastal plain dips under the sea
    return z * ER.vex;
  }
  const erValley = (x, y) => { const r = Math.hypot(x, y), a = Math.atan2(y, x), dA = Math.abs((((a * 7 / TAU + 0.3) % 1) + 1) % 1 - 0.5) * TAU / 7; return r > 2.2 && r < 16 && dA * r < 0.45; };
  const ASH_TO = [-0.72, -0.69];                                                    // the wind carries the ash to the south-west
  function erAsh(x, y, so2) { const r = Math.hypot(x, y), down = r > 0 && (x * ASH_TO[0] + y * ASH_TO[1]) / r > 0.5; return ashAt(so2, r, down); }
  const HU = { size: 40, n: 64, zBase: -6.8, vex: 0.25 };                          // world km per metre of height: ×250
  function huMetres(x, y, W) {
    if (x > 0) return -(1 + 19 * Math.pow(x / 20, 1.5));                            // the shelf deepens offshore
    let z;
    if (x > -0.6) z = 1.5 * (-x / 0.6) + 4 * Math.exp(-Math.pow((x + 0.35) / 0.2, 2));   // beach, then the dune
    else if (x > -(0.6 + W)) z = 0.4 + 0.25 * vnoise(x * 1.3 + 2, y * 1.3 + 9, 3) - 0.55 * Math.exp(-Math.pow(Math.sin(y * 1.9 + x * 0.7) / 0.12, 2));   // marsh and its creeks
    else z = 2.4 + 0.28 * (-(0.6 + W) - x) + 0.6 * vnoise(x * 0.4, y * 0.4, 4);       // the town's plain rises inland
    return z - 3.2 * Math.exp(-Math.pow((y - 6.5) / 0.35, 2)) * (x < -0.6 ? 1 : 0);   // a river down to the sea
  }
  const WFB = { size: WF.size, n: WF.n, zBase: WF.zBase };
  const DR = { size: 30, n: 56, zBase: -4.4, vex: 4, under: 10 };
  const WELLS = [-3, 2];
  function drHeight(x, y, sub) {
    let z = 0.07 + 0.01 * vnoise(x * 0.3 + 4, y * 0.3 + 2, 5);
    z += 1.05 * smooth(7, 15, x) * (0.85 + 0.3 * vnoise(x * 0.35, y * 0.35, 6));     // the Sierra foothills
    z -= 0.009 * Math.exp(-Math.pow((y + 8.5) / 0.5, 2)) * (1 - smooth(7, 10, x));    // the river
    z -= sub / 1000 * Math.exp(-(Math.pow(x - WELLS[0], 2) + Math.pow(y - WELLS[1], 2)) / 60);   // the bowl that pumping sinks
    return z * DR.vex;
  }
  const drCanal = (x, y) => Math.abs(x - 3.2) < 0.28 && y > -8.5;
  const drField = (x, y) => { const i = Math.floor((x + 15) / 2.2), j = Math.floor((y + 15) / 1.8); return { i, j, h: hash2(i, j, 9) }; };

  function blockOf(S) {
    const p = S.p, T = TR(), su = p.setup;
    const key = su + '|' + (su === 'eruption' ? (S.te > 0.004 ? 'caldera' : 'cone') : su === 'hurricane' ? p.marsh : su === 'drought' ? Math.round((drAt(droughtOf(S), S.td).sub) * 50) : '');
    if (S._block && S._block.key === key) return S._block.B;
    let B;
    if (su === 'eruption') B = T.block({ n: ER.n, size: ER.size, zBase: ER.zBase, height: (x, y) => erHeight(x, y, S.te > 0.004) });
    else if (su === 'hurricane') B = T.block({ n: HU.n, size: HU.size, zBase: HU.zBase, height: (x, y) => huMetres(x, y, p.marsh) * HU.vex });
    else if (su === 'wildfire') B = T.block({ n: WFB.n, size: WFB.size, zBase: WFB.zBase, height: wfHeight });
    else { const sub = drAt(droughtOf(S), S.td).sub; B = T.block({ n: DR.n, size: DR.size, zBase: DR.zBase, height: (x, y) => drHeight(x, y, sub) }); }
    S._block = { key, B };
    return B;
  }

  /* ============================================================
     THE STAGE
     ============================================================ */
  const th = g => g.theme;
  const mono = (px, w) => (w || 500) + ' ' + px + 'px "IBM Plex Mono",monospace';
  const sans = (px, w) => (w || 600) + ' ' + px + 'px "IBM Plex Sans Condensed","IBM Plex Sans",sans-serif';
  const fmtN = (v, dd) => v.toLocaleString('en', { maximumFractionDigits: dd || 0, minimumFractionDigits: dd || 0 });
  const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  function tag(ctx, x, y, text, col, o) {
    o = o || {};
    ctx.save(); ctx.font = o.font || mono(9, 600);
    const pw = ctx.measureText(text).width + 10, ph = 15, x0 = o.align === 'right' ? x - pw : o.align === 'center' ? x - pw / 2 : x;
    ctx.fillStyle = o.bg || 'rgba(6,10,20,.84)';
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x0, y - ph / 2, pw, ph, 4); else ctx.rect(x0, y - ph / 2, pw, ph); ctx.fill();
    ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(text, x0 + 5, y + 0.5);
    ctx.restore();
  }
  /* keep the block where the stage has room for it: centre at (W/2 + fx·W, H/2 + fy) */
  function placeView(S, g, fx, fy) {
    const cam = S.cam, k = cam.dist / cam._k, sx = -fx * g.w * k, sy = fy * k, h = HOMES[S.p.setup].target;
    cam.target = [h[0] + cam.r[0] * sx + cam.u[0] * sy, h[1] + cam.r[1] * sx + cam.u[1] * sy, h[2] + cam.r[2] * sx + cam.u[2] * sy];
    cam.update();
  }
  const sky = (g, top, bottom) => { const ctx = g.ctx, gr = ctx.createLinearGradient(0, 0, 0, g.h); gr.addColorStop(0, top); gr.addColorStop(1, bottom); ctx.fillStyle = gr; ctx.fillRect(0, 0, g.w, g.h); };
  const scaleNote = (g, text) => { const ctx = g.ctx; ctx.save(); ctx.font = mono(8.5); ctx.fillStyle = 'rgba(200,210,230,.75)'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText(text, g.w - 12, g.h - 8); ctx.restore(); };

  /* ---------------- eruption ---------------- */
  const VILLAGES = [[8, -6], [-7, 8], [10, 7], [-9, -9], [4, 12]];
  function drawEruption(S, g) {
    const ctx = g.ctx, cam = S.cam, p = S.p, K = kit(), T = TR(), W = g.w, H = g.h, narrow = W < K.NARROW;
    const E = eruptionOf(S), t = S.te, now = erAt(E, t), erupting = t < 0.04, fresh = t > 0.0015;
    sky(g, erupting ? '#3A3A44' : '#6E8FB8', erupting ? '#6B6360' : '#B9CFE3');
    placeView(S, g, narrow ? 0 : -0.19, narrow ? 10 : 34);
    const B = blockOf(S), rainy = (t % 1) > 0.15 && (t % 1) < 0.55, lahar = fresh ? Math.exp(-t / 2.5) : 0;
    const items = [];
    VILLAGES.forEach(([vx, vy], vi) => { for (let k = 0; k < 6; k++) { const hx = vx + (k % 3) * 0.55 - 0.5, hy = vy + Math.floor(k / 3) * 0.6; items.push({ at: [hx, hy, B.zAt(hx, hy)], draw: (c2, q) => T.house(c2, cam, [hx, hy, B.zAt(hx, hy)], 0.42, { rot: vi * 0.7, roof: fresh && erAsh(hx, hy, p.so2) > 0.02 ? '#9A9690' : '#A5452F', wall: '#E3D8C2' }) }); } });
    T.draw(ctx, cam, B, {
      cover: (i, j, x, y, z, nz) => {
        const r = Math.hypot(x, y);
        let c = r < 9.5 ? mix3([40, 86, 44], [70, 110, 60], vnoise(x * 0.8, y * 0.8, 8)) : (hash2(Math.floor(x / 1.6), Math.floor(y / 1.6), 3) > 0.5 ? [120, 150, 70] : [160, 162, 88]);
        if (erValley(x, y)) c = lahar > 0.05 && rainy ? mix3([92, 140, 170], [120, 112, 100], lahar) : fresh ? mix3([92, 140, 170], [150, 146, 138], lahar * 0.8) : [92, 140, 170];
        if (fresh) {
          const ash = erAsh(x, y, p.so2), a = clamp(Math.sqrt(ash / 0.3), 0, 0.92);
          c = mix3(c, [168, 164, 158], a);
          if (erValley(x, y) && r < 12) c = mix3(c, [206, 200, 190], 0.7 * Math.exp(-t / 3));   // pyroclastic flow deposits fill the valleys
          if (r < 1.6 && t > 0.004) c = mix3(c, [70, 60, 56], 0.6);
        }
        return c;
      },
      water: (i, j, x, y) => x < -11 ? 0 : null,
      items, deepAt: 2,
      layers: [
        { col: [150, 140, 128], pat: 'soil', top: (x, y, zs) => zs },
        { col: [120, 116, 112], pat: 'gravel', top: (x, y, zs) => zs - 0.25 },
        { col: [96, 80, 72], pat: 'rock', top: (x, y, zs) => Math.min(zs - 0.9, 0.1) }
      ],
      sea: 0
    });
    // the magma below the volcano on the cut face is not drawn: the block shows what the eruption left on the ground
    const top = [0, 0, B.zAt(0, 0) + 0.1];
    if (t < 0.05) {
      const k = 1 - smooth(0.03, 0.05, t), rise = p.plume * 0.35 * k + 0.5;                    // the column (its height to scale ÷ 3, said below)
      // the column: a dense, boiling jet of ash and gas, then the umbrella where it spreads at its own level
      T.plume(ctx, cam, top, { n: 140, rise, drift: [ASH_TO[0] * 1.5, ASH_TO[1] * 1.5], spread: 0.9, t: S.ta, speed: 0.10, r0: 0.55, grow: 2.2, alpha: 0.9 * k, col: [84, 78, 74], bend: 1.0 });
      T.plume(ctx, cam, [top[0] + ASH_TO[0] * 1.5, top[1] + ASH_TO[1] * 1.5, top[2] + rise * 0.94], { n: 90, rise: 0.5, drift: [ASH_TO[0] * 6, ASH_TO[1] * 6], spread: 16, t: S.ta, speed: 0.03, r0: 0.9, grow: 2.2, alpha: 0.7 * k, col: [128, 122, 116], bend: 1 });
      const qt = cam.project([top[0], top[1], top[2] + rise]);
      if (qt.ok && k > 0.2) tag(ctx, qt.x + 14, Math.max(K.HDR + 12, qt.y), 'column ' + p.plume.toFixed(0) + ' km high (drawn at a third)', '#E8E2D8');
    }
    // the world, months later: the veil on the globe
    const at = K.cardSlot(g, S, 'the world, months later', Math.min(250, W * 0.27), { x: W - Math.min(250, W * 0.27) - 10, y: K.HDR + 4 });
    if (at) {                                                   // on a phone the open card must fit under the chips
      const w = narrow ? Math.min(at.w, (H - at.y - 80) / 0.86) : at.w;   // and end above the stage hint
      worldCard(g, S, narrow ? (W - w) / 2 : at.x, at.y, w, E, now);
    }
    const land = cascadeSlot(g, S);
    if (land) cascade(g, S, land.x, land.y, land.w, land.h, erLinks(S, E, now));
    const cool = now.T;
    K.header(g, t < 0.035 ? 'Eruption: ' + p.so2.toFixed(0) + ' Mt of SO₂ blasted ' + p.plume.toFixed(0) + ' km up' + (stratFrac(p.plume) > 0 ? ', into the stratosphere' : ' — but not above the weather') :
      yearSay(t) + ' after the eruption: ' + (Math.abs(cool) < 0.005 ? (E.peak.T < -0.005 ? (now.aod > 0.005 ? 'less sunlight already — but the ocean is slow to cool' : 'the veil is still forming — no cooling yet') : 'the world is no cooler') : 'the world is ' + Math.abs(cool).toFixed(2) + ' °C ' + (cool < 0 ? 'cooler' : 'warmer')) + (t > 0.3 ? ' — the coldest will be ' + Math.abs(E.peak.T).toFixed(2) + ' °C' : ''),
      'the veil’s optical depth ' + now.aod.toFixed(3) + ' · sunlight blocked ' + Math.abs(now.F).toFixed(2) + ' W/m² · sea level ' + now.sl.toFixed(1) + ' mm · soils breathe out ' + Math.abs(now.dR).toFixed(1) + ' GtC a year less',
      (p.band === 'tropics' ? 'a tropical volcano: the veil spreads over both hemispheres' : 'a high-latitude volcano: the veil stays in one hemisphere') + ' · land heights drawn ×3');
  }
  const yearSay = t => t < 1 / 12 ? Math.round(t * 365) + ' days' : t < 2 ? Math.round(t * 12) + ' months' : t.toFixed(1) + ' years';
  /* a small globe with the veil of droplets spreading from the volcano's latitude */
  function worldCard(g, S, x, y, w, E, now) {
    const ctx = g.ctx, K = kit(), T = th(g), p = S.p, h = w * 0.86 + 30;
    K.card(ctx, x, y, w, h);
    ctx.save(); ctx.font = mono(10, 600); ctx.fillStyle = T.accent; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('The veil, and the world cooling', x + 10, y + 8); ctx.restore();
    if (!window.EARTH) return;
    if (!EARTH.ready()) { EARTH.load(); return; }
    if (!S.camG) S.camG = Camera({ theta: -1.2, phi: 0.2, dist: 3.9, target: [0, 0, 0], fov: 0.62 });
    S.camG.setViewport(g.w, g.h);
    S.camG.dist = S.camG._k / (0.40 * (w - 30)); S.camG.update();
    const t = S.te, lat0 = bandLat(p), spread = p.band === 'tropics' ? 18 + 72 * (1 - Math.exp(-t / 0.35)) : 12 + 40 * (1 - Math.exp(-t / 0.3));
    const aod = now.aod;
    ctx.save(); ctx.translate(x + w / 2 - g.w / 2, y + 24 + (h - 24) / 2 - g.h / 2);
    EARTH.draw(ctx, S.camG, [0, 0, 0], 1, { spin: -2.2 + S.ta * 0.05, sun: [-0.4, -0.8, 0.45], ambient: 0.1, budget: 60000,
      overlay: (la, lo) => {
        const inBand = p.band === 'tropics' ? Math.abs(la) < spread : Math.abs(la - lat0) < spread;
        if (!inBand || aod <= 0.002) return null;
        return [236, 232, 226, clamp(aod * 4.2, 0, 0.72)];
      } });
    ctx.restore();
    tag(ctx, x + 10, y + h - 14, 'optical depth ' + now.aod.toFixed(3) + ' · ' + (Math.abs(now.T) < 0.005 ? '0.00' : now.T.toFixed(2)) + ' °C', '#E8E2D8');
  }

  /* ---------------- hurricane ---------------- */
  function drawHurricane(S, g) {
    const ctx = g.ctx, cam = S.cam, p = S.p, K = kit(), T = TR(), W = g.w, H = g.h, narrow = W < K.NARROW;
    const Hh = hurricaneOf(S), t = S.th, eta = huAt(Hh, t), U = p.speed * 3.6, eyeKm = -t * U;          // km offshore (negative after landfall)
    const rEye = Math.hypot(Math.max(0, eyeKm), p.rmax), W1 = hollandOf(Hh.Pc, p.rmax, 1.3)(Math.hypot(eyeKm, p.rmax)).V * 0.8;
    const dark = clamp(1 - (Math.hypot(eyeKm, p.rmax) - p.rmax) / 350, 0, 1), inEye = Math.hypot(eyeKm, 0) < p.rmax * 0.4 && Math.abs(eyeKm) < p.rmax * 0.4;
    sky(g, GE() ? GE().css(mix3([110, 150, 200], [48, 54, 66], dark * (inEye ? 0.3 : 1))) : '#556', GE() ? GE().css(mix3([186, 210, 232], [92, 98, 108], dark * (inEye ? 0.3 : 1))) : '#889');
    placeView(S, g, narrow ? 0 : -0.19, narrow ? 10 : 26);
    const B = blockOf(S), x0 = -(0.6 + p.marsh), town = townLevel(eta, p);
    // the water level over each place: the storm tide over the sea, the surge weakening across the marsh on land
    const prof = Hh.tide.prof, peak = Hh.tide.best.eta, scale = peak > 0 ? eta / peak : 0;
    const seaAt = x => { if (!prof) return eta; const i = clamp(Math.round(x / (SHELVES[p.shelf].L) * prof.length), 0, prof.length - 1); return prof[i][1] * scale + Hh.tide.best.wave * scale; };
    const levelAt = x => x >= 0 ? seaAt(x) : x > -0.6 ? eta : x > x0 ? Math.max(0, eta - MARSH_LOSS * (-0.6 - x)) : town - 0.02 * (x0 - x);
    const items = [];
    for (let k = 0; k < 28; k++) {                                // the town's houses
      const hx = x0 - 1.4 - (k % 7) * 1.25, hy = -9 + Math.floor(k / 7) * 3.6 + (k % 2) * 0.6;
      const zg = huMetres(hx, hy, p.marsh), flooded = levelAt(hx) > zg + 0.3;
      items.push({ at: [hx, hy, zg * HU.vex], draw: () => T.house(ctx, cam, [hx, hy, zg * HU.vex], 0.7, { rot: 0.1, flooded, roof: k % 3 ? '#A5452F' : '#5D6B7C' }) });
    }
    const bend = clamp(W1 / 60, 0, 1);
    for (let k = 0; k < 40; k++) {                                // trees along the town, bending in the wind
      const tx = x0 - 0.6 - (k % 10) * 1.6, ty = -13 + Math.floor(k / 10) * 7.2 + 1.1 * Math.sin(k), zg = huMetres(tx, ty, p.marsh) * HU.vex;
      items.push({ at: [tx, ty, zg], draw: (c2, q) => { c2.save(); c2.translate(q.x, q.y); c2.rotate(bend * 0.5 * Math.sin(S.ta * 3 + k) * 0.3 + bend * 0.35); T.tree(c2, 0, 0, 0.9 * q.s, { kind: 'broad', seed: k }); c2.restore(); } });
    }
    T.draw(ctx, cam, B, {
      cover: (i, j, x, y, z) => {
        const zm = z / HU.vex;
        if (x > -0.6 && x < 0 && zm > 0) return [224, 210, 170];                                     // sand
        if (x <= -0.6 && x > x0) return mix3([112, 124, 70], [150, 150, 90], vnoise(x * 2, y * 2, 7));   // marsh grass
        return mix3([96, 132, 72], [128, 150, 84], vnoise(x * 0.6, y * 0.6, 8));
      },
      water: (i, j, x, y) => levelAt(x) * HU.vex,
      waterCol: dep => mix3([96, 168, 170], [26, 70, 110], clamp(dep / 3, 0, 1)), deepAt: 3,
      items,
      layers: [
        { col: [196, 178, 140], pat: 'soil', top: (x, y, zs) => zs },
        { col: [176, 160, 120], pat: 'gravel', top: (x, y, zs) => zs - 1.2 },
        { col: [120, 110, 100], pat: 'clay', top: (x, y, zs) => zs - 3.4 }
      ],
      sea: Math.max(0, seaAt(HU.size / 2)) * HU.vex
    });
    // whitecaps and spray over the sea, and the rain bands
    ctx.save();
    const nw = Math.round(60 * bend);
    for (let k = 0; k < nw; k++) {
      const wx = 0.5 + (hash2(k, 1, 3) * 19.5), wy = -20 + ((hash2(k, 2, 3) * 40 + S.ta * 2.5 * (1 + bend)) % 40), q = cam.project([wx, wy, levelAt(wx) * HU.vex + 0.02]);
      if (!q.ok) continue;
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.35 + 0.4 * bend).toFixed(2) + ')'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(q.x - 4, q.y); ctx.quadraticCurveTo(q.x, q.y - 2, q.x + 4, q.y); ctx.stroke();
    }
    ctx.restore();
    const rainRate = inEye ? 0 : clamp(60 * Math.exp(-Math.max(0, Math.hypot(eyeKm, p.rmax) - 2 * p.rmax) / 150) * Math.pow(1.07, p.sst - 28.5), 0, 80);
    T.rain(ctx, 0, K.HDR, W, H - K.HDR, rainRate, S.ta, 0.35 + 0.4 * bend);
    const land = cascadeSlot(g, S);
    if (land) cascade(g, S, land.x, land.y, land.w, land.h, huLinks(S, Hh, t, eta, town));
    K.header(g, t < -0.25 ? 'The eye is ' + Math.round(eyeKm) + ' km offshore: the sea is up ' + eta.toFixed(1) + ' m at the beach' : t < 0.25 ? 'Landfall: the storm tide peaks near ' + Hh.tide.best.eta.toFixed(1) + ' m' : 'After landfall: ' + (Hh.tide.best.eta).toFixed(1) + ' m at the coast, ' + townLevel(Hh.tide.best.eta, p).toFixed(1) + ' m behind the marsh',
      'Category ' + Hh.cat + ' · winds ' + Hh.V.toFixed(0) + ' m/s · ' + Hh.Pc.toFixed(0) + ' hPa · the wind here ' + W1.toFixed(0) + ' m/s · rain ' + Hh.rain.toFixed(0) + ' mm in all',
      (p.shelf === 'wide' ? 'a wide, shallow shelf' : 'a narrow, steep shelf') + ' · ' + p.marsh.toFixed(0) + ' km of marsh · heights ×250 · one hour a second');
  }

  /* ---------------- wildfire ---------------- */
  function drawWildfire(S, g) {
    const ctx = g.ctx, cam = S.cam, p = S.p, K = kit(), T = TR(), W = g.w, H = g.h, narrow = W < K.NARROW;
    const Fi = fireOf(S), ph = wfPhase(S.tw), t = ph.h, n = Fi.n, d = Fi.d, x0 = -WF.size / 2;
    const smoke = ph.phase === 'fire' ? clamp(burnedHa(Fi, t) / 3000, 0, 1) : 0;
    sky(g, GE() ? GE().css(mix3([104, 150, 206], [150, 110, 80], smoke * 0.7)) : '#678', GE() ? GE().css(mix3([196, 214, 234], [214, 160, 110], smoke * 0.8)) : '#aab');
    placeView(S, g, narrow ? 0 : -0.19, narrow ? 10 : 26);
    const B = blockOf(S), regrow = ph.phase === 'recovery' ? ph.y : 0;
    const stateOf = k => { const ta = Fi.T[k]; if (!(ta <= t)) return 'live'; if (t - ta < BURN_H && ph.phase === 'fire') return 'burning'; return 'burnt'; };
    const items = [];
    for (let j = 0; j < n; j += 2) for (let i = 0; i < n; i += 2) {
      const k = j * n + i, kd = Fi.kind[k];
      if (kd === 3 || kd === 2) continue;
      const x = x0 + (i + 0.5 + (hash2(i, j, 1) - 0.5) * 0.8) * d, y = x0 + (j + 0.5 + (hash2(i, j, 2) - 0.5) * 0.8) * d;
      const st = stateOf(k), stDraw = st === 'burnt' && regrow > 0 ? (regrow > 6 ? 'live' : regrow > 1.5 ? 'sprout' : 'burnt') : st;
      if (kd === 1 && st !== 'burning') continue;               // grass: no trees
      items.push({ at: [x, y, B.zAt(x, y)], draw: (c2, q) => T.tree(c2, q.x, q.y, (stDraw === 'live' && regrow > 6 ? 0.12 + 0.012 * regrow : 0.22) * q.s, { kind: 'conifer', state: stDraw, t: S.ta, seed: k }) });
    }
    for (let k = 0; k < 12; k++) {                               // the town at the valley's end
      const hx = 2.5 + (k % 4) * 0.34, hy = 0.15 + Math.floor(k / 4) * 0.33, kk = clamp(Math.floor((hy - x0) / d), 0, n - 1) * n + clamp(Math.floor((hx - x0) / d), 0, n - 1);
      const burnt = Fi.T[kk] <= t;
      items.push({ at: [hx, hy, B.zAt(hx, hy)], draw: () => T.house(ctx, cam, [hx, hy, B.zAt(hx, hy)], 0.12, { rot: 0.2, roof: burnt ? '#2A2622' : '#A5452F', wall: burnt ? '#4A4440' : '#E6DCC8' }) });
    }
    const stormOn = ph.phase === 'storm', runoffNow = stormOn ? ph.s : ph.phase === 'recovery' ? 1 : 0;
    T.draw(ctx, cam, B, {
      cover: (i, j, x, y, z) => {
        const k = clamp(Math.floor((y - x0) / d), 0, n - 1) * n + clamp(Math.floor((x - x0) / d), 0, n - 1), kd = Fi.kind[k], st = stateOf(k);
        let c = kd === 1 ? [150, 150, 84] : kd === 2 ? [128, 140, 110] : mix3([38, 78, 40], [58, 98, 52], vnoise(x * 2, y * 2, 3));
        if (st === 'burning') c = mix3([255, 120, 30], [255, 190, 70], 0.5 + 0.5 * Math.sin(S.ta * 8 + k));
        else if (st === 'burnt') {
          c = Fi.crown[k] ? [34, 30, 28] : [70, 62, 56];
          if (regrow > 0) c = mix3(c, kd === 1 ? [150, 150, 84] : [88, 120, 60], clamp(regrow / 6, 0, 1));
          if (runoffNow > 0 && regrow < 3) c = mix3(c, [120, 88, 60], 0.25 * runoffNow);      // soil washing off
        }
        return c;
      },
      water: (i, j, x, y) => wfCreek(x, y) ? B.zAt(x, y) + 0.02 + (runoffNow > 0 && regrow < 3 ? 0.03 * runoffNow : 0) : null,
      waterCol: () => runoffNow > 0 && regrow < 3 ? [136, 104, 70] : [70, 130, 150], deepAt: 1,
      items,
      layers: [
        { col: [110, 84, 58], pat: 'soil', top: (x, y, zs) => zs },
        { col: [130, 118, 104], pat: 'gravel', top: (x, y, zs) => zs - 0.06 },
        { col: [104, 96, 90], pat: 'rock', top: (x, y, zs) => zs - 0.18 }
      ]
    });
    // smoke from the burning front, leaning downwind
    if (ph.phase === 'fire') {
      const Wv = WIND_TO[p.windFrom], burning = [];
      for (let k = 0; k < n * n; k += 1) if (Fi.T[k] <= t && t - Fi.T[k] < BURN_H) burning.push(k);
      const step = Math.max(1, Math.floor(burning.length / 14));
      for (let m = 0; m < burning.length; m += step) {
        const k = burning[m], i = k % n, j = (k - i) / n, x = x0 + (i + 0.5) * d, y = x0 + (j + 0.5) * d;
        T.plume(ctx, cam, [x, y, B.zAt(x, y) + 0.05], { n: 10, rise: 1.2 + p.wind * 0.01, drift: [Wv[0] * p.wind * 0.06, Wv[1] * p.wind * 0.06], spread: 0.4, t: S.ta + m * 0.37, speed: 0.08, r0: 0.08, grow: 5, alpha: 0.5, col: [96, 88, 84] });
      }
    }
    if (stormOn) T.rain(ctx, 0, K.HDR, W, H - K.HDR, 12 + p.storm * 0.8, S.ta, 0.1);
    const land = cascadeSlot(g, S);
    if (land) cascade(g, S, land.x, land.y, land.w, land.h, wfLinks(S, Fi, ph));
    const F = ffdi(p.temp, p.rh, p.wind, p.dry), ha = burnedHa(Fi, t);
    const post = scsRunoff(p.storm, CN_BURNED), pre = scsRunoff(p.storm, CN_FOREST);
    K.header(g, ph.phase === 'fire' ? (t < 0.05 ? 'A fire starts — fire danger ' + F.toFixed(0) + ', ' + dangerOf(F) : t.toFixed(1) + ' h: ' + fmtN(ha) + ' ha burned' + (townHit(Fi, t) ? ' — the fire has reached the town' : '')) :
      ph.phase === 'storm' ? 'The first storm after the fire: ' + p.storm + ' mm of rain on bare, burned slopes' : 'Years after: ' + ph.y.toFixed(1) + ' years — plants return, and the soil holds the rain again',
      ph.phase === 'fire' ? 'head fire ' + (headRos(p, p.wind, 0) * 0.06).toFixed(2) + ' km/h on the flat · ' + (crownedNow(Fi, t) ? 'burning in the treetops' : 'on the ground') + ' · smoke carries ' + fmtN(ha * FIRE.fuel * 10 * 1.72) + ' t of CO₂' :
        'runoff ' + post.toFixed(1) + ' mm off burned ground, ' + pre.toFixed(1) + ' mm off the forest it was · ' + (pre > 0.05 ? '×' + (post / pre).toFixed(0) : 'where none ran off before'),
      p.temp + ' °C · ' + p.rh + ' % humidity · wind ' + p.wind + ' km/h from the ' + p.windFrom + ' · the block is 8 km across · ten minutes a second');
  }
  const townHit = (Fi, t) => { for (let k = 0; k < Fi.T.length; k++) if (Fi.kind[k] === 2 && Fi.T[k] <= t) return true; return false; };
  const crownedNow = (Fi, t) => { for (let k = 0; k < Fi.T.length; k++) if (Fi.crown[k] && Fi.T[k] <= t && t - Fi.T[k] < BURN_H) return true; return false; };

  /* ---------------- drought ---------------- */
  function drawDrought(S, g) {
    const ctx = g.ctx, cam = S.cam, p = S.p, K = kit(), T = TR(), W = g.w, H = g.h, narrow = W < K.NARROW;
    const D = droughtOf(S), t = S.td, r = drAt(D, t), y = Math.min(9, Math.floor(t)), yr = D.years[y];
    const drought = r.dr;
    sky(g, drought ? '#9CB4CC' : '#7FA6D0', drought ? '#E4D8BE' : '#C8DCEC');
    placeView(S, g, narrow ? 0 : -0.19, narrow ? 10 : 26);
    const B = blockOf(S), crop = r.crop, canalFrac = drought ? Math.pow(p.rain / 100, 2) : 1, month = Math.floor((t % 1) * 12);
    const items = [];
    for (let k = 0; k < 90; k++) {                                // orchard trees in rows
      const fx = -12 + (k % 15) * 0.55, fy = 6 + Math.floor(k / 15) * 0.7;
      items.push({ at: [fx, fy, B.zAt(fx, fy)], draw: (c2, q) => T.tree(c2, q.x, q.y, 0.45 * q.s, { kind: 'broad', seed: k, state: crop < 0.75 && hash2(k, 3, 1) > crop ? 'dry' : 'live' }) });
    }
    [[-3, 2], [-8, -3], [1.5, -5]].forEach(([wx, wy], wi) => items.push({ at: [wx, wy, B.zAt(wx, wy)], draw: () => T.house(ctx, cam, [wx, wy, B.zAt(wx, wy)], 0.5, { rot: 0.4, roof: '#6B7684', wall: '#C8CDD4' }) }));
    const sub = r.sub, pole = [WELLS[0] + 0.9, WELLS[1] - 0.9];
    items.push({ at: [pole[0], pole[1], B.zAt(pole[0], pole[1])], bias: 3, draw: () => {
      // signs where the ground stood: at the start, at the end of each drought year so far (Poland's photograph)
      const marks = [{ z: sub * 0.18, label: 'year 1' }];
      D.years.forEach((q, i) => { if (i >= 2 && i < y && q.sub > 0.02 && sub - q.sub > 0.02 && (i === y - 1 || (i - 2) % 2 === 1)) marks.push({ z: (sub - q.sub) * 0.18, label: 'year ' + (i + 1) }); });
      T.pole(ctx, cam, [pole[0], pole[1], B.zAt(pole[0], pole[1])], Math.max(0.5, sub * 0.18 + 0.25), marks.slice(0, 4));
    } });
    T.draw(ctx, cam, B, {
      cover: (i, j, x, yy, z) => {
        if (x > 8) { const snow = (month < 3 || month > 10) ? (drought ? 0.25 : 0.8) : 0.05; return z / DR.vex > 0.75 ? mix3([120, 116, 100], [240, 244, 250], snow * smooth(0.75, 1.0, z / DR.vex)) : mix3([128, 132, 88], [150, 140, 96], drought ? 0.8 : 0.2); }
        if (drCanal(x, yy)) return canalFrac > 0.15 ? [70, 130, 170] : [150, 140, 120];
        const f = drField(x, yy);
        if (f.h < 0.2) return [196, 178, 128];                                                  // fallow ground
        const green = f.h < 0.5 ? [70, 130, 60] : f.h < 0.75 ? [96, 150, 70] : [120, 150, 60];
        const thirsty = f.h > crop ? 1 : 0;                                                     // fields the water no longer reaches
        const season = month >= 3 && month <= 9 ? 1 : 0.55;
        return mix3(mix3([176, 160, 110], green, season), [190, 170, 120], thirsty * 0.85);
      },
      water: (i, j, x, yy) => Math.abs(yy + 8.5) < 0.35 && x < 8 ? B.zAt(x, yy) + 0.012 * DR.vex * (drought ? 0.35 : 1) : null, deepAt: 0.2,
      items,
      layers: [
        { col: [124, 96, 62], pat: 'soil', top: (x, yy, zs) => zs },
        { col: [176, 152, 104], pat: 'gravel', wet: true, top: (x, yy, zs) => zs - 0.012 * DR.under },
        { col: [96, 112, 118], pat: 'clay', top: (x, yy, zs) => zs - 0.12 * DR.under },
        { col: [164, 142, 100], pat: 'gravel', wet: true, top: (x, yy, zs) => zs - 0.16 * DR.under },
        { col: [92, 84, 80], pat: 'rock', top: (x, yy, zs) => zs - 0.38 * DR.under }
      ],
      table: (x, yy) => B.zAt(x, yy) - (0.025 - Math.max(r.head, -60) / 1000) * DR.under
    });
    const land = cascadeSlot(g, S);
    if (land) cascade(g, S, land.x, land.y, land.w, land.h, drLinks(S, D, t, r));
    // one count of years for the header, the readout and the signs on the pole
    K.header(g, drought ? 'Year ' + (y + 1) + ', dry year ' + (y - 1) + ' of ' + p.years + ': rain at ' + p.rain + ' % of normal — the wells go deeper' : y < 2 ? 'Year ' + (y + 1) + ', a normal year: ' + fmtN(yr.P) + ' mm of rain, ' + fmtN(yr.e0) + ' mm of evaporation demand' : 'Year ' + (y + 1) + ': the rain is back — but the land is ' + (sub * 100).toFixed(0) + ' cm lower, for good',
      'aquifer ' + r.head.toFixed(1) + ' m · land sunk ' + (sub * 100).toFixed(0) + ' cm · crops get ' + (100 * crop).toFixed(0) + ' % of their water · wild grass grows ' + fmtN(montreal(yr.aet)) + ' g/m² this year',
      'Fresno’s climate · canal water falls as the square of the rain · ' + (p.pump ? 'wells make up the rest' : 'no extra pumping') + ' · heights ×4, the ground beneath ×10 · a quarter year a second');
  }

  /* ---------------- the four spheres, link by link ---------------- */
  const SPH = { geo: { name: 'GEOSPHERE', col: '#E0B070' }, hydro: { name: 'HYDROSPHERE', col: '#5FB4FF' }, atm: { name: 'ATMOSPHERE', col: '#9FD4FF' }, bio: { name: 'BIOSPHERE', col: '#8EE07A' } };
  function cascadeSlot(g, S) {
    const K = kit(), W = g.w, H = g.h;
    if (W < K.NARROW) {                                          // the eruption's globe has the first chip, so this one is short
      const at = K.cardSlot(g, S, S.p.setup === 'eruption' ? 'the four spheres' : 'the four spheres, link by link', W - 20);
      return at ? { x: at.x, y: at.y, w: at.w, h: Math.min(300, H - at.y - 50) } : null;   // above the stage hint
    }
    const w = Math.min(310, W * 0.34), top = S.p.setup === 'eruption' ? K.HDR + 4 + Math.min(250, W * 0.27) * 0.86 + 38 : K.HDR + 4;
    return { x: W - w - 10, y: top, w, h: Math.min(320, H - top - 10) };
  }
  /* links: [{ a, b, text, on }] — the diagram numbers each arrow; the list says what crossed and how much */
  function cascade(g, S, x, y, w, h, links) {
    const ctx = g.ctx, K = kit(), T = th(g), GX = GE();
    K.card(ctx, x, y, w, h);
    ctx.save();
    ctx.font = mono(10, 600); ctx.fillStyle = T.accent; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('The four spheres, link by link', x + 10, y + 8);
    const tight = h < 260, cx = x + w / 2, cy = y + (tight ? 56 : 64), dx = w * 0.33, dy = tight ? 24 : 30;   // a phone's short card
    const pos = { atm: [cx, cy - dy], hydro: [cx, cy + dy], geo: [cx - dx, cy], bio: [cx + dx, cy] };
    const bw = 76, bh = 16;
    links.forEach((L0, k) => {
      if (L0.a === L0.b) return;
      const A = pos[L0.a], Bp = pos[L0.b], vx = Bp[0] - A[0], vy = Bp[1] - A[1], Ln = Math.hypot(vx, vy);
      const s = Math.min(bw / 2 / Math.max(1e-6, Math.abs(vx / Ln)), bh / 2 / Math.max(1e-6, Math.abs(vy / Ln))) + 3;
      const a = { x: A[0] + vx / Ln * s, y: A[1] + vy / Ln * s }, b = { x: Bp[0] - vx / Ln * s, y: Bp[1] - vy / Ln * s };
      const col = L0.on ? SPH[L0.a].col : 'rgba(120,130,150,.35)';
      if (GX) GX.fluxArrow(ctx, a, b, (k % 2 ? 1 : -1) * 10, { w: L0.on ? 1.8 : 1, col, rate: L0.on ? 0.5 : 0, phase: S.ta, alpha: L0.on ? 1 : 0.6 });
      const m = { x: (a.x + b.x) / 2 - vy / Ln * (k % 2 ? 1 : -1) * 10, y: (a.y + b.y) / 2 + vx / Ln * (k % 2 ? 1 : -1) * 10 };
      ctx.fillStyle = L0.on ? '#0B1020' : 'rgba(11,16,32,.8)'; ctx.beginPath(); ctx.arc(m.x, m.y, 6.5, 0, TAU); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = L0.on ? '#FFFFFF' : 'rgba(200,210,230,.5)'; ctx.font = mono(8, 700); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(k + 1), m.x, m.y + 0.5);
    });
    Object.keys(pos).forEach(k => {
      const [px, py] = pos[k];
      ctx.fillStyle = 'rgba(8,12,22,.94)'; ctx.strokeStyle = SPH[k].col; ctx.lineWidth = 1.2;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(px - bw / 2, py - bh / 2, bw, bh, 4); else ctx.rect(px - bw / 2, py - bh / 2, bw, bh); ctx.fill(); ctx.stroke();
      ctx.fillStyle = SPH[k].col; ctx.font = mono(8, 700); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(SPH[k].name, px, py + 0.5);
    });
    // the list: what crossed, and how much
    let yy = cy + dy + 20;
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    links.forEach((L0, k) => {
      if (yy > y + h - 12) return;
      ctx.fillStyle = L0.on ? SPH[L0.a].col : 'rgba(150,160,180,.45)'; ctx.font = mono(8.5, 700);
      ctx.fillText(String(k + 1), x + 10, yy);
      ctx.fillStyle = L0.on ? T.text : 'rgba(170,180,200,.5)'; ctx.font = mono(8.5, L0.on ? 600 : 500);
      const lines = wrapLines(ctx, L0.text, w - 34);
      lines.slice(0, 2).forEach((ln, li) => ctx.fillText(ln, x + 22, yy + li * 11));
      yy += Math.min(2, lines.length) * 11 + 4;
    });
    ctx.restore();
  }
  function wrapLines(ctx, text, maxW) {
    const words = String(text).split(' '), out = []; let line = '';
    for (const wd of words) { const tt = line ? line + ' ' + wd : wd; if (ctx.measureText(tt).width > maxW && line) { out.push(line); line = wd; } else line = tt; }
    if (line) out.push(line);
    return out;
  }
  function erLinks(S, E, now) {
    const p = S.p, t = S.te, fr = stratFrac(p.plume);
    return [
      { a: 'geo', b: 'atm', on: true, text: p.so2.toFixed(0) + ' Mt of SO₂ ' + (fr > 0 ? (fr < 1 ? 'partly ' : '') + 'into the stratosphere' : 'stays below the stratosphere and rains out within weeks') },
      { a: 'atm', b: 'hydro', on: t > 0.15 && fr > 0, text: 'less sunlight: the ocean cools and shrinks — sea level ' + now.sl.toFixed(1) + ' mm' },
      { a: 'atm', b: 'bio', on: t > 0.25 && fr > 0, text: 'cooler soils breathe out ' + Math.abs(now.dR).toFixed(1) + ' GtC a year less' },
      { a: 'bio', b: 'atm', on: t > 0.5 && fr > 0, text: 'so CO₂ climbs ' + Math.abs(E.co2).toFixed(1) + ' ppm a year more slowly in the second year' },
      { a: 'geo', b: 'hydro', on: t > 0.02, text: 'ash washes into the rivers: mudflows (lahars) for years' },
      { a: 'atm', b: 'hydro', on: t > 0.2 && fr > 0, text: 'a cooler world evaporates less: rain ' + now.rain.toFixed(1) + ' %' }
    ];
  }
  function huLinks(S, Hh, t, eta, town) {
    const p = S.p;
    return [
      { a: 'hydro', b: 'atm', on: true, text: 'a sea at ' + p.sst.toFixed(1) + ' °C can power ' + Hh.V.toFixed(0) + ' m/s winds' + (Hh.cat ? ' (Category ' + Hh.cat + ')' : ' — too cool for a hurricane') },
      { a: 'atm', b: 'hydro', on: t > -18, text: 'wind and low pressure pile the sea up: ' + eta.toFixed(1) + ' m at the coast now' },
      { a: 'bio', b: 'hydro', on: t > -6 && p.marsh > 0, text: p.marsh.toFixed(0) + ' km of marsh take ' + (MARSH_LOSS * p.marsh).toFixed(1) + ' m off the surge before the town' },
      { a: 'hydro', b: 'geo', on: t > -3 && Hh.overwash, text: 'waves over the dune carry its sand inland' },
      { a: 'atm', b: 'hydro', on: t > -8, text: Hh.rain.toFixed(0) + ' mm of rain in all: rivers burst their banks' },
      { a: 'hydro', b: 'bio', on: t > 0 && Hh.tide.best.eta > 1, text: 'salt water drowns the freshwater marsh' }
    ];
  }
  function wfLinks(S, Fi, ph) {
    const p = S.p, F = ffdi(p.temp, p.rh, p.wind, p.dry), ha = burnedHa(Fi, ph.h), fire = ph.phase === 'fire';
    return [
      { a: 'atm', b: 'bio', on: true, text: p.temp + ' °C, ' + p.rh + ' % humidity, ' + p.wind + ' km/h wind: fire danger ' + F.toFixed(0) + ', ' + dangerOf(F) },
      { a: 'geo', b: 'bio', on: ph.h > 0.2, text: 'slopes steer it: a fire runs ×' + (1 + phiSlope(Math.tan(20 * Math.PI / 180))).toFixed(1) + ' faster up a 20° slope' },
      { a: 'bio', b: 'atm', on: ph.h > 0.3, text: fmtN(ha) + ' ha burned: ' + fmtN(ha * FIRE.fuel * 10 * 1.72) + ' t of CO₂ and smoke into the air' },
      { a: 'bio', b: 'geo', on: !fire, text: 'bare, water-repellent soil where the forest stood' },
      { a: 'atm', b: 'hydro', on: !fire, text: 'a ' + p.storm + ' mm storm: ' + scsRunoff(p.storm, CN_BURNED).toFixed(1) + ' mm runs off, not ' + scsRunoff(p.storm, CN_FOREST).toFixed(1) },
      { a: 'hydro', b: 'bio', on: !fire, text: 'mud fills the creek’s gravel, where fish lay eggs' }
    ];
  }
  function drLinks(S, D, t, r) {
    const p = S.p, y = Math.floor(t), yr = D.years[Math.min(9, y)], normal = D.years[0], started = t >= 2;
    const dfire = ffdi(35, 15, 20, clamp(10 - 20 * r.W / BUCKET, 3, 10));
    return [
      { a: 'atm', b: 'hydro', on: started, text: 'rain at ' + p.rain + ' % of normal, ' + p.warm.toFixed(1) + ' °C warmer: the soil dries out' },
      { a: 'hydro', b: 'bio', on: started, text: 'wild grass grows ' + (100 * (1 - montreal(yr.aet) / montreal(normal.aet))).toFixed(0) + ' % less; crops get ' + (100 * r.crop).toFixed(0) + ' % of their water' },
      { a: 'bio', b: 'hydro', on: started && p.pump, text: 'farmers pump ' + fmtN(Math.max(0, yr.extra)) + ' mm more a year from the wells' + (yr.extra < 1 && started ? ' — none now the rain is back' : '') },
      { a: 'hydro', b: 'geo', on: started && p.pump, text: 'the aquifer falls ' + Math.abs(r.head).toFixed(1) + ' m: clay squeezes, the land sinks ' + (r.sub * 100).toFixed(0) + ' cm' },
      { a: 'geo', b: 'hydro', on: r.sub > 0.05, text: 'squeezed clay never holds that water again' },
      { a: 'bio', b: 'atm', on: started, text: 'dry grass: a summer afternoon’s fire danger ' + dfire.toFixed(0) + ', ' + dangerOf(dfire) }
    ];
  }

  /* ============================================================
     THE NEW STAGES — drawn in GL3 (docs/GL3_GUIDE.md)
     ============================================================ */
  const SANS = '"IBM Plex Sans",sans-serif';
  const text = (x, s, a, b, font, col, al) => { x.font = font; x.fillStyle = col; x.textAlign = al || 'left'; x.textBaseline = 'middle'; x.fillText(s, a, b); };
  const chip = (g, x, y, a, col, fs) => { const c = g.ctx; fs = fs || 12.5; c.save(); c.font = '700 ' + fs + 'px ' + SANS; const w = c.measureText(a).width + 14; x = clamp(x, w / 2 + 4, g.w - w / 2 - 4); c.fillStyle = 'rgba(9,13,23,.90)'; c.beginPath(); c.roundRect(x - w / 2, y - fs * 0.8, w, fs * 1.6, 5); c.fill(); text(c, a, x, y + 0.5, c.font, col, 'center'); c.restore(); };
  const h1 = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
  const mixH = (a, b, u) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), f = k => Math.round(((A >> k) & 255) + (((B >> k) & 255) - ((A >> k) & 255)) * clamp(u, 0, 1)); return '#' + ((1 << 24) + (f(16) << 16) + (f(8) << 8) + f(0)).toString(16).slice(1); };
  const isNew = () => true;
  /* four brass-framed plates, one for each sphere: "?" until the verdict, then each turns to its own number, in the order it moved */
  const SPHERES = { rock: ['ROCK AND SOIL', '#F0C48A'], water: ['WATER', '#8FD0FF'], air: ['AIR', '#CFE3F2'], life: ['LIVING THINGS', '#A9E37C'] };
  function dials(K, o) {
    const g = K.group({ at: o.at }), n = 4, w = o.w / n - o.gap, h = o.h, P = [];
    for (let i = 0; i < n; i++) { const u = K.group({ in: g, at: [(i - 1.5) * (w + o.gap), 0, h / 2], rot: [-0.10, 0, 0] }); K.box([w + 0.10, 0.10, h + 0.10], 'brass', { in: u, at: [0, 0.06, 0], bevel: 0.03 }); const s = K.screen(w, h, { in: u, at: [0, 0.004, 0], rot: [Math.PI / 2, 0, 0], px: 720, lit: false }); s.material.toneMapped = false; P.push(s); }
    return { show(list, k) { list.forEach((q, i) => { const on = i < k, S1 = SPHERES[q.sphere]; P[i].paint([q.sphere, q.big, q.small, on].join('|'), (x, W, H) => { x.fillStyle = on ? '#14202E' : '#26303B'; x.fillRect(0, 0, W, H); const fit = (s, y, px, col) => { x.font = '700 ' + px + 'px ' + SANS; while (x.measureText(s).width > W * 0.93 && px > 24) { px -= 3; x.font = '700 ' + px + 'px ' + SANS; } text(x, s, W / 2, y, x.font, col, 'center'); }; fit((on ? (i + 1) + ' · ' : '') + S1[0], H * 0.19, H * 0.20, S1[1]); if (on) { fit(q.big, H * 0.52, H * 0.34, '#FFFFFF'); fit(q.small, H * 0.83, H * 0.19, '#C9D6E4'); } else fit('?', H * 0.62, H * 0.5, '#6E7C8C'); }); }); } };
  }

  /* ---------------- drought: two farms on the same valley floor, the earth under them cut open ---------------- */
  const DRY0 = 2, DR_T0 = 1, dryEnd = p => Math.min(10, DRY0 + p.years + 4), DEEP = -6.5;    // the run starts with one normal year; underground, 1 unit = 10 m
  const pumpOf = p => p.pump === true ? 1 : +p.pump || 0;
  function twinOf(S) { const p = S.p, key = [p.rain, p.warm, p.years].join('|'); if (S._tw && S._tw.key === key) return S._tw; const rows = droughtRun({ rain: p.rain, warm: p.warm, years: p.years, pump: 0 }); return (S._tw = { key, rows, years: Array.from({ length: 10 }, (_, y) => yearOf(rows, y)) }); }
  function droughtVerdict(p) {
    const at = pump => { const r = droughtRun({ rain: p.rain, warm: p.warm, years: p.years, pump }).filter(q => q.t < dryEnd(p)), e = r[r.length - 1], d = r.filter(q => q.dr && q.need > 0), sum = k => d.reduce((a, q) => a + q[k], 0); return { sub: e.sub, low: -Math.min(...r.map(q => q.head)), end: -e.head, crop: d.length ? sum('got') / sum('need') : 1 }; };
    const a = at(pumpOf(p)), b = at(0), gap = a.sub - b.sub; return { ans: gap > 0.05 ? 'lower' : gap < -0.05 ? 'higher' : 'level', sub: a.sub, low: a.low, end: a.end, crop: a.crop, crop0: b.crop, noDry: b.crop > 0.995 };
  }
  // the layers from the bottom up: sand holds the water, clay is the sponge that is squeezed. Clay loses exactly what the ground sinks
  const LAYERS = [['sand', 1.0], ['clay', 0.9], ['sand', 0.9], ['clay', 0.9], ['sand', 0.9], ['clay', 0.9], ['sand', 0.6], ['soil', 0.4]];
  const TILE = {};
  function tile(kind) {
    if (TILE[kind]) return TILE[kind]; const c = document.createElement('canvas'); c.width = 1200; c.height = 170; const x = c.getContext('2d'), base = { sand: '#CDAF7C', wet: '#5F93A8', clay: '#7A6A5C', soil: '#5B4029' }[kind]; x.fillStyle = base; x.fillRect(0, 0, 1200, 170);
    if (kind === 'clay') { for (let i = 0; i < 420; i++) { x.fillStyle = h1(i) > 0.5 ? 'rgba(160,146,132,.35)' : 'rgba(52,42,36,.35)'; x.fillRect(h1(i + 9) * 1200 - 60, h1(i + 19) * 170, 60 + 160 * h1(i + 29), 1.5 + 2.5 * h1(i + 39)); } for (let i = 0; i < 260; i++) { x.fillStyle = 'rgba(120,175,200,.55)'; x.beginPath(); x.ellipse(h1(i + 60) * 1200, h1(i + 70) * 170, 4 + 6 * h1(i + 80), 2 + 2 * h1(i + 90), 0, 0, TAU); x.fill(); } }
    else if (kind === 'soil') { for (let i = 0; i < 1500; i++) { x.fillStyle = h1(i) > 0.5 ? 'rgba(210,180,140,.16)' : 'rgba(20,12,6,.24)'; x.fillRect(h1(i + 9) * 1200, h1(i + 19) * 170, 5, 3); } }
    else for (let i = 0; i < 2600; i++) { const r = 3 + 5.5 * h1(i + 29), a = h1(i), wet = kind === 'wet'; x.fillStyle = (wet ? ['#C9B48A', '#B9A57E', '#D8C49A', '#A8997A'] : ['#E2CB9B', '#C6A671', '#D6BB88', '#B2935F'])[Math.floor(a * 4)]; x.beginPath(); x.ellipse(h1(i + 9) * 1200, h1(i + 19) * 170, r, r * 0.8, a * 3, 0, TAU); x.fill(); x.strokeStyle = wet ? 'rgba(30,84,110,.55)' : 'rgba(90,64,30,.28)'; x.lineWidth = 1; x.stroke(); }
    return (TILE[kind] = c);
  }
  /* the cut face: w wide from the surface at −sub down to DEEP; head is the water level below its old place, in metres */
  const WATER0 = -1.15, waterZ = head => WATER0 + head / 10;
  function paintCut(x, W, H, sub, head, names) {
    const Z = z => H * (0 - z) / (0 - DEEP), shrink = clamp(1 - sub / 2.7, 0.2, 1); x.clearRect(0, 0, W, H); let z = DEEP; const wz = waterZ(head) , tag = [];
    LAYERS.forEach(([k, t], li) => { const th = k === 'clay' ? t * shrink : t, a = Z(z + th), b = Z(z), T1 = k === 'sand' ? tile('sand') : tile(k); x.drawImage(T1, 0, 0, 1200, 170, 0, a, W, b - a + 1); if (k === 'sand') { const top = Math.min(z + th, wz - (z > wz ? 99 : 0)); if (top > z) { const ya = Z(top), f = (top - z) / th; x.drawImage(tile('wet'), 0, 170 * (1 - f), 1200, 170 * f, 0, ya, W, b - ya + 1); x.fillStyle = 'rgba(40,130,180,.30)'; x.fillRect(0, ya, W, b - ya); } } x.strokeStyle = 'rgba(30,20,12,.35)'; x.lineWidth = 2; x.beginPath(); for (let i = 0; i <= 40; i++) x.lineTo(i / 40 * W, a + 2.5 * Math.sin(i * 0.9 + li * 2)); x.stroke(); tag.push([k, (a + b) / 2, b - a]); z += th; });
    if (names) { const f = names; tag.forEach(([k, y, h], i) => { if (i === 0) text(x, 'sand full of water', W * 0.17, y, '700 ' + f + 'px ' + SANS, '#FFFFFF'); if (i === 1 || i === 5) text(x, i === 5 ? 'clay, a wet sponge' : 'clay', W * 0.17, y, '700 ' + Math.min(f, h * 0.8) + 'px ' + SANS, '#F6E7D2'); }); }
  }
  const drGeo = tiny => tiny ? { w: 5.2, gap: 0.5, x: [-2.85, 2.85], lev: -5.85, pipe: 1.75 } : { w: 8.4, gap: 0.6, x: [-4.5, 4.5], lev: -9.35, pipe: 3.1 };
  const FY = -2, LEV = { y: -2.3, z0: -1.9, h: 3.0 };
  function drawDroughtNew(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_6A, tiny = g.w < 480, L1 = drGeo(tiny), D = droughtOf(S), W2 = twinOf(S), t = S.td, r = drAt(D, Math.min(t, dryEnd(p) - 0.01)), q = drAt(W2, Math.min(t, dryEnd(p) - 0.01)), V = S.done ? droughtVerdict(p) : null; S._tiny = tiny;
    const sc = G.scene(S, 'drought' + (tiny ? 'p' : ''), K => {
      const T = K.T, hw = L1.w / 2; K.sky({ elevation: 48, azimuth: 215, haze: 0.42, clouds: 0.30, r: 90 });
      // the valley floor behind and beside the farms, with hills far off
      const n3 = A.noise3, cw = 120, cd = 76, hz = (x, y) => y > 30 ? 3.4 * Math.pow((y - 30) / 40, 1.3) * (0.6 + 0.8 * n3(x * 0.07, y * 0.07, 4)) : 0; K.terrain(cw, cd, 150, 100, (a, b) => hz((a - 0.5) * cw, (b - 0.5) * cd + 40), (a, b) => { const x = (a - 0.5) * cw, y = (b - 0.5) * cd + 40, f = Math.floor(x / 9) * 7 + Math.floor(y / 7) * 13, c = ['#B79F62', '#8F9A50', '#C4AE74', '#A7924F', '#7F9148'][Math.floor(h1(f) * 5)]; return y > 32 ? mixH('#A58D5C', '#7D7A56', n3(x * 0.2, y * 0.2, 2)) : mixH(c, '#8A7444', 0.35 * n3(x * 1.3, y * 1.3, 3)); }, { at: [0, 40, 0], cast: false });
      // the cliff on both sides and between the farms: the same layers, never squeezed
      const side = (x0, x1) => { const s = K.screen(x1 - x0, -DEEP, { at: [(x0 + x1) / 2, FY, DEEP / 2], rot: [Math.PI / 2, 0, 0], px: Math.round(clamp((x1 - x0) * 90, 128, 2000)), lit: false }); s.paint('c', (x, W, H) => { x.save(); const u = W / (x1 - x0) * 8.4; for (let i = 0; i * u < W; i++) { x.save(); x.translate(i * u, 0); x.beginPath(); x.rect(0, 0, u + 1, H); x.clip(); paintCut(x, u, H, 0, 0, 0); x.restore(); } x.restore(); x.fillStyle = 'rgba(30,24,18,.34)'; x.fillRect(0, 0, W, H); }); return s; };
      const e0 = L1.x[0] - hw, e1 = L1.x[1] + hw; side(e0 - 14, e0); side(e1, e1 + 14); side(L1.x[0] + hw, L1.x[1] - hw); K.box([60, 14, 0.2], 'matt', { at: [0, FY - 7, DEEP - 0.12], cast: false, bevel: 0, m: { color: '#6B5C48', roughness: 1 } }); [-1, 1].forEach(s => K.box([16, 4.02, 0.02], 'matt', { at: [(s < 0 ? e0 - 8 : e1 + 8), 0.01, -0.011], cast: false, bevel: 0, m: { color: '#A08B55', roughness: 1 } })); K.box([L1.gap + 0.02, 4.02, 0.02], 'matt', { at: [0, 0.01, -0.011], bevel: 0, m: { color: '#A08B55', roughness: 1 } });
      // behind and beside a sunken field stands the old earth
      L1.x.forEach(cx => { const w = K.screen(L1.w, 2.4, { at: [cx, 1.99, -1.2], rot: [Math.PI / 2, 0, 0], px: 900, lit: false }); w.paint('b', (x, W, H) => { paintCut(x, W, H * -DEEP / 2.4, 0, 0, 0); x.fillStyle = 'rgba(24,18,12,.42)'; x.fillRect(0, 0, W, H); }); [-1, 1].forEach(q => K.box([0.02, 3.98, 2.4], 'matt', { at: [cx + q * (hw + 0.005), 0, -1.2], cast: false, bevel: 0, m: { color: '#6B5234', roughness: 1 } })); });
      // corn: a stalk with arching leaves and a tassel
      const corn = (() => { const V = [], N = [], C = [], tri = (a, b, c, k) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m) || 1; V.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) { N.push(m[0] / l * 0.5, m[1] / l * 0.5, 0.75); C.push(k, k, k); } }; for (let i = 0; i < 9; i++) { const a = i * 2.5, z = 0.10 + i * 0.095, l = 0.34 - 0.012 * i, ca = Math.cos(a), sa = Math.sin(a), P = (f, w) => [ca * l * f - sa * w, sa * l * f + ca * w, z + 0.24 * f - 0.36 * f * f]; [[0, 0.35], [0.35, 0.7], [0.7, 1]].forEach(([f0, f1], j) => { const w0 = 0.030 * (1 - f0 * f0), w1 = 0.030 * (1 - f1 * f1); tri(P(f0, w0), P(f0, -w0), P(f1, w1), 0.7 + 0.15 * j); tri(P(f0, -w0), P(f1, -w1), P(f1, w1), 0.7 + 0.15 * j); }); } [0, 2.1, 4.2].forEach(a => { const b = a + 2.1, R = 0.016; tri([Math.cos(a) * R, Math.sin(a) * R, 0], [Math.cos(b) * R, Math.sin(b) * R, 0], [0, 0, 1.12], 0.8); }); const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array(V), 3)); q.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); q.setAttribute('color', new T.BufferAttribute(new Float32Array(C), 3)); return q; })();
      const farm = L1.x.map((cx, k) => {
        const u = K.group({ at: [cx, 0, 0] }), nx = tiny ? 15 : 24, ny = 6, n = nx * ny; K.box([L1.w, 4, 0.5], 'matt', { in: u, at: [0, 0, -0.25], bevel: 0, m: { color: '#6E5536', roughness: 1 } }); const cr = K.swarm(n, corn, 'matt', { in: u, m: { color: '#FFFFFF', roughness: 0.9, vertexColors: true, side: T.DoubleSide } });
        for (let j = 0; j < ny; j++) K.box([L1.w * 0.70, 0.20, 0.09], 'matt', { in: u, at: [L1.w * 0.10, -1.0 + j * 0.50, 0.03], cast: false, bevel: 0.03, m: { color: '#5F4629', roughness: 1 } });
        // the well: a pump on a slab, its pipe going down the cut face, and a ditch it fills
        const wx = -hw + (tiny ? 0.55 : 0.85); K.box([0.7, 0.6, 0.08], 'stone', { in: u, at: [wx, -1.5, 0.04], m: { color: '#C9C4B8' } }); K.cyl(0.17, 0.62, 'gloss', { in: u, at: [wx, -1.5, 0.08], m: { color: k ? '#7F8B96' : '#2F6FED' } }); K.sphere(0.17, 'gloss', { in: u, at: [wx, -1.5, 0.70], m: { color: k ? '#7F8B96' : '#2F6FED' } }); K.tube([[wx, -1.5, 0.34], [wx + 0.28, -1.5, 0.36], [wx + 0.46, -1.5, 0.30], [wx + 0.50, -1.5, 0.16]], 0.055, 'steel', { in: u });
        const pour = K.swarm(60, 0.022, 'glow', { in: u, seg: 6, cast: false, m: { color: '#BFE9FF' } }), rise = K.swarm(44, 0.045, 'glow', { seg: 8, cast: false, m: { color: '#9FE0FF' } }); K.cyl(0.07, 5.6, 'steel', { at: [cx + wx, FY - 0.09, DEEP + 0.5], m: { color: '#9AA4AE' } });
        const ditch = K.box([L1.w * 0.78, 0.26, 0.03], 'liquid', { in: u, at: [L1.w * 0.08, -1.45, 0.012], cast: false, bevel: 0, m: { color: '#4FA3CC', opacity: 0.9 } });
        // a crate for each tenth of a full harvest
        const crates = []; for (let i = 0; i < 10; i++) { const c = K.group({ in: u, at: [hw - (tiny ? 1.25 : 1.9) + (i % 5) * (tiny ? 0.25 : 0.36), -1.72, 0.13 + 0.25 * Math.floor(i / 5)] }), s = tiny ? 0.22 : 0.32; K.box([s, 0.26, 0.20], 'wood', { in: c, m: { color: '#B98A4E' } }); for (let j = 0; j < 4; j++) K.cyl(0.035, s * 0.7, 'gloss', { in: c, at: [-s * 0.35, -0.09 + j * 0.06, 0.12], dir: [1, 0, 0], m: { color: '#F2C53D' } }); crates.push(c); }
        // the farmhouse at the back
        if (!tiny) { const hs = K.group({ in: u, at: [-hw + 1.0, 1.3, 0] }); K.box([1.3, 1.0, 0.85], 'matt', { in: hs, at: [0, 0, 0.42], m: { color: k ? '#D9C7A6' : '#E9E3D6' } }); [-1, 1].forEach(a => K.box([1.5, 0.74, 0.06], 'matt', { in: hs, at: [0, a * 0.30, 1.03], rot: [a * -0.62, 0, 0], m: { color: k ? '#7C4A35' : '#A6452F' } })); K.box([0.24, 0.03, 0.50], 'wood', { in: hs, at: [0.25, -0.51, 0.25] }); K.box([0.26, 0.03, 0.24], 'glass', { in: hs, at: [-0.30, -0.51, 0.48], m: { color: '#38526A', opacity: 0.9 } }); }
        // the measuring pipe stands on the rock far below: the ground can sink, the pipe cannot. A farmer 1.7 m tall beside it
        const px = cx + L1.pipe - (tiny ? 1.35 : 2.6); K.cyl(0.05, 2.7 - DEEP, 'steel', { at: [px, FY - 0.10, DEEP], m: { color: '#D8DEE4' } }); const tp = K.screen(0.34, 2.6, { at: [px + 0.02, FY - 0.17, 0.85 - 0.45], rot: [Math.PI / 2, 0, 0], px: 170, lit: false }); tp.paint('tape', (x, W, H) => { x.fillStyle = '#F7F4EA'; x.fillRect(0, 0, W, H); for (let c = -90; c <= 170; c += 10) { const y = H * (1 - (c + 90) / 260), b = c % 50 === 0; x.fillStyle = c === 0 ? '#C62828' : '#1D2733'; x.fillRect(0, y - (b ? 4 : 2), b ? W * 0.45 : W * 0.25, b ? 8 : 4); if (b && c) text(x, String(Math.abs(c)), W * 0.96, y, '700 62px ' + SANS, '#1D2733', 'right'); } }); tp.visible = false;
        const sign = K.screen(tiny ? 1.25 : 1.35, 0.34, { at: [px, FY - 0.20, 0.17], rot: [Math.PI / 2, 0, 0], px: 640, lit: false }); sign.paint('s', (x, W, H) => { x.fillStyle = '#FFD84D'; x.fillRect(0, 0, W, H); x.strokeStyle = '#1D2733'; x.lineWidth = 10; x.strokeRect(5, 5, W - 10, H - 10); text(x, 'ground, year 1', W / 2, H * 0.44, '700 84px ' + SANS, '#1D2733', 'center'); x.fillStyle = '#C62828'; x.fillRect(0, H - 12, W, 12); });
        const man = K.group({ in: u, at: [px - cx + (tiny ? 0.92 : 1.15), FY + 0.22, 0] }), cl = k ? '#4C7A8C' : '#C8472F'; [-0.09, 0.09].forEach(a => K.lathe([[0, 0], [0.075, 0], [0.085, 0.40], [0.10, 0.80], [0, 0.82]], 'matt', { in: man, at: [a, 0, 0], m: { color: '#3A4A63' } })); K.lathe([[0, 0.78], [0.19, 0.80], [0.20, 1.05], [0.23, 1.32], [0.17, 1.42], [0.06, 1.46], [0, 1.47]], 'matt', { in: man, m: { color: cl } }); [-1, 1].forEach(a => K.tube([[a * 0.21, 0, 1.36], [a * 0.29, -0.02, 1.08], [a * 0.25, -0.10, 0.84]], 0.055, 'matt', { in: man, m: { color: cl } })); K.sphere(0.115, 'skin', { in: man, at: [0, 0, 1.58] }); K.lathe([[0.21, 0], [0.12, 0.02], [0.115, 0.10], [0, 0.12]], 'matt', { in: man, at: [0, 0, 1.63], m: { color: '#D9C08A', side: T.DoubleSide } });
        const face = K.screen(L1.w, -DEEP, { at: [cx, FY - 0.004, DEEP / 2], rot: [Math.PI / 2, 0, 0], px: tiny ? 900 : 1300, lit: false }); face.material.transparent = true;
        return { u, cr, n, nx, ny, pour, rise, ditch, crates, face, wx, cx, man };
      });
      // the pump lever: a post with a brass scale, and a handle that slides on it
      const lx = L1.lev; K.box([0.16, 0.16, LEV.h + 0.5], 'castIron', { at: [lx, LEV.y + 0.12, LEV.z0 + LEV.h / 2] }); const ls = K.screen(tiny ? 0.62 : 0.85, LEV.h + 0.3, { at: [lx + (tiny ? 0 : -0.05), LEV.y, LEV.z0 + LEV.h / 2], rot: [Math.PI / 2, 0, 0], px: 340, lit: false }); ls.paint('l', (x, W, H) => { x.fillStyle = '#F6F1E2'; x.fillRect(0, 0, W, H); const k = LEV.h / (LEV.h + 0.3); for (let i = 0; i <= 4; i++) { const y = H * (0.5 + k * (0.5 - i / 4)); x.fillStyle = '#1D2733'; x.fillRect(W * 0.62, y - 4, W * 0.3, 8); text(x, i * 25 + '', W * 0.56, y, '700 ' + (tiny ? 118 : 92) + 'px ' + SANS, '#1D2733', 'right'); } }); const lh = K.group(); K.box([0.42, 0.16, 0.13], 'gloss', { in: lh, m: { color: '#D8372F' } });
      const rain = K.swarm(420, 0.018, 'glow', { seg: 5, cast: false, m: { color: '#CFE9FA' } }), dl = dials(K, { at: [0, FY - 2.1, DEEP - 0.1], w: tiny ? 11.2 : 17.4, gap: tiny ? 0.16 : 0.30, h: tiny ? 1.35 : 1.35 });
      const paintFarm = (F, now, yr, t) => { const c = yr.crop, sz = 0.55 + 0.55 * clamp((c - 0.4) / 0.6, 0, 1), col = mixH('#B79A55', '#4E8B34', clamp((c - 0.5) / 0.42, 0, 1)); for (let i = 0; i < F.n; i++) { const a = i % F.nx, b = Math.floor(i / F.nx), dead = h1(i + 400) > c + 0.12; F.cr.at(i, L1.w * (-0.245 + 0.69 * (a + 0.5) / F.nx) + 0.05 * (h1(i) - 0.5), -1.0 + b * 0.5, 0.05, sz * (dead ? 0.55 : 0.88 + 0.24 * h1(i + 7))); F.cr.tint(i, dead ? '#A98B52' : mixH(col, '#2F6B2A', 0.25 * h1(i + 3))); } F.cr.done(F.n); };
      const last = ['', ''];
      return s => {
        const p1 = s.p, tE = Math.min(s.td, dryEnd(p1) - 0.01), rows = [droughtOf(s), twinOf(s)]; farm.forEach((F, k) => {
          const now = drAt(rows[k], tE), y = Math.floor(tE), Y = rows[k].years[y], crop = Y.need > 0 ? Y.got / Y.need : 1, m = Math.floor(tE * 12), f = tE * 12 - m, nx = rows[k].rows[Math.min(m + 1, rows[k].rows.length - 1)], sub = now.sub + (nx.sub - now.sub) * f, head = now.head + (nx.head - now.head) * f;
          F.u.position.z = -sub; F.face.paint(sub.toFixed(2) + '|' + head.toFixed(1), (x, W, H) => paintCut(x, W, H, sub, head, tiny ? 54 : 46)); const key = crop.toFixed(2); if (last[k] !== key) { last[k] = key; paintFarm(F, now, { crop }, s.ta); } F.crates.forEach((c, i) => { c.visible = i < Math.round(crop * 10); });
          const pumpOn = k === 0 && now.extra > 1 && s.ta > 0 && !s.done, wz = waterZ(head); for (let i = 0; i < 60; i++) { const u = (h1(i) + s.ta * 1.6) % 1; F.pour.at(i, F.wx + 0.50 + 0.04 * (h1(i + 3) - 0.5), -1.5 + 0.05 * (h1(i + 5) - 0.5), 0.17 - 0.15 * u * u, pumpOn ? 1 : 0.0001); } F.pour.done(60); for (let i = 0; i < 44; i++) { const u = (i / 44 + s.ta * 0.35) % 1; F.rise.at(i, F.cx + F.wx + 0.02 * Math.sin(i * 9), FY - 0.17, wz + (-sub - wz) * u, pumpOn ? 1 : 0.0001); } F.rise.done(44); F.ditch.scale.y = 0.25 + 0.75 * clamp((crop - 0.45) / 0.55, 0, 1);
        });
        lh.position.set(lx + 0.24, LEV.y - 0.06, LEV.z0 + LEV.h * pumpOf(p1)); const cur = drAt(rows[0], tE), wet = s.ta > 0 && !s.done ? (cur.dr ? p1.rain / 100 * 0.5 : 1) : 0, n = Math.round(420 * wet); for (let i = 0; i < n; i++) { const u = (h1(i) + s.ta * 0.9) % 1; rain.at(i, e0 + (e1 - e0) * h1(i + 50), -1.9 + 3.8 * h1(i + 90), 4.6 * (1 - u) - 0.1, [0.8, 0.8, 11]); } rain.done(n);
        const Vd = s.done ? droughtVerdict(p1) : null; dl.show(Vd ? droughtDials(p1, Vd) : [{ sphere: 'air' }, { sphere: 'water' }, { sphere: 'life' }, { sphere: 'rock' }], Vd ? Math.floor((s.after || 0) / 0.8) + 1 : 0);
      };
    }, { focus: [0, 0, -1.5], radius: tiny ? 8 : 12, env: 0.7, key: 2.5, light: [-4, -7, 7], frame: tiny ? [[-6.15, -2.6, -7.9], [5.5, 0, 2.3]] : [[-9.8, -2.6, -7.9], [8.9, 0, 2.6]], view: { theta: -1.5708, phi: 0.09 } });
    G.draw(g, S, sc, { bg: '#BFD6E6' });
    const hp = [L1.lev + 0.24, LEV.y - 0.14, LEV.z0 + LEV.h * pumpOf(p)]; G.handle(g, S, hp, 'pump', { r: tiny ? 11 : 14 });
    const yr = Math.min(9, Math.floor(t)) , cm = v => Math.round(v * 100), hd = v => (v < -0.05 ? '−' + Math.abs(v).toFixed(1) : '0.0') + ' m';
    if (!tiny) { const lab = [], lv = G.at(S, [L1.lev, LEV.y, LEV.z0 - 0.35]); chip(g, lv.x, lv.y + 8, 'extra pumping, %', '#FFD36B'); [[r, 0], [q, 1]].forEach(([v, k]) => lab.push({ at: [L1.x[k] + L1.w / 2 - 0.6, FY - 0.05, waterZ(v.head)], text: 'water level ' + hd(v.head), side: 'b', colour: '#9FDCFF' })); G.labels(g, S, lab); }
    ['YOUR FARM', 'NEIGHBOUR'].forEach((nm, k) => { const a = G.at(S, [L1.x[k] + (tiny ? 0 : 0.6), 1, 2.35]); chip(g, a.x, a.y, (tiny && S.ta ? k ? 'NEIGHBOUR' : 'YOURS' : nm) + (S.ta ? (tiny ? ' · ' : ' · ground ') + (cm((k ? q : r).sub) ? '−' + cm((k ? q : r).sub) + ' cm' : '0 cm') : ''), k ? '#CFE3F2' : '#FFD36B', tiny ? 10.5 : 13); });
    const wetN = Math.max(0, dryEnd(p) - DRY0 - p.years);
    K0.header(g, V ? (V.ans === 'lower' ? 'Your ground lies ' + cm(V.sub) + ' cm lower, for good. The neighbour’s did not move' : 'Both farms lie as high as they did in year 1') : !S.ta ? 'Two farms, ' + p.years + ' dry year' + (p.years > 1 ? 's' : '') + ' coming. How much extra water will you pump?' : 'Year ' + yr + ': ' + (r.dr ? 'dry, only ' + p.rain + ' % of the normal rain' : yr < DRY0 ? 'normal rain' : 'the normal rain is back'),
      V ? (tiny ? 'your crops got ' + Math.round(V.crop * 100) + ' % of their water, the neighbour’s ' + Math.round(V.crop0 * 100) + ' %' : 'in the dry years your crops got ' + Math.round(V.crop * 100) + ' % of the water they needed, the neighbour’s ' + Math.round(V.crop0 * 100) + ' % · the plates show the order in which the spheres moved') : tiny ? 'surface true to size, depth drawn at a tenth' : 'the surface and the sinking are drawn true to size, the depth below at a tenth · the steel pipe stands on rock' + (wetN ? '' : ''));
  }
  const droughtDials = (p, V) => [{ sphere: 'air', big: p.rain < 100 ? '−' + (100 - p.rain) + ' % rain' : 'normal rain', small: 'for ' + p.years + ' year' + (p.years > 1 ? 's' : '') }, { sphere: 'water', big: V.low > 0.05 ? '−' + V.low.toFixed(1) + ' m' : '0 m', small: 'water level at its lowest' }, { sphere: 'life', big: Math.round(V.crop * 100) + ' %', small: 'of their water for the crops' }, { sphere: 'rock', big: V.sub > 0.005 ? '−' + Math.round(V.sub * 100) + ' cm' : '0 cm', small: 'clay squeezed, ground sunk' }];
  function onDrag(S, e) {
    if (e.phase !== 'move') return; const p = S.p, G = window.GL3, tiny = !!S._tiny;
    if (e.id === 'plume') { const L1 = earGeo(tiny), X = tiny ? L1.x[0] : L1.x[0] + 1.9, a = G.at(S, [X, -1.1, 1.2 + 0.8]), b = G.at(S, [X, -1.1, 1.2 + 4.0]), dx = b.x - a.x, dy = b.y - a.y, u = clamp(((e.x - a.x) * dx + (e.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1), v = Math.round(8 + 32 * u); if (v !== p.plume) { p.plume = v; setup(S); } return; }
    if (e.id === 'line') { const a = G.at(S, [-3, -4.12, 0.2]), b = G.at(S, [3, -4.12, 0.2]), dx = b.x - a.x, dy = b.y - a.y, u = clamp(((e.x - a.x) * dx + (e.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1), v = Math.round((-3 + 6 * u) * 4) / 4; if (v !== p.line) { p.line = v; setup(S); } return; }
    if (e.id === 'shelf') { const L1 = huGeo(tiny), X = km => coastX(L1, 0) - km * seaK(L1), a = G.at(S, [X(15), FY - 0.12, -3.0]), b = G.at(S, [X(120), FY - 0.12, -3.0]), dx = b.x - a.x, dy = b.y - a.y, u = clamp(((e.x - a.x) * dx + (e.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1), v = Math.round((15 + 105 * u) / 5) * 5; if (v !== p.shelf) { p.shelf = v; setup(S); } return; }
    if (e.id === 'pump') { const X = drGeo(tiny).lev + 0.24, a = G.at(S, [X, LEV.y - 0.14, LEV.z0]), b = G.at(S, [X, LEV.y - 0.14, LEV.z0 + LEV.h]), dx = b.x - a.x, dy = b.y - a.y, u = clamp(((e.x - a.x) * dx + (e.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1), v = Math.round(u * 20) / 20; if (v !== pumpOf(p)) { p.pump = v; setup(S); } }
  }
  /* ---------------- hurricane: one storm, two coasts, the sea cut open in front. Above the sea 1 unit = 5 m, below it 1 unit = 20 m ---------------- */
  const UP = 0.2, FLOOR = -3.5, HT0 = -15, HT1 = 4, STEEP = 15;                          // hours: the run; the neighbour's shelf, km
  function coastOf(S, k) { if (!k) return hurricaneOf(S); const p = S.p, key = [p.sst, p.rmax, p.speed].join('|'); if (S._h2 && S._h2.key === key) return S._h2; return (S._h2 = Object.assign({ key }, hurricaneRun({ sst: p.sst, rmax: p.rmax, speed: p.speed, shelf: STEEP, marsh: 0 }))); }
  const shelfKm = p => shelfOf(p.shelf).L;
  function hurricaneVerdict(p) {
    const at = (shelf, marsh) => hurricaneRun({ sst: p.sst, rmax: p.rmax, speed: p.speed, shelf, marsh }), a = at(shelfKm(p), p.marsh), b = at(STEEP, 0), gap = a.atCoast - b.atCoast, street = a.atTown - TOWN_Z;
    return { ans: gap > 0.15 ? 'mine' : gap < -0.15 ? 'theirs' : 'same', a: a.atCoast, b: b.atCoast, V: a.V, cat: a.cat, town: a.atTown, street: Math.max(0, street), street2: Math.max(0, b.atTown - TOWN_Z), dune: a.overwash };
  }
  const huGeo = tiny => tiny ? { w: 5.3, x: [-2.9, 2.9], land: 1.95 } : { w: 9.0, x: [-4.75, 4.75], land: 3.3 };
  const coastX = (L1, k) => L1.x[k] + L1.w / 2 - L1.land, seaK = L1 => (L1.w - L1.land - 0.25) / 120;            // x of the shore; units for a km of sea
  /* the ground's height, in units, d units landward (+) or seaward (−) of the shore */
  const groundAt = (d, Lkm, L1) => { if (d >= 0) return d < 0.30 ? 0.8 * d / 0.30 : d < 0.46 ? 0.8 : d < 0.62 ? 0.8 - 0.2 * (d - 0.46) / 0.16 : 0.6; const km = -d / seaK(L1), s = shelfOf(Lkm); return km <= Lkm ? -(0.1 * Math.min(1, km / 1.5) + 2.9 * Math.pow(km / Lkm, s.p)) : -3 - (km - Lkm) * 0.6; };
  function paintCoast(x, W, H, L1, Lkm, eta, town, rough) {      // the cut face, z from 1.4 down to −6.5; the shore at the right place
    const top = 2.2, Z = z => H * (top - z) / (top - FLOOR), sh = L1.w - L1.land, X = d => (sh + d) / L1.w * W, N = 220, D = i => -sh + i / N * L1.w; x.clearRect(0, 0, W, H);
    const lev = d => d < 0 ? eta * (0.30 + 0.70 * Math.exp(d / 1.6)) + rough * 0.05 * Math.sin(d * 9 + rough * 40) : d < 0.46 ? eta : town;
    // water first, then the ground over it
    x.beginPath(); x.moveTo(X(-sh), H); let on = false; for (let i = 0; i <= N; i++) { const d = D(i), l = lev(d) * UP, gz = groundAt(d, Lkm, L1); if (l > gz) { x.lineTo(X(d), Z(l)); on = true; } else x.lineTo(X(d), Z(gz)); } x.lineTo(W, H); x.closePath(); void on; const q = x.createLinearGradient(0, Z(1.2), 0, H); q.addColorStop(0, rough > 0.4 ? '#4F7F8C' : '#4FA3C0'); q.addColorStop(0.25, '#2A6E92'); q.addColorStop(1, '#0C2C48'); x.fillStyle = q; x.fill();
    x.save(); x.beginPath(); x.moveTo(0, H + 5); for (let i = 0; i <= N; i++) x.lineTo(X(D(i)), Z(groundAt(D(i), Lkm, L1))); x.lineTo(W, H + 5); x.closePath(); x.clip(); x.fillStyle = '#8A7657'; x.fillRect(0, 0, W, H); const tl = tile('sand'); for (let y = 0; y < H; y += 170) x.drawImage(tl, 0, 0, 1200, 170, 0, y, W, 171); x.fillStyle = 'rgba(70,52,34,.45)'; x.fillRect(0, 0, W, H); for (let b = 0; b < 9; b++) { x.strokeStyle = b % 2 ? 'rgba(40,28,16,.40)' : 'rgba(230,205,160,.22)'; x.lineWidth = 9; x.beginPath(); for (let i = 0; i <= N; i += 4) x.lineTo(X(D(i)), Z(Math.max(-3.2, groundAt(D(i), Lkm, L1) * 0.72) - 0.25 - b * 0.34)); x.stroke(); } x.restore();
    x.lineWidth = 7; x.strokeStyle = '#E3CF9C'; x.beginPath(); for (let i = 0; i <= N; i++) x.lineTo(X(D(i)), Z(groundAt(D(i), Lkm, L1)) + 3); x.stroke();
    x.lineWidth = 5; x.strokeStyle = 'rgba(235,250,255,.85)'; x.beginPath(); let pen = false; for (let i = 0; i <= N; i++) { const d = D(i), l = lev(d) * UP; if (l > groundAt(d, Lkm, L1) + 0.004) { pen ? x.lineTo(X(d), Z(l)) : x.moveTo(X(d), Z(l)); pen = true; } else pen = false; } x.stroke();
  }
  function drawHurricaneNew(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_6A, tiny = g.w < 480, L1 = huGeo(tiny), t = Math.min(S.th, HT1), V = S.done ? hurricaneVerdict(p) : null, eta = [0, 1].map(k => huAt(coastOf(S, k), t)), Lk = [shelfKm(p), STEEP]; S._tiny = tiny;
    const sc = G.scene(S, 'hurricane' + (tiny ? 'p' : ''), K => {
      const T = K.T; K.sky({ elevation: 32, azimuth: 215, haze: 0.45, clouds: 0.5, r: 90 });
      // the storm itself: bands of cloud wheeling in from the sea
      const st = K.screen(90, 40, { at: [0, 44, 12], rot: [Math.PI / 2, 0, 0], px: 1400, lit: false }); st.paint('storm', (x, W, H) => { const q = x.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#2A323C'); q.addColorStop(0.6, '#4C5863'); q.addColorStop(1, '#7E8A92'); x.fillStyle = q; x.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { const a = h1(i) * 9, r = 60 + 1000 * h1(i + 900), X = W * 0.40 + Math.cos(a + r * 0.006) * r, Y = H * 0.55 + Math.sin(a + r * 0.006) * r * 0.32; x.fillStyle = h1(i + 5) > 0.5 ? 'rgba(170,182,192,.10)' : 'rgba(18,24,30,.13)'; x.beginPath(); x.ellipse(X, Y, 60 + 90 * h1(i + 7), 12 + 18 * h1(i + 8), Math.sin(a) * 0.3, 0, TAU); x.fill(); } }); st.material.transparent = true;
      K.box([60, 10, 8], 'matt', { at: [0, 7.05, -4.12], cast: false, bevel: 0, m: { color: '#22333E', roughness: 1 } }); K.box([60, 14, 0.2], 'matt', { at: [0, FY - 7 + 4, -5.42], cast: false, bevel: 0, m: { color: '#4C4A48', roughness: 1 } });
      const sea = K.mesh(new T.PlaneGeometry(200, 90), 'matt', { at: [0, 47, -0.06], cast: false, m: { color: '#3F7287', roughness: 0.35 } });
      const coasts = L1.x.map((cx, k) => {
        const xs = coastX(L1, k), face = K.screen(L1.w, 2.2 - FLOOR, { at: [cx, FY, (2.2 + FLOOR) / 2], rot: [Math.PI / 2, 0, 0], px: tiny ? 900 : 1400, lit: false }); face.material.transparent = true;
        // the land behind the cut: beach, dune, the street
        const nd = 46, geo = new T.PlaneGeometry(L1.land + 1.0, 4, nd, 6), P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const d = P.getX(i) + (L1.land + 1.0) / 2 - 1.0, y = P.getY(i); P.setZ(i, Math.max(-2, groundAt(d * (d < 0 ? 0.25 : 1), 90, L1)) + (d > 0.28 && d < 0.5 ? 0.05 * Math.sin(y * 5) : 0)); } geo.computeVertexNormals(); const C = new Float32Array(P.count * 3), col = new T.Color(); for (let i = 0; i < P.count; i++) { const d = P.getX(i) + (L1.land + 1.0) / 2 - 1.0; col.set(d < 0.5 ? '#E2CE9A' : mixH('#7C9A55', '#93A866', h1(i))); C[i * 3] = col.r; C[i * 3 + 1] = col.g; C[i * 3 + 2] = col.b; } geo.setAttribute('color', new T.BufferAttribute(C, 3)); K.mesh(geo, 'matt', { at: [xs + (L1.land + 1.0) / 2 - 1.0, 0, 0], m: { color: '#FFFFFF', vertexColors: true, roughness: 1 } });
        K.box([L1.land - 0.75, 0.42, 0.012], 'matt', { at: [xs + 0.75 + (L1.land - 0.75) / 2, -0.45, 0.608], bevel: 0, cast: false, m: { color: '#55595E' } });
        // the houses are 8 m high, true to the height scale
        const nh = tiny ? 2 : 3, hs = []; for (let i = 0; i < nh * 2; i++) { const row = i >= nh, w = tiny ? 0.46 : 0.50, h = K.group({ at: [xs + (tiny ? 0.98 : 1.12) + (i % nh) * (tiny ? 0.62 : 0.86), row ? 0.75 : -1.28, 0.60] }), sc0 = h.scale.set(tiny ? 1.15 : 1.5, 1.5, 2), wall = ['#E8E1D2', '#C9D8DC', '#E3C9A8', '#D9D3E0'][(i + k) % 4]; K.box([w, 0.6, 0.52], 'matt', { in: h, at: [0, 0, 0.26], m: { color: wall } }); [-1, 1].forEach(a => K.box([w * 0.66, 0.68, 0.035], 'matt', { in: h, at: [a * w * 0.24, 0, 0.64], rot: [0, a * 0.72, 0], m: { color: i % 2 ? '#7A3F35' : '#4B5560' } })); K.box([w * 0.9, 0.56, 0.20], 'matt', { in: h, at: [0, 0, 0.60], m: { color: wall } }); [[-0.13, 0.38], [0.13, 0.38], [0.13, 0.14]].forEach(([a, z]) => K.box([0.10, 0.02, 0.12], 'glass', { in: h, at: [a, -0.305, z], m: { color: '#2E4256', opacity: 0.95 } })); K.box([0.10, 0.02, 0.20], 'wood', { in: h, at: [-0.13, -0.305, 0.10] }); void sc0; hs.push(h); }
        // a lighthouse on the dune, 20 m, and palms that lean with the wind
        const lh = K.group({ at: [xs + 0.40, 1.2, 0.76] }); K.lathe([[0.17, 0], [0.11, 1.5], [0.15, 1.52], [0.15, 1.58], [0, 1.58]], 'matt', { in: lh, m: { color: '#F3EFE6' } }); [0.35, 0.95].forEach(z => K.lathe([[0.158 - z * 0.04, z], [0.146 - z * 0.04, z + 0.3]], 'matt', { in: lh, m: { color: '#C4392E', side: T.DoubleSide } })); K.cyl(0.085, 0.20, 'glass', { in: lh, at: [0, 0, 1.58], m: { color: '#FFE9A8', opacity: 0.9 } }); K.lathe([[0.13, 0], [0, 0.13]], 'matt', { in: lh, at: [0, 0, 1.78], m: { color: '#C4392E' } });
        const palms = [[0.64, -1.80, 1.45], [0.70, 0.1, 1.7], [L1.land - 0.18, -1.7, 1.5]].map(([d, y, h], n) => { const u = K.group({ at: [xs + d, y, 0.60] }); u.scale.set(1.35, 1.35, 1); K.tube([[0, 0, 0], [0.03, 0, h * 0.5], [0, 0, h]], 0.022, 'matt', { in: u, m: { color: '#7A6248' } }); const fr = K.swarm(11, (() => { const q = new T.PlaneGeometry(0.42, 0.09, 6, 1), P = q.attributes.position; for (let i = 0; i < P.count; i++) { const X = P.getX(i) + 0.21; P.setXYZ(i, X, P.getY(i) * (1 - X * 1.9), 0.10 * Math.sin(X * 5) - X * X * 1.1); } q.computeVertexNormals(); return q; })(), 'matt', { in: u, m: { color: '#4C7F3A', side: T.DoubleSide } }), qt = new T.Quaternion(), up = new T.Vector3(0, 0, 1); for (let i = 0; i < 11; i++) fr.at(i, 0, 0, h, 1, qt.setFromAxisAngle(up, i * 2.4 + n).clone()); fr.done(11); return u; });
        // the tide staff on its pier, painted in metres, with a pointer that stays at the highest water
        const px = xs - 0.12; K.rod([px + 0.42, FY + 0.35, 0.82], [px - 0.35, FY + 0.35, 0.82], 0.03, 'wood'); K.cyl(0.04, 2.8, 'wood', { at: [px, FY + 0.35, -0.8] }); const sf = K.screen(0.42, 2.0, { at: [px, FY - 0.10, 1.0], rot: [Math.PI / 2, 0, 0], px: 240, lit: false }); sf.paint('s', (x, W, H) => { x.fillStyle = '#FBF9F2'; x.fillRect(0, 0, W, H); for (let m = 0; m <= 10; m++) { const y = H * (1 - m / 10); x.fillStyle = m % 2 ? '#1D2733' : '#C62828'; x.fillRect(0, y - 6, W * 0.34, 12); if (m % 2 === 0 && m) text(x, String(m), W * 0.94, y + (m === 10 ? 50 : 0), '700 120px ' + SANS, '#1D2733', 'right'); } }); const mark = K.box([0.60, 0.03, 0.035], 'glow', { at: [px, FY - 0.13, 0], m: { color: '#FFB020' } });
        // the sea and the flood behind the cut
        const wg = new T.PlaneGeometry(L1.w, 3.98, 70, 10), wm = K.mesh(wg, 'liquid', { at: [cx, 0.01, 0], cast: false, order: 3, m: { color: '#3E7F97', opacity: 0.86, roughness: 0.12, side: T.DoubleSide } });
        const run = K.swarm(120, 0.030, 'glow', { seg: 8, cast: false, m: { color: '#DDF6FF' } }), marsh = K.swarm(260, new T.ConeGeometry(0.014, 0.24, 4).rotateX(Math.PI / 2).translate(0, 0, 0.12), 'matt', { cast: false, m: { color: '#6F9A3E' } });
        return { cx, xs, face, wm, wg, run, mark, palms, hs, marsh, last: '' };
      });
      K.box([0.10, 4.2, 6.6], 'matt', { at: [0, 0.1, -0.9], bevel: 0.02, cast: false, m: { color: '#23282F' } });
      const rain = K.swarm(1100, 0.014, 'glow', { seg: 5, cast: false, m: { color: '#D5E6EE' } }), dl = dials(K, { at: [0, FY - 1.2, -5.30], w: tiny ? 11.2 : 18.6, gap: tiny ? 0.16 : 0.30, h: 1.35 }), edge = K.mesh(new T.TorusGeometry(0.10, 0.03, 10, 30), 'gold', {}); edge.rotation.x = Math.PI / 2; void sea;
      return s => {
        const q = s.p, tt = Math.min(s.th, HT1), storm = s.ta ? clamp(1 - Math.max(0, Math.abs(tt) - 1.5) / 13, 0, 1) : 0, wind = 0.25 + 0.75 * storm; st.material.opacity = 0.15 + 0.85 * storm;
        coasts.forEach((c, k) => {
          const L = k ? STEEP : shelfKm(q), R = coastOf(s, k), e = huAt(R, tt), town = k ? e : townLevel(e, q), shown = town > TOWN_Z ? town : 0, rough = storm, ph = Math.floor(s.ta * 8);
          c.face.paint([L, e.toFixed(2), shown.toFixed(2), storm > 0.05 ? ph : 0].join('|'), (x, W, H) => paintCoast(x, W, H, L1, L, e, shown, storm > 0.05 ? 0.15 + 0.85 * storm : 0.1));
          const P = c.wg.attributes.position, sh = L1.w - L1.land; for (let i = 0; i < P.count; i++) { const d = P.getX(i) + L1.w / 2 - sh, y = P.getY(i), l = d < 0 ? e * (0.30 + 0.70 * Math.exp(d / 1.6)) : d < 0.46 ? e : shown, gz = groundAt(d, L, L1); P.setZ(i, (l * UP > gz - 0.02 ? l * UP : -0.6) + (d < 0.3 ? (0.02 + 0.10 * storm) * Math.sin(d * 5 - s.ta * 3 + y * 0.8) * (d < 0 ? 1 : 0.3) : 0.006 * Math.sin(d * 8 + s.ta * 4 + y * 3) * (shown ? 1 : 0))); } P.needsUpdate = true; c.wg.computeVertexNormals();
          let hi = e; R.tide.hist.forEach(o => { if (o.t <= tt && o.t >= HT0) hi = Math.max(hi, o.eta); }); c.mark.position.z = hi * UP;
          c.palms.forEach((u, n) => { u.rotation.y = 0.62 * wind * (s.ta ? 1 : 0.1) + 0.06 * wind * Math.sin(s.ta * 7 + n * 2); });
          // the water's path: in along the top, and, where there is depth to do it, back out along the floor
          const back = 1 - 0.85 * clamp((L - STEEP) / 105, 0, 1), sk = seaK(L1), reach = Math.min(L * sk, sh - 0.3) * 0.96; for (let i = 0; i < 120; i++) { const u = (h1(i) + s.ta * (0.05 + 0.13 * storm)) % 1, ret = h1(i + 77) < back; let d, z; if (u < 0.5) { d = -reach * (1 - u * 2); z = Math.min(-0.05, groundAt(d, L, L1) * (0.10 + 0.25 * h1(i + 9))) + (d > -1.5 ? e * UP : 0) * 0.6; } else if (ret) { d = -reach * (u - 0.5) * 2; z = groundAt(d, L, L1) * (0.90 - 0.12 * h1(i + 19)); } else { d = -0.05 - 1.1 * h1(i + 29) * (1.2 - u); z = groundAt(d, L, L1) * h1(i + 39) + e * UP * h1(i + 49); } c.run.at(i, c.xs + d, FY - 0.06, z, storm > 0.03 && !s.done ? 1 : 0.0001); } c.run.done(120);
          const mk = k ? 0 : q.marsh / 10, nm = Math.round(260 * mk); for (let i = 0; i < nm; i++) c.marsh.at(i, c.xs + 0.52 + 0.36 * h1(i), -1.9 + 3.7 * h1(i + 400), 0.60, 0.8 + 0.7 * h1(i + 8)); c.marsh.done(nm);
        });
        edge.position.set(coasts[0].xs - shelfKm(q) * seaK(L1), FY - 0.10, -3.0); const n = Math.round(1100 * Math.max(0, storm - 0.1)); for (let i = 0; i < n; i++) { const u = (h1(i) + s.ta * 1.7) % 1; rain.at(i, L1.x[0] - L1.w / 2 + (L1.x[1] - L1.x[0] + L1.w) * h1(i + 50) + 1.2 * u, -1.9 + 3.8 * h1(i + 90), 3.9 * (1 - u), [2.6, 0.7, 5]); } rain.done(s.done ? 0 : n);
        const Vd = s.done ? hurricaneVerdict(q) : null; dl.show(Vd ? huDials(q, Vd) : [{ sphere: 'water' }, { sphere: 'air' }, { sphere: 'rock' }, { sphere: 'life' }], Vd ? Math.floor((s.after || 0) / 0.8) + 1 : 0);
      };
    }, { focus: [0, 0, -1.5], radius: tiny ? 8 : 12, env: 0.7, key: 2.2, light: [-4, -7, 7], frame: tiny ? [[-5.6, -2.6, -5.5], [5.6, 0, 3.2]] : [[-9.35, -2.6, -5.6], [9.35, 0, 3.0]], view: { theta: -1.5708, phi: 0.10 } });
    G.draw(g, S, sc, { bg: '#8FA0AC' });
    const ex = coastX(L1, 0) - Lk[0] * seaK(L1); G.handle(g, S, [ex, FY - 0.12, -3.0], 'shelf', { r: tiny ? 11 : 14 }); { const a = G.at(S, [ex, FY - 0.12, -3.0]); chip(g, a.x + (Lk[0] > 70 ? 0 : 0), a.y - 26, 'shallow out to ' + Lk[0] + ' km', '#FFD36B', tiny ? 11 : 12.5); }
    ['YOUR COAST', 'NEIGHBOUR'].forEach((nm, k) => { const a = G.at(S, [L1.x[k] - (tiny ? 0 : 1.6), 1, 2.9]); chip(g, a.x, a.y, (tiny && S.ta ? k ? 'NEIGHBOUR' : 'YOURS' : nm) + (S.ta ? ' · sea +' + Math.max(0, eta[k]).toFixed(1) + ' m' : ''), k ? '#CFE3F2' : '#FFD36B', tiny ? 11 : 13); });
    K0.header(g, V ? (V.ans === 'same' ? 'The sea rose ' + V.b.toFixed(1) + ' m on both coasts' : 'The sea rose ' + V.a.toFixed(1) + ' m on your coast, ' + V.b.toFixed(1) + ' m on your neighbour’s') : !S.ta ? 'One hurricane, two coasts. How far out is your sea shallow?' : t < 0 ? Math.ceil(-t) + ' hour' + (Math.ceil(-t) > 1 ? 's' : '') + ' until the storm comes ashore' : 'The storm is ashore',
      V ? (V.street > 0 ? 'your street, 3 m above the sea, stood under ' + V.street.toFixed(1) + ' m of water' : 'your street, 3 m above the sea, stayed dry') + (tiny ? '' : ' · the amber mark on each staff is the highest water') : tiny ? 'above the sea drawn 4 times larger than below' : 'heights above the sea are drawn 4 times larger than depths, and widths far smaller · the houses are 8 m high');
  }
  const huDials = (p, V) => [{ sphere: 'water', big: p.sst.toFixed(1) + ' °C', small: 'warm sea feeds the storm' }, { sphere: 'air', big: V.V.toFixed(0) + ' m/s', small: V.cat ? 'wind, category ' + V.cat : 'wind, below hurricane force' }, { sphere: 'rock', big: V.dune ? 'dune gone' : 'dune held', small: V.dune ? 'the sea came over its 4 m' : 'it stands 4 m high' }, { sphere: 'life', big: V.street > 0 ? V.street.toFixed(1) + ' m' : 'dry', small: V.street > 0 ? 'of salt water in the street' : 'the street stayed above the sea' }];
  /* ---------------- wildfire: the student's valley, the line the bulldozers cut, and a twin valley that never burned. 1 unit = 1 km ---------------- */
  const POOL = 2500, WF_FIRE = 11, WF_RAIN = 6, WF_END = WF_FIRE + WF_RAIN + 0.6;             // m³ in a swimming pool; the run in seconds
  const poolsOf = mm => mm / 1000 * WF.size * WF.size * 1e6 / POOL;                            // 1 mm over the 64 km² valley = 25.6 pools
  function wfVerdict(p) {
    const Fi = fireOf({ p }), ha = burnedHa(Fi, FIRE_H), f = ha / (WF.size * WF.size * 100), shed = scsRunoff(p.storm, CN_BURNED), soak = scsRunoff(p.storm, CN_FOREST), mine = f * shed + (1 - f) * soak, none = burnedHa(fireOf({ p: Object.assign({}, p, { line: null }) }), FIRE_H), k = soak > 0 ? mine / soak : mine > 0.1 ? Infinity : 1;
    const small = mine < 0.1 && soak < 0.1, li = clamp(Math.floor((p.line + WF.size / 2) / (WF.size / WF.n)), 0, WF.n - 2); let past = 0; for (let j = 0; j < WF.n; j++) for (let i = li + 4; i < WF.n; i++) if (Fi.T[j * WF.n + i] <= FIRE_H) past++;
    return { ans: small ? 'same' : k < 0.9 ? 'less' : k <= 1.1 ? 'same' : k <= 20 ? 'more' : 'many', ha, share: f, mm: mine, mmTwin: soak, shed, pools: poolsOf(mine), pools0: poolsOf(soak), k, none, round: p.line != null && past > 40, small };
  }
  const DAYS = { mild: { temp: 22, rh: 50, wind: 10, dry: 4 }, hot: { temp: 35, rh: 15, wind: 30, dry: 9 }, black: { temp: 46.4, rh: 6, wind: 45, dry: 10 } };
  const wfTop = p => Math.max(100, Math.ceil(poolsOf(scsRunoff(p.storm, CN_BURNED)) / 100) * 100);            // the tanks' scale, in pools
  const kTimes = k => k === Infinity ? 'far more than' : k >= 10 ? Math.round(k) + ' times' : k.toFixed(1) + ' times';
  const wfGeo = tiny => tiny ? { tank: [4.95, 6.3], ty: -2.9, dialX: 1.2, dialW: 11.4 } : { tank: [5.0, 6.5], ty: -3.1, twin: [7.0, 1.9], s: 0.5, dialX: 2.2, dialW: 13.4 };
  function drawWildfireNew(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_6A, tiny = g.w < 480, L1 = wfGeo(tiny), ph = wfPhase(S.tw), V = S.done ? wfVerdict(p) : null, Fi = fireOf(S); S._tiny = tiny;
    const sc = G.scene(S, 'wildfire' + (tiny ? 'p' : ''), K => {
      const T = K.T, n = WF.n, d = WF.size / n, n3 = A.noise3; K.sky({ elevation: 26, azimuth: 250, haze: 0.62, clouds: 0.18, r: 90 }); K.terrain(90, 70, 160, 120, (a, b) => { const x = (a - 0.5) * 90, y = (b - 0.5) * 70, r1 = Math.max(0, Math.hypot(x * 0.6, Math.max(0, y + 12)) - 13); return -0.55 + Math.min(9, 0.42 * r1) * (0.35 + 0.9 * n3(x * 0.16 + 5, y * 0.16, 6)); }, (a, b, z) => mixH(mixH('#B7A878', '#98A06A', n3(a * 40, b * 40, 1)), mixH('#6F7C5A', '#8E8C86', clamp(z / 7, 0, 1)), clamp((z + 0.4) / 1.2, 0, 1)), { at: [3, 20, 0], cast: false });
      const tree = (() => { const P0 = [], N0 = [], C0 = []; [[0.0, 0.055, 0.075], [0.045, 0.042, 0.065], [0.085, 0.028, 0.06]].forEach(([z, r, h], q) => { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, b = (i + 1) / 7 * TAU, w = 1 + 0.22 * Math.sin(i * 5 + q); P0.push(Math.cos(a) * r * w, Math.sin(a) * r * w, z + 0.02, Math.cos(b) * r, Math.sin(b) * r, z + 0.02, 0, 0, z + h + 0.02); const c = Math.cos((a + b) / 2), s = Math.sin((a + b) / 2); for (let k = 0; k < 3; k++) N0.push(c * 0.8, s * 0.8, 0.6); C0.push(0.55, 0.55, 0.55, 0.55, 0.55, 0.55, 1.1, 1.1, 1.1); } }); const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array(P0), 3)); q.setAttribute('normal', new T.BufferAttribute(new Float32Array(N0), 3)); q.setAttribute('color', new T.BufferAttribute(new Float32Array(C0), 3)); return q; })();
      const base = (x, y) => { const z = wfHeight(x, y), v = n3(x * 3, y * 3, 2); return wfCreek(x, y) ? '#7FA9B8' : wfTown(x, y) ? '#A9A08C' : z < 0.32 ? mixH('#A9B062', '#C2B46C', v) : mixH('#4F6B38', '#6B7A45', v); };
      const valley = (o, full) => { const u = K.group(o), m = K.terrain(WF.size, WF.size, 112, 112, (a, b) => wfHeight((a - 0.5) * WF.size, (b - 0.5) * WF.size), (a, b) => base((a - 0.5) * WF.size, (b - 0.5) * WF.size), { in: u, skirt: -0.5 });
        const L = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, x = -4 + (i + 0.5) * d, y = -4 + (j + 0.5) * d, z = wfHeight(x, y); if (wfCreek(x, y) || wfTown(x, y)) continue; const forest = z >= 0.32, m2 = forest ? 2 : h1(k) > 0.93 ? 1 : 0; for (let q = 0; q < m2; q++) { const X = x + (h1(k * 3 + q) - 0.5) * d, Y = y + (h1(k * 5 + q + 9) - 0.5) * d; L.push([k, X, Y, wfHeight(X, Y), 0.8 + 0.75 * h1(k * 7 + q)]); } }
        const tr = K.swarm(L.length, tree, 'matt', { in: u, cast: full, m: { color: '#FFFFFF', roughness: 1, vertexColors: true, side: T.DoubleSide } }); L.forEach((t, i) => { tr.at(i, t[1], t[2], t[3] - 0.01, t[4]); tr.tint(i, ['#3E6B34', '#4C7A3A', '#355E30', '#587F3E'][i % 4]); }); tr.done(L.length);
        const H = []; for (let i = 0; i < 46; i++) { const x = 2.45 + 1.25 * h1(i + 5), y = 0.10 + 0.95 * h1(i + 55); if (!wfCreek(x, y)) H.push([x, y, wfHeight(x, y), h1(i)]); } const hs = K.swarm(H.length, new T.BoxGeometry(0.075, 0.055, 0.05).translate(0, 0, 0.025), 'matt', { in: u, m: { color: '#FFFFFF' } }), rf = K.swarm(H.length, new T.ConeGeometry(0.058, 0.035, 4).rotateX(Math.PI / 2).rotateZ(Math.PI / 4).translate(0, 0, 0.066), 'matt', { in: u, m: { color: '#FFFFFF' } }); H.forEach((q, i) => { hs.at(i, q[0], q[1], q[2], 1); rf.at(i, q[0], q[1], q[2], 1); hs.tint(i, '#E9E2D2'); rf.tint(i, i % 2 ? '#A5452F' : '#5D6B7C'); }); hs.done(H.length); rf.done(H.length);
        const cp = []; for (let i = 0; i <= 80; i++) { const x = -4 + i / 10, y = -0.25 * Math.sin(x * 0.6); cp.push([x, y, wfHeight(x, y) + 0.012]); } const cr = K.tube(cp, 0.035, 'gloss', { in: u, steps: 200, cast: false, m: { color: '#6FB6D8', roughness: 0.15 } }); return { u, m, L, tr, H, hs, rf, cr }; };
      const me = valley({}, true), tw = L1.twin ? valley({ at: [L1.twin[0], L1.twin[1], -0.25], scale: 1 }, false) : null; if (tw) tw.u.scale.setScalar(L1.s);
      const fl = K.swarm(420, new T.ConeGeometry(0.030, 0.16, 5).rotateX(Math.PI / 2).translate(0, 0, 0.08), 'glow', { cast: false, m: { color: '#FF9A2E' } }), smoke = [0, 1, 2, 3].map(i => K.puffs(24, { at: [0, 0, 0], size: 0.62, rise: 2.3, spread: 0.30, life: 4, color: ['#4A4440', '#6A625C'][i % 2], alpha: 0.85, seed: 3 + i }));
      const cut = K.swarm(n * 2, new T.BoxGeometry(2.1 * d, 0.55 * d, 0.014), 'matt', { cast: false, m: { color: '#D9B27C', roughness: 1 } }), doz = [0, 1, 2].map(i => { const u = K.group(); K.box([0.13, 0.16, 0.07], 'gloss', { in: u, at: [0, 0, 0.06], m: { color: '#F2B705' } }); K.box([0.09, 0.07, 0.07], 'glass', { in: u, at: [0, -0.02, 0.12], m: { color: '#2A3440', opacity: 0.9 } }); K.box([0.18, 0.02, 0.07], 'steel', { in: u, at: [0, 0.11, 0.05] }); u.scale.setScalar(tiny ? 1.9 : 1.5); return u; });
      // two glass tanks: each catches what its creek carries away after the storm
      const tanks = L1.tank.map((x, k) => { const u = K.group({ at: [x, L1.ty, -0.52] }), R = 0.56, H = 3.3; K.lathe([[R, 0], [R, H], [R - 0.03, H], [R - 0.03, 0.03], [0, 0.03]], 'glass', { in: u, order: 6 }); K.cyl(R + 0.10, 0.10, 'castIron', { in: u, at: [0, 0, -0.10] }); const w = K.cyl(R - 0.05, 1, 'gloss', { in: u, at: [0, 0, 0.03], bevel: 0, m: { color: k ? '#2F9BD0' : '#9A6B35', roughness: 0.2 } }), sl = K.screen(0.80, H, { in: u, at: [0, -R - 0.03, H / 2], rot: [Math.PI / 2, 0, 0], px: 260, lit: false }); sl.material.transparent = true; return { u, w, sl, H }; });
      const rain = K.swarm(1500, 0.010, 'glow', { seg: 5, cast: false, m: { color: '#D8ECF6' } }), dl = dials(K, { at: [L1.dialX, -6.1, -0.52], w: L1.dialW, gap: 0.24, h: 1.35 });
      let last = '', key = ''; const col = new T.Color(), q4 = new T.Quaternion();
      return s => {
        const q = s.p, F = fireOf(s), P1 = wfPhase(s.tw), h = P1.h, hk = F.key + '|' + (s.ta ? Math.round(h * 12) : -1);
        if (hk !== key) { key = hk; const c = me.m.geometry.attributes.color, P = me.m.geometry.attributes.position; for (let i = 0; i < c.count; i++) { const x = P.getX(i), y = P.getY(i), a = clamp(Math.floor((x + 4) / d), 0, n - 1), b = clamp(Math.floor((y + 4) / d), 0, n - 1), t = s.ta ? F.T[b * n + a] : 99, k = base(x, y), age = h - t; col.set(age < 0 || wfCreek(x, y) ? k : age < 0.35 ? '#8A3A12' : mixH('#2A2522', '#4A423B', h1(i))); c.setXYZ(i, col.r, col.g, col.b); } c.needsUpdate = true;
          me.L.forEach((t, i) => { const age = s.ta ? h - F.T[t[0]] : -1, on = age >= 0; me.tr.at(i, t[1], t[2], t[3] - 0.01, on ? age < 0.35 ? [t[4], t[4], t[4]] : [t[4] * 0.26, t[4] * 0.26, t[4] * 0.85] : t[4]); me.tr.tint(i, on ? age < 0.35 ? '#E0701E' : '#1E1A18' : ['#3E6B34', '#4C7A3A', '#355E30', '#587F3E'][i % 4]); }); me.tr.done(me.L.length);
          me.H.forEach((t, i) => { const a = clamp(Math.floor((t[0] + 4) / d), 0, n - 1), b = clamp(Math.floor((t[1] + 4) / d), 0, n - 1), on = s.ta && F.T[b * n + a] <= h; me.hs.tint(i, on ? '#3A3430' : '#E9E2D2'); me.rf.tint(i, on ? '#26211E' : i % 2 ? '#A5452F' : '#5D6B7C'); }); }
        // the front: flames where the fire arrived within the last few minutes
        const B = []; if (s.ta && P1.phase === 'fire') for (let k = 0; k < F.T.length; k++) { const a = h - F.T[k]; if (a >= 0 && a < 0.35) B.push(k); } const nf = Math.min(420, B.length * 2); for (let i = 0; i < nf; i++) { const k = B[Math.floor(i / nf * B.length)], x = -4 + (k % n + h1(i + 3)) * d, y = -4 + (Math.floor(k / n) + h1(i + 13)) * d; fl.at(i, x, y, wfHeight(x, y) + 0.05, (0.8 + 0.7 * h1(i)) * (0.75 + 0.35 * Math.sin(s.ta * 17 + i * 2.3))); fl.tint(i, ['#FFB03A', '#FF7A1E', '#FFD766'][i % 3]); } fl.done(nf);
        smoke.forEach((u, i) => { u.emit = B.length ? 1 : 0; if (B.length) { const k = B[Math.floor((i + 0.5) / 4 * B.length)], x = -4 + (k % n + 0.5) * d, y = -4 + (Math.floor(k / n) + 0.5) * d; u.position.set(x, y, wfHeight(x, y) + 0.1); } u.step(s.ta); });
        const X = q.line == null ? -99 : -4 + (clamp(Math.floor((q.line + 4) / d), 0, n - 2) + 1) * d, reach = Math.min(8, s.ta ? h * DOZER : 0), nc = q.line == null ? 0 : Math.floor(reach / d * 2); for (let i = 0; i < n * 2; i++) { const y = -4 + (i + 0.5) * d / 2; cut.at(i, X, y, wfHeight(X, y) + 0.016, i < nc ? 1 : 0.0001); } cut.done(n * 2); doz.forEach((u, i) => { const y = -4.0 + Math.max(0, reach) - i * 0.30 - (reach ? 0 : 0.1); u.visible = q.line != null; const y1 = Math.max(-4.55, y); u.position.set(X + (i - 1) * 0.13, y1, y1 < -4 ? -0.02 + wfHeight(X, -4) : wfHeight(X, y1) + 0.01); });
        // the storm: the same rain on both valleys, and the creeks run into the tanks
        const st = P1.phase === 'storm' ? P1.s : P1.phase === 'fire' ? 0 : 1, V1 = wfVerdict(q), top = wfTop(q), nr = P1.phase === 'storm' && P1.s < 0.7 ? Math.round(1500 * clamp(q.storm / 90, 0.25, 1)) : 0; for (let i = 0; i < nr; i++) { const a = h1(i + 7) < (tw ? 0.72 : 1), u = (h1(i) + s.ta * 1.5) % 1; rain.at(i, a ? -4 + 8 * h1(i + 50) : L1.twin[0] + (h1(i + 50) - 0.5) * 8 * L1.s, a ? -4 + 8 * h1(i + 90) : L1.twin[1] + (h1(i + 90) - 0.5) * 8 * L1.s, 3.6 * (1 - u), [0.8, 0.8, 10]); } rain.done(nr);
        me.cr.material.color.set(mixH('#6FB6D8', '#8A6A40', clamp(st * 3, 0, 1) * clamp(V1.share * 4, 0, 1))); me.cr.scale.z = 1; tanks.forEach((t, k) => { const v = (k ? V1.pools0 : V1.pools) * ease2(clamp((st - 0.12) / 0.88, 0, 1)); t.w.scale.z = Math.max(0.004, Math.min(1, v / top) * (t.H - 0.05)); if (last !== top + '') { t.sl.paint('t' + top, (x, W, H) => { x.clearRect(0, 0, W, H); for (let i = 0; i <= 4; i++) { const y = H * (1 - i / 4 * 0.985) - 4; x.fillStyle = '#F6F8FA'; x.fillRect(0, y - 3, W * 0.22, 7); if (i) { x.lineWidth = 9; x.strokeStyle = 'rgba(10,16,24,.85)'; x.font = '700 66px ' + SANS; x.textAlign = 'left'; x.textBaseline = 'middle'; const s1 = fmtN(top * i / 4); x.strokeText(s1, W * 0.28, y + (i === 4 ? 34 : 0)); text(x, s1, W * 0.28, y + (i === 4 ? 34 : 0), '700 66px ' + SANS, '#FFFFFF'); } } }); } }); last = top + '';
        void q4; const Vd = s.done ? V1 : null; dl.show(Vd ? wfDials(q, Vd) : [{ sphere: 'air' }, { sphere: 'life' }, { sphere: 'rock' }, { sphere: 'water' }], Vd ? Math.floor((s.after || 0) / 0.8) + 1 : 0);
      };
    }, { focus: [2.5, 0, 0], radius: 8.5, env: 0.62, key: 2.6, light: [-6, -5, 6], frame: tiny ? [[-4.3, -6.3, -0.5], [6.9, 3.2, 1.6]] : [[-4.3, -6.2, -0.5], [9.2, 3.8, 2.0]], view: { theta: -1.5708, phi: 0.52 } });
    G.draw(g, S, sc, { bg: '#BFC9CC' });
    if (p.line != null) { const hp = [p.line, -4.12, 0.2]; G.handle(g, S, hp, 'line', { r: tiny ? 11 : 14 }); const a = G.at(S, hp); chip(g, a.x + (tiny ? 62 : 74) * (p.line > 1.6 && tiny ? -1 : 1), a.y, S.ta && ph.phase === 'fire' ? 'cutting the line' : 'your firebreak', '#FFD36B', tiny ? 11 : 12.5); }
    { const st = ph.phase === 'fire' ? 0 : ph.phase === 'storm' ? ph.s : 1, V1 = st ? wfVerdict(p) : null; ['YOURS', 'TWIN'].forEach((nm, k) => { const a = G.at(S, [L1.tank[k], L1.ty, 2.62]); chip(g, a.x + (tiny ? k ? 10 : -16 : 0), a.y - 8, V ? (k ? 'TWIN ' : 'YOU ') + fmtN(k ? V.pools0 : V.pools) : nm, k ? '#CFE3F2' : '#FFD36B', tiny ? 10.5 : 12); }); void V1; if (L1.twin) { const a = G.at(S, [L1.twin[0], L1.twin[1] + 2.0, 0.9]); chip(g, a.x, a.y - 12, 'the twin valley, never burned', '#CFE3F2', 12); } }
    const ha = burnedHa(Fi, ph.h);
    K0.header(g, V ? (V.small ? 'Both creeks stayed as they were: the ground drank all of this small rain' : 'Your creek carried ' + fmtN(V.pools) + ' pools of water, the twin’s ' + fmtN(V.pools0)) : !S.ta ? 'Fire in the west, wind towards the town. Where shall the bulldozers cut?' : ph.phase === 'fire' ? 'Hour ' + Math.floor(ph.h) + ': ' + fmtN(ha) + ' hectares burned' : 'The fire is out. Now ' + p.storm + ' mm of rain falls on both valleys',
      V ? (V.round ? 'the fire got round the unfinished line' : 'the line held') + ': ' + Math.round(V.share * 100) + ' % of the valley burned' + (tiny ? '' : ', ' + Math.round(V.none / 64) + ' % without a line') : tiny ? 'the valley is 8 km wide' : 'the valley is 8 km wide, its hills true to shape · the bulldozers cut 2 km an hour from south to north · trees and machines drawn too big, the twin at half size');
  }
  const ease2 = x => x * x * (3 - 2 * x);
  const wfDials = (p, V) => [{ sphere: 'air', big: p.temp.toFixed(0) + ' °C, ' + p.wind + ' km/h', small: 'hot, dry wind drove the fire' }, { sphere: 'life', big: Math.round(V.share * 100) + ' % burned', small: 'of the valley’s plants' }, { sphere: 'rock', big: V.shed.toFixed(0) + ' of ' + p.storm + ' mm', small: 'ran off the burnt soil' }, { sphere: 'water', big: V.small ? 'no change' : V.k === Infinity ? 'far more' : '× ' + (V.k >= 10 ? Math.round(V.k) : V.k.toFixed(1)), small: 'water in the creek, against the twin' }];
  /* ---------------- eruption: the student's volcano beside Pinatubo, each under its own world. Heights: 1 unit = 10 km ---------------- */
  const PINA = { so2: 17, plume: 34, lat: 15 }, ER_T = 2.25, ER_S = 18, CEIL = 16;             // years shown, in seconds; the ceiling of the weather, km
  function worldOf(S, k) { if (!k) return eruptionOf(S); if (!S._pi) { const rows = eruptionRun(Object.assign({ years: ER_YEARS }, PINA)); S._pi = { key: 'pinatubo', rows, peak: peakOf(rows, 'T') }; } return S._pi; }
  function eruptionVerdict(p) {
    const low = o => { const r = eruptionRun(Object.assign({ years: ER_T }, o)).filter(q => q.t <= ER_T + 1e-6), m = k => Math.min(...r.map(q => q[k])); return { T: m('T'), sl: m('sl'), dR: m('dR') }; }, a = low({ so2: p.so2, plume: p.plume, lat: bandLat(p) }), b = low(PINA), gap = a.T - b.T;
    return { ans: gap < -0.03 ? 'mine' : gap > 0.03 ? 'theirs' : 'same', a: a.T, b: b.T, up: p.so2 * stratFrac(p.plume), f: stratFrac(p.plume), sl: a.sl, breath: a.dR / 110 };
  }
  const deg = v => (v < -0.004 ? '−' : '') + Math.abs(v).toFixed(2) + ' °C';
  const earGeo = tiny => tiny ? { x: [-2.35, 2.35], r: 1.25, gz: 6.35, th: [-0.42, 0.42] } : { x: [-5.0, 5.0], r: 1.75, gz: 4.6, th: [-0.62, 0.62] };
  function paintGlobe(x, w, h) { const E = window.EARTH; if (!E || !E.ready()) { x.fillStyle = '#2C5D8A'; x.fillRect(0, 0, w, h); return; } const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const y = c.getContext('2d'), d = y.createImageData(W, H); for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k += 4) { const la = 90 - (j + 0.5) / H * 180, lo = (i + 0.5) / W * 360 - 180, q = E.colourAt(la, lo), n = E.landAt(la, lo); d.data[k] = Math.min(255, q[0] * 1.22 + (n ? 8 : 0)); d.data[k + 1] = Math.min(255, q[1] * 1.22 + (n ? 8 : 4)); d.data[k + 2] = Math.min(255, q[2] * 1.18 + (n ? 0 : 18)); d.data[k + 3] = 255; } y.putImageData(d, 0, 0); x.drawImage(c, 0, 0, w, h); }
  function drawEruptionNew(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, tiny = g.w < 480, L1 = earGeo(tiny), ready = !!(window.EARTH && window.EARTH.ready && window.EARTH.ready()), t = Math.min(S.te, ER_T), V = S.done ? eruptionVerdict(p) : null, now = [0, 1].map(k => erAt(worldOf(S, k), t)); S._tiny = tiny;
    const cz = 1.2, tz = 4.2, TS = tiny ? 2.1 : 2.6;                               // the columns' ground level; the thermometers' zero mark and length for 1.2 °C
    const sc = G.scene(S, 'eruption' + (tiny ? 'p' : '') + ready, K => {
      const T = K.T, bk = K.screen(80, 34, { at: [0, 12, 9], rot: [Math.PI / 2, 0, 0], px: 900, lit: false }); bk.material.toneMapped = false; bk.paint('bk', (x, W, H) => { const q = x.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#0B1524'); q.addColorStop(0.55, '#1D3450'); q.addColorStop(0.76, '#46637E'); q.addColorStop(1, '#46637E'); x.fillStyle = q; x.fillRect(0, 0, W, H); for (let i = 0; i < 150; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.15 + 0.5 * h1(i)).toFixed(2) + ')'; x.fillRect(h1(i + 9) * W, h1(i + 19) * H * 0.6, 1.4, 1.4); } }); K.box([80, 26, 0.3], 'slate', { at: [0, 0, -0.16], bevel: 0, cast: false, m: { color: '#39424C', roughness: 0.75 } });
      const lump = (() => { const q = new T.IcosahedronGeometry(0.085, 2), P = q.attributes.position; for (let i = 0; i < P.count; i++) { const a = [P.getX(i), P.getY(i), P.getZ(i)], k = 1 + 0.20 * Math.sin(a[0] * 62 + 1) * Math.sin(a[1] * 57) + 0.16 * Math.sin(a[2] * 74 + a[0] * 31); P.setXYZ(i, a[0] * k, a[1] * k, a[2] * k); } q.computeVertexNormals(); return q; })();
      const worlds = L1.x.map((x0, k) => {
        const s = k ? 1 : -1, gx = tiny ? x0 : x0 + s * 1.7, spin = K.group({ at: [gx, 1.2, L1.gz], rot: [0.35, 0, 0] }), ball = K.planet(L1.r, 'er' + ready, paintGlobe, { in: spin, px: 2048, m: { roughness: 0.62 } });
        const veil = K.screen(1, 1, { at: [0, 0, -50], px: 512, lit: false }); veil.visible = false; const vc = document.createElement('canvas'); vc.width = 256; vc.height = 256; const vt = new T.CanvasTexture(vc), vm = new T.MeshStandardMaterial({ color: '#FFFFFF', alphaMap: vt, transparent: true, opacity: 0, roughness: 1, emissive: '#C9D2DA', emissiveIntensity: 0.35, depthWrite: false }), vs = new T.Mesh(new T.SphereGeometry(L1.r * 1.03, 72, 48).rotateX(Math.PI / 2), vm); vs.renderOrder = 6; spin.add(vs);
        if (!tiny) { K.cyl(0.05, L1.gz - L1.r + 0.05, 'brass', { at: [gx, 1.25, 0] }); K.lathe([[0, 0], [0.8, 0], [0.8, 0.05], [0.2, 0.14], [0, 0.14]], 'castIron', { at: [gx, 1.25, 0] }); }
        // the cut block with its volcano, and a painted height board behind the column
        const cx = tiny ? x0 : x0 - s * 1.9, bw = tiny ? 2.7 : 3.4; K.box([bw, 1.8, cz], 'matt', { at: [cx, -0.6, cz / 2], bevel: 0.02, m: { color: '#6A5442', roughness: 1 } }); const fc = K.screen(bw, cz, { at: [cx, -1.505, cz / 2], rot: [Math.PI / 2, 0, 0], px: 900, lit: false }); fc.paint('f', (x, W, H) => { ['#7B6A58', '#8D7860', '#6C5A4A', '#83705A', '#5C4C40'].forEach((c, i) => { x.fillStyle = c; x.fillRect(0, H * i / 5, W, H / 5 + 1); }); for (let i = 0; i < 900; i++) { x.fillStyle = h1(i) > 0.5 ? 'rgba(230,210,180,.10)' : 'rgba(20,12,8,.18)'; x.fillRect(h1(i + 9) * W, h1(i + 19) * H, 9, 3); } const q = x.createLinearGradient(0, H, 0, 0); q.addColorStop(0, '#FF5A1E'); q.addColorStop(1, '#FFB23E'); x.fillStyle = q; x.beginPath(); x.ellipse(W / 2, H * 0.80, W * 0.17, H * 0.17, 0, 0, TAU); x.fill(); x.fillRect(W / 2 - 14, 0, 28, H * 0.75); });
        const cone = K.lathe([[0.95, 0], [0.62, 0.08], [0.34, 0.20], [0.14, 0.34], [0.10, 0.34], [0.05, 0.26], [0, 0.25]], 'stone', { at: [cx, -0.6, cz], m: { color: '#7A6A5A' } }), glow = K.glow('#FF8A30', 0.7, { at: [cx, -0.6, cz + 0.36], alpha: 0.8 }); void cone;
        const bd = K.screen(bw, 4.1, { at: [cx, 0.32, cz + 2.05], rot: [Math.PI / 2, 0, 0], px: 800, lit: false }); bd.paint('b', (x, W, H) => { const Y = z => H * (1 - z / 41), q = x.createLinearGradient(0, H, 0, 0); q.addColorStop(0, '#A9CFE8'); q.addColorStop(0.36, '#5B93CC'); q.addColorStop(0.7, '#1C3F78'); q.addColorStop(1, '#0A1630'); x.fillStyle = q; x.fillRect(0, 0, W, H); for (let z = 0; z <= 40; z += 5) { x.fillStyle = 'rgba(255,255,255,.75)'; x.fillRect(0, Y(z) - 2, z % 10 ? 34 : 60, 4); if (z % 10 === 0 && z) text(x, z + (z === 40 ? ' km' : ''), 72, Y(z) + (z === 40 ? 26 : 0), '700 ' + (tiny ? 62 : 46) + 'px ' + SANS, '#FFFFFF'); } x.fillStyle = 'rgba(245,250,255,.95)'; x.beginPath(); x.moveTo(W * 0.80, Y(0)); x.lineTo(W * 0.88, Y(8.8)); x.lineTo(W * 0.97, Y(0)); x.fill(); if (!tiny) text(x, 'Everest', W * 0.98, Y(10.6), '600 34px ' + SANS, '#FFFFFF', 'right'); });
        // the ceiling of the weather: a pane of glass, with storm clouds spread flat beneath it
        K.box([bw, 0.9, 0.03], 'glass', { at: [cx, -0.15, cz + CEIL / 10], order: 5, cast: false, m: { color: '#E9F6FF', opacity: 0.45 } }); const cl = K.swarm(60, 0.13, 'matt', { seg: 12, cast: false, m: { color: '#EEF2F5' } }); for (let i = 0; i < 60; i++) { const q = i < 30 ? -1 : 1; cl.at(i, cx + q * bw * 0.36 + 0.5 * (h1(i) - 0.5), 0.05 - 0.3 * h1(i + 5), cz + 0.55 + 0.95 * Math.pow(h1(i + 9), 0.6), [1.2 + h1(i + 3), 1, 0.7]); } cl.done(60);
        const ash = K.swarm(1000, lump, 'matt', { m: { color: '#FFFFFF', roughness: 1 } }), drops = K.swarm(260, 0.018, 'glow', { seg: 6, cast: false, m: { color: '#BFD6E2' } }); for (let i = 0; i < 1000; i++) ash.tint(i, ['#A19A92', '#B7B0A7', '#8D867F', '#CBC4BA', '#7C756E'][i % 5]);
        return { spin, vc, vt, vm, cx, bw, ash, drops, glow, last: '' };
      });
      // two thermometers side by side: the change in each whole world's average temperature
      const ths = L1.th.map((x, k) => { const u = K.group({ at: [x, -0.4, tz - TS - 0.25] }); K.lathe([[0.13, 0], [0.13, TS + 0.4], [0.10, TS + 0.4], [0.10, 0]], 'glass', { in: u, order: 5 }); K.sphere(0.22, 'gloss', { in: u, at: [0, 0, -0.08], m: { color: '#E0402F' } }); const m = K.cyl(0.085, 1, 'gloss', { in: u, bevel: 0, m: { color: '#E0402F' } }); void k; return { u, m }; }), ts = K.screen(tiny ? 0.46 : 0.62, TS + 0.4, { at: [0, -0.35, tz - TS / 2 - 0.05], rot: [Math.PI / 2, 0, 0], px: 240, lit: false }); ts.paint('s', (x, W, H) => { x.fillStyle = '#F6F4EC'; x.fillRect(0, 0, W, H); for (let i = 0; i <= 12; i++) { const y = H * (0.2 + i / 12 * TS) / (TS + 0.4), b = i % 4 === 0; x.fillStyle = '#222B36'; [0, 1].forEach(q => x.fillRect(q ? W - (b ? 44 : 26) : 0, y - 3, b ? 44 : 26, 6)); if (b) text(x, i ? '−' + (i / 10).toFixed(1) : '0', W / 2, y, '700 62px ' + SANS, '#222B36', 'center'); } });
      K.box([tiny ? 1.4 : 2.1, 0.5, 0.12], 'wood', { at: [0, -0.35, 0.05] }); K.cyl(0.05, tz - TS - 0.4, 'steel', { at: [0, -0.30, 0.1] });
      const dl = dials(K, { at: [0, -2.7, 0], w: tiny ? 8.4 : 15.6, gap: tiny ? 0.14 : 0.28, h: tiny ? 1.15 : 1.2 });
      return s => {
        const q = s.p, tt = Math.min(s.te, ER_T), sec = s.ta; worlds.forEach((c, k) => {
          const W1 = worldOf(s, k), r = erAt(W1, tt), top = k ? PINA.plume : q.plume, so2 = k ? PINA.so2 : q.so2, up = stratFrac(top), cover = 1 - 0.65 * Math.exp(-tt / 0.3), key = Math.round(cover * 60) + '';
          if (c.last !== key) { c.last = key; const x = c.vc.getContext('2d'), lat0 = k ? 15 : bandLat(q), half = 18 + 78 * Math.pow(clamp((cover - 0.35) / 0.65, 0, 1), 0.8); for (let j = 0; j < 256; j++) { const la = 90 - j / 256 * 180, a = 0; void a; for (let i = 0; i < 64; i++) { const u = i / 64 * TAU, wv = 5 * Math.sin(u * 3 + j * 0.05) + 3 * Math.sin(u * 5 + j * 0.11), v = clamp((half + wv - Math.abs(la - lat0)) / 18 + 0.5, 0, 1) * (0.86 + 0.14 * Math.sin(u * 4 + la * 0.16) * Math.sin(u * 2 + la * 0.07)), q8 = Math.round(255 * v); x.fillStyle = 'rgb(' + q8 + ',' + q8 + ',' + q8 + ')'; x.fillRect(i * 4, j, 4, 1); } } if (0) { const j = 0, a = 0; x.fillStyle = 'rgb(' + [a, a, a].map(v => Math.round(255 * v)).join() + ')'; x.fillRect(0, j, 256, 1); for (let i = 0; i < 9; i++) { x.fillStyle = 'rgba(0,0,0,' + (0.16 * h1(i + j * 3)).toFixed(2) + ')'; x.fillRect(h1(i * 7 + Math.floor(j / 5)) * 256, j, 40, 1); } } c.vt.needsUpdate = true; }
          c.vm.opacity = clamp(r.aod / 0.20, 0, 1) * 0.80; c.spin.rotation.z = 1.2 + sec * 0.10;
          // the column: up through the weather, then a wide flat head; it thins away as the gas moves on
          const grow = clamp(sec / 1.6, 0, 1), fade = clamp(1 - (sec - 4) / 3, 0, 1), H = top / 10, n = s.ta ? Math.round(1000 * clamp(0.55 + so2 / 110, 0.5, 1) * fade) : 0, wide = 0.55 + 0.45 * Math.pow(so2 / 51, 0.4); for (let i = 0; i < n; i++) { const u = h1(i + 7), a = h1(i + 17) * TAU, head = i % 5 < 2, z = head ? H * (0.90 + 0.10 * h1(i + 27)) : H * u, R = head ? Math.min(c.bw * 0.43, wide * 1.5) * Math.sqrt(h1(i + 37)) * grow : 0.12 + 0.26 * u * wide, w = 0.05 * Math.sin(sec * 1.3 + i); c.ash.at(i, c.cx + Math.cos(a) * R + w, -0.6 + Math.sin(a) * R * 0.35, cz + 0.30 + Math.max(0.02, (z - 0.30) * grow), (0.7 + 0.9 * h1(i + 47)) * (head ? 1.1 : 0.75 + 0.5 * u)); } c.ash.done(n);
          c.glow.material.opacity = 0.8 * (s.ta ? fade : 0.25); const low = 1 - up, nd = sec > 1.4 && sec < 9 ? Math.round(260 * low) : 0; for (let i = 0; i < nd; i++) { const u = (h1(i) + sec * 0.55) % 1; c.drops.at(i, c.cx + (h1(i + 60) - 0.5) * c.bw * 0.84, -0.9 + 0.5 * h1(i + 70), cz + 0.05 + Math.min(H, CEIL / 10) * (1 - u), [1, 1, 5]); } c.drops.done(nd);
          ths[k].m.scale.z = Math.max(0.05, TS + 0.05 + Math.max(-1.2, r.T) / 1.2 * TS);
        });
        const Vd = s.done ? eruptionVerdict(q) : null; dl.show(Vd ? erDials(q, Vd) : [{ sphere: 'rock' }, { sphere: 'air' }, { sphere: 'water' }, { sphere: 'life' }], Vd ? Math.floor((s.after || 0) / 0.8) + 1 : 0);
      };
    }, { focus: [0, 0, 2.5], radius: tiny ? 6 : 9, env: 0.5, key: 2.6, light: [-5, -7, 6], frame: tiny ? [[-3.9, -2.9, 0], [3.9, 1.2, 7.7]] : [[-8.5, -2.9, -0.1], [8.5, 1.2, 6.7]], view: { theta: -1.5708, phi: 0.08 } });
    G.draw(g, S, sc, { bg: '#10161F' });
    const s = -1, hx = tiny ? L1.x[0] : L1.x[0] - s * 1.9, hp = [hx, -1.1, cz + p.plume / 10]; G.handle(g, S, hp, 'plume', { r: tiny ? 11 : 14 }); { const a = G.at(S, hp); chip(g, a.x, a.y - (tiny ? 21 : 25), p.plume + ' km high', '#FFD36B', tiny ? 11 : 12.5); }
    { const a = G.at(S, [tiny ? L1.x[1] : L1.x[1] - 1.9, -0.6, cz + CEIL / 10]); chip(g, a.x, a.y + (tiny ? 13 : 15), 'top of the weather, 16 km', '#D9EEFF', tiny ? 10 : 11.5); }
    ['YOURS', 'PINATUBO, 1991'].forEach((nm, k) => { const a = G.at(S, [tiny ? L1.x[k] : L1.x[k] + (k ? 1.7 : -1.7), 0, tiny ? 7.75 : L1.gz + L1.r + 0.38]); chip(g, a.x, a.y, nm + (tiny ? '' : ' · ' + (k ? PINA.so2 : p.so2) + ' million tonnes'), k ? '#CFE3F2' : '#FFD36B', tiny ? 11 : 12.5); const b = G.at(S, [L1.th[k], -0.4, tz + 0.55]); chip(g, b.x + (k ? 1 : -1) * (tiny ? 13 : 12), b.y, S.ta ? deg(now[k].T).replace(' °C', '°') : k ? 'theirs' : 'yours', k ? '#CFE3F2' : '#FFD36B', tiny ? 10.5 : 12.5); });
    K0.header(g, V ? (V.ans === 'same' ? 'Too close to tell apart: ' + deg(V.a) + ' and ' + deg(V.b) : 'Your world changed by ' + deg(V.a) + ', Pinatubo’s by ' + deg(V.b)) : !S.ta ? 'Your volcano gives ' + (p.so2 === 51 ? 'three times Pinatubo’s gas' : p.so2 + ' million tonnes of gas') + '. How high shall it go?' : t < 0.12 ? 'Both volcanoes erupt' : (t < 1 ? Math.max(1, Math.round(t * 12)) + ' month' + (Math.round(t * 12) > 1 ? 's' : '') : t.toFixed(1) + ' years') + ' after the eruptions',
      V ? (V.up < 10 ? V.up.toFixed(1).replace('.0', '') : Math.round(V.up)) + ' of your ' + p.so2 + ' million tonnes got above the weather' + (tiny ? '' : '; all of Pinatubo’s 17 did') : tiny ? 'heights drawn far larger than the globes' : 'the heights are drawn far larger than the globes · the thermometers show the change in each world’s average temperature');
  }
  const erDials = (p, V) => [{ sphere: 'rock', big: p.so2 + ' Mt', small: 'of gas came out of the rock' }, { sphere: 'air', big: V.up < 0.05 ? 'no veil' : V.up.toFixed(V.up < 10 ? 1 : 0) + ' Mt', small: V.up < 0.05 ? 'rain washed the gas out' : 'stayed up as a white veil' }, { sphere: 'water', big: V.sl > -0.05 ? '0 mm' : '−' + Math.abs(V.sl).toFixed(1) + ' mm', small: 'the cooler sea shrank' }, { sphere: 'life', big: V.breath > -0.0005 ? '0 %' : '−' + (Math.abs(V.breath) * 100).toFixed(1) + ' %', small: 'CO₂ breathed out by soils' }];
  /* ---------------- predict first, then words (GL3_GUIDE §7) ---------------- */
  const pc = v => Math.round(v * 100), PREDICT = {
    eruption: { about: S => [S.p.so2, S.p.plume, S.p.band].join('|'),
      ask: S => 'In 1991 Pinatubo sent 17 million tonnes of gas 34 km up. Your volcano sends out ' + (S.p.so2 === 51 ? '51 million tonnes, three times as much,' : S.p.so2 + ' million tonnes') + ' and its column rises ' + S.p.plume + ' km. Over the next two years, which whole world gets colder?',
      options: [{ v: 'mine', label: 'My volcano’s world' }, { v: 'theirs', label: 'Pinatubo’s world' }, { v: 'same', label: 'Both the same' }], answer: S => eruptionVerdict(S.p).ans, done: S => !!S.done, now: 'Watch the white veil on each globe, and the two thermometers.',
      why: S => { const V = eruptionVerdict(S.p), up = V.up < 10 ? V.up.toFixed(1).replace('.0', '') : Math.round(V.up); return V.up < 0.05 ? 'Your world did not change. Your column stayed in the weather, and rain washed all the gas out within weeks. Pinatubo’s gas got above the rain, and its world cooled by ' + Math.abs(V.b).toFixed(2) + ' °C.' : (V.ans === 'same' ? 'Too close to tell apart. ' : '') + up + ' of your ' + S.p.so2 + ' million tonnes got above the weather, where no rain falls. There the gas became a white veil that sent sunlight back: your world cooled by ' + Math.abs(V.a).toFixed(2) + ' °C, Pinatubo’s by ' + Math.abs(V.b).toFixed(2) + ' °C.'; } },
    wildfire: { about: S => [S.p.line, S.p.temp, S.p.wind, S.p.storm].join('|'),
      ask: S => 'You cut one firebreak to hold the fire. Then a storm drops the same ' + S.p.storm + ' mm of rain on your valley and on its twin, which never burned. How much water will your creek carry, compared with the twin’s?',
      options: [{ v: 'less', label: 'Less' }, { v: 'same', label: 'About the same' }, { v: 'more', label: 'More, up to 20 times' }, { v: 'many', label: 'More than 20 times' }], answer: S => wfVerdict(S.p).ans, done: S => !!S.done, now: 'First the fire, then the rain. Watch the two glass tanks.',
      why: S => { const V = wfVerdict(S.p), q = fmtN(V.pools) + ' pools against ' + fmtN(V.pools0) + '. '; return V.small ? 'About the same: both grounds could soak up all of this small rain.' : V.ans === 'same' ? q + 'So little burned that the creek hardly noticed.' : q + 'Green forest soaks up most of the rain. Burnt ground is bare and waxy, and sheds it: your creek carried ' + (V.k === Infinity ? 'far more than the twin’s' : kTimes(V.k) + ' as much') + '. ' + (V.round ? 'The fire reached your line before the bulldozers had finished, and went round the end.' : V.ha < 0.6 * V.none ? 'Without your line, ' + Math.round(V.none / 64) + ' % of the valley would have burned, not ' + Math.round(V.share * 100) + ' %.' : 'A line cut nearer the fire would have saved more forest.'); } },
    hurricane: { about: S => [shelfKm(S.p), S.p.sst, S.p.rmax, S.p.speed, S.p.marsh].join('|'),
      ask: S => 'The same hurricane hits two towns. At your neighbour’s town the sea is shallow for only 15 km, then the floor drops away. At yours it is shallow for ' + shelfKm(S.p) + ' km. On which coast will the sea climb higher?',
      options: [{ v: 'mine', label: 'My coast' }, { v: 'theirs', label: 'My neighbour’s coast' }, { v: 'same', label: 'The same height' }], answer: S => hurricaneVerdict(S.p).ans, done: S => !!S.done, now: 'Watch the two striped staffs, and the white beads under the water.',
      why: S => { const V = hurricaneVerdict(S.p); return V.ans === 'same' ? 'The same coast, the same storm, the same height: ' + V.b.toFixed(1) + ' m.' : V.a.toFixed(1) + ' m against ' + V.b.toFixed(1) + ' m. The wind pushed the water ashore on both coasts. Over deep sea it slid back out along the floor. Over your shallow sea it had no room to go back, so it piled up.' + (S.p.marsh > 0 ? ' Your marsh took ' + (MARSH_LOSS * S.p.marsh).toFixed(1) + ' m off it before it reached the town.' : ''); } },
    drought: { about: S => [pumpOf(S.p), S.p.rain, S.p.warm, S.p.years].join('|'),
      ask: S => 'Two farms have ' + (S.p.rain < 100 ? S.p.years + ' dry year' + (S.p.years > 1 ? 's' : '') : S.p.years + ' year' + (S.p.years > 1 ? 's' : '') + ' of normal rain') + ', then normal rain again. Your neighbour pumps no extra water from the ground. You pump ' + pc(pumpOf(S.p)) + ' % of what your crops are missing. At the end, how high will your ground lie, compared with your neighbour’s?',
      options: [{ v: 'higher', label: 'Higher' }, { v: 'level', label: 'Level with it' }, { v: 'lower', label: 'Lower' }], answer: S => droughtVerdict(S.p).ans, done: S => !!S.done, now: 'Watch the yellow sign on the steel pipe, and the water level below.',
      why: S => { const V = droughtVerdict(S.p), c = pc(V.sub); return V.ans === 'lower' ? c + ' cm lower. ' + (V.end < 0.05 ? 'The rain came back, and so did all the water. The ground stayed down.' : 'The rain came back, and the water began to rise again. The ground did not.') + ' Clay is a wet sponge: once it is squeezed flat, it does not swell again.' : V.noDry ? 'Level. No water was missing, so there was nothing extra to pump.' : pumpOf(S.p) < 0.01 ? 'Level: neither farm sank. But your crops got only ' + pc(V.crop) + ' of every 100 litres they needed.' : 'Level, or nearly: so little was pumped that the clay hardly felt it (' + c + ' cm).'; } }
  };
  Object.keys(PREDICT).forEach(k => { const P = PREDICT[k], raw = { done: P.done, answer: P.answer, why: P.why }, hold = S => { const key = k + '|' + P.about(S); if (S.res && S.res.key === key) return S.res; if (!raw.done(S)) return null; return (S.res = { key, v: raw.answer(S), why: raw.why(S) }); }; P.done = S => !!hold(S); P.answer = S => { const h = hold(S); return h ? h.v : raw.answer(S); }; P.why = S => { const h = hold(S); return h ? h.why : raw.why(S); }; });
  const seen = S => !!S.done;
  function drawStage(S, g) {
    const K = kit(), p = S.p;
    if (p.setup === 'eruption') return drawEruptionNew(S, g);
    if (p.setup === 'drought') return drawDroughtNew(S, g);
    if (p.setup === 'hurricane') return drawHurricaneNew(S, g);
    if (p.setup === 'wildfire') return drawWildfireNew(S, g);
    S._narrow = g.w < K.NARROW;
    if (S.cam && S._narrowCam !== S._narrow) {
      const h = homeFor(p.setup, S._narrow);
      S.cam.dist = h.dist; S.cam.home = { theta: h.theta, phi: h.phi, dist: h.dist };
      S._narrowCam = S._narrow;
    }
    if (!window.TERRAIN) return;
    if (p.setup === 'eruption') drawEruption(S, g);
    else if (p.setup === 'hurricane') drawHurricane(S, g);
    else if (p.setup === 'wildfire') drawWildfire(S, g);
    else drawDrought(S, g);
  }

  /* ============================================================
     THE GRAPHS
     ============================================================ */
  function eruptionPlot(S, g) {
    const K = kit(), A1 = eruptionOf(S), B1 = worldOf(S, 1), done = seen(S), Kk = K.plotKey(g, [{ c: '#FFD36B', label: 'your world' }, { c: '#8FD0FF', label: 'Pinatubo’s world' }].concat(done ? [{ c: '#E7EDFB', box: true, label: 'measured after Pinatubo' }] : [])), low = -1.4;
    const P = g.Plot({ xmin: 0, xmax: ER_T + 0.15, ymin: low, ymax: 0.1, pad: { t: Kk.t }, xlabel: 'years after the eruptions', ylabel: 'change, °C', xticks: [0, 0.5, 1, 1.5, 2], yticks: [-1.2, -0.8, -0.4, 0], xfmt: v => v.toFixed(1), yfmt: v => v.toFixed(1).replace('-', '−') }).frame(); Kk.draw(P);
    P.clip(() => { [[B1, '#8FD0FF'], [A1, '#FFD36B']].forEach(([W, c]) => P.line(W.rows.filter(q => q.t <= Math.min(S.te, ER_T)).map(q => [q.t, q.T]), c, 2.4)); if (done) { const c = g.ctx; c.strokeStyle = '#E7EDFB'; c.lineWidth = 6; c.beginPath(); c.moveTo(P.X(ER_T + 0.07), P.Y(-0.3)); c.lineTo(P.X(ER_T + 0.07), P.Y(-0.5)); c.stroke(); } });
  }
  function eruptionLand(S, g) {
    const K = kit(), L1 = S.erLog || [], Kk = K.plotKey(g, [{ c: '#FFD36B', dot: true, label: 'your runs with this much gas' }]);
    const P = g.Plot({ xmin: 5, xmax: 42, ymin: -1.4, ymax: 0.1, pad: { t: Kk.t }, xlabel: 'height of your column, km', ylabel: 'coldest change, °C', xticks: [10, 20, 30, 40], yticks: [-1.2, -0.8, -0.4, 0], xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(1).replace('-', '−') }).frame(); Kk.draw(P);
    P.clip(() => L1.forEach(q => P.dot(q.h, q.T, 5, '#FFD36B'))); if (!L1.length) P.tag(23, -0.7, 'each run puts a point here', g.theme['text-3'], 'center');
  }
  function hurricanePlot(S, g) {
    const K = kit(), A1 = hurricaneOf(S), B1 = coastOf(S, 1), Kk = K.plotKey(g, [{ c: '#FFD36B', label: 'your coast' }, { c: '#8FD0FF', label: 'your neighbour’s' }, { c: 'rgba(160,190,130,.9)', label: 'height of the street', dash: [4, 3] }]);
    const P = g.Plot({ xmin: HT0, xmax: HT1, ymin: 0, ymax: 10, pad: { t: Kk.t }, xlabel: 'hours from landfall', ylabel: 'sea above normal, m', xfmt: v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(0), yfmt: v => v.toFixed(0) }).frame(); Kk.draw(P);
    P.clip(() => { P.hline(TOWN_Z, 'rgba(160,190,130,.8)', [4, 3]); [[B1, '#8FD0FF'], [A1, '#FFD36B']].forEach(([H, c]) => P.line(H.tide.hist.filter(q => q.t >= HT0 && q.t <= S.th).map(q => [q.t, q.eta]), c, 2.4)); });
  }
  function shelfPlot(S, g) {
    const K = kit(), L1 = S.huLog || [], done = seen(S), Kk = K.plotKey(g, [{ c: '#FFD36B', dot: true, label: 'your runs with this storm' }].concat(done ? [{ c: '#E7EDFB', box: true, label: 'real storms, measured' }] : []));
    const P = g.Plot({ xmin: 0, xmax: 130, ymin: 0, ymax: 10, pad: { t: Kk.t }, xlabel: 'shallow out to, km', ylabel: 'highest sea, m', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); Kk.draw(P);
    P.clip(() => { if (done) [[HURRICANES[0], 122, 'Katrina'], [HURRICANES[3], 12, 'Andrew']].forEach(([h, x, n]) => { const c = g.ctx; c.strokeStyle = '#E7EDFB'; c.lineWidth = 6; c.beginPath(); c.moveTo(P.X(x), P.Y(h.obs[0])); c.lineTo(P.X(x), P.Y(h.obs[1])); c.stroke(); P.tag(x, h.obs[1] + 0.6, n, g.theme['text-2'], x > 60 ? 'right' : 'left'); }); L1.forEach(q => P.dot(q.u, q.v, 5, '#FFD36B')); }); if (!L1.length) P.tag(65, 5, 'each run puts a point here', g.theme['text-3'], 'center');
  }
  /* the model against four real storms: what it says, and what the high-water marks said */
  function hurricaneCheck(S, g) {
    const K = kit(), ctx = g.ctx, Hh = hurricaneOf(S);
    if (!hurricaneCheck.c) hurricaneCheck.c = HURRICANES.map(hh => { const V = Math.pow(PN - hh.Pc, 0.644) * 6.7 / 1.944; return Object.assign({ model: stormTide({ Pc: hh.Pc, Rmax: hh.Rmax, U: hh.U, V, shelf: hh.shelf }).best.eta }, hh); });
    const Kk = K.plotKey(g, [{ c: '#FFFFFF', dot: true, label: 'a real storm: the model against its high-water marks' }, { c: 'rgba(200,210,230,.6)', label: 'perfect agreement', dash: [4, 3] }, { c: '#5FB4FF', label: 'your storm (model)' }]);
    const P = g.Plot({ xmin: 0, xmax: 10, ymin: 0, ymax: 10, pad: { t: Kk.t }, xlabel: 'the model’s storm tide, m', ylabel: 'measured, m', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
    Kk.draw(P);
    P.clip(() => {
      P.line([[0, 0], [10, 10]], 'rgba(200,210,230,.5)', 1.2, [4, 3]);
      hurricaneCheck.c.forEach(c => {
        ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(P.X(c.model), P.Y(c.obs[0])); ctx.lineTo(P.X(c.model), P.Y(c.obs[1])); ctx.stroke();
        P.dot(c.model, (c.obs[0] + c.obs[1]) / 2, 3.5, '#FFFFFF');
        P.tag(c.model, c.obs[1], c.name, g.theme['text-2'], 'left', -8);
      });
      P.vline(Hh.tide.best.eta, '#5FB4FF', [3, 3]);
    });
  }
  function wildfirePlot(S, g) {
    const K = kit(), Fi = fireOf(S), ph = wfPhase(S.tw), pts = []; for (let h = 0; h <= FIRE_H + 1e-9; h += 0.2) pts.push([h, burnedHa(Fi, h)]); const ymax = Math.max(500, Math.ceil(burnedHa(fireOf({ p: Object.assign({}, S.p, { line: null }) }), FIRE_H) / 1000) * 1000), Kk = K.plotKey(g, [{ c: '#FF8A4C', label: 'burned so far, hectares' }]);
    const P = g.Plot({ xmin: 0, xmax: FIRE_H, ymin: 0, ymax, pad: { t: Kk.t, l: 58 }, xlabel: 'hours since it started', ylabel: 'burned, ha', xfmt: v => v.toFixed(0), yfmt: v => fmtN(v) }).frame(); Kk.draw(P); P.clip(() => { if (S.ta) P.line(pts.filter(q => q[0] <= ph.h), '#FF8A4C', 2.6); });
  }
  function runoffPlot(S, g) {
    const K = kit(), L1 = S.wfLog || [], top = wfTop(S.p), Kk = K.plotKey(g, [{ c: '#C79A62', dot: true, label: 'your creek' }, { c: '#8FD0FF', dot: true, label: 'the twin’s creek' }]);
    const P = g.Plot({ xmin: -3.3, xmax: 3.3, ymin: 0, ymax: top, pad: { t: Kk.t, l: 52 }, xlabel: 'where the line was cut, km from the middle', ylabel: 'pools of water', xfmt: v => (v < 0 ? '−' : '') + Math.abs(v).toFixed(0), yfmt: v => fmtN(v) }).frame(); Kk.draw(P);
    P.clip(() => L1.forEach(q => { if (q.line == null) return; P.dot(q.line, q.pools0, 5, '#8FD0FF'); P.dot(q.line, q.pools, 5, '#C79A62'); })); if (!L1.length) P.tag(0, top / 2, 'each run puts two points here', g.theme['text-3'], 'center');
  }
  function droughtPlot(S, g) {
    const K = kit(), p = S.p, D = droughtOf(S), e = dryEnd(p), low = Math.min(-5, Math.floor(Math.min(...D.rows.map(r => r.head)) / 5) * 5);
    const Kk = K.plotKey(g, [{ c: '#5FB4FF', label: 'your water level, m' }, { c: '#E0B070', label: 'your ground, in tenths of a metre' }, { c: 'rgba(255,200,120,.25)', box: true, label: 'dry years' }]);
    const P = g.Plot({ xmin: 1, xmax: 10, ymin: low, ymax: 2, pad: { t: Kk.t }, xlabel: 'year', ylabel: 'change since year 1', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0).replace('-', '−') }).frame(); Kk.draw(P);
    P.clip(() => { g.ctx.fillStyle = 'rgba(255,200,120,.12)'; g.ctx.fillRect(P.X(2), P.y1, P.X(2 + p.years) - P.X(2), P.y0 - P.y1); const L1 = D.rows.filter(r => r.t >= 1 && r.t <= S.td && r.t < e); P.line(L1.map(r => [r.t, r.head]), '#5FB4FF', 2.4); P.line(L1.map(r => [r.t, -r.sub * 10]), '#E0B070', 2.4); });
  }
  function waterPlot(S, g) {
    const K = kit(), L1 = S.drLog || [], Kk = K.plotKey(g, [{ c: '#E0B070', dot: true, label: 'ground sunk, cm' }, { c: '#7BC05A', dot: true, label: 'crops’ water in dry years, %' }]);
    const P = g.Plot({ xmin: 0, xmax: 100, ymin: 0, ymax: 200, pad: { t: Kk.t }, xlabel: 'extra pumping, %', ylabel: 'cm, or %', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); Kk.draw(P);
    P.clip(() => L1.forEach(q => { P.dot(q.u, q.crop, 5, '#7BC05A'); P.dot(q.u, q.sub, 5, '#E0B070'); })); if (!L1.length) P.tag(50, 100, 'each run puts two points here', g.theme['text-3'], 'center');
  }
  function plot1(S, g) { const s = S.p.setup; (s === 'eruption' ? eruptionPlot : s === 'hurricane' ? hurricanePlot : s === 'wildfire' ? wildfirePlot : droughtPlot)(S, g); }
  function plot2(S, g) { const s = S.p.setup; (s === 'eruption' ? eruptionLand : s === 'hurricane' ? shelfPlot : s === 'wildfire' ? runoffPlot : waterPlot)(S, g); }

  /* ============================================================
     READOUTS AND THE EQUATION
     ============================================================ */
  function readouts(S) {
    const p = S.p;
    if (p.setup === 'eruption') {
      const t = Math.min(S.te, ER_T), A1 = erAt(eruptionOf(S), t), B1 = erAt(worldOf(S, 1), t), V = S.done ? eruptionVerdict(p) : null;
      return [
        { label: 'Since the eruptions', value: t < 1 ? String(Math.round(t * 12)) : t.toFixed(1), unit: t < 1 ? 'months' : 'years', hint: 'six weeks a second' },
        { label: 'Your world', value: deg(A1.T).replace(' °C', ''), unit: '°C', flag: 'accent', hint: 'change in its average temperature' },
        { label: 'Pinatubo’s world', value: deg(B1.T).replace(' °C', ''), unit: '°C', hint: 'change in its average temperature' },
        { label: 'Above the weather', value: V ? (V.up < 10 ? V.up.toFixed(1) : V.up.toFixed(0)) : '—', unit: V ? 'million t' : '', hint: V ? 'of your ' + p.so2 + ' million tonnes' : 'after two years' },
        { label: 'Your column', value: String(p.plume), unit: 'km', hint: 'the weather ends at 16 km' }
      ];
    }
    if (p.setup === 'hurricane') {
      const A1 = hurricaneOf(S), t = Math.min(S.th, HT1), e = huAt(A1, t), f = huAt(coastOf(S, 1), t), town = townLevel(e, p);
      return [
        { label: t < 0 ? 'Until landfall' : 'Since landfall', value: Math.abs(t).toFixed(0), unit: 'h', hint: 'one hour a second' },
        { label: 'Your sea', value: e.toFixed(1), unit: 'm', flag: 'accent', hint: 'above its usual level' },
        { label: 'Neighbour’s sea', value: f.toFixed(1), unit: 'm', hint: 'above its usual level' },
        { label: 'In your street', value: Math.max(0, town - TOWN_Z).toFixed(1), unit: 'm', flag: town > TOWN_Z ? 'crit' : '', hint: 'the street is 3 m above the sea' },
        { label: 'Strongest wind', value: A1.V.toFixed(0), unit: 'm/s', hint: A1.cat ? 'a category ' + A1.cat + ' hurricane' : 'below hurricane force' },
        { label: 'Rain in all', value: fmtN(A1.rain), unit: 'mm', hint: 'slow storms rain longer' }
      ];
    }
    if (p.setup === 'wildfire') {
      const Fi = fireOf(S), ph = wfPhase(S.tw), F = ffdi(p.temp, p.rh, p.wind, p.dry), V = S.done ? wfVerdict(p) : null, ha = burnedHa(Fi, S.ta ? ph.h : -1);
      return [
        { label: 'Fire clock', value: ph.h.toFixed(1), unit: 'h', hint: ph.phase === 'fire' ? 'since the fire began' : 'the fire is out' },
        { label: 'Burned', value: fmtN(ha), unit: 'ha', flag: 'accent', hint: Math.round(ha / 64) + ' % of the valley' },
        { label: 'Your line', value: p.line == null ? 'none' : (Math.min(8, S.ta ? ph.h * DOZER : 0)).toFixed(1), unit: p.line == null ? '' : 'km', hint: 'cut so far, of 8 km' },
        { label: 'Your creek', value: V ? fmtN(V.pools) : '—', unit: V ? 'pools' : '', hint: V ? V.mm.toFixed(1) + ' mm of ' + p.storm + ' mm ran off' : 'after the storm' },
        { label: 'The twin’s creek', value: V ? fmtN(V.pools0) : '—', unit: V ? 'pools' : '', hint: V ? V.mmTwin.toFixed(1) + ' mm of ' + p.storm + ' mm ran off' : 'after the storm' },
        { label: 'Fire danger', value: F.toFixed(0), flag: F >= 50 ? 'crit' : F >= 25 ? 'warn' : '', hint: dangerOf(F) }
      ];
    }
    const e = dryEnd(p) - 0.01, t = Math.min(S.td, e), r = drAt(droughtOf(S), t), q = drAt(twinOf(S), t), y = Math.floor(t), c = droughtOf(S).years[y], n = twinOf(S).years[y], m = v => (v < -0.05 ? '−' + Math.abs(v).toFixed(1) : '0.0'), cm = v => (v > 0.005 ? '−' + Math.round(v * 100) : '0');
    return [
      { label: 'Year', value: String(y), hint: r.dr ? 'a dry year: ' + fmtN(c.P) + ' mm of rain' : 'a normal year: ' + fmtN(c.P) + ' mm of rain' },
      { label: 'Your crops get', value: (100 * c.got / c.need).toFixed(0), unit: '%', hint: 'of the water they need' },
      { label: 'Neighbour’s crops get', value: (100 * n.got / n.need).toFixed(0), unit: '%', hint: 'of the water they need' },
      { label: 'Your water level', value: m(r.head), unit: 'm', flag: r.head < -10 ? 'crit' : '', hint: 'against year 1' },
      { label: 'Your ground', value: cm(r.sub), unit: 'cm', flag: 'accent', hint: 'against the yellow sign' },
      { label: 'Neighbour’s ground', value: cm(q.sub), unit: 'cm', hint: 'against the yellow sign' }
    ];
  }
  function equation(S) {
    const p = S.p, Eq = L.E, note = s => '<br><span style="font-size:12px;color:var(--text-3)">' + s + '</span>';
    if (p.setup === 'eruption') {
      if (S.done) { const V = eruptionVerdict(p); return p.so2 + ' million t × ' + Eq.n(V.f * 100, '%') + ' above the weather ' + Eq.op('=') + ' ' + Eq.n(V.up, 'million t') + ' in the veil'; }
      return 'gas in the veil = gas from the volcano × the share that got above the weather';
      const E = eruptionOf(S), now = erAt(E, S.te); return Eq.v('C') + ' ' + Eq.frac(Eq.v('dT'), Eq.v('dt')) + ' ' + Eq.op('=') + ' ' + Eq.v('F') + ' ' + Eq.op('−') + ' λ' + Eq.v('T') + ' ' + Eq.op('−') + ' γ(' + Eq.v('T') + ' ' + Eq.op('−') + ' ' + Eq.v('T') + Eq.sub('deep') + '),  ' + Eq.v('F') + ' ' + Eq.op('=') + ' ' + Eq.n(now.F, 'W/m²') +
        note('F = −25 × the veil’s optical depth; C = 7.3 and 106 W yr m⁻² K⁻¹ for the upper and deep ocean, λ = 1.13, γ = 0.73 (the CMIP5 models’ mean)');
    }
    if (p.setup === 'hurricane') {
      const Hh = hurricaneOf(S);
      if (S.done) { const V = hurricaneVerdict(p); return 'water in the street ' + Eq.op('=') + ' ' + Eq.n(V.a, 'm') + (p.marsh ? ' − ' + Eq.n(MARSH_LOSS * p.marsh, 'm') + ' (marsh)' : '') + ' − 3 m ' + Eq.op('=') + ' ' + (V.street > 0 ? Eq.n(V.street, 'm') : 'below zero: dry'); }
      return 'water in the street = sea level − what the marsh takes − 3 m'; return Eq.v('g') + Eq.v('D') + ' ' + Eq.frac(Eq.v('dη'), Eq.v('dx')) + ' ' + Eq.op('=') + ' ' + Eq.frac('τ' + Eq.sub('x'), 'ρ') + ' ' + Eq.op('+') + ' ' + Eq.v('f') + Eq.v('Q') + Eq.sub('y') + ',  η ' + Eq.op('=') + ' ' + Eq.n(Hh.tide.best.eta, 'm') +
        note('the wind’s push and the Coriolis force on the current running along the coast pile water up across the shelf; plus 1 cm for every hPa of low pressure, and the breaking waves');
    }
    if (p.setup === 'wildfire') {
      if (S.done) { const V = wfVerdict(p); return Eq.n(V.mm, 'mm') + ' × 64 km² ' + Eq.op('=') + ' ' + fmtN(V.pools) + ' pools in your creek'; }
      return '1 mm of water from the whole valley = 25.6 swimming pools';
      return Eq.v('R') + ' ' + Eq.op('=') + ' ' + Eq.v('R') + Eq.sub('0') + ' (1 ' + Eq.op('+') + ' φ' + Eq.sub('wind') + ' ' + Eq.op('+') + ' φ' + Eq.sub('slope') + '),  φ' + Eq.sub('wind') + ' ' + Eq.op('=') + ' ' + Eq.n(phiWind(p.wind), '') + ',  ' + Eq.v('Q') + ' ' + Eq.op('=') + ' ' + Eq.frac('(' + Eq.v('P') + ' − 0.2' + Eq.v('S') + ')²', Eq.v('P') + ' + 0.8' + Eq.v('S')) +
        note('Rothermel’s spread with wind and slope; above ' + fmtN(crownThreshold()) + ' kW/m it crowns. After the fire, runoff by the curve number: S = 25400/CN − 254 mm');
    }
    const V = droughtVerdict(p); return 'ground sinks = water level falls ÷ 15 ' + Eq.op('=') + ' ' + (S.done ? Eq.n(V.low, 'm') + ' ÷ 15 ' + Eq.op('=') + ' ' + Eq.n(V.sub, 'm') : '…');
  }

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const RESTART = true;
  L.register({
    id: 'g6a-one-event',
    grade: 6, unit: '6A', topics: ['A4'],
    subject: 'earth',
    name: 'One Event, Four Spheres — Eruption, Hurricane, Wildfire, Drought',
    chapter: 'Systems and Subsystems',
    exams: ['NGSS MS-ESS3-2 · Natural hazards', 'NGSS MS-ESS2 · Earth’s Systems', 'NGSS CCC · Cause and Effect', 'CAST'],
    weight: 'Earth systems',
    is3D: true,
    autoplay: true,
    bloom: 0.18,
    stageHint: S => S.p.setup === 'eruption' ? 'Drag to turn · scroll to zoom · drag the top of your column' : S.p.setup === 'wildfire' ? 'Drag to turn · scroll to zoom · drag your firebreak' : S.p.setup === 'hurricane' ? 'Drag to turn · scroll to zoom · drag the edge of your shallow sea' : S.p.setup === 'drought' ? 'Drag to turn · scroll to zoom · drag the pump’s gold ring' : 'Drag to turn the land · scroll to zoom · every link is computed',
    lede: 'Something happens in one sphere, and all four answer. <b>A volcano</b> puts sulfur into the stratosphere and the whole world cools — ' +
      'the model is checked against Pinatubo. <b>A hurricane</b> draws its power from warm water and pushes the sea over the land — checked ' +
      'against Katrina, Camille, Ike and Andrew. <b>A wildfire</b> runs with the wind and up the slopes, and the next storm runs off the bare ' +
      'ground. <b>A drought</b> sends farmers to their wells, and the land itself sinks. Every arrow between the spheres is a number the lab computes.',

    params: preset({}),
    presets: [
      { name: 'Pinatubo, 1991: 17 Mt of SO₂ to 34 km', params: preset({ so2: 17, plume: 34 }) },
      { name: 'Tambora, 1815: the year without a summer', params: preset({ so2: 60, plume: 40 }) },
      { name: 'A big eruption whose column stays in the weather', params: preset({ so2: 30, plume: 12 }) },
      { name: 'A Katrina-sized storm on a wide shelf', params: preset({ setup: 'hurricane', sst: 27, rmax: 55, speed: 6, shelf: 120, marsh: 2 }) },
      { name: 'The same storm with 10 km of marsh', params: preset({ setup: 'hurricane', sst: 27, rmax: 55, speed: 6, shelf: 120, marsh: 10 }) },
      { name: 'A storm that stalls: Harvey’s rain', params: preset({ setup: 'hurricane', sst: 29.5, speed: 1, shelf: 120 }) },
      { name: 'A hot, dry, windy day: the fire runs to the town', params: preset({ setup: 'wildfire' }) },
      { name: 'Black Saturday’s weather', params: preset({ setup: 'wildfire', temp: 46.4, rh: 6, wind: 45, dry: 10, day: 'black' }) },
      { name: 'A mild spring day: the fire creeps', params: preset({ setup: 'wildfire', temp: 22, rh: 50, wind: 10, dry: 4, day: 'mild' }) },
      { name: 'Four dry years, pumping to save the crops', params: preset({ setup: 'drought', pump: 1 }) },
      { name: 'One dry year, full pumping', params: preset({ setup: 'drought', years: 1, pump: 1 }) },
      { name: 'Four dry years without extra pumping', params: preset({ setup: 'drought', pump: 0 }) }
    ],

    controls: [
      { group: 'Set-up', items: [
        { key: 'setup', type: 'select', label: 'Event', restructure: true, options: SETUPS } ] },
      { group: 'The eruption', when: is('eruption'), items: [
        { key: 'so2', label: 'Gas from your volcano', min: 1, max: 100, step: 1, unit: 'Mt', fmt: v => v.toFixed(0), restructure: RESTART },
        { key: 'plume', label: 'Height of your column', min: 8, max: 40, step: 1, unit: 'km', fmt: v => v.toFixed(0), restructure: RESTART },
        { key: 'band', type: 'select', label: 'The volcano is', restructure: RESTART, options: [{ value: 'tropics', label: 'In the tropics' }, { value: 'high', label: 'Far north' }] } ] },
      { group: 'The storm', when: is('hurricane'), items: [
        { key: 'sst', label: 'Sea-surface temperature', min: 26, max: 31, step: 0.1, unit: '°C', fmt: v => v.toFixed(1), restructure: RESTART },
        { key: 'rmax', label: 'Size (radius of strongest wind)', min: 15, max: 80, step: 1, unit: 'km', fmt: v => v.toFixed(0), restructure: RESTART },
        { key: 'speed', label: 'Forward speed', min: 1, max: 10, step: 0.5, unit: 'm/s', fmt: v => v.toFixed(1), restructure: RESTART } ] },
      { group: 'The coast', when: is('hurricane'), items: [
        { key: 'shelf', label: 'Your sea is shallow out to', min: 15, max: 120, step: 5, unit: 'km', fmt: v => (+v).toFixed(0), restructure: RESTART },
        { key: 'marsh', label: 'Marsh in front of the town', min: 0, max: 10, step: 0.5, unit: 'km', fmt: v => v.toFixed(1), restructure: RESTART } ] },
      { group: 'The fire', when: is('wildfire'), items: [
        { key: 'line', label: 'Your firebreak, from the middle of the valley', min: -3, max: 3, step: 0.25, unit: 'km', fmt: v => (Math.abs(v) < 0.01 ? '0' : Math.abs(v).toFixed(2).replace(/0$/, '') + (v < 0 ? ' west,' : ' east,')), restructure: RESTART },
        { key: 'day', type: 'select', label: 'The day', restructure: RESTART, onChange: S => { Object.assign(S.p, DAYS[S.p.day]); }, options: [{ value: 'mild', label: 'A mild day, 22 °C' }, { value: 'hot', label: 'Hot and windy, 35 °C' }, { value: 'black', label: 'Like Black Saturday, 46 °C' }] } ] },
      { group: 'After the fire', when: is('wildfire'), items: [
        { key: 'storm', label: 'The first storm', min: 10, max: 150, step: 5, unit: 'mm', fmt: v => v.toFixed(0), restructure: RESTART } ] },
      { group: 'The drought', when: is('drought'), items: [
        { key: 'rain', label: 'Rain', min: 20, max: 100, step: 5, unit: '% of normal', fmt: v => v.toFixed(0), restructure: RESTART },
        { key: 'warm', label: 'Warmer by', min: 0, max: 3, step: 0.5, unit: '°C', fmt: v => v.toFixed(1), restructure: RESTART },
        { key: 'years', label: 'It lasts', min: 1, max: 6, step: 1, unit: 'years', fmt: v => v.toFixed(0), restructure: RESTART },
        { key: 'pump', label: 'Extra water pumped from the ground', min: 0, max: 1, step: 0.05, unit: '% of what is missing', fmt: v => (+v * 100).toFixed(0), restructure: RESTART } ] }
    ],

    setup,
    step,
    drawStage,
    onDrag,
    predict: PREDICT,
    onPointer(S, x, y, down, type) {
      if (type !== 'pointerdown') return;
      if (window.KITMS && window.KITMS.chipHit(S, x, y)) return;
    },

    plots: [
      { title: S => ({ eruption: 'Two worlds, month by month', hurricane: 'The sea on both coasts, hour by hour', wildfire: 'The fire, hour by hour', drought: 'Water level and ground, year by year' })[S.p.setup],
        draw(S, g) { plot1(S, g); } },
      { title: S => ({ eruption: 'How high it went, and how cold it got', hurricane: 'How far out it is shallow, and how high the sea climbs', wildfire: 'Where you cut, and what the creek carried', drought: 'What pumping gives, and what it costs' })[S.p.setup],
        draw(S, g) { plot2(S, g); } }
    ],

    readouts,
    equation,
    eqNote: S => EQ_NOTE[S.p.setup],

    problems: [
      { source: 'NGSS MS-ESS2 · one sphere changes the others',
        q: 'Pinatubo put about 17 Mt of SO₂ into the stratosphere in 1991. By how many degrees does the model say the world cooled at its coldest?',
        params: preset({ so2: 17, plume: 34 }),
        predict: { label: 'cooling', unit: '°C', tol: 0.1 },
        measure: S => -peakOf(eruptionRun({ so2: S.p.so2, plume: S.p.plume, lat: 15, years: ER_YEARS }), 'T').T,
        working: 'The SO₂ turns into sulfuric-acid droplets within about a month; they block about 3 W/m² of sunlight at their thickest and fall out over ' +
          'a year or so. The ocean’s surface layer takes time to cool, so the coldest comes in the second year: about 0.4 °C. The world measured ' +
          '0.3–0.5 °C of cooling in 1992–93.' },
      { source: 'Systems · a threshold decides',
        q: 'A volcano erupts 30 Mt of SO₂, but its column reaches only 15 km. How much of the SO₂ gets into the stratosphere?',
        params: preset({ so2: 30, plume: 15 }),
        predict: { label: 'SO₂ in the stratosphere', unit: 'Mt', tol: 0.05 },
        measure: S => S.p.so2 * stratFrac(S.p.plume),
        working: 'Over the tropics the stratosphere starts near 16 km. The model lets a column put SO₂ above the weather in proportion as its top clears ' +
          '14–18 km: a 15 km column gets only a quarter of it there, 7.5 Mt. The rest is rained out within weeks and never reaches the whole world.' },
      { source: 'NGSS MS-ESS3-2 · hazards on the coast',
        q: 'A storm the size of Katrina (strongest winds 55 km out) comes ashore over 27 °C water on a wide, shallow shelf. How high does the storm tide reach at the coast?',
        params: preset({ setup: 'hurricane', sst: 27, rmax: 55, speed: 6, shelf: 120, marsh: 2 }),
        predict: { label: 'storm tide', unit: 'm', tol: 0.08 },
        measure: S => hurricaneRun({ sst: S.p.sst, rmax: S.p.rmax, speed: S.p.speed, shelf: S.p.shelf }).atCoast,
        working: 'The 27 °C sea can power about 61 m/s winds. Over a wide shallow shelf the wind’s push and the current it drives along the coast pile ' +
          'the water up: about 5.5 m, plus 0.5 m for the low pressure where the transect crosses and 0.9 m of breaking waves — 6.9 m. Katrina’s high-water ' +
          'marks were 7–8.5 m; the model, like the engineers’ method it follows, runs a little low.' },
      { source: 'Interactions · the biosphere protects',
        q: 'Behind 10 km of marsh, how much lower is the water at the town than at the coast?',
        params: preset({ setup: 'hurricane', shelf: 120, marsh: 10 }),
        predict: { label: 'lower by', unit: 'm', tol: 0.05 },
        measure: S => MARSH_LOSS * S.p.marsh,
        working: 'Marsh plants and shallow water drag on the surge as it floods inland: about 7 cm for every kilometre (the US Army Corps of Engineers’ ' +
          'rule of thumb, 1 ft per 2.75 miles). Ten kilometres take off about 0.7 m — the difference between a flooded ground floor and a dry one.' },
      { source: 'Modelling · the Kraft rule',
        q: 'A storm stalls at 1 m/s over a 29.5 °C sea, as Harvey did in 2017. How much rain falls in all?',
        params: preset({ setup: 'hurricane', sst: 29.5, speed: 1, shelf: 120 }),
        predict: { label: 'rain', unit: 'mm', tol: 0.1 },
        measure: S => hurricaneRun({ sst: S.p.sst, rmax: S.p.rmax, speed: S.p.speed, shelf: S.p.shelf }).rain,
        working: 'A slow storm rains on the same place for longer: forecasters’ Kraft rule gives 100 inches divided by the forward speed in knots, and ' +
          'warmer water holds about 7 % more moisture for every °C. About 1,400 mm — Harvey dropped up to 1,539 mm on Texas.' },
      { source: 'NGSS MS-ESS3-2 · forecasting a hazard',
        q: 'On 7 February 2009 Melbourne reached 46.4 °C with 6 % humidity, a 45 km/h wind and a drought factor of 10. What was the fire danger index?',
        params: preset({ setup: 'wildfire', temp: 46.4, rh: 6, wind: 45, dry: 10, day: 'black' }),
        predict: { label: 'fire danger', unit: '', tol: 0.05 },
        measure: S => ffdi(S.p.temp, S.p.rh, S.p.wind, S.p.dry),
        working: 'McArthur’s index rises with temperature, dryness and wind and falls with humidity: about 138. Anything over 100 is now called ' +
          '“catastrophic” — a category Australia created after that day, Black Saturday.' },
      { source: 'Interactions · fire changes the water cycle',
        q: 'After the fire, a 50 mm storm falls on the burned slopes. How many millimetres run off (curve number 85)?',
        params: preset({ setup: 'wildfire', storm: 50 }),
        predict: { label: 'runoff', unit: 'mm', tol: 0.05 },
        measure: S => scsRunoff(S.p.storm, CN_BURNED),
        working: 'The curve number method: S = 25400/85 − 254 = 45 mm of storage, the first 9 mm soak in, and Q = (50 − 9)²/(50 − 9 + 45) ≈ 19.6 mm. ' +
          'The forest it was (curve number 55) would have shed 0.3 mm — about sixty times less.' },
      { source: 'NGSS MS-ESS3-3 · people change the land',
        q: 'In this valley the ground sinks 1 m for every 15 m that the water level falls to a new low. After four dry years with full pumping the level has fallen 26.6 m. How many centimetres did the ground sink?',
        params: preset({ setup: 'drought', pump: 1 }),
        predict: { label: 'sinking', unit: 'cm', tol: 0.03 },
        measure: S => droughtVerdict(S.p).sub * 100,
        working: '26.6 ÷ 15 = 1.77 m = <b>177 cm</b>, about the height of a grown-up. When the rain comes back the water level rises again. The ground does not.' }
    ],

    walkthrough: [
      { title: '1 · A volcano in the geosphere',
        ask: 'Can one volcano in the Philippines change the temperature of the whole world?',
        reveal: '<b>Yes — if its column reaches the stratosphere.</b> The SO₂ becomes droplets that spread round the planet and reflect sunlight; the ' +
          'whole world cooled about 0.4 °C after Pinatubo. Watch the veil spread on the globe.', params: preset({ so2: 17, plume: 34 }) },
      { title: '2 · The threshold',
        ask: 'Make the eruption bigger but keep its column at 12 km. What happens to the world?',
        reveal: '<b>Almost nothing.</b> Below the stratosphere the rain washes the SO₂ out in weeks. Height, not just size, decides whether an eruption ' +
          'reaches the other spheres.', params: preset({ so2: 30, plume: 12 }) },
      { title: '3 · A loop back',
        ask: 'After Pinatubo, CO₂ rose more slowly for a year. Why would a volcano slow CO₂ down?',
        reveal: '<b>The biosphere answered.</b> Cooler soils breathe out less CO₂, so the air gained about 1 ppm less that year — the atmosphere changed the ' +
          'biosphere, which changed the atmosphere back.', params: preset({ so2: 17, plume: 34 }) },
      { title: '4 · What powers a hurricane',
        ask: 'Lower the sea temperature to 25 °C. What happens to the storm?',
        reveal: '<b>It cannot become a hurricane.</b> The storm’s energy is the heat and water the warm sea gives the air: every degree of sea ' +
          'surface adds wind. The hydrosphere powers the atmosphere.', params: preset({ setup: 'hurricane', sst: 26 }) },
      { title: '5 · Size matters for water',
        ask: 'Katrina was Category 3 at landfall, Camille Category 5. Which pushed the higher surge on the same coast?',
        reveal: '<b>Katrina.</b> It was three times wider, so strong winds pushed on far more of the shallow shelf. See the model against both on the ' +
          'second graph — a model worth trusting must match real events.', params: preset({ setup: 'hurricane', sst: 27, rmax: 55, speed: 6, shelf: 120, marsh: 2 }) },
      { title: '6 · Marshes as a shield',
        ask: 'Add 10 km of marsh in front of the town. How much does it help?',
        reveal: '<b>About 0.7 m less water at the town.</b> Plants and shallow water slow the surge — the biosphere protecting people from the ' +
          'hydrosphere. Losing coastal wetlands makes storms more dangerous.', params: preset({ setup: 'hurricane', shelf: 120, marsh: 10 }) },
      { title: '7 · Fire, then flood',
        ask: 'The fire is out. Why does the first storm after it cause floods and mudslides?',
        reveal: '<b>The burned soil sheds water.</b> With no plants and a water-repellent crust, a 50 mm storm runs off sixty times faster than it ran ' +
          'off the forest, carrying soil into the creek. The biosphere’s loss becomes the hydrosphere’s and the geosphere’s problem.', params: preset({ setup: 'wildfire', storm: 50 }) },
      { title: '8 · Water for the crops, or ground under your feet?',
        ask: 'Set the pump so that your crops get at least two thirds of their water in the dry years, and your ground sinks less than 50 cm. Is there such a setting?',
        reveal: '<b>Yes: about 25 %.</b> The crops get 69 of every 100 litres they need, and the ground sinks 44 cm. Look at the plates: the air changed first, then the water, then living things, and last the rock and soil. In California’s San Joaquin Valley the ground has sunk by up to 9 m since the 1920s.', params: preset({ setup: 'drought', pump: 0.25 }) }
    ],

    quiz: [
      { q: 'How can a volcanic eruption cool the whole Earth?',
        options: ['Its ash blocks the sun everywhere for years', 'Sulfur dioxide makes droplets in the stratosphere that reflect sunlight', 'Lava cools the ocean', 'It makes more clouds over the volcano'],
        answer: 1, why: 'Ash falls out in days. SO₂ that reaches the stratosphere forms sulfuric-acid droplets that spread round the world and reflect sunlight for a year or two.' },
      { q: 'Katrina (Category 3) pushed a higher storm surge than Camille (Category 5) on the same coast. Why?',
        options: ['Katrina was faster', 'Katrina was much larger, so its winds pushed on more of the shallow sea floor', 'The tide was higher', 'Categories measure rain, not wind'],
        answer: 1, why: 'Surge depends on how much sea the wind pushes, not only how hard. A wide storm over a wide, shallow shelf piles up the most water.' },
      { q: 'How do coastal marshes protect towns from hurricanes?',
        options: ['They block the wind', 'Their plants and shallow water slow the surge, lowering it by several centimetres per kilometre', 'They absorb all the rain', 'They make the storm weaker at sea'],
        answer: 1, why: 'Marsh plants drag on the flooding water. About 7 cm is lost for every kilometre of marsh — the biosphere shielding people from the hydrosphere.' },
      { q: 'Why can a storm after a wildfire cause floods and mudslides?',
        options: ['Fires make storms stronger', 'Burned soil repels water and nothing holds it, so rain runs off carrying soil', 'Ash makes the rain heavier', 'Firefighting water fills the rivers'],
        answer: 1, why: 'Fire removes plants and litter and can leave a water-repellent layer in the soil. Rain that once soaked in runs off, and takes the soil with it.' },
      { q: 'Why is the land sinking in parts of California’s Central Valley?',
        options: ['Earthquakes', 'Pumping groundwater squeezes clay layers underground', 'Heavy farm machines', 'The sea is rising'],
        answer: 1, why: 'When wells lower the water in an aquifer, the clay between the sand layers is squeezed and compacts for good: the land surface sinks.' },
      { q: 'An event starts in one sphere. Which spheres does it change?',
        options: ['Only that one', 'Only the atmosphere', 'Often all four, and they can change each other back', 'Only the living things'],
        answer: 2, why: 'The spheres are one system. A volcano (geosphere) changes the air, the ocean and the plants — and the plants change the air back.' }
    ],

    notes: '<b>Where this shows up.</b><ul>' +
      '<li>NGSS <b>MS-ESS3-2</b>: analyze and interpret data on natural hazards to forecast future events and inform technologies to lessen them.</li>' +
      '<li>NGSS <b>MS-ESS2</b> and <b>MS-ESS3-3</b>: Earth’s systems interact; human activities (pumping, clearing wetlands) change them.</li>' +
      '<li>NGSS cross-cutting concepts <b>Cause and Effect</b> and <b>Systems and System Models</b>: chains of causes across subsystems, and models checked against real events.</li></ul>' +
      '<div class="pyq"><em>Misconception to catch</em> “A bigger eruption always cools the world more.” Only what reaches the stratosphere counts.</div>' +
      '<div class="pyq"><em>Misconception to catch</em> “The category tells you the storm surge.” Size and the sea floor matter as much as the wind.</div>' +
      '<div class="pyq"><em>Misconception to catch</em> “After a fire, the danger is over.” The first storms bring floods and debris flows.</div>' +
      '<div class="pyq"><em>Misconception to catch</em> “Groundwater refills, so pumping is free.” Squeezed clay never holds that water again, and the land stays sunk.</div>'
  });

  const EQ_NOTE = {
    eruption: 'A <b>two-layer energy balance</b>: the ocean’s upper layer warms or cools with the sunlight it gets and the heat it loses to space and to the ' +
      'deep ocean. The veil of droplets is the forcing; the ocean’s slowness is why the coldest comes a year or more after the eruption.',
    hurricane: 'The <b>bathystrophic storm tide</b>, the method engineers used before today’s computer models: across the shelf, the slope of the water ' +
      'balances the wind’s push and the Coriolis force on the current along the coast. Shallow water piles up the most.',
    wildfire: 'Fire spreads by <b>minimum travel time</b>: from every burning cell to its neighbours, at a speed set by the fuel’s dryness, the wind along ' +
      'that direction and the slope (Rothermel). Where the flames grow intense enough, the fire climbs into the crowns and runs over three times faster.',
    drought: 'A <b>water balance</b>: what the crops need is evaporation demand times the crop’s coefficient; the canal, the usual wells and extra pumping ' +
      'meet it. Extra pumping lowers the aquifer, and the clay it squeezes lowers the land.'
  };

  const MODEL = { eruptionRun, peakOf, stratFrac, ERUPTIONS, stormTide, hurricaneRun, HURRICANES, mpi, pcOf, catOf, ffdi, dangerOf, headRos, byram,
    flameLength, crownThreshold, scsRunoff, droughtRun, yearOf, et0Month, fireOf, burnedHa, FIRE, CN_FOREST, CN_BURNED, MARSH_LOSS, droughtVerdict, dryEnd, hurricaneVerdict, wfVerdict, eruptionVerdict, DAYS, BASE: () => BASE };
  L.models = L.models || {};
  L.models['g6a-one-event'] = MODEL;
})(window.InsightLab);
