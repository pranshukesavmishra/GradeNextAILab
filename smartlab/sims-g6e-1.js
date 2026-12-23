/* ============================================================
   GRADE 6 · UNIT E · REGIONAL CLIMATE, ORGANISMS AND HEREDITY
   6E-1  Climate from Weather
   (E1.1 Weather versus climate; E1.2 Building climate from weather data;
    E1.3 Reading climate graphs; E1.4 Reading climate maps; E1.5 Climate zones)

   One idea runs through five places. A day is a ball on a balance beam; ten
   thousand days are a field of posts; a year is twelve tubes of rain, at their
   true size, in front of a hill that lives on them; a country wears its map,
   and the student moves its mountains; every climate grows in one garden.

   The model (first part) runs without a page: the tests load it in a bare VM.
   The stages (second part) are drawn in GL3 with the apparatus of a3-g6e.js
   and the clouds, water and rain of a3-g6d.js.
   ============================================================ */
(function (L) {
  'use strict';
  const { TAU, Camera } = L;
  const kit = () => window.KITMS, A3 = () => window.A3_6E, D3 = () => window.A3_6D;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;

  const M1 = (function () {
    'use strict';
    /* 6E-1 Climate from Weather: the model alone (no drawing, no clock, seeded numbers only).
       °C, mm of water, metres and days unless a name says otherwise. */
    const TAU = Math.PI * 2;
    const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    const MSTART = DAYS.reduce((a, d, i) => (a.push(i ? a[i - 1] + DAYS[i - 1] : 0), a), []);
    const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const MOF = []; DAYS.forEach((n, m) => { for (let i = 0; i < n; i++) MOF.push(m); });
    const monthOf = d => MOF[((Math.floor(d) % 365) + 365) % 365];
    const Y0 = 1991, NY = 30;
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    const lerp = (a, b, t) => a + (b - a) * t;
    const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };     // smooth 0..1 from a to b
    const sum = a => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; };
    const mean = a => sum(a) / a.length;
    const sdOf = a => { const m = mean(a); let s = 0; for (const v of a) s += (v - m) * (v - m); return Math.sqrt(s / (a.length - 1)); };
    /* a cache that forgets its oldest entry, so that dragging a slider cannot fill the memory */
    function memo(max) { const m = new Map(); return (k, f) => { let v = m.get(k); if (v !== undefined) return v; v = f(); if (m.size >= max) m.delete(m.keys().next().value); m.set(k, v); return v; }; }
    /* every (town, seed, year) gets its own well-mixed starting number (murmur3 finaliser after each part) */
    const mix = h => { h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return (h ^ (h >>> 16)) >>> 0; };
    const hash = (...a) => a.reduce((h, v) => mix((h + Math.imul(Math.round(v * 1000) | 0, 2654435761)) >>> 0), 2166136261);
    function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return (((t ^ (t >>> 14)) >>> 0) + 0.5) / 4294967296; }; }
  
    /* ============================================================
       1. THE TOWNS: 1991–2020.
       T, P   monthly mean temperature and rain (rain and melted snow), 30-year averages
       sdM    how much one month's mean differs from year to year (standard deviation)
       sdD    how much one day differs from its own month's mean
       sdY    how much a whole year's mean differs from year to year
       dtr    day's high minus day's low; W  days a month with 1 mm or more; phi  how alike two days in a row are
       Sources. US towns: NOAA NCEI U.S. Climate Normals 1991–2020 (T, P, dtr, sdM = MLY-TAVG-STDDEV); sdD, W, phi
       worked out from NOAA GHCN-Daily 1991–2020 of the same station. London: Met Office Heathrow station file (T, P, sdM),
       W an estimate. Singapore: MSS 1991–2020 (T, P) and data.gov.sg monthly means (sdM), GHCN-Daily (sdD, W).
       Mumbai: IMD Colaba 1991–2020 (T, P, dtr, W = days of 2.5 mm); spreads from GHCN-Daily Santacruz, 20 km north.
       Sydney: BoM Observatory Hill 1991–2020 (P, W), GHCN-Daily (T, sdM, sdD).
       ============================================================ */
    const STATIONS = {
      sf: { name: 'San Francisco', lat: 37.77, lon: -122.43, elev: 46, kg: 'Csb', phi: 0.63, sdY: 0.71, land: 'coast', note: 'cool, foggy summers',
        T: [11.2, 12.3, 13.1, 13.6, 14.3, 15.4, 15.7, 16.5, 17.2, 16.7, 14.0, 11.4], P: [111.8, 111.0, 80.0, 40.6, 17.8, 5.1, 0.3, 1.5, 2.5, 23.9, 66.0, 120.9],
        sdM: [1.06, 1.17, 1.22, 1.00, 1.06, 0.72, 0.83, 0.89, 1.22, 0.94, 1.17, 1.11], sdD: [1.9, 2.1, 2.2, 2.3, 2.1, 2.3, 1.6, 1.8, 2.5, 2.7, 2.1, 1.9],
        dtr: [6.2, 6.9, 7.4, 7.4, 7.1, 7.5, 6.6, 6.9, 8.1, 8.6, 7.2, 6.1], W: [9.6, 9.5, 8.9, 5.3, 2.9, 1.0, 0.1, 0.2, 0.7, 2.7, 6.3, 9.5] },
      sac: { name: 'Sacramento', lat: 38.51, lon: -121.50, elev: 5, kg: 'Csa', phi: 0.73, sdY: 0.64, land: 'valley', note: 'hot, dry summers',
        T: [8.7, 10.8, 13.0, 15.3, 18.9, 22.3, 24.4, 24.1, 22.5, 18.1, 12.2, 8.5], P: [93.0, 88.6, 68.1, 32.0, 19.0, 5.8, 0.0, 1.0, 2.3, 21.6, 42.2, 87.1],
        sdM: [1.28, 1.22, 1.50, 1.33, 1.67, 1.17, 1.11, 0.94, 0.94, 1.28, 1.33, 1.44], sdD: [2.3, 2.2, 2.4, 3.0, 2.9, 3.1, 2.5, 2.4, 2.6, 2.8, 2.7, 2.5],
        dtr: [9.4, 10.9, 12.1, 13.9, 15.7, 17.4, 18.6, 18.3, 17.8, 15.8, 12.4, 9.7], W: [8.0, 7.9, 7.1, 3.9, 2.9, 0.9, 0.0, 0.2, 0.5, 2.4, 4.9, 7.8] },
      dv: { name: 'Death Valley', lat: 36.46, lon: -116.87, elev: -59, kg: 'BWh', phi: 0.72, sdY: 0.87, land: 'desert', note: 'the hottest place on Earth',
        T: [12.7, 16.3, 21.0, 25.5, 31.0, 36.4, 40.1, 39.1, 34.1, 26.1, 17.8, 11.9], P: [9.4, 13.2, 6.3, 2.5, 0.8, 1.3, 2.5, 2.5, 5.1, 3.0, 2.5, 6.6],
        sdM: [1.28, 1.61, 1.72, 1.78, 2.17, 1.78, 1.50, 0.89, 1.17, 1.56, 1.33, 1.00], sdD: [2.8, 2.9, 3.4, 3.9, 3.9, 3.6, 2.4, 2.5, 3.4, 3.7, 3.4, 2.8],
        dtr: [13.7, 13.7, 14.2, 14.6, 14.3, 15.1, 14.7, 15.1, 15.9, 16.1, 14.9, 13.6], W: [1.4, 2.0, 1.1, 0.7, 0.4, 0.3, 0.6, 0.6, 0.6, 0.7, 0.5, 1.1] },
      denver: { name: 'Denver', lat: 39.83, lon: -104.66, elev: 1650, kg: 'BSk', phi: 0.62, sdY: 0.65, land: 'plains', note: 'dry high plains',
        T: [-0.2, 0.4, 5.3, 8.8, 14.1, 20.1, 23.9, 22.7, 18.2, 10.6, 4.1, -0.4], P: [9.7, 10.4, 21.8, 42.7, 54.9, 49.3, 54.4, 40.1, 34.3, 25.1, 16.3, 8.9],
        sdM: [2.00, 2.39, 1.89, 1.61, 1.56, 1.78, 1.22, 1.33, 1.56, 1.94, 2.33, 1.72], sdD: [5.7, 6.0, 5.4, 4.9, 4.5, 3.6, 2.6, 2.6, 4.4, 5.5, 5.8, 6.0],
        dtr: [14.4, 14.4, 15.7, 15.4, 15.3, 16.9, 16.5, 16.2, 16.5, 15.7, 14.9, 14.2], W: [2.8, 2.8, 3.9, 6.7, 7.4, 5.9, 6.0, 5.3, 3.9, 3.6, 3.2, 2.9] },
      stlouis: { name: 'St Louis', lat: 38.75, lon: -90.37, elev: 162, kg: 'Cfa', phi: 0.69, sdY: 0.85, land: 'interior', note: 'hot summers, cold winters',
        T: [0.1, 2.6, 8.1, 14.2, 19.7, 24.7, 26.9, 26.0, 21.7, 15.1, 8.1, 2.5], P: [65.8, 56.6, 88.9, 120.1, 122.4, 114.0, 99.8, 85.9, 75.2, 80.0, 86.9, 63.5],
        sdM: [2.22, 2.83, 2.50, 1.83, 1.72, 1.22, 1.50, 1.44, 1.61, 1.33, 2.44, 2.39], sdD: [6.0, 5.8, 5.7, 5.0, 4.2, 3.2, 2.7, 2.8, 4.0, 5.0, 5.1, 5.2],
        dtr: [9.2, 10.1, 11.1, 11.7, 10.7, 10.4, 10.3, 10.6, 11.2, 11.2, 10.1, 8.9], W: [6.7, 6.4, 8.8, 9.4, 10.3, 8.0, 7.4, 7.1, 5.5, 7.0, 7.1, 7.1] },
      chicago: { name: 'Chicago', lat: 41.96, lon: -87.93, elev: 201, kg: 'Dfa', phi: 0.69, sdY: 0.97, land: 'interior', note: 'hot summers, cold winters',
        T: [-3.8, -1.8, 3.9, 9.8, 15.9, 21.4, 24.1, 23.2, 19.1, 12.2, 5.2, -0.8], P: [50.5, 50.0, 62.2, 95.2, 114.0, 104.1, 94.2, 107.9, 81.0, 87.1, 61.5, 53.6],
        sdM: [2.67, 3.11, 2.50, 1.67, 1.78, 1.33, 1.61, 1.39, 1.39, 1.39, 2.50, 2.67], sdD: [5.8, 5.3, 5.4, 4.8, 4.7, 3.9, 2.8, 2.7, 4.0, 4.7, 4.7, 5.1],
        dtr: [7.1, 7.8, 8.9, 10.4, 11.1, 10.9, 10.1, 9.7, 10.3, 9.6, 7.9, 6.8], W: [7.5, 6.4, 8.1, 9.4, 10.2, 8.3, 7.4, 8.2, 7.0, 8.1, 7.3, 7.3] },
      fairbanks: { name: 'Fairbanks', lat: 64.80, lon: -147.88, elev: 132, kg: 'Dfb', phi: 0.80, sdY: 1.25, land: 'interior', note: 'long, bitter winters',
        T: [-22.4, -17.7, -11.8, 0.9, 10.2, 16.1, 17.2, 13.9, 7.7, -3.2, -15.5, -20.2], P: [15.5, 13.2, 10.2, 8.6, 13.7, 37.6, 57.4, 53.3, 34.3, 19.3, 18.8, 14.5],
        sdM: [4.61, 3.56, 3.94, 2.83, 1.89, 1.22, 1.00, 1.44, 2.22, 3.33, 4.11, 3.72], sdD: [8.9, 7.8, 6.5, 5.3, 4.0, 2.9, 2.5, 2.9, 3.7, 5.5, 6.7, 7.2],
        dtr: [9.9, 12.7, 15.7, 13.3, 13.1, 12.0, 10.9, 10.4, 10.6, 8.7, 9.1, 9.6], W: [4.3, 3.6, 2.7, 2.5, 3.5, 7.3, 8.6, 9.3, 6.5, 5.7, 5.1, 4.7] },
      utq: { name: 'Utqiaġvik (Barrow)', lat: 71.29, lon: -156.78, elev: 9, kg: 'ET', phi: 0.76, sdY: 1.53, land: 'coast', note: 'tundra on the Arctic Ocean',
        T: [-24.2, -24.4, -23.6, -15.6, -5.2, 2.2, 5.4, 4.3, 0.9, -6.0, -14.6, -21.3], P: [3.6, 5.3, 4.6, 4.6, 7.1, 10.9, 24.9, 27.7, 19.6, 13.7, 9.4, 5.6],
        sdM: [2.83, 3.94, 3.50, 2.22, 2.22, 1.06, 1.50, 1.72, 1.83, 3.22, 3.78, 2.94], sdD: [6.2, 6.4, 5.6, 5.5, 4.3, 3.0, 3.0, 2.7, 2.7, 3.8, 5.4, 5.3],
        dtr: [7.0, 7.1, 7.4, 7.3, 4.7, 5.4, 6.7, 5.2, 3.8, 4.9, 6.5, 6.6], W: [1.2, 1.7, 1.2, 1.4, 1.9, 3.4, 5.8, 6.7, 6.1, 5.1, 3.4, 1.6] },
      miami: { name: 'Miami', lat: 25.79, lon: -80.32, elev: 9, kg: 'Am', phi: 0.63, sdY: 0.47, land: 'coast', note: 'a wet summer, a drier winter',
        T: [20.3, 21.5, 22.8, 24.8, 26.7, 28.2, 28.9, 29.0, 28.3, 26.7, 23.8, 21.8], P: [46.5, 54.6, 62.5, 85.3, 160.5, 267.0, 186.9, 243.3, 259.6, 194.3, 89.7, 62.0],
        sdM: [1.44, 1.56, 1.50, 1.11, 0.72, 0.67, 0.50, 0.39, 0.44, 0.78, 0.94, 1.72], sdD: [3.5, 3.0, 2.6, 1.9, 1.3, 1.2, 1.1, 1.1, 1.1, 1.7, 2.4, 3.1],
        dtr: [8.5, 8.4, 8.3, 7.7, 7.4, 7.2, 7.3, 7.2, 6.8, 6.6, 7.2, 7.7], W: [5.3, 4.8, 4.5, 5.4, 8.5, 14.9, 14.0, 16.4, 15.4, 11.3, 6.3, 5.6] },
      singapore: { name: 'Singapore', lat: 1.37, lon: 103.98, elev: 5, kg: 'Af', phi: 0.31, sdY: 0.32, mem: 0.985, land: 'coast', note: 'rain every month',
        T: [26.8, 27.3, 27.8, 28.2, 28.6, 28.5, 28.2, 28.1, 28.0, 27.9, 27.2, 26.8], P: [221.6, 105.1, 151.7, 164.3, 164.3, 135.3, 146.6, 146.9, 124.9, 168.3, 252.3, 331.9],
        sdM: [0.56, 0.64, 0.71, 0.50, 0.44, 0.41, 0.45, 0.46, 0.40, 0.39, 0.41, 0.49], sdD: [0.9, 0.7, 0.9, 0.9, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 0.9, 0.9],
        dtr: [6.3, 6.9, 7.3, 7.1, 6.6, 6.2, 6.0, 6.1, 6.4, 6.8, 6.6, 6.2], W: [11.0, 7.0, 10.0, 12.8, 12.1, 11.4, 11.4, 11.8, 11.1, 12.3, 15.5, 16.6] },
      mumbai: { name: 'Mumbai', lat: 18.90, lon: 72.82, elev: 11, kg: 'Aw', phi: 0.71, sdY: 0.52, mem: 0.985, land: 'coast', note: 'the monsoon',
        T: [24.9, 25.5, 27.3, 29.2, 30.7, 29.3, 27.7, 27.5, 27.9, 29.1, 28.7, 26.7], P: [0.6, 0.4, 0.7, 0.2, 15.9, 506.0, 768.5, 471.9, 355.6, 81.7, 8.5, 3.4],
        sdM: [1.20, 1.29, 0.93, 0.72, 0.60, 0.71, 0.54, 0.51, 0.58, 0.83, 0.96, 1.13], sdD: [1.6, 1.8, 1.6, 1.0, 0.7, 1.4, 1.0, 0.8, 0.9, 1.1, 1.1, 1.5],
        dtr: [10.8, 9.9, 8.7, 7.6, 6.7, 5.6, 4.4, 4.7, 5.5, 8.0, 10.2, 11.0], W: [0.1, 0.1, 0.1, 0.05, 0.6, 14.1, 22.1, 20.2, 14.0, 3.6, 0.5, 0.3] },
      london: { name: 'London', lat: 51.48, lon: -0.45, elev: 25, kg: 'Cfb', phi: 0.72, sdY: 0.58, land: 'coast', note: 'mild and damp',
        T: [5.6, 5.8, 7.9, 10.5, 13.7, 16.8, 19.0, 18.7, 15.9, 12.3, 8.4, 5.9], P: [58.8, 45.0, 38.8, 42.3, 45.9, 47.3, 45.8, 53.6, 49.6, 65.1, 66.6, 57.0],
        sdM: [1.37, 1.57, 1.37, 1.28, 1.14, 1.10, 1.48, 1.21, 1.14, 1.42, 1.35, 1.75], sdD: [2.9, 2.8, 2.5, 2.6, 2.9, 2.5, 2.3, 2.3, 2.1, 2.5, 2.9, 3.2],
        dtr: [5.7, 6.4, 8.0, 9.6, 9.9, 9.9, 10.1, 9.6, 8.9, 7.3, 6.1, 5.6], W: [11, 9, 8, 8, 8, 8, 8, 9, 8, 11, 11, 11] },
      sydney: { name: 'Sydney', lat: -33.86, lon: 151.21, elev: 39, kg: 'Cfa', phi: 0.51, sdY: 0.49, land: 'coast', note: 'seasons the other way round',
        T: [23.5, 23.4, 22.1, 19.5, 16.6, 14.1, 13.4, 14.5, 16.9, 18.9, 20.4, 22.1], P: [91.1, 131.5, 117.5, 114.1, 100.8, 142.0, 80.3, 75.1, 63.4, 67.7, 90.6, 73.0],
        sdM: [1.08, 0.94, 0.84, 0.94, 0.68, 0.75, 0.62, 0.68, 0.90, 0.92, 1.10, 1.10], sdD: [2.3, 2.1, 1.9, 1.9, 1.9, 1.6, 1.6, 2.0, 2.6, 2.8, 2.7, 2.3],
        dtr: [7.0, 6.9, 7.3, 8.3, 8.6, 8.3, 9.0, 9.6, 9.3, 8.6, 7.6, 7.3], W: [8.2, 9.0, 10.1, 7.9, 7.9, 9.3, 7.2, 5.6, 5.8, 7.6, 8.7, 7.9] }
    };
    const SK = Object.keys(STATIONS);
    /* what really happened, 1991–2020: in how many of the 30 years every month was within `tol` °C of the
       30-year average (NOAA GHCN-Daily; Singapore: data.gov.sg monthly means) */
    const REAL_FITS = { chicago: { 1: 0, 2: 0, 3: 1, 4: 15, 5: 22 }, singapore: { 0.5: 2, 1: 20, 1.5: 28, 2: 30 } };
  
    /* the seasonal curve: a Fourier series through the twelve months, each harmonic divided by its month-averaging
       factor, so that the average of the curve over a month is that month's average */
    function harmonics(T) {
      const A = [mean(T)], B = [0];
      for (let k = 1; k <= 6; k++) {
        let a = 0, b = 0;
        T.forEach((v, m) => { const ph = TAU * k * (m + 0.5) / 12; a += v * Math.cos(ph); b += v * Math.sin(ph); });
        const w = k === 6 ? 1 / 12 : 2 / 12, x = Math.PI * k / 12, damp = Math.sin(x) / x;
        A.push(a * w / damp); B.push(b * w / damp);
      }
      return { A, B };
    }
    function seasonal(H, f) { let v = H.A[0]; for (let k = 1; k <= 6; k++) v += H.A[k] * Math.cos(TAU * k * f) + H.B[k] * Math.sin(TAU * k * f); return v; }
    const memoDay = memo(80);
    const WAVE = (() => { const w = []; for (let k = 1; k <= 6; k++) { const c = new Float64Array(365), s = new Float64Array(365); for (let d = 0; d < 365; d++) { c[d] = Math.cos(TAU * k * (d + 0.5) / 365); s[d] = Math.sin(TAU * k * (d + 0.5) / 365); } w.push([c, s]); } return w; })();
    /* the curve day by day. Calendar months are not twelfths of a year (February is short), so the months are nudged a few times
       until each calendar month averages to its own number (without this Chicago's March is 0.3 °C off, Fairbanks' April 0.6 °C) */
    const dayCurve = T => memoDay(T.join(), () => {
      const o = new Float64Array(365); let want = T.slice();
      for (let n = 0; n < 5; n++) {
        const H = harmonics(want); o.fill(H.A[0]);
        for (let k = 1; k <= 6; k++) { const a = H.A[k], b = H.B[k], c = WAVE[k - 1][0], s = WAVE[k - 1][1]; for (let d = 0; d < 365; d++) o[d] += a * c[d] + b * s[d]; }
        const got = monthly(o); want = want.map((v, m) => v + T[m] - got[m]);
      }
      return o;
    });
  
    /* the weather generator. A day = seasonal curve + a fast part (weather systems, each day phi like the one before)
       + a slow part (a mild or a cold spell of weeks: warm seas, snow cover, a stuck jet stream) + a year part. Their sizes are
       solved month by month so that all three measured spreads come out: days in a month, months and years.
       varOfMean: the variance of the mean of n days of an AR(1) series with variance 1. */
    const MEM = 0.965;
    function varOfMean(phi, n) { let s = n; for (let k = 1; k < n; k++) s += 2 * (n - k) * Math.pow(phi, k); return s / n / n; }
    function setup(st) {
      if (st._f) return st;
      // the year part: what the yearly spread needs beyond the month-by-month parts (their share is about 1/12 with some memory)
      const mem = st.mem || MEM, f = [], s = [], ph = [], v = st.sdM.map(q => q * q), base = mean(v) * (st.mem ? 0.17 : 0.105);
      st._y = Math.sqrt(clamp((st.sdY ** 2 - base) / (1 - base / mean(v)), 0, 0.75 * Math.min(...v)));
      for (let m = 0; m < 12; m++) {
        const M = v[m] - st._y ** 2, D = st.sdD[m] ** 2, n = DAYS[m], g2 = varOfMean(mem, n); let p = st.phi, g1 = varOfMean(p, n);
        while (p > 0.02 && g1 > M / (M + D)) { p -= 0.02; g1 = varOfMean(p, n); }      // where weather systems alone would spread the months too much, days are less alike
        const B = Math.max(0, (M * (1 - g1) - D * g1) / (g2 * (1 - g1) - (1 - g2) * g1));
        ph.push(p); s.push(Math.sqrt(B)); f.push(Math.sqrt(Math.max(0, (D - B * (1 - g2)) / (1 - g1))));
      }
      const daily = v => { const o = new Float64Array(365); for (let d = 0; d < 365; d++) { const x = (d + 0.5) / 365 * 12 - 0.5, i = Math.floor(x), t = x - i; o[d] = lerp(v[(i + 12) % 12], v[(i + 1) % 12], t); } return o; };
      st._day = dayCurve(st.T); st._slow = daily(s); st._phi = daily(ph);
      st._pw = st.W.map((w, m) => clamp(w / DAYS[m], 0, 0.95));
      st.wet = sum(st.W);
      st._f = daily(f);
      return st;
    }
    const memoYear = memo(1400), PERSIST = 0.3;
    function genYear(town, y, seed, trend) {
      seed = seed || 1; trend = trend || 0;
      return memoYear(town + '|' + y + '|' + seed + '|' + trend, () => {
        const st = setup(STATIONS[town]), r = rng(hash(SK.indexOf(town) + 1, seed, y));
        const gauss = () => Math.sqrt(-2 * Math.log(r())) * Math.cos(TAU * r());
        const T = new Float64Array(365), X = new Float64Array(365), N = new Float64Array(365), P = new Float64Array(365);
        const p2 = st.mem || MEM, q2 = Math.sqrt(1 - p2 * p2), shift = trend * (y - 2005.5) / 100;
        const yr = st._y * gauss(); let a = gauss(), b = gauss(), wet = r() < st._pw[0];
        for (let d = 0; d < 365; d++) {
          const m = MOF[d], pi = st._pw[m];
          const p1 = st._phi[d]; a = p1 * a + Math.sqrt(1 - p1 * p1) * gauss(); b = p2 * b + q2 * gauss();
          wet = r() < (wet ? pi + PERSIST * (1 - pi) : pi * (1 - PERSIST));            // rain comes in spells; the long-run share stays pi
          const u = r(), mu = pi > 0 ? st.P[m] / (pi * DAYS[m]) : 0;
          P[d] = wet && mu > 0 ? (mu > 1 ? 1 + (mu - 1) * -Math.log(u) : mu) : 0;
          T[d] = st._day[d] + shift + yr + st._f[d] * a + st._slow[d] * b;
          const h = st.dtr[m] / 2 * (wet ? 0.62 : 1.08) / (0.62 * pi + 1.08 * (1 - pi));  // clouds make the day's swing smaller
          X[d] = T[d] + h; N[d] = T[d] - h;
        }
        return { T, X, N, P, y };
      });
    }
    /* snow on the ground, mm of water: falls as snow under +0.5 °C, melts 3 mm for each degree above 0 and day */
    const snowStep = (w, T, P) => Math.max(0, w + (T < 0.5 ? P : 0) - (T > 0 ? 3 * T : 0));
    const memoSnow = memo(120);
    function snowpack(town, y, seed) {
      return memoSnow(town + '|' + y + '|' + (seed || 1), () => {
        let w = 0; const A = genYear(town, y - 1, seed), Y = genYear(town, y, seed), o = new Float64Array(365), a0 = STATIONS[town].lat < 0 ? 59 : 243;
        for (let d = a0; d < 365; d++) w = snowStep(w, A.T[d], A.P[d]);
        for (let d = 0; d < 365; d++) o[d] = w = snowStep(w, Y.T[d], Y.P[d]);
        return o;
      });
    }
    /* averages over a run of years */
    function stats(town, yA, yB, seed, trend) {
      const n = yB - yA + 1, T = new Array(12).fill(0), P = new Array(12).fill(0), annual = []; let wd = 0;
      for (let y = yA; y <= yB; y++) {
        const Y = genYear(town, y, seed, trend); let at = 0;
        for (let d = 0; d < 365; d++) { const m = MOF[d]; T[m] += Y.T[d] / DAYS[m] / n; P[m] += Y.P[d] / n; at += Y.T[d] / 365; if (Y.P[d] >= 1) wd++; }
        annual.push(at);
      }
      return { T, P, MAT: mean(T), MAP: sum(P), annual, wetDays: wd / n, n };
    }
  
    /* ============================================================
       2. SET-UP 1: DAYS ON A BEAM. Every ball weighs the same, so the beam is level when the pivot stands at the average.
       ============================================================ */
    const memoPile = memo(60);
    function pile(o) {
      const town = o.town || 'chicago', seed = o.seed || 1, warm = o.warm || 0, freakT = o.freakT == null ? 15 : o.freakT;
      const n = clamp(Math.round(o.n == null ? 930 : o.n), 1, 930), k = Math.max(0, Math.round(o.freakN || 0));
      return memoPile([town, n, warm, freakT, k, seed].join('|'), () => {
        const balls = []; let s0 = 0;
        for (let i = 0; i < n; i++) { const y = Y0 + Math.floor(i / 31), d = i % 31, t = genYear(town, y, seed).T[d]; s0 += t; balls.push({ T: t + warm, y, d, freak: false }); }
        for (let i = 0; i < k; i++) balls.push({ T: freakT, y: 0, d: i, freak: true });
        const before = s0 / n, m = mean(balls.map(b => b.T));
        return { balls, n, meanBefore: before, meanWarmed: before + warm, mean: m, shift: m - before, shiftFreak: m - before - warm, sd: balls.length > 1 ? sdOf(balls.map(b => b.T)) : 0 };
      });
    }
    /* the turning effect left over, per ball: + the warm side is heavier (goes down), 0 level */
    const tiltTarget = (p, pivotT) => p.mean - pivotT;
  
    /* ============================================================
       3. SET-UP 2: A FIELD OF DAYS (30 years x 365 days) AND THE RAKE
       ============================================================ */
    const memoField = memo(12), memoRake = memo(200);
    function monthly(day) { const o = new Array(12).fill(0); for (let d = 0; d < 365; d++) o[MOF[d]] += day[d] / DAYS[MOF[d]]; return o; }
    function field(o) {
      const town = o.town || 'chicago', seed = o.seed || 1;
      return memoField(town + '|' + seed, () => { const rows = [], months = []; for (let i = 0; i < NY; i++) { rows.push(genYear(town, Y0 + i, seed).T); months.push(monthly(rows[i])); } return { rows, months }; });
    }
    function span(o) { const from = clamp(Math.round(o.from || 0), 0, NY - 1); return [from, clamp(Math.round(o.n || NY), 1, NY - from)]; }     // from: index 0..29
    function rake(o) {
      const [from, n] = span(o);
      return memoRake([o.town, o.seed || 1, from, n].join('|'), () => { const F = field(o), day = new Float64Array(365); for (let i = from; i < from + n; i++) for (let d = 0; d < 365; d++) day[d] += F.rows[i][d] / n; return { day, month: monthly(day), from, n }; });
    }
    function fits(o) {
      const F = field(o), R = rake(o), tol = o.tol == null ? 1 : o.tol;
      const a = F.months.map((M, i) => { let bad = 0, worst = { m: 0, diff: 0 }; for (let m = 0; m < 12; m++) { const df = M[m] - R.month[m]; if (Math.abs(df) > tol + 1e-9) bad++; if (Math.abs(df) > Math.abs(worst.diff)) worst = { m, diff: df }; } return { year: i, ok: bad === 0, bad, worst }; });
      a.count = a.filter(v => v.ok).length;
      return a;
    }
    /* the biggest gap between two lists of 12 months (two years, or two ribbons) */
    function gap(a, b) { let g = 0, m = 0; for (let i = 0; i < 12; i++) if (Math.abs(a[i] - b[i]) > g) { g = Math.abs(a[i] - b[i]); m = i; } return { gap: g, m }; }
  
    /* ============================================================
       4. SOIL AND PLANTS (set-ups 3 and 5): a bucket of soil under snow, filled by rain, emptied by the air.
       - What the air could dry up: Oudin et al. (2005, J. Hydrology 303): Ra/2.45 x (T + 5)/100 mm a day above −5 °C, nothing
         below. Ra, the sunshine at the top of the air (MJ/m² a day), from latitude and date: FAO-56 equation 21 (Allen et al. 1998).
         Needs temperature and latitude only. (Thornthwaite 1948 gives 1,230 mm at a steady 24 °C and
         about 440 mm for Utqiaġvik, far too much: measured tundra ground gives 70–190 mm a year, Vourlitis & Oechel 1997.)
       - Soil: loam, 0.15 m³ of usable water per m³ (FAO-56 table 19, loam: 0.13–0.18). Plants drink freely until 60 % of it is
         gone, then less and less (FAO-56 table 22, pasture p = 0.6).
       - Rain falls once a week. Snow and melt from the day's average with a spread of 4 °C round it; melt 3.5 mm per degree and day.
       - Ground that stays frozen below (yearly average under about −2 °C): water cannot sink, it leaves in months, not days,
         and only a top layer thaws: 1.8 cm x √(degree-days above 0). Utqiaġvik: 36 cm, as measured (Liljedahl et al. 2011).
       ============================================================ */
    const RA = memo(60);
    function sunTop(lat) {                                             // MJ/m² per day for each day
      const L = clamp(Math.round(lat * 2) / 2, -89, 89);
      return RA('' + L, () => {
        const o = new Float64Array(365), p = L * Math.PI / 180;
        for (let d = 0; d < 365; d++) {
          const dr = 1 + 0.033 * Math.cos(TAU * (d + 1) / 365), dl = 0.409 * Math.sin(TAU * (d + 1) / 365 - 1.39), w = Math.acos(clamp(-Math.tan(p) * Math.tan(dl), -1, 1));
          o[d] = 24 * 60 / Math.PI * 0.0820 * dr * (w * Math.sin(p) * Math.sin(dl) + Math.cos(p) * Math.cos(dl) * Math.sin(w));
        }
        return o;
      });
    }
    const petDay = (Ra, T) => T > -5 ? Ra / 2.45 * (T + 5) / 100 : 0;
    const SDT = 4;                                                       // spread of days round their average, °C
    const cdf = z => { const k = 1 / (1 + 0.2316419 * Math.abs(z)), q = 0.39894228 * Math.exp(-z * z / 2) * k * (0.31938153 + k * (-0.356563782 + k * (1.781477937 + k * (-1.821255978 + k * 1.330274429)))); return z > 0 ? 1 - q : q; };
    const above0 = T => { const z = T / SDT; return z > 4 ? T : z < -4 ? 0 : T * cdf(z) + SDT * 0.39894228 * Math.exp(-z * z / 2); };   // average degrees above 0
    const ICE_CAP = 1500;
    const memoSoil = memo(400);
    function soilYear(o) {
      const lat = o.lat == null ? 40 : o.lat, depth = o.depth == null ? 100 : o.depth;
      return memoSoil(o.T.map(v => v.toFixed(2)).join() + '|' + o.P.map(v => v.toFixed(1)).join() + '|' + lat.toFixed(1) + '|' + depth, () => soilRun(o.T, o.P, lat, depth));
    }
    function soilRun(Tm, Pm, lat, depth) {
      const T = dayCurve(Tm), Ra = sunTop(lat), MAT = mean(Tm), n = 365, pday = new Float64Array(n), melt = new Float64Array(n), snowIn = new Float64Array(n), rainIn = new Float64Array(n), warm = new Float64Array(n), froz = new Float64Array(n);
      let tdd = 0, Ts = T[n - 1], acc = 0, sSnow = 0, sMelt = 0;
      for (let d = 0; d < n; d++) { tdd += above0(T[d]); Ts += (T[d] - Ts) / 15; }
      for (let d = 0; d < n; d++) {
        Ts += (T[d] - Ts) / 15; froz[d] = ss(1, -1.5, Ts); warm[d] = ss(0, 8, 0.5 * (T[d] + Ts));
        pday[d] = petDay(Ra[d], T[d]); melt[d] = 3.5 * above0(T[d]); sMelt += melt[d];
        acc += Pm[MOF[d]] / DAYS[MOF[d]];
        if (d % 7 === 3 || d === n - 1) { const f = cdf((1 - T[d]) / SDT); snowIn[d] = acc * f; rainIn[d] = acc * (1 - f); sSnow += snowIn[d]; acc = 0; }
      }
      const pf = ss(-1, -5, MAT), thaw = 1.8 * Math.sqrt(tdd), deep = lerp(depth, Math.min(depth, thaw), pf), cap = Math.max(1.5, 1.5 * deep);
      const thawed = ss(0, 2, Math.max(...Tm)), kOut = lerp(lerp(1, 1 / 4, ss(5, 60, depth)), 1 / 120, pf), eMax = lerp(400, 90, pf);
      const r = { pet: new Array(12).fill(0), aet: new Array(12).fill(0), run: new Array(12).fill(0), snow: new Float64Array(n), water: new Float64Array(n), wet: new Float64Array(n), green: new Float64Array(n), pond: new Float64Array(n), temp: T, frozen: froz, cap, depth, thawCm: pf > 0.5 ? thaw : depth, perma: pf, petYear: 0, aetYear: 0, runYear: 0, rainYear: sum(Pm), change: 0, years: 0 };
      let S = sSnow > sMelt ? ICE_CAP : 0, W = cap * 0.5, E = 0, g = 0.5, res = 0;
      for (let yr = 0; yr < 60; yr++) {
        const S0 = S, W0 = W, E0 = E, g0 = g, last = yr > 1 && res < 0.05 || yr === 59; let aY = 0, rY = 0;
        for (let d = 0; d < n; d++) {
          let run = 0, evap = 0;
          S += snowIn[d]; const me = Math.min(S, melt[d]); S -= me;
          if (S > ICE_CAP) { run += S - ICE_CAP; S = ICE_CAP; }             // more snow than can melt: it leaves as glacier ice
          const cover = S > 0 ? 1 - Math.exp(-S / 8) : 0, In = me + rainIn[d], sink = In * (1 - 0.6 * froz[d]);
          W += sink; E += In - sink; if (W > cap) { E += W - cap; W = cap; }
          const want = pday[d] * (1 - cover) * (1 - 0.9 * froz[d]);
          const e1 = Math.min(E, want); E -= e1; evap = e1;
          const drink = Math.min(1, W / cap / 0.4), e2 = Math.min(W, (want - e1) * drink); W -= e2; evap += e2;
          if (E > eMax) { run += E - eMax; E = eMax; }
          const q = E * kOut; E -= q; run += q;
          const f = E > 1 ? 1 : drink, aim = warm[d] * ss(0.1, 0.7, f);
          g += (aim - g) / (aim > g ? 20 : 10);                             // grass browns in about 10 days, comes back in about 20 (estimates)
          aY += evap; rY += run;
          if (last) {
            const m = MOF[d]; r.pet[m] += pday[d]; r.aet[m] += evap; r.run[m] += run;
            r.snow[d] = S; r.water[d] = W; r.wet[d] = clamp((W + E) / cap, 0, 1); r.pond[d] = ss(4, 40, E) * (1 - cover) * thawed; r.green[d] = g * (1 - cover);
          }
        }
        res = Math.abs(S - S0) + Math.abs(W - W0) + Math.abs(E - E0) + Math.abs(g - g0) * 5;
        if (last) { r.aetYear = aY; r.runYear = rY; r.petYear = sum(r.pet); r.change = S + W + E - S0 - W0 - E0; r.years = yr + 1; break; }
      }
      return r;
    }
  
    /* a made-up climate. mean, range (warmest minus coldest month), rain a year, season −1 all of it in winter … +1 all in summer.
       Northern: July is warmest. The wet half-year has five rainy months. */
    function makeClimate(o) {
      const rain = Math.max(0, o.rain), s = clamp(o.season || 0, -1, 1), T = [], P = []; let ws = 0;
      const lobe = m => Math.max(0, Math.cos(TAU * (m - (s >= 0 ? 6 : 0)) / 12) - 1e-9);
      for (let m = 0; m < 12; m++) ws += lobe(m);
      for (let m = 0; m < 12; m++) { T.push(o.mean + o.range / 2 * Math.cos(TAU * (m - 6) / 12)); P.push(rain * ((1 - Math.abs(s)) / 12 + Math.abs(s) * lobe(m) / ws)); }
      return { T, P };
    }
  
    /* ============================================================
       5. ZONES. The Köppen–Geiger key as in Peel, Finlayson & McMahon (2007), 0 °C between C and D, cold (E) asked first.
       ============================================================ */
    const NORTH_SUMMER = [3, 4, 5, 6, 7, 8];
    function koppen(T, P, lat) {
      const MAT = mean(T), MAP = sum(P), hot = Math.max(...T), cold = Math.min(...T), Ps = [], Pw = [];
      for (let m = 0; m < 12; m++) ((NORTH_SUMMER.indexOf(m) >= 0) === (lat >= 0) ? Ps : Pw).push(P[m]);
      const dryS = Math.min(...Ps), wetS = Math.max(...Ps), dryW = Math.min(...Pw), wetW = Math.max(...Pw), Pdry = Math.min(...P), share = MAP > 0 ? sum(Ps) / MAP : 0.5;
      const Pth = 10 * (2 * MAT + (share >= 0.7 ? 28 : share <= 0.3 ? 0 : 14));      // the dry line, mm
      let code;
      if (hot < 10) code = hot > 0 ? 'ET' : 'EF';
      else if (MAP < Pth) code = 'B' + (MAP < Pth / 2 ? 'W' : 'S') + (MAT >= 18 ? 'h' : 'k');
      else if (cold >= 18) code = Pdry >= 60 ? 'Af' : Pdry >= 100 - MAP / 25 ? 'Am' : share < 0.5 ? 'As' : 'Aw';
      else {
        const C = cold > 0, two = dryS < 40 && dryS < wetW / 3 ? 's' : dryW < wetS / 10 ? 'w' : 'f';
        code = (C ? 'C' : 'D') + two + (hot >= 22 ? 'a' : T.filter(t => t >= 10).length >= 4 ? 'b' : !C && cold < -38 ? 'd' : 'c');
      }
      return { code, MAT, MAP, hot, cold, Pdry, share, Pth };
    }
    const BIG = { A: 'tropical', B: 'dry', C: 'mild', D: 'coldwinter', E: 'polar' };
    /* what grows there untouched. Broad-leaved wood gives way to conifers where the yearly average is under about 3 °C
       (Whittaker 1975, the edge of the northern forest) or the summer has under four months of 10 °C. */
    function zoneOf(T, P, lat) {
      const K = koppen(T, P, lat == null ? 45 : lat), c = K.code; let cover;
      if (c === 'EF') cover = 'ice'; else if (c === 'ET') cover = 'tundra';
      else if (c[0] === 'B') cover = c[1] === 'W' ? 'desert' : 'steppe';
      else if (c === 'Af' || c === 'Am') cover = 'rainforest'; else if (c[0] === 'A') cover = 'savanna';
      else if (c[2] === 'c' || c[2] === 'd' || (c[0] === 'D' && K.MAT < 3)) cover = 'conifer';
      else cover = c[1] === 's' ? 'scrub' : 'broadleaf';                    // dry summers: low evergreen bushes
      let big = BIG[c[0]];
      if (c[0] === 'E' || c[0] === 'D') {                                   // the key does not look at snow depth: where more falls than a year can melt, ice builds up
        let snow = 0, melt = 0; for (let m = 0; m < 12; m++) { snow += P[m] * cdf((1 - T[m]) / SDT); melt += 3.5 * DAYS[m] * above0(T[m]); }
        if (snow > melt) { cover = 'ice'; big = 'polar'; }
      }
      return { code: c, big, cover, dryLine: Math.max(0, K.Pth), mean: K.MAT, rain: K.MAP, hot: K.hot, cold: K.cold };
    }
    /* yearly average by latitude: Warren & Schneider (1979, J. Atmos. Sci. 36), measured, 10° belts of the north */
    const BELT = [26.4, 26.1, 22.9, 16.2, 8.8, 2.2, -5.1, -12.3, -16.9];          // 5°, 15° … 85°
    function zonalT(lat) { const x = clamp((Math.abs(lat) - 5) / 10, 0, 8), i = Math.min(7, Math.floor(x)); return lerp(BELT[i], BELT[i + 1], x - i); }
    /* the latitude where a yearly average of `m` is usual at sea level: how much sun such a place gets */
    function latOf(m) { if (m >= BELT[0]) return 5; for (let i = 0; i < 8; i++) if (m >= BELT[i + 1]) return 5 + 10 * (i + (BELT[i] - m) / (BELT[i] - BELT[i + 1])); return 85; }
    function zoneAt(o) { const c = makeClimate({ mean: o.mean, range: o.range, rain: o.rain, season: o.season || 0 }); return zoneOf(c.T, c.P, latOf(o.mean)); }
  
    /* how thickly each kind covers a cube of ground, 0..1. Worked out from the soil year (is there water when it is warm?) and the
       cold; then the kind that names the zone is made the leading one, so that the cube never contradicts the map. */
    const LEAD = { rainforest: 'tropical', savanna: 'grass', desert: 'sand', steppe: 'grass', scrub: 'scrub', broadleaf: 'broadleaf', conifer: 'conifer', tundra: 'moss', ice: 'ice' };
    function plantsOf(T, P, lat, depth) {
      depth = depth == null ? 100 : depth; lat = lat == null ? latOf(mean(T)) : lat;
      const S = soilYear({ T, P, lat, depth }), Z = zoneOf(T, P, lat), ai = S.petYear > 1 ? S.aetYear / S.petYear : 1, hot = Z.hot, cold = Z.cold;
      const room = ss(5, 60, depth), wood = ss(0.36, 0.72, ai) * ss(9, 13, hot) * room;       // trees: water most of the warm season, a warmest month over 10 °C, room for roots
      const trop = ss(15, 19, cold), needle = clamp(ss(6, 1, Z.mean) + ss(14, 11, hot), 0, 1) * (1 - trop);
      const pondMean = mean(S.pond), grow = ss(5, 12, hot), scr = Z.cover === 'scrub' ? 1 : 0;
      const d = {
        cactus: (1 - 0.8 * scr) * ss(0.13, 0.22, ai) * ss(0.5, 0.36, ai) * ss(12, 18, Z.mean) * ss(-4, 4, cold),
        grass: ss(0.12, 0.36, ai) * grow * (1 - 0.75 * wood),
        broadleaf: wood * (1 - trop) * (1 - needle) * (1 - 0.6 * scr), conifer: wood * needle, tropical: wood * trop,
        scrub: scr * ss(0.15, 0.4, ai) * room, moss: ss(-1, 2.5, hot) * ss(14, 8, hot) * ss(0.2, 0.6, ai) + 0.35 * needle * wood,
        pond: clamp(pondMean * 2.2, 0, 1) * (hot > 0 ? 1 : 0), sand: 0, ice: Z.cover === 'ice' ? 1 : 0
      };
      if (d.ice) for (const k in d) if (k !== 'ice') d[k] = 0;
      const lead = LEAD[Z.cover];
      if (depth >= 60 && lead !== 'sand' && lead !== 'ice') { let o = 0; for (const k of ['cactus', 'grass', 'broadleaf', 'conifer', 'tropical', 'scrub', 'moss']) if (k !== lead) o = Math.max(o, d[k]); d[lead] = Math.max(d[lead], 0.3, Math.min(1, o + 0.05)); }
      if (lead === 'sand') { d.grass = Math.min(d.grass, 0.15); d.cactus = Math.min(d.cactus, 0.3); }
      for (const k in d) d[k] = clamp(d[k], 0, 1);
      const cover = 1 - (1 - d.cactus * 0.3) * (1 - d.grass) * (1 - d.broadleaf) * (1 - d.conifer) * (1 - d.tropical) * (1 - d.scrub * 0.7) * (1 - d.moss) * (1 - d.pond);
      d.sand = d.ice ? 0 : clamp(1 - cover, 0, 1);
      return d;
    }
  
    /* ============================================================
       6. SET-UP 4: AN INVENTED COUNTRY, 3,000 km west–east by 2,000 km south–north, sea at both ends.
       Along each west–east row the water vapour W (mm in the column) obeys, steady, for each month:
           d/dx(u W − K dW/dx) = evaporation − rain
       u  mean drift of the moist air, 3.2 m/s at wind 1; K  mixing by passing storms, 4·10⁵ m²/s at wind 1, 10⁵ with no wind.
       rain = BG·B(latitude, month)·W/τ x (dampness/0.75)³, τ = 8.9 days, the average time water stays in the air
              (van der Ent & Tuinenburg 2017); less on slopes where the air sinks
            + EPS·u·slope·W/2200 m where the air is pushed uphill (upslope rain, Smith 1979), blown on by u x 2,000 s before
              it lands (a delay of 1,800–2,400 s fits Oregon: Smith, Barstad & Bonneau 2005).
       Land gives back 82 % of its gentle rain and 15 % of the mountain rain; the sea keeps its air damp. Each row is one
       three-diagonal set of equations, so water in − water out balances exactly.
       EPS, BG, B, the give-back shares, u and K are FITTED numbers, not measured ones: chosen so that latitude 45° with a 1.5–2 km range near the
       west coast comes out near Oregon: Newport 1,709 mm, Redmond 215 mm (NOAA normals 1991–2020), and about 43 % of the
       vapour is lost crossing the range (Smith et al. 2005).
       Temperature: latitude (Warren & Schneider), 6.5 °C colder per km, seasons wider far from the sea the wind comes from.
       ============================================================ */
    const NX = 72, NYC = 44, LX = 3000, LY = 2000, DX = LX / NX * 1000, HV = 2200, TAUW = 8.9 * 86400, EPS = 0.7, U0 = 3.2, LEE = 25, BG = 1.65, BACK = 0.82, RHO = 0.75, KMDEG = 111.2;
    const VTAB = (() => { const o = new Float64Array(801); for (let i = 0; i <= 800; i++) { const T = -60 + i * 0.125, e = 6.112 * Math.exp(17.62 * T / (243.12 + T)); o[i] = 216.7 * e / (T + 273.15) * HV / 1000; } return o; })();
    /* the most water the air column can hold, mm: saturated at the ground, thinning by e every 2.2 km (Magnus formula) */
    function capOf(T) { const x = clamp((T + 60) * 8, 0, 799.99), i = x | 0; return VTAB[i] + (VTAB[i + 1] - VTAB[i]) * (x - i); }
    function coast(y) { return { w: 330 + 60 * Math.sin(TAU * (1.3 * y + 0.1)) + 28 * Math.sin(TAU * (3.7 * y + 0.35)), e: LX - 330 + 60 * Math.sin(TAU * (1.1 * y + 0.62)) + 28 * Math.sin(TAU * (4.1 * y + 0.8)) }; }
    function crestAt(y, mx) { const c = coast(y); return lerp(c.w + 190, c.e - 190, clamp(mx, 0, 1)) + 30 * Math.sin(TAU * (1.6 * y + 0.25)) + 12 * Math.sin(TAU * (4.3 * y)); }
    /* ground height in metres, 0 at sea; x, y in km from the south-west corner */
    function groundAt(xk, yk, mx, h) {
      const y = yk / LY, c = coast(y), dc = Math.min(xk - c.w, c.e - xk); if (dc <= 0) return 0;
      const g = (xk - crestAt(y, mx)) / 85, tall = 0.9 + 0.1 * Math.sin(TAU * (2.6 * y + 0.1));
      return 10 + 150 * ss(0, 700, dc) + h * 1000 * tall * Math.exp(-g * g / 2) * ss(0, 90, dc);
    }
    const memoC = memo(24);
    function country(o) {
      const mx = clamp(o.mx == null ? 0.5 : o.mx, 0, 1), h = clamp(o.h == null ? 2 : o.h, 0, 4), east = o.wind === 'E', ws = clamp(o.wspeed == null ? 1 : o.wspeed, 0, 2), lat0 = o.lat == null ? 45 : o.lat;
      const A = memoC([h > 0 ? mx.toFixed(4) : 0, h.toFixed(3), east && ws > 0 ? 'E' : 'W', ws.toFixed(3), lat0.toFixed(2)].join('|'), () => solve(mx, h, east, ws, lat0));
      if (o.month == null || o.month === 'year') return A.year;
      return A.months[clamp(Math.round(o.month), 0, 11)] || (A.months[o.month] = A.pick(o.month));
    }
    function solve(mx, h, east, ws, lat0) {
      const N = NX * NYC, z = new Float64Array(N), land = new Array(N), cont = new Float64Array(N), latR = new Float64Array(NYC);
      const T12 = new Float64Array(N * 12), R12 = new Float64Array(N * 12), V12 = new Float64Array(N * 12), B12 = [];
      const u = (east ? -1 : 1) * U0 * ws, K = (1 + 3 * ws) * 1e5, drift = Math.exp(-DX / Math.max(1, Math.abs(u) * 2000)), wWind = 0.7 * Math.min(1, ws);
      for (let j = 0; j < NYC; j++) {
        const yk = (j + 0.5) * LY / NYC, c = coast(yk / LY); latR[j] = lat0 + (yk - LY / 2) / KMDEG;
        for (let i = 0; i < NX; i++) {
          const xk = (i + 0.5) * LX / NX, k = j * NX + i, dw = xk - c.w, de = c.e - xk, near = Math.min(dw, de);
          z[k] = groundAt(xk, yk, mx, h); land[k] = near > 0;
          cont[k] = near > 0 ? 1 - Math.exp(-(wWind * (east ? de : dw) + (1 - wWind) * near) / 600) : 0;
        }
      }
      const a = new Float64Array(NX), b = new Float64Array(NX), cc = new Float64Array(NX), dd = new Float64Array(NX), W = new Float64Array(NX), cap = new Float64Array(NX), kb = new Float64Array(NX), ko = new Float64Array(NX), gb = new Float64Array(NX), damp = new Float64Array(NX).fill(RHO);
      const kd = K / DX / DX, ka = u / 2 / DX, sea = 1 / (1.5 * 86400);
      for (let m = 0; m < 12; m++) {
        const sun = Math.cos(TAU * (m - 6) / 12), hs = Math.max(0, sun), hw = Math.max(0, -sun), sec = DAYS[m] * 86400; let wIn = 0, wOut = 0, ev = 0, rn = 0;
        for (let j = 0; j < NYC; j++) {
          const L = latR[j], Lp = Math.max(0, L), Z = zonalT(L), r0 = j * NX, o = m * N + r0;
          // rain belts: the tropical one follows the Sun, storms run near 50° (nearer the equator in winter), dry sinking air between
          const itcz = 5 + 11 * sun, B = 0.22 + 1.5 * Math.exp(-(((L - itcz) / 10) ** 2)) + (1 + 0.35 * hw - 0.25 * hs) * Math.exp(-(((L - 51 - 4 * sun) / 14) ** 2)) + 0.25 * ss(55, 75, L), Bs = 0.55 * hs * Math.exp(-(((L - 44) / 14) ** 2));
          for (let i = 0; i < NX; i++) {
            const k = r0 + i, c = cont[k], t = Z + Math.min(21, Lp * (0.075 + 0.26 * c)) * sun - 2 * c * clamp((L - 25) / 15, 0, 1);
            T12[o + i] = t - 0.0065 * z[k]; cap[i] = capOf(t);
            const sl = i > 0 && i < NX - 1 ? (z[k + 1] - z[k - 1]) / 2 / DX * (u >= 0 ? 1 : -1) : 0, up = sl > 0 ? sl : 0, dn = sl < 0 ? -sl : 0;
            ko[i] = EPS * Math.abs(u) * up / HV; gb[i] = BG * (B + Bs * c) / TAUW * (dn > 1e-4 ? Math.exp(-LEE * dn * Math.min(1, ws)) : 1);
            W[i] = damp[i] * cap[i];
          }
          for (let it = j ? 1 : -2; it < 3; it++) {              // starts from the dampness of the row before
            // each cell: −(ka+kd) W[i−1] + (2kd + sinks) W[i] + (ka−kd) W[i+1] = source
            b[0] = 1; cc[0] = 0; dd[0] = RHO * cap[0];
            for (let i = 1; i < NX - 1; i++) {
              const rh = W[i] / cap[i] / RHO; kb[i] = gb[i] * Math.min(2.5, rh * rh * rh); const isL = land[r0 + i];
              const A1 = -(ka + kd), C1 = ka - kd, D1 = 2 * kd + kb[i] * (isL ? 1 - BACK : 1) + ko[i] * (isL ? 0.85 : 1) + (isL ? 0 : sea), q = A1 / b[i - 1];
              b[i] = D1 - q * cc[i - 1]; cc[i] = C1; dd[i] = (isL ? 0 : sea * RHO * cap[i]) - q * dd[i - 1];
            }
            W[NX - 1] = RHO * cap[NX - 1];
            for (let i = NX - 2; i > 0; i--) W[i] = (dd[i] - cc[i] * W[i + 1]) / b[i];
            W[0] = dd[0];
          }
          for (let i = 0; i < NX; i++) damp[i] = W[i] / cap[i];
          let cloud = 0;
          const s = east ? -1 : 1;
          for (let n = 1; n < NX - 1; n++) {
            const i = east ? NX - 1 - n : n, k = r0 + i, g = kb[i] * W[i], up = ko[i] * W[i], all = cloud + up, last = n === NX - 2, fall = last ? all : all * (1 - drift);
            cloud = all - fall; const R = (g + fall) * sec; R12[o + i] = R; V12[o + i] = W[i];
            rn += R; ev += (land[k] ? BACK * g + 0.15 * up : sea * (RHO * cap[i] - W[i])) * sec;
          }
          R12[o] = R12[o + 1]; R12[o + NX - 1] = R12[o + NX - 2]; V12[o] = W[0]; V12[o + NX - 1] = W[NX - 1];
          wIn += (ka * (W[0] + W[1]) + kd * (W[0] - W[1])) * sec; wOut += (ka * (W[NX - 2] + W[NX - 1]) + kd * (W[NX - 2] - W[NX - 1])) * sec;
        }
        B12.push([wIn / NYC, wOut / NYC, ev / NYC, rn / NYC]);
      }
      // shares are always of the whole year
      const T = new Float64Array(N), R = new Float64Array(N), V = new Float64Array(N), P = new Array(12); let nl = 0, dry = 0, wet = 0, arid = 0;
      for (let m = 0; m < 12; m++) for (let k = 0, q = m * N; k < N; k++) { T[k] += T12[q + k] * DAYS[m] / 365; R[k] += R12[q + k]; V[k] += V12[q + k] * DAYS[m] / 365; }
      for (let k = 0; k < N; k++) if (land[k]) { nl++; if (R[k] < 400) dry++; if (R[k] >= 800) wet++; if (R[k] < 20 * T[k] + 140) arid++; }
      const toB = f => ({ in: f[0], out: f[1], evap: f[2], rain: f[3] }), tot = [0, 1, 2, 3].map(q => sum(B12.map(v => v[q])));
      const base = { nx: NX, ny: NYC, z, land, lat: latR, dryShare: dry / nl, wetShare: wet / nl, aridShare: arid / nl, p: { mx, h, wind: east ? 'E' : 'W', wspeed: ws, lat: lat0 } };
      return { year: Object.assign({ T, rain: R, vapour: V, budget: toB(tot) }, base), months: {}, pick: m => Object.assign({ T: T12.slice(m * N, m * N + N), rain: R12.slice(m * N, m * N + N), vapour: V12.slice(m * N, m * N + N), budget: toB(B12[m]) }, base) };
    }
    /* what the dry land (under 400 mm a year) does between two settings: 'grows' | 'shrinks' | 'same' | 'allwet' */
    function dryChange(p1, p2) {
      const a = country(Object.assign({}, p1, { month: 'year' })).dryShare, b = country(Object.assign({}, p2, { month: 'year' })).dryShare, d = b - a;
      return { from: a, to: b, change: d, word: Math.abs(d) < 0.03 ? 'same' : b < 0.02 ? 'allwet' : d > 0 ? 'grows' : 'shrinks' };
    }
    /* one west–east row as a profile */
    function slice(c, row) {
      const j = clamp(Math.round(row), 0, c.ny - 1), o = { row: j, lat: c.lat[j], x: [], z: [], T: [], rain: [], vapour: [], land: [] };
      for (let i = 0; i < c.nx; i++) { const k = j * c.nx + i; o.x.push((i + 0.5) * LX / c.nx); o.z.push(c.z[k]); o.T.push(c.T[k]); o.rain.push(c.rain[k]); o.vapour.push(c.vapour[k]); o.land.push(c.land[k]); }
      return o;
    }
  
    return {
      STATIONS, SK, DAYS, MSTART, MON, monthOf, REAL_FITS, harmonics, seasonal, dayCurve, genYear, snowpack, stats, monthly, mean, sum, sdOf, gap,
      pile, tiltTarget, field, rake, fits,
      sunTop, soilYear, makeClimate, koppen, zoneOf, zoneAt, plantsOf, zonalT, latOf,
      country, dryChange, slice, groundAt, crestAt, coast, capOf
    };
  })();

  /* ============================================================
     THE EXPERIMENT — set-ups, settings, the run
     ============================================================ */
  const M = M1, { STATIONS, MON } = M, PI = Math.PI;
  const SETUPS = [
    { value: 'weathervsclimate', label: 'One freak day on the balance', teaches: ['E1.1'] },
    { value: 'build', label: 'Ten thousand days in a field', teaches: ['E1.2'] },
    { value: 'graphs', label: 'A climate graph you can walk along', teaches: ['E1.3'] },
    { value: 'maps', label: 'Move the mountains, redraw the map', teaches: ['E1.4'] },
    { value: 'zones', label: 'Every climate in one garden', teaches: ['E1.5'] }
  ];
  const BASE = { setup: 'weathervsclimate',
    town: 'chicago', n: 930, freakT: 15, freakN: 1, warm: 0, pivot: 6, rival: 'none', units: 'C',
    place: 'chicago', glass: 0, nr: 30, from: 1, tol: 1, seed: 13,
    twA: 'own', twB: 'own', mmA: 500, seA: -1, mmB: 500, seB: 1, hot: 23, cold: 1, depth: 100, month: 0, names: true,
    mx: 0.5, h: 2, wind: 'W', wspeed: 1, lat: 40, sheet: 'none', px: 0.30, py: 0.62, qx: 0.72, qy: 0.62,
    aT: 24, aP: 150, bT: -11, bP: 150, range: 1, dT: 0, wet: 1, flag: 'denver' };
  const preset = o => Object.assign({}, BASE, o);
  const is = (...a) => S => a.indexOf(S.p.setup) >= 0;
  const f0 = v => v.toFixed(0), f1 = v => v.toFixed(1), f2 = v => v.toFixed(2), neg = s => String(s).replace('-', '−');
  const deg = (p, v, d) => neg((p.units === 'F' ? v * 9 / 5 + 32 : v).toFixed(d == null ? 1 : d)) + (p.units === 'F' ? ' °F' : ' °C');
  const degD = (p, v, d) => neg((p.units === 'F' ? v * 9 / 5 : v).toFixed(d == null ? 1 : d)) + (p.units === 'F' ? ' °F' : ' °C');
  const nameOf = k => STATIONS[k].name.replace(/ \(.*/, '');
  const hash = (i, j, k) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul((k || 0) | 0, 1440662683) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

  const HOME = { weathervsclimate: [-1.57, 0.10], build: [-1.62, 0.46], graphs: [-1.57, 0.16], maps: [-1.62, 0.72], zones: [-1.57, 0.50] };
  function setup(S) {
    const p = S.p;
    if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: HOME[p.setup][0], phi: HOME[p.setup][1], dist: 6, target: [0, 0, 0.5], fov: 0.66 }); S.camFor = p.setup; S.cam.minDist = 1.2; S.cam.maxDist = 16; S.fk = null; S.ck = null; }
    S.ta = 0;
    if (p.setup === 'weathervsclimate') setBeam(S);
    if (p.setup === 'build') setField(S);
    if (p.setup === 'graphs') { S.mf = p.month; S.held0 = 0; S.gd = null; }
    if (p.setup === 'maps') { S.mx0 = p.mx; S.dry0 = M.country({ mx: p.mx, h: p.h, wind: p.wind, wspeed: p.wspeed, lat: p.lat, month: 'year' }).dryShare; S.wt = 0; }
    if (p.setup === 'zones') { S.gr = 0; }
  }
  function step(S, dt) {
    const p = S.p; S.ta += dt;
    if (p.setup === 'weathervsclimate') stepBeam(S, dt);
    else if (p.setup === 'build') stepField(S, dt);
    else if (p.setup === 'graphs') { if (!S.drag && S.mf < 11.99 && S.ta > 1) { S.mf = Math.min(11.99, S.mf + dt * 0.5); p.month = Math.round(S.mf * 100) / 100; } }
    else if (p.setup === 'maps') S.wt += dt;
    else S.gr = Math.min(20, S.gr + dt * 2);
  }

  /* ---------------- 1 · the balance ----------------
     The balls fall (10 s for a full beam), the student slides the wedge until the beam is level, the freak
     days fall, and the beam must be level once more. Two flags on the rail keep both balance points. */
  const TX = t => (t + 5) * 0.045, XT = x => x / 0.045 - 5;                // the beam: 4.5 cm for each degree, −45 to 35 °C
  const LEVEL = 0.3;                                              // °C: near enough for the beam to come to rest level
  function setBeam(S) {
    const p = S.p, sig = [p.town, p.n, p.seed].join(); p.n = Math.round(p.n);
    S.pile = M.pile({ town: p.town, n: p.n, warm: 0, freakT: p.freakT, freakN: 0, seed: p.seed }); S.mean0 = S.pile.mean;
    if (S.fk === sig && S.flag0 != null) { S.stage = 'hang'; S.hang = 0; S.fall = 0; S.flag1 = null; }        // same pile: only the freak days are thrown again
    else { S.fk = sig; S.k = 0; S.stage = 'pour'; S.flag0 = null; S.flag1 = null; S.fall = 0; S.hang = 0; S.tilt = 0; S.om = 0; }
    S.sky = { c: 0.5, s: 0 };
  }
  const meanNow = S => { const p = S.p, m0 = S.mean0 + p.warm; return S.stage === 'fell' || S.stage === 'told' ? (m0 * p.n + p.freakT * p.freakN) / (p.n + p.freakN) : m0; };
  const moved = S => { const p = S.p; return p.freakN * (p.freakT - S.mean0 - p.warm) / (p.n + p.freakN); };
  function stepBeam(S, dt) {
    const p = S.p, rate = Math.max(1.2, p.n / 10);
    if (S.stage === 'pour') { S.k = Math.min(p.n, S.k + dt * rate); if (S.k >= p.n) { S.hang += dt; if (S.hang > 0.9) { S.stage = 'level'; S.hang = 0; } } }
    else {
      const off = meanNow(S) - p.pivot, goal = clamp(off * 0.05, -0.10, 0.10);
      S.om += (90 * (goal - S.tilt) - 7 * S.om) * dt; S.tilt = clamp(S.tilt + S.om * dt, -0.105, 0.105);
      const still = Math.abs(off) < LEVEL && !S.drag ? (S.rest = (S.rest || 0) + dt) : (S.rest = 0);
      if (S.stage === 'level' && still > 0.7) { p.pivot = Math.round(meanNow(S) * 100) / 100; S.flag0 = meanNow(S); S.stage = 'hang'; S.hang = 0; }
      else if (S.stage === 'hang') { if (p.freakN < 1) { S.stage = 'told'; S.flag1 = S.flag0; } else { S.hang += dt; if (S.hang > 1.4) { S.stage = 'fell'; S.fall = 0; S.rest = 0; } } }
      else if (S.stage === 'fell') { S.fall += dt; if (S.fall > 1.6 && still > 0.7) { S.flag1 = meanNow(S); p.pivot = Math.round(meanNow(S) * 100) / 100; S.stage = 'told'; } }
      else if (S.stage === 'told') { S.flag1 = meanNow(S); }
    }
    const d = S.pile.balls[Math.min(p.n - 1, Math.floor(S.k))], q = S.stage === 'pour' ? d : S.pile.balls[Math.floor(S.ta / 3) % p.n];
    const wetDay = q.P > 0.5, c = wetDay ? 0.95 : 0.25 + 0.5 * hash(q.y, q.d, 4), e = 1 - Math.exp(-dt / 1.5); S.sky.c += (c - S.sky.c) * e; S.sky.s += ((wetDay && q.T < 1 ? 1 : 0) - S.sky.s) * e;
  }

  /* ---------------- 2 · the field ----------------
     Thirty rows of 365 posts. The rake levels the years it is given into one ribbon; the ribbon's month
     averages are a sheet of glass; the student carries the glass through the rows. */
  function setField(S) {
    const p = S.p, k = [p.place, p.seed].join(); if (S.ck !== k) { if (S.ck) p.glass = 0; S.ck = k; S.rise = 0; S.seen = []; S.gl = p.glass; S.took = 0; }
    p.nr = Math.min(p.nr, 31 - p.from); S.F = M.field({ town: p.place, seed: p.seed }); refit(S);
  }
  function refit(S) { const p = S.p, k = [p.place, p.seed, p.from, p.nr, p.tol].join(); if (S.rk === k) return; S.rk = k; const o = { town: p.place, seed: p.seed, from: p.from - 1, n: p.nr, tol: p.tol }; S.R = M.rake(o); S.fit = M.fits(o); }
  function stepField(S, dt) {
    const p = S.p; S.rise = Math.min(30, S.rise + dt * 5); if (S.rise < 30) return;
    if (!S.took && S.ta > 8 && p.glass < 30) p.glass = Math.min(30, p.glass + dt * 1.1);           // left alone, the glass drifts on through the years
    S.gl += (p.glass - S.gl) * (1 - Math.exp(-dt * 12)); for (let i = 1; i <= Math.min(30, Math.floor(S.gl + 0.3)); i++) S.seen[i - 1] = 1;
  }
  const nSeen = S => { let n = 0; for (let i = 0; i < 30; i++) if (S.seen[i]) n++; return n; }, nFit = S => { let n = 0; for (let i = 0; i < 30; i++) if (S.seen[i] && S.fit[i].ok) n++; return n; }, allFit = S => S.fit.filter(f => f.ok).length;

  /* ---------------- 3 · two hills ---------------- */
  const YC = {};
  function hillOf(p, b) {
    const tw = b ? p.twB : p.twA, k = [tw, b ? p.mmB : p.mmA, b ? p.seB : p.seA, p.hot, p.cold, p.depth].join();
    if (YC[k]) return YC[k]; const st = tw === 'own' ? null : STATIONS[tw], c = st ? { T: st.T, P: st.P } : M.makeClimate({ mean: (p.hot + p.cold) / 2, range: p.hot - p.cold, rain: b ? p.mmB : p.mmA, season: b ? p.seB : p.seA });
    const y = M.soilYear({ T: c.T, P: c.P, lat: st ? st.lat : 40, depth: p.depth }), ks = Object.keys(YC); if (ks.length > 60) delete YC[ks[0]];
    return (YC[k] = Object.assign({ T: c.T, P: c.P, name: st ? st.name.replace(/ \(.*/, '') : null, total: c.P.reduce((a, v) => a + v, 0), mean: c.T.reduce((a, v) => a + v, 0) / 12 }, { y }));
  }
  const dayOf = mf => Math.min(364, Math.floor(clamp(mf, 0, 11.999) / 12 * 365));
  /* ---------------- 4 · the country ---------------- */
  const land = (p, o) => M.country(Object.assign({ mx: p.mx, h: p.h, wind: p.wind, wspeed: p.wspeed, lat: p.lat, month: 'year' }, o));
  /* ---------------- 5 · the garden ---------------- */
  const rangeOf = (mean, k) => k * clamp(4 + 0.95 * (27 - mean), 3, 31);     // °C between the warmest and coldest month: hot places lie near the equator, where the seasons are small
  const CUB = {}, cubeOf = (p, b) => { const t = b ? p.bT : p.aT, k = [t, p.range, b ? p.bP : p.aP].join(); if (!CUB[k]) { const la = M.latOf(t), c = M.makeClimate({ mean: t, range: rangeOf(t, p.range), rain: b ? p.bP : p.aP, season: 0 }), z = M.zoneOf(c.T, c.P, la); CUB[k] = { T: c.T, P: c.P, z, pl: M.plantsOf(c.T, c.P, la, 80), pet: M.soilYear({ T: c.T, P: c.P, lat: la, depth: 80 }).petYear }; } return Object.assign({}, CUB[k], { rain: b ? p.bP : p.aP, mean: t }); };

  /* ============================================================
     THE STAGES
     ============================================================ */
  function drawStage(S, g) { ({ weathervsclimate: drawBeam, build: drawField, graphs: drawHills, maps: drawMap, zones: drawGarden })[S.p.setup](S, g); }
  const UP = [Math.PI / 2, 0, 0];
  const WHITE = '#F4F7FB', COOL = '#7CC8FF', HOT = '#FFB27A', GOOD = '#7CF0B0';

  /* ball size and slots: columns as wide as a ball, eight or fewer deep; the same size on both beams */
  const BD = 0.27, ZB = 0.62;                                    // the tray's depth; its floor above the ground
  function slots(pile, d) { const rows = Math.max(1, Math.floor(BD / d)), C = {}, out = []; pile.balls.forEach(b => { const j = Math.round(TX(b.T) / d), n = C[j] || 0; C[j] = n + 1; const l = Math.floor(n / rows), r = n % rows; out.push([j * d + (l % 2 ? d * 0.12 : -d * 0.12), (r - (rows - 1) / 2) * d, d * 0.5 + l * d * 0.90]); }); out.top = C; out.rows = rows; return out; }
  function ballSize(p) { const pk = t => { const H = {}; M.pile({ town: t, n: p.n, warm: 0, freakT: 0, freakN: 0, seed: p.seed }).balls.forEach(b => { const k = Math.round(b.T); H[k] = (H[k] || 0) + 1; }); return Math.max(...Object.values(H)); }, m = Math.max(pk(p.town), p.rival !== 'none' ? pk(p.rival) : 1); return clamp(Math.cbrt(0.55 * 0.045 * BD / m), 0.018, p.n <= 40 ? 0.09 : 0.052); }
  function tray(K, inn, lab) {
    const A = A3(); K.box([3.72, BD + 0.06, 0.06], 'wood', { in: inn, at: [0, 0, -0.03], bevel: 0.008 }); K.box([3.74, 0.016, 0.135], 'brass', { in: inn, at: [0, -BD / 2 - 0.036, -0.035], bevel: 0.003 });
    const pl = K.screen(3.70, 0.125, { in: inn, at: [0, -BD / 2 - 0.0455, -0.035], rot: UP, px: 4096, lit: false }); inn.scale0 = u => pl.paint('s' + u, (x, W, H) => { x.fillStyle = '#F2EDE0'; x.fillRect(0, 0, W, H); x.fillStyle = '#1E2630'; x.textAlign = 'center'; x.textBaseline = 'middle'; const X = t => (TX(t) + 1.85) / 3.70 * W; for (let t = -45; t <= 35; t++) { const b = t % 10 === 0, m = t % 5 === 0; x.fillRect(X(t) - (b ? 2.5 : 1.2), 0, b ? 5 : 2.4, H * (b ? 0.34 : m ? 0.26 : 0.15)); } if (u === 'F') { x.font = '700 ' + H * 0.62 + 'px ' + A.SANS; for (let f = -40; f <= 90; f += 10) x.fillText(neg(f) + (f === 50 ? ' °F' : ''), X((f - 32) * 5 / 9), H * 0.68); } else { x.font = '700 ' + H * 0.62 + 'px ' + A.SANS; for (let t = -40; t <= 30; t += 10) x.fillText(neg(t) + (t === 0 ? ' °C' : ''), X(t), H * 0.68); } });
    [-1, 1].forEach(s => K.box([3.70, 0.006, 0.66], 'glass', { in: inn, at: [0, s * (BD / 2 + 0.012), 0.33], bevel: 0, order: 6, m: { opacity: 0.05, side: K.T.FrontSide } })); [-1.85, 1.85].forEach(x => K.box([0.014, BD + 0.05, 0.66], 'wood', { in: inn, at: [x, 0, 0.33], bevel: 0.003 })); K.rod([-1.85, -BD / 2 - 0.012, 0.662], [1.85, -BD / 2 - 0.012, 0.662], 0.006, 'brass', { in: inn }); void lab; return pl;
  }
  function drawBeam(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), two = p.rival !== 'none', d = ballSize(p), nar = g.w < 640, P0 = S.pile;
    const sc = G.scene(S, ['beam', p.town, p.rival, p.n, p.seed].join('|'), K => {
      const T = K.T, cold = STATIONS[p.town].T[0] < 3, sky = K.sky({ elevation: 24, azimuth: 215, clouds: 0.5, haze: 0.9, r: 60 });
      /* the shore: snow or grass in front, a lake with ice along its edge, a city beyond */
      const G0 = cold ? '#E9EFF5' : '#8FA765', h = (u, v) => { const x = (u - .5) * 26, y = (v - .5) * 9 - .4, sh = A.sm(1.7, 3.0, y + .5 * Math.sin(x * .7)); return .10 * A.fbm(x * .8 + 9, y * .8 + 9, 4, 3) * (1 - sh) * A.sm(.35, 1.2, Math.abs(y) + .2) - sh * .28 - .05; };
      K.terrain(26, 9, 200, 90, h, (u, v, z, s) => { const x = (u - .5) * 26, y = (v - .5) * 9, n = A.fbm(x * 3, y * 3, 3, 7); return cold ? A.css(D3().mix3([222, 231, 242], [250, 252, 255], n)) : A.css([118 + 50 * n - 200 * s, 142 + 40 * n - 160 * s, 84 + 26 * n - 120 * s]); }, { at: [0, -.4, 0], cast: false }); void G0;
      const sea = D3().sea(K, 60, 24, { at: [0, 13.6, -.16], m: { color: cold ? '#54798C' : '#2F7FA0', opacity: .94 } });
      if (cold) { const ic = K.swarm(90, new T.CylinderGeometry(1, 1.04, .05, 7).rotateX(PI / 2), 'matt', { m: { color: '#EEF5FA', roughness: .7 }, cast: false }); for (let i = 0; i < 90; i++) { const y = 2.6 + 4.5 * Math.pow(A.hash(i, 2, 5), 1.6), s = .10 + .34 * A.hash(i, 3, 5); ic.at(i, (A.hash(i, 1, 5) - .5) * 17, y, -.15, [s, s * .75, .8]); } ic.done(); }
      if (p.town === 'chicago') A.skyline(K, { at: [0, 12.5, -.15], w: 17, h: 3.0, n: 46, tint: '#A9BACB' }); else { const hl = K.mesh(new T.SphereGeometry(1, 48, 16), 'matt', { at: [-3, 15, -1.4], cast: false, m: { color: cold ? '#C9D7E3' : '#7F9A8A', roughness: 1 } }); hl.scale.set(16, 3, 2.6); }
      const tr = []; for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; tr.push([s * (3.0 + 5.5 * A.hash(i, 1, 8)), 1.0 - 1.4 * A.hash(i, 2, 8) + .5, -.03, .8 + .7 * A.hash(i, 3, 8), cold ? 0 : i % 3 ? 1 : 0]); } D3().trees(K, tr);
      /* the balance: a rail, a wedge that rides it, a beam with its tray */
      K.box([3.9, .34, .05], 'castIron', { at: [0, 0, .045], bevel: .01 }); K.box([3.9, .05, .03], 'steel', { at: [0, -.10, .082], bevel: .004 }); K.box([3.9, .05, .03], 'steel', { at: [0, .10, .082], bevel: .004 }); [-1.7, 1.7].forEach(x => K.box([.22, .62, .07], 'castIron', { at: [x, 0, .02], bevel: .012 }));
      [-1.78, 1.78].forEach(x => { K.cyl(.035, .295, 'castIron', { at: [x, 0, .07] }); K.cyl(.05, .035, 'rubber', { at: [x, 0, .36] }); });
      const wd = K.group(); A.wedge(K, .22, .30, ZB - .15, { in: wd, at: [0, 0, .09], mat: 'steel' }); K.box([.26, .34, .035], 'gloss', { in: wd, at: [0, 0, .105], bevel: .006, m: { color: '#2B5FA8' } });
      const out = K.group(), inn = K.group({ in: out }); tray(K, inn); K.keep(inn, 0, 0, 0);
      const sw = K.swarm(p.n, .5 * d, 'gloss', { in: inn, seg: p.n > 400 ? 12 : 22, m: { color: '#FFFFFF', roughness: .32, clearcoat: .6 } }), SL = slots(P0, d); P0.balls.forEach((b, i) => { sw.tint(i, A.css(A.tcol(b.T))); }); sw.done(0);
      const fk = K.swarm(100, .5 * Math.max(d, .034), 'gloss', { in: inn, seg: 20, m: { color: '#E0218A', roughness: .2, clearcoat: 1, emissive: '#7A0F4A', emissiveIntensity: .35 } }); fk.done(0);
      /* the crane that holds the freak days over their place */
      const cr = K.group(); K.rod([0, .42, .05], [0, .42, 1.86], .018, 'steel', { in: cr }); K.box([.16, .16, .04], 'castIron', { in: cr, at: [0, .42, .03], bevel: .006 }); K.rod([0, .42, 1.84], [0, 0, 1.84], .014, 'steel', { in: cr }); K.rod([0, 0, 1.84], [0, 0, 1.66], .004, 'steel', { in: cr }); K.lathe([[.001, .06], [.045, 0], [.052, -.02], [.047, -.02], [.040, 0], [.001, .05]], 'chrome', { in: cr, at: [0, 0, 1.62] });
      const flag = (c, y) => { const f = K.group(); K.rod([0, y, .09], [0, y, .34], .005, 'chrome', { in: f }); K.extrude([[0, 0], [.13, .035], [0, .07]], .004, 'gloss', { in: f, at: [0, y, .27], rot: UP, m: { color: c } }); return f; }, f0 = flag('#3D8BE8', -.21), f1 = flag('#F07A2B', -.235);
      const m1 = K.meter('BALANCE POINT', { at: [-.62, -.74, .02], rot: [0, 0, .12], w: .52, h: .30, tilt: .5 }), m2 = K.meter('DAYS ON THE BEAM', { at: [.62, -.74, .02], rot: [0, 0, -.12], w: .52, h: .30, tilt: .5 });
      const snow = D3().rain(K, 1400, { at: [0, 1.2], w: 9, d: 5.5, z0: -.02, z1: 4.4, snow: true, r: .011 });
      let B2 = null; if (two) { const b = K.group({ at: [0, .95, .92] }), i2 = K.group({ in: b }); tray(K, i2); i2.scale0(p.units); const P2 = M.pile({ town: p.rival, n: p.n, warm: 0, freakT: 0, freakN: 0, seed: p.seed }), s2 = K.swarm(p.n, .5 * d, 'gloss', { in: i2, seg: 12, m: { color: '#FFFFFF', roughness: .32, clearcoat: .6 } }), Q = slots(P2, d); P2.balls.forEach((q, i) => { s2.tint(i, A.css(A.tcol(q.T))); s2.at(i, Q[i][0], Q[i][1], Q[i][2]); }); [-1.6, 1.6].forEach(x => K.rod([x, 0, -.95], [x, 0, -.06], .035, 'castIron', { in: b })); A.wedge(K, .16, .28, .16, { in: b, at: [TX(P2.mean), 0, -.22], mat: 'steel' }); K.box([3.4, .10, .05], 'castIron', { in: b, at: [0, 0, -.245], bevel: .008 }); B2 = { s2, P2 }; }
      let done = 0;
      return s => {
        const q = s.p, Xp = TX(clamp(q.pivot, -44, 34)), A0 = s.k, rate = Math.max(1.2, q.n / 10), FT = .55; wd.position.x = Xp; out.position.set(Xp, 0, ZB); out.rotation.y = s.stage === 'pour' ? 0 : s.tilt; inn.position.set(-Xp, 0, 0); inn.scale0(q.units);
        const land = Math.max(0, Math.floor(A0 - FT * rate)); if (s.stage === 'pour' || done !== q.n || sw._w !== q.warm) { if (land < done || sw._w !== q.warm) done = 0; const wx = q.warm * .045; for (let i = done; i < Math.min(q.n, Math.ceil(A0)); i++) { const u = s.stage === 'pour' && q.n - A0 > 0 ? clamp((A0 - i) / (FT * rate), 0, 1) : 1, e = SL[i]; sw.at(i, e[0] + wx, e[1], e[2] + (1.75 - e[2]) * (1 - u * u)); } sw.done(Math.ceil(A0)); if (B2) B2.s2.done(Math.ceil(A0)); done = s.stage === 'pour' ? land : q.n; sw._w = q.warm; }
        const nf = Math.round(q.freakN), dd = Math.max(d, .034), show = s.stage === 'hang' || s.stage === 'fell' || s.stage === 'told', row = Math.max(1, Math.floor(BD / dd)), j = Math.round(TX(q.freakT) / d), base = (SL.top[j] ? Math.ceil(SL.top[j] / SL.rows) : 0) * d * .9; cr.visible = show && nf > 0; cr.position.x = TX(q.freakT); 
        if (show) for (let i = 0; i < nf; i++) { const z1 = base + dd * .5 + Math.floor(i / row) * dd * .9, y = (i % row - (row - 1) / 2) * dd, zt = 1.60 - ZB + Math.floor(i / 9) * dd * .5, u = s.stage === 'hang' ? 0 : s.stage === 'told' ? 1 : clamp((s.fall - .02 * i) / .5, 0, 1); fk.at(i, TX(q.freakT) + (u < 1 ? (i % 3 - 1) * dd * .6 * (1 - u) * (nf > 1 ? 1 : 0) : 0), lerp((Math.floor(i / 3) % 3 - 1) * dd * .6 * (nf > 1 ? 1 : 0), y, u), lerp(zt, z1, u * u)); } fk.done(show ? nf : 0);
        f0.visible = s.flag0 != null; if (f0.visible) f0.position.x = TX(s.flag0); f1.visible = s.flag1 != null && nf > 0; if (f1.visible) f1.position.x = TX(s.flag1);
        const lev = s.stage === 'hang' || s.stage === 'told' || (s.stage === 'fell' && Math.abs(meanNow(s) - q.pivot) < LEVEL), v = q.units === 'F' ? q.pivot * 1.8 + 32 : q.pivot; m1.show(s.stage === 'pour' ? '—' : lev ? neg(v.toFixed(2)) : neg(v.toFixed(1)), '°' + q.units, lev ? GOOD : '#FFD27A', s.stage === 'pour' ? 'beam held by its props' : lev ? 'level' : meanNow(s) > q.pivot ? 'tips down to the right' : 'tips down to the left'); m2.show(String(Math.floor(A0) + (s.stage === 'fell' || s.stage === 'told' ? nf : 0)), 'days', WHITE);
        sky.clouds(.25 + .6 * s.sky.c, s.ta * .012); snow.step(s.ta, cold ? s.sky.s : 0, .55, .12); sea.step(s.ta);
      };
    }, { id: 'beam' + two, focus: [0, .2, .5], radius: 2.7, light: [-.55, -.75, .85], env: .7, key: 2.2, frame: two ? [[-1.95, -.9, .0], [1.95, .95, 1.75]] : [[-1.95, -.85, .0], [1.95, .3, 1.72]], frameN: two ? [[-1.9, -.8, 0], [1.9, .9, 1.75]] : [[-1.9, -.9, 0], [1.9, .3, 1.75]], view: { theta: -PI / 2 + .02, phi: two ? .13 : .09 } });
    G.draw(g, S, sc, {}); const town = nameOf(p.town), Xp = TX(p.pivot), mv = S.flag1 != null ? S.flag1 - S.flag0 : 0;
    if (S.stage !== 'pour') G.handle(g, S, [Xp, -.20, .20], 'pivot'); if ((S.stage === 'hang' || S.stage === 'told') && p.freakN >= 1) G.handle(g, S, [TX(p.freakT), 0, 1.84], 'freak', { r: 11 });
    const LB = []; const top = Object.values(slots(P0, d).top).length; void top;
    if (!nar || S.stage === 'pour') LB.push({ at: [TX(-28), 0, ZB + .10], text: 'each ball is one January day', sub: 'blue is colder, red is warmer', side: 't' });
    if (S.stage === 'level' || S.stage === 'fell') LB.push({ at: [Xp, -.16, .42], text: 'slide the wedge', sub: 'until the beam is level', side: meanNow(S) > p.pivot ? 'r' : 'l', colour: '#FFE2A0' });
    if (S.flag0 != null && !A.held(S)) LB.push({ at: [TX(S.flag0), -.21, .31], text: 'before: ' + deg(p, S.flag0, 2), side: 'l', colour: '#9CCBFF' }); if (S.stage === 'told' && p.freakN >= 1) LB.push({ at: [TX(S.flag1) + .1, -.235, .31], text: 'after: ' + deg(p, S.flag1, 2), side: 'r', colour: '#FFB98A' });
    if ((S.stage === 'hang' || S.stage === 'fell' || S.stage === 'told') && p.freakN >= 1) LB.push({ at: S.stage === 'told' ? [TX(p.freakT), -.1, ZB + .06] : [TX(p.freakT), 0, 1.62], text: (p.freakN > 1 ? Math.round(p.freakN) + ' freak days' : 'one freak day') + ', ' + deg(p, p.freakT, 0), side: 'r', colour: '#FF9AD0' });
    if (two) LB.push({ at: [-1.3, .8, 1.35], text: nameOf(p.rival), sub: 'average ' + deg(p, M.pile({ town: p.rival, n: p.n, warm: 0, freakT: 0, freakN: 0, seed: p.seed }).mean), side: 't' }, { at: [-1.75, -.14, ZB + .5], text: town, side: 't' });
    G.labels(g, S, LB);
    const nd = p.n.toLocaleString('en-US'), jan = (p.n >= 62 ? Math.round(p.n / 31) + ' Januaries' : p.n + ' January day' + (p.n > 1 ? 's' : '')) + ' in ' + town, sub = 'the beam’s own weight is cancelled · 1 °C takes 4.5 cm of the beam' + (p.warm ? ' · every day made ' + degD(p, Math.abs(p.warm)) + (p.warm > 0 ? ' warmer' : ' colder') : '');
    K0.header(g, S.stage === 'pour' ? jan + ', one ball for each day' : S.stage === 'level' ? 'The beam tips to the ' + (meanNow(S) > p.pivot ? 'right' : 'left') + '. Where is its balance point?' : S.stage === 'hang' ? (p.freakN >= 1 ? 'Level at ' + deg(p, S.flag0) + ', the average. Here ' + (p.freakN > 1 ? 'come the freak days' : 'comes the freak day') : 'Level at ' + deg(p, S.flag0) + ': the average of ' + nd + ' days') : S.stage === 'fell' ? (Math.abs(moved(S)) < LEVEL ? 'The freak day has landed. Did the beam notice?' : 'The freak ' + (p.freakN > 1 ? 'days have' : 'day has') + ' landed, and the beam tips. Level it again') : p.freakN < 1 ? 'Level at ' + deg(p, S.flag0) + ': the average of ' + nd + ' days' : (p.freakN > 1 ? Math.round(p.freakN) + ' freak days' : 'One freak day') + ' among ' + nd + ' moved the average by ' + degD(p, Math.abs(mv), Math.abs(mv) < .1 ? 2 : 1), sub);
  }

  /* ---------------- the field ---------------- */
  const FD = { w: 3.5, dy: 0.068, y0: -0.62, k: 0.017 };           // 365 days wide, a row a year; 1.7 cm for each degree
  const FX = d => (d / 365 - 0.5) * FD.w, FY = i => FD.y0 + i * FD.dy, MS = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365];
  const FITC = ['#35B35E', '#E8663A', '#3C82E0'];
  function drawField(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640; refit(S);
    let lo = 99, hi = -99; S.F.months.forEach(r => { lo = Math.min(lo, ...r); hi = Math.max(hi, ...r); }); const zero = Math.floor(lo - 9), Z = t => Math.max(.006, (t - zero) * FD.k), H = Z(hi) + .16;
    const sc = G.scene(S, ['field', p.place, p.seed].join('|'), K => {
      const T = K.T; K.lab({ w: 9, d: 7, top: 'laminate', room: 0, at: [0, 0, -.03] }).visible = false; D3().backdrop(K, { top: '#DCE7EE', mid: '#A9C2D4', low: '#5F7F98' });
      K.box([FD.w + .5, 3.10, .08], 'wood', { at: [0, FY(12.5) - .10, -.04], bevel: .015, m: { color: '#C9B79C' } }); const floor = K.box([12, 9, .02], 'matt', { at: [0, 0, -.62], cast: false, m: { color: '#7F97A8' }, bevel: 0 }); void floor; [[-1.8, -1], [1.8, -1], [-1.8, 1.3], [1.8, 1.3]].forEach(q => K.cyl(.05, .55, 'wood', { at: [q[0], q[1] + .1, -.62] }));
      const geo = new T.BoxGeometry(FD.w / 365 * .96, FD.dy * .62, 1).translate(0, 0, .5), sw = K.swarm(10950, geo, 'matt', { m: { color: '#FFFFFF', roughness: .55, envMapIntensity: .7 } }), F = S.F, c3 = t => A.css(A.tcol(t)); for (let i = 0; i < 30; i++) for (let d = 0; d < 365; d++) sw.tint(i * 365 + d, c3(F.rows[i][d]));
      const rb = K.swarm(365, new T.BoxGeometry(FD.w / 365 * 1.0, .10, 1).translate(0, 0, .5), 'matt', { m: { color: '#FFFFFF', roughness: .5 } });       // the raked ribbon, in front
      const bl = K.swarm(360, new T.RoundedBoxGeometry(1, 1, 1, 2, .04).translate(0, 0, .5), 'matt', { m: { color: '#FFFFFF', roughness: .5 } }), Tz = new T.Object3D(); void Tz;                     // a year's months, levelled
      const gl = K.group(), pane = new T.Mesh(new T.BufferGeometry(), K.mat('glass', { color: '#CFEAF5', opacity: .30, userData: { rim: .6 } })); pane.renderOrder = 6; gl.add(pane); const edge = K.swarm(24, new T.BoxGeometry(1, 1, 1), 'glow', { in: gl, m: { color: '#EAFBFF' }, cast: false }); K.box([FD.w + .16, .05, .03], 'brass', { in: gl, at: [0, 0, .015], bevel: .005 });
      const rk = K.group(), bar = K.box([FD.w + .30, .035, .035], 'wood', { in: rk, at: [0, 0, H + .12], bevel: .006 }); void bar; [-1, 1].forEach(s => K.box([.03, .03, H + .14], 'wood', { in: rk, at: [s * (FD.w / 2 + .13), 0, (H + .14) / 2], bevel: .005 })); const tn = K.swarm(60, new T.CylinderGeometry(.004, .002, .10, 6).rotateX(PI / 2), 'steel', { in: rk }); for (let i = 0; i < 60; i++) tn.at(i, (i / 59 - .5) * FD.w, 0, H + .055); tn.done();
      const strip = K.screen(FD.w, .10, { at: [0, FY(0) - .37, .002], px: 2048, lit: false }); strip.paint('m', (x, W, Q) => { x.fillStyle = '#2B3643'; x.fillRect(0, 0, W, Q); x.fillStyle = '#FFFFFF'; x.font = '700 ' + Q * .74 + 'px ' + A.SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let m = 0; m < 12; m++) { x.fillText(MON[m], (MS[m] + MS[m + 1]) / 730 * W, Q * .54); if (m) x.fillRect(MS[m] / 365 * W - 1, 0, 2, Q); } });
      const yr = K.screen(.20, FD.dy * 30, { at: [-FD.w / 2 - .12, FY(14.5), .002], px: 160, lit: false, clear: true }); yr.paint('y', (x, W, Q) => { x.fillStyle = '#3A2A18'; x.textAlign = 'right'; x.textBaseline = 'middle'; x.font = '700 ' + W * .36 + 'px ' + A.SANS; for (let i = 0; i < 30; i += 5) x.fillText(1991 + i, W * .94, Q * (1 - (i + .5) / 30)); x.fillText(2020, W * .94, Q * (1 - 29.5 / 30)); });
      const m1 = K.meter('YEARS THAT FIT', { at: [1.36, FY(0) - .56, -.01], rot: [0, 0, 0], w: .42, h: .25, tilt: 1.12 }); let last = {}, gk = '';
      return s => {
        const q = s.p, gi = s.gl, upd = i => { const r = clamp(s.rise - i, 0, 1), tile = s.seen[i] && gi >= i + .7; for (let d = 0; d < 365; d++) sw.at(i * 365 + d, FX(d + .5), FY(i), 0, tile || r <= 0 ? [.0001, .0001, .0001] : [1, 1, Z(F.rows[i][d]) * r * (2 - r)]); const near = Math.abs(gi - 1 - i) < .5; for (let m = 0; m < 12; m++) { const f = s.fit[i], df = F.months[i][m] - s.R.month[m], on = tile, h = near ? Z(F.months[i][m]) : .022; bl.at(i * 12 + m, FX((MS[m] + MS[m + 1]) / 2), FY(i), 0, on ? [(MS[m + 1] - MS[m]) / 365 * FD.w * .95, FD.dy * .78, h] : [.0001, .0001, .0001]); bl.tint(i * 12 + m, FITC[Math.abs(df) <= q.tol ? 0 : df > 0 ? 1 : 2]); void f; } };
        let ch = 0; for (let i = 0; i < 30; i++) { const k = (s.seen[i] && gi >= i + .7 ? 't' : 'f') + (Math.abs(gi - 1 - i) < .5) + clamp(s.rise - i, 0, 1).toFixed(2) + s.rk; if (last[i] !== k) { last[i] = k; upd(i); ch = 1; } } if (ch) { sw.done(); bl.done(); }
        if (gk !== s.rk + (s.rise > 29)) { gk = s.rk + (s.rise > 29); const on = s.rise > 29; for (let d = 0; d < 365; d++) { rb.at(d, FX(d + .5), FY(0) - .22, 0, on ? [1, 1, Z(s.R.day[d])] : [.0001, .0001, .0001]); rb.tint(d, c3(s.R.day[d])); } rb.done();
          const V = [], th = .008; for (let m = 0; m < 12; m++) { const x0 = FX(MS[m]), x1 = FX(MS[m + 1]), z = Z(s.R.month[m]); [[-th, 1], [th, -1]].forEach(([y]) => V.push(x0, y, .03, x1, y, .03, x1, y, z, x0, y, .03, x1, y, z, x0, y, z)); edge.at(m, (x0 + x1) / 2, 0, z, [x1 - x0, .022, .010]); const zn = m < 11 ? Z(s.R.month[m + 1]) : .03; edge.at(12 + m, x1, 0, (z + zn) / 2, [.010, .022, Math.abs(z - zn) + .01]); } edge.done(); pane.geometry.dispose(); pane.geometry = new T.BufferGeometry(); pane.geometry.setAttribute('position', new T.Float32BufferAttribute(V, 3)); pane.geometry.computeVertexNormals(); }
        gl.visible = s.rise > 29.5; gl.position.set(0, gi < .5 ? FY(0) - .115 : FY(gi - 1) - FD.dy * .45, 0); rk.visible = s.rise > 29.5; rk.position.y = FY(q.from - 2 + q.nr) + FD.dy * .5;
        const n = nSeen(s); m1.show(n ? String(nFit(s)) : '—', 'of ' + n + ' tried', nFit(s) ? GOOD : WHITE);
      };
    }, { id: 'field' + p.place, focus: [0, .3, .3], radius: 2.3, light: [-.75, -.45, .85], frame: [[-2.0, -1.32, -.05], [2.0, FY(29.5), H + .1]], frameN: [[-1.85, -1.2, -.05], [1.85, FY(29.5), H]], view: { theta: -PI / 2 - .12, phi: .50 } });
    G.draw(g, S, sc, {}); const n = nSeen(S), f = nFit(S), gi = Math.round(S.gl), yG = S.gl < .5 ? FY(0) - .115 : FY(S.gl - 1), full = S.rise >= 30, yr = gi > 0 ? 1990 + gi : null;
    if (full) { G.handle(g, S, [FD.w / 2 + .10, yG, .03], 'glass'); if (!A.held(S)) G.handle(g, S, [-FD.w / 2 - .13, FY(p.from - 2 + p.nr) + FD.dy * .5, H + .12], 'rake', { r: 11 }); }
    const W = gi > 0 ? S.fit[gi - 1] : null;
    G.labels(g, S, [full ? { at: [FX(200), FY(0) - .27, Z(S.R.day[200])], text: p.nr > 1 ? 'the average of ' + p.nr + ' years' : 'one year, not averaged', sub: nar ? null : 'its months are the glass', side: 'b' } : null,
      full && gi > 0 ? { at: [FX((MS[W.worst.m] + MS[W.worst.m + 1]) / 2), yG, Z(S.F.months[gi - 1][W.worst.m])], text: yr + ': ' + (W.ok ? 'fits in every month' : W.bad + (W.bad > 1 ? ' months do' : ' month does') + ' not fit'), sub: MON[W.worst.m] + ' was ' + f1(Math.abs(W.worst.diff)) + ' °C ' + (W.worst.diff > 0 ? 'warmer' : 'colder') + ' than the glass', side: 't', colour: W.ok ? GOOD : '#FFD9B0' } : null,
      full && !nar ? { at: [-FD.w / 2 + .2, FY(p.from - 2 + p.nr) + FD.dy * .5, H + .12], text: 'the rake: ' + p.nr + ' year' + (p.nr > 1 ? 's' : '') + ' levelled', side: 't' } : null]);
    const town = nameOf(p.place); K0.header(g, !full ? town + ', ' + (1991 + Math.min(29, Math.floor(S.rise))) + ': every day is a post, tall and red when it was warm' : n < 1 ? '10,950 days in ' + town + '. The glass is their 30-year average'.replace('30-year', p.nr + '-year') : n < 30 ? (f ? f + ' of the ' + n + ' years tried fit' + (f === 1 ? 's' : '') + ' the glass in every month' : 'None of the ' + n + ' years tried fits the glass in every month') : f ? f + ' of 30 years were near the average in every month' : 'Not one year in 30 was near the average in every month', 'a row is a year, a column is a day · green: within ' + p.tol + ' °C of the glass · orange: too warm · blue: too cold');
  }

  /* ---------------- two hills and their graphs ----------------
     1 unit = 1 m for the tubes: a month with 100 mm of rain stands 100 mm deep. The hills on the terrace are small models. */
  const HL = { x: [-1.06, 1.06], w: 1.66, step: 0.136, tw: 0.98, top: 1.02, face: 0.20, d: 0.95 };
  const TUX = (b, m) => HL.x[b] + (m - 5.5) * HL.step, TZ = t => 0.10 + (clamp(t, -40, 40) + 40) / 80 * 0.76;
  function drawHills(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, H = [hillOf(p, 0), hillOf(p, 1)];
    const sc = G.scene(S, 'hills', K => {
      const T = K.T; K.sky({ elevation: 40, azimuth: 205, clouds: .45, haze: .7, r: 40 });
      K.terrain(16, 6, 120, 60, (u, v) => 0, (u, v) => { const X = u * 26, Y = v * 10, n = A.fbm(u * 90, v * 40, 3, 5), k = .84 + .24 * n + 0 * (X + Y); return A.css([206, 202, 192].map(t => t * k)); }, { at: [0, -1.4, -.002], cast: false });
      K.box([4.3, 1.10, HL.tw - HL.face], 'plaster', { at: [0, .78, (HL.tw - HL.face) / 2], bevel: .012, m: { color: '#EDE7DA' } }); K.box([4.36, 1.16, .03], 'stone', { at: [0, .78, HL.tw - HL.face], bevel: .008 });
      D3().backdrop; const far = K.terrain(30, 9, 90, 24, (u, v) => .9 * A.fbm(u * 9, v * 3, 4, 4) * v * 1.6, (u, v, z, s) => A.css(D3().mix3([126, 150, 120], [150, 176, 196], v)), { at: [0, 6.6, -.3], cast: false }); void far;
      const tubes = [], fill = [], ther = K.swarm(24, new T.CylinderGeometry(.0085, .0085, 1, 10).rotateX(PI / 2).translate(0, 0, .5), 'gloss', { m: { color: '#D8262C', roughness: .25, emissive: '#7A0D10', emissiveIntensity: .35 } }), glassT = K.swarm(24, new T.CylinderGeometry(.013, .013, .82, 10, 1, true).rotateX(PI / 2).translate(0, 0, .41), 'glass', { m: { opacity: .20 }, order: 4 }), bulb = K.swarm(24, .017, 'gloss', { m: { color: '#D8262C', roughness: .2 } }), knot = K.swarm(24, .014, 'gloss', { m: { color: '#D8262C', roughness: .25 } }), thr = K.swarm(22, new T.CylinderGeometry(.005, .005, 1, 8).rotateX(PI / 2).translate(0, 0, .5), 'gloss', { m: { color: '#D8262C', roughness: .4 } });
      for (let b = 0; b < 2; b++) for (let m = 0; m < 12; m++) { const t = A.rainTube(K, .046, .90, { at: [TUX(b, m), -.02, 0] }); tubes.push(t); fill.push(-1); glassT.at(b * 12 + m, TUX(b, m), .125, .06); bulb.at(b * 12 + m, TUX(b, m), .125, .07); } glassT.done(); bulb.done();
      const lat = [0, 1].map(b => { const s = K.screen(HL.w + .06, .11, { at: [HL.x[b], -.165, .030], rot: [.55, 0, 0], px: 1800, lit: false }); s.paint('m', (x, W, Q) => { x.fillStyle = '#2B3643'; x.fillRect(0, 0, W, Q); x.fillStyle = '#FFF'; x.font = '700 ' + Q * .84 + 'px ' + A.SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let m = 0; m < 12; m++) x.fillText('JFMAMJJASOND'[m], (TUX(b, m) - HL.x[b] + (HL.w + .06) / 2) / (HL.w + .06) * W, Q * .55); }); return s; }); void lat;
      /* rulers on the wall behind the tubes: rain in millimetres on the outside, degrees on the inside */
      [0, 1].forEach(b => { const s = K.screen(.20, .92, { at: [HL.x[b] - HL.w / 2 - .095, .222, .46], rot: UP, px: 200, lit: false, clear: true }); s.paint('r', (x, W, Q) => { x.fillStyle = '#1E5C9A'; x.textAlign = 'right'; x.textBaseline = 'middle'; x.font = '700 ' + W * .34 + 'px ' + A.SANS; for (let v = 0; v <= 900; v += 50) { const y = Q - (v / 1000 + .012) / .92 * Q; x.fillRect(W * (v % 100 ? .86 : .76), y - 1.5, W, 3); if (v % 200 === 0) x.fillText(v, W * .72, clamp(y, W * .18, Q - W * .18)); } });
        const q = K.screen(.20, .92, { at: [HL.x[b] + HL.w / 2 + .095, .222, .46], rot: UP, px: 200, lit: false, clear: true }); q.paint('t', (x, W, Q) => { x.fillStyle = '#B3202A'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.font = '700 ' + W * .34 + 'px ' + A.SANS; for (let t = -40; t <= 40; t += 10) { const y = Q - TZ(t) / .92 * Q; x.fillRect(0, y - 1.5, W * (t % 20 ? .12 : .22), 3); if (t % 20 === 0) x.fillText(neg(t) + '°', W * .25, y); } }); });
      A.boots(K, { at: [0, -.13, 0], rot: [0, 0, .3], colour: '#2C7A4B' });
      /* the hills */
      const hills = [0, 1].map(b => {
        const gx = K.group({ at: [HL.x[b], .30 + HL.d / 2, HL.tw] }), hf = (u, v) => .02 + .50 * Math.pow(Math.sin(PI * clamp(u * .92 + .04, 0, 1)), 1.3) * A.sm(0, .8, v) * (.75 + .5 * A.fbm(u * 3 + 9 * b, v * 3, 3, 2)) + .02 * A.fbm(u * 12, v * 9, 3, 5), ter = K.terrain(HL.w, HL.d, 60, 34, hf, () => '#8C7A54', { in: gx, bump: 1 }), fc = K.screen(HL.w, .24, { in: gx, at: [0, -HL.d / 2 - .001, -HL.face + .12 - .018], rot: UP, px: 820, lit: false });
        const side = K.box([HL.w - .004, HL.d - .004, HL.face], 'soil', { in: gx, at: [0, .001, -HL.face / 2 + .012], bevel: 0 }); void side; const n = 1000, tf = A.plants(K, 'tuft', n, { in: gx, cast: false }), pos = []; for (let i = 0; i < n; i++) { const u = .02 + .96 * A.hash(i, 1, 20 + b), v = .02 + .95 * A.hash(i, 2, 20 + b); pos.push([(u - .5) * HL.w, (v - .5) * HL.d, hf(u, v), .7 + .6 * A.hash(i, 3, 20)]); }
        const ob = [], OB = []; for (let i = 0; i < 5; i++) { const u = .12 + .19 * i + .05 * A.hash(i, 1, 40 + b), v = .62 + .25 * A.hash(i, 2, 40 + b); OB.push([(u - .5) * HL.w, (v - .5) * HL.d, hf(u, v), .20 + .09 * A.hash(i, 3, 40)]); } const oak = A.plants(K, 'broadleaf', 5, { in: gx }); OB.forEach((q, i) => oak.put(i, q[0], q[1], q[2], q[3])); oak.done(); void ob;
        const pond = K.mesh(new T.CircleGeometry(.13, 40), 'liquid', { in: gx, at: [HL.w * (b ? .30 : -.30), -HL.d * .30, .05], m: { color: '#4C93B8', opacity: .85 }, cast: false }), snowM = K.terrain(HL.w * .998, HL.d * .998, 40, 24, (u, v) => hf(u, v) + .004, () => '#FFFFFF', { in: gx, cast: false, m: { color: '#F6FAFF', roughness: .8, transparent: true, opacity: 0, vertexColors: false } }); const vn = {}, gn = (u, v) => { const q = Math.round(u * 60) * 64 + Math.round(v * 34); return vn[q] == null ? (vn[q] = A.fbm(u * 14, v * 9, 3, 8)) : vn[q]; }, W0 = 820, Q0 = Math.round(820 * .24 / HL.w), N1 = new Float32Array(W0 * Q0), N2 = new Float32Array(W0 * Q0); for (let j = 0; j < Q0; j++) for (let i = 0; i < W0; i++) { N1[j * W0 + i] = A.fbm(i / 35, j / 20, 3, 6 + b); N2[j * W0 + i] = A.hash(i, j, 3); }
        const hv = {}, hq = (u, v) => { const q = Math.round(u * 60) * 64 + Math.round(v * 34); return hv[q] == null ? (hv[q] = hf(u, v)) : hv[q]; }; return { ter, hf: hq, gn, N1, N2, fc, tf, pos, oak, pond, snowM, k: '' };
      });
      const knob = [0, 1].map(b => { K.box([HL.w + .04, .035, .016], 'brass', { at: [HL.x[b], -.34, .008], bevel: .004 }); return K.cyl(.028, .040, 'chrome', { at: [0, -.34, .012] }); }); const pin = K.swarm(2, new T.ConeGeometry(.030, .055, 4).rotateX(PI / 2), 'gloss', { m: { color: '#F07A2B' } });
      const q0 = new T.Quaternion(), zv = new T.Vector3(0, 0, 1), dv = new T.Vector3(); let tk = ''; const JB = A.jobs(); let first = 1;
      return s => {
        const q = s.p, HH = [hillOf(q, 0), hillOf(q, 1)], key = HH.map(h => h.T.join() + h.P.join()).join('|') + q.names;
        if (key !== tk) { tk = key; HH.forEach((h, b) => { for (let m = 0; m < 12; m++) { tubes[b * 12 + m].fill(Math.min(.885, h.P[m] / 1000), h.P[m] / 1000 > .885 ? '#1C4F8F' : '#3E96DA', .80); const z = TZ(h.T[m]), x = TUX(b, m); ther.at(b * 12 + m, x, .125, .07, [1, 1, z - .07]); knot.at(b * 12 + m, x, .125, z); if (m < 11) { dv.set(HL.step, 0, TZ(h.T[m + 1]) - z); const L0 = dv.length(); q0.setFromUnitVectors(zv, dv.normalize()); thr.at(b * 11 + m, x, .125, z, [1, 1, L0], q0.clone()); } } }); [ther, knot, thr].forEach(z => z.done()); }
        HH.forEach((h, b) => {           const d = dayOf(s.mf), y = h.y, gr = y.green[d], wt = y.wet[d], sn = clamp(y.snow[d] / 12, 0, 1), pd = y.pond[d], o = hills[b], k = [Math.round(gr * 40), Math.round(wt * 40), sn.toFixed(1), pd.toFixed(1), q.depth].join(); if (o.k === k) return; o.k = k;
          const dry = [202, 172, 104], brown = [150, 118, 74], gc = [92, 148, 58], c = D3().mix3(dry, gc, A.sm(.05, .85, gr)); JB.add('t' + b, () => o.ter.set(o.hf, (u, v, z, sl) => { const n = o.gn(u, v), e = D3().mix3(brown, c, clamp(.35 + n * .8, 0, 1)), w = 1 - .28 * wt; return A.css(e.map(t => t * w * (1 - sl * .8))); }));
          const tn = A.css(D3().mix3([226, 190, 112], [104, 168, 58], A.sm(.05, .8, gr))); JB.add('g' + b, () => { o.pos.forEach((P, i) => { o.tf.put(i, P[0], P[1], P[2], P[3] * (.030 + .055 * A.sm(0, .9, gr))); o.tf.tint(i, tn); }); o.tf.done(); }); for (let i = 0; i < 5; i++) o.oak.tint(i, A.css(D3().mix3([222, 178, 110], [215, 240, 190], A.sm(.02, .5, gr)))); o.snowM.material.opacity = sn; o.snowM.visible = sn > .02; o.pond.visible = pd > .05; o.pond.scale.setScalar(.3 + .7 * pd);
          JB.add('f' + b, () => o.fc.paint(k, (x, W, Q) => { const im = x.createImageData(W, Q), D = im.data, zs = Q * .075, dp = .28 + .72 * clamp(q.depth / 150, 0, 1), rock = zs + (Q - zs) * dp; for (let j = 0; j < Q; j++) for (let i = 0; i < W; i++) { const n = o.N1[j * W + i], g2 = o.N2[j * W + i], rl2 = rock + 6 * (n - .5); let e; if (j < rl2) { e = D3().mix3([122, 88, 58], [96, 68, 46], (j - zs) / (Q - zs)); if (g2 > .93) e = [170, 146, 116]; const wl = rl2 - (rl2 - zs) * wt + 5 * (n - .5); if (j > wl) e = D3().mix3(e, [38, 84, 140], .50); e = e.map(t => t * (.80 + .35 * n + .10 * g2)); } else { const bd = Math.abs(((j + 8 * n) % 15) - 7) < 1; e = bd ? [96, 92, 88] : [150, 144, 134]; e = e.map(t => t * (.86 + .26 * n)); } const o4 = (j * W + i) * 4; D[o4] = e[0]; D[o4 + 1] = e[1]; D[o4 + 2] = e[2]; D[o4 + 3] = 255; } x.putImageData(im, 0, 0); }));
        }); first || (window.__FX && window.__FX.pin) ? JB.all() : JB.run(4); first = 0;
        knob.forEach((k, b) => { k.position.x = TUX(b, clamp(s.mf, 0, 12) - .5); }); const m = Math.min(11, Math.floor(s.mf)); [0, 1].forEach(b => pin.at(b, TUX(b, m), -.245, .040)); pin.done();
      };
    }, { focus: [0, .4, .6], radius: 2.5, light: [-.55, -.85, .95], env: .7, key: 2.3, frame: [[-2.08, -.40, 0], [2.08, .5, 1.86]], view: { theta: -PI / 2 + .01, phi: .15 } });
    G.draw(g, S, sc, {}); const m = Math.min(11, Math.floor(S.mf)), d = dayOf(S.mf), xk = TUX(0, clamp(S.mf, 0, 12) - .5), xk2 = TUX(1, clamp(S.mf, 0, 12) - .5), held = A.held(S);
    G.handle(g, S, [xk, -.34, .05], 'month0'); G.handle(g, S, [xk2, -.34, .05], 'month1'); const nm = b => p.names ? H[b].name || 'Hill ' + 'AB'[b] : 'Hill ' + 'AB'[b], gs = v => v > .66 ? 'green' : v > .33 ? 'fading' : 'brown';
    const st = b => { const y = H[b].y; return y.snow[d] > 6 ? 'under snow' : gs(y.green[d]) + ', soil ' + f0(y.wet[d] * 100) + ' % full of water'; };
    G.labels(g, S, [0, 1].map(b => ({ at: [HL.x[b], .8, HL.tw + .70], text: nm(b) + (held ? '' : ': ' + st(b).split(',')[0]), sub: held || nar ? null : f0(H[b].total) + ' mm a year' + (st(b).split(', ')[1] ? ' · ' + st(b).split(', ')[1] : ''), side: 't', colour: b ? '#FFC9A8' : '#B8DCFF' })).concat([{ at: [xk, -.34, .05], r: 12, text: MON[m], side: 'b', colour: '#FFE2A0' }, nar ? null : { at: [xk2, -.34, .05], r: 12, text: MON[m], side: 'b', colour: '#FFE2A0' }, nar ? null : { at: [0, -.13, .28], text: 'boots, 30 cm tall', side: 't' }]));
    const a = H[0].y.green[d], b = H[1].y.green[d], hi = H.map(h => h.P.indexOf(Math.max(...h.P)));
    K0.header(g, held ? 'Two hills, each with its year of rain and warmth' : S.mf < .4 ? 'January: each tube holds one month of rain, at its true depth' : MON[m] + ': ' + (Math.abs(a - b) < .12 ? 'the two hills are about equally ' + gs((a + b) / 2) : nm(a > b ? 0 : 1) + ' is ' + (gs(Math.max(a, b)) === gs(Math.min(a, b)) ? 'greener' : gs(Math.max(a, b)) + ', ' + nm(a > b ? 1 : 0) + ' is ' + gs(Math.min(a, b)))), 'the rain is true size, the hills are small models · red thread: average temperature · soil ' + f0(p.depth) + ' cm deep'); void hi;
  }

  /* ---------------- the country on a table ----------------
     3,000 km by 2,000 km on 3 m by 2 m; heights are drawn about 150 times too tall. */
  const CW = 3.0, CH = 44 / 72 * 3.0 * 1.09, ZK = 0.15;           // table units for each km of height
  const CX = u => (u - .5) * CW, CY = v => (v - .5) * CH;
  const COUNTRY = { k: '' };
  function countryNow(p) { const k = [p.mx, p.h, p.wind, p.wspeed, p.lat].join(); if (COUNTRY.k !== k) { COUNTRY.k = k; COUNTRY.v = land(p); } return COUNTRY.v; }
  const bil = (A2, C, u, v) => { const x = clamp(u * C.nx - .5, 0, C.nx - 1.001), y = clamp(v * C.ny - .5, 0, C.ny - 1.001), i = x | 0, j = y | 0, a = x - i, b = y - j, q = j * C.nx + i; return (A2[q] * (1 - a) + A2[q + 1] * a) * (1 - b) + (A2[q + C.nx] * (1 - a) + A2[q + C.nx + 1] * a) * b; };
  const RB = [0, 100, 200, 400, 800, 1200, 1600, 2400, 5000], TB = [-30, -20, -10, -5, 0, 5, 10, 15, 20, 25, 35];
  function drawMap(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, C = countryNow(p), held = A.held(S);
    const sc = G.scene(S, 'map', K => {
      const T = K.T; K.lab({ w: 4.6, d: 3.2, top: 'wood', room: .55, at: [0, 0, -.06] }); K.box([CW + .16, CH + .16, .055], 'wood', { at: [0, 0, -.034], bevel: .01, m: { color: '#7A5636' } });
      const nx = 160, ny = 107, geo = new T.PlaneGeometry(CW, CH, nx, ny), P = geo.attributes.position, cv = document.createElement('canvas'); cv.width = 420; cv.height = 280; const cx = cv.getContext('2d'), tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; K.sc.trash.push(tx);
      const ter = K.mesh(geo, 'matt', { m: { color: '#FFFFFF', map: tx, roughness: .95, envMapIntensity: .55 } }), sv = document.createElement('canvas'); sv.width = 480; sv.height = 320; const sx = sv.getContext('2d'), st = new T.CanvasTexture(sv); st.colorSpace = T.SRGBColorSpace; st.anisotropy = 8; K.sc.trash.push(st); const sgeo = geo.clone(), SP = sgeo.attributes.position, sheet = K.mesh(sgeo, new T.MeshPhysicalMaterial({ map: st, transparent: true, opacity: .93, roughness: .25, clearcoat: .5, envMapIntensity: .4 }), { cast: false, order: 3 });
      const sea = D3().sea(K, CW, CH, { at: [0, 0, .004], depth: 0, chop: .22, m: { color: '#2E7FA8', opacity: .80 } }); [[CW, .012, 0, -CH / 2], [CW, .012, 0, CH / 2]].forEach(q => K.box([q[0] + .02, q[1], .05], 'brass', { at: [q[2], q[3], .0], bevel: .002 })); [[-CW / 2], [CW / 2]].forEach(q => K.box([.012, CH, .05], 'brass', { at: [q[0], 0, .0], bevel: .002 }));
      /* parcels of damp air: a bead grows with the water it carries */
      const nb = 240, bd = K.swarm(nb, 1, 'gloss', { seg: 14, m: { color: '#5FB4F0', roughness: .15, clearcoat: 1, emissive: '#2F7FC8', emissiveIntensity: .35 } }), B = []; for (let i = 0; i < nb; i++) B.push([A.hash(i, 1, 3), (Math.floor(A.hash(i, 2, 3) * 20) + .5) / 20, A.hash(i, 3, 3)]);
      const nd = 900, rn = K.swarm(nd, new T.CylinderGeometry(.0016, .0016, .035, 4).rotateX(PI / 2), 'glow', { m: { color: '#A8D8FF', transparent: true, opacity: .8 }, cast: false, order: 5 }), RP = []; const cl = K.puffs ? null : null; void cl;
      const wp = new T.DataTexture(new Uint8Array(72 * 44 * 4), 72, 44); wp.magFilter = wp.minFilter = T.LinearFilter; K.sc.trash.push(wp); const cloud = D3().cloud(K, { size: [CW, CH, .13], at: [0, 0, .34], ns: .26, dens: 13, steps: 24, soft: .40, alpha: .8, u: { rt: wp }, shape: 'float r = texture2D(rt, p.xy / sz.xy + 0.5).r; float q = abs(p.z / sz.z - 0.32) / 0.62; return smoothstep(0.22, 0.95, r) * 0.95 - q * q * 0.75;' });
      const arrow = K.arrow('#F2F6FA', .020), pins = ['#F07A2B', '#3D8BE8'].map(c => { const q = K.group(); K.rod([0, 0, 0], [0, 0, .17], .004, 'chrome', { in: q }); K.sphere(.022, 'gloss', { in: q, at: [0, 0, .18], m: { color: c } }); return q; });
      const key = K.screen(.95, .13, { at: [-.45, -CH / 2 - .23, .0], rot: [.45, 0, 0], px: 1400, lit: false }), mt = K.meter('DRY LAND', { at: [.62, -CH / 2 - .30, -.05], rot: [0, 0, -.06], w: .36, h: .20, tilt: .6 }); const skirt = [0, 1].map(e => { const G3 = new T.BufferGeometry(), V = new Float32Array((nx + 1) * 6), I = []; for (let i = 0; i < nx; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); G3.setAttribute('position', new T.BufferAttribute(V, 3)); G3.setIndex(I); return K.mesh(G3, 'soil', { m: { side: T.DoubleSide, map: null, color: '#8A6A4A' }, cast: false }); }); const NZ = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { const u = P.getX(i) / CW + .5, v = P.getY(i) / CH + .5; NZ[i * 2] = A.fbm(u * 26, v * 18, 3, 4) - .5; NZ[i * 2 + 1] = A.fbm(u * 40, v * 30, 2, 9); } const JB = A.jobs(); let first = 1; let gk = '', tk = '';
      return s => {
        const q = s.p, D = countryNow(q), veil = K.veiled ? 0 : A.held(s), k1 = COUNTRY.k, sh = veil ? 'none' : q.sheet, zAt = (u, v, i) => { const l = bil(LANDF(D), D, u, v), z = Math.max(0, bil(D.z, D, u, v)); return l > .5 ? .012 + z / 1000 * ZK * (1 + .30 * (i == null ? 0 : NZ[i * 2]) * clamp(z / 900, 0, 1)) + .006 * (i == null ? .5 : NZ[i * 2 + 1]) : -.02; };
        if (gk !== k1) { gk = k1; for (let i = 0; i < P.count; i++) { const z = zAt(P.getX(i) / CW + .5, P.getY(i) / CH + .5, i); P.setZ(i, z); SP.setZ(i, Math.max(.010, z) + .012); } P.needsUpdate = SP.needsUpdate = true; geo.computeVertexNormals(); skirt.forEach((m, e) => { const V = m.geometry.attributes.position; for (let i = 0; i <= nx; i++) { const X = (i / nx - .5) * CW, Y = (e ? 1 : -1) * CH / 2, z = P.getZ((e ? 0 : ny) * (nx + 1) + i); V.setXYZ(i * 2, X, Y, Math.max(-.02, z)); V.setXYZ(i * 2 + 1, X, Y, -.02); } V.needsUpdate = true; m.geometry.computeVertexNormals(); }); sgeo.attributes.normal.array.set(geo.attributes.normal.array); sgeo.attributes.normal.needsUpdate = true; JB.add('l', () => { paintLand(D, cx, 420, 280, A); tx.needsUpdate = true; }); s._zAt = zAt; const W = wp.image.data, mxr = 2200; for (let i = 0; i < 72 * 44; i++) W[i * 4] = clamp(D.rain[i] / mxr, 0, 1) * 255; wp.needsUpdate = true;
          JB.add('r', () => { RP.length = 0; let c0 = 0; const cum = []; for (let i = 0; i < 72 * 44; i++) { c0 += Math.max(0, D.rain[i] - 150); cum.push(c0); } for (let i = 0; i < nd; i++) { const r = A.hash(i, 5, 6) * c0; let a = 0, b = cum.length - 1; while (a < b) { const m = (a + b) >> 1; cum[m] < r ? a = m + 1 : b = m; } RP.push([(a % 72 + A.hash(i, 6, 6)) / 72, (Math.floor(a / 72) + A.hash(i, 7, 6)) / 44, A.hash(i, 8, 6)]); } }); }
        const k2 = k1 + sh; sheet.visible = sh !== 'none'; if (tk !== k2 && sheet.visible) { tk = k2; JB.add('s', () => { paintSheet(D, sx, 480, 320, sh); st.needsUpdate = true; }); }
        first || (window.__FX && window.__FX.pin) ? JB.all() : JB.run(4); first = 0; key.visible = sheet.visible; if (sheet.visible) key.paint(sh, (x, W, H) => { const BB = sh === 'rain' ? RB : TB, n = BB.length - 1; x.fillStyle = '#F4F0E4'; x.fillRect(0, 0, W, H); for (let i = 0; i < n; i++) { x.fillStyle = A.css(sh === 'rain' ? A.rcol((BB[i] + Math.min(BB[i + 1], 3200)) / 2) : A.tcol((BB[i] + BB[i + 1]) / 2)); x.fillRect(W * (.03 + .94 * i / n), H * .08, W * .94 / n, H * .42); } x.fillStyle = '#1E2630'; x.font = '700 ' + H * .32 + 'px ' + A.SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 1; i < n; i++) x.fillText(neg(BB[i]), W * (.03 + .94 * i / n), H * .74); x.textAlign = 'left'; });
        mt.show(veil ? '?' : f0(D.dryShare * 100), '%', '#FFD27A'); const dir = q.wind === 'W' ? 1 : -1, sp = q.wspeed; let n = 0;
        if (sp > .02) for (let i = 0; i < nb; i++) { const u0 = ((B[i][0] + s.wt * .055 * sp * (.8 + .4 * B[i][2])) % 1 + 1) % 1, u = dir > 0 ? u0 : 1 - u0, v = B[i][1] + .012 * Math.sin(u * 9 + i), w = bil(D.vapour, D, u, v), z = Math.max(.02, zAt(u, v)) + .055 + .03 * B[i][2], e = Math.min(1, u0 * 12, (1 - u0) * 12); bd.at(n++, CX(u), CY(v), z, e * (.004 + .020 * clamp(w / VMAX(D), 0, 1))); } bd.done(n);
        let m = 0; for (let i = 0; i < RP.length; i++) { const r = RP[i], f = (r[2] + s.wt * .7) % 1, z0 = Math.max(.01, zAt(r[0], r[1])); if (sp < .02) break; rn.at(m++, CX(r[0]), CY(r[1]), lerp(.38, z0 + .02, f)); } rn.done(m);
        cloud.drift(s.wt * .05 * dir * sp, 0, 0); cloud.visible = !(sheet.visible && 0); sea.step(s.wt); arrow.visible = sp > .02; arrow.set([-dir * (CW / 2 + .34), CH * .30, .20], [-dir * (CW / 2 + .34) + dir * (.10 + .20 * sp), CH * .30, .20]);
        const PQ = pinsOf(q); PQ.forEach((e, i) => pins[i].position.set(CX(e[0]), CY(e[1]), Math.max(.01, zAt(e[0], e[1]))));
      };
    }, { id: 'map', focus: [0, 0, .1], radius: 2.1, light: [-.7, -.35, .8], frame: [[-CW / 2 - .10, -CH / 2 - .36, -.03], [CW / 2 + .10, CH / 2, .25]], frameN: [[-CW / 2 - .05, -CH / 2 - .42, 0], [CW / 2 + .05, CH / 2, .30]], view: { theta: -PI / 2 - .04, phi: .80 } });
    G.draw(g, S, sc, {}); const zt = p.h * ZK, hx = CX(ridgeU(p, .30)), hx2 = CX(ridgeU(p, .74)), hy = -.10, zA = (u, v) => S._zAt ? Math.max(.01, S._zAt(u, v)) : 0, PQ = pinsOf(p);
    G.handle(g, S, [hx, CY(.30), zt + .05], 'mount'); G.handle(g, S, [hx2, CY(.74), zt + .05], 'high', { r: 11 }); if (!held) PQ.forEach((e, i) => G.handle(g, S, [CX(e[0]), CY(e[1]), zA(e[0], e[1]) + .18], 'pin' + i, { r: 9 }));
    const rd = e => bil(C.rain, C, e[0], e[1]), td = e => bil(C.T, C, e[0], e[1]), side = p.wind === 'W' ? 1 : -1;
    G.labels(g, S, [{ at: [hx, CY(.30), zt + .05], r: 12, text: 'slide the mountains', sub: nar ? null : 'west or east', side: 'b', colour: '#FFE2A0' }, nar ? null : { at: [hx2, CY(.74), zt + .05], r: 11, text: 'mountains ' + f1(p.h) + ' km high', sub: 'pull up or press flat', side: 't' }].concat(held ? [] : PQ.map((e, i) => ({ at: [CX(e[0]), CY(e[1]), zA(e[0], e[1]) + .18], r: 8, text: 'PQ'[i] + ': ' + f0(Math.round(rd(e) / 10) * 10) + ' mm a year', sub: neg(f1(td(e))) + ' °C on average', side: i ? 'r' : 'l', colour: i ? '#B8DCFF' : '#FFC9A8' })), p.wspeed > .02 && !nar ? [{ at: [-side * (CW / 2 + .25), CH * .30, .22], text: 'wind from the ' + (p.wind === 'W' ? 'west' : 'east'), side: 't' }] : []));
    const dry = C.dryShare * 100, d0 = S.dry0 * 100, mv = Math.abs(p.mx - S.mx0) > .06; void hy;
    K0.header(g, held ? 'A country between two seas. The wind blows from the ' + (p.wind === 'W' ? 'west' : 'east') : p.wspeed < .02 ? 'No wind: rain falls only near the sea, and ' + f0(dry) + ' % of the land is dry' : mv ? 'You moved the mountains: dry land went from ' + f0(d0) + ' % to ' + f0(dry) + ' %' : f0(dry) + ' % of the country gets less than 400 mm of rain a year', (p.sheet === 'rain' ? 'sheet: rain in a year, mm' : p.sheet === 'temp' ? 'sheet: average temperature, °C' : 'beads: damp air, bigger with more water in it') + ' · an invented country, heights drawn about 150 times too tall');
  }
  const LANDF = D => D._lf || (D._lf = Array.from(D.land, v => v ? 1 : 0)), VMAX = D => D._vm || (D._vm = Math.max(...D.vapour)), ridgeU = (p, y) => M.crestAt(y == null ? .3 : y, p.mx) / 3000;
  const pinsOf = p => [[p.px, p.py], [p.qx, p.qy]];
  /* the bare land as it would look from above: from sand to forest by its rain and warmth, rock and snow high up */
  const LN = {}; function paintLand(D, x, W, H, A) { if (!LN.f) { LN.f = new Float32Array(W * H); LN.n = new Float32Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { LN.f[j * W + i] = A.fbm((i + .5) / W * 60, (1 - (j + .5) / H) * 40, 3, 5); LN.n[j * W + i] = A.hash(i, j, 3); } } const im = x.createImageData(W, H), d = im.data, mx = D3().mix3; for (let j = 0; j < H; j++) { const v = 1 - (j + .5) / H; for (let i = 0; i < W; i++) { const u = (i + .5) / W, r = bil(D.rain, D, u, v), t = bil(D.T, D, u, v), z = bil(D.z, D, u, v), n = LN.n[j * W + i], f = LN.f[j * W + i], need = 400, w = r / need * (.75 + .5 * f); let c = w < .5 ? mx([222, 186, 124], [206, 188, 126], w / .5) : w < 1 ? mx([206, 188, 126], [158, 172, 92], (w - .5) / .5) : w < 2 ? mx([158, 172, 92], [84, 134, 58], w - 1) : mx([84, 134, 58], [40, 92, 46], clamp((w - 2) / 2, 0, 1)); if (t < 2) c = mx(c, [150, 146, 112], clamp((2 - t) / 6, 0, .8)); if (z > 1300) c = mx(c, [138, 126, 114], clamp((z - 1300) / 900, 0, .85) * (.6 + .6 * f)); if (t < -2 && r > 200) c = mx(c, [246, 249, 252], clamp((-2 - t) / 5, 0, 1) * clamp(.4 + f, 0, 1)); const k = .90 + .16 * n, q = (j * W + i) * 4; d[q] = c[0] * k; d[q + 1] = c[1] * k; d[q + 2] = c[2] * k; d[q + 3] = 255; } } x.putImageData(im, 0, 0); }
  /* a map sheet: flat bands of one colour, a thin line where two bands meet */
  function paintSheet(D, x, W, H, sh) { const A = A3(), im = x.createImageData(W, H), d = im.data, BB = sh === 'rain' ? RB : TB, F = sh === 'rain' ? D.rain : D.T, ix = new Int8Array(W * H), col = BB.slice(1).map((b, i) => sh === 'rain' ? A.rcol((BB[i] + Math.min(b, 3200)) / 2) : A.tcol((BB[i] + b) / 2)), lf = LANDF(D); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const u = (i + .5) / W, v = 1 - (j + .5) / H, f = bil(F, D, u, v); let k = 0; while (k < col.length - 1 && f >= BB[k + 1]) k++; ix[j * W + i] = bil(lf, D, u, v) > .5 ? k : -1; } for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = j * W + i, k = ix[q], o = q * 4; if (k < 0) { d[o + 3] = 0; continue; } const e = (i + 1 < W && ix[q + 1] >= 0 && ix[q + 1] !== k) || (j + 1 < H && ix[q + W] >= 0 && ix[q + W] !== k), c = e ? [40, 48, 60] : col[k]; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; } x.putImageData(im, 0, 0); }

  /* ---------------- every climate in one garden ----------------
     Walk right and each step of 40 cm doubles the rain; walk away and it gets colder. The ground at a place grows
     what that much rain and warmth allow. Two cubes of ground, 1 m across, stand in front as they would look there. */
  const GW = 3.4, GD = 2.2, LR = [Math.log2(20), Math.log2(4000)];
  const GXr = r => (clamp((Math.log2(Math.max(1, r)) - LR[0]) / (LR[1] - LR[0]), 0, 1) - .5) * GW, GYt = t => (.5 - clamp((t + 20) / 50, 0, 1)) * GD + .25;
  const RX = x => Math.pow(2, LR[0] + clamp(x / GW + .5, 0, 1) * (LR[1] - LR[0])), TY = y => 30 - clamp((y - .25) / GD + .5, 0, 1) * 50;
  const COVER = { rainforest: ['rainforest', [44, 96, 40]], savanna: ['grass with scattered trees', [170, 158, 78]], desert: ['desert', [222, 186, 126]], steppe: ['dry grassland', [196, 180, 104]], scrub: ['dry-summer scrub', [150, 152, 92]], broadleaf: ['leafy forest', [92, 138, 62]], conifer: ['needle forest', [74, 110, 72]], tundra: ['cold treeless ground', [142, 138, 92]], ice: ['ice', [238, 245, 251]] };
  const BIG = { tropical: 'tropical', dry: 'dry', mild: 'mild', coldwinter: 'cold-winter', polar: 'polar' };
  const GC = {}; const gcell = (mean, range, rain) => { const k = [Math.round(mean * 2), range.toFixed(2), Math.round(Math.log2(rain) * 12)].join(); if (!GC[k]) { const c = M.makeClimate({ mean, range: rangeOf(mean, range), rain, season: 0 }), la = M.latOf(mean), z = M.zoneOf(c.T, c.P, la); GC[k] = { z, pl: M.plantsOf(c.T, c.P, la, 80) }; } return GC[k]; };
  const flagsOf = p => (p.flag === 'none' ? [] : p.flag === 'all' ? ['fairbanks', 'chicago', 'denver', 'miami', 'singapore', 'dv', 'sf'] : [p.flag]).map(k => { const s = STATIONS[k], t = s.T.reduce((a, v) => a + v, 0) / 12, r = s.P.reduce((a, v) => a + v, 0), T1 = s.T.map(v => v + p.dT), P1 = s.P.map(v => v * p.wet), z0 = M.zoneOf(s.T, s.P, s.lat), z1 = M.zoneOf(T1, P1, s.lat); return { k, name: nameOf(k), t0: t, r0: r, t1: t + p.dT, r1: r * p.wet, z0, z1 }; });
  const KINDS = [['cactus', .16, 70], ['tuft', .060, 1300], ['broadleaf', .25, 300], ['conifer', .26, 460], ['palm', .29, 340], ['moss', .035, 500], ['shrub', .055, 260]];
  /* what grows at a spot, from the model's shares */
  function sown(pl, kind) { return { cactus: (pl.cactus || 0) * .45, tuft: pl.grass, broadleaf: pl.broadleaf, conifer: pl.conifer, palm: pl.tropical, moss: pl.moss, shrub: pl.scrub == null ? (pl.cactus || 0) * .5 : pl.scrub }[kind] || 0; }
  function groundCol(z, pl, n) { const mx = D3().mix3; let c = COVER[z.cover][1]; if (z.cover === 'desert') c = mx([226, 192, 134], [206, 164, 108], n); else c = mx(c, c.map(v => v * .78), n); return c; }
  function drawGarden(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, held = A.held(S), Q = [cubeOf(p, 0), cubeOf(p, 1)];
    const sc = G.scene(S, 'garden|' + p.range, K => {
      const T = K.T; D3().backdrop(K, { top: '#DDE9F0', mid: '#A6C4D8', low: '#6E93AC' }); K.box([6.6, 4.9, .05], 'matt', { at: [0, -.30, -.125], bevel: .01, m: { color: '#D9D6CE' }, cast: false });
      const cv = document.createElement('canvas'); cv.width = 680; cv.height = 440; const x = cv.getContext('2d'), im = x.createImageData(680, 440), BARE = [150, 118, 84]; const cell = []; for (let j = 0; j < 88; j++) for (let i = 0; i < 136; i++) cell.push(gcell(TY((.5 - (j + .5) / 88) * GD + .25), p.range, RX(((i + .5) / 136 - .5) * GW)));
      const N0 = 680 * 440, E0 = new Uint8ClampedArray(N0 * 3), TH = new Float32Array(N0), KD = new Float32Array(N0); for (let j = 0; j < 440; j++) for (let i = 0; i < 680; i++) { const wx = 3.2 * (A.noise(i / 26, j / 26, 4) - .5), wy = 3.2 * (A.noise(i / 26 + 40, j / 26, 5) - .5), ci = clamp(Math.floor(i / 5 + wx), 0, 135), cj = clamp(Math.floor(j / 5 + wy), 0, 87), c = cell[cj * 136 + ci], n = A.fbm(i / 16, j / 16, 3, 6), q = j * 680 + i; let e = groundCol(c.z, c.pl, n); if ((c.pl.pond || 0) > .25 && A.fbm(i / 11 + 30, j / 11, 2, 9) < .20 + .32 * c.pl.pond) e = [58, 112, 140]; E0[q * 3] = e[0]; E0[q * 3 + 1] = e[1]; E0[q * 3 + 2] = e[2]; TH[q] = (A.hash(i >> 1, j >> 1, 2) - .5) * .5; KD[q] = .90 + .18 * A.hash(i, j, 1); }
      const paintG = gr => { const D = im.data; for (let q = 0; q < N0; q++) { const f = clamp(gr / 6 + TH[q], 0, 1), k = KD[q], o = q * 4, e = q * 3; D[o] = (BARE[0] + (E0[e] - BARE[0]) * f) * k; D[o + 1] = (BARE[1] + (E0[e + 1] - BARE[1]) * f) * k; D[o + 2] = (BARE[2] + (E0[e + 2] - BARE[2]) * f) * k; D[o + 3] = 255; } x.putImageData(im, 0, 0); };
      paintG(0); const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; K.sc.trash.push(tx); K.mesh(new T.PlaneGeometry(GW, GD), 'matt', { at: [0, .25, 0], m: { color: '#FFFFFF', map: tx, roughness: 1, envMapIntensity: .5 }, cast: false }); K.box([GW + .16, GD + .16, .10], 'wood', { at: [0, .25, -.053], bevel: .012, m: { color: '#A9825A' } });
      const sw = KINDS.map(([k, h, n], q) => { const s = A.plants(K, k, n), L = []; for (let t = 0; t < n * 30 && L.length < n; t++) { const u = A.hash(t, 1, 70 + q), v = A.hash(t, 2, 70 + q), X = (u - .5) * GW * .985, Y = (v - .5) * GD * .975 + .25, c = gcell(TY(Y), p.range, RX(X)); if (A.hash(t, 3, 70 + q) < Math.pow(clamp(sown(c.pl, k), 0, 1), 1.3)) L.push([X, Y, h * (.6 + .7 * A.hash(t, 4, 70)), A.hash(t, 5, 70), c]); } L.forEach((e, i) => { const vr = A.hash(i, 6, 71 + q), vs = A.hash(i, 7, 71 + q); if (k === 'broadleaf') s.tint(i, A.css([150 + 70 * vr, 178 + 50 * vs, 130 + 40 * vr])); else if (k === 'conifer' || k === 'palm') s.tint(i, A.css([190 + 55 * vr, 200 + 50 * vs, 180 + 50 * vr])); if (k === 'tuft') s.tint(i, A.css(e[4].z.cover === 'steppe' || e[4].z.cover === 'savanna' ? [222, 196, 112] : e[4].z.cover === 'tundra' ? [176, 160, 90] : [128, 172, 74])); }); s.L = L; s.k = k; return s; });
      /* the garden's two edges, printed */
      const ex = K.screen(GW, .12, { at: [0, -GD / 2 + .25 - .155, .004], px: 2600, lit: false }); ex.paint('r', (c, W, H) => { c.fillStyle = '#23405E'; c.fillRect(0, 0, W, H); c.fillStyle = '#FFF'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + H * .62 + 'px ' + A.SANS; [25, 50, 100, 200, 400, 800, 1600, 3200].forEach(r => { const X = (GXr(r) / GW + .5) * W; c.fillText(r.toLocaleString('en-US'), X, H * .56); }); }); 
      const ey = K.screen(.17, GD, { at: [-GW / 2 - .175, .25, .004], px: 200, lit: false }); ey.paint('t', (c, W, H) => { c.fillStyle = '#7A2B24'; c.fillRect(0, 0, W, H); c.fillStyle = '#FFF'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + W * .42 + 'px ' + A.SANS; [-15, -10, -5, 0, 5, 10, 15, 20, 25].forEach(t => c.fillText(neg(t) + '°', W * .5, (.5 - (GYt(t) - .25) / GD) * H)); }); [ [GW / 2 + .02], [-GW / 2 - .02] ].forEach(q => K.box([.03, GD + .1, .03], 'wood', { at: [q[0], .25, .01], bevel: .004 }));
      /* frames that mark where each cube's ground was cut from */
      const fr = ['#F07A2B', '#3D8BE8'].map(c => { const f = K.group(); [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([a, b]) => K.box(a ? [.012, .20, .012] : [.20, .012, .012], 'gloss', { in: f, at: [a * .10, b * .10, .14], bevel: 0, m: { color: c } })); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => K.box([.012, .012, .14], 'gloss', { in: f, at: [a * .10, b * .10, .07], bevel: 0, m: { color: c } })); return f; });
      const FL = ['fairbanks', 'chicago', 'denver', 'miami', 'singapore', 'dv', 'sf'].map(() => { const f = K.group(); K.rod([0, 0, 0], [0, 0, .34], .006, 'chrome', { in: f }); K.extrude([[0, 0], [.16, .045], [0, .09]], .005, 'gloss', { in: f, at: [0, 0, .24], rot: UP, m: { color: '#FFFFFF' } }); f.ring = K.cyl(.03, .006, 'gloss', { m: { color: '#FFFFFF' } }); f.arr = K.arrow('#FFFFFF', .007); return f; });
      /* the two cubes of ground and their jugs of water */
      const cubes = [0, 1].map(b => { const X = b ? .95 : -.95, s = .52, o = K.group({ at: [X, -1.62, 0] }); K.box([s + .10, s + .10, .07], 'wood', { in: o, at: [0, 0, -.05], bevel: .01, m: { color: b ? '#2E5F96' : '#B4602C' } }); const soil = K.screen(s, .20, { in: o, at: [0, -s / 2 - .001, .10], rot: UP, px: 300, lit: false }), sd = [-1, 1].map(q => { const e = K.screen(s, .20, { in: o, at: [q * (s / 2 + .001), 0, .10], rot: [PI / 2, q * PI / 2, 0], px: 300, lit: false }); return e; }), top = K.screen(s, s, { in: o, at: [0, 0, .201], px: 220, lit: false, rough: 1 }); K.box([s, s, .198], 'soil', { in: o, at: [0, 0, .099], bevel: 0 });
        [[s, .004, 0, -s / 2], [s, .004, 0, s / 2], [.004, s, -s / 2, 0], [.004, s, s / 2, 0]].forEach(q => K.box([q[0], q[1], .42], 'glass', { in: o, at: [q[2] * 1.02, q[3] * 1.02, .21], bevel: 0, order: 6, m: { opacity: .05, side: T.FrontSide } })); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, c]) => K.box([.009, .009, .44], 'steel', { in: o, at: [a * s / 2 * 1.02, c * s / 2 * 1.02, .22], bevel: 0 }));
        const sp = KINDS.map(([k], q) => { const n = { tuft: 90, moss: 40, cactus: 3, broadleaf: 3, conifer: 4, palm: 4, shrub: 6 }[k], w = A.plants(K, k, n, { in: o }); w.L = Array.from({ length: n }, (_, i) => [(A.hash(i, 1, 90 + q) - .5) * s * .86, (A.hash(i, 2, 90 + q) - .5) * s * .86, A.hash(i, 3, 90 + q)]); w.k = k; w.n = n; return w; });
        const TN = { a: new Float32Array(220 * 220), b: new Float32Array(220 * 220), s: new Float32Array(300 * 115), z: new Float32Array(300 * 115) }; for (let j = 0; j < 220; j++) for (let i = 0; i < 220; i++) { TN.a[j * 220 + i] = A.fbm(i / 26, j / 26, 3, 6 + b); TN.b[j * 220 + i] = A.fbm(i / 39 + 30, j / 39, 3, 9 + b); } for (let j = 0; j < 115; j++) for (let i = 0; i < 300; i++) { TN.s[j * 300 + i] = A.fbm(i / 16, j / 10, 3, 3 + b); TN.z[j * 300 + i] = A.fbm(i / 7, j / 2.5, 2, 4); } const J = [0, 1].map(j => { const v = K.vessel([[0, .006], [.052, .006], [.055, .012], [.055, .46]], { in: o, at: [(b ? 1 : -1) * (s / 2 + .13 + (b ? j : 1 - j) * .15), -.06, -.015], t: .002 }); return v; }); return { o, soil, sd, top, sp, J, s, TN }; });
      const JB = A.jobs(); let first = 1; let gk = '', ck = ['', ''], done = -1;
      return s => {
        const q = s.p, gr = s.gr, k = gr >= 20 ? 20 : Math.floor(gr * 6) / 6; if (Math.floor(gr) !== done) { done = Math.floor(gr); JB.add('p', () => { paintG(gr); tx.needsUpdate = true; }); } if (gk !== k) { gk = k; sw.forEach((w, wi) => JB.add('w' + wi, () => { w.L.forEach((e, i) => { const f = A.sm(e[3] * 6, 7 + e[3] * 12, gr); w.put(i, e[0], e[1], 0, Math.max(.0004, e[2] * f)); }); w.done(w.L.length); })); }
        const CB = [cubeOf(q, 0), cubeOf(q, 1)]; CB.forEach((c, b) => { fr[b].position.set(GXr(c.rain), GYt(c.mean), 0); const o = cubes[b], kk = [c.rain, c.mean, q.range, gr >= 20 ? 20 : Math.floor(gr * 2) / 2].join(); if (ck[b] === kk) return; ck[b] = kk; const f = A.sm(0, 10, gr), z = c.z, pd = (c.pl.pond || 0);
          o.sp.forEach(w => { const m = Math.round(w.n * clamp(sown(c.pl, w.k), 0, 1) * (w.k === 'tuft' || w.k === 'moss' ? 1 : 1)), h = { tuft: .085, moss: .055, cactus: .26, broadleaf: .32, conifer: .33, palm: .36, shrub: .09 }[w.k], one = m || (sown(c.pl, w.k) > .12 ? 1 : 0); for (let i = 0; i < one; i++) { const e = w.L[i]; w.put(i, e[0], e[1], .20, Math.max(.0004, h * (.75 + .4 * e[2]) * A.sm(e[2] * 5, 8 + e[2] * 11, gr))); if (w.k === 'tuft') w.tint(i, z.cover === 'steppe' || z.cover === 'savanna' ? '#DEC470' : z.cover === 'tundra' ? '#B0A05A' : '#80AC4A'); } w.done(one); });
          JB.add('o' + b, () => o.top.paint(kk, (x2, W, H) => { const im2 = x2.createImageData(W, H), D = im2.data; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const n = o.TN.a[j * 220 + i], n2 = o.TN.b[j * 220 + i]; let e = D3().mix3([150, 118, 84], groundCol(z, c.pl, n), f); if (z.cover === 'desert') e = e.map(v => v * (.94 + .10 * Math.sin((j + 11 * n) / 3))); if (pd > .15 && n2 < .26 + .30 * pd * f) e = D3().mix3(e, [44, 98, 130], .9 * f); const t = .90 + .20 * A.hash(i, j, 1), o4 = (j * W + i) * 4; D[o4] = e[0] * t; D[o4 + 1] = e[1] * t; D[o4 + 2] = e[2] * t; D[o4 + 3] = 255; } x2.putImageData(im2, 0, 0); }));
          const fz = c.mean < -5; [o.soil].concat(o.sd).forEach((sc2, si) => JB.add('s' + b + si, () => sc2.paint(kk, (x2, W, H) => { const im2 = x2.createImageData(W, H), D = im2.data, wet = clamp(c.rain / Math.max(60, c.pet), 0, 1.4) / 1.4; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const n = o.TN.s[j * 300 + i], y = j / H; let e = z.cover === 'desert' ? [206, 170, 116] : D3().mix3([88, 62, 42], [122, 92, 64], y); e = D3().mix3(e, [40, 58, 74], f * .55 * wet * A.sm(-.2, .6, y + .4 * (n - .5) + wet - .5)); if (fz && y > .38 + .12 * (n - .5)) e = D3().mix3([172, 196, 210], [128, 140, 148], o.TN.z[j * 300 + i]); if (A.hash(i >> 2, j >> 2, 7) > .965) e = e.map(v => v * 1.25); const t = .82 + .30 * n + .08 * A.hash(i, j, 2), o4 = (j * W + i) * 4; D[o4] = e[0] * t; D[o4 + 1] = e[1] * t; D[o4 + 2] = e[2] * t; D[o4 + 3] = 255; } x2.putImageData(im2, 0, 0); })));
          const jf = A.sm(0, 6, gr); o.J[0].fill(.006 + Math.min(.45, c.rain / 4000 * .45 * 2) * jf, '#3E96DA', .8); o.J[1].fill(.006 + Math.min(.45, c.pet / 4000 * .45 * 2) * jf, '#F0A040', .75); });
        first || (window.__FX && window.__FX.pin) ? JB.all() : JB.run(4); first = 0; const L = flagsOf(q); FL.forEach((f, i) => { const e = L[i]; f.visible = f.ring.visible = !!e; f.arr.visible = false; if (!e) return; const a = [GXr(e.r0), GYt(e.t0)], b = [GXr(e.r1), GYt(e.t1)]; f.position.set(b[0], b[1], 0); f.ring.position.set(a[0], a[1], .003); if (Math.hypot(a[0] - b[0], a[1] - b[1]) > .05) { f.arr.visible = true; f.arr.set([a[0], a[1], .05], [b[0], b[1], .05]); } });
      };
    }, { id: 'garden', focus: [0, -.1, .1], radius: 2.5, light: [-.65, -.55, .9], env: .75, frame: [[-GW / 2 - .16, -1.95, -.1], [GW / 2 + .16, .25 + GD / 2, .16]], frameN: [[-GW / 2 - .1, -1.9, -.1], [GW / 2 + .1, .25 + GD / 2, .2]], view: { theta: -PI / 2 + .02, phi: .56 } });
    G.draw(g, S, sc, {}); Q.forEach((c, b) => G.handle(g, S, [GXr(c.rain), GYt(c.mean), .14], 'cube' + b)); const FLG = flagsOf(p), grown = S.gr >= 12;
    G.labels(g, S, Q.map((c, b) => ({ at: [b ? .95 : -.95, -1.89, .02], text: 'AB'[b] + ': ' + f0(c.rain) + ' mm, ' + neg(f0(c.mean)) + ' °C', sub: held ? 'empty ground' : grown ? COVER[c.z.cover][0] : 'year ' + f0(S.gr), side: 'b', colour: b ? '#B8DCFF' : '#FFC9A8' })).concat(held ? [] : FLG.map(e => ({ at: [GXr(e.r1), GYt(e.t1), .33], text: e.name + ': ' + BIG[e.z1.big], sub: e.z1.big !== e.z0.big ? 'was ' + BIG[e.z0.big] : COVER[e.z1.cover][0], side: 't' }))).concat(nar || held ? [] : [{ at: [-.95 - .46, -1.68, .3], text: 'rain ' + f0(Q[0].rain) + ' mm', sub: grown ? 'air could dry up ' + f0(Q[0].pet) + ' mm' : 'blue: rain · orange: what air dries up', side: 'l', colour: '#8FCBFF' }, { at: [.95 + .46, -1.68, .3], text: 'rain ' + f0(Q[1].rain) + ' mm', sub: grown ? 'air could dry up ' + f0(Q[1].pet) + ' mm' : null, side: 'r', colour: '#8FCBFF' }]));
    const nm = c => COVER[c.z.cover][0]; K0.header(g, held ? 'Bare ground everywhere: each spot has its own rain and warmth' : !grown ? 'Year ' + f0(S.gr) + ': every spot grows what its rain and warmth allow' : 'A is ' + nm(Q[0]) + ', B is ' + nm(Q[1]), 'to the right: twice the rain at each step · to the back: colder · carry the two frames to other climates');
  }
  function onPointer() {}
  function onDrag(S, e) {
    const p = S.p, A = A3(); S.drag = e.phase !== 'end' && e.phase !== 'cancel'; const al = (a, b, x, y) => A.along(S, e, a, b, x, y);
    if (e.id === 'pivot') { const t = al([TX(-44), -.20, .20], [TX(34), -.20, .20], -44, 34); p.pivot = Math.round(t * 10) / 10; }
    if (e.id === 'freak') { const t = Math.round(al([TX(-35), 0, 1.84], [TX(30), 0, 1.84], -35, 30)); if (t !== p.freakT) { p.freakT = t; setBeam(S); } }
    if (e.id === 'glass') { S.took = 1; const v = al([FD.w / 2 + .10, FY(-1), .03], [FD.w / 2 + .10, FY(29), .03], 0, 30); p.glass = S.drag ? v : Math.round(v); }
    if (e.id === 'rake') { p.nr = Math.max(1, Math.round(al([-FD.w / 2 - .13, FY(p.from - 1), .6], [-FD.w / 2 - .13, FY(29), .6], 1, 31 - p.from))); refit(S); }
    if (e.id === 'month0' || e.id === 'month1') { const b = +e.id[5]; S.mf = Math.min(11.99, al([TUX(b, -.5), -.34, .05], [TUX(b, 11.5), -.34, .05], 0, 12)); p.month = Math.round(S.mf * 100) / 100; S.took = 1; }
    if (e.id === 'mount') p.mx = Math.round(al([CX(ridgeU({ mx: 0 }, .30)), CY(.30), p.h * ZK], [CX(ridgeU({ mx: 1 }, .30)), CY(.30), p.h * ZK], 0, 1) * 50) / 50;
    if (e.id === 'high') { const hx = CX(ridgeU(p, .74)); p.h = Math.round(al([hx, CY(.74), .05], [hx, CY(.74), .05 + 4 * ZK], 0, 4) * 10) / 10; }
    if (e.id === 'pin0' || e.id === 'pin1') { const q = A.onPlane(S, e, .18), u = Math.round(clamp(q[0] / CW + .5, .04, .96) * 100) / 100, v = Math.round(clamp(q[1] / CH + .5, .04, .96) * 100) / 100; if (e.id === 'pin0') { p.px = u; p.py = v; } else { p.qx = u; p.qy = v; } }
    if (e.id === 'cube0' || e.id === 'cube1') { const q = A.onPlane(S, e, .14), r = RX(q[0]), t = Math.round(TY(q[1])), rr = r < 100 ? Math.round(r / 5) * 5 : r < 1000 ? Math.round(r / 10) * 10 : Math.round(r / 50) * 50; if (e.id === 'cube0') { p.aP = clamp(rr, 20, 4000); p.aT = t; } else { p.bP = clamp(rr, 20, 4000); p.bT = t; } }
  }

  /* ============================================================
     GRAPHS
     ============================================================ */
  function waiting(S, g, words) { const c = g.ctx; c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#A9B6D3'; c.font = '500 13px "IBM Plex Sans",sans-serif'; c.fillText(words || 'This graph appears with your result.', g.w / 2, g.h / 2, g.w - 20); c.restore(); }
  const late = S => { const A = A3(), a = A ? A.asked(S) : 'off'; return a === 'ask' || a === 'run' || (A && A.held(S)); };
  const SHC = {}; const shiftOf = (p, t) => { const k = [p.town, p.seed, p.warm, t].join(); return SHC[k] || (SHC[k] = [1, 2, 3, 5, 8, 13, 22, 36, 60, 100, 170, 280, 470, 930].map(n => { const m = M.pile({ town: p.town, n, warm: p.warm, freakT: 0, freakN: 0, seed: p.seed }).mean; return [Math.log10(n), Math.abs(t - m) / (n + 1)]; })); };
  function plot1(S, g) {
    const p = S.p, K = kit();
    if (p.setup === 'weathervsclimate') {
      const H = {}, k0 = S.stage === 'pour' ? Math.floor(S.k) : p.n; let mx = 1; S.pile.balls.slice(0, k0).forEach(b => { const k = Math.round((b.T + p.warm) / 2) * 2; H[k] = (H[k] || 0) + 1; mx = Math.max(mx, H[k]); }); const Kk = K.plotKey(g, [{ c: '#7CC8FF', label: 'January days in ' + nameOf(p.town) }, { c: '#E0218A', label: 'freak days' }]);
      const P = g.Plot({ xmin: -45, xmax: 35, ymin: 0, ymax: mx * 1.15, pad: { t: Kk.t }, xlabel: 'temperature of the day, °' + p.units, ylabel: 'number of days', xfmt: v => neg(f0(p.units === 'F' ? v * 1.8 + 32 : v)), yfmt: f0 }).frame(); P.clip(() => { Object.keys(H).forEach(k => P.bar(+k, H[k], 1.7, 0, '#7CC8FF')); if ((S.stage === 'fell' || S.stage === 'told') && p.freakN >= 1) P.bar(p.freakT, p.freakN, 1.7, 0, '#E0218A'); if (S.flag0 != null) P.vline(S.flag0 + 0, '#9CCBFF', [4, 3]); }); Kk.draw(P); return;
    }
    if (p.setup === 'build') {
      const gi = Math.round(S.gl), Kk = K.plotKey(g, [{ c: '#EAFBFF', label: 'the average of ' + p.nr + ' year' + (p.nr > 1 ? 's' : '') }].concat(gi ? [{ c: '#FFB27A', label: 'the year ' + (1990 + gi) }] : [])), a = [S.R.month].concat(gi ? [S.F.months[gi - 1]] : []).flat(), lo = Math.floor(Math.min(...a) / 5) * 5 - 2, hi = Math.ceil(Math.max(...a) / 5) * 5 + 2;
      const P = g.Plot({ xmin: -.5, xmax: 11.5, ymin: lo, ymax: hi, pad: { t: Kk.t }, xlabel: 'month', ylabel: '°C, average of the month', xticks: [0, 2, 4, 6, 8, 10], xfmt: v => MON[Math.round(v)] || '', yfmt: v => neg(f0(v)) }).frame(); P.clip(() => { P.line(S.R.month.map((v, m) => [m, v]), '#EAFBFF', 3); if (gi) S.F.months[gi - 1].forEach((v, m) => { P.line([[m, S.R.month[m]], [m, v]], Math.abs(v - S.R.month[m]) <= p.tol ? '#7CF0B0' : '#FFB27A', 1.5); P.dot(m, v, 4.5, '#FFB27A', '#0B0F18'); }); }); Kk.draw(P); return;
    }
    if (p.setup === 'graphs') {
      const H = [hillOf(p, 0), hillOf(p, 1)], n = b => p.names && H[b].name || 'Hill ' + 'AB'[b], Kk = K.plotKey(g, [{ c: '#9CCBFF', label: 'rain, ' + n(0) }, { c: '#FFB98A', label: 'rain, ' + n(1) }]), ym = Math.max(100, ...H[0].P, ...H[1].P) * 1.12;
      const P = g.Plot({ xmin: -.6, xmax: 11.6, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'month', ylabel: 'mm of rain', xticks: [0, 2, 4, 6, 8, 10], xfmt: v => MON[Math.round(v)] || '', yfmt: f0 }).frame(); P.clip(() => { for (let m = 0; m < 12; m++) { P.bar(m - .2, H[0].P[m], .36, 0, '#9CCBFF'); P.bar(m + .2, H[1].P[m], .36, 0, '#FFB98A'); } P.vline(clamp(S.mf - .5, -.5, 11.5), 'rgba(255,214,107,.7)', [3, 3]); }); Kk.draw(P); return;
    }
    if (p.setup === 'maps') {                                     // a slice of the map along the string from pin P to pin Q
      const C = countryNow(p), Q = pinsOf(p), n = 60, F = (A2) => { const o = []; for (let i = 0; i <= n; i++) { const f = i / n; o.push([f * 100, bil(A2, C, lerp(Q[0][0], Q[1][0], f), lerp(Q[0][1], Q[1][1], f))]); } return o; }, R = F(C.rain), Zs = F(C.z), ym = Math.max(500, ...R.map(q => q[1])) * 1.12, Kk = K.plotKey(g, [{ c: '#8FCBFF', label: 'rain in a year, mm' }, { c: '#B59A7A', label: 'height of the land' }]);
      const P = g.Plot({ xmin: 0, xmax: 100, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'along the line from pin P to pin Q, %', ylabel: 'mm of rain in a year', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.line(Zs.map(q => [q[0], Math.max(0, q[1]) / 4000 * ym * .8]), '#B59A7A', 3); if (!late(S) || A3().asked(S) === 'run') P.line(R, '#8FCBFF', 2.6); P.hline(400, 'rgba(255,214,107,.5)', [4, 3]); P.tag(2, 400, 'dry below this line', '#FFD66B', 'left', -8); }); Kk.draw(P); return;
    }
    const Q = [cubeOf(p, 0), cubeOf(p, 1)], ym = Math.max(200, Q[0].rain, Q[1].rain, Q[0].pet, Q[1].pet) * 1.15, on = S.gr > 1, Kk = K.plotKey(g, [{ c: '#6FB6F0', label: 'rain that falls' }, { c: '#F0A040', label: 'what the air could dry up' }]); const P = g.Plot({ xmin: .4, xmax: 2.6, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'cube', ylabel: 'mm in a year', xticks: [1, 2], xfmt: v => v < 1.5 ? 'A' : 'B', yfmt: f0 }).frame(); if (!on) { waiting(S, g, 'Answer first. The bars grow with the garden.'); return; } P.clip(() => { Q.forEach((c, b) => { P.bar(b + .82, c.rain, .3, 0, '#6FB6F0'); P.bar(b + 1.18, c.pet, .3, 0, '#F0A040'); }); }); Kk.draw(P);
  }
  const DRC = {}; const dryCurve = p => { const k = [p.h, p.wind, p.wspeed, p.lat].join(); if (!DRC[k]) { DRC[k] = []; for (let i = 0; i <= 10; i++) DRC[k].push([i * 10, land(p, { mx: i / 10 }).dryShare * 100]); } return DRC[k]; };
  const FITS = {}; const fitCurve = p => { const k = [p.place, p.seed, p.from, p.nr].join(); return FITS[k] || (FITS[k] = [.5, 1, 1.5, 2, 2.5, 3, 4, 5].map(t => [t, M.fits({ town: p.place, seed: p.seed, from: p.from - 1, n: p.nr, tol: t }).filter(f => f.ok).length])); };
  function plot2(S, g) {
    const p = S.p, K = kit();
    if (late(S)) { waiting(S, g); return; }
    if (p.setup === 'weathervsclimate') {
      const C = shiftOf(p, p.freakT), Kk = K.plotKey(g, [{ c: '#FF9AD0', label: 'one freak day of ' + neg(f0(p.freakT)) + ' °C' }, { c: '#FFFFFF', dot: true, label: 'your beam' }], 'each step to the right is ten times more days'), ym = Math.max(1, ...C.map(q => q[1])) * 1.1;
      const P = g.Plot({ xmin: 0, xmax: 3, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'days already on the beam', ylabel: 'how far the average moves, °C', xticks: [0, 1, 2, 3], xfmt: v => String(Math.round(Math.pow(10, v))), yfmt: v => v.toFixed(ym < 4 ? 1 : 0) }).frame(); P.clip(() => { P.line(C, '#FF9AD0', 2.6); if (p.freakN >= 1) P.dot(Math.log10(p.n), Math.abs(moved(S)), 6, '#FFFFFF', '#0B0F18'); }); Kk.draw(P); return;
    }
    if (p.setup === 'build') { const C = fitCurve(p), Kk = K.plotKey(g, [{ c: '#7CF0B0', label: nameOf(p.place) }]), P = g.Plot({ xmin: 0, xmax: 5.2, ymin: 0, ymax: 31, pad: { t: Kk.t }, xlabel: 'how far a month may be off and still fit, °C', ylabel: 'years that fit, of 30', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.line(C, '#7CF0B0', 2.6); C.forEach(q => P.dot(q[0], q[1], 3, '#7CF0B0', '#0B0F18')); P.dot(p.tol, allFit(S), 6, '#FFFFFF', '#0B0F18'); }); Kk.draw(P); return; }
    if (p.setup === 'graphs') { const H = [hillOf(p, 0), hillOf(p, 1)], n = b => p.names && H[b].name || 'Hill ' + 'AB'[b], Kk = K.plotKey(g, [{ c: '#9CCBFF', label: 'water in the soil, ' + n(0) }, { c: '#FFB98A', label: 'water in the soil, ' + n(1) }]), P = g.Plot({ xmin: 0, xmax: 12, ymin: 0, ymax: 105, pad: { t: Kk.t }, xlabel: 'month', ylabel: '% full', xticks: [.5, 2.5, 4.5, 6.5, 8.5, 10.5], xfmt: v => MON[Math.floor(v)] || '', yfmt: f0 }).frame(); P.clip(() => { [0, 1].forEach(b => { const o = []; for (let d = 0; d < 365; d += 3) o.push([d / 365 * 12, H[b].y.wet[d] * 100]); P.line(o, b ? '#FFB98A' : '#9CCBFF', 2.4); }); P.vline(S.mf, 'rgba(255,214,107,.7)', [3, 3]); }); Kk.draw(P); return; }
    if (p.setup === 'maps') { const C = dryCurve(p), Kk = K.plotKey(g, [{ c: '#E8C88A', label: 'dry land, for each place of the mountains' }]), P = g.Plot({ xmin: 0, xmax: 100, ymin: 0, ymax: 100, pad: { t: Kk.t }, xlabel: 'west coast  ←  place of the mountains  →  east coast', ylabel: '% of the land that is dry', xticks: [0, 25, 50, 75, 100], xfmt: v => v === 0 ? 'W' : v === 100 ? 'E' : '', yfmt: f0 }).frame(); P.clip(() => { P.line(C, '#E8C88A', 2.6); P.dot(p.mx * 100, countryNow(p).dryShare * 100, 6, '#FFFFFF', '#0B0F18'); }); Kk.draw(P); return; }
    /* zones: the garden as a chart, with the flags' towns on it */
    const Kk = K.plotKey(g, ['tropical', 'dry', 'mild', 'coldwinter', 'polar'].map(b => ({ c: ZCOL[b], label: BIG[b] }))), P = g.Plot({ xmin: LR[0], xmax: LR[1], ymin: -20, ymax: 30, pad: { t: Kk.t }, xlabel: 'rain in a year, mm', ylabel: 'average temperature, °C', xticks: [50, 200, 800, 3200].map(Math.log2), xfmt: v => String(Math.round(Math.pow(2, v))), yfmt: v => neg(f0(v)) }).frame();
    P.clip(() => { for (let i = 0; i < 48; i++) for (let j = 0; j < 30; j++) { const x = LR[0] + (i + .5) / 48 * (LR[1] - LR[0]), t = -20 + (j + .5) / 30 * 50, z = gcell(t, p.range, Math.pow(2, x)).z; P.line([[x - (LR[1] - LR[0]) / 96, t], [x + (LR[1] - LR[0]) / 96, t]], ZCOL[z.big], Math.max(3, (P.y0 - P.y1) / 30 + .6)); } flagsOf(Object.assign({}, p, { flag: 'all' })).forEach(e => { P.dot(Math.log2(e.r1), e.t1, 4, '#FFFFFF', '#0B0F18'); P.tag(Math.log2(e.r1), e.t1, e.name, '#FFFFFF', e.r1 > 900 ? 'right' : 'left', -9); }); [0, 1].forEach(b => { const c = cubeOf(p, b); P.dot(Math.log2(c.rain), c.mean, 6, b ? '#3D8BE8' : '#F07A2B', '#FFFFFF'); }); }); Kk.draw(P);
  }
  const ZCOL = { tropical: '#2E7D4F', dry: '#C9A25C', mild: '#6E9E4E', coldwinter: '#4C7FA8', polar: '#8E97B5' };

  /* ============================================================
     READOUTS AND WORDS
     ============================================================ */
  function readouts(S) {
    const p = S.p, held = A3() && window.__R ? A3().held(S) : false, q = (label, value, unit, hint, flag, hide) => (held || hide ? { label, value: '?', unit: '', hint: hide && !held ? 'after your test' : '' } : { label, value, unit, hint, flag }), lt = late(S);
    if (p.setup === 'weathervsclimate') { const u = '°' + p.units, tc = v => neg((p.units === 'F' ? v * 1.8 + 32 : v).toFixed(2)), lev = S.flag0 != null; return [{ label: 'The wedge is under', value: tc(p.pivot), unit: u, hint: S.stage === 'pour' ? 'the beam is still held' : S.stage === 'level' || S.stage === 'fell' ? 'slide it until the beam is level' : 'level' }].concat(p.rival !== 'none' && !held ? [{ label: 'Average of the second beam', value: tc(M.pile({ town: p.rival, n: p.n, warm: 0, freakT: 0, freakN: 0, seed: p.seed }).mean), unit: u, hint: nameOf(p.rival) }] : []).concat([{ label: 'Days on the beam', value: String(Math.round(S.stage === 'pour' ? S.k : p.n + (S.stage === 'told' || S.stage === 'fell' ? p.freakN : 0))), unit: '' }, q('Average before', lev ? tc(S.flag0) : '—', lev ? u : '', lev ? 'the first balance point' : 'level the beam to find it'), q('Average after', S.flag1 != null ? tc(S.flag1) : '—', S.flag1 != null ? u : '', S.flag1 != null ? 'with the freak days' : 'level the beam again', 'accent'), q('The average moved', S.flag1 != null ? degD(p, S.flag1 - S.flag0, 2).split(' ')[0] : '—', S.flag1 != null ? u : '', '', 'accent')]).concat(S.stage === 'pour' || held ? [] : [{ label: 'Coldest and warmest day', value: neg(f0(Math.min(...S.pile.balls.map(b => b.T)) + p.warm)) + ' … ' + neg(f0(Math.max(...S.pile.balls.map(b => b.T)) + p.warm)), unit: '°C', hint: 'the weather, not the climate' }]); }
    if (p.setup === 'build') { const gi = Math.round(S.gl), f = gi ? S.fit[gi - 1] : null; return [{ label: 'Years levelled by the rake', value: String(p.nr), unit: '', hint: (1990 + p.from) + ' to ' + (1989 + p.from + p.nr) }, { label: 'The glass is at row', value: f0(p.glass), unit: 'of 30' }, q('Years tried so far', String(nSeen(S)), 'of 30'), q('Years that fit', String(nFit(S)), '', 'all twelve months within ' + p.tol + ' °C', 'accent')].concat(f ? [q('In the glass now', String(1990 + gi), '', f.ok ? 'fits' : f.bad + ' months too far off'), q('Its oddest month', MON[f.worst.m] + ', ' + (f.worst.diff > 0 ? '+' : '−') + f1(Math.abs(f.worst.diff)), '°C')] : []); }
    if (p.setup === 'graphs') { const d = dayOf(S.mf), m = Math.min(11, Math.floor(S.mf)); return [0, 1].flatMap(b => { const h = hillOf(p, b), n = p.names && h.name || 'Hill ' + 'AB'[b]; return [{ label: n + ', ' + MON[m], value: f0(h.P[m]), unit: 'mm', hint: 'at ' + neg(f1(h.T[m])) + ' °C' }, q(n + ', soil', f0(h.y.wet[d] * 100), '% full', h.y.green[d] > .66 ? 'grass is green' : h.y.green[d] > .33 ? 'grass is fading' : 'grass is brown', 'accent')]; }).concat([{ label: 'Rain in a year', value: f0(hillOf(p, 0).total) + ' and ' + f0(hillOf(p, 1).total), unit: 'mm' }]); }
    if (p.setup === 'maps') { const C = countryNow(p), Q = pinsOf(p); return [q('Dry land', f0(C.dryShare * 100), '%', 'under 400 mm a year', 'accent'), q('Dry land at the start', f0(S.dry0 * 100), '%'), q('Rain at P', f0(bil(C.rain, C, Q[0][0], Q[0][1])), 'mm a year'), q('Rain at Q', f0(bil(C.rain, C, Q[1][0], Q[1][1])), 'mm a year'), q('Average at P and Q', neg(f1(bil(C.T, C, Q[0][0], Q[0][1]))) + ' and ' + neg(f1(bil(C.T, C, Q[1][0], Q[1][1]))), '°C')]; }
    const Q = [cubeOf(p, 0), cubeOf(p, 1)], on = S.gr >= 12; return [{ label: 'Years grown', value: f0(S.gr), unit: '' }].concat(Q.flatMap((c, b) => [q('Air could dry up, ' + 'AB'[b], f0(c.pet), 'mm a year', 'rain ' + f0(c.rain) + ' mm', null, !on), q('Ground ' + 'AB'[b], on ? COVER[c.z.cover][0] : '…', '', on ? BIG[c.z.big] + ' zone' : 'still growing', 'accent')])); void lt;
  }
  const PLAIN = {
    weathervsclimate: 'average = all the temperatures added up ÷ how many days there are. One new day moves it by its distance from the average ÷ the number of days.',
    build: 'climate = the average of many years. One year has odd months; thirty years level them out.',
    graphs: 'what a hill looks like = rain that falls − water that dries up, month by month, and what the soil can keep from one month to the next.',
    maps: 'air that climbs cools and drops its rain, so the side the wind meets is wet and the side behind is dry.',
    zones: 'wet or dry ground = rain that falls compared with what the air can dry up. Warm air dries up far more than cold air.' };
  function equation(S) {
    const p = S.p;
    if (p.setup === 'weathervsclimate') return '<i>shift</i> = <i>N</i><sub>freak</sub>(<i>T</i><sub>freak</sub> − mean) ÷ (<i>N</i> + <i>N</i><sub>freak</sub>) = ' + f0(p.freakN) + ' × (' + neg(f0(p.freakT)) + ' − mean) ÷ ' + f0(p.n + p.freakN);
    if (p.setup === 'build') return 'month average = (sum of its days) ÷ (number of its days), then the mean of ' + p.nr + ' years';
    if (p.setup === 'graphs') return 'change in soil water = rain + melting snow − evaporation − runoff, day by day';
    if (p.setup === 'maps') return 'vapour carried in = rain dropped + vapour carried on';
    return 'dryness = rain ÷ what the air could dry up: A ' + f2(p.aP / Math.max(1, cubeOf(p, 0).pet)) + ', B ' + f2(p.bP / Math.max(1, cubeOf(p, 1).pet));
  }
  const EQ_NOTE = S => ({
    weathervsclimate: 'A beam is level when its pivot is at the average, because warm and cold balls then push equally hard. The days are made by a weather model that matches this town’s real averages and spread.',
    build: 'The days are made by a weather model that matches the town’s real 1991 to 2020 averages and how much its months differ from year to year.',
    graphs: 'One box of soil under each hill. It fills with rain and melted snow, dries by warmth and day length, and spills over when full. Both towns use the same soil.',
    maps: 'The country is invented. Wind carries vapour from the sea; it rains where the air climbs, and a little everywhere. It gets 6.5 °C colder for each kilometre up. Real mountains also bend the wind, which this model leaves out.',
    zones: 'What the air could dry up comes from the temperature and day length alone. Real soil, slope, fire and people also decide what grows. Rain here falls evenly through the year.' })[S.p.setup];

  /* ============================================================
     PREDICT FIRST
     ============================================================ */
  const bucket = v => { const a = Math.abs(v); return a < .5 ? 'tiny' : a < 2.5 ? 'one' : 'five'; };
  const PREDICT = {
    weathervsclimate: { ask: S => { const p = S.p, k = Math.round(p.freakN); return 'The beam holds ' + (p.n === 930 ? '930 January days, thirty years of them,' : p.n + ' January day' + (p.n > 1 ? 's' : '')) + ' in ' + nameOf(p.town) + (p.warm ? ', each made ' + f0(Math.abs(p.warm)) + ' °C ' + (p.warm > 0 ? 'warmer' : 'colder') : '') + '. ' + (k > 1 ? k + ' freak days of ' : k === 1 ? 'One freak day of ' : 'No freak day, not even one of ') + neg(f0(p.freakT)) + ' °C ' + (k > 1 ? 'are' : 'is') + ' added. How far will the average move?'; },
      options: [{ v: 'five', label: 'About 5 °C, or more' }, { v: 'one', label: 'About 1 °C' }, { v: 'tiny', label: 'Much less than 1 °C' }], about: S => [S.p.town, S.p.n, S.p.freakT, Math.round(S.p.freakN), S.p.warm].join(), answer: S => bucket(moved(S)), now: 'When the balls have landed, slide the wedge until the beam is level. Then the freak day falls.', done: S => S.stage === 'told',
      why: S => { const p = S.p; return 'It moved ' + degD(p, Math.abs(moved(S)), 2) + '. ' + (p.n >= 200 ? 'One day is one ball among ' + p.n + '. All the others share its push.' : 'With so few days on the beam, each one has a big say. That is why climate is worked out from thirty years.'); } },
    build: { ask: S => 'Thirty years in ' + nameOf(S.p.place) + ' are averaged into one sheet of glass. In how many of those 30 years was every single month within ' + S.p.tol + ' °C of that average?', options: [{ v: 'none', label: 'None' }, { v: 'few', label: '1 to 9' }, { v: 'half', label: '10 to 20' }, { v: 'most', label: 'More than 20' }], about: S => [S.p.place, S.p.tol, S.p.nr, S.p.from, S.p.seed].join(),
      answer: S => { const n = M.fits({ town: S.p.place, seed: S.p.seed, from: S.p.from - 1, n: S.p.nr, tol: S.p.tol }).filter(f => f.ok).length; return n < 1 ? 'none' : n < 10 ? 'few' : n <= 20 ? 'half' : 'most'; }, now: 'Carry the glass through all 30 rows and look for green.', done: S => nSeen(S) >= 30, why: S => { const n = allFit(S); return (n ? n + ' of the 30 fit. ' : 'Not one. ') + (n > 9 ? 'Here the months hardly change from year to year, so most of them stay near the average.' : 'Each year has a few odd months, warm or cold. The average levels them out, so it looks like no single year.'); } },
    graphs: { ask: S => { const p = S.p, H = [hillOf(p, 0), hillOf(p, 1)], own = p.twA === 'own' && p.twB === 'own'; return own ? 'Hill A gets ' + p.mmA + ' mm of rain a year' + seaSay(p.seA) + ' Hill B gets ' + p.mmB + ' mm' + seaSay(p.seB) + ' Both are equally warm. Which hill will be greener in the middle of August?' : 'Look at the two graphs: rain in the tubes, warmth on the red thread. Which hill will be greener in the middle of August: A, on the left, or B? Rain in a year: ' + f0(H[0].total) + ' and ' + f0(H[1].total) + ' mm.'; }, options: [{ v: 'A', label: 'Hill A' }, { v: 'B', label: 'Hill B' }, { v: 'same', label: 'Both the same' }], about: S => [S.p.twA, S.p.twB, S.p.mmA, S.p.seA, S.p.mmB, S.p.seB, S.p.hot, S.p.cold, S.p.depth].join(),
      answer: S => { const a = hillOf(S.p, 0).y.green[226], b = hillOf(S.p, 1).y.green[226]; return Math.abs(a - b) < .12 ? 'same' : a > b ? 'A' : 'B'; }, now: 'Pull the month ring along to August and watch the soil.', done: S => S.mf >= 7.45, why: S => { const a = hillOf(S.p, 0), b = hillOf(S.p, 1), x = a.y.green[226], y = b.y.green[226], w = Math.abs(x - y) < .12; return w ? 'In August both soils hold about the same share of water.' : 'In August the soil under A is ' + f0(a.y.wet[226] * 100) + ' % full and under B ' + f0(b.y.wet[226] * 100) + ' %. Plants need water in the warm months; rain that came long before has dried up or run off.'; } },
    maps: { ask: S => 'The wind blows from the ' + (S.p.wind === 'W' ? 'west' : 'east') + ', and mountains ' + f1(S.p.h) + ' km high stand ' + placeSay(S.mx0 == null ? S.p.mx : S.mx0) + '. You will slide them to the ' + (S.p.wind === 'W' ? 'west' : 'east') + ' coast, where the wind comes ashore. What will happen to the dry land?', options: [{ v: 'up', label: 'It grows' }, { v: 'down', label: 'It shrinks' }, { v: 'same', label: 'It stays the same size' }], about: S => [S.p.wind, S.p.h, S.p.wspeed, S.p.lat].join(), now: S => 'Take the gold ring and slide the mountains to the coast.',
      answer: S => { const d = (land(S.p, { mx: S.p.wind === 'W' ? .05 : .95 }).dryShare - S.dry0) * 100; return Math.abs(d) < 3 ? 'same' : d > 0 ? 'up' : 'down'; }, done: S => S.p.wind === 'W' ? S.p.mx <= .10 : S.p.mx >= .90, why: S => { const a = S.dry0 * 100, b = countryNow(S.p).dryShare * 100; return 'Dry land went from ' + f0(a) + ' % to ' + f0(b) + ' %. ' + (Math.abs(a - b) < 3 ? 'Flat land lifts no air, so its place changes nothing.' : 'Air drops its rain as it climbs. Everything behind the mountains gets only what is left, so where they stand decides who stays dry.'); } },
    zones: { ask: S => { const p = S.p; return 'Cube A gets ' + p.aP.toLocaleString('en-US') + ' mm of rain a year, at ' + neg(f0(p.aT)) + ' °C on average. Cube B gets ' + p.bP.toLocaleString('en-US') + ' mm, at ' + neg(f0(p.bT)) + ' °C. After 20 years, how will their ground look?'; }, options: [{ v: 'dd', label: 'Both dry' }, { v: 'dw', label: 'A dry, B wet' }, { v: 'wd', label: 'A wet, B dry' }, { v: 'ww', label: 'Both wet' }], about: S => [S.p.aT, S.p.aP, S.p.bT, S.p.bP, S.p.range].join(),
      answer: S => [0, 1].map(b => { const c = cubeOf(S.p, b); return c.rain < c.pet * .6 ? 'd' : 'w'; }).join(''), done: S => S.gr >= 15, now: 'Watch the ground in the two cubes for 20 years.', why: S => [0, 1].map(b => { const c = cubeOf(S.p, b); return 'At ' + 'AB'[b] + ' the air could dry up ' + f0(c.pet) + ' mm a year and ' + c.rain + ' mm fall'; }).join('. ') + '. Warm air dries the ground fast; cold air hardly dries it at all.' }
  };
  const seaSay = s => s < -.6 ? ', nearly all in winter.' : s < -.15 ? ', more of it in winter.' : s <= .15 ? ', the same in every month.' : s <= .6 ? ', more of it in summer.' : ', nearly all in summer.';
  const placeSay = m => m < .15 ? 'on the west coast' : m < .4 ? 'in the western half' : m <= .6 ? 'in the middle' : m <= .85 ? 'in the eastern half' : 'on the east coast';

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const TOWNS = Object.keys(STATIONS).map(k => ({ value: k, label: nameOf(k) })), WITH = (v, l) => [{ value: v, label: l }].concat(TOWNS), own = b => S => S.p[b ? 'twB' : 'twA'] === 'own';
  const beamHint = S => ({ pour: 'Watch the days fall', level: 'Gold ring: slide the wedge until the beam is level', hang: 'Level! Here comes the freak day', fell: 'Gold ring: is it still level?', told: 'Gold rings: the wedge, and the freak day’s place' })[S.stage] || '';
  L.register({
    id: 'g6e-climate',
    grade: 6, unit: '6E', topics: ['E1'],
    subject: 'earth',
    name: 'Climate from Weather',
    chapter: 'Regional Climate, Organisms and Heredity',
    exams: ['NGSS MS-ESS2-6', 'NGSS MS-ESS2-D', 'CAST'],
    weight: 'Unit anchor',
    is3D: true, bloom: false, autoplay: true,
    stageHint: S => ({ weathervsclimate: beamHint(S), build: 'Gold rings: carry the glass, pull the rake', graphs: 'Gold ring: pull the month along', maps: 'Gold rings: mountains, height, pins', zones: 'Gold rings: carry the two frames' })[S.p.setup] + ' · drag to turn',
    predict: PREDICT,
    plain: S => PLAIN[S.p.setup],
    lede: 'Weather is a day. Climate is thirty years of days. Balance <b>930 January days</b> on a beam, then drop a freak hot one on the end. Carry a sheet of glass through <b>ten thousand days</b>, looking for a normal year. Stand beside the rain of Mumbai <b>at its true depth</b>. Slide a mountain range across a country and watch its map repaint. Then grow <b>every climate on Earth</b> in one garden.',

    params: preset({}),
    presets: [
      { name: 'One freak day on 930', params: preset({}) },
      { name: 'The same freak day on 3', params: preset({ n: 3 }) },
      { name: 'Every day 2 °C warmer', params: preset({ warm: 2, freakN: 0 }) },
      { name: 'Chicago against Miami', params: preset({ town: 'chicago', rival: 'miami', freakN: 0 }) },
      { name: 'Hunt the normal year in Chicago', params: preset({ setup: 'build' }) },
      { name: 'Hunt it in Singapore', params: preset({ setup: 'build', place: 'singapore' }) },
      { name: 'Rake one year only', params: preset({ setup: 'build', nr: 1 }) },
      { name: 'Winter rain against summer rain', params: preset({ setup: 'graphs' }) },
      { name: 'San Francisco against Mumbai', params: preset({ setup: 'graphs', twA: 'sf', twB: 'mumbai' }) },
      { name: 'The same rain on 5 cm of soil', params: preset({ setup: 'graphs', depth: 5 }) },
      { name: 'Two mystery towns: read their graphs', params: preset({ setup: 'graphs', twA: 'fairbanks', twB: 'singapore', names: false }) },
      { name: 'Slide the range to the coast', params: preset({ setup: 'maps' }) },
      { name: 'Plane the mountains flat', params: preset({ setup: 'maps', h: 0 }) },
      { name: 'Turn the wind round', params: preset({ setup: 'maps', wind: 'E' }) },
      { name: 'Read the rain sheet', params: preset({ setup: 'maps', mx: 0.25, px: 0.20, qx: 0.60, sheet: 'rain' }) },
      { name: 'Read the temperature sheet', params: preset({ setup: 'maps', sheet: 'temp' }) },
      { name: 'Same rain, hot and cold', params: preset({ setup: 'zones' }) },
      { name: 'A leafy forest with a third of its rain', params: preset({ setup: 'zones', aT: 11, aP: 1000, bT: 11, bP: 330 }) },
      { name: 'Warm the world 4 °C: watch the flags', params: preset({ setup: 'zones', flag: 'all', dT: 4 }) },
      { name: 'Denver, a town on the edge', params: preset({ setup: 'zones', flag: 'denver', wet: 1.4 }) }
    ],

    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'The beam', when: is('weathervsclimate'), items: [
        { key: 'pivot', label: 'Wedge under', min: -44, max: 34, step: 0.1, unit: '°C', restructure: false, fmt: v => neg(v.toFixed(1)) },
        { key: 'n', label: 'January days on the beam', min: 1, max: 930, step: 1, unit: '' },
        { key: 'town', type: 'select', label: 'Town', restructure: true, options: TOWNS },
        { key: 'rival', type: 'select', label: 'A second beam', restructure: true, options: WITH('none', 'none') }] },
      { group: 'Change the days', when: is('weathervsclimate'), items: [
        { key: 'freakT', label: 'A freak day of', min: -35, max: 30, step: 1, unit: '°C', fmt: v => neg(f0(v)) },
        { key: 'freakN', label: 'How many freak days', min: 0, max: 100, step: 1, unit: '' },
        { key: 'warm', label: 'Make every day warmer by', min: -3, max: 6, step: 0.5, unit: '°C', fmt: v => neg(f1(v)) },
        { key: 'units', type: 'select', label: 'Show', display: true, options: [{ value: 'C', label: '°C' }, { value: 'F', label: '°F' }] }] },
      { group: 'The glass', when: is('build'), items: [
        { key: 'glass', label: 'Glass at row', min: 0, max: 30, step: 1, unit: '', restructure: false, fmt: f0 },
        { key: 'tol', label: 'A month fits within', min: 0.5, max: 5, step: 0.5, unit: '°C', fmt: f1 }] },
      { group: 'The rake', when: is('build'), items: [
        { key: 'nr', label: 'Years levelled together', min: 1, max: 30, step: 1, unit: '' },
        { key: 'from', label: 'Start from row', min: 1, max: 30, step: 1, unit: '' }] },
      { group: 'The field', when: is('build'), items: [
        { key: 'place', type: 'select', label: 'Town', restructure: true, options: TOWNS },
        { key: 'seed', label: 'Another thirty years', min: 1, max: 30, step: 1, unit: '' }] },
      { group: 'Time', when: is('graphs'), items: [{ key: 'month', label: 'Month', min: 0, max: 11.99, step: 0.01, unit: '', restructure: false, fmt: v => MON[Math.min(11, Math.floor(v))] }] },
      { group: 'Hill A', when: is('graphs'), items: [
        { key: 'twA', type: 'select', label: 'Its climate', restructure: true, options: WITH('own', 'my own') },
        { key: 'mmA', label: 'Rain in a year', min: 0, max: 3000, step: 50, unit: 'mm', when: own(0) },
        { key: 'seA', label: 'Rain falls', min: -1, max: 1, step: 0.25, unit: '', when: own(0), fmt: v => v < 0 ? 'in winter ' + f0(-v * 100) + ' %' : v > 0 ? 'in summer ' + f0(v * 100) + ' %' : 'evenly' }] },
      { group: 'Hill B', when: is('graphs'), items: [
        { key: 'twB', type: 'select', label: 'Its climate', restructure: true, options: WITH('own', 'my own') },
        { key: 'mmB', label: 'Rain in a year', min: 0, max: 3000, step: 50, unit: 'mm', when: own(1) },
        { key: 'seB', label: 'Rain falls', min: -1, max: 1, step: 0.25, unit: '', when: own(1), fmt: v => v < 0 ? 'in winter ' + f0(-v * 100) + ' %' : v > 0 ? 'in summer ' + f0(v * 100) + ' %' : 'evenly' }] },
      { group: 'Both hills', when: is('graphs'), items: [
        { key: 'hot', label: 'Warmest month', min: -10, max: 40, step: 1, unit: '°C', fmt: v => neg(f0(v)), when: S => own(0)(S) || own(1)(S) },
        { key: 'cold', label: 'Coldest month', min: -30, max: 30, step: 1, unit: '°C', fmt: v => neg(f0(v)), when: S => own(0)(S) || own(1)(S) },
        { key: 'depth', label: 'Depth of soil', min: 5, max: 150, step: 5, unit: 'cm' },
        { key: 'names', type: 'toggle', label: 'Show the towns’ names', display: true, when: S => !own(0)(S) || !own(1)(S) }] },
      { group: 'The mountains', when: is('maps'), items: [
        { key: 'mx', label: 'Place, west to east', min: 0, max: 1, step: 0.02, unit: '', restructure: false, fmt: v => f0(v * 100) + ' %' },
        { key: 'h', label: 'Height', min: 0, max: 4, step: 0.1, unit: 'km', restructure: false, fmt: f1 }] },
      { group: 'Wind and place', when: is('maps'), items: [
        { key: 'wind', type: 'select', label: 'Wind from the', restructure: true, options: [{ value: 'W', label: 'west' }, { value: 'E', label: 'east' }] },
        { key: 'wspeed', label: 'Strength of the wind', min: 0, max: 2, step: 0.1, unit: '× usual', restructure: false, fmt: f1 },
        { key: 'lat', label: 'Middle of the country', min: 15, max: 50, step: 1, unit: '° north', restructure: false }] },
      { group: 'The map', when: is('maps'), items: [
        { key: 'sheet', type: 'select', label: 'Lay a sheet on the land', display: true, options: [{ value: 'none', label: 'none: bare land' }, { value: 'rain', label: 'rain in a year' }, { value: 'temp', label: 'average temperature' }] },
        { key: 'px', label: 'Pin P, west to east', min: 0.04, max: 0.96, step: 0.01, unit: '', display: true, fmt: v => f0(v * 100) + ' %' }, { key: 'py', label: 'Pin P, south to north', min: 0.04, max: 0.96, step: 0.01, unit: '', display: true, fmt: v => f0(v * 100) + ' %' },
        { key: 'qx', label: 'Pin Q, west to east', min: 0.04, max: 0.96, step: 0.01, unit: '', display: true, fmt: v => f0(v * 100) + ' %' }, { key: 'qy', label: 'Pin Q, south to north', min: 0.04, max: 0.96, step: 0.01, unit: '', display: true, fmt: v => f0(v * 100) + ' %' }] },
      { group: 'Cube A', when: is('zones'), items: [
        { key: 'aT', label: 'Average temperature', min: -20, max: 30, step: 1, unit: '°C', fmt: v => neg(f0(v)) },
        { key: 'aP', label: 'Rain in a year', min: 20, max: 4000, step: 10, unit: 'mm' }] },
      { group: 'Cube B', when: is('zones'), items: [
        { key: 'bT', label: 'Average temperature', min: -20, max: 30, step: 1, unit: '°C', fmt: v => neg(f0(v)) },
        { key: 'bP', label: 'Rain in a year', min: 20, max: 4000, step: 10, unit: 'mm' }] },
      { group: 'The garden', when: is('zones'), items: [{ key: 'range', label: 'How strong the seasons are', min: 0, max: 1.5, step: 0.25, unit: '× usual', fmt: f2 }] },
      { group: 'Flags of real towns', when: is('zones'), items: [
        { key: 'flag', type: 'select', label: 'Flag', display: true, options: [{ value: 'none', label: 'none' }, { value: 'all', label: 'seven towns' }].concat(TOWNS) },
        { key: 'dT', label: 'Warm the world by', min: -6, max: 6, step: 0.5, unit: '°C', restructure: false, when: S => S.p.flag !== 'none', fmt: v => neg(f1(v)) },
        { key: 'wet', label: 'Rain changes to', min: 0.5, max: 1.5, step: 0.05, unit: '× today', restructure: false, when: S => S.p.flag !== 'none', fmt: f2 }] }
    ],

    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ weathervsclimate: 'How many days at each temperature', build: 'One year against the average', graphs: 'The rain of each month', maps: 'A slice of the map, pin to pin', zones: 'Rain, and what the air could dry up' })[S.p.setup], draw: plot1 },
      { title: S => ({ weathervsclimate: 'The push of one day, on any beam', build: 'How strict is “near the average”?', graphs: 'Water in the soil', maps: 'Dry land for every place of the mountains', zones: 'The garden as a chart, with real towns' })[S.p.setup], draw: plot2 }
    ],
    readouts, equation, eqNote: EQ_NOTE,

    problems: [
      { source: 'CAST pattern · mean', params: preset({ n: 3, freakT: 12 }),
        q: 'Three days were at −6, −4 and −2 °C. A fourth day of 12 °C joins them. What is the average of the four days?',
        predict: { label: 'Average', unit: '°C', tol: 0.02 }, measure: () => (-6 - 4 - 2 + 12) / 4,
        working: '−6 − 4 − 2 + 12 = 0, and 0 ÷ 4 = <b>0 °C</b>. The first three average −4 °C, so one odd day moved so short a record by 4 °C.' },
      { source: 'CAST pattern · choosing data', params: preset({}),
        q: 'One freak day pushes the average of 3 days by about 5 °C. The push is shared by all the days on the beam. About how far would it push the average of 930 days? (There, each day counts about one three-hundredth as much.)',
        predict: { label: 'Push', unit: '°C', tol: 0.5 }, measure: S => Math.abs(S.p.freakT - S.mean0) / 931,
        working: '5 ÷ 300 is about <b>0.02 °C</b>: too little to feel. That is why climate needs a long record.' },
      { source: 'NGSS MS-ESS2-6 · reading a climate graph', params: preset({ setup: 'graphs', twA: 'sf', twB: 'mumbai', month: 6 }),
        q: 'Read Mumbai’s tube for July against the ruler. How many millimetres of rain does an average July bring?',
        predict: { label: 'July rain', unit: 'mm', tol: 0.06 }, measure: () => STATIONS.mumbai.P[6],
        working: 'The water in the July tube stands at about <b>770</b> mm, up to the hip of a grown-up. San Francisco’s July tube is empty.' },
      { source: 'CAST pattern · reading a model', params: preset({ setup: 'maps' }),
        q: 'The map key says it gets 6.5 °C colder for each 1,000 m up. A coast town is at 14 °C. What is the temperature on a pass 2,000 m above it?',
        predict: { label: 'Temperature on the pass', unit: '°C', tol: 0.03 }, measure: () => 14 - 6.5 * 2,
        working: '2 × 6.5 = 13 °C colder, and 14 − 13 = <b>1 °C</b>.' },
      { source: 'CAST pattern · comparing amounts', params: preset({ setup: 'zones' }),
        q: 'At cube A the air could dry up 1,470 mm of water a year, but only 150 mm of rain falls. How many times too little is that? Divide and round.',
        predict: { label: 'Times too little', unit: 'times', tol: 0.08 }, measure: S => cubeOf(S.p, 0).pet / 150,
        working: '1,470 ÷ 150 is about <b>10</b>. The air could take ten times more water than falls: a desert.' },
      { source: 'NGSS MS-ESS2-6 · using a long record', params: preset({ setup: 'build' }),
        q: 'The rake levels 30 years of 365 days each. How many days is that?',
        predict: { label: 'Days', unit: 'days', tol: 0.005 }, measure: () => 30 * 365,
        working: '30 × 365 = <b>10950</b> days. Each is one post in the field.' }
    ],

    walkthrough: [
      { title: 'Find the balance point', live: true, ask: 'Slide the wedge until the beam rests level. What does that spot tell you?', reveal: 'It is the average temperature: the colder days on one side push exactly as hard as the warmer days on the other. The spread of the pile is the weather. The balance point is part of the climate.', params: preset({ freakN: 0 }) },
      { title: 'A change of climate', live: true, ask: 'Every single day has been made 2 °C warmer. Where must the wedge go now?', reveal: 'It must move by 2 °C as well. One freak day cannot do that. A small change in every day can: that is what a change of climate means.', params: preset({ warm: 2, freakN: 0 }) },
      { title: 'One year is a jagged thing', ask: 'The rake has levelled only one year. Why is the strip in front so spiky?', reveal: 'One year has nothing to fill its gaps: each cold spell and each warm spell stays where it fell. Pull the rake over more years and they fill each other’s gaps, until a smooth hill of summer is left.', params: preset({ setup: 'build', nr: 1 }) },
      { title: 'Which town is which?', ask: 'Two graphs without names. In one, the red thread climbs from far below freezing. In the other it is almost flat, and every tube holds rain. Where on Earth are they?', reveal: 'A is Fairbanks, Alaska: a short warm summer and a very cold winter, with little rain. B is Singapore, near the equator: the same warmth all year and rain in every month.', params: preset({ setup: 'graphs', twA: 'fairbanks', twB: 'singapore', names: false }) },
      { title: 'Read the rain sheet', ask: 'The sheet shows rain in a year. Without looking at the arrow, can you tell which way the wind blows?', reveal: 'The wet band lies on the side of the mountains that the wind meets, and the dry land behind them. Here the wet side is the west, so the wind comes from the west. The dry side is called a <b>rain shadow</b>.', params: preset({ setup: 'maps', mx: 0.25, px: 0.20, qx: 0.60, sheet: 'rain' }) },
      { title: 'A town on the edge', ask: 'Denver’s flag stands in the dry zone, close to its edge. The rain has gone up by four tenths. Has its zone changed?', reveal: 'Look at the flag’s label. A town deep inside a zone hardly notices such a change, but a town on the edge can cross over. Now warm the world with the slider: warmer air dries up more, and the flag is pushed back towards dry.', params: preset({ setup: 'zones', flag: 'denver', wet: 1.4 }) }
    ],

    quiz: [
      { q: 'Which of these is about climate?', options: ['July is usually the wettest month in Mumbai', 'It rained in Mumbai this morning', 'Tomorrow will be sunny', 'Last Tuesday was the hottest day this year'], answer: 0, why: '“Usually” is the clue. Climate is the pattern of many years. The others each tell of one day.' },
      { q: 'A town has a freezing day in a warm month. What does that say about its climate?', options: ['almost nothing', 'the climate has turned colder', 'the climate records were wrong', 'summers are over'], answer: 0, why: 'One day is one ball among many hundreds. The balance point hardly moves.' },
      { q: 'Why are thirty years averaged to describe a climate?', options: ['odd years level each other out', 'thermometers last thirty years', 'the weather repeats every thirty years', 'one year is too short to measure'], answer: 0, why: 'A single year has odd months. In a long record the warm and cold ones cancel.' },
      { q: 'Two towns get the same rain in a year. One is green in August, the other brown. What could explain it?', options: ['their rain comes at different times of year', 'their rain has different colours', 'one has more months', 'nothing can'], answer: 0, why: 'Rain in winter can dry up or run off before the summer. When rain falls matters as much as how much.' },
      { q: 'Wind from the sea crosses a mountain range. Where is the desert most likely?', options: ['behind the mountains, away from the sea wind', 'on the side facing the sea wind', 'on the beach', 'on both sides alike'], answer: 0, why: 'The air drops its rain while it climbs. Little is left for the far side.' },
      { q: 'A cold place gets only 150 mm of rain a year, but its ground is wet. Why?', options: ['cold air dries up very little water', 'cold rain is wetter', 'moss makes water', 'the ground there is lower'], answer: 0, why: 'What counts is rain compared with what the air can dry up. Cold air can dry up very little.' }
    ],

    notes: '<p><b>Weather and climate.</b> Weather is what one day does. Climate is the pattern of about thirty years of days: the average, and how far days usually stray from it.</p>' +
      '<p><b>Building a climate.</b> Each month’s days are averaged, then thirty of those months. Hardly any real year matches the result in every month, because odd months are normal.</p>' +
      '<p><b>Climate graphs.</b> Bars show the rain of each month and a line shows its average temperature. Read when the rain falls as well as how much.</p>' +
      '<p><b>Climate maps.</b> Colour bands join places with the same rain or the same average temperature. Distance from the equator, height, the sea, and mountains across the wind shape them.</p>' +
      '<p><b>Climate zones.</b> Tropical, dry, mild, cold-winter and polar zones are drawn from long averages of temperature and rain. Whether a place is dry depends on its rain compared with what its air can dry up.</p>' +
      '<div class="pyq"><em>Misconception to catch</em> “It was freezing today, so the climate is not getting warmer.” One day is one ball among a thousand. The climate changes when the whole pile shifts.</div>'
  });

  L.models = L.models || {};
  L.models['g6e-climate'] = Object.assign({}, M, { PREDICT, preset, setup, step, meanNow, moved, hillOf, cubeOf, countryNow, allFit, nSeen, nFit, BASE });
})(window.InsightLab);
