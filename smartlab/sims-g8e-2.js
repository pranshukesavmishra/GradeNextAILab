/* ============================================================
   GRADE 8 · UNIT E · LAB 2 — Seasons (E2, MS-ESS1-1)
   The Earth leans 23.4° and keeps leaning the same way all year. Two levers on the real path (tilt and stretch), a
   one-metre hoop of sunlight on a playground, two pins on one globe, a clear dome that records the Sun, and a
   classroom model to build and test against real hours of light.
   ============================================================ */
(function (L) {
  'use strict';
  /* Lab 8E-2 "Seasons": the model alone. Pure functions, no state, no DOM. module.exports = M is the last line.
     UNITS: angles deg, distances million km (sun().km) or au (.r), light W/m2, light in a day kWh/m2 ("heater-hours"),
     temperature deg C (24-hour means), hours are LOCAL SUN TIME (12 = Sun highest). North +, east +. Azimuth from north
     through east. d = days since 2026 January 1, 00:00 UT (d = 0.5 is noon in Greenwich on 1 January); any d works.
     OPTIONS o, all optional, nothing given = the real Earth:
       o.tilt  lean of the axis, deg, 0..98 (real 23.436)
       o.e     how far off-centre the Sun sits, 0..0.20 (real 0.0167 = 1.7 %): nearest = a(1-e), farthest = a(1+e)
       o.peri  1 = nearest in early January (real), 7 = nearest in early July
     WHAT IS HELD when the student changes the path: its long axis a and so the length of the year, the direction the pole
     points among the stars, and the date of the nearest point (3 January or 5 July). The solstices then move a few days: marks(o).
     SOURCES: [M] Meeus, Astronomical Algorithms, 2nd ed., ch. 22, 25, 28. [KY] Kasten & Young 1989, Applied Optics 28, 4735.
     [ME] Meinel & Meinel 1976, Applied Solar Energy, as given at pveducation.org. [KL] Kopp & Lean 2011, GRL 38, L01706.
     [N] North, Cahalan & Coakley 1981, Rev. Geophys. 19, 91; North, Mengel & Short 1983, JGR 88, 6576. */
  const M = (function () {
    const PI = Math.PI, RAD = PI / 180, DEG = 180 / PI;
    const sin = Math.sin, cos = Math.cos, tan = Math.tan, atan2 = Math.atan2, sqrt = Math.sqrt, abs = Math.abs, exp = Math.exp;
    const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
    const asin = x => Math.asin(clamp(x, -1, 1)), acos = x => Math.acos(clamp(x, -1, 1));
    const mod = (x, n) => { const r = x - n * Math.floor(x / n); return r >= n ? 0 : r; };
    const wrap = x => mod(x + 180, 360) - 180;

    // ---- constants --------------------------------------------------------------------------------------------------
    const C = {
      AU: 149.597870700,          // million km, IAU 2012
      S0: 1361,                   // W/m2 facing the Sun above the air at 1 au [KL: 1360.8 +- 0.5]
      R_EARTH: 6371.0,            // km, mean radius
      R_SUN: 696000,              // km
      TILT: 23.4360,              // deg, mean tilt in 2026 [M 22.2]
      E: 0.016698,                // Earth's path in 2026 [M 25.4]
      YEAR: 365.2422,             // days, seasons to seasons
      H0: -0.8333,                // deg: Sun's centre at sunrise: 34' of bending + 16' of Sun radius (USNO definition)
      JD0: 2461041.5              // Julian Day of 2026 January 1, 00:00 UT
    };
    // Places. lat, lon deg; km = height above the sea. m, off, lag: the calibrated numbers of the
    // temperature model (section 5): share of sea air (below 0: further inland than the average land there), local shift deg C, delay in days.
    const CITY = {
      chicago:   { name: 'Chicago',     lat: 41.88,  lon: -87.63,  km: 0.18, m: -0.096, off: -0.42, lag: 5 },
      sydney:    { name: 'Sydney',      lat: -33.87, lon: 151.21,  km: 0.04, m: 0.368, off: 2.9, lag: 0 },
      quito:     { name: 'Quito',       lat: -0.18,  lon: -78.47,  km: 2.85, m: 1, off: -13.48, lag: 0 },
      utqiagvik: { name: 'Utqiaġvik',   lat: 71.29,  lon: -156.79, km: 0.01, m: 0.333, off: -3.03, lag: 0 },
      la:        { name: 'Los Angeles', lat: 34.05,  lon: -118.24, km: 0.09, m: 0.649, off: 2.69, lag: 0 },
      fairbanks: { name: 'Fairbanks',   lat: 64.84,  lon: -147.72, km: 0.13 },
      pole:      { name: 'North Pole',  lat: 90,     lon: 0,       km: 0 }
    };

    // ---- 1. calendar ------------------------------------------------------------------------------------------------
    const CUM = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365];
    const dayOf = (month, day, hourUT) => CUM[month - 1] + day - 1 + (hourUT || 0) / 24;             // 2026: d from a date
    function dateOf(d) {                                                                             // d -> {month 1..12, day, hour}
      const x = mod(d, 365); let m = 1; while (CUM[m] <= x) m++;
      return { month: m, day: Math.floor(x - CUM[m - 1]) + 1, hour: (x % 1) * 24 };
    }
    const noonAt = (d, lon) => Math.floor(d) + 0.5 - (lon || 0) / 360;                               // d of mean noon there on that date

    // ---- 2. the path round the Sun ----------------------------------------------------------------------------------
    function kepler(Mdeg, e) {                                                                       // E - e sin E = M, Newton; rad
      const m = wrap(Mdeg) * RAD; let E = m + e * sin(m);
      for (let i = 0; i < 5; i++) E -= (E - e * sin(E) - m) / (1 - e * cos(E));
      return E;
    }
    /* sun(d,o): where the Sun is seen from Earth. lam = longitude along the path from the March equinox [M 25], nu = angle past the
       nearest point, r au, km million km, dec = latitude where the Sun is straight overhead (sin dec = sin tilt sin lam),
       eot = sundial minus clock, minutes (real tilt only). The Moon tugs Earth 4,670 km to and fro: it moves the farthest
       day from 5 to 6 July, so it is kept (it vanishes with o.moon === false). */
    function sun(d, o) {
      o = o || {};
      const n = d + C.JD0 - 2451545, T = n / 36525;
      const tilt = o.tilt == null ? C.TILT : o.tilt, e = o.e == null ? C.E : o.e, flip = o.peri === 7 ? 180 : 0;
      const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;                                    // mean longitude [M 25.2]
      const Ma = 357.52911 + 35999.05029 * T - 0.0001537 * T * T + flip;                             // angle from nearest point [M 25.3]
      const E = kepler(Ma, e), nu = 2 * atan2(sqrt(1 + e) * sin(E / 2), sqrt(1 - e) * cos(E / 2)) * DEG;
      const om = (125.04 - 1934.136 * T) * RAD;
      const lam = mod(nu + (L0 - Ma) + 2 * flip - 0.00569 - 0.00478 * sin(om), 360);                 // + aberration, nutation
      let r = 1.000001018 * (1 - e * cos(E));
      if (o.moon !== false) r += 3.12e-5 * cos((297.8502 + 445267.1115 * T) * RAD);                  // Moon: 384,400 km / 82.3
      const s = sin(lam * RAD), dec = asin(sin(tilt * RAD) * s) * DEG;
      const ra = atan2(cos(tilt * RAD) * s, cos(lam * RAD)) * DEG;
      return { lam, nu: mod(nu, 360), r, km: r * C.AU, dec, eot: 4 * wrap(L0 - 0.00569 - ra) };
    }
    // Earth's place in the plane of the path, million km: Sun at 0,0; x toward the March-equinox Sun, y a quarter turn on,
    // anticlockwise seen from the north side. The north pole points to pole(o) = [x, y, up], the same all year.
    function earthPos(d, o) { const s = sun(d, o), a = (s.lam + 180) * RAD; return { x: s.km * cos(a), y: s.km * sin(a), km: s.km }; }
    function pole(o) { const t = (o && o.tilt != null ? o.tilt : C.TILT) * RAD; return [0, sin(t), cos(t)]; }
    // The path as a closed line of n points [x0,y0,x1,y1...] million km (an ellipse with the Sun at 0,0). Precompute per setting.
    function pathPoints(o, n) {
      n = n || 180; const q = o || {}, e = q.e == null ? C.E : q.e, w = (283.38 + (q.peri === 7 ? 180 : 0) + 180) * RAD, out = [];
      for (let i = 0; i < n; i++) {
        const v = 2 * PI * i / n, r = C.AU * (1 - e * e) / (1 + e * cos(v));
        out.push(r * cos(v + w), r * sin(v + w));
      }
      return out;
    }
    /* marks(o): the special days of 2026 as d (UT). march, june, sept, dec: Sun over the equator / farthest north / equator /
       farthest south (named by the real season they stand for: with a stretched path they slide). near, far: nearest and farthest. */
    function marks(o) {
      const cross = (deg, g) => { let d = g; for (let i = 0; i < 12; i++) d -= wrap(sun(d, o).lam - deg) / 1.0; return d; };
      const turn = (g, sg) => { let a = g - 12, b = g + 12; for (let i = 0; i < 60; i++) { const p = (2 * a + b) / 3, q = (a + 2 * b) / 3; if (sg * sun(p, o).r < sg * sun(q, o).r) b = q; else a = p; } return (a + b) / 2; };
      const f = o && o.peri === 7;
      const flat = o && o.e != null && o.e < 0.002;                                                // a round path has no nearest day: null
      return { march: cross(0, 78.6), june: cross(90, 171.4), sept: cross(180, 265), dec: cross(270, 354.9), 
        near: flat ? null : turn(f ? 184.5 : 2.7, 1), far: flat ? null : turn(f ? 2.7 : 184.5, -1) };
    }

    // ---- 3. the Sun in the sky of one place --------------------------------------------------------------------------
    // where(lat, dec, hour): height and compass direction, and the unit vector [east, up, south] for a dome or a light.
    function where(lat, dec, hour) {
      const p = lat * RAD, q = dec * RAD, H = (hour - 12) * 15 * RAD;
      const up = sin(p) * sin(q) + cos(p) * cos(q) * cos(H), east = -cos(q) * sin(H), north = cos(p) * sin(q) - sin(p) * cos(q) * cos(H);
      return { height: asin(up) * DEG, az: mod(atan2(east, north) * DEG, 360), v: [east, up, -north] };
    }
    // Bending of light by the air, deg to ADD to a true height (Saemundsson, [M 16.4]). 0.48 deg at the horizon, 0.3 at 2 deg, 0 above 20.
    function bend(h) {
      const q = h < -1 ? -1 : h, b = 1.02 / tan((q + 10.3 / (q + 5.11)) * RAD) / 60;                 // below -1 deg nothing is seen: faded out by -5
      return b <= 0 ? 0 : h < -1 ? b * clamp((h + 5) / 4, 0, 1) : b;
    }
    const noonHeight = (lat, dec) => 90 - abs(lat - dec);                                            // true height, below 0 = Sun under the horizon
    const midnightHeight = (lat, dec) => abs(lat + dec) - 90;
    // half the day arc, rad, for a horizon at height h0
    function halfArc(lat, dec, h0) {
      const p = lat * RAD, q = dec * RAD, a = sin(h0 * RAD) - sin(p) * sin(q), b = cos(p) * cos(q);
      return b < 1e-9 ? (a > 0 ? 0 : PI) : a >= b ? 0 : a <= -b ? PI : acos(a / b);               // b = 0 only at a pole
    }
    const dayLength = (lat, dec) => halfArc(lat, dec, C.H0) * 24 / PI;                               // hours, top edge of Sun + bending, as USNO
    /* day(lat, d, o, lon): everything about one date at one place. light h, noon deg, noonFrom 'south'|'north'|'overhead',
       rise, set (sun time, h; null if none), riseAz, setAz (deg), always: 'up'|'down'|null, dec, km. */
    function day(lat, d, o, lon) {
      const s = sun(noonAt(d, lon), o), light = dayLength(lat, s.dec), n = noonHeight(lat, s.dec);
      const always = light >= 24 - 1e-9 ? 'up' : light <= 1e-9 ? 'down' : null;
      const rise = always ? null : 12 - light / 2, w = always ? null : where(lat, s.dec, rise);
      return { light, noon: n, noonFrom: n > 88 ? 'overhead' : lat > s.dec ? 'south' : 'north', rise, set: always ? null : 12 + light / 2,
        riseAz: always ? null : w.az, setAz: always ? null : 360 - w.az, always, dec: s.dec, r: s.r, km: s.km, eot: s.eot };
    }
    // The Sun's track over one day as [height, az, ...], n+1 points from hour 0 to 24. 24 -> the hourly dots.
    function track(lat, dec, n) { const a = []; n = n || 96; for (let i = 0; i <= n; i++) { const w = where(lat, dec, 24 * i / n); a.push(w.height, w.az); } return a; }
    // First and last dates (d, whole days of 2026) on which the Sun never sets (sg = 1) or never rises (sg = -1); null if none.
    // Scans the dates one by one, starting at the middle of that season: precompute.
    function endless(lat, sg, o, lon) {
      const m = marks(o), mid = Math.floor((lat >= 0) === (sg > 0) ? m.june : m.dec);
      const on = d => { const s = sun(noonAt(d, lon) - (sg > 0 ? 0.5 : 0), o).dec; return sg > 0 ? midnightHeight(lat, s) * Math.sign(lat * s) > C.H0 : noonHeight(lat, s) < C.H0; };
      if (!on(mid)) return null;
      let a = mid, b = mid; while (a > mid - 366 && on(a - 1)) a--; while (b < mid + 366 && on(b + 1)) b++;
      return { first: a, last: b, days: b - a + 1 };
    }
    const shadow = height => height <= 0 ? Infinity : 1 / tan(height * RAD);                         // m, of a 1 m stick; points away from noonFrom
    // How much nearer the Sun is the pin at lat1 than the pin at lat2, km, both at noon on the same line of longitude.
    const nearerBy = (lat1, lat2, dec) => C.R_EARTH * (cos((lat1 - dec) * RAD) - cos((lat2 - dec) * RAD));

    // ---- 4. light on a slant -----------------------------------------------------------------------------------------
    const patch = height => height <= 0 ? Infinity : 1 / sin(height * RAD);                          // m2 of flat ground lit through a 1 m2 hoop facing the Sun; also the patch length in m
    const airMass = height => height <= 0 ? Infinity : 1 / (sin(height * RAD) + 0.50572 * Math.pow(height + 6.07995, -1.6364));   // [KY], 1 = straight up
    // W/m2 facing the Sun: above the air, and at the sea-level ground on a clear day [ME]. DIRECT beam only: the blue sky adds
    // about 10 % more on flat ground. km: height of the place; real thin-air gain, [ME] altitude form, 0.14 per km.
    const beamSpace = r => C.S0 / (r * r);
    function beamGround(height, r, km) {
      if (height <= 0) return 0; const a = 0.14 * clamp(km || 0, 0, 5);
      return beamSpace(r) * ((1 - a) * Math.pow(0.7, Math.pow(airMass(height), 0.678)) + a);
    }
    // Light on one square metre of FLAT ground, W/m2. air = false: above the air.
    function onGround(height, r, air, km) { return height <= 0 ? 0 : sin(height * RAD) * (air === false ? beamSpace(r) : beamGround(height, r, km)); }
    // 12-point Gauss-Legendre on 0..1
    const GX = [0.009219682876640, 0.047941371814763, 0.115048662902848, 0.206341022856691, 0.316084250500910, 0.437383295744266, 0.562616704255734, 0.683915749499090, 0.793658977143309, 0.884951337097152, 0.952058628185237, 0.990780317123360];
    const GW = [0.023587668193256, 0.053469662997659, 0.080039164271673, 0.101583713361533, 0.116746268269177, 0.124573522906701, 0.124573522906701, 0.116746268269177, 0.101583713361533, 0.080039164271673, 0.053469662997659, 0.023587668193256];
    /* energy(lat, dec, r, hour, air, km): kWh/m2 caught by flat ground from midnight to `hour` (sun time); hour = 24 is the whole day.
       Above the air it is exact: S/r2 (24/2pi)(...) [Milankovitch's daily light]; through the air 12 Gauss points each half. */
    function energy(lat, dec, r, hour, air, km) {
      const H = halfArc(lat, dec, 0); if (H <= 0) return 0;
      const p = lat * RAD, q = dec * RAD, A = sin(p) * sin(q), B = cos(p) * cos(q), x = clamp((hour - 12) * 15 * RAD, -H, H);
      if (air === false) return beamSpace(r) * (12 / PI) * Math.max(0, A * (x + H) + B * (sin(x) + sin(H))) / 1000;
      const part = X => { let s = 0; for (let i = 0; i < 12; i++) s += GW[i] * onGround(asin(A + B * cos(X * GX[i])) * DEG, r, true, km); return s * X; };
      return (12 / PI) * Math.max(0, part(H) + (x < 0 ? -part(-x) : part(x))) / 1000;
    }
    const dailyEnergy = (lat, dec, r, air, km) => energy(lat, dec, r, 24, air, km);

    // ---- 5. temperature ----------------------------------------------------------------------------------------------
    /* A seasonal energy-balance model of the whole Earth [N]: 36 rings of latitude, each with a land part and a sea part.
         C dT/dt = Q(lat, date) a  -  (A + B T)  +  heat carried in from the rings beside it  +  heat swapped between land and sea
       Q: light above the air, exact for any tilt and path. a: share taken in = a0 + a1 (sun height - 0.5), less where it is
       frozen (white). A + B T: heat lost to space. The storage C of sea is a deep mixed layer, of land and of sea ice small.
       CALIBRATED ON TODAY'S EARTH ONLY: the numbers in K, against the 1991-2020 monthly 2 m air temperature of land and sea by latitude (NCEP/NCAR
       Reanalysis 1), 240 W/m2 lost to space and 29 % sent back (CERES). Each city then has m = share of sea air,
       off = local shift (height above the sea, coast) and lag, fitted to its 1991-2020 monthly normals. Nothing was fitted to other tilts.
       CHECK FROM OUTSIDE: at 85 deg the hottest northern land reaches 98 C; the 3-D climate model of Williams & Pollard (2000, 2003) gives "over 90".
       LEFT OUT: clouds that change, winds that turn, dry or wet ground, ice sheets, and above about 40 C the straight-line heat loss A + B T.
       Read extreme settings as "how much bigger", never as a forecast. */
    const K = { A: 209.1, B: 2.1, D: 0.58, k: 16.4, CL: 1.2e7, CO: 3.9e8, CI: 1.5e7, a0: 0.667, a1: 0.30, dL: 0.10, dO: 0.12, T0: 0, w: 4 };
    const N = 36, STEPS = 73;
    // land share of each ring, 87.5 S ... 87.5 N (NCEP/NCAR land mask)
    const LAND = [1, 0.85, 0.76, 0.56, 0.19, 0, 0, 0.02, 0.02, 0.03, 0.07, 0.17, 0.22, 0.24, 0.23, 0.2, 0.22, 0.23, 0.21, 0.24, 0.23, 0.28, 0.35, 0.41, 0.42, 0.42, 0.48, 0.55, 0.59, 0.55, 0.71, 0.71, 0.36, 0.22, 0.12, 0];
    const ringLat = i => -87.5 + 5 * i;
    /* climate(o): one settled year. ~ms, so call it when a control changes, never per frame. Returns { TL, TO: N x STEPS arrays of
       deg C, step k is centred on d = (k+0.5) YEAR/73, o, balance: W/m2 left over (should be 0), mean: deg C, back: share sent back }. */
    function climate(o, KK) {
      const k = KK || K, dt = C.YEAR * 86400 / STEPS, dx = [], g = [], x = i => sin((-90 + 5 * i) * RAD);
      for (let i = 0; i < N; i++) dx.push(x(i + 1) - x(i));
      for (let i = 0; i <= N; i++) g.push(i === 0 || i === N ? 0 : k.D * (1 - x(i) * x(i)) / (sin(ringLat(i) * RAD) - sin(ringLat(i - 1) * RAD)));
      // light and the height of the Sun weighted by light: closed forms
      const Q = new Float64Array(N * STEPS), Z = new Float64Array(N * STEPS);
      for (let s = 0; s < STEPS; s++) {
        const u = sun((s + 0.5) * C.YEAR / STEPS, o), F = beamSpace(u.r), q = u.dec * RAD;
        for (let i = 0; i < N; i++) {
          const p = ringLat(i) * RAD, a = sin(p) * sin(q), b = cos(p) * cos(q), H = halfArc(ringLat(i), u.dec, 0), j = i * STEPS + s;
          const m1 = a * H + b * sin(H); if (H <= 0 || m1 <= 1e-9) continue;
          Q[j] = F * m1 / PI; Z[j] = (a * a * H + 2 * a * b * sin(H) + b * b * (H / 2 + sin(2 * H) / 4)) / m1;
        }
      }
      const TL = new Float64Array(N * STEPS), TO = new Float64Array(N * STEPS), y = new Float64Array(2 * N), sum = new Float64Array(2 * N);
      for (let i = 0; i < N; i++) y[2 * i] = y[2 * i + 1] = 28 - 45 * Math.pow(sin(ringLat(i) * RAD), 2);
      const frozen = T => 1 / (1 + exp((T - k.T0) / k.w));
      // heat held by a sea column at T, J/m2: storage CI where frozen over, CO where open, blended, so none is made or lost as ice comes and goes
      const ice = T => 1 / (1 + exp((T + 2) / 2)), held = T => k.CO * T + (k.CO - k.CI) * 2 * Math.log(1 + exp(-(T + 2) / 2)), owed = new Float64Array(N);
      // solve (cap + losses + transport) z = rhs; 2x2 block tridiagonal. cap: W/m2/K per part
      const P = new Float64Array(4 * N), R = new Float64Array(2 * N), cap = new Float64Array(2 * N), rhs = new Float64Array(2 * N), z = new Float64Array(2 * N);
      function solve() {
        for (let i = 0; i < N; i++) {
          const f = LAND[i], h = 1 - f, lo = g[i] / dx[i], hi = g[i + 1] / dx[i], t = lo + hi;
          let a = cap[2 * i] + k.B + k.k * h + t * f, b = -k.k * h + t * h, c = -k.k * f + t * f, e = cap[2 * i + 1] + k.B + k.k * f + t * h, u = rhs[2 * i], v = rhs[2 * i + 1];
          if (i) { // the ring below enters through its mean f TL + h TO, which is linear in this ring's mean: z' = R + P (mean above)
            const F = LAND[i - 1], G = 1 - F, pm = F * P[4 * i - 4] + G * P[4 * i - 3], rm = F * R[2 * i - 2] + G * R[2 * i - 1];
            a -= lo * pm * f; b -= lo * pm * h; c -= lo * pm * f; e -= lo * pm * h; u += lo * rm; v += lo * rm;
          }
          const D = a * e - b * c;
          P[4 * i] = hi * (e - b) / D; P[4 * i + 1] = hi * (a - c) / D; R[2 * i] = (e * u - b * v) / D; R[2 * i + 1] = (a * v - c * u) / D;
        }
        let m = 0;
        for (let i = N - 1; i >= 0; i--) { z[2 * i] = R[2 * i] + P[4 * i] * m; z[2 * i + 1] = R[2 * i + 1] + P[4 * i + 1] * m; m = LAND[i] * z[2 * i] + (1 - LAND[i]) * z[2 * i + 1]; }
      }
      let net = 0, back = 0, mean = 0, years = 0;
      for (; years < 40; years++) {
        sum.fill(0); let inn = 0, all = 0; mean = 0;
        const y0 = y.slice();
        for (let s = 0; s < STEPS; s++) {
          for (let i = 0; i < N; i++) {
            const j = i * STEPS + s, l = frozen(y[2 * i]), w = frozen(y[2 * i + 1]), a = k.a0 + k.a1 * (Z[j] - 0.5);
            const c1 = k.CL / dt, v = ice(y[2 * i + 1]), c2 = (k.CI * v + k.CO * (1 - v)) / dt, q1 = Q[j] * clamp(a - k.dL * l, 0.2, 0.9), q2 = Q[j] * clamp(a - k.dO * w, 0.2, 0.9);
            cap[2 * i] = c1; cap[2 * i + 1] = c2; rhs[2 * i] = c1 * y[2 * i] + q1 - k.A; rhs[2 * i + 1] = c2 * y[2 * i + 1] + q2 - k.A + owed[i];
            inn += dx[i] * (LAND[i] * q1 + (1 - LAND[i]) * q2); all += dx[i] * Q[j];
          }
          solve();
          for (let i = 0; i < N; i++) {
            const n = 2 * i, h = (held(z[n + 1]) - held(y[n + 1])) / dt;
            owed[i] = cap[n + 1] * (z[n + 1] - y[n + 1]) - h;                             // what the straight-line step missed is paid in the next one
            sum[n] += cap[n] * (z[n] - y[n]) / STEPS; sum[n + 1] += h / STEPS; y[n] = z[n]; y[n + 1] = z[n + 1];
            TL[i * STEPS + s] = y[2 * i]; TO[i * STEPS + s] = y[2 * i + 1]; mean += dx[i] * (LAND[i] * y[2 * i] + (1 - LAND[i]) * y[2 * i + 1]) / (2 * STEPS);
          }
        }
        back = 1 - inn / all; net = inn / (2 * STEPS) - k.A - k.B * mean;
        let far = 0; for (let n = 0; n < 2 * N; n++) far = Math.max(far, abs(y[n] - y0[n]));
        if (far < 0.003) break;
        // jump to the settled state: what was still being stored over the year is what the yearly mean must move by
        cap.fill(0); rhs.set(sum); solve(); for (let n = 0; n < 2 * N; n++) y[n] += z[n];
      }
      return { TL, TO, o: o || {}, balance: net, mean, back, years };
    }
    function sample(a, lat, d) {                                                                     // in latitude and round the year, linear
      const u = clamp((lat + 87.5) / 5, 0, N - 1), i = Math.min(N - 2, Math.floor(u)), p = u - i, v = mod(d / C.YEAR * STEPS - 0.5, STEPS), s = Math.floor(v), q = v - s, t = (s + 1) % STEPS;
      return (1 - p) * ((1 - q) * a[i * STEPS + s] + q * a[i * STEPS + t]) + p * ((1 - q) * a[(i + 1) * STEPS + s] + q * a[(i + 1) * STEPS + t]);
    }
    const landTemp = (cl, lat, d) => sample(cl.TL, lat, d), seaTemp = (cl, lat, d) => sample(cl.TO, lat, d);
    // One of the five fitted cities (chicago, sydney, quito, utqiagvik, la).
    const cityTemp = (cl, city, d) => { const c = CITY[city], t = d - c.lag; return c.m * seaTemp(cl, c.lat, t) + (1 - c.m) * landTemp(cl, c.lat, t) + c.off; };
    // A town near the coast at ANY latitude, low ground: half land, half sea; near 34 N and 34 S it runs smoothly into Los Angeles and Sydney.
    function coastTemp(cl, lat, d) {
      const n = CITY.la, s = CITY.sydney, a = exp(-Math.pow((lat - n.lat) / 8, 2)), b = exp(-Math.pow((lat - s.lat) / 8, 2)), m = 0.5 + (n.m - 0.5) * a + (s.m - 0.5) * b;
      return m * seaTemp(cl, lat, d) + (1 - m) * landTemp(cl, lat, d) + n.off * a + s.off * b;
    }
    // Shares of a patch of land at temperature T that are white and green, 0..1. DRAWING RULES (estimate): snow is set so that the northern
    // snow area follows the measured one (Rutgers 1991-2020); green, 5 to 15 deg C, is a rule of thumb.
    const snowShare = T => 1 / (1 + exp((T + 0.5) / 2)), greenShare = T => clamp((T - 5) / 10, 0, 1);
    // twelve calendar-month means, deg C, from any function of d
    function months(f) { const a = []; for (let m = 0; m < 12; m++) { let s = 0; const n = CUM[m + 1] - CUM[m]; for (let i = 0; i < n; i++) s += f(CUM[m] + i + 0.5); a.push(s / n); } return a; }
    const cityMonths = (cl, city) => months(d => cityTemp(cl, city, d));
    // Warmest and coldest month (1..12), and jan, jul, gap = jul - jan, range = max - min, deg C.
    function gap(cl, city) { const a = cityMonths(cl, city), hi = Math.max(...a), lo = Math.min(...a); return { jan: a[0], jul: a[6], gap: a[6] - a[0], range: hi - lo, warm: a.indexOf(hi) + 1, cold: a.indexOf(lo) + 1, months: a }; }

    // ---- 6. lamp and four globes -------------------------------------------------------------------------------------
    // Directions in the room, deg anticlockwise seen from above. STATION: from the lamp to each globe. lean = 90 for all four is the real Earth.
    const STATION = { march: 180, june: 270, sept: 0, dec: 90 };
    // Latitude on the globe where the lamp stands overhead: the lean counted toward the lamp.
    const lampDec = (leanDir, station, tilt) => asin(sin(tilt * RAD) * cos((leanDir - station - 180) * RAD)) * DEG;
    /* Hours of light at a sensor. Without dist: light as from the real Sun (C.H0), the honest partner for the real data. With dist, m, from
       the lamp's centre to the globe's centre, rGlobe and rLamp m: a real lamp so near lights LESS than half of the globe unless the lamp is the bigger ball. */
    const lampH0 = (dist, rGlobe, rLamp) => dist ? -asin((rLamp - rGlobe) / dist) * DEG : C.H0;
    const lampDay = (lat, dec, dist, rGlobe, rLamp) => halfArc(lat, dec, lampH0(dist, rGlobe, rLamp)) * 24 / PI;
    // The real day at the four dates, hours: 20 March, 21 June, 23 September, 21 December 2026.
    const realDay = (city, station) => { const c = CITY[city], q = { march: [3, 20], june: [6, 21], sept: [9, 23], dec: [12, 21] }[station]; return day(c.lat, dayOf(q[0], q[1]), {}, c.lon).light; };

    return { C, CITY, K, LAND, dayOf, dateOf, noonAt, kepler, sun, earthPos, pole, pathPoints, marks, where, bend, noonHeight, midnightHeight, dayLength, day, track, endless,
      shadow, nearerBy, patch, airMass, beamSpace, beamGround, onGround, energy, dailyEnergy, climate, landTemp, seaTemp, cityTemp, coastTemp, snowShare, greenShare, months, cityMonths, gap,
      STATION, lampDec, lampH0, lampDay, realDay };
  })();
  const PI = Math.PI, RAD = PI / 180, TAU = 2 * PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, mod = (x, n) => x - n * Math.floor(x / n), wrap = x => mod(x + 180, 360) - 180;
  const len = a => Math.hypot(a[0], a[1], a[2]), unit = a => { const l = len(a) || 1; return a.map(v => v / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix3 = (a, b, k) => a.map((v, i) => v + b[i] * k);
  const f0 = v => v.toFixed(0), f1 = v => v.toFixed(1), f2 = v => v.toFixed(2), mn = (v, d) => (v <= -.5 * Math.pow(10, -d) ? '−' : '') + Math.abs(v).toFixed(d), thou = v => Math.round(v).toLocaleString('en-US');
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const dstr = d => { const q = M.dateOf(mod(d, 365)); return q.day + ' ' + MON[q.month - 1]; }, dlong = d => { const q = M.dateOf(mod(d, 365)); return q.day + ' ' + MONTH[q.month - 1]; }, hmin = h => { const m = Math.round(h * 60); return Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') + ' min'; }, clock = h => { const m = Math.round(mod(h, 24) * 60) % 1440, H = Math.floor(m / 60); return (H % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (H < 12 ? ' am' : ' pm'); };
  const D = { jan3: M.dayOf(1, 3), mar: M.dayOf(3, 20), jun: M.dayOf(6, 21), jul6: M.dayOf(7, 6), sep: M.dayOf(9, 23), dec: M.dayOf(12, 21) };
  const PLACE = { la: { name: 'Los Angeles', lat: 34.05, lon: -118.24 }, quito: { name: 'Quito, Ecuador', lat: -.18, lon: -78.47 }, sydney: { name: 'Sydney', lat: -33.87, lon: 151.21 }, utq: { name: 'Utqiaġvik, Alaska', lat: 71.29, lon: -156.79 }, pole: { name: 'the North Pole', lat: 90, lon: 0 } };
  const placeName = p => { for (const k in PLACE) if (Math.abs(PLACE[k].lat - p.lat) < .3) return PLACE[k].name; return latName(p.lat); }, latName = l => Math.abs(l) < .5 ? 'the equator' : f0(Math.abs(l)) + '° ' + (l < 0 ? 'south' : 'north'), short = p => placeName(p).split(',')[0];

  /* ---------- 1 · two levers on the Earth's path ---------- */
  const optOf = p => { const o = {}; if (Math.abs(p.lean - 23.4) > .06) o.tilt = p.lean; if (Math.abs(p.stretch - 1.7) > .06) o.e = p.stretch / 100; else o.e = M.C.E; o.peri = p.peri === 'jul' ? 7 : 1; return o; };
  const CC = {}, clim = p => { const k = p.lean.toFixed(1) + '|' + p.stretch.toFixed(1) + '|' + p.peri; if (CC[k]) return CC[k]; const ks = Object.keys(CC); if (ks.length > 24) delete CC[ks[0]]; return (CC[k] = M.climate(optOf(p))); };
  const MKC = {}, marksOf = p => { const k = p.lean.toFixed(1) + '|' + p.stretch.toFixed(1) + '|' + p.peri; if (MKC[k]) return MKC[k]; const ks = Object.keys(MKC); if (ks.length > 40) delete MKC[ks[0]]; const o = optOf(p), m = M.marks(o); return (MKC[k] = { near: m.near == null ? (p.peri === 'jul' ? 184.5 : 2.7) : m.near, far: m.far == null ? (p.peri === 'jul' ? 2.7 : 184.5) : m.far, flat: m.near == null }); };
  const TOWN = { chicago: 'Chicago', sydney: 'Sydney', quito: 'Quito', utqiagvik: 'Utqiaġvik' }, temp = (p, city, d) => M.cityTemp(clim(p), city, mod(d, 365)), REAL = { lean: 23.4, stretch: 1.7, peri: 'jan' };
  const gapOf = (p, c) => M.gap(clim(p), c || 'chicago'), gapShare = p => { const a = gapOf(p).range, b = gapOf(REAL).range; return a / b; };
  const tempSay = t => t > 45 ? 'over 45 °C' : mn(t, 0) + ' °C';
  /* ---------- 2 · one square metre of sunlight ---------- */
  const lightOf = (p, hour) => { const s = M.sun(M.noonAt(p.date, 0), {}), w = M.where(p.lat, s.dec, hour == null ? 12 : hour), h = w.height; return { dec: s.dec, r: s.r, h, az: w.az, v: w.v, area: M.patch(h), beam: h > 0 ? (p.air ? M.beamGround(h, s.r, 0) : M.beamSpace(s.r)) : 0, flat: M.onGround(h, s.r, !!p.air, 0), day: M.dailyEnergy(p.lat, s.dec, s.r, !!p.air, 0), light: M.dayLength(p.lat, s.dec) }; };
  /* ---------- 3 · two pins ---------- */
  const pinOf = (p, lat) => { const s = M.sun(M.noonAt(p.date, 0), {}), q = M.day(lat, p.date + .5, {}, 0), h = M.noonHeight(lat, s.dec); return { lat, dec: s.dec, light: q.light, h, from: lat >= s.dec ? 'south' : 'north', shadow: M.shadow(h), T: M.coastTemp(clim(REAL), lat, p.date + .5), day: M.dailyEnergy(lat, s.dec, s.r, true, 0) }; };
  /* ---------- 4 · the dome ---------- */
  const trailOf = (lat, date) => { const s = M.sun(M.noonAt(date, 0), {}), h = M.noonHeight(lat, s.dec); return { lat, date, dec: s.dec, noon: h, light: M.dayLength(lat, s.dec), low: M.midnightHeight(lat, s.dec) }; };
  const sunAt = (lat, dec, hour) => { const w = M.where(lat, dec, hour); return { h: w.height + (w.height > -1 ? M.bend(w.height) : 0), az: w.az }; };
  const halfWay = h => h > 88 ? 'over' : h <= -.83 ? 'below' : h >= 45 ? 'high' : 'low';
  /* ---------- 5 · the classroom model ---------- */
  const ST = ['march', 'june', 'sept', 'dec'], SNAME = { march: 'March', june: 'June', sept: 'September', dec: 'December' }, GL = { r: .30, dist: 2, lamp: .30 + 2 * Math.sin(.8333 * RAD) };
  const stA = k => M.STATION[k], read = p => ST.map((k, i) => { const dec = M.lampDec(p['g' + i], stA(k), p.mlean), c = M.lampDay(M.CITY.chicago.lat, dec, GL.dist, GL.r, GL.lamp), s = M.lampDay(M.CITY.sydney.lat, dec, GL.dist, GL.r, GL.lamp), rc = M.realDay('chicago', k), rs = M.realDay('sydney', k); return { k, dec, c, s, rc, rs, okC: Math.abs(c - rc) <= .25, okS: Math.abs(s - rs) <= .25 }; }), matches = p => read(p).reduce((n, q) => n + q.okC + q.okS, 0);
  const toLamp = k => mod(stA(k) + 180, 360), BUILD = p => { const d = ST.map((k, i) => wrap(p['g' + i] - toLamp(k))); if (p.mlean < 3) return 'none'; if (d.every(v => Math.abs(v) < 12)) return 'toward'; if (d.every(v => Math.abs(v) > 168)) return 'away'; if (ST.every((k, i) => Math.abs(wrap(p['g' + i] - p.g0)) < 6)) return 'same'; return 'mixed'; };

  /* ============================================================
     RUNNING IT
     ============================================================ */
  const BASE0 = { pre: 1, setup: 'tilt', lean: 23.4, stretch: 1.7, peri: 'jan', city: 'chicago', date: 2, run: true, place: 'la', lat: 34.05, hour: 12, dayrun: false, air: true, chalk: true, south: -33.87, lock: false, spin: true, from: 'side', inside: 'sky', mlean: 23.4, g0: 0, g1: 0, g2: 0, g3: 0, lamp: true, pick: 'dec' };
  ST.forEach((k, i) => { BASE0['g' + i] = toLamp(k); });
  const ENTER = { tilt: { date: 2 }, angle: { date: D.dec, place: 'la', lat: 34.05, hour: 12, dayrun: false }, hemispheres: { date: D.dec, lat: 34.05, south: -33.87 }, solstice: { date: D.jun, place: 'la', lat: 34.05 }, model: {} }, OPEN = Object.assign({}, ENTER, { tilt: { date: 2, lean: 0, stretch: 1.7, peri: 'jan', run: true } });
  const preset = o => Object.assign({}, BASE0, ENTER[(o && o.setup) || 'tilt'], o);
  function whole(S) { const p = S.p; for (const k in BASE0) if (p[k] === undefined) p[k] = BASE0[k]; return p; }
  function setup(S) {
    const p = whole(S); if (S.su && S.su !== p.setup && !p.pre) Object.assign(p, OPEN[p.setup]); else if (S.pl !== undefined && S.pl !== p.place && PLACE[p.place] && !p.pre) p.lat = PLACE[p.place].lat; if (p.pre && p.lean === 0 && p.date === 2 && ENTER[p.setup].date) p.date = ENTER[p.setup].date; if (p.lat === BASE0.lat && PLACE[p.place]) p.lat = PLACE[p.place].lat; S.su = p.setup; S.pl = p.place; p.date = mod(Math.round(p.date), 365); p.pre = 0;
    S._places = null; S.t = 0; S.ta = 0; S.d = p.date; S.adv = 0; S.hr = 0; S.trails = []; S.goal0 = null; S.found = false; S.told = false; S.q0 = Object.assign({}, p); S.snap = null; S.spinA = 0; S.rec = [];
    if (!S.cam && L.Camera) { S.cam = L.Camera({ theta: 0, phi: .4, dist: 5, target: [0, 0, 0], fov: .62 }); S.camSu = null; S.wasIn = false; S.skyK = null; }
    if (S.cam && S.camSu !== p.setup) { S.camSu = p.setup; S.wasIn = false; S.skyK = null; S.cam._fit = null; S.cam.target = [0, 0, 0]; S.cam.fov = .62; S.cam.minDist = .05; S.cam.maxDist = 60; S.cam.dist = 5; }   // each experiment has its own view
    if (S.cam && S.camFor !== p.setup) { S.camFor = p.setup; S.cam._fit = null; S.cam.minDist = .3; S.cam.maxDist = 30; }
  }
  const YEARS = 24;                                                                    // seconds for a year
  function step(S, dt) {
    const p = whole(S); S.ta += dt; if (!S.told) { if (PRED0[p.setup].done(S)) S.told = true; else S.q0 = Object.assign({}, p); }
    if (S.pl !== p.place) { S.pl = p.place; if (PLACE[p.place]) p.lat = PLACE[p.place].lat; }
    if (p.setup === 'tilt') { if (Math.abs(wrap((p.date - S.d) / 365 * 360)) > 1.6) S.d = p.date; if (p.run && S.adv < 366) { const k = 365 / YEARS * dt; S.d = mod(S.d + k, 365); S.adv += k; p.date = Math.floor(S.d); } S.spinA += dt * 1.1; }
    if (p.setup === 'angle' && p.dayrun) { const L0 = lightOf(p).light, a = 12 - L0 / 2 - .4, b = 12 + L0 / 2 + .4; if (S.hr === 0) { S.hr = Math.max(0, a); } S.hr = Math.min(Math.min(24, b), S.hr + dt * Math.max(1, (b - a) / 14)); p.hour = Math.round(S.hr * 50) / 50; } else if (p.setup === 'angle') S.hr = 0;
    if (p.setup === 'hemispheres') { if (S.hk !== p.date + '|' + p.south.toFixed(1)) { S.hk = p.date + '|' + p.south.toFixed(1); if (S.hr >= 24) S.hr = 24; } S.hr = p.spin ? S.hr + dt * 3 : S.hr; if (p.lock) p.south = -Math.min(60, Math.abs(p.lat)); }
    if (p.setup === 'solstice') { const k = p.date + '|' + p.lat.toFixed(1); if (S.tk !== k) { if (S.cur) S.trails.push(Object.assign({}, S.cur, { n: Math.floor(S.hr) })); if (S.cur && Math.abs(S.cur.lat - p.lat) > .3) S.trails = []; if (S.trails.length > 7) S.trails.shift(); S.trails = S.trails.filter(q => q.date !== p.date); S.tk = k; S.cur = trailOf(p.lat, p.date); S.hr = S.ta < .1 ? 0 : S.quick ? 24 : 0; } { const up = S.cur ? sunAt(p.lat, S.cur.dec, S.hr).h > -4 : true; S.hr = Math.min(24, S.hr + dt * (up ? 1.7 : 7)); } }
    if (p.setup === 'model') { S.hr = p.lamp ? Math.min(24, S.hr + dt * 3.4) : 0; S.spinA += p.lamp ? dt * 3.4 / 24 * TAU : 0; }
  }
  /* after the verdict, one thing to find with your own hands; the lab checks it with the same model. got: found already */
  const SAME = .5, sameLight = (a, b) => Math.abs(a - b) < SAME;                       // within half an hour
  const GOAL = {
    tilt: { done: S => S.adv >= 365, got: p => { const a = gapOf(p, 'chicago'), b = gapOf(p, 'sydney'); return a.warm === b.warm && a.range > 8 && b.range > 8; }, find: 'find an Earth where Chicago and Sydney are hot in the same month', short: 'make both cities hot in the same month', yes: 'found: now distance makes the seasons, for everyone at once. The real Earth never does this', yesS: 'found: seasons by distance come to all at once' },
    angle: { done: S => S.ta > 4.2, got: p => { const q = lightOf(p); return q.h > 0 && q.area > 10; }, find: 'find a place and a day where this 1 m² of light covers more than 10 m²', short: 'find where 1 m² of light covers over 10 m²', yes: 'found: the Sun is so low that each square metre of ground gets under a tenth of the light', yesS: 'found: each m² of ground gets under a tenth' },
    hemispheres: { done: S => S.hr >= 24, got: p => Math.min(Math.abs(p.lat), Math.abs(p.south)) > 15 && sameLight(pinOf(p, p.lat).light, pinOf(p, p.south).light), find: 'keep the pins away from the equator and find a day when both get the same light', short: 'away from the equator, find a day of equal light', yes: 'found: neither half leans toward the Sun just now. It happens twice a year', yesS: 'found: neither half leans toward the Sun now' },
    solstice: { done: S => S.hr >= 12, got: p => trailOf(p.lat, p.date).noon > 88, find: 'keep the day and change the latitude: where is the noon Sun straight overhead?', short: 'at what latitude is the Sun straight overhead?', yes: 'found: straight overhead. Only places between 23.4° N and 23.4° S ever have it', yesS: 'found: only between 23.4° N and 23.4° S' } };
  /* the line under the heading: what it always said, then the task, then that it is done. A set-up that starts solved has no task */
  function goalLine(S, usual, nar) { const G0 = GOAL[S.p.setup]; if (!G0 || S.ta < .01) return usual; if (S.goal0 == null) S.goal0 = G0.got(S.p); if (!G0.done(S)) return usual; const ok = G0.got(S.p); if (!ok) S.goal0 = false; if (ok || S.goal0) S.found = true; return S.goal0 ? usual : ok ? '✓ ' + (nar ? G0.yesS : G0.yes) : 'Now ' + (nar ? G0.short : G0.find); }
  const waiting = S => S.ta < .01 && !window.__NO_ASK;                                 // the guess is still open: nothing on the stage may tell
  const openU = S => ease((S.ta - 1.2) / 2.4);                                        // the hoop's shutter

  /* ============================================================
     THE STAGE
     ============================================================ */
  const kit = () => window.KITMS, X3 = () => window.A3_8E, U = () => window.A3_8E.ui, UP = [PI / 2, 0, 0], NAR = g => g.w < 740, MID = g => g.w >= 480 && g.w < 740, STK = g => g.w < 480,
    /* on a small laptop the two pictures stand side by side; on a phone, one above the other */
    halves = (g, f, fn) => { if (!MID(g)) return window.A3_8E.ui.split(g, f, fn); const w = Math.round(g.w * Math.min(.57, f || .57)); return { a: { x: 0, y: 0, w, h: g.h }, b: { x: w + 5, y: window.KITMS.HDR + 4, w: g.w - w - 12, h: g.h - window.KITMS.HDR - 38 } }; },
    noteAt = (g, r) => MID(g) ? { x: r.x, w: r.w } : r, G3 = () => window.GL3;
  const KM = 1 / 75, SCL = { e: .21 };                                                  // 1 unit = 75 million km

  /* ---------- 1 ---------- */
  /* land and sea by latitude: snow, green and sea ice from the model's temperatures of the day */
  function climRow(cl, d, out) { for (let i = 0; i < 64; i++) { const la = -90 + (i + .5) * 180 / 64, T = M.landTemp(cl, la, mod(d, 365)), W = M.seaTemp(cl, la, mod(d, 365)); out[i * 4] = 255 * M.snowShare(T); out[i * 4 + 1] = 255 * M.greenShare(T); out[i * 4 + 2] = 255 * clamp((-1.2 - W) / 1.6, 0, 1); out[i * 4 + 3] = 255; } }
  const poleV = o => M.pole(o), leanRot = p => -p.lean * RAD;
  const YLINE = {}, yearLine = (p, c) => { const k = [p.lean, p.stretch, p.peri, c].join(); if (YLINE[k]) return YLINE[k]; const ks = Object.keys(YLINE); if (ks.length > 40) delete YLINE[ks[0]]; return (YLINE[k] = Array.from({ length: 53 }, (_, i) => temp(p, c, mod(p0 + i * 7, 365)))); }, p0 = 0;
  function yearCard(S, g, x, y, w, h, a, b2) {
    const c = g.ctx, p = S.p, sm = h < 74, X = d => x + 26 + d / 365 * (w - 34), A1 = yearLine(p, a), B1 = yearLine(p, b2), R1 = yearLine(Object.assign({}, p, REAL), a), all = A1.concat(B1, R1), lo = Math.min(...all) - 2, hi = Math.min(60, Math.max(...all)) + 2, Y = t => y + h - (sm ? 12 : 15) - (clamp(t, lo, hi) - lo) / (hi - lo) * (h - (sm ? 22 : 32));
    c.save(); c.fillStyle = '#0A1512'; c.strokeStyle = '#39465A'; c.lineWidth = 2; c.beginPath(); c.roundRect(x, y, w, h, 5); c.fill(); c.stroke(); c.textBaseline = 'middle'; c.font = '600 ' + (sm ? 8.5 : 10) + 'px "IBM Plex Sans",sans-serif'; c.fillStyle = '#9FB2C8'; c.textAlign = 'right'; [Math.ceil((lo + 2) / 10) * 10, Math.floor((hi - 2) / 10) * 10].forEach((t, i, q) => { if (!i || q[1] !== q[0]) c.fillText(mn(t, 0) + '°', x + 23, Y(t)); }); c.textAlign = 'center'; ['J', 'A', 'J', 'O'].forEach((m, i) => c.fillText(m, X([15, 105, 196, 288][i]), y + h - (sm ? 6 : 7)));
    const line = (Q, col, wd, on, dash) => { c.strokeStyle = col; c.lineWidth = wd; c.setLineDash(dash || []); c.beginPath(); let pen = false; Q.forEach((t, i) => { const d = Math.min(365, i * 7); if (!on(d)) { pen = false; return; } c[pen ? 'lineTo' : 'moveTo'](X(d), Y(t)); pen = true; }); c.stroke(); c.setLineDash([]); }, seen = d => S.adv >= 365 || mod(d - (S.d - S.adv), 365) <= S.adv;
    line(R1, 'rgba(159,178,200,.75)', 1.2, () => true, [3, 3]); line(A1, '#FF7A6B', 2.2, seen); line(B1, '#FFB45E', 2.2, seen); [[A1, '#FF7A6B'], [B1, '#FFB45E']].forEach(([Q, col]) => { const f = S.d / 7, i = Math.min(51, Math.floor(f)); c.fillStyle = col; c.beginPath(); c.arc(X(S.d), Y(lerp(Q[i], Q[i + 1], f - i)), sm ? 2.6 : 3.4, 0, TAU); c.fill(); });
    c.textAlign = 'left'; c.font = '700 ' + (sm ? 8 : 10) + 'px "IBM Plex Sans",sans-serif'; let tx = x + (sm ? 27 : 28); [[TOWN[a], '#FF9B95'], [TOWN[b2], '#FFC98A'], [sm ? 'today' : TOWN[a] + ' today', '#9FB2C8']].forEach(([t, col]) => { c.fillStyle = col; c.fillText(t, tx, y + (sm ? 7 : 9)); tx += c.measureText(t).width + (sm ? 6 : 10); }); c.restore();
  }
  function drawTilt(S, g) {
    const p = S.p, G = G3(), K0 = kit(), u = U(), R = halves(g), nar = NAR(g), nl = STK(g), o = optOf(p), cl = clim(p), P = M.earthPos(S.d, o), pos = [P.x * KM, P.y * KM, 0], c2 = p.city === 'sydney' ? 'chicago' : 'sydney';
    const sc = u.scene(S, 'path', K => {
      const X = X3(); X.space(K, { r: 40 }); const e = X.earth(K, { r: SCL.e, climate: 1, clouds: null, seg: 96 }), sun = X.sunBall(K, { r: .095 }), path = K.track(241, '#8FA6D6'), tape = K.track(2, '#8FE8C0'), ax = K.track(2, '#FFE08A'), T = K.T, ticks = Array.from({ length: 12 }, () => K.track(2, '#6F86B8')), dots = K.swarm(12, .014, new T.MeshBasicMaterial({ color: '#B9C8EA', toneMapped: false }), { seg: 10 }); e.u.amb.value = .05; let pk = '', dk = -99;
      return s => { const q = s.p, oo = optOf(q), E = M.earthPos(s.d, oo), a = [E.x * KM, E.y * KM, 0], n = poleV(oo), k = q.lean + '|' + q.stretch + '|' + q.peri; e.position.set(a[0], a[1], 0); e.rotation.set(leanRot(q), 0, 0); e.ball.rotation.z = s.spinA; e.sun([0, 0, 0], .0093); tape.set([[0, 0, 0], a]); ax.set([mix3(a, n, -.36), mix3(a, n, .62)]);
        if (k !== pk) { pk = k; path.set((() => { const f = M.pathPoints(oo, 240), a = []; for (let i = 0; i <= 240; i++) a.push([f[(i % 240) * 2] * KM, f[(i % 240) * 2 + 1] * KM, 0]); return a; })()); for (let i = 0; i < 12; i++) { const w = M.earthPos(M.dayOf(i + 1, 1), oo), b = [w.x * KM, w.y * KM, 0]; ticks[i].set([mix3(b, n, -.10), mix3(b, n, .16)]); dots.at(i, b[0], b[1], 0); } dots.done(12); dk = -99; }
        if (Math.abs(wrap((s.d - dk) / 365 * 360)) > .8) { dk = s.d; climRow(clim(q), s.d, e.clim.data); e.clim.tex.needsUpdate = true; } };
    }, { env: .06, radius: 2.6, frame: nl ? [[-1.6, -1.75, -.1], [1.6, 1.75, .2]] : ((a, b, z) => [[-1.65, -a, z[0]], [1.65, b, z[1]]])(p.peri === 'jul' ? 1.72 : 2.1, p.peri === 'jul' ? 2.1 : 1.72, nar ? [-.1, .2] : [-.35, .45]), view: { theta: .0, phi: .56 }, id: 'tilt' + (nl ? '' : p.peri) });
    G.draw(g, S, sc, { rect: R.a, bg: '#05070D' }); const main = S._gl3, nt = u.note(g, nar ? 'Distances to scale. Earth and Sun drawn far too big.' : 'Distances to one scale. Earth drawn 2,500 times too big, the Sun 10 times.', noteAt(g, R.a)), mk = marksOf(p), far = M.earthPos(mk.far, o), nea = M.earthPos(mk.near, o), fp = [far.x * KM, far.y * KM, 0], np = [nea.x * KM, nea.y * KM, 0];
    G.handle(g, S, pos, 'date', { r: 15 }); G.handle(g, S, mix3(fp, unit(fp), .0), 'stretch', { r: 10 });
    G.labels(g, S, [{ at: [pos[0] / 2, pos[1] / 2, 0], text: f1(P.km) + ' million km', side: 't', colour: '#8FE8C0' }, { at: mix3(pos, poleV(o), .62), text: nar ? 'North Star' : 'to the North Star', side: 't', colour: '#FFE08A' }, mk.flat || waiting(S) || isReal(p) && !S.told ? null : { at: np, text: nar ? 'nearest' : 'nearest, ' + dstr(mk.near), side: 'b' }, waiting(S) || isReal(p) && !S.told ? null : { at: fp, text: mk.flat ? 'always the same distance' : nar ? 'farthest' : 'farthest, ' + dstr(mk.far), side: 'b', r: 8 }, { at: pos, text: dstr(S.d), side: 'b', r: 14 }], { rect: R.a, avoid: [u.head(g), nt] });
    /* riding beside the Earth */
    const b = R.b, lh = nl ? 38 : nar ? 42 : 50, cw = nl ? Math.round(b.w * .40) : 0, vw = { x: b.x, y: b.y, w: b.w - (nl ? cw + 5 : 0), h: nl ? b.h : b.h - (lh + 6) - ((nar ? 92 : 124) + 6) }, cm = u.cam(S, 'ride', { theta: 0, phi: .10, dist: 4.6, fov: .62, target: [0, 0, .12] });
    const cs = u.scene(S, 'close', K => { const X = X3(); X.space(K, { r: 30, k: .5 }); const e = X.earth(K, { r: 1, climate: 1, clouds: 'clouds', cloudK: .28 }), ax = K.group({ in: e }), pins = ['chicago', 'sydney'].map((c, i) => { const m = K.sphere(.035, 'gloss', { in: e.ball, at: onE(M.CITY[c].lat, M.CITY[c].lon, 1.02), seg: 20, m: { color: i ? '#FFB45E' : '#FF5E57', emissive: i ? '#FFB45E' : '#FF5E57', emissiveIntensity: .8 } }); return m; }), arr = K.arrow('#FFD37A', .02); K.rod([0, 0, -1.28], [0, 0, 1.32], .012, 'brass', { in: ax }); K.sphere(.03, 'brass', { in: ax, at: [0, 0, 1.34] }); const eq = K.track(97, '#E8EEF8', { in: e }); eq.set(Array.from({ length: 97 }, (_, i) => [Math.cos(i / 48 * PI) * 1.004, Math.sin(i / 48 * PI) * 1.004, 0])); eq.material.opacity = .4; e.u.amb.value = .05; let dk = -99, pk = '';
      return s => { const q = s.p, oo = optOf(q), E = M.earthPos(s.d, oo), v = unit([-E.x, -E.y, 0]), k = q.lean + '|' + q.stretch + '|' + q.peri; e.rotation.set(leanRot(q), 0, 0); e.ball.rotation.z = s.spinA; e.sun(v.map(w => w * 23455 * E.km / 149.6), 109); arr.set(v.map(w => w * 1.75), v.map(w => w * 1.32)); if (k !== pk || Math.abs(wrap((s.d - dk) / 365 * 360)) > .8) { pk = k; dk = s.d; climRow(clim(q), s.d, e.clim.data); e.clim.tex.needsUpdate = true; } }; }, { env: .06, radius: 2 });
    u.window(S, g, cs, vw, cm); const tip = [0, Math.sin(p.lean * RAD) * 1.34, Math.cos(p.lean * RAD) * 1.34]; G.handle(g, S, tip, 'lean', { cam: cm, r: nar ? 11 : 13 }); u.frame(g, vw, nar ? 'Beside the Earth' : 'Riding beside the Earth'); { const q = G.at(S, tip, cm), c = g.ctx; c.save(); c.font = '700 ' + (nar ? 11 : 13) + 'px "IBM Plex Sans",sans-serif'; c.fillStyle = '#FFE08A'; c.textAlign = q.x > vw.x + vw.w * .6 ? 'right' : 'left'; c.textBaseline = 'middle'; c.fillText(f1(p.lean) + '°', q.x + (c.textAlign === 'right' ? -18 : 18), q.y); c.restore(); }
    const T1 = temp(p, p.city, S.d), T2 = temp(p, c2, S.d), col = t => t > 18 ? '#FFB27A' : t < 3 ? '#8FD0FF' : null, LC = (i, a, v, c) => { if (nl) u.lcd(g, b.x + b.w - cw, b.y + i * 28, cw, 25, a, v, c); else { const W = (b.w - 6) / 2; u.lcd(g, i ? b.x + W + 6 : b.x, vw.y + vw.h + 6, W, lh, a, v, c); } }; LC(0, TOWN[p.city].toUpperCase(), tempSay(T1), col(T1)); LC(1, TOWN[c2].toUpperCase(), tempSay(T2), col(T2)); if (nl) yearCard(S, g, b.x + b.w - cw, b.y + 57, cw, b.h - 57, p.city, c2); else yearCard(S, g, b.x, vw.y + vw.h + lh + 12, b.w, nar ? 92 : 124, p.city, c2);
    const gp = gapOf(p, p.city), dn = S.adv >= 365; K0.header(g, dn ? TOWN[p.city] + ' over the year: warmest ' + tempSay(Math.max(...M.cityMonths(cl, p.city))) + ' in ' + MONTH[gp.warm - 1] + ', coldest ' + tempSay(Math.min(...M.cityMonths(cl, p.city))) : dlong(S.d) + ': ' + TOWN[p.city] + ' is at ' + tempSay(T1) + ', the Sun ' + f1(P.km) + ' million km away', goalLine(S, g.w < 480 ? 'Pull a ring: the lean, or the path’s shape' : 'One lever at a time: the gold ring on the pole sets the lean, the ring on the path stretches it', nar));
  }
  const onE = (la, lo, r) => { const a = la * RAD, b = lo * RAD; return [Math.cos(a) * Math.cos(b) * r, Math.cos(a) * Math.sin(b) * r, Math.sin(a) * r]; };

  /* ---------- 2 · on the playground: +x is north, +y is west; the student looks west ---------- */
  const toW = v => [-v[2], -v[0], v[1]];                                               // [east, up, south] → the stage's axes
  function patchQuad(cor, s) { return cor.map(c => { const t = c[2] / Math.max(s[2], 1e-4); return [c[0] - s[0] * t, c[1] - s[1] * t, 0]; }); }
  function outdoors(K, X, o) { const hv = X.heaven(K, { r: 190 }), st = X.starField(K, { r: 185, k: .9 }), fl = K.group(); fl.scale.setScalar(10); X.field(K, Object.assign({ in: fl, low: true }, o)); const sd = X.eclipseSun(K, { r: Math.tan(.2665 * 5 * RAD) * 160 }); sd.set({ off: [9, 9], k: 1, cover: 0 }); return (h, az, eye) => { hv.sun(h, az, 0, 0); const d = X.daylight(K, { el: h, az }, null, 0, 0); st.bright(clamp((-h - 5) / 8, 0, 1) * .9); sd.visible = h > -1.5; if (sd.visible) { const v = X.dir(h, az); sd.position.set(v[0] * 160, v[1] * 160, v[2] * 160); sd.up.set(0, 0, 1); sd.lookAt(eye[0], eye[1], eye[2]); sd.set({ off: [9, 9], k: 1, cover: 0, low: clamp(1 - h / 14, 0, 1) }); } return d; }; }
  function drawAngle(S, g) {
    const p = S.p, G = G3(), K0 = kit(), u = U(), nar = NAR(g), Q = lightOf(p, p.hour), fromN = p.lat < Q.dec, up = Q.h > 0, op = up ? openU(S) : 0, s = toW(Q.v), sg = fromN ? -1 : 1, J = lightOf(Object.assign({}, p, { date: p.lat < 0 ? D.dec : D.jun }), 12), got = M.energy(p.lat, Q.dec, Q.r, p.hour, !!p.air, 0);
    const ice = Math.abs(p.lat) > 66, sc = u.scene(S, 'yard' + sg + ice, K => {
      const X = X3(), sky = outdoors(K, X, ice ? { school: false, trees: [], land: 'ice', posts: false } : { school: [1.2 * sg, 5.4, 0] }); X.playground(K, { w: 18, d: 7 }); const hp = X.hoop(K, { at: [0, 0, 0] }), sh = X.shaft(K), pa = X.patch(K, '#FFE9A8', .62), ch = X.outline(K, '#F4F6FA', .035), cl = X.lightColumn(K, { at: [-1.55 * sg, .9, 0], max: 14, h: 2.1 }), shut = K.box([1.02, 1.02, .012], 'gloss', { in: hp.H, bevel: .004, m: { color: '#3B4048' } }), sen = K.group(), T = K.T; K.cyl(.05, .018, 'plastic', { in: sen, m: { color: '#22262E' } }); K.sphere(.034, 'ceramic', { in: sen, at: [0, 0, .016] }).scale.z = .6;
      const mt = K.group({ at: [sg > 0 ? -.55 : .55, -1.55, 0] }); K.box([.62, .36, .03], 'wood', { in: mt, at: [0, 0, .42] }); [[-.26, -.13], [.26, -.13], [.26, .13], [-.26, .13]].forEach(q => K.cyl(.014, .41, 'steel', { in: mt, at: [q[0], q[1], 0] })); const me = K.meter('LIGHT ON FLAT GROUND', { in: mt, at: [0, 0, .435], w: .56, h: .34 }); let cb = null, ck = ''; K.cyl(.03, 3.4, 'gloss', { at: [2.9 * sg, 2.4, 0], m: { color: '#F2F0EA' } }); K.sphere(.05, 'gold', { at: [2.9 * sg, 2.4, 3.42] }); const fg = K.box([.62, .008, .36], 'matt', { at: [(2.9 + .33) * sg, 2.4, 3.16], bevel: 0, m: { color: '#2F6FB4', side: T.DoubleSide } });
      const wall = K.box([9, .22, .55], 'stone', { at: [0, 3.35, .27], m: { color: '#C9B9A2' } }); K.box([9.1, .28, .06], 'stone', { at: [0, 3.35, .57], m: { color: '#DDD0BC' } });
      return s1 => { const q = s1.p, w = lightOf(q, q.hour), v = toW(w.v), on = w.h > 0 ? openU(s1) : 0; sky(w.h, w.az + 90, s1.cam.eye); hp.aim(w.h > -3 ? v : [sg * -.9, 0, .2]); shut.position.x = -1.05 * on * 0; shut.visible = on < .985; shut.scale.x = Math.max(.01, 1 - on); shut.position.x = .51 * on;
        const C = hp.corners(), B = patchQuad(C, v), lx = i => { const k = on, a = C[0], b = C[1]; return [0, 1, 2].map(n => lerp(a[n], b[n], 0)); }; sh.visible = on > .02; pa.visible = on > .02; if (sh.visible) { const cut = (i, j) => [0, 1, 2].map(n => lerp(C[i][n], C[j][n], on)), CC2 = [C[0], cut(0, 1), cut(3, 2), C[3]], BB = patchQuad(CC2, v); sh.set(CC2, BB); pa.set(BB); const m = [(BB[0][0] + BB[2][0]) / 2, (BB[0][1] + BB[2][1]) / 2]; sen.position.set(clamp(m[0], -8, 8), m[1], .006); }
        const J1 = lightOf(Object.assign({}, q, { date: q.lat < 0 ? D.dec : D.jun }), 12), vj = toW(J1.v), diff = Math.abs(q.date - (q.lat < 0 ? D.dec : D.jun)) > 2; if (q.chalk && J1.h > 4 && diff && !waiting(s1)) { const keep = hp.H.quaternion.clone(); hp.aim(vj); ch.set(patchQuad(hp.corners(), vj)); hp.H.quaternion.copy(keep); hp.aim(w.h > -3 ? v : [sg * -.9, 0, .2]); ch.show(true); } else ch.show(false);
        me.show(on > .9 || w.h <= 0 ? f0(w.flat) : '--', 'W/m²', '#8FE8C0'); cl.fill(on > .5 || w.h <= 0 || q.dayrun ? M.energy(q.lat, w.dec, w.r, q.hour, !!q.air, 0) : 0); s1._col = cl.top; };
    }, { radius: 4.4, env: .4, frame: nar ? (sg > 0 ? [[-1.9, -1.4, 0], [3.6, 1.0, 2.0]] : [[-3.6, -1.4, 0], [1.9, 1.0, 2.0]]) : (sg > 0 ? [[-2.5, -1.7, 0], [4.6, 1.2, 2.35]] : [[-4.6, -1.7, 0], [2.5, 1.2, 2.35]]), view: { theta: -PI / 2, phi: .20 }, id: 'yard' + sg });
    S.cam.minDist = 3; S.cam.maxDist = 70; if (S.cam.fov !== .62 && S.wasIn) S.cam.fov = .62;
    /* a long patch: the camera steps back until all of it is on the picture, and comes home when it is short again */
    { const id = 'yard' + sg + g.w, far = up && op > .3 ? Math.min(34, Math.abs(s[0]) / Math.max(s[2], .03) * 2.05) : 0, k = Math.max(1, (far + 2.6) / (nar ? 4.6 : 6.2)); if (S.yId !== id) { S.yId = id; S.yB = null; } if (S.yB && Math.abs(S.cam.dist - S.yL) < 1e-6 * S.yL) { S.yK = lerp(S.yK, k, window.__FX && window.__FX.pin ? 1 : Math.min(1, (g.dt || .016) * 2.5)); S.cam.dist = S.yL = S.yB.d * S.yK; if (Math.abs(S.cam.phi - S.yP) < 1e-6) S.cam.phi = S.yP = S.yB.p + .26 * clamp((S.yK - 1) / 3, 0, 1); S.cam.target = [S.yB.t[0] + sg * (S.yK - 1) * 1.9, S.yB.t[1], S.yB.t[2]]; } else if (S.yB) S.yL = -1; }
    G.draw(g, S, sc, { bg: '#0A0E18' }); if (!S.yB && S.cam._fit) { S.yB = { d: S.cam.dist, t: S.cam.target.slice(), p: S.cam.phi }; S.yL = S.cam.dist; S.yK = 1; S.yP = S.cam.phi; } const nt = u.note(g, p.air ? 'Everything here is life-size.' : 'Life-size. The light is as it is above the air.'), cm = [clamp(-s[0] / Math.max(s[2], .02) * 1.55, -30, 30), -s[1] / Math.max(s[2], .02) * 1.55, 0], show = up && op > .9;
    /* the lean of the Earth and the town's place, seen from the side */
    const gr = nar ? 40 : 62, gx = g.w - gr - 14, gy = K0.HDR + gr + (nar ? 26 : 12); { const c = g.ctx, cg = u.cam(S, 'mini', { theta: -PI / 2, phi: 0, dist: 3.9, fov: .62, target: [0, 0, 0] }), ms = u.scene(S, 'mini', K => { const X = X3(), e = X.earth(K, { r: 1, clouds: null, seg: 96 }), n = K.sphere(.07, 'glow', { m: { color: '#FF5E57' } }), ax = K.track(2, '#FFE08A'); return s1 => { const q = s1.p, w = lightOf(q), n0 = [Math.sin(w.dec * RAD) * -1, 0, Math.cos(w.dec * RAD)]; const a = Math.atan2(-Math.sin(w.dec * RAD), Math.cos(w.dec * RAD)); e.rotation.set(0, a, 0); e.sun([-23455, 0, 0], 109); e.ball.rotation.z = -PLACE.la.lon * RAD + PI; ax.set([n0.map(z => z * -1.3), n0.map(z => z * 1.3)]); const la = q.lat * RAD, noon = [-Math.cos(w.dec * RAD), 0, -Math.sin(w.dec * RAD)], m = noon.map((z, i) => z * Math.cos(la) + n0[i] * Math.sin(la)); n.position.set(m[0] * 1.02, -.12, m[2] * 1.02); }; }, { env: .05, radius: 2 }); c.save(); c.beginPath(); c.arc(gx, gy, gr, 0, TAU); c.fillStyle = '#05070D'; c.fill(); c.clip(); const mm = S._gl3; G.draw(g, S, ms, { rect: { x: gx - gr, y: gy - gr, w: 2 * gr, h: 2 * gr }, cam: cg, bg: '#05070D' }); S._gl3 = mm; c.restore(); c.save(); c.strokeStyle = '#B9C6E2'; c.lineWidth = 2; c.beginPath(); c.arc(gx, gy, gr, 0, TAU); c.stroke(); c.font = '600 11px "IBM Plex Sans",sans-serif'; c.fillStyle = '#DCE6FA'; c.textAlign = 'center'; if (!nar) c.fillText('the Sun is on the left', gx, gy + gr + 14); c.restore(); }
    G.labels(g, S, [show ? { at: [cm[0], cm[1], .02], text: Q.area > 20 ? 'about ' + f0(Q.area) + ' m²' : f2(Q.area) + ' m² of ground', side: 'b', colour: '#FFE08A', r: 10 } : null, { at: [0, 0, 2.05], text: 'hoop: exactly 1 m²', side: 't' }, show && p.chalk && J.h > 4 && Math.abs(p.date - (p.lat < 0 ? D.dec : D.jun)) > 2 ? { at: [-toW(J.v)[0] / toW(J.v)[2] * 1.55 - .3 * sg, .45, .02], text: nar ? 'chalk: ' + (p.lat < 0 ? '21 Dec' : '21 June') : 'chalk, ' + (p.lat < 0 ? '21 Dec: ' : '21 June: ') + f2(J.area) + ' m²', side: 't' } : null, { at: [-1.55 * sg, .9, 2.3], text: 'light caught today: ' + f1(got), sub: nar ? null : 'in heater-hours', side: sg > 0 ? 'l' : 'r' }], { avoid: [u.head(g), nt, { x: gx - gr - 4, y: gy - gr - 4, w: 2 * gr + 8, h: 2 * gr + 24 }] });
    if (up && !p.dayrun && !waiting(S) && op > .9) { const at = [0, 0, 2.02]; G.handle(g, S, at, 'hoop', { r: nar ? 11 : 14 }); }
    K0.header(g, waiting(S) ? 'Noon, ' + dlong(p.date) + ': the hoop’s shutter is closed' : !up ? dlong(p.date) + ', ' + short(p) + ': the Sun is below the ground, no light at all' : op < .9 ? dlong(p.date) + ', ' + clock(p.hour) + ' by the Sun: the hoop’s shutter is opening' : p.dayrun ? clock(p.hour) + ': ' + f1(got) + ' heater-hours of light caught so far on one square metre' : 'The Sun stands ' + f0(Q.h) + '° high: 1 m² of light covers ' + (Q.area > 20 ? 'about ' + f0(Q.area) : f2(Q.area)) + ' m² of ground', goalLine(S, short(p) + ', ' + dlong(p.date) + (waiting(S) && !up ? '' : ' · ' + hmin(Q.light) + ' of daylight') + (S.told ? ' · the same light, spread over more ground' : ''), nar));
  }

  /* ---------- 3 · two pins ---------- */
  /* the Sun stays at the left; the axis turns against it through the year */
  function leanFrame(date) { const E = M.earthPos(date + .5, {}), a = PI - Math.atan2(-E.y, -E.x), n = poleV({}), P = [n[0] * Math.cos(a) - n[1] * Math.sin(a), n[0] * Math.sin(a) + n[1] * Math.cos(a), n[2]], s = [-1, 0, 0], m = unit(mix3(s, P, -dot(s, P))), e = cross(P, m); return { P, m, e }; }
  const spotAt = (F, lat, hour, r) => { const H = (hour - 12) * 15 * RAD, a = lat * RAD; return [0, 1, 2].map(i => (Math.cos(a) * (Math.cos(H) * F.m[i] + Math.sin(H) * F.e[i]) + Math.sin(a) * F.P[i]) * r); };
  const HOURN = S => mod(6 + S.hr, 24), HOURS = S => mod(HOURN(S) + (PLACE.sydney.lon - PLACE.la.lon) / 15, 24);   // sun time at the two pins
  function drawPins(S, g) {
    const p = S.p, G = G3(), K0 = kit(), u = U(), nar = NAR(g), nl = STK(g), R = halves(g, .56, .50), F = leanFrame(p.date), A = pinOf(p, p.lat), B = pinOf(p, p.south), done = S.hr >= 24;
    const sc = u.scene(S, 'pins', K => { const X = X3(), T = K.T; X.space(K, { r: 30, k: .7 }); const e = X.earth(K, { r: 1, cloudK: .35 }), ax = K.track(2, '#FFE08A'), arr = [-.6, 0, .6].map(() => K.arrow('#FFD37A', .012)), tk = [0, 1].map(() => [K.track(121, '#FFE9A8'), K.track(121, '#5C6E93')]), pn = ['#FF5E57', '#FFB45E'].map(c => K.sphere(.035, 'gloss', { seg: 20, m: { color: c, emissive: c, emissiveIntensity: .8 } })); e.u.amb.value = .03; arr.forEach((a, i) => a.set([-1.95, 0, (i - 1) * .6], [-1.45, 0, (i - 1) * .6]));
      return s => { const q = s.p, f = leanFrame(q.date), sn = M.sun(M.noonAt(q.date, 0), {}).dec, h = HOURN(s), a = f.m, x0 = spotAt(f, 0, h - PLACE.la.lon / 15, 1), y0 = cross(f.P, x0); e.ball.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(...x0), new T.Vector3(...y0), new T.Vector3(...f.P))); e.sun([-23455, 0, 0], 109); ax.set([f.P.map(v => v * -1.3), f.P.map(v => v * 1.32)]);
        [q.lat, q.south].forEach((la, i) => { const w = M.dayLength(la, sn) / 2, L1 = [], N1 = []; for (let j = 0; j <= 120; j++) { L1.push(spotAt(f, la, 12 - w + 2 * w * j / 120, 1.006)); N1.push(spotAt(f, la, 12 + w + (24 - 2 * w) * j / 120, 1.006)); } tk[i][0].set(L1); tk[i][1].set(N1); tk[i][0].visible = w > .02; tk[i][1].visible = w < 11.98; const b = spotAt(f, la, i ? HOURS(s) : h, 1.02); pn[i].position.set(b[0], b[1], b[2]); }); }; },
      { env: .05, radius: 2, frame: nl ? [[-.66, -.6, -.68], [.66, .6, 1.14]] : nar ? [[-1.35, -1, -1.2], [1.15, 1, 1.25]] : [[-1.95, -1, -1.25], [1.25, 1, 1.32]], view: p.from === 'sun' ? { theta: PI, phi: .02 } : { theta: -PI / 2, phi: .04 }, id: 'pins' + p.from });
    S.cam.minDist = 1.6; S.cam.maxDist = 14; G.draw(g, S, sc, { rect: R.a, bg: '#05070D' }); const nt = u.note(g, nar ? 'Earth and pins to scale. The Sun is far off.' : 'Earth and pins to scale. The Sun is 147 million km off to the left.', noteAt(g, R.a)), pa = spotAt(F, p.lat, HOURN(S), 1.03), pb = spotAt(F, p.south, HOURS(S), 1.03), hold = (la, k) => p.from === 'sun' ? spotAt(F, la, 12, 1.03) : [0, 1, 2].map(i => F.P[i] * Math.sin(la * RAD) * 1.03 + (Math.cos(la * RAD) * 1.03) * unit(cross(F.P, [0, 1, 0]))[i] * k); const ha = hold(p.lat, 1), hb = hold(p.south, 1); S._hold = [ha, hb];
    G.handle(g, S, ha, 'north', { r: 12 }); G.handle(g, S, hb, 'south', { r: 12 }); G.labels(g, S, [{ at: ha, text: Math.abs(p.lat - 34.05) < .3 ? 'Los Angeles, ' + latName(p.lat) : latName(p.lat), side: 'r', r: 8, colour: '#FF9B95' }, { at: hb, text: Math.abs(p.south + 33.87) < .3 ? 'Sydney, ' + latName(p.south) : latName(p.south), side: 'r', r: 8, colour: '#FFC98A' }, nar ? null : { at: [-1.7, 0, .6], text: 'sunlight', side: 't', colour: '#FFD37A' }, nl ? null : { at: F.P.map(v => v * 1.32), text: 'north pole', side: 't', colour: '#FFE08A' }], { rect: R.a, avoid: [u.head(g), nt] });
    /* the year under the Earth: a ring to pull, so that the lean is seen to pass from one pin to the other */
    if (!nl && !waiting(S)) { const c = g.ctx, x0 = 24, x1 = R.a.w - 26, y = g.h - (nar ? 46 : 54); S._yr = [x0, x1 - x0]; c.save(); c.fillStyle = 'rgba(9,13,23,.78)'; c.beginPath(); c.roundRect(x0 - 12, y - 11, x1 - x0 + 24, 25, 7); c.fill(); c.strokeStyle = '#5C6E93'; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y - 3); c.lineTo(x1, y - 3); c.stroke(); c.fillStyle = '#B4C0DC'; c.font = '600 ' + (nar ? 9 : 10.5) + 'px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; MON.forEach((m, i) => c.fillText(nar ? m[0] : m, x0 + (M.dayOf(i + 1, 15) / 364) * (x1 - x0), y + 7)); const hx = x0 + p.date / 364 * (x1 - x0); c.fillStyle = 'rgba(9,13,23,.55)'; c.strokeStyle = '#FFC94D'; c.lineWidth = 2.5; c.beginPath(); c.arc(hx, y - 3, 8, 0, TAU); c.fill(); c.stroke(); c.restore(); g.handle(hx, y - 3, 14, 'year'); }
    const b = R.b; [[A, 'north', 0, '#FF9B95'], [B, 'south', 1, '#FFC98A']].forEach(([q, nm, i, col]) => { const w = nl ? (b.w - 5) / 2 : b.w, h = nl ? b.h : (b.h - 8) / 2, x = b.x + (nl ? i * (w + 5) : 0), y = b.y + (nl ? 0 : i * (h + 8)), lh = nar ? 26 : 28, n = nl ? 2 : 1, vh = h - n * (lh + 4), cm = u.cam(S, 'stick' + i, { theta: -PI / 2, phi: .14, dist: 4.9, fov: .52, target: [0, 0, .62] }); cm.dist = nar ? 4.6 : 4.4; S._stick = { q, i };
      u.window(S, g, stickScene(S, i, q.h > 0 ? q.from : i ? 'north' : 'south'), { x, y, w, h: vh }, cm, '#0A0E18'); const known = i === 0 || done; u.frame(g, { x, y, w, h: vh }, (i ? Math.abs(p.south + 33.87) < .3 ? 'Sydney' : latName(p.south) : Math.abs(p.lat - 34.05) < .3 ? 'Los Angeles' : latName(p.lat)) + (nar ? ', noon' : ', noon, ' + dlong(p.date)), col); if (!known) { const c = g.ctx; c.save(); c.fillStyle = '#0C1220'; c.beginPath(); c.roundRect(x, y, w, vh, 8); c.fill(); c.fillStyle = '#B4C0DC'; c.font = '600 ' + (nar ? 11 : 13) + 'px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; K0.wrapText(c, 'This window opens when the Earth has turned once.', x + w / 2, y + vh * .45, w - 26, 17); c.restore(); }
      const day = i ? hmin(done ? q.light : Math.min(q.light, litSoFar(S, p.south, true))) : hmin(q.light), sh = q.h <= 0 ? 'no Sun' : q.shadow > 20 ? 'over 20 m' : f2(q.shadow) + ' m'; if (nl) { u.lcd(g, x, y + vh + 4, w, lh, 'DAY', day.replace(' min', ''), col); u.lcd(g, x, y + vh + 8 + lh, w, lh, 'SHADOW', known ? sh : '--'); } else if (nar) { const W = (w - 5) / 2; u.lcd(g, x, y + vh + 4, W, lh, 'DAY', day.replace(' min', ''), col); u.lcd(g, x + W + 5, y + vh + 4, W, lh, 'SHADOW', known ? sh : '--'); } else { const W = (w - 12) / 3; u.lcd(g, x, y + vh + 4, W * 1.14, lh, 'DAYLIGHT', day, col); u.lcd(g, x + W * 1.14 + 6, y + vh + 4, W * 1.0, lh, 'SHADOW', known ? sh : '--'); u.lcd(g, x + W * 2.14 + 12, y + vh + 4, W * .86, lh, 'AIR', known ? mn(q.T, 0) + ' °C' : '--'); } });
    K0.header(g, !done ? 'Counting the hours of light at the southern pin: ' + f1(litSoFar(S, p.south, true)) + ' h so far' : sameLight(A.light, B.light) ? dlong(p.date) + ': both pins get about ' + f0(A.light) + ' hours of light' : g.w < 480 ? dlong(p.date) + ': north ' + hmin(A.light) + ', south ' + hmin(B.light) : dlong(p.date) + ': ' + hmin(A.light) + ' of light in the north, ' + hmin(B.light) + ' in the south', goalLine(S, 'The bright part of each circle is its day, the dark part its night · drag a pin, then the date', nar));
  }
  function litSoFar(S, lat) { const p = S.p, w = M.dayLength(lat, M.sun(M.noonAt(p.date, 0), {}).dec) / 2, h0 = mod(6 + (PLACE.sydney.lon - PLACE.la.lon) / 15, 24); let n = 0; const t = Math.min(24, S.hr), st = .05; for (let a = 0; a < t; a += st) if (Math.abs(wrap((mod(h0 + a, 24) - 12) * 15)) / 15 < w) n += st; return Math.min(n, 2 * w); }
  /* one metre of stick at noon: +x is north in both windows */
  function stickScene(S, i, from) {
    return U().scene(S, 'stick' + i + from, K => { const X = X3(), sky = outdoors(K, X, { school: false, seed: 7 + i * 5, trees: [] }), T = K.T, gd = K.mesh(new T.CircleGeometry(9, 64), 'matt', { at: [0, 0, .006], cast: false, m: { color: i ? '#E3CB92' : '#C9BFA6', roughness: 1 } }); void gd; const shp = X.patch(K, '#1B1710', .62); K.cyl(.09, .05, 'castIron', { at: [0, 0, 0] }); K.cyl(.016, 1, 'gloss', { at: [0, 0, 0], m: { color: '#F3EFE4' } }); for (let k = 0; k < 5; k++) K.cyl(.0175, .1, 'gloss', { at: [0, 0, .1 + k * .2], m: { color: '#C62E2E' } }); const tp = K.screen(5.6, .22, { at: [0, -.20, .012], px: 2048, lit: false, rough: .8 }); tp.paint('t', (x, W, H) => { x.fillStyle = '#F6D24A'; x.fillRect(0, 0, W, H); x.fillStyle = '#20252D'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * .52 + 'px "IBM Plex Sans",sans-serif'; for (let m = -28; m <= 28; m++) { const u = W / 2 + m / 28 * W / 2; x.fillRect(u - 1.5, 0, 3, H * (m % 10 === 0 ? .42 : m % 5 === 0 ? .3 : .18)); if (m % 10 === 0 && m) x.fillText(Math.abs(m / 10) + ' m', u, H * .70); } x.fillText('0', W / 2, H * .72); }); const cp = K.screen(4.4, .34, { at: [0, -.56, .012], px: 2048, lit: false, clear: true }); cp.paint('c', (x, W, H) => { x.fillStyle = 'rgba(30,34,40,.82)'; x.font = '700 ' + H * .74 + 'px "IBM Plex Sans",sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText('← SOUTH', 0, H / 2); x.textAlign = 'right'; x.fillText('NORTH →', W, H / 2); });
      return s => { const q = s._stick.q, h = q.h; sky(h, q.from === 'south' ? 270 : 90, [0, -4, 1]); const L = h > 0 ? Math.min(12, q.shadow) : 0, d = q.from === 'south' ? 1 : -1; shp.visible = L > .02; if (shp.visible) shp.set([[0, -.02, 0], [d * L, -.02, 0], [d * L, .02, 0], [0, .02, 0]], .0085); }; }, { radius: 3.4, env: .4 });
  }

  /* ---------- 4 · the dome and the sky inside it ---------- */
  const TCOL = d => { const s = M.sun(M.noonAt(d, 0), {}).dec; return s > 12 ? '#FFC94D' : s < -12 ? '#6FA8FF' : '#8FE8C0'; };
  /* the student's eye stands at E; the camera keeps a long arm behind it, because how far it can see grows with that arm (gl3: 60 arms and 20) */
  const ARM = 4, eyeAt = (cam, E) => { const c = Math.cos(cam.phi); cam.dist = ARM; cam.target = [E[0] - ARM * c * Math.cos(cam.theta), E[1] - ARM * c * Math.sin(cam.theta), E[2] - ARM * Math.sin(cam.phi)]; };
  function drawDome(S, g) {
    const p = S.p, G = G3(), K0 = kit(), u = U(), nar = NAR(g), nl = STK(g), R = halves(g, .58, .54), C = S.cur || trailOf(p.lat, p.date), big = p.inside === 'sky', hour = S.hr >= 24 ? 12 : S.hr, now = sunAt(p.lat, C.dec, hour), frost = p.lat > 60;
    const main = big ? skyScene(S) : domeScene(S, frost); let nt; const rA = big ? R.a : R.a, cm = u.cam(S, 'skyIn', { theta: PI / 2, phi: -.42, dist: .02, fov: 1.5, target: [0, 0, 1.7] }), cd = u.cam(S, 'domeOut', { theta: -PI / 2 + .35, phi: .42, dist: .62, fov: .62, target: [0, 0, .85] });
    const face = p.lat >= C.dec ? 180 : 0, full = C.low > -1, sp = clamp((C.noon + 30) / 57.3, .9, 1.9), fit = (cam, r) => { cam.fov = sp * Math.min(r.w, r.h) / r.h * 1.0; if (r.w < r.h) cam.fov = 1.5; };
    if (big) { S.cam.minDist = S.cam.maxDist = ARM; if (S.skyK !== p.lat + '|' + face) { S.skyK = p.lat + '|' + face; S.skyL = null; S.cam.theta = (90 - face) * RAD + PI; S.cam.phi = -(C.low > -.83 ? clamp(C.noon * .5, 8, 26) : clamp(Math.max(C.noon, 10) * .5 + (nl ? 17 : 11), 10, 56)) * RAD; S.cam._fit = null; S.cam.home = { theta: S.cam.theta, phi: S.cam.phi, dist: ARM }; } /* where the Sun never sets the view goes round with it, and ends in the north at midnight */
      const W = C.low > -.83 && C.noon > 0 ? S.hr * 15 * (p.lat >= 0 ? 1 : -1) + (p.lat >= 0 ? 0 : 180) : face; if (S.skyL == null || Math.abs(S.cam.theta - S.skyL) < 1e-6 && Math.abs(S.cam.phi - S.skyP) < 1e-6) { let Z = W, f = S.skyL == null ? S.cam.phi : S.skyF; S.skyF = f;
        if (C.low <= -.83 && C.noon > 0) { /* the view waits at sunrise, then turns with the Sun until it has the noon Sun in it */ const rise = 12 - C.light / 2, q = sunAt(p.lat, C.dec, clamp(S.hr, rise, 12)), t = ease(clamp((S.hr - rise - .6) / Math.max(.5, 11 - rise), 0, 1)); Z = face + wrap(q.az - face) * (1 - t); f = lerp(-(clamp(q.h, 0, 60) * .7 + 14) * RAD, f, t); }
        S.cam.theta = (90 - Z) * RAD + PI; S.cam.phi = f; S.skyL = S.cam.theta; S.skyP = f; }
      S.cam.fov = 1.75; eyeAt(S.cam, [0, 0, 1.7]); G.draw(g, S, main, { rect: R.a, bg: '#0A0E18' }); S.wasIn = true; }
    else { if (S.wasIn) { S.wasIn = false; S.cam._fit = null; S.cam.dist = .7; S.cam.fov = .62; } S.cam.minDist = .3; S.cam.maxDist = 2; G.draw(g, S, main, { rect: R.a, bg: '#0A0E18' }); }
    const hold = S._gl3; nt = u.note(g, big ? 'Suns drawn 5 times too wide. Their places are true.' : nar ? 'The dome is a map of the sky.' : 'The dome is 30 cm across, true size. It is a map of the sky.', big && MID(g) ? { x: 0, y: 0, w: R.a.w, h: g.h - 34 } : noteAt(g, R.a));
    const base = [0, 0, .85], at = (h, az) => { const v = X3().dir(h, az); return [v[0] * .15, v[1] * .15, v[2] * .15 + .863]; }, lab = [];
    if (!big) { const np = at(Math.max(C.noon, 0), p.lat >= C.dec ? 180 : 0); S._domeCam = null; if (C.noon > 0 && !waiting(S)) { G.handle(g, S, np, 'noon', { r: 12 }); if (S.hr >= 12) lab.push({ at: np, text: C.noon > 88 ? 'noon: straight overhead' : 'noon: ' + f1(C.noon) + '° high', side: 't', r: 8, colour: TCOL(p.date) }); } if (S.hr >= 12 && C.noon < 86) lab.push({ at: at(90, 0), text: 'straight overhead', side: 't' }); const T = S.trails.filter(q => q.n >= 13 && q.noon > 0); T.slice(-3).forEach(q => { const w = q.light / 2 > 11.9 ? 18 : clamp(12 + q.light / 2 - 1.2, 12.5, 23), a = sunAt(q.lat, q.dec, w); if (a.h > 0) lab.push({ at: at(a.h, a.az), text: dstr(q.date), side: 'r', colour: TCOL(q.date) }); }); }
    if (big) { const up3 = (h, az) => { const v = X3().dir(h, az); return [v[0] * 150, v[1] * 150, v[2] * 150 + 1.7]; }, see = q => { const w = G.at(S, q); return w.ok && w.x > 4 && w.x < R.a.w - 4 && w.y > K0.HDR && w.y < R.a.y + R.a.h; }; if (S.hr >= 12 && C.noon > 0) { const q = up3(C.noon + M.bend(Math.max(0, C.noon)), face); if (see(q)) lab.push({ at: q, text: 'noon, ' + f1(C.noon) + '° high', side: 'b', r: 18, colour: TCOL(p.date) }); } if (S.hr >= 23.5 && C.low > 0) { const q = up3(C.low + M.bend(C.low), p.lat >= 0 ? 0 : 180); if (see(q)) lab.push({ at: q, text: 'midnight, ' + f0(C.low + M.bend(C.low)) + '° up', side: 't', r: 18, colour: '#FFE08A' }); } [['north', 0], ['east', 90], ['south', 180], ['west', 270]].forEach(([t, az]) => { const q = up3(-2.2, az); if (see(q)) lab.push({ at: q, text: t, side: 'b', r: 2 }); }); }
    G.labels(g, S, lab, { rect: R.a, avoid: [u.head(g), nt] }); void base;
    const b = R.b, lh = nl ? 38 : nar ? 42 : 50, cw = nl ? Math.round(b.w * .40) : 0, vw = { x: b.x, y: b.y, w: b.w - (nl ? cw + 5 : 0), h: nl ? b.h : b.h - lh - 6 };
    if (!big) { fit(cm, vw); if (S.inK !== p.lat + '|' + face) { S.inK = p.lat + '|' + face; } cm.theta = (90 - face) * RAD + PI; cm.phi = -clamp(Math.max(C.noon, 6) * .5, 6, 42) * RAD; eyeAt(cm, [0, 0, 1.7]); u.window(S, g, skyScene(S), vw, cm); } else { u.window(S, g, domeScene(S, frost), vw, cd); S._domeCam = cd; if (C.noon > 0 && !waiting(S)) G.handle(g, S, at(C.noon, face), 'noon', { cam: cd, r: 11 }); } S._gl3 = hold;
    u.frame(g, vw, big ? 'The dome, from outside' : 'From inside, looking ' + (face ? 'south' : 'north')); const done = S.hr >= 12, W = nl ? cw : (b.w - 6) / 2, nh = C.noon <= -.83 ? 'below' : f1(C.noon) + '°', y1 = nl ? b.y : b.y + b.h - lh, h1 = nl ? (b.h - 4) / 2 : lh; u.lcd(g, nl ? b.x + b.w - cw : b.x, y1, W, h1, 'NOON HEIGHT', done ? nh : '--', TCOL(p.date)); u.lcd(g, nl ? b.x + b.w - cw : b.x + W + 6, nl ? b.y + h1 + 4 : y1, W, h1, 'SUN IS UP FOR', S.hr >= 24 ? (C.light >= 24 ? '24 h' : C.light <= 0 ? '0 h' : hmin(C.light).replace(' min', nar ? '' : ' min')) : '--');
    K0.header(g, S.hr < 12 ? dlong(p.date) + ', ' + clock(S.hr) + ' by the Sun: ' + (now.h > 0 ? 'the Sun is ' + f0(now.h) + '° high in the ' + compass(now.az) : 'the Sun is below the ground') : S.hr >= 24 && C.low > -.83 ? short(p) + ', ' + dlong(p.date) + ': the Sun never set. At midnight it was still ' + f0(Math.max(0, C.low + M.bend(Math.max(0, C.low)))) + '° up' : C.noon <= -.83 ? short(p) + ', ' + dlong(p.date) + ': noon, and the Sun has not come up' : g.w < 480 ? dlong(p.date) + ': the noon Sun ' + (C.noon > 88 ? 'was overhead' : 'was ' + f1(C.noon) + '° high') : short(p) + ', ' + dlong(p.date) + ': at noon the Sun ' + (C.noon > 88 ? 'was straight overhead' : 'stood ' + f1(C.noon) + '° high, ' + f0(90 - C.noon) + '° from straight overhead'), goalLine(S, 'One Sun an hour · the gold ring on the dome drags the noon Sun', nar));
  }
  const compass = a => ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(mod(a, 360) / 45) % 8];
  function domeScene(S, frost) {
    return U().scene(S, 'dome' + frost, K => { const X = X3(), T = K.T, sky = frost ? shoreSky(K, X) : outdoors(K, X, { school: [1.9, 5.0, 0], posts: false }), tb = K.group(); K.cyl(.36, .03, frost ? 'steel' : 'gloss', { in: tb, at: [0, 0, .82], bevel: .006, m: frost ? {} : { color: '#B9B3A6', roughness: .62 } }); K.cyl(.045, .82, 'steel', { in: tb }); K.cyl(.22, .03, 'castIron', { in: tb }); const d = X.sunDome(K, { at: [0, 0, .85] }), N = 8, tr = Array.from({ length: N }, () => K.track(121, '#FFFFFF')), dt = K.swarm(N * 25, .0026, 'matt', { in: d, seg: 12, m: { color: '#FFFFFF', emissive: '#FFFFFF', emissiveIntensity: .25 } }), sn = K.sphere(.0055, 'glow', { in: d, m: { color: '#FFE08A' } }), gl = K.glow('#FFD37A', .045, { in: d, alpha: .7 }), pen = K.group({ in: d }); K.cyl(.0035, .09, 'gloss', { in: pen, at: [0, 0, .010], m: { color: '#C62E2E' } }); K.cyl(.0012, .012, 'plastic', { in: pen, at: [0, 0, 0] }); tr.forEach(t => { d.add(t); });
      return s => { const q = s.p, C = s.cur || trailOf(q.lat, q.date), h = sunAt(q.lat, C.dec, s.hr >= 24 ? 12 : s.hr), day = sunAt(q.lat, C.dec, 12); sky(Math.max(8, day.h * .7), 215, s.cam.eye); const L0 = s.trails.concat([Object.assign({}, C, { n: Math.floor(s.hr), live: 1 })]).slice(-N); let n = 0; tr.forEach((t, i) => { const w = L0[i]; t.visible = !!w; if (!w) return; const end = w.live ? s.hr : 24, P = []; let last = null; for (let j = 0; j <= 120; j++) { const a = sunAt(w.lat, w.dec, end * j / 120); if (a.h >= 0) { last = d.at(a.h, a.az, 1.004); P.push(last); } } t.visible = P.length > 1; if (t.visible) { while (P.length < 121) P.push(P[P.length - 1]); t.set(P); t.material.color.set(TCOL(w.date)); t.material.opacity = w.live ? 1 : .75; } for (let k = 0; k <= Math.min(24, w.live ? w.n : 24); k++) { const a = sunAt(w.lat, w.dec, k); if (a.h < 0) continue; const c = d.at(a.h, a.az, 1.006); dt.at(n, c[0], c[1], c[2]); dt.tint(n, TCOL(w.date)); n++; } }); dt.done(n);
        const v = d.at(Math.max(h.h, -20), h.az, 1.006), up = h.h > -.8; sn.visible = gl.visible = pen.visible = up; sn.position.set(...v); gl.position.set(...v); if (up) { pen.position.set(...v); pen.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(v[0], v[1], Math.max(.02, v[2])).normalize()); } }; },
    { radius: .55, env: .45, focus: [0, 0, .85], frame: [[-.17, -.17, .84], [.17, .17, 1.03]], view: { theta: -PI / 2 + .42, phi: .22 }, id: 'dome' });
  }
  function shoreSky(K, X) { const hv = X.heaven(K, { r: 190 }), T = K.T, r = X.f.rng(9), sea = K.mesh(new T.CircleGeometry(180, 96), 'matt', { at: [0, 0, -.02], cast: false, m: { color: '#DDE8F0', roughness: .7 } }), c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#E9F1F6'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 90; i++) { x.strokeStyle = 'rgba(96,140,170,' + (.10 + r() * .28) + ')'; x.lineWidth = 1 + r() * 5; x.beginPath(); let a = r() * 512, b = r() * 512; x.moveTo(a, b); for (let k = 0; k < 6; k++) { a += (r() - .5) * 160; b += (r() - .5) * 160; x.lineTo(a, b); } x.stroke(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(9, 9); t.anisotropy = 8; K.sc.trash.push(t); sea.material.map = t; const ic = K.swarm(130, new T.IcosahedronGeometry(1, 0), 'ice', { m: { opacity: .92, color: '#CFE6F2' } }); for (let i = 0; i < 130; i++) { const a = r() * TAU, q = 7 + Math.pow(r(), .6) * 80, k = .25 + r() * r() * 1.9 * (q / 30); ic.at(i, Math.cos(a) * q, Math.sin(a) * q, k * .15, [k * 1.5, k, k * .6]); } ic.done(130); const sd = X.eclipseSun(K, { r: Math.tan(.2665 * 5 * RAD) * 160 }); sd.set({ off: [9, 9], k: 1, cover: 0 }); const st = X.starField(K, { r: 185, k: .9 }); return (h, az, eye) => { hv.sun(h, az, 0, 0); X.daylight(K, { el: h, az }, null, 0, 0); st.bright(clamp((-h - 5) / 8, 0, 1) * .9); sd.visible = false; void eye; }; }
  /* inside: a real sky that keeps every hour's Sun */
  function skyScene(S) {
    const frost = S.p.lat > 60; return U().scene(S, 'inside' + frost, K => { const X = X3(), T = K.T, sky = frost ? shoreSky(K, X) : outdoors(K, X, { school: [2.4, 6.2, 0], seed: 11 }), rr = Math.tan(.2665 * 5 * RAD) * 150, SN = Array.from({ length: 25 }, () => { const m = X.eclipseSun(K, { r: rr }); m.set({ off: [9, 9], k: 1, cover: 0 }); return m; }), tk = K.track(145, '#FFE9A8'); tk.material.opacity = .55;
      return s => { const q = s.p, C = s.cur || trailOf(q.lat, q.date), n = sunAt(q.lat, C.dec, s.hr >= 24 ? 12 : s.hr); sky(n.h, n.az, [0, 0, 1.7]); K.root.children.forEach(() => 0); const P = []; for (let j = 0; j <= 144; j++) { const a = sunAt(q.lat, C.dec, s.hr * j / 144); if (a.h > -1) { const v = X.dir(a.h, a.az); P.push([v[0] * 149, v[1] * 149, v[2] * 149 + 1.7]); } } tk.visible = P.length > 1; if (tk.visible) { while (P.length < 145) P.push(P[P.length - 1]); tk.set(P); }
        SN.forEach((m, k) => { const a = sunAt(q.lat, C.dec, k); m.visible = k <= Math.floor(s.hr) && a.h > -.8 && k < 24; if (!m.visible) return; const v = X.dir(a.h, a.az); m.position.set(v[0] * 150, v[1] * 150, v[2] * 150 + 1.7); m.up.set(0, 0, 1); m.lookAt(0, 0, 1.7); m.set({ off: [9, 9], k: 1, cover: 0, low: clamp(1 - a.h / 14, 0, 1) }); }); }; }, { radius: 4, env: .4 });
  }

  /* ---------- 5 · the classroom ---------- */
  const PO = k => { const a = stA(k) * RAD; return [Math.cos(a) * GL.dist, Math.sin(a) * GL.dist]; }, ZG = 1.0;
  function room(K, X) {
    const T = K.T, W = 7.4, H = 3.0, fl = K.mesh(new T.PlaneGeometry(W, W), 'wood', { cast: false, m: { color: '#8A6A4C', roughness: .5 } }); if (fl.material.map) { fl.material.map = fl.material.map.clone(); fl.material.map.wrapS = fl.material.map.wrapT = T.RepeatWrapping; fl.material.map.repeat.set(4, 5); fl.material.map.needsUpdate = true; K.sc.trash.push(fl.material.map); }
    const wall = (x, y, r, c) => { const m = K.mesh(new T.PlaneGeometry(W, H), 'plaster', { at: [x, y, H / 2], rot: [PI / 2, r, 0], cast: false, m: { color: c, side: T.FrontSide } }); return m; }; const w1 = K.group(); [[0, W / 2, 0, '#7F8BA0'], [W / 2, 0, -PI / 2, '#86909F'], [0, -W / 2, PI, '#7F8BA0'], [-W / 2, 0, PI / 2, '#86909F']].forEach(q => { const m = wall(q[0], q[1], 0, q[3]); m.rotation.set(PI / 2, 0, 0); m.rotation.order = 'ZXY'; m.rotation.z = q[2] === 0 ? 0 : q[2] === PI ? PI : q[2] < 0 ? -PI / 2 : PI / 2; w1.add(m); });
    /* the board wall (+y), the window wall (+x), the shelf wall (−x), the door wall (−y) */
    K.box([2.6, .04, 1.2], 'slate', { at: [0, W / 2 - .03, 1.55], m: { color: '#3A5A48' } }); [[0, .61], [0, -.61]].forEach(q => K.box([2.7, .06, .05], 'wood', { at: [0, W / 2 - .04, 1.55 + q[1]] })); [-1.9, 0, 1.9].forEach(y => { K.box([.05, 1.3, 1.5], 'matt', { at: [W / 2 - .03, y, 1.6], m: { color: '#26334A', emissive: '#16233C', emissiveIntensity: .8 } }); for (let i = 0; i < 9; i++) K.box([.03, 1.34, .03], 'matt', { at: [W / 2 - .07, y, .95 + i * .165], bevel: 0, m: { color: '#C9CDD2' } }); });
    const r = X.f.rng(5); for (let j = 0; j < 3; j++) { K.box([.34, 3.4, .04], 'wood', { at: [-W / 2 + .18, 0, .7 + j * .55] }); let y = -1.6; while (y < 1.55) { const w = .03 + r() * .06, h = .22 + r() * .18; K.box([.22, w, h], 'matt', { at: [-W / 2 + .17, y + w / 2, .72 + j * .55 + h / 2], bevel: .003, m: { color: ['#A8483C', '#3F6F9C', '#C79A3A', '#5C8A5A', '#7A5C94', '#D8D2C2'][Math.floor(r() * 6)] } }); y += w + .004 + (r() < .12 ? .16 : 0); } }
    { const dr = K.mesh(new T.PlaneGeometry(1.0, 2.1), 'wood', { at: [1.6, -W / 2 + .02, 1.05], cast: false, m: { color: '#A5764A', side: T.FrontSide } }); dr.rotation.order = 'ZXY'; dr.rotation.set(PI / 2, 0, PI); } const nm = [['BOARD WALL', 0, W / 2 - .06, 2.48, 0], ['WINDOW WALL', W / 2 - .06, 0, 2.62, -PI / 2], ['SHELF WALL', -W / 2 + .03, 0, 2.62, PI / 2], ['DOOR WALL', 0, -W / 2 + .06, 2.48, PI]]; nm.forEach(q => { const s = K.screen(1.5, .22, { at: [q[1], q[2], q[3]], px: 700, lit: false, clear: true, rough: 1 }); s.rotation.order = 'ZXY'; s.rotation.set(PI / 2, 0, q[4]); s.paint(q[0], (x, w, h) => { x.fillStyle = '#F2F0E6'; x.font = '700 ' + h * .72 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(q[0], w / 2, h / 2); }); });
    const tape = []; for (let i = 0; i <= 96; i++) tape.push([Math.cos(i / 48 * PI) * GL.dist, Math.sin(i / 48 * PI) * GL.dist, .006]); K.tube(tape, .012, 'matt', { m: { color: '#E8C547' }, steps: 192, cast: false }).scale.z = .3;
  }
  const lampG = (K, X) => { const T = K.T, g = K.group({ at: [0, 0, 0] }), ls = GL.lamp, m = new T.MeshBasicMaterial({ color: '#FFF0C8', toneMapped: false }), b = K.sphere(ls, m, { in: g, at: [0, 0, ZG], cast: false }); for (let i = 1; i < 9; i++) { const z = -ls + i * ls * 2 / 9, r = Math.sqrt(ls * ls - z * z) * 1.003, P = []; for (let k = 0; k <= 48; k++) P.push([Math.cos(k / 24 * PI) * r, Math.sin(k / 24 * PI) * r, ZG + z]); K.tube(P, .0035, 'matt', { in: g, steps: 96, cast: false, m: { color: '#C9A86A' } }); } K.cyl(.02, ZG - ls, 'castIron', { in: g }); K.cyl(.18, .025, 'castIron', { in: g }); const gl = K.glow('#FFD9A0', 2.0, { in: g, alpha: .45 }); gl.position.z = ZG; const l = K.lamp('#FFE2B0', 9, { at: [0, 0, ZG] }); void X; g.on = v => { m.color.set(v ? '#FFF0C8' : '#8C8672'); gl.visible = v; l.intensity = v ? 9 : 0; }; return g; };
  function globeOn(K, X, k, at) { const z = K.group({ at }); K.cyl(.05, ZG - .30 * 1.55, 'castIron', { in: z }); K.cyl(.20, .02, 'castIron', { in: z }); const g = X.classGlobe(K, { in: z, at: [0, 0, ZG - .30 * 1.55], r: GL.r, sensors: [[M.CITY.chicago.lat, M.CITY.chicago.lon, '#FF5E57'], [M.CITY.sydney.lat, M.CITY.sydney.lon, '#FFB45E']] }); g.pos = at; return g; }
  const WAY = .92;                                                                     // the arrow on the floor under a globe shows which way it leans; its tip is the ring
  function drawModel(S, g) {
    const p = S.p, G = G3(), K0 = kit(), u = U(), nar = NAR(g), nl = STK(g), R = halves(g, .60, .56), Q = read(p), ok = Q.reduce((n, q) => n + q.okC + q.okS, 0), done = S.hr >= 24;
    const sc = u.scene(S, 'room', K => { const X = X3(); room(K, X); const lp = lampG(K, X), gs = ST.map(k => { const c = PO(k); return globeOn(K, X, k, [c[0], c[1], 0]); }), way = ST.map(() => K.arrow('#FFC94D', .030)), pole = ST.map(() => K.track(2, '#FFE08A'));
      return s => { const q = s.p; lp.on(!!q.lamp); K.sc.scene.environmentIntensity = q.lamp ? .30 : .55; K.sc.sun.intensity = q.lamp ? .08 : .6; gs.forEach((e, i) => { const c0 = PO(ST[i]), a0 = q['g' + i] * RAD, l0 = q.mlean * RAD, d0 = [Math.cos(a0), Math.sin(a0)]; way[i].visible = q.mlean > 2; way[i].set([c0[0] + d0[0] * .24, c0[1] + d0[1] * .24, .05], [c0[0] + d0[0] * WAY, c0[1] + d0[1] * WAY, .05]); pole[i].set([-1, 1].map(k => [c0[0] + d0[0] * Math.sin(l0) * GL.r * 1.75 * k, c0[1] + d0[1] * Math.sin(l0) * GL.r * 1.75 * k, ZG + Math.cos(l0) * GL.r * 1.75 * k])); e.lean(q['g' + i], q.mlean); e.spin(s.spinA); e.body.sun(q.lamp ? [0, 0, ZG] : [0, 0, 999], q.lamp ? GL.lamp : .3); e.body.u.amb.value = q.lamp ? .035 : .28; e.body.u.gain.value = q.lamp ? 1.25 : 0; }); }; },
      { env: .16, key: .05, rim: 0, radius: 3, frame: nar ? [[-2.35, -2.2, .5], [2.35, 2.2, 1.6]] : [[-2.5, -2.3, .4], [2.5, 2.3, 1.7]], view: { theta: -PI / 2 + .22, phi: .50 }, id: 'room' });
    S.cam.minDist = 2; S.cam.maxDist = 6.2; S.cam.phi = clamp(S.cam.phi, .06, 1.4); G.draw(g, S, sc, { rect: R.a, bg: '#0A0C12' }); const hold = S._gl3, nt = u.note(g, nar ? 'A model. Real sizes would need 7 km.' : 'A model. If this globe were Earth, the lamp would stand 7 km away.', noteAt(g, R.a)), lab = []; S._tips = {};
    ST.forEach((k, i) => { const c = PO(k), a = p['g' + i] * RAD, t = [c[0] + Math.cos(a) * WAY, c[1] + Math.sin(a) * WAY, .05]; S._tips[k] = t; G.handle(g, S, t, 'g' + i, { r: nar ? 10 : 12 }); lab.push({ at: [c[0], c[1], ZG - .42], text: (nl ? SNAME[k].slice(0, 3) : SNAME[k]) + (done ? '  ' + (Q[i].okC + Q[i].okS) + '/2' : ''), side: k === 'dec' || k === 'december' ? 'r' : 'b', r: 2, colour: done ? (Q[i].okC && Q[i].okS ? '#5FE0A0' : '#FFC26B') : null }); });
    G.labels(g, S, lab, { rect: R.a, avoid: [u.head(g), nt] });
    /* close to the globe that is picked, and its two sensors against the real Earth */
    const b = R.b, i = ST.indexOf(p.pick), th = nl ? 0 : nar ? 112 : 128, tw = nl ? Math.round(b.w * .56) : b.w, vw = { x: b.x, y: b.y, w: nl ? b.w - tw - 5 : b.w, h: nl ? b.h : b.h - th - 6 }, c = PO(p.pick), cm = u.cam(S, 'pick', { theta: 0, phi: .12, dist: 1.5, fov: .62, target: [0, 0, 0] }); cm.target = [c[0], c[1], ZG]; cm.theta = stA(p.pick) * RAD - PI / 2 - .35; cm.dist = 1.35; u.window(S, g, sc, vw, cm, '#0A0C12'); S._gl3 = hold; u.frame(g, vw, SNAME[p.pick] + (nar ? '' : ' globe, lamp on the ' + (Math.sin(cm.theta - stA(p.pick) * RAD) < 0 ? 'left' : 'right')));
    { const x = nl ? vw.x + vw.w + 5 : b.x, y = nl ? b.y : vw.y + vw.h + 6, w = tw, h = nl ? b.h : th, cc = g.ctx, rows = 5, rh = (h - 6) / rows, fs = nar ? 9.5 : 12; cc.save(); cc.fillStyle = '#0A1512'; cc.strokeStyle = '#39465A'; cc.lineWidth = 2; cc.beginPath(); cc.roundRect(x, y, w, h, 5); cc.fill(); cc.stroke(); cc.textBaseline = 'middle'; const X1 = x + 8, X2 = x + w * (nar ? .52 : .50), X3a = x + w * (nar ? .84 : .82), T = (t, a, yy, col, al, ft) => { cc.textAlign = al || 'left'; cc.fillStyle = col; cc.font = (ft || '600 ' + fs + 'px "IBM Plex Sans",sans-serif'); cc.fillText(t, a, yy); }; T(nl ? 'yours, real' : nar ? 'hours' : 'hours of light', X1, y + 3 + rh / 2, '#9FB2C8'); const RX = nl ? null : [x + w * .52, x + w * .92]; if (nl) { T('Chicago', X2, y + 3 + rh / 2, '#FF9B95', 'center'); T('Sydney', X3a, y + 3 + rh / 2, '#FFC98A', 'center'); } else { T('Chicago', x + w * .345, y + 3 + rh / 2, '#FF9B95', 'center'); T('real', RX[0], y + 3 + rh / 2, '#9FB2C8', 'center'); T('Sydney', x + w * .745, y + 3 + rh / 2, '#FFC98A', 'center'); T('real', RX[1], y + 3 + rh / 2, '#9FB2C8', 'center'); }
      Q.forEach((q, j) => { const yy = y + 3 + rh * (j + 1.5), k = clamp(S.hr / 24, 0, 1), mono = '700 ' + (nar ? 10 : 13) + 'px "IBM Plex Mono",monospace', cell = (v, r, o, xx) => { const s = done ? f1(v) : f1(v * k); T(s, nl ? xx - 14 : xx === X2 ? x + w * .345 : x + w * .745, yy, done ? (o ? '#5FE0A0' : '#FF9B7A') : '#DCE6FA', 'center', mono); if (nl) T(f1(r), xx + 15, yy, '#9FB2C8', 'center', '600 9px "IBM Plex Mono",monospace'); else T(f1(r), RX[xx === X2 ? 0 : 1], yy, '#9FB2C8', 'center', mono); }; T(nar ? SNAME[q.k].slice(0, 3) : SNAME[q.k], X1, yy, q.k === p.pick ? '#FFC94D' : '#DCE6FA'); cell(q.c, q.rc, q.okC, X2); cell(q.s, q.rs, q.okS, X3a); }); cc.restore(); }
    const bd = BUILD(p); K0.header(g, !p.lamp ? 'The lamp is off. Choose which way each globe leans, then switch it on' : !done ? 'Each globe turns once, and its sensors count the hours of light' : ok === 8 ? g.w < 480 ? '8 of 8 match: all lean the same way' : '8 of 8 readings match the real Earth: every globe leans the same way in the room' : ok + (g.w < 480 ? ' of 8 match the real Earth' : ' of 8 readings match the real Earth') + (g.w < 480 ? '' : bd === 'toward' ? ': Chicago has a summer day all year' : bd === 'away' ? ': Chicago has a winter day all year' : bd === 'none' ? ': every day is about 12 hours' : bd === 'same' ? ': real seasons, but in the wrong months' : ''), done && ok < 8 ? g.w < 480 ? 'Pull the arrow of a globe that is not green' : 'Which readings are not green? Pull the arrow under that globe another way' : 'Pull the arrow under a globe to choose which way it leans' + (nar ? '' : ' · green means within 15 minutes')); if (S.mine && BUILD(p) !== 'same') { const w = nar ? 104 : 140; S._btn = [{ x: 12, y: nl ? R.a.h - 54 : g.h - 76, w, h: 27 }]; const c = g.ctx, q = S._btn[0]; c.save(); c.fillStyle = '#C8922C'; c.strokeStyle = '#FFE9B8'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(q.x, q.y, q.w, q.h, 6); c.fill(); c.stroke(); c.fillStyle = '#1C1503'; c.font = '700 ' + (nar ? 10.5 : 13) + 'px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(nar ? 'MY 8 OF 8' : 'BACK TO MY 8 OF 8', q.x + q.w / 2, q.y + q.h / 2 + .5); c.restore(); } else S._btn = []; if (ok === 8 && done) S.mine = [p.g0, p.g1, p.g2, p.g3, p.mlean];
  }

  /* ============================================================
     HANDS ON THE STAGE
     ============================================================ */
  const DRAW = { tilt: drawTilt, angle: drawAngle, hemispheres: drawPins, solstice: drawDome, model: drawModel };
  function drawStage(S, g) { whole(S); DRAW[S.p.setup](S, g); }
  /* the date on which the Sun stands over latitude dec, on the same side of June as now */
  function dateForDec(dec, now) { const up = now < D.jun || now > D.dec, a = up ? D.dec - 365 : D.jun, b = up ? D.jun : D.dec; let lo = a, hi = b; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2, q = M.sun(m, {}).dec; if ((q < dec) === up) lo = m; else hi = m; } return mod(Math.round((lo + hi) / 2), 365); }
  function onPointer(S, x, y, down, type) { if (type !== 'pointerdown' || S.p.setup !== 'model' || !S.mine) return; const b = (S._btn || []).find(q => x > q.x - 8 && x < q.x + q.w + 8 && y > q.y - 8 && y < q.y + q.h + 8); if (b) { const m = S.mine; m.slice(0, 4).forEach((v, i) => { S.p['g' + i] = v; }); S.p.mlean = m[4]; } }
  function onDrag(S, e) {
    const p = whole(S), u = U(), cam = S.cam;
    if (e.id === 'date') { const q = u.onPlane(cam, e.x, e.y, [0, 0, 0], [0, 0, 1]); if (q) { const a = Math.atan2(q[1], q[0]) / RAD, o = optOf(p); let b = 0, bd = 999; for (let d = 0; d < 365; d += 1) { const w = Math.abs(wrap(M.sun(d, o).lam + 180 - a)); if (w < bd) { bd = w; b = d; } } p.date = b; S.d = b; } }
    /* pulling the hoop's ring down lowers the Sun, and so goes to the day when it stands that high */
    if (e.id === 'hoop') { if (e.phase === 'start' || !S.hp0) S.hp0 = { y: e.y, h: lightOf(p, 12).h }; p.hour = 12; const h = clamp(S.hp0.h - (e.y - S.hp0.y) * .30, 0, 90), dec = clamp(p.lat >= 0 ? h - 90 + p.lat : 90 + p.lat - h, -23.43, 23.43); p.date = dateForDec(p.lat >= 0 ? dec : dec, p.date); if (e.phase === 'end') S.hp0 = null; }
    if (e.id === 'year' && S._yr) p.date = clamp(Math.round((e.x - S._yr[0]) / S._yr[1] * 364), 0, 364);
    if (e.id === 'stretch') { const o = optOf(p), f = M.earthPos(marksOf(p).far, o), v = unit([f.x, f.y, 0]), A0 = v.map(w => w * M.C.AU * KM), q = u.along(S, e, A0, A0.map(w => w * 1.2), 0, 20); p.stretch = clamp(Math.round(q * 10) / 10, 0, 20); }
    if (e.id === 'lean') { const cm = S.side.ride, q = u.onPlane(cm, e.x, e.y, [0, 0, 0], [1, 0, 0]); if (q) p.lean = clamp(Math.round(Math.atan2(q[1], q[2]) / RAD * 2) / 2, 0, 98); }
    if (e.id === 'north' || e.id === 'south') { const F = leanFrame(p.date), G = G3(), o = G.at(S, [0, 0, 0]), n = G.at(S, F.P.map(v => v)), h = G.at(S, S._hold[e.id === 'north' ? 0 : 1]); void h; const R0 = Math.hypot(n.x - o.x, n.y - o.y) / Math.max(.05, len(cross(F.P, cam.f))), up = ((e.x - o.x) * (n.x - o.x) + (e.y - o.y) * (n.y - o.y)) / (Math.hypot(n.x - o.x, n.y - o.y) || 1), l = Math.asin(clamp(up / R0, -1, 1)) / RAD; if (e.id === 'north') p.lat = clamp(Math.round(l), 0, 90); else p.south = -clamp(Math.round(-l), 0, 90); p.place = S.pl = 'free'; }
    if (e.id === 'noon' && S.cur) { const f = p.lat >= S.cur.dec ? 180 : 0, at = h => { const v = X3().dir(h, f); return [v[0] * .15, v[1] * .15, v[2] * .15 + .863]; }, G = G3(); let b = S.cur.noon, bd = 1e9; for (let h = 0; h <= 90; h += .5) { const q = G.at(S, at(h), S._domeCam || undefined), w = Math.hypot(q.x - e.x, q.y - e.y); if (w < bd) { bd = w; b = h; } } const dec = clamp(f ? b - 90 + p.lat : 90 - b + p.lat, -23.43, 23.43); p.date = dateForDec(dec, p.date); S.quick = e.phase !== 'end'; }
    if (/^g\d$/.test(e.id)) { const i = +e.id[1], c = PO(ST[i]), q = u.onPlane(cam, e.x, e.y, [0, 0, .05], [0, 0, 1]); if (q) { p[e.id] = mod(Math.round(Math.atan2(q[1] - c[1], q[0] - c[0]) / RAD / 5) * 5, 360); p.pick = ST[i]; } }
  }

  /* ============================================================
     WHAT WILL HAPPEN?
     ============================================================ */
  const okAsk = p => p.lean <= 3 || (p.lean >= 6 && p.lean <= 15) || (p.lean >= 21 && p.lean <= 26) || p.lean >= 32;
  const isReal = p => Math.abs(p.lean - 23.4) < .3 && Math.abs(p.stretch - 1.7) < .3 && p.peri === 'jan', gapNow = () => f0(gapOf(REAL).range);
  const byDist = p => p.lean <= 3 && p.stretch > 5;
  const areaBand = a => a < 1.2 ? 'same' : a <= 2.5 ? 'two' : 'more';
  const upAll = p => { const C = trailOf(p.lat, p.date); return C.low > -.5 && Math.abs(p.lat) < 89; };
  const PRED0 = {
    tilt: { ask: S => byDist(S.p) ? 'The Earth stands up (' + f1(S.p.lean) + '°) and its path is stretched by ' + f1(S.p.stretch) + ' %. When the Earth is nearest the Sun, where will it be warmest for the year?' : isReal(S.p) ? 'This is the real Earth. It is not always the same distance from the Sun. In which month is it nearest?' : 'Today, July in Chicago is ' + gapNow() + ' °C warmer than January. ' + (S.p.lean < .05 ? 'Now the Earth stands straight up, with a lean of ' : 'Now the Earth leans by ') + f1(S.p.lean) + '°. How big will the gap between Chicago’s warmest and coldest month be?', options: S => byDist(S.p) ? [{ v: 'north', label: 'Only in the north' }, { v: 'south', label: 'Only in the south' }, { v: 'both', label: 'In both halves at once' }, { v: 'none', label: 'Nowhere: distance changes nothing' }] : isReal(S.p) ? [{ v: 'jan', label: 'January' }, { v: 'apr', label: 'April' }, { v: 'jul', label: 'July' }, { v: 'oct', label: 'October' }] : [{ v: 'big', label: 'Bigger than today' }, { v: 'same', label: 'About the same as today' }, { v: 'small', label: 'Smaller, but still clear' }, { v: 'nil', label: 'Almost nothing' }],
      answer: S => { if (byDist(S.p)) return 'both'; if (isReal(S.p)) return 'jan'; const r = gapShare(S.p); return r > 1.14 ? 'big' : r > .82 ? 'same' : r > .16 ? 'small' : 'nil'; }, done: S => S.adv >= 365, about: S => byDist(S.p) ? 'dist' : isReal(S.p) ? 'real' : S.p.lean.toFixed(1) + (S.p.stretch > 5 ? S.p.stretch : ''), now: S => S.p.run ? 'Watch the year go round.' : 'Switch on “Run a year”.',
      why: S => { const p = S.p, a = gapOf(p); if (byDist(p)) return 'Without a lean, both halves get their extra sunlight on the same days. Chicago and Sydney are warm in the same season. The real Earth never does that.'; if (isReal(p)) return 'It is nearest on 3 January, in the middle of Chicago’s winter, and farthest in July. So being near cannot be what makes summer.'; return 'The gap is ' + f0(a.range) + ' °C. ' + (p.lean <= 3 ? 'Without the lean, Chicago gets the same Sun height and the same 12-hour day all year.' : p.lean > 32 ? 'A bigger lean gives higher Suns and longer days in summer, and lower Suns and shorter days in winter.' : p.lean < 16 ? 'A smaller lean makes summer and winter Suns more alike.' : 'And the Earth was nearest the Sun in January, Chicago’s coldest month.'); } },
    angle: { ask: S => { const Q = lightOf(S.p); return 'Noon, ' + dlong(S.p.date) + ', ' + placeName(S.p) + '. ' + (Q.h <= 0 ? 'The hoop is held up toward the Sun. How much ground will its light cover?' : 'The Sun stands ' + f0(Q.h) + '° high. The hoop lets through exactly 1 m² of sunlight. How much ground will that light cover?'); }, options: [{ v: 'less', label: 'Less than 1 m²' }, { v: 'same', label: 'Just about 1 m²' }, { v: 'two', label: 'Between 1.2 and 2.5 m²' }, { v: 'more', label: 'More than 2.5 m²' }, { v: 'none', label: 'No light at all' }],
      answer: S => { const Q = lightOf(S.p); return Q.h <= 0 ? 'none' : areaBand(Q.area); }, done: S => S.ta > 4.2, about: S => S.p.date + '|' + S.p.lat.toFixed(1), why: S => { const Q = lightOf(S.p); return Q.h <= 0 ? 'The Sun does not come up there on that day.' : 'It covers ' + (Q.area > 20 ? 'about ' + f0(Q.area) : f2(Q.area)) + ' m². The more slanted the light, the more ground the same light is spread over, so each part gets less.'; } },
    hemispheres: { ask: S => dlong(S.p.date) + '. At ' + latName(S.p.lat) + ' the day has ' + hmin(pinOf(S.p, S.p.lat).light) + ' of light. How long will the day be at ' + latName(S.p.south) + '?', options: S => { const a = pinOf(S.p, S.p.lat).light, near12 = Math.abs(a - 12) < 1.1; return [{ v: 'same', label: 'Nearly the same' }].concat(near12 ? [] : [{ v: 'mid', label: 'About 12 hours' }], [{ v: 'long', label: near12 ? 'Over half an hour longer' : 'Over 12½ hours' }, { v: 'short', label: near12 ? 'Over half an hour shorter' : 'Under 11½ hours' }]); },
      now: S => S.p.spin || S.hr >= 24 ? 'Watch the Earth turn once.' : 'Switch on “Let the Earth turn”.', answer: S => { const a = pinOf(S.p, S.p.lat).light, b = pinOf(S.p, S.p.south).light; return sameLight(a, b) ? 'same' : Math.abs(a - 12) < 1.1 ? (b > a ? 'long' : 'short') : b > 12.5 ? 'long' : b < 11.5 ? 'short' : 'mid'; }, done: S => S.hr >= 24, about: S => S.p.date + '|' + S.p.lat.toFixed(0) + '|' + S.p.south.toFixed(0), why: S => { const B = pinOf(S.p, S.p.south), A = pinOf(S.p, S.p.lat); return 'It lasts ' + hmin(B.light) + '. ' + (sameLight(A.light, B.light) ? 'Neither half leans toward the Sun just now, or the pins are close to the equator.' : 'The lean turns one half toward the Sun just when it turns the other half away.'); } },
    solstice: { ask: S => upAll(S.p) ? 'It is midnight on ' + dlong(S.p.date) + ' in ' + placeName(S.p) + '. Where will the Sun be?' : 'It is midday on ' + dlong(S.p.date) + ' in ' + placeName(S.p) + '. Where will the Sun be?', options: S => upAll(S.p) ? [{ v: 'below', label: 'Below the ground' }, { v: 'north', label: 'Above the ground, in the north' }, { v: 'south', label: 'Above the ground, in the south' }, { v: 'top', label: 'Straight overhead' }] : [{ v: 'over', label: 'Straight overhead' }, { v: 'high', label: 'More than halfway up, but not overhead' }, { v: 'low', label: 'Less than halfway up' }, { v: 'below', label: 'Below the ground' }], answer: S => upAll(S.p) ? S.p.lat > 0 ? 'north' : 'south' : halfWay(trailOf(S.p.lat, S.p.date).noon), done: S => S.hr >= (upAll(S.p) ? 24 : 12), about: S => S.p.date + '|' + S.p.lat.toFixed(1), why: S => { if (upAll(S.p)) return 'This place leans so far toward the Sun that a whole turn of the Earth never carries it into the dark. The Sun goes all the way round the sky, highest at noon and lowest at midnight.'; const C = trailOf(S.p.lat, S.p.date), a = halfWay(C.noon); return a === 'over' ? 'Only places between the two tropics ever have the Sun straight overhead, on one or two days a year.' : a === 'below' ? 'This far from the equator, the lean can hide the Sun all day.' : 'It stands ' + f1(C.noon) + '° high. Straight overhead is 90°, and only places near the equator ever see that.'; } },
    model: { ask: S => { const b = BUILD(S.p); if (matches(S.p) === 8) return 'Your build matches the real Earth. When does Sydney get its longest day in it?'; return b === 'mixed' || b === 'same' ? 'Your four globes are ready. Each has two sensors that count hours of light. How many of the eight readings will match the real Earth?' : (b === 'toward' ? 'A classmate built this: every globe leans toward the lamp.' : b === 'away' ? 'Every globe leans away from the lamp.' : 'Every globe stands straight up.') + ' What will the year be like in Chicago on this Earth?'; },
      options: S => { const b = BUILD(S.p); if (matches(S.p) === 8) return ST.map(k => ({ v: k, label: SNAME[k] })); return b === 'mixed' || b === 'same' ? [{ v: 'few', label: '0 to 2' }, { v: 'some', label: '3 to 5' }, { v: 'most', label: '6 or 7' }, { v: 'all', label: 'All 8' }] : [{ v: 'real', label: 'The real seasons' }, { v: 'summer', label: 'Summer all year' }, { v: 'winter', label: 'Winter all year' }, { v: 'none', label: 'No seasons: every day about 12 hours' }]; },
      answer: S => { const b = BUILD(S.p), n = matches(S.p); if (n === 8) return 'dec'; return b === 'toward' ? 'summer' : b === 'away' ? 'winter' : b === 'none' ? 'none' : n <= 2 ? 'few' : n <= 5 ? 'some' : n < 8 ? 'most' : 'all'; }, done: S => S.p.lamp && S.hr >= 24, about: S => [0, 1, 2, 3].map(i => S.p['g' + i]).join() + '|' + S.p.mlean, now: S => S.p.lamp ? 'Watch the sensors count.' : 'Switch the lamp on.',
      why: S => { const b = BUILD(S.p); return b === 'toward' ? 'Chicago gets about 15 hours of light at all four stops. The real data say 12, 15, 12 and 9. Now lean the globes so that all eight readings match.' : b === 'away' ? 'Chicago gets about 9 hours of light at all four stops, so it is winter all year.' : b === 'none' ? 'Without a lean, day and night are equal at every stop.' : matches(S.p) === 8 ? 'In December the south leans toward the lamp. The lean never changed direction while the Earth went round, and that alone makes the seasons.' : 'Look at the readings that are not green. What must that globe do differently?'; } }
  };
  /* a question belongs to the settings it was asked with. Once its verdict is told, the student may change everything, and the question, its answer and its reason stand */
  const asAsked = S => S.q0 ? Object.assign({}, S, { p: S.q0 }) : S, PREDICT = {};
  Object.keys(PRED0).forEach(k => { const Q = PRED0[k], W = PREDICT[k] = {}; Object.keys(Q).forEach(f => { W[f] = f === 'done' ? S => !!S.told || Q.done(S) : typeof Q[f] === 'function' ? S => Q[f](asAsked(S)) : Q[f]; }); if (Q.now) W.now = Q.now; });
  const PLAIN = {
    tilt: S => 'The Earth leans 23.4°. The half that leans toward the Sun gets a higher Sun and longer days. Distance hardly matters: we are nearest in January.',
    angle: S => 'Light on each square metre = the light in the beam ÷ the ground it is spread over. A low Sun spreads the same light over more ground, and winter days are short as well.',
    hemispheres: S => 'When the north leans toward the Sun, the south leans away. So the two halves have opposite seasons at the same time.',
    solstice: S => 'At a solstice the noon Sun stops climbing or sinking and turns back. At an equinox day and night are about equal everywhere.',
    model: S => matches(S.p) === 8 ? 'All four globes lean the same way in the room. The lean never turned while the Earth went round, and that alone made the seasons.' : 'A good model gives the real numbers. Which readings are not green, and what must those globes do differently?'
  };

  /* ============================================================
     THE GRAPHS, THE READOUTS, THE SUM
     ============================================================ */
  const YR = Array.from({ length: 74 }, (_, i) => i * 5), MT = [15, 74, 135, 196, 258, 319], mfmt = v => dstr(v).split(' ')[1];
  const NOONS = {}, noonYear = lat => { const k = lat.toFixed(1); return NOONS[k] || (NOONS[k] = YR.map(d => [d, Math.max(0, M.noonHeight(lat, M.sun(d, {}).dec))])); };
  function plot1(S, g) {
    const p = whole(S), K = kit(), T = g.theme, H = (k, o) => g.Plot(Object.assign({ pad: { t: k.t }, xfmt: f0, yfmt: f0 }, o)).frame(), wait = t => { const c = g.ctx; c.clearRect(0, 0, g.w, g.h); c.fillStyle = T['text-3']; c.font = '500 13px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; K.wrapText(c, t, g.w / 2, g.h / 2, g.w - 60, 18); };
    if (p.setup === 'tilt') { const c2 = p.city === 'sydney' ? 'chicago' : 'sydney', A = YR.map(d => [d, Math.min(60, temp(p, p.city, d))]), B = YR.map(d => [d, Math.min(60, temp(p, c2, d))]), k = K.plotKey(g, [{ c: '#FF7A6B', label: TOWN[p.city] }, { c: '#FFB45E', label: TOWN[c2] }, { c: '#8FA0C0', label: TOWN[p.city] + ' on the real Earth', dash: [4, 3] }]), on = d => S.adv >= 365 || mod(d - (S.d - S.adv), 365) <= S.adv, all = A.concat(B).map(q => q[1]), P = H(k, { xmin: 0, xmax: 365, ymin: Math.min(-30, Math.floor(Math.min(...all) / 10) * 10), ymax: Math.max(35, Math.ceil(Math.max(...all) / 10) * 10), xlabel: 'month', ylabel: '°C', xticks: MT, xfmt: mfmt }), seg = (R, c) => { let q = []; R.forEach(r => { if (on(r[0])) q.push(r); else { if (q.length > 1) P.line(q, c, 2.2); q = []; } }); if (q.length > 1) P.line(q, c, 2.2); }; P.clip(() => { P.line(YR.map(d => [d, temp(REAL, p.city, d)]), '#8FA0C0', 1.4, [4, 3]); seg(A, '#FF7A6B'); seg(B, '#FFB45E'); P.dot(S.d, Math.min(60, temp(p, p.city, S.d)), 4.5, '#FF7A6B', '#05080F'); }); k.draw(P); return; }
    if (p.setup === 'angle') { const q = lightOf(p), L1 = [], n = 60; for (let i = 0; i <= n; i++) { const h = 24 * i / n; if (h <= p.hour + .01) L1.push([h, M.onGround(M.where(p.lat, q.dec, h).height, q.r, !!p.air, 0)]); } const J = lightOf(Object.assign({}, p, { date: p.lat < 0 ? D.dec : D.jun })), k = K.plotKey(g, [{ c: '#FFD36B', label: dlong(p.date) }, { c: '#8FA0C0', label: p.lat < 0 ? '21 December' : '21 June', dash: [4, 3] }]), P = H(k, { xmin: 0, xmax: 24, ymin: 0, ymax: p.air ? 1100 : 1450, xlabel: 'hour by the Sun', ylabel: 'watts on 1 m² of ground', xticks: [0, 6, 12, 18, 24] }); P.clip(() => { P.line(Array.from({ length: 97 }, (_, i) => [i / 4, M.onGround(M.where(p.lat, J.dec, i / 4).height, J.r, !!p.air, 0)]), '#8FA0C0', 1.4, [4, 3]); if (L1.length > 1) P.line(L1, '#FFD36B', 2.4); P.dot(p.hour, lightOf(p, p.hour).flat, 5, '#FFD36B', '#05080F'); }); k.draw(P); return; }
    if (p.setup === 'hemispheres') { if (S.hr < 24) return wait('The hours of light through the year appear when the Earth has turned once.'); const k = K.plotKey(g, [{ c: '#FF9B95', label: latName(p.lat) }, { c: '#FFC98A', label: latName(p.south) }, { c: '#8FE8C0', label: 'your date', dash: [3, 3] }]), P = H(k, { xmin: 0, xmax: 365, ymin: 0, ymax: 24, xlabel: 'month', ylabel: 'hours of light', xticks: MT, xfmt: mfmt, yticks: [0, 6, 12, 18, 24] }); P.clip(() => { P.vline(p.date, '#8FE8C0', [3, 3]); [[p.lat, '#FF9B95'], [p.south, '#FFC98A']].forEach(q => P.line(YR.map(d => [d, M.dayLength(q[0], M.sun(d, {}).dec)]), q[1], 2.2)); }); k.draw(P); return; }
    if (p.setup === 'solstice') { if (S.hr < 12) return wait('The noon heights of the whole year appear when the Sun has reached noon.'); const k = K.plotKey(g, [{ c: '#FFD36B', label: 'height of the noon Sun, one mark a week', dot: true }, { c: '#FFC94D', label: 'your date', dot: true }]), P = H(k, { xmin: 0, xmax: 365, ymin: 0, ymax: 92, xlabel: 'month', ylabel: 'degrees', xticks: MT, xfmt: mfmt, yticks: [0, 30, 60, 90] }); P.clip(() => { P.hline(90, g.alpha(T['text-3'], .6), [3, 3]); for (let d = 3; d < 365; d += 7) P.dot(d, Math.max(0, M.noonHeight(p.lat, M.sun(d, {}).dec)), 2.4, TCOL(d)); P.dot(p.date, Math.max(0, S.cur ? S.cur.noon : 0), 5.5, '#FFC94D', '#05080F'); }); k.draw(P); return; }
    const Q = read(p), done = S.hr >= 24, k = K.plotKey(g, [{ c: '#FF7A6B', label: 'Chicago, your model', dot: true }, { c: '#FFB45E', label: 'Sydney, your model', dot: true }, { c: '#8FA0C0', label: 'the real Earth', dash: [4, 3] }]), P = H(k, { xmin: -.4, xmax: 3.4, ymin: 7, ymax: 17, xlabel: '', ylabel: 'hours of light', xticks: [0, 1, 2, 3], xfmt: v => (['March', 'June', 'September', 'December'])[Math.round(v)] || '' }); P.clip(() => { P.line(Q.map((q, i) => [i, q.rc]), '#8FA0C0', 1.4, [4, 3]); P.line(Q.map((q, i) => [i, q.rs]), '#8FA0C0', 1.4, [4, 3]); if (done) Q.forEach((q, i) => { P.dot(i, q.c, 5, '#FF7A6B', q.okC ? '#5FE0A0' : '#05080F'); P.dot(i, q.s, 5, '#FFB45E', q.okS ? '#5FE0A0' : '#05080F'); }); }); k.draw(P);
  }
  const TILTS = {}, tiltCurve = p => { const k = p.stretch.toFixed(1) + p.peri + p.city; if (TILTS[k]) return TILTS[k]; const ks = Object.keys(TILTS); if (ks.length > 8) delete TILTS[ks[0]]; const a = []; for (let t = 0; t <= 60; t += 6) a.push([t, M.gap(M.climate(optOf(Object.assign({}, p, { lean: t }))), p.city).range]); return (TILTS[k] = a); };
  function plot2(S, g) {
    const p = whole(S), K = kit(), T = g.theme, H = (k, o) => g.Plot(Object.assign({ pad: { t: k.t }, xfmt: f0, yfmt: f0 }, o)).frame(), wait = t => { const c = g.ctx; c.clearRect(0, 0, g.w, g.h); c.fillStyle = T['text-3']; c.font = '500 13px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; K.wrapText(c, t, g.w / 2, g.h / 2, g.w - 60, 18); };
    if (p.setup === 'tilt') { if (S.adv < 365 || !S.found) { const o = optOf(p), k = K.plotKey(g, [{ c: '#8FE8C0', label: 'Sun to Earth' }]), n = Math.floor(S.adv), R = []; for (let i = 0; i <= n; i += 3) R.push([i, M.sun(mod(S.d - S.adv + i, 365), o).km]); const P = H(k, { xmin: 0, xmax: 365, ymin: Math.min(145, 149.6 * (1 - p.stretch / 100) - 3), ymax: Math.max(154, 149.6 * (1 + p.stretch / 100) + 3), xlabel: 'days gone by', ylabel: 'million km' }); P.clip(() => { if (R.length > 1) P.line(R, '#8FE8C0', 2.2); }); k.draw(P); return; } const C = tiltCurve(p), k = K.plotKey(g, [{ c: '#FFB27A', label: TOWN[p.city] + ': warmest minus coldest month' }, { c: '#FFC94D', label: 'your lean', dot: true }, { c: '#8FE8C0', label: 'the real lean, 23.4°', dash: [4, 3] }]), P = H(k, { xmin: 0, xmax: 60, ymin: 0, ymax: Math.max(40, Math.max(...C.map(q => q[1])) * 1.1), xlabel: 'lean of the Earth (°)', ylabel: '°C' }); P.clip(() => { P.vline(23.4, '#8FE8C0', [4, 3]); P.line(C, '#FFB27A', 2.2); if (p.lean <= 60) P.dot(p.lean, gapOf(p, p.city).range, 5, '#FFC94D', '#05080F'); }); k.draw(P); return; }
    if (p.setup === 'angle') { if (S.ta < 4) return wait('The light of every day of the year appears when the hoop has opened.'); const C = YR.map(d => { const s = M.sun(d, {}); return [d, M.dailyEnergy(p.lat, s.dec, s.r, !!p.air, 0)]; }), k = K.plotKey(g, [{ c: '#FFD36B', label: 'light caught in a whole day, ' + short(p) }, { c: '#FFC94D', label: 'your date', dot: true }]), P = H(k, { xmin: 0, xmax: 365, ymin: 0, ymax: p.air ? 10 : 14, xlabel: 'month', ylabel: 'heater-hours', xticks: MT, xfmt: mfmt }); P.clip(() => { P.line(C, '#FFD36B', 2.2); P.dot(p.date, lightOf(p).day, 5, '#FFC94D', '#05080F'); }); k.draw(P); return; }
    if (p.setup === 'hemispheres') { if (S.hr < 24) return wait('The temperatures at both pins appear when the Earth has turned once.'); const cl = clim(REAL), k = K.plotKey(g, [{ c: '#FF9B95', label: latName(p.lat) }, { c: '#FFC98A', label: latName(p.south) }]), A = YR.map(d => [d, M.coastTemp(cl, p.lat, d)]), B = YR.map(d => [d, M.coastTemp(cl, p.south, d)]), v = A.concat(B).map(q => q[1]), P = H(k, { xmin: 0, xmax: 365, ymin: Math.min(0, Math.floor(Math.min(...v) / 10) * 10), ymax: Math.max(30, Math.ceil(Math.max(...v) / 10) * 10), xlabel: 'month', ylabel: 'air by the sea (°C)', xticks: MT, xfmt: mfmt }); P.clip(() => { P.vline(p.date, '#8FE8C0', [3, 3]); P.line(A, '#FF9B95', 2.2); P.line(B, '#FFC98A', 2.2); }); k.draw(P); return; }
    if (p.setup === 'solstice') { if (S.hr < 24) return wait('The hours of light through the year appear at the end of the day.'); const k = K.plotKey(g, [{ c: '#8FE8C0', label: 'hours of light, ' + short(p) }, { c: '#FFC94D', label: 'your date', dot: true }]), P = H(k, { xmin: 0, xmax: 365, ymin: 0, ymax: 24, xlabel: 'month', ylabel: 'hours', xticks: MT, xfmt: mfmt, yticks: [0, 6, 12, 18, 24] }); P.clip(() => { P.hline(12, g.alpha(T['text-3'], .6), [3, 3]); P.line(YR.map(d => [d, M.dayLength(p.lat, M.sun(d, {}).dec)]), '#8FE8C0', 2.2); P.dot(p.date, S.cur ? S.cur.light : 0, 5, '#FFC94D', '#05080F'); }); k.draw(P); return; }
    if (S.hr < 24) return wait('A map of the room appears when the globes have turned once.'); const c = g.ctx, r = Math.min(g.w * .5, g.h) * .36, cx = g.w / 2, cy = g.h / 2 + 2, Q = read(p); c.clearRect(0, 0, g.w, g.h); c.strokeStyle = '#E8C547'; c.lineWidth = 1.5; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke(); c.fillStyle = '#FFE2A8'; c.beginPath(); c.arc(cx, cy, 9, 0, TAU); c.fill(); c.font = '600 11.5px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; ST.forEach((k, i) => { const a = stA(k) * RAD, x = cx + Math.cos(a) * r, y = cy - Math.sin(a) * r, d = p['g' + i] * RAD, w = Math.sin(p.mlean * RAD) * 52, ok = Q[i].okC && Q[i].okS; c.fillStyle = '#4F8FE8'; c.beginPath(); c.arc(x, y, 10, 0, TAU); c.fill(); c.strokeStyle = ok ? '#5FE0A0' : '#FF9B7A'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(d) * w, y - Math.sin(d) * w); c.stroke(); c.beginPath(); c.arc(x + Math.cos(d) * w, y - Math.sin(d) * w, 3.5, 0, TAU); c.fillStyle = ok ? '#5FE0A0' : '#FF9B7A'; c.fill(); c.fillStyle = T['text-2']; c.fillText(SNAME[k], x + Math.cos(a) * 46, y - Math.sin(a) * 22); }); c.fillStyle = T['text-3']; c.fillText('board wall', cx, 9); c.fillText('door wall', cx, g.h - 8);
  }
  const ptitle = (...a) => S => a[['tilt', 'angle', 'hemispheres', 'solstice', 'model'].indexOf(S.p.setup)];
  function readouts(S) {
    const p = whole(S);
    if (p.setup === 'tilt') { const a = gapOf(p, p.city), dn = S.adv >= 365, o = optOf(p); return [{ label: 'Date', value: dstr(S.d) }, { label: TOWN[p.city] + ' now', value: temp(p, p.city, S.d) > 45 ? 'over 45' : mn(temp(p, p.city, S.d), 1), unit: '°C', flag: 'accent' }, { label: 'Sun to Earth', value: f1(M.sun(S.d, o).km), unit: 'million km' }, { label: 'Warmest minus coldest month', value: dn ? f1(a.range) : '--', unit: '°C', hint: dn ? 'today: ' + f0(gapOf(REAL, p.city).range) : '' }, { label: 'Warmest month', value: dn ? MON[a.warm - 1] : '--' }]; }
    if (p.setup === 'angle') { const Q = lightOf(p, p.hour), ok = S.ta > 3.6; return [{ label: 'Sun’s height', value: Q.h > 0 || ok ? mn(Q.h, 1) : '--', unit: '°' }, { label: 'Ground lit by 1 m²', value: !ok ? '--' : Q.h <= 0 ? 'none' : Q.area > 20 ? '≈ ' + f0(Q.area) : f2(Q.area), unit: 'm²', flag: 'accent' }, { label: 'In the beam', value: ok ? f0(Q.beam) : '--', unit: 'W/m²' }, { label: 'On flat ground', value: ok ? f0(Q.flat) : '--', unit: 'W/m²' }, { label: 'Hours of light', value: Q.h > 0 || ok ? hmin(Q.light) : '--' }, { label: 'Light in the whole day', value: ok ? f1(Q.day) : '--', unit: 'heater-hours' }]; }
    if (p.setup === 'hemispheres') { const A = pinOf(p, p.lat), B = pinOf(p, p.south), k = S.hr >= 24, dk = Math.round(M.nearerBy(p.south, p.lat, A.dec) / 100) * 100; return [{ label: 'North: daylight', value: hmin(A.light) }, { label: 'South: daylight', value: k ? hmin(B.light) : '--', flag: 'accent' }, { label: 'Both added', value: k ? f1(A.light + B.light) : '--', unit: 'h' }, { label: 'Noon Sun, north and south', value: Math.max(0, A.h).toFixed(0) + '°' + (k ? ' and ' + Math.max(0, B.h).toFixed(0) + '°' : '') }, { label: (dk < 0 ? 'The north pin' : 'The south pin') + ' is nearer the Sun by', value: k ? thou(Math.abs(dk)) : '--', unit: 'km', hint: 'out of ' + f0(M.sun(p.date, {}).km) + ' million km' }]; }
    if (p.setup === 'solstice') { const C = S.cur || trailOf(p.lat, p.date), w = M.noonHeight(p.lat, M.sun(p.date + 7.5, {}).dec) - M.noonHeight(p.lat, M.sun(p.date + .5, {}).dec); return [{ label: 'Hour by the Sun', value: clock(S.hr) }, { label: 'Noon height', value: S.hr >= 12 ? (C.noon <= -.83 ? 'below' : f1(C.noon)) : '--', unit: C.noon <= -.83 ? '' : '°', flag: 'accent' }, { label: 'From straight overhead', value: S.hr >= 12 ? f1(Math.min(180, 90 - C.noon)) : '--', unit: '°' }, { label: 'Hours of light', value: S.hr >= 24 ? hmin(C.light) : '--' }, { label: 'Noon Sun a week later', value: S.hr >= 12 ? (Math.abs(w) < .05 ? 'the same' : f1(Math.abs(w)) + '°') : '--', unit: Math.abs(w) < .05 || S.hr < 12 ? '' : w > 0 ? 'higher' : 'lower' }]; }
    const Q = read(p), d = S.hr >= 24; return [{ label: 'Readings that match', value: d ? matches(p) + ' of 8' : '--', flag: matches(p) === 8 && d ? 'ok' : 'accent' }].concat(ST.map((k, i) => ({ label: SNAME[k] + ' globe leans', value: f0(p['g' + i]) + '°', hint: d ? f1(Q[i].c) + ' h and ' + f1(Q[i].s) + ' h' : '' })));
  }
  function equation(S) {
    const p = whole(S), E = L.E, eq = ' ' + E.op('=') + ' ';
    if (p.setup === 'tilt') { const o = optOf(p); return 'farthest − nearest' + eq + E.n(f1(M.sun(marksOf(p).far, o).km)) + ' − ' + E.n(f1(M.sun(marksOf(p).near, o).km)) + eq + E.n(f1(M.sun(marksOf(p).far, o).km - M.sun(marksOf(p).near, o).km), 'million km') + ';  lean ' + E.n(f1(p.lean) + '°'); }
    if (p.setup === 'angle') { const Q = lightOf(p, p.hour), k = S.ta > 3.6; return 'light on flat ground' + eq + E.frac('light in the beam', 'ground it covers') + eq + (k && Q.h > 0 ? E.frac(E.n(f0(Q.beam), 'W'), E.n(f2(Q.area), 'm²')) + eq + E.n(f0(Q.flat), 'W/m²') : '…') + ',  ground' + eq + E.frac('1', 'sin(height)'); }
    if (p.setup === 'hemispheres') { const A = pinOf(p, p.lat), B = pinOf(p, p.south); return 'shadow' + eq + E.frac('stick', 'tan(height)') + ':  north ' + E.n(A.h > 0 ? f2(A.shadow) : 'none', 'm') + ',  south ' + E.n(S.hr >= 24 ? (B.h > 0 ? f2(B.shadow) : 'none') : '…', 'm'); }
    if (p.setup === 'solstice') { const C = S.cur || trailOf(p.lat, p.date); return 'noon height' + eq + '90° − (your latitude − the Sun’s latitude)' + eq + '90° − (' + E.n(mn(p.lat, 1) + '°') + ' − ' + E.n(mn(C.dec, 1) + '°') + ')' + eq + E.n(S.hr >= 12 ? mn(C.noon, 1) + '°' : '…'); }
    return 'Sun’s latitude at each stop' + eq + ST.map((k, i) => SNAME[k].slice(0, 3) + ' ' + E.n(S.hr >= 24 ? mn(read(p)[i].dec, 0) + '°' : '…')).join(', ');
  }

  /* ============================================================
     THE LAB
     ============================================================ */
  const is = (...k) => S => k.includes(S.p.setup), dateFmt = v => dstr(Math.round(v));
  const SETUPS = [{ value: 'tilt', label: 'Two suspects: lean or distance?', teaches: ['E2.1'] }, { value: 'angle', label: 'One square metre of Sun', teaches: ['E2.2'] }, { value: 'hemispheres', label: 'Two pins, one Earth', teaches: ['E2.3'] }, { value: 'solstice', label: 'Trace the Sun on a dome', teaches: ['E2.4'] }, { value: 'model', label: 'Build the seasons', teaches: ['E2.5'] }];
  const DATES = [{ key: 'date', label: 'Date', min: 0, max: 364, step: 1, fmt: dateFmt }];
  const wallAll = d => ({ g0: d, g1: d, g2: d, g3: d });
  L.register({
    id: 'g8e-seasons', grade: 8, unit: '8E', topics: ['E2'], subject: 'earth', chapter: 'Space Systems and Deep Time',
    name: 'Seasons', exams: ['NGSS MS-ESS1-1', 'CAST'], weight: 'Core model', is3D: true, autoplay: true, bloom: false,
    stageHint: S => ({ tilt: 'Drag to turn the view · gold rings: lean, stretch, date', angle: 'Drag to walk round · gold ring: the height of the Sun', hemispheres: 'Drag to turn the view · gold rings: the pins' + (window.innerWidth < 640 ? '' : ' and the date'), solstice: S.p.inside === 'sky' ? 'Drag to look round the sky' : 'Drag to turn the dome · gold ring: the noon Sun', model: 'Drag to walk round · gold rings: which way each globe leans' })[S.p.setup],
    lede: 'Is it summer because we are closer to the Sun? Two suspects, the lean of the Earth and its distance: change one at a time and let a year run. Then catch exactly one square metre of sunlight on a playground, put a pin in each half of the Earth, watch the midnight Sun ring the sky over the frozen sea at <b>Utqiaġvik</b>, and build the seasons yourself with a lamp and four globes.',
    predict: PREDICT, plain: S => PLAIN[S.p.setup](S),
    params: preset({ lean: 0 }),
    presets: [
      { name: 'Stand the Earth up', params: preset({ lean: 0 }) }, { name: 'The real Earth', params: preset({}) }, { name: 'No lean, and a stretched path', params: preset({ lean: 0, stretch: 20 }) }, { name: 'An Earth that leans like Uranus', params: preset({ lean: 98 }) }, { name: 'An Earth with the lean and path of Mars', params: preset({ lean: 25, stretch: 9.3 }) },
      { name: 'Los Angeles, 21 December', params: preset({ setup: 'angle' }) }, { name: 'Los Angeles, 21 June', params: preset({ setup: 'angle', date: D.jun }) }, { name: 'Catch a whole December day', params: preset({ setup: 'angle', dayrun: true }) }, { name: 'The North Pole in June, above the air', params: preset({ setup: 'angle', date: D.jun, place: 'pole', lat: 90, air: false, dayrun: true }) },
      { name: 'Christmas in Los Angeles and Sydney', params: preset({ setup: 'hemispheres' }) }, { name: 'The same two pins in June', params: preset({ setup: 'hemispheres', date: D.jun }) },
      { name: 'Los Angeles in June', params: preset({ setup: 'solstice' }) }, { name: 'Utqiaġvik, Alaska, 21 June', params: preset({ setup: 'solstice', place: 'utq', lat: 71.29, inside: 'sky' }) }, { name: 'Quito, 20 March', params: preset({ setup: 'solstice', place: 'quito', lat: -.18, date: D.mar }) },
      { name: 'The classmate’s model', params: preset({ setup: 'model' }) }, { name: 'Four globes that stand up straight', params: preset({ setup: 'model', mlean: 0 }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, options: SETUPS }] },
      { group: 'The two suspects', when: is('tilt'), items: [{ key: 'lean', label: 'Lean of the Earth', min: 0, max: 98, step: .1, unit: '°', fmt: f1 }, { key: 'stretch', label: 'Stretch of the path', min: 0, max: 20, step: .1, unit: '%', fmt: f1 }, { key: 'peri', type: 'select', label: 'Nearest the Sun in', restructure: false, options: [{ value: 'jan', label: 'January (real)' }, { value: 'jul', label: 'July' }] }] },
      { group: 'The year', when: is('tilt'), items: [{ key: 'city', type: 'select', label: 'Thermometer in', restructure: false, options: Object.keys(TOWN).map(k => ({ value: k, label: TOWN[k] })) }].concat(DATES, [{ key: 'run', type: 'toggle', label: 'Run a year' }]) },
      { group: 'Where and when', when: is('angle', 'solstice'), items: [{ key: 'place', type: 'select', label: 'Place', restructure: true, options: Object.keys(PLACE).map(k => ({ value: k, label: PLACE[k].name[0].toUpperCase() + PLACE[k].name.slice(1) })).concat([{ value: 'free', label: 'The latitude below' }]) }, { key: 'lat', label: 'Latitude', min: -90, max: 90, step: .01, unit: '°', fmt: v => mn(v, 0) }].concat(DATES) },
      { group: 'The light', when: is('angle'), items: [{ key: 'hour', label: 'Hour by the Sun', min: 0, max: 24, step: .1, fmt: clock, when: S => !S.p.dayrun }, { key: 'dayrun', type: 'toggle', label: 'Run the whole day' }, { key: 'air', type: 'toggle', label: 'Air above the playground' }, { key: 'chalk', type: 'toggle', label: 'Chalk outline of midsummer', display: true }] },
      { group: 'The pins', when: is('hemispheres'), items: [{ key: 'lat', label: 'Northern pin', min: 0, max: 90, step: .01, fmt: latName }, { key: 'south', label: 'Southern pin', min: -90, max: 0, step: .01, fmt: latName }, { key: 'lock', type: 'toggle', label: 'Mirror the pins (up to 60°)' }] },
      { group: 'The day', when: is('hemispheres'), items: DATES.concat([{ key: 'spin', type: 'toggle', label: 'Let the Earth turn' }, { key: 'from', type: 'select', label: 'Look from', display: true, options: [{ value: 'side', label: 'The side' }, { value: 'sun', label: 'The Sun' }] }]) },
      { group: 'The dome', when: is('solstice'), items: [{ key: 'inside', type: 'select', label: 'Big picture', display: true, options: [{ value: 'dome', label: 'The dome' }, { value: 'sky', label: 'Inside, looking up' }] }] },
      { group: 'Which way each globe leans', when: is('model'), items: ST.map((k, i) => ({ key: 'g' + i, label: SNAME[k], min: 0, max: 355, step: 5, fmt: v => ({ 0: 'window wall', 90: 'board wall', 180: 'shelf wall', 270: 'door wall' })[Math.round(v)] || f0(v) + '°' })) },
      { group: 'The model', when: is('model'), items: [{ key: 'mlean', label: 'Lean of all four', min: 0, max: 45, step: .1, unit: '°', fmt: f1 }, { key: 'lamp', type: 'toggle', label: 'Lamp on' }, { key: 'pick', type: 'select', label: 'Look closely at', display: true, options: ST.map(k => ({ value: k, label: SNAME[k] })) }] }
    ],
    setup, step, drawStage, onDrag, onPointer,
    plots: [{ title: ptitle('Temperature through the year', 'Light on flat ground through the day', 'Hours of light through the year', 'How high the noon Sun stands', 'Your eight readings'), draw: plot1 }, { title: S => S.p.setup === 'tilt' ? (S.adv >= 365 && S.found ? 'What if it leaned less, or more?' : 'How far away is the Sun?') : ptitle('', 'Light caught in a whole day', 'Temperature at the two pins', 'Hours of light', 'The room from above')(S), draw: plot2 }],
    readouts, equation,
    eqNote: S => ({ tilt: 'Five million km sounds a lot. It is only 3.4 % of the distance.', angle: 'The height is the angle between the Sun and the ground.', hemispheres: 'The height is the angle of the noon Sun above the ground.', solstice: 'The Sun’s latitude is the place where it is straight overhead: from 23.4° south to 23.4° north.', model: matches(S.p) === 8 ? 'The real numbers are 0°, +23°, 0° and −23°.' : 'A globe that leans toward the lamp has a plus, one that leans away has a minus.' })[S.p.setup],
    problems: [
      { source: 'NGSS MS-ESS1-1 · CAST pattern: testing a claim', q: 'On 3 January the Earth is 147.1 million km from the Sun and Chicago is near its coldest. On 6 July it is 152.1 million km away and Chicago is near its hottest. A student claims: “Earth is warmest where it is nearest.” How many million km farther away is the Earth in July?', params: preset({}), predict: { label: 'farther in July by', unit: 'million km', tol: .02 }, measure: () => M.sun(M.marks({}).far, {}).km - M.sun(M.marks({}).near, {}).km, working: '152.1 − 147.1 = <b>5.0</b> million km. Chicago is about 27 °C warmer when the Earth is farther away, so distance cannot be the cause.' },
      { source: 'NGSS MS-ESS1-1 · CAST pattern: analysing data', q: 'Noon in Los Angeles, 21 December. A beam carrying 817 watts through each square metre is spread over 1.86 m² of flat ground. How many watts reach each square metre of ground?', params: preset({ setup: 'angle' }), predict: { label: 'on flat ground', unit: 'W/m²', tol: .02 }, measure: S => lightOf(S.p).flat, working: '817 ÷ 1.86 = <b>439 W/m²</b>. In June it is 903. The Sun does not send out less in winter: the same light is spread over more ground.' },
      { source: 'NGSS MS-ESS1-1 · CAST pattern: comparing evidence', q: 'On 21 December Los Angeles has 9 h 53 min of daylight. Sydney, just as far south, has 14 h 25 min. How many hours of daylight do the two have when you add them up?', params: preset({ setup: 'hemispheres' }), predict: { label: 'both added', unit: 'hours', tol: .01 }, measure: S => pinOf(S.p, S.p.lat).light + pinOf(S.p, S.p.south).light, working: '9 h 53 min + 14 h 25 min = 24 h 18 min, or <b>24.3 hours</b>. What one half gains, the other loses. The extra minutes come from the air, which bends sunlight round the edge of the Earth, and from the width of the Sun.' },
      { source: 'NGSS MS-ESS1-1 · CAST pattern: finding a pattern', q: 'Noon heights of the Sun in Los Angeles: 13 March 53.3°, 20 March 56.0°, 27 March 58.8°; 14 June 79.2°, 21 June 79.4°, 28 June 79.2°. By how many degrees did the noon Sun climb in the two weeks of March?', params: preset({ setup: 'solstice', date: D.mar }), predict: { label: 'climb in two weeks', unit: '°', tol: .03 }, measure: S => { const h = d => M.noonHeight(S.p.lat, M.sun(M.noonAt(d, PLACE.la.lon), {}).dec); return h(D.mar + 7) - h(D.mar - 7); }, working: '58.8 − 53.3 = <b>5.5°</b>. In the two weeks of June it gained nothing. That is what solstice means: the Sun stands still.' },
      { source: 'NGSS MS-ESS1-1 · CAST pattern: evaluating a model', q: 'A student’s four globes all lean toward the lamp, and the sensors give Chicago 15.2 hours of light each time. The real Chicago gets 12.2, 15.2, 12.1 and 9.1 hours. How many of the four readings agree?', params: preset({ setup: 'model' }), predict: { label: 'readings that agree', unit: '', tol: .01 }, measure: S => read(S.p).filter(q => q.okC).length, working: 'Only June agrees: <b>1</b>. Every globe must lean the same way in the room, so that by December it leans away from the lamp.' }
    ],
    walkthrough: [
      { title: 'Stand the Earth up', ask: 'The Earth now has no lean at all. After a year, how will the line for Chicago look on the graph?', reveal: '<b>Almost flat.</b> The gap shrinks from 27 °C to about 2 °C, and its warm end is in January, when the Earth is nearest.', params: preset({ lean: 0 }) },
      { title: 'Make the wrong idea true', ask: 'No lean, and the path stretched by 20 %. Will Chicago and Sydney still have opposite seasons?', reveal: '<b>No: both are warm in January.</b> If distance made the seasons, the whole Earth would have summer at once. It does not.', params: preset({ lean: 0, stretch: 20 }) },
      { title: 'December light', ask: 'At noon in December, a square metre of light covers 1.86 m² of ground in Los Angeles. Is that the only reason why winter is weak?', reveal: '<b>No. The day is short too.</b> The glass column catches 2.5 heater-hours in the whole day, against 7.3 in June.', params: preset({ setup: 'angle', dayrun: true }) },
      { title: 'Christmas on the beach', ask: 'In which direction does the noon shadow point in Sydney?', reveal: '<b>South.</b> In Sydney the noon Sun stands in the north. In Los Angeles it stands in the south.', params: preset({ setup: 'hemispheres' }) },
      { title: 'The Sun that will not set', ask: 'You are in Utqiaġvik, Alaska, on 21 June. Where is the Sun at midnight?', reveal: '<b>Low in the north, about 5° up.</b> It goes all the way round the sky without setting, from about 11 May to 1 August.', params: preset({ setup: 'solstice', place: 'utq', lat: 71.29, inside: 'sky' }) },
      { title: 'A second build', ask: 'Now all four globes lean at the window wall. Will the seasons be right?', reveal: '<b>Real seasons, in the wrong months.</b> Turn all four together, always at one wall, until the readings turn green.', params: preset(Object.assign({ setup: 'model' }, wallAll(0))) }
    ],
    quiz: [
      { q: 'Why is it warmer in summer?', options: ['The Earth is closer to the Sun', 'The Sun burns hotter', 'Our half of the Earth leans toward the Sun, so the Sun is higher and the days are longer', 'The Earth spins faster'], answer: 2, why: 'A higher Sun puts more light on each square metre, and longer days give it more time.' },
      { q: 'When is the Earth nearest the Sun?', options: ['In early January', 'In early July', 'On 21 June', 'It is always the same distance'], answer: 0, why: 'On about 3 January. In the north that is the middle of winter.' },
      { q: 'It is winter in Chicago. In Sydney it is…', options: ['winter too', 'summer', 'always summer', 'spring'], answer: 1, why: 'When the north leans away from the Sun, the south leans toward it.' },
      { q: 'What happens at a solstice?', options: ['The Sun is overhead everywhere', 'Day and night are equal', 'The noon Sun reaches its highest or lowest point of the year and turns back', 'The Earth stops leaning'], answer: 2, why: 'The noon height changes fast in March, and hardly at all in late June.' },
      { q: 'As the Earth goes round the Sun, its lean…', options: ['swings round to face the Sun', 'always points the same way among the stars', 'grows and shrinks', 'flips over twice a year'], answer: 1, why: 'The pole points near the North Star all year. That is why each half takes its turn at leaning toward the Sun.' }
    ],
    notes: '<b>Where this shows up.</b><ul><li><b>Solar panels</b> are tilted to face the noon Sun, so that the light on them is not spread out.</li><li><b>Farmers</b> plant by the hours of light, not only by warmth.</li><li><b>Mars</b> leans 25° and has seasons too, almost twice as long as ours.</li></ul><b>What the lab leaves out.</b> Hours are sun time, not clock time. Sunrise counts the top edge of the Sun and the bending of light by the air. Temperatures come from a model of light, land, sea and heat carried by wind and water, set to today’s Earth; for the four cities it is within about 2 °C of real monthly means. For an Earth that leans or moves differently it shows the direction and the rough size of the change, not a forecast. The light on the ground is the direct beam under a clear sky.<br><b>Pictures.</b> Earth: NASA Blue Marble. Clouds: Solar System Scope, CC BY 4.0. Stars: Yale Bright Star Catalogue.<div class="pyq"><em>Misconception to catch</em> “It is summer because the Earth is closer to the Sun.” We are nearest in January. Seasons come from the lean, which gives each half a higher Sun and longer days in turn.</div>'
  });
  L.models = L.models || {};
  L.models['g8e-seasons'] = { GOAL, BASE: () => preset({}), preset, SETUPS, M: () => M, lightOf, pinOf, trailOf, read, matches, BUILD, gapOf, temp, setup, step, sameLight, areaBand, upAll, optOf, PREDICT, D: () => D, toLamp };
})(window.InsightLab);
