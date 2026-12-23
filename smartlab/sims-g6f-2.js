/* ============================================================
   GRADE 6 · UNIT F · GLOBAL WARMING AND HUMAN IMPACT
   6F-2  Reading the Climate Record
   (F2.1 ice cores; F2.2 tree rings and coral bands; F2.3 the instrumental
    record; F2.4 sea level and sea ice; F2.5 the Keeling curve; F2.6 independent
    evidence agreeing; F4.1 correlation and causation; F4.2 reading a graph
    critically; F4.3 applying this to climate data; F4.4 evaluating a claim with
    several lines of evidence; F4.5 overstated and understated claims)

   Nine instruments that read the same history. The reference records are the
   published ones (annual where they exist, turning points where the curve is
   long); each instrument reads them through its own response, its own noise
   and its own mistakes, and the statistics are computed, not written in.
   Registration and every model load without a page; only the drawing uses
   window.GL3, A3 and KITMS.
   ============================================================ */
(function (L) {
  'use strict';
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const interp = (K, x, j) => { j = j || 1; if (x <= K[0][0]) return K[0][j]; for (let i = 1; i < K.length; i++) if (x <= K[i][0]) return lerp(K[i - 1][j], K[i][j], (x - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return K[K.length - 1][j]; };
  const h01 = (a, b, c) => { let t = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647 ^ 0x5bd1e995)) | 0; t = Math.imul(t ^ t >>> 13, 1274126177); t ^= t >>> 16; t = Math.imul(t, 2246822519); return ((t ^ t >>> 13) >>> 0) / 4294967296; };
  const gau = (a, b, c) => Math.sqrt(-2 * Math.log(1e-9 + (1 - 1e-9) * h01(a, b, c))) * Math.cos(TAU * h01(a, b, (c | 0) + 7919));

  /* ---------------- the published records ---------------- */
  // GISTEMP v4: global surface temperature, °C relative to 1951–1980, 1880–2024
  const GT0 = 1880, GT = [-.17, -.09, -.11, -.18, -.28, -.33, -.31, -.36, -.17, -.10, -.35, -.23, -.27, -.31, -.30, -.23, -.11, -.11, -.27, -.18, -.08, -.16, -.28, -.37, -.47, -.26, -.22, -.39, -.43, -.49,
    -.44, -.44, -.36, -.35, -.15, -.14, -.36, -.46, -.30, -.28, -.27, -.19, -.28, -.26, -.27, -.22, -.11, -.22, -.21, -.36, -.16, -.10, -.16, -.29, -.13, -.20, -.15, -.03, 0, -.02,
    .13, .19, .07, .09, .20, .09, -.07, -.03, -.11, -.11, -.17, -.07, .01, .08, -.13, -.14, -.19, .05, .06, .03, -.03, .06, .03, .05, -.20, -.11, -.06, -.02, -.08, .05,
    .03, -.08, .01, .16, -.07, -.01, -.10, .18, .07, .16, .26, .32, .14, .31, .16, .12, .18, .32, .39, .27, .45, .41, .22, .23, .31, .45, .33, .46, .61, .38,
    .39, .54, .63, .62, .53, .68, .64, .66, .54, .66, .72, .61, .65, .68, .75, .90, 1.01, .92, .85, .98, 1.02, .85, .89, 1.17, 1.28];
  // Mauna Loa annual mean CO₂, ppm (NOAA GML / Scripps), 1959–2024
  const ML0 = 1959, ML = [315.98, 316.91, 317.64, 318.45, 318.99, 319.62, 320.04, 321.37, 322.18, 323.05, 324.62, 325.68, 326.32, 327.46, 329.68, 330.19, 331.13, 332.03, 333.84, 335.41, 336.84, 338.76, 340.12, 341.48, 343.15, 344.87, 346.35, 347.61, 349.31, 351.69,
    353.20, 354.45, 355.70, 356.54, 357.21, 358.96, 360.97, 362.74, 363.88, 366.84, 368.54, 369.71, 371.32, 373.45, 375.98, 377.70, 379.98, 382.09, 384.02, 385.83, 387.64, 390.10, 391.85, 394.06, 396.74, 398.81, 401.01, 404.41, 406.76, 408.72, 411.66, 414.24, 416.45, 418.56, 421.08, 424.61];
  // September Arctic sea ice extent, million km² (NSIDC), 1979–2024
  const SI0 = 1979, SI = [7.05, 7.67, 7.14, 7.30, 7.39, 6.81, 6.70, 7.41, 7.28, 7.37, 7.01, 6.14, 6.47, 7.47, 6.40, 7.14, 6.08, 7.58, 6.69, 6.54, 6.12, 6.25, 6.73, 5.83, 6.12, 5.98, 5.50, 5.86, 4.27, 4.69, 5.26, 4.87, 4.56, 3.57, 5.21, 5.22, 4.62, 4.53, 4.82, 4.79, 4.36, 4.00, 4.95, 4.90, 4.37, 4.35];
  // global mean sea level, mm (tide-gauge reconstructions, then altimetry), 1880 = 0
  const SL = [[1880, 20], [1900, 45], [1910, 50], [1920, 58], [1930, 68], [1940, 86], [1950, 102], [1960, 112], [1970, 121], [1980, 136], [1990, 155], [1993, 161], [2000, 182], [2010, 214], [2020, 250], [2024, 266]];
  // ice-core turning points: age (thousand years), CO₂ (ppm, Bereiter 2015), Antarctic temperature against the last 1,000 y (°C, Jouzel 2007)
  const CORE800 = [[0, 280, 0], [5, 268, 0], [8, 260, .3], [11, 265, 1], [14.5, 238, -3.5], [17.5, 195, -8], [21, 188, -9], [28, 192, -8.6], [38, 208, -6.8], [48, 205, -7.2], [57, 215, -6], [65, 196, -8.4], [73, 232, -4.6], [83, 230, -4.6], [90, 215, -6], [98, 238, -3.6], [108, 245, -3.6], [116, 272, -1.2], [124, 275, 1.4], [128.5, 286, 4.2], [133, 235, -2.5], [138, 196, -7.6], [150, 194, -8.2], [160, 192, -8.4], [175, 200, -6.6], [186, 196, -7.6], [194, 238, -3], [203, 248, -2.4], [215, 246, -1.8], [226, 214, -6.4], [236, 256, -1.2], [241, 280, 2.2], [247, 222, -5.4], [258, 196, -7.6], [270, 198, -8], [284, 240, -3.6], [292, 226, -5.4], [302, 252, -3], [314, 266, -1.2], [324, 270, .4], [332, 298, 3.4], [338, 246, -3], [346, 200, -8.2], [358, 194, -8.6], [370, 224, -5.4], [382, 254, -3.2], [398, 278, 1.2], [408, 282, 2.2], [420, 272, -.4], [428, 220, -6.6], [440, 202, -8.8], [456, 206, -7.6], [472, 232, -5], [486, 240, -3.6], [498, 236, -3.8], [514, 212, -6.6], [530, 218, -5.8], [546, 206, -7.4], [562, 238, -4.6], [578, 252, -2.6], [592, 226, -5.4], [606, 218, -6], [618, 240, -3], [632, 196, -8.6], [648, 212, -7], [667, 175, -8.6], [682, 214, -6], [696, 240, -2.6], [710, 224, -5], [722, 194, -8], [736, 206, -6.4], [746, 182, -8.8], [760, 206, -6.6], [774, 236, -3.6], [786, 244, -2.4], [794, 210, -7], [805, 190, -9]];
  const LAG = 0.8;                                     // CO₂ follows Antarctic warming by about 800 ± 200 years at Termination III (Caillon 2003)
  const EDC = [[0, 0], [100, 2.4], [300, 9.5], [500, 19.5], [800, 43], [1000, 59], [1500, 105], [1700, 125], [2000, 176], [2200, 228], [2500, 320], [2700, 400], [2850, 470], [3000, 580], [3100, 690], [3190, 800]];   // Dome C depth (m) → age of the ice (thousand years), EDC3
  // Law Dome: depth → year of the ice; its air is about 60 years younger there, already allowed for here
  const LD = [[0, 1995], [70, 1978], [90, 1960], [120, 1930], [160, 1890], [200, 1850], [300, 1740], [450, 1560], [600, 1370], [800, 1080], [900, 900], [1000, 640], [1100, 0]];
  const LDCO2 = [[0, 277], [640, 278], [900, 279], [1000, 280], [1200, 284], [1400, 281], [1560, 281], [1610, 276], [1700, 277], [1750, 277], [1800, 283], [1850, 285], [1880, 290], [1900, 295.7], [1920, 303], [1940, 310.5], [1950, 311.5], [1960, 317], [1970, 325.7], [1978, 335], [1995, 361]];
  const CORES = { domec: { name: 'Dome C', H: 3270, max: 3190, place: '75° S, 123° E', dia: .1 }, lawdome: { name: 'Law Dome', H: 1200, max: 1100, place: '67° S, 113° E', dia: .1 } };

  const gtAt = y => { const k = clamp(y - GT0, 0, GT.length - 1), i = Math.floor(k); return i >= GT.length - 1 ? GT[GT.length - 1] : lerp(GT[i], GT[i + 1], k - i); };
  const mlAt = y => { const k = y - ML0 - .5; if (k < 0) return interp([[1880, 290], [1900, 295.7], [1920, 303], [1940, 310.5], [1950, 311.5], [1959.5, 315.98]], y); const i = Math.min(ML.length - 2, Math.floor(k)); return ML[i] + (ML[i + 1] - ML[i]) * (k - i); };
  const slAt = y => interp(SL, y);

  /* ---------------- statistics: a straight line and an honest error ----------------
     ordinary least squares; the error is widened for year-to-year memory (lag-1 autocorrelation) */
  function fit(P) {
    const n = P.length; if (n < 3) return { n, b: 0, a: 0, se: Infinity, r: 0 };
    let mx = 0, my = 0; P.forEach(q => { mx += q[0] / n; my += q[1] / n; });
    let sxx = 0, sxy = 0, syy = 0; P.forEach(q => { sxx += (q[0] - mx) * (q[0] - mx); sxy += (q[0] - mx) * (q[1] - my); syy += (q[1] - my) * (q[1] - my); });
    const b = sxy / sxx, a = my - b * mx, e = P.map(q => q[1] - a - b * q[0]); let s0 = 0, s1 = 0; e.forEach((v, i) => { s0 += v * v; if (i) s1 += v * e[i - 1]; });
    const rho = clamp(s0 > 0 ? s1 / s0 : 0, 0, .8), ne = Math.max(3, n * (1 - rho) / (1 + rho));
    return { n, a, b, rho, se: Math.sqrt(s0 / Math.max(1, n - 2) / sxx * (n / ne)), r: sxy / Math.sqrt(sxx * syy || 1) };
  }

  /* ---------------- 1 · the ice core ---------------- */
  const co2Ice = ka => interp(CORE800, ka + LAG), tIce = ka => interp(CORE800, ka, 2);
  function iceRead(o) {                                // core, depth, n (pieces crushed), leak (% modern air through cracks)
    const C = CORES[o.core], z = Math.min(o.depth, C.max), n = Math.max(1, o.n || 1), lk = (o.leak || 0) / 100;
    let ka, co2, T, smooth;
    if (o.core === 'domec') { ka = interp(EDC, z); smooth = .3; co2 = 0; T = tIce(ka); for (let i = -2; i <= 2; i++) co2 += co2Ice(Math.max(0, ka + i * smooth / 2)) / 5; }
    else { const y = interp(LD, z); ka = (1995 - y) / 1000; smooth = .01; co2 = interp(LDCO2, y); T = .35 * gau(Math.round(z / 5), 3, 1); }
    const e = []; for (let i = 0; i < n; i++) e.push(co2 + gau(Math.round(z), i, 5) * 3); const m = e.reduce((a, b) => a + b, 0) / n;
    const dz = 1, A = o.core === 'domec' ? (interp(EDC, Math.min(C.max, z + dz)) - interp(EDC, Math.max(0, z - dz))) * 1000 / Math.min(2 * dz, z + dz) : (interp(LD, Math.max(0, z - dz)) - interp(LD, Math.min(C.max, z + dz))) / Math.min(2 * dz, z + dz);
    return { z, ka, year: 1995 - ka * 1000, true: co2, co2: m * (1 - lk) + 424.6 * lk, se: 3 / Math.sqrt(n), T, perM: A, smooth, clean: lk < .005 };
  }
  /* which comes first at the end of an ice age? Slide one curve over the other and find the best match. */
  function lagOf(a0, a1) { let best = [0, -2]; for (let lag = -2; lag <= 3.001; lag += .1) { const P = []; for (let a = a0; a <= a1; a += .25) P.push([tIce(a + lag), co2Ice(a)]); const r = fit(P).r; if (r > best[1]) best = [lag, r]; } return { lag: best[0] * 1000, r: best[1] }; }
  const coreForcing = (c1, c0) => 5.35 * Math.log(c1 / c0);

  /* ---------------- 2 · tree rings and coral ---------------- */
  const SUMMER = [[1500, .02], [1580, -.12], [1640, -.28], [1700, -.30], [1760, -.12], [1800, -.14], [1840, -.22], [1880, -.18]], ERUPT = [[1601, .8], [1641, .5], [1695, .4], [1783, .4], [1816, .95], [1884, .4], [1912, .35]];
  const summerT = y => { let t = y < 1880 ? interp(SUMMER, y) + .13 * gau(y, 11, 2) : gtAt(y) * 1.25; ERUPT.forEach(([e, d]) => { if (y >= e && y < e + 3) t -= d * [1, .45, .2][y - e]; }); return t; };
  const rainOf = y => gau(y, 23, 4);                   // standard deviations from normal
  const SITES = { cold: { name: 'at the cold tree line', st: .34, sr: .11, sn: .28 }, dry: { name: 'on a dry valley floor', st: -.05, sr: .30, sn: .28 } };
  const TREE = { y0: 1780, y1: 2024 };
  const ringG = age => .32 + .75 * Math.exp(-age / 45);    // mm a year: wide when young, narrow when old
  function ringIndex(site, k, y) { const s = SITES[site]; return Math.max(.06, 1 + s.st * (summerT(y)) + s.sr * rainOf(y) + s.sn * gau(y, 101 + k * 13, 6)); }
  const ringW = (site, k, y) => ringG(y - TREE.y0) * ringIndex(site, k, y);
  const RC = {};
  function rings(o) {                                  // site, trees → the average index, the temperature it implies and how well that matches
    const key = o.site + o.trees; if (RC[key]) return RC[key];
    const s = SITES[o.site], rows = []; for (let y = TREE.y0; y <= TREE.y1; y++) { let m = 0; for (let k = 0; k < o.trees; k++) m += ringIndex(o.site, k, y) / o.trees; rows.push({ y, idx: m, T: summerT(y) }); }
    const cal = fit(rows.filter(r => r.y >= 1880).map(r => [r.idx, r.T])), r = fit(rows.map(q => [q.idx, q.T])).r; rows.forEach(q => { q.rec = cal.a + cal.b * q.idx; });
    const R = []; let x = 0; for (let y = TREE.y0; y <= TREE.y1; y++) { x += ringW(o.site, 0, y); R.push(x); }
    return (RC[key] = { rows, r, cal, edge: R, rad: x });
  }
  const CORAL = { y0: 1940, y1: 2024, mm: 12 };
  const coralSST = y => 27.0 + gtAt(y) * .72 + .16 * gau(y, 31, 8), coralIso = y => -4.9 - .20 * (coralSST(y) - 27) + .02 * gau(y, 37, 9);     // δ¹⁸O falls 0.20 ‰ per °C (Epstein 1953; Gagan 1998)
  const isoT = d => 27 - (d + 4.9) / .20;

  /* ---------------- 3 · the thermometer network ---------------- */
  const MASK = '00000000000000000000000cfe000000000000003bff0000018000001eb87f00003ffc809fffe67801f7ffffff1fffc63007fffffffe007fc700067fffff18003fff8037ffffff10001ffe001fffffff00001ffc0039cffffe80000ff800343ffff400000ff0003e9ffff000000780007ffffff000000180007fff3fe0000000e0007ffe19c000000020007ff810c00000000f003ffc00000000000fc003f800b00000000ff003f000a10000000ff801f00000c0000007f001f0000200000003f003f4000780000003e001e4001fc0000003c001c0001fe0000003c000c00019c00000070000000000c0000006000000000000000006000000000000000000000000000000000000000000000000000000000000000000000000000007cfff80000007007ffffffff803fff803fffffffff807ffff7ffffffffff8ffffffffffffffffff';
  const isLand = (lat, lon) => { const j = clamp(Math.floor((90 - lat) / 5), 0, 35), i = clamp(Math.floor((((lon + 540) % 360)) / 5), 0, 71), h = parseInt(MASK[j * 18 + (i >> 2)], 16); return (h >> (3 - (i & 3)) & 1) === 1; };
  /* how much faster than the average each place warms: land more than sea, the Arctic most, the ocean south of Greenland hardly */
  const PAT0 = (lat, lon, land) => (land ? 1.45 : .78) + 1.9 * Math.exp(-Math.pow((lat - 84) / 17, 2)) - .55 * Math.exp(-Math.pow((lat + 60) / 14, 2)) - 1.05 * Math.exp(-Math.pow((lat - 54) / 7, 2) - Math.pow((lon + 35) / 16, 2));
  const CELLS = (() => { const C = []; let W = 0, m = 0; for (let j = 0; j < 36; j++) for (let i = 0; i < 72; i++) { const lat = 87.5 - j * 5, lon = -177.5 + i * 5, w = Math.cos(lat * Math.PI / 180), land = isLand(lat, lon); C.push({ lat, lon, w, land, p: PAT0(lat, lon, land) }); W += w; m += w * C[C.length - 1].p; } C.W = W; C.m = m / W; return C; })();
  const WX = {};
  function weather(yr) { if (WX[yr]) return WX[yr]; const Q = []; for (let k = 0; k < 9; k++) Q.push([1 + Math.floor(h01(yr, k, 41) * 4), 1 + Math.floor(h01(yr, k, 42) * 4), h01(yr, k, 43) * TAU, h01(yr, k, 44) * TAU, gau(yr, k, 45) * .34]); const f = (lat, lon) => { let s = 0; const a = lat * Math.PI / 180, b = lon * Math.PI / 180, c = Math.cos(a); Q.forEach(q => { s += q[4] * Math.sin(q[0] * b * 1 + q[2]) * c * Math.cos(q[1] * a * 2 + q[3]); }); return s * (.8 + 1.1 * Math.pow(Math.abs(lat) / 90, 2)); }; let m = 0; CELLS.forEach(q => { m += q.w * f(q.lat, q.lon); }); m /= CELLS.W; return (WX[yr] = (a, b) => f(a, b) - m); }
  const anomAt = (yr, lat, lon, land) => gtAt(yr) * PAT0(lat, lon, land == null ? isLand(lat, lon) : land) / CELLS.m + weather(Math.round(yr))(lat, lon);
  function stations(where, n) {
    const out = []; let k = 0;
    while (out.length < n && k < 40000) { k++; const u = h01(k, 1, 51), v = h01(k, 2, 52); let lat = Math.asin(2 * ((k * .5698402910) % 1) - 1) * 180 / Math.PI, lon = ((k * .7548776662) % 1) * 360 - 180; if (where !== 'even') { lat = Math.asin(2 * u - 1) * 180 / Math.PI; lon = v * 360 - 180; } if (where === 'land' && !isLand(lat, lon)) continue; if (where === 'rich' && !(isLand(lat, lon) && lat > 30 && lat < 60)) continue; if (where === 'one') { lat = 51 + u * 4; lon = -45 + v * 16; } out.push([lat, lon]); }
    return out;
  }
  const NC = {};
  function network(o) {                                // where, n → the network's mean every year, against the true mean
    const key = o.where + o.n; if (NC[key]) return NC[key]; const st = stations(o.where, o.n), rows = [], base = st.map(() => 0);
    for (let y = GT0; y <= 2024; y++) { let s = 0; st.forEach(q => { s += anomAt(y, q[0], q[1]); }); rows.push({ y, est: s / st.length, G: gtAt(y) }); }
    let e = 0; rows.forEach(r => { e += (r.est - r.G) * (r.est - r.G); }); return (NC[key] = { st, rows, rms: Math.sqrt(e / rows.length), base });
  }
  const iceAt = y => { const k = clamp(Math.round(y) - SI0, 0, SI.length - 1); return SI[k]; };

  /* ---------------- 4 · the tide gauge ---------------- */
  const PORTS = {      // land: how fast sea rises against this land beyond the global rate, mm/yr (minus = land rising); M2, K1 tide amplitudes in m
    sf: { name: 'San Francisco', land: .2, m2: .58, k1: .37, note: 'steady land' }, galveston: { name: 'Galveston, Texas', land: 4.7, m2: .10, k1: .16, note: 'land sinking' },
    stockholm: { name: 'Stockholm', land: -5.6, m2: .01, k1: .01, note: 'land rising after the ice age' }, juneau: { name: 'Juneau, Alaska', land: -15, m2: 1.95, k1: .50, note: 'land rising as glaciers melt' } };
  const AVG = { one: { name: 'one reading', h: 0 }, day: { name: 'a day', h: 25 }, month: { name: 'a month', h: 708 }, year: { name: 'a year', h: 8766 } };
  const tide = (P, h) => P.m2 * Math.cos(TAU * h / 12.4206) + P.k1 * Math.cos(TAU * h / 23.9345 + .8) + .22 * P.m2 * Math.cos(TAU * h / 12 + 1.1);
  const seaLocal = (port, y) => (slAt(y) - slAt(1900) + PORTS[port].land * (y - 1900)) / 1000;
  const SRG = {};
  function surge(y, h) { const d = Math.floor(h / 72), f = h / 72 - d, n = k => { const q = y * 1000 + k; return SRG[q] == null ? (SRG[q] = .10 * gau(y, k, 61)) : SRG[q]; }; return lerp(n(d), n(d + 1), f * f * (3 - 2 * f)); }
  const GC = {};
  function gauge(port, avg, y) {                       // what the record says for year y: read once, or the mean of a day, a month, a year (m, against 1900)
    const key = port + avg + y; if (GC[key] != null) return GC[key]; const P = PORTS[port], H = AVG[avg].h, h0 = Math.floor(h01(y, 5, 62) * 8000), wob = .022 * gau(y, 6, 63); let s = 0, n = 0;
    for (let h = 0; h <= H; h += H > 800 ? 23 : 1) { s += tide(P, h0 + h) + surge(y, h0 + h); n++; } return (GC[key] = seaLocal(port, y) + wob + s / n);
  }
  const GR = {};
  function gaugeRun(port, avg) { const k = port + avg; if (GR[k]) return GR[k]; const rows = []; for (let y = 1900; y <= 2024; y += 1) rows.push([y, gauge(port, avg, y)]); return (GR[k] = { rows, f: fit(rows) }); }

  /* ---------------- 5 · two tanks: floating ice and land ice ---------------- */
  const TANK = { W: .30, D: .20, H: .22, Lf: 334000, cw: 4186, room: 22 };
  const rhoW = (T, S) => 999.84 + .0679 * T - .00907 * T * T + 1.0e-4 * T * T * T - 1.1e-6 * T * T * T * T + S * (.8245 - .0041 * T);   // kg/m³, T in °C, S in g/kg (UNESCO form, shortened)
  const rockV = .0011;
  function tankStart(o) { return { t: 0, ice: o.mice / 1000, T: o.T0 }; }
  function tankLevel(o, side, ice, T) {                // side: 'sea' (ice floats) or 'land' (ice sits on a rock above the water)
    const A = TANK.W * TANK.D, mw = .100 * (A - rockV / .13) * rhoW(o.T0, o.salt), melted = o.mice / 1000 - ice, S = o.salt * mw / (mw + melted), r = rhoW(T, S);
    const V = (mw + melted) / r + (side === 'sea' ? ice / r : 0);      // a floating body displaces its own weight
    return V / (A - rockV / .13);
  }
  function tankStep(K, o, dt) {
    const A = TANK.W * TANK.D, mw = .100 * A * 1000, P = o.lamp * .35 * Math.pow(.30 / o.dist, 2) / (1 + Math.pow(.16 / o.dist, 2));
    for (let h = Math.min(dt, 20); dt > 1e-9; dt -= h) { h = Math.min(h, dt); const f = K.ice > 0 ? Math.min(1, Math.pow(K.ice / .5, 2 / 3)) : 0, q = K.ice > 0 ? .55 * P * f + 9 * f * Math.max(0, K.T) * .30 + 1.5 * f : 0, d = Math.min(K.ice, q * h / TANK.Lf); K.ice -= d; K.T += (P * (1 - .55 * f) - 9 * f * Math.max(0, K.T) * .30 - 1.1 * (K.T - TANK.room) - d / h * TANK.cw * K.T) * h / (mw * TANK.cw); K.t += h; }
  }

  /* ---------------- 6 · the Keeling curve ---------------- */
  const OBS = { barrow: { name: 'Utqiaġvik (Barrow), Alaska', lat: 71.3, amp: 8.6, off: 1.6, peak: 4.4, elev: 11 }, maunaloa: { name: 'Mauna Loa, Hawaiʻi', lat: 19.5, amp: 3.3, off: 0, peak: 4.4, elev: 3397 }, southpole: { name: 'South Pole', lat: -90, amp: .65, off: -2.6, peak: 9.8, elev: 2840 } };
  /* the season as NOAA sees it: slow climb through winter, steep fall in the growing season */
  const season = (O, m) => { const x = TAU * (m - O.peak) / 12; return O.amp * (.86 * Math.cos(x) - .24 * Math.sin(2 * x) + .10 * Math.cos(2 * x)); };
  const co2Air = (st, y) => { const O = OBS[st], m = (y - Math.floor(y)) * 12; return mlAt(y) + O.off * clamp((y - 1950) / 70, .3, 1.1) + season(O, m); };
  function sniff(o, k) {                               // one minute at the intake: clean air plus whatever the wind brings from the volcano's vents or the ground
    const c = o.wind === 'vent' ? 16 * Math.exp(-o.h / 14) * (.35 + 1.3 * h01(k, 3, 71)) * (o.st === 'maunaloa' ? 1 : .25) : 1.2 * Math.exp(-o.h / 5) * h01(k, 4, 72); return c + .06 * gau(k, 5, 73); }
  function hourOf(o, seed) { const v = []; for (let k = 0; k < 60; k++) v.push(sniff(o, seed * 100 + k)); const m = v.reduce((a, b) => a + b, 0) / 60; return { extra: m, sd: Math.sqrt(v.reduce((a, b) => a + (b - m) * (b - m), 0) / 60), v }; }
  const growth = y => { const a = Math.max(1960, y - 5), b = Math.min(2024, y + 5); return (mlAt(b) - mlAt(a)) / (b - a); };

  /* ---------------- 7 · what caused it? the balloon's fingerprint ---------------- */
  const LEV = [1, 3, 5, 8, 11, 14, 17, 20, 25, 30];
  const OBSZ = { 1: [.18, .03], 3: [.17, .03], 5: [.19, .03], 8: [.21, .04], 11: [.17, .05], 14: [.04, .06], 17: [-.15, .07], 20: [-.27, .07], 25: [-.32, .08], 30: [-.42, .10] };     // °C a decade, 1979–2023: radiosondes and satellites, ± 1 s.e. (AR6 ch. 2; Steiner 2020; Santer 2023)
  const TAB = { ghg: [[0, .19], [5, .20], [9, .22], [12, .16], [15, .02], [17, -.07], [20, -.16], [25, -.27], [30, -.38], [45, -.70]], ozone: [[0, -.01], [10, -.01], [14, -.03], [17, -.09], [20, -.11], [25, -.06], [30, -.05], [45, -.12]], sun: [[0, .038], [8, .046], [12, .05], [17, .055], [20, .06], [25, .075], [30, .10], [45, .16]], dust: [[0, -.06], [8, -.065], [12, -.04], [16, .06], [20, .14], [25, .11], [30, .05], [45, .02]] };
  const mixAt = (o, z) => o.ghg * interp(TAB.ghg, z) + o.ozone * interp(TAB.ozone, z) + o.sun / .1 * interp(TAB.sun, z) + o.dust * interp(TAB.dust, z);      // sun: % brighter over the period; TSI +0.1 % = +0.24 W/m² of forcing, about 0.17 °C in all, more aloft
  function verdict(o) { let c = 0, ok = 0; const rows = LEV.map(z => { const m = mixAt(o, z), [q, s] = OBSZ[z], d = (m - q) / Math.hypot(s, .02), hit = Math.abs(d) < 2; c += d * d; if (hit) ok++; return { z, m, q, s, hit }; }); return { rows, ok, chi: c / LEV.length }; }
  const isa = z => z < 11 ? 288.15 - 6.5 * z : z < 20 ? 216.65 : 216.65 + (z - 20);                       // K, International Standard Atmosphere
  const pres = z => z < 11 ? 101325 * Math.pow(isa(z) / 288.15, 5.2559) : z < 20 ? 22632 * Math.exp(-(z - 11) / 6.3416) : 5474.9 * Math.pow(216.65 / isa(z), 34.1632);
  const BAL = { d0: 1.8, burst: 9.5 }, balD = z => BAL.d0 * Math.cbrt(101325 / pres(z) * isa(z) / 288.15);
  const STAMP = [[1959, 4], [1963, 5], [1968, 6], [1971, 8], [1974, 10], [1976, 13], [1978, 15], [1981, 20], [1985, 22], [1988, 25], [1991, 29], [1995, 32], [1999, 33], [2001, 34], [2002, 37], [2006, 39], [2007, 41], [2008, 42], [2009, 44], [2012, 45], [2013, 46], [2014, 49], [2018, 50], [2019, 55], [2021, 58], [2022, 60], [2023, 66], [2024, 73]];
  const stampAt = y => { let v = 4; STAMP.forEach(q => { if (y >= q[0]) v = q[1]; }); return v; };
  const SMIN = [1954.3, 1964.8, 1976.2, 1986.7, 1996.4, 2008.9, 2019.9, 2031], SAMP = [1.15, .75, 1.1, 1.05, .95, .6, .85];
  const tsi = y => { for (let i = 1; i < SMIN.length; i++) if (y < SMIN[i]) { const u = (y - SMIN[i - 1]) / (SMIN[i] - SMIN[i - 1]); return 1360.55 + SAMP[i - 1] * Math.pow(Math.sin(Math.PI * Math.pow(u, .85)), 2); } return 1360.6; };
  const RIVAL = { co2: { name: 'CO₂ in the air', unit: 'ppm', f: y => mlAt(y + .5), why: 'mechanism known since 1859; it predicts the cooling stratosphere' }, sun: { name: 'the Sun’s output', unit: 'W/m²', f: y => tsi(y + .5), why: 'flat, even slightly down, while the Earth warmed' }, stamp: { name: 'the price of a US stamp', unit: '¢', f: stampAt, why: 'both rose with time — no way for one to act on the other' } };
  const rival = k => { const P = []; for (let y = 1959; y <= 2024; y++) P.push([RIVAL[k].f(y), gtAt(y), y]); return { P, f: fit(P) }; };

  /* ---------------- 8 · the drafting table ---------------- */
  const SERIES = {
    temp: { name: 'Global temperature', unit: '°C', y0: 1880, y1: 2024, f: gtAt, lo: -.6, hi: 1.4, dp: 2, per: 10, src: 'GISTEMP v4 · vs 1951–1980' }, co2: { name: 'CO₂ at Mauna Loa', unit: 'ppm', y0: 1959, y1: 2024, f: y => ML[clamp(y - ML0, 0, ML.length - 1)], lo: 300, hi: 430, dp: 1, per: 10, src: 'NOAA · Scripps' },
    ice: { name: 'September Arctic sea ice', unit: 'million km²', y0: 1979, y1: 2024, f: iceAt, lo: 0, hi: 9, dp: 2, per: 10, src: 'NSIDC' }, sea: { name: 'Global sea level', unit: 'mm', y0: 1900, y1: 2024, f: y => slAt(y) + 3.2 * gau(y, 7, 81), lo: 0, hi: 300, dp: 1, per: 10, src: 'tide gauges + satellites' } };
  const seriesOf = (k, a, b) => { const s = SERIES[k], P = []; for (let y = Math.max(a, s.y0); y <= Math.min(b, s.y1); y++) P.push([y, s.f(y)]); return P; };
  const BEST = { temp: [1975, 2024], co2: [1959, 2024], ice: [1979, 2024], sea: [1993, 2024] };
  const CLAIMS = {
    none: { text: 'No claim: read the chart yourself', series: null },
    pause: { text: '“Global warming stopped in 1998.”', series: 'temp', w: [1998, 2008], says: 0, kind: 'understated' },
    fair: { text: '“The world has warmed about 0.2 °C a decade since 1975.”', series: 'temp', w: [1975, 2024], says: .2, kind: 'supported' },
    boil: { text: '“It is warming by 1 °C every ten years.”', series: 'temp', w: [2011, 2016], says: 1, kind: 'overstated' },
    recover: { text: '“Arctic ice is recovering: it grew by nearly half in a year.”', series: 'ice', w: [2012, 2014], says: 8, kind: 'understated' },
    drown: { text: '“The sea will rise half a metre in the next ten years.”', series: 'sea', w: [1993, 2024], says: 500, kind: 'overstated' }
  };
  function chart(o) { const s = SERIES[o.series], a = clamp(o.a, s.y0, s.y1 - 2), b = clamp(o.b, a + 2, s.y1), f = fit(seriesOf(o.series, a, b)), B = fit(seriesOf(o.series, BEST[o.series][0], BEST[o.series][1])); return { s, a, b, f, dec: f.b * 10, err: 2 * f.se * 10, best: B.b * 10, berr: 2 * B.se * 10, sure: Math.abs(f.b) > 2 * f.se }; }
  function judge(k) { const c = CLAIMS[k]; if (!c.series) return null; const C = chart({ series: c.series, a: BEST[c.series][0], b: BEST[c.series][1] }), sg = Math.sign(C.best), x = c.says * sg, y = C.best * sg, e = Math.max(C.berr, y * .15); return { real: C.best, err: C.berr, says: c.says, ratio: x / y, kind: Math.abs(x - y) <= e ? 'supported' : x > y ? 'overstated' : 'understated' }; }

  /* ---------------- 9 · six instruments ---------------- */
  const WIT = {
    air: { name: 'Air thermometers', tool: 'weather stations and ships', unit: '°C', from: 1880, dir: 1, f: y => gtAt(y), sd: 0, dp: 2 },
    ocean: { name: 'Heat in the ocean', tool: 'probes and Argo floats', unit: '×10²¹ J', from: 1955, dir: 1, f: y => interp([[1955, -50], [1965, -45], [1975, -20], [1985, 0], [1995, 45], [2005, 130], [2015, 250], [2024, 380]], y), sd: 9, dp: 0 },
    sea: { name: 'Sea level', tool: 'tide gauges', unit: 'mm', from: 1880, dir: 1, f: slAt, sd: 5, dp: 0 },
    ice: { name: 'Arctic sea ice', tool: 'satellites', unit: 'M km²', from: 1979, dir: -1, f: iceAt, sd: 0, dp: 2 },
    glacier: { name: 'Glacier thickness', tool: 'stakes on the ice', unit: 'm of water', from: 1950, dir: -1, f: y => interp([[1950, 0], [1970, -3], [1980, -3.6], [1990, -6.4], [2000, -11], [2010, -18], [2024, -31]], y), sd: .35, dp: 1 },
    blossom: { name: 'Cherry blossom, Kyoto', tool: 'temple and court diaries', unit: 'April', from: 1880, dir: -1, f: y => interp([[1880, 14.5], [1920, 12.5], [1950, 11], [1980, 10], [2000, 6.5], [2024, 1]], y), sd: 3.4, dp: 0 } };
  const WKEYS = Object.keys(WIT);
  const witAt = (k, y, bad) => { const w = WIT[k]; let v = w.f(y) + w.sd * gau(y, WKEYS.indexOf(k) + 1, 91); if (bad === k) { const r = Math.abs(w.f(2024) - w.f(1980)) / 44; v -= w.dir * r * 1.9 * (y - w.from); } return v; };
  function agree(o) {                                  // a: first year, len, use: {key: bool}, bad
    const rows = []; WKEYS.forEach(k => { const w = WIT[k], a = Math.max(o.a, w.from), b = Math.min(2024, o.a + o.len); if (!o['w_' + k]) { rows.push({ k, on: false }); return; } if (b - a < 4) { rows.push({ k, on: true, none: true }); return; } const P = []; for (let y = a; y <= b; y++) P.push([y, witAt(k, y, o.bad)]); const f = fit(P), z = f.b / f.se * w.dir; rows.push({ k, on: true, f, z, warm: z > 0, a, b, says: z > 2 ? 1 : z < -2 ? -1 : 0 }); });
    const U = rows.filter(r => r.on && !r.none), n = U.length, w = U.filter(r => r.warm).length; let p = 0; const C = (a, b) => { let c = 1; for (let i = 0; i < b; i++) c = c * (a - i) / (i + 1); return c; }; for (let i = w; i <= n; i++) p += C(n, i) / Math.pow(2, n);
    return { rows, n, warm: w, sure: U.filter(r => r.says > 0).length, cool: U.filter(r => r.says < 0).length, luck: n ? p : 1 };
  }

  const MODEL = { GT, ML, SI, fit, gtAt, mlAt, slAt, iceRead, lagOf, coreForcing, rings, coralSST, coralIso, isoT, summerT, network, anomAt, iceAt, gaugeRun, gauge, tankStart, tankStep, tankLevel, rhoW, co2Air, hourOf, growth, verdict, mixAt, isa, pres, balD, rival, chart, judge, agree, CELLS, stations };
  /* ============================================================
     SETTINGS, RUN
     ============================================================ */
  const SETUPS = [
    { value: 'icecore', label: 'Ice cores: air from the past', teaches: ['F2.1', 'F4.1'] },
    { value: 'rings', label: 'Tree rings and coral bands', teaches: ['F2.2'] },
    { value: 'thermo', label: 'Thermometers around the world', teaches: ['F2.3', 'F2.4'] },
    { value: 'sealevel', label: 'The tide gauge', teaches: ['F2.4'] },
    { value: 'melt', label: 'Which ice raises the sea?', teaches: ['F2.4'] },
    { value: 'keeling', label: 'The Keeling curve', teaches: ['F2.5'] },
    { value: 'cause', label: 'What caused it? The balloon test', teaches: ['F4.1', 'F4.3'] },
    { value: 'graphs', label: 'Reading a graph critically', teaches: ['F4.2', 'F4.5'] },
    { value: 'agree', label: 'Six instruments, one question', teaches: ['F2.6', 'F4.4'] }
  ];
  const BASE = { setup: 'icecore', core: 'domec', depth: 1700, n: 4, leak: 0, archive: 'tree', ry: 1816, trees: 1, site: 'cold', cy: 1998, where: 'even', nst: 60, ty: 2024, spin: 0, port: 'sf', avg: 'year', sy: 2024,
    mice: 1000, T0: 8, salt: 35, lamp: 250, dist: .16, pace: 120, st: 'maunaloa', wind: 'sea', h: 40, ky: 1988, ghg: 0, ozone: 0, sun: 0, dust: 0, z: 14, rival: 'sun',
    series: 'temp', a: 1998, b: 2008, zoom: 1, claim: 'pause', vote: 'none', aa: 1980, len: 44, w_air: true, w_ocean: true, w_sea: true, w_ice: true, w_glacier: true, w_blossom: true, bad: 'none', show2: 'err' };
  const preset = o => Object.assign({}, BASE, o, { pre: 1 });
  const wOpt = p => ({ a: p.aa, len: p.len, bad: p.bad, w_air: p.w_air, w_ocean: p.w_ocean, w_sea: p.w_sea, w_ice: p.w_ice, w_glacier: p.w_glacier, w_blossom: p.w_blossom });
  function setup(S) {
    const p = S.p; S.t = 0; S.ta = 0; S.K = tankStart(p); S.rows = [[0, 0, 0]]; S.hr = 0;
    if (p.setup === 'graphs' && p.claim !== 'none' && S._claim !== p.claim && !p.pre) { const c = CLAIMS[p.claim]; p.series = c.series; p.a = c.w[0]; p.b = c.w[1]; }
    if (p.setup === 'graphs') { const s = SERIES[p.series]; p.a = clamp(Math.round(p.a), s.y0, s.y1 - 2); p.b = clamp(Math.round(p.b), p.a + 2, s.y1); } S._claim = p.claim; p.pre = 0;
    if (!S.cam && L.Camera) S.cam = L.Camera({ theta: -1.57, phi: .3, dist: 3, target: [0, 0, 0], fov: .62 });
    if (S.cam && S.camFor !== p.setup) { S.camFor = p.setup; S.cam._fit = null; S.cam.minDist = .1; S.cam.maxDist = 14; }
  }
  const tankD = (S, side) => (tankLevel(S.p, side, S.K.ice, S.K.T) - tankLevel(S.p, side, S.p.mice / 1000, S.p.T0)) * 1000;
  function step(S, dt) {
    S.ta += dt; S.hr += dt * 2.2; const p = S.p;
    if (p.setup === 'melt' && S.K.t < 7200) { tankStep(S.K, p, Math.min(dt * p.pace, 7200 - S.K.t)); const l = S.rows[S.rows.length - 1]; if (S.K.t - l[0] * 60 > 45) S.rows.push([S.K.t / 60, tankD(S, 'sea'), tankD(S, 'land')]); }
  }

  /* ============================================================
     THE STAGE
     ============================================================ */
  const kit = () => window.KITMS, BG = '#141A24', PI = Math.PI, UP = [PI / 2, 0, 0];
  const sgn = (v, d) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(d), thou = v => Math.round(v).toLocaleString('en-US');
  const ago = ka => ka < 1 ? thou(ka * 1000) + ' years ago' : thou(Math.round(ka * 10) * 100) + ' years ago';
  const hdr = g => ({ avoid: [{ x: 0, y: 0, w: g.w, h: kit().HDR }] });
  /* anomaly colours: blue through near-white to deep red */
  const AC = [[-3, 18, 52, 130], [-1.5, 60, 130, 205], [-.4, 190, 214, 232], [0, 240, 238, 228], [.5, 250, 208, 140], [1.2, 240, 138, 60], [2.2, 205, 40, 36], [4.5, 96, 6, 30]];
  const acol = v => { v = clamp(v, -3, 4.5); for (let i = 1; i < AC.length; i++) if (v <= AC[i][0]) { const u = (v - AC[i - 1][0]) / (AC[i][0] - AC[i - 1][0]); return [1, 2, 3].map(k => lerp(AC[i - 1][k], AC[i][k], u)); } return AC[7].slice(1); };
  const rgb = c => 'rgb(' + c.map(v => Math.round(v)).join(',') + ')';

  /* ---------- ice core ---------- */
  const IC = { W: 3.6, H: 1.12, hx: -1.28 };
  function drawIce(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, C = CORES[p.core], R = iceRead(p), F = window.A3 && window.A3.f6;
    const sc = G.scene(S, 'ice' + p.core, K => {
      const A = window.A3, W = IC.W, H = IC.H; K.sky({ elevation: 24, azimuth: 214, clouds: .25, haze: .6 });
      const bump = (u, v) => .03 * F.fbm(u * 9, v * 22) + .05 * Math.pow(v, 2) * F.fbm(u * 3 + 5, v * 5);
      K.terrain(W, 5, 130, 150, (u, v) => bump(u, v) * Math.min(1, v * 14), (u, v, z, s) => s > .02 ? '#D5E3EE' : '#F3F8FC', { at: [0, 2.5, 0], m: { color: '#FFFFFF', vertexColors: true, roughness: .75 } });
      K.box([W, 5, H], 'matt', { at: [0, 2.5, -H / 2 - .002], bevel: 0, m: { color: '#8FC1DA', roughness: .35 } }); K.terrain(W, 5, 60, 40, (u, v) => .04 * F.fbm(u * 7, v * 9), () => '#5A5048', { at: [0, 2.5, -H - .04], skirt: -.22 });
      // the cut face: snow, firn, then ice whose yearly layers are squeezed thinner and thinner
      const fc = K.screen(W, H + .02, { at: [0, -.004, -H / 2], rot: UP, px: 2048, lit: false, rough: .3 }); fc.paint('f' + p.core, (x, w, h) => {
        const gr = x.createLinearGradient(0, 0, 0, h); [[0, '#F5FAFD'], [.05, '#DDEDF6'], [.12, '#B4D9EC'], [.45, '#7DB8D8'], [.8, '#4E92BC'], [1, '#35719B']].forEach(q => gr.addColorStop(q[0], q[1])); x.fillStyle = gr; x.fillRect(0, 0, w, h);
        const r = F.rng(p.core === 'domec' ? 5 : 9); let y = 6, d = 26; while (y < h) { const a = r(); x.strokeStyle = a < .07 ? 'rgba(60,48,40,.55)' : a < .5 ? 'rgba(255,255,255,.28)' : 'rgba(20,70,110,.16)'; x.lineWidth = a < .07 ? 1.6 : 1 + r() * 2 * d / 26; x.beginPath(); const wv = 4 + y / h * 20; for (let i = 0; i <= w; i += 24) { const v = y + Math.sin(i * .0021 + 1) * wv + F.fbm(i * .004, y * .02) * wv; i ? x.lineTo(i, v) : x.moveTo(i, v); } x.stroke(); y += d * (.6 + r() * .8); d = Math.max(3.2, d * .965); }
        const z2 = m => m / C.H * h * (H / (H + .02)); x.textBaseline = 'middle'; const st = p.core === 'domec' ? 500 : 200;
        for (let m = st; m < C.H; m += st) { const v = z2(m), q = iceRead({ core: p.core, depth: m, n: 1 }); x.fillStyle = 'rgba(6,30,52,.82)'; x.fillRect(0, v - 1.5, 46, 3); x.fillRect(w - 62, v - 1.5, 62, 3); x.font = '600 30px ' + F.SANS; x.textAlign = 'left'; x.fillText(thou(m) + ' m', 56, v); if (m <= C.max) { x.textAlign = 'right'; x.fillText(p.core === 'domec' ? thou(Math.round(q.ka) * 1000) + ' years' : 'year ' + Math.round(q.year), w - 74, v); } }
      });
      const hx = IC.hx, hole = K.box([.026, .004, 1], 'matt', { at: [hx, -.006, -.5], bevel: 0, m: { color: '#0B2233' }, cast: false }), rim = K.box([.034, .003, 1], 'matt', { at: [hx, -.0045, -.5], bevel: 0, m: { color: '#DDF2FC' }, cast: false }), cab = K.rod([hx, -.012, 0], [hx, -.012, 1], .003, 'iron');
      const bit = K.group(); K.cyl(.019, .13, 'steel', { in: bit, at: [hx, -.014, 0] }); K.cyl(.020, .02, 'brass', { in: bit, at: [hx, -.014, .11] }); for (let i = 0; i < 6; i++) K.cyl(.0215, .005, 'chrome', { in: bit, at: [hx, -.014, .012 + i * .016], bevel: 0 }); K.cyl(.023, .014, 'gold', { in: bit, at: [hx, -.014, -.010] });
      A.iceRig(K, { at: [hx, .02, 0], h: .74 }); A.polarTent(K, { at: [1.9, 3.0, .03], r: .62 });
      [[-1.62, 1.3], [-1.42, 1.35], [-1.53, 1.3]].forEach(([x, y], i) => K.box([.17, .3, .11], 'aluminium', { at: [x + i * .02, y, .055 + (i === 2 ? .115 : 0)], bevel: .006 }));
      
      // the cold table: a length of core on its tray, the crusher, the analyser
      const tb = K.group({ at: [.46, .36, 0] }); tb.scale.setScalar(1.5); K.box([1.75, .46, .03], 'steel', { in: tb, at: [0, 0, .235], bevel: .005 }); [[-.82, -.19], [.82, -.19], [-.82, .19], [.82, .19]].forEach(q => K.cyl(.014, .225, 'steel', { in: tb, at: [q[0], q[1], .0] }));
      const len = .72, cr = .085, cx = -.44, cz = .25 + cr + .012; [-.28, .28].forEach(q => K.box([.03, .2, .05], 'plastic', { in: tb, at: [cx + q, 0, .270], m: { color: '#E8ECEF' } }));
      const core = K.cyl(cr, len, 'ice', { in: tb, at: [cx - len / 2, 0, cz], dir: [1, 0, 0], bevel: .004, order: 4, m: { opacity: .30, color: '#CDEBFA' } }); K.cyl(cr * .96, len * .985, 'matt', { in: tb, at: [cx - len / 2 + .005, 0, cz], dir: [1, 0, 0], m: { color: '#5FA4C8', transparent: true, opacity: .42 }, order: 2, cast: true });
      const bub = K.swarm(420, .0068, 'matt', { in: tb, seg: 10, m: { color: '#FFFFFF', emissive: '#FFFFFF', emissiveIntensity: .35 }, cast: false }), lay = K.swarm(26, new K.T.CylinderGeometry(cr * .985, cr * .985, 1, 40, 1, true).rotateZ(PI / 2), 'matt', { in: tb, m: { color: '#F4FBFF', transparent: true, opacity: .55, side: K.T.DoubleSide }, order: 3, cast: false }), ash = K.cyl(cr * .992, .006, 'matt', { in: tb, at: [cx + .11, 0, cz], dir: [1, 0, 0], bevel: 0, m: { color: '#5A4A3E', transparent: true, opacity: .6 }, order: 3 });
      const jar = K.vessel([[0, .004], [.055, .004], [.058, .02], [.058, .13]], { in: tb, at: [.10, -.05, .25], t: .003 }), chips = K.swarm(60, new K.T.IcosahedronGeometry(.012, 0), 'ice', { in: tb, m: { opacity: .75 } }); K.cyl(.066, .016, 'steel', { in: tb, at: [.10, -.05, .381] }); K.cyl(.014, .05, 'chrome', { in: tb, at: [.10, -.05, .397] }); K.cable([[.10, -.05, .44], [.16, -.02, .52], [.28, .06, .46], [.36, .07, .33]], '#C9CED4', { r: .006, in: tb });
      const m1 = K.meter('CO₂ IN THE BUBBLES', { in: tb, at: [.40, -.02, .25], w: .40, h: .235 });
      const r = F.rng(3), B = []; for (let i = 0; i < 420; i++) { const a = r() * TAU, q = Math.sqrt(r()) * cr * .88; B.push([cx + (r() - .5) * len * .96, Math.cos(a) * q, cz + Math.sin(a) * q, .5 + r() * .9]); } const J = []; for (let i = 0; i < 60; i++) { const a = r() * TAU, q = Math.sqrt(r()) * .043; J.push([.10 + Math.cos(a) * q, -.05 + Math.sin(a) * q, .262 + Math.floor(i / 12) * .016, .7 + r() * .7]); }
      return s => {
        const q = iceRead(s.p), z = -q.z / C.H * H, u = q.z / C.H; hole.scale.z = Math.max(.02, -z); hole.position.z = z / 2; rim.scale.z = hole.scale.z; rim.position.z = z / 2; cab.scale.z = Math.max(.02, .72 - z); cab.position.z = z + .1; bit.position.z = z;
        const k = clamp(1.25 - u * 1.05, .22, 1.2); B.forEach((b, i) => bub.at(i, b[0], b[1], b[2], b[3] * k)); bub.done(Math.round(420 * clamp(1.08 - u * .75, .3, 1)));
        const gap = clamp(.15 * Math.pow(1 - u, 1.6), .028, .2), n = Math.min(26, Math.floor(len / gap)); for (let i = 0; i < n; i++) lay.at(i, cx - len / 2 + (i + .5) * len / n, 0, cz, [Math.max(.003, gap * .22), 1, 1]); lay.done(n); ash.visible = Math.round(q.z / 50) % 4 === 1;
        for (let i = 0; i < 60; i++) chips.at(i, J[i][0], J[i][1], J[i][2], J[i][3]); chips.done(clamp(s.p.n * 7, 7, 60)); m1.show(q.co2.toFixed(q.se > 1 ? 0 : 1), 'ppm', q.clean ? '#7CF0B0' : '#FF8A6A', '± ' + q.se.toFixed(1) + (q.clean ? '' : ' · air leaked in'));
      };
    }, { focus: [0, .6, -.3], radius: 2.6, env: .5, frame: [[-IC.W / 2 + .08, 0, -1.26], [IC.W / 2 - .08, .3, .78]], view: { theta: -PI / 2 + .03, phi: .17 } });
    G.draw(g, S, sc, { bg: '#86A9C6' }); const z = -R.z / C.H * IC.H;
    G.handle(g, S, [IC.hx, -.02, z], 'drill');
    G.labels(g, S, [{ at: [IC.hx + .03, -.02, z], r: 12, text: thou(R.z) + ' m down', sub: p.core === 'domec' ? 'ice from ' + ago(R.ka) : 'air from the year ' + Math.round(R.year), side: 'r', colour: '#FFE2A0' }, { at: [-.2, .24, .64], text: 'bubbles of old air', sub: '1 m of ice holds ' + (R.perM < 10 ? R.perM.toFixed(1) : thou(R.perM)) + ' years', side: 't' }, { at: [.61, .20, .42], text: p.n + (p.n > 1 ? ' pieces' : ' piece') + ' crushed', sub: 'in a vacuum', side: 'b' }], hdr(g));
    K0.header(g, !R.clean ? 'Air leaked into the sample: it reads ' + R.co2.toFixed(0) + ' ppm, but the true value is ' + R.true.toFixed(0) + ' ppm' : 'Air trapped ' + (p.core === 'domec' ? ago(R.ka) : 'in ' + Math.round(R.year)) + ': ' + R.co2.toFixed(0) + ' ppm of CO₂. The air today holds 425',
      C.name + ', Antarctica · ' + C.place + (p.core === 'domec' ? ' · Antarctica was then ' + sgn(R.T, 1) + ' °C against today' : ' · 0.6 m of snow-ice every year') + ' · depth is not to the scale of the camp');
  }

  /* ---------- tree rings and coral ---------- */
  const wob = a => 1 + .030 * (Math.sin(2 * a + .4) - Math.sin(.4)) + .018 * (Math.sin(3 * a + 2) - Math.sin(2)) + .008 * (Math.sin(7 * a) );
  const CL = (CORAL.y1 - 1980 + 1) * .012;            // the slab shows 1980–2024
  const CY0 = 1980, coralX = y => CL / 2 - (y - CY0 + .5) * .012, ringR = (S, y) => rings({ site: S.p.site, trees: 1 }).edge[y - TREE.y0] / 1000;
  function drawRings(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, tree = p.archive === 'tree', Q = rings({ site: p.site, trees: p.trees }), F = window.A3.f6, rad = Q.rad / 1000, L0 = tree ? .30 : CL + .06, ox = tree ? -.10 : -.06;
    const sc = G.scene(S, 'rings' + p.archive + (tree ? p.site : ''), K => {
      const A = window.A3; K.lab({ w: 1.7, d: .95, top: tree ? 'laminate' : 'slate', room: tree ? 1 : .55 }); let top = .034, slab;
      if (tree) {
        K.box([.30, .30, .004], 'matt', { at: [ox, 0, .002], m: { color: '#2F5A46' }, bevel: 0 }); const sh = k => { const P = []; for (let i = 0; i < 140; i++) { const a = i / 140 * TAU, r = rad * wob(a) * k * (k > 1 ? 1 + .018 * F.noise(i * .9, 3) : 1); P.push([Math.cos(a) * r, Math.sin(a) * r]); } return P; };
        K.extrude(sh(1.055), .028, 'matt', { at: [ox, 0, .004], m: { color: '#4B3524', roughness: 1, bumpMap: K.tex.soil(), bumpScale: 3 } }); K.extrude(sh(1.0), .0295, 'wood', { at: [ox, 0, .0042], m: { map: null, color: '#C79A63' } });
        slab = K.screen(rad * 2.2, rad * 2.2, { at: [ox, 0, .03385], px: 3072, lit: false, clear: true, rough: .45 }); slab.paint('s', (x, W, H) => {
          const c = W / 2, u = W / (rad * 2.2) / 1000, path = r => { x.beginPath(); for (let i = 0; i <= 120; i++) { const a = i / 120 * TAU, q = r * u * lerp(1 + .25 * (wob(a) - 1), wob(a), Math.min(1, r / Q.rad * 1.4)); x.lineTo(c + Math.cos(a) * q, c - Math.sin(a) * q); } x.closePath(); };
          path(Q.rad); x.fillStyle = '#D8AE74'; x.fill(); path(Q.rad * .62); x.fillStyle = 'rgba(150,84,38,.38)'; x.fill(); Q.edge.forEach((r, i) => { const w = i ? r - Q.edge[i - 1] : r; path(r - w * .16); x.strokeStyle = 'rgba(84,40,12,' + (.42 + .5 * h01(i, 3, 17)).toFixed(2) + ')'; x.lineWidth = Math.max(1.6, w * u * (.22 + .34 * h01(i, 4, 17))); x.stroke(); }); Q.edge.forEach((r, i) => { if ((TREE.y0 + i) % 10) return; const n = (TREE.y0 + i) % 50 ? 1 : 2; x.fillStyle = '#1B1008'; for (let k = 0; k < n; k++) { x.beginPath(); x.arc(c + (r + .9) * u, c - 34 - k * 26, 9, 0, TAU); x.fill(); } });
          x.save(); path(Q.rad); x.clip(); const r = F.rng(8); for (let i = 0; i < 700; i++) { const a = r() * TAU, d = (.15 + r() * .85) * Q.rad * u; x.strokeStyle = 'rgba(255,226,178,.20)'; x.lineWidth = 1; x.beginPath(); x.moveTo(c + Math.cos(a) * d, c + Math.sin(a) * d); x.lineTo(c + Math.cos(a) * (d + 60), c + Math.sin(a) * (d + 60)); x.stroke(); } [[2.2, .012], [3.6, .008]].forEach(([a, w]) => { x.fillStyle = 'rgba(40,20,8,.9)'; x.beginPath(); x.moveTo(c, c); x.lineTo(c + Math.cos(a - w) * W, c + Math.sin(a - w) * W); x.lineTo(c + Math.cos(a + w) * W, c + Math.sin(a + w) * W); x.fill(); }); x.restore(); x.strokeStyle = 'rgba(20,30,60,.75)'; x.lineWidth = 2; x.beginPath(); x.moveTo(c, c); x.lineTo(c + Q.rad * u, c); x.stroke();
        });
        top = .034;
      } else {
        const bx = K.box([CL + .06, .24, .035], 'plastic', { at: [ox, 0, .0175], m: { color: '#C9CED4' }, bevel: .004 }); K.box([CL + .03, .21, .002], 'glow', { at: [ox, 0, .0355], bevel: 0, m: { color: '#F2F8FF' }, cast: false }); K.lamp('#DDEBFF', .05, { at: [ox, -.05, .3] });
        slab = K.screen(CL, .17, { at: [ox, 0, .0425], px: 3072, clear: true }); K.box([CL * .985, .150, .005], 'ceramic', { at: [ox, 0, .039], bevel: .002, m: { color: '#D9D2C2' } }); slab.paint('c', (x, W, H) => {
          x.save(); x.beginPath(); for (let i = 0; i <= 60; i++) x.lineTo(i / 60 * W, H * (.03 + .05 * F.noise(i * .3, 1))); for (let i = 60; i >= 0; i--) x.lineTo(i / 60 * W, H * (.97 - .05 * F.noise(i * .3, 7))); x.closePath(); x.clip(); x.fillStyle = '#B9B7AE'; x.fillRect(0, 0, W, H); const px = W / CL;
          for (let y = CY0; y <= 2024; y++) { const cx = (CL / 2 + (CL / 2 - (y - CY0 + .5) * .012)) * px, hot = coralSST(y) > 27.72, w = .012 * px; for (let v = 0; v < H; v += 4) { const b = Math.pow((v / H - .5) * 2, 2) * w * 2.2, x0 = cx + b - w / 2 + F.noise(v * .02, y) * 5; const gr = x.createLinearGradient(x0, 0, x0 + w, 0); gr.addColorStop(0, '#CFCDC4'); gr.addColorStop(.55, '#C3C0B5'); gr.addColorStop(.72, hot ? '#4A463E' : '#837E72'); gr.addColorStop(.95, hot ? '#5B564C' : '#A9A598'); gr.addColorStop(1, '#CFCDC4'); x.fillStyle = gr; x.fillRect(x0, v, w + 1, 5); } }
          const r = F.rng(4); for (let i = 0; i < 9000; i++) { x.fillStyle = r() < .5 ? 'rgba(255,255,255,.16)' : 'rgba(30,26,18,.14)'; const u = r() * W, v = r() * H; x.fillRect(u, v, 14 + r() * 26, 1.6); } x.restore();
        }); top = .043;
      }
      const sp = A.travelScope(K, { at: [ox, 0, tree ? 0 : .008], len: L0 }); K.box([L0, .001, .0006], 'glow', { at: [ox, 0, -1], m: { color: '#FF3B30' } }); const hair = K.box([.0007, .05, .0004], 'glow', { at: [0, 0, top + .0006], bevel: 0, m: { color: '#FF3B30' }, cast: false });
      const mx = tree ? .215 : .0, mo = A.monitor(K, { at: [tree ? .165 : -.21, tree ? .17 : .25, 0], w: tree ? .26 : .30, h: tree ? .145 : .165, rot: [0, 0, tree ? -.16 : 0] }), mt = K.meter(tree ? 'RING WIDTH' : 'OXYGEN-18 IN THE CORAL', { at: [tree ? .092 : .17, tree ? -.10 : .24, 0], rot: [0, 0, tree ? -.05 : -.1], w: .125, h: .072 });
      let tr = null; if (tree) { K.box([.15, .20, .008], 'wood', { at: [.255, -.05, .004], rot: [0, 0, -.12] }); tr = K.screen(.138, .188, { at: [.255, -.05, .0084], rot: [0, 0, -.12], px: 1024, lit: false }); }
      return s => {
        const q = s.p; let x; if (tree) { const i = clamp(Math.round(q.ry), TREE.y0 + 1, 2024) - TREE.y0; x = (Q.edge[i] + Q.edge[i - 1]) / 2000; } else x = coralX(clamp(q.cy, CY0, 2024));
        sp.to(x); hair.position.x = ox + x; mt.show(tree ? ringW(q.site, 0, q.ry).toFixed(2) : coralIso(q.cy).toFixed(2), tree ? 'mm' : '‰', '#7CF0B0');
        mo.paint(q.archive + q.site + (tree ? q.ry : q.cy), (c, W, H) => {
          if (tree) { const y0 = q.ry - TREE.y0, ctr = (Q.edge[y0] + (Q.edge[y0 - 1] || 0)) / 2, pp = W / 5.4; c.fillStyle = '#D9B27C'; c.fillRect(0, 0, W, H); for (let i = 0; i < Q.edge.length; i++) { const b = W / 2 + (Q.edge[i] - ctr) * pp, a = W / 2 + ((Q.edge[i - 1] || 0) - ctr) * pp; if (b < -20 || a > W + 20) continue; const gr = c.createLinearGradient(a, 0, b, 0); gr.addColorStop(0, '#E9CB98'); gr.addColorStop(.6, '#CB9A5E'); gr.addColorStop(.86, '#7A4720'); gr.addColorStop(1, '#4A2810'); c.fillStyle = gr; c.fillRect(a, 0, b - a + 1, H); if (i === y0) { c.fillStyle = 'rgba(255,211,107,.30)'; c.fillRect(a, 0, b - a, H); c.strokeStyle = '#FFD36B'; c.lineWidth = 5; c.strokeRect(a, 4, b - a, H - 8); } if (b - a > 90 && i !== y0) { c.fillStyle = 'rgba(20,12,4,.82)'; c.fillRect((a + b) / 2 - 44, H - 56, 88, 50); c.fillStyle = '#F5E9D2'; c.font = '700 36px ' + F.SANS; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText(String(TREE.y0 + i), (a + b) / 2, H - 50); } } c.fillStyle = 'rgba(20,12,4,.9)'; c.fillRect(W / 2 + 14, 24, 210, 96); c.fillStyle = '#FFD36B'; c.font = '700 84px ' + F.SANS; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(String(q.ry), W / 2 + 28, 32); }
          else { const pp = W / 6; for (let y = Math.max(CY0, q.cy - 4); y <= Math.min(2024, q.cy + 4); y++) { const a = W / 2 + (q.cy - y - .5) * pp, hot = coralSST(y) > 27.72, gr = c.createLinearGradient(a, 0, a + pp, 0); gr.addColorStop(0, '#E8E6DC'); gr.addColorStop(.6, '#CFCABB'); gr.addColorStop(.75, hot ? '#3E392F' : '#8D8778'); gr.addColorStop(1, '#D8D4C6'); c.fillStyle = gr; c.fillRect(a, 0, pp + 1, H); c.fillStyle = 'rgba(12,14,20,.8)'; c.fillRect(a + pp / 2 - 54, H - 62, 108, 48); c.fillStyle = y === q.cy ? '#FFD36B' : '#F2F4F8'; c.font = '700 36px ' + F.SANS; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText(String(y), a + pp / 2, H - 58); } c.fillStyle = 'rgba(40,40,30,.10)'; for (let i = 0; i < 300; i++) c.fillRect(h01(i, 1, 4) * W, h01(i, 2, 4) * H, 40, 3); }
          c.strokeStyle = '#FF3B30'; c.lineWidth = 3; c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); c.stroke();
        });
        if (tr) tr.paint('t' + q.trees + q.site, (c, W, H) => { c.fillStyle = '#5C3D26'; c.fillRect(0, 0, W, H); const n = 30, dh = H / n; for (let k = 0; k < n; k++) { const y = k * dh; c.fillStyle = 'rgba(24,12,4,.55)'; c.fillRect(14, y + dh * .14, W - 28, dh * .76); if (k >= q.trees) continue; let x0 = 22, tot = 0; const w = []; for (let yr = 1880; yr <= 2024; yr++) { const v = ringIndex(q.site, k, yr); w.push(v); tot += v; } c.fillStyle = '#F3D8A6'; c.fillRect(20, y + dh * .16, W - 40, dh * .7); w.forEach(v => { const d = v / tot * (W - 44); x0 += d; c.fillStyle = 'rgba(92,48,18,.75)'; c.fillRect(x0 - 1.6, y + dh * .16, 1.9, dh * .7); }); const gr = c.createLinearGradient(0, y + dh * .16, 0, y + dh * .86); gr.addColorStop(0, 'rgba(255,240,210,.45)'); gr.addColorStop(.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(30,14,2,.45)'); c.fillStyle = gr; c.fillRect(20, y + dh * .16, W - 40, dh * .7); } });
      };
    }, { focus: [0, 0, .04], radius: .55, frame: tree ? [[-.215, -.145, 0], [.325, .10, .20]] : [[-.36, -.08, 0], [.25, .24, .15]], view: { theta: -PI / 2 + (tree ? .02 : 0), phi: tree ? .80 : .66 } });
    G.draw(g, S, sc, { bg: BG }); const i = clamp(Math.round(p.ry), TREE.y0 + 1, 2024) - TREE.y0, x = tree ? (Q.edge[i] + Q.edge[i - 1]) / 2000 : coralX(clamp(p.cy, CY0, 2024)), row = Q.rows[i], sst = isoT(coralIso(p.cy)); S._rx = [ox, L0];
    G.handle(g, S, [ox + x, 0, .10], 'scope');
    G.labels(g, S, tree ? [{ at: [ox, 0, .036], text: 'centre: ' + TREE.y0, side: 'l' }, { at: [ox + rad * .9, -rad * .35, .035], text: 'bark: 2024', side: 'b' }, { at: [.27, -.12, .01], text: p.trees + (p.trees > 1 ? ' trees cored' : ' tree cored'), sub: 'a pencil-thin core does not harm it', side: 'b' }] : [{ at: [ox - CL / 2 + .01, -.05, .044], text: 'living edge, 2024', side: 'l' }, { at: [ox + CL / 2 - .02, -.05, .044], text: String(CY0), side: 'r' }, { at: [ox + x, -.07, .044], text: 'one pair of bands = one year', sub: '12 mm of growth', side: 'b' }], hdr(g));
    if (tree) K0.header(g, p.site === 'cold' ? 'Summer ' + p.ry + ': ' + (p.trees > 1 ? p.trees + ' trees say ' : 'one tree says ') + sgn(row.rec, 2) + ' °C. The true summer: ' + sgn(row.T, 2) + ' °C' : 'These trees grew by the rain: the match with temperature is only r = ' + Q.r.toFixed(2), 'pine ' + SITES[p.site].name + ' · °C against 1951–1980 · match with the true summers r = ' + Q.r.toFixed(2) + ' · slide the microscope');
    else K0.header(g, 'Coral, ' + p.cy + ': δ¹⁸O of ' + coralIso(p.cy).toFixed(2) + ' ‰ means the sea was ' + sst.toFixed(1) + ' °C', 'a slab of Porites on an X-ray light box · a dark band every year, darkest in hot years · 0.20 ‰ less for each °C warmer');
  }

  /* ---------- the globe of thermometers ---------- */
  const GLB = { r: .150, z: .245 };
  const ll = (lat, lon, r) => { const a = lat * PI / 180, b = lon * PI / 180; return [Math.cos(a) * Math.cos(b) * r, Math.cos(a) * Math.sin(b) * r, Math.sin(a) * r]; };
  const icePot = (lat, lon) => { const a = (lon + 180) * PI / 180; return lat + 3.2 * Math.cos(a - .3) - 2.6 * Math.cos((lon - 20) * PI / 180); };
  const EDGE = {}; let CAPC = null;
  function iceEdge(ext) { const k = ext.toFixed(2); if (EDGE[k]) return EDGE[k]; if (!CAPC) { CAPC = []; for (let la = 60.5; la < 90; la++) for (let lo = -178; lo < 180; lo += 4) if (!isLand(la, lo) || la > 84) CAPC.push([icePot(la, lo), Math.cos(la * PI / 180) * 111.2 * 111.2 * 4 / 1e6]); CAPC.sort((a, b) => b[0] - a[0]); } let s = 0; for (const c of CAPC) { s += c[1]; if (s >= ext) return (EDGE[k] = c[0]); } return (EDGE[k] = 60); }
  function drawThermo(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, N = network({ where: p.where, n: p.nst }), row = N.rows[p.ty - GT0], E = window.EARTH; if (E && !E.ready()) E.load();
    const sc = G.scene(S, 'globe', K => {
      const A = window.A3, T = K.T; K.lab({ w: 1.5, d: .9, top: 'wood', room: .5 }); const R = GLB.r, tilt = K.group({ at: [0, .04, GLB.z] }); tilt.rotation.set(.62, 0, 0); const ax = K.group({ in: tilt });
      const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const cx = cv.getContext('2d'), tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; K.sc.trash.push(tx);
      K.mesh(new T.SphereGeometry(R, 96, 64).rotateX(PI / 2), 'matt', { in: ax, m: { map: tx, color: '#FFFFFF', roughness: .9, clearcoat: 0, emissive: '#FFFFFF', emissiveMap: tx, emissiveIntensity: .16 } });
      // cradle: a turned base, a brass arc that carries the axis
      K.lathe([[0, 0], [.095, 0], [.098, .006], [.090, .014], [.045, .022], [.024, .040], [.016, .060], [.020, .070], [0, .072]], 'wood', { at: [0, .04, 0], m: { color: '#9A6B42' } }); const arc = []; for (let i = 0; i <= 30; i++) { const a = -PI / 2 + i / 30 * PI; arc.push([Math.cos(a) * R * 1.10 * 0, Math.cos(a) * R * 1.10, Math.sin(a) * R * 1.10]); } K.tube(arc, .0042, 'brass', { in: tilt, steps: 80 }); [-1, 1].forEach(s => K.rod([0, 0, s * R], [0, 0, s * R * 1.13], .003, 'brass', { in: tilt })); K.rod([0, .04, .068], [0, .04 + .09, .088], .006, 'brass'); 
      const pin = K.swarm(400, .0026, 'gloss', { in: ax, seg: 12, m: { color: '#1C2430' } }), stem = K.swarm(400, new T.CylinderGeometry(.0006, .0006, .008, 6).rotateX(PI / 2), 'chrome', { in: ax, cast: false }), Zv = new T.Vector3(0, 0, 1), v = new T.Vector3(), qd = new T.Quaternion();
      const rl = A.yearRail(K, { at: [0, -.235, 0], len: .56, w: .034, y0: 1880, y1: 2024 });
      const key = K.screen(.030, .17, { at: [-.255, .06, .11], rot: UP, px: 160, lit: false }); K.box([.036, .006, .18], 'brass', { at: [-.255, .0635, .11], bevel: .001 }); K.cyl(.018, .010, 'brass', { at: [-.255, .0635, 0] }); K.rod([-.255, .0635, 0], [-.255, .0635, .03], .004, 'brass');
      key.paint('k', (x, W, H) => { for (let i = 0; i < H; i++) { x.fillStyle = rgb(acol(4 - i / H * 6)); x.fillRect(0, i, W, 1.5); } x.font = '700 40px ' + A.f6.SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; [-1, 0, 1, 2, 3].forEach(t => { const y = (4 - t) / 6 * H; x.fillStyle = t > 1 || t < -1 ? '#FFF' : '#1A2028'; x.fillText(t > 0 ? '+' + t : t < 0 ? '−' + -t : '0', W / 2, y); }); });
      const m1 = K.meter('MEAN OF YOUR STATIONS', { at: [.245, -.08, 0], rot: [0, 0, -.25], w: .15, h: .09 }), m2 = K.meter('SEPTEMBER SEA ICE', { at: [-.185, -.13, 0], rot: [0, 0, .22], w: .13, h: .076 }); let last = '';
      return s => {
        const q = s.p, land = E && E.ready(), k = q.ty + '|' + land; ax.rotation.z = (q.spin - 100) * PI / 180; rl.mark(q.ty);
        if (k !== last) { last = k; const im = cx.createImageData(1024, 512), D = im.data, ed = q.ty >= 1979 ? iceEdge(iceAt(q.ty)) : iceEdge(7.6), wx = weather(q.ty), GG = gtAt(q.ty), fl = []; for (let j = 0; j <= 64; j++) for (let i = 0; i <= 128; i++) fl.push(wx(90 - j * 180 / 64, i * 360 / 128 - 180)); for (let j = 0; j < 512; j++) { const lat = 90 - (j + .5) / 512 * 180; for (let i = 0; i < 1024; i++) { const lon = (i + .5) / 1024 * 360 - 180, L1 = land ? E.landAt(lat, lon) : isLand(lat, lon), a = i / 8, b = j / 8, i0 = a | 0, j0 = b | 0, f = a - i0, h = b - j0, w = (fl[j0 * 129 + i0] * (1 - f) + fl[j0 * 129 + i0 + 1] * f) * (1 - h) + (fl[(j0 + 1) * 129 + i0] * (1 - f) + fl[(j0 + 1) * 129 + i0 + 1] * f) * h; let c = acol(GG * PAT0(lat, lon, L1) / CELLS.m + w); const near = land && (E.landAt(lat, lon + .4) !== L1 || E.landAt(lat - .4, lon) !== L1); if (!L1) c = c.map((z, n) => z * .86 + [0, 4, 14][n]); if (lat > 62 && !L1 && icePot(lat, lon) + 1.6 * window.A3.f6.fbm(i * .03, j * .09) > ed + .8) c = [250, 253, 255]; if (near) c = [38, 44, 52]; if (j % 85 === 42 || i % 85 === 0) c = c.map(z => z * .9); const o = (j * 1024 + i) * 4; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 255; } } cx.putImageData(im, 0, 0); tx.needsUpdate = true; }
        const st = network({ where: q.where, n: q.nst }).st; st.forEach((a, i) => { const h = ll(a[0], a[1], R + .0045), n = ll(a[0], a[1], R + .002); v.set(h[0], h[1], h[2]).normalize(); qd.setFromUnitVectors(Zv, v); pin.at(i, h[0], h[1], h[2], q.nst > 200 ? .7 : 1); stem.at(i, n[0], n[1], n[2], 1, qd); pin.tint(i, '#1D3F8F'); }); pin.done(st.length); stem.done(st.length);
        const rw = network({ where: q.where, n: q.nst }).rows[q.ty - GT0]; m1.show(sgn(rw.est, 2), '°C', rw.est > 0 ? '#FFB27A' : '#8FD0FF', 'all the Earth: ' + sgn(rw.G, 2)); m2.show(q.ty >= 1979 ? iceAt(q.ty).toFixed(2) : '—', 'M km²', '#DDF1FB', q.ty >= 1979 ? null : 'no satellites yet');
      };
    }, { focus: [0, 0, .15], radius: .5, frame: [[-.29, -.24, 0], [.31, .10, .405]], view: { theta: -PI / 2 + .02, phi: .22 } });
    G.draw(g, S, sc, { bg: BG }); S._rail = [[-.28, -.235, .034], [.28, -.235, .034], 1880, 2024]; G.handle(g, S, [(p.ty - 1880) / 144 * .56 - .28, -.235, .034], 'ty');
    const err = row.est - row.G;
    G.labels(g, S, [{ at: [-.085, -.075, .33], text: p.nst + ' station' + (p.nst > 1 ? 's' : ''), sub: ({ even: 'spread evenly', land: 'on land only', rich: 'northern lands only', one: 'one cool patch of sea' })[p.where], side: 'l' }, { at: [0, -.02, GLB.z + GLB.r * .92], text: 'Arctic sea ice', sub: p.ty >= 1979 ? iceAt(p.ty).toFixed(2) + ' million km² in September' : 'drawn as in the 1980s', side: 'r' }], hdr(g));
    K0.header(g, Math.abs(err) < .1 ? p.ty + ': ' + p.nst + ' stations give ' + sgn(row.est, 2) + ' °C, within ' + Math.max(.01, Math.abs(err)).toFixed(2) + ' °C of the whole Earth' : p.ty + ': your stations say ' + sgn(row.est, 2) + ' °C, but the whole Earth was ' + sgn(row.G, 2) + ' °C', 'temperature against the 1951–1980 mean · the global mean and ice extent are the measured ones, the pattern on the map is modelled · turn the year on the rail');
  }

  /* ---------- the tide gauge ---------- */
  const SE = { k: .5, deck: 1.62, bed: -1.9, wx: -.55 };                 // 1 unit = 2 m
  const seaNow = (p, hr) => seaLocal(p.port, p.sy) + tide(PORTS[p.port], hr) + surge(p.sy, hr);
  function drawSea(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, P = PORTS[p.port], F = window.A3.f6, k = SE.k, R = gaugeRun(p.port, p.avg), mean = gauge(p.port, p.avg, p.sy), now = seaNow(p, S.hr);
    const sc = G.scene(S, 'sea' + p.port, K => {
      const A = window.A3, D = SE.deck, B = SE.bed; K.sky({ elevation: 34, azimuth: 206, clouds: .35, haze: .5 }); const cold = p.port === 'juneau' || p.port === 'stockholm', yF = -.95;
      const hgt = (u, v) => { const x = (u - .5) * 7.4, y = v * 6; const shore = clamp((x - 1.35 + .25 * Math.sin(y * 1.7)) / 1.1, 0, 1) + clamp((y - 3.6) / 1.6, 0, 1); const s = clamp(shore, 0, 1), sm = s * s * (3 - 2 * s); return B + .12 * F.fbm(u * 9, v * 8) + sm * (-B + .55 + (p.port === 'juneau' ? 2.1 : p.port === 'sf' ? .9 : .15) * clamp((shore - .7) / 1.1, 0, 1) * (.5 + F.fbm(u * 5, v * 4)) + .12 * F.fbm(u * 20, v * 20)); };
      const snow = p.port === 'juneau' ? 2.0 : 9; K.terrain(7.4, 6, 110, 90, hgt, (u, v, z, s) => z > snow ? '#F4F7FA' : z < .28 ? (z < -1 ? '#6E6650' : '#A8987A') : s > .32 ? '#7D766C' : cold ? '#46603E' : '#7A8650', { at: [0, 2.05, 0], skirt: B - .28 });
      if (cold) { const L = [], r = F.rng(4); while (L.length < 90) { const u = r(), v = .35 + r() * .62, z = hgt(u, v); if (z > .45 && z < 1.9) L.push([(u - .5) * 7.4, 2.05 + (v - .5) * 6, z - .02, .28 + r() * .18]); } A.conifers(K, L); }
      const wt = K.water(7.36, 5.9, { at: [0, 2.05, 0], ripple: .016, m: { opacity: .80, color: '#2A7192' } }), fr = K.box([7.36, .006, 1], 'liquid', { at: [0, yF + .004, 0], bevel: 0, order: 2, m: { opacity: .40, color: '#2D7FA2', side: K.T.FrontSide } });
      // the pier: piles with their weed line, cross-beams, planks, a rail
      const px = [-2.7, -1.45, .35, 1.5]; px.forEach(x => [-.55, .55].forEach(y => { K.cyl(.075, D - B - .06, 'wood', { at: [x, y, B], m: { color: '#7D6248' }, seg: 20 }); K.cyl(.080, .55, 'matt', { at: [x, y, -.75], m: { color: '#3E4B2C', roughness: 1 }, seg: 20 }); K.cyl(.079, .22, 'matt', { at: [x, y, -.2], m: { color: '#C9C6B6', roughness: 1, bumpMap: K.tex.soil(), bumpScale: 3 }, seg: 20 }); })); [-.55, .55].forEach(y => K.box([4.9, .10, .13], 'wood', { at: [-.55, y, D - .12], m: { color: '#6E553E' } })); const pl = K.swarm(46, new K.T.BoxGeometry(.096, 1.46, .045), 'wood', { m: { color: '#FFFFFF' } }); for (let i = 0; i < 46; i++) { pl.at(i, -2.93 + i * .1035, 0, D - .028); pl.tint(i, ['#B49A7C', '#A48B6E', '#BCA58A', '#9A8267'][(i * 7) % 4]); } pl.done();
      [[-2.85, .66], [-1.6, .66], [-.4, .66], [.8, .66], [1.7, .66]].forEach(q => K.cyl(.022, .42, 'steel', { at: [q[0], q[1], D] })); [.2, .40].forEach(z => K.rod([-2.88, .66, D + z], [1.74, .66, D + z], .012, 'steel'));
      // the hut, its front wall off: shelf, recorder, pulley
      const hx = SE.wx, hu = K.group({ at: [hx + .22, .05, D] }), wl = { m: { color: '#EDEFEA', roughness: .7 }, in: hu }; K.box([1.2, .05, .86], 'matt', Object.assign({ at: [0, .38, .43] }, wl)); [-.6, .6].forEach(x => K.box([.05, .80, .86], 'matt', Object.assign({ at: [x, 0, .43] }, wl))); [[-.24, .42], [.24, -.42]].forEach(q => K.box([1.36, .56, .04], 'matt', { in: hu, at: [0, q[0], .95], rot: [q[1], 0, 0], m: { color: '#A33A2C', roughness: .6 } })); K.box([.62, .5, .03], 'wood', { in: hu, at: [.24, .05, .28] }); [[-.02, -.15], [.5, -.15]].forEach(q => K.box([.04, .04, .27], 'wood', { in: hu, at: [q[0], q[1], .135] }));
      K.cyl(.10, .032, 'brass', { in: hu, at: [-.12, -.016 - .0, .52], dir: [0, 1, 0] }); K.cyl(.012, .30, 'steel', { in: hu, at: [-.12, -.05, .52], dir: [0, 1, 0] }); K.rod([-.12, .22, 0], [-.12, .22, .52], .014, 'steel', { in: hu });
      const drum = K.group({ in: hu, at: [.30, .06, .40] }); K.cyl(.085, .42, 'paper', { in: drum, at: [-.21, 0, 0], dir: [1, 0, 0] }); [-.225, .21].forEach(x => K.cyl(.092, .014, 'brass', { in: drum, at: [x, 0, 0], dir: [1, 0, 0] })); const ch = K.screen(.40, .15, { in: hu, at: [.30, -.034, .405], rot: [PI / 2 - .12, 0, 0], px: 512, lit: false }); K.rod([-.12, -.04, .52], [.30, -.05, .52], .005, 'steel', { in: hu }); const pen = K.rod([0, 0, 0], [0, -.004, .10], .004, 'gloss', { in: hu, m: { color: '#C8323C' } });
      // the stilling well, a pipe with its front cut away; the float rides in calm water inside it
      const wg = K.group(), pr = K.lathe([[.150, B + .25], [.165, B + .25], [.165, D], [.150, D]], 'plastic', { in: wg, at: [hx, .02, 0], m: { color: '#D8DDDF', side: K.T.DoubleSide } }); const cut = K.cut(wg, [0, -1, 0], .02); void cut; K.lathe([[.150, B + .25], [.166, B + .25]], 'plastic', { at: [hx, .02, 0] });
      const wIn = K.cyl(.147, 1, 'liquid', { at: [hx, .02, B + .25], bevel: 0, order: 3, m: { opacity: .55, color: '#58B4D4' } }), fl = K.group({ at: [hx, .02, 0] }); K.lathe([[0, -.07], [.09, -.06], [.115, -.02], [.115, .03], [.08, .075], [0, .085]], 'gloss', { in: fl, m: { color: '#F07A1E' } }); const wire = K.rod([hx - .02, .02, 0], [hx - .02, .02, 1], .006, 'steel');
      // the staff on the front pile, engraved in metres above the 1900 sea
      const sx = .35, st = K.screen(.20, 3.4, { at: [sx, -.645, -.1], rot: UP, px: 256, lit: false }); K.box([.23, .03, 3.44], 'wood', { at: [sx, -.625, -.1], m: { color: '#E6E2D6' } }); st.paint('s', (x, W, H) => { x.fillStyle = '#F7F5EC'; x.fillRect(0, 0, W, H); const y = v => H * (.5 - (v * k + .1) / 3.4); for (let i = -36; i <= 34; i++) { const v = i / 10, a = y(v); x.fillStyle = i % 10 === 0 ? '#C22A22' : '#1C222B'; if (i % 2 === 0) x.fillRect(0, a - H * .1 / 3.4 * k, W * .32, H * .1 / 3.4 * k); if (i % 10 === 0) { x.fillRect(0, a - 3, W, 6); x.font = '700 100px ' + F.SANS; x.textAlign = 'right'; x.textBaseline = 'bottom'; x.fillText((v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(0), W - 14, a - 6); } } });
      const p0 = K.box([.62, .02, .022], 'brass', { at: [sx + .20, -.665, 0] }), p1 = K.box([.62, .02, .022], 'gloss', { at: [sx + .20, -.675, 0], m: { color: '#2F6FED', emissive: '#2F6FED', emissiveIntensity: .5 } }); void p0;
      const rl = A.yearRail(K, { rot: [.95, 0, 0], at: [-.55, -.80, D - .03], len: 4.2, w: .26, y0: 1900, y1: 2024 }); const mt = K.meter('WATER LEVEL NOW', { at: [-2.2, .1, D], w: .95, h: .58 });
      return s => {
        const q = s.p, z = seaNow(q, s.hr), zz = z * k, ms = gauge(q.port, q.avg, q.sy); wt.position.z = zz; wt.step(s.ta); const top = zz - B; fr.scale.z = top; fr.position.z = B + top / 2; wIn.scale.z = Math.max(.05, zz - B - .25); fl.position.z = zz + .02; wire.position.z = zz + .1; wire.scale.z = Math.max(.05, D + .60 - zz - .1); p1.position.z = ms * k; rl.mark(q.sy); pen.position.set(.30, -.115, .405 + clamp(z / 5, -.07, .07) - .0);
        mt.show(sgn(z, 2), 'm', '#7CF0B0', 'above the sea of 1900'); ch.paint(Math.floor(s.hr * 2) + '|' + q.sy, (x, W, H) => { x.fillStyle = '#FBF7E8'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(60,120,90,.35)'; x.lineWidth = 1; for (let i = 0; i <= 16; i++) { x.beginPath(); x.moveTo(i / 16 * W, 0); x.lineTo(i / 16 * W, H); x.stroke(); } for (let i = 0; i <= 6; i++) { x.beginPath(); x.moveTo(0, i / 6 * H); x.lineTo(W, i / 6 * H); x.stroke(); } x.strokeStyle = '#2436A8'; x.lineWidth = 4; x.beginPath(); for (let i = 0; i <= 90; i++) { const h = s.hr - (1 - i / 90) * 48, v = H * (.5 - seaNow(q, h) / 5.2); i ? x.lineTo(i / 90 * W * .5, v) : x.moveTo(0, v); } x.stroke(); });
      };
    }, { focus: [0, .6, 0], radius: 4.2, env: .5, frame: [[-2.8, -.9, -1.55], [1.9, .3, 2.5]], view: { theta: -PI / 2 + .13, phi: .24 } });
    G.draw(g, S, sc, { bg: '#7FA6C4' }); const D = SE.deck; S._rail = [[-.55 - 2.1, -.86, D + .07], [-.55 + 2.1, -.86, D + .07], 1900, 2024]; G.handle(g, S, [(p.sy - 1900) / 124 * 4.2 - .55 - 2.1, -.86, D + .07], 'sy');
    const b = R.f.b * 1000, e = 2 * R.f.se * 1000;
    G.labels(g, S, [{ at: [SE.wx, -.15, now * k + .04], text: 'float in the well', sub: 'waves cannot get in', side: 'l', r: 10 }, { at: [.35 + .5, -.68, 0], text: 'sea of 1900', side: 'r', colour: '#F2CE7A' }, { at: [.35 + .5, -.69, mean * k], text: AVG[p.avg].name + ', ' + p.sy + ': ' + sgn(mean * 1000, 0) + ' mm', side: 'r', colour: '#9CC2FF' }], hdr(g));
    K0.header(g, p.avg === 'one' ? 'One look a year: the tide moves the water ' + ((P.m2 + P.k1) * 2).toFixed(1) + ' m and hides the trend (' + sgn(b, 1) + ' ± ' + e.toFixed(1) + ' mm a year)' : P.name + ': the sea here ' + (b > 0 ? 'rises ' : 'falls ') + Math.abs(b).toFixed(1) + ' ± ' + Math.max(.1, e).toFixed(1) + ' mm a year against the land', P.note + ' · the ocean itself rose 1.8 mm a year on average, 1900–2024 · each point is the mean of ' + AVG[p.avg].name + (p.avg === 'one' ? '' : ' of readings'));
  }

  /* ---------- two tanks ---------- */
  function drawMelt(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, X = [-.20, .20], zI = .125, ds = tankD(S, 'sea'), dl = tankD(S, 'land');
    const sc = G.scene(S, 'melt', K => {
      const A = window.A3, F = A.f6; K.lab({ w: 1.5, d: .8, room: .8 });
      const T2 = X.map((x, i) => {
        const t = K.tank(TANK.W, TANK.D, TANK.H, { at: [x, 0, 0], liquid: { opacity: .30, color: '#4FA6D0' } }), rk = K.blob(.055, (a, b, c) => { const q = Math.pow(Math.pow(Math.abs(a), 5) + Math.pow(Math.abs(b), 5) + Math.pow(Math.abs(c), 5), -.2); return q * (1 + .16 * F.fbm(a * 3 + i + 4, b * 3 + c * 2)); }, 'stone', { at: [x - .075, .012, .060], m: { color: '#C9C2B8' } }); rk.scale.set(.98, 1.05, 1.18);
        const ice = K.box([1, 1, 1], 'ice', { at: [0, 0, 0], bevel: .09, order: 4, m: { opacity: .55, color: '#E4F4FC' } }), core = K.box([.9, .9, .9], 'matt', { in: ice, bevel: .1, m: { color: '#F4FBFF', transparent: true, opacity: .30 }, order: 3, cast: true });
        const lm = A.heatLamp(K, { at: [x + (i ? -.075 : .070), 0, 0] }), rul = K.screen(.022, .19, { at: [x + .125, -TANK.D / 2 - .0022, .105], rot: UP, px: 200, lit: false }); rul.paint('r', (c, W, H) => { c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, W, H); for (let m = 0; m <= 190; m++) { const y = H * (1 - m / 190), b = m % 10 === 0; c.fillStyle = '#12161C'; c.fillRect(0, y - (b ? 3 : 1.5), W * (b ? .5 : m % 5 ? .22 : .35), b ? 6 : 3); if (b && m > 0 && m < 188) { c.font = '700 62px ' + F.SANS; c.textBaseline = 'middle'; c.textAlign = 'right'; c.fillText(String(m / 10 + 1), W - 6, y); } } });
        const tape = K.box([.20, .0012, .0022], 'glow', { at: [x - .03, -TANK.D / 2 - .0024, .1], bevel: 0, m: { color: '#E0322A' }, cast: false }), lvl = K.box([.24, .0012, .0016], 'glow', { at: [x - .015, -TANK.D / 2 - .0030, .1], bevel: 0, m: { color: '#0E5EA8' }, cast: false }), mt = K.meter(i ? 'LAND ICE: RISE' : 'SEA ICE: RISE', { at: [x + .02, -.20, 0], w: .125, h: .072 }); const dr = K.swarm(10, .0022, 'liquid', { m: { opacity: .8 }, seg: 8 });
        return { t, ice, core, lm, tape, lvl, mt, dr, x };
      });
      const th = K.thermometer(.17, { at: [X[0] - .135, .075, .012] }); void th;
      return s => {
        const q = s.p; T2.forEach((o, i) => {
          const side = i ? 'land' : 'sea', z = tankLevel(q, side, s.K.ice, s.K.T), z0 = tankLevel(q, side, q.mice / 1000, q.T0), f = s.K.ice / 1, V = s.K.ice / 917, a = Math.max(.004, Math.cbrt(V * 1.75)), h = V / (a * a) || .002; o.t.fill(z + .003); o.tape.position.z = z0 + .003; o.lvl.position.z = z + .003; o.ice.visible = s.K.ice > .002; o.ice.scale.set(a, a, h);
          const zc = i ? zI + h / 2 : z + .003 + h / 2 - h * 917 / rhoW(s.K.T, q.salt); o.ice.position.set(o.x + (i ? -.075 : .070), .01 * (i ? 1 : 0), Math.max(.006 + h / 2, zc)); o.lm.lift((i ? zI + h : z + .012) + q.dist); o.lm.power(q.lamp / 500); void f;
          for (let k = 0; k < 10; k++) { const u = (k * .37 + s.ta * .9) % 1; o.dr.at(k, o.x - .075 + (k % 2 ? 1 : -1) * (.052 + .003 * (k % 3)), -.045 + (k % 5) * .02, zI - .004 - u * u * (zI - z - .008), i && s.K.ice > .01 && s.K.t > 5 ? 1 : 0); } o.dr.done(); const d = tankD(s, side); o.mt.show(sgn(d, 1), 'mm', d > 1.5 ? '#FFB27A' : '#7CF0B0', Math.round(s.K.ice * 1000) + ' g of ice left');
        });
      };
    }, { focus: [0, 0, .12], radius: .6, frame: [[-.37, -.20, 0], [.37, .10, .47]], view: { theta: -PI / 2, phi: .20 } });
    G.draw(g, S, sc, { bg: BG }); const zl = tankLevel(p, 'sea', S.K.ice, S.K.T) + .012; G.handle(g, S, [X[0] + .07, -.03, zl + p.dist], 'lamp');
    G.labels(g, S, [{ at: [X[0] + .02, -.05, zl + .01], text: 'floating ice, like the Arctic', side: 'l', r: 4 }, { at: [X[1] - .03, -.04, .165], text: 'ice on a rock, like Greenland', side: 'r' }, { at: [X[1] + .03, -.103, tankLevel(p, 'land', p.mice / 1000, p.T0) + .003], text: 'red line: where the water began', side: 'b' }], hdr(g));
    const done = S.K.ice < .003;
    K0.header(g, dl < .8 ? 'The same ' + thou(p.mice) + ' g of ice, floating on the left and on a rock on the right: which tank will rise?' : (done ? 'All melted: ' : 'Melting: ') + 'land ice raised the water ' + dl.toFixed(1) + ' mm; floating ice ' + (Math.abs(ds) < .05 ? 'not at all' : ds.toFixed(1) + ' mm'), 'after ' + (S.K.t / 60).toFixed(0) + ' min · water at ' + S.K.T.toFixed(1) + ' °C · ' + (p.salt > 5 ? 'salty like the sea, so floating ice adds a sliver as it freshens the water' : 'fresh water') + ' · drag the ring to move the lamps');
  }

  /* ---------- the observatory ---------- */
  const KU = 1 / 22;                                   // 1 unit = 22 m; the field analyser in front is drawn larger
  function drawKeeling(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, O = OBS[p.st], F = window.A3.f6, ml = p.st === 'maunaloa', yr = p.ky + ((S.ta * .12 + .37) % 1), H = hourOf(p, Math.round(p.h) + 3), c = co2Air(p.st, yr) + H.extra, ok = H.sd < .3;
    const sc = G.scene(S, 'keel' + p.st, K => {
      const A = window.A3; K.sky({ elevation: ml ? 30 : 12, azimuth: 212, clouds: ml ? .08 : .3, haze: ml ? .25 : .7 }); const snow = p.st !== 'maunaloa';
      const hgt = (u, v) => { const x = (u - .5) * 9, y = v * 8; const pad = clamp((Math.hypot((x + .3) / 2.1, (y - 1.2) / 1.5) - 1) * 2.5, 0, 1); return ml ? pad * (.10 * F.fbm(u * 26, v * 26) + .22 * (F.fbm(u * 6, v * 6) - .45)) + (v > .3 ? (v - .3) * 1.5 * clamp((u - .15) * 1.8, 0, 1) : 0) - .5 * clamp((.22 - u) / .22, 0, 1) : pad * .035 * F.fbm(u * 24, v * 10); };
      K.terrain(9, 8, 170, 150, hgt, (u, v, z, s) => { const n = F.fbm(u * 40, v * 40); return ml ? (n > .56 ? '#5B4236' : n > .42 ? '#3D3431' : '#2C2829') : n > .55 ? '#FFFFFF' : '#E3ECF4'; }, { at: [0, 3.4, 0], skirt: -.7, side: { color: ml ? '#3A302C' : '#B9D3E4' } });
      if (ml) { const cl = K.puffs(46, { at: [0, 0, 0], alpha: 0 }); cl.visible = false; const M = K.tex.puff(); for (let i = 0; i < 60; i++) { const s = new K.T.Sprite(new K.T.SpriteMaterial({ map: M, color: '#FFFFFF', transparent: true, depthWrite: false, opacity: .8 })); s.position.set(-9 + h01(i, 1, 2) * 18, 9 + h01(i, 2, 2) * 7, -.9 + h01(i, 3, 2) * .35); s.scale.set(3 + h01(i, 4, 2) * 3, .9 + h01(i, 5, 2) * .5, 1); K.root.add(s); } }
      // buildings: white cabins on piers, a dome, solar tracker rail
      const cab = (x, y, w, d, h, c) => { const b = K.group({ at: [x, y, 0] }); K.box([w, d, h], 'matt', { in: b, at: [0, 0, h / 2 + .05], m: { color: c || '#F1F3F0', roughness: .6 }, bevel: .006 }); K.box([w * 1.05, d * 1.06, .022], 'matt', { in: b, at: [0, 0, h + .06], m: { color: '#C9D0D2' }, bevel: .004 }); const n = Math.max(1, Math.round(w / .24)); for (let i = 0; i < n; i++) K.box([.10, .006, .07], 'gloss', { in: b, at: [(i - (n - 1) / 2) * w / n, -d / 2 - .002, h * .62 + .05], m: { color: '#22384A' }, bevel: .001 }); K.box([.075, .006, .15], 'matt', { in: b, at: [w * .36, -d / 2 - .003, .13], m: { color: '#5C7484' }, bevel: .002 }); [-1, 1].forEach(a => [-1, 1].forEach(e => K.box([.04, .04, .06], 'stone', { in: b, at: [a * w * .42, e * d * .4, .03] }))); return b; };
      cab(.10, 1.35, 1.0, .42, .28); cab(-.95, 1.7, .55, .40, .26, p.st === 'southpole' ? '#37424E' : '#E9ECE6'); cab(1.15, 1.75, .6, .4, .25); K.cyl(.17, .20, 'matt', { at: [1.15, .95, 0], m: { color: '#EEF1EE' } }); K.sphere(.17, 'ceramic', { at: [1.15, .95, .20], m: { color: '#FAFAF7' } });
      // the mast: a lattice tower with guys, the intake on a carriage
      const mx = -1.05, my = .75, top = 42 * KU, a = .045; [[a, 0], [-a / 2, a * .87], [-a / 2, -a * .87]].forEach(q => K.cyl(.0065, top, 'aluminium', { at: [mx + q[0], my + q[1], 0], seg: 10 })); const n = 34, br = K.swarm(n * 3, new K.T.CylinderGeometry(.0032, .0032, 1, 6).rotateX(PI / 2), 'aluminium'), Q = [[a, 0], [-a / 2, a * .87], [-a / 2, -a * .87]], v = new K.T.Vector3(), z = new K.T.Vector3(0, 0, 1), qt = new K.T.Quaternion(); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const q0 = Q[j], q1 = Q[(j + 1) % 3], z0 = i / n * top, z1 = (i + 1) / n * top; v.set(q1[0] - q0[0], q1[1] - q0[1], z1 - z0); const l = v.length(); qt.setFromUnitVectors(z, v.normalize()); br.at(i * 3 + j, mx + (q0[0] + q1[0]) / 2, my + (q0[1] + q1[1]) / 2, (z0 + z1) / 2, [1, 1, l], qt); } br.done(); [[-1.9, 1.7], [-1.95, .1], [-.2, .72]].forEach(q => [.55, .95].forEach(f => K.rod([q[0], q[1], .02], [mx, my, top * f], .0022, 'steel')));
      for (let i = 0; i < 5; i++) K.rod([mx, my, (i * 10) * KU], [mx - .12, my, (i * 10) * KU], .004, 'gloss', { m: { color: '#C8323C' } });
      const it = K.group({ at: [mx + .07, my - .05, 0] }); K.box([.05, .05, .05], 'aluminium', { in: it, bevel: .006 }); K.lathe([[.010, 0], [.045, -.045], [.048, -.045], [.013, .004]], 'chrome', { in: it, at: [.05, 0, -.01], m: { side: K.T.DoubleSide } }); const hose = K.cyl(.0085, 1, 'rubber', { at: [mx + .055, my - .06, 0], bevel: 0, m: { color: '#111' } }); K.cable([[mx + .055, my - .06, .02], [mx + .3, my - .3, .03], [-.25, -.15, .04], [.05, -.24, .15], [.20, -.22, .24]], '#111418', { r: .0085 });
      const sock = K.group({ at: [mx, my, top + .02] }); K.cyl(.004, .08, 'steel', { in: sock, at: [0, 0, -.02] }); const sk = K.lathe([[.034, 0], [.020, .24], [.018, .24], [.032, 0]], 'matt', { in: sock, at: [0, 0, .05], dir: [1, 0, -.12], m: { color: '#F07A1E', side: K.T.DoubleSide } }); void sk;
      // the vents upslope and what they breathe
      const fume = K.puffs(26, { at: [2.9, 3.6, ml ? .85 : .1], spread: .16, rise: .12, size: .5, alpha: .5, life: 5, color: '#E9E4DA' }), drift = []; for (let i = 0; i < 26; i++) { const s = new K.T.Sprite(new K.T.SpriteMaterial({ map: K.tex.puff(), color: '#F3DDB4', transparent: true, depthWrite: false, opacity: .3 })); s.renderOrder = 5; K.root.add(s); drift.push(s); }
      // the analyser and its chart on a field case
      const cs = K.group({ at: [.62, -.22, .0] }); K.box([1.02, .40, .20], 'plastic', { in: cs, at: [0, 0, .10], m: { color: '#2F3A33', roughness: .7 }, bevel: .02 }); [-.4, .4].forEach(x => K.box([.06, .012, .07], 'steel', { in: cs, at: [x, -.202, .15] })); const mt = K.meter('CO₂ ANALYSER', { in: cs, at: [-.22, 0, .20], w: .46, h: .28 }), rec = K.monitor0 || null; void rec; const mo = A.monitor(K, { in: cs, at: [.27, .02, .19], w: .44, h: .26, px: 900 });
      return s => {
        const q = s.p, zi = Math.max(.06, q.h * KU), y = q.ky + ((s.ta * .12 + .37) % 1), hh = hourOf(q, Math.round(q.h) + 3), jit = hh.v[Math.floor(s.ta * 6) % 60], good = hh.sd < .3; it.position.z = zi; hose.scale.z = Math.max(.02, zi - .02); hose.position.z = .02; fume.step(s.ta); fume.visible = ml; sock.rotation.z = q.wind === 'vent' ? -2.45 : .5; sock.rotation.y = .06 * Math.sin(s.ta * 3);
        drift.forEach((d, i) => { const u = (i / 26 + s.ta * .07) % 1; d.visible = q.wind === 'vent' && ml; d.position.set(lerp(2.9, -2.6, u) + .2 * Math.sin(i), lerp(3.6, -.1, u), lerp(.85, .10, Math.min(1, u * 1.5)) + .16 * h01(i, 3, 3) * (1 + u)); d.scale.set(.7 + u * 1.1, .30 + u * .35, 1); d.material.opacity = .85 * Math.sin(u * PI); });
        const val = co2Air(q.st, y) + jit; mt.show(val.toFixed(1), 'ppm', good ? '#7CF0B0' : '#FF8A6A', good ? 'steady: keep this hour' : 'jumpy: throw this hour out');
        mo.paint(q.st + q.ky + '|' + Math.floor((y % 1) * 40) + (good ? 1 : 0), (x, W, Hh) => { x.fillStyle = '#0C1420'; x.fillRect(0, 0, W, Hh); const a = q.ky - 3, b = q.ky + 1.02, pts = []; let lo = 1e9, hi = -1e9; for (let t = a; t <= b; t += 1 / 24) { const cc = co2Air(q.st, t); pts.push([t, cc]); lo = Math.min(lo, cc); hi = Math.max(hi, cc); } lo -= 1.5; hi += 1.5; const X0 = 90, X = t => X0 + (t - a) / (b - a) * (W - X0 - 14), Y = v2 => Hh - 54 - (v2 - lo) / (hi - lo) * (Hh - 74); x.strokeStyle = 'rgba(140,165,205,.22)'; x.fillStyle = '#A9B6D3'; x.font = '500 27px ' + F.SANS; x.textBaseline = 'middle'; const st = hi - lo > 14 ? 5 : 2; for (let v2 = Math.ceil(lo / st) * st; v2 < hi; v2 += st) { x.beginPath(); x.moveTo(X0, Y(v2)); x.lineTo(W, Y(v2)); x.stroke(); x.textAlign = 'right'; x.fillText(String(v2), X0 - 10, Y(v2)); } x.textAlign = 'center'; for (let t = Math.ceil(a); t < b; t++) x.fillText(String(t), Math.min(W - 40, X(t + .5)), Hh - 26); x.strokeStyle = '#59D8A1'; x.lineWidth = 5; x.beginPath(); pts.forEach((q2, i) => { if (q2[0] > y) return; i ? x.lineTo(X(q2[0]), Y(q2[1])) : x.moveTo(X(q2[0]), Y(q2[1])); }); x.stroke(); x.fillStyle = '#FFD36B'; x.beginPath(); x.arc(X(y), Y(co2Air(q.st, y)), 10, 0, TAU); x.fill(); });
      };
    }, { focus: [0, 1.2, .3], radius: 4.2, env: ml ? .55 : .5, frame: [[-1.75, -.45, -.12], [1.45, 1.1, 1.92]], view: { theta: -PI / 2 + .06, phi: .14 } });
    G.draw(g, S, sc, { bg: '#8FB2CF' }); const zi = Math.max(.06, p.h * KU); G.handle(g, S, [-.98, .66, zi], 'intake'); const mon = Math.floor((yr % 1) * 12), MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    G.labels(g, S, [{ at: [-.98, .66, zi], r: 12, text: 'air intake, ' + p.h.toFixed(0) + ' m up', side: 'l', colour: '#FFE2A0' }, ml && p.wind === 'vent' ? { at: [.9, 1.9, .30], text: 'volcanic CO₂ creeping downhill', side: 't', colour: '#FFC79A' } : null, { at: [.38, 1.1, .33], text: O.name, sub: thou(O.elev) + ' m above the sea', side: 'r' }], hdr(g)); const sw = O.amp * 2;
    K0.header(g, !ok ? 'This hour is spoiled: the reading jumps ±' + H.sd.toFixed(1) + ' ppm because the wind brings CO₂ from ' + (ml && p.wind === 'vent' ? 'the volcano' : 'the ground') : MN[mon] + ' ' + p.ky + ': ' + c.toFixed(1) + ' ppm. The season swings ' + sw.toFixed(1) + ' ppm; the years only climb', O.name.split(',')[0] + ' · rising ' + growth(p.ky).toFixed(1) + ' ppm a year around ' + p.ky + ' · an hour counts only if its minutes agree within 0.3 ppm · the analyser is drawn larger');
  }

  /* ---------- the balloon ---------- */
  function drawCause(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, V = verdict(p), F = window.A3.f6, none = !p.ghg && !p.ozone && !p.sun && !p.dust;
    const lx = .92, sx = 3.0, sc = G.scene(S, 'balloon', K => {
      const A = window.A3; K.sky({ elevation: 38, azimuth: 205, clouds: .12, haze: .55 });
      const hg = (u, v) => .10 * F.fbm(u * 5, v * 5) + .16 * Math.pow(Math.max(0, F.fbm(u * 3 + 4, v * 3) - .42), 1.1) * 3 * clamp(v * 2 - .3, 0, 1); K.terrain(4.6, 3, 120, 90, hg, (u, v, z, s) => z > .27 ? '#EEF3F6' : s > .10 ? '#7D7566' : F.fbm(u * 12, v * 12) > .5 ? '#6C8A45' : '#87994F', { at: [0, .9, -.10], skirt: -.28 });
      const M = K.tex.puff(); const cl = []; for (let i = 0; i < 80; i++) { const s = new K.T.Sprite(new K.T.SpriteMaterial({ map: M, color: i % 4 ? '#FFFFFF' : '#DCE6EE', transparent: true, depthWrite: false, opacity: .8 })); const c = i % 6, cxx = [-1.75, -.25, .3, 1.8, -1.0, 2.0][c], cy = [1.5, 1.9, 1.2, 1.6, 2.1, 1.0][c]; s.position.set(cxx + (h01(i, 1, 5) - .5) * .75, cy + (h01(i, 2, 5) - .5) * .5, .42 + h01(i, 3, 5) * .22 + (c === 1 ? .2 : 0)); s.scale.set(.34 + h01(i, 4, 5) * .3, .22 + h01(i, 5, 5) * .16, 1); K.root.add(s); cl.push(s); }
      // the height scale: a surveyor's mast, 1 unit = 10 km
      const mast = K.group({ at: [lx, 0, 0] }); K.box([.27, .04, 3.2], 'aluminium', { in: mast, at: [0, .03, 1.6], bevel: .005 }); const sl = K.screen(.26, 3.2, { in: mast, at: [0, -.004, 1.6], rot: UP, px: 256, lit: false }); sl.paint('h', (x, W, H) => { x.fillStyle = '#F6F4EA'; x.fillRect(0, 0, W, H); for (let z = 0; z <= 32; z++) { const y = H * (1 - z / 32); x.fillStyle = '#1B212A'; x.fillRect(0, y - 2, W * (z % 5 ? .14 : .28), 4); x.fillRect(W - W * (z % 5 ? .14 : .28), y - 2, W * .28, 4); if (z % 5 === 0 && z) { x.font = '700 74px ' + F.SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(z), W / 2, y); } } x.save(); x.fillStyle = '#5A6472'; x.font = '600 52px ' + F.SANS; x.textAlign = 'center'; x.fillText('km', W / 2, H * (1 - 12.5 / 32)); x.restore(); });
      const bars = LEV.map(() => ({ o: K.box([1, .09, .10], 'gloss', { bevel: 0, m: { color: '#E5553A' } }), m: K.box([1, .13, .155], 'glass', { bevel: 0, order: 4, m: { color: '#FFD36B', opacity: .22 } }), e: K.rod([0, 0, 0], [1, 0, 0], .008, 'iron', { m: { color: '#1C2430' } }) })); const edge = K.track(LEV.length, '#FFD36B'); void edge;
      const tp = K.box([4.4, 2.6, .003], 'liquid', { at: [0, .9, 1.35], bevel: 0, m: { opacity: .13, color: '#BFE0FF' }, cast: false, receive: false }); void tp;
      const son = A.radiosonde(K, { s: .20 }), mt = K.meter('RADIOSONDE', { at: [-1.62, -.38, .02], w: .95, h: .56 }), line = K.track(90, '#FFFFFF', { alpha: .55 });
      return s => {
        const q = s.p, v = verdict(q), off = LEV.length; void off; v.rows.forEach((r, i) => { const z = r.z / 10, w = r.q * sx, o = bars[i], x0 = lx + (w > 0 ? .14 : -.14); o.o.scale.x = Math.max(.004, Math.abs(w)); o.o.position.set(x0 + w / 2, 0, z); o.o.material.color.set(w > 0 ? '#E0482E' : '#2F74D8'); o.e.scale.z = 2 * r.s * sx; o.e.position.set(x0 + w - r.s * sx, -.045, z); const wm = r.m * sx, xm = lx + (wm > 0 ? .14 : -.14); o.m.visible = Math.abs(wm) > .004; o.m.scale.x = Math.max(.004, Math.abs(wm)); o.m.position.set(xm + wm / 2, 0, z); o.m.material.color.set(r.hit ? '#FFD36B' : '#FF7AD9'); });
        const z = q.z / 10, bx = -.45 + .16 * Math.sin(q.z * .4) + .012 * Math.sin(s.ta * .8), d = .55 * balD(q.z) / 7.35 + .12; son.position.set(bx, -.1, z + 1.2 * d / 2 + .20 * 5.6); son.show(d); son.rotation.y = .03 * Math.sin(s.ta * 1.1); const P = []; for (let i = 0; i < 90; i++) { const h = q.z * i / 89; P.push([-.45 + .16 * Math.sin(h * .4), -.1, h / 10]); } line.set(P); mt.show((isa(q.z) - 273.15).toFixed(0), '°C', '#8FD0FF', (pres(q.z) / 100).toFixed(q.z > 20 ? 1 : 0) + ' hPa · ' + balD(q.z).toFixed(1) + ' m wide');
      };
    }, { focus: [0, .4, 1.4], radius: 3.4, env: .55, frame: [[-1.95, -.35, -.2], [2.0, .3, 3.62]], view: { theta: -PI / 2 + .02, phi: .07 } });
    G.draw(g, S, sc, { bg: '#6F9CC6' }); S._mast = [[-.45, -.1, 0], [-.45, -.1, 3]]; G.handle(g, S, [-.45 + .16 * Math.sin(p.z * .4), -.1, p.z / 10], 'z'); const near = LEV.reduce((a, b) => Math.abs(b - p.z) < Math.abs(a - p.z) ? b : a), ob = OBSZ[near];
    G.labels(g, S, [{ at: [-.45 + .16 * Math.sin(p.z * .4), -.1, p.z / 10], r: 12, text: p.z.toFixed(0) + ' km up', sub: 'air here ' + (ob[0] > 0 ? 'warmed ' : 'cooled ') + Math.abs(ob[0]).toFixed(2) + ' °C a decade', side: 'l', colour: '#FFE2A0' }, { at: [lx + .14 + .20 * sx, 0, .8], text: 'below: warming', sub: 'solid bars: measured', side: 'r', colour: '#FFB4A2' }, { at: [lx - .14 - .30 * sx, 0, 2.5], text: 'above: cooling', side: 'l', colour: '#A9CCFF' }, none ? null : { at: [lx + .1 * Math.sign(V.rows[9].m || 1) + V.rows[9].m * sx, 0, 3.0], text: 'your causes: glass bars', sub: 'gold where they fit, pink where not', side: V.rows[9].m > 0 ? 'r' : 'l', colour: '#FFE2A0' }], hdr(g));
    K0.header(g, none ? 'Since 1979 the air near the ground warmed and the air above 16 km cooled. What could do both?' : V.ok === 10 ? 'Your mix of causes fits all 10 heights: warming below and cooling above' : 'Your mix of causes fits ' + V.ok + ' of 10 heights' + (p.sun > .05 ? ': a brighter Sun warms the high air too, but it cooled' : ''), 'temperature trends 1979–2023 from balloons and satellites · 1 unit of height = 10 km, balloon drawn larger · move the causes until glass bars match solid ones');
  }

  /* ---------- the drafting table ---------- */
  const DT = { w: .96, h: .60, a: .42, px: [.095, .035, .955, .80] };         // the chart's plotting area on the sheet, as fractions
  const dtP = (u, v, lift) => { const x = (u - .5) * DT.w, y = (v - .5) * DT.h; return [x, y * Math.cos(DT.a) - Math.sin(DT.a) * (lift || 0), .15 + (y + DT.h / 2) * Math.sin(DT.a) + Math.cos(DT.a) * (lift || 0)]; };
  const axisOf = p => { const s = SERIES[p.series], mid = p.series === 'temp' ? .35 : (s.lo + s.hi) / 2, h = (s.hi - s.lo) / 2 / p.zoom; return p.zoom <= 1 ? [mid - h, mid + h] : [mid - h, mid + h]; };
  const chX = (p, y) => { const s = SERIES[p.series]; return lerp(DT.px[0], DT.px[2], (y - s.y0) / (s.y1 - s.y0)); }, chY = (p, v) => { const a = axisOf(p); return 1 - lerp(DT.px[3], DT.px[1], (v - a[0]) / (a[1] - a[0])); };
  function drawGraphs(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, C = chart(p), J = judge(p.claim), F = window.A3.f6, s0 = SERIES[p.series], dp = p.series === 'temp' || p.series === 'ice' ? 2 : 1;
    const sc = G.scene(S, 'table', K => {
      const A = window.A3; K.lab({ w: 1.9, d: 1.15, top: 'wood', room: .9 }); const bd = K.group({ at: dtP(.5, .5, 0), rot: [DT.a, 0, 0] }); K.box([1.06, .70, .022], 'wood', { in: bd, at: [0, 0, -.0125], m: { color: '#D9BE95' }, bevel: .004 }); K.box([1.06, .022, .030], 'wood', { in: bd, at: [0, -.352, .002], m: { color: '#8A5F3A' } }); [-.42, .42].forEach(x => { K.rod([x, .20, .001], [x, .33, .33], .010, 'steel'); K.box([.05, .5, .016], 'castIron', { at: [x, .08, .008] }); });
      const pa = K.screen(DT.w, DT.h, { in: bd, at: [0, 0, .0008], px: 2400, lit: false, rough: .95 }); [[-.465, .285], [.465, .285], [-.465, -.285], [.465, -.285]].forEach(q => K.cyl(.007, .004, 'brass', { in: bd, at: [q[0], q[1], .001] }));
      const ru = K.group({ in: bd }), rb = K.box([1, .034, .0028], 'glass', { in: ru, at: [0, 0, .0030], bevel: 0, m: { color: '#BFE3F5', opacity: .30 } }), hl = K.box([1, .0026, .0008], 'glow', { in: ru, at: [0, 0, .0048], bevel: 0, m: { color: '#D8261C' }, cast: false }), tk = K.screen(1, .030, { in: ru, at: [0, 0, .0046], px: 2048, lit: false, clear: true }); tk.paint('t', (x, W, H) => { x.fillStyle = 'rgba(20,30,50,.75)'; for (let i = 0; i <= 200; i++) x.fillRect(i / 200 * W, 0, 2, H * (i % 10 ? .16 : .30)); }); const kn = [0, 1].map(() => K.cyl(.012, .012, 'brass', { in: bd, at: [0, 0, .005] }));
      const clip = K.screen(.33, .20, { at: [-.44, -.415, .002], rot: [0, 0, .06], px: 900, lit: false, rough: .95 }); K.box([.33, .20, .0012], 'paper', { at: [-.44, -.415, .0008], rot: [0, 0, .06], bevel: 0 });
      const pen = K.group({ at: [.18, -.40, .005], rot: [0, 0, .22] }); K.cyl(.0042, .15, 'gloss', { in: pen, dir: [1, 0, 0], seg: 6, m: { color: '#E8B62F' } }); K.cyl(.0042, .016, 'wood', { in: pen, at: [.15, 0, 0], dir: [1, 0, 0], r2: .0008 }); K.cyl(.0046, .014, 'copper', { in: pen, at: [-.014, 0, 0], dir: [1, 0, 0] });
      const mt = K.meter('RULER’S SLOPE, PER DECADE', { at: [.44, -.40, 0], rot: [0, 0, -.08], w: .26, h: .145 });
      return s => {
        const q = s.p, c = chart(q), ax = axisOf(q), sr = SERIES[q.series], LX = y => (chX(q, y) - .5) * DT.w, LY = v => (chY(q, v) - .5) * DT.h;
        pa.paint([q.series, q.zoom, c.a, c.b].join(), (x, W, H) => {
          x.fillStyle = '#FBF9F1'; x.fillRect(0, 0, W, H); const X = y => chX(q, y) * W, Y = v => (1 - chY(q, v)) * H, bx = DT.px[0] * W, by = DT.px[1] * H, bw = (DT.px[2] - DT.px[0]) * W, bh = (DT.px[3] - DT.px[1]) * H; x.fillStyle = 'rgba(255,196,60,.20)'; x.fillRect(X(c.a), by, X(c.b) - X(c.a), bh);
          x.font = '600 60px ' + F.SANS; x.textBaseline = 'middle'; const sp = ax[1] - ax[0], st = [.01, .02, .05, .1, .2, .5, 1, 2, 5, 10, 20, 50, 100].find(v => sp / v <= 7) || 100; for (let v = Math.ceil(ax[0] / st) * st; v <= ax[1] + 1e-9; v += st) { x.strokeStyle = Math.abs(v) < 1e-9 ? '#5C6675' : 'rgba(80,100,130,.25)'; x.lineWidth = Math.abs(v) < 1e-9 ? 4 : 2.5; x.beginPath(); x.moveTo(bx, Y(v)); x.lineTo(bx + bw, Y(v)); x.stroke(); x.fillStyle = '#2A3240'; x.textAlign = 'right'; x.fillText(v.toFixed(st < .1 ? 2 : st < 1 ? 1 : 0).replace('-', '−'), bx - 16, Y(v)); }
          x.textAlign = 'center'; const ys = sr.y1 - sr.y0 > 100 ? 20 : 10; for (let y = Math.ceil(sr.y0 / ys) * ys; y <= sr.y1; y += ys) { x.strokeStyle = 'rgba(80,100,130,.16)'; x.beginPath(); x.moveTo(X(y), by); x.lineTo(X(y), by + bh); x.stroke(); x.fillStyle = '#2A3240'; x.fillText(String(y), X(y), by + bh + 42); }
          x.strokeStyle = '#2A3240'; x.lineWidth = 5; x.strokeRect(bx, by, bw, bh); x.save(); x.beginPath(); x.rect(bx, by, bw, bh); x.clip(); const P = seriesOf(q.series, sr.y0, sr.y1); x.strokeStyle = 'rgba(30,70,130,.75)'; x.lineWidth = 8; x.beginPath(); P.forEach((t, i) => i ? x.lineTo(X(t[0]), Y(t[1])) : x.moveTo(X(t[0]), Y(t[1]))); x.stroke(); P.forEach(t => { const on = t[0] >= c.a && t[0] <= c.b; x.fillStyle = on ? '#C2371F' : '#3C6FB0'; x.beginPath(); x.arc(X(t[0]), Y(t[1]), on ? 19 : 11, 0, TAU); x.fill(); }); x.restore();
          x.textAlign = 'left'; x.fillStyle = '#1B212A'; x.font = '700 72px ' + F.SANS; x.fillText(sr.name + ' (' + sr.unit + ')', bx, H - 62); x.textAlign = 'right'; x.font = '500 46px ' + F.SANS; x.fillStyle = '#5A6472'; x.fillText('Source: ' + sr.src, bx + bw, H - 58);
        });
        const v0 = c.f.a + c.f.b * c.a, v1 = c.f.a + c.f.b * c.b, x0 = LX(c.a), x1 = LX(c.b), y0 = clamp(LY(v0), -.36, .40), y1 = clamp(LY(v1), -.36, .40), l = Math.hypot(x1 - x0, y1 - y0); ru.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); ru.rotation.z = Math.atan2(y1 - y0, x1 - x0); [rb, hl, tk].forEach(m => { m.scale.x = l + (m === hl ? 0 : .05); }); kn[0].position.set(x0, y0, .005); kn[1].position.set(x1, y1, .005);
        mt.show(sgn(c.dec, dp === 1 ? 1 : 2), sr.unit === 'million km²' ? 'M km²' : sr.unit, c.sure ? '#7CF0B0' : '#FFB27A', '± ' + c.err.toFixed(dp === 1 ? 1 : 2) + (c.sure ? '' : ' · could be zero'));
        clip.paint(q.claim + q.vote, (x, W, H) => { x.fillStyle = '#EFEADB'; x.fillRect(0, 0, W, H); const c2 = CLAIMS[q.claim], j = judge(q.claim); x.fillStyle = '#1B1A17'; x.textBaseline = 'top'; x.textAlign = 'left'; x.font = '600 34px ' + F.SANS; x.fillText(q.claim === 'none' ? 'NO CLAIM YET' : 'CLAIM TO CHECK', 40, 30); x.fillRect(40, 74, W - 80, 4); x.font = '700 62px Georgia,serif'; K0.wrapText(x, q.claim === 'none' ? 'Read the chart for yourself.' : c2.text, 40, 98, W - 80, 70, 4); if (j && q.vote !== 'none') { const ok = q.vote === j.kind; x.save(); x.translate(W * .66, H * .83); x.rotate(-.07); x.strokeStyle = x.fillStyle = ok ? '#1E7A3C' : '#B3261E'; x.lineWidth = 7; x.strokeRect(-250, -46, 500, 92); x.font = '700 52px ' + F.SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ok ? q.vote.toUpperCase() : 'LOOK AGAIN', 0, 4); x.restore(); } });
      };
    }, { focus: [0, 0, .2], radius: .95, frame: [[-.66, -.40, 0], [.66, .25, .36]], view: { theta: -PI / 2, phi: .80 } });
    G.draw(g, S, sc, { bg: BG }); const f = C.f, pt = y => dtP(chX(p, y), clamp(chY(p, f.a + f.b * y), -.1, 1.16), .012), A0 = pt(C.a), B0 = pt(C.b); S._chart = p; G.handle(g, S, A0, 'a'); G.handle(g, S, B0, 'b');
    G.labels(g, S, [{ at: A0, r: 12, text: 'from ' + C.a, side: 't', colour: '#FFE2A0' }, { at: B0, r: 12, text: 'to ' + C.b, side: 't', colour: '#FFE2A0' }], hdr(g)); const n = C.b - C.a + 1, u = s0.unit;
    K0.header(g, J && p.vote !== 'none' ? 'The claim is ' + J.kind + ': the long record says ' + sgn(J.real, dp) + ' ± ' + J.err.toFixed(dp) + ' ' + u + ' a decade' + (p.claim === 'pause' ? ', and 1998 was a hot spike to start from' : '') : !C.sure ? C.a + ' to ' + C.b + ': ' + sgn(C.dec, dp) + ' ± ' + C.err.toFixed(dp) + ' ' + u + ' a decade. The window is too short to tell' : C.a + ' to ' + C.b + ': ' + sgn(C.dec, dp) + ' ± ' + C.err.toFixed(dp) + ' ' + u + ' a decade, a real trend', n + ' years under the ruler · ' + (p.zoom > 1.5 ? 'axis stretched ' + p.zoom.toFixed(0) + '×: the line looks steeper, the slope in numbers is the same' : 'the whole range on the axis') + ' · drag either end of the ruler');
  }

  /* ---------- six recorders ---------- */
  const RP = i => [(i % 3 - 1) * .205, i < 3 ? .115 : -.055, i < 3 ? .085 : 0];
  function drawAgree(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, W = agree(wOpt(p)), F = window.A3.f6;
    const sc = G.scene(S, 'six', K => {
      const A = window.A3; K.lab({ w: 1.5, d: .85, room: .85 }); K.box([.68, .17, .085], 'wood', { at: [0, .125, .0425], m: { color: '#B58A5E' } });
      const R = WKEYS.map((k, i) => A.recorder(K, { at: RP(i), title: WIT[k].name, body: ['#E4E0D4', '#D3DCDD', '#DDE0D2'][i % 3] })); WKEYS.forEach((k, i) => { const q = RP(i); K.cable([[q[0] + .06, q[1] + .05, q[2] + .03], [q[0] + .09, q[1] + .10, q[2] + .012], [q[0] * .6 + .1, .26, .006], [.1, .33, .006]], '#22262D', { r: .0018 }); });
      const rl = A.yearRail(K, { at: [0, -.175, 0], len: .60, w: .034, y0: 1880, y1: 2024 }), win = K.box([1, .038, .003], 'glow', { at: [0, -.175, .0085], bevel: 0, m: { color: '#FFC44A', transparent: true, opacity: .45 }, cast: false }); const mt = K.meter('SAY “WARMING”', { at: [.355, -.10, 0], rot: [0, 0, -.35], w: .125, h: .075 });
      return s => {
        const q = s.p, w = agree(wOpt(q)); rl.mark(q.aa); const xa = rl.x(q.aa), xb = rl.x(Math.min(2024, q.aa + q.len)); win.scale.x = xb - xa; win.position.x = (xa + xb) / 2;
        w.rows.forEach((r, i) => { const d = WIT[r.k], rr = R[i]; let ypen = .5; const P = []; for (let y = d.from; y <= 2024; y++) P.push([y, witAt(r.k, y, q.bad)]); let lo = Math.min(...P.map(t => t[1])), hi = Math.max(...P.map(t => t[1])); const e = (hi - lo) * .08; lo -= e; hi += e; const up = v => (v - lo) / (hi - lo); ypen = up(P[P.length - 1][1]);
          rr.lamp(!r.on || r.none ? '#3A4048' : r.says > 0 ? '#FF6A3A' : r.says < 0 ? '#3F8CFF' : '#E8C547'); rr.pen(ypen);
          rr.paint([q.aa, q.len, q.bad === r.k, r.on].join(), (x, Wd, H) => { x.fillStyle = r.on ? '#FCF9EC' : '#8D8F8C'; x.fillRect(0, 0, Wd, H); x.strokeStyle = 'rgba(70,130,95,.28)'; x.lineWidth = 1.5; for (let i2 = 0; i2 <= 14; i2++) { x.beginPath(); x.moveTo(i2 / 14 * Wd, 0); x.lineTo(i2 / 14 * Wd, H); x.stroke(); } for (let i2 = 0; i2 <= 8; i2++) { x.beginPath(); x.moveTo(0, i2 / 8 * H); x.lineTo(Wd, i2 / 8 * H); x.stroke(); }
            if (!r.on) { x.fillStyle = '#2B2F33'; x.font = '700 60px ' + F.SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('switched off', Wd / 2, H / 2); return; } const X = y => (y - 1880) / 144 * Wd, Y = v => H * (1 - up(v)); if (!r.none) { x.fillStyle = 'rgba(255,190,50,.25)'; x.fillRect(X(r.a), 0, X(r.b) - X(r.a), H); } if (d.from > 1900) { x.fillStyle = 'rgba(60,70,80,.55)'; x.font = '500 50px ' + F.SANS; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText('starts ' + d.from, 16, H * .5); }
            x.strokeStyle = '#2436A8'; x.lineWidth = 7; x.lineJoin = 'round'; x.beginPath(); P.forEach((t, j) => j ? x.lineTo(X(t[0]), Y(t[1])) : x.moveTo(X(t[0]), Y(t[1]))); x.stroke(); if (!r.none) { x.strokeStyle = '#D8261C'; x.lineWidth = 11; x.beginPath(); x.moveTo(X(r.a), Y(r.f.a + r.f.b * r.a)); x.lineTo(X(r.b), Y(r.f.a + r.f.b * r.b)); x.stroke(); }
            x.fillStyle = '#20262E'; x.font = '600 52px ' + F.SANS; x.textAlign = 'left'; x.textBaseline = 'top'; x.fillText(d.unit, 14, 10); });
        }); mt.show(w.warm + ' of ' + w.n, '', w.warm === w.n ? '#FFB27A' : '#FFE08A');
      };
    }, { focus: [0, 0, .1], radius: .55, frame: [[-.335, -.17, 0], [.40, .12, .185]], view: { theta: -PI / 2, phi: .55 } });
    G.draw(g, S, sc, { bg: BG }); S._rail = [[-.30, -.175, .026], [.30, -.175, .026], 1880, 2024]; G.handle(g, S, [(p.aa - 1880) / 144 * .60 - .30, -.175, .026], 'aa'); const odd = Math.round(1 / W.luck), bad = p.bad !== 'none' && p['w_' + p.bad];
    G.labels(g, S, [{ at: [(p.aa - 1880) / 144 * .60 - .30, -.175, .026], r: 12, text: p.aa + ' to ' + Math.min(2024, p.aa + p.len), side: 'b', colour: '#FFE2A0' }], hdr(g));
    K0.header(g, W.n < 1 ? 'Every recorder is off or has no data in these years' : bad ? 'One instrument is broken: ' + W.warm + ' of ' + W.n + ' still show warming, so the answer stands' : W.warm === W.n && W.n > 1 ? 'All ' + W.n + ' show warming. Luck alone would do that once in ' + odd + ' tries' : W.warm + ' of ' + W.n + ' point to warming in these years', 'different tools, different people, different mistakes · red line: each trend · lamp: orange warming, blue cooling, yellow too close to call');
  }

  const DRAW = { icecore: drawIce, rings: drawRings, thermo: drawThermo, sealevel: drawSea, melt: drawMelt, keeling: drawKeeling, cause: drawCause, graphs: drawGraphs, agree: drawAgree };
  function drawStage(S, g) { DRAW[S.p.setup](S, g); }
  /* the gold rings: every one solves for its own number along the line it slides on */
  function along(S, e, A, B, a, b) { const G = window.GL3, P = G.at(S, A), Q = G.at(S, B), dx = Q.x - P.x, dy = Q.y - P.y; return clamp(a + (b - a) * ((e.x - P.x) * dx + (e.y - P.y) * dy) / (dx * dx + dy * dy || 1), Math.min(a, b), Math.max(a, b)); }
  function onDrag(S, e) {
    const p = S.p;
    if (e.id === 'drill') { const C = CORES[p.core]; p.depth = Math.max(10, Math.round(along(S, e, [IC.hx, -.02, 0], [IC.hx, -.02, -C.max / C.H * IC.H], 0, C.max) / 10) * 10); }
    if (e.id === 'scope') { const [ox, L0] = S._rx, x = along(S, e, [ox - L0 / 2, 0, .10], [ox + L0 / 2, 0, .10], -L0 / 2, L0 / 2) * 1000; if (p.archive === 'tree') { const E = rings({ site: p.site, trees: p.trees }).edge; let i = E.findIndex(r => r >= x); if (i < 0) i = E.length - 1; p.ry = TREE.y0 + Math.max(1, i); } else p.cy = clamp(Math.round(2024 - (x / 1000 + CL / 2) / .012 + .5), CY0, 2024); }
    if ((e.id === 'ty' || e.id === 'sy' || e.id === 'aa') && S._rail) { const r = S._rail; p[e.id] = Math.round(along(S, e, r[0], r[1], r[2], r[3])); if (e.id === 'aa') p.aa = Math.min(2014, p.aa); }
    if (e.id === 'lamp') { const z = tankLevel(p, 'sea', S.K.ice, S.K.T) + .012; p.dist = Math.round(along(S, e, [X0L, -.03, z + .08], [X0L, -.03, z + .24], .08, .24) * 100) / 100; }
    if (e.id === 'intake') p.h = Math.round(along(S, e, [-.98, .66, 2 * KU], [-.98, .66, 40 * KU], 2, 40));
    if (e.id === 'z') p.z = Math.round(along(S, e, S._mast[0], S._mast[1], 0, 30) * 2) / 2;
    if (e.id === 'a' || e.id === 'b') { const s = SERIES[p.series], y = Math.round(along(S, e, dtP(chX(p, s.y0), .5, 0), dtP(chX(p, s.y1), .5, 0), s.y0, s.y1)); if (e.id === 'a') p.a = Math.min(y, p.b - 2); else p.b = Math.max(y, p.a + 2); }
  }
  const X0L = -.13;

  /* ============================================================
     PLOTS
     ============================================================ */
  const f0 = v => v.toFixed(0), f1 = v => v.toFixed(1), f2 = v => v.toFixed(2);
  const years = (a, b, f, d) => { const P = []; for (let y = a; y <= b + 1e-9; y += d || 1) P.push([y, f(y)]); return P; };
  const VSC = {}; const vsN = w => VSC[w] || (VSC[w] = [1, 2, 3, 5, 8, 12, 20, 32, 50, 80, 130, 200, 400].map(n => [Math.log10(n), network({ where: w, n }).rms]));
  const MC = {}; const meltEnd = m => { const k = [m, 0].join(); if (MC[k] != null) return MC[k]; const o = { mice: m, T0: 8, salt: 35 }; return (MC[k] = [(tankLevel(o, 'sea', 0, 8) - tankLevel(o, 'sea', m / 1000, 8)) * 1000, (tankLevel(o, 'land', 0, 8) - tankLevel(o, 'land', m / 1000, 8)) * 1000]); };
  function plot1(S, g) {
    const p = S.p, K = kit(), T = g.theme, H = (k, o) => g.Plot(Object.assign({ pad: { t: k.t }, xfmt: f0, yfmt: f0 }, o)).frame(), cur = (P, x) => P.vline(x, g.alpha(T['text-2'], .6), [2, 3]);
    if (p.setup === 'icecore') {
      const R = iceRead(p); if (p.core === 'domec') { const k = K.plotKey(g, [{ c: '#59D8A1', label: 'CO₂ in the bubbles' }, { c: '#FFD36B', label: 'your sample', dot: true }, { c: '#FF7A6B', label: 'air today, 425 ppm', dash: [4, 3] }]), P = H(k, { xmin: -800, xmax: 0, ymin: 160, ymax: 440, xlabel: 'thousands of years before now', ylabel: 'CO₂ (ppm)' }); P.clip(() => { P.hline(424.6, '#FF7A6B', [4, 3]); P.line(years(0, 800, a => co2Ice(a), 1).map(q => [-q[0], q[1]]), '#59D8A1', 1.6); P.dot(-R.ka, R.co2, 5, '#FFD36B', '#05080F'); }); k.draw(P); return; }
      const k = K.plotKey(g, [{ c: '#59D8A1', label: 'Law Dome ice' }, { c: '#7CC8FF', label: 'measured in the air, Mauna Loa' }, { c: '#FFD36B', label: 'your sample', dot: true }]), P = H(k, { xmin: 0, xmax: 2024, ymin: 260, ymax: 430, xlabel: 'year', ylabel: 'CO₂ (ppm)' }); P.clip(() => { P.line(LDCO2, '#59D8A1', 2); P.line(ML.map((v, i) => [ML0 + i, v]), '#7CC8FF', 2); P.dot(R.year, R.co2, 5, '#FFD36B', '#05080F'); }); k.draw(P); return;
    }
    if (p.setup === 'rings') {
      if (p.archive === 'coral') { const k = K.plotKey(g, [{ c: '#FF9F7A', label: 'sea temperature read from the coral' }, { c: '#8FA0C0', label: 'thermometer at the reef', dash: [4, 3] }]), P = H(k, { xmin: 1980, xmax: 2024, ymin: 26.4, ymax: 28.6, xlabel: 'year', ylabel: '°C', yfmt: f1 }); P.clip(() => { P.line(years(1980, 2024, coralSST), '#8FA0C0', 1.5, [4, 3]); P.line(years(1980, 2024, y => isoT(coralIso(y))), '#FF9F7A', 2); P.dot(p.cy, isoT(coralIso(p.cy)), 5, '#FFD36B', '#05080F'); }); k.draw(P); return; }
      const Q = rings(p), k = K.plotKey(g, [{ c: '#FFB27A', label: 'summers read from ' + p.trees + (p.trees > 1 ? ' trees' : ' tree') }, { c: '#8FA0C0', label: 'true summers', dash: [4, 3] }]), P = H(k, { xmin: 1780, xmax: 2024, ymin: -3, ymax: 3, xlabel: 'year', ylabel: '°C against 1951–1980' }); P.clip(() => { P.hline(0, g.alpha(T['text-3'], .5)); P.line(Q.rows.map(r => [r.y, r.rec]), '#FFB27A', 1.6); P.line(Q.rows.map(r => [r.y, r.T]), '#8FA0C0', 1.4, [4, 3]); cur(P, p.ry); }); k.draw(P); return;
    }
    if (p.setup === 'thermo') { const N = network({ where: p.where, n: p.nst }), k = K.plotKey(g, [{ c: '#FFB27A', label: 'mean of your stations' }, { c: '#E8EEF8', label: 'whole Earth (measured)' }]), P = H(k, { xmin: 1880, xmax: 2024, ymin: -1.2, ymax: 2.2, xlabel: 'year', ylabel: '°C against 1951–1980', yfmt: f1 }); P.clip(() => { P.hline(0, g.alpha(T['text-3'], .5)); P.line(N.rows.map(r => [r.y, r.est]), '#FFB27A', 1.6); P.line(N.rows.map(r => [r.y, r.G]), '#E8EEF8', 2); cur(P, p.ty); }); k.draw(P); return; }
    if (p.setup === 'sealevel') { const R = gaugeRun(p.port, p.avg), v = R.rows.map(q => q[1]), lo = Math.min(...v, -.05), hi = Math.max(...v, .3), k = K.plotKey(g, [{ c: '#7CC8FF', label: AVG[p.avg].name + ' of readings, every year', dot: true }, { c: '#FF7A6B', label: 'trend' }]), P = H(k, { xmin: 1900, xmax: 2024, ymin: lo - .05, ymax: hi + .05, xlabel: 'year', ylabel: 'level (m, 1900 = 0)', yfmt: hi - lo > 3 ? f0 : f1 }); P.clip(() => { R.rows.forEach(q => P.dot(q[0], q[1], 2.4, '#7CC8FF')); P.line([[1900, R.f.a + R.f.b * 1900], [2024, R.f.a + R.f.b * 2024]], '#FF7A6B', 2); cur(P, p.sy); }); k.draw(P); return; }
    if (p.setup === 'melt') { const hi = Math.max(2, meltEnd(p.mice)[1] * 1.12), k = K.plotKey(g, [{ c: '#FFB27A', label: 'land ice' }, { c: '#7CC8FF', label: 'floating ice' }]), P = H(k, { xmin: 0, xmax: 120, ymin: -1, ymax: hi, xlabel: 'minutes', ylabel: 'rise of the water (mm)' }); P.clip(() => { P.hline(0, g.alpha(T['text-3'], .5)); P.line(S.rows.map(r => [r[0], r[2]]), '#FFB27A', 2.2); P.line(S.rows.map(r => [r[0], r[1]]), '#7CC8FF', 2.2); }); k.draw(P); return; }
    if (p.setup === 'keeling') { const k = K.plotKey(g, [{ c: '#59D8A1', label: 'monthly CO₂, ' + OBS[p.st].name.split(',')[0] }, { c: '#FF7A6B', label: 'yearly mean' }]), P = H(k, { xmin: 1958, xmax: 2025, ymin: 305, ymax: 435, xlabel: 'year', ylabel: 'CO₂ (ppm)' }); P.clip(() => { P.line(years(1959.5, 2024.4, y => co2Air(p.st, y), 1 / 12), '#59D8A1', 1.2); P.line(years(1959.5, 2024.4, y => co2Air(p.st, y) - season(OBS[p.st], (y % 1) * 12), .5), '#FF7A6B', 1.6); cur(P, p.ky + .5); }); k.draw(P); return; }
    if (p.setup === 'cause') { const V = verdict(p), k = K.plotKey(g, [{ c: '#E8EEF8', label: 'measured ± 2 s.e.', dot: true }, { c: '#FFD36B', label: 'your mix' }]), P = H(k, { xmin: -1, xmax: .6, ymin: 0, ymax: 32, xlabel: 'trend (°C a decade)', ylabel: 'height (km)', xfmt: f1 }); P.clip(() => { P.vline(0, g.alpha(T['text-3'], .6)); P.line(years(0, 32, z => z, 1).map(q => [mixAt(p, q[0]), q[0]]), '#FFD36B', 2.2); V.rows.forEach(r => { P.line([[r.q - 2 * r.s, r.z], [r.q + 2 * r.s, r.z]], '#E8EEF8', 1.4); P.dot(r.q, r.z, 4, r.q > 0 ? '#E0482E' : '#4C8BE6', '#05080F'); }); P.hline(p.z, g.alpha(T['text-2'], .5), [2, 3]); }); k.draw(P); return; }
    if (p.setup === 'graphs') { const C = chart(p), s = C.s, P0 = seriesOf(p.series, s.y0, s.y1), k = K.plotKey(g, [{ c: '#7CC8FF', label: 'all the data, plain axis' }, { c: '#FF7A6B', label: 'your window' }]), P = H(k, { xmin: s.y0, xmax: s.y1, ymin: s.lo, ymax: s.hi, xlabel: 'year', ylabel: s.unit, yfmt: s.hi - s.lo < 4 ? f1 : f0 }); P.clip(() => { P.line(P0, '#7CC8FF', 1.6); P.line([[C.a, C.f.a + C.f.b * C.a], [C.b, C.f.a + C.f.b * C.b]], '#FF7A6B', 3); }); k.draw(P); return; }
    const W = agree(wOpt(p)), k = K.plotKey(g, [{ c: '#FFB27A', label: 'trend ÷ its error, + means warming' }, { c: '#8FA0C0', label: 'needs 2 to be sure', dash: [4, 3] }]), P = H(k, { xmin: -.5, xmax: 5.5, ymin: -10, ymax: 28, ylabel: 'trend ÷ error', xticks: [0, 1, 2, 3, 4, 5], xfmt: v => ['air', 'ocean', 'sea level', 'sea ice', 'glaciers', 'blossom'][Math.round(v)] || '' });
    P.clip(() => { P.hline(0, g.alpha(T['text-3'], .8)); P.hline(2, '#8FA0C0', [4, 3]); P.hline(-2, '#8FA0C0', [4, 3]); W.rows.forEach((r, i) => { if (r.on && !r.none) P.area([[i - .3, r.z], [i + .3, r.z]], 0, g.alpha(r.says > 0 ? '#FF7A45' : r.says < 0 ? '#5F9BFF' : '#E8C547', .85)); }); }); k.draw(P);
  }
  function plot2(S, g) {
    const p = S.p, K = kit(), T = g.theme, H = (k, o) => g.Plot(Object.assign({ pad: { t: k.t }, xfmt: f0, yfmt: f0 }, o)).frame(), cur = (P, x) => P.vline(x, g.alpha(T['text-2'], .6), [2, 3]);
    if (p.setup === 'icecore') {
      const k = K.plotKey(g, [{ c: '#59D8A1', label: 'CO₂' }, { c: '#FF9F7A', label: 'Antarctic temperature' }], 'end of an ice age, 240,000 years ago'), P = H(k, { xmin: -254, xmax: -230, ymin: 0, ymax: 1.05, xlabel: 'thousands of years before now', ylabel: 'scaled 0 to 1', yfmt: f1 }), n = (v, a, b) => (v - a) / (b - a); P.clip(() => { P.line(years(229, 255, a => n(tIce(a), -8, 2.4), .25).map(q => [-q[0], q[1]]), '#FF9F7A', 2.2); P.line(years(229, 255, a => n(co2Ice(a), 190, 281), .25).map(q => [-q[0], q[1]]), '#59D8A1', 2.2); P.vline(-iceRead(p).ka, g.alpha(T['text-2'], .6), [2, 3]); }); P.tag(-253.5, .93, 'CO₂ follows by ' + thou(lagOf(228, 252).lag / 100 * 100) + ' years, then adds warming', T['text-2'], 'left'); k.draw(P); return;
    }
    if (p.setup === 'rings') {
      if (p.archive === 'coral') { const k = K.plotKey(g, [{ c: '#FF9F7A', label: 'each year', dot: true }]), P = H(k, { xmin: 26.4, xmax: 28.6, ymin: -5.3, ymax: -4.7, xlabel: 'sea temperature (°C)', ylabel: 'δ¹⁸O (‰)', xfmt: f1, yfmt: f1 }); P.clip(() => { P.line([[26.4, -4.78], [28.6, -5.22]], g.alpha('#FF9F7A', .5), 1.5); for (let y = 1980; y <= 2024; y++) P.dot(coralSST(y), coralIso(y), y === p.cy ? 6 : 3, y === p.cy ? '#FFD36B' : '#FF9F7A'); }); k.draw(P); return; }
      const k = K.plotKey(g, [{ c: '#FFB27A', label: 'cold tree line' }, { c: '#7CC8FF', label: 'dry valley' }, { c: '#FFD36B', label: 'yours', dot: true }]), P = H(k, { xmin: 0, xmax: 30, ymin: -.2, ymax: 1, xlabel: 'trees averaged', ylabel: 'match with the true summers, r', yfmt: f1 }); P.clip(() => { ['cold', 'dry'].forEach((s, i) => P.line([1, 2, 3, 5, 8, 12, 20, 30].map(n => [n, rings({ site: s, trees: n }).r]), ['#FFB27A', '#7CC8FF'][i], 2)); P.dot(p.trees, rings(p).r, 5, '#FFD36B', '#05080F'); }); k.draw(P); return;
    }
    if (p.setup === 'thermo') {
      if (p.nst > 0 && p.ty >= 1979 && p.show2 === 'ice') { const k = K.plotKey(g, [{ c: '#DDF1FB', label: 'September ice, every year' }, { c: '#FF7A6B', label: 'trend' }]), f = fit(SI.map((v, i) => [SI0 + i, v])), P = H(k, { xmin: 1979, xmax: 2024, ymin: 0, ymax: 9, xlabel: 'year', ylabel: 'million km²' }); P.clip(() => { P.line(SI.map((v, i) => [SI0 + i, v]), '#DDF1FB', 2); P.line([[1979, f.a + f.b * 1979], [2024, f.a + f.b * 2024]], '#FF7A6B', 1.8); cur(P, p.ty); }); k.draw(P); return; }
      const k = K.plotKey(g, [{ c: '#59D8A1', label: 'spread evenly' }, { c: '#FFB27A', label: 'on land only' }, { c: '#C79BFF', label: 'northern lands' }, { c: '#FFD36B', label: 'yours', dot: true }]), P = H(k, { xmin: 0, xmax: 2.6, ymin: 0, ymax: .55, xlabel: 'number of stations', ylabel: 'typical error (°C)', xticks: [0, 1, 2], xfmt: v => String(Math.round(Math.pow(10, v))), yfmt: f1 }); P.clip(() => { P.line(vsN('even'), '#59D8A1', 2); P.line(vsN('land'), '#FFB27A', 2); P.line(vsN('rich'), '#C79BFF', 2); P.dot(Math.log10(p.nst), network({ where: p.where, n: p.nst }).rms, 5, '#FFD36B', '#05080F'); }); k.draw(P); return;
    }
    if (p.setup === 'sealevel') { const k = K.plotKey(g, Object.keys(PORTS).map((q, i) => ({ c: ['#7CC8FF', '#FFB27A', '#C79BFF', '#59D8A1'][i], label: PORTS[q].name.split(',')[0] })).concat([{ c: '#E8EEF8', label: 'the ocean itself', dash: [4, 3] }])), P = H(k, { xmin: 1900, xmax: 2024, ymin: -1.7, ymax: .9, xlabel: 'year', ylabel: 'level against the land (m)', yfmt: f1 }); P.clip(() => { Object.keys(PORTS).forEach((q, i) => P.line(gaugeRun(q, 'year').rows, ['#7CC8FF', '#FFB27A', '#C79BFF', '#59D8A1'][i], q === p.port ? 3 : 1.4)); P.line(years(1900, 2024, y => (slAt(y) - 45) / 1000), '#E8EEF8', 1.6, [4, 3]); cur(P, p.sy); }); k.draw(P); return; }
    if (p.setup === 'melt') { const M = []; for (let m = 100; m <= 1200; m += 100) M.push(m); const k = K.plotKey(g, [{ c: '#FFB27A', label: 'land ice, all melted' }, { c: '#7CC8FF', label: 'floating ice, all melted' }, { c: '#FFD36B', label: 'yours', dot: true }]), P = H(k, { xmin: 0, xmax: 1200, ymin: -1, ymax: 24, xlabel: 'ice (g)', ylabel: 'final rise (mm)' }); P.clip(() => { P.line([[0, 0]].concat(M.map(m => [m, meltEnd(m)[1]])), '#FFB27A', 2); P.line([[0, 0]].concat(M.map(m => [m, meltEnd(m)[0]])), '#7CC8FF', 2); P.dot(p.mice, meltEnd(p.mice)[1], 5, '#FFD36B', '#05080F'); }); k.draw(P); return; }
    if (p.setup === 'keeling') { const k = K.plotKey(g, [{ c: '#FFB27A', label: 'Barrow' }, { c: '#59D8A1', label: 'Mauna Loa' }, { c: '#7CC8FF', label: 'South Pole' }], 'one year’s breath, trend removed'), P = H(k, { xmin: 0, xmax: 12, ymin: -11, ymax: 9, xlabel: 'month', ylabel: 'ppm from the yearly mean' }); P.clip(() => { P.hline(0, g.alpha(T['text-3'], .5)); ['barrow', 'maunaloa', 'southpole'].forEach((s, i) => P.line(years(0, 12, m => season(OBS[s], m), .1), ['#FFB27A', '#59D8A1', '#7CC8FF'][i], s === p.st ? 3 : 1.4)); }); k.draw(P); return; }
    if (p.setup === 'cause') { const R = RIVAL[p.rival], Q = rival(p.rival), xs = Q.P.map(q => q[0]), lo = Math.min(...xs), hi = Math.max(...xs), e = (hi - lo) * .06, k = K.plotKey(g, [{ c: '#FF9F7A', label: 'one dot a year, 1959–2024', dot: true }], 'r = ' + Q.f.r.toFixed(2)), P = H(k, { xmin: lo - e, xmax: hi + e, ymin: -.4, ymax: 1.4, xlabel: R.name + ' (' + R.unit + ')', ylabel: 'global temperature (°C)', xfmt: hi - lo < 3 ? f1 : f0, yfmt: f1 }); P.clip(() => { P.line([[lo, Q.f.a + Q.f.b * lo], [hi, Q.f.a + Q.f.b * hi]], g.alpha('#FF9F7A', .55), 1.6); Q.P.forEach(q => P.dot(q[0], q[1], 3, '#FF9F7A')); }); P.tag(lo, 1.28, R.why, T['text-2'], 'left'); k.draw(P); return; }
    if (p.setup === 'graphs') { const C = chart(p), s = C.s, pts = []; for (let L0 = 5; L0 <= Math.min(60, s.y1 - s.y0); L0++) { const f = fit(seriesOf(p.series, s.y1 - L0, s.y1)); pts.push([L0, f.b * 10, 20 * f.se]); } const up = Math.max(...pts.filter(q => q[0] > 7).map(q => Math.abs(q[1]) + q[2])), k = K.plotKey(g, [{ c: '#FFD36B', label: 'trend per decade, for windows ending in ' + s.y1 }, { c: '#7A6A3A', label: '± 2 s.e.', box: true }]), P = H(k, { xmin: 5, xmax: Math.min(60, s.y1 - s.y0), ymin: Math.min(-up * .5, -Math.sign(C.best) * -up * (C.best < 0 ? 1 : 0)), ymax: C.best < 0 ? up * .5 : up, xlabel: 'length of the window (years)', ylabel: s.unit + ' a decade', yfmt: up < 3 ? f1 : f0 }); P.clip(() => { P.hline(0, g.alpha(T['text-3'], .8)); P.line(pts.map(q => [q[0], q[1] + q[2]]), g.alpha('#FFD36B', .45), 1.2); P.line(pts.map(q => [q[0], q[1] - q[2]]), g.alpha('#FFD36B', .45), 1.2); P.line(pts.map(q => [q[0], q[1]]), '#FFD36B', 2.2); P.vline(C.b - C.a, g.alpha(T['text-2'], .6), [2, 3]); }); k.draw(P); return; }
    const k = K.plotKey(g, [{ c: '#FFB27A', label: 'chance that luck alone makes all n agree: (½)ⁿ' }, { c: '#FFD36B', label: 'yours', dot: true }]), W = agree(wOpt(p)), P = H(k, { xmin: 0, xmax: 10, ymin: 0, ymax: 1, xlabel: 'independent instruments, n', ylabel: 'chance', yfmt: f1 }); P.clip(() => { P.line(years(0, 10, n => Math.pow(.5, n), .25), '#FFB27A', 2); P.dot(W.n, W.luck, 5, '#FFD36B', '#05080F'); }); k.draw(P);
  }

  /* ============================================================
     READOUTS, EQUATION
     ============================================================ */
  const cap = s => s[0].toUpperCase() + s.slice(1);
  function readouts(S) {
    const p = S.p;
    if (p.setup === 'icecore') { const R = iceRead(p); return [{ label: 'CO₂ in the bubbles', value: R.co2.toFixed(1), unit: 'ppm', flag: 'accent', hint: '± ' + R.se.toFixed(1) }, { label: 'Depth', value: thou(R.z), unit: 'm' }, { label: 'Age of the air', value: p.core === 'domec' ? thou(R.ka * 1000) : f0(2024 - R.year), unit: 'years' }, { label: 'Years in one metre', value: R.perM < 10 ? R.perM.toFixed(1) : f0(R.perM) }, p.core === 'domec' ? { label: 'Antarctica then', value: sgn(R.T, 1), unit: '°C', hint: 'against today, from heavy hydrogen in the ice' } : { label: 'Air today is higher by', value: f0(424.6 - R.co2), unit: 'ppm' }, { label: 'Push on the climate against today’s air', value: coreForcing(R.co2, 424.6).toFixed(2), unit: 'W/m²', hint: '5.35 ln(C/424.6)' }]; }
    if (p.setup === 'rings') { if (p.archive === 'coral') return [{ label: 'Year', value: p.cy, flag: 'accent' }, { label: 'δ¹⁸O', value: coralIso(p.cy).toFixed(2), unit: '‰' }, { label: 'Sea temperature', value: isoT(coralIso(p.cy)).toFixed(2), unit: '°C' }, { label: 'Thermometer says', value: coralSST(p.cy).toFixed(2), unit: '°C' }, { label: 'Growth', value: '12', unit: 'mm/year' }]; const Q = rings(p), r = Q.rows[clamp(p.ry, 1781, 2024) - TREE.y0]; return [{ label: 'Year', value: p.ry, flag: 'accent' }, { label: 'This ring', value: ringW(p.site, 0, p.ry).toFixed(2), unit: 'mm' }, { label: 'Against normal, ' + p.trees + (p.trees > 1 ? ' trees' : ' tree'), value: (r.idx * 100).toFixed(0), unit: '%' }, { label: 'Summer it implies', value: sgn(r.rec, 2), unit: '°C' }, { label: 'True summer', value: sgn(r.T, 2), unit: '°C' }, { label: 'Match, all years', value: 'r = ' + Q.r.toFixed(2) }]; }
    if (p.setup === 'thermo') { const N = network({ where: p.where, n: p.nst }), r = N.rows[p.ty - GT0]; return [{ label: 'Your stations', value: sgn(r.est, 2), unit: '°C', flag: 'accent' }, { label: 'Whole Earth', value: sgn(r.G, 2), unit: '°C' }, { label: 'Your error, this year', value: sgn(r.est - r.G, 2), unit: '°C' }, { label: 'Typical error, 145 years', value: N.rms.toFixed(2), unit: '°C' }, { label: 'September sea ice', value: p.ty >= 1979 ? iceAt(p.ty).toFixed(2) : '—', unit: 'M km²' }, { label: 'Ice trend 1979–2024', value: sgn(fit(SI.map((v, i) => [i, v])).b * 10, 2), unit: 'M km²/decade' }]; }
    if (p.setup === 'sealevel') { const R = gaugeRun(p.port, p.avg); return [{ label: 'Trend at this gauge', value: sgn(R.f.b * 1000, 2), unit: 'mm/year', flag: 'accent', hint: '± ' + (R.f.se * 2000).toFixed(2) }, { label: 'The land moves', value: sgn(-PORTS[p.port].land, 1), unit: 'mm/year', hint: '+ is up' }, { label: 'So the ocean rose', value: sgn(R.f.b * 1000 - PORTS[p.port].land, 1), unit: 'mm/year' }, { label: p.sy + ', mean of ' + AVG[p.avg].name, value: sgn(gauge(p.port, p.avg, p.sy) * 1000, 0), unit: 'mm' }, { label: 'Tide range here', value: ((PORTS[p.port].m2 + PORTS[p.port].k1) * 2).toFixed(2), unit: 'm' }, { label: 'Ocean, 1993–2023', value: ((slAt(2023) - slAt(1993)) / 30).toFixed(1), unit: 'mm/year' }]; }
    if (p.setup === 'melt') return [{ label: 'Land ice: rise', value: sgn(tankD(S, 'land'), 2), unit: 'mm', flag: 'accent' }, { label: 'Floating ice: rise', value: sgn(tankD(S, 'sea'), 2), unit: 'mm' }, { label: 'Ice left', value: f0(S.K.ice * 1000), unit: 'g' }, { label: 'Water', value: S.K.T.toFixed(1), unit: '°C' }, { label: 'Greenland, if it all melted', value: '7.4', unit: 'm of sea' }, { label: 'Ice under water while floating', value: (917 / rhoW(p.T0, p.salt) * 100).toFixed(0), unit: '%' }];
    if (p.setup === 'keeling') { const H = hourOf(p, Math.round(p.h) + 3), O = OBS[p.st]; return [{ label: 'Yearly mean, ' + p.ky, value: (mlAt(p.ky + .5) + O.off * clamp((p.ky + .5 - 1950) / 70, .3, 1.1)).toFixed(1), unit: 'ppm', flag: 'accent' }, { label: 'Growth then', value: growth(p.ky).toFixed(2), unit: 'ppm/year' }, { label: 'Season, top to bottom', value: seasonSpan(p.st).toFixed(1), unit: 'ppm' }, { label: 'Scatter in this hour', value: '± ' + H.sd.toFixed(2), unit: 'ppm', flag: H.sd < .3 ? 'ok' : 'warn' }, { label: 'Local CO₂ added', value: H.extra.toFixed(1), unit: 'ppm' }, { label: 'Since 1959', value: '+' + (mlAt(p.ky + .5) - 315.98).toFixed(0), unit: 'ppm' }]; }
    if (p.setup === 'cause') { const V = verdict(p), n = LEV.reduce((a, b) => Math.abs(b - p.z) < Math.abs(a - p.z) ? b : a); return [{ label: 'Heights your causes fit', value: V.ok + ' of 10', flag: V.ok === 10 ? 'ok' : 'accent' }, { label: 'Average miss', value: Math.sqrt(V.chi).toFixed(1), unit: 's.e.', hint: '1 is as good as the data allow' }, { label: 'Measured near ' + n + ' km', value: sgn(OBSZ[n][0], 2), unit: '°C/decade' }, { label: 'Your causes there', value: sgn(mixAt(p, n), 2), unit: '°C/decade' }, { label: 'Balloon', value: balD(p.z).toFixed(1), unit: 'm wide', hint: (pres(p.z) / 100).toFixed(0) + ' hPa outside' }, { label: 'Match with ' + RIVAL[p.rival].name, value: 'r = ' + rival(p.rival).f.r.toFixed(2) }]; }
    if (p.setup === 'graphs') { const C = chart(p), d = p.series === 'temp' || p.series === 'ice' ? 2 : 1, J = judge(p.claim); return [{ label: 'Slope, ' + C.a + '–' + C.b, value: sgn(C.dec, d), unit: C.s.unit + '/decade', flag: 'accent' }, { label: 'Its error (2 s.e.)', value: '± ' + C.err.toFixed(d) }, { label: 'Can you tell it from zero?', value: C.sure ? 'yes' : 'no', flag: C.sure ? 'ok' : 'warn' }, { label: 'Best long record, ' + BEST[p.series][0] + '–' + BEST[p.series][1], value: sgn(C.best, d), unit: C.s.unit + '/decade' }, { label: 'Axis stretched', value: p.zoom.toFixed(1), unit: '×' }].concat(J ? [{ label: 'The claim says', value: sgn(J.says, J.says % 1 ? 1 : 0), unit: 'a decade' }] : []); }
    const W = agree(wOpt(p)); return [{ label: 'Point to warming', value: W.warm + ' of ' + W.n, flag: 'accent' }, { label: 'Sure on their own', value: W.sure + ' of ' + W.n }, { label: 'Chance by luck', value: W.luck < .1 ? (W.luck * 100).toFixed(1) + ' %' : (W.luck * 100).toFixed(0) + ' %' }].concat(W.rows.filter(r => r.on && !r.none).slice(0, 6).map(r => ({ label: WIT[r.k].name, value: sgn(r.f.b * 10, r.k === 'air' || r.k === 'ice' ? 2 : 1), unit: WIT[r.k].unit.replace('April', 'days') + '/decade' })));
  }
  const seasonSpan = st => { let a = 1e9, b = -1e9; for (let m = 0; m < 12; m += .1) { const v = season(OBS[st], m); a = Math.min(a, v); b = Math.max(b, v); } return b - a; };
  function equation(S) {
    const p = S.p, E = L.E, eq = ' ' + E.op('=') + ' ';
    if (p.setup === 'icecore') { const R = iceRead(p); return 'ice that fell as snow ' + E.n(p.core === 'domec' ? thou(R.ka * 1000) : f0(2024 - R.year), 'years') + ' ago;  CO₂' + eq + 'mean of ' + E.n(p.n) + ' pieces' + eq + E.n(R.co2.toFixed(1) + ' ± ' + R.se.toFixed(1), 'ppm') + ',  error' + eq + E.frac('3 ppm', '√' + p.n); }
    if (p.setup === 'rings') return p.archive === 'coral' ? E.v('T') + eq + '27 − ' + E.frac('δ¹⁸O + 4.9', '0.20') + eq + E.n(isoT(coralIso(p.cy)).toFixed(1), '°C') : 'index' + eq + E.frac('this ring', 'normal ring at that age') + eq + E.frac(E.n(ringW(p.site, 0, p.ry).toFixed(2), 'mm'), E.n(ringG(p.ry - TREE.y0).toFixed(2), 'mm')) + eq + E.n(ringIndex(p.site, 0, p.ry).toFixed(2));
    if (p.setup === 'thermo') { const r = network({ where: p.where, n: p.nst }).rows[p.ty - GT0]; return 'mean' + eq + E.frac('Δ' + E.v('T') + E.sub('1') + ' + Δ' + E.v('T') + E.sub('2') + ' + … + Δ' + E.v('T') + E.sub(p.nst), p.nst) + eq + E.n(sgn(r.est, 2), '°C') + ';  whole Earth ' + E.n(sgn(r.G, 2), '°C'); }
    if (p.setup === 'sealevel') { const b = gaugeRun(p.port, p.avg).f.b * 1000; return 'gauge' + eq + 'ocean rise − land rise:  ' + E.n(sgn(b, 1)) + eq + E.n(sgn(b - PORTS[p.port].land, 1)) + ' − (' + E.n(sgn(-PORTS[p.port].land, 1)) + ') mm a year'; }
    if (p.setup === 'melt') return 'rise from land ice' + eq + E.frac(E.v('m') + E.sub('ice'), 'ρ' + E.v('A')) + ' ≈ ' + E.frac(E.n((p.mice / 1000).toFixed(2), 'kg'), '1000 × 0.0515 m²') + ' ≈ ' + E.n(meltEnd(p.mice)[1].toFixed(1), 'mm') + ';  floating ice already pushes aside its own weight of water';
    if (p.setup === 'keeling') return 'CO₂(' + E.v('t') + ')' + eq + 'yearly mean ' + E.n(mlAt(p.ky + .5).toFixed(1)) + ' + season (± ' + E.n((seasonSpan(p.st) / 2).toFixed(1)) + ') ppm;  growth' + eq + E.n(growth(p.ky).toFixed(2), 'ppm a year');
    if (p.setup === 'cause') { const n = LEV.reduce((a, b) => Math.abs(b - p.z) < Math.abs(a - p.z) ? b : a); return 'trend at ' + n + ' km' + eq + 'greenhouse ' + E.n(sgn(p.ghg * interp(TAB.ghg, n), 2)) + ' + ozone ' + E.n(sgn(p.ozone * interp(TAB.ozone, n), 2)) + ' + Sun ' + E.n(sgn(p.sun / .1 * interp(TAB.sun, n), 2)) + ' + dust ' + E.n(sgn(p.dust * interp(TAB.dust, n), 2)) + eq + E.n(sgn(mixAt(p, n), 2), '°C a decade') + ';  measured ' + E.n(sgn(OBSZ[n][0], 2)); }
    if (p.setup === 'graphs') { const C = chart(p); return 'slope' + eq + E.frac('Σ(' + E.v('t') + ' − ' + E.v('t̄') + ')(' + E.v('y') + ' − ' + E.v('ȳ') + ')', 'Σ(' + E.v('t') + ' − ' + E.v('t̄') + ')²') + eq + E.n(sgn(C.dec, 2) + ' ± ' + C.err.toFixed(2), C.s.unit + ' a decade') + ' from ' + E.n(C.f.n) + ' years'; }
    const W = agree(wOpt(p)); return 'chance that luck gives ' + W.warm + ' or more of ' + W.n + eq + (W.warm === W.n ? '(½)' + E.sup(W.n) + eq : '') + E.n((W.luck * 100).toFixed(1), '%');
  }
  const EQ_NOTE = {
    icecore: 'Snow piles up, squeezes into ice and traps the air between the grains. Deeper is older, and each year’s layer is thinner because the ice flows out sideways. CO₂ rose about 800 years after Antarctica began to warm at the end of this ice age: changes in Earth’s orbit started the warming, the ocean let out CO₂, and that CO₂ then warmed the whole planet more. Following does not mean it has no effect.',
    rings: 'A ring is wide in a good year and narrow in a bad one, but trees also slow down as they age, so each ring is compared with the normal ring for that age. One tree has its own luck. Averaging many cancels it. Only trees at the cold edge of their range measure temperature; in a dry valley they measure rain.',
    thermo: 'Stations measure change (anomaly), not temperature, so a mountain and a beach can be averaged together. The error falls quickly with the number of stations if they are spread out. Bad placing cannot be cured by adding more.',
    sealevel: 'A gauge is bolted to the land, so it feels the ocean and the land together. The tide is hundreds of times bigger than a year’s rise, but it goes up as often as down, so a year’s mean almost removes it. In Juneau the land is rising faster than the sea.',
    melt: 'Floating ice pushes aside exactly its own weight of water, so when it melts it fills the hole it made. In salty water a sliver is added because meltwater is fresh and slightly less dense. Ice on land was never in the water, so all of it adds. Warming the water also makes it swell: about half of the sea-level rise of the last 50 years.',
    keeling: 'Plants of the northern lands take in CO₂ from May to September and give it back in winter, so the curve is a saw. The teeth are biggest in the far north and almost gone at the South Pole. The climb underneath is the same everywhere: that is the CO₂ people add.',
    cause: 'Two things can rise together without one causing the other: the price of a stamp matches temperature as well as CO₂ does. A cause must also predict something nobody built in. A brighter Sun would warm the air at every height. More CO₂ warms the air below and cools the air above, because high air sends out more heat than it catches.',
    graphs: 'Two honest numbers beat any picture: the slope, and its error. A short window has a big error, because one hot or cold year can tilt it. Stretching the axis changes how steep a line looks and nothing else. A claim is judged against the whole record.',
    agree: 'If there were no warming, each instrument’s trend would be up or down by luck, like a coin. Six coins all landing the same way: 1 in 64. Because the tools share no parts, one broken tool cannot fool the others. That is why many kinds of evidence are stronger than one.'
  };
  /* ============================================================
     REGISTRATION
     ============================================================ */
  const is = (...k) => S => k.includes(S.p.setup), opt = o => Object.keys(o).map(k => ({ value: k, label: cap(o[k].name) }));
  L.register({
    id: 'g6f-climate-record', grade: 6, unit: '6F', topics: ['F2', 'F4'], subject: 'earth', chapter: 'Global Warming and Human Impact',
    name: 'Reading the Climate Record — How We Know', exams: ['NGSS MS-ESS3-5', 'CAST'], weight: 'Core model', is3D: true, autoplay: true,
    stageHint: 'Drag the gold rings to measure · drag anywhere else to look around · scroll to zoom',
    lede: 'Nobody carried a thermometer in the last ice age, yet we know how warm it was. Drill <b>ice three kilometres deep</b> and crush out the old air. Count <b>tree rings</b> back to a summer that never came. Find a rise of 3 mm a year under a two-metre tide. Then act as the judge: which causes fit, which graphs mislead, and what happens to the case when one instrument breaks.',
    params: preset({}),
    presets: [
      { name: 'Air from the last warm period, 125,000 years ago', params: preset({}) },
      { name: 'Air from the last ice age', params: preset({ depth: 500 }) },
      { name: 'The oldest ice: 800,000 years', params: preset({ depth: 3190, n: 8 }) },
      { name: 'Before the factories: Law Dome', params: preset({ core: 'lawdome', depth: 300, n: 8 }) },
      { name: 'A cracked sample', params: preset({ depth: 500, leak: 15 }) },
      { name: 'The year without a summer, one tree', params: preset({ setup: 'rings' }) },
      { name: 'The same year, thirty trees', params: preset({ setup: 'rings', trees: 30 }) },
      { name: 'Trees that measure rain', params: preset({ setup: 'rings', trees: 30, site: 'dry' }) },
      { name: 'Coral in the hot year 1998', params: preset({ setup: 'rings', archive: 'coral' }) },
      { name: 'Sixty thermometers, 2024', params: preset({ setup: 'thermo' }) },
      { name: 'One cool patch disproves it?', params: preset({ setup: 'thermo', where: 'one', nst: 10, spin: 35 }) },
      { name: 'The record low sea ice of 2012', params: preset({ setup: 'thermo', ty: 2012 }) },
      { name: 'San Francisco, one look a year', params: preset({ setup: 'sealevel', avg: 'one' }) },
      { name: 'Juneau: where the land wins', params: preset({ setup: 'sealevel', port: 'juneau' }) },
      { name: 'Which ice raises the sea?', params: preset({ setup: 'melt' }) },
      { name: 'Mauna Loa, clean sea wind', params: preset({ setup: 'keeling' }) },
      { name: 'Volcano wind at a low intake', params: preset({ setup: 'keeling', wind: 'vent', h: 7 }) },
      { name: 'Is it the Sun?', params: preset({ setup: 'cause', sun: .4 }) },
      { name: 'Greenhouse gases and ozone loss', params: preset({ setup: 'cause', ghg: 1, ozone: 1, rival: 'co2' }) },
      { name: '“Global warming stopped in 1998”', params: preset({ setup: 'graphs' }) },
      { name: 'The same data, all of it', params: preset({ setup: 'graphs', a: 1975, b: 2024 }) },
      { name: 'Six instruments since 1980', params: preset({ setup: 'agree' }) },
      { name: 'The thermometers are broken', params: preset({ setup: 'agree', bad: 'air' }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, options: SETUPS }] },
      { group: 'The drill', when: is('icecore'), items: [
        { key: 'core', type: 'select', label: 'Drill at', restructure: true, options: [{ value: 'domec', label: 'Dome C: 800,000 years' }, { value: 'lawdome', label: 'Law Dome: the last 2,000 years' }] },
        { key: 'depth', label: 'Depth of the sample', min: 10, max: 3190, step: 10, unit: 'm', fmt: v => thou(v) }] },
      { group: 'The analyser', when: is('icecore'), items: [
        { key: 'n', label: 'Pieces crushed', min: 1, max: 12, step: 1, unit: '', fmt: f0 }, { key: 'leak', label: 'Modern air through cracks', min: 0, max: 30, step: 1, unit: '%', fmt: f0 }] },
      { group: 'The sample', when: is('rings'), items: [
        { key: 'archive', type: 'select', label: 'Archive', restructure: true, options: [{ value: 'tree', label: 'Pine: 245 rings' }, { value: 'coral', label: 'Coral: 45 bands' }] },
        { key: 'site', type: 'select', label: 'The pines grew', restructure: true, when: S => S.p.archive === 'tree', options: [{ value: 'cold', label: 'At the cold tree line' }, { value: 'dry', label: 'On a dry valley floor' }] },
        { key: 'trees', label: 'Trees cored and averaged', min: 1, max: 30, step: 1, unit: '', fmt: f0, when: S => S.p.archive === 'tree' }] },
      { group: 'The microscope', when: is('rings'), items: [
        { key: 'ry', label: 'Year under the crosshair', min: 1781, max: 2024, step: 1, unit: '', fmt: f0, when: S => S.p.archive === 'tree' }, { key: 'cy', label: 'Year under the crosshair', min: 1980, max: 2024, step: 1, unit: '', fmt: f0, when: S => S.p.archive === 'coral' }] },
      { group: 'The stations', when: is('thermo'), items: [
        { key: 'nst', label: 'Number of stations', min: 1, max: 400, step: 1, unit: '', fmt: f0 }, { key: 'where', type: 'select', label: 'Placed', options: [{ value: 'even', label: 'Spread over the Earth' }, { value: 'land', label: 'On land only' }, { value: 'rich', label: 'In northern lands only' }, { value: 'one', label: 'In one patch of the North Atlantic' }] }] },
      { group: 'The globe', when: is('thermo'), items: [
        { key: 'ty', label: 'Year', min: 1880, max: 2024, step: 1, unit: '', fmt: f0 }, { key: 'spin', label: 'Turn the globe', min: -180, max: 180, step: 5, unit: '°', fmt: f0, display: true }, { key: 'show2', type: 'select', label: 'Second graph', display: true, options: [{ value: 'err', label: 'Error against stations' }, { value: 'ice', label: 'September sea ice' }] }] },
      { group: 'The gauge', when: is('sealevel'), items: [
        { key: 'port', type: 'select', label: 'Port', restructure: true, options: opt(PORTS) }, { key: 'avg', type: 'select', label: 'Each year, take the mean of', options: [{ value: 'one', label: 'One reading' }, { value: 'day', label: 'A day of readings' }, { value: 'month', label: 'A month' }, { value: 'year', label: 'The whole year' }] }, { key: 'sy', label: 'Year', min: 1900, max: 2024, step: 1, unit: '', fmt: f0 }] },
      { group: 'Ice and water', when: is('melt'), items: [
        { key: 'mice', label: 'Ice in each tank', min: 200, max: 1200, step: 50, unit: 'g', fmt: thou, restructure: true }, { key: 'salt', label: 'Salt in the water', min: 0, max: 40, step: 1, unit: 'g/kg', fmt: v => f0(v) + (v === 35 ? ' (the sea)' : ''), restructure: true }, { key: 'T0', label: 'Water starts at', min: 1, max: 25, step: 1, unit: '°C', fmt: f0, restructure: true }] },
      { group: 'The lamps', when: is('melt'), items: [
        { key: 'lamp', label: 'Lamp power', min: 0, max: 500, step: 10, unit: 'W', fmt: f0, restructure: true }, { key: 'dist', label: 'Lamp above the ice', min: .08, max: .24, step: .01, unit: 'cm', fmt: v => f0(v * 100), restructure: true }, { key: 'pace', label: 'Clock', min: 20, max: 600, step: 20, unit: '× real time', fmt: f0 }] },
      { group: 'The observatory', when: is('keeling'), items: [
        { key: 'st', type: 'select', label: 'Station', restructure: true, options: opt(OBS) }, { key: 'ky', label: 'Year', min: 1959, max: 2023, step: 1, unit: '', fmt: f0 }] },
      { group: 'The air intake', when: is('keeling'), items: [
        { key: 'h', label: 'Height of the intake', min: 2, max: 40, step: 1, unit: 'm', fmt: f0 }, { key: 'wind', type: 'select', label: 'Wind', options: [{ value: 'sea', label: 'Clean, from the open sea or ice' }, { value: 'vent', label: 'From local sources (vents, engines)' }] }] },
      { group: 'Your causes', when: is('cause'), items: [
        { key: 'ghg', label: 'Greenhouse gases', min: 0, max: 2, step: .05, unit: '× the real rise', fmt: f2 }, { key: 'ozone', label: 'Ozone loss', min: 0, max: 2, step: .05, unit: '× the real loss', fmt: f2 }, { key: 'sun', label: 'The Sun’s brightness changed by', min: -.2, max: .6, step: .02, unit: '%', fmt: f2 }, { key: 'dust', label: 'Volcanic haze', min: 0, max: 2, step: .1, unit: '× Pinatubo, all the time', fmt: f1 }] },
      { group: 'The balloon and the graph', when: is('cause'), items: [
        { key: 'z', label: 'Height of the balloon', min: 0, max: 30, step: .5, unit: 'km', fmt: f1 }, { key: 'rival', type: 'select', label: 'Compare temperature with', options: opt(RIVAL) }] },
      { group: 'The chart', when: is('graphs'), items: [
        { key: 'claim', type: 'select', label: 'Claim', restructure: true, options: Object.keys(CLAIMS).map(k => ({ value: k, label: CLAIMS[k].text })) }, { key: 'series', type: 'select', label: 'Record', restructure: true, when: S => S.p.claim === 'none', options: opt(SERIES) }, { key: 'zoom', label: 'Stretch the axis', min: 1, max: 8, step: .5, unit: '×', fmt: f1 }] },
      { group: 'The ruler', when: is('graphs'), items: [
        { key: 'a', label: 'Start year', min: 1880, max: 2022, step: 1, unit: '', fmt: f0, restructure: true }, { key: 'b', label: 'End year', min: 1890, max: 2024, step: 1, unit: '', fmt: f0, restructure: true }, { key: 'vote', type: 'select', label: 'Your verdict on the claim', when: S => S.p.claim !== 'none', options: [{ value: 'none', label: 'Not yet' }, { value: 'supported', label: 'Supported' }, { value: 'overstated', label: 'Overstated' }, { value: 'understated', label: 'Understated' }] }] },
      { group: 'The years', when: is('agree'), items: [
        { key: 'aa', label: 'Start year', min: 1880, max: 2014, step: 1, unit: '', fmt: f0 }, { key: 'len', label: 'Length', min: 5, max: 144, step: 1, unit: 'years', fmt: f0 }] },
      { group: 'The instruments', when: is('agree'), items: WKEYS.map(k => ({ key: 'w_' + k, type: 'toggle', label: WIT[k].name })).concat([{ key: 'bad', type: 'select', label: 'Break one', options: [{ value: 'none', label: 'All working' }].concat(WKEYS.map(k => ({ value: k, label: WIT[k].name }))) }]) }
    ],
    setup, step, drawStage, onDrag, bloom: false,
    onPointer(S, x, y, down, type) { if (type === 'pointerdown' && window.KITMS) window.KITMS.chipHit(S, x, y); },
    plots: [
      { title: S => ({ icecore: 'CO₂ through the ages', rings: 'Reading the summers', thermo: 'Your network against the whole Earth', sealevel: 'One point a year', melt: 'The two tanks, minute by minute', keeling: 'The Keeling curve', cause: 'Warming and cooling, by height', graphs: 'The whole record on a plain axis', agree: 'How sure is each instrument?' })[S.p.setup], draw(S, g) { plot1(S, g); } },
      { title: S => ({ icecore: 'Which came first?', rings: S.p.archive === 'coral' ? 'The coral’s thermometer' : 'Why one tree is not enough', thermo: S.p.show2 === 'ice' && S.p.ty >= 1979 ? 'September sea ice' : 'How many thermometers?', sealevel: 'Four ports, one ocean', melt: 'How much ice, how much rise', keeling: 'The breath of the land', cause: 'Rising together is not proof', graphs: 'Short windows wobble', agree: 'Could it be luck?' })[S.p.setup], draw(S, g) { plot2(S, g); } }
    ],
    readouts, equation, eqNote: S => EQ_NOTE[S.p.setup],
    problems: [
      { source: 'NGSS MS-ESS3-5 · CAST pattern: using data as evidence', q: 'In 800,000 years of Dome C ice, CO₂ never passed 300 ppm. The highest level in this record is about 299 ppm. In 2024 the air held 424.6 ppm. How many times that natural maximum is today’s level?', params: preset({ depth: 2500 }), predict: { label: 'times', unit: '×', tol: .02 }, measure: () => 424.6 / Math.max(...CORE800.map(q => q[1])), working: '424.6 ÷ 298 = <b>1.42</b>. The air today is far outside anything in the ice.' },
      { source: 'NGSS MS-ESS3-5 · CAST pattern: averaging out error', q: 'One crushed piece of ice gives CO₂ with an error of 3 ppm. How big is the error of the mean of 9 pieces?', params: preset({ n: 9 }), predict: { label: 'error', unit: 'ppm', tol: .02 }, measure: S => iceRead(S.p).se, working: 'The error falls as the square root of the number of pieces: 3 ÷ √9 = <b>1.0 ppm</b>.' },
      { source: 'NGSS MS-ESS3-5 · CAST pattern: reading a natural record', q: 'In this coral, δ¹⁸O falls by 0.20 ‰ for each °C of warming, and −4.90 ‰ means 27.0 °C. The 1998 band reads −5.02 ‰. How warm was the sea?', params: preset({ setup: 'rings', archive: 'coral', cy: 1998 }), predict: { label: 'sea', unit: '°C', tol: .01 }, measure: S => isoT(coralIso(S.p.cy)), working: 'The band is 0.12 ‰ lower than −4.90, so the sea was 0.12 ÷ 0.20 = 0.6 °C warmer: 27.0 + 0.6 = <b>27.6 °C</b>.' },
      { source: 'NGSS MS-ESS3-5 · CAST pattern: rate of change', q: 'September Arctic sea ice has shrunk by about 0.78 million km² every ten years since 1979. How much smaller is it, by the trend, after 45 years?', params: preset({ setup: 'thermo', ty: 2024 }), predict: { label: 'loss', unit: 'million km²', tol: .03 }, measure: () => -fit(SI.map((v, i) => [i, v])).b * 45, working: '0.78 × 4.5 decades = <b>3.5</b> million km², about half of the 1979 ice.' },
      { source: 'NGSS MS-ESS3-5 · CAST pattern: two causes at once', q: 'At Juneau the ocean rises about 1.7 mm a year (1900–2024 trend), but the land rises 15 mm a year. What does the tide gauge show?', params: preset({ setup: 'sealevel', port: 'juneau' }), predict: { label: 'gauge', unit: 'mm/year', tol: .04 }, measure: S => gaugeRun(S.p.port, 'year').f.b * 1000, working: '1.7 − 15 = <b>−13.3 mm a year</b>. The sea seems to fall because the land is winning.' },
      { source: 'NGSS MS-ESS3-5 · CAST pattern: planning an investigation', q: 'A tank has 0.0515 m² of open water. 1.00 kg of ice on a rock above it melts (meltwater: 1000 kg/m³) and runs in. How far does the water rise?', params: preset({ setup: 'melt' }), predict: { label: 'rise', unit: 'mm', tol: .05 }, measure: S => meltEnd(S.p.mice)[1], working: 'Volume = 1.00 ÷ 1000 = 0.00100 m³; divided by 0.0515 m² that is 0.0194 m = <b>19.4 mm</b>. The same ice, floating, would have added only about half a millimetre.' },
      { source: 'NGSS MS-ESS3-5 · CAST pattern: comparing rates', q: 'Mauna Loa read 316.0 ppm in 1959 and 424.6 ppm in 2024. What was the average growth?', params: preset({ setup: 'keeling', ky: 1990 }), predict: { label: 'growth', unit: 'ppm/year', tol: .02 }, measure: () => (ML[ML.length - 1] - ML[0]) / 65, working: '(424.6 − 316.0) ÷ 65 = <b>1.67 ppm a year</b>. It is speeding up: under 1 in the 1960s, 2.4 now.' },
      { source: 'NGSS MS-ESS3-5 · CAST pattern: evaluating a claim', q: 'Six independent instruments all show warming. If each could only be right or wrong by the toss of a coin, what is the chance (in %) that all six agree on “warming”?', params: preset({ setup: 'agree' }), predict: { label: 'chance', unit: '%', tol: .02 }, measure: S => agree(wOpt(S.p)).luck * 100, working: '½ × ½ × ½ × ½ × ½ × ½ = 1/64 = <b>1.56 %</b>.' }
    ],
    walkthrough: [
      { title: 'Old air', ask: 'Lower the drill to 500 m. Will ice-age air hold more CO₂ than today’s, or less?', reveal: '<b>Less: about 190 ppm.</b> Slide on down. For 800,000 years it swings between about 175 and 300. Today it is 425.', params: preset({ depth: 500 }) },
      { title: 'Which came first?', ask: 'At the end of this ice age, CO₂ rose about 800 years after Antarctica began to warm. Does that rule CO₂ out as a cause of warming?', reveal: '<b>No.</b> The orbit started it; the warming ocean gave out CO₂; the CO₂ then warmed the whole Earth more. It was a passenger that took the wheel. Today CO₂ is rising first, because we add it.', params: preset({ depth: 2240 }) },
      { title: 'A summer that never came', ask: 'Tambora erupted in 1815. Put the crosshair on 1816 with one tree, then thirty. When can you be sure?', reveal: '<b>One tree can be unlucky; thirty cannot all be.</b> The averaged ring for 1816 is far below normal: frost and snow fell that June.', params: preset({ setup: 'rings', trees: 30 }) },
      { title: 'One cold place', ask: 'The ocean south of Greenland has hardly warmed. Put ten thermometers there. What do they say about the Earth?', reveal: '<b>Almost nothing.</b> They measure one patch very well. Sixty stations spread out get the whole Earth right to a few hundredths of a degree.', params: preset({ setup: 'thermo', where: 'one', nst: 10, spin: 35 }) },
      { title: 'Which ice?', ask: 'The same ice in both tanks. Which water line will move?', reveal: '<b>Only the tank with ice on the rock.</b> Melting sea ice warns us, but melting land ice raises the sea.', params: preset({ setup: 'melt' }) },
      { title: 'The saw', ask: 'Compare Barrow, Mauna Loa and the South Pole. Where are the teeth biggest, and why?', reveal: '<b>In the far north, near the great forests.</b> The climb underneath is the same everywhere.', params: preset({ setup: 'keeling', st: 'barrow' }) },
      { title: 'Blame the Sun', ask: 'Make the Sun brighter until the ground warms as measured. Now look at 25 km. Does it fit?', reveal: '<b>No. A brighter Sun warms the high air as well, and it cooled.</b> Only greenhouse gases warm below and cool above.', params: preset({ setup: 'cause', sun: .4, z: 25 }) },
      { title: 'Who picked the years?', ask: '1998 to 2008: slope and error? Then pull the ruler’s start to 1975 and its end to 2024.', reveal: '<b>The short window cannot even tell its slope from zero.</b> 1998 was a very hot year, a clever place to start. The long record gives +0.20 ± 0.03 °C a decade.', params: preset({ setup: 'graphs' }) },
      { title: 'Break one', ask: 'Suppose every air thermometer in the world were wrong. Does the case for warming fall?', reveal: '<b>No.</b> Ocean, sea level, ice, glaciers and blossom diaries share no parts with thermometers, and still agree.', params: preset({ setup: 'agree', bad: 'air' }) }
    ],
    quiz: [
      { q: 'How do ice cores tell us about old air?', options: ['The ice is made of CO₂', 'Bubbles of the air were trapped as snow turned to ice', 'Scientists guess from the colour', 'The deepest ice is the newest'], answer: 1, why: 'Snow squeezes into ice and seals the air between the grains. Crushing the ice lets it out.' },
      { q: 'A chart shows global temperature from 1998 to 2008 only. The best question to ask is…', options: ['Is the line blue?', 'Why those years, and what does the whole record show?', 'Is 2008 a leap year?', 'Who printed it?'], answer: 1, why: 'A short window that starts on a very hot year can hide a long trend.' },
      { q: 'The price of a stamp and global temperature both rose. This shows…', options: ['stamps cause warming', 'warming makes stamps dearer', 'a correlation, which alone does not prove a cause', 'the data are wrong'], answer: 2, why: 'A cause needs a mechanism, and it must predict new things that turn out to be true.' },
      { q: 'What would show that the Sun, not CO₂, caused the warming?', options: ['A warming stratosphere', 'A cooling stratosphere', 'More rain', 'Rising CO₂'], answer: 0, why: 'A brighter Sun would warm the air at all heights. The stratosphere has cooled.' },
      { q: 'Floating sea ice melts. The sea level…', options: ['rises a lot', 'falls a lot', 'hardly changes', 'doubles'], answer: 2, why: 'Floating ice already pushes aside its own weight of water.' },
      { q: 'Why is agreement between tree rings, ice, tide gauges and satellites so strong?', options: ['They use the same battery', 'Their errors have different causes, so they are unlikely to all be wrong the same way', 'They are all new', 'One person made them all'], answer: 1, why: 'Independent evidence cannot share one mistake.' }
    ],
    notes: '<b>Where the numbers come from.</b><ul><li><b>Temperature:</b> NASA GISTEMP v4, every year 1880–2024. <b>CO₂:</b> Mauna Loa, begun by Charles David Keeling in 1958. <b>Sea ice:</b> NSIDC satellites. These are the published values.</li><li><b>Ice cores:</b> curves drawn through published turning points of the EPICA Dome C record (CO₂, temperature and age scale) and Law Dome.</li><li><b>Tree and coral slabs, weather patterns and port records</b> are modelled: each instrument reads the real history through its own response and its own noise.</li></ul>' +
      '<b>What the lab assumes.</b> The map’s pattern (land and Arctic warm faster) is a smooth formula scaled so that its mean is the measured one. The tide has three parts. The causes set-up adds published fingerprints together. Trend errors are two standard errors, widened when one year resembles the next.' +
      '<div class="pyq"><em>Misconception to catch</em> “It was cold last week, so there is no warming”, and “CO₂ came after warming in the ice, so it cannot cause it.” One place or one year is weather; and a thing can be both a result and a cause.</div>'
  });
  L.models = L.models || {};
  L.models['g6f-climate-record'] = Object.assign({}, MODEL, { seasonSpan, SETUPS });
})(window.InsightLab);
