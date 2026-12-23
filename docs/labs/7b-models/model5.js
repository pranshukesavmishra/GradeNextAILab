/* 7B-5 Hand Warmer and Cold Pack Design — a pouch, a hand, the room, a score and a logger (no drawing, no DOM, no random, no clock). Stands alone.
   Units: g, mL, cm², s, °C, J, W, m²K/W. Tags: [LT] LibreTexts table of enthalpies of solution, [WP] Wikipedia solubility table / chemical boxes, [TML] NIST ThermoML — all read for this file;
   [NBS]/[CRC] from memory of the tables; [EST] an estimate. */
(function (root) {
  'use strict';
  const { exp, max, min, pow, sqrt, abs, floor, ceil, round, log } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, CW = 4.18, R = 8.314, P0 = 101.325;
  const interp = (tab, x) => { if (x <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const a = tab[i - 1], b = tab[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return tab[tab.length - 1][1]; };

  /* ============ 1. THE CHEMICALS ============
     how: 'dissolve' | 'crystal' | 'air' | 'fizz'.  dH kJ/mol of solid dissolving in much water; slope: change of the whole batch's heat for each mol/kg of final strength (strong solutions give less: calcium chloride −81.3 when very weak, about −74 in 20 and −67 in 10 waters for each unit [NBS, from memory]).  nW: water molecules built into the crystal.
     sol: g of water-free solid in 100 g of water against °C.  tau: s for the grains to dissolve, moderately kneaded [EST].  c: J/(g K) the dissolved solid adds to the liquid (salts add almost none).
     usd: $ a kg, small-buyer prices, all [EST].  haz: 0 kitchen-safe, 1 irritant: goggles and no bare skin, 2 keep from flame. bin: how to throw it away. */
  const CHEM = {
    cacl2:  { name: 'calcium chloride', f: 'CaCl2', how: 'dissolve', M: 110.98, nW: 0, dH: -81.3, slope: 2.75, sol: [[0, 59.5], [10, 64.7], [20, 74.5], [30, 100], [40, 128], [60, 137], [80, 147]], tau: 12, c: 0, usd: 3, haz: 1, bin: 'sink, with plenty of water', way: 'warm' },                       // LT; WP (irritant H319); slope from NBS strong-solution values [EST]
    cacl2d: { name: 'calcium chloride pellets (with water built in)', f: 'CaCl2·2H2O', how: 'dissolve', M: 147.01, nW: 2, dH: -44.8, slope: 2.4, sol: [[0, 59.5], [10, 64.7], [20, 74.5], [30, 100], [40, 128], [60, 137], [80, 147]], tau: 25, c: 0, usd: 2, haz: 1, bin: 'sink, with plenty of water', way: 'warm' },   // CRC −44.8
    mgso4:  { name: 'dried magnesium sulfate', f: 'MgSO4', how: 'dissolve', M: 120.37, nW: 0, dH: -91.2, slope: 2.0, sol: [[0, 25.5], [10, 30.4], [20, 35.1], [30, 39.7], [40, 44.7], [50, 50.4], [60, 54.8]], tau: 60, c: 0, usd: 15, haz: 0, bin: 'sink', way: 'warm' },                                             // LT; WP; slope [EST]. It cakes, so slow
    epsom:  { name: 'Epsom salt', f: 'MgSO4·7H2O', how: 'dissolve', M: 246.47, nW: 7, dH: 14, slope: 0, sol: [[0, 25.5], [10, 30.4], [20, 35.1], [30, 39.7], [40, 44.7], [50, 50.4], [60, 54.8]], tau: 20, c: 0, usd: 3, haz: 0, bin: 'sink', way: 'cold' },                                                               // tables run from 11.8 (NBS formation values) to 16.1 (CRC): 14
    urea:   { name: 'urea', f: 'CO(NH2)2', how: 'dissolve', M: 60.06, nW: 0, dH: 15.3, slope: -0.25, sol: [[0, 66.7], [20, 108], [40, 167], [60, 251]], tau: 15, c: 1.5, usd: 3, haz: 0, bin: 'garden or sink', way: 'cold' },                                                                                              // TML 15.0–15.4; WP; slope [EST]
    nh4cl:  { name: 'ammonium chloride', f: 'NH4Cl', how: 'dissolve', M: 53.49, nW: 0, dH: 14.8, slope: 0.05, sol: [[0, 29.4], [10, 33.2], [20, 37.2], [30, 41.4], [40, 45.8]], tau: 15, c: 0.4, usd: 8, haz: 1, bin: 'sink, with plenty of water', way: 'cold' },                                                          // LT; WP
    nacl:   { name: 'table salt', f: 'NaCl', how: 'dissolve', M: 58.44, nW: 0, dH: 3.9, slope: -0.3, sol: [[0, 35.65], [20, 35.89], [40, 36.37], [60, 37.04]], tau: 20, c: 0, usd: 1, haz: 0, bin: 'sink', way: 'cold' },                                                                                                    // LT; WP; slope [EST]
    acetate:{ name: 'sodium acetate (click to start)', f: 'NaC2H3O2·3H2O', how: 'crystal', M: 136.08, L: 264, c: 2.6, liq: [[0, 36.2], [10, 40.8], [20, 46.4], [30, 54.6], [40, 65.6], [50, 83], [55, 105], [58, 151.8]], tau: 6, usd: 6, haz: 0, bin: 'boil it clear and use again', uses: 50, way: 'warm' },           // WP: 264–289 J/g, melts 58 °C, solubility; 50 and 55 °C from CRC; c: mean of solid and liquid [EST]
    iron:   { name: 'iron powder mix (needs air)', f: 'Fe', how: 'air', M: 55.845, dH: -412, feShare: 0.5, c: 0.9, usd: 6, haz: 0, bin: 'bin, once cold', way: 'warm' },                                                                                                                                             // ½ Fe2O3 −824.2/2 (CRC) = 7.4 kJ/g; published "1.7 kcal a gram" = 7.1. Half the powder is carbon, salt, vermiculite [EST]
    citric: { name: 'baking soda + citric acid', f: 'NaHCO3 + ⅓ citric acid', how: 'fizz', M: 84.007 + 64.04, nW: 0, dH: 36, slope: 0, sol: null, tau: 12, c: 0.6, usd: 5, haz: 1, bin: 'sink', gas: 1, way: 'cold' }                                                                                                     // for each NaHCO3: dissolve 18.7 + fizz 12.7 (NBS) + acid dissolving and splitting about 5 [EST]; one CO2 each
  };
  /* layers round the pouch: thermal resistance and mass for 100 cm² each side. felt 3 mm at 0.04, foam 5 mm at 0.035 W/(m K) (usual handbook values) */
  const LAYER = { none: { R: 0.002, g: 0, usd: 0 }, felt: { R: 0.075, g: 6, usd: 0.15 }, foam: { R: 0.14, g: 3, usd: 0.20 } };
  const POUCH = { g: 9, usd: 0.25, C: 17 };                             // two-part film pouch, 100 cm² [EST]
  const RCON = 0.01, RIN = 0.004, RGEL = 0.02, C_SKIN = 7000, HB_WARM = 28, HB_COLD = 12, CORE = 36.5;   // m²K/W: touching skin; liquid inside, still and gelled. J/(m² K): the outer 2 mm of skin. W/(m² K): blood warming or cooling the skin [all EST; bare skin at 20 °C then settles at 32 °C, as measured]

  /* ============ 2. SKIN: how long is safe ============
     hot: 44 °C for 3–4 h, 46 °C for 30–60 min, 50 °C for 2–3 min (NITE, Japan's product-safety institute, on low-temperature burns): each °C more halves the time.
     Above 50 °C it shortens more slowly: about 30 s at 55 °C and 5 s at 60 °C (Moritz and Henriques 1947, from memory).
     cold: feeling goes when skin is below about 10 °C (frostnip starts there too); 20 min is the usual limit for a cold pack */
  const burnTime = Ts => Ts <= 50 ? 2700 * pow(2.1, 46 - Ts) : 2700 * pow(2.1, -4) * pow(1.4, 50 - Ts), HOT = 43, coldTime = Ts => 1800 * pow(2, (Ts - 10) / 4);        // s; the cold rule is our own school limit [EST]

  const DEFAULT = { chem: 'cacl2', solid_g: 25, water_g: 75, layer: 'felt', side: 'both', gel: false, area: 100, holes: 3, extraWater_g: 5, startT: 20, room: 20, wind: false, pocket: false, held: true };
  const norm = d => { const p = Object.assign({}, DEFAULT, d); p.solid_g = clamp(p.solid_g, 0, 200); p.water_g = clamp(p.water_g, 0, 300); p.area = clamp(p.area, 40, 250); p.holes = clamp(p.holes, 0, 20); if (!LAYER[p.layer]) p.layer = 'none'; if (p.layer === 'none') p.side = 'both'; return p; };   // side: the layer is on 'both' faces, or only on the 'back' (away from the skin)
  function parts(d) {                                                  // what it weighs and costs
    const p = norm(d), X = CHEM[p.chem], L0 = LAYER[p.layer], half = p.side === 'back' ? 0.5 : 1, L = { g: L0.g * half, usd: L0.usd * half }, k = p.area / 100, liquid = X.how === 'dissolve' || X.how === 'fizz' ? p.water_g : X.how === 'crystal' ? p.extraWater_g : 0, gelg = p.gel && liquid ? 2 : 0;
    const mass = p.solid_g + liquid + gelg + (POUCH.g + L.g) * k, once = p.solid_g / 1000 * X.usd + gelg * 0.02 + (POUCH.usd + L.usd) * k + (X.how === 'crystal' ? 0.25 : 0);
    return { mass_g: mass, cost: once, costPerUse: once / (X.uses || 1), haz: X.haz, bin: X.bin, reusable: !!X.uses, liquid_g: liquid };
  }

  /* sodium acetate: the temperature at which the liquid that is left is only just full, when share x has set */
  const setsAt = (g, w, x) => { const a = 0.6028, m = g * (1 - x), c = m * a, ww = m * (1 - a) + w; if (ww < 1e-6 || m <= 0) return 0; const r = 100 * c / ww, Z = CHEM.acetate.liq; let k = 1; while (k < Z.length - 1 && r > Z[k][1]) k++; const A = Z[k - 1], B = Z[k]; return min(58, max(0, A[0] + (B[0] - A[0]) * (r - A[1]) / (B[1] - A[1]))); };

  const pack = {
    init(d) {
      const p = norm(d), X = CHEM[p.chem], P = parts(p), s = { t: 0, p, T: p.startT, skin: 0, surf: p.startT, back: p.startT, frozen: p.startT <= 0 && (X.how === 'dissolve' || X.how === 'fizz'), probe: p.startT, popped: false, done: 0, x: 0, gas_mL: 0, over_kPa: 0, burst: false, burn: 0, chill: 0, bubbles: 0, W: 0, flux: 0, Ein: 0, Elost: 0, mass_g: P.mass_g, mass0: P.mass_g, o2_g: 0, hot: false, numb: false, minSkin: 99, maxSkin: -99 };
      const w = P.liquid_g; s.C = POUCH.C * p.area / 100 + (X.how === 'crystal' ? p.solid_g * X.c + w * CW : X.how === 'air' ? p.solid_g * X.c : (w + p.solid_g * (X.nW || 0) * 18.015 / X.M) * CW + p.solid_g * (X.c || 0)); // J/K, with everything dissolved; kept steady so that heat adds up exactly
      s.n0 = X.how === 'air' ? p.solid_g * X.feShare / X.M : p.solid_g / X.M;                                         // mol
      const ha = p.wind ? 20 : 10; s.skin = (HB_WARM * CORE + ha * p.room) / (HB_WARM + ha); if (p.pocket) s.skin = (HB_WARM * CORE + 4 * p.room) / (HB_WARM + 4); s.skin0 = s.skin; s.E0 = s.C * s.T; return s;
    },
    /* how much of the solid can be dissolved at T: share of the whole */
    limit(p, T) { const X = CHEM[p.chem]; if (!X.sol || !p.solid_g) return 1; const a = X.nW ? 1 - X.nW * 18.015 / X.M : 1, q = interp(X.sol, T) / 100, free = a - q * (1 - a); return free <= 0 ? 1 : min(1, q * p.water_g / free / p.solid_g); },
    /* o: {pop: true once, squeeze 0..1, held, holes 0..1 (share of the air holes left open)} */
    step(s, o, dt) { o = o || {}; if (o.pop) s.popped = true; const slow = CHEM[s.p.chem].how === 'air', n = max(1, ceil(dt / (slow ? 4 : 1) - 1e-9)); for (let i = 0; i < n; i++) pack._sub(s, o, dt / n); return s; },
    _sub(s, o, h) {
      const p = s.p, X = CHEM[p.chem], sq = clamp(o.squeeze == null ? 0.3 : +o.squeeze, 0, 1), held = o.held == null ? p.held : !!o.held; let q = 0, dx = 0; s.bubbles = 0;
      if (s.popped && !s.burst && !s.frozen && p.solid_g > 0) {
        const stir = (0.25 + 2.5 * sq) * (p.gel ? 0.35 : 1);            // kneading wets the grains; a gel hinders it [EST]
        if (X.how === 'dissolve' || X.how === 'fizz') {
          const lim = X.sol ? pack.limit(p, s.T) : p.water_g > 0 ? min(1, p.water_g / max(1, 0.6 * p.solid_g)) : 0, left = 1 - s.x;
          if (p.water_g > 0 && lim > s.x) { const under = 1 - s.x / max(1e-9, lim); dx = min(left, lim - s.x, 1.5 * pow(left, 2 / 3) * under * stir / X.tau * h); }
          else if (s.x > lim + 1e-9) dx = -(s.x - lim) * (1 - exp(-h / 30));                                          // cooled below its limit: some comes out again
          const m = s.n0 * s.x / max(1e-6, p.water_g / 1000); q = -(X.dH + 2 * X.slope * min(m, 12)) * 1000 * s.n0 * dx;   /* twice the slope for the grain dissolving now, so that the whole batch averages dH + slope × strength */ if (X.how === 'fizz' && dx > 0) { const g = dx * s.n0 * 24055 * 1; s.gas_mL += g; s.bubbles = g / h; }
        } else if (X.how === 'crystal') {
          /* crystals grow until the liquid that is left is only just full at the pack's temperature */
          const gap = setsAt(p.solid_g, p.extraWater_g, s.x) - s.T, need = gap * s.C / (p.solid_g * X.L); dx = clamp(need * (1 - exp(-h * (0.6 + sq) / X.tau)), -s.x, 1 - s.x); q = dx * p.solid_g * X.L;
        } else {
          /* air is let in through the holes (cm²); the iron itself has a top speed that rises with warmth and falls as it is used up */
          const open = p.holes * clamp(o.holes == null ? 1 : +o.holes, 0, 1), byAir = 1.35 * open, feW = 3 * p.solid_g * X.feShare / 10 * pow(1 - s.x, 0.7) * exp(-30000 / R * (1 / (s.T + 273.15) - 1 / 313.15)) * (0.9 + 0.2 * sq); // W, both [EST]: 5 cm² of pores and 40 g of mix give about 4 W in the hand after an hour and most of its heat in 10 h; the 7–24 h printed on real packs
          const W = open > 0 ? byAir * feW / (byAir + feW) : 0, all = -X.dH * 1000 * s.n0; dx = min(1 - s.x, W * h / all); q = dx * all; s.o2_g += dx * s.n0 * 0.75 * 32;
        }
        s.x += dx;
      }
      // gas in a sealed pouch: it swells to 2.2 mL a cm², then the pressure climbs; the seam gives at 30 kPa over the room [EST]
      if (s.gas_mL > 0 && !s.burst) { const keep = min(s.gas_mL, 0.8 * p.water_g), V = (s.gas_mL - keep) * (s.T + 273.15) / 293.15, room = 2.2 * p.area; s.swell_mL = min(V, room); s.over_kPa = max(0, V / room - 1) * P0; if (s.over_kPa > 30) { s.burst = true; s.over_kPa = 0; } }
      const L = LAYER[p.layer], Rin = p.gel || X.how !== 'dissolve' && X.how !== 'fizz' ? RGEL : RIN, A = p.area * 1e-4, ha = p.wind ? 20 : 10, Rf = p.side === 'back' ? LAYER.none.R : L.R, Rout = Rin + L.R + (p.pocket ? 0.25 : 0) + 1 / ha;
      let lose = A * (s.T - p.room) / Rout + (held ? 0 : A * (s.T - p.room) / (Rout - L.R + Rf));
      const Rs = Rin + Rf + RCON, qs = held ? (s.T - s.skin) / Rs : 0; s.flux = qs; lose += qs * A;
      const hb = s.skin > 30 ? HB_WARM : HB_COLD + (HB_WARM - HB_COLD) * clamp((s.skin - 15) / 15, 0, 1);              // blood flow shuts down in the cold
      const bare = held ? 0 : (ha * (s.skin - p.room)) * (p.pocket ? 0.3 : 1); s.skin += (qs - hb * (s.skin - CORE) - bare) * h / C_SKIN;
      s.T += (q - lose * h) / s.C; s.Ein += q; if (s.T > 100 && X.how === 'dissolve' && !s.burst) { s.burst = true; s.boiled = true; } s.Elost += lose * h;   /* steam at more than 1 atm: the seam goes */ s.W = q / h;
      s.surf = held ? s.T - qs * (Rin + Rf) : s.T - (s.T - p.room) * (Rin + Rf) / (Rout - L.R + Rf);                              // the outside of the pack, where it is touched
      s.back = s.T - (s.T - p.room) * (Rin + L.R) / Rout;   // the face away from the hand
      s.probe += (s.surf - s.probe) * (1 - exp(-h / 4));
      if (held) { if (s.skin > HOT) s.burn += h / burnTime(s.skin); if (s.skin < 12) s.chill += h / coldTime(s.skin); if (s.skin < s.minSkin) s.minSkin = s.skin; if (s.skin > s.maxSkin) s.maxSkin = s.skin; }
      s.hot = s.skin > HOT; s.numb = s.skin < 7; s.done = s.x; s.mass_g = s.mass0 + s.o2_g; s.t += h;
    },
    audit(s) { return { energyErr: (s.C * s.T - s.E0 - s.Ein + s.Elost) / max(200, abs(s.Ein), abs(s.Elost)), massErr: s.x < -1e-9 || s.x > 1 + 1e-9 ? 1 : 0, belowFreezing: s.T < pack.freeze(s) - 0.5 }; },
    /* roughly where the liquid would start to freeze: −1.86 °C for each mol of particles a kg */
    freeze(s) { const p = s.p, X = CHEM[p.chem]; if (!p.water_g || X.how !== 'dissolve') return -99; const i = { cacl2: 3, cacl2d: 3, mgso4: 1.2, epsom: 1.2, urea: 0.8, nh4cl: 1.8, nacl: 1.9 }[p.chem]; return -1.86 * i * s.n0 * s.x / (p.water_g / 1000); }
  };

  /* ============ 3. BRIEFS and the SCORE ============ band: on the OUTSIDE of the pack, in the hand. limit: never hotter (colder) there. Our own rule for a school brief, inside the burn times above */
  const BRIEF = {
    warm: { kind: 'warm', name: 'Hand warmer', band: [38, 45], limit: 45, minutes: 20, ready: 10, mass: 120, cost: 1.00, room: 5, pocket: true, startT: 15, t: 5400 },
    cold: { kind: 'cold', name: 'Cold pack', band: [5, 15], limit: 5, minutes: 15, ready: 3, mass: 200, cost: 1.00, room: 20, pocket: false, startT: 20, t: 2400 }
  };
  /* the pack starts where the weather has left it. 'carried' (usual): Noor's in a coat pocket, halfway between 25 °C and the air; Leo's in the kit bag, halfway between an indoor 20 °C and the air.
     'cool bag': 15 °C. 'left out': the air's own temperature. At 0 °C or below the inner water bag is ice and a powder pack will not start. The halves are [EST] */
  const startFor = (kind, room, kept) => kept === 'left out' ? room : kept === 'cool bag' ? 15 : ((kind === 'cold' ? 20 : 25) + room) / 2;
  const soft = (v, good, bad) => clamp((v - bad) / (good - bad), 0, 1);  // 1 at good, 0 at bad, straight between: small changes, small changes
  const cache = {};
  function run(design, brief, o) {
    const b = Object.assign({}, BRIEF[(typeof brief === 'string' ? brief : null) || (brief && brief.kind) || CHEM[(design.chem || 'cacl2')].way], typeof brief === 'object' ? brief : null); o = o || {};
    const d = Object.assign({ room: b.room, pocket: b.pocket }, design); if (d.startT == null) d.startT = startFor(b.kind, d.room, d.kept); const key = JSON.stringify([d, b, o]); if (cache[key]) return cache[key]; const ks = Object.keys(cache); if (ks.length > 60) delete cache[ks[0]];
    const slow = CHEM[d.chem || 'cacl2'].how === 'air', T = o.t || (slow ? 36000 : b.t), h = slow ? 10 : 2, s = pack.init(d), rows = [], sqz = o.squeeze == null ? 0.5 : o.squeeze; let inBand = 0, first = null, longest = 0, now = 0, near = 0, peak = -99, low = 99, tPeak = 0;
    for (let t = 0; t <= T; t += h) {
      if (t % (slow ? 60 : 10) === 0) rows.push({ t, T: s.T, surf: s.surf, back: s.back, skin: s.skin, x: s.x, W: s.W, over_kPa: s.over_kPa });
      if (s.surf > peak) { peak = s.surf; if (b.kind === 'warm') tPeak = t; } if (s.surf < low) { low = s.surf; if (b.kind === 'cold') tPeak = t; }
      near += h * min(soft(s.surf, b.band[0], b.band[0] - 5), soft(-s.surf, -b.band[1], -b.band[1] - 5));   /* minutes just outside the band count in part, so the score has no cliffs */
      if (s.surf >= b.band[0] && s.surf <= b.band[1]) { inBand += h; now += h; if (now > longest) longest = now; if (first === null) first = t; } else now = 0;
      pack.step(s, { pop: t === 0, squeeze: t < 60 ? sqz : 0.1, held: true }, h);
    }
    const P = parts(d), min_ = longest / 60, best = b.kind === 'warm' ? peak : low, safe = s.burn < 1 && s.chill < 1 && s.minSkin > 2, sealed = !s.burst;
    const reach = b.kind === 'warm' ? soft(best, b.band[0], b.band[0] - 12) : soft(-best, -b.band[1], -b.band[1] - 10);
    /* what it does: 15 for the temperature, 30 for the minutes, 10 for being quick. Safety 20, mass 10, cost 10, waste 5 count in full only for a pack that works */
    const gentle = b.kind === 'warm' ? soft(peak, b.limit, b.limit + 8) : soft(-low, -b.limit, -b.limit + 5);
    const work = { reaches: 15 * reach, minutes: 15 * clamp(min_ / b.minutes, 0, 1) + 15 * clamp(near / 60 / b.minutes, 0, 1), ready: 10 * reach * soft((first === null ? tPeak : first) / 60, b.ready, b.ready * 3) }, share = (work.reaches + work.minutes + work.ready) / 55, k = 0.2 + 0.8 * share;
    const pts = Object.assign(work, { safe: 20 * k * (sealed ? min(gentle, soft(s.burn, 0.5, 1.5), soft(s.chill, 0.5, 1.5)) : 0), mass: 10 * k * soft(P.mass_g, b.mass * 0.6, b.mass * 1.4), cost: 10 * k * soft(P.cost, b.cost * 0.3, b.cost * 1.5), waste: 5 * k * (P.haz ? 0.4 : P.reusable ? 1 : 0.8) });
    const checks = { gentle: b.kind === 'warm' ? peak <= b.limit : low >= b.limit, reaches: reach >= 1, minutes: min_ >= b.minutes, ready: first !== null && first <= b.ready * 60, safe, sealed, mass: P.mass_g <= b.mass, cost: P.cost <= b.cost }; let sum = 0; for (const k in pts) sum += pts[k];
    return cache[key] = { rows, at: x => { let i = min(rows.length - 2, max(0, floor(x / (rows[1].t - rows[0].t)))); const A = rows[i], B = rows[i + 1], u = clamp((x - A.t) / (B.t - A.t), 0, 1), r = {}; for (const k in A) r[k] = A[k] + (B[k] - A[k]) * u; return r; },
      peak, low, best, tBest: tPeak, minutes: min_, minutesTotal: inBand / 60, firstIn_s: first, skinMax: s.maxSkin, skinMin: s.minSkin, burn: s.burn, chill: s.chill, burst: s.burst, frozen: s.frozen, startT: d.startT, over_kPa: max(...rows.map(r => r.over_kPa)), undissolved: CHEM[s.p.chem].how === 'dissolve' ? 1 - s.x : 0, used: s.x, mass_g: P.mass_g, cost: P.cost, costPerUse: P.costPerUse, haz: P.haz, bin: P.bin, reusable: P.reusable, checks, pass: Object.values(checks).every(Boolean), points: pts, score: sum, brief: b, end: s };
  }
  /* what one step of each control does: the honest iteration surface */
  function nudge(design, brief, key, by) { const a = run(design, brief), b = run(Object.assign({}, design, { [key]: (design[key] == null ? DEFAULT[key] : design[key]) + by }), brief); return { score: b.score - a.score, best: b.best - a.best, minutes: b.minutes - a.minutes, mass: b.mass_g - a.mass_g, cost: b.cost - a.cost, a, b }; }

  /* ============ 4. THE LOGGER ============ a probe taped to the outside: 4 s behind (or lag s), ±0.1 °C of flicker, 0.1 °C steps; the same run number gives the same readings */
  const hash = (a, b) => { let x = (a + 1) * 73856093 ^ (b + 1) * 19349663; for (let i = 0; i < 3; i++) x = Math.imul(x ^ (x >>> 16), 0x45d9f3b); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
  const PLACE = { hand: 'surf', inside: 'T', air: 'back' };             // where the probe is taped: outside under the hand, in the liquid, outside facing the air
  const logger = {
    PLACE,
    init: o => Object.assign({ every: 10, lag: 4, noise: 0.1, res: 0.1, run: 1, T: null, next: 0, t: 0, rows: [] }, o),
    step(g, T, dt) { if (g.T === null) g.T = T; g.T += (T - g.T) * (1 - exp(-dt / g.lag)); g.t += dt; while (g.t >= g.next - 1e-9) { const k = g.rows.length, e = (hash(g.run, 3 * k) + hash(g.run, 3 * k + 1) + hash(g.run, 3 * k + 2) - 1.5) * 2 * g.noise; g.rows.push({ t: g.next, T: round((g.T + e) / g.res) * g.res }); g.next += g.every; } return g; },
    of(r, o) { const g = logger.init(o); for (let t = 0; t <= r.rows[r.rows.length - 1].t; t += 2) logger.step(g, r.at(t)[PLACE[g.place] || 'surf'], t ? 2 : 1e-6); return g.rows; },
    /* reading too seldom: a clean clock-watcher's dots (every: s) against the real curve. answer null: too close to ask (0.8–1.5 °C) */
    miss(r, every) { const kind = r.brief.kind, end = r.rows[r.rows.length - 1].t; let seen = kind === 'warm' ? -99 : 99; for (let t = every; t <= end; t += every) { const v = r.at(t).surf; seen = kind === 'warm' ? max(seen, v) : min(seen, v); } const gap = abs(r.best - seen); return { seen, real: r.best, gap, answer: gap < 0.8 ? 'same' : gap > 1.5 ? 'less extreme' : null }; }
  };
  /* another trial of the "same" design: a student's hand is not a machine. mass ±2 %, water ±2 %, kneading and start differ a little */
  const trial = (design, brief, n) => { const e = k => (hash(n, k) + hash(n, k + 50) - 1), d = Object.assign({}, DEFAULT, design); return run(Object.assign({}, design, { solid_g: d.solid_g * (1 + 0.02 * e(1)), water_g: d.water_g * (1 + 0.02 * e(2)) }), brief, { squeeze: 0.5 + 0.3 * e(3) }); };

  /* ============ 5. THE CUP ============ tab 2: powders by the scoop into water in a foam cup, stirred; no hand. Cup 3 J/K, 0.04 W/K through the foam, open top 40 cm² that also steams a little [EST].
     Powders share the water; each is counted as if alone in it, but the two calcium chlorides share one limit, and so do the two magnesium sulfates */
  const FAMILY = { cacl2: 'ca', cacl2d: 'ca', mgso4: 'mg', epsom: 'mg' }, NAMEOF = k => CHEM[k].name, SCOOP = 10, MAXMIX = 60;
  const psat = T => 0.6108 * exp(17.27 * T / (T + 237.3));              // kPa, Tetens' formula
  /* pairs that may share a cup. Anything not listed is refused: with a reason if we know one, else "not tested" */
  const FINE = ['cacl2+cacl2d', 'epsom+mgso4', 'nacl+urea', 'nacl+nh4cl', 'nh4cl+urea', 'epsom+nacl', 'epsom+urea', 'epsom+nh4cl', 'cacl2+nacl', 'cacl2d+nacl', 'cacl2+urea', 'cacl2d+urea', 'cacl2+nh4cl', 'cacl2d+nh4cl', 'mgso4+nacl', 'mgso4+urea', 'mgso4+nh4cl', 'citric+nacl'];
  const REFUSE = [[['ca', 'mg'], 'Together they make a new solid, gypsum, and the cup turns to white paste. That is a different change.'], [['ca', 'citric'], 'Baking soda and calcium chloride make a new solid, chalk, and gas. That is a different change.'], [['nh4cl', 'citric'], 'Baking soda can free ammonia, a gas that stings eyes and nose.']];
  const pairKey = (a, b) => [a, b].sort().join('+');
  const cup = {
    SCOOP, MAXMIX,
    /* may these go in one cup? list of keys → {ok, why} */
    check(list) {
      const u = list.filter((k, i) => list.indexOf(k) === i);
      for (const k of u) { if (!CHEM[k]) return { ok: false, why: 'Not on the shelf.' }; if (k === 'iron') return { ok: false, why: 'Iron powder needs air, not a cup of water. Open its own packet.' }; if (k === 'acetate') return { ok: false, why: 'Sodium acetate stays in its own sealed pouch. Click it there.' }; }
      for (let i = 0; i < u.length; i++) for (let j = i + 1; j < u.length; j++) if (!FINE.includes(pairKey(u[i], u[j]))) { const tag = k => [k, FAMILY[k]], hit = REFUSE.find(([p]) => (tag(u[i]).includes(p[0]) && tag(u[j]).includes(p[1])) || (tag(u[j]).includes(p[0]) && tag(u[i]).includes(p[1]))); return { ok: false, why: hit ? hit[1] : 'Nobody has tested ' + NAMEOF(u[i]) + ' with ' + NAMEOF(u[j]) + ' here. Untested mixtures stay out.', pair: [u[i], u[j]] }; }
      return { ok: true, why: '' };
    },
    /* sealed: true ties the mixture into a 100 cm² pouch instead */
    init(o) { o = Object.assign({ water_g: 50, startT: 20, room: 20, sealed: false }, o); return { t: 0, water_g: clamp(o.water_g, 10, 300), T: o.startT, T0: o.startT, room: o.room, sealed: !!o.sealed, area: 100, probe: o.startT, shown: o.startT, in: {}, powder_g: 0, gas_mL: 0, over_kPa: 0, burst: false, steam_g: 0, left_g: 0, Q: 0, lost: 0, C0: 3 + clamp(o.water_g, 10, 300) * CW, C: 3 + clamp(o.water_g, 10, 300) * CW, Eadd: 0, quiet: 0, settled: false, hi: o.startT, lo: o.startT }; },
    /* tip in g grams (a scoop is 10). Refused: unsafe pair, more than 60 g in all, or a batch that would spit (over 90 °C) → {ok, why} */
    add(s, chem, g) {
      g = g == null ? SCOOP : max(0, g); const list = Object.keys(s.in).concat(chem), c = cup.check(list); if (!c.ok) return c; if (s.powder_g + g > MAXMIX + 1e-9) return { ok: false, why: 'The cup is full enough: 60 g of powder at most.' };
      const X = CHEM[chem], m = (((s.in[chem] || { g: 0 }).g) + g) / X.M / (s.water_g / 1000), hot = s.T + max(0, -(X.dH + X.slope * min(m, 12))) * 1000 * g / X.M / (s.C + g * (X.nW || 0) * 18.015 / X.M * CW); if (hot > 90) return { ok: false, why: 'That much at once could make the water spit. Use less powder or more water.' };
      const e = s.in[chem] || (s.in[chem] = { g: 0, x: 0 }); e.g += g; s.powder_g += g; const dC = g * (X.nW || 0) * 18.015 / X.M * CW + g * (X.c || 0); s.Eadd += dC * (s.room - s.T0); s.T = (s.C * s.T + dC * s.room) / (s.C + dC); s.C += dC; s.quiet = 0; s.settled = false; return { ok: true, why: '' };
    },
    /* o: {stir 0..1} */
    step(s, o, dt) { const n = max(1, ceil(dt / 0.5 - 1e-9)); for (let i = 0; i < n; i++) cup._sub(s, clamp(o && o.stir != null ? +o.stir : 0.5, 0, 1), dt / n); return s; },
    _sub(s, st, h) {
      const T0 = s.T; let q = 0, left = 0; const full = {};
      for (const k in s.in) if (FAMILY[k]) { const e = s.in[k], X = CHEM[k], a = 1 - X.nW * 18.015 / X.M; full[FAMILY[k]] = (full[FAMILY[k]] || 0) + e.g * e.x * a; }      // water-free grams already in the water, by family
      if (!s.burst) for (const k in s.in) {
        const e = s.in[k], X = CHEM[k]; if (!(e.g > 0)) continue; const a = 1 - (X.nW || 0) * 18.015 / X.M, limit = X.sol ? interp(X.sol, s.T) / 100 * (s.water_g + (1 - a) * e.g * e.x) : Infinity, now = FAMILY[k] ? full[FAMILY[k]] : e.g * e.x * a, under = X.sol ? 1 - now / limit : 1, rest = e.g * (1 - e.x); let d = 0;
        if (under > 0) d = min(rest, X.sol ? (limit - now) / a : Infinity, 1.5 * e.g * pow(1 - e.x, 2 / 3) * under * (0.25 + 2.5 * st) / X.tau * h); else d = -min(e.g * e.x, (now - limit) / a) * (1 - exp(-h / 30));
        const was = e.g * e.x; e.x = clamp((was + d) / e.g, 0, 1); if (FAMILY[k]) full[FAMILY[k]] += (e.g * e.x - was) * a; const m = e.g * e.x / X.M / (s.water_g / 1000); q -= (X.dH + 2 * X.slope * min(m, 12)) * 1000 * (e.g * e.x - was) / X.M; if (X.gas && d > 0) { s.gas_mL += d / X.M * 24055; }
      }
      for (const k in s.in) left += s.in[k].g * (1 - s.in[k].x);
      s.left_g = left; let lose = 0.04 * (s.T - s.room); if (!s.sealed) { const w = 0.13 / 3.6 * 0.004 * max(0, psat(s.T) - 0.5 * psat(s.room)); lose += w * 2450; s.steam_g += w * h; }
      if (s.sealed && s.gas_mL > 0 && !s.burst) { const V = max(0, s.gas_mL - 0.8 * s.water_g), room = 2.2 * s.area; s.swell_mL = min(V, room); s.over_kPa = max(0, V / room - 1) * P0; if (s.over_kPa > 30) { s.burst = true; s.over_kPa = 0; } }
      s.T += (q - lose * h) / s.C; s.Q += q; s.lost += lose * h; s.probe += (s.T - s.probe) * (1 - exp(-h / 4)); s.shown = round(s.probe * 10) / 10; s.hi = max(s.hi, s.probe); s.lo = min(s.lo, s.probe); const calm = abs(q) / h < 0.5 && abs(s.T - s.probe) < 0.6; s.quiet = calm ? s.quiet + h : 0; s.settled = s.powder_g > 0 && s.quiet >= 5; s.scald = s.probe > 50;   /* scald: too hot to hold or tip near skin */
       s.t += h;
    },
    /* one whole cup. powders: [{chem, g, at (s, default 0)}] → rows {t, T, probe, shown, left_g}, change (furthest shown − start), refused */
    run(o) {
      o = Object.assign({ water_g: 50, startT: 20, stir: 0.5, t: 300, powders: [] }, o); const s = cup.init(o), rows = [], q = o.powders.map(p => Object.assign({ at: 0 }, p)); let refused = null, doneAt = null; const from = s.shown;
      for (let t = 0; t <= o.t; t++) { for (const p of q) if (p.at === t) { const a = cup.add(s, p.chem, p.g); if (!a.ok && !refused) refused = a.why; } rows.push({ t, T: s.T, probe: s.probe, shown: s.shown, left_g: s.left_g }); if (doneAt === null && s.settled) doneAt = t; cup.step(s, { stir: o.stir }, 1); }
      const up = s.hi - from, dn = from - s.lo, change = round((up >= dn ? up : -dn) * 10) / 10; return { rows, at: t => rows[clamp(round(t), 0, rows.length - 1)], start: from, change, furthest: round((from + change) * 10) / 10, settled_s: doneAt, left_g: s.left_g, burst: s.burst, gas_mL: s.gas_mL, refused, end: s };
    },
    /* the guess: 5 °C or more is "much", under 3 "hardly", between: null, do not ask */
    answer(o) { const r = cup.run(o); return r.refused ? null : r.change >= 5 ? 'much warmer' : r.change <= -5 ? 'much colder' : abs(r.change) < 3 ? 'hardly' : null; },
    audit(s) { return { energyErr: (s.C * (s.T - s.T0) - s.Q + s.lost - s.Eadd) / max(200, abs(s.Q)) }; }
  };

  /* ============ 6. THE CLICKER ============ sodium acetate pouch on the bench, start to finish and back again.
     bath: 'air' | 'boiling' (100 °C water all round) | 'cold' (10 °C water). It sets only after a click or if a crystal is left from last time; it is ready again only when EVERY crystal has melted and it has cooled */
  const clicker = {
    init(o) { o = Object.assign({ solid_g: 50, extraWater_g: 5, startT: 20, room: 20 }, o); const C = POUCH.C + o.solid_g * CHEM.acetate.c + o.extraWater_g * CW; return { t: 0, g: o.solid_g, w: o.extraWater_g, room: o.room, C, T: o.startT, T0: o.startT, x: 0, set: 0, wave: 0, seeded: false, uses: 0, state: 'clear, ready', Q: 0, lost: 0 }; },
    /* o: {click: true once, bath} */
    step(s, o, dt) { o = o || {}; if (o.click && !s.seeded && s.T < setsAt(s.g, s.w, 0) - 0.5) { s.seeded = true; s.uses++; s.wave = 0; } const n = max(1, ceil(dt / 0.5 - 1e-9)); for (let i = 0; i < n; i++) clicker._sub(s, o.bath || 'air', dt / n); return s; },
    _sub(s, bath, h) {
      const Tb = bath === 'boiling' ? 100 : bath === 'cold' ? 10 : s.room, G = 0.02 / (RGEL / 2 + (bath === 'air' ? 0.1 : 0.003)), out = G * (s.T - Tb) * h; let q = 0;
      if (s.seeded) { s.wave = min(1, s.wave + h / 10);                 // needles cross the 10 cm pouch in about 10 s [EST]
        const gap = setsAt(s.g, s.w, s.x) - s.T, need = gap * s.C / (s.g * CHEM.acetate.L), d = clamp(need * (1 - exp(-h / 6)), -s.x, s.wave - s.x); if (d < 0 || s.x < s.wave) { s.x += d; q = d * s.g * CHEM.acetate.L; } if (s.x < 1e-4 && s.wave >= 1 && s.T > 50) { q -= s.x * s.g * CHEM.acetate.L; s.x = 0; s.seeded = false; s.wave = 0; } }
      s.T += (q - out) / s.C; s.Q += q; s.lost += out; s.set = s.x; s.t += h;
      s.state = s.seeded ? (bath === 'boiling' ? 'melting: crystals left' : s.x < 0.98 && s.T > 30 ? 'setting' : 'set') : s.T > 45 ? 'clear, still hot' : 'clear, ready';
    },
    /* a full round: click, let it set for useMin, boil for boilMin, cool for coolMin → is it ready again? */
    round(o) { o = Object.assign({ useMin: 60, boilMin: 15, coolMin: 90 }, o); const s = clicker.init(o), rows = []; let k = 0; const go = (min_, c) => { for (let i = 0; i < min_ * 60; i++, k++) { if (k % 10 === 0) rows.push({ t: k, T: s.T, set: s.x }); clicker.step(s, i ? { bath: c.bath } : c, 1); } }; clicker.step(s, { click: true }, 1); go(o.useMin, {}); const setAfter = s.x; go(o.boilMin, { bath: 'boiling' }); const melted = !s.seeded; go(o.coolMin, {}); return { rows, setAfter, melted, ready: !s.seeded && s.T < 45, end: s }; },
    audit: s => ({ energyErr: (s.C * (s.T - s.T0) - s.Q + s.lost) / max(500, abs(s.Q), abs(s.lost)) })
  };

  /* ============ 7. TAB 1: a block kept at one temperature against skin, and the two flags ============ */
  const hold = {
    init: o => ({ t: 0, T: o && o.T != null ? o.T : 32, layers: [32, 34, 35.5, 36.5], harm: 0, numb: false }),
    /* metal block: the outer skin takes its temperature within seconds. layers: skin, under it, deeper, blood; harm 1 = a burn (or cold harm) */
    step(s, o, dt) { s.T = o && o.T != null ? clamp(o.T, 0, 60) : s.T; const n = min(600, max(1, ceil(dt / 2))), h = dt / n, L = s.layers; for (let i = 0; i < n; i++) { L[0] += ((s.T * 0.95 + L[1] * 0.05) - L[0]) * (1 - exp(-h / 4)); L[1] += (L[0] * 0.55 + L[2] * 0.45 - L[1]) * (1 - exp(-h / 40)); L[2] += (L[1] * 0.35 + CORE * 0.65 - L[2]) * (1 - exp(-h / 150)); s.harm += L[0] > HOT || s.T > HOT ? h / burnTime(s.T) : L[0] < 12 ? h / coldTime(max(s.T, L[0])) : 0; } s.numb = L[0] < 7; s.t += dt; return s; },   // layer mixing [EST], for the picture; harm uses the block's own temperature, as the published times do
    /* 'none' | 'slow burn' | 'seconds' | 'cold harm' ; null: too near to call, do not ask */
    answer(T, secs) { if (T > HOT) { const b = burnTime(T); if (b < 10) return secs > 1.5 * b ? 'seconds' : null; const q = secs / b; return q < 0.5 ? 'none' : q > 1.5 ? 'slow burn' : null; } if (T < 12) { const q = secs / coldTime(T); return q < 0.5 ? 'none' : q > 1.5 ? 'cold harm' : null; } return T >= 15 ? 'none' : null; },
    /* the student's two flags for a job of so many minutes → {ok, why} */
    flags(kind, lo, hi, minutes) {
      const m = (minutes || 20) * 60; if (!(hi > lo)) return { ok: false, why: 'The upper flag must stand above the lower one.' }; if (hi - lo < 3) return { ok: false, why: 'Too narrow: no pack can stay within ' + (hi - lo).toFixed(0) + ' °C.' };
      if (kind === 'warm') { if (hi > HOT && burnTime(hi) < 2 * m) return { ok: false, why: 'Skin kept at ' + hi.toFixed(0) + ' °C is burned in ' + spoken(burnTime(hi)) + '. Too close for a ' + (minutes || 20) + ' minute job.' }; if (lo < 34) return { ok: false, why: 'Below about 34 °C a pack feels no warmer than your own skin.' }; }
      else { if (lo < 5) return { ok: false, why: 'Under 5 °C the skin goes numb fast and stops warning you.' }; if (hi > 20) return { ok: false, why: 'Above 20 °C a pack hardly feels cold.' }; }
      return { ok: true, why: '' };
    }
  };
  const spoken = s => s < 90 ? 'about ' + max(1, round(s)) + ' seconds' : s < 5400 ? 'about ' + round(s / 60) + ' minutes' : 'about ' + round(s / 3600) + ' hours';

  /* ============ 8. TABS 4 AND 5: one change at a time; the same pack in other weather; whose is cheaper ============ */
  const KEYS = ['chem', 'solid_g', 'water_g', 'layer', 'side', 'gel', 'holes', 'extraWater_g'], full = d => { const q = norm(d); if (CHEM[q.chem].how === 'crystal' || CHEM[q.chem].how === 'air') q.water_g = 0; else q.extraWater_g = 0; if (CHEM[q.chem].how !== 'air') q.holes = 0; return q; };
  /* a → b in the hand. answer 'hotter' | 'colder' | 'same' | 'more than one change' | 'no change' | null (0.5–1.5 °C: do not ask) */
  function versus(a, b, brief) { const A = full(a), B = full(b), changed = KEYS.filter(k => A[k] !== B[k]), x = run(a, brief), y = run(b, brief), d = y.best - x.best; return { changed, best: d, minutes: y.minutes - x.minutes, before: x, after: y, answer: !changed.length ? 'no change' : changed.length > 1 ? 'more than one change' : abs(d) < 0.5 ? 'same' : d >= 1.5 ? 'hotter' : d <= -1.5 ? 'colder' : null }; }
  /* the pack handed over. w: {room, wind, pocket, kept: 'carried'|'cool bag'|'left out'}
     answer: 'yes' | 'too hot' | 'too cold' | 'too short' | 'never reaches' | 'too slow' | 'frozen' | null (within 2 min or 1 °C of a border)
     cause, when it fails: 'start' if the same pack in the same weather passes when it begins at the brief's own temperature, else 'weather'; 'design' if it fails at home too */
  function weather(design, person, w) {
    const b = BRIEF[person], own = Object.assign({}, design); delete own.startT; const home = run(own, person), d = Object.assign({}, own, w), r = run(d, person), warm = person === 'warm', c = r.checks; let a = r.frozen ? 'frozen' : !c.gentle || !c.safe ? (warm ? 'too hot' : 'too cold') : !c.reaches ? 'never reaches' : !c.minutes ? 'too short' : !c.ready ? 'too slow' : 'yes';
    const border = warm ? min(abs(r.best - b.band[0]), abs(r.best - b.limit)) : min(abs(r.best - b.band[1]), abs(r.best - b.limit)), close = !r.frozen && (border < 1 || (c.reaches && abs(r.minutes - b.minutes) < 2) || (r.firstIn_s !== null && abs(r.firstIn_s / 60 - b.ready) < 0.5));
    const works = q => q.checks.gentle && q.checks.safe && q.checks.reaches && q.checks.minutes && q.checks.ready && !q.frozen, cause = works(r) ? null : !works(home) ? 'design' : works(run(Object.assign({}, d, { startT: b.startT }), person)) ? 'start' : 'weather';
    return { run: r, home, answer: close ? null : a, result: a, close, cause, startT: r.startT };
  }
  /* on which use does the reusable pack (price A) become the cheaper choice against one that works once (price B)? */
  const cheaperOn = (A, B, usesA) => { for (let n = 1; n <= (usesA || 50); n++) if (A < n * B - 1e-9) return n; return null; };
  /* rival packs that meet the brief, each worse at something */
  const TEAMS = { warm: { A: { chem: 'acetate', solid_g: 50, layer: 'felt' }, B: { chem: 'mgso4', solid_g: 20, water_g: 70, layer: 'felt' } }, cold: { A: { chem: 'nh4cl', solid_g: 30, water_g: 90, layer: 'foam', side: 'back' }, B: { chem: 'urea', solid_g: 40, water_g: 110, layer: 'foam', side: 'back' } } };

  root.M7B5 = { CHEM, LAYER, POUCH, DEFAULT, BRIEF, pack, parts, run, nudge, logger, trial, burnTime, coldTime, cup, clicker, hold, spoken, startFor, versus, weather, cheaperOn, TEAMS };
})(typeof globalThis !== 'undefined' ? globalThis : this);
