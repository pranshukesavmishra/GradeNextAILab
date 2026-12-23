/* ============================================================
   GRADE 6 · UNIT F · GLOBAL WARMING AND HUMAN IMPACT
   6F-1  Earth's Energy Balance — Sunlight In, Heat Out
   (F1 Earth's climate system; F3 Causes: human activities and natural factors)

   Six experiments, one planet, every number computed:
     budget     — the planet's books: sunlight in, sunlight reflected by each part
                  of the climate system, heat radiated to space; the surface
                  warms until the two balance (F1.1, F1.2).
     tyndall    — Tyndall's 1859 tube: radiant heat from a cube of boiling water
                  through a tube of gas, measured by a thermopile. Nitrogen and
                  oxygen let it through; CO₂, methane, water vapour do not (F3.1, F1.3).
     jars       — the classroom jar demonstration and Wood's 1909 test: what a
                  sealed jar under a lamp really measures (F1.3).
     feedback   — a planet in latitude bands (Budyko, Sellers, North): ice that
                  reflects, water vapour that traps, clouds, winds and currents
                  carrying heat poleward; push it and watch the ice line move,
                  or tip it into a snowball (F1.4, F1.5).
     causes     — 1750 to 2023: every recorded emission and natural change,
                  through the carbon cycle, the gases' chemistry and a two-layer
                  ocean, against the measured warming (F3.2, F3.3, F3.4).
     timescales — an eruption, the Sun's cycle, a pulse of CO₂, an orbit: how
                  long each change lasts and how fast it warms (F3.5).
   Registration and every model load without a page (the tests run them in a
   bare VM); only the drawing uses window.GL3, A3, EARTH and KITMS.
   ============================================================ */
