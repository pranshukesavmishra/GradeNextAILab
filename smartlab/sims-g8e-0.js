/* ============================================================
   GRADE 8 UNIT E — the sky model the space labs share (no lab here): window.ASTRO8E.
   ============================================================ */
/* Lab 8E-1 "The Earth-Moon-Sun Orrery": the model alone. Pure functions, no state, no DOM.
   UNITS: angles in degrees, distances in km, tide heights in m, accelerations in m/s2, times as Julian Day in UT
   (jd), longitude EAST positive, azimuth from north through east.
   OPTIONS o (every sky function takes them): o.tilt = tilt of the Moon's orbit, deg (real 5.145, 0..20);
   o.dist = factor on the Moon's distance (real 1, 0.5..2). Tides also: o.moon === false or o.sun === false switches a body off.
   HOW THE TEACHING VARIANT WORKS: sin(latitude') = sin(latitude) * sin(tilt)/sin(5.145 deg); distance' = distance * o.dist.
   The Moon keeps its real longitude and calendar (a real Moon twice as far would take 2.8 times as long to go round).
   At tilt 5.145, dist 1 both factors are exactly 1, so the real sky comes back bit for bit.
   SOURCES: [M] = Meeus, Astronomical Algorithms, 2nd ed. (chapter). [EM] = Espenak & Meeus, Five Millennium Canon. */
