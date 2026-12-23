/* ============================================================
   GRADE 6 · UNIT D · WATER, ATMOSPHERE AND WEATHER
   6D-3  The Weather Station
   (D3.1 Temperature; D3.2 Air pressure and the barometer; D3.3 Humidity
    and dew point; D3.4 Precipitation; D3.5 Wind: speed and direction;
    D3.6 Reading a weather station together)

     temperature — one thermometer carried between a lawn in the Sun, a
                   tree's shade and a louvred screen: a 10 mm bulb whose
                   sunlight, air and infrared are balanced in watts.
     barometer   — a metal box that swells by less than a hair; a smooth
                   round low steered past the hut, or the hut pulled uphill.
     humidity    — a steel can cooled with ice until the room's vapour
                   settles on it; two thermometers whirled, one in a wet sock.
     precipitation — a gauge sunk level with the lawn beside a vessel whose
                   mouth, shape and post are the student's.
     wind        — a vane, three cups, and a balloon to send through a hoop.
     station     — four computed days (not records), read with the shutters
                   shut, from the traces of the last twelve hours.
   Registration and every model load without a page (the tests run them in a
   bare VM); only the drawing uses window.GL3, A3 and KITMS.

   Where a number comes from:
     [W2] [W4] [W5] [W6]  WMO-No. 8, Guide to Instruments and Methods of Observation, Vol. I, ch. 2, 4, 5, 6 (preliminary 2018 text)
     [H10]  Harrison 2010, Q. J. R. Meteorol. Soc., 10.1002/qj.537 (its abstract)
     [HW]   Harrison & Wood 2012, Q. J. R. Meteorol. Soc. (author's copy, University of Reading)
     [AL]   Adam & Lettenmaier 2002, Univ. of Washington Water Resources Tech. Rep. 171, table of the regressions of
            Goodison, Louie & Yang 1998 (WMO/TD-No. 872); the report itself could not be opened
     [K17]  Kochendorfer et al. 2017, Hydrol. Earth Syst. Sci. 21, 3525, table 3
     [MD]   Muchan & Dixon 2019, Hydrology Research 50, 1564
     [N]    Hersey, NACA Report 165 (1923), Diaphragms for Aeronautic Instruments, table II (NTRS 19930091231)
     "textbook" = a standard relation or property; "estimate" = no source was found, a believable value was chosen
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
  const kit = () => window.KITMS;

  const RAD = Math.PI / 180, SIG = 5.670374e-8, G0 = 9.80665, RHO = 1.2, CP = 1005, RV = 461.5;      // Stefan–Boltzmann; gravity; air near the ground kg/m³, J/(kg·K); gas constant of vapour J/(kg·K)
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const logis = x => 1 / (1 + Math.exp(-x));
  const wrap = a => ((a % 360) + 360) % 360, turnOf = (a, b) => wrap(b - a + 180) - 180;             // degrees from a to b, −180…180, clockwise positive

  /* ============================================================
     DAMP AIR
     ============================================================ */
  const es = Tc => 611.21 * Math.exp((18.678 - Tc / 234.5) * (Tc / (257.14 + Tc)));                    // Pa: the most vapour pressure air can hold over water (Buck 1981, 1996 constants)
  function dewOf(e) { if (e <= 1) return -60; let lo = -60, hi = 60; for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; if (es(m) > e) hi = m; else lo = m; } return (lo + hi) / 2; }   // °C, from Pa
  const rhOf = (T, Td) => 100 * es(Td) / es(T);                                                          // %
  const vapOf = (T, rh) => 1000 * rh / 100 * es(T) / (RV * (T + 273.15));                              // g of vapour in a cubic metre
  const satOf = T => vapOf(T, 100);
  const dewAt = (T, rh) => dewOf(rh / 100 * es(T));

  /* air round small things */
  const nuAir = T => 1.516e-5 * Math.pow((T + 273.15) / 293.15, 1.76), kAir = T => 0.0257 * Math.pow((T + 273.15) / 293.15, 0.86), PR = 0.71;   // m²/s, W/(m·K): textbook, 20 °C values
  const hSphere = (u, D, T) => (2 + 0.6 * Math.sqrt(u * D / nuAir(T)) * Math.cbrt(PR)) * kAir(T) / D;      // W/(m²·K): Ranz & Marshall 1952
  function hWire(u, D, T) { const Re = u * D / nuAir(T); return (0.3 + 0.62 * Math.sqrt(Re) * Math.cbrt(PR) / Math.pow(1 + Math.pow(0.4 / PR, 2 / 3), 0.25) * Math.pow(1 + Math.pow(Re / 282000, 0.625), 0.8)) * kAir(T) / D; }   // Churchill & Bernstein 1977

  /* ============================================================
     TEMPERATURE — p: { air °C, sun W/m² on level ground, wind m/s, bulb, place: 'sun' | 'shade' | 'screen' }
     ============================================================ */
  const BULB = { D: 0.010, rhoc: 1.9e6 };                          // m; J/(m³·K): alcohol 1.93, glass 1.85 million (textbook)
  BULB.A = Math.PI * BULB.D * BULB.D; BULB.C = BULB.rhoc * Math.PI * Math.pow(BULB.D, 3) / 6;            // m²; 0.99 J/K
  const BULBS = {                                                 // the share of sunlight taken in; of infrared
    clear: { name: 'clear glass', alpha: 0.30, eps: 0.93 },     // 0.30: estimate, for glass and dyed alcohol; glass 0.92–0.94 in infrared (Engineering ToolBox)
    white: { name: 'painted white', alpha: 0.25, eps: 0.90 },   // white paint 0.25–0.4, matt black 0.95 (Engineering ToolBox)
    black: { name: 'painted black', alpha: 0.95, eps: 0.95 }
  };
  const PLACES = { sun: 'the open lawn', shade: 'the shade of a tree', screen: 'the white screen' };
  const LAWN = { el: 60, albedo: 0.23, warm: 10, rh: 50 };           // the Sun's height °; grass gives back 0.23 (textbook); sunlit grass is 10 °C warmer than the air under 1,000 W/m² (estimate); % humidity for the sky's infrared
  const TREE = { through: 0.03, side: 0.02 };                      // a horse chestnut in full leaf lets 0.03 through (Takács et al. 2016, Hung. Geogr. Bull. 65, 155); it sees a little of the sunlit lawn (estimate)
  const SCREEN = { warm: 0.75, u: 0.25, uMin: 0.05, light: 0.003 };       // the air in it: up to 0.87 °C warmer in a calm, usually within 0.05 [H10]; its wind several times less than outside [HW]; stray light: estimate
  /* how much of the sunlight on level ground comes scattered, from the whole sky: Erbs, Klein & Duffie 1982 */
  function scattered(S) { const k = S / (1361 * Math.sin(LAWN.el * RAD)); return k <= 0.22 ? 1 - 0.09 * k : k <= 0.8 ? 0.9511 - 0.1604 * k + 4.388 * k * k - 16.638 * k * k * k + 12.336 * Math.pow(k, 4) : 0.165; }
  /* what reaches one square metre of a small ball, averaged over its surface: sunlight, infrared; the air and the wind that touch it */
  function around(p) {
    const S = p.sun, d = scattered(S), Ta = p.air, bb = Math.pow(Ta + 273.15, 4) * SIG;
    const open = ((1 - d) * S / Math.sin(LAWN.el * RAD) + 2 * d * S + 2 * LAWN.albedo * S) / 4;           // the beam falls on the ball's disc; light from half of all directions counts twice; a ball has four discs of surface
    if (p.place === 'sun') {
      const clear = clamp(S / 1000, 0, 1), e = LAWN.rh / 100 * es(Ta) / 100, esky = 1.24 * Math.pow(e / (Ta + 273.15), 1 / 7);    // a clear sky's infrared: Brutsaert 1975, e in hPa. Under thick cloud everything round the bulb is as warm as the air
      return { light: open, ir: bb * (0.5 * (1 - clear * (1 - esky)) + 0.5 * Math.pow(1 + LAWN.warm * S / 1000 / (Ta + 273.15), 4)), Ta, u: p.wind };
    }
    if (p.place === 'shade') return { light: S * (2 * TREE.through * (1 + LAWN.albedo) + 2 * LAWN.albedo * TREE.side) / 4, ir: bb, Ta, u: p.wind };
    const w = SCREEN.warm * S / 1000 / (1 + p.wind / 0.5);          // the screen's slats warm the air that drifts through them; a wind sweeps it out
    return { light: SCREEN.light * S, ir: SIG * Math.pow(Ta + w + 273.15, 4), Ta: Ta + w, u: Math.max(SCREEN.uMin, SCREEN.u * p.wind) };
  }
  /* watts through the whole bulb at temperature Tb: in from sunlight, out to the air, out as infrared (more sent than received); what is left warms it */
  function flows(p, Tb) {
    const E = around(p), B = BULBS[p.bulb], h = hSphere(E.u, BULB.D, E.Ta), sun = B.alpha * E.light * BULB.A, air = h * (Tb - E.Ta) * BULB.A, ir = B.eps * (SIG * Math.pow(Tb + 273.15, 4) - E.ir) * BULB.A;
    return { sun, air, ir, net: sun - air - ir, h };
  }
  function bulbState(p) {                                         // where it settles
    let lo = p.air - 30, hi = p.air + 60; for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (flows(p, m).net > 0) lo = m; else hi = m; }
    const T = (lo + hi) / 2, F = flows(p, T), hr = 4 * BULBS[p.bulb].eps * SIG * Math.pow(T + 273.15, 3), tau = BULB.C / ((F.h + hr) * BULB.A);
    return { T, over: T - p.air, tau, settle: 3 * tau, sun: F.sun, airW: F.air, ir: F.ir, h: F.h };                   // settle: s until 95 % of the way
  }
  const bulbStart = p => ({ T: p.air, t: 0, Qsun: 0, Qair: 0, Qir: 0, E: 0 });                         // it starts at the air's temperature; joules since
  function bulbStep(b, p, dt) {
    const n = Math.max(1, Math.ceil(dt / 0.5)), h = dt / n;
    for (let k = 0; k < n; k++) { const F = flows(p, b.T); b.T += F.net * h / BULB.C; b.Qsun += F.sun * h; b.Qair += F.air * h; b.Qir += F.ir * h; b.E += F.net * h; }
    b.t += dt; return b;
  }
  /* a platinum wire 0.025 mm thick, as in open-wire thermometers: under 0.07 °C for each 100 W/m² in more than 1 m/s [W2] */
  const WIRE = { D: 2.5e-5, alpha: 0.4 };                          // it takes in 0.4 of the sunlight: estimate
  const wireOver = p => { const E = around(p); return WIRE.alpha * E.light / hWire(E.u, WIRE.D, E.Ta) + (E.Ta - p.air); };       // °C above the air
  const T_EDGE = [1, 5];                                       // °C: "the same" is within 1; "a lot" is over 5
  const tempAnswer = p => { const o = bulbState(p).over; return Math.abs(o) < T_EDGE[0] ? 'same' : o < 0 ? 'below' : o <= T_EDGE[1] ? 'bit' : 'lot'; };
  const tempDone = (b, p) => Math.abs(b.T - bulbState(p).T) < 0.15;

  /* ============================================================
     BAROMETER — storm p: { Pc hPa, d km, side: 'north' | 'south' }, t hours, 0 = nearest. hill: H metres
     ============================================================ */
  const stationP = (Psl, z, Tc) => Psl * Math.pow(1 - 0.0065 * z / (Tc + 273.15), 5.2559);             // hPa at z metres, Tc at the sea (U.S. Standard Atmosphere 1976)
  const LOW = { P0: 1015, V: 45, low: 400, high: 900, f: 2 * 7.2921e-5 * Math.sin(45 * RAD), drag: 0.6, inn: 25, lead: 150, half: 24 };
  // hPa far away; km/h; km from the centre to the steepest slope; Coriolis at 45° N; wind at 10 m ÷ free wind, and degrees it turns inward, over land; km the cloud runs ahead; h either side of the nearest point.
  // V, sizes, drag, inn and lead are estimates. A high is broad for a reason: a narrow one of 1035 hPa could not hold its air (gradient wind)
  function storm(p, t) {
    const A = p.Pc - LOW.P0, s = A < 0 ? LOW.low : LOW.high, x = LOW.V * t, y = (p.side === 'south' ? -1 : 1) * p.d, r = Math.hypot(x, y), g = Math.exp(-r * r / (2 * s * s));
    const P = LOW.P0 + A * g, rm = Math.max(1, r) * 1000, G = Math.abs(A) * 100 * rm / Math.pow(s * 1000, 2) * g / RHO;                     // m/s²: the push down the pressure slope
    const f = LOW.f, V = A < 0 ? rm / 2 * (Math.sqrt(f * f + 4 * G / rm) - f) : rm / 2 * (f - Math.sqrt(Math.max(0, f * f - 4 * G / rm)));       // gradient wind
    // from the centre to the hut (−x, −y); the air circles a low anticlockwise and a high clockwise, and friction turns it toward lower pressure
    const ex = r > 0.5 ? -x / r : 0, ey = r > 0.5 ? -y / r : -1, q = A < 0 ? 1 : -1, ca = Math.cos(LOW.inn * RAD), sa = Math.sin(LOW.inn * RAD);
    const vx = q * (-ey * ca - ex * sa), vy = q * (ex * ca - ey * sa);
    const a = A < 0 ? -A * Math.exp(-(Math.pow(x + LOW.lead, 2) + y * y) / (2 * s * s)) : 0;                                      // the cloud lies ahead of the low, round its warm side
    return { P, x, y, r, u: LOW.drag * V, dir: wrap(Math.atan2(-vx, -vy) / RAD), cloud: A < 0 ? 0.2 + 0.8 * smooth(1, 12, a) : 0.2 * (1 - smooth(0, 10, A * g)), rain: 6 * smooth(8, 32, a) };        // hPa, km, m/s, ° it blows from, 0…1, mm/h
  }
  const trend3 = (p, t) => storm(p, t).P - storm(p, t - 3).P;          // hPa in three hours
  /* the box: one capsule 50 mm across. [N] gives a 50 mm capsule 0.70 mm over 20,000 ft (1.3 µm for each hPa) and a 45 mm pair 4.1 mm over 6,000 m (3.8 µm for each capsule) */
  const BOX = { perHPa: 0.002, D: 50, draw: 200, lo: 950, hi: 1050, deg: 2.7 };                                                        // mm; mm; times larger than life; the dial's ends hPa; degrees for each hPa
  const swell = P => (LOW.P0 - P) * BOX.perHPa;                  // mm thicker than at 1015 hPa
  const needle = P => (clamp(P, BOX.lo, BOX.hi) - 1000) * BOX.deg;     // degrees clockwise from the top: ±135
  const WORDS = [[948, 'STORMY'], [982, 'RAIN'], [999, 'CHANGE'], [1016, 'FAIR'], [1050, 'VERY DRY']];      // five of the seven words on the old dials, at 28, 29, 29½, 30 and 31 inches of mercury (the places by custom; no source opened)
  const wordOf = P => WORDS.reduce((b, w) => Math.abs(w[0] - P) < Math.abs(b[0] - P) ? w : b)[1];
  const P_EDGE = 3;                                             // hPa: 8° on the dial; less is "hardly moves"
  const baroMove = p => p.job === 'hill' ? stationP(LOW.P0, p.H, 15) - LOW.P0 : storm(p, 0).P - storm(p, -LOW.half).P;
  const baroAnswer = p => { const m = baroMove(p); return Math.abs(m) < P_EDGE ? 'still' : p.job === 'hill' ? 'stay' : m < 0 ? 'dip' : 'bump'; };

  /* ============================================================
     HUMIDITY — a steel can and ice; p: { room °C, rh % }
     ============================================================ */
  const CW = 4186, LF = 334000, LV = T => 2.501e6 - 2361 * T;                                            // J/(kg·K); J/kg to melt; J/kg to evaporate at T °C (textbook)
  const TIN = { r: 0.04, h: 0.12, m: 0.0688, c: 460, water: 0.300, cube: 0.010, max: 16, eps: 0.15 };     // m, m, kg of steel sheet 0.25 mm thick, J/(kg·K), kg, kg, cubes at most; bare steel's infrared (estimate)
  const FOG = { see: 0.1, full: 2, run: 100, wait: 300 };                      // g/m²: the first haze on bright steel, a white wall, drops that run (all estimates: droplets 1 µm in radius over a sixth of the wall weigh 0.1); s to wait at ice temperature before saying "never"
  const DRAFT = 4;                                              // W/(m²·K): the least a room's air carries (estimate)
  const hSide = (dT, H) => Math.max(DRAFT, 1.42 * Math.pow(Math.abs(dT) / H, 0.25));                      // still air on an upright wall (textbook)
  const hVap = h => h / (RHO * CP * Math.pow(0.85, 2 / 3));     // m/s: vapour is carried as heat is (Lewis)
  const wetH = C => (C.mw + C.ice.reduce((s, m) => s + m, 0)) / (1000 * Math.PI * TIN.r * TIN.r);        // m of water; floating ice counts as the water it will be
  const wetA = C => TAU * TIN.r * wetH(C);                       // m² of wall with cold water behind it: here the fog comes
  const canStart = p => ({ t: 0, mw: TIN.water, Tw: p.room, Ts: p.room, ice: [], dew: 0, ran: 0, cubes: 0, came: 0, Qair: 0, Qdew: 0, Qran: 0, cold: 0, first: null, fogAt: null, clearAt: null });
  // kg water, °C water, °C wall, kg each cube; kg on the wall, kg run off; kg condensed in all; joules in from the air, with the vapour, out with the drops; s at ice temperature; °C of the wall when vapour first began to stay: the dew point itself; {t, T} when the eye first saw fog, a degree or two late, and when it went
  function canDrop(C) { if (C.cubes < TIN.max) { C.ice.push(TIN.cube); C.cubes++; } return C; }
  const vapStep = (p, Ts) => 1000 * (p.rh / 100 * es(p.room) - es(Ts)) / (RV * ((p.room + Ts) / 2 + 273.15));                                // g/m³ that drive it: vapour pressure in the room less that at the wall, so it is zero at the dew point
  function wallFlux(p, Ts, H) { const h = hSide(p.room - Ts, H); return hVap(h) * vapStep(p, Ts); }                 // g/(m²·s) settling (+) or leaving (−)
  function canStep(C, p, dt, stir) {                            // stir 0…1
    const n = Math.max(1, Math.ceil(dt / 0.2)), d = dt / n, st = clamp(stir == null ? 1 : stir, 0, 1), hIn = 250 + 750 * st, hIce = 300 + 700 * st;      // W/(m²·K): water left alone and stirred (estimates)
    for (let k = 0; k < n; k++) {
      const H = wetH(C), A = TAU * TIN.r * H, gm = C.dew / A * 1000;
      // the ice: 1 cube of 10 g has 29.5 cm² of surface; it melts as fast as warm water brings it heat
      let melt = 0; C.ice = C.ice.map(m => { const a = 6 * Math.pow(m / 917, 2 / 3), dm = Math.min(m, hIce * a * Math.max(0, C.Tw) * d / LF); melt += dm; return m - dm; }).filter(m => m > 1e-7 || (melt += m, false));
      const qIn = hIn * A * (C.Ts - C.Tw) * d;                                                       // wall to water, J
      C.Tw += (qIn - melt * (LF + CW * C.Tw)) / (CW * (C.mw + melt)); C.mw += melt;
      // the wall: heat from the air and by infrared; vapour settles or leaves
      const h = hSide(p.room - C.Ts, H), eps = TIN.eps + (0.95 - TIN.eps) * smooth(0, FOG.full, gm), hr = 4 * eps * SIG * Math.pow((p.room + C.Ts) / 2 + 273.15, 3), q = (h + hr) * A * (p.room - C.Ts) * d;
      const dm = Math.max(-C.dew, hVap(h) * vapStep(p, C.Ts) / 1000 * A * d), lat = dm * LV(C.Ts), Cs = TIN.m * TIN.c + CW * C.dew;
      if (C.first == null && dm > 0 && C.t > 0) C.first = C.Ts;
      C.Qair += q; C.Qdew += lat + dm * CW * C.Ts; C.dew += dm; C.came += dm; C.Ts += (q + lat - qIn) / Cs;
      const spill = Math.max(0, C.dew - FOG.run / 1000 * A); C.dew -= spill; C.ran += spill; C.Qran += spill * CW * C.Ts;
      C.t += d; if (C.Tw < 1) C.cold += d;
      const g2 = C.dew / A * 1000; if (!C.fogAt && g2 >= FOG.see) C.fogAt = { t: C.t, T: C.Ts }; if (C.fogAt && g2 < FOG.see * 0.5 && !C.clearAt) C.clearAt = { t: C.t, T: C.Ts };
    }
    return C;
  }
  const canDew = C => C.dew / wetA(C) * 1000, fogOf = C => smooth(FOG.see * 0.5, FOG.full, canDew(C));        // g/m²; 0 clear … 1 white
  const canHeat = C => C.mw * CW * C.Tw - LF * C.ice.reduce((s, m) => s + m, 0) + (TIN.m * TIN.c + CW * C.dew) * C.Ts;      // J, counted from water at 0 °C
  const icedWall = room => 0.3 + 0.0013 * Math.pow(room - 15, 2);          // °C: how cold the wall gets round ice water, from runs of this model
  const willFog = p => { const f = wallFlux(p, icedWall(p.room), 0.07); return f > 0 && FOG.see / f < FOG.wait; };            // can ice water (wall at 0.2 °C) ever do it?
  const CAN_EDGE = 3;                                          // °C below the room: up to here "as soon as it is a little cooler"
  const canAnswer = p => !willFog(p) ? 'never' : p.room - dewAt(p.room, p.rh) <= CAN_EDGE ? 'once' : 'many';
  const canDone = (C, p) => !!C.fogAt || (!willFog(p) && C.cold > 60);

  /* two thermometers on a handle, one in a wet sock; p: { room, rh }, turns a second on a 0.35 m arm */
  const SLING = { arm: 0.35, D: 0.007, still: 0.05, P: 101325 };      // m; m, the bulb in its sock; m/s, the drift of air in a room (estimate); Pa
  const slingU = turns => Math.max(SLING.still, TAU * SLING.arm * turns);
  const PSY = { fast: 6.62e-4, extra: 4.5e-4, u: 0.26 };         // 1/K. fast: the usual whirled value, within 6.50–6.78 [W4]. A = fast + extra·e^(−u/0.26): the shape and extra measured by [HW] (their fast value 6.8)
  const psyA = u => PSY.fast + PSY.extra * Math.exp(-u / PSY.u);
  function wetBulb(T, Td, P, A) {                              // °C: es(Tw) − A·P·(T − Tw) = e. P in Pa
    const e = es(Td); let lo = Td - 1, hi = T + 0.01; for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (es(m) - A * P * (T - m) > e) hi = m; else lo = m; } return Math.min(T, (lo + hi) / 2);
  }
  const wetAim = (p, turns) => wetBulb(p.room, dewAt(p.room, p.rh), SLING.P, psyA(slingU(turns)));
  function wetTau(p, turns) {                                  // s: the bulb's store of heat ÷ how fast air, evaporation and infrared change it
    const h = hSphere(slingU(turns), SLING.D, p.room), T = wetAim(p, turns), slope = (es(T + 0.5) - es(T - 0.5)) / (SLING.P * PSY.fast), A = Math.PI * SLING.D * SLING.D;
    return BULB.rhoc * 1.6 * Math.PI * Math.pow(SLING.D, 3) / 6 / ((h * (1 + slope) + 5.7) * A);                             // the wet sock adds 0.6 of the bulb's store (estimate)
  }
  const wetStart = p => ({ dry: p.room, wet: p.room, t: 0, spun: 0 });
  function wetStep(W, p, turns, dt) { W.dry = p.room; W.wet += (wetAim(p, turns) - W.wet) * (1 - Math.exp(-dt / wetTau(p, turns))); W.t += dt; if (slingU(turns) >= 3) W.spun += dt; return W; }
  const dewFrom = (dry, wet) => dewOf(Math.max(1.1, es(wet) - PSY.fast * SLING.P * (dry - wet)));        // °C: what the tables give from the two readings
  const wetAnswer = p => p.room - wetAim(p, 3) < 0.5 ? 'same' : 'stop';                                   // never 'zero', never 'higher'
  const wetDone = (W, p) => W.spun >= 60;

  /* ============================================================
     PRECIPITATION — p: { fall mm of water, w cm, shape: 'straight' | 'funnel', h m, wind m/s at 10 m, snow: true | false }
     ============================================================ */
  const windAt = (u10, z, z0) => u10 * Math.log(Math.max(z, z0 * 1.01) / z0) / Math.log(10 / z0);     // the log law
  const Z0 = p => p.snow ? 0.01 : 0.03;                         // m: the roughness [W6] uses for gauges in winter and in summer
  const rimWind = p => windAt(p.wind, p.h, Z0(p));
  /* snow: the NWS 8-inch gauge without a shield, exp(4.61 − 0.16·u^1.28) % [AL]; 53 % at 3 m/s. The bare Hellmann gauge gives 52 [AL], the bare automatic gauges of the 2013–15 trials 51 [K17]
     rain: a loss of 5.5 % for each m/s at the rim: fitted here to [MD]: 6.3 % lost at 0.3 m and 12.7 % at 1 m, in rain with a mean wind of 2.2 m/s at 2 m */
  const catchOf = (u, snow) => snow ? Math.exp(-0.16 * Math.pow(u, 1.28)) : Math.exp(-0.055 * u);
  const catchB = p => catchOf(rimWind(p), p.snow);
  const TUBE = { share: 0.1, full: 508 };                       // the U.S. 8-inch gauge: a tube of a tenth of the area, 20 in deep, holds 2.00 in of rain, and the rest goes to the can (weather.gov/iwx/coop_8inch). For snow the observer takes funnel and tube away, melts what the can caught and pours it into the tube
  /* millimetres standing when the share f of the storm has fallen. Snow is melted before it is read */
  function caught(p, f) {
    const D = p.fall * (f == null ? 1 : f), c = catchB(p), got = c * D, a = Math.PI * p.w * p.w / 40000;                  // the area of the mouth, m²; 1 mm on 1 m² is 1 litre
    const tube = p.shape === 'funnel' ? Math.min(TUBE.full, got / TUBE.share) : 0, spill = p.shape === 'funnel' ? Math.max(0, got - TUBE.full * TUBE.share) / (1 - TUBE.share) : 0;
    return { A: D, B: p.shape === 'funnel' ? tube : got, spill, rain: got, share: c, litres: got * a, tubeW: p.w * Math.sqrt(TUBE.share), missed: D - got };        // mm in A; in B as it stands; in the can round the tube; the rain B has measured; litres; cm
  }
  const rainAnswer = p => { const k = caught(p), r = k.B / k.A; return r > 1.05 ? 'deeper' : r < 0.95 ? 'less' : 'same'; };
  /* one falling drop (D mm, 1–3) or flake over the rim, in a slice along the wind. x metres downwind of the mouth's middle, z above the lawn.
     The gauge lifts the air: the streamlines rise from the windward rim to the leeward one and sink again behind it, so the air also runs faster over the mouth. No air is made or
     lost by this. How high they rise is found by trial, so that the slice loses what real gauges lose; the shape is an estimate, for the picture.
     Drops of 2 or 3 mm are too heavy for that: real rain is lost mostly in its small drops, so there the air is let run half as fast again over the mouth and no more */
  const dropSpeed = (D, snow) => snow ? 1 : 9.65 - 10.3 * Math.exp(-0.6 * D);                              // m/s: Atlas, Srivastava & Sekhon 1973; a flake about 1 (textbook)
  function airOver(p, x, z, r, e) {                             // m/s along and up
    const U = windAt(p.wind, Math.max(z, 0.02), Z0(p)), H = 3 * r, k = z > p.h ? Math.exp(-(z - p.h) / H) : 1, s = clamp((x + r) / (2 * r), 0, 1);
    const up = x < r ? s : Math.exp(-(x - r) / (3 * r)), dup = x < -r ? 0 : x < r ? 1 / (2 * r) : -up / (3 * r);
    return { u: U * (1 + (z > p.h ? e * up * k / H : 0)), w: z > p.h ? U * e * dup * k : 0 };
  }
  function dropPath(p, x0, o) {                                 // x0: where it would cross the rim's height if no gauge stood there. o: { D, r half the mouth in this slice, top m above the rim, n points }
    const q = Object.assign({ D: 2, r: p.w / 200, top: 1, n: 60 }, o), vt = dropSpeed(q.D, p.snow), e = q.e == null ? lift(p, q.D, q.r) : q.e, dt = Math.min(0.016 / vt, vt / G0 / 8), pts = [];
    // it has long fallen at the wind's speed: walk it back up the undisturbed wind to the start
    let x = x0, z = p.h; while (z < p.h + q.top) { x -= windAt(p.wind, z, Z0(p)) * dt; z += vt * dt; }
    let vx = windAt(p.wind, z, Z0(p)), vz = -vt, t = 0, into = false, next = 0, gap = q.top / vt / (q.n - 1); const keep = () => { if (t >= next - 1e-9) { pts.push([x, z, t]); next += gap; } };
    while (z > 0 && t < 30) {
      keep(); const a = airOver(p, x, z, q.r, e), rx = a.u - vx, rz = a.w - vz, m = Math.hypot(rx, rz), kd = G0 * m / (vt * vt);                    // drag as the square of the speed through the air: at vt it just carries the weight
      vx += kd * rx * dt; vz += (kd * rz - G0) * dt; const xo = x, zo = z; x += vx * dt; z += vz * dt; t += dt;
      if (zo > p.h && z <= p.h) { const xc = xo + (x - xo) * (zo - p.h) / (zo - z); if (Math.abs(xc) < q.r) { x = xc; z = p.h; into = true; break; } if (q.stop) break; }
    }
    pts.push([x, z, t]); return { pts, into, t };
  }
  /* the share of a slice's drops that enter its mouth when the streamlines rise by e metres */
  function sliceCatch(p, D, r, e) { const N = 40, a = -2 * r - 0.1, b = r + 0.05; let k = 0; for (let i = 0; i < N; i++) k += dropPath(p, a + (b - a) * (i + 0.5) / N, { D, r, e, top: 0.4, n: 2, stop: true }).into; return k * (b - a) / N / (2 * r); }
  const LIFTS = {};
  function lift(p, D, r) {
    if (rimWind(p) < 0.05) return 0; const key = [p.wind, p.h, p.snow, D, r.toFixed(4)].join('|'); if (LIFTS[key] != null) return LIFTS[key];
    const c = catchB(p); let lo = 0, hi = p.snow ? 6 * r : 1.5 * r; if (sliceCatch(p, D, r, hi) < c) for (let k = 0; k < 9; k++) { const m = (lo + hi) / 2; if (sliceCatch(p, D, r, m) > c) lo = m; else hi = m; }
    const ks = Object.keys(LIFTS); if (ks.length > 200) delete LIFTS[ks[0]]; return (LIFTS[key] = hi);
  }

  /* ============================================================
     WIND — bearings in degrees clockwise from north. A wind is named for where it comes FROM
     ============================================================ */
  const POINTS = ['north', 'north-north-east', 'north-east', 'east-north-east', 'east', 'east-south-east', 'south-east', 'south-south-east', 'south', 'south-south-west', 'south-west', 'west-south-west', 'west', 'west-north-west', 'north-west', 'north-north-west'];
  const pointOf = d => POINTS[Math.round(wrap(d) / 22.5) % 16];
  const CUPS = { R: 0.612, k: 2.6, start: 0.4 };                    // m: made extra large, to be counted by eye (two museum instruments have 0.15 and 0.225 m: Museums Victoria 382663, Science Museum co54519); wind ÷ cup speed: between 2 and a little over 3, by the cups' shape; m/s: estimates within that range
  const cupRate = u => u < CUPS.start ? 0 : u / CUPS.k / (TAU * CUPS.R);                                  // turns a second
  const CALM = 0.3;                                             // m/s: below this the Beaufort scale says calm; smoke rises straight up [W5]
  const beaufort = u => { let b = 0; [0.3, 1.6, 3.4, 5.5, 8.0, 10.8, 13.9, 17.2, 20.8, 24.5, 28.5, 32.7].forEach((v, i) => { if (u >= v - 1e-9) b = i + 1; }); return b; };       // [W5]'s table
  /* a vane swings to the wind like a weak spring: one swing for each 5 m of wind that passes, damping 0.3 [W5]. V: { a °, w °/s } */
  const vaneStart = a => ({ a, w: 0 });
  function vaneStep(V, dir, u, dt) { const n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n, om = TAU * u / 5; for (let k = 0; k < n; k++) { V.w += (om * om * turnOf(V.a, dir) - 2 * 0.3 * om * V.w) * h; V.a = wrap(V.a + V.w * h); } return V; }
  /* the balloon goes with the air. p: { from °, u m/s }; spot: the bearing of the launch place from the hoop, on a ring of R metres. east, north in metres from the hoop */
  const RING = { R: 100, r: 10 };
  function balloonPath(p, spot, t) { const s = p.u < CALM ? 0 : p.u, a = p.from * RAD, b = spot * RAD; return [RING.R * Math.sin(b) - s * t * Math.sin(a), RING.R * Math.cos(b) - s * t * Math.cos(a)]; }
  function hoopOf(p, spot, r) {                                  // how near it comes to the hoop's middle, when, and whether it goes through
    const d = turnOf(p.from, spot) * RAD, on = p.u >= CALM && Math.cos(d) > 1e-9, miss = on ? RING.R * Math.abs(Math.sin(d)) : RING.R;
    return { miss, hit: on && miss <= (r || RING.r), t: on ? RING.R * Math.cos(d) / p.u : null, gone: p.u >= CALM ? 2 * RING.R / p.u : 12 };         // m; s; s until the flight is over either way (calm: 12 s of waiting)
  }
  const windAnswer = p => p.u < CALM ? 'nowhere' : 'away';            // 'toward' = toward the side the wind is named for; 'away' = to the opposite side
  const goesTo = p => pointOf(p.from + 180);

  /* ============================================================
     THE STATION — four computed days at 40° N in the middle of May. hour: 0 = the first midnight; 24 h a day, Sun highest at 12
     ============================================================ */
  const SKY = { lat: 40 * RAD, dec: 18 * RAD };
  function sunAt(hour) {                                       // the Sun's height ° and bearing °
    const h = (hour / 24 - 0.5) * TAU, el = Math.asin(Math.sin(SKY.lat) * Math.sin(SKY.dec) + Math.cos(SKY.lat) * Math.cos(SKY.dec) * Math.cos(h));
    return { el: el / RAD, az: wrap(Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(SKY.lat) - Math.tan(SKY.dec) * Math.cos(SKY.lat)) / RAD + 180) };
  }
  const DAYS = {
    // tf: the hour the new air arrives. P: far-off pressure, how deep it dips, h it takes to fall and to climb, how much higher it ends. T: mean, swing, drop. Td: before, after. wind: ° before, ° it turns, m/s before, at the change, after. rain: mm/h, h it starts before tf and ends after
    A: { name: 'a front', tf: 39, P: [1014, 11.7, 16, 4, 7], T: [18.44, 4.2, 10.73], Td: [12.5, 3], wind: [203, 90, 4.5, 11, 7], cloud: [2.5, 1.5], rain: [14, 1.4, 1.6] },
    B: { name: 'a fine high', tf: null, P: [1026], T: [18, 6.5], Td: [11.6], wind: [40, 0, 2.5], cloud: [1] },
    C: { name: 'humid, with a storm', tf: 41, P: [1011, 5.5, 8, 2.5, 2.5], T: [27, 4.5, 8.5], Td: [21.5, 15], wind: [170, 130, 3, 13, 4], cloud: [3, 2], rain: [32, 0.8, 1.6] },
    D: { name: 'a front at other hours', tf: 31, P: [1010, 9.5, 12, 4.5, 9], T: [19, 4, 8.5], Td: [14.5, 5], wind: [150, 110, 5, 12, 8], cloud: [3, 2], rain: [10, 1.8, 2.6] }
  };
  function weatherDay(day, hour) {
    const W = DAYS[day], t = hour, f = W.tf, S = sunAt(t), wob = (a, b) => 0.6 * Math.sin(t / a + b) + 0.4 * Math.sin(t / a * 2.3 + 2 * b);
    let Psl = W.P[0] + 0.12 * Math.cos(TAU * (t - 10) / 12), T = W.T[0] + W.T[1] * Math.sin(TAU * (t - 9) / 24) + 0.15 * wob(0.7, 1), aim = W.Td[0] + 0.3 * wob(3, 2), dir = W.wind[0] + 4 * wob(0.9, 3), u = W.wind[2] * (0.85 + 0.3 * smooth(0, 50, S.el)), okt = W.cloud[0] + 0.4 * wob(2, 4), rain = 0;      // a small tide twice a day; slow small wanderings
    if (f != null) {
      const s = t - f, fall = Math.exp(-Math.pow(s / (s < 0 ? W.P[2] : W.P[3]), 2)), new1 = logis(s / 0.22), new2 = logis((s - 2) / 0.8), wet = smooth(-W.rain[1] - 0.4, -W.rain[1] + 0.2, s) * (1 - smooth(W.rain[2] - 0.2, W.rain[2] + 0.4, s));
      Psl += -W.P[1] * fall + (s > 0 ? W.P[4] * (1 - Math.exp(-Math.pow(s / 5, 2))) : 0);
      T -= W.T[2] * (0.62 * new1 + 0.38 * new2);                   // most of the cold at once, the rest behind it
      aim += (W.Td[1] - W.Td[0]) * smooth(-0.2, 3.5, s); rain = W.rain[0] * wet;
      { const k = 0.85 * smooth(-W.rain[1] - 0.2, 0.5, s) * (1 - smooth(W.rain[2], W.rain[2] + 2, s)), Tw = k > 0 ? wetBulb(T, Math.min(aim, T - 0.1), 101325, PSY.fast) : T; if (k > 0) { T -= (T - Tw) * k; aim += (Tw - aim) * k; } }       // rain that evaporates cools the air and damps it, both toward the wet-bulb temperature and no further
      dir += W.wind[1] * new1; u += (W.wind[3] - W.wind[2]) * Math.exp(-Math.pow(s / 2.2, 2)) + (W.wind[4] - W.wind[2]) * smooth(0, 4, s);
      const up = smooth(-14, -4, s) * (1 - smooth(W.rain[2] - 0.2, W.rain[2] + 1.3, s)); okt = okt * (1 - up) + 8 * up; if (s > 0) okt += (W.cloud[1] - W.cloud[0]) * (1 - up) * smooth(0, 4, s);
    }
    const Td = T - 0.4 * Math.log(1 + Math.exp((T - aim) / 0.4)) - 0.1;                                                             // the dew point never passes the temperature
    const N = clamp(okt / 8, 0, 1), sun = Math.max(0, 910 * Math.sin(S.el * RAD) - 30) * (1 - 0.75 * Math.pow(N, 3.4));              // W/m²: Kasten & Czeplak 1980, as usually quoted (paper not opened)
    return { T, Td, rh: rhOf(T, Td), Psl, u, dir: wrap(dir), cloud: 8 * N, rain, sun, el: S.el, az: S.az };                              // °C, °C, %, hPa, m/s, ° from, eighths, mm/h
  }
  /* what a look outside would say. Rain within ten hours is "on its way"; "just cleared" lasts seven hours and needs air 4 °C colder than at the same time yesterday */
  function answerOf(day, hour) {
    const wet = h => weatherDay(day, h).rain >= 0.5; if (wet(hour)) return 'pour';
    for (let k = 1; k <= 28; k++) if (wet(hour - k / 4)) return weatherDay(day, hour).T < weatherDay(day, hour - 24).T - 4 ? 'cleared' : 'fine';
    for (let k = 1; k <= 40; k++) if (wet(hour + k / 4)) return 'coming'; return 'fine';
  }
  /* the pair of clues: how the needle moved in the last 3 h, and how far the wind has turned over the 12 h of trace */
  const cluesOf = (day, hour) => { const a = weatherDay(day, hour), b = weatherDay(day, hour - 3), c = weatherDay(day, hour - 12); return { trend: a.Psl - b.Psl, turn: turnOf(c.dir, a.dir), cooled: c.T - a.T, gap: a.T - a.Td }; };
  const callFrom = k => Math.abs(k.turn) < 30 ? (k.trend < -0.8 ? 'coming' : 'fine') : (k.trend < 2.5 ? 'pour' : 'cleared');
  const OPEN = { A: [30, 32, 34, 35, 39, 42, 43, 44, 46], B: [14, 18, 29, 33, 38, 43], C: [34, 36, 38, 41, 44, 45, 46], D: [21, 24, 27, 31, 32, 35, 36, 37] };                      // hours the shutters may open


  /* ============================================================
     THE LAB — set-ups, the clock
     ============================================================ */
  const SETUPS = [
    { value: 'temperature', label: 'How hot is the air, really?', teaches: ['D3.1'] },
    { value: 'barometer', label: 'What does a falling needle mean?', teaches: ['D3.2'] },
    { value: 'humidity', label: 'Why does a cold can drip?', teaches: ['D3.3'] },
    { value: 'precipitation', label: 'How deep is today’s rain?', teaches: ['D3.4'] },
    { value: 'wind', label: 'Where will the balloon drift?', teaches: ['D3.5'] },
    { value: 'station', label: 'Can you name the hidden weather?', teaches: ['D3.6'] }
  ];
  const BASE = {
    setup: 'temperature', air: 25, sun: 900, wind: 1, bulb: 'black', place: 'sun', heat: false,
    job: 'storm', Pc: 985, d: 100, H: 300,
    tool: 'can', room: 25, rh: 50, cubes: 8, turns: 3, mark: 20,
    fall: 40, w: 40, shape: 'straight', h: 0.5, gust: 0, snow: false, melt: 20,
    from: 270, u: 5, spot: 90,
    day: 'C', visit: 4
  };
  const preset = o => Object.assign({}, BASE, o);
  const RATE = { temperature: 15, can: 20, whirl: 4, wind: 2.5 }, STORM = 24, RAIN_S = 15;                 // times faster than life; h of storm either side, 2 h in each second; s for a rainstorm of any size
  const HOOK = { shade: -1.20, sun: 0, screen: 1.18 };             // m: where the thermometer can hang
  const Q0 = S => S.q || S.p;                                     // the experiment as it was when the student pressed Play
  const tempP = p => ({ air: p.air, sun: p.sun, wind: p.wind, bulb: p.bulb, place: p.place }), baroP = p => ({ job: p.job, Pc: p.Pc, d: p.d, side: 'south', H: p.H }), rainP = p => ({ fall: p.snow ? p.melt : p.fall, w: p.w, shape: p.snow ? 'straight' : p.shape, h: p.h, wind: p.gust, snow: p.snow });
  const VISITS = {}; Object.keys(OPEN).forEach(d => { VISITS[d] = OPEN[d].filter(h => weatherDay(d, h).el > -1.5); });       // the shutters open only while there is light to see by
  const hourOf = p => { const L0 = VISITS[p.day]; return L0[Math.min(L0.length - 1, Math.max(0, Math.round(p.visit) - 1))]; };
  /* the wind is known only when ten seconds have been timed and the student has said how many turns they counted, on the stage */
  const counted = S => S.clock >= 10, measured = S => S.known, right = S => Math.abs(S.mine - S.turns) < 0.75, timesOf = n => n === 0 ? 'not once' : n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times', startWatch = S => { S.clock = 0; S.turns = 0; S.timing = true; S.mine = 0; S.said = false; S.known = false; S.pad = null; S.last = 'count'; },
    sayCount = S => { S.said = true; S.tries++; S.last = 'count'; if (right(S) || S.tries > 1) S.known = true; };         // the wheel's own number comes with a right count, or after a second try
  function setup(S) {
    const p = S.p;
    if (!S.cam || S.camFor !== p.setup) { const H = { temperature: [-1.57, 0.12], barometer: [-1.57, 0.14], humidity: [-1.57, 0.24], precipitation: [-1.57, 0.14], wind: [-1.25, 0.20], station: [-1.57, 0.03] }[p.setup]; S.cam = Camera({ theta: H[0], phi: H[1], dist: 3, target: [0, 0, 0.5], fov: 0.72 }); S.cam.minDist = 0.3; S.cam.maxDist = 40; S.camFor = p.setup; }
    if (p.setup === 'station') p.visit = Math.min(p.visit, VISITS[p.day].length); if (p.setup === 'barometer') p.H = Math.max(10, p.H);
    S.ta = 0; S.fin = null; S.q = null; S.hist = []; S.held = null; S.grip = null;
    if (p.setup === 'temperature') { S.b = bulbStart(tempP(p)); S.px = HOOK[p.place]; S.where = p.place; S.hist = [[0, p.air, 0, 0, 0]]; }
    if (p.setup === 'barometer') { S.sh = p.job === 'storm' ? -STORM : 0; S.H = 0; S.hist = [[0, baroNow(S)]]; }
    if (p.setup === 'humidity') { S.C = canStart(p); S.W = wetStart(p); S.drop = 0; S.ang = 0; S.cube = null; S.hist = [[0, p.room, 0]]; }
    if (p.setup === 'precipitation') { if (p.shape === 'funnel' && !p.snow && p.h < 0.7) p.h = 0.7; S.f = 0; S.tier = p.h > 0.85; }
    if (p.setup === 'wind') { S.tb = 0; S.flight = null; S.V = vaneStart(p.from); S.spin = 0; S.clock = 0; S.turns = 0; S.timing = false; S.mine = 0; S.said = false; S.known = false; S.tries = 0; S.pad = null; S.last = null; S.shots = []; S.won = false; }
    if (p.setup === 'station') { S.h0 = hourOf(p); S.h = S.h0; S.open = 0; S.back = 0; S.flag = null; S.hEnd = S.h0; while (S.hEnd < S.h0 + 6 && weatherDay(p.day, S.hEnd + 0.25).el > -1.5) S.hEnd += 0.25; }
  }
  const stormOf = S => storm(baroP(S.p), S.sh), baroNow = S => S.p.job === 'storm' ? stormOf(S).P : stationP(LOW.P0, S.H, 15);
  function step(S, dt) { advance(S, dt); if (S.ta > 0) PREDICT[S.p.setup].done(S); }                 // the answer comes in whether or not the student made a prediction
  function advance(S, dt) {
    const p = S.p; if (!S.q) S.q = Object.assign({}, p); S.ta += dt;
    const keep = (row, gap) => { const H = S.hist; if (!H.length || row[0] - H[H.length - 1][0] >= gap) H.push(row); if (H.length > 900) for (let i = H.length - 2; i > 0; i -= 2) H.splice(i, 1); };
    if (p.setup === 'temperature') { S.px += clamp(HOOK[p.place] - S.px, -dt * 3, dt * 3); if (S.grip === 'bulb') return; bulbStep(S.b, tempP(p), dt * RATE.temperature); { const F = flows(tempP(p), S.b.T); keep([S.b.t, S.b.T, F.sun * 1000, F.air * 1000, F.ir * 1000], 4); } }
    else if (p.setup === 'barometer') { if (p.job === 'storm') { S.sh = Math.min(STORM, S.sh + dt * 2); keep([S.sh + STORM, baroNow(S)], 0.2); } else { if (S.ta > 0.5) S.H += clamp(p.H - S.H, -dt * 70, dt * 70); keep([S.ta, baroNow(S)], 0.1); } }
    else if (p.setup === 'humidity') {
      if (p.tool === 'can') { S.drop -= dt; if (S.C.cubes < p.cubes && S.drop <= 0) { canDrop(S.C); S.drop = 1.6; } canStep(S.C, p, dt * RATE.can, 1); keep([S.C.t, S.C.Ts, canDew(S.C)], 5); }
      else { S.ang += dt * TAU * p.turns * 0.45; wetStep(S.W, p, p.turns, dt * RATE.whirl); keep([S.W.t, S.W.wet, 0], 1); }
    }
    else if (p.setup === 'precipitation') { S.f = Math.min(1, S.f + dt / RAIN_S); }
    else if (p.setup === 'wind') { const w = { from: p.from, u: p.u }; vaneStep(S.V, p.from + (p.u > 0.3 ? 5 * Math.sin(S.ta * 0.9) + 3 * Math.sin(S.ta * 2.3) : 0), p.u, dt); S.spin += dt * TAU * cupRate(p.u); if (S.timing) { const h = Math.min(10 - S.clock, dt); S.clock += h; S.turns += h * cupRate(p.u); if (S.clock >= 10 - 1e-9) { S.clock = 10; S.timing = false; } } if (S.grip === 'spot') return; if (!S.flight) { S.flight = { spot: p.spot, from: p.from, u: p.u, R: hoopOf(w, p.spot) }; S.tb = 0; S.last = 'flight'; } S.tb += dt * RATE.wind; { const F = S.flight, end = F.R.hit ? F.R.t : Math.min(F.R.gone, 0.9 * RING.R / Math.max(0.1, F.u)); if (!F.told && F.u >= CALM && S.tb >= end) { F.told = true; S.shots.push([F.spot, F.R.miss, F.R.hit]); if (F.R.hit) S.won = true; } } if (S.flight.from !== p.from || S.flight.u !== p.u || S.flight.spot !== p.spot) S.flight = null; }
    else { S.open = Math.min(1, S.open + dt / 2.2); if (S.open >= 1 && S.ta > 4) S.h = Math.min(S.hEnd, S.h + dt * 0.8); }
  }

  /* ---------------- words and numbers ---------------- */
  const fmtN = (v, d) => (+v).toLocaleString('en', { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 });
  const tall = g => g.w < 640 && g.w < 1.3 * g.h;                 // a phone's stage; a small laptop's is narrow too, but wide enough for the full layout
  const T1 = v => (v < -0.05 ? '−' : '') + Math.abs(v).toFixed(1), since = s => s < 90 ? s.toFixed(0) + ' s' : (s / 60).toFixed(0) + ' min';
  const BG = '#141A24', hsh = (i, k) => window.A3_6D.hash(i, k, 313), tri = f => { f = ((f % 2) + 2) % 2; return f < 1 ? f : 2 - f; };
  const printed = (A, K, w, h, text, o) => A.plate(K, w, h, (x, W, H) => { const L0 = [].concat(text); x.fillStyle = o.bg || '#F4F1E6'; x.fillRect(0, 0, W, H); x.fillStyle = o.ink || '#1D2733'; x.textAlign = 'center'; x.textBaseline = 'middle'; const fs = Math.min(H / L0.length * 0.66, W / Math.max(...L0.map(s => s.length)) * 1.62); x.font = '700 ' + fs + 'px "IBM Plex Sans",sans-serif'; L0.forEach((s, i) => x.fillText(s, W / 2, H * (i + 0.54) / L0.length)); }, Object.assign({ px: 512 }, o));

  /* the lawn they all stand on: grass, a line of trees, the real sky */
  function garden(K, A, o) {
    o = Object.assign({ w: 16, r0: 3.2, n: 70, el: 60, az: 205, hole: null }, o); const sky = A.skyAt(K, { land: 0.85, cloud: o.cloud == null ? 0.35 : o.cloud, el: o.el, az: o.az });
    const land = A.land(K, { in: o.in, w: o.w, d: o.w, nx: 100, ny: 100, base: -1.2, h: (u, v) => { const x = (u - 0.5) * o.w, y = (v - 0.5) * o.w, r = Math.hypot(x, y); return -0.5 * A.smooth(o.w * 0.30, o.w * 0.5, r) + 0.10 * A.smooth(2, 6, r) * (A.fbm(u * 9, v * 9, 3, 5) - 0.5); }, tint: (u, v, z, s, n) => { const f = A.fbm(u * 70, v * 70, 3, 9), g = A.fbm(u * 9 + 4, v * 9, 3, 12), stripe = 0.96 + 0.06 * Math.sign(Math.sin(u * o.w * 5)), k = (0.80 + 0.36 * n) * stripe, c = A.mix3(A.mix3([86, 120, 48], [128, 146, 72], g), [70, 100, 40], f * 0.6); return [c[0] * k, c[1] * k, c[2] * k]; }, px: 1024, grain: 34 });
    const tr = []; for (let i = 0; i < o.n; i++) { const a = A.hash(i, 1, 61) * TAU, r = o.r0 + (o.w * 0.46 - o.r0) * A.hash(i, 2, 61), x = Math.cos(a) * r, y = Math.sin(a) * r; if (y < 1.4 || (o.clear && o.clear(x, y))) continue; tr.push([x, y, land.z(x, y) - 0.03, 1.5 + 0.9 * A.hash(i, 3, 61), A.hash(i, 4, 61) > 0.6 ? 0 : 1]); } if (o.n) A.trees(K, tr, { in: o.in, fine: true });
    return { sky, land };
  }

  /* ============================================================
     1 · THE THERMOMETER, CARRIED
     ============================================================ */
  const BZ = 1.16, LENS = { x: 0.0, y: -0.70, z: 0.55, r: 0.40 }, TS = 1.25;        // the bulb's height, m (1.25 to 2 m is the rule for its middle); the magnified view
  const BCOL = { clear: '#C4303A', white: '#F2F0EA', black: '#1B1D22' };
  function drawTemperature(S, g) {
    if (S.ta <= 0 && S.grip !== 'bulb') S.px = HOOK[S.p.place]; const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_6D, q = tempP(p), F = flows(q, S.b.T), nar = tall(g), told = !!S.fin, going = S.ta > 0;
    const sc = G.scene(S, 'garden' + p.bulb + nar + p.heat, K => {
      const T = K.T, oc0 = { set() {} }, Gd = garden(K, A, { clear: (x, y) => Math.abs(x) < 2.9 && y < 3.0 }), hot = o => { o.userData.temp = 25; return o; };
      // three places to hang it: a branch, a post in the open, the white screen
      A.trees(K, [[-1.86, -0.52, 0, 4.3, 1]], { fine: true }); K.rod([-1.84, -0.50, 2.25], [HOOK.shade, 0.0, BZ + 0.75], 0.016, 'wood', { m: { color: '#5E4630' } }); K.cyl(0.018, BZ + 0.77, 'wood', { at: [HOOK.sun + 0.085, 0.10, 0], m: { color: '#B98B57' } }); K.rod([HOOK.sun + 0.085, 0.10, BZ + 0.75], [HOOK.sun, 0.0, BZ + 0.75], 0.008, 'steel');
      const sb = K.group({ at: [HOOK.screen, 0.06, 0] }), W = 0.58, D = 0.44, Z0s = BZ - 0.13, Hs = 0.88, wt = { color: '#F6F6F1', roughness: 0.6 }; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { K.box([0.05, 0.05, Z0s + Hs], 'matt', { in: sb, at: [a * (W / 2 - 0.02), b * (D / 2 - 0.02), (Z0s + Hs) / 2], bevel: 0.004, m: wt }); }); for (let i = 0; i < 13; i++) { const z = Z0s + 0.045 + i * (Hs - 0.06) / 13; K.box([W - 0.04, 0.045, 0.007], 'matt', { in: sb, at: [0, D / 2 - 0.02, z], rot: [0.75, 0, 0], bevel: 0.002, m: wt }); [-1, 1].forEach(a => K.box([0.007, D - 0.04, 0.045], 'matt', { in: sb, at: [a * (W / 2 - 0.02), 0, z], rot: [0, a * 0.85, 0], bevel: 0.002, m: wt })); } K.box([W + 0.06, D + 0.06, 0.018], 'matt', { in: sb, at: [0, 0, Z0s], bevel: 0.004, m: wt }); K.box([W + 0.16, D + 0.18, 0.024], 'matt', { in: sb, at: [0, 0, Z0s + Hs + 0.045], rot: [0.05, 0, 0], bevel: 0.006, m: wt }); K.box([W + 0.06, D + 0.06, 0.018], 'matt', { in: sb, at: [0, 0, Z0s + Hs], bevel: 0.004, m: wt });
      const dr = K.group({ in: sb, at: [W / 2 - 0.01, -D / 2 + 0.01, Z0s + Hs / 2] }); dr.rotation.z = -0.75; for (let i = 0; i < 12; i++) K.box([W - 0.06, 0.007, 0.05], 'matt', { in: dr, at: [W / 2, 0, -Hs / 2 + 0.06 + i * 0.054], rot: [0.7, 0, 0], bevel: 0.002, m: wt }); [0.02, W - 0.02].forEach(x => K.box([0.035, 0.03, Hs - 0.04], 'matt', { in: dr, at: [x, 0, 0], bevel: 0.003, m: wt })); K.keep(sb, W, D, Hs * 2);
      // a real screen has two skins of slats and two roofs, so that air passes and light does not
      for (let i = 0; i < 12; i++) { const z = Z0s + 0.075 + i * (Hs - 0.06) / 13; K.box([W - 0.10, 0.040, 0.007], 'matt', { in: sb, at: [0, D / 2 - 0.065, z], rot: [-0.75, 0, 0], bevel: 0.002, m: wt }); [-1, 1].forEach(a => K.box([0.007, D - 0.10, 0.040], 'matt', { in: sb, at: [a * (W / 2 - 0.065), 0, z], rot: [0, -a * 0.85, 0], bevel: 0.002, m: wt })); } K.box([W + 0.10, D + 0.10, 0.018], 'matt', { in: sb, at: [0, 0, Z0s + Hs + 0.085], rot: [0.05, 0, 0], bevel: 0.005, m: wt });
      const oc = A.overcast(K, { sky: Gd.sky }); void oc0;
      // where the lawn lies in shadow it is cooler: the heat camera sees it
      const cool = [], ghost = new T.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0, depthWrite: false }), sdir = Math.atan2(0.91, 0.42), shadow = (x0, y0, L0, w0, rx, ry, seed) => { for (let k = 0; k < 7; k++) { const g = 1.16 - 0.055 * k, sh = new T.Shape(), n = 60; for (let i = 0; i <= n; i++) { const b = -Math.PI + (i / n) * TAU, r = (seed ? 0.90 + 0.22 * A.noise(Math.cos(b) * 2.2 + 5, Math.sin(b) * 2.2 + 5, seed) : 1 / Math.max(Math.abs(Math.cos(b)), Math.abs(Math.sin(b)), 0.78) * 0.80) * g, X = L0 + Math.cos(b) * rx * r, Y = Math.sin(b) * ry * r; if (i === 0) sh.moveTo(X, Y); else sh.lineTo(X, Y); } const one = K.group({ at: [x0, y0, 0.035 + k * 0.0015] }); one.rotation.z = sdir; K.mesh(new T.ShapeGeometry(sh, 8), ghost, { in: one, cast: false, receive: false }); const wd = w0 * (0.6 + 0.6 * g); K.mesh(new T.PlaneGeometry(L0, wd).translate(L0 / 2, 0, 0), ghost, { in: one, cast: false, receive: false }); one.userData.temp = 25; one.userData.k = (k + 1) / 7; cool.push(one); } }; shadow(-1.86, -0.52, 1.85, 0.16, 0.95, 0.95, 77); shadow(HOOK.screen, 0.06, 0.86, 0.42, 0.42, 0.34, 0);
      // the thermometer: drawn large, with its own scale
      const th = K.group(); th.scale.setScalar(TS); th.position.z = BZ * (1 - TS); const L0 = 0.52, cb = K.sphere(0.030, 'gloss', { in: th, at: [0, 0, BZ], m: { color: BCOL[p.bulb], roughness: p.bulb === 'black' ? 0.75 : 0.25 } }); K.lathe([[0.012, 0], [0.012, L0], [0.006, L0 + 0.01], [0, L0 + 0.011]], 'glass', { in: th, at: [0, 0, BZ + 0.02], order: 6, m: { opacity: 0.22 } }); const col = K.cyl(0.0052, 1, 'gloss', { in: th, at: [0, 0, BZ + 0.02], bevel: 0, m: { color: '#D2202C' } }); const TZ = t => BZ + 0.07 + (t + 10) / 70 * 0.43;
      const plt = A.plate(K, 0.115, 0.50, (x, w, h) => { x.fillStyle = '#FBFAF4'; x.fillRect(0, 0, w, h); x.strokeStyle = '#2A323C'; x.lineWidth = 4; x.strokeRect(2, 2, w - 4, h - 4); x.fillStyle = '#17212E'; x.textBaseline = 'middle'; x.font = '700 ' + w * 0.25 + 'px "IBM Plex Sans",sans-serif'; for (let t = -10; t <= 60; t += 2) { const y = h - (TZ(t) - BZ - 0.04) / 0.50 * h, big = t % 10 === 0; x.fillRect(w * 0.42, y - 1.5, w * (big ? 0.16 : 0.08), big ? 4 : 2); if (big) { x.textAlign = 'left'; x.fillText(String(t).replace('-', '−'), w * 0.62, y); } } x.textAlign = 'center'; x.font = '700 ' + w * 0.20 + 'px "IBM Plex Sans",sans-serif'; x.fillText('°C', w * 0.20, h * 0.06); }, { in: th, at: [0.012, 0.012, BZ + 0.29], rot: [Math.PI / 2, 0, 0], px: 512 }); K.torus ? 0 : 0; K.mesh(new T.TorusGeometry(0.016, 0.004, 8, 24), 'steel', { in: th, at: [0, 0, BZ + 0.572], rot: [Math.PI / 2, 0, 0] });
      // the hair-thin wire beside the bulb
      const wr = K.group({ in: th, at: [-0.085, -0.01, BZ] }); K.rod([-0.022, 0, 0.0], [-0.022, 0, 0.085], 0.0022, 'brass', { in: wr }); K.rod([0.022, 0, 0.0], [0.022, 0, 0.085], 0.0022, 'brass', { in: wr }); K.rod([-0.022, 0, 0.002], [0.022, 0, 0.002], 0.0006, 'chrome', { in: wr }); K.box([0.06, 0.02, 0.03], 'plastic', { in: wr, at: [0, 0, 0.098], m: { color: '#20262F' } });
      // the fan goes with it
      const fan = K.group({ at: [0, -0.02, 0] }); K.cyl(0.13, 0.02, 'castIron', { in: fan }); K.cyl(0.012, BZ - 0.02, 'chrome', { in: fan }); const hd = K.group({ in: fan, at: [0, 0, BZ] }), bl = K.group({ in: hd, at: [0.03, 0, 0] }); K.cyl(0.05, 0.10, 'plastic', { in: hd, at: [-0.09, 0, 0], dir: [1, 0, 0], m: { color: '#2D3946' } }); [0.09, 0.14, 0.185].forEach(r => [0.0, 0.055].forEach(x => K.mesh(new T.TorusGeometry(r, 0.0022, 6, 48), 'chrome', { in: hd, at: [x, 0, 0], rot: [0, Math.PI / 2, 0] }))); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; K.rod([0.056, Math.cos(a) * 0.05, Math.sin(a) * 0.05], [0.056, Math.cos(a) * 0.185, Math.sin(a) * 0.185], 0.0016, 'chrome', { in: hd }); } for (let i = 0; i < 4; i++) { const b = K.group({ in: bl }); b.rotation.x = i * TAU / 4; K.box([0.006, 0.085, 0.13], 'plastic', { in: b, at: [0, 0, 0.095], rot: [0, 0, 0.45], bevel: 0.003, m: { color: '#5FA8D8', roughness: 0.35 } }); } K.cyl(0.022, 0.03, 'plastic', { in: bl, at: [-0.015, 0, 0], dir: [1, 0, 0], m: { color: '#22303C' } });
      fan.rotation.z = 0.42; const gust = K.swarm(60, new T.CylinderGeometry(0.0016, 0.0016, 0.09, 5).rotateZ(Math.PI / 2), 'glow', { in: fan, m: { color: '#FFFFFF', transparent: true, opacity: 0.45 }, cast: false, order: 5 });
      // the bulb, magnified: sunlight landing on it, particles of air carrying its energy off
      const le = K.group({ at: [LENS.x, LENS.y, LENS.z] }), R = LENS.r; const disc = K.mesh(new T.CircleGeometry(R, 72), 'glow', { in: le, at: [0, 0.16, 0], rot: [Math.PI / 2, 0, 0], cast: false, order: 2, m: { color: '#0F1A28', transparent: true, opacity: 0.90 } }); K.mesh(new T.TorusGeometry(R, 0.010, 12, 90), 'chrome', { in: le, rot: [Math.PI / 2, 0, 0] }); K.box([0.03, 0.03, LENS.z - R], 'castIron', { at: [LENS.x, LENS.y + 0.02, (LENS.z - R) / 2], bevel: 0.004 }); K.cyl(0.10, 0.015, 'castIron', { at: [LENS.x, LENS.y + 0.02, 0] }); const big = K.sphere(0.135, 'gloss', { in: le, seg: 48, m: { color: BCOL[p.bulb], roughness: p.bulb === 'black' ? 0.8 : 0.2 } }); K.cyl(0.042, R - 0.125, 'glass', { in: le, at: [0, 0, 0.12], m: { opacity: 0.3 } });
      const N = 130, air = K.swarm(N, 0.0115, 'glow', { in: le, cast: false, seg: 10, order: 6, m: { color: '#FFFFFF' } }), aS = K.arrow('#FFF2A8', 0.0135), aA = K.arrow('#7CC0FF', 0.0135), aR = K.arrow('#FF8FA8', 0.0135), cC = new T.Color('#6FB4FF'), cH = new T.Color('#FF7A4A'), cc = new T.Color(), link = [K.beam('#FFFFFF', 0.0022), K.beam('#FFFFFF', 0.0022)]; K.keep(K.group({ at: [LENS.x, LENS.y, LENS.z] }), 2 * R, 0.1, 2 * R);
      const mB = K.meter('THE BULB', { at: [nar ? -0.76 : -0.86, -0.80, 0.02], w: 0.60, h: 0.34, tilt: 0.25 }), mW = K.meter('THIN WIRE', { at: [nar ? 0.76 : 0.86, -0.80, 0.02], w: 0.60, h: 0.34, tilt: 0.25 }); let ph = 0, last = 0; void hot;
      // what the heat camera sees
      const paint = [[plt, 4], [col, 2], ...cool.map(o => [o, 5]), [Gd.land.top, 0], [sb, 1], [cb, 2], [big, 2], [disc, 3]];
      return s => {
        const t = s.ta, dt = Math.max(0, t - last); last = t; ph += dt; const P0 = tempP(s.p), Fw = flows(P0, s.b.T), ox = s.px, cl = 1 - clamp(s.p.sun / 900, 0, 1); Gd.sky.at(0.02, 0, 0, t); oc.set({ cover: 0.10 + 0.90 * Math.pow(cl, 0.8), dark: 0.45 * cl * cl, e: t * 0.012 });
        th.position.x = ox; col.scale.z = Math.max(0.02, TZ(clamp(s.b.T, -9, 60)) - BZ - 0.02); fan.position.set(ox - 0.42, -0.20, 0); bl.rotation.x -= dt * (2 + s.p.wind * 7);
        for (let i = 0; i < 60; i++) { const f = (hsh(i, 1) + ph * (0.25 + s.p.wind * 0.32)) % 1, a = hsh(i, 2) * TAU, r = 0.17 * Math.sqrt(hsh(i, 3)); gust.at(i, 0.10 + f * 0.85, Math.cos(a) * r, BZ + Math.sin(a) * r * (1 + 0.4 * f), [0.6 + s.p.wind * 0.18, 1, 1]); } gust.done(Math.round(clamp(s.p.wind / 8, 0.05, 1) * 60));
        // the lens: air streams from the left; a particle that has met the bulb leaves it warmer
        const over = clamp((s.b.T - P0.air) / 10, 0, 1), ue = around(P0).u, sp = 0.10 + 0.16 * Math.sqrt(ue); for (let i = 0; i < N; i++) { const f = (hsh(i, 11) + ph * sp * (0.7 + 0.6 * hsh(i, 12))) % 1, x = (f - 0.5) * 2 * R * 0.96, y0 = (hsh(i, 13) - 0.5) * 2 * R * 0.94, zz = (hsh(i, 14) - 0.5) * 0.10, b = Math.sqrt(Math.max(0, 0.152 * 0.152 - Math.min(0.152 * 0.152, x * x))), y = Math.abs(y0) < b ? Math.sign(y0 || 1) * b : y0, near = Math.abs(y0) < 0.165 && x > -0.03; if (Math.hypot(x, y) > R * 0.95) { air.at(i, 0, 0, 0, 0.0001); continue; } air.at(i, x + 0.004 * Math.sin(t * 9 + i), -0.02 + zz, y + 0.004 * Math.cos(t * 8 + i * 2), 1); cc.copy(cC); if (near && s.ta > 0) cc.lerp(cH, over); air.tint(i, cc); } air.done(N);
        const on = s.ta > 0.05, L0a = w => clamp(w * 1.6, 0, 0.22), base = [LENS.x, LENS.y - 0.14, LENS.z]; const set = (a, A0, B0, w) => { if (!on || w < 0.004) a.set([0, 0, -9], [0, 0, -9]); else a.set(A0, B0); }; const d1 = L0a(Fw.sun), d2 = L0a(Math.abs(Fw.air)), d3 = L0a(Math.abs(Fw.ir)); set(aS, [base[0] - 0.080 - 0.7 * d1, base[1], base[2] + 0.092 + 0.8 * d1], [base[0] - 0.078, base[1], base[2] + 0.090], Fw.sun); set(aA, [base[0] + 0.138, base[1], base[2]], [base[0] + 0.138 + d2, base[1], base[2]], Fw.air); set(aR, [base[0] - 0.138, base[1], base[2] - 0.03], [base[0] - 0.138 - Math.max(d3, 0.07), base[1], base[2] - 0.03], Fw.ir);
        [-1, 1].forEach((k, i) => link[i].set([ox + k * 0.030, -0.03, BZ], [LENS.x + k * R * 0.96, LENS.y, LENS.z + R * 0.25]).power(0.55));
        mB.show(T1(s.b.T), '°C', '#FFB27A'); mW.show(s.fin ? T1(P0.air + wireOver(P0)) : '?', s.fin ? '°C' : '', '#8FD0FF');
        paint.forEach(([o, k]) => { o.userData.temp = k === 0 ? P0.air + LAWN.warm * s.p.sun / 1000 : k === 1 ? P0.air + 0.004 * s.p.sun : k === 3 ? P0.air : k === 4 ? P0.air + 1.5 : k === 5 ? P0.air + LAWN.warm * s.p.sun / 1000 * (1 - 0.82 * o.userData.k) : s.b.T; });
      };
    }, { focus: [0, 0, 0.9], radius: 2.8, refit: true, frame: [[-1.60, -0.85, -0.16], [1.72, 0.3, p.heat ? 2.16 : 1.94]], frameN: !nar ? null : [[-1.36, -0.9, -0.38], [1.46, 0.3, p.heat ? 2.34 : 1.98]], view: { theta: -1.57, phi: 0.12 } });
    G.draw(g, S, sc, p.heat ? { ir: { lo: p.air - 1, hi: p.air + 14, room: p.air } } : {});
    const wv = v => v.toFixed(2) + ' W', LB = []; if (!nar && (!going || S.grip === 'bulb')) [['shade', 'a hook in the shade', 'l', 0, 0.75], ['sun', 'a hook on the lawn', 'l', 0, 0.75], ['screen', 'a hook in the white screen', 'b', 0.10, -0.13]].forEach(([k, text, side, dx, dz]) => { if (k !== p.place) LB.push({ at: [HOOK[k] + dx, -0.12, BZ + dz], text, side, r: 26 }); });
    if (!nar && going && S.b.t > 5) { if (F.sun > 0.004) LB.push({ at: [LENS.x - LENS.r * 0.78, LENS.y, LENS.z + LENS.r * 0.62], text: 'sunlight in', sub: told ? wv(F.sun) : null, side: 'l', r: 30, colour: '#FFF2C0' }); if (Math.abs(F.air) > 0.006) LB.push({ at: [LENS.x + LENS.r * 0.98, LENS.y, LENS.z + 0.02], text: 'out to the air', sub: told ? wv(F.air) : null, side: 'r', r: 14, colour: '#BFE0FF' }); if (Math.abs(F.ir) > 0.006) LB.push({ at: [LENS.x - LENS.r * 0.99, LENS.y, LENS.z - 0.04], text: 'out as infrared', sub: told ? wv(F.ir) : null, side: 'l', r: 22, colour: '#FFC4D0' }); }
    if (told && !nar) LB.push({ at: [S.px - 0.107, -0.02, BZ + 0.01], text: 'thin wire reads the air: about ' + p.air + ' °C', side: S.px > 0.5 ? -2.6 : 0.35, r: 46 }); if (nar && told) LB.push({ at: [S.px - 0.107, -0.02, BZ + 0.01], text: 'thin wire', side: 'l', r: 12 }); if (nar && !told) LB.push({ at: [LENS.x + LENS.r * 0.8, LENS.y, LENS.z + LENS.r * 0.6], text: 'the bulb, magnified', side: 'r', r: 14 });
    G.labels(g, S, LB); G.handle(g, S, [S.px, -0.02, BZ + 0.75], 'bulb', { r: 14 }); G.handle(g, S, [S.px - 0.40, -0.24, BZ + 0.19], 'fan', { r: 11 });
    const o = S.b.T - p.air, set1 = Math.abs(S.b.T - bulbState(q).T) < 0.15;
    K0.header(g, !going ? 'A thermometer to carry, on a ' + p.air + ' °C day' : told ? (Math.abs(o) < 1 ? 'It reads ' + T1(S.b.T) + ' °C: the air’s own temperature' : 'It reads ' + T1(S.b.T) + ' °C, but the air is at about ' + p.air + ': the Sun has warmed the bulb') : S.grip === 'bulb' ? 'Hang it in the shade, on the lawn or in the white screen' : (set1 ? 'It has settled at ' : 'It reads ') + T1(S.b.T) + ' °C ' + (set1 ? '' : 'and is still changing, ') + (p.place === 'sun' ? 'on ' : 'in ') + PLACES[p.place],
      (nar ? 'bulb and air particles magnified · ' : '') + 'the bulb is ' + BULBS[p.bulb].name + ' · wind at the bulb ' + p.wind.toFixed(1) + ' m/s · ' + (going ? since(S.b.t) + ', fifteen times faster than life' : 'bulb and air particles magnified'));
  }

  /* ============================================================
     2 · THE BAROMETER — on the deck of a hut
     ============================================================ */
  const MAPK = 0.56 / 1000, MAPW = 1.32, MAPD = 0.96, HUTY = 0.30;             // the map: metres of table for each km; the hut's place on it
  const RINGS = [1010, 1005, 1000, 995, 990, 985, 980, 975, 970, 965, 1020, 1025, 1030];      // hPa: the lines on the map
  const ringR = (Pc, P) => { const A = Pc - LOW.P0, k = (P - LOW.P0) / A; return k > 0.004 && k < 0.999 ? (A < 0 ? LOW.low : LOW.high) * Math.sqrt(-2 * Math.log(k)) : 0; };   // km from the middle where the pressure is P
  const HILL = { w: 1.32, d: 0.90, h: (x, y) => { const r = Math.hypot((x - 0.18) / 0.44, (y - 0.06) / 0.34); return 0.50 * Math.exp(-Math.pow(r, 2.4) * 0.9); } };       // a hill 500 m high, 1 m of model to 1 km
  const TRACK = (() => { const P = []; for (let i = 0; i <= 60; i++) { const f = i / 60, x = -0.52 + (0.18 + 0.52) * f, y = -0.25 + 0.31 * f; P.push([x, y, HILL.h(x, y)]); } return P; })();
  const onTrack = H => { const h = clamp(H / 1000, TRACK[0][2], 0.4999); for (let i = 1; i < TRACK.length; i++) if (TRACK[i][2] >= h) { const a = TRACK[i - 1], b = TRACK[i], f = (h - a[2]) / Math.max(1e-6, b[2] - a[2]); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, h]; } return TRACK[60]; };
  function dialFace(x, w, h) {
    const c = w / 2, R = w * 0.5, g = x.createRadialGradient(c, c, R * 0.2, c, c, R); g.addColorStop(0, '#FFFDF4'); g.addColorStop(1, '#EFE8D4'); x.fillStyle = g; x.beginPath(); x.arc(c, c, R * 0.995, 0, TAU); x.fill(); x.fillStyle = x.strokeStyle = '#1C2430'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let P = BOX.lo; P <= BOX.hi; P += 1) { const a = needle(P) * RAD, big = P % 10 === 0, mid = P % 5 === 0, r1 = R * 0.72, r0 = R * (big ? 0.635 : mid ? 0.665 : 0.685); x.lineWidth = R * (big ? 0.012 : 0.006); x.beginPath(); x.moveTo(c + Math.sin(a) * r0, c - Math.cos(a) * r0); x.lineTo(c + Math.sin(a) * r1, c - Math.cos(a) * r1); x.stroke(); if (big) { x.font = '700 ' + R * 0.100 + 'px "IBM Plex Sans",sans-serif'; x.fillText(String(P), c + Math.sin(a) * R * 0.535, c - Math.cos(a) * R * 0.535); } }
    x.fillStyle = '#7A3B1E'; WORDS.forEach(([P, t]) => { const a = clamp(needle(P), -127, 127) * RAD, per = 7.2 * RAD; x.font = '700 ' + R * 0.118 + 'px "IBM Plex Sans",sans-serif'; [...t].forEach((ch, i) => { const b = a + (i - (t.length - 1) / 2) * per * (t.length > 7 ? 0.86 : 1); x.save(); x.translate(c + Math.sin(b) * R * 0.855, c - Math.cos(b) * R * 0.855); x.rotate(b); x.fillText(ch, 0, 0); x.restore(); }); });
    x.fillStyle = '#1C2430'; x.font = '700 ' + R * 0.10 + 'px "IBM Plex Sans",sans-serif'; x.fillText('hPa', c, c + R * 0.80);
  }
  function drawBarometer(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_6D, nar = tall(g), told = !!S.fin, going = S.ta > 0, hill = p.job === 'hill', P = baroNow(S), W = hill ? { cloud: 0.12, rain: 0, u: 3, dir: 270 } : stormOf(S);
    const X0 = nar ? -0.50 : -0.86, X1 = nar ? 0.44 : 0.72, KT = nar ? 0.70 : 1, ZT = nar ? 0.98 : 0.92, DZ = 1.20, DR = 0.42, PR0 = 0.068, BXT = 0.13, BXZ = 0.13, BR = 0.26;
    const sc = G.scene(S, 'deck' + p.job + nar, K => {
      const T = K.T, sky = A.skyAt(K, { land: 0.85, cloud: 0, el: 34, az: 222 }), oc = A.overcast(K, { sky }), rain = A.rain(K, 900, { w: 9, d: 5, at: [0, 4.6], z0: -1.5, z1: 5.5, r: 0.0022, len: 0.22, alpha: 0.42, mid: 0.6 });
      // the deck of the hut: planks, a rail, two posts
      for (let i = 0; i < 26; i++) K.box([0.186, 2.9, 0.04], 'wood', { at: [-2.4 + i * 0.192, 0.35, -0.02], rot: [0, 0, 0], bevel: 0.004, m: { color: ['#C9A97E', '#BC9B70', '#D2B58C'][i % 3] } }); K.box([5.2, 0.09, 0.05], 'wood', { at: [0, 1.62, 0.92], bevel: 0.008, m: { color: '#A98459' } }); K.box([5.2, 0.05, 0.05], 'wood', { at: [0, 1.62, 0.14], bevel: 0.006, m: { color: '#A98459' } }); for (let i = 0; i < 26; i++) K.box([0.03, 0.03, 0.78], 'wood', { at: [-2.45 + i * 0.196, 1.62, 0.53], bevel: 0.003, m: { color: '#A98459' } });
      // the barometer: a sealed metal box, a rod on its lid, a toothed wheel, the needle
      const ba = K.group({ at: [X0, 0, 0] }); K.box([0.74, 0.62, 0.05], 'wood', { in: ba, at: [PR0 / 2, 0.10, 0.025], bevel: 0.012, m: { color: '#7A5232' } }); [-1, 1].forEach(s => K.cyl(0.016, DZ - 0.10, 'brass', { in: ba, at: [s * 0.33 + PR0 / 2, 0.16, 0.05] })); K.rod([-0.33 + PR0 / 2, 0.16, DZ - 0.05], [0.33 + PR0 / 2, 0.16, DZ - 0.05], 0.016, 'brass', { in: ba });
      const face = K.group({ in: ba, at: [0, 0.02, DZ] }); K.cyl(DR + 0.035, 0.07, 'brass', { in: face, at: [0, 0.075, 0], dir: [0, -1, 0], bevel: 0.012, seg: 80 }); A.plate(K, DR * 2, DR * 2, dialFace, { in: face, at: [0, 0.0025, 0], rot: [Math.PI / 2, 0, 0], px: 1400 }); const ring = K.mesh(new T.TorusGeometry(DR + 0.012, 0.020, 14, 90), 'brass', { in: face, at: [0, -0.005, 0], rot: [Math.PI / 2, 0, 0] }); void ring;
      const hand = (col, L, w, y) => { const q = K.group({ in: face, at: [0, y, 0] }), s = new T.Shape(); s.moveTo(-w, -0.09); s.lineTo(w, -0.09); s.lineTo(w * 0.55, L * 0.75); s.lineTo(0, L); s.lineTo(-w * 0.55, L * 0.75); K.mesh(new T.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false }), 'plastic', { in: q, rot: [Math.PI / 2, 0, 0], m: { color: col, roughness: 0.4 } }); return q; }, set0 = hand('#C99A36', DR * 0.66, 0.008, -0.010), nd = hand('#14202E', DR * 0.70, 0.014, -0.022); K.cyl(0.026, 0.02, 'brass', { in: face, at: [0, -0.02, 0], dir: [0, -1, 0] }); K.keep(face, DR * 2.1, 0.1, DR * 2.1);
      // the box, cut open to the student
      const bx = K.group({ in: ba, at: [PR0, 0.135, 0.05 + BXZ - 0.09] }), cut = 1.75, NR = 26, NA = 60, disc = () => { const v = [], id = []; for (let j = 0; j <= NR; j++) for (let i = 0; i <= NA; i++) { const r = BR * j / NR, a = -Math.PI / 2 + cut / 2 + (TAU - cut) * i / NA; v.push(Math.cos(a) * r, Math.sin(a) * r, 0); if (j < NR && i < NA) { const q = j * (NA + 1) + i; id.push(q, q + NA + 1, q + 1, q + 1, q + NA + 1, q + NA + 2); } } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(v, 3)); q.setIndex(id); return q; };
      const tin = { color: '#D9C184', metalness: 0.9, roughness: 0.32, side: T.DoubleSide }, lidG = disc(), botG = disc(), lid = K.mesh(lidG, 'brass', { in: bx, m: tin }), bot = K.mesh(botG, 'brass', { in: bx, m: tin }), wall = K.mesh(new T.CylinderGeometry(BR, BR, BXT, NA, 1, true, 0, TAU - cut).rotateX(Math.PI / 2), 'brass', { in: bx, at: [0, 0, BXT / 2], m: tin }); wall.rotation.z = cut / 2 + 0; const shape = (geo, z0, s, sg) => { const Q = geo.attributes.position; for (let k = 0; k < Q.count; k++) { const r = Math.hypot(Q.getX(k), Q.getY(k)) / BR; Q.setZ(k, z0 + sg * (s * (1 - r * r) * (1 - r * r * 0.2) + 0.006 * Math.sin(r * TAU * 3.2) * (r > 0.22 ? 1 : 0))); } Q.needsUpdate = true; geo.computeVertexNormals(); }; shape(botG, 0, 0.004, -1);
      const coil = K.mesh(new T.TubeGeometry(new (class extends T.Curve { getPoint(u) { const a = u * TAU * 6; return new T.Vector3(Math.cos(a) * 0.055, Math.sin(a) * 0.055, u); } })(), 200, 0.0075, 8, false), 'steel', { in: bx }), rodB = K.cyl(0.010, 1, 'chrome', { in: bx, at: [0, 0, 0], bevel: 0 }), teeth = K.group({ in: bx }); for (let i = 0; i < 22; i++) K.box([0.016, 0.014, 0.008], 'chrome', { in: teeth, at: [-0.012, 0, i * 0.0195], bevel: 0 });
      const N = 150, air = K.swarm(N, 0.0075, 'glow', { in: bx, cast: false, seg: 8, order: 5, m: { color: '#8CC4FF' } });
      // the table: a map with a storm to drag, or a hill with a hut to pull
      const tb = K.group({ at: [X1, 0.1, 0] }), top = K.group({ in: tb, at: [0, 0, ZT] }); top.scale.setScalar(KT); top.rotation.x = hill ? 0.10 : 0.92; [-1, 1].forEach(s => { K.cyl(0.022, ZT - 0.04, 'wood', { in: tb, at: [s * 0.36 * KT, 0.12, 0], m: { color: '#7A5232' } }); }); K.box([0.95 * KT, 0.34, 0.035], 'wood', { in: tb, at: [0, 0.12, 0.02], bevel: 0.01, m: { color: '#7A5232' } });
      let low = null, sw = null, rings = [], pathL = null, hut = null, letter = null;
      const cabin = (q, k) => { K.box([0.05 * k, 0.04 * k, 0.034 * k], 'wood', { in: q, at: [0, 0, 0.017 * k], bevel: 0.001, m: { color: '#B5642F' } }); const s = new T.Shape(); s.moveTo(-0.027 * k, 0); s.lineTo(0.027 * k, 0); s.lineTo(0, 0.026 * k); K.mesh(new T.ExtrudeGeometry(s, { depth: 0.062 * k, bevelEnabled: false }), 'matt', { in: q, at: [-0.031 * k, 0, 0.034 * k], rot: [Math.PI / 2, Math.PI / 2, 0], m: { color: '#8E2F28' } }); K.box([0.011 * k, 0.002, 0.021 * k], 'matt', { in: q, at: [0.006 * k, -0.0205 * k, 0.011 * k], bevel: 0, m: { color: '#F4E3B0' } }); };
      if (!hill) {
        K.box([MAPW + 0.06, MAPD + 0.06, 0.035], 'wood', { in: top, at: [0, 0, -0.021], bevel: 0.01, m: { color: '#6B4629' } });
        A.land(K, { in: top, w: MAPW, d: MAPD, nx: 80, ny: 60, base: -0.004, h: (u, v) => 0.012 * Math.max(0, A.ridge(u * 3 + 2, v * 2.4, 4, 21) - 0.45) * A.smooth(0.1, 0.35, u) , tint: (u, v, z, s, n) => { const co = A.fbm(u * 3.2, v * 2.6, 5, 33) + 0.42 * (u - 0.16), k = 0.92 + 0.12 * n; let c; if (co < 0.41) c = A.mix3([58, 112, 150], [96, 152, 180], A.smooth(0.24, 0.41, co)); else { c = A.mix3([128, 152, 92], [186, 172, 118], A.fbm(u * 5, v * 5, 4, 12)); c = A.mix3(c, [150, 128, 98], A.smooth(0.002, 0.006, z)); if (co < 0.418) c = [70, 84, 80]; const rv = Math.abs(A.fbm(u * 6 + 9, v * 6, 4, 51) - 0.5); if (rv < 0.006) c = [70, 124, 168]; } return [c[0] * k, c[1] * k, c[2] * k]; }, px: 1024 });
        const gx = [], per = 250; for (let i = -4; i <= 4; i++) gx.push([[i * per * MAPK, -MAPD / 2], [i * per * MAPK, MAPD / 2]]); gx.forEach(([a, b]) => { const l = K.track(2, '#FFFFFF', { in: top, alpha: 0.16 }); l.set([[a[0], a[1], 0.014], [b[0], b[1], 0.014]]); });
        pathL = K.swarm(40, new T.BoxGeometry(0.018, 0.0035, 0.001), 'glow', { in: top, m: { color: '#FFF0B8', transparent: true, opacity: 0.85 }, cast: false, order: 4 }); low = K.group({ in: top }); RINGS.forEach(v => { const l = K.track(97, '#FFFFFF', { in: top, alpha: 0.9 }); rings.push([v, l]); });
        sw = K.mesh(new T.PlaneGeometry(MAPW, MAPD), new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { c: { value: new T.Vector2() }, A: { value: 30 }, s: { value: 400 }, l: { value: LOW.lead }, t: { value: 0 }, wh: { value: new T.Vector2(MAPW / MAPK / 2, MAPD / MAPK / 2) } }, vertexShader: 'varying vec2 q; uniform vec2 wh; void main(){ q = (uv - 0.5) * 2.0 * wh; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader: `varying vec2 q; uniform vec2 c; uniform float A, s, l, t; float hs(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y * 3.7); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + vec2(1, 1)), f.x), f.y); } float fb(vec2 p){ return n(p) * 0.5 + n(p * 2.1 + 7.0) * 0.27 + n(p * 4.3 + 3.0) * 0.15 + n(p * 8.9) * 0.08; }
            void main(){ vec2 d = q - c; float a = A * exp(-(dot(d - vec2(l, 0.0), d - vec2(l, 0.0))) / (2.0 * s * s)), r = length(d), th = atan(d.y, d.x), tw = th - 2.6 * log(r / 160.0 + 0.35) - t * 0.10; vec2 e = vec2(cos(tw), sin(tw)) * r; float w = fb(e * 0.0062 + 20.0), arm = 0.5 + 0.5 * sin(tw * 2.0 + 0.6), k = smoothstep(1.0, 12.0, a); float cv = k * smoothstep(0.62 - 0.52 * k, 0.86 - 0.40 * k, w * 0.72 + arm * 0.36) * (0.35 + 0.65 * smoothstep(20.0, 95.0, r)); float sh = 0.80 + 0.35 * (w - fb(e * 0.0062 + 20.12)) * 4.0; gl_FragColor = vec4(vec3(sh, sh * 1.01, sh * 1.03), cv * 0.93); }` }), { in: top, at: [0, 0, 0.040], cast: false, receive: false, order: 4 });
        letter = K.screen(0.15, 0.15, { in: top, clear: true, px: 256 }); letter.renderOrder = 7; letter.material.depthTest = false; const hq = K.group({ in: top, at: [0, HUTY, 0.012] }); hq.rotation.x = -0.35; cabin(hq, 1.25); hut = hq; K.keep(top, MAPW * KT, MAPD * KT, 0.1);
      } else {
        const land = A.land(K, { in: top, w: HILL.w, d: HILL.d, nx: 150, ny: 110, base: -0.14, h: (u, v) => { const x = (u - 0.5) * HILL.w, y = (v - 0.5) * HILL.d; return HILL.h(x, y) + 0.02 * (A.fbm(u * 8, v * 6, 4, 3) - 0.5) * A.smooth(0.03, 0.12, Math.hypot(x - 0.18, y - 0.06)) * 0.5; }, tint: (u, v, z, s, n) => { const f = A.fbm(u * 22, v * 16, 4, 8), k = 0.80 + 0.30 * n; let c = A.mix3([96, 134, 62], [150, 156, 88], A.fbm(u * 7, v * 5, 3, 2)); c = A.mix3(c, [52, 84, 40], A.smooth(0.50, 0.60, f) * 0.85); c = A.mix3(c, [142, 134, 120], A.smooth(1.05, 1.45, s)); return [c[0] * k, c[1] * k, c[2] * k]; }, cut: { s: A.strata({ s: 0.022, len: 1.3 }), e: A.strata({ s: 0.022, len: 0.9 }), w: A.strata({ s: 0.022, len: 0.9 }) }, px: 1024 }); void land;
        K.box([HILL.w + 0.06, HILL.d + 0.06, 0.03], 'wood', { in: top, at: [0, 0, -0.155], bevel: 0.008, m: { color: '#6B4629' } }); const tr = TRACK.map(q => [q[0], q[1], q[2] + 0.010]); [-1, 1].forEach(s => K.tube(tr.map(q => [q[0] + s * 0.007, q[1] - s * 0.007, q[2]]), 0.0022, 'steel', { in: top, seg: 6, steps: 160 })); for (let i = 1; i < 60; i += 1.5) { const q = tr[Math.floor(i)]; K.box([0.024, 0.004, 0.003], 'wood', { in: top, at: [q[0], q[1], q[2] - 0.002], rot: [0, 0, -0.785], bevel: 0, m: { color: '#5B3D25' } }); } const L1 = []; for (let i = 0; i < 90; i++) { const x = (A.hash(i, 1, 5) - 0.5) * 1.24, y = (A.hash(i, 2, 5) - 0.5) * 0.84, z = land.z(x, y); if (z > 0.26 || TRACK.some(q => Math.hypot(q[0] - x, q[1] - y) < 0.05)) continue; L1.push([x, y, z - 0.002, 0.022 + 0.014 * A.hash(i, 3, 5), A.hash(i, 4, 5) > 0.5 ? 0 : 1]); } A.trees(K, L1, { in: top }); hut = K.group({ in: top }); cabin(hut, 1.5); K.keep(top, HILL.w * KT, HILL.d * KT, 0.5 * KT);
      }
      const v3 = new T.Vector3(); let last = 0, ph = 0;
      return s => {
        const t = s.ta, dt = Math.max(0, t - last); last = t; ph += dt; const Pn = baroNow(s), w = s.p.job === 'hill' ? { cloud: 0.12, rain: 0, u: 3 } : stormOf(s), dk = A.smooth(0.5, 6, w.rain), sm2 = swell(Pn) / 1000 * BOX.draw * 8;
        sky.at(s.p.job === 'hill' ? 0.012 + s.H / 1000 : 0.09, 0, 0, t); oc.set({ cover: 0.16 + 0.84 * w.cloud, dark: 0.15 * w.cloud + 0.75 * dk, rain: clamp(w.rain / 5, 0, 1), e: -(s.p.job === 'hill' ? t * 0.02 : (s.sh + 24) * 0.10), n: 0 }); rain.step(t, w.rain / 6, 9, clamp(w.u / 9, 0, 1));
        nd.rotation.y = needle(Pn) * RAD; set0.rotation.y = needle(s.hist.length ? s.hist[0][1] : Pn) * RAD; shape(lidG, BXT, 0.030 + sm2, 1); const zl = BXT + 0.030 + sm2; coil.scale.z = Math.max(0.03, zl - 0.01); coil.position.z = 0.0; rodB.position.z = zl; rodB.scale.z = DZ - 0.13; teeth.position.z = zl + DZ - 0.62;
        for (let i = 0; i < N; i++) { const inside = i < 3, a = hsh(i, 1) * TAU, sp = 0.5 + hsh(i, 2), q = tri(hsh(i, 3) * 2 + ph * 0.35 * sp), q2 = tri(hsh(i, 4) * 2 + ph * 0.27 * sp); if (inside) { air.at(i, (q - 0.5) * 0.30, -0.05, 0.02 + q2 * (BXT - 0.02), 1); continue; } const r = 0.02 + 0.40 * q, x = Math.cos(a) * r, y = -0.16 * Math.abs(Math.sin(a)), rr = Math.min(1, Math.abs(x) / BR), z0 = Math.abs(x) < BR ? BXT + (0.030 + sm2) * (1 - rr * rr) + 0.012 : 0.0; air.at(i, x, y, z0 + q2 * 0.30, 1); } air.done(Math.round(N * Pn / 1050));
        if (low) {
          const pr = s.p, st = stormOf(s), cx = st.x * MAPK, cy = HUTY + st.y * MAPK, a = pr.Pc - LOW.P0, R2 = v => { const r = ringR(pr.Pc, v); return r; }; sw.material.uniforms.c.value.set(st.x, HUTY / MAPK + st.y); sw.material.uniforms.A.value = Math.max(0, -a); sw.material.uniforms.t.value = t;
          rings.forEach(([v, l]) => { const r = R2(v); l.visible = r > 12; if (!l.visible) return; const Q = []; for (let i = 0; i <= 96; i++) { const an = i / 96 * TAU, x = cx + Math.cos(an) * r * MAPK, y = cy + Math.sin(an) * r * MAPK; Q.push([clamp(x, -MAPW / 2, MAPW / 2), clamp(y, -MAPD / 2, MAPD / 2), 0.046]); } l.set(Q); });
          for (let i = 0; i < 40; i++) pathL.at(i, -MAPW / 2 + 0.02 + i * 0.033, HUTY - pr.d * MAPK, 0.015, 1); pathL.done(40); letter.visible = Math.abs(a) >= 1; letter.position.set(clamp(cx, -MAPW / 2 + 0.05, MAPW / 2 - 0.05), cy, 0.060); letter.paint(a < 0 ? 'L' : 'H', (x, W0, H0) => { x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 ' + H0 * 0.86 + 'px "IBM Plex Sans",sans-serif'; x.lineWidth = 16; x.strokeStyle = '#FFFFFF'; x.fillStyle = a < 0 ? '#C22A2A' : '#1F5FC0'; const c = a < 0 ? 'L' : 'H'; x.strokeText(c, W0 / 2, H0 * 0.54); x.fillText(c, W0 / 2, H0 * 0.54); });
          s.lowAt = low.parent.localToWorld(v3.set(clamp(cx, -MAPW / 2 + 0.05, MAPW / 2 - 0.05), cy, 0.06)).toArray();
        } else { const q = onTrack(s.H), q2 = onTrack(s.p.H); hut.position.set(q[0], q[1], q[2] + 0.012); s.lowAt = top.localToWorld(v3.set(q2[0], q2[1], q2[2] + 0.13)).toArray(); s.footAt = top.localToWorld(v3.set(-0.52, -0.25, 0.03)).toArray(); }
        if (low) { const cx = clamp(stormOf(s).x * MAPK, -MAPW / 2 + 0.05, MAPW / 2 - 0.05); s.lowRail = [top.localToWorld(v3.set(cx, HUTY, 0.06)).toArray(), top.localToWorld(v3.set(cx, HUTY - 1200 * MAPK, 0.06)).toArray()]; } else if (!s.trackW) s.trackW = TRACK.map(q => top.localToWorld(v3.set(q[0], q[1], q[2] + 0.13)).toArray());
        s.hutAt = top.localToWorld(v3.set(hut.position.x, hut.position.y, hut.position.z + 0.06)).toArray();
      };
    }, { focus: [0, 0, 0.8], radius: 2.4, frame: nar ? [[-0.98, -0.3, -0.02], [0.93, 0.4, 1.72]] : [[-1.42, -0.35, -0.02], [1.46, 0.4, 1.68]], view: { theta: -1.57, phi: 0.14 } });
    G.draw(g, S, sc, {}); const LB = [];
    if (!nar) { LB.push({ at: [X0 + PR0 + 0.10, -0.1, 0.13], text: 'a box with almost no air in it', side: 0.55, r: 60 }); if (told || going) LB.push({ at: [X0 + PR0, -0.02, 0.42], text: 'its lid moves, the rod turns the needle', side: 'r', r: 50 }); }
    if (nar) LB.push({ at: [X0 + PR0 + 0.10, -0.1, 0.13], text: 'a box with little air', side: 'r', r: 30 });
    if (S.hutAt) LB.push({ at: S.hutAt, text: hill ? 'the hut, ' + S.H.toFixed(0) + ' m up' : 'the hut you are in', side: hill && !nar ? 'l' : 'r', r: 24 }); G.labels(g, S, LB); if (S.lowAt && (hill || !going)) G.handle(g, S, S.lowAt, hill ? 'hut' : 'low', { r: hill ? 14 : 20 });
    const d0 = S.hist.length ? P - S.hist[0][1] : 0, day = (S.sh + STORM) / 24, dN = S.sh >= STORM - 0.01, L0 = hill ? (S.H < 1 && !going ? 'A hut at the foot of a hill, under a sky that will not change' : Math.abs(S.H - p.H) < 1 && going ? 'The needle points to ' + wordOf(P) + '. The Sun is shining' : 'Riding up: ' + S.H.toFixed(0) + ' m, ' + P.toFixed(0) + ' hPa') : !going ? (p.Pc > LOW.P0 + 1 ? 'A high of ' : p.Pc < LOW.P0 - 1 ? 'A low of ' : 'Flat air of ') + p.Pc + ' hPa will pass ' + (p.d < 1 ? 'right over the hut' : p.d + ' km from the hut') : 'Hour ' + (S.sh + STORM).toFixed(0) + ' of 48: ' + P.toFixed(0) + ' hPa' + (W.rain > 0.5 ? ', and rain is falling' : W.cloud > 0.75 ? ', and the sky is covered' : ''); void d0; void day; void dN;
    const Ps = S.hist.map(q => q[1]), lo = Math.min(...Ps), hi = Math.max(...Ps), P0 = Ps[0], end = !hill && told ? (P0 - lo >= P_EDGE ? 'It fell to ' + lo.toFixed(0) + ' hPa as the low went by, and climbed back to ' + P.toFixed(0) : hi - P0 >= P_EDGE ? 'It climbed to ' + hi.toFixed(0) + ' hPa as the high went by, and sank back to ' + P.toFixed(0) : 'It passed, and the needle hardly moved') : null;
    K0.header(g, end || L0, nar ? 'box 8 × life size, its movement 200 × more · ' + (hill ? S.H.toFixed(0) + ' m up, ' + P.toFixed(0) + ' hPa' : '2 h each second') : (hill ? S.H.toFixed(0) + ' m up the hill, ' + P.toFixed(0) + ' hPa · the hill is a true-shape model, 1 m to 1 km · ' : '2 hours of weather each second · ') + 'the box is drawn 8 times life size, its movement 200 times more');
  }

  /* ============================================================
     3 · THE COLD CAN, AND TWO THERMOMETERS ON A HANDLE
     ============================================================ */
  /* a thermometer to read from across the room: .read(T); its scale runs lo … hi over the height H */
  function bigThermo(K, A, lo, hi, H, o) {
    const g = K.group(o), w = H * (o.w || 0.30), z0 = 0.10 * H, z1 = 0.955 * H, Z = t => z0 + (clamp(t, lo, hi) - lo) / (hi - lo) * (z1 - z0), st = o.step || 5; K.box([w, H * 0.030, H], 'plastic', { in: g, at: [0, H * 0.022, H / 2], bevel: H * 0.010, m: { color: '#EEEBE2', roughness: 0.5 } });
    A.plate(K, w * 0.94, H * 0.97, (x, W, h) => { const Y = t => h * (1 - (Z(t) / H - 0.015) / 0.97); x.fillStyle = '#FBFAF4'; x.fillRect(0, 0, W, h); x.fillStyle = '#17212E'; x.textBaseline = 'middle'; x.textAlign = 'left'; for (let t = lo; t <= hi; t++) { const big = t % st === 0; x.fillRect(W * 0.40, Y(t) - (big ? 2 : 1), W * (big ? 0.17 : 0.09), big ? 4 : 2); if (big && Y(t) > h * 0.05) { x.font = '700 ' + h * 0.050 + 'px "IBM Plex Sans",sans-serif'; x.fillText(String(t).replace('-', '−'), W * 0.61, Y(t)); } } x.font = '700 ' + h * 0.045 + 'px "IBM Plex Sans",sans-serif'; x.fillText('°C', W * 0.05, h * 0.05); }, { in: g, at: [0, H * 0.006, H / 2], rot: [Math.PI / 2, 0, 0], px: 640 });
    const X = -w * 0.21; K.cyl(H * 0.014, H * 0.92, 'glass', { in: g, at: [X, -H * 0.004, H * 0.055], order: 6, m: { opacity: 0.18 } }); K.sphere(H * 0.028, 'gloss', { in: g, at: [X, -H * 0.004, H * 0.052], m: { color: o.col || '#D2202C' } }); const c = K.cyl(H * 0.0085, 1, 'gloss', { in: g, at: [X, -H * 0.004, H * 0.052], bevel: 0, m: { color: o.col || '#D2202C' } }); g.read = t => { c.scale.z = Math.max(1e-4, Z(t) - H * 0.052); }; g.zOf = Z; g.wide = w; return g;
  }
  const CANX = 0.0;
  function drawHumidity(S, g) { return S.p.tool === 'can' ? drawCan(S, g) : drawWhirl(S, g); }
  function drawCan(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_6D, nar = tall(g), told = !!S.fin, going = S.ta > 0, C = S.C, TH = nar ? 0.23 : 0.215, TX = nar ? -0.098 : -0.118, BX = nar ? -0.105 : -0.205, LX = nar ? 0.118 : 0.150, LZ = nar ? 0.205 : 0.138, LR = nar ? 0.070 : 0.082, YB = nar ? -0.105 : -0.06;
    const sc = G.scene(S, 'can' + nar, K => {
      const T = K.T, lb = K.lab({ w: 1.7, d: 1.0, room: 0.72, tint: '#DDE7F0', turn: 0.9 }); void lb;
      // the can: bright steel, rolled at both ends, nearly full of water
      const cn = K.group({ at: [CANX, 0, 0] }), R = TIN.r, H = TIN.h; const envc = document.createElement('canvas'); envc.width = 512; envc.height = 256; { const x = envc.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#A9B4BE'); gr.addColorStop(0.40, '#75818D'); gr.addColorStop(0.50, '#2A323B'); gr.addColorStop(0.58, '#7F8890'); gr.addColorStop(1, '#B4BABF'); x.fillStyle = gr; x.fillRect(0, 0, 512, 256); for (let i = 0; i < 9; i++) { x.fillStyle = i % 3 === 0 ? 'rgba(235,242,248,.95)' : i % 3 === 1 ? 'rgba(22,28,36,.85)' : 'rgba(60,76,92,.7)'; x.fillRect(i * 57 + 8, 24, i % 3 === 0 ? 14 : 24, 108); } } const envt = new T.CanvasTexture(envc); envt.mapping = T.EquirectangularReflectionMapping; envt.colorSpace = T.SRGBColorSpace; K.sc.trash.push(envt);
      K.lathe([[0, 0.002], [R * 0.93, 0.002], [R * 0.97, 0.0], [R + 0.0012, 0.0015], [R + 0.0012, 0.0045], [R, 0.006], [R, H * 0.30], [R + 0.0007, H * 0.31], [R, H * 0.32], [R, H * 0.62], [R + 0.0007, H * 0.63], [R, H * 0.64], [R, H - 0.004], [R + 0.0014, H - 0.003], [R + 0.0014, H], [R - 0.0004, H], [R - 0.0008, H - 0.004], [R - 0.0008, 0.004], [0, 0.004]], 'steel', { in: cn, m: { color: '#F2F6F9', metalness: 1, roughness: 0.13, envMap: envt, envMapIntensity: 1.0, side: T.DoubleSide } }); K.contact(R * 1.7, { in: cn }); K.keep(K.group({ in: cn, at: [0, 0, H / 2] }), R * 2.1, R * 2.1, H);
      const wt = K.mesh(new T.CircleGeometry(R - 0.001, 48), 'liquid', { in: cn, order: 3, m: { color: '#BFE4F2', opacity: 0.62, side: T.DoubleSide } }), dk = K.mesh(new T.CircleGeometry(R - 0.001, 48), 'matt', { in: cn, at: [0, 0, 0.02], m: { color: '#5A6B78' } }), ice = K.swarm(18, new T.RoundedBoxGeometry(0.0215, 0.0215, 0.0215, 3, 0.003), 'ice', { in: cn, order: 5, m: { opacity: 0.62, color: '#EAF7FD' } }), stk = K.rod([0, 0, 0.02], [0.028, 0.012, H + 0.055], 0.0022, 'glass', { in: cn, order: 6, m: { opacity: 0.5 } }); void dk;
      // fog: a white film, thicker with every tenth of a gram; then beads that grow and run
      const ft = K.screen(1, 1, { px: 512, clear: true }); ft.visible = false; const fc = document.createElement('canvas'); fc.width = 512; fc.height = 256; const fx = fc.getContext('2d'), im = fx.createImageData(512, 256); for (let j = 0; j < 256; j++) for (let i = 0; i < 512; i++) { const v = 0.84 + 0.16 * A.fbm(i / 12, j / 12, 4, 77) + 0.05 * (A.hash(i, j, 4) - 0.5), q = (j * 512 + i) * 4; im.data[q] = im.data[q + 1] = im.data[q + 2] = 255; im.data[q + 3] = 255 * clamp(v, 0, 1); } fx.putImageData(im, 0, 0); const tx = new T.CanvasTexture(fc); K.sc.trash.push(tx);
      const fog = K.mesh(new T.CylinderGeometry(R + 0.0010, R + 0.0010, 1, 72, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), new T.MeshPhysicalMaterial({ color: '#EEF4F8', map: tx, transparent: true, opacity: 0, roughness: 1, depthWrite: false }), { in: cn, order: 4, cast: false }), NB = 1500, bd = K.swarm(NB, new T.SphereGeometry(1, 10, 7), new T.MeshPhysicalMaterial({ color: '#DCEBF4', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.72, clearcoat: 1, envMapIntensity: 1.6 }), { in: cn, order: 5, cast: false });
      const pool = K.mesh(new T.CircleGeometry(1, 48), 'liquid', { at: [CANX, 0, 0.0006], order: 2, cast: false, m: { color: '#BFDDEB', opacity: 0.5, roughness: 0.05 } });
      // the bowl of ice, the thermometer on the can's wall with the student's mark, the magnified wall
      const bw = K.group({ at: [BX, YB, 0] }); const jar = nar ? 0.036 : 0.050; K.vessel([[0, 0.003], [jar * 0.55, 0.003], [jar * 0.86, jar * 0.35], [jar, jar * 0.8]], { in: bw, t: 0.002 }); for (let i = 0; i < 9; i++) K.box([0.019, 0.019, 0.019], 'ice', { in: bw, at: [Math.cos(i * 2.4) * jar * (i < 6 ? 0.45 : 0.2), Math.sin(i * 2.4) * jar * (i < 6 ? 0.45 : 0.2), 0.016 + (i > 5 ? 0.018 : 0)], rot: [i, i * 2, i * 0.7], bevel: 0.0025, order: 5, m: { opacity: 0.6, color: '#EAF7FD' } }); K.contact(jar * 1.3, { in: bw });
      const cube = K.box([0.0215, 0.0215, 0.0215], 'ice', { bevel: 0.003, order: 6, m: { opacity: 0.72, color: '#EAF7FD' } });
      const th = bigThermo(K, A, 0, 35, TH, { at: [TX, nar ? 0.03 : 0.02, 0.012] }); K.box([th.wide * 1.25, 0.07, 0.012], 'castIron', { at: [TX, nar ? 0.03 : 0.02, 0.006], bevel: 0.003 }); K.cable([[TX + th.wide * 0.3, 0.03, 0.05], [TX + th.wide * 0.55, 0.0, 0.03], [CANX - R - 0.012, -0.006, 0.040], [CANX - R + 0.001, -0.010, 0.058]], '#B0302A', { r: 0.0013 }); K.keep(th, th.wide * 2, 0.02, TH * 2); const clip = K.group({ in: th }); K.box([th.wide * 0.52, 0.006, 0.0042], 'plastic', { in: clip, at: [-th.wide * 0.30, -0.006, 0], bevel: 0.0008, m: { color: '#1F7FD8' } }); K.mesh(new T.ConeGeometry(0.0075, 0.013, 4), 'plastic', { in: clip, at: [-th.wide * 0.62, -0.006, 0], rot: [0, 0, -Math.PI / 2], m: { color: '#1F7FD8' } });
      const le = K.group({ at: [LX, 0.0, LZ] }); K.mesh(new T.CircleGeometry(LR, 72), 'glow', { in: le, at: [0, 0.012, 0], rot: [Math.PI / 2, 0, 0], cast: false, order: 2, m: { color: '#101C2A', transparent: true, opacity: 0.93 } }); K.mesh(new T.TorusGeometry(LR, 0.0026, 12, 90), 'chrome', { in: le, rot: [Math.PI / 2, 0, 0] }); K.rod([LX, 0.014, 0], [LX, 0.014, LZ - LR], 0.0035, 'castIron'); K.cyl(0.026, 0.005, 'castIron', { at: [LX, 0.014, 0] }); K.keep(K.group({ at: [LX, 0, LZ] }), 2 * LR, 0.02, 2 * LR);
      const WX = -LR * 0.52, ws = new T.Shape(); { const a0 = Math.acos(-0.52 / 0.985); ws.absarc(0, 0, LR * 0.985, a0, TAU - a0, false); ws.closePath(); K.mesh(new T.ShapeGeometry(ws, 40), 'steel', { in: le, at: [0, 0.008, 0], rot: [Math.PI / 2, 0, 0], cast: false, m: { color: '#98A2AB', metalness: 0.6, roughness: 0.4 } }); }
      const NV = 60, NL = 300, vap = K.swarm(NV, A.h2o(T, LR * 0.030), 'gloss', { in: le, cast: false, order: 6, m: { color: '#FFFFFF', vertexColors: true, emissive: '#666666', emissiveIntensity: 0.5 } }), lay = K.swarm(NL, A.h2o(T, LR * 0.030), 'gloss', { in: le, cast: false, order: 6, m: { color: '#FFFFFF', vertexColors: true, emissive: '#666666', emissiveIntensity: 0.5 } }), gas = K.swarm(26, LR * 0.022, 'glow', { in: le, cast: false, order: 5, seg: 10, m: { color: '#5C7388' } }), lnk = [K.beam('#FFFFFF', 0.0006), K.beam('#FFFFFF', 0.0006)], qq = new T.Quaternion(), ee = new T.Euler();
      const mW = K.meter('THE WALL', { at: [nar ? 0.02 : 0.292, nar ? -0.125 : 0.0, nar ? 0 : 0.072], w: nar ? 0.125 : 0.108, h: 0.062, tilt: 0.3 }), mD = K.meter('DEW POINT', { at: [nar ? 0.155 : 0.292, nar ? -0.125 : -0.010, 0], w: nar ? 0.125 : 0.108, h: 0.062, tilt: 0.3 }); if (!nar) { K.box([0.116, 0.07, 0.004], 'steel', { at: [0.292, 0.012, 0.070], bevel: 0.001 }); [-1, 1].forEach(q => K.box([0.004, 0.06, 0.070], 'steel', { at: [0.292 + q * 0.060, 0.016, 0.035], bevel: 0.001 })); } let last = 0, ph = 0;
      return s => {
        const C = s.C, t = s.ta, dt = Math.max(0, t - last); last = t; ph += dt; const H1 = Math.min(TIN.h - 0.004, wetH(C) + 0.004), gm = canDew(C), F = fogOf(C), nI = C.ice.length; wt.position.z = H1; const stir = s.ta > 0 ? ph * 1.6 : 0; stk.rotation.z = stir * 1.5;
        for (let i = 0; i < 18; i++) { if (i >= nI) { ice.at(i, 0, 0, -9, 0.001); continue; } const k = Math.cbrt(C.ice[i] / TIN.cube), ring = i < 7 ? 0.66 : i < 9 ? 0.18 : i < 15 ? 0.60 : 0.15, a = (i < 7 ? i * TAU / 7 : i * 2.2) + stir * 0.5, up = i < 9 ? -0.006 : -0.024; ee.set(0.3 * Math.sin(i * 7 + ph), 0.3 * Math.cos(i * 5 + ph * 1.2), i * 1.7 + stir * 0.5); qq.setFromEuler(ee); ice.at(i, Math.cos(a) * ring * R * 0.92, Math.sin(a) * ring * R * 0.92, H1 + up * k, Math.max(0.05, k), qq); } ice.done(18);
        const sp0 = A.smooth(0, 0.45, F), zl = 0.005 + (H1 - 0.005) * (1 - sp0); fog.position.z = zl; fog.scale.z = Math.max(0.001, H1 - zl); fog.material.opacity = 0.86 * Math.max(F, 0.45 * A.smooth(0, 0.08, F)) * (1 - 0.45 * A.smooth(8, 60, gm)); const r0 = 0.00016 * Math.cbrt(Math.max(0, gm)), nb = gm > 4 ? NB : 0; for (let i = 0; i < nb; i++) { const a = hsh(i, 1) * TAU, big = 0.5 + 1.1 * Math.pow(hsh(i, 2), 3) * 2, run = gm > 55 && hsh(i, 5) > 0.985 ? (ph * 0.16 + hsh(i, 6)) % 1 : 0, z = 0.006 + (H1 - 0.007) * hsh(i, 3) * (1 - run), r = r0 * big * (run ? 1.7 : 1) * A.smooth(4, 12, gm); bd.at(i, Math.cos(a) * (R + 0.0007), Math.sin(a) * (R + 0.0007), z, [r, r, r * (run ? 1.6 : 1.05)]); } bd.done(nb); const pr = Math.min(0.030, Math.sqrt(C.ran) * 0.75); pool.visible = pr > 0.002; pool.scale.setScalar(R + pr);
        th.read(C.Ts); clip.position.z = th.zOf(s.p.mark); const f = s.cube; cube.visible = f != null; if (f != null) cube.position.set(BX + (CANX - BX) * f, YB * (1 - f), 0.045 + 0.13 * Math.sin(Math.PI * Math.min(1, f) * 0.62)); if (f == null && s.C.cubes < s.p.cubes && s.ta > 0 && s.drop < 0.6) { const q = 1 - s.drop / 0.6; cube.visible = true; cube.position.set(CANX, 0, TIN.h + 0.09 - 0.08 * q * q); }
        // the wall, magnified: more vapour particles stick than leave once it is colder than the dew point
        const e = s.p.rh / 100 * es(s.p.room), keep = clamp(1 - es(C.Ts) / e, 0, 1), nv = Math.round(clamp(vapOf(s.p.room, s.p.rh) * 1.55, 3, NV)), x1 = LR * 0.80, on = gm > 0.02; for (let i = 0; i < NV; i++) { if (i >= nv) { vap.at(i, 0, 0, 0, 0.0001); continue; } const f = (hsh(i, 21) + ph * 0.16 * (0.7 + 0.6 * hsh(i, 22))), c = Math.floor(f), u = f - c, st = on && hsh(i * 7 + c, 23) < keep, go = u < 0.5 ? 1 - u * 2 : st ? null : (u - 0.5) * 2, y0 = (hsh(i * 3 + c, 24) - 0.5) * 1.3 * LR, y1 = (hsh(i * 3 + c, 25) - 0.5) * 1.5 * LR; if (go == null) { vap.at(i, 0, 0, 0, 0.0001); continue; } const x = WX + LR * 0.05 + (x1 - WX) * go, y = y0 + (y1 - y0) * go; if (Math.hypot(x, y) > LR * 0.93) { vap.at(i, 0, 0, 0, 0.0001); continue; } ee.set(i + ph * 1.3, 0, i * 2 + ph); qq.setFromEuler(ee); vap.at(i, x, -0.002, y, 1, qq); } vap.done(NV);
        for (let i = 0; i < 26; i++) { const x = WX + LR * 0.06 + tri(hsh(i, 31) * 2 + ph * 0.21 * (0.6 + hsh(i, 32))) * (x1 - WX), y = (tri(hsh(i, 33) * 2 + ph * 0.17 * (0.6 + hsh(i, 34))) - 0.5) * 1.8 * LR; gas.at(i, x, 0.003, y, Math.hypot(x, y) > LR * 0.93 ? 0.0001 : 1); } gas.done(26);
        const nl = Math.round(NL * clamp(Math.sqrt(gm / 60), 0, 1)); let k = 0; for (let i = 0; i < NL && k < nl; i++) { const row = Math.floor(i / 25), y = ((i % 25) / 24 - 0.5) * 1.62 * LR + (row % 2) * LR * 0.03, x = WX + LR * (0.035 + row * 0.052); if (Math.hypot(x, y) > LR * 0.93) continue; ee.set(i * 1.3 + Math.sin(ph * 3 + i) * 0.2, 0, i * 2.1); qq.setFromEuler(ee); lay.at(k++, x + 0.0004 * Math.sin(ph * 5 + i), -0.001, y, 1, qq); } lay.done(k);
        [-1, 1].forEach((q, i) => lnk[i].set([CANX + R * 0.93, -R * 0.4, 0.062], [LX - LR * 0.55, 0, LZ + q * LR * 0.82]).power(0.5)); mW.show(T1(C.Ts), '°C', '#FFB27A'); mD.show(s.fin ? T1(dewAt(s.p.room, s.p.rh)) : '?', s.fin ? '°C' : '', '#8FD0FF');
      };
    }, { id: 'can', focus: [0, 0, 0.12], radius: 0.42, frame: nar ? [[-0.150, -0.12, -0.05], [0.210, 0.04, 0.290]] : [[-0.235, -0.05, 0.010], [0.335, 0.02, 0.222]], view: { theta: -1.57, phi: 0.24 } });
    if (S.cam.phi < 0.10) S.cam.phi = 0.10; G.draw(g, S, sc, {}); const LB = [];
    if (!nar) { LB.push({ at: [LX - LR * 0.72, 0, LZ + LR * 0.35], text: 'steel', side: 'l', r: 40 }, { at: [LX + LR * 0.5, 0, LZ + LR * 0.6], text: told && C.fogAt ? 'colder than ' + T1(dewAt(p.room, p.rh)) + ' °C: more stick than leave' : 'water vapour in the room’s air', side: 't', r: 34 }); if (going && fogOf(C) > 0.2) LB.push({ at: [CANX + 0.01, -TIN.r, wetH(C) * 0.75], text: canDew(C) > 20 ? 'beads of water' : 'fog', side: 'b', r: 60 }); } else LB.push({ at: [LX - LR * 0.72, 0, LZ + LR * 0.35], text: 'the steel, magnified', side: 't', r: 34 }); G.labels(g, S, LB);
    const TB = { x: TX, y: nar ? 0.03 : 0.02, z: 0.012 }, zm = TH * (0.10 + p.mark / 35 * 0.855); S.markRail = [[TB.x - TH * 0.186, TB.y, TB.z + TH * 0.10], [TB.x - TH * 0.186, TB.y, TB.z + TH * 0.955]]; S.iceRail = [[BX, YB, 0.048], [CANX, 0, 0.16]]; if (!going) G.handle(g, S, [TB.x - TH * 0.30 * 0.62, TB.y - 0.006, TB.z + zm], 'mark', { r: 12 }); G.handle(g, S, S.cube != null ? [BX + (CANX - BX) * S.cube, YB * (1 - S.cube), 0.045 + 0.13 * Math.sin(Math.PI * Math.min(1, S.cube) * 0.62)] : [BX, YB, 0.048], 'ice', { r: 13 });
    const nI = C.cubes, dp = dewAt(p.room, p.rh); K0.header(g, !going ? 'A steel can of water at ' + p.room + ' °C. Your mark says it will fog at ' + p.mark + ' °C' : C.fogAt ? (told ? 'Dew began at ' + T1(dewAt(p.room, p.rh)) + ' °C, the dew point. Your mark was ' + (Math.abs(p.mark - dewAt(p.room, p.rh)) < 1.05 ? 'right' : Math.abs(p.mark - dewAt(p.room, p.rh)).toFixed(0) + '° off') : 'It fogged over') : C.cold > 60 ? 'Ice water inside, wall at ' + T1(C.Ts) + ' °C, and still dry' : 'The wall is at ' + T1(C.Ts) + ' °C, and it is ' + (canDew(C) > FOG.see * 0.5 ? 'just turning misty' : 'dry'), (nar ? (going ? since(C.t) + ', twenty times faster than life · ' : 'particles magnified · ') : '') + 'room at ' + p.room + ' °C and ' + p.rh + ' % humidity · ' + nI + (nI === 1 ? ' cube' : ' cubes') + ' of ice · ' + (C.fogAt ? 'the eye sees fog a degree or two later, here at ' + T1(C.fogAt.T) + ' °C' : going ? since(C.t) + ', twenty times faster than life' : 'particles magnified')); void dp;
  }

  /* two thermometers on a handle */
  const HUBZ = 0.50;
  function drawWhirl(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_6D, nar = tall(g), told = !!S.fin, going = S.ta > 0, W = S.W, HX = nar ? 0.06 : 0.0, LX = nar ? 0.32 : 0.60, LZ = nar ? 0.80 : 0.60, LR = nar ? 0.165 : 0.215, TH = nar ? 0.46 : 0.66;
    const sc = G.scene(S, 'whirl' + nar, K => {
      const T = K.T; K.lab({ w: 2.6, d: 1.1, room: 0.72, tint: '#DDE7F0', turn: 0.9 }).wall.scale.z = 1.7;
      const th = [0, 1].map(i => bigThermo(K, A, 0, 35, TH, { at: [nar ? -0.40 + i * 0.150 : -0.70 + i * 0.230, nar ? -0.12 : 0.04, 0.02], col: i ? '#1F7FD8' : '#D2202C' })); th.forEach((q, i) => { K.box([q.wide * 1.1, 0.14, 0.02], 'castIron', { at: [q.position.x, q.position.y, 0.01], bevel: 0.004 }); printed(A, K, q.wide * 0.96, 0.042, i ? 'WET' : 'DRY', { at: [q.position.x, q.position.y - 0.07, 0.030], rot: [1.1, 0, 0], bg: i ? '#1F5FA8' : '#A8232B', ink: '#FFFFFF' }); K.keep(q, q.wide * 2, 0.04, TH * 2); });
      // the post, the handle, the frame that goes round
      K.cyl(0.075, 0.018, 'castIron', { at: [HX, 0.05, 0] }); K.cyl(0.011, HUBZ - 0.01, 'chrome', { at: [HX, 0.05, 0] }); K.rod([HX, 0.05, HUBZ], [HX, -0.03, HUBZ], 0.012, 'steel'); const fr = K.group({ at: [HX, -0.02, HUBZ] }); K.box([0.030, 0.012, 0.36], 'wood', { in: fr, at: [0, 0, 0.155], bevel: 0.004, m: { color: '#B98B57' } }); K.cyl(0.020, 0.022, 'brass', { in: fr, at: [0, -0.012, 0], dir: [0, -1, 0] }); const tube = i => { const x = (i ? 1 : -1) * 0.026, col = i ? '#1F7FD8' : '#D2202C'; K.box([0.024, 0.004, 0.25], 'paper', { in: fr, at: [x, -0.004, 0.185], bevel: 0, m: { color: '#FBFAF4' } }); K.cyl(0.0042, 0.27, 'glass', { in: fr, at: [x, -0.010, 0.080], m: { opacity: 0.35 }, order: 5 }); for (let k = 0; k < 18; k++) K.box([k % 3 ? 0.005 : 0.009, 0.0008, 0.0009], 'matt', { in: fr, at: [x + 0.007, -0.0065, 0.09 + k * 0.012], bevel: 0, m: { color: '#1C2430' } }); return K.cyl(0.0022, 1, 'gloss', { in: fr, at: [x, -0.010, 0.345], dir: [0, 0, -1], bevel: 0, m: { color: col } }); }, cols = [tube(0), tube(1)]; K.sphere(0.0085, 'gloss', { in: fr, at: [-0.026, -0.010, 0.350], m: { color: '#D2202C' } }); K.lathe([[0, 0], [0.009, 0.004], [0.012, 0.014], [0.011, 0.040], [0.008, 0.052], [0, 0.053]], 'foam', { in: fr, at: [0.026, -0.010, 0.318], m: { color: '#CFE3F2' } });
      const blur = K.mesh(new T.RingGeometry(0.07, 0.37, 90), new T.MeshBasicMaterial({ color: '#DCE8F2', transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide }), { at: [HX, -0.015, HUBZ], rot: [Math.PI / 2, 0, 0], cast: false, order: 4 }); K.keep(K.group({ at: [HX, 0, HUBZ] }), 0.70, 0.05, 0.70);
      const pot = K.jar(0.032, 0.06, { at: [nar ? 0.02 : 0.30, nar ? -0.18 : -0.12, 0] }); pot.fill(0.042, '#8CCBE8');
      // the wet sock, magnified: a film of water; its fastest particles get away
      const le = K.group({ at: [LX, 0.02, LZ] }); K.mesh(new T.CircleGeometry(LR, 72), 'glow', { in: le, at: [0, 0.02, 0], rot: [Math.PI / 2, 0, 0], cast: false, order: 2, m: { color: '#101C2A', transparent: true, opacity: 0.93 } }); K.mesh(new T.TorusGeometry(LR, 0.0055, 12, 90), 'chrome', { in: le, rot: [Math.PI / 2, 0, 0] }); K.rod([LX, 0.045, 0], [LX, 0.045, LZ - LR], 0.007, 'castIron'); K.cyl(0.055, 0.010, 'castIron', { at: [LX, 0.045, 0] }); K.keep(K.group({ at: [LX, 0, LZ] }), 2 * LR, 0.03, 2 * LR);
      const m0 = { color: '#FFFFFF', vertexColors: true, emissive: '#666666', emissiveIntensity: 0.5 }, NL = 170, NV = 40, liq = K.swarm(NL, A.h2o(T, LR * 0.034), 'gloss', { in: le, cast: false, order: 6, m: m0 }), vap = K.swarm(NV, A.h2o(T, LR * 0.034), 'gloss', { in: le, cast: false, order: 6, m: m0 }), lnk = [K.beam('#FFFFFF', 0.0014), K.beam('#FFFFFF', 0.0014)], qq = new T.Quaternion(), ee = new T.Euler(); { const s = new T.Shape(), c0 = -0.62, a0 = Math.asin(c0 / 0.985); s.absarc(0, 0, LR * 0.985, Math.PI - a0, TAU + a0, false); s.closePath(); K.mesh(new T.ShapeGeometry(s, 40), 'foam', { in: le, at: [0, 0.012, 0], rot: [Math.PI / 2, 0, 0], cast: false, m: { color: '#B9CFDF' } }); }
      const mP = K.meter('DEW POINT', { at: [nar ? 0.28 : 0.60, -0.16, 0], w: 0.34, h: 0.18, tilt: 0.3 }); let last = 0, ph = 0;
      return s => {
        const w = s.W, t = s.ta, dt = Math.max(0, t - last); last = t; ph += dt; th[0].read(w.dry); th[1].read(w.wet); fr.rotation.y = s.ang; blur.material.opacity = s.ta > 0 ? 0.10 * clamp(s.p.turns / 3, 0, 1) : 0; cols.forEach((c, i) => { c.scale.z = 0.05 + (i ? w.wet : w.dry) / 40 * 0.21; });
        mP.show(s.fin ? T1(dewFrom(w.dry, w.wet)) : '?', s.fin ? '°C' : '', '#9EE6B0');
        const pass = clamp((es(w.wet) - s.p.rh / 100 * es(s.p.room)) / 1500, 0, 1.4), sp = 0.25 + 0.75 * clamp(s.p.turns / 3, 0, 1.3); let k = 0; for (let i = 0; i < NL; i++) { const row = Math.floor(i / 24), x = ((i % 24) / 23 - 0.5) * 1.62 * LR + (row % 2) * LR * 0.035, y = -LR * 0.60 + row * LR * 0.063; if (Math.hypot(x, y) > LR * 0.93) continue; ee.set(i + 0.3 * Math.sin(ph * 4 + i), 0, i * 2); qq.setFromEuler(ee); liq.at(k++, x + LR * 0.010 * Math.sin(ph * 6 + i * 1.7), -0.002, y + LR * 0.010 * Math.cos(ph * 5 + i), 1, qq); } liq.done(k);
        const nr = Math.round(clamp(vapOf(s.p.room, s.p.rh) * 0.42, 1, 14)), ne = s.ta > 0 ? Math.round(clamp(26 * pass * sp, 0, 26)) : 0; for (let i = 0; i < NV; i++) { let x, y; if (i < nr) { x = (tri(hsh(i, 41) * 2 + ph * 0.3 * sp) - 0.5) * 1.7 * LR; y = -LR * 0.05 + tri(hsh(i, 42) * 2 + ph * 0.2) * LR * 0.85; } else if (i < nr + ne) { const f = (hsh(i, 43) + ph * 0.35 * (0.7 + 0.6 * hsh(i, 44))) % 1; x = (hsh(i, 45) - 0.5) * 1.4 * LR + f * f * LR * 0.9 * sp; y = -LR * 0.14 + f * LR * 1.0; } else { vap.at(i, 0, 0, 0, 0.0001); continue; } if (Math.hypot(x, y) > LR * 0.93) { vap.at(i, 0, 0, 0, 0.0001); continue; } ee.set(i + ph * 2, 0, i * 2 + ph * 1.4); qq.setFromEuler(ee); vap.at(i, x, -0.003, y, 1, qq); } vap.done(NV);
        const tip = [HX + Math.sin(s.ang) * 0.345 + Math.cos(s.ang) * 0.026, -0.03, HUBZ + Math.cos(s.ang) * 0.345 - Math.sin(s.ang) * 0.026]; lnk[0].set(tip, [LX - LR * 0.6, 0.0, LZ + LR * 0.78]).power(0.4); lnk[1].set(tip, [LX - LR * 0.6, 0.0, LZ - LR * 0.78]).power(0.4);
      };
    }, { id: 'whirl', focus: [0, 0, 0.45], radius: 1.0, frame: nar ? [[-0.50, -0.2, -0.16], [0.48, 0.2, 0.97]] : [[-0.80, -0.2, 0.01], [0.83, 0.2, 0.88]], view: { theta: -1.57, phi: 0.16 } });
    if (S.cam.phi < 0.10) S.cam.phi = 0.10; G.draw(g, S, sc, {}); const LB = []; if (!nar) { LB.push({ at: [LX, 0, LZ - LR * 0.72], text: 'the wet sock', side: 'l', r: 60 }); if (going && told) LB.push({ at: [LX + LR * 0.4, 0, LZ + LR * 0.4], text: 'the fastest particles escape', side: 't', r: 40 }); } if (!nar) G.labels(g, S, LB); G.handle(g, S, [HX, -0.05, HUBZ], 'whirl', { r: 15 });
    if (nar) { LB.push({ at: [LX, 0, LZ - LR * 0.72], text: 'the wet sock, magnified', side: 'b', r: 16 }); G.labels(g, S, LB); } K0.header(g, told ? 'Dry ' + T1(W.dry) + ' °C, wet ' + T1(W.wet) + ' °C: so the dew point is ' + T1(dewFrom(W.dry, W.wet)) + ' °C' : !going ? 'Two thermometers at ' + p.room + ' °C. One wears a wet sock' : 'Dry ' + T1(W.dry) + ' °C, wet ' + T1(W.wet) + ' °C, after ' + since(W.t) + ' of ' + (p.turns < 0.05 ? 'hanging still' : 'whirling'), (nar ? 'the spin is drawn slower · ' : '') + 'room at ' + p.room + ' °C and ' + p.rh + ' % humidity · ' + p.turns.toFixed(1) + ' turns a second, the spin drawn slower' + (going ? ' · clock four times faster than life' : ''));
  }

  /* ============================================================
     4 · RAIN AND SNOW — a gauge sunk in the lawn, a vessel to build
     ============================================================ */
  const GA = { x: -0.62, y: -0.80, w: 20, H: 0.42 }, FA = { x: -0.58, y: -0.30, z: 0.40 }, GB = { x: 0.34, y: -0.52, H: 0.42 }, FIELD = { x0: -1.35, x1: 1.35, y0: -0.98, y1: -0.05 }, ND = 420;
  function fallPaths(S) {                                          // where each of the drawn drops goes, by the model, for the vessel as it stands
    const q = rainP(S.p), key = [q.w, q.h, q.wind, q.snow, S.grip ? 1 : 0].join('|'); if (S.fp && S.fp.key === key) return S.fp; const D = 2, r = q.w / 200, e = S.grip || q.wind < 0.05 ? 0 : lift(q, D, r), L0 = [];
    for (let i = 0; i < ND; i++) { const x0 = FIELD.x0 + (FIELD.x1 - FIELD.x0) * hsh(i, 51), y = FIELD.y0 + (FIELD.y1 - FIELD.y0) * hsh(i, 52), dy = y - GB.y, ch = Math.sqrt(Math.max(0, r * r - dy * dy)), P = dropPath(q, x0 - GB.x, { D, r: Math.max(0.002, ch), e: ch > 0.004 ? e : 0, top: 1.15, n: 26 }), z9 = P.pts[P.pts.length - 1], x9 = z9[0] + GB.x; let inA = !P.into && !q.snow && Math.hypot(x9 - GA.x, y - GA.y) < GA.w / 200, cut = 0; if (q.snow && !P.into) { const zr = FA.z + GA.H, j = P.pts.findIndex(a => a[1] <= zr); if (j > 0 && Math.hypot(P.pts[j][0] + GB.x - FA.x, y - FA.y) < GA.w / 200) { inA = true; cut = zr; } } L0.push({ cut, y, pts: P.pts, T: P.t, into: P.into && ch > 0.004, inA, hide: y < GA.y && Math.abs(Math.abs(x0) - 1.10) < 0.26 }); }
    return (S.fp = { key, L: L0, e });
  }
  function drawRain(S, g) {
    const p = S.p, q = rainP(p), K0 = kit(), G = window.GL3, A = window.A3_6D, nar = tall(g), told = !!S.fin, going = S.ta > 0, fun = q.shape === 'funnel', C = caught(q, S.f); if (S.grip !== 'post') S.tier = q.h > 0.85;
    const LZA = nar && q.snow ? -0.24 : S.tier ? 0.52 : 0.42, LAX = nar ? (q.snow ? -0.60 : -0.34) : q.snow ? -1.36 : -1.10, LBX = nar ? 0.80 : 1.10, LR = S.tier ? 0.28 : nar ? 0.22 : 0.22, LAZ = S.tier ? 0.52 : 0.42;
    const sc = G.scene(S, 'rain' + q.shape + (q.snow ? 'snow' : '') + (S.tier ? 'T' : '') + nar, K => {
      const T = K.T, sky = A.skyAt(K, { land: 0.85, cloud: 0, el: 40, az: 215 }), oc = A.overcast(K, { sky }), W0 = 9, D0 = 6, cy = GA.y + D0 / 2;
      const land = A.land(K, { at: [0, cy, 0], w: W0, d: D0, nx: 140, ny: 90, base: -1.6, h: (u, v) => { const x = (u - 0.5) * W0, y = v * D0, f = A.smooth(1.0, 2.2, Math.max(Math.abs(x) - 0.4, y)); return f * 0.16 * (A.fbm(u * 6, v * 5, 4, 3) - 0.45); }, tint: (u, v, z, s, n) => { const f = A.fbm(u * 60, v * 40, 3, 9), k = 0.78 + 0.38 * n, c = A.mix3(A.mix3([88, 124, 50], [132, 150, 76], A.fbm(u * 8 + 4, v * 6, 3, 12)), [66, 98, 38], f * 0.6); return [c[0] * k, c[1] * k, c[2] * k]; }, cut: { s: A.strata({ s: 0.10, len: 9 }) }, px: 1400, grain: 26 }), sn = K.mesh(land.top.geometry, 'matt', { at: [0, cy, 0.006], order: 2, cast: false, m: { color: '#F4F8FC', transparent: true, opacity: 0, roughness: 1 } });
      const tr = []; for (let i = 0; i < 34; i++) { const x = (A.hash(i, 1, 71) - 0.5) * 8.6, y = 3.0 + 2.0 * A.hash(i, 2, 71); tr.push([x, y, -0.02, 0.8 + 0.6 * A.hash(i, 3, 71), A.hash(i, 4, 71) > 0.55 ? 0 : 1]); } const trG = K.group(); A.trees(K, tr, { in: trG, fine: true }); const dust = q.snow ? A.snowOn(trG) : null;
      const rule = (at, H, inn) => A.plate(K, 0.052, H, (x, w, h) => { x.fillStyle = 'rgba(251,250,244,.94)'; x.fillRect(0, 0, w, h); x.fillStyle = '#17212E'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = '700 ' + w * 0.36 + 'px "IBM Plex Sans",sans-serif'; for (let m = 0; m <= H * 1000; m += 10) { const y = h - m / (H * 1000) * h, b = m % 100 === 0; x.fillRect(0, y - 1.5, w * (b ? 0.34 : 0.18), b ? 4 : 2.5); if (b && m && y > w * 0.3) x.fillText(String(m), w * 0.38, y); } }, Object.assign({ at, rot: [Math.PI / 2, 0, 0], px: 160 }, inn));
      // A: set in the ground, its rim level with the grass
      const a0 = q.snow ? [FA.x, FA.y, FA.z] : [GA.x, GA.y, -GA.H], a = K.vessel([[0, 0], [0.10, 0], [0.10, GA.H]], { at: a0, t: 0.004 }); rule([a0[0], a0[1] + 0.055, a0[2] + GA.H / 2], GA.H); K.mesh(new T.TorusGeometry(0.103, 0.005, 10, 60), 'copper', { at: [a0[0], a0[1], a0[2] + GA.H + 0.002] }); K.keep(K.group({ at: [a0[0], a0[1], a0[2] + GA.H / 2] }), 0.22, 0.22, GA.H);
      if (q.snow) { K.cyl(0.03, FA.z, 'steel', { at: [FA.x, FA.y, 0] }); [[0.30, 0.86, 26], [0.50, 0.98, 44]].forEach(([r, z1, n]) => { K.mesh(new T.TorusGeometry(r, 0.008, 8, 70), 'steel', { at: [FA.x, FA.y, z1 - 0.05] }); for (let i = 0; i < n; i++) { const b = (i + 0.5) / n * TAU; if (Math.sin(b) < (r > 0.4 ? -0.70 : -0.55)) continue; K.box([0.036, 0.006, 0.52], 'matt', { at: [FA.x + Math.cos(b) * r, FA.y + Math.sin(b) * r, z1 - 0.30], rot: [0, 0, b + Math.PI / 2], bevel: 0.001, m: { color: '#D3B88E' } }); } for (let i = 0; i < 6; i++) { const b = (i + 0.5) / 6 * TAU; K.cyl(0.009, z1 - 0.05, 'steel', { at: [FA.x + Math.cos(b) * r, FA.y + Math.sin(b) * r, 0] }); } }); }
      // B: made to the student's measure
      const post = K.cyl(0.030, 1, 'wood', { at: [GB.x, GB.y, 0], m: { color: '#A07B50' }, bevel: 0 }), plat = K.cyl(0.10, 0.018, 'wood', { at: [GB.x, GB.y, 0], m: { color: '#8A6640' } }), legs = K.group({ at: [GB.x, GB.y, 0] }), ft = K.contact(0.34, { at: [GB.x, GB.y, 0.006] }); for (let i = 0; i < 4; i++) { const b = (i + 0.5) / 4 * TAU; K.cyl(0.016, 1, 'wood', { in: legs, at: [Math.cos(b), Math.sin(b), 0], m: { color: '#8A6640' }, bevel: 0 }); } void ft; let b = null, tb = null, bk = '', rim = null; const bg = K.group({ at: [GB.x, GB.y, 0] }), rl = rule([0, 0, 0], fun ? 0.51 : GA.H, { in: bg }), bake = s => { const w = Math.round(s.p.w), r = w / 200; if (bk === w + '') return; bk = w + ''; [b, tb, rim].forEach(o => { if (o) { bg.remove(o); o.traverse(z => { if (z.geometry) z.geometry.dispose(); }); } }); if (fun) { const rt = r * Math.sqrt(TUBE.share); b = K.vessel([[0, 0], [r, 0], [r, 0.60]], { in: bg, t: 0.003, m: { opacity: 0.10 } }); tb = K.vessel([[0, 0.004], [rt, 0.004], [rt, 0.512]], { in: bg, t: 0.0025 }); const fn = K.lathe([[r, 0.60], [r * 0.98, 0.585], [rt * 0.9, 0.52], [rt * 0.9, 0.50]], 'copper', { in: tb, m: { side: T.DoubleSide, transparent: true, opacity: 0.55 } }); void fn; } else b = K.vessel([[0, 0], [r, 0], [r, GA.H]], { in: bg, t: 0.004 }); rim = K.mesh(new T.TorusGeometry(r + 0.003, 0.005, 10, 60), 'copper', { in: bg, at: [0, 0, fun ? 0.60 : GA.H] }); rl.position.set(0, Math.min(r * 0.6, 0.10), (fun ? 0.51 : GA.H) / 2 + 0.002); plat.scale.set(Math.max(0.5, r * 10.5), Math.max(0.5, r * 10.5), 1); };
      // the rain: each drop on the path the model gives it
      const geo = q.snow ? new T.IcosahedronGeometry(0.012, 1) : new T.SphereGeometry(0.0085, 10, 8).scale(1, 1, 2.6), drops = K.swarm(ND, geo, 'gloss', { cast: false, order: 6, m: { color: '#FFFFFF', emissive: '#FFFFFF', emissiveIntensity: q.snow ? 0.35 : 0.22, roughness: 0.1 } }), cN = new T.Color(q.snow ? '#F2F6FA' : '#B9DDF2'), cA = new T.Color('#FFB23E'), cB = new T.Color('#FF5FA2'), far = A.rain(K, 700, { w: 9, d: 3.4, at: [0, 2.2], z0: 0, z1: 4.2, r: q.snow ? 0.010 : 0.0016, len: 0.10, alpha: 0.5, snow: q.snow, mid: 0.5 }), airL = Array.from({ length: 6 }, () => K.track(80, '#EAF6FF', { alpha: 0.55 }));
      // two magnified water lines
      const lens = (x, col, LAZ = S.tier ? 0.52 : 0.42) => { const f = K.group({ at: [x, GA.y - 0.02, LAZ] }); K.mesh(new T.TorusGeometry(LR, 0.009, 12, 80), 'chrome', { in: f, rot: [Math.PI / 2, 0, 0] }); if (LAZ > 0) K.rod([x, GA.y + 0.0, -0.10], [x, GA.y + 0.0, LAZ - LR], 0.010, 'castIron'); const sc1 = K.screen(LR * 2, LR * 2, { in: f, at: [0, 0.001, 0], rot: [Math.PI / 2, 0, 0], clear: true, px: 512 }); K.keep(K.group({ at: [x, GA.y, LAZ] }), LR * 2, 0.04, LR * 2); return (mm, top, name) => sc1.paint(mm.toFixed(1) + top + name, (c, w, h) => { c.save(); c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, TAU); c.clip(); c.fillStyle = '#F7F6EF'; c.fillRect(0, 0, w, h); const k = w / 30, y0 = h * 0.52; c.fillStyle = 'rgba(58,150,214,.62)'; c.fillRect(0, y0, w, h); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(0, y0, w, 5); c.fillStyle = '#17212E'; c.textBaseline = 'middle'; c.textAlign = 'left'; for (let m = Math.max(0, Math.floor(mm - 16)); m <= mm + 16; m++) { const y = y0 - (m - mm) * k, b1 = m % 10 === 0, b5 = m % 5 === 0; c.fillRect(w * 0.12, y - 2, w * (b1 ? 0.22 : b5 ? 0.16 : 0.10), b1 ? 6 : 4); if (b5) { c.font = '700 ' + w * 0.085 + 'px "IBM Plex Sans",sans-serif'; c.fillText(String(m), w * 0.37, y); } } if (mm < 16) { c.fillStyle = '#6D7680'; c.fillRect(0, y0 + mm * k, w, h); } c.fillStyle = col; c.fillRect(0, 0, w, h * 0.20); c.fillStyle = '#FFFFFF'; c.textAlign = 'center'; c.font = '800 ' + w * 0.105 + 'px "IBM Plex Sans",sans-serif'; c.fillText(name, w / 2, h * 0.115); c.fillStyle = 'rgba(12,20,30,.86)'; c.fillRect(0, h * 0.80, w, h * 0.2); c.fillStyle = '#FFFFFF'; c.font = '800 ' + w * 0.12 + 'px "IBM Plex Sans",sans-serif'; c.fillText(top, w / 2, h * 0.875); c.restore(); }); }, eA = lens(LAX, '#B76A00', LZA), eB = lens(LBX, '#B8246A'), lk = [K.beam('#FFFFFF', 0.003), K.beam('#FFFFFF', 0.003)], qt = new T.Quaternion(), Zv = new T.Vector3(0, 0, -1), dv = new T.Vector3(); let last = 0, ph = 0;
      return s => {
        const p1 = rainP(s.p), t = s.ta, dt = Math.max(0, t - last); last = t; const run = t > 0 && s.f < 1; if (run) ph += dt; bake(s); const ht = fun ? 0.60 : GA.H, zb = p1.h - ht; bg.position.z = zb; post.scale.z = Math.max(0.001, zb - 0.018); post.visible = zb > 0.38; plat.position.z = zb - 0.026; plat.visible = true; { const rr = Math.max(0.05, p1.w / 200 * 0.86); legs.children.forEach((o, i) => { const b = (i + 0.5) / 4 * TAU; o.position.set(Math.cos(b) * rr, Math.sin(b) * rr, 0); o.scale.z = Math.max(0.001, Math.min(zb, 0.40) - 0.02); }); legs.position.z = Math.max(0, zb - 0.40); } const c = caught(p1, s.f); a.fill(c.A / 1000, '#3E9BD8', 0.72); if (fun) { tb.fill(c.B > 0 ? 0.004 + c.B / 1000 : 0, '#3E9BD8', 0.78); b.fill(c.spill / 1000, '#3E9BD8', 0.5); } else b.fill(c.B / 1000, '#3E9BD8', 0.72);
        sky.at(0.03, 0, 0, t); { const v = p1.snow ? Math.min(1, s.f * p1.fall / 12) : 0; sky.snow(0.92 * v); if (dust) dust(v); } const wet = t > 0 ? Math.min(1, t / 1.2) * (s.f < 1 ? 1 : Math.max(0.35, 1 - (t - RAIN_S) / 3)) : 0.25; oc.set({ cover: 0.55 + 0.45 * wet, dark: 0.10 + 0.40 * wet, rain: 0.35 * wet, e: t * 0.03 * (1 + p1.wind * 0.2) }); sn.visible = !!p1.snow; sn.material.opacity = p1.snow ? 0.25 + 0.72 * Math.min(1, s.f * p1.fall / 12) : 0; far.step(ph, run ? 1 : 0, q.snow ? 0.35 : 2.2, clamp(p1.wind / (q.snow ? 2.5 : 9), 0, 1.2));
        const F = fallPaths(s); if (run) { for (let i = 0; i < ND; i++) { const d = F.L[i], u = (hsh(i, 53) + ph * 0.115 * (q.snow ? 0.8 : 1)) % 1, n = d.pts.length - 1, k = u * n, j = Math.min(n - 1, Math.floor(k)), fr = k - j, A0 = d.pts[j], B0 = d.pts[j + 1]; let x = A0[0] + (B0[0] - A0[0]) * fr, z = A0[1] + (B0[1] - A0[1]) * fr; if (d.hide || d.into && u > 0.97 || d.cut && z < d.cut) { drops.at(i, 0, 0, -9, 0.001); continue; } dv.set(B0[0] - A0[0], 0, B0[1] - A0[1]).normalize(); if (!q.snow) qt.setFromUnitVectors(Zv, dv); drops.at(i, GB.x + x, d.y, z, d.into || d.inA ? 1.9 : 1, q.snow ? null : qt); drops.tint(i, d.into ? cB : d.inA ? cA : cN); } drops.done(ND); } else drops.done(0);
        airL.forEach((l, i) => { l.visible = p1.wind > 0.05 && t > 0 && !s.grip; if (!l.visible) return; const r = p1.w / 200, P0 = []; let x = -1.05, z = p1.h + 0.015 + i * 0.075; for (let k = 0; k < 80; k++) { P0.push([GB.x + x, GB.y - 0.001, z]); const v = airOver(p1, x, z, r, F.e), m = Math.hypot(v.u, v.w) || 1; x += v.u / m * 0.024; z += v.w / m * 0.024; } l.set(P0); });
        const show = t > 0; eA(show ? c.A : 0, show ? c.A.toFixed(0) + ' mm' : 'empty', show ? (q.snow ? 'A  FENCED' : 'A  LAWN') : 'A'); eB(show ? c.B : 0, show ? c.B.toFixed(0) + ' mm' : 'empty', show ? 'B  YOURS' : 'B'); lk[0].set([a0[0] - 0.10, a0[1] - 0.01, a0[2] + c.A / 1000], nar && q.snow ? [LAX, GA.y - 0.02, LZA + LR] : [LAX + LR * 0.6, GA.y - 0.02, LZA - LR * 0.80]).power(0.45); lk[1].set([GB.x + p1.w / 200 * (fun ? 0.32 : 1), GB.y, zb + c.B / 1000], [LBX - LR * 0.93, GA.y - 0.02, LAZ - LR * 0.36]).power(0.45);
      };
    }, { focus: [0, -0.4, 0.4], radius: 2.0, refit: true, frame: nar ? [[-0.94, -0.85, q.snow ? -0.86 : -0.50], [1.04, -0.4, S.tier ? 1.85 : 1.10]] : [[q.snow ? -1.62 : -1.36, -0.85, -0.50], [1.36, -0.4, S.tier ? 1.85 : 1.05]], view: { theta: -1.57, phi: 0.13 } });
    G.draw(g, S, sc, {}); const LB = []; if (!nar) { LB.push(q.snow ? { at: [FA.x + 0.2, FA.y - 0.46, 0.75], text: 'A: a gauge inside two wind fences', side: 'b', r: 90 } : { at: [GA.x + 0.10, GA.y, -0.05], text: 'A: a gauge sunk in the lawn', side: 'r', r: 30 }); if (!going) LB.push({ at: [GB.x - q.w / 200, GB.y, q.h - 0.12], text: fun ? 'B: funnel into a narrow tube' : 'B: your vessel', side: 'l', r: 30 }); else if (S.f < 1 && !S.grip) LB.push({ at: [GB.x + 0.02, GB.y, q.h + 0.01], text: (q.snow ? 'pink flakes' : 'pink drops') + ' land here', side: -2.4, r: 54 }); } else if (going && S.f < 1) LB.push({ at: [GB.x, GB.y, q.h + 0.01], text: 'pink lands here', side: 't', r: 30 }); G.labels(g, S, LB);
    if (!going) G.handle(g, S, [GB.x + q.w / 200 + 0.004, GB.y, q.h], 'rim', { r: 13 }); if (!going) G.handle(g, S, [GB.x - q.w / 200 - 0.004, GB.y, q.h - (fun ? 0.60 : GA.H) + 0.02], 'post', { r: 13 });
    const what = q.snow ? 'snow' : 'rain', done = S.f >= 1; const X4 = (w => w === 20 ? 'The same mouth' : w === 40 ? 'Four times the water' : w === 60 ? 'Nine times the water' : w === 10 ? 'A quarter of the water' : w === 5 ? 'A sixteenth of the water' : w < 20 ? 'Less water' : (w * w / 400).toFixed(1) + ' times the water')(q.w), an = rainAnswer(q), endS = done && !S.grip ? (an === 'same' ? X4 + ', and just as deep: ' + C.B.toFixed(0) + ' mm' : an === 'deeper' ? (C.spill > 0 ? 'The tube is full and has spilled over: ' + C.rain.toFixed(0) + ' mm of rain in all' : C.share < 0.97 ? 'Tube ' + C.B.toFixed(0) + ' mm ÷ 10 = ' + C.rain.toFixed(0) + ' mm. The wind took ' + (C.A - C.rain).toFixed(0) + ' mm' : 'Tube ' + C.B.toFixed(0) + ' mm ÷ 10 = ' + C.rain.toFixed(0) + ' mm of rain, as in A') : 'The wind stole ' + what + ' from B: ' + C.B.toFixed(0) + ' mm, and A has ' + C.A.toFixed(0)) : null; K0.header(g, endS || !going ? endS || q.fall + ' mm of ' + what + ' is on its way. B is ' + q.w + ' cm wide, its rim ' + q.h.toFixed(1) + ' m up' : 'A stands at ' + C.A.toFixed(0) + ' mm, B at ' + C.B.toFixed(0) + ' mm', (q.wind < 0.05 ? 'no wind' : 'wind ' + q.wind.toFixed(1) + ' m/s') + ' · ' + (q.snow ? 'snow is melted before it is read' : 'drops drawn large and slowed forty times') + (going && !nar ? ' · B has collected ' + C.litres.toFixed(1) + ' litres' : ''));
  }

  /* ============================================================
     5 · WIND — a ring 100 m from a hoop, seen from the south, 1 unit = 20 m
     ============================================================ */
  const BREEZE = ['no wind', 'light air', 'a light breeze', 'a gentle breeze', 'a moderate breeze', 'a fresh breeze', 'a strong breeze', 'nearly a gale'];       // the Beaufort scale's names, 0 to 7
  const aWind = (d, cap) => (cap ? 'A' : 'a') + (/^e/.test(pointOf(d)) ? 'n ' : ' ') + pointOf(d) + ' wind';
  const WU = 1 / 20, BZW = 0.95;
  const spotXY = a => [RING.R * WU * Math.sin(a * RAD), RING.R * WU * Math.cos(a * RAD)];
  /* what the headline says about the count: from the press of the stopwatch until the next launch, whatever the balloon has done */
  function countSay(S) {
    if (S.timing) return 'Count the turns of the yellow cup'; if (counted(S) && !S.said) return 'Ten seconds are over. How many turns did you count?'; if (!S.said || S.last !== 'count') return null;
    if (!S.known) return 'Not quite. Time the cups again and count once more'; if (right(S)) return 'You counted ' + S.mine + (S.mine === 1 ? ' turn' : ' turns') + ' in 10 s: ' + (S.p.u < CALM ? 'no wind at all' : 'the wind blows at ' + S.p.u + ' m/s');
    return 'You counted ' + S.mine + ', and the wheel went round ' + timesOf(Math.round(S.turns)) + ': ' + S.p.u + ' m/s';
  }
  /* the student's own count, set and given on the stage: minus, the number, plus, and the button that hands it in */
  function countPad(S, g, b) {
    const x = g.ctx, keys = [['−', b.x + 6, 42, () => { S.mine = Math.max(0, S.mine - 1); }], ['+', b.x + 98, 42, () => { S.mine = Math.min(20, S.mine + 1); }], ['That is my count', b.x + 148, 142, () => sayCount(S)]], rr = (X, Y, W, H, R) => { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); };
    x.save(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(12,18,30,.94)'; x.strokeStyle = '#7CF0B0'; x.lineWidth = 1.5; rr(b.x, b.y, b.w, b.h, 12); x.fill(); x.stroke();
    keys.forEach(([t, X, W], i) => { rr(X, b.y + 5, W, 36, 9); x.fillStyle = i === 2 ? '#7CF0B0' : '#26344A'; x.fill(); x.fillStyle = i === 2 ? '#0B1512' : '#FFFFFF'; x.font = (i === 2 ? '700 14px' : '700 24px') + ' "IBM Plex Sans",sans-serif'; x.fillText(t, X + W / 2, b.y + 24); });
    x.fillStyle = '#FFFFFF'; x.font = '700 24px "IBM Plex Mono",monospace'; x.fillText(String(S.mine), b.x + 73, b.y + 24); x.restore(); S.pad = keys.map(([t, X, W, f]) => ({ x: X, y: b.y + 5, w: W, h: 36, f }));
  }
  function drawWind(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_6D, nar = tall(g), told = !!S.fin, going = S.ta > 0, F = S.flight, R = F && F.R, IX = nar ? 4.2 : 4.35, IY = nar ? -8.9 : -7.45, IK = nar ? 1.22 : 0.84, MX = nar ? 1.75 : 2.2, MY = nar ? -11.2 : -8.2, MW = nar ? 2.05 : 1.35, MH = nar ? 1.05 : 0.76;
    const sc = G.scene(S, 'ring' + nar, K => {
      const T = K.T, sky = A.skyAt(K, { land: 0.85, cloud: 0, el: 42, az: 235, r: 60 }), oc = A.overcast(K, { sky, r: 58 }), W0 = 46, land = A.land(K, { w: W0, d: W0, nx: 150, ny: 150, base: -1, h: (u, v) => { const x = (u - 0.5) * W0, y = (v - 0.5) * W0, r = Math.hypot(x, y); return A.smooth(6.2, 11, r) * 0.9 * (A.fbm(u * 5, v * 5, 4, 3) - 0.42) - 0.5 * A.smooth(20, 23, r); }, tint: (u, v, z, s, n) => { const x = (u - 0.5) * W0, y = (v - 0.5) * W0, r = Math.hypot(x, y), f = A.fbm(u * 80, v * 80, 3, 9), k = 0.80 + 0.34 * n; let c = A.mix3(A.mix3([92, 126, 54], [150, 158, 86], A.fbm(u * 14, v * 14, 4, 12)), [66, 98, 38], f * 0.5); if (Math.abs(r - 5) < 0.075) c = A.mix3([214, 200, 160], [180, 164, 120], f); const ax = Math.min(Math.abs(x), Math.abs(y)); if (r < 5 && ax < 0.018) c = A.mix3(c, [226, 222, 200], 0.55); return [c[0] * k, c[1] * k, c[2] * k]; }, px: 1500, grain: 60 });
      const tr = []; for (let i = 0; i < 900; i++) { const a = A.hash(i, 1, 81) * TAU, r = 6.6 + 14 * Math.sqrt(A.hash(i, 2, 81)), x = Math.cos(a) * r, y = Math.sin(a) * r; if (A.fbm(x * 0.5 + 9, y * 0.5, 3, 7) < 0.5 || (y < -3 && x > -9) || (x > 5 && y < 3)) continue; tr.push([x, y, land.z(x, y) - 0.03, 0.7 + 0.5 * A.hash(i, 3, 81), A.hash(i, 4, 81) > 0.6 ? 0 : 1]); } A.trees(K, tr);
      const signs = []; [['N', 0], ['E', 90], ['S', 180], ['W', 270]].forEach(([t, a]) => { const q = [Math.sin(a * RAD) * (nar ? 6.3 : 5.75), Math.cos(a * RAD) * 5.55], s = K.screen(0.85, 0.85, { at: [q[0], q[1], 0.42], rot: [Math.PI / 2, 0, 0.32], clear: true, px: 128, order: 3, side: T.DoubleSide }); s.rotation.order = 'ZXY'; signs.push(s); s.paint(t, (x, w, h) => { x.fillStyle = '#FFFFFF'; x.strokeStyle = '#1B2A1A'; x.lineWidth = 16; x.lineJoin = 'round'; x.font = '800 ' + h * 0.8 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeText(t, w / 2, h * 0.55); x.fillText(t, w / 2, h * 0.55); }); });
      // the hoop turns to face the wind; it is 20 m across, on a mast, with a streamer
      const hp = K.group({ at: [0, 0, BZW] }); K.mesh(new T.TorusGeometry(RING.r * WU * 1.0, 0.045, 14, 70), 'gloss', { in: hp, rot: [Math.PI / 2, 0, 0], m: { color: '#E8433A', emissive: '#5A0E0A' } }); K.cyl(0.028, BZW - 0.50, 'aluminium', { at: [0, 0, 0] }); const fl = K.group({ at: [0, 0, BZW + 0.50] }); K.cyl(0.012, 0.35, 'aluminium', { in: fl }); const fg = new T.PlaneGeometry(0.62, 0.17, 16, 1).translate(0.31, 0, 0).rotateX(Math.PI / 2), fm = K.mesh(fg, 'paper', { in: fl, at: [0, 0, 0.26], m: { color: '#FFD23E', side: T.DoubleSide } });
      const ballG = new T.SphereGeometry(0.24, 32, 24), ball = K.mesh(ballG, 'gloss', { m: { color: '#FF7A1A', emissive: '#6A2300', roughness: 0.3 } }), bas = K.group(), rope = K.beam('#FFFFFF', 0.008), base = K.group(); K.cyl(0.13, 0.03, 'castIron', { in: base }); K.cyl(0.02, 0.25, 'aluminium', { in: base }); K.box([0.075, 0.075, 0.06], 'wood', { in: bas, at: [0, 0, -0.40], bevel: 0.006 }); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => K.rod([a * 0.03, b * 0.03, -0.37], [a * 0.14, b * 0.14, -0.18], 0.004, 'steel', { in: bas })); const trail = K.track(200, '#FFB070', { alpha: 0.95 }), shade = K.contact(0.24, {});
      const NS = 170, str = K.swarm(NS, new T.CylinderGeometry(0.010, 0.010, 0.62, 5).rotateZ(Math.PI / 2), 'glow', { cast: false, order: 5, m: { color: '#FFFFFF', transparent: true, opacity: 0.62 } }), many = K.swarm(44, new T.SphereGeometry(0.21, 20, 14), 'gloss', { m: { color: '#FFFFFF', emissive: '#FF8A3C', emissiveIntensity: 0.9, roughness: 0.4 } }); { const C = ['#FF7A1A', '#FFC23E', '#F2476A', '#FF9F55', '#C95BE0']; for (let i = 0; i < 44; i++) { many.at(i, 0, 0, -9, 0.01); many.tint(i, C[i % 5]); } }
      // the mast with vane and cups, much larger than life, near the student
      const ms = K.group({ at: [IX, IY, 0] }); ms.scale.setScalar(IK); K.cyl(0.36, 0.06, 'castIron', { in: ms }); K.cyl(0.045, 1.44, 'aluminium', { in: ms }); const vn = K.group({ in: ms, at: [0, 0, 1.48] }), body = new T.Shape(); body.moveTo(0.95, 0); body.lineTo(0.66, 0.15); body.lineTo(0.66, 0.035); body.lineTo(-0.50, 0.035); body.lineTo(-0.62, 0.24); body.lineTo(-0.95, 0.24); body.lineTo(-0.95, -0.24); body.lineTo(-0.62, -0.24); body.lineTo(-0.50, -0.035); body.lineTo(0.66, -0.035); body.lineTo(0.66, -0.15); body.closePath(); K.mesh(new T.ExtrudeGeometry(body, { depth: 0.03, bevelEnabled: false }).translate(0, 0, -0.015), 'gloss', { in: vn, rot: [Math.PI / 2, 0, 0], m: { color: '#1C2B3C' } }); K.sphere(0.07, 'brass', { in: vn }); const bag = K.lathe([[0.10, -0.30], [0.07, -0.24], [0.16, -0.19], [0.48, -0.17], [0.76, -0.12], [0.92, -0.03], [0.95, 0.05], [0.88, 0.13], [0.70, 0.19], [0.42, 0.23], [0.16, 0.25], [0, 0.25]], 'matt', { in: ms, at: [0, 0, 1.50], m: { color: '#C2B184' } });
      const cp = K.group({ in: ms, at: [0, 0, 1.02] }); K.cyl(0.075, 0.12, 'plastic', { in: cp, at: [0, 0, -0.06], m: { color: '#20262F' } }); for (let i = 0; i < 3; i++) { const q = K.group({ in: cp }); q.rotation.z = i * TAU / 3; K.rod([0, 0, 0], [0.50, 0, 0], 0.018, 'steel', { in: q }); K.mesh(new T.SphereGeometry(0.16, 28, 16, 0, Math.PI), 'gloss', { in: q, at: [0.56, 0, 0], rot: [Math.PI / 2, 0, 0], m: { color: i ? '#D8402F' : '#FFD21E', side: T.DoubleSide } }); }
      const ds = K.group({ in: ms, at: [0.19, -0.57, 0.46] }); K.rod([0, 0, 0.40], [0.19, -0.57, 0.44], 0.03, 'aluminium', { in: ms }); K.cyl(0.62, 0.03, 'plastic', { in: ds, m: { color: '#F2EFE6' } }); ds.quaternion.setFromAxisAngle(new T.Vector3(0.95, 0.315, 0), 0.62); const ct = K.screen(1.24, 1.24, { in: ds, at: [0, 0, 0.032], clear: true, px: 256 }); ct.paint('c', (x, w, h) => { x.translate(w / 2, h / 2); x.fillStyle = '#1C2B3C'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 ' + w * 0.25 + 'px "IBM Plex Sans",sans-serif'; ['N', 'E', 'S', 'W'].forEach((t, i) => x.fillText(t, Math.sin(i * Math.PI / 2) * w * 0.355, -Math.cos(i * Math.PI / 2) * w * 0.355)); for (let i = 0; i < 16; i++) { x.save(); x.rotate(i * TAU / 16); x.fillRect(-1.5, -w * 0.21, 3, w * 0.05); x.restore(); } }); K.keep(K.group({ at: [IX, IY, 0.62] }), 1.1, 0.3, 1.3);
      const mt = K.meter('STOPWATCH', { at: [MX, MY, 0], rot: [0, 0, 0.32], w: MW, h: MH, tilt: 0.55 }); const qz = new T.Quaternion(), zax = new T.Vector3(0, 0, 1); K.cyl(0.075, 0.10, 'gloss', { at: [MX - MW * 0.36, MY - 0.02, MH - 0.03], m: { color: '#E8433A' } }); let last = 0, ph = 0, dusk = 0; const L0 = K.sc.sun, base0 = sky.sunDir.clone();
      return s => {
        const t = s.ta, dt = Math.max(0, t - last); if (t < last) dusk = 0; last = t; ph += dt; const P1 = s.p, on = t > 0, u = P1.u, dir = P1.from * RAD, wx = -Math.sin(dir), wy = -Math.cos(dir), ang = Math.atan2(wy, wx); dusk += clamp((s.won ? 1 : 0) - dusk, -dt * 0.5, dt * 0.35); void L0;
        sky.sunDir.copy(base0); sky.sunDir.z = base0.z * (1 - 0.72 * dusk); sky.sunDir.normalize(); sky.at(0.12, 0, 0, t); sky.night(0.50 * dusk); { const k = K.sc.sun.intensity; oc.set({ cover: 0.20, e: -wx * ph * u * 0.004, n: -wy * ph * u * 0.004, day: 1 - 0.55 * dusk }); K.sc.sun.intensity = k * (1 - 0.10 * dusk); }
        signs.forEach(q => { q.rotation.z = s.cam.theta + Math.PI / 2; }); hp.rotation.z = ang + Math.PI / 2; fl.rotation.z = on && u > CALM ? ang + 0.10 * Math.sin(ph * 5) : -Math.PI / 2; { const Q = fg.attributes.position, lim = clamp(u / 6, 0.05, 1); for (let i = 0; i < Q.count; i++) { const x = (i % 17) / 16; Q.setY(i, 0.05 * x * Math.sin(ph * (4 + u) - x * 7) * lim); Q.setX(i, 0.62 * x * (0.25 + 0.75 * lim)); Q.setZ(i, (i < 17 ? 0.085 : -0.085) - 0.40 * x * (1 - lim)); } Q.needsUpdate = true; fg.computeVertexNormals(); }
        bag.visible = !on; vn.visible = on; vn.rotation.z = Math.PI / 2 - s.V.a * RAD; cp.rotation.z = -s.spin; mt.show(s.clock.toFixed(1), 's', '#9EE6B0');
        const sh = on && (s.fin || s.ta > 2.5) && u > 0.01; for (let i = 0; i < NS; i++) { if (!sh) { str.at(i, 0, 0, -9, 0.001); continue; } const v = ((hsh(i, 61) + ph * u * WU * RATE.wind / 16 * (0.92 + 0.16 * hsh(i, 64))) % 1 - 0.5) * 16, c = (hsh(i, 62) - 0.5) * 13, x = wx * v - wy * c, y = wy * v + wx * c, z = 0.25 + 1.6 * hsh(i, 63), ed = clamp((8 - Math.abs(v)) / 1.5, 0, 1); qz.setFromAxisAngle(zax, ang); str.at(i, x, y, z + Math.max(0, land.z(clamp(x, -14, 14), clamp(y, -14, 14))), [clamp(u / 5, 0.2, 1.8) * ed + 0.001, ed, ed], qz); } str.done(NS);
        const q0 = spotXY(P1.spot), f = s.flight; let P2 = [q0[0], q0[1]], fly = false; if (f && s.grip !== 'spot') { const tt = Math.min(s.tb, f.R.gone * 1.02), b = balloonPath({ from: f.from, u: f.u }, f.spot, tt); P2 = [b[0] * WU, b[1] * WU]; fly = f.u >= CALM; const Q = []; for (let i = 0; i <= 60; i++) { const c = balloonPath({ from: f.from, u: f.u }, f.spot, tt * i / 60); Q.push([c[0] * WU, c[1] * WU, BZW]); } trail.set(Q); trail.visible = fly && s.tb > 0.2; } else trail.visible = false; base.position.set(q0[0], q0[1], 0.01); const gz = Math.max(0, land.z(clamp(P2[0], -14, 14), clamp(P2[1], -14, 14))), bz = BZW + gz + (fly ? 0 : 0.02 * Math.sin(ph * 2)); { const far = clamp((7.2 - Math.hypot(P2[0], P2[1])) / 0.8, 0.001, 1); ball.scale.setScalar(far); bas.scale.setScalar(far); shade.visible = far > 0.5; } ball.position.set(P2[0], P2[1], bz); bas.position.copy(ball.position); shade.position.set(P2[0], P2[1], gz + 0.02); if (fly) rope.set([0, 0, -9], [0, 0, -9]); else rope.set([P2[0], P2[1], 0.25], [P2[0], P2[1], bz - 0.42]);
        if (s.won && dusk > 0.05 && f) for (let i = 0; i < 44; i++) { const per = 2.6 * RING.R / Math.max(1, f.u), tt = ((hsh(i, 71) + ph * RATE.wind / per * 0.35) % 1) * per, j1 = (hsh(i, 72) - 0.5) * 7, b = balloonPath({ from: f.from, u: f.u }, f.spot, tt); many.at(i, b[0] * WU - wy * j1 * WU, b[1] * WU + wx * j1 * WU, BZW + (hsh(i, 73) - 0.5) * 0.30, clamp(dusk * 1.4, 0.01, 1) * 0.75); } else for (let i = 0; i < 44; i++) many.at(i, 0, 0, -9, 0.001); many.done(44);
      };
    }, { focus: [0, 0, 0], radius: 7.4, frame: nar ? [[-5.0, -7.4, 0], [6.6, 3.4, 1.9]] : [[-4.8, -6.3, 0], [5.5, 3.8, 2.0]], view: { theta: -1.25, phi: 0.20 } });
    G.draw(g, S, sc, {}); const LB = [], q = spotXY(p.spot), wide = g.w > 760, hub = [IX, IY, 1.02 * IK], watch = [MX - MW * 0.36, MY - 0.02, MH + 0.12], low = nar ? [IX + 0.2, IY - 1.0, 0] : hub, lowW = nar ? [MX, MY - 0.3, 0] : watch, sd = nar ? 'b' : 'l'; LB.push({ at: [0.2, 0, BZW], text: 'the hoop', side: 't', r: 22 });
    if (!nar && !going) { LB.push({ at: [q[0], q[1], BZW], text: 'your balloon, 100 m from the hoop', side: 't', r: 26 }); if (wide) LB.push({ at: [IX + 0.10, IY - 0.62, 0.10], text: 'the vane is covered until you answer', side: 'b', r: 40 }); }
    const run = p.u >= CALM, pad = going && counted(S) && !S.said; S.pad = null;
    if (going) { if (S.timing || pad) { if (!nar) LB.push({ at: hub, text: S.timing ? 'count the yellow cup’s turns' : 'how many turns did it make?', side: 'l', r: 50 }); } else if (!measured(S)) LB.push({ at: lowW, text: S.said ? (nar ? 'press to time again' : 'press to time them again') : nar ? 'press to time 10 s' : 'press to time the cups for 10 s', side: sd, r: 18 }); else if (told && run && !S.won && !nar) LB.push({ at: hub, text: 'pushed on the hollow side', side: 'l', r: 50 });
      if (wide) LB.push({ at: [IX + 0.10, IY - 0.62, 0.10], text: run ? 'the vane points to where the wind comes from' : 'no wind, so nothing turns the vane', side: 'b', r: 40 }); }
    const PW = 296, box = { x: (g.w - PW) / 2, y: 66, w: PW, h: 46 };
    G.labels(g, S, LB, { avoid: pad ? [box] : [] }); if (pad) countPad(S, g, box); G.handle(g, S, [q[0], q[1], 0.10], 'spot', { r: 16 }); if (going && !S.timing) G.handle(g, S, watch, 'watch', { r: 14 });
    const known = measured(S), nm = p.u < CALM ? 'No wind at all' : aWind(p.from, 1) + (known ? ' of ' + p.u + ' m/s' : ''), miss = R && F.u >= CALM && !R.hit && S.tb > Math.min(R.gone, 0.9 * RING.R / F.u), hit = R && R.hit && S.tb >= R.t;
    const said = countSay(S);
    K0.header(g, said && !S.grip ? said : !going ? 'The forecast: ' + (p.u < CALM ? 'no wind at all' : aWind(p.from) + ', ' + BREEZE[beaufort(p.u)]) : S.grip === 'spot' ? 'Launching from the ' + pointOf(p.spot) + ' of the hoop' : hit ? 'Through the hoop! You stood ' + pointOf(F.spot) + ' of it, where ' + aWind(F.from).replace('a ', 'the ').replace('an ', 'the ') + ' comes from' : miss ? (R.miss < RING.R - 1 ? 'It misses the hoop by ' + R.miss.toFixed(0) + ' m. Try another place on the ring' : 'It drifts away from the hoop. Try another place on the ring') : p.u < CALM ? 'The balloon hangs where it is' : nm + ': ' + S.tb.toFixed(0) + ' s since launch', (nar && going ? 'flight 2.5 × faster, cups at their own pace · ' : '') + (going && !nar && !wide ? 'the flight is shown 2.5 times faster, the cups at their own pace · ' : '') + 'the ring is 100 m from the hoop · balloon and vane drawn larger than life' + (going && wide ? ' · the flight is shown 2.5 times faster, the cups at their own pace' : ''));
  }

  /* ============================================================
     6 · THE HUT — twelve hours of traces, a flag, two shutters
     ============================================================ */
  const TR = [['pressure', 'hPa', '#1F5FC0', d => d.Psl, 985, 1035, 10, '#FFFFFF'], ['wind from', '', '#8A2FA8', d => d.dir, 0, 360, 90, '#FFFFFF'], ['wind speed', 'm/s', '#1E8A5A', d => d.u, 0, 16, 5, '#FFFFFF'], ['air', '°C', '#D2202C', d => d.T, 0, 35, 10, '#FFFFFF'], ['dew point', '°C', '#1F9FD8', d => d.Td, 0, 35, 10, '#FFFFFF']];
  const clockOf = h => { const m = Math.round((((h % 24) + 24) % 24) * 60) % 1440, H = Math.floor(m / 60), M = m % 60; return ((H + 11) % 12 + 1) + (M ? ':' + String(M).padStart(2, '0') : '') + (H < 12 ? ' am' : ' pm'); };
  const seenAt = S => S.open < 1 && S.ta <= 0 ? S.h0 - S.back : S.h;                // the hour the instruments show: the clock turned back, or time running on
  /* where each strip lies on the paper of height H, and its scale: the pressure strip is the tallest, one scale for all four days */
  const paperRows = (day, H) => { const [a, b] = [995, 1032], wt = [1.75, 0.95, 0.75, 1.15], sum = 4.6, L0 = []; let y = 0.02; wt.forEach((w, i) => { const h = 0.88 * w / sum; L0.push({ y0: (y + 0.010) * H, y1: (y + h - 0.012) * H, lo: [a, 0, 0, 0][i], hi: [b, 360, 16, 35][i], st: [10, 90, 5, 10][i] }); y += h; }); return L0; };
  /* the recorder: four strips of paper, one pen each, the last twelve hours and (after the call) the next six */
  function paintTraces(x, W, H, S, big) {
    const fz = big ? 1.55 : 1;
    const now = S.ta > 0 ? S.h : S.h0, h1 = now + 6, h0 = now - 12, see = seenAt(S), L = W * 0.215, Rr = W * 0.985, X = h => L + (h - h0) / (h1 - h0) * (Rr - L), rows = [[0], [1], [2], [3, 4]], LY = paperRows(S.p.day, H); x.fillStyle = '#F6F1E2'; x.fillRect(0, 0, W, H); x.textBaseline = 'middle';
    rows.forEach((R, r) => { const { y0, y1, lo, hi, st } = LY[r], rh = y1 - y0, D = TR[R[0]].slice(), Y = v => y1 - (v - D[4]) / (D[5] - D[4]) * (y1 - y0); x.fillStyle = '#FFFDF6'; x.fillRect(L, y0, Rr - L, y1 - y0); x.strokeStyle = '#D9CDB0'; x.lineWidth = 1.5; for (let h = Math.ceil(h0 / 3) * 3; h <= h1; h += 3) { x.beginPath(); x.moveTo(X(h), y0); x.lineTo(X(h), y1); x.stroke(); } x.font = '600 ' + H * 0.034 * (big ? 1.45 : 1) + 'px "IBM Plex Sans",sans-serif'; D[4] = lo; D[5] = hi; D[6] = st; const sv = big && r === 0 ? st : big && r === 1 ? 180 : big ? D[6] * 2 : D[6]; for (let v = Math.ceil(D[4] / sv) * sv; v <= D[5]; v += sv) { const y = Y(v); x.beginPath(); x.moveTo(L, y); x.lineTo(Rr, y); x.stroke(); if (y > y0 + H * 0.012 && y < y1 - H * 0.004 || r === 1) { x.fillStyle = '#4A4336'; x.textAlign = 'right'; x.fillText(r === 1 ? ['N', 'E', 'S', 'W', 'N'][v / 90] : String(v), L - W * 0.008, clamp(y, y0 + H * 0.012, y1 - H * 0.012)); } }
      x.textAlign = 'left'; x.font = '700 ' + H * 0.036 * (big ? 1.3 : 1) + 'px "IBM Plex Sans",sans-serif'; if (r < 3) { x.fillStyle = D[2]; x.fillText(big ? ['hPa', 'from', 'm/s'][r] : D[0], W * 0.010, y0 + rh * 0.24); if (!big) x.fillText(D[1], W * 0.010, y0 + rh * 0.24 + H * 0.042 * fz); } else { x.fillStyle = TR[3][2]; x.fillText('air °C', W * 0.010, y0 + rh * 0.24); x.fillStyle = TR[4][2]; x.fillText(big ? 'dew pt' : 'dew point', W * 0.010, y0 + rh * 0.24 + H * 0.040 * fz); }
      R.forEach(k => { const Q = TR[k]; x.strokeStyle = Q[2]; x.lineWidth = H * 0.0085; x.lineJoin = 'round'; x.beginPath(); let last = null; for (let h = h0; h <= Math.min(now, h1) + 1e-6; h += 0.1) { const v = Q[3](weatherDay(S.p.day, h)), y = Y(v); if (last != null && !(k === 1 && Math.abs(v - last) > 180)) x.lineTo(X(h), y); else x.moveTo(X(h), y); last = v; } x.stroke(); }); if (now < h1) { x.fillStyle = 'rgba(70,64,50,.20)'; x.fillRect(X(now), y0, Rr - X(now), y1 - y0); } });
    if (S.ta <= 0) { x.fillStyle = 'rgba(70,64,50,.75)'; x.textAlign = 'center'; x.font = '700 ' + H * 0.034 + 'px "IBM Plex Sans",sans-serif'; x.fillText('the next 6 h', (X(S.h0) + Rr) / 2, LY[0].y0 + H * 0.030); }
    x.fillStyle = '#3A3428'; x.textAlign = 'center'; x.font = '600 ' + H * 0.036 * fz + 'px "IBM Plex Sans",sans-serif'; for (let h = Math.ceil(h0 / 3) * 3; h <= h1; h += big ? 6 : 3) if (X(h) > L + W * 0.02 && X(h) < Rr - W * 0.02) x.fillText(clockOf(h), X(h), H * 0.945);
    x.strokeStyle = '#14202E'; x.lineWidth = 3; x.beginPath(); x.moveTo(X(see), LY[0].y0); x.lineTo(X(see), H * 0.915); x.stroke(); if (S.flag != null) { x.strokeStyle = x.fillStyle = '#E8701A'; x.lineWidth = 5; const f = X(S.flag); x.beginPath(); x.moveTo(f, LY[0].y0); x.lineTo(f, H * 0.915); x.stroke(); const tp = LY[0].y0; x.beginPath(); x.moveTo(f, tp); x.lineTo(f + W * 0.045, tp + H * 0.028); x.lineTo(f, tp + H * 0.056); x.closePath(); x.fill(); }
  }
  const TW = 1.42, THt = 1.12, TXh = f => 0.215 + f * (0.985 - 0.215);                      // the paper, and where an hour falls across it (0 = 12 h ago, 1 = 6 h on)
  function drawStation(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_6D, nar = tall(g), told = !!S.fin, going = S.ta > 0, see = seenAt(S), d = weatherDay(p.day, see), PX = nar ? 0 : -0.76, PZ = nar ? 0.64 : 1.12, VX = nar ? 0 : 0.76, VZ = nar ? 1.60 : 1.24, VW = nar ? 1.24 : 1.28, VH = nar ? 0.60 : 0.86, KP = nar ? 1.0 : 1.0;
    const sc = G.scene(S, 'hut' + nar + (g.w < 640), K => {
      const T = K.T, sky = A.skyAt(K, { land: 0.85, cloud: 0, el: 30, az: 260 }), oc = A.overcast(K, { sky }), rain = A.rain(K, 1500, { w: 9, d: 5, at: [VX, 4.4], z0: -1.5, z1: 5.5, r: 0.0030, len: 0.30, alpha: 0.55, mid: 0.6 }), wd = '#9A7650'; let hutB, hutN, hutT, hutV, hutC; void hutB;
      const lawn = A.land(K, { at: [0, 9, -0.9], w: 26, d: 16, nx: 110, ny: 80, base: -1.5, h: (u, v) => 0.35 * (A.fbm(u * 5, v * 4, 4, 6) - 0.5) * A.smooth(0.05, 0.3, v), tint: (u, v, z, s, n) => { const f = A.fbm(u * 60, v * 40, 3, 9), k = 0.72 + 0.36 * n, c = A.mix3(A.mix3([88, 120, 52], [138, 150, 82], A.fbm(u * 9, v * 7, 3, 12)), [62, 92, 36], f * 0.6); return [c[0] * k, c[1] * k, c[2] * k]; }, px: 1024, grain: 40 }), tr = []; for (let i = 0; i < 46; i++) { const x = (A.hash(i, 1, 91) - 0.5) * 20, y = 7 + 8 * A.hash(i, 2, 91); tr.push([x, y, -0.95 + lawn.z(x, y - 9), 1.0 + 0.9 * A.hash(i, 3, 91), A.hash(i, 4, 91) > 0.5 ? 0 : 1]); } const trees = K.group(); A.trees(K, tr, { in: trees, fine: true });
      // lightning, for the day that brings a thunderstorm: three forked bolts, each lit for a moment
      const bolts = [0, 1, 2].map(b => { const q = K.group({ at: [VX + [-2.6, 1.9, 0.3][b], 12.5, 0] }), mat = new T.MeshBasicMaterial({ color: '#F4F0FF', toneMapped: false }), run = (x, z, z1, r, k) => { const P = [[x, 0, z]]; let i = 0; while (z > z1) { z -= 0.32; x += (A.hash(b * 31 + k, i++, 9) - 0.5) * 0.62 + (k > 1 ? (k % 2 ? 0.20 : -0.20) : 0); P.push([x, 0, z]); } K.tube(P, r, mat, { in: q, cast: false, tension: 0.01, seg: 5, steps: P.length * 4 }); return P; }; const P = run(0, 5.6, -0.7, 0.026, 1); [3, 7, 11].forEach((j, i) => { if (P[j]) run(P[j][0], P[j][2], P[j][2] - 1.9, 0.011, i + 5); }); q.visible = false; return q; });
      // the wall of the hut, boards with one window in it
      const wallM = { color: '#D8C6A4', roughness: 0.85 }, board = (x0, x1, z0, z1) => { const n = Math.max(1, Math.round((z1 - z0) / 0.16)); for (let i = 0; i < n; i++) K.box([x1 - x0, 0.05, (z1 - z0) / n - 0.004], 'matt', { at: [(x0 + x1) / 2, 0.36, z0 + (i + 0.5) * (z1 - z0) / n], bevel: 0.004, m: wallM }); }, L = VX - VW / 2, R = VX + VW / 2, B = VZ - VH / 2, Tp = VZ + VH / 2; K.box([6 + L, 0.02, 3.8], 'matt', { at: [(L - 6) / 2, 0.375, 1.5], bevel: 0, m: { color: '#7E6C4E' } }); K.box([6 - R, 0.02, 3.8], 'matt', { at: [(6 + R) / 2, 0.375, 1.5], bevel: 0, m: { color: '#7E6C4E' } }); board(-6, L, -0.3, 3.4); board(R, 6, -0.3, 3.4); board(L, R, -0.3, B); board(L, R, Tp, 3.4);
      [[VX, B, VW + 0.10, 0.06], [VX, Tp, VW + 0.10, 0.06]].forEach(q => K.box([q[2], 0.10, q[3]], 'wood', { at: [q[0], 0.33, q[1]], bevel: 0.008, m: { color: '#7A5838' } })); [L, R, VX].forEach((x, i) => K.box([i === 2 ? 0.028 : 0.06, 0.10, VH], 'wood', { at: [x, 0.345, VZ], bevel: 0.006, m: { color: '#7A5838' } })); K.box([VW, 0.03, 0.026], 'wood', { at: [VX, 0.36, VZ], bevel: 0.004, m: { color: '#7A5838' } });
      const shut = [-1, 1].map(s => { const q = K.group({ at: [VX + s * VW / 2, 0.425, VZ] }); for (let i = 0; i < 4; i++) K.box([VW / 8 + 0.002, 0.026, VH - 0.01], 'matt', { in: q, at: [-s * (i + 0.5) * VW / 8, 0, 0], bevel: 0.004, m: { color: ['#3F8C84', '#47968D'][i % 2] } }); [-0.32, 0.32].forEach(z => K.box([VW / 2 - 0.04, 0.020, 0.07], 'matt', { in: q, at: [-s * VW / 4, -0.020, z * VH], bevel: 0.004, m: { color: '#2F726B' } })); K.mesh(new T.TorusGeometry(0.026, 0.006, 8, 24), 'brass', { in: q, at: [-s * (VW / 2 - 0.06), -0.045, 0], rot: [Math.PI / 2, 0, 0] }); return q; });
      // the paper on its board, a clock, and the small dials under it
      const bd = K.group({ at: [PX, 0.30, PZ] }); K.box([TW + 0.07, 0.03, THt + 0.07], 'wood', { in: bd, bevel: 0.01, m: { color: '#6B4629' } }); const pap = K.screen(TW, THt, { in: bd, at: [0, -0.017, 0], rot: [Math.PI / 2, 0, 0], px: 1400 }); K.keep(bd, TW, 0.1, THt); K.lamp('#FFE3B8', 1.6, { at: [0, -1.4, 2.2] }); // five pens on arms, each resting on its own trace
      const pens = TR.map(q => { const a = K.group({ in: bd }); a.arm = K.rod([0.045, 0, 0], [1.045, 0, 0], 0.0045, 'steel', { in: a }); a.nib = K.mesh(new T.ConeGeometry(0.012, 0.048, 16).rotateZ(Math.PI / 2), 'plastic', { in: a, at: [0.024, 0, 0], m: { color: q[2] } }); a.piv = K.cyl(0.013, 0.03, 'brass', { in: bd, at: [TW / 2 + 0.018, -0.045, 0], dir: [0, 1, 0] }); return a; });
      if (!nar) {      // on the shelf: the barometer, the dry and the wet thermometer; outside: the white screen, the mast with its vane and cups
        const sz = 0.585; K.box([VW + 0.12, 0.20, 0.028], 'wood', { at: [VX, 0.24, sz], bevel: 0.006, m: { color: '#7A5838' } }); [-0.45, 0.45].forEach(q => K.box([0.03, 0.14, 0.09], 'wood', { at: [VX + q, 0.27, sz - 0.055], bevel: 0.004, m: { color: '#7A5838' } }));
        hutB = K.group({ at: [VX - 0.40, 0.20, sz + 0.110] }); K.cyl(0.092, 0.05, 'brass', { in: hutB, at: [0, 0.03, 0], dir: [0, -1, 0], bevel: 0.008, seg: 60 }); A.plate(K, 0.168, 0.168, dialFace, { in: hutB, at: [0, -0.022, 0], rot: [Math.PI / 2, 0, 0], px: 512 }); hutN = K.group({ in: hutB, at: [0, -0.028, 0] }); K.box([0.006, 0.003, 0.068], 'plastic', { in: hutN, at: [0, 0, 0.022], bevel: 0, m: { color: '#14202E' } }); K.box([0.10, 0.07, 0.018], 'wood', { in: hutB, at: [0, 0.02, -0.090], bevel: 0.004, m: { color: '#6B4629' } });
        hutT = [0, 1].map(i => bigThermo(K, A, 0, 35, 0.185, { at: [VX + 0.02 + i * 0.12, 0.22, sz + 0.014], step: 10, w: 0.36, col: i ? '#1F9FD8' : '#D2202C' }));
        const mast = K.group({ at: [VX + 0.72, 3.2, -0.92] }); K.cyl(0.028, 2.75, 'aluminium', { in: mast }); hutV = K.group({ in: mast, at: [0, 0, 2.80] }); K.box([0.62, 0.014, 0.022], 'plastic', { in: hutV, m: { color: '#1C2B3C' } }); K.box([0.20, 0.014, 0.17], 'plastic', { in: hutV, at: [-0.36, 0, 0], bevel: 0.002, m: { color: '#1C2B3C' } }); K.mesh(new T.ConeGeometry(0.055, 0.15, 4).rotateZ(-Math.PI / 2), 'plastic', { in: hutV, at: [0.38, 0, 0], m: { color: '#1C2B3C' } }); hutC = K.group({ in: mast, at: [0, 0, 2.55] }); for (let i = 0; i < 3; i++) { const q = K.group({ in: hutC }); q.rotation.z = i * TAU / 3; K.rod([0, 0, 0], [0.22, 0, 0], 0.010, 'steel', { in: q }); K.mesh(new T.SphereGeometry(0.075, 20, 12, 0, Math.PI), 'gloss', { in: q, at: [0.25, 0, 0], rot: [Math.PI / 2, 0, 0], m: { color: '#D8402F', side: T.DoubleSide } }); }
        const box = K.group({ at: [VX - 0.62, 3.6, -0.92] }), wm = { color: '#F4F4EF' }; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => K.box([0.05, 0.05, 1.95], 'matt', { in: box, at: [a * 0.27, b * 0.22, 0.975], bevel: 0.004, m: wm })); for (let i = 0; i < 12; i++) K.box([0.52, 0.05, 0.010], 'matt', { in: box, at: [0, -0.22, 1.25 + i * 0.055], rot: [-0.75, 0, 0], bevel: 0.002, m: wm }); K.box([0.50, 0.40, 0.66], 'matt', { in: box, at: [0, 0.02, 1.56], bevel: 0.004, m: { color: '#D9DAD3' } }); K.box([0.72, 0.62, 0.03], 'matt', { in: box, at: [0, 0, 1.97], rot: [0.06, 0, 0], bevel: 0.006, m: wm }); }
      const v = new T.Vector3(); let last = 0, ph = 0, key = '';
      return s => {
        const t = s.ta, dt = Math.max(0, t - last); last = t; ph += dt; const hh = seenAt(s), w = weatherDay(s.p.day, s.ta > 0 ? s.h : s.h0), dk = A.smooth(0.4, 10, w.rain); void hh; { const k0 = 1 - 0.80 * (1 - A.smooth(-7, 6, w.el)), k1 = k0 * (1 - 0.35 * w.cloud / 8); lawn.top.material.color.setScalar(k1); trees.traverse(o => { if (o.material && o.material.color) o.material.color.setScalar(k1); }); } const el = w.el * RAD, az = w.az * RAD; sky.sunDir.set(Math.cos(Math.max(0.03, el)) * Math.sin(az), Math.cos(Math.max(0.03, el)) * Math.cos(az), Math.sin(Math.max(0.03, el))); const nt = 1 - A.smooth(-7, 6, w.el);
        sky.at(0.02, 0, 0, t); sky.night(nt, A.smooth(-14, -1, w.el)); const k = K.sc.sun.intensity; const beat = Math.floor(ph / 2.6), at0 = ph - beat * 2.6, hit = s.ta > 0 && w.rain > 18 && at0 < 0.30 && (at0 < 0.10 || at0 > 0.17); bolts.forEach((q, i) => { q.visible = hit && beat % 3 === i; }); oc.set({ cover: 0.10 + 0.90 * w.cloud / 8, dark: hit ? 0 : 0.10 * w.cloud / 8 + 0.75 * dk, rain: clamp(w.rain / 7, 0, 1), e: (s.h - s.h0) * 0.5 + t * 0.012, n: 0, day: 1 - 0.93 * nt }); K.sc.sun.intensity = Math.max(0.12, K.sc.sun.intensity * (k / (K.sc.sun._k0 || k))); rain.step(ph, w.rain / 10, 9, clamp(w.u / 9, 0, 1.2));
        const o = A.smooth(0, 1, s.open); shut.forEach((q, i) => { q.rotation.z = (i ? 1 : -1) * -o * 2.75 * (1); }); const kk = [s.p.day, s.h0, s.h.toFixed(2), s.back.toFixed(2), s.flag == null ? '' : s.flag.toFixed(1), s.ta > 0 ? 1 : 0].join('|'); if (kk !== key) { key = kk; pap.paint(kk, (x, W, H) => paintTraces(x, W, H, s, nar)); }
        { const see2 = seenAt(s), wx = weatherDay(s.p.day, see2), LY = paperRows(s.p.day, THt), nw = s.ta > 0 ? s.h : s.h0, fx = ((TXh((see2 - nw + 12) / 18)) - 0.5) * TW, xr = TW / 2 + 0.018; pens.forEach((q, k) => { const R = LY[Math.min(3, k)], val = TR[k][3](wx), z = THt / 2 - (R.y1 - (clamp(val, R.lo, R.hi) - R.lo) / (R.hi - R.lo) * (R.y1 - R.y0)), pz = THt / 2 - (R.y0 + R.y1) / 2 + (k === 4 ? -0.05 : k === 3 ? 0.05 : 0); q.piv.position.z = pz; const a0 = [fx, -0.034, z], dx = xr - a0[0], dz = pz - z, L1 = Math.hypot(dx, dz); q.position.set(a0[0], a0[1], a0[2]); q.rotation.y = -Math.atan2(dz, dx); q.arm.scale.z = Math.max(0.01, L1 - 0.045); }); if (hutN) { hutN.rotation.y = needle(wx.Psl) * RAD; hutT[0].read(wx.T); hutT[1].read(wetBulb(wx.T, wx.Td, 101325, PSY.fast)); const wo = weatherDay(s.p.day, s.ta > 0 ? s.h : s.h0); hutV.rotation.z = Math.PI / 2 - wo.dir * RAD + 0.06 * Math.sin(ph * 2.3); hutC.rotation.z = -ph * cupRate(wo.u) * TAU * 0.5; } }
        const at = f => bd.localToWorld(v.set((TXh(f) - 0.5) * TW, -0.03, -THt * 0.5 + 0.035)).toArray(); s.clockAt = at((seenAt(s) - s.h0 + 12) / 18); s.flagAt = s.flag == null ? bd.localToWorld(v.set((TXh(0) - 0.5) * TW, -0.03, THt * 0.5 + 0.03)).toArray() : bd.localToWorld(v.set((TXh((s.flag - s.h0 + 12) / 18) - 0.5) * TW, -0.03, THt * 0.5 + 0.03)).toArray(); s.rail = [at(0), at(12 / 18)]; s.shutAt = [VX, 0.24, VZ];
      };
    }, { focus: [0, 0.2, 1.1], radius: 2.2, id: 'hut', frame: nar ? [[-0.62, 0.2, 0.0], [0.62, 0.4, 1.86]] : [[g.w < 640 ? -1.52 : -1.34, 0.2, 0.50], [g.w < 640 ? 1.48 : 1.32, 0.4, 1.66]], view: { theta: -1.57, phi: 0.03 } });
    S.cam.theta = clamp(S.cam.theta, -Math.PI / 2 - 0.8, -Math.PI / 2 + 0.8); S.cam.phi = clamp(S.cam.phi, -0.15, 0.9); G.draw(g, S, sc, {}); const LB = []; if (!nar && !going) { LB.push({ at: [VX, 0.24, VZ], text: 'they open when you have answered', side: 'b', r: 40 }); if (S.back < 0.05 && S.clockAt) LB.push({ at: S.clockAt, text: 'drag the clock back', side: g.w > 760 ? 'b' : 2.6, r: 34 }); if (g.w > 700) LB.push({ at: [VX + 0.05, 0.14, 0.575], text: 'the same instruments as in the other tabs', side: 'b', r: 24 }); if (S.flag == null && S.flagAt) LB.push({ at: S.flagAt, text: 'a flag: plant it if the weather changed', side: 't', r: 24 }); } G.labels(g, S, LB); if (!going) { if (S.clockAt) G.handle(g, S, S.clockAt, 'clock', { r: 12 }); if (S.flagAt) G.handle(g, S, S.flagAt, 'flag', { r: 12 }); }
    const say = 'pressure ' + d.Psl.toFixed(0) + ' hPa · wind from the ' + pointOf(d.dir) + ', ' + d.u.toFixed(0) + ' m/s · air ' + d.T.toFixed(0) + ' °C'; K0.header(g, !going ? (S.back > 0.05 ? S.back.toFixed(0) + (Math.round(S.back) === 1 ? ' hour' : ' hours') + ' ago, at ' + clockOf(see) : 'It is ' + clockOf(S.h0) + '. The shutters are closed') : S.open < 1 ? 'The shutters open' : S.h > S.h0 + 0.05 ? 'By ' + clockOf(S.h) + ': ' + (d.rain > 18 ? 'a thunderstorm' : d.rain >= 0.5 ? 'rain' : d.cloud > 5.5 ? 'thick cloud' : d.el < 0 ? 'a night with ' + (d.cloud > 3 ? 'some cloud' : 'little cloud') : d.cloud > 3 ? 'broken cloud' : d.el < 5 ? 'a clear evening' : 'mostly blue sky') : 'Outside at ' + clockOf(S.h0) + ': ' + (d.rain > 18 ? 'a thunderstorm' : d.rain >= 0.5 ? 'pouring rain' : d.cloud > 5.5 ? 'thick cloud, no rain' : d.cloud > 3 ? 'broken cloud' : d.el < 5 ? 'a clear evening' : 'mostly blue sky'), say);
  }

  /* ============================================================
     THE GRAPHS
     ============================================================ */
  const DAYX = h => h, COMP = ['N', 'E', 'S', 'W', 'N'];
  function plot1(S, g) {
    const p = S.p, K = kit(), told = !!S.fin;
    if (p.setup === 'temperature') {
      const H = S.hist, tm = Math.max(300, H[H.length - 1][0] * 1.08) / 60, Kk = K.plotKey(g, [{ c: '#FFB27A', label: 'this thermometer' }].concat(told ? [{ c: '#8FD0FF', label: 'the air, by the thin wire', dash: [5, 3] }] : [])), P = g.Plot({ xmin: 0, xmax: tm, ymin: p.air - 5, ymax: p.air + 20, pad: { t: Kk.t }, xlabel: 'minutes', ylabel: 'reading, °C', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { if (told) P.hline(p.air + wireOver(tempP(p)), '#8FD0FF', [5, 3]); P.line(H.map(q => [q[0] / 60, q[1]]), '#FFB27A', 2.8); P.dot(H[H.length - 1][0] / 60, H[H.length - 1][1], 5, '#FFFFFF', '#0B0F18'); }); Kk.draw(P); return;
    }
    if (p.setup === 'barometer') {
      const H = S.hist, hill = p.job === 'hill', Kk = K.plotKey(g, [{ c: '#7CC7FF', label: 'what the needle showed' }]), P = g.Plot({ xmin: 0, xmax: hill ? Math.max(8, S.ta * 1.1) : 48, ymin: 950, ymax: 1050, pad: { t: Kk.t }, xlabel: hill ? 'seconds of the ride' : 'hours', ylabel: 'hPa', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { P.hline(H[0][1], 'rgba(201,154,54,.7)', [4, 4]); P.line(H, '#7CC7FF', 2.8); P.dot(H[H.length - 1][0], H[H.length - 1][1], 5, '#FFFFFF', '#0B0F18'); }); Kk.draw(P); return;
    }
    if (p.setup === 'humidity') {
      const H = S.hist, can = p.tool === 'can', dp = dewAt(p.room, p.rh), tm = Math.max(can ? 300 : 60, H[H.length - 1][0] * 1.08), k = can ? 60 : 1, Kk = K.plotKey(g, can ? [{ c: '#FFB27A', label: 'the can’s wall' }, { c: '#4E9BE0', label: 'your mark', dash: [3, 3] }].concat(told ? [{ c: '#9EE6B0', label: 'the dew point', dash: [6, 3] }] : []) : [{ c: '#FF8A8A', label: 'dry' }, { c: '#6FB4FF', label: 'wet' }].concat(told ? [{ c: '#9EE6B0', label: 'the dew point', dash: [6, 3] }] : [])), P = g.Plot({ xmin: 0, xmax: tm / k, ymin: 0, ymax: 40, pad: { t: Kk.t }, xlabel: can ? 'minutes' : 'seconds of whirling', ylabel: '°C', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { if (told) P.hline(dp, '#9EE6B0', [6, 3]); if (can) { P.hline(p.mark, '#4E9BE0', [3, 3]); P.line(H.map(q => [q[0] / k, q[1]]), '#FFB27A', 2.8); if (S.C.fogAt) P.dot(S.C.fogAt.t / k, S.C.fogAt.T, 6, '#FFFFFF', '#0B0F18'); } else { P.hline(p.room, '#FF8A8A'); P.line(H, '#6FB4FF', 2.8); } }); Kk.draw(P); return;
    }
    if (p.setup === 'precipitation') {
      const q = rainP(p), c = caught(q, 1), cc = caught(q, S.f), ym = Math.max(20, 1.15 * Math.max(q.fall, S.f > 0 ? cc.B : 0)), Kk = K.plotKey(g, [{ c: '#FFB23E', label: q.snow ? 'A, in its fences' : 'A, in the lawn' }, { c: '#FF7FB4', label: 'B, yours', dash: [6, 4] }]), P = g.Plot({ xmin: 0, xmax: 100, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'share of the ' + (q.snow ? 'snow' : 'rain') + ' that has fallen, %', ylabel: 'mm standing', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); void c; P.clip(() => { const L0 = []; for (let i = 0; i <= 40; i++) L0.push([S.f * 100 * i / 40, caught(q, S.f * i / 40).B]); P.line([[0, 0], [S.f * 100, cc.A]], '#FFB23E', 3.2); P.line(L0, '#FF7FB4', 2.6, [6, 4]); }); Kk.draw(P); return;
    }
    if (p.setup === 'wind') {
      const F = S.flight, Kk = K.plotKey(g, [{ c: '#FF9A5A', label: 'this flight' }, { c: '#E8433A', box: true, label: 'inside the hoop' }]), tm = Math.max(20, 1.6 * RING.R / Math.max(1.5, p.u)), P = g.Plot({ xmin: 0, xmax: tm, ymin: 0, ymax: 250, pad: { t: Kk.t }, xlabel: 'seconds since launch', ylabel: 'metres from the hoop', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { P.area([[0, RING.r], [tm, RING.r]], 0, 'rgba(232,67,58,.35)'); if (F) { const L0 = []; for (let i = 0; i <= 80; i++) { const b = balloonPath({ from: F.from, u: F.u }, F.spot, S.tb * i / 80); L0.push([S.tb * i / 80, Math.hypot(b[0], b[1])]); } P.line(L0, '#FF9A5A', 2.8); P.dot(L0[80][0], L0[80][1], 5, '#FFFFFF', '#0B0F18'); } else P.dot(0, RING.R, 5, '#FFFFFF', '#0B0F18'); }); Kk.draw(P); return;
    }
    const see = seenAt(S), h0 = S.h0 - 12, Kk = K.plotKey(g, [{ c: '#7CC7FF', label: 'change in three hours' }]), P = g.Plot({ xmin: -12, xmax: 6, ymin: -8, ymax: 12, pad: { t: Kk.t }, xlabel: 'hours from now', ylabel: 'hPa in 3 h', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0).replace('-', '−') }).frame(), now = S.ta > 0 ? S.h : S.h0; P.clip(() => { P.hline(0, 'rgba(201,212,234,.5)', [4, 4]); const L0 = []; for (let h = h0; h <= now + 1e-6; h += 0.25) L0.push([h - S.h0, weatherDay(p.day, h).Psl - weatherDay(p.day, h - 3).Psl]); P.line(L0, '#7CC7FF', 2.8); P.vline(see - S.h0, 'rgba(255,255,255,.7)'); if (S.flag != null) P.vline(S.flag - S.h0, '#E8701A', [5, 3]); P.tag(-11.7, 10.5, 'climbing', '#A9B6D3', 'left', 0); P.tag(-11.7, -6.5, 'falling', '#A9B6D3', 'left', 0); }); Kk.draw(P);
  }
  function plot2(S, g) {
    const p = S.p, K = kit(), told = !!S.fin;
    if (p.setup === 'temperature') {
      const H = S.hist, tm = Math.max(300, H[H.length - 1][0] * 1.08) / 60, Kk = K.plotKey(g, [{ c: '#FFE58A', label: 'sunlight in' }, { c: '#7CC0FF', label: 'carried off by air' }, { c: '#FF8FA8', label: 'given off as infrared' }]), P = g.Plot({ xmin: 0, xmax: tm, ymin: -20, ymax: 160, pad: { t: Kk.t }, xlabel: 'minutes', ylabel: 'thousandths of a watt', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0).replace('-', '−') }).frame(); P.clip(() => { P.hline(0, 'rgba(201,212,234,.4)'); [['#FFE58A', 2], ['#7CC0FF', 3], ['#FF8FA8', 4]].forEach(([c, k]) => P.line(H.slice(1).map(q => [q[0] / 60, q[k]]), c, 2.4)); if (H.length < 3) P.tag(tm * 0.04, 140, 'press Play to see the energy move', '#A9B6D3', 'left', 0); }); Kk.draw(P); return;
    }
    if (p.setup === 'barometer') {
      if (p.job === 'hill') { const Kk = K.plotKey(g, [{ c: '#7CF0B0', label: 'where the hut has been' }]), P = g.Plot({ xmin: 0, xmax: 500, ymin: 950, ymax: 1020, pad: { t: Kk.t }, xlabel: 'metres up the hill', ylabel: 'hPa', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(), top = Math.max(S.H, S.Hm || 0); S.Hm = S.ta > 0 ? top : 0; P.clip(() => { const L0 = []; for (let i = 0; i <= 20; i++) L0.push([top * i / 20, stationP(LOW.P0, top * i / 20, 15)]); P.line(L0, '#7CF0B0', 2.6); P.dot(S.H, baroNow(S), 5.5, '#FFFFFF', '#0B0F18'); }); Kk.draw(P); return; }
      const Kk = K.plotKey(g, [{ c: '#5AA0F0', label: 'rain, mm each hour' }, { c: '#C9D4EA', label: 'sky covered, tenths' }]), P = g.Plot({ xmin: 0, xmax: 48, ymin: 0, ymax: 10, pad: { t: Kk.t }, xlabel: 'hours', ylabel: 'over the hut', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { const a = [], b = []; for (let h = 0; h <= S.sh + STORM + 1e-6; h += 0.5) { const q = storm(baroP(p), h - STORM); a.push([h, q.rain]); b.push([h, q.cloud * 10]); } P.line(b, '#C9D4EA', 2); P.area(a, 0, 'rgba(90,160,240,.35)'); P.line(a, '#5AA0F0', 2.6); }); Kk.draw(P); return;
    }
    if (p.setup === 'humidity') {
      if (p.tool === 'can') { const H = S.hist, ym = Math.max(5, ...H.map(q => q[2] * 1.15)), tm = Math.max(300, H[H.length - 1][0] * 1.08) / 60, Kk = K.plotKey(g, [{ c: '#8FD0FF', label: 'water on the outside of the can' }]), P = g.Plot({ xmin: 0, xmax: tm, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'minutes', ylabel: 'grams on a square metre', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => P.line(H.map(q => [q[0] / 60, q[2]]), '#8FD0FF', 2.8)); Kk.draw(P); return; }
      const Kk = K.plotKey(g, [{ c: '#C9D4EA', label: 'the most vapour air can hold' }].concat(told ? [{ c: '#9EE6B0', dot: true, label: 'this room, and its dew point' }] : [])), v = vapOf(p.room, p.rh), dp = dewAt(p.room, p.rh), P = g.Plot({ xmin: 0, xmax: 36, ymin: 0, ymax: 42, pad: { t: Kk.t }, xlabel: 'air temperature, °C', ylabel: 'grams in a cubic metre', xfmt: x => x.toFixed(0), yfmt: x => x.toFixed(0) }).frame(); P.clip(() => { const L0 = []; for (let t = 0; t <= 36; t++) L0.push([t, satOf(t)]); P.line(L0, '#C9D4EA', 2.4); if (told) { const vd = Math.min(satOf(dp), v); P.line([[dp, vd], [p.room, v]], '#9EE6B0', 1.8, [5, 3]); P.dot(p.room, v, 5.5, '#9EE6B0', '#0B0F18'); P.dot(dp, satOf(dp), 5.5, '#FFFFFF', '#0B0F18'); } }); Kk.draw(P); return;
    }
    if (p.setup === 'precipitation') {
      const q = rainP(p), Kk = K.plotKey(g, [{ c: '#FF7FB4', label: 'litres B would collect at each width' }]), L0 = [], at = w => caught(Object.assign({}, q, { w }), 1).litres; for (let w = 0; w <= 60; w += 2) L0.push([w, at(w)]); const P = g.Plot({ xmin: 0, xmax: 60, ymin: 0, ymax: Math.max(1, at(60) * 1.1), pad: { t: Kk.t }, xlabel: 'width of B’s mouth, cm', ylabel: 'litres', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(at(60) < 3 ? 1 : 0) }).frame(); P.clip(() => { if (S.fin) P.line(L0, '#FF7FB4', 2.4); else P.tag(4, at(60) * 0.95, S.f > 0 ? 'watch your vessel fill' : 'opens when the rain has fallen', '#A9B6D3', 'left', 0); if (S.f > 0) P.dot(q.w, caught(q, S.f).litres, 6, '#FFFFFF', '#0B0F18'); }); Kk.draw(P); return;
    }
    if (p.setup === 'wind') {
      const Kk = K.plotKey(g, [{ c: '#FF9A5A', dot: true, label: 'your launches' }, { c: '#7CF0B0', dot: true, label: 'through the hoop' }]), P = g.Plot({ xmin: 0, xmax: 360, ymin: 0, ymax: 110, pad: { t: Kk.t }, xlabel: 'launched from (0 = north, 90 = east, 180 = south, 270 = west)', ylabel: 'missed by, m', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { P.vline(p.spot, 'rgba(255,255,255,.35)', [4, 4]); if (!S.shots.length) P.tag(12, 55, 'each launch leaves a dot here', '#A9B6D3', 'left', 0); S.shots.forEach(q => P.dot(q[0], q[1], 5.5, q[2] ? '#7CF0B0' : '#FF9A5A', '#0B0F18')); }); Kk.draw(P); return;
    }
    const now = S.ta > 0 ? S.h : S.h0, Kk = K.plotKey(g, [{ c: '#F0B45A', label: 'air minus dew point' }]), P = g.Plot({ xmin: -12, xmax: 6, ymin: 0, ymax: 16, pad: { t: Kk.t }, xlabel: 'hours from now', ylabel: '°C', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { const L0 = []; for (let h = S.h0 - 12; h <= now + 1e-6; h += 0.25) { const w = weatherDay(p.day, h); L0.push([h - S.h0, w.T - w.Td]); } P.line(L0, '#F0B45A', 2.8); P.vline(seenAt(S) - S.h0, 'rgba(255,255,255,.7)'); if (S.flag != null) P.vline(S.flag - S.h0, '#E8701A', [5, 3]); P.tag(-11.7, 1.2, 'nearly full of vapour', '#A9B6D3', 'left', 0); }); Kk.draw(P);
  }

  /* ============================================================
     READOUTS, WORDS, THE EQUATION
     ============================================================ */
  const plus = (v, d) => { const s = Math.abs(v).toFixed(d == null ? 1 : d); return +s === 0 ? '0' : (v > 0 ? '+' : '−') + s; }, mW = v => { const s = Math.abs(v * 1000).toFixed(0); return s === '0' ? '0' : (v < 0 ? '−' : '') + s; }, Q9 = (l, v, u, o) => Object.assign({ label: l, value: v, unit: v === '?' ? '' : u || '' }, o);
  function readouts(S) {
    const p = S.p, told = !!S.fin, on = S.ta > 0;
    if (p.setup === 'temperature') { const q = tempP(p), F = flows(q, S.b.T), E = around(q); return [Q9('This thermometer', T1(S.b.T), '°C', { flag: 'accent' }), Q9('The thin wire beside it', told ? T1(p.air + wireOver(q)) : '?', '°C', { hint: told ? 'the air itself' : 'shown when it has settled' }), Q9('Reading minus air', told ? plus(S.b.T - p.air) : '?', '°C'), Q9('Air moving past the bulb', E.u.toFixed(1), 'm/s', { hint: p.place === 'screen' ? 'the slats slow the wind' : null }), Q9('Sunlight taken in', on ? mW(F.sun) : '?', 'mW'), Q9('Carried off by air', on ? mW(F.air) : '?', 'mW'), Q9('Given off as infrared', on ? mW(F.ir) : '?', 'mW')]; }
    if (p.setup === 'barometer') { const P = baroNow(S), P0 = S.hist[0][1], hill = p.job === 'hill', W = hill ? null : stormOf(S); return [Q9('The needle', P.toFixed(0), 'hPa', { flag: 'accent', hint: 'the unit on weather maps' }), Q9('The word it points to', wordOf(P).toLowerCase(), '', { hint: 'painted on old dials' }), Q9('Change since the start', on ? plus(P - P0, 0) : '?', 'hPa')].concat(hill ? [Q9('Height of the hut', S.H.toFixed(0), 'm')] : [Q9('Change in the last 3 h', S.sh + STORM >= 3 ? plus(trend3(baroP(p), S.sh)) : '?', 'hPa', { hint: 'what forecasters watch' }), Q9(p.Pc >= LOW.P0 ? 'The high is' : 'The low is', fmtN(W.r), 'km away')], [Q9('The box has swelled by', on ? plus(swell(P) - swell(P0), 3).replace('+', '') : '?', 'mm', { hint: 'a hair is 0.07 mm thick' }), Q9('Air presses on its lid like', (P * 100 * Math.PI * 0.025 * 0.025 / G0).toFixed(1), 'kg', { hint: 'on a lid 5 cm wide' })]); }
    if (p.setup === 'humidity') { const dp = dewAt(p.room, p.rh); if (p.tool === 'can') { const C = S.C; return [Q9('The can’s wall', T1(C.Ts), '°C', { flag: 'accent' }), Q9('The water inside', T1(C.Tw), '°C'), Q9('Ice not yet melted', fmtN(C.ice.reduce((s, m) => s + m, 0) * 1000), 'g', { hint: C.cubes + ' of ' + p.cubes + ' cubes dropped' }), Q9('Water on the outside', (C.dew * 1000).toFixed(2), 'g'), Q9('First fog, wall at', C.fogAt ? T1(C.fogAt.T) : '?', '°C'), Q9('Your mark', String(p.mark), '°C', { hint: on ? 'locked' : 'set it first' }), Q9('Dew point of the room', told ? T1(dp) : '?', '°C'), Q9('Vapour in the room', told ? vapOf(p.room, p.rh).toFixed(1) : '?', 'g in each m³')]; }
      const W = S.W; return [Q9('Wet thermometer', T1(W.wet), '°C', { flag: 'accent' }), Q9('Dry thermometer', T1(W.dry), '°C'), Q9('Difference', (W.dry - W.wet).toFixed(1), '°C'), Q9('Air past the bulbs', slingU(p.turns).toFixed(1), 'm/s', { hint: slingU(p.turns) < 3 ? 'too slow: 3 m/s is needed' : 'fast enough' }), Q9('Whirled so far', W.spun.toFixed(0), 's of 60'), Q9('Dew point, from the pair', told ? T1(dewFrom(W.dry, W.wet)) : '?', '°C'), Q9('Vapour in the room', told ? vapOf(p.room, p.rh).toFixed(1) : '?', 'g in each m³')]; }
    if (p.setup === 'precipitation') { const q = rainP(p), c = caught(q, S.f); return [Q9(q.snow ? 'A, in its fences' : 'A, in the lawn', c.A.toFixed(1), 'mm'), Q9('B, yours, stands at', on ? c.B.toFixed(1) : '?', 'mm', { flag: 'accent' }), Q9('Water B has collected', on ? c.litres.toFixed(2) : '?', 'L'), Q9('B’s mouth', fmtN(Math.PI * q.w * q.w / 4), 'cm²', { hint: 'A’s is 314 cm²' }), Q9('B’s rim', q.h.toFixed(1), 'm', { hint: 'above the lawn' }), Q9('Wind at B’s rim', rimWind(q).toFixed(1), 'm/s'), Q9('B catches', on ? (100 * c.share).toFixed(0) : '?', '% of what falls')].concat(q.shape === 'funnel' ? [Q9('Rain B has measured', on ? c.rain.toFixed(1) : '?', 'mm', { hint: 'depth in the tube ÷ 10' + (c.spill > 0 ? ', and the overflow' : '') })] : []); }
    if (p.setup === 'wind') { const F = S.flight, R = F && F.R, fl = F && F.u >= CALM; return [Q9(told ? 'Wind from the' : 'The forecast', p.u < CALM ? 'calm' : told ? pointOf(p.from) : aWind(p.from).slice(2).trim(), '', { flag: 'accent' }), Q9('Wind goes toward', told ? (p.u < CALM ? 'nowhere' : goesTo(p)) : '?', ''), Q9('On the Beaufort scale', String(beaufort(p.u)), '', { hint: BREEZE[beaufort(p.u)] }), Q9('Your count', S.said ? String(S.mine) : '?', S.mine === 1 ? 'turn' : 'turns', { hint: S.said ? 'in 10 s' : S.timing ? 'count the yellow cup' : counted(S) ? 'set it on the stage' : on ? 'press the stopwatch’s ring' : 'to be measured' }), Q9('The wheel went round', measured(S) ? S.turns.toFixed(1) : '?', 'times', { hint: measured(S) ? 'in 10 s' : 'shown after your count' }), Q9('So the wind blows at', measured(S) ? S.turns.toFixed(1) : '?', 'm/s', { hint: 'one turn in 10 s for each m/s' }), Q9('Launched from the', pointOf(p.spot), ''), Q9('Missed the hoop by', F && F.told ? R.miss.toFixed(0) : '?', 'm', { flag: S.won ? 'ok' : null }), Q9('In the air for', fl ? S.tb.toFixed(1) : '0.0', 's')]; }
    const h = seenAt(S), w = weatherDay(p.day, h), T0 = weatherDay(p.day, h - 3), k = turnOf(weatherDay(p.day, S.h0 - 12).dir, w.dir); return [Q9('Clock', clockOf(h), '', { flag: 'accent' }), Q9('Pressure', w.Psl.toFixed(0), 'hPa'), Q9('Its change in 3 h', plus(w.Psl - T0.Psl), 'hPa'), Q9('Wind from the', pointOf(w.dir), ''), Q9('Wind has turned', Math.abs(k).toFixed(0), '°', { hint: 'since the paper began' }), Q9('Air', T1(w.T), '°C'), Q9('Dew point', T1(w.Td), '°C'), Q9('Your flag', S.flag == null ? 'not planted' : clockOf(S.flag), ''), Q9('Rain gauge', told ? w.rain.toFixed(1) : '?', 'mm each hour', { hint: told ? null : 'blocked by a nest' })];
  }
  const PLAIN = {
    temperature: 'A thermometer shows its own temperature. In sunlight it is warmed by the light as well as by the air, so it settles where the energy coming in equals the energy going out. To measure the air, give it shade and moving air.',
    barometer: 'Pressure = the push of all the air above you. When less air is above you, the box swells and the needle falls. That happens when a low passes, and also when you climb.',
    humidity: 'Dew point = the temperature at which water starts to come out of the air. The more vapour in the air, the higher its dew point.',
    whirl: 'Water that evaporates takes energy with it, so the wet thermometer is colder. In dry air more evaporates, so the gap between the two is wider.',
    precipitation: 'Depth of rain = water collected ÷ area of the mouth. A wider vessel catches more, and has just as much more floor to cover. So in still air every straight vessel shows the same depth.',
    wind: 'A wind is named for the side it comes from. A west wind comes from the west and carries things to the east. The faster the cups turn, the faster the wind.',
    station: 'A falling needle with a steady wind: something is on its way. A needle that turns upward while the wind swings round and the air cools: it has passed. One instrument alone cannot tell you.'
  };
  function equation(S) {
    const p = S.p;
    if (p.setup === 'temperature') { const F = flows(tempP(p), S.b.T); return S.fin ? 'sunlight in = carried off + infrared: <b>' + mW(F.sun) + '</b> = ' + mW(F.air) + ' + ' + mW(F.ir) + ' mW' + (Math.abs(F.net) > 0.002 ? ', and ' + (F.net * 1000).toFixed(0) + ' mW still warming it' : '') : 'warming = sunlight in − carried off − infrared; now at <b>' + T1(S.b.T) + ' °C</b>'; }
    if (p.setup === 'barometer') { const P = baroNow(S); return p.job === 'hill' ? '<i>P</i> = <i>P</i><sub>0</sub>(1 − 0.0065<i>z</i>/288)<sup>5.26</sup> = <b>' + P.toFixed(1) + ' hPa</b> at ' + S.H.toFixed(0) + ' m' : 'needle at <b>' + P.toFixed(1) + ' hPa</b>, ' + plus(P - S.hist[0][1]) + ' hPa since the start; box ' + (swell(P) * 1000).toFixed(0).replace('-', '−') + ' µm thicker than at 1015 hPa'; }
    if (p.setup === 'humidity') { const v = vapOf(p.room, p.rh); return S.fin ? 'relative humidity = vapour there ÷ most it can hold = ' + v.toFixed(1) + ' ÷ ' + satOf(p.room).toFixed(1) + ' = <b>' + p.rh + ' %</b>; dew point <b>' + T1(dewAt(p.room, p.rh)) + ' °C</b>' : p.tool === 'can' ? 'wall at <b>' + T1(S.C.Ts) + ' °C</b>, ' + (canDew(S.C)).toFixed(1) + ' g of water on each square metre' : 'dry − wet = ' + T1(S.W.dry) + ' − ' + T1(S.W.wet) + ' = <b>' + (S.W.dry - S.W.wet).toFixed(1) + ' °C</b>'; }
    if (p.setup === 'precipitation') { const q = rainP(p), c = caught(q, S.f), a = Math.PI * q.w * q.w / 40000; return S.ta > 0 ? 'rain B measured = ' + c.litres.toFixed(2) + ' L ÷ ' + a.toFixed(3) + ' m² = <b>' + (c.litres / a).toFixed(1) + ' mm</b>' : 'mouth of B = π × (' + (q.w / 2) + ' cm)² = <b>' + fmtN(a * 1e4) + ' cm²</b>'; }
    if (p.setup === 'wind') return p.u < CALM ? 'no wind, no journey' : !measured(S) ? 'this cup wheel goes round once in 10 s for each m/s of wind' : S.turns.toFixed(0) + ' turns in 10 s: ' + S.turns.toFixed(1) + ' m/s; time to the hoop = 100 m ÷ ' + p.u + ' m/s = <b>' + (100 / p.u).toFixed(1) + ' s</b>';
    const h = seenAt(S), a = weatherDay(p.day, h), b = weatherDay(p.day, h - 3); return 'change in 3 h = ' + a.Psl.toFixed(1) + ' − ' + b.Psl.toFixed(1) + ' = <b>' + plus(a.Psl - b.Psl) + ' hPa</b>';
  }
  const EQ_NOTE = S => ({
    temperature: 'The air over the lawn, in the shade and in the screen is taken as one; really it differs by a degree or so. How much sunlight clear glass takes in (30 %) and how warm the lawn is are estimates. Weather stations hang the thermometer 1.25 to 2 m above the ground.',
    barometer: 'The storm is a smooth round low crossing at 45 km/h, and its size is an estimate. The real box moves about 2 thousandths of a millimetre for each hPa. hPa is the unit on weather maps; near the sea the pressure is about 1013 of them. Stations up a hill add the missing part back, so that maps can compare them.',
    humidity: S.p.tool === 'can' ? 'The dew starts at the dew point, but the eye sees fog only when the wall is 1 or 2 °C colder. So the first fog reads a little under the true dew point. How thin a fog the eye can see is an estimate.' : 'The pair of readings gives the dew point only when air passes the bulbs at 3 m/s or more. The wet sock must be clean and wet.',
    precipitation: S.p.snow ? 'Snow would bury a gauge sunk in the lawn. So snow gauges are compared with one that stands inside two rings of fence, where the wind is broken. How much a bare rim loses follows field trials: about half of the snow at 3 m/s.' : 'A gauge sunk level with the lawn is the one others are compared with, as the wind does not lift over it. How much a raised rim loses follows field trials. Real gauges also lose a little by splashing and wetting. The tube of a U.S. gauge holds 2 inches of rain (50.8 mm); more spills into the can around it.',
    wind: 'The cups turn because wind pushes harder into a hollow side than on a round back. This wheel is made extra large, with arms of 0.6 m, so that you can count its turns. Real ones have arms of about 0.2 m or less, and spin several times faster. The balloon neither climbs nor sinks here, and the wind is the same all over the field. Winds are given to the nearest sixteenth of a circle. A real vane swings a little all the time.',
    station: 'The four days were computed so that all the instruments agree with one another, for the middle of May at 40° north. They are not records of real days.'
  })[S.p.setup];

  /* ============================================================
     PREDICT FIRST
     ============================================================ */
  const asked = S => (S.fin && S.fin.p) || S.held || S.p;         // while a ring is dragged, and once the answer is in, the question stays as it was
  const SKYSAY = { fine: 'fine and dry', coming: 'cloud building, with rain on its way', pour: 'pouring rain', cleared: 'just cleared, and colder' };
  const rainFrom = p => { const q = baroP(p), P0 = storm(q, -STORM).P; let f = null, r = null; for (let t = -STORM; t <= STORM; t += 0.5) { const w = storm(q, t); if (f == null && w.P < P0 - 1) f = t; if (r == null && w.rain > 0.2) r = t; } return r == null ? null : Math.max(0, r - (f == null ? r : f)); };       // h between the needle starting down and the first rain; null: no rain here
  const shareOf = w => w === 5 ? 'one sixteenth of' : w === 10 ? 'a quarter of' : w === 15 ? 'about half of' : (w * w / 400).toFixed(1) + ' times';
  const PREDICT = {
    temperature: { ask: S => { const p = asked(S); return 'The air is ' + p.air + ' °C. This thermometer’s bulb is ' + BULBS[p.bulb].name + ', and it hangs ' + (p.place === 'sun' ? 'on the open lawn, in ' + (p.sun < 150 ? 'thick cloud' : p.sun < 500 ? 'hazy sunshine' : 'full sunshine') : 'in ' + PLACES[p.place]) + '. The fan blows at ' + (+p.wind).toFixed(1) + ' m/s. Where will the reading settle?'; }, options: [{ v: 'same', label: 'Within 1 °C of the air' }, { v: 'bit', label: '1 to 5 °C above the air' }, { v: 'lot', label: 'More than 5 °C above' }, { v: 'below', label: 'Below the air' }], about: S => { const p = asked(S); return [p.air, p.sun, p.wind, p.bulb, p.place].join() + (S.fin && !S.held && S.p.place !== S.fin.p.place ? '>' + S.p.place : ''); }, now: 'Watch the reading until it settles.', answer: S => tempAnswer(tempP(S.p)), done: S => S.ta > 1 && !S.held && tempDone(S.b, tempP(S.p)),
      why: S => { const p = S.p, o = bulbState(tempP(p)).over, a = tempAnswer(tempP(p)); return a === 'same' ? (p.place === 'sun' ? (p.sun < 50 ? 'With no sunshine to heat it, the bulb ends as warm as the air. The fan changes nothing: it blows the same ' + p.air + ' °C air.' : 'Little sunlight stays in this bulb, and the wind carries it off.') + (p.sun < 500 ? ' Now turn up the Sun.' : ' Now try the black bulb.') : 'Almost no sunlight reaches the bulb here, so only the air sets its temperature. This is how the air is measured. Now carry it into the Sun.') : 'The thin wire beside it says that the air is still at about ' + p.air + ' °C. Sunlight heats the bulb ' + o.toFixed(1) + ' °C more. Now carry it into the shade: the air there is no colder.'; } },
    barometer: { ask: S => { const p = asked(S); return p.job === 'hill' ? 'The sky will not change. The hut is about to be pulled ' + p.H + ' m up a hill. What will the needle do?' : (p.Pc > LOW.P0 ? 'A high' : p.Pc < LOW.P0 ? 'A low' : 'Air') + ' of ' + p.Pc + ' hPa will pass ' + (p.d < 1 ? 'right over' : p.d + ' km from') + ' your hut in the next two days. What will the needle do?'; }, options: [{ v: 'dip', label: 'Fall, then climb back' }, { v: 'stay', label: 'Fall, and stay down' }, { v: 'bump', label: 'Climb, then fall back' }, { v: 'still', label: 'Hardly move' }], about: S => { const p = asked(S); return p.job + (p.job === 'hill' ? p.H : p.Pc + '/' + p.d); }, now: S => S.p.job === 'hill' ? 'Watch the needle on the way up.' : 'Watch the needle, the map and the sky.', answer: S => baroAnswer(baroP(S.p)), done: S => S.p.job === 'hill' ? S.ta > 2.5 && !S.held && Math.abs(S.H - S.p.H) < 0.5 : S.sh >= STORM - 0.01,
      why: S => { const p = S.p, a = baroAnswer(baroP(p)), m = Math.abs(baroMove(baroP(p))).toFixed(0); if (p.job === 'hill') return a === 'still' ? 'A climb of ' + p.H + ' m leaves only a sliver of air below you.' : 'It fell ' + m + ' hPa, under the same sky: there is less air above you up here. It points to ' + wordOf(baroNow(S)) + ', and the Sun is shining. A barometer knows only the weight of the air.'; return a === 'dip' ? 'It fell ' + m + ' hPa as the low came near and climbed back as it left. ' + (rf => rf == null ? 'No rain reached you this time.' : 'The rain began ' + (rf < 1.5 ? 'soon' : rf.toFixed(0) + ' hours') + ' after the needle started down.')(rainFrom(p)) + ' So watch how it moves, not the word it points to.' : a === 'bump' ? 'A high has more air stacked above it. The needle climbed ' + m + ' hPa, the sky stayed mostly clear, and then it sank back.' : p.Pc === LOW.P0 ? 'There is no difference in pressure to notice.' : 'It moved ' + (+m < 1 ? 'less than 1' : 'only ' + m) + ' hPa. This one is too weak, or it passed too far away.'; } },
    humidity: { ask: S => { const p = asked(S); return p.tool === 'can' ? 'The room is at ' + p.room + ' °C and ' + p.rh + ' % humidity. You cool a steel can of water with ice, down to 0 °C if need be. Drag the blue mark to the temperature you expect. When will the outside of the can fog over?' : 'Two thermometers read ' + p.room + ' °C, in air of ' + p.rh + ' % humidity. One wears a wet sock. You whirl them for a minute. What will the thermometer in the wet sock do?'; }, options: S => asked(S).tool === 'can' ? [{ v: 'once', label: 'As soon as it is a little cooler than the room' }, { v: 'many', label: 'Only when it is many degrees cooler' }, { v: 'never', label: 'Never, even at 0 °C' }, { v: 'seep', label: 'At any temperature: water seeps through' }] : [{ v: 'same', label: 'Read the same' }, { v: 'stop', label: 'Drop, then stop' }, { v: 'zero', label: 'Keep dropping to 0 °C' }, { v: 'up', label: 'Read higher' }], about: S => { const p = asked(S); return [p.tool, p.room, p.rh].join(); }, now: S => S.p.tool === 'can' ? (S.p.cubes === 0 ? 'Drag ice in from the bowl.' : S.C.cubes >= S.p.cubes && S.C.ice.length === 0 && !S.C.fogAt ? 'The ice has melted. Drag in more from the bowl.' : 'Watch the steel, and the particles near it.') : slingU(S.p.turns) < 3 ? 'That is too slow. Drag the ring up to whirl it faster.' : 'Watch the blue column.',
      answer: S => S.p.tool === 'can' ? canAnswer(S.p) : wetAnswer(S.p), done: S => S.p.tool === 'can' ? canDone(S.C, S.p) : wetDone(S.W, S.p),
      why: S => { const p = S.p, dp = dewAt(p.room, p.rh); if (p.tool === 'can') { const m = S.C.fogAt ? ' Your mark was ' + (Math.abs(p.mark - dp) < 1.05 ? 'right.' : Math.abs(p.mark - dp).toFixed(0) + '° away.') : ''; if (!S.C.fogAt && dp > icedWall(p.room) - 0.3) return 'The wall ended only just at the room’s dew point, ' + T1(dp) + ' °C. So little water settles that you cannot see it.'; return S.C.fogAt ? 'The room’s dew point is ' + T1(dp) + ' °C. On steel colder than that, more vapour sticks than leaves. The water came out of the air, not out of the can.' + m : 'This air is so dry that its dew point is ' + T1(dp) + ' °C. Ice water cannot make the steel cold enough.'; } return wetAnswer(p) === 'same' ? 'This air is almost full of vapour already, so hardly any water can evaporate from the sock.' : 'The fastest water particles escape and take energy with them, so the sock cools to ' + T1(S.W.wet) + ' °C. There the warm air gives back as much as it loses. The two readings together give the dew point: ' + T1(dewFrom(S.W.dry, S.W.wet)) + ' °C.'; } },
    precipitation: { ask: S => { const p = asked(S), q = rainP(p); return q.fall + ' mm of ' + (q.snow ? 'snow, once melted,' : 'rain') + ' will fall, ' + (q.wind < 0.05 ? 'with no wind' : 'in a wind of ' + q.wind + ' m/s') + (q.snow ? '. A is 20 cm wide and stands inside two wind fences' : '. A is 20 cm wide') + '. B’s mouth is ' + q.w + ' cm wide, ' + (q.h).toFixed(1) + ' m up' + (q.shape === 'funnel' ? ', and a funnel leads into a narrow tube' : '') + '. How deep will the water in B stand, beside A?'; }, options: [{ v: 'deeper', label: 'Deeper' }, { v: 'same', label: 'Just as deep' }, { v: 'less', label: 'Less deep' }], about: S => { const q = rainP(asked(S)); return [q.fall, q.snow, q.wind, q.w, q.h, q.shape].join(); }, now: S => 'Watch the two magnified water lines. The pink ' + (S.p.snow ? 'flakes' : 'drops') + ' are the ones that land in B.', answer: S => rainAnswer(rainP(S.p)), done: S => S.f >= 1,
      why: S => { const q = rainP(S.p), c = caught(q, 1), a = rainAnswer(q); if (q.shape === 'funnel') return 'The mouth has ten times the area of the tube, so each millimetre it catches stands ten millimetres deep: easier to read.' + (c.spill > 0 ? ' The tube overflowed, and the rest is in the can around it.' : ' Divide by ten to get the rain it caught' + (c.share < 0.97 ? ', which is only ' + (100 * c.share).toFixed(0) + ' % of what fell: the wind took the rest.' : '.')); if (a === 'less') return 'The wind lifts over the rim and carries ' + (q.snow ? 'flakes' : 'drops') + ' past it. B caught only ' + (100 * c.share).toFixed(0) + ' % of what fell. That is why ' + (q.snow ? 'snow gauges stand behind fences.' : 'gauges stand low and sheltered.'); return (q.w === 20 ? 'The two mouths are alike, and so are the floors.' : 'B’s mouth has ' + shareOf(q.w) + ' A’s area. The water it collects and the floor it has to cover change in the same step.') + ' That is why rain is given as a depth.'; } },
    wind: { ask: S => { const p = asked(S); return p.u < CALM ? 'The forecast says no wind at all. You let the balloon go. Which way will the balloon drift?' : 'The forecast says ' + aWind(p.from) + ', ' + BREEZE[beaufort(p.u)] + '. You let the balloon go. Which way will the balloon drift?'; }, options: S => { const p = asked(S); return [{ v: 'toward', label: 'Toward the ' + pointOf(p.from) }, { v: 'away', label: 'Toward the ' + goesTo(p) }, { v: 'nowhere', label: 'Nowhere' }]; }, about: S => { const p = asked(S); return p.from + '/' + p.u; }, now: 'Watch the balloon and the vane.', answer: S => windAnswer(S.p), done: S => S.p.u < CALM ? S.ta > 5 : !!S.flight && S.tb * S.p.u > 45,
      why: S => windAnswer(S.p) === 'nowhere' ? 'With no wind nothing carries it.' : aWind(S.p.from, 1) + ' comes from the ' + pointOf(S.p.from) + ', so it carries things to the ' + goesTo(S.p) + '.' + (hoopOf({ from: S.p.from, u: S.p.u }, S.p.spot).hit ? ' You stood on the wind’s own side, so it passes through the hoop.' : ' Now drag the launch place round the ring until the balloon goes through the hoop.') + (measured(S) ? '' : ' How strong is the wind? Press the ring on the stopwatch and count the yellow cup.') },
    station: { ask: S => 'It is ' + clockOf(S.h0) + '. The shutters are closed, and a nest blocks the rain gauge. Read the paper on the wall. What is it like outside?', options: [{ v: 'fine', label: 'Fine and dry, with no rain near' }, { v: 'coming', label: 'Cloud building, rain on its way' }, { v: 'pour', label: 'Pouring now' }, { v: 'cleared', label: 'Just cleared, and colder' }], about: S => S.p.day + S.p.visit, now: 'The shutters are opening.', answer: S => answerOf(S.p.day, S.h0), done: S => S.open >= 1 && S.ta > 3,
      why: S => { const a = answerOf(S.p.day, S.h0), k = cluesOf(S.p.day, S.h0), tf = DAYS[S.p.day].tf, tr = 'The needle ' + (Math.abs(k.trend) < 0.8 ? 'was nearly steady' : (k.trend < 0 ? 'fell ' : 'climbed ') + Math.abs(k.trend).toFixed(1) + ' hPa') + ' in the last 3 h', tn = Math.abs(k.turn) < 30 ? 'the wind had not turned' : 'the wind had swung round by ' + Math.abs(k.turn).toFixed(0) + '°', fl = tf != null && tf <= S.h0 ? ' New air came in at ' + clockOf(tf) + (S.flag == null ? ': look at the pens there.' : '. Your flag says ' + clockOf(S.flag) + '.') : S.flag != null ? ' No new air had come through yet, so there was nothing to flag.' : ''; return tr + ', and ' + tn + '. ' + ({ fine: 'That means settled weather.', coming: 'Something is coming, but it is not here yet.', pour: 'The new air is just arriving, and rain comes with it.', cleared: 'The new air has taken over, and the rain has gone.' })[a] + fl; } }
  };
  /* a result, once reached, is never taken back: the first answer and its reason stand until the experiment is set up again */
  Object.keys(PREDICT).forEach(k => { const P = PREDICT[k], { answer, done, why } = P, has = S => S.fin && S.fin.k === k; P.done = S => { if (has(S)) return true; if (!done(S)) return false; const a = answer(S), w = why(S); S.fin = { k, a, w, p: Object.assign({}, S.p) }; return true; }; P.answer = S => has(S) ? S.fin.a : answer(S); P.why = S => has(S) ? S.fin.w : why(S); });

  /* ============================================================
     THE STUDENT'S HANDS
     ============================================================ */
  function along(S, a, b, e) { const G = window.GL3, p = G.at(S, a), q = G.at(S, b), dx = q.x - p.x, dy = q.y - p.y; return clamp(((e.x - p.x) * dx + (e.y - p.y) * dy) / Math.max(1, dx * dx + dy * dy), 0, 1); }
  const nearest = (S, pts, e) => { const G = window.GL3; let b = 0, d = 1e9; pts.forEach((q, i) => { const c = G.at(S, q), k = Math.hypot(c.x - e.x, c.y - e.y); if (k < d) { d = k; b = i; } }); return b; };
  function onDrag(S, e) {
    const p = S.p, going = S.ta > 0;
    if (e.id === 'watch') { if (e.phase === 'start' && going && !S.timing) startWatch(S); return; }
    if (e.phase === 'start') { S.grip = e.id; S.pull = 0; S.held = Object.assign({}, p); S.v0 = { wind: p.wind, turns: p.turns }; return; }
    if (e.phase !== 'move') {
      if (S.grip === 'bulb') { let k = 'sun'; Object.keys(HOOK).forEach(n => { if (Math.abs(HOOK[n] - S.px) < Math.abs(HOOK[k] - S.px)) k = n; }); p.place = k; S.px = HOOK[k]; }
      if (S.grip === 'ice') { if (S.cube > 0.7 && p.cubes < TIN.max) { if (going && S.C.cubes >= p.cubes) S.drop = 0; p.cubes++; } S.cube = null; }
      if (S.grip === 'spot') S.flight = null; S.grip = null; S.held = null; return;
    }
    S.pull -= e.dy;
    if (e.id === 'bulb') S.px = HOOK.shade + (HOOK.screen - HOOK.shade) * along(S, [HOOK.shade, 0, BZ + 0.75], [HOOK.screen, 0, BZ + 0.75], e);
    if (e.id === 'fan') p.wind = Math.round(clamp(S.v0.wind + S.pull * 0.05, 0.2, 8) * 10) / 10;
    if (e.id === 'low' && S.lowRail && !going) { p.d = Math.round(along(S, S.lowRail[0], S.lowRail[1], e) * 24) * 50; S.hist = [[0, baroNow(S)]]; }
    if (e.id === 'hut' && S.trackW) p.H = clamp(Math.round(TRACK[nearest(S, S.trackW, e)][2] * 100) * 10, 10, 500);
    if (e.id === 'mark' && S.markRail && !going) p.mark = Math.round(along(S, S.markRail[0], S.markRail[1], e) * 35);
    if (e.id === 'ice' && S.iceRail) S.cube = along(S, S.iceRail[0], S.iceRail[1], e);
    if (e.id === 'whirl') p.turns = Math.round(clamp(S.v0.turns + S.pull * 0.025, 0, 4) * 10) / 10;
    if (e.id === 'rim' && !going) p.w = clamp(Math.round(along(S, [GB.x, GB.y, rainP(p).h], [GB.x + 0.30, GB.y, rainP(p).h], e) * 12) * 5, 5, 60);
    if (e.id === 'post' && !going) { const q = rainP(p), fun = q.shape === 'funnel', H = fun ? 0.60 : GA.H, x = GB.x - q.w / 200, lo = fun ? 0.7 : 0.5; p.h = Math.round(clamp(0.5 + along(S, [x, GB.y, 0.5 - H], [x, GB.y, 1.5 - H], e), lo, 1.5) * 10) / 10; }
    if (e.id === 'spot') p.spot = nearest(S, Array.from({ length: 16 }, (_, i) => { const q = spotXY(i * 22.5); return [q[0], q[1], 0.10]; }), e) * 22.5;
    if (e.id === 'clock' && S.rail && !going) S.back = Math.round((1 - along(S, S.rail[0], S.rail[1], e)) * 24) / 2;
    if (e.id === 'flag' && S.rail && !going) S.flag = S.h0 - 12 + Math.round(along(S, S.rail[0], S.rail[1], e) * 24) / 2;
  }
  function onPointer(S, x, y, down, type) { if (type !== 'pointerdown') return; const k = S.p.setup === 'wind' && (S.pad || []).find(k => x >= k.x && x <= k.x + k.w && y >= k.y && y <= k.y + k.h); if (k) { k.f(); return; } if (kit()) kit().chipHit(S, x, y); }
  function drawStage(S, g) { ({ temperature: drawTemperature, barometer: drawBarometer, humidity: drawHumidity, precipitation: drawRain, wind: drawWind, station: drawStation })[S.p.setup](S, g); }

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const is = v => S => S.p.setup === v, d0 = v => (+v).toFixed(0), d1 = v => (+v).toFixed(1);
  L.register({
    id: 'g6d-weather-station',
    grade: 6, unit: '6D', topics: ['D3'],
    subject: 'earth',
    name: 'The Weather Station',
    chapter: 'Water, Atmosphere and Weather',
    exams: ['NGSS MS-ESS2-5', 'CAST'],
    weight: 'Core',
    is3D: true, bloom: false,
    autoplay: true,
    stageHint: S => ({ temperature: 'Gold rings: carry the thermometer, turn up the fan', barometer: S.p.job === 'hill' ? 'Gold ring: pull the hut up the hill' : S.ta > 0 ? 'Press Reset to send another storm' : 'Gold ring: drag the storm’s path', humidity: S.p.tool === 'can' ? 'Gold rings: ice to drop in, and your mark' : 'Gold ring: pull up to whirl faster', precipitation: S.ta > 0 ? 'Press Reset to change the vessel' : 'Gold rings: widen B, lift B', wind: S.ta > 0 ? 'Gold rings: the launch place, the stopwatch' : 'Gold ring: walk the launch place round', station: S.ta > 0 ? 'Watch the pens and the sky' : 'Gold rings: turn back the clock, plant the flag' })[S.p.setup] + ' · drag to turn',
    predict: PREDICT,
    plain: S => PLAIN[S.p.setup === 'humidity' && S.p.tool === 'whirl' ? 'whirl' : S.p.setup],
    lede: 'Six jobs at a weather station. Carry a thermometer <b>out of the Sun</b> and find out what it was really telling you. <b>Steer a storm</b> past a barometer, then ride with it up a hill. Make a <b>cold can</b> sweat. Build your own <b>rain gauge</b>. Send a balloon <b>through a hoop</b> 100 m away, and time the wind. Then read the wall of a closed hut, and say what is behind the <b>shutters</b>.',

    params: preset({}),
    presets: [
      { name: 'A black bulb on the lawn', params: preset({}) },
      { name: 'The same bulb behind white slats', params: preset({ place: 'screen' }) },
      { name: 'A strong fan in the shade', params: preset({ place: 'shade', wind: 8 }) },
      { name: 'A white bulb in the Sun', params: preset({ bulb: 'white' }) },
      { name: 'A low passes close by', params: preset({ setup: 'barometer' }) },
      { name: 'A low passes far away', params: preset({ setup: 'barometer', d: 1200 }) },
      { name: 'A high passes', params: preset({ setup: 'barometer', Pc: 1032 }) },
      { name: 'Pull the hut up the hill', params: preset({ setup: 'barometer', job: 'hill' }) },
      { name: 'A can and eight ice cubes', params: preset({ setup: 'humidity' }) },
      { name: 'A muggy room', params: preset({ setup: 'humidity', rh: 90, cubes: 3 }) },
      { name: 'A desert room, plenty of ice', params: preset({ setup: 'humidity', rh: 10, cubes: 16 }) },
      { name: 'Whirl two thermometers', params: preset({ setup: 'humidity', tool: 'whirl' }) },
      { name: 'Whirl them in desert air', params: preset({ setup: 'humidity', tool: 'whirl', rh: 10 }) },
      { name: 'Twice as wide', params: preset({ setup: 'precipitation' }) },
      { name: 'A funnel and a narrow tube', params: preset({ setup: 'precipitation', shape: 'funnel', w: 30, h: 0.7 }) },
      { name: 'Holt, Missouri, 1947', params: preset({ setup: 'precipitation', fall: 305 }) },
      { name: 'Snow, wind and a tall post', params: preset({ setup: 'precipitation', snow: true, gust: 5, h: 1.5 }) },
      { name: 'A west wind', params: preset({ setup: 'wind' }) },
      { name: 'A strong north wind', params: preset({ setup: 'wind', from: 0, u: 12 }) },
      { name: 'No wind at all', params: preset({ setup: 'wind', u: 0 }) },
      { name: 'Day 1, 5 pm', params: preset({ setup: 'station' }) },
      { name: 'Day 2, 10 am', params: preset({ setup: 'station', day: 'A', visit: 3 }) },
      { name: 'Day 3, 9 am', params: preset({ setup: 'station', day: 'B', visit: 4 }) }
    ],

    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'The thermometer', when: is('temperature'), items: [
        { key: 'place', type: 'select', label: 'Hang it', options: [{ value: 'sun', label: 'on the open lawn' }, { value: 'shade', label: 'in the shade of a tree' }, { value: 'screen', label: 'in the white screen' }] },
        { key: 'bulb', type: 'select', label: 'Its bulb is', restructure: true, options: [{ value: 'clear', label: 'clear glass' }, { value: 'white', label: 'painted white' }, { value: 'black', label: 'painted black' }] },
        { key: 'wind', label: 'Fan', min: 0.2, max: 8, step: 0.1, unit: 'm/s', fmt: d1 },
        { key: 'heat', type: 'toggle', label: 'Look with a heat camera', display: true }] },
      { group: 'The day', when: is('temperature'), items: [
        { key: 'air', label: 'Air', min: 0, max: 40, step: 1, unit: '°C', fmt: d0, restructure: true },
        { key: 'sun', label: 'Sunshine on the lawn', min: 0, max: 1000, step: 50, unit: 'W/m²', fmt: d0, restructure: true }] },
      { group: 'The job', when: is('barometer'), items: [
        { key: 'job', type: 'select', label: 'Watch the needle while', restructure: true, rebuild: true, options: [{ value: 'storm', label: 'the weather passes' }, { value: 'hill', label: 'the hut climbs a hill' }] },
        { key: 'Pc', when: S => S.p.job === 'storm', label: 'Pressure at its middle', min: 960, max: 1035, step: 1, unit: 'hPa', fmt: d0, restructure: true },
        { key: 'd', when: S => S.p.job === 'storm', label: 'Nearest it comes', min: 0, max: 1200, step: 50, unit: 'km', restructure: true },
        { key: 'H', when: S => S.p.job === 'hill', label: 'Pull the hut up to', min: 10, max: 500, step: 10, unit: 'm', fmt: d0 }] },
      { group: 'The tool', when: is('humidity'), items: [
        { key: 'tool', type: 'select', label: 'Use', restructure: true, rebuild: true, options: [{ value: 'can', label: 'a steel can and ice' }, { value: 'whirl', label: 'two whirled thermometers' }] },
        { key: 'cubes', when: S => S.p.tool === 'can', label: 'Ice cubes to drop in', min: 0, max: 16, step: 1, unit: '', fmt: d0 },
        { key: 'mark', when: S => S.p.tool === 'can', label: 'Your mark: it will fog at', min: 0, max: 35, step: 1, unit: '°C', fmt: d0, display: true },
        { key: 'turns', when: S => S.p.tool === 'whirl', label: 'Whirl', min: 0, max: 4, step: 0.1, unit: 'turns a second', fmt: d1 }] },
      { group: 'The room', when: is('humidity'), items: [
        { key: 'room', label: 'Air', min: 15, max: 35, step: 1, unit: '°C', fmt: d0, restructure: true },
        { key: 'rh', label: 'Humidity', min: 10, max: 100, step: 5, unit: '%', fmt: d0, restructure: true }] },
      { group: 'Vessel B', when: is('precipitation'), items: [
        { key: 'w', label: 'Mouth', min: 5, max: 60, step: 5, unit: 'cm', fmt: d0, restructure: true },
        { key: 'shape', when: S => !S.p.snow, type: 'select', label: 'Shape', restructure: true, options: [{ value: 'straight', label: 'straight' }, { value: 'funnel', label: 'a funnel into a narrow tube' }] },
        { key: 'h', label: 'Rim above the lawn', min: 0.5, max: 1.5, step: 0.1, unit: 'm', fmt: d1, restructure: true }] },
      { group: 'The sky', when: is('precipitation'), items: [
        { key: 'snow', type: 'toggle', label: 'Snow in place of rain', restructure: true, rebuild: true },
        { key: 'fall', when: S => !S.p.snow, label: 'Rain that will fall', min: 5, max: 305, step: 5, unit: 'mm', fmt: d0, restructure: true },
        { key: 'melt', when: S => S.p.snow, label: 'Snow, once melted', min: 5, max: 50, step: 5, unit: 'mm', fmt: d0, restructure: true },
        { key: 'gust', label: 'Wind', min: 0, max: 8, step: 0.5, unit: 'm/s', fmt: d1, restructure: true }] },
      { group: 'The forecast', when: is('wind'), items: [
        { key: 'from', label: 'It will be a wind called', min: 0, max: 337.5, step: 22.5, unit: '', fmt: v => pointOf(+v), restructure: true },
        { key: 'u', label: 'How strong', min: 0, max: 15, step: 1, unit: '', fmt: v => BREEZE[beaufort(+v)], restructure: true }] },
      { group: 'You', when: is('wind'), items: [{ key: 'spot', label: 'Stand on this side of the hoop', min: 0, max: 337.5, step: 22.5, unit: '', fmt: v => pointOf(+v) }] },
      { group: 'The hut', when: is('station'), items: [
        { key: 'day', type: 'select', label: 'Day', restructure: true, rebuild: true, options: ['C', 'A', 'B', 'D'].map((v, i) => ({ value: v, label: 'Day ' + (i + 1) })) },
        ...['A', 'B', 'C', 'D'].map(k => ({ key: 'visit', when: S => S.p.day === k, label: 'You arrive on', min: 1, max: VISITS[k].length, step: 1, unit: '', fmt: v => { const h = VISITS[k][Math.min(VISITS[k].length, Math.max(1, Math.round(v))) - 1]; return ['Monday', 'Tuesday', 'Wednesday'][Math.floor(h / 24)] + ', ' + clockOf(h); }, restructure: true }))] }
    ],

    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ temperature: 'The reading, minute by minute', barometer: 'The needle’s trace', humidity: S.p.tool === 'can' ? 'The can’s wall as the ice melts' : 'Two thermometers', precipitation: 'How deep the water stands', wind: 'How far from the hoop', station: 'Is the needle falling or climbing?' })[S.p.setup], draw: plot1 },
      { title: S => ({ temperature: 'Energy in and out of the bulb', barometer: S.p.job === 'hill' ? 'Pressure at each height' : 'The sky over the hut', humidity: S.p.tool === 'can' ? 'Water on the steel' : 'How much vapour air can hold', precipitation: 'How much water B collects', wind: 'Where you stood, and how you missed', station: 'How close the air is to being full' })[S.p.setup], draw: plot2 }
    ],
    readouts, equation, eqNote: EQ_NOTE,

    problems: [
      { source: 'CAST pattern · units', params: preset({ place: 'screen', air: 28 }),
        q: 'The thermometer in the white screen reads 28 °C. To change °C to °F, multiply by 1.8 and add 32. What would a radio in the United States say?',
        predict: { label: 'Temperature', unit: '°F', tol: 0.01 }, measure: S => S.p.air * 1.8 + 32,
        working: '28 × 1.8 = 50.4, and 50.4 + 32 = <b>82.4 °F</b>.' },
      { source: 'CAST pattern · reading a graph', params: preset({}),
        q: 'The air is at 25 °C and the black bulb hangs in full sunshine. Let the lab run until the curve is flat. How many degrees above the air does it settle?',
        predict: { label: 'Reading minus air', unit: '°C', tol: 0.08 }, measure: S => bulbState(tempP(S.p)).over,
        working: 'The curve flattens at 32.9 °C, and 32.9 − 25 = <b>7.9 °C</b>. The air is still at 25 °C.' },
      { source: 'CAST pattern · rates', params: preset({ setup: 'barometer', job: 'hill', H: 250 }),
        q: 'Near the sea the needle falls about 12 hPa for every 100 m you climb. The hut is pulled up 250 m. How far does the needle fall?',
        predict: { label: 'Fall of the needle', unit: 'hPa', tol: 0.05 }, measure: S => LOW.P0 - stationP(LOW.P0, S.p.H, 15),
        working: '250 ÷ 100 = 2.5, and 12 × 2.5 = <b>30 hPa</b>.' },
      { source: 'CAST pattern · percentages', params: preset({ setup: 'humidity' }),
        q: 'At 25 °C a cubic metre of air can hold 23 g of water vapour. The air in this room has 11.5 g in each cubic metre. What is its humidity?',
        predict: { label: 'Humidity', unit: '%', tol: 0.02 }, measure: S => 100 * vapOf(S.p.room, S.p.rh) / satOf(S.p.room),
        working: '11.5 ÷ 23 = 0.50 = <b>50 %</b>.' },
      { source: 'CAST pattern · area and volume', params: preset({ setup: 'precipitation', fall: 25 }),
        q: '1 mm of rain on 1 m² of roof is 1 litre of water. 25 mm falls on a roof of 200 m². How many litres run off it?',
        predict: { label: 'Water from the roof', unit: 'L', tol: 0.01 }, measure: S => S.p.fall * 200,
        working: '25 × 200 = <b>5,000 L</b>. That is 5 tonnes of water.' },
      { source: 'NWS rain gauge · ratios', params: preset({ setup: 'precipitation', shape: 'funnel', w: 20, h: 0.7, fall: 20 }),
        q: 'The tube has a tenth of the area of the funnel’s mouth. After a shower the water in it stands 200 mm deep. How much rain fell?',
        predict: { label: 'Rain', unit: 'mm', tol: 0.02 }, measure: S => caught(rainP(S.p), 1).B / 10,
        working: '200 ÷ 10 = <b>20 mm</b>. The tube makes a thin layer of rain easy to read.' },
      { source: 'CAST pattern · speed', params: preset({ setup: 'wind', u: 8, spot: 270 }),
        q: 'The wind blows at 8 m/s. The balloon must cover 100 m to reach the hoop. How many seconds does it take?',
        predict: { label: 'Time to the hoop', unit: 's', tol: 0.02 }, measure: S => RING.R / S.p.u,
        working: '100 ÷ 8 = <b>12.5 s</b>.' },
      { source: 'CAST pattern · rate of change', params: preset({ setup: 'station', day: 'A', visit: 7 }),
        q: 'On day 2 the air was at 22 °C at 1 pm and at 10 °C at 7 pm. How fast did it cool? Give the change for each hour, with its sign.',
        predict: { label: 'Change each hour', unit: '°C', tol: 0.04 }, measure: () => (weatherDay('A', 43).T - weatherDay('A', 37).T) / 6,
        working: '10 − 22 = −12 °C in 6 h, and −12 ÷ 6 = <b>−2.0 °C each hour</b>. No May afternoon cools so fast without new air.' }
    ],

    walkthrough: [
      { title: 'The porch and the radio', ask: 'A thermometer hangs in the Sun. The radio says 25 °C. Will this one agree? And if it reads more, is the air hotter out there?', reveal: 'It reads almost 33 °C, but the thin wire beside it says that the air is still at about 25. Sunlight heated the bulb. The air on the lawn and in the shade is nearly the same.', params: preset({}) },
      { title: 'A fan in the shade', ask: 'The fan blows air of 25 °C at a thermometer in the shade. Will the reading fall?', reveal: 'No. Moving air is not colder air. A wind feels cool to you because your skin is damp, and warmer than the air. The thermometer is neither.', params: preset({ place: 'shade', wind: 8 }) },
      { title: 'A storm in the needle', ask: 'A low will pass 100 km from the hut. Will the needle move before the rain comes, with it, or after it?', reveal: 'Before. It was falling for hours before the first rain. That is why people have hung barometers on their walls for 300 years.', params: preset({ setup: 'barometer' }) },
      { title: 'Two reasons to fall', ask: 'Now nothing happens in the sky, but the hut climbs 300 m. How could you tell this trace from the storm’s?', reveal: 'The storm’s trace climbs back when the low has gone. The hill’s stays down for as long as you stay up. Weather stations correct for their height, so that they can be compared.', params: preset({ setup: 'barometer', job: 'hill' }) },
      { title: 'Where does the water come from?', ask: 'Watch the steel, and the particles beside it in the magnifier. What must happen before the can fogs?', reveal: 'The steel must be colder than the dew point, 13.9 °C here. Then more vapour particles stick to it than leave. All that water was in the room’s air.', params: preset({ setup: 'humidity' }) },
      { title: 'The wet sock', ask: 'Both thermometers are whirled through the same air. Will the wet one end up colder, warmer, or the same?', reveal: 'Colder. The fastest water particles escape from the sock and take energy with them. In damp air fewer can escape, so the gap is small. The gap tells you how damp the air is.', params: preset({ setup: 'humidity', tool: 'whirl' }) },
      { title: 'A bigger bucket', ask: 'B is twice as wide as A, so its mouth has four times the area. Will the water in it stand twice as deep, four times, or just as deep?', reveal: 'Just as deep. It collects four times the water, and has four times the floor to cover. So any straight vessel will do as a rain gauge.', params: preset({ setup: 'precipitation' }) },
      { title: 'Through the hoop', live: true, ask: 'A north wind is blowing. Drag the launch place round the ring, until your balloon goes through the hoop.', reveal: 'You had to stand to the north of the hoop. A north wind comes <b>from</b> the north.', params: preset({ setup: 'wind', from: 0, spot: 180 }) },
      { title: 'When did it change?', ask: 'Look at the paper on the wall. All five pens changed course at one time. Plant the flag there. What came through at that hour?', reveal: 'New, colder air came in at 3 pm. The needle turned upward, the wind swung a quarter turn, from south-south-west to west-north-west, and the temperature dropped. That is a front, and the next lab is about it.', params: preset({ setup: 'station', day: 'A', visit: 6 }) }
    ],

    quiz: [
      { q: 'Why is a weather thermometer kept in a white box with slats?', options: ['to keep it dry', 'to warm it faster', 'so that sunlight cannot heat it, but air can reach it', 'to measure the ground'], answer: 2, why: 'A thermometer in the Sun shows its own temperature, not that of the air.' },
      { q: 'A barometer has been falling all day. This means that', options: ['cloud and rain may be on the way', 'clear weather is certain', 'the barometer is broken', 'the air is getting hotter'], answer: 0, why: 'Less air is above it. Often a low is coming, and lows bring cloud and rain.' },
      { q: 'Two straight jars stand in the same shower, one twice as wide as the other. The water in the wide one is', options: ['twice as deep', 'half as deep', 'four times as deep', 'just as deep'], answer: 3, why: 'It collects more, but has just as much more floor to cover.' },
      { q: 'A south wind carries a balloon toward the', options: ['south', 'north', 'east', 'west'], answer: 1, why: 'A wind is named for where it comes from.' },
      { q: 'A cold can fogs over in a warm kitchen. The water came from', options: ['inside the can', 'the metal', 'vapour in the kitchen’s air', 'the fridge'], answer: 2, why: 'The steel was colder than the dew point of the air, so vapour settled on it as water.' },
      { q: 'Which pair best shows that new air has arrived?', options: ['the date and the hour', 'the wind turns and the temperature drops', 'two thermometers side by side', 'the rain gauge and the clock'], answer: 1, why: 'When both change together, one body of air has taken the place of another.' }
    ],

    notes: '<p><b>Temperature</b> is measured in the shade, in moving air, 1.25 to 2 m above the ground. In the Sun a thermometer shows how hot it is itself.</p>' +
      '<p><b>Air pressure</b> is the push of all the air above. A barometer measures it in hPa. Watch how it changes: falling often means that rain is coming, and climbing means that the sky is clearing. It also falls when you go uphill.</p>' +
      '<p><b>Dew point</b> is the temperature at which water starts to come out of the air. A high dew point means damp air. A cold can, or a wet and a dry thermometer, will find it.</p>' +
      '<p><b>Precipitation</b> (rain, snow, sleet and hail) is measured as a depth, in millimetres or inches. Any straight vessel gives the same depth, if the wind does not blow the rain past it.</p>' +
      '<p><b>Wind</b> has a speed and a direction. It is named for where it comes from, and a vane points there.</p>' +
      '<p><b>Together.</b> A forecast reads all the instruments at once. When the needle, the wind and the temperature change at the same hour, new air has arrived.</p>' +
      '<div class="pyq"><em>Misconception to catch</em> “A thermometer in the Sun tells you how hot the air is.” It tells you how hot the thermometer is.</div>'
  });

  L.models = L.models || {};
  L.models['g6d-weather-station'] = { es, dewOf, rhOf, vapOf, satOf, dewAt, BULB, BULBS, bulbState, bulbStart, bulbStep, flows, around, wireOver, tempAnswer, tempDone, stationP, storm, trend3, swell, needle, wetBulb, wordOf, baroAnswer, baroMove, TIN, canStart, canDrop, canStep, canHeat, canDew, fogOf, wetH, canAnswer, canDone, psyA, slingU, wetAim, wetTau, wetStart, wetStep, wetAnswer, wetDone, dewFrom,
    catchOf, rimWind, catchB, caught, rainAnswer, dropSpeed, dropPath, cupRate, beaufort, pointOf, goesTo, vaneStart, vaneStep, balloonPath, hoopOf, windAnswer, weatherDay, answerOf, cluesOf, callFrom, OPEN, VISITS, DAYS, setup, step, onDrag, measured, sayCount, countSay, preset, PREDICT, HILL, TRACK };
})(window.InsightLab);
