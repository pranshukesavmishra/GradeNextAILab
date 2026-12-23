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
    { value: 'eruption', label: 'How high does it go?', teaches: ['A4.5', 'A4.6'] },
    { value: 'hurricane', label: 'One storm, two coasts', teaches: ['A4.5', 'A4.6'] },
    { value: 'wildfire', label: 'Cut a line, then comes the rain', teaches: ['A4.5', 'A4.6'] },
    { value: 'drought', label: 'The rain comes back. Does the ground?', teaches: ['A4.5', 'A4.6'] }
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
  function setup(S) {
    const p = S.p, home = { theta: -1.5708, phi: 0.09, dist: 24, target: [0, 0, 0], fov: 0.55 };
    if (!S.cam || S.camFor !== p.setup) { S.cam = Camera(home); S.cam.minDist = 3; S.cam.maxDist = 70; S.camFor = p.setup; }
    S.seed = 20260925; S.gas = p.so2; S.ta = 0; S.done = false; S.after = 0; S.res = null; S.turn = []; S.say = null; S.wrong = null;
    S.te = 0;                                                    // eruption: years since
    S.th = HT0;                                                // hurricane: hours to landfall
    S.tw = 0;                                                    // wildfire: the scripted clock, s
    S.td = DR_T0;                                                    // drought: years
    if (p.setup === 'eruption') { eruptionOf(S); if (typeof window !== 'undefined' && window.EARTH && window.EARTH.load && !window.EARTH.ready()) window.EARTH.load(); }
    if (p.setup === 'hurricane') hurricaneOf(S);
    if (p.setup === 'wildfire') { if (DAYS[p.day]) Object.assign(p, DAYS[p.day]); fireOf(S); }
    if (p.setup === 'drought') droughtOf(S);
  }
  function step(S, dt) {
    const p = S.p;
    S.ta += dt;
    if (p.setup === 'eruption') { S.te = Math.min(ER_T, S.te + dt * (S.te < ER_M ? ER_M / 5 : (ER_T - ER_M) / (ER_S - 5))); if (S.te >= ER_T) { if (!S.done) { const V = eruptionVerdict(p), k = [p.so2, p.band].join(); if (S.erKey !== k) { S.erKey = k; S.erLog = []; } S.erLog = S.erLog.filter(q => q.h !== p.plume).concat([{ h: p.plume, T: V.a }]); } S.done = true; S.after += dt; } }
    else if (p.setup === 'hurricane') { S.th = Math.min(HT1, S.th + dt); if (S.th >= HT1) { if (!S.done) { const V = hurricaneVerdict(p), k = [p.sst, p.rmax, p.speed].join(), u = shelfKm(p); if (S.huKey !== k) { S.huKey = k; S.huLog = [{ u: STEEP, v: V.b }]; } S.huLog = S.huLog.filter(q => q.u !== u).concat([{ u, v: V.a }]); } S.done = true; S.after += dt; } }
    else if (p.setup === 'wildfire') { S.tw = Math.min(WF_END, S.tw + dt); if (S.tw >= WF_END) { if (!S.done) { const V = wfVerdict(p), k = [p.temp, p.wind, p.storm].join(); if (S.wfKey !== k) { S.wfKey = k; S.wfLog = []; } S.wfLog = S.wfLog.filter(q => q.line !== p.line).concat([{ line: p.line, ha: V.ha, pools: V.pools, pools0: V.pools0 }]); } S.done = true; S.after += dt; } }
    else { const e = dryEnd(p); if (S.td < e) S.td = Math.min(e, S.td + dt * (e - DR_T0) / 20); if (S.td >= e) { if (!S.done) { const V = droughtVerdict(p), k = [p.rain, p.warm, p.years].join(), u = pc(pumpOf(p)); if (S.drKey !== k) { S.drKey = k; S.drLog = []; } S.drLog = S.drLog.filter(q => q.u !== u).concat([{ u, sub: V.sub * 100, crop: V.crop * 100 }]); } S.done = true; S.after += dt; } }
  }

  const fmtN = (v, dd) => v.toLocaleString('en', { maximumFractionDigits: dd || 0, minimumFractionDigits: dd || 0 });

  /* ============================================================
     THE STAGE — drawn in GL3 (docs/GL3_GUIDE.md)
     ============================================================ */
  const SANS = '"IBM Plex Sans",sans-serif';
  const text = (x, s, a, b, font, col, al) => { x.font = font; x.fillStyle = col; x.textAlign = al || 'left'; x.textBaseline = 'middle'; x.fillText(s, a, b); };
  const chip = (g, x, y, a, col, fs) => { const c = g.ctx; fs = fs || 12.5; c.save(); c.font = '700 ' + fs + 'px ' + SANS; const w = c.measureText(a).width + 14; x = clamp(x, w / 2 + 4, g.w - w / 2 - 4); c.fillStyle = 'rgba(9,13,23,.90)'; c.beginPath(); c.roundRect(x - w / 2, y - fs * 0.8, w, fs * 1.6, 5); c.fill(); text(c, a, x, y + 0.5, c.font, col, 'center'); c.restore(); };
  const h1 = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
  const mixH = (a, b, u) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), f = k => Math.round(((A >> k) & 255) + (((B >> k) & 255) - ((A >> k) & 255)) * clamp(u, 0, 1)); return '#' + ((1 << 24) + (f(16) << 16) + (f(8) << 8) + f(0)).toString(16).slice(1); };
  /* four brass-framed plates, one for each sphere: "?" until the verdict, then each turns to its own number, in the order it moved */
  const SPHERES = { rock: ['ROCK AND SOIL', '#F0C48A'], water: ['WATER', '#8FD0FF'], air: ['AIR', '#CFE3F2'], life: ['LIVING THINGS', '#A9E37C'] };
  const ORDER = ['rock', 'water', 'air', 'life'];                  // where the plates stand, the same in every tab: not the order of the answer
  function dials(K, o) {
    const tiny = o.w < 12, g = K.group({ at: o.at }), n = 4, w = o.w / n - o.gap, h = o.h, P = [];
    for (let i = 0; i < n; i++) { const u = K.group({ in: g, at: [(i - 1.5) * (w + o.gap), 0, h / 2], rot: [-0.10, 0, 0] }); K.box([w + 0.10, 0.10, h + 0.10], 'brass', { in: u, at: [0, 0.06, 0], bevel: 0.03 }); const s = K.screen(w, h, { in: u, at: [0, 0.004, 0], rot: [Math.PI / 2, 0, 0], px: 720, lit: false }); s.material.toneMapped = false; P.push(s); }
    return { show(S, list) { ORDER.forEach((sp, i) => { const q = list && list.find(e => e.sphere === sp), k = q ? (S.turn || []).indexOf(sp) : -1, on = k >= 0, S1 = SPHERES[sp], ask = !!q; P[i].paint([sp, q && q.big, q && q.small, on, k, ask, S.wrong === sp].join('|'), (x, W, H) => { x.fillStyle = S.wrong === sp ? '#4A2323' : on ? '#14202E' : ask ? '#2C4258' : '#26303B'; x.fillRect(0, 0, W, H); const fit = (s, y, px, col) => { x.font = '700 ' + px + 'px ' + SANS; while (x.measureText(s).width > W * 0.93 && px > 24) { px -= 3; x.font = '700 ' + px + 'px ' + SANS; } text(x, s, W / 2, y, x.font, col, 'center'); }; fit((on && !q.still ? (k + 1) + ' · ' : '') + S1[0], H * 0.19, H * 0.20, S1[1]); if (on) { fit(q.big, H * 0.52, H * (tiny ? 0.38 : 0.34), '#FFFFFF'); fit(tiny && q.t || q.small, H * 0.83, H * (tiny ? 0.27 : 0.19), '#C9D6E4'); } else if (S.wrong === sp) fit('not yet', H * 0.62, H * 0.32, '#FFB0A0'); else fit(ask ? 'tap' : '?', H * 0.62, H * (ask ? 0.34 : 0.5), ask ? '#FFD36B' : '#6E7C8C'); }); }); } };
  }
  /* taps on the plates, and the sentence that tells how one sphere pushed the next */
  const DIALS = p => ({ eruption: () => erDials(p, eruptionVerdict(p)), hurricane: () => huDials(p, hurricaneVerdict(p)), wildfire: () => wfDials(p, wfVerdict(p)), drought: () => droughtDials(p, droughtVerdict(p)) })[p.setup]();
  function plateTap(S, sp) { const L1 = DIALS(S.p), q = L1.find(e => e.sphere === sp); S.turn = S.turn || []; S.wrong = null; if (S.turn.includes(sp)) { S.say = sp; return; } if ((q.need || []).some(n => !S.turn.includes(n))) { S.wrong = sp; S.say = null; S.miss = (S.miss || 0) + 1; return; } if (q.still) S.turn.push(sp); else { const f = S.turn.findIndex(t => L1.find(e => e.sphere === t).still); f < 0 ? S.turn.push(sp) : S.turn.splice(f, 0, sp); } S.say = sp; }
  function plateHandles(S, g, at, o) {                             // at: the middle of the row; o: the same as for dials()
    if (!S.done || !window.GL3) return; const G = window.GL3, w = o.w / 4, tiny = g.w < 480, L1 = DIALS(S.p), pts = ORDER.map((sp, i) => G.at(S, [at[0] + (i - 1.5) * w, at[1], at[2] + o.h / 2])); ORDER.forEach((sp, i) => g.handle(pts[i].x, pts[i].y, tiny ? 30 : 44, 'plate-' + sp));
    const left = L1.filter(q => !q.still && !(S.turn || []).includes(q.sphere)).length, q = S.say && L1.find(e => e.sphere === S.say), msg = q ? q.link : S.wrong ? 'Not yet. Something else had to change before ' + SPHERES[S.wrong][0].toLowerCase() + ' could.' : left ? 'Which sphere changed first? Tap the plates in order.' : '';
    if (!msg) return; const c = g.ctx, fs = tiny ? 11.5 : 14, mw = tiny ? g.w - 20 : Math.min(g.w - 40, 620); c.save(); c.font = '600 ' + fs + 'px ' + SANS; const W1 = msg.split(' '), R = ['']; W1.forEach(k => { const t = R[R.length - 1] + (R[R.length - 1] ? ' ' : '') + k; if (c.measureText(t).width > mw - 24) R.push(k); else R[R.length - 1] = t; }); const bw = Math.max(...R.map(t => c.measureText(t).width)) + 24, bh = R.length * fs * 1.32 + 12, y0 = g.h - bh - 8, x0 = g.w / 2 - bw / 2; c.fillStyle = 'rgba(9,13,23,.93)'; c.strokeStyle = S.wrong ? '#E07A66' : '#D9B25A'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(x0, y0, bw, bh, 8); c.fill(); c.stroke(); R.forEach((t, i) => text(c, t, g.w / 2, y0 + 6 + fs * 0.66 + i * fs * 1.32, c.font, '#F2F6FA', 'center')); c.restore();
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
  const LAYERS = [['sand', 0.8], ['clay', 1.1], ['sand', 0.7], ['clay', 1.1], ['sand', 0.7], ['clay', 1.1], ['sand', 0.6], ['soil', 0.4]];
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
    const Z = z => H * (0 - z) / (0 - DEEP), shrink = clamp(1 - sub / 3.3, 0.2, 1); x.clearRect(0, 0, W, H); let z = DEEP; const wz = waterZ(head) , tag = [];
    LAYERS.forEach(([k, t], li) => { const th = k === 'clay' ? t * shrink : t, a = Z(z + th), b = Z(z), T1 = k === 'sand' ? tile('sand') : tile(k); x.drawImage(T1, 0, 0, 1200, 170, 0, a, W, b - a + 1); if (k === 'sand') { const top = Math.min(z + th, wz - (z > wz ? 99 : 0)); if (top > z) { const ya = Z(top), f = (top - z) / th; x.drawImage(tile('wet'), 0, 170 * (1 - f), 1200, 170 * f, 0, ya, W, b - ya + 1); x.fillStyle = 'rgba(40,130,180,.30)'; x.fillRect(0, ya, W, b - ya); } } x.strokeStyle = 'rgba(30,20,12,.35)'; x.lineWidth = 2; x.beginPath(); for (let i = 0; i <= 40; i++) x.lineTo(i / 40 * W, a + 2.5 * Math.sin(i * 0.9 + li * 2)); x.stroke(); tag.push([k, (a + b) / 2, b - a]); z += th; });
    if (names) { const f = names; tag.forEach(([k, y, h], i) => { if (i === 2) text(x, 'sand full of water', W * 0.17, y - h * 0.18, '700 ' + f + 'px ' + SANS, '#FFFFFF'); if (i === 1 || i === 5) text(x, i === 5 ? 'clay, a wet sponge' : 'clay', W * 0.17, y, '700 ' + Math.min(f, h * 0.8) + 'px ' + SANS, '#F6E7D2'); }); }
  }
  const drGeo = tiny => tiny ? { w: 5.2, gap: 0.5, x: [-2.85, 2.85], lev: -5.85, pipe: 1.75 } : { w: 8.4, gap: 0.6, x: [-4.5, 4.5], lev: -9.35, pipe: 3.1 };
  const FY = -2, LEV = { y: -2.3, z0: -1.9, h: 3.0 };
  function drawDrought(S, g) {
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
        const sign = K.screen(tiny ? 1.7 : 1.7, 0.46, { at: [px, FY - 0.20, 0.23], rot: [Math.PI / 2, 0, 0], px: 640, lit: false }); sign.paint('s', (x, W, H) => { x.fillStyle = '#FFD84D'; x.fillRect(0, 0, W, H); x.strokeStyle = '#1D2733'; x.lineWidth = 10; x.strokeRect(5, 5, W - 10, H - 10); text(x, 'YEAR 1', W / 2, H * 0.46, '700 136px ' + SANS, '#1D2733', 'center'); x.fillStyle = '#C62828'; x.fillRect(0, H - 12, W, 12); });
        const man = K.group({ in: u, at: [px - cx + (tiny ? 0.92 : 1.15), FY + 0.22, 0] }), cl = k ? '#4C7A8C' : '#C8472F'; [-0.09, 0.09].forEach(a => K.lathe([[0, 0], [0.075, 0], [0.085, 0.40], [0.10, 0.80], [0, 0.82]], 'matt', { in: man, at: [a, 0, 0], m: { color: '#3A4A63' } })); K.lathe([[0, 0.78], [0.19, 0.80], [0.20, 1.05], [0.23, 1.32], [0.17, 1.42], [0.06, 1.46], [0, 1.47]], 'matt', { in: man, m: { color: cl } }); [-1, 1].forEach(a => K.tube([[a * 0.21, 0, 1.36], [a * 0.29, -0.02, 1.08], [a * 0.25, -0.10, 0.84]], 0.055, 'matt', { in: man, m: { color: cl } })); K.sphere(0.115, 'skin', { in: man, at: [0, 0, 1.58] }); K.lathe([[0.21, 0], [0.12, 0.02], [0.115, 0.10], [0, 0.12]], 'matt', { in: man, at: [0, 0, 1.63], m: { color: '#D9C08A', side: T.DoubleSide } });
        const face = K.screen(L1.w, -DEEP, { at: [cx, FY - 0.004, DEEP / 2], rot: [Math.PI / 2, 0, 0], px: tiny ? 900 : 1300, lit: false }); face.material.transparent = true;
        return { u, cr, n, nx, ny, pour, rise, ditch, crates, face, wx, cx, man };
      });
      // the pump lever: a post with a brass scale, and a handle that slides on it
      const lx = L1.lev; K.box([0.16, 0.16, LEV.h + 0.5], 'castIron', { at: [lx, LEV.y + 0.12, LEV.z0 + LEV.h / 2] }); const ls = K.screen(tiny ? 0.62 : 0.85, LEV.h + 0.3, { at: [lx + (tiny ? 0 : -0.05), LEV.y, LEV.z0 + LEV.h / 2], rot: [Math.PI / 2, 0, 0], px: 340, lit: false }); ls.paint('l', (x, W, H) => { x.fillStyle = '#F6F1E2'; x.fillRect(0, 0, W, H); const k = LEV.h / (LEV.h + 0.3); for (let i = 0; i <= 4; i++) { const y = H * (0.5 + k * (0.5 - i / 4)); x.fillStyle = '#1D2733'; x.fillRect(W * 0.62, y - 4, W * 0.3, 8); text(x, i * 25 + '', W * 0.56, y, '700 ' + (tiny ? 118 : 92) + 'px ' + SANS, '#1D2733', 'right'); } }); const lh = K.group(); K.box([0.42, 0.16, 0.13], 'gloss', { in: lh, m: { color: '#D8372F' } });
      const rain = streaks(K, 420, 0.42, 0.05), dl = dials(K, { at: [0, FY - 2.1, DEEP - 0.1], w: tiny ? 11.2 : 17.4, gap: tiny ? 0.16 : 0.30, h: tiny ? 1.35 : 1.35 });
      const paintFarm = (F, now, yr, t) => { const c = yr.crop, sz = 0.55 + 0.55 * clamp((c - 0.4) / 0.6, 0, 1), col = mixH('#B79A55', '#4E8B34', clamp((c - 0.5) / 0.42, 0, 1)); for (let i = 0; i < F.n; i++) { const a = i % F.nx, b = Math.floor(i / F.nx), dead = h1(i + 400) > c + 0.12; F.cr.at(i, L1.w * (-0.245 + 0.69 * (a + 0.5) / F.nx) + 0.05 * (h1(i) - 0.5), -1.0 + b * 0.5, 0.05, sz * (dead ? 0.55 : 0.88 + 0.24 * h1(i + 7))); F.cr.tint(i, dead ? '#A98B52' : mixH(col, '#2F6B2A', 0.25 * h1(i + 3))); } F.cr.done(F.n); };
      const last = ['', ''];
      return s => {
        const p1 = s.p, tE = Math.min(s.td, dryEnd(p1) - 0.01), rows = [droughtOf(s), twinOf(s)]; farm.forEach((F, k) => {
          const now = drAt(rows[k], tE), y = Math.floor(tE), Y = rows[k].years[y], crop = Y.need > 0 ? Y.got / Y.need : 1, m = Math.floor(tE * 12), f = tE * 12 - m, nx = rows[k].rows[Math.min(m + 1, rows[k].rows.length - 1)], sub = now.sub + (nx.sub - now.sub) * f, head = now.head + (nx.head - now.head) * f;
          F.u.position.z = -sub; F.face.paint(sub.toFixed(2) + '|' + head.toFixed(1), (x, W, H) => paintCut(x, W, H, sub, head, tiny ? 54 : 46)); const key = crop.toFixed(2); if (last[k] !== key) { last[k] = key; paintFarm(F, now, { crop }, s.ta); } F.crates.forEach((c, i) => { c.visible = i < Math.round(crop * 10); });
          const pumpOn = k === 0 && now.extra > 1 && s.ta > 0 && !s.done, wz = waterZ(head); for (let i = 0; i < 60; i++) { const u = (h1(i) + s.ta * 1.6) % 1; F.pour.at(i, F.wx + 0.50 + 0.04 * (h1(i + 3) - 0.5), -1.5 + 0.05 * (h1(i + 5) - 0.5), 0.17 - 0.15 * u * u, pumpOn ? 1 : 0.0001); } F.pour.done(60); for (let i = 0; i < 44; i++) { const u = (i / 44 + s.ta * 0.35) % 1; F.rise.at(i, F.cx + F.wx + 0.02 * Math.sin(i * 9), FY - 0.17, wz + (-sub - wz) * u, pumpOn ? 1 : 0.0001); } F.rise.done(44); F.ditch.scale.y = 0.25 + 0.75 * clamp((crop - 0.45) / 0.55, 0, 1);
        });
        lh.position.set(lx + 0.24, LEV.y - 0.06, LEV.z0 + LEV.h * pumpOf(p1)); const cur = drAt(rows[0], tE), wet = s.ta > 0 && !s.done ? (cur.dr ? p1.rain / 100 * 0.5 : 1) : 0, n = Math.round(420 * wet); for (let i = 0; i < n; i++) { const u = (h1(i) + s.ta * 0.9) % 1; rain.drop(i, e0 + (e1 - e0) * h1(i + 50), -1.9 + 3.8 * h1(i + 90), 4.6 * (1 - u) - 0.1); } rain.done(n);
        const Vd = s.done ? droughtVerdict(p1) : null; dl.show(s, Vd ? droughtDials(p1, Vd) : null);
      };
    }, { focus: [0, 0, -1.5], radius: tiny ? 8 : 12, env: 0.7, key: 2.5, light: [-4, -7, 7], frame: tiny ? [[-6.15, -2.6, -7.9], [5.5, 0, 2.3]] : [[-9.8, -2.6, -7.9], [8.9, 0, 2.6]], view: { theta: -1.5708, phi: 0.09 } });
    G.draw(g, S, sc, { bg: '#BFD6E6' });
    const hp = [L1.lev + 0.24, LEV.y - 0.14, LEV.z0 + LEV.h * pumpOf(p)]; G.handle(g, S, hp, 'pump', { r: tiny ? 11 : 14 });
    const yr = Math.min(9, Math.floor(t)) , cm = v => Math.round(v * 100), hd = v => (v < -0.05 ? '−' + Math.abs(v).toFixed(1) : '0.0') + ' m';
    if (!tiny) { const lab = [], lv = G.at(S, [L1.lev, LEV.y, LEV.z0 - 0.35]); chip(g, lv.x, lv.y + 8, 'extra pumping, %', '#FFD36B'); [[r, 0], [q, 1]].forEach(([v, k]) => lab.push({ at: [L1.x[k] + L1.w / 2 - 0.6, FY - 0.05, waterZ(v.head)], text: 'water level ' + hd(v.head), side: 'b', colour: '#9FDCFF' })); G.labels(g, S, lab); }
    ['YOUR FARM', 'NEIGHBOUR'].forEach((nm, k) => { const a = G.at(S, [L1.x[k] + (tiny ? 0 : 0.6), 1, 2.35]); chip(g, a.x, a.y, (tiny && S.ta ? k ? 'NEIGHBOUR' : 'YOURS' : nm) + (S.ta ? (tiny ? ' · ' : ' · ground ') + (cm((k ? q : r).sub) ? '−' + cm((k ? q : r).sub) + ' cm' : '0 cm') : ''), k ? '#CFE3F2' : '#FFD36B', tiny ? 10.5 : 13); });
    plateHandles(S, g, [0, FY - 2.1, DEEP - 0.1], { w: tiny ? 11.2 : 17.4, h: 1.35 });
    K0.header(g, V ? (V.ans === 'lower' ? 'Your ground lies ' + cm(V.sub) + ' cm lower, for good. The neighbour’s did not move' : 'Both farms lie as high as they did in year 1') : !S.ta ? p.rain >= 100 ? 'Two farms, and normal rain. How much extra water will you pump?' : 'Two farms, ' + p.years + ' dry year' + (p.years > 1 ? 's' : '') + ' coming. How much extra water will you pump?' : 'Year ' + yr + ': ' + (r.dr ? 'dry, only ' + p.rain + ' % of the normal rain' : yr < DRY0 ? 'normal rain' : 'the normal rain is back'),
      V ? (V.noDry ? 'no dry years, and all the crops had their water' : tiny ? 'your crops got ' + Math.round(V.crop * 100) + ' % of their water, the neighbour’s ' + Math.round(V.crop0 * 100) + ' %' : 'in the dry years your crops got ' + Math.round(V.crop * 100) + ' % of the water they needed, the neighbour’s ' + Math.round(V.crop0 * 100) + ' %') : tiny ? 'sinking true to size, depth at a tenth' : 'the ground and its sinking are true to size; depth is drawn at a tenth, so the clay looks squeezed 10 times too much');
  }
  const droughtDials = (p, V) => { const dry = p.rain < 100, moved = V.sub > 0.005; return [
    { sphere: 'air', still: !dry, big: dry ? '−' + (100 - p.rain) + ' % rain' : 'normal', t: dry ? 'dry air' : 'rain', small: dry ? 'for ' + p.years + ' dry year' + (p.years > 1 ? 's' : '') : 'rain, as always', link: dry ? 'Air: less rain fell, and the warmer air drank more water from the fields.' : 'The air changed nothing: the rain was normal.' },
    { sphere: 'water', need: dry ? ['air'] : [], still: !moved, big: V.low > 0.05 ? '−' + V.low.toFixed(1) + ' m' : 'no change', t: 'level', small: 'lowest water level below ground', link: moved ? 'Air to water: the canal ran low, so you pumped, and the water level under the ground fell.' : 'You pumped no extra water, so the level under the ground stayed.' },
    { sphere: 'life', need: dry ? ['air'].concat(moved ? ['water'] : []) : [], still: !dry, big: dry ? Math.round(V.crop * 100) + ' %' : 'no change', t: 'crops’ water', small: 'of the water the crops needed', link: dry ? (moved ? 'Water to living things: the pumped water kept your crops at ' + Math.round(V.crop * 100) + ' %. Without it they get ' + Math.round(V.crop0 * 100) + ' %.' : 'Air to living things: with less water the crops grew thin.') : 'The crops had all their water.' },
    { sphere: 'rock', need: moved ? ['air', 'water'] : [], still: !moved, big: moved ? '−' + Math.round(V.sub * 100) + ' cm' : 'no change', t: 'ground', small: moved ? 'clay squeezed, ground sunk' : 'the clay was not squeezed', link: moved ? 'Water to rock and soil: with the water gone from the sand, the clay between was squeezed flat, and the ground sank.' : 'The clay kept its water, so the ground stayed where it was.' }]; };
  function onDrag(S, e) {
    if (e.id.startsWith('plate-')) { if (e.phase === 'end') plateTap(S, e.id.slice(6)); return; }
    if (e.phase !== 'move') return; const p = S.p, G = window.GL3, tiny = !!S._tiny;
    if (e.id === 'plume') { const L1 = earGeo(tiny), X = tiny ? L1.x[0] : L1.x[0] + 1.75, z0 = tiny ? 1.2 : 0.95, hk = tiny ? 0.1 : 0.135, a = G.at(S, [X, -1.1, z0 + 8 * hk]), b = G.at(S, [X, -1.1, z0 + 40 * hk]), dx = b.x - a.x, dy = b.y - a.y, u = clamp(((e.x - a.x) * dx + (e.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1), v = Math.round((8 + 32 * u) * 10) / 10; if (v !== p.plume) { p.plume = v; setup(S); } return; }
    if (e.id === 'line') { const a = G.at(S, [-3, -4.12, 0.2]), b = G.at(S, [3, -4.12, 0.2]), dx = b.x - a.x, dy = b.y - a.y, u = clamp(((e.x - a.x) * dx + (e.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1), v = Math.round((-3 + 6 * u) * 4) / 4; if (v !== p.line) { p.line = v; setup(S); } return; }
    if (e.id === 'shelf') { const L1 = huGeo(tiny), X = km => coastX(L1, 0) - km * seaK(L1), a = G.at(S, [X(15), FY - 0.12, -3.0]), b = G.at(S, [X(120), FY - 0.12, -3.0]), dx = b.x - a.x, dy = b.y - a.y, u = clamp(((e.x - a.x) * dx + (e.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1), v = Math.round((15 + 105 * u) / 5) * 5; if (v !== p.shelf) { p.shelf = v; setup(S); } return; }
    if (e.id === 'pump') { const X = drGeo(tiny).lev + 0.24, a = G.at(S, [X, LEV.y - 0.14, LEV.z0]), b = G.at(S, [X, LEV.y - 0.14, LEV.z0 + LEV.h]), dx = b.x - a.x, dy = b.y - a.y, u = clamp(((e.x - a.x) * dx + (e.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1), v = Math.round(u * 20) / 20; if (v !== pumpOf(p)) { p.pump = v; setup(S); } }
  }
  /* rain: thin streaks, len long, leaning by tilt */
  const streaks = (K, n, len, tilt) => { const T = K.T, m = K.swarm(n, new T.CylinderGeometry(0.006, 0.006, len, 4).rotateX(Math.PI / 2), 'glow', { cast: false, m: { color: '#CFE2EC', transparent: true, opacity: 0.55 } }), q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), tilt); m.drop = (i, x, y, z) => m.at(i, x, y, z, 1, q); return m; };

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
  const groundAt = (d, Lkm, L1, gone) => { if (d >= 0) { const k = 0.8 - 0.30 * (gone || 0); return d < 0.30 ? k * d / 0.30 : d < 0.46 ? k : d < 0.62 ? k + (0.6 - k) * (d - 0.46) / 0.16 : 0.6; } const km = -d / seaK(L1), s = shelfOf(Lkm); return km <= Lkm ? -(0.1 * Math.min(1, km / 1.5) + 2.9 * Math.pow(km / Lkm, s.p)) : -3 - (km - Lkm) * 0.6; };
  function paintCoast(x, W, H, L1, Lkm, eta, town, rough, gone, ph) {      // the cut face, z from 1.4 down to −6.5; the shore at the right place
    const top = 2.6, Z = z => H * (top - z) / (top - FLOOR), sh = L1.w - L1.land, X = d => (sh + d) / L1.w * W, N = 220, D = i => -sh + i / N * L1.w; x.clearRect(0, 0, W, H);
    const lev = d => d < 0 ? eta * (0.30 + 0.70 * Math.exp(d / 1.6)) + rough * (0.35 + 1.1 * Math.exp(-Math.abs(d + 0.7) / 0.7)) * Math.pow(0.5 + 0.5 * Math.sin(d * 7 - ph * 0.55), 3) : d < 0.46 ? eta : town;
    // water first, then the ground over it
    x.beginPath(); x.moveTo(X(-sh), H); let on = false; for (let i = 0; i <= N; i++) { const d = D(i), l = lev(d) * UP, gz = groundAt(d, Lkm, L1, gone); if (l > gz) { x.lineTo(X(d), Z(l)); on = true; } else x.lineTo(X(d), Z(gz)); } x.lineTo(W, H); x.closePath(); void on; const q = x.createLinearGradient(0, Z(1.2), 0, H); q.addColorStop(0, rough > 0.4 ? '#4F7F8C' : '#4FA3C0'); q.addColorStop(0.25, '#2A6E92'); q.addColorStop(1, '#0C2C48'); x.fillStyle = q; x.fill();
    x.save(); x.beginPath(); x.moveTo(0, H + 5); for (let i = 0; i <= N; i++) x.lineTo(X(D(i)), Z(groundAt(D(i), Lkm, L1, gone))); x.lineTo(W, H + 5); x.closePath(); x.clip(); x.fillStyle = '#8A7657'; x.fillRect(0, 0, W, H); const tl = tile('sand'); for (let y = 0; y < H; y += 170) x.drawImage(tl, 0, 0, 1200, 170, 0, y, W, 171); x.fillStyle = 'rgba(70,52,34,.45)'; x.fillRect(0, 0, W, H); for (let b = 0; b < 9; b++) { x.strokeStyle = b % 2 ? 'rgba(40,28,16,.40)' : 'rgba(230,205,160,.22)'; x.lineWidth = 9; x.beginPath(); for (let i = 0; i <= N; i += 4) x.lineTo(X(D(i)), Z(Math.max(-3.2, groundAt(D(i), Lkm, L1, gone) * 0.72) - 0.25 - b * 0.34)); x.stroke(); } x.restore();
    x.lineWidth = 7; x.strokeStyle = '#E3CF9C'; x.beginPath(); for (let i = 0; i <= N; i++) x.lineTo(X(D(i)), Z(groundAt(D(i), Lkm, L1, gone)) + 3); x.stroke();
    x.lineWidth = 5; x.strokeStyle = 'rgba(235,250,255,.85)'; x.beginPath(); let pen = false; for (let i = 0; i <= N; i++) { const d = D(i), l = lev(d) * UP; if (l > groundAt(d, Lkm, L1, gone) + 0.004) { pen ? x.lineTo(X(d), Z(l)) : x.moveTo(X(d), Z(l)); pen = true; } else pen = false; } x.stroke();
    if (rough > 0.4) for (let i = 0; i < 46; i++) { const d = -1.9 * h1(i + 3) , l = lev(d) / 5, cr = Math.pow(0.5 + 0.5 * Math.sin(d * 7 - ph * 0.55), 3); if (cr < 0.35 || l < groundAt(d, Lkm, L1, gone)) continue; x.fillStyle = 'rgba(245,250,252,' + (0.75 * cr).toFixed(2) + ')'; x.beginPath(); x.ellipse(X(d), Z(l) + 3, 10 + 12 * h1(i), 4 + 5 * h1(i + 8), 0, 0, TAU); x.fill(); }
  }
  const hiOf = (R, t) => { let h = 0; R.tide.hist.forEach(o => { if (o.t <= t && o.t >= HT0) h = Math.max(h, o.eta); }); return h; };
  function drawHurricane(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_6A, tiny = g.w < 480, L1 = huGeo(tiny), t = Math.min(S.th, HT1), V = S.done ? hurricaneVerdict(p) : null, eta = [0, 1].map(k => huAt(coastOf(S, k), t)), Lk = [shelfKm(p), STEEP]; S._tiny = tiny;
    const sc = G.scene(S, 'hurricane' + (tiny ? 'p' : ''), K => {
      const T = K.T; K.sky({ elevation: 32, azimuth: 215, haze: 0.45, clouds: 0.5, r: 110 });
      // the storm itself: bands of cloud wheeling in from the sea
      const st = K.screen(150, 27, { at: [0, 44, 7], rot: [Math.PI / 2, 0, 0], px: 2000, lit: false }); st.paint('storm', (x, W, H) => { const q = x.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#1C242D'); q.addColorStop(0.5, '#46525D'); q.addColorStop(0.68, '#8A979E'); q.addColorStop(1, '#8A979E'); x.fillStyle = q; x.fillRect(0, 0, W, H); x.save(); x.filter = 'blur(5px)'; const cx = W * 0.47, cy = H * 0.40; for (let a0 = 0; a0 < 5; a0++) for (let i = 0; i < 260; i++) { const u = i / 260, r = 34 + 1000 * Math.pow(u, 1.25), a = a0 / 5 * TAU + 3.3 * Math.log(1 + r / 60) + 0.12 * (h1(i + a0 * 300) - 0.5), X = cx + Math.cos(a) * r, Y = cy + Math.sin(a) * r * 0.17, w = 22 + 70 * u; x.fillStyle = h1(i * 3 + a0) > 0.35 ? 'rgba(226,234,240,' + (0.26 - 0.16 * u).toFixed(3) + ')' : 'rgba(24,32,40,.20)'; x.beginPath(); x.ellipse(X, Y, w, w * 0.22, 0, 0, TAU); x.fill(); } x.fillStyle = '#26323D'; x.beginPath(); x.ellipse(cx, cy, 34, 9, 0, 0, TAU); x.fill(); x.restore(); for (let i = 0; i < 46; i++) { const X = W * h1(i + 700), w = 60 + 170 * h1(i + 740); const g2 = x.createLinearGradient(0, H * 0.44, 0, H * 0.70); g2.addColorStop(0, 'rgba(38,48,58,.34)'); g2.addColorStop(1, 'rgba(90,104,114,0)'); x.fillStyle = g2; x.beginPath(); x.moveTo(X, H * 0.44); x.lineTo(X + w, H * 0.44); x.lineTo(X + w * 0.5, H * 0.70); x.lineTo(X - w * 0.4, H * 0.70); x.fill(); } }); st.material.transparent = true;
      K.box([150, 10, 8], 'matt', { at: [0, 7.05, -4.12], cast: false, bevel: 0, m: { color: '#22333E', roughness: 1 } }); K.box([150, 24, 0.2], 'matt', { at: [0, FY - 7 - 1, -5.42], cast: false, bevel: 0, m: { color: '#4C4A48', roughness: 1 } });
      const sea = K.mesh(new T.PlaneGeometry(200, 90), 'matt', { at: [0, 47, -0.06], cast: false, m: { color: '#3F7287', roughness: 0.35 } });
      const coasts = L1.x.map((cx, k) => {
        const xs = coastX(L1, k), face = K.screen(L1.w, 2.6 - FLOOR, { at: [cx, FY, (2.6 + FLOOR) / 2], rot: [Math.PI / 2, 0, 0], px: tiny ? 900 : 1400, lit: false }); face.material.transparent = true;
        // the land behind the cut: beach, dune, the street
        const nd = 46, geo = new T.PlaneGeometry(L1.land + 1.0, 4, nd, 6), P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const d = P.getX(i) + (L1.land + 1.0) / 2 - 1.0, y = P.getY(i); P.setZ(i, Math.max(-2, groundAt(d * (d < 0 ? 0.25 : 1), 90, L1)) + (d > 0.28 && d < 0.5 ? 0.05 * Math.sin(y * 5) : 0)); } geo.computeVertexNormals(); const C = new Float32Array(P.count * 3), col = new T.Color(); for (let i = 0; i < P.count; i++) { const d = P.getX(i) + (L1.land + 1.0) / 2 - 1.0; col.set(d < 0.5 ? '#E2CE9A' : mixH('#7C9A55', '#93A866', h1(i))); C[i * 3] = col.r; C[i * 3 + 1] = col.g; C[i * 3 + 2] = col.b; } geo.setAttribute('color', new T.BufferAttribute(C, 3)); const land = K.mesh(geo, 'matt', { at: [xs + (L1.land + 1.0) / 2 - 1.0, 0, 0], m: { color: '#FFFFFF', vertexColors: true, roughness: 1 } });
        K.box([L1.land - 0.75, 0.42, 0.012], 'matt', { at: [xs + 0.75 + (L1.land - 0.75) / 2, -0.45, 0.608], bevel: 0, cast: false, m: { color: '#55595E' } });
        // the houses are 8 m high, true to the height scale
        const nh = tiny ? 2 : 3, hs = [], stain = []; for (let i = 0; i < nh * 2; i++) { const row = i >= nh, w = tiny ? 0.46 : 0.50, h = K.group({ at: [xs + (tiny ? 0.98 : 1.12) + (i % nh) * (tiny ? 0.62 : 0.86), row ? 0.75 : -1.28, 0.60] }), sc0 = h.scale.set(tiny ? 1.15 : 1.5, 1.5, 2), wall = ['#E8E1D2', '#C9D8DC', '#E3C9A8', '#D9D3E0'][(i + k) % 4]; K.box([w, 0.6, 0.52], 'matt', { in: h, at: [0, 0, 0.26], m: { color: wall } }); [-1, 1].forEach(a => K.box([w * 0.66, 0.68, 0.035], 'matt', { in: h, at: [a * w * 0.24, 0, 0.64], rot: [0, a * 0.72, 0], m: { color: i % 2 ? '#7A3F35' : '#4B5560' } })); K.box([w * 0.9, 0.56, 0.20], 'matt', { in: h, at: [0, 0, 0.60], m: { color: wall } }); [[-0.13, 0.38], [0.13, 0.38], [0.13, 0.14]].forEach(([a, z]) => K.box([0.10, 0.03, 0.12], 'gloss', { in: h, at: [a, -0.31, z], m: { color: '#22364A' } })); K.box([0.10, 0.03, 0.20], 'wood', { in: h, at: [-0.13, -0.31, 0.10] }); void sc0; const st1 = K.box([w + 0.016, 0.616, 1], 'matt', { in: h, bevel: 0, cast: false, m: { color: '#8C7A5E', roughness: 1, transparent: true, opacity: 0.55 } }); st1.geometry.translate(0, 0, 0.5); st1.visible = false; hs.push(h); stain.push(st1); }
        // a lighthouse on the dune, 20 m, and palms that lean with the wind
        const lh = K.group({ at: [xs + 0.40, 1.2, 0.76] }); K.lathe([[0.17, 0], [0.11, 1.5], [0.15, 1.52], [0.15, 1.58], [0, 1.58]], 'matt', { in: lh, m: { color: '#F3EFE6' } }); [0.35, 0.95].forEach(z => K.lathe([[0.158 - z * 0.04, z], [0.146 - z * 0.04, z + 0.3]], 'matt', { in: lh, m: { color: '#C4392E', side: T.DoubleSide } })); K.cyl(0.085, 0.20, 'glass', { in: lh, at: [0, 0, 1.58], m: { color: '#FFE9A8', opacity: 0.9 } }); K.lathe([[0.13, 0], [0, 0.13]], 'matt', { in: lh, at: [0, 0, 1.78], m: { color: '#C4392E' } });
        const palms = [[0.64, -1.80, 1.45], [0.70, 0.1, 1.7], [L1.land - 0.18, -1.7, 1.5]].map(([d, y, h], n) => { const u = K.group({ at: [xs + d, y, 0.60] }); u.scale.set(1.35, 1.35, 1); K.tube([[0, 0, 0], [0.03, 0, h * 0.5], [0, 0, h]], 0.022, 'matt', { in: u, m: { color: '#7A6248' } }); const fr = K.swarm(11, (() => { const q = new T.PlaneGeometry(0.42, 0.09, 6, 1), P = q.attributes.position; for (let i = 0; i < P.count; i++) { const X = P.getX(i) + 0.21; P.setXYZ(i, X, P.getY(i) * (1 - X * 1.9), 0.10 * Math.sin(X * 5) - X * X * 1.1); } q.computeVertexNormals(); return q; })(), 'matt', { in: u, m: { color: '#4C7F3A', side: T.DoubleSide } }), qt = new T.Quaternion(), up = new T.Vector3(0, 0, 1); for (let i = 0; i < 11; i++) fr.at(i, 0, 0, h, 1, qt.setFromAxisAngle(up, i * 2.4 + n).clone()); fr.done(11); return u; });
        // the tide staff on its pier, painted in metres, with a pointer that stays at the highest water
        const px = xs - 0.12; K.rod([px + 0.42, FY + 0.35, 0.82], [px - 0.35, FY + 0.35, 0.82], 0.03, 'wood'); K.cyl(0.04, 2.8, 'wood', { at: [px, FY + 0.35, -0.8] }); const sf = K.screen(0.42, 2.4, { at: [px, FY - 0.10, 1.2], rot: [Math.PI / 2, 0, 0], px: 240, lit: false }); sf.paint('s', (x, W, H) => { x.fillStyle = '#FBF9F2'; x.fillRect(0, 0, W, H); for (let m = 0; m <= 12; m++) { const y = H * (1 - m / 12); x.fillStyle = m % 2 ? '#1D2733' : '#C62828'; x.fillRect(0, y - 6, W * 0.34, 12); if (m % 2 === 0 && m) text(x, String(m), W * 0.94, y + (m === 12 ? 50 : 0), '700 124px ' + SANS, '#1D2733', 'right'); } }); const mark = K.box([0.60, 0.03, 0.035], 'glow', { at: [px, FY - 0.13, 0], m: { color: '#FFB020' } });
        // the sea and the flood behind the cut
        const wg = new T.PlaneGeometry(L1.w, 3.98, 70, 10), wm = K.mesh(wg, 'liquid', { at: [cx, 0.01, 0], cast: false, order: 3, m: { color: '#3E7F97', opacity: 0.86, roughness: 0.12, side: T.DoubleSide } });
        const run = K.swarm(120, 0.030, 'glow', { seg: 8, cast: false, m: { color: '#DDF6FF' } }), marsh = K.swarm(900, new T.ConeGeometry(0.016, 0.44, 4).rotateX(Math.PI / 2).translate(0, 0, 0.22), 'matt', { cast: false, m: { color: '#FFFFFF' } }); for (let i = 0; i < 900; i++) marsh.tint(i, ['#5E8A34', '#7FA744', '#94A84C', '#4C7730'][i % 4]);
        const spray = [-1.2, 0.6].map((y, i) => K.puffs(26, { at: [xs + 0.05, y, 0.1], size: 0.34, rise: 0.75, spread: 0.32, life: 0.9, color: '#F2F7FA', alpha: 0.75, seed: 9 + i + k * 3 })); return { cx, xs, face, wm, wg, run, mark, palms, hs, marsh, land, stain, spray, gone: '', last: '' };
      });
      K.box([0.10, 4.2, 6.6], 'matt', { at: [0, 0.1, -0.9], bevel: 0.02, cast: false, m: { color: '#23282F' } });
      const rain = streaks(K, 1100, 0.55, -0.95), dl = dials(K, { at: [0, FY - 1.2, -5.30], w: tiny ? 11.2 : 18.6, gap: tiny ? 0.16 : 0.30, h: 1.35 }), edge = K.mesh(new T.TorusGeometry(0.10, 0.03, 10, 30), 'gold', {}); edge.rotation.x = Math.PI / 2; void sea;
      return s => {
        const q = s.p, tt = Math.min(s.th, HT1), storm = s.ta ? clamp(1 - Math.max(0, Math.abs(tt) - 1.5) / 13, 0, 1) : 0, wind = 0.25 + 0.75 * storm; st.material.opacity = 0.25 + 0.75 * clamp(storm * 2.2, 0, 1); st.position.x = 34 - 34 * clamp(storm * 1.25, 0, 1);
        coasts.forEach((c, k) => {
          const L = k ? STEEP : shelfKm(q), R = coastOf(s, k), e = huAt(R, tt), town = k ? e : townLevel(e, q), shown = town > TOWN_Z ? town : 0, rough = storm, ph = Math.floor(s.ta * 8);
          const gone = R.overwash && (k === 0 || R.atCoast > DUNE_Z) ? clamp((hiOf(R, tt) - DUNE_Z) / 1.2, 0, 1) : 0; c.face.paint([L, e.toFixed(2), shown.toFixed(2), gone.toFixed(2), storm > 0.05 ? ph : 0].join('|'), (x, W, H) => paintCoast(x, W, H, L1, L, e, shown, storm > 0.05 ? 0.15 + 0.85 * storm : 0.1, gone, ph)); if (c.gone !== gone.toFixed(2)) { c.gone = gone.toFixed(2); const P2 = c.land.geometry.attributes.position; for (let i = 0; i < P2.count; i++) { const d2 = P2.getX(i) + (L1.land + 1.0) / 2 - 1.0; if (d2 >= 0) P2.setZ(i, groundAt(d2, 90, L1, gone) + (d2 > 0.28 && d2 < 0.5 ? 0.05 * (1 - gone) * Math.sin(P2.getY(i) * 5) : 0)); } P2.needsUpdate = true; c.land.geometry.computeVertexNormals(); }
          const P = c.wg.attributes.position, sh = L1.w - L1.land; for (let i = 0; i < P.count; i++) { const d = P.getX(i) + L1.w / 2 - sh, y = P.getY(i), l = d < 0 ? e * (0.30 + 0.70 * Math.exp(d / 1.6)) : d < 0.46 ? e : shown, gz = groundAt(d, L, L1); P.setZ(i, (l * UP > gz - 0.02 ? l * UP : -0.6) + (d < 0.3 ? (0.02 + 0.16 * storm) * Math.sin(d * 5 - s.ta * 3 + y * 0.8) * (d < 0 ? 1 : 0.3) : 0.006 * Math.sin(d * 8 + s.ta * 4 + y * 3) * (shown ? 1 : 0))); } P.needsUpdate = true; c.wg.computeVertexNormals();
          const hi = Math.max(e, hiOf(R, tt)); c.mark.position.z = hi * UP; const wet = (k ? hi : townLevel(hi, q)) - TOWN_Z; c.stain.forEach(m => { m.visible = wet > 0.3 && s.ta > 0; m.scale.z = Math.max(0.01, wet * UP / 2); }); c.spray.forEach((u, i) => { u.emit = clamp(storm * 1.6 - 0.5, 0, 1) * (s.done ? 0 : 1); u.position.z = e * UP + 0.1; u.step(s.ta + i); });
          c.palms.forEach((u, n) => { u.rotation.y = 0.62 * wind * (s.ta ? 1 : 0.1) + 0.06 * wind * Math.sin(s.ta * 7 + n * 2); });
          // the water's path: in along the top, and, where there is depth to do it, back out along the floor
          const back = 1 - 0.85 * clamp((L - STEEP) / 105, 0, 1), sk = seaK(L1), reach = Math.min(L * sk, sh - 0.3) * 0.96; for (let i = 0; i < 120; i++) { const u = (h1(i) + s.ta * (0.05 + 0.13 * storm)) % 1, ret = h1(i + 77) < back; let d, z; if (u < 0.5) { d = -reach * (1 - u * 2); z = Math.min(-0.05, groundAt(d, L, L1) * (0.10 + 0.25 * h1(i + 9))) + (d > -1.5 ? e * UP : 0) * 0.6; } else if (ret) { d = -reach * (u - 0.5) * 2; z = groundAt(d, L, L1) * (0.90 - 0.12 * h1(i + 19)); } else { d = -0.05 - 1.1 * h1(i + 29) * (1.2 - u); z = groundAt(d, L, L1) * h1(i + 39) + e * UP * h1(i + 49); } c.run.at(i, c.xs + d, FY - 0.06, z, storm > 0.03 && !s.done ? 1 : 0.0001); } c.run.done(120);
          const mk = k ? 0 : q.marsh / 10, nm = Math.round(900 * mk); for (let i = 0; i < nm; i++) c.marsh.at(i, c.xs + 0.50 + (0.25 + 0.35 * mk) * h1(i), -1.9 + 3.7 * h1(i + 400), 0.60, 0.8 + 0.7 * h1(i + 8)); c.marsh.done(nm);
        });
        edge.position.set(coasts[0].xs - shelfKm(q) * seaK(L1), FY - 0.10, -3.0); const n = Math.round(1100 * Math.max(0, storm - 0.1)); for (let i = 0; i < n; i++) { const u = (h1(i) + s.ta * 1.7) % 1; rain.drop(i, L1.x[0] - L1.w / 2 + (L1.x[1] - L1.x[0] + L1.w) * h1(i + 50) + 1.2 * u, -1.9 + 3.8 * h1(i + 90), 3.9 * (1 - u)); } rain.done(s.done ? 0 : n);
        const Vd = s.done ? hurricaneVerdict(q) : null; dl.show(s, Vd ? huDials(q, Vd) : null);
      };
    }, { focus: [0, 0, -1.5], radius: tiny ? 8 : 12, env: 0.7, key: 2.2, light: [-4, -7, 7], frame: tiny ? [[-5.6, -2.6, -6.2], [5.6, 0, 3.2]] : [[-9.35, -2.6, -5.6], [9.35, 0, 3.0]], view: { theta: -1.5708, phi: 0.10 } });
    G.draw(g, S, sc, { bg: '#8FA0AC' });
    const ex = coastX(L1, 0) - Lk[0] * seaK(L1); G.handle(g, S, [ex, FY - 0.12, -3.0], 'shelf', { r: tiny ? 11 : 14 }); { const a = G.at(S, [ex, FY - 0.12, -3.0]); chip(g, a.x + (Lk[0] > 70 ? 0 : 0), a.y - 26, 'shallow out to ' + Lk[0] + ' km', '#FFD36B', tiny ? 11 : 12.5); }
    ['YOUR COAST', 'NEIGHBOUR'].forEach((nm, k) => { const a = G.at(S, [L1.x[k] - (tiny ? 0 : 1.6), 1, 2.9]); chip(g, a.x, a.y, (tiny && S.ta ? k ? 'NEIGHBOUR' : 'YOURS' : nm) + (S.ta ? ' · sea +' + Math.max(0, eta[k]).toFixed(1) + ' m' : ''), k ? '#CFE3F2' : '#FFD36B', tiny ? 11 : 13); });
    plateHandles(S, g, [0, FY - 1.2, -5.30], { w: tiny ? 11.2 : 18.6, h: 1.35 });
    K0.header(g, V ? (V.ans === 'same' ? 'The sea rose ' + V.b.toFixed(1) + ' m on both coasts' : 'The sea rose ' + V.a.toFixed(1) + ' m on your coast, ' + V.b.toFixed(1) + ' m on your neighbour’s') : !S.ta ? 'One hurricane, two coasts. How far out is your sea shallow?' : t < 0 ? Math.ceil(-t) + ' hour' + (Math.ceil(-t) > 1 ? 's' : '') + ' until the storm comes ashore' : 'The storm is ashore',
      V ? (V.street > 0 ? 'your street, 3 m above the sea, stood under ' + V.street.toFixed(1) + ' m of water' : 'your street, 3 m above the sea, stayed dry') + (tiny ? '' : ' · the amber mark on each staff is the highest water') : tiny ? 'above the sea drawn 4 times larger than below' : 'heights above the sea are drawn 4 times larger than depths, and widths far smaller · the houses are 8 m high');
  }
  const huDials = (p, V) => { const flood = V.street > 0; return [
    { sphere: 'air', big: V.V.toFixed(0) + ' m/s', t: 'wind', small: 'the strongest wind this sea can feed', link: 'The warm sea, at ' + p.sst.toFixed(1) + ' °C, gave the air its heat, and the air began to race.' },
    { sphere: 'water', need: ['air'], big: '+' + V.a.toFixed(1) + ' m', t: 'the sea rose', small: 'the sea at your coast', link: 'Air to water: the wind pushed the sea ashore' + (shelfKm(p) > 30 ? ', and over your shallow floor it could not slide back.' : '; over the deep floor most of it slid back out.') },
    { sphere: 'rock', need: V.dune ? ['air', 'water'] : [], still: !V.dune, big: V.dune ? 'dune gone' : 'dune held', t: '4 m of sand', small: V.dune ? 'washed off the beach' : 'the sea stayed under its 4 m', link: V.dune ? 'Water to rock and soil: the sea climbed over the dune and washed its sand away.' : 'The sea never reached the top of the dune, so the sand stayed.' },
    { sphere: 'life', need: flood ? ['air', 'water'] : [], still: !flood && !p.marsh, big: flood ? 'salted' : p.marsh ? 'marsh held' : 'no change', t: flood ? 'gardens' : 'plants', small: flood ? 'gardens and trees under salt water' : p.marsh ? 'the marsh took the first waves' : 'the gardens stayed dry', link: (flood ? 'Water to living things: ' + V.street.toFixed(1) + ' m of salt water stood over the gardens. Few land plants live through that.' : 'The gardens stayed dry.') + (p.marsh ? ' And back again: the marsh took ' + (MARSH_LOSS * p.marsh).toFixed(1) + ' m off the flood.' : '') }]; };
  /* ---------------- wildfire: the student's valley, the line the bulldozers cut, and a twin valley that never burned. 1 unit = 1 km ---------------- */
  const POOL = 2500, WF_FIRE = 11, WF_RAIN = 6, WF_END = WF_FIRE + WF_RAIN + 0.6;             // m³ in a swimming pool; the run in seconds
  const poolsOf = mm => mm / 1000 * WF.size * WF.size * 1e6 / POOL;                            // 1 mm over the 64 km² valley = 25.6 pools
  function wfVerdict(p) {
    const Fi = fireOf({ p }), ha = burnedHa(Fi, FIRE_H), f = ha / (WF.size * WF.size * 100), shed = scsRunoff(p.storm, CN_BURNED), soak = scsRunoff(p.storm, CN_FOREST), mine = f * shed + (1 - f) * soak, none = burnedHa(fireOf({ p: Object.assign({}, p, { line: null }) }), FIRE_H), k = soak > 0 ? mine / soak : mine > 0.1 ? Infinity : 1;
    const small = mine < 0.1 && soak < 0.1, li = clamp(Math.floor((p.line + WF.size / 2) / (WF.size / WF.n)), 0, WF.n - 2); let past = 0; for (let j = 0; j < WF.n; j++) for (let i = li + 4; i < WF.n; i++) if (Fi.T[j * WF.n + i] <= FIRE_H) past++;
    return { ans: small ? 'same' : k < 0.9 ? 'less' : k <= 1.1 ? 'same' : 'more', ha, share: f, mm: mine, mmTwin: soak, shed, pools: poolsOf(mine), pools0: poolsOf(soak), k, none, round: p.line != null && past > 40, small, idle: p.line != null && none - ha < 0.02 * none }; }
  const BEST = {};
  function bestLine(p) { const key = [p.temp, p.rh, p.wind, p.dry].join('|'); if (BEST[key]) return BEST[key]; let b = null; for (let x = -3; x <= 3.01; x += 0.5) { const ha = burnedHa(fireOf({ p: Object.assign({}, p, { line: x }) }), FIRE_H); if (!b || ha < b.ha - 1) b = { x, ha }; } return (BEST[key] = b);
  }
  const DAYS = { mild: { temp: 22, rh: 50, wind: 10, dry: 4 }, hot: { temp: 35, rh: 15, wind: 30, dry: 9 }, black: { temp: 46.4, rh: 6, wind: 45, dry: 10 } };
  const wfTop = p => Math.max(100, Math.ceil(poolsOf(scsRunoff(p.storm, CN_BURNED)) / 100) * 100);            // the tanks' scale, in pools
  function lineSay(p, V) { if (V.idle && !V.round) return 'The fire never reached your line.'; const b = bestLine(p), better = b.ha < 0.85 * V.ha; return (V.round ? 'The fire came before the bulldozers had finished, and went round the end of your line. ' : 'Without your line, ' + Math.round(V.none / 64) + ' % of the valley would have burned, not ' + Math.round(V.share * 100) + ' %. ') + (better ? 'A line farther ' + (b.x < p.line ? 'west' : 'east') + ' would have saved more.' : ''); }
  const kTimes = k => k === Infinity ? 'far more than' : k >= 10 ? Math.round(k) + ' times' : k.toFixed(1) + ' times';
  const wfGeo = tiny => tiny ? { tank: [4.95, 6.3], ty: -2.9, dialX: 1.2, dialW: 11.4 } : { tank: [4.95, 6.35], ty: -2.9, twin: [9.05, 1.9], s: 0.5, dialX: 3.3, dialW: 13.4 };
  function drawWildfire(S, g) {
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
      // two blocks of soil cut open: rain goes down between the roots of the forest, and beads and runs on the burnt crust
      const cuts = tiny ? [] : [0, 1].map(k => { const u = K.group({ at: [8.35, -1.45 - k * 0 , -0.52] }); u.position.set(8.55 + k * 1.75, -3.2, -0.52); K.box([1.55, 1.0, 1.35], 'matt', { in: u, at: [0, 0.02, 0.675], bevel: 0.01, m: { color: k ? '#5E7D3C' : '#1E1A18', roughness: 1 } }); const f = K.screen(1.55, 1.35, { in: u, at: [0, -0.49, 0.675], rot: [Math.PI / 2, 0, 0], px: 420, lit: false }), tr2 = K.swarm(5, tree, 'matt', { in: u, m: { color: k ? '#4C7A3A' : '#1E1A18', roughness: 1, vertexColors: true, side: T.DoubleSide } }); for (let i = 0; i < 5; i++) tr2.at(i, -0.62 + i * 0.31, 0.1 * (i % 2) - 0.1, 1.33, k ? 4.6 : [1.0, 1.0, 4.4]); tr2.done(5); return f; });
      const paintSoil = (x, W, H, green, t, wet, burnt) => { const q = x.createLinearGradient(0, 0, 0, H); q.addColorStop(0, green ? '#5A4128' : '#3A3029'); q.addColorStop(1, '#8A6B47'); x.fillStyle = q; x.fillRect(0, 0, W, H); for (let i = 0; i < 150; i++) { x.fillStyle = i % 2 ? 'rgba(230,205,165,.14)' : 'rgba(20,12,6,.20)'; x.fillRect(h1(i) * W, H * 0.10 + h1(i + 9) * H * 0.9, 6, 4); } if (green && !burnt) { x.strokeStyle = '#D9C39A'; for (let i = 0; i < 15; i++) { x.lineWidth = 2 + 2 * h1(i); x.beginPath(); let a = (i + 0.5) / 15 * W, b = H * 0.09; x.moveTo(a, b); for (let k = 0; k < 5; k++) { a += (h1(i * 5 + k) - 0.5) * 34; b += H * 0.11 * (0.6 + h1(i + k * 7)); x.lineTo(a, b); } x.stroke(); } } x.fillStyle = burnt ? '#120F0D' : '#4F7034'; x.fillRect(0, 0, W, H * (burnt ? 0.10 : 0.07)); if (wet <= 0) return; x.fillStyle = '#7CCBF2'; if (green) for (let i = 0; i < 34; i++) { const u = (h1(i) + t * 0.35) % 1; x.beginPath(); x.ellipse(h1(i + 40) * W + 8 * Math.sin(u * 9 + i), H * (0.05 + 0.9 * u), 5, 8, 0, 0, TAU); x.fill(); } else for (let i = 0; i < 26; i++) { const u = (h1(i) + t * 0.5) % 1; x.beginPath(); x.ellipse(u * W, H * 0.02 + 3 * h1(i + 5), 12, 7, 0, 0, TAU); x.fill(); } };
      const rain = streaks(K, 1500, 0.24, 0.05), dl = dials(K, { at: [L1.dialX, -5.7, -0.52], w: L1.dialW, gap: 0.24, h: 1.2 });
      let last = '', key = ''; const col = new T.Color(), q4 = new T.Quaternion();
      return s => {
        const q = s.p, F = fireOf(s), P1 = wfPhase(s.tw), h = P1.h, out = P1.phase !== 'fire', hk = F.key + '|' + out + (s.ta ? Math.round(h * 12) : -1);
        if (hk !== key) { key = hk; const c = me.m.geometry.attributes.color, P = me.m.geometry.attributes.position; for (let i = 0; i < c.count; i++) { const x = P.getX(i), y = P.getY(i), a = clamp(Math.floor((x + 4) / d), 0, n - 1), b = clamp(Math.floor((y + 4) / d), 0, n - 1), t = s.ta ? F.T[b * n + a] : 99, k = base(x, y), age = h - t; col.set(age < 0 || wfCreek(x, y) ? k : age < 0.35 && !out ? '#8A3A12' : mixH('#2A2522', '#4A423B', h1(i))); c.setXYZ(i, col.r, col.g, col.b); } c.needsUpdate = true;
          me.L.forEach((t, i) => { const age = s.ta ? h - F.T[t[0]] : -1, on = age >= 0; me.tr.at(i, t[1], t[2], t[3] - 0.01, on ? age < 0.35 && !out ? [t[4], t[4], t[4]] : [t[4] * 0.26, t[4] * 0.26, t[4] * 0.85] : t[4]); me.tr.tint(i, on ? age < 0.35 && !out ? '#E0701E' : '#1E1A18' : ['#3E6B34', '#4C7A3A', '#355E30', '#587F3E'][i % 4]); }); me.tr.done(me.L.length);
          me.H.forEach((t, i) => { const a = clamp(Math.floor((t[0] + 4) / d), 0, n - 1), b = clamp(Math.floor((t[1] + 4) / d), 0, n - 1), on = s.ta && F.T[b * n + a] <= h; me.hs.tint(i, on ? '#3A3430' : '#E9E2D2'); me.rf.tint(i, on ? '#26211E' : i % 2 ? '#A5452F' : '#5D6B7C'); }); }
        // the front: flames where the fire arrived within the last few minutes
        const B = []; if (s.ta && P1.phase === 'fire') for (let k = 0; k < F.T.length; k++) { const a = h - F.T[k]; if (a >= 0 && a < 0.35) B.push(k); } const nf = Math.min(420, B.length * 2); for (let i = 0; i < nf; i++) { const k = B[Math.floor(i / nf * B.length)], x = -4 + (k % n + h1(i + 3)) * d, y = -4 + (Math.floor(k / n) + h1(i + 13)) * d; fl.at(i, x, y, wfHeight(x, y) + 0.05, (0.8 + 0.7 * h1(i)) * (0.75 + 0.35 * Math.sin(s.ta * 17 + i * 2.3))); fl.tint(i, ['#FFB03A', '#FF7A1E', '#FFD766'][i % 3]); } fl.done(nf);
        smoke.forEach((u, i) => { u.emit = B.length ? 1 : 0; if (B.length) { const k = B[Math.floor((i + 0.5) / 4 * B.length)], x = -4 + (k % n + 0.5) * d, y = -4 + (Math.floor(k / n) + 0.5) * d; u.position.set(x, y, wfHeight(x, y) + 0.1); } u.step(s.ta); });
        const X = q.line == null ? -99 : -4 + (clamp(Math.floor((q.line + 4) / d), 0, n - 2) + 1) * d, reach = Math.min(8, s.ta ? h * DOZER : 0), nc = q.line == null ? 0 : Math.floor(reach / d * 2); for (let i = 0; i < n * 2; i++) { const y = -4 + (i + 0.5) * d / 2; cut.at(i, X, y, wfHeight(X, y) + 0.016, i < nc ? 1 : 0.0001); } cut.done(n * 2); doz.forEach((u, i) => { const y = -4.0 + Math.max(0, reach) - i * 0.30 - (reach ? 0 : 0.1); u.visible = q.line != null; const y1 = Math.max(-4.55, y); u.position.set(X + (i - 1) * 0.13, y1, y1 < -4 ? -0.02 + wfHeight(X, -4) : wfHeight(X, y1) + 0.01); });
        // the storm: the same rain on both valleys, and the creeks run into the tanks
        const st = P1.phase === 'storm' ? P1.s : P1.phase === 'fire' ? 0 : 1, V1 = wfVerdict(q), top = wfTop(q), nr = P1.phase === 'storm' && P1.s < 0.7 ? Math.round(1500 * clamp(q.storm / 90, 0.25, 1)) : 0; for (let i = 0; i < nr; i++) { const a = h1(i + 7) < (tw ? 0.72 : 1), u = (h1(i) + s.ta * 1.5) % 1; rain.drop(i, a ? -4 + 8 * h1(i + 50) : L1.twin[0] + (h1(i + 50) - 0.5) * 8 * L1.s, a ? -4 + 8 * h1(i + 90) : L1.twin[1] + (h1(i + 90) - 0.5) * 8 * L1.s, 3.6 * (1 - u)); } rain.done(nr);
        me.cr.material.color.set(mixH('#6FB6D8', '#8A6A40', clamp(st * 3, 0, 1) * clamp(V1.share * 4, 0, 1))); me.cr.scale.z = 1; tanks.forEach((t, k) => { const v = (k ? V1.pools0 : V1.pools) * ease2(clamp((st - 0.12) / 0.88, 0, 1)); t.w.scale.z = Math.max(0.004, Math.min(1, v / top) * (t.H - 0.05)); if (last !== top + '') { t.sl.paint('t' + top, (x, W, H) => { x.clearRect(0, 0, W, H); for (let i = 0; i <= 4; i++) { const y = H * (1 - i / 4 * 0.985) - 4; x.fillStyle = '#F6F8FA'; x.fillRect(0, y - 3, W * 0.22, 7); if (i) { x.lineWidth = 9; x.strokeStyle = 'rgba(10,16,24,.85)'; x.font = '700 66px ' + SANS; x.textAlign = 'left'; x.textBaseline = 'middle'; const s1 = fmtN(top * i / 4); x.font = '700 ' + (tiny ? 96 : 74) + 'px ' + SANS; x.strokeText(s1, W * 0.28, y + (i === 4 ? 34 : 0)); text(x, s1, W * 0.28, y + (i === 4 ? 34 : 0), x.font, '#FFFFFF'); } } }); } }); last = top + '';
        cuts.forEach((f, k) => f.paint(q.storm + '|' + (st > 0 && st < 1 ? Math.round(s.ta * 15) : st > 0 ? 'end' : 'dry') + '', (x, W, H) => paintSoil(x, W, H, k === 1 || scsRunoff(q.storm, CN_BURNED) < 0.1, s.ta, st > 0 ? 1 : 0, k === 0)));
        void q4; const Vd = s.done ? V1 : null; dl.show(s, Vd ? wfDials(q, Vd) : null);
      };
    }, { focus: [3, 0, 0], radius: 9.5, env: 0.62, key: 2.6, light: [-6, -5, 6], frame: tiny ? [[-4.2, -5.8, -0.5], [7.0, 2.4, 1.0]] : [[-4.2, -5.8, -0.5], [11.1, 3.4, 1.5]], view: { theta: -1.5708, phi: 0.52 } });
    G.draw(g, S, sc, { bg: '#BFC9CC' });
    if (p.line != null) { const hp = [p.line, -4.12, 0.2]; G.handle(g, S, hp, 'line', { r: tiny ? 11 : 14 }); const a = G.at(S, hp); chip(g, a.x + (tiny ? 62 : 74) * (p.line > 0 ? -1 : 1), a.y, S.ta && ph.phase === 'fire' && ph.h * DOZER < 8 ? 'cutting the line' : 'your firebreak', '#FFD36B', tiny ? 11 : 12.5); }
    { const st = ph.phase === 'fire' ? 0 : ph.phase === 'storm' ? ph.s : 1, V1 = st ? wfVerdict(p) : null; ['YOURS', 'TWIN'].forEach((nm, k) => { const a = G.at(S, [L1.tank[k], L1.ty, 3.0]); chip(g, a.x + (tiny ? k ? 10 : -16 : 0), a.y - 8, V ? (k ? 'TWIN ' : 'YOU ') + fmtN(k ? V.pools0 : V.pools) : nm, k ? '#CFE3F2' : '#FFD36B', tiny ? 10.5 : 12); }); void V1; if (L1.twin) { const a = G.at(S, [L1.twin[0], L1.twin[1] + 2.0, 0.9]); chip(g, a.x, a.y - 12, 'the twin valley, never burned', '#CFE3F2', 12); ['burnt', 'forest'].forEach((nm, k) => { const c = G.at(S, [8.55 + k * 1.75, -3.2, 1.45]); chip(g, c.x, c.y - 4, nm, k ? '#BFE79A' : '#F0C48A', 11.5); }); } }
    const ha = burnedHa(Fi, ph.h);
    plateHandles(S, g, [L1.dialX, -5.7, -0.52], { w: L1.dialW, h: 1.2 });
    K0.header(g, V ? (V.small ? 'Both creeks stayed as they were: the ground drank all of this small rain' : 'Your creek carried ' + fmtN(V.pools) + ' pools of water, the twin’s ' + fmtN(V.pools0)) : !S.ta ? 'Fire in the west, wind towards the town. Where shall the bulldozers cut?' : ph.phase === 'fire' ? 'Hour ' + Math.floor(ph.h) + ': ' + fmtN(ha) + ' hectares burned' : 'The fire is out. Now ' + p.storm + ' mm of rain falls on both valleys',
      V ? (V.idle && !V.round ? 'the fire never reached your line' : V.round ? 'the fire got round the unfinished line' : 'the line held') + ': ' + Math.round(V.share * 100) + ' % of the valley burned' + (tiny ? '' : ', ' + Math.round(V.none / 64) + ' % without a line') : tiny ? 'the valley is 8 km wide' : '8 km wide, the twin at half size, trees too big · bulldozers cut 2 km an hour, from the south');
  }
  const ease2 = x => x * x * (3 - 2 * x);
  const wfDials = (p, V) => { const wet = !V.small && V.k > 1.1; return [
    { sphere: 'air', big: p.temp.toFixed(0) + ' °C, ' + p.wind + ' km/h', t: 'hot wind', small: p.temp > 30 ? 'hot, dry wind' : 'mild air, a light wind', link: 'Air first: ' + (p.temp > 30 ? 'hot, dry wind dried the forest and drove the fire.' : 'the air was mild, so the fire only crept.') },
    { sphere: 'life', need: ['air'], big: Math.round(V.share * 100) + ' % burned', t: 'forest', small: 'of the valley’s plants', link: 'Air to living things: the wind carried the fire through ' + Math.round(V.share * 100) + ' % of the valley’s plants.' },
    { sphere: 'rock', need: ['air', 'life'], big: 'waxy crust', t: 'on the soil', small: 'on ' + Math.round(V.share * 100) + ' % of the ground', link: 'Living things to rock and soil: burning leaves and roots left the soil bare, with a waxy crust.' },
    { sphere: 'water', need: wet ? ['air', 'life', 'rock'] : [], still: !wet, big: wet ? '× ' + (V.k === Infinity ? 'many' : V.k >= 10 ? Math.round(V.k) : V.k.toFixed(1)) : 'no change', t: 'creek', small: wet ? 'water in the creek, against the twin' : 'in the creek, against the twin', link: wet ? 'Rock and soil to water: rain could not sink into the crust, so it ran into the creek.' : 'The creek hardly noticed: ' + (V.small ? 'both grounds drank all of this small rain.' : 'too little of the valley had burned.') }]; };
  /* ---------------- eruption: the student's volcano beside Pinatubo, each under its own world. Heights: 1 unit = 10 km ---------------- */
  const PINA = { so2: 17, plume: 34, lat: 15 }, ER_T = 2.25, ER_S = 18, ER_M = 1 / 12, CEIL = 16;             // years shown, in seconds; the ceiling of the weather, km
  function worldOf(S, k) { if (!k) return eruptionOf(S); if (!S._pi) { const rows = eruptionRun(Object.assign({ years: ER_YEARS }, PINA)); S._pi = { key: 'pinatubo', rows, peak: peakOf(rows, 'T') }; } return S._pi; }
  function eruptionVerdict(p) {
    const low = o => { const r = eruptionRun(Object.assign({ years: ER_T }, o)).filter(q => q.t <= ER_T + 1e-6), m = k => Math.min(...r.map(q => q[k])); return { T: m('T'), sl: m('sl'), dR: m('dR') }; }, a = low({ so2: p.so2, plume: p.plume, lat: bandLat(p) }), b = low(PINA), gap = a.T - b.T;
    return { ans: gap < -0.1 ? 'mine' : gap > 0.1 ? 'theirs' : 'same', a: a.T, b: b.T, up: p.so2 * stratFrac(p.plume), f: stratFrac(p.plume), sl: a.sl, breath: a.dR / 110 };
  }
  const kmS = v => String(Math.round(v * 10) / 10);
  const deg = v => (v < -0.004 ? '−' : '') + Math.abs(v).toFixed(2) + ' °C';
  const earGeo = tiny => tiny ? { x: [-2.35, 2.35], r: 1.25, gz: 6.35, th: [-0.50, 0.50] } : { x: [-4.35, 4.35], r: 2.15, gz: 4.75, th: [-0.72, 0.72] };
  function paintGlobe(x, w, h) { const E = window.EARTH; if (!E || !E.ready()) { x.fillStyle = '#2C5D8A'; x.fillRect(0, 0, w, h); return; } const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const y = c.getContext('2d'), d = y.createImageData(W, H); for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k += 4) { const la = 90 - (j + 0.5) / H * 180, lo = (i + 0.5) / W * 360 - 180, q = E.colourAt(la, lo), n = E.landAt(la, lo); d.data[k] = Math.min(255, q[0] * 1.25 + (n ? 10 : 14)); d.data[k + 1] = Math.min(255, q[1] * 1.25 + (n ? 10 : 36)); d.data[k + 2] = Math.min(255, q[2] * 1.2 + (n ? 0 : 62)); d.data[k + 3] = 255; } y.putImageData(d, 0, 0); x.drawImage(c, 0, 0, w, h); }
  function drawEruption(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, tiny = g.w < 480, L1 = earGeo(tiny), ready = !!(window.EARTH && window.EARTH.ready && window.EARTH.ready()), t = Math.min(S.te, ER_T), V = S.done ? eruptionVerdict(p) : null, now = [0, 1].map(k => erAt(worldOf(S, k), t)); S._tiny = tiny;
    const cz = tiny ? 1.2 : 0.95, HK = tiny ? 0.1 : 0.135, tz = tiny ? 4.2 : 5.1, TS = tiny ? 2.1 : 3.4;                               // the columns' ground level; the thermometers' zero mark and length for 1.2 °C
    const sc = G.scene(S, 'eruption' + (tiny ? 'p' : '') + ready, K => {
      const T = K.T, bk = K.screen(80, 34, { at: [0, 12, 9], rot: [Math.PI / 2, 0, 0], px: 900, lit: false }); bk.material.toneMapped = false; bk.paint('bk', (x, W, H) => { const q = x.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#0B1524'); q.addColorStop(0.55, '#1D3450'); q.addColorStop(0.76, '#46637E'); q.addColorStop(1, '#46637E'); x.fillStyle = q; x.fillRect(0, 0, W, H); for (let i = 0; i < 150; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.15 + 0.5 * h1(i)).toFixed(2) + ')'; x.fillRect(h1(i + 9) * W, h1(i + 19) * H * 0.6, 1.4, 1.4); } }); K.box([80, 26, 0.3], 'slate', { at: [0, 0, -0.16], bevel: 0, cast: false, m: { color: '#39424C', roughness: 0.75 } });
      const lump = (() => { const q = new T.IcosahedronGeometry(0.085, 2), P = q.attributes.position; for (let i = 0; i < P.count; i++) { const a = [P.getX(i), P.getY(i), P.getZ(i)], k = 1 + 0.20 * Math.sin(a[0] * 62 + 1) * Math.sin(a[1] * 57) + 0.16 * Math.sin(a[2] * 74 + a[0] * 31); P.setXYZ(i, a[0] * k, a[1] * k, a[2] * k); } q.computeVertexNormals(); return q; })();
      const worlds = L1.x.map((x0, k) => {
        const s = k ? 1 : -1, gx = tiny ? x0 : x0 + s * 1.95, spin = K.group({ at: [gx, 1.2, L1.gz], rot: [0.35, 0, 0] }), ball = K.planet(L1.r, 'er' + ready, paintGlobe, { in: spin, px: 2048, m: { roughness: 0.62 } });
        const veil = K.screen(1, 1, { at: [0, 0, -50], px: 512, lit: false }); veil.visible = false; const vc = document.createElement('canvas'); vc.width = 256; vc.height = 256; const vt = new T.CanvasTexture(vc), vm = new T.MeshStandardMaterial({ color: '#FFFFFF', alphaMap: vt, transparent: true, opacity: 0, roughness: 1, emissive: '#C9D2DA', emissiveIntensity: 0.35, depthWrite: false }), vs = new T.Mesh(new T.SphereGeometry(L1.r * 1.03, 72, 48).rotateX(Math.PI / 2), vm); vs.renderOrder = 6; spin.add(vs);
        if (!tiny) { K.cyl(0.05, L1.gz - L1.r + 0.05, 'brass', { at: [gx, 1.25, 0] }); K.lathe([[0, 0], [0.8, 0], [0.8, 0.05], [0.2, 0.14], [0, 0.14]], 'castIron', { at: [gx, 1.25, 0] }); }
        // the cut block with its volcano, and a painted height board behind the column
        const cx = tiny ? x0 : x0 - s * 1.75, bw = tiny ? 2.7 : 3.0; K.box([bw, 1.8, cz], 'matt', { at: [cx, -0.6, cz / 2], bevel: 0.02, m: { color: '#6A5442', roughness: 1 } }); const fc = K.screen(bw, cz, { at: [cx, -1.505, cz / 2], rot: [Math.PI / 2, 0, 0], px: 900, lit: false }); fc.paint('f', (x, W, H) => { ['#7B6A58', '#8D7860', '#6C5A4A', '#83705A', '#5C4C40'].forEach((c, i) => { x.fillStyle = c; x.fillRect(0, H * i / 5, W, H / 5 + 1); }); for (let i = 0; i < 900; i++) { x.fillStyle = h1(i) > 0.5 ? 'rgba(230,210,180,.10)' : 'rgba(20,12,8,.18)'; x.fillRect(h1(i + 9) * W, h1(i + 19) * H, 9, 3); } const q = x.createLinearGradient(0, H, 0, 0); q.addColorStop(0, '#FF5A1E'); q.addColorStop(1, '#FFB23E'); x.fillStyle = q; x.beginPath(); x.ellipse(W / 2, H * 0.80, W * 0.17, H * 0.17, 0, 0, TAU); x.fill(); x.fillRect(W / 2 - 14, 0, 28, H * 0.75); });
        const cone = K.lathe([[1.05, 0], [0.80, 0.07], [0.55, 0.20], [0.34, 0.40], [0.19, 0.62], [0.15, 0.66], [0.10, 0.60], [0.06, 0.52], [0, 0.50]], 'stone', { at: [cx, -0.6, cz], m: { color: '#8A7867' } }), glow = K.glow('#FF8A30', 0.7, { at: [cx, -0.6, cz + 0.68], alpha: 0.8 }); void cone;
        const bd = K.screen(bw, 41 * HK, { at: [cx, 0.32, cz + 20.5 * HK], rot: [Math.PI / 2, 0, 0], px: 800, lit: false }); bd.paint('b', (x, W, H) => { const Y = z => H * (1 - z / 41), q = x.createLinearGradient(0, H, 0, 0); q.addColorStop(0, '#A9CFE8'); q.addColorStop(0.36, '#5B93CC'); q.addColorStop(0.7, '#1C3F78'); q.addColorStop(1, '#0A1630'); x.fillStyle = q; x.fillRect(0, 0, W, H); for (let z = 0; z <= 40; z += 5) { x.fillStyle = 'rgba(255,255,255,.75)'; x.fillRect(0, Y(z) - 2, z % 10 ? 34 : 60, 4); if (z % 10 === 0 && z) text(x, z + (z === 40 ? ' km' : ''), 72, Y(z) + (z === 40 ? 26 : 0), '700 ' + (tiny ? 62 : 46) + 'px ' + SANS, '#FFFFFF'); } x.fillStyle = 'rgba(245,250,255,.95)'; x.beginPath(); x.moveTo(W * 0.80, Y(0)); x.lineTo(W * 0.88, Y(8.8)); x.lineTo(W * 0.97, Y(0)); x.fill(); if (!tiny) text(x, 'Everest', W * 0.98, Y(10.6), '600 34px ' + SANS, '#FFFFFF', 'right'); });
        // the ceiling of the weather: a pane of glass, with storm clouds spread flat beneath it
        K.box([bw, 0.9, 0.03], 'glass', { at: [cx, -0.15, cz + CEIL * HK], order: 5, cast: false, m: { color: '#E9F6FF', opacity: 0.45 } }); const cl = K.swarm(150, lump, 'matt', { cast: false, m: { color: '#F4F7F9' } }); for (let i = 0; i < 150; i++) { const q = i < 75 ? -1 : 1; cl.at(i, cx + q * bw * 0.36 + 0.5 * (h1(i) - 0.5), 0.05 - 0.3 * h1(i + 5), cz + (5.5 + 9 * Math.pow(h1(i + 9), 0.6)) * HK, [1.9 + 1.4 * h1(i + 3), 1.5, 1.2 + 0.6 * h1(i + 6)]); } cl.done(150);
        const ash = K.swarm(1500, lump, 'matt', { m: { color: '#FFFFFF', roughness: 1 } }), drops = K.swarm(260, 0.018, 'glow', { seg: 6, cast: false, m: { color: '#BFD6E2' } }); for (let i = 0; i < 1500; i++) ash.tint(i, ['#A19A92', '#B7B0A7', '#8D867F', '#CBC4BA', '#7C756E'][i % 5]);
        return { spin, vc, vt, vm, cx, bw, ash, drops, glow, last: '' };
      });
      // two thermometers side by side: the change in each whole world's average temperature
      const ths = L1.th.map((x, k) => { const u = K.group({ at: [x, -0.4, tz - TS - 0.25] }); K.lathe([[0.13, 0], [0.13, TS + 0.4], [0.10, TS + 0.4], [0.10, 0]], 'glass', { in: u, order: 5 }); K.sphere(0.22, 'gloss', { in: u, at: [0, 0, -0.08], m: { color: '#E0402F' } }); const m = K.cyl(0.085, 1, 'gloss', { in: u, bevel: 0, m: { color: '#E0402F' } }); void k; return { u, m }; }), ts = K.screen(tiny ? 0.62 : 0.86, TS + 0.4, { at: [0, -0.35, tz - TS / 2 - 0.05], rot: [Math.PI / 2, 0, 0], px: 240, lit: false }); ts.paint('s', (x, W, H) => { x.fillStyle = '#F6F4EC'; x.fillRect(0, 0, W, H); for (let i = 0; i <= 12; i++) { const y = H * (0.2 + i / 12 * TS) / (TS + 0.4), b = i % 4 === 0; x.fillStyle = '#222B36'; [0, 1].forEach(q => x.fillRect(q ? W - (b ? 44 : 26) : 0, y - 3, b ? 44 : 26, 6)); if (b) text(x, i ? '−' + (i / 10).toFixed(1) : '0', W / 2, y, '700 92px ' + SANS, '#222B36', 'center'); } });
      K.box([tiny ? 1.4 : 2.1, 0.5, 0.12], 'wood', { at: [0, -0.35, 0.05] }); K.cyl(0.05, tz - TS - 0.4, 'steel', { at: [0, -0.30, 0.1] });
      const dl = dials(K, { at: [0, -2.7, 0], w: tiny ? 8.4 : 14.6, gap: tiny ? 0.14 : 0.28, h: tiny ? 1.15 : 1.2 });
      return s => {
        const q = s.p, tt = Math.min(s.te, ER_T), sec = s.ta; worlds.forEach((c, k) => {
          const W1 = worldOf(s, k), r = erAt(W1, tt), top = k ? PINA.plume : q.plume, so2 = k ? PINA.so2 : s.gas, up = stratFrac(top), cover = 1 - 0.65 * Math.exp(-tt / 0.3), key = Math.round(cover * 60) + '';
          if (c.last !== key) { c.last = key; const x = c.vc.getContext('2d'), lat0 = k ? 15 : bandLat(q), half = 18 + 78 * Math.pow(clamp((cover - 0.35) / 0.65, 0, 1), 0.8); for (let j = 0; j < 256; j++) { const la = 90 - j / 256 * 180, a = 0; void a; for (let i = 0; i < 64; i++) { const u = i / 64 * TAU, wv = 5 * Math.sin(u * 3 + j * 0.05) + 3 * Math.sin(u * 5 + j * 0.11), v = clamp((half + wv - Math.abs(la - lat0)) / 18 + 0.5, 0, 1) * (0.86 + 0.14 * Math.sin(u * 4 + la * 0.16) * Math.sin(u * 2 + la * 0.07)), q8 = Math.round(255 * v); x.fillStyle = 'rgb(' + q8 + ',' + q8 + ',' + q8 + ')'; x.fillRect(i * 4, j, 4, 1); } } if (0) { const j = 0, a = 0; x.fillStyle = 'rgb(' + [a, a, a].map(v => Math.round(255 * v)).join() + ')'; x.fillRect(0, j, 256, 1); for (let i = 0; i < 9; i++) { x.fillStyle = 'rgba(0,0,0,' + (0.16 * h1(i + j * 3)).toFixed(2) + ')'; x.fillRect(h1(i * 7 + Math.floor(j / 5)) * 256, j, 40, 1); } } c.vt.needsUpdate = true; }
          c.vm.opacity = clamp(r.aod / 0.20, 0, 1) * 0.80; c.spin.rotation.z = 1.2 + sec * 0.10;
          // the column: up through the weather, then a wide flat head; it thins away as the gas moves on
          const grow = clamp(sec / 0.8, 0, 1), fade = clamp(1 - (sec - 1.3) / 0.9, 0, 1), H = top * HK, n = s.ta ? Math.round(1500 * clamp(0.55 + so2 / 110, 0.5, 1) * fade) : 0, wide = 0.55 + 0.45 * Math.pow(so2 / 51, 0.4); for (let i = 0; i < n; i++) { const u = h1(i + 7), a = h1(i + 17) * TAU, head = i % 2 < 1, rr = Math.sqrt(h1(i + 37)), th0 = (0.055 + 0.10 * Math.sqrt(1 - rr * rr * 0.92)) * Math.min(H, 4), z = head ? H * 0.95 + th0 * (h1(i + 27) * 1.25 - 0.75) : H * 0.93 * u, R = head ? Math.min(c.bw * 0.43, wide * 1.5) * rr * grow : 0.12 + 0.26 * u * wide, w = 0.05 * Math.sin(sec * 1.3 + i); c.ash.at(i, c.cx + Math.cos(a) * R + w, -0.6 + Math.sin(a) * R * 0.35, cz + 0.62 + Math.max(0.02, (z - 0.62) * grow), (0.7 + 0.9 * h1(i + 47)) * (head ? 1.1 : 0.75 + 0.5 * u)); } c.ash.done(n);
          c.glow.material.opacity = 0.8 * (s.ta ? fade : 0.25); const low = 1 - up, nd = sec > 0.8 && sec < 5 ? Math.round(260 * low) : 0; for (let i = 0; i < nd; i++) { const u = (h1(i) + sec * 0.55) % 1; c.drops.at(i, c.cx + (h1(i + 60) - 0.5) * c.bw * 0.84, -0.9 + 0.5 * h1(i + 70), cz + 0.05 + Math.min(H, CEIL * HK) * (1 - u), [1, 1, 5]); } c.drops.done(nd);
          ths[k].m.scale.z = Math.max(0.05, TS + 0.05 + Math.max(-1.2, r.T) / 1.2 * TS);
        });
        const Vd = s.done ? eruptionVerdict(q) : null; dl.show(s, Vd ? erDials(q, Vd) : null);
      };
    }, { focus: [0, 0, 2.5], radius: tiny ? 6 : 9, env: 0.5, key: 2.6, light: [-5, -7, 6], frame: tiny ? [[-3.9, -2.9, -0.75], [3.9, 1.2, 7.7]] : [[-8.0, -2.9, -0.1], [8.0, 1.2, 7.1]], view: { theta: -1.5708, phi: 0.08 } });
    G.draw(g, S, sc, { bg: '#10161F' });
    const s = -1, hx = tiny ? L1.x[0] : L1.x[0] - s * 1.75, hp = [hx, -1.1, cz + p.plume * HK]; G.handle(g, S, hp, 'plume', { r: tiny ? 11 : 14 }); { const a = G.at(S, hp); chip(g, a.x, a.y - (tiny ? 21 : 25), kmS(p.plume) + ' km high', '#FFD36B', tiny ? 11 : 12.5); }
    { const a = G.at(S, [tiny ? L1.x[1] : L1.x[1] - 1.75, -0.6, cz + CEIL * HK]); chip(g, a.x, a.y + (tiny ? 13 : 15), tiny ? 'weather ends, 16 km' : 'top of the weather, 16 km', '#D9EEFF', tiny ? 9.5 : 11.5); }
    ['YOURS', 'PINATUBO, 1991'].forEach((nm, k) => { const a = G.at(S, [tiny ? L1.x[k] : L1.x[k] + (k ? 1.95 : -1.95), 0, tiny ? 7.75 : L1.gz + L1.r + 0.38]); chip(g, a.x, a.y, nm + (tiny ? '' : ' · ' + (k ? PINA.so2 : p.so2) + ' million tonnes'), k ? '#CFE3F2' : '#FFD36B', tiny ? 11 : 12.5); const b = G.at(S, [L1.th[k], -0.4, tz + 0.55]); chip(g, b.x + (k ? 1 : -1) * (tiny ? 13 : 12), b.y, S.ta ? deg(now[k].T).replace(' °C', '°') : k ? 'theirs' : 'yours', k ? '#CFE3F2' : '#FFD36B', tiny ? 10.5 : 12.5); });
    plateHandles(S, g, [0, -2.7, 0], { w: tiny ? 8.4 : 14.6, h: tiny ? 1.15 : 1.2 });
    K0.header(g, V ? (V.ans === 'same' ? 'Too close to tell apart: ' + deg(V.a) + ' and ' + deg(V.b) : 'Your world changed by ' + deg(V.a) + ', Pinatubo’s by ' + deg(V.b)) : !S.ta ? 'Your volcano gives ' + (p.so2 === 51 ? 'three times Pinatubo’s gas' : p.so2 + ' million tonnes of gas') + '. How high shall it go?' : t < 0.02 ? 'Both volcanoes erupt' : (t < ER_M ? Math.max(1, Math.round(t * 365)) + ' days' : t < 1 ? Math.max(1, Math.round(t * 12)) + ' month' + (Math.round(t * 12) > 1 ? 's' : '') : t.toFixed(1) + ' years') + ' after the eruptions',
      V ? (V.up < 10 ? V.up.toFixed(1).replace('.0', '') : Math.round(V.up)) + ' of your ' + p.so2 + ' million tonnes got above the weather' + (tiny ? '' : V.up > 0.05 ? '. The veils have thinned by now, but the sea stays cool' : '; all of Pinatubo’s 17 did') : tiny ? 'heights drawn far larger than the globes' : 'the heights are drawn far larger than the globes · the thermometers show the change in each world’s average temperature');
  }
  const erDials = (p, V) => { const no = V.up < 0.05, f = v => (v < 10 ? v.toFixed(1).replace('.0', '') : Math.round(v)); return [
    { sphere: 'rock', big: p.so2 + ' million t', t: 'of gas', small: 'of gas left the rock', link: 'Rock first: melted rock rose from deep down and let its gas out.' },
    { sphere: 'air', need: ['rock'], big: no ? 'no veil' : 'white veil', t: no ? 'rained out' : f(V.up) + ' million t', small: no ? 'rain washed the gas out in weeks' : f(V.up) + ' million tonnes stayed up', link: no ? 'Rock to air: the gas stayed in the weather, and rain washed it out within weeks. The chain ends here.' : 'Rock to air: ' + f(V.up) + ' million tonnes got above the rain and became a white veil that sends sunlight back.' },
    { sphere: 'water', need: no ? [] : ['rock', 'air'], still: no, big: no ? 'no change' : '−' + Math.abs(V.sl).toFixed(1) + ' mm', t: 'sea level', small: no ? 'the sea stayed as it was' : 'the cooler sea shrank a little', link: no ? 'No veil, so no cooler sea.' : 'Air to water: with less sunlight the sea cooled, and cooler water takes up less room.' },
    { sphere: 'life', need: no ? [] : ['rock', 'air'], still: no, big: no ? 'no change' : '−' + (Math.abs(V.breath) * 100).toFixed(1) + ' %', t: 'CO₂ from soils', small: no ? 'soils went on as before' : 'less CO₂ from life in the soil', link: no ? 'No cooler soils, so nothing changed for the life in them.' : 'Air to living things: in cooler soil, tiny living things rot dead leaves more slowly and breathe out less CO₂. That changes the air again.' }]; };
  /* ---------------- predict first, then words (GL3_GUIDE §7) ---------------- */
  const pc = v => Math.round(v * 100), PREDICT = {
    eruption: { about: S => [S.p.so2, S.p.plume, S.p.band].join('|'),
      ask: S => 'In 1991 Pinatubo sent 17 million tonnes of gas 34 km up. Your volcano sends out ' + (S.p.so2 === 51 ? '51 million tonnes, three times as much,' : S.p.so2 + ' million tonnes') + ' and its column rises ' + kmS(S.p.plume) + ' km. Over the next two years, which whole world gets colder?',
      options: [{ v: 'mine', label: 'My volcano’s world' }, { v: 'theirs', label: 'Pinatubo’s world' }, { v: 'same', label: 'Both the same' }], answer: S => eruptionVerdict(S.p).ans, done: S => !!S.done, now: 'Watch the white veil on each globe, and the two thermometers.',
      why: S => { const V = eruptionVerdict(S.p), up = V.up < 10 ? V.up.toFixed(1).replace('.0', '') : Math.round(V.up); return V.up < 0.05 ? 'Your world did not change. Your column stayed in the weather, and rain washed all the gas out within weeks. Pinatubo’s gas got above the rain, and its world cooled by ' + Math.abs(V.b).toFixed(2) + ' °C.' : (V.ans === 'same' ? 'Too close to tell apart. ' : '') + up + ' of your ' + S.p.so2 + ' million tonnes got above the weather, where no rain falls. There the gas became a white veil that sent sunlight back: your world cooled by ' + Math.abs(V.a).toFixed(2) + ' °C, Pinatubo’s by ' + Math.abs(V.b).toFixed(2) + ' °C.'; } },
    wildfire: { about: S => [S.p.line, S.p.temp, S.p.wind, S.p.storm].join('|'),
      ask: S => 'You cut a firebreak ' + (Math.abs(S.p.line) < 0.01 ? 'in the middle of the valley' : Math.abs(S.p.line) + ' km ' + (S.p.line < 0 ? 'west' : 'east') + ' of the middle') + '. Then a storm drops the same ' + S.p.storm + ' mm of rain on your valley and on its twin, which never burned. How much water will your creek carry, compared with the twin’s?',
      options: [{ v: 'less', label: 'Less' }, { v: 'same', label: 'About the same' }, { v: 'more', label: 'More' }], answer: S => wfVerdict(S.p).ans, done: S => !!S.done, now: 'First the fire, then the rain. Watch the two glass tanks.',
      why: S => { const V = wfVerdict(S.p), q = fmtN(V.pools) + ' pools against ' + fmtN(V.pools0) + '. '; return V.small ? 'About the same: both grounds could soak up all of this small rain.' : V.ans === 'same' ? q + 'So little burned that the creek hardly noticed.' : q + 'Green forest soaks up most of the rain. Burnt ground is bare and waxy, and sheds it: your creek carried ' + (V.k === Infinity ? 'far more than the twin’s' : kTimes(V.k) + ' as much') + '. ' + lineSay(S.p, V); } },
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
  function drawStage(S, g) { ({ eruption: drawEruption, hurricane: drawHurricane, wildfire: drawWildfire, drought: drawDrought })[S.p.setup](S, g); }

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
    const P = g.Plot({ xmin: HT0, xmax: HT1, ymin: 0, ymax: 12, pad: { t: Kk.t }, xlabel: 'hours from landfall', ylabel: 'sea above normal, m', xfmt: v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(0), yfmt: v => v.toFixed(0) }).frame(); Kk.draw(P);
    P.clip(() => { P.hline(TOWN_Z, 'rgba(160,190,130,.8)', [4, 3]); [[B1, '#8FD0FF'], [A1, '#FFD36B']].forEach(([H, c]) => P.line(H.tide.hist.filter(q => q.t >= HT0 && q.t <= S.th).map(q => [q.t, q.eta]), c, 2.4)); });
  }
  function shelfPlot(S, g) {
    const K = kit(), L1 = S.huLog || [], done = seen(S), Kk = K.plotKey(g, [{ c: '#FFD36B', dot: true, label: 'your runs with this storm' }].concat(done ? [{ c: '#E7EDFB', box: true, label: 'real storms, measured' }] : []));
    const P = g.Plot({ xmin: 0, xmax: 130, ymin: 0, ymax: 12, pad: { t: Kk.t }, xlabel: 'shallow out to, km', ylabel: 'highest sea, m', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); Kk.draw(P);
    P.clip(() => { if (done) [[HURRICANES[0], 122, 'Katrina'], [HURRICANES[3], 12, 'Andrew']].forEach(([h, x, n]) => { const c = g.ctx; c.strokeStyle = '#E7EDFB'; c.lineWidth = 6; c.beginPath(); c.moveTo(P.X(x), P.Y(h.obs[0])); c.lineTo(P.X(x), P.Y(h.obs[1])); c.stroke(); P.tag(x, h.obs[1] + 0.6, n, g.theme['text-2'], x > 60 ? 'right' : 'left'); }); L1.forEach(q => P.dot(q.u, q.v, 5, '#FFD36B')); }); if (!L1.length) P.tag(65, 5, 'each run puts a point here', g.theme['text-3'], 'center');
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
    const Kk = K.plotKey(g, [{ c: '#5FB4FF', label: 'your water level, m' }, { c: 'rgba(255,200,120,.25)', box: true, label: 'dry years' }]);
    const P = g.Plot({ xmin: 1, xmax: 10, ymin: low, ymax: 2, pad: { t: Kk.t }, xlabel: 'year', ylabel: 'change since year 1', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0).replace('-', '−') }).frame(); Kk.draw(P);
    P.clip(() => { g.ctx.fillStyle = 'rgba(255,200,120,.12)'; g.ctx.fillRect(P.X(2), P.y1, P.X(2 + p.years) - P.X(2), P.y0 - P.y1); const L1 = D.rows.filter(r => r.t >= 1 && r.t <= S.td && r.t < e); P.line(L1.map(r => [r.t, r.head]), '#5FB4FF', 2.4); });
  }
  function waterPlot(S, g) {
    const K = kit(), L1 = S.drLog || [], done = seen(S), Kk = K.plotKey(g, [{ c: '#E0B070', dot: true, label: 'your runs with this drought' }]);
    const P = g.Plot({ xmin: 40, xmax: 105, ymin: 0, ymax: 260, pad: { t: Kk.t }, xlabel: 'water the crops got, % of what they need', ylabel: 'ground sunk, cm', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); Kk.draw(P);
    P.clip(() => L1.forEach(q => P.dot(q.crop, q.sub, 5, '#E0B070'))); if (!L1.length) P.tag(72, 130, 'each run puts a point here', g.theme['text-3'], 'center'); void done;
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
        { label: 'Since the eruptions', value: t < ER_M ? String(Math.round(t * 365)) : t < 1 ? String(Math.round(t * 12)) : t.toFixed(1), unit: t < ER_M ? 'days' : t < 1 ? 'months' : 'years', hint: t < ER_M ? 'six days a second' : 'two months a second' },
        { label: 'Your world', value: deg(A1.T).replace(' °C', ''), unit: '°C', flag: 'accent', hint: 'change in its average temperature' },
        { label: 'Pinatubo’s world', value: deg(B1.T).replace(' °C', ''), unit: '°C', hint: 'change in its average temperature' },
        { label: 'Above the weather', value: V ? (V.up < 10 ? V.up.toFixed(1) : V.up.toFixed(0)) : '—', unit: V ? 'million t' : '', hint: V ? 'of your ' + p.so2 + ' million tonnes' : 'after two years' },
        { label: 'Your column', value: kmS(p.plume), unit: 'km', hint: 'the weather ends at 16 km' }
      ];
    }
    if (p.setup === 'hurricane') {
      const A1 = hurricaneOf(S), t = Math.min(S.th, HT1), e = huAt(A1, t), f = huAt(coastOf(S, 1), t), town = townLevel(e, p);
      return [
        { label: t < 0 ? 'Until landfall' : 'Since landfall', value: Math.abs(t).toFixed(0), unit: 'h', hint: 'one hour a second' },
        { label: 'Your sea', value: e.toFixed(1), unit: 'm', flag: 'accent', hint: 'above its usual level' },
        { label: 'Neighbour’s sea', value: f.toFixed(1), unit: 'm', hint: 'above its usual level' },
        { label: 'In your street', value: Math.max(0, town - TOWN_Z).toFixed(1), unit: 'm', flag: town > TOWN_Z ? 'crit' : '', hint: 'the street is 3 m above the sea' },
        { label: 'Strongest wind', value: A1.V.toFixed(0), unit: 'm/s', hint: 'the most this warm sea can feed; most storms stay below it' },
        { label: 'Rain in all', value: S.done ? fmtN(A1.rain) : '—', unit: S.done ? 'mm' : '', hint: S.done ? 'slow storms rain longer' : 'after the storm' }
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
    const p = S.p, Eq = L.E;
    if (p.setup === 'eruption') {
      if (S.done) { const V = eruptionVerdict(p); return p.so2 + ' million t × ' + Eq.n(V.f * 100, '%') + ' above the weather ' + Eq.op('=') + ' ' + Eq.n(V.up, 'million t') + ' in the veil'; }
      return 'your gas: ' + Eq.n(p.so2, 'million t') + ', Pinatubo’s: ' + Eq.n(17, 'million t');
    }
    if (p.setup === 'hurricane') {
      const Hh = hurricaneOf(S);
      if (S.done) { const V = hurricaneVerdict(p); return 'water in the street ' + Eq.op('=') + ' ' + Eq.n(V.a, 'm') + (p.marsh ? ' − ' + Eq.n(MARSH_LOSS * p.marsh, 'm') + ' (marsh)' : '') + ' − 3 m ' + Eq.op('=') + ' ' + (V.street > 0 ? Eq.n(V.street, 'm') : 'below zero: dry'); }
      return 'water in the street = sea level − what the marsh takes − 3 m';
    }
    if (p.setup === 'wildfire') {
      if (S.done) { const V = wfVerdict(p); return Eq.n(V.mm, 'mm') + ' × 64 km² ' + Eq.op('=') + ' ' + fmtN(V.pools) + ' pools in your creek'; }
      return '1 mm of water from the whole valley = 25.6 swimming pools';
    }
    const V = droughtVerdict(p); return S.done ? 'ground sinks = water level falls ÷ 15 ' + Eq.op('=') + ' ' + Eq.n(V.low, 'm') + ' ÷ 15 ' + Eq.op('=') + ' ' + Eq.n(V.sub, 'm') : 'water pumped = water the crops need − water from rain, canal and the usual wells';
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
    bloom: 0,
    stageHint: S => S.done ? '' : ({ eruption: 'Drag to turn · scroll to zoom · drag the top of your column', wildfire: 'Drag to turn · scroll to zoom · drag your firebreak', hurricane: 'Drag to turn · scroll to zoom · drag the edge of your shallow sea', drought: 'Drag to turn · scroll to zoom · drag the pump’s gold ring' })[S.p.setup],
    lede: 'Something happens in one sphere, and all four answer. Send a volcano’s gas to the height you choose and see whether the whole world cools. ' +
      'Let one hurricane hit two coasts. Cut a firebreak, then wait for the rain. Pump water through four dry years and watch the ground. ' +
      'Each time a twin stands beside yours, so you can see what your choice did, and four plates show in which order the spheres moved.',

    params: preset({}),
    presets: [
      { name: 'Three times Pinatubo’s gas, but only 12 km high', params: preset({}) },
      { name: 'The same gas, 25 km high', params: preset({ plume: 25 }) },
      { name: 'Tambora, 1815: the year without a summer', params: preset({ so2: 60, plume: 40 }) },
      { name: 'A sea that is shallow for 90 km', params: preset({ setup: 'hurricane' }) },
      { name: 'A storm the size of Katrina', params: preset({ setup: 'hurricane', sst: 27, rmax: 55, speed: 6, shelf: 120, marsh: 2 }) },
      { name: 'Ten kilometres of marsh before the town', params: preset({ setup: 'hurricane', shelf: 120, marsh: 10 }) },
      { name: 'A line in the east, far from the fire', params: preset({ setup: 'wildfire' }) },
      { name: 'A line close to the fire', params: preset({ setup: 'wildfire', line: -2 }) },
      { name: 'The weather of Black Saturday, 2009', params: preset(Object.assign({ setup: 'wildfire', day: 'black' }, DAYS.black)) },
      { name: 'Four dry years, pumping all that is missing', params: preset({ setup: 'drought', pump: 1 }) },
      { name: 'One dry year, pumping all that is missing', params: preset({ setup: 'drought', years: 1, pump: 1 }) },
      { name: 'Four dry years without extra pumping', params: preset({ setup: 'drought', pump: 0 }) }
    ],
    controls: [
      { group: 'Set-up', items: [
        { key: 'setup', type: 'select', label: 'Event', restructure: true, options: SETUPS } ] },
      { group: 'The eruption', when: is('eruption'), items: [
        { key: 'so2', label: 'Gas from your volcano', min: 1, max: 60, step: 1, unit: 'million tonnes', fmt: v => v.toFixed(0), restructure: RESTART },
        { key: 'plume', label: 'Height of your column', min: 8, max: 40, step: 0.1, unit: 'km', fmt: v => (+v).toFixed(1).replace('.0', ''), restructure: RESTART } ] },
      { group: 'The storm', when: is('hurricane'), items: [
        { key: 'sst', label: 'Sea-surface temperature', min: 26, max: 31, step: 0.1, unit: '°C', fmt: v => v.toFixed(1), restructure: RESTART },
        { key: 'rmax', label: 'Size: strongest wind, from the eye', min: 15, max: 60, step: 1, unit: 'km', fmt: v => v.toFixed(0), restructure: RESTART },
        { key: 'speed', label: 'Forward speed', min: 4, max: 10, step: 0.5, unit: 'm/s', fmt: v => v.toFixed(1), restructure: RESTART } ] },
      { group: 'The coast', when: is('hurricane'), items: [
        { key: 'shelf', label: 'Your sea is shallow out to', min: 15, max: 120, step: 5, unit: 'km', fmt: v => (+v).toFixed(0), restructure: RESTART },
        { key: 'marsh', label: 'Marsh in front of the town', min: 0, max: 10, step: 0.5, unit: 'km', fmt: v => v.toFixed(1), restructure: RESTART } ] },
      { group: 'The fire', when: is('wildfire'), items: [
        { key: 'line', label: 'Your firebreak, from the middle of the valley', min: -3, max: 3, step: 0.25, unit: 'km', fmt: v => (Math.abs(v) < 0.01 ? '0' : Math.abs(v).toFixed(2).replace(/0$/, '') + (v < 0 ? ' west,' : ' east,')), restructure: RESTART },
        { key: 'day', type: 'select', label: 'The day', restructure: RESTART, options: [{ value: 'mild', label: 'A mild day, 22 °C' }, { value: 'hot', label: 'Hot and windy, 35 °C' }, { value: 'black', label: 'Like Black Saturday, 46 °C' }] } ] },
      { group: 'After the fire', when: is('wildfire'), items: [
        { key: 'storm', label: 'The first storm', min: 10, max: 150, step: 5, unit: 'mm', fmt: v => v.toFixed(0), restructure: RESTART } ] },
      { group: 'The drought', when: is('drought'), items: [
        { key: 'rain', label: 'Rain', min: 40, max: 100, step: 5, unit: '% of normal', fmt: v => v.toFixed(0), restructure: RESTART },
        { key: 'warm', label: 'Warmer by', min: 0, max: 2, step: 0.5, unit: '°C', fmt: v => v.toFixed(1), restructure: RESTART },
        { key: 'years', label: 'It lasts', min: 1, max: 4, step: 1, unit: 'years', fmt: v => v.toFixed(0), restructure: RESTART },
        { key: 'pump', label: 'Extra water pumped from the ground', min: 0, max: 1, step: 0.05, unit: '% of what is missing', fmt: v => (+v * 100).toFixed(0), restructure: RESTART } ] }
    ],

    setup,
    step,
    drawStage,
    onDrag,
    predict: PREDICT,

    plots: [
      { title: S => ({ eruption: 'Two worlds, month by month', hurricane: 'The sea on both coasts, hour by hour', wildfire: 'The fire, hour by hour', drought: 'Your water level, year by year' })[S.p.setup],
        draw(S, g) { plot1(S, g); } },
      { title: S => ({ eruption: 'How high it went, and how cold it got', hurricane: 'How far out it is shallow, and how high the sea climbs', wildfire: 'Where you cut, and what the creek carried', drought: 'What pumping gives, and what it costs' })[S.p.setup],
        draw(S, g) { plot2(S, g); } }
    ],

    readouts,
    equation,
    eqNote: S => S.done ? EQ_NOTE[S.p.setup] : 'What it means stands here once you have seen the result.',

    problems: [
      { source: 'NGSS MS-ESS2 · one sphere changes the others',
        q: 'Give your volcano exactly what Pinatubo had: 17 million tonnes of gas, 34 km high. Read the thermometer. By how many degrees does the world cool?',
        params: preset({ so2: 17, plume: 34 }), predict: { label: 'cooling', unit: '°C', tol: 0.06 }, measure: S => -eruptionVerdict(S.p).a,
        working: 'The red column falls from 0 to just above the −0.4 mark: <b>0.38 °C</b>. After the real eruption in 1991 the world cooled by 0.3 to 0.5 °C. The model lands inside that range, so it is worth using.' },
      { source: 'Systems · only part of it counts',
        q: 'A volcano sends out 30 million tonnes of gas. Its column is 15 km high, and only a quarter of the gas gets above the weather. How many million tonnes (Mt) is that?',
        params: preset({ so2: 30, plume: 15 }), predict: { label: 'above the weather', unit: 'Mt', tol: 0.03 }, measure: S => eruptionVerdict(S.p).up,
        working: '30 × ¼ = <b>7.5 Mt</b>. Rain washes the rest out within weeks.' },
      { source: 'NGSS MS-ESS3-2 · hazards on the coast',
        q: 'A storm the size of Katrina comes ashore where the sea is shallow for 120 km. Read your staff: how high does the sea climb?',
        params: preset({ setup: 'hurricane', sst: 27, rmax: 55, speed: 6, shelf: 120, marsh: 2 }), predict: { label: 'highest sea', unit: 'm', tol: 0.06 }, measure: S => hurricaneVerdict(S.p).a,
        working: 'The amber mark stays at <b>6.9 m</b>. People measured 7.3 to 8.5 m after Katrina in 2005, so this model reads a little low.' },
      { source: 'NGSS MS-ESS3-2 · living things protect',
        q: 'The sea rises 7.8 m at the coast. Each kilometre of marsh takes 7 cm off it, and there are 10 km of marsh. The street stands 3 m above the sea. How deep is the water in the street?',
        params: preset({ setup: 'hurricane', shelf: 120, marsh: 10 }), predict: { label: 'water in the street', unit: 'm', tol: 0.03 }, measure: S => hurricaneVerdict(S.p).street,
        working: '10 × 7 cm = 70 cm = 0.7 m. 7.8 − 0.7 = 7.1 m at the town. 7.1 − 3 = <b>4.1 m</b>.' },
      { source: 'Water cycle · how much soaks in',
        q: '50 mm of rain falls on a burnt hill, and 19.6 mm of it runs off. 1 mm of rain on 1 square metre is 1 litre. How many litres soak into each square metre?',
        params: preset({ setup: 'wildfire', storm: 50 }), predict: { label: 'soaks in', unit: 'litres', tol: 0.03 }, measure: S => S.p.storm - scsRunoff(S.p.storm, CN_BURNED),
        working: '50 − 19.6 = <b>30.4 litres</b>. The forest hill keeps 49.7 of its 50 litres.' },
      { source: 'NGSS MS-ESS3-2 · reading a model',
        q: 'You cut the line 1 km west of the middle. After the storm, 3.7 mm of water ran off the valley on average. 1 mm from this valley fills 25.6 swimming pools. How many pools did your creek carry?',
        params: preset({ setup: 'wildfire', line: -1 }), predict: { label: 'creek', unit: 'pools', tol: 0.05 }, measure: S => wfVerdict(S.p).pools,
        working: '3.7 × 25.6 = <b>95 pools</b>. The twin valley, which never burned, sheds 8.' },
      { source: 'NGSS MS-ESS3-3 · people change the land',
        q: 'In this valley the ground sinks 1 m for every 15 m that the water level falls to a new low. After four dry years with full pumping the level has fallen 26.6 m. How many centimetres did the ground sink?',
        params: preset({ setup: 'drought', pump: 1 }), predict: { label: 'sinking', unit: 'cm', tol: 0.03 }, measure: S => droughtVerdict(S.p).sub * 100,
        working: '26.6 ÷ 15 = 1.77 m = <b>177 cm</b>, about the height of a grown-up. When the rain comes back the water level rises again. The ground does not.' }
    ],

    walkthrough: [
      { title: '1 · Three times the gas',
        ask: 'Your volcano gives three times Pinatubo’s gas, but only 12 km high. Which world gets colder?',
        reveal: '<b>Pinatubo’s.</b> Your gas stayed in the weather, and rain washed it out within weeks. Height decides whether an eruption reaches the whole world.', params: preset({}) },
      { title: '2 · Find the tie', live: true,
        ask: 'Drag the top of your column. How high must it go so that three times the gas cools the world about as much as Pinatubo did?',
        reveal: '<b>About 15 km, in this model.</b> A little lower and it does nothing. A little higher and your world gets much colder. Above 18 km, going higher adds nothing more.', params: preset({ plume: 25 }) },
      { title: '3 · One storm, two coasts',
        ask: 'The same storm hits both towns. Your sea is shallow for 90 km, your neighbour’s for 15 km. Where does the sea climb higher?',
        reveal: '<b>On your coast: 6.5 m against 2.5 m.</b> Over deep sea the water slides back out along the floor. Over a shallow sea it has no room, and piles up.', params: preset({ setup: 'hurricane' }) },
      { title: '4 · A shield of living things',
        ask: 'Now your sea is shallow for 120 km, and 10 km of marsh stand before your town. How much does the marsh help?',
        reveal: '<b>It takes off 0.7 m.</b> That is a real help, but a small one here: the street still stands under 4.1 m of water. Moving people out of the way saves lives.', params: preset({ setup: 'hurricane', shelf: 120, marsh: 10 }) },
      { title: '5 · Not too near, not too far', live: true,
        ask: 'Move the line and run again. Where should the bulldozers cut, so that the least forest burns?',
        reveal: '<b>About 1.5 km west of the middle.</b> Only 11 % of the valley burns. Half a kilometre nearer the fire, the flames arrive before the line is finished and go round the end: 66 % burns.', params: preset({ setup: 'wildfire', line: 2 }) },
      { title: '6 · Which sphere changed first?', live: true,
        ask: 'Let the fire and the rain run. Then tap the four plates in the order the spheres changed. What pushed what?',
        reveal: '<b>Air, living things, rock and soil, water.</b> Hot wind drove the fire, the fire took the plants, the bare soil got a waxy crust, and the rain ran off it into the creek.', params: preset({ setup: 'wildfire', line: 1 }) },
      { title: '7 · Water for the crops, or ground under your feet?', live: true,
        ask: 'Find a pump setting that gives the crops at least two thirds of their water in the dry years, and sinks the ground less than 50 cm.',
        reveal: '<b>From 25 % it works.</b> At 25 % the crops get 69 of every 100 litres, and the ground sinks 44 cm. When the rain returns the water level climbs again. The ground stays down.', params: preset({ setup: 'drought', pump: 1 }) },
      { title: '8 · Would you trust this model?',
        ask: 'With full pumping the model says the ground sinks 44 cm in one dry year. From space, the worst spots in California were seen to sink by up to 60 cm a year. Is the model worth using?',
        reveal: '<b>Yes, for the size and the direction, not for the last centimetre.</b> A model leaves things out. This one has one kind of clay and one valley. If it landed ten times too high or too low, you would have to change it.', params: preset({ setup: 'drought', years: 1, pump: 1 }) }
    ],

    quiz: [
      { q: 'Two volcanoes send out the same gas. Only one cools the whole Earth. Why?',
        options: ['Its lava was hotter', 'Its gas got above the weather, where no rain washes it out', 'It stood on an island', 'Its ash was darker'],
        answer: 1, why: 'Below about 16 km rain brings the gas down within weeks. Above it, the gas becomes a white veil that sends sunlight back for a year or two.' },
      { q: 'The same hurricane hits two coasts. Where does the sea climb higher?',
        options: ['Where the sea floor drops away steeply', 'Where the sea stays shallow far out', 'The same on both', 'Where the beach is wider'],
        answer: 1, why: 'Over a shallow floor the water the wind pushes ashore cannot slide back out underneath, so it piles up.' },
      { q: 'How does a marsh protect a town from a storm?',
        options: ['It stops the wind', 'It slows the flood and takes a few centimetres off it in every kilometre', 'It drinks all the rain', 'It makes the storm turn back'],
        answer: 1, why: 'The plants drag on the moving water. Ten kilometres of marsh take off about 0.7 m: living things changing the water.' },
      { q: 'Why can an ordinary rainstorm flood a valley after a wildfire?',
        options: ['Fire makes clouds rain harder', 'Burnt ground has no plants and a waxy crust, so rain runs off', 'The fire filled the creek with water', 'Ash makes the rain heavier'],
        answer: 1, why: 'Green forest soaks up most of a storm. Burnt ground sheds it, and the creek must carry it all.' },
      { q: 'Farmers pump water from deep underground in a drought. The rain returns. What stays changed?',
        options: ['Nothing: it all fills up again', 'The ground: it has sunk and stays down', 'The rain: there is less of it', 'The rock: it has melted'],
        answer: 1, why: 'The water level can rise again. The clay that was squeezed flat does not swell back, so the ground stays lower.' },
      { q: 'A volcano is part of the geosphere. Which spheres can its eruption change?',
        options: ['Only the geosphere', 'Only the atmosphere', 'All four, one after another', 'Only the living things'],
        answer: 2, why: 'Gas from the rock changes the air, the cooler air changes the sea, and cooler soils breathe out less CO₂. The spheres are one system.' }
    ],

    notes: '<b>Where this shows up.</b><ul>' +
      '<li>NGSS <b>MS-ESS3-2</b>: use data on natural hazards to forecast them and to lessen their effects.</li>' +
      '<li>NGSS <b>MS-ESS2</b> and <b>MS-ESS3-3</b>: Earth’s systems act on each other, and people change them.</li>' +
      '<li><b>Systems and models</b>: every tab has a twin, so that one thing at a time is changed, and a real measurement to check the model against.</li></ul>' +
      '<div class="pyq"><em>Idea to catch</em> “The bigger the eruption, the colder the world.” Only the gas that gets above the weather counts.</div>' +
      '<div class="pyq"><em>Idea to catch</em> “Shallow water is safer.” In a storm it is where the sea climbs highest.</div>' +
      '<div class="pyq"><em>Idea to catch</em> “When the fire is out, the danger is over.” The first storms bring floods.</div>' +
      '<div class="pyq"><em>Idea to catch</em> “Water under the ground fills up again, so pumping is free.” The squeezed clay stays squeezed.</div>' +
      '<b>What these models leave out.</b> The real top of the weather is not so sharp a line, and it lies lower near the poles. In the strongest winds sparks fly over firebreaks; this fire has none. ' +
      'Real waves and tides add to a storm’s sea. Some real clay swells back a little. California’s San Joaquin Valley has sunk by up to 9 m since the 1920s.'
  });

  const EQ_NOTE = {
    eruption: '<b>Is the model any good?</b> After Pinatubo the real world cooled by 0.3 to 0.5 °C; the model says 0.38. It is right about how cold. It has one sharp ceiling of the weather, and the real one is not so sharp.',
    hurricane: '<b>Is the model any good?</b> For a storm like Katrina it says 6.9 m; people measured 7.3 to 8.5 m. It reads low, because it has no tide and no river water. It also lets every storm grow as strong as the sea allows, and most real ones do not.',
    wildfire: '<b>Is the model any good?</b> Rivers measured across the western United States did rise in the first two years after fires, but by very different amounts, and in some places hardly at all. So trust the direction, not the exact number. This fire also throws no sparks over a line.',
    drought: '<b>Is the model any good?</b> At full pumping it says 44 cm a year. From space, California’s worst spots were seen to sink by up to 60 cm a year in 2015 and 2016. The size is right. Some real clay swells back a little; this clay does not.'
  };

  const MODEL = { eruptionRun, peakOf, stratFrac, ERUPTIONS, stormTide, hurricaneRun, HURRICANES, mpi, pcOf, catOf, ffdi, dangerOf, headRos, byram,
    flameLength, crownThreshold, scsRunoff, droughtRun, yearOf, et0Month, fireOf, burnedHa, FIRE, CN_FOREST, CN_BURNED, MARSH_LOSS, droughtVerdict, dryEnd, hurricaneVerdict, wfVerdict, eruptionVerdict, DAYS, BASE: () => BASE };
  L.models = L.models || {};
  L.models['g6a-one-event'] = MODEL;
})(window.InsightLab);
