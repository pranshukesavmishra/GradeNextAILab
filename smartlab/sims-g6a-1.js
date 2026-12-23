/* ============================================================
   GRADE 6 · UNIT A · SYSTEMS AND SUBSYSTEMS
   6A-1  The Living Tank — Parts, Boundaries and Flows
   (A1 Systems and subsystems · A2 Boundaries, inputs and outputs)

   A planted 54-litre aquarium, integrated as the coupled system it is:
     · dissolved O₂ — plants and algae make it in the light, everything
       respires it, bacteria burn it oxidising ammonia, the surface trades it
       with the air (published solubility, Benson & Krause);
     · carbon — the full carbonate system (DIC and alkalinity → CO₂, HCO₃⁻,
       CO₃²⁻, pH, with the Harned constants), so plants drive pH up by day and
       respiration pulls it down by night;
     · nitrogen — fish excrete ammonia, two bacterial populations on the
       filter media turn it to nitrite and nitrate (Monod kinetics, growing
       from a seed in a new filter), plants and algae take it up; the toxic
       free-NH₃ fraction follows pH and temperature (Emerson);
     · heat — heater and thermostat, lamp light absorbed as heat, losses to
       the room and to evaporation;
     · a shoal — every fish an agent following three local rules.
   Nothing is keyframed: every number on the stage was integrated.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, fmt, E, Camera } = L;

  /* ---------------- physical constants and chemistry ---------------- */
  const MW_O2 = 31.998, MW_CO2 = 44.009, MW_C = 12.011, MW_N = 14.007, MW_NH3 = 17.031;
  const CP_W = 4186;                         // J kg⁻¹ K⁻¹
  const LV = 2.44e6;                         // J kg⁻¹, latent heat at ~25 °C
  const E_PHOTON = 0.2175;                   // J per µmol of PAR photons (mean ~550 nm)
  const E_O2 = 478e3;                        // J stored per mol O₂ evolved (glucose: 2870 kJ / 6)
  const PPM_CO2 = 420e-6;                    // atm, today's air

  /* O₂ solubility in fresh water at 1 atm, mg/L (Benson & Krause 1984) */
  function o2sat(Tc) {
    const T = Tc + 273.15;
    return Math.exp(-139.34411 + 1.575701e5 / T - 6.642308e7 / (T * T) +
                    1.2438e10 / (T * T * T) - 8.621949e11 / (T * T * T * T));
  }
  /* CO₂ solubility, mol L⁻¹ atm⁻¹ (Weiss 1974, fresh water) */
  function kHco2(Tc) {
    const T = Tc + 273.15;
    return Math.exp(-58.0931 + 90.5069 * (100 / T) + 22.294 * Math.log(T / 100));
  }
  /* carbonic acid and water constants (Harned & Davis 1943; Harned & Scholes 1941) */
  const pK1 = Tk => 3404.71 / Tk + 0.032786 * Tk - 14.8435;
  const pK2 = Tk => 2902.39 / Tk + 0.02379 * Tk - 6.4980;
  const pKw = Tk => 4470.99 / Tk - 6.0875 + 0.01706 * Tk;
  /* ammonium ⇌ ammonia (Emerson et al. 1975) */
  const pKa = Tk => 0.09018 + 2729.92 / Tk;
  /* saturation vapour pressure, kPa (Tetens) */
  const esat = Tc => 0.6108 * Math.exp(17.27 * Tc / (Tc + 237.3));

  /* Carbonate speciation: given DIC (mmol/L) and carbonate alkalinity
     (meq/L), find [H⁺] by bisection on the charge balance
       Alk = HCO₃⁻ + 2 CO₃²⁻ + OH⁻ − H⁺ .
     Returns pH and CO₂, HCO₃⁻, CO₃²⁻ in mmol/L. */
  function speciate(DIC, Alk, Tc) {
    const Tk = Tc + 273.15;
    const K1 = Math.pow(10, -pK1(Tk)), K2 = Math.pow(10, -pK2(Tk)), Kw = Math.pow(10, -pKw(Tk));
    const dic = Math.max(1e-9, DIC) * 1e-3, alk = Alk * 1e-3;
    let lo = 2, hi = 12;
    for (let it = 0; it < 46; it++) {
      const pH = 0.5 * (lo + hi), H = Math.pow(10, -pH);
      const den = H * H + K1 * H + K1 * K2;
      const a1 = K1 * H / den, a2 = K1 * K2 / den;
      const f = dic * (a1 + 2 * a2) + Kw / H - H - alk;
      if (f > 0) hi = pH; else lo = pH;          // f rises with pH
    }
    const pH = 0.5 * (lo + hi), H = Math.pow(10, -pH);
    const den = H * H + K1 * H + K1 * K2;
    return { pH, co2: dic * H * H / den * 1e3, hco3: dic * K1 * H / den * 1e3, co3: dic * K1 * K2 / den * 1e3 };
  }
  /* DIC (mmol/L) of water at air equilibrium for a given alkalinity */
  function dicAtAir(Alk, Tc) {
    const co2eq = kHco2(Tc) * PPM_CO2 * 1e3;      // mmol/L
    let lo = 0, hi = 20;
    for (let it = 0; it < 50; it++) {
      const m = 0.5 * (lo + hi);
      if (speciate(m, Alk, Tc).co2 > co2eq) hi = m; else lo = m;
    }
    return 0.5 * (lo + hi);
  }
  function freeNH3frac(pH, Tc) { return 1 / (1 + Math.pow(10, pKa(Tc + 273.15) - pH)); }

  /* ---------------- the tank ---------------- */
  const TANK = { L: 0.60, W: 0.30, H: 0.36, water: 0.33, gravel: 0.05, glass: 0.006 };
  const AREA = TANK.L * TANK.W;                                   // m², the free surface
  const VOL = TANK.L * TANK.W * (TANK.water - TANK.gravel) * 1000  // L of open water
            + TANK.L * TANK.W * TANK.gravel * 0.40 * 1000;          // + pore water in the gravel
  const UA = 4.0;              // W/K through glass and surface (a 54 L tank loses ~20 W at 5 K)
  const HEATER_W = 50;
  const PPE = 2.4;             // µmol PAR per joule of LED input (typical white LED fixture)
  const F_INTO = 0.55;         // fraction of the lamp's light that reaches the water
  const K_WATER = 0.8;         // m⁻¹, clear aquarium water
  const EPS_ALG = 0.25;        // m⁻¹ per (mg DW/L) of suspended algae
  const Z_PLANT = 0.15;        // m, mean depth of the leaves
  const EVAP_K = 0.018;        // kg h⁻¹ m⁻² kPa⁻¹ — about a litre a week from an open 60 cm tank

  /* biology — per gram dry weight, at 25 °C; C and N contents of each pool */
  const PLANT = { pmax: 10, ik: 90, resp: 0.6, kn: 0.05, kc: 1.0, bic: 0.40, cfrac: 0.40, nc: 0.075, turn: 0.0004 };
  // suspended algae: ~0.15 mg C per mg C per hour at saturation (1–2 doublings a day), Redfield N:C
  const ALGA  = { pmax: 150, ik: 60, resp: 7.5, kn: 1.0, kc: 0.8, bic: 0.30, cfrac: 0.45, nc: 0.176, loss: 0.012 };
  /* Redox bookkeeping, per mol: fixing C releases 1 O₂ and respiring it takes 1 back; assimilating
     nitrate-N releases 2 O₂ more (NO₃⁻ → NH₃), and nitrifying that N back takes 1.5 + 0.5. So
     Ω = O₂ + 1.5·NO₂⁻ + 2·NO₃⁻ − organic C is conserved in a sealed vessel — checked, not assumed. */
  const O2_PER_NO3N = 2 * MW_O2 / MW_N;     // 4.57 mg O₂ per mg nitrate-N assimilated
  const FISH = { wet: 0.40, cPerFish: 45, rO2: 0.45, q10: 2.2, nc: 0.24 };  // neon tetra: 0.4 g, 45 mg C
  const FOOD = { c: 0.45, n: 0.072 };        // flake food: 45 % C, 45 % protein → 7.2 % N
  const ASSIM = 0.8;
  // nitrifiers in a biofilm: slow maintenance losses, so a mature filter holds ammonia near 0.02 mg N/L
  const BACT = { mu1: 0.045, b1: 0.002, K1: 0.5, mu2: 0.030, b2: 0.002, K2: 0.5, Ko: 0.5, FAi: 0.5 };
  const DECAY = 0.02;          // h⁻¹, detritus at 25 °C
  const q10 = (T, q) => Math.pow(q, (T - 25) / 10);

  /* state layout */
  const O2 = 0, DIC = 1, TAN = 2, NO2 = 3, NO3 = 4, TW = 5, PC = 6, AC = 7, FC = 8,
        DC = 9, DN = 10, V1 = 11, V2 = 12, ALK = 13, HO2 = 14, HC = 15, NF = 16, SC = 17, NS = 18;
  /* The gravel of an established tank holds organic mulm that rots for months: a slow,
     steady source of CO₂ and ammonia and a steady O₂ demand, day and night. */
  const MULM = { k: 0.00008, nc: 0.10 };     // h⁻¹ at 25 °C (0.002 a day, within the 0.001–0.005 measured for old sediment), and its N:C

  /* ---------------- one vessel: the tank, or the sealed sphere ----------------
     cfg: vol (L), area (m²), open (air above) or closed (headspace air, L),
     parts switched on or off, the light it receives, what feeds its consumers. */
  function vessel(cfg) {
    const y = new Float64Array(NS);
    const V = cfg.vol, T0 = cfg.T0;
    y[O2] = o2sat(T0);
    y[ALK] = cfg.kh * 0.357;                              // meq/L per dKH
    y[DIC] = dicAtAir(y[ALK], T0) * MW_C;                 // mg C/L
    y[TAN] = 0.02; y[NO2] = 0.01; y[NO3] = cfg.no3 == null ? 2.5 : cfg.no3;   // mg N/L
    y[TW] = T0;
    y[PC] = cfg.plantsG * 1000 * PLANT.cfrac;              // mg C
    y[AC] = cfg.algaeC;                                   // mg C
    y[FC] = cfg.consumers * cfg.cEach;                    // mg C
    y[NF] = cfg.consumers;                                // how many are alive
    y[DC] = cfg.detC || 50; y[DN] = (cfg.detC || 50) * 0.10;
    y[V1] = cfg.v1; y[V2] = cfg.v2;
    y[SC] = cfg.mulm || 0;                                // mg C of mulm in the gravel
    if (cfg.headspace) {                                  // closed: the air inside is part of the system
      const nAir = 101.325 * cfg.headspace / (8.314 * (T0 + 273.15));   // mol of gas in the headspace
      y[HO2] = nAir * 0.2095 * MW_O2 * 1000;              // mg O₂
      y[HC] = nAir * PPM_CO2 * MW_C * 1000;               // mg C as CO₂
    }
    return { cfg, y, t: 0, heatOn: false, flux: {}, deaths: 0, dead: 0 };
  }

  /* the light the vessel's producers see, µmol m⁻² s⁻¹, at clock time tod (h) */
  function lightAt(cfg, tod) {
    if (cfg.window) {                                     // a windowsill: a sine day, 07:00–19:00
      const d = Math.sin((tod - 7) / 12 * Math.PI);
      return d > 0 ? cfg.window * d : 0;
    }
    const lampOn = cfg.lamp && cfg.photo > 0 && ((tod - 9 + 24) % 24) < cfg.photo;
    const surf = lampOn ? PPE * cfg.lampW * F_INTO / cfg.area : 0;
    const day = (tod >= 7 && tod < 19) ? cfg.roomLight : 0;   // a little daylight from the room
    return surf + day;
  }

  /* the derivatives, and every flux the ledger shows, for state y at clock time */
  function derive(v, y, tod, dy, keep) {
    const c = v.cfg, V = c.vol;
    const T = y[TW], fT = q10(T, 2), fTf = q10(T, FISH.q10);
    const hot = T > 30 ? Math.max(0, 1 - (T - 30) / 8) : 1;
    const sp = speciate(y[DIC] / MW_C, y[ALK], T);
    const co2 = sp.co2 * MW_CO2;                         // mg/L
    const hco3 = sp.hco3;                                // mmol/L
    const o2 = Math.max(0, y[O2]);
    const tan = Math.max(0, y[TAN]), no2 = Math.max(0, y[NO2]), no3 = Math.max(0, y[NO3]);
    const nav = tan + no3;

    /* light: through the water and any suspended algae */
    const algMgL = Math.max(0, y[AC]) / ALGA.cfrac / V;  // mg DW/L
    const I0 = lightAt(c, tod);
    const att = Math.exp(-(K_WATER + EPS_ALG * algMgL) * (c.depth || Z_PLANT));
    const Ip = I0 * att;

    /* producers */
    const pdw = Math.max(0, y[PC]) / PLANT.cfrac / 1000; // g DW
    const adw = Math.max(0, y[AC]) / ALGA.cfrac / 1000;
    const fCp = (1 - PLANT.bic) * co2 / (PLANT.kc + co2) + PLANT.bic * hco3 / (0.5 + hco3);
    const fCa = (1 - ALGA.bic) * co2 / (ALGA.kc + co2) + ALGA.bic * hco3 / (0.5 + hco3);
    let Pg = PLANT.pmax * pdw * Math.tanh(Ip / PLANT.ik) * fT * hot * fCp * (nav / (PLANT.kn + nav));
    // quantum cap: no more O₂ than the photons the leaves actually absorb, at 10 per O₂
    const photonsIn = I0 * c.area * att;                 // µmol/s reaching leaf depth
    const absP = 1 - Math.exp(-0.05 * pdw);
    Pg = Math.min(Pg, photonsIn * absP / 10 * MW_O2 * 3.6);   // mg O₂/h
    const Ag = ALGA.pmax * adw * Math.tanh(Ip / ALGA.ik) * fT * hot * fCa * (nav / (ALGA.kn + nav));
    const Rp = PLANT.resp * pdw * fT, Ra = ALGA.resp * adw * fT;           // mg O₂/h
    const fixP = Pg / MW_O2 * MW_C, fixA = Ag / MW_O2 * MW_C;       // mg C/h, one O₂ per C
    const resP = Rp / MW_O2 * MW_C, resA = Ra / MW_O2 * MW_C;
    const turnP = PLANT.turn * Math.max(0, y[PC]);
    // settling, microbes, the filter sponge — attached algae (the sphere's) barely settle
    const lossA = ((c.algLoss == null ? ALGA.loss : c.algLoss) + (c.filter ? 0.004 : 0)) * Math.max(0, y[AC]);
    // nitrogen for growth, ammonium first
    const gP = Math.max(0, fixP - resP) * PLANT.nc, gA = Math.max(0, fixA - resA) * ALGA.nc;
    const needN = gP + gA;
    const fromTAN = Math.min(needN, needN * tan / Math.max(1e-9, nav)), fromNO3 = needN - fromTAN;
    // a starving producer (respiration > fixation) releases its nitrogen
    const relN = Math.max(0, resP - fixP) * PLANT.nc + Math.max(0, resA - fixA) * ALGA.nc;

    /* consumers: fish fed flakes, or shrimp grazing algae */
    const nAlive = Math.max(0, y[NF]);
    const cnd = y[FC] / Math.max(1e-9, nAlive * c.cEach);           // body condition of the living, 1 = normal
    const nCons = Math.max(0, y[FC]) / c.cEach;                     // in normal-sized animals, for metabolism
    const wet = nCons * c.wetEach;
    const Rf = FISH.rO2 * wet * fTf * c.metab;                     // mg O₂/h
    const resF = Rf / MW_O2 * MW_C;
    let ingC = 0, ingN = 0, uneatenC = 0, uneatenN = 0, grazeC = 0;
    if (c.food > 0) {
      const inC = c.food * 1000 * FOOD.c / 24, inN = c.food * 1000 * FOOD.n / 24;   // mg/h offered
      const maxC = 0.03 * nAlive * c.wetEach * 1000 * FOOD.c / 24 * clamp((1.5 - cnd) / 0.5, 0, 1); // 3 % body weight a day
      const eat = nAlive > 0.5 ? Math.min(inC, maxC) : 0;
      ingC = eat; ingN = eat * inN / inC; uneatenC = inC - eat; uneatenN = inN - ingN;
    }
    if (c.graze) {                                                  // Holling type II on algae, until full
      const aC = Math.max(0, y[AC]) / V;
      grazeC = 0.04 * Math.max(0, y[FC]) * aC / (2 + aC) * fT * clamp((1.5 - cnd) / 0.5, 0, 1);
      ingC += grazeC; ingN += grazeC * ALGA.nc;
    }
    const assC = ASSIM * ingC, assN = ASSIM * ingN;
    // tissue can only be built as far as the nitrogen eaten allows (flakes carry less N per C
    // than fish flesh); carbon beyond that is burned, which is what an overfed animal does
    let growF = assC - resF;                                        // mg C/h into (or out of) tissue
    let extraC = 0;
    if (growF > 0 && growF * FISH.nc > assN) { extraC = growF - assN / FISH.nc; growF -= extraC; }
    const exN = growF >= 0 ? assN - growF * FISH.nc : assN - growF * FISH.nc;   // the rest leaves as ammonia
    const egC = ingC - assC, egN = ingN - assN;

    /* water quality and the fish's fate */
    const fa = tan * freeNH3frac(sp.pH, T) * MW_NH3 / MW_N;        // mg NH₃/L
    const no2ion = no2 * 46.006 / MW_N;                             // mg NO₂⁻/L
    let mort = 0;
    if (o2 < 1.3) mort += 0.25 * (1.3 - o2) / 1.3;
    if (fa > 0.3) mort += 0.02 * (fa / 0.3 - 1);
    if (no2ion > 5) mort += 0.004 * (no2ion / 5 - 1);
    if (T > 33 || T < 16) mort += 0.08;
    if (cnd < 0.6 && nAlive > 0.01) mort += 0.02;                   // starving
    const dieC = mort * Math.max(0, y[FC]);

    /* decomposition and nitrification */
    const dec = DECAY * fT * o2 / (1 + o2);
    const mulC = MULM.k * fT * o2 / (0.5 + o2) * Math.max(0, y[SC]);
    const decC = dec * Math.max(0, y[DC]) + mulC, decN = dec * Math.max(0, y[DN]) + mulC * MULM.nc;
    const flow = c.filter ? 1 : 0.12;                               // no flow → the media starve
    const fo = o2 / (BACT.Ko + o2);
    const s1 = tan / (BACT.K1 + tan) * fo * fT * flow;
    const inhib = 1 / (1 + fa / BACT.FAi);                          // free ammonia inhibits nitrite oxidisers
    const s2 = no2 / (BACT.K2 + no2) * fo * fT * flow * inhib;
    const r1 = Math.max(0, y[V1]) * s1 * V / 54, r2 = Math.max(0, y[V2]) * s2 * V / 54;   // mg N/h

    /* exchange with the air: open surface, or the sealed headspace */
    const kO2 = c.kx, kCO2 = 0.9 * c.kx;
    let exO2, exC;                                                  // mg/h INTO the water
    if (c.headspace) {
      const nAir = 101.325 * c.headspace / (8.314 * (T + 273.15));
      const pO2 = (y[HO2] / 1000 / MW_O2) / nAir, pCO2 = (y[HC] / 1000 / MW_C) / nAir;   // atm
      exO2 = kO2 * (o2sat(T) * pO2 / 0.2095 - o2) * V;
      exC = kCO2 * (kHco2(T) * pCO2 * MW_CO2 * 1e3 - co2) * V * MW_C / MW_CO2;
    } else {
      exO2 = kO2 * (o2sat(T) - o2) * V;
      exC = kCO2 * (kHco2(T) * PPM_CO2 * MW_CO2 * 1e3 - co2) * V * MW_C / MW_CO2;
    }

    /* heat */
    let heat = 0;
    if (c.heater && v.heatOn) heat += HEATER_W;
    const lightW = photonsInW(c, tod);
    // an agitated surface (pump, filter return) evaporates about 40 % faster
    const evap = c.headspace ? 0 : Math.max(0, EVAP_K * c.area * (esat(T) - 0.5 * esat(c.roomT)) * (c.agitate ? 1.4 : 1));
    const evapW = evap * LV / 3600;
    const lossW = c.ua * (T - c.roomT);
    const bioW = (Rp + Ra + Rf) / 1000 / MW_O2 * E_O2 / 3600 + decC / 1000 / MW_C * E_O2 / 3600;
    const storeW = (Pg + Ag) / 1000 / MW_O2 * E_O2 / 3600;          // light held as chemical energy

    /* water changes: continuous dilution toward tap water */
    const wc = c.change / 100 / 168;                                // h⁻¹
    const tapKey = c.kh + '|' + c.roomT;                            // solving for it is costly: cache it
    if (c._tapKey !== tapKey) { c._tapKey = tapKey; c._tapDIC = dicAtAir(c.kh * 0.357, c.roomT) * MW_C; }
    const tapDIC = c._tapDIC;

    /* assemble */
    const RfAll = Rf + extraC / MW_C * MW_O2;                       // O₂ for the extra burning too
    const o2use = Rp + Ra + RfAll + decC * MW_O2 / MW_C + 1.5 * MW_O2 / MW_N * r1 + 0.5 * MW_O2 / MW_N * r2;
    const o2make = Pg + Ag + O2_PER_NO3N * fromNO3;                 // nitrate reduction frees O₂ too
    dy[O2] = (o2make - o2use + exO2) / V - wc * (y[O2] - o2sat(c.roomT));
    dy[DIC] = (resP + resA + resF + extraC + decC - fixP - fixA + exC) / V - wc * (y[DIC] - tapDIC);
    dy[TAN] = (exN + decN + relN - fromTAN - r1) / V - wc * y[TAN];
    dy[NO2] = (r1 - r2) / V - wc * y[NO2];
    dy[NO3] = (r2 - fromNO3) / V - wc * (y[NO3] - 0.2);
    dy[TW] = 3600 * (heat + lightW + bioW - storeW - lossW - evapW) / (V * CP_W);
    dy[PC] = fixP - resP - turnP;
    dy[AC] = fixA - resA - lossA - grazeC;
    dy[FC] = growF - dieC;
    dy[NF] = -mort * nAlive;
    dy[SC] = -mulC;
    dy[DC] = uneatenC + egC + turnP + lossA + dieC - (decC - mulC);      // the mulm pays for its own decay (SC, below)
    dy[DN] = uneatenN + egN + turnP * PLANT.nc + lossA * ALGA.nc + dieC * FISH.nc - (decN - mulC * MULM.nc);
    dy[V1] = Math.max(0, y[V1]) * (BACT.mu1 * s1 - BACT.b1);
    dy[V2] = Math.max(0, y[V2]) * (BACT.mu2 * s2 - BACT.b2);
    // alkalinity, eq per mol N: ammonia released +1 (NH₃ takes up H⁺), nitrified −2,
    // nitrate taken up +1, ammonium taken up −1 — a closed nitrogen loop leaves it unchanged
    dy[ALK] = ((exN + decN + relN) - 2 * r1 + fromNO3 - fromTAN) / MW_N / V - wc * (y[ALK] - c.kh * 0.357);
    dy[HO2] = c.headspace ? -exO2 : 0;
    dy[HC] = c.headspace ? -exC : 0;

    if (keep) {
      const f = v.flux;
      f.Pg = Pg; f.Ag = Ag; f.Rp = Rp; f.Ra = Ra; f.Rf = RfAll; f.o2use = o2use; f.o2make = o2make; f.extraC = extraC; f.exO2 = exO2; f.exC = exC;
      f.fixP = fixP; f.fixA = fixA; f.resP = resP; f.resA = resA; f.resF = resF + extraC; f.decC = decC; f.decN = decN;
      f.dAir = o2 < 1.3 ? 0.25 * (1.3 - o2) / 1.3 : 0; f.dNh3 = fa > 0.3 ? 0.02 * (fa / 0.3 - 1) : 0; f.dNit = no2ion > 5 ? 0.004 * (no2ion / 5 - 1) : 0; f.dHot = T > 33 ? 0.08 : 0; f.dCold = T < 16 ? 0.08 : 0; f.dFood = cnd < 0.6 && nAlive > 0.01 ? 0.02 : 0; f.r1 = r1; f.r2 = r2; f.exN = exN; f.upN = needN; f.fromTAN = fromTAN; f.fromNO3 = fromNO3;
      f.ingC = ingC; f.uneatenC = uneatenC; f.egC = egC; f.turnP = turnP; f.lossA = lossA; f.grazeC = grazeC; f.dieC = dieC;
      f.foodC = c.food > 0 ? c.food * 1000 * FOOD.c / 24 : 0;
      f.heat = heat; f.lightW = lightW; f.lossW = lossW; f.evapW = evapW; f.evap = evap; f.bioW = bioW; f.storeW = storeW;
      f.lampW = lampOn(c, tod) ? c.lampW : 0;
      f.I0 = I0; f.Ip = Ip; f.att = att; f.pH = sp.pH; f.co2 = co2; f.hco3 = hco3; f.fa = fa; f.no2ion = no2ion;
      f.mort = mort; f.cond = cnd; f.algMgL = algMgL; f.nCons = nCons; f.alive = nAlive;
    }
  }
  function lampOn(c, tod) { return !c.window && c.lamp && c.photo > 0 && ((tod - 9 + 24) % 24) < c.photo; }
  /* radiant power of the light entering the water, W */
  function photonsInW(c, tod) { return lightAt(c, tod) * c.area * E_PHOTON; }

  const NONNEG = [O2, TAN, NO2, NO3, PC, AC, FC, DC, DN, HO2, HC, NF, SC];
  /* advance a vessel by dt hours, RK4 in substeps of at most 0.05 h */
  const K1 = new Float64Array(NS), K2 = new Float64Array(NS), K3 = new Float64Array(NS),
        K4 = new Float64Array(NS), TMP = new Float64Array(NS);
  function advance(v, dt, t0, hmax) {
    const n = Math.max(1, Math.ceil(dt / (hmax || 0.05))), h = dt / n, y = v.y;
    for (let s = 0; s < n; s++) {
      const tod = ((t0 + s * h) % 24 + 24) % 24;
      // the thermostat is a switch, decided once per substep with a quarter-degree dead band
      if (v.cfg.heater) {
        if (y[TW] < v.cfg.setT - 0.25) v.heatOn = true;
        else if (y[TW] > v.cfg.setT + 0.25) v.heatOn = false;
      } else v.heatOn = false;
      derive(v, y, tod, K1, false);
      for (let i = 0; i < NS; i++) TMP[i] = y[i] + h / 2 * K1[i];
      derive(v, TMP, tod + h / 2, K2, false);
      for (let i = 0; i < NS; i++) TMP[i] = y[i] + h / 2 * K2[i];
      derive(v, TMP, tod + h / 2, K3, false);
      for (let i = 0; i < NS; i++) TMP[i] = y[i] + h * K3[i];
      derive(v, TMP, tod + h, K4, false);
      for (let i = 0; i < NS; i++) y[i] += h / 6 * (K1[i] + 2 * K2[i] + 2 * K3[i] + K4[i]);
      for (let k = 0; k < NONNEG.length; k++) if (y[NONNEG[k]] < 0) y[NONNEG[k]] = 0;
      if (y[V1] < 0.001) y[V1] = 0.001;                    // bacteria always drift in
      if (y[V2] < 0.001) y[V2] = 0.001;
    }
    v.t = t0 + dt;
    derive(v, y, ((v.t % 24) + 24) % 24, K1, true);          // leave the fluxes of "now" for the display
  }
  /* Ω, mmol: O₂ (water + headspace) + 1.5·NO₂⁻-N + 2·NO₃⁻-N − organic C — conserved when sealed */
  function omega(v) {
    const y = v.y, V = v.cfg.vol;
    const org = y[PC] + y[AC] + y[FC] + y[DC] + y[SC];
    return (y[O2] * V + y[HO2]) / MW_O2 + (1.5 * y[NO2] + 2 * y[NO3]) * V / MW_N - org / MW_C;
  }
  /* total carbon inside a vessel, mg — the sealed sphere's conserved quantity */
  function carbon(v) {
    const y = v.y;
    return y[DIC] * v.cfg.vol + y[PC] + y[AC] + y[FC] + y[DC] + y[HC] + y[SC];
  }

  /* exported to the lab below, and to the numerical checks */
  const MODEL = { o2sat, kHco2, speciate, dicAtAir, freeNH3frac, vessel, advance, derive, carbon, omega,
                  blindOrder: (p, n, st) => blindOrder(p, n, st), runTank: (p, h) => runTank(p, h), BASE: () => BASE,
                  lightAt, TANK, VOL, AREA,
                  idx: { O2, DIC, TAN, NO2, NO3, TW, PC, AC, FC, DC, DN, V1, V2, ALK, HO2, HC, NF, SC } };
  L.models = L.models || {};
  L.models['g6a-living-tank'] = Object.assign(MODEL, { ledger, flows, fitOf });

  /* =====================================================================
     THE BENCH — scene geometry, in metres. Z is up; the front glass is y = −0.15.
     ===================================================================== */
  const X0 = -0.30, X1 = 0.30, Y0 = -0.15, Y1 = 0.15, ZT = 0.36;
  const gravelZ = (x, y) => 0.045 + 0.03 * (y - Y0) / (Y1 - Y0);
  const FISH_L = 0.030;                       // a neon tetra is about 3 cm
  const HEATER_A = [-0.255, 0.118, 0.085];
  const STONE_AT = [-0.012, 0.118, 0.078];
  const PUMP_AT = [-0.415, 0.005, 0];

  /* deterministic randomness: the state is a number on S, never a function */
  function rnd(S) {
    let x = S.seed >>> 0 || 1;
    x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0;
    S.seed = x;
    return x / 4294967296;
  }
  const gauss = S => { const u = Math.max(1e-9, rnd(S)), v = rnd(S); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };

  /* ---------------- the vessels, from the control deck ---------------- */
  const MEDIA = { mature: 6, new: 0.002, tap: 0.3, tank: 5.4 };   // nitrifier capacity, mg N/h per 54 L
  function tankCfg(p) {
    return {
      vol: VOL, area: AREA, depth: Z_PLANT, T0: p.heater ? p.setT : p.roomT, kh: p.kh,
      plantsG: p.plants, algaeC: 5, consumers: p.fish, cEach: FISH.cPerFish, wetEach: FISH.wet, metab: 1,
      food: p.food, graze: false, filter: p.filter, agitate: p.filter || p.pump,
      kx: 0.03 + (p.filter ? 0.25 : 0) + (p.pump ? 0.35 : 0),
      lamp: p.lamp, lampW: p.lampW, photo: p.photo, roomLight: 6,
      heater: p.heater, setT: p.setT, roomT: p.roomT, ua: UA, change: p.change,
      v1: MEDIA[p.media], v2: MEDIA[p.media], no3: p.media === 'new' ? 0.2 : 2.5,
      mulm: p.media === 'new' ? 0 : 8000
    };
  }
  /* the live switches follow the deck without restarting the run */
  function syncCfg(S) {
    const p = S.p, c = S.tank.cfg;
    c.food = p.food; c.filter = p.filter; c.agitate = p.filter || p.pump;
    c.kx = 0.03 + (p.filter ? 0.25 : 0) + (p.pump ? 0.35 : 0);
    c.lamp = p.lamp; c.lampW = p.lampW; c.photo = p.photo;
    c.heater = p.heater; c.setT = p.setT; c.roomT = p.roomT; c.kh = p.kh; c.change = p.change;
    if (S.twin) ['food', 'lampW', 'photo', 'setT', 'roomT', 'kh', 'change'].forEach(k => { S.twin.cfg[k] = c[k]; });
    if (S.sphere) { S.sphere.cfg.window = p.window; S.sphere.cfg.roomT = p.roomT; S.openJar.cfg.window = p.window; S.openJar.cfg.roomT = p.roomT; S.dark.cfg.roomT = p.roomT; }
  }
  function sphereCfg(p, dark) {
    return { vol: 1.7, area: 0.012, depth: 0.04, T0: p.roomT, kh: 3, plantsG: 0, algaeC: 20, consumers: p.shrimp,
             cEach: 1.7, wetEach: 0.015, metab: 1, food: 0, graze: true, filter: false, agitate: false, kx: 0.5,
             window: dark ? 0 : p.window, lamp: false, lampW: 0, photo: 0, roomLight: 0, heater: false,
             setT: p.roomT, roomT: p.roomT, ua: 0.5, change: 0, v1: 0.5, v2: 0.5, no3: 0.3,
             headspace: 0.3, detC: 5, algLoss: 0.002 };
  }

  /* ---------------- the shoal: every fish an agent ----------------
     Positions in metres, velocities in m/s, advanced in real seconds so a
     fish swims at its real speed (~1.7 body lengths a second) however fast
     the chemistry's clock runs. */
  function makeFish(S, n) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = rnd(S) * TAU;
      out.push({ p: [-0.12 + rnd(S) * 0.24, -0.08 + rnd(S) * 0.16, 0.14 + rnd(S) * 0.12],
                 v: [Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0], ph: rnd(S) * TAU, id: i, tag: i === 0 });
    }
    return out;
  }
  /* the fish a boundary is drawn round swims with nobody else inside its box */
  function clearRound(S) { const t = S.fish.find(q => q.tag); if (t) S.fish.forEach(q => { if (q === t) return; const d = q.p.map((v, i) => v - t.p[i]), k = Math.hypot(d[0] / 0.070, d[2] / 0.042); if (k < 1) { const u = k < 1e-3 ? [0, 0, 1] : d; q.p[0] = t.p[0] + u[0] / Math.max(k, 1e-3); q.p[2] = t.p[2] + (k < 1e-3 ? 0.042 : u[2] / k); } }); }
  function stemsOf(S) { return S.stems || []; }
  function shoalStep(S, dt) {
    const p = S.p, F = S.fish, n = F.length, zw = surfaceZ(S);
    if (!n) return;
    const o2 = S.tank.y[O2], lampLit = S.tank.flux.lampW > 0;
    const shoal = p.setup === 'shoal';
    const wA = shoal ? p.align : 1.0, wC = shoal ? p.cohere : 1.0, sep0 = (shoal ? p.sepCm : 3.2) / 100;
    const noise = shoal ? p.noise : 0.6, R = 0.10;
    const leader = shoal && p.leader, gone = shoal && p.removeTag;
    const tagged = F.find(f => f.tag);
    const pred = shoal && p.predator ? S.pred : null;
    for (let i = 0; i < n; i++) {
      const f = F[i];
      if (gone && f.tag) continue;
      let ax = 0, ay = 0, az = 0, cx = 0, cy = 0, cz = 0, vx = 0, vy = 0, vz = 0, k = 0;
      const sp = Math.hypot(f.v[0], f.v[1], f.v[2]) || 1e-6;
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const g = F[j];
        if (gone && g.tag) continue;
        const dx = g.p[0] - f.p[0], dy = g.p[1] - f.p[1], dz = g.p[2] - f.p[2];
        const d = Math.hypot(dx, dy, dz);
        if (d > R || d < 1e-6) continue;
        k++; cx += g.p[0]; cy += g.p[1]; cz += g.p[2];
        const vl = Math.hypot(g.v[0], g.v[1], g.v[2]) || 1;
        vx += g.v[0] / vl; vy += g.v[1] / vl; vz += g.v[2] / vl;
        const sep = S.p.setup === 'boundary' && (f.tag || g.tag) ? 0.085 : sep0;   // the fish the boundary is drawn round has room to itself
        if (d < sep) { const w = (sep - d) / sep / d; ax -= dx * w * 3.0; ay -= dy * w * 3.0; az -= dz * w * 3.0; }
      }
      if (leader) {                                       // everyone steers at one fish instead
        if (tagged && !gone && !f.tag) {
          ax += (tagged.p[0] - f.p[0]) * 1.2; ay += (tagged.p[1] - f.p[1]) * 1.2; az += (tagged.p[2] - f.p[2]) * 1.2;
        }
        else if (gone) {                                  // told to follow a fish that is not there: each wanders off by itself
          if (f.w == null || rnd(S) < dt / 3) f.w = rnd(S) * TAU;
          ax += Math.cos(f.w) * 0.16; ay += Math.sin(f.w) * 0.10;
        }
      } else if (k) {
        ax += ((cx / k - f.p[0]) * 0.6) * wC; ay += ((cy / k - f.p[1]) * 0.6) * wC; az += ((cz / k - f.p[2]) * 0.6) * wC;
        const vl = Math.hypot(vx, vy, vz) || 1;
        ax += (vx / vl - f.v[0] / sp) * 0.08 * wA; ay += (vy / vl - f.v[1] / sp) * 0.08 * wA; az += (vz / vl - f.v[2] / sp) * 0.04 * wA;
      }
      // random turning: rotational diffusion of the heading. A turning rate with standard deviation
      // √(2·D/dt), D = (0.35·noise)² rad²/s, applied across the direction of travel
      const sw = gauss(S) * noise * 0.35 * Math.sqrt(2 / Math.max(dt, 1e-3)) * sp, sz = gauss(S) * noise * 0.12 * Math.sqrt(2 / Math.max(dt, 1e-3)) * sp;
      ax += -f.v[1] / sp * sw; ay += f.v[0] / sp * sw; az += sz;
      // walls, gravel and the surface: steer away before touching
      const m = 0.035;
      if (f.p[0] < X0 + m) ax += (X0 + m - f.p[0]) * 6; if (f.p[0] > X1 - m) ax -= (f.p[0] - X1 + m) * 6;
      if (f.p[1] < Y0 + m) ay += (Y0 + m - f.p[1]) * 6; if (f.p[1] > Y1 - m) ay -= (f.p[1] - Y1 + m) * 6;
      const zg = gravelZ(f.p[0], f.p[1]);
      if (f.p[2] < zg + m) az += (zg + m - f.p[2]) * 6; if (f.p[2] > zw - 0.02 && !(o2 < 3)) az -= (f.p[2] - zw + 0.02) * 8;
      // plants: a light push off each stem
      for (const st of stemsOf(S)) {
        const dx = f.p[0] - st[0], dy = f.p[1] - st[1], d = Math.hypot(dx, dy);
        if (d < 0.018 && f.p[2] < st[2]) { ax += dx / (d + 1e-4) * 0.05; ay += dy / (d + 1e-4) * 0.05; }
      }
      // low oxygen: aquatic surface respiration — gulping the film of water at the surface
      const gasp = o2 < 3;
      if (gasp) { az += (zw - 0.010 - f.p[2]) * 9; ax -= f.v[0] * 1.2; ay -= f.v[1] * 1.2; }
      // neons cruise the open water in front of the planting; at night they settle lower and slow
      if (!gasp) {
        const hy = -0.045 - f.p[1], hx = f.p[0] < -0.12 ? (-0.12 - f.p[0]) : 0;
        ay += hy * 0.35; ax += hx * 0.5;
        if (!lampLit) az += (zg + 0.06 - f.p[2]) * 0.4;
        else az += (0.17 - f.p[2]) * 0.15;
      }
      // the predator: flee
      if (pred) {
        const dx = f.p[0] - pred.p[0], dy = f.p[1] - pred.p[1], dz = f.p[2] - pred.p[2], d = Math.hypot(dx, dy, dz);
        if (d < 0.12) { const w = (0.12 - d) / 0.12 * 3.5 / (d + 1e-3); ax += dx * w; ay += dy * w; az += dz * w; }
      }
      // the student's net: flee it the same way
      if (S.net && shoal) {
        const dx = f.p[0] - S.net.p[0], dy = f.p[1] - S.net.p[1], dz = f.p[2] - S.net.p[2], d = Math.hypot(dx, dy, dz);
        if (d < 0.11) { const w = (0.11 - d) / 0.11 * 3.2 / (d + 4e-3); ax += dx * w; ay += dy * w; az += dz * w; }
      }
      // neons patrol the tank's length and turn before swimming head-on at the glass
      ay -= f.v[1] * 0.45;
      f.a = [ax, ay, az];
    }
    const v0 = o2 < 3 && F.some(f => f.p[2] < zw - 0.05) ? 0.09 : lampLit ? 0.05 : 0.025, vmax = 0.25;
    for (const f of F) {
      if (!f.a) continue;
      f.v[0] += f.a[0] * dt; f.v[1] += f.a[1] * dt; f.v[2] += f.a[2] * dt;
      let sp = Math.hypot(f.v[0], f.v[1], f.v[2]) || 1e-6;
      const want = sp + (v0 - sp) * Math.min(1, dt * 1.5);          // relax toward cruising speed
      const cap = Math.min(vmax, Math.max(0.008, want));
      f.v[0] *= cap / sp; f.v[1] *= cap / sp; f.v[2] *= cap / sp;
      if (!(o2 < 3) && Math.abs(f.v[2]) > cap * 0.34) f.v[2] = Math.sign(f.v[2]) * cap * 0.34;   // fish swim level: pitch under 20°
      f.p[0] += f.v[0] * dt; f.p[1] += f.v[1] * dt; f.p[2] += f.v[2] * dt;
      f.p[0] = clamp(f.p[0], X0 + 0.01, X1 - 0.01); f.p[1] = clamp(f.p[1], Y0 + 0.01, Y1 - 0.01);
      f.p[2] = clamp(f.p[2], gravelZ(f.p[0], f.p[1]) + 0.008, zw - 0.006);
      sp = Math.hypot(f.v[0], f.v[1], f.v[2]);
      f.ph += dt * TAU * ((4 * sp / FISH_L + 1) / 0.75);              // tail beat (Bainbridge)
      f.a = null;
    }
  }
  function surfaceZ(S) { return 0.33 - (S.lostL || 0) / (AREA * 1000); }

  /* the shoal's order, measured */
  function shoalOrder(S) {
    const F = S.fish.filter(f => !(S.p.setup === 'shoal' && S.p.removeTag && f.tag));
    const n = F.length;
    if (n < 2) return { phi: 0, nnd: 0, group: 0 };
    let sx = 0, sy = 0, sz = 0, nsum = 0;
    for (const f of F) { const l = Math.hypot(f.v[0], f.v[1], f.v[2]) || 1; sx += f.v[0] / l; sy += f.v[1] / l; sz += f.v[2] / l; }
    for (const f of F) {
      let best = 1e9;
      for (const g of F) if (g !== f) best = Math.min(best, Math.hypot(g.p[0] - f.p[0], g.p[1] - f.p[1], g.p[2] - f.p[2]));
      nsum += best;
    }
    // the largest connected group, joined at three body lengths
    const seen = new Array(n).fill(false);
    let big = 0;
    for (let i = 0; i < n; i++) {
      if (seen[i]) continue;
      let size = 0; const st = [i]; seen[i] = true;
      while (st.length) {
        const a = st.pop(); size++;
        for (let j = 0; j < n; j++) if (!seen[j] && Math.hypot(F[a].p[0] - F[j].p[0], F[a].p[1] - F[j].p[1], F[a].p[2] - F[j].p[2]) < 3 * FISH_L) { seen[j] = true; st.push(j); }
      }
      big = Math.max(big, size);
    }
    return { phi: Math.hypot(sx, sy, sz) / n, nnd: nsum / n / FISH_L, group: big / n };
  }

  /* =====================================================================
     DRAWING THE TANK
     Painted in passes the camera decides, because a glass box with things
     inside it cannot be depth-sorted as one list (§2.12): the far glass and
     the water's colour first, then everything inside sorted on its own depth,
     then the surface, then the near glass. Which panes are near is asked of
     the camera every frame.
     ===================================================================== */

  /* plants: laid out once per run from the planted mass, grown from the model after that */
  function layPlants(S) {
    const g0 = S.p.plants, r = { seed: 77 };
    const out = { cab: [], val: [] };
    if (g0 <= 0) { S.plants = out; S.stems = []; return; }
    const nc = Math.round(3 + 8 * clamp(g0 / 20, 0, 1.6)), nv = Math.round(2 + 5 * clamp(g0 / 20, 0, 1.6));
    for (let i = 0; i < nc; i++) out.cab.push({ x: -0.25 + 0.17 * rnd(r) + (i % 3) * 0.012, y: 0.02 + 0.11 * rnd(r), seed: 1 + i * 1.37, h: 0.8 + 0.4 * rnd(r) });
    for (let i = 0; i < nv; i++) out.val.push({ x: 0.03 + 0.24 * rnd(r), y: 0.05 + 0.08 * rnd(r), seed: 3 + i * 2.1, h: 0.8 + 0.4 * rnd(r) });
    S.plants = out;
    S.stems = out.cab.map(c => [c.x, c.y, 0.30]);
  }




  /* how badly the water is treating the fish, 0 … 1 — the neons' colour fades with it */
  function fishStress(S) {
    const y = S.tank.y, f = S.tank.flux;
    let s = 0;
    s = Math.max(s, clamp((4 - y[O2]) / 3, 0, 1));
    s = Math.max(s, clamp((f.fa - 0.02) / 0.2, 0, 1));
    s = Math.max(s, clamp(((f.no2ion || 0) - 0.5) / 4, 0, 1));
    s = Math.max(s, clamp((Math.abs(y[TW] - 25) - 4) / 6, 0, 1));
    return s;
  }

  /* =====================================================================
     TIME, HISTORY, DEATHS AND BUBBLES — the step that ties it together
     ===================================================================== */
  /* "Predict again" starts the experiment afresh: the tagged fish is back in the school and every plug is in (a power cut stays cut) */
