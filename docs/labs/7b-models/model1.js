/* 7B-1 The Change Detective — the models (no drawing, no DOM, no random, no clock).
   Units: g, mL, s, °C, J, W, mmol, kPa unless a name says otherwise.
   Sources, by tag:
   [CRC] CRC Handbook of Chemistry and Physics; [NBS] NBS Tables of Chemical Thermodynamic Properties (1982), 25 °C;
   [PC]  PubChem compound pages, read for this file; [WP] Wikipedia chemical data boxes, read for this file;
   [EST] an estimate: no source found; chosen so that the time is one a class would recognise. */
(function (root) {
  'use strict';
  const { exp, max, min, pow, sqrt, abs, floor, ceil } = Math;       // local names: faster
  const R = 8.314, P0 = 101.325, ROOM = 20, CW = 4.18;               // J/(mol K), kPa (1 atm), °C, J/(g K) of water
  const VM = R * 293.15 / P0;                                         // 24.05 mL per mmol of any gas at 20 °C
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const keep = (box, key, make) => { if (box[key]) return box[key]; const ks = Object.keys(box); if (ks.length > 80) delete box[ks[0]]; return box[key] = make(); };
  const lerpRows = (rows, t) => {                                     // rows at equal or unequal times → every number at time t
    const n = rows.length; if (t <= rows[0].t) return Object.assign({}, rows[0]); if (t >= rows[n - 1].t) return Object.assign({}, rows[n - 1]);
    let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (rows[m].t <= t) a = m; else b = m; }
    const A = rows[a], B = rows[b], u = (t - A.t) / (B.t - A.t || 1), o = {};
    for (const k in A) o[k] = typeof A[k] === 'number' ? A[k] + (B[k] - A[k]) * u : A[k];
    return o;
  };
  /* vapour pressure of water, kPa: Antoine constants 8.07131, 1730.63, 233.426 (1–100 °C, mmHg); Clausius–Clapeyron above */
  const psat = T => T <= 100 ? pow(10, 8.07131 - 1730.63 / (233.426 + T)) * 0.133322 : P0 * exp(40660 / R * (1 / 373.15 - 1 / (T + 273.15)));
  const P_AIR = 0.5 * psat(ROOM);                                     // room air at 50 % humidity
  const hg = T => 2501 + 1.75 * T;                                    // J/g, water vapour against liquid at 0 °C (steam tables: 2676 at 100 °C, 2538 at 20 °C)
  const HG = hg(100), LV = HG - CW * 100;                             // 2258 J/g to boil
  const KEV = 0.13 / 3.6;                                             // g/(m² s kPa): an open warm water surface in still air [EST, from pool-evaporation formulas]
  const lossH = mL => 0.011 * pow(max(1, mL), 2 / 3);       // W/K, sides of an open beaker, evaporation counted apart [EST]

  /* ============ 1. SUBSTANCES ============
     rho g/cm³ · mp °C (dec: it decomposes there instead of melting) · sol g per 100 g water at 20 °C (null: is water) · mag · cond (as a solid)
     est lists the fields that are estimates or depend on the sample. */
  const SUB = {
    water:   { name: 'water', f: 'H2O', col: '#DDEFF8', rho: 0.998, mp: 0, sol: null, mag: false, cond: false },                       // CRC
    ice:     { name: 'ice', f: 'H2O', col: '#EAF5FB', rho: 0.917, mp: 0, sol: null, mag: false, cond: false },                         // CRC
    wax:     { name: 'paraffin wax', f: 'C25H52', col: '#F1ECD8', rho: 0.90, mp: 58, sol: 0, mag: false, cond: false, est: ['rho', 'mp'] }, // a mixture: 0.88–0.92; 46–68 °C by grade
    nacl:    { name: 'salt', f: 'NaCl', col: '#FBFBFB', rho: 2.17, mp: 801, sol: 35.9, mag: false, cond: false },                      // PC 2.17, 800.7; CRC 35.9
    sugar:   { name: 'sugar', f: 'C12H22O11', col: '#FAF8F2', rho: 1.587, mp: 186, dec: true, sol: 204, mag: false, cond: false },     // PC 1.58–1.59, 185.5 (browns as it melts, 160–186); CRC 204
    mg:      { name: 'magnesium', f: 'Mg', col: '#C7CDD4', rho: 1.738, mp: 650, sol: 0, mag: false, cond: true },                      // PC
    mgcl2:   { name: 'magnesium chloride, water-free', f: 'MgCl2', col: '#F6F6F4', rho: 2.32, mp: 714, sol: 54.5, mag: false, cond: false }, // PC 2.32, 714, 54.3–54.6
    mgcl2_6: { name: 'magnesium chloride crystals', f: 'MgCl2·6H2O', col: '#F8F8F8', rho: 1.569, mp: 117, dec: true, sol: 167, mag: false, cond: false, est: ['sol'] }, // WP; sol worked from 54.5 g water-free. THIS is what dries out of the solution
    mgoh2:   { name: 'magnesium hydroxide', f: 'Mg(OH)2', col: '#FAFAFA', rho: 2.34, mp: 350, dec: true, sol: 0.0007, mag: false, cond: false }, // CRC 2.37, WP 2.3446
    nahco3:  { name: 'baking soda', f: 'NaHCO3', col: '#F7F7F4', rho: 2.20, mp: 50, dec: true, sol: 9.6, mag: false, cond: false },    // PC 2.20, slow loss of CO2 from 50 °C, fast above 109
    naac:    { name: 'sodium acetate, water-free', f: 'NaC2H3O2', col: '#F5F5F2', rho: 1.528, mp: 324, sol: 46.5, mag: false, cond: false }, // PC (46.5 against the stable trihydrate; tables also give 123 for the water-free solid)
    naac_3:  { name: 'sodium acetate crystals', f: 'NaC2H3O2·3H2O', col: '#F7F7F5', rho: 1.45, mp: 58, sol: 77, mag: false, cond: false, est: ['sol'] },   // WP; what dries out below 58 °C
    na2co3:  { name: 'washing soda, water-free', f: 'Na2CO3', col: '#F8F8F6', rho: 2.54, mp: 851, sol: 21.5, mag: false, cond: false }, // PC 2.54; CRC
    fe:      { name: 'iron', f: 'Fe', col: '#7E848C', rho: 7.87, mp: 1538, sol: 0, mag: true, cond: true },                            // PC
    cu:      { name: 'copper', f: 'Cu', col: '#B8653A', rho: 8.96, mp: 1085, sol: 0, mag: false, cond: true },                         // PC
    feso4_7: { name: 'iron sulfate crystals', f: 'FeSO4·7H2O', col: '#B9DDA8', rho: 1.895, mp: 64, dec: true, sol: 26.5, mag: false, cond: false, est: ['sol'] }, // PC 1.895; sol read between 20.0 (10 °C) and 29.5 (25 °C)
    cuso4_5: { name: 'blue copper sulfate crystals', f: 'CuSO4·5H2O', col: '#2F7FD9', rho: 2.286, mp: 110, dec: true, sol: 32.0, mag: false, cond: false }, // PC 2.286, "decomp above 110", 317 g/L
    cuso4:   { name: 'dried white copper sulfate', f: 'CuSO4', col: '#EEF0EE', rho: 3.60, mp: 590, dec: true, sol: 20.3, mag: false, cond: false }, // PC
    caco3:   { name: 'calcium carbonate', f: 'CaCO3', col: '#F4F3EE', rho: 2.71, mp: 825, dec: true, sol: 0.0013, mag: false, cond: false }, // PC: 825 °C, 0.001 %
    cacl2:   { name: 'calcium chloride', f: 'CaCl2', col: '#F6F6F3', rho: 2.15, mp: 772, sol: 74.5, mag: false, cond: false },         // PC
    mgo:     { name: 'magnesium oxide', f: 'MgO', col: '#F7F7F5', rho: 3.58, mp: 2825, sol: 0.0086, mag: false, cond: false },         // PC
    s:       { name: 'sulfur', f: 'S', col: '#E9CF3A', rho: 2.07, mp: 115.2, sol: 0, mag: false, cond: false },                        // PC
    fes:     { name: 'iron sulfide', f: 'FeS', col: '#2B2A2C', rho: 4.84, mp: 1194, sol: 0.0006, mag: false, cond: true, est: ['mag'] }, // PC/WP 4.84, 1194 (CRC 4.7, 1188). RSC: a strong magnet may tug a real, imperfect lump
    carbon:  { name: 'carbon (char)', f: 'C', col: '#151414', rho: 1.5, mp: 3640, dec: true, sol: 0, mag: false, cond: true, est: ['rho'] }, // graphite 2.2; char is porous. Turns straight to gas
    fe2o3:   { name: 'iron oxide (rust)', f: 'Fe2O3', col: '#9A4A26', rho: 5.24, mp: 1565, sol: 0, mag: false, cond: false },          // PC (real rust holds water and is lighter, 3.4–4)
    caoh2:   { name: 'calcium hydroxide', f: 'Ca(OH)2', col: '#FAFAF7', rho: 2.24, mp: 580, dec: true, sol: 0.173, mag: false, cond: false }, // PC
    bcc:     { name: 'copper carbonate, basic', f: 'Cu2CO3(OH)2', col: '#6FC3B2', rho: 4.0, mp: 200, dec: true, sol: 0, mag: false, cond: false } // CRC (malachite)
  };
  const AW = { H: 1.008, C: 12.011, N: 14.007, O: 15.999, Na: 22.990, Mg: 24.305, S: 32.06, Cl: 35.45, Ca: 40.078, Fe: 55.845, Cu: 63.546 }; // IUPAC

  /* ============ 2. ATOMS: formulas counted, both sides ============ */
  function count(f) {                                                 // 'CuSO4·5H2O' → {Cu:1,S:1,O:9,H:10}
    const out = {};
    f.split('·').forEach(part => {
      const m = /^(\d*)(.*)$/.exec(part), k = +(m[1] || 1), st = [{}]; let t; const re = /([A-Z][a-z]?)(\d*)|(\()|(\))(\d*)/g;
      while ((t = re.exec(m[2]))) {
        if (t[1]) st[st.length - 1][t[1]] = (st[st.length - 1][t[1]] || 0) + +(t[2] || 1);
        else if (t[3]) st.push({});
        else { const g = st.pop(), q = +(t[5] || 1), b = st[st.length - 1]; for (const e in g) b[e] = (b[e] || 0) + g[e] * q; }
      }
      for (const e in st[0]) out[e] = (out[e] || 0) + st[0][e] * k;
    });
    return out;
  }
  const molar = f => { const c = count(f); let m = 0; for (const e in c) m += c[e] * AW[e]; return m; };
  for (const k in SUB) SUB[k].M = molar(SUB[k].f);
  const RX = {                                                        // [how many, formula]; left what goes in, right what comes out
    fe_cuso4:  { L: [[1, 'Fe'], [1, 'CuSO4']], R: [[1, 'FeSO4'], [1, 'Cu']], word: 'iron + copper sulfate → iron sulfate + copper' },
    hcl_naoh:  { L: [[1, 'HCl'], [1, 'NaOH']], R: [[1, 'NaCl'], [1, 'H2O']], word: 'hydrochloric acid + sodium hydroxide → sodium chloride + water' },
    hcl_soda:  { L: [[1, 'HCl'], [1, 'NaHCO3']], R: [[1, 'NaCl'], [1, 'H2O'], [1, 'CO2']], word: 'hydrochloric acid + baking soda → sodium chloride + water + carbon dioxide' },
    cacl_carb: { L: [[1, 'CaCl2'], [1, 'Na2CO3']], R: [[1, 'CaCO3'], [2, 'NaCl']], word: 'calcium chloride + sodium carbonate → calcium carbonate + sodium chloride' },
    cu_carb:   { L: [[2, 'CuCl2'], [2, 'Na2CO3'], [1, 'H2O']], R: [[1, 'Cu2CO3(OH)2'], [4, 'NaCl'], [1, 'CO2']], word: 'copper chloride + sodium carbonate + water → basic copper carbonate + sodium chloride + carbon dioxide' },
    cuso_carb: { L: [[2, 'CuSO4'], [2, 'Na2CO3'], [1, 'H2O']], R: [[1, 'Cu2CO3(OH)2'], [2, 'Na2SO4'], [1, 'CO2']], word: 'copper sulfate + sodium carbonate + water → basic copper carbonate + sodium sulfate + carbon dioxide' },
    mgoh2_hcl: { L: [[1, 'Mg(OH)2'], [2, 'HCl']], R: [[1, 'MgCl2'], [2, 'H2O']], word: 'magnesium hydroxide + hydrochloric acid → magnesium chloride + water' },
    mg_o2:     { L: [[2, 'Mg'], [1, 'O2']], R: [[2, 'MgO']], word: 'magnesium + oxygen → magnesium oxide' },
    fe_s:      { L: [[1, 'Fe'], [1, 'S']], R: [[1, 'FeS']], word: 'iron + sulfur → iron sulfide' },
    dehyd:     { L: [[1, 'CuSO4·5H2O']], R: [[1, 'CuSO4'], [5, 'H2O']], word: 'blue copper sulfate crystals → white copper sulfate + water' },
    soda_vin:  { L: [[1, 'NaHCO3'], [1, 'HC2H3O2']], R: [[1, 'NaC2H3O2'], [1, 'H2O'], [1, 'CO2']], word: 'baking soda + acetic acid (in vinegar) → sodium acetate + water + carbon dioxide' },
    mg_hcl:    { L: [[1, 'Mg'], [2, 'HCl']], R: [[1, 'MgCl2'], [1, 'H2']], word: 'magnesium + hydrochloric acid → magnesium chloride + hydrogen' },
    fe_o2:     { L: [[4, 'Fe'], [3, 'O2']], R: [[2, 'Fe2O3']], word: 'iron + oxygen → iron oxide' }
  };
  const sideCount = side => { const o = {}; side.forEach(([n, f]) => { const c = count(f); for (const e in c) o[e] = (o[e] || 0) + n * c[e]; }); return o; };
  const sideList = side => { const a = []; side.forEach(([n, f]) => { for (let i = 0; i < n; i++) { const c = count(f); for (const e in c) for (let j = 0; j < c[e]; j++) a.push({ el: e, in: f, mol: f + '#' + (i + 1) }); } }); return a; };
  const atoms = {
    RX, count, molar,
    before: k => sideCount(RX[k].L), after: k => sideCount(RX[k].R),
    /* every atom before is matched to one atom of the same element after: [{el, from, to}] ; null if any atom has no partner */
    pairs: k => { const L = sideList(RX[k].L), Q = sideList(RX[k].R); if (L.length !== Q.length) return null; const out = []; for (const a of L) { const i = Q.findIndex(b => b.el === a.el); if (i < 0) return null; out.push({ el: a.el, from: a.mol, to: Q[i].mol }); Q.splice(i, 1); } return out; },
    balanced: k => atoms.pairs(k) !== null && abs(atoms.massOf(RX[k].L) - atoms.massOf(RX[k].R)) < 1e-9,
    massOf: side => side.reduce((s, [n, f]) => s + n * molar(f), 0)
  };

  /* ============ 3. TAB 1 — a beaker on a hot plate and a 25 mL tube of water hanging mouth-down in it ============
     Three heat stores: beaker (with its water and ice), the water column still in the tube, the glass round the gas. */
  const PLATE = 0.6, C_BEAK = 84, TUBE = 25, C_TUBE = 15, A_BEAK = 38e-4;  // share of the plate's power that arrives [EST]; 100 g and 18 g of glass × 0.84 J/(g K); m² of open water
  const CATCH = 0.15;                                                 // share of the bubbles that rise into the tube: its mouth covers 7 %, but it hangs over the hot middle [EST]
  /* air held by water, mL (at 0 °C, 1 atm) per L, under moist air at 1 atm: 0.79 N2 + 0.21 O2 Bunsen coefficients [CRC/Lange] × (1 − water-vapour share) */
  const AIRSOL = [[0, 28.7], [20, 18.3], [40, 13.2], [60, 9.8], [80, 6.0], [100, 0]];
  const airSol = T => { if (T <= 0) return 28.7; for (let i = 1; i < 6; i++) if (T <= AIRSOL[i][0]) { const a = AIRSOL[i - 1], b = AIRSOL[i]; return a[1] + (b[1] - a[1]) * (T - a[0]) / 20; } return 0; };
  const swap = (G, dT, h, Ca, Cb) => G * dT * h / (1 + G * h * (1 / Ca + 1 / Cb));   // heat across G in time h, never past equal temperatures
  const boil = {
    init(o) {
      const ice = max(0, o.ice_g || 0), water = max(5, o.water_g == null ? 160 : o.water_g), T = ice > 0 ? 0 : o.T0 == null ? ROOM : o.T0;
      const s = { t: 0, T, ice, water, col: TUBE, Tcol: T, Ttube: T, air: 0, stm: 0, airB: airSol(T) * water / 1000 / 22.414, airC: airSol(T) * TUBE / 1000 / 22.414,
        air_mL: 0, steam_mL: 0, gas_mL: 0, out_g: 0, smallBub: 0, boil: 0, vap_gps: 0, dry: false, Ein: 0, Elost: 0, Eout: 0 };   // air, stm, airB, airC in mmol
      s.M0 = water + ice + TUBE; s.H0 = boil.heat(s); s.A0 = s.airB + s.airC; s.airOut = 0; return s;
    },
    heat: s => (C_BEAK + CW * s.water) * s.T - 334 * s.ice + CW * s.col * s.Tcol + C_TUBE * s.Ttube + s.stm * 0.018015 * HG,
    step(s, o, dt) { const n = max(1, ceil(dt / 0.1 - 1e-9)); for (let i = 0; i < n; i++) boil._sub(s, o, dt / n); return s; },
    _sub(s, o, h) {
      const over = !!o.over, jk = clamp(+o.jacket || 0, 0, 1), cap = over && !s.dry ? CATCH : 0;
      // the beaker
      const qin = s.dry ? 0 : PLATE * clamp(o.W || 0, 0, 600) * h, ql = lossH(s.water + s.ice) * (s.T - ROOM) * h;
      s.Ein += qin; s.Elost += ql;
      let q = qin - ql, mv = 0;
      let me = max(0, KEV * A_BEAK * (psat(s.T) - P_AIR)) * h; if (me > s.water * 0.5) me = 0;
      s.water -= me; s.out_g += me; s.Eout += me * hg(s.T); q -= me * (hg(s.T) - CW * s.T);
      const Cb = C_BEAK + CW * s.water, qc = swap(1.0, s.T - s.Tcol, h, Cb, max(0.5, CW * s.col)); q -= qc; s.Tcol += qc / max(0.5, CW * s.col); // stirring between tube and beaker, 1 W/K [EST]
      if (s.col * CW < 0.5) { q += qc * (1 - s.col * CW / 0.5); }                         // a nearly empty tube holds almost no heat
      if (s.ice > 0 && q > 0) { const m = min(s.ice, q / 334); s.ice -= m; s.water += m; q -= m * 334; }
      if (q !== 0 && s.ice > 0 && q < 0) { const m = -q / 334; if (s.water > m) { s.ice += m; s.water -= m; q = 0; } }
      s.T += q / (C_BEAK + CW * s.water);
      if (s.T > 100) { mv = min((s.T - 100) * (C_BEAK + CW * s.water) / LV, s.water); s.T = 100; s.water -= mv; }
      if (s.water < 2) { s.dry = true; }
      s.vap_gps = mv / h; s.boil = clamp(mv / h * LV / (PLATE * 600), 0, 1);
      // steam caught: it first has to heat the water in the tube, collapsing in it with a knock
      let mc = mv * cap; const mo = mv - mc; s.out_g += mo; s.Eout += mo * HG;
      const need = max(0, CW * s.col * (99.8 - s.Tcol) / LV), dm = min(mc, need);
      if (dm > 0) { s.Tcol = (s.Tcol * CW * s.col + dm * HG) / (CW * (s.col + dm)); s.col += dm; mc -= dm; }
      s.stm += mc / 0.018015;
      // dissolved air comes out as small bubbles while the water warms; 45 s, faster once boiling scrubs it [EST]
      const eqB = airSol(s.T) * s.water / 1000 / 22.414, eqC = airSol(s.Tcol) * s.col / 1000 / 22.414;
      const rB = max(0, s.airB - eqB) * (1 - exp(-h / (s.boil > 0.02 ? 15 : 45))), rC = max(0, s.airC - eqC) * (1 - exp(-h / 45));
      s.airB -= rB; s.airC -= rC; s.air += rB * cap + rC; s.airOut += rB * (1 - cap); s.smallBub = clamp(rB * 22.414 / h / 0.02, 0, 1);
      // the glass round the gas
      const full = s.col / TUBE, Cc = max(0.5, CW * s.col), qw = s.col > 0.05 ? swap(0.2 + 3 * full, s.Tcol - s.Ttube, h, Cc, C_TUBE) * min(1, CW * s.col / 0.5) : 0;
      if (s.col > 0.05) s.Tcol -= qw / (CW * s.col);
      const qr = 0.08 * (1 - jk) * (s.Ttube - ROOM) * h, qj = 2.5 * jk * s.Ttube * h;     // room air; melting ice pressed on the glass [EST]
      s.Elost += qr + qj; s.Ttube += (qw - qr - qj) / C_TUBE;
      // the gas: at most as much water vapour as the glass temperature allows beside the air that is there
      const r = psat(min(s.Ttube, 100)) / P0, nsat = r > 0.998 ? Infinity : s.air * r / (1 - r);
      const lat = 0.018015 * (HG - CW * s.Tcol);
      if (s.stm > nsat) {
        const d = min((s.stm - nsat) * (1 - exp(-h / 0.8)), max(0, C_TUBE * (100 - s.Ttube) / lat));   // the vapour turns to water in about a second [EST]
        s.stm -= d; s.col += d * 0.018015; s.Ttube += d * lat / C_TUBE;
      } else if (nsat < Infinity && s.col > 0.5) { const d = min((nsat - s.stm) * (1 - exp(-h / 3)), s.col * 5); s.stm += d; s.col -= d * 0.018015; s.Tcol -= d * lat / (CW * s.col); }
      // level: the gas is at 1 atm; water moves in or out to make room
      const vol = n => n * R * (s.Ttube + 273.15) / P0;
      let V = vol(s.air + s.stm);
      if (V > TUBE) { let x = (V - TUBE) / vol(1); const xs = min(x, s.stm); s.stm -= xs; s.out_g += xs * 0.018015; s.Eout += xs * 0.018015 * HG; x -= xs; s.air -= x; s.airOut += x; V = TUBE; }
      let want = TUBE - V - s.col;
      if (want < 0) { const m = -want; s.T = (s.T * (C_BEAK + CW * s.water) + CW * m * s.Tcol) / (C_BEAK + CW * (s.water + m)); s.water += m; s.col = max(0, s.col - m); if (s.T > 100) { const b = (s.T - 100) * (C_BEAK + CW * s.water) / LV; s.T = 100; s.water -= b; s.out_g += b; s.Eout += b * HG; } }
      else if (want > 0) {
        const m = min(want, max(0, s.water - 2)); if (m > 0) { s.Tcol = (s.Tcol * s.col + s.T * m) / (s.col + m); s.water -= m; s.col += m; }
        if (want - m > 1e-6) { const a = (want - m) / vol(1); s.air += a; s.airOut -= a; }  // beaker too low: the mouth sucks room air
      }
      s.air_mL = vol(s.air); s.steam_mL = vol(s.stm); s.gas_mL = s.air_mL + s.steam_mL; s.t += h;
    },
    audit(s) {
      const m = s.water + s.ice + s.col + s.stm * 0.018015 + s.out_g, dH = boil.heat(s) - s.H0, net = s.Ein - s.Elost - s.Eout;
      return { massErr: m / s.M0 - 1, energyErr: (dH - net) / max(1000, s.Ein, abs(dH)), airErr: (s.airB + s.airC + s.air + s.airOut) / s.A0 - 1 };
    },
    RATIO: 998.2 / 0.5977,                                            // 1670: room taken by steam at 100 °C against the same water at 20 °C (steam tables)
    SPACING: Math.cbrt(998.2 / 0.5977)                                // 11.9 times farther apart
  };

  /* ============ 4. TAB 2 — a nail, steel wool or copper wire hanging in blue liquid ============
     Rate = kL × dipped area × strength: copper has to drift to the metal, and is taken at once (published cementation studies agree that drift is the slow part).
     kL for a still tube: Sh = 0.67 Ra^¼ gives about 2×10⁻⁴ cm/s on a smooth nail; the rough copper has more area, so 5×10⁻⁴ [EST, right within a factor of about 2]. */
  const NAILS = { nail: { d: 0.3, kL: 5e-4 }, wool: { d: 0.005, kL: 1e-3, m: 0.5 }, wire: { d: 0.1, kL: 0 } };   // cm, cm/s, g of 0.05 mm wool over 5 cm [EST]
  const V_TUBE = 15;                                                   // mL
  const nail = {
    CU_SHARE: AW.Cu / SUB.cuso4_5.M,                                   // 0.2545 of the crystals by mass
    run(o) {
      const metal = o.metal || 'nail', g = clamp(o.g100 || 0, 0, 8), dep = clamp(o.depth_cm || 0, 0, 5);
      return keep(nail._c, metal + g + '|' + dep, () => {
        const X = NAILS[metal], n0 = g * V_TUBE / 100 / SUB.cuso4_5.M * 1000, N = 720, h = 10;            // mmol of copper in the liquid
        const fe0 = metal === 'wire' || dep <= 0 ? 0 : (metal === 'nail' ? Math.PI / 4 * X.d * X.d * dep * 7.87 : X.m * dep / 5) / AW.Fe * 1000;   // mmol of iron below the line
        const A0 = dep <= 0 ? 0 : metal === 'nail' ? Math.PI * X.d * dep + Math.PI / 4 * X.d * X.d : metal === 'wool' ? 4 * X.m * dep / 5 / (7.87 * X.d) : 0; // cm²
        const x = new Float64Array(N + 1);
        for (let i = 1; i <= N; i++) { let y = x[i - 1]; for (let k = 0; k < 5; k++) { const left = n0 - y, iron = fe0 - y; if (left <= 0 || iron <= 0) break; y += min(left * (1 - exp(-X.kL * A0 * sqrt(iron / fe0) / V_TUBE * h / 5)), iron); } x[i] = y; }
        const at = t => {
          const u = clamp(t, 0, 7200) / h, i = min(N - 1, floor(u)), y = x[i] + (x[i + 1] - x[i]) * (u - i);
          return { cu_mg: y * AW.Cu, cuLeft_mg: (n0 - y) * AW.Cu, fe_mg: y * AW.Fe, blue: n0 > 0 ? 1 - y / n0 : 0, dmetal_mg: y * (AW.Cu - AW.Fe) };
        };
        return { at, cu0_mg: n0 * AW.Cu, area_cm2: A0, limit: fe0 < n0 ? 'metal' : 'copper' };
      });
    }, _c: {}
  };

  /* ============ 5. TAB 3 — twelve mixtures, 5 mL + 5 mL from 21.0 °C ============
     Heats, kJ per mol, from enthalpies of formation [NBS, 25 °C]: H2O −285.83, OH⁻ −229.99, HCO3⁻ −691.99, CO3²⁻ −677.14, CO2(g) −393.51, CO2(aq) −413.80,
     Ca²⁺ −542.83, CaCO3 −1206.92, Cu²⁺ +64.77, basic copper carbonate −1051.4 [CRC], HSO4⁻ −887.34, SO4²⁻ −909.27. */
  const HF = { neut: -285.83 + 229.99, co2aq: -413.80 - 285.83 + 691.99, exsolve: -393.51 + 413.80, caco3: -1206.92 + 542.83 + 677.14, bcc: (-1051.4 - 413.80 - 2 * 64.77 + 2 * 677.14 + 285.83) / 2, hso4: -887.34 + 909.27 };
  const co2Sat = T => 0.0339 * exp(20290 / R * (1 / (T + 273.15) - 1 / 298.15));   // mol/L under pure CO2 at 1 atm: Henry's constant 0.0339 at 25 °C; 0.039 at 20 °C
  const TRAY_C = 3.3, SEE = { heat: 0.3, gas: 0.03 };                  // J/K: a 1 mm clear plastic well floor and wall (2.5 g × 1.3); thresholds: °C, mL/s over the well
  const well = {
    run(o) {
      const bottle = o.bottle, wl = o.well, k = o.k || 1, salt = o.salt || 'chloride';
      return keep(well._c, [bottle, wl, k, salt].join(), () => {
        const n = 0.4 * k * 5, X = { q: 0, co2: 0, solid: null, rx: null, slow: 1 };   // mmol of each
        if (bottle === 'acid' && wl === 'naoh') { X.q = HF.neut; X.rx = 'hcl_naoh'; }
        if (bottle === 'acid' && wl === 'soda') { X.q = HF.co2aq; X.co2 = 1; X.rx = 'hcl_soda'; }
        if (bottle === 'carb' && wl === 'cacl') { X.q = HF.caco3; X.solid = 'white'; X.rx = 'cacl_carb'; }
        if (bottle === 'carb' && wl === 'cuso') { X.q = HF.bcc; X.solid = 'bluegreen'; X.co2 = 0.5; X.slow = 0.1; X.rx = salt === 'chloride' ? 'cu_carb' : 'cuso_carb'; }
        /* acid + copper SULFATE is not "nothing": about half the sulfate takes up acid (HSO4⁻, pKa about 1.2 at this strength [EST]) and that takes in heat */
        let ext = 1; if (bottle === 'acid' && wl === 'cuso' && salt === 'sulfate') { const c = 0.2 * k, K = 0.065, b = 2 * c + K; ext = (b - sqrt(b * b - 4 * c * c)) / 2 / c; X.q = HF.hso4; }
        const sat = co2Sat(21) * 10, rows = []; let h = 0.1, t = 0; let xi = 0, D = 0, gas = 0, T = 21, Tp = 21, pk = 21, gmax = 0, E = 0;
        for (let i = 0; t < 300.2; i++) {
          if (t > 60) h = 0.25; if (i > 0) t += h;
          let rate = 0; const d = (1 - xi) * (1 - exp(-h / 1.2)); if (i > 0) xi += d;         // two streams mix in a second or two [EST]
          let q = i > 0 ? -X.q * n * ext * d : 0;                                             // J (kJ/mol × mmol)
          if (X.co2 && i > 0) { D += X.co2 * n * d; const over = D - sat; if (over > 0) { const kg = (0.25 * clamp((D / sat - 1) / 3, 0, 1) + 0.02) * X.slow, g = over * (1 - exp(-kg * h)); D -= g; gas += g; q -= HF.exsolve * g; rate = g * VM / h; } } // bubbling speed [EST]
          E += q; const ex = 0.35 * (T - Tp) * h, lo = 0.035 * (T - 21) * h; T += (q - ex - lo) / (10 * CW); Tp += ex / TRAY_C;   // W/K into the plastic; to the air, 20 cm² [EST]
          if (abs(T - 21) > abs(pk - 21)) pk = T; gmax = max(gmax, rate);
          if (t < 60 ? i % 5 === 0 : i % 10 === 0) rows.push({ t, T, bub: min(1, sqrt(rate / 10)), gas_mL: gas * VM, cloud: X.solid ? 1 - exp(-xi * n * 6) : 0, xi });
        }
        const dT = pk - 21, sign = X.solid ? 'solid' : gmax > SEE.gas ? 'bubbles' : dT >= SEE.heat ? 'warm' : dT <= -SEE.heat ? 'cool' : 'none';
        return { at: t => lerpRows(rows, t), dT, sign, faint: sign === 'bubbles' && gmax < 0.5, reacts: X.rx !== null, solid: X.solid, rx: X.rx,
          solid_mg: X.solid === 'white' ? n * SUB.caco3.M : X.solid ? n / 2 * SUB.bcc.M : 0, dTideal: -X.q * n * ext / (10 * CW), maxGas_mLps: gmax };
      });
    }, _c: {}
  };

  /* ============ 6. TAB 4 — look-alikes, 100 mL each, in clear plastic cups (15 J/K) ============ */
  const CUP = 15;
  const NAMES = ['bubbles', 'colour', 'vanish'];
  const pair = {
    run(p, o) {
      o = o || {}; const drops = clamp(o.drops == null ? 5 : o.drops, 0, 20);
      return keep(pair._c, p + drops, () => {
        const LOSS = lossH(100); let h = 0.25; const make = f => { h = 0.25; const s = { T: ROOM, ext: 0, bub: 0, gas_mL: 0 }, rows = []; let pk = ROOM; let t = 0; for (let i = 0; t < 600; i++) { if (i) { if (t >= 60) h = 0.5; t += h; const q = f(s, h) || 0; s.T += (q - LOSS * (s.T - ROOM) * h) / (100 * CW + CUP); if (abs(s.T - ROOM) > abs(pk - ROOM)) pk = s.T; } if (t < 60 || i % 4 === 0) rows.push({ t, T: s.T, bub: s.bub, ext: s.ext, gas_mL: s.gas_mL }); } return { at: t => lerpRows(rows, t), dT: pk - ROOM }; };
        let L, Q; const sat = co2Sat(ROOM) * 100;                      // mmol of CO2 that 100 mL keeps under a CO2 atmosphere: 3.9
        if (p === 'bubbles') {
          const D0 = 11.4; let D = D0;                                 // fizzy water holds 6–8 g/L in the bottle, about 5 g/L (11.4 mmol in 100 mL) once poured [EST]; bubbles last minutes, 200 s [EST]
          L = make((s, h) => { const g = (D - sat) * (1 - exp(-h / 200)); D -= g; s.gas_mL += g * VM; s.ext = (D0 - D) / (D0 - sat); s.bub = clamp(g / h / 0.04, 0, 1); return -HF.exsolve * g; });
          const n0 = 4.2 / SUB.nahco3.M * 1000, a0 = 83; let n = n0, C = 0;   // 50 mmol; vinegar 5 % = 0.83 mol/L. ΔH to dissolved gas +10.8 (NaHCO3 −950.81, Na⁺ −240.12, acetic acid −485.76, acetate −486.01) [NBS]
          Q = make((s, h) => { const a = a0 - (n0 - n), d = n * (1 - exp(-0.09 * a / a0 * h)); n -= d; C += d; const g = max(0, C - sat) * (1 - exp(-0.5 * h)); C -= g; s.gas_mL += g * VM; s.ext = 1 - n / n0; s.bub = clamp(g / h / 2, 0, 1); return -10.8 * d - HF.exsolve * g; }); // powder gone in about a minute [EST]
          Object.assign(L, { dry_g: 0, gas: 'CO2' }); Object.assign(Q, { dry_g: n0 / 1000 * SUB.naac.M, dryCrystals_g: n0 / 1000 * SUB.naac_3.M, gas: 'CO2' });
        } else if (p === 'colour') {
          /* bromothymol blue (pKa 7.1) in water with 0.084 g of baking soda per 100 mL (1.0 mmol): each 0.05 mL drop of vinegar turns 0.042 mmol of it to dissolved CO2 (pKa 6.35) */
          const v = drops * 0.05 * 0.83, pH = v < 0.001 ? 8.3 : v < 1 ? min(8.3, 6.35 + Math.log10((1 - v) / v)) : 4, yellow = 1 / (1 + pow(10, pH - 7.1));
          L = make(s => { s.ext += (yellow - s.ext) * (1 - exp(-h / 2)); }); Q = make(s => { s.ext += (1 - s.ext) * (1 - exp(-h / 2)); });
          Object.assign(L, { dry_g: 0, gas: null, pH, yellow, green: yellow > 0.25 && yellow < 0.85 }); Object.assign(Q, { dry_g: 0, gas: null, green: true });
        } else {
          const nS = 1 / SUB.nacl.M * 1000, nM = 1 / SUB.mgoh2.M * 1000, Hm = -466.85 - 2 * 285.83 + 924.54;   // salt +3.88 kJ/mol [CRC]; Mg(OH)2 + 2H⁺ −114.0 [NBS]; needs 34.3 mmol of acid: use 100 mL of 0.4 mol/L or more
          L = make(s => { const d = (1 - s.ext) * (1 - exp(-h / 12)); s.ext += d; return -3.88 * nS * d; });        // stirred salt, 12 s; stirred hydroxide, 15 s [EST]
          Q = make(s => { const d = (1 - s.ext) * (1 - exp(-h / 15)); s.ext += d; return -Hm * nM * d; });
          Object.assign(L, { dry_g: 1, gas: null }); Object.assign(Q, { dry_g: nM / 1000 * SUB.mgcl2_6.M, gas: null });
        }
        return { L, R: Q, chem: p === 'colour' ? 'L' : 'R' };
      });
    }, _c: {},
    /* which tool really tells which glass made a new substance */
    splits: (p, tool) => (p === 'bubbles' && tool === 'dry') || (p === 'colour' && tool === 'paper') || (p === 'vanish' && tool === 'dry'),
    /* do the two readings differ at all? A difference alone (thermometer) is a clue, not a decision */
    differs(p, tool) { const r = pair.run(p); return tool === 'thermo' ? abs(r.L.dT - r.R.dT) >= 0.5 : pair.splits(p, tool); }
  };

  /* ============ 7. TAB 5 — iron and sulfur in a hard-glass tube, 30 slices along the plug ============
     Fe + S → FeS gives out 100.0 kJ/mol [CRC]. FeS melts at 1194 °C and takes 31.5 kJ/mol to do so [CRC], which holds the glow down. */
  const NG = 30, FE0 = 7.0, TIG = 420, DHS = 100.0e3, FUS = 31.5e3;    // the pair catches near 400–450 °C, where sulfur boils (445) [EST]
  const cFe = 0.60, cS = 0.95, KTH = 0.010, AP = 2.27;                 // J/(g K) averaged to red heat [EST]; packed powder 1 W/(m K) in W/(cm K) [EST]; cm², 17 mm bore
  const TAU_R = 0.8;                                                   // s a slice takes to react once lit: gives a front of 1–2 mm/s [EST]
  const mix = (Fe, S, FeS) => { const m = Fe + S + FeS, V = Fe / SUB.fe.rho + S / SUB.s.rho + FeS / SUB.fes.rho; return { FeS_g: FeS, Fe_g: Fe, S_g: S, density: m / V, pull: Fe / m }; };
  const glow = {
    RATIO: AW.Fe / AW.S,                                               // 1.742 g of iron for each gram of sulfur
    init(o) {
      const S = clamp(o.S_g == null ? 4 : o.S_g, 0.2, 8), n = min(FE0 / AW.Fe, S / AW.S), L = (FE0 / 7.87 + S / 2.07) / 0.5 / AP;   // half the plug is air between grains [EST]
      return { t: 0, S_g: S, n, L, H: new Float64Array(NG), x: new Float64Array(NG), G: new Float64Array(NG).fill(ROOM), Tp: new Float64Array(NG).fill(ROOM),
        C: (FE0 * cFe + S * cS) / NG, Cg: 1.94 * L / NG, front: 0, lit: false, T: ROOM, Tfront: ROOM, tip_cm: 0, done: false, never: false, been: false, Ein: 0, Elost: 0, Erx: 0 };
    },
    before: S => mix(FE0, S, 0),
    after(s) { const m = s.n * s.front; return mix(FE0 - m * AW.Fe, s.S_g - m * AW.S, m * SUB.fes.M); },
    step(s, o, dt) { const k = max(1, ceil(dt / 0.05 - 1e-9)); for (let i = 0; i < k; i++) glow._sub(s, clamp(+o.burner || 0, 0, 1), dt / k); return s; },
    _sub(s, b, h) {
      const dx = s.L / NG, kG = KTH * AP / dx, U = 0.10 * dx, nc = s.n / NG, Tp = s.Tp, G = s.G, H = s.H, x = s.x; let rate = 0, Tm = -1e9, Tx = ROOM, tip = 0, sum = 0;
      for (let i = 0; i < NG; i++) {                                    // temperature from heat content, with the melting step of FeS
        const Hm = s.C * (1194 - ROOM), Lf = nc * x[i] * FUS; Tp[i] = ROOM + (H[i] < Hm ? H[i] : H[i] < Hm + Lf ? Hm : H[i] - Lf) / s.C;
      }
      for (let i = 0; i < NG; i++) {
        if (i) { const q = kG * (Tp[i - 1] - Tp[i]) * h; H[i - 1] -= q; H[i] += q; }
        const q = U * (Tp[i] - G[i]) * h; H[i] -= q;
        const K = G[i] + 273.15, out = 6.3e-4 * dx * (10 * (G[i] - ROOM) + 0.8 * 5.67e-8 * (K * K * K * K - 7.386e9)) * h;   // 6.3 cm² of outside per cm: air 10 W/(m² K), and radiation
        const f = b * 0.07 * dx * exp(-(i + 0.5) * dx / 0.9) * (1100 - G[i]) * h;      // blue flame, 1100 °C at the glass, W/K per cm, dying away over 0.9 cm [EST]
        s.Ein += f; s.Elost += out; G[i] += (q + f - out) / s.Cg;
        if (x[i] < 1 && Tp[i] > TIG - 60) { const d = (1 - x[i]) * (1 - exp(-h / TAU_R / (1 + exp((TIG - Tp[i]) / 12)))); x[i] += d; H[i] += d * nc * DHS; s.Erx += d * nc * DHS; rate += d; if (d / h > 0.05 && Tp[i] > Tx) Tx = Tp[i]; if (x[i] > 0.9995) x[i] = 1; }
        if (x[i] > 0.5) tip = (i + 1) * dx; sum += x[i]; if (Tp[i] > Tm) Tm = Tp[i];
      }
      s.front = sum / NG; s.tip_cm = tip; s.lit = rate / h > 0.05; s.T = G[0]; s.Tfront = s.lit && Tx > ROOM ? Tx : Tm; s.Tmax = Tm;
      if (b > 0.5) { s.been = true; s.never = false; }
      s.done = s.front > 0.99 && !s.lit; s.never = s.been && b < 0.5 && !s.lit && !s.done && Tm < 380; s.t += h;
    },
    audit(s) { let E = 0; for (let i = 0; i < NG; i++) E += s.H[i] + s.Cg * (s.G[i] - ROOM); const a = glow.after(s); return { massErr: (a.FeS_g + a.Fe_g + a.S_g) / (FE0 + s.S_g) - 1, energyErr: (E - (s.Ein + s.Erx - s.Elost)) / max(1, s.Ein + s.Erx) }; }
  };

  /* ============ 8. BLUE COPPER SULFATE and its water ============
     The dryness of air above each crystal follows from ΔG and ΔH of formation [NBS]:
       CuSO4 −771.36/−661.8, ·H2O −1085.8/−918.11, ·3H2O −1684.31/−1399.96, ·5H2O −2279.65/−1879.745, H2O(g) −241.82/−228.57, H2O(l) −285.83 kJ/mol.
     Steps 5→3, 3→1, 1→0: heat per water 55.9, 57.4, 72.6 kJ/mol (to vapour); they reach 1 atm at 101, 107 and 209 °C — observed losses near 100, 110 and 200 °C. */
  const HYD = [[72.62e3, 1.383e-5 * P0], [57.44e3, 6.85e-3 * P0], [55.85e3, 1.040e-2 * P0]];          // [heat per water, vapour pressure at 25 °C in kPa] for w ≤ 1, ≤ 3, ≤ 5
  const stepOf = w => w > 3 + 1e-9 ? 2 : w > 1 + 1e-9 ? 1 : 0;
  const pHyd = (i, T) => HYD[i][1] * exp(HYD[i][0] / R * (1 / 298.15 - 1 / (T + 273.15)));
  const HL = 44.01e3, KS = 0.5 * KEV;                                   // J/mol of water vapour made into liquid at 25 °C; crystals give up water half as fast as a wet surface [EST]
  const hydHeat = w => 1000 * (w <= 1 ? w * 28.61 : w <= 3 ? 28.61 + (w - 1) * 13.43 : 55.47 + (w - 3) * 11.84);   // J/mol given out from white to w waters, liquid water added: 79.1 kJ/mol for all five
  const colourOf = w => clamp((w - 0.3) / 3.7, 0, 1);                   // 0 white … 1 full blue; the monohydrate is nearly white [EST]

  /* ============ 9. TAB 6 — a 9 cm dish under a heat lamp, N × N cells ============ */
  const DISH = { cuso4: 12.5, wax: 12, chalk: 10, sugar: 12.5 }, A_DISH = Math.PI * 0.045 * 0.045, G_DISH = 0.3;   // g; m²; W/K from dish to room (24 W/(m² K) from both faces) [EST]
  const dish = {
    init(o) {
      const N = o.N || 40, sample = o.sample || 'cuso4', n2 = N * N, on = new Uint8Array(n2), g = new Float64Array(n2); let cells = 0, sg = 0;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = (j + 0.5) / N * 2 - 1, y = (i + 0.5) / N * 2 - 1, r2 = x * x + y * y; if (r2 <= 1) { const k = i * N + j; on[k] = 1; cells++; g[k] = 0.08 * (1 - 2 * r2) + 0.03 * (((i * 73 + j * 179 + i * j * 31) % 17) / 8 - 1); sg += g[k]; } }
      for (let k = 0; k < n2; k++) if (on[k]) g[k] -= sg / cells;       // the lamp is a little stronger in the middle [EST]; mean zero
      const m0 = DISH[sample], s = { N, sample, on, g, cells, t: 0, T: ROOM, w: new Float64Array(n2), f: new Float64Array(n2), dT: new Float64Array(n2), m0, mass_g: m0, free_mL: 0, added_g: 0, out_g: 0, wMean: 0, Ein: 0, Elost: 0, Eout: 0, Erx: 0, peak: ROOM };
      s.C0 = 32 + (sample === 'wax' ? 30 : 14); s.nc = sample === 'cuso4' ? m0 / SUB.cuso4_5.M / cells : 0;                       // J/K: 40 g glass dish + the sample; mol of copper sulfate in a cell
      if (sample === 'cuso4') for (let k = 0; k < n2; k++) if (on[k]) s.w[k] = 5;
      dish._sum(s); s.w0 = s.wMean; return s;
    },
    _sum(s) { let w = 0, f = 0; for (let k = 0; k < s.w.length; k++) if (s.on[k]) { w += s.w[k]; f += s.f[k]; } s.wMean = w / s.cells; s.free_mL = f / 1000;
      s.mass_g = s.free_mL + (s.sample === 'cuso4' ? s.m0 - (5 - s.wMean) * s.cells * s.nc * 18.015 : s.sample === 'sugar' ? s.m0 * (1 - 0.15 * s.wMean) : s.m0); },   // browning sugar loses some water: 15 % by black, [EST]
    /* a drop of mL lands on cell (row i, column j): it fills cells outward, each taking what its powder can drink plus a thin film */
    wet(s, i, j, mL) {
      const N = s.N; let left = mL * 1000; s.added_g += mL; if (!(left > 0)) return s; const c0 = s.C0 / s.cells, list = [];
      const rad = min(N, 3 + ceil(sqrt(left / 0.6 / Math.PI)));
      for (let a = max(0, i - rad); a <= min(N - 1, i + rad); a++) for (let b = max(0, j - rad); b <= min(N - 1, j + rad); b++) if (s.on[a * N + b]) list.push([(a - i) * (a - i) + (b - j) * (b - j), a * N + b]);
      list.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
      const pour = (k, m) => { const base = s.T + s.g[k] * (s.T - ROOM), cc = c0 + s.f[k] * CW / 1000, T = base + s.dT[k], mc = m * CW / 1000; s.dT[k] = (cc * T + mc * ROOM) / (cc + mc) - base; s.f[k] += m; left -= m; };
      for (const [, k] of list) { if (left <= 1e-9) break; const room = max(0, (s.nc ? (5 - s.w[k]) * s.nc * 18015 : 0) + 0.6 - s.f[k]); if (room > 0) pour(k, min(left, room)); }
      if (left > 1e-9) { const m = left / s.cells; for (let k = 0; k < s.w.length; k++) if (s.on[k]) pour(k, m); }                 // the dish floods
      dish._sum(s); return s;
    },
    grind(s, i, j, r) { r = r == null ? s.N * 0.09 : r; if (s.sample !== 'chalk') return s; for (let a = max(0, floor(i - r)); a <= min(s.N - 1, i + r); a++) for (let b = max(0, floor(j - r)); b <= min(s.N - 1, j + r); b++) { const k = a * s.N + b, d = Math.hypot(a - i, b - j) / r; if (s.on[k] && d <= 1) s.w[k] = min(1, s.w[k] + 0.35 * (1 - d * d) + 0.05); } dish._sum(s); return s; },
    step(s, o, dt) { const k = max(1, ceil(dt / 0.25 - 1e-9)); for (let i = 0; i < k; i++) dish._sub(s, clamp(+o.lamp || 0, 0, 1), dt / k); dish._sum(s); return s; },
    _sub(s, lamp, h) {
      const { w, f, dT, on, g, cells, nc } = s, n = w.length, Ac = A_DISH / cells, c0 = s.C0 / cells, qin = G_DISH * 230 * lamp * h, qout = G_DISH * (s.T - ROOM) * h; let q = qin - qout, back = 0;
      s.Ein += qin; s.Elost += qout; const eSet = exp(-h / 12), eDrink = 1 - exp(-h / 2.5), cu = s.sample === 'cuso4', M = 18.015; let peak = s.T;   // a warm spot fades in 12 s; powder drinks in 2.5 s [EST]
      for (let k = 0; k < n; k++) {
        if (!on[k]) continue;
        const base = s.T + g[k] * (s.T - ROOM); let Tc = base + dT[k];
        if (f[k] > 0) {
          let cc = c0 + f[k] * CW / 1000;
          if (cu && w[k] < 5 && Tc < 105) { const d = min((5 - w[k]) * eDrink, f[k] / 1000 / M / nc), Q = (hydHeat(w[k] + d) - hydHeat(w[k])) * nc; w[k] = min(5, w[k] + d); f[k] = max(0, f[k] - d * nc * M * 1000); Tc += Q / cc; s.Erx += Q; s.Eout += d * nc * M * CW * (Tc - ROOM); }
          let m = max(0, KEV * Ac * (psat(min(Tc, 100)) - P_AIR)) * h; if (Tc > 100) m += (Tc - 100) * cc / LV;            // above 100 °C it flashes to steam
          m = min(m, f[k] / 1000); f[k] -= m * 1000; if (f[k] < 1e-6) { s.out_g += f[k] / 1000; f[k] = 0; }
          s.out_g += m; s.Eout += m * (hg(Tc) - CW * ROOM); Tc -= m * (hg(Tc) - CW * Tc) / cc; dT[k] = Tc - base;
        } else if (cu) {
          const i = stepOf(w[k]), up = w[k] < 5 && (w[k] === 3 || w[k] === 1) ? i + 1 : i; let d = 0;
          const p = pHyd(i, Tc); if (p > P_AIR) { if (w[k] > 0) d = -min(KS * Ac * (p - P_AIR) * h / M / nc, w[k] - (i === 2 ? 3 : i === 1 ? 1 : 0)); }
          else if (w[k] < 5 && pHyd(up, Tc) < P_AIR) d = min(KS * Ac * (P_AIR - pHyd(up, Tc)) * h / M / nc, (up === 2 ? 5 : up === 1 ? 3 : 1) - w[k]);
          if (d) { const H = HYD[d < 0 ? i : up][0]; w[k] += d; q += d * nc * H; s.Erx += d * nc * H; s.out_g -= d * nc * M; }
        }
        if (dT[k]) { const cc = c0 + f[k] * CW / 1000, fl = dT[k] * (1 - eSet); dT[k] -= fl; back += fl * cc; if (abs(dT[k]) < 1e-3) { back += dT[k] * cc; dT[k] = 0; } if (base + dT[k] > peak) peak = base + dT[k]; }
        if (s.sample === 'wax') { const d = (clamp((base - 56) / 4, 0, 1) - w[k]) * (1 - exp(-h / 4)); if (d) { w[k] += d; q -= d * 200 * s.m0 / cells; s.Erx -= d * 200 * s.m0 / cells; } }    // melts over 56–60 °C, 200 J/g
        else if (s.sample === 'sugar' && base > 140 && w[k] < 1) w[k] += (1 - w[k]) * (1 - exp(-h * 0.004 * exp(110000 / R * (1 / 459.15 - 1 / (base + 273.15)))));                    // browning, 4 min scale at 186 °C, faster above [EST]
      }
      let ft = 0; for (let k = 0; k < n; k++) ft += f[k];
      s.T += (q + back) / (s.C0 + ft * CW / 1000); s.peak = peak; s.t += h;
    },
    audit(s) { let E = 0, f = 0; for (let k = 0; k < s.w.length; k++) if (s.on[k]) { const cc = s.C0 / s.cells + s.f[k] * CW / 1000; E += cc * (s.T + s.g[k] * (s.T - ROOM) + s.dT[k] - ROOM); f += s.f[k]; }
      const lostCook = s.sample === 'sugar' ? s.m0 * 0.15 * s.wMean : 0;
      return { massErr: (s.mass_g + s.out_g + lostCook) / (s.m0 + s.added_g) - 1, energyErr: (E - (s.Ein + s.Erx - s.Elost - s.Eout)) / max(500, s.Ein) }; },
    blue: colourOf
  };

  /* ============ 10. TAB 7 — four cases, the table, the tests ============ */
  const hash = (a, b, c) => { let x = (a + 1) * 73856093 ^ (b + 1) * 19349663 ^ (c + 1) * 83492791; for (let i = 0; i < 3; i++) { x = Math.imul(x ^ (x >>> 16), 0x45d9f3b); } return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
  const noise = (a, b, c) => clamp((hash(a, b, c) + hash(a, b, c + 101) + hash(a, b, c + 211) - 1.5) * 2, -1.8, 1.8);        // spread about 1: repeatable, not random
  const table = ['caco3', 'nacl', 'sugar', 'mgo', 'cu', 'fe2o3'].map(k => { const s = SUB[k]; return { key: k, name: s.name, density: s.rho, dissolves_g: s.sol, melts: k === 'sugar', melt_C: k === 'sugar' ? s.mp : null, col: s.col }; });
  const cases = [null, { solid: 'caco3', dried: 'nacl', story: 'chalk', reacted: true }, { solid: 'mgo', story: 'burn', reacted: true }, { solid: 'cu', story: 'nail', reacted: true }, { solid: 'sugar', story: 'dry', reacted: false }];
  const STORIES = {
    chalk: { ins: ['calcium chloride', 'sodium carbonate'], solid: 'caco3', dried: 'nacl', rx: 'cacl_carb', reacts: true },
    burn:  { ins: ['magnesium', 'oxygen'], solid: 'mgo', rx: 'mg_o2', reacts: true },
    nail:  { ins: ['iron', 'copper sulfate'], solid: 'cu', rx: 'fe_cuso4', reacts: true },
    dry:   { ins: ['sugar', 'water'], solid: 'sugar', rx: null, reacts: false },
    green: { ins: ['sodium carbonate', 'copper sulfate'], solid: 'bcc', rx: 'cuso_carb', reacts: true }        // fits no case
  };
  /* the n-th measurement of a case's solid. sample: 'solid' or, in case 1, 'dried' (what the clear liquid leaves) */
  function measure(c, test, n, sample) {
    n = n | 0; const key = sample === 'dried' && cases[c].dried ? cases[c].dried : cases[c].solid, S = SUB[key], id = c * 10 + (sample === 'dried' ? 1 : 0);
    if (test === 'look') return { value: S.col, col: S.col };
    if (test === 'melt') return key === 'sugar' ? { value: 186 + 2 * noise(id, n, 1), melts: true, browns: true } : { value: null, melts: false, above_C: 300 };     // bar 50–300 °C, read to ±4
    if (test === 'dissolve') { const v = S.sol * (1 + 0.03 * noise(id, n, 2)); return { value: v < 0.05 ? 0 : Math.round(v * 10) / 10, perWater_mL: 100 }; }
    const m = Math.round(20 * S.rho) / 10, V = m / (S.rho * (1 + 0.03 * noise(id, n, 3))), V10 = Math.round(V * 10) / 10;                                          // about 2.0 mL of solid in a 10 mL cylinder of oil, read to 0.1 mL
    return { value: m / V10, mass_g: m, rise_mL: V10 };
  }
  const agrees = (key, test, m) => { const S = SUB[key]; if (test === 'density') return abs(m.value / S.rho - 1) < 0.10; if (test === 'dissolve') return abs(m.value - S.sol) < max(0.1, 0.12 * S.sol); if (test === 'melt') return m.melts ? S.mp < 300 && abs(m.value - S.mp) < 10 : S.mp > 300; const v = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), a = v(m.value), b = v(S.col); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 45; };
  /* claim: a substance key ('caco3') or a story key ('chalk'). ok when every property agrees; misses names those that do not */
  function fits(c, claim, sample) {
    const st = STORIES[claim], key = st ? (sample === 'dried' ? st.dried || st.solid : st.solid) : claim, misses = [], matches = [];
    ['look', 'melt', 'dissolve', 'density'].forEach(t => (agrees(key, t, measure(c, t, 0, sample)) ? matches : misses).push(t));
    return { ok: misses.length === 0, misses, matches };
  }

  /* ============ 11. IDENTIFY and GAS TESTS ============
     m: any of {rho, mp (or mpAbove), sol, mag, cond}. keys: names in SUB. sig: spreads of a class's measurement (density 4 %, melting 5 °C, dissolving 8 %) [EST] */
  function identify(m, keys, sig) {
    sig = Object.assign({ rho: 0.04, mp: 5, sol: 0.08 }, sig); let used = 0;
    const list = (keys || table.map(q => q.key)).map(k => {
      const S = SUB[k]; let chi2 = 0; used = 0;
      if (m.rho != null) { chi2 += pow((m.rho / S.rho - 1) / sig.rho, 2); used++; }
      if (m.mp != null) { chi2 += pow((m.mp - S.mp) / sig.mp, 2); used++; } else if (m.mpAbove != null) { chi2 += S.mp < m.mpAbove ? pow((m.mpAbove - S.mp) / sig.mp, 2) : 0; used++; }
      if (m.sol != null && S.sol != null) { chi2 += pow((m.sol - S.sol) / max(0.05, sig.sol * S.sol), 2); used++; }
      if (m.mag != null) { chi2 += m.mag !== S.mag ? 25 : 0; used++; } if (m.cond != null) { chi2 += m.cond !== S.cond ? 25 : 0; used++; }
      return { k, chi2 };
    }).sort((a, b) => a.chi2 - b.chi2);
    const c0 = list[0].chi2, z = list.reduce((s, q) => s + exp(-(q.chi2 - c0) / 2), 0); list.forEach(q => { q.share = exp(-(q.chi2 - c0) / 2) / z; });
    return { list, used, best: used ? list[0].k : null, sure: used > 0 && list[0].share > 0.95 && c0 < 9 * used, none: used > 0 && c0 > 9 * used };   // none: nothing in the table fits
  }
  const GAS = { H2: { M: 2.016, lit: 'pop', glow: 'out', lime: 'clear' }, O2: { M: 31.998, lit: 'brighter', glow: 'relights', lime: 'clear' }, CO2: { M: 44.009, lit: 'out', glow: 'out', lime: 'milky' }, air: { M: 28.96, lit: 'burns on', glow: 'glows on', lime: 'clear' } };   // air holds 0.04 % CO2: limewater stays clear for minutes
  const gasTest = (g, test) => GAS[g] ? GAS[g][test] : null;
  const gasFits = (test, result) => Object.keys(GAS).filter(g => GAS[g][test] === result);
  const gasMass_mg = (g, mL) => mL / VM * GAS[g].M;

  /* ============ 12. chemRun — one reaction in a 250 mL flask (92 J/K of glass), or burning in air ============
     amounts are optional; masses in g, strengths in mol/L, volumes in mL. rows: {t, T, gas_mL (dry, at 20 °C), extent, left, cloud, blue, light, m:{species: g}} */
  const DEF = { mg_hcl: { m: 0.10, c: 1, V: 50 }, soda_vin: { m: 1, c: 0.83, V: 50 }, fe_cuso4: { m: 0.5, c: 0.16, V: 50, d: 0.005 }, cacl_carb: { c: 0.4, V: 25, c2: 0.4, V2: 25 }, hcl_naoh: { c: 0.01, V: 25, c2: 0.01, V2: 25 }, mg_o2: { m: 0.10 }, fe_o2: { m: 1.0 } };
  const DH = { mg_hcl: -466.85, soda_vin: 10.8, fe_cuso4: -89.1 - 64.77, cacl_carb: HF.caco3, hcl_naoh: HF.neut, mg_o2: -601.6, fe_o2: -412.1 };   // kJ per mol of the first species [NBS; Fe2O3 −824.2 CRC]
  function chemRun(kind, amounts) {
    const a = Object.assign({ T0: ROOM, flask: 92 }, DEF[kind], amounts);
    return keep(chemRun._c, kind + JSON.stringify(a), () => {
      const X = RX[kind], burn = kind === 'mg_o2' || kind === 'fe_o2', V = burn ? 0 : a.V + (a.V2 || 0), solid = a.m != null, sp = {}, M = X.L.concat(X.R).map(q => molar(q[1]));
      const nu0 = X.L[0][0], nu1 = X.L[1][0] / nu0, n1 = solid ? a.m / M[0] * 1000 : a.c * a.V, n2 = burn ? Infinity : solid ? a.c * a.V : a.c2 * a.V2;   // mmol of the two that go in
      const lim = max(0, min(n1, n2 / nu1)), glass = a.flask, C = V * CW + glass, G = lossH(V);
      const gas = kind === 'mg_hcl' ? 'H2' : kind === 'soda_vin' ? 'CO2' : null, extraSoda = kind === 'soda_vin' ? max(0, min(n1 - n2, 96 / 84.007 * V)) : 0;   // soda with no acid left still dissolves, up to 96 g/L, and cools (+18.7 kJ/mol)
      const satAt = T => gas === 'H2' ? 0.00080 * V : gas === 'CO2' ? co2Sat(T) * V : 0;   // mmol kept dissolved under 1 atm of the gas (H2 0.80 mmol/L at 20 °C [CRC])
      let T = a.T0, x = 0, D = 0, g = 0, ds = 0, t = 0, Q = 0, lost = 0, h = 0.05, light = 0, done = lim > 0 ? null : 0, Tash = ROOM, pk = T; const rows = [], tMax = burn ? 120 : kind === 'fe_cuso4' ? 3600 : 900;
      const ribbon = a.m / 0.0104, speed = kind === 'mg_o2' ? 0.6 : 0.4;          // cm of 3 mm × 0.2 mm ribbon (1.738 g/cm³); cm/s of burning [EST]; steel wool: 1 g per 10 s or so [EST]
      const rec = () => {
        const m = {}, bubbled = g, inLiquid = D; X.L.forEach((q, i) => { const n = i === 0 ? n1 - x : burn ? null : n2 - x * nu1; if (n !== null) m[q[1]] = n * M[i] / 1000; }); if (burn) m.O2 = -x * nu1 * M[1] / 1000;   // taken out of the air
        X.R.forEach((q, i) => { m[q[1]] = q[0] / nu0 * x * M[X.L.length + i] / 1000; });
        rows.push({ t, T: burn ? Tash : T, gas_mL: bubbled * VM, dissolvedGas_mL: inLiquid * VM, extent: lim > 0 ? x / lim : 0, left: n1 > 0 ? (n1 - x) / n1 : 0, cloud: kind === 'cacl_carb' ? 1 - exp(-2.2 * x * M[2] / max(1, V) * 4) : 0, blue: kind === 'fe_cuso4' && n2 > 0 ? 1 - x / n2 : 0, light, Q, lost, m });
      };
      rec(); let next = 0.5;
      while (t < tMax) {
        const f = exp(-35000 / R * (1 / (T + 273.15) - 1 / 293.15)); let d = 0;                   // Ea 35 kJ/mol [EST]
        if (lim > 0 && x < lim) {
          const l1 = 1 - x / n1, c2 = burn ? 0 : (n2 - x * nu1) / V;
          /* ribbon: 57.5 cm²/g; 0.12 mol/(m² s) in 1 mol/L acid [EST, set to published class results: 3 cm in 1 mol/L acid gives about 6, 15 and 22 mL at 10, 30 and 60 s] */
          if (kind === 'mg_hcl') d = 1.19e-5 * 1000 * 57.5 * a.m * sqrt(l1) * f * c2 * h;
          else if (kind === 'soda_vin') d = 0.11 * f * n1 * l1 * c2 / 0.83 * h;                                                                                                    // fizz over in a minute or so [EST]
          else if (kind === 'fe_cuso4') d = 1e-3 * 4 * a.m / (7.87 * a.d) * sqrt(l1) * c2 * f * h;                                                                             // drift to wool or powder of diameter d cm (kL 1e-3 cm/s, as tab 2)
          else if (burn) d = kind === 'mg_o2' ? speed / ribbon * n1 * h : 0.1 / a.m * n1 * h;
          else d = (lim - x) * (1 - exp(-h / 1.0));                                                                                                                      // as fast as the streams mix [EST]
          d = min(d, lim - x); x += d;
        }
        let q = -DH[kind] * d;
        if (gas) { D += d; const hold = satAt(T) * (n1 - x > 1e-6 && gas === 'H2' ? 0.25 : 1), o = max(0, D - hold) * (1 - exp(-(gas === 'H2' ? 2 : 0.8) * h)); D -= o; g += o; if (gas === 'CO2') q -= HF.exsolve * o; }
        if (extraSoda > 0 && ds < extraSoda) { const e = (extraSoda - ds) * (1 - exp(-h / 20)); ds += e; q -= 18.7 * e; }
        Q += q;
        if (burn) { light = d > 0 ? 1 : 0; lost += q; const Tf = kind === 'mg_o2' ? 3100 : 1500; Tash = d > 0 ? Tf : ROOM + (Tash - ROOM) * exp(-h / 4); }   // flame about 3100 °C for magnesium; glowing steel wool about 1500 [EST]; heat leaves as light and hot air
        else { const l = G * (T - ROOM) * h; lost += l; T += (q - l) / C; }
        if (abs(T - a.T0) > abs(pk - a.T0)) pk = T;
        t += h; if (done === null && x >= lim * 0.995) done = t;
        if (t >= next - 1e-9) { rec(); next += t < 120 ? 0.5 : t < 900 ? 2 : 10; }
        if (t > 60) h = t > 900 ? 0.5 : 0.1; if (done !== null && t > max(60, done * 1.5 + 30)) break;
      }
      rec();
      return { rows, at: s => lerpRows(rows, s), doneAt: done === null ? t : done, dT: burn ? 0 : pk - a.T0, dTideal: burn ? 0 : -(DH[kind] * lim + (gas === 'CO2' ? HF.exsolve * lim : 0) + 18.7 * extraSoda) / C, gasEnd_mL: g * VM, gasWet_mL: g * VM * P0 / (P0 - psat(ROOM)),
        limiting: lim === 0 ? null : n1 <= n2 / nu1 ? X.L[0][1] : X.L[1][1], stored: burn ? 0 : C * (T - a.T0), Q, lost, word: X.word };
    });
  }
  chemRun._c = {};

  /* ============ 13. physRun — same substance, before and after ============ */
  /* boiling point of a solution: salt to 108.7 °C when full [CRC]; sugar from sugar-boiling tables (80 % 111 °C, 90 % 124, 95 % 138, 99 % 155) [EST between] */
  const bpUp = (sub, md, W) => { if (sub === 'nacl') { const b = min(6.7, md / 58.44 / max(1e-6, W) * 1000); return 1.02 * b + 0.0416 * b * b; } const s = md / max(1e-9, md + W), Z = [[0, 0], [0.5, 1.8], [0.8, 11], [0.9, 24], [0.95, 38], [0.99, 55], [1, 60]]; for (let i = 1; i < 7; i++) if (s <= Z[i][0]) return Z[i - 1][1] + (Z[i][1] - Z[i - 1][1]) * (s - Z[i - 1][0]) / (Z[i][0] - Z[i - 1][0]); return 60; };
  const solAt = (sub, T) => sub === 'nacl' ? 35.7 + 0.035 * T : 179 + 0.9 * T + 0.0218 * T * T;          // g/100 g: salt 35.9→39.2, sugar 179→487 at 0→100 °C [CRC]
  function physRun(kind, o) {
    o = Object.assign({ ice: { W: 300, ice_g: 100, water_g: 50, t: 1800 }, salt: { W: 200, solid_g: 10, water_g: 50, t: 3600 }, sugar: { W: 200, solid_g: 10, water_g: 50, t: 3600 }, wax: { W: 100, solid_g: 50, t: 3000 } }[kind], o);
    return keep(physRun._c, kind + JSON.stringify(o), () => {
      const rows = [], ev = {};
      if (kind === 'ice') { const s = boil.init({ ice_g: o.ice_g, water_g: o.water_g }); for (let t = 0; t <= o.t; t++) { if (t % 4 === 0) rows.push({ t, T: s.T, ice: s.ice, water: s.water + s.col, vapour: s.out_g }); boil._sub(s, { W: o.W, over: false, jacket: 0 }, 0.5); boil._sub(s, { W: o.W, over: false, jacket: 0 }, 0.5); if (s.ice <= 0 && !ev.melted) ev.melted = t; if (s.boil > 0 && !ev.boils) ev.boils = t; } return { rows, at: t => lerpRows(rows, t), ev, audit: boil.audit(s) }; }
      if (kind === 'wax') {                                             // 50 g in a 84 J/K beaker: warmed to 70 °C, then left to set. c 2.14 (solid), 2.9 (liquid) J/(g K), 200 J/g over 56–60 °C
        const m = o.solid_g, H1 = (84 + 2.14 * m) * 36, H2 = H1 + 200 * m + (84 + 2.5 * m) * 4, Tof = H => H < H1 ? 20 + H / (84 + 2.14 * m) : H < H2 ? 56 + 4 * (H - H1) / (H2 - H1) : 60 + (H - H2) / (84 + 2.9 * m); let H = 0, on = true, Ein = 0, lost = 0;
        for (let t = 0; t <= o.t; t++) { const T = Tof(H), f = clamp((H - H1) / (H2 - H1), 0, 1); if (t % 5 === 0) rows.push({ t, T, liquid: f, mass: m }); if (f >= 1 && !ev.melted) ev.melted = t; if (on && T >= 70) { on = false; ev.off = t; } if (!on && f <= 0 && !ev.set) ev.set = t; const qi = on ? PLATE * o.W : 0, ql = 0.35 * (T - ROOM); H += qi - ql; Ein += qi; lost += ql; }
        return { rows, at: t => lerpRows(rows, t), ev, audit: { massErr: 0, energyErr: (H - Ein + lost) / max(1, Ein) } };
      }
      const sub = kind === 'salt' ? 'nacl' : 'sugar', dHs = (kind === 'salt' ? 3.88e3 : 5.4e3) / SUB[sub].M, A = 6 / (SUB[sub].rho * 0.05);   // J/g taken in on dissolving [CRC]; cm²/g of 0.5 mm grains
      let ms = o.solid_g, md = 0, W = o.water_g, T = ROOM, heat = false, out = 0, H = 0, Ein = 0, lost = 0, Eout = 0; const ms0 = ms, h = o.t > 7200 ? 2 : 0.5;
      const Cof = () => 84 + W * CW + (ms + md) * 1.0;
      const E0 = Cof() * T;
      for (let i = 0; i <= o.t / h; i++) {
        const t = i * h; if (i % 8 === 0) rows.push({ t, T, solid: ms, dissolved: md, water: W, vapour: out }); if (W <= 0) break;
        const sat = solAt(sub, T) / 100 * W; let d = 0;
        if (!heat || md > sat) { if (md < sat && ms > 0) d = min(ms, 3e-4 * A * ms0 * pow(ms / ms0, 2 / 3) * (1 - md / sat) * h); else if (md > sat) d = (sat - md) * (kind === 'salt' ? 1 : 1 - exp(-h / 1800)); }    // stirred: 3×10⁻⁴ g/(cm² s) [EST]; salt drops out at once, sugar hangs back as a syrup for half an hour or so [EST]
        ms -= d; md += d; let q = -d * dHs; H += d * dHs;
        if (!heat && (ms < 1e-3 * ms0 || md > 0.995 * sat)) { heat = true; ev.dissolved = t; ev.undissolved_g = ms; }
        const Tb = 100 + bpUp(sub, md, W), qi = heat ? PLATE * o.W * h : 0, ql = lossH(W) * (T - ROOM) * h; Ein += qi; lost += ql; q += qi - ql;
        let m = min(W, max(0, KEV * A_BEAK * (psat(min(T - (Tb - 100), 100)) - P_AIR)) * h * (T < Tb ? 1 : 0)); T += (q - m * (hg(T) - CW * T)) / Cof(); W -= m; out += m; Eout += m * hg(T);
        if (T > Tb && heat) { m = min(W, (T - Tb) * Cof() / LV); T -= m * LV / Cof(); W -= m; out += m; Eout += m * (LV + CW * T); }
        if (heat && W < 0.005 * o.water_g) { ms += md; H -= md * dHs; T += md * dHs / Cof(); md = 0; Eout += W * hg(T); T -= W * (hg(T) - CW * T) / Cof(); out += W; W = 0; ev.back = t; ev.hottest = T; rows.push({ t: t + h, T, solid: ms, dissolved: 0, water: 0, vapour: out }); break; }
      }
      /* boiling a sugar solution right down passes 140 °C and browns it: sugar comes back only if dried gently (below about 100 °C) */
      return { rows, at: t => lerpRows(rows, t), ev, burnt: kind === 'sugar' && rows.some(r => r.T > 140), audit: { massErr: (ms + md + W + out) / (ms0 + o.water_g) - 1, energyErr: (Cof() * T + H - E0 - (Ein - lost - Eout)) / max(500, Ein) } };
    });
  }
  physRun._c = {};

  /* ============ 14. propRun, revRun — whole runs of tab 5 and of a test tube of blue crystals ============ */
  function propRun(o) {                                                // {S_g, hold_s: flame kept under this long, t}
    o = Object.assign({ S_g: 4, hold_s: 60, t: 240 }, o);
    return keep(propRun._c, JSON.stringify(o), () => { const s = glow.init(o), rows = []; let ign = null; for (let i = 0; i <= o.t; i++) { rows.push({ t: i, T: s.T, Tfront: s.Tfront, front: s.front, lit: s.lit ? 1 : 0 }); if (ign === null && s.lit) ign = i; glow.step(s, { burner: i < o.hold_s ? 1 : 0 }, 1); } return { rows, at: t => lerpRows(rows, t), ignites: ign, before: glow.before(o.S_g), after: glow.after(s), done: s.done, never: s.never, audit: glow.audit(s) }; });
  }
  propRun._c = {};
  function revRun(o) {                                                 // {m_g, flame 0..1 (glass drives to 20 + 380 × flame °C), heat_s, addBack}
    o = Object.assign({ m_g: 2.5, flame: 0.75, heat_s: 300, addBack: true, t: 900 }, o);
    return keep(revRun._c, JSON.stringify(o), () => {
      const n = o.m_g / SUB.cuso4_5.M, G = 0.25, rows = []; let T = ROOM, w = 5, out = 0, added = 0, wetAt = null, Tw = null, outHot = null, C = 17 + 1.1 * o.m_g, E = 0, peak = ROOM;   // a 20 g tube; 0.25 W/K to flame gas or air [EST]
      const h = 0.25; let free = 0, Ein = 0, Erx = 0, Eout = 0; const Aev = 6e-4;   // m² of loosely heaped powder open to the tube [EST]
      for (let i = 0; i <= o.t / h; i++) {
        const t = i * h, heating = t < o.heat_s; if (i % 4 === 0) rows.push({ t, T, w, blue: colourOf(w), water_g: out, mass_g: o.m_g - (5 - w) * n * 18.015 + free, free_g: free });
        const q = G * ((heating ? ROOM + 380 * o.flame : ROOM) - T) * h; Ein += q; T += q / C;
        if (free <= 0) for (let k = 0, left = 1; k < 3 && left > 0; k++) { const s = stepOf(w), p = pHyd(s, T); if (w <= 0 || p <= P_AIR) break; const base = [0, 1, 3][s], want = KS * Aev * 4 * (p - P_AIR) * h * left / 18.015 / n, d = min(want, w - base, max(0, 0.5 * (T - ROOM) * C / HYD[s][0] / n)); w -= d; out += d * n * 18.015; T -= d * n * HYD[s][0] / C; Erx -= d * n * HYD[s][0]; if (d < want && w <= base + 1e-9) left *= 1 - d / want; else break; }
        if (o.addBack && !heating && wetAt === null && T < 35) { wetAt = t; outHot = out; added = (5 - w) * n * 18.015; free = added; C += free * CW; T = (T * (C - free * CW) + free * CW * ROOM) / C; Tw = T; }                  // room-temperature water, just enough, once the tube is cool to the hand
        if (free > 0) { const d = min((5 - w) * (1 - exp(-h / 4)), free / 18.015 / n), Q = (hydHeat(min(5, w + d)) - hydHeat(w)) * n; w = min(5, w + d); free = max(0, free - d * n * 18.015); T += Q / C; Erx += Q; if (5 - w < 1e-3) { w = 5; free = 0; } }
        if (wetAt !== null) peak = max(peak, T);
      }
      return { rows, at: t => lerpRows(rows, t), water_g: outHot === null ? out : outHot, waterAll_g: 5 * 18.015 * n, wetAt, warmed: wetAt === null ? 0 : peak - Tw, added_g: added };
    });
  }
  revRun._c = {};

  root.M7B1 = { SUB, AW, HF, VM, boil, nail, well, pair, glow, dish, cases, table, measure, fits, STORIES, identify, GAS, gasTest, gasFits, gasMass_mg, atoms, chemRun, physRun, propRun, revRun, psat, co2Sat, airSol, pHyd, hydHeat, lerpRows };
})(typeof globalThis !== 'undefined' ? globalThis : this);
