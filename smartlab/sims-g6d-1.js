/* ============================================================
   GRADE 6 · UNIT D · WATER, ATMOSPHERE AND WEATHER
   6D-1  The Water Cycle Machine
   (D1.1 Earth's water reservoirs; D1.2 Evaporation and condensation;
    D1.3 Precipitation, runoff and infiltration; D1.4 Transpiration;
    D1.5 Two drivers: solar energy and gravity; D1.6 Residence time and
    the water cycle as a system)

   Six set-ups, each a real experiment on one part of the cycle:
     reservoirs — all of Earth's water, to scale, in a one-litre bottle
                  (Gleick 1996), carried along a row of glassware and poured
                  out store by store; beside it a drained Earth and all its
                  water in one ball.
     evaporate  — a sealed glass tank: a warm dish of salt water, an ice-cold
                  lid. The dish's temperature comes from its energy balance;
                  vapour leaves as the vapour difference drives it (Chilton–
                  Colburn, Buck saturation); cloud, drops, a drip of fresh water.
     rain       — one storm on two trays of soil. Green–Ampt infiltration on
                  Rawls' soils, ponding, runoff by Manning's law, and drainage
                  once the wet front reaches the floor.
     transpire  — two shoots in potometers, one plain and one treated. Stomata
                  open with light and close in dry air (Jarvis); the leaf's own
                  energy balance sets its warmth; two bubbles race.
     drivers    — the planet's water as a box model on Trenberth's (2007)
                  fluxes. Turn the Sun down, then gravity.
     residence  — dye in a real lake: it leaves only by the river out. Mono
                  Lake has none, so its salt piles up.
   Registration and every model load without a page (the tests run them in a
   bare VM); only the drawing uses window.GL3, A3 (a3-g6d.js), EARTH and KITMS.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
  const kit = () => window.KITMS;

  /* ============================================================
     WATER AND VAPOUR — the physics every bench shares
     ============================================================ */
  const RV = 461.5;                                             // J/(kg·K), the gas constant of water vapour
  const es = Tc => 611.21 * Math.exp((18.678 - Tc / 234.5) * (Tc / (257.14 + Tc)));   // Pa, Buck (1996), over water
  const rhoSat = Tc => es(Tc) / (RV * (Tc + 273.15)) * 1000;      // g/m³
  const latent = Tc => 2.501e6 - 2361 * Tc;                     // J/kg
  function dewOf(e) {                                           // the temperature at which e is the saturation pressure
    if (e <= 1) return -60;
    let lo = -60, hi = 110;
    for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; if (es(m) > e) hi = m; else lo = m; }
    return (lo + hi) / 2;
  }
  const dewOfRho = (rho, Tc) => dewOf(rho / 1000 * RV * (Tc + 273.15));   // from vapour density at air temperature Tc
  const aw = Sg => clamp(1 - 0.00054 * Sg - 0.0000017 * Sg * Sg, 0.70, 1);  // water activity of salt water (g of salt per kg)

  /* ============================================================
     RESERVOIRS — Gleick (1996), the inventory the USGS publishes
     ============================================================ */
  const RES = [                                                 // km³
    { k: 'ocean', name: 'Oceans, seas and bays', v: 1338000000, salt: true },
    { k: 'ice', name: 'Ice caps, glaciers, permanent snow', v: 24064000 },
    { k: 'gwSalt', name: 'Groundwater, saline', v: 12870000, salt: true },
    { k: 'gwFresh', name: 'Groundwater, fresh', v: 10530000 },
    { k: 'permafrost', name: 'Ground ice and permafrost', v: 300000 },
    { k: 'lakeFresh', name: 'Lakes, fresh', v: 91000 },
    { k: 'lakeSalt', name: 'Lakes, saline', v: 85400, salt: true },
    { k: 'soil', name: 'Soil moisture', v: 16500 },
    { k: 'air', name: 'Atmosphere', v: 12900 },
    { k: 'swamp', name: 'Swamp water', v: 11470 },
    { k: 'river', name: 'Rivers', v: 2120 },
    { k: 'life', name: 'Biological water', v: 1120 }
  ];
  const RESK = {}; RES.forEach(r => { RESK[r.k] = r; });
  const TOTAL = RES.reduce((s, r) => s + r.v, 0);              // 1,385,984,610 km³
  const FRESH = RES.filter(r => !r.salt).reduce((s, r) => s + r.v, 0);
  const OCEAN_AREA = 361.3e6;                                   // km²
  const DROP = 0.05;                                            // mL in one drop from a dropper
  const SLE = { antarctica: 57.9, greenland: 7.42, glaciers: 0.32 };          // m (Fretwell 2013, Morlighem 2017, Farinotti 2019)
  const SLE_ALL = SLE.antarctica + SLE.greenland + SLE.glaciers;
  /* the residence time of each store, volume ÷ the flux through it (thousand km³ a year; Trenberth et al. 2007,
     Döll & Fiedler 2008 for recharge, Shiklomanov for the rest) */
  const THROUGH = { ocean: 413, ice: 2.5, gwSalt: 0.8, gwFresh: 12.7, permafrost: 0.03, lakeFresh: 6.5, lakeSalt: 1.0, soil: 113, air: 486, swamp: 2.3, river: 40, life: 44.5 };
  const residence = k => RESK[k].v / (THROUGH[k] * 1000);     // years
  function bottle(p) {
    /* the litres of the bottle hold all of Earth's water, or (fresh view) all of its fresh water; melting a share of
       the ice moves it into the ocean */
    const melt = clamp((p.melt || 0) / 100, 0, 1), L0 = p.bottleL || 1;
    const v = {}; RES.forEach(r => { v[r.k] = r.v; });
    const moved = v.ice * melt; v.ice -= moved; v.ocean += moved;
    const base = p.view === 'fresh' ? RES.filter(r => !r.salt).reduce((s, r) => s + v[r.k], 0) : TOTAL;
    const mL = {}; RES.forEach(r => { mL[r.k] = (p.view === 'fresh' && r.salt) ? 0 : v[r.k] / base * L0 * 1000; });
    const rise = melt * SLE_ALL;                                 // m: what the land ice would add to the sea (its sea-level equivalent; the ice
                                                                 // already below sea level, and the ocean's spreading, are in the published figure)
    return { mL, km3: v, base, rise, freshPct: FRESH / TOTAL * 100, surfacePct: (v.lakeFresh + v.river + v.swamp) / FRESH * 100 };
  }

  /* ============================================================
     EVAPORATION — a sealed chamber, 60 × 30 × 40 cm
     ============================================================ */
  const CH = { V: 0.072, Alid: 0.18, Awall: 0.84, Cdish: 300 * 4.186 + 160, Gside: 0.45, film: 15, sigma: 5.67e-8, vent: 0.004, settle: 90 };
  const hcOf = u => 4 + 4.2 * u;                                // W/(m²·K): still air to a small fan
  const hmOf = u => hcOf(u) / (1.2 * 1005 * Math.pow(0.85, 2 / 3));   // m/s, Chilton–Colburn: mass moves as heat does
  function chamberStart(p) {
    const Aw = Math.PI * Math.pow(p.dish / 200, 2);
    const C = { t: 0, Tw: p.room, mv: p.roomRH / 100 * rhoSat(p.room) * CH.V, fog: 0, film: 0, wall: 0, drip: 0, out: 0, dishM: 300, salt: 300 * p.salt / 1000, evap: 0, Aw, E: 0, C: 0, P: 0, hist: [] };
    /* the dish was warmed on the hot plate before the chamber was closed: it starts at the temperature where the
       plate's power just balances what it loses (found by bisection on its energy balance) */
    if (p.power > 0) {
      let lo = p.room - 5, hi = 100;
      for (let k = 0; k < 40; k++) { C.Tw = (lo + hi) / 2; if (dishNet(C, p) > 0) lo = C.Tw; else hi = C.Tw; }
    }
    // everything the readouts and the stage read is defined before the first step (a paused lab draws from here)
    const R = chamberRates(C, p); C.Ta = R.Ta; C.Tl = R.Tl; C.rv = C.mv / CH.V; C.E = R.E; C.C = R.Cl;
    return C;
  }
  function dishNet(C, p) {
    const R = chamberRates(C, p), Tk = C.Tw + 273.15, Tak = R.Ta + 273.15;
    return p.power - (latent(C.Tw) * R.E / 1000 + R.hc * C.Aw * (C.Tw - R.Ta) + 0.95 * CH.sigma * C.Aw * (Tk ** 4 - Tak ** 4) + CH.Gside * (C.Tw - p.room));
  }
  function chamberRates(C, p) {
    const u = p.fan, hc = hcOf(u), hm = hmOf(u), lid = p.lid !== 'open';
    const Tl = p.lid === 'ice' ? p.lidT : p.room;
    const Gw = hc * C.Aw, Gl = lid ? hc * CH.Alid : 0, Gr = 3 * CH.Awall + (lid ? 0 : 6);
    const Ta = (Gw * C.Tw + Gl * Tl + Gr * p.room) / (Gw + Gl + Gr);
    const rv = C.mv / CH.V, S = C.salt / Math.max(1, C.dishM) * 1000;
    const E = C.dishM > 1 ? hm * C.Aw * (aw(S) * rhoSat(C.Tw) - rv) : 0;              // g/s from the dish
    let Cl = lid ? hm * CH.Alid * (rv - rhoSat(Tl)) : 0;                              // g/s onto the lid
    if (Cl < 0 && C.film <= 0) Cl = 0;
    let Cw = hm * CH.Awall * 0.5 * (rv - rhoSat(p.room));                              // the glass walls mist
    if (Cw < 0 && C.wall <= 0) Cw = 0;
    const vent = lid ? 0 : CH.vent * (rv - p.roomRH / 100 * rhoSat(p.room));          // open: the room carries vapour away
    return { Ta, Tl, rv, S, E, Cl, Cw, vent, hc };
  }
  function chamberStep(C, p, dt) {
    const n = Math.max(1, Math.ceil(dt / 0.5)), h = dt / n;
    for (let k = 0; k < n; k++) {
      const R = chamberRates(C, p);
      // the dish's energy: the hot plate in; evaporation, convection, radiation and the glass sides out
      const Tk = C.Tw + 273.15, Tak = R.Ta + 273.15;
      const out = latent(C.Tw) * R.E / 1000 + R.hc * C.Aw * (C.Tw - R.Ta) + 0.95 * CH.sigma * C.Aw * (Tk ** 4 - Tak ** 4) + CH.Gside * (C.Tw - p.room);
      let net = p.power - out, boil = 0;
      C.Tw += net * h / (C.Cdish = CH.Cdish * Math.max(0.15, C.dishM / 300));
      if (C.Tw > 100) { boil = (C.Tw - 100) * C.Cdish / latent(100) * 1000; C.Tw = 100; }  // g boiled off in this step
      const evap = Math.min(C.dishM, R.E * h + boil);
      const Cl = Math.max(-C.film / h, R.Cl), Cw = Math.max(-C.wall / h, R.Cw);      // a dry pane has nothing to give back
      C.dishM = Math.max(0, C.dishM - evap); C.evap += evap;
      C.mv += evap - Cl * h - Cw * h - R.vent * h; C.out += R.vent * h;
      C.film = Math.max(0, C.film + Cl * h); C.wall = Math.max(0, C.wall + Cw * h);
      // drops on the lid run down its slope into the funnel once the film is thicker than glass can hold
      const hold = CH.film * CH.Alid;
      if (C.film > hold) { C.drip += C.film - hold; C.film = hold; }
      // a cloud: vapour beyond saturation at the air's temperature condenses on dust into drops of liquid
      if (p.lid !== 'open') {
        const Tm = (R.Ta + R.Tl) / 2, over = (C.mv / CH.V + rhoSat(R.Tl)) / 2 - rhoSat(Tm);
        if (over > 0) { const mist = Math.min(C.mv, 8 * hmOf(p.fan) * CH.Alid * over * h); C.mv -= mist; C.fog += mist; }
      }
      const sat = rhoSat(R.Ta) * CH.V;
      if (C.mv > sat) { C.fog += C.mv - sat; C.mv = sat; }
      else if (C.fog > 0) { const back = Math.min(C.fog, (sat - C.mv) * h / 60, C.fog * h / 60); C.fog -= back; C.mv += back; }   // a drop needs time to dry up again
      const fall = Math.min(C.fog, C.fog * h * (1 + 4 * p.fan) / CH.settle);   // drops settle; a fan throws them at the glass much sooner
      C.fog -= fall; { const up = p.lid === 'open' ? 0 : CH.Alid / (CH.Alid + CH.Awall) * clamp((R.Ta - R.Tl) / 5, 0, 1);   // the colder the lid, the faster the air sinks from it and is renewed
        C.film += fall * up; C.wall += fall * (1 - up); }
      C.t += h; C.E = R.E; C.C = R.Cl; C.Ta = R.Ta; C.Tl = R.Tl; C.rv = C.mv / CH.V;
    }
    return C;
  }
  /* every gram: what left the dish = vapour now − vapour at the start + cloud + film + walls + cylinder (+ out of an open top) */
  const chamberWater = C => C.dishM + C.mv + C.fog + C.film + C.wall + C.drip + C.out;
  function chamberRun(p, secs) { const C = chamberStart(p); chamberStep(C, p, secs); return C; }
  const rhOf = C => 100 * C.rv / rhoSat(C.Ta);

  /* ============================================================
     RAIN — Green–Ampt infiltration on Rawls, Brakensiek & Miller (1983)
     Ks mm/h · ψ wetting-front suction mm · θe effective porosity
     ============================================================ */
  const SOILS = {
    sand: { name: 'Sand', Ks: 117.8, psi: 49.5, te: 0.417, col: '#D9C08A' },
    sandyLoam: { name: 'Sandy loam', Ks: 10.9, psi: 110.1, te: 0.412, col: '#B08A5A' },
    loam: { name: 'Loam', Ks: 3.4, psi: 88.9, te: 0.434, col: '#8A6440' },
    siltLoam: { name: 'Silt loam', Ks: 6.5, psi: 166.8, te: 0.486, col: '#9A7A58' },
    siltyClay: { name: 'Silty clay', Ks: 0.5, psi: 292.2, te: 0.423, col: '#7A6A60' },
    clay: { name: 'Clay', Ks: 0.3, psi: 316.3, te: 0.385, col: '#6E5648' },
    paved: { name: 'Pavement', Ks: 0, psi: 0, te: 0, col: '#6A6C70' }
  };
  const COVER = { bare: { name: 'bare soil', inter: 0, n: 0.02, mac: 1 }, grass: { name: 'grass', inter: 1.5, n: 0.24, mac: 2 }, mulch: { name: 'straw mulch', inter: 3, n: 0.12, mac: 1.4 } };
  const TRAY = { L: 0.5, W: 0.2, depth: 0.16 };                 // m: one soil tray under the nozzles (0.1 m²: 1 mm of water = 100 mL)
  /* Marshall–Palmer: median drop diameter for a rain rate; Atlas et al. (1973): terminal speed of a drop */
  const dropD0 = R => R > 0 ? 3.67 / (4.1 * Math.pow(R, -0.21)) : 0;      // mm
  const dropV = D => Math.max(0, 9.65 - 10.3 * Math.exp(-0.6 * D));      // m/s
  const ROUGH = 8;                                              // mm: a raked seed bed
  /* the two trays share the storm and the slope; each has its own soil, cover and wetness */
  const trayP = (p, b) => b ? Object.assign({}, p, { soil: p.soilB, cover: p.coverB, wet: p.wetB }) : p;
  function soilOf(p) {
    const s = SOILS[p.soil], cv = p.soil === 'paved' ? COVER.bare : COVER[p.cover];
    const S = Math.tan(p.slope * Math.PI / 180) * 100, RR = p.soil === 'paved' ? 1 : p.rough == null ? ROUGH : p.rough;
    const Sd = Math.max(0, 0.243 * RR + 0.010 * RR * RR - 0.012 * RR * S);   // mm held in hollows (Kamphorst et al. 2000)
    return { Ks: s.Ks * cv.mac, psi: s.psi, dth: s.te * (1 - p.wet / 100), te: s.te, n: cv.n, inter: p.soil === 'paved' ? 0 : cv.inter, Sd };
  }
  function trayStart(p) { const s = soilOf(p); return { t: 0, F: 0, h: 0, I: 0, rain: 0, run: 0, f: 0, q: 0, cap: s.Ks > 0 ? 1e9 : 0, ponded: null, can: 0, deep: 0, hist: [] }; }
  function trayStep(T, p, dt) {                                  // dt in seconds of the storm
    const s = soilOf(p), slope = Math.max(0.005, Math.tan(p.slope * Math.PI / 180)), room = s.dth * TRAY.depth * 1000;   // mm the dry pores can take before the wet front reaches the tray's floor
    const n = Math.max(1, Math.ceil(dt / 2)), h = dt / n;
    for (let k = 0; k < n; k++) {
      const raining = T.t < p.dur * 60, i = raining ? p.rate : 0;     // mm/h
      let inflow = i;                                            // the canopy fills first
      if (inflow > 0 && T.I < s.inter) { const take = Math.min(s.inter - T.I, inflow * h / 3600); T.I += take; inflow -= take * 3600 / h; }
      const cap = s.Ks > 0 ? (T.F >= room ? s.Ks : T.F > 1e-6 ? s.Ks * (1 + s.psi * s.dth / T.F) : 1e9) : 0;     // mm/h, Green–Ampt
      const supply = inflow + T.h * 3600 / h;                    // everything that could soak in this step
      const f = Math.min(cap, supply);
      T.F += f * h / 3600;
      if (T.F > room) { T.deep += T.F - room; T.F = room; }       // a wet column passes the rest on: it drains out below, as rain does to the groundwater
      T.h = Math.max(0, T.h + (inflow - f) * h / 3600);
      if (T.h > 0.05 && T.ponded == null) T.ponded = T.t;
      // the ponded sheet drains off the lip once the hollows are full: Manning's law, per metre of width, over the tray's length
      const hm = Math.max(0, T.h - s.Sd) / 1000, q = hm > 0 ? (1 / s.n) * Math.pow(hm, 5 / 3) * Math.sqrt(slope) : 0;   // m²/s
      const out = Math.min(Math.max(0, T.h - s.Sd), q / TRAY.L * 1000 * h);   // mm off the tray
      T.h -= out; T.run += out; T.q = q / TRAY.L * 1000 * 3600; T.f = f; T.cap = cap;
      T.rain += i * h / 3600; T.t += h;
    }
    return T;
  }
  function trayRun(p, mins) { const T = trayStart(p); trayStep(T, p, mins * 60); return T; }
  function ponding(p, i) {                                       // Green–Ampt under steady rain i (mm/h): when the surface ponds
    const s = soilOf(p);
    if (s.Ks <= 0) return { tp: 0, Fp: 0 };
    if (i <= s.Ks) return { tp: Infinity, Fp: Infinity };
    const Fp = s.Ks * s.psi * s.dth / (i - s.Ks);
    return { Fp, tp: Fp / i * 60 };                              // mm, minutes
  }
  const frontOf = (T, p) => { const s = soilOf(p); return s.dth > 0 ? Math.min(TRAY.depth * 1000, T.F / s.dth) : 0; };    // mm, how deep the wet soil reaches
  const trayWater = T => T.I + T.F + T.deep + T.h + T.run;        // mm: all of it must add up to the rain

  /* ============================================================
     TRANSPIRATION — a shoot in a potometer
     stomata per mm², upper/lower surface (Weiss, as tabulated in school texts); gmax mol/m²/s for water vapour
     ============================================================ */
  const PLANTS = {
    sunflower: { name: 'Sunflower', up: 85, low: 156, gmax: 0.80, w: 0.10 },
    bean: { name: 'Bean', up: 40, low: 281, gmax: 0.55, w: 0.07 },
    oak: { name: 'Oak', up: 0, low: 450, gmax: 0.30, w: 0.06 },
    maize: { name: 'Maize', up: 52, low: 68, gmax: 0.35, w: 0.06 }
  };
  const PAIR = 101325;
  /* an LED grow panel, 50 cm long, hung lampD cm above the leaves: 1,800 µmol of light /m²/s against the panel, fading as it is raised */
  const lightOf = p => p.lamp ? 1800 / (1 + Math.pow(p.lampD / 25, 2)) : 0;
  function leafOf(p, rhAir) {
    const P = PLANTS[p.plant], up = P.up / (P.up + P.low);
    const cover = { none: [1, 1], upper: [0, 1], lower: [1, 0], both: [0, 0] }[p.vas];
    const share = up * cover[0] + (1 - up) * cover[1];
    const I = lightOf(p), fl = Math.min(1, I / (I + 200) * 1.2);
    const ea = (rhAir == null ? p.rh : rhAir) / 100 * es(p.airT);
    const gb = 0.147 * Math.sqrt(Math.max(0.15, p.wind) / P.w) * 2;   // mol/m²/s, both sides (Campbell & Norman)
    const Rabs = 0.85 * I / 4.6;                               // W/m² of light absorbed (4.6 µmol to the joule); in the dark, none
    let Tl = p.airT, gs = 0, E = 0;
    for (let k = 0; k < 30; k++) {
      const D = Math.max(0, es(Tl) - ea) / 1000;                 // kPa at the leaf
      gs = P.gmax * Math.max(0.03, share * fl / (1 + D / 1.6)) + P.gmax * 0.02;   // Jarvis: light opens, dry air closes; a little through the cuticle
      const g = gs * gb / (gs + gb);
      E = g * Math.max(0, es(Tl) - ea) / PAIR;                   // mol/m²/s
      const gH = gb * 0.92;                                      // the boundary layer for heat
      const Tn = p.airT + (Rabs - latent(Tl) * E * 0.018015) / (29.3 * gH + 4 * 0.97 * 5.67e-8 * Math.pow(p.airT + 273.15, 3) * 2);
      Tl = Tl + (Tn - Tl) * 0.5;
    }
    const open = (gs - P.gmax * 0.02) / P.gmax;
    return { E, gs, gb, Tl, open: clamp(open, 0, 1), vpd: Math.max(0, es(Tl) - ea) / 1000, share };
  }
  const CAP = { len: 0.20 };                                    // m of capillary on each side of the scale
  const BAG = { V: 0.003, leak: 900 };                          // a 3 L polythene bag; its air changes with the room's in 15 minutes
  /* shoot A is left plain; shoot B, of the same plant and leaf area, under the same lamp and fan, has the treatment */
  const shootP = (p, b) => b ? p : Object.assign({}, p, { vas: 'none', bag: false });
  function potStart(p) { return { t: 0, x: 0, rh: p.rh, up: 0, cond: 0, Q: 0, L: leafOf(p) }; }
  function potStep(Pt, p, dt) {
    const n = Math.max(1, Math.ceil(dt / 2)), h = dt / n, area = p.area / 1e4, A = Math.PI * Math.pow(p.bore / 1000, 2), full = rhoSat(p.airT);
    for (let k = 0; k < n; k++) {
      const Lf = leafOf(p, p.bag ? Pt.rh : null), Q = Lf.E * area * 18.015e-6;   // m³/s of water (1 g = 1 mL)
      Pt.x += Q / A * h; Pt.up += Q * 1e6 * h;
      if (p.bag) {                                              // the air inside dampens; past full, the rest mists the polythene
        let rho = Pt.rh / 100 * full + Q * 1e6 / BAG.V * h - (Pt.rh - p.rh) / 100 * full * h / BAG.leak;
        if (rho > full) { Pt.cond += (rho - full) * BAG.V; rho = full; }
        Pt.rh = rho / full * 100;
      }
      Pt.t += h; Pt.Q = Q; Pt.L = Lf;
    }
    return Pt;
  }
  const bubbleSpeed = p => leafOf(p).E * p.area / 1e4 * 18.015e-6 / (Math.PI * Math.pow(p.bore / 1000, 2)) * 60000;   // mm/min
  /* the race: both bubbles run until the first has crossed the scale, or 30 minutes */
  function raceRun(p) { const a = potStart(shootP(p, false)), b = potStart(shootP(p, true)); while (a.t < 1800 && a.x < CAP.len && b.x < CAP.len) { potStep(a, shootP(p, false), 10); potStep(b, shootP(p, true), 10); } return { a, b }; }

  /* ============================================================
     DRIVERS — the world's water as boxes (thousand km³; fluxes thousand km³ a year, Trenberth et al. 2007)
     ============================================================ */
  const W0 = { ocean: 1338000, air: 12.9, soil: 16.5, surf: 104.6, gw: 10530, ice: 24064 };
  const FL0 = { Eo: 413, ETbare: 28.5, ETplant: 44.5, Pland: 113 / 486, snow: 2.5 / 486, run: 24.8, viaLakes: 8.7, rech: 12.7, ice: 2.5 };
  const FULL = 2;                                              // the air would be saturated from sea to sky at about twice the vapour it holds now
  const TAU_AIR = W0.air / 486;                                 // years: 9.7 days
  function worldStart() { return Object.assign({ t: 0, cumE: 0, cumP: 0 }, W0); }
  function worldRates(W, o) {
    const sun = o.sun, g = o.grav, pl = o.plants;
    const wet = Math.pow(clamp(W.soil / W0.soil, 0, 3), 0.7);   // a drier soil gives up its water less readily
    const dry = Math.max(0, (FULL - W.air / W0.air) / (FULL - 1));   // the damper the air already is, the slower water leaves for it
    const Eo = FL0.Eo * sun * dry, ET = (FL0.ETbare + FL0.ETplant * pl) * sun * wet * dry;
    const P = g > 0 ? W.air * Math.sqrt(g) / TAU_AIR : 0;        // drops fall at a speed that grows as √g; none fall with no gravity
    const Pl = P * FL0.Pland, Po = P - Pl, Pice = P * FL0.snow;
    const drain = (FL0.run + FL0.rech) / W0.soil * W.soil * g;  // water seeps and runs downhill: both need gravity
    const run = drain * FL0.run / (FL0.run + FL0.rech), rech = drain - run, toLakes = run * FL0.viaLakes / FL0.run;
    const base = W.gw * g * FL0.rech / W0.gw;                    // springs feed the rivers from the ground
    const lakeOut = W.surf * Math.sqrt(g) * FL0.viaLakes / W0.surf;
    const river = run - toLakes + lakeOut + base;               // straight off the land, out of the lakes, up from the springs: 37.5 + 2.5 of ice = 40 back to the sea
    const iceOut = (W.ice * FL0.ice / W0.ice) * g * (0.5 + 0.5 * sun);       // sunlight melts the ice; without gravity neither ice nor meltwater goes anywhere
    return { Eo, ET, P, Pl, Po, Pice, run, rech, base, lakeOut, toLakes, river, iceOut, dry, energy: (Eo + ET) * 1e15 * latent(15) / (3.156e7 * 5.101e14) };
  }
  const worldWater = W => W.ocean + W.air + W.soil + W.surf + W.gw + W.ice;
  function worldStep(W, o, dtYears) {
    const n = Math.max(1, Math.ceil(dtYears / (TAU_AIR / 6))), h = dtYears / n;
    for (let k = 0; k < n; k++) {
      const R = worldRates(W, o);
      W.air += (R.Eo + R.ET - R.P) * h;
      W.soil += (R.Pl - R.Pice - R.ET - R.run - R.rech) * h;
      W.surf += (R.toLakes - R.lakeOut) * h;
      W.gw += (R.rech - R.base) * h;
      W.ice += (R.Pice - R.iceOut) * h;
      W.ocean += (R.Po + R.river + R.iceOut - R.Eo) * h;
      W.cumE += (R.Eo + R.ET) * h; W.cumP += R.P * h; W.t += h;
    }
    return W;
  }

  /* ============================================================
     RESIDENCE — dye in a lake (volume km³, retention years: published)
     ============================================================ */
  /* V km³ and the hydraulic retention time τ = V ÷ outflow, years, as the lakes' agencies publish them (US EPA Great Lakes
     Atlas; CIPEL; UC Davis TERC); A km² of surface; e, m of water evaporated from it a year */
  const LAKES = {
    erie: { name: 'Lake Erie', V: 484, tau: 2.6, A: 25700, e: 0.9 },
    ontario: { name: 'Lake Ontario', V: 1640, tau: 6, A: 18960, e: 0.75 },
    geneva: { name: 'Lake Geneva', V: 89, tau: 11.4, A: 580, e: 0.6 },
    michigan: { name: 'Lake Michigan', V: 4920, tau: 99, A: 57800, e: 0.65 },
    superior: { name: 'Lake Superior', V: 12100, tau: 191, A: 82100, e: 0.6 },
    tahoe: { name: 'Lake Tahoe', V: 150.7, tau: 650, A: 490, e: 1.1 },
    mono: { name: 'Mono Lake', V: 3.2, tau: Infinity, A: 180, e: 1.1, closed: true, salt: 80 }      // California: streams in, no river out (Mono Basin EIR)
  };
  const RIVER_SALT = 0.12;                                      // g/L: the salts in average river water (Livingstone 1963)
  const areaOf = (Lk, V) => Lk.A * Math.pow(Math.max(0, V) / Lk.V, 0.6);     // a lake that shrinks draws in its shore
  /* what flows now: rivers in (the student's gate), evaporation off the surface, and the outlet, which passes on only
     what stands above its sill */
  function lakeFlow(L, p) {
    const Lk = LAKES[p.lake], ev0 = Lk.A * Lk.e / 1000, inflow = (Lk.closed ? ev0 : Lk.V / Lk.tau + ev0) * p.inflow / 100, evap = areaOf(Lk, L.V) * Lk.e / 1000;
    return { Lk, inflow, evap, out: !Lk.closed && L.V >= Lk.V * 0.9999 ? Math.max(0, inflow - evap) : 0 };
  }
  function lakeOf(p) {                                           // the same, for the lake at its normal level
    const F = lakeFlow({ V: LAKES[p.lake].V }, p); F.tauDye = F.out > 1e-9 ? F.Lk.V / F.out : Infinity; const lost = F.out + Math.min(F.evap, F.inflow); F.tauWater = lost > 0 ? F.Lk.V / lost : Infinity; return F;
  }
  function lakeStart(p) { const Lk = LAKES[p.lake], V = Lk.V, c = Lk.closed && p.fill === 'today' ? Lk.salt : RIVER_SALT; return { t: 0, V, M: V * 100, S: V * c, C: 100, salt: c, inn: 0, out: 0, ev: 0 }; }   // dye and salt as (km³ × %) and (km³ × g/L)
  function lakeStep(L, p, years) {
    const T = lakeFlow(L, p), n = Math.max(1, Math.min(4000, Math.ceil(years / Math.max(1e-6, 0.02 * L.V / Math.max(1e-9, T.inflow + T.evap))))), h = years / n;
    for (let k = 0; k < n; k++) {
      const F = lakeFlow(L, p), o = F.out * h, share = Math.min(1, o / L.V);
      L.M -= L.M * share; L.S += F.inflow * RIVER_SALT * h - L.S * share;   // only the river out carries dye and salt; the air takes pure water
      const ev = Math.min(F.evap * h, F.inflow * h + L.V - o - F.Lk.V * 0.02); let V = L.V + F.inflow * h - ev - o; if (!F.Lk.closed && V > F.Lk.V) { L.out += V - F.Lk.V; V = F.Lk.V; } 
      L.inn += F.inflow * h; L.ev += ev; L.out += o; L.V = V; L.C = L.M / V; L.salt = Math.min(320, L.S / V); L.t += h;
    }
    return L;
  }

  /* ============================================================
     THE LAB — set-ups, the clock
     ============================================================ */
  const SETUPS = [
    { value: 'reservoirs', label: 'All the water on Earth, in one bottle', teaches: ['D1.1'] },
    { value: 'evaporate', label: 'Rain in a box: evaporation and condensation', teaches: ['D1.2'] },
    { value: 'rain', label: 'One storm, two soils: soak in or run off?', teaches: ['D1.3'] },
    { value: 'transpire', label: 'A race of two leafy shoots: transpiration', teaches: ['D1.4'] },
    { value: 'drivers', label: 'Switch off the Sun, then gravity', teaches: ['D1.5', 'D1.6'] },
    { value: 'residence', label: 'Dye a lake: how long does water stay?', teaches: ['D1.6'] }
  ];
  const BASE = {
    setup: 'reservoirs', view: 'all', stop: 0,
    power: 40, dish: 15, salt: 35, lid: 'ice', lidT: 0, room: 20, roomRH: 50, fan: 0,
    rate: 60, dur: 30, slope: 5, soil: 'sand', cover: 'bare', wet: 60, soilB: 'clay', coverB: 'bare', wetB: 60,
    plant: 'sunflower', area: 200, vas: 'lower', bag: false, lamp: true, lampD: 15, airT: 25, rh: 50, wind: 0.3, bore: 0.75,
    test: 'sun', sun: 100, grav: 1, plants: 100,
    lake: 'erie', inflow: 100, fill: 'today'
  };
  const preset = o => Object.assign({}, BASE, o);
  const fresh = S => S.w.t < 0.004;                             // a day and a half: nothing has had time to follow
  const flowsNow = S => fresh(S) ? worldRates(W0, { sun: 1, grav: 1, plants: 1 }) : worldRates(S.w, worldOpts(S.p));     // the flows on show: today's, held still, until then
  const worldOpts = p => ({ sun: p.sun / 100, grav: p.grav, plants: p.plants / 100 });
  /* the row of glassware: what is poured out at each stop, in order */
  const STOPS = {
    all: [{ k: 'ocean', keys: ['ocean'], name: 'the oceans', say: 'ocean' }, { k: 'gwSalt', keys: ['gwSalt', 'lakeSalt'], name: 'salty water underground and in salt lakes', say: 'salty groundwater' }, { k: 'ice', keys: ['ice', 'permafrost'], name: 'ice and snow', say: 'ice and snow' }, { k: 'gwFresh', keys: ['gwFresh'], name: 'fresh water underground', say: 'fresh groundwater' }, { k: 'rest', keys: ['lakeFresh', 'soil', 'air', 'swamp', 'river', 'life'], name: 'all the rest', say: 'all the rest' }],
    fresh: [{ k: 'ice', keys: ['ice', 'permafrost'], name: 'ice and snow', say: 'ice and snow' }, { k: 'gwFresh', keys: ['gwFresh'], name: 'fresh water underground', say: 'fresh groundwater' }, { k: 'rest', keys: ['lakeFresh', 'soil', 'air', 'swamp', 'river', 'life'], name: 'all the rest', say: 'all the rest' }]
  };
  const stopsOf = p => { const B = bottle(p); return STOPS[p.view].map(q => Object.assign({ mL: q.keys.reduce((s, k) => s + B.mL[k], 0) }, q)); };
  const TRAVEL = 0.35;                                          // of each stop: the bottle rolls along, then pours
  const pouredAt = (S, i) => clamp((S.q - i - TRAVEL) / (0.95 - TRAVEL), 0, 1);
  const leftIn = S => { const A = stopsOf(S.p); return A.reduce((s, a, i) => s + a.mL * (1 - pouredAt(S, i)), 0); };

  function setup(S) {
    const p = S.p, first = !S.cam || S.camFor !== p.setup;
    if (first) {
      const H = { reservoirs: [-1.5, 0.24], evaporate: [-1.5, 0.20], rain: [-1.57, 0.26], transpire: [-1.57, 0.16], drivers: [-1.68, 0.30], residence: [-1.66, 0.46] }[p.setup];
      S.cam = Camera({ theta: H[0], phi: H[1], dist: 1, target: [0, 0, 0.1], fov: 0.72 }); S.camFor = p.setup;
      const big = p.setup === 'drivers' || p.setup === 'residence'; S.cam.minDist = big ? 1.2 : 0.35; S.cam.maxDist = big ? 12 : 5;
    }
    S.ta = 0; S.race = null;
    if (p.setup === 'reservoirs') { const n = STOPS[p.view].length; p.stop = Math.min(p.stop, n); S.q = Math.max(0, p.stop - 1); S.viewFor = p.view; if (window0().EARTH && !EARTH.ready()) EARTH.load(); }
    if (p.setup === 'evaporate') { S.ch = chamberStart(p); S.hist = [[0, 0, 0, rhOf(S.ch)]]; S.fogT = null; S.dripT = null; }
    if (p.setup === 'rain') { S.tr = [0, 1].map(b => trayStart(trayP(p, b))); S.hist = [[0, 0, 0, 0, 0]]; }
    if (p.setup === 'transpire') { S.pt = [0, 1].map(b => potStart(shootP(p, b))); S.hist = [[0, 0, 0]]; S.over = false; S.rate = clamp(raceRun(p).a.t / 15, 10, 120); }
    if (p.setup === 'drivers') { S.w = worldStart(); S.hist = [[0, 1, 1, 1, 1]]; S.act = [p.sun, p.grav, p.plants].join(); S.since = 0; S.touched = false; S.darkT = null; S.driftT = null; S.rot = 0; }
    if (p.setup === 'residence') { S.lk = lakeStart(p); S.hist = [[0, 100, RIVER_SALT, 1]]; S.half = null; }
  }
  const window0 = () => (typeof window === 'undefined' ? {} : window);
  const thin = H => { if (H.length > 900) for (let i = H.length - 2; i > 0; i -= 2) H.splice(i, 1); };   // a long record keeps every other point
  /* years of lake time in one second: about seven seconds to a halving; slowly while a closed lake is still filling or shrinking */
  function lakeRate(S) { const F = lakeFlow(S.lk, S.p); if (F.out > 1e-6) return clamp(F.Lk.V / F.out * 0.693 / 7, 0.02, 400); const move = Math.abs(F.inflow - F.evap) / S.lk.V; return clamp(0.05 / Math.max(1e-9, move), 0.5, 700); }
  const CLOUDY = 1;                                             // g of drops in each m³: from here on the cloud is plain to see, and only then is it named
  const DAYS = 10;                                              // days of the world's time in one second
  function step(S, dt) {
    const p = S.p; S.ta += dt;
    if (p.setup === 'reservoirs') {
      const n = STOPS[p.view].length, goal = Math.min(p.stop, n); if (S.q < goal) S.q = Math.min(goal, S.q + dt / 2.8); else if (S.q > goal) S.q = Math.max(goal, S.q - dt * 2);
    } else if (p.setup === 'evaporate') {
      const C = S.ch; if (C.t < 7200) chamberStep(C, p, dt * 120); if (C.fog / CH.V > CLOUDY && S.fogT == null) S.fogT = C.t; if (C.drip > 0.5 && S.dripT == null) S.dripT = C.t;
      if (C.t / 60 - S.hist[S.hist.length - 1][0] >= 0.3) S.hist.push([C.t / 60, C.evap, C.drip, rhOf(C)]);
    } else if (p.setup === 'rain') {
      const T = S.tr; if (T[0].t < (p.dur + 15) * 60) T.forEach((q, b) => trayStep(q, trayP(p, b), dt * 90));
      if (T[0].t / 60 - S.hist[S.hist.length - 1][0] >= 0.25) S.hist.push([T[0].t / 60, T[0].f, T[1].f, T[0].run, T[1].run]);
    } else if (p.setup === 'transpire') {
      if (!S.over) { S.pt.forEach((q, b) => potStep(q, shootP(p, b), dt * S.rate)); if (S.pt.some(q => q.x >= CAP.len) || S.pt[0].t >= 1800) S.over = true; if (S.pt[0].t / 60 - S.hist[S.hist.length - 1][0] >= 0.1 || S.over) S.hist.push([S.pt[0].t / 60, S.pt[0].x * 1000, S.pt[1].x * 1000]); }
    } else if (p.setup === 'drivers') {
      const act = [p.sun, p.grav, p.plants].join(), W = S.w; if (act !== S.act) { S.act = act; S.since = W.t; S.touched = true; }
      if (p.sun <= 5) { if (S.darkT == null) S.darkT = W.t; } else S.darkT = null; if (p.grav <= 0.05) { if (S.driftT == null) S.driftT = W.t; } else S.driftT = null;
      if (W.t < 40) worldStep(W, worldOpts(p), dt * DAYS / 365.25); S.rot += dt;
      if (W.t - S.hist[S.hist.length - 1][0] >= 0.006) S.hist.push([W.t, W.air / W0.air, W.soil / W0.soil, worldRates(W, worldOpts(p)).river / 37.5, W.gw / W0.gw]);
    } else {
      const L = S.lk; if (L.t < 20000) lakeStep(L, p, dt * lakeRate(S)); if (L.M <= 50 * LAKES[p.lake].V && S.half == null) S.half = L.t;     // half of the dye itself has left: a lake that only grows has lost none
      const last = S.hist[S.hist.length - 1]; if (S.ta - (S.hT || 0) > 0.1 || S.ta < (S.hT || 0)) { S.hT = S.ta; if (L.t > last[0]) S.hist.push([L.t, L.C, L.salt, L.V / LAKES[p.lake].V]); }
    }
    if (S.hist) thin(S.hist);
  }

  /* ---------------- words and numbers ---------------- */
  const known = S => S.half != null || (lakeFlow(S.lk, S.p).out <= 1e-9 && S.ta > 7);      // the dye has told its story
  const dyeSay = c => c > 150 ? 'dye ' + (c / 100).toFixed(c < 1000 ? 1 : 0) + ' times as strong as at the start' : 'dye at ' + (Math.abs(c - 100) < 0.05 ? '100' : c.toFixed(c < 10 ? 1 : 0)) + ' %';
  const fmtN = (v, d) => (+v).toLocaleString('en', { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 });
  const sig = (v, n) => { if (!isFinite(v)) return '∞'; if (v === 0) return '0'; const d = Math.max(0, (n || 3) - 1 - Math.floor(Math.log10(Math.abs(v)))); return fmtN(v, Math.min(d, 6)); };
  const ageSay = y => { const u = (v, w, d) => { const s = v.toFixed(d); return s + ' ' + w + (+s === 1 ? '' : 's'); }; return y < 1 / 26 ? u(y * 365.25, 'day', 0) : y < 0.25 ? u(y * 52.18, 'week', 0) : y < 1.5 ? u(y * 12, 'month', y < 0.5 ? 1 : 0) : y < 100 ? u(y, 'year', y < 20 ? 1 : 0) : fmtN(Number(y.toPrecision(3))) + ' years'; };
  const mL = v => v >= 100 ? v.toFixed(0) + ' mL' : v >= 1 ? v.toFixed(1) + ' mL' : v.toFixed(2) + ' mL';
  const nDrops = v => { const n = v / DROP; return n >= 10 ? n.toFixed(0) + ' drops' : n >= 1 ? n.toFixed(1) + ' drops' : n.toFixed(2) + ' of a drop'; };
  const minSay = s => s < 90 ? s.toFixed(0) + ' s' : (s / 60).toFixed(0) + ' min';
  const BG = '#141A24', hsh = (i, k) => window.A3_6D.hash(i, k, 77);

  /* ============================================================
     THE STAGES — GL3 (docs/GL3_GUIDE.md), scenery and glass from a3-g6d.js
     ============================================================ */
  /* ---------- 1 · the bottle ---------- */
  const ROW = { all: [-0.115, 0.035, 0.112, 0.189, 0.375], fresh: [-0.115, 0.08, 0.32] }, SHELF = 0.215, BOT = { r: 0.0452, h: 0.185 };
  const COLS = { ocean: '#1F78B8', gwSalt: '#4F8F8A', ice: '#CFEAF7', gwFresh: '#58B0DC', rest: '#5FC3F0' };
  const DROPS = [['lakeFresh', 'fresh lakes'], ['soil', 'soil'], ['air', 'the air'], ['swamp', 'marshes'], ['river', 'rivers'], ['life', 'living things']];
  const domeR = v => Math.cbrt(3 * v / (2 * Math.PI)) / 100;    // m: a half-ball drop of v millilitres
  function drawReservoirs(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_6D, st = stopsOf(p), X = ROW[p.view], n = st.length, mg = p.view === 'fresh' ? 2 : 6, B = bottle(p), left = leftIn(S), ready = !!(window.EARTH && EARTH.ready());
    const sc = G.scene(S, 'res' + p.view + ready, K => {
      const T = K.T; K.lab({ w: 1.5, d: 0.62 });
      // Earth without its water, and the water, to one scale
      const gx = -0.35, gr = 0.115, tilt = K.group({ at: [gx, 0.03, 0.165], rot: [0, 0.41, 0] }); K.planet(gr, 'dry' + ready, (x, w, h) => A.dryEarth(x, w, h), { in: tilt, px: 1024, rot: [0, 0, 1.75] }); K.rod([0, 0, -gr - 0.014], [0, 0, gr + 0.014], 0.002, 'brass', { in: tilt });
      const arc = []; for (let i = 0; i <= 20; i++) { const a = -Math.PI / 2 + i / 20 * Math.PI; arc.push([-Math.cos(a) * (gr + 0.012), 0, Math.sin(a) * (gr + 0.012)]); } K.tube(arc, 0.0032, 'brass', { in: tilt }); K.lathe([[0, 0], [0.062, 0], [0.060, 0.008], [0.016, 0.016], [0.008, 0.03], [0.007, 0.045], [0, 0.045]], 'wood', { at: [gx, 0.03, 0] });
      const k = gr / 6371, dia = v => Math.cbrt(6 * v / Math.PI) * k, bx = -0.255, ball = (v, x, y, h, c) => { const r = dia(v) / 2; K.cyl(0.0012, h, 'chrome', { at: [x, y, 0] }); K.sphere(r, 'gloss', { at: [x, y, h + r], m: { color: c, roughness: 0.08 }, seg: 32 }); return [x, y, h + r]; };
      K.cyl(0.045, 0.007, 'plastic', { at: [bx, -0.125, 0], m: { color: '#262C36' } }); sc0.b1 = ball(TOTAL, bx - 0.016, -0.125, 0.034, '#1F78B8'); sc0.b2 = ball(FRESH, bx + 0.012, -0.135, 0.022, '#58B0DC'); sc0.b3 = ball(RESK.lakeFresh.v + RESK.river.v + RESK.swamp.v, bx + 0.027, -0.128, 0.016, '#9BE0FF');
      // the glassware
      const ves = st.map((q, i) => { const at = [X[i], 0, 0]; if (q.k === 'rest') return null; const v = q.mL > 520 ? K.beaker(0.0535, 0.150, { at }) : q.mL > 100 ? K.beaker(0.041, 0.115, { at }) : K.cylinderGrad(0.0098, 0.118, { at }); v.R = q.mL > 520 ? 0.0535 : q.mL > 100 ? 0.041 : 0.0098; v.z0 = q.mL > 100 ? 0.002 : 0.012; return v; });
      // the last plate, magnified
      const px = X[n - 1], pl = K.group({ at: [px, -0.045, 0.062], rot: [0.80, 0, 0] }); K.box([0.225, 0.150, 0.006], 'slate', { in: pl, m: { color: '#4A535F' }, bevel: 0.002 }); [-0.08, 0.08].forEach(x => K.rod([px + x, 0.02, 0.004], [px + x, -0.012, 0.092], 0.003, 'chrome')); K.box([0.2, 0.05, 0.006], 'castIron', { at: [px, -0.02, 0.003] }); K.keep(pl, 0.225, 0.15, 0.03);
      const pos = [[-0.070, 0.038], [0.006, 0.038], [0.074, 0.038], [-0.070, -0.026], [0.006, -0.026], [0.074, -0.026]], dr = DROPS.map((d, i) => K.lathe([[1, 0], [0.98, 0.20], [0.90, 0.44], [0.74, 0.68], [0.50, 0.87], [0.24, 0.97], [0, 1]], 'liquid', { in: pl, at: [pos[i][0], pos[i][1], 0.0035], seg: 40, m: { color: '#6FCBF5', opacity: 0.72, userData: { rim: 0.6 } }, order: 5 }));
      const words = K.screen(0.225, 0.150, { in: pl, at: [0, 0, 0.0033], lit: false, clear: true, px: 1024 }), write = shown => words.paint(shown ? 1 : 0, (x, W, H) => { x.fillStyle = '#E9F1FA'; x.textAlign = 'center'; x.textBaseline = 'top'; DROPS.forEach((d, i) => { const u = (pos[i][0] / 0.225 + 0.5) * W, v = (0.5 - pos[i][1] / 0.150) * H; x.font = '600 ' + H * 0.088 + 'px "IBM Plex Sans",sans-serif'; x.fillText(d[1], u, v + H * 0.125); x.font = '500 ' + H * 0.066 + 'px "IBM Plex Sans",sans-serif'; x.fillStyle = '#A9C9E6'; x.fillText(shown ? nDrops(B.mL[d[0]]) : '?', u, v + H * 0.215); x.fillStyle = '#E9F1FA'; }); x.font = '600 ' + H * 0.068 + 'px "IBM Plex Sans",sans-serif'; x.fillStyle = '#FFD9A0'; x.fillText('drops shown ' + mg + ' times wider than life', W / 2, H * 0.015); });
      // the rail, the carriage and the bottle with a tap
      const rail = [-0.21, 0.42]; [0.030, 0.062].forEach(y => K.rod([rail[0], y, SHELF - 0.006], [rail[1], y, SHELF - 0.006], 0.004, 'chrome')); rail.forEach(x => { K.box([0.014, 0.05, 0.02], 'castIron', { at: [x, 0.046, SHELF - 0.006], bevel: 0.003 }); K.cyl(0.005, SHELF - 0.012, 'aluminium', { at: [x, 0.046, 0] }); K.box([0.05, 0.07, 0.008], 'castIron', { at: [x, 0.046, 0.004], bevel: 0.002 }); });
      const car = K.group(), bt = K.vessel([[0, 0], [BOT.r * 0.93, 0], [BOT.r, 0.006], [BOT.r, 0.162], [BOT.r * 0.92, 0.176], [BOT.r * 0.42, 0.196], [BOT.r * 0.36, 0.204], [BOT.r * 0.36, 0.222], [BOT.r * 0.42, 0.226]], { in: car, at: [0, 0.045, SHELF + 0.008], t: 0.002 }); K.box([0.098, 0.088, 0.006], 'aluminium', { in: car, at: [0, 0.045, SHELF + 0.002], bevel: 0.002 });
      K.lathe([[0, 0], [BOT.r * 0.34, 0], [BOT.r * 0.30, 0.018], [0, 0.018]], 'rubber', { in: car, at: [0, 0.045, SHELF + 0.226] }); K.rod([0, 0.002, SHELF + 0.018], [0, -0.030, SHELF + 0.018], 0.0042, 'brass', { in: car }); K.rod([0, -0.024, SHELF + 0.020], [0, -0.024, SHELF + 0.004], 0.0034, 'brass', { in: car }); const tap = K.box([0.026, 0.005, 0.006], 'gloss', { in: car, at: [0, -0.019, SHELF + 0.027], m: { color: '#C8323C' }, bevel: 0.0015 });
      A.plate(K, 0.062, 0.05, (x, W, H) => { x.fillStyle = '#F6F3EA'; x.beginPath(); x.roundRect(0, 0, W, H, 40); x.fill(); x.fillStyle = '#1C3F66'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * 0.2 + 'px "IBM Plex Sans",sans-serif'; x.fillText(p.view === 'fresh' ? 'ALL THE FRESH' : 'ALL THE WATER', W / 2, H * 0.27, W * 0.9); x.fillText('ON EARTH', W / 2, H * 0.52, W * 0.9); x.font = '500 ' + H * 0.15 + 'px "IBM Plex Sans",sans-serif'; x.fillText('shrunk to 1 litre', W / 2, H * 0.78, W * 0.9); }, { in: car, at: [0, 0.045 - BOT.r - 0.0026, SHELF + 0.085], rot: [Math.PI / 2, 0, 0] });
      const jet = K.cyl(0.0024, 1, 'liquid', { in: car, bevel: 0, seg: 14, m: { color: '#7CCBF0', opacity: 0.75 } }), m = K.meter('LEFT IN THE BOTTLE', { at: [-0.085, -0.225, 0], rot: [0, 0, 0.06], w: 0.150, h: 0.080 });
      return s => {
        const i = Math.min(n - 1, Math.floor(s.q)), f = s.q - i, a = i ? X[i - 1] : X[0] - 0.055, u = window.A3_6D.smooth(0, TRAVEL, f), x = s.q >= n ? X[n - 1] : a + (X[i] - a) * u; car.position.x = x; s.carX = x;
        const run = f > TRAVEL && f < 0.95 && s.q < n && Math.abs(s.q - s.p.stop) > 1e-6, L = leftIn(s); bt.fill(L < 0.12 ? 0 : L / 1e6 / (Math.PI * BOT.r * BOT.r) + 0.0002, '#4FA9E0', 0.5); tap.rotation.z = run ? 1.57 : 0;
        let top = 0.062; st.forEach((q, j) => { const w = q.mL * pouredAt(s, j), v = ves[j]; if (v) { const z = v.z0 + w / 1e6 / (Math.PI * v.R * v.R); v.fill(z, COLS[q.k], q.k === 'ice' ? 0.55 : 0.6); if (j === i) top = z; } else dr.forEach((d, e) => { const r = domeR(B.mL[DROPS[e][0]] * pouredAt(s, j)) * mg; d.visible = r > 1e-4; d.scale.set(r, r, r); }); });
        write(pouredAt(s, n - 1) > 0.5); jet.visible = run; if (run) { const z1 = SHELF + 0.004; jet.position.set(0, -0.024, top); jet.scale.set(i === n - 1 ? 0.4 : 1, i === n - 1 ? 0.4 : 1, z1 - top); }
        m.show(L >= 100 ? L.toFixed(0) : L >= 1 ? L.toFixed(1) : L.toFixed(2), 'mL', '#8FD0FF', L < 0.005 ? 'empty' : L < 1 ? nDrops(L) : 'of 1000 mL');
      };
    }, { focus: [0, 0, 0.12], radius: 0.62, frame: [[-0.45, -0.21, 0.01], [0.485, 0.05, 0.415]], view: { theta: -1.52, phi: 0.24 }, frameN: [[-0.43, -0.12, 0.03], [0.47, 0.03, 0.36]] });
    G.draw(g, S, sc, { bg: BG });
    const nar = g.w < K0.NARROW, k = Math.round(S.q * 1000) / 1000, done = Math.floor(k + 0.06), LB = st.map((q, i) => q.k === 'rest' || (nar && q.mL < 100) || pouredAt(S, i) < 0.02 ? null : { at: [X[i], -0.012, q.mL > 100 ? 0.07 : 0.05], text: q.say, sub: mL(q.mL * pouredAt(S, i)), side: q.mL > 100 ? 'b' : i % 2 ? 't' : 'b', r: q.mL > 100 ? 16 : 6 }).filter(Boolean);
    if (!nar || S.q < 0.3) LB.unshift({ at: sc0.b1, text: nar ? 'all Earth’s water' : 'all of Earth’s water', sub: nar ? null : 'in one ball, to the globe’s scale', side: nar ? 'b' : 'l', r: nar ? 24 : 0 }); if (nar && S.q > n - 0.4) LB.push({ at: [X[n - 1], -0.10, 0.03], text: 'lakes and rivers: ' + nDrops(B.mL.lakeFresh + B.mL.river), side: 'b' }); if (!nar) { LB.push({ at: sc0.b2, text: 'all the fresh water', side: 'b' }); LB.push({ at: sc0.b3, text: 'every lake and river', sub: 'the smallest speck', side: 'r' }); LB.push({ at: [-0.35, -0.05, 0.27], text: 'Earth, drained dry', side: 't' }); }
    G.labels(g, S, LB); if (done < n || S.q > 0) G.handle(g, S, [S.carX || X[0], 0.045 - BOT.r, SHELF + 0.15], 'bottle');
    const last = done > 0 ? st[Math.min(done, n) - 1] : null, L = st.slice(done).reduce((a, q) => a + q.mL, 0);
    const fr = S.q - Math.floor(S.q), now = S.q < n && fr > TRAVEL && fr < 0.94 && Math.floor(S.q) < p.stop ? st[Math.floor(S.q)] : null;
    K0.header(g, now ? (now.k === 'rest' ? 'The last of it: lakes, rivers, soil, air and living things share these drops' : 'Pouring out the share of ' + now.name + ': ' + mL(now.mL * pouredAt(S, Math.floor(S.q))) + ' so far') : !last ? (p.view === 'fresh' ? 'All the fresh water on Earth, shrunk to fill one litre' : 'All the water on Earth, shrunk to fill one litre') : done >= n ? 'Everything in lakes, rivers, marshes, soil, air and living things: ' + (last.mL < 5 ? nDrops(last.mL) : mL(last.mL)) + ' of the litre' : (last.k === 'ocean' ? 'The oceans take ' : last.k === 'ice' ? 'Ice and snow take ' : last.k === 'gwSalt' ? 'Salty groundwater and salt lakes take ' : 'Fresh groundwater takes ') + mL(last.mL) + ': ' + (L < 1 ? 'only ' + nDrops(L) + ' left' : mL(L) + ' left in the bottle'),
      done >= n ? (p.view === 'fresh' ? 'most fresh water is locked in ice or hidden underground' : '97.5 % of Earth’s water is salty · 2.5 % is fresh, and most of that is ice') : last && last.k === 'gwSalt' ? 'what is left now is all the fresh water on Earth · drag the bottle on along the rail' : 'the bottle stands for ' + (p.view === 'fresh' ? '35' : '1,386') + ' million cubic kilometres · drag it along the rail to pour');
  }
  const sc0 = {};

  /* ---------- 2 · rain in a box ---------- */
  const BOX = { w: 0.56, d: 0.26, h: 0.345 }, PX = -0.135, LSL = 0.045;     // the hot plate's place, and the fall of the lid
  const lidZ = x => BOX.h + 0.012 - LSL * x;
  function drawEvaporate(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_6D, C = S.ch, rd = p.dish / 200, dep = 300e-6 / (Math.PI * rd * rd), dh = dep + 0.016, open = p.lid === 'open';
    const cold = p.lid !== 'ice' ? 0 : p.lidT <= 0 ? 2 : p.lidT <= 5 ? 1 : 0;       // a heap of ice, ice floating in water, or only cool water
    const sc = G.scene(S, ['box', p.dish, p.lid, cold, p.lid === 'ice' && p.lidT < 13].join(), K => {
      const T = K.T; K.lab({ w: 1.5, d: 0.7 });
      const tk = K.tank(BOX.w, BOX.d, BOX.h, { base: '#59666F' }); tk.fill(0);
      const hp = K.hotplate({ at: [PX, 0, 0.003] }), top = 0.003 + hp.top, dish = K.vessel([[0, 0], [rd * 0.97, 0], [rd, 0.003], [rd, dh]], { at: [PX, 0.01, top + 0.001], t: 0.0018 });
      // the lid, sloping to the right, with its tray of ice; with no lid it leans on the wall behind
      const lid = K.group(open ? { at: [0.02, 0.24, 0.19], rot: [1.25, 0, 0] } : { at: [0, 0, BOX.h + 0.012], rot: [0, LSL, 0] }); K.box([BOX.w + 0.03, BOX.d + 0.03, 0.004], 'glass', { in: lid, m: { opacity: 0.16 }, bevel: 0.0008, order: 6 });
      if (p.lid === 'ice') { const w = 0.40, d = 0.22, q = K.group({ in: lid, at: [-0.03, 0, 0.003] }); K.box([w, d, 0.002], 'aluminium', { in: q, bevel: 0, m: { transparent: true, opacity: 0.55 } }); [[w, 0.002, 0, -d / 2], [w, 0.002, 0, d / 2], [0.002, d, -w / 2, 0], [0.002, d, w / 2, 0]].forEach(([a, b, x, y]) => K.box([a, b, 0.026], 'glass', { in: q, at: [x, y, 0.013], m: { opacity: 0.22 }, bevel: 0 })); if (cold < 2) K.box([w - 0.006, d - 0.006, 0.016], 'liquid', { in: q, at: [0, 0, 0.0095], bevel: 0, order: 5, m: { opacity: 0.4, side: T.FrontSide } }); if (cold) A.ice(K, cold > 1 ? 120 : 26, w - 0.01, d - 0.01, 0.024, { in: q, at: [0, 0, cold > 1 ? 0.001 : 0.004] }); }
      if (!open) { const z = x => lidZ(x) - BOX.h - 0.002, W2 = BOX.w / 2; [-1, 1].forEach(q => K.extrude([[-W2, 0], [W2, 0], [W2, Math.max(0.001, z(W2))], [-W2, z(-W2)]], 0.003, 'glass', { at: [0, q * BOX.d / 2 + 0.0015, BOX.h], rot: [Math.PI / 2, 0, 0], order: 5, m: { opacity: 0.16 } })); K.box([0.003, BOX.d, z(-W2)], 'glass', { at: [-W2, 0, BOX.h + z(-W2) / 2], bevel: 0, order: 5, m: { opacity: 0.2 } }); [-1, 1].forEach(q => K.rod([-W2, q * BOX.d / 2, BOX.h + z(-W2)], [W2, q * BOX.d / 2, BOX.h + z(W2)], 0.0022, 'rubber')); }
      const beads = K.swarm(520, new T.SphereGeometry(1, 10, 6), 'liquid', { m: { color: '#EAF7FF', opacity: 0.6, userData: { rim: 0.9 } }, order: 6, cast: false });
      const under = K.swarm(240, new T.SphereGeometry(1, 14, 8), 'liquid', { in: lid, m: { color: '#DDF3FF', opacity: 0.55, userData: { rim: 0.9 } }, order: 6 }), walls = [-1, 1].map(q => K.plane(BOX.w - 0.01, BOX.h - 0.05, new T.MeshBasicMaterial({ color: '#EAF4F8', transparent: true, opacity: 0, depthWrite: false }), { at: [0, q * (BOX.d / 2 - 0.004), BOX.h / 2 + 0.02], rot: [Math.PI / 2, 0, 0], cast: false, receive: false, order: 5 }));
      // the cylinder that catches what drips from the low end
      const cx = BOX.w / 2 - 0.045, cy = K.cylinderGrad(0.0135, 0.15, { at: [cx, 0, 0.004] }); K.lathe([[0.0065, -0.028], [0.0065, 0], [0.036, 0.032], [0.0375, 0.032], [0.0082, -0.001], [0.0080, -0.028]], 'glass', { at: [cx, 0, 0.158], order: 5, m: { opacity: 0.2 } });
      A.plate(K, 0.034, 0.125, (x, W, H) => { x.fillStyle = '#F6F8F9'; x.fillRect(0, 0, W, H); x.fillStyle = '#17212E'; x.font = '700 ' + W * 0.42 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'right'; x.textBaseline = 'middle'; for (let v = 0; v <= 65; v += 5) { const y = H - (0.004 + v / 1e6 / (Math.PI * 0.0135 * 0.0135)) / 0.125 * H; x.fillRect(0, y - 2, W * (v % 20 ? 0.18 : 0.30), 4); if (v && v % 20 === 0) x.fillText(String(v), W * 0.94, y); } }, { at: [cx + 0.033, -0.004, 0.012 + 0.0625], rot: [Math.PI / 2, 0, 0], px: 256 });
      const fall = K.swarm(5, 0.0036, 'gloss', { m: { color: '#9FDCF8', roughness: 0.05 }, seg: 12 });
      const cl = A.cloud(K, { at: [0, 0, 0.014], size: [BOX.w - 0.012, BOX.d - 0.012, BOX.h + 0.020], ns: 0.17, dens: 60, steps: 28, soft: 0.5, lit: '#FFFFFF', shade: '#A9B8C6', u: { amt: 0, px: PX, dz: top + dep, l0: BOX.h - 0.008, ls: LSL, chl: p.lid === 'ice' && p.lidT < 13 ? 1 : 0, tm: 0 }, shape: `if (amt < 0.01) return 0.0; float zt = l0 - ls * p.x, dq = zt - p.z; if (dq < 0.0) return 0.0;
        vec2 e = sz.xy * 0.5 - abs(p.xy); float edge = smoothstep(0.0, 0.02, min(e.x, e.y)), wv = 0.5 + 0.5 * sin(p.x * 21.0 + tm * 0.5 + 2.0 * sin(p.y * 17.0 - tm * 0.3)), r2 = dot(p.xy - vec2(px, 0.01), p.xy - vec2(px, 0.01));
        float pl = exp(-r2 / (0.003 + 0.03 * p.z * p.z / 0.1)) * smoothstep(dz - 0.01, dz + 0.02, p.z);
        float hang = 1.0 - smoothstep((0.015 + 0.035 * wv) * (0.4 + amt), (0.07 + 0.12 * wv) * (0.4 + amt), dq), fill = smoothstep(0.42 - 0.34 * amt, 0.95, p.z / zt);
        return edge * clamp(chl > 0.5 ? amt * (0.98 * hang + 0.20 * pl) + 0.05 * amt : amt * (0.62 * fill + 0.62 * pl) + 0.14 * amt, 0.0, 1.0);` });
      // the skin of the water, magnified: what leaves, what comes back
      const bx = -0.45, bw = 0.17, bh = 0.17, bz = 0.09, by = 0.03; K.box([bw, 0.006, bh], 'slate', { at: [bx, by + 0.012, bz + bh / 2], m: { color: '#15202E' }, bevel: 0.002 }); K.box([bw, 0.004, 0.05], 'plastic', { at: [bx, by + 0.0085, bz + 0.026], m: { color: '#1E5C8C' }, bevel: 0 }); [-1, 1].forEach(q => K.cyl(0.004, bz, 'aluminium', { at: [bx + q * 0.06, by + 0.012, 0] })); K.box([bw * 0.9, 0.06, 0.006], 'castIron', { at: [bx, by + 0.012, 0.003] }); K.keep(K.group({ at: [bx, by, bz + bh / 2] }), bw, 0.02, bh);
      const mol = K.swarm(170, A.h2o(T, 0.0042), 'gloss', { m: { color: '#FFFFFF', vertexColors: true, roughness: 0.3 }, cast: false }), q = new T.Quaternion(), e = new T.Euler();
      const mW = K.meter('WATER IN THE DISH', { at: [-0.325, -0.215, 0], rot: [0, 0, 0.12], w: 0.150, h: 0.080 }), mA = K.meter('AIR IN THE TANK', { at: [0.055, -0.225, 0], w: 0.150, h: 0.080 }), mL2 = K.meter(open ? 'THE ROOM' : 'LID', { at: [0.40, -0.13, 0], rot: [0, 0, -0.14], w: 0.150, h: 0.080 });
      const pr = K.probe([PX - rd * 0.5, -0.02, top + dep * 0.5], [-0.25, -0.25, 1], 0.09); K.cable([pr, [pr[0] - 0.03, -0.10, pr[2] + 0.02], [PX - 0.10, -0.12, 0.14], [PX - 0.13, -0.122, 0.02]], '#22262D'); const pa = K.probe([0.075, 0.02, 0.16], [0.1, 0.55, 1], 0.085); K.cable([pa, [pa[0] + 0.01, 0.10, 0.27], [0.10, BOX.d / 2 - 0.012, 0.18], [0.10, BOX.d / 2 - 0.012, 0.02]], '#22262D', { r: 0.0014 });
      [0.004, BOX.h].forEach(z => K.tube([[-BOX.w / 2, -BOX.d / 2, z], [BOX.w / 2, -BOX.d / 2, z], [BOX.w / 2, BOX.d / 2, z], [-BOX.w / 2, BOX.d / 2, z]], 0.0036, 'plastic', { closed: true, tension: 0.01, steps: 220, seg: 8, m: { color: '#333C46', roughness: 0.5 } })); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => K.rod([a * BOX.w / 2, b * BOX.d / 2, 0], [a * BOX.w / 2, b * BOX.d / 2, BOX.h], 0.0026, 'plastic', { m: { color: '#4A5560' } }));
      return s => {
        const Q = s.ch, R = chamberRates(Q, s.p), fog = Q.fog / CH.V; hp.heat(Q.Tw + s.p.power * 0.9); dish.fill(Math.max(0, Q.dishM / 300 * dep), '#3F93C4', 0.62); cl.u.amt = 1 - Math.exp(-fog / 1.1); cl.visible = cl.u.amt > 0.012; cl.u.tm = s.ta; cl.drift(s.ta * 0.02, s.ta * 0.012, s.ta * (cl.u.chl ? 0.05 : -0.05) * (1 + s.p.fan)); cl.sunTo(K.sc.sun.position);
        const cov = open ? 0 : clamp(Q.film / (CH.film * CH.Alid), 0, 1), nd = Math.round(240 * Math.min(1, cov * 3)); for (let i = 0; i < nd; i++) { const run = cov >= 0.999 && i % 6 === 0 ? (s.ta * (0.05 + 0.05 * hsh(i, 4)) + hsh(i, 5)) % 1 : 0, x = (hsh(i, 1) - 0.5) * (BOX.w - 0.04), r = (0.0011 + 0.0036 * Math.cbrt(cov) * (0.35 + 0.65 * hsh(i, 3))), X = run ? x + (BOX.w / 2 - 0.045 - x) * run : x; under.at(i, X, (hsh(i, 2) - 0.5) * (BOX.d - 0.04) * (1 - run * 0.8), -0.0028, [r * (run ? 1.5 : 1), r, r * 0.55]); } under.done(nd);
        const w = clamp(Q.wall / (6 * CH.Awall), 0, 1); walls.forEach((m, i) => { m.material.opacity = (i ? 0.05 : 0.08) * w; }); { const nb = Math.round(520 * Math.sqrt(clamp(Q.wall / 25, 0, 1))); for (let i = 0; i < nb; i++) { const front = i % 3, r = 0.0010 + 0.0022 * hsh(i, 23) * (0.4 + 0.6 * w), run = i % 9 === 0 ? (s.ta * (0.05 + 0.06 * hsh(i, 24)) + hsh(i, 25)) % 1 : 0, z = 0.02 + (BOX.h - 0.05) * (run ? 1 - run : hsh(i, 22)), u = hsh(i, 21) - 0.5; front < 2 ? beads.at(i, u * (BOX.w - 0.03), (front ? 1 : -1) * (BOX.d / 2 - 0.003), z, [r, r * 0.5, r * (run ? 2.6 : 1.1)]) : beads.at(i, BOX.w / 2 - 0.003, u * (BOX.d - 0.03), z, [r * 0.5, r, r * (run ? 2.6 : 1.1)]); } beads.done(nb); } cy.fill(0.012 + Math.min(70, Q.drip) / 1e6 / (Math.PI * 0.0135 * 0.0135), '#8FD6F7', 0.65);
        const on = !open && cov >= 0.999 && R.Cl > 1e-5, zt = lidZ(cx) - 0.008; for (let i = 0; i < 5; i++) { const f = (s.ta * 0.9 + i / 5) % 1; if (on) fall.at(i, cx, 0, zt - (zt - 0.185) * Math.pow(Math.max(0, f * 1.6 - 0.6), 2), f < 0.375 ? 0.3 + f * 1.8 : 1); } fall.done(on ? 5 : 0);
        // molecules: a full layer of liquid; streams off and back in the ratio the model gives
        const S0 = Q.salt / Math.max(1, Q.dishM) * 1000, off = aw(S0) * rhoSat(Q.Tw), back = Q.rv, k2 = 34 / Math.max(60, off, back); let m = 0; for (let i = 0; i < 84; i++) { const a = i % 14, b = Math.floor(i / 14), hot = clamp(Q.Tw / 100, 0.1, 1), j = 0.0012 + 0.0022 * hot; e.set(hsh(i, 1) * 6, hsh(i, 2) * 6 + s.ta * hsh(i, 6) * 2, 0); q.setFromEuler(e); mol.at(m++, bx - bw / 2 + 0.007 + a * 0.0119 + (b % 2) * 0.004 + j * Math.sin(s.ta * (5 + 4 * hsh(i, 3)) + i), by, bz + 0.006 + b * 0.0082 + j * Math.cos(s.ta * (5 + 3 * hsh(i, 4)) + i * 2), 1, q); }
        [[off, 1], [back, -1]].forEach(([v, dir], di) => { const c = Math.round(v * k2 * (dish.liquid.visible ? 1 : 0)); for (let i = 0; i < c; i++) { const id = i + di * 60, f = (hsh(id, 7) + s.ta * (0.16 + 0.10 * hsh(id, 8))) % 1, z = dir > 0 ? f : 1 - f, x = ((hsh(id, 9) + f * (hsh(id, 10) - 0.5) * 0.5) % 1 + 1) % 1; e.set(s.ta * 2 * hsh(id, 11) + i, s.ta * 2.4 * hsh(id, 12), 0); q.setFromEuler(e); mol.at(m++, bx - bw / 2 + 0.008 + x * (bw - 0.016), by - 0.002, bz + 0.056 + z * (bh - 0.064), 1, q); } }); mol.done(m);
        const rh = rhOf(Q); mW.show(Q.Tw.toFixed(1), '°C', '#FFB27A', Q.dishM < 1 ? 'dry' : 'salt ' + S0.toFixed(0) + ' g/kg'); mA.show(rh.toFixed(0), '%', '#7CF0B0', 'humidity · ' + Q.Ta.toFixed(0) + ' °C'); mL2.show((open ? s.p.room : Q.Tl).toFixed(0), '°C', '#8FD0FF', open ? 'no lid on' : s.p.lid === 'ice' ? (s.p.lidT <= 0 ? 'ice on top' : s.p.lidT <= 5 ? 'ice water' : 'cool water') : 'plain glass');
      };
    }, { focus: [0, 0, 0.15], radius: 0.6, light: [-0.45, -0.75, 1.1], frame: [[-0.52, -0.22, 0], [0.46, 0.08, 0.40]], view: { theta: -1.5, phi: 0.20 } });
    G.draw(g, S, sc, { bg: BG });
    const nar = g.w < K0.NARROW, fog = C.fog / CH.V, rh = rhOf(C), cx = BOX.w / 2 - 0.045, LB = [{ at: [cx + 0.012, -0.013, 0.145], text: 'caught: ' + C.drip.toFixed(1) + ' mL', sub: C.drip > 0.05 ? 'fresh water' : nar ? null : 'nothing yet', side: 'r', r: 8, colour: '#BFE8FF' }];
    if (!open && fog > CLOUDY) LB.push({ at: [0.06, -0.06, 0.29], text: 'a cloud', sub: nar ? null : 'tiny drops of liquid water', side: 'r', r: 40 }); if (!nar) { LB.push({ at: [-0.45, 0.02, 0.26], text: 'the water’s skin, magnified', sub: 'molecules leaving and coming back', side: 't' }); if (!open && C.film > 0.4) LB.push({ at: [-0.05, -BOX.d / 2, lidZ(-0.05) - 0.004], text: C.Tl < p.room - 3 ? 'drops under the cold lid' : 'drops under the lid', side: 'b' }); if (C.wall > 1) LB.push({ at: [BOX.w / 2, -0.06, 0.22], text: 'running down the glass', sub: C.wall.toFixed(0) + ' g of water', side: 'r' }); }
    G.labels(g, S, LB); G.handle(g, S, [PX - 0.055, -0.135, 0.031], 'power'); if (p.lid === 'ice') G.handle(g, S, [-0.23, -0.10, lidZ(-0.23) + 0.03], 'lid');
    const cool = C.Tw < p.room - 0.5;
    K0.header(g, C.t < 1 ? (p.salt ? 'Salty water' : 'Water') + ' at ' + C.Tw.toFixed(0) + ' °C in a glass tank, ' + (open ? 'with no lid' : 'under a lid at ' + C.Tl.toFixed(0) + ' °C') : C.drip > 0.5 && C.drip > 0.05 * C.evap ? 'Rain in a box: ' + C.drip.toFixed(1) + ' mL of fresh water has dripped out of ' + (p.salt ? 'salty water' : 'the cloud') : open ? (cool ? 'Leaving with the vapour goes heat: the water has cooled to ' + C.Tw.toFixed(1) + ' °C' : 'With no lid the vapour drifts off into the room: ' + C.evap.toFixed(1) + ' g gone') : fog > CLOUDY ? (cold || C.Tl < C.Ta - 3 ? 'A cloud has formed: the cold lid chills the damp air, and vapour it cannot hold turns into drops' : 'Steam from the warm dish has overfilled the air: a thick cloud, but the lid is hardly colder, so little rains out') : C.film > 0.3 ? 'Vapour is turning back to water on the lid, too thinly to drip yet' : rh > 97 ? 'The air is full: it cannot hold any more vapour' : 'Water is leaving the dish as invisible vapour: ' + (C.E * 3600).toFixed(0) + ' g each hour',
      minSay(C.t) + ' gone · 2 minutes pass each second · ' + C.evap.toFixed(1) + ' g has evaporated' + (C.drip > 0.5 ? ' · the salt stays in the dish' : '') + (cold && fog > CLOUDY ? ' · the cold lid keeps turning vapour back into water' : ''));
  }

  /* ---------- 3 · one storm, two soils ---------- */
  const PIV = 0.60, ZP = 0.29, ZN = 0.93;                       // each tray turns about its outer lip, at x = ±PIV
  const RUNT = [0.17, 0.20, 0.315], DEEPT = [0.40, 0.15, 0.185], TT = 0.003;     // the tanks: 10 litres each, enough for the hardest storm
  const soilSay = (p, b) => { const q = trayP(p, b); return q.soil === 'paved' ? 'pavement' : SOILS[q.soil].name.toLowerCase() + (q.cover === 'bare' ? '' : q.cover === 'grass' ? ' under grass' : ' under straw'); };
  function trayOf(K, p, b) {                                     // built lying level from the lip (0) inward to L; dir = +1 for A (left), −1 for B
    const T = K.T, A = window.A3_6D, q = trayP(p, b), dir = b ? -1 : 1, { L, W, depth: D } = TRAY, g = K.group({ at: [b ? PIV : -PIV, 0, ZP] }), cx = dir * L / 2, tex = A.soilTex(T, q.soil), paved = q.soil === 'paved';
    const tx = (u, v) => { const t = tex.clone(); t.repeat.set(u, v); t.needsUpdate = true; K.sc.trash.push(t); return t; };
    K.box([L, W - 0.006, D], 'matt', { in: g, at: [cx, 0, D / 2], bevel: 0, m: { color: '#FFFFFF', map: tx(2.2, 0.8), roughness: 1, bumpMap: tx(2.2, 0.8), bumpScale: 1.5 } });
    if (paved) { K.box([L, W - 0.005, D * 0.62], 'stone', { in: g, at: [cx, -0.0008, D * 0.31], bevel: 0, m: { color: '#C9BFAE' } }); }
    // steel ends and back, a glass front, a lip and a spout
    [[0.004, W + 0.006, D + 0.02, dir * L, 0, D / 2 + 0.01], [L, 0.004, D + 0.02, cx, W / 2 + 0.001, D / 2 + 0.01], [L, W + 0.006, 0.006, cx, 0, -0.003]].forEach(v => K.box([v[0], v[1], v[2]], 'steel', { in: g, at: [v[3], v[4], v[5]], bevel: 0.001 })); K.box([L, 0.003, D + 0.012], 'glass', { in: g, at: [cx, -W / 2 - 0.001, D / 2 + 0.006], bevel: 0, order: 6, m: { opacity: 0.10, side: T.FrontSide } }); [[0, -W / 2 - 0.001], [dir * L, -W / 2 - 0.001]].forEach(([x, y]) => K.box([0.010, 0.010, D + 0.022], 'steel', { in: g, at: [x, y, D / 2 + 0.010], bevel: 0.0015 })); K.box([0.004, W, D - 0.002], 'steel', { in: g, at: [0, 0, D / 2 - 0.001], bevel: 0.001 });
    K.extrude([[0, 0], [-dir * 0.055, -0.016], [-dir * 0.055, -0.020], [0, -0.006]], W * 0.9, 'steel', { in: g, at: [0, W * 0.45, D], rot: [Math.PI / 2, 0, 0] });
    // the wet soil: a darker face whose lower edge is the wetting front
    const n = 70, P = new Float32Array((n + 1) * 6), I = []; for (let i = 0; i < n; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.BufferAttribute(P, 3)); wg.setIndex(I); const wet = K.mesh(wg, new T.MeshBasicMaterial({ color: '#12222E', transparent: true, opacity: 0.50, side: T.DoubleSide, depthWrite: false }), { in: g, cast: false, receive: false, order: 4 }); wet.frustumCulled = false; const line = K.track(n + 1, '#6EC6F5', { in: g, alpha: 1 });
    const top = K.plane(L, W - 0.006, new T.MeshBasicMaterial({ color: '#0E1A22', transparent: true, opacity: 0, depthWrite: false }), { in: g, at: [cx, 0, D + 0.0006], cast: false, order: 2 }), pond = K.box([L, W - 0.008, 1], 'liquid', { in: g, bevel: 0, order: 3, m: { color: '#7FBEDD', opacity: 0.5, side: T.FrontSide } });
    const qd = new T.Quaternion(), eu = new T.Euler();
    if (q.cover === 'grass' && !paved) { const bl = new T.PlaneGeometry(0.0030, 1, 1, 4).rotateX(Math.PI / 2).translate(0, 0, 0.5), bp = bl.attributes.position; for (let i = 0; i < bp.count; i++) { const z = bp.getZ(i); bp.setX(i, bp.getX(i) * (1 - z * 0.85)); bp.setY(i, 0.22 * z * z); } bl.computeVertexNormals(); const sw = K.swarm(2600, bl, 'leaf', { in: g, m: { color: '#FFFFFF', roughness: 0.7 } }); for (let i = 0; i < 2600; i++) { eu.set((hsh(i, 1) - 0.5) * 0.5, 0, hsh(i, 2) * 6.3); qd.setFromEuler(eu); const h = 0.026 + 0.024 * hsh(i, 3); sw.at(i, dir * (0.006 + hsh(i, 4) * (L - 0.012)), (hsh(i, 5) - 0.5) * (W - 0.014), D, [1, h, h], qd); sw.tint(i, ['#6FA545', '#5A9038', '#86B857', '#A3B868'][i % 4]); } sw.done(); const roots = K.swarm(240, new T.CylinderGeometry(0.0004, 0.0002, 1, 4).rotateX(Math.PI / 2).translate(0, 0, -0.5), 'matt', { in: g, m: { color: '#E3D3AE' }, cast: false }); for (let i = 0; i < 240; i++) { eu.set(0, (hsh(i, 6) - 0.5) * 0.7, 0); qd.setFromEuler(eu); roots.at(i, dir * (0.01 + hsh(i, 7) * (L - 0.02)), -W / 2 + 0.0016, D, [1, 1, 0.018 + 0.05 * hsh(i, 8)], qd); } roots.done(); }
    if (q.cover === 'mulch' && !paved) { const sw = K.swarm(1100, new T.CylinderGeometry(0.0011, 0.0011, 1, 6), 'matt', { in: g, m: { color: '#FFFFFF', roughness: 0.8 } }); for (let i = 0; i < 1100; i++) { eu.set((hsh(i, 1) - 0.5) * 0.35, 0, hsh(i, 2) * 6.3); qd.setFromEuler(eu); sw.at(i, dir * (0.02 + hsh(i, 4) * (L - 0.04)), (hsh(i, 5) - 0.5) * (W - 0.05), D + 0.002 + 0.009 * hsh(i, 6), [1, 0.022 + 0.022 * hsh(i, 3), 1], qd); sw.tint(i, ['#D9BE74', '#C6A75A', '#E8D397', '#B8964E'][i % 4]); } sw.done(); }
    const drip = K.swarm(6, 0.0028, 'gloss', { m: { color: '#9FDCF8', roughness: 0.05 }, seg: 10 }), jet = K.swarm(26, 0.0040, 'gloss', { m: { color: '#A9DDF4', roughness: 0.05 }, seg: 10 }), sgn = b ? 1 : -1;
    g.show = (Q, th, t) => {
      g.rotation.y = -dir * th; const s = soilOf(q), fr = paved ? 0 : frontOf(Q, q) / 1000, pts = []; for (let i = 0; i <= n; i++) { const x = dir * (0.003 + i / n * (L - 0.006)), z = D - Math.min(D, fr * (0.86 + 0.28 * A.noise(i * 0.16, 3 + b * 9, 5)) + (fr > 0.001 ? 0.004 * (A.noise(i * 0.5, 8, 6) - 0.5) : 0)); P[i * 6] = x; P[i * 6 + 1] = -W / 2 + 0.0012; P[i * 6 + 2] = D; P[i * 6 + 3] = x; P[i * 6 + 4] = -W / 2 + 0.0012; P[i * 6 + 5] = z; pts.push([x, -W / 2 + 0.0006, z]); } wg.attributes.position.needsUpdate = true; wet.visible = line.visible = fr > 0.0005; line.set(pts);
      top.material.opacity = clamp(Q.F / 2 + (paved ? Q.rain : 0), 0, 1) * 0.34; pond.visible = Q.h > 0.04; pond.scale.z = Math.max(1e-4, Q.h / 1000); pond.position.set(cx, 0, D + Q.h / 2000 + 0.0007); pond.material.opacity = 0.25 + 0.4 * clamp(Q.h / 1.5, 0, 1);
      const zl = ZP + D * Math.cos(th) - 0.02, xl = sgn * (PIV + 0.058), go = clamp(Q.q / 30, 0, 1), m = Q.q > 0.05 ? Math.round(4 + 22 * go) : 0; for (let i = 0; i < m; i++) { const f = (t * 1.9 + i / m) % 1; jet.at(i, xl + sgn * 0.004 * f, (hsh(i, 3) - 0.5) * 0.02, zl - (zl - 0.03) * f * f, [0.7 + 0.5 * go, 0.7 + 0.5 * go, 1.6]); } jet.done(m);
      const dr = !paved && Q.F >= s.dth * D * 1000 - 0.01 && Q.f > 0.05, xc = (b ? 1 : -1) * (PIV - L / 2 * Math.cos(th)), zc = ZP + L / 2 * Math.sin(th) - 0.008; for (let i = 0; i < 6; i++) { const f = (t * 1.4 + i / 6) % 1; drip.at(i, xc + (i - 2.5) * 0.006, 0, zc - (zc - 0.05) * f * f, 1); } drip.done(dr ? 6 : 0);
    };
    return g;
  }
  function drawRain(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_6D, th = p.slope * Math.PI / 180, raining = S.tr[0].t < p.dur * 60;
    const sc = G.scene(S, ['rain', p.soil, p.cover, p.soilB, p.coverB].join(), K => {
      const T = K.T; K.lab({ w: 1.75, d: 0.75 }); const tr = [0, 1].map(b => trayOf(K, p, b));
      // the frame, the spray bar and its valve
      [[-0.70, 0.16], [0.70, 0.16]].forEach(([x, y]) => { K.box([0.022, 0.022, ZN], 'aluminium', { at: [x, y, ZN / 2], bevel: 0.002 }); K.box([0.06, 0.09, 0.012], 'castIron', { at: [x, y + 0.012, 0.006], bevel: 0.002 }); }); K.box([1.44, 0.022, 0.022], 'aluminium', { at: [0, 0.16, ZN], bevel: 0.002 }); K.rod([-0.66, 0, ZN - 0.03], [0.66, 0, ZN - 0.03], 0.009, 'copper'); [-0.6, 0, 0.6].forEach(x => K.rod([x, 0.16, ZN - 0.01], [x, 0, ZN - 0.028], 0.0045, 'aluminium'));
      const noz = [-0.55, -0.40, -0.25, 0.25, 0.40, 0.55]; noz.forEach(x => { K.cyl(0.008, 0.02, 'brass', { at: [x, 0, ZN - 0.056] }); K.lathe([[0, 0], [0.012, 0], [0.006, 0.012], [0, 0.012]], 'brass', { at: [x, 0, ZN - 0.066] }); }); K.cable([[0, 0, ZN - 0.02], [0.02, 0.06, ZN + 0.03], [0.05, 0.19, ZN - 0.1], [0.06, 0.22, 0.4], [0.05, 0.25, 0.115]], '#3C4A58', { r: 0.007 }); K.box([0.13, 0.10, 0.09], 'plastic', { at: [0.05, 0.27, 0.047], m: { color: '#2E6A8E' }, bevel: 0.008 }); K.cyl(0.032, 0.07, 'steel', { at: [0.05, 0.215, 0.05], dir: [0, -1, 0] }); K.cyl(0.011, 0.025, 'brass', { at: [0.05, 0.25, 0.09] }); const wh = K.group({ at: [0, -0.022, ZN - 0.03] }); K.mesh(new T.TorusGeometry(0.024, 0.0042, 12, 40).rotateX(Math.PI / 2), 'gloss', { in: wh, m: { color: '#C8323C' } }); [0, 1, 2].forEach(i => { const a = i * TAU / 6; K.rod([-Math.cos(a) * 0.022, 0, -Math.sin(a) * 0.022], [Math.cos(a) * 0.022, 0, Math.sin(a) * 0.022], 0.0022, 'gloss', { in: wh, m: { color: '#C8323C' } }); }); K.rod([0, 0.022, 0], [0, -0.004, 0], 0.006, 'brass', { in: wh });
      const drops = [-1, 1].map(q => A.rain(K, 340, { at: [q * (PIV - TRAY.L / 2), 0], w: TRAY.L * 0.96, d: TRAY.W * 0.9, z1: ZN - 0.07, z0: ZP, len: 0.034, r: 0.0013, alpha: 0.85 }));
      // each tray's props, the big beaker for what runs off, the small one for what drains through
      const jars = [-1, 1].map(q => { [-0.085, 0.085].forEach(y => { K.cyl(0.0065, ZP - 0.004, 'chrome', { at: [q * (PIV - 0.012), y, 0] }); K.cyl(0.017, 0.006, 'castIron', { at: [q * (PIV - 0.012), y, 0] }); }); K.rod([q * (PIV - 0.012), -0.1, ZP - 0.008], [q * (PIV - 0.012), 0.1, ZP - 0.008], 0.005, 'chrome'); const scale = (len, h, per, at) => A.plate(K, len, h, (x, W, H) => { x.fillStyle = '#F4F7F9'; x.font = '700 ' + W * 0.30 + 'px "IBM Plex Sans",sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'left'; for (let v = 0; v <= 10; v++) { const y = H - v * per / h * H; if (y < 6) break; x.fillRect(0, y - 3, W * (v % 2 ? 0.20 : 0.34), 6); if (v && v % 2 === 0) x.fillText(String(v), W * 0.42, y); } }, { at, rot: [Math.PI / 2, 0, 0], px: 256 }); const rx = q * (PIV + 0.005 + RUNT[0] / 2), dx = q * (PIV - TRAY.L / 2 - 0.01); scale(0.055, RUNT[2] - 0.01, 0.001 / (RUNT[0] * RUNT[1]), [rx - RUNT[0] / 2 + 0.032, -RUNT[1] / 2 - 0.0022, TT + (RUNT[2] - 0.01) / 2]); return { q, run: K.tank(RUNT[0], RUNT[1], RUNT[2], { at: [rx, 0, 0], base: '#48545E' }), deep: K.tank(DEEPT[0], DEEPT[1], DEEPT[2], { at: [dx, 0, 0], base: '#48545E' }), prop: K.cyl(0.007, 1, 'chrome', { at: [q * 0.135, 0, 0], bevel: 0 }) }; });
      const m = K.meter('RAIN, MM AN HOUR', { at: [0, -0.15, 0], w: 0.21, h: 0.115 });
      return s => {
        const a = s.p.slope * Math.PI / 180, on = s.tr[0].t > 0 && s.tr[0].t < s.p.dur * 60; tr.forEach((q, b) => q.show(s.tr[b], a, s.ta)); drops.forEach((d, b) => d.step(s.ta, on ? Math.sqrt(s.p.rate / 100) : 0, 1.7, 0, (x, y) => ZP + TRAY.depth * Math.cos(a) + (PIV - Math.abs(x)) * Math.tan(a))); wh.rotation.y = -s.p.rate / 100 * 5;
        jars.forEach((j, b) => { const lit = s.tr[b].run * TRAY.L * TRAY.W, dl = s.tr[b].deep * TRAY.L * TRAY.W; j.run.fill(TT + lit / 1000 / (RUNT[0] * RUNT[1]), (b ? s.p.soilB : s.p.soil) !== 'paved' ? '#A88A62' : '#6FA8C4', 0.55); j.deep.fill(TT + dl / 1000 / (DEEPT[0] * DEEPT[1]), '#6FC3EE', 0.5); const l = (TRAY.L - 0.035) * Math.cos(a), z = ZP + (TRAY.L - 0.035) * Math.sin(a) - 0.006; j.prop.position.x = j.q * (PIV - l); j.prop.scale.z = z; });
        m.show(on ? String(s.p.rate) : '0', 'mm/h', '#8FD0FF', on ? minSay(s.tr[0].t) + ' of ' + s.p.dur + ' min' : s.tr[0].t > 0 ? 'the storm is over' : 'not raining yet');
      };
    }, { focus: [0, 0, 0.35], radius: 0.9, light: [-0.4, -0.75, 1.1], frame: [[-0.77, -0.17, 0], [0.77, 0.12, 0.94]], view: { theta: -1.57, phi: 0.22 } });
    G.draw(g, S, sc, { bg: BG });
    const nar = g.w < K0.NARROW, L2 = b => S.tr[b].run * TRAY.L * TRAY.W, zt = x => ZP + TRAY.depth + (PIV - Math.abs(x)) * Math.sin(th), LB = [0, 1].flatMap(b => { const q = b ? 1 : -1, T0 = S.tr[b], x = q * 0.33, Fr = frontOf(T0, trayP(p, b)); return [{ at: [q * 0.42, -0.10, zt(0.42) - 0.02], text: (b ? 'B  ' : 'A  ') + soilSay(p, b), sub: nar ? null : (T0.F + T0.deep).toFixed(1) + ' mm has soaked in', side: 't', r: 14 }, { at: [q * (PIV + 0.10), -0.10, Math.max(0.03, L2(b) * 0.029)], text: 'ran off ' + L2(b).toFixed(2) + ' L', side: nar ? 't' : 'b', r: nar ? 4 : 14 }, !nar && Fr > 4 && trayP(p, b).soil !== 'paved' ? { at: [x, -0.10, zt(x) - Fr / 1000 - 0.002], text: Fr > 159.9 ? 'wet right through' : 'wet down to ' + (Fr / 10).toFixed(1) + ' cm', side: 'b', colour: '#A9DDF8' } : null, T0.deep > 0.05 || !nar && trayP(p, b).soil !== 'paved' ? { at: [q * (PIV - TRAY.L / 2), -0.075, nar ? 0.01 : 0.03], text: nar ? 'drained ' + (T0.deep * TRAY.L * TRAY.W).toFixed(2) + ' L' : 'to the groundwater', sub: nar ? null : (T0.deep * TRAY.L * TRAY.W).toFixed(2) + ' L', side: 'b', r: nar ? 0 : 0, colour: '#A9DDF8' } : null].filter(Boolean); });
    G.labels(g, S, LB); G.handle(g, S, [0, -0.03, ZN - 0.03], 'valve'); G.handle(g, S, [PIV - (TRAY.L - 0.01) * Math.cos(th), -0.11, ZP + (TRAY.L) * Math.sin(th) + 0.02], 'tilt');
    const [a, b] = S.tr, share = q => q.rain > 0 ? 100 * q.run / q.rain : 0, d = Math.abs(a.run - b.run) < 0.05 * Math.max(0.5, a.rain), more = a.run > b.run ? 0 : 1;
    K0.header(g, a.rain < 0.3 ? 'The same rain is about to fall on both trays' : a.run < 0.05 && b.run < 0.05 && Math.max(a.h, b.h) > 0.15 ? 'Water is standing on ' + (a.h > 0.15 && b.h > 0.15 ? 'both trays' : a.h > b.h ? 'A, ' + soilSay(p, 0) : 'B, ' + soilSay(p, 1)) + ': the rain comes faster than the soil can take it' : a.run < 0.05 && b.run < 0.05 ? (Math.max(a.deep, b.deep) > 0.05 ? 'Rain has soaked right through ' + (a.deep > b.deep ? 'A, ' + soilSay(p, 0) : 'B, ' + soilSay(p, 1)) + ', and drains out below' : raining ? 'So far every drop is soaking in on both sides' : 'The storm is over, and both soils took all of it') : d ? 'Both trays shed the same: ' + share(a).toFixed(0) + ' % of the rain has run off' : (more ? 'B, ' : 'A, ') + soilSay(p, more) + ', has shed ' + share(S.tr[more]).toFixed(0) + ' % of the rain; ' + (more ? 'A, ' : 'B, ') + soilSay(p, 1 - more) + ', ' + share(S.tr[1 - more]).toFixed(0) + ' %',
      minSay(a.t) + ' since the rain began · ' + a.rain.toFixed(1) + ' mm has fallen on each · 90 times faster than life · trays tilted ' + p.slope + '°');
  }

  /* ---------- 4 · two shoots, two bubbles ---------- */
  const SX = 0.285, ZC = 0.052, X0 = 0.022, ZB = 0.135, HS = 0.17, ZL = ZB + HS + 0.03, FULLW = 0.50;     // shoots at ±SX; each bubble starts at X0 and is pulled outward
  function drawTranspire(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_6D, side = p.vas === 'upper' ? 'up' : 'low', Pl = PLANTS[p.plant], num = Math.round(Pl[side] * Math.PI * 0.175 * 0.175);
    const sc = G.scene(S, ['pot', p.plant, p.area, side, p.bag, p.vas].join(), K => {
      const T = K.T; K.lab({ w: 1.5, d: 0.66 });
      const half = [-1, 1].map((q, b) => {
        // a heavy base, the upright tube, a rubber bung, the capillary running to the middle, a funnel and tap for refilling
        K.box([0.085, 0.10, 0.016], 'castIron', { at: [q * (SX + 0.004), 0.012, 0.008], bevel: 0.003 }); K.cyl(0.004, ZB + 0.02, 'chrome', { at: [q * (SX + 0.03), 0.04, 0.01] }); K.rod([q * (SX + 0.03), 0.04, ZB - 0.02], [q * SX, 0.004, ZB - 0.02], 0.003, 'chrome');
        const gl = { m: { opacity: 0.16 }, order: 5 }; K.tube([[q * SX, 0, ZB], [q * SX, 0, ZC + 0.02], [q * (SX - 0.012), 0, ZC + 0.003], [q * (SX - 0.034), 0, ZC]], 0.0062, 'glass', Object.assign({ tension: 0.3 }, gl)); K.rod([q * (SX - 0.030), 0, ZC], [q * 0.021, 0, ZC], 0.0042, 'glass', gl); K.tube([[q * 0.022, 0, ZC], [q * 0.012, 0, ZC - 0.002], [q * 0.0085, 0, ZC - 0.010], [q * 0.0085, 0, 0.012]], 0.0042, 'glass', Object.assign({ tension: 0.3 }, gl));
        const dye = { color: '#2F7FD0', opacity: 0.75, userData: { rim: 0.2 } }; K.tube([[q * SX, 0, ZB - 0.004], [q * SX, 0, ZC + 0.02], [q * (SX - 0.012), 0, ZC + 0.003], [q * (SX - 0.034), 0, ZC]], 0.0044, 'liquid', { tension: 0.3, order: 3, m: dye }); K.tube([[q * 0.021, 0, ZC], [q * 0.012, 0, ZC - 0.002], [q * 0.0085, 0, ZC - 0.010], [q * 0.0085, 0, 0.013]], 0.0026, 'liquid', { tension: 0.3, order: 3, m: dye });
        const col = [0, 1].map(() => K.cyl(1, 1, 'liquid', { dir: [q, 0, 0], bevel: 0, seg: 16, order: 3, m: dye })), bub = K.lathe([[0, 0], [0.55, 0.06], [1, 0.2], [1, 0.8], [0.55, 0.94], [0, 1]], 'gloss', { dir: [q, 0, 0], m: { color: '#FFFFFF', roughness: 0.05, emissive: '#BFE6FF', emissiveIntensity: 0.35 }, order: 4 });
        K.lathe([[0.0025, -0.012], [0.0095, -0.012], [0.0110, 0.012], [0.0028, 0.012]], 'rubber', { at: [q * SX, 0, ZB], m: { color: '#A8442E' } }); const fx = q * (SX - 0.043); K.rod([fx, 0.0, ZC], [fx, 0.028, ZC + 0.05], 0.0035, 'glass', gl); K.lathe([[0.0035, 0], [0.0035, 0.008], [0.017, 0.034], [0.017, 0.052], [0.0182, 0.052], [0.0182, 0.034], [0.0046, 0.007], [0.0046, 0]], 'glass', { at: [fx, 0.028, ZC + 0.048], order: 5, m: { opacity: 0.18 } }); K.cyl(0.0155, 0.016, 'liquid', { at: [fx, 0.028, ZC + 0.079], bevel: 0, order: 3, m: dye }); K.cyl(0.0048, 0.018, 'brass', { at: [fx - q * 0.009, 0.014, ZC + 0.026], dir: [q, 0, 0] });
        const sh = A.shoot(K, { at: [q * SX, 0, ZB], kind: p.plant, area: p.area, h: HS, turn: b ? 2.6 : 0.5 }); if (b && p.vas !== 'none') { sh.leaf.clearcoat = 1; sh.leaf.clearcoatRoughness = 0.03; sh.leaf.color.set('#FFF6CF'); sh.leaf.envMapIntensity = 1.5; }
        let bag = null, mist = null; if (b && p.bag) { bag = K.lathe([[0.012, 0], [0.05, 0.02], [0.115, 0.07], [0.128, 0.13], [0.112, 0.20], [0.06, 0.25], [0.015, 0.265], [0, 0.262]], 'glass', { at: [q * SX, 0, ZB + 0.012], order: 6, m: { opacity: 0.12, color: '#EAF6FF', userData: { rim: 0.7 } } }); K.lathe([[0.010, 0], [0.013, 0.004], [0.012, 0.010], [0.009, 0.012]], 'rubber', { at: [q * SX, 0, ZB + 0.010], m: { color: '#C89A3C' } }); mist = K.swarm(420, 0.0021, 'liquid', { m: { color: '#E8F8FF', opacity: 0.7, userData: { rim: 0.8 } }, seg: 8, order: 7 }); for (let i = 0; i < 420; i++) { const a = hsh(i, 1) * TAU, z = 0.03 + 0.2 * hsh(i, 2), r = 0.127 * Math.sqrt(Math.max(0.02, 1 - Math.pow((z - 0.13) / 0.14, 2))) * 0.985; mist.at(i, q * SX + Math.cos(a) * r, Math.sin(a) * r, ZB + 0.012 + z, 0.5 + 0.9 * hsh(i, 3)); } }
        // the leaf's skin under a microscope, stood up behind the scale
        const mx = q * 0.094, r = 0.080, st = A.stomata(K, { at: [mx, 0.05, 0.225], rot: [Math.PI / 2 - 0.12, 0, 0], r, n: num }); K.cyl(0.005, 0.15, 'aluminium', { at: [mx, 0.065, 0] }); K.cyl(0.03, 0.006, 'castIron', { at: [mx, 0.065, 0] }); K.keep(K.group({ at: [mx, 0.05, 0.225] }), 2 * r, 0.01, 2 * r); A.plate(K, 0.176, 0.026, (x, W, H) => { x.fillStyle = '#171D27'; x.beginPath(); x.roundRect(0, 0, W, H, 26); x.fill(); x.fillStyle = b ? '#FFC9A8' : '#E7EDFB'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 ' + H * 0.62 + 'px "IBM Plex Sans",sans-serif'; x.fillText((b ? 'B' : 'A') + ' · ' + (side === 'up' ? 'top of leaf' : 'under the leaf') + ', ×400', W / 2, H * 0.54, W * 0.94); }, { at: [mx, 0.036, 0.132], rot: [Math.PI / 2 - 0.12, 0, 0] });
        const m = K.meter(b ? 'B · TREATED SHOOT' : 'A · PLAIN SHOOT', { at: [q * 0.315, -0.135, 0], rot: [0, 0, -q * 0.12], w: 0.158, h: 0.086 }); return { q, b, col, bub, sh, bag, mist, st, m };
      });
      K.beaker(0.021, 0.036, { at: [0, 0, 0.001], scale: false }).fill(0.027, '#2F7FD0', 0.65);     // both tubes draw from this beaker; a bubble let into each marks how fast
      // the scale: millimetres outward from the middle, both ways
      K.box([FULLW, 0.006, 0.060], 'plastic', { at: [0, 0.0078, ZC], m: { color: '#EDEFEE' }, bevel: 0.001 }); [-0.19, 0.19].forEach(x => K.box([0.02, 0.05, 0.012], 'castIron', { at: [x, 0.02, 0.006], bevel: 0.002 }));
      A.plate(K, FULLW, 0.056, (x, W, H) => { const mm = W / 1000 / FULLW; x.fillStyle = '#1B232D'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i <= 200; i += 2) [-1, 1].forEach(q => { const u = W / 2 + q * (X0 * 1000 + i) * mm, l = i % 20 === 0 ? 0.24 : i % 10 === 0 ? 0.16 : 0.09; x.fillRect(u - 1, H * 0.70, 2, H * l * 0.9); if (i % 40 === 0) { x.font = '700 ' + H * 0.24 + 'px "IBM Plex Sans",sans-serif'; x.fillText(i ? i : '0 mm', u, H * 0.20); } }); x.font = '700 ' + H * 0.18 + 'px "IBM Plex Sans",sans-serif'; }, { at: [0, 0.0045, ZC], rot: [Math.PI / 2, 0, 0], px: 2048 });
      // the grow light on its two cords, and a fan
      const lamp = K.group(); K.box([0.72, 0.13, 0.020], 'aluminium', { in: lamp, at: [0, 0, 0.012], bevel: 0.003 }); const led = K.box([0.70, 0.11, 0.003], 'glow', { in: lamp, at: [0, 0, 0.0005], bevel: 0, m: { color: '#FFF3DC' }, cast: false }), glow = K.lamp('#FFE9C4', 0, { in: lamp, at: [0, 0, -0.05] }), glow2 = K.lamp('#FFE9C4', 0, { in: lamp, at: [0.26, 0, -0.05] }), glow3 = K.lamp('#FFE9C4', 0, { in: lamp, at: [-0.26, 0, -0.05] }); const posts = [-0.40, 0.40].map(x => { K.box([0.05, 0.12, 0.012], 'castIron', { at: [x, 0.09, 0.006], bevel: 0.002 }); K.rod([x, 0.09, 0.012], [x * 0.88, 0.05, 0.012], 0.0035, 'aluminium', { in: lamp }); return K.cyl(0.006, 1, 'aluminium', { at: [x, 0.09, 0], bevel: 0 }); }), fans = [-1, 1].map(q => A.fan(K, { at: [q * (SX + 0.055), 0.17, 0], h: 0.235, r: 0.052 }));
      return s => {
        const on = s.p.lamp, I = lightOf(s.p); lamp.position.z = ZL + s.p.lampD / 100; led.material.color.set(on ? '#FFF6E4' : '#5A5F66'); [glow, glow2, glow3].forEach(l => { l.intensity = on ? 0.22 : 0; }); posts.forEach(m => { m.scale.z = lamp.position.z + 0.03; }); fans.forEach(f => f.spin(s.p.wind, s.ta)); const bore = s.p.bore / 1000 * 3.6;
        half.forEach(h => { const Q = s.pt[h.b], x = X0 + Math.min(CAP.len, Q.x), len = 0.005, end = SX - 0.032, q = h.q; h.bub.position.set(q * (x - len / 2), 0, ZC); h.bub.scale.set(bore * 1.15, bore * 1.15, len); h.col[0].position.set(q * 0.0205, 0, ZC); h.col[0].scale.set(bore, bore, Math.max(1e-4, x - len / 2 - 0.0205)); h.col[1].position.set(q * (x + len / 2), 0, ZC); h.col[1].scale.set(bore, bore, Math.max(1e-4, end - x - len / 2)); s['bx' + h.b] = q * x;
          const L = Q.L, v = Q.Q / (Math.PI * Math.pow(s.p.bore / 1000, 2)) * 60000, jel = h.b && (s.p.vas === 'both' || s.p.vas === (side === 'up' ? 'upper' : 'lower')); h.st.show(clamp(lightOf(s.p) / (lightOf(s.p) + 200) * 1.2, 0, 1) / (1 + L.vpd / 1.6), jel, L.E * 1000 / 5, s.ta); h.m.show(Q.t > 0 ? v.toFixed(1) : '–', 'mm/min', h.b ? '#FFC98A' : '#7CF0B0', 'moved ' + Math.min(200, Q.x * 1000).toFixed(0) + ' mm');
          if (h.mist) h.mist.done(Math.round(clamp((Q.rh - 70) / 30, 0, 1) * 120 + clamp(Q.cond / 0.6, 0, 1) * 300)); });
      };
    }, { focus: [0, 0, 0.2], radius: 0.62, frame: [[-0.42, -0.16, 0], [0.42, 0.06, 0.515]], view: { theta: -1.57, phi: 0.15 } });
    G.draw(g, S, sc, { bg: BG });
    const nar = g.w < K0.NARROW, [a, b] = S.pt, treat = [p.vas !== 'none' ? 'jelly ' + { upper: 'on top', lower: 'underneath', both: 'on both sides' }[p.vas] : '', p.bag ? 'in a bag' : ''].filter(Boolean).join(', ') || 'nothing done to it', LB = [{ at: [-SX - 0.01, 0, ZB + (nar ? 0.17 : 0.12)], text: 'A  plain ' + (nar ? '' : Pl.name.toLowerCase()), side: nar ? 't' : 'l', r: nar ? 8 : 46 }, { at: [SX + 0.01, 0, ZB + (nar ? 0.17 : 0.12)], text: 'B  ' + (nar && p.vas !== 'none' ? 'jelly' : nar && p.bag ? 'bag' : treat), side: nar ? 't' : 'r', r: nar ? 8 : 46, colour: '#FFC9A8' }];
    if (!nar) LB.push({ at: [S.bx0 || -X0, -0.004, ZC - 0.020], text: 'bubble A', side: 'b' }, { at: [S.bx1 || X0, -0.004, ZC - 0.020], text: 'bubble B', side: 'b', colour: '#FFC9A8' });
    G.labels(g, S, LB); if (p.lamp) G.handle(g, S, [0.36, -0.065, ZL + p.lampD / 100 + 0.012], 'lamp');
    const A1 = Math.min(200, a.x * 1000), B1 = Math.min(200, b.x * 1000), even = Math.abs(A1 - B1) < 0.03 * Math.max(A1, B1) + 1;
    K0.header(g, a.t < 1 ? 'Two shoots, two bubbles at the starting line' : even ? 'Neck and neck: both bubbles have moved ' + A1.toFixed(0) + ' mm' : (S.over ? 'Shoot ' + (A1 > B1 ? 'A wins' : 'B wins') + ': its bubble moved ' : 'Shoot ' + (A1 > B1 ? 'A' : 'B') + ' is ahead: its bubble has moved ') + Math.max(A1, B1).toFixed(0) + ' mm, the other ' + Math.min(A1, B1).toFixed(0) + ' mm',
      (a.t < 120 ? a.t.toFixed(0) + ' s' : (a.t / 60).toFixed(1) + ' min') + ' · leaves lose water to the air and pull more up the stem, and the bubble with it · grow light ' + (p.lamp ? p.lampD + ' cm above' : 'off'));
  }

  /* ---------- 5 · the whole cycle, on a block of country ---------- */
  const LW = 3.2, LD = 1.5, SEA = 0.40;                         // 500 km × 235 km of country; heights drawn 30 times too tall
  const RY = u => 0.46 + 0.10 * Math.sin(u * 9 + 0.5) + 0.03 * Math.sin(u * 23);
  function cycleLand(K) {
    const A = window.A3_6D, sm = A.smooth, hf = (u, v) => {
      const x = u * LW, y = v * LD, coast = 0.36 + 0.03 * Math.sin(v * 7) + 0.02 * Math.sin(v * 17 + 1), sea = -0.16 * sm(coast, coast - 0.22, u) - 0.02 * sm(coast + 0.01, coast - 0.01, u), pl = 0.035 * sm(coast, coast + 0.05, u) + 0.05 * sm(coast, 0.7, u);
      const m = sm(0.58, 0.90, u), rg = A.ridge(x * 1.5 + 3.4, y * 1.5 + 2.2, 6, 11), mt = m * (0.13 + 0.62 * Math.pow(rg, 0.85)) + sm(0.5, 0.66, u) * 0.05 * A.fbm(x * 5, y * 5, 4, 2), cut = Math.abs(v - RY(u)) * LD, val = sm(coast - 0.02, coast + 0.03, u), z = sea + pl + mt, bed = 0.012 + 0.05 * sm(coast, 0.6, u) + 0.24 * sm(0.62, 0.95, u);
      return z * (1 - val) + val * (bed + (z - bed) * sm(0.012, 0.05 + 0.20 * sm(0.55, 0.8, u), cut)); };
    const tint = (u, v, z, s, n) => { const x = u * LW, y = v * LD, f = A.fbm(x * 9, y * 9, 4, 20), f2 = A.fbm(x * 40, y * 40, 2, 25), k = 0.86 + 0.28 * n; let c; if (z < 0.004) c = A.mix3([196, 178, 130], [38, 66, 78], sm(0, -0.10, z)); else { c = A.mix3([104, 128, 62], [146, 148, 82], sm(0.35, 0.65, f)); c = A.mix3(c, [70, 100, 52], sm(0.40, 0.66, f) * sm(0.03, 0.06, z) * (0.45 + 0.35 * f2)); c = A.mix3(c, [200, 184, 138], sm(0.016, 0.006, z)); c = A.mix3(c, [128, 116, 102], sm(0.9, 1.7, s)); c = A.mix3(c, [138, 128, 116], sm(0.28, 0.40, z + 0.08 * f)); c = A.mix3(c, [243, 247, 251], sm(0.35, 0.43, z + 0.10 * (f - 0.5)) * sm(3.4, 2.2, s)); } return [c[0] * k, c[1] * k, c[2] * k]; };
    const st = A.strata({ s: 0.045, len: LW, wt: u => 0.03 + 0.10 * sm(0.5, 1, u) });
    return A.land(K, { w: LW, d: LD, nx: 260, ny: 130, base: -0.37, h: hf, tint, px: 1100, grain: 9, cut: { s: st, e: st, w: st, n: st } });
  }
  const SPR = [1.34, -1.02, -0.37], stretch = g => 0.09 + 0.24 * g;     // the spring balance: where it stands, and how far the weight hangs
  /* a printed notice fixed to the cut face of the block, so that the scale is on the picture itself */
  function boardOn(K, w, h, at, lines) { K.box([w, 0.004, h], 'plastic', { at, m: { color: '#F1EFE6', roughness: 0.8 }, bevel: 0.001 }); window.A3_6D.plate(K, w, h, (x, W, H) => { x.fillStyle = '#17212E'; x.textAlign = 'center'; x.textBaseline = 'middle'; lines.forEach((t, i) => { x.font = '700 ' + H / lines.length * 0.80 + 'px "IBM Plex Sans",sans-serif'; x.fillText(t, W / 2, H * (i + 0.53) / lines.length, W * 0.97); }); }, { at: [at[0], at[1] - 0.0028, at[2]], rot: [Math.PI / 2, 0, 0], px: 2048 }); }
  /* where that notice stands on the screen, so that no label covers it */
  function boardRect(S, w, h, at) { const G = window.GL3, P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => G.at(S, [at[0] + a * w / 2, at[1], at[2] + b * h / 2])), x = P.map(q => q.x), y = P.map(q => q.y); return { x: Math.min(...x), y: Math.min(...y), w: Math.max(...x) - Math.min(...x), h: Math.max(...y) - Math.min(...y) }; }
  const PER = 10;                                               // one bead stands for 10,000 km³ of water a year
  function drawDrivers(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_6D, R = flowsNow(S), sunAt = v => { const a = Math.asin(clamp(v / 100 * 0.70, 0, 0.99)); return [-1.62, -0.2, -0.06 + 0.98 * Math.sin(a) / 0.99 + (v <= 0 ? -0.2 : 0)]; };
    const sc = G.scene(S, 'cycle', K => {
      const T = K.T, sky = K.sky({ elevation: 42, azimuth: 215, clouds: 0, haze: 0.5 }), back = A.backdrop(K), Ld = cycleLand(K), sea = A.sea(K, LW * SEA, LD, { at: [-LW / 2 + LW * SEA / 2, 0, 0], depth: { s: q => Math.max(0, -Ld.h(q * SEA, 0)), w: q => Math.max(0, -Ld.h(0, 1 - q)) }, chop: 0.22, tile: 3.2 });
      const pts = []; for (let u = 0.93; u > 0.345; u -= 0.02) pts.push([(u - 0.5) * LW, (RY(u) - 0.5) * LD]); const riv = A.river(K, Ld, pts, { w0: 0.022, w1: 0.075 });
      const tr = []; for (let i = 0; i < 1700; i++) { const u = 0.38 + 0.48 * A.hash(i, 1, 5), v = A.hash(i, 2, 5), z = Ld.h(u, v), f = A.fbm(u * LW * 6, v * LD * 6, 3, 31); if (z < 0.035 || z > 0.33 || f < 0.48 || Math.abs(v - RY(u)) < 0.03) continue; tr.push([(u - 0.5) * LW, (v - 0.5) * LD, z - 0.002, 0.045, z > 0.12 ? 0 : 1]); } const wood = A.trees(K, tr);
      // the clouds: one over the hills, one over the sea; how solid they are is how much is falling and floating
      const cu = K.group(), shape = 'vec2 q = p.xy / (sz.xy * 0.5); float r = 1.0 - dot(q, q); if (r <= 0.0 || amt < 0.02) return 0.0; return min(1.0, r * 1.7) * (0.30 + 0.80 * amt) * smoothstep(0.0, 0.04, p.z) * smoothstep(1.0, 0.25, p.z / (sz.z * (0.35 + 0.65 * r)));';
      const c1 = A.cloud(K, { at: [0.66, 0.06, 0.60], size: [1.55, 1.25, 0.40], ns: 0.60, dens: 26, land: Ld, u: { amt: 1 }, shape }), c2 = A.cloud(K, { at: [-0.86, 0.22, 0.56], size: [1.0, 0.9, 0.30], ns: 0.46, dens: 28, u: { amt: 1 }, shape });
      const r1 = A.rain(K, 420, { at: [0.62, 0.04], w: 1.05, d: 0.8, z1: 0.64, z0: 0, len: 0.045, r: 0.0013, alpha: 0.7 }), r2 = A.rain(K, 300, { at: [-0.86, 0.22], w: 0.6, d: 0.5, z1: 0.60, z0: 0, len: 0.045, r: 0.0013, alpha: 0.7 });
      // parcels of water on the move: sea to air, land to air, air to land's sky, river, spring
      const up = [[-1.30, -0.46, 0.02], [-1.05, -0.42, 0.02], [-0.72, -0.48, 0.02]].map((q, i) => A.beads(K, [q, [q[0] + 0.02, q[1] + 0.05, 0.22], [q[0] + 0.12, q[1] + 0.3, 0.44], [-0.80, 0.12, 0.62]], 30, 0.0145, '#F4FBFF', { jit: 0.13 })), et = A.beads(K, [[-0.12, -0.40, 0.10], [-0.08, -0.36, 0.25], [0.12, -0.14, 0.46], [0.42, 0.0, 0.64]], 20, 0.0145, '#A5EE74', { jit: 0.12 }), wind = A.beads(K, [[-0.70, 0.10, 0.74], [-0.2, 0.05, 0.86], [0.3, 0.02, 0.84], [0.62, 0.02, 0.74]], 12, 0.0145, '#E9F3FC', { jit: 0.05 });
      const rb = A.beads(K, riv.path.filter((q, i) => i % 6 === 0).map(q => [q[0], q[1], q[2] + 0.012]), 12, 0.0145, '#3FA9F0'), gw = A.beads(K, [[1.3, -0.753, 0.02], [0.7, -0.753, -0.06], [0.0, -0.753, -0.085], [-0.42, -0.753, -0.055]], 10, 0.0105, '#7FD0FF');
      const halo = (() => { const h = new T.Sprite(new T.SpriteMaterial({ map: K.tex.puff(), color: '#FFE9AE', transparent: true, depthWrite: false })); h.scale.setScalar(0.42); h.renderOrder = 1; K.root.add(h); return h; })(), disc = K.sphere(0.062, 'glow', { m: { color: '#FFF6D8' }, cast: false }), green = new T.Color('#FFFFFF'), dry = new T.Color('#D9B987'); boardOn(K, 1.62, 0.155, [-0.77, -LD / 2 - 0.004, -0.285], ['one bead = 10,000 km³ of water a year', 'heights are drawn 30 times too tall']);
      // a kilogram on a spring: how hard gravity pulls. Pull it down for more, lift it for less
      const sp = K.group({ at: SPR }); K.box([0.26, 0.20, 0.022], 'castIron', { in: sp, at: [0, 0.05, 0.011], bevel: 0.006 }); K.cyl(0.011, 0.80, 'steel', { in: sp, at: [0, 0.11, 0.02] }); K.rod([0, 0.11, 0.80], [0, 0, 0.80], 0.009, 'steel', { in: sp }); const helix = []; for (let i = 0; i <= 160; i++) { const a = i / 160; helix.push([Math.cos(a * TAU * 10) * 0.026, Math.sin(a * TAU * 10) * 0.026, -a]); } const coil = K.tube(helix, 0.0055, 'chrome', { in: sp, at: [0, 0, 0.79], steps: 500, seg: 6 }), kg = K.group({ in: sp }); K.lathe([[0, 0], [0.060, 0], [0.064, 0.006], [0.064, 0.085], [0.056, 0.095], [0.016, 0.105], [0.012, 0.13], [0, 0.13]], 'iron', { in: kg, at: [0, 0, -0.13] }); const plaq = A.plate(K, 0.10, 0.05, (x, W, H) => { x.fillStyle = '#F2F5F7'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * 0.8 + 'px "IBM Plex Sans",sans-serif'; x.fillText('1 kg', W / 2, H * 0.55); }, { in: kg, at: [0, -0.0655, -0.085], rot: [Math.PI / 2, 0, 0], px: 256 }); K.box([0.115, 0.008, 0.52], 'plastic', { in: sp, at: [-0.140, 0.10, 0.42], m: { color: '#EEF1F2' }, bevel: 0.002 }); A.plate(K, 0.115, 0.52, (x, W, H) => { x.fillStyle = '#1B232D'; x.textBaseline = 'middle'; x.font = '700 ' + W * 0.44 + 'px "IBM Plex Sans",sans-serif'; [0, 0.5, 1, 1.5].forEach(v => { const y = (0.68 - (0.79 - 0.13 - stretch(v))) / 0.52 * H; x.fillRect(W * 0.74, y - 3, W * 0.26, 6); x.textAlign = 'right'; x.fillText(String(v), W * 0.68, y); }); }, { in: sp, at: [-0.140, 0.0955, 0.42], rot: [Math.PI / 2, 0, 0], px: 256 });
      let ph = 0, pr = 0, last = 0;
      return s => {
        const o = worldOpts(s.p), W = s.w, q = flowsNow(s), el = s.p.sun <= 0 ? -13 : Math.asin(clamp(o.sun * 0.70, 0, 0.99)) * 180 / Math.PI, a = sunAt(s.p.sun), dt = Math.max(0, s.rot - last); last = s.rot; ph += dt * 0.20; pr += dt * 0.12 * Math.sqrt(o.grav); if (dt < 0) ph = pr = 0;
        sky.sun(el, 212); halo.position.set(a[0], a[1], a[2]); disc.position.set(a[0], a[1], a[2]); halo.visible = disc.visible = s.p.sun > 0; halo.material.opacity = 0.35 + 0.6 * clamp(o.sun, 0, 1); const lite = 0.16 + 0.84 * clamp((el + 6) / 26, 0, 1); back.set(clamp((el + 7) / 30, 0, 1)); K.sc.scene.environmentIntensity = Math.max(0.24, K.sc.scene.environmentIntensity);
        const wet = clamp(q.P / 486, 0, 1.2), full = clamp((W.air / W0.air - 1) / 0.9, 0, 1), am = clamp(W.air / W0.air, 0, 1);     // the clouds are as large as the water held in the air
        const thick = 1 + 0.25 * full; [c1, c2].forEach((c, i) => { c.u.amt = am * thick * (i ? 0.62 : 1); c.visible = am > 0.02; c.sunTo(sky.dir); c.u.lit.setRGB(lite, lite, lite * 1.0); c.u.shd.setRGB(0.55 * lite, 0.61 * lite, 0.70 * lite); c.drift(s.rot * 0.012, 0, 0); });
        r1.step(s.rot, wet * 0.9, 0.55 * Math.sqrt(Math.max(0.05, o.grav)), 0.05, Ld.z); r2.step(s.rot, wet * 0.8, 0.55 * Math.sqrt(Math.max(0.05, o.grav)), 0.05);
        up.forEach((b, i) => b.run(ph + i * 0.31, q.Eo / PER / 3 / 30)); et.run(ph, q.ET / PER / 20); wind.run(ph * 0.8, q.P > 1 ? 40 / PER * (q.P / 486) / 12 : 0); rb.run(pr, (q.river + q.iceOut) / PER / 12); gw.run(pr * 0.4, q.base > 0.5 ? 2 / 10 : 0);
        coil.scale.z = stretch(o.grav); kg.position.z = 0.79 - stretch(o.grav);
        sea.step(s.rot * (o.sun > 0 ? 1 : 0.4)); riv.step(pr, 2.4); riv.material.opacity = 0.25 + 0.65 * clamp(q.river / 37.5, 0, 1); const so = clamp(W.soil / W0.soil, 0, 1); Ld.top.material.color.copy(dry).lerp(green, Math.pow(so, 0.6)); wood.visible = s.p.plants > 0; wood.children.forEach(m => { m.count = Math.round((m.userData.n || (m.userData.n = m.count)) * Math.min(1, s.p.plants / 100)); });
      };
    }, { radius: 1.9, focus: [0, 0, 0.1], frame: [[-1.64, -0.95, -0.34], [1.58, 0.5, 0.84]], view: { theta: -1.66, phi: 0.30 }, frameN: [[-1.60, -0.9, -0.34], [1.52, 0.4, 0.84]] });
    G.draw(g, S, sc, {});
    const nar = g.w < K0.NARROW, W = S.w, f0 = v => v >= 100 ? v.toFixed(0) : v >= 0.05 ? v.toFixed(1) : '0', LB = [{ at: [-1.12, -0.44, 0.12], text: (nar ? 'up from the sea  ' : 'rises from the sea  ') + f0(R.Eo), side: 'b', colour: '#F4FBFF' }, { at: [-0.72, 0.22, 0.44], text: (nar ? 'rain on the sea  ' : 'rain back on the sea  ') + f0(R.Po), side: 't', colour: '#CFE6FF', r: 6 }, { at: [0.80, -0.1, 0.52], text: 'rain and snow on land  ' + f0(R.Pl), side: 't', colour: '#CFE6FF' }, { at: [0.02, -0.28, 0.32], text: 'plants and soil  ' + f0(R.ET), side: 't', colour: '#C4F0A0' }, { at: [-0.32, (RY(0.40) - 0.5) * LD, 0.03], text: 'rivers  ' + f0(R.river), sub: nar ? null : 'back to the sea', side: 'b', colour: '#9FD4FF' }, nar && R.iceOut < 0.05 ? null : { at: [1.18, 0.0, 0.42], text: 'ice to the sea  ' + f0(R.iceOut), side: 'r', colour: '#E9F3FC' }, { at: [0.45, -0.753, -0.07], text: 'springs  ' + f0(R.base), sub: nar ? null : 'counted in the rivers', side: 't', colour: '#BFE8FF' }];
    if (!nar) LB.push({ at: [-0.86, 0.0, 0.70], text: 'held in the air: ' + f0(W.air) + ' thousand km³', side: 't', colour: '#E9F3FC' }, { at: [SPR[0], SPR[1], SPR[2] + 0.03], text: 'gravity  ' + p.grav.toFixed(2) + ' × Earth’s', side: 'b' }); else LB.push({ at: [SPR[0], SPR[1], SPR[2] + 0.03], text: 'gravity ' + p.grav.toFixed(1), side: 'b', r: 2 });
    G.labels(g, S, LB, { avoid: [boardRect(S, 1.62, 0.155, [-0.77, -LD / 2 - 0.004, -0.285])] }); const h = sunAt(Math.max(3, p.sun)); if (p.test === 'sun' || p.sun !== 100) G.handle(g, S, h, 'sun', { r: 17 }); if (p.test === 'grav' || p.grav !== 1) G.handle(g, S, [SPR[0], SPR[1] - 0.066, SPR[2] + 0.79 - stretch(p.grav) + 0.03], 'grav', { r: 14 });
    const mo = v => ageSay(Math.max(0, v)), since = W.t - S.since, base = R.river > 0 ? 100 * R.base / R.river : 0;
    K0.header(g, fresh(S) && (p.grav <= 0.05 || p.sun <= 5) ? (p.grav <= 0.05 && p.sun <= 5 ? 'Sunlight and gravity have both just been taken away' : p.sun <= 5 ? 'The Sun has just been switched off' : 'Gravity has just been taken away') : p.grav <= 0.05 && p.sun <= 5 ? 'No sunlight and no gravity: nothing rises, nothing falls, and the water cycle has stopped' : p.grav <= 0.05 ? (S.driftT != null && W.t - S.driftT > 0.12 ? 'No gravity: nothing falls, the rivers stand still, and the air has filled until no more can rise' : 'No gravity: water still rises, but nothing comes down') : p.sun <= 5 ? (R.P < 5 ? 'No sunlight: the rain has stopped. The rivers still run at ' + (R.river / 0.375).toFixed(0) + ' %, on water stored in lakes and the ground' : 'The Sun is off: nothing rises now, and the rain is running out') : Math.abs(p.sun - 100) < 1 && Math.abs(p.grav - 1) < 0.01 && p.plants === 100 ? 'The Sun lifts 486 thousand km³ of water a year, and gravity brings it back' : 'Now ' + (R.Eo + R.ET).toFixed(0) + ' thousand km³ rise each year and ' + R.P.toFixed(0) + ' fall (today: 486)',
      'numbers in thousand km³ a year · ' + mo(since) + (S.touched ? ' since your last change' : ' since you began') + ' · heights drawn 30 times too tall');
  }

  /* ---------- 6 · dye in a lake ---------- */
  const RW = 3.0, RD = 1.7, GATE = [0.80, 0.42];
  /* a smooth course through a few points: the land is cut along it and the water laid along the same line */
  function course(P, n) { const o = [], at = i => P[clamp(i, 0, P.length - 1)]; for (let s0 = 0; s0 < P.length - 1; s0++) for (let k = 0; k < n; k++) { const t = k / n, a = at(s0 - 1), b = at(s0), c = at(s0 + 1), d = at(s0 + 2), f = i => 0.5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t * t + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t * t * t); o.push([f(0), f(1)]); } o.push(P[P.length - 1]); return o; }
  const FALLX = -1.16;                                          // where the river out leaves the block, over its front edge
  function lakeLand(K, closed) {
    const A = window.A3_6D, sm = A.smooth, IN = course([[1.5, 0.30], [1.30, 0.36], [1.05, 0.36], [0.80, 0.42], [0.64, 0.30], [0.50, 0.12], [0.34, -0.10], [0.16, -0.30]], 8), OUT = course([[-0.62, -0.30], [-0.84, -0.28], [-1.02, -0.36], [-1.10, -0.56], [FALLX, -0.86]], 8), dPoly = (P, x, y) => { let d = 9; for (let i = 0; i < P.length - 1; i++) { const [a, b] = P[i], [c, e] = P[i + 1], t = clamp(((x - a) * (c - a) + (y - b) * (e - b)) / ((c - a) * (c - a) + (e - b) * (e - b)), 0, 1); d = Math.min(d, Math.hypot(x - a - t * (c - a), y - b - t * (e - b))); } return d; };
    const rr = (x, y) => { const X = x / 0.92, Y = (y + 0.38) / 0.78, a = Math.atan2(Y, X); return Math.hypot(X, Y) / (1 + 0.09 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7 + 2)); };
    const hf = (u, v) => { const x = (u - 0.5) * RW, y = (v - 0.5) * RD, r = rr(x, y), back = sm(0.15, 0.85, y), hill = closed ? 0.62 : 0.26, bowl = -0.26 * Math.pow(clamp(1 - r, 0, 1), 0.6), rise = 0.03 + sm(1, 1.7, r) * (0.05 + (closed ? 0.03 : 0.10) * A.fbm(x * 3 + 7, y * 3 + 2, 4, 3)) + back * hill * Math.pow(A.ridge(x * 1.6 + 4, y * 1.8 + 7, 5, closed ? 61 : 33), closed ? 1 : 1.3); let z = r < 1 ? bowl : lerp0(0, rise, sm(1, 1.12, r)); const d = Math.min(dPoly(IN, x, y), closed ? 9 : dPoly(OUT, x, y)); if (r > 0.97) z = Math.min(z, 0.004 + Math.max(0, d - 0.058) * 0.42); return z; };
    const tint = (u, v, z, s, n) => { const x = (u - 0.5) * RW, y = (v - 0.5) * RD, f = A.fbm(x * 8, y * 8, 4, 20), f2 = A.fbm(x * 34, y * 34, 2, 25), k = 0.86 + 0.28 * n; let c; if (closed) { c = A.mix3([150, 136, 100], [176, 160, 122], f); c = A.mix3(c, [112, 118, 78], sm(0.5, 0.62, f2) * sm(0.015, 0.04, z) * 0.8); c = A.mix3(c, [226, 220, 204], sm(0.03, 0.004, z)); c = A.mix3(c, [120, 108, 98], sm(0.8, 1.6, s)); c = A.mix3(c, [244, 247, 250], sm(0.30, 0.40, z + 0.1 * (f - 0.5)) * sm(3.2, 2, s)); } else { c = A.mix3([98, 126, 58], [148, 152, 86], sm(0.35, 0.65, f)); c = A.mix3(c, [66, 96, 50], sm(0.40, 0.66, f) * (0.45 + 0.35 * f2)); c = A.mix3(c, [206, 190, 146], sm(0.012, 0.004, z)); c = A.mix3(c, [120, 112, 98], sm(1.1, 1.9, s)); } if (z < 0.002) c = A.mix3(closed ? [222, 214, 196] : [186, 168, 126], [92, 92, 78], sm(0, -0.2, z)); return [c[0] * k, c[1] * k, c[2] * k]; };
    const st = A.strata({ s: 0.045, len: RW, wt: () => 0.05, wet: 0.6 }); return { L: A.land(K, { w: RW, d: RD, nx: 230, ny: 130, base: -0.42, h: hf, tint, px: 1100, grain: 9, cut: { s: st, e: st, w: st, n: st } }), IN, OUT, rr };
  }
  const lerp0 = (a, b, t) => a + (b - a) * t;
  const lakeZ = v => v >= 1 ? 0.014 * Math.min(1, (v - 1) / 2) : -0.24 * Math.pow(1 - v, 0.75);      // how the surface stands when the lake holds v of its normal water
  function drawResidence(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_6D, Lk = LAKES[p.lake], L = S.lk, F = lakeFlow(L, p);
    const sc = G.scene(S, 'lake' + !!Lk.closed, K => {
      const T = K.T, sky = K.sky({ elevation: 44, azimuth: 212, clouds: 0.35, haze: 0.5 }), back = A.backdrop(K), Q = lakeLand(K, !!Lk.closed), Ld = Q.L, wm = A.water(K, { tile: 7, ar: 0.6, chop: 0.13, m: { color: '#2C7FA6', opacity: 0.80, envMapIntensity: 1.5, roughness: 0.10 } }), top = K.mesh(new T.PlaneGeometry(2.2, 1.55), wm, { at: [0, -0.07, 0], order: 3, cast: false });
      // the cut face of the lake, from its surface to its bed, redrawn when the level moves
      const n = 120, P = new Float32Array((n + 1) * 6), I = []; for (let i = 0; i < n; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(P, 3)); fg.setIndex(I); const fm = new T.MeshBasicMaterial({ color: '#2C7FA6', transparent: true, opacity: 0.82, side: T.DoubleSide, depthWrite: false }), face = K.mesh(fg, fm, { order: 3, cast: false, receive: false }); face.frustumCulled = false; let zl = 9;
      const rin = A.river(K, Ld, Q.IN, { w0: 0.09, w1: 0.12, lift: 0.005 }), rout = Lk.closed ? null : A.river(K, Ld, Q.OUT.filter(q => Q.rr(q[0], q[1]) > 0.985), { w0: 0.11, w1: 0.12, lift: 0.003, min: 0 }), fall = Lk.closed ? null : (() => { const m = A.water(K, { tile: 1, chop: 1.2, m: { opacity: 0.88, side: T.DoubleSide } }); m.flow.repeat.set(1, 3); const g = new T.PlaneGeometry(0.115, 0.40, 1, 10), P0 = g.attributes.position; for (let i = 0; i < P0.count; i++) { const u = clamp((0.20 - P0.getY(i)) / 0.40, 0, 1); P0.setZ(i, 0.012 + 0.05 * Math.sqrt(u)); } g.computeVertexNormals(); return K.mesh(g, m, { at: [FALLX, -RD / 2, -0.19], rot: [Math.PI / 2, 0, 0], order: 4, cast: false }); })(), spray = Lk.closed ? null : K.puffs(14, { at: [FALLX, -RD / 2 - 0.07, -0.40], spread: 0.05, rise: 0.07, size: 0.06, alpha: 0.22, life: 1.6 });
      const tr = []; for (let i = 0; i < 1500; i++) { const x = (A.hash(i, 1, 5) - 0.5) * RW * 0.98, y = (A.hash(i, 2, 5) - 0.5) * RD * 0.98, z = Ld.z(x, y), f = A.fbm(x * 5, y * 5, 3, 31); if (z < 0.016 || z > (Lk.closed ? 0.22 : 0.4) || f < (Lk.closed ? 0.62 : 0.46)) continue; tr.push([x, y, z - 0.002, Lk.closed ? 0.024 : 0.036, A.hash(i, 5, 5) > 0.6 && !Lk.closed ? 0 : 1]); } A.trees(K, tr);
      if (Lk.closed) for (let i = 0; i < 26; i++) { const a = 2.2 + A.hash(i, 1, 6) * 1.6, r = 0.93 + 0.12 * A.hash(i, 2, 6), x = Math.cos(a) * r * 0.9, y = -0.38 + Math.sin(a) * r * 0.75, h = 0.02 + 0.05 * A.hash(i, 3, 6); if (y < -0.8) continue; K.lathe([[0, 0], [h * 0.42, 0], [h * 0.30, h * 0.35], [h * 0.36, h * 0.5], [h * 0.18, h * 0.8], [h * 0.10, h], [0, h]], 'stone', { at: [x, y, Ld.z(x, y) - 0.004], m: { color: '#F1EBDD' }, seg: 9, bevel: 0 }); }   // tufa towers
      // the river gate: two piers, a steel leaf that lifts
      const ga = K.group({ at: [GATE[0], GATE[1], 0], rot: [0, 0, 0.7] }); [-1, 1].forEach(q => K.box([0.05, 0.045, 0.17], 'plaster', { in: ga, at: [q * 0.075, 0, 0.06], m: { color: '#D3CEC2' }, bevel: 0.004 })); K.box([0.22, 0.06, 0.016], 'plaster', { in: ga, at: [0, 0, 0.152], m: { color: '#C4BEB0' }, bevel: 0.003 }); const leaf = K.box([0.10, 0.012, 0.09], 'steel', { in: ga, m: { color: '#B4483A', metalness: 0.4 }, bevel: 0.002 }); K.rod([0, 0, 0.15], [0, 0, 0.21], 0.005, 'steel', { in: ga }); K.mesh(new T.TorusGeometry(0.022, 0.0042, 10, 30), 'gloss', { in: ga, at: [0, 0, 0.21], m: { color: '#C8323C' } });
      boardOn(K, 1.7, 0.155, [0.14, -RD / 2 - 0.004, -0.33], ['a well-stirred model lake, not a map', 'hills and depth are drawn far too tall']);
      // clear river water, spreading from the gate and mixing in
      const FX = 100, FY = 70, jet = K.field(FX, FY, 2.2, 1.55, { at: [0, -0.07, 0], order: 4 }); let jt = -9;
      // the sampling buoy
      const bu = K.group(); K.lathe([[0, -0.012], [0.030, -0.006], [0.034, 0.006], [0.022, 0.018], [0, 0.018]], 'gloss', { in: bu, m: { color: '#F4F6F7' } }); K.rod([0, 0, 0.016], [0, 0, 0.085], 0.0032, 'steel', { in: bu }); K.sphere(0.009, 'gloss', { in: bu, at: [0, 0, 0.09], m: { color: '#E23B2E' } });
      const ev = K.swarm(60, 0.0085, 'gloss', { seg: 10, m: { color: '#EAF6FF', roughness: 0.2, emissive: '#BFE2FF', emissiveIntensity: 0.3 }, cast: false }), dyeC = new T.Color('#B01A66'), cl = new T.Color(), clean = new T.Color('#2C7FA6'); clean.convertLinearToSRGB(); clean.convertSRGBToLinear();
      return s => {
        const Q2 = s.lk, V = Q2.V / LAKES[s.p.lake].V, f = lakeFlow(Q2, s.p), z = lakeZ(V), t = s.ta; top.position.z = z; if (Math.abs(z - zl) > 5e-4) { zl = z; for (let i = 0; i <= n; i++) { const x = (i / n - 0.5) * 2.2, b = Ld.z(x, -RD / 2 + 0.001), hi = Math.max(b, z); P.set([x, -RD / 2 - 0.0015, hi, x, -RD / 2 - 0.0015, b], i * 6); } fg.attributes.position.needsUpdate = true; }
        const c = clamp(Q2.C / 100, 0, 1), k = 1 - Math.pow(1 - c, 1.7); cl.copy(clean).lerp(dyeC, k); wm.color.copy(cl); fm.color.copy(cl); if (rout) { rout.material.color.copy(cl); fall.material.color.copy(cl); fall.material.flow.offset.y = t * 1.1; spray.step(t); } wm.flow.offset.set(t * 0.01, t * 0.006);
        jet.position.z = z + 0.0025; if (Math.abs(t - jt) > 0.07) { jt = t; const amt = clamp(k * 1.25, 0, 1) * Math.min(1, s.p.inflow / 60), reach = 0.50 + 0.20 * Math.sqrt(s.p.inflow / 100), D = jet.data, N = A.noise; for (let j = 0; j < FY; j++) for (let i = 0; i < FX; i++) { const x = (i + 0.5) / FX * 2.2 - 1.1, y = (j + 0.5) / FY * 1.55 - 0.845, a = x - 0.56, b = y - 0.22, q = (j * FX + i) * 4, d = Math.hypot(a * 0.80 + b * 0.25, b * 0.95 - a * 0.20); let e = 0; if (d < reach * 1.7) { const wx = N(x * 2.6 + 9 + t * 0.10, y * 2.6 + 3, 91) - 0.5, wy = N(x * 2.6 + 30, y * 2.6 + 11 - t * 0.12, 92) - 0.5, st = N((x + wx * 0.9) * 6.5 + t * 0.22, (y + wy * 0.9) * 6.5 + t * 0.14, 93); e = clamp(1.25 - d / reach * 1.15 + (st - 0.5) * 2.6 * Math.min(1, d * 3), 0, 1) * clamp(1.6 - d / reach, 0, 1); } D[q] = 56; D[q + 1] = 146; D[q + 2] = 186; D[q + 3] = 240 * amt * e; } jet.done(); }
        const open = clamp(s.p.inflow / 200, 0, 1); leaf.position.z = 0.045 + 0.085 * open; rin.visible = s.p.inflow > 0; rin.step(t, 0.4 + 1.6 * open); rin.material.opacity = 0.35 + 0.55 * Math.sqrt(open * 0.9); if (rout) { rout.visible = fall.visible = f.out > 1e-6; spray.emit = f.out > 1e-6 ? 0.4 + open : 0; rout.step(t, 0.4 + 1.6 * open); }
        bu.position.set(-0.18, -0.42, z + 0.002 + 0.003 * Math.sin(t * 2)); bu.rotation.set(0.05 * Math.sin(t * 1.7), 0.05 * Math.cos(t * 1.4), 0); s.lz = z;
        const m = Math.round(60 * clamp(f.evap / Math.max(1e-9, f.evap + f.out), 0, 1)); for (let i = 0; i < m; i++) { const u = (hsh(i, 3) + t * 0.14) % 1; ev.at(i, (hsh(i, 1) - 0.5) * 1.1, -0.60 + hsh(i, 2) * 0.62, z + 0.01 + u * 0.42, Math.min(1, u * 8) * (1 - u)); } ev.done(m);
      };
    }, { radius: 1.8, focus: [0, 0, 0], frame: [[-1.45, -0.80, -0.34], [1.45, 0.62, 0.36]], view: { theta: -1.66, phi: 0.46 } });
    G.draw(g, S, sc, {});
    const nar = g.w < K0.NARROW, V = L.V / Lk.V, sy = v => sig(v, 2) + ' km³ a year', LB = [{ at: [-0.18, -0.42, (S.lz || 0) + 0.09], text: nar && L.C > 150 ? 'dye ' + (L.C / 100).toFixed(1) + ' times as strong' : 'buoy: ' + dyeSay(L.C), sub: nar && V < 0.7 ? null : 'salt ' + sig(L.salt, 2) + ' grams in each litre', side: 't', r: V < 0.7 ? (nar ? 14 : 34) : 0, colour: '#FFC0E4' }, { at: [1.22, 0.36, 0.03], text: 'rivers in', sub: nar ? null : sy(F.inflow), side: 't', colour: '#BFE2FF' }, Lk.closed ? { at: [-1.05, -0.05, 0.05], text: 'no river leaves', side: 'l', colour: '#FFD98A' } : { at: [-1.08, -0.52, 0.02], text: 'river out', sub: nar ? null : F.out > 0 ? sy(F.out) : 'dry: the lake is below its outlet', side: 'l', colour: '#BFE2FF' }];
    if (!nar && V > 0.7) LB.push({ at: [0.30, -0.55, (S.lz || 0) + 0.22], text: 'to the air', sub: sy(F.evap) + (known(S) ? ', pure water' : ''), side: 'r', colour: '#EAF6FF' }); if (Math.abs(V - 1) > 0.03) LB.push(V < 1 ? nar ? null : { at: [0.90, -0.62, 0.012], text: 'the shore used to be here', sub: 'the lake holds ' + (V * 100).toFixed(0) + ' % of its water', side: 'r' } : { at: [0.90, -0.62, 0.02], text: 'the lake holds ' + (V * 100).toFixed(0) + ' % of its water', side: 'r' });
    G.labels(g, S, LB, { avoid: [boardRect(S, 1.7, 0.155, [0.14, -RD / 2 - 0.004, -0.33])] }); G.handle(g, S, [GATE[0], GATE[1], 0.21], 'gate');
    const when = ageSay(L.t);
    K0.header(g, L.t < 0.003 * (Lk.closed ? 1000 : Lk.tau) ? 'Pink dye has just been stirred into ' + Lk.name : F.out <= 0 && V > 1.03 ? 'After ' + when + ' the lake has grown to ' + (V * 100).toFixed(0) + ' %: the dye is weaker, but none of it has left' : F.out <= 0 && V < 0.97 ? 'After ' + when + ' the lake has shrunk to ' + (V * 100).toFixed(0) + ' % and the dye is stronger than at the start' : F.out > 0 ? Lk.name + ': ' + L.C.toFixed(L.C < 10 ? 1 : 0) + ' % of the dye is left after ' + when : Lk.name + ', ' + when + ' on: the dye has nowhere to go, and salt has reached ' + sig(L.salt, 2) + ' g in each litre',
      fmtN(L.V, L.V < 10 ? 1 : 0) + ' cubic kilometres of water' + (Lk.closed ? p.fill === 'today' ? ' · it started as salty as the real lake is today' : ' · imagine it newly filled with fresh river water' : '') + ' · ' + ageSay(lakeRate(S)) + ' pass each second');
  }

  function drawStage(S, g) { ({ reservoirs: drawReservoirs, evaporate: drawEvaporate, rain: drawRain, transpire: drawTranspire, drivers: drawDrivers, residence: drawResidence })[S.p.setup](S, g); }

  /* the gold rings. Each slides along a rail in the scene: two points of the rail are projected and solved for where the finger is */
  function along(S, a, b, e) { const G = window.GL3, p = G.at(S, a), q = G.at(S, b), dx = q.x - p.x, dy = q.y - p.y; return clamp(((e.x - p.x) * dx + (e.y - p.y) * dy) / Math.max(1, dx * dx + dy * dy), 0, 1); }
  function onDrag(S, e) {
    const p = S.p, set = (k, v) => { if (p[k] !== v) { p[k] = v; setup(S); } }; if (e.phase === 'start') { S.pull = 0; S.v0 = { power: p.power, lidT: p.lidT, rate: p.rate }; return; } if (e.phase !== 'move') return;
    if (e.id === 'bottle') { const X = ROW[p.view], x0 = X[0] - 0.055, x1 = X[X.length - 1], x = x0 + along(S, [x0, 0, SHELF + 0.1], [x1, 0, SHELF + 0.1], e) * (x1 - x0); let k = 0; X.forEach((q, i) => { if (x > q - 0.03) k = i + 1; }); p.stop = k; }
    if (e.id === 'power') { S.pull += e.dx - e.dy; set('power', clamp(Math.round(S.v0.power + S.pull * 0.4), 0, 80)); }
    if (e.id === 'lid') { S.pull -= e.dy; set('lidT', clamp(Math.round(S.v0.lidT + S.pull * 0.12), 0, 20)); }
    if (e.id === 'valve') { S.pull += e.dx - e.dy; set('rate', clamp(Math.round((S.v0.rate + S.pull * 0.5) / 5) * 5, 5, 100)); }
    if (e.id === 'tilt') { const a = d => [PIV - (TRAY.L - 0.01) * Math.cos(d), -0.11, ZP + TRAY.L * Math.sin(d) + 0.02]; set('slope', Math.max(1, Math.round(along(S, a(0), a(20 * Math.PI / 180), e) * 20))); }
    if (e.id === 'lamp') set('lampD', Math.round(10 + along(S, [0.36, -0.065, ZL + 0.112], [0.36, -0.065, ZL + 0.362], e) * 25));
    if (e.id === 'sun') { const z = v => [-1.62, -0.2, -0.06 + 0.98 * Math.min(0.99, v * 0.70) / 0.99]; p.sun = Math.round(along(S, z(0), z(1.4), e) * 28) * 5; }
    if (e.id === 'grav') { const z = v => [SPR[0], SPR[1] - 0.066, SPR[2] + 0.82 - stretch(v)]; p.grav = Math.round(along(S, z(0), z(1.5), e) * 30) / 20; }
    if (e.id === 'gate') { S.pull -= e.dy; if (Math.abs(S.pull) >= 4) { const n = Math.trunc(S.pull / 4); S.pull -= n * 4; p.inflow = clamp(p.inflow + n * 5, 0, 200); } }
  }
  function onPointer(S, x, y, down, type) { if (type === 'pointerdown' && kit()) kit().chipHit(S, x, y); }

  /* ============================================================
     THE GRAPHS
     ============================================================ */
  const LOGT = [[-4, '0.0001'], [-3, '0.001'], [-2, '0.01'], [-1, '0.1'], [0, '1'], [1, '10'], [2, '100'], [3, '1,000'], [4, '10⁴']];
  const RCOL = { ocean: '#2F7FC8', ice: '#D8ECF8', gwSalt: '#6F8A86', gwFresh: '#8FC0D8', permafrost: '#B8D4E0', lakeFresh: '#58B8D8', lakeSalt: '#7FA89A', soil: '#B98A5A', air: '#C8DCF2', swamp: '#7FA06A', river: '#5FB0FF', life: '#7FC05A' };
  const RSHORT = { ocean: 'oceans', ice: 'ice and snow', gwSalt: 'salty groundwater', gwFresh: 'fresh groundwater', permafrost: 'ground ice', lakeFresh: 'fresh lakes', lakeSalt: 'salt lakes', soil: 'soil', air: 'the air', swamp: 'marshes', river: 'rivers', life: 'living things' };
  const mono = (px, w) => (w || 500) + ' ' + px + 'px "IBM Plex Mono",monospace';
  const yearsTick = v => { const y = Math.pow(10, v); return y < 1 / 52 ? Math.round(y * 365.25) + ' d' : y < 1 ? Math.round(y * 12) + ' mo' : fmtN(y) + ' yr'; };
  const supN = n => String(n).split('').map(ch => '⁰¹²³⁴⁵⁶⁷⁸⁹'['0123456789'.indexOf(ch)] || (ch === '-' ? '⁻' : ch)).join('');
  const CA = '#7CC7FF', CB = '#FFC56B';
  function plot1(S, g) {
    const p = S.p, K = kit(), th = g.theme;
    if (p.setup === 'reservoirs') {
      const B = bottle(p), list = RES.filter(r => B.mL[r.k] > 0).sort((a, b) => B.mL[b.k] - B.mL[a.k]), ymax = 3.2, Kk = K.plotKey(g, [{ c: '#2F7FC8', box: true, label: 'salty' }, { c: '#9FD4FF', box: true, label: 'fresh' }], 'each step up is 10 times more');
      const P = g.Plot({ xmin: -0.6, xmax: list.length - 0.4, ymin: -4, ymax, pad: { t: Kk.t, b: 60 }, xticks: [], ylabel: 'mL in the litre', yticks: LOGT.filter(t => t[0] <= ymax).map(t => t[0]), yfmt: v => (LOGT.find(t => t[0] === v) || [0, ''])[1] }).frame();
      const stopOf = k => STOPS[p.view].findIndex(q => q.keys.indexOf(k) >= 0); P.clip(() => { list.forEach((r, i) => { if (pouredAt(S, stopOf(r.k)) > 0.5) P.bar(i, Math.max(-4, Math.log10(B.mL[r.k])), 0.36, -4, RCOL[r.k]); else P.tag(i, -3.6, '?', '#7E8CAF', 'left', 0); }); P.hline(Math.log10(DROP), 'rgba(255,214,107,.7)', [4, 3]); P.tag(list.length - 1, Math.log10(DROP), 'one drop', '#FFD66B', 'right', -8); });
      g.ctx.save(); g.ctx.font = mono(8.5); g.ctx.fillStyle = th['text-2']; g.ctx.textAlign = 'right'; list.forEach((r, i) => { const x = P.x0 + (i + 0.6) / list.length * (P.x1 - P.x0); g.ctx.save(); g.ctx.translate(x, P.y0 + 6); g.ctx.rotate(-0.6); g.ctx.fillText(RSHORT[r.k], 0, 0); g.ctx.restore(); }); g.ctx.restore(); Kk.draw(P); return;
    }
    if (p.setup === 'evaporate') {
      const H = S.hist, tmax = Math.max(20, H[H.length - 1][0] * 1.1), ym = Math.max(5, ...H.map(q => q[1])) * 1.15, Kk = K.plotKey(g, [{ c: '#FFC56B', label: 'left the dish, g' }, { c: '#8FC8FF', label: 'caught in the cylinder, g' }]);
      const P = g.Plot({ xmin: 0, xmax: tmax, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'minutes', ylabel: 'grams of water', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(ym < 10 ? 1 : 0) }).frame();
      P.clip(() => { P.line(H.map(q => [q[0], q[1]]), '#FFC56B', 2.4); P.line(H.map(q => [q[0], q[2]]), '#8FC8FF', 2.4); if (S.fogT != null) { P.vline(S.fogT / 60, 'rgba(230,240,250,.45)', [3, 3]); P.tag(S.fogT / 60, ym * 0.93, 'cloud', '#E6F0FA', 'left', 0); } if (S.dripT != null) { P.vline(S.dripT / 60, 'rgba(143,200,255,.45)', [3, 3]); P.tag(S.dripT / 60, ym * 0.80, 'first rain', '#8FC8FF', 'left', 0); } }); Kk.draw(P); return;
    }
    if (p.setup === 'rain') {
      const H = S.hist, tmax = p.dur + 15, ym = Math.max(2, p.rate * p.dur / 60) * 1.1, Kk = K.plotKey(g, [{ c: '#A9B6D3', label: 'rain so far', dash: [4, 3] }, { c: CA, label: 'ran off A' }, { c: CB, label: 'ran off B' }]);
      const P = g.Plot({ xmin: 0, xmax: tmax, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'minutes since the rain began', ylabel: 'mm of water', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(ym < 10 ? 1 : 0) }).frame();
      const now = H[H.length - 1][0]; P.clip(() => { P.line([[0, 0], [Math.min(now, p.dur), p.rate * Math.min(now, p.dur) / 60], [Math.max(now, Math.min(now, p.dur)), p.rate * Math.min(now, p.dur) / 60]], '#A9B6D3', 1.6, [4, 3]); P.line(H.map(q => [q[0], q[3]]), CA, 2.4); P.line(H.map(q => [q[0], q[4]]), CB, 2.4); }); Kk.draw(P); return;
    }
    if (p.setup === 'transpire') {
      const H = S.hist, tmax = Math.max(4, H[H.length - 1][0] * 1.1), Kk = K.plotKey(g, [{ c: '#7CF0B0', label: 'bubble A, plain shoot' }, { c: CB, label: 'bubble B' }]);
      const P = g.Plot({ xmin: 0, xmax: tmax, ymin: 0, ymax: 215, pad: { t: Kk.t }, xlabel: 'minutes', ylabel: 'mm the bubble has moved', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(H.map(q => [q[0], q[1]]), '#7CF0B0', 2.4); P.line(H.map(q => [q[0], q[2]]), CB, 2.4); const e = H[H.length - 1]; P.dot(e[0], e[1], 4, '#7CF0B0', '#0B0F18'); P.dot(e[0], e[2], 4, CB, '#0B0F18'); }); Kk.draw(P); return;
    }
    if (p.setup === 'drivers') {
      const H = S.hist, tmax = Math.max(0.3, H[H.length - 1][0] * 1.08), mst = tmax * 12 > 9 ? 2 : 1, ym = Math.min(3, Math.max(1.4, ...H.flatMap(q => [q[1], q[2], q[3]])) * 1.1), Kk = K.plotKey(g, [{ c: '#E9F3FC', label: 'water in the air' }, { c: '#C9A26A', label: 'in the soil' }, { c: '#5FB0FF', label: 'flow of the rivers' }]);
      const P = g.Plot({ xmin: 0, xmax: tmax, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: tmax < 1.5 ? 'months' : 'years', ylabel: 'times today’s amount', xticks: tmax < 1.5 ? Array.from({ length: Math.floor(tmax * 12 / mst + 1e-6) + 1 }, (_, i) => i * mst / 12) : undefined, xfmt: v => tmax < 1.5 ? String(Math.round(v * 12)) : v.toFixed(1), yfmt: v => v.toFixed(1) }).frame();
      P.clip(() => { P.hline(1, 'rgba(201,212,234,.4)', [3, 3]); [['#E9F3FC', 1], ['#C9A26A', 2], ['#5FB0FF', 3]].forEach(([c, i]) => P.line(H.map(q => [q[0], q[i]]), c, 2.4)); }); Kk.draw(P); return;
    }
    const H = S.hist, Lk = LAKES[p.lake], closed = !!Lk.closed, tn = H[H.length - 1][0], tmax = Math.max(tn * 1.1, closed ? 10 : Lk.tau * 1.5), sm2 = Math.max(1, ...H.map(q => q[2])) * 1.15, ym = Math.max(105, ...H.map(q => q[1] * 1.05)), Kk = K.plotKey(g, [{ c: '#F070C8', label: 'dye left, %' }].concat(closed ? [{ c: '#F1EBDD', label: 'salt, as % of ' + sig(sm2, 2) + ' g a litre', dash: [4, 3] }] : []));
    const P = g.Plot({ xmin: 0, xmax: tmax, ymin: 0, ymax: Math.min(ym, 400), pad: { t: Kk.t }, xlabel: 'years', ylabel: 'dye at the buoy, %', xfmt: v => tmax < 10 ? v.toFixed(1) : fmtN(v), yfmt: v => v.toFixed(0) }).frame();
    P.clip(() => { P.hline(50, 'rgba(255,214,107,.45)', [3, 3]); if (S.half != null) { P.vline(S.half, 'rgba(255,214,107,.6)', [3, 3]); P.tag(S.half, 54, 'half gone after ' + ageSay(S.half), '#FFD66B', 'left', -8); } P.line(H.map(q => [q[0], q[1]]), '#F070C8', 2.5); if (closed) P.line(H.map(q => [q[0], q[2] / sm2 * 100]), '#F1EBDD', 1.8, [4, 3]); }); Kk.draw(P);
  }
  const RAINC = {}, LEAFC = {}, SCOL = { sand: '#F0D690', sandyLoam: '#D9A860', loam: '#C08050', siltLoam: '#B8A070', siltyClay: '#B08A90', clay: '#D07A5A', paved: '#AEB8C4' };
  function runoffCurves(p) { const key = [p.dur, p.wet, p.cover, p.slope].join('|'); if (RAINC[key]) return RAINC[key]; const rates = [5, 10, 20, 30, 45, 60, 80, 100], out = {}; Object.keys(SOILS).forEach(k => { out[k] = rates.map(r => { const q = Object.assign({}, p, { soil: k, rate: r }), T = trayRun(q, p.dur + 15); return [r, 100 * T.run / Math.max(1e-9, T.rain)]; }); }); return (RAINC[key] = out); }
  function leafCurves(p) { const key = [p.plant, p.lamp, p.lampD, p.airT, p.wind, p.area, p.bore].join('|'); if (LEAFC[key]) return LEAFC[key]; const out = {}; ['none', 'upper', 'lower', 'both'].forEach(v => { out[v] = []; for (let rh = 10; rh <= 95; rh += 5) out[v].push([rh, bubbleSpeed(Object.assign({}, p, { vas: v, rh }))]); }); return (LEAFC[key] = out); }
  function plot2(S, g) {
    const p = S.p, K = kit();
    if (p.setup === 'reservoirs' || p.setup === 'residence') {
      const lake = p.setup === 'residence', pts = RES.filter(r => ['gwSalt', 'permafrost', 'lakeSalt', 'swamp', 'life'].indexOf(r.k) < 0 && (lake || pouredAt(S, STOPS[p.view].findIndex(q => q.keys.indexOf(r.k) >= 0)) > 0.5)).map(r => ({ v: Math.log10(r.v), t: Math.log10(residence(r.k)), c: RCOL[r.k], name: RSHORT[r.k] })), Kk = K.plotKey(g, [{ c: '#9FD4FF', dot: true, label: 'Earth’s stores' }].concat(lake ? [{ c: '#F070C8', dot: true, label: 'lakes you can dye' }] : []), 'each step is 10 times more');
      const P = g.Plot({ xmin: 0, xmax: 9.6, ymin: -2, ymax: 4.7, pad: { t: Kk.t }, xlabel: 'water held, cubic kilometres', ylabel: 'average stay', xticks: [1, 3, 5, 7, 9], xfmt: v => '10' + supN(v), yticks: [-2, -1, 0, 1, 2, 3, 4], yfmt: yearsTick }).frame();
      P.clip(() => { pts.forEach(q => { P.dot(q.v, q.t, 4.5, q.c, '#0B0F18'); P.tag(q.v, q.t, q.name, '#C9D4EA', q.v > 6.5 || q.name === 'rivers' ? 'right' : 'left', q.name === 'oceans' ? 11 : q.name === 'the air' ? 0 : -9); }); if (lake) Object.keys(LAKES).forEach(k => { const l = LAKES[k]; if (l.closed || !known(S)) return; const me = k === p.lake; P.dot(Math.log10(l.V), Math.log10(l.tau), me ? 6.5 : 3.8, '#F070C8', me ? '#FFFFFF' : '#0B0F18'); if (me) P.tag(Math.log10(l.V), Math.log10(l.tau), l.name.replace('Lake ', ''), '#F7B0E0', 'left', 15); }); }); Kk.draw(P); return;
    }
    if (p.setup === 'evaporate') {
      const C = S.ch, Td = dewOfRho(C.rv, C.Ta), tmax = Math.max(40, Math.ceil((C.Tw + 8) / 10) * 10), ym = rhoSat(tmax) * 1.05, pts = [], Kk = K.plotKey(g, [{ c: '#9FD4FF', label: 'the most vapour air can hold' }, { c: '#7CF0B0', dot: true, label: 'the air in the tank' }]); for (let T = 0; T <= tmax; T += 0.5) pts.push([T, rhoSat(T)]);
      const P = g.Plot({ xmin: 0, xmax: tmax, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'temperature, °C', ylabel: 'grams of vapour in each m³', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(pts, '#9FD4FF', 2.4); P.line([[Td, C.rv], [C.Ta, C.rv]], 'rgba(124,240,176,.7)', 1.4, [3, 3]); P.dot(C.Ta, C.rv, 5.5, '#7CF0B0', '#0B0F18'); P.dot(C.Tw, rhoSat(C.Tw), 4.5, '#FFC56B', '#0B0F18'); P.tag(C.Tw, rhoSat(C.Tw), 'at the warm water', '#FFC56B', 'right', -8); if (p.lid !== 'open') { P.dot(C.Tl, rhoSat(C.Tl), 4.5, '#8FC8FF', '#0B0F18'); P.tag(C.Tl, rhoSat(C.Tl), 'at the lid', '#8FC8FF', 'left', -20); } P.tag(tmax * 0.02, ym * 0.88, 'too much vapour: drops form', '#F0A0A0', 'left', 0); }); Kk.draw(P); return;
    }
    if (p.setup === 'rain') {
      const cur = runoffCurves(p), Kk = K.plotKey(g, Object.keys(SOILS).map(k => ({ c: SCOL[k], label: SOILS[k].name.toLowerCase(), w: k === p.soil || k === p.soilB ? 3 : 1.4 }))), P = g.Plot({ xmin: 0, xmax: 100, ymin: 0, ymax: 105, pad: { t: Kk.t }, xlabel: 'how hard it rains, mm an hour', ylabel: 'share that runs off, %', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { if (S.tr[0].rain <= 0) { P.tag(50, 55, 'answer, then start the rain', '#A9B6D3', 'left', 0); return; } Object.keys(cur).forEach(k => { const me = k === p.soil || k === p.soilB; P.line(cur[k], SCOL[k], me ? 3 : 1.3, me ? null : [4, 3]); }); [0, 1].forEach(b => { const T = S.tr[b]; if (T.rain > 0) P.dot(p.rate, 100 * T.run / T.rain, 5.5, b ? CB : CA, '#FFFFFF'); }); }); Kk.draw(P); return;
    }
    if (p.setup === 'transpire') {
      const cur = leafCurves(p), ym = Math.max(2, ...cur.none.map(q => q[1])) * 1.15, nm = { none: 'no jelly', upper: 'jelly on top', lower: 'jelly underneath', both: 'both sides' }, cl = { none: '#7CF0B0', upper: '#B6E07A', lower: '#FFC56B', both: '#C9D4EA' }, Kk = K.plotKey(g, ['none', 'upper', 'lower', 'both'].map(v => ({ c: cl[v], label: nm[v], w: v === p.vas ? 3 : 1.5 })));
      const P = g.Plot({ xmin: 10, xmax: 95, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'humidity of the air, %', ylabel: 'bubble speed, mm a minute', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(), sp = b => S.pt[b].Q / (Math.PI * Math.pow(p.bore / 1000, 2)) * 60000 || bubbleSpeed(shootP(p, b));
      P.clip(() => { if (S.ta <= 0.15) { P.tag(50, ym * 0.5, 'answer, then run the race', '#A9B6D3', 'left', 0); return; } Object.keys(cur).forEach(v => P.line(cur[v], cl[v], v === p.vas || v === 'none' ? 3 : 1.4, v === p.vas || v === 'none' ? null : [4, 3])); P.dot(p.rh, sp(0), 5.5, '#7CF0B0', '#FFFFFF'); P.dot(S.pt[1].rh, sp(1), 5.5, cl[p.vas], '#FFFFFF'); P.tag(S.pt[1].rh, sp(1), 'B', '#FFC9A8', 'left', 10); P.tag(p.rh, sp(0), 'A', '#7CF0B0', 'left', -10); }); Kk.draw(P); return;
    }
    // drivers: where the world settles for each strength of sunlight, at this gravity
    const run = SETTLE(p), W = S.w, R = flowsNow(S), Kk = K.plotKey(g, [{ c: '#8FC8FF', label: 'rain and snow, once settled' }, { c: '#FFFFFF', dot: true, label: 'falling now' }, { c: '#FFD27A', dot: true, label: 'rising now' }]);
    const P = g.Plot({ xmin: 0, xmax: 140, ymin: 0, ymax: 700, pad: { t: Kk.t }, xlabel: 'sunlight, % of today', ylabel: 'thousand km³ a year', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
    P.clip(() => { P.line(run, '#8FC8FF', 2.6); P.vline(100, 'rgba(201,212,234,.35)', [3, 3]); P.tag(100, 660, 'today', '#C9D4EA', 'right', 0); P.dot(p.sun, R.P, 6, '#FFFFFF', '#0B0F18'); P.dot(p.sun, R.Eo + R.ET, 4.5, '#FFD27A', '#0B0F18'); }); Kk.draw(P);
  }
  const SETC = {}; const SETTLE = p => { const k = p.grav + '|' + p.plants; if (SETC[k]) return SETC[k]; const o = []; for (let s = 0; s <= 140; s += 10) { const W = worldStart(), q = { sun: s / 100, grav: p.grav, plants: p.plants / 100 }; worldStep(W, q, 3); o.push([s, worldRates(W, q).P]); } return (SETC[k] = o); };

  /* ============================================================
     READOUTS, THE RELATION, THE EQUATION
     ============================================================ */
  function readouts(S) {
    const p = S.p;
    if (p.setup === 'reservoirs') {                               // a store's amount shows once it has been poured
      const A = stopsOf(p), B = bottle(p), at = k => A.findIndex(q => q.k === k), got = k => pouredAt(S, at(k)) > 0.98, L = leftIn(S), r = [{ label: 'Left in the bottle', value: L >= 100 ? L.toFixed(0) : L.toFixed(2), unit: 'mL', flag: 'accent' }], add = (k, label, v, unit, hint, flag) => r.push({ label, value: got(k) ? v : '?', unit: got(k) ? unit : '', hint: got(k) ? hint : 'not poured yet', flag: got(k) ? flag : null });
      if (p.view === 'all') { add('ocean', 'The oceans', fmtN(B.mL.ocean, 0), 'mL', 'salty'); add('gwSalt', 'Salty groundwater, salt lakes', sig(B.mL.gwSalt + B.mL.lakeSalt, 3), 'mL', 'salty'); } add('ice', 'Ice and snow', sig(B.mL.ice + B.mL.permafrost, 3), 'mL', 'fresh, but frozen'); add('gwFresh', 'Fresh water underground', sig(B.mL.gwFresh, 3), 'mL', 'reached by wells'); add('rest', 'Fresh lakes and rivers', sig((B.mL.lakeFresh + B.mL.river) / DROP, 3), 'drops', 'one drop = 0.05 mL', 'warn'); add('rest', 'All clouds and vapour', sig(B.mL.air / DROP, 2), 'drops', 'the whole sky'); return r;
    }
    if (p.setup === 'evaporate') {
      const C = S.ch, Td = dewOfRho(C.rv, C.Ta);
      return [{ label: 'Water in the dish', value: C.Tw.toFixed(1), unit: '°C', hint: 'heated by ' + p.power + ' W' }, { label: 'Evaporating', value: C.t > 0 ? (C.E * 3600).toFixed(1) : '?', unit: C.t > 0 ? 'g each hour' : '', flag: C.t > 0 ? 'accent' : null, hint: C.t > 0 ? null : 'not started' }, { label: 'Air in the tank', value: C.Ta.toFixed(1), unit: '°C' }, { label: 'Humidity', value: rhOf(C).toFixed(0), unit: '%', flag: rhOf(C) > 97 ? 'warn' : null, hint: '100 % = the air is full' }, { label: 'Dew forms below', value: Td.toFixed(1), unit: '°C', hint: p.lid === 'open' ? 'the dew point' : C.Tl < Td ? 'the lid is colder than this' : 'the lid is warmer than this' }, { label: 'Cloud', value: (C.fog / CH.V).toFixed(1), unit: 'g of drops in each m³' }, { label: 'Caught in the cylinder', value: C.drip.toFixed(1), unit: 'mL', flag: C.drip > 0.05 ? 'ok' : null, hint: C.drip > 0.5 ? 'salt in it: none' : 'too little to taste yet' }, { label: 'On the glass and the lid', value: (C.wall + C.film).toFixed(1), unit: 'g', hint: 'drops that have not reached the cylinder' }, { label: 'Salt in the dish', value: (C.salt / Math.max(1, C.dishM) * 1000).toFixed(0), unit: 'g per kg', hint: 'began at ' + p.salt }];
    }
    if (p.setup === 'rain') {
      const o = []; o.push({ label: 'Rain so far', value: S.tr[0].rain.toFixed(1), unit: 'mm', hint: 'on each tray' }); [0, 1].forEach(b => { const T = S.tr[b], q = trayP(p, b), n = b ? 'B' : 'A'; o.push({ label: n + ': ran off', value: T.run.toFixed(1), unit: 'mm', flag: 'accent', hint: (T.rain > 0 ? 100 * T.run / T.rain : 0).toFixed(0) + ' % of the rain' }, { label: n + ': soaked in', value: (T.F + T.deep).toFixed(1), unit: 'mm', hint: q.soil === 'paved' ? 'nothing can' : T.deep > 0.05 ? T.deep.toFixed(1) + ' mm went on to the groundwater' : 'wet down to ' + (frontOf(T, q) / 10).toFixed(1) + ' cm' }, { label: n + ': on leaves, in puddles', value: (T.I + T.h).toFixed(1), unit: 'mm', hint: T.ponded != null ? 'puddles began after ' + (T.ponded / 60).toFixed(1) + ' min' : 'no puddles so far' }); }); return o;
    }
    if (p.setup === 'transpire') {
      const r = [], v = b => S.pt[b].L.E * p.area / 1e4 * 18.015e-6 / (Math.PI * Math.pow(p.bore / 1000, 2)) * 60000; [0, 1].forEach(b => { const Q = S.pt[b], n = b ? 'B' : 'A'; r.push({ label: n + ': bubble speed', value: S.ta > 0.15 ? v(b).toFixed(1) : '–', unit: S.ta > 0.15 ? 'mm a minute' : 'not started', flag: S.ta > 0.15 ? 'accent' : null }, { label: n + ': water drunk', value: Q.up.toFixed(2), unit: 'mL' }); });
      const L = S.pt[0].L; r.push({ label: 'Pores under a leaf', value: String(PLANTS[p.plant].low), unit: 'in each mm²', hint: PLANTS[p.plant].up + ' on top' }, { label: 'Leaf temperature, A', value: L.Tl.toFixed(1), unit: '°C', hint: 'air ' + p.airT + ' °C' }, { label: 'B: drinks compared with A', value: S.ta > 0.15 ? (100 * v(1) / v(0)).toFixed(0) : '–', unit: S.ta > 0.15 ? '%' : '' }, { label: 'A big tree at A’s rate', value: S.ta > 0.15 ? (L.E * 70 * 18.015e-3 * 3600 * 12).toFixed(0) : '–', unit: 'litres a day', hint: '70 m² of its leaves in the light, 12 hours' }); if (p.bag) r.push({ label: 'Humidity in the bag', value: S.pt[1].rh.toFixed(0), unit: '%', flag: S.pt[1].rh > 95 ? 'warn' : null, hint: S.pt[1].cond > 0.001 ? 'mist on the bag: ' + S.pt[1].cond.toFixed(2) + ' mL' : null }); return r;
    }
    if (p.setup === 'drivers') {
      const W = S.w, R = flowsNow(S), u = 'thousand km³';
      return [{ label: 'Rising each year', value: (R.Eo + R.ET).toFixed(0), unit: u, flag: 'accent', hint: 'today 486' }, { label: 'Falling each year', value: R.P.toFixed(0), unit: u, hint: 'today 486' }, { label: 'Rivers, each year', value: R.river.toFixed(1), unit: u, hint: 'today 37.5' }, { label: 'Water in the air', value: W.air.toFixed(1), unit: 'thousand km³', hint: 'today 12.9' }, { label: 'A drop’s stay in the air', value: R.P > 1 ? (W.air / R.P * 365.25).toFixed(1) : 'for ever', unit: R.P > 1 ? 'days' : '' }, { label: 'Water in the soil', value: (100 * W.soil / W0.soil).toFixed(0), unit: '% of today' }, { label: 'Sunlight used to lift it', value: R.energy.toFixed(0), unit: 'W on each m²', hint: 'about 160 reaches the ground' }];
    }
    const L = S.lk, F = lakeFlow(L, p), stay = L.V / Math.max(1e-9, F.out + F.evap);
    return [{ label: 'Dye at the buoy', value: L.C.toFixed(1), unit: '%', flag: 'accent', hint: 'of its strength at the start' }, { label: 'Dye still in the lake', value: (L.M / LAKES[p.lake].V).toFixed(0), unit: '% of all that went in' }, { label: 'Since the dye went in', value: L.t < 10 ? L.t.toFixed(1) : fmtN(L.t), unit: 'years' }, { label: 'Rivers in', value: sig(F.inflow, 3), unit: 'km³ a year' }, { label: 'River out', value: sig(F.out, 3), unit: 'km³ a year', hint: known(S) ? 'takes dye and salt' : null }, { label: 'To the air', value: sig(F.evap, 3), unit: 'km³ a year', hint: known(S) ? 'takes pure water' : null }, { label: 'Average stay of the water', value: known(S) ? ageSay(stay) : '?', unit: '', hint: known(S) ? 'water held ÷ water leaving' : 'wait for the result' }, { label: 'Salt', value: sig(L.salt, 2), unit: 'g in each litre', flag: L.salt > 10 ? 'warn' : null, hint: 'the sea has 35' }, { label: 'The lake holds', value: (100 * L.V / F.Lk.V).toFixed(0), unit: '% of normal' }];
  }
  const PLAIN = {
    reservoirs: 'Each store’s share of the litre = its water ÷ all the water on Earth. The oceans get 965 mL; every lake and river together get about one and a third drops.',
    evaporate: 'Water leaves the dish faster when the water is warmer, the dish is wider, and the air is drier. Warm air can hold more vapour than cold air, and no air can hold more than its fill.',
    rain: 'Rain that falls = what soaks in + what stands in puddles + what runs off. Each soil has its own speed for taking water in.',
    transpire: 'The bubble moves as fast as the leaves lose water. Open pores, bright light, dry air and wind all speed it up; blocked pores and damp air slow it down.',
    drivers: 'What rises = how strong the sunlight is × how thirsty the air still is. What falls and flows = how much water is up there × gravity.',
    residence: 'How long water stays = how much the lake holds ÷ how much leaves each year. Each year the river out takes the same share of the dye that is left.'
  };
  function equation(S) {
    const p = S.p;
    if (p.setup === 'reservoirs') { const B = bottle(p); return p.view === 'fresh' ? 'share = <i>V</i> ÷ <i>V</i><sub>fresh</sub>: ice ' + fmtN(B.km3.ice) + ' ÷ ' + fmtN(B.base) + ' km³ × 1 L = <b>' + fmtN(B.mL.ice, 0) + ' mL</b>' : 'share = <i>V</i> ÷ <i>V</i><sub>all</sub>: ocean ' + fmtN(B.km3.ocean) + ' ÷ ' + fmtN(TOTAL) + ' km³ × 1 L = <b>' + fmtN(B.mL.ocean, 1) + ' mL</b>; fresh lakes and rivers = <b>' + sig((B.mL.lakeFresh + B.mL.river) / DROP, 3) + ' drops</b>'; }
    if (p.setup === 'evaporate') { const C = S.ch, Sg = C.salt / Math.max(1, C.dishM) * 1000; return '<i>E</i> = <i>h</i><sub>m</sub><i>A</i>(<i>a</i><sub>w</sub>ρ<sub>sat</sub>(<i>T</i><sub>w</sub>) − ρ<sub>air</sub>) = ' + hmOf(p.fan).toFixed(4) + ' m/s × ' + (C.Aw * 1e4).toFixed(0) + ' cm² × (' + aw(Sg).toFixed(3) + ' × ' + rhoSat(C.Tw).toFixed(1) + ' − ' + C.rv.toFixed(1) + ') g/m³ = <b>' + (C.E * 3600).toFixed(1) + ' g/h</b>'; }
    if (p.setup === 'rain') return [0, 1].map(b => { const q = trayP(p, b), s = soilOf(q), T = S.tr[b], n = b ? 'B' : 'A'; return s.Ks <= 0 ? n + ': <i>f</i> = <b>0</b>' : n + ': <i>f</i> = <i>K</i><sub>s</sub>(1 + ψΔθ/<i>F</i>) = ' + s.Ks.toFixed(1) + ' × (1 + ' + s.psi.toFixed(0) + ' × ' + s.dth.toFixed(3) + ' / ' + Math.max(0.01, T.F).toFixed(1) + ') = <b>' + (T.cap > 1e6 ? 'no limit yet' : (T.cap || 0).toFixed(1) + ' mm/h') + '</b>'; }).join(' · ');
    if (p.setup === 'transpire') { const Q = S.pt[0], L = Q.L; return 'A: <i>v</i> = <i>E</i>·<i>A</i><sub>leaf</sub> ÷ π<i>r</i>² = ' + (L.E * 1000).toFixed(2) + ' mmol/m²/s × 18 g/mol × ' + p.area + ' cm² ÷ (π × ' + p.bore.toFixed(2) + '² mm²) = <b>' + (L.E * p.area / 1e4 * 18.015e-6 / (Math.PI * Math.pow(p.bore / 1000, 2)) * 60000).toFixed(1) + ' mm/min</b>'; }
    if (p.setup === 'drivers') { const W = S.w, R = flowsNow(S); return 'τ<sub>air</sub> = <i>V</i><sub>air</sub> ÷ <i>P</i> = ' + W.air.toFixed(1) + ' ÷ ' + R.P.toFixed(0) + ' thousand km³/yr = <b>' + (R.P > 0.5 ? (W.air / R.P * 365.25).toFixed(1) + ' days' : 'without end') + '</b> · <i>L</i>·<i>E</i> ÷ area = <b>' + R.energy.toFixed(0) + ' W/m²</b>'; }
    const L = S.lk, F = lakeFlow(L, p); return F.out > 1e-9 ? '<i>C</i> = <i>C</i><sub>0</sub> e<sup>−<i>t</i>/τ</sup>, τ = <i>V</i>/<i>Q</i><sub>out</sub> = ' + fmtN(F.Lk.V, 1) + ' ÷ ' + sig(F.out, 3) + ' km³/yr = <b>' + sig(F.Lk.V / F.out, 3) + ' years</b>; now <b>' + L.C.toFixed(1) + ' %</b>' : 'no outflow: d<i>S</i>/d<i>t</i> = <i>Q</i><sub>in</sub> × ' + RIVER_SALT + ' g/L = <b>' + sig(F.inflow * RIVER_SALT, 2) + ' million tonnes of salt a year</b>';
  }
  const EQ_NOTE = S => ({
    reservoirs: 'A small store can still matter most: rivers hold a thirtieth of a drop, yet they are refilled about every three weeks. What we can use depends on how fast a store is renewed, not only on its size.',
    evaporate: 'ρ is the mass of vapour in each cubic metre: at the water’s surface, and in the air. The difference drives evaporation, so even cold water evaporates into dry air. Warm air can hold about 7 % more vapour for each extra degree.',
    rain: 'This is the Green–Ampt rule. K<sub>s</sub> is how fast water passes through soaked soil; the bracket is the extra pull of the dry soil below. The pull weakens as the wet layer thickens, so every soil takes water in more and more slowly. Real fields have worm holes and cracks that let in more.',
    transpire: 'A potometer measures the water drawn in. A few per cent stays in the shoot; the rest leaves as vapour. mmol/m²/s counts water molecules leaving each square metre of leaf. The pores are the same in the dark, only shut.',
    drivers: 'The model keeps the air’s temperature steady, so it shows what sunlight and gravity do to the water alone. On a real dark Earth the seas would also begin to freeze. The deep ice, renewed about every 10,000 years, hardly changes while you watch. Springs are counted inside the rivers: 113 of rain and snow on land, less 73 taken up again, leaves 40 to go back: 37.5 by rivers and 2.5 from ice.',
    residence: 'The rule holds for a lake that is well stirred. Real lakes form warm and cold layers, so some water leaves sooner and some much later. Mono Lake can start as it is today, or filled with fresh river water, to show how its salt arrived.'
  })[S.p.setup];

  /* ============================================================
     PREDICT FIRST
     ============================================================ */
  const trayEnd = p => { const k = [p.rate, p.dur, p.slope, p.soil, p.cover, p.wet, p.soilB, p.coverB, p.wetB].join(); return trayEnd.k === k ? trayEnd.v : (trayEnd.k = k, trayEnd.v = [0, 1].map(b => trayRun(trayP(p, b), p.dur + 15).run)); };
  const dripEnd = p => { const k = ['power', 'dish', 'salt', 'lid', 'lidT', 'room', 'roomRH', 'fan'].map(q => p[q]).join(); return dripEnd.k === k ? dripEnd.v : (dripEnd.k = k, dripEnd.v = chamberRun(p, 5400).drip); };
  const PREDICT = {
    reservoirs: { ask: S => S.p.view === 'fresh' ? 'The bottle holds all the fresh water on Earth, shrunk to one litre. Where is most of it?' : 'The bottle holds all the water on Earth, shrunk to one litre. How much of that litre is fresh water in lakes and rivers?', options: S => S.p.view === 'fresh' ? [{ v: 'rest', label: 'In lakes and rivers' }, { v: 'ground', label: 'Underground' }, { v: 'ice', label: 'In ice and snow' }] : [{ v: 'cup', label: 'About a cupful' }, { v: 'spoon', label: 'About a spoonful' }, { v: 'drop', label: 'A drop or two' }],
      answer: S => S.p.view === 'fresh' ? 'ice' : 'drop', now: 'Drag the bottle along its rail, stop by stop, to the last plate.', done: S => S.q >= STOPS[S.p.view].length - 0.06, why: S => S.p.view === 'fresh' ? 'Ice and snow hold 696 mL of the litre, and groundwater nearly all the rest. Lakes and rivers get under 3 mL.' : 'Fresh lakes and rivers get about one and a third drops. The sea takes 965 mL, and ice and groundwater almost everything else.' },
    evaporate: { ask: S => (S.p.salt > 0 ? 'The dish holds warm, salty water. ' : 'The dish holds water. ') + (S.p.lid === 'open' ? 'The tank has no lid. ' : 'The lid is at ' + (S.p.lid === 'ice' ? S.p.lidT : S.p.room) + ' °C. ') + 'What will be in the cylinder after an hour and a half?', options: [{ v: 'salty', label: 'Salty water' }, { v: 'fresh', label: 'Fresh water' }, { v: 'none', label: 'Hardly any water' }], about: S => [S.p.power, S.p.dish, S.p.lid, S.p.lidT, S.p.salt, S.p.fan].join(),
      answer: S => dripEnd(S.p) > 2 ? 'fresh' : 'none', done: S => S.ch.t >= 5400 || S.ch.drip > 5, why: S => { const C = S.ch; return dripEnd(S.p) > 2 ? 'Only water leaves the dish as vapour; the salt stays behind. The vapour turns back to pure water on the lid. Rain from the salty sea is fresh for the same reason.' : S.p.lid === 'open' ? 'With no lid the vapour drifts away into the room before it can turn back into water.' : C.evap > 5 ? C.evap.toFixed(0) + ' g of water left the dish, but this lid is no colder than the walls. ' + (C.wall + C.film + C.fog).toFixed(0) + ' g is still on the glass and in the cloud.' : 'The water is too cool. Only ' + C.evap.toFixed(1) + ' g left the dish in all that time.'; } },
    rain: { ask: S => p2(S.p) + ' Rain falls at ' + S.p.rate + ' mm an hour for ' + S.p.dur + ' minutes, on trays tilted ' + S.p.slope + '°. Which will shed more water?', options: [{ v: 'A', label: 'Tray A' }, { v: 'B', label: 'Tray B' }, { v: 'same', label: 'Both the same' }], about: S => [S.p.rate, S.p.dur, S.p.slope, S.p.soil, S.p.cover, S.p.wet, S.p.soilB, S.p.coverB, S.p.wetB].join(),
      answer: S => { const [a, b] = trayEnd(S.p), r = S.p.rate * S.p.dur / 60; return Math.abs(a - b) < 0.05 * Math.max(0.5, r) ? 'same' : a > b ? 'A' : 'B'; }, done: S => S.tr[0].t >= S.p.dur * 60 + 300, why: S => { const [a, b] = trayEnd(S.p), r = S.p.rate * S.p.dur / 60; return 'A shed ' + a.toFixed(1) + ' mm and B ' + b.toFixed(1) + ' mm of the ' + r.toFixed(1) + ' mm that fell. ' + (Math.max(a, b) < 0.05 * r ? 'Neither soil was asked to take water faster than it can.' : 'Water runs off when it arrives faster than the ground can take it in.'); } },
    transpire: { ask: S => { const p = S.p; return (p.lamp ? 'The light is ' + p.lampD + ' cm above, the air ' + p.rh + ' % humid' + (p.wind >= 1 ? ', with a breeze' : '') : 'The light is off') + '. Shoot A is plain. Shoot B has ' + (p.vas === 'none' ? (p.bag ? 'a plastic bag over it' : 'nothing done to it') : 'jelly rubbed ' + { upper: 'on the top of', lower: 'on the underside of', both: 'on both sides of' }[p.vas] + ' its leaves' + (p.bag ? ', and a bag over it' : '')) + '. Whose bubble will move faster?'; }, options: [{ v: 'A', label: 'Bubble A' }, { v: 'B', label: 'Bubble B' }, { v: 'same', label: 'Both the same' }], about: S => [S.p.plant, S.p.lamp, S.p.lampD, S.p.rh, S.p.wind].join(),
      answer: S => { const R = race(S.p); return Math.abs(R[0] - R[1]) < 0.03 * Math.max(R[0], R[1]) + 1 / 1000 ? 'same' : R[0] > R[1] ? 'A' : 'B'; }, done: S => S.over, why: S => { const p = S.p, P = PLANTS[p.plant]; return !p.lamp && !p.bag ? 'In the dark the pores are shut on both shoots, so the jelly makes little difference.' : p.vas === 'none' && !p.bag ? 'Two like shoots, treated alike, drink alike. That is what makes the race fair.' : p.vas !== 'none' && !p.bag ? 'The jelly seals the pores it covers. A ' + P.name.toLowerCase() + ' leaf has ' + P.low + ' in each square millimetre underneath and ' + P.up + ' on top.' : (p.vas !== 'none' ? 'The jelly seals pores, and the' : 'The') + ' bag traps the vapour. The air inside fills up, so less can leave the leaves.'; } },
    drivers: { ask: S => S.p.test === 'grav' ? 'You are about to take gravity away, with the Sun still shining. What will the water do?' : 'You are about to switch off the Sun, with gravity still pulling. What will happen to the rain and the rivers?', about: S => S.p.test,
      options: S => S.p.test === 'grav' ? [{ v: 'none', label: 'Rise and fall as before' }, { v: 'up', label: 'Rise until the air is full, and never fall' }, { v: 'stop', label: 'Stop at once, everywhere' }] : [{ v: 'both', label: 'Both stop within a day' }, { v: 'rain', label: 'Rain stops in weeks; rivers run on' }, { v: 'none', label: 'Nothing changes: water keeps cycling' }],
      now: S => S.p.test === 'grav' ? 'Keep the Sun shining, lift the 1 kg weight to zero gravity, and watch for a few weeks.' : 'Keep gravity on, bring the Sun down to 0, and watch for three months.',
      answer: S => { const R = worldRates(S.w, worldOpts(S.p)); return S.p.test === 'grav' ? (R.P > 100 ? 'none' : 'up') : R.P > 100 ? 'none' : R.river > 5 ? 'rain' : 'both'; },
      done: S => S.p.test === 'grav' ? S.driftT != null && S.w.t - S.driftT > 0.12 && S.p.sun >= 50 : S.darkT != null && S.w.t - S.darkT > 0.25 && S.p.grav >= 0.5,
      why: S => S.p.test === 'grav' ? 'Sunlight still lifts water, so the air fills, but nothing pulls the drops down or the rivers along. When the air can hold no more, the rising stops too. The cycle needs both drivers.' : 'With no sunlight nothing rises, and the air rains itself dry in a few weeks. Gravity keeps draining lakes and groundwater, so the rivers still run. Now choose the other test: take gravity away.' },
    residence: { ask: S => 'Pink dye is stirred into ' + LAKES[S.p.lake].name + ', with its rivers running at ' + S.p.inflow + ' % of normal. When will half of the dye be gone?', options: [{ v: 'mo', label: 'Within a year' }, { v: 'yr', label: 'In a few years' }, { v: 'life', label: 'In a lifetime or more' }, { v: 'never', label: 'Never' }],
      answer: S => { const t = S.half != null ? S.half : lakeOf(S.p).tauDye * 0.693; return !isFinite(t) ? 'never' : t < 1 ? 'mo' : t < 20 ? 'yr' : 'life'; }, done: S => S.half != null || (lakeFlow(S.lk, S.p).out <= 1e-9 && S.ta > 7), why: S => { const l = LAKES[S.p.lake]; return S.half != null ? 'Half was gone after ' + ageSay(S.half) + '. The lake holds ' + fmtN(l.V) + ' km³, and its river takes away ' + sig(lakeFlow(S.lk, S.p).out, 2) + ' km³ of well-mixed water a year.' : (l.closed ? 'No river leaves Mono Lake. ' : 'So little water comes in that none flows out. ') + 'The water goes only to the air, and the air takes neither dye nor salt.'; } }
  };
  const p2 = p => 'Tray A is ' + soilSay(p, 0) + ', ' + (p.soil === 'paved' ? '' : p.wet + ' % wet already') + (p.soil === 'paved' ? '' : ';') + ' tray B is ' + soilSay(p, 1) + (p.soilB === 'paved' ? '' : ', ' + p.wetB + ' % wet already') + '.';
  const race = p => { const k = JSON.stringify([p.plant, p.area, p.vas, p.bag, p.lamp, p.lampD, p.airT, p.rh, p.wind, p.bore]); if (race.k !== k) { race.k = k; const R = raceRun(p); race.v = [Math.min(CAP.len, R.a.x), Math.min(CAP.len, R.b.x)]; } return race.v; };

  /* ============================================================
     REGISTRATION
     ============================================================ */
  /* what to do next, whatever has been moved so far */
  const driveHint = S => S.p.test === 'grav' ? (S.p.sun < 50 ? 'First give the Sun back: raise it' : S.p.grav > 0.05 ? 'Gold ring: lift the 1 kg weight' + (S.p.grav < 0.95 ? ' all the way, to 0' : '') : 'No gravity: now watch the water') : S.p.grav < 0.5 ? 'First give gravity back: pull the weight down' : S.p.sun > 5 ? 'Gold ring: pull the Sun ' + (S.p.sun < 95 ? 'all the way down, to 0' : 'down') : 'The Sun is off: now watch the rain and the rivers';
  const is = v => S => S.p.setup === v, opts = (O, f) => Object.keys(O).map(k => ({ value: k, label: f(O[k]) })), COVERS = [{ value: 'bare', label: 'bare' }, { value: 'grass', label: 'grass' }, { value: 'mulch', label: 'straw' }];
  const trayItems = b => { const s = b ? 'soilB' : 'soil', c = b ? 'coverB' : 'cover', w = b ? 'wetB' : 'wet', dirt = S => S.p[s] !== 'paved'; return [{ key: s, type: 'select', label: 'Soil', restructure: true, options: opts(SOILS, q => q.name.toLowerCase()) }, { key: c, type: 'select', label: 'On top', restructure: true, when: dirt, options: COVERS }, { key: w, label: 'Already wet', min: 0, max: 95, step: 5, unit: '% of full', restructure: true, when: dirt }]; };
  L.register({
    id: 'g6d-water-cycle',
    grade: 6, unit: '6D', topics: ['D1'],
    subject: 'earth',
    name: 'The Water Cycle Machine',
    chapter: 'Water, Atmosphere and Weather',
    exams: ['NGSS MS-ESS2-4', 'NGSS MS-ESS2-C', 'CAST'],
    weight: 'Unit anchor',
    is3D: true, bloom: false,
    autoplay: true,
    stageHint: S => ({ reservoirs: 'Drag the bottle along its rail', evaporate: 'Gold rings: the heat, and the lid’s cold', rain: 'Gold rings: rain valve, tilt of the trays', transpire: 'Gold ring: move the grow light', drivers: driveHint(S), residence: 'Gold ring: move the river gate' })[S.p.setup] + ' · drag to turn',
    predict: PREDICT,
    plain: S => PLAIN[S.p.setup],
    lede: 'Follow the water. Pour out <b>all the water on Earth</b> and see how little is left to drink. Make a cloud in a glass tank, and catch <b>fresh rain from salty water</b>. Send one storm down on two soils. Race the bubbles that two leafy shoots pull along a tube. Then switch off <b>the Sun</b>, take away <b>gravity</b>, and dye a real lake.',

    params: preset({}),
    presets: [
      { name: 'All of Earth’s water', params: preset({}) },
      { name: 'Pour out every store', params: preset({ stop: 5 }) },
      { name: 'Only the fresh water', params: preset({ view: 'fresh' }) },
      { name: 'Salty water under an icy lid', params: preset({ setup: 'evaporate' }) },
      { name: 'No lid: where does the vapour go?', params: preset({ setup: 'evaporate', lid: 'open' }) },
      { name: 'No heat, no lid: does water still leave?', params: preset({ setup: 'evaporate', lid: 'open', power: 0, roomRH: 30 }) },
      { name: 'A plain glass lid, not cold', params: preset({ setup: 'evaporate', lid: 'glass' }) },
      { name: 'Twice the heat, and a fan', params: preset({ setup: 'evaporate', power: 80, fan: 2 }) },
      { name: 'Sand against clay', params: preset({ setup: 'rain' }) },
      { name: 'Loam against clay, drier ground', params: preset({ setup: 'rain', soil: 'loam', wet: 30, wetB: 30, rate: 40 }) },
      { name: 'A grassy field against a car park', params: preset({ setup: 'rain', soil: 'loam', cover: 'grass', wet: 30, rate: 40, soilB: 'paved' }) },
      { name: 'Dry ground against soaked ground', params: preset({ setup: 'rain', soil: 'loam', soilB: 'loam', wet: 10, wetB: 90, rate: 40 }) },
      { name: 'Sand in a cloudburst: where does it go?', params: preset({ setup: 'rain', soil: 'sand', soilB: 'sandyLoam', rate: 100, dur: 60 }) },
      { name: 'Jelly under the leaves', params: preset({ setup: 'transpire' }) },
      { name: 'Jelly on top of the leaves', params: preset({ setup: 'transpire', vas: 'upper' }) },
      { name: 'A shoot in a plastic bag', params: preset({ setup: 'transpire', vas: 'none', bag: true }) },
      { name: 'Lights out', params: preset({ setup: 'transpire', lamp: false }) },
      { name: 'A fair test: two like shoots', params: preset({ setup: 'transpire', vas: 'none' }) },
      { name: 'The world today', params: preset({ setup: 'drivers' }) },
      { name: 'No Sun', params: preset({ setup: 'drivers', sun: 0 }) },
      { name: 'No gravity', params: preset({ setup: 'drivers', test: 'grav', grav: 0 }) },
      { name: 'A world without plants', params: preset({ setup: 'drivers', plants: 0 }) },
      { name: 'Dye in Lake Erie', params: preset({ setup: 'residence' }) },
      { name: 'Dye in Lake Tahoe', params: preset({ setup: 'residence', lake: 'tahoe' }) },
      { name: 'Mono Lake: where did its salt come from?', params: preset({ setup: 'residence', lake: 'mono', fill: 'new' }) },
      { name: 'Mono Lake with half its streams taken', params: preset({ setup: 'residence', lake: 'mono', inflow: 50 }) }
    ],

    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'The bottle', when: is('reservoirs'), items: [
        { key: 'view', type: 'select', label: 'Fill it with', restructure: true, options: [{ value: 'all', label: 'all of Earth’s water' }, { value: 'fresh', label: 'only its fresh water' }] },
        { key: 'stop', label: 'Pour as far as stop', min: 0, max: 5, step: 1, unit: '', fmt: v => v.toFixed(0) }] },
      { group: 'The dish', when: is('evaporate'), items: [
        { key: 'power', label: 'Hot plate', min: 0, max: 80, step: 1, unit: 'W', restructure: true },
        { key: 'dish', label: 'Dish across', min: 8, max: 20, step: 1, unit: 'cm', restructure: true },
        { key: 'salt', label: 'Salt in the water', min: 0, max: 200, step: 5, unit: 'g/kg', restructure: true }] },
      { group: 'The tank', when: is('evaporate'), items: [
        { key: 'lid', type: 'select', label: 'Lid', restructure: true, options: [{ value: 'ice', label: 'glass, chilled from above' }, { value: 'glass', label: 'plain glass' }, { value: 'open', label: 'none' }] },
        { key: 'lidT', label: 'Lid temperature', min: 0, max: 20, step: 1, unit: '°C', restructure: true, when: S => S.p.lid === 'ice' },
        { key: 'fan', label: 'Air stirred by a fan', min: 0, max: 3, step: 0.1, unit: 'm/s', restructure: true, fmt: v => v.toFixed(1) },
        { key: 'room', label: 'Room', min: 10, max: 35, step: 1, unit: '°C', restructure: true },
        { key: 'roomRH', label: 'Room humidity', min: 10, max: 90, step: 5, unit: '%', restructure: true }] },
      { group: 'The storm', when: is('rain'), items: [
        { key: 'rate', label: 'Rain', min: 5, max: 100, step: 5, unit: 'mm an hour', restructure: true },
        { key: 'dur', label: 'It lasts', min: 10, max: 60, step: 5, unit: 'min', restructure: true },
        { key: 'slope', label: 'Tilt of both trays', min: 1, max: 20, step: 1, unit: '°', restructure: true }] },
      { group: 'Tray A', when: is('rain'), items: trayItems(0) },
      { group: 'Tray B', when: is('rain'), items: trayItems(1) },
      { group: 'Shoot B: what you do to it', when: is('transpire'), items: [
        { key: 'vas', type: 'select', label: 'Jelly on its leaves', restructure: true, options: [{ value: 'none', label: 'none' }, { value: 'upper', label: 'on top' }, { value: 'lower', label: 'underneath' }, { value: 'both', label: 'both sides' }] },
        { key: 'bag', type: 'toggle', label: 'Plastic bag over it', restructure: true }] },
      { group: 'Both shoots', when: is('transpire'), items: [
        { key: 'plant', type: 'select', label: 'Plant', restructure: true, options: opts(PLANTS, q => q.name.toLowerCase()) },
        { key: 'area', label: 'Leaves on each', min: 60, max: 240, step: 10, unit: 'cm²', restructure: true },
        { key: 'lamp', type: 'toggle', label: 'Grow light on', restructure: true },
        { key: 'lampD', label: 'Light above the leaves', min: 10, max: 35, step: 1, unit: 'cm', restructure: true, when: S => S.p.lamp },
        { key: 'wind', label: 'Fan', min: 0, max: 4, step: 0.1, unit: 'm/s', restructure: true, fmt: v => v.toFixed(1) },
        { key: 'airT', label: 'Air', min: 5, max: 40, step: 1, unit: '°C', restructure: true },
        { key: 'rh', label: 'Humidity', min: 10, max: 95, step: 5, unit: '%', restructure: true },
        { key: 'bore', type: 'select', label: 'Inside of the tubes', restructure: true, options: [{ value: 0.5, label: '1 mm across' }, { value: 0.75, label: '1.5 mm across' }, { value: 1, label: '2 mm across' }] }] },
      { group: 'What drives the cycle', when: is('drivers'), items: [
        { key: 'test', type: 'select', label: 'Your test', display: true, restructure: true, options: [{ value: 'sun', label: 'switch off the Sun' }, { value: 'grav', label: 'take gravity away' }] },
        { key: 'sun', label: 'Sunlight', min: 0, max: 140, step: 5, unit: '% of today' },
        { key: 'grav', label: 'Gravity', min: 0, max: 1.5, step: 0.05, unit: 'times Earth’s', fmt: v => v.toFixed(2) },
        { key: 'plants', label: 'Plants', min: 0, max: 100, step: 5, unit: '% of today' }] },
      { group: 'The lake', when: is('residence'), items: [
        { key: 'lake', type: 'select', label: 'Lake', restructure: true, options: opts(LAKES, q => q.name + (q.closed ? ' (no river out)' : '')) },
        { key: 'fill', type: 'select', label: 'Mono Lake starts', restructure: true, when: S => S.p.lake === 'mono', options: [{ value: 'today', label: 'as it is today' }, { value: 'new', label: 'filled with fresh river water' }] },
        { key: 'inflow', label: 'Rivers in', min: 0, max: 200, step: 5, unit: '% of normal' }] }
    ],

    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ reservoirs: 'Every store in the litre', evaporate: 'Water leaving the dish, water caught', rain: 'Rain in, water off each tray', transpire: 'The race', drivers: 'Air, soil and rivers since you began', residence: 'Dye in the lake, year by year' })[S.p.setup], draw: plot1 },
      { title: S => ({ reservoirs: 'How long water stays in each store', evaporate: 'How much vapour air can hold', rain: 'Every soil, in every storm', transpire: 'Damp air slows the bubble', drivers: 'Less sunlight, less rain', residence: 'How long water stays: lakes and Earth’s stores' })[S.p.setup], draw: plot2 }
    ],
    readouts, equation, eqNote: EQ_NOTE,

    problems: [
      { source: 'CAST pattern · ratios', params: preset({ stop: 3 }),
        q: 'Earth has 1,386 million km³ of water, and 35.0 million km³ of it is fresh. If all of it filled a 1,000 mL bottle, how many millilitres would be fresh?',
        predict: { label: 'Fresh water in the litre', unit: 'mL', tol: 0.02 },
        measure: S => { const B = bottle(S.p); return RES.filter(r => !r.salt).reduce((s, r) => s + B.mL[r.k], 0); },
        working: '35.0 ÷ 1,386 = 0.0253, and 0.0253 × 1,000 mL = <b>25.3 mL</b>. Ice takes 17.6 mL of that and groundwater 7.6 mL, so lakes and rivers are left with about a drop.' },
      { source: 'CAST pattern · a system of stores and flows', params: preset({}),
        q: 'The air holds 12,900 km³ of water, and 486,000 km³ falls as rain and snow each year. About how many days does water stay in the air?',
        predict: { label: 'Days in the air', unit: 'days', tol: 0.03 },
        measure: () => residence('air') * 365.25,
        working: 'Time = store ÷ flow = 12,900 ÷ 486,000 = 0.0265 of a year, and 0.0265 × 365 days = <b>9.7 days</b>.' },
      { source: 'NGSS MS-ESS2-4 · reading a graph', params: preset({ setup: 'evaporate', room: 20, roomRH: 50, lid: 'open', power: 0 }),
        q: 'The room is at 20 °C and 50 % humidity. Use the graph of how much vapour air can hold. At what temperature would dew first form on a cold glass?',
        predict: { label: 'Dew forms at', unit: '°C', tol: 0.06 },
        measure: S => dewOf(S.p.roomRH / 100 * es(S.p.room)),
        working: 'At 20 °C full air holds 17.3 g in each m³, so this air, half full, holds 8.7 g. The curve passes 8.7 g at about <b>9.3 °C</b>. On any glass colder than that, dew forms.' },
      { source: 'CAST pattern · condensation', params: preset({ setup: 'evaporate' }),
        q: 'The tank holds 0.072 m³ of air. Full air holds 30.3 g of vapour in each m³ at 30 °C, but only 17.3 g at 20 °C. If full air in the tank cools from 30 to 20 °C, how many grams of water turn to drops?',
        predict: { label: 'Water turned to drops', unit: 'g', tol: 0.03 },
        measure: () => (rhoSat(30) - rhoSat(20)) * CH.V,
        working: '30.3 − 17.3 = 13.0 g for each m³, and 13.0 × 0.072 = <b>0.94 g</b>: about 19 drops, out of air that looked empty.' },
      { source: 'CAST pattern · reading an experiment', params: preset({ setup: 'rain', soil: 'loam', wet: 30, wetB: 30, rate: 40 }),
        q: 'Run the storm on loam and clay to the end. How many more millimetres of rain ran off the clay than off the loam?',
        predict: { label: 'Extra runoff from clay', unit: 'mm', tol: 0.05 },
        measure: S => trayEnd(S.p)[1] - trayEnd(S.p)[0],
        working: 'The clay shed 13.1 mm of the 20 mm that fell and the loam 7.8 mm: 13.1 − 7.8 = <b>5.3 mm</b>. Loam lets water through about ten times faster than clay.' },
      { source: 'CAST pattern · people and runoff', params: preset({ setup: 'rain', soil: 'paved', soilB: 'loam', coverB: 'grass', wetB: 30, rate: 40 }),
        q: 'Rain falls at 40 mm an hour for half an hour on a tray of pavement of 0.1 m², where each millimetre of rain is 100 mL. About how many litres run off?',
        predict: { label: 'Runoff', unit: 'L', tol: 0.03 },
        measure: S => trayEnd(S.p)[0] * TRAY.L * TRAY.W,
        working: 'Half an hour at 40 mm an hour is 20 mm of rain. 20 × 100 mL = 2,000 mL, so about <b>2.0 L</b>. The grass on the other tray sheds 0.25 L of the same storm.' },
      { source: 'CAST pattern · rates', params: preset({ setup: 'transpire' }),
        q: 'Read the speed of bubble A, the plain sunflower shoot. How far would it move in 3 minutes?',
        predict: { label: 'Distance in 3 minutes', unit: 'mm', tol: 0.04 },
        measure: S => bubbleSpeed(shootP(S.p, false)) * 3,
        working: 'The meter reads 52.4 mm a minute. 52.4 × 3 = <b>157 mm</b>.' },
      { source: 'NGSS MS-ESS2-4 · reading a graph', params: preset({ setup: 'drivers', sun: 50 }),
        q: 'Use the graph “Less sunlight, less rain”. With half of today’s sunlight, how much rain and snow would fall each year once the world has settled?',
        predict: { label: 'Rain and snow', unit: 'thousand km³ a year', tol: 0.06 },
        measure: S => { const c = SETTLE(S.p); return c.find(q => q[0] === 50)[1]; },
        working: 'At 50 % sunlight the curve stands at about <b>320</b> thousand km³ a year, against 486 today. It falls by a third, not by half: the drier air takes water up more easily.' },
      { source: 'CAST pattern · equal shares, equal times', params: preset({ setup: 'residence', lake: 'erie' }),
        q: 'Lake Erie loses half of any dye in 1.8 years. What percentage of the dye is left after 3.6 years?',
        predict: { label: 'Dye left', unit: '%', tol: 0.03 },
        measure: S => 100 * Math.exp(-3.6 / lakeOf(S.p).tauDye),
        working: 'After 1.8 years half is left: 50 %. After another 1.8 years half of that: <b>25 %</b>. It is not zero. The river takes a share of what is there, not a fixed amount.' }
    ],

    walkthrough: [
      { title: 'Sharing out the litre', ask: 'All of Earth’s water is in one litre. How much do you think lakes, rivers, soil, clouds and living things share?', reveal: 'About two drops. The sea is 965 mL, salty groundwater 9 mL, ice 18 mL and fresh groundwater 8 mL. The water you see in lakes and rivers is about one and a third drops.', params: preset({ stop: 5 }) },
      { title: 'What is a cloud?', ask: 'In a few minutes a white mist will hang under the icy lid. Will that mist be water vapour?', reveal: 'No. Vapour is an invisible gas: the clear air just above the dish holds plenty. The mist is made of tiny drops of <b>liquid</b> water. A cloud is what you see when vapour turns back.', params: preset({ setup: 'evaporate' }) },
      { title: 'Why is rain not salty?', ask: 'The dish holds salty water, like the sea. Where does the salt go?', reveal: 'Nowhere. It stays in the dish, which gets saltier. Only water becomes vapour, so the drops in the cylinder are fresh. That is where all our fresh water comes from.', params: preset({ setup: 'evaporate', salt: 100, power: 60 }) },
      { title: 'Does evaporation need a stove?', ask: 'No lid and no heat. Does water still leave? What happens to its temperature?', reveal: 'It still leaves, slowly, and the water cools below the room. Every gram that turns to vapour takes energy with it. On Earth that energy comes from the Sun.', params: preset({ setup: 'evaporate', lid: 'open', power: 0, roomRH: 30 }) },
      { title: 'A field or a car park?', ask: 'The same storm falls on grass and on pavement. Where does the water go on each?', reveal: 'Grass and its roots let most of the rain in. Pavement lets in none, so nearly all of it runs off at once. That is why cities flood quickly and why the streams near them rise so fast.', params: preset({ setup: 'rain', soil: 'loam', cover: 'grass', wet: 30, rate: 40, soilB: 'paved' }) },
      { title: 'Where are the leaf’s doors?', ask: 'Jelly on top of the leaves, or jelly underneath: which slows the bubble more?', reveal: 'Underneath. Most of the pores are there. Water leaves a plant as vapour through those pores: that is <b>transpiration</b>, the living part of the water cycle. Now choose jelly on top and race again: how much does it slow B this time?', params: preset({ setup: 'transpire', plant: 'bean' }) },
      { title: 'Two drivers', ask: 'The Sun is off. Which stops first, the rain or the rivers?', reveal: 'The rain, within weeks: nothing is rising to feed it. Gravity still drains lakes and groundwater, so rivers run on, lower and lower. Now try no gravity: water rises, but nothing falls.', params: preset({ setup: 'drivers', sun: 0 }) },
      { title: 'How long does water stay?', ask: 'Lake Erie loses half its dye in under two years. Mono Lake has no river out. When does its dye go?', reveal: 'It never does. Water leaves Mono Lake only to the air, and leaves everything else behind. After thousands of years its salt has built up to more than twice the sea’s.', params: preset({ setup: 'residence', lake: 'mono', fill: 'new' }) }
    ],

    quiz: [
      { q: 'If all Earth’s water filled a 1 litre bottle, fresh lakes and rivers would be about', options: ['one spoonful', 'one drop', 'one cupful', 'half the bottle'], answer: 1, why: 'About one and a third drops. The sea takes 965 mL, and most fresh water is ice or underground.' },
      { q: 'A cloud is made of', options: ['water vapour', 'smoke', 'dust only', 'tiny drops of liquid water or bits of ice'], answer: 3, why: 'Vapour is a gas you cannot see. You see a cloud because vapour has turned back into drops.' },
      { q: 'Rain falls at 30 mm an hour on soil that can take in 10 mm an hour. What happens to the rest?', options: ['it makes puddles and runs off', 'the soil takes it in faster', 'it turns to vapour at once', 'it goes back up'], answer: 0, why: 'A soil takes water in only so fast. The rest stands in the hollows, and when they are full it runs off.' },
      { q: 'How does most water leave a plant?', options: ['as drops from the roots', 'through the flowers', 'as vapour, through tiny pores in the leaves', 'it does not leave'], answer: 2, why: 'Block the pores with jelly and the bubble slows. This is transpiration.' },
      { q: 'What powers the water cycle?', options: ['wind and tides', 'sunlight and gravity', 'the Moon', 'plants and animals'], answer: 1, why: 'Sunlight lifts water into the air. Gravity brings it down as rain and runs it back to the sea.' },
      { q: 'A lake’s river takes away one tenth of its water each year. A bigger lake with the same river would lose dye', options: ['faster', 'at the same speed', 'more slowly', 'all at once'], answer: 2, why: 'Time = water held ÷ water leaving. More water and the same river means a longer stay.' }
    ],

    notes: '<p><b>Stores.</b> The sea holds 96.5 % of Earth’s water. Of the 2.5 % that is fresh, 69 % is ice and 30 % is underground. Lakes, rivers, soil and air share what little is left.</p>' +
      '<p><b>Up.</b> Sunlight warms water, and some of it leaves as vapour. Plants add more through their leaves. Warm air can hold more vapour than cold air, so when air rises and cools, the extra turns into drops: a cloud.</p>' +
      '<p><b>Down.</b> Gravity brings the drops down. Rain soaks in as fast as the soil allows. The rest runs off, and a paved street sheds nearly all of it.</p>' +
      '<p><b>Staying.</b> Water stays about 9 days in the air, a few weeks in a river, years in a lake, and thousands of years in the sea and the deep ice. The more a store holds and the less flows through, the longer the stay, for water and for pollution.</p>' +
      '<div class="pyq"><em>Misconception to catch</em> “The water cycle is one circle: sea, cloud, rain, river, sea.” Most rain falls straight back into the sea, and a drop can skip steps or wait 10,000 years in ice. It is a set of stores with flows between them. And a cloud is not vapour: it is drops.</div>'
  });

  L.models = L.models || {};
  L.models['g6d-water-cycle'] = { es, rhoSat, latent, dewOf, dewOfRho, aw, RES, RESK, TOTAL, FRESH, residence, bottle, stopsOf, THROUGH,
    CH, hcOf, hmOf, chamberStart, chamberStep, chamberRun, chamberRates, chamberWater, dishNet, rhOf,
    SOILS, COVER, TRAY, trayP, soilOf, trayStart, trayStep, trayRun, trayWater, trayEnd, ponding, frontOf, dropD0, dropV,
    PLANTS, lightOf, leafOf, potStart, potStep, shootP, raceRun, bubbleSpeed,
    W0, FL0, TAU_AIR, worldStart, worldRates, worldStep, worldWater, SETTLE,
    LAKES, RIVER_SALT, lakeFlow, lakeOf, lakeStart, lakeStep, flowsNow, PREDICT };
})(window.InsightLab);