(function (L) {
  'use strict';
  /* the prediction helper lives with the drawing (a3-g6f.js); without a page the lab runs on with nothing asked and nothing veiled */
  const NOASK = { bar: () => null, state: () => 'off', held: () => false, late: () => false, done: () => false, still: () => false, seen: () => 0, predict: () => ({}), hush: (S, list) => list, plot: (S, g, draw) => draw() }, asks = () => (window.A3_6F && window.A3_6F.ask) || NOASK;
  const { clamp, TAU, Camera } = L;
  const kit = () => window.KITMS;
  const SIG = 5.670374e-8, YR = 3.15576e7;
  const lerpT = (T, y) => { if (y <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (y <= T[i][0]) { const [a, va] = T[i - 1], [b, vb] = T[i]; return va + (vb - va) * (y - a) / (b - a); } return T[T.length - 1][1]; };
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1000003) / 1000003; }; }

  /* ============================================================
     BUDGET — a zero-dimensional planet with a grey atmosphere
     Sunlight: Q = S₀/4 spread over the sphere. Reflected: each part of the
     climate system has its own albedo — open ocean 0.06, forest 0.13, desert
     0.35, ice and snow 0.65 — seen through clear air (Rayleigh 0.065, two-way
     transmission 0.62) or under cloud (0.32 + 0.3 of the surface's). Out:
     one grey layer of emissivity ε radiating up and down at its own radiative
     balance, OLR = (1 − ε/2)σT⁴. Clouds add to ε as well as to the albedo; CO₂
     adds 5.35 ln(C/280) W/m² of trapping at today's cloud; water vapour, when
     it follows the temperature, adds 1.3 W/m² per kelvin (AR6, with lapse rate).
     Of the clear air’s trapping at 287 K a third belongs to CO₂ and the other lasting gases:
     it stays when the cold has taken the vapour out of the air (Lacis et al. 2010).
     Calibrated once: 280 ppm, 67 % cloud, 6 % ice → 287 K. What comes out
     unfitted is CERES's planet: albedo 0.29, clear-sky albedo 0.15, a cloud
     effect of −48 W/m² in sunlight and +28 in heat, and the 255 K of a planet
     with no infrared absorbers.
     ============================================================ */
  const BUD = { T0: 287.0, C0: 280, c0: 0.67, i0: 0.06, epsC: 0.542, kC: 0.0436, kWV: 0.0106, sC: 0.33, aOcean: 0.06, aIce: 0.65, ray: 0.065, t2: 0.62,
    LAND: { forest: 0.13, today: 0.20, crops: 0.18, desert: 0.35 } };
  function albedoOf(o) {
    const i = clamp(o.ice, 0, 1), oc = 0.71 * (1 - i), l = 0.29 * (1 - i), aL = BUD.LAND[o.land] || BUD.LAND.today;
    const as = oc * BUD.aOcean + l * aL + i * BUD.aIce, clr = BUD.ray + BUD.t2 * as, cld = 0.32 + 0.3 * as, c = clamp(o.cloud, 0, 1);
    return { as, clr, cld, ap: c * cld + (1 - c) * clr, parts: { ocean: oc * BUD.aOcean, land: l * aL, ice: i * BUD.aIce }, oc, l, i };
  }
  const EG0 = (() => {
    const a = albedoOf({ ice: BUD.i0, cloud: BUD.c0, land: 'today' }), asr = 1361 / 4 * (1 - a.ap), e = 2 * (1 - asr / (SIG * Math.pow(BUD.T0, 4)));
    return 1 - (1 - e) / (1 - BUD.c0 * BUD.epsC);
  })();
  function epsOf(o, T) {
    if (o.air === 'none') return { eg: 0, e: 0 };
    const own = BUD.sC * EG0 + BUD.kC * Math.log(o.co2 / BUD.C0), vap = clamp((1 - BUD.sC) * EG0 + (o.wv ? BUD.kWV * (T - BUD.T0) : 0), 0, 0.70), eg = clamp(own + vap, 0, 0.995);      // the vapour can freeze out of the air, or close all of its own part of the spectrum; the CO₂ keeps its share
    return { eg, e: 1 - (1 - eg) * (1 - clamp(o.cloud, 0, 1) * BUD.epsC) };
  }
  function fluxes(o, T) {
    const Q = o.S0 / 4, A = albedoOf(o), E = epsOf(o, T), sT4 = SIG * Math.pow(T, 4);
    const asr = Q * (1 - A.ap), olr = (1 - E.e / 2) * sT4, olrClr = (1 - E.eg / 2) * sT4;
    const reflCloud = Q * clamp(o.cloud, 0, 1) * A.cld, reflClear = Q * (1 - clamp(o.cloud, 0, 1)) * A.clr;
    return { Q, A, E, asr, olr, olrClr, N: asr - olr, sT4, G: sT4 - olr, Te: Math.pow(olr / SIG, 0.25),
      reflected: Q * A.ap, reflCloud, reflClear, cloudSW: -Q * (A.ap - A.clr), cloudLW: olrClr - olr,
      window: (1 - E.e) * sT4, airOut: olr - (1 - E.e) * sT4 };
  }
  function budgetEq(o) {
    let lo = 120, hi = 420;
    for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (fluxes(o, m).N > 0) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  const heatCap = h => 1025 * 3990 * h * 0.71;           // J/m²/K: the ocean's mixed layer, over 71 % of the planet
  function budgetStep(B, o, dtYr) {
    const n = Math.max(1, Math.ceil(dtYr / 0.05)), h = dtYr / n, C = heatCap(o.mix);
    for (let k = 0; k < n; k++) { const f = fluxes(o, B.T); B.T += f.N * h * YR / C; B.t += h; }
    return B;
  }

  /* ============================================================
     TYNDALL'S TUBE — which gases stop radiant heat
     A blackened cube of hot water radiates a Planck spectrum. Each gas
     absorbs only in its own bands; within a band the absorbed share grows as
     the square root of the amount (strong, pressure-broadened lines), so it
     saturates — and more gas then widens the band's wings, which is why CO₂'s
     warming grows with the logarithm of its amount. Windows of rock salt pass
     the thermal infrared to 16 µm; glass stops everything past 2.7 µm.
     Band strengths k are per atmosphere-metre, chosen so Tyndall's own ratio
     holds: at an inch of mercury, nitrous oxide absorbs about twice what
     carbonic acid does (1860 against 972 in his 1861 table).
     ============================================================ */
  const GASES = {
    N2: { name: 'nitrogen', f: 'N₂', bands: [], RE: 0, tau: null, gwp: 0, col: '#9FB4D8' },
    O2: { name: 'oxygen', f: 'O₂', bands: [], RE: 0, tau: null, gwp: 0, col: '#8FD4FA' },
    Ar: { name: 'argon', f: 'Ar', bands: [], RE: 0, tau: null, gwp: 0, col: '#C3B8F0' },
    CO2: { name: 'carbon dioxide', f: 'CO₂', bands: [[14.0, 16.4, 5.5], [4.2, 4.45, 9], [2.65, 2.8, 0.25]], RE: 1.33e-5, tau: null, gwp: 1, tgppb: 7.81, col: '#FFD66B' },
    CH4: { name: 'methane', f: 'CH₄', bands: [[7.25, 8.1, 7.5], [3.2, 3.45, 3.5]], RE: 5.7e-4, tau: 11.8, gwp: 27.0, tgppb: 2.78, col: '#9FE0B8' },
    N2O: { name: 'nitrous oxide', f: 'N₂O', bands: [[7.35, 8.25, 12], [4.4, 4.62, 30], [8.45, 8.85, 8], [3.85, 3.97, 12], [16.6, 17.3, 26]], RE: 3.2e-3, tau: 109, gwp: 273, tgppb: 7.53, col: '#FF9E7A' },
    H2O: { name: 'water vapour', f: 'H₂O', bands: [[5.2, 7.6, 3.2], [2.55, 2.95, 2.2], [1.82, 1.95, 0.6], [17, 30, 3]], RE: null, tau: 0.025, gwp: null, col: '#7FC8F8' },
    CFC12: { name: 'CFC-12', f: 'CCl₂F₂', bands: [[8.4, 9.4, 260], [10.4, 11.4, 300]], RE: 0.32, tau: 102, gwp: 12500, tgppb: 21.4, col: '#E59BF0' }
  };
  const GAS_KEYS = Object.keys(GASES);
  const WINDOW_CUT = { salt: 16.0, glass: 2.7, none: 30 };
  /* Planck's law, energy per unit wavelength (µm), any units: only shares are used */
  const planck = (um, T) => { const l = um * 1e-6; return 1 / (Math.pow(l, 5) * (Math.exp(1.4388e-2 / (l * T)) - 1)); };
  const PL_CACHE = {};
  function spectrum(Tc) {
    const key = Math.round(Tc * 10); if (PL_CACHE[key]) return PL_CACHE[key];
    const T = Tc + 273.15, out = []; let tot = 0;
    for (let um = 0.5; um <= 40; um += 0.05) { const b = planck(um, T); out.push([um, b]); tot += b * 0.05; }
    return (PL_CACHE[key] = { pts: out, tot, T });
  }
  /* the share of a band absorbed by u atm·m of the gas */
  const bandA = (k, u) => u > 0 ? 1 - Math.exp(-Math.sqrt(k * u)) : 0;
  function tube(o) {      // o: gas, p (atm), len (m), src (°C), win
    const g = GASES[o.gas], sp = spectrum(o.src), cut = WINDOW_CUT[o.win] || 16, u = o.p * o.len;
    let through = 0, absorbed = 0; const perBand = g.bands.map(() => 0);
    sp.pts.forEach(([um, b]) => {
      if (um > cut) return;
      let a = 0; g.bands.forEach((bd, j) => { if (um >= bd[0] && um <= bd[1]) { const aj = bandA(bd[2], u); perBand[j] += aj * b * 0.05; a = 1 - (1 - a) * (1 - aj); } });
      through += b * 0.05; absorbed += a * b * 0.05;
    });
    const reach = through / sp.tot;
    return { reach, frac: through > 0 ? absorbed / through : 0, absorbed: absorbed / sp.tot, perBand: perBand.map(v => through > 0 ? v / through : 0), u };
  }
  /* the thermopile: Tyndall's galvanometer swing ∝ the radiation stopped, for a source of 100 °C */
  const thermopile = o => { const t = tube(o), P = SIG * Math.pow(o.src + 273.15, 4) - SIG * Math.pow(293.15, 4); return { ...t, mV: 0.055 * P * t.reach * (1 - t.frac) / 100, deflect: t.frac * 90 * clamp(t.reach / 0.5, 0, 1) }; };
  /* absolute global warming potential over H years: a kilogram's forcing, integrated */
  const AGWP_CO2_100 = 8.95e-14;
  function gwpOf(key, H) {
    const g = GASES[key]; if (!g.tau || !g.tgppb) return g.gwp;
    const re = g.RE / (g.tgppb * 1e9), agwp = re * g.tau * (1 - Math.exp(-H / g.tau));
    return agwp / (AGWP_CO2_100 * (H === 100 ? 1 : H / 100));
  }

  /* ============================================================
     THE JARS — what a sealed jar under a lamp measures
     Three nodes: the black card at the bottom, the air (or gas) in the jar,
     and the jar's wall and lid. The card is heated by the lamp; it loses heat
     by convection to the gas and by radiation — part absorbed by the gas (its
     band emissivity at the card's temperature), part by the wall (glass is
     opaque past 2.7 µm, rock salt passes it), the rest straight out. The gas
     and the wall radiate back. An open jar also loses its warm gas to the
     room by convection (the plume out of the mouth, ∝ ΔT^1.5).
     ============================================================ */
  const JAR = { A: 0.0133, Ap: 0.03, Aw: 0.075, path: 0.22, Cb: 60, Cw: 520, Ca: 4.2, hb: 6, hw: 2, ho: 4, eb: 0.95, room: 20, kv: 0.1 };
  const LAMP = { W: 100, eta: 0.12 };
  const lampI = (d, W) => (W || LAMP.W) * 0.8 / (TAU * d * d * 0.25 * 4);       // W/m² from a reflector lamp at d m (a quarter-sphere beam)
  const EPS_CACHE = {};
  function gasEps(gas, Tk, u) {         // emissivity of a gas column at temperature Tk, amount u atm·m (cached by half-kelvin)
    const key = gas + '|' + Math.round(Tk * 2) + '|' + u; if (EPS_CACHE[key] != null) return EPS_CACHE[key];
    return (EPS_CACHE[key] = gasEps0(gas, Math.round(Tk * 2) / 2, u));
  }
  function gasEps0(gas, Tk, u) {
    if (gas === 'air') return epsMix([['CO2', 0.00042 * u], ['H2O', 0.01 * u]], Tk);
    if (gas === 'co2') return epsMix([['CO2', u], ['H2O', 0.01 * u]], Tk);
    if (gas === 'humid') return epsMix([['CO2', 0.00042 * u], ['H2O', 0.03 * u]], Tk);
    return 0;
  }
  function epsMix(list, Tk) {
    const sp = spectrum(Tk - 273.15); let a = 0;
    sp.pts.forEach(([um, b]) => { let t = 1; list.forEach(([k, u]) => GASES[k].bands.forEach(bd => { if (um >= bd[0] && um <= bd[1]) t *= 1 - bandA(bd[2], u); })); a += (1 - t) * b * 0.05; });
    return a / sp.tot;
  }
  function jarStart() { const r = JAR.room + 273.15; return { b: r, a: r, w: r, t: 0 }; }
  function jarRates(J, o, side) {        // side: the jar's own settings {gas, lid, wall}
    const Tr = JAR.room + 273.15, I = o.src === 'sun' ? 1000 : o.src === 'lamp' ? lampI(o.dist, o.watts) : 0, sb = T => SIG * Math.pow(T, 4);
    const ew = side.wall === 'glass' ? 0.9 : 0.06;                   // the wall's absorptivity for heat radiation: glass is opaque past 2.7 µm
    const eg = gasEps(side.gas, (J.b + J.a) / 2, JAR.path);
    const lampTrans = side.wall === 'glass' ? 0.86 : 0.92;
    const Pin = I * JAR.A * 0.92 * lampTrans, Pwall = I * JAR.Ap * (side.wall === 'glass' ? (o.src === 'sun' ? 0.05 : 0.14) : 0.01);
    const nearIR = side.gas === 'co2' ? 0.02 : side.gas === 'humid' ? 0.012 : 0.004;          // the lamp's own near-infrared taken by the gas
    const Pgas = I * JAR.A * nearIR * lampTrans * 4;
    /* a column of three partial absorbers over the card: up and down streams, no reflection */
    const U0 = sb(J.b), U1 = (1 - eg) * U0 + eg * sb(J.a), D2 = sb(Tr), D1 = (1 - ew) * D2 + ew * sb(J.w), D0 = (1 - eg) * D1 + eg * sb(J.a);
    const radB = JAR.A * (U0 - D0), radA = JAR.A * eg * (U0 + D1 - 2 * sb(J.a)), radW = JAR.A * ew * (U1 + D2 - 2 * sb(J.w)) - (JAR.Aw - JAR.A) * ew * (sb(J.w) - D2);
    const conv = JAR.hb * JAR.A * (J.b - J.a), aw = JAR.hw * JAR.Aw * (J.a - J.w), wo = JAR.ho * JAR.Aw * (J.w - Tr);
    const dT = Math.max(0, J.a - Tr), vent = side.lid ? 0 : JAR.kv * Math.pow(dT + 0.02, 1.5);
    return { db: Pin - conv - radB, da: Pgas + conv - aw - vent + radA, dw: Pwall + aw - wo + radW, Pwall, Pin, Pgas, radB, radA, conv, vent, eg, out: JAR.A * ((1 - ew) * U1 + ew * sb(J.w) - D2) };
  }
  function jarStep(J, o, side, dt) {
    const n = Math.max(1, Math.ceil(dt / 1)), h = dt / n;
    for (let k = 0; k < n; k++) { const r = jarRates(J, o, side); J.b += r.db * h / JAR.Cb; J.a += r.da * h / (JAR.Ca * (side.gas === 'co2' ? 1.27 : 1)); J.w += r.dw * h / JAR.Cw; J.t += h; }
    return J;
  }
  function jarRun(o, side, sec) { const J = jarStart(); jarStep(J, o, side, sec); return J; }

  /* ============================================================
     FEEDBACK — a planet in latitude bands (Budyko 1969, Sellers 1969, North 1975)
     45 equal-area bands from the equator to the pole (x = sin latitude). Each
     band: C dT/dt = Q s(x)(1 − α) − OLR + D d/dx[(1 − x²) dT/dx] + F.
     Sunlight s(x) = 1 − 0.482 P₂(x), the annual mean. Ice where the band is
     colder than −10 °C reflects 0.62; open ocean and land 0.30. OLR = A + 2.0 T
     across latitudes (the satellite relation); a push away from the starting
     climate meets the feedbacks of AR6 (Table 7.10): Planck 3.22, water vapour
     with lapse rate −1.30, clouds −0.42 W/m²/K. D carries heat poleward (the
     winds and the currents). A and D are tuned once: 14 °C and an ice edge
     at 72°, today's (pre-industrial) planet. Switch a part off and the same
     planet answers the same push without it.
     ============================================================ */
  const EBM = { N: 45, A: 212, B: 2.0, D: 0.44, w: 4, C: 7.3, Tice: -10, aIce: 0.45, aFree: 0.30, planck: 3.22, wv: 1.30, cloud: 0.42, Q: 1361 / 4 };
  const EBX = []; for (let i = 0; i < EBM.N; i++) EBX.push((i + 0.5) / EBM.N);
  const sOf = x => 1 - 0.482 * (3 * x * x - 1) / 2;
  const P2 = x => (3 * x * x - 1) / 2;
  /* open ground and sea look brighter where the Sun is low (the zenith-angle term of North 1975) */
  const iceA = (T, x) => { const free = EBM.aFree + 0.09 * P2(x); return free + (EBM.aIce - free) / (1 + Math.exp((T - EBM.Tice) / EBM.w)); };
  function ebmStep(T, o, base, years) {
    const N = EBM.N, dx = 1 / N, dt = 0.1, n = Math.max(1, Math.round(years / dt)), D = o.transport ? EBM.D : 0;
    const Beff = EBM.planck - (o.wv ? EBM.wv : 0) - (o.clouds ? EBM.cloud : 0), Q = EBM.Q * o.sun / 100, F = 5.35 * Math.log(o.co2 / 280);
    const a = new Float64Array(N), b = new Float64Array(N), c = new Float64Array(N), r = new Float64Array(N);
    for (let s = 0; s < n; s++) {
      for (let i = 0; i < N; i++) {
        const xl = i / N, xr = (i + 1) / N, wl = D * (1 - xl * xl) / (dx * dx), wr = D * (1 - xr * xr) / (dx * dx);
        const al = o.ice ? iceA(T[i], EBX[i]) : base.alpha[i], Tb = base ? base.T[i] : 0;
        const R = Q * sOf(EBX[i]) * (1 - al) - (EBM.A + EBM.B * T[i]) - (o.pure ? 0 : (Beff - EBM.B) * (T[i] - Tb)) + F;
        a[i] = i > 0 ? -wl : 0; c[i] = i < N - 1 ? -wr : 0; b[i] = EBM.C / dt + (i > 0 ? wl : 0) + (i < N - 1 ? wr : 0); r[i] = EBM.C / dt * T[i] + R;
      }
      for (let i = 1; i < N; i++) { const m = a[i] / b[i - 1]; b[i] -= m * c[i - 1]; r[i] -= m * r[i - 1]; }
      T[N - 1] = r[N - 1] / b[N - 1]; for (let i = N - 2; i >= 0; i--) T[i] = (r[i] - c[i] * T[i + 1]) / b[i];
    }
    return T;
  }
  const meanOf = T => { let s = 0; for (let i = 0; i < T.length; i++) s += T[i]; return s / T.length; };
  function iceEdge(T) {                       // the latitude where the bands cross −10 °C, degrees (90 if no ice, 0 if all ice)
    if (T[0] < EBM.Tice) return 0;
    for (let i = 1; i < T.length; i++) if (T[i] < EBM.Tice) { const f = (T[i - 1] - EBM.Tice) / (T[i - 1] - T[i]), x = EBX[i - 1] + f * (EBX[i] - EBX[i - 1]); return Math.asin(clamp(x, 0, 1)) * 180 / Math.PI; }
    return 90;
  }
  /* the starting planet: 280 ppm, today's Sun, every part working (the state each push is measured from) */
  const BASES = {};
  function ebmBase(transport) {
    const k = transport ? 't' : 'n'; if (BASES[k]) return BASES[k];
    const T = Float64Array.from(EBX, x => 28 - 40 * x * x), o = { transport, ice: true, wv: true, clouds: true, sun: 100, co2: 280, pure: true };
    ebmStep(T, o, null, 300);
    const base = { T: Float64Array.from(T), alpha: Float64Array.from(T, (v, i) => iceA(v, EBX[i])) };
    base.mean = meanOf(T); base.edge = iceEdge(T);
    return (BASES[k] = base);
  }
  function ebmEq(o, from) {
    const base = ebmBase(o.transport), T = from ? Float64Array.from(from) : Float64Array.from(base.T);
    ebmStep(T, o, base, 120);
    return T;
  }
  /* the climate against the Sun's strength, from a warm start down and from a snowball up */
  const HYST = {};
  function hysteresis(o) {
    const key = [o.transport, o.ice, o.wv, o.clouds, Math.round(o.co2)].join('|'); if (HYST[key]) return HYST[key];
    const base = ebmBase(o.transport), down = [], up = [];
    let T = Float64Array.from(base.T);
    for (let s = 112; s >= 82; s -= 1) { ebmStep(T, Object.assign({}, o, { sun: s }), base, 50); down.push([s, meanOf(T), iceEdge(T)]); }
    for (let s = 82; s <= 140; s += 1) { ebmStep(T, Object.assign({}, o, { sun: s }), base, 50); up.push([s, meanOf(T), iceEdge(T)]); }
    const snow = down.find(q => q[2] < 1), thaw = up.find(q => q[2] > 1);
    return (HYST[key] = { down, up, snowAt: snow ? snow[0] : null, thawAt: thaw ? thaw[0] : null });
  }
  /* warming at equilibrium for a doubling of CO₂, with the parts that are switched on */
  function ecsOf(o) { const base = ebmBase(o.transport), T = ebmEq(Object.assign({}, o, { co2: 560, sun: 100 })); return meanOf(T) - base.mean; }

  /* ============================================================
     CAUSES — 1750 to 2023, from what was emitted to what was measured
     CO₂: each year's emissions (fossil fuel, cement, land clearing; the Global
     Carbon Budget) decay in the air as the Bern impulse response says (Joos et
     al. 2013: 22 % for good, the rest over 394, 37 and 4 years). Methane and
     nitrous oxide: one box each, emissions in, chemistry out (9.1 and 116
     years). Forcing: Myhre et al. 1998, with the CH₄–N₂O overlap; halocarbons
     and ozone, aerosols and the land's brightening from AR6's assessed series;
     the Sun's 11-year cycles; volcanic veils at −20 W/m² per unit optical
     depth. Temperature: a two-layer ocean (Geoffroy et al. 2013), its
     sensitivity the student's. Compared with HadCRUT5, never fitted to it.
     ============================================================ */
  const PPM = 2.124;
  const FOSSIL = [[1750, 0.003], [1800, 0.008], [1850, 0.054], [1860, 0.091], [1870, 0.147], [1880, 0.236], [1890, 0.356], [1900, 0.534],
    [1910, 0.819], [1920, 0.932], [1930, 1.053], [1940, 1.299], [1950, 1.63], [1960, 2.57], [1970, 4.05], [1980, 5.29], [1990, 6.13],
    [2000, 6.75], [2010, 9.06], [2015, 9.63], [2019, 9.9], [2020, 9.46], [2023, 10.1]];
  const CEMENT = [[1750, 0], [1900, 0.002], [1930, 0.008], [1950, 0.018], [1960, 0.043], [1970, 0.078], [1980, 0.12], [1990, 0.157], [2000, 0.2], [2010, 0.41], [2015, 0.43], [2020, 0.44], [2023, 0.45]];
  const LANDUSE = [[1750, 0.35], [1800, 0.5], [1850, 0.9], [1900, 1.0], [1950, 1.6], [1960, 1.6], [1970, 1.5], [1980, 1.5], [1990, 1.6], [2000, 1.5], [2010, 1.4], [2020, 1.2], [2023, 1.1]];
  const CH4_E = [[1750, 15], [1850, 35], [1900, 70], [1950, 140], [1970, 220], [1980, 260], [1990, 295], [2000, 305], [2010, 340], [2020, 370], [2023, 375]];
  const CH4_FOSSIL = [[1750, 0], [1850, 0.05], [1900, 0.15], [1950, 0.25], [1980, 0.33], [2023, 0.35]];
  const N2O_E = [[1750, 0.2], [1850, 0.6], [1900, 1.0], [1950, 1.8], [1970, 3.2], [1980, 4.3], [1990, 5.0], [2000, 5.6], [2010, 6.4], [2020, 7.3], [2023, 7.4]];
  const HALO = [[1750, 0], [1930, 0], [1950, 0.01], [1960, 0.03], [1970, 0.1], [1980, 0.22], [1990, 0.33], [2000, 0.37], [2010, 0.39], [2019, 0.41], [2023, 0.41]];
  const OZONE = [[1750, 0], [1850, 0.03], [1900, 0.07], [1950, 0.15], [1970, 0.27], [1980, 0.33], [1990, 0.38], [2000, 0.42], [2010, 0.45], [2019, 0.47], [2023, 0.47]];
  const AEROSOL = [[1750, 0], [1850, -0.08], [1900, -0.2], [1920, -0.27], [1950, -0.55], [1960, -0.72], [1970, -0.95], [1980, -1.12], [1990, -1.18], [2000, -1.15], [2010, -1.13], [2019, -1.1], [2023, -1.0]];
  const VOLCANOES = [[1815.3, 0.40, 'Tambora'], [1883.6, 0.13, 'Krakatau'], [1886.5, 0.03, 'Tarawera'], [1902.8, 0.06, 'Santa María'], [1912.4, 0.05, 'Katmai'], [1963.2, 0.10, 'Agung'], [1974.8, 0.03, 'Fuego'], [1982.3, 0.10, 'El Chichón'], [1991.5, 0.15, 'Pinatubo']];
  const SOLAR_MIN = [1755.2, 1766.5, 1775.5, 1784.7, 1798.3, 1810.6, 1823.3, 1833.9, 1843.5, 1856.0, 1867.2, 1878.9, 1890.2, 1902.0, 1913.6, 1923.6, 1933.8, 1944.2, 1954.3, 1964.9, 1976.5, 1986.8, 1996.4, 2008.9, 2019.9, 2030.9];
  const HADCRUT = [[1855, 0.02], [1865, 0.0], [1875, 0.06], [1885, -0.04], [1895, -0.04], [1905, -0.09], [1915, -0.09], [1925, 0.06], [1935, 0.16], [1945, 0.30], [1955, 0.26], [1965, 0.31], [1975, 0.31], [1985, 0.48], [1995, 0.66], [2005, 0.86], [2015, 1.06], [2019, 1.19]];      // the last point: 2014–2023, the ten years to the end of the run
  const JOOS = { a0: 0.217, a: [0.259, 0.338, 0.186], tau: [172.9, 18.51, 1.186] };
  const irf = t => JOOS.a0 + JOOS.a[0] * Math.exp(-t / JOOS.tau[0]) + JOOS.a[1] * Math.exp(-t / JOOS.tau[1]) + JOOS.a[2] * Math.exp(-t / JOOS.tau[2]);
  const aodAt = (y, list) => { let a = 0; (list || VOLCANOES).forEach(([y0, P]) => { const t = y - y0; if (t > 0) a += P * (1 - Math.exp(-t / 0.15)) * Math.exp(-t / 1.0) / 0.80; }); return a; };
  const AOD_BG = (() => { let s = 0, n = 0; for (let y = 1850; y < 2015; y += 1 / 12) { s += aodAt(y); n++; } return s / n; })();
  function tsiAt(y) {                         // the Sun's output, W/m², less 1361
    let k = 0; while (k < SOLAR_MIN.length - 2 && SOLAR_MIN[k + 1] <= y) k++;
    const ph = clamp((y - SOLAR_MIN[k]) / (SOLAR_MIN[k + 1] - SOLAR_MIN[k]), 0, 1), cyc = 0.5 * (1 - Math.cos(TAU * ph)) * Math.sin(Math.PI * Math.pow(ph, 0.8)) * 1.3;
    const trend = y < 1900 ? 0 : y < 1958 ? 0.4 * (y - 1900) / 58 : y < 1985 ? 0.4 : 0.4 - 0.25 * (y - 1985) / 38;
    return cyc + trend - 0.35;
  }
  const solarERF = y => 0.72 * (tsiAt(y) - tsiAt(1750)) * 0.7 / 4;
  /* Myhre et al. 1998 */
  const ovl = (M, N) => 0.47 * Math.log(1 + 2.01e-5 * Math.pow(M * N, 0.75) + 5.31e-15 * M * Math.pow(M * N, 1.52));
  const M0 = 722, N0 = 270, C0 = 277;
  const fCO2 = C => 5.35 * Math.log(C / C0);
  const fCH4 = (M, N) => 0.036 * (Math.sqrt(M) - Math.sqrt(M0)) - (ovl(M, N0) - ovl(M0, N0));
  const fN2O = (M, N) => 0.12 * (Math.sqrt(N) - Math.sqrt(N0)) - (ovl(M0, N) - ovl(M0, N0));
  const F2X = 5.35 * Math.log(2);
  const TWO = { C: 7.3, CD: 106, gamma: 0.73 };
  const ACTS = ['fossil', 'cement', 'farming', 'clearing', 'haze', 'other', 'sun', 'volcano'];
  /* the carbon cycle in five stores (as in 6A-3: air, plants, soil, ocean surface, middle and deep; the Revelle
     factor 10; plants grow more as CO₂ rises, β = 0.108; mixing fitted once to the ice-core and Mauna Loa record) */
  const CARB = { ka: 0.12, kmi: 0.07862, kid: 0.0015, beta: 0.10800, xi: 10, A0: 277 * 2.124, V0: 550, L0: 1500, M0: 900, I0: 9000, D0: 28100, NPP0: 60 };
  function carbStart() { const c = CARB; return { A: c.A0, V: c.V0, Ls: c.L0, M: c.M0, I: c.I0, D: c.D0 }; }
  function carbStep(B, dt, ef, el) {
    const c = CARB, npp = c.NPP0 * (1 + c.beta * Math.log(B.A / c.A0)), Aeq = c.A0 * (1 + c.xi * (B.M - c.M0) / c.M0), fas = c.ka * (B.A - Aeq);
    const fmi = c.kmi * (B.M / c.M0 - B.I / c.I0) * c.M0, fid = c.kid * (B.I / c.I0 - B.D / c.D0) * c.I0, litter = B.V * c.NPP0 / c.V0, decay = B.Ls * c.NPP0 / c.L0;
    B.A += (ef + el - npp + decay - fas) * dt; B.V += (npp - litter - el) * dt; B.Ls += (litter - decay) * dt; B.M += (fas - fmi) * dt; B.I += (fmi - fid) * dt; B.D += fid * dt;
    return B;
  }
  /* every forcing, year by year, split by the activity or natural factor behind it */
  const HIST_CACHE = {};
  function historyOf(o) {
    const key = ACTS.map(k => o[k] ? 1 : 0).join('') + '|' + o.aer.toFixed(2);
    if (HIST_CACHE[key]) return HIST_CACHE[key];
    const Y0 = 1750, Y1 = 2023, n = Y1 - Y0 + 1, rows = [];
    const eF = [], eC = [], eL = [];
    let M = M0, N = N0, cumL = 0, cumL19 = 0; const CB = carbStart();
    for (let y = Y0; y <= 2019; y++) cumL19 += lerpT(LANDUSE, y);
    for (let i = 0; i < n; i++) {
      const y = Y0 + i;
      eF.push(o.fossil ? lerpT(FOSSIL, y) - lerpT(CEMENT, y) : 0); eC.push(o.cement ? lerpT(CEMENT, y) : 0); eL.push(o.clearing ? lerpT(LANDUSE, y) : 0);
      let dF = 0, dC = 0, dL = 0;
      for (let j = 0; j <= i; j++) { const r = irf(i - j + 0.5) / PPM; dF += eF[j] * r; dC += eC[j] * r; dL += eL[j] * r; }
      /* the air's CO₂ itself from the carbon cycle with its sinks (6A-3's box model, fitted to Mauna Loa); the impulse response only shares it out by source */
      for (let s = 0; s < 10; s++) carbStep(CB, 0.1, eF[i] + eC[i], eL[i]);
      const C = CB.A / PPM;
      const ch4 = lerpT(CH4_E, y), fsh = lerpT(CH4_FOSSIL, y), eM = ch4 * ((o.fossil ? fsh : 0) + (o.farming ? 1 - fsh : 0));
      for (let s = 0; s < 4; s++) M += (eM / 2.78 - (M - M0) / 9.1) * 0.25;
      const n2o = lerpT(N2O_E, y), eN = n2o * ((o.fossil ? 0.15 : 0) + (o.farming ? 0.85 : 0));
      for (let s = 0; s < 4; s++) N += (eN / 4.79 - (N - N0) / 116) * 0.25;
      cumL += lerpT(LANDUSE, y);
      const exc = dF + dC + dL, Fc = Math.max(0, fCO2(C)), share = k => exc > 1e-9 ? Fc * k / exc : 0;
      const Fm = fCH4(M, N), Fn = fN2O(M, N);
      const F = {
        co2Fossil: share(dF), co2Cement: share(dC), co2Land: share(dL),
        ch4: Fm, n2o: Fn,
        other: o.other ? lerpT(HALO, y) + lerpT(OZONE, y) : 0,
        aerosol: o.haze ? lerpT(AEROSOL, y) * o.aer / 1.1 : 0,
        albedo: o.clearing ? -0.2 * cumL / cumL19 : 0,
        solar: o.sun ? solarERF(y) : 0,
        volcanic: 0
      };
      rows.push({ y, C, M, N, F, Fch4fossil: o.farming || o.fossil ? Fm * (o.fossil ? (o.farming ? fsh : 1) : 0) : 0 });
    }
    return (HIST_CACHE[key] = { rows, eF, eC, eL });
  }
  /* the two-layer ocean, a month at a time; volcanic veils resolved within the year */
  function twoLayer(Fyear, lam, gam, vol, y0) {
    let T = 0, TD = 0; const out = [];
    for (let i = 0; i < Fyear.length; i++) {
      let s = 0;
      for (let m = 0; m < 12; m++) {
        const y = y0 + i + (m + 0.5) / 12, F = Fyear[i] + (vol ? -20 * (aodAt(y) - AOD_BG) : 0);
        const dT = (F - lam * T - gam * (T - TD)) / TWO.C, dD = gam * (T - TD) / TWO.CD;
        T += dT / 12; TD += dD / 12; s += T;
      }
      out.push(s / 12);
    }
    return out;
  }
  const PARTS = ['co2Fossil', 'co2Cement', 'co2Land', 'ch4', 'n2o', 'other', 'aerosol', 'albedo', 'solar'];
  function causesRun(o) {
    const H = historyOf(o), lam = F2X / o.ecs, gam = o.gamma, Y0 = 1750, rows = H.rows;
    const total = rows.map(r => PARTS.reduce((s, k) => s + r.F[k], 0));
    const T = twoLayer(total, lam, gam, o.volcano, Y0);
    const base = (arr) => { let s = 0, n = 0; rows.forEach((r, i) => { if (r.y >= 1850 && r.y <= 1900) { s += arr[i]; n++; } }); return s / n; };
    const b = base(T);
    const wob = new Float64Array(rows.length);
    if (o.wobble) { const R = rng(97 + o.seed * 7919); let e = 0; for (let i = 0; i < rows.length; i++) { const z = (R() + R() + R() + R() - 2) * Math.sqrt(3); e = 0.45 * e + 0.11 * z; wob[i] = e; } }
    const Tm = T.map((v, i) => v - b + wob[i]);
    /* each part alone: the ocean is linear, so the parts add up to the whole */
    const per = {};
    PARTS.forEach(k => { const t = twoLayer(rows.map(r => r.F[k]), lam, gam, false, Y0), bb = base(t); per[k] = t.map(v => v - bb); });
    const tv = twoLayer(rows.map(() => 0), lam, gam, o.volcano, Y0), bv = base(tv); per.volcanic = tv.map(v => v - bv);
    return { rows, T: Tm, per, total, lam, ecs: o.ecs };
  }
  const meanYears = (rows, arr, a, b) => { let s = 0, n = 0; rows.forEach((r, i) => { if (r.y >= a && r.y <= b) { s += arr[i]; n++; } }); return n ? s / n : 0; };

  /* ============================================================
     TIMESCALES — one push, followed for ten thousand years
     The same two-layer ocean and the same impulse response. A volcano veils
     the sky for a year or two; the Sun swings every 11 years; CO₂ given out
     stays — a fifth of it for longer than civilisation has existed; an orbit
     changes over tens of thousands of years. The question is not only how big
     a change is but how fast, and how long.
     ============================================================ */
  function kickForcing(o) {
    if (o.kick === 'volcano') return t => -20 * o.aod * (t > 0 ? (1 - Math.exp(-t / 0.15)) * Math.exp(-t / 1.0) / 0.80 : 0);
    if (o.kick === 'sun') return t => 0.72 * (o.tsi / 2) * 0.7 / 4 * Math.sin(TAU * t / 11);
    if (o.kick === 'pulse') return t => 5.35 * Math.log((420 + o.gtc / PPM * irf(Math.max(0, t))) / 420);
    if (o.kick === 'steady') {
      const Y = o.years, E = o.rate;
      const cumIrf = (a, b) => { if (b <= a) return 0; let s = JOOS.a0 * (b - a); JOOS.a.forEach((ak, k) => { const tk = JOOS.tau[k]; s += ak * tk * (Math.exp(-a / tk) - Math.exp(-b / tk)); }); return s; };
      return t => { if (t <= 0) return 0; const C = 420 + E / PPM * cumIrf(Math.max(0, t - Y), t); return 5.35 * Math.log(C / 420); };
    }
    return t => o.orb * Math.sin(TAU * t / 41000) * (o.slow ? 2 : 1);
  }
  function kickRun(o) {
    const F = kickForcing(o), lam = F2X / o.ecs, gam = 0.73, pts = [];
    let T = 0, TD = 0, t = 0;
    const tEnd = o.kick === 'orbit' ? 100000 : 10000;
    let peak = 0, peakT = 0, maxRate = 0, lastT = 0, lastt = 0;
    while (t < tEnd) {
      const h = Math.min(t < 3 ? 1 / 48 : t < 30 ? 1 / 12 : t * 0.004, 50), f = F(t + h / 2);
      const dT = (f - lam * T - gam * (T - TD)) / TWO.C, dD = gam * (T - TD) / TWO.CD;
      // an implicit-enough step: halve when the ocean's upper layer would overshoot
      const n = Math.max(1, Math.ceil(h / 0.5)); for (let s = 0; s < n; s++) { const a = (F(t + (s + 0.5) * h / n) - lam * T - gam * (T - TD)) / TWO.C, b = gam * (T - TD) / TWO.CD; T += a * h / n; TD += b * h / n; }
      t += h; void dT; void dD; void f;
      if (Math.abs(T) > Math.abs(peak)) { peak = T; peakT = t; }
      if (t - lastt >= Math.max(1, t * 0.02)) { maxRate = Math.max(maxRate, Math.abs(T - lastT) / (t - lastt) * 100); lastT = T; lastt = t; }
      pts.push([t, T, TD, F(t)]);
    }
    return { pts, peak, peakT, maxRate, lam };
  }
  const kickAt = (R, t) => { const P = R.pts; if (t <= P[0][0]) return P[0]; let lo = 0, hi = P.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P[m][0] < t) lo = m; else hi = m; } return P[hi]; };
  /* changes in the record: how long each took, and how big */
  const EVENTS = [
    { k: 'pinatubo', name: 'Pinatubo, 1991', dur: 2, dT: 0.4, col: '#C9D4E8' },
    { k: 'cycle', name: 'one sunspot cycle', dur: 5.5, dT: 0.07, col: '#FFD66B' },
    { k: 'nino', name: 'an El Niño', dur: 1, dT: 0.2, col: '#8FD4FA' },
    { k: 'tambora', name: 'Tambora, 1815', dy: -22, dur: 2, dT: 0.6, col: '#B0B8C8' },
    { k: 'deglacial', name: 'the end of the last ice age', dy: -24, dur: 10000, dT: 6, col: '#9FE0B8' },
    { k: 'petm', name: 'a hot spell 56 million years ago', dur: 5000, dT: 5, col: '#E8A0FF' },
    { k: 'now', name: 'since 1850', dur: 170, dT: 1.2, col: '#FF8A80' },
    { k: 'path', name: 'a 3 °C century ahead', dur: 100, dT: 3, col: '#FF6E6E' }
  ];


  /* ============================================================
     THE LAB — set-ups, parameters, the run
     ============================================================ */
  const SETUPS = [
    { value: 'budget', label: 'Energy in, energy out', teaches: ['F1.1', 'F1.2'] },
    { value: 'tyndall', label: 'Tyndall’s tube: which gases stop heat?', teaches: ['F3.1', 'F1.3'] },
    { value: 'jars', label: 'The jar demonstration — and Wood’s test', teaches: ['F1.3'] },
    { value: 'feedback', label: 'Ice, vapour and clouds: feedbacks', teaches: ['F1.4', 'F1.5'] },
    { value: 'causes', label: 'What warmed the world since 1850?', teaches: ['F3.2', 'F3.3', 'F3.4'] },
    { value: 'timescales', label: 'Fast changes and slow ones', teaches: ['F3.5'] }
  ];
  const is = v => S => S.p.setup === v;
  const BASE = {
    setup: 'budget', pre: 0, pace: 1, names: 'flows',
    S0: 1361, cloud: 67, ice: 6, land: 'today', co2: 280, air: 'today', wv: true, mix: 70,
    gas: 'CO2', lp: 0, len: 1.2, src: 100, win: 'salt', land2: 'amount',
    src2: 'lamp', dist: 0.3, watts: 150, gasA: 'air', lidA: true, wallA: 'glass', gasB: 'co2', lidB: true, wallB: 'glass', irView: false,
    fco2: 280, sun: 100, iceFb: true, wvFb: true, cloudFb: true, transport: true, start: 'today', tint: true,
    fossil: true, cement: true, farming: true, clearing: true, haze: true, other: true, sunF: true, volcano: true, wobble: true, ecs: 3, aer: 1.1, gamma: 0.73, seed: 1,
    kick: 'volcano', aod: 0.15, tsi: 1.0, gtc: 1000, rate: 10, years: 100, orb: 1, slow: false, ecsK: 3
  };
  const SETUP_DEFAULTS = { budget: { pace: 1 }, tyndall: {}, jars: { pace: 60 }, feedback: { pace: 5 }, causes: { pace: 6 }, timescales: {} };
  function preset(o) { return Object.assign({}, BASE, SETUP_DEFAULTS[o.setup || BASE.setup] || {}, o, { pre: 1 }); }
  const budgetOpts = p => ({ S0: p.S0, cloud: p.cloud / 100, ice: p.ice / 100, land: p.land, co2: p.co2, air: p.air, wv: !!p.wv, mix: p.mix });
  const tubeOpts = p => ({ gas: p.gas, p: Math.pow(10, p.lp) / 29.92, len: p.len, src: p.src, win: p.win });
  const jarOpts = p => ({ src: p.src2, dist: p.dist, watts: p.watts });
  const sideA = p => ({ gas: p.gasA, lid: !!p.lidA, wall: p.wallA }), sideB = p => ({ gas: p.gasB, lid: !!p.lidB, wall: p.wallB });
  const fbOpts = p => ({ transport: !!p.transport, ice: !!p.iceFb, wv: !!p.wvFb, clouds: !!p.cloudFb, sun: p.sun, co2: p.fco2 });
  const causeOpts = p => ({ fossil: !!p.fossil, cement: !!p.cement, farming: !!p.farming, clearing: !!p.clearing, haze: !!p.haze, other: !!p.other, sun: !!p.sunF, volcano: !!p.volcano, wobble: !!p.wobble, seed: Math.round(p.seed), ecs: p.ecs, gamma: p.gamma, aer: p.aer });
  const kickOpts = p => ({ kick: p.kick, aod: p.aod, tsi: p.tsi, gtc: p.gtc, rate: p.rate, years: Math.round(p.years), orb: p.orb, slow: !!p.slow, ecs: p.ecsK });
  const T_CAUSE0 = 1850, T_CAUSE1 = 2023;
  /* what a set-up opens on when the student walks in by its tab: a state its question can start from */
  const ENTER = { budget: { co2: 280, air: 'today' }, tyndall: { gas: 'N2', win: 'salt' }, jars: { pace: 120, gasA: 'air', gasB: 'co2', lidA: true, lidB: true, wallA: 'glass', wallB: 'glass' }, feedback: { sun: 100, iceFb: true, fco2: 280, start: 'today' }, causes: {}, timescales: { kick: 'volcano' } };
  /* the ice on the planet: where the ice feedback is switched off its whiteness is held, so its edge stays where the planet had it */
  const whiteT = S => S.p.iceFb ? S.Tlat : S.T0, edgeOf = S => iceEdge(whiteT(S));
  function setup(S) {
    const p = S.p, first = S._lastSetup === undefined;
    if (first ? p.setup !== BASE.setup : (!p.pre && S._lastSetup !== p.setup)) Object.assign(p, SETUP_DEFAULTS[p.setup] || {});
    if (p._su && p._su !== p.setup && !p.pre) Object.assign(p, ENTER[p.setup]); p._su = p.setup; p.pre = 0; S._lastSetup = p.setup;
    S.t = 0; S.ts = 0; S.hist = []; S._lastRec = -1; S.anim = 0;
    if (p.setup === 'budget') { S.B = { T: BUD.T0, t: 0 }; S.bk = ''; S.pk = 0; S.Tch = BUD.T0; S.Teq = budgetEq(budgetOpts(p)); record(S, true); }
    if (p.setup === 'tyndall') { S.tube = thermopile(tubeOpts(p)); S.needle = 0; }
    if (p.setup === 'jars') { S.JA = jarStart(); S.JB = jarStart(); record(S, true); }
    if (p.setup === 'feedback') {
      const o = fbOpts(p), base = ebmBase(o.transport);
      S.base = base;
      S.Tlat = p.start === 'snowball' ? new Float64Array(EBM.N).fill(-45) : Float64Array.from(ebmBase(true).T);
      S.T0 = Float64Array.from(S.Tlat); if (!p.iceFb) S.base = Object.assign({}, base, { alpha: Float64Array.from(S.T0, (v, i) => iceA(v, EBX[i])) }); S.m0 = meanOf(S.T0); S.e0 = edgeOf(S);
      S.year = 0; record(S, true);
    }
    if (p.setup === 'causes') { S.run = causesRun(causeOpts(p)); S.year = T_CAUSE0; }
    if (p.setup === 'timescales') { S.kick = kickRun(kickOpts(p)); S.logt = -1.5; S.tk = 0; }
    if (!S.cam && L.Camera) S.cam = L.Camera({ theta: -1.57, phi: .3, dist: 3, target: [0, 0, 0], fov: .62 });
    if (S.cam && S.camFor !== p.setup) { S.camFor = p.setup; S.cam._fit = null; S.cam.minDist = .1; S.cam.maxDist = 16; }
  }
  function record(S, force) {
    const p = S.p;
    if (p.setup === 'budget') { const m = Math.floor(S.B.t * 4); if (!force && m === S._lastRec) return; S._lastRec = m; const f = fluxes(budgetOpts(p), S.B.T); S.hist.push([S.B.t, S.B.T - 273.15, f.N]); }
    if (p.setup === 'jars') { const m = Math.floor(S.JA.t / 15); if (!force && m === S._lastRec) return; S._lastRec = m; S.hist.push([S.JA.t / 60, S.JA.a - 273.15, S.JB.a - 273.15, S.JA.b - 273.15, S.JB.b - 273.15]); }
    if (p.setup === 'feedback') { const m = Math.floor(S.year); if (!force && m === S._lastRec) return; S._lastRec = m; S.hist.push([S.year, meanOf(S.Tlat), edgeOf(S)]); }
  }
  function step(S, dt) {
    const p = S.p, pace = +p.pace || 1;
    S.t += dt; S.anim += dt; S.ta = S.anim;
    if (p.setup === 'budget') { if (S.B.t < 60) { const bk = JSON.stringify(budgetOpts(p)), n0 = fluxes(budgetOpts(p), S.B.T).N; if (S.bk !== bk) S.Tch = S.B.T; if (S.bk !== bk || Math.abs(n0) > Math.abs(S.pk)) { S.bk = bk; S.pk = n0; }      /* Tch: the temperature when a setting last changed */ budgetStep(S.B, budgetOpts(p), Math.min(dt * (S.B.t < 1.2 && Math.abs(S.Teq - S.B.T) > .3 ? Math.min(pace, .35) : pace), 0.5)); record(S);      /* the first year runs slowly: the gap is widest then */ } }
    else if (p.setup === 'tyndall') { const want = S.tube.deflect; S.needle += (want - S.needle) * (1 - Math.exp(-dt / 0.6)); S.ts += dt; }
    else if (p.setup === 'jars') { if (S.JA.t < 3600) { const h = Math.min(dt * pace, 60); jarStep(S.JA, jarOpts(p), sideA(p), h); jarStep(S.JB, jarOpts(p), sideB(p), h); record(S); } }
    else if (p.setup === 'feedback') { if (S.year < 200) { const h = Math.min(dt * pace, 2); ebmStep(S.Tlat, fbOpts(p), S.base, h); S.year += h; record(S); } }
    else if (p.setup === 'causes') { S.year = Math.min(T_CAUSE1, S.year + dt * pace); }
    else if (p.setup === 'timescales') { const tEnd = p.kick === 'orbit' ? 5 : 4; S.logt = Math.min(tEnd, S.logt + dt * 0.4); S.tk = Math.pow(10, S.logt); }
  }

  /* ============================================================
     THE STAGE — six places in GL3 (docs/GL3_GUIDE.md)
     ============================================================ */
  const cdeg = K => (K - 273.15).toFixed(1) + ' °C', PI = Math.PI, UP = [PI / 2, 0, 0], BG = '#141A24', lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }, h01 = (i, j) => { const s = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return s - Math.floor(s); };
  const sg = (v, d) => (Math.abs(v) < .5 * Math.pow(10, -d) ? '' : v > 0 ? '+' : '−') + Math.abs(v).toFixed(d);
  /* keep a label off a box of the scene: P and Q are two opposite corners */
  const keepOff = (S, o, ...B) => { B.forEach(([P, Q]) => { const a = window.GL3.at(S, P), b = window.GL3.at(S, Q); if (a && b) o.avoid.push({ x: Math.min(a.x, b.x) - 3, y: Math.min(a.y, b.y) - 3, w: Math.abs(b.x - a.x) + 6, h: Math.abs(b.y - a.y) + 6 }); }); return o; };
  const hdr = g => ({ avoid: [{ x: 0, y: 0, w: g.w, h: kit().HDR }, { x: 0, y: kit().HDR, w: Math.min(g.w, 470), h: 40 }] });
  function causeAt(S) {                                        // the year's own numbers, interpolated
    const R = S.run, y = S.year, i = clamp(Math.floor(y - 1750), 0, R.rows.length - 1), j = Math.min(R.rows.length - 1, i + 1), u = y - Math.floor(y);
    const li = a => a[i] + (a[j] - a[i]) * u;
    return { i, row: R.rows[i], T: li(R.T), y };
  }
  const head = (g, S) => { const h = headerOf(S), m = t => String(t || '').replace(/(^|[^\w–])-(\d)/g, '$1−$2').replace(/co2/g, 'CO₂'); kit().header(g, m(h[0]), m(h[2]) + (S.p.setup === 'jars' ? ' · ' + (S.JA.t / 60).toFixed(0) + ' min' : S.p.setup === 'budget' ? ' · settles at ' + cdeg(S.Teq).replace('-', '−') : '')); };
  /* a wave train: radiant heat or light crossing space, as wide as the power it carries. .wave(from, to, power 0…1, t) */
  function waves(K, colour, n) {
    const T = K.T, L = []; for (let i = 0; i < n; i++) { const t = K.swarm(46, .5, 'glow', { seg: 6, cast: false, m: { color: colour, transparent: true, opacity: .9 }, order: 6 }); L.push(t); } const V = K.T.Vector3, zz = new V(0, 0, 1), dv = new V(), qh = new K.T.Quaternion(), HD = K.swarm(n, new K.T.ConeGeometry(1, 2.3, 14).rotateX(PI / 2).translate(0, 0, .6), 'glow', { cast: false, m: { color: colour, transparent: true, opacity: .95 }, order: 6 }), Hs = Array.from({ length: n }, () => null), heads = () => { let k = 0; Hs.forEach(h => { if (h) { qh.setFromUnitVectors(zz, dv.set(h[3], h[4], h[5]).normalize()); HD.at(k++, h[0], h[1], h[2], h[6], qh); } }); HD.done(k); }; void T;
    return { set: (k, a, b, w, t, amp, thin) => { const s = L[k], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; const we = thin ? w * thin(1) : w; Hs[k] = w <= .002 || we <= .0016 ? null : [b[0], b[1], b[2], d[0], d[1], d[2], Math.max(we * 1.7, w * .5)]; heads(); if (w <= .002) { s.done(0); return; } const n = 46; for (let i = 0; i < n; i++) { const u = (i / n + t * .22) % 1, q = Math.sin(u * l * 26) * (amp == null ? .022 : amp), nx = -d[2] / l, nz = d[0] / l; s.at(i, a[0] + d[0] * u + nx * q, a[1] + d[1] * u, a[2] + d[2] * u + nz * q, (thin ? w * thin(u) : w) * (.55 + .45 * Math.sin(PI * Math.min(1, u * 1.04)))); } s.done(n); } };
  }

  /* ---------- the climate system on a block of the Earth ---------- */
  const BW = 4.6, BD = 2.6;
  function drawBudget(S, g) {
    const nar = g.w < 560, p = S.p, K0 = kit(), G = window.GL3, o = budgetOpts(p), f = fluxes(o, S.B.T), F = window.A3_6F.f6;
    const sc = G.scene(S, 'climate' + p.land + (nar ? 'n' : ''), K => {
      const A = window.A3_6F; K.space(); const iceV = { v: -1 }, hf = (u, v) => { const x = (u - .5) * BW, y = (v - .5) * BD, sea = smooth(-.35, -.05, x + .10 * Math.sin(y * 4)); return lerp(-.26, .05 + .035 * F.fbm(u * 10, v * 7), sea) + sea * .62 * Math.exp(-(Math.pow(x - .55, 2) * 3 + Math.pow(y - .75, 2) * 4)) * (.6 + .8 * F.fbm(u * 6, v * 6)) + .05 * smooth(1.35, 1.7, x) * Math.abs(Math.sin(x * 9 + 2 * Math.sin(y * 5))); };
      const dry = p.land === 'desert' ? -9 : p.land === 'forest' ? 9 : p.land === 'crops' ? 9 : 1.25; const ter = K.terrain(BW, BD, 190, 110, hf, () => '#777777', { skirt: -.42 }); A.strata(ter, ['#4A3626', '#8A6F50', '#A98C66', '#77675A', '#B39B78', '#6E6259'], { k: 11 });
      const SW = 2.12, wt = K.water(SW, BD - .02, { at: [-BW / 2 + SW / 2 + .01, 0, 0], ripple: .009, m: { opacity: .84, color: '#1F6C94' } }); K.box([SW - .10, .004, .27], 'liquid', { at: [-BW / 2 + SW / 2 - .04, -BD / 2 + .003, -.135], bevel: 0, order: 2, m: { opacity: .5, color: '#2D7FA8', side: K.T.FrontSide } });
      const fl = K.swarm(60, new K.T.CylinderGeometry(1, 1, 1, 7).rotateX(PI / 2), 'matt', { m: { color: '#F4F9FC' } }), FL = Array.from({ length: 60 }, (_, i) => [-BW / 2 + .10 + h01(i, 1) * 1.6, -BD / 2 + .15 + h01(i, 2) * (BD - .3), .05 + .10 * h01(i, 3), h01(i, 4) * 3]).sort((a, b) => (b[1] - a[1]) + (a[0] - b[0]) * .3);
      const T = []; for (let i = 0; i < 900 && T.length < 260; i++) { const u = h01(i, 11), v = h01(i, 12), x = (u - .5) * BW, z = hf(u, v); if (z > .05 && z < .34 && x > .02 && x < dry && (p.land !== 'crops' || i % 9 === 0)) T.push([x, (v - .5) * BD, z - .005, .10 + .07 * h01(i, 13)]); } const wood = A.conifers(K, T); let field = null; if (p.land === 'today' || p.land === 'crops') { const rw = K.swarm(300, new K.T.SphereGeometry(1, 6, 5), 'leaf', { m: { color: '#C2A646' } }); let a = 0; for (let j = 0; j < 12; j++) for (let i = 0; i < 25; i++) { const x = (p.land === 'crops' ? .25 : .75) + i * .034 * (p.land === 'crops' ? 1.5 : .6), y = -1.15 + j * .045 * (p.land === 'crops' ? 2.4 : 1), z = hf(x / BW + .5, y / BD + .5); rw.at(a++, x, y, z + .008, .013); } rw.done(a); field = rw; }
      const M = K.tex.puff(), CL = Array.from({ length: 240 }, (_, i) => { const s = new K.T.Sprite(new K.T.SpriteMaterial({ map: M, color: i % 5 ? '#FFFFFF' : '#C9D6E2', transparent: true, depthWrite: false, opacity: .85 })), c = i % 10; s.position.set(-1.85 + c * .42 + (h01(i, 5) - .5) * .42, -.7 + h01(c, 6) * 1.5 + (h01(i, 7) - .5) * .4, .98 + h01(i, 8) * .13); s.scale.set(.42 + h01(i, 9) * .30, .26 + h01(i, 10) * .14, 1); s.renderOrder = 4; K.root.add(s); s.c = c; return s; });
      const air = K.box([BW, BD, .95], 'glass', { at: [0, 0, .62], bevel: .05, order: 7, m: { color: '#7FC4FF', opacity: .045, side: K.T.FrontSide } }), sun = K.sphere(.26, 'glow', { at: [-2.55, .5, 2.02], m: { color: '#FFF3C4' }, cast: false }); K.glow('#FFD27A', 1.9, { at: [-2.55, .5, 2.02], alpha: .95 });
      const spk = K.swarm(420, 1, 'glow', { seg: 8, cast: false, m: { color: '#FFB52E' } }), cold = new K.T.Color('#2F7BFF'), hotC = new K.T.Color('#FF4A1E'), airC = new K.T.Color('#7FC4FF'); const wy = waves(K, '#FFD84A', 4), wr = waves(K, '#FF5A36', 4), wb = waves(K, '#FFF6D0', 3), pg = A.poleGauge(K, { at: [BW / 2 + .30, -BD / 2 + .06, -.36], h: 1.75, w: .42, lo: 100, hi: 2000, n: 1, tu: -.24, fmt: () => '' }); const tk = K.screen(.25, 1.75, { at: [BW / 2 + .395, -BD / 2 + .033, -.36 + .875], rot: UP, px: 256, lit: false, clear: true }); tk.paint('t', (x, W, H) => { x.fillStyle = '#1D232C'; x.font = '700 92px ' + F.SANS; x.textAlign = 'left'; x.textBaseline = 'middle'; [500, 1000, 1500].forEach(v => x.fillText(String(v), W * .04, H * (1 - (v - 100) / 1900))); });
      const MP = nar ? [[-1.18, -1.22], [1.18, -1.22], [-1.18, -2.18]] : [[-1.80, -.44], [-.86, -.44], [.08, -.44]], mt = ['SUNLIGHT KEPT', 'HEAT SENT OUT', 'SURFACE'].map((t, i) => K.meter(t, { at: [MP[i][0], -BD / 2 - .32, MP[i][1]], w: nar ? 2.2 : .84, h: nar ? .80 : .46, named: true, fs: .76 }));
      // the balance: a needle that shows a gap of a few W/m² the rays are too coarse for
      const bal = A.monitor(K, nar ? { at: [1.18, -BD / 2 - .36, -2.22], w: 2.12, h: .84, px: 1000 } : { at: [1.30, -BD / 2 - .36, -.50], w: 1.42, h: .62, px: 1000 }), balDraw = (N, pk) => (x, W, H) => { x.fillStyle = '#F7F4EA'; x.fillRect(0, 0, W, H); const k = nar ? 1.35 : 1, off = Math.abs(N) > 5.4, cx = W / 2, cy = H * .72, R = H * .50, an = v => -PI / 2 + clamp(v, -5.4, 5.4) / 5 * 1.02; x.lineCap = 'butt'; [[-5.4, -.25, '#3E7FC0'], [-.25, .25, '#2E9A55'], [.25, 5.4, '#D8532F']].forEach(([a, b, c]) => { x.strokeStyle = c; x.lineWidth = H * .085; x.beginPath(); x.arc(cx, cy, R, an(a), an(b)); x.stroke(); }); x.fillStyle = '#20262E'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * .11 * k + 'px ' + F.SANS; [-5, 0, 5].forEach(v => x.fillText(v > 0 ? '+5' : v < 0 ? '−5' : '0', cx + Math.cos(an(v)) * R * (v ? 1.27 : 1), cy + Math.sin(an(v)) * R * (v ? 1.18 : 1.24))); x.font = '700 ' + H * .125 * k + 'px ' + F.SANS; x.textAlign = 'left'; x.fillStyle = '#3E6FA8'; x.fillText('cools', W * .025, H * .70); x.textAlign = 'right'; x.fillStyle = '#B8432A'; x.fillText('warms', W * .975, H * .70); if (Math.abs(pk) > .25 && Math.abs(pk - N) > .2) { x.save(); x.translate(cx, cy); x.rotate(an(pk) + PI / 2); x.strokeStyle = 'rgba(32,38,46,.45)'; x.lineWidth = H * .018; x.setLineDash([H * .04, H * .025]); x.beginPath(); x.moveTo(0, -H * .06); x.lineTo(0, -R * 1.02); x.stroke(); x.restore(); if (!nar) { x.textAlign = 'left'; x.fillStyle = '#5F6670'; x.font = '600 ' + H * .105 + 'px ' + F.SANS; x.fillText('dotted:', W * .02, H * .10); x.fillText('widest gap', W * .02, H * .10 + H * .115); } } x.save(); x.translate(cx, cy); x.rotate(an(N) + PI / 2); x.fillStyle = '#20262E'; x.beginPath(); x.moveTo(-H * .022, 0); x.lineTo(0, -R * 1.02); x.lineTo(H * .022, 0); x.fill(); x.restore(); x.beginPath(); x.arc(cx, cy, H * .05, 0, TAU); x.fill(); x.textAlign = 'center'; x.font = '700 ' + H * .15 * (nar ? 1.15 : 1) + 'px ' + F.SANS; x.fillStyle = Math.abs(N) < .25 ? '#1E7A3C' : N > 0 ? '#B8432A' : '#2F62A0'; x.fillText('kept − out: ' + sg(N, 1) + (off ? ', off the scale' : ' W/m²'), cx, H * .90, W * .96); }; if (nar) K.box([4.7, .06, 2.0], 'wood', { at: [0, -BD / 2 - .14, -1.36], m: { color: '#6E5238' } });
      const pack = K.box([SW - .06, BD - .06, .05], 'ice', { at: [-BW / 2 + SW / 2, 0, .012], bevel: .02, order: 3, m: { color: '#EFF6FA', opacity: .96 } }); 
      return s => {
        const q = s.p, oo = budgetOpts(q), r = fluxes(oo, s.B.T), t = s.anim, A2 = r.A, cs = oo.cloud * A2.cld * r.Q, gs = (1 - oo.cloud) * BUD.t2 * A2.as * r.Q, wk = Math.min(.00031, .13 / Math.max(r.Q, r.sT4 - r.window, r.G, r.airOut)), W = v => Math.max(0, v) * wk, ice = oo.ice;      // one scale for every ray, set by the largest
        const Tc = s.B.T - 273.15, alive = !(Tc > 45 || Tc < -12 || ice > .6), burnt = Tc > 45; if (Math.abs(iceV.v - ice) > .004 || iceV.b !== alive + '' + burnt) { iceV.v = ice; iceV.b = alive + '' + burnt; ter.set(hf, (u, v, z, sl) => { const x = (u - .5) * BW, y = (v - .5) * BD, n = F.fbm(u * 60, v * 34), snow = ice > .004 && (z > .64 - ice * 1.9 + (n - .45) * .16 - (y > .4 ? .06 : 0) || ice > .35 && n < ice * 1.05); if (z < -.02) return '#8A7D5E'; if (snow) return n > .5 ? '#FFFFFF' : '#E6EEF5'; if (z < .028) return '#DCCB9E'; if (p.land === 'desert' || (p.land === 'today' && x > 1.25)) return n > .5 ? '#D9B27A' : '#C79B62'; if (!alive) return burnt ? (n > .5 ? '#A98A62' : '#8E6F4C') : n > .5 ? '#8F8A74' : '#7A7563'; if (sl > .32) return '#80786E'; if (p.land === 'crops' || (p.land === 'today' && x > .7 && y < -.3)) return n > .5 ? '#B8A24E' : '#9C8F48'; return n > .5 ? '#5F8A40' : '#507A36'; }); let k = 0; const nf = Math.round(60 * clamp(ice * 3.2, 0, 1)); FL.slice(0, nf).forEach(a => { fl.at(k++, a[0], a[1], .012, [a[2] * (1 + ice), a[2] * .8 * (1 + ice), .035]); }); fl.done(k); const cov = smooth(.30, 1, ice); pack.visible = cov > .02; pack.scale.x = Math.max(.01, cov); pack.position.x = -BW / 2 + .03 + (SW - .06) / 2 * cov; }
        [wood, wood && wood.trunks, field].forEach(o => { if (o) o.visible = alive; });      // nothing grows in such heat or cold
        CL.forEach(c => { c.visible = c.c < oo.cloud * 10 + .001 && oo.cloud > .005; c.material.opacity = .55 + .35 * oo.cloud; }); air.visible = oo.air !== 'none'; air.material.opacity = .03 + .05 * clamp(Math.log(q.co2 / 100) / 3, 0, 1); wt.step(t);
        const hold = K.veiled(), a = hold ? 0 : 1; const PC = [-1.15, .15, 1.16], dn = (r.Q - cs) / 2, hot = q.names === 'parts' ? 0 : a; wy.set(0, [-2.32, .40, 1.86], PC, W(r.Q), t); wy.set(1, PC, [-1.40, -.45, .05], W(dn), t + .3); wy.set(2, PC, [.12, -.50, .14], W(dn), t + .6); wy.set(3, [0, 0, 0], [0, 0, 1], 0, t);
        wb.set(0, [-1.10, .12, 1.18], [-.62, -.10, 2.0], a * W(cs), t); wb.set(1, [-.02, -.40, .22], [-.10, -.20, 2.0], a * W(r.Q - r.asr - cs), t); wb.set(2, [0, 0, 0], [0, 0, 1], 0, t);
        wr.set(0, [1.20, -.55, .10], [1.30, -.60, 2.0], hot * W(r.window), t); wr.set(1, [1.62, -.3, 1.05], [1.80, -.35, 2.0], hot * W(r.airOut), t); wr.set(2, [2.10, -.35, .86], [2.10, -.95, .27], hot * W(r.G), t); wr.set(3, [.44, -.90, .10], [.44, -.94, .95], hot * W(r.sT4 - r.window), t);
        { const nd = oo.air === 'none' ? 0 : Math.min(420, Math.round(q.co2 / 5)); for (let i = 0; i < nd; i++) { spk.at(i, ((h01(i, 31) + t * .004 * (i % 2 ? 1 : -1)) % 1 + 1) % 1 * (BW - .16) - BW / 2 + .08, (h01(i, 32) - .5) * (BD - .16), .24 + ((h01(i, 33) + t * .006) % 1) * .80, .019); } spk.done(nd); }
        { const dT = hold ? 0 : s.B.T - BUD.T0, hk = 1 - Math.exp(-Math.abs(dT) / 2.2); air.material.color.copy(airC).lerp(dT > 0 ? hotC : cold, hk); air.material.opacity += .15 * hk; }
        bal.paint(r.N.toFixed(1) + (s.pk || 0).toFixed(1), balDraw(r.N, hold ? 0 : s.pk || 0)); pg.set(oo.air === 'none' ? 100 : q.co2); mt[0].show(r.asr.toFixed(0), 'W/m²', '#FFE08A'); mt[1].show(r.olr.toFixed(0), 'W/m²', '#FF9A7A'); mt[2].show((s.B.T - 273.15).toFixed(1), '°C', s.B.T < 273.15 ? '#8FD0FF' : '#7CF0B0');
      };
    }, { focus: [0, 0, .4], radius: 3.4, env: .34, key: 3.0, light: [-.75, .15, .9], frame: [[nar ? -2.36 : -2.45, -1.62, nar ? -2.26 : -.52], [nar ? 2.80 : 2.78, .3, 2.12]], view: { theta: -PI / 2 + .02, phi: .20 } });
    G.draw(g, S, sc, { bg: '#05070E' }); const hx = BW / 2 + .30 - .101, hy = -BD / 2 + .03, zz = -.36 + 1.75 * (p.co2 - 100) / 1900; S._pole = [[hx, hy, -.36], [hx, hy, 1.39], 100, 2000]; if (o.air !== 'none') G.handle(g, S, [hx, hy, zz], 'co2');
    const A2 = f.A; const nw = g.w < 560, sh = g.w < 760, hq = asks().held(S), u = v => v.toFixed(0) + ' W/m²', clr = f.Q * (1 - o.cloud), pt = { clouds: f.reflCloud, air: clr * BUD.ray, ocean: clr * BUD.t2 * A2.parts.ocean, land: clr * BUD.t2 * A2.parts.land, ice: clr * BUD.t2 * A2.parts.ice }, part = (at, side, text, v, sub, there) => there === 0 ? null : { at, text: text + (nw && !hq ? (text[3] === ':' ? ' ' : ', ') + v.toFixed(0) : ''), sub: hq || nw ? null : v < .05 && p.cloud >= 100 ? 'under cloud: sends back 0' : sub || 'sends back ' + u(v), side, colour: '#FFF6D0' }, live = { today: 'forest and fields', forest: 'forest', crops: 'fields of crops' }[p.land], dT = S.B.T - BUD.T0, gone = S.B.T > 318 || S.B.T < 261;
    G.labels(g, S, [nw ? null : { key: 3, at: nw ? [hx, hy, zz] : [hx + .10, hy, -.38], r: nw ? 12 : 0, text: o.air === 'none' ? (sh ? 'gases: none' : 'no greenhouse gases') : Math.round(p.co2) + ' ppm CO₂', sub: o.air === 'none' || p.names === 'parts' ? null : 'one gold dot: 5 ppm', side: nw ? 'l' : 'b', colour: '#FFE2A0' }, ...(p.names === 'parts' ? [part(nw || o.air === 'none' ? [-.10, .1, 1.08] : [1.55, .1, 1.05], 't', nw && !hq ? 'air: clouds ' + pt.clouds.toFixed(0) + ', clear' : 'air', nw ? pt.air : pt.clouds + pt.air, 'clouds ' + pt.clouds.toFixed(0) + ' + clear air ' + pt.air.toFixed(0) + ' W/m² sent back'), part([-1.75, -1.1, .02], 'l', 'water', pt.ocean, null, A2.oc), part([.55, .72, .60], 't', 'ice', pt.ice, null, A2.i), part(p.land === 'today' || p.land === 'desert' ? [1.95, -.70, .10] : [2.20, -1.29, .0], 'r', 'land', pt.land, live && !gone ? 'with its plants, ' + u(pt.land) : null, A2.l), !live || gone || A2.l < .01 ? null : { at: [.75, -.62, .16], text: 'living things', sub: sh ? null : live, side: 'b', colour: '#CFF5B8' }]
      : [S.B.T < 268 && p.ice < 60 ? { at: [-1.6, .5, .03], text: 'ice held by its slider', side: 'l' } : { key: 2, at: nw ? [-2.20, .38, 1.78] : [-1.95, .30, 1.65], text: (nw ? 'light in' : 'sunlight') + (sh ? ', ' + f.Q.toFixed(0) : ''), sub: sh ? null : u(f.Q) + ' arrive', side: 'l', colour: '#FFE79A' }, { tells: 1, key: 4, at: p.cloud < 12 ? [-.09, -.22, 1.80] : [-.70, -.07, 1.86], text: (nw ? 'light back' : 'sunlight sent back') + (sh ? ', ' + f.reflected.toFixed(0) : ''), sub: sh ? null : p.cloud < 12 ? u(f.reflected) : f.reflCloud.toFixed(0) + ' by clouds, ' + f.reflClear.toFixed(0) + ' by air and ground', side: nw ? 'r' : 't', colour: '#FFF6D0' }, nw && p.co2 > 1400 && o.air !== 'none' ? null : { tells: 1, key: 1, at: f.airOut < f.window * .2 ? [1.29, -.59, 1.80] : [1.77, -.34, 1.85], text: (nw ? 'heat out' : 'heat to space') + (sh ? ', ' + f.olr.toFixed(0) : ''), sub: sh ? null : o.air === 'none' ? u(f.olr) : f.window.toFixed(0) + ' from the ground + ' + f.airOut.toFixed(0) + ' from the air', side: 'r', colour: '#FFB8A0' }, nw || f.sT4 - f.window < 1 || f.sT4 < 120 ? null : { tells: 1, at: f.sT4 - f.window < f.window * .2 ? [1.24, -.57, .80] : [.44, -.94, 1.12], text: sh ? 'from the ground, ' + f.sT4.toFixed(0) : 'heat from the ground: ' + f.sT4.toFixed(0), sub: (f.sT4 - f.window).toFixed(0) + ' caught by the air', side: 't', colour: '#FFB8A0' }, f.G < 10 ? null : { tells: 1, key: nw ? 1 : 0, at: nw ? [2.08, -.98, .20] : [2.10, -.36, .85], text: sh ? 'back down, ' + f.G.toFixed(0) : 'sent back down: ' + f.G.toFixed(0), sub: sh ? null : 'simple model', side: nw ? 'b' : 'l', colour: '#FFB8A0' }])], keepOff(S, Object.assign(hdr(g), { max: 5 }), p.names === 'parts' || f.G < 10 ? [[0, hy, -.36], [.01, hy, -.37]] : [[2.02, -.36, .80], [2.18, -.95, .20]], [[-1.32, .15, 1.36], [-.92, .15, 1.02]], nar || p.names === 'parts' ? [[0, hy, -.36], [.01, hy, -.37]] : [[BW / 2 + .26, hy, 1.39], [BW / 2 + .50, hy, -.36]], nar ? [[-2.3, -BD / 2 - .34, -.36], [2.3, -BD / 2 - .34, -2.24]] : [[-2.24, -BD / 2 - .34, .06], [2.04, -BD / 2 - .34, -.50]]));
    head(g, S);
  }

  /* ---------- Tyndall's tube ---------- */
  const TL = len => .22 + .36 * len, TZ = .19;
  function drawTyndall(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, L = TL(p.len), x0 = -.40, x1 = x0 + L, T = S.tube, gc = GASES[p.gas];
    const sc = G.scene(S, 'tyndall' + p.len + p.win + (g.w < 560), K => {
      const A = window.A3_6F, F = A.f6; K.lab({ w: 1.9, d: .85, top: 'wood', room: .75 }); void A;
      // Leslie's cube over a burner
      const cx = x0 - .10; K.box([.10, .10, .10], 'copper', { at: [cx, 0, TZ], bevel: .004 }); K.box([.002, .088, .088], 'matt', { at: [cx + .0505, 0, TZ], m: { color: '#0D0E11' }, bevel: 0 }); K.cyl(.012, .02, 'copper', { at: [cx, 0, TZ + .05] }); const st = K.puffs(9, { at: [cx, 0, TZ + .075], spread: .008, rise: .10, size: .022, alpha: .2 }); [[-.055, -.055], [.055, -.055], [0, .06]].forEach(q => K.rod([cx + q[0], q[1], 0], [cx + q[0] * .8, q[1] * .8, TZ - .05], .004, 'iron')); K.cyl(.062, .005, 'iron', { at: [cx, 0, TZ - .055] }); const bn = K.group({ at: [cx, 0, 0] }); bn.scale.setScalar(.80); const bu = K.burner({ in: bn });
      // the brass tube, its near side cut away
      const tb = K.group(), R = .040; K.lathe([[R - .003, 0], [R, 0], [R, L], [R - .003, L]], 'brass', { in: tb, at: [x0, 0, TZ], dir: [1, 0, 0], m: { side: K.T.DoubleSide } }); K.cut(tb, [0, -1, .35], .012); [0, 1].forEach(e => { const x = e ? x1 : x0; K.lathe([[R - .001, -.005], [R + .012, -.005], [R + .012, .005], [R - .001, .005]], 'brass', { at: [x, 0, TZ], dir: [1, 0, 0] }); for (let i = 0; i < 6; i++) K.cyl(.0026, .013, 'steel', { at: [x - .0065, Math.cos(i / 6 * TAU) * .046, TZ + Math.sin(i / 6 * TAU) * .046], dir: [1, 0, 0], seg: 10 }); if (p.win !== 'none') K.cyl(R - .001, .006, p.win === 'salt' ? 'ice' : 'glass', { at: [x - .003, 0, TZ], dir: [1, 0, 0], bevel: 0, order: 5, m: p.win === 'salt' ? { opacity: .30, color: '#FFF4F0' } : { opacity: .22, color: '#B8E0D0' } }); }); [x0 + L * .15, x0 + L * .85].forEach(x => { K.box([.02, .07, .012], 'wood', { at: [x, 0, .006] }); K.box([.016, .024, TZ - R], 'wood', { at: [x, 0, (TZ - R) / 2], m: { color: '#6E4A30' } }); });
      const fill = K.cyl(R - .004, L - .01, 'liquid', { at: [x0 + .005, 0, TZ], dir: [1, 0, 0], bevel: 0, order: 3, m: { opacity: .10 } }), mol = K.swarm(420, .0028, 'glow', { seg: 8, cast: false, m: { color: '#FFFFFF' } }), Pm = Array.from({ length: 420 }, (_, i) => { const a = h01(i, 1) * TAU, r = Math.sqrt(h01(i, 2)) * (R - .008); return [x0 + .01 + h01(i, 3) * (L - .02), Math.cos(a) * r, TZ + Math.sin(a) * r, h01(i, 4) * 6]; });
      const w = waves(K, '#FF5A2A', 3);
      // thermopile and galvanometer
      const tx = x1 + .075; K.lathe([[.030, 0], [.014, .038], [.013, .038], [.029, 0]], 'brass', { at: [x1 + .022, 0, TZ], dir: [1, 0, 0], m: { side: K.T.DoubleSide } }); K.lathe([[0, 0], [.020, 0], [.020, .045], [.014, .052], [0, .052]], 'brass', { at: [x1 + .060, 0, TZ], dir: [1, 0, 0] }); K.cyl(.0045, TZ - .02, 'chrome', { at: [tx, 0, .01] }); K.cyl(.028, .012, 'castIron', { at: [tx, 0, 0] });
      const gx = x1 + .20, gv = K.group({ at: [gx + .03, -.13, .085], rot: [.98, 0, -.10] }); gv.scale.setScalar(1.45); K.box([.20, .10, .012], 'wood', { at: [gx + .03, -.09, .006], m: { color: '#6E4A30' } }); K.box([.05, .035, .11], 'wood', { at: [gx + .03, -.055, .06], m: { color: '#6E4A30' } }); K.cyl(.088, .016, 'wood', { in: gv }); [0, 1, 2].forEach(i => { const a = i / 3 * TAU + .4; K.cyl(.008, .012, 'brass', { in: gv, at: [Math.cos(a) * .076, Math.sin(a) * .076, .016] }); }); const dial = K.screen(.13, .13, { in: gv, at: [0, 0, .0175], px: 1024, lit: false, clear: true }); dial.paint('d', (x, W, H) => { x.fillStyle = '#FBF8EC'; x.beginPath(); x.arc(W / 2, H / 2, W * .49, 0, TAU); x.fill(); x.translate(W / 2, H / 2); x.fillStyle = '#20262E'; for (let d = -90; d <= 90; d += 2) { x.save(); x.rotate(d * PI / 180); x.fillRect(-2, -W * .47, 4, d % 10 ? 18 : 40); if (d % 30 === 0) { x.font = '700 92px ' + F.SANS; x.textAlign = 'center'; x.textBaseline = 'top'; x.fillText(String(Math.abs(d)), 0, -W * .47 + 48); } x.restore(); } }); K.lathe([[.066, 0], [.068, 0], [.066, .055], [.052, .082], [.022, .094], [0, .097], [0, .095], [.021, .092], [.050, .080], [.064, .055]], 'glass', { in: gv, at: [0, 0, .016], order: 6, m: { opacity: .05 } }); const nd = K.group({ in: gv, at: [0, 0, .030] }); K.box([.0032, .108, .0016], 'steel', { in: nd, bevel: 0, m: { color: '#2A3A9E' } }); K.box([.0040, .050, .0018], 'gloss', { in: nd, at: [0, .029, 0], bevel: 0, m: { color: '#C22A22' } }); K.cyl(.004, .016, 'brass', { in: gv, at: [0, 0, .016] }); K.cable([[tx + .045, 0, TZ], [tx + .09, -.01, TZ - .06], [gx - .03, .02, .03], [gx - .02, -.04, .02]], '#9A3B2E', { r: .0018 }); const mt = K.meter('HEAT STOPPED', g.w < 560 ? { at: [x0 + L * .5 + .06, -.47, -.42], w: .74, h: .34, named: true } : { at: [x1 - .13, -.27, 0], w: .19, h: .11 });
      // the gas cylinder, its valve and its hose
      const gy = K.group({ at: [x0 + L * .42, .24, 0] }); const bod = K.lathe([[0, 0], [.048, 0], [.052, .008], [.052, .30], [.042, .345], [.018, .362], [.018, .375], [0, .375]], 'gloss', { in: gy, m: { color: '#888' } }); K.cyl(.012, .03, 'brass', { in: gy, at: [0, 0, .372] }); K.cyl(.024, .009, 'castIron', { in: gy, at: [0, 0, .405], seg: 8 }); const pl = K.screen(.082, .085, { in: gy, at: [0, -.0535, .20], rot: UP, px: 256, lit: false }); K.cyl(.022, .012, 'brass', { in: gy, at: [0, -.032, .385], dir: [0, -1, 0] }); K.cable([[x0 + L * .42 + .012, .24, .385], [x0 + L * .42 + .05, .20, .36], [x0 + L * .30, .09, .27], [x0 + L * .22, .01, TZ + R + .012]], '#C84A2C', { r: .005 }); K.cyl(.008, .018, 'brass', { at: [x0 + L * .22, 0, TZ + R - .003] });
      return s => { const q = s.p, t = s.tube, gg = GASES[q.gas], amt = clamp((q.lp + 1) / 2.476, 0, 1); bu.flame(clamp((q.src - 20) / 200, .1, 1), .9, s.anim); st.emit = clamp((q.src - 60) / 60, 0, 1); st.step(s.anim); bod.material.color.set(gg.col); fill.material.color.set(gg.col); fill.material.opacity = .05 + .16 * amt; pl.paint(gg.f, (x, W, H) => { x.fillStyle = '#F6F3E8'; x.fillRect(0, 0, W, H); x.fillStyle = '#1D232C'; x.font = '700 ' + (gg.f.length > 4 ? 62 : 96) + 'px ' + F.SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(gg.f, W / 2, H / 2); }); const n = Math.round(40 + 380 * amt), hit = K.veiled() ? 0 : t.frac * (t.reach < .02 ? 0 : 1); for (let i = 0; i < n; i++) { const m = Pm[i], a = s.anim; const stop = hit > .001 && h01(i, 9) < Math.min(1, hit * 3); mol.at(i, x0 + .01 + ((m[0] - x0 + .012 * Math.sin(a * .7 + m[3])) % (L - .02)), m[1] + .002 * Math.sin(a * (stop ? 21 : 2) + i), m[2] + .002 * Math.cos(a * (stop ? 24 : 2.2) + i), stop ? 1.9 : 1); mol.tint(i, stop ? '#D9FBFF' : gg.col); } mol.done(n); const pw = clamp((q.src - 20) / 100, .1, 1.2), W2 = k => .0105 * Math.sqrt(k * pw); const full = L + .095, ua = .045 / full, ub = (.045 + L) / full, ex = 1 - Math.exp(-8 * t.frac), thin = u => u < ua ? 1 : Math.sqrt(Math.max(.0004, t.reach)) * Math.sqrt(Math.max(.02, 1 - ex * clamp((u - ua) / (ub - ua), 0, 1))); [-1, 0, 1].forEach((j, k) => { const y = j * .012, z = TZ + (j ? -.010 : .014); w.set(k, [x0 - .045, y, z], [x1 + .05, y * .6, TZ], W2(1), s.anim * 1.4 + j * .1, .007, K.veiled() ? null : thin); }); nd.rotation.z = -s.needle * PI / 180 * (K.veiled() ? 0 : 1); mt.show(t.reach < .02 ? '—' : (t.frac * 100).toFixed(1), t.reach < .02 ? '' : '%', '#FFB27A'); };
    }, { focus: [0, 0, .12], radius: .85, frame: [[x0 - .15, g.w < 560 ? -.47 : -.28, g.w < 560 ? -.44 : .02], [x1 + .37, .20, .40]], view: { theta: -PI / 2 + .06, phi: .30 } });
    G.draw(g, S, sc, { bg: BG }); const cxg = x0 + L * .42, gp = [cxg, .19, .10 + .26 * clamp((p.lp + 1) / 2.476, 0, 1)]; S._len = [[x0 + TL(.3), 0, TZ + .055], [x0 + TL(2.4), 0, TZ + .055]]; S._gas = [[cxg, .19, .10], [cxg, .19, .36]]; G.handle(g, S, [x1, 0, TZ + .055], 'len'); G.handle(g, S, gp, 'gas');
    G.labels(g, S, [{ key: 2, at: gp, r: 12, text: gc.name, sub: Math.pow(10, p.lp).toFixed(Math.pow(10, p.lp) < 3 ? 1 : 0) + (Math.abs(p.lp) < .02 ? ' inch' : ' inches') + ' on the gauge', side: 'r', colour: '#FFE2A0' }, { at: [x0 - .10, -.05, TZ + .03], text: 'cube of hot water', sub: p.src.toFixed(0) + ' °C', side: 'l' }, { key: 1, at: [x0 + L * .55, -.03, TZ - .02], text: 'tube, ' + p.len.toFixed(1) + ' m', sub: p.win === 'none' ? 'open ends' : 'windows of ' + (p.win === 'salt' ? 'rock salt' : 'glass'), side: 'b' }, { key: 3, at: [x1 + .23, -.17, .20], text: 'heat meter' + (g.w < 560 ? ', ' + S.needle.toFixed(0) + '°' : ' (galvanometer)'), sub: 'swings ' + S.needle.toFixed(0) + '°', side: 't' }], (() => { const o = hdr(g), a = G.at(S, [x1 + .10, -.20, .20]), b = G.at(S, [x1 + .36, -.20, .0]); if (a && b) o.avoid.push({ x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y }); return o; })()); void T; head(g, S);
  }

  /* ---------- two jars ---------- */
  function drawJars(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, X = [-.155, .155], R = .065, H = .24, zl = p.dist, ir = p.irView && !asks().held(S) ? { lo: 18, hi: p.src2 === 'sun' ? 100 : 40, room: 20 } : null;
    const sc = G.scene(S, 'jars' + (g.w < 560), K => {
      const A = window.A3_6F; K.lab({ w: 1.5, d: .8, room: .8 }); K.box([.60, .24, .012], 'wood', { at: [0, 0, .006], m: { color: '#8A6A4A' } });
      const J = X.map(x => { const q = K.group({ at: [x, 0, .012] }), j = K.jar(R, H, { in: q, t: .003 }); const cd = K.cyl(R * .82, .003, 'matt', { in: q, at: [0, 0, .010], m: { color: '#0E0F12' } }), lid = K.group({ in: q }); K.cyl(R + .008, .010, 'glass', { in: lid, at: [0, 0, H + .001], order: 6, m: { opacity: .22, color: '#CFE8EA' } }); K.cyl(.010, .016, 'glass', { in: lid, at: [0, 0, H + .010], order: 6, m: { opacity: .4 } }); const th = K.thermometer(.17, { in: q, at: [R * .45, .01, .045], dir: [.10, 0, 1] }); const gas = K.cyl(R * .94, H * .94, 'liquid', { in: q, at: [0, 0, .008], bevel: 0, order: 2, m: { opacity: .05, side: K.T.FrontSide } }), pf = K.puffs(18, { in: q, at: [0, 0, .02], spread: R * .5, rise: H * 1.5, size: .035, alpha: .30, life: 2.6, color: '#FF9A5A' }), salt = K.lathe([[R + .0035, .02], [R + .0035, H * .97]], 'ice', { in: q, order: 5, m: { opacity: .16, color: '#FFE9E4' } }); const mol = K.swarm(90, .0024, 'glow', { in: q, seg: 8, cast: false }); return { q, j, cd, lid, th, gas, pf, salt, mol }; });
      const lp = A.heatLamp(K, { at: [0, .02, 0], pole: .74 }), bm = K.lathe([[.045, 0], [.24, -.45]], new K.T.MeshBasicMaterial({ color: '#FFDFA0', transparent: true, opacity: .10, side: K.T.DoubleSide, depthWrite: false, blending: K.T.AdditiveBlending, toneMapped: false }), { at: [0, .03, 0], cast: false, order: 7 }), sk = K.lamp('#FFE8B8', 1.2, { at: [0, -.1, .7] });
      const MJ = g.w < 560 ? [[-.194, -.36, 0], [.194, -.36, 0]] : [[-.40, -.16, 0], [.40, -.16, 0]], mt = X.map((x, i) => K.meter(i ? 'JAR B' : 'JAR A', { at: MJ[i], rot: [0, 0, i ? -.10 : .10], w: .26, h: .14, named: true })); X.forEach((x, i) => K.cable([[x + R * .55, .01, .23], [x + R * 1.5, .03, .27], [x + R * 1.9, -.05, .12], [MJ[i][0], MJ[i][1] + .05, .02]], '#22262D', { r: .0016 }));
      return s => { const q = s.p, side = [sideA(q), sideB(q)], JJ = [s.JA, s.JB]; J.forEach((o, i) => { const d = side[i], T = JJ[i]; o.lid.visible = d.lid; o.salt.visible = d.wall === 'salt'; o.th.read(T.a - 273.15, 0, 90); o.cd.userData.temp = T.b - 273.15; o.j.userData.temp = T.w - 273.15; { const cam = q.irView && !K.veiled(); o.j.visible = !cam; if (cam) { o.lid.visible = false; o.salt.visible = false; o.gas.userData.temp = T.a - 273.15; } else delete o.gas.userData.temp; o.cd.scale.z = cam ? 7 : 1; o.gas.position.z = cam ? .034 : .008; o.gas.scale.set(cam ? .80 : 1, cam ? .80 : 1, cam ? .86 : 1); o.th.visible = !cam; } o.gas.material.color.set(d.gas === 'co2' ? '#C9A24A' : d.gas === 'humid' ? '#6FB6E6' : '#DCE8F2'); o.gas.material.opacity = d.gas === 'air' ? .03 : .10; o.pf.emit = clamp((T.a - 293) / 12, 0, 1) * (d.lid ? .5 : 1); o.pf.children.forEach(c => { c.material.rotation = 0; }); o.pf.step(s.anim); if (d.lid) o.pf.scale.set(1, 1, .58); else o.pf.scale.set(1, 1, 1); for (let k = 0; k < 90; k++) { const a = h01(k, i + 1) * TAU + s.anim * .3 * (k % 2 ? 1 : -1), r = Math.sqrt(h01(k, i + 3)) * R * .85; o.mol.at(k, Math.cos(a) * r, Math.sin(a) * r, .02 + ((h01(k, i + 5) + s.anim * .04) % 1) * H * .88); o.mol.tint(k, d.gas === 'co2' ? (k % 3 ? '#FFCF6A' : '#FFFFFF') : d.gas === 'humid' && k % 4 === 0 ? '#6FC4FF' : '#C9D6E2'); } o.mol.done(d.gas === 'co2' ? 90 : 60); mt[i].show((T.a - 273.15).toFixed(1), '°C', i ? '#FFD66B' : '#7CF0B0'); }); const on = q.src2 === 'lamp'; lp.visible = q.src2 !== 'sun'; lp.userData.temp = on ? 20 + 90 * clamp(q.watts / 150, .2, 1.5) : 20; lp.lift(q.dist + .03); lp.power(on ? clamp(q.watts / 200, .15, 1) : 0); bm.visible = on; bm.position.z = q.dist + .03; bm.scale.z = q.dist / .45; bm.material.opacity = .05 + .10 * q.watts / 250; sk.intensity = q.src2 === 'sun' ? 1.6 : on ? .25 * q.watts / 150 : .02; };
    }, { focus: [0, 0, .15], radius: .62, refit: true, frame: [[-.33, -.46, -.02], [.33, .16, .66]], view: { theta: -PI / 2, phi: .22 } }); sc.o.frame = [[g.w < 560 ? -.33 : -.53, g.w < 560 ? -.46 : -.24, -.02], [g.w < 560 ? .33 : .53, .16, p.src2 === 'lamp' ? Math.ceil((zl + .12) * 20) / 20 : .42]];
    G.draw(g, S, sc, { ir, bg: ir ? '#0B0524' : BG }); if (p.src2 === 'lamp') { S._pole = [[0, .02, .33], [0, .02, .63], .3, .6]; G.handle(g, S, [0, .02, zl + .03], 'lamp'); } const d = x => (x.gas === 'co2' ? 'CO₂' : x.gas === 'humid' ? 'humid air' : 'air') + (x.lid ? ', lid on' : ', open top');
    G.labels(g, S, [{ key: 2, at: [X[0] - R, 0, .17], text: 'A: ' + d(sideA(p)), sub: p.wallA === 'salt' ? 'walls of rock salt' : null, side: 'l', colour: '#A9F0C8' }, { key: 1, at: [X[1] + R, 0, .17], text: 'B: ' + d(sideB(p)), sub: p.wallB === 'salt' ? 'walls of rock salt' : null, side: 'r', colour: '#9CC2FF' }, g.w < 560 ? null : { at: [X[1] + .02, -.05, .022], text: 'black card', sub: (S.JB.b - 273.15).toFixed(0) + ' °C', side: 'b' }, ir ? { at: [X[0] - .05, -.02, .15], text: 'air in the jar', sub: (S.JA.a - 273.15).toFixed(0) + ' °C · jar walls not drawn', side: 'l' } : null], (() => { const o = hdr(g); X.forEach(x => { const a = G.at(S, [x - R - .01, -R, H + .03]), b = G.at(S, [x + R + .01, -R, 0]); if (a && b) o.avoid.push({ x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y }); }); return o; })()); head(g, S);
  }

  /* ---------- the planet in bands ---------- */
  const TCOL = [[-60, 40, 50, 120], [-30, 70, 110, 190], [-10, 150, 190, 225], [5, 120, 180, 120], [18, 235, 200, 90], [30, 225, 90, 45], [45, 130, 20, 30]], tcol = v => { v = clamp(v, -60, 45); for (let i = 1; i < TCOL.length; i++) if (v <= TCOL[i][0]) { const u = (v - TCOL[i - 1][0]) / (TCOL[i][0] - TCOL[i - 1][0]); return [1, 2, 3].map(k => lerp(TCOL[i - 1][k], TCOL[i][k], u)); } return TCOL[6].slice(1); };
  function drawFeedback(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, E = window.EARTH, T = S.Tlat, e = edgeOf(S), m = meanOf(T), nar = g.w < 560; if (E && !E.ready()) E.load();
    const PX = nar ? 1.95 : 2.30, sc = G.scene(S, 'bands' + nar, K => {
      const A = window.A3_6F, TH = K.T, F = A.f6; K.space(); const R = 1, tilt = K.group(); tilt.rotation.set(.42, 0, 0); const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const cx = cv.getContext('2d'), tx = new TH.CanvasTexture(cv); tx.colorSpace = TH.SRGBColorSpace; tx.anisotropy = 8; K.sc.trash.push(tx); const ball = K.mesh(new TH.SphereGeometry(R, 110, 72).rotateX(PI / 2), 'matt', { in: tilt, m: { map: tx, color: '#FFFFFF', roughness: .8, emissive: '#FFFFFF', emissiveMap: tx, emissiveIntensity: .08 } }); const at = K.mesh(new TH.SphereGeometry(R * 1.045, 64, 44), new TH.MeshBasicMaterial({ color: '#7FC4FF', transparent: true, opacity: .10, blending: TH.AdditiveBlending, depthWrite: false, side: TH.BackSide, toneMapped: false }), { cast: false });
      const M = K.tex.puff(), CL = Array.from({ length: 210 }, (_, i) => { const s = new TH.Sprite(new TH.SpriteMaterial({ map: M, color: '#FFFFFF', transparent: true, depthWrite: false, opacity: .55 })); const band = [6, 6, 48, -45, 55, -52][i % 6], la = (band + (h01(i, 1) - .5) * 16) * PI / 180, lo = h01(Math.floor(i / 7), 2) * TAU + (h01(i, 3) - .5) * .5; s.la = la; s.lo = lo; s.scale.setScalar(.10 + .09 * h01(i, 4)); tilt.add(s); return s; });
      const sun = K.sphere(nar ? .26 : .34, 'glow', { at: [nar ? -2.2 : -2.75, -.2, .95], m: { color: '#FFF3C8' }, cast: false }), sgw = K.glow('#FFC75A', 2.4, { at: [nar ? -2.2 : -2.75, -.2, .95], alpha: .95 }), w = waves(K, '#FFD84A', 3), wr = waves(K, '#FFFDF0', 2), wh = waves(K, '#FF5A36', 4), SX = nar ? -2.2 : -2.75, pg = A.poleGauge(K, { at: [PX, -.9, -1.05], h: 2.0, w: .34, lo: 80, hi: 130, n: 5, tx: .45, fmt: v => String(v) }), mt = nar ? [K.meter('AVERAGE', { at: [-1.18, -1.25, -2.02], w: 1.9, h: .74, named: true }), K.meter('ICE STARTS AT', { at: [.92, -1.25, -2.02], w: 1.9, h: .74, named: true })] : [K.meter('AVERAGE', { at: [-1.75, -1.25, -1.20], w: .90, h: .50 }), K.meter('ICE STARTS AT', { at: [1.12, -1.25, -1.20], w: .90, h: .50 })], ar = [1, -1].map(() => K.arrow('#FF8A4A', .026)); let last = '';
      return s => { const q = s.p, Tl = s.Tlat, Wt = whiteT(s), land = E && E.ready(), key = Array.from(Tl).map(v => Math.round(v * 2)).join() + q.tint + land + q.iceFb + q.transport; if (key !== last) { last = key; const im = cx.createImageData(1024, 512), D = im.data; for (let j = 0; j < 512; j++) { const la = 90 - (j + .5) / 512 * 180, x = Math.abs(Math.sin(la * PI / 180)), fi = clamp(x * EBM.N - .5, 0, EBM.N - 1.001), k = fi | 0, tv = Tl[k] + (Tl[k + 1] - Tl[k]) * (fi - k), tc = tcol(tv), tw = Wt[k] + (Wt[k + 1] - Wt[k]) * (fi - k); for (let i = 0; i < 1024; i++) { const lo = (i + .5) / 1024 * 360 - 180, o = (j * 1024 + i) * 4, n = F.fbm(i * .035, j * .05); let c; if (tw + (n - .47) * 9 < EBM.Tice) c = n > .47 ? [250, 252, 255] : [224, 235, 244]; else { c = land ? E.colourAt(la, lo) : [40, 90, 130]; if (!c || !c.length) c = [40, 90, 130]; if (q.tint) c = c.map((v, z) => v * .42 + tc[z] * .62); } D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 255; } } cx.putImageData(im, 0, 0); tx.needsUpdate = true; } ball.rotation.z = s.anim * .10 - 1.4;
        const dm = meanOf(Tl) - s.base.mean, cn = Math.round(210 * (q.cloudFb ? clamp(.75 - .02 * dm, .3, 1) : .75)); CL.forEach((c, i) => { const lo = c.lo + s.anim * .10, r = R * 1.022; c.position.set(Math.cos(c.la) * Math.cos(lo) * r, Math.cos(c.la) * Math.sin(lo) * r, Math.sin(c.la) * r); const wp = c.getWorldPosition(new K.T.Vector3()); c.visible = i < cn && wp.x * -.80 + wp.y * -.45 + wp.z * .36 > .12; }); at.material.opacity = (q.wvFb ? clamp(.10 * Math.exp(.10 * dm), .02, .4) : .10); const S2 = q.sun / 100; sun.scale.setScalar(.75 + .5 * (S2 - .8) * 2); sgw.material.opacity = clamp(.4 + (S2 - .8) * 1.6, .3, 1); const W = .030 * S2; w.set(0, [SX + .33, -.25, .85], [-.80, -.55, .30], W, s.anim, .03); w.set(1, [SX + .33, -.25, .95], [-.55, -.50, .72], W, s.anim + .3, .03); w.set(2, [SX + .33, -.25, .75], [-.85, -.55, -.10], W, s.anim + .6, .03); const ie = edgeOf(s), ic = 1 - Math.sin(ie * PI / 180); wr.set(0, [-.35, -.55, .86], [-1.15, -1.2, 1.16], .006 + .045 * Math.sqrt(ic), s.anim, .03); wr.set(1, [0, 0, 0], [0, 0, 1], 0, 0); [[.80, -.62, .35, 1.65, -1.0, .85], [.95, -.45, -.10, 1.75, -.75, -.25], [.62, -.70, .62, 1.25, -1.15, 1.30]].forEach((a, i) => wh.set(i, a.slice(0, 3), a.slice(3), .020 * Math.pow((meanOf(Tl) + 273) / 287, 4), s.anim + i * .3, .03)); wh.set(3, [0, 0, 0], [0, 0, 1], 0, 0);
        [1, -1].forEach((h, i) => { const pt = (la, r) => { const a = la * PI / 180, y0 = -Math.cos(a) * r, z0 = Math.sin(a) * r, c = Math.cos(.42), sn = Math.sin(.42); return [.18 * h, y0 * c - z0 * sn, y0 * sn + z0 * c]; }; if (q.transport) ar[i].set(pt(14 * h, 1.10), pt(46 * h, 1.10)); else ar[i].set([0, 0, 0], [0, 0, 0]); }); pg.set(q.sun); mt[0].show(meanOf(Tl).toFixed(1).replace('-', '−'), '°C', meanOf(Tl) < 0 ? '#8FD0FF' : '#7CF0B0'); mt[1].show(ie < 1 ? '0' : ie > 89.5 ? 'none' : ie.toFixed(0), ie > 89.5 ? '' : '°', '#E8F4FF'); };
    }, { focus: [0, 0, 0], radius: 2.4, env: .16, key: 2.9, light: [-1, -.55, .42], frame: [[nar ? -2.46 : -2.55, -1.32, nar ? -2.08 : -1.28], [PX + .26, .3, 1.16]], view: { theta: -PI / 2, phi: .10 } });
    G.draw(g, S, sc, { bg: '#04060C' }); const hx = PX + .075, zz = -1.05 + 2 * (p.sun - 80) / 50; S._pole = [[hx, -.93, -1.05], [hx, -.93, .95], 80, 130]; G.handle(g, S, [hx, -.93, zz], 'fsun'); const la = clamp(e, 8, 82) * PI / 180, pt = [.55 * Math.cos(la), -(Math.cos(la) * .83) * Math.cos(.42) - Math.sin(la) * Math.sin(.42), Math.sin(la) * Math.cos(.42) - Math.cos(la) * .83 * Math.sin(.42)];
    G.labels(g, S, [{ key: 2, at: [hx, -.93, zz], r: g.w < 560 ? 12 : 36, text: 'Sun at ' + p.sun.toFixed(0) + ' %', side: 'l', colour: '#FFE2A0' }, nar ? null : { key: 1, tells: 1, at: pt, text: e < 1 ? 'frozen to the equator' : e > 89.5 ? 'no ice left' : 'ice from ' + e.toFixed(0) + '°', sub: e > 89.5 || g.w < 760 ? null : 'ice under cloud sends back 45 %', side: 'r' }, p.transport ? { at: g.w < 760 ? [-.18, -.50, -.92] : [.18, -1.09, .11], text: nar ? 'winds and currents' : 'winds and currents', sub: g.w < 760 ? null : 'carry heat to the poles', side: g.w < 760 ? 'b' : 'r', colour: '#FFC9A0' } : null], (() => { const o = keepOff(S, hdr(g), [[-3.1, -.2, 1.3], [-1.2, -.2, .2]], nar ? [[-2.2, -1.27, -1.26], [1.9, -1.27, -2.06]] : [[-2.2, -1.27, -.68], [-1.28, -1.27, -1.22]], nar ? [[0, -1.27, -1.3], [.1, -1.27, -1.4]] : [[.66, -1.27, -.68], [1.58, -1.27, -1.22]]), c = G.at(S, [0, 0, 0]), q = G.at(S, [0, 0, 1]); if (c && q) { const R = Math.abs(c.y - q.y) * 1.0; [[1, .42], [.80, .72], [.45, .95]].forEach(([a, b]) => o.avoid.push({ x: c.x - R * a, y: c.y - R * b, w: 2 * R * a, h: 2 * R * b })); } const a = G.at(S, [PX - .17, -.93, 1.0]), b = G.at(S, [PX + .05, -.93, -1.05]); if (a && b && !nar) o.avoid.push({ x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y }); return o; })()); void m; head(g, S);
  }

  /* ---------- the world since 1850 ---------- */
  function drawCauses(S, g) {
    const nar = g.w < 560, p = S.p, K0 = kit(), G = window.GL3, F = window.A3_6F.f6;
    const sc = G.scene(S, 'causes' + (g.w < 560) + (g.w >= 560 && g.w < 740), K => {
      const A = window.A3_6F, sky = K.sky({ elevation: 40, azimuth: 212, clouds: .2, haze: .5 }), WD = 4.8, D = 2.9, vx = 1.62, vy = .78, hf = (u, v) => { const x = (u - .5) * WD, y = (v - .5) * D, d = Math.hypot(x - vx, y - vy); return .05 + .04 * F.fbm(u * 9, v * 6) + 1.05 * Math.exp(-Math.pow(d / .55, 1.15) * 1.5) * (1 - .30 * Math.exp(-d * d / .010)) + .22 * smooth(.3, 1.4, y) * F.fbm(u * 4, v * 3) * smooth(1.1, .2, x); };
      const st = { k: '' }, ter = K.terrain(WD, D, 200, 120, hf, () => '#6A8A44', { skirt: -.30 }); A.strata(ter, null, { k: 12 });
      const [cx, cy] = [-1.75, .30]; const mill = K.group({ at: [cx, cy, .05] }), tower = K.group(); A.chimney(K, { in: mill, h: 1.0 }); K.lathe([[.17, 0], [.125, .20], [.115, .30], [.128, .40], [.122, .40], [.108, .30], [.118, .2], [.163, 0]], 'plaster', { in: tower, at: [cx + .46, cy + .55, .05], m: { color: '#D3CFC6', map: null, side: K.T.DoubleSide } }); const kl = K.group({ at: [-.86, .42, .06] }); K.rod([-.28, 0, .16], [.26, 0, .09], .045, 'castIron', { in: kl, m: { color: '#8A7A6A' } }); [-.15, .12].forEach(x => K.box([.05, .10, .10], 'stone', { in: kl, at: [x, 0, .05] })); K.cyl(.075, .30, 'plaster', { in: kl, at: [.36, .02, 0], m: { color: '#C9C4BA', map: null } }); K.cyl(.020, .48, 'plaster', { in: kl, at: [-.34, .03, 0], m: { color: '#C9C4BA', map: null } });
      const smoke = [K.puffs(34, { at: [cx, cy, 1.05], spread: .06, rise: .65, size: .16, alpha: .7, life: 4, color: '#8E8880' }), K.puffs(20, { at: [cx + .46, cy + .55, .46], spread: .06, rise: .4, size: .16, alpha: .6, life: 3.4, color: '#FFFFFF' }), K.puffs(22, { at: [-1.20, .45, .56], spread: .03, rise: .45, size: .11, alpha: .6, life: 3.4, color: '#C9C1B4' }), K.puffs(46, { at: [vx, vy, 1.0], spread: .12, rise: 1.0, size: .30, alpha: .9, life: 4, color: '#6B645C' })], haze = K.puffs(40, { at: [-.6, .2, .95], spread: 1.7, rise: .10, size: .7, alpha: .16, life: 16, color: '#C9B79A' });
      // a town that grows, cattle and paddies, a forest with a cleared edge
      const H = Array.from({ length: 12 }, (_, i) => { const x = -1.35 + (i % 6) * .27 + .04 * h01(i, 1), y = -.42 - Math.floor(i / 6) * .28, h = A.house(K, { at: [x, y, hf(x / WD + .5, y / D + .5) - .004], w: .17, d: .13, h: .09 + .05 * (i % 3 === 2), colour: ['#EADFCB', '#D9CDBB', '#DDE2E2'][i % 3], roof: ['#96503A', '#5E6670', '#7E5A3E'][i % 3] }); return h; }); const cars = K.swarm(10, new K.T.RoundedBoxGeometry(.055, .026, .020, 2, .006), 'gloss', { m: { color: '#FFFFFF' } }); K.box([1.8, .05, .004], 'matt', { at: [-.70, -.255, .085], m: { color: '#4A4E55' }, bevel: 0 });
      const cow = K.swarm(26, new K.T.CapsuleGeometry(.018, .034, 4, 8), 'matt', { m: { color: '#FFFFFF' } }), hd = K.swarm(26, .011, 'matt', { m: { color: '#5A3E2A' }, seg: 8 }), lg = K.swarm(104, new K.T.CylinderGeometry(.0035, .0035, .026, 5).rotateX(PI / 2), 'matt', { m: { color: '#3A2A20' } }), CW = Array.from({ length: 26 }, (_, i) => [.30 + h01(i, 1) * .75, -.93 + h01(i, 2) * .38, h01(i, 3) * TAU]), PD = K.group(); [0, 1, 2].forEach(k => { const x = .34 + k * .36; K.box([.34, .30, .05], 'matt', { in: PD, at: [x, -1.20, .075], bevel: .006, m: { color: '#8A6F48' } }); K.box([.31, .27, .006], 'gloss', { in: PD, at: [x, -1.20, .101], bevel: 0, m: { color: '#5F93A8', roughness: .12 } }); }); { const rs = K.swarm(150, new K.T.ConeGeometry(.35, 1, 5).rotateX(PI / 2).translate(0, 0, .5), 'leaf', { in: PD, m: { color: '#8CBF45' } }); let a = 0; for (let k = 0; k < 3; k++) for (let i = 0; i < 10; i++) for (let j = 0; j < 5; j++) rs.at(a++, .34 + k * .36 - .135 + i * .030, -1.20 - .11 + j * .055, .104, .032); rs.done(a); } const TR = []; for (let i = 0; i < 1500 && TR.length < 330; i++) { const x = -.35 + h01(i, 21) * 1.75, y = -.35 + h01(i, 22) * 1.7, d = Math.hypot(x - vx, y - vy), z = hf(x / WD + .5, y / D + .5); if (d > .42 && z < .55) TR.push([x, y, z - .005, .11 + .06 * h01(i, 23), x - y * .5]); } TR.sort((a, b) => b[4] - a[4]); const cone = new K.T.ConeGeometry(.34, 1, 7, 2).rotateX(PI / 2).translate(0, 0, .5), tr = K.swarm(TR.length, cone, 'matt', { m: { color: '#FFFFFF' } }), sm = K.swarm(TR.length, new K.T.CylinderGeometry(.2, .24, 1, 7).rotateX(PI / 2), 'wood'); TR.forEach((t, i) => tr.tint(i, ['#2F5E33', '#3B6E3B', '#274F2B'][i % 3]));
      const sun = K.group({ at: nar ? [-1.75, 1.3, 1.75] : [-2.25, 1.3, 1.62] }); K.sphere(.13, 'glow', { in: sun, m: { color: '#FFF1BC' }, cast: false }); const sgl = K.glow('#FFD27A', 1.0, { in: sun, alpha: .9 }); const lava = K.lamp('#FF6A2A', 0, { at: [vx, vy, 1.1] });
      const tb = K.box([4.5, .55, .07], 'wood', { at: [0, -1.86, nar ? -1.20 : -.36], m: { color: '#A98058' } }); void tb; const rl = A.yearRail(K, { at: [0, -2.12, nar ? -1.42 : -.32], rot: [.6, 0, 0], len: 3.9, w: nar ? .26 : .19, y0: 1850, y1: 2023, step: nar ? 50 : 20 }), mt = [['CO₂', -1.5], ['MODEL', 0], ['MEASURED (10-YEAR MEAN)', 1.5]].map(([t, x], i) => K.meter(t, nar ? { at: [[-1.52, 0, 1.52][i], -1.80, -1.16], w: 1.46, h: .74, named: true } : { at: [x, -1.80, -.325], w: 1.0, h: .50 })); if (nar) K.box([4.6, .06, .86], 'wood', { at: [0, -1.62, -.80], m: { color: '#6E5238' } });
      return s => { const q = s.p, C = causeAt(s), y = s.year, u = clamp((y - 1850) / 173, 0, 1), ef = q.fossil ? clamp(interpT(FOSSIL, y) / 10, 0, 1) : 0, ec = q.cement ? clamp(interpT(CEMENT, y) / .45, 0, 1) : 0; const big = .45 + .55 * smooth(1880, 1960, y), pl = q.fossil ? big : 0; mill.visible = !!q.fossil; mill.scale.setScalar(big); tower.visible = !!q.fossil && y > 1948; kl.visible = !!q.cement && y > 1900; PD.visible = !!q.farming; smoke[0].position.z = .05 + 1.0 * Math.max(.4, pl); smoke[0].emit = Math.pow(ef, .6) * 1.2; smoke[1].emit = y > 1948 ? Math.pow(ef, .7) : 0; smoke[2].emit = y > 1900 ? Math.pow(ec, .6) * 1.2 : 0; haze.emit = q.haze ? clamp(Math.abs(interpT(AEROSOL, y)) / 1.1, 0, 1.2) : 0; let er = 0; if (q.volcano) VOLCANOES.forEach(v => { const d = y - v[0]; if (d >= 0 && d < 2.2) er = Math.max(er, Math.min(1, v[1] / .12) * (1 - d / 2.2)); }); smoke[3].emit = er * 1.3 + .03; lava.intensity = er * 3; smoke.forEach(k => k.step(s.anim)); haze.step(s.anim); sun.scale.setScalar(q.sunF ? 1 + .06 * Math.sin((y - 1755.2) / 11 * TAU) : .55); sgl.material.opacity = q.sunF ? .9 : .3; sky.clouds(clamp(.2 + er * .5, 0, 1), s.anim * .01);
        const nh = Math.round(3 + 9 * u); H.forEach((h, i) => { h.visible = i < nh; }); const nc = Math.round(10 * smooth(1905, 2000, y) * (q.fossil ? 1 : 0)); for (let i = 0; i < nc; i++) { const r = ((i * .618 + s.anim * .03 * (i % 2 ? 1 : -1)) % 1 + 1) % 1; cars.at(i, -1.58 + r * 1.75, -.255 + (i % 2 ? .012 : -.012), .098); cars.tint(i, ['#B8322C', '#E9E6DC', '#2F5E9E', '#3A3E44'][i % 4]); } cars.done(nc); const nw = q.farming ? Math.round(4 + 22 * u) : 0, qd = new K.T.Quaternion(), e2 = new K.T.Euler(); for (let i = 0; i < nw; i++) { const c = CW[i], z = hf(c[0] / WD + .5, c[1] / D + .5), a = c[2] + .2 * Math.sin(s.anim * .2 + i); e2.set(0, 0, a - PI / 2); qd.setFromEuler(e2); cow.at(i, c[0], c[1], z + .036, 1, qd); cow.tint(i, ['#F1ECE2', '#6A4730', '#2A2522'][i % 3]); hd.at(i, c[0] + Math.cos(a) * .042, c[1] + Math.sin(a) * .042, z + .034); [[.015, .010], [.015, -.010], [-.015, .010], [-.015, -.010]].forEach((l, k) => lg.at(i * 4 + k, c[0] + Math.cos(a) * l[0] - Math.sin(a) * l[1], c[1] + Math.sin(a) * l[0] + Math.cos(a) * l[1], z + .013)); } cow.done(nw); hd.done(nw); lg.done(nw * 4); const keep = Math.round(TR.length * (q.clearing ? 1 - .48 * u : 1)); TR.forEach((t, i) => { tr.at(i, t[0], t[1], t[2], i < keep ? t[3] : 0); sm.at(i, t[0], t[1], t[2] + .006, i < keep ? 0 : [.020, .020, .014]); }); tr.done(); sm.done();
        const k2 = Math.round(u * 12) + '|' + q.clearing + q.farming; if (k2 !== st.k) { st.k = k2; ter.set(hf, (a, b, z, sl) => { const x = (a - .5) * WD, yy = (b - .5) * D, n = F.fbm(a * 52, b * 34), d = Math.hypot(x - vx, yy - vy); if (d < .5) return z > .85 ? '#4A3A34' : n > .5 ? '#6E6258' : '#5A5048'; if (q.farming && x > .15 && x < 1.25 && yy < -.5) return (Math.floor(yy * 16) % 2 ? '#9DB35A' : '#8AA64C'); if (q.clearing && x > -.4 && x < 1.4 && yy > -.4 && (x - yy * .5) < lerp(-1, .55, u) + .2 * (n - .5)) return n > .5 ? '#A98F5E' : '#94794C'; return n > .5 ? '#6F9048' : '#5F823E'; }); }
        rl.mark(y); mt[0].show(C.row.C.toFixed(0), 'ppm', '#FFB27A'); mt[1].show(sg(C.T, 2), '°C', '#FFE08A'); mt[2].show(sg(lerpT(HADCRUT, y), 2), '°C', '#CFE3FF'); };
    }, { focus: [0, 0, .3], radius: 3.2, env: .5, frame: [[-2.3, -2.12, nar ? -1.50 : g.w < 740 ? -.90 : -.74], [2.3, .7, 1.75]], view: { theta: -PI / 2 + .02, phi: .36 } });
    G.draw(g, S, sc, { bg: '#86A9C6' }); const y = S.year; const ryz = g.w < 560 ? -1.27 : -.18; S._rail = [[-1.95, -2.20, ryz], [1.95, -2.20, ryz], 1850, 2023]; G.handle(g, S, [((y - 1850) / 173 - .5) * 3.9, -2.20, ryz], 'year'); let v = null; if (p.volcano) VOLCANOES.forEach(q => { if (y >= q[0] && y < q[0] + 2.2) v = q[2]; });
    G.labels(g, S, [{ key: 1, at: [-1.75, .3, p.fossil ? .05 + 1.0 * (.45 + .55 * smooth(1880, 1960, y)) : .10], text: p.fossil ? (y < 1900 ? 'burning coal' : 'burning coal, oil and gas') : 'fossil fuel: off', side: 't' }, y < 1900 && p.cement ? null : { at: p.cement ? [-.50, .44, .32] : [-.85, 1.15, .14], text: p.cement ? 'cement' : 'cement: off', side: 't' }, { at: p.farming ? [.70, -1.20, .11] : [.55, -1.0, .10], text: p.farming ? 'rice in water, and cattle: methane' : 'farming: off', side: p.farming ? 'b' : 'r' }, !p.clearing ? { at: [.45, .7, .32], text: 'clearing: off', side: 't' } : y < 1905 ? { at: [.45, .7, .32], text: 'forest, still thick', side: 't' } : { at: [-.12, .52, .12], text: 'forest cleared since 1850', side: 't' }, { key: 2, at: [1.62, .78, 1.02], text: v ? v + ' erupts' : p.volcano ? 'volcano, quiet' : 'volcanoes: off', side: 'r', colour: v ? '#FFB09C' : '#E7EDFB' }, g.w < 560 ? null : { key: 3, at: [((y - 1850) / 173 - .5) * 3.9, -2.20, ryz], r: 12, text: String(Math.floor(y)), side: 'b', colour: '#FFE2A0' }], keepOff(S, hdr(g), [[-1.95, -2.20, ryz + .06], [1.95, -2.20, ryz - .20]], ...(g.w < 560 ? [] : [-1.5, 0, 1.5].map(x => [[x - .5, -1.90, .16], [x + .5, -1.90, -.34]])))); head(g, S);
  }

  /* ---------- one push, followed for ten thousand years ---------- */
  function drawTimescales(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, R = S.kick, now = kickAt(R, S.tk), F = window.A3_6F.f6, ends = p.kick === 'orbit' ? 5 : 4, nar = g.w < 560;
    const sc = G.scene(S, 'deep' + p.kick + nar + (g.w >= 560 && g.w < 740), K => {
      const A = window.A3_6F, k0 = p.kick; const sky = K.sky({ elevation: 40, azimuth: 214, clouds: .2, haze: .5 }); const W = 3.7, D = 1.7, top = K.water(W, D, { at: [0, 0, 0], ripple: .014, m: { opacity: .9, color: '#2B7FA8' } }), up = K.box([W, D, .30], 'matt', { at: [0, 0, -.165], bevel: 0, m: { color: '#3A8FBF', roughness: .25 } }), dp = K.box([W, D, 1.05], 'matt', { at: [0, 0, -.84], bevel: 0, m: { color: '#123A5E', roughness: .3 } }), bed = K.terrain(W, D, 90, 40, (u, v) => .05 * F.fbm(u * 8, v * 4), () => '#5A4C3C', { at: [0, 0, -1.40], skirt: -.18 }); A.strata(bed, null, { k: 14 });
      const lg = K.screen(.60, 1.36, { at: [W / 2 - .33, -D / 2 - .004, -.685], rot: UP, px: 314, lit: false, clear: true }); lg.paint('d', (x, w, h) => { x.fillStyle = 'rgba(255,255,255,.95)'; x.font = '700 56px ' + F.SANS; x.textAlign = 'right'; x.textBaseline = 'middle'; [[0, 'sea level'], [.22, '100 m'], [1, '3,700 m']].forEach(([f, t]) => { const y = 24 + f * (h - 48); x.fillRect(w - 26, y - 2, 26, 4); x.fillText(t, w - 34, y); }); }); const isl = K.terrain(1.5, 1.2, 100, 80, (u, v) => { const d = Math.hypot(u - .5, v - .5) * 2; return k0 === 'volcano' ? .85 * Math.exp(-Math.pow(d * 1.6, 1.2) * 1.5) * (1 - .3 * Math.exp(-d * d / .006)) + .05 * F.fbm(u * 9, v * 9) * smooth(1, .5, d) - .10 : .14 * smooth(.92, .62, d + .15 * (F.fbm(u * 4, v * 4) - .4)) + .05 * F.fbm(u * 8, v * 8) * smooth(1, .5, d) - .07; }, (u, v, z, s) => { const n = F.fbm(u * 30, v * 24); return z < .025 ? '#D8C596' : k0 === 'volcano' && z > .30 ? (n > .5 ? '#5E5048' : '#483C37') : n > .5 ? '#6F9048' : '#5B7E3C'; }, { at: [-.85, .15, 0] }); void isl;
      let sm = null, sun = null; if (k0 === 'volcano') sm = K.puffs(56, { at: [-.85, .15, .62], spread: .10, rise: 1.0, size: .30, alpha: .95, life: 4, color: '#6B645C' }); if (k0 === 'pulse' || k0 === 'steady') { A.chimney(K, { at: [-1.0, .2, .06], h: .85 }); A.chimney(K, { at: [-.55, .42, .06], h: .70 }); sm = K.puffs(50, { at: [-1.0, .2, .92], spread: .07, rise: .8, size: .18, alpha: .8, life: 4, color: '#7E7870' }); } const veil = K.puffs(60, { at: [0, .1, 1.35], spread: 1.9, rise: .10, size: .8, alpha: .30, life: 18, color: k0 === 'volcano' ? '#E9E2D2' : '#FF9A6A' }); sun = K.group({ at: [1.35, .6, 1.42] }); K.sphere(.17, 'glow', { in: sun, m: { color: '#FFF1BC' }, cast: false }); const gl = K.glow('#FFD27A', 1.2, { in: sun, alpha: .9 });
      let glb = null; if (k0 === 'orbit') { glb = K.group({ at: [-.85, .15, .66] }); const E = window.EARTH, cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const cx = cv.getContext('2d'), tx = new K.T.CanvasTexture(cv); tx.colorSpace = K.T.SRGBColorSpace; K.sc.trash.push(tx); if (E && !E.ready()) E.load(); const paint = () => { const im = cx.createImageData(512, 256), d = im.data; for (let j = 0; j < 256; j++) for (let i = 0; i < 512; i++) { const la = 90 - (j + .5) / 256 * 180, lo = (i + .5) / 512 * 360 - 180, o = (j * 512 + i) * 4; let q = Math.abs(la) > 74 ? [246, 250, 253] : E && E.ready() ? E.colourAt(la, lo) : [40, 90, 130]; if (!q || !q.length) q = [40, 90, 130]; d[o] = q[0]; d[o + 1] = q[1]; d[o + 2] = q[2]; d[o + 3] = 255; } cx.putImageData(im, 0, 0); tx.needsUpdate = true; }; paint(); glb.fresh = () => { if (!glb.ok && E && E.ready()) { glb.ok = 1; paint(); } }; glb.ball = K.mesh(new K.T.SphereGeometry(.34, 64, 44).rotateX(PI / 2), 'matt', { in: glb, m: { map: tx, color: '#FFFFFF', roughness: .8, emissive: '#FFFFFF', emissiveMap: tx, emissiveIntensity: .95 } }); K.rod([0, 0, -.50], [0, 0, .50], .010, 'steel', { in: glb }); K.cyl(.05, .30, 'steel', { at: [-.85, .15, .02] }); }
      const ar = Array.from({ length: 5 }, () => K.arrow('#FF7A4A', .024)), th = [A.poleGauge(K, { at: [-W / 2 - .30, -D / 2 + .05, -.34], h: 1.35, w: .20, lo: -1, hi: 1, n: 1, fmt: () => '' })]; void th; th[0].visible = false; const mt = [K.meter('SEA SURFACE AND AIR', { at: [nar ? -1.02 : -1.20, -D / 2 - .30, nar ? -.66 : -.52], w: nar ? 1.5 : 1.0, h: nar ? .62 : .50, named: true }), K.meter('DEEP OCEAN', { at: [nar ? -1.02 : -1.20, -D / 2 - .30, nar ? -1.31 : -1.13], w: nar ? 1.5 : 1.0, h: nar ? .62 : .50, named: true })]; (nar ? [-.68, -1.38] : [-.54, -1.15]).forEach(z => K.box([nar ? 1.56 : 1.06, .30, .035], 'steel', { at: [nar ? -1.02 : -1.20, -D / 2 - .16, z] }));
      const rl = A.markRail(K, { at: [0, -D / 2 - .42, -1.56], rot: [.6, 0, 0], len: 3.4, w: .18, lo: -1.5, hi: k0 === 'orbit' ? 5 : 4, ticks: [['1 month', -1.08], ['1 year', 0], ['10', 1], ['100', 2], ['1,000', 3], ['10,000 y', 4]].concat(k0 === 'orbit' ? [['100,000', 5]] : []).map(([t, v]) => ({ t, v })) }), cold = new K.T.Color('#2B5FD0'), hot = new K.T.Color('#E0452A'), mu = new K.T.Color('#3A8FBF'), md = new K.T.Color('#123A5E'), c = new K.T.Color();
      return s => { const n = kickAt(s.kick, s.tk), pk = Math.max(.05, Math.abs(s.kick.peak)), a = K.veiled() ? 0 : n[1] / pk, b = K.veiled() ? 0 : n[2] / pk; top.step(s.anim); up.material.color.copy(c.copy(mu).lerp(a > 0 ? hot : cold, clamp(Math.abs(a) * .85, 0, .85))); dp.material.color.copy(c.copy(md).lerp(b > 0 ? hot : cold, clamp(Math.abs(b) * .85, 0, .85))); top.material.color.copy(up.material.color); const f = n[3], fk = Math.min(1, Math.abs(f) / Math.max(.05, k0 === 'sun' ? .1 : 3)); if (sm) { sm.emit = k0 === 'volcano' ? clamp(1.3 * Math.exp(-s.tk * 1.6), 0, 1.3) : k0 === 'steady' ? (s.tk < s.p.years ? 1 : 0) : s.tk < .5 ? 1.2 : 0; sm.step(s.anim); } veil.emit = k0 === 'sun' || k0 === 'orbit' ? 0 : fk * 1.3; veil.step(s.anim); sun.scale.setScalar(k0 === 'sun' ? 1 + .22 * Math.sin(TAU * s.tk / 11) : 1); gl.material.opacity = k0 === 'volcano' ? .9 - .55 * Math.min(1, fk) : .9; if (glb) { glb.fresh(); glb.rotation.set(0, (23.3 + 6 * Math.sin(TAU * s.tk / 41000)) * PI / 180, 0); glb.ball.rotation.z = s.anim * .5; } sky.clouds(.15, s.anim * .01); const fl = K.veiled() ? 0 : (n[1] - n[2]) / pk; ar.forEach((q, i) => { const x = (nar ? .02 : -.40) + i * (nar ? .36 : .48), l = clamp(Math.abs(fl) * .5, 0, .5), z = -.42; fl > .02 ? q.set([x, -D / 2 - .02, z + .12], [x, -D / 2 - .02, z - l]) : fl < -.02 ? q.set([x, -D / 2 - .02, z - l], [x, -D / 2 - .02, z + .12]) : q.set([0, 0, 0], [0, 0, 0]); }); rl.mark(clamp(s.logt, -1.5, k0 === 'orbit' ? 5 : 4)); mt[0].show(sg(n[1], 2), '°C', n[1] >= 0 ? '#FFB27A' : '#8FD0FF'); mt[1].show(sg(n[2], 2), '°C', n[2] >= 0 ? '#FFB27A' : '#8FD0FF'); };
    }, { focus: [0, 0, -.2], radius: 2.7, env: .5, frame: [[-1.95, -1.27, g.w >= 560 && g.w < 740 ? -2.26 : -1.84], [1.95, .6, 1.45]], view: { theta: -PI / 2 + .02, phi: .20 } });
    G.draw(g, S, sc, { bg: '#86A9C6' }); const ry = -.85 - .50, rz = -1.42, x = v => ((v + 1.5) / (ends + 1.5) - .5) * 3.4; S._rail = [[-1.7, ry, rz], [1.7, ry, rz], -1.5, ends]; G.handle(g, S, [x(clamp(S.logt, -1.5, ends)), ry, rz], 'logt');
    G.labels(g, S, [g.w < 560 ? null : { key: 3, at: [x(clamp(S.logt, -1.5, ends)), ry, rz], r: 12, text: S.tk < 1 / 24 ? 'the start' : ago(S.tk) + ' later', side: 't', colour: '#FFE2A0' }, g.w < 560 ? null : { key: 1, at: [1.85, -.86, -.17], text: 'upper ocean: the top 100 m', side: 'r' }, { at: g.w < 560 ? [.75, -.86, -.95] : [1.85, -.86, -.60], text: 'deep ocean', sub: g.w >= 560 && g.w < 760 ? null : 'takes 15 times as much heat to warm', side: 'r' }, { key: 2, at: p.kick === 'sun' ? [1.18, .6, 1.42] : p.kick === 'orbit' ? [-.50, .15, .66] : [-.85, .1, .72], text: ({ volcano: (S.tk > 3 ? 'the volcano, quiet again' : 'an eruption veils the sky'), sun: 'the Sun swings every 11 years', pulse: Math.round(p.gtc).toLocaleString('en-US') + ' billion tonnes of carbon at once', steady: p.rate + ' billion tonnes a year for ' + Math.round(p.years) + ' years', orbit: 'the Earth’s tilt sways in 41,000 years' })[p.kick], sub: p.kick === 'orbit' ? 'swing drawn 5 times larger' : p.kick === 'sun' ? 'its swing is drawn much larger' : null, side: p.kick === 'sun' ? 'l' : p.kick === 'orbit' ? 'r' : 't' }], keepOff(S, hdr(g), nar ? [[-1.80, -1.16, .02], [-.24, -1.16, -1.38]] : [[-1.72, -1.16, .02], [-.68, -1.16, -1.15]], [[-1.7, ry, rz + .06], [1.7, ry, rz - .20]])); void now; head(g, S);
  }

  const DRAW = { budget: drawBudget, tyndall: drawTyndall, jars: drawJars, feedback: drawFeedback, causes: drawCauses, timescales: drawTimescales };
  /* predict, test, find: the engine asks above the stage; the answer is worked out from the settings, never written in */
  const memoA = {}, once1 = (k, f) => memoA[k] == null ? (memoA[k] = f()) : memoA[k];
  const outNow = (p, co2) => { const f = fluxes(Object.assign(budgetOpts(p), { co2 }), budgetEq(Object.assign(budgetOpts(p), { co2: 280 }))); return f.olr; };
  const stops = (p, gas) => { const o = Object.assign(tubeOpts(p), { gas }); return thermopile(o).deflect; };      // what the needle of the pile can show
  const jar20 = p => once1('j' + JSON.stringify([jarOpts(p), sideA(p), sideB(p)]), () => { const A = jarStart(), B = jarStart(); for (let i = 0; i < 60; i++) { jarStep(A, jarOpts(p), sideA(p), 20); jarStep(B, jarOpts(p), sideB(p), 20); } return [A.a - 273.15 - JAR.room, B.a - 273.15 - JAR.room]; });
  const jarTrials = p => { const base = { gasA: 'air', gasB: 'air', lidA: true, lidB: true, wallA: 'glass', wallB: 'glass' }, d = o => { const [x, y] = jar20(Object.assign({}, p, base, o)); return Math.abs(x - y); }; return { gas: d({ gasB: 'co2' }), lid: d({ lidB: false }) }; };
  const DIM = 90, dimmed = (p, ice) => once1('d' + JSON.stringify([fbOpts(p), ice]), () => { const o = Object.assign(fbOpts(p), { sun: DIM, ice }), b = Object.assign({}, ebmBase(o.transport), { alpha: ebmBase(true).alpha }), T = Float64Array.from(ebmBase(true).T); for (let y = 0; y < 40; y++) ebmStep(T, o, b, 1); return meanOf(T) - ebmBase(true).mean; });
  const HUMAN = ['fossil', 'cement', 'farming', 'clearing', 'haze', 'other'], lastTen = p => once1('c' + JSON.stringify([p.sunF, p.volcano, p.wobble, p.seed, p.ecs, p.gamma]), () => { const o = causeOpts(p); HUMAN.forEach(k => { o[k] = false; }); const R = causesRun(o), m = (a, b) => { let s = 0; for (let y = a; y <= b; y++) s += R.T[y - 1750]; return s / (b - a + 1); }; return m(2014, 2023) - m(1950, 1960); });
  const twoLeft = p => { const v = left100(Object.assign({}, p, { kick: 'volcano' })), c = left100(Object.assign({}, p, { kick: 'pulse' })); return { v, c }; }, pair = p => p.kick === 'volcano' || p.kick === 'pulse';
  const kickOf = p => once1('k' + JSON.stringify(kickOpts(p)), () => kickRun(kickOpts(p))), fades = p => p.kick === 'volcano' || p.kick === 'pulse' || p.kick === 'steady' && p.years <= 100, left100 = p => Math.abs(kickAt(kickOf(p), 100)[1] / kickOf(p).peak);
  const jarSay = (g, lid) => (g === 'air' ? 'air' : GASES[g] ? GASES[g].name : g === 'co2' ? 'CO₂' : g) + (lid ? '' : ' and no lid');
  const ASK = {
    budget: { scene: 'The Earth in space: sunlight comes in, heat goes out', look: 'the ring sets the CO₂: one gold dot is 5 ppm',
      q: 'At 280 ppm of CO₂ the planet is in balance: as much heat leaves as sunlight is kept. Double the CO₂ to 560 ppm. What happens at first to the heat leaving for space?', o: [['less', 'Less gets out'], ['same', 'No change'], ['more', 'More gets out']], answer: S => { const d = outNow(S.p, 560) - outNow(S.p, 280); return d < -.2 ? 'less' : d > .2 ? 'more' : 'same'; }, about: S => [S.p.air, S.p.wv].join(),
      task: 'pull the CO₂ ring to 560 ppm, then watch the needle for ten years', see: S => { const p = S.p, f = fluxes(budgetOpts(p), S.B.T); return p.co2 >= 540 && S.B.t >= 10 || Math.round(p.co2) + ' ppm, year ' + S.B.t.toFixed(0) + ': ' + (Math.abs(f.N) < .1 ? 'in balance' : Math.abs(f.N).toFixed(1) + ' W/m² ' + (f.N > 0 ? 'more is kept than leaves' : 'more leaves than is kept')); },
      why: S => { const a = budgetEq(Object.assign(budgetOpts(S.p), { co2: 280 })), b = budgetEq(Object.assign(budgetOpts(S.p), { co2: 560 })); return Math.abs(b - a) < .05 ? 'With no heat-trapping air, nothing holds the heat back.' : 'The surface then warms by ' + (b - a).toFixed(1) + ' °C in all, until as much leaves as is kept again. ' + (S.p.wv ? 'Melting ice, left out here, would add to that.' : 'Melting ice and extra water vapour, left out here, would add to that.'); } },
    tyndall: { scene: 'John Tyndall’s bench of 1861: heat rays cross a brass tube of gas', look: 'a cube of hot water on one side, a heat meter on the other',
      q: 'The air is nitrogen and oxygen, with a tiny share of CO₂. Fill the tube with each in turn. Which will stop some of the heat rays?', o: [['N2', 'Nitrogen'], ['O2', 'Oxygen'], ['CO2', 'CO₂'], ['none', 'None of them']], answer: S => { const v = ['N2', 'O2', 'CO2'].map(k => [k, stops(S.p, k)]).sort((a, b) => b[1] - a[1])[0]; return v[1] > .05 ? v[0] : 'none'; }, about: S => S.p.win,
      task: 'put nitrogen, oxygen and CO₂ in the tube, one after another', see: (S, m) => { const k = S.p.gas; if (['N2', 'O2', 'CO2'].includes(k) && asks().still(S, m, k)) asks().seen(m, k); const n = (m.v || []).length; return n >= 3 || n + ' of 3 gases tried. ' + GASES[k].name.replace(/^./, c => c.toUpperCase()) + ' stops ' + (S.tube.frac * 100).toFixed(1) + ' % of the heat'; },
      why: S => stops(S.p, 'CO2') > .05 ? 'Nitrogen and oxygen, 99 % of the air, let the heat straight through. Even a little CO₂ stops some.' : 'Something else in the way stops the heat before the gas can: look at the windows of the tube.' },
    jars: { scene: S => 'Two jars ' + ({ sun: 'in full sunlight', lamp: 'under one lamp', off: 'with the lamp off' })[S.p.src2] + ', a thermometer in each', look: 'a favourite classroom demonstration: does it show what people say it shows?',
      q: S => 'Two jars of air ' + ({ sun: 'stand in the sun', lamp: 'stand under a lamp', off: 'stand in the dark' })[S.p.src2] + '. You could fill one with CO₂, or take its lid off. Which matters more, the gas or the lid?', o: [['gas', 'Filling it with CO₂'], ['lid', 'Taking the lid off'], ['same', 'Both about the same']],
      answer: S => { const T = jarTrials(S.p); return Math.max(T.gas, T.lid) < .15 || Math.abs(T.gas - T.lid) < .25 * Math.max(T.gas, T.lid) ? 'same' : T.gas > T.lid ? 'gas' : 'lid'; }, about: S => S.p.src2,
      task: 'watch 20 minutes with air in A and CO₂ in B. Then give B air too, take its lid off, and watch again', see: (S, m) => { const p = S.p, a = sideA(p), b = sideB(p), k = a.wall !== b.wall ? null : a.lid && b.lid && a.gas !== b.gas ? 'gas' : a.gas === b.gas && a.lid !== b.lid ? 'lid' : null, end = S.JA.t >= 1200; if (end && k) asks().seen(m, k); const v = m.v || [], now = 'A ' + sg(S.JA.a - 273.15 - JAR.room, 1) + ' °C, B ' + sg(S.JB.a - 273.15 - JAR.room, 1) + ' °C'; return v.length >= 2 || (end ? now + '. ' + (!v.includes('gas') ? 'Now air in A, CO₂ in B, both lids on' : 'Now fill B with air and take its lid off') : 'Minute ' + (S.JA.t / 60).toFixed(0) + ': ' + now); },
      why: S => { const T = jarTrials(S.p); return Math.max(T.gas, T.lid) < .15 ? 'With no light, nothing warms in either jar.' : 'After 20 minutes CO₂ had made ' + T.gas.toFixed(1) + ' °C of difference, the lid ' + T.lid.toFixed(1) + ' °C. A jar warms mostly because its warm air cannot rise away. The Earth has no lid: it is warmed by gases that catch heat rays, a different thing.'; } },
    feedback: { scene: 'A planet with ice at its poles, and a Sun you can dim', look: 'white: ice · the arrows carry warmth to the poles',
      q: 'Dim the Sun by 10 % and the planet cools, so ice spreads. What does the new ice do to the cooling?', o: [['more', 'Makes it stronger'], ['less', 'Makes it weaker'], ['none', 'Nothing']], answer: S => { const a = -dimmed(S.p, true), b = -dimmed(S.p, false); return a > b * 1.05 ? 'more' : a < b * .95 ? 'less' : 'none'; }, about: S => [S.p.wvFb, S.p.cloudFb, S.p.transport, S.p.fco2].join(),
      task: 'dim the Sun to ' + DIM + ' % for 40 years. Then switch the ice feedback off and watch again', see: (S, m) => { const p = S.p, ok = Math.abs(p.sun - DIM) <= 1 && p.start === 'today', d = meanOf(S.Tlat) - S.m0; if (ok && S.year >= 40) m[p.iceFb ? 'a' : 'b'] = d; const v = x => sg(x, 0) + ' °C'; return m.a != null && m.b != null || (p.start !== 'today' ? 'Start from today’s planet' : !ok ? 'Sun at ' + p.sun.toFixed(0) + ' %. Dim it to ' + DIM + ' %' : m.a != null && p.iceFb ? 'With ice spreading: ' + v(m.a) + '. Now switch the ice feedback off' : (p.iceFb ? 'Ice free to spread' : 'Ice held in place') + ', year ' + S.year.toFixed(0) + ' of 40: ' + v(d)); },
      why: S => 'In 40 years it cooled ' + Math.abs(dimmed(S.p, true)).toFixed(0) + ' °C with the ice free to spread, and ' + Math.abs(dimmed(S.p, false)).toFixed(0) + ' °C with it held. ' + (-dimmed(S.p, true) > -dimmed(S.p, false) * 1.05 ? 'White ice throws sunlight back, so more ice means more cooling. That is a feedback.' : 'This planet has almost no ice to spread, so ice changes almost nothing. Try less CO₂.') },
    causes: { scene: 'The world since 1850, and everything that pushed on its temperature', look: 'each cause has a switch · the three meters: CO₂, the model, the thermometers',
      q: 'The world has warmed since 1950. Suppose people had burned nothing and cleared nothing. Would the Sun and volcanoes alone have done it?', o: [['yes', 'Yes, just as much'], ['some', 'Yes, but far less'], ['no', 'No, hardly at all']], answer: S => { const v = lastTen(S.p); return v > .7 ? 'yes' : v > .25 ? 'some' : 'no'; }, about: S => [S.p.sunF, S.p.volcano, S.p.wobble, S.p.seed, S.p.ecs, S.p.gamma].join(),
      task: 'switch off all six human causes, then let the years run to 2023', see: S => { const n = HUMAN.filter(k => !S.p[k]).length; return n === 6 && S.year >= 2022.5 || (n < 6 ? n + ' of 6 human causes switched off' : Math.floor(S.year) + ': model ' + sg(causeAt(S).T, 2) + ' °C, measured ' + sg(lerpT(HADCRUT, S.year), 2) + ' °C'); },
      why: S => 'Without people the model changes by ' + sg(lastTen(S.p), 1) + ' °C since the 1950s. The thermometers rose by about ' + (lerpT(HADCRUT, 2018) - lerpT(HADCRUT, 1955)).toFixed(1) + ' °C. Switch the causes back on one by one: which closes the gap?' },
    timescales: { scene: S => kickName(S.p) + ', followed for ' + (S.p.kick === 'orbit' ? '100,000' : '10,000') + ' years', look: 'each step along the ruler is ten times longer than the last',
      q: S => pair(S.p) ? 'A great eruption cools the world. A pulse of CO₂ warms it. A hundred years later, which of the two can still be felt?' : fades(S.p) ? ({ volcano: 'A great eruption throws up a veil that cools the world', pulse: 'People release ' + Math.round(S.p.gtc).toLocaleString('en-US') + ' billion tonnes of carbon as CO₂ all at once, and the world warms', steady: 'People release CO₂ for ' + Math.round(S.p.years) + ' years, then stop' })[S.p.kick] + '. A hundred years ' + (S.p.kick === 'steady' ? 'after they began' : 'later') + ', how much of the biggest change is left?' : ({ sun: 'The Sun brightens and dims a little every 11 years', orbit: 'The Earth’s tilt sways slowly and changes the sunlight', steady: 'People release CO₂ for ' + Math.round(S.p.years) + ' years, then stop' })[S.p.kick] + '. When is the effect on temperature biggest?',
      o: S => pair(S.p) ? [['volcano', 'The eruption’s cooling'], ['pulse', 'The CO₂’s warming'], ['both', 'Both'], ['none', 'Neither']] : fades(S.p) ? [['none', 'Almost none'], ['half', 'About half'], ['most', 'Most of it']] : [['years', 'After some years'], ['cent', 'After centuries'], ['thou', 'After thousands of years']],
      answer: S => { if (pair(S.p)) { const w = twoLeft(S.p), v = w.v > .15, c = w.c > .15; return v && c ? 'both' : v ? 'volcano' : c ? 'pulse' : 'none'; } if (fades(S.p)) { const f = left100(S.p); return f < .15 ? 'none' : f < .65 ? 'half' : 'most'; } const t = kickOf(S.p).peakT; return t < 60 ? 'years' : t < 1500 ? 'cent' : 'thou'; }, about: S => [S.p.slow, S.p.ecsK, S.p.aod, S.p.gtc].join(),
      task: S => pair(S.p) ? 'let the eruption run past 100 years. Then choose “a pulse of CO₂” and let that run too' : 'let the ring run along the ruler ' + (fades(S.p) ? 'past 100 years' : 'until the change is biggest'), see: (S, m) => { if (pair(S.p)) { const k = S.p.kick; if (S.tk >= 100) asks().seen(m, k); const v = m.v || [], rest = v.includes('volcano') ? 'a pulse of CO₂' : 'a volcano erupts'; return v.length >= 2 || (k === 'volcano' ? 'Eruption, ' : 'CO₂, ') + ago(S.tk) + ': ' + sg(kickAt(S.kick, S.tk)[1], 2) + ' °C' + (S.tk >= 100 ? '. Now choose “' + rest + '”' : ''); } return S.tk >= (fades(S.p) ? 100 : Math.min(9000, kickOf(S.p).peakT * 1.02)) || 'After ' + ago(S.tk) + ': ' + sg(kickAt(S.kick, S.tk)[1], 2) + ' °C'; },
      why: S => { if (pair(S.p)) { const w = twoLeft(S.p); return 'After 100 years ' + (w.v < .005 ? 'nothing' : Math.round(w.v * 100) + ' %') + ' is left of the eruption’s cooling, and ' + Math.round(w.c * 100) + ' % of the CO₂’s warming. Haze falls out of the air in about two years. CO₂ stays for centuries.'; } const R = kickOf(S.p), pk = 'It was biggest after ' + ago(R.peakT) + ': ' + sg(R.peak, 2) + ' °C. '; return pk + (fades(S.p) ? 'After 100 years ' + Math.round(left100(S.p) * 100) + ' % of that is left. ' : '') + ({ volcano: 'The droplets fall out of the air in about two years.', pulse: 'CO₂ stays in the air for centuries, so the warmth stays too.', steady: 'The warmth outlasts the burning by centuries.', sun: 'The Sun’s swing is small and soon turns back.', orbit: 'So slow a change gives even the deep ocean time to follow.' })[S.p.kick]; } }
  };
  function drawStage(S, g) { asks().stage(S, g, ASK, () => DRAW[S.p.setup](S, g)); }
  const interpT = (K, y) => lerpT(K, y);
  function respTime(o, T) { const lam = -(fluxes(o, T + 0.5).N - fluxes(o, T - 0.5).N); return heatCap(o.mix) / Math.max(0.05, lam) / YR; }
  const ago = t => t < .09 ? Math.max(1, Math.round(t * 365)) + ' days' : t < 1 ? Math.round(t * 12) + (Math.round(t * 12) === 1 ? ' month' : ' months') : t < 100 ? t.toFixed(t < 10 ? 1 : 0) + ' years' : Math.round(t).toLocaleString('en-US') + ' years';
  function iceAlbedoMean(T) { let s = 0; for (let i = 0; i < EBM.N; i++) s += iceA(T[i], EBX[i]); return s / EBM.N; }
  const FBL = {};
  function fbLedger(S) { const o = fbOpts(S.p), k = [o.transport, o.ice, o.wv, o.clouds].join('|'); if (FBL[k] == null) FBL[k] = ecsOf(o); return FBL[k]; }

  const PHONE = () => typeof window !== 'undefined' && window.innerWidth < 640;
  function headerOf(S) {
    const p = S.p;
    if (p.setup === 'budget') {
      const o = budgetOpts(p), f = fluxes(o, S.B.T);
      return [(PHONE() ? (o.air === 'none' ? 'No trapping gases' : Math.round(p.co2) + ' ppm CO₂') + '. Kept ' : 'Sunlight kept ') + f.asr.toFixed(0) + (PHONE() ? ', out ' : ', heat out ') + f.olr.toFixed(0) + ' W/m². Surface ' + cdeg(S.B.T) + (Math.abs(S.B.T - BUD.T0) > .05 ? (PHONE() ? '' : ', ' + sg(S.B.T - BUD.T0, 1) + ' °C since the start') : ''),
        'year ' + S.B.t.toFixed(1) + ' · settles at ' + cdeg(S.Teq) + ' · ' + (o.air === 'none' ? 'no heat-trapping gases' : Math.round(p.co2) + ' ppm CO₂') + ' · clouds ' + p.cloud.toFixed(0) + ' % · ice ' + p.ice.toFixed(0) + ' %',
        (p.names === 'parts' ? 'the numbers: sunlight each part sends back, W/m² · ' : '') + (PHONE() && Math.abs(S.B.T - BUD.T0) > .8 ? (o.air === 'none' ? '' : (S.B.T > BUD.T0 ? 'red' : 'blue') + ' air: ') + sg(S.B.T - BUD.T0, 1) + ' °C since the start · ' : '') + (Math.abs(f.N) < 0.25 ? 'balanced: as much leaves as is kept' : f.N > 0 ? 'more is kept than leaves, so the surface warms' : 'more leaves than is kept, so the surface cools') + (S.B.T < 268 && p.ice < 60 ? ' · the ice stays where the slider sets it' : '') + (Math.abs(S.B.T - BUD.T0) > .8 ? ' · ' + (o.air === 'none' ? '' : S.B.T > BUD.T0 ? 'red air: ' : 'blue air: ') + (S.B.T > BUD.T0 ? 'warmer' : 'colder') + ' than at first' : '') + ' · a ray twice as wide carries twice the power'];
    }
    if (p.setup === 'tyndall') {
      const T = S.tube, g = GASES[p.gas];
      return [T.reach < .02 ? 'The glass windows stop the heat before it can reach the ' + g.name : 'Tyndall’s tube, ' + g.name + ': ' + (T.frac * 100).toFixed(1) + ' % of the radiant heat stopped',
        p.len.toFixed(1) + ' m tube · ' + Math.pow(10, p.lp).toFixed(1) + ' inches on the gauge · cube at ' + p.src.toFixed(0) + ' °C · ' + (p.win === 'salt' ? 'rock-salt' : p.win === 'glass' ? 'glass' : 'no') + ' windows',
        p.win === 'glass' ? 'glass windows stop the heat themselves: almost nothing reaches the gas' : !g.bands.length ? 'nitrogen, oxygen and argon — 99 % of the air — let the heat through' : 'white flashes catch heat; the thinning of the beam is exaggerated'];
    }
    if (p.setup === 'jars') {
      const rA = S.JA.a - 273.15 - JAR.room, rB = S.JB.a - 273.15 - JAR.room;
      return ['Two jars ' + (p.src2 === 'sun' ? 'in full sunlight' : p.src2 === 'lamp' ? 'under a ' + p.watts + ' W lamp' : 'with the lamp off') + ': A +' + rA.toFixed(1) + ' °C, B +' + rB.toFixed(1) + ' °C',
        (S.JA.t / 60).toFixed(1) + ' minutes · room 20 °C · A: ' + sideA(p).gas + (sideA(p).lid ? ', lid' : ', open') + ' · B: ' + sideB(p).gas + (sideB(p).lid ? ', lid' : ', open'),
        (() => { const a = sideA(p), b = sideB(p), gs = a.gas !== b.gas, ld = a.lid !== b.lid, wl = a.wall !== b.wall, n = gs + ld + wl, D = Math.abs(rB - rA).toFixed(1) + ' °C so far'; return n > 1 ? 'the jars differ in ' + n + ' ways: you cannot tell which one makes the difference' : gs ? 'only the gas differs: it makes ' + D : ld ? 'only the lid differs: it makes ' + D : wl ? 'only the walls differ: they make ' + D : 'two jars just alike: change one thing'; })()];
    }
    if (p.setup === 'feedback') {
      const m = meanOf(S.Tlat), e = edgeOf(S), d = m - S.m0, de = e - S.e0;
      return ['A planet in bands, year ' + S.year.toFixed(0) + ': ' + m.toFixed(1) + ' °C on average, ' + (e < 1 ? 'frozen to the equator' : e > 89.5 ? 'no ice' : 'ice from ' + e.toFixed(0) + '°'),
        Math.round(p.fco2) + ' ppm CO₂ · Sun at ' + p.sun.toFixed(0) + ' % · ' + ['iceFb', 'wvFb', 'cloudFb', 'transport'].filter(k => p[k]).length + ' of 4 parts working',
        sg(d, 1) + ' °C from the start · ' + (!p.iceFb ? 'the ice is held where it was: no ice feedback' : de > 1 ? 'less ice: a darker planet soaks up more sunlight' : de < -1 ? 'more ice: a whiter planet throws more sunlight back' : Math.abs(d) < .2 ? 'steady: change the Sun or the CO₂' : 'the ice has hardly moved')];
    }
    if (p.setup === 'causes') {
      const C = causeAt(S), ob = lerpT(HADCRUT, S.year);
      return [Math.floor(S.year) + ': the model ' + sg(C.T, 2) + ' °C, measured ' + sg(ob, 2) + ' °C (mean of ten years)',
        'CO₂ ' + C.row.C.toFixed(0) + ' ppm · methane ' + C.row.M.toFixed(0) + ' ppb · ' + p.ecs.toFixed(1) + ' °C for doubled CO₂',
        ACTS.filter(k => !causeOpts(p)[k]).length ? 'switched off: ' + ACTS.filter(k => !causeOpts(p)[k]).map(k => ACT_NAME[k]).join(', ') : 'every human and natural cause on'];
    }
    const R = S.kick, now = kickAt(R, S.tk);
    return [kickName(p, S.tk) + ': ' + sg(now[1], 2) + ' °C after ' + ago(S.tk),
      'biggest ' + (R.peak >= 0 ? '+' : '') + R.peak.toFixed(2) + ' °C at ' + ago(R.peakT) + ' · climate sensitivity ' + p.ecsK.toFixed(1) + ' °C',
      p.kick === 'pulse' || p.kick === 'steady' ? 'the ocean takes centuries to warm through; the CO₂ stays far longer' : p.kick === 'volcano' ? 'the veil falls out in about two years; the sea warms back within about twenty' : p.kick === 'sun' ? 'eleven years up and down: the ocean averages most of it away' : 'tens of thousands of years: slow enough for the deep ocean to keep up'];
  }
  const ACT_NAME = { fossil: 'fossil fuel', cement: 'cement', farming: 'farming', clearing: 'clearing', haze: 'haze', other: 'CFCs & ozone', sun: 'the Sun', volcano: 'volcanoes' };
  const kickName = (p, t) => ({ volcano: 'An eruption', sun: 'The Sun’s cycle', pulse: 'A pulse of CO₂', steady: 'CO₂ given out for ' + Math.round(p.years) + ' years' + (t == null ? '' : t < p.years ? ', still going on' : ', then none'), orbit: 'The sway of the Earth’s tilt' })[p.kick];

  /* ============================================================
     PLOTS
     ============================================================ */
  function plot1(S, g) {
    const p = S.p, K = kit();
    if (p.setup === 'budget') {
      const H = S.hist, tmax = Math.max(10, S.B.t * 1.1), Tq = S.Teq - 273.15, items = [{ c: '#FF8A5C', label: 'surface temperature' }, { c: '#9FE0B8', label: 'where it settles', dash: [5, 4] }];
      const Kk = K.plotKey(g, items), ys = H.map(q => q[1]).concat([Tq]), lo = Math.min(...ys) - 1, hi = Math.max(...ys) + 1;
      const P = g.Plot({ xmin: 0, xmax: tmax, ymin: lo, ymax: hi, pad: { t: Kk.t }, xlabel: 'years', ylabel: '°C', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.hline(Tq, '#9FE0B8', [5, 4]); P.line(H.map(q => [q[0], q[1]]), '#FF8A5C', 2.5); const q = H[H.length - 1]; if (q) P.dot(q[0], q[1], 4.5, '#FF8A5C'); });
      Kk.draw(P); return;
    }
    if (p.setup === 'tyndall') {
      const o = tubeOpts(p), sp = spectrum(o.src), gas = GASES[p.gas], cut = { salt: 16, glass: 2.7, none: 30 }[p.win], u = o.p * o.len, pk = Math.max(...sp.pts.map(q => q[1]));
      const items = [{ c: '#FF8A5C', label: 'the cube’s radiation' }, { c: gas.col, label: 'stopped by ' + gas.f, box: true }];
      const Kk = K.plotKey(g, items);
      const P = g.Plot({ xmin: 1, xmax: 30, ymin: 0, ymax: 1.08, pad: { t: Kk.t }, xlabel: 'wavelength, µm', ylabel: 'brightness', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(1) }).frame();
      P.clip(() => {
        const pts = sp.pts.filter(q => q[0] >= 1).map(q => [q[0], q[1] / pk]);
        P.area(pts, 0, 'rgba(255,138,92,.12)'); P.line(pts, '#FF8A5C', 2);
        gas.bands.forEach(bd => { const a = bandA(bd[2], u); if (bd[0] > cut) return; const seg = pts.filter(q => q[0] >= bd[0] && q[0] <= Math.min(bd[1], cut)).map(q => [q[0], q[1] * a]); if (seg.length) P.area(seg, 0, RX.rgba(gas.col, 0.75)); });
        if (cut < 30) { P.vline(cut, '#AFC0D8', [3, 3]); P.tag(cut, 1.0, (p.win === 'glass' ? 'glass' : 'rock salt') + ' stops longer waves', '#AFC0D8', 'left', 0); }
      });
      Kk.draw(P); return;
    }
    if (p.setup === 'jars') {
      const H = S.hist, items = [{ c: '#7CF0B0', label: 'jar A air' }, { c: '#FFD66B', label: 'jar B air' }, { c: 'rgba(124,240,176,.5)', label: 'card A', dash: [4, 3] }, { c: 'rgba(255,214,107,.5)', label: 'card B', dash: [4, 3] }];
      const Kk = K.plotKey(g, items), ys = H.flatMap(q => [q[1], q[2], q[3], q[4]]), hi = Math.max(25, ...ys) + 2;
      const P = g.Plot({ xmin: 0, xmax: Math.max(10, S.JA.t / 60 * 1.1), ymin: 18, ymax: hi, pad: { t: Kk.t }, xlabel: 'minutes', ylabel: '°C', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(H.map(q => [q[0], q[3]]), 'rgba(124,240,176,.5)', 1.4, [4, 3]); P.line(H.map(q => [q[0], q[4]]), 'rgba(255,214,107,.5)', 1.4, [4, 3]); P.line(H.map(q => [q[0], q[1]]), '#7CF0B0', 2.4); P.line(H.map(q => [q[0], q[2]]), '#FFD66B', 2.4); });
      Kk.draw(P); return;
    }
    if (p.setup === 'feedback') {
      const T = S.Tlat, b = S.T0, items = [{ c: '#FF8A5C', label: 'now' }, { c: '#8FB4FF', label: 'at the start', dash: [5, 4] }, { c: '#E8F4FF', label: 'ice below −10 °C', dash: [2, 3] }];
      const Kk = K.plotKey(g, items), lat = i => Math.asin(EBX[i]) * 180 / Math.PI;
      const ys = Array.from(T).concat(Array.from(b)), lo = Math.min(-30, ...ys) - 2, hi = Math.max(32, ...ys) + 2;
      const P = g.Plot({ xmin: 0, xmax: 90, ymin: lo, ymax: hi, pad: { t: Kk.t }, xlabel: 'latitude, °', ylabel: '°C', xticks: [0, 15, 30, 45, 60, 75, 90], xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.hline(-10, '#E8F4FF', [2, 3]); P.line(Array.from(b, (v, i) => [lat(i), v]), '#8FB4FF', 1.6, [5, 4]); P.line(Array.from(T, (v, i) => [lat(i), v]), '#FF8A5C', 2.5); const e = edgeOf(S); if (e > 0.5 && e < 89.5) { P.vline(e, '#E8F4FF', [3, 3]); P.tag(e, hi - 4, 'ice edge ' + e.toFixed(0) + '°', '#E8F4FF', 'right', 0); } });
      Kk.draw(P); return;
    }
    if (p.setup === 'causes') {
      const R = S.run, items = [{ c: '#FF8A80', label: 'the model, every cause switched on here' }, { c: '#FFD66B', label: 'measured (HadCRUT5), ten-year means', dot: true }];
      const Kk = K.plotKey(g, items), rows = R.rows;
      const P = g.Plot({ xmin: 1850, xmax: 2023, ymin: -0.6, ymax: 1.7, pad: { t: Kk.t }, xlabel: 'year', ylabel: '°C above 1850–1900', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(1) }).frame();
      P.clip(() => {
        P.hline(0, 'rgba(201,212,234,.35)');
        const pts = rows.filter(r => r.y >= 1850).map(r => [r.y, R.T[r.y - 1750]]);
        if (!asks().late(S)) P.line(pts, 'rgba(255,138,128,.25)', 1.5); P.line(pts.filter(q => q[0] <= S.year), '#FF8A80', 2.4);
        HADCRUT.forEach(([y, v]) => P.dot(y, v, 4, '#FFD66B', '#0B0F18'));
        P.vline(S.year, 'rgba(255,255,255,.4)', [3, 3]);
      });
      Kk.draw(P); return;
    }
    const R = S.kick, items = [{ c: '#FF8A5C', label: 'upper ocean and air' }, { c: '#8FB4FF', label: 'deep ocean' }];
    const Kk = K.plotKey(g, items), t1 = p.kick === 'orbit' ? 5 : 4, pts = R.pts.filter(q => q[0] >= 0.03), ys = pts.flatMap(q => [q[1], q[2]]), lo = Math.min(0, ...ys), hi = Math.max(0.05, ...ys);
    const lab = v => ({ '-1': '0.1', 0: '1', 1: '10', 2: '100', 3: '1k', 4: '10k', 5: '100k' })[Math.round(v)] || '';
    const P = g.Plot({ xmin: -1.5, xmax: t1, ymin: lo - (hi - lo) * 0.08, ymax: hi + (hi - lo) * 0.12, pad: { t: Kk.t }, xlabel: 'years after the push', ylabel: '°C', xticks: [-1, 0, 1, 2, 3, 4, 5].filter(v => v <= t1), xfmt: lab, yfmt: v => v.toFixed(Math.abs(hi - lo) < 0.2 ? 2 : 1) }).frame();
    P.clip(() => { P.hline(0, 'rgba(201,212,234,.35)'); const lg = q => [Math.log10(q[0]), q[1]]; P.line(pts.filter(q => q[0] <= S.tk).map(q => [Math.log10(q[0]), q[2]]), '#8FB4FF', 2); if (!asks().late(S)) P.line(pts.map(lg), 'rgba(255,138,92,.3)', 1.4); P.line(pts.filter(q => q[0] <= S.tk).map(lg), '#FF8A5C', 2.5); P.vline(S.logt, 'rgba(255,255,255,.4)', [3, 3]); });
    Kk.draw(P);
  }
  const JARBAR = {};
  function jarBars(p) {
    const o = jarOpts(p), key = [o.src, o.dist, o.watts].join('|'); if (JARBAR[key]) return JARBAR[key];
    const cfg = [['air, lid on', { gas: 'air', lid: true, wall: 'glass' }], ['CO₂, lid on', { gas: 'co2', lid: true, wall: 'glass' }], ['air, open', { gas: 'air', lid: false, wall: 'glass' }], ['CO₂, open', { gas: 'co2', lid: false, wall: 'glass' }], ['humid, lid on', { gas: 'humid', lid: true, wall: 'glass' }], ['air, rock salt', { gas: 'air', lid: true, wall: 'salt' }]];
    return (JARBAR[key] = cfg.map(([n, sd]) => ({ n, sd, rise: jarRun(o, sd, 1800).a - 273.15 - JAR.room })));
  }
  const GAS_AMTS = []; for (let v = -1; v <= 1.48; v += 0.08) GAS_AMTS.push(v);
  const TUBE_CURVES = {};
  function plot2(S, g) {
    const p = S.p, K = kit();
    if (p.setup === 'budget') {
      const o = budgetOpts(p), f0b = fluxes(o, S.Teq).asr, items = [{ c: '#FFD66B', label: 'sunlight kept' }, { c: '#FF8A5C', label: 'heat radiated to space' }];
      const Kk = K.plotKey(g, items), xs = []; const xa = Math.floor(Math.min(-40, S.Teq - 278)), xb = Math.ceil(Math.max(50, S.Teq - 268)); for (let T = xa; T <= xb; T += 1) xs.push(T);
      const P = g.Plot({ xmin: xa, xmax: xb, ymin: 0, ymax: Math.max(450, f0b * 1.1), pad: { t: Kk.t }, xlabel: 'surface temperature, °C', ylabel: 'W/m²', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(xs.map(T => [T, fluxes(o, T + 273.15).asr]), '#FFD66B', 2.2); P.line(xs.map(T => [T, fluxes(o, T + 273.15).olr]), '#FF8A5C', 2.2);
        const Te = S.Teq - 273.15; P.vline(Te, '#9FE0B8', [4, 3]); P.tag(Te, 420, 'balance at ' + Te.toFixed(1) + ' °C', '#9FE0B8', 'left', 0);
        const T = S.B.T - 273.15, f = fluxes(o, S.B.T); P.dot(T, f.asr, 4.5, '#FFD66B', '#0B0F18'); P.dot(T, f.olr, 4.5, '#FF8A5C', '#0B0F18'); });
      Kk.draw(P); return;
    }
    if (p.setup === 'tyndall') {
      if (p.land2 === 'gwp') {
        const keys = ['CO2', 'CH4', 'N2O', 'CFC12'], items = keys.map(k => ({ c: GASES[k].col, label: GASES[k].f, dot: true }));
        const Kk = K.plotKey(g, items);
        const P = g.Plot({ xmin: 0, xmax: 4.4, ymin: 0, ymax: 4.6, pad: { t: Kk.t }, xlabel: 'how long it stays, years', ylabel: 'warming per kg, × CO₂ (100 y)', xticks: [0, 1, 2, 3, 4], xfmt: v => ['1', '10', '100', '1k', '10k'][Math.round(v)], yticks: [0, 1, 2, 3, 4], yfmt: v => ['1', '10', '100', '1k', '10k'][Math.round(v)] }).frame();
        P.clip(() => keys.forEach(k => { const gs = GASES[k], x = Math.log10(gs.tau || 1000), y = Math.log10(Math.max(1, gs.gwp)); P.dot(x, y, k === p.gas ? 7 : 5, gs.col, k === p.gas ? '#FFFFFF' : '#0B0F18'); P.tag(x, y, gs.f + ' ' + gs.gwp.toLocaleString('en-US'), gs.col, 'left', -10); }));
        Kk.draw(P); return;
      }
      const keys = ['CO2', 'CH4', 'N2O', 'H2O', 'CFC12', 'N2'], items = keys.map(k => ({ c: GASES[k].col, label: GASES[k].f }));
      const Kk = K.plotKey(g, items), o = tubeOpts(p), key = [o.len, o.src, o.win].join('|');
      if (!TUBE_CURVES[key]) TUBE_CURVES[key] = keys.map(k => GAS_AMTS.map(v => [v, tube(Object.assign({}, o, { gas: k, p: Math.pow(10, v) / 29.92 })).frac * 100]));
      const C = TUBE_CURVES[key], hi = Math.max(10, ...C.flat().map(q => q[1])) * 1.08;
      const P = g.Plot({ xmin: -1, xmax: 1.48, ymin: 0, ymax: hi, pad: { t: Kk.t }, xlabel: 'gas in the tube, inches on the gauge', ylabel: '% stopped', xticks: [-1, 0, 1, Math.log10(29.92)], xfmt: v => v < -0.5 ? '0.1' : v < 0.5 ? '1' : v < 1.2 ? '10' : '30', yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { C.forEach((pts, i) => P.line(pts, GASES[keys[i]].col, keys[i] === p.gas ? 2.6 : 1.3)); P.dot(p.lp, S.tube.frac * 100, 5.5, GASES[p.gas].col, '#FFFFFF'); P.vline(0, 'rgba(201,212,234,.3)', [3, 3]); P.tag(0, hi * 0.95, 'Tyndall’s inch of mercury', '#AFC0D8', 'left', 0); });
      Kk.draw(P); return;
    }
    if (p.setup === 'jars') {
      const B = jarBars(p), Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'air in the jar: rise after 30 minutes', box: true }]);
      const hi = Math.max(2, ...B.map(b => b.rise)) * 1.2;
      const P = g.Plot({ xmin: -0.6, xmax: B.length - 0.4, ymin: 0, ymax: hi, pad: { t: Kk.t, b: 42 }, xlabel: '', ylabel: '°C rise', xticks: B.map((b, i) => i), xfmt: i => (B[Math.round(i)] || {}).n || '', yfmt: v => v.toFixed(0) }).frame();
      const mine = [sideA(p), sideB(p)];
      P.clip(() => B.forEach((b, i) => { const on = mine.some(m => m.gas === b.sd.gas && m.lid === b.sd.lid && m.wall === b.sd.wall); P.bar(i, b.rise, 0.32, 0, on ? '#FFD66B' : 'rgba(255,214,107,.35)'); P.tag(i, b.rise, b.rise.toFixed(1), '#DCE6F6', 'center', -8); }));
      Kk.draw(P); return;
    }
    if (p.setup === 'feedback') {
      const Hy = hysteresis(fbOpts(p)), items = [{ c: '#FF8A5C', label: 'turning the Sun down' }, { c: '#8FB4FF', label: 'turning it back up', dash: [5, 3] }, { c: '#FFFFFF', label: 'now', dot: true }];
      const Kk = K.plotKey(g, items);
      const P = g.Plot({ xmin: 82, xmax: 140, ymin: -60, ymax: 50, pad: { t: Kk.t }, xlabel: 'the Sun, % of today', ylabel: 'mean °C', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(Hy.down.map(q => [q[0], q[1]]), '#FF8A5C', 2.2); P.line(Hy.up.map(q => [q[0], q[1]]), '#8FB4FF', 2, [5, 3]);
        const edge = Math.max(Hy.snowAt || 0, Hy.thawAt || 0) + 1.5, say = [Hy.snowAt && 'freezes at ' + Hy.snowAt + ' %', Hy.thawAt && 'thaws at ' + Hy.thawAt + ' %'].filter(Boolean); say.forEach((t, i) => P.tag(edge, -18 - 14 * i, t, i || !Hy.snowAt ? '#8FB4FF' : '#FFB59A', 'left', 0));
        P.dot(p.sun, meanOf(S.Tlat), 5.5, '#FFFFFF', '#0B0F18'); });
      Kk.draw(P); return;
    }
    if (p.setup === 'causes') {
      const R = S.run, parts = [['CO₂ fossil', 'co2Fossil', '#FF8A5C'], ['CO₂ cement', 'co2Cement', '#E8DCC8'], ['CO₂ clearing', 'co2Land', '#E8B870'], ['methane', 'ch4', '#9FE0B8'], ['N₂O', 'n2o', '#FF9E7A'], ['CFCs, ozone', 'other', '#E59BF0'], ['haze', 'aerosol', '#8FB4FF'], ['land brighter', 'albedo', '#C8D4E8'], ['Sun', 'solar', '#FFD66B'], ['volcanoes', 'volcanic', '#B0B8C8']];
      const vals = parts.map(([n, k, c]) => [n, meanYears(R.rows, R.per[k], 2010, 2019), c]), tot = vals.reduce((s, v) => s + v[1], 0);
      const Kk = K.plotKey(g, [{ c: '#FF8A80', label: 'all causes: ' + (tot >= 0 ? '+' : '') + tot.toFixed(2) + ' °C (2010–2019)', box: true }]);
      const P = g.Plot({ xmin: -0.6, xmax: parts.length - 0.4, ymin: Math.min(-0.8, ...vals.map(v => v[1])) - 0.05, ymax: Math.max(1.0, ...vals.map(v => v[1])) + 0.1, pad: { t: Kk.t, b: 42 }, xlabel: '', ylabel: '°C of warming', xticks: parts.map((q, i) => i), xfmt: i => (parts[Math.round(i)] || [''])[0], yfmt: v => v.toFixed(1) }).frame();
      P.clip(() => { P.hline(0, 'rgba(201,212,234,.4)'); vals.forEach(([n, v, c], i) => { P.bar(i, v, 0.32, 0, c); P.tag(i, v, (v >= 0 ? '+' : '') + v.toFixed(2), '#DCE6F6', 'center', v >= 0 ? -8 : 12); }); });
      Kk.draw(P); return;
    }
    const R = S.kick, Kk = K.plotKey(g, EVENTS.slice(0, 4).map(e => ({ c: e.col, label: e.name, dot: true })).concat([{ c: '#FFFFFF', label: 'this push', dot: true }]));
    const P = g.Plot({ xmin: -0.3, xmax: 4.3, ymin: -2.3, ymax: 1.6, pad: { t: Kk.t }, xlabel: 'how long the change took, years', ylabel: 'size of change, °C', xticks: [0, 1, 2, 3, 4], xfmt: v => ['1', '10', '100', '1k', '10k'][Math.round(v)], yticks: [-2, -1, 0, 1], yfmt: v => ['0.01', '0.1', '1', '10'][Math.round(v) + 2] }).frame();
    P.clip(() => { EVENTS.forEach(e => { P.dot(Math.log10(e.dur), Math.log10(e.dT), 5, e.col, '#0B0F18'); P.tag(Math.log10(e.dur), Math.log10(e.dT), e.name, e.col, Math.log10(e.dur) > 3 ? 'right' : 'left', e.dy || -9); });
      if (Math.abs(R.peak) > 0.005) P.dot(Math.log10(Math.max(0.5, R.peakT)), Math.log10(Math.abs(R.peak)), 6.5, '#FFFFFF', '#FF8A5C'); });
    Kk.draw(P);
  }

  /* ============================================================
     READOUTS AND THE EQUATION
     ============================================================ */
  function readouts(S) {
    const p = S.p;
    if (p.setup === 'budget') {
      const o = budgetOpts(p), f = fluxes(o, S.B.T);
      return [
        { label: 'Sunlight arriving', value: f.Q.toFixed(1), unit: 'W/m²', hint: 'spread over the whole Earth, day and night' },
        { label: 'Sent straight back', value: f.reflected.toFixed(1), unit: 'W/m²', hint: (f.A.ap * 100).toFixed(0) + ' % of the sunlight' },
        { label: 'Sunlight kept', value: f.asr.toFixed(1), unit: 'W/m²', flag: 'accent' },
        { label: 'Heat to space', value: f.olr.toFixed(1), unit: 'W/m²', hint: 'infrared light' },
        { label: 'In minus out', value: sg(f.N, 1), unit: 'W/m²', flag: Math.abs(f.N) < 0.05 ? 'ok' : 'warn' },
        { label: 'Surface temperature', value: (S.B.T - 273.15).toFixed(1).replace('-', '−'), unit: '°C', flag: 'accent', hint: 'settles at ' + cdeg(S.Teq) },
        { label: 'Heat held back', value: f.G.toFixed(0), unit: 'W/m²' },
        { label: 'Time to respond', value: respTime(o, S.B.T).toFixed(1), unit: 'years', hint: 'the ocean’s ' + p.mix + ' m must warm too' }
      ];
    }
    if (p.setup === 'tyndall') {
      const T = S.tube, g2 = GASES[p.gas];
      return [
        { label: 'Gas', value: g2.f, hint: g2.name },
        { label: 'Heat the windows let in', value: (T.reach * 100).toFixed(1), unit: '%', hint: p.win === 'glass' ? 'glass stops heat rays' : p.win === 'none' ? 'no windows' : 'rock salt lets heat rays through' },
        { label: 'Stopped by the gas', value: T.reach < .02 ? '—' : (T.frac * 100).toFixed(1), unit: T.reach < .02 ? '' : '%', flag: 'accent' },
        { label: 'Galvanometer', value: S.needle.toFixed(1), unit: '°' },
        { label: 'Warms, against CO₂ (100 years)', value: g2.gwp == null ? '—' : g2.gwp.toLocaleString('en-US'), unit: '×', hint: g2.tau ? 'stays ' + g2.tau + ' years' : '' }
      ];
    }
    if (p.setup === 'jars') {
      const rA = S.JA.a - 273.15 - JAR.room, rB = S.JB.a - 273.15 - JAR.room;
      return [
        { label: 'Time', value: (S.JA.t / 60).toFixed(1), unit: 'min', hint: 'time-lapse ×' + p.pace },
        { label: 'Light on the cards', value: (p.src2 === 'sun' ? 1000 : p.src2 === 'lamp' ? lampI(p.dist, p.watts) : 0).toFixed(0), unit: 'W/m²', hint: p.src2 === 'lamp' ? 'twice as far, a quarter as bright' : '' },
        { label: 'Jar A air', value: (S.JA.a - 273.15).toFixed(1), unit: '°C', hint: sg(rA, 1) + ' since the start' },
        { label: 'Jar B air', value: (S.JB.a - 273.15).toFixed(1), unit: '°C', hint: sg(rB, 1) + ' since the start' },
        { label: 'B − A', value: sg(rB - rA, 1), unit: '°C', flag: 'accent' },
        { label: 'Card A / card B', value: (S.JA.b - 273.15).toFixed(1) + ' / ' + (S.JB.b - 273.15).toFixed(1), unit: '°C' }
      ];
    }
    if (p.setup === 'feedback') {
      const T = S.Tlat, m = meanOf(T);
      return [
        { label: 'Years run', value: S.year.toFixed(0), unit: 'y' },
        { label: 'Global mean', value: m.toFixed(1).replace('-', '−'), unit: '°C', flag: 'accent', hint: sg(m - S.m0, 1) + ' from the start' },
        { label: 'Ice edge', value: edgeOf(S).toFixed(1), unit: '°', hint: p.iceFb ? 'where it is −10 °C' : 'held in place' },
        { label: 'Equator / pole', value: (T[0].toFixed(0) + ' / ' + T[EBM.N - 1].toFixed(0)).replace(/-/g, '−'), unit: '°C' },
        { label: 'Extra heat held by CO₂', value: (5.35 * Math.log(p.fco2 / 280)).toFixed(2), unit: 'W/m²' },
        { label: 'Warming for 2 × CO₂', later: true, value: fbLedger(S).toFixed(2), unit: '°C', hint: 'with these parts working' }
      ];
    }
    if (p.setup === 'causes') {
      const C = causeAt(S), F = C.row.F;
      return [
        { label: 'Year', value: Math.floor(S.year).toString() },
        { label: 'CO₂', value: C.row.C.toFixed(1), unit: 'ppm' },
        { label: 'Methane / N₂O', value: C.row.M.toFixed(0) + ' / ' + C.row.N.toFixed(0), unit: 'ppb' },
        { label: 'Human push', value: (F.co2Fossil + F.co2Cement + F.co2Land + F.ch4 + F.n2o + F.other + F.aerosol + F.albedo).toFixed(2), unit: 'W/m²', flag: 'accent' },
        { label: 'Model warming', value: sg(C.T, 2), unit: '°C', flag: 'accent' },
        { label: 'Measured, ten-year mean', value: lerpT(HADCRUT, S.year).toFixed(2), unit: '°C', hint: 'HadCRUT5' },
        { label: 'Model 2011–2020', later: true, value: S.year >= 2020 ? sg(meanYears(S.run.rows, S.run.T, 2011, 2020), 2) : '—', unit: S.year >= 2020 ? '°C' : '', hint: 'measured +1.09' }
      ];
    }
    const R = S.kick, now = kickAt(R, S.tk);
    return [
      { label: 'Time since the push', value: ago(S.tk) },
      { label: 'Push now', value: sg(now[3], 2), unit: 'W/m²' },
      { label: 'Upper ocean & air', value: sg(now[1], 2), unit: '°C', flag: 'accent' },
      { label: 'Deep ocean', value: sg(now[2], 2), unit: '°C' },
      { label: 'Biggest change', later: true, value: S.tk >= R.peakT ? sg(R.peak, 2) : '—', unit: S.tk >= R.peakT ? '°C' : '', hint: S.tk >= R.peakT ? 'after ' + ago(R.peakT) : 'still to come' }
    ];
  }
  function equation(S) {
    const p = S.p, E = L.E;
    if (p.setup === 'budget') { const o = budgetOpts(p), f = fluxes(o, S.B.T); return E.frac(E.v('S') + E.sub('0'), '4') + '(1 − ' + E.v('α') + ') ' + E.op('=') + ' ' + E.frac(E.n(p.S0, ''), '4') + ' × (1 − ' + f.A.ap.toFixed(3) + ') ' + E.op('=') + ' ' + E.n(f.asr.toFixed(1), 'W/m²') + '   ·   (1 − ' + E.v('ε') + '/2)' + E.v('σT') + E.sup('4') + ' ' + E.op('=') + ' (1 − ' + f.E.e.toFixed(3) + '/2) × 5.67×10⁻⁸ × ' + S.B.T.toFixed(1) + E.sup('4') + ' ' + E.op('=') + ' ' + E.n(f.olr.toFixed(1), 'W/m²'); }
    if (p.setup === 'tyndall') { const T = S.tube; return E.v('A') + E.sub('band') + ' ' + E.op('=') + ' 1 − e' + E.sup('−√(ku)') + '   ·   stopped ' + E.op('=') + ' Σ ' + E.v('A') + E.sub('band') + ' × (share of the cube’s light in the band) ' + E.op('=') + ' ' + E.n((T.frac * 100).toFixed(2), '%'); }
    if (p.setup === 'jars') { const r = jarRates(S.JB, jarOpts(p), sideB(p)); return 'card B: ' + E.n(r.Pin.toFixed(2), 'W') + ' in ' + E.op('=') + ' ' + E.n(r.conv.toFixed(2), 'W') + ' to the air + ' + E.n(r.radB.toFixed(2), 'W') + ' radiated + storage   ·   air B loses ' + E.n(r.vent.toFixed(2), 'W') + ' out of the mouth'; }
    if (p.setup === 'feedback') { const lam = 3.22 - (p.wvFb ? 1.3 : 0) - (p.cloudFb ? 0.42 : 0); return E.v('ΔT') + ' ' + E.op('≈') + ' ' + E.frac(E.v('F'), E.v('λ')) + ' ' + E.op('=') + ' ' + E.frac('3.71', lam.toFixed(2) + (p.iceFb ? ' − ice' : '')) + ' ' + E.op('=') + ' ' + E.n(fbLedger(S).toFixed(2), '°C') + ' for 2 × CO₂'; }
    if (p.setup === 'causes') { const C = causeAt(S); return E.v('F') + E.sub('CO₂') + ' ' + E.op('=') + ' 5.35 ln(' + E.frac(C.row.C.toFixed(0), '277') + ') ' + E.op('=') + ' ' + E.n((C.row.F.co2Fossil + C.row.F.co2Cement + C.row.F.co2Land).toFixed(2), 'W/m²') + '   ·   ' + E.v('C') + E.frac(E.v('dT'), E.v('dt')) + ' ' + E.op('=') + ' ' + E.v('F') + ' − ' + E.frac('3.71', E.n(p.ecs.toFixed(1), '')) + E.v('T') + ' − ' + p.gamma.toFixed(2) + '(' + E.v('T') + ' − ' + E.v('T') + E.sub('deep') + ')'; }
    const now = kickAt(S.kick, S.tk); return '7.3 ' + E.frac(E.v('dT'), E.v('dt')) + ' ' + E.op('=') + ' ' + E.v('F') + ' − ' + (F2X / p.ecsK).toFixed(2) + E.v('T') + ' − 0.73(' + E.v('T') + ' − ' + E.v('T') + E.sub('deep') + ')   ·   106 ' + E.frac(E.v('dT') + E.sub('deep'), E.v('dt')) + ' ' + E.op('=') + ' 0.73(' + E.v('T') + ' − ' + E.v('T') + E.sub('deep') + ')   ·   now ' + E.v('F') + ' ' + E.op('=') + ' ' + E.n(now[3].toFixed(2), 'W/m²');
  }
  const EQ_NOTE = S => ({
    budget: 'The planet warms until it radiates away as much as it absorbs. Nothing traps heat for ever: the gases slow its escape, so the surface must be warmer to send out as much as it keeps. One grey layer is the simplest model that does this; it gets the totals right but not how the heat is shared between surface and air.',
    tyndall: 'A gas stops radiant heat only at the wavelengths its molecules vibrate at. Nitrogen and oxygen, two identical atoms each, have no such bands; CO₂, water, methane and nitrous oxide do. A band soon saturates — but more gas widens its edges, so the effect keeps growing, ever more slowly.',
    jars: 'A closed jar warms mainly because its warm air cannot rise away — the same reason a car or a garden greenhouse gets hot. The planet has no lid; its greenhouse effect is the air’s gases radiating heat back down. That is why the jar demonstration, on its own, proves little.',
    feedback: 'A feedback is a change that changes its own cause. Warming melts ice, the darker ground absorbs more sunlight, and it warms more; warmer air holds more water vapour, which traps more heat. The planet still settles — the extra heat it radiates (3.22 W/m² per kelvin) wins — but further than without them. The 45 % for ice and 30 % for open ground count the clouds above them; bare ice sends back about 65 %, as in the first tab.',
    causes: 'Each cause is computed separately and the ocean model is linear, so the parts add up to the whole. The Sun and volcanoes explain the wiggles; only the human gases explain the rise. The haze from burning hides about half a degree of it.',
    timescales: 'The upper ocean responds within years, the deep ocean over centuries. A volcano’s veil is gone before the deep ocean notices; CO₂ is still in the air for thousands of years, so its warming lasts as long.'
  })[S.p.setup];

  /* ============================================================
     DRAGGING
     ============================================================ */
  function onPointer(S, x, y, down, type) { if (type === 'pointerdown' && window.A3_6F && asks().hit(S, x, y)) return true; return false; }
  function along(S, e, A, B, a, b) { const G = window.GL3, P = G.at(S, A), Q = G.at(S, B), dx = Q.x - P.x, dy = Q.y - P.y; return clamp(a + (b - a) * ((e.x - P.x) * dx + (e.y - P.y) * dy) / (dx * dx + dy * dy || 1), Math.min(a, b), Math.max(a, b)); }
  function onDrag(S, e) {
    const p = S.p, q = S._pole, r = S._rail;
    if (e.id === 'co2') { const c = Math.round(along(S, e, ...q) / 10) * 10; if (c !== p.co2) { p.co2 = c; S.Teq = budgetEq(budgetOpts(p)); S.B.t = 0; S.hist = []; S._lastRec = -1; record(S, true); } }
    else if (e.id === 'len') { p.len = Math.round(along(S, e, ...S._len, .3, 2.4) * 20) / 20; S.tube = thermopile(tubeOpts(p)); }
    else if (e.id === 'gas') { p.lp = Math.round(along(S, e, ...S._gas, -1, 1.476) * 100) / 100; S.tube = thermopile(tubeOpts(p)); }
    else if (e.id === 'lamp') p.dist = Math.round(along(S, e, ...q) * 100) / 100;
    else if (e.id === 'fsun') p.sun = Math.round(along(S, e, ...q));
    else if (e.id === 'year') S.year = along(S, e, ...r);
    else if (e.id === 'logt') { S.logt = along(S, e, ...r); S.tk = Math.pow(10, S.logt); }
  }

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const PLAIN = {
    budget: S => { const T = S.B ? S.B.T : BUD.T0, N = fluxes(budgetOpts(S.p), T).N, d = T - (S.Tch || BUD.T0), none = S.p.air === 'none'; return 'The Earth is in balance when as much heat leaves as sunlight is kept. ' + (Math.abs(N) < .25
      ? Math.abs(d) < .3 ? 'Air, water, ice, land and living things all take part: each sends back, holds or moves some of the energy.' : d > 0 ? 'Here more was kept than left, so the surface warmed until the two matched again.' : (none ? 'With no heat-trapping gases the heat escaped at once' : 'Here more left than was kept') + ', so the surface cooled until the two matched again.'
      : N > 0 ? 'Here more is kept than leaves, so the surface warms until the two match.' : (none ? 'With no heat-trapping gases the heat escapes at once' : 'Here more leaves than is kept') + ', so the surface cools until the two match.'); },
    tyndall: 'Some gases let heat rays straight through, and some catch them. Nitrogen and oxygen let them through. CO₂, water vapour and methane catch some, and pass part of the heat back down.',
    jars: 'A closed jar gets warm mostly because its warm air cannot rise away. The Earth has no lid. It stays warm because gases in the air catch heat rays. The word “greenhouse” is only a nickname.',
    feedback: 'A feedback is a change that feeds itself. Cooling makes ice, white ice sends sunlight back, and that makes more cooling. It works the other way too: less ice, more warming.',
    causes: 'Many things push on the climate at once. A model lets you switch each one off and see what would have happened. The match with the measurements tells you which ones mattered.',
    timescales: 'Some pushes are short: volcanic haze falls out in about two years. Some are long: CO₂ stays in the air for centuries. The longer a push lasts, the deeper its warmth gets into the ocean.'
  };
  const held = S => asks().held(S), hush = (S, list) => asks().hush(S, list), idea = S => held(S) || ['ask', 'run'].includes(asks().state(S)) ? 'First predict and test. The idea appears here with your result.' : typeof PLAIN[S.p.setup] === 'function' ? PLAIN[S.p.setup](S) : PLAIN[S.p.setup];      // the numbers appear with the prediction, the explanation with the result
  const R_ = true, PACE = (opts) => ({ key: 'pace', type: 'select', label: 'Time-lapse', restructure: false, options: opts });
  L.register({
    id: 'g6f-energy-balance',
    grade: 6, unit: '6F', topics: ['F1', 'F3'],
    subject: 'earth',
    name: 'Earth’s Energy Balance — Sunlight In, Heat Out',
    chapter: 'Global Warming and Human Impact',
    exams: ['NGSS MS-ESS3-5', 'NGSS Science and Engineering Practice 2: developing and using models', 'CAST'],
    weight: 'Unit anchor',
    is3D: true,
    autoplay: true,
    bloom: false,
    stageHint: S => S.p.setup === 'jars' && S.p.src2 !== 'lamp' || S.p.setup === 'budget' && S.p.air === 'none' ? 'Drag to look around' : 'Drag to look around · pull the gold ring: ' + ({ budget: 'the CO₂', tyndall: 'the gas, or the tube’s length', jars: 'the lamp', feedback: 'the Sun', causes: 'the year', timescales: 'the time' })[S.p.setup],
    lede: 'Why is the Earth the temperature it is, and what can change it? Balance the planet’s books: <b>sunlight in</b>, sunlight reflected by each part of the climate system, <b>heat radiated to space</b>. ' +
      'Put gases in <b>Tyndall’s tube</b> of 1859 and find which ones stop heat. Test the classroom <b>jar demonstration</b> against Wood’s experiment of 1909. ' +
      'Melt ice and add water vapour on a planet in latitude bands to see <b>feedbacks</b> — and tip it into a snowball. Then run the world from 1850 with every recorded cause, human and natural, and switch them off one at a time. Last, follow an eruption, the Sun’s cycle and a pulse of CO₂ for ten thousand years.',

    predict: asks().predict(ASK), plain: idea,
    params: Object.assign({}, BASE, ENTER.budget),
    presets: [
      { name: 'Today’s planet before industry', params: preset({}) },
      { name: 'No heat-trapping gases', params: preset({ air: 'none' }) },
      { name: 'Double the CO₂', params: preset({ co2: 560, pace: 2 }) },
      { name: 'Clear skies everywhere', params: preset({ cloud: 0 }) },
      { name: 'An Earth at Mars’s distance', params: preset({ S0: 586, pace: 2 }) },
      { name: 'Tyndall: carbon dioxide at an inch of mercury', params: preset({ setup: 'tyndall', gas: 'CO2', lp: 0 }) },
      { name: 'Tyndall: the gases of the air', params: preset({ setup: 'tyndall', gas: 'N2', lp: 1.476 }) },
      { name: 'Tyndall: glass windows', params: preset({ setup: 'tyndall', gas: 'CO2', lp: 1.476, win: 'glass' }) },
      { name: 'Tyndall: a pinch of CFC-12', params: preset({ setup: 'tyndall', gas: 'CFC12', lp: -1, land2: 'gwp' }) },
      { name: 'Jars: air against CO₂, lids on', params: preset({ setup: 'jars' }) },
      { name: 'Jars: the same gas, lid on and lid off', params: preset({ setup: 'jars', gasB: 'air', lidB: false }) },
      { name: 'Jars through a thermal camera', params: preset({ setup: 'jars', irView: true, pace: 120 }) },
      { name: 'Wood’s test in sunlight: glass against rock salt', params: preset({ setup: 'jars', src2: 'sun', gasA: 'air', gasB: 'air', wallB: 'salt' }) },
      { name: 'Feedbacks: double the CO₂', params: preset({ setup: 'feedback', fco2: 560 }) },
      { name: 'No feedbacks at all', params: preset({ setup: 'feedback', fco2: 560, iceFb: false, wvFb: false, cloudFb: false }) },
      { name: 'The Sun at 88 %', params: preset({ setup: 'feedback', sun: 88, pace: 10 }) },
      { name: 'The Sun at 92 %, from a snowball', params: preset({ setup: 'feedback', start: 'snowball', sun: 92, pace: 10 }) },
      { name: 'The Sun at 92 %, from today', params: preset({ setup: 'feedback', sun: 92, pace: 10 }) },
      { name: 'No winds or currents', params: preset({ setup: 'feedback', transport: false }) },
      { name: '1850–2023, every cause', params: preset({ setup: 'causes' }) },
      { name: 'Only the Sun and volcanoes', params: preset({ setup: 'causes', fossil: false, cement: false, farming: false, clearing: false, haze: false, other: false }) },
      { name: 'Clean air: no haze', params: preset({ setup: 'causes', haze: false }) },
      { name: 'A low sensitivity, 1.5 °C', params: preset({ setup: 'causes', ecs: 1.5 }) },
      { name: 'Pinatubo, 1991', params: preset({ setup: 'timescales', kick: 'volcano', aod: 0.15 }) },
      { name: 'Tambora, 1815', dy: -22, params: preset({ setup: 'timescales', kick: 'volcano', aod: 0.45 }) },
      { name: 'A thousand billion tonnes of carbon at once', params: preset({ setup: 'timescales', kick: 'pulse', gtc: 1000 }) },
      { name: 'Ten a year for a century, then stop', params: preset({ setup: 'timescales', kick: 'steady', rate: 10, years: 100 }) },
      { name: 'The tilt cycle, with ice sheets and CO₂', params: preset({ setup: 'timescales', kick: 'orbit', orb: 1.5, slow: true }) }
    ],

    controls: [
      { group: 'Set-up', items: [
        { key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS } ] },
      { group: 'The Sun and the planet', when: is('budget'), items: [
        { key: 'S0', label: 'Sunlight at the Earth’s distance', min: 500, max: 2700, step: 1, unit: 'W/m²', restructure: R_ },
        { key: 'cloud', label: 'Cloud cover', min: 0, max: 100, step: 1, unit: '%', restructure: R_ },
        { key: 'ice', label: 'Ice and snow cover', min: 0, max: 100, step: 0.5, unit: '%', restructure: R_ },
        { key: 'land', type: 'select', label: 'The land is', restructure: R_, options: [{ value: 'today', label: 'as today' }, { value: 'forest', label: 'all forest' }, { value: 'crops', label: 'all farmland' }, { value: 'desert', label: 'all desert' }] } ] },
      { group: 'The air and the ocean', when: is('budget'), items: [
        { key: 'names', type: 'select', label: 'The picture names', display: true, options: [{ value: 'flows', label: 'the flows of energy' }, { value: 'parts', label: 'the five parts' }] },
        { key: 'air', type: 'select', label: 'Heat-trapping gases', restructure: R_, options: [{ value: 'today', label: 'in the air' }, { value: 'none', label: 'none at all' }] },
        { key: 'co2', label: 'CO₂', min: 100, max: 2000, step: 10, unit: 'ppm', restructure: R_, when: S => S.p.air !== 'none' },
        { key: 'wv', type: 'toggle', label: 'Water vapour follows the temperature', restructure: R_, when: S => S.p.air !== 'none' },
        { key: 'mix', label: 'Depth of the ocean’s mixed layer', min: 5, max: 500, step: 5, unit: 'm', restructure: R_ },
        PACE([{ value: 0.25, label: '3 months a second' }, { value: 1, label: 'a year a second' }, { value: 2, label: '2 years a second' }, { value: 5, label: '5 years a second' }]) ] },
      { group: 'Tyndall’s tube', when: is('tyndall'), items: [
        { key: 'gas', type: 'select', label: 'Gas in the tube', restructure: R_, options: GAS_KEYS.map(k => ({ value: k, label: GASES[k].f + ' · ' + GASES[k].name })) },
        { key: 'lp', label: 'Amount of gas (inches on the gauge)', min: -1, max: 1.476, step: 0.02, restructure: R_, fmt: v => Math.pow(10, v).toFixed(Math.pow(10, v) < 3 ? 2 : 1) + ' in' },
        { key: 'len', label: 'Tube length', min: 0.3, max: 2.4, step: 0.05, unit: 'm', restructure: R_ },
        { key: 'src', label: 'Cube temperature', min: 30, max: 250, step: 1, unit: '°C', restructure: R_ },
        { key: 'win', type: 'select', label: 'Windows', restructure: R_, options: [{ value: 'salt', label: 'rock salt' }, { value: 'glass', label: 'glass' }, { value: 'none', label: 'none (open ends)' }] },
        { key: 'land2', type: 'select', label: 'Second plot', display: true, options: [{ value: 'amount', label: 'every gas against amount' }, { value: 'gwp', label: 'warming per kilogram' }] } ] },
      { group: 'The light', when: is('jars'), items: [
        { key: 'src2', type: 'select', label: 'Light', restructure: R_, options: [{ value: 'lamp', label: 'a reflector lamp' }, { value: 'sun', label: 'full sunlight' }, { value: 'off', label: 'off' }] },
        { key: 'dist', label: 'Lamp above the cards', min: 0.3, max: 0.6, step: 0.01, unit: 'm', restructure: R_, when: S => S.p.src2 === 'lamp' },
        { key: 'watts', label: 'Lamp power', min: 40, max: 250, step: 5, unit: 'W', restructure: R_, when: S => S.p.src2 === 'lamp' } ] },
      { group: 'Jar A', when: is('jars'), items: [
        { key: 'gasA', type: 'select', label: 'Filled with', restructure: R_, options: [{ value: 'air', label: 'room air' }, { value: 'co2', label: 'CO₂' }, { value: 'humid', label: 'humid air' }] },
        { key: 'lidA', type: 'toggle', label: 'Lid on', restructure: R_ },
        { key: 'wallA', type: 'select', label: 'Made of', restructure: R_, options: [{ value: 'glass', label: 'glass' }, { value: 'salt', label: 'rock salt (Wood)' }] } ] },
      { group: 'Jar B', when: is('jars'), items: [
        { key: 'gasB', type: 'select', label: 'Filled with', restructure: R_, options: [{ value: 'air', label: 'room air' }, { value: 'co2', label: 'CO₂' }, { value: 'humid', label: 'humid air' }] },
        { key: 'lidB', type: 'toggle', label: 'Lid on', restructure: R_ },
        { key: 'wallB', type: 'select', label: 'Made of', restructure: R_, options: [{ value: 'glass', label: 'glass' }, { value: 'salt', label: 'rock salt (Wood)' }] },
        PACE([{ value: 10, label: '×10' }, { value: 30, label: '×30' }, { value: 120, label: '×120 (2 minutes a second)' }]) ] },
      { group: 'The push', when: is('feedback'), items: [
        { key: 'fco2', label: 'CO₂', min: 100, max: 2000, step: 10, unit: 'ppm', restructure: R_ },
        { key: 'sun', label: 'The Sun’s strength', min: 80, max: 130, step: 1, unit: '% of today', restructure: R_ },
        { key: 'start', type: 'select', label: 'Start from', restructure: R_, options: [{ value: 'today', label: 'today’s planet' }, { value: 'snowball', label: 'a snowball Earth' }] } ] },
      { group: 'The parts that respond', when: is('feedback'), items: [
        { key: 'iceFb', type: 'toggle', label: 'Ice melts and forms', restructure: R_ },
        { key: 'wvFb', type: 'toggle', label: 'Water vapour follows the warmth', restructure: R_ },
        { key: 'cloudFb', type: 'toggle', label: 'Clouds change', restructure: R_ },
        { key: 'transport', type: 'toggle', label: 'Winds and currents carry heat poleward', restructure: R_ },
        { key: 'tint', type: 'toggle', label: 'Colour the globe by temperature', display: true },
        PACE([{ value: 2, label: '2 years a second' }, { value: 5, label: '5 years a second' }, { value: 10, label: '10 years a second' }]) ] },
      { group: 'Human causes', when: is('causes'), items: [
        { key: 'fossil', type: 'toggle', label: 'Burning coal, oil and gas', restructure: R_ },
        { key: 'cement', type: 'toggle', label: 'Making cement', restructure: R_ },
        { key: 'farming', type: 'toggle', label: 'Farming: cattle, rice, fertiliser', restructure: R_ },
        { key: 'clearing', type: 'toggle', label: 'Clearing forests', restructure: R_ },
        { key: 'haze', type: 'toggle', label: 'Smoke and haze (aerosols)', restructure: R_ },
        { key: 'other', type: 'toggle', label: 'CFCs and ozone', restructure: R_ } ] },
      { group: 'Natural causes', when: is('causes'), items: [
        { key: 'sunF', type: 'toggle', label: 'The Sun’s changes', restructure: R_ },
        { key: 'volcano', type: 'toggle', label: 'Volcanic eruptions', restructure: R_ },
        { key: 'wobble', type: 'toggle', label: 'El Niño and La Niña', restructure: R_ },
        { key: 'seed', label: 'Another run of the weather', min: 1, max: 9, step: 1, restructure: R_, when: S => !!S.p.wobble } ] },
      { group: 'What scientists are unsure of', when: is('causes'), items: [
        { key: 'ecs', label: 'Warming for doubled CO₂', min: 1.5, max: 6, step: 0.1, unit: '°C', restructure: R_ },
        { key: 'aer', label: 'How much the haze cools (2019)', min: 0, max: 2, step: 0.05, unit: 'W/m²', restructure: R_, when: S => !!S.p.haze },
        { key: 'gamma', label: 'Heat taken into the deep ocean', min: 0.3, max: 1.5, step: 0.01, unit: 'W/m² per °C', restructure: R_ },
        PACE([{ value: 3, label: '3 years a second' }, { value: 6, label: '6 years a second' }, { value: 15, label: '15 years a second' }]) ] },
      { group: 'The push', when: is('timescales'), items: [
        { key: 'kick', type: 'select', label: 'What happens', restructure: R_, options: [{ value: 'volcano', label: 'a volcano erupts' }, { value: 'sun', label: 'the Sun’s 11-year cycle' }, { value: 'pulse', label: 'a pulse of CO₂' }, { value: 'steady', label: 'years of emissions, then none' }, { value: 'orbit', label: 'the sway of the Earth’s tilt' }] },
        { key: 'aod', label: 'How thick the veil of haze is', min: 0.01, max: 0.6, step: 0.01, restructure: R_, when: S => S.p.kick === 'volcano' },
        { key: 'tsi', label: 'The Sun’s swing, min to max', min: 0.2, max: 4, step: 0.1, unit: 'W/m²', restructure: R_, when: S => S.p.kick === 'sun' },
        { key: 'gtc', label: 'Carbon released', min: 10, max: 5000, step: 10, unit: 'billion t', restructure: R_, when: S => S.p.kick === 'pulse' },
        { key: 'rate', label: 'Carbon a year', min: 1, max: 20, step: 0.5, unit: 'billion t', restructure: R_, when: S => S.p.kick === 'steady' },
        { key: 'years', label: 'For', min: 10, max: 500, step: 10, unit: 'years', restructure: R_, when: S => S.p.kick === 'steady' },
        { key: 'orb', label: 'Change in sunlight absorbed', min: 0.2, max: 3, step: 0.1, unit: 'W/m²', restructure: R_, when: S => S.p.kick === 'orbit' },
        { key: 'slow', type: 'toggle', label: 'Ice sheets and CO₂ join in', restructure: R_, when: S => S.p.kick === 'orbit' },
        { key: 'ecsK', label: 'Warming for doubled CO₂', min: 1.5, max: 6, step: 0.1, unit: '°C', restructure: R_ } ] }
    ],

    setup, step, drawStage, onPointer, onDrag,
    plots: [
      { title: S => ({ budget: 'The surface finding its balance', tyndall: 'The cube’s radiation, and what the gas takes', jars: 'The two jars, minute by minute', feedback: 'Temperature from the equator to the pole', causes: 'The model against the thermometers', timescales: 'After the push, on a clock of powers of ten' })[S.p.setup],
        draw: (S, g) => asks().plot(S, g, () => plot1(S, g)) },
      { title: S => ({ budget: 'In and out against temperature: they cross at the balance', tyndall: S.p.land2 === 'gwp' ? 'How long each gas stays, and how much it warms' : 'Every gas, from a trace to a full tube', jars: 'What decides the jar’s warming', feedback: 'Turn the Sun down, then up: two climates for one Sun', causes: 'What caused the warming of 2010–2019', timescales: 'How long, and how big: changes in the record' })[S.p.setup],
        draw: (S, g) => asks().plot(S, g, () => plot2(S, g), true) }
    ],
    readouts: S => hush(S, readouts(S)), equation: S => held(S) ? 'predict first' : equation(S), eqNote: S => held(S) ? '' : EQ_NOTE(S),

    problems: [
      { source: 'CAST pattern · a model of energy balance', params: preset({ air: 'none' }),
        q: 'The Earth absorbs 241.6 W/m² of sunlight. Suppose its air held no heat-trapping gases, so its surface radiated straight to space as σT⁴ (σ = 5.67 × 10⁻⁸). At what temperature would it balance?',
        predict: { label: 'Surface temperature', unit: '°C', tol: 0.02 },
        measure: S => S.Teq - 273.15,
        working: 'σT⁴ = 241.6, so T = (241.6 ÷ 5.67×10⁻⁸)^¼ = 255.5 K, which is <b>−17.7 °C</b>. The real average is about 14 °C: the gases make the 32 °C difference.' },
      { source: 'CAST pattern · analysing data', params: preset({}),
        q: 'Clouds cover 67 % of the planet and reflect 0.36 of the light that falls on them; clear sky reflects 0.15. What share of sunlight does the whole planet reflect?',
        predict: { label: 'Planet’s albedo', unit: '', tol: 0.02 },
        measure: S => albedoOf(budgetOpts(S.p)).ap,
        working: '0.67 × 0.36 + 0.33 × 0.15 = 0.241 + 0.049 ≈ <b>0.29</b> — the value the CERES satellites measure.' },
      { source: 'NGSS MS-ESS2-6 pattern · parts of a system', params: preset({ land: 'desert' }),
        q: 'Land covers 27 % of this planet outside the ice. Desert sends back 0.35 of the light that falls on it, today’s land 0.20. By how much does the ground’s share of light sent back rise if all that land turns to desert?',
        predict: { label: 'Rise in the share', unit: '', tol: 0.05 },
        measure: S => albedoOf(budgetOpts(S.p)).as - albedoOf(Object.assign(budgetOpts(S.p), { land: 'today' })).as,
        working: '0.27 × (0.35 − 0.20) = <b>0.041</b>. More light goes back to space, so the planet cools a little: one part of the system has changed the whole.' },
      { source: 'Tyndall, 1861 · interpreting results', params: preset({ setup: 'tyndall', gas: 'N2O', lp: 0 }),
        q: 'At an inch of mercury Tyndall found carbonic acid (CO₂) stopped 972 times what air did, and nitrous oxide 1,860 times. How many times as much as CO₂ does nitrous oxide stop?',
        predict: { label: 'N₂O ÷ CO₂', unit: '', tol: 0.06 },
        measure: S => tube(tubeOpts(S.p)).frac / tube(Object.assign(tubeOpts(S.p), { gas: 'CO2' })).frac,
        working: '1,860 ÷ 972 ≈ <b>1.9</b>. The tube’s gases give 1.84: nitrous oxide has strong bands where the warm cube shines brightly.' },
      { source: 'Wood, 1909 · an investigation', params: preset({ setup: 'jars', src2: 'sun', gasA: 'air', gasB: 'air', wallB: 'salt' }),
        q: 'R. W. Wood left a blackened box with a glass lid in full sunlight (1000 W/m²) on a 20 °C day. About what temperature did the air in it reach? (Run jar A for 30 minutes.)',
        predict: { label: 'Air in the glass box', unit: '°C', tol: 0.04 },
        measure: S => jarRun(jarOpts(S.p), sideA(S.p), 1800).a - 273.15,
        working: 'Wood reported about <b>55 °C</b>. His rock-salt box — which lets heat radiation straight out — reached nearly the same: the box is hot because its air cannot rise away, not because the lid traps infrared.' },
      { source: 'CAST pattern · a feedback', params: preset({ setup: 'feedback', fco2: 560, iceFb: false, wvFb: false, cloudFb: false }),
        q: 'Doubling CO₂ adds 3.71 W/m². With no feedbacks, each kelvin of warming sends 3.22 W/m² more to space. How much does the planet warm?',
        predict: { label: 'Warming', unit: '°C', tol: 0.03 },
        measure: S => fbLedger(S),
        working: '3.71 ÷ 3.22 = <b>1.15 °C</b>. Switch the feedbacks back on and it is nearly 3 °C: they more than double it.' },
      { source: 'CAST pattern · evaluating a claim', params: preset({ setup: 'causes' }),
        q: 'The IPCC (2021) assessed human-caused warming in 2010–2019 at 1.07 °C above 1850–1900. Run every cause and add up the human bars. What does the model give?',
        predict: { label: 'Human-caused warming', unit: '°C', tol: 0.05 },
        measure: S => ['co2Fossil', 'co2Cement', 'co2Land', 'ch4', 'n2o', 'other', 'aerosol', 'albedo'].reduce((s, k) => s + meanYears(S.run.rows, S.run.per[k], 2010, 2019), 0),
        working: 'CO₂ about 1.0, methane 0.23, nitrous oxide 0.09, CFCs and ozone 0.44, haze −0.59, brighter land −0.08: together <b>1.07 °C</b>. The Sun and volcanoes add about 0.05.' },
      { source: 'CAST pattern · comparing timescales', params: preset({ setup: 'timescales', kick: 'pulse', gtc: 1000 }),
        q: 'The impulse response says 21.7 % of a pulse of CO₂ stays for many thousands of years, and the rest is taken up over 173, 18.5 and 1.2 years. What share is still in the air after 1,000 years?',
        predict: { label: 'Still in the air', unit: '%', tol: 0.03 },
        measure: () => irf(1000) * 100,
        working: '21.7 % + 25.9 % × e^(−1000/173) ≈ 21.7 + 0.08 = <b>21.8 %</b>. A fifth of today’s CO₂ will still be warming the planet in the year 3000.' }
    ],

    walkthrough: [
      { title: 'Balance the books', ask: 'The planet is in balance. If more sunlight arrived, what would have to happen for it to balance again?', reveal: '<b>It warms until it sends the extra away.</b> Watch: a warmer surface gives off more heat. On the second graph the balance is where the two curves cross.', params: preset({ S0: 1500, pace: 2 }) },
      { title: 'Five parts, one system', ask: 'Air, water, ice, land and living things make up the climate system. Clouds are part of the air. Which part sends the most sunlight back to space today?', reveal: '<b>The clouds: about 82 of the 99 W/m².</b> They cover two thirds of the Earth. Ice sends back more of the light that falls on it, but there is little ice. Now slide the clouds to 0 % and see how warm it gets.', params: preset({ names: 'parts' }) },
      { title: 'Forest or desert?', ask: 'Living things change the climate too. If every forest and field became desert, would the Earth get warmer or cooler from that alone?', reveal: '<b>A little cooler.</b> Pale sand sends back about 35 % of the light, a dark forest 13 %. Now choose “all forest” and compare. This lab leaves out the water that forests give to the air and the carbon they hold.', params: preset({ land: 'desert', names: 'parts' }) },
      { title: 'Take the gases away', ask: 'With no heat-trapping gases, would the Earth be warmer or colder, and by how much?', reveal: '<b>Colder: it falls to about −18 °C.</b> The gases do not add energy. They slow its escape, so the surface must be warmer to send as much out.', params: preset({ air: 'none' }) },
      { title: 'Which gases?', ask: 'The air is 78 % nitrogen and 21 % oxygen. Do they stop heat rays?', reveal: '<b>No.</b> Tyndall found them as clear as an empty tube. Now put CO₂ in. Gases with three or more atoms in each molecule do the work.', params: preset({ setup: 'tyndall', gas: 'N2', lp: 1.476 }) },
      { title: 'What the jar shows', ask: 'Two closed jars, one of air and one of CO₂, under a lamp. After an hour the CO₂ jar is about 1 °C warmer. Does that prove how the greenhouse effect works?', reveal: '<b>Not on its own.</b> Now take the lid off one jar: that matters far more than the gas. Most of a jar’s warming comes from stopping warm air from rising away.', params: preset({ setup: 'jars' }) },
      { title: 'A feedback', ask: 'Ice sends sunlight back. If the planet warms and ice melts, what happens next?', reveal: '<b>The darker sea and land soak up more sunlight, and the planet warms more: a feedback.</b> Water vapour does the same. Now switch all three off: doubled CO₂ then warms it by only 1.15 °C, not nearly 3.', params: preset({ setup: 'feedback', fco2: 560 }) },
      { title: 'A tipping point', ask: 'This planet froze over when the Sun was dimmed. The Sun is now back up to 92 %. Will the planet thaw?', reveal: '<b>No.</b> The white planet sends so much light back that it stays frozen until the Sun is at about 95 %. Now start it from “today” at the same 92 %: cold, but with open sea and land around the equator. The history decides.', params: preset({ setup: 'feedback', start: 'snowball', sun: 92, pace: 10 }) },
      { title: 'Is it the Sun?', ask: 'Every human cause is switched off. Will the Sun and volcanoes alone explain the warming since 1950?', reveal: '<b>No.</b> The model stays near zero while the thermometers rise by about a degree. The Sun’s output has been flat or slightly falling since the 1980s.', params: preset({ setup: 'causes', fossil: false, cement: false, farming: false, clearing: false, haze: false, other: false }) },
      { title: 'How long it lasts', ask: 'People release a thousand billion tonnes of carbon at once. After a thousand years, will the warming be gone?', reveal: '<b>No. More than half of it is still there.</b> Now choose the volcano: its veil falls out in about two years, and the sea warms back within about twenty. CO₂ stays: a fifth of it for thousands of years.', params: preset({ setup: 'timescales', kick: 'pulse', gtc: 1000 }) }
    ],

    quiz: [
      { q: 'Without heat-trapping gases, the Earth’s average temperature would be about', options: ['−18 °C', '0 °C', '14 °C', '33 °C'], answer: 0, why: 'σT⁴ = 240 W/m² gives 255 K. The gases raise it by about 33 °C to today’s 14–15 °C.' },
      { q: 'Which gas in Tyndall’s tube stops almost no radiant heat?', options: ['nitrogen', 'carbon dioxide', 'water vapour', 'methane'], answer: 0, why: 'N₂ has two identical atoms and no infrared bands. Try it in the tube: the galvanometer barely moves.' },
      { q: 'A closed jar of air under a lamp warms more than an open one mainly because', options: ['its warm air cannot rise away', 'the lid traps infrared light', 'air is a greenhouse gas', 'the lamp is closer'], answer: 0, why: 'Convection carries heat out of the open mouth. Wood’s rock-salt box showed the same thing in 1909.' },
      { q: 'Melting sea ice warms the Arctic further because', options: ['open water absorbs more sunlight than ice', 'ice gives out heat as it melts', 'melting adds CO₂', 'water vapour freezes'], answer: 0, why: 'Bare ice sends back about 65 % of sunlight, the ocean 6 %. That is a feedback: the change speeds itself up.' },
      { q: 'Since about 1980 the Sun’s output has', options: ['stayed flat or fallen slightly while temperatures rose', 'risen enough to explain the warming', 'doubled', 'fallen by half'], answer: 0, why: 'Satellites have measured it since 1978. Switch off the human causes in the lab: the Sun alone gives almost no warming.' },
      { q: 'A large eruption cools the world for about', options: ['a few years', 'a century', 'a thousand years', 'a week'], answer: 0, why: 'The droplets fall out of the air in about two years, and most of the cooling is gone a few years later. CO₂ stays for centuries.' }
    ],

    notes: '<p><b>The energy balance.</b> The Earth receives about 340 W/m² of sunlight averaged over its surface, reflects about 30 % of it (clouds most of all), and absorbs about 240. It must radiate the same 240 W/m² back to space as heat. If it radiated straight from the surface it would be at −18 °C; the air’s heat-trapping gases (water vapour, CO₂, methane, nitrous oxide) absorb heat radiation and send part of it back down, so the surface is warmer, about 15 °C. This is the <b>greenhouse effect</b>; it is natural and life depends on it.</p>' +
      '<p><b>The parts of the climate system</b> — atmosphere, hydrosphere, cryosphere (ice), biosphere and geosphere — each reflect, absorb, store or move energy, and each changes the others.</p>' +
      '<p><b>Feedbacks.</b> Warming melts ice (less reflection) and puts more water vapour in the air (more trapping): both add to the warming. Doubling CO₂ alone would warm about 1.2 °C; with feedbacks about 3 °C (IPCC best estimate).</p>' +
      '<p><b>Causes.</b> Since 1850 burning fossil fuels, making cement and clearing forests have raised CO₂ from 280 to over 420 ppm; farming has raised methane and nitrous oxide. Smoke and haze cool, hiding part of the warming. The Sun and volcanoes cause wiggles of a tenth of a degree or so, not the rise.</p>' +
      '<div class="pyq"><em>Misconception to catch</em> “The greenhouse effect is the hole in the ozone layer” — they are different problems: the ozone hole lets in ultraviolet; greenhouse gases slow the escape of heat. And “a jar under a lamp proves it” — it mostly shows stopped convection.</div>'
  });

  L.models = L.models || {};
  L.models['g6f-energy-balance'] = { albedoOf, epsOf, fluxes, budgetEq, budgetStep, heatCap, EG0: () => EG0, BUD, GASES, tube, thermopile, gwpOf, spectrum, gasEps, jarStart, jarStep, jarRun, jarRates, lampI, JAR,
    EBM, EBX, ebmStep, ebmBase, ebmEq, meanOf, iceEdge, hysteresis, ecsOf, historyOf, causesRun, twoLayer, meanYears, irf, aodAt, tsiAt, solarERF, fCO2, fCH4, fN2O, F2X, HADCRUT, VOLCANOES, kickRun, kickAt, kickForcing, EVENTS, PARTS, ASK };
})(window.InsightLab);
