/* ============================================================
   GRADE 6 · UNIT D · WATER, ATMOSPHERE AND WEATHER
   6D-2  The Atmosphere Column
   (D2.1 Composition of the atmosphere; D2.2 Layers of the atmosphere;
    D2.3 Air pressure; D2.4 Pressure, temperature and density together;
    D2.5 Why warm air rises)

     composition — a jar of air upside down in water: damp iron wool takes
                   the oxygen, soda lime the carbon dioxide, a candle some
                   of each. A hundred of its molecules are drawn and counted.
     layers      — a probe carried from the ground to 120 km through the 1976
                   standard atmosphere. The sky is computed from Rayleigh
                   scattering round a curved Earth; the graph holds only the
                   heights the student has measured.
     pressure    — a flask of air on a balance and a tin can on one vacuum
                   pump, and Torricelli's tube, at any height above the sea.
     ptrho       — air sealed under a weighted piston in a bath: PV = nRT,
                   with its particles hitting the piston.
     rise        — a hot-air balloon to fly: buoyancy, weight, drag, and the
                   heat balance of the air inside.
   Registration and every model load without a page (the tests run them in a
   bare VM); only the drawing uses window.GL3, A3 (a3-g6d.js) and KITMS.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
  const kit = () => window.KITMS;

  const R = 8.314462, M_AIR = 0.0289644, G0 = 9.80665, RD = R / M_AIR;          // RD = 287.05 J/(kg·K)
  const es = Tc => 611.21 * Math.exp((18.678 - Tc / 234.5) * (Tc / (257.14 + Tc)));

  /* ============================================================
     COMPOSITION — dry air by volume (NOAA, CRC Handbook); CO₂ is the student's
     ============================================================ */
  const GASES = [
    { k: 'N2', name: 'nitrogen', f: 0.78084, M: 28.013, col: '#7FA8E8' },
    { k: 'O2', name: 'oxygen', f: 0.20946, M: 31.999, col: '#FF8A7A' },
    { k: 'Ar', name: 'argon', f: 0.00934, M: 39.948, col: '#C9A0F0' },
    { k: 'CO2', name: 'carbon dioxide', f: 0.00042, M: 44.01, col: '#B8C0A0' },
    { k: 'Ne', name: 'neon', f: 18.18e-6, M: 20.18, col: '#FFB060' },
    { k: 'He', name: 'helium', f: 5.24e-6, M: 4.003, col: '#F0E080' },
    { k: 'CH4', name: 'methane', f: 1.9e-6, M: 16.04, col: '#90D090' }
  ];
  /* air of a given CO₂ and humidity: mole fractions, molar mass, density */
  function airOf(p) {
    const co2 = p.co2 * 1e-6, dryOther = 1 - 0.00042;               // CO₂ takes its share from nitrogen
    const x = {}; GASES.forEach(g => { x[g.k] = g.f; });
    x.CO2 = co2; x.N2 = 1 - GASES.reduce((t, g) => t + (g.k === 'N2' ? 0 : x[g.k]), 0);      // nitrogen is what is left when the rest are counted
    const P = p.press * 100, e = clamp(p.hum / 100, 0, 1) * es(p.T), w = e / P;     // water vapour's share
    const out = {}; let M = 0;
    Object.keys(x).forEach(k => { out[k] = x[k] * (1 - w); M += out[k] * GASES.find(g => g.k === k).M; });
    out.H2O = w; M += w * 18.015;
    void dryOther;
    return { x: out, M, rho: P * M / 1000 / (R * (p.T + 273.15)) };
  }
  /* a jar of 100 mL of air stands upside down in water. The air over the water is always damp, so the water vapour's share
     stays what the temperature allows, and the jar shrinks by exactly the share of the dry air that is taken out. */
  const ABS = {
    iron: { name: 'damp iron wool', gas: 'O2', tau: 7200 },      // washed in vinegar: most of the oxygen has rusted it in a few hours
    soda: { name: 'soda lime', gas: 'CO2', tau: 300 },                // the granules anaesthetists use to take out carbon dioxide
    candle: { name: 'a burning candle', gas: 'O2', tau: 6 }
  };
  /* a candle under the cylinder (Birk & Lawson 1999; Vitz 2000): it goes out with about 15.5 % oxygen left. Paraffin
     (C₂₅H₅₂) makes 25 CO₂ for every 38 O₂ it burns, so the gas hardly shrinks; the water climbs because the air it
     heated by ~40 K bubbled out as the cylinder went over, and shrinks back as the rest cools */
  const CANDLE = { out: 0.155, burn: 25, dT: 40, cool: 60, co2PerO2: 25 / 38 };
  function candleState(p, t) {
    const A = airOf({ co2: p.co2, hum: p.hum, T: p.T, press: 1013.25 }), O20 = A.x.O2, used = Math.max(0, O20 - CANDLE.out) * Math.min(1, t / CANDLE.burn);
    const T0 = p.T + 273.15, b = (1 - T0 / (T0 + CANDLE.dT)) * Math.min(1, t / CANDLE.burn);      // the share that has bubbled out, hot
    const dT = t < CANDLE.burn ? CANDLE.dT * t / CANDLE.burn : CANDLE.dT * Math.exp(-(t - CANDLE.burn) / CANDLE.cool);
    const n = (1 - b) * (1 - used + used * CANDLE.co2PerO2);                            // moles left, per mole trapped at the start
    const V = n * (T0 + dT) / T0;
    const x = {}; Object.keys(A.x).forEach(k => { x[k] = A.x[k]; }); x.O2 = O20 - used; x.CO2 = A.x.CO2 + used * CANDLE.co2PerO2;
    const tot = Object.keys(x).reduce((s2, k) => s2 + x[k], 0); Object.keys(x).forEach(k => { x[k] /= tot; });
    return { rise: Math.max(0, 1 - V), n, x, burning: t < CANDLE.burn };
  }
  const air0 = p => airOf({ co2: p.co2, hum: 100, T: p.T, press: 1013.25 });
  const tauOf = p => ABS[p.absorber].tau * Math.pow(2, -(p.T - 20) / 10);                  // twice as fast for each 10 °C
  const jarEnd = p => p.absorber === 'candle' ? 300 : 5 * tauOf(p), jarRate = (p, t) => p.absorber === 'candle' ? (t < 30 ? 5 : 14) : jarEnd(p) / 18;      // s of the jar's time, and how fast it runs
  /* the jar t seconds after it was set over the water: rise (share of its 100 mL), n (gas left, as a share), x (what is in it) */
  function jarOf(p, t) {
    if (p.absorber === 'candle') { const c = candleState({ co2: p.co2, hum: 100, T: p.T }, t); return { rise: c.rise, n: c.n, x: c.x, burning: c.burning }; }
    const A = air0(p), g = ABS[p.absorber].gas, dry = 1 - A.x.H2O, took = A.x[g] * (1 - Math.exp(-t / tauOf(p))), n = (dry - took) / dry, x = {};       // vapour refills to its share
    Object.keys(A.x).forEach(k => { x[k] = k === 'H2O' ? A.x.H2O : (A.x[k] - (k === g ? took : 0)) / n; }); return { rise: 1 - n, n, x, burning: false };
  }
  /* N molecules shared out as the air is: whole ones, by largest remainder */
  function countsOf(x, N) { const ks = Object.keys(x), raw = ks.map(k => x[k] * N), c = raw.map(Math.floor); let left = Math.round(N) - c.reduce((a, b) => a + b, 0); raw.map((v, i) => [v - c[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { c[i]++; left--; } }); const o = {}; ks.forEach((k, i) => { o[k] = c[i]; }); return o; }
  /* what is counted on the stage: 100 molecules of dry air as the jar was closed, and the water vapour among them besides */
  function moleculesOf(p, t) { const A = air0(p), J = jarOf(p, t), w0 = A.x.H2O, dry = {}; let d = 0; Object.keys(J.x).forEach(k => { if (k !== 'H2O') d += J.x[k]; }); Object.keys(J.x).forEach(k => { if (k !== 'H2O') dry[k] = J.x[k] / d; }); const c = countsOf(dry, 100 * J.n * d / (1 - w0)); c.H2O = Math.round(100 * J.x.H2O * J.n / (1 - w0)); return c; }
  const co2Left = (p, t) => { const J = jarOf(p, t); return 1e6 * J.x.CO2 * J.n / (1 - air0(p).x.H2O); };      // parts in a million of the dry air the jar began with
  const CO2_RECORD = [[-20000, 190], [-10000, 260], [1000, 279], [1750, 278], [1850, 285], [1900, 296], [1950, 311], [1959, 315.98], [1970, 325.7], [1980, 338.8], [1990, 354.4], [2000, 369.7], [2010, 389.9], [2020, 414.2], [2023, 421.1]];

  /* ============================================================
     LAYERS — the U.S. Standard Atmosphere (1976), extended by latitude, ozone and the Sun
     ============================================================ */
  const STD = [[0, -6.5], [11, 0], [20, 1.0], [32, 2.8], [47, 0], [51, -2.8], [71, -2.0], [84.852, 0]];   // km, K/km
  /* the profile: a tropopause and surface for the latitude; the stratosphere's warming scaled by the ozone; a thermosphere
     that climbs from the mesopause, faster under a stormy Sun */
  const LAT = { tropics: { T0: 299.7, zt: 17, name: 'the tropics' }, mid: { T0: 288.15, zt: 11, name: 'mid-latitudes' }, polar: { T0: 265, zt: 8, name: 'the polar regions' } };
  /* the Sun's sunburning rays (305 nm) that reach the ground, in times today's: Beer's law with 300 Dobson units today and 1.6 of optical depth */
  const uvOf = p => Math.exp(1.6 * (1 - p.ozone / 100)), SPOTS = { quiet: 5, average: 80, active: 180 };
  const SUNA = { quiet: 10, average: 12, active: 14.5 };
  function profile(p) {
    const L0 = LAT[p.lat], T0 = L0.T0 + (p.dTs || 0), zt = L0.zt, oz = p.ozone / 100;
    const Ttrop = T0 - 6.5 * zt;
    const pts = [];
    /* above the tropopause the standard's shape, stretched so the stratopause stays at 47 km; everything it adds to the
       tropopause's temperature is the ozone's heating (and the cooling that follows it), so it scales with the ozone */
    const Tsp = Ttrop + oz * (270.65 - Ttrop);                         // the stratopause: as warm as the ozone makes it
    const mid = z => z <= 51 ? Ttrop + (Tsp - Ttrop) * (stdT(z < 47 ? 11 + (z - zt) * 36 / (47 - zt) : z) - 216.65) / 54 : Tsp + oz * (stdT(z) - 270.65);
    /* above 86 km the 1976 standard's own curve: level to 91 km, an ellipse to 240 K at 110, then 12 K a kilometre (more under a
       stormy Sun, less under a quiet one: an estimate). A mesopause made warmer or colder by the ozone joins it by 110 km */
    const Tm = mid(84.852), off = Tm - 186.87, rise = SUNA[p.sun];
    const T = z => {
      if (z <= zt) return T0 - 6.5 * z;
      if (z <= 84.852) return mid(z);
      if (z <= 91) return Tm;
      if (z <= 110) { const u = (z - 91) / 19; return 263.1905 - 76.3232 * Math.sqrt(Math.max(0, 1 - Math.pow((z - 91) / 19.9429, 2))) + off * (1 - u * u); }
      return 240 + rise * (z - 110);
    };
    return { T, T0, zt, Ttrop };
  }
  function stdT(z) {                                                // the 1976 standard, K, geopotential km, to 84.852 km
    let T = 288.15;
    for (let i = 0; i < STD.length - 1; i++) {
      const [z0, lr] = STD[i], z1 = STD[i + 1][0];
      if (z <= z1) return T + lr * (z - z0);
      T += lr * (z1 - z0);
    }
    return T;
  }
  /* hydrostatic pressure: dP/dz = −Pg/(R_d T), integrated in 50 m steps */
  const PCACHE = {};
  function column(p) {
    const key = [p.lat, p.dTs, p.ozone, p.sun, p.P0].join('|');
    if (PCACHE[key]) return PCACHE[key];
    const pr = profile(p), dz = 0.05, n = Math.round(120 / dz) + 1, Tz = new Float64Array(n), Pz = new Float64Array(n);
    let P = (p.P0 || 1013.25) * 100;
    for (let i = 0; i < n; i++) {
      const z = i * dz; Tz[i] = pr.T(z); Pz[i] = P;
      const Tm = (pr.T(z) + pr.T(z + dz)) / 2;                      // heights are geopotential km, as the standard's are: g stays g₀
      // above 85 km: the scale goes over from geopotential to true height, gravity is a little weaker, and the gas gets lighter as oxygen molecules are split
      const up = z < 84.852 ? 1 : (z < 91 ? 5 / 6.148 : 1) * Math.pow(6371 / (6371 + z), 2) * (z < 91 ? 28.95 : z < 100 ? 28.95 - 0.061 * (z - 91) : 28.40 - 0.110 * (z - 100)) / 28.964;
      P *= Math.exp(-G0 * up * dz * 1000 / (RD * Tm));
    }
    const out = { Tz, Pz, dz, n, at: z => { const f = clamp(z / dz, 0, n - 1.001), i = Math.floor(f), u = f - i; return { T: Tz[i] * (1 - u) + Tz[i + 1] * u, P: Pz[i] * Math.pow(Pz[i + 1] / Pz[i], u) }; }, pr };
    const keys = Object.keys(PCACHE); if (keys.length > 40) delete PCACHE[keys[0]];
    return (PCACHE[key] = out);
  }
  /* a weather balloon let go with a radius of 0.9 m: its gas swells as the air round it thins, until the rubber bursts at about 33 km */
  const BURST = 33, wxRadius = (C, z) => 0.9 * Math.cbrt(C.at(0).P / C.at(z).P * C.at(z).T / C.at(0).T);
  /* the layers' boundaries, found from the profile itself: where the temperature turns */
  /* a "-pause" is where cooling with height stops (tropopause, mesopause) or warming stops (stratopause) */
  function boundaries(C) {
    if (C.turns) return C.turns; const T = C.Tz, dz = C.dz, n = C.n, at = z => Math.round(z / dz), out = [];
    let a = 1; while (a < n && (T[a] - T[a - 1]) / dz < -0.5) a++; a--; out.push({ z: a * dz, T: T[a], kind: 'cold' });                       // the cooling from the ground stops
    let top = a; for (let i = a; i < at(75); i++) if (T[i] > T[top] + 1e-6) top = i;                                                         // the warmest air in the middle, if ozone warms it by 3 °C or more
    if (T[top] - T[a] > 3) { out.push({ z: top * dz, T: T[top], kind: 'warm' }); let lo = 1e9; for (let i = at(75); i < n; i++) lo = Math.min(lo, T[i]); let m = at(75); while (T[m] > lo + 0.09) m++; out.push({ z: m * dz, T: T[m], kind: 'cold' }); }
    else { let m = at(80); const T0 = T[at(84)]; while (m < n && T[m] < T0 + 0.5) m++; out.push({ z: m * dz, T: T[m], kind: 'cold' }); }            // no ozone: one long even middle, then the warming at the top
    return (C.turns = out);
  }
  /* the layers' names, from the ground up, and which one a height is in */
  const FOUR = ['troposphere', 'stratosphere', 'mesosphere', 'thermosphere'], THREE = ['troposphere', 'long, even middle (too little ozone to warm it)', 'thermosphere'];
  const namesOf = C => boundaries(C).length >= 3 ? FOUR : THREE, layerAt = (C, z) => boundaries(C).filter(b => z > b.z).length;

  /* ============================================================
     PRESSURE — a barometer and a flask of air
     ============================================================ */
  const FLUIDS = { mercury: { name: 'mercury', rho: 13595.1, vap: () => 0.17, col: '#C8CCD2' }, water: { name: 'water', rho: 998.2, vap: Tc => es(Tc), col: '#8FC8EA' }, wine: { name: 'red wine', rho: 990, vap: Tc => es(Tc) * 1.15, col: '#8A1E3A' } };
  function stdP(zKm) { return column({ lat: 'mid', dTs: 0, ozone: 100, sun: 'average', P0: 1013.25 }).at(zKm).P; }
  function baroOf(p) {
    const P = stdP(p.alt / 1000) * (1 + p.wx / 1013.25), F = FLUIDS[p.fluid];
    const h = (P - F.vap(20)) / (F.rho * G0);                       // the column the air holds up, above the vapour that fills the "vacuum"
    const Tair = 288.15 - 6.5 * p.alt / 1000, rho = P / (RD * Tair);
    return { P, h, len: h / Math.cos(p.tilt * Math.PI / 180), rho, Tair, hand: P * 0.015 };
  }
  /* the pump has taken `out` (0…1) of the air from the flask on the balance and from the tin can beside it */
  /* an open flask is held up by just as much air as it holds, so the balance reads the glass alone at every height; pumping takes the reading below that */
  const FLASK = { empty: v => 412.6 * Math.pow(v / 1000, 2 / 3) };                                 // g: the glass itself, for v mL
  function flaskOf(p, out) { const B = baroOf(p), left = 1 - out; return { mAir: B.rho * p.flask / 1000, mNow: B.rho * p.flask / 1000 * left, rho: B.rho, P: B.P, inside: B.P * left }; }   // grams: kg/m³ × litres
  /* a four-litre oil tin, 16 × 10.5 × 24 cm of thin sheet: its flat sides give way when the air outside pushes about 40 kPa harder than the air inside */
  const CAN = { w: 0.16, d: 0.105, h: 0.24, Pc: 40000 };
  function canOf(p, out) { const P = baroOf(p).P, dP = P * out; return { dP, push: dP * CAN.w * CAN.h, crush: dP < CAN.Pc ? 0 : Math.min(1, 0.30 + 0.70 * (dP - CAN.Pc) / 60000) }; }

  /* ============================================================
     P, T AND ρ — air sealed under a heavy piston, in a bath of water
     ============================================================ */
  const SYR = { r: Math.sqrt(0.020 / Math.PI), A: 0.020, h: 0.185 };   // m: a cylinder 16 cm across: 200 cm² of piston
  /* the bath: water, or liquid nitrogen boiling at −195.8 °C. In it air at one atmosphere starts to turn liquid at 81.7 K (its dew
     point); other pressures by Clausius–Clapeyron with 205 J a gram. Liquid air weighs 870 g a litre. Taken as one substance: the
     3 K between its first and last drop is left out. How fast it cools and condenses is an estimate (12 s; 5 W for each degree) */
  const COLD = { Tb: 77.35, Ts: 81.7, L: 5940, rho: 870, tau: 12, UA: 5 }, bathK = p => p.bath === 'ln2' ? COLD.Tb : p.Tb + 273.15, satT = P => 1 / (1 / COLD.Ts - Math.log(P / 101325) * R / COLD.L);
  function syrStart(p) {
    const n = (101325 * p.v0 * 1e-6) / (R * 293.15), g = { n, liq: 0, T: 293.15, t: 0, V: 0, P: 0, on: 0 };      // sealed at 20 °C and one atmosphere, before any weight goes on
    syrEq(g, p); return g;
  }
  function syrEq(g, p) {
    const vl = (g.liq || 0) * M_AIR / COLD.rho * 1e6, gas = g.n - (g.liq || 0);
    if (p.clamp) { g.V = p.v0; g.P = gas * R * g.T / ((p.v0 - vl) * 1e-6); }                       // the piston pinned where it was sealed
    else { const on = g.on == null ? 1 : g.on; g.P = 101325 * (1 - on) + on * (p.pout * 100 + p.load * G0 / SYR.A); g.V = gas * R * g.T / g.P * 1e6 + vl; }          // free: the air inside holds up the air outside and the weights
  }
  function syrStep(g, p, dt) {
    const m = Math.max(1, Math.ceil(dt / 0.25)), h = dt / m, Tb = bathK(p), tau = p.bath === 'ln2' ? COLD.tau : 25;
    for (let k = 0; k < m; k++) {
      g.on = Math.min(1, g.on + h / 5); g.T += (Tb - g.T) * (1 - Math.exp(-h / tau)); syrEq(g, p);        // the gas comes to the bath's temperature
      const Ts = satT(g.P); if (g.liq < g.n && g.T < Ts && !p.clamp) { g.T = Ts; g.liq = Math.min(g.n, g.liq + COLD.UA * (Ts - Tb) * h / COLD.L); if (g.n - g.liq < 1e-6) g.liq = g.n; syrEq(g, p); }      // until all of it is liquid the cold goes into condensing, not cooling
      g.t += h;
    }
    return g;
  }
  /* what a litre of it weighs as the stage shows it: the gas that is left while some of it is condensing, the liquid once all of it has */
  const rhoNow = g => g.liq >= g.n ? COLD.rho : (g.n - (g.liq || 0)) * M_AIR / (g.V * 1e-6 - (g.liq || 0) * M_AIR / COLD.rho);
  const syrRho = g => g.n * M_AIR / (g.V * 1e-6);                  // kg/m³

  /* ============================================================
     RISE — a hot-air balloon
     ============================================================ */
  const ENV = { cd: 0.5, U: 5.5, cp: 1005, tMax: 120 };              // drag; envelope heat loss W/(m²·K); fabric limit °C
  function atmT(p, z) { return p.Tg + 273.15 - 6.5 * z / 1000; }    // the day's air: its ground temperature, the standard lapse
  function atmP(p, z) { const T0 = p.Tg + 273.15; return 101325 * Math.pow(1 - 0.0065 * z / T0, G0 / (RD * 0.0065)); }
  const atmRho = (p, z) => atmP(p, z) / (RD * atmT(p, z));
  function balloonDims(V) { const r = Math.cbrt(3 * V / (4 * Math.PI)) * 1.05; return { r, A: 4.2 * r * r * Math.PI, front: Math.PI * r * r }; }
  const COOL = 20;                                                // °C above the day: how warm the air inside is when the burner is lit
  function balStart(p) { return { z: 0, v: 0, Tin: p.Tg + COOL + 273.15, t: 0, fuel: 0, ground: true, vent: false }; }
  function balRates(B, p) {
    const z = B.z, To = atmT(p, z), Po = atmP(p, z), ro = Po / (RD * To), ri = Po / (RD * B.Tin);
    const D = balloonDims(p.vol), lift = p.vol * (ro - ri) * G0, W = p.mass * G0;
    return { To, Po, ro, ri, lift, W, net: lift - W, D };
  }
  function balStep(B, p, dt) {
    const n = Math.max(1, Math.ceil(dt / 0.2)), h = dt / n;
    for (let k = 0; k < n; k++) {
      const Rt = balRates(B, p), D = Rt.D;
      // the air inside: the burner heats it, the envelope loses heat through its fabric
      const mIn = p.vol * Rt.ri, Q = p.burner * 1000 - ENV.U * D.A * (B.Tin - Rt.To);
      B.Tin += Q * h / (mIn * ENV.cp);
      if (B.Tin < Rt.To) B.Tin = Rt.To;
      B.vent = B.Tin - 273.15 >= ENV.tMax; if (B.vent) B.Tin = ENV.tMax + 273.15;        // the fabric's limit: the vent at the top lets the extra heat go
      B.fuel += p.burner * 1000 * h / 46.4e6;      // kg of propane, 46.4 MJ each
      // the whole balloon: buoyancy − weight − drag; it carries its own air and a share of the air it pushes aside
      const mTot = p.mass + mIn + 0.5 * p.vol * Rt.ro, drag = 0.5 * Rt.ro * ENV.cd * D.front * B.v * Math.abs(B.v);
      let a = (Rt.net - drag) / mTot;
      if (B.z <= 0 && a < 0 && B.v <= 0) { a = 0; B.v = 0; B.ground = true; } else B.ground = false;
      B.v += a * h; B.z = Math.max(0, B.z + B.v * h);
      B.t += h;
    }
    return B;
  }
  /* the flight with the burner left alone: when it leaves the ground (null if it never does) */
  function liftOff(p) { const B = balStart(p); while (B.t < 1800) { balStep(B, p, 2); if (B.z > 1) return B.t; } return null; }
  /* the inside temperature for lift to just equal weight, at height z (the float condition) */
  function tempToFloat(p, z) { const ro = atmRho(p, z), need = ro - p.mass / p.vol; return need > 0 ? atmP(p, z) / (RD * need) - 273.15 : Infinity; }
  function floatHeight(p, TinC) {                                   // where lift = weight for a fixed inside temperature (bisection)
    const f = z => p.vol * (atmRho(p, z) - atmP(p, z) / (RD * (TinC + 273.15))) - p.mass;
    if (f(0) <= 0) return 0;
    let lo = 0, hi = 12000; if (f(hi) > 0) return hi;
    for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; }
    return lo;
  }

  /* ============================================================
     THE LAB — set-ups, the clock
     ============================================================ */
  const SETUPS = [
    { value: 'composition', label: 'A jar of air: what is in it?', teaches: ['D2.1'] },
    { value: 'layers', label: 'Ride a probe to the edge of space', teaches: ['D2.2'] },
    { value: 'pressure', label: 'Does air weigh and push?', teaches: ['D2.3'] },
    { value: 'ptrho', label: 'Heat it, squeeze it: air under a piston', teaches: ['D2.4'] },
    { value: 'rise', label: 'Fly a hot-air balloon', teaches: ['D2.5'] }
  ];
  const BASE = {
    setup: 'composition', absorber: 'iron', mark: 50, co2: 420, T: 20,
    probe: 0, lat: 'mid', ozone: 100, sun: 'average',
    pump: 95, flask: 5000, alt: 0, wx: 0, tilt: 0,
    Tb: 80, load: 0, v0: 2000, clamp: false, bath: 'water', pout: 1013,
    burner: 1000, mass: 600, vol: 2800, Tg: 15
  };
  const preset = o => Object.assign({}, BASE, o), colOf = p => column({ lat: p.lat, dTs: 0, ozone: p.ozone, sun: p.sun, P0: 1013.25 }), baroP = p => Object.assign({ fluid: 'mercury' }, p);
  const nowP = S => baroP(Object.assign({}, S.p, { alt: S.at, tilt: S.tl }));          // where the table is, and how the tube leans, at this moment
  const markOf = S => S.go ? S.mk : S.p.mark;           // the mark is set while the lab waits; it is locked when the jar is closed
  const Q0 = S => S.q || S.p, kindOf = S => { const q = Q0(S); return S.kind || (q.pump > 0 && q.alt > 3000 ? 'can' : q.pump > 0 ? 'weigh' : q.alt > 0 ? 'carry' : q.tilt > 0 ? 'tilt' : 'weigh'); };      // the experiment as it was when the student pressed Play: the question is about that one
  const TOPZ = 120, CLIMB = 5, BAND = [400, 600], HOLD = 60;       // km; km in a second; m; s
  function setup(S) {
    const p = S.p, first = !S.cam || S.camFor !== p.setup;
    if (first) { const H = { composition: [-1.57, 0.16], layers: [-1.57, 0.05], pressure: [-1.57, 0.14], ptrho: [-1.57, 0.16], rise: [-1.57, 0.04] }[p.setup]; S.cam = Camera({ theta: H[0], phi: H[1], dist: 1, target: [0, 0, 0.1], fov: 0.72 }); const far = p.setup === 'rise' || p.setup === 'layers'; S.cam.minDist = far ? 2 : 0.35; S.cam.maxDist = far ? 14 : 4; }
    if (p.setup !== 'layers' || S.camFor !== 'layers' || S.airKey !== [p.lat, p.ozone, p.sun].join() || !S.t) { S.log = {}; S.top = 0; S.z = 0; S.airKey = [p.lat, p.ozone, p.sun].join(); }      // new air: the old readings do not belong on its graph
    S.camFor = p.setup; S.ta = 0; S.tj = 0; S.hist = []; S.fin = null; S.q = null; S.go = false; S.tset = null; S.grip = false; S.mk0 = p.mark;
    if (p.setup === 'layers') { S.rode0 = !!S.rode; S.C = colOf(p); note(S); }
    if (p.setup === 'pressure') { S.out = 0; S.seen = S.seenKey === p.wx && S.t ? S.seen : {}; S.seenKey = p.wx; S.crushed = null; S.bent = 0; S.at = 0; S.tl = 0; S.used = false; }
    if (p.setup === 'ptrho') { S.g = syrStart(p); S.hist = [[0, S.g.T - 273.15, S.g.V, S.g.P / 100, rhoNow(S.g)]]; }
    if (p.setup === 'rise') { S.B = balStart(p); S.hist = [[0, 0, S.B.Tin - 273.15]]; S.lift = null; S.held = 0; S.best = 0; S.won = false; S.high = 0; }
  }
  const note = S => { const k = Math.round(S.z); if (Math.abs(S.z - k) < 0.3 && S.log[k] == null) { const q = S.C.at(k); S.log[k] = [q.T - 273.15, q.P / 100]; } S.top = Math.max(S.top, S.z); if (S.top >= 118 && S.p.ozone === 100) S.rode = true; };
  const RATE = { ptrho: 4, rise: 12 };                             // times faster than life
  function step(S, dt) {
    const p = S.p; if (!S.q) S.q = Object.assign({}, p); S.ta += dt;
    if (p.setup === 'composition') { if (!S.go) { S.go = true; S.mk = p.mark; } p.mark = S.mk; const e = jarEnd(p); S.tj = Math.min(e, S.tj + dt * jarRate(p, S.tj)); if (!S.hist.length || S.tj - S.hist[S.hist.length - 1][0] >= e / 150) S.hist.push([S.tj, jarOf(p, S.tj).rise * 100]); }
    else if (p.setup === 'layers') { let left = CLIMB * dt; while (left > 1e-9 && Math.abs(p.probe - S.z) > 1e-9) { const d = Math.min(left, 0.25, Math.abs(p.probe - S.z)); S.z += Math.sign(p.probe - S.z) * d; left -= d; note(S); } }
    else if (p.setup === 'pressure') { const a0 = S.at; if (S.ta > 0.4) { S.at += clamp(p.alt - S.at, -dt * 1500, dt * 1500); S.tl += clamp(p.tilt - S.tl, -dt * 40, dt * 40); } const see = h => { S.seen[Math.round(h)] = baroOf(Object.assign(baroP(p), { alt: h })).h * 1000; }; for (let h = 0; h <= 8500; h += 500) if (h && (a0 - h) * (S.at - h) <= 0 && a0 !== S.at) see(h); if (S.at === p.alt) see(S.at); else if (S.at < 1) see(0);
      const go = p.pump / 100, d = S.at === p.alt ? go - S.out : 0, n = nowP(S); S.out += clamp(d, -dt * 0.4, dt * 0.09); const c = canOf(n, S.out); if (c.crush > 0 && S.crushed == null) S.crushed = { dP: c.dP, t: S.ta }; if (S.out > 0.004) S.used = true; S.bent = Math.max(S.bent && S.crushed ? S.bent : 0, S.crushed ? c.crush : 0); }
    else if (p.setup === 'ptrho') { syrStep(S.g, p, dt * RATE.ptrho); const h = S.hist[S.hist.length - 1]; if (S.g.t - h[0] >= 1.5 && S.g.t < 900) S.hist.push([S.g.t, S.g.T - 273.15, S.g.V, S.g.P / 100, rhoNow(S.g)]); }
    else {
      const B = S.B; if (B.t < 5400) { balStep(B, p, dt * RATE.rise); if (B.z > 1 && S.lift == null) S.lift = { t: B.t, T: B.Tin - 273.15 }; S.high = Math.max(S.high, B.z);
        const inn = B.z >= BAND[0] && B.z <= BAND[1]; S.held = inn ? S.held + dt * RATE.rise : 0; S.best = Math.max(S.best, S.held); if (S.held >= HOLD) S.won = true; if (B.t - S.hist[S.hist.length - 1][0] >= 5) S.hist.push([B.t, B.z, B.Tin - 273.15]); }
    }
    if (S.hist.length > 900) for (let i = S.hist.length - 2; i > 0; i -= 2) S.hist.splice(i, 1);
  }

  /* ---------------- words and numbers ---------------- */
  const fmtN = (v, d) => (+v).toLocaleString('en', { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 });
  const sig = (v, n) => { if (!isFinite(v)) return '∞'; if (v === 0) return '0'; const d = Math.max(0, (n || 3) - 1 - Math.floor(Math.log10(Math.abs(v)))); return fmtN(v, Math.min(d, 7)); };
  const T1 = v => (v < -0.05 ? '−' : '') + Math.abs(v).toFixed(0) + ' °C', hPa = v => (v >= 100 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : sig(v, 2)) + ' hPa';
  const since = s => s < 90 ? s.toFixed(0) + ' s' : s < 5400 ? (s / 60).toFixed(0) + ' min' : (s / 3600).toFixed(1) + ' hours';
  const BG = '#141A24', hsh = (i, k) => window.A3_6D.hash(i, k, 177);
  /* the layers a student has measured far enough to name: a boundary is found once the probe is 2 km past the turn */
  function found(S) { const b = boundaries(S.C); return b.filter(q => S.top >= q.z + 1 && q.z < TOPZ); }

  /* ============================================================
     THE STAGES — GL3 (docs/GL3_GUIDE.md), scenery and glass from a3-g6d.js
     ============================================================ */
  /* ---------- 1 · the jar ---------- */
  const JX = -0.175, JAR = { r: 0.052, h: 0.215, z0: 0.045 }, MOL = [['N2', 'nitrogen', '#3F78D8'], ['O2', 'oxygen', '#E2402F'], ['Ar', 'argon', '#A45BE0'], ['H2O', '+ water vapour', '#5FC8EA'], ['CO2', 'carbon dioxide', '#4B5058']], MSET = MOL.map(m => m[0]);
  const NAMES = { iron: 'damp iron wool', soda: 'soda lime', candle: 'a lit candle' };
  const jz = v => JAR.z0 + JAR.h * 0.93 * v;                       // the water's height in the jar when v (0…1) of its air has gone
  function drawComposition(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_6D, J = jarOf(p, S.tj), n0 = moleculesOf(p, 0), n1 = moleculesOf(p, S.tj);
    const nar = g.w < K0.NARROW, sc = G.scene(S, 'jar' + p.absorber + nar, K => {
      const T = K.T; K.lab({ w: 1.5, d: 0.62 }); const jars = [JX, 0.085].map((x, b) => {
        const tub = K.vessel([[0, 0.004], [0.098, 0.004], [0.100, 0.012], [0.100, 0.075]], { at: [x, 0, 0], t: 0.003 }); [0, 1, 2].forEach(i => { const a = i * TAU / 3 + 0.5; K.box([0.016, 0.016, JAR.z0 - 0.006], 'ceramic', { at: [x + Math.cos(a) * JAR.r, Math.sin(a) * JAR.r, JAR.z0 / 2], bevel: 0.002 }); });
        K.lathe([[JAR.r, 0], [JAR.r + 0.0022, 0], [JAR.r + 0.0022, JAR.h - 0.014], [JAR.r - 0.0005, JAR.h - 0.0065], [JAR.r - 0.006, JAR.h - 0.0012], [JAR.r - 0.014, JAR.h + 0.002], [0, JAR.h + 0.002], [0, JAR.h], [JAR.r - 0.014, JAR.h], [JAR.r - 0.0075, JAR.h - 0.0028], [JAR.r - 0.0022, JAR.h - 0.0075], [JAR.r, JAR.h - 0.014]], 'glass', { at: [x, 0, JAR.z0], order: 6, m: { opacity: 0.10 } });
        const wat = K.cyl(JAR.r - 0.0006, 1, 'liquid', { at: [x, 0, 0.012], bevel: 0, order: 3, m: { color: '#3E9FD0', opacity: 0.50, side: T.FrontSide } }), sur = K.mesh(new T.CircleGeometry(JAR.r - 0.0008, 48), 'liquid', { at: [x, 0, 0.1], order: 4, m: { color: '#BFE8F8', opacity: 0.5 } });
        A.plate(K, 0.034, JAR.h * 0.93, (c, W, H) => { c.fillStyle = 'rgba(248,250,251,.94)'; c.fillRect(0, 0, W, H); c.fillStyle = '#17212E'; c.textBaseline = 'middle'; c.textAlign = 'right'; c.font = '700 ' + W * 0.50 + 'px "IBM Plex Sans",sans-serif'; for (let v = 0; v <= 100; v += 5) { const y = H * (1 - v / 100); c.fillRect(0, clamp(y - 2, 0, H - 4), W * (v % 20 ? 0.18 : 0.30), 4); if (v % 20 === 0) c.fillText(String(v), W * 0.95, clamp(y, W * 0.22, H - W * 0.22)); } }, { at: [x + JAR.r + 0.023, -0.006, JAR.z0 + JAR.h * 0.465], rot: [Math.PI / 2, 0, 0], px: 256 }); K.keep(K.group({ at: [x, 0, JAR.z0 + JAR.h / 2] }), 2 * JAR.r, 0.02, JAR.h);
        // the hundred molecules: drawn a hundred million times too big, but the right number of each
        const sw = MOL.map((m, i) => { const r = 0.0042; const geo = i === 0 || i === 1 ? T.mergeGeometries([new T.SphereGeometry(r, 14, 10).translate(-r * 0.72, 0, 0), new T.SphereGeometry(r, 14, 10).translate(r * 0.72, 0, 0)]) : i === 2 ? new T.SphereGeometry(r * 1.05, 14, 10) : i === 3 ? A.h2o(T, r * 0.85) : T.mergeGeometries([new T.SphereGeometry(r * 0.9, 12, 8), new T.SphereGeometry(r * 0.85, 12, 8).translate(-r * 1.35, 0, 0), new T.SphereGeometry(r * 0.85, 12, 8).translate(r * 1.35, 0, 0)]); return K.swarm(100, geo, 'gloss', { cast: false, order: 2, m: i === 3 ? { color: '#FFFFFF', vertexColors: true, roughness: 0.3 } : { color: m[2], roughness: 0.25 } }); });
        return { x, b, tub, wat, sur, sw };
      });
      // what stands in jar A
      const x0 = jars[0].x; let wool = null, fl = null, fl2 = null, gl = null; if (p.absorber === 'iron') { wool = []; for (let k = 0; k < 9; k++) { const pts = []; for (let i = 0; i <= 60; i++) { const a = i * 0.9 + k, r = 0.012 + 0.026 * hsh(i + k * 61, 1); pts.push([x0 + Math.cos(a) * r, Math.sin(a) * r, JAR.z0 + JAR.h - 0.012 - 0.026 * hsh(i + k * 61, 2)]); } wool.push(K.tube(pts, 0.00055, 'iron', { steps: 420, seg: 5, m: { color: '#8A9098' } })); } }
      if (p.absorber === 'soda') { const net = K.lathe([[0, 0], [0.026, 0.004], [0.030, 0.016]], 'chrome', { at: [x0, 0, JAR.z0 + JAR.h - 0.045], m: { side: T.DoubleSide, transparent: true, opacity: 0.45 } }); [-1, 1].forEach(q => K.rod([x0 + q * 0.028, 0, JAR.z0 + JAR.h - 0.03], [x0 + q * 0.02, 0, JAR.z0 + JAR.h - 0.002], 0.0008, 'chrome')); const gr = K.swarm(90, 0.0034, 'ceramic', { seg: 8, m: { color: '#F1E9EC' } }); for (let i = 0; i < 90; i++) { const a = hsh(i, 1) * TAU, r = 0.024 * Math.sqrt(hsh(i, 2)); gr.at(i, x0 + Math.cos(a) * r, Math.sin(a) * r, JAR.z0 + JAR.h - 0.040 + 0.013 * hsh(i, 3), 0.7 + 0.6 * hsh(i, 4)); } gr.done(); void net; }
      if (p.absorber === 'candle') { K.cyl(0.0085, 0.075, 'wax', { at: [x0, 0, 0.012] }); K.cyl(0.020, 0.008, 'castIron', { at: [x0, 0, 0.004] }); K.rod([x0, 0, 0.087], [x0 + 0.0008, 0, 0.094], 0.0007, 'rubber'); const m = c => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }); fl = K.lathe([[0, 0], [0.0058, 0.004], [0.0068, 0.012], [0.0042, 0.026], [0, 0.043]], m('#FF9A28'), { at: [x0, 0, 0.092], cast: false, order: 7 }); fl2 = K.lathe([[0, 0], [0.0026, 0.003], [0.0030, 0.010], [0, 0.022]], m('#FFF3C8'), { at: [x0, 0, 0.093], cast: false, order: 8 }); gl = K.lamp('#FFB65C', 0, { at: [x0, -0.02, 0.12] }); }
      // the student's own mark, and the molecules named on a stand
      const ring = K.mesh(new T.TorusGeometry(JAR.r + 0.0042, 0.0022, 10, 60), 'gloss', { at: [x0, 0, 0.1], m: { color: '#F4F6F8' } });
      const card = nar ? K.screen(0.43, 0.088, { at: [-0.045, -0.335, 0.044], rot: [Math.PI / 2 - 0.25, 0, 0], lit: false, px: 768 }) : K.screen(0.20, 0.215, { at: [0.325, 0.03, 0.175], rot: [Math.PI / 2 - 0.10, 0, 0], lit: false, px: 768 }); K.box(nar ? [0.44, 0.006, 0.098] : [0.212, 0.006, 0.228], 'plastic', { at: nar ? [-0.045, -0.330, 0.0435] : [0.325, 0.035, 0.1745], rot: [nar ? -0.25 : -0.10, 0, 0], m: { color: '#2C3644' }, bevel: 0.002 }); if (!nar) [-1, 1].forEach(q => K.rod([0.325 + q * 0.08, 0.028, 0.10], [0.325 + q * 0.08, 0.028, 0.0], 0.0035, 'chrome'));
      const m = nar ? { show() {} } : K.meter('TIME SINCE THE START', { at: [0.325, -0.075, 0], w: 0.165, h: 0.082 }), q = new T.Quaternion(), e = new T.Euler();
      return s => {
        const Q = jarOf(s.p, s.tj), c0 = moleculesOf(s.p, 0), c1 = moleculesOf(s.p, s.tj); jars.forEach(j => {
          const v = j.b ? 0 : Q.rise, zw = jz(v), cn = j.b ? c0 : c1; j.tub.fill(0.066 - (j.b ? 0 : Q.rise * 0.012), '#3E9FD0', 0.42); j.wat.scale.z = zw - 0.012; j.sur.position.z = zw;
          const zt = JAR.z0 + JAR.h - (j.b ? 0.012 : p.absorber === 'candle' ? 0.012 : 0.05), hot = Math.sqrt((s.p.T + 273) / 293) * (Q.burning && !j.b ? 1.5 : 1); MOL.forEach((M0, k) => { const n = cn[M0[0]] || 0; for (let i = 0; i < n; i++) { const id = i + k * 100 + (j.b ? 700 : 0), w = 0.18 * hot, tri = (u) => { const f = ((u % 2) + 2) % 2; return f < 1 ? f : 2 - f; }, r = (JAR.r - 0.007) * 0.98, a = tri(hsh(id, 1) * 2 + s.ta * w * (0.5 + hsh(id, 2))) * 2 - 1, b = tri(hsh(id, 3) * 2 + s.ta * w * (0.5 + hsh(id, 4))) * 2 - 1, z = tri(hsh(id, 5) * 2 + s.ta * w * 0.6 * (0.5 + hsh(id, 6))), y = b * Math.sqrt(Math.max(0, 1 - a * a)); e.set(s.ta * (1 + hsh(id, 7)) + id, s.ta * (0.7 + hsh(id, 8)) + id, 0); q.setFromEuler(e); j.sw[k].at(i, j.x + a * r, y * r, zw + 0.008 + z * Math.max(0.004, zt - zw - 0.012), 1, q); } j.sw[k].done(n); }); });
        ring.visible = s.p.absorber !== 'candle'; ring.position.z = jz(markOf(s) / 100); if (wool) { const f = clamp(1 - Math.exp(-s.tj / tauOf(s.p)), 0, 1); wool.forEach((w, i) => { w.material.color.setRGB(0.26 + 0.24 * f * (0.7 + 0.5 * hsh(i, 9)), 0.29 - 0.17 * f, 0.33 - 0.29 * f); w.material.metalness = 1 - 0.95 * f; w.material.roughness = 0.5 + 0.45 * f; }); }
        if (fl) { const on = Q.burning ? 1 - 0.6 * Math.pow(s.tj / CANDLE.burn, 3) : 0; [fl, fl2].forEach((f, i) => { f.visible = on > 0; f.scale.set(0.8 + 0.2 * on, 0.8 + 0.2 * on, on * (1 + 0.06 * Math.sin(s.ta * (23 + 9 * i)))); }); gl.intensity = on * 0.05; }
        card.paint([c1.N2, c1.O2, c1.Ar, c1.H2O, c1.CO2, Q.x.CO2 > 1e-6, s.tj > 0].join(), (x, W, H) => { const go = s.tj > 0; x.fillStyle = '#F7F9FA'; x.fillRect(0, 0, W, H); x.fillStyle = '#17212E'; x.textBaseline = 'middle'; if (nar) { x.textAlign = 'left'; x.font = '700 ' + H * 0.21 + 'px "IBM Plex Sans",sans-serif'; x.fillText(go ? 'Of 100 molecules of dry air, still in A' : 'What each colour is', W * 0.03, H * 0.20); [[0, 'nitrogen', c1.N2], [1, 'oxygen', c1.O2], [2, 'others', c1.Ar + c1.CO2]].forEach(([k, nm, n], i) => { const X = W * (0.03 + 0.345 * i), y = H * 0.66; x.fillStyle = MOL[k][2]; (k < 2 ? [0, 1.4] : [0.7]).forEach(d => { x.beginPath(); x.arc(X + H * 0.10 * (1 + d), y, H * 0.10, 0, TAU); x.fill(); }); x.fillStyle = '#17212E'; x.font = '600 ' + H * 0.20 + 'px "IBM Plex Sans",sans-serif'; x.fillText(nm, X + H * 0.42, y - H * 0.11); x.font = '700 ' + H * 0.27 + 'px "IBM Plex Sans",sans-serif'; x.fillText(go ? String(n) : '?', X + H * 0.42, y + H * 0.15); }); return; } x.textAlign = 'left'; x.font = '700 ' + H * 0.056 + 'px "IBM Plex Sans",sans-serif'; x.fillText('100 molecules of dry air', W * 0.06, H * 0.075); x.font = '600 ' + H * 0.045 + 'px "IBM Plex Sans",sans-serif'; x.fillStyle = '#5A6675'; x.textAlign = 'right'; x.fillText('at first', W * 0.76, H * 0.165); if (go) x.fillText('now', W * 0.95, H * 0.165); MOL.forEach((M0, i) => { const y = H * (0.265 + i * 0.145); x.fillStyle = M0[2]; const r = H * 0.026, cx = W * 0.10; (i < 2 ? [-0.7, 0.7] : i === 4 ? [-1.2, 0, 1.2] : [0]).forEach(k => { x.beginPath(); x.arc(cx + k * r, y, r, 0, TAU); x.fill(); }); x.fillStyle = '#17212E'; x.textAlign = 'left'; x.font = '600 ' + H * 0.055 + 'px "IBM Plex Sans",sans-serif'; x.fillText(M0[1], W * 0.20, y); x.textAlign = 'right'; x.font = '700 ' + H * 0.072 + 'px "IBM Plex Sans",sans-serif'; x.fillText(!go ? '?' : i === 4 && !c0.CO2 ? '< 1' : String(c0[M0[0]]), W * 0.76, y); x.fillStyle = c1[M0[0]] !== c0[M0[0]] ? '#C22F22' : '#17212E'; x.fillText(!go ? '' : i === 4 && !c1.CO2 && Q.x.CO2 > 1e-6 ? '< 1' : String(c1[M0[0]]), W * 0.95, y); }); });
        m.show(s.tj < 90 ? s.tj.toFixed(0) : s.tj < 5400 ? (s.tj / 60).toFixed(0) : (s.tj / 3600).toFixed(1), s.tj < 90 ? 's' : s.tj < 5400 ? 'min' : 'h', '#8FD0FF');
      };
    }, { focus: [0.07, 0, 0.13], radius: 0.6, frame: [[-0.285, -0.10, 0.012], [0.435, 0.04, 0.268]], frameN: [[-0.275, -0.34, -0.005], [0.20, 0.04, 0.275]], view: { theta: -1.57, phi: 0.17 } });
    G.draw(g, S, sc, { bg: BG });
    const r = J.rise * 100, LB = [{ at: [JX - JAR.r * 0.6, -JAR.r * 0.8, JAR.z0 + JAR.h - 0.02], text: 'A  ' + (p.absorber === 'candle' && S.tj > 0 && !J.burning ? 'the candle is out' : NAMES[p.absorber]), side: 'l', r: 14 }, { at: [0.085, -JAR.r, JAR.z0 + JAR.h - 0.006], text: nar ? 'B  only air' : 'B  nothing but air, to compare', side: 't', r: 6 }]; if (!nar && p.absorber !== 'candle') LB.push({ at: [JX - JAR.r, -0.01, jz(markOf(S) / 100)], text: 'your mark: ' + markOf(S), side: 'l' }); if (r > 0.5 && !nar) LB.push({ at: [JX, -JAR.r, jz(J.rise) - 0.004], text: 'water up to ' + r.toFixed(1), side: 'b', r: 26, colour: '#BFE8FF' });
    G.labels(g, S, LB); if (!S.go && p.absorber !== 'candle') G.handle(g, S, [JX - JAR.r - 0.004, -0.004, jz(markOf(S) / 100)], 'mark', { r: 11 });
    const done = S.tj >= jarEnd(p) * 0.98, off = Math.abs(markOf(S) - r);
    K0.header(g, S.tj <= 0 ? 'Two jars of ordinary air, upside down in water' : p.absorber === 'candle' ? (J.burning ? 'The candle is burning in the trapped air' : 'The candle went out with ' + n1.O2 + ' of its ' + n0.O2 + ' oxygen molecules still there' + (done ? '. The water rose as the hot air cooled' : '')) : p.absorber === 'soda' ? (done ? 'Soda lime took out all the carbon dioxide, and the water rose only ' + r.toFixed(2) + ' of 100' : 'Soda lime is taking out the carbon dioxide') : done ? 'The rusting has stopped at ' + r.toFixed(1) + ' of 100: the oxygen is used up, and the nitrogen stays' : 'The wool is rusting: it takes oxygen, and water climbs into the gap, ' + r.toFixed(1) + ' so far',
      S.tj <= 0 ? 'each jar is marked in 100 equal parts · the molecules are drawn about thirty million times too large' : since(S.tj) + ' · the water has risen ' + (r < 1 ? r.toFixed(2) : r.toFixed(1)) + ' parts of 100' + (done && p.absorber === 'iron' ? ' · your mark was ' + (off < 1.5 ? 'right on it' : off.toFixed(0) + ' off') : '') + ' · molecules drawn about thirty million times too large');
  }

  /* ---------- 2 · the ride ---------- */
  /* a vertical tape that slides past an index, as on an aircraft's instruments: paint(ctx, y(value) → px, W, H) adds the marks */
  function tape(K, w, h, o) { const g = K.group(o); K.box([w + 0.03, 0.03, h + 0.03], 'plastic', { in: g, at: [0, 0.018, 0], m: { color: '#1B222C' }, bevel: 0.008 }); const s = K.screen(w, h, { in: g, rot: [Math.PI / 2, 0, 0], px: 384 }); const tri = K.extrude([[0, 0], [-0.055, 0.032], [-0.055, -0.032]], 0.006, 'glow', { in: g, at: [-w / 2 + 0.03, -0.008, 0], rot: [Math.PI / 2, 0, 0], m: { color: '#FFFFFF' }, cast: false }); void tri; g.show = (v, span, key, paint) => s.paint(v.toFixed(3) + key, (x, W, H) => { x.fillStyle = '#0B121B'; x.fillRect(0, 0, W, H); paint(x, u => H / 2 - (u - v) / span * H, W, H); }); return g; }
  const KM = 0.55;                                                // the things that pass by stand this many units apart for each kilometre
  function drawLayers(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_6D, q = S.C.at(S.z), F = found(S);
    const sc = G.scene(S, 'ride', K => {
      const T = K.T, sky = A.skyAt(K, { land: 0.72, cloud: 0.5, el: 40, az: 222 }), field = K.group();
      const land = A.land(K, { in: field, w: 16, d: 16, nx: 80, ny: 80, base: -0.4, h: (u, v) => { const r = Math.hypot(u - 0.5, v - 0.5) * 2; return -0.9 - 0.25 * A.smooth(0.5, 1, r) + 0.10 * (A.fbm(u * 7, v * 7, 3, 7) - 0.5) - 2.5 * A.smooth(-0.95, -1.5, (v - 0.5) * 16); }, tint: (u, v, z, s, n) => { const f = A.fbm(u * 26, v * 26, 3, 9), k = 0.86 + 0.28 * n, c = A.mix3([96, 122, 58], [142, 146, 84], f); return [c[0] * k, c[1] * k, c[2] * k]; }, px: 512, grain: 24 }); void land;
      const tr = []; for (let i = 0; i < 90; i++) { const a = A.hash(i, 1, 41) * TAU, r = 2.4 + 5 * A.hash(i, 2, 41), x = Math.cos(a) * r, y = Math.sin(a) * r; if (y < -1.2) continue; tr.push([x, y, -0.98, 0.85, A.hash(i, 3, 41) > 0.7 ? 0 : 1]); } A.trees(K, tr, { in: field, fine: true });
      // the probe: a foam box of instruments, a boom with a bare thermometer, an aerial
      const pr = K.group(), fb = K.group({ in: pr }); K.box([0.30, 0.20, 0.24], 'foam', { in: fb, bevel: 0.02 }); K.box([0.31, 0.205, 0.035], 'plastic', { in: fb, at: [0, 0, 0.04], m: { color: '#D8452F' }, bevel: 0.004 }); K.rod([0.14, -0.04, 0.08], [0.38, -0.10, 0.20], 0.006, 'aluminium', { in: fb }); K.sphere(0.016, 'chrome', { in: fb, at: [0.385, -0.101, 0.203] }); const bm = K.group({ in: pr }); K.rod([0.07, -0.03, 0.09], [0.27, -0.08, 0.17], 0.005, 'aluminium', { in: bm }); K.sphere(0.013, 'chrome', { in: bm, at: [0.274, -0.081, 0.172] }); K.rod([0, 0, -0.12], [0, 0, -0.34], 0.003, 'chrome', { in: pr }); K.keep(pr, 0.42, 0.3, 0.3);
      // what carries it: a balloon while there is air enough, a sounding rocket above
      const bal = K.group({ in: pr }), rb = K.sphere(1, new T.MeshPhysicalMaterial({ color: '#F3EFE6', transparent: true, opacity: 0.86, roughness: 0.35, clearcoat: 0.5, side: T.FrontSide }), { in: bal, seg: 48 }), cord = K.rod([0, 0, 0.12], [0, 0, 0.42], 0.004, 'rubber', { in: bal }); void cord; const nk = K.cyl(0.03, 0.07, 'rubber', { in: bal, at: [0, 0, 0.40], m: { color: '#E9E2D2' }, r2: 0.05 }); void nk;
      const rk = K.group({ in: pr }), white = { color: '#EEF1F4', roughness: 0.35 }, RR = 0.082; K.cyl(RR, 0.36, 'gloss', { in: rk, at: [0, 0, -0.18], m: white }); K.cyl(RR + 0.0012, 0.10, 'brass', { in: rk, at: [0, 0, -0.17], m: { color: '#D9A441', roughness: 0.30 } }); K.cyl(RR + 0.002, 0.012, 'steel', { in: rk, at: [0, 0, 0.165] }); K.box([0.05, 0.004, 0.07], 'glass', { in: rk, at: [0.02, -RR, 0.10], m: { color: '#0E1A2A', opacity: 0.9 } });
      const nose = K.group({ in: rk, at: [0, 0, 0.18] }); { const P = []; for (let i = 0; i <= 18; i++) { const u = i / 18; P.push([RR * Math.sqrt(Math.max(0, 1 - Math.pow(u, 1.75))), u * 0.46]); } K.lathe(P, 'gloss', { in: nose, m: white }); K.cyl(0.006, 0.05, 'steel', { in: nose, at: [0, 0, 0.45] }); }
      const mot = K.group({ in: rk, at: [0, 0, -0.18] }); K.cyl(RR + 0.001, 0.02, 'steel', { in: mot, at: [0, 0, -0.02] }); K.cyl(RR, 0.50, 'gloss', { in: mot, at: [0, 0, -0.52], m: white }); [0, 1].forEach(k => { for (let i = 0; i < 4; i++) if ((i + k) % 2) { const q = K.mesh(new T.CylinderGeometry(RR + 0.0014, RR + 0.0014, 0.075, 12, 1, true, i * TAU / 4, TAU / 4).rotateX(Math.PI / 2), 'gloss', { in: mot, at: [0, 0, -0.10 - 0.075 * k], m: { color: '#20262E', side: T.DoubleSide } }); void q; } }); for (let i = 0; i < 4; i++) { const f = K.group({ in: mot, at: [0, 0, -0.52] }); f.rotation.z = i * Math.PI / 2 + Math.PI / 4; K.extrude([[RR, 0.17], [RR + 0.10, 0.045], [RR + 0.10, -0.02], [RR, 0]], 0.008, 'gloss', { in: f, rot: [Math.PI / 2, 0, 0], m: { color: '#B9C2CC' } }); } K.lathe([[0.035, 0], [0.052, -0.05]], 'castIron', { in: mot, at: [0, 0, -0.52], m: { side: T.DoubleSide } }); const fla = K.puffs(26, { in: mot, at: [0, 0, -0.60], spread: 0.03, rise: -1.3, size: 0.13, life: 0.45, color: '#FFC27A', alpha: 0.85, add: true });
      // what lives at each height: a mountain, a storm, an airliner, ice clouds, shooting stars, the aurora
      const far = K.group(), peak = A.land(K, { in: far, at: [-7.0, 10, 0], w: 13, d: 9, nx: 170, ny: 118, base: -0.5, h: (u, v) => { const r = Math.hypot((u - 0.5) * 2, (v - 0.5) * 2); const X = (u - 0.5) * 2, Y = (v - 0.5) * 2, rg = A.ridge(u * 4.6 + 2.3, v * 4.6 + 7.1, 6, 17) - 0.55, pk = (x, y, w, t) => { const e = clamp(1 - Math.hypot(X - x, (Y - y) * 0.92) / w, 0, 1); return t * Math.pow(e, 1.12) * (1 + 0.75 * rg * Math.sqrt(1 - e)); }; return 8.85 * KM * Math.max(pk(0, 0, 0.98, 1), pk(0.40, 0.10, 0.52, 0.60), pk(-0.42, -0.05, 0.50, 0.66), pk(0.16, -0.34, 0.50, 0.46)) - 0.05; }, tint: (u, v, z, s, n) => { const k = 0.86 + 0.28 * n; let c = A.mix3([92, 112, 66], [122, 114, 104], A.smooth(0.6, 1.6, z)); c = A.mix3(c, [242, 246, 250], A.smooth(1.9, 3.0, z + 1.5 * (A.fbm(u * 26, v * 26, 4, 3) - 0.5)) * A.smooth(5.2, 2.2, s + 1.6 * (A.fbm(u * 60, v * 60, 3, 4) - 0.5))); c = A.mix3([84, 104, 112], c, A.smooth(0.0, 0.9, z)); return [c[0] * k, c[1] * k, c[2] * k]; }, px: 1024, grain: 16 }); { const cv = peak.map.image, x = cv.getContext('2d'); x.save(); x.globalCompositeOperation = 'destination-in'; x.translate(cv.width / 2, cv.height / 2); x.scale(cv.width / 2, cv.height / 2); const gr = x.createRadialGradient(0, 0, 0.62, 0, 0, 0.97); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(-1, -1, 2, 2); x.restore(); peak.map.needsUpdate = true; peak.top.material.transparent = true; } { const G0g = peak.top.geometry, P0 = G0g.attributes.position, I0 = G0g.index.array, k = []; for (let i = 0; i < I0.length; i += 3) if ([0, 1, 2].every(q => Math.hypot(P0.getX(I0[i + q]) / 6.5, P0.getY(I0[i + q]) / 4.5) < 0.985)) k.push(I0[i], I0[i + 1], I0[i + 2]); G0g.setIndex(k); }
      const storm = A.cloud(K, { in: far, at: [6.6, 9.5, 0.55], size: [9.5, 6, 9.2], ns: 1.9, dens: 5.5, steps: 46, soft: 0.42, shade: '#7F8FA8', u: { top: 11 }, shape: 'float H = top * 0.55 - 0.4, z = p.z / H; if (z > 1.0) return 0.0; float m = texture(tx, vec3(p.xy * 0.16, p.z * 0.20) + 0.2).r, m2 = texture(tx, p * 0.42 + 0.6).r; vec2 q = p.xy - vec2(0.55 * z * z - 0.5, 0.0); float r = length(q * vec2(1.0, 1.15)), R = (1.55 - 0.45 * z) * (0.55 + 0.80 * m + 0.25 * m2); float tw = smoothstep(R, R * 0.55, r) * smoothstep(0.0, 0.03, z) * smoothstep(1.0, 0.94, z); vec2 a = (p.xy - vec2(0.55, 0.0)) / vec2(3.9 * (0.75 + 0.45 * m), 2.5); float an = smoothstep(1.0, 0.25, dot(a, a)) * smoothstep(0.76 + 0.12 * dot(a, a), 0.90, z) * smoothstep(0.985, 0.95, z) * 0.95; return max(tw * 1.12, an);' });
      const jet = K.group({ in: far, at: [0, 7, 11 * KM] }); { const w = { color: '#F4F7FA' }; K.cyl(0.075, 1.25, 'gloss', { in: jet, at: [-0.62, 0, 0], dir: [1, 0, 0], m: w }); K.lathe([[0.075, 0], [0.06, 0.09], [0.03, 0.15], [0, 0.17]], 'gloss', { in: jet, at: [0.63, 0, 0], dir: [1, 0, 0], m: w }); K.lathe([[0.075, 0], [0.05, 0.16], [0.02, 0.28], [0, 0.29]], 'gloss', { in: jet, at: [-0.62, 0, 0], dir: [-1, 0, 0], m: w }); K.extrude([[0.18, 0.05], [-0.16, 0.72], [-0.28, 0.72], [-0.14, 0.05], [-0.14, -0.05], [-0.28, -0.72], [-0.16, -0.72], [0.18, -0.05]], 0.02, 'gloss', { in: jet, at: [0, 0, -0.04], m: w }); K.extrude([[-0.66, 0.02], [-0.86, 0.26], [-0.93, 0.26], [-0.84, 0], [-0.93, -0.26], [-0.86, -0.26], [-0.66, -0.02]], 0.014, 'gloss', { in: jet, m: w }); const fin = K.extrude([[-0.60, 0.05], [-0.82, 0.32], [-0.92, 0.32], [-0.84, 0.05]], 0.014, 'gloss', { in: jet, m: { color: '#2F6FC8' } }); fin.rotation.x = Math.PI / 2; [-0.3, 0.3].forEach(y => K.cyl(0.035, 0.16, 'steel', { in: jet, at: [-0.02, y, -0.07], dir: [1, 0, 0] })); }
      const trail = [-0.3, 0.3].map(y => K.beam('#FFFFFF', 0.03, { in: far })); const nlc = K.field(128, 32, 26, 1.0, { in: far, at: [0, 12, 83 * KM], rot: [Math.PI / 2, 0, 0], order: 3 }); for (let j = 0; j < 32; j++) for (let i = 0; i < 128; i++) { const k = (j * 128 + i) * 4, w = 0.5 + 0.5 * Math.sin(i * 0.9 + 3 * A.noise(i * 0.12, j * 0.2, 3)), e = Math.sin(j / 31 * Math.PI) * A.noise(i * 0.06, j * 0.16, 8) * (0.35 + 0.65 * w); nlc.data[k] = 190; nlc.data[k + 1] = 225; nlc.data[k + 2] = 255; nlc.data[k + 3] = 190 * e; } nlc.done();
      const met = [0, 1, 2, 3].map(() => K.beam('#FFE9C0', 0.018, { in: far, add: true })), aur = K.field(200, 64, 50, 30, { in: far, at: [0, 17, 97 * KM + 15], rot: [Math.PI / 2, 0, 0], order: 3 }); aur.material.blending = T.AdditiveBlending;
      const mT = K.meter('TEMPERATURE', { at: [-0.98, -0.74, -0.87], w: 0.54, h: 0.30, tilt: 0.30 }), mP = K.meter('AIR PRESSURE', { at: [-0.40, -0.74, -0.87], w: 0.54, h: 0.30, tilt: 0.30 }), tp = tape(K, 0.34, 1.35, { at: [1.02, -0.45, -0.05] }); K.keep(K.group({ at: [1.02, -0.45, -0.05] }), 0.36, 0.05, 1.4); K.box([12, 0.62, 1.6], 'plastic', { at: [0, -0.76, -1.67], m: { color: '#232B36' }, bevel: 0.03, cast: false }); A.plate(K, 1.5, 0.10, (x, W, H) => { x.fillStyle = '#1A212B'; x.fillRect(0, 0, W, H); x.strokeStyle = '#51617A'; x.lineWidth = 3; x.strokeRect(3, 3, W - 6, H - 6); x.fillStyle = '#C9D6E6'; x.font = '700 ' + H * 0.50 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('CONTROL DESK · signals from the probe', W / 2, H * 0.54); }, { at: [0.10, -1.076, -0.945], rot: [Math.PI / 2, 0, 0], px: 1024 }); [0, 1, 2, 3, 4].forEach(i => { K.cyl(0.016, 0.02, 'chrome', { at: [0.30 + i * 0.085, -0.80, -0.87] }); K.sphere(0.0125, 'glow', { at: [0.30 + i * 0.085, -0.80, -0.846], m: { color: ['#4BE08A', '#4BE08A', '#FFB24A', '#6FB8FF', '#4BE08A'][i] }, cast: false }); }); K.rod([1.02, -0.43, -0.87], [1.02, -0.43, -0.70], 0.02, 'steel');
      let at = -1;
      return s => {
        const z = s.z, C = s.C.at(z), t = s.ta, up = Math.abs(s.p.probe - z) > 0.05; const ng = A.smooth(64, 80, z); sky.at(Math.max(0.012, z), 0, z * 0.4, t).night(ng); field.position.z = -z * 6; field.visible = z < 3.5; far.position.z = -z * KM - 0.55; K.sc.scene.environmentIntensity = 0.62 - 0.30 * clamp(z / 60, 0, 1);
        const on = z < BURST; bal.visible = fb.visible = on; rk.visible = !on; if (!on) { const a = Math.max(0, z - 62); nose.position.set(-a * 0.05, a * 0.02, 0.18 + a * 0.045); nose.rotation.set(0, -a * 0.12, 0); nose.visible = z < 84; mot.position.set(a * 0.040, 0, -0.18 - a * 0.045); mot.rotation.set(a * 0.05, -a * 0.07, 0); mot.visible = z < 74; } const r = 0.42 * wxRadius(s.C, z) / 0.9 * 0.62; rb.scale.set(r, r, r * 1.08); rb.position.z = 0.44 + r * 1.06; { const a = on ? A.smooth(4, BURST, z) : 0, b = A.smooth(62, 76, z); pr.scale.setScalar(on ? 1 - 0.50 * a : 1 + 0.75 * b); s.pz = -0.42 * a; } bm.visible = z > 64; pr.rotation.z = 0.10 * Math.sin(t * 0.5); pr.position.z = s.pz + 0.02 * Math.sin(t * 0.9); fla.emit = !on && z < 50 && up && s.p.probe > z ? 1 : 0; fla.step(t);
        jet.position.x = ((t * 0.9 + 9) % 20) - 10; trail.forEach((b, i) => b.set([jet.position.x - 9, 7 + (i ? 0.3 : -0.3), 11 * KM - 0.07], [jet.position.x - 0.35, 7 + (i ? 0.3 : -0.3), 11 * KM - 0.07]).power(0.5)); const tz = boundaries(s.C)[0].z; storm.u.top = tz; storm.visible = z < tz + 9; storm.sunTo(sky.sunDir); storm.drift(0, 0, -t * 0.01);
        met.forEach((b, i) => { const f = (t * 0.55 + i * 0.27) % 1, x = (hsh(i + Math.floor(t * 0.55 + i * 0.27) * 7, 1) - 0.5) * 13, h = 92 - 6 * i; b.visible = z > 60 && f < 0.35; if (b.visible) b.set([x + f * 5, 10, (h - f * 8) * KM], [x + f * 5 - 0.9, 10, (h - f * 8) * KM + 0.75]).power(0.9 - f); }); nlc.visible = z > 55;
        const au = ({ polar: 1, mid: 0.42, tropics: 0 })[s.p.lat] * ({ quiet: 0.45, average: 1, active: 1.7 })[s.p.sun]; aur.visible = z > 75 && au > 0.02; if (aur.visible && Math.abs(t - at) > 0.08) { at = t; const D = aur.data; for (let j = 0; j < 64; j++) for (let i = 0; i < 200; i++) { const k = (j * 200 + i) * 4, v = j / 63, x = i / 199, b0 = 0.06 + 0.028 * Math.sin(x * 11 + t * 0.10) + 0.015 * Math.sin(x * 29 - t * 0.16), w = (v - b0) / (1 - b0), c = (0.35 + 0.9 * A.noise(x * 6 + t * 0.05, 2, 31)) * (0.45 + 0.9 * A.noise(x * 60 - t * 0.2, 5, 32)), e = w < -0.05 ? 0 : Math.pow(clamp(1 - w, 0, 1), 2.4) * A.smooth(-0.03, 0.03, w) * c * A.smooth(0, 0.15, x) * A.smooth(1, 0.85, x); { const f = A.smooth(0.30, 0.80, w); D[k] = 40 + 180 * f; D[k + 1] = 255 - 200 * f; D[k + 2] = 120 + 60 * f; } D[k + 3] = 255 * Math.min(1, au) * clamp(e, 0, 1); } aur.done(); }
        mT.show((C.T - 273.15 < -0.05 ? '−' : '') + Math.abs(C.T - 273.15).toFixed(0), '°C', C.T > 273.15 ? '#FFB27A' : '#8FD0FF'); const P = C.P / 100; mP.show(P >= 100 ? P.toFixed(0) : P >= 1 ? P.toFixed(1) : sig(P, 2), 'hPa', '#7CF0B0');
        const fd = found(s), key = fd.length + '|' + Math.floor(s.top) + '|' + s.p.probe; tp.show(z, 14, key, (x, Y, W, H) => { const E = [0].concat(fd.map(b => b.z), [Math.min(TOPZ, Math.max(s.top, fd.length ? fd[fd.length - 1].z : 0))]), col = namesOf(s.C) === FOUR ? ['#2C6BB0', '#6A4FA8', '#35537A', '#A8503C'] : ['#2C6BB0', '#4A5F80', '#A8503C']; for (let i = 0; i < E.length - 1; i++) { x.fillStyle = col[Math.min(col.length - 1, i)]; x.fillRect(0, Y(E[i + 1]), W * 0.36, Y(E[i]) - Y(E[i + 1])); if (i < fd.length || fd.length === 0) { /* named only once its far edge is known */ } } x.fillStyle = '#EAF1FA'; x.textBaseline = 'middle'; x.textAlign = 'right'; for (let k = Math.max(0, Math.floor(z - 8)); k <= z + 8; k++) { const y = Y(k); x.fillRect(W * 0.36, y - 2, W * (k % 5 ? 0.10 : 0.20), 4); if (k % 5 === 0 && y > W * 0.12 && y < H - W * 0.12) { x.font = '700 ' + W * 0.21 + 'px "IBM Plex Sans",sans-serif'; x.fillText(String(k), W * 0.95, y); } } fd.forEach(b => { x.fillStyle = '#FFFFFF'; x.fillRect(0, Y(b.z) - 3, W, 6); }); if (Math.abs(s.p.probe - z) > 0.6) { const y = clamp(Y(s.p.probe), 5, H - 5); x.fillStyle = '#FF8FD0'; x.fillRect(0, y - 4, W * 0.60, 8); } x.font = '700 ' + W * 0.13 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.fillStyle = '#9FB2C8'; x.fillText('km', W * 0.86, H * 0.03); });
      };
    }, { focus: [0, 0, 0], radius: 2.4, frame: [[-1.25, -0.8, -0.92], [1.25, 0.2, 0.98]], frameN: [[-1.20, -0.8, -1.20], [1.18, 0.2, 0.92]], view: { theta: -1.57, phi: 0.05 } });
    G.draw(g, S, sc, {});
    const nar = g.w < K0.NARROW, z = S.z, LB = [], near = (h, w) => Math.abs(z - h) < w, dz = h => (h - z) * KM - 0.55;
    if (z < 14) LB.push({ at: [-7.0, 9.4, dz(Math.min(8.6, z + 2.6))], text: 'Mount Everest, 8.8 km', sub: nar ? null : 'put here to compare heights', side: z < 4 ? 'b' : 't' }); if (near(11, 5) && !nar) LB.push({ at: [clamp(((S.ta * 0.9 + 9) % 20) - 10, -5, 5), 7, dz(11)], text: 'airliners', sub: '11 km', side: 't' }); if (z > 1 && z < 16) LB.push({ at: [6.4, 9.5, dz(6)], text: 'a thunderstorm', side: 'b' }); if (z > 12 && z < BURST) LB.push({ at: [-0.24 - 0.0075 * z, 0, 0.36], text: 'the balloon swells', sub: nar ? null : 'less air outside to hold it in', side: 'l', r: 26 }); if (z >= BURST && z < 44) LB.push({ at: [0.08, 0, 0.45], text: nar ? 'now a rocket' : 'the balloon has burst: a rocket takes over', side: 'r', r: 10 }); if (z >= 63 && z < 69) LB.push({ at: [(z - 62) * 0.040 + 0.06, 0, -0.36 - (z - 62) * 0.045], text: 'the empty motor drops away', side: 'r', r: 20 }); if (near(83, 6)) LB.push({ at: [-3, 12, dz(83)], text: 'the highest clouds: ice', sub: '83 km', side: 't' }); if (z > 70 && z < 100) LB.push({ at: [3, 10, dz(88)], text: 'shooting stars burn up here', side: 't' }); if (z > 97 && p.lat !== 'tropics') LB.push({ at: [-3.4, 15, dz(Math.max(106, Math.min(z + 4, 124)))], text: p.lat === 'polar' ? 'aurora' : 'aurora, far to the north', sub: 'above 100 km', side: 't' }); if (Math.abs(p.probe - z) > 0.6) LB.push({ at: [0.02, -0.1, (S.pz || 0) - 0.10], text: 'sent to ' + p.probe + ' km', side: 'b', r: 26, colour: '#FFC4E6' }); if (z > 113 && !nar) LB.push({ at: [0.47, -0.14, 0.30], text: 'too few particles to warm your hand', sub: 'the ones there are move very fast', side: 't', r: 60 });
    G.labels(g, S, nar ? LB.slice(0, 2) : LB); G.handle(g, S, [0, -0.10, 0.02 + (S.pz || 0)], 'probe', { r: 15 });
    const last = F[F.length - 1], below = S.C.at(Math.max(0, z - 1)).T, now = q.T, sl = now - below, tr2 = z < 0.5 ? 'back on the ground' : z < 1 ? 'just above the ground' : z > 97 ? (now > 273 ? 'but the air is too thin to warm your hand' : 'in air almost too thin to measure') : sl < -0.4 ? 'colder with height here' : sl > 0.4 ? 'warmer with height here' : 'about the same as 1 km below', nm = namesOf(S.C)[layerAt(S.C, z)];
    K0.header(g, S.top < 0.3 ? 'On the ground: ' + T1(now - 273.15) + ', with all the air above you' : last && Math.abs(z - last.z) < 6 && S.z >= last.z ? 'You have passed a turning point at ' + last.z.toFixed(0) + ' km: ' + (last.kind === 'cold' ? 'the air has stopped getting colder' : 'the air has stopped getting warmer') : 'At ' + z.toFixed(0) + ' km: ' + T1(now - 273.15) + ', ' + tr2,
      z < 0.3 ? 'pull the probe up and watch the thermometer · the graph keeps only what you have measured' : 'the ' + nm + ' · ' + (100 * q.P / 101325 >= 0.1 ? (100 * q.P / 101325).toFixed(q.P > 10132 ? 0 : 1) : 'less than 0.1') + ' % of the air is above you · ' + (z > 72 ? 'it is night here, to show what glows · ' : '') + 'the probe is drawn far too large');
  }

  /* ---------- 3 · weigh it, pump it, carry it up ---------- */
  const PLACE = nar => nar ? { TX: -0.42, BX: -0.15, CX: 0.115, PX: 0.40, MX: 0.27 } : { TX: -0.62, BX: -0.17, CX: 0.21, PX: 0.62, MX: 0.42 }, HG0 = 0.052;                                  // the barometer's place and the level in its dish
  const TUBE = 0.93;                                              // m of tube above the dish's mercury when it stands upright
  /* the mercury as it stands in this tube: tilted far enough, a tube this long is full to its shut end */
  function hgOf(p) { const h = baroOf(baroP(p)).h, c = Math.cos(p.tilt * Math.PI / 180), full = h / c > TUBE; return { h: full ? TUBE * c : h, len: full ? TUBE : h / c, full }; }
  function drawPressure(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_6D, bp = nowP(S), B = baroOf(bp), Fk = flaskOf(bp, S.out), Cn = canOf(bp, S.out), rF = Math.cbrt(3 * p.flask * 1e-6 / (4 * Math.PI));
    const nar = g.w < K0.NARROW, { TX, BX, CX, PX, MX } = PLACE(nar); S.TX = TX; const sc = G.scene(S, ['air', p.flask, nar].join(), K => {
      const T = K.T, sky = A.skyAt(K, { land: 0.85, cloud: 0.4, el: 42, az: 214 }); { const b = K.box([1.86, nar ? 0.86 : 0.72, 0.045], 'wood', { at: [0, nar ? -0.07 : 0, -0.0225], bevel: 0.006, cast: false }); void b; [[-0.86, -0.3], [0.86, -0.3], [0.86, 0.3], [-0.86, 0.3]].forEach(([x, y]) => K.box([0.05, 0.05, 1.1], 'wood', { at: [x, y, -0.6], bevel: 0.004, cast: false })); }
      const hill = A.land(K, { at: [0, 0, 0], w: 14, d: 14, nx: 90, ny: 90, base: -3, h: (u, v) => { const y = (v - 0.5) * 14, r = Math.hypot((u - 0.5) * 14, y); return -1.12 - 0.9 * A.smooth(1.4, 4.5, r) * (0.6 + 0.8 * A.fbm(u * 8, v * 8, 4, 5)) + 0.05 * (A.fbm(u * 40, v * 40, 3, 6) - 0.5); }, tint: (u, v, z, s, n) => { const k = 0.85 + 0.3 * n, f = A.fbm(u * 60, v * 60, 3, 9), c = A.mix3([118, 122, 84], [150, 142, 126], A.smooth(0.4, 0.65, f)); return [c[0] * k, c[1] * k, c[2] * k]; }, px: 640, grain: 30 }), white = new T.Color('#EEF4FA'), green = new T.Color('#C8DDA6'), rock = new T.Color('#FFFFFF');
      // Torricelli's tube, a metre of glass shut at the top, standing in a dish of mercury against its rule
      const sil = { color: '#C9CED6', metalness: 1, roughness: 0.12 }; K.vessel([[0, 0.004], [0.052, 0.004], [0.054, 0.010], [0.054, 0.066]], { at: [TX, 0, 0], t: 0.003 }); K.cyl(0.0535, HG0 - 0.006, 'steel', { at: [TX, 0, 0.005], bevel: 0, m: sil }); const tu = K.group({ at: [TX, 0, 0.022] }); K.lathe([[0.0078, 0], [0.0078, 0.952], [0.006, 0.960], [0, 0.964], [0, 0.968], [0.008, 0.966], [0.0108, 0.956], [0.0108, 0]], 'glass', { in: tu, order: 6, m: { opacity: 0.20 } }); const hg = K.cyl(0.0077, 1, 'steel', { in: tu, bevel: 0, m: sil }); const men = K.sphere(0.0077, 'steel', { in: tu, m: sil, seg: 16 });
      const rule = K.group({ at: [TX - (nar ? 0.068 : 0.054), 0.012, HG0] }); K.box([nar ? 0.085 : 0.055, 0.006, 0.86], 'wood', { in: rule, at: [0, 0, 0.43], bevel: 0.001 }); A.plate(K, nar ? 0.085 : 0.055, 0.86, (x, W, H) => { x.fillStyle = '#2A1C0E'; x.textBaseline = 'middle'; x.textAlign = 'right'; x.font = '700 ' + W * 0.47 + 'px "IBM Plex Sans",sans-serif'; for (let v = 0; v <= 860; v += 10) { const y = H * (1 - v / 860); x.fillRect(0, y - 1.5, W * (v % 50 ? 0.16 : 0.30), v % 50 ? 2 : 4); if (v && v % 100 === 0) x.fillText(String(v), W * 0.96, y); } }, { in: rule, at: [0, -0.0036, 0.43], rot: [Math.PI / 2, 0, 0], px: 256 }); K.box([0.10, 0.09, 0.014], 'castIron', { at: [TX - 0.075, 0.045, 0.007], bevel: 0.003 }); K.box([0.018, 0.012, 0.80], 'castIron', { at: [TX - 0.054, 0.022, 0.41], bevel: 0.002 }); const lev = K.beam('#FFFFFF', 0.0022);
      // the balance, the flask on it, the tin, the pump, and the hose that joins them
      const ba = K.balance({ at: [BX, 0.02, 0] }), fk = K.group({ at: [BX, 0.04, ba.top + 0.004] }); K.lathe([[rF * 0.55, 0], [rF * 0.62, 0], [rF * 0.52, 0.014], [rF * 0.46, 0.014]], 'rubber', { in: fk }); const fz = 0.012; K.roundFlask(rF, 0.05, { in: fk, at: [0, 0, fz - rF * 0.10], t: 0.0022 }); const ntop = fz - rF * 0.10 + 2 * rF + 0.045; K.lathe([[0, 0], [0.012, 0], [0.014, 0.02], [0, 0.02]], 'rubber', { in: fk, at: [0, 0, ntop], m: { color: '#A8442E' } }); K.rod([0, 0, ntop + 0.02], [0, 0, ntop + 0.045], 0.004, 'brass', { in: fk });
      const air = K.swarm(120, 0.0034, 'glow', { in: fk, m: { color: '#3F78D8' }, cast: false, seg: 8 }), can = K.group({ at: [CX, 0.03, 0] }), cg = new T.BoxGeometry(CAN.w, CAN.d, CAN.h, 36, 24, 48).translate(0, 0, CAN.h / 2), cp = cg.attributes.position, c0 = cp.array.slice(), tin = document.createElement('canvas'); tin.width = 512; tin.height = 768; { const x = tin.getContext('2d'); x.fillStyle = '#1F6B54'; x.fillRect(0, 0, 512, 768); x.strokeStyle = '#D8B45A'; x.lineWidth = 10; x.strokeRect(34, 40, 444, 688); x.fillStyle = '#F1E7C9'; x.fillRect(62, 200, 388, 330); x.fillStyle = '#1F4A3C'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 92px "IBM Plex Sans",sans-serif'; x.fillText('LAMP', 256, 300); x.fillText('OIL', 256, 392); x.font = '600 40px "IBM Plex Sans",sans-serif'; x.fillText('4 litres · empty', 256, 480); x.fillStyle = 'rgba(200,206,210,.9)'; x.fillRect(0, 0, 512, 16); x.fillRect(0, 752, 512, 16); }
      const tinT = new T.CanvasTexture(tin); tinT.colorSpace = T.SRGBColorSpace; tinT.anisotropy = 8; K.sc.trash.push(tinT); { const uv = cg.attributes.uv, nn = cg.attributes.normal; for (let i = 0; i < uv.count; i++) if (Math.abs(nn.getZ(i)) > 0.5) uv.setXY(i, 0.02, 0.5); } K.mesh(cg, 'gloss', { in: can, m: { color: '#FFFFFF', map: tinT, metalness: 0.45, roughness: 0.42, clearcoat: 0.15, flatShading: true, side: T.DoubleSide } });
      // how deep each fold goes: a net of nodes round the tin, straight sheet between them, so the creases are sharp
      const node = (i, j) => { const a = ((i % 11) + 11) % 11; return j <= 0 || j >= 6 ? 0 : (0.25 + 0.75 * A.hash(a, j, 87)) * ((a + j) % 2 ? 1 : 0.42) * Math.sin(Math.PI * j / 6); }, fold = (s1, w) => { const u = s1 * 11 + 0.5 * w * 6, v = w * 6, a = Math.floor(u), b = Math.floor(v), f = u - a, h = v - b; return f + h < 1 ? node(a, b) * (1 - f - h) + node(a + 1, b) * f + node(a, b + 1) * h : node(a + 1, b + 1) * (f + h - 1) + node(a, b + 1) * (1 - f) + node(a + 1, b) * (1 - h); };
      const cap = K.cyl(0.013, 0.016, 'rubber', { in: can, at: [0, 0, CAN.h], m: { color: '#A8442E' } }); void cap;
      const pu = K.group({ at: [PX, 0.02, 0] }); K.box([0.16, 0.12, 0.018], 'castIron', { in: pu, at: [0, 0, 0.009], bevel: 0.004 }); K.cyl(0.032, 0.26, 'steel', { in: pu, at: [0, 0, 0.018] }); K.cyl(0.036, 0.016, 'castIron', { in: pu, at: [0, 0, 0.278] }); const han = K.group({ in: pu }); K.cyl(0.006, 0.20, 'chrome', { in: han }); K.cyl(0.011, 0.15, 'wood', { in: han, at: [-0.075, 0, 0.205], dir: [1, 0, 0] });
      let wood = null; const hose = { r: 0.0062 }; K.cable([[PX - 0.03, 0.03, 0.05], [PX - 0.10, 0.10, 0.03], [PX - 0.18, 0.13, 0.12], [(CX + PX) / 2 - 0.05, 0.11, CAN.h + 0.05], [CX + 0.02, 0.035, CAN.h + 0.045], [CX, 0.03, CAN.h + 0.014]], '#9C4634', hose); K.cable([[PX - 0.22, 0.122, 0.21], [(CX + PX) / 2 - 0.10, 0.15, 0.36], [(BX + CX) / 2 + 0.03, 0.14, ba.top + ntop + 0.13], [BX + 0.02, 0.05, ba.top + ntop + 0.09], [BX, 0.04, ba.top + ntop + 0.05]], '#9C4634', hose); K.sphere(0.012, 'brass', { at: [PX - 0.22, 0.122, 0.205] }); { const tr = []; for (let i = 0; i < 90; i++) { const a = A.hash(i, 1, 43) * TAU, r = 3.4 + 3.4 * A.hash(i, 2, 43), x = Math.cos(a) * r, y = Math.sin(a) * r; if (y < 0.5 || Math.abs(x) > 6.6 || y > 6.6) continue; tr.push([x, y, hill.z(x, y) - 0.03, 0.9 + 0.35 * A.hash(i, 3, 43), A.hash(i, 4, 43) > 0.55 ? 0 : 1]); } wood = A.trees(K, tr, { fine: true }); }
      const ar = []; for (let i = 0; i < 10; i++) ar.push(K.arrow('#7FB6FF', 0.0062)); const mB = K.meter('BALANCE', { at: [nar ? BX - 0.05 : BX, nar ? -0.45 : -0.245, 0], w: nar ? 0.29 : 0.215, h: nar ? 0.150 : 0.105 }), mG = K.meter('AIR LEFT', { at: [nar ? 0.19 : MX, nar ? -0.45 : -0.245, 0], rot: [0, 0, -0.06], w: nar ? 0.25 : 0.19, h: nar ? 0.150 : 0.105 }); let bent = -1;
      return s => {
        const b0 = nowP(s), Q = baroOf(b0), f = flaskOf(b0, s.out), c = canOf(b0, s.out), al = s.tl * Math.PI / 180, t = s.ta; sky.at(s.at / 1000 + 0.02, s.at * 0.002, 0, t); const hz = s.at / 9000; hill.top.material.color.copy(green).lerp(rock, clamp(hz * 3, 0, 1)).lerp(white, clamp((hz - 0.38) * 3.5, 0, 0.9)); hill.top.material.emissive.setRGB(0.4, 0.45, 0.5).multiplyScalar(clamp((hz - 0.38) * 1.2, 0, 0.45));
        tu.rotation.y = al; const M = hgOf(nowP(s)), L0 = M.len + 0.030 / Math.cos(al); hg.scale.z = L0; men.position.z = L0; men.scale.z = 0.5; { const zt = 0.022 + Math.cos(al) * L0; lev.set([TX - 0.082, -0.012, zt], [TX + Math.sin(al) * L0, -0.012, zt]).power(0.8); } wood.visible = s.at < 3300; ba.show((FLASK.empty(s.p.flask) + f.mNow - f.mAir).toFixed(2), 'g'); mB.show((FLASK.empty(s.p.flask) + f.mNow - f.mAir).toFixed(2), 'g', '#7CF0B0'); mG.show(((1 - s.out) * 100).toFixed(0), '%', '#8FD0FF');
        const na = Math.round(120 * (1 - s.out) * f.rho / 1.225); for (let i = 0; i < na; i++) { const a = hsh(i, 1) * TAU + t * (hsh(i, 2) - 0.5), z = hsh(i, 3) * 2 - 1, r = rF * 0.90 * Math.cbrt(hsh(i, 4)); air.at(i, Math.cos(a) * Math.sqrt(1 - z * z) * r, Math.sin(a) * Math.sqrt(1 - z * z) * r, fz - rF * 0.10 + rF + z * r + 0.004 * Math.sin(t * 3 + i), 1); } air.done(na);
        const d = s.crushed ? s.bent : 0; if (Math.abs(d - bent) > 0.004) { bent = d; for (let i = 0; i < cp.count; i++) { const x = c0[i * 3], y = c0[i * 3 + 1], z = c0[i * 3 + 2], w = z / CAN.h, q = Math.max(Math.abs(x) / (CAN.w / 2), Math.abs(y) / (CAN.d / 2)), k = d * fold(Math.atan2(y / CAN.d, x / CAN.w) / TAU + 0.5, w) * q, sq = d * 0.16 * Math.sin(Math.PI * clamp(w, 0, 1)); cp.setXYZ(i, x * (1 - 0.62 * k - sq), y * (1 - 0.80 * k - sq), z + 0.010 * d * Math.sin(Math.PI * w) * (A.hash(Math.floor(w * 6), 3, 88) - 0.5)); } cp.needsUpdate = true; cg.computeVertexNormals(); }
        const push = clamp(c.dP / 101325, 0, 1), P5 = [[-1, 0.24], [-1, 0.5], [-1, 0.76], [1, 0.24], [1, 0.5], [1, 0.76]]; ar.forEach((a, i) => { if (i < 6) { const [q, w] = P5[i], x = CX + q * (CAN.w / 2 + 0.008 - 0.03 * d), z = CAN.h * w; a.set([x + q * (0.014 + 0.105 * push), 0.03, z], [x, 0.03, z]); } else a.set([0, 0, -9], [0, 0, -9]); });
        han.position.z = 0.215 + 0.075 * (s.out < s.p.pump / 100 - 0.004 ? 0.5 + 0.5 * Math.sin(t * 7) : 1 - s.p.pump / 100);
      };
    }, { focus: [0, 0, 0.2], radius: 0.95, frame: [[-0.74, -0.26, 0.02], [0.72, 0.05, 0.93]], frameN: [[-0.50, -0.2, -0.27], [0.50, 0.05, 0.99]], view: { theta: -1.57, phi: 0.12 } });
    G.draw(g, S, sc, {});
    const al = S.tl * Math.PI / 180, M = hgOf(nowP(S)), L0 = M.len + 0.030 / Math.cos(al), to = (q, t) => { const a = G.at(S, q), b = G.at(S, t); return { side: Math.atan2(b.y - a.y, b.x - a.x), r: Math.max(12, Math.hypot(b.x - a.x, b.y - a.y)) }; }, low = M.h < 0.71 && S.tl < 8, mm = (M.h * 1000).toFixed(0), LB = [{ at: [TX + Math.sin(al) * L0, 0, 0.022 + Math.cos(al) * L0], text: low ? (nar ? mm + ' mm' : 'mercury ' + mm + ' mm') : 'mercury stands ' + mm + ' mm high', sub: nar ? null : M.full ? 'tilted ' + S.tl.toFixed(0) + '°: full to its shut end' : S.tl > 0.5 ? 'tilted ' + S.tl.toFixed(0) + '°: ' + (M.len * 1000).toFixed(0) + ' mm along the tube' : null, side: low ? (nar ? -1.0 : 'l') : 'r', r: low ? 46 : 8 }];
    const can = [CX, -0.02, CAN.h * (S.crushed ? 0.62 : 0.94)], fl = [BX, 0.0, 0.10 + 2 * rF]; if (!nar && !(S.tl > 0.5 && S.out < 0.01) && S.tl < 20) { LB.push(Object.assign({ at: can, text: S.crushed ? 'crushed by the air outside' : 'a tin can', sub: S.crushed && S.out < 0.01 ? 'the tin does not spring back' : S.out > 0.01 ? 'as if ' + (Cn.push / 9.81).toFixed(0) + ' kg pressed on this side' : 'empty but for air' }, to(can, [CX + 0.20, 0, 0.66]))); LB.push(Object.assign({ at: fl, text: 'a ' + fmtN(p.flask) + ' mL flask', sub: S.out > 0.01 ? (Fk.mAir - Fk.mNow).toFixed(2) + ' g of air pumped out' : 'full of air' }, to(fl, [BX - 0.01, 0, 0.52]))); }
    const box = (x0, x1, z0, z1) => { const a = G.at(S, [x0, 0, z1]), b = G.at(S, [x1, 0, z0]); return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) }; }, keep = [box(TX - 0.085, TX - 0.025, low ? 0.80 : 0.05, 0.91), box(CX - CAN.w / 2, CX + CAN.w / 2, 0, CAN.h)];
    G.labels(g, S, LB, { avoid: keep }); G.handle(g, S, [PX, -0.02, 0.215 + 0.075 * (1 - p.pump / 100) + 0.205], 'pump'); G.handle(g, S, [TX + Math.sin(al) * 0.95, -0.004, 0.022 + Math.cos(al) * 0.95], 'tilt', { r: 11 });
    const moving = Math.abs(S.at - p.alt) > 1, d0 = Fk.mAir - Fk.mNow, ended = Math.abs(S.out - p.pump / 100) < 0.004;
    K0.header(g, moving && S.ta > 0.4 ? (p.alt > S.at ? 'Carrying the table up: the mercury ' + (S.at > 200 ? 'is falling' : 'stands ' + (B.h * 1000).toFixed(0) + ' mm high') : 'Carrying the table down: the mercury is rising') : S.out < 0.004 ? (S.crushed ? 'The air is back inside, but the can stays crushed' : S.at > 20 ? 'Up here the air holds up only ' + (B.h * 1000).toFixed(0) + ' mm of mercury' : S.tl > 0.5 ? (M.full ? 'Tilted so far, the tube is full' : 'The tilted mercury is longer, but it stands no higher') : kindOf(S) === 'carry' ? 'The table is at the sea, ready to be carried up' : kindOf(S) === 'tilt' ? 'A tube of mercury, held up by the air' : 'A flask of air on a balance, a tin can, and a pump that is still off') : S.crushed ? (nar ? 'Crushed by the air outside' : 'The can has crumpled: the air outside pushes harder than the thin air left inside') : ended && S.at > 3000 && S.out > 0.5 ? (nar ? 'The can holds: the air here is thin' : 'The flask is ' + d0.toFixed(2) + ' g lighter, and the can holds: up here the air is too thin to crush it') : d0 > 0.02 ? 'The flask is ' + d0.toFixed(2) + ' g lighter: that air had mass' : 'The pump is taking air out of the flask and the can',
      (S.at < 20 ? 'at sea level' : fmtN(S.at) + ' m above the sea') + ' · the air here pushes with ' + (B.P / 100).toFixed(0) + ' hPa · ' + (S.out > 0.004 ? 'the dots are the air left in the flask' : 'the dots stand for the air in the flask'));
  }

  /* ---------- 4 · air under a piston ---------- */
  const ROD = 0.183, DISC = 0.0255, CB = 0.060;                                               // the cylinder's floor above the bench
  const Tsay = T => (T - 273.15 < -0.5 ? '−' : '') + Math.abs(T - 273.15).toFixed(0), gsay = v => v >= 100 ? v.toFixed(0) : v.toFixed(2), psay = v => (v / 100).toFixed(0);
  function drawPtrho(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_6D, q = S.g, hp = q.V * 1e-6 / SYR.A, v0 = p.v0 * 1e-6 / SYR.A;
    const nar = g.w < K0.NARROW, sc = G.scene(S, 'piston' + nar + (nar && p.clamp), K => {
      const T = K.T; const room = K.lab({ w: 1.4, d: 0.62 });
      // the bath with its heater, the cylinder standing in it, a stand that holds it upright
      const tk = K.tank(0.40, 0.25, 0.200, { at: [0, 0, 0.004], base: '#48545E' }); tk.fill(0.166, '#7CC4E8', 0.20); const el = K.tube([[-0.165, 0.095, 0.215], [-0.165, 0.095, 0.028], [-0.02, 0.100, 0.024], [0.165, 0.095, 0.028], [0.165, 0.095, 0.215]], 0.0042, 'iron', { tension: 0.12, m: { emissive: '#FF3A10', emissiveIntensity: 0 } }); const bar = K.box([0.40, 0.024, 0.024], 'plastic', { at: [0, 0.108, 0.216], m: { color: '#2B3440' } });
      // liquid nitrogen: a frosted tank, boiling hard, with cold fog rolling over its rim
      const ice = K.group({ at: [0, 0, 0] }); const fr = (w0, h0) => { const c = document.createElement('canvas'); c.width = w0; c.height = h0; const x = c.getContext('2d'), im = x.createImageData(w0, h0); for (let j = 0; j < h0; j++) for (let i = 0; i < w0; i++) { const v = 1 - j / h0, n = A.fbm(i * 0.09, j * 0.09, 4, 9) * 0.5 + A.noise(i * 0.8, j * 0.8, 4) * 0.5, e = A.smooth(1.0, 0.15, v), k = (j * w0 + i) * 4, g = 232 + 23 * A.noise(i * 0.5, j * 0.5, 6); im.data[k] = g; im.data[k + 1] = Math.min(255, g + 6); im.data[k + 2] = 255; im.data[k + 3] = 255 * clamp(A.smooth(0.72 - 0.60 * e, 0.92 - 0.50 * e, n), 0, 1) * (0.45 + 0.45 * e); } x.putImageData(im, 0, 0); const q = new T.CanvasTexture(c); q.colorSpace = T.SRGBColorSpace; q.wrapS = T.RepeatWrapping; K.sc.trash.push(q); return q; }; const FZ = 0.170, FH = CB + SYR.h - FZ, frost = new T.MeshBasicMaterial({ map: fr(1024, 160), color: '#F4FAFF', transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide, opacity: 0 }); { const sh = new T.CylinderGeometry(SYR.r + 0.0042, SYR.r + 0.0042, FH, 72, 1, true).rotateX(Math.PI / 2); K.mesh(sh, frost, { in: ice, at: [0, 0, FZ + FH / 2], order: 8, cast: false, receive: false }); }
      [[0.41, 0.010, 0, -0.125], [0.41, 0.010, 0, 0.125], [0.010, 0.25, -0.2, 0], [0.010, 0.25, 0.2, 0]].forEach(([a, b, x, y]) => K.box([a, b, 0.009], 'matt', { in: ice, at: [x, y, 0.204], bevel: 0.004, order: 8, m: { color: '#F2F8FF', roughness: 1, transparent: true, opacity: 0.96, depthWrite: false } })); const dome = K.swarm(46, 0.0085, 'glass', { in: ice, m: { color: '#FFFFFF', opacity: 0.42 }, seg: 12, order: 6, cast: false }), bb = K.swarm(110, 0.0042, 'glass', { in: ice, m: { color: '#FFFFFF', opacity: 0.55 }, seg: 8, order: 5, cast: false }); A.plate(K, 0.100, 0.046, (x, W, H) => { x.fillStyle = '#0E5C9E'; x.fillRect(0, 0, W, H); x.fillStyle = '#FFFFFF'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * 0.34 + 'px "IBM Plex Sans",sans-serif'; x.fillText('LIQUID', W / 2, H * 0.29); x.fillText('NITROGEN', W / 2, H * 0.71); }, { in: ice, at: [-0.143, -0.1305, 0.128], rot: [Math.PI / 2, 0, 0], order: 9, px: 512 }); const fogs = [[-0.21, -0.02, 0.200, -0.17], [0.21, -0.02, 0.200, -0.17], [-0.10, -0.13, 0.200, -0.16], [0.11, -0.13, 0.200, -0.16], [0, 0.0, 0.185, 0.05], [-0.30, -0.04, 0.020, 0.012], [0.30, -0.04, 0.020, 0.012], [-0.16, -0.20, 0.016, 0.010], [0.16, -0.20, 0.016, 0.010]].map(([x, y, z, r], i) => K.puffs(i > 4 ? 22 : 34, { in: ice, at: [x, y, z], spread: i > 4 ? 0.10 : 0.075, rise: r, size: i > 4 ? 0.090 : 0.105, life: 3.0, color: '#FFFFFF', alpha: 0.80, grow: 1.5, seed: 20 + i }));
      const r = SYR.r; K.lathe([[0, -0.006], [r + 0.004, -0.006], [r + 0.004, 0], [r + 0.0032, 0.002], [r + 0.0032, SYR.h], [r + 0.006, SYR.h + 0.002], [r, SYR.h + 0.002], [r, 0], [0, 0]], 'glass', { at: [0, 0, CB], order: 6, m: { opacity: 0.13 } }); K.lathe([[0.0075, 0], [0.0075, -0.040], [0.004, -0.044], [0, -0.045], [0, -0.0432], [0.0032, -0.0424], [0.0058, -0.039], [0.0058, 0]], 'glass', { at: [0, -0.064, CB - 0.001], order: 6, m: { opacity: 0.45 } }); const pud = K.cyl(0.0056, 1, 'glow', { at: [0, -0.064, CB - 0.0405], bevel: 0, order: 10, m: { color: '#4A9DFF', transparent: true, opacity: 0.98 }, cast: false }); K.lathe([[r - 0.010, 0], [r + 0.008, 0], [r + 0.008, 0.005], [r - 0.010, 0.005], [r - 0.010, 0]], 'castIron', { at: [0, 0, CB - 0.011] }); [0, 1, 2].forEach(i => { const a = i * TAU / 3; K.cyl(0.005, CB - 0.018, 'castIron', { at: [Math.cos(a + Math.PI / 2) * (r - 0.002), Math.sin(a + Math.PI / 2) * (r - 0.002), 0.006] }); });
      A.plate(K, 0.050, SYR.h * 0.97, (x, W, H) => { x.fillStyle = 'rgba(248,250,251,.95)'; x.fillRect(0, 0, W, H); x.fillStyle = '#17212E'; x.textAlign = 'right'; x.textBaseline = 'middle'; x.font = '700 ' + W * 0.34 + 'px "IBM Plex Sans",sans-serif'; const mm = SYR.h * 0.97, max = SYR.A * mm * 1e6; for (let v = 0; v <= max; v += 100) { const y = H - v * 1e-6 / SYR.A / mm * H; x.fillRect(0, clamp(y - 2, 0, H - 4), W * (v % 500 ? 0.10 : 0.18), 4); if (v % 500 === 0 && v > 0) x.fillText(String(v), W * 0.96, clamp(y, W * 0.16, H - W * 0.16)); } }, { at: [r + 0.034, -0.012, CB + SYR.h * 0.485], rot: [Math.PI / 2, 0, 0], px: 320, order: 9, lit: true });
      const ps = K.group(), pk = K.cyl(r - 0.0005, 0.012, 'aluminium', { in: ps }); K.mesh(new T.TorusGeometry(r - 0.0012, 0.0016, 8, 48), 'rubber', { in: ps, at: [0, 0, 0.006] }); K.cyl(0.009, 0.172, 'chrome', { in: ps, at: [0, 0, 0.012] }); K.cyl(0.120, 0.007, 'steel', { in: ps, at: [0, 0, ROD] }); void pk;
      const wt = []; for (let i = 0; i < 6; i++) wt.push(K.lathe([[0.012, 0], [0.126, 0], [0.130, 0.004], [0.130, 0.0210], [0.126, 0.0250], [0.108, 0.0250], [0.104, 0.0215], [0.052, 0.0215], [0.048, 0.0250], [0.012, 0.0250]], 'castIron', { in: ps, at: [0, 0, ROD + 0.007 + i * DISC], m: { color: i % 2 ? '#3B424C' : '#464E59' } })); const pin = K.rod([-0.115, 0, 0], [0.115, 0, 0], 0.0060, 'chrome', { order: 10, m: { transparent: true, opacity: 0.999 } }), pinK = K.sphere(0.0125, 'gloss', { order: 10, m: { color: '#C8323C', transparent: true, opacity: 0.999 } });
      const N = 100, sw = K.swarm(N, 0.0062, 'glow', { m: { color: '#FFFFFF' }, cast: false, seg: 10, order: 2 }), cA = new T.Color('#2F6FD8'), cB = new T.Color('#F2602C'), cc = new T.Color(), cI = new T.Color('#1E8CF0'), hit = K.swarm(24, 0.0085, 'glow', { m: { color: '#FFF1B8', transparent: true, opacity: 0.9 }, cast: false, order: 7, seg: 8 }), bub = K.swarm(60, 0.0022, 'glass', { m: { opacity: 0.5 }, seg: 8, order: 3 });
      const mk = (t, x, y, rz) => nar && !(p.clamp ? ['TEMPERATURE', 'PRESSURE'] : ['TEMPERATURE', '1 LITRE WEIGHS']).includes(t) ? { show() {} } : K.meter(t, nar ? { at: [t === 'TEMPERATURE' ? -0.15 : 0.15, -0.235, 0], w: 0.175, h: 0.105 } : { at: [x, y, 0], rot: [0, 0, rz], w: 0.136, h: 0.086 }), mT = mk('TEMPERATURE', -0.418, -0.09, 0.16), mP = mk('PRESSURE', -0.266, -0.150, 0.08), mV = mk('SPACE IT TAKES', 0.266, -0.150, -0.08), mD = mk('1 LITRE WEIGHS', 0.418, -0.09, -0.16); let ph = 0, last = 0;
      // the same small box, taken from the air as it was sealed and from the air now: how many particles are in it, and how fast
      const BA = nar ? 0.085 : 0.115, bxs = [-1, 1].map(q => { const at = [q * (nar ? 0.175 : 0.30), 0.02, nar ? 0.335 : 0.275]; K.box([BA, BA, BA], 'glass', { at, m: { opacity: 0.16, side: T.FrontSide }, order: 5, bevel: 0.004 }); K.keep(K.group({ at }), BA, BA, BA); if (nar) A.plate(K, 0.115, 0.030, (x, W, H) => { x.fillStyle = 'rgba(11,18,27,.9)'; x.fillRect(0, 0, W, H); x.fillStyle = '#EAF1FA'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * 0.62 + 'px "IBM Plex Sans",sans-serif'; x.fillText(q < 0 ? 'as sealed' : 'now', W / 2, H * 0.54); }, { at: [at[0], at[1] - BA / 2 - 0.002, at[2] - BA / 2 - 0.02], rot: [Math.PI / 2, 0, 0], px: 256 }); return { q, at, sw: K.swarm(300, nar ? 0.0045 : 0.0052, 'glow', { m: { color: '#FFFFFF' }, cast: false, seg: 10, order: 2 }), pk: q > 0 ? K.swarm(216, nar ? 0.0045 : 0.0052, 'gloss', { m: { color: '#5AA8FF', roughness: 0.3 }, cast: false, seg: 14, order: 2 }) : null }; }); let ph0 = 0;
      const BX3 = nar ? [0, -0.250, 0.006] : [0.300, -0.02, 0.098], tip = K.group({ at: BX3 }), TR = 0.0168, TL = 0.112; K.lathe([[TR + 0.0030, TL], [TR + 0.0022, TL - 0.002], [TR + 0.0022, 0.012], [TR * 0.62, 0.003], [0, 0], [0, 0.0024], [TR * 0.60, 0.0052], [TR, 0.0135], [TR, TL]], 'glass', { in: tip, order: 12, m: { opacity: 0.30, side: T.DoubleSide } }); const tl = K.cyl(TR - 0.0004, 1, 'glow', { in: tip, at: [0, 0, 0.004], bevel: 0, order: 10, cast: false, m: { color: '#58A6FF', transparent: true, opacity: 0.92 } }), tm = K.mesh(new T.CircleGeometry(TR - 0.0006, 40), 'liquid', { in: tip, order: 11, m: { color: '#CFE6FF', opacity: 0.95 } }), td = K.swarm(5, 0.0042, 'liquid', { in: tip, m: { color: '#6DB2FF', opacity: 0.95 }, seg: 14, order: 11, cast: false }); K.keep(K.group({ in: tip, at: [0, 0, TL / 2] }), 2 * TR, 2 * TR, TL); const lnk = K.group(); if (!nar) { const eye = K.mesh(new T.TorusGeometry(0.0175, 0.0012, 8, 48), 'glow', { in: lnk, at: [0, -0.072, CB - 0.028], rot: [Math.PI / 2, 0, 0], cast: false, order: 12, m: { color: '#DDEEFF', transparent: true, opacity: 0.95 } }); void eye; [[0.0070, -0.012, 0.0020], [0.0070, 0.012, TL * 0.86]].forEach(([dx, dz, zt]) => K.rod([0 + 0.0130, -0.072, CB - 0.028 + dz], [BX3[0] - TR - 0.004, BX3[1], BX3[2] + zt], 0.0007, 'glow', { in: lnk, cast: false, order: 12, m: { color: '#DDEEFF', transparent: true, opacity: 0.75 } })); }
      return s => {
        const Q = s.g, h = Q.V * 1e-6 / SYR.A, t = s.ta, dt = Math.max(0, t - last); last = t; if (t < 0.02) ph = 0; ph += dt * Math.sqrt(Q.T / 293); if (t < 0.02) ph0 = 0; ph0 += dt; ps.position.z = CB + h; const n = Math.round(s.p.load * Q.on / 10); wt.forEach((w, i) => { w.visible = i < n; }); pin.visible = pinK.visible = s.p.clamp; pin.position.set(0, 0, CB + h + 0.016); pinK.position.set(-0.120, 0, CB + h + 0.016); pin.position.x = -0.115; pin.position.y = pinK.position.y = -0.0165; const ln = s.p.bath === 'ln2', gone = Q.liq / Q.n; ice.visible = ln; { const L = K.sc.sun; if (L._k0 == null) { L._k0 = L.intensity; L._e0 = K.sc.scene.environmentIntensity == null ? 1 : K.sc.scene.environmentIntensity; } L.intensity = L._k0 * (ln ? 0.62 : 1); room.wall.material.color.setScalar(ln ? 0.52 : 1); frost.opacity = ln ? clamp(0.25 + t / 9, 0, 1) : 0; tk.liquid.material.opacity = ln ? 0.36 : 0.20; if (ln) { for (let i = 0; i < 46; i++) { const f = (t * (1.1 + hsh(i, 41)) + hsh(i, 42)) % 1, x = (hsh(i, 43) - 0.5) * 0.37, y = (hsh(i, 44) - 0.5) * 0.22, k = Math.sin(Math.PI * f); dome.at(i, x, y, 0.169, Math.hypot(x, y) < r + 0.012 ? [0, 0, 0] : [0.5 + k, 0.5 + k, 0.55 * k]); } dome.done(); for (let i = 0; i < 110; i++) { const f = (hsh(i, 45) + t * (0.55 + 0.5 * hsh(i, 46))) % 1, x = (hsh(i, 47) - 0.5) * 0.37 + 0.004 * Math.sin(t * 9 + i), y = -0.118 + 0.028 * hsh(i, 48); bb.at(i, x, y, 0.012 + f * 0.152, 0.35 + 0.9 * f); } bb.done(); } K.sc.scene.environmentIntensity = L._e0 * (ln ? 0.72 : 1); } el.visible = bar.visible = !ln; if (ln) fogs.forEach((f, i) => { f.emit = clamp(0.5 + t / 3, 0, 1) * (i === 4 ? 0.7 : 1); f.step(t); }); pud.visible = tip.visible = lnk.visible = gone > 0.01; if (tip.visible) { const hl = 3 * Q.liq * M_AIR / COLD.rho / (Math.PI * 0.0056 * 0.0056), full = Q.liq >= Q.n; tl.scale.z = Math.max(0.001, hl); tm.position.z = 0.0045 + hl; for (let i = 0; i < 5; i++) { const f = (t * 1.7 + i / 5) % 1, z0 = TL - 0.004, z = z0 - (z0 - hl) * f * f; td.at(i, 0.006 * Math.sin(i * 2.4), 0.006 * Math.cos(i * 2.4), z, full ? 0.001 : [1, 1, 1.25]); } td.done(full ? 0 : 5); } pud.scale.z = Math.max(0.0002, Q.liq * M_AIR / COLD.rho / (Math.PI * 0.0056 * 0.0056)); el.material.emissiveIntensity = s.p.Tb > Q.T - 273.15 + 0.3 ? 1.6 : 0.15; tk.liquid.material.color.set(ln ? '#C9E0FF' : s.p.Tb < 12 ? '#9FD4F0' : '#7CC4E8');
        const u = clamp((Q.T - 273) / 95, 0, 1); cc.copy(cA).lerp(cB, u); if (Q.T < 273) cc.lerp(cI, clamp((273 - Q.T) / 190, 0, 1) * 0.75); const sp = 0.30, tri = f => { f = ((f % 2) + 2) % 2; return f < 1 ? [f, 1] : [2 - f, -1]; }; let k = 0; const Ng = Math.round(N * (1 - gone)); for (let i = 0; i < Ng; i++) { const a = tri(hsh(i, 1) * 2 + ph * sp * 2.2 * (0.6 + 0.8 * hsh(i, 2)))[0] * 2 - 1, b = tri(hsh(i, 3) * 2 + ph * sp * 2.2 * (0.6 + 0.8 * hsh(i, 4)))[0] * 2 - 1, [z] = tri(hsh(i, 5) * 2 + ph * sp * 0.055 / Math.max(0.01, h) * 2.2 * (0.6 + 0.8 * hsh(i, 6))), R0 = r - 0.0074, y = b * Math.sqrt(Math.max(0, 1 - a * a)); sw.at(i, a * R0, y * R0, CB + 0.0062 + z * Math.max(0.001, h - 0.0125), 1); sw.tint(i, cc); if (z > 0.975 && k < 24) hit.at(k++, a * R0, y * R0, CB + h - 0.001, 0.8 + 6 * (z - 0.975)); } sw.done(Ng); hit.done(k);
        bxs.forEach(c => { const rh = c.q < 0 ? 1.204 : rhoNow(Q), n = Math.min(300, Math.round(rh * 40)), f0 = c.q < 0 ? ph0 : ph, col = c.q < 0 ? cA.clone().lerp(cB, clamp(20 / 95, 0, 1)) : cc; if (c.pk) c.pk.done(0); if (c.pk && gone >= 1) { const m = 6, d = (BA - 0.006) / m; let j = 0; for (let a = 0; a < m; a++) for (let b = 0; b < m; b++) for (let e = 0; e < m; e++) { const w = 0.0009; c.pk.at(j++, c.at[0] + (a - 2.5) * d + ((b + e) % 2) * d * 0.25 + w * Math.sin(ph0 * 7 + j), c.at[1] + (b - 2.5) * d + w * Math.sin(ph0 * 8 + j * 2), c.at[2] + (e - 2.5) * d, d / 2 / (nar ? 0.0045 : 0.0052) * 1.04); } c.pk.done(j); c.sw.done(0); return; } for (let i = 0; i < n; i++) { const u = k => (tri(hsh(i + (c.q > 0 ? 131 : 0), k) * 2 + f0 * 0.9 * (0.5 + hsh(i, k + 5)))[0] - 0.5) * (BA - 0.013); c.sw.at(i, c.at[0] + u(1), c.at[1] + u(2), c.at[2] + u(3), 1); c.sw.tint(i, col); } c.sw.done(n); }); const boil = ln ? 1 : clamp((s.p.Tb - 70) / 25, 0, 1); for (let i = 0; i < 60; i++) { const f = (hsh(i, 11) + t * (0.3 + 0.2 * hsh(i, 12))) % 1; bub.at(i, (hsh(i, 13) - 0.5) * 0.36, (ln ? -0.10 : 0.09) + 0.03 * (hsh(i, 14) - 0.5), 0.015 + f * 0.15, 0.5 + f * 0.7); } bub.done(Math.round(60 * boil));
        mT.show(Tsay(Q.T), '°C', u > 0.45 ? '#FFB27A' : '#8FD0FF');  mP.show(psay(Q.P), 'hPa', '#7CF0B0'); mV.show(Q.V < 10 ? Q.V.toFixed(1) : Q.V.toFixed(0), 'mL', '#E9F1FA'); mD.show(gsay(rhoNow(Q)), 'g', '#FFD0A8');
      };
    }, { focus: [0, 0, 0.18], radius: 0.6, frame: [[-0.485, -0.12, 0.01], [0.485, 0.06, 0.485]], frameN: [[-0.255, -0.24, -0.06], [0.255, 0.06, 0.53]], view: { theta: -1.57, phi: 0.15 } });
    G.draw(g, S, sc, { bg: BG });
    const zt = CB + hp + ROD + 0.007 + Math.round(p.load * q.on / 10) * DISC, LB = []; if (!nar) LB.unshift({ at: [-0.30, -0.04, 0.335], text: 'a small box of it, as sealed', sub: '1.20 g in each litre', side: 't', r: 14 }, { at: [0.30, -0.04, 0.335], text: q.liq > 0 && q.liq < q.n ? 'a small box of the gas left' : 'the same small box, now', sub: gsay(rhoNow(q)) + ' g in each litre' + (q.liq >= q.n ? ': packed and touching' : ''), side: 't', r: 14 }); if (p.clamp && !nar) LB.push({ at: [-0.125, 0, CB + hp + 0.016], text: 'the pin', side: 'l', r: 34 }); else if (p.load && g.w >= 820) LB.push({ at: [0.12, 0, zt - 0.01], text: q.on > 0.95 ? p.load + ' kg of weights' : p.load + ' kg to go on', side: 'r', r: 16 }); if (q.liq > q.n * 0.05) { const ml = (q.liq * M_AIR / COLD.rho * 1e6).toFixed(1); LB.push(nar ? { at: [-0.014, -0.25, 0.060], text: 'liquid air: ' + ml + ' mL', side: -2.0, r: 46, colour: '#BFE0FF' } : { at: [0.317, -0.02, 0.150], text: 'liquid air: ' + ml + ' mL', sub: 'tip drawn 3 × larger', side: 'r', r: 22, colour: '#BFE0FF' }); }
    G.labels(g, S, LB); if (!p.clamp) G.handle(g, S, [0, -0.12, zt + 0.004], 'load'); if (p.bath !== 'ln2') G.handle(g, S, [0.165, 0.09, 0.216], 'bath', { r: 11 });
    const dV = q.V - p.v0, ds = rhoNow(q) - 1.204, done = Math.abs(q.T - bathK(p)) < 0.6;
    K0.header(g, q.t < 0.1 ? fmtN(p.v0) + ' mL of air, just sealed in at 20 °C' : p.clamp ? (Math.abs(q.P - 101325) < 300 ? 'Pinned: the same space, the same pressure' : 'Pinned in the same space, the air pushes ' + (q.P > 101325 ? 'harder: ' : 'less hard: ') + psay(q.P) + ' hPa') : q.liq >= q.n ? fmtN(p.v0) + ' mL of air is now ' + q.V.toFixed(1) + ' mL of liquid' : q.liq > 0 ? 'The air is turning into liquid: ' + (q.liq / q.n * 100).toFixed(0) + ' % so far' : Math.abs(dV) < 12 ? 'The same air, in the same ' + q.V.toFixed(0) + ' mL' : 'The same air now ' + (done ? 'fills ' : 'takes ') + q.V.toFixed(0) + ' mL instead of ' + p.v0 + ': each litre of it is ' + (ds < 0 ? 'lighter' : 'heavier'),
      since(q.t) + ' · ' + Tsay(q.T) + ' °C · ' + psay(q.P) + ' hPa' + (p.load && q.on >= 1 ? ' with ' + p.load + ' kg on the piston' : '') + (q.liq >= q.n ? ' · all of it is in the glass tip: ' + (q.V < 2.3 ? 'about a third of a teaspoon' : 'just over half a teaspoon') : ' · ' + Math.round(100 * (1 - q.liq / q.n)) + ' particles are drawn') + ' · four times faster than life');
  }

  /* ---------- 5 · the balloon: 1 unit is 10 metres ---------- */
  const U10 = 0.1, arrowK = p => { const T = 393.15, ro = atmRho(p, 0), top = p.vol * (ro - atmP(p, 0) / (RD * T)); return Math.min(0.62, 0.86 * Math.cbrt(p.vol / 2800) * 600 / Math.max(top, p.mass * 0.8)); };       // both arrows to one scale, which fits the hottest flight
  function drawRise(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_6D, B = S.B, R0 = balRates(B, p), rb = Math.cbrt(3 * p.vol / (4 * Math.PI)) * U10;
    const nar = g.w < K0.NARROW, sc = G.scene(S, 'fly' + p.vol + nar, K => {
      const T = K.T, sky = A.skyAt(K, { land: 0.80, cloud: 0.35, el: 26, az: 224 }), field = K.group();
      const land = A.land(K, { in: field, w: 46, d: 46, nx: 110, ny: 110, base: -3, h: (u, v) => { const x = (u - 0.5) * 46, y = (v - 0.5) * 46, r = Math.hypot(x, y); return 1.5 * A.smooth(5, 17, Math.abs(y - 3 - 2 * Math.sin(x * 0.2)) + 0.1 * r) * A.fbm(u * 6 + 3, v * 6, 4, 5) - 1.2 * A.smooth(17, 23, r) - 0.02; }, tint: (u, v, z, s, n) => { const x = u * 46, y = v * 46, k = 0.86 + 0.26 * n, qx = x * 0.32 + 0.4 * A.noise(x * 0.2, y * 0.2, 3), qy = y * 0.45, id = A.hash(Math.floor(qx), Math.floor(qy), 7), e = Math.min(qx % 1, qy % 1, 1 - qx % 1, 1 - qy % 1); let c = id < 0.3 ? [168, 156, 84] : id < 0.6 ? [98, 130, 60] : id < 0.82 ? [128, 146, 74] : [136, 108, 76]; const w = 0.94 + 0.10 * Math.sin((id > 0.5 ? x : y) * 24); c = [c[0] * w, c[1] * w, c[2] * w]; c = A.mix3(c, [58, 84, 44], A.smooth(0.55, 0.62, A.fbm(x * 0.35, y * 0.35, 3, 9))); if (e < 0.018) c = [54, 78, 42]; return [c[0] * k, c[1] * k, c[2] * k]; }, px: 1024, grain: 40 });
      const tr = [], trn = []; for (let i = 0; i < 1500; i++) { const x = (A.hash(i, 1, 51) - 0.5) * 42, y = (A.hash(i, 2, 51) - 0.5) * 42, wood = A.fbm((x + 23) * 0.35, (y + 23) * 0.35, 3, 9) > 0.57, qx = (x + 23) * 0.32, hedge = Math.min(((x + 23) * 0.32 + 0.4 * A.noise((x + 23) * 0.2, (y + 23) * 0.2, 3)) % 1, ((y + 23) * 0.45) % 1) < 0.05; void qx; if (!(wood || hedge) || Math.hypot(x, y + 1) < 3.2 || y < -7) continue; (Math.hypot(x, y + 6) < 12 ? trn : tr).push([x, y, land.z(x, y) - 0.02, 0.9 + 0.5 * A.hash(i, 3, 51), A.hash(i, 4, 51) > 0.75 ? 0 : 1]); } A.trees(K, tr, { in: field, mid: true }); A.trees(K, trn, { in: field, fine: true });
      const mist = K.field(48, 48, 40, 24, { in: field, at: [0, 5, 0.55], order: 3 }); for (let j = 0; j < 48; j++) for (let i = 0; i < 48; i++) { const k = (j * 48 + i) * 4, u = i / 47 - 0.5, v = j / 47 - 0.5, e = clamp(1 - Math.hypot(u, v) * 2.1, 0, 1); mist.data[k] = 238; mist.data[k + 1] = 242; mist.data[k + 2] = 246; mist.data[k + 3] = 175 * e * A.fbm(i * 0.16, j * 0.30, 3, 61); } mist.done();
      // the balloon: a real envelope's outline in gores, a mouth, a wicker basket on wires, a burner
      const bl = K.group(), H = 2.25 * rb, prof = []; for (let i = 0; i <= 40; i++) { const u = i / 40, a = u * Math.PI, w = u < 0.46 ? 0.17 + 0.83 * Math.pow(Math.sin(u / 0.46 * Math.PI / 2), 1.15) : Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.46) / 0.54, 2.3))); void a; prof.push([Math.max(0.0001, w * rb), u * H]); }
      const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; { const x = cv.getContext('2d'), C = ['#D23B2E', '#F3EFE4', '#1F5FB0', '#F2A33A']; for (let i = 0; i < 24; i++) { x.fillStyle = C[i % 4]; x.fillRect(i * 1024 / 24, 0, 1024 / 24 + 1, 512); } x.fillStyle = '#F3EFE4'; x.fillRect(0, 214, 1024, 44); x.fillStyle = '#1F5FB0'; for (let i = 0; i < 48; i++) { x.beginPath(); x.moveTo(i * 1024 / 48, 258); x.lineTo((i + 0.5) * 1024 / 48, 218); x.lineTo((i + 1) * 1024 / 48, 258); x.fill(); } x.strokeStyle = 'rgba(20,24,34,.34)'; x.lineWidth = 2; for (let i = 0; i <= 24; i++) { x.beginPath(); x.moveTo(i * 1024 / 24, 0); x.lineTo(i * 1024 / 24, 512); x.stroke(); } x.lineWidth = 1; for (let j = 0; j < 512; j += 26) { x.beginPath(); x.moveTo(0, j); x.lineTo(1024, j); x.stroke(); } }
      const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; K.sc.trash.push(tx); const env = K.lathe(prof, 'matt', { in: bl, seg: 96, m: { color: '#FFFFFF', map: tx, roughness: 0.62, sheen: 0.4, side: T.DoubleSide, emissive: '#FF9A3C', emissiveMap: tx, emissiveIntensity: 0 } }), vent = K.lathe([[0.0001, 0.004], [rb * 0.20, -0.012]], 'matt', { in: bl, at: [0, 0, H], m: { color: '#3A4452', side: T.DoubleSide } });
      const bz = -0.60, bk = K.group({ in: bl, at: [0, 0, bz] }), wk = K.box([0.17, 0.13, 0.115], 'wood', { in: bk, at: [0, 0, 0.0575], bevel: 0.012, m: { color: '#C58F4E' } }); void wk; for (let i = 0; i < 6; i++) K.tube([[-0.085, -0.066, 0.012 + i * 0.019], [0, -0.0675, 0.012 + i * 0.019], [0.085, -0.066, 0.012 + i * 0.019]], 0.0042, 'wood', { in: bk, steps: 12, seg: 6, m: { color: i % 2 ? '#A9743A' : '#D4A263' } }); K.tube([[-0.088, -0.068, 0.118], [0.088, -0.068, 0.118], [0.088, 0.068, 0.118], [-0.088, 0.068, 0.118]], 0.009, 'rubber', { in: bk, closed: true, tension: 0.05, steps: 80, m: { color: '#5B3A22' } }); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { K.rod([a * 0.08, b * 0.06, 0.118], [a * 0.055, b * 0.045, 0.285], 0.0045, 'aluminium', { in: bk }); K.rod([a * 0.055, b * 0.045, 0.285], [a * rb * 0.12, b * rb * 0.12, -bz], 0.0022, 'chrome', { in: bk }); }); K.box([0.115, 0.095, 0.014], 'steel', { in: bk, at: [0, 0, 0.29], bevel: 0.003 }); [[-0.048, -0.02, '#C8463C', '#E8B48C'], [0.002, 0.016, '#2F7A54', '#8C5A3C'], [0.050, -0.018, '#E0A93A', '#D9A078']].forEach(([x, y, c, skin], i) => { const q = K.group({ in: bk, at: [x, y, 0.060] }); K.lathe([[0, 0], [0.019, 0], [0.021, 0.045], [0.017, 0.066], [0.007, 0.074], [0, 0.075]], 'matt', { in: q, m: { color: c } }); K.sphere(0.0125, 'matt', { in: q, at: [0, 0, 0.092], m: { color: skin } }); K.sphere(0.0132, 'matt', { in: q, at: [0, 0.0025, 0.0955], m: { color: ['#3A2A1E', '#17120E', '#6B4A2C'][i] } }); if (i === 1) K.rod([0.015, 0, 0.058], [0.020, -0.004, 0.165], 0.0055, 'matt', { in: q, m: { color: c } }); }); [-0.025, 0.025].forEach(x => K.cyl(0.018, 0.045, 'chrome', { in: bk, at: [x, 0, 0.297] }));
      const fire = (r, h, c, a) => K.lathe([[0, 0], [r * 0.8, h * 0.06], [r, h * 0.25], [r * 0.7, h * 0.6], [0, h]], new T.MeshBasicMaterial({ color: c, transparent: true, opacity: a, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, side: T.DoubleSide }), { in: bk, at: [0, 0, 0.335], cast: false, order: 7 }), f1 = fire(0.040, 0.40, '#FF9A3C', 0.85), f2 = fire(0.018, 0.22, '#9FC8FF', 0.95);
      const lift = K.arrow('#38B0FF', 0.030), wgt = K.arrow('#FF5C8A', 0.030);
      // the same box of air from inside and from outside: fewer particles, less weight
      const bx = [-1, 1].map(q => { const at = nar ? [q * (rb + 0.12), -0.1, H * 1.0] : [q * (rb + 0.62), -0.1, H * 0.62], a = 0.42; K.box([a, a, a], 'glass', { in: bl, at, m: { opacity: 0.16, side: T.FrontSide }, order: 5, bevel: 0.01 }); K.keep(K.group({ in: bl, at }), a, a, a); if (nar) A.plate(K, 0.56, 0.15, (x, W, h) => { x.fillStyle = 'rgba(11,18,27,.88)'; x.fillRect(0, 0, W, h); x.fillStyle = q < 0 ? '#FFC0A0' : '#A8CCFF'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + h * 0.62 + 'px "IBM Plex Sans",sans-serif'; x.fillText(q < 0 ? 'inside' : 'outside', W / 2, h * 0.54); }, { in: bl, at: [at[0], at[1] - a / 2, at[2] - a / 2 - 0.09], rot: [Math.PI / 2, 0, 0], px: 256 }); return { at, a, sw: K.swarm(80, 0.017, 'glow', { in: bl, m: { color: q < 0 ? '#F2602C' : '#2F6FD8' }, cast: false, seg: 10 }), q }; });
      const px = nar ? rb + 0.42 : rb + 1.42, tp = tape(K, 0.38, 1.7, { at: [px, -0.3, nar ? 0.72 : 0.55] }); K.keep(K.group({ at: [px, -0.3, nar ? 0.72 : 0.55] }), 0.4, 0.05, 1.7); const mI = K.meter('AIR INSIDE', { at: [nar ? -rb - 0.18 : -rb - 1.28, -0.55, -0.62], w: 0.70, h: 0.40, tilt: 0.25 }), mU = K.meter('CLIMBING', { at: [nar ? rb + 0.18 : px - 0.72, -0.55, -0.62], w: 0.70, h: 0.40, tilt: 0.25 });
      return s => {
        const b = s.B, Q = balRates(b, s.p), t = s.ta, zz = b.z * U10, sway = 0.02 * Math.sin(t * 0.7); sky.at((b.z + 14) / 1000, b.t * 0.0025, b.t * 0.0012, t); field.position.z = -zz - 0.605; field.position.x = -b.t * 0.0025 * (b.z > 1 ? 1 : 0); field.visible = b.z < 900; bl.position.z = 0; bl.rotation.x = sway * 0.4; bl.rotation.y = sway; const ak = arrowK(s.p);
        const on = s.p.burner / 1200 * (0.75 + 0.25 * Math.sin(t * 19) * Math.sin(t * 7)); [f1, f2].forEach((f, i) => { f.visible = s.p.burner > 5; f.scale.set(0.5 + 0.6 * on, 0.5 + 0.6 * on, 0.35 + on * (i ? 0.7 : 0.9)); }); env.material.emissiveIntensity = 0.10 * on; vent.position.z = H - (b.vent ? 0.10 : 0);
        const L = Q.lift / G0 / 600, W = s.p.mass / 600; lift.set([0, -rb * 1.02, H * 0.56], [0, -rb * 1.02, H * 0.56 + ak * L]); wgt.set([0, -rb * 1.02, H * 0.56 - 0.02], [0, -rb * 1.02, H * 0.56 - 0.02 - ak * W]);
        if (b.t < 1) { lift.set([0, 0, 1], [0, 0, 1]); wgt.set([0, 0, 1], [0, 0, 1]); } bx.forEach(c => { const n = Math.round((c.q < 0 ? Q.ri : Q.ro) * 52), v = Math.sqrt((c.q < 0 ? b.Tin : Q.To) / 288); for (let i = 0; i < n; i++) { const tri = f => { f = ((f % 2) + 2) % 2; return f < 1 ? f : 2 - f; }, u = k => (tri(hsh(i + (c.q > 0 ? 99 : 0), k) * 2 + t * 0.35 * v * (0.5 + hsh(i, k + 5))) - 0.5) * (c.a - 0.05); c.sw.at(i, c.at[0] + u(1), c.at[1] + u(2), c.at[2] + u(3), 1); } c.sw.done(n); });
        tp.show(b.z, 400, s.won ? 'w' : '', (x, Y, w, h) => { x.fillStyle = s.won ? '#1E8E54' : '#2B6B49'; x.fillRect(0, Y(BAND[1]), w * 0.34, Y(BAND[0]) - Y(BAND[1])); if (Y(0) < h) { x.fillStyle = '#5B4630'; x.fillRect(0, Y(0), w, h - Y(0)); } x.fillStyle = '#EAF1FA'; x.textBaseline = 'middle'; x.textAlign = 'right'; for (let k = Math.max(0, Math.ceil((b.z - 230) / 20) * 20); k <= b.z + 230; k += 20) { const y = Y(k); x.fillRect(w * 0.34, y - 2, w * (k % 100 ? 0.09 : 0.18), 4); if (k % 100 === 0 && y > w * 0.11 && y < h - w * 0.11) { x.font = '700 ' + w * 0.18 + 'px "IBM Plex Sans",sans-serif'; x.fillText(String(k), w * 0.97, y); } } });
        mI.show((b.Tin - 273.15).toFixed(0), '°C', '#FFB27A'); mU.show((b.v < -0.05 ? '−' : '') + Math.abs(b.v).toFixed(1), 'm/s', b.v > 0.05 ? '#7CF0B0' : b.v < -0.05 ? '#FF9FB0' : '#E9F1FA');
      };
    }, { focus: [0, 0, 0.4], radius: 3.4, light: [-0.5, -0.7, 0.6], frame: [[-2.55, -0.6, -0.66], [2.55, 0.4, 2.05]], frameN: [[-1.42, -0.6, -0.90], [1.50, 0.4, 2.22]], view: { theta: -1.57, phi: 0.05 } });
    G.draw(g, S, sc, {});
    const H = 2.25 * rb, lk = R0.lift / G0, bxl = q => nar ? [q * (rb + 0.12), -0.31, H + 0.21] : [q * (rb + 0.62), -0.31, H * 0.62 + 0.21], lit = B.t >= 1, LB = nar ? [] : [{ at: bxl(-1), text: 'air from inside', sub: !lit ? null : R0.ri.toFixed(2) + ' kg in each m³', side: 't', colour: '#FFC0A0' }, { at: bxl(1), text: 'air from outside', sub: !lit ? null : R0.ro.toFixed(2) + ' kg in each m³', side: 't', colour: '#A8CCFF' }]; if (lit) LB.push({ at: [0, -rb, H * 0.56 + arrowK(p) * Math.max(0.1, lk / 600) * 0.55], text: 'lift ' + lk.toFixed(0) + ' kg', side: 'r', r: 6, colour: '#A8DCFF' }, { at: [0, -rb, H * 0.56 - arrowK(p) * p.mass / 600 * 0.55], text: 'weight ' + p.mass + ' kg', side: 'l', r: 6, colour: '#FFB6CC' });
    G.labels(g, S, LB); G.handle(g, S, [0.10, -0.06, -0.31], 'burner', { r: 13 });
    const up = R0.lift / G0 - p.mass, band = B.z >= BAND[0] && B.z <= BAND[1];
    K0.header(g, S.won ? 'Held for a minute between ' + BAND[0] + ' and ' + BAND[1] + ' m: that is flying' : B.t < 1 ? 'Ready on the grass: ' + (B.Tin - 273.15).toFixed(0) + ' °C inside the balloon, ' + p.Tg + ' °C outside' : B.ground && S.lift == null ? (B.vent ? 'As hot as the fabric can stand, and still ' + (-up).toFixed(0) + ' kg too heavy' : 'Still on the ground: the lift is ' + (-up).toFixed(0) + ' kg less than the weight') : B.ground ? 'Down on the grass again: the air inside has cooled to ' + (B.Tin - 273.15).toFixed(0) + ' °C' : B.z < 3 && B.v < 0.6 && B.v > -0.1 ? 'Lifting off: the lift has just passed the weight' : band ? 'In the band at ' + B.z.toFixed(0) + ' m: held for ' + S.held.toFixed(0) + ' of ' + HOLD + ' s' : (B.v > 0.15 ? 'Climbing at ' + B.v.toFixed(1) + ' m/s' : B.v < -0.15 ? 'Sinking at ' + (-B.v).toFixed(1) + ' m/s' : 'Hanging still') + ', ' + B.z.toFixed(0) + ' m up',
      (B.t < 1 ? 'light the burner and leave the ground · then hold the balloon between 400 and 600 m for a minute' : since(B.t) + ' · twelve times faster than life · burner ' + fmtN(p.burner) + ' kW · the two boxes of air are magnified'));
  }

  const PHI0 = 0.10;                                              // the bench is not looked at from below: the room has no ceiling
  function drawStage(S, g) { if ((S.p.setup === 'composition' || S.p.setup === 'ptrho') && S.cam) S.cam.phi = clamp(S.cam.phi, PHI0, 1.3); ({ composition: drawComposition, layers: drawLayers, pressure: drawPressure, ptrho: drawPtrho, rise: drawRise })[S.p.setup](S, g); }
  function along(S, a, b, e) { const G = window.GL3, p = G.at(S, a), q = G.at(S, b), dx = q.x - p.x, dy = q.y - p.y; return clamp(((e.x - p.x) * dx + (e.y - p.y) * dy) / Math.max(1, dx * dx + dy * dy), 0, 1); }
  function onDrag(S, e) {
    const p = S.p; if (e.phase === 'end' || e.phase === 'cancel') { S.held = null; S.grip = false; return; } if (e.phase === 'start') { S.grip = e.id === 'mark'; S.pull = 0; S.held = p.setup === 'ptrho' ? Object.assign({}, p) : null; S.v0 = { probe: p.probe, load: p.load, Tb: p.Tb, burner: p.burner, pump: p.pump }; return; } if (e.phase !== 'move') return; S.pull -= e.dy;
    if (e.id === 'mark' && !S.go) p.mark = Math.round(along(S, [JX - JAR.r, 0, jz(0)], [JX - JAR.r, 0, jz(1)], e) * 100);
    if (e.id === 'probe') p.probe = clamp(Math.round(S.v0.probe + S.pull * 0.35), 0, TOPZ);
    if (e.id === 'pump') p.pump = clamp(Math.round((S.v0.pump - S.pull * 0.8) / 5) * 5, 0, 100);
    if (e.id === 'tilt') { const c = window.GL3.at(S, [S.TX || -0.62, 0, 0.022]); p.tilt = clamp(Math.round(Math.atan2(e.x - c.x, c.y - e.y) * 180 / Math.PI), 0, 45); S.tl = p.tilt; }
    if (e.id === 'load') p.load = clamp(Math.round((S.v0.load - S.pull * 0.35) / 10) * 10, 0, 60);
    if (e.id === 'bath') p.Tb = clamp(Math.round(S.v0.Tb + S.pull * 0.5), 0, 95);
    if (e.id === 'burner') p.burner = clamp(Math.round((S.v0.burner + S.pull * 9) / 20) * 20, 0, 1500);
  }
  function onPointer(S, x, y, down, type) { if (type === 'pointerdown' && kit()) kit().chipHit(S, x, y); }

  /* ============================================================
     THE GRAPHS
     ============================================================ */
  const supN = n => String(n).split('').map(ch => '⁰¹²³⁴⁵⁶⁷⁸⁹'['0123456789'.indexOf(ch)] || (ch === '-' ? '⁻' : ch)).join('');
  const LC = ['#5AA0F0', '#A98BE8', '#7FA8D0', '#F08C6A'];
  const STD0 = {}; const todayCurve = p => { const k = p.lat + p.sun; if (!STD0[k]) { const C = colOf({ lat: p.lat, ozone: 100, sun: p.sun }), out = STD0[k] = []; for (let z = 0; z <= 120; z++) out.push([C.at(z).T - 273.15, z]); } return STD0[k]; };
  const halfOf = C => { let z = 4; while (C.at(z).P > 101325 / 2) z += 0.02; return z; };
  function plot1(S, g) {
    const p = S.p, K = kit();
    if (p.setup === 'composition') {
      const H = S.hist, end = jarEnd(p), u = end > 5400 ? 3600 : 60, soda = p.absorber === 'soda' && S.tj >= end * 0.98, ym = soda ? 0.12 : 32, Kk = K.plotKey(g, [{ c: '#5AB4F0', label: 'jar A' }, { c: '#8FA0B8', label: 'jar B, only air', dash: [4, 3] }].concat(soda ? [] : [{ c: '#F4F6F8', label: 'your mark', dash: [2, 3] }]), soda ? 'zoomed in: the whole jar is 100' : null);
      const P = g.Plot({ xmin: 0, xmax: end / u, ymin: 0, ymax: soda ? ym : 100, pad: { t: Kk.t }, xlabel: u === 60 ? 'minutes' : 'hours', ylabel: 'parts of 100 filled by water', xfmt: v => v.toFixed(end / u < 6 ? 1 : 0), yfmt: v => v.toFixed(soda ? 2 : 0) }).frame(); P.clip(() => { P.line([[0, 0], [S.tj / u, 0]], '#8FA0B8', 1.6, [4, 3]); if (!soda) P.hline(markOf(S), 'rgba(244,246,248,.6)', [2, 3]); P.line(H.map(q => [q[0] / u, q[1]]), '#5AB4F0', 2.6); }); Kk.draw(P); return;
    }
    if (p.setup === 'layers') {
      const ks = Object.keys(S.log).map(Number).sort((a, b) => a - b), F = found(S), oz = p.ozone !== 100 && (S.rode || S.top >= 118), Kk = K.plotKey(g, [{ c: '#FFD0A0', dot: true, label: 'your readings' }].concat(oz ? [{ c: '#8FA0B8', label: 'with today’s ozone' }] : []), g.w < 520 || oz ? null : 'one for each kilometre you passed'), nm = namesOf(S.C), LCn = nm === FOUR ? LC : [LC[0], '#8FA0C0', LC[3]], P = g.Plot({ xmin: -100, xmax: 200, ymin: 0, ymax: TOPZ, pad: { t: Kk.t }, xlabel: 'temperature, °C', ylabel: 'height, km', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.vline(0, 'rgba(201,212,234,.25)', [3, 3]); if (oz) P.line(todayCurve(p), 'rgba(143,160,184,.75)', 2.2); const lay = z => F.filter(b => z > b.z).length; ks.forEach(k => P.dot(S.log[k][0], k, 2.6, LCn[lay(k)])); F.forEach((b, i) => { P.hline(b.z, 'rgba(255,255,255,.35)', [4, 4]); P.tag(198, b.z / 2 + (i ? F[i - 1].z / 2 : 0), nm === FOUR ? nm[i] : i ? 'one long, even middle' : nm[i], LCn[i], 'right', 0); }); if (F.length === nm.length - 1 && F.length) P.tag(198, 109, 'thermosphere', LC[3], 'right', 0); const q = S.C.at(S.z); P.dot(q.T - 273.15, S.z, 5.5, '#FFFFFF', '#0B0F18'); }); Kk.draw(P); return;
    }
    if (p.setup === 'pressure') {
      const hs = Object.keys(S.seen).map(Number).sort((a, b) => a - b), here = Math.round(S.at), Kk = K.plotKey(g, [{ c: '#C9D4EA', dot: true, label: 'heights you have carried it to' }]), P = g.Plot({ xmin: 0, xmax: 9000, ymin: 0, ymax: 800, pad: { t: Kk.t }, xlabel: 'metres above the sea', ylabel: 'mm of mercury', xfmt: v => fmtN(v), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { if (hs.length > 1) P.line(hs.map(h => [h, S.seen[h]]), 'rgba(201,212,234,.5)', 1.4); hs.forEach(h => P.dot(h, S.seen[h], h === here ? 6 : 4, h === here ? '#7CF0B0' : '#C9D4EA', '#0B0F18')); if (hs.length < 3) P.tag(4500, 90, 'carry it higher to fill the graph', '#A9B6D3', 'left', 0); }); Kk.draw(P); return;
    }
    if (p.setup === 'ptrho') {
      const H = S.hist, pin = p.clamp, i = pin ? 3 : 2, ys = H.map(q => q[i]), lo = 0, hi = Math.max(...ys, pin ? 1200 : p.v0) * 1.25, Kk = K.plotKey(g, [{ c: '#FFB27A', label: pin ? 'pressure, hPa' : 'space it takes, mL' }]), P = g.Plot({ xmin: p.bath === 'ln2' ? -200 : 0, xmax: p.bath === 'ln2' ? 50 : 100, ymin: lo, ymax: hi, pad: { t: Kk.t }, xlabel: 'temperature of the air, °C', ylabel: pin ? 'hPa' : 'mL', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { P.line(H.map(q => [q[1], q[i]]), '#FFB27A', 2.6); P.dot(S.g.T - 273.15, pin ? S.g.P / 100 : S.g.V, 5.5, '#FFFFFF', '#0B0F18'); }); Kk.draw(P); return;
    }
    const H = S.hist, tm = Math.max(300, H[H.length - 1][0] * 1.08), zm = Math.max(800, S.high * 1.1), Kk = K.plotKey(g, [{ c: '#7CC7FF', label: 'height, m' }, { c: '#2FA868', box: true, label: 'the band to hold' }]), P = g.Plot({ xmin: 0, xmax: tm / 60, ymin: 0, ymax: zm, pad: { t: Kk.t }, xlabel: 'minutes', ylabel: 'metres', xfmt: v => v.toFixed(0), yfmt: v => fmtN(v) }).frame();
    P.clip(() => { P.area([[0, BAND[1]], [tm / 60, BAND[1]]], BAND[0], 'rgba(47,168,104,.28)'); P.line(H.map(q => [q[0] / 60, q[1]]), '#7CC7FF', 2.6); }); Kk.draw(P);
  }
  function plot2(S, g) {
    const p = S.p, K = kit();
    if (p.setup === 'composition') {
      if (S.tj <= 0) { const P0 = g.Plot({ xmin: 1700, xmax: 2030, ymin: 260, ymax: 440, xlabel: 'year', ylabel: 'carbon dioxide, parts in a million', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); co2Line(P0, p); return; }
      const Kk = K.plotKey(g, [{ c: '#B8C2CC', label: 'carbon dioxide in the world’s air' }]), P = g.Plot({ xmin: 1700, xmax: 2030, ymin: 260, ymax: 440, pad: { t: Kk.t }, xlabel: 'year', ylabel: 'parts in a million', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); co2Line(P, p); Kk.draw(P); return;
    }
    if (p.setup === 'layers') {
      const ks = Object.keys(S.log).map(Number).sort((a, b) => a - b), Kk = K.plotKey(g, [{ c: '#7CF0B0', dot: true, label: 'your readings' }]), sh = P => P / 1013.25 * 100, P = g.Plot({ xmin: 0, xmax: 100, ymin: 0, ymax: 40, pad: { t: Kk.t }, xlabel: 'share of all the air that is above the probe, %', ylabel: 'height, km', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { P.vline(50, 'rgba(201,212,234,.35)', [3, 3]); ks.forEach(k => k <= 40 && P.dot(sh(S.log[k][1]), k, 3, '#7CF0B0')); if (S.z <= 40) P.dot(sh(S.C.at(S.z).P / 100), S.z, 5.5, '#FFFFFF', '#0B0F18'); if (S.top > 6) P.tag(52, 34, 'half of the air is above ' + halfOf(S.C).toFixed(1) + ' km', '#A9B6D3', 'left', 0); }); Kk.draw(P); return;
    }
    if (p.setup === 'pressure') {
      const f0 = flaskOf(nowP(S), 0), f = flaskOf(nowP(S), S.out), Kk = K.plotKey(g, [{ c: '#7CF0B0', label: 'air pumped out so far, g' }]), ym = Math.max(0.5, f0.mAir * 1.15), P = g.Plot({ xmin: 0, xmax: 100, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'share of the air the pump has taken, %', ylabel: 'grams lighter', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(1) }).frame(); P.clip(() => { P.line([[0, 0], [S.out * 100, f0.mAir - f.mNow]], '#7CF0B0', 2.6); P.dot(S.out * 100, f0.mAir - f.mNow, 5, '#FFFFFF', '#0B0F18'); if (S.crushed) P.vline(S.crushed.dP / f0.P * 100, 'rgba(255,150,130,.7)', [3, 3]); if (S.crushed) P.tag(S.crushed.dP / f0.P * 100, ym * 0.9, 'the can gave way', '#FF9682', 'left', 0); }); Kk.draw(P); return;
    }
    if (p.setup === 'ptrho') {
      const H = S.hist, Kk = K.plotKey(g, [{ c: '#FFD0A8', label: 'what a litre of it weighs' }]), P = g.Plot({ xmin: p.bath === 'ln2' ? -200 : 0, xmax: p.bath === 'ln2' ? 50 : 100, ymin: 0, ymax: Math.max(1.5, ...S.hist.map(q => Math.min(5, q[4] * 1.25))), pad: { t: Kk.t }, xlabel: 'temperature of the air, °C', ylabel: 'grams in each litre', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(1) }).frame(); P.clip(() => { P.hline(1.204, 'rgba(201,212,234,.35)', [3, 3]); P.tag(98, 1.204, 'as sealed', '#A9B6D3', 'right', -8); P.line(H.map(q => [q[1], q[4]]), '#FFD0A8', 2.6); P.dot(S.g.T - 273.15, rhoNow(S.g), 5.5, '#FFFFFF', '#0B0F18'); }); Kk.draw(P); return;
    }
    const B = S.B, z = B.z, pts = []; for (let t = 0; t <= 120; t += 4) if (t >= p.Tg - 5) pts.push([t, p.vol * (atmRho(p, z) - atmP(p, z) / (RD * (t + 273.15)))]); const ym = Math.max(p.mass * 1.25, pts[pts.length - 1][1] * 1.1), Kk = K.plotKey(g, [{ c: '#38B0FF', label: 'lift at this height' }, { c: '#FF5C8A', label: 'the weight', dash: [5, 3] }]), P = g.Plot({ xmin: Math.min(0, p.Tg), xmax: 125, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'temperature of the air inside, °C', ylabel: 'kg', xfmt: v => v.toFixed(0), yfmt: v => fmtN(v) }).frame();
    P.clip(() => { if (B.t < 1) { P.tag(60, ym * 0.5, 'light the burner first', '#A9B6D3', 'left', 0); return; } P.line(pts.map(q => [q[0], Math.max(0, q[1])]), '#38B0FF', 2.6); P.hline(p.mass, '#FF5C8A', [5, 3]); P.dot(B.Tin - 273.15, balRates(B, p).lift / G0, 6, '#FFFFFF', '#0B0F18'); }); Kk.draw(P);
  }
  function co2Line(P, p) { P.clip(() => { P.line(CO2_RECORD.filter(q => q[0] >= 1700), '#B8C2CC', 2.4); P.hline(p.co2, 'rgba(255,214,150,.7)', [4, 3]); P.tag(1705, clamp(p.co2, 265, 436), 'the air in your jar', '#FFD696', 'left', -8); }); }

  /* ============================================================
     READOUTS, WORDS, THE EQUATION
     ============================================================ */
  function readouts(S) {
    const p = S.p;
    if (p.setup === 'composition') { const J = jarOf(p, S.tj), on = S.tj > 0, r = J.rise * 100, A0 = moleculesOf(p, 0), A1 = moleculesOf(p, S.tj), cc = co2Left(p, S.tj), pc = k => (J.x[k] * 100).toFixed(1); return [{ label: 'Water risen in A', value: r < 1 ? r.toFixed(2) : r.toFixed(1), unit: 'parts of 100', flag: 'accent' }, ].concat(p.absorber === 'candle' ? [] : [{ label: 'Your mark', value: String(markOf(S)), unit: 'parts of 100', hint: S.go ? 'locked: the jar is closed' : 'set it before you start' }], [{ label: 'Oxygen still in A', value: on ? String(A1.O2) : '?', unit: on ? 'of its ' + A0.O2 + ' molecules' : '', hint: on ? null : 'start the experiment' }, { label: 'Nitrogen still in A', value: on ? String(A1.N2) : '?', unit: on ? 'of its ' + A0.N2 : '' }, { label: 'Carbon dioxide in A', value: on ? (cc < 1 ? '< 1' : fmtN(cc)) : '?', unit: on ? 'for each million at the start' : '' }, { label: 'Water vapour', value: pc('H2O'), unit: '%', hint: 'more when it is warm and damp' }]); }
    if (p.setup === 'layers') { const q = S.C.at(S.z), F = found(S); return [{ label: 'Height of the probe', value: S.z.toFixed(0), unit: 'km', flag: 'accent' }, { label: 'Temperature there', value: (q.T - 273.15).toFixed(0), unit: '°C' }, { label: 'Air pressure there', value: q.P >= 1e4 ? (q.P / 100).toFixed(0) : sig(q.P / 100, 2), unit: 'hPa', hint: 'at the sea: 1013' }, { label: 'Air above the probe', value: 100 * q.P / 101325 >= 0.1 ? (100 * q.P / 101325).toFixed(1) : '< 0.1', unit: '%' }, { label: 'Sunburning rays at the ground', value: uvOf(p).toFixed(1), unit: '× today', hint: p.ozone ? 'ozone soaks up the rest' : 'no ozone to soak them up' }, { label: 'Dark spots on the Sun', value: 'about ' + SPOTS[p.sun], unit: '', hint: 'more spots, stronger rays' }, ].concat(F.length ? [{ label: 'It turned round', value: String(F.length), unit: F.length > 1 ? 'times' : 'time', hint: 'at ' + F.map(b => b.z.toFixed(0)).join(', ') + ' km' }] : []); }
    if (p.setup === 'pressure') { const n = nowP(S), b = baroOf(n), f = flaskOf(n, S.out), c = canOf(n, S.out); return [{ label: 'Air pumped out', value: (S.out * 100).toFixed(0), unit: '%', flag: 'accent' }, { label: 'The flask is lighter by', value: S.out > 0.004 ? (f.mAir - f.mNow).toFixed(2) : '?', unit: S.out > 0.004 ? 'g' : '', hint: S.out > 0.004 ? null : 'start the pump' }, { label: 'Mercury stands', value: (hgOf(n).h * 1000).toFixed(0), unit: 'mm high' }, { label: 'Along the tube', value: (hgOf(n).len * 1000).toFixed(0), unit: 'mm', hint: hgOf(n).full ? 'full to its shut end' : S.tl > 0.5 ? 'tilted ' + S.tl.toFixed(0) + '°' : 'upright' }, { label: 'Air pressure here', value: (b.P / 100).toFixed(0), unit: 'hPa' }, { label: 'Extra push on the can’s side', value: S.used ? (c.push / G0).toFixed(0) : '?', unit: S.used ? 'kg, more outside than in' : '', flag: S.crushed ? 'crit' : null, hint: '16 × 24 cm' }, { label: 'Air on your open hand', value: S.ta > 0.3 ? (b.P * 0.015 / G0).toFixed(0) : '?', unit: S.ta > 0.3 ? 'kg pressing' : '', hint: S.ta > 0.3 ? 'on both sides alike' : null }]; }
    if (p.setup === 'ptrho') { const q = S.g; return [{ label: 'Temperature', value: Tsay(q.T), unit: '°C' }, { label: 'Pressure inside', value: psay(q.P), unit: 'hPa', flag: p.clamp ? 'accent' : null }, { label: 'Space it takes', value: q.V < 10 ? q.V.toFixed(1) : q.V.toFixed(0), unit: 'mL', flag: p.clamp ? null : 'accent' }, { label: 'Mass of the air', value: q.t > 8 ? (q.n * M_AIR * 1000).toFixed(2) : '?', unit: q.t > 8 ? 'g' : '', hint: q.t > 8 ? 'none got in or out' : null }, { label: 'A litre of it weighs', value: gsay(rhoNow(q)), unit: 'g', hint: q.liq >= q.n ? 'its density, now a liquid' : 'its density' }, { label: 'Particles’ speed', value: Math.sqrt(q.T / 293.15).toFixed(2), unit: 'times that at 20 °C' }]; }
    const B = S.B, Q = balRates(B, p), run = B.t >= 1; return [{ label: 'Height', value: B.z.toFixed(0), unit: 'm', flag: 'accent' }, { label: 'Air inside', value: (B.Tin - 273.15).toFixed(0), unit: '°C', flag: B.vent ? 'crit' : null, hint: 'the fabric’s limit is 120 °C' }, { label: 'Air outside', value: (Q.To - 273.15).toFixed(0), unit: '°C' }, { label: 'Lift', value: run ? (Q.lift / G0).toFixed(0) : '?', unit: run ? 'kg' : '', hint: run ? null : 'light the burner' }, { label: 'Lift minus weight', value: run ? (Q.lift / G0 - p.mass > 0 ? '+' : '−') + Math.abs(Q.lift / G0 - p.mass).toFixed(0) : '?', unit: run ? 'kg' : '' }, { label: 'Longest hold in the band', value: S.best.toFixed(0), unit: 's of ' + HOLD, flag: S.won ? 'ok' : null }, { label: 'Left the ground at', value: S.lift ? S.lift.T.toFixed(0) : run ? '–' : '?', unit: S.lift ? '°C inside' : '', hint: S.lift ? 'after ' + since(S.lift.t) : 'not yet' }, { label: 'Propane burned', value: B.fuel.toFixed(1), unit: 'kg' }];
  }
  const PLAIN = {
    candle: 'The water did not rise because the oxygen was used up. The flame warmed the air, some of it bubbled out, and the air that was left shrank as it cooled. More than half of the oxygen was still there when the flame died.',
    composition: 'How far the water rises = how much gas has been taken out of the jar. What is left in the jar is everything that the wool or the lime did not take.',
    layers: 'Air pressure = the weight of all the air above you. The temperature depends on what warms the air at that height: the ground below, ozone in the middle, or the Sun’s strongest rays at the top.',
    pressure: 'The push of the air = the weight of the air above each square centimetre. We do not feel it because the air inside us pushes back just as hard.',
    ptrho: 'For air that is sealed in: warmer means it takes more room, or pushes harder if it cannot. Colder means less room. The same mass in more room means that each litre is lighter.',
    rise: 'Lift = how much air the balloon pushes aside − how much the air inside it weighs. It rises when the lift is more than the weight of everything it carries.'
  };
  function equation(S) {
    const p = S.p;
    if (p.setup === 'composition') { const J = jarOf(p, S.tj), A = air0(p); return 'share of dry air: O<sub>2</sub> ' + (A.x.O2 / (1 - A.x.H2O) * 100).toFixed(2) + ' % → rise = <b>' + (J.rise * 100).toFixed(2) + '</b> parts of 100; ρ<sub>air</sub> = <i>PM</i>/<i>RT</i> = <b>' + A.rho.toFixed(3) + ' kg/m³</b>'; }
    if (p.setup === 'layers') { const a = S.C.at(S.z), b = S.C.at(Math.min(119, S.z + 1)); return 'd<i>T</i>/d<i>z</i> here = <b>' + (b.T - a.T).toFixed(1) + ' °C per km</b>; d<i>P</i>/d<i>z</i> = −ρ<i>g</i>, ρ = <i>P</i>/<i>R</i><sub>d</sub><i>T</i> = <b>' + sig(a.P / (RD * a.T), 3) + ' kg/m³</b>'; }
    if (p.setup === 'pressure') { const b = baroOf(nowP(S)); return '<i>h</i> = <i>P</i>/ρ<i>g</i> = ' + fmtN(b.P) + ' Pa ÷ (13,595 × 9.81) = <b>' + (b.h * 1000).toFixed(0) + ' mm</b>; force on the can = Δ<i>P</i> × <i>A</i> = <b>' + canOf(nowP(S), S.out).push.toFixed(0) + ' N</b>'; }
    if (p.setup === 'ptrho') { const q = S.g; return '<i>PV</i> = <i>nRT</i>: ' + psay(q.P) + ' hPa × ' + q.V.toFixed(1) + ' mL ÷ (' + (q.n * 1000).toFixed(3) + ' mmol × ' + q.T.toFixed(1) + ' K) = <b>' + (q.P * q.V * 1e-6 / q.n / q.T).toFixed(3) + ' J/(mol·K)</b>'; }
    const Q = balRates(S.B, p); return 'lift = <i>V</i>(ρ<sub>out</sub> − ρ<sub>in</sub>) = ' + fmtN(p.vol) + ' m³ × (' + Q.ro.toFixed(3) + ' − ' + Q.ri.toFixed(3) + ') kg/m³ = <b>' + (Q.lift / G0).toFixed(0) + ' kg</b>';
  }
  const EQ_NOTE = S => ({
    composition: 'The stage counts 100 molecules of dry air; the jar stands over water, so a little water vapour is mixed in besides. The small push of the raised water, half a hundredth of the air’s, is left out. The candle figures follow Birk and Lawson (1999): most of the rise comes from hot air that bubbled out before the flame died.',
    layers: 'This follows the U.S. Standard Atmosphere of 1976 up to 120 km, with the tropopause moved to 17 km over the tropics and 8 km near the poles. How much the ozone and the Sun’s mood change it is an estimate. Up at 120 km the few particles move very fast, so the temperature is high, but there are so few that they would not warm your hand. The names: troposphere, stratosphere, mesosphere, thermosphere.',
    pressure: 'The flask on the balance floats a little in the air around it, just as much as the air inside it weighs, so an open flask reads the same at every height. Heights follow the standard atmosphere. The can gives way when the air outside pushes about 400 hPa harder than the air inside; real tins differ. Mercury is poisonous, so today’s barometers use a sealed metal box instead.',
    ptrho: 'Temperature here is counted from absolute zero, in kelvin: 20 °C is 293 K. At a steady pressure the space grows in step with it. Each kilogram on this piston adds about ' + (G0 / SYR.A / 100).toFixed(1) + ' hPa. Liquid nitrogen boils at −196 °C. In it air first shrinks as the gas law says, and near −191 °C it turns to liquid, which the gas law does not cover. How fast that goes is an estimate.',
    rise: 'Densities come from the gas law at the balloon’s height. The envelope loses heat through its fabric at 5.5 watts for each square metre and degree. At 120 °C the vent at the top opens, as a real fabric must not get hotter.'
  })[S.p.setup];

  /* ============================================================
     PREDICT FIRST
     ============================================================ */
  const riseEnd = p => jarOf(p, jarEnd(p)).rise * 100;
  const fly = (p, b) => { const q = Object.assign({}, p, b == null ? {} : { burner: b }), k = [q.burner, q.mass, q.vol, q.Tg].join(); if (fly.k !== k) { fly.k = k; fly.v = liftOff(q); } return fly.v; };
  const O2left = S => [moleculesOf(S.p, 1e4).O2, moleculesOf(S.p, 0).O2];
  const asked = S => S.held || S.p;                                // while a ring is being dragged the question stays as it was
  const hot = (z, q, b) => q.at(z).T - b.at(z).T;
  const PREDICT = {
    composition: { ask: S => S.p.absorber === 'candle' ? 'A candle burns in a jar shut off by water, until it goes out. How much of the jar’s oxygen will still be there?' : (S.p.absorber === 'iron' ? 'The wool in jar A will rust, and rusting takes oxygen out of the air. ' : 'The lime in jar A takes carbon dioxide out of the air. ') + 'How far up will the water climb? Drag the gold ring there, then choose.', options: S => S.p.absorber === 'candle' ? [{ v: 'none', label: 'None of it' }, { v: 'little', label: 'Less than half' }, { v: 'more', label: 'More than half' }] : [{ v: 'no', label: 'Too little to see' }, { v: 'fifth', label: 'About a fifth' }, { v: 'half', label: 'About half' }, { v: 'top', label: 'Nearly to the top' }], about: S => S.p.absorber,
      now: S => S.p.absorber === 'candle' ? 'Count the red pairs in jar A: they are the oxygen.' : 'Jar A is closed and your mark is locked. Watch the water.', answer: S => { if (S.p.absorber === 'candle') { const [a, b] = O2left(S), f = a / b; return f < 0.05 ? 'none' : f < 0.5 ? 'little' : 'more'; } const r = riseEnd(S.p); return r < 1 ? 'no' : r < 34 ? 'fifth' : r < 70 ? 'half' : 'top'; }, done: S => S.tj >= jarEnd(S.p) * 0.98, why: S => { if (S.p.absorber === 'candle') { const [a, b] = O2left(S); return a + ' of its ' + b + ' oxygen molecules are still there: the flame used some, and a few bubbled out with the hot air. The water rose because the air that was left shrank as it cooled.'; } return S.p.absorber === 'iron' ? 'Only the oxygen was taken: 21 of the 100 molecules. Nearly all the rest is nitrogen, and it does not make iron rust.' : 'Carbon dioxide is about ' + S.p.co2 + ' molecules in every million, so taking it all out leaves the jar almost as full as before.'; } },
    layers: { ask: S => S.p.ozone === 100 || !S.rode0 ? (S.p.ozone === 100 ? '' : 'This air has ' + (S.p.ozone ? S.p.ozone + ' % of today’s ozone. ' : 'no ozone. ')) + 'The probe will climb from the ground to the edge of space. What will happen to the temperature on the way?' : 'The pale curve on the graph is the air with today’s ozone. This air has ' + (S.p.ozone ? S.p.ozone + ' % as much' : 'none') + '. Which part of the curve will change most?', options: S => S.p.ozone === 100 || !S.rode0 ? [{ v: 'cold', label: 'Colder all the way' }, { v: 'hot', label: 'Warmer all the way, nearer the Sun' }, { v: 'turn', label: 'It changes direction on the way' }] : [{ v: 'low', label: 'The lowest 10 km' }, { v: 'mid', label: 'The warm part, near 50 km' }, { v: 'top', label: 'The very top' }, { v: 'same', label: 'None of it' }], about: S => [S.p.lat, S.p.ozone].join(), now: 'Pull the probe up to 120 km. Watch where the thermometer turns round.',
      answer: S => { if (S.p.ozone === 100 || !S.rode0) return found(S).length ? 'turn' : 'cold'; const b = colOf(Object.assign({}, S.p, { ozone: 100 })), d = [['low', 5], ['mid', 48], ['top', 118]].map(([k, z]) => [k, Math.abs(hot(z, S.C, b))]).sort((x, y) => y[1] - x[1])[0]; return d[1] < 1 ? 'same' : d[0]; }, done: S => S.top >= 118,
      why: S => { const F = found(S); if (S.p.ozone !== 100 && S.rode0) return 'Ozone soaks up the Sun’s ultraviolet light and warms the air around it. With ' + (S.p.ozone < 100 ? 'less' : 'more') + ' of it, the air at 48 km is ' + Math.abs(hot(48, S.C, colOf(Object.assign({}, S.p, { ozone: 100 })))).toFixed(0) + ' °C ' + (S.p.ozone < 100 ? 'colder' : 'warmer') + ', and ' + (S.p.ozone < 100 ? 'more' : 'less') + ' of that light reaches the ground.'; if (F.length < 3) return 'It cooled to ' + F[0].z.toFixed(0) + ' km, stayed even for a long way, and warmed again near the top. The pale curve is the air with today’s ozone: its warm middle is missing here.'; return 'It turned round at ' + F.map(b => b.z.toFixed(0)).join(', ') + ' km. The ground warms the lowest air, ozone warms the air near ' + F[1].z.toFixed(0) + ' km by soaking up ultraviolet light, and the thin air at the top soaks up the Sun’s strongest rays.'; } },
    pressure: { ask: S => kindOf(S) === 'can' ? 'The table is about to go up to ' + fmtN(Q0(S).alt) + ' m, where the air is thin. Then the pump will take air out of the tin can. What will happen to the can?' : kindOf(S) === 'carry' ? 'The mercury stands 760 mm high at the sea. The table is about to be carried up a mountain. How will the mercury stand there?' : kindOf(S) === 'tilt' ? 'The tube of mercury is about to be tilted. How high will the mercury stand then, measured straight up?' : Q0(S).pump ? 'The pump is about to take air out of the flask. What will the balance show?' : 'The pump is set to take no air out of the flask. What will the balance show?', options: S => kindOf(S) === 'can' ? [{ v: 'crush', label: 'It will be crushed' }, { v: 'hold', label: 'It will hold its shape' }, { v: 'burst', label: 'It will swell' }] : kindOf(S) === 'weigh' ? [{ v: 'less', label: 'Less than before' }, { v: 'same', label: 'Just the same' }, { v: 'more', label: 'More than before' }] : [{ v: 'less', label: 'Lower' }, { v: 'same', label: 'Just as high' }, { v: 'more', label: 'Higher' }], about: S => kindOf(S) + S.p.flask,
      answer: S => { const n = nowP(S); if (kindOf(S) === 'can') return S.crushed ? 'crush' : 'hold'; if (kindOf(S) !== 'weigh') { const d = hgOf(n).h - baroOf(Object.assign({}, n, { alt: 0 })).h; return d < -0.004 ? 'less' : d > 0.004 ? 'more' : 'same'; } const f = flaskOf(n, S.out); return f.mAir - f.mNow >= 0.01 ? 'less' : 'same'; }, done: S => S.ta > 2 && S.at === S.p.alt && Math.abs(S.tl - S.p.tilt) < 0.1 && (kindOf(S) === 'carry' || kindOf(S) === 'tilt' || Math.abs(S.out - S.p.pump / 100) < 0.004),
      why: S => { const n = nowP(S), q = hgOf(n); if (kindOf(S) === 'can') return S.crushed ? 'Even here the air outside pushed ' + (S.crushed.dP / 100).toFixed(0) + ' hPa harder than the air left inside, and that is more than the tin can stand.' : 'At ' + fmtN(S.at) + ' m the air pushed with only ' + (baroOf(n).P / 100).toFixed(0) + ' hPa, against 1013 at the sea. Even with the can almost empty that was not enough to fold the tin.'; if (kindOf(S) === 'carry') return S.at > 40 ? 'It stands ' + (q.h * 1000).toFixed(0) + ' mm high. Much of the air is below the table now, so less air presses on the dish.' : 'The table has not gone up, so the same air presses on the dish.'; if (kindOf(S) === 'tilt') return q.full ? 'The tube is full to its shut end, and too short to reach 760 mm at this tilt.' : 'The mercury runs further along the tube, but it stands just as high. Only the height matters, because the air holds up the weight above the dish.'; const f = flaskOf(n, S.out), d = f.mAir - f.mNow; return d >= 0.01 ? 'Air is stuff, and it has mass: ' + d.toFixed(2) + ' g left the flask.' + (S.crushed ? ' And the can beside it shows that air pushes: with little air inside to push back, the air outside crushed it.' : '') : 'The pump took nothing out, so nothing changed.'; } },
    ptrho: { ask: S => { const p = asked(S); return fmtN(p.v0) + ' mL of air is sealed in at 20 °C' + (p.load ? ', and ' + p.load + ' kg is put on the piston' : '') + (p.clamp ? ' and the piston is pinned' : '') + (p.bath === 'ln2' ? '. The bath is liquid nitrogen, at −196 °C' : '. The bath is at ' + p.Tb + ' °C') + (Math.abs(p.pout - 1013) > 1 && !p.clamp ? ', and the air outside pushes with ' + p.pout + ' hPa' : '') + (p.bath === 'ln2' && !p.clamp ? '. How much room will the air take in the end?' : '. What will the sealed air do?'); },
      options: S => asked(S).clamp ? [{ v: 'more', label: 'Push harder' }, { v: 'less', label: 'Push less hard' }, { v: 'same', label: 'Push just the same' }] : asked(S).bath === 'ln2' ? [{ v: 'same', label: 'The same room' }, { v: 'half', label: 'About half' }, { v: 'quarter', label: 'About a quarter' }, { v: 'none', label: 'Almost none' }] : [{ v: 'more', label: 'Take more room' }, { v: 'less', label: 'Take less room' }, { v: 'same', label: 'Take the same room' }], about: S => { const p = asked(S); return [p.Tb, p.load, p.v0, p.clamp, p.pout, p.bath].join(); },
      answer: S => { if (S.p.bath === 'ln2') return S.p.clamp ? 'less' : 'none'; const g = syrStart(S.p); g.on = 1; g.T = S.p.Tb + 273.15; syrEq(g, S.p); const f = S.p.clamp ? g.P / 101325 : g.V / S.p.v0; return f > 1.01 ? 'more' : f < 0.99 ? 'less' : 'same'; }, done: S => !S.held && S.ta > 4 && (S.p.bath === 'ln2' && !S.p.clamp ? S.g.liq >= S.g.n : Math.abs(S.g.T - bathK(S.p)) < 0.6),
      why: S => { const q = S.g, dT = q.T - 293.15, w = dT > 1 ? 'Its particles move faster and hit harder' : dT < -1 ? 'Its particles move more slowly and hit less hard' : 'Its particles move just as fast as before', f = q.V / S.p.v0, r = ' The mass is the same, so a litre of it now weighs ' + gsay(rhoNow(q)) + ' g, not 1.20.'; if (S.p.bath === 'ln2' && !S.p.clamp) return 'First it shrank to about a quarter, as its particles slowed down. Then they were too slow to stay apart: they stuck together as a liquid. All ' + (q.n * M_AIR * 1000).toFixed(1) + ' g of the air is still there, in ' + q.V.toFixed(1) + ' mL. Air is mostly empty space.'; if (S.p.clamp) return Math.abs(dT) <= 1 ? w + ', in the same space, so they push just as hard.' : w + ', and the pinned piston cannot move.' + (S.p.bath === 'ln2' ? ' With so little push the particles stay too far apart to turn into a liquid here.' : ''); if (Math.abs(f - 1) < 0.01) return Math.abs(dT) <= 1 ? w + ', and nothing new pushes on the piston. So it stays where it is.' : w + ', but the change in the push from outside just makes up for it.'; return (S.p.load || Math.abs(S.p.pout - 1013) > 1 ? w + (S.p.load ? ', and the weights push the piston in' : S.p.pout < 1013 ? ', and the air outside pushes less' : ', and the air outside pushes more') + '. The piston stops where the pushes balance.' : w + ', so the piston moves until the pushes balance.') + r; } },
    rise: { ask: S => 'The balloon and all it carries weigh ' + fmtN(S.p.mass) + ' kg, on a ' + S.p.Tg + ' °C day. The burner is lit' + (Q0(S).burner < 100 ? ', but only just' : ', at ' + fmtN(Q0(S).burner) + ' kW') + '. When will it leave the ground?', options: [{ v: 'now', label: 'As soon as the flame is lit' }, { v: 'warm', label: 'Only when the air inside is much hotter' }, { v: 'never', label: 'It never will' }], about: S => [S.p.mass, S.p.vol, S.p.Tg].join(),
      answer: S => S.lift ? (S.lift.t < 10 ? 'now' : 'warm') : S.B.t > 1 ? 'never' : (t => t == null ? 'never' : t < 10 ? 'now' : 'warm')(fly(S.p, Q0(S).burner)), done: S => S.lift != null || (S.B.vent && S.B.ground) || (S.B.t > 420 && fly(S.p) == null),
      why: S => S.lift ? (S.lift.t < 10 ? 'So big a balloon with so small a load weighed less than the air it pushed aside almost at once.' : 'It left at ' + S.lift.T.toFixed(0) + ' °C inside. Until then the air it pushed aside did not outweigh the air inside and the ' + fmtN(S.p.mass) + ' kg it carries.') + ' Now hold it in the green band: the burner answers late.' : S.B.vent ? 'Even at the fabric’s limit of 120 °C the lift is less than the weight. Carry less, or take a bigger balloon, or fly on a colder day.' : 'The flame is too weak: the balloon loses heat through its skin as fast as the flame gives it.' }
  };
  /* a result, once reached, is never taken back: the first answer and its reason stand until the experiment is set up again */
  Object.keys(PREDICT).forEach(k => { const P = PREDICT[k], { answer, done, why } = P, has = S => S.fin && S.fin.k === k; P.done = S => { if (has(S)) return true; if (!done(S)) return false; S.fin = { k, a: answer(S), w: why(S) }; return true; }; P.answer = S => has(S) ? S.fin.a : answer(S); P.why = S => has(S) ? S.fin.w : why(S); });

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const is = v => S => S.p.setup === v;
  L.register({
    id: 'g6d-atmosphere',
    grade: 6, unit: '6D', topics: ['D2'],
    subject: 'earth',
    name: 'The Atmosphere Column',
    chapter: 'Water, Atmosphere and Weather',
    exams: ['NGSS MS-ESS2-6 (foundation)', 'NGSS MS-PS1-4', 'CAST'],
    weight: 'Core',
    is3D: true, bloom: false,
    autoplay: true,
    stageHint: S => ({ composition: S.p.absorber === 'candle' ? 'Count the red pairs: oxygen' : S.go ? 'Mark locked: press Reset to set it again' : 'Gold ring: set your mark', layers: 'Drag the probe up or down', pressure: 'Gold rings: the pump, the tilt of the tube', ptrho: S.p.bath === 'ln2' ? 'Gold ring: the weights' : 'Gold rings: the weights, the heater', rise: 'Gold ring: pull the flame up or down' })[S.p.setup] + ' · drag to turn',
    predict: PREDICT,
    plain: S => PLAIN[S.p.setup === 'composition' && S.p.absorber === 'candle' ? 'candle' : S.p.setup],
    lede: 'You live at the bottom of an ocean of air. Find out what is in it, with <b>a jar and some rusting wool</b>. Ride a probe to <b>the edge of space</b> and watch the sky turn black. Weigh air, and let it <b>crush a can</b>. Heat it, squeeze it, and freeze it until it <b>turns to liquid</b>. Then use what you know to <b>fly a balloon</b>.',

    params: preset({}),
    presets: [
      { name: 'Rusting wool in a jar', params: preset({}) },
      { name: 'Soda lime in a jar', params: preset({ absorber: 'soda' }) },
      { name: 'A candle in a jar', params: preset({ absorber: 'candle' }) },
      { name: 'A cold room: slow rust', params: preset({ T: 5 }) },
      { name: 'From the ground up', params: preset({ setup: 'layers' }) },
      { name: 'Straight to 120 km', params: preset({ setup: 'layers', probe: 120 }) },
      { name: 'Over the tropics', params: preset({ setup: 'layers', lat: 'tropics', probe: 120 }) },
      { name: 'A sky without ozone', params: preset({ setup: 'layers', ozone: 0, probe: 120 }) },
      { name: 'Pump out a flask and a can', params: preset({ setup: 'pressure' }) },
      { name: 'A ten-litre flask', params: preset({ setup: 'pressure', flask: 10000 }) },
      { name: 'Carry the barometer up Everest', params: preset({ setup: 'pressure', alt: 8849, pump: 0 }) },
      { name: 'Pump the can out on Everest', params: preset({ setup: 'pressure', alt: 8849 }) },
      { name: 'Tilt the tube', params: preset({ setup: 'pressure', tilt: 30, pump: 0 }) },
      { name: 'Heat the sealed air', params: preset({ setup: 'ptrho' }) },
      { name: 'Ice in the bath', params: preset({ setup: 'ptrho', Tb: 0 }) },
      { name: 'Pile on 60 kg', params: preset({ setup: 'ptrho', Tb: 20, load: 60 }) },
      { name: 'A bath of liquid nitrogen', params: preset({ setup: 'ptrho', bath: 'ln2' }) },
      { name: 'Pin the piston, then heat', params: preset({ setup: 'ptrho', clamp: true }) },
      { name: 'Carried up a mountain', params: preset({ setup: 'ptrho', Tb: 20, pout: 800 }) },
      { name: 'A cool morning', params: preset({ setup: 'rise' }) },
      { name: 'A hot afternoon', params: preset({ setup: 'rise', Tg: 35 }) },
      { name: 'Twice the load', params: preset({ setup: 'rise', mass: 1200 }) },
      { name: 'A small flame', params: preset({ setup: 'rise', burner: 300 }) }
    ],

    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'Jar A', when: is('composition'), items: [
        { key: 'absorber', type: 'select', label: 'Put in jar A', restructure: true, rebuild: true, options: [{ value: 'iron', label: 'damp iron wool' }, { value: 'soda', label: 'soda lime' }, { value: 'candle', label: 'a lit candle' }] },
        { key: 'mark', when: S => S.p.absorber !== 'candle', label: 'Your mark (set it before you start)', min: 0, max: 100, step: 1, unit: 'parts of 100', fmt: v => (+v).toFixed(0), display: true },
        { key: 'T', label: 'Room', min: 5, max: 35, step: 1, unit: '°C', fmt: v => (+v).toFixed(0), restructure: true },
        { key: 'co2', label: 'Carbon dioxide in the air', min: 180, max: 1000, step: 10, unit: 'in a million', restructure: true }] },
      { group: 'The probe', when: is('layers'), items: [{ key: 'probe', label: 'Send the probe to', min: 0, max: 120, step: 1, unit: 'km', fmt: v => (+v).toFixed(0) }] },
      { group: 'The air it climbs through', when: is('layers'), items: [
        { key: 'lat', type: 'select', label: 'Launched from', restructure: true, options: [{ value: 'tropics', label: 'the tropics' }, { value: 'mid', label: 'halfway to a pole' }, { value: 'polar', label: 'near a pole' }] },
        { key: 'ozone', label: 'Ozone', min: 0, max: 150, step: 5, unit: '% of today', restructure: true },
        { key: 'sun', type: 'select', label: 'The Sun is', restructure: true, options: [{ value: 'quiet', label: 'quiet' }, { value: 'average', label: 'average' }, { value: 'active', label: 'stormy' }] }] },
      { group: 'The pump', when: is('pressure'), items: [
        { key: 'pump', label: 'Take out', min: 0, max: 100, step: 5, unit: '% of the air', fmt: v => (+v).toFixed(0) },
        { key: 'flask', label: 'Flask', min: 1000, max: 10000, step: 1000, unit: 'mL', restructure: true }] },
      { group: 'The barometer', when: is('pressure'), items: [
        { key: 'alt', label: 'Carry the table up to', min: 0, max: 8850, step: 50, unit: 'm' },
        { key: 'tilt', label: 'Tilt the tube', min: 0, max: 45, step: 1, unit: '°', fmt: v => (+v).toFixed(0) },
        { key: 'wx', label: 'Weather: pressure above normal', min: -50, max: 40, step: 1, unit: 'hPa', fmt: v => (+v).toFixed(0), restructure: true }] },
      { group: 'The sealed air', when: is('ptrho'), items: [
        { key: 'bath', type: 'select', label: 'Bath of', restructure: true, rebuild: true, options: [{ value: 'water', label: 'water' }, { value: 'ln2', label: 'liquid nitrogen, −196 °C' }] },
        { key: 'Tb', when: S => S.p.bath !== 'ln2', label: 'Water bath', min: 0, max: 95, step: 1, unit: '°C', fmt: v => (+v).toFixed(0) },
        { key: 'load', label: 'Weights on the piston', min: 0, max: 60, step: 10, unit: 'kg', fmt: v => (+v).toFixed(0) },
        { key: 'clamp', type: 'toggle', label: 'Pin the piston', restructure: true },
        { key: 'v0', label: 'Sealed in at 20 °C', min: 1200, max: 2200, step: 100, unit: 'mL', restructure: true },
        { key: 'pout', label: 'Air outside pushes with', min: 800, max: 1040, step: 1, unit: 'hPa' }] },
      { group: 'The flame', when: is('rise'), items: [{ key: 'burner', label: 'Burner', min: 0, max: 1500, step: 20, unit: 'kW' }] },
      { group: 'The balloon and the day', when: is('rise'), items: [
        { key: 'mass', label: 'Balloon, basket and people', min: 300, max: 1300, step: 20, unit: 'kg', restructure: true },
        { key: 'vol', label: 'Air it holds', min: 1200, max: 5000, step: 100, unit: 'm³', restructure: true },
        { key: 'Tg', label: 'Air at the ground', min: -10, max: 40, step: 1, unit: '°C', fmt: v => (+v).toFixed(0), restructure: true }] }
    ],

    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ composition: 'The water in both jars', layers: 'Your readings: temperature', pressure: 'The barometer at each height', ptrho: S.p.clamp ? 'Push against temperature' : 'Room against temperature', rise: 'Your flight' })[S.p.setup], draw: plot1 },
      { title: S => ({ composition: 'Carbon dioxide in the world’s air', layers: 'Your readings: how much air is left above', pressure: 'What the flask has lost', ptrho: 'What a litre of it weighs', rise: 'Lift against the air inside' })[S.p.setup], draw: plot2 }
    ],
    readouts, equation, eqNote: EQ_NOTE,

    problems: [
      { source: 'CAST pattern · analysing data', params: preset({ mark: 21 }),
        q: 'Dry air is 78 % nitrogen, 21 % oxygen and 1 % other gases. Rusting takes all the oxygen out of 100 mL of air. How many millilitres of gas are left?',
        predict: { label: 'Gas left', unit: 'mL', tol: 0.02 }, measure: S => 100 * (1 - jarOf(S.p, 1e7).rise),
        working: '100 − 21 = <b>79 mL</b>. The water climbs into the other 21 mL.' },
      { source: 'CAST pattern · small amounts', params: preset({ absorber: 'soda' }),
        q: 'Carbon dioxide is 420 molecules in every million. How many are there in 10,000 molecules of air?',
        predict: { label: 'Carbon dioxide molecules', unit: '', tol: 0.03 }, measure: S => S.p.co2 / 100,
        working: '10,000 is a hundredth of a million, and 420 ÷ 100 = <b>4.2</b>, about 4 in every 10,000.' },
      { source: 'U.S. Standard Atmosphere · rates', params: preset({ setup: 'layers', probe: 11 }),
        q: 'The ground is at 15 °C, and the air cools by 6.5 °C for every kilometre up. How cold is it at 11 km?',
        predict: { label: 'Temperature at 11 km', unit: '°C', tol: 0.02 }, measure: S => colOf(S.p).at(11).T - 273.15,
        working: '6.5 × 11 = 71.5, and 15 − 71.5 = <b>−56.5 °C</b>.' },
      { source: 'CAST pattern · reading an instrument', params: preset({ setup: 'layers', probe: 6 }),
        q: 'At the sea the air pressure is 1,013 hPa. The probe reads 505 hPa at 5.5 km. What percentage of the air is above it?',
        predict: { label: 'Air above the probe', unit: '%', tol: 0.03 }, measure: S => 100 * colOf(S.p).at(5.5).P / 101325,
        working: '505 ÷ 1,013 = 0.50: <b>50 %</b>. Half of all the air lies in the lowest 5.5 km.' },
      { source: 'CAST pattern · air has mass', params: preset({ setup: 'pressure', flask: 5000, pump: 100 }),
        q: 'A litre of air has a mass of 1.2 g. A classroom holds 180,000 litres of air. How many kilograms is that?',
        predict: { label: 'Air in the classroom', unit: 'kg', tol: 0.04 }, measure: () => airOf({ co2: 420, hum: 50, T: 20, press: 1013.25 }).rho * 180,
        working: '180,000 × 1.2 g = 216,000 g = <b>216 kg</b>: as much as three or four adults.' },
      { source: 'CAST pattern · reading a graph', params: preset({ setup: 'pressure', alt: 3000, pump: 0 }),
        q: 'The mercury stands 760 mm high at the sea. Carry the table to 3,000 m. How many millimetres lower does it stand there?',
        predict: { label: 'Drop of the mercury', unit: 'mm', tol: 0.03 }, measure: S => (baroOf(Object.assign(baroP(S.p), { alt: 0 })).h - baroOf(baroP(S.p)).h) * 1000,
        working: 'It stands at 526 mm, and 760 − 526 = <b>234 mm</b> lower: nearly a third of the air is below you.' },
      { source: 'NGSS MS-PS1-4 · particles and pressure', params: preset({ setup: 'ptrho', Tb: 80 }),
        q: '2,000 mL of air is heated from 20 to 80 °C and swells to 2,400 mL. Its mass stays 2.40 g. What does one litre (1,000 mL) of the hot air weigh?',
        predict: { label: 'A litre of the hot air', unit: 'g', tol: 0.03 }, measure: S => { const g0 = syrStart(S.p); g0.on = 1; g0.T = S.p.Tb + 273.15; syrEq(g0, S.p); return syrRho(g0); },
        working: '2.40 g in 2,400 mL is 0.001 g in each millilitre, so 1,000 mL weighs <b>1.00 g</b>. At 20 °C it weighed 1.20 g.' },
      { source: 'CAST pattern · why warm air rises', params: preset({ setup: 'rise', Tg: 15 }),
        q: 'Outside, a cubic metre of air weighs 1.23 kg. Inside the balloon, at 100 °C, it weighs 0.95 kg. The balloon holds 2,800 m³. How many kilograms can the air lift?',
        predict: { label: 'Lift', unit: 'kg', tol: 0.04 }, measure: S => S.p.vol * (atmRho(S.p, 0) - atmP(S.p, 0) / (RD * 373.15)),
        working: '1.23 − 0.95 = 0.28 kg for each cubic metre, and 2,800 × 0.28 = <b>784 kg</b>: balloon, basket, fuel and people.' }
    ],

    walkthrough: [
      { title: 'What is air made of?', live: true, ask: 'Drag the gold ring to where you think the water will stop. Then press Play and let the wool rust until it is done. Is the jar then empty, half empty, or still mostly full?', reveal: 'Still mostly full. Only about 21 of every 100 molecules were oxygen. The 78 of nitrogen and 1 of argon stay.', params: preset({}) },
      { title: 'The candle trick', ask: 'A candle goes out in a shut jar, and water rises. Has it used up all the oxygen?', reveal: 'No. More than half of its oxygen is still there when it goes out. The water rises because some hot air bubbled out at first, and the rest shrank as it cooled.', params: preset({ absorber: 'candle' }) },
      { title: 'The way up', ask: 'The probe is sent to 120 km. Where do you think the coldest air will be: at the top, or somewhere on the way?', reveal: 'On the way, near 85 km, at about −86 °C. The air cools, warms, cools and warms again. Each turn is the edge of a layer.', params: preset({ setup: 'layers', probe: 120 }) },
      { title: 'What does ozone do?', ask: 'Today’s air has a warm part near 50 km, with colder air below and above it. In this sky there is no ozone. Will the warm part still be there?', reveal: 'No. The warm part is gone, and the air stays cold and even for 80 km. Ozone soaks up the Sun’s ultraviolet light and warms the stratosphere. It also shields everything alive below.', params: preset({ setup: 'layers', ozone: 0, probe: 120 }) },
      { title: 'A can without air', ask: 'The pump takes the air out of a tin can. What will push its sides in?', reveal: 'The air outside. It was pushing all along, but the air inside pushed back. Nothing sucks: a vacuum has nothing to pull with.', params: preset({ setup: 'pressure' }) },
      { title: 'The air above you', ask: 'The table is about to be carried from the sea to the height of Mount Everest. Will the mercury then stand higher or lower than 760 mm?', reveal: 'Lower: about 236 mm. Two thirds of the air is now below the table, so less of it presses on the dish.', params: preset({ setup: 'pressure', alt: 8849, pump: 0 }) },
      { title: 'Heat, room and weight', ask: 'Sealed air is heated and the piston can slide. Will the air weigh more, less, or the same?', reveal: 'The same: nothing got in or out. But it spreads into more room, so <b>each litre</b> of it is lighter. That is why warm air floats.', params: preset({ setup: 'ptrho' }) },
      { title: 'How little room can air take?', ask: 'Now the bath is liquid nitrogen, at −196 °C. The two litres of air will shrink. Will they stop at a half, at a quarter, or go on?', reveal: 'They go on. At about a quarter the particles are so slow that they stick together, and the air turns to liquid: two litres become less than a teaspoon. Every particle is still there. The rest was empty space.', params: preset({ setup: 'ptrho', bath: 'ln2' }) },
      { title: 'Does heat rise?', ask: 'The burner is lit now. Will the balloon go up at once? If not, what is it waiting for?', reveal: 'Heat does not lift it. The air outside does, by pushing up under air that weighs less. The air inside must first get hot enough, and so light enough, to make up for the basket and the people.', params: preset({ setup: 'rise' }) }
    ],

    quiz: [
      { q: 'Most of the air is', options: ['oxygen', 'nitrogen', 'carbon dioxide', 'water vapour'], answer: 1, why: 'About 78 of every 100 molecules. Oxygen is about 21. Carbon dioxide is about 4 in every 10,000.' },
      { q: 'Going up from the ground through the lowest layer, the air usually gets', options: ['colder', 'warmer', 'neither', 'heavier'], answer: 0, why: 'About 6.5 °C colder for each kilometre, because the ground warms the air from below.' },
      { q: 'A barometer reads less on a mountain because', options: ['the mercury is colder', 'the tube is shorter', 'there is less air above it', 'there is more wind'], answer: 2, why: 'Air pressure is the weight of the air above.' },
      { q: 'A can with its air pumped out crumples because', options: ['the vacuum sucks it in', 'the air outside pushes it in', 'the metal shrinks', 'air leaks in'], answer: 1, why: 'The air outside always pushes. With little air inside there is nothing to push back.' },
      { q: 'Sealed air is heated and swells. What stays the same?', options: ['its volume', 'what a litre of it weighs', 'the speed of its particles', 'its mass'], answer: 3, why: 'No air gets in or out. The same mass in more room means that each litre is lighter.' },
      { q: 'A hot-air balloon rises because', options: ['heat always rises', 'the flame pushes it up', 'the cooler air around it is heavier and pushes it up', 'hot air weighs nothing'], answer: 2, why: 'It pushes aside more kilograms of air than it weighs, with its hot air and its load.' }
    ],

    notes: '<p><b>What it is made of.</b> Dry air is 78 % nitrogen, 21 % oxygen, 0.9 % argon and 0.04 % carbon dioxide. Water vapour adds up to about 4 %, most on hot, damp days.</p>' +
      '<p><b>Layers.</b> In the troposphere, where we live and where the weather happens, it gets colder as you climb. In the stratosphere ozone warms the air. In the mesosphere it cools again, and in the thermosphere the Sun’s strongest rays heat the last thin air.</p>' +
      '<p><b>Pressure.</b> Air has mass: about 1.2 g in each litre. The weight of all the air above presses on everything, from all sides. Half of the air lies below 5.5 km.</p>' +
      '<p><b>Heat and density.</b> Warm air takes more room, so each litre of it is lighter. Air cooled below about −191 °C turns to liquid, 700 times smaller. Cooler, heavier air sinks and pushes the warm air up. This moves balloons, breezes and storms.</p>' +
      '<div class="pyq"><em>Misconception to catch</em> “Heat rises.” Heat goes every way. It is warm <b>air</b> that is pushed up, by heavier air around it. And “a vacuum sucks”: it cannot pull at all. The air outside pushes.</div>'
  });

  L.models = L.models || {};
  L.models['g6d-atmosphere'] = { uvOf, SPOTS, namesOf, layerAt, FOUR, colOf, setup, step, preset, moleculesOf, co2Left, GASES, hgOf, TUBE, airOf, air0, ABS, tauOf, jarOf, jarEnd, countsOf, CANDLE, candleState, CO2_RECORD, STD, stdT, profile, column, boundaries, wxRadius, BURST, LAT, SUNA,
    FLUIDS, stdP, baroOf, flaskOf, CAN, canOf, SYR, syrStart, syrEq, syrStep, syrRho, ENV, atmT, atmP, atmRho, balloonDims, balStart, balRates, balStep, liftOff, tempToFloat, floatHeight, PREDICT, R, RD, M_AIR };
})(window.InsightLab);