window.ASTRO8E = (function () {
  'use strict';
  const PI = Math.PI, RAD = PI / 180, DEG = 180 / PI, AS = 1 / 3600;
  const sin = Math.sin, cos = Math.cos, tan = Math.tan, atan2 = Math.atan2, sqrt = Math.sqrt, abs = Math.abs;
  const asin = x => Math.asin(x > 1 ? 1 : x < -1 ? -1 : x), acos = x => Math.acos(x > 1 ? 1 : x < -1 ? -1 : x);
  const mod = (x, n) => { const r = x - n * Math.floor(x / n); return r >= n ? 0 : r; };
  const wrap = x => mod(x + 180, 360) - 180;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => sqrt(dot(a, a));
  const add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  // ---- constants -------------------------------------------------------------------------------------------------
  const C = {
    AU: 149597870.7,            // km, IAU 2012
    R_SUN: 696000,              // km: 959.63" at 1 au, the usual eclipse value [EM]
    R_MOON: 1737.4,             // km, mean radius (NASA Moon Fact Sheet)
    R_EQ: 6378.137, FLAT: 1 / 298.257223563, R_MEAN: 6371.0,   // km, WGS 84; mean radius
    GM_EARTH: 398600.4418, GM_MOON: 4902.800, GM_SUN: 1.32712440018e11,   // km3/s2 (JPL / IERS)
    TILT: 5.145,                // deg, mean tilt of the Moon's orbit (NASA Moon Fact Sheet)
    SYNODIC: 29.530588861,      // days, mean month of phases [M 49]
    DANJON: 1.01                // Earth's air makes its shadow about 1% wider: Danjon's rule, as in NASA's lunar catalogue
  };
  const R_POL = C.R_EQ * (1 - C.FLAT), E2 = C.FLAT * (2 - C.FLAT);

  // ---- 1. time ---------------------------------------------------------------------------------------------------
  function jd(y, m, d, h) {     // Gregorian calendar -> Julian Day; h = hours UT, may be <0 or >24  [M 7]
    if (m <= 2) { y -= 1; m += 12; }
    const a = Math.floor(y / 100), b = 2 - a + Math.floor(a / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + b - 1524.5 + (h || 0) / 24;
  }
  function date(j) {            // Julian Day -> {y, m, d, h}, Gregorian, h in decimal hours UT  [M 7]
    const z = Math.floor(j + 0.5), f = j + 0.5 - z, al = Math.floor((z - 1867216.25) / 36524.25);
    const a = z + 1 + al - Math.floor(al / 4), b = a + 1524, c = Math.floor((b - 122.1) / 365.25);
    const d = Math.floor(365.25 * c), e = Math.floor((b - d) / 30.6001), m = e < 14 ? e - 1 : e - 13;
    return { y: m > 2 ? c - 4716 : c - 4715, m, d: b - d - Math.floor(30.6001 * e), h: f * 24 };
  }
  // DeltaT = TT - UT, seconds. 1900-2005 and after 2050: Espenak-Meeus polynomials (eclipse.gsfc.nasa.gov/SEcat5/deltatpoly.html).
  // 2005-2026: measured (maia.usno.navy.mil/ser7/deltat.data). 2026-2050: polynomial less its present error, faded out (estimate).
  const DT_OBS = [64.69, 64.85, 65.15, 65.46, 65.78, 66.07, 66.32, 66.60, 66.91, 67.28, 67.64, 68.10, 68.59, 68.97, 69.22,
    69.36, 69.36, 69.29, 69.20, 69.18, 69.14, 69.11];
  function deltaT(j) {
    const y = 2000 + (j - 2451544.5) / 365.2425; let t;
    if (y < 1900 || y >= 2150) { t = (y - 1820) / 100; return -20 + 32 * t * t; }
    if (y < 1920) { t = y - 1900; return -2.79 + t * (1.494119 + t * (-0.0598939 + t * (0.0061966 - t * 0.000197))); }
    if (y < 1941) { t = y - 1920; return 21.20 + t * (0.84493 + t * (-0.0761 + t * 0.0020936)); }
    if (y < 1961) { t = y - 1950; return 29.07 + t * (0.407 + t * (-1 / 233 + t / 2547)); }
    if (y < 1986) { t = y - 1975; return 45.45 + t * (1.067 + t * (-1 / 260 - t / 718)); }
    if (y < 2005) { t = y - 2000; return 63.86 + t * (0.3345 + t * (-0.060374 + t * (0.0017275 + t * (0.000651814 + t * 0.00002373599)))); }
    if (y < 2026) { t = y - 2005; const i = Math.floor(t); return DT_OBS[i] + (DT_OBS[i + 1] - DT_OBS[i]) * (t - i); }
    t = y - 2000;
    if (y < 2050) return 62.92 + t * (0.32217 + t * 0.005589) - 5.965 * (2050 - y) / 24;
    t = (y - 1820) / 100; return -20 + 32 * t * t - 0.5628 * (2150 - y);
  }
  // Slow angles: obliquity, nutation, apparent sidereal time at Greenwich (deg)  [M 12, 22]
  function earthAngles(j) {
    const tt = j + deltaT(j) / 86400, T = (tt - 2451545) / 36525, u = (j - 2451545) / 36525;
    const om = (125.04452 - 1934.136261 * T) * RAD, L = (280.4665 + 36000.7698 * T) * RAD, l = (218.3165 + 481267.8813 * T) * RAD;
    const dpsi = (-17.20 * sin(om) - 1.32 * sin(2 * L) - 0.23 * sin(2 * l) + 0.21 * sin(2 * om)) * AS;
    const eps = 23.4392911 - T * (0.0130041667 + T * (1.639e-7 - T * 5.036e-7)) +
      (9.20 * cos(om) + 0.57 * cos(2 * L) + 0.10 * cos(2 * l) - 0.09 * cos(2 * om)) * AS;
    const gmst = 280.46061837 + 360.98564736629 * (j - 2451545) + u * u * (0.000387933 - u / 38710000);
    return { T, eps, dpsi, gast: mod(gmst + dpsi * cos(eps * RAD), 360) };
  }
  const siderealTime = (j, lon) => mod(earthAngles(j).gast + (lon || 0), 360);   // deg; /15 for hours

  // ---- 2. Sun and Moon -------------------------------------------------------------------------------------------
  // Earth round the Sun: VSOP87D cut at about 1" [M 25 "higher accuracy", app. III]. Triples: amplitude (1e-8 rad or au), phase, rate.
  const VL0 = [3341656, 4.6693, 6283.0758, 34894, 4.6261, 12566.1517, 3418, 2.8289, 3.5231, 3497, 2.7441, 5753.3849,
    3136, 3.6277, 77713.7715, 2676, 4.4181, 7860.4194, 2343, 6.1352, 3930.2097, 1273, 2.0371, 529.691, 1324, 0.7425, 11506.7698,
    902, 2.0451, 26.2983, 1199, 1.1096, 1577.3435, 857, 3.5085, 398.149, 780, 1.1788, 5223.6939, 990, 5.2327, 5884.9268,
    753, 2.5334, 5507.5532, 505, 4.5829, 18849.2275, 492, 4.2051, 775.5226, 357, 2.9195, 0.0673, 284, 1.8987, 796.298,
    243, 0.3448, 5486.7778, 317, 5.849, 11790.6291, 271, 0.3149, 10977.0788, 206, 4.8065, 2544.3144, 205, 1.8695, 5573.1428,
    202, 2.4577, 6069.7768, 126, 1.083, 20.7754, 156, 0.8331, 213.2991, 115, 0.6454, 0.9803, 103, 0.636, 4694.003,
    102, 4.2668, 7.1135, 132, 3.4112, 2942.4634, 102, 0.9757, 15720.8388];
  const VL1 = [206059, 2.6782, 6283.0758, 4303, 2.6351, 12566.1517, 425, 1.5905, 3.5231, 109, 2.9662, 1577.3435,
    93, 2.5921, 18849.2275, 119, 5.7956, 26.2983, 72, 1.1385, 529.691, 68, 1.8747, 398.149, 67, 4.4092, 5507.5532,
    59, 2.888, 5223.6939, 56, 2.1747, 155.4204, 45, 0.398, 796.298, 36, 0.4662, 775.5226];
  const VR0 = [1670700, 3.0985, 6283.0758, 13956, 3.0552, 12566.1517, 3084, 5.1985, 77713.7715, 1628, 1.1739, 5753.3849,
    1576, 2.8469, 7860.4194, 925, 5.4529, 11506.7698, 542, 4.5641, 3930.2097, 472, 3.661, 5884.9268];
  const VR1 = [103019, 1.1075, 6283.0758, 1721, 1.0644, 12566.1517, 702, 3.1416, 0];
  const vsop = (a, t) => { let s = 0; for (let i = 0; i < a.length; i += 3) s += a[i] * cos(a[i + 1] + a[i + 2] * t); return s; };
  function sunEcl(E) {          // apparent longitude (deg) and distance (km); the Sun's latitude is under 1.2" and taken as 0
    const t = E.T / 10;
    const L = 175347046 + 628331966747 * t + vsop(VL0, t) + t * (vsop(VL1, t) +
      t * (52919 + 8720 * cos(1.0721 + 6283.0758 * t) + 309 * cos(0.8673 + 12566.1517 * t)));
    const r = (100013989 + vsop(VR0, t) + t * vsop(VR1, t)) * 1e-8;
    return { lon: mod(L * 1e-8 * DEG + 180 + E.dpsi - (20.4898 / r + 0.0903) * AS, 360), r };   // aberration, FK5
  }
  // Moon: ELP-2000/82 as abridged in [M 47], tables 47.A and 47.B, all 60 + 60 rows. Multiples of D, M, M', F, then the coefficients.
  const LR = [
    0,0,1,0,6288774,-20905355, 2,0,-1,0,1274027,-3699111, 2,0,0,0,658314,-2955968, 0,0,2,0,213618,-569925,
    0,1,0,0,-185116,48888, 0,0,0,2,-114332,-3149, 2,0,-2,0,58793,246158, 2,-1,-1,0,57066,-152138,
    2,0,1,0,53322,-170733, 2,-1,0,0,45758,-204586, 0,1,-1,0,-40923,-129620, 1,0,0,0,-34720,108743,
    0,1,1,0,-30383,104755, 2,0,0,-2,15327,10321, 0,0,1,2,-12528,0, 0,0,1,-2,10980,79661, 4,0,-1,0,10675,-34782,
    0,0,3,0,10034,-23210, 4,0,-2,0,8548,-21636, 2,1,-1,0,-7888,24208, 2,1,0,0,-6766,30824, 1,0,-1,0,-5163,-8379,
    1,1,0,0,4987,-16675, 2,-1,1,0,4036,-12831, 2,0,2,0,3994,-10445, 4,0,0,0,3861,-11650, 2,0,-3,0,3665,14403,
    0,1,-2,0,-2689,-7003, 2,0,-1,2,-2602,0, 2,-1,-2,0,2390,10056, 1,0,1,0,-2348,6322, 2,-2,0,0,2236,-9884,
    0,1,2,0,-2120,5751, 0,2,0,0,-2069,0, 2,-2,-1,0,2048,-4950, 2,0,1,-2,-1773,4130, 2,0,0,2,-1595,0,
    4,-1,-1,0,1215,-3958, 0,0,2,2,-1110,0, 3,0,-1,0,-892,3258, 2,1,1,0,-810,2616, 4,-1,-2,0,759,-1897,
    0,2,-1,0,-713,-2117, 2,2,-1,0,-700,2354, 2,1,-2,0,691,0, 2,-1,0,-2,596,0, 4,0,1,0,549,-1423, 0,0,4,0,537,-1117,
    4,-1,0,0,520,-1571, 1,0,-2,0,-487,-1739, 2,1,0,-2,-399,0, 0,0,2,-2,-381,-4421, 1,1,1,0,351,0, 3,0,-2,0,-340,0,
    4,0,-3,0,330,0, 2,-1,2,0,327,0, 0,2,1,0,-323,1165, 1,1,-1,0,299,0, 2,0,3,0,294,0, 2,0,-1,-2,0,8752  ];
  const LB = [
    0,0,0,1,5128122, 0,0,1,1,280602, 0,0,1,-1,277693, 2,0,0,-1,173237, 2,0,-1,1,55413, 2,0,-1,-1,46271, 2,0,0,1,32573,
    0,0,2,1,17198, 2,0,1,-1,9266, 0,0,2,-1,8822, 2,-1,0,-1,8216, 2,0,-2,-1,4324, 2,0,1,1,4200, 2,1,0,-1,-3359,
    2,-1,-1,1,2463, 2,-1,0,1,2211, 2,-1,-1,-1,2065, 0,1,-1,-1,-1870, 4,0,-1,-1,1828, 0,1,0,1,-1794, 0,0,0,3,-1749,
    0,1,-1,1,-1565, 1,0,0,1,-1491, 0,1,1,1,-1475, 0,1,1,-1,-1410, 0,1,0,-1,-1344, 1,0,0,-1,-1335, 0,0,3,1,1107,
    4,0,0,-1,1021, 4,0,-1,1,833, 0,0,1,-3,777, 4,0,-2,1,671, 2,0,0,-3,607, 2,0,2,-1,596, 2,-1,1,-1,491, 2,0,-2,1,-451,
    0,0,3,-1,439, 2,0,2,1,422, 2,0,-3,-1,421, 2,1,-1,1,-366, 2,1,0,1,-351, 4,0,0,1,331, 2,-1,1,1,315, 2,-2,0,-1,302,
    0,0,1,3,-283, 2,1,1,-1,-229, 1,1,0,-1,223, 1,1,0,1,223, 0,1,-2,-1,-220, 2,1,-1,-1,-220, 1,0,1,1,-185,
    2,-1,-2,-1,181, 0,1,2,1,-177, 4,0,-2,-1,176, 4,-1,-1,-1,166, 1,0,1,-1,-164, 4,0,1,-1,132, 1,0,-1,-1,-119,
    4,-1,0,-1,115, 2,-2,0,1,107  ];
  function moonEcl(E, o) {      // apparent longitude, latitude (deg), distance (km), with the teaching variant applied
    const T = E.T;
    const Lp = 218.3164477 + T * (481267.88123421 + T * (-0.0015786 + T * (1 / 538841 - T / 65194000)));
    const D = (297.8501921 + T * (445267.1114034 + T * (-0.0018819 + T * (1 / 545868 - T / 113065000)))) * RAD;
    const Ms = (357.5291092 + T * (35999.0502909 + T * (-0.0001536 + T / 24490000))) * RAD;
    const Mm = (134.9633964 + T * (477198.8675055 + T * (0.0087414 + T * (1 / 69699 - T / 14712000)))) * RAD;
    const F = (93.272095 + T * (483202.0175233 + T * (-0.0036539 + T * (-1 / 3526000 + T / 863310000)))) * RAD;
    const e = 1 - T * (0.002516 + T * 0.0000074), ec = [1, e, e * e], lp = Lp * RAD;
    const a1 = (119.75 + 131.849 * T) * RAD, a2 = (53.09 + 479264.29 * T) * RAD, a3 = (313.45 + 481266.484 * T) * RAD;
    let l = 3958 * sin(a1) + 1962 * sin(lp - F) + 318 * sin(a2), r = 0;
    let b = -2235 * sin(lp) + 382 * sin(a3) + 175 * (sin(a1 - F) + sin(a1 + F)) + 127 * sin(lp - Mm) - 115 * sin(lp + Mm);
    for (let i = 0; i < LR.length; i += 6) {
      const a = LR[i] * D + LR[i + 1] * Ms + LR[i + 2] * Mm + LR[i + 3] * F, k = ec[abs(LR[i + 1])];
      l += LR[i + 4] * k * sin(a); r += LR[i + 5] * k * cos(a);
    }
    for (let i = 0; i < LB.length; i += 5)
      b += LB[i + 4] * ec[abs(LB[i + 1])] * sin(LB[i] * D + LB[i + 1] * Ms + LB[i + 2] * Mm + LB[i + 3] * F);
    const tilt = o && o.tilt != null ? o.tilt : C.TILT, k = sin(tilt * RAD) / sin(C.TILT * RAD), f = o && o.dist != null ? o.dist : 1;
    const real = b * 1e-6;
    return { lon: mod(Lp + l * 1e-6 + E.dpsi, 360), lat: k === 1 ? real : asin(sin(real * RAD) * k) * DEG, dist: (385000.56 + r / 1000) * f };
  }
  function eq(lon, lat, r, eps) {   // ecliptic -> equatorial vector of date (km)  [M 13]
    const cb = cos(lat * RAD), x = cb * cos(lon * RAD), y = cb * sin(lon * RAD), z = sin(lat * RAD), c = cos(eps * RAD), s = sin(eps * RAD);
    return [r * x, r * (y * c - z * s), r * (y * s + z * c)];
  }
  function body(lon, lat, dist, E, R) {   // pack: ecliptic, RA/dec, vector v (equatorial, km), vector f (turning with the Earth, km)
    const v = eq(lon, lat, dist, E.eps), ra = mod(atan2(v[1], v[0]) * DEG, 360), dec = asin(v[2] / dist) * DEG;
    const c = cos(E.gast * RAD), s = sin(E.gast * RAD), f = [v[0] * c + v[1] * s, -v[0] * s + v[1] * c, v[2]];
    // sub: the place on Earth that has this body overhead (on a sphere)
    return { lon, lat, dist, ra, dec, v, f, subLat: dec, subLon: wrap(ra - E.gast), diam: 2 * asin(R / dist) * DEG };
  }
  // THE ONE CALL PER FRAME: Sun, Moon, Earth's turn. Every other function accepts this object in place of a jd.
  function state(j, o) {
    const E = earthAngles(j), s = sunEcl(E), m = moonEcl(E, o);
    return { jd: j, o: o || null, T: E.T, eps: E.eps, gast: E.gast, sun: body(s.lon, 0, s.r * C.AU, E, C.R_SUN), moon: body(m.lon, m.lat, m.dist, E, C.R_MOON) };
  }
  const st = (j, o) => typeof j === 'number' ? state(j, o) : j;
  const sun = (j) => st(j).sun;
  const moon = (j, o) => st(j, o).moon;

  // Where the Moon's path crosses the Sun's: longitude of the rising node, mean and true (deg)  [M 47]
  function node(j) {
    const T = earthAngles(j).T, D = (297.8501921 + 445267.1114034 * T) * RAD, Ms = (357.5291 + 35999.0503 * T) * RAD,
      Mm = (134.9634 + 477198.8675 * T) * RAD, F = (93.2721 + 483202.0175 * T) * RAD;
    const mean = 125.0445479 - T * (1934.1362891 - T * (0.0020754 + T / 467441));
    return { mean: mod(mean, 360), true: mod(mean - 1.4979 * sin(2 * (D - F)) - 0.15 * sin(Ms) - 0.1226 * sin(2 * D) +
      0.1176 * sin(2 * F) - 0.0801 * sin(2 * (Mm - F)), 360) };
  }
  const PHASES = ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous', 'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent'];
  // The four "moments" get a band of +-6.1 deg = +-12 h, so each name holds for the one day that a calendar would print.
  function phaseName(elong) {
    const q = Math.round(elong / 90), off = elong - q * 90;
    return PHASES[abs(off) <= 6.1 ? 2 * (q % 4) : 2 * Math.floor(mod(elong, 360) / 90) + 1];
  }
  const elongAt = (j, o) => { const E = earthAngles(j); return mod(moonEcl(E, o).lon - sunEcl(E).lon, 360); };
  const RATE = 360 / C.SYNODIC;
  function solvePhase(t, ang) { // the instant near t when elongation = ang (secant)
    let y = wrap(elongAt(t) - ang), t1 = t - y / RATE;
    for (let i = 0; i < 8 && abs(t1 - t) > 1e-6; i++) {
      const y1 = wrap(elongAt(t1) - ang), s = (y1 - y) / (t1 - t);
      t = t1; y = y1; t1 = t - y / (s > 9 && s < 17 ? s : RATE);
    }
    return t1;
  }
  // Everything about how the Moon looks from Earth's centre.
  function phase(j, o) {
    const S = st(j, o), s = S.sun, m = S.moon, D = mod(m.lon - s.lon, 360);
    const psi = acos(dot(s.v, m.v) / (s.dist * m.dist));                          // Sun-Earth-Moon angle  [M 48.2]
    const i = atan2(s.dist * sin(psi), m.dist - s.dist * cos(psi));               // Sun-Moon-Earth angle  [M 48.3]
    const da = (s.ra - m.ra) * RAD, ds = s.dec * RAD, dm = m.dec * RAD;
    const chi = atan2(cos(ds) * sin(da), sin(ds) * cos(dm) - cos(ds) * sin(dm) * cos(da));   // bright limb, from north through east [M 48.5]
    return { elong: D, sep: psi * DEG, phaseAngle: i * DEG, lit: (1 + cos(i)) / 2, name: phaseName(D), waxing: D < 180, limb: mod(chi * DEG, 360),
      sunFromNode: wrapHalf(s.lon - node(S.jd).mean) };                           // eclipses need this within about 17 deg
  }
  const wrapHalf = x => mod(x + 90, 180) - 90;   // signed angle to the nearer of two opposite points
  const lastNewMoon = j => { const t = solvePhase(j - elongAt(j) / RATE, 0); return t > j ? solvePhase(t - C.SYNODIC, 0) : t; };
  const moonAge = j => j - lastNewMoon(j);       // days since last new moon

  // ---- 3. an observer --------------------------------------------------------------------------------------------
  function place(lat, lon, h) {  // geodetic lat, lon, height (m) -> Earth-fixed km, WGS 84  [M 11]
    const p = lat * RAD, l = lon * RAD, n = C.R_EQ / sqrt(1 - E2 * sin(p) * sin(p)), k = (h || 0) / 1000;
    return [(n + k) * cos(p) * cos(l), (n + k) * cos(p) * sin(l), (n * (1 - E2) + k) * sin(p)];
  }
  function axes(lat, lon) {      // east, north, up at a place
    const p = lat * RAD, l = lon * RAD, sp = sin(p), cp = cos(p), sl = sin(l), cl = cos(l);
    return { e: [-sl, cl, 0], n: [-sp * cl, -sp * sl, cp], u: [cp * cl, cp * sl, sp] };
  }
  const refraction = alt => alt < -2 ? 0 : 1.02 / tan((alt + 10.3 / (alt + 5.11)) * RAD) / 60;   // deg, Saemundsson [M 16.4]
  function look(f, lat, lon, h, refr) {   // Earth-fixed vector -> altitude, azimuth, distance from that very place
    const d = add(f, place(lat, lon, h), -1), A = axes(lat, lon), r = len(d);
    let alt = asin(dot(d, A.u) / r) * DEG; if (refr) alt += refraction(alt);
    return { alt, az: mod(atan2(dot(d, A.e), dot(d, A.n)) * DEG, 360), dist: r };
  }
  // q.dist (km): give it for the Moon, whose place in the sky shifts by up to 1 deg between places; without it the body is at infinity.
  function altaz(ra, dec, lat, lon, j, q) {
    const E = typeof j === 'number' ? earthAngles(j) : j, d = q && q.dist || 1e15, a = (ra - E.gast) * RAD, c = cos(dec * RAD);
    return look([d * c * cos(a), d * c * sin(a), d * sin(dec * RAD)], lat, lon, q && q.h, q && q.refr);
  }
  // Both bodies as seen from a place (one state). up = turn of the bright limb from "straight up", anticlockwise as you face the Moon.
  function sky(j, lat, lon, o, q) {
    const S = st(j, o), h = q && q.h, rf = q && q.refr, s = look(S.sun.f, lat, lon, h, rf), m = look(S.moon.f, lat, lon, h, rf), P = phase(S);
    s.diam = 2 * asin(C.R_SUN / s.dist) * DEG; m.diam = 2 * asin(C.R_MOON / m.dist) * DEG;
    const H = (S.gast + lon - S.moon.ra) * RAD, p = lat * RAD, d = S.moon.dec * RAD;
    const par = atan2(sin(H) * cos(p), sin(p) * cos(d) - cos(p) * sin(d) * cos(H)) * DEG;    // parallactic angle [M 14.1]
    return { sun: s, moon: m, phase: P, parallactic: par, up: mod(P.limb - par, 360) };
  }
  // Rise, highest point and set of 'sun' or 'moon' in the 24 h from j0 (use jd(y,m,d,-zone) for local midnight). Upper edge on a flat
  // horizon, 34' of refraction. null = does not happen that day; always = 'up' | 'down' when it neither rises nor sets.
  function riseSet(which, lat, lon, j0, o) {
    const f = t => {
      const S = state(t, o), b = S[which], k = look(b.f, lat, lon), R = which === 'sun' ? C.R_SUN : C.R_MOON;
      return { a: k.alt + 34 / 60 + asin(R / k.dist) * DEG, H: wrap(S.gast + lon - b.ra) };
    };
    const root = (g, a, b) => { const s = g(a) > 0; for (let i = 0; i < 22; i++) { const c = (a + b) / 2; if (g(c) > 0 === s) a = c; else b = c; } return (a + b) / 2; };
    const out = { rise: null, transit: null, set: null, always: null }, n = 96;
    let p = f(j0), up = p.a > 0;
    for (let i = 1; i <= n; i++) {
      const t0 = j0 + (i - 1) / n, t1 = j0 + i / n, c = f(t1);
      if (p.a > 0 !== c.a > 0) { const t = root(t => f(t).a, t0, t1); if (c.a > 0) { if (out.rise === null) out.rise = t; } else if (out.set === null) out.set = t; }
      if (p.H <= 0 && c.H > 0 && c.H < 90 && out.transit === null) out.transit = root(t => f(t).H, t0, t1);
      p = c;
    }
    if (out.rise === null && out.set === null) out.always = up ? 'up' : 'down';
    return out;
  }

  // ---- 4. new and full moons, shadows, eclipses --------------------------------------------------------------------
  function phaseTimes(j0, j1, ang) {   // every instant in [j0, j1] with elongation = ang (0 new, 90, 180 full, 270)
    const a = []; let t = solvePhase(j0 + mod(ang - elongAt(j0), 360) / RATE, ang);
    if (t < j0) t = solvePhase(t + C.SYNODIC, ang);
    while (t <= j1) { a.push(t); t = solvePhase(t + C.SYNODIC, ang); }
    return a;
  }
  const newMoons = (j0, j1) => phaseTimes(j0, j1, 0), fullMoons = (j0, j1) => phaseTimes(j0, j1, 180);

  // Shadow of a ball R lit by the Sun, G km from it: radii (km) at x km behind the ball, measured square to the axis.
  // umbra < 0 means the cone has already closed: |umbra| is then the "ring" zone (antumbra). tip = length of the dark cone.
  function cone(R, G, x) {
    const s2 = (C.R_SUN - R) / G, s1 = (C.R_SUN + R) / G, t2 = s2 / sqrt(1 - s2 * s2), t1 = s1 / sqrt(1 - s1 * s1), tip = R / s2;
    return { umbra: (tip - x) * t2, penumbra: (x + R / s1) * t1, tip };
  }
  const moonShadow = (x, S) => cone(C.R_MOON, len(add(S.sun.v, S.moon.v, -1)), x);      // S = state
  const earthShadow = (x, S) => cone(C.R_EQ * C.DANJON, S.sun.dist, x);

  // The Moon's shadow line and the Earth (vectors, in km; key 'f' = turning with Earth, 'v' = fixed directions).
  function solarGeom(S) {
    const m = S.moon.f, a = unit(add(m, S.sun.f, -1)), x = -dot(m, a), p = add(m, a, x), d = len(p);   // p: point of the line nearest Earth's centre
    const u = d > 0 ? add([0, 0, 0], p, 1 / d) : [0, 0, 1];
    const edge = sqrt(C.R_EQ * C.R_EQ * (u[0] * u[0] + u[1] * u[1]) + R_POL * R_POL * u[2] * u[2]);   // Earth's outline that way (ellipsoid)
    const k = moonShadow(x, S);
    return { a, p, x, d, edge, umbra: k.umbra, penumbra: k.penumbra, gamma: (p[2] < 0 ? -d : d) / C.R_EQ };
  }
  function lunarGeom(S) {
    const m = S.moon.v, a = add([0, 0, 0], S.sun.v, -1 / S.sun.dist), x = dot(m, a), q = add(m, a, -x), d = len(q), k = earthShadow(x, S), r = C.R_MOON;
    return { d, x, umbra: k.umbra, penumbra: k.penumbra, gamma: (q[2] < 0 ? -d : d) / C.R_EQ,
      mag: x > 0 ? (k.umbra + r - d) / (2 * r) : -9, penMag: x > 0 ? (k.penumbra + r - d) / (2 * r) : -9 };
  }
  function lowest(g, t, h) {    // time of the minimum of g near t: parabolas, shrinking. g should be a squared distance
    for (let i = 0; i < 7; i++) {
      const a = g(t - h), b = g(t), c = g(t + h), w = a - 2 * b + c; if (!(w > 0)) break;
      t += Math.max(-3, Math.min(3, (a - c) / (2 * w))) * h; h = Math.max(h / 3, 5e-4);
    }
    return t;
  }
  // The eclipse (or none) at one new moon t.
  function solarEclipse(t, o) {
    const at = lowest(j => { const d = solarGeom(state(j, o)).d; return d * d; }, t, 0.04), S = state(at, o), G = solarGeom(S), hit = strike(S, G);
    let kind = 'none', mag = 0, central = false, lat = null, lon = null;
    const near = G.d - G.edge;
    if (hit) {
      central = true; kind = hit.umbra <= 0 ? 'annular' : G.umbra < 0 ? 'hybrid' : 'total'; mag = hit.ratio; lat = hit.lat; lon = hit.lon;   // [M 54]
    } else if (near < G.penumbra) {
      kind = near < abs(G.umbra) ? (G.umbra > 0 ? 'total' : 'annular') : 'partial';
      mag = (G.penumbra - near) / (G.penumbra - G.umbra);
      const u = unit(G.p), k = geodetic([u[0] * C.R_EQ ** 2, u[1] * C.R_EQ ** 2, u[2] * R_POL ** 2]);
      lat = k.lat; lon = k.lon;    // the place on Earth's edge nearest the shadow line
    }
    return { type: 'solar', kind, jd: at, syzygy: t, gamma: G.gamma, axisKm: G.d, mag, central, lat, lon, umbraKm: hit ? hit.umbra : G.umbra, penumbraKm: G.penumbra };
  }
  function lunarEclipse(t, o) {
    const g = j => lunarGeom(state(j, o)), at = lowest(j => { const d = g(j).d; return d * d; }, t, 0.04), G = g(at);
    const kind = G.mag >= 1 ? 'total' : G.mag > 0 ? 'partial' : G.penMag > 0 ? 'penumbral' : 'none';
    const span = f => {          // minutes between the two contacts
      if (!(f(at) > 0)) return 0;
      const go = s => { let a = 0, b = 0.02; while (f(at + s * b) > 0 && b < 1) b *= 1.6; for (let i = 0; i < 24; i++) { const c = (a + b) / 2; if (f(at + s * c) > 0) a = c; else b = c; } return a; };
      return (go(1) + go(-1)) * 1440;
    };
    return { type: 'lunar', kind, jd: at, syzygy: t, gamma: G.gamma, axisKm: G.d, mag: G.mag, penMag: G.penMag, umbraKm: G.umbra, penumbraKm: G.penumbra,
      totalMin: span(j => g(j).mag - 1), partialMin: span(j => g(j).mag), penumbralMin: span(j => g(j).penMag) };
  }
  // Every new and full moon in the span, in order, each with its geometry; kind 'none' included (that is the lesson).
  function eclipses(j0, j1, o) {
    return newMoons(j0, j1).map(t => solarEclipse(t, o)).concat(fullMoons(j0, j1).map(t => lunarEclipse(t, o))).sort((a, b) => a.jd - b.jd);
  }

  // ---- 5. the Moon's shadow on the ground --------------------------------------------------------------------------
  function geodetic(p) {        // Earth-fixed point ON the ellipsoid -> geodetic lat, lon
    return { lat: atan2(p[2], (1 - E2) * sqrt(p[0] * p[0] + p[1] * p[1])) * DEG, lon: atan2(p[1], p[0]) * DEG };
  }
  // Where the shadow line meets the WGS 84 ellipsoid (direct vector geometry: stretch z so the Earth is a ball, then line meets ball).
  function strike(S, G) {
    G = G || solarGeom(S);
    const k = 1 / (1 - C.FLAT), m = S.moon.f, q = [m[0], m[1], m[2] * k], a = [G.a[0], G.a[1], G.a[2] * k];
    const A = dot(a, a), B = dot(q, a), D = B * B - A * (dot(q, q) - C.R_EQ * C.R_EQ); if (D < 0) return null;
    const x = (-B - sqrt(D)) / A, p = add(m, G.a, x), g = geodetic(p), c = moonShadow(x, S), L = solarAt(g.lat, g.lon, S);
    return { lat: g.lat, lon: g.lon, p, dir: G.a, x, umbra: c.umbra, penumbra: c.penumbra, sunAlt: L.alt, ratio: L.ratio };
  }
  // The dark spot now: centre, its size on the ground, speed over the ground (km/h) and width of the track (km). null = shadow misses Earth.
  function footprint(j, o) {
    const S = st(j, o), h = strike(S); if (!h) return null;
    const A = axes(h.lat, h.lon), r = abs(h.umbra), sa = Math.max(1e-3, abs(dot(h.dir, A.u)));
    const n = strike(state(S.jd + 1 / 2880, o || S.o)), b = n || strike(state(S.jd - 1 / 2880, o || S.o));
    let v = b ? add(n ? b.p : h.p, n ? h.p : b.p, -1) : A.e; const kmh = b ? len(v) * 120 : NaN;
    v = unit(add(v, A.u, -dot(v, A.u)));
    const w = cross(A.u, v), e1 = unit(add(h.dir, A.u, -dot(h.dir, A.u))), e2 = cross(A.u, e1), R = r / sa;
    const g = sa > 0.99999 ? r : sqrt((R * dot(w, e1)) ** 2 + (r * dot(w, e2)) ** 2);
    return { lat: h.lat, lon: h.lon, total: h.umbra > 0, short: 2 * r, long: 2 * R, longAz: mod(atan2(dot(e1, A.e), dot(e1, A.n)) * DEG, 180),
      track: 2 * g, kmh, sunAlt: h.sunAlt, ratio: h.ratio };
  }
  function overlap(s, a, b) {   // share of disc a hidden by disc b, centres s apart
    if (s >= a + b) return 0; if (s <= abs(a - b)) return b >= a ? 1 : (b * b) / (a * a);
    const p = acos((s * s + a * a - b * b) / (2 * s * a)), q = acos((s * s + b * b - a * a) / (2 * s * b));
    return (a * a * (p - sin(2 * p) / 2) + b * b * (q - sin(2 * q) / 2)) / (PI * a * a);
  }
  // The eclipse now, from one place: separation of the discs (deg), magnitude (share of the Sun's WIDTH hidden), cover (share of its AREA).
  function solarAt(lat, lon, j, o, h) {
    const S = st(j, o), O = place(lat, lon, h), s = add(S.sun.f, O, -1), m = add(S.moon.f, O, -1), ls = len(s), lm = len(m);
    const x = cross(s, m), sep = atan2(len(x), dot(s, m)), rs = asin(C.R_SUN / ls), rm = asin(C.R_MOON / lm);
    return { sep: sep * DEG, rs: rs * DEG, rm: rm * DEG, ratio: rm / rs, mag: Math.max(0, (rs + rm - sep) / (2 * rs)), cover: overlap(sep, rs, rm),
      phase: sep >= rs + rm ? 'none' : sep <= rm - rs ? 'total' : sep <= rs - rm ? 'annular' : 'partial', alt: asin(dot(s, axes(lat, lon).u) / ls) * DEG };
  }
  // The whole eclipse near jd t (any time within about 3 h of the new moon) at one place. Not for every frame (about 1 ms).
  // max.alt < -0.8 means the Sun is down at that moment; seen = the most of the Sun hidden while it is up.
  function localEclipse(lat, lon, t, o, h) {
    const f = j => solarAt(lat, lon, j, o, h); let best = 1e9, at = t;
    for (let i = -30; i <= 30; i++) { const s = f(t + i / 144).sep; if (s < best) { best = s; at = t + i / 144; } }
    at = lowest(j => { const s = f(j).sep; return s * s; }, at, 0.003);
    const m = f(at), out = { jd: at, kind: m.phase, mag: m.mag, cover: m.cover, ratio: m.ratio, alt: m.alt, c1: null, c2: null, c3: null, c4: null, duration: 0, seen: 0 };
    if (m.phase === 'none') return out;
    const go = (g, s) => { let a = 0, b = 0.01; while (g(f(at + s * b)) && b < 0.4) b *= 1.5; for (let i = 0; i < 26; i++) { const c = (a + b) / 2; if (g(f(at + s * c))) a = c; else b = c; } return at + s * a; };
    const any = q => q.phase !== 'none', full = q => q.phase === m.phase;
    out.c1 = go(any, -1); out.c4 = go(any, 1);
    if (m.phase !== 'partial') { out.c2 = go(full, -1); out.c3 = go(full, 1); out.duration = (out.c3 - out.c2) * 86400; }   // seconds
    if (m.alt > -0.833) out.seen = m.cover;
    else for (let i = 0; i <= 60; i++) { const q = f(out.c1 + (out.c4 - out.c1) * i / 60); if (q.alt > -0.833 && q.cover > out.seen) out.seen = q.cover; }
    return out;
  }

  // ---- 7. tides ----------------------------------------------------------------------------------------------------
  // A tide is a DIFFERENCE of pulls: (pull at the place) - (pull at Earth's centre). The whole Earth falls toward the Moon with the
  // pull at its centre; the near side is pulled more than that, the far side less, so BOTH stretch away from the centre.
  const on = (o, k) => !(o && o[k] === false);
  function pullDiff(R, x, GM) { // exact, km -> m/s2
    const d = add(R, x, -1), a = GM / len(d) ** 3 * 1000, b = GM / len(R) ** 3 * 1000;
    return [d[0] * a - R[0] * b, d[1] * a - R[1] * b, d[2] * a - R[2] * b];
  }
  // Tide-making acceleration at any Earth-fixed point x (km); result in m/s2, Earth-fixed.
  function tideVec(x, j, o) {
    const S = st(j, o); let a = [0, 0, 0];
    if (on(o, 'moon')) a = add(a, pullDiff(S.moon.f, x, C.GM_MOON), 1);
    if (on(o, 'sun')) a = add(a, pullDiff(S.sun.f, x, C.GM_SUN), 1);
    return a;
  }
  function tideAccel(lat, lon, j, o) {  // at sea level, split into east, north, up
    const A = axes(lat, lon), a = tideVec(add([0, 0, 0], A.u, C.R_MEAN), j, o);
    return { e: dot(a, A.e), n: dot(a, A.n), u: dot(a, A.u), mag: len(a) };
  }
  // Equilibrium tide: the height (m) a deep world ocean would take up if it had time to settle: tidal potential / g, full (not only the
  // 1/d3 term), rigid round Earth. The real Earth gives too, so a real sea would feel 0.69 of it; real coasts change it far more.
  function lift(R, u, GM) {
    const D = len(R), r = C.R_MEAN, c = dot(R, u) / D, q = r / D, s = sqrt(1 - 2 * q * c + q * q);
    const w = q > 0.002 ? 1 / s - 1 - q * c : q * q * ((3 * c * c - 1) / 2 + q * (5 * c * c - 3) * c / 2);   // far body: two terms are enough and exact arithmetic is not
    return GM / C.GM_EARTH * r * r / D * w * 1000;
  }
  function tideHeight(lat, lon, j, o) {
    const S = st(j, o), u = axes(lat, lon).u;
    return (on(o, 'moon') ? lift(S.moon.f, u, C.GM_MOON) : 0) + (on(o, 'sun') ? lift(S.sun.f, u, C.GM_SUN) : 0);
  }
  const peak = (GM, D) => GM / C.GM_EARTH * C.R_MEAN ** 4 / D ** 3 * 1000;   // m: rise under the body, 1/d3 term; the belt between sinks by half
  // The two bulges together. Doubling the angle between Moon and Sun turns the sum into adding two arrows (principal axis of the tidal tensor).
  function bulge(j, o) {
    const S = st(j, o), a = on(o, 'moon') ? peak(C.GM_MOON, S.moon.dist) : 0, b = on(o, 'sun') ? peak(C.GM_SUN, S.sun.dist) : 0;
    const u = unit(S.moon.f), v = unit(S.sun.f), c = dot(u, v), w = unit(add(v, u, -c)), p = atan2(len(cross(u, v)), c);
    const turn = a + b > 0 ? atan2(b * sin(2 * p), a + b * cos(2 * p)) / 2 : 0;          // from the Moon's line toward the Sun, deg
    const x = [0, 1, 2].map(i => u[i] * cos(turn) + w[i] * sin(turn)), sum = sqrt(Math.max(0, a * a + b * b + 2 * a * b * cos(2 * p)));
    const high = (a + b) / 4 + 0.75 * sum, low = (a + b) / 4 - 0.75 * sum;               // m, in the plane of Moon and Sun
    return { moonM: a, sunM: b, high, low, range: high - low, spring: 1.5 * (a + b), neap: 1.5 * abs(a - b),
      strength: a > 0 && b > 0 ? (sum - abs(a - b)) / (a + b - abs(a - b)) : null,       // 1 = spring, 0 = neap; null with one body off
      turn: turn * DEG, lat: asin(x[2]) * DEG, lon: atan2(x[1], x[0]) * DEG, dir: x };   // the other bulge: -lat, lon + 180
  }
  // The three pulls (m/s2) toward the body: near side, centre, far side; what is left when the centre's is taken away; and the squeeze
  // at the sides, which points to the centre. which = 'moon' | 'sun'.
  function whyTwo(j, which, o) {
    const S = st(j, o), sunny = which === 'sun', D = sunny ? S.sun.dist : S.moon.dist, G = (sunny ? C.GM_SUN : C.GM_MOON) * 1000, r = C.R_MEAN;
    const near = G / (D - r) ** 2, centre = G / (D * D), far = G / (D + r) ** 2;
    return { near, centre, far, nearLeft: near - centre, farLeft: far - centre, side: -G * r / (D * D + r * r) ** 1.5, approx: 2 * G * r / D ** 3 };
  }

  // Tide gauge: sum of cosines h = sum f H cos(V + u - g). V from the clock and the mean longitudes of Sun, Moon, perigee, node
  // (Doodson; Schureman, Manual of Harmonic Analysis, 1941), f and u from the 18.6-year swing of the Moon's orbit (Pugh 1987, table 4:3).
  // Rows: multiples of T, s, h, p, p1, then a constant (deg), nodal rule, and who makes it: 1 Moon, 0 Sun, 0.683 both.
  const TC = {
    M2: [2, -2, 2, 0, 0, 0, 'm2', 1], S2: [2, 0, 0, 0, 0, 0, '', 0], N2: [2, -3, 2, 1, 0, 0, 'm2', 1], K2: [2, 0, 2, 0, 0, 0, 'k2', 0.683],
    K1: [1, 0, 1, 0, 0, -90, 'k1', 0.683], O1: [1, -2, 1, 0, 0, 90, 'o1', 1], P1: [1, 0, -1, 0, 0, 90, '', 0], Q1: [1, -3, 1, 1, 0, 90, 'o1', 1],
    NU2: [2, -3, 4, -1, 0, 0, 'm2', 1], MU2: [2, -4, 4, 0, 0, 0, 'm2', 1], '2N2': [2, -4, 2, 2, 0, 0, 'm2', 1], L2: [2, -1, 2, -1, 0, 180, 'l2', 1],
    LAM2: [2, -1, 0, 1, 0, 180, 'm2', 1], T2: [2, 0, -1, 0, 1, 0, '', 0], R2: [2, 0, 1, 0, -1, 180, '', 0], J1: [1, 1, 1, -1, 0, -90, 'j1', 1],
    RHO: [1, -3, 3, -1, 0, 90, 'o1', 1], SIGMA1: [1, -4, 3, 0, 0, 90, 'o1', 1], OO1: [1, 2, 1, 0, 0, -90, 'oo', 1], S1: [1, 0, 0, 0, 0, 0, '', 0],
    M1: [1, -1, 1, 1, 0, -90, 'mp', 1], M3: [3, -3, 3, 0, 0, 0, 'm3', 1], MM: [0, 1, 0, -1, 0, 0, 'mm', 1], MF: [0, 2, 0, 0, 0, 0, 'mf', 1], SA: [0, 0, 1, 0, 0, 0, '', 0], SSA: [0, 0, 2, 0, 0, 0, '', 0]
  };
  // Shallow-water tides: waves that a shoaling bay makes out of the main ones. Speeds and phases add, node factors multiply.
  const TS = {};
  ('M4 M2 M2,M6 M2 M2 M2,M8 M2 M2 M2 M2,MN4 M2 N2,MS4 M2 S2,2SM2 S2 S2 -M2,MSF S2 -M2,MK3 M2 K1,2MK3 M2 M2 -K1,SK3 S2 K1,SO3 S2 O1,NO3 N2 O1,' +
    'SO1 S2 -O1,MP1 M2 -P1,MSN2 M2 S2 -N2,MNS2 M2 N2 -S2,SKM2 S2 K2 -M2,2ML2S2 M2 M2 L2 -S2 -S2,MLN2S2 M2 L2 N2 -S2 -S2,MK4 M2 K2,ML4 M2 L2,SN4 S2 N2,' +
    'SL4 S2 L2,3MS4 M2 M2 M2 -S2,2MLS4 M2 M2 L2 -S2,2MO5 M2 M2 O1,2MK5 M2 M2 K1,MNK5 M2 N2 K1,MSK5 M2 S2 K1,2MP5 M2 M2 P1,3MP5 M2 M2 M2 -P1,2MN6 M2 M2 N2,' +
    '2MS6 M2 M2 S2,2SM6 S2 S2 M2,MSN6 M2 S2 N2,MSL6 M2 S2 L2,2ML6 M2 M2 L2,2NM6 N2 N2 M2,2MK6 M2 M2 K2,3MLS6 M2 M2 M2 L2 -S2,2MLNS6 M2 M2 L2 N2 -S2,' +
    '2MSN8 M2 M2 S2 N2,3MS8 M2 M2 M2 S2,2MS8 M2 M2 S2 S2,3MN8 M2 M2 M2 N2,2MSL8 M2 M2 S2 L2,' +
    'S4 S2 S2,N4 N2 N2,2PO1 P1 P1 -O1,OO2 O1 Q1,MKS2 M2 K2 -S2,MNO5 M2 N2 O1,2NMLS6 N2 N2 M2 L2 -S2,MSK6 M2 S2 K2,2MNO7 M2 M2 N2 O1,2MSO7 M2 M2 S2 O1,' +
    'MSKO7 M2 S2 K2 O1,4MLS8 M2 M2 M2 M2 L2 -S2,3MK8 M2 M2 M2 K2,2MSK8 M2 M2 S2 K2,2MN8 M2 M2 N2 N2,3MSK9 M2 M2 M2 S2 K1,M10 M2 M2 M2 M2 M2,4MN10 M2 M2 M2 M2 N2,' +
    '3MNS10 M2 M2 M2 N2 S2,4MS10 M2 M2 M2 M2 S2,3MSL10 M2 M2 M2 S2 L2,3M2S10 M2 M2 M2 S2 S2,4MNS12 M2 M2 M2 M2 N2 S2,5MS12 M2 M2 M2 M2 M2 S2,4M2S12 M2 M2 M2 M2 S2 S2').split(',').forEach(q => {
    const a = q.split(' '), p = a.slice(1).map(n => n[0] === '-' ? [n.slice(1), -1] : [n, 1]), has = w => p.some(x => TC[x[0]][7] === w);
    TS[a[0]] = { p, who: has(1) && has(0) ? 2 : has(1) ? 1 : 0 };   // 2 = needs Moon and Sun together
  });
  function tideArgs(j) {        // for each name: [f, V+u in deg]
    const T = earthAngles(j).T, s = 218.3165 + 481267.8813 * T, h = 280.4665 + 36000.7698 * T, p = 83.3532 + 4069.0137 * T, n = (125.0445 - 1934.1363 * T) * RAD;
    const p1 = 282.94 + 1.7192 * T, t = 360 * mod(j, 1), cn = cos(n), sn = sin(n), q = 2 * p * RAD;   // jd starts at noon, so t is the Sun's hour angle
    const lc = 1 - 0.2505 * cos(q) - 0.1102 * cos(q - n) - 0.0156 * cos(q - 2 * n) - 0.037 * cn, ls = -0.2505 * sin(q) - 0.1102 * sin(q - n) - 0.0156 * sin(q - 2 * n) - 0.037 * sn;
    const pr = p * RAD, mc = 2 * cos(pr) + 0.4 * cos(pr - n), ms = sin(pr) + 0.2 * sin(pr - n);   // M1, Doodson
    const f2 = 1 - 0.037 * cn, u2 = -2.1 * sn, F = { '': [1, 0], m2: [f2, u2], k2: [1.024 + 0.286 * cn, -17.7 * sn],
      k1: [1.006 + 0.115 * cn, -8.9 * sn], o1: [1.009 + 0.187 * cn, 10.8 * sn], j1: [1.013 + 0.168 * cn, -12.9 * sn], oo: [1.102 + 0.665 * cn, -36.7 * sn],
      m3: [f2 ** 1.5, 1.5 * u2], mp: [sqrt(mc * mc + ms * ms) / 1.6, atan2(ms, mc) * DEG - p],
      mm: [1 - 0.13 * cn, 0], mf: [1.043 + 0.414 * cn, -23.7 * sn], l2: [sqrt(lc * lc + ls * ls), atan2(ls, lc) * DEG] };
    const out = {};
    for (const k in TC) { const c = TC[k], g = F[c[6]]; out[k] = [g[0], c[0] * t + c[1] * s + c[2] * h + c[3] * p + c[4] * p1 + c[5] + g[1]]; }
    for (const k in TS) { let f = 1, v = 0; const a = TS[k].p; for (let i = 0; i < a.length; i++) { const x = out[a[i][0]]; f *= x[0]; v += a[i][1] * x[1]; } out[k] = [f, v]; }
    return out;
  }
  // amplitude (m) and Greenwich phase lag (deg). mllw: metres from mean sea level DOWN to the zero of the tide staff (NOAA MLLW datum;
  // Burntcoat Head: Canadian chart datum). Height on the staff = portTide() + mllw.
  const PORTS = {
    // published: NOAA station 8410140, api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations/8410140/harcon.json; range MN from datums.json
    eastport: { name: 'Eastport, Maine (mouth of the Bay of Fundy)', lat: 44.905, lon: -66.983, meanRange: 5.593, mllw: 2.958, c: {
      M2: [2.648, 98.4], S2: [0.415, 138.8], N2: [0.542, 67], K1: [0.155, 195.5], M4: [0.058, 84.8], O1: [0.118, 176.3], M6: [0.048, 274],
      MN4: [0.022, 51.7], NU2: [0.125, 73.6], MU2: [0.015, 166.5], '2N2': [0.067, 44.7], OO1: [0.006, 234.3], LAM2: [0.051, 122.4],
      S1: [0.007, 124.9], M1: [0.005, 212.9], J1: [0.007, 207.5], SSA: [0.013, 126.4], SA: [0.01, 171.5], RHO: [0.003, 157.8],
      Q1: [0.021, 157.9], T2: [0.036, 115.8], R2: [0.008, 348.5], P1: [0.051, 196.4], '2SM2': [0.007, 70], L2: [0.157, 141],
      '2MK3': [0.005, 327.1], K2: [0.116, 138.3], M8: [0.005, 250], MS4: [0.018, 129.2] } },
    // published: NOAA station 1612340, same service
    honolulu: { name: 'Honolulu, Hawaii (open ocean)', lat: 21.307, lon: -157.867, meanRange: 0.389, mllw: 0.251, c: {
      M2: [0.171, 59.4], S2: [0.056, 54.7], N2: [0.033, 48.8], K1: [0.149, 226.8], O1: [0.081, 215.9], NU2: [0.007, 56], MU2: [0.004, 7.8],
      '2N2': [0.004, 39.9], OO1: [0.005, 251.7], M1: [0.005, 232.5], J1: [0.01, 238.3], MM: [0.005, 43.4], SA: [0.048, 177.7],
      MF: [0.006, 44.3], Q1: [0.014, 209.6], T2: [0.004, 43.6], P1: [0.045, 224.9], L2: [0.004, 49.3], K2: [0.016, 45.7] } },
    // published: NOAA station 9455920, same service
    anchorage: { name: 'Anchorage, Alaska', lat: 61.238, lon: -149.89, meanRange: 7.982, mllw: 5.020, c: {
      M2: [3.505, 105.2], S2: [0.977, 147.4], N2: [0.597, 79.2], K1: [0.671, 342.1], M4: [0.271, 80.7], O1: [0.371, 325], M6: [0.154, 18.2],
      MK3: [0.082, 8.8], S4: [0.02, 207], MN4: [0.096, 60], NU2: [0.172, 82.3], MU2: [0.212, 234], '2N2': [0.057, 48.1], OO1: [0.018, 79.3],
      LAM2: [0.093, 111.1], M1: [0.03, 40.2], J1: [0.025, 65.2], MM: [0.051, 36.1], SSA: [0.024, 283], SA: [0.096, 217.4],
      MSF: [0.135, 39.6], MF: [0.025, 94.7], RHO: [0.014, 296.2], Q1: [0.06, 330.6], T2: [0.054, 128.7], R2: [0.011, 233.5],
      P1: [0.176, 340.9], '2SM2': [0.057, 348.6], M3: [0.018, 148], L2: [0.211, 125.2], '2MK3': [0.099, 21.2], K2: [0.271, 138.1],
      M8: [0.045, 346.2], MS4: [0.175, 128.2], SIGMA1: [0.047, 24.4], MP1: [0.066, 67.2], '2PO1': [0.018, 143], SO1: [0.074, 151.1],
      MSN2: [0.05, 335.1], MNS2: [0.059, 201.8], MKS2: [0.016, 300.1], MLN2S2: [0.039, 201.5], '2ML2S2': [0.025, 43.4],
      SKM2: [0.024, 340.7], SO3: [0.053, 31.4], SK3: [0.042, 67.6], NO3: [0.041, 353.7], MK4: [0.043, 122.2], SN4: [0.022, 146.9],
      '2MLS4': [0.028, 220.8], '3MS4': [0.037, 161.2], ML4: [0.028, 72.6], N4: [0.018, 36.4], SL4: [0.021, 117.4], MNO5: [0.019, 249.7],
      '2MO5': [0.035, 268.3], '2MK5': [0.061, 256.3], MSK5: [0.029, 324.6], '2MP5': [0.028, 285.1], '3MP5': [0.022, 357.4],
      MNK5: [0.021, 239.1], '2SM6': [0.027, 114.6], '2MN6': [0.081, 352.7], MSN6: [0.027, 48.1], '2MS6': [0.144, 59.4],
      '2NMLS6': [0.024, 297.7], '2NM6': [0.021, 325.4], MSL6: [0.033, 70.2], '2ML6': [0.025, 34.3], MSK6: [0.017, 91.8],
      '2MLNS6': [0.031, 325.1], '3MLS6': [0.03, 176.1], '2MK6': [0.038, 46.7], '2MNO7': [0.015, 245.7], '2MSO7': [0.025, 293.2],
      MSKO7: [0.031, 122.5], '2MSN8': [0.024, 14], '3MS8': [0.064, 26], '2MS8': [0.023, 80.3], '2MN8': [0.011, 292.9],
      '3MN8': [0.033, 319.3], '2MSL8': [0.02, 30.1], '4MLS8': [0.014, 128.4], '3MK8': [0.014, 16.8], '2MSK8': [0.014, 62.5],
      '3MSK9': [0.014, 244.7], '4MN10': [0.016, 273.1], M10: [0.017, 299.2], '3MNS10': [0.02, 315.2], '4MS10': [0.034, 336.3],
      '3MSL10': [0.013, 346.3], '3M2S10': [0.019, 22.5], '4MNS12': [0.014, 276.2], '5MS12': [0.018, 298.3], '4M2S12': [0.014, 343],
      OO2: [0.025, 31] } },
    // published: NOAA station 9414290, same service
    sanfrancisco: { name: 'San Francisco, California', lat: 37.807, lon: -122.465, meanRange: 1.248, mllw: 0.951, c: {
      M2: [0.576, 208.2], S2: [0.137, 216.2], N2: [0.122, 183.2], K1: [0.37, 225.4], M4: [0.022, 136.8], O1: [0.23, 208.4],
      MK3: [0.018, 124.1], MN4: [0.008, 112], NU2: [0.026, 189.9], MU2: [0.007, 100.2], '2N2': [0.013, 153.3], OO1: [0.012, 260],
      LAM2: [0.007, 214.3], S1: [0.007, 282.6], M1: [0.011, 237.5], J1: [0.019, 244.3], SSA: [0.03, 272.3], SA: [0.044, 200.2],
      MF: [0.015, 153.1], RHO: [0.009, 200], Q1: [0.041, 202.4], T2: [0.009, 204.6], P1: [0.114, 222.1], '2SM2': [0.003, 37.3],
      M3: [0.003, 37.6], L2: [0.018, 229.6], '2MK3': [0.014, 92.2], K2: [0.04, 206], MS4: [0.01, 149] } },
    // DERIVED, not published: our least-squares fit to the Canadian Hydrographic Service's hourly predictions for 2024 (station 00270).
    // Published check: mean range 12.1 m, large-tide range 15.9 m (CHS Tide and Current Tables 2022, vol. 1)
    burntcoat: { name: 'Burntcoat Head, Nova Scotia (head of the Bay of Fundy)', lat: 45.311, lon: -63.806, meanRange: 12.1, mllw: 7.53, c: {
      M2: [5.699, 125.9], S2: [0.934, 180.8], N2: [1, 98.7], K2: [0.261, 180.2], K1: [0.179, 219.4], O1: [0.136, 195.4], P1: [0.059, 219.8],
      Q1: [0.024, 182], NU2: [0.18, 97.7], MU2: [0.264, 199.9], L2: [0.352, 149.5], M4: [0.132, 172], M6: [0.17, 53.9], M8: [0.025, 43.5],
      MN4: [0.056, 139], MS4: [0.049, 214.2], MNS2: [0.048, 157.5], '2MN6': [0.077, 24.3], '2MS6': [0.074, 110.3] } }
  };
  // Height (m) above mean sea level at a port. o.moon/o.sun switch a body off; o.dist scales the Moon's part by 1/dist^3 (linear: the shallow-
  // water parts would really grow faster). o.season === false leaves out the yearly swing (heat and weather, not the sky's pull). o.tilt has no effect here.
  function portTide(port, j, o) {
    const P = typeof port === 'string' ? PORTS[port] : port, A = tideArgs(j), k = o && o.dist ? 1 / o.dist ** 3 : 1, mo = on(o, 'moon') ? k : 0, so = on(o, 'sun') ? 1 : 0;
    let h = 0;
    for (const n in P.c) {
      if ((n === 'SA' || n === 'SSA') && o && o.season === false) continue;
      const w = TC[n] ? TC[n][7] : TS[n].who, c = P.c[n], a = A[n]; h += (w === 2 ? mo * so : w * mo + (1 - w) * so) * a[0] * c[0] * cos((a[1] - c[1]) * RAD);
    }
    return h;
  }
  function highLow(port, j0, j1, o) {   // turning points [{jd, h, high}] in the span
    const a = [], s = 1 / 96, f = t => portTide(port, t, o); let p = f(j0 - s), c = f(j0);
    for (let t = j0; t <= j1; t += s) {
      const n = f(t + s);
      if ((c > p && c >= n) || (c < p && c <= n)) { const w = p - 2 * c + n, x = t + s * (p - n) / (2 * w); a.push({ jd: x, h: f(x), high: c > p }); }
      p = c; c = n;
    }
    return a;
  }

  return { C, jd, date, deltaT, siderealTime, state, sun, moon, node, phaseName, phase, lastNewMoon, moonAge, place, refraction, altaz, sky, riseSet,
    phaseTimes, newMoons, fullMoons, cone, moonShadow, earthShadow, solarGeom, lunarGeom, solarEclipse, lunarEclipse, eclipses,
    strike, footprint, solarAt, localEclipse, tideVec, tideAccel, tideHeight, bulge, whyTwo, PORTS, tideArgs, portTide, highLow };
})();