function putBack(S) {
    const p = S.p, A = typeof window !== 'undefined' && window.__R && window.__R.ask; if (!A || A.state !== 'again' || JSON.stringify(p) !== S.pSeen) return;      // a guided step, a preset or a problem brings settings of its own
    p.removeTag = false; if (p.setup === 'unplug') PLUGS.forEach(k => { p[k] = !S.cut; });
  }
  /* for each globe, what its shrimp died of: the model's own causes, added up until the last one is gone */
  const CAUSES = ['Air', 'Nh3', 'Nit', 'Hot', 'Cold', 'Food'];
  function deathStep(S, hrs) { [S.openJar, S.sphere, S.dark].forEach((v, i) => { const D = S.die[i]; if (D.gone) return; CAUSES.forEach(k => { D[k] += v.flux['d' + k] * v.y[NF] * hrs; }); D.no2 = Math.max(D.no2, v.y[NO2] * 46.006 / MW_N); if (Math.round(v.y[NF]) < S.p.shrimp && D.T == null) D.T = v.y[TW]; if (Math.round(v.y[NF]) < 1 && S.p.shrimp > 0) D.gone = CAUSES.reduce((a, b) => D[b] > D[a] ? b : a); }); }
  const GLOBE = ['the open globe', 'the window globe', 'the dark globe'];
  const listOf = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1];
  /* one sentence for each cause: which globes, and why */
  function deathSay(S) {
    const by = {}; (S.die || []).forEach((D, i) => { if (D.gone) (by[D.gone] = by[D.gone] || []).push(i); }); const dim = S.p.window < 40, lostC = MODEL.carbon(S.openJar) < S.c0.open - 1;
    return Object.keys(by).map(k => { const I = by[k], who = I.length > 2 ? 'all three globes' : listOf(I.map(i => GLOBE[i])), Who = who[0].toUpperCase() + who.slice(1), T = S.die[I[0]].T, dark = I.includes(2), lit = I.some(i => i < 2);
      return k === 'Cold' ? 'In ' + who + ' the water was too cold for shrimp: ' + (T > 15.94 ? 'just under 16 °C' : T.toFixed(1) + ' °C, and they need 16') + '. ' : k === 'Hot' ? 'In ' + who + ' the water was too hot for shrimp: ' + (T < 33.05 ? 'just over 33 °C, where they start to die' : T.toFixed(1) + ' °C, and they die above 33') + '. ' : k === 'Air' ? Who + ' ran out of oxygen' + (dim && lit ? ': with the blind almost shut the algae made hardly any. ' : dark && !lit ? ': with no light the algae made none. ' : '. ') : k === 'Nh3' ? 'In ' + who + ' ammonia from the shrimp’s own waste built up and poisoned them. ' : k === 'Nit' ? 'In ' + who + ' nitrite, which bacteria make from the shrimp’s waste, built up to ' + Math.max(...I.map(i => S.die[i].no2)).toFixed(0) + ' mg/L and poisoned them: more than 5 is deadly. ' : 'In ' + who + ' the algae ran out and the shrimp starved' + (I.includes(0) && lostC ? '; the open globe had lost carbon to the air' : '') + (dim && lit ? '. With the blind almost shut hardly any light came in to grow more. ' : '. ') + (lit && !dim && S.p.shrimp > 5 ? 'There were too many shrimp for so few algae. ' : ''); }).join('') + [S.openJar, S.sphere, S.dark].map((v, i) => { const n = Math.round(v.y[NF]), q = S.p.shrimp - n; return n > 0 && q > 0 ? 'In ' + GLOBE[i] + ' ' + q + ' of ' + S.p.shrimp + ' shrimp died, mostly from ' + { Air: 'too little oxygen', Nh3: 'ammonia', Nit: 'nitrite', Hot: 'the heat', Cold: 'the cold', Food: 'hunger' }[CAUSES.reduce((a, b) => S.die[i][b] > S.die[i][a] ? b : a)] + '. ' : ''; }).join('');
  }
  const FAST = { sealed: 72, trace: 24 };
  /* hours a second: while one plug is out the clock never runs faster than a student can follow */
  const rateOf = S => S.gap && S.hours - S.gap.from < 24 ? Math.min(4, S.p.clock) : S.p.clock;
  const HELD = ['zoom', 'shoal'];
  const HIST_DT = 0.2;                                   // hours between history samples
  function sample(S) {
    const T = S.tank, y = T.y, f = T.flux;
    return { t: S.hours, o2: y[O2], sat: o2sat(y[TW]), ph: f.pH, co2: f.co2,
             tan: y[TAN] * MW_NH3 / MW_N, no2: y[NO2] * 46.006 / MW_N, no3: y[NO3] * 62.004 / MW_N,
             T: y[TW], alive: y[NF], plants: y[PC] / PLANT.cfrac / 1000, alg: f.algMgL || 0, fa: f.fa,
             o2w: S.twin ? S.twin.y[O2] : null, tanw: S.twin ? S.twin.y[TAN] * MW_NH3 / MW_N : null, Tw: S.twin ? S.twin.y[TW] : null };
  }
  function tick(S, dt) {
    const p = S.p;
    syncCfg(S);
    S.ta += dt;
    const hold = HELD.includes(p.setup), hrs = hold ? 1e-6 : dt * rateOf(S);      // the school and the dive are looked at under one steady noon light
    const h0 = S.hours;
    MODEL.advance(S.tank, p.setup === 'sealed' ? 1e-6 : hrs, S.hours);
    if (S.twin) { MODEL.advance(S.twin, hrs, S.hours); if (aloneOut(S)) { const g = S.gap || (S.gap = { from: S.hours, ta: S.ta, o2: 0, tan: 0, T: 0 }), a = S.tank.y, b = S.twin.y; if (a[O2] - b[O2] < g.o2) { g.o2 = a[O2] - b[O2]; g.o2At = S.hours; } g.tan = Math.max(g.tan, (a[TAN] - b[TAN]) * MW_NH3 / MW_N); g.T = Math.min(g.T, a[TW] - b[TW]); } else S.gap = null; }
    if (p.setup === 'sealed') { MODEL.advance(S.sphere, hrs, S.hours); MODEL.advance(S.dark, hrs, S.hours); MODEL.advance(S.openJar, hrs, S.hours); }
    S.hours += hrs;
    // evaporation takes water; the weekly change tops it back up
    S.lostL += (S.tank.flux.evap || 0) * hrs;
    if (p.change > 0 && Math.floor(S.hours / 168) > Math.floor(h0 / 168)) S.lostL = 0;
    while (S.nextSample <= S.hours) {
      S.hist.push(sample(S)); S.nextSample += HIST_DT;
      if (S.hist.length > 2400) S.hist.shift();
      if (p.setup === 'sealed') {
        S.sHist.push({ t: S.hours, open: MODEL.carbon(S.openJar), win: MODEL.carbon(S.sphere), dark: MODEL.carbon(S.dark),
                       o2w: S.sphere.y[O2], o2d: S.dark.y[O2] });
        if (S.sHist.length > 2400) S.sHist.shift();
      }
    }
    // the model says how many fish are alive; the shoal follows it
    const want = Math.round(S.tank.y[NF]);
    let alive = S.fish.length;
    while (alive > want && S.fish.length) {
      let worst = 0;
      S.fish.forEach((fs, i) => { if (fs.p[2] > S.fish[worst].p[2]) worst = i; });
      const d = S.fish.splice(worst, 1)[0];
      S.dead.push({ p: d.p.slice(), h: [d.v[0], d.v[1], 0].map((v, k, a) => v / (Math.hypot(a[0], a[1]) || 1)), sink: true });
      alive--;
    }
    for (const d of S.dead) if (d.sink) {
      d.p[2] -= dt * 0.02;
      const zg = gravelZ(d.p[0], d.p[1]) + 0.004;
      if (d.p[2] <= zg) { d.p[2] = zg; d.sink = false; }
    }
    shoalStep(S, Math.min(dt, 0.05));
    if (p.setup === 'shoal') predatorStep(S, Math.min(dt, 0.05));
    // pearling: O₂ above saturation under the lamp comes off the leaves as fine bubbles
    const y = S.tank.y, sat = o2sat(y[TW]), zw = surfaceZ(S);
    const over = y[O2] / sat - 1.02;
    if (over > 0 && S.tank.flux.lampW > 0 && S.stems.length) {
      S.pearlAcc += dt * over * 60 * clamp(p.plants / 20, 0.2, 2);
      while (S.pearlAcc > 1 && S.pearls.length < 90) {
        S.pearlAcc -= 1;
        const st = S.stems[Math.floor(rnd(S) * S.stems.length)];
        S.pearls.push({ p: [st[0] + (rnd(S) - 0.5) * 0.03, st[1] + (rnd(S) - 0.5) * 0.03, gravelZ(st[0], st[1]) + 0.03 + rnd(S) * 0.18] });
      }
    }
    S.pearls.forEach(b => { b.p[2] += dt * 0.10; });
    S.pearls = S.pearls.filter(b => b.p[2] < zw);
    if (p.setup === 'trace') traceStep(S, hrs);
  }

  /* ---------------- the clock ---------------- */
  function clockStr(h) {
    const day = Math.floor(h / 24) + 1, tod = ((h % 24) + 24) % 24;
    const hh = Math.floor(tod), mm = Math.floor((tod - hh) * 60);
    return { day, tod, text: 'Day ' + day + ' · ' + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') };
  }

  /* ---------------- the predator (shoal set-up) ----------------
     An angelfish hunts the shoal. It locks onto the nearest neon and strikes if it
     can hold that lock for 0.8 s at close range. Every other neon within 4 cm of its
     target can steal its attention — the confusion effect — so a tight, aligned
     school is a defence no single fish has. */
  function predatorStep(S, dt) {
    const pr = S.pred, F = S.fish;
    if (!S.p.predator || !pr) return;
    const live = F.filter(f => !(S.p.removeTag && f.tag));
    if (!live.length) return;
    let tgt = live.find(f => f.id === pr.lock);
    if (!tgt) { tgt = nearest(live, pr.p); pr.lock = tgt.id; pr.held = 0; }
    const dx = tgt.p[0] - pr.p[0], dy = tgt.p[1] - pr.p[1], dz = tgt.p[2] - pr.p[2], d = Math.hypot(dx, dy, dz);
    // confusion: neighbours of the target break the lock at a rate that grows with their number
    const crowd = live.filter(f => f !== tgt && Math.hypot(f.p[0] - tgt.p[0], f.p[1] - tgt.p[1], f.p[2] - tgt.p[2]) < 0.04).length;
    if (rnd(S) < crowd * 0.9 * dt) { const c = nearest(live.filter(f => f !== tgt), pr.p); if (c) { pr.lock = c.id; pr.held = 0; S.confused++; } }
    pr.held += dt;
    const want = d < 0.12 ? 0.16 : 0.05;
    const k = Math.min(1, dt * 2.5);
    pr.v[0] += ((dx / (d + 1e-6)) * want - pr.v[0]) * k; pr.v[1] += ((dy / (d + 1e-6)) * want - pr.v[1]) * k;
    pr.v[2] += ((dz / (d + 1e-6)) * want * 0.5 - pr.v[2]) * k;
    pr.p = pr.p.map((v, i) => v + pr.v[i] * dt);
    pr.p[0] = clamp(pr.p[0], X0 + 0.05, X1 - 0.05); pr.p[1] = clamp(pr.p[1], Y0 + 0.04, Y1 - 0.04);
    pr.p[2] = clamp(pr.p[2], gravelZ(pr.p[0], pr.p[1]) + 0.05, surfaceZ(S) - 0.04);
    pr.ph += dt * TAU * 2.2;
    if (d < 0.012 && pr.held > 0.8) {                  // a strike that lands: the model loses one fish
      const i = F.indexOf(tgt);
      if (i >= 0) {
        F.splice(i, 1);
        const y = S.tank.y, per = y[FC] / Math.max(1, y[NF]);
        y[NF] = Math.max(0, y[NF] - 1); y[FC] = Math.max(0, y[FC] - per); y[DC] += per;   // eaten: its carbon passes on
        S.caught++;
      }
      pr.lock = -1; pr.held = 0;
    }
  }
  function nearest(list, p) {
    let b = null, bd = 1e9;
    for (const f of list) { const d = Math.hypot(f.p[0] - p[0], f.p[1] - p[1], f.p[2] - p[2]); if (d < bd) { bd = d; b = f; } }
    return b;
  }

  /* =====================================================================
     OVERLAYS — header, clock strip, parts panel, the interaction web
     ===================================================================== */
  /* fit a line of canvas text to a width, ending it with an ellipsis if it must be cut */
  const fmtFlux = (v, u) => (Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2)) + ' ' + u;



  /* =====================================================================
     THE LANDSCAPE — dawn O₂ against stocking, for every plant mass.
     Each point is a four-day run of the same model with the deck's other
     settings, filled in a few milliseconds a frame so the lab never stalls.
     ===================================================================== */
  const LAND_FISH = [0, 10, 20, 30, 40, 50, 60, 70, 80], LAND_PLANTS = [0, 10, 20, 40];
  function landKey(p) {
    return [p.start, p.lamp, p.lampW, p.photo, p.food, p.filter, p.pump, p.media, p.heater, p.setT, p.roomT, p.kh, p.change].join('|');
  }
  /* background work for a graph, done in small slices so that the tank itself never waits: each lab state has one job in hand */
  const JOBS = new WeakMap();
  function slice(S, name, budget, next) {
    const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()), t0 = now(), J = JOBS.get(S) || {}; JOBS.set(S, J);
    while (now() - t0 < budget) { if (!J[name]) { const g = next(); if (!g) return; J[name] = g; } if (J[name].next().done) J[name] = null; }
  }
  const dropJob = (S, name) => { const J = JOBS.get(S); if (J) J[name] = null; };
  function landStep(S, budget) {
    const p = S.p, key = landKey(p);
    if (!S.land || S.land.key !== key) { S.land = { key, res: {}, next: 0 }; dropJob(S, 'land'); }
    const L2 = S.land, total = LAND_FISH.length * LAND_PLANTS.length;
    slice(S, 'land', budget, () => L2.next < total ? landRun(p, L2) : null);
  }
  function* landRun(p, L2) {
    const i = L2.next, nf = LAND_FISH[i % LAND_FISH.length], pg = LAND_PLANTS[Math.floor(i / LAND_FISH.length)], cfg = tankCfg(Object.assign({}, p, { fish: nf, plants: pg }));
    cfg.food = p.food * (p.fish > 0 ? nf / p.fish : nf / 20);        // feed in proportion to the fish
    // the same story as the tank on the bench: three settled days with every plug in, then this one night without
    const before = tankCfg(Object.assign({}, p, ALLIN, { fish: nf, plants: pg })); before.food = cfg.food; const v = MODEL.vessel(before); let t = p.start;
    for (let k = 0; k < 72; k++) { MODEL.advance(v, 1, t, 0.1); t += 1; if (k % 4 === 3) yield; }
    v.cfg = cfg; let lo = v.y[O2]; for (let k = 0; k < 22; k++) { MODEL.advance(v, 0.5, t, 0.1); t += 0.5; lo = Math.min(lo, v.y[O2]); if (k % 8 === 7) yield; }
    L2.res[nf + '|' + pg] = lo; L2.next++;
  }

  /* =====================================================================
     REGISTRATION
     ===================================================================== */
  /* ---------------- presets start from the full default state ---------------- */
  const BASE = {
    setup: 'unplug', clock: 1, start: 8, lamp: true, lampW: 20, photo: 8, plants: 20, fish: 20, food: 0.08,
    filter: true, pump: true, media: 'mature', heater: true, setT: 25, roomT: 22, kh: 4, change: 20,
    align: 1.0, cohere: 1.0, sepCm: 3.2, noise: 0.6, leader: false, removeTag: false, predator: false,
    bound: 'fish', question: 'ammonia', window: 180, shrimp: 3, tracer: 'carbon', tracers: 40, test: 'filter', level: 'tank',
    graph: 'nitrogen', web: false, cutFilter: false
  };
  function preset(o) { return Object.assign({}, BASE, o); }

  const SETUPS = [
    { value: 'unplug', label: 'Unplug a part', teaches: ['A1.1', 'A1.3'] },
    { value: 'zoom', label: 'Systems inside systems', teaches: ['A1.2', 'A1.5'] },
    { value: 'shoal', label: 'Who leads the school?', teaches: ['A1.4'] },
    { value: 'boundary', label: 'Draw the boundary', teaches: ['A2.1', 'A2.5'] },
    { value: 'sealed', label: 'Open, closed, sealed', teaches: ['A2.2'] },
    { value: 'trace', label: 'Follow an atom and a joule', teaches: ['A2.3', 'A2.4'] }
  ];
  const is = v => S => S.p.setup === v;
  // the tank's parts are the experiment in these set-ups; in the shoal only the rules, the fish and the lamp are
  const tankRun = S => !['zoom', 'shoal', 'sealed'].includes(S.p.setup);
  const among = (...v) => S => v.includes(S.p.setup);

  /* ---------------- predict first, then words (GL3_GUIDE §7) ---------------- */
  const backAgain = S => (S.tr || []).filter(t => t.stays.some((q, i) => t.stays.some((r, j) => j > i && r.pool === q.pool) || q.pool === t.pool)).length;
  /* the shortest loop an atom has closed, in words: water → plant → water */
  const POOL = { food: 'food', fish: 'fish', water: 'water', plant: 'plant', algae: 'algae', det: 'debris', air: 'air', out: 'waste' };
  const loopOf = t => { const q = t.stays.map(r => r.pool).concat(t.pool); let b = null; for (let i = 1; i < q.length; i++) { const j = q.lastIndexOf(q[i], i - 1); if (j >= 0 && (!b || i - j <= b[1] - b[0])) b = [j, i]; } return b ? q.slice(b[0], b[1] + 1).map(k => POOL[k] || k).join(' → ') : ''; };
  const whereNow = S => { const n = {}, T = S.tr || []; T.forEach(t => { n[t.pool] = (n[t.pool] || 0) + 1; }); const IN = { food: 'still in the food', fish: 'in the fish', water: 'in the water', plant: 'in the plants', algae: 'in the algae', det: 'in the debris', air: 'out in the air', out: 'thrown out with old water' }; return 'After ' + Math.round((S.hours - S.t0h) / 24) + ' days: ' + Object.keys(n).sort((a, b) => n[b] - n[a]).map(k => n[k] + ' ' + IN[k]).join(', ') + '.'; };
  const starOf = S => (S.trKind || S.p.tracer) === 'carbon' ? (S.tr || []).find(t => loopOf(t)) : null;
  const goneOut = S => (S.tr || []).filter(t => ['air', 'out', 'room'].includes(t.pool)).length;
  /* the prediction is settled: only now may a graph or a headline show what it asked about */
  const seen = S => !!PREDICT[S.p.setup].done(S);
  /* the fair test of a plug: the same tank with every plug in runs beside this one, and the two are compared */
  const outOf = S => PLUGS.filter(k => !S.p[k]), aloneOut = S => { const o = outOf(S); return o.length === 1 && o[0] === S.p.test; };
  const GAPS = { o2: 0.5, tan: 0.1, T: 1 };                    // the smallest gap a class test kit or thermometer shows clearly
  const biggest = S => { const d = S.gap || {}, k = Object.keys(GAPS).sort((a, b) => Math.abs(d[b] || 0) / GAPS[b] - Math.abs(d[a] || 0) / GAPS[a])[0]; return Math.abs(d[k] || 0) < GAPS[k] ? 'none' : k === 'T' ? (d.T < 0 ? 'cold' : 'none') : k === 'tan' ? (d.tan > 0 ? 'nh3' : 'none') : d.o2 < 0 ? 'o2' : 'none'; };
  const partOfDay = t => { const h = ((t % 24) + 24) % 24; return h < 5 ? 'in the night' : h < 9 ? 'at the end of the night' : h < 12 ? 'in the morning' : h < 18 ? 'in the afternoon' : h < 22 ? 'in the evening' : 'in the night'; };
  const lost = S => { const n = Math.round(S.p.fish - S.tank.flux.alive); return n > 0 ? ' ' + n + ' of ' + S.p.fish + ' fish died.' : ''; };
  const WHY = { filter: { nh3: 'Bacteria in the filter had been turning ammonia into nitrate, and now no water reaches them.', o2: 'The falling water from the filter had been stirring the surface, where air gets in.' }, pump: { o2: 'The bubbles had been stirring the surface, and that is where air gets in.' }, heater: { cold: 'Nothing else in the tank makes enough heat to hold it warm.' }, lamp: { o2: 'With less light the plants made less oxygen.' } };
  const START = { dawn: 'fish', ammonia: 'fish', level: 'filter', food: 'tank', warm: 'filter' };   // each question opens on a boundary that does not answer it
  const BASE_START_CUT = 20;                                   // a power cut starts in the evening, and is remembered until a tab, a preset or a plug test replaces it
  const ALLIN = { lamp: true, filter: true, pump: true, heater: true };
  const NIGHT = { start: 20, roomT: 31, setT: 26, filter: false, pump: false, heater: false, lamp: false };                     // a power cut on a hot evening
  const together = o => o.phi > 0.6;
  const COUNT_H = 6, STOPPED = { ammonia: 'Plug the filter in to see it work.', warm: 'Plug something in: the heat starts at the plug.', level: 'The water is too cold to evaporate.', food: 'There is no fish left to measure.', dawn: '' };
  /* is the flow that answers the question really there to be counted? */
  const flowing = S => ({ ammonia: S.p.filter && S.tank.flux.r1 > 0.05, warm: S.wAvg > 1, level: S.tank.flux.evap > 1e-6, food: S.tank.flux.alive >= 1, dawn: true })[S.p.question];
  /* what the counter has added up at this line since the box was put there */
  const got = (S, q, way) => { const e = S.tally && S.tally.sum[q]; return e ? e[way] : 0; };
  const inHours = S => 'In ' + S.tally.h.toFixed(0) + ' hours ';
  function counted(S) {
    if (!S.tally) return ''; const n = v => fmtN(Math.abs(v));
    switch (S.p.question) {
      case 'ammonia': return inHours(S) + n(got(S, 'ammonia', 'inn')) + ' mg of ammonia went into the filter and ' + n(got(S, 'nitrate', 'out')) + ' mg of nitrate came out. Bacteria on the white rings turn one into the other.';
      case 'level': return inHours(S) + n(got(S, S.p.bound === 'water' ? 'water' : 'water vapour', 'out')) + ' g of water left through the surface as vapour. Nothing leaked out.';
      case 'food': return inHours(S) + 'this one fish ate ' + n(got(S, 'food', 'inn')) + ' mg of food and breathed in ' + n(got(S, 'O₂', 'inn')) + ' mg of oxygen. Multiply by ' + (24 / S.tally.h).toFixed(1) + ' for a day.';
      case 'warm': return inHours(S) + n(got(S, 'electricity', 'inn')) + ' watt-hours came in at the plug and ' + n(got(S, 'heat', 'out')) + ' leaked out through the walls. It all ends as heat, and that keeps the room warmer.';
      default: return S.tank.y[O2] < 3 ? inHours(S) + 'the living parts used ' + n(S.tally.use) + ' mg of oxygen and only ' + n(got(S, 'O₂', 'inn')) + ' mg came in through the still surface. Both the fish and the surface are inside this line, so it tells the whole story.' : 'With the surface stirred, enough oxygen came in: ' + n(got(S, 'O₂', 'inn')) + ' mg in ' + S.tally.h.toFixed(0) + ' hours. The fish did not gasp.';
    }
  }
  function tallyStep(S, hrs) {
    const f = S.tank.flux; if (!S.tally || S.tally.b !== S.p.bound || S.dragOn) S.tally = { b: S.p.bound, h: 0, use: 0, sum: {} }; if (S.dragOn) return;
    S.tally.h += hrs; S.tally.use += f.o2use * hrs; ledger(S).forEach(r => { const e = S.tally.sum[r.q] || (S.tally.sum[r.q] = { inn: 0, out: 0, unit: ({ 'mg/h': 'mg', 'W': 'Wh', 'g/h': 'g', 'L/h': 'L', 'mW': 'mWh' })[r.unit] || r.unit }); e.inn += Math.max(0, r.inn) * hrs; e.out += Math.max(0, r.out) * hrs; });
  }
  /* the counter in one line: the two flows that matter most to the question */
  function tallySay(S) { if (S.p.question === 'dawn' && S.tally) return 'the living parts used ' + fmtN(S.tally.use) + ' mg of O₂, ' + fmtN(got(S, 'O₂', 'inn')) + ' mg came in'; const L = []; KEYFLOW[S.p.question].forEach(q => { const e = S.tally && S.tally.sum[q]; if (!e || L.length > 1) return; if (e.inn > 1e-3) L.push(q + ' in ' + fmtN(e.inn) + ' ' + e.unit); if (e.out > 1e-3 && L.length < 2) L.push(q + ' out ' + fmtN(e.out) + ' ' + e.unit); }); return L.join(', '); }
  const PREDICT = {
    unplug: { about: S => (S.cut ? 'cut' : S.p.test) + '|' + ['roomT', 'setT', 'lampW', 'photo', 'plants', 'fish', 'food', 'media', 'kh', 'change', 'start'].map(k => S.p[k]).join('|'), ask: S => S.cut ? 'It is ' + clockStr(S.p.start).text.slice(-5) + ' and the power has failed. The room is at ' + S.p.roomT + ' °C, and ' + (S.on0 && S.on0.length ? 'only ' + listOf(S.on0.map(k => PLUG_NAME[k])) + (S.on0.length > 1 ? ' still work. ' : ' still works. ') : 'nothing stirs the water. ') + (S.p.fish < 1 ? 'No fish live here. How much oxygen will the water hold by the next morning?' : 'How will the ' + S.p.fish + ' fish be by the next morning?') : 'Suppose you pull out only the plug of ' + PLUG_NAME[S.p.test] + ' and leave it out for a whole day. What will change most in this tank?',
      options: S => S.cut ? [{ v: 'safe', label: S.p.fish < 1 ? 'Enough for fish' : 'Fine' }, { v: 'gasp', label: S.p.fish < 1 ? 'Too little for fish' : 'Gasping for oxygen' }].concat(S.p.fish < 1 ? [] : [{ v: 'dead', label: 'Some of them dead' }]) : [{ v: 'o2', label: 'The water runs lower on oxygen' }, { v: 'nh3', label: 'Ammonia builds up' }, { v: 'cold', label: 'The water gets colder' }, { v: 'none', label: 'Nothing changes much' }],
      answer: S => S.cut ? (lost(S) ? 'dead' : S.low < 3 ? 'gasp' : 'safe') : biggest(S), done: S => S.cut ? S.hours - S.t0h >= 11 : aloneOut(S) && S.gap && S.hours - S.gap.from >= 24,
      now: S => S.cut ? 'One hour passes each second. Watch the fish as the night goes on.' : 'Pull out only the plug of ' + PLUG_NAME[S.p.test] + ' and leave it out for a day: about ' + Math.round(24 / Math.min(4, S.p.clock)) + ' seconds here. The screen on the bench compares this tank with a twin that keeps every plug in.',
      why: S => { if (S.cut) { const n = S.night, by = [['the plants', n.plants], ['the bacteria and rotting bits', n.rot], ['the fish', n.fish]].filter(q => q[1] > 1).sort((a, b) => b[1] - a[1]).map(q => q[0] + ' ' + q[1].toFixed(0)).join(', '); return 'By ' + clockStr(S.p.start + 11).text.slice(-5) + ' the living parts had used ' + n.use.toFixed(0) + ' mg of oxygen (' + by + '), and ' + n.air.toFixed(0) + ' mg had come in through the surface' + (S.p.pump || S.p.filter ? ', stirred again by ' + (S.p.pump ? 'the air pump' : 'the filter') : '') + '. At its lowest the water held ' + S.low.toFixed(1) + ' mg/L.' + lost(S); }
        const w = biggest(S), y = S.tank.y, d = S.gap; return (w === 'none' ? 'After a day the tank still matches its twin: O₂, ammonia and warmth are all close. ' + (S.p.media === 'new' && S.p.test === 'filter' ? 'The twin’s filter is brand new too, so neither has bacteria yet to clean the water.' : 'Try another plug, or a harder day.') : (w === 'nh3' ? 'After a day it has ' + (y[TAN] * MW_NH3 / MW_N).toFixed(2) + ' mg/L of ammonia; the twin tank has ' + (S.twin.y[TAN] * MW_NH3 / MW_N).toFixed(2) + '. ' : w === 'cold' ? 'It ended ' + Math.abs(y[TW] - S.twin.y[TW]).toFixed(1) + ' °C colder than the twin tank. ' : 'At worst, ' + partOfDay(d.o2At) + ', it had ' + Math.abs(d.o2).toFixed(1) + ' mg/L less oxygen than the twin tank. ') + ((WHY[S.p.test] || {})[w] || '')) + lost(S); } },
    zoom: { ask: 'One neon tetra takes in about 0.18 mg of oxygen an hour. One cell in its gill is 2,000 times shorter than the fish. How much of that oxygen does this one cell use?', options: [{ v: 'none', label: 'None: only whole animals breathe' }, { v: 'k', label: 'About a thousandth' }, { v: 'm', label: 'About a millionth' }, { v: 'far', label: 'Far less than a millionth' }],
      answer: S => { const q = levelInfo(S, 'cell').o2 / levelInfo(S, 'fish').o2; return !(q > 0) ? 'none' : q > 1e-4 ? 'k' : q > 1e-7 ? 'm' : 'far'; }, done: S => ['cell', 'mito'].includes(S.p.level), now: 'Tap the gold ring to dive into a fish, then a gill, then a cell. Read the oxygen at each stop.', why: S => 'It uses about ' + o2Say(levelInfo(S, 'cell').o2) + ', one part in ' + Math.round(levelInfo(S, 'fish').o2 / levelInfo(S, 'cell').o2 / 1e6).toLocaleString('en') + ' million. The fish is 2,000 times longer, and also far taller and wider, so it holds that many cells. The cell is a system too: it has parts, and things go in and out.' },
    shoal: { about: S => ['leader', 'align', 'cohere', 'sepCm', 'noise', 'fish'].map(k => S.p[k]).join('|'), ask: 'One fish is tagged. If you take it out with the net, what will the others do?', options: [{ v: 'lost', label: 'Scatter: they lost their leader' }, { v: 'on', label: 'Swim on together' }, { v: 'was', label: 'Be scattered, with it or without it' }],
      answer: S => { return together(S.order || { phi: 0 }) ? 'on' : S.p.leader ? 'lost' : 'was'; }, done: S => S.p.removeTag && S.fish.length >= 6 && S.ta - (S.tagOut || 0) > 12 && (!S.p.leader || !together(S.order) || S.ta - (S.tagOut || 0) > 60),
      now: S => S.fish.length < 6 ? 'There are too few fish here to make a school. Add some more first.' : 'Drag the net through the school until you catch the tagged fish, or use the switch.',
      why: S => { const w = PREDICT.shoal.answer(S); return w === 'on' && S.p.leader ? 'The leader is gone, but by chance they still swim the same way. Nothing holds them together now.' : w === 'lost' ? 'These fish were told to follow one leader, so without it they had nothing to follow.' : w === 'was' && S.p.align < 0.3 ? 'No fish turns the way its neighbours turn now, so no school can form. That small rule was what made the school, not a leader.' : w === 'was' ? 'Their own random turning scatters them. No fish was leading, so taking one out changed nothing.' : 'Each fish only watches the fish next to it. The order comes from all of them together, so the school does not need any one fish.'; } },
    boundary: { about: S => S.p.question, ask: S => ({ dawn: 'It is 20:00 on a hot evening and the power has failed. You want to know: why will the fish gasp at dawn?', ammonia: 'Fish give off ammonia, which is poisonous. You want to know: where does it go?', level: 'You top this tank up every week. You want to know: why does the water level drop?', food: 'You want to know: what does one fish use in a day?', warm: 'You want to know: why is the room warmer than before the tank was there?' })[S.p.question] + ' Where should you draw a boundary and count what crosses it?', options: [{ v: 'fish', label: 'Round one fish' }, { v: 'filter', label: 'Round the filter' }, { v: 'whole', label: 'Round the whole tank' }, { v: 'room', label: 'Round the room' }],
      answer: S => { const b = FIT[S.p.question].good[0]; return b === 'water' || b === 'tank' ? 'whole' : b; },
      done: S => fitOf(S.p) === 'good' && !S.dragOn && !!S.bMoved && flowing(S) && !!S.tally && S.tally.b === S.p.bound && S.tally.h >= COUNT_H && (S.p.question !== 'dawn' || S.tank.y[O2] < 3 || S.hours - S.t0h >= 13),
      now: S => fitOf(S.p) === 'good' && !flowing(S) ? 'Nothing crosses this line now. ' + STOPPED[S.p.question] : 'Drag the gold ring to the boundary you want, then leave it there. The lab counts what crosses for ' + COUNT_H + ' hours.', why: S => counted(S) },
    sealed: { about: S => S.p.window + '|' + S.p.shrimp + '|' + S.p.roomT, ask: S => S.p.shrimp < 1 ? 'There are no shrimp in these globes. After two months, which globe will hold less carbon than it started with?' : 'The room is at ' + S.p.roomT + ' °C. One globe is open to the air. Two are melted shut: one stands in the window with the blind ' + (S.p.window / 4).toFixed(0) + ' % open, one in a dark cupboard. After two months, where will shrimp still be alive?',
      options: S => S.p.shrimp < 1 ? [{ v: 'open', label: 'The open one' }, { v: 'win', label: 'The sealed one in the window' }, { v: 'dark', label: 'The sealed one in the cupboard' }] : [{ v: 'only', label: 'Only in the open globe' }, { v: 'light', label: 'In both globes at the window' }, { v: 'seal', label: 'Only in the sealed globe at the window' }, { v: 'all', label: 'In all three' }, { v: 'none', label: 'In none of them' }],
      answer: S => { if (S.p.shrimp < 1) return 'open'; const [o, w, d] = [S.openJar, S.sphere, S.dark].map(v => Math.round(v.y[NF]) > 0); return o && w && d ? 'all' : o && w ? 'light' : o ? 'only' : w ? 'seal' : 'none'; }, done: S => S.hours - S.t0h >= 1460, now: 'Three days pass each second. Watch the shrimp, the algae and the carbon.',
      why: S => { const w = PREDICT.sealed.answer(S), d = MODEL.carbon(S.openJar) - S.c0.open, c = 'No atom crossed the sealed glass; the open globe ' + (d < 0 ? 'lost ' : 'gained ') + Math.abs(d).toFixed(0) + ' mg of carbon.'; return S.p.shrimp < 1 ? c : (w === 'light' && !['Hot', 'Cold'].includes(S.die[2].gone) ? 'A sealed world does not need air from outside. It needs light: the algae turn it into food and oxygen. ' : w === 'seal' && S.die[0].gone === 'Food' ? 'The sealed globe at the window kept every atom, and used them again. ' : w === 'none' && S.p.window < 40 && !['Hot', 'Cold'].includes(S.die[1].gone) ? 'Light is what a sealed world still needs from outside. ' : w === 'all' ? (S.p.roomT < 20 ? 'It was cool, so everything breathed slowly, and the dark globe has not run out yet. ' : 'Even the dark globe has not run out yet. ') : '') + deathSay(S) + c; } },
    trace: { about: S => S.p.tracer + (S.p.tracer === 'carbon' && S.p.plants < 1 ? 'bare' : ''), ask: S => S.p.tracer === 'carbon' ? 'These carbon atoms start in a pinch of fish food. ' + (S.p.plants < 1 ? 'This tank has no plants. ' : '') + 'Will any of them come back to a place they have already left?' : 'These joules of light enter the tank. Will any that leave as heat come back?', options: [{ v: 'yes', label: 'Yes, round again' }, { v: 'no', label: 'No, one way only' }],
      answer: S => S.p.tracer === 'carbon' && backAgain(S) > 0 ? 'yes' : 'no',
      // "no" is only ever said when it is true: every atom has left the tank, or nothing here can take carbon back in
      done: S => S.p.tracer === 'carbon' ? backAgain(S) >= Math.min(3, (S.tr || []).length) || goneOut(S) >= (S.tr || []).length || (S.p.plants < 1 && S.ta > 25) : goneOut(S) >= 0.75 * (S.tr || []).length && S.ta > 6, now: S => S.p.tracer === 'carbon' ? 'Follow the glowing dots. One day passes each second. Wait until three atoms have come back.' : 'Follow the glowing dots.',
      why: S => S.p.tracer !== 'carbon' ? 'Every joule ends as heat in the room. The lamp must keep sending more. Energy flows through.' : backAgain(S) > 0 ? (S.pinch > 1 ? 'In this pinch ' : 'In your first pinch ') + backAgain(S) + ' of ' + S.tr.length + ' atoms ' + (backAgain(S) === 1 ? 'has' : 'have') + ' already come back. The ringed one went ' + loopOf(starOf(S)) + '. Matter cycles.' : S.p.plants < 1 ? 'With no plants, almost nothing in this tank takes carbon back in. ' + whereNow(S) + ' Put plants in and look again.' : 'This time every atom left the tank before it could go round. Out in the air a plant can still take it in. Follow more atoms to see one return.' }
  };
  Object.keys(PREDICT).forEach(k => {
    const P = PREDICT[k], raw = { done: P.done, answer: P.answer, why: P.why }, val = (q, S) => typeof q === 'function' ? q(S) : q;
    const hold = S => { const key = k + '|' + (P.about ? P.about(S) : ''); if (S.res && S.res.key === key) return S.res; if (!raw.done(S)) return null; S.res = { key, v: val(raw.answer, S), why: '' }; S.res.why = val(raw.why, S); return S.res; };
    P.done = S => !!hold(S); P.answer = S => { const h = hold(S); return h ? h.v : val(raw.answer, S); }; P.why = S => { const h = hold(S); return h ? h.why : val(raw.why, S); };
  });
  const PLAIN = {
    unplug: S => S.cut || S.p.test === 'pump' || S.p.test === 'lamp' ? 'oxygen gained each hour = what plants and algae make + what the air gives − what every living part uses. Now: <b>' + S.tank.flux.o2make.toFixed(0) + '</b> ' + (S.tank.flux.exO2 >= 0 ? '+ ' : '− ') + '<b>' + Math.abs(S.tank.flux.exO2).toFixed(0) + '</b> − <b>' + S.tank.flux.o2use.toFixed(0) + '</b> mg.' : S.p.test === 'filter' ? 'Every part of a system leans on other parts. Fish give off ammonia, the filter’s bacteria change it, plants take some up. Take one part away and what it used to do stops, so something else builds up.' : 'The water loses heat to the room all day. The heater gives back just as much. Without it the water cools until it is nearly as cold as the room.',
    zoom: 'Every level is made of the parts one level down, and does what those parts do together. Living parts take in oxygen and give off carbon dioxide. On the whole planet plants turn it round again, so almost no matter leaves; only light comes in and heat goes out.',
    shoal: 'Each fish follows three small rules: keep your distance, turn the way your neighbours turn, stay near them. The school is what those rules add up to.',
    boundary: 'what builds up inside = what comes in − what goes out + what is made inside. The boundary is a line you choose. Draw it where it helps your question.',
    sealed: 'A sealed globe is closed to matter: every atom stays. It is open to energy: light comes in and heat goes out. An open globe trades both with the room.',
    trace: S => S.p.tracer === 'carbon' ? 'Atoms are used again and again. They move from food to fish to water to plant, and round again.' : 'Energy passes through once: light, then sugar or warmth, then heat in the room.'
  };

  L.register({
    id: 'g6a-living-tank',
    grade: 6, unit: '6A', topics: ['A1', 'A2'],
    subject: 'engineering',
    name: 'The Living Tank — Parts, Boundaries and Flows',
    chapter: 'Systems and Subsystems',
    exams: ['NGSS CCC · Systems and System Models', 'NGSS MS-LS2-3', 'CAST'],
    weight: 'Unit anchor',
    is3D: true,
    autoplay: true,
    bloom: false,
    stageHint: S => 'Drag to turn · scroll to zoom' + ({ unplug: ' · pull a plug by its gold ring', zoom: S.p.level === 'mito' ? ' · slide the scale to go back up' : ' · tap the ring to dive in', shoal: ' · drag the net', boundary: ' · drag the ring', sealed: ' · pull the blind', trace: ' · pull the ring down' }[S.p.setup] || ''),
    lede: 'A planted 54-litre aquarium, <b>worked out as one whole system</b>: plants and algae make oxygen ' +
      'in the light and burn it in the dark, twenty neon tetras breathe and excrete ammonia, two bacterial ' +
      'populations on the filter media turn that ammonia into nitrite and nitrate, the surface trades ' +
      'gases with the room, and a thermostat fights the room for the temperature. <b>Nothing here is ' +
      'animated from a script</b> — dissolved O₂, pH, every nitrogen form, the heat and the shoal itself are ' +
      'computed as they happen. Switch a part off and watch which other parts fail; draw a boundary and ' +
      'read what crosses it; seal a world in glass and see what it cannot live without.',

    params: {
      setup: 'unplug', clock: 1, start: 8,
      lamp: true, lampW: 20, photo: 8,
      plants: 20,
      fish: 20, food: 0.08,
      filter: true, pump: true, media: 'mature',
      heater: true, setT: 25, roomT: 22,
      kh: 4, change: 20,
      align: 1.0, cohere: 1.0, sepCm: 3.2, noise: 0.6, leader: false, removeTag: false, predator: false,
      bound: 'fish', question: 'ammonia',
      window: 180, shrimp: 3,
      tracer: 'carbon', tracers: 40, test: 'filter',
      level: 'tank',
      graph: 'nitrogen', web: false, cutFilter: false
    },

    presets: [
      { name: 'Balanced planted tank', params: preset({}) },
      { name: 'Power cut on a hot night', params: preset({ start: 20, roomT: 31, setT: 26, filter: false, pump: false, heater: false, lamp: false, graph: 'o2' }) },
      { name: 'New tank, fish added on day one', params: preset({ media: 'new', plants: 0, clock: 24, graph: 'nitrogen' }) },
      { name: 'Filter rinsed under the tap', params: preset({ media: 'tap', clock: 6, graph: 'nitrogen' }) },
      { name: 'Green water: bright, long days, no plants', params: preset({ plants: 0, lampW: 40, photo: 14, change: 0, clock: 72 }) },
      { name: 'A school under attack', params: preset({ setup: 'shoal', predator: true }) },
      { name: 'Two sealed worlds', params: preset({ setup: 'sealed', clock: 72 }) },
      { name: 'Follow a carbon atom from the food', params: preset({ setup: 'trace', tracer: 'carbon', clock: 24 }) }
    ],

    controls: [
      { group: 'Set-up', items: [
        { key: 'setup', type: 'select', label: 'Experiment', restructure: true, options: SETUPS, onChange: S => { Object.assign(S.p, BASE, { setup: S.p.setup, clock: FAST[S.p.setup] || 1, graph: 'nitrogen' }); } } ] },
      { group: 'Clock', when: S => !HELD.includes(S.p.setup), items: [
        { key: 'clock', type: 'select', label: 'Simulated time per second', restructure: false, options: [
          { value: 1, label: '1 hour' }, { value: 6, label: '6 hours' }, { value: 24, label: '1 day' }, { value: 72, label: '3 days' }] } ] },
      { group: 'Fair test', when: is('unplug'), items: [
        { key: 'test', type: 'select', label: 'Plug to test', restructure: true, rebuild: true, onChange: S => { if (S.cut) { S.p.roomT = BASE.roomT; S.p.setT = BASE.setT; } S.cut = false; S.p.start = BASE.start; PLUGS.forEach(k => { S.p[k] = true; }); S.p.graph = { filter: 'nitrogen', heater: 'heat', pump: 'o2', lamp: 'o2' }[S.p.test]; }, options: [{ value: 'filter', label: 'The filter' }, { value: 'pump', label: 'The air pump' }, { value: 'heater', label: 'The heater' }, { value: 'lamp', label: 'The lamp' }] } ] },
      { group: 'Light', when: tankRun, items: [
        { key: 'lamp', type: 'toggle', label: 'Lamp plugged in (timer on at 09:00)' },
        { key: 'lampW', label: 'LED power', min: 0, max: 40, step: 1, unit: 'W', fmt: v => v.toFixed(0) },
        { key: 'photo', label: 'Hours of light a day', min: 0, max: 16, step: 0.5, unit: 'h', fmt: v => v.toFixed(1) } ] },
      { group: 'Plants', when: tankRun, items: [
        { key: 'plants', label: 'Plants planted (dry mass)', min: 0, max: 40, step: 1, unit: 'g', fmt: v => v.toFixed(0), restructure: true } ] },
      { group: 'Fish', when: tankRun, items: [
        { key: 'fish', label: 'Neon tetras', min: 0, max: 80, step: 1, fmt: v => v.toFixed(0), restructure: true },
        { key: 'food', label: 'Flake food a day', min: 0, max: 0.6, step: 0.01, unit: 'g', fmt: v => v.toFixed(2) } ] },
      { group: 'Filter and air', when: tankRun, items: [
        { key: 'filter', type: 'toggle', label: 'Filter running' },
        { key: 'pump', type: 'toggle', label: 'Air pump running' },
        { key: 'media', type: 'select', label: 'Filter media', restructure: true, options: [
          { value: 'mature', label: 'Mature' }, { value: 'new', label: 'Brand new' },
          { value: 'tap', label: 'Rinsed in tap water' }, { value: 'tank', label: 'Rinsed in tank water' }] } ] },
      { group: 'Heater and room', when: tankRun, items: [
        { key: 'heater', type: 'toggle', label: 'Heater plugged in' },
        { key: 'setT', label: 'Thermostat set to', min: 18, max: 32, step: 0.5, unit: '°C', fmt: v => v.toFixed(1) },
        { key: 'roomT', label: 'Room temperature', min: 10, max: 35, step: 0.5, unit: '°C', fmt: v => v.toFixed(1) } ] },
      { group: 'Water', when: tankRun, items: [
        { key: 'kh', label: 'How hard the water is', min: 1, max: 12, step: 0.5, unit: 'dKH', fmt: v => v.toFixed(1) },
        { key: 'change', label: 'Water changed each week', min: 0, max: 60, step: 5, unit: '%', fmt: v => v.toFixed(0) } ] },
      { group: 'The shoal', when: is('shoal'), items: [
        { key: 'fish', label: 'Fish in the shoal', min: 2, max: 80, step: 1, fmt: v => v.toFixed(0), restructure: true },
        { key: 'lamp', type: 'toggle', label: 'Lamp plugged in (at night the shoal slows and sinks)' } ] },
      { group: 'Shoal rules — what each fish does', when: is('shoal'), items: [
        { key: 'align', label: 'Match your neighbours’ heading', min: 0, max: 2, step: 0.05, fmt: v => v.toFixed(2) },
        { key: 'cohere', label: 'Steer toward your neighbours', min: 0, max: 2, step: 0.05, fmt: v => v.toFixed(2) },
        { key: 'sepCm', label: 'Keep at least this far apart', min: 0.5, max: 5, step: 0.1, unit: 'cm', fmt: v => v.toFixed(1) },
        { key: 'noise', label: 'Random turning', min: 0, max: 4, step: 0.05, fmt: v => v.toFixed(2) },
        { key: 'leader', type: 'toggle', label: 'Instead: everyone follows the tagged fish' },
        { key: 'removeTag', type: 'toggle', label: 'Net out the tagged fish' },
        { key: 'predator', type: 'toggle', label: 'Add an angelfish' } ] },
      { group: 'Boundary', when: is('boundary'), items: [
        { key: 'bound', type: 'select', label: 'Boundary drawn around', restructure: false, options: [
          { value: 'fish', label: 'One fish' }, { value: 'filter', label: 'The filter' },
          { value: 'water', label: 'The water' }, { value: 'tank', label: 'Tank and air above' }, { value: 'room', label: 'The room' }] },
        { key: 'question', type: 'select', label: 'Question to answer', restructure: true, rebuild: true, onChange: S => { const q = S.p.question; Object.assign(S.p, BASE, { setup: 'boundary', question: q, bound: START[q], graph: q === 'ammonia' ? 'nitrogen' : q === 'warm' ? 'heat' : 'o2' }, q === 'dawn' ? NIGHT : {}); }, options: [
          { value: 'dawn', label: 'Why do fish gasp at dawn?' }, { value: 'ammonia', label: 'Where does the ammonia go?' },
          { value: 'level', label: 'Why does the water level drop?' }, { value: 'food', label: 'What does one fish use?' },
          { value: 'warm', label: 'Why is the room warmer?' }] } ] },
      { group: 'Sealed sphere', when: is('sealed'), items: [
        { key: 'window', label: 'Window blind open', min: 0, max: 400, step: 10, unit: '%', fmt: v => (v / 4).toFixed(0) },
        { key: 'roomT', label: 'Room temperature', min: 10, max: 35, step: 0.5, unit: '°C', fmt: v => v.toFixed(1) },
        { key: 'shrimp', label: 'Shrimp in each globe', min: 0, max: 10, step: 1, fmt: v => v.toFixed(0), restructure: true } ] },
      { group: 'Tracer', when: is('trace'), items: [
        { key: 'tracer', type: 'select', label: 'Follow', restructure: false, onChange: S => initTracers(S),
          options: [{ value: 'carbon', label: 'Carbon atoms' }, { value: 'energy', label: 'Joules of light' }] },
        { key: 'tracers', label: 'How many to follow', min: 1, max: 40, step: 1, fmt: v => v.toFixed(0), restructure: true } ] },
      { group: 'Zoom', when: is('zoom'), items: [
        { key: 'level', type: 'select', label: 'Look at', restructure: false, options: [
          { value: 'planet', label: 'The planet' }, { value: 'tank', label: 'The tank' }, { value: 'fish', label: 'One fish' },
          { value: 'gill', label: 'A gill' }, { value: 'cell', label: 'A cell' }, { value: 'mito', label: 'A mitochondrion' }] } ] },
      { group: 'Display', items: [
        { key: 'graph', type: 'select', label: 'Graph the tank’s', display: true, when: among('unplug', 'boundary'), options: [
          { value: 'o2', label: 'Oxygen' }, { value: 'nitrogen', label: 'Nitrogen' }, { value: 'ph', label: 'pH' }, { value: 'heat', label: 'Temperature' }] },
        { key: 'web', type: 'toggle', label: 'Show every flow between the parts', display: true, when: is('unplug') },
        { key: 'cutFilter', type: 'toggle', label: 'Cut the filter open', display: true, when: is('unplug') } ] }
    ],

    setup(S) {
      const p = S.p;
      putBack(S);
      if (S.afresh && p.setup === 'zoom' && ['cell', 'mito'].includes(p.level)) p.level = 'fish';      // asked again: back up to the fish, for the dive is the test
      if (S.camFor !== p.setup && p.clock === 1 && FAST[p.setup]) p.clock = FAST[p.setup];      // opened by its link, a slow experiment still runs at its own pace
      // each set-up has its own home view; the camera keeps the student's orbit until the set-up changes
      if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -1.5708, phi: 0.2, dist: 1.4, target: [0, 0, 0.2], fov: 0.40 }); S.cam.minDist = 0.12; S.cam.maxDist = 8; S.camFor = p.setup; }
      S._places = null;                                           // a fresh start: labels find their places again, as on opening
      S.die = [0, 1, 2].map(() => ({ Air: 0, Nh3: 0, Nit: 0, no2: 0, Hot: 0, Cold: 0, Food: 0, T: null, gone: '' })); S.off = {}; S.res = null; S.cut = p.setup === 'unplug' && (PLUGS.every(k => !p[k]) || (!!S.cut && p.start === BASE_START_CUT && !PLUGS.every(k => p[k]))); S.on0 = PLUGS.filter(k => p[k]); S.low = 99; S.pinch = 1; S.night = { use: 0, air: 0, plants: 0, fish: 0, rot: 0 }; S.phiWas = null; S.qWas = p.question; S.b0 = p.bound; S.bMoved = false; S.sunIn = 0; S.net = null; S.tagOut = null; S.pull = null; S.drop = { x: -0.02, z: 0.385 }; S.dragOn = false; S.dragAcc = 0; S.gl = null; S.bvAt = null; S.bv = p.bound; S.zIn = null; S.zWas = null; S.zBeen = {}; S.railY = null;
      S.seed = 20260925;
      S.hist = []; S.vref = [MEDIA.mature, MEDIA.mature];
      S.tank = MODEL.vessel(tankCfg(p));
      if (p.media !== 'new') {
        // an established tank: three days run first with mature media, so the run opens on
        // the chemistry of a lived-in morning — then the media's state takes over
        // — and those three days are recorded, so every graph opens on the tank's recent past
        const mat = tankCfg(Object.assign({}, p, { media: 'mature', lamp: true, filter: true, pump: true, heater: true }));
        S.tank = MODEL.vessel(mat);
        for (let k = 0; k < 360; k++) {
          MODEL.advance(S.tank, 0.2, p.start + k * 0.2, 0.1);
          S.hours = p.start + (k + 1) * 0.2;
          if (k < 359) S.hist.push(sample(S));
        }
        S.tank.cfg = tankCfg(p);
        S.vref = [S.tank.y[V1], S.tank.y[V2]];             // a mature filter's two populations: the cutaway's yardstick
        S.tank.y[V1] = MEDIA[p.media] * (p.media === 'mature' ? S.tank.y[V1] / 6 : 1);
        S.tank.y[V2] = MEDIA[p.media] * (p.media === 'mature' ? S.tank.y[V2] / 6 : 1);
        S.tank.y[NF] = p.fish;
      }
      S.hours = p.start + (p.media !== 'new' ? 72 : 0); if (HELD.includes(p.setup)) S.hours += 36 - S.hours % 24; if (p.setup === 'trace' && p.start < 10) S.hours += 10 - S.hours % 24; S.t0h = S.hours; S.ta = 0; S.lostL = 0;
      if (p.setup === 'unplug') { S.twin = MODEL.vessel(tankCfg(Object.assign({}, p, ALLIN))); S.twin.y.set ? S.twin.y.set(S.tank.y) : S.tank.y.forEach((v, i) => { S.twin.y[i] = v; }); S.twin.heatOn = S.tank.heatOn; MODEL.advance(S.twin, 1e-6, S.hours); } else S.twin = null; S.gap = null;
      S.fish = makeFish(S, p.fish); S.dead = []; S.pearls = []; S.pearlAcc = 0;
      layPlants(S);
      S.pred = { p: [0.22, 0.02, 0.21], v: [-0.03, 0, 0], ph: 0, lock: -1, held: 0 };
      S.caught = 0; S.confused = 0;
      if (p.setup === 'sealed') { S.sphere = MODEL.vessel(sphereCfg(p, false)); S.dark = MODEL.vessel(sphereCfg(p, true)); S.openJar = MODEL.vessel(Object.assign(sphereCfg(p, false), { headspace: 0 })); }
      else { S.sphere = null; S.dark = null; S.openJar = null; }
      S.sHist = [];
      MODEL.advance(S.tank, 1e-6, S.hours);
      if (S.sphere) { MODEL.advance(S.sphere, 1e-6, S.hours); MODEL.advance(S.dark, 1e-6, S.hours); MODEL.advance(S.openJar, 1e-6, S.hours); }
      S.hist.push(sample(S)); S.nextSample = S.hours + HIST_DT; S.wAvg = wattsIn(S); S.roomUp = S.wAvg / ROOM_UA; S.tally = null; if (S.sphere) S.sunIn = S.sphere.flux.lightW;
      if (p.setup === 'sealed') S.sHist.push({ t: S.hours, open: MODEL.carbon(S.openJar), win: MODEL.carbon(S.sphere), dark: MODEL.carbon(S.dark), o2w: S.sphere.y[O2], o2d: S.dark.y[O2] });
      S.c0 = S.sphere ? { win: MODEL.carbon(S.sphere), dark: MODEL.carbon(S.dark), open: MODEL.carbon(S.openJar), wWin: MODEL.omega(S.sphere), wDark: MODEL.omega(S.dark) } : null;
      if (p.setup === 'sealed') sphereAgents(S); else S.shr = null;
      S.tr = null;
      if (p.setup === 'trace') initTracers(S);
      if (p.setup === 'boundary' && S.fish.length) { S.fish[0].p = [-0.02, -0.05, 0.20]; S.fish[0].v = [0.05, 0, 0]; clearRound(S); }
      if (p.setup === 'shoal') for (let k = 0; k < 240; k++) shoalStep(S, 0.05);      // the school has been swimming before the student looks
      S.order = shoalOrder(S); S.phiS = S.order.phi; S.oHist = []; S.oNext = 0; S.speedBL = S.fish.length ? S.fish.reduce((a, f) => a + Math.hypot(f.v[0], f.v[1], f.v[2]), 0) / S.fish.length / FISH_L : 0;
      if (p.setup === 'zoom' && typeof window !== 'undefined' && window.EARTH) window.EARTH.load();
    },

    step(S, dt) {
      tick(S, dt);
      const p = S.p;
      if (p.setup === 'unplug' && S.cut) landStep(S, 4);
      if (p.removeTag && S.tagOut == null) { S.tagOut = S.ta; const H = (S.oHist || []).slice(-10); S.phiWas = H.length > 4 ? H.reduce((a, h) => a + h.phi, 0) / H.length : null; } else if (!p.removeTag) S.tagOut = null;
      PLUGS.forEach(k => { if (p[k]) delete S.off[k]; else if (!S.off[k]) S.off[k] = { tan: S.tank.y[TAN], T: S.tank.y[TW] }; });
      if (p.question !== S.qWas) { S.qWas = p.question; S.b0 = p.bound; S.bMoved = false; } if (p.bound !== S.b0) S.bMoved = true;
      if (!S.cut || S.hours - S.t0h <= 11.2) S.low = Math.min(S.low, S.tank.y[O2]); if (S.cut) { const f = S.tank.flux, h = dt * rateOf(S), n = S.night; n.use += f.o2use * h; n.air += Math.max(0, f.exO2) * h; n.plants += f.Rp * h; n.fish += f.Rf * h; n.rot += Math.max(0, f.o2use - f.Rp - f.Rf) * h; }
      S.wAvg += (wattsIn(S) - S.wAvg) * (1 - Math.exp(-dt * rateOf(S) / 1.5)); S.roomUp += (S.wAvg / ROOM_UA - S.roomUp) * (1 - Math.exp(-dt * rateOf(S) / ROOM_LAG));
      if (p.setup === 'boundary') tallyStep(S, dt * rateOf(S));
      if (S.sphere) deathStep(S, dt * rateOf(S));
      if (S.sphere) S.sunIn += (S.sphere.flux.lightW - S.sunIn) * (1 - Math.exp(-dt * rateOf(S) / (1 + 47 * fastOf(S))));
      if (p.setup === 'shoal') {
        { const o = shoalOrder(S); S.phiS = S.phiS == null ? o.phi : S.phiS + (o.phi - S.phiS) * (1 - Math.exp(-dt / 2.5)); o.phi = S.phiS; S.order = o; }
        const F = S.fish.filter(f => !(p.removeTag && f.tag));
        S.speedBL = F.length ? F.reduce((a, f) => a + Math.hypot(f.v[0], f.v[1], f.v[2]), 0) / F.length / FISH_L : 0;
        if (S.ta >= S.oNext) { S.oHist.push({ t: S.ta, phi: S.order.phi, group: S.order.group }); S.oNext = S.ta + 0.25; if (S.oHist.length > 400) S.oHist.shift(); }
        orderStep(S, 3);
      }
      if (p.setup === 'boundary') { const t = S.fish.find(q => q.tag) || S.fish[0], b = [[-0.15, 0.13], [-0.095, 0.02], [0.120, surfaceZ(S) - 0.06]]; if (t) { const want = (t.v[0] < 0 ? -1 : 1) * 0.045, k = Math.min(1, dt * 4); t.v[0] += (want - t.v[0]) * k; t.v[1] -= t.v[1] * k; t.v[2] -= t.v[2] * k * 0.6; } if (t) t.p.forEach((v, i) => { const w = clamp(v, b[i][0], b[i][1]); if (w !== v) { t.p[i] += (w - v) * Math.min(1, dt * 3); t.v[i] += (w - v) * dt * 4; } }); }
      if (p.setup === 'boundary') clearRound(S);
      if (p.setup === 'trace') traceAnimate(S, dt);
      if (p.setup === 'sealed') shrimpStep(S, Math.min(dt, 0.05));
    },

    drawStage(S, g) { S.pSeen = JSON.stringify(S.p); drawStageAll(S, g); },

    /* plugs, net, boundary, blind, tweezers, the dive ring and the scale rail */
    onDrag(S, e) { dragAll(S, e); },

    plots: [
      { title: S => titleOne(S),
        draw(S, g) { plotOne(S, g); },
        hover(S, x) { return (S.p.setup === 'unplug' || S.p.setup === 'boundary' || S.p.setup === 'zoom') ? historyHover(S, x) : null; } },
      { title: S => titleTwo(S),
        draw(S, g) { plotTwo(S, g); },
        hover(S, x) { return S.p.setup === 'unplug' && S.cut ? landHover(S, x) : null; } }
    ],

    predict: PREDICT,
    plain: S => { if (!S.tank) return ''; const q = PLAIN[S.p.setup]; return typeof q === 'function' ? q(S) : q; },
    readouts(S) { return readoutsAll(S); },
    equation(S) { return equationAll(S); },

    problems: [
      { source: 'CAST pattern · a system with a part removed',
        q: 'A planted 54 L tank with 20 neons loses power at 20:00 on a hot night (room 31 °C): no filter, no air pump, ' +
           'no lamp. What will the dissolved O₂ be at 07:00 the next morning, in mg/L?',
        params: preset({ start: 20, roomT: 31, setT: 26, filter: false, pump: false, heater: false, lamp: false }),
        predict: { label: 'O₂ at 07:00', unit: 'mg/L', tol: 0.15 },
        measure: S => runTank(S.p, 11).y[O2],
        working: 'At 31 °C water holds only 7.4 mg/L. With the surface still, the air returns O₂ very slowly, while the plants, ' +
          'fish, bacteria and decay all keep breathing through the night — more than 20 mg of O₂ an hour, from 54 L. ' +
          'The level falls by roughly 0.5 mg/L an hour, and by dawn the fish are gasping at the surface. The plants that ' +
          'made O₂ all afternoon are now the biggest users of it. By 07:00 only <b>1.4 mg/L</b> is left.' },
      { source: 'NGSS · interactions in a system',
        q: 'The filter media of a healthy tank are rinsed under the tap. The filter keeps running. About how many hours ' +
           'until a test kit reads 0.5 mg/L of ammonia, twice the level that starts to harm fish?',
        params: preset({ media: 'tap', clock: 6, graph: 'nitrogen' }),
        predict: { label: 'hours', unit: 'h', tol: 0.35 },
        measure: S => hoursUntil(S.p, v => v.y[TAN] * MW_NH3 / MW_N > 0.5, 240),
        working: 'The filter was never a sieve: its job is done by bacteria living on the media, and the chlorine in tap water ' +
          'kills about 95 % of them. The fish go on excreting ammonia, the few surviving bacteria cannot keep up, and it ' +
          'builds until the population regrows — the pump running all the while. It passes 0.5 mg/L after about <b>37 h</b>.' },
      { source: 'NGSS · open and closed systems',
        q: 'The sealed sphere on the window holds 52.2 mg of carbon when it is sealed. How much carbon is inside after 30 days?',
        params: preset({ setup: 'sealed', clock: 72 }),
        predict: { label: 'carbon', unit: 'mg', tol: 0.002 },
        measure: S => { const v = MODEL.vessel(sphereCfg(S.p, false)); for (let k = 0; k < 720; k++) MODEL.advance(v, 1, 8 + k, 0.1); return MODEL.carbon(v); },
        working: 'Exactly 52.2 mg. Only light and heat cross the glass, so no carbon can enter or leave: it moves between the ' +
          'dissolved CO₂, the algae, the shrimp, the debris and the air bubble, but the total stays. Carbon is not ' +
          'created or destroyed, only moved: <b>52.2 mg</b>.' },
      { source: 'NGSS · the parts of a system and their interactions',
        q: 'Draw the boundary around one neon tetra at 25 °C. The label shows what crosses each hour. How many milligrams of O₂ does this fish take in over a whole day?',
        params: preset({ setup: 'boundary', bound: 'fish', question: 'food' }),
        predict: { label: 'O₂ in a day', unit: 'mg', tol: 0.1 },
        measure: S => 24 * S.tank.flux.Rf / Math.max(1, S.tank.flux.alive),
        working: 'A small tropical fish uses about 0.45 mg of O₂ per gram of body each hour at 25 °C; a neon weighs 0.4 g, so ' +
          '0.45 × 0.4 ≈ 0.18 mg/h. Warm the water and it rises (roughly doubling per 10 °C) — the boundary is the same, the flow is not. In a day that is 24 × 0.18 ≈ <b>4.3 mg</b>.' },
      { source: 'NGSS · systems inside systems',
        q: 'One gill cell uses about 2.4 million molecules of O₂ each second. It holds about 300 mitochondria, and they do nearly all of that work. About how many molecules does one mitochondrion use each second?',
        params: preset({ setup: 'zoom', level: 'cell' }),
        predict: { label: 'molecules a second', unit: '', tol: 0.1 },
        measure: S => levelInfo(S, 'mito').o2 / 1000 / MW_O2 * 6.02214e23 / 3600,
        working: 'Share the cell’s oxygen between its parts: 2,400,000 ÷ 300 = <b>8,000</b> molecules each second. Every level does its small share of the same job, ' +
          'and all the small shares together are the fish breathing.' },
      { source: 'NGSS MS-LS2-3 · tracing matter',
        q: 'The bodies of all 20 fish together hold about 890 mg of carbon. They breathe out about 1.3 mg of it each hour, and food puts the same amount back. How many days does a carbon atom stay in a fish, on average?',
        params: preset({ setup: 'trace', tracer: 'carbon', clock: 24 }),
        predict: { label: 'days', unit: 'days', tol: 0.12 },
        measure: S => S.tank.y[FC] / S.tank.flux.resF / 24,
        working: 'Divide what is stored by what leaves each hour: 890 ÷ 1.3 ≈ 685 hours, and 685 ÷ 24 ≈ <b>28.5 days</b>. The fish look the same all month, yet their atoms are ' +
          'swapped for new ones. The body is a place that matter passes through.' },
      { source: 'NGSS · emergent properties',
        q: 'With the shoal rules at their starting values, the school’s order is close to 1. Raise the random turning to 3.0. What will the order be?',
        params: preset({ setup: 'shoal', noise: 3.0 }),
        predict: { label: 'order', unit: '', tol: 0.25 },
        measure: S => blindOrder(S.p, 3.0, S.stems),
        working: 'Order falls as each fish’s own random turning grows against the pull of its neighbours — but not steadily. It holds ' +
          'near 0.9 up to a random turning of about 2, then collapses: at 3.0 the school is only loosely aligned, and a little more breaks it up. ' +
          'No fish measures the order or aims for it: the order belongs to the group, which is what emergent means. The runs average <b>0.59</b>.' }
    ],

    walkthrough: [
      { title: '1 · The parts, and what joins them',
        body: 'Every part of this tank is doing something to every other part. Turn on “Show every flow between the parts” in the control deck: ' +
              'every interaction becomes an arrow, and the thicker the arrow the bigger the flow.',
        ask: 'Which part makes the oxygen the fish breathe?',
        reveal: '<b>Two parts do.</b> The plants make it in the light, and the surface takes it in from the air — faster when the pump ' +
                'and filter stir it. Watch the arrow at the surface turn round soon after the lamp comes on, when the plants overfill the water.',
        params: preset({ web: true }) },
      { title: '2 · Unplug the parts that stir the surface, on a hot night',
        body: 'A power cut at 20:00, with the room at 31 °C. One hour will pass each second.',
        ask: 'Do the plants protect the fish overnight?',
        reveal: '<b>No — they make it worse.</b> In the dark a plant only breathes. The tank’s biggest O₂ producer becomes one of its ' +
                'biggest users, the still surface cannot keep up, and by 06:00 the fish are gasping at the top. <b>A part’s effect ' +
                'depends on the other parts.</b>',
        params: preset({ start: 20, roomT: 31, setT: 26, filter: false, pump: false, heater: false, lamp: false }) },
      { title: '3 · The filter that is not a sieve',
        body: 'The media have just been rinsed under the tap. The filter is running exactly as before.',
        ask: 'What will happen to the ammonia?',
        reveal: '<b>It climbs.</b> The filter’s work is done by bacteria living on the media, and tap-water chlorine killed most of them. ' +
                'Watch the graph: ammonia peaks, then nitrite, as two kinds of bacteria grow back one after the other.',
        params: preset({ media: 'tap', clock: 6, graph: 'nitrogen' }) },
      { title: '4 · Systems inside systems',
        body: 'Climb the ladder: the planet, the tank, one fish, one gill arch, one cell, one mitochondrion.',
        ask: 'What stays the same at every level?',
        reveal: '<b>The job of living parts: take in O₂, give off CO₂.</b> In the tank and on the planet, plants turn it round again in the light. From the planet to one cell part the amount shrinks enormously, but '+
                'each level is made of the one below and does what its parts do.',
        params: preset({ setup: 'zoom', level: 'gill' }) },
      { title: '5 · No fish is in charge',
        body: 'Each neon follows three rules about its nearest neighbours. Nothing tells the school where to go.',
        ask: 'The tagged fish has just been netted out. When the clock starts, will the school fall apart?',
        reveal: '<b>No.</b> Remove any fish and the rest carry on — the order was never kept by one fish. If every fish had been told ' +
                'to follow the tagged one, <b>that</b> school would collapse. Order made by interactions is ' +
                'emergent; order that needs a leader is not.',
        params: preset({ setup: 'shoal', removeTag: true }) },
      { title: '6 · A boundary is a choice',
        body: 'A boundary is a line you choose. This one is drawn round the water.',
        ask: 'The question is “why is the room warmer?”. Does this boundary answer it, or which one would?',
        reveal: '<b>The whole room.</b> Every watt of electricity that goes in at the plug ends as heat in the room. ' +
                'A boundary round the tank shows the heat leaving, but not the room that it warms.',
        params: preset({ setup: 'boundary', bound: 'water', question: 'warm' }) },
      { title: '7 · Sealed in glass',
        body: 'Two globes are melted shut: one in the window, one in a cupboard. A third stands open to the air. Three days pass each second.',
        ask: 'Which globes will keep all their carbon?',
        reveal: '<b>The two sealed ones, exactly.</b> Carbon cannot cross glass, but it leaves through the open neck. Of the two sealed globes only the sunny one stays alive: it has an energy input, so the ' +
                'cycle keeps turning. In the dark the same atoms are still there, but the living system runs down. <b>A closed ' +
                'system still needs energy to cross its boundary.</b>',
        params: preset({ setup: 'sealed', clock: 72 }) },
      { title: '8 · Follow an atom, then a joule',
        body: 'Tag the carbon in a pinch of food, and watch where it goes. Later you can tag light from the lamp instead.',
        ask: 'Does carbon ever come back to where it has been? Does energy?',
        reveal: '<b>Carbon does, again and again:</b> fish, water, plant, debris, water, plant… until the air or a water change takes it. ' +
                '<b>Energy does not:</b> light becomes sugar or warmth, and every joule ends as heat leaving through the glass. ' +
                'Matter cycles; energy flows through.',
        params: preset({ setup: 'trace', tracer: 'carbon', clock: 24 }) }
    ],

    quiz: [
      { q: 'A filter is rinsed under the tap. It keeps running, yet two days later the ammonia is dangerously high. Why?',
        options: ['The pump slowed down', 'Tap-water chlorine killed the bacteria that live on the media', 'Rinsing added ammonia to the tank', 'The fish ate more food'],
        answer: 1, why: 'The filter’s real work is biological. Set the media to “rinsed in tap water” and switch the graph to nitrogen: ammonia rises while the pump runs normally.' },
      { q: 'When is the dissolved oxygen in a planted tank lowest?',
        options: ['At noon', 'At the end of the night', 'Right after feeding', 'It stays the same all day'],
        answer: 1, why: 'All night every living part only uses O₂. The lowest point comes at the end of the night. As soon as daylight reaches the plants through the window, and then the lamp, it climbs again.' },
      { q: 'What can cross the glass of a sealed sphere?',
        options: ['Oxygen and carbon dioxide', 'Food', 'Light and heat', 'Nothing at all'],
        answer: 2, why: 'A closed system exchanges energy but not matter. That is why the carbon stays at exactly 52.2 mg while the sunny sphere lives and the dark one runs down.' },
      { q: 'A school of neons turns as one. Which is true?',
        options: ['One leader fish decides', 'Each fish follows simple rules about its neighbours; the school’s order emerges', 'The fish signal each other by sound', 'The biggest fish steers'],
        answer: 1, why: 'Net out the tagged fish and the school carries on. Only in follow-the-leader mode does removing one fish break it.' },
      { q: 'Carbon atoms in the tank ___, but energy ___.',
        options: ['are used up … is recycled', 'go round and round between parts … passes through once and leaves as heat', 'stay in the fish … stays in the plants', 'leave as heat … cycles'],
        answer: 1, why: 'Follow a carbon atom and it returns to the water again and again; follow a joule and it only ever runs downhill into warmth that leaves the tank.' }
    ],

    notes: '<b>Where this shows up.</b><ul>' +
      '<li>NGSS cross-cutting concept <b>Systems and System Models</b>: a system is parts <i>and</i> interactions; removing one part changes the others.</li>' +
      '<li>CAST items show a system diagram and ask what happens when one part is removed or a boundary is drawn somewhere else.</li>' +
      '<li>MS-LS2-3: matter cycles among living and non-living parts while energy flows through.</li></ul>' +
      '<div class="pyq"><em>Misconception to catch</em> “Plants make oxygen, so a planted tank can never run short.” In the dark every ' +
      'plant is an oxygen user — and in a heavily planted tank on a hot, still night, the biggest one.</div>' +
      '<div class="pyq"><em>Misconception to catch</em> “A closed system has nothing crossing its boundary.” Energy does — the sealed ' +
      'sphere lives only because light gets in.</div>',
    eqNote: S => EQ_NOTE[S.p.setup] || EQ_NOTE.unplug
  });

  const EQ_NOTE = {
    unplug: 'The equation is the whole tank’s oxygen budget, summed over every part. <b>Temperature enters twice</b>: warm ' +
      'water holds less O₂ (saturation falls from 9.09 mg/L at 20 °C to 7.54 at 30 °C) and every animal and microbe ' +
      'breathes faster (roughly doubling per 10 °C). The plants’ term is zero in the dark — then they only take away.',
    zoom: 'One fish’s oxygen use, shared out level by level: eight gill arches, about 4 × 10⁸ cells, some 300 mitochondria ' +
      'in each cell. <b>The number shrinks at every rung, the process does not</b> — O₂ in, CO₂ out, heat given off — ' +
      'because each level is made of the one below it.',
    shoal: 'Order is 1 when every fish points the same way, near 0 when their headings are random. <b>No fish computes it.</b> ' +
      'Each one only turns toward its neighbours’ heading, drifts toward their centre and keeps its distance — the ' +
      'order belongs to the shoal, not to any fish in it.',
    boundary: 'Whatever the boundary, what builds up inside equals what is made or used inside plus what crosses the line. ' +
      '<b>The two sides agree to the model’s precision</b> — move the boundary and the flows change, the bookkeeping does not.',
    sealed: 'Carbon moves between five stores inside the glass — dissolved, algae, shrimp, debris, the air bubble — but ' +
      '<b>the total cannot change</b>, because no matter crosses a sealed boundary. Light gets in and heat gets out: ' +
      'the sphere is closed to matter, open to energy.',
    trace: 'A residence time is store ÷ flow out. A carbon atom waits about τ in the water before a plant, an alga or the ' +
      'air takes it — and then it comes back. <b>A joule waits too, but it never comes back</b>: it leaves through the ' +
      'glass as heat.'
  };

  /* ---------------- plots ----------------
     Every graph's key sits in a band above its frame, never on the data. plotKey lays the
     entries out in rows for the canvas width first, so the plot can reserve the height. */
  function plotKey(g, items, note) {
    const ctx = g.ctx;
    ctx.save(); ctx.font = '500 10px "IBM Plex Mono",monospace';
    const nw = note ? ctx.measureText(note).width + 18 : 0, avail = g.w - 50 - 16;
    const rows = [[]]; let x = 0;
    items.forEach(it => {
      const w = 19 + ctx.measureText(it.label).width + 16;
      const lim = rows.length === 1 ? avail - nw : avail;
      if (x + w > lim && rows[rows.length - 1].length) { rows.push([]); x = 0; }
      rows[rows.length - 1].push({ it, x }); x += w;
    });
    ctx.restore();
    const K = { t: 14 + rows.length * 14 };
    K.draw = function (P) {
      const th = g.theme;
      ctx.save(); ctx.font = '500 10px "IBM Plex Mono",monospace'; ctx.textBaseline = 'middle';
      rows.forEach((row, r) => row.forEach(({ it, x: dx }) => {
        const x0 = P.x0 + dx, y = 9 + r * 14;
        ctx.fillStyle = it.c; ctx.strokeStyle = it.c;
        if (it.box) { ctx.fillRect(x0, y - 4, 14, 8); if (it.edge) { ctx.strokeStyle = it.edge; ctx.lineWidth = 1; ctx.strokeRect(x0 + 0.5, y - 3.5, 13, 7); } }
        else if (it.dot) { ctx.beginPath(); ctx.arc(x0 + 7, y, 4, 0, TAU); ctx.fill(); if (it.edge) { ctx.strokeStyle = it.edge; ctx.lineWidth = 1.5; ctx.stroke(); } }
        else { ctx.lineWidth = it.w || 2.5; ctx.setLineDash(it.dash || []); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + 14, y); ctx.stroke(); ctx.setLineDash([]); }
        ctx.fillStyle = th['text-2']; ctx.textAlign = 'left'; ctx.fillText(it.label, x0 + 19, y);
      }));
      if (note) { ctx.fillStyle = th['text-3']; ctx.textAlign = 'right'; ctx.fillText(note, P.x1, 9); }
      ctx.restore();
    };
    return K;
  }
  /* a time axis in days: whole days when there are several, quarter days (as clock times or
     hours) when there is less than two — never two ticks with the same label */
  function dayAxis(x0, x1, rel) {
    const span = x1 - x0, step = span > 10 ? 2 : span >= 2 ? 1 : span >= 1 ? 0.25 : 0.125;
    const xticks = [];
    for (let v = Math.ceil(x0 / step - 1e-9) * step; v <= x1 + 1e-9; v += step) xticks.push(+v.toFixed(6));
    const xfmt = v => {
      const r = Math.round(v);
      if (Math.abs(v - r) < 1e-6) return String(r);
      const hh = Math.round((v - Math.floor(v)) * 24);
      return rel ? Math.round(v * 24) + ' h' : String(hh).padStart(2, '0') + ':00';
    };
    return { xticks, xfmt };
  }
  /* a level line on a whole row of pixels: crisp, and the same every time it is drawn */
  const level = (P, v, c, dash) => P.hline(P.invY(Math.round(P.Y(v)) + 0.5), c, dash);
  function historyPlot(S, g) {
    const H = S.hist, th = g.theme, p = S.p;
    if (!H.length) return;
    // the axis is the tank's calendar: an established tank shows the three days it lived before this run
    const t0h = S.t0h != null ? S.t0h : p.start;
    const last = H[H.length - 1].t, tEnd = Math.max(last, t0h + (p.setup === 'unplug' ? 27 : 12)), span = Math.min(24 * 14, tEnd - t0h);
    const tS = tEnd - span;
    const X = h => h / 24 + 1;
    const series = {
      o2: [['o2', '#3DD6F5', 'dissolved O₂'], ['sat', '#8A96BA', 'what the water can hold']],
      nitrogen: [['tan', '#9ED86A', 'ammonia'], ['no2', '#E07AD8', 'nitrite'], ['no3', '#FF9A5A', 'nitrate']],
      ph: [['ph', '#A98BFF', 'pH']],
      heat: [['T', '#FF9A5A', 'water']]
    }[p.graph];
    if (p.setup === 'unplug' && p.graph === 'nitrogen') { series.pop(); if (p.media === 'mature') series.pop(); }      // nitrate is a hundred times more, and would flatten the finding
    if (S.twin && outOf(S).length && p.graph !== 'ph') series.push([{ o2: 'o2w', nitrogen: 'tanw', heat: 'Tw' }[p.graph], '#C9D3E6', 'twin tank, every plug in']);
    let lo = Infinity, hi = -Infinity;
    const vis = H.filter(h => h.t >= tS);
    vis.forEach(h => series.forEach(([k]) => { lo = Math.min(lo, h[k]); hi = Math.max(hi, h[k]); }));
    if (p.graph === 'heat') { lo = Math.min(lo, p.setT, p.roomT); hi = Math.max(hi, p.setT, p.roomT); }
    if (p.graph === 'o2' || p.graph === 'nitrogen') lo = 0;
    if (p.setup === 'unplug' && p.graph === 'nitrogen') hi = Math.max(hi, 0.5);
    const pad = (hi - lo) * 0.12 || 0.5;
    const items = series.map(([k, col, name]) => ({ c: col, label: name, dash: k === 'sat' ? [5, 4] : k.endsWith('w') ? [2, 3] : null }));
    items.push({ c: 'rgba(22,30,52,1)', edge: 'rgba(120,140,190,.45)', label: 'lamp off', box: true });
    const K = plotKey(g, items);
    const x0 = X(tS), x1 = X(tEnd);
    const P = g.Plot(Object.assign({ xmin: x0, xmax: x1, ymin: lo - (lo === 0 ? 0 : pad), ymax: hi + pad, pad: { t: K.t },
                       xlabel: 'day', ylabel: { o2: 'mg/L', nitrogen: 'mg/L', ph: 'pH', heat: '°C' }[p.graph],
                       yfmt: v => v.toFixed(1) }, dayAxis(x0, x1, false))).frame();
    K.draw(P);
    P.clip(() => {
      // night bands: the lamp off
      for (let d = Math.floor(tS / 24) - 1; d <= Math.ceil(tEnd / 24); d++) {
        const on = d * 24 + 9, off = on + (p.lamp ? p.photo : 0);
        const a = Math.max(X(off), x0), b = Math.min(X(on + 24), x1);
        if (b > a) { g.ctx.fillStyle = 'rgba(10,16,30,.55)'; g.ctx.fillRect(P.X(a), P.y1, P.X(b) - P.X(a), P.y0 - P.y1); }
      }
      if (p.graph === 'o2') { level(P, 2.5, g.alpha(th.crit, .55), [4, 3]); level(P, 1.3, g.alpha(th.crit, .9), [2, 2]); }
      if (p.setup === 'unplug' && p.graph === 'nitrogen') level(P, HARM, g.alpha(th.crit, .7), [4, 3]);
      if (p.graph === 'heat') { level(P, p.setT, g.alpha(th.accent, .6), [4, 3]); level(P, p.roomT, g.alpha(th['text-3'], .7), [2, 3]); }
      if (tS < t0h) P.vline(X(t0h), g.alpha(th['text-2'], .55), [2, 3]);
      series.forEach(([k, col], i) => P.line(vis.map(h => [X(h.t), h[k]]), col, i === 0 ? 2 : 1.5, k === 'sat' ? [5, 4] : k.endsWith('w') ? [2, 3] : null));
    });
    const ctx = g.ctx;
    ctx.save(); ctx.font = '500 10px "IBM Plex Mono",monospace'; ctx.textBaseline = 'bottom';
    if (p.graph === 'o2') {
      ctx.fillStyle = th.crit; ctx.textAlign = 'right';
      ctx.fillText('fish gasp below 2.5', P.x1 - 4, P.Y(2.5) - 3); ctx.fillText('and die below 1.3', P.x1 - 4, P.Y(1.3) - 3);
    }
    if (p.setup === 'unplug' && p.graph === 'nitrogen') { ctx.fillStyle = th.crit; ctx.textAlign = 'left'; ctx.fillText('ammonia harms fish above ' + HARM, P.x0 + 6, P.Y(HARM) - 3); }
    if (p.graph === 'heat') {
      ctx.textAlign = 'right';
      ctx.fillStyle = th.accent; ctx.textAlign = 'left'; ctx.fillText('thermostat ' + p.setT.toFixed(0) + ' °C', P.x0 + 6, P.Y(p.setT) - 8); ctx.textAlign = 'right';
      ctx.fillStyle = th['text-3']; ctx.fillText('room ' + p.roomT.toFixed(0) + ' °C', P.x1 - 4, P.Y(p.roomT) + (p.roomT < p.setT ? 13 : -3));
    }
    if (tS < t0h) {
      const vx = P.X(X(t0h)), room = P.x1 - vx > ctx.measureText('you took over').width + 8;
      ctx.fillStyle = th['text-2']; ctx.textAlign = room ? 'left' : 'right'; ctx.fillText('you took over', vx + (room ? 4 : -4), P.y0 - 4);
    }
    ctx.restore();
  }
  function historyHover(S, xd) {
    const H = S.hist; if (H.length < 2) return null;
    const t = (xd - 1) * 24;
    let b = H[0]; for (const h of H) if (Math.abs(h.t - t) < Math.abs(b.t - t)) b = h;
    return [{ label: 'time', value: clockStr(b.t).text }, { label: 'O₂', value: b.o2.toFixed(2) + ' mg/L', color: '#3DD6F5' },
            { label: 'pH', value: b.ph.toFixed(2) }, { label: 'NH₃/NH₄⁺', value: b.tan.toFixed(2) + ' mg/L' },
            { label: 'NO₂⁻', value: b.no2.toFixed(2) + ' mg/L' }, { label: 'T', value: b.T.toFixed(1) + ' °C' }];
  }
  /* the evidence for "what changed most": each gap from the twin, measured in the smallest step a class kit can show */
  function gapPlot(S, g) {
    const th = g.theme, d = S.gap || { o2: 0, tan: 0, T: 0 }, R = [['less O₂', -d.o2, GAPS.o2, 'mg/L', '#3DD6F5'], ['more ammonia', d.tan, GAPS.tan, 'mg/L', '#9ED86A'], ['colder water', -d.T, GAPS.T, '°C', '#FF9A5A']], top = Math.max(3, ...R.map(q => q[1] / q[2])) * 1.2;
    const P = g.Plot({ xmin: -0.6, xmax: 2.6, ymin: 0, ymax: top, xlabel: '', ylabel: 'how big the change is', xticks: [], yfmt: v => v.toFixed(0), pad: { b: 40 } }).frame(), c = g.ctx;
    P.clip(() => { R.forEach((q, i) => P.bar(i, Math.max(0, q[1] / q[2]), 0.32, 0, g.alpha(q[4], 0.8))); level(P, 1, g.alpha(th['text-2'], .7), [4, 3]); });
    c.save(); c.font = '500 10.5px "IBM Plex Mono",monospace'; c.textAlign = 'center'; c.textBaseline = 'top'; R.forEach((q, i) => { c.fillStyle = th['text-2']; c.fillText(q[0], P.X(i), P.y0 + 6); c.fillStyle = th['text-3']; c.fillText(q[1] > 0.004 ? 'by ' + q[1].toFixed(q[3] === '°C' ? 1 : 2) + ' ' + q[3] : 'no', P.X(i), P.y0 + 20); }); c.fillStyle = th['text-3']; c.textAlign = 'right'; c.textBaseline = 'top'; c.fillText('dashed line: the smallest change a class kit shows', P.x1 - 4, P.y1 + 4); c.restore();
  }
  function landPlot(S, g) {
    const th = g.theme, L2 = S.land, p = S.p;
    const cols = ['#8A93A8', '#7BE08A', '#3FC06A', '#1E8F4A'];
    const done = L2 ? L2.next : 0, tot = LAND_FISH.length * LAND_PLANTS.length;
    const K = plotKey(g, LAND_PLANTS.map((pg, j) => ({ c: cols[j], label: pg + ' g of plants' }))
      .concat([{ c: th.accent, edge: '#FFFFFF', dot: true, label: 'this tank, its lowest tonight' }]), done < tot ? 'computing ' + done + ' / ' + tot : '');
    const P = g.Plot({ xmin: 0, xmax: 80, ymin: 0, ymax: 10, xlabel: 'neon tetras', ylabel: 'lowest O₂ that night, mg/L', pad: { t: K.t },
                       xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
    K.draw(P);
    P.clip(() => {
      g.ctx.fillStyle = 'rgba(251,113,133,.10)'; g.ctx.fillRect(P.x0, P.Y(2.5), P.x1 - P.x0, P.y0 - P.Y(2.5));
      P.hline(2.5, g.alpha(th.crit, .55), [4, 3]); P.hline(1.3, g.alpha(th.crit, .9), [2, 2]);
      if (L2) LAND_PLANTS.forEach((pg, j) => {
        const pts = LAND_FISH.filter(n => L2.res[n + '|' + pg] != null).map(n => [n, L2.res[n + '|' + pg]]);
        P.line(pts, cols[j], 2);
        pts.forEach(q => P.dot(q[0], q[1], 2.4, cols[j]));
      });
      // where this tank sits: its own lowest O₂ over the last night
      if (S.ta > 0) P.dot(p.fish, S.low, 5, th.accent, g.alpha('#FFFFFF', .9));
    });
    const ctx = g.ctx; ctx.save(); ctx.font = '500 10px "IBM Plex Mono",monospace'; ctx.textBaseline = 'bottom';
    ctx.fillStyle = th.crit; ctx.textAlign = 'right';
    ctx.fillText('fish gasp below 2.5', P.x1 - 4, P.Y(2.5) - 3); ctx.fillText('and die below 1.3', P.x1 - 4, P.Y(1.3) - 3);
    ctx.restore();
  }
  function landHover(S, xd) {
    if (!S.land) return null;
    const n = LAND_FISH.reduce((a, b) => Math.abs(b - xd) < Math.abs(a - xd) ? b : a);
    return [{ label: 'fish', value: String(n) }].concat(LAND_PLANTS.map(pg => ({ label: pg + ' g plants', value: S.land.res[n + '|' + pg] != null ? S.land.res[n + '|' + pg].toFixed(2) + ' mg/L' : '…' })));
  }

  const HARM = 0.25;                                      // mg/L of ammonia: the first mark on a class test kit, and the first to worry about
  /* ---------------- readouts and the equation ---------------- */
  function tankReadouts(S) {
    const y = S.tank.y, f = S.tank.flux, p = S.p, sat = o2sat(y[TW]), c = clockStr(S.hours);
    const o2f = y[O2] < 2.5 ? 'crit' : y[O2] < 4 ? 'warn' : 'accent';
    const nh = y[TAN] * MW_NH3 / MW_N, faF = nh > 1 ? 'crit' : nh > HARM ? 'warn' : 'ok', tw = S.twin && outOf(S).length ? S.twin.y : null;
    const n2 = y[NO2] * 46.006 / MW_N, n3 = y[NO3] * 62.004 / MW_N, tan = y[TAN] * MW_NH3 / MW_N;
    const H = S.hist, day = H.filter(h => h.t > S.hours - 24);
    const dg = day.length > 1 && day[0].plants > 1e-9 ? (day[day.length - 1].plants - day[0].plants) / day[0].plants * 100 * 24 / Math.max(1e-6, day[day.length - 1].t - day[0].t) : 0;
    return [
      { label: 'Dissolved O₂', value: y[O2].toFixed(2), unit: 'mg/L', flag: o2f, hint: tw ? 'twin tank, every plug in: ' + tw[O2].toFixed(2) : (100 * y[O2] / sat).toFixed(0) + ' % of the ' + sat.toFixed(2) + ' mg/L the water can hold' },
      { label: 'O₂ made − O₂ used', value: (f.o2make - f.o2use).toFixed(1), unit: 'mg/h', hint: (f.exO2 < 0 ? 'the air takes ' : 'the air adds ') + Math.abs(f.exO2).toFixed(1) + ' mg/h' },
            { label: 'Ammonia', value: tan.toFixed(2), unit: 'mg/L', flag: faF, hint: (faF === 'ok' ? 'safe for the fish' : faF === 'warn' ? 'starting to harm the fish' : 'poisonous') + (tw ? ' · twin tank ' + (tw[TAN] * MW_NH3 / MW_N).toFixed(2) : '') },
      ...(p.graph !== 'nitrogen' ? [] : [{ label: 'Nitrite', value: n2.toFixed(2), unit: 'mg/L', flag: n2 > 5 ? 'crit' : n2 > 0.5 ? 'warn' : 'ok' },
      { label: 'Nitrate', value: n3.toFixed(1), unit: 'mg/L', flag: n3 > 80 ? 'warn' : '' }]), ...(p.graph !== 'ph' ? [] : [{ label: 'pH', value: f.pH.toFixed(2), hint: f.co2.toFixed(2) + ' mg/L of dissolved CO₂' }]),
      { label: 'Water temperature', value: y[TW].toFixed(1), unit: '°C', hint: tw ? 'twin tank ' + tw[TW].toFixed(1) : p.heater ? (S.tank.heatOn ? 'heater on' : 'heater resting') : 'no heater' },
      { label: 'Fish alive', value: Math.round(f.alive) + ' / ' + p.fish, flag: f.alive < p.fish - 0.5 ? 'crit' : p.fish > 0 && (y[O2] < 2.5 || nh > HARM) ? 'warn' : 'ok', hint: p.fish < 1 ? 'no fish in this tank' : y[O2] < 2.5 ? 'gasping at the surface' : nh > HARM ? 'the ammonia is harming them' : fishStress(S) > 0.3 ? 'stressed: colours fading' : 'comfortable' },
      { label: 'Plants, dried and weighed', value: (y[PC] / PLANT.cfrac / 1000).toFixed(1), unit: 'g', hint: p.plants > 0 ? (dg >= 0 ? '+' : '') + dg.toFixed(1) + ' % a day' : 'none planted' },
      { label: 'Clock', value: c.text, hint: f.lampW > 0 ? 'lamp on' : 'lamp off' }
    ];
  }
  function o2Equation(S) {
    const f = S.tank.flux, y = S.tank.y, V = S.tank.cfg.vol, sat = o2sat(y[TW]);
    const made = f.o2make, used = f.o2use, air = f.exO2, rate = (made - used + air) / V;
    return E.v('dO₂/dt') + ' ' + E.op('=') + ' ' +
      E.frac(E.n(made, 'mg/h') + ' ' + E.op('−') + ' ' + E.n(used, 'mg/h'), E.n(V, 'L')) + ' ' + E.op('+') + ' ' +
      E.v('k') + '(' + E.n(sat, 'mg/L') + ' ' + E.op('−') + ' ' + E.n(y[O2], 'mg/L') + ') ' + E.op('=') + ' ' + E.n(rate, 'mg/L per h') +
      '<br><span style="font-size:12px;color:var(--text-3)">made by plants ' + f.Pg.toFixed(1) + ' + algae ' + f.Ag.toFixed(1) +
      ' + nitrate reduction ' + (f.o2make - f.Pg - f.Ag).toFixed(1) + ' · used by fish ' + f.Rf.toFixed(1) + ', plants ' + f.Rp.toFixed(1) +
      ', algae ' + f.Ra.toFixed(1) + ', bacteria ' + (1.5 * MW_O2 / MW_N * f.r1 + 0.5 * MW_O2 / MW_N * f.r2).toFixed(1) +
      ', decay ' + (f.decC * MW_O2 / MW_C).toFixed(1) + ' mg/h</span>';
  }





  /* =====================================================================
     SET-UP · NO FISH IN CHARGE (A1.4 emergent properties)
     ===================================================================== */
  const NOISES = [0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0];
  function orderKey(p) { return [p.align, p.cohere, p.sepCm, p.leader, p.fish].join('|'); }
  /* one blind run: the same rules from a scattered start; mean order over its last 16 s */
  const ORDER_SEEDS = [777, 1777, 2777, 3777];
  function orderRun(p, noise, seed, stems) { const g = orderSlices(p, noise, seed, stems); let q = g.next(); while (!q.done) q = g.next(); return q.value; }
  function* orderSlices(p, noise, seed, stems) {
    const T = { p: Object.assign({}, p, { setup: 'shoal', noise, removeTag: false, predator: false }),
                tank: { y: [8], flux: { lampW: 20 } }, stems: stems || [], pred: null, seed, lostL: 0 };
    T.fish = makeFish(T, Math.max(2, p.fish));
    let acc = 0, n = 0;
    for (let k = 0; k < 520; k++) { shoalStep(T, 0.05); if (k >= 200 && k % 4 === 0) { acc += shoalOrder(T).phi; n++; } if (k % 12 === 11) yield; }
    return acc / n;
  }
  /* the same rules run blind in the background at every noise level, one start after another —
     the curve appears after the first pass and settles as each further start is averaged in */
  function orderStep(S, budget) {
    const p = S.p, key = orderKey(p);
    if (!S.ord || S.ord.key !== key) { S.ord = { key, res: {}, sum: {}, next: 0 }; dropJob(S, 'order'); }
    const O = S.ord, jobs = NOISES.length * ORDER_SEEDS.length;
    slice(S, 'order', budget, () => O.next < jobs ? orderJob(p, O, S.stems) : null);
  }
  function* orderJob(p, O, stems) {
    const i = O.next % NOISES.length, s2 = Math.floor(O.next / NOISES.length), nz = NOISES[i], v = yield* orderSlices(Object.assign({}, p), nz, ORDER_SEEDS[s2], stems);
    O.sum[nz] = (O.sum[nz] || 0) + v; O.res[nz] = O.sum[nz] / (s2 + 1); O.next++;
  }
  function orderPlot(S, g) {
    const th = g.theme, O = S.ord, jobs = NOISES.length * ORDER_SEEDS.length;
    const K = plotKey(g, [{ c: th.accent, label: S.p.leader ? 'many runs, rule: follow the tagged fish' : 'many runs, rules: align · cohere · keep apart' },
                          { c: '#FFD36B', edge: '#FFFFFF', dot: true, label: 'this shoal, now' }],
                      O && O.next < jobs ? 'averaging ' + Math.min(ORDER_SEEDS.length, Math.floor(O.next / NOISES.length) + 1) + ' / ' + ORDER_SEEDS.length + ' starts' : 'mean of ' + ORDER_SEEDS.length + ' starts');
    const P = g.Plot({ xmin: 0, xmax: 4, ymin: 0, ymax: 1.06, yticks: [0, 0.25, 0.5, 0.75, 1], xlabel: 'random turning', ylabel: 'order', pad: { t: K.t },
                       xfmt: v => v.toFixed(1), yfmt: v => v.toFixed(1) }).frame();
    K.draw(P);
    P.clip(() => {
      if (O) {
        const pts = NOISES.filter(n => O.res[n] != null).map(n => [n, O.res[n]]);
        P.area(pts, 0, g.alpha(th.accent, 0.12)); P.line(pts, th.accent, 2);
        pts.forEach(q => P.dot(q[0], q[1], 2.6, th.accent));
      }
      P.dot(S.p.noise, (S.order || { phi: 0 }).phi, 5, '#FFD36B', g.alpha('#FFFFFF', .9));
    });
  }
  function orderHistPlot(S, g) {
    const th = g.theme, H = S.oHist || [];
    const tEnd = S.ta, span = 60;
    const K = plotKey(g, [{ c: th.accent, label: 'order of the school' }, { c: '#7BE08A', label: 'share in the largest group', dash: [4, 3], w: 2 }]);
    const P = g.Plot({ xmin: -span, xmax: 0, ymin: 0, ymax: 1, xlabel: 'seconds ago', ylabel: 'order', pad: { t: K.t },
                       xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(1) }).frame();
    K.draw(P);
    P.clip(() => {
      P.line(H.filter(h => h.t > tEnd - span).map(h => [h.t - tEnd, h.phi]), th.accent, 2);
      P.line(H.filter(h => h.t > tEnd - span).map(h => [h.t - tEnd, h.group]), '#7BE08A', 1.5, [4, 3]);
    });
  }

  /* =====================================================================
     SET-UP · DRAW THE BOUNDARY (A2.1 drawing a boundary, A2.5 choosing one for a purpose)
     ===================================================================== */
  const BOUNDS = ['fish', 'filter', 'water', 'tank', 'room'];
  const BOUND_NAME = { fish: 'one fish', plants: 'the plants', filter: 'the filter', water: 'the water', tank: 'the tank and the air over it', room: 'the room' };
  const J_PER_MG_O2 = 14.1;                          // J released per mg O₂ respired (oxycalorific value)
  /* every flow across the chosen boundary, from the fluxes the model is computing now */
  function ledger(S) {
    const f = S.tank.flux, y = S.tank.y, p = S.p, n = Math.max(1, f.alive), V = S.tank.cfg.vol;
    const co2 = c => c / MW_C * MW_CO2;                // mg C → mg CO₂
    const pumpW = p.pump ? 2.5 : 0, filtW = p.filter ? 4 : 0;
    const plantLight = f.lightW * (1 - Math.exp(-0.05 * Math.max(0, y[PC]) / 400));
    const rows = [];
    const add = (q, unit, inn, out, note) => rows.push({ q, unit, inn: Math.max(0, inn), out: Math.max(0, out), note });
    switch (p.bound) {
      case 'fish':
        add('O₂', 'mg/h', f.Rf / n, 0, 'breathed in through the gills');
        add('CO₂', 'mg/h', 0, co2(f.resF) / n, 'breathed out');
        add('food', 'mg/h', f.ingC / FOOD.c / n, 0, 'flakes eaten');
        add('ammonia', 'mg/h', 0, f.exN / n * MW_NH3 / MW_N, 'given off through the gills');
        add('faeces', 'mg/h', 0, f.egC / FOOD.c / n, 'the part of the food not absorbed');
        add('heat', 'mW', 0, f.Rf / n * J_PER_MG_O2 / 3.6, 'from its own metabolism');
        break;
      case 'plants':
        add('light', 'W', plantLight, 0, 'absorbed by the leaves');
        add('CO₂', 'mg/h', co2(f.fixP), co2(f.resP), 'taken in to build sugar · given out by respiration');
        add('O₂', 'mg/h', f.Rp, f.Pg, 'used by respiration · made by photosynthesis');
        add('nitrogen', 'mg/h', f.upN * (f.fixP / Math.max(1e-9, f.fixP + f.fixA)), 0, 'ammonium and nitrate, for protein');
        add('dead leaves', 'mg/h', 0, f.turnP / PLANT.cfrac, 'shed to the gravel');
        add('heat', 'W', 0, Math.max(0, plantLight - f.storeW * f.Pg / Math.max(1e-9, f.Pg + f.Ag)), 'the light not stored as sugar');
        break;
      case 'filter':
        add('water', 'L/h', p.filter ? 200 : 0, p.filter ? 200 : 0, 'pumped through the media');
        add('ammonia', 'mg/h', p.filter ? f.r1 * MW_NH3 / MW_N : 0, 0, 'arrives in the water');
        add('nitrate', 'mg/h', 0, p.filter ? f.r2 * 62.004 / MW_N : 0, 'leaves in the water: the same nitrogen, now joined to oxygen, so it weighs more');
        add('O₂', 'mg/h', 1.5 * MW_O2 / MW_N * f.r1 + 0.5 * MW_O2 / MW_N * f.r2, 0, 'used by the bacteria');
        add('electricity', 'W', filtW, 0, 'the motor');
        add('heat', 'W', 0, filtW, 'all of it, in the end');
        break;
      case 'water':
        add('light', 'W', f.lightW, 0, 'from the lamp and the room');
        add('heat', 'W', f.heat, f.lossW + f.evapW, 'heater in · through the glass and by evaporation out');
        add('food', 'mg/h', f.foodC / FOOD.c, 0, 'flakes dropped in');
        add('O₂', 'mg/h', f.exO2, -f.exO2, 'across the surface — the sign flips with the day');
        add('CO₂', 'mg/h', co2(f.exC), -co2(f.exC), 'across the surface');
        add('water', 'g/h', 0, f.evap * 1000, 'evaporation');
        add('nitrogen', 'mg/h', 0, S.tank.cfg.change / 100 / 168 * (y[TAN] + y[NO2] + y[NO3]) * V, 'thrown away in water changes');
        break;
      case 'tank':
        add('electricity', 'W', f.lampW + (p.heater && S.tank.heatOn ? HEATER_W : 0) + pumpW + filtW, 0, 'lamp, heater, pump, filter');
        add('heat', 'W', 0, f.lossW + f.evapW + (f.lampW - f.lightW) + pumpW + filtW, 'every watt in leaves as heat');
        add('food', 'mg/h', f.foodC / FOOD.c, 0, 'flakes');
        add('water vapour', 'g/h', 0, f.evap * 1000, 'into the room');
        add('O₂', 'mg/h', f.exO2, -f.exO2, 'with the room air');
        add('CO₂', 'mg/h', co2(f.exC), -co2(f.exC), 'with the room air');
        break;
      case 'room':
        add('electricity', 'W', S.wAvg, 0, 'at the plug, averaged while the heater clicks on and off');
        add('food', 'mg/h', f.foodC / FOOD.c, 0, 'carried in');
        add('heat', 'W', 0, ROOM_UA * S.roomUp, 'through the walls: the room is ' + S.roomUp.toFixed(1) + ' °C warmer than it would be without the tank');
        break;
    }
    return rows;
  }
  /* the room: a watt from the plug warms it until its walls leak a watt; about three hours behind (50 W for each °C) */
  const ROOM_UA = 50, ROOM_LAG = 2.8;
  function wattsIn(S) { const f = S.tank.flux, p = S.p; return (f.lampW || 0) + (p.heater && S.tank.heatOn ? HEATER_W : 0) + (p.pump ? 2.5 : 0) + (p.filter ? 4 : 0); }
  /* does the chosen boundary answer the question? */
  const FIT = {
    dawn: { good: ['tank', 'water'], partial: ['fish', 'plants', 'room'],
            say: { good: 'It contains the plants that use O₂ all night, the fish, and the surface where air comes in — the whole story.',
                   partial: 'You can see part of it, but not the other O₂ users or the surface that refills the water.',
                   no: 'Nothing that makes or uses O₂ crosses this boundary.' } },
    ammonia: { good: ['filter'], partial: ['fish'],
               say: { good: 'Ammonia goes in, nitrate comes out: the change happens inside this boundary.',
                      partial: 'You can see ammonia leave, but not what becomes of it.',
                      no: 'The ammonia is made and changed inside this line, so it cannot show you where it goes.' } },
    level: { good: ['tank', 'water'], partial: ['room'],
             say: { good: 'Water crosses the surface as vapour — the level falls by the grams per hour shown.',
                    partial: 'The vapour stays inside a boundary this big.',
                    no: 'No water crosses this boundary.' } },
    food: { good: ['fish'], partial: ['water', 'tank'],
            say: { good: 'Exactly one fish: what it eats, breathes, excretes and gives off as heat.',
                   partial: 'Every fish is inside, together with everything else — one fish is lost in the total.',
                   no: 'This boundary does not contain a fish.' } },
    warm: { good: ['room'], partial: ['water', 'tank'],
            say: { good: 'Electricity comes in at the plug and ends as heat in the room. The more it warms, the faster heat leaks out.',
                   partial: 'You see heat leave, but the room that it warms is outside this line.',
                   no: 'This boundary misses where the electricity goes.' } }
  };
  function fitOf(p) {
    const F = FIT[p.question];
    return F.good.includes(p.bound) ? 'good' : F.partial.includes(p.bound) ? 'partial' : 'no';
  }
  function ledgerPlot(S, g) {
    const th = g.theme, rows = ledger(S);
    const K = plotKey(g, [{ c: 'rgba(255,179,92,.85)', box: true, label: 'out across the boundary' }, { c: 'rgba(123,224,138,.85)', box: true, label: 'in across it' }],
                      'each row on its own scale');
    const P = g.Plot({ xmin: -1, xmax: 1, ymin: 0, ymax: rows.length, xlabel: '← out    in →', ylabel: '',
                       xticks: [-1, 0, 1], yticks: [], xfmt: v => v === 0 ? '0' : '', pad: { l: 92, t: K.t } }).frame();
    K.draw(P);
    const ctx = g.ctx;
    rows.forEach((r, i) => {
      const m = Math.max(r.inn, r.out, 1e-9), yy = rows.length - i - 0.5;
      ctx.save();
      ctx.fillStyle = 'rgba(123,224,138,.8)'; ctx.fillRect(P.X(0), P.Y(yy + 0.3), P.X(r.inn / m) - P.X(0), P.Y(yy - 0.3) - P.Y(yy + 0.3));
      ctx.fillStyle = 'rgba(255,179,92,.8)'; ctx.fillRect(P.X(-r.out / m), P.Y(yy + 0.3), P.X(0) - P.X(-r.out / m), P.Y(yy - 0.3) - P.Y(yy + 0.3));
      ctx.font = '500 9.5px "IBM Plex Mono",monospace'; ctx.fillStyle = th['text-2']; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(r.q + ' ' + r.unit, P.x0 - 6, P.Y(yy));
      ctx.restore();
    });
  }

  /* =====================================================================
     SET-UP · FOLLOW AN ATOM AND A JOULE (A2.3 inputs and outputs, A2.4 tracing matter and energy)
     A tracer is a real sample of where carbon or energy goes: from its pool it leaves at the
     rate the model is computing now, to a destination in proportion to each outgoing flow.
     ===================================================================== */
  const CP = ['food', 'fish', 'water', 'plant', 'algae', 'det', 'air', 'out'];
  const CP_NAME = { food: 'flake of food', fish: 'fish body', water: 'dissolved CO₂', plant: 'plant tissue', algae: 'algae',
                    det: 'debris on gravel', air: 'left to the air', out: 'left in a water change' };
  const CP_COL = { food: '#E0B070', fish: '#3AF0E0', water: '#9FCBFF', plant: '#7BE08A', algae: '#B6D94A', det: '#B08A5A', air: '#DDEBFF', out: '#8A93A8' };
  const EP = ['light', 'chem', 'cdet', 'heat', 'room'];
  const EP_NAME = { light: 'light in the water', chem: 'sugar in a plant', cdet: 'in dead leaves', heat: 'warmth in the water', room: 'left as heat' };
  const EP_COL = { light: '#FFE08A', chem: '#7BE08A', cdet: '#B08A5A', heat: '#FF8A5A', room: '#8A93A8' };
  function rates(S, kind, pool) {
    const f = S.tank.flux, y = S.tank.y, V = S.tank.cfg.vol;
    const per = (flow, store) => store > 1e-9 ? Math.max(0, flow) / store : 0;
    if (kind === 'carbon') {
      switch (pool) {
        case 'food': {
          const tot = f.ingC + f.uneatenC, pFish = tot > 0 ? ASSIM * f.ingC / tot : 0;
          return [['fish', 20 * pFish], ['det', 20 * (1 - pFish)]];                     // flakes go within minutes
        }
        case 'fish': return [['water', per(f.resF, y[FC])], ['det', per(f.dieC, y[FC])]];
        case 'water': { const m = y[DIC] * V;
          return [['plant', per(f.fixP, m)], ['algae', per(f.fixA, m)], ['air', per(-f.exC, m)], ['out', S.tank.cfg.change / 100 / 168]]; }
        case 'plant': return [['water', per(f.resP, y[PC])], ['det', per(f.turnP, y[PC])]];
        case 'algae': return [['water', per(f.resA, y[AC])], ['det', per(f.lossA, y[AC])]];
        case 'det': return [['water', per(f.decC, y[DC])]];
        default: return [];
      }
    }
    const lightPlant = f.lightW * (1 - Math.exp(-0.05 * Math.max(0, y[PC]) / 400));
    const storeFrac = lightPlant > 1e-9 ? clamp(f.storeW * f.Pg / Math.max(1e-9, f.Pg + f.Ag) / lightPlant, 0, 1) : 0;
    const Q = Math.max(0.5, y[TW] - S.p.roomT) * S.tank.cfg.vol * CP_W;               // J above room temperature
    const eStore = y[PC] / MW_C / 1000 * 478e3;                                        // J held as plant sugar
    switch (pool) {
      case 'light': { const a = f.lightW > 1e-9 ? lightPlant / f.lightW : 0;
        return [['chem', 3600 * a * storeFrac], ['heat', 3600 * (1 - a * storeFrac)]]; }      // absorbed within a second
      case 'chem': return [['heat', per(f.resP, y[PC])], ['cdet', per(f.turnP, y[PC])]];
      case 'cdet': return [['heat', per(f.decC, y[DC])]];
      case 'heat': return [['room', per((f.lossW + f.evapW) * 3600, Q)]];
      default: return [];
    }
    void eStore;
  }
  /* where a tracer sits in the scene while it is in a pool */
  function spot(S, kind, pool, tr) {
    const zw = surfaceZ(S), r = () => rnd(S);
    if (kind === 'carbon') {
      switch (pool) {
        case 'food': return [(S.drop ? S.drop.x : 0) - 0.03 + r() * 0.06, -0.09 + r() * 0.05, zw - 0.005];
        case 'fish': { const k = S.fish.length ? Math.floor(r() * S.fish.length) : -1; tr.fish = k >= 0 ? S.fish[k].id : -1; return S.fish.length ? S.fish[k].p.slice() : [0, 0, 0.18]; }
        case 'plant': { const st = S.stems.length ? S.stems[Math.floor(r() * S.stems.length)] : [-0.16, 0.08, 0.2];
          return [st[0] + (r() - 0.5) * 0.02, st[1] + (r() - 0.5) * 0.02, gravelZ(st[0], st[1]) + 0.03 + r() * 0.16]; }
        case 'det': { const x = X0 + 0.03 + r() * 0.54, yy = Y0 + 0.03 + r() * 0.24; return [x, yy, gravelZ(x, yy) + 0.003]; }
        case 'air': return [-0.2 + r() * 0.4, -0.1 + r() * 0.2, ZT + 0.08];
        case 'out': return [X1 + 0.15, 0.09, 0.05 + r() * 0.03];
        default: return [X0 + 0.04 + r() * 0.52, Y0 + 0.03 + r() * 0.24, 0.07 + r() * (zw - 0.09)];
      }
    }
    switch (pool) {
      case 'light': return [-0.2 + r() * 0.4, -0.02 + r() * 0.04, ZT];
      case 'chem': case 'cdet': return spot(S, 'carbon', pool === 'chem' ? 'plant' : 'det', tr);
      case 'room': { const side = r() < 0.5 ? -1 : 1; return [side * (X1 + 0.10), (r() - 0.5) * 0.2, 0.05 + r() * 0.25]; }
      default: return [X0 + 0.04 + r() * 0.52, Y0 + 0.03 + r() * 0.24, 0.07 + r() * (zw - 0.09)];
    }
  }
  function initTracers(S) {
    const kind = S.p.tracer;
    S.tr = [];
    for (let i = 0; i < S.p.tracers; i++) {
      const t = { pool: kind === 'carbon' ? 'food' : 'light', since: S.hours, fish: -1, anim: 1, stays: [], hops: 0 };
      t.at = spot(S, kind, t.pool, t); t.from = t.at.slice(); t.to = t.at.slice();
      S.tr.push(t);
    }
    S.trKind = kind; S.trHist = []; S.trNext = S.hours;
    S.trDone = {};                                     // completed stays per pool: [total hours, count]
  }
  function traceStep(S, hrs) {
    if (!S.tr || S.trKind !== S.p.tracer) initTracers(S);
    const kind = S.trKind;
    for (const t of S.tr) {
      const R = rates(S, kind, t.pool), tot = R.reduce((a, q) => a + q[1], 0);
      if (tot > 0 && rnd(S) < 1 - Math.exp(-tot * hrs)) {
        let u = rnd(S) * tot, dest = R[0][0];
        for (const [d, v] of R) { if (u < v) { dest = d; break; } u -= v; }
        const stay = S.hours - t.since, D = S.trDone[t.pool] || (S.trDone[t.pool] = [0, 0]);
        D[0] += stay; D[1]++;
        t.stays.push({ pool: t.pool, h: stay });
        t.pool = dest; t.since = S.hours; t.hops++;
        t.from = t.at.slice(); t.to = spot(S, kind, dest, t); t.anim = 0;
      }
    }
    while (S.trNext <= S.hours) {
      const c = {}; (kind === 'carbon' ? CP : EP).forEach(k => { c[k] = 0; });
      S.tr.forEach(t => { c[t.pool]++; });
      S.trHist.push({ t: S.hours, c }); S.trNext += HIST_DT;
      if (S.trHist.length > 2400) S.trHist.shift();
    }
  }
  /* animation between pools runs in real time, and a tracer in a fish rides with it */
  function traceAnimate(S, dt) {
    if (!S.tr) return;
    for (const t of S.tr) {
      if (t.anim < 1) { t.anim = Math.min(1, t.anim + dt / 0.9); }
      const e = t.anim < 1 ? t.anim * t.anim * (3 - 2 * t.anim) : 1;
      if (t.pool === 'fish' && t.fish >= 0) { const fs = S.fish.find(f => f.id === t.fish); if (fs) t.to = fs.p.slice(); }
      if (t.pool === 'water' || t.pool === 'heat') t.to[2] += Math.sin(S.ta * 0.7 + t.hops) * 0.0004;
      t.at = [0, 1, 2].map(k => t.from[k] + (t.to[k] - t.from[k]) * e);
      if (t.pool === 'fish' || t.anim < 1) { (t.trail = t.trail || []).push(t.at.slice()); if (t.trail.length > 26) t.trail.shift(); } else if (t.trail && t.trail.length) t.trail.shift();
    }
  }
  function tracePlot(S, g) {
    const th = g.theme, H = S.trHist || [], kind = S.trKind || S.p.tracer, pools = kind === 'carbon' ? CP : EP;
    const cols = kind === 'carbon' ? CP_COL : EP_COL, n = Math.max(1, (S.tr || []).length);
    if (H.length < 2) { g.Plot({ xmin: 0, xmax: 20, ymin: 0, ymax: n, xlabel: 'days since tagging', ylabel: 'tracers' }).frame().tag(10, n / 2, 'fills in as the tracers move', th['text-3'], 'center'); return; }
    const t0 = H[0].t, t1 = H[H.length - 1].t, span = Math.max(1, t1 - t0);
    const names = kind === 'carbon' ? CP_NAME : EP_NAME;
    const K = plotKey(g, pools.map(k => ({ c: g.alpha(cols[k], 0.85), box: true, label: names[k] })));
    const P = g.Plot(Object.assign({ xmin: 0, xmax: span / 24, ymin: 0, ymax: n, xlabel: 'days since tagging', ylabel: 'tracers', pad: { t: K.t },
                       yfmt: v => v.toFixed(0) }, dayAxis(0, span / 24, true))).frame();
    K.draw(P);
    P.clip(() => {
      const ctx = g.ctx;
      let base = H.map(() => 0);
      pools.forEach(k => {
        const top = H.map((h, i) => base[i] + h.c[k]);
        ctx.fillStyle = g.alpha(cols[k], 0.75);
        ctx.beginPath();
        H.forEach((h, i) => { const X = P.X((h.t - t0) / 24), Y = P.Y(top[i]); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); });
        for (let i = H.length - 1; i >= 0; i--) ctx.lineTo(P.X((H[i].t - t0) / 24), P.Y(base[i]));
        ctx.closePath(); ctx.fill();
        base = top;
      });
    });
  }
  /* residence times: measured from the tracers, against the model's store ÷ flow */
  function residencePlot(S, g) {
    const th = g.theme, kind = S.trKind || S.p.tracer, pools = (kind === 'carbon' ? CP : EP).filter(k => !['air', 'out', 'room'].includes(k));
    const K = plotKey(g, [{ c: 'rgba(160,190,230,.85)', box: true, label: 'measured: mean stay of the tracers' }, { c: '#FFFFFF', edge: '#05080F', dot: true, label: 'worked out by the model' }]);
    const P = g.Plot({ xmin: -0.5, xmax: pools.length - 0.5, ymin: -3, ymax: 4, xlabel: '', ylabel: 'hours: each step is 10 times more',
                       xticks: [], yticks: [-3, -2, -1, 0, 1, 2, 3, 4], yfmt: v => '10' + L.sup(v), pad: { b: 42, t: K.t } }).frame();
    K.draw(P);
    const ctx = g.ctx, cols = kind === 'carbon' ? CP_COL : EP_COL, names = kind === 'carbon' ? CP_NAME : EP_NAME;
    pools.forEach((k, i) => {
      const R = rates(S, kind, k), tot = R.reduce((a, q) => a + q[1], 0), tau = tot > 0 ? 1 / tot : null;
      const D = (S.trDone || {})[k], meas = D && D[1] ? D[0] / D[1] : null;
      P.clip(() => {
        if (meas) { ctx.fillStyle = g.alpha(cols[k], 0.8); const yv = Math.log10(Math.max(1e-3, meas)); ctx.fillRect(P.X(i - 0.3), P.Y(yv), P.X(i + 0.3) - P.X(i - 0.3), P.Y(-3) - P.Y(yv)); }
        if (tau) P.dot(i, Math.log10(Math.max(1e-3, tau)), 4, '#FFFFFF', g.alpha('#05080F', .8));
      });
      ctx.save(); ctx.font = '500 9px "IBM Plex Mono",monospace'; ctx.fillStyle = th['text-2']; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(names[k].split(' ')[0], P.X(i), P.y0 + 6);
      if (D && D[1]) { ctx.fillStyle = th['text-3']; ctx.fillText('n=' + D[1], P.X(i), P.y0 + 18); }
      ctx.restore();
    });
  }

  /* =====================================================================
     SET-UP · OPEN, CLOSED, SEALED (A2.2)
     Two sealed glass spheres — 1.7 L of water and 0.3 L of air, algae on a twig, a few
     shrimp — one on a sunny windowsill, one in a shut cupboard. Nothing but light and
     heat can cross the glass. The open tank runs beside them for comparison.
     ===================================================================== */
  const SPH_R = 0.0782;                          // m: a 2.0 L sphere
  const SPH_AIR_H = 0.0385;                      // m: the cap that holds 0.3 L of air
  const GLOBES = [-0.205, 0.0, 0.205], GZ = SPH_R + 0.016;
  const SPH = { open: [GLOBES[0], 0, GZ], win: [GLOBES[1], 0, GZ], dark: [GLOBES[2], 0, GZ] };
  function sphereAgents(S) {
    S.shr = { open: [], win: [], dark: [] };
    for (const k of ['open', 'win', 'dark']) for (let i = 0; i < S.p.shrimp; i++) {
      const c = SPH[k], a = rnd(S) * TAU;
      S.shr[k].push({ p: [c[0] + Math.cos(a) * 0.03, c[1] + Math.sin(a) * 0.03, c[2] - 0.02 + rnd(S) * 0.03],
                      v: [Math.cos(a) * 0.01, Math.sin(a) * 0.01, 0], ph: rnd(S) * TAU, dead: false });
    }
  }
  function shrimpStep(S, dt) {
    if (!S.shr) return;
    for (const k of ['open', 'win', 'dark']) {
      const v = k === 'open' ? S.openJar : k === 'win' ? S.sphere : S.dark, alive = Math.round(v.y[NF]), c = SPH[k];
      const L2 = S.shr[k];
      let n = L2.filter(a => !a.dead).length;
      for (const a of L2) if (n > alive && !a.dead) { a.dead = true; n--; }
      const zTop = c[2] + SPH_R - SPH_AIR_H - 0.006;
      L2.forEach((a, i) => {
        // the dead sink and come to rest on the pebbles at the front, where they can be seen and counted
        if (a.dead) { const k = Math.min(1, dt * 1.2), n2 = L2.length, to = [c[0] + (n2 > 1 ? (i / (n2 - 1) - 0.5) * 0.062 : 0), c[1] - 0.040 + 0.006 * (i % 2), c[2] - SPH_R + 0.044]; a.p = a.p.map((v, j) => v + (to[j] - v) * k); return; }
        a.v[0] += gauss(S) * 0.03 * dt; a.v[1] += gauss(S) * 0.03 * dt; a.v[2] += gauss(S) * 0.02 * dt;
        const sp = Math.hypot(a.v[0], a.v[1], a.v[2]) || 1e-6, want = 0.012;
        a.v = a.v.map(u => u * (1 + (want / sp - 1) * Math.min(1, dt * 2)));
        a.p = a.p.map((u, i) => u + a.v[i] * dt);
        const d = [a.p[0] - c[0], a.p[1] - c[1], a.p[2] - c[2]], r = Math.hypot(d[0], d[1], d[2]);
        if (r > SPH_R - 0.014) { a.p = [0, 1, 2].map(i => c[i] + d[i] / r * (SPH_R - 0.014)); a.v = a.v.map((u, i) => u - 2 * d[i] / r * (u * d[i] / r)); }
        if (a.p[2] > zTop) { a.p[2] = zTop; a.v[2] = -Math.abs(a.v[2]); }
        if (a.p[2] < c[2] - SPH_R + 0.024) { a.p[2] = c[2] - SPH_R + 0.024; a.v[2] = Math.abs(a.v[2]); }
        a.ph += dt * 6;
      });
    }
  }
  function sealedPlot(S, g) {
    const th = g.theme, H = S.sHist;
    if (!H || H.length < 2) { g.Plot({ xmin: 0, xmax: 60, ymin: -1, ymax: 1, xlabel: 'days sealed' }).frame().tag(30, 0.1, 'fills in as the days pass', th['text-3'], 'center'); return; }
    const t0 = H[0].t, t1 = H[H.length - 1].t;
    const rel = (h, k, b) => (h[k] - b) / b * 100;
    let lo = -0.5, hi = 0.5;
    H.forEach(h => { const r = rel(h, 'open', H[0].open); lo = Math.min(lo, r); hi = Math.max(hi, r); });
    const K = plotKey(g, [{ c: '#9FCBFF', label: 'open globe' }, { c: '#FFE08A', label: 'sealed, on the window', w: 3 }, { c: '#8A93A8', label: 'sealed, in the cupboard', dash: [5, 4], w: 2 }]);
    const xs = Math.max(1, (t1 - t0) / 24);
    const P = g.Plot(Object.assign({ xmin: 0, xmax: xs, ymin: lo * 1.15, ymax: hi * 1.15, xlabel: 'days sealed', ylabel: 'carbon inside, % change', pad: { t: K.t },
                       yfmt: v => v.toFixed(1) }, dayAxis(0, xs, true))).frame();
    K.draw(P);
    P.clip(() => {
      P.line(H.map(h => [(h.t - t0) / 24, rel(h, 'open', H[0].open)]), '#9FCBFF', 2);
      P.line(H.map(h => [(h.t - t0) / 24, rel(h, 'win', H[0].win)]), '#FFE08A', 2.5);
      P.line(H.map(h => [(h.t - t0) / 24, rel(h, 'dark', H[0].dark)]), '#8A93A8', 1.5, [5, 4]);
    });
  }
  function sphereO2Plot(S, g) {
    const th = g.theme, H = S.sHist;
    if (!H || H.length < 2) { g.Plot({ xmin: 0, xmax: 60, ymin: 0, ymax: 10, xlabel: 'days sealed', ylabel: 'O₂, mg/L' }).frame().tag(30, 5, 'fills in as the days pass', th['text-3'], 'center'); return; }
    const t0 = H[0].t, t1 = H[H.length - 1].t;
    const K = plotKey(g, [{ c: '#FFE08A', label: 'sphere on the window' }, { c: '#8A93A8', label: 'sphere in the cupboard', dash: [5, 4] }]);
    const xs = Math.max(1, (t1 - t0) / 24);
    const P = g.Plot(Object.assign({ xmin: 0, xmax: xs, ymin: 0, ymax: 12, xlabel: 'days sealed', ylabel: 'O₂, mg/L', pad: { t: K.t },
                       yfmt: v => v.toFixed(0) }, dayAxis(0, xs, true))).frame();
    K.draw(P);
    P.clip(() => {
      P.line(H.map(h => [(h.t - t0) / 24, h.o2w]), '#FFE08A', 2);
      P.line(H.map(h => [(h.t - t0) / 24, h.o2d]), '#8A93A8', 2, [5, 4]);
      P.hline(2.5, g.alpha(th.crit, .55), [4, 3]); P.hline(1.3, g.alpha(th.crit, .9), [2, 2]);
    });
    const ctx = g.ctx; ctx.save(); ctx.font = '500 10px "IBM Plex Mono",monospace'; ctx.textBaseline = 'bottom';
    ctx.fillStyle = th.crit; ctx.textAlign = 'right';
    ctx.fillText('shrimp gasp below 2.5', P.x1 - 4, P.Y(2.5) - 3); ctx.fillText('and die below 1.3', P.x1 - 4, P.Y(1.3) - 3);
    ctx.restore();
  }

  /* =====================================================================
     SET-UP · SYSTEMS INSIDE SYSTEMS (A1.2 nested subsystems, A1.5 systems across scales)
     One process — O₂ in, CO₂ out — at six levels, each rate scaled from the live model.
     ===================================================================== */
  const LEVELS = ['planet', 'tank', 'fish', 'gill', 'cell', 'mito'];
  const CELLS_PER_FISH = 4e8;                     // a 0.4 g fish, if its cells average ~1 ng
  const MITO_PER_CELL = 300;                      // typical of an active cell (hundreds to thousands)
  const GILL_ARCHES = 8;                          // bony fish: four arches on each side
  const EARTH_O2_MG_H = 120e15 * (MW_O2 / MW_C) * 1000 / 8766;   // ~120 Gt C a year of gross photosynthesis
  function levelInfo(S, lv) {
    const f = S.tank.flux, n = Math.max(1, f.alive), fishO2 = f.Rf / n;
    const I = {
      planet: { name: 'The planet', size: '12 742 km', o2: EARTH_O2_MG_H, of: 'the solar system', parts: 'oceans, land, air, life' },
      tank: { name: 'The tank', size: '60 cm', o2: f.o2use, of: 'one of countless ecosystems on the planet', parts: Math.round(f.alive) + ' fish, plants, algae, bacteria, water' },
      fish: { name: 'One neon tetra', size: '3 cm', o2: fishO2, of: 'one of ' + Math.round(f.alive) + ' fish', parts: 'gills, heart, blood, muscles' },
      gill: { name: 'One gill arch', size: '3 mm', o2: fishO2 / GILL_ARCHES, of: 'one of ' + GILL_ARCHES + ' arches', parts: 'filaments, thin folds, blood, cells' },
      cell: { name: 'One gill cell', size: '15 µm', o2: fishO2 / CELLS_PER_FISH, of: 'one of about 400 million cells in the fish', parts: 'nucleus, mitochondria, a thin skin' },
      mito: { name: 'One mitochondrion', size: '1 µm', o2: fishO2 / CELLS_PER_FISH / MITO_PER_CELL, of: 'one of about ' + MITO_PER_CELL + ' in the cell', parts: 'membranes, enzymes' }
    };
    return I[lv];
  }
  /* an O₂ rate in mg/h, said in the unit that suits it */
  const sci = v => { const e = Math.floor(Math.log10(v)); return (v / Math.pow(10, e)).toFixed(1) + ' × 10' + L.sup(e); };
  function o2Say(mgh) {
    if (mgh >= 1e12) return sci(mgh * 8766 / 1e9) + ' t a year';            // mg/h → tonnes a year
    if (mgh >= 10) return mgh.toFixed(0) + ' mg/h';
    if (mgh >= 0.001) return mgh.toPrecision(2) + ' mg/h';
    const molec = mgh / 1000 / MW_O2 * 6.02214e23 / 3600;
    return (molec >= 1e6 ? (molec / 1e6).toFixed(1) + ' million' : Math.round(molec).toLocaleString('en')) + ' molecules a second';
  }
  /* O₂ use against size, from the planet to one mitochondrion — the same process across 20 orders */
  /* the size of each level the student has visited, every gridline ten times the one before */
  function sizePlot(S, g) {
    const th = g.theme, P = g.Plot({ xmin: -0.6, xmax: 5.6, ymin: -7, ymax: 8, xlabel: '', ylabel: 'size: each line is 1,000 times more', xticks: [], yticks: [-6, -3, 0, 3, 6], yfmt: v => ({ '-6': '1 µm', '-3': '1 mm', 0: '1 m', 3: '1 km', 6: '1000 km' })[v], pad: { b: 34, l: 64 } }).frame(), been = S.zBeen || {};
    LEVELS.forEach((lv, i) => { const on = been[lv] || lv === S.p.level, c = g.ctx; if (on) P.clip(() => P.bar(i, Math.log10(SIZE[lv]), 0.34, -7, lv === S.p.level ? '#FFD36B' : g.alpha(th.accent, 0.7))); c.save(); c.font = '500 10px "IBM Plex Mono",monospace'; c.fillStyle = th[on ? 'text-2' : 'text-3']; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText({ planet: 'planet', tank: 'tank', fish: 'fish', gill: 'gill', cell: 'cell', mito: 'mito.' }[lv], P.X(i), P.y0 + 6); if (!on) c.fillText('?', P.X(i), P.y0 - 16); c.restore(); });
  }
  function scalePlot(S, g) {
    const th = g.theme, sizes = { planet: 1.2742e7, tank: 0.6, fish: 0.03, gill: 3e-3, cell: 1.5e-5, mito: 1e-6 };
    const P = g.Plot({ xmin: -7, xmax: 8, ymin: -18, ymax: 18, xlabel: 'size in metres: each line is 1,000 times more', ylabel: 'O₂, mg/h: each line ×100,000',
                       xticks: [-6, -3, 0, 3, 6], yticks: [-15, -10, -5, 0, 5, 10, 15], xfmt: v => '10' + L.sup(v), yfmt: v => '10' + L.sup(v) }).frame();
    const been = S.zBeen || {}, pts = LEVELS.filter(lv => been[lv] || lv === S.p.level).map(lv => [Math.log10(sizes[lv]), Math.log10(Math.max(1e-30, levelInfo(S, lv).o2)), lv]); if (pts.length < 6) P.tag(-6.6, 15.5, 'each level you visit adds its point', th['text-3'], 'left');
    P.clip(() => {
      P.line(pts.map(q => [q[0], q[1]]), g.alpha(th.accent, .5), 1.5, [4, 3]);
      pts.forEach(q => P.dot(q[0], q[1], q[2] === S.p.level ? 5 : 3.2, q[2] === S.p.level ? '#FFD36B' : th.accent));
    });
    pts.forEach(q => P.tag(q[0], q[1], levelInfo(S, q[2]).name.replace('One ', '').replace('The ', ''), th['text-2'], q[0] > 5 || q[2] === 'fish' ? 'right' : 'left', q[2] === 'gill' ? 12 : -9));
  }


  /* =====================================================================
     THE STAGES — drawn in GL3 (docs/GL3_GUIDE.md) with the apparatus of a3-g6a.js.
     Every tank set-up is the same real tank; what the student handles differs.
     ===================================================================== */
  const kit = () => window.KITMS, BG = '#141A24', PLUGS = ['lamp', 'filter', 'pump', 'heater'];
  const PLUG_NAME = { lamp: 'the lamp', filter: 'the filter', pump: 'the air pump', heater: 'the heater' };
  const plugX = i => -0.195 - 0.1705 + 0.036 + (i + 0.5) * 0.074;   // where the strip's sockets stand
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  /* days that pass faster than the eye can follow are shown in one steady light: a scene must never flicker */
  const fastOf = S => smooth(7, 20, rateOf(S));
  const dayOf = S => { const h = ((S.hours % 24) + 24) % 24; return (smooth(6.3, 7.8, h) * (1 - smooth(18.3, 19.8, h))) * (1 - fastOf(S)) + 0.72 * fastOf(S); };
  const algaeOf = S => clamp(((S.tank.flux.algMgL || 0) - 0.4) / 8, 0, 1);   // 8 mg of dry algae in a litre is pea-soup green
  /* what is planted, for A3.foliage: the same stems the fish steer round, and low plants in front */
  function planting(S) {
    const P = S.plants || { cab: [], val: [] }, out = [], r = { seed: 91 }, n = P.cab.length;
    P.cab.forEach((c, i) => { for (let k = 0; k < 3; k++) { const x = clamp(c.x + (k ? (rnd(r) - 0.5) * 0.045 : 0), -0.285, 0.28), y = clamp(c.y + (k ? (rnd(r) - 0.3) * 0.035 : 0), -0.02, 0.138), z = gravelZ(x, y) - 0.003; out.push({ kind: i % 3 === 2 ? 'rotala' : 'cabomba', x, y, z, h: (0.315 - z) * clamp(c.h - 0.18 - k * 0.13 * rnd(r) - (i % 3 === 2 ? 0.22 : 0), 0.4, 0.96), seed: c.seed + k * 7.7 }); } });
    P.val.forEach(c0 => [0, 1].forEach(k => { const c = Object.assign({}, c0, { x: clamp(c0.x + k * 0.02 * (rnd(r) < 0.5 ? -1 : 1), 0.02, 0.285), y: Math.min(0.138, c0.y + k * 0.012), h: c0.h * (1 - 0.15 * k), seed: c0.seed + k * 3.3 }); const z = gravelZ(c.x, c.y) - 0.003; out.push({ kind: 'vallis', x: c.x, y: c.y, z, h: 0.27 * c.h, seed: c.seed, zw: 0.33 }); }));
    if (n) { const k = clamp(S.p.plants / 20, 0.2, 2); for (let i = 0; i < Math.round(4 * k); i++) { const x = -0.22 + rnd(r) * 0.46, y = -0.06 + rnd(r) * 0.06; out.push({ kind: 'crypt', x, y, z: gravelZ(x, y), h: 0.034 + rnd(r) * 0.018, seed: 9 + i }); }
      for (let i = 0; i < Math.round(110 * k); i++) { const x = -0.27 + rnd(r) * 0.30, y = -0.125 + rnd(r) * 0.055; out.push({ kind: 'grass', x, y, z: gravelZ(x, y) - 0.001, h: 0.013 + rnd(r) * 0.012, seed: i }); } }
    return out;
  }
  /* the tank and everything plugged into it. mode: which extras stand round it. Returns update(s). */
  function buildTank(K, S, mode) {
    const A = window.A3_6A, T = K.T, sc = K.sc, bench = K.lab({ w: 1.7, d: 1.0, at: [0, -0.02, 0], top: 'laminate' }), tk = A.aquarium(K, { stems: planting(S) });
    const fl = A.hangFilter(K), ht = A.heaterTube(K, { at: [HEATER_A[0], HEATER_A[1], 0.105] }), pm = A.airPump(K, { at: [PUMP_AT[0], PUMP_AT[1], 0], rot: [0, 0, 0.15] });
    // the airline: over the rim, down the back corner, to the airstone
    K.cable([[PUMP_AT[0] + 0.057, PUMP_AT[1] + 0.008, 0.040], [-0.345, 0.03, 0.10], [-0.318, 0.06, 0.33], [-0.300, 0.07, 0.372], [-0.285, 0.085, 0.33], [-0.270, 0.128, 0.10], [-0.14, 0.135, 0.078], [STONE_AT[0], STONE_AT[1] + 0.012, STONE_AT[2] + 0.006]], '#DDE6E8', { r: 0.0021 });
    K.cyl(0.0085, 0.020, 'stone', { at: [STONE_AT[0], STONE_AT[1], STONE_AT[2] - 0.004], m: { color: '#7FA0B8' } });
    const strip = mode === 'shoal' ? null : A.powerStrip(K, ['LAMP', 'FILTER', 'AIR', 'HEATER'], { at: [-0.195, -0.265, 0], pitch: 0.074 });
    const leads = strip ? PLUGS.map((k, i) => A.lead(K, ['#23272D', '#2B3138', '#3A6EA5', '#23272D'][i], 0.0021)) : [];
    const nf = 80, fish = A.fishSwarm(K, nf, 'neon', FISH_L * 1.35, { ns: 36, na: 28 }), dead = A.fishSwarm(K, 24, 'neon', FISH_L, { ns: 24, na: 18 }), ang = mode === 'shoal' ? A.fishSwarm(K, 1, 'angel', 0.062, { ns: 60, na: 40 }) : null;
    const nb = 90, bub = K.swarm(nb, 0.0021, 'glass', { m: { opacity: 0.35, color: '#F2FDFF' }, seg: 12, order: 3 }), prl = K.swarm(90, 0.0011, 'glass', { m: { opacity: 0.6, color: '#FFFFFF' }, seg: 8, order: 3 }), HB = i => { const v = Math.sin(i * 91.7) * 43758.5; return v - Math.floor(v); };
    const plugK = PLUGS.map(k => S.p[k] ? 0 : 1);
    return s => {
      const p = s.p, y = s.tank.y, f = s.tank.flux, zw = surfaceZ(s), lit = fastOf(s) > 0.5 ? (p.lamp && p.photo > 0 ? 0.8 * clamp(0.35 + 0.65 * p.lampW / 20, 0, 1.5) : 0) : f.lampW > 0 ? clamp(0.35 + 0.65 * f.lampW / 20, 0, 1.5) : 0, day = dayOf(s), stir = (p.filter ? 0.4 : 0) + (p.pump ? 0.6 : 0);
      bench.wall.material.color.setScalar(0.05 + 0.90 * day); sc.scene.environmentIntensity = 0.22 + 0.38 * day; sc.sun.intensity = 0.55 + 1.85 * day; sc.sun.color.set(day > 0.4 ? '#FFF3E2' : '#9DB8FF');
      tk.set(zw, algaeOf(s), lit, day, stir, s.ta); fl.run(p.filter, y[V1] / Math.max(1e-6, (s.vref || [6])[0]), clamp(y[DC] / 4000, 0, 1), s.ta); fl.open(!!p.cutFilter); ht.heat(p.heater && s.tank.heatOn ? 1 : 0); pm.run(p.pump, s.ta);
      if (strip) { PLUGS.forEach((k, i) => { const want = s.pull && s.pull.k === k ? s.pull.v : p[k] ? 0 : 1; plugK[i] += (want - plugK[i]) * 0.7; if (Math.abs(want - plugK[i]) < 0.01) plugK[i] = want; strip.plug(i, plugK[i]); });
        const t = i => strip.top(i), q = [t(0), t(1), t(2), t(3)], bow = (a, h) => [a[0] + 0.004, a[1] + 0.022, a[2] + h];
        leads[0].set([q[0], bow(q[0], 0.02), [-0.372, -0.212, 0.006], [-0.378, -0.10, 0.02], [-0.345, -0.04, 0.24], [-0.335, 0.0, 0.40], [-0.275, 0.0, 0.420]]);
        leads[1].set([q[1], bow(q[1], 0.02), [q[1][0] + 0.03, -0.215, 0.006], [0.10, -0.196, 0.003], [0.33, -0.19, 0.003], [0.43, -0.13, 0.02], [0.425, 0.01, 0.12], [0.402, 0.02, 0.178]]);
        leads[2].set([q[2], bow(q[2], 0.018), [q[2][0] - 0.05, -0.216, 0.005], [-0.33, -0.205, 0.003], [PUMP_AT[0] + 0.05, -0.11, 0.003], [PUMP_AT[0] - 0.02, PUMP_AT[1] - 0.055, 0.004], [PUMP_AT[0] - 0.03, PUMP_AT[1] - 0.02, 0.016]]);
        leads[3].set([q[3], bow(q[3], 0.022), [q[3][0] - 0.05, -0.206, 0.007], [-0.33, -0.198, 0.004], [-0.352, -0.06, 0.02], [-0.335, 0.10, 0.20], [-0.318, 0.115, 0.37], [-0.262, 0.118, 0.372], [HEATER_A[0], HEATER_A[1], 0.328]]); }
      const gasp = y[O2] < 3; let m = 0; s.fish.forEach(q => { if (m >= nf || (p.setup === 'shoal' && p.removeTag && q.tag)) return; const v = q.v.slice(); if (gasp && q.p[2] > zw - 0.04) v[2] = Math.max(0.012, Math.hypot(v[0], v[1])) * 0.9; fish.at(m++, q.p, v, q.ph, clamp(Math.hypot(...q.v) / 0.05, 0.35, 1.6)); }); fish.done(m);
      m = 0; s.dead.forEach(q => { if (m < 24) dead.at(m++, q.p, [q.h[0], q.h[1], 0], 0, 0, Math.PI * 0.86); }); dead.done(m);
      if (ang) { ang.at(0, s.pred.p, s.pred.v, s.pred.ph, 0.6, 0, p.predator ? 1 : 0.0001); ang.done(1); }
      const nB = p.pump ? nb : 0; for (let i = 0; i < nB; i++) { const u = (HB(i) + s.ta * 0.62) % 1, r = 0.004 + 0.020 * u, a = HB(i + 300) * TAU + s.ta * 2; bub.at(i, STONE_AT[0] + Math.cos(a) * r * HB(i + 9), STONE_AT[1] + Math.sin(a) * r * 0.7, STONE_AT[2] + 0.02 + u * (zw - STONE_AT[2] - 0.02), 0.45 + 0.7 * HB(i + 50) + 0.35 * u); } bub.done(nB);
      m = 0; s.pearls.forEach(b => { if (m < 90) prl.at(m++, b.p[0], b.p[1], b.p[2]); }); prl.done(m);
      return { tk, strip, leads, lit, day, zw, bench };
    };
  }
  const TANK_FRAME = [[-0.45, -0.27, 0.012], [0.44, 0.0, 0.405]], TANK_VIEW = { theta: -1.5708, phi: 0.20 };
  const fishCentre = S => { const F = S.fish.length ? S.fish : [{ p: [0, -0.04, 0.18] }], c = [0, 0, 0]; F.forEach(f => f.p.forEach((v, i) => { c[i] += v / F.length; })); return c; };
  const fluxK = v => { const a = Math.abs(v); return a < 0.004 ? 0 : Math.sign(v) * clamp(0.24 + 0.30 * Math.log10(1 + a * 3), 0.2, 1); };

  /* the test kit's own colour charts, mg/L */
  const CHART = { tan: [[0, '#F2E24A'], [0.25, '#D3DE4C'], [0.5, '#B2D24E'], [1, '#86BC4C'], [2, '#5FA648'], [4, '#3E8A44'], [8, '#1F5E3C']], no2: [[0, '#7CC8EC'], [0.25, '#9AA4DA'], [0.5, '#A98BD0'], [1, '#A46FC0'], [2, '#9A54AE'], [5, '#8A2E92']], no3: [[0, '#F4DC4C'], [5, '#F0B83E'], [10, '#EC9A34'], [20, '#E5702C'], [40, '#D8432A'], [80, '#B3242A'], [160, '#7E1522']] };
  const MAIN = ['o2', 'air', 'nh3'];                          // the flows a plug changes first; the rest on request
  function drawUnplug(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, f = S.tank.flux, y = S.tank.y, nar = g.w < K0.NARROW, now = {};
    const FL = [['light', '#FFE08A', 0.012, 0], ['o2', '#7BE9FF', 0.03, -0.09], ['co2', '#FFB35C', -0.035, -0.09], ['nh3', '#FF7FA8', 0.03, -0.09], ['no3', '#93E57F', 0.055, -0.07], ['air', '#E6F1FF', 0.02, -0.05], ['heat', '#FF8A4A', 0.02, -0.06]];
    const sc = G.scene(S, ['unplug', p.plants, p.media === 'x'].join(), K => {
      const up = buildTank(K, S, 'unplug'), A = window.A3_6A, v = A.vials(K, ['AMMONIA', 'NITRITE', 'NITRATE'], { at: [0.068, -0.262, 0] });
const cmp = A.board(K, 0.300, 0.128, { at: [0.300, -0.245, 0], z: 0.016, monitor: true, tilt: -0.22, px: 1200, rot: [0, 0, -0.08] }), mC = window.A3_6A.bigMeter(K, 'TIME', { at: [-0.432, -0.235, 0], rot: [0, 0, 0.12], w: 0.112, h: 0.076 });
      const tip = [0.235, -0.10, 0.20], e = K.probe(tip, [0.12, -0.10, 1], 0.19); K.cable([e, [e[0] + 0.02, e[1] - 0.02, 0.415], [0.300, -0.175, 0.34], [0.262, -0.190, 0.12], [0.235, -0.215, 0.012], [0.222, -0.245, 0.018]], '#22262D');
      const fw = FL.map(q => A.flow(K, q[1], { over: true, out: q[3] }));
      return s => { const T0 = up(s); K.sc.near = [cmp, mC, v, T0.strip].concat(T0.leads); const Y = s.tank.y, F = s.tank.flux, c = clockStr(s.hours), o = Y[O2], tan = Y[TAN] * MW_NH3 / MW_N, n2 = Y[NO2] * 46.006 / MW_N, n3 = Y[NO3] * 62.004 / MW_N;
        { const W = s.twin ? s.twin.y : null, R3 = [['O₂', o, W && W[O2], 'mg/L', 1, o < 2.5 ? '#FF6B6B' : o < 4 ? '#FFC46B' : '#7CF0B0'], ['ammonia', tan, W && W[TAN] * MW_NH3 / MW_N, 'mg/L', 2, tan > 1 ? '#FF6B6B' : tan > HARM ? '#FFC46B' : '#7CF0B0'], ['water', Y[TW], W && W[TW], '°C', 1, '#FFB27A']];
          cmp.paint(R3.map(q => q[1].toFixed(q[4]) + '/' + (q[2] == null ? '' : q[2].toFixed(q[4])) + q[5]).join('|'), (x, w, h) => { x.fillStyle = '#0B131E'; x.fillRect(0, 0, w, h); x.textBaseline = 'middle'; x.font = '700 ' + h * 0.125 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'right'; x.fillStyle = '#FFFFFF'; x.fillText('THIS TANK', w * 0.60, h * 0.115); x.fillStyle = '#A9BAD6'; x.fillText('ITS TWIN', w * 0.965, h * 0.115); x.strokeStyle = '#2B3C55'; x.lineWidth = 3; x.beginPath(); x.moveTo(w * 0.03, h * 0.215); x.lineTo(w * 0.97, h * 0.215); x.stroke();
            R3.forEach((q, i) => { const y0 = h * (0.345 + 0.255 * i); x.textAlign = 'left'; x.fillStyle = '#DCE6FA'; x.font = '600 ' + h * 0.160 + 'px "IBM Plex Sans",sans-serif'; x.fillText(q[0], w * 0.03, y0 - h * 0.035); x.fillStyle = '#8CA0C0'; x.font = '500 ' + h * 0.085 + 'px "IBM Plex Sans",sans-serif'; x.fillText(q[3], w * 0.03, y0 + h * 0.075); x.textAlign = 'right'; x.font = '700 ' + h * 0.235 + 'px "IBM Plex Mono",monospace'; x.fillStyle = q[5]; x.fillText(q[1].toFixed(q[4]), w * 0.60, y0); x.fillStyle = '#C3CFE4'; if (q[2] != null) x.fillText(q[2].toFixed(q[4]), w * 0.965, y0); }); }); } mC.show(fastOf(s) > 0.5 ? 'day ' + c.text.split(' ')[1] : c.text.slice(-5), '', '#8FD0FF');
        v.show(0, A.chart(CHART.tan, tan)); v.show(1, A.chart(CHART.no2, n2)); v.show(2, A.chart(CHART.no3, n3));
        const W = flows(s), t = s.ta; FL.forEach((q, i) => { const w = W[q[0]]; if (!s.p.web && !MAIN.includes(q[0])) { fw[i].done(0); return; } fw[i].set(w.a, w.b, q[2], fluxK(w.v), t); }); };
    }, { focus: [0, -0.05, 0.15], radius: 0.62, frame: TANK_FRAME, view: TANK_VIEW });
    phone(sc, nar, -0.47, 0.41, 0.50); G.draw(g, S, sc, { bg: BG });
    const show = FL.filter(q => p.web || MAIN.includes(q[0])), W = flows(S), L = [], mid = (w, rise, out) => [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2 + out / 2, (w.a[2] + w.b[2]) / 2 + rise / 2], say = { o2: ['O₂', 'mg/h'], co2: ['CO₂', 'mg/h'], light: ['light', 'W'], nh3: ['ammonia', 'mg/h'], no3: ['nitrate', 'mg/h'], air: [W.air.v >= 0 ? 'O₂ in from the air' : 'O₂ out to the air', 'mg/h'], heat: ['heat', 'W'] };
    show.forEach(q => { const w = W[q[0]]; if (Math.abs(w.v) < 0.004) return; const nm = q[0] === 'o2' ? (w.v < 0 ? 'O₂ the plants take, net' : 'O₂ the plants give, net') : q[0] === 'light' ? 'light the plants catch' : say[q[0]][0]; L.push({ at: mid(w, q[2], q[3]), text: nm + ' ' + fmtN(Math.abs(w.v)) + ' ' + say[q[0]][1], colour: q[1] }); });
    if (p.cutFilter) L.push({ at: [0.37, -0.09, 0.24], text: 'bacteria on the rings', sub: Math.min(100, 100 * y[V1] / Math.max(1e-6, S.vref[0])).toFixed(0) + ' % of a mature filter', side: 'r' });
    { const val = [y[TAN] * MW_NH3 / MW_N, y[NO2] * 46.006 / MW_N, y[NO3] * 62.004 / MW_N], k = val[0] > HARM && val[0] >= val[1] ? 0 : val[1] > 0.5 ? 1 : -1; if (k >= 0) L.push({ at: [[0.024, 0.068, 0.112][k], -0.275, 0.085], text: ['ammonia ', 'nitrite '][k] + val[k].toFixed(2) + ' mg/L: harmful to the fish', side: 't', colour: '#FFB3A0' }); }
    
    PLUGS.forEach((k, i) => { const v = S.pull && S.pull.k === k ? S.pull.v : p[k] ? 0 : 1, x = plugX(i); now[k] = 1; G.handle(g, S, [x, -0.265 - 0.004 * v, 0.066 + 0.050 * v], 'plug:' + k, { r: nar ? 9 : 13 }); });
    if (nar) { const c = g.ctx; c.save(); c.font = '700 10px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillStyle = '#1B2632'; PLUGS.forEach((k, i) => { const q = G.at(S, [plugX(i), -0.300, 0]); c.fillText(['lamp', 'filter', 'air', 'heat'][i], q.x, q.y + 3); }); c.restore(); }
    const eye = nar ? null : closeUp(g, S, sc, { x: 8, y: 64, w: 152, h: 158 }, 'the fish, close up'); { const Q = [[0.145, -0.262, 0.0], [0.455, -0.262, 0.0], [0.145, -0.262, 0.165], [0.455, -0.262, 0.165]].map(q => G.at(S, q)), xs = Q.map(q => q.x), ys = Q.map(q => q.y), bx = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }; G.labels(g, S, L, { avoid: [bx].concat(eye ? [eye] : []) }); }
    const up = S.fish.filter(q => q.p[2] > surfaceZ(S) - 0.05).length, gasp = y[O2] < 3 && up > 0.6 * S.fish.length, lampOn = f.lampW > 0, share = f.o2make / Math.max(1e-9, f.o2use), out = PLUGS.filter(k => !p[k]);
    const dead = Math.round(p.fish - f.alive), one = out.length === 1 ? out[0] : '', was = S.off[one], tanM = MW_NH3 / MW_N, dT = was ? y[TW] - was.T : 0, day = fastOf(S) > 0.5 ? S.hist.filter(h => h.t > S.hours - 24).map(h => h.o2) : null;
    K0.header(g, S.ta <= 0 && !out.length ? clockStr(S.hours).text.slice(-5) + (p.media === 'mature' ? ', every part running: O₂ ' : p.media === 'tank' ? ', the filter was rinsed in tank water: O₂ ' : ', few bacteria live in this filter: O₂ ') + y[O2].toFixed(1) + ' mg/L, ammonia ' + (y[TAN] * tanM).toFixed(2) + ' mg/L, water ' + y[TW].toFixed(1) + ' °C' : dead > 0 ? dead + ' of ' + p.fish + ' fish have died' + (y[O2] < 2.5 ? (y[O2] < 0.05 ? ': there is no O₂ left in the water' : ': O₂ is only ' + y[O2].toFixed(1) + ' mg/L') : y[TAN] * tanM > 1 ? ': ammonia is at ' + (y[TAN] * tanM).toFixed(1) + ' mg/L' : '')
      : gasp ? 'O₂ ' + y[O2].toFixed(1) + ' mg/L: the fish are gasping at the surface' : y[O2] < 3 && S.fish.length ? 'O₂ ' + y[O2].toFixed(1) + ' mg/L: too little for the fish, so they swim up'
      : one === 'filter' && was ? 'Filter off: nothing pumps the water past its bacteria. Ammonia ' + (y[TAN] - was.tan > 0.01 ? 'has risen to ' : 'is at ') + (y[TAN] * tanM).toFixed(2) + ' mg/L'
      : one === 'heater' && was ? (Math.abs(dT) < 0.15 ? 'Heater off: the water is still at ' + y[TW].toFixed(1) + ' °C' : 'Heater off: the water has ' + (dT < 0 ? 'cooled' : 'warmed') + ' to ' + y[TW].toFixed(1) + ' °C')
      : (one === 'pump' || one === 'lamp') && S.twin ? (one === 'pump' ? 'Air pump' : 'Lamp') + ' off: O₂ is ' + y[O2].toFixed(1) + ' mg/L' + (S.gap && S.gap.o2 < -0.3 ? '. At worst it was ' + Math.abs(S.gap.o2).toFixed(1) + ' below the twin tank, ' + partOfDay(S.gap.o2At) : ', the twin tank ' + S.twin.y[O2].toFixed(1))
      : p.filter && y[TAN] * tanM > 0.25 && y[V1] < 0.5 * S.vref[0] ? 'The filter pump runs, but too few bacteria live in it: ammonia is at ' + (y[TAN] * tanM).toFixed(2) + ' mg/L'
      : day && day.length > 40 ? (Math.max(...day) - Math.min(...day) < 0.25 ? 'Day and night the O₂ stays near ' + y[O2].toFixed(1) + ' mg/L' : 'Every day the O₂ swings from ' + Math.min(...day).toFixed(1) + ' to ' + Math.max(...day).toFixed(1) + ' mg/L')
      : lampOn ? (share >= 1 ? 'Lamp on: the ' + (p.plants > 0 ? 'plants and algae make ' : 'algae make ') + f.o2make.toFixed(0) + ' mg of O₂ an hour, the whole tank uses ' + f.o2use.toFixed(0) : f.o2make < 0.5 ? 'No plants: nothing in this tank makes O₂. All ' + f.o2use.toFixed(0) + ' mg an hour must come from the air' : 'Lamp on, but the tank uses ' + f.o2use.toFixed(0) + ' mg of O₂ an hour and makes only ' + f.o2make.toFixed(0))
      : share < 0.05 ? 'Dark: every living part uses O₂ and none is made. O₂ is ' + y[O2].toFixed(1) + ' mg/L' : 'Daylight only: the tank uses ' + f.o2use.toFixed(0) + ' mg of O₂ an hour and makes ' + f.o2make.toFixed(0),
      out.length > 1 && !S.cut ? 'unplugged: ' + out.map(k => PLUG_NAME[k].slice(4)).join(', ') + ' · for a fair test put back all but ' + PLUG_NAME[p.test] : out.length ? 'unplugged: ' + out.map(k => PLUG_NAME[k].slice(4)).join(', ') + (one && one !== p.test ? ' · you are testing ' + PLUG_NAME[p.test] + ', so put this one back' : S.gap ? ' · ' + (S.hours - S.gap.from < 24 ? (S.hours - S.gap.from).toFixed(0) + ' of 24 hours' + (p.clock > 4 ? ', time slowed to 4 hours a second' : '') : ((S.hours - S.gap.from) / 24).toFixed(1) + ' days') : '') : p.web ? 'every arrow is a flow from one part to another' : S.res && !S.cut ? 'the plug is back: watch the tank recover, or choose another plug to test' : S.cut ? 'every plug is back in: watch the tank recover' : p.media === 'mature' ? 'pull out the plug of ' + PLUG_NAME[p.test] + ' by its gold ring, then compare with the twin tank' : 'the pump runs as before · watch the ammonia');
  }
  /* a second camera that keeps the school in close view; returns the box it fills */
  function closeUp(g, S, sc, r, cap) {
    if (!sc || !S.fish.length) return null; const k = fishCentre(S);
    const ctx = g.ctx, c2 = S.cam2 || (S.cam2 = Camera({ theta: -1.5708, phi: 0.06, dist: 0.19, target: [0, 0, 0], fov: 0.74 })); c2.target = k; c2.theta = -1.45;
    ctx.save(); ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 12); ctx.clip(); const near = (sc.near || []).filter(o => o && o.visible); near.forEach(o => { o.visible = false; }); window.GL3.draw(g, S, sc, { bg: BG, cam: c2, rect: r }); near.forEach(o => { o.visible = true; }); ctx.restore();
    ctx.save(); ctx.strokeStyle = '#BFD4F2'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 12); ctx.stroke(); ctx.fillStyle = 'rgba(9,13,23,.86)'; ctx.fillRect(r.x + 1, r.y + r.h - 24, r.w - 2, 22); ctx.fillStyle = '#E7EDFB'; ctx.font = '600 12px "IBM Plex Sans",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(cap, r.x + r.w / 2, r.y + r.h - 12.5); ctx.restore(); return r;
  }
  /* the seven flows that join the parts, from the fluxes the model is computing now */
  function flows(S) {
    const f = S.tank.flux, zw = surfaceZ(S), c = fishCentre(S), pl = [-0.175, -0.01, 0.20];
    return { light: { a: [-0.16, -0.03, 0.395], b: [-0.175, -0.01, 0.255], v: f.lightW * (1 - Math.exp(-0.05 * Math.max(0, S.tank.y[PC]) / 400)) }, o2: { a: pl, b: c, v: f.Pg - f.Rp }, co2: { a: [c[0], c[1], c[2] - 0.02], b: [-0.165, -0.01, 0.145], v: f.resF / MW_C * MW_CO2 },
      nh3: { a: [c[0] + 0.02, c[1], c[2] + 0.01], b: [0.350, -0.09, 0.27], v: S.p.filter ? f.r1 * MW_NH3 / MW_N : 0 }, no3: { a: [0.350, -0.09, 0.295], b: [-0.15, -0.01, 0.265], v: S.p.filter ? f.r2 * 62.004 / MW_N : 0 }, air: { a: [0.09, -0.08, 0.425], b: [0.07, -0.05, zw - 0.055], v: f.exO2 }, heat: { a: [HEATER_A[0], 0.10, 0.17], b: [-0.215, -0.04, 0.11], v: f.heat } };
  }

  /* ---------------- no fish in charge ---------------- */
  const NET0 = [-0.035, -0.075, 0.345];
  function drawShoal(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, o = S.order || { phi: 0, nnd: 0, group: 0 }, nar = g.w < K0.NARROW, tag = S.fish.find(f => f.tag);
    if (!S.net) S.net = { p: NET0.slice(), on: false };
    const sc = G.scene(S, 'shoal' + p.plants, K => {
      const up = buildTank(K, S, 'shoal'), T = K.T;
      // the hand net: a wire hoop, fine green mesh that bags out behind it, a long handle
      const nt = K.group(), hw = 0.036, hh = 0.030; K.tube([[-hw, 0, hh], [-hw, 0, -hh], [hw, 0, -hh], [hw, 0, hh]], 0.0024, 'gloss', { m: { color: '#FF7A1F' }, in: nt, closed: true, tension: 0.08, steps: 120 }); K.tube([[0, 0, hh], [0, -0.012, 0.045], [0.03, -0.05, 0.062], [0.10, -0.13, 0.075]], 0.0022, 'chrome', { in: nt }); K.tube([[0.07, -0.095, 0.070], [0.15, -0.19, 0.086]], 0.0052, 'rubber', { in: nt, m: { color: '#1F7A4A' } });
      const mg = new T.PlaneGeometry(hw * 2, hh * 2, 14, 12), P = mg.attributes.position, cv = document.createElement('canvas'); cv.width = cv.height = 256; { const x = cv.getContext('2d'); x.clearRect(0, 0, 256, 256); x.strokeStyle = '#FFE2C2'; x.lineWidth = 2.4; for (let i = 0; i <= 32; i++) { x.beginPath(); x.moveTo(i * 8, 0); x.lineTo(i * 8, 256); x.moveTo(0, i * 8); x.lineTo(256, i * 8); x.stroke(); } } const mt = new T.CanvasTexture(cv); K.sc.trash.push(mt);
      for (let i = 0; i < P.count; i++) { const u = P.getX(i) / hw, v = P.getY(i) / hh; P.setZ(i, -0.030 * (1 - u * u) * (1 - v * v)); } mg.computeVertexNormals(); const bag = K.mesh(mg, new T.MeshPhysicalMaterial({ color: '#FF9A4A', map: mt, transparent: true, side: T.DoubleSide, roughness: 0.6, depthWrite: false }), { in: nt, order: 4, cast: false }); bag.rotation.x = Math.PI / 2;
      // the tagged fish carries a bead of yellow dye by its back fin
      const bead = K.sphere(0.0021, 'gloss', { m: { color: '#FFD400', emissive: '#FFB800', emissiveIntensity: 0.7 }, seg: 16 }), hoop = K.mesh(new T.TorusGeometry(0.021, 0.0008, 8, 48), 'glow', { m: { color: '#FFFFFF' }, cast: false });
      // the tracking tablet: the fish seen from above, as the camera over the tank sees them
      const tb = K.group({ at: [0.375, -0.215, 0], rot: [0, 0, -0.16] }), bd = K.group({ in: tb, at: [0, 0, 0.135], rot: [-0.20, 0, 0] }); K.box([0.205, 0.008, 0.140], 'plastic', { in: bd, m: { color: '#1A1E24' }, bevel: 0.0035 }); const scn = K.screen(0.192, 0.127, { in: bd, at: [0, -0.0044, 0], rot: [Math.PI / 2, 0, 0], px: 1024 }); K.box([0.11, 0.08, 0.006], 'aluminium', { in: tb, at: [0, 0.028, 0.003] }); K.rod([0, 0.045, 0.004], [0, 0.012, 0.13], 0.006, 'aluminium', { in: tb }); K.contact(0.11, { in: tb }); K.keep(bd, 0.205, 0.01, 0.14);
      return s => { up(s); const n = s.net || { p: NET0 }; nt.position.set(n.p[0], n.p[1], n.p[2]); nt.rotation.z = clamp((n.v || 0) * 3, -1.2, 1.2); const tg = s.fish.find(f => f.tag); bead.visible = hoop.visible = !!tg && !s.p.removeTag; if (tg) { bead.position.set(tg.p[0], tg.p[1], tg.p[2] + 0.0042); hoop.position.set(tg.p[0], tg.p[1], tg.p[2]); hoop.rotation.set(Math.PI / 2, 0, 0); }
        const F = s.fish.filter(f => !(s.p.removeTag && f.tag)), od = s.order || { phi: 0 };
        scn.paint(Math.floor(s.ta * 12) + '|' + F.length + s.p.noise, (x, w, h) => { x.fillStyle = '#0B1420'; x.fillRect(0, 0, w, h); const x0 = 40, y0 = 96, W = w - 80, H = W * 0.5, X = q => x0 + (q + 0.3) / 0.6 * W, Y = q => y0 + (0.15 - q) / 0.3 * H; x.strokeStyle = '#33506B'; x.lineWidth = 4; x.strokeRect(x0, y0, W, H); x.font = '600 40px "IBM Plex Sans",sans-serif'; x.fillStyle = '#9FC3E6'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText('SEEN FROM ABOVE', x0, 50);
          let sx = 0, sy = 0; F.forEach(f => { const l = Math.hypot(f.v[0], f.v[1]) || 1, a = f.v[0] / l, b = f.v[1] / l, u = X(f.p[0]), v = Y(f.p[1]); sx += a; sy += b; x.strokeStyle = x.fillStyle = f.tag ? '#FFD36B' : '#46E6FF'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(u - a * 14, v + b * 14); x.lineTo(u + a * 20, v - b * 20); x.stroke(); x.beginPath(); x.arc(u + a * 20, v - b * 20, 8, 0, TAU); x.fill(); });
          const by = y0 + H + 58; x.font = '700 78px "IBM Plex Mono",monospace'; x.fillStyle = od.phi > 0.6 ? '#7CF0B0' : od.phi > 0.4 ? '#FFC46B' : '#FF7B7B'; x.fillText('ORDER ' + od.phi.toFixed(2), x0, by + 4); const L = Math.hypot(sx, sy) || 1; x.fillStyle = '#1C3146'; x.fillRect(610, by - 20, 360, 40); x.fillStyle = od.phi > 0.6 ? '#7CF0B0' : od.phi > 0.4 ? '#FFC46B' : '#FF7B7B'; x.fillRect(610, by - 20, 360 * clamp(od.phi, 0, 1), 40); void L; }); };
    }, { focus: [0, -0.05, 0.15], radius: 0.6, frame: [[-0.31, -0.15, 0.045], [0.46, 0.0, 0.375]], view: { theta: -1.5708, phi: 0.15 } });
    G.draw(g, S, sc, { bg: BG });
    const q = S.net.p; G.handle(g, S, [q[0], q[1], q[2]], 'net');
    const L = []; if (tag && !p.removeTag) L.push({ at: tag.p, text: p.leader ? 'the leader' : 'the tagged fish', r: 12, colour: '#E8EEF6', side: 'b' }); if (p.predator) L.push({ at: S.pred.p, text: 'angelfish, hunting', sub: S.caught + ' caught · confused ' + S.confused + '×', r: 14, side: 't', colour: '#FFB3A0' }); if (!nar) L.push({ at: [q[0] + 0.10, q[1] - 0.13, q[2] + 0.075], text: 'hand net', side: 'r' }); G.labels(g, S, L);
    const nF = S.fish.filter(q => !(p.removeTag && q.tag)).length, sc0 = S.phiWas != null && S.phiWas <= 0.6;
    K0.header(g, nF < 5 ? (nF === 1 ? 'One fish' : nF + ' fish') + ': too few to make a school' : p.leader ? (p.removeTag ? (o.phi > 0.6 ? 'The leader is gone. The others still swim the same way: order ' : 'The leader is gone, and the school has fallen apart: order ') + o.phi.toFixed(2) : 'Everyone follows the tagged fish: order ' + o.phi.toFixed(2)) : p.removeTag ? (o.phi > 0.6 ? 'The tagged fish is netted out, and the school swims on: order ' : sc0 ? 'The tagged fish is netted out. The rest are as scattered as before: order ' : 'The tagged fish is netted out. The rest are scattered just now: order ') + o.phi.toFixed(2) : o.phi > 0.6 ? 'The school swims as one: order ' + o.phi.toFixed(2) : o.phi > 0.4 ? 'The school is only loosely together: order ' + o.phi.toFixed(2) : 'The school has broken up: order ' + o.phi.toFixed(2),
      'order 1: all point the same way, 0: every way · drag the net to the tagged fish');
  }

  /* ---------------- draw the boundary ---------------- */
  function boundBox(S, which) {
    const zw = surfaceZ(S);
    switch (which) {
      case 'fish': { const fsh = S.fish.find(f => f.tag) || S.fish[0], c = fsh ? fsh.p : [0, 0, 0.18]; return [[c[0] - 0.026, c[1] - 0.013, c[2] - 0.014], [c[0] + 0.026, c[1] + 0.013, c[2] + 0.014]]; }
      case 'filter': return [[0.252, -0.105, 0.105], [0.412, 0.065, 0.405]];
      case 'water': return [[X0, Y0, 0.006], [X1, Y1, zw]];
      case 'tank': return [[-0.35, -0.175, -0.002], [0.43, 0.175, 0.470]];
      default: return [[-1.0, -0.80, -0.80], [1.0, 0.95, 0.80]];
    }
  }
  const BVIEW = { fish: 0.075, plants: 0, filter: 0.1, water: 0, tank: 0, room: 0 };
  function viewBox(S, w, nar) { const [a, b] = boundBox(S, w); if (nar && w === 'fish') return [[a[0] - 0.034, a[1], a[2] - 0.02], [b[0] + 0.034, b[1], b[2] + 0.02]]; if (nar && w !== 'room' && w !== 'filter') return [[-0.44, -0.24, 0.02], [0.46, 0.0, 0.41]]; if (w === 'fish') return [[a[0] - 0.062, a[1], a[2] - 0.022], [b[0] + 0.062, b[1], b[2] + 0.022]]; if (w === 'filter') return [[a[0] - 0.18, a[1], a[2] - 0.02], [b[0] + 0.18, b[1], b[2] + 0.03]]; if (w === 'room') return (nar ? [[-1.62, -0.5, -0.95], [1.62, 0.5, 1.05]] : [[-1.24, -0.5, -0.60], [1.24, 0.5, 0.78]]); return [[-0.52, -0.24, 0.02], [0.60, 0.0, 0.41]]; }
  /* four walls for the largest boundary: a floor, a window with the evening in it, a door, a shelf of books */
  function realRoom(K) {
    const g = K.group(), x = 1.0, y = 0.95, z0 = -0.80, z1 = 0.80, w = K.mat('plaster', { color: '#E9E4D6' }), W = K.mat('ceramic', { color: '#F6F4EE' }); K.box([2 * x, 1.8, 0.02], 'wood', { in: g, at: [0, 0.05, z0 - 0.01], bevel: 0, m: { color: '#C9A67E' } }); K.box([2 * x, 0.02, z1 - z0], w, { in: g, at: [0, y + 0.01, (z0 + z1) / 2], bevel: 0 }); [-1, 1].forEach(q => K.box([0.02, 1.8, z1 - z0], w, { in: g, at: [q * (x + 0.01), 0.05, (z0 + z1) / 2], bevel: 0 }));
    K.box([2 * x, 0.014, 0.09], W, { in: g, at: [0, y - 0.008, z0 + 0.045] }); const s = K.screen(0.62, 0.56, { in: g, at: [-0.62, y - 0.004, 0.40], rot: [Math.PI / 2, 0, 0], px: 512 }); s.paint('w', (c, a, b) => { const q = c.createLinearGradient(0, 0, 0, b); q.addColorStop(0, '#8FC4EE'); q.addColorStop(0.7, '#E4F1F7'); q.addColorStop(0.71, '#86AE74'); q.addColorStop(1, '#5F8E56'); c.fillStyle = q; c.fillRect(0, 0, a, b); }); [[0.70, 0.03, 0, -0.295], [0.70, 0.03, 0, 0.295], [0.03, 0.62, -0.325, 0], [0.03, 0.62, 0.325, 0], [0.022, 0.56, 0, 0]].forEach(([a, b, c, d]) => K.box([a, 0.03, b], W, { in: g, at: [-0.62 + c, y - 0.012, 0.40 + d] }));
    K.box([0.42, 0.03, 1.45], 'wood', { in: g, at: [0.74, y - 0.012, z0 + 0.725], m: { color: '#A9784A' }, bevel: 0.006 }); [0.36, -0.30].forEach(q => K.box([0.29, 0.012, 0.48], 'wood', { in: g, at: [0.74, y - 0.030, z0 + 0.725 + q], m: { color: '#B98757' }, bevel: 0.004 })); K.sphere(0.020, 'brass', { in: g, at: [0.575, y - 0.055, z0 + 0.70] });
    { const sb = '#8A5E3A'; K.box([1.30, 0.60, 0.030], 'wood', { in: g, at: [0.03, -0.04, -0.016], m: { color: '#B07C4C' }, bevel: 0.005 }); K.box([1.24, 0.54, 0.50], 'wood', { in: g, at: [0.03, -0.03, -0.285], m: { color: sb }, bevel: 0.006 }); [-0.42, 0, 0.42].forEach(u => { K.box([0.39, 0.014, 0.44], 'wood', { in: g, at: [0.03 + u, -0.305, -0.285], m: { color: '#A87446' }, bevel: 0.005 }); K.sphere(0.013, 'brass', { in: g, at: [0.03 + u + 0.15, -0.320, -0.20] }); }); [[-0.55, -0.24], [0.61, -0.24], [-0.55, 0.18], [0.61, 0.18]].forEach(([a, b]) => K.cyl(0.022, 0.27, 'wood', { in: g, at: [a, b, z0], m: { color: '#6E4A2C' } })); K.box([1.5, 1.0, 0.012], 'cloth', { in: g, at: [0, -0.15, z0 + 0.006], m: { color: '#8C4A44', roughness: 1 }, bevel: 0.004 }); }
    [0.06, 0.36].forEach((z, k) => { K.box([0.62, 0.16, 0.018], 'wood', { in: g, at: [0.08, y - 0.08, z] }); const c = ['#B5483A', '#2F6FA8', '#D9A83C', '#4B8A5A', '#7A4E8C', '#E3DCCB']; let u = -0.20; for (let i = 0; i < 11; i++) { const t = 0.026 + 0.014 * ((i * 7) % 3) / 2, h = 0.15 + 0.05 * ((i * 5) % 4) / 3; K.box([t, 0.11, h], 'paper', { in: g, at: [0.08 + u + t / 2, y - 0.08, z + 0.009 + h / 2], m: { color: c[(i + k) % 6] }, bevel: 0.002 }); u += t + 0.003; } }); const dl = K.group({ in: g, at: ROOM_DIAL }); K.cyl(0.070, 0.022, 'aluminium', { in: dl, dir: [0, -1, 0] }); const fc = K.screen(0.128, 0.128, { in: dl, at: [0, -0.0235, 0], rot: [Math.PI / 2, 0, 0], px: 256, clear: true }); g.warm = v => fc.paint(v.toFixed(1), (c, a, b) => { c.clearRect(0, 0, a, b); c.fillStyle = '#FBF8EF'; c.beginPath(); c.arc(a / 2, b / 2, a * 0.48, 0, TAU); c.fill(); c.strokeStyle = '#33404E'; for (let i = 0; i <= 10; i++) { const q = -2.36 + i * 0.472, m = i % 5 ? 0.38 : 0.33; c.lineWidth = i % 5 ? 3 : 6; c.beginPath(); c.moveTo(a / 2 + Math.sin(q) * a * m, b / 2 - Math.cos(q) * a * m); c.lineTo(a / 2 + Math.sin(q) * a * 0.43, b / 2 - Math.cos(q) * a * 0.43); c.stroke(); } const q = -2.36 + clamp((v - 18) / 10, 0, 1) * 4.72; c.strokeStyle = '#D8432A'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(a / 2, b / 2); c.lineTo(a / 2 + Math.sin(q) * a * 0.34, b / 2 - Math.cos(q) * a * 0.34); c.stroke(); }); g.visible = false; return g;
  }
  function drawBoundary(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, nar = g.w < K0.NARROW, fit = fitOf(p), col = fit === 'good' ? '#4ADE80' : fit === 'partial' ? '#C4A6FF' : '#FF6F85';
    if (!S.bv || !S.dragOn) S.bv = p.bound;
    const sc = G.scene(S, 'bound' + p.plants, K => {
      const T = K.T, up = buildTank(K, S, 'boundary'), un = new T.CylinderGeometry(1, 1, 1, 14).rotateX(Math.PI / 2), em = new T.MeshBasicMaterial({ color: '#4ADE80', toneMapped: false }), ed = K.swarm(12, un, em, { cast: false }), cn = K.swarm(8, new T.SphereGeometry(1, 14, 10), em, { cast: false }), fm = new T.MeshBasicMaterial({ color: '#4ADE80', transparent: true, opacity: 0.055, depthWrite: false, side: T.DoubleSide, toneMapped: false }), bx = K.mesh(new T.BoxGeometry(1, 1, 1), fm, { cast: false, order: 6 });
      const ai = [...Array(7)].map(() => K.arrow('#5CE58B', 1)), ao = [...Array(7)].map(() => K.arrow('#FFA548', 1)); [...ai, ...ao].forEach(a => a.children.forEach(m => { m.castShadow = false; m.renderOrder = 7; m.material.transparent = true; m.material.depthTest = false; })); const rm = realRoom(K), QX = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 2), QY = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI / 2);
      return s => { const bn = up(s), B = liveBox(s), [a, b] = B, c = a.map((v, i) => (v + b[i]) / 2), d = a.map((v, i) => b[i] - v), sz = Math.max(d[0], d[2]), r = sz * 0.0042, ft = fitOf(s.p), cl = ft === 'good' ? '#4ADE80' : ft === 'partial' ? '#C4A6FF' : '#FF6F85'; if (s.ta <= 0) { em.color.set('#C9D6EA'); fm.color.set('#C9D6EA'); } else { em.color.set(cl); fm.color.set(cl); } bx.position.set(c[0], c[1], c[2]); bx.scale.set(d[0], d[1], d[2]);
        let k = 0; [[1, 2], [0, 2], [0, 1]].forEach(([u, v], ax) => { for (const i of [0, 1]) for (const j of [0, 1]) { const q = c.slice(); q[u] = i ? b[u] : a[u]; q[v] = j ? b[v] : a[v]; ed.at(k++, q[0], q[1], q[2], [r, r, d[ax]].map((z, w) => w === 2 ? z : r), ax === 0 ? QX : ax === 1 ? QY : undefined); } }); ed.done(); for (let i = 0; i < 8; i++) cn.at(i, i & 1 ? b[0] : a[0], i & 2 ? b[1] : a[1], i & 4 ? b[2] : a[2], r * 1.0); cn.done();
        rm.visible = s.bv === 'room'; bn.bench.visible = s.bv !== 'room'; rm.warm(22 + s.roomUp); const R = crossings(s, B), L = R.len; [[R.inn, ai, a[0], -1], [R.out, ao, b[0], 1]].forEach(([l, A, x, sg]) => A.forEach((w, i) => { const e = l[i]; if (!e) { w.set([0, 0, 0], [0, 0, 0]); return; } const pulse = 0.10 * L * ((s.ta * 0.8 + i * 0.3) % 1), th = L * (0.040 + 0.035 * e.k); w.scale.setScalar(1); const p0 = sg < 0 ? [x - L * 0.72 + pulse, e.y, e.z] : [x - L * 0.32 + pulse, e.y, e.z], p1 = sg < 0 ? [x + L * 0.22 + pulse, e.y, e.z] : [x + L * 0.62 + pulse, e.y, e.z]; fatArrow(w, p0, p1, th); })); };
    }, { focus: [0, -0.05, 0.15], radius: 0.62, frame: viewBox(S, S.bv), frameN: viewBox(S, S.bv, true), view: { theta: -1.5708, phi: S.bv === 'room' ? 0.24 : 0.16 } });
    // the home view is taken from where the tagged fish is now, and then travels with it
    const tf = S.bv === 'fish' ? S.fish.find(q => q.tag) || S.fish[0] : null; if (!tf) S.bvAt = null; else if (!S.bvAt) { S.bvAt = tf.p.slice(); S.bvN = (S.bvN || 0) + 1; }
    const vb = 'b:' + S.bv + (tf ? S.bvN : ''); if (sc && sc.o.id !== vb) { sc.o.id = vb; sc.o.frame = viewBox(S, S.bv); sc.o.frameN = viewBox(S, S.bv, true); sc.o.view = { theta: -1.5708, phi: S.bv === 'room' ? 0.24 : S.bv === 'fish' ? 0.10 : 0.16 }; }
    glide(S, g, sc, () => G.draw(g, S, sc, { bg: BG }));
    if (tf) { const w = S.bvAt, mv = l => { for (let i = 0; i < 3; i++) l[i] += tf.p[i] - w[i]; }; S.cam.target = S.cam.target.slice(); mv(S.cam.target); if (S.gl) { mv(S.gl.a.t); mv(S.gl.b.t); } if (S.cam.home && S.cam.home.target) { S.cam.home.target = S.cam.home.target.slice(); mv(S.cam.home.target); } S.bvAt = tf.p.slice(); }   // the camera swims with it
    const B = liveBox(S), R = crossings(S, B), Lb = [], f1 = v => fmtN(v), short = q => q;
    if (!S.dragOn) { R.inn.forEach(e => Lb.push({ q: e.q, at: [B[0][0] - R.len * 0.62, e.y, e.z], text: short(e.q) + ' in ' + f1(e.v) + ' ' + e.unit, side: 'l', colour: '#8DF0AE' })); R.out.forEach(e => Lb.push({ q: e.q, at: [B[1][0] + R.len * 0.62, e.y, e.z], text: short(e.q) + ' out ' + f1(e.v) + ' ' + e.unit, side: 'r', colour: '#FFC07A' })); }
    const hc = [B[1][0], B[0][1], B[1][2]], hq = G.at(S, hc); if (hq.ok) G.handle(g, S, hc, 'bound'); { const K1 = KEYFLOW[p.question], rk = q => { const i = K1.findIndex(k => q.q === k); return i < 0 ? 9 : i; }; if (nar) { Lb.sort((a, b) => rk(a) - rk(b)); if (S.bv !== 'fish') { const k = Lb.filter(q => rk(q) < 9); if (k.length) { Lb.length = 0; k.forEach(q => Lb.push(q)); } } Lb.length = Math.min(Lb.length, S.bv === 'fish' ? (p.question === 'food' ? 4 : 3) : 5); } if (S.bv === 'room') Lb.push({ at: ROOM_DIAL, r: 8, text: 'room ' + (S.roomUp >= 0 ? '+' : '−') + Math.abs(S.roomUp).toFixed(1) + ' °C', sub: nar ? null : 'warmer than without the tank', side: 't', colour: '#FFC07A' }); G.labels(g, S, Lb); }
    const Qs = { dawn: 'why do fish gasp at dawn?', ammonia: 'where does the ammonia go?', level: 'why does the water level drop?', food: 'what does one fish use?', warm: 'why is the room warmer?' }[p.question];
    if (S.ta <= 0) K0.header(g, 'Your question: “' + Qs + '”', 'a boundary is a line you choose · the box shows one round ' + BOUND_NAME[p.bound] + ' · drag the gold ring to move it');
    else if (fit === 'good') { const h = S.tally && S.tally.b === p.bound ? S.tally.h : 0, dW = S.wAvg - ROOM_UA * S.roomUp; K0.header(g, !flowing(S) ? 'The right line, but nothing crosses it now' : h < 0.3 ? 'Counting what crosses this line…' : (nar ? '' : 'Counted ') + (nar ? h.toFixed(0) + ' h: ' : 'in ' + h.toFixed(0) + (h < 1.5 ? ' hour: ' : ' hours: ')) + tallySay(S), !flowing(S) ? STOPPED[p.question] : nar ? '“' + Qs + '”' : p.question === 'warm' ? (dW > 1.5 ? 'more comes in than leaks out, so the room is warming' : dW < -1.5 ? 'more leaks out than comes in, so the room is cooling' : 'as much leaks out as comes in, so the room holds steady') : p.question === 'dawn' ? 'O₂ in the water: ' + S.tank.y[O2].toFixed(1) + ' mg/L' + (S.tank.y[O2] < 3 ? ' · the fish are gasping' : ' and ' + (S.tank.flux.o2make + S.tank.flux.exO2 < S.tank.flux.o2use ? 'falling' : 'rising')) : 'this boundary fits your question: “' + Qs + '”'); }
    else if (nar) K0.header(g, 'Round ' + BOUND_NAME[p.bound] + (fit === 'partial' ? ': only part of the answer' : ': no answer here'), '“' + Qs + '”');
    else K0.header(g, 'A boundary round ' + BOUND_NAME[p.bound] + (fit === 'partial' ? ' only partly answers: ' : ' cannot answer: ') + '“' + Qs + '”', FIT[p.question].say[fit] + ' Drag the gold ring out or in.'); void col;
  }
  /* the flows that answer each question: on a small stage they are named first */
  const KEYFLOW = { dawn: ['O₂', 'CO₂', 'light', 'food'], ammonia: ['ammonia', 'nitrate', 'O₂', 'nitrogen'], level: ['water', 'water vapour'], food: ['food', 'O₂', 'CO₂', 'heat', 'ammonia', 'faeces'], warm: ['electricity', 'heat', 'light'] };
  const ROOM_DIAL = [0.36, 0.90, 0.62];
  /* an arrow whose thickness may change every frame */
  function fatArrow(g, a, b, r) { const [sh, hd] = g.children, L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), hl = r * 2.6; g.visible = L > 1e-6; g.position.set(a[0], a[1], a[2]); g.quaternion.setFromUnitVectors(new window.GL3.T.Vector3(0, 0, 1), new window.GL3.T.Vector3((b[0] - a[0]) / L, (b[1] - a[1]) / L, (b[2] - a[2]) / L)); sh.scale.set(r * 0.5, r * 0.5, L - hl); hd.scale.set(r * 0.45, r * 0.45, hl / 6.5); hd.position.z = L - hl / 2; }
  /* the box between the chosen boundary and the one it is being dragged toward */
  function liveBox(S) { const i = BOUNDS.indexOf(S.p.bound), u = clamp((S.dragAcc || 0) / 55, -1, 1) * 0.5, j = clamp(i + Math.sign(u), 0, BOUNDS.length - 1), a = boundBox(S, BOUNDS[i]); if (!S.dragOn || !u || j === i) return a; const b = boundBox(S, BOUNDS[j]), k = Math.abs(u); return a.map((q, m) => q.map((v, n) => v + (b[m][n] - v) * k)); }
  /* what crosses, laid out up the two sides of the box */
  function crossings(S, B) {
    const rows = ledger(S).filter(q => S.p.bound !== 'fish' || S.p.question === 'food' || (q.q !== 'faeces' && q.q !== 'heat')), len = clamp((B[1][0] - B[0][0]) * 0.34, 0.012, 0.14) * (S.p.bound === 'room' ? 2.6 : S.p.bound === 'fish' ? 1.1 : 1), y = B[0][1] + (B[1][1] - B[0][1]) * 0.12, mk = (l, get) => { const n = l.length; return l.map((r, i) => ({ q: r.q, unit: r.unit, v: get(r), y, z: B[1][2] - (B[1][2] - B[0][2]) * ((i + 0.5) / n * 0.92 + 0.04), k: clamp(0.3 + 0.25 * Math.log10(1 + get(r) * 4), 0.25, 1) })); };
    return { inn: mk(rows.filter(r => r.inn > 1e-4), r => r.inn), out: mk(rows.filter(r => r.out > 1e-4), r => r.out), len };
  }
  /* when the home view changes the camera travels to it, instead of jumping */
  function glide(S, g, sc, draw) {
    const c = S.cam, was = { fit: c._fit, th: c.theta, ph: c.phi, d: c.dist, t: c.target.slice() }; draw(); if (!sc) return;
    if (was.fit && c._fit !== was.fit) S.gl = { k: 0, a: was, b: { th: c.theta, ph: c.phi, d: c.dist, t: c.target.slice() } };
    if (S.gl) { const G = S.gl; G.k = Math.min(1, G.k + 0.05); const e = G.k * G.k * (3 - 2 * G.k), m = (a, b) => a + (b - a) * e; c.theta = m(G.a.th, G.b.th); c.phi = m(G.a.ph, G.b.ph); c.dist = Math.exp(m(Math.log(G.a.d), Math.log(G.b.d))); c.target = G.a.t.map((v, i) => m(v, G.b.t[i])); if (G.k >= 1) S.gl = null; draw(); }
  }

  /* ---------------- open, closed, sealed ---------------- */
  function drawSealed(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, nar = g.w < K0.NARROW, V = [S.openJar, S.sphere, S.dark];
    const sc = G.scene(S, 'sealed' + p.shrimp, K => {
      const T = K.T, A = window.A3_6A, bench = K.lab({ w: 1.2, d: 0.7, top: 'wood', turn: 1.2 });
      // the window: a painted frame, sky and trees beyond it, and a roller blind on a cord
      const wx = -0.105, wy = 0.235, ww = 0.44, wh = 0.40, fr = K.mat('ceramic', { color: '#F4F2EC' }), sky = K.screen(ww, wh, { at: [wx, wy + 0.012, wh / 2 + 0.03], rot: [Math.PI / 2, 0, 0], px: 1024 });
      [[ww + 0.05, 0.034, wx, 0.018], [ww + 0.05, 0.030, wx, wh + 0.042]].forEach(q => K.box([q[0], 0.035, q[1]], fr, { at: [q[2], wy, q[3]] })); [wx - ww / 2 - 0.010, wx, wx + ww / 2 + 0.010].forEach((x, i) => K.box([i === 1 ? 0.014 : 0.026, 0.030, wh + 0.03], fr, { at: [x, wy, wh / 2 + 0.03] })); K.box([ww, 0.022, 0.012], fr, { at: [wx, wy, wh * 0.52] }); K.box([ww + 0.09, 0.075, 0.014], fr, { at: [wx, wy - 0.022, 0.007] });
      const bl = K.plane(ww + 0.012, 1, 'paper', { at: [wx, wy - 0.022, 0], rot: [Math.PI / 2, 0, 0], m: { color: '#D8C7A2', side: T.DoubleSide, emissive: '#C79A50', emissiveIntensity: 0.12 } }), bar = K.rod([wx - ww / 2 - 0.008, wy - 0.024, 0], [wx + ww / 2 + 0.008, wy - 0.024, 0], 0.006, 'wood'); K.rod([wx - ww / 2 - 0.012, wy - 0.022, wh + 0.055], [wx + ww / 2 + 0.012, wy - 0.022, wh + 0.055], 0.014, 'paper', { m: { color: '#CBB88E' } }); const cord = K.rod([0, 0, 0], [0, 0, 1], 0.0012, 'paper'), knob = K.sphere(0.0075, 'wood');
      // the cupboard: pine, its door ajar, so that we can look into the dark
      const cx = GLOBES[2], cw = 0.205, cd = 0.23, ch = 0.245, wd = K.mat('wood', { color: '#B98A5C' }), dk = K.mat('wood', { color: '#4A3524' }); K.box([cw, cd, 0.012], wd, { at: [cx, 0.02, 0.006] }); K.box([cw + 0.014, cd + 0.012, 0.014], wd, { at: [cx, 0.02, ch] }); [-1, 1].forEach(q => K.box([0.012, cd, ch], wd, { at: [cx + q * (cw / 2 - 0.006), 0.02, ch / 2] })); K.box([cw - 0.02, 0.008, ch - 0.02], dk, { at: [cx, 0.128, ch / 2] }); const dr = K.group({ at: [cx + cw / 2, 0.02 - cd / 2, 0], rot: [0, 0, 1.25] }); K.box([cw, 0.012, ch - 0.004], wd, { in: dr, at: [-cw / 2, -0.006, ch / 2] }); K.box([cw - 0.06, 0.004, ch - 0.07], wd, { in: dr, at: [-cw / 2, -0.013, ch / 2], bevel: 0.0015 }); K.sphere(0.008, 'brass', { in: dr, at: [-cw + 0.022, -0.020, ch / 2] }); const shade = K.box([cw - 0.026, cd - 0.02, ch - 0.02], new T.MeshBasicMaterial({ color: '#070504', transparent: true, opacity: 0.13, depthWrite: false }), { at: [cx, 0.015, ch / 2 + 0.004], bevel: 0, cast: false, receive: false, order: 6 }); void shade;
      // three identical globes: one open at the neck, two with the glass melted shut
      const r = A.rng(17), globes = GLOBES.map((x, i) => {
        const c = [x, 0, GZ], gg = K.group({ at: c }), zw = SPH_R - SPH_AIR_H, th0 = i === 0 ? 0.42 : 0.0, prof = []; for (let k = 0; k <= 60; k++) { const a = Math.PI - k / 60 * (Math.PI - th0); prof.push([Math.sin(a) * SPH_R, Math.cos(a) * SPH_R]); } if (i === 0) prof.push([SPH_R * 0.40, SPH_R * 0.955], [SPH_R * 0.40, SPH_R * 1.10], [SPH_R * 0.45, SPH_R * 1.14]); else prof.push([0, SPH_R]); K.lathe(prof, 'glass', { in: gg, order: 5, m: { opacity: 0.07 }, seg: 96 }); K.lathe(prof.map(q => [q[0] * 0.982, q[1] * 0.982]), 'glass', { in: gg, order: 4, m: { opacity: 0.02 }, seg: 96 }); if (i) K.lathe([[0.0105, -0.003], [0.008, 0.002], [0.0045, 0.008], [0.0025, 0.014], [0, 0.0165]], 'glass', { in: gg, at: [0, 0, SPH_R], order: 5, m: { opacity: 0.35 } });
        K.lathe([[0.020, -0.004], [0.050, -0.004], [0.052, 0.004], [0.043, 0.013], [0.036, 0.013]], 'wood', { at: [x, 0, 0.004], m: { color: '#5A3B22' } });
        const wp = [[0, -SPH_R * 0.975]]; for (let k = 1; k <= 40; k++) { const z = lerp1(-SPH_R * 0.975, zw, k / 40); wp.push([Math.sqrt(Math.max(0, Math.pow(SPH_R * 0.975, 2) - z * z)), z]); } wp.push([0, zw]); const wt = K.lathe(wp, 'liquid', { in: gg, order: 3, seg: 80, m: { color: '#7CCBD0', opacity: 0.22, side: T.FrontSide } }), sf = K.mesh(new T.CircleGeometry(Math.sqrt(SPH_R * SPH_R * 0.95 - zw * zw), 64), 'liquid', { in: gg, at: [0, 0, zw], order: 4, m: { opacity: 0.30, color: '#D9F6FA', side: T.DoubleSide, userData: { rim: 0.2 } } }); void sf;
        const nP = 260, peb = K.swarm(nP, new T.IcosahedronGeometry(1, 1), 'matt', { in: gg, m: { color: '#FFFFFF' } }), Q = new T.Quaternion(), e = new T.Euler(), pc = ['#CDBB98', '#8A7B66', '#E9E0CC', '#6C6255', '#A9977A']; for (let k = 0; k < nP; k++) { const a = r() * TAU, q = Math.sqrt(r()) * 0.052, z = -Math.sqrt(Math.max(0, Math.pow(SPH_R * 0.955, 2) - q * q)) + r() * (0.018 - 0.18 * q), s0 = 0.0026 + r() * 0.003; Q.setFromEuler(e.set(r() * 6, r() * 6, r() * 6)); peb.at(k, Math.cos(a) * q, Math.sin(a) * q, z, [s0, s0 * 0.8, s0 * 0.65], Q); peb.tint(k, pc[k % 5]); } peb.done();
        // a dead sea-fan branch, the perch the algae grow on
        const tw = K.mat('matt', { color: '#7A4A3E', roughness: 0.8 }), tips = [], limb = (p0, d0, l, w, n) => { const p1 = p0.map((v, k) => v + d0[k] * l); K.tube([p0, p0.map((v, k) => (v + p1[k]) / 2 + (k === 0 ? 0.002 : 0)), p1], w, tw, { in: gg, steps: 10, seg: 8 }); for (let k = 0; k < 4; k++) tips.push(p0.map((v, j) => v + (p1[j] - v) * (k + 1) / 4)); if (n) [-1, 1].forEach(s2 => { const a = s2 * (0.42 + r() * 0.3), dx = d0[0] * Math.cos(a) + d0[2] * Math.sin(a), dz = d0[2] * Math.cos(a) - d0[0] * Math.sin(a); limb(p1, [dx, (r() - 0.5) * 0.5, dz], l * 0.72, w * 0.68, n - 1); }); }; limb([0, 0.008, -0.060], [0.06, 0, 1], 0.034, 0.0024, 3);
        const na = 420, al = K.swarm(na, new T.ConeGeometry(0.00075, 0.0085, 5).translate(0, 0.004, 0), 'leaf', { in: gg, m: { color: '#FFFFFF' } }), AP = []; for (let k = 0; k < na; k++) { const t0 = tips[Math.floor(r() * tips.length)]; Q.setFromEuler(e.set(r() * 6, r() * 6, r() * 6)); AP.push([t0.slice(), Q.clone(), 0.6 + r() * 0.8, r()]); al.tint(k, r() < 0.5 ? '#4E9A2E' : '#86C23E'); }
        const sh = A.shrimpSwarm(K, 10, 0.021), bb = K.swarm(24, 0.0012, 'glass', { in: gg, m: { opacity: 0.6 }, seg: 8, order: 3 }); return { wt, al, AP, sh, bb, tips };
      });
      const rays = K.beam('#FFE9A8', 0.055, { add: true }); rays.set([-0.26, 0.21, 0.33], [-0.06, -0.10, 0.03]); const ray2 = K.beam('#FFE9A8', 0.055, { add: true }); ray2.set([-0.06, 0.21, 0.33], [0.09, -0.06, 0.03]);
      const PALE = new T.Color(1.1, 10, 12), LIVE = new T.Color(1, 1, 1), M = GLOBES.map((x, i) => window.A3_6A.bigMeter(K, 'MODEL: CARBON', { at: [x, -0.200, 0], w: 0.130, h: 0.050, tilt: 0.95 })), dim = K.lamp('#CFE0FF', 0.05, { at: [cx - 0.01, -0.13, 0.15], range: 0.35 }), sun = K.lamp('#FFF2D0', 0, { at: [-0.10, 0.17, 0.30], range: 1.2 });
      return s => {
        const day = dayOf(s), k = s.p.window / 400, op = Math.sqrt(clamp(k, 0, 1)), zb = 0.035 + wh * (1 - op) + (op > 0.995 ? 0 : 0), z1 = wh + 0.05; const hB = Math.max(0.02, z1 - (0.035 + wh * op)), zlo = z1 - hB; bl.scale.y = hB; bl.position.z = z1 - hB / 2; bar.position.z = zlo; void zb;
        cord.position.set(wx + 0.15, wy - 0.032, zlo - 0.055); cord.scale.z = 0.055; knob.position.set(wx + 0.15, wy - 0.032, zlo - 0.060);
        sky.paint(Math.round(day * 30), (x, w, h) => { const q = x.createLinearGradient(0, 0, 0, h), m = (a, b) => A.mix(a, b, day); q.addColorStop(0, m('#070C1C', '#5AA6E6')); q.addColorStop(0.62, m('#101A30', '#CFE9F8')); q.addColorStop(0.63, m('#0A1210', '#7FAE6C')); q.addColorStop(1, m('#050A08', '#4F8248')); x.fillStyle = q; x.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { x.fillStyle = m('#07100C', i % 2 ? '#5E9A54' : '#79B268'); x.beginPath(); x.arc(i * w / 25, h * (0.66 + 0.05 * Math.sin(i * 3)), w * (0.035 + 0.02 * Math.sin(i * 7)), 0, TAU); x.fill(); } if (day > 0.5) { const s2 = x.createRadialGradient(w * 0.3, h * 0.16, 0, w * 0.3, h * 0.16, w * 0.22); s2.addColorStop(0, 'rgba(255,252,230,1)'); s2.addColorStop(0.2, 'rgba(255,248,210,.8)'); s2.addColorStop(1, 'rgba(255,248,210,0)'); x.fillStyle = s2; x.fillRect(0, 0, w, h); } });
        const on = day * op; bench.wall.material.color.setScalar(0.10 + 0.85 * day); K.sc.scene.environmentIntensity = 0.16 + 0.42 * day; K.sc.sun.intensity = 0.4 + 1.9 * day; sun.intensity = 0.5 * on; rays.power(0.13 * on); ray2.power(0.13 * on);
        [s.openJar, s.sphere, s.dark].forEach((v, i) => { const G1 = globes[i], a = v.y[AC], u = clamp(a / 40, 0, 1.4), live = Math.round(v.y[NF]), C = MODEL.carbon(v), c0 = [s.c0.open, s.c0.win, s.c0.dark][i], d = C - c0; G1.wt.material.color.set(A.mix('#7CCBD0', '#6FA83A', clamp((a - 12) / 50, 0, 1))); G1.wt.material.opacity = 0.20 + 0.25 * clamp((a - 12) / 60, 0, 1); const na = Math.round(clamp(0.12 * Math.min(1, a / 3) + 0.88 * a / 45, 0, 1) * G1.AP.length); for (let j = 0; j < na; j++) { const q = G1.AP[j]; G1.al.at(j, q[0][0], q[0][1], q[0][2], q[2] * (0.6 + 0.5 * u), q[1]); } G1.al.done(na);
          const L = s.shr[['open', 'win', 'dark'][i]]; L.forEach((q, j) => { if (j < 10) G1.sh.pose(j, q.p, q.dead ? [Math.cos(j * 2.6 + 0.3), 0.35 * Math.sin(j * 2.1), 0] : [q.v[0] || 0.01, q.v[1], q.v[2]], q.dead ? 2.2 : 0); G1.sh.tint(j, q.dead ? PALE : LIVE); }); G1.sh.done(Math.min(10, L.length)); const nb = v.flux.lightW > 0.02 && v.y[O2] > 7 ? 14 : 0; for (let j = 0; j < nb; j++) { const t0 = G1.tips[(j * 7) % G1.tips.length], w = (j * 0.37 + s.ta * 0.35) % 1; G1.bb.at(j, t0[0], t0[1], t0[2] + w * Math.max(0, SPH_R - SPH_AIR_H - t0[2]), 0.6 + 0.6 * w); } G1.bb.done(nb);
          M[i].show(Math.abs(d) < 0.005 ? '0.00' : (d > 0 ? '+' : '−') + Math.abs(d).toFixed(Math.abs(d) < 10 ? 2 : 1), 'mg', i ? '#7CF0B0' : '#FFB27A'); void live; });
      };
    }, { focus: [0, 0, 0.1], radius: 0.5, light: [-0.75, -0.55, 1.0], frame: [[-0.335, -0.21, 0], [0.335, 0.0, 0.305]], view: { theta: -1.5708, phi: 0.24 } });
    phone(sc, nar, -0.285, 0.30, 0.30); G.draw(g, S, sc, { bg: BG });
    const z1 = 0.45, op = Math.sqrt(clamp(p.window / 400, 0, 1)), zlo = z1 - Math.max(0.02, z1 - (0.035 + 0.40 * op)), kp = [0.045, 0.203, zlo - 0.06]; G.handle(g, S, kp, 'blind');
    const names = ['open to the air', 'sealed, in the window', 'sealed, in the cupboard'], al = V.map(v => Math.round(v.y[NF]));
    G.labels(g, S, V.map((v, i) => ({ at: [GLOBES[i] + 0.012, -0.01, GZ + SPH_R * 0.97], text: nar ? names[i].split(',')[0] : names[i], sub: al[i] < p.shrimp ? (al[i] ? al[i] + ' of ' + p.shrimp + ' alive' : p.shrimp === 1 ? 'dead' : 'all ' + p.shrimp + ' dead') + (nar ? '' : ' · O₂ ' + v.y[O2].toFixed(1) + ' mg/L') : nar ? 'O₂ ' + v.y[O2].toFixed(1) : 'O₂ ' + v.y[O2].toFixed(1) + ' mg/L · ' + al[i] + ' shrimp', side: 't', colour: ['#FFC79A', '#FFE08A', '#B9C4DA'][i] })).concat(nar ? [] : [{ at: [0.045, 0.2, zlo - 0.05], r: 10, text: 'blind ' + (p.window / 4).toFixed(0) + ' % open', side: 'r' }]));
    const dO = MODEL.carbon(S.openJar) - S.c0.open, deadD = p.shrimp > 0 && al[2] < 1, gone = p.shrimp > 0 ? al.filter(v => v < 1).length : 0;
    const days = (S.hours - S.t0h) / 24, oD = S.dark.y[O2];
    K0.header(g, S.die.some(D => D.gone === 'Hot' || D.gone === 'Cold') ? (() => { const k = S.die.some(D => D.gone === 'Cold') ? 'Cold' : 'Hot', I = S.die.map((D, i) => D.gone === k ? i : -1).filter(i => i >= 0); return 'Every shrimp in ' + (I.length > 2 ? 'all three globes' : listOf(I.map(i => GLOBE[i]))) + ' has died: the water was too ' + k.toLowerCase() + ', ' + S.die[I[0]].T.toFixed(1) + ' °C'; })() : S.die[0].gone === 'Food' && al[1] >= 1 && dO < -0.5 ? 'The open globe lost ' + Math.abs(dO).toFixed(0) + ' mg of carbon to the air. Its algae ran out and its shrimp starved' : gone > 1 ? 'Every shrimp has died in ' + (gone === 3 ? 'all three globes' : 'two globes') + (S.die.every(D => !D.gone || D.gone === 'Food') ? ': they ran out of algae to eat' : S.die.every(D => !D.gone || D.gone === 'Air') ? ': the water ran out of oxygen' : '') : deadD ? 'In the dark every shrimp has died, yet not one atom of carbon has left the glass' : days > 5 && oD < S.sphere.y[O2] - 1.5 ? 'With no light, the O₂ in the dark globe has fallen to ' + oD.toFixed(1) + ' mg/L. No carbon has left either sealed globe' : Math.abs(dO) > 0.1 ? 'The open globe has ' + (dO < 0 ? 'lost ' : 'gained ') + Math.abs(dO).toFixed(2) + ' mg of carbon. The sealed globes have lost none' : 'Three globes, each with ' + S.c0.win.toFixed(0) + ' mg of carbon: one open, two melted shut',
      'day ' + days.toFixed(0) + ' since sealing · carbon counted by the model · drag the ring to work the blind');
  }
  const lerp1 = (a, b, t) => a + (b - a) * t;

  /* ---------------- follow an atom and a joule ---------------- */
  function drawTrace(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, nar = g.w < K0.NARROW, kind = S.trKind || p.tracer, cols = kind === 'carbon' ? CP_COL : EP_COL, names = kind === 'carbon' ? CP_NAME : EP_NAME, D = S.drop || (S.drop = { x: -0.02, z: 0.385 });
    const sc = G.scene(S, 'trace' + p.plants, K => {
      const T = K.T, up = buildTank(K, S, 'trace'), n = 40, dots = K.swarm(n, 0.0040, 'glow', { m: { color: '#FFFFFF' }, seg: 16, cast: false, order: 6 }), gl = [...Array(n)].map(() => K.glow('#FFFFFF', 0.034, { at: [0, 0, 0], alpha: 0.8 })), tr = [...Array(n)].map(() => K.track(26, '#FFFFFF', { alpha: 0.6 }));
      // tweezers holding a flake of tagged food; or, for joules, a shutter knob under the lamp
      const tz = K.group(), fk = K.mesh(new T.PlaneGeometry(0.018, 0.014, 6, 6), new T.MeshPhysicalMaterial({ color: '#E08A3A', roughness: 0.8, side: T.DoubleSide, emissive: '#FF8A2A', emissiveIntensity: 0.5 }), { in: tz }); { const P = fk.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, 0.002 * Math.sin(i * 2.3)); fk.geometry.computeVertexNormals(); fk.rotation.x = 1.1; } [-1, 1].forEach(d => K.tube([[0, d * 0.0012, 0.004], [0.002, d * 0.005, 0.045], [0.010, d * 0.0055, 0.085], [0.020, 0, 0.125]], 0.0017, 'chrome', { in: tz }));
      const kn = K.group(); K.cyl(0.012, 0.012, 'brass', { in: kn, dir: [0, -1, 0] }); K.box([0.004, 0.006, 0.020], 'rubber', { in: kn, at: [0, -0.013, 0] }); const mI = window.A3_6A.bigMeter(K, 'IN THE TANK', { at: [0.225, -0.262, 0], rot: [0, 0, -0.06], w: 0.140, h: 0.082 }), mC = window.A3_6A.bigMeter(K, 'TIME', { at: [-0.432, -0.235, 0], rot: [0, 0, 0.12], w: 0.112, h: 0.076 });
      return s => { up(s); const C = s.trKind === 'carbon' ? CP_COL : EP_COL, cy = clockStr(s.hours), out = (s.tr || []).filter(t => ['air', 'out', 'room'].includes(t.pool)).length, d = s.drop || D; mI.show((s.tr || []).length - out + '/' + (s.tr || []).length, '', s.trKind === 'carbon' ? '#7CF0B0' : '#FFE08A'); mC.show(fastOf(s) > 0.5 ? 'day ' + cy.text.split(' ')[1] : cy.text.slice(-5), '', '#8FD0FF');
        tz.visible = s.p.tracer === 'carbon'; kn.visible = !tz.visible; tz.position.set(d.x, -0.075, d.z); kn.position.set(d.x, -0.045, 0.412 + (d.z - 0.385));
        for (let i = 0; i < n; i++) { const t = (s.tr || [])[i], c = t && C[t.pool]; gl[i].visible = tr[i].visible = !!t; if (!t) { dots.at(i, 0, 0, -5, 0.001); continue; } const pa = t.at; dots.at(i, pa[0], pa[1], pa[2], t.anim < 1 ? 1.25 : 1); dots.tint(i, A3mix(c, '#FFFFFF', 0.45)); gl[i].position.set(pa[0], pa[1], pa[2]); gl[i].material.color.set(c); tr[i].material.color.set(c); tr[i].set(t.trail && t.trail.length > 1 ? t.trail : [pa, pa]); } dots.done(n); };
    }, { focus: [0, -0.05, 0.15], radius: 0.62, frame: TANK_FRAME, view: TANK_VIEW });
    phone(sc, nar, -0.47, 0.41, 0.50); G.draw(g, S, sc, { bg: BG });
    const by = {}; (S.tr || []).forEach(t => { (by[t.pool] = by[t.pool] || []).push(t.at); }); G.handle(g, S, kind === 'carbon' ? [D.x, -0.075, D.z] : [D.x, -0.06, 0.412 + (D.z - 0.385)], 'drop');
    const mb = [[0.155, -0.262, 0], [0.295, -0.262, 0.125]].map(q => G.at(S, q)), bx = { x: Math.min(mb[0].x, mb[1].x) - 4, y: Math.min(mb[0].y, mb[1].y) - 4, w: Math.abs(mb[1].x - mb[0].x) + 8, h: Math.abs(mb[1].y - mb[0].y) + 8 };
    G.labels(g, S, Object.keys(by).map(k => { const l = by[k], c = [0, 1, 2].map(i => l.reduce((a, q) => a + q[i], 0) / l.length); let q = l[0], bd = 1e9; l.forEach(r => { const d = Math.hypot(r[0] - c[0], r[1] - c[1], r[2] - c[2]); if (d < bd) { bd = d; q = r; } }); return { at: q, r: 6, text: l.length + ' in ' + ({ food: 'the food', fish: 'fish', water: 'dissolved CO₂', plant: 'plants', algae: 'algae', det: 'debris', air: 'the room’s air', out: 'the waste bucket', light: 'light', chem: 'plant sugar', cdet: 'dead leaves', heat: 'warm water', room: 'the room, as heat' })[k], colour: cols[k] }; }).filter((q, i) => !nar || i < 3).concat((() => { const t = starOf(S); return t && !nar ? [{ at: t.at, r: 13, text: loopOf(t), colour: '#FFFFFF', side: 't' }] : []; })()).concat(nar ? [] : [{ at: kind === 'carbon' ? [D.x + 0.012, -0.075, D.z + 0.07] : [D.x, -0.06, 0.42], text: kind === 'carbon' ? 'tagged food' : 'flash of light', sub: 'pull down to release', side: 'r', r: 8 }]), { avoid: [bx].concat((() => { const t = starOf(S), q = t && G.at(S, t.at); return q && q.ok ? [{ x: q.x - 15, y: q.y - 15, w: 30, h: 30 }] : []; })()) }); void names;
    { const t = starOf(S), q = t && G.at(S, t.at); if (q && q.ok) { const c = g.ctx; c.save(); c.strokeStyle = 'rgba(5,8,15,.6)'; c.lineWidth = 5; c.beginPath(); c.arc(q.x, q.y, 13, 0, TAU); c.stroke(); c.strokeStyle = '#FFFFFF'; c.lineWidth = 2.2; c.stroke(); c.restore(); } }
    const T1 = S.tr || [], hops = T1.reduce((a, t) => a + t.hops, 0), back = backAgain(S), gone = T1.filter(t => ['air', 'out', 'room'].includes(t.pool)).length;
    K0.header(g, kind === 'carbon' ? (back ? back + ' of ' + T1.length + ' carbon atoms ' + (back === 1 ? 'has' : 'have') + ' come back. The ringed one: ' + loopOf(starOf(S)) : (() => { const n = {}; T1.forEach(t => { n[t.pool] = (n[t.pool] || 0) + 1; }); const k = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; return n[k] + ' of ' + T1.length + ' carbon atoms from the food are now in ' + ({ food: 'the floating flake', fish: 'the fish', water: 'the water, as CO₂', plant: 'the plants', algae: 'the algae', det: 'the debris on the gravel', air: 'the air', out: 'the waste water' })[k]; })()) : gone ? gone + ' of ' + T1.length + ' joules have already left as heat, and none comes back' : 'Lamp light turns into plant sugar or warmth within a second',
      hops + (hops === 1 ? ' move' : ' moves') + ' so far, each at the rate the model computes · ' + (kind === 'carbon' ? 'pull the tweezers down to drop a new pinch' : 'pull the knob down to send a new flash'));
  }
  const A3mix = (a, b, t) => window.A3_6A.mix(a, b, t);

  /* ---------------- systems inside systems ---------------- */
  const SIZE = { planet: 1.2742e7, tank: 0.6, fish: 0.03, gill: 3e-3, cell: 1.5e-5, mito: 1e-6 };
  let EMAP = null;
  function earthMap() { if (EMAP) return EMAP.complete ? EMAP : null; if (!window.EARTH) return null; EARTH.load(); if (!window.EARTHDATA) return null; EMAP = new Image(); EMAP.src = window.EARTHDATA.day; return EMAP.complete ? EMAP : null; }
  /* [builder, frame, view, where the next part is, scene options] for each level */
  function zoomScene(S, lv) {
    const G = window.GL3, A = window.A3_6A, spd = clamp(S.tank.flux.Rf / Math.max(1, S.tank.flux.alive) / 0.18, 0.2, 3), arrows = (K, a, b, c, d, r, heat) => { const i = K.arrow(heat ? '#FFE27A' : '#46DDF5', r), o = K.arrow(heat ? '#FF5A3C' : '#FF9A3C', r); S.zIO = [[a, heat ? 'sunlight in' : 'O₂ in', heat ? '#FFE27A' : '#7BE9FF'], [d, heat ? 'heat out' : 'CO₂ out', heat ? '#FF9A86' : '#FFC07A']]; return t => { const k = 0.5 + 0.5 * Math.sin(t * 2), s = v => v; void s; i.set(a, b.map((v, j) => v + (a[j] - v) * 0.10 * k)); o.set(c, d.map((v, j) => v + (c[j] - v) * 0.10 * (1 - k))); }; };
    if (lv === 'planet') { const im = earthMap(); return G.scene(S, 'z-planet' + !!im, K => { K.space(); const e = K.group({ rot: [0.0, 0.41, 0] }), pl = K.planet(0.5, 'earth' + (im ? 1 : 0), (x, w, h) => { if (im) x.drawImage(im, 0, 0, w, h); else { x.fillStyle = '#1D4E79'; x.fillRect(0, 0, w, h); } }, { in: e, px: 2048, atmosphere: '#5AA8FF', air: 0.03, m: { roughness: 0.7 } }), cl = K.mesh(new K.T.SphereGeometry(0.506, 96, 64).rotateX(Math.PI / 2), 'matt', { in: e, cast: false, m: { color: '#FFFFFF', transparent: true, depthWrite: false, alphaMap: cloudTex(K), opacity: 0.85 } }), dt = K.group({ in: e }); const la = 37 * Math.PI / 180, lo = -120 * Math.PI / 180, q = [Math.cos(la) * Math.cos(lo) * 0.505, Math.cos(la) * Math.sin(lo) * 0.505, Math.sin(la) * 0.505]; const pin = K.sphere(0.007, 'glow', { in: dt, at: q, m: { color: '#FFD36B' } }), v = new K.T.Vector3(), ar = arrows(K, [-0.80, -0.35, 0.10], [-0.55, -0.24, 0.07], [0.52, -0.24, -0.08], [0.78, -0.35, -0.12], 0.009, true);
      return s => { const a = s.ta * 0.03 + 0.05; pl.ball.material.color.setScalar(1.9); pl.rotation.z = a; cl.rotation.z = a * 1.12; dt.rotation.z = a; pin.getWorldPosition(v); s.zNext = [v.x, v.y, v.z]; ar(s.ta); }; }, { env: 0.10, key: 5.2, light: [-0.75, -0.75, 0.42], rim: 0.15, focus: [0, 0, 0], radius: 0.7, id: 'z-planet', frame: [[-0.66, -0.1, -0.52], [0.66, 0.1, 0.52]], view: { theta: -1.5708, phi: 0.12 } }); }
    if (lv === 'tank') return G.scene(S, 'z-tank' + S.p.plants, K => { const up = buildTank(K, S, 'zoom'); return s => { up(s); const t = s.fish.find(f => f.tag) || s.fish[0]; s.zNext = t ? t.p.slice() : [0, 0, 0.18]; }; }, { focus: [0, -0.05, 0.15], radius: 0.62, id: 'z-tank', frame: [[-0.36, -0.2, 0], [0.42, 0.10, 0.425]], view: TANK_VIEW });
    if (lv === 'fish') return G.scene(S, 'z-fish', K => { const L = 0.56, f = A.openFish(K, L), ar = arrows(K, [0.385, -0.03, 0.02], [0.295, -0.01, 0.005], [0.150, -0.075, -0.082], [0.075, -0.115, -0.150], 0.0048); K.fluid('#2E8A94', '#0B2A38'); K.puffs(8, { at: [0, 0.2, -0.1], spread: 0.3, rise: 0.2, size: 0.1, alpha: 0.03 }).step(1); return s => { f.step(s.ta, spd); f.fish.swim.set(s.ta * 5, 0.04); s.zNext = f.gill; s.zLab = [[f.heart, 'heart', 'pumps blood to the gills', 'b'], [f.gill, 'gills', 'O₂ in, CO₂ out', 't'], [f.liver, 'liver', null, 'b'], [f.gut, 'gut', 'takes in food', 'b'], [f.bladder, 'swim bladder', null, 't'], [f.spine, 'backbone and muscle', null, 't']]; ar(s.ta); }; }, { env: 0.6, key: 2.6, focus: [0, 0, 0], radius: 0.4, light: [-0.3, -1, 0.9], id: 'z-fish', frame: [[-0.282, -0.02, -0.150], [0.375, 0.02, 0.125]], view: { theta: -1.45, phi: 0.12 } });
    if (lv === 'gill') return G.scene(S, 'z-gill', K => { K.fluid('#2A7F92', '#0A2433'); const f = A.gillArch(K), ar = arrows(K, [-0.36, -0.22, -0.20], [-0.20, -0.08, -0.17], [0.20, 0.03, -0.27], [0.40, -0.10, -0.33], 0.0055); return s => { f.step(s.ta, spd); s.zNext = f.mid; s.zLab = [[f.tip, 'filament', 'a comb of thin red blades', 'b'], [f.arch(0.1), 'gill arch', 'bone and blood vessels', 't'], [f.mid, 'lamellae', 'blood runs one way, water the other', 'l']]; ar(s.ta); }; }, { env: 0.6, key: 2.7, focus: [0, 0, -0.15], radius: 0.42, light: [-0.4, -0.9, 0.9], id: 'z-gill', frame: [[-0.36, -0.06, -0.36], [0.36, 0.06, 0.075]], view: { theta: -1.18, phi: 0.16 } });
    if (lv === 'cell') return G.scene(S, 'z-cell', K => { K.fluid('#2A6F82', '#1E0A14'); const f = A.gillCell(K), ar = arrows(K, [-0.20, -0.20, 0.235], [-0.10, -0.12, 0.125], [0.10, -0.12, 0.125], [0.21, -0.20, 0.235], 0.0050); return s => { ar(s.ta); f.step(s.ta, spd); s.zNext = f.mito; s.zLab = [[f.mito, 'mitochondria', 'they use the oxygen', 'r'], [f.cap, 'blood under the cell', 'carries most of the O₂ away', 'b'], [f.nucleus, 'nucleus', 'holds the DNA', 'l'], [f.next, 'its neighbour, thin and flat', null, 't']]; }; }, { env: 0.6, key: 2.6, focus: [0, 0, 0], radius: 0.42, light: [-0.4, -0.9, 0.9], id: 'z-cell', frame: [[-0.36, -0.16, -0.235], [0.36, 0.05, 0.245]], view: { theta: -1.45, phi: 0.16 } });
    return G.scene(S, 'z-mito', K => { K.fluid('#7A4030', '#200C12'); const f = A.mitochondrion(K), ar = arrows(K, [-0.36, -0.12, 0.07], [-0.25, -0.05, 0.05], [0.24, -0.05, -0.05], [0.36, -0.12, -0.07], 0.0050); return s => { f.step(s.ta, spd); s.zNext = null; s.zLab = [[f.outer, 'outer membrane', null, 'l'], [f.crista, 'folded inner membrane', 'more folds, more room to work', 't'], [f.knob, 'enzyme knobs', 'make ATP, the cell’s fuel', 'r'], [f.dna, 'its own DNA', null, 't']]; ar(s.ta); }; }, { env: 0.6, key: 2.6, focus: [0, 0, 0], radius: 0.4, light: [-0.4, -1, 0.9], id: 'z-mito', frame: [[-0.385, -0.02, -0.13], [0.385, 0.02, 0.14]], view: { theta: -1.45, phi: 0.18 } });
  }
  function cloudTex(K) { const A = window.A3_6A, w = 512, h = 256, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h), n = A.noise3; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const la = (0.5 - j / h) * Math.PI, lo = i / w * TAU, a = Math.cos(la) * Math.cos(lo), b = Math.cos(la) * Math.sin(lo), d = Math.sin(la) * 2.1, q = n(a * 3 + 9, b * 3 + 5, d * 3) * 0.5 + n(a * 7 + 3, b * 7, d * 7 + 8) * 0.28 + n(a * 16, b * 16 + 7, d * 16) * 0.15 + n(a * 33, b * 33, d * 33) * 0.07, v = clamp((q - 0.52) * 4.2, 0, 1) * 255, k = (j * w + i) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = v; im.data[k + 3] = 255; } x.putImageData(im, 0, 0); const t = new K.T.CanvasTexture(c); K.sc.trash.push(t); return t; }
  function railGeom(g) { const nar = g.w < 640; return nar ? { nar, x0: 26, x1: g.w - 26, y: g.h - 58 } : { nar, x: g.w - 122, y0: 82, y1: g.h - 34 }; }
  const railU = lv => (Math.log10(SIZE.planet) - Math.log10(SIZE[lv])) / (Math.log10(SIZE.planet) - Math.log10(SIZE.mito));
  function drawZoom(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, lv = p.level, I = levelInfo(S, lv), ctx = g.ctx, R = railGeom(g), rect = R.nar ? { x: 0, y: 0, w: g.w, h: g.h - 88 } : { x: 0, y: 0, w: g.w - 150, h: g.h };
    if (S.zWas && S.zWas !== lv) { S.zIn = { k: 0, dir: LEVELS.indexOf(lv) > LEVELS.indexOf(S.zWas) ? 1 : -1 }; S.zNext = null; S.zLab = null; S.zIO = null; } S.zWas = lv; (S.zBeen = S.zBeen || {})[lv] = 1;
    ctx.save(); ctx.fillStyle = '#0B111B'; ctx.fillRect(0, 0, g.w, g.h); ctx.restore();
    const sc = zoomScene(S, lv); S.zLab = lv === 'planet' || lv === 'tank' ? null : S.zLab; G.draw(g, S, sc, { bg: lv === 'planet' ? '#02040A' : BG, rect });
    if (S.zIn && sc) { S.zIn.k = Math.min(1, S.zIn.k + 0.07); const h = S.cam.home.dist, e = 1 - Math.pow(1 - S.zIn.k, 3); S.cam.dist = h * (S.zIn.dir > 0 ? 3.2 - 2.2 * e : 0.35 + 0.65 * e); if (S.zIn.k >= 1) { S.cam.dist = h; S.zIn = null; } G.draw(g, S, sc, { bg: lv === 'planet' ? '#02040A' : BG, rect }); }
    const nx = LEVELS[LEVELS.indexOf(lv) + 1], co2 = I.o2 < 0.001 ? I.o2 : I.o2 * MW_CO2 / MW_O2, L = []; const NX = { tank: 'one tank', fish: 'one fish', gill: 'one gill arch', cell: 'one cell', mito: 'one mitochondrion' };
    if (S.zNext && nx && !S.zIn) { const v = S.zNext, c = G.at(S, v); if (c.ok) { G.handle(g, S, v, 'dive', { r: 15 }); if (lv === 'planet' || lv === 'tank') L.push({ at: v, r: 14, text: 'dive into ' + NX[nx], colour: '#FFD36B', side: 't' }); } }
    if (!S.zIn && lv !== 'tank') (S.zIO || []).forEach(q => L.push({ at: q[0], text: q[1], colour: q[2] }));
    if (!S.zIn) { (S.zLab || []).forEach((q, i) => { if (R.nar && i > 2) return; const nxt = S.zNext && q[0] === S.zNext; L.push({ at: q[0], text: q[1], sub: nxt && !R.nar ? 'tap the ring to go in' : R.nar ? null : q[2], side: q[3], r: nxt ? 14 : 0, colour: nxt ? '#FFD36B' : '#E7EDFB' }); }); G.labels(g, S, L, { rect }); }
    if (lv === 'cell' || lv === 'mito') { ctx.save(); ctx.font = '600 11.5px "IBM Plex Sans",sans-serif'; const t = lv === 'cell' ? 'O₂ and CO₂ dots drawn far too big' : 'molecules drawn far too big', w = ctx.measureText(t).width + 16, x = rect.w - w - 8, y = rect.h - 30; ctx.fillStyle = 'rgba(9,13,23,.80)'; ctx.beginPath(); ctx.roundRect(x, y, w, 22, 6); ctx.fill(); ctx.fillStyle = '#E7EDFB'; ctx.textBaseline = 'middle'; ctx.fillText(t, x + 8, y + 11.5); ctx.restore(); }
    // the scale rail: every step is a factor of ten, so the distances between the stops are true
    ctx.save(); const n = LEVELS.length; ctx.font = '600 12px "IBM Plex Sans",sans-serif'; ctx.lineCap = 'round';
    const yl = {}; if (!R.nar) { let y = -99; LEVELS.forEach(q => { y = Math.max(R.y0 + (R.y1 - R.y0) * railU(q), y + 29); yl[q] = y; }); const over = y - (g.h - 14); if (over > 0) { let z = g.h - 14; LEVELS.slice().reverse().forEach(q => { yl[q] = Math.min(yl[q], z); z = yl[q] - 29; }); } }
    const at = q => R.nar ? [R.x0 + (R.x1 - R.x0) * LEVELS.indexOf(q) / (n - 1), R.y] : [R.x, R.y0 + (R.y1 - R.y0) * railU(q)], a0 = at('planet'), a1 = at('mito'); if (!R.nar) { ctx.fillStyle = '#0E1624'; ctx.fillRect(g.w - 150, 0, 150, g.h); ctx.strokeStyle = 'rgba(150,170,210,.45)'; ctx.lineWidth = 1; for (let e = 7; e >= -6; e--) { const y = R.y0 + (R.y1 - R.y0) * (Math.log10(SIZE.planet) - e) / (Math.log10(SIZE.planet) + 6); ctx.beginPath(); ctx.moveTo(R.x - 5, y); ctx.lineTo(R.x + 5, y); ctx.stroke(); } }
    ctx.strokeStyle = '#6F86AE'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); ctx.lineTo(a1[0], a1[1]); ctx.stroke();
    LEVELS.forEach(q => { const c = at(q), on = q === lv, J = levelInfo(S, q), nm = { planet: 'planet', tank: 'tank', fish: 'fish', gill: 'gill arch', cell: 'cell', mito: R.nar ? 'mito.' : 'mitochondrion' }[q]; ctx.fillStyle = on ? '#FFD36B' : '#C5D3EE'; ctx.beginPath(); ctx.arc(c[0], c[1], on ? 6 : 4.5, 0, TAU); ctx.fill(); ctx.textBaseline = 'middle'; ctx.fillStyle = on ? '#FFD36B' : '#DCE6FA'; if (R.nar) { ctx.textAlign = 'center'; ctx.font = '600 11px "IBM Plex Sans",sans-serif'; ctx.fillText(nm === 'gill arch' ? 'gill' : nm, c[0], c[1] - 18); } else { ctx.textAlign = 'left'; ctx.font = '600 12px "IBM Plex Sans",sans-serif'; const w = nm + ' '; ctx.fillText(w, c[0] + 15, yl[q] - 6); ctx.fillStyle = '#A9B6D3'; ctx.font = '500 11px "IBM Plex Sans",sans-serif'; ctx.fillText(J.size, c[0] + 15, yl[q] + 7); } });
    ctx.restore(); if (!S.railY) { const c = at(lv); g.handle(c[0], c[1], 13, 'rail'); ring2(ctx, c[0], c[1]); } else { g.handle(S.railY[0], S.railY[1], 13, 'rail'); ring2(ctx, S.railY[0], S.railY[1]); } S.railAt = LEVELS.map(q => [q, at(q)]); S.railNar = R.nar;
    LEVELS.forEach(q => { if (q !== lv) { const c = at(q); g.handle(c[0], c[1], 6, 'rail:' + q); } });
    K0.header(g, lv === 'planet' ? 'Life on Earth breathes in ' + o2Say(I.o2) + ' of O₂, and plants make it again' : lv === 'tank' ? 'The living things in this tank breathe in ' + o2Say(I.o2) + ' of O₂ between them' : (I.o2 < 0.001 ? I.name + ', each second: ' + o2Say(I.o2).replace(' molecules a second', '') + ' O₂ molecules in, ' + o2Say(co2).replace(' molecules a second', '') + ' CO₂ out' : (lv === 'gill' ? 'One gill arch takes in ' + o2Say(I.o2) + ' of O₂ for the whole fish and lets out ' + o2Say(co2) + ' of CO₂' : I.name + ': ' + o2Say(I.o2) + ' of O₂ in, ' + o2Say(co2) + ' of CO₂ out')), I.size + ' across · ' + (lv === 'planet' ? 'part of the solar system' : I.of) + ' · made of ' + I.parts + '');
  }
  const ring2 = (ctx, x, y) => { ctx.save(); ctx.strokeStyle = 'rgba(5,8,15,.55)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, 12, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#FFD36B'; ctx.lineWidth = 2.2; ctx.stroke(); ctx.restore(); };

  /* a phone's stage is square: come closer to the tank and look down a little more */
  function phone(sc, nar, x0, x1, phi) { if (!sc) return; const o = sc.o; if (!o._w) o._w = [o.frame, o.view]; o.frame = nar ? [[x0, o._w[0][0][1], o._w[0][0][2]], [x1, o._w[0][1][1], o._w[0][1][2]]] : o._w[0]; o.view = nar ? { theta: o._w[1].theta, phi } : o._w[1]; }
  function drawStageAll(S, g) { ({ unplug: drawUnplug, zoom: drawZoom, shoal: drawShoal, boundary: drawBoundary, sealed: drawSealed, trace: drawTrace })[S.p.setup](S, g); }

  /* a pointer's place on the stage → metres, on the upright plane y through the tank */
  function onPlane(S, x, y, Y) { const G = window.GL3, o = G.at(S, [0, Y, 0.2]), a = G.at(S, [0.1, Y, 0.2]), b = G.at(S, [0, Y, 0.3]), ax = a.x - o.x, ay = a.y - o.y, bx = b.x - o.x, by = b.y - o.y, dx = x - o.x, dy = y - o.y, D = ax * by - ay * bx || 1e-6; return [0.1 * (dx * by - dy * bx) / D, 0.2 + 0.1 * (ax * dy - ay * dx) / D]; }
  function dragAll(S, e) {
    const p = S.p, up = e.phase === 'end';
    if (e.id.startsWith('plug:')) { const k = e.id.slice(5); if (e.phase === 'start') { S.pull = { k, v: p[k] ? 0 : 1, v0: p[k] ? 0 : 1, y0: e.y, moved: 0 }; return; } if (!S.pull) return; S.pull.moved = Math.max(S.pull.moved, Math.abs(e.y - S.pull.y0)); if (!up) { S.pull.v = clamp(S.pull.v0 + (S.pull.y0 - e.y) / 55, 0, 1.25); return; } p[k] = S.pull.moved < 5 ? !p[k] : S.pull.v < 0.5; S.pull = null; return; }
    if (e.id === 'bound') { if (e.phase === 'start') { S.dragAcc = 0; S.dragOn = true; return; } if (up) { S.dragOn = false; S.dragAcc = 0; return; } S.dragAcc = (S.dragAcc || 0) + e.dx - e.dy; const i = BOUNDS.indexOf(p.bound); if (S.dragAcc > 55 && i < BOUNDS.length - 1) { p.bound = BOUNDS[i + 1]; S.dragAcc = -20; } else if (S.dragAcc < -55 && i > 0) { p.bound = BOUNDS[i - 1]; S.dragAcc = 20; } return; }
    if (e.id === 'net' && S.net) { if (e.phase === 'start') { S.net.on = true; return; } if (up) { S.net.on = false; S.net.v = 0; return; } const q = onPlane(S, e.x, e.y, S.net.p[1]), x = clamp(q[0], X0 + 0.045, X1 - 0.045), z = clamp(q[1], 0.105, 0.385); S.net.v = clamp((x - S.net.p[0]) * 8, -1, 1); S.net.p[0] = x; S.net.p[2] = z; const t = S.fish.find(f => f.tag); if (t && Math.hypot(t.p[0] - x, t.p[2] - z) < 0.10) S.net.p[1] += (t.p[1] - S.net.p[1]) * 0.5; if (t && !p.removeTag && z < 0.34 && Math.abs(t.p[0] - x) < 0.046 && Math.abs(t.p[2] - z) < 0.040 && Math.abs(t.p[1] - S.net.p[1]) < 0.06) p.removeTag = true; return; }
    if (e.id === 'blind') { if (e.phase !== 'move') return; const G = window.GL3, a = G.at(S, [0.045, 0.203, -0.025]), b = G.at(S, [0.045, 0.203, 0.375]), u = clamp((e.y - a.y) / (b.y - a.y), 0, 1); p.window = Math.round(u * u * 40) * 10; return; }
    if (e.id === 'drop' && S.drop) { if (e.phase === 'start') return; const z0 = p.tracer === 'carbon' ? 0 : 0.027; if (up) { S.drop.z = 0.385; S.drop.done = false; return; } if (S.drop.done) return; const q = onPlane(S, e.x, e.y, -0.07); S.drop.x = clamp(q[0], -0.24, 0.22); S.drop.z = clamp(q[1] - z0, p.tracer === 'carbon' ? 0.325 : 0.372, 0.40); if (S.drop.z <= (p.tracer === 'carbon' ? 0.33 : 0.374)) { initTracers(S); S.res = null; S.pinch = (S.pinch || 1) + 1; S.drop.done = true; S.drop.z = 0.385; } return; }
    if (e.id === 'dive') { if (e.phase === 'end') { const i = LEVELS.indexOf(p.level); if (i < 5) p.level = LEVELS[i + 1]; } return; }
    if (e.id.startsWith('rail:')) { if (up) p.level = e.id.slice(5); return; }
    if (e.id === 'rail' && S.railAt) { const near = S.railAt.map(([q, c]) => [q, S.railNar ? Math.abs(c[0] - e.x) : Math.abs(c[1] - e.y)]).sort((a, b) => a[1] - b[1])[0][0]; if (up) { S.railY = null; p.level = near; return; } const A = S.railAt[0][1], B = S.railAt[5][1]; S.railY = S.railNar ? [clamp(e.x, A[0], B[0]), A[1]] : [A[0], clamp(e.y, A[1], B[1])]; }
  }

  function plotOne(S, g) {
    switch (S.p.setup) {
      case 'shoal': return orderHistPlot(S, g);
      case 'sealed': return sealedPlot(S, g);
      case 'trace': return tracePlot(S, g);
      case 'zoom': return sizePlot(S, g);
      default: return historyPlot(S, g);
    }
  }
  function plotTwo(S, g) {
    switch (S.p.setup) {
      case 'shoal': return orderPlot(S, g);
      case 'boundary': return ledgerPlot(S, g);
      case 'sealed': return sphereO2Plot(S, g);
      case 'trace': return residencePlot(S, g);
      case 'zoom': return scalePlot(S, g);
      default: return S.cut ? landPlot(S, g) : gapPlot(S, g);
    }
  }
  function titleOne(S) {
    switch (S.p.setup) {
      case 'shoal': return 'Order in the shoal, the last minute';
      case 'sealed': return 'Carbon inside each vessel since sealing — % change';
      case 'trace': return S.p.tracer === 'carbon' ? 'Where the tagged carbon has been' : 'Where the tagged energy has been';
      case 'zoom': return 'How big each system is';
      default: return ({ o2: 'Dissolved oxygen, mg/L', nitrogen: S.p.setup !== 'unplug' ? 'Ammonia, nitrite and nitrate, mg/L' : S.p.media === 'mature' ? 'Ammonia in the water, mg/L' : 'Ammonia and nitrite, mg/L', ph: 'pH', heat: 'Water temperature, °C' })[S.p.graph] + ' — the tank over time';
    }
  }
  function titleTwo(S) {
    switch (S.p.setup) {
      case 'shoal': return 'Order against random turning — the same rules, run again at each amount';
      case 'boundary': return 'In and out across the boundary, each quantity on its own scale';
      case 'sealed': return 'O₂ inside the two sealed spheres';
      case 'trace': return 'How long a tracer stays in each pool';
      case 'zoom': return 'O₂ use against size, from the planet to a mitochondrion';
      default: return !S.cut ? 'What changed most, against the twin tank' : 'One night without power: the lowest O₂ against the number of fish';
    }
  }

  /* ---------------- readouts and equations per set-up ---------------- */
  function readoutsAll(S) {
    const p = S.p, f = S.tank.flux, y = S.tank.y;
    if (p.setup === 'shoal') {
      const o = S.order || { phi: 0, nnd: 0, group: 0 };
      return [
        { label: 'Order of the school, 0 to 1', value: o.phi.toFixed(2), flag: 'accent', hint: o.phi > 0.6 ? 'swimming as one' : o.phi > 0.4 ? 'loosely together' : 'every fish its own way' },
        { label: 'Nearest neighbour', value: o.nnd.toFixed(2), unit: 'body lengths' },
        { label: 'Largest group', value: (100 * o.group).toFixed(0), unit: '%', hint: 'of the fish swim in it' },
        { label: 'Swimming speed', value: (S.speedBL || 0).toFixed(2), unit: 'body lengths a second' },
        { label: 'Random turning', value: p.noise.toFixed(2), hint: 'how much each fish turns by itself' },
        { label: 'Fish in the shoal', value: String(S.fish.filter(f2 => !(p.removeTag && f2.tag)).length), hint: p.removeTag ? 'the tagged fish netted out' : 'the tagged fish ringed' },
        { label: 'Angelfish catches', value: p.predator ? String(S.caught) : '—', flag: p.predator && S.caught ? 'warn' : '', hint: p.predator ? 'lost its target ' + S.confused + (S.confused === 1 ? ' time' : ' times') : 'add the angelfish' }
      ];
    }
    if (p.setup === 'boundary') {
      const rows = ledger(S), fit = fitOf(p);
      const out = rows.slice(0, 6).map(r => ({ label: r.q + ' in / out', value: fmtN(r.inn) + ' / ' + fmtN(r.out), unit: r.unit, hint: r.note }));
      out.unshift({ label: 'Fits the question?', value: fit === 'good' ? (flowing(S) ? 'yes' : 'not now') : fit === 'partial' ? 'partly' : 'no', flag: fit === 'good' ? 'ok' : fit === 'partial' ? 'warn' : 'crit', hint: BOUND_NAME[p.bound] + (S.tally && S.ta > 0 ? ' · ' + S.tally.h.toFixed(0) + ' h counted' : '') }); if (S.ta <= 0) out[0] = { label: 'Fits the question?', value: '—', hint: 'choose a boundary first' };
      if (p.bound === 'water') {
        const d = new Float64Array(NS); derive(S.tank, y, ((S.hours % 24) + 24) % 24, d, false);
        out.push({ label: 'O₂ stored per hour', value: (d[O2] * S.tank.cfg.vol).toFixed(1), unit: 'mg/h', hint: 'made − used + in − out' });
      }
      return out;
    }
    if (p.setup === 'sealed') {
      const cw = MODEL.carbon(S.sphere), cd = MODEL.carbon(S.dark);
      return [
        { label: 'Carbon · window', value: cw.toFixed(0), unit: 'mg', flag: 'accent', hint: 'no change since sealing' },
        { label: 'Carbon · cupboard', value: cd.toFixed(0), unit: 'mg', hint: 'no change since sealing' },
        { label: 'Carbon · open globe', value: MODEL.carbon(S.openJar).toFixed(0), unit: 'mg', hint: Math.abs(MODEL.carbon(S.openJar) - S.c0.open) < 0.005 ? 'no change yet — CO₂ can cross the open neck' : (MODEL.carbon(S.openJar) < S.c0.open ? 'lost ' : 'gained ') + Math.abs(MODEL.carbon(S.openJar) - S.c0.open).toFixed(1) + ' mg: CO₂ crosses the open neck' },
        { label: 'O₂ · window', value: S.sphere.y[O2].toFixed(2), unit: 'mg/L', flag: S.sphere.y[O2] < 2.5 ? 'crit' : 'ok' },
        { label: 'O₂ · cupboard', value: S.dark.y[O2].toFixed(2), unit: 'mg/L', flag: S.dark.y[O2] < 2.5 ? 'crit' : S.dark.y[O2] < 5 ? 'warn' : 'ok' },
        { label: 'Shrimp alive', value: Math.round(S.sphere.y[NF]) + ' · ' + Math.round(S.dark.y[NF]) + ' · ' + Math.round(S.openJar.y[NF]), hint: 'window · cupboard · open, of ' + p.shrimp + ' in each' },
        { label: 'Light in · window', value: S.sunIn.toFixed(2), unit: 'W', hint: (fastOf(S) > 0.5 ? 'averaged over day and night' : 'through the glass') + (seen(S) ? ' · only light and heat cross it' : '') }
      ];
    }
    if (p.setup === 'trace') {
      const kind = S.trKind || p.tracer, names = kind === 'carbon' ? CP_NAME : EP_NAME;
      const counts = {}; (S.tr || []).forEach(t => { counts[t.pool] = (counts[t.pool] || 0) + 1; });
      const gone = kind === 'carbon' ? (counts.air || 0) + (counts.out || 0) : (counts.room || 0);
      const R = rates(S, kind, kind === 'carbon' ? 'water' : 'heat'), tot = R.reduce((a, q) => a + q[1], 0);
      const D = (S.trDone || {})[kind === 'carbon' ? 'water' : 'heat'];
      return [
        { label: 'Tracers inside', value: String((S.tr || []).length - gone), unit: '/ ' + (S.tr || []).length, flag: 'accent' },
        { label: kind === 'carbon' ? 'Left the tank (air, water change)' : 'Left as heat', value: String(gone) },
        { label: 'Moves made so far', value: String((S.tr || []).reduce((a, t) => a + t.hops, 0)) },
        { label: 'Most are in', value: Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0] ? names[Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0]] : '—' },
        { label: kind === 'carbon' ? 'How long an atom stays dissolved' : 'How long a joule stays as warmth', value: tot > 0 ? (1 / tot).toFixed(1) : '∞', unit: 'h', hint: D && D[1] ? 'tracers measured ' + (D[0] / D[1]).toFixed(1) + ' h over ' + D[1] + ' stays' : 'at the rates right now — it changes with the light' },
        { label: 'Clock', value: clockStr(S.hours).text }
      ];
    }
    if (p.setup === 'zoom') {
      const I = levelInfo(S, p.level);
      return [
        { label: 'Looking at', value: I.name, flag: 'accent', hint: I.size + ' across' },
        { label: p.level === 'gill' ? 'O₂ taken in here' : 'O₂ used here', value: o2Say(I.o2), hint: p.level === 'planet' ? 'by all living things, measured' : p.level === 'tank' ? 'all living parts together' : p.level === 'gill' ? 'for the whole fish: blood carries it on' : p.level === 'cell' ? 'an average cell; this busy kind uses more' : 'its share of what one fish uses' },
        { label: 'CO₂ given off here', value: o2Say(I.o2 < 0.001 ? I.o2 : I.o2 * MW_CO2 / MW_O2), hint: I.o2 < 0.001 ? 'one CO₂ molecule for each O₂' : p.level === 'planet' || p.level === 'tank' ? 'plants take it in again in the light' : '' },
        { label: 'This is part of', value: I.of },
        { label: 'Its own parts', value: I.parts },
        { label: 'One fish now uses', value: (f.Rf / Math.max(1, f.alive)).toFixed(3), unit: 'mg O₂/h', hint: 'at ' + y[TW].toFixed(1) + ' °C — warmer, and every level speeds up' }
      ];
    }
    return tankReadouts(S);
  }
  const fmtN = v => v === 0 ? '—' : (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2));
  function equationAll(S) {
    const p = S.p;
    if (p.setup === 'shoal') {
      const o = S.order || { phi: 0 }, n = S.fish.filter(f => !(p.removeTag && f.tag)).length;
      return E.v('Φ') + ' ' + E.op('=') + ' ' + E.frac('|' + E.v('Σ v̂') + E.sub('i') + '|', E.v('N')) + ' ' + E.op('=') + ' ' +
        E.frac(E.n(o.phi * n, ''), E.n(n, 'fish')) + ' ' + E.op('=') + ' ' + E.n(o.phi, '') +
        '<br><span style="font-size:12px;color:var(--text-3)">each fish steers by ' + E.v('a') + ' = ' + p.align.toFixed(2) + '·(neighbours’ heading − mine) + ' +
        p.cohere.toFixed(2) + '·(neighbours’ centre − me) − keep ' + p.sepCm.toFixed(1) + ' cm apart + noise ' + p.noise.toFixed(2) + '</span>';
    }
    if (p.setup === 'sealed') {
      const v = S.sphere, y = v.y;
      return E.v('C') + E.sub('inside') + ' ' + E.op('=') + ' ' + E.n(y[DIC] * v.cfg.vol, 'mg') + E.sub('dissolved') + ' ' + E.op('+') + ' ' + E.n(y[AC], 'mg') + E.sub('algae') + ' ' +
        E.op('+') + ' ' + E.n(y[FC], 'mg') + E.sub('shrimp') + ' ' + E.op('+') + ' ' + E.n(y[DC], 'mg') + E.sub('debris') + ' ' + E.op('+') + ' ' + E.n(y[HC], 'mg') + E.sub('air') +
        ' ' + E.op('=') + ' ' + E.n(MODEL.carbon(v), 'mg');
    }
    if (p.setup === 'boundary') {
      const y = S.tank.y, f = S.tank.flux, V = S.tank.cfg.vol;
      const d = new Float64Array(NS); derive(S.tank, y, ((S.hours % 24) + 24) % 24, d, false);
      const inside = f.o2make - f.o2use, cross = f.exO2, wc = S.tank.cfg.change / 100 / 168 * (y[O2] - o2sat(S.tank.cfg.roomT)) * V;
      return E.v('stored') + ' ' + E.op('=') + ' ' + E.v('made − used inside') + ' ' + E.op('+') + ' ' + E.v('in − out across') +
        '<br>' + E.n(d[O2] * V, 'mg O₂/h') + ' ' + E.op('=') + ' ' + E.n(inside, 'mg/h') + ' ' + E.op('+') + ' ' + E.n(cross - wc, 'mg/h') +
        '<br><span style="font-size:12px;color:var(--text-3)">for the water boundary; the left side is the model’s own rate of change, the right side the ledger’s sum</span>';
    }
    if (p.setup === 'trace') {
      const kind = S.trKind || p.tracer, pool = kind === 'carbon' ? 'water' : 'heat';
      const R = rates(S, kind, pool), tot = R.reduce((a, q) => a + q[1], 0);
      return E.v('τ') + ' ' + E.op('=') + ' ' + E.frac(E.v('store'), E.v('flow out')) + ' ' + E.op('=') + ' ' + E.frac('1', E.n(tot, 'per h')) + ' ' + E.op('=') + ' ' + E.n(tot > 0 ? 1 / tot : Infinity, 'h') +
        '<br><span style="font-size:12px;color:var(--text-3)">' + (kind === 'carbon' ? 'how long carbon stays dissolved before a plant, an alga, the air or a water change takes it' :
        'how long the warmth stays in the water before it leaves through the glass and the surface') + '</span>';
    }
    if (p.setup === 'zoom') {
      const f = S.tank.flux, n = Math.max(1, f.alive), I = levelInfo(S, p.level);
      return E.v('O₂') + E.sub('level') + ' ' + E.op('=') + ' ' + E.v('O₂') + E.sub('fish') + ' ' + E.op('×') + ' ' + E.v('share') + ' ' + E.op('=') + ' ' +
        E.n(f.Rf / n, 'mg/h') + ' ' + E.op('×') + ' ' + E.n(I.o2 / (f.Rf / n), '') + ' ' + E.op('=') + ' ' + E.n(I.o2, 'mg/h');
    }
    return o2Equation(S);
  }

  /* ---------------- the problems read the apparatus by running it ---------------- */
  function runTank(p, hours) {
    const S = { p: Object.assign({}, p), seed: 1 };
    const cfg = tankCfg(S.p);
    let v = MODEL.vessel(cfg);
    if (p.media !== 'new') {
      v = MODEL.vessel(tankCfg(Object.assign({}, p, { media: 'mature', lamp: true, filter: true, pump: true, heater: true })));
      for (let k = 0; k < 72; k++) MODEL.advance(v, 1, p.start - 72 + k, 0.1);
      v.cfg = cfg; v.y[V1] = MEDIA[p.media] * (p.media === 'mature' ? v.y[V1] / 6 : 1); v.y[V2] = MEDIA[p.media] * (p.media === 'mature' ? v.y[V2] / 6 : 1);
      v.y[NF] = p.fish;
    }
    for (let k = 0; k < hours * 4; k++) MODEL.advance(v, 0.25, p.start + k * 0.25, 0.05);
    return v;
  }
  function hoursUntil(p, test, maxH) {
    const v = runTank(p, 0);
    for (let k = 1; k <= maxH * 2; k++) { MODEL.advance(v, 0.5, p.start + (k - 1) * 0.5, 0.05); if (test(v)) return k * 0.5; }
    return maxH;
  }
  /* the problem reads the same blind runs the background curve is made of */
  function blindOrder(p, noise, stems) {
    const q = Object.assign({}, p, { leader: false });
    return ORDER_SEEDS.reduce((a, sd) => a + orderRun(q, noise, sd, stems), 0) / ORDER_SEEDS.length;
  }
})(window.InsightLab);
