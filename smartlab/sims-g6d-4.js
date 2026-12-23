/* ============================================================
   GRADE 6 · UNIT D · WATER, ATMOSPHERE AND WEATHER
   6D-4  Air Masses and Fronts
   (D4.1 Air masses and source regions; D4.2 High- and low-pressure
    systems; D4.3 Cold fronts; D4.4 Warm fronts; D4.5 Occluded and
    stationary fronts; D4.6 Collecting data to track a front)

     masses   — a block of air 4 km deep, cut into forty layers: it rests on
                a place, trades heat and water with the ground, then is sent
                over land, lakes and mountains. Every gram of water is counted.
     highs    — balloons in the wind that balances three pushes: pressure,
                the turning Earth, drag. What flows in along the ground goes up.
     cold     — a gate between two airs: the heavier slides under at the known
                speed of such currents, and the turning Earth stops it.
     warm     — the long ramp of cold air ahead of a warm front, and the sky
                over a picnic blanket at any place and hour.
     occluded — two fronts racing; the warm air between keeps its volume.
     track    — three hidden fronts, their records, flags and a siren.
   Registration and every model load without a page (the tests run them in a
   bare VM); only the drawing uses window.GL3, A3 and KITMS.

   Where a number comes from:
     [S12]  Stull, Meteorology for Scientists and Engineers / Practical Meteorology, ch. 12, Fronts & Airmasses (UBC, open text)
     [FAA]  FAA-H-8083-28, Aviation Weather Handbook, ch. 11
     [PSU]  Penn State METEO 3, "Warm Fronts and Stationary Fronts" (node 2015); crossing angle of the wind (node 2226)
     [TPB]  tpub.com copies of weather training manuals, weather2/4-38 and 14312 p. 125, warm-front weather (the issuing body was not confirmed)
     [MKX]  NWS Milwaukee, weather.gov/mkx/inland_lake_effect
     [R11]  Rotunno, Klemp, Bryan & Muraki 2011, J. Fluid Mech. (non-Boussinesq lock-exchange flow), and through it Benjamin 1968
     [SDL]  Shin, Dalziel & Linden 2004, J. Fluid Mech. 521, 1 (abstract)
     [GL]   GLISA, Univ. of Michigan, Snow in the Great Lakes (its ratios seen only in a search summary; the page itself could not be opened)
     "textbook" = a standard relation or property; "estimate" = no source was found, a believable value was chosen
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
  const kit = () => window.KITMS;

  const RAD = Math.PI / 180, G0 = 9.81, CP = 1005, RD = 287.05, RV = 461.5, LV = 2.5e6, GAMMA = G0 / CP, OMEGA = 7.2921e-5;      // J/(kg·K); J/kg; dry air cools 9.8 °C per km as it rises; turns of the Earth, rad/s
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const logis = x => 1 / (1 + Math.exp(-x));

  /* ============================================================
     DAMP AIR
     ============================================================ */
  const es = Tc => 611.21 * Math.exp((18.678 - Tc / 234.5) * (Tc / (257.14 + Tc)));                    // Pa over water (Buck 1981, 1996 constants)
  const ei = Tc => 611.15 * Math.exp((23.036 - Tc / 333.7) * (Tc / (279.82 + Tc)));                    // Pa over ice (the same)
  const ETAB = Float64Array.from({ length: 2801 }, (_, i) => { const T = -80 + i / 20; return T < 0 ? ei(T) : es(T); });
  function esat(Tc) { const x = clamp((Tc + 80) * 20, 0, 2799.999), i = x | 0; return ETAB[i] + (ETAB[i + 1] - ETAB[i]) * (x - i); }      // Pa over ice below 0 °C, over water above; from a table, for speed
  function dewOf(e) { if (e <= 1) return -60; let lo = -60, hi = 60; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (es(m) > e) hi = m; else lo = m; } return (lo + hi) / 2; }
  const pAt = z => 101325 * Math.pow(1 - 2.25577e-5 * clamp(z, 0, 11000), 5.25588) * (z > 11000 ? Math.exp(-(z - 11000) / 6342) : 1);      // Pa at z m: U.S. Standard Atmosphere
  const qOf = (e, P) => 0.622 * e / (P - 0.378 * e);                                                   // kg of vapour in a kg of air
  const rhOf = (T, Td) => 100 * es(Td) / es(T);
  const LCL = (T, Td) => 125 * Math.max(0, T - Td);                                                    // m: height of the cloud base, Espy's rule
  const density = (T, P = 101325) => P / (RD * (T + 273.15));                                          // kg/m³ (gas law, dry air)
  /* how fast damp air cools as it rises inside a cloud, °C per m (textbook) */
  function moistLapse(T, P) { const K = T + 273.15, r = 0.622 * es(T) / (P - es(T)); return G0 * (1 + LV * r / (RD * K)) / (CP + LV * LV * r * 0.622 / (RD * K * K)); }
  /* a parcel sent over a row of heights (m); all its cloud falls out. Returns [z, T, Td] at each */
  function overPeaks(T, Td, heights) {
    let z = heights[0], q = qOf(es(Td), pAt(z)); const out = [[z, T, Td]];
    for (let i = 1; i < heights.length; i++) {
      const n = Math.max(1, Math.round(Math.abs(heights[i] - z) / 10)), h = (heights[i] - z) / n;
      for (let k = 0; k < n; k++) { const wet = h > 0 && q >= qOf(es(T), pAt(z)) * 0.99999; T -= h * (wet ? moistLapse(T, pAt(z)) : GAMMA); z += h; q = Math.min(q, qOf(es(T), pAt(z))); }
      out.push([z, T, dewOf(q * pAt(z) / (0.622 + 0.378 * q))]);
    }
    return out;
  }

  /* ============================================================
     MASSES — p: { place, season: 'winter' | 'summer', days, path, speed km/h }
     ============================================================ */
  const START = { T: 10, Td: 5, T0: 10.6, Td0: 5.55, lapse: 6, dry: 2500 };      // the mild block: what a person reads in it; the same at the very ground; °C per km (standard atmosphere 6.5); its vapour thins by 1/e in 2.5 km (textbook, about)
  /* ground: daily mean temperature, winter and summer (estimates that give the typical air of SOURCES); wet: the dampness the air settles at
     over it, as a share of full, 0.8 over open sea (textbook); lapse: °C per km that a cooled block ends with (snow: nearly none [S12]) */
  const GROUND = {
    snow: { winter: -18, summer: 16, wetW: 1, wetS: 0.48, lapse: 1 }, plains: { winter: -4, summer: 26, wetW: 0.75, wetS: 0.72, lapse: 4 }, gulf: { winter: 22, summer: 29, wetW: 0.8, wetS: 0.8, water: true, lapse: 6.5 },
    desert: { winter: 16, summer: 36, wetW: 0.1, wetS: 0.12, lapse: 6.5 }, pacific: { winter: 6, summer: 14, wetW: 0.8, wetS: 0.8, water: true, lapse: 6.5 }, lakes: { winter: 4, summer: 18, wetW: 0.8, wetS: 0.8, water: true, lapse: 6.5 },
    mountains: { winter: -8, summer: 10, wetW: 0.75, wetS: 0.5, lapse: 4 }
  };
  const PLACES = { plains: { name: 'the central plains', at: [39, -98], g: 'plains' }, canada: { name: 'northern Canada', at: [58, -100], g: 'snow' }, gulf: { name: 'the Gulf of Mexico', at: [24, -90], g: 'gulf' }, desert: { name: 'the desert of north Mexico', at: [29, -108], g: 'desert' }, pacific: { name: 'the North Pacific', at: [48, -140], g: 'pacific' } };
  const SOURCES = { canada: { winter: [-18, -24], summer: [14, 6] }, pacific: { winter: [5, 2], summer: [12, 9] }, gulf: { winter: [21, 18], summer: [28, 24] }, desert: { winter: [16, -2], summer: [35, 4] } };      // typical, not records: the old lab, "after Ahrens"; the page could not be opened
  /* way-points: latitude, longitude, what lies from here to the next, height of the ground m */
  const PATHS = {
    lakes: { name: 'Canada to New York, over the lakes', from: 'canada', pts: [[58, -100, 'snow', 0], [49, -89, 'lakes', 0], [46.6, -85, 'snow', 0], [46, -84, 'lakes', 0], [44.6, -80.6, 'plains', 0], [43.9, -79, 'lakes', 0], [43.5, -76.3, 'plains', 0], [43.4, -75.4, 'plains', 500], [42.5, -73.5, 'plains', 100]] },
    gulf: { name: 'Canada to the Gulf', from: 'canada', pts: [[58, -100, 'snow', 0], [49, -100, 'plains', 0], [40, -98, 'plains', 0], [32, -96, 'plains', 0], [29, -95, 'gulf', 0], [23, -92, 'gulf', 0]] },
    arctic: { name: 'Canada to Texas', from: 'canada', pts: [[58, -100, 'snow', 0], [49, -98, 'plains', 0], [40, -96, 'plains', 0], [32, -96, 'plains', 0]] },
    mtnorth: { name: 'the Gulf to the Midwest', from: 'gulf', pts: [[24, -90, 'gulf', 0], [29.5, -91, 'plains', 0], [38, -90, 'plains', 0], [43, -88, 'plains', 0]] },
    mprockies: { name: 'the Pacific over the Rockies', from: 'pacific', pts: [[48, -140, 'pacific', 0], [47, -124, 'mountains', 0], [47, -121.5, 'mountains', 1500], [47, -119, 'mountains', 500], [46.5, -113, 'mountains', 2000], [45, -107, 'plains', 1000], [41, -98, 'plains', 500]] }
  };
  const kmBetween = (a, b) => 6371 * Math.acos(clamp(Math.sin(a[0] * RAD) * Math.sin(b[0] * RAD) + Math.cos(a[0] * RAD) * Math.cos(b[0] * RAD) * Math.cos((a[1] - b[1]) * RAD), -1, 1));
  function pathLen(path) { const segs = []; let s = 0; for (let i = 0; i < path.pts.length - 1; i++) { const l = kmBetween(path.pts[i], path.pts[i + 1]); segs.push({ s0: s, l, a: path.pts[i], b: path.pts[i + 1] }); s += l; } return { total: s, segs }; }
  function pathAt(path, s) { const P = pathLen(path); let g = P.segs[0]; for (const k of P.segs) if (s >= k.s0) g = k; const u = clamp((s - g.s0) / g.l, 0, 1); return { lat: g.a[0] + (g.b[0] - g.a[0]) * u, lon: g.a[1] + (g.b[1] - g.a[1]) * u, surf: g.a[2], elev: g.a[3] + (g.b[3] - g.a[3]) * u }; }

  /* the block, per square metre of ground: forty layers of 100 m. th = temperature brought to sea level, q = vapour, kg/kg */
  const COL = { n: 40, dz: 100, low: 2 }, MASS = Float64Array.from({ length: COL.n }, (_, i) => 1.225 * Math.exp(-(i + 0.5) * COL.dz / 9500) * COL.dz);
  const zOf = i => (i + 0.5) * COL.dz;
  function colStart(T = START.T0, Td = START.Td0) {
    const C = { th: new Float64Array(COL.n), q: new Float64Array(COL.n), P: new Float64Array(COL.n), pz: -1, n: 0, elev: 0, t: 0, s: 0, cloud: 0, fell: 0, evap: 0, Qair: 0, Qsky: 0, latent: 0 };      // cloud, fell, evap in kg/m² = mm; Q in J/m²
    for (let i = 0; i < COL.n; i++) { const z = zOf(i), t = T - START.lapse / 1000 * z; C.th[i] = t + GAMMA * z; C.q[i] = Math.min(qOf(es(Td), 101325) * Math.exp(-z / START.dry), 0.98 * qOf(esat(t), pAt(z))); }
    return C;
  }
  const colT = (C, i) => C.th[i] - GAMMA * (zOf(i) + C.elev);                                          // °C in layer i
  const vapour = C => { let s = 0; for (let i = 0; i < COL.n; i++) s += MASS[i] * C.q[i]; return s; };      // mm of water, as vapour, over each square metre
  const heatOf = C => { let s = 0; for (let i = 0; i < COL.n; i++) s += MASS[i] * (CP * C.th[i] + LV * C.q[i]); return s; };      // J/m², heat and hidden heat, lifting counted
  /* the air a person at the ground meets: the lowest 200 m */
  function lowAir(C) { let T = 0, q = 0, m = 0; for (let i = 0; i < COL.low; i++) { T += MASS[i] * colT(C, i); q += MASS[i] * C.q[i]; m += MASS[i]; } T /= m; q /= m; const P = pAt(100 + C.elev); return { T, Td: Math.min(T, dewOf(q * P / (0.622 + 0.378 * q))), q }; }
  const CH = 1.3e-3, B = 5e-4, STILL = 1.5e-3, SKY = 2.5 / 86400, RAINOUT = 2 * 3600, BREEZE = 5;      // carrying of heat and vapour by wind (textbook, 1 to 1.5 × 10⁻³) and by rising warm air [S12]; m/s through a cold, still layer (estimate: 20 to 40 W/m²); °C per s lost to the sky, 2 clear to 3 cloudy a day [S12]; cloud falls out in about 2 h (estimate); m/s of wind that never quite drops over open sea (estimate)
  function colStep(C, g, season, dt, u, parked) {                                                      // g: a name in GROUND; u: wind over the ground m/s
    const S = GROUND[g], Ts = S[season], wet = season === 'winter' ? S.wetW : S.wetS, th = C.th, q = C.q, ths = Ts + GAMMA * C.elev - (g === 'mountains' ? GAMMA * C.elev * 0.6 : 0), rho = 1.225;      // ths: the ground, brought to sea level; mountains are about 6 °C colder for each km up
    const d = ths - th[0], qs = qOf(esat(ths - GAMMA * C.elev), pAt(C.elev)), dq = wet * qs - q[0], zi = Math.max(1, C.n) * COL.dz;
    const k = Math.max(S.water ? CH * Math.max(u, BREEZE) : 0, d > 0 ? B * Math.sqrt(G0 / 285 * zi * d) + CH * u : STILL + 0.25 * CH * u);
    const H = rho * k * d * dt, wants = dq > 0 || (ths - GAMMA * C.elev < 0 && qs < q[0]), E = wants ? rho * k * (dq > 0 ? dq : qs - q[0]) * dt : 0;      // kg/m² of air exchanged, times °C or kg/kg; vapour leaves for the ground only as frost
    th[0] += H / MASS[0]; q[0] += E / MASS[0]; C.Qair += CP * H; C.evap += E; C.latent += LV * E;
    if (parked && ths < th[2]) for (let i = 0; i < COL.n; i++) {                                         // a dark, cold place: the whole block loses heat to the sky
      const aim = Ts - S.lapse / 1000 * zOf(i) + (g === 'snow' ? 2 : 0), o = colT(C, i) - aim; if (o > 0) { const c = SKY * dt * clamp(o / 5, 0, 1); th[i] -= c; C.Qsky += MASS[i] * CP * c; }
    }
    if (d <= 0) for (let i = 0; i < 9; i++) { const f = 1 / COL.dz * rho * dt * (1 - i / 9), a = (th[i + 1] - th[i]) * f, b = (q[i + 1] - q[i]) * f; th[i] += a / MASS[i]; th[i + 1] -= a / MASS[i + 1]; q[i] += b / MASS[i]; q[i + 1] -= b / MASS[i + 1]; }      // a little stirring by the wind, about 1 m²/s (estimate)
    /* warm air below cooler air rises and stirs: mix from the ground up as far as it stays the lighter */
    let m = MASS[0], a = th[0] * m, b = q[0] * m, n = 1; while (n < COL.n && a / m > th[n]) { a += th[n] * MASS[n]; b += q[n] * MASS[n]; m += MASS[n]; n++; }
    if (n > 1) { a /= m; b /= m; for (let i = 0; i < n; i++) { th[i] = a; q[i] = b; } } C.n = n > 1 ? n : 0;
    if (d > 0) for (let i = Math.max(0, n - 2); i < Math.min(COL.n - 1, n + 8); i++) { const f = 1.5 / COL.dz * rho * dt, a = (th[i + 1] - th[i]) * f, b = (q[i + 1] - q[i]) * f; th[i] += a / MASS[i]; th[i + 1] -= a / MASS[i + 1]; q[i] += b / MASS[i]; q[i + 1] -= b / MASS[i + 1]; }      // rising lumps overshoot and drag air down from above: about 1.5 m²/s (estimate)
    /* what the air cannot hold turns to cloud and warms it */
    if (C.pz !== C.elev) { C.pz = C.elev; for (let i = 0; i < COL.n; i++) C.P[i] = pAt(zOf(i) + C.elev); }
    for (let i = 0; i < COL.n; i++) { const T = colT(C, i), qm = qOf(esat(T), C.P[i]); if (q[i] > qm) { const K = T + 273.15, c = (q[i] - qm) / (1 + LV * LV * qm / (CP * RV * K * K)); q[i] -= c; th[i] += LV * c / CP; C.cloud += MASS[i] * c; } }
    const f = C.cloud * (1 - Math.exp(-dt / RAINOUT)); C.cloud -= f; C.fell += f; C.t += dt; return f;
  }
  function snap(C) { const a = lowAir(C), prof = []; for (let i = 0; i < COL.n; i += 2) prof.push([zOf(i) / 1000 + 0.05, (colT(C, i) + colT(C, i + 1)) / 2, (C.q[i] + C.q[i + 1]) / 2 * 1000]); const i15 = 14; return { T: a.T, Td: a.Td, stirred: C.n * COL.dz, T15: (colT(C, i15) + colT(C, i15 + 1)) / 2, vapour: vapour(C), cloud: C.cloud, fell: C.fell, evap: C.evap, Qair: C.Qair, Qsky: C.Qsky, prof }; }      // prof: [km, °C, g/kg] every 200 m
  const RUNS = new Map(), JOBS = new Map(), keep = (key, v) => { if (RUNS.size > 60) RUNS.delete(RUNS.keys().next().value); RUNS.set(key, v); JOBS.delete(key); };
  function work(key, make, steps) { if (RUNS.has(key)) return true; if (!JOBS.has(key)) JOBS.set(key, make()); const g = JOBS.get(key); for (let i = 0; i < steps; i++) { const r = g.next(); if (r.done) { keep(key, r.value); return true; } } return false; }      // a run done in slices; the result is the same whatever the slices
  const kept = (key, make) => { work(key, make, Infinity); return RUNS.get(key); };
  /* the block on its place for a fortnight, one picture every 3 h, kept */
  function* restGen(p) { const C = colStart(), out = [Object.assign(snap(C), { C: copyCol(C) })]; for (let k = 1; k <= 14 * 8; k++) { for (let j = 0; j < 9; j++) colStep(C, PLACES[p.place].g, p.season, 1200, 0, true); out.push(Object.assign(snap(C), { C: copyCol(C) })); yield; } return out; }
  const restRun = p => kept('r' + p.place + p.season, () => restGen(p));
  function copyCol(C) { return Object.assign({}, C, { th: C.th.slice(), q: C.q.slice(), P: C.P.slice() }); }
  const blend = (a, b, u) => { const o = {}; for (const k of Object.keys(a)) if (typeof a[k] === 'number') o[k] = a[k] + (b[k] - a[k]) * u; if (a.prof) o.prof = a.prof.map((r, i) => r.map((v, j) => v + (b.prof[i][j] - v) * u)); return o; };
  function massAt(p, days = p.days) { const R = restRun(p), x = clamp(days, 0, 14) * 8, i = Math.min(R.length - 2, Math.floor(x)); return blend(R[i], R[i + 1], x - i); }
  const MASSWORDS = { same: 'Just as it was', coldDry: 'Cold and dry', coolDamp: 'Cool and damp', warmDamp: 'Warm and damp', hotDry: 'Hot and dry', mildDry: 'Mild and dry' };
  function massWord(T, Td) {
    if (Math.abs(T - START.T) < 2 && Math.abs(Td - START.Td) < 2) return 'same';
    const dry = Td < -2 || rhOf(T, Td) < 55; return dry ? (T < 5 ? 'coldDry' : T < 22 ? 'mildDry' : 'hotDry') : T < 15 ? 'coolDamp' : 'warmDamp';
  }
  const massAnswer = p => { if (!p.days) return 'same'; const a = massAt(p); return massWord(a.T, a.Td); };
  const massOptions = p => { const r = massAnswer(p), pool = ['coldDry', 'coolDamp', 'warmDamp', 'hotDry'].filter(k => k !== r), out = r === 'same' ? pool.slice(0, 3) : pool.slice(0, 2).concat(r); return ['same', ...['coldDry', 'mildDry', 'coolDamp', 'warmDamp', 'hotDry'].filter(k => out.includes(k))]; };
  const massDone = (days, p) => days >= p.days - 1e-9;

  /* the block sent on its way at p.speed km/h, from where it rested p.rested days (a fortnight if not given; p.days is not used, so that the lake rule and the snow agree): one picture each hour, kept */
  const dayOf = p => p.rested == null ? 14 : p.rested, keyOf = p => 'p' + p.path + p.season + p.speed + '_' + dayOf(p), pathRun = p => kept(keyOf(p), () => pathGen(p));
  function* pathGen(p) {
      const days = dayOf(p), path = PATHS[p.path], len = pathLen(path).total, u = p.speed / 3.6, R = restRun({ place: path.from, season: p.season }), C = copyCol(R[Math.round(clamp(days, 0, 14) * 8)].C);
      Object.assign(C, { t: 0, s: 0, cloud: 0, fell: 0, evap: 0, Qair: 0, Qsky: 0, latent: 0 }); const w0 = vapour(C), h0 = heatOf(C), dt = 600, out = [];
      let snow = 0, rain = 0, shore = 0, lakeIn = null, lakeT = null, lakeEvap = 0, lakeHeat = 0, lakeTime = 0, last = null;      // mm; shore: what falls within 150 km past water
      const put = () => out.push(Object.assign(snap(C), { h: C.t / 3600, s: C.s, elev: C.elev, surf: pathAt(path, C.s).surf, lat: pathAt(path, C.s).lat, lon: pathAt(path, C.s).lon, snow, rain, shore })); put();
      while (C.s < len - 1e-6) {
        const h = Math.min(dt, (len - C.s) / u * 1000), here = pathAt(path, C.s + u * h / 2000); C.elev = here.elev;
        if (here.surf === 'lakes' && lakeIn == null) { const a = snap(C); lakeIn = a.T; lakeT = a.T15; }
        const e0 = C.evap, H0 = C.Qair + C.latent, f = colStep(C, here.surf, p.season, h, u, false); if (here.surf === 'lakes') { lakeEvap += C.evap - e0; lakeHeat += C.Qair + C.latent - H0; lakeTime += h; }
        if (GROUND[here.surf].water) last = C.s; if (lowAir(C).T < 1) snow += f; else rain += f; if (!GROUND[here.surf].water && last != null && C.s - last < 150 && lakeIn != null) shore += f;
        C.s += u * h / 1000; if (Math.floor(C.t / 3600) > out.length - 1 || C.s >= len - 1e-6) { put(); yield; }
      }
      const e = out[out.length - 1], lake = GROUND.lakes[p.season];
      return { rec: out, len, hours: C.t / 3600, end: e, snow, rain, shore, evap: C.evap, lakeEvap, lakeW: lakeTime ? lakeHeat / lakeTime : 0, lakeIn, T15in: lakeT, gap: lakeT == null ? null : lake - lakeT,      // lakeW: W/m² of heat, plain and hidden, that the lakes give; gap: the lake minus the air 1.5 km up where it meets the water
        water: { before: w0, in: C.evap, left: vapour(C) + C.cloud, fell: C.fell }, energy: { before: h0, after: heatOf(C), in: C.Qair + C.latent } };
  }
  /* call once a frame after a setting changes, before asking for the answers: true when both runs are ready (n: slices, 6 is about 1 ms) */
  const prepare = (p, n = 6) => (!p.place || work('r' + p.place + p.season, () => restGen(p), n)) && (!p.path || (work('r' + PATHS[p.path].from + p.season, () => restGen({ place: PATHS[p.path].from, season: p.season }), n) && work(keyOf(p), () => pathGen(p), n)));
  function pathAtHour(p, h) { const R = pathRun(p).rec, i = clamp(Math.floor(h), 0, Math.max(0, R.length - 2)); if (R.length < 2) return R[0]; const u = clamp((h - R[i].h) / (R[i + 1].h - R[i].h), 0, 1); return Object.assign(blend(R[i], R[i + 1], u), { surf: R[u < 0.5 ? i : i + 1].surf }); }
  const SNOWDEPTH = 1.5;                                          // cm of snow from 1 mm of water: ratios of 8 to 20 to 1 round the Great Lakes [GL]
  /* the wind brings block after block: a day of it on the far shore, 150 km wide. mm of water and cm of snow */
  function lakeDay(p) { const R = pathRun(p); const mmh = R.shore / (150 / p.speed); return { mmh, mm: mmh * 24, cm: R.end.T < 1 || R.snow > R.rain ? mmh * 24 * SNOWDEPTH : 0 }; }
  const lakeRule = p => { const g = pathRun(p).gap; return g != null && g >= 13; };                    // the lake at least 13 °C warmer than the air 1.5 km up [MKX]
  function pathAnswer(p) { const R = pathRun(p), w = R.snow + R.rain, dep = p.path === 'lakes' ? R.shore : w; return dep < 0.5 ? 'nothing' : R.snow >= R.rain ? 'snow' : 'rain'; }
  const pathDone = (h, p) => h >= pathRun(p).hours - 1e-6;

  /* ============================================================
     HIGHS — p: { low, high hPa, lat ° (south negative), spin: true | false, lx, ly, hx, hy km }. East is +x, north +y; the map is ±1700 by ±1150 km
     ============================================================ */
  const P0 = 1013, WIDE = { low: 900, high: 1100 }, MAP = { x: 1700, y: 1150 };                        // hPa; km, where the bump has fallen to 1/e (estimate)
  const DRAG = { r: 6.2e-5, V: 30, h: 1000 }, RHO = 1.2;                                                // 1/s, tuned so that the wind over land crosses the lines at about 30° [PSU]; m/s at which rough ground begins to hold much harder (estimate); m of air that feels the ground (textbook, about 1 km)
  const fOf = p => p.spin === false ? 0 : 2 * OMEGA * Math.sin(p.lat * RAD);                           // 1/s
  const bumps = p => [[p.lx, p.ly, p.low - P0, WIDE.low], [p.hx, p.hy, p.high - P0, WIDE.high]];
  function pressureAt(p, x, y) { let P = P0; for (const [cx, cy, A, R] of bumps(p)) P += A * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (R * R)); return P; }      // hPa
  /* the first push, m/s² (from high to low): −slope of the pressure ÷ density */
  function pushAt(p, x, y) { let gx = 0, gy = 0; for (const [cx, cy, A, R] of bumps(p)) { const e = 2 * A / (R * R) * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (R * R)); gx += (x - cx) * e; gy += (y - cy) * e; } return [gx * 0.1 / RHO, gy * 0.1 / RHO]; }      // hPa/km = 0.1 Pa/m
  /* the wind in which push, turning and drag add to nothing */
  function balance(G, f) { const g2 = (G[0] * G[0] + G[1] * G[1]) / (DRAG.V * DRAG.V); let r = DRAG.r; for (let i = 0; i < 10; i++) r = 0.5 * r + 0.5 * DRAG.r * Math.sqrt(1 + g2 / (r * r + f * f)); const d = r * r + f * f; return { u: (r * G[0] + f * G[1]) / d, v: (r * G[1] - f * G[0]) / d, r }; }
  const windAt = (p, x, y) => { const w = balance(pushAt(p, x, y), fOf(p)); return { u: w.u, v: w.v, speed: Math.hypot(w.u, w.v) }; };      // m/s near the ground
  /* the three pushes on 1 kg at a point, N, for arrows: they add to nothing */
  function pushes(p, x, y) { const G = pushAt(p, x, y), f = fOf(p), w = balance(G, f); return { pressure: G, turning: [f * w.v, -f * w.u], drag: [-w.r * w.u, -w.r * w.v], wind: [w.u, w.v] }; }
  const geostrophic = (dPhPa, km, lat) => dPhPa * 100 / (km * 1000 * RHO * 2 * OMEGA * Math.sin(lat * RAD));      // m/s, no drag
  function climbAt(p, x, y) { const d = 25, a = windAt(p, x + d, y), b = windAt(p, x - d, y), c = windAt(p, x, y + d), e = windAt(p, x, y - d); return -(a.u - b.u + c.v - e.v) / (2 * d * 1000) * DRAG.h; }      // m/s at 1 km up: what flows in along the ground must go up
  const cloudOver = (p, x, y) => smooth(0.004, 0.02, climbAt(p, x, y));                                // 0…1: cloud where the air climbs more than about ½ cm/s (estimate)
  /* air crossing a ring round a centre: in along the ground, up through the lid; kg/s, equal and opposite */
  function ringFlow(p, cx, cy, R) { let q = 0; const n = 360; for (let i = 0; i < n; i++) { const a = i / n * TAU, w = windAt(p, cx + R * Math.cos(a), cy + R * Math.sin(a)); q -= w.u * Math.cos(a) + w.v * Math.sin(a); } let up = 0; const m = 40; for (let i = 0; i < m; i++) for (let j = 0; j < 48; j++) { const r = (i + 0.5) / m * R, a = j / 48 * TAU; up += climbAt(p, cx + r * Math.cos(a), cy + r * Math.sin(a)) * r * (R / m) * (TAU / 48); } return { inward: RHO * DRAG.h * q / n * TAU * R * 1000, up: RHO * up * 1e6 }; }
  /* balloons: [x km, y km, z m]. Near the ground they go with the wind and rise or sink as the air does; above 1 km only the turning part of the wind is left, and it fades upward */
  const LID = 9000, balloonsRound = (cx, cy, n = 50, R = 900) => Array.from({ length: n }, (_, i) => { const a = i * 2.399963, r = R * Math.sqrt((i + 0.5) / n); return [cx + r * Math.cos(a), cy + r * Math.sin(a), 150]; });
  function balloonVel(p, b) { const w = windAt(p, b[0], b[1]), up = climbAt(p, b[0], b[1]), low = Math.min(1, b[2] / DRAG.h); if (b[2] <= DRAG.h) return [w.u, w.v, up * low]; const G = pushAt(p, b[0], b[1]), g = Math.hypot(G[0], G[1]) || 1, side = (w.u * -G[1] + w.v * G[0]) / g, k = 1 - (b[2] - DRAG.h) / LID; return [side * -G[1] / g * k, side * G[0] / g * k, up * clamp((LID - b[2]) / 2000, 0, 1)]; }
  function balloonsStep(bs, p, hours) { const n = Math.max(1, Math.ceil(hours / 0.5)), h = hours * 3600 / n; for (let k = 0; k < n; k++) for (const b of bs) { const a = balloonVel(p, b), m = balloonVel(p, [b[0] + a[0] * h / 2000, b[1] + a[1] * h / 2000, Math.max(20, b[2] + a[2] * h / 2)]); b[0] += m[0] * h / 1000; b[1] += m[1] * h / 1000; b[2] = clamp(b[2] + m[2] * h, 20, LID); } return bs; }
  /* mean wind on a ring 450 km out: in (+) toward the centre, turn (+) against the clock, m/s */
  function swirl(p, which) { const [cx, cy] = which === 'high' ? [p.hx, p.hy] : [p.lx, p.ly]; let inn = 0, turn = 0; for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, c = Math.cos(a), s = Math.sin(a), w = windAt(p, cx + 450 * c, cy + 450 * s); inn -= (w.u * c + w.v * s) / 72; turn += (w.v * c - w.u * s) / 72; } return { inn, turn }; }
  /* the prediction speaks of one centre alone, so the other one is left out of the sum. "Hardly" is less than 1 m/s: under 90 km in a day on a map 3,400 km wide */
  const alone = (p, which) => { const w = swirl(Object.assign({}, p, which === 'high' ? { low: P0 } : { high: P0 }), which); return Math.hypot(w.inn, w.turn); };
  const highsAnswer = p => { if (alone(p, p.which || 'low') < 1) return 'hardly'; if (p.spin === false || Math.abs(p.lat) < 7.5) return 'straight'; return (p.which === 'high') === (p.lat < 0) ? 'against' : 'with'; };      // 'straight' is in for a low, out for a high
  const askOf = p => { const w = p.which || 'low', other = w === 'low' ? 'high' : 'low'; return alone(p, w) < 1 && alone(p, other) >= 1 ? other : w; };      // which centre to ask about: beside a flat one the balloons would only feel the other, and no option would be right
  const HIGHWORDS = { straight: 'Go straight in', against: 'Curl round, against the clock', with: 'Curl round, with the clock', hardly: 'Hardly move' };
  const keepApart = (p, min = 1000) => { const dx = p.hx - p.lx, dy = p.hy - p.ly, d = Math.hypot(dx, dy) || 1; return d >= min ? p : Object.assign({}, p, { hx: p.lx + (d > 1 ? dx / d : 1) * min, hy: p.ly + (d > 1 ? dy / d : 0) * min }); };
  const highsDone = hours => hours >= 24;
  const fillHours = p => { const r = DRAG.r, f = fOf(p), D = G0 * DRAG.h * r / (r * r + f * f); return Math.max((WIDE.low * 1000) ** 2 / (4 * D), WIDE.low * 1000 / Math.sqrt(G0 * 8400)) / 3600; };      // h in which a low would fill if nothing drew air away above it (sum, order of size)

  /* ============================================================
     COLD — p: { A left °C, B right °C, Td dew point of the warmer side °C, push km/h }
     x: km from the gate, right positive. Vapour makes damp warm air a little lighter still; it is left out (it never changes the winner)
     ============================================================ */
  const GATE = { H: 6000, lat: 45, wide: 300 }, F45 = 2 * OMEGA * Math.sin(45 * RAD);                  // m high; ° ; km
  const mixT = p => (p.A + p.B) / 2 + 273.15, redG = p => G0 * Math.abs(p.A - p.B) / mixT(p);          // m/s²: how much of its weight the colder air can use
  const KAPPA = 1.19968;                                           // the root of k = coth k: the resting shape on a turning Earth (worked out from two layers that keep their spin)
  const gateSpeed = p => 0.5 * Math.sqrt(redG(p) * GATE.H);        // m/s: the nose of such a current, ½√(g′H) (Benjamin 1968, in [R11]); real ones lose only a few percent [SDL]
  const gateReach = p => KAPPA * Math.sqrt(redG(p) * GATE.H / 2) / F45 / 1000;      // km from the gate where the turning Earth holds the nose
  const gateStop = () => Math.PI / 2 * KAPPA * Math.SQRT2 / F45 / 3600;             // h until it stops: the same for every pair of airs, 7.2 h at 45°
  const gateNose = (p, h) => p.A === p.B ? 0 : gateReach(p) * Math.sin(Math.PI / 2 * clamp(h / gateStop(), 0, 1));      // km; starts at gateSpeed, rests at gateReach; the easing between them is a quarter of a sine (estimate)
  /* shape: a flat step at half height with a blunt nose at first (Benjamin), the leaning resting surface at the end */
  const shapeOf = (s, w) => { const a = Math.abs(s), k = Math.exp(KAPPA * a), n = (k - 1 / k) / 3.0177; return Math.sign(s) * (w * n + (1 - w) * a ** 7); };      // 3.0177 = 2 sinh k
  function coldDepth(p, x, h) {                                    // m of the colder air under a point x km from the gate, h hours after it opened
    if (p.A === p.B) return x < 0 ? GATE.H : 0;
    const X = p.A < p.B ? x : -x, a = gateNose(p, h); if (a < 1e-9) return X < 0 ? GATE.H : 0; const s = X / a;
    return s >= 1 ? 0 : s <= -1 ? GATE.H : GATE.H / 2 * (1 - shapeOf(s, (a / gateReach(p)) ** 2));
  }
  /* the air that mixes: a layer grows until its slip is too weak to stir it, g′d = ¼(slip)² (Miles–Howard, textbook). m thick at its thickest */
  function mixEdge(p, h) { if (p.A === p.B || h <= 0) return 0; const c = Math.cos(Math.PI / 2 * clamp(h / gateStop(), 0, 1)), u = 2 * gateSpeed(p) * c, w = 1 - c * c, v = w * redG(p) * GATE.H / (2 * gateReach(p) * 1000) * KAPPA / Math.sinh(KAPPA) / F45; return 0.25 * (u * u + v * v) / redG(p); }
  const mixShare = (p, h) => p.A === p.B ? 0 : gateNose(p, h) * mixEdge(p, h) / (gateReach(p) * GATE.H);      // of all the air within the final reach, both sides
  const volAhead = (s, a, w) => GATE.H * a / 2 * (1 - s - w * (Math.cosh(KAPPA) - Math.cosh(KAPPA * s)) / (KAPPA * Math.sinh(KAPPA)) - (1 - w) * (1 - s ** 8) / 8);      // m² of colder air beyond s = x/a (a in m)
  /* per metre of front ÷ density, m⁴/s²: weight let down; motion along the ground; motion along the front, given by the turning Earth; the rest went to whirls and heat */
  function gateEnergy(p, h) {
    if (p.A === p.B) return { down: 0, across: 0, along: 0, whirls: 0 };
    const n = 600, a = gateNose(p, h) * 1000, H = GATE.H, g = redG(p), R = gateReach(p) * 1000, w = (a / R) ** 2, up = gateSpeed(p) * Math.sqrt(Math.max(0, 1 - w)), dx = 2 * a / n, da = a * 1e-4; let down = H * H * a, across = 0, along = 0;
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) / n * 2 - 1, x = s * a, d = H / 2 * (1 - shapeOf(s, w)), V = volAhead(s, a, w); down -= d * d * dx;
      const Q = (volAhead(x / (a + da), a + da, ((a + da) / R) ** 2) - volAhead(x / (a - da), a - da, ((a - da) / R) ** 2)) / (2 * da) * up; across += 0.5 * Q * Q * H / (d * (H - d)) * dx;
      along += F45 * F45 * d * (x + V / H) ** 2 * dx;                                                    // both layers: the mirror half is equal
    }
    down *= g / 2; return { down, across, along, whirls: down - across - along };
  }
  const coldAnswer = p => Math.abs(p.A - p.B) < 0.5 ? 'stay' : p.A < p.B ? 'under' : 'over';             // what the air on the left does. Even 1 °C is enough to slide
  const gateDone = (p, h) => h >= (p.A === p.B ? 1 : 0.9 * gateStop());                                 // equal airs: an hour of nothing is the result

  /* the front pushed along, after the gate: d = km behind the nose (minus: ahead of it, over the warm air) */
  const COLDBAND = { w: 45, ahead: 10 };                          // km: the band of cloud and rain, 10 of them ahead of the nose (estimate)
  const sidesOf = p => ({ Tc: Math.min(p.A, p.B), Tw: Math.max(p.A, p.B), Td: Math.min(p.Td, Math.max(p.A, p.B)), dir: p.A <= p.B ? 1 : -1 });      // dir: +1 when the colder air is on the left and moves right
  const frontDepth = (p, d) => p.A === p.B || d <= 0 ? 0 : d >= 2 * gateReach(p) ? GATE.H : GATE.H / 2 * (1 - shapeOf(1 - d / gateReach(p), 1));      // m of cold air
  const frontX = (p, start, t) => p.A === p.B ? 0 : sidesOf(p).dir * (start + p.push * t);               // km: start = gateNose when the pushing began
  /* a parcel of the warm air lifted by the wedge: cloud base, cloud top, and its path. The air round it cools 7 °C per km up to 11 km (estimate for a stormy day; the standard is 6.5) */
  const AROUND = { lapse: 0.007, top: 11000 }, LIFT = 3000;       // m the wedge can lift it: half the gate
  const airRound = (Tw, z) => Tw - AROUND.lapse * Math.min(z, AROUND.top);
  function parcel(Tw, Td) { return kept('c' + Tw + '_' + Td, function* () {
    const base = LCL(Tw, Td), dz = 50, path = [[0, Tw]]; let T = Tw, free = null, top = base, z = 0;
    if (base <= LIFT) for (; z < 16000; z += dz) { T -= dz * (z < base ? GAMMA : moistLapse(T, pAt(z))); const warm = T > airRound(Tw, z + dz); if (z >= base) { if (warm && free == null && z + dz <= LIFT) free = z + dz; if (free == null ? z + dz > LIFT : !warm) break; top = z + dz; } path.push([z + dz, T]); }
    return { base, top, free, path, Ttop: path[path.length - 1][1] };
  }); }
  const RAINS = { moist: 1000, share: 0.7 };                       // m of damp air near the ground that is lifted, and the share of its lost vapour that reaches the ground (estimates)
  function stormOf(p) {
    if (p.A === p.B) return { cloud: false, base: null, top: null, storm: false, mm: 0, rate: 0, hours: 0, snow: false };
    const { Tw, Td } = sidesOf(p), c = parcel(Tw, Td), cloud = c.base <= LIFT && c.top > c.base, deep = c.top - c.base;
    const lost = cloud ? Math.max(0, qOf(es(Td), 101325) - qOf(esat(c.Ttop), pAt(c.top))) : 0, mm = RHO * RAINS.moist * lost * RAINS.share * smooth(1000, 4000, deep), hours = COLDBAND.w / p.push;
    return { cloud, base: c.base, top: cloud ? c.top : null, Ttop: c.Ttop, storm: cloud && c.top > 7000 && c.Ttop < -20, mm, rate: mm / hours, hours, snow: Tw < 2 };      // storm: tall, and ice at its top, so lightning (estimate of the limits). mm does not depend on the speed: a faster front rains harder for less time
  }
  const band = (d, a, b, e) => smooth(a - e / 2, a + e / 2, d) * (1 - smooth(b - e / 2, b + e / 2, d));      // 0…1 between a and b, edges e wide; its area is exactly b − a
  /* a town `far` km ahead of the nose when the pushing starts, t hours later */
  function coldTown(p, far, t) {
    const { Tc, Tw, Td, dir } = sidesOf(p), d = p.A === p.B ? -1e4 : p.push * t - far, s = stormOf(p), k = d <= 0 ? 0 : 1 - Math.exp(-d / 12), v = p.push / 3.6;      // the edge is about 12 km thick at the ground (estimate)
    const P = 1008 + 5 * (1 - Math.exp(Math.min(0, d) / 300)) + (p.A === p.B ? 0 : 0.48 * density(Tc) * redG(p) * frontDepth(p, d) / 100);      // hPa: a trough of 5 hPa ahead (estimate); 0.48 of the weight of the wedge shows at the ground (sum for the resting shape)
    const gust = d < 0 ? 0 : 0.6 * v * Math.exp(-d / 40), toward = d < 0 ? 1 : 0.6 * v + gust, along = d < 0 ? 6 : 6 * Math.exp(-d / 30);      // m/s (estimates)
    return { d, T: Tw + (Tc - Tw) * k, Td: Td + (Math.min(Td, Tc - 4) - Td) * k, P, u: dir * toward, along, wind: Math.hypot(toward, along), rain: s.rate * band(d, -COLDBAND.ahead, COLDBAND.w - COLDBAND.ahead, 8), passed: d >= 0 };
  }
  const passHour = (p, far) => p.A === p.B ? null : far / p.push, coldDone = (p, far, t) => t >= (p.A === p.B ? 6 : (far + COLDBAND.w) / p.push);

  /* ============================================================
     WARM — p: { far km from the blanket to the front now, hour h from now, speed km/h, T, Td °C of the warm air }
     ============================================================ */
  const RAMP = { near: 300, bend: 1200, lid: 9.03, reach: 1300 }, WARM = { drop: 12, rain: 500, lift: 7, moist: 3000, high: 6, veil: 8, low: 2 };      // the ramp is 1:300 near the ground [S12][PSU]; it steepens so that streaks reach 1,300 km ahead and the veil starts near 1,000 (700 to 1,000 miles; about 600 [TPB]); rain as far as about 300 miles ahead [TPB]; °C between the two airs (estimate); the warm air overtakes the ramp at 7 m/s and 3 km of it is damp (estimates, giving the "several centimetres per second" of [PSU]); km where cloud names change (WMO: low under 2, high above about 6)
  const rampKm = d => d <= 0 ? 0 : d / RAMP.near * (1 + d / RAMP.bend);                                  // km of cold air under the ramp, d km ahead of the front
  const rampBack = z => RAMP.bend / 2 * (Math.sqrt(1 + 4 * z * RAMP.near / RAMP.bend) - 1);              // the distance at which the ramp is z km high
  const dampOf = p => 1 - smooth(1000, 2000, LCL(p.T, Math.min(p.T, p.Td)));                             // 0: too dry to rain. The change runs from 1 to 2 km of cloud base (estimate)
  const warmRate = p => 3600 * RHO * WARM.moist * RAINS.share * WARM.lift * qOf(es(Math.min(p.T, p.Td)), 101325) / (WARM.rain * 1000) * dampOf(p);      // mm/h in the band: the vapour carried up the ramp each hour, spread over it
  const CLOUDS = { cirrus: 'thin white streaks', cirrostratus: 'a thin white veil', altostratus: 'a grey sheet', nimbostratus: 'a low, dark, rainy layer', stratocumulus: 'broken low cloud', none: 'clear sky' };
  function skyAt(p, d) {                                           // overhead, d km ahead of the front (minus: behind it)
    const lcl = LCL(p.T, Math.min(p.T, p.Td)) / 1000, damp = dampOf(p), z = rampKm(d); let kind = 'none', base = null;
    if (d <= 0) { if (damp > 0.01) { kind = 'stratocumulus'; base = Math.max(0.3, lcl); } }
    else if (d <= RAMP.reach && (z >= lcl || damp > 0.01)) { base = Math.max(z, lcl, 0.2); kind = base >= WARM.veil ? 'cirrus' : base >= WARM.high ? 'cirrostratus' : damp > 0.01 && d <= WARM.rain ? 'nimbostratus' : 'altostratus'; }
    const rain = d > WARM.rain ? 0 : warmRate(p) * smooth(WARM.rain, WARM.rain - 40, d) * smooth(-10, 10, d);
    return { kind, base, cover: kind === 'none' ? 0 : kind === 'cirrus' ? 0.3 : kind === 'stratocumulus' ? 0.4 : (kind === 'cirrostratus' ? 0.8 : 1) * (damp > 0.01 ? 1 : 0.5), rain: rain < 0.01 ? 0 : rain, halo: kind === 'cirrostratus' };      // km; share of the sky; mm/h; a ring 22° round the Sun or Moon
  }
  const sunHigh = hour => 45 * Math.sin((hour - 6) / 12 * Math.PI);                                      // ° above the horizon by the clock: 45° N at an equinox, about
  const NOW = 8;                                                    // the clock at hour 0: 8 in the morning
  function warmTown(p, hour = p.hour) {
    const d = p.far - p.speed * hour, s = skyAt(p, d), clock = (NOW + hour) % 24, k = smooth(40, -20, d), Tc = p.T - WARM.drop, g = G0 * WARM.drop / (p.T + 267);
    return Object.assign(s, { d, clock, sun: sunHigh(clock), T: Tc + WARM.drop * k, Td: Math.min(Tc - 3, Math.min(p.T, p.Td) - 4) * (1 - k) + Math.min(p.T, p.Td) * k, P: 1006 + 0.48 * RHO * g * 10 * Math.min(rampKm(d), RAMP.lid), snow: Tc < 0 && d > 0, dir: 140 + 70 * k, wind: 5 + 3 * Math.exp(-Math.abs(d) / 150), passed: d <= 0 });      // hPa: the cold air overhead grows thinner, so the needle falls until the front is here [FAA]; wind from the south-east, then south-west [FAA]; m/s (estimate)
  }
  const hourAt = (p, d) => (p.far - d) / p.speed;                   // the hour at which the front is d km away; below 0: before now
  function warmEvents(p) { const lcl = LCL(p.T, Math.min(p.T, p.Td)) / 1000, wet = warmRate(p) >= 0.1; return { streaks: hourAt(p, RAMP.reach), veil: lcl < WARM.veil ? hourAt(p, rampBack(WARM.veil)) : null, sheet: lcl < WARM.high ? hourAt(p, rampBack(WARM.high)) : null, rain: wet ? hourAt(p, WARM.rain) : null, front: hourAt(p, 0), rainHours: wet ? WARM.rain / p.speed : 0, mm: wet ? warmRate(p) * (WARM.rain - 20) / p.speed : 0 }; }      // the veil carries the ring of light
  const warmAnswer = p => warmRate(p) >= 0.1 ? 'before' : 'none';    // rain a gauge can read. In this model it never starts at the front or behind it
  const warmDone = (hour, p) => hour >= Math.min(72, Math.max(6, hourAt(p, -50)));

  /* ============================================================
     OCCLUDED — p: { vc, vw km/h, gap km }. The cold front starts at x = 0, the warm front at x = gap
     ============================================================ */
  const LENS = { c: 100, w: 200, top0: 6, lid: 11, most: 5, h: 48 }, OCCTD = 12;                         // km along for each km up behind the cold front [S12] and ahead of the warm one (between 1:300 near the ground and steeper above); km; dew point of the warm air °C
  const warmArea = p => p.gap * LENS.top0 + (LENS.c + LENS.w) / 2 * LENS.top0 ** 2;                      // km² of warm air in the side view: kept for ever
  const meetHour = p => p.vc > p.vw ? p.gap / (p.vc - p.vw) : null, meetX = p => p.vc > p.vw ? p.vc * meetHour(p) : null;
  function warmStrip(p, t) {
    const k0 = LENS.c + LENS.w, A = warmArea(p), g = p.gap - (p.vc - p.vw) * t, tm = meetHour(p);
    if (g > 0) { const top = (-g + Math.sqrt(g * g + 2 * k0 * A)) / k0; return { lifted: false, width: g, xc: p.vc * t, xw: p.gap + p.vw * t, base: 0, top, k: k0, area: A }; }
    const base = LENS.most * (1 - Math.exp(g / k0 / LENS.most)), top = Math.min(LENS.lid, base + Math.sqrt(2 * A / k0)), x = meetX(p) + (p.vc + p.vw) / 2 * (t - tm); return { lifted: true, width: 0, xc: x, xw: x, base, top, k: 2 * A / (top - base) ** 2, area: A };      // the closed front goes on at the mean of the two speeds (estimate); under the lid (11 km) the lens can only spread
  }
  function lensEdges(s, z) { if (z < s.base || z > s.top) return null; const u = (z - s.base) * s.k / (LENS.c + LENS.w); return [s.xc - LENS.c * u, s.xw + LENS.w * u]; }      // km: left and right side of the warm air at height z km
  function occRain(p, x, t) {                                      // mm/h over a town at x
    const s = warmStrip(p, t), q = qOf(es(OCCTD), 101325), old = s.lifted ? Math.exp(-(t - meetHour(p)) / 24) : 1, w = 3600 * RHO * WARM.moist * RAINS.share * WARM.lift * q / (WARM.rain * 1000), v = s.lifted ? (p.vc + p.vw) / 2 : p.vc;
    return old * (w * smooth(WARM.rain, WARM.rain - 40, x - s.xw) * smooth(-10, 10, x - s.xw) + RHO * RAINS.moist * RAINS.share * q * v / COLDBAND.w * band(s.xc - x, -COLDBAND.ahead, COLDBAND.w - COLDBAND.ahead, 8));      // the lifted air has no new supply from the ground: its rain fades over about a day (estimate)
  }
  function occMm(p, x, t) { let s = 0; const n = Math.max(1, Math.ceil(t * 4)), h = t / n; for (let i = 0; i < n; i++) s += occRain(p, x, (i + 0.5) * h) * h; return s; }      // mm fallen by hour t
  const occAnswer = p => { const gain = (p.vc - p.vw) * LENS.h; return gain >= p.gap ? 'lifted' : gain > 0 ? 'narrower' : 'wide'; };
  const occDone = t => t >= LENS.h;

  /* ============================================================
     TRACK — p: { front 1 | 2 | 3, strength °C, visit: any whole number }. Stations and town D on a plain, x km east, y km north; hour 0 is 6 in the evening
     ============================================================ */
  const HIDDEN = { 1: { v: 40, slant: 12, start: 5, rain: -5 }, 2: { v: 28, slant: -18, start: 2, rain: -80 }, 3: { v: 56, slant: 25, start: 10, rain: 25 } };      // km/h; ° of lean on the map; the hour it crosses x = 0; km from the edge to the middle of the rain (minus: ahead). Invented, inside the usual 25–60 km/h
  const TOWN = { x: 1100, y: 0 }, TRACKH = 48, dice = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };      // −1…1, the same for the same visit
  const hiddenOf = p => { const f = HIDDEN[p.front], n = p.visit || 0, j = k => n ? dice(n + 10 * p.front, k) : 0; return { v: f.v + 3 * j(1), slant: f.slant + 5 * j(2), start: f.start + 1.5 * j(3), rain: f.rain }; };
  function passes(p, x, y = 0) { if (p.strength <= 0) return null; const f = hiddenOf(p); return f.start + (x + y * Math.tan(f.slant * RAD)) / f.v; }      // h: when the edge crosses a point
  function record(p, x, t, y = 0) {
    const f = hiddenOf(p), k = Math.max(0, p.strength), d = k ? (t - passes(p, x, y)) * f.v : -1e4, past = d <= 0 ? 0 : 1 - Math.exp(-d / 12), deep = 6 * Math.sqrt(k / 10), day = 1.5 * Math.cos((t + 3) / 24 * TAU);      // km behind the edge; hPa of the trough: 6 at 10 °C (estimate); °C of day and night, warmest at 3 pm
    const veer = d <= 0 ? 0 : 1 - Math.exp(-d / 8), m = Math.min(1, k / 10);
    return { P: 1012 - deep * Math.exp(-Math.pow(d / (d < 0 ? 180 : 110), 2)) + 0.5 * k * smooth(0, 500, d), T: 18 + day - k * past, Td: 13 - k * past, dir: 200 + 100 * m * veer, wind: 4 + 7 * m * Math.exp(-Math.pow(d / 50, 2)), rain: 8 * m * Math.exp(-Math.pow((d + f.rain) / 20, 2)) < 0.05 ? 0 : 8 * m * Math.exp(-Math.pow((d + f.rain) / 20, 2)), passed: d >= 0 };
  }
  /* the first hour at which an instrument has moved for sure, day and night taken off: 0.5 hPa, 0.5 °C */
  function firstWord(p, x, y = 0) { if (p.strength <= 0) return null; let P = null, T = null; const t0 = passes(p, x, y); for (let t = t0 - 24; t < t0 + 6 && (P == null || T == null); t += 0.05) { const r = record(p, x, t, y); if (P == null && r.P < 1011.5) P = t - t0; if (T == null && r.T < 18 + 1.5 * Math.cos((t + 3) / 24 * TAU) - 0.5) T = t - t0; } return { barometer: P, thermometer: T }; }      // h, minus: before the edge
  const trackAnswer = p => p.strength <= 0 ? 'nothing' : 'barometer';
  const arrivalD = p => passes(p, TOWN.x, TOWN.y);
  /* flags: [[x km, hour], …]: the straight line that fits best */
  function speedFrom(flags) { const n = flags.length; if (n < 2) return null; let mx = 0, mt = 0; flags.forEach(a => { mx += a[0] / n; mt += a[1] / n; }); let sxx = 0, sxt = 0; flags.forEach(a => { sxx += (a[0] - mx) ** 2; sxt += (a[0] - mx) * (a[1] - mt); }); if (sxx < 1 || sxt <= 0) return null; const slow = sxt / sxx; return { v: 1 / slow, D: mt + slow * (TOWN.x - mx) }; }      // km/h, and the hour it gives for D
  /* how far off the hour for D may be if each flag is 15 minutes out */
  function fairError(xs, flag = 0.25) { const n = xs.length; if (n < 2) return null; const m = xs.reduce((a, b) => a + b, 0) / n, sxx = xs.reduce((a, b) => a + (b - m) ** 2, 0); return sxx < 1 ? null : flag * Math.sqrt(1 / n + (TOWN.x - m) ** 2 / sxx); }
  /* the siren: minutes early (+) or late (−). On time: from 2 hours before to 10 minutes after */
  function sirenScore(p, hour) { const a = arrivalD(p); if (a == null) return { verdict: hour == null ? 'right' : 'false', minutes: null, arrival: null }; if (hour == null) return { verdict: 'none', minutes: null, arrival: a }; const m = Math.round((a - hour) * 60); return { verdict: m > 120 ? 'early' : m >= -10 ? 'ontime' : 'late', minutes: m, arrival: a }; }
  const trackDone = (p, t, siren) => siren != null || t >= TRACKH;

  /* ============================================================
     THE LAB — set-ups, the clock
     ============================================================ */
  const SETUPS = [
    { value: 'masses', label: 'What will this air turn into?', teaches: ['D4.1'] },
    { value: 'highs', label: 'Let go of fifty balloons', teaches: ['D4.2'] },
    { value: 'cold', label: 'What if two airs meet?', teaches: ['D4.3'] },
    { value: 'warm', label: 'What will the sky do first?', teaches: ['D4.4'] },
    { value: 'occluded', label: 'What if one front catches another?', teaches: ['D4.5'] },
    { value: 'track', label: 'Can you warn the town?', teaches: ['D4.6'] }
  ];
  const BASE = {
    setup: 'masses', job: 'rest', place: 'canada', season: 'winter', days: 7, path: 'lakes', speed: 36,
    low: 989, high: 1031, lat: 45, spin: true, which: 'low', lx: -700, ly: 0, hx: 800, hy: 0,
    A: 4, B: 26, Td: 20, push: 45,
    far: 1300, hour: 6, vf: 25, T: 16, dew: 13,
    vc: 45, vw: 25, gap: 300,
    front: 1, strength: 10, visit: 0, sa: 200, sb: 500, sc: 800
  };
  const preset = o => Object.assign({}, BASE, o);
  const DAYS_S = 1 / 1.5, PATH_H = 5, pathRate = p => Math.max(PATH_H, Math.round(pathRun(massP(p)).hours / 22));                               // days of rest in each second; hours of travel in each second
  const massP = p => p.job === 'rest' ? { place: p.place, season: p.season, days: p.days } : { place: PATHS[p.path].from, season: p.season, days: 14, path: p.path, speed: p.speed };
  function setup(S) {
    const p = S.p;
    if (!S.cam || S.camFor !== p.setup) { const H = { masses: [-1.57, 0.62], highs: [-1.57, 0.70], cold: [-1.57, 0.16], warm: [-1.57, -0.33], occluded: [-1.57, 0.16], track: [-1.57, 0.55] }[p.setup]; S.cam = Camera({ theta: H[0], phi: H[1], dist: 3, target: [0, 0, 0.3], fov: p.setup === 'warm' ? 1.12 : 0.72 }); S.cam.minDist = 0.3; S.cam.maxDist = 40; S.camFor = p.setup; }
    if (p.setup === 'masses' && window0().EARTH && !window0().EARTH.ready()) window0().EARTH.load();
    S.held = null; S.ta = 0; S.fin = null; S.kept = null; S.grip = null; S.hist = [];
    S.day = 0; S.trip = 0; balloonsNew(S); S.gh = 0; S.pd = 0; S.pt = 0; S.wh = 0; S.scrub = false; S.oh = 0; S.th = TH0; S.rv = 0; S.flags = [null, null, null]; S.sirenAt = null; S.siren = null; S.pad = []; S.hmax = 48; S.globe = 0; S.basket = [350, -350];
    spread(p);
  }
  /* the three stations in order, at least 200 km apart; `moved` keeps its place and the others give way */
  function spread(p, moved) { const r = v => Math.round(v / 50) * 50; p.sa = clamp(r(p.sa), 0, 500); p.sb = clamp(r(p.sb), 200, 700); p.sc = clamp(r(p.sc), 400, 900); if (moved === 'sc') { p.sb = Math.min(p.sb, p.sc - 200); p.sa = Math.min(p.sa, p.sb - 200); } else if (moved === 'sb') { p.sa = Math.min(p.sa, p.sb - 200); p.sc = Math.max(p.sc, p.sb + 200); } else { p.sb = Math.max(p.sb, p.sa + 200); p.sc = Math.max(p.sc, p.sb + 200); } return p; }
  const window0 = () => (typeof window === 'undefined' ? {} : window);
  function step(S, dt) { advance(S, dt); if (S.ta > 0) PREDICT[S.p.setup].done(S); }
  function advance(S, dt) {
    const p = S.p; S.ta += dt;
    if (p.setup === 'masses') { prepare(massP(p), Infinity); if (p.job === 'rest') S.day = Math.min(p.days, S.day + dt * DAYS_S); else S.trip = Math.min(pathRun(massP(p)).hours, S.trip + dt * pathRate(p)); }
    else if (p.setup === 'highs') highsStep(S, dt);
    else if (p.setup === 'cold') S.gh = Math.min(gateStop(), S.gh + dt * GATE_S), S.hist.push([S.gh, gateNose(p, S.gh)]);
    else if (p.setup === 'track') trackStep(S, dt);
    else if (p.setup === 'occluded') S.oh = Math.min(LENS.h, S.oh + dt * 2);
    else if (p.setup === 'warm') { if (!S.scrub) S.wh = Math.min(hoursMax(WP(p)), S.wh + dt * rate4(WP(p))); }
  }

  /* ---------------- words and numbers ---------------- */
  /* turn a flat thing (its face along −y) so that it looks at the student from wherever they stand */
  function faceCam(s, o) { const a = s.cam.theta, b = s.cam.phi, C = Math.cos, N = Math.sin; const M = o._m || (o._m = o.matrix.clone()); M.set(-N(a), -C(b) * C(a), -N(b) * C(a), 0, C(a), -C(b) * N(a), -N(b) * N(a), 0, 0, -N(b), C(b), 0, 0, 0, 0, 1); o.quaternion.setFromRotationMatrix(M); }
  const tall = g => g.w < 640 && g.w < 1.3 * g.h;
  const fmtN = (v, d) => (+v).toLocaleString('en', { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 });
  const T0s = v => { const s = Math.abs(v).toFixed(0); return (v < 0 && s !== '0' ? '−' : '') + s; }, T1 = v => { const s = Math.abs(v).toFixed(1); return (v < 0 && s !== '0.0' ? '−' : '') + s; };
  const hsh = (i, k) => window.A3_6D.hash(i, k, 419), tri = f => { f = ((f % 2) + 2) % 2; return f < 1 ? f : 2 - f; };
  /* the colour of air by its temperature, for the block and the sections: deep blue at −25 °C, pale at 10, red at 35 */
  const AIRC = [[-25, [52, 92, 196]], [-8, [92, 160, 232]], [8, [150, 198, 242]], [15, [226, 226, 200]], [20, [250, 204, 122]], [28, [240, 146, 84]], [38, [214, 72, 52]]];
  function airColour(T) { for (let i = 1; i < AIRC.length; i++) if (T <= AIRC[i][0] || i === AIRC.length - 1) { const a = AIRC[i - 1], b = AIRC[i], u = clamp((T - a[0]) / (b[0] - a[0]), 0, 1); return [0, 1, 2].map(k => a[1][k] + (b[1][k] - a[1][k]) * u); } }

  /* ============================================================
     1 · A BLOCK OF AIR ON THE MAP — 1 unit = 1,000 km; heights of land 40 times, of air 220 times too tall
     ============================================================ */
  const KM = 0.1112, LAT0 = 40, LON0 = -101, MX = Math.cos(42 * RAD), MAPW = 7.9, MAPD = 5.9;
  const mapXY = (lat, lon) => [(lon - LON0) * KM * MX, (lat - LAT0) * KM], unmap = (x, y) => [y / KM + LAT0, x / (KM * MX) + LON0];
  /* the great ranges as ridges: from, to, height km, half-width in units */
  const RANGES = [[[61, -138], [52, -121], 2.4, 0.26], [[52, -118], [44, -111], 2.4, 0.24], [[44, -110], [36, -106], 2.8, 0.26], [[36, -106], [24, -104], 2.0, 0.30], [[49, -121.5], [40, -121.5], 1.7, 0.10], [[40, -120.8], [36, -118.3], 2.8, 0.09], [[34, -84.5], [44, -72], 0.9, 0.16], [[30, -107], [20, -100], 2.2, 0.28], [[62, -148], [60, -140], 3.2, 0.22]];
  const RIDGES = RANGES.map(([a, b, h, w]) => [mapXY(...a), mapXY(...b), h, w]);
  function reliefKm(x, y) { let z = 0; RIDGES.forEach(([a, b, h, w]) => { const dx = b[0] - a[0], dy = b[1] - a[1], u = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1), d = Math.hypot(x - a[0] - u * dx, y - a[1] - u * dy) / w; z = Math.max(z, h * Math.exp(-d * d)); }); return z; }
  const BLOCK = { w: 1.1, h: 0.88 };                                 // 1,100 km a side; 4 km of air, drawn 220 times too tall
  /* the shores of the five Great Lakes, about, by hand from the map: latitude, longitude */
  const LAKES = ['46.7,-92 47.3,-91.2 48,-89.4 48.7,-88.3 48.8,-87 48.6,-86.2 47.9,-85 47.3,-84.7 46.6,-84.7 46.5,-85.2 46.7,-86.2 46.5,-87.3 46.9,-88.2 47.45,-87.9 47.2,-88.6 46.8,-89.8 46.7,-90.8', '45.9,-85 46.05,-85.6 45.9,-86.5 45.3,-87.3 44.6,-87.5 43.7,-87.7 42.9,-87.8 42.1,-87.6 41.65,-87.2 41.8,-86.7 42.6,-86.25 43.5,-86.5 44.3,-86.25 44.9,-86.05 45.4,-85.2', '46,-84.5 46.2,-83.5 45.9,-81.6 45.9,-80.8 45.3,-80.2 44.7,-80 44.5,-80.6 45.2,-81.5 44.4,-81.6 43.7,-81.75 43.05,-82.35 43.9,-82.7 44.05,-83 43.7,-83.8 44.1,-83.5 44.9,-83.3 45.3,-83.5 45.7,-84.4', '41.7,-83.4 42,-83.1 42,-82.5 42.3,-81.8 42.65,-81 42.8,-80 42.9,-79 42.6,-79.2 42.15,-80.1 41.75,-81.3 41.5,-82 41.45,-82.7', '43.3,-79.8 43.65,-79.3 43.95,-78 44.1,-76.8 44.1,-76.3 43.55,-76.2 43.3,-77 43.35,-78.5 43.25,-79.4'].map(t => t.split(' ').map(q => mapXY(...q.split(',').map(Number))));
  const inLake = (x, y) => { if (x < 0.6 || x > 2.2 || y < 0.1 || y > 1.05) return 0; for (const P of LAKES) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } if (c) return 1; } return 0; };
  function blockAt(S) { if (S.p.job === 'send') { const q = pathAt(PATHS[S.p.path], S.trip * S.p.speed); return mapXY(q.lat, q.lon); } if (S.grip === 'block' && S.bxy) return S.bxy; return mapXY(...PLACES[S.p.place].at); }
  const airNow = S => { const m = massP(S.p); if (!prepare(m, 24)) return null; return S.p.job === 'send' ? pathAtHour(m, S.trip) : massAt(m, S.day); };
  function sentWord(p) { const m = massP(p), R = pathRun(m), a = pathAnswer(m), l = lakeDay(m); return p.path === 'lakes' ? (a === 'snow' ? 'Snow on the far shore: ' + l.cm.toFixed(0) + ' cm in a day' : a === 'rain' ? 'Rain on the far shore: ' + l.mm.toFixed(0) + ' mm in a day' : 'Nothing falls on the far shore') : a === 'nothing' ? 'It arrived at ' + T0s(R.end.T) + ' °C, and hardly a drop fell' : (a === 'snow' ? 'Snow' : 'Rain') + ' fell on the way. It arrived at ' + T0s(R.end.T) + ' °C'; }
  function drawMasses(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_6D, nar = tall(g), E = window.EARTH, ready = !!(E && E.ready()), told = !!S.fin, going = S.ta > 0, air = airNow(S), send = p.job === 'send', near2 = send && p.path === 'lakes', q0 = near2 ? 0.50 : 1, ox = near2 ? (nar ? 1.55 : 1.62) : 0, oy = near2 ? 0.98 : 0;       // the lake run is looked at from half as far away
    const sc = G.scene(S, 'map' + p.season + nar + ready + send + (send ? p.path : ''), K => {
      const T = K.T; A.backdrop(K, { top: '#C9D9E4', mid: '#7FA3BF', low: '#34526B' }); const win = p.season === 'winter';
      const land = A.land(K, { w: MAPW, d: MAPD, nx: near2 ? 420 : 260, ny: near2 ? 320 : 200, base: -0.34, h: (u, v) => { const x = (u - 0.5) * MAPW, y = (v - 0.5) * MAPD, r = reliefKm(x, y); return r * 0.055 * (0.55 + 0.9 * A.ridge(u * 26, v * 20, 4, 8)) + (ready && E.landAt(...unmap(x, y)) && inLake(x, y) <= 0 ? 0.006 : -0.012); },
        tint: (u, v, z, s, n) => { const x = (u - 0.5) * MAPW, y = (v - 0.5) * MAPD, [la, lo] = unmap(x, y), dry = ready && E.landAt(la, lo) && inLake(x, y) <= 0, k = 0.90 + 0.18 * n; let c; if (!dry) { c = A.mix3([18, 58, 92], [34, 92, 128], A.fbm(u * 12, v * 9, 3, 4)); if (win) c = A.mix3(c, [210, 223, 232], A.smooth(0, 2.5, la - (lo > -97 && lo < -76 ? 50 : lo >= -76 ? 58 : 66) + 9 * (A.fbm(u * 14, v * 11, 4, 33) - 0.5))); } else { c = E.colourAt(la, lo); c = [c[0] * 1.12 + 10, c[1] * 1.12 + 10, c[2] * 1.05 + 6]; const cold = la - 41 + 7 * reliefKm(x, y) + 7 * (A.fbm(u * 18, v * 14, 4, 21) - 0.5); if (win) c = A.mix3(c, [236, 242, 248], 0.93 * A.smooth(0, 6, cold)); else c = A.mix3(c, [236, 242, 248], 0.8 * A.smooth(24, 32, cold)); } return [c[0] * k, c[1] * k, c[2] * k]; },
        cut: { s: A.strata({ s: 0.05, len: 8 }), e: A.strata({ s: 0.05, len: 6 }), w: A.strata({ s: 0.05, len: 6 }) }, px: near2 ? 2800 : 1800, grain: 24, bump: 0.8 });
      // the block: four faint walls, its near side cut open to show the forty layers and the particles in them
      const bk = K.group(), W = BLOCK.w, H = BLOCK.h, wall = { color: '#FFFFFF', transparent: true, opacity: 0.10, depthWrite: false, side: T.DoubleSide, roughness: 1 }, edge = K.group({ in: bk }); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => K.cyl(0.006, H, 'glow', { in: edge, at: [a * W / 2, b * W / 2, 0], cast: false, m: { color: '#FFFFFF' } })); [0, H].forEach(z => [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].forEach(q => K.rod([q[0] * W / 2, q[1] * W / 2, z], [q[2] * W / 2, q[3] * W / 2, z], 0.006, 'glow', { in: edge, cast: false, m: { color: '#FFFFFF' } })));
      const col = K.field(1, 40, 1, 1, { in: bk, at: [0, W / 2 - 0.002, H / 2], rot: [Math.PI / 2, 0, 0], order: 4 }), sideW = K.field(1, 40, 1, 1, { in: bk, at: [-W / 2 + 0.002, 0, H / 2], rot: [Math.PI / 2, Math.PI / 2, 0], order: 4 }), sideE = K.field(1, 40, 1, 1, { in: bk, at: [W / 2 - 0.002, 0, H / 2], rot: [Math.PI / 2, Math.PI / 2, 0], order: 4 }); [col, sideW, sideE].forEach(f => f.scale.set(W, H, 1)); void wall;
      const NP = 260, gas = K.swarm(NP, 0.0135, 'glow', { in: bk, cast: false, seg: 8, order: 6, m: { color: '#FFFFFF' } }), NV = 90, vap = K.swarm(NV, A.h2o(T, 0.027), 'gloss', { in: bk, cast: false, order: 7, m: { color: '#FFFFFF', vertexColors: true, emissive: '#777777', emissiveIntensity: 0.6 } }), flakes = K.swarm(120, new T.IcosahedronGeometry(0.013, 0), 'glow', { in: bk, cast: false, order: 7, m: { color: '#FFFFFF' } }), sh = K.contact(0.75, { in: bk }); void sh;
      const up = [-0.28, 0, 0.28].map(x => K.arrow('#FF9A5A', 0.018, { in: bk })), down = [-0.28, 0, 0.28].map(x => K.arrow('#6FB4FF', 0.018, { in: bk })), qq = new T.Quaternion(), ee = new T.Euler(), cc = new T.Color(); K.keep(bk, W, W, H * 2);
      // the foot of the block, magnified: the ground, and the air's particles that touch it
      const LR = (nar ? 0.78 : 0.84) * q0, LX = ox + (near2 ? (nar ? -1.45 : -2.50) : nar ? 1.50 : 2.70) * q0, LY = oy + (near2 ? (nar ? -2.6 : -2.75) : nar ? -2.75 : -2.45) * q0, LZ = LR + 0.12, le = K.group({ at: [LX, LY, LZ] }); le.rotation.order = 'ZXY'; let slab = null; K.mesh(new T.CircleGeometry(LR, 72), 'glow', { in: le, at: [0, 0.03, 0], rot: [Math.PI / 2, 0, 0], cast: false, order: 2, m: { color: '#101C2A', transparent: true, opacity: 0.94 } }); K.mesh(new T.TorusGeometry(LR, 0.022 * q0, 12, 90), 'chrome', { in: le, rot: [Math.PI / 2, 0, 0] }); K.rod([LX, LY + 0.03, -0.05], [LX, LY + 0.03, LZ - LR], 0.028 * q0, 'castIron'); K.keep(K.group({ at: [LX, LY, LZ] }), 2 * LR, 0.1, 2 * LR); { const s = new T.Shape(), a0 = Math.asin(0.60 / 0.985); s.absarc(0, 0, LR * 0.985, Math.PI + a0, TAU - a0, false); s.closePath(); slab = K.mesh(new T.ShapeGeometry(s, 40), 'glow', { in: le, at: [0, 0.015, 0], rot: [Math.PI / 2, 0, 0], cast: false, m: { color: '#FFFFFF' } }); }
      const NQ = 90, near = K.swarm(NQ, 0.026 * q0, 'glow', { in: le, cast: false, seg: 12, order: 6, m: { color: '#FFFFFF' } }), NW = 26, wat = K.swarm(NW, A.h2o(T, 0.036 * q0), 'gloss', { in: le, cast: false, order: 7, m: { color: '#FFFFFF', vertexColors: true, emissive: '#777777', emissiveIntensity: 0.6 } }), lk = [K.beam('#FFFFFF', 0.006), K.beam('#FFFFFF', 0.006)], warmC = new T.Color('#FF8A4A'), coldC = new T.Color('#5FA8FF'), c2 = new T.Color();
      const pads = send ? [] : Object.keys(PLACES).map(k => { const [x, y] = mapXY(...PLACES[k].at), r = K.mesh(new T.RingGeometry(0.50, 0.54, 60), new T.MeshBasicMaterial({ color: '#FFE08A', transparent: true, opacity: 0.85, depthWrite: false, side: T.DoubleSide }), { at: [x, y, land.z(x, y) + 0.03], order: 3, cast: false, receive: false }); return [k, r]; });
      let trail = null, rows = null, shore = null, sf = null; if (send) { { const P = PATHS[p.path], L = pathLen(P).total, Q = []; for (let i = 0; i < 90; i++) { const q = pathAt(P, L * i / 89), c = mapXY(q.lat, q.lon); Q.push([c[0], c[1], land.z(c[0], c[1]) + 0.045]); } trail = K.tube(Q, 0.022 * q0, 'glow', { cast: false, m: { color: '#FFD257' } }); const e = Q[89], f = Q[86], a = Math.atan2(e[1] - f[1], e[0] - f[0]); K.mesh(new T.ConeGeometry(0.085 * q0, 0.22 * q0, 20).rotateZ(-Math.PI / 2), 'glow', { at: e, rot: [0, 0, a], cast: false, m: { color: '#FFD257' } }); } if (p.path === 'lakes') { const c = mapXY(44.4, -81.5); rows = A.cloud(K, { size: [2.3, 1.5, 0.13], at: [c[0] + 0.12, c[1], 0.055], ns: 0.075, dens: 80, steps: 40, soft: 0.55, shade: '#9FB0C6', u: { go: 0, wet: 0 }, shape: 'vec2 d = normalize(vec2(0.86, -0.50)), n = vec2(-d.y, d.x); float a = dot(p.xy, d), b = dot(p.xy, n) + 0.022 * sin(a * 5.0 + p.x * 9.0), wb = 0.10 * sin(a * 6.0) + 0.07 * sin(a * 13.0 + 1.0), row = 0.5 + 0.5 * cos(b * 74.0 + 1.3 * sin(a * 4.0 + b * 6.0)), brk = 0.72 + 0.28 * sin(a * 17.0 + 9.0 * sin(b * 11.0)), reach = smoothstep(-0.95, -0.40, a + wb) * smoothstep(go, go - 0.40, a + wb), side = smoothstep(0.56, 0.18, abs(b + wb)); row *= brk; float z = p.z / sz.z; return wet * reach * side * (0.08 + 1.30 * row * row * smoothstep(-1.0, 0.3, a)) * smoothstep(1.0, 0.45, z);' }); const s0 = mapXY(43.5, -75.8); shore = K.mesh(new T.CircleGeometry(0.30, 40), new T.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0, depthWrite: false }), { at: [s0[0], s0[1], land.z(s0[0], s0[1]) + 0.035], order: 3, cast: false, receive: false }); shore.scale.set(1.25, 0.8, 1); sf = A.rain(K, 260, { snow: true, w: 0.75, d: 0.45, at: s0, z0: 0.03, z1: 0.24, r: 0.0055 }); } }
      const mT = K.meter('AIR AT THE GROUND', { at: [ox + q0 * (near2 ? (nar ? 0.85 : -0.98) : nar ? -1.12 : -2.85), oy + q0 * (nar ? (near2 ? -3.4 : -2.95) : -2.72), 0.0], w: q0 * (nar ? 2.2 : near2 ? 1.2 : 1.35), h: q0 * (nar ? 1.05 : 0.66), tilt: 0.7 }), mD = nar ? null : K.meter('ITS DEW POINT', { at: [ox + (near2 ? 0.30 : -1.35) * q0, oy - 2.72 * q0, 0.0], w: (near2 ? 1.2 : 1.35) * q0, h: 0.66 * q0, tilt: 0.7 }); let last = 0, ph = 0, fell0 = 0, snowy = 0;
      return s => {
        const t = s.ta, dt = Math.max(0, t - last); if (t < last) { snowy = 0; } last = t; ph += dt; const a = airNow(s), [x, y] = blockAt(s), lift = s.grip === 'block' ? 0.18 : 0, on = t > 0 && a; bk.position.set(x, y, Math.max(0, land.z(clamp(x, -MAPW / 2, MAPW / 2), clamp(y, -MAPD / 2, MAPD / 2))) + 0.02 + lift);
        const tint = on ? (s.p.job === 'send' ? 0.30 : 0.80) : 0.26; [col, sideW, sideE].forEach((f, k) => { for (let i = 0; i < 40; i++) { const pr = a && a.prof[Math.min(a.prof.length - 1, i >> 1)], c = on && pr ? airColour(pr[1] + 6 * pr[0]) : [226, 234, 240], q = i * 4; f.data[q] = c[0]; f.data[q + 1] = c[1]; f.data[q + 2] = c[2]; f.data[q + 3] = 255 * tint * (k ? 0.70 : 1); } f.done(); });
        const Tn = a ? a.T : 10, sp = 0.5 + 0.02 * (Tn + 25), stir = a ? clamp((a.stirred || 0) / 2500, 0, 1) : 0; for (let i = 0; i < NP; i++) { const z0 = tri(hsh(i, 3) * 2 + ph * 0.05 * sp * (0.4 + stir)) * H, X = (tri(hsh(i, 1) * 2 + ph * 0.07 * sp * (0.5 + hsh(i, 5))) - 0.5) * W * 0.96, Y = (tri(hsh(i, 2) * 2 + ph * 0.06 * sp) - 0.5) * W * 0.96, dn = z0 / H; gas.at(i, X, Y, z0 * (0.55 + 0.45 * dn), 1); const pr = on && a.prof[clamp(Math.floor(dn * a.prof.length), 0, a.prof.length - 1)], c = pr ? airColour(pr[1] + 6 * pr[0]) : [220, 230, 238]; cc.setRGB(c[0] / 255 * 0.9, c[1] / 255 * 0.9, c[2] / 255 * 0.9, T.SRGBColorSpace); gas.tint(i, cc); } gas.done(near2 ? 0 : NP);
        const nv = a ? Math.round(clamp(a.vapour, 0, 45) * 2) : 24, use = on ? nv : 24; for (let i = 0; i < NV; i++) { if (i >= use) { vap.at(i, 0, 0, 0, 0.0001); continue; } const z = Math.pow(tri(hsh(i, 13) * 2 + ph * 0.05), 1.7) * H * 0.9 + 0.02; ee.set(i + ph, 0, i * 2 + ph * 0.7); qq.setFromEuler(ee); vap.at(i, (tri(hsh(i, 11) * 2 + ph * 0.06) - 0.5) * W * 0.94, (tri(hsh(i, 12) * 2 + ph * 0.05) - 0.5) * W * 0.94, z, 1, qq); } vap.done(NV);
        const fell = a ? a.fell || 0 : 0, rate = dt > 0 ? (fell - fell0) / dt : 0; fell0 = fell; snowy += (clamp(rate * 1.2, 0, 1) - snowy) * Math.min(1, dt * 3); const nf = on && Tn < 2 ? Math.round(120 * snowy) : 0; for (let i = 0; i < 120; i++) { if (i >= nf) { flakes.at(i, 0, 0, 0, 0.0001); continue; } flakes.at(i, (hsh(i, 21) - 0.5) * W * 0.9, (hsh(i, 22) - 0.5) * W * 0.9, (1 - ((hsh(i, 23) + ph * 0.22) % 1)) * H * 0.7, 1); } flakes.done(120);
        const ground = a ? a.ground : null; void ground; const hot = on && s.p.job === 'rest' && s.day < s.p.days ? clamp((GROUND[PLACES[s.p.place].g][s.p.season] - Tn) / 20, -1, 1) : 0; [-0.28, 0, 0.28].forEach((x0, k) => { const L0 = Math.abs(hot) * 0.20 + (Math.abs(hot) > 0.02 ? 0.07 : 0), w = 0.02 * Math.sin(ph * 4 + k); if (hot > 0.02) up[k].set([x0, -W / 2 - 0.02, 0.01], [x0, -W / 2 - 0.02, 0.01 + L0 + w]); else up[k].set([0, 0, -9], [0, 0, -9]); if (hot < -0.02) down[k].set([x0, -W / 2 - 0.02, 0.02 + L0 + w], [x0, -W / 2 - 0.02, 0.01]); else down[k].set([0, 0, -9], [0, 0, -9]); });
        pads.forEach(([k, r]) => { r.material.opacity = k === s.p.place ? 0 : t > 0 ? 0.25 : 0.8; });
        void trail;
        if (rows) { const R = pathRun(massP(s.p)), u = clamp(s.trip / R.hours, 0, 1), wet = clamp(R.shore * 1.4, 0, 1); rows.u.go = -0.95 + 2.3 * A.smooth(0.42, 0.95, u); rows.u.wet = t > 0 ? wet : 0; rows.drift(-ph * 0.05, ph * 0.03, 0); const snow = R.snow >= R.rain, fall = t > 0 ? A.smooth(0.80, 0.95, u) * wet : 0; shore.material.opacity = snow ? 0.92 * fall : 0; sf.step(ph, snow ? fall : 0, 0.16, 0.2); }
        // each particle comes down, touches the ground and goes up again: warmer over warm ground, cooler over cold
        { faceCam(s, le); const gk = s.p.job === 'send' ? (a && a.surf) || 'snow' : PLACES[s.p.place].g, wetG = !!GROUND[gk].water; slab.material.color.set(wetG ? '#1F6F9E' : gk === 'desert' ? '#D2A866' : gk === 'mountains' ? '#8C8A84' : win && (gk === 'snow' || a && a.lat > 41.5) ? '#EDF3F8' : win ? '#8C8A55' : '#6E8F4A'); const Tg = GROUND[gk][s.p.season], d = clamp((Tg - Tn) / 18, -1, 1), run = on ? 1 : 0, fall = LR * 0.60; for (let i = 0; i < NQ; i++) { const f = (hsh(i, 31) + ph * 0.10 * (0.7 + 0.6 * hsh(i, 32))) % 1, dn = f < 0.5, h0 = dn ? 1 - 2 * f : 2 * f - 1, x = (hsh(i, 33) - 0.5) * 1.8 * LR + (dn ? 0 : (hsh(i, 34) - 0.5) * 0.35 * LR * h0), y = -fall + 0.03 * q0 + h0 * (0.35 + 1.1 * hsh(i, 35)) * LR; if (Math.hypot(x, y) > LR * 0.94) { near.at(i, 0, 0, 0, 0.0001); continue; } near.at(i, x, -0.005, y, 1); const col = airColour(Tn); c2.setRGB(col[0] / 255, col[1] / 255, col[2] / 255, T.SRGBColorSpace); if (!dn && run) c2.lerp(d > 0 ? warmC : coldC, clamp(Math.abs(d) * 1.4, 0, 0.9) * (1 - 0.6 * h0)); near.tint(i, c2); } near.done(NQ);
          const ev = run ? (wetG ? clamp(0.35 + 0.65 * Math.max(0, 1 - (a.Td - Tg + 6) / 12), 0.2, 1) : gk === 'snow' || gk === 'mountains' ? 0.08 : gk === 'desert' ? 0 : 0.25) : 0, nw = Math.round(NW * ev); for (let i = 0; i < NW; i++) { const f = (hsh(i, 41) + ph * 0.11) % 1, x = (hsh(i, 42) - 0.5) * 1.5 * LR + 0.08 * q0 * Math.sin(ph + i), y = -fall + 0.02 * q0 + f * 1.4 * LR; if (i >= nw || Math.hypot(x, y) > LR * 0.92) { wat.at(i, 0, 0, 0, 0.0001); continue; } ee.set(i + ph * 1.5, 0, i * 2 + ph); qq.setFromEuler(ee); wat.at(i, x, -0.02, y, 1, qq); } wat.done(NW); }
        [-1, 1].forEach((q, i) => lk[i].set([x + (near2 ? -1 : 1) * W / 2, y - W / 2, bk.position.z + 0.03], [LX + (near2 ? 1 : -1) * LR * 0.55, LY, LZ + q * LR * 0.83]).power(0.5));
        mT.show(on ? T0s(Tn) : '?', on ? '°C' : '', '#FFB27A', mD ? '' : 'dew point ' + (on ? T0s(a.Td) + ' °C' : '?')); if (mD) mD.show(on ? T0s(a.Td) : '?', on ? '°C' : '', '#8FD0FF');
        s.topAt = [x, y, bk.position.z + H + 0.10];
      };
    }, { id: near2 ? 'lakes' : 'map', focus: [ox, oy, 0], radius: 5.2, refit: true, frame: near2 ? (nar ? [[ox - 1.18, oy - 1.85, -0.05], [ox + 1.18, oy + 1.25, 0.6]] : [[ox - 1.73, oy - 1.48, -0.05], [ox + 1.73, oy + 1.3, 0.95]]) : nar ? [[-2.35, -3.3, -0.1], [2.35, 2.5, 0.8]] : [[-3.45, -2.95, -0.1], [3.45, 2.2, 0.95]], view: { theta: -1.57, phi: 0.80 } });
    G.draw(g, S, sc, {}); const LB = [], [bx, by] = blockAt(S); if (!nar && !going && !send) Object.keys(PLACES).forEach(k => { if (k === p.place) return; const [x, y] = mapXY(...PLACES[k].at); LB.push({ at: [x, y, 0.05], text: PLACES[k].name.replace(/^the /, ''), side: 'b', r: 8 }); }); void by; void bx; G.labels(g, S, LB); if (!send && S.topAt) G.handle(g, S, S.topAt, 'block', { r: 15 });
    const where = PLACES[p.place].name, d = Math.floor(S.day + 1e-6); K0.header(g, !going ? (send ? 'Air that rested over ' + PLACES[PATHS[p.path].from].name + ' is about to set out' : 'Mild air, 10 °C, comes to rest over ' + where) : !air ? 'Working out the weather…' : send ? (told ? sentWord(p) : 'After ' + S.trip.toFixed(0) + ' h on the way: ' + T0s(air.T) + ' °C at the ground') : 'Day ' + d + ' over ' + where + ': ' + (told ? MASSWORDS[massWord(air.T, air.Td)].toLowerCase() + ', ' : '') + T0s(air.T) + ' °C', 'a block of air 1,100 km wide and 4 km deep, drawn 220 times too tall · ' + (p.season === 'winter' ? 'winter' : 'summer') + (going ? (send ? ' · ' + pathRate(p) + ' hours each second' : ' · one day in 1.5 s') : ''));
  }

  /* ============================================================
     2 · FIFTY BALLOONS — 1 unit = 1,000 km; heights 60 times too tall
     ============================================================ */
  const WHERE = { 60: [98, 'Siberia'], 45: [-98, 'the middle of North America'], 30: [12, 'the Sahara'], 15: [16, 'the Sahel, in Africa'], 0: [22, 'central Africa'], '-15': [-54, 'Brazil'], '-30': [134, 'Australia'], '-45': [-70, 'the tip of South America'], '-60': [-60, 'the sea off Antarctica'] };
  const whereAt = lat => WHERE[Math.round(clamp(lat, -60, 60) / 15) * 15], latWord = v => Math.abs(v) < 1 ? 'the equator' : Math.abs(v).toFixed(0) + '° ' + (v < 0 ? 'south' : 'north');
  const HZ = 6e-5, HX = 1.7, HY = 1.15, HOURS_S = 3, turnSign = p => p.spin === false || Math.abs(p.lat) < 7.5 ? 0 : p.lat > 0 ? 1 : -1;
  const HP = p => Object.assign({}, p, { which: askOf(p) });       // beside a centre with no pressure of its own the question moves to the other one
  const centre = p => p.which === 'high' ? [p.hx, p.hy] : [p.lx, p.ly];
  function balloonsNew(S) { const c = centre(HP(S.p)); S.hh = 0; S.bal = balloonsRound(c[0], c[1], 50, 850); S.crumbs = []; S.extra = 0; }
  function highsStep(S, dt) { const h = Math.min(S.hmax - S.hh, dt * HOURS_S); if (h <= 0) return; const b0 = Math.floor(S.hh * 1.0001); balloonsStep(S.bal, S.p, h); S.hh += h; if (Math.floor(S.hh * 1.0001) > b0) { if (S.crumbs.length < 48) S.crumbs.push(S.bal.map(b => [b[0], b[1], b[2]])); const c = centre(HP(S.p)); if (S.hh <= 48.01) S.hist.push([S.hh, S.bal.slice(0, 50).reduce((s, b) => s + Math.hypot(b[0] - c[0], b[1] - c[1]) / 50, 0)]); } }
  function dropMore(S, x, y) { S.bal = S.bal.slice(0, 50).concat(S.bal.slice(50).slice(-20), balloonsRound(x, y, 8, 120)); S.crumbs = []; S.hmax = Math.max(S.hmax, S.hh + 30); }
  /* the stage point under a finger, on the plane at height z */
  function onGround(S, e, z, from) { const G = window.GL3; let x = from ? from[0] : 0, y = from ? from[1] : 0; for (let i = 0; i < 9; i++) { const a = G.at(S, [x, y, z]), b = G.at(S, [x + 0.01, y, z]), c = G.at(S, [x, y + 0.01, z]), j = [(b.x - a.x) * 100, (c.x - a.x) * 100, (b.y - a.y) * 100, (c.y - a.y) * 100], D = j[0] * j[3] - j[1] * j[2]; if (Math.abs(D) < 1e-6) break; const u = e.x - a.x, v = e.y - a.y, k = Math.min(1, 1.5 / (Math.hypot(u * j[3] - v * j[1], v * j[0] - u * j[2]) / Math.abs(D) + 1e-9)); x += (u * j[3] - v * j[1]) / D * k; y += (v * j[0] - u * j[2]) / D * k; } return [x, y]; }
  function isobars(x, W, H, p) {                                   // lines of equal pressure every 4 hPa, by marching squares
    const nx = 136, ny = 92, F = new Float64Array((nx + 1) * (ny + 1)), X = i => (i / nx * 2 - 1) * HX * 1000, Y = j => (1 - j / ny * 2) * HY * 1000; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) F[j * (nx + 1) + i] = pressureAt(p, X(i), Y(j));
    x.lineCap = 'round'; for (let L0 = 960; L0 <= 1048; L0 += 4) { x.beginPath(); let any = null; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = j * (nx + 1) + i, a = F[q] - L0, b = F[q + 1] - L0, c = F[q + nx + 2] - L0, d = F[q + nx + 1] - L0, P = []; if (a * b < 0) P.push([i + a / (a - b), j]); if (b * c < 0) P.push([i + 1, j + b / (b - c)]); if (d * c < 0) P.push([i + d / (d - c), j + 1]); if (a * d < 0) P.push([i, j + a / (a - d)]); for (let k = 0; k + 1 < P.length; k += 2) { x.moveTo(P[k][0] / nx * W, P[k][1] / ny * H); x.lineTo(P[k + 1][0] / nx * W, P[k + 1][1] / ny * H); if (!any || P[k][1] > any[1]) any = P[k]; } } x.lineWidth = W / 480; x.strokeStyle = L0 < P0 ? 'rgba(255,214,206,.80)' : 'rgba(206,226,255,.80)'; x.stroke();
      if (any && any[0] > 5 && any[0] < nx - 5 && any[1] < ny - 2 && any[1] > 3) { const tx = any[0] / nx * W, ty = any[1] / ny * H, t = String(L0); x.font = '700 ' + W / 62 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const w = x.measureText(t).width; x.fillStyle = 'rgba(16,26,40,.78)'; x.fillRect(tx - w / 2 - 5, ty - W / 110, w + 10, W / 55); x.fillStyle = '#FFFFFF'; x.fillText(t, tx, ty); } }
  }
  function drawHighs(S, g) {
    const p = HP(S.p), K0 = kit(), G = window.GL3, A = window.A3_6D, nar = tall(g), E = window.EARTH, ready = !!(E && E.ready()), told = !!S.fin, going = S.ta > 0, W0 = whereAt(p.lat), GX = nar ? 1.22 : 1.72, GY = nar ? 1.50 : 1.12, GR = nar ? 0.34 : 0.33, FZ = 0.60;
    const sc = G.scene(S, 'highs' + Math.round(p.lat / 15) + nar + ready, K => {
      const T = K.T; K.space(); const c0 = Math.cos(p.lat * RAD), place = (x, y) => [p.lat + y / 0.1112, W0[0] + x / (0.1112 * Math.max(0.3, c0))], dry = (x, y) => { const [la, lo] = place(x, y); const L8 = ((lo + 540) % 360) - 180; return !ready || E.landAt(la, L8) && !(L8 < -70 && inLake(...mapXY(la, L8))); };
      const land = A.land(K, { w: 2 * HX, d: 2 * HY, nx: 220, ny: 150, base: -0.16, h: (u, v) => dry((u - 0.5) * 2 * HX, (v - 0.5) * 2 * HY) ? 0.008 + 0.026 * A.ridge(u * 16, v * 11, 4, 8) * A.fbm(u * 4, v * 3, 3, 2) : 0, tint: (u, v, z, s, n) => { const x = (u - 0.5) * 2 * HX, y = (v - 0.5) * 2 * HY, [la, lo] = place(x, y), k = 0.90 + 0.18 * n; let c = [120, 128, 84]; if (ready) { if (dry(x, y)) { const L9 = ((lo + 540) % 360) - 180; c = [0, 0, 0]; for (let a = 0; a < 9; a++) { const q = E.colourAt(la + (a % 3 - 1) * 0.20, L9 + (Math.floor(a / 3) - 1) * 0.20 / Math.max(0.4, c0)); c = c.map((v, i) => v + q[i] / 9); } c = [c[0] * 1.08 + 8, c[1] * 1.08 + 8, c[2] * 1.02 + 5]; } else c = A.mix3([14, 50, 84], [30, 86, 122], A.fbm(u * 12, v * 9, 3, 4)); } return [c[0] * k, c[1] * k, c[2] * k]; }, cut: { s: A.strata({ s: 0.03, len: 6 }), e: A.strata({ s: 0.03, len: 4 }), w: A.strata({ s: 0.03, len: 4 }) }, px: 1800, grain: 24, bump: 0.8 });
      const iso = K.screen(2 * HX, 2 * HY, { at: [0, 0, 0.040], clear: true, px: 1900, order: 2 }); iso.material.depthWrite = false;
      const disc = (t, c) => { const d = K.screen(0.27, 0.27, { clear: true, px: 256, order: 11 }); d.material.depthWrite = false; d.material.depthTest = false; d.material.opacity = 0.92; d.paint('d', (x, w, h) => { x.fillStyle = c; x.beginPath(); x.arc(w / 2, h / 2, w * 0.47, 0, TAU); x.fill(); x.strokeStyle = '#FFFFFF'; x.lineWidth = w * 0.03; x.stroke(); x.fillStyle = '#FFFFFF'; x.font = '800 ' + w * 0.66 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w / 2, h * 0.54); }); return d; }, dl = disc('L', '#D8433A'), dh = disc('H', '#2F6FE0');
      const NB = 80, bl = K.swarm(NB, new T.SphereGeometry(0.027, 18, 14).scale(1, 1, 1.18), 'gloss', { order: 9, m: { color: '#FF7A1E', emissive: '#FF7A1E', emissiveIntensity: 0.45, roughness: 0.25, transparent: true, opacity: 0.999 } }), sh = K.swarm(NB, new T.CircleGeometry(0.018, 14), new T.MeshBasicMaterial({ color: '#0A1018', transparent: true, opacity: 0.45, depthWrite: false }), { order: 3, cast: false, receive: false }), st = K.swarm(NB, new T.CylinderGeometry(0.0022, 0.0022, 1, 5).rotateX(Math.PI / 2).translate(0, 0, 0.5), new T.MeshBasicMaterial({ color: '#FFF3DA', transparent: true, opacity: 0.5 }), { cast: false, receive: false }), cr = K.swarm(NB * 48, 0.0105, 'glow', { seg: 6, cast: false, order: 8, m: { color: '#FFFFFF', transparent: true, opacity: 0.95 } }), cW = new T.Color('#FFD9A0'), cB = new T.Color('#3E7BE0'), cc = new T.Color();
      const CR = 0.72, cl = A.cloud(K, { size: [2 * CR, 2 * CR, 0.50], ns: 0.42, dens: 30, steps: 44, soft: 0.60, shade: '#7F93B4', u: { amp: 0, tw: 1, rot: 0, rad: 0.6, org: new T.Vector2() }, shape: 'float r = length(p.xy) / rad, a = atan(p.y, p.x), h = p.z / sz.z; vec2 m = p.xy + org; if (abs(m.x) > 1.70 || abs(m.y) > 1.15) return 0.0; float arm = 0.5 + 0.5 * cos(a + tw * 2.6 * log(r + 0.06) - rot), arm2 = 0.5 + 0.5 * cos(2.0 * (a + tw * 2.6 * log(r + 0.06) - rot) + 0.8), k = mix(1.0, 0.12 + 1.05 * arm * arm + 0.35 * arm2, abs(tw)), eye = 1.0; return amp * eye * k * (1.05 - r * r * 1.0) * smoothstep(0.02, 0.16, h) * smoothstep(1.02 - 0.45 * r, 0.80 - 0.45 * r, h);' });
      const up = Array.from({ length: 5 }, () => K.arrow('#FFB04A', 0.013)), dn = Array.from({ length: 5 }, () => K.arrow('#79C4FF', 0.013)), f3 = [K.arrow('#FFE14A', 0.014), K.arrow('#C79BFF', 0.014), K.arrow('#FF7A6A', 0.014), K.arrow('#FFFFFF', 0.018)], hide = a => a.set([0, 0, -9], [0, 0, -9.001]), pb = K.mesh(new T.SphereGeometry(0.045, 24, 18), 'gloss', { order: 9, m: { color: '#FF7A1E', emissive: '#FF7A1E', emissiveIntensity: 0.4 } });
      // the Earth itself, with the switch on it
      const gl = K.group({ at: [GX, GY, 0.42] }), tilt = K.group({ in: gl }); tilt.rotation.set((p.lat * 0.7 - 50.4) * RAD, 0, 0); const ball = K.planet(GR, 'g6dglobe' + ready, (x, w, h) => { const im = x.createImageData(w, h), D = im.data; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const la = 90 - (j + 0.5) / h * 180, lo = (i + 0.5) / w * 360 - 180, l = ready && E.landAt(la, lo), c = ready ? E.colourAt(la, lo) : [40, 80, 120], q = (j * w + i) * 4; D[q] = l ? c[0] * 1.15 + 10 : 22; D[q + 1] = l ? c[1] * 1.15 + 10 : 66; D[q + 2] = l ? c[2] + 6 : 108; D[q + 3] = 255; } x.putImageData(im, 0, 0); }, { in: tilt, atmosphere: '#6FB4FF', air: 0.05 }); { const r = GR * Math.cos(p.lat * RAD) + 0.004; K.mesh(new T.TorusGeometry(r, 0.006, 10, 80), 'glow', { in: tilt, at: [0, 0, GR * Math.sin(p.lat * RAD)], cast: false, m: { color: '#FFD257' } }); K.rod([0, 0, -GR * 1.25], [0, 0, GR * 1.25], 0.006, 'chrome', { in: tilt }); } K.keep(K.group({ at: [GX, GY, 0.42] }), 2 * GR, 2 * GR, 2 * GR); let last = 0, ph = 0, idle = 0;
      return s => {
        const q = s.p, t = s.ta, dt = t < last ? 0 : t - last; last = t; ph += dt; idle += 1; const key = [q.low, q.high, q.lx, q.ly, q.hx, q.hy].map(v => Math.round(v)).join(); iso.paint(key, (x, w, h) => isobars(x, w, h, q)); dl.position.set(q.lx / 1000, q.ly / 1000, 0.045); dh.position.set(q.hx / 1000, q.hy / 1000, 0.045); dl.visible = q.low < P0; dh.visible = q.high > P0;
        const B = s.bal; for (let i = 0; i < NB; i++) { const b = B[i]; if (!b || Math.abs(b[0]) > HX * 1000 || Math.abs(b[1]) > HY * 1000) { bl.at(i, 0, 0, -9, 0.001); sh.at(i, 0, 0, -9, 0.001); st.at(i, 0, 0, -9, 0.001); continue; } const x = b[0] / 1000, y = b[1] / 1000, z = 0.055 + b[2] * HZ, z0 = 0.046; bl.at(i, x, y, z, 1); sh.at(i, x, y, z0, 1); st.at(i, x, y, z0, [1, 1, Math.max(0.001, z - z0)]); } bl.done(NB); sh.done(NB); st.done(NB);
        let n = 0; s.crumbs.forEach((C, k) => C.forEach((b, i) => { if (Math.abs(b[0]) > HX * 1000 || Math.abs(b[1]) > HY * 1000 || n >= NB * 48) return; cr.at(n, b[0] / 1000, b[1] / 1000, 0.05 + b[2] * HZ, 0.55 + 0.45 * k / s.crumbs.length); cc.copy(b[2] > 900 ? cB : cW); cr.tint(n, cc); n++; })); cr.done(n);
        const amp = q.low < P0 ? cloudOver(q, q.lx, q.ly) : 0; let R = 0; for (let r = 40; r <= 700; r += 20) { let k = 0; for (let a = 0; a < 8; a++) k += cloudOver(q, q.lx + r * Math.cos(a * TAU / 8), q.ly + r * Math.sin(a * TAU / 8)) / 8; if (k > 0.12) R = r; } const tw = turnSign(q), sw = swirl(q, 'low'); cl.position.set(q.lx / 1000, q.ly / 1000, 0.07); cl.u.org.set(q.lx / 1000, q.ly / 1000); cl.u.amp = amp * smooth(1, 14, s.hh) * 1.15; cl.u.rad = Math.max(0.05, R * 1.12 / 1000); cl.u.tw = tw; cl.u.rot = sw.turn * s.hh * 3600 / 450e3; cl.visible = s.hh > 0.5 && amp > 0.05;
        const show = s.fin ? 1 : 0, vert = (L0, x, y, sg) => L0.forEach((a, i) => { const b = i * TAU / 5, X = x + 150 * Math.cos(b), Y = y + 150 * Math.sin(b), w = climbAt(q, X, Y); if (!show || w * sg < 0.002) return hide(a); const l = clamp(Math.abs(w) * 9, 0.10, 0.42), z = 0.16 + 0.03 * Math.sin(ph * 3 + i); if (sg > 0) a.set([X / 1000, Y / 1000, z + 0.32], [X / 1000, Y / 1000, z + 0.32 + l]); else a.set([X / 1000, Y / 1000, z + l], [X / 1000, Y / 1000, z]); }); vert(up, q.lx, q.ly, 1); vert(dn, q.hx, q.hy, -1);
        const fp = s.probe; pb.visible = !!(show && fp); if (pb.visible) pb.position.set(fp[0] / 1000, fp[1] / 1000, FZ); if (show && fp) { const N = pushes(q, fp[0], fp[1]), o = [fp[0] / 1000, fp[1] / 1000, FZ], k = 340; [N.pressure, N.turning, N.drag].forEach((v, i) => { const l = Math.hypot(v[0], v[1]) * k; if (l < 0.02) hide(f3[i]); else f3[i].set(o, [o[0] + v[0] * k, o[1] + v[1] * k, o[2]]); }); const v = Math.hypot(N.wind[0], N.wind[1]); if (v > 0.3) f3[3].set([o[0], o[1], o[2]], [o[0] + N.wind[0] * 0.045, o[1] + N.wind[1] * 0.045, o[2]]); else hide(f3[3]); } else f3.forEach(hide);
        if (q.spin !== false) s.globe = (s.globe || 0) + (t > 0 ? dt * HOURS_S / 24 * TAU : 0.0015); ball.rotation.z = (s.globe || 0) - (W0[0] + 90) * RAD;
      };
    }, { id: 'highs', focus: [0, 0, 0], radius: 2.6, env: 0.45, key: 2.6, frame: nar ? [[-1.62, -1.2, 0], [1.62, 1.75, 0.55]] : [[-1.66, -1.15, -0.1], [1.78, 1.32, 0.52]], view: { theta: -1.57, phi: 0.88 } });
    G.draw(g, S, sc, {}); const C = centre(p), LB = []; S.probe = [C[0] - 430, C[1] - 330];
    if (told) { const N = pushes(p, S.probe[0], S.probe[1]), o = [S.probe[0] / 1000, S.probe[1] / 1000, FZ], tip = v => [o[0] + v[0] * 340, o[1] + v[1] * 340, o[2]], big = v => Math.hypot(v[0], v[1]) * 340 > 0.06; if (!nar && big(N.pressure)) LB.push({ at: tip(N.pressure), text: 'pressure pushes it', side: 'r', r: 12 }); if (!nar && big(N.turning)) LB.push({ at: tip(N.turning), text: 'the turning Earth bends it', side: 'l', r: 12 }); if (!nar && big(N.drag)) LB.push({ at: tip(N.drag), text: 'the ground slows it', side: 'b', r: 12 }); if (!nar && Math.hypot(N.wind[0], N.wind[1]) > 1) LB.push({ at: [o[0] + N.wind[0] * 0.045, o[1] + N.wind[1] * 0.045, FZ], text: 'so it drifts this way', side: 'r', r: 12 }); if (climbAt(p, p.lx, p.ly) > 0.002) LB.push({ at: [p.lx / 1000 + 0.15, p.ly / 1000, 0.80], text: 'air climbs', side: 't', r: 12 }); if (climbAt(p, p.hx, p.hy) < -0.002) LB.push({ at: [p.hx / 1000 + 0.15, p.hy / 1000, 0.42], text: 'air sinks', side: 't', r: 12 }); }
    if (told && !nar && S.grip !== 'basket') LB.push({ at: [S.basket[0] / 1000, S.basket[1] / 1000, 0.05], text: 'let go of more here', side: 'b', r: 16 }); LB.push({ at: [GX - GR * 0.92, GY, 0.42 + GR * 0.35], text: p.spin === false ? 'the Earth stands still' : 'the Earth turns', side: 'l', r: 10 }); G.labels(g, S, LB);
    G.handle(g, S, [p.lx / 1000, p.ly / 1000, 0.05], 'low', { r: 16 }); G.handle(g, S, [p.hx / 1000, p.hy / 1000, 0.05], 'high', { r: 16 }); G.handle(g, S, [GX, GY, 0.42 + GR], 'globe', { r: 14 }); if (!going) { const c = S.grip === 'drop' && S.dropAt ? S.dropAt : [C[0] / 1000, C[1] / 1000 - 0.72]; G.handle(g, S, [c[0], c[1], 0.06], 'drop', { r: 13 }); } else if (told) G.handle(g, S, [S.basket[0] / 1000, S.basket[1] / 1000, 0.06], 'basket', { r: 13 });
    const w = p.which, ans = told ? S.fin.a : null, find = { hardly: 'There is almost no wind: the pressure is nearly the same everywhere', straight: w === 'high' ? 'Straight out of the high they go' : 'Straight in they go, and up', against: w === 'high' ? 'They curl out of the high, against the clock' : 'They curl in, against the clock, and climb', with: w === 'high' ? 'They curl out of the high, with the clock' : 'They curl in, with the clock, and climb' };
    K0.header(g, told ? find[ans] : going ? 'After ' + S.hh.toFixed(0) + ' h of drifting' : 'Fifty balloons wait round the ' + w + ' of ' + (w === 'low' ? p.low : p.high) + ' hPa', whereAt(p.lat)[1] + ', ' + latWord(p.lat) + ' · heights drawn 60 times too tall' + (going && !nar ? ' · 3 h each second, a dot each hour' : ''));
  }

  /* ============================================================
     SECTIONS OF AIR — shared by the cold front, the ramp and the closing fronts. 1 unit = 100 km along; heights drawn `hz` units for a km
     ============================================================ */
  /* a slice of air between two heights: its cut face toward the student and its upper skin */
  function airSlab(K, n, x0, x1, y0, y1, colour, face, skin, order) {
    const T = K.T, geo = new T.BufferGeometry(), P = new Float32Array((n + 1) * 4 * 3), id = [], a = i => i * 4; for (let i = 0; i < n; i++) { id.push(a(i), a(i) + 1, a(i + 1), a(i + 1), a(i) + 1, a(i + 1) + 1); } const nf = id.length; for (let i = 0; i < n; i++) id.push(a(i) + 2, a(i) + 3, a(i + 1) + 2, a(i + 1) + 2, a(i) + 3, a(i + 1) + 3);
    geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setIndex(id); geo.addGroup(0, nf, 0); geo.addGroup(nf, id.length - nf, 1); const mk = o => new T.MeshBasicMaterial({ color: colour, transparent: true, opacity: o, side: T.DoubleSide, depthWrite: false, toneMapped: false }), mats = [mk(face), mk(skin)], m = new T.Mesh(geo, mats); m.frustumCulled = false; m.renderOrder = order || 3; K.root.add(m);
    m.set = (lo, hi) => { for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, a0 = lo(x), b0 = Math.max(a0, hi(x)), q = i * 12; P.set([x, y0, a0, x, y0, b0, x, y0, b0, x, y1, b0], q); } geo.attributes.position.needsUpdate = true; return m; };
    m.tone = (c, f, s) => { mats.forEach(q => q.color.setRGB(c[0] / 255, c[1] / 255, c[2] / 255, T.SRGBColorSpace)); if (f != null) mats[0].opacity = f; if (s != null) mats[1].opacity = s; return m; }; return m;
  }
  /* parcels that keep their place in the volume of their own air: cum[i] = the area of that air left of grid point i */
  function placeIn(cum, X, v) { let a = 0, b = cum.length - 1; if (v <= cum[0]) return X[0]; if (v >= cum[b]) return X[b]; while (b - a > 1) { const m = (a + b) >> 1; if (cum[m] <= v) a = m; else b = m; } const d = cum[b] - cum[a]; return X[a] + (X[b] - X[a]) * (d > 1e-12 ? (v - cum[a]) / d : 0.5); }
  const country = (A, seed) => (u, v, z, s, n) => { const f = A.fbm(u * 60, v * 14, 3, seed), a = Math.floor(u * 74 + 2 * A.noise(u * 30, v * 9, seed)), b = Math.floor(v * 15 + A.noise(u * 22, v * 12, seed + 1)), k = 0.84 + 0.28 * n, r = A.hash(a, b, seed); let c = r < 0.28 ? [150, 146, 80] : r < 0.55 ? [96, 126, 56] : r < 0.80 ? [118, 142, 70] : [132, 110, 74]; c = A.mix3(c, [74, 102, 46], 0.55 * f); return [c[0] * k, c[1] * k, c[2] * k]; };
  /* the same slice at its true height, on a strip along the front of the ground. paint(ctx, W, H, X→px, km→px) */
  function trueStrip(K, x0, x1, y, z, h, words) { const s = K.screen(x1 - x0, h, { at: [(x0 + x1) / 2, y, z], rot: [Math.PI / 2, 0, 0], px: 2048 }); s.draw = (key, fn) => s.paint(key, (x, W, H) => { x.fillStyle = '#14202E'; x.fillRect(0, 0, W, H); const k = W / (x1 - x0), base = H * 0.90; fn(x, X => (X - x0) * k, km => base - km / 100 * k, W, H); x.fillStyle = '#7A8B5A'; x.fillRect(0, base, W, H - base); x.fillStyle = '#E6EDF7'; x.font = '600 ' + H * 0.34 + 'px "IBM Plex Sans",sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText(words, W * 0.008, H * 0.24, W * 0.98); }); return s; }

  /* ============================================================
     3 · THE GATE — heights 42 times too tall
     ============================================================ */
  const HC = 0.42, GY0 = -1.0, GY1 = 1.9, TOWNX = 780, GATE_S = 0.65;
  const noseNow = S => { const p = S.p; return p.A === p.B ? 0 : S.pt > 0 ? frontX(p, gateReach(p), S.pt) : sidesOf(p).dir * gateNose(p, S.gh); };      // km from the gate, right positive
  const coldAt = (S, x) => { const p = S.p; if (S.pt > 0 && p.A !== p.B) { const q = sidesOf(p); return frontDepth(p, (noseNow(S) - x) * q.dir); } return coldDepth(p, x, S.gh); };      // m of the colder air at x km
  const townFar = p => TOWNX - gateReach(p), ready3 = S => S.p.A !== S.p.B && S.gh >= gateStop() - 1e-6;
  function coldNow(S) { const p = S.p; return coldTown(p, p.A === p.B ? TOWNX : townFar(p), S.pt || 0); }
  function drawCold(S, g) {
    S.pt = S.pd / S.p.push; const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_6D, nar = tall(g), q = sidesOf(p), same = p.A === p.B, told = !!S.fin, going = S.ta > 0, XL = 340, XR = 985, f0 = (q.dir > 0 ? -XL : -XR) / 100, f1 = (q.dir > 0 ? XR : XL) / 100, x0 = f0 - 4, x1 = f1 + 4, st = stormOf(p);
    const sc = G.scene(S, 'gate' + q.dir + nar + (nar && told && !same), K => {
      const T = K.T, sky = A.skyAt(K, { land: 0.92, cloud: 0, el: 34, az: 205 }), W = x1 - x0, cx = (x0 + x1) / 2, y0 = -2.7, D = 9.5; sky.at(0.25, 0, 0, 0); const land = A.land(K, { at: [cx, y0 + D / 2, 0], w: W, d: D, nx: 300, ny: 110, base: -3.4, h: (u, v) => 0.05 * (A.fbm(u * 14, v * 6, 4, 9) - 0.5), tint: country(A, 61), cut: { s: A.strata({ s: 0.13, len: 24 }), e: A.strata({ s: 0.1, len: 6 }), w: A.strata({ s: 0.1, len: 6 }) }, px: 2800, grain: 44, bump: 0.8 });
      const wa = airSlab(K, 200, x0, x1, GY0, GY1, '#FFB070', 0.34, 0, 3), co = airSlab(K, 200, x0, x1, GY0, GY1, '#5C98E8', 0.62, 0.30, 4), mx = airSlab(K, 200, x0, x1, GY0 - 0.002, GY1, '#C9B6DA', 0.42, 0.06, 5);
      const NP = nar ? 360 : 560, dots = K.swarm(NP, nar ? 0.036 : 0.030, 'glow', { seg: 8, cast: false, order: 7, m: { color: '#FFFFFF', transparent: true, opacity: 0.98 } }), cC = new T.Color(), cW = new T.Color(), gate = K.group(), gm = new T.MeshPhysicalMaterial({ color: '#DDE6EE', transparent: true, opacity: 0.42, roughness: 0.15, metalness: 0.1, side: T.DoubleSide, depthWrite: false }); K.mesh(new T.PlaneGeometry(GY1 - GY0, 1.5).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), gm, { in: gate, at: [0, (GY0 + GY1) / 2, 0.75], order: 6, cast: false }); [[GY0, 0], [GY1, 0]].forEach(([y]) => K.cyl(0.035, 1.56, 'steel', { in: gate, at: [0, y, 0] })); K.rod([0, GY0, 1.55], [0, GY1, 1.55], 0.045, 'steel', { in: gate });
      // the storm the lifted air makes, a line of towers along the front
      const cl = A.cloud(K, { size: [3.4, GY1 - GY0, 6.6], ns: 0.95, dens: 9, steps: 72, soft: 0.50, shade: '#5F7090', u: { amp: 0, zb: 0.5, zt: 3, dir: q.dir, anv: 0 }, shape: 'float x = p.x * dir, h = clamp((p.z - zb) / max(0.05, zt - zb), -1.0, 2.0); if (h < 0.0) return 0.0; float cell = 0.78 + 0.22 * sin(p.y * 4.1 + 0.8), w = (mix(0.42, 0.62, smoothstep(0.05, 0.8, h)) + 0.07 * sin(p.z * 7.0 + p.y * 3.0) + 0.04 * sin(p.z * 17.0 + p.y * 9.0)) * cell, c0 = 0.10 - 0.30 * h, body = 1.0 - pow(abs(x - c0) / w, 2.0), top = smoothstep(1.02, 0.86, h * (1.0 + 0.10 * (1.0 - cell))); float a = anv * smoothstep(0.84 - 0.06 * (1.0 - abs(x)), 0.93, h) * smoothstep(1.02, 0.96, h) * smoothstep(1.60, 0.70, x) * smoothstep(-1.25, -0.60, x) * 0.95; float sh = smoothstep(-1.1, -0.3, x) * smoothstep(0.3, 0.1, x) * smoothstep(0.0, 0.03, h) * smoothstep(0.16, 0.08, h) * 0.8; return amp * max(max(body * top, a), sh);' });
      const rn = A.rain(K, 520, { w: 0.50, d: GY1 - GY0 - 0.2, at: [0, (GY0 + GY1) / 2], z0: 0.03, z1: 1, r: 0.010, len: 0.22, alpha: 0.85 }), sn = A.rain(K, 420, { snow: true, w: 0.55, d: GY1 - GY0 - 0.2, at: [0, (GY0 + GY1) / 2], z0: 0.03, z1: 1, r: 0.020 }), bolt = Array.from({ length: 8 }, () => K.beam('#F4F1FF', 0.016)), fl = K.glow('#CFC8FF', 2.6, { alpha: 0 }), lift = Array.from({ length: 4 }, () => K.arrow('#FF8A3A', 0.030)), slide = Array.from({ length: 2 }, () => K.arrow('#2E6BE0', 0.034)), hide = a => a.set([0, 0, -9], [0, 0, -9.001]);
      const tx = q.dir * TOWNX / 100, town = A.town(K, { at: [tx, -1.75, 0.02], s: 0.21 }); void town; { const tr = []; for (let i = 0; i < 260; i++) { const x = x0 + W * A.hash(i, 1, 81), y = -2.6 + 1.4 * A.hash(i, 2, 81); if (Math.abs(x - tx) < 0.8 || Math.abs(x) < 3.6 && y < -1.4 || y < -2.2 && A.hash(i, 5, 81) > 0.3) continue; tr.push([x, y, land.z(x - cx, y - (y0 + D / 2)), 0.14 + 0.07 * A.hash(i, 3, 81), A.hash(i, 4, 81) > 0.5 ? 1 : 0]); } A.trees(K, tr, { mid: true }); }
      // two thermometers, and a balance that weighs a box of each air
      const th = [-1, 1].map(k => { const f = K.group({ at: [k * 2.6, -1.9, 0] }); K.box([0.44, 0.10, 1.74], 'plastic', { in: f, at: [0, 0.07, 0.88], m: { color: '#F2EFE6' } }); A.plate(K, 0.44, 1.55, (x, w, h) => { x.fillStyle = '#1B2634'; x.textBaseline = 'middle'; x.font = '700 ' + w * 0.23 + 'px "IBM Plex Sans",sans-serif'; for (let v = -10; v <= 30; v += 10) { const y = h * (1 - (0.13 + 0.78 * (v + 20) / 60)); x.fillRect(w * 0.58, y - 2, w * 0.12, 4); x.textAlign = 'right'; x.fillText(String(v).replace('-', '−'), w * 0.40, y); } }, { in: f, at: [0, 0.012, 0.08 + 0.775], rot: [Math.PI / 2, 0, 0], px: 200 }); const t = K.thermometer(1.55, { in: f, at: [0, 0, 0.08], r: 0.045 }); K.contact(0.35, { in: f }); K.keep(K.group({ at: [k * 2.6, -1.9, 0.86] }), 0.34, 0.1, 1.72); return t; });
      const bal = K.group({ at: [0, -2.1, 0] }), beam = K.group({ in: bal, at: [0, 0, 1.12] }); K.cyl(0.20, 0.05, 'castIron', { in: bal }); K.cyl(0.032, 1.10, 'brass', { in: bal }); K.rod([-0.78, 0, 0], [0.78, 0, 0], 0.024, 'brass', { in: beam }); const pans = [-1, 1].map(k => { const f = K.group({ in: beam, at: [k * 0.78, 0, 0] }); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => K.rod([0, 0, 0], [a * 0.21, b * 0.21, -0.28], 0.006, 'steel', { in: f })); const bx = K.box([0.44, 0.44, 0.44], 'glass', { in: f, at: [0, 0, -0.50], bevel: 0.01, m: { opacity: 0.16, color: '#FFFFFF' } }); void bx; const sw = K.swarm(60, 0.026, 'glow', { in: f, seg: 8, cast: false, order: 6, m: { color: '#FFFFFF' } }); return { f, sw }; }); bal.scale.setScalar(1.25); K.keep(bal, 2.1, 0.5, 1.3);
      const mT = K.meter('AIR IN THE TOWN', { at: [tx + q.dir * 1.32, -2.05, 0], w: 1.22, h: 0.60, tilt: 0.25 }), ts = trueStrip(K, f0, f1, y0 - 0.012, -0.62, 0.50, nar ? 'the same air at its true height' : 'the same air drawn at its true height'), X = Float64Array.from({ length: 241 }, (_, i) => x0 + W * i / 240), cumC = new Float64Array(241), cumW = new Float64Array(241); let last = 0, ph = 0;
      return s => {
        const P = s.p, t = s.ta, dt = t < last ? 0 : t - last; last = t; ph += dt; const Q = sidesOf(P), H = GATE.H / 1000, on = s.gh > 0 || s.pt > 0, dep = x => coldAt(s, x * 100) / 1000, nose = noseNow(s) / 100, eq = P.A === P.B, st = stormOf(P), lifts = ready3(s) ? 1 : s.gh / gateStop();
        const cCold = airColour(Q.Tc), cWarm = airColour(eq ? Q.Tc + 0.01 : Q.Tw), done = !!s.fin; co.tone(eq ? cCold : cCold.map((v, i) => v * 0.55 + [52, 120, 232][i] * 0.45), eq ? 0.42 : 0.74, eq ? 0.10 : 0.30); wa.tone(cWarm, 0.44, 0.10); co.set(() => 0.012, x => 0.012 + dep(x) * HC); wa.set(x => 0.012 + dep(x) * HC, () => 0.012 + H * HC); const mix = eq ? 0 : mixEdge(P, s.pt > 0 ? gateStop() : s.gh) / 1000; mx.set(x => { const d = dep(x); return d > 0.02 && d < H - 0.02 ? 0.012 + Math.max(0, d - mix / 2) * HC : 0; }, x => { const d = dep(x); return d > 0.02 && d < H - 0.02 ? 0.012 + Math.min(H, d + mix / 2) * HC : 0; }); mx.visible = mix > 0.01 && on;
        gate.position.z = clamp(t / 1.1, 0, 1) * 2.2; gate.visible = t < 1.4; gm.opacity = 0.42 * (1 - clamp((t - 0.6) / 0.7, 0, 1)); gate.children.forEach((o, i) => { if (i) o.visible = t < 1.0; });
        // each speck stays in its own air: cold ones keep their place behind the nose, warm ones the share of warm air beyond them
        { let a = 0, b = 0; cumC[0] = cumW[0] = 0; for (let i = 1; i <= 240; i++) { const d = dep((X[i] + X[i - 1]) / 2), h = X[i] - X[i - 1]; a += d * h; b += (H - d) * h; cumC[i] = a; cumW[i] = b; } cC.setRGB(cCold[0] / 255 * 0.55, cCold[1] / 255 * 0.62, cCold[2] / 255 * 0.95, T.SRGBColorSpace); cW.setRGB(Math.min(1, cWarm[0] / 255 * 1.0), cWarm[1] / 255 * 0.72, cWarm[2] / 255 * 0.5, T.SRGBColorSpace); if (eq) cW.copy(cC); const nc = Math.round(NP / 2), end = Q.dir > 0; for (let i = 0; i < NP; i++) { const cold = i < nc, cum = cold ? cumC : cumW, full = H * W, v = hsh(i, 61) * full * 0.62, left = cold === end; const fresh = cold && s.pt > 0 ? 0 : 0; void fresh; const tot = cum[240], u = cold ? (left ? tot - v : v) : (left ? v : tot - v); if (u < 0 || u > tot) { dots.at(i, 0, 0, -9, 0.001); continue; } const x = placeIn(cum, X, u), d = dep(x), r = clamp(hsh(i, 62) + 0.02 * Math.sin(ph * 1.7 + i * 2.4), 0.02, 0.98), z = cold ? r * d : d + r * (H - d); if ((cold ? d : H - d) < 0.03) { dots.at(i, 0, 0, -9, 0.001); continue; } dots.at(i, x + 0.02 * Math.sin(ph * 1.3 + i), GY0 - 0.02, 0.012 + z * HC, 1); dots.tint(i, cold ? cC : cW); } dots.done(NP); }
        const amp = st.cloud ? smooth(0.25, 0.8, lifts) : 0, grow = smooth(0.2, 1, lifts); cl.position.set(nose, (GY0 + GY1) / 2, 0); cl.visible = amp > 0.01; if (st.cloud) { cl.u.zb = st.base / 1000 * HC; cl.u.zt = (st.base + (st.top - st.base) * (0.35 + 0.65 * grow)) / 1000 * HC; cl.u.amp = amp * 1.25; cl.u.anv = st.storm ? smooth(0.7, 1, lifts) : 0; cl.drift(-ph * 0.012, 0, -ph * 0.03); }
        const wet = st.cloud && st.mm > 0.2 ? smooth(0.7, 1, lifts) : 0; [rn, sn].forEach((r, k) => { r.position.set(nose - 0.12 * Q.dir, 0, 0); r.scale.z = Math.max(0.05, (st.base || 1000) / 1000 * HC); r.step(ph, (st.snow ? 1 : 0) === k ? wet : 0, k ? 0.35 : 2.2, 0); });
        { const f = st.storm && lifts > 0.9 ? ph * 0.55 : 0, k = Math.floor(f), u = f - k, lit = f > 0 && u < 0.16 && s.fin; let a = [nose + 0.10 * Q.dir * (hsh(k, 71) - 0.5), GY0 + 0.25 + 1.6 * hsh(k, 72), (st.base || 0) / 1000 * HC + 0.25]; const z0 = a[2]; bolt.forEach((b, i) => { if (!lit) return hide(b); const z = z0 * (1 - (i + 1) / 8), c = [a[0] + (hsh(k * 9 + i, 73) - 0.5) * 0.20, a[1], Math.max(0.02, z)]; b.set(a, c).power(1); a = c; }); fl.position.set(nose, 0.2, z0 + 0.5); fl.material.opacity = lit ? 0.85 : 0; }
        lift.forEach((a, i) => { if (eq || !on || !done) return hide(a); const R = gateReach(P) / 100, d0 = -0.35 + i * 0.42 * (R / 5.5), at = d => { const x = nose - d * Q.dir; return [x, GY0 - 0.06, 0.10 + dep(x) * HC]; }, u = 0.10 * Math.sin(ph * 2 + i); a.set(at(d0 + u * 0.3), at(d0 + 0.36 * (R / 5.5) + u * 0.3)); }); slide.forEach((a, i) => { if (eq || !on || !done) return hide(a); const x = nose - Q.dir * (1.1 + 1.5 * i); a.set([x, GY0 - 0.06, 0.09], [x + 0.7 * Q.dir, GY0 - 0.06, 0.09]); });
        th[0].read(P.A, -20, 40); th[1].read(P.B, -20, 40); const show = done || eq && on, dA = density(P.A), dB = density(P.B); bal.visible = true; beam.rotation.y = show ? clamp((dB - dA) * 2.2, -0.30, 0.30) * clamp((s.ta - 0) / 2, 0, 1) : 0; pans.forEach((o, k) => { o.f.rotation.y = -beam.rotation.y; const n = show ? Math.round(44 * (k ? dB : dA) / 1.2) : 0; for (let i = 0; i < 60; i++) { if (i >= n) { o.sw.at(i, 0, 0, -9, 0.001); continue; } o.sw.at(i, (tri(hsh(i, 81 + k) * 2 + ph * 0.10) - 0.5) * 0.38, (tri(hsh(i, 83 + k) * 2 + ph * 0.13) - 0.5) * 0.38, -0.50 + (tri(hsh(i, 85 + k) * 2 + ph * 0.11) - 0.5) * 0.38, 1); o.sw.tint(i, (k ? P.B : P.A) <= (k ? P.A : P.B) && !eq ? cC : eq ? cC : cW); } o.sw.done(60); });
        const w = coldNow(s); mT.show(T0s(w.T), '°C', '#FFB27A', w.rain > 0.3 ? (st.snow ? 'snow' : 'rain ' + w.rain.toFixed(0) + ' mm/h') : 'wind ' + w.wind.toFixed(0) + ' m/s');
        ts.draw([nose.toFixed(2), Q.Tc, Q.Tw, s.gh.toFixed(2)].join(), (x, px, pz, Wd) => { x.fillStyle = 'rgb(' + cWarm.map(Math.round) + ')'; x.fillRect(0, pz(6), Wd, pz(0) - pz(6)); x.fillStyle = 'rgb(' + cCold.map(v => Math.round(v * 0.8)) + ')'; x.beginPath(); x.moveTo(0, pz(0)); for (let i = 0; i <= 200; i++) { const X0 = f0 + (f1 - f0) * i / 200; x.lineTo(px(X0), pz(dep(X0))); } x.lineTo(Wd, pz(0)); x.fill(); });
        if (st.cloud && lifts > 0.5) K.sc.sun.intensity = (K.sc.sun._k1 || (K.sc.sun._k1 = K.sc.sun.intensity)); 
      };
    }, { id: 'gate' + q.dir, focus: [(f0 + f1) / 2, 0, 0.8], radius: 7.5, refit: true, frame: nar ? (told && !same ? [[q.dir > 0 ? 3.0 : -9.7, -2.6, -0.9], [q.dir > 0 ? 9.7 : -3.0, -1.0, 5.8]] : [[-3.4, -2.6, -0.9], [3.6, -1.0, 3.0]]) : [[f0 + 0.1, -2.6, -0.88], [f1 - 0.1, -1.0, 5.7]], view: { theta: -1.57, phi: 0.12 } });
    G.draw(g, S, sc, {}); const LB = [], nx = noseNow(S) / 100, hot = p.A > p.B; if (!going) { LB.push({ at: [-2.6, GY0, 1.2], text: 'left air', side: 't', r: 34 }, { at: [2.6, GY0, 1.2], text: 'right air', side: 't', r: 34 }); if (!nar) LB.push({ at: [0, GY0, 1.55], text: 'the gate, 6 km high', side: 't', r: 30 }); } else if (told && !same) { if (!nar) LB.push({ at: [nx - q.dir * 2.4, GY0, coldAt(S, (nx - q.dir * 2.4) * 100) / 1000 * HC * 0.55], text: 'colder, heavier air slides under', side: q.dir > 0 ? 'l' : 'r', r: 60 }); if (st.cloud) LB.push({ at: [nx, GY0, Math.min(3.0, st.top / 1000 * HC * 0.8)], text: st.storm ? 'warm, damp air thrown up' : 'warm air lifted: cloud', side: q.dir > 0 ? 'l' : 'r', r: 40 }); else LB.push({ at: [nx - q.dir * 0.4, GY0, 0.8], text: 'dry air lifted: no cloud', side: 't', r: 30 }); } if (told && !same) LB.push({ at: [q.dir * 0.0 + (hot ? 0.95 : -0.95), -2.1, 0.75], text: nar ? 'heavier' : 'one box of each air: the cold one is heavier', side: 'b', r: 20 }); LB.push({ at: [q.dir * TOWNX / 100, -1.75, 0.5], text: 'the town', side: 't', r: 14 }); G.labels(g, S, LB);
    const rd = v => 0.08 + 1.55 * (0.13 + 0.78 * (v + 20) / 60); if (!going) { G.handle(g, S, [-2.6, -1.95, rd(p.A)], 'TA', { r: 13 }); G.handle(g, S, [2.6, -1.95, rd(p.B)], 'TB', { r: 13 }); } if (told && ready3(S)) G.handle(g, S, [nx, -1.02, 0.10], 'nose', { r: 15 });
    const w = coldNow(S), far = Math.max(0, -w.d), txt = same ? (told ? 'Equal airs: neither slides, and nothing moves' : 'Left ' + T0s(p.A) + ' °C, right ' + T0s(p.B) + ' °C, with a gate between') : !going ? 'Left ' + T0s(p.A) + ' °C, right ' + T0s(p.B) + ' °C, with a gate between' : !told ? 'The gate is up: ' + S.gh.toFixed(1) + ' h' : S.pt > 0 ? (w.passed ? 'The cold front has passed the town: ' + T0s(w.T) + ' °C' + (w.rain > 0.3 ? ', and it pours' : '') : 'The cold front is ' + far.toFixed(0) + ' km from the town') : (hot ? 'The right air slid under; the left air was lifted' : 'The left air slid under and lifted the right air') + (st.storm ? ': a storm' : ''); void HC;
    K0.header(g, txt, 'heights drawn 42 times too tall' + (!nar ? ' · there is no such gate, but airs do meet like this' : '') + (S.pt > 0 ? ' · ' + S.pt.toFixed(1) + ' h of pushing at ' + p.push + ' km/h' : ''));
  }

  /* ============================================================
     4 · THE PICNIC — metres; we look south, so the west, where the front comes from, is on the right.
     On the table: a model of 1,600 km of country, 1 m for 640 km; its heights 20 times too tall
     ============================================================ */
  const WP = p => p.setup ? { far: p.far, hour: p.hour, speed: p.vf, T: p.T, Td: Math.min(p.T, p.dew) } : p;      // the picnic's own numbers, out of the lab's
  const MW = 2.5, KX = MW / 1600, KZ = KX * 20, TZ = 0.62, FAR0 = 1480, MD = 0.16;      // the front stands 1,480 km from the left end at hour 0
  const mx4 = km => (km / 1600 - 0.5) * MW, spotKm = p => FAR0 - p.far, hoursMax = p => Math.min(72, Math.max(6, hourAt(p, -50))), rate4 = p => Math.max(2, hoursMax(p) / 26), frontNow = S => S.p.far - S.p.vf * S.wh;      // km from the blanket to the front
  /* the sky overhead as amounts, each layer blending into the next over about 60 km */
  function skyMix(p, d) { const o = { streak: 0, veil: 0, halo: 0, sheet: 0, dark: 0, low: 0, rain: 0 }, n = 7; for (let i = 0; i < n; i++) { const s = skyAt(p, d + (i - 3) * 14), w = 1 / n; if (s.kind === 'cirrus') o.streak += w * Math.min(1, s.cover / 0.3); if (s.kind === 'cirrostratus') { o.veil += w * s.cover / 0.8; o.halo += w * s.cover / 0.8; o.streak += w * 0.35; } if (s.kind === 'altostratus') { o.sheet += w * s.cover; } if (s.kind === 'nimbostratus') { o.sheet += w; o.dark += w; } if (s.kind === 'stratocumulus') o.low += w; o.rain += w * s.rain; } return o; }
  const clockWord = c => { const h = Math.floor(c + 1e-6) % 24; return h === 12 ? 'noon' : h === 0 ? 'midnight' : (h % 12 || 12) + (h < 12 ? ' am' : ' pm'); }, dayWord = h => ['today', 'tomorrow', 'the day after'][Math.min(2, Math.floor((NOW + h) / 24))] || 'in three days', whenWord = h => clockWord((NOW + h) % 24) + ' ' + (h >= 64 ? 'in three days' : dayWord(h));
  const skyWords = w => w.kind === 'none' ? (w.sun > 0 ? 'clear blue sky' : 'clear and starry') : w.kind === 'cirrostratus' ? 'a thin white veil' + (w.sun > 8 ? ', with a ring round the Sun' : '') : w.rain > 0.1 ? (w.snow ? 'low grey cloud and steady snow' : 'low grey cloud and steady rain') : CLOUDS[w.kind];
  function drawWarm(S, g) {
    const p = WP(S.p), K0 = kit(), G = window.GL3, A = window.A3_6D, nar = tall(g), told = !!S.fin, going = S.ta > 0, w0 = warmTown(p, S.wh);
    const sc = G.scene(S, 'picnic' + nar, K => {
      const T = K.T, sky = A.skyAt(K, { land: 0.92, cloud: 0, el: 30, az: 0 }), ice = A.highIce(K, { sky }), oc = A.overcast(K, { sky }); const land = A.land(K, { at: [0, 5.2, 0], w: 26, d: 14, nx: 150, ny: 90, base: -0.6, h: (u, v) => 0.9 * A.smooth(0.42, 1, v) * (A.fbm(u * 5, v * 4, 4, 3) - 0.30), tint: (u, v, z, s, n) => { const f = A.fbm(u * 150, v * 80, 3, 9), k = 0.72 + 0.44 * n; let c = A.mix3([84, 124, 48], [132, 154, 76], A.fbm(u * 10, v * 7, 3, 12)); c = A.mix3(c, [56, 90, 34], f * 0.65); return [c[0] * k, c[1] * k, c[2] * k]; }, px: 2400, grain: 60 });
      const tr = []; for (let i = 0; i < 46; i++) { const x = (A.hash(i, 1, 91) - 0.5) * 24, y = 6 + 5 * A.hash(i, 2, 91); tr.push([x, y, land.z(x, y - 5.2) - 0.02, 1.0 + 0.9 * A.hash(i, 3, 91), A.hash(i, 4, 91) > 0.45 ? 1 : 0]); } [[-4.4, 3.4, 2.3, 1], [4.7, 3.8, 2.6, 1]].forEach(t => tr.push([t[0], t[1], land.z(t[0], t[1] - 5.2), t[2], t[3]])); const tg = K.group(); A.trees(K, tr, { in: tg, fine: true }); A.town(K, { at: [2.4, 6.6, land.z(2.4, 1.4) - 0.01], s: 0.28, seed: 9 });
      { const n = 1500, bl = K.swarm(n, new T.ConeGeometry(0.006, 1, 3).rotateX(Math.PI / 2).translate(0, 0, 0.5), 'matt', { cast: false, m: { color: '#FFFFFF' } }), e = new T.Euler(), Q = new T.Quaternion(), c = new T.Color(); for (let i = 0; i < n; i++) { const x = (A.hash(i, 1, 92) - 0.5) * 6.5, y = 0.35 + 2.6 * A.hash(i, 2, 92) ** 1.4; e.set((A.hash(i, 3, 92) - 0.5) * 0.7, (A.hash(i, 4, 92) - 0.5) * 0.7, 0); Q.setFromEuler(e); bl.at(i, x, y, 0, [1, 1, 0.10 + 0.16 * A.hash(i, 5, 92)], Q); c.setHSL(0.22 + 0.06 * A.hash(i, 6, 92), 0.5, 0.26 + 0.18 * A.hash(i, 7, 92)); bl.tint(i, c); } bl.done(); }
      // the blanket and the basket, on the grass behind the table
      const pic = K.group({ at: [-1.05, 1.55, 0.06], rot: [0.03, 0, 0.18] }); { const s = K.screen(1.3, 1.0, { in: pic, at: [0, 0, 0.012], px: 512, lit: false }); s.paint('b', (x, w, h) => { x.fillStyle = '#F6F1E6'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(204,44,52,.62)'; for (let i = 0; i < 10; i += 2) { x.fillRect(i * w / 10, 0, w / 10, h); } for (let j = 0; j < 8; j += 2) x.fillRect(0, j * h / 8, w, h / 8); }); const b = K.box([0.34, 0.22, 0.17], 'wood', { in: pic, at: [0.28, 0.12, 0.10], bevel: 0.02, m: { color: '#A9763E' } }); void b; K.mesh(new T.TorusGeometry(0.13, 0.010, 8, 30, Math.PI), 'wood', { in: pic, at: [0.28, 0.12, 0.18], rot: [Math.PI / 2, 0, 0], m: { color: '#8A5C2E' } }); [[-0.30, 0.1, '#FFFFFF'], [-0.12, -0.2, '#FFFFFF']].forEach(([a, y, c]) => K.cyl(0.085, 0.010, 'ceramic', { in: pic, at: [a, y, 0.015], m: { color: c } })); K.sphere(0.035, 'gloss', { in: pic, at: [-0.30, 0.1, 0.055], m: { color: '#C8362E' } }); K.cyl(0.03, 0.10, 'glass', { in: pic, at: [0.02, 0.15, 0.012] }); }
      // the table with the model on it
      K.box([MW + 0.12, 0.34, 0.035], 'wood', { at: [0, 0.03, TZ - 0.0475], bevel: 0.006, m: { color: '#9A7146' } }); [-1, 1].forEach(k => [-1, 1].forEach(j => K.rod([k * (MW / 2 - 0.12), 0.03 + j * 0.12, 0], [k * (MW / 2 - 0.12), 0.03 + j * 0.10, TZ - 0.05], 0.022, 'wood', { m: { color: '#7E5A36' } })));
      const mod = A.land(K, { at: [0, MD / 2 - 0.02, TZ], w: MW, d: MD, nx: 200, ny: 14, base: -0.028, h: (u, v) => 0.004 * A.fbm(u * 60, v * 5, 3, 5), tint: country(A, 71), cut: { s: A.strata({ s: 0.006, len: 40 }), e: A.strata({ s: 0.006, len: 3 }), w: A.strata({ s: 0.006, len: 3 }) }, px: 2400, grain: 60, bump: 0.5 }); void mod; const y0 = -0.02, y1 = MD - 0.02, z0 = TZ + 0.006;
      const wa = airSlab(K, 200, -MW / 2, MW / 2, y0, y1, '#FFB070', 0.42, 0.0, 3), co = airSlab(K, 200, -MW / 2, MW / 2, y0, y1, '#5C98E8', 0.70, 0.26, 4), cl = A.cloud(K, { size: [MW, MD, 0.34], at: [0, MD / 2 - 0.02, z0], ns: 0.085, dens: 60, steps: 48, soft: 0.5, order: 6, shade: '#7C8AA2', u: { fx: 0, lcl: 0.4, damp: 1, on: 1 }, shape: 'float kx = ' + KX.toFixed(6) + ', kz = ' + KZ.toFixed(6) + ', d = (fx - p.x) / kx, h = p.z / kz; if (d < -4.0) { float cu = smoothstep(lcl, lcl + 0.15, h) * smoothstep(lcl + 1.6, lcl + 0.9, h) * smoothstep(0.35, 0.75, 0.5 + 0.28 * sin(p.x * 31.0) + 0.24 * sin(p.x * 53.0 + 1.0)) ; return on * damp * cu * 0.75; } float r = d / 300.0 * (1.0 + d / 1200.0), b = max(max(r, lcl), 0.25); if (d > 1300.0 || (r < lcl && damp < 0.01)) return 0.0; float th = mix(4.2, 0.45, smoothstep(0.0, 900.0, d)), k = mix(1.25, 0.62, smoothstep(350.0, 1150.0, d)); if (b > 8.0) k *= 0.55 + 0.6 * step(0.35, fract(p.x * 17.0)); return on * k * mix(0.55, 1.0, damp) * smoothstep(b - 0.05, b + 0.25, h) * smoothstep(b + th, b + th * 0.72, h);' });
      const NR = 420, rs = K.swarm(NR, new T.CylinderGeometry(0.0015, 0.0015, 0.024, 4).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: '#1F5FB4', transparent: true, opacity: 1 }), { cast: false, receive: false, order: 5 }), sign = K.group(); { K.box([0.012, MD + 0.012, 0.004], 'gloss', { in: sign, at: [0, MD / 2 - 0.02, z0 + 0.004], bevel: 0, m: { color: '#D8332B' } }); for (let i = 0; i < 3; i++) K.mesh(new T.CircleGeometry(0.018, 20, -Math.PI / 2, Math.PI).rotateZ(Math.PI), new T.MeshBasicMaterial({ color: '#D8332B', side: T.DoubleSide }), { in: sign, at: [-0.005, 0.005 + i * 0.055, z0 + 0.007], cast: false }); const pole = K.cyl(0.0035, 0.17, 'steel', { in: sign, at: [0, y0 - 0.004, z0] }); void pole; const f = new T.Shape(); f.moveTo(0, 0); f.lineTo(-0.075, 0.022); f.lineTo(0, 0.044); K.mesh(new T.ShapeGeometry(f), new T.MeshBasicMaterial({ color: '#E0392F', side: T.DoubleSide, toneMapped: false }), { in: sign, at: [0, y0 - 0.006, z0 + 0.12], rot: [Math.PI / 2, 0, 0], cast: false }); }
      const mk = K.group(); K.cyl(0.0035, 0.33, 'steel', { in: mk, at: [0, y0 - 0.006, z0] }); { const f = K.screen(0.075, 0.055, { in: mk, at: [0.040, y0 - 0.006, z0 + 0.30], rot: [Math.PI / 2, 0, 0], px: 128, side: T.DoubleSide }); f.paint('f', (x, w, h) => { x.fillStyle = '#F6F1E6'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(204,44,52,.75)'; for (let i = 0; i < 6; i += 2) x.fillRect(i * w / 6, 0, w / 6, h); for (let j = 0; j < 4; j += 2) x.fillRect(0, j * h / 4, w, h / 4); }); }
      const near = A.rain(K, 700, { w: 5.5, d: 3.4, at: [0, 1.6], z0: 0, z1: 3.4, r: 0.0022, len: 0.16, alpha: 0.42 }), nsn = A.rain(K, 700, { snow: true, w: 5.5, d: 3.4, at: [0, 1.6], z0: 0, z1: 3.4, r: 0.010 }), wd = A.snowOn(tg); let last = 0, ph = 0;
      return s => {
        const P = WP(s.p), t = s.ta, dt = t < last ? 0 : Math.max(0, t - last); last = t; ph += dt; const d = frontNow(s), w = warmTown(P, s.wh), m = skyMix(P, d), el = w.sun, day = smooth(-7, 6, el), a = (w.clock - 12) * 15 * RAD, e = Math.max(-0.2, el * RAD); sky.sunDir.set(Math.cos(e) * Math.sin(a), Math.cos(e) * Math.cos(a), Math.sin(e)); sky.at(0.03, 0, 0, 0); sky.night(1 - day, smooth(-14, -3, el));
        const hot = m.sheet + m.low; ice.set({ streak: m.streak * (1 - m.sheet), veil: Math.max(m.veil, m.sheet * 0.9 * (1 - m.dark)), halo: m.halo * (1 - m.sheet), day, e: s.wh * 0.05 }); oc.set({ cover: clamp(m.sheet * 1.0 + m.low * 0.52, 0, 1), dark: 0.22 * m.sheet * (1 - m.dark) + 0.62 * m.dark, rain: clamp(m.rain / 1.2, 0, 1) * 0.75, e: s.wh * 0.22, day: Math.max(0.03, day) }); void hot; const wet = clamp(m.rain / 0.8, 0, 1); near.step(ph, w.snow ? 0 : wet, 6.0, 0.10); nsn.step(ph, w.snow ? wet : 0, 0.7, 0.3); wd(w.snow ? 0.6 * wet : 0); mk.position.x = mx4(spotKm(P));
        const fx = mx4(spotKm(P) + d), open = !!s.fin, lcl = LCL(P.T, Math.min(P.T, P.Td)) / 1000, dm = dampOf(P), top = 0.32; sign.position.x = clamp(fx, -MW / 2, MW / 2); sign.visible = fx > -MW / 2 && fx < MW / 2; co.visible = wa.visible = open; if (open) { const h = x => clamp(rampKm((fx - x) / KX), 0, top / KZ) * KZ; co.tone([84, 146, 226], 0.66, 0.24); wa.tone([250, 166, 92], 0.40, 0); co.set(() => z0, x => z0 + h(x)); wa.set(x => z0 + h(x), () => z0 + top); } cl.visible = open; cl.u.fx = fx; cl.u.lcl = lcl; cl.u.damp = dm;
        const rr = open ? clamp(warmRate(P) / 1.2, 0, 1) : 0, nr = Math.round(NR * rr); for (let i = 0; i < NR; i++) { const dd = 480 * hsh(i, 91), x = fx - dd * KX; if (i >= nr || x < -MW / 2 || x > MW / 2) { rs.at(i, 0, 0, -9, 0.001); continue; } const b = Math.max(rampKm(dd), lcl, 0.25) * KZ + 0.004, f = (hsh(i, 92) + ph * 0.9) % 1; rs.at(i, x, y0 + MD * hsh(i, 93), z0 + b * (1 - f), 1); } rs.done(NR);
      };
    }, { id: 'picnic', focus: [0, 0.6, 0.5], radius: 4.5, frame: nar ? [[-1.32, -0.02, 0.56], [1.32, 0.02, 2.5]] : [[-1.36, -0.02, 0.56], [1.36, 0.02, 1.86]], view: { theta: -1.57, phi: -0.36 } });
    G.draw(g, S, sc, {}); const d = frontNow(S), LB = [], fx = mx4(spotKm(p) + d); LB.push({ at: [mx4(spotKm(p)), -0.03, TZ + 0.34], text: 'your picnic', side: 't', r: 10 }); if (fx > -MW / 2 && fx < MW / 2) LB.push({ at: [fx, -0.03, TZ + 0.012], text: 'warm front', side: 'b', r: 8 }); if (told && !nar) { const x = fx - 760 * KX; if (x > -MW / 2 + 0.1) LB.push({ at: [x, -0.02, TZ + rampKm(700) * KZ * 0.4], text: 'cold air, a long low wedge', side: 'b', r: 12 }); } G.labels(g, S, LB);
    if (!going) G.handle(g, S, [mx4(spotKm(p)), -0.03, TZ + 0.012], 'spot', { r: 14 }); if (told) G.handle(g, S, [clamp(fx, -MW / 2, MW / 2), -0.03, TZ + 0.012], 'front', { r: 14 });
    const w = w0, ev = warmEvents(p), pic = S.wh >= p.hour && S.wh < p.hour + 4 && going && !told, sky1 = skyWords(w); K0.header(g, !going ? 'A warm front is ' + fmtN(p.far) + ' km to the west, moving ' + p.speed + ' km/h' : pic ? 'Picnic time: ' + skyWords(warmTown(p, p.hour)) : S.scrub || !told ? sky1[0].toUpperCase() + sky1.slice(1) : ev.rain == null ? 'The front has come through without a drop' : 'Rain began ' + (ev.front - Math.max(0, ev.rain)).toFixed(0) + ' h before the front came', (going ? whenWord(S.wh) + (d > 0 ? ' · the front is ' + fmtN(d) + ' km away' : ' · the front has passed') : 'we look south; picnic at ' + whenWord(p.hour)) + (nar ? '' : ' · model: heights 20 times too tall'));
  }

  /* ============================================================
     5 · ONE FRONT CATCHES ANOTHER — 1 unit = 100 km; heights 64 times too tall; the view travels with the fronts
     ============================================================ */
  const HO = 0.64, VK = 0.030, ARM = 0.55, OY0 = -1.0, midAt = (p, t) => { const s = warmStrip(p, t); return s.lifted ? s.xc : (s.xc + s.xw) / 2; };
  /* the underside of the warm air at x km, in km */
  function warmLow(s, x) { const m = (LENS.c + LENS.w) / s.k; return s.base + (x < s.xc ? (s.xc - x) / LENS.c * m : x > s.xw ? (x - s.xw) / LENS.w * m : 0); }
  const townKm = p => p.gap + 200;
  function drawOcc(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_6D, nar = tall(g), told = !!S.fin, going = S.ta > 0, s0 = warmStrip(p, S.oh), X0 = midAt(p, S.oh), still = !p.vc && !p.vw;
    const F = nar ? 5.0 : 8.4, sc = G.scene(S, 'occ' + nar, K => {
      const T = K.T, sky = A.skyAt(K, { land: 0.92, cloud: 0, el: 36, az: 200 }), oc = A.overcast(K, { sky }), W = 34, y0 = -2.7, D = 9.5; sky.at(0.25, 0, 0, 0); const land = A.land(K, { at: [0, y0 + D / 2, 0], w: W, d: D, nx: 60, ny: 20, base: -7, h: () => 0, tint: country(A, 63), cut: { s: A.strata({ s: 0.13, len: 26 }) }, px: 2800, grain: 44, bump: 0.8 }); [land.map, land.face.s.material.map].forEach(m => { m.wrapS = T.MirroredRepeatWrapping; m.needsUpdate = true; });
      const cold = airSlab(K, 260, -W / 2, W / 2, OY0, 1.9, '#3F7FE0', 0.72, 0.30, 4), cool = airSlab(K, 260, -W / 2, W / 2, OY0, 1.9, '#7DB6EC', 0.70, 0.28, 4), warm = airSlab(K, 260, -W / 2, W / 2, OY0, 1.9, '#FFA552', 0.62, 0.20, 5), NP = nar ? 420 : 700, dots = K.swarm(NP, nar ? 0.042 : 0.036, 'glow', { seg: 8, cast: false, order: 7, m: { color: '#FFFFFF' } }), cA = new T.Color('#1E5AC8'), cB = new T.Color('#4E9AD8'), cW = new T.Color('#F0641E');
      const cl = A.cloud(K, { size: [2 * F + 1, 2.9, 8.2], at: [0, 0.45, 0.02], ns: 1.7, dens: 6, steps: 64, soft: 0.55, order: 6, shade: '#6E7F99', u: { xc: 0, xw: 1, bs: 0, tp: 2.7, m: 1, old: 1, lif: 0 }, shape: 'float z = p.z / ' + HO.toFixed(3) + ', lo = bs + (p.x < xc ? (xc - p.x) * m : p.x > xw ? (p.x - xw) * m * 0.5 : 0.0), h = z - max(lo, 0.7); if (h < 0.0 || lo > tp) return 0.0; float ra = smoothstep(xw - 0.3, xw + 0.5, p.x) * smoothstep(xw + 13.0, xw + 5.0, p.x) * smoothstep(3.0, 1.8, h) * smoothstep(0.0, 0.25, h), bw = 0.42 + 0.10 * sin(p.z * 5.0 + p.y * 2.0) + 0.07 * sin(p.z * 11.0 + p.y * 5.0), cb = max(0.0, 1.0 - pow(abs(p.x - xc + 0.10 + 0.16 * h) / bw, 2.0)) * smoothstep(tp + 0.4, tp - 0.4, z) * 1.3, le = lif * smoothstep(0.0, 0.3, h) * smoothstep(tp + 0.3, tp - 0.8, z) * smoothstep(5.5, 2.0, abs(p.x - xc - 0.8)) * 0.95; return old * 1.15 * max(max(ra, cb), le);' });
      const NR = 700, rs = K.swarm(NR, new T.CylinderGeometry(0.010, 0.010, 0.17, 4).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: '#DCEBFA', transparent: true, opacity: 0.8, depthWrite: false }), { cast: false, receive: false, order: 6 });
      // the forecasters' signs, laid on the ground: blue teeth, red bumps, and both in purple
      const sign = (kind, col) => { const F0 = K.group(), f = K.group({ in: F0, at: [0, -2.66, 0.03] }), f1 = K.group({ in: f, at: [0, 2.66, 0] }); f.rotation.x = 0.55; const len = 1.60, n = 3; K.box([0.10, len, 0.02], 'glow', { in: f1, at: [0, OY0 - 0.08 - len / 2, 0.02], bevel: 0, cast: false, m: { color: col } }); for (let i = 0; i < n; i++) { const y = OY0 - 0.28 - i * len / n, tooth = kind === 'c' || kind === 'o' && i % 2 === 0; const sh = new T.Shape(); if (tooth) { sh.moveTo(0, -0.24); sh.lineTo(0.42, 0); sh.lineTo(0, 0.24); sh.closePath(); } else sh.absarc(0, 0, 0.24, -Math.PI / 2, Math.PI / 2, false); K.mesh(new T.ShapeGeometry(sh, 16), new T.MeshBasicMaterial({ color: col, side: T.DoubleSide, toneMapped: false }), { in: f1, at: [0.03, y, 0.045], cast: false }); } return F0; }, sC = sign('c', '#2E6BFF'), sW = sign('w', '#F03A30'), sO = sign('o', '#A646E0'), aC = K.arrow('#2E6BFF', 0.055), aW = K.arrow('#F03A30', 0.055), hide = a => a.set([0, 0, -9], [0, 0, -9.001]), lift = Array.from({ length: 3 }, () => K.arrow('#FF6A1E', 0.040));
      const towns = Array.from({ length: 5 }, (_, i) => A.town(K, { s: 0.20, seed: 5 + i })), trees = K.group(), TL = []; for (let i = 0; i < 150; i++) TL.push([-W / 2 + W * A.hash(i, 1, 83), -2.55 + 1.35 * A.hash(i, 2, 83), 0, 0.14 + 0.08 * A.hash(i, 3, 83), A.hash(i, 4, 83) > 0.5 ? 1 : 0]); const tA = K.group({ in: trees }), tB = K.group({ in: trees }); A.trees(K, TL, { mid: true, in: tA }); A.trees(K, TL, { mid: true, in: tB }); const ts = trueStrip(K, -F, F, y0 - 0.012, -0.62, 0.50, nar ? 'the same air at its true height' : 'the same air drawn at its true height'); let last = 0, ph = 0;
      return s => {
        const P = s.p, t = s.ta, dt = t < last ? 0 : t - last; last = t; ph += dt; const q = warmStrip(P, s.oh), x0 = midAt(P, s.oh), xx = km => (km - x0) / 100, km = x => x * 100 + x0, lid = LENS.lid, top = q.top, xc = xx(q.xc), xw = xx(q.xw), mid = (xc + xw) / 2;
        [land.map, land.face.s.material.map].forEach(m => { m.offset.x = (x0 / 100) / W; }); const sh = -(((x0 / 100) % W) + W) % W; tA.position.x = sh + W * 0; tB.position.x = sh + W; towns.forEach((o, i) => { const X = townKm(P) + (i - 2) * 800, a = xx(X), per = 40; let v = a; while (v < -per / 2) v += per; while (v > per / 2) v -= per; o.position.set(v, -1.75, 0); o.visible = Math.abs(v) < 15; });
        const low = x => { const v = warmLow(q, km(x)); return Math.min(v, lid); }; cold.set(() => 0.01, x => x <= mid ? 0.01 + Math.min(low(x), 9.2) * HO : 0.01); cool.set(() => 0.01, x => x > mid ? 0.01 + Math.min(low(x), 9.2) * HO : 0.01); warm.set(x => 0.01 + Math.min(low(x), top) * HO, x => 0.01 + (low(x) < top ? top : Math.min(low(x), top)) * HO);
        // specks: a third in each air; the warm ones keep their share of the warm air, height for height
        const n1 = Math.floor(NP * 0.28), n2 = Math.floor(NP * 0.62), kk = q.k; for (let i = 0; i < NP; i++) { const a = hsh(i, 101), b = hsh(i, 102), w = 0.02 * Math.sin(ph * 1.5 + i * 2.3); let x, z, c; if (i < n1 || i >= n2) { const left = i < n1; c = left ? cA : cB; const v = left ? P.vc : P.vw, sp = (((a * 14 - (x0 - v * s.oh) / 100 * 1) % 14) + 14) % 14; x = left ? xc - 0.02 - sp : xw + 0.02 + sp; const hgt = Math.min(low(x), 9.2); if (hgt < 0.25) { dots.at(i, 0, 0, -9, 0.001); continue; } z = (0.04 + 0.92 * b) * hgt; } else { c = cW; const g0 = q.width, H = q.top - q.base, area = g0 * H + kk * H * H / 2, r = b * area, h = kk > 0 ? (-g0 + Math.sqrt(g0 * g0 + 2 * kk * r)) / kk : r / g0; const hh = clamp(h, 0.06 * H, 0.97 * H), u = hh * kk / (LENS.c + LENS.w), L0 = q.xc - LENS.c * u, R0 = q.xw + LENS.w * u; x = xx(L0 + (0.02 + 0.96 * a) * (R0 - L0)); z = q.base + hh; } if (Math.abs(x) > 14) { dots.at(i, 0, 0, -9, 0.001); continue; } dots.at(i, x, OY0 - 0.02, 0.01 + z * HO + w, 1); dots.tint(i, c); } dots.done(NP);
        const mm = (LENS.c + LENS.w) / q.k; cl.u.xc = xc; cl.u.xw = xw; cl.u.bs = q.base; cl.u.tp = top; cl.u.m = mm; cl.u.lif = q.lifted ? 1 : 0; const old = q.lifted ? Math.exp(-(s.oh - meetHour(P)) / 60) : 1; cl.u.old = t > 0 ? old : 0.0; cl.visible = t > 0; cl.drift(-ph * 0.01, 0, 0);
        for (let i = 0; i < NR; i++) { const x = (hsh(i, 111) * 2 - 1) * F, r = t > 0 ? occRain(P, km(x), s.oh) : 0; if (hsh(i, 112) * 6 > r) { rs.at(i, 0, 0, -9, 0.001); continue; } const zt = Math.max(0.5, Math.max(low(x), 0.8) * HO), f = (hsh(i, 113) + ph * 1.1 * (1.6 / Math.max(1, zt))) % 1; rs.at(i, x, OY0 + 0.1 + 2.6 * hsh(i, 114), zt * (1 - f), 1); } rs.done(NR); oc.set({ cover: t > 0 ? 0.25 : 0.12, dark: 0.1, rain: 0, e: x0 / 1500 });
        sC.position.x = xc; sW.position.x = xw; sO.position.x = xc; sC.visible = sW.visible = !q.lifted; sO.visible = q.lifted; if (!q.lifted && P.vc > 0) aC.set([xc, OY0 - 1.0, 0.16], [xc + ARM + P.vc * VK, OY0 - 1.0, 0.16]); else hide(aC); if (!q.lifted && P.vw > 0) aW.set([xw, OY0 - 1.0, 0.16], [xw + ARM + P.vw * VK, OY0 - 1.0, 0.16]); else hide(aW);
        lift.forEach((a, i) => { if (!s.fin || !q.lifted) return hide(a); const x = xc - 0.4 + i * 0.8, z = 0.35 + 0.05 * Math.sin(ph * 2 + i); a.set([x, OY0 - 0.1, z * 0.6], [x, OY0 - 0.1, Math.max(0.7, q.base * HO * 0.82)]); });
        ts.draw([q.xc.toFixed(1), q.top.toFixed(2), x0.toFixed(0)].join(), (x, px, pz, Wd, Hd) => { const y = v => pz(v); x.fillStyle = '#7FB2EA'; x.fillRect(0, y(9), Wd, y(0) - y(9)); x.fillStyle = '#FF9A44'; x.beginPath(); const N = 160; for (let i = 0; i <= N; i++) { const X = -F + 2 * F * i / N; x.lineTo(px(X), y(top)); } for (let i = N; i >= 0; i--) { const X = -F + 2 * F * i / N; x.lineTo(px(X), y(Math.min(low(X), top))); } x.fill(); void Hd; });
      };
    }, { id: 'occ', focus: [0, 0, 0.8], radius: 9, refit: true, frame: [[-F + 0.1, -2.6, -0.9], [F - 0.1, -1.0, nar ? 5.8 : 6.6]], view: { theta: -1.57, phi: 0.20 } });
    G.draw(g, S, sc, {}); const LB = [], xx = km => (km - X0) / 100, xc = xx(s0.xc), xw = xx(s0.xw), z1 = OY0 - 1.0; if (!nar || !going) LB.push({ at: [Math.max(-F + 1.2, xc - 2.6), OY0, 1.0 * HO], text: 'cold air', side: 't', r: 24 }, { at: [Math.min(F - 1.0, xw + 3.4), OY0, 0.8 * HO], text: 'cool air', side: 'b', r: 26 }); LB.push({ at: [(xc + xw) / 2, OY0, (s0.base + (s0.top - s0.base) * 0.75) * HO], text: s0.lifted ? 'warm air, floating' : 'warm air', side: 't', r: 34 }); { const X = xx(townKm(p)); if (Math.abs(X) < F - 0.8 && !nar) LB.push({ at: [X, -1.75, 0.35], text: 'town A', side: 'b', r: 16 }); } G.labels(g, S, LB);
    if (!going) { G.handle(g, S, [xc + ARM + p.vc * VK, z1, 0.16], 'vc', { r: 13 }); G.handle(g, S, [xw + ARM + p.vw * VK, z1, 0.16], 'vw', { r: 13 }); G.handle(g, S, [xw, OY0 - 1.62, 0.05], 'gap', { r: 13 }); }
    const tm = meetHour(p), mmA = occMm(p, townKm(p), S.oh), ans = told ? S.fin.a : null; K0.header(g, !going ? 'A cold front, ' + p.vc + ' km/h, is ' + p.gap + ' km behind a warm front, ' + p.vw + ' km/h' : told ? (ans === 'lifted' ? 'The cold front caught up after ' + tm.toFixed(0) + ' h. The warm air floats overhead' : still ? 'Nothing moved: ' + mmA.toFixed(0) + ' mm of rain fell on town A' : ans === 'narrower' ? 'The warm strip has shrunk to ' + s0.width.toFixed(0) + ' km, and still touches the ground' : 'It never catches up: the warm strip is ' + s0.width.toFixed(0) + ' km wide') : s0.lifted ? 'Hour ' + S.oh.toFixed(0) + ': the fronts have met, and the warm air has left the ground' : 'Hour ' + S.oh.toFixed(0) + ': warm air touches ' + s0.width.toFixed(0) + ' km of ground', 'heights drawn 64 times too tall' + (nar ? '' : ' · the view travels with the fronts') + (going && !nar ? ' · 2 h each second' : ''));
  }

  /* ============================================================
     6 · THE NIGHT WATCH — 1 unit = 100 km; three stations, their papers, a flag on each, a siren
     ============================================================ */
  const TX0 = -0.9, TX1 = 12.1, RP = { x0: 0.35, x1: 11.15 }, TH0 = -12, FLAGC = ['#FFC24A', '#7CF0B0', '#FF8FD0'], hourX = h => RP.x0 + (RP.x1 - RP.x0) * (h - TH0) / (TRACKH - TH0), nightClock = h => { const m = Math.round(((18 + h) % 24 + 24) % 24 * 60) % 1440, a = Math.floor(m / 60); if (m === 720 || m === 0) return m ? 'noon' : 'midnight'; return (a % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (a < 12 ? ' am' : ' pm'); };
  const stationsOf = p => [p.sa, p.sb, p.sc], apart = v => { const s = v.slice(); return s; }, PY = -2.42, TILT = 0.46, rowH = nar => nar ? 1.42 : 0.92, rowZ = (i, nar) => -(i + 1) * (rowH(nar) + 0.09) - 0.06, desk = (x, z, y) => [x, PY + (y || 0) * Math.cos(TILT) + z * Math.sin(TILT), -0.12 + z * Math.cos(TILT) - (y || 0) * Math.sin(TILT)];
  const flagged = S => S.flags.map((h, i) => h == null ? null : [stationsOf(S.p)[i], h]).filter(Boolean), trackP = p => ({ front: p.front, strength: p.strength, visit: p.visit });
  void apart;
  function armSiren(S) { if (S.siren != null || S.th < TRACKH) return false; S.siren = { h: S.sirenAt }; S.rv = 0; return true; }      // h: null when the student sets none
  const revealH = S => { const a = arrivalD(trackP(S.p)); return a == null ? 26 : a + 3; }, nightHour = S => S.rv > 0 ? revealH(S) * Math.min(1, S.rv / 9) : null, shown = S => S.rv >= 9 * (revealH(S) - 3) / revealH(S);
  function trackStep(S, dt) { if (S.th < TRACKH) S.th = Math.min(TRACKH, S.th + dt * (TRACKH - TH0) / 22); else if (S.siren != null) S.rv = Math.min(9, S.rv + dt); }
  function drawTrack(S, g) {
    const p = S.p, q0 = trackP(p), K0 = kit(), G = window.GL3, A = window.A3_6D, nar = tall(g), told = !!S.fin, going = S.ta > 0, full = S.th >= TRACKH;
    const sc = G.scene(S, 'night' + nar, K => {
      const T = K.T, W = TX1 - TX0 + 14, bd = A.backdrop(K, { top: '#1C2C4E', mid: '#101A30', low: '#070B14' }); void bd; const RH = rowH(nar), DK = K.group({ at: [0, PY, -0.12], rot: [-TILT, 0, 0] }); const land = A.land(K, { at: [5.6, 4.0, 0], w: W, d: 12.4, nx: 120, ny: 60, base: -6, h: (u, v) => 0.05 * (A.fbm(u * 14, v * 9, 4, 9) - 0.5), tint: (u, v, z, s, n) => { const c = country(A, 67)(u, v, z, s, n); return [c[0] * 0.26, c[1] * 0.34, c[2] * 0.62]; }, px: 2600, grain: 40, bump: 0.8 }); void land; K.sc.sun.color.set('#9DB4E8');
      // villages and roads of the plain: each lamp goes out while the storm is over it
      const NL = 900, L0 = []; for (let i = 0; i < NL; i++) { const c = Math.floor(A.hash(i, 1, 95) * 46), cx = -5 + 21 * A.hash(c, 2, 95), cy = -2.2 + 9.5 * A.hash(c, 3, 95), r = 0.42 * Math.sqrt(A.hash(i, 4, 95)) * (0.4 + A.hash(c, 6, 95)), a = A.hash(i, 5, 95) * TAU; L0.push(i % 6 ? [cx + r * Math.cos(a) * 1.4, cy + r * Math.sin(a)] : [-6 + 24 * A.hash(i, 7, 95), -2.6 + 10.5 * A.hash(i, 8, 95)]); } const lamps = K.swarm(NL, 0.022, 'glow', { seg: 6, cast: false, m: { color: '#FFFFFF' } }), cOn = new T.Color('#FFC873'), cOff = new T.Color('#1A2233'), cc = new T.Color();
      const town = A.town(K, { at: [TOWN.x / 100, 0, 0.02], s: 0.24, n: 14 }), halo = K.glow('#FFB45A', 1.9, { at: [TOWN.x / 100, -0.1, 0.25], alpha: 0.35 }), sir = K.group({ at: [TOWN.x / 100 - 0.62, -0.55, 0] }); K.cyl(0.03, 1.15, 'steel', { in: sir }); [0, 1].forEach(k => K.lathe([[0.03, 0], [0.05, 0.10], [0.15, 0.26], [0.16, 0.27]], 'gloss', { in: sir, at: [0, 0, 1.12], rot: [0, k ? Math.PI / 2 : -Math.PI / 2, 0], m: { color: '#E0392F', side: T.DoubleSide } })); const sg = K.glow('#FF4030', 1.6, { in: sir, at: [0, 0, 1.2], alpha: 0 });
      // a weather mast on wheels for each station
      const mast = FLAGC.map((c, i) => { const m = K.group(); K.box([0.34, 0.24, 0.06], 'plastic', { in: m, at: [0, 0, 0.10], m: { color: '#E8EDF2' } }); [-1, 1].forEach(a => [-1, 1].forEach(b => K.cyl(0.06, 0.04, 'rubber', { in: m, at: [a * 0.12, b * 0.13 - 0.02, 0.06], rot: [Math.PI / 2, 0, 0] }))); K.cyl(0.018, 0.95, 'aluminium', { in: m, at: [0, 0, 0.13] }); const cu = K.group({ in: m, at: [0, 0, 1.10] }); for (let k = 0; k < 3; k++) { const a = k * TAU / 3; K.rod([0, 0, 0], [0.13 * Math.cos(a), 0.13 * Math.sin(a), 0], 0.008, 'steel', { in: cu }); K.sphere(0.038, 'gloss', { in: cu, at: [0.14 * Math.cos(a), 0.14 * Math.sin(a), 0], m: { color: c } }); } K.box([0.13, 0.10, 0.17], 'plastic', { in: m, at: [0, -0.03, 0.55], m: { color: '#F6F6F2' } }); const l = K.glow(c, 0.55, { in: m, at: [0, -0.1, 0.80], alpha: 0.8 }); K.sphere(0.035, 'glow', { in: m, at: [0, 0, 0.98], m: { color: c } }); const tag = K.screen(0.26, 0.26, { in: m, at: [0, -0.15, 0.36], rot: [Math.PI / 2, 0, 0], px: 128, clear: true }); tag.paint('t', (x, w, h) => { x.fillStyle = c; x.beginPath(); x.arc(w / 2, h / 2, w * 0.48, 0, TAU); x.fill(); x.fillStyle = '#101826'; x.font = '800 ' + w * 0.72 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ABC'[i], w / 2, h * 0.55); }); return { m, cu, l }; });
      // the desk: four long papers, one for each station and one for town D
      const DW = TX1 - TX0; K.box([DW + 0.3, 0.16, 4 * (RH + 0.09) + 0.24], 'wood', { in: DK, at: [(TX0 + TX1) / 2, 0.10, -2 * (RH + 0.09) - 0.03], bevel: 0.05, m: { color: '#3A2C22' } }); const paper = [0, 1, 2, 3].map(i => K.screen(DW, RH, { in: DK, at: [(TX0 + TX1) / 2, 0.005, rowZ(i, nar) + RH / 2], rot: [Math.PI / 2, 0, 0], px: 2048 }));
      const flag = FLAGC.concat('#FF4A3A').map(c => { const f = K.group({ in: DK }); K.cyl(nar ? 0.03 : 0.016, RH, 'glow', { in: f, m: { color: c }, cast: false }); const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(0.30, -0.10); s.lineTo(0, -0.20); K.mesh(new T.ShapeGeometry(s), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide, toneMapped: false }), { in: f, at: [0, 0, RH], rot: [Math.PI / 2, 0, 0], cast: false }); if (nar) f.children[1].scale.setScalar(1.6); return f; });
      // the front itself: kept out of sight until the siren is set
      const st = A.cloud(K, { size: [3.4, 11, 2.3], at: [0, 2.4, 0.35], ns: 1.5, dens: 3.6, steps: 56, soft: 0.5, order: 6, lit: '#8FA0C4', shade: '#1B2338', u: { sl: 0.2, amp: 0, fl: 0, fy: 0 }, shape: 'float x = p.x + (p.y + 2.4) * sl, h = p.z / sz.z, w = 0.62 + 0.18 * sin(p.y * 2.3) + 0.10 * sin(p.y * 5.1); return amp * max((1.15 - pow(abs(x + 0.35 * h) / w, 2.0)) * smoothstep(0.0, 0.12, h) * smoothstep(1.0, 0.75, h), smoothstep(0.74, 0.84, h) * smoothstep(1.0, 0.92, h) * smoothstep(1.5, 0.6, abs(x)));' }), bolts = Array.from({ length: 18 }, () => K.beam('#EFEAFF', 0.028)), gl = Array.from({ length: 3 }, () => K.glow('#A9A4FF', 2.6, { alpha: 0 })), rn = A.rain(K, 500, { w: 1.0, d: 10, at: [0, 2.4], z0: 0, z1: 0.8, r: 0.010, len: 0.16, alpha: 0.5 }), hide = a => a.set([0, 0, -29], [0, 0, -29.001]); let last = 0, ph = 0;
      const drawRow = (s, i, x, w, h) => {
        const P = trackP(s.p), X = v => (hourX(v) - TX0) / DW * w, D = i === 3, km = D ? TOWN.x : stationsOf(s.p)[i], c = D ? '#E0392F' : FLAGC[i]; x.fillStyle = '#F5F1E4'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(70,100,150,.28)'; x.lineWidth = 1.5; for (let v = TH0; v <= TRACKH; v += 1) { x.lineWidth = v % 6 ? 1 : 3; x.beginPath(); x.moveTo(X(v), v % 6 ? h * 0.10 : 0); x.lineTo(X(v), h * 0.80); x.stroke(); } x.fillStyle = c; x.fillRect(0, 0, w * 0.094, h); x.fillStyle = '#101826'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 ' + h * 0.42 + 'px "IBM Plex Sans",sans-serif'; x.fillText('ABCD'[i], w * 0.047, h * 0.30); x.font = '700 ' + h * 0.24 + 'px "IBM Plex Sans",sans-serif'; x.fillText(fmtN(km) + ' km', w * 0.047, h * 0.72, w * 0.088);
        x.fillStyle = '#3B4658'; x.font = '700 ' + h * (nar ? 0.24 : 0.165) + 'px "IBM Plex Sans",sans-serif'; for (let v = nar ? 0 : TH0 + 6; v <= TRACKH; v += nar ? 12 : 6) x.fillText(clockWord((18 + v + 24) % 24), X(v), h * 0.90); if (D) { x.fillStyle = '#7A3A32'; x.font = '700 ' + h * 0.27 + 'px "IBM Plex Sans",sans-serif'; x.fillText(s.siren == null ? 'Town D has no instruments. When should its siren sound?' : s.siren.h == null ? 'No siren tonight' : 'Siren set for ' + nightClock(s.siren.h), X(18), h * 0.40); return; }
        const n = Math.max(1, Math.round((s.th - TH0) * 6)), R = []; if (s.ta > 0) for (let k = 0; k <= n; k++) { const t = TH0 + (s.th - TH0) * k / n; R.push([X(t), record(P, km, t)]); } if (!R.length) return; x.save(); x.beginPath(); x.rect(X(TH0), 0, X(TRACKH) - X(TH0), h * 0.8); x.clip(); x.fillStyle = 'rgba(46,116,200,.45)'; R.forEach(([a, r]) => { const y = r.rain / 8 * h * 0.34; if (y > 0) x.fillRect(a, h * 0.8 - y, Math.max(2, w / 700), y); }); const line = (f, col, lw) => { x.strokeStyle = col; x.lineWidth = lw; x.lineJoin = 'round'; x.beginPath(); R.forEach(([a, r], k) => k ? x.lineTo(a, f(r)) : x.moveTo(a, f(r))); x.stroke(); }; line(r => h * (0.72 - 0.60 * (r.T - 2) / 20), '#E0531A', h * 0.045); line(r => h * (0.72 - 0.60 * (r.P - 1003) / 16), '#1D4FA8', h * 0.045); x.restore();
      };
      return s => {
        const P = trackP(s.p), t = s.ta, dt = t < last ? 0 : t - last; last = t; ph += dt; const nh = nightHour(s), f = hiddenOf(P), A0 = P.strength > 0 && nh != null, fx = nh == null ? 0 : f.v * (nh - f.start) / 100, sl = Math.tan(f.slant * RAD), frontAt = y => fx - y * sl;
        [0, 1, 2, 3].forEach(i => paper[i].paint([i, s.p.front, s.p.strength, s.p.visit, stationsOf(s.p)[i], t > 0 ? s.th.toFixed(1) : 'x', s.siren ? 'k' + s.siren.h : ''].join(), (x, w, h) => drawRow(s, i, x, w, h))); L0.forEach((q, i) => { const d = A0 ? frontAt(q[1]) - q[0] : -9, out = d > -0.35 && d < 1.4; lamps.at(i, q[0], q[1], 0.05, 1); cc.copy(out ? cOff : cOn).multiplyScalar(out ? 1 : 0.7 + 0.5 * hsh(i, 121)); lamps.tint(i, cc); }); lamps.done(NL);
        mast.forEach((m, i) => { const km = stationsOf(s.p)[i], h1 = nh != null ? nh : s.th, r = record(P, km, h1); m.m.position.set(km / 100, 0, 0.0); m.cu.rotation.z += dt * r.wind * 0.8; m.l.material.opacity = 0.35 + 0.55 * (Math.sin(ph * 3 + i * 2) > 0.2 ? 1 : 0); }); const dD = A0 ? fx - TOWN.x / 100 : -9, hit = dD > -0.1; town.lights(hit ? 0.25 : 1, hit ? 0.7 : 0); halo.material.opacity = hit ? 0.06 : 0.35; const son = s.siren != null && s.siren.h != null && nh != null && nh >= s.siren.h && nh < s.siren.h + 3; sg.material.opacity = son ? 0.5 + 0.5 * Math.sin(ph * 14) : 0;
        st.visible = A0; st.position.x = fx; st.u.sl = sl; st.u.amp = A0 ? 1.2 * clamp(P.strength / 6, 0.3, 1) : 0; rn.position.x = fx + 0.1 - f.rain / 100 * 0; rn.step(ph, A0 ? clamp(P.strength / 10, 0, 1) : 0, 2.4, 0);
        for (let k = 0; k < 3; k++) { const u = ph * (0.9 + 0.23 * k) + k * 0.37, j = Math.floor(u), lit = A0 && P.strength >= 3 && u - j < 0.22, y = -1.6 + 7.5 * hsh(j * 3 + k, 131), x = frontAt(y) + 0.3 * (hsh(j * 3 + k, 132) - 0.5); let a = [x, y, 1.0]; for (let i = 0; i < 6; i++) { const b = bolts[k * 6 + i]; if (!lit) { hide(b); continue; } const c = [a[0] + 0.26 * (hsh(j * 40 + i + k * 7, 133) - 0.5), y, 1.0 * (1 - (i + 1) / 6)]; b.set(a, c).power(1); a = c; } gl[k].position.set(x, y, 1.5); gl[k].material.opacity = lit ? 0.45 : 0; }
        s.flags.concat(s.sirenAt).forEach((h, i) => { flag[i].visible = h != null; if (h != null) flag[i].position.set(hourX(h), -0.03, rowZ(i, nar)); });
      };
    }, { id: 'night', focus: [5.6, 0, 0], radius: 9, key: 1.1, env: 0.35, frame: [[TX0 - 0.05, PY - 0.9, nar ? -5.6 : -3.75], [TX1 + 0.05, PY, nar ? 2.9 : 2.75]], view: { theta: -1.57, phi: 0.40 } });
    G.draw(g, S, sc, {}); const LB = [], st = stationsOf(p), sc0 = S.siren != null ? sirenScore(q0, S.siren.h) : null; if (!nar) LB.push({ at: [TOWN.x / 100, 0.1, 0.75], text: 'town D', side: 't', r: 12 }); if (!going && !nar) LB.push({ at: [st[1] / 100, 0, 1.15], text: 'roll the stations along the plain', side: 't', r: 14 }); if (S.siren == null && going && full && S.rv === 0 && !nar) LB.push({ at: [2.2, 3.4, 0.2], text: 'somewhere out here, a front: too dark to see', side: 't', r: 20 }); G.labels(g, S, LB);
    if (!going) st.forEach((k, i) => G.handle(g, S, [k / 100, -0.12, 0.10], 's' + 'abc'[i], { r: 13 })); if (going && full && S.siren == null) { [0, 1, 2].forEach(i => G.handle(g, S, desk(hourX(S.flags[i] == null ? TH0 + 1.5 : S.flags[i]), rowZ(i, nar) + rowH(nar) * 0.45, -0.05), 'f' + i, { r: 12 })); G.handle(g, S, desk(hourX(S.sirenAt == null ? TH0 + 1.5 : S.sirenAt), rowZ(3, nar) + rowH(nar) * 0.45, -0.05), 'siren', { r: 12 }); }
    S.pad = []; if (going && full && S.siren == null) { const k = S.sirenAt != null, w = nar ? 150 : 190, h = 32, x = 14, y = nar ? 58 : 62, c = g.ctx; c.save(); c.fillStyle = k ? '#E0392F' : 'rgba(30,40,58,.92)'; c.strokeStyle = k ? '#FFB3AB' : 'rgba(170,190,225,.5)'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(x, y, w, h, 8); c.fill(); c.stroke(); c.fillStyle = k ? '#FFFFFF' : '#B8C6DE'; c.font = '700 14px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k ? 'Lock in ' + nightClock(S.sirenAt) : 'No siren tonight', x + w / 2, y + h / 2 + 1, w - 12); c.restore(); S.pad.push({ x, y, w, h, f: () => armSiren(S) }); }
    const nF = flagged(S).length, nh = nightHour(S), V = { ontime: m => m >= 0 ? 'In time: the siren sounded ' + m + ' min before the front' : 'Just in time: ' + -m + ' min after the front', early: m => 'Too early: the siren sounded ' + (m / 60).toFixed(1) + ' h before the front', late: m => 'Too late: the front came ' + (m > -90 ? -m + ' min' : (-m / 60).toFixed(1) + ' h') + ' before the siren', false: () => 'A false alarm: no front came through', right: () => 'Right: no front came, and nobody was woken', none: () => 'No siren, and the front came at ' + nightClock(sc0.arrival) };
    K0.header(g, !going ? 'Three stations, one dark plain, and a front you cannot see' : !full ? 'The pens are writing: ' + nightClock(S.th) : S.siren == null ? (nF < 2 ? 'Drag a flag to the hour the front passed each station' : S.sirenAt == null ? 'Now set the siren for town D, at 1,100 km' : 'Flags: ' + S.flags.map((h, i) => h == null ? '' : 'ABC'[i] + ' ' + nightClock(h)).filter(Boolean).join(', ')) : shown(S) ? V[sc0.verdict](sc0.minutes) : 'The night again, lit up: ' + nightClock(nh || 0), nar ? 'orange: temperature · blue: pressure · bars: rain' : 'orange line: temperature · blue line: pressure · blue bars: rain · paper starts at 6 am, one line for each hour');
  }

  /* ============================================================
     THE GRAPHS
     ============================================================ */
  const minus = v => String(v).replace('-', '−'), F0 = v => minus((+v).toFixed(0)), axes = (g, k, o) => g.Plot(Object.assign({ pad: { t: k.t }, xfmt: F0, yfmt: F0 }, o)).frame();
  function plot1(S, g) {
    const p = S.p, K = kit(), told = !!S.fin, on = S.ta > 0;
    if (p.setup === 'masses') {
      const send = p.job === 'send', m = massP(p), k = K.plotKey(g, [{ c: '#FFB27A', label: 'the air at the ground' }, { c: '#7CC7FF', label: 'its dew point' }].concat(send && p.path === 'lakes' && on ? [{ c: '#2F7FB8', box: true, label: 'over a lake' }] : [])), ok = prepare(m, 24), hrs = send ? (ok ? pathRun(m).hours : 80) : Math.max(1, p.days), P = axes(g, k, { xmin: 0, xmax: hrs, ymin: -30, ymax: 40, xlabel: send ? 'hours on the way' : 'days of rest', ylabel: '°C' });
      P.clip(() => { if (!on || !ok) { P.tag(hrs * 0.03, 32, 'opens when the air is on its own', '#A9B6D3', 'left', 0); return; } const x1 = send ? S.trip : S.day, A0 = [], B = [], n = 80; for (let i = 0; i <= n; i++) { const x = x1 * i / n, a = send ? pathAtHour(m, x) : massAt(m, x); if (send && a.surf === 'lakes' && p.path === 'lakes') P.area([[x, -30], [x + x1 / n, -30]], 40, 'rgba(47,127,184,.35)'); A0.push([x, a.T]); B.push([x, a.Td]); } P.hline(0, 'rgba(201,212,234,.4)', [4, 4]); P.line(A0, '#FFB27A', 2.8); P.line(B, '#7CC7FF', 2.4); P.dot(x1, A0[n][1], 5, '#FFFFFF', '#0B0F18'); }); k.draw(P); return;
    }
    if (p.setup === 'highs') {
      const q = HP(p), k = K.plotKey(g, [{ c: '#FF9A4A', label: 'the fifty balloons, on average' }]), P = axes(g, k, { xmin: 0, xmax: 48, ymin: 0, ymax: q.which === 'high' ? 2000 : 800, xlabel: 'hours of drifting', ylabel: 'km from the ' + q.which }); P.clip(() => { if (S.hist.length < 2) P.tag(1.5, q.which === 'high' ? 1800 : 720, 'opens when they are let go', '#A9B6D3', 'left', 0); else { P.line(S.hist, '#FF9A4A', 2.8); const e = S.hist[S.hist.length - 1]; P.dot(e[0], e[1], 5, '#FFFFFF', '#0B0F18'); } }); k.draw(P); return;
    }
    if (p.setup === 'cold') {
      const same = p.A === p.B, k = K.plotKey(g, [{ c: '#7CC7FF', label: 'the colder air’s nose' }]), top = 800, P = axes(g, k, { xmin: 0, xmax: 7.5, ymin: 0, ymax: top, xlabel: 'hours since the gate opened', ylabel: 'km from the gate' }); P.clip(() => { if (!on) P.tag(0.2, 720, 'opens with the gate', '#A9B6D3', 'left', 0); else if (same) { P.line([[0, 0], [S.gh, 0]], '#7CC7FF', 3); P.tag(0.2, 60, 'nothing slides', '#A9B6D3', 'left', 0); } else { P.line(S.hist, '#7CC7FF', 2.8); const e = S.hist[S.hist.length - 1] || [0, 0]; P.dot(e[0], e[1], 5, '#FFFFFF', '#0B0F18'); if (S.gh >= gateStop() - 0.01) P.tag(7.3, Math.min(740, e[1] + 45), 'the turning Earth stops it here', '#A9B6D3', 'right', 0); } }); k.draw(P); return;
    }
    if (p.setup === 'warm') {
      const q = WP(p), H = hoursMax(q), k = K.plotKey(g, [{ c: '#E6EDF7', dot: true, label: 'how high the cloud over the picnic is' }]), P = axes(g, k, { xmin: 0, xmax: H, ymin: 0, ymax: 12, xlabel: 'hours from now', ylabel: 'km' }), end = told ? H : S.wh; P.clip(() => { if (!on) { P.tag(H * 0.03, 11, 'opens as the hours go by', '#A9B6D3', 'left', 0); return; } for (let h = 0; h <= end + 1e-6; h += H / 110) { const s = warmTown(q, h); if (s.base != null) P.dot(h, s.base, s.rain > 0.1 ? 4.2 : 2.6, s.rain > 0.1 ? '#5AA0F0' : '#E6EDF7'); } P.vline(p.hour, 'rgba(255,130,120,.9)', [4, 4]); P.tag(Math.min(H * 0.86, p.hour + H * 0.01), 0.8, 'picnic', '#FF9A90', 'left', 0); if (told) P.vline(S.wh, 'rgba(255,255,255,.8)'); }); k.draw(P); return;
    }
    if (p.setup === 'occluded') {
      const k = K.plotKey(g, [{ c: '#FFA552', label: 'ground touched by the warm air' }]), end = Math.max(p.gap, warmStrip(p, 48).width), P = axes(g, k, { xmin: 0, xmax: 48, ymin: 0, ymax: end * 1.12, xlabel: 'hours', ylabel: 'km' }); P.clip(() => { const L0 = []; for (let i = 0; i <= 80; i++) { const t = S.oh * i / 80; L0.push([t, warmStrip(p, t).width]); } P.line(L0, '#FFA552', 2.8); P.dot(S.oh, L0[80][1], 5, '#FFFFFF', '#0B0F18'); }); k.draw(P); return;
    }
    const st = stationsOf(p), F = flagged(S), k = K.plotKey(g, [{ c: '#FFC24A', dot: true, label: 'your flags' }].concat(S.siren != null && S.siren.h != null ? [{ c: '#FF6A5A', dot: true, label: 'your siren' }] : [], S.rv > 0 && p.strength > 0 && shown(S) ? [{ c: '#B9B4FF', label: 'the front' }] : [])), P = axes(g, k, { xmin: 0, xmax: 48, ymin: 0, ymax: 1200, xlabel: 'hours after 6 pm', ylabel: 'km along the plain' });
    P.clip(() => { P.hline(TOWN.x, 'rgba(255,106,90,.7)', [5, 4]); P.tag(0.8, TOWN.x - 70, 'town D', '#FF9A90', 'left', 0); if (S.rv > 0 && p.strength > 0 && shown(S)) P.line([[passes(trackP(p), 0), 0], [passes(trackP(p), 1200), 1200]], '#B9B4FF', 2.2); F.forEach(f => P.dot(f[1], f[0], 6, '#FFC24A', '#0B0F18')); if (!F.length) P.tag(4, 560, 'each flag you plant leaves a dot here', '#A9B6D3', 'left', 0); if (S.sirenAt != null) P.dot(S.sirenAt, TOWN.x, 6, '#FF6A5A', '#0B0F18'); void st; }); k.draw(P);
  }
  function plot2(S, g) {
    const p = S.p, K = kit(), told = !!S.fin, on = S.ta > 0;
    if (p.setup === 'masses') {
      const m = massP(p), ok = prepare(m, 24), a = on && ok ? airNow(S) : null, z = massAt({ place: PATHS[p.path].from, season: p.season }, p.job === 'send' ? 14 : 0), z0 = p.job === 'send' ? z : massAt({ place: p.place, season: p.season }, 0), k = K.plotKey(g, [{ c: '#A9B6D3', label: 'when it set out', dash: [5, 4] }, { c: '#FFB27A', label: 'now' }]), P = axes(g, k, { xmin: -40, xmax: 40, ymin: 0, ymax: 4, xlabel: 'temperature, °C', ylabel: 'km above the ground' }); P.clip(() => { P.line(z0.prof.map(r => [r[1], r[0]]), '#A9B6D3', 2, [5, 4]); if (a) P.line(a.prof.map(r => [r[1], r[0]]), '#FFB27A', 2.8); }); k.draw(P); return;
    }
    if (p.setup === 'highs') {
      const q = HP(p), ext = 5, k = K.plotKey(g, [{ c: '#FFB04A', label: 'air climbing' }, { c: '#79C4FF', label: 'air sinking' }]), P = axes(g, k, { xmin: -800, xmax: 800, ymin: -ext, ymax: ext, xlabel: 'km from the ' + q.which, ylabel: 'cm each second' }); P.clip(() => { P.hline(0, 'rgba(201,212,234,.5)'); if (!told) { P.tag(-770, 4.3, 'opens when the balloons have shown it', '#A9B6D3', 'left', 0); return; } const c = centre(q), U = [], D = []; for (let x = -800; x <= 800; x += 20) { const w = 100 * climbAt(q, c[0] + x, c[1]); U.push([x, Math.max(0, w)]); D.push([x, Math.min(0, w)]); } P.area(U, 0, 'rgba(255,176,74,.35)'); P.area(D, 0, 'rgba(121,196,255,.35)'); P.line(U, '#FFB04A', 2.4); P.line(D, '#79C4FF', 2.4); }); k.draw(P); return;
    }
    if (p.setup === 'cold') {
      const k = K.plotKey(g, [{ c: '#FFB27A', label: 'temperature in the town' }, { c: '#5AA0F0', box: true, label: 'rain or snow there' }]), same = p.A === p.B, far = same ? 1 : townFar(p), P = axes(g, k, { xmin: 0, xmax: far + 120, ymin: -20, ymax: 40, xlabel: 'km you have pulled the front', ylabel: '°C' }); P.clip(() => { if (!told || same) { P.tag(far * 0.03 + 2, 34, same && told ? 'no front to pull' : 'opens when you pull the front', '#A9B6D3', 'left', 0); return; } const L0 = [], R = []; for (let i = 0; i <= 100; i++) { const d = S.pd * i / 100, w = coldTown(p, far, d / p.push); L0.push([d, w.T]); R.push([d, -20 + w.rain * 0.8]); } P.area(R, -20, 'rgba(90,160,240,.55)'); P.line(L0, '#FFB27A', 2.8); P.dot(S.pd, L0[100][1], 5, '#FFFFFF', '#0B0F18'); P.vline(far, 'rgba(255,255,255,.35)', [4, 4]); }); k.draw(P); return;
    }
    if (p.setup === 'warm') {
      const q = WP(p), H = hoursMax(q), k = K.plotKey(g, [{ c: '#FFB27A', label: 'air at the picnic, °C' }, { c: '#7CC7FF', label: 'pressure, hPa above 1000' }]), end = told ? H : S.wh, P = axes(g, k, { xmin: 0, xmax: H, ymin: -5, ymax: 35, xlabel: 'hours from now', ylabel: '' }); P.clip(() => { const A0 = [], B = []; for (let i = 0; i <= 100; i++) { const w = warmTown(q, end * i / 100); A0.push([end * i / 100, w.T]); B.push([end * i / 100, w.P - 1000]); } P.line(A0, '#FFB27A', 2.6); P.line(B, '#7CC7FF', 2.6); }); k.draw(P); return;
    }
    if (p.setup === 'occluded') {
      const k = K.plotKey(g, [{ c: '#5AA0F0', label: 'rain gauge in town A' }]), top = Math.max(20, occMm(p, townKm(p), 48) * 1.15), P = axes(g, k, { xmin: 0, xmax: 48, ymin: 0, ymax: top, xlabel: 'hours', ylabel: 'mm in all' }); P.clip(() => { if (!on) { P.tag(1.5, top * 0.92, 'opens when the hours run', '#A9B6D3', 'left', 0); return; } const L0 = []; for (let i = 0; i <= 48; i++) L0.push([S.oh * i / 48, occMm(p, townKm(p), S.oh * i / 48)]); P.area(L0, 0, 'rgba(90,160,240,.3)'); P.line(L0, '#5AA0F0', 2.6); }); k.draw(P); return;
    }
    const q = trackP(p), k = K.plotKey(g, [{ c: '#FFB27A', label: 'temperature' }, { c: '#8FE0B0', label: 'dew point' }, { c: '#C9D4EA', label: 'wind, m/s' }]), P = axes(g, k, { xmin: -12, xmax: 48, ymin: -5, ymax: 25, xlabel: 'hours after 6 pm, at station A', ylabel: '' }); P.clip(() => { if (!on) { P.tag(-11, 22, 'opens when the pens write', '#A9B6D3', 'left', 0); return; } const A0 = [], B = [], C = []; for (let i = 0; i <= 160; i++) { const t = TH0 + (S.th - TH0) * i / 160, r = record(q, p.sa, t); A0.push([t, r.T]); B.push([t, r.Td]); C.push([t, r.wind]); } P.line(A0, '#FFB27A', 2.6); P.line(B, '#8FE0B0', 2.2); P.line(C, '#C9D4EA', 2); if (S.flags[0] != null) P.vline(S.flags[0], '#FFC24A', [5, 3]); }); k.draw(P);
  }

  /* ============================================================
     READOUTS, WORDS, THE EQUATION
     ============================================================ */
  const Q9 = (l, v, u, o) => Object.assign({ label: l, value: v, unit: v === '?' ? '' : u || '' }, o);
  function readouts(S) {
    const p = S.p, told = !!S.fin, on = S.ta > 0;
    if (p.setup === 'masses') {
      const a = on ? airNow(S) : null, send = p.job === 'send', v = (x, d) => a ? (d ? T1(x) : T0s(x)) : '?', L0 = [Q9(send ? 'Hours on the way' : 'Days of rest', send ? S.trip.toFixed(0) : S.day.toFixed(1), send ? 'h' : 'days', { hint: 'of ' + (send ? (a ? pathRun(massP(p)).hours.toFixed(0) : '?') : p.days) }), Q9('Air at the ground', v(a && a.T), '°C', { flag: 'accent' }), Q9('Its dew point', v(a && a.Td), '°C', { hint: 'higher means damper' }), Q9('Water vapour in it', a ? a.vapour.toFixed(1) : '?', 'mm', { hint: 'as a layer of water' }), Q9('Taken up from below', a ? Math.max(0, a.evap).toFixed(1) : '?', 'mm'), Q9('Fallen out as rain or snow', a ? a.fell.toFixed(1) : '?', 'mm')];
      if (send && p.path === 'lakes') { const R = a ? pathRun(massP(p)) : null; L0.push(Q9('Lake minus air 1.5 km up', told && R.gap != null ? T0s(R.gap) : '?', '°C', { hint: '13 or more brings bands of cloud' }), Q9('On the far shore', told ? (R.end.T < 1 || R.snow > R.rain ? lakeDay(massP(p)).cm.toFixed(0) : lakeDay(massP(p)).mm.toFixed(0)) : '?', (R && (R.end.T < 1 || R.snow > R.rain) ? 'cm of snow' : 'mm of rain') + ' a day')); } return L0;
    }
    if (p.setup === 'highs') { const q = HP(p), c = centre(q), s = swirl(q, q.which), w = windAt(q, S.probe ? S.probe[0] : c[0] - 430, S.probe ? S.probe[1] : c[1] - 330); return [Q9('Drifting for', S.hh.toFixed(0), 'h'), Q9('Low', String(p.low), 'hPa', { hint: p.low === P0 ? 'flat: no low at all' : null }), Q9('High', String(p.high), 'hPa', { hint: p.high === P0 ? 'flat: no high at all' : null }), Q9('Wind at the large balloon', told ? w.speed.toFixed(1) : '?', 'm/s', { flag: 'accent' }), Q9('Round the ' + q.which, told ? (Math.abs(s.turn) < 0.3 ? 'not at all' : s.turn > 0 ? 'against the clock' : 'with the clock') : '?', '', { hint: told && Math.abs(s.turn) >= 0.3 ? (s.turn > 0 ? 'counter-clockwise' : 'clockwise') : null }), Q9(q.which === 'high' ? 'Out of it' : 'Into it', told ? Math.abs(s.inn).toFixed(1) : '?', 'm/s'), Q9('Air over its middle', told ? (Math.abs(climbAt(q, c[0], c[1]) * 100) < 0.05 ? 'still' : (climbAt(q, c[0], c[1]) > 0 ? 'climbs ' : 'sinks ') + Math.abs(climbAt(q, c[0], c[1]) * 100).toFixed(1)) : '?', 'cm/s')]; }
    if (p.setup === 'cold') { const st = stormOf(p), w = coldNow(S), same = p.A === p.B; return [Q9('Gate open for', S.gh.toFixed(1), 'h'), Q9('The colder air has slid', on ? gateNose(p, S.gh).toFixed(0) : '?', 'km', { flag: 'accent' }), Q9('1 m³ of the left air', told ? density(p.A).toFixed(2) : '?', 'kg'), Q9('1 m³ of the right air', told ? density(p.B).toFixed(2) : '?', 'kg'), Q9('Share of it that mixed', told ? (100 * mixShare(p, S.gh)).toFixed(0) : '?', '%'), Q9('Cloud begins at', told ? (st.cloud ? fmtN(Math.round(st.base / 50) * 50) : 'no cloud') : '?', st.cloud ? 'm' : ''), Q9('Cloud top', told ? (st.cloud ? (st.top / 1000).toFixed(1) : 'no cloud') : '?', st.cloud ? 'km' : ''), Q9('Air in the town', T0s(w.T), '°C'), Q9('Dew point in the town', T0s(w.Td), '°C'), Q9('Needle in the town', w.P.toFixed(0), 'hPa'), Q9('The front, when pulled, moves at', same ? 'no front' : String(p.push), same ? '' : 'km/h'), Q9('It will rain there for', told && !same ? (st.mm > 0.2 ? st.hours.toFixed(1) : '0') : '?', 'h', { hint: told && st.mm > 0.2 ? st.mm.toFixed(0) + ' mm in all' : null })]; }
    if (p.setup === 'warm') { const q = WP(p), w = warmTown(q, S.wh), e = warmEvents(q), pw = warmTown(q, p.hour); return [Q9('It is', clockWord(w.clock), '', { hint: dayWord(S.wh) }), Q9('The front is', w.d > 0 ? fmtN(w.d) : 'behind you', w.d > 0 ? 'km away' : ''), Q9('Overhead', CLOUDS[w.kind], '', { flag: 'accent' }), Q9('Its height', w.base == null ? 'no cloud' : w.base.toFixed(1), w.base == null ? '' : 'km'), Q9('Rain now', w.rain.toFixed(1), 'mm each hour'), Q9('Air', T0s(w.T), '°C'), Q9('Needle', w.P.toFixed(0), 'hPa'), Q9('Your picnic', on && (told || S.wh >= p.hour) ? (pw.rain > 0.1 ? 'soaked' : 'dry') : '?', '', { hint: 'at ' + clockWord(pw.clock) + ' ' + dayWord(p.hour) }), Q9('Rain begins', told ? (e.rain == null ? 'not at all' : e.rain.toFixed(0)) : '?', e.rain == null ? '' : 'h from now', { hint: told && e.rain != null ? 'the front comes at ' + e.front.toFixed(0) + ' h' : null })]; }
    if (p.setup === 'occluded') { const s = warmStrip(p, S.oh), tm = meetHour(p); return [Q9('Hours', S.oh.toFixed(0), 'h'), Q9('Warm air touches', s.width.toFixed(0), 'km of ground', { flag: 'accent' }), Q9('Its underside is at', on ? s.base.toFixed(1) : '?', 'km up'), Q9('The cold front gains', on ? minus((p.vc - p.vw).toFixed(0)) : '?', 'km each hour'), Q9('They meet after', told ? (tm == null || tm > 48 ? 'not in 2 days' : tm.toFixed(0)) : '?', tm != null && tm <= 48 ? 'h' : ''), Q9('Rain in town A so far', on ? occMm(p, townKm(p), S.oh).toFixed(0) : '?', 'mm')]; }
    const q = trackP(p), f = hiddenOf(q), end = S.rv > 0 && shown(S), a = arrivalD(q); return [Q9('The pens are at', nightClock(S.th), '', { flag: 'accent' }), Q9('Tonight', 'front ' + p.front, '', { hint: 'night ' + (p.visit + 1) }), Q9('Air behind it', p.strength ? String(p.strength) : 'no colder', p.strength ? '°C colder' : '')].concat(stationsOf(p).map((km, i) => Q9('Flag ' + 'ABC'[i], S.flags[i] == null ? 'not planted' : nightClock(S.flags[i]), '', { hint: 'station at ' + km + ' km' })), [Q9('Siren in town D', S.siren != null && S.siren.h == null ? 'none' : S.sirenAt == null ? 'not set' : nightClock(S.sirenAt), '', { hint: 'town at 1,100 km' }), Q9('The front’s true speed', end ? (a == null ? 'no front' : f.v.toFixed(0)) : '?', a == null ? '' : 'km/h'), Q9('It reached town D', end ? (a == null ? 'never' : nightClock(a)) : '?', '')]);
  }
  const PLAIN = {
    masses: 'Air takes on the warmth and the damp of what it rests on. Snowy land makes it cold and dry, a warm sea makes it warm and damp. The longer it rests, the more it changes.',
    highs: 'Wind starts because air is pushed from high pressure toward low pressure. The turning Earth bends it, and the ground slows it. Air that gathers in a low has to climb, and climbing air makes cloud. Air sinks in a high, and the sky clears.',
    cold: 'Colder air has more particles in each box, so it is heavier. It slides under warmer air and lifts it. If the lifted air is damp, its vapour turns into cloud.',
    warm: 'Warm air is lighter, so it rides up over the cold air on a long, gentle ramp. High on the ramp, far ahead, it makes thin ice cloud. Lower down, nearer the front, it makes rain.',
    occluded: 'Time to catch up = gap ÷ difference in speed. When the fronts meet, the warm air between them has nowhere to go but up.',
    track: 'Speed = distance between two stations ÷ time between your two flags. Then time to the next place = distance left ÷ speed.'
  };
  function equation(S) {
    const p = S.p, told = !!S.fin;
    if (p.setup === 'masses') { const a = S.ta > 0 ? airNow(S) : null; return a ? 'water before + taken up = water left + fallen: ' + (a.vapour + a.cloud + a.fell - a.evap).toFixed(1) + ' + ' + a.evap.toFixed(1) + ' = <b>' + (a.vapour + a.cloud).toFixed(1) + '</b> + ' + a.fell.toFixed(1) + ' mm' : 'water before + taken up = water left + fallen'; }
    if (p.setup === 'highs') { const q = HP(p), N = S.probe && pushes(q, S.probe[0], S.probe[1]), m = v => (Math.hypot(v[0], v[1]) * 1000).toFixed(2); return told && N ? 'pressure + turning + drag = 0: ' + m(N.pressure) + ', ' + m(N.turning) + ' and ' + m(N.drag) + ' mN on each kg, wind <b>' + Math.hypot(...N.wind).toFixed(1) + ' m/s</b>' : 'pressure + turning + drag = 0, for steady wind'; }
    if (p.setup === 'cold') return told ? '<i>ρ</i> = <i>P</i>/<i>RT</i>: left <b>' + density(p.A).toFixed(2) + '</b>, right <b>' + density(p.B).toFixed(2) + ' kg/m³</b>; first speed ½√(<i>g′H</i>) = ' + (gateSpeed(p) * 3.6).toFixed(0) + ' km/h' : '<i>ρ</i> = <i>P</i>/<i>RT</i>';
    if (p.setup === 'warm') { const q = WP(p), d = p.far - p.vf * S.wh; return 'distance left = ' + p.far + ' − ' + p.vf + ' × ' + S.wh.toFixed(0) + ' = <b>' + minus(d.toFixed(0)) + ' km</b>' + (told ? '; ramp overhead ' + rampKm(Math.max(0, d)).toFixed(1) + ' km up' : ''); void q; }
    if (p.setup === 'occluded') { const s = warmStrip(p, S.oh); return 'strip = ' + p.gap + ' − (' + p.vc + ' − ' + p.vw + ') × ' + S.oh.toFixed(0) + ' = <b>' + (s.lifted ? '0, and the warm air is off the ground' : s.width.toFixed(0) + ' km') + '</b>'; }
    const F = flagged(S); return F.length > 1 ? 'between your first and last flag: ' + (F[F.length - 1][0] - F[0][0]) + ' km in ' + minus((F[F.length - 1][1] - F[0][1]).toFixed(2)) + ' h' : 'speed = distance ÷ time';
  }
  const EQ_NOTE = S => ({
    masses: 'Forecasters call these air masses, and write two letters: c (from land) or m (from the sea), then P (polar) or T (tropical). Canada in winter gives cP, the Gulf mT. Forty layers of air 100 m thick trade heat and vapour with the ground and with each other. The ground temperatures of the five places are typical values, chosen by us.',
    highs: 'The turning part is the Coriolis effect. It is zero at the equator and grows toward the poles. The drag was set so that wind over land crosses the pressure lines at about 30°, as measured. The low and the high are held in place. With the Earth stopped, a real low would fill up within hours.',
    cold: '<i>g′</i> is the share of its weight that the colder air can use: <i>g</i> × difference in temperature ÷ mean temperature in kelvin. The speed law was measured on heavy water sliding under light water in tanks. How far the lifted air rains out is an estimate.',
    warm: 'Near the ground the ramp climbs 1 km in 300 km. It steepens higher up. Real warm fronts vary a lot, and in summer they can bring storms too.',
    occluded: 'The warm air keeps its volume. Slopes are 1 km in 100 km behind the cold front and 1 in 200 ahead of the warm one. Many real occlusions form in other ways, some by the warm front wrapping round the low.',
    track: 'The three hidden fronts are computed, not real ones; their speeds, 25 to 60 km/h, are usual ones. In time means from two hours before the front to ten minutes after.'
  })[S.p.setup];

  /* ============================================================
     PREDICT FIRST
     ============================================================ */
  const asked = S => (S.fin && S.fin.p) || S.held || S.p;         // while a ring is dragged, and once the answer is in, the question stays as it was
  const daysWord = n => n === 0 ? 'It will not rest at all: it is only passing over ' : 'It will rest for ' + n + (n === 1 ? ' day' : ' days') + ' over ';
  const airP = p => ({ place: p.place, season: p.season, days: p.days }), LAKEWORDS = { nothing: 'Nothing new', rain: 'Rain', snow: 'Snow' };
  const PREDICT = {
    masses: { ask: S => { const p = asked(S); if (p.job === 'send') { const s = SOURCES[PATHS[p.path].from][p.season]; return 'Air at ' + T0s(s[0]) + ' °C has rested two weeks over ' + PLACES[PATHS[p.path].from].name + '. Now it travels ' + ({ lakes: 'over the Great Lakes, which are at ' + GROUND.lakes[p.season] + ' °C', gulf: 'south, and out over the Gulf of Mexico', arctic: 'south over the plains to Texas', mtnorth: 'north, over the land', mprockies: 'over the Rocky Mountains' })[p.path] + ', at ' + p.speed + ' km/h in ' + p.season + '. ' + (p.path === 'lakes' ? 'What will it drop on the far shore?' : 'What will it drop on the way?'); } return 'This air is mild: 10 °C, a little damp. ' + daysWord(p.days) + PLACES[p.place].name + ' in ' + p.season + '. What will this air become?'; },
      options: S => { const p = asked(S); return p.job === 'send' ? ['nothing', 'rain', 'snow'].map(v => ({ v, label: LAKEWORDS[v] })) : massOptions(airP(p)).map(v => ({ v, label: MASSWORDS[v] })); }, about: S => { const p = asked(S); return p.job + (p.job === 'send' ? [p.path, p.speed, p.season] : [p.place, p.season, p.days]).join(); }, now: S => S.p.job === 'send' ? 'Watch the block on its way.' : 'Watch the lens at the foot of the block.',
      answer: S => S.p.job === 'send' ? pathAnswer(massP(S.p)) : massAnswer(airP(S.p)), done: S => S.p.job === 'send' ? S.ta > 1 && pathDone(S.trip, massP(S.p)) : S.ta > 1.2 && massDone(S.day, S.p),
      why: S => { const p = S.p; if (p.job === 'send') { const m = massP(p), R = pathRun(m), a = pathAnswer(m); if (p.path === 'lakes') { const l = lakeDay(m); return a === 'nothing' ? 'In summer the lakes are no warmer than the air, so they add little to it.' : 'The lake was ' + T0s(R.gap) + ' °C warmer than the air 1.5 km up. It warmed the air from below and gave it vapour. The air rose, and the vapour ' + (a === 'snow' ? 'fell as snow: ' + l.cm.toFixed(0) + ' cm in a day if the wind keeps blowing.' : 'fell as rain.'); } return a === 'nothing' ? 'The land was about as warm as the air, so nothing cooled it or lifted it. It arrived still ' + (R.end.Td > 15 ? 'warm and damp' : 'much as it was') + ': ' + T0s(R.end.T) + ' °C, with a dew point of ' + T0s(R.end.Td) + ' °C.' : ({ mprockies: 'The mountains lifted it. Rising air cools, so its vapour fell as ' + a + ' on the way up.' + (R.end.Td < R.rec[0].Td - 1 ? ' It came down on the far side drier than before.' : ''), gulf: 'It took up warmth and vapour on the way south, most of all over the sea. Then it rose, and it rained.', arctic: a === 'snow' ? 'It was so cold that a little vapour froze out of it, and fell as light snow.' : 'The hot plains warmed it from below and gave it vapour. It rose, made cloud, and rained.', mtnorth: 'It was warm and damp. The colder land cooled it, and vapour fell out as ' + a + '.' })[p.path]; }
        const a = massAt(airP(p), p.days), w = massAnswer(airP(p)), t = T0s(a.T) + ' °C, with a dew point of ' + T0s(a.Td) + ' °C. '; return w === 'same' ? 'Air needs days to change. ' + (p.days ? 'So far it has hardly begun.' : 'Without a rest it keeps what it had.') : 'It is now at ' + t + ({ coldDry: 'Snow and frozen ground cooled it from below. Most of its water froze out and fell as frost and light snow.', mildDry: p.place === 'desert' ? 'Dry ground had almost no water to give it.' : 'The ground warmed it a little, and gave it little water.', coolDamp: PLACES[p.place].g === 'pacific' ? 'The cool sea gave it water, but little warmth.' : 'It has cooled, but has not lost much water yet.', warmDamp: 'Warmth and water rose into it from below, and were stirred up through it.', hotDry: 'Hot ground warmed it from below, but had almost no water to give.' })[w]; } },
    highs: { ask: S => { const p = HP(asked(S)); return 'You let go of fifty balloons round a ' + p.which + ' of ' + p[p.which] + ' hPa, at ' + (Math.abs(p.lat) < 1 ? 'the equator' : latWord(p.lat)) + '. The Earth ' + (p.spin === false ? 'stands still' : 'turns') + '. Near the ground, what will the balloons do?'; },
      options: S => { const p = HP(asked(S)); return [{ v: 'straight', label: p.which === 'high' ? 'Go straight out' : 'Go straight in' }, { v: 'against', label: 'Curl round, against the clock' }, { v: 'with', label: 'Curl round, with the clock' }, { v: 'hardly', label: 'Hardly move' }]; }, about: S => { const p = HP(asked(S)); return [p.which, p[p.which], p.lat, p.spin !== false].join(); }, now: 'Watch the balloons. Each leaves a dot every hour.', answer: S => highsAnswer(HP(S.p)), done: S => highsDone(S.hh),
      why: S => { const p = HP(S.p), a = highsAnswer(p), h = p.which === 'high'; return a === 'hardly' ? 'The pressure is almost the same everywhere, so nothing pushes the air.' : a === 'straight' ? 'Air is pushed from high pressure to low. ' + (p.spin === false ? 'With the Earth stopped, nothing bends its path. Such a low would soon fill up and be gone.' : 'At the equator the turning of the Earth does not bend a wind sideways, so the path stays straight.') : 'Air is pushed ' + (h ? 'out of the high' : 'toward the low') + ', and the turning Earth bends it to the ' + (p.lat > 0 ? 'right' : 'left') + '. So it curls. ' + (h ? 'Air sinks from above to replace it, and the sky stays clear.' : 'The air that arrives has to climb, and that makes the cloud.') + ' Now stop the Earth.'; } },
    cold: { ask: S => { const p = asked(S); return 'Left ' + T0s(p.A) + ' °C, right ' + T0s(p.B) + ' °C. A gate 6 km high stands between them. You pull out the gate. What will the air on the left do?'; }, options: [{ v: 'under', label: 'Slide under the other air' }, { v: 'over', label: 'Climb over it' }, { v: 'mix', label: 'Mix with it into one mild air' }, { v: 'stay', label: 'Stay where it is' }], about: S => { const p = asked(S); return p.A + '/' + p.B; }, now: 'Watch the specks: each stays in its own air.', answer: S => coldAnswer(S.p), done: S => S.ta > 2.5 && gateDone(S.p, S.gh) && (S.p.A === S.p.B || S.gh >= gateStop() - 1e-6),
      why: S => { const p = S.p, a = coldAnswer(p), st = stormOf(p); return a === 'stay' ? 'Equal airs weigh the same, box for box. Neither can push the other aside.' : 'A box of the ' + (a === 'under' ? 'left' : 'right') + ' air is heavier: ' + Math.max(density(p.A), density(p.B)).toFixed(2) + ' kg against ' + Math.min(density(p.A), density(p.B)).toFixed(2) + ' kg in each cubic metre. So it slid under and lifted the lighter air. Only a thin strip between them mixed. ' + (st.storm ? 'The lifted air was damp, and built a storm.' : st.cloud ? 'The lifted air was damp enough for cloud.' : 'The lifted air was too dry to make cloud.') + ' Now pull the front to the town.'; } },
    warm: { ask: S => { const p = WP(asked(S)); return 'A warm front is ' + fmtN(p.far) + ' km away and comes at ' + p.speed + ' km/h. The warm air behind it is at ' + T0s(p.T) + ' °C, with a dew point of ' + T0s(p.Td) + ' °C. When will rain start here?'; }, options: [{ v: 'before', label: 'Hours before the front' }, { v: 'at', label: 'Just as the front passes' }, { v: 'after', label: 'After it has passed' }, { v: 'none', label: 'No rain comes' }], about: S => { const p = WP(asked(S)); return [p.far, p.speed, p.T, p.Td].join(); }, now: 'Watch the sky change, hour by hour.', answer: S => warmAnswer(WP(S.p)), done: S => S.ta > 1 && warmDone(S.wh, WP(S.p)),
      why: S => { const q = WP(S.p), e = warmEvents(q), w = warmTown(q, S.p.hour); return (e.rain == null ? 'The warm air rode up the ramp, but it was too dry to rain. ' : 'It rained ' + (e.front - Math.max(0, e.rain)).toFixed(0) + ' h before the front was due. The model shows why: the warm air rides up over the cold air, so its cloud and rain run far ahead. ') + 'Your picnic ' + (w.rain > 0.1 ? 'was soaked.' : 'stayed dry' + (w.halo && w.sun > 8 ? ', under a ring of light.' : '.')) + ' Drag the front to see any hour again.'; } },
    occluded: { ask: S => { const p = asked(S); return 'A cold front at ' + p.vc + ' km/h is ' + p.gap + ' km behind a warm front at ' + p.vw + ' km/h. Warm air fills the gap between them. Where will that warm air be after two days?'; }, options: [{ v: 'lifted', label: 'Lifted clear off the ground' }, { v: 'narrower', label: 'On the ground, in a narrower strip' }, { v: 'wide', label: 'On the ground, as wide or wider' }, { v: 'mixed', label: 'Gone: mixed into the cold air' }], about: S => { const p = asked(S); return [p.vc, p.vw, p.gap].join(); }, now: 'Watch the strip of ground that the warm air touches.', answer: S => occAnswer(S.p), done: S => occDone(S.oh),
      why: S => { const p = S.p, a = occAnswer(p), d = p.vc - p.vw; return a === 'lifted' ? 'The cold front gained ' + d + ' km each hour, so it closed ' + p.gap + ' km in ' + meetHour(p).toFixed(0) + ' h. With heavier air on both sides, the warm air could only go up. It is still there, overhead.' : a === 'narrower' ? 'The cold front gained only ' + d + ' km each hour: ' + d * 48 + ' km in 48 h, less than the gap.' : d === 0 ? (p.vc ? 'Both move at one speed, so the gap stays.' : 'Neither side pushed the other away. This is a stationary front, and ' + occMm(p, townKm(p), 48).toFixed(0) + ' mm of rain fell on one town.') : 'The warm front runs ahead faster, so the strip grows by ' + -d + ' km each hour.'; } },
    track: { ask: S => { const p = asked(S); return 'A front will cross the plain tonight. The air behind it is ' + (p.strength ? p.strength + ' °C colder than' : 'just as warm as') + ' the air ahead of it. Station A writes down pressure and temperature. Which pen will move first?'; }, options: [{ v: 'barometer', label: 'The pressure pen' }, { v: 'thermometer', label: 'The temperature pen' }, { v: 'together', label: 'Both at one moment' }, { v: 'nothing', label: 'Neither: nothing will change' }], about: S => { const p = asked(S); return [p.front, p.strength, p.visit].join(); }, now: 'Watch paper A. Blue is pressure, orange is temperature.', answer: S => trackAnswer(trackP(S.p)), done: S => S.th >= TRACKH,
      why: S => { const p = trackP(S.p), w = firstWord(p, S.p.sa); return w == null ? 'Without a difference between two airs there is no front. The slow rise and fall is only day and night.' : 'The pressure began to fall ' + (w.barometer == null ? 'hours' : Math.max(1, -w.barometer).toFixed(0) + ' h') + ' before the front. The temperature jumped only when the front itself went by. So plant each flag at the jump. Then work out when to wake town D.'; } }
  };
  /* a result, once reached, is never taken back: the first answer and its reason stand until the experiment is set up again */
  Object.keys(PREDICT).forEach(k => { const P = PREDICT[k], { answer, done, why } = P, has = S => S.fin && S.fin.k === k; P.done = S => { if (has(S)) return true; if (!done(S)) return false; const a = answer(S), w = why(S); S.fin = { k, a, w, p: Object.assign({}, S.p) }; return true; }; P.answer = S => has(S) ? S.fin.a : answer(S); P.why = S => has(S) ? S.fin.w : why(S); });

  /* ============================================================
     THE STUDENT'S HANDS
     ============================================================ */
  const snapTo = (v, s) => Math.round(v / s) * s;
  function onDrag(S, e) {
    const p = S.p, going = S.ta > 0, G = window.GL3, set = (k, v) => { S.held = null; S.grip = null; if (p[k] !== v) L.set(S, k, v); };
    if (e.id === 'globe') { if (e.phase === 'start') set('spin', p.spin === false); return; }
    if (e.phase === 'start') { S.grip = e.id; S.pull = 0; S.held = Object.assign({}, p); S.v0 = { A: p.A, B: p.B }; S.bxy = null; S.dropAt = null; return; }
    if (e.phase !== 'move') {
      const id = S.grip; S.grip = null; S.held = null;
      if (id === 'block' && S.bxy) { let k = p.place, d = 1e9; Object.keys(PLACES).forEach(n => { const q = mapXY(...PLACES[n].at), r = Math.hypot(q[0] - S.bxy[0], q[1] - S.bxy[1]); if (r < d) { d = r; k = n; } }); S.bxy = null; set('place', k); }
      if (id === 'drop' && S.dropAt) { const L0 = Math.hypot(S.dropAt[0] - p.lx / 1000, S.dropAt[1] + 0.4 - p.ly / 1000), H0 = Math.hypot(S.dropAt[0] - p.hx / 1000, S.dropAt[1] + 0.4 - p.hy / 1000); S.dropAt = null; set('which', L0 <= H0 ? 'low' : 'high'); }
      if (id === 'basket') dropMore(S, S.basket[0], S.basket[1]);
      if ((id === 'low' || id === 'high') && !going) balloonsNew(S);
      return;
    }
    S.pull -= e.dy;
    if (e.id === 'block' && p.job === 'rest') { const q = onGround(S, e, BLOCK.h + 0.2, S.bxy || blockAt(S)); S.bxy = [clamp(q[0], -3.4, 3.4), clamp(q[1], -2.4, 2.4)]; }
    if (e.id === 'low' || e.id === 'high') { const l = e.id === 'low', q = onGround(S, e, 0.05, l ? [p.lx / 1000, p.ly / 1000] : [p.hx / 1000, p.hy / 1000]), x = clamp(q[0] * 1000, -1250, 1250), y = clamp(q[1] * 1000, -700, 700), ox = l ? p.hx : p.lx, oy = l ? p.hy : p.ly, d = Math.hypot(x - ox, y - oy); if (d >= 900) { if (l) { p.lx = x; p.ly = y; } else { p.hx = x; p.hy = y; } if (!going) balloonsNew(S); } }
    if (e.id === 'drop') { const q = onGround(S, e, 0.06, S.dropAt || [centre(HP(p))[0] / 1000, centre(HP(p))[1] / 1000 - 0.72]); S.dropAt = [clamp(q[0], -1.6, 1.6), clamp(q[1], -1.1, 1.1)]; }
    if (e.id === 'basket') { const q = onGround(S, e, 0.06, [S.basket[0] / 1000, S.basket[1] / 1000]); S.basket = [clamp(q[0], -1.6, 1.6) * 1000, clamp(q[1], -1.05, 1.05) * 1000]; }
    if (e.id === 'TA' && !going) p.A = clamp(Math.round(S.v0.A + S.pull * 0.3), -10, 30); if (e.id === 'TB' && !going) p.B = clamp(Math.round(S.v0.B + S.pull * 0.3), -10, 30);
    if (e.id === 'nose' && S.fin && p.A !== p.B) { const q = sidesOf(p).dir, R = gateReach(p), M9 = TOWNX - R + 110; S.pd = M9 * G.along(S, e, [q * R / 100, -1.02, 0.10], [q * (R + M9) / 100, -1.02, 0.10]); }
    if (e.id === 'spot' && !going) p.far = clamp(snapTo(FAR0 - 1600 * G.along(S, e, [-MW / 2, -0.03, TZ], [MW / 2, -0.03, TZ]), 50), 550, 1400);
    if (e.id === 'front' && S.fin) { const q = WP(p), km = 1600 * G.along(S, e, [-MW / 2, -0.03, TZ], [MW / 2, -0.03, TZ]); S.scrub = true; S.wh = clamp((FAR0 - km) / q.speed, 0, hoursMax(q)); }
    if ((e.id === 'vc' || e.id === 'vw' || e.id === 'gap') && !going) { const gx = p.gap / 200, x = -8 + 16 * G.along(S, e, [-8, OY0 - 1, 0.16], [8, OY0 - 1, 0.16]); if (e.id === 'vc') p.vc = clamp(snapTo((x + gx - ARM) / VK, 5), 0, 70); if (e.id === 'vw') p.vw = clamp(snapTo((x - gx - ARM) / VK, 5), 0, 40); if (e.id === 'gap') p.gap = clamp(snapTo(x * 200, 50), 100, 1000); }
    if ((e.id === 'sa' || e.id === 'sb' || e.id === 'sc') && !going) { p[e.id] = 1100 * G.along(S, e, [0, -0.12, 0.1], [11, -0.12, 0.1]); spread(p, e.id); }
    const row = { f0: 0, f1: 1, f2: 2, siren: 3 }[e.id]; if (row != null && S.siren == null && S.th >= TRACKH) { const nar = S.nar, z = rowZ(row, nar) + rowH(nar) * 0.45, h = TH0 + (TRACKH - TH0) * G.along(S, e, desk(RP.x0, z, -0.05), desk(RP.x1, z, -0.05)), v = clamp(Math.round(h * 4) / 4, TH0, TRACKH); if (row < 3) S.flags[row] = v; else S.sirenAt = v; }
  }
  function onPointer(S, x, y, down, type) { if (type !== 'pointerdown') return; const k = S.p.setup === 'track' && (S.pad || []).find(k => x >= k.x && x <= k.x + k.w && y >= k.y && y <= k.y + k.h); if (k) { k.f(); return; } if (kit()) kit().chipHit(S, x, y); }
  function drawStage(S, g) { S.nar = tall(g); ({ masses: drawMasses, highs: drawHighs, cold: drawCold, warm: drawWarm, occluded: drawOcc, track: drawTrack })[S.p.setup](S, g); }

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const is = v => S => S.p.setup === v, d0 = v => minus((+v).toFixed(0)), busy = w => S => S.ta > 0 && !S.fin ? w : '';
  L.register({
    id: 'g6d-fronts',
    grade: 6, unit: '6D', topics: ['D4'],
    subject: 'earth',
    name: 'Air Masses and Fronts',
    chapter: 'Water, Atmosphere and Weather',
    exams: ['NGSS MS-ESS2-5', 'NGSS MS-ESS2-6', 'CAST'],
    weight: 'Core',
    is3D: true, bloom: false,
    autoplay: true,
    stageHint: S => { const on = S.ta > 0, run = on && !S.fin; return ({ masses: S.p.job === 'rest' ? 'Gold ring: carry the block of air to another place' : 'Choose another path in the controls', highs: S.fin ? 'Gold rings: L, H, the Earth, and more balloons' : on ? 'Watch where the dots lead' : 'Gold rings: move L, H and the balloons; press the Earth', cold: run ? (S.p.A === S.p.B ? 'Watch the specks' : 'Watch the specks: blue is colder air') : S.fin ? (S.p.A !== S.p.B ? 'Gold ring: pull the front to the town' : 'Press Reset to change the two airs') : 'Gold rings: warm or cool each side', warm: run ? 'Watch the sky, and the red flag' : S.fin ? 'Gold ring: drag the front to any hour' : 'Gold ring: move the picnic', occluded: run ? 'Watch the strip of warm ground' : S.fin ? 'Press Reset to race them again' : 'Gold rings: the speed of each front, and the gap', track: run ? 'Watch the pens' : S.siren != null ? 'Press Reset for another try' : S.fin ? 'Gold rings: a flag for each paper, and the siren' : 'Gold rings: roll the stations' })[S.p.setup]; },
    predict: PREDICT,
    plain: S => PLAIN[S.p.setup],
    lede: 'Hold a week of weather in one hand: <b>park a block of air</b> on the snowfields, or send it over the Great Lakes. Let go of <b>fifty balloons</b> round a low, then <b>stop the Earth</b>. Pull out a <b>gate</b> between two airs. Lie on a picnic blanket and <b>read the sky</b> a day ahead. Race two fronts. Then track a front <b>in the dark</b>, and wake a town in time.',

    params: preset({}),
    presets: [
      { name: 'A week on the snowfields', params: preset({}) },
      { name: 'A week over the Gulf', params: preset({ place: 'gulf' }) },
      { name: 'A week in the summer desert', params: preset({ place: 'desert', season: 'summer' }) },
      { name: 'Winter air meets the Great Lakes', params: preset({ job: 'send' }) },
      { name: 'Pacific air over the Rockies', params: preset({ job: 'send', path: 'mprockies' }) },
      { name: 'Fifty balloons round a low', params: preset({ setup: 'highs' }) },
      { name: 'Stop the Earth', params: preset({ setup: 'highs', spin: false }) },
      { name: 'The same low, south of the equator', params: preset({ setup: 'highs', lat: -45 }) },
      { name: 'Balloons round the high', params: preset({ setup: 'highs', which: 'high' }) },
      { name: 'Gate: 4 °C against 26 °C', params: preset({ setup: 'cold' }) },
      { name: 'Gate: 26 against 26', params: preset({ setup: 'cold', A: 26, B: 26 }) },
      { name: 'Gate: dry desert air on the right', params: preset({ setup: 'cold', A: 8, B: 30, Td: -5 }) },
      { name: 'Picnic, 1,300 km ahead', params: preset({ setup: 'warm' }) },
      { name: 'Picnic, 800 km ahead, at noon tomorrow', params: preset({ setup: 'warm', far: 800, hour: 28 }) },
      { name: 'A warm front with dry air', params: preset({ setup: 'warm', T: 24, dew: 2 }) },
      { name: 'One front catches another', params: preset({ setup: 'occluded' }) },
      { name: 'Two fronts that will not move', params: preset({ setup: 'occluded', vc: 0, vw: 0 }) },
      { name: 'The first night watch', params: preset({ setup: 'track' }) },
      { name: 'A slower front', params: preset({ setup: 'track', front: 2 }) },
      { name: 'A fast one, early', params: preset({ setup: 'track', front: 3 }) }
    ],

    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'The block of air', when: is('masses'), items: [
        { key: 'job', type: 'select', label: 'What to do with it', restructure: true, rebuild: true, options: [{ value: 'rest', label: 'let it rest somewhere' }, { value: 'send', label: 'send it on its way' }] },
        { key: 'place', when: S => S.p.job === 'rest', type: 'select', label: 'Park it over', restructure: true, options: Object.keys(PLACES).map(k => ({ value: k, label: PLACES[k].name })) },
        { key: 'days', when: S => S.p.job === 'rest', label: 'Days there', min: 0, max: 14, step: 1, unit: '', fmt: d0, restructure: true },
        { key: 'path', when: S => S.p.job === 'send', type: 'select', label: 'Path', restructure: true, rebuild: true, options: Object.keys(PATHS).map(k => ({ value: k, label: PATHS[k].name })) },
        { key: 'speed', when: S => S.p.job === 'send', label: 'Speed', min: 15, max: 70, step: 1, unit: 'km/h', fmt: d0, restructure: true },
        { key: 'season', type: 'select', label: 'Season', restructure: true, options: [{ value: 'winter', label: 'winter' }, { value: 'summer', label: 'summer' }] }] },
      { group: 'The map', when: is('highs'), items: [
        { key: 'which', type: 'select', label: 'Balloons round the', restructure: true, options: [{ value: 'low', label: 'low, L' }, { value: 'high', label: 'high, H' }] },
        { key: 'low', label: 'Pressure at L', min: 971, max: 1013, step: 6, unit: 'hPa', fmt: d0, restructure: true },
        { key: 'high', label: 'Pressure at H', min: 1013, max: 1043, step: 6, unit: 'hPa', fmt: d0, restructure: true }] },
      { group: 'The Earth', when: is('highs'), items: [
        { key: 'lat', label: 'Place', min: -60, max: 60, step: 15, unit: '', fmt: v => latWord(+v), restructure: true },
        { key: 'spin', type: 'toggle', label: 'The Earth turns', restructure: true }] },
      { group: 'Two airs', when: is('cold'), items: [
        { key: 'A', label: 'Left air', min: -10, max: 30, step: 1, unit: '°C', fmt: d0, restructure: true },
        { key: 'B', label: 'Right air', min: -10, max: 30, step: 1, unit: '°C', fmt: d0, restructure: true },
        { key: 'Td', label: 'Dew point of the warmer air', min: -5, max: 28, step: 1, unit: '°C', fmt: d0, restructure: true, off: S => S.p.A === S.p.B ? 'Neither side is the warmer one' : '' }] },
      { group: 'Afterwards', when: is('cold'), items: [
        { key: 'push', label: 'Speed of the front', min: 10, max: 90, step: 5, unit: 'km/h', fmt: d0, off: S => S.p.A === S.p.B ? 'Equal airs make no front' : '' }] },
      { group: 'The picnic', when: is('warm'), items: [
        { key: 'far', label: 'The front is now', min: 550, max: 1400, step: 50, unit: 'km away', fmt: v => fmtN(+v), restructure: true },
        { key: 'hour', label: 'Picnic in', min: 0, max: 48, step: 1, unit: 'h', fmt: d0, off: S => S.ta > 0 && !S.fin ? 'The day has begun' : '' }] },
      { group: 'The warm front', when: is('warm'), items: [
        { key: 'vf', label: 'Its speed', min: 15, max: 40, step: 5, unit: 'km/h', fmt: d0, restructure: true },
        { key: 'T', label: 'Warm air behind it', min: 13, max: 25, step: 1, unit: '°C', fmt: d0, restructure: true },
        { key: 'dew', label: 'Its dew point', min: -10, max: 22, step: 1, unit: '°C', fmt: d0, restructure: true }] },
      { group: 'The race', when: is('occluded'), items: [
        { key: 'vc', label: 'Cold front', min: 0, max: 70, step: 5, unit: 'km/h', fmt: d0, restructure: true },
        { key: 'vw', label: 'Warm front', min: 0, max: 40, step: 5, unit: 'km/h', fmt: d0, restructure: true },
        { key: 'gap', label: 'Warm air between them', min: 100, max: 1000, step: 50, unit: 'km', fmt: d0, restructure: true }] },
      { group: 'The front', when: is('track'), items: [
        { key: 'front', type: 'select', label: 'Tonight', restructure: true, options: [{ value: 1, label: 'front 1' }, { value: 2, label: 'front 2' }, { value: 3, label: 'front 3' }] },
        { key: 'visit', label: 'Another night', min: 0, max: 9, step: 1, unit: '', fmt: v => 'night ' + (+v + 1), restructure: true },
        { key: 'strength', label: 'Air behind it is colder by', min: 0, max: 15, step: 1, unit: '°C', fmt: d0, restructure: true }] },
      { group: 'The stations', when: is('track'), items: [
        { key: 'sa', label: 'Station A at', min: 0, max: 500, step: 50, unit: 'km', fmt: d0, restructure: true },
        { key: 'sb', label: 'Station B at', min: 200, max: 700, step: 50, unit: 'km', fmt: d0, restructure: true },
        { key: 'sc', label: 'Station C at', min: 400, max: 900, step: 50, unit: 'km', fmt: d0, restructure: true }] }
    ],

    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ masses: S.p.job === 'send' ? 'The air on its way' : 'The air, day by day', highs: 'Are they coming in or going out?', cold: 'How far the colder air slides', warm: 'Cloud over your picnic', occluded: 'The strip of warm ground', track: 'Your flags: where and when' })[S.p.setup], draw: plot1 },
      { title: S => ({ masses: 'Temperature at each height', highs: 'Air climbing and sinking', cold: 'What the town feels', warm: 'Thermometer and barometer at the picnic', occluded: 'Rain in town A', track: 'More pens at station A' })[S.p.setup], draw: plot2 }
    ],
    readouts, equation, eqNote: EQ_NOTE,

    problems: [
      { source: 'NWS lake-effect rule · negative numbers', params: preset({ job: 'send' }),
        q: 'Winter air reaches a lake. At 1.5 km up it is at −16 °C. The lake is at 4 °C. Bands of snow cloud need a difference of at least 13 °C. How much warmer is the lake?',
        predict: { label: 'Difference', unit: '°C', tol: 0.06 }, measure: () => 20,
        working: '4 − (−16) = <b>20 °C</b>. That is more than 13, so expect bands of snow.' },
      { source: 'CAST pattern · distance, speed, time', params: preset({ job: 'send' }),
        q: 'The way from northern Canada over the lakes to New York is about 2,670 km. The air travels at 36 km/h. How many hours does it take?',
        predict: { label: 'Time', unit: 'h', tol: 0.03 }, measure: S => pathRun(massP(S.p)).hours,
        working: '2,670 ÷ 36 = <b>74 h</b>, about three days.' },
      { source: 'CAST pattern · unit rates', params: preset({ setup: 'highs' }),
        q: 'The low is 989 hPa and the high 1031 hPa. They are 1,500 km apart. By how much does the pressure change, on average, in each 100 km?',
        predict: { label: 'Change in 100 km', unit: 'hPa', tol: 0.02 }, measure: S => (S.p.high - S.p.low) / 15,
        working: '1031 − 989 = 42 hPa, and 42 ÷ 15 = <b>2.8 hPa</b>.' },
      { source: 'Espy’s rule · ratios', params: preset({ setup: 'cold' }),
        q: 'Cloud begins 125 m up for each degree between the air’s temperature and its dew point. The warm air is at 26 °C, with a dew point of 20 °C. How high does cloud begin?',
        predict: { label: 'Cloud begins at', unit: 'm', tol: 0.01 }, measure: S => stormOf(S.p).base,
        working: '26 − 20 = 6, and 6 × 125 = <b>750 m</b>.' },
      { source: 'CAST pattern · distance, speed, time', params: preset({ setup: 'cold' }),
        q: 'The band of rain along this cold front is 45 km wide. The front moves at 45 km/h. For how long will it rain on the town?',
        predict: { label: 'Rain lasts', unit: 'h', tol: 0.02 }, measure: S => stormOf(S.p).hours,
        working: '45 ÷ 45 = <b>1 h</b>. Cold fronts bring short, heavy rain.' },
      { source: 'CAST pattern · distance, speed, time', params: preset({ setup: 'warm' }),
        q: 'The rain ahead of this warm front is 500 km wide, and it moves at 25 km/h. For how long will it rain? Compare with the cold front.',
        predict: { label: 'Rain lasts', unit: 'h', tol: 0.02 }, measure: S => WARM.rain / S.p.vf,
        working: '500 ÷ 25 = <b>20 h</b>. That is twenty times as long, but the rain is much lighter.' },
      { source: 'CAST pattern · catching up', params: preset({ setup: 'occluded' }),
        q: 'A cold front at 45 km/h chases a warm front at 25 km/h. The gap is 300 km. After how many hours does it catch up?',
        predict: { label: 'They meet after', unit: 'h', tol: 0.02 }, measure: S => meetHour(S.p),
        working: 'It gains 45 − 25 = 20 km each hour, and 300 ÷ 20 = <b>15 h</b>.' },
      { source: 'NGSS MS-ESS2-5 pattern · rates', params: preset({ setup: 'track' }),
        q: 'A front passes station B, at 500 km, at 5:30 pm. It passes station C, at 800 km, at 1 am. How fast is it moving?',
        predict: { label: 'Speed', unit: 'km/h', tol: 0.02 }, measure: () => 300 / 7.5,
        working: '800 − 500 = 300 km in 7.5 h, and 300 ÷ 7.5 = <b>40 km/h</b>.' }
    ],

    walkthrough: [
      { title: 'A week on the snowfields', ask: 'Mild air stops over snowy Canada for a week. It will get cold. Will it also get dry? If so, where does its water go?', reveal: 'It gets dry. Cold air can hold little vapour, so the rest froze out and fell as frost and light snow. The lens shows the ground taking energy from the air.', params: preset({}) },
      { title: 'The same air meets the lakes', ask: 'Now this bitter, dry air sets out for New York. Can dry air bring a snowstorm?', reveal: 'Yes. The lakes are far warmer than the air. They heat it from below and load it with vapour. It rises in long rows of cloud, and drops its snow on the far shore.', params: preset({ job: 'send' }) },
      { title: 'Fifty balloons', ask: 'The needle is lowest at L. Air is pushed toward it from all sides. Will the balloons go straight there?', reveal: 'No. They curl in, against the clock, because the Earth turns under them. Near the middle they climb, and there the cloud forms.', params: preset({ setup: 'highs' }) },
      { title: 'Stop the Earth', ask: 'Only a computer can do this. The Earth stands still, and nothing else has changed. What will be missing from the storm?', reveal: 'The swirl. The balloons go straight in. With nothing to bend the wind, a low fills up quickly, so big storms could not last.', params: preset({ setup: 'highs', spin: false }) },
      { title: 'The gate', ask: 'Cold air on the left, warm damp air on the right. Pull out the gate. Will they mix, or will one of them win?', reveal: 'The cold air wins the ground. A box of it holds more particles, so it is heavier and slides under. The warm air is thrown up, and its vapour builds the storm.', params: preset({ setup: 'cold' }) },
      { title: 'The same gate, dry air', ask: 'This time the warm air is dry. It will be lifted just the same. Where will the storm be?', reveal: 'There is none. Lifting is not enough: cloud needs vapour.', params: preset({ setup: 'cold', A: 8, B: 30, Td: -5 }) },
      { title: 'A ring round the Sun', ask: 'You lie on the blanket. A thin veil has covered the sky, with a ring of light round the Sun. How far away is the front?', reveal: 'About 1,100 km. The warm air is riding up a long ramp of cold air, and the ice cloud is at its top. People have known this sign for ages: a ring round the Sun, rain before long.', params: preset({ setup: 'warm' }) },
      { title: 'One front catches the other', ask: 'The strip of warm air on the ground gets narrower, and is gone. Is the warm air gone?', reveal: 'No. It floats over both cold airs like a lid. It goes on making cloud and rain for about a day.', params: preset({ setup: 'occluded' }) },
      { title: 'Wake the town', live: true, ask: 'Let the pens write. Plant a flag where the <b>temperature</b> jumps on each paper. Work out the speed, then set the siren for town D.', reveal: 'Distance between two stations ÷ time between their flags gives the speed. The rain can fall before or after the front, so it is a poor sign. The jump in temperature marks the edge itself.', params: preset({ setup: 'track' }) }
    ],

    quiz: [
      { q: 'Air rests over the Gulf of Mexico for a week. It becomes', options: ['cold and dry', 'hot and dry', 'warm and damp', 'cold and damp'], answer: 2, why: 'It takes on the warmth of the sea, and its water.' },
      { q: 'Near the ground, the wind round a low in the United States', options: ['blows straight in', 'curls in, against the clock', 'curls out, with the clock', 'stands still'], answer: 1, why: 'Air is pushed toward the low, and the turning Earth bends it to the right.' },
      { q: 'Cold air meets warm air. What happens?', options: ['The cold air slides under', 'The warm air slides under', 'They become one mild air', 'They bounce apart'], answer: 0, why: 'Cold air is heavier, box for box. Only a thin edge mixes.' },
      { q: 'Before a warm front arrives you will most likely see', options: ['a sudden storm, then blue sky', 'nothing at all', 'only a cold wind', 'thin high cloud, then lower grey cloud and steady rain'], answer: 3, why: 'The warm air climbs a long ramp. You see the high end of it first.' },
      { q: 'A front passes three stations, each 300 km from the last, at 2 pm, 9 pm and 4 am. Its speed is about', options: ['7 km/h', '100 km/h', '43 km/h', '300 km/h'], answer: 2, why: '300 km in 7 h is about 43 km/h.' },
      { q: 'The sky is often clear in a high because the air there', options: ['is thin', 'sinks and warms', 'rises and cools', 'never moves'], answer: 1, why: 'Sinking air warms, so its vapour cannot turn into cloud.' }
    ],

    notes: '<p><b>An air mass</b> is a huge body of air that has taken on the warmth and the damp of the place it rested on. Snowfields make it cold and dry, warm seas make it warm and damp.</p>' +
      '<p><b>Highs and lows.</b> Air is pushed from high to low pressure, and the turning Earth bends its path. Air climbs in a low and makes cloud. It sinks in a high, and the sky clears.</p>' +
      '<p><b>A front</b> is the edge between two air masses. The colder air is heavier and stays underneath.</p>' +
      '<p><b>Cold front:</b> steep and fast. A short burst of heavy rain, then colder, drier air. <b>Warm front:</b> gentle and slow. Thin high cloud, then hours of steady rain, then milder air.</p>' +
      '<p><b>Occluded front:</b> a cold front has caught a warm one, and the warm air is off the ground. <b>Stationary front:</b> neither side moves, and it can rain on one place for days.</p>' +
      '<p><b>Tracking.</b> Note when the front passes each station. Distance ÷ time gives its speed, and the speed tells you when it will arrive.</p>' +
      '<p><b>In this lab</b> land and sea are smooth, the low is round, and fronts keep one speed. Real fronts bend, change speed and are steered by mountains.</p>' +
      '<div class="pyq"><em>Misconception to catch</em> “A front is a wall of air.” It leans. A cold front climbs 1 km for every 100 to 200 km, and a warm front is flatter still.</div>'
  });

  L.models = L.models || {};
  L.models['g6d-fronts'] = { es, LCL, density, moistLapse, overPeaks, PLACES, SOURCES, GROUND, PATHS, restRun, heatOf, massAt, massWord, massAnswer, massOptions, massDone, pathRun, pathAtHour, lakeDay, lakeRule, pathAnswer, pathDone, prepare,
    pressureAt, windAt, balance, pushes, geostrophic, climbAt, cloudOver, ringFlow, balloonsRound, balloonsStep, swirl, highsAnswer, askOf, keepApart, highsDone, fillHours,
    GATE, gateSpeed, gateReach, gateStop, gateNose, coldDepth, mixEdge, mixShare, gateEnergy, coldAnswer, gateDone, frontDepth, frontX, sidesOf, parcel, stormOf, coldTown, passHour, coldDone,
    rampKm, rampBack, warmRate, skyAt, warmTown, warmEvents, warmAnswer, warmDone, warmStrip, warmLow, lensEdges, meetHour, meetX, occRain, occMm, occAnswer, occDone,
    hiddenOf, passes, record, firstWord, trackAnswer, arrivalD, speedFrom, fairError, sirenScore, trackDone, setup, step, onDrag, preset, PREDICT, armSiren, spread, shown, skyMix, WP, HP, readouts };
})(window.InsightLab);
