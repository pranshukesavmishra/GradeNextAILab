/* ============================================================
   GRADE 7 · UNIT B · CHEMICAL REACTIONS AND CONSERVATION OF MATTER
   7B-1  The Change Detective — Physical Change, Chemical Change and the Evidence
   (B1.1 Physical changes; B1.2 Chemical changes; B1.3 Cases that are easy to
    confuse; B1.4 Properties before and after; B1.5 Reversibility as a clue;
    B2.1 Signs; B2.2 Property data; B2.3 Identifying an unknown; B2.4 Why
    appearance alone is not proof; B2.5 Naming a reaction)

   One investigation, the spill on Bench 4, in seven benches:
     physical    catch the gas in a boiling bubble and cool it: it was water
     chemical    a nail in blue liquid, and a clock that runs both ways
     signs       twelve mixtures; four react; one of them hides from the eye
     confusing   twins that only a well-chosen test can split
     properties  iron and sulfur, a glow that travels by itself, and a magnet
     reversible  draw in blue on white powder with nothing but water
     unknown     name the solid under the dome, then replay the spill
   The models load without a page (the tests run them in a bare VM); drawing is
   GL3 with the unit's apparatus in a3-g7b.js.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
/* >>> model */
/* The models of 7B-1 (no drawing).
   Units: g, mL, s, °C, J, W, mmol, kPa unless a name says otherwise.
   Sources, by tag:
   [CRC] CRC Handbook of Chemistry and Physics; [NBS] NBS Tables of Chemical Thermodynamic Properties (1982), 25 °C;
   [PC]  PubChem compound pages, read for this file; [WP] Wikipedia chemical data boxes, read for this file;
   [EST] an estimate: no source found; chosen so that the time is one a class would recognise. */
const M = (function () {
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
    sugar:   { name: 'sugar', f: 'C12H22O11', col: '#FAF8F2', rho: 1.587, mp: 186, mpLo: 160, mpHi: 186, dec: true, sol: 204, mag: false, cond: false },     // PC 1.58–1.59, 185.5 (browns as it melts, 160–186); CRC 204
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
    na2so4:  { name: 'sodium sulfate', f: 'Na2SO4', col: '#F8F8F7', rho: 2.664, mp: 884, sol: 19.5, mag: false, cond: false },          // WP 2.664, 884; sol CRC. White filler in washing powder
    citric:  { name: 'citric acid', f: 'C6H8O7', col: '#F9F9F8', rho: 1.665, mp: 156, sol: 145, mag: false, cond: false },             // WP: 59.2 % by mass at 20 °C
    pp:      { name: 'white plastic (polypropylene)', f: 'C3H6', col: '#F4F5F5', rho: 0.90, mp: 165, mpLo: 130, mpHi: 171, sol: 0, mag: false, cond: false }, // WP: 0.855–0.946; melts 130–171
    ni:      { name: 'nickel', f: 'Ni', col: '#A9A89F', rho: 8.907, mp: 1455, sol: 0, mag: true, cond: true },                         // WP
    bcc:     { name: 'copper carbonate, basic', f: 'Cu2CO3(OH)2', col: '#6FC3B2', rho: 4.0, mp: 200, dec: true, sol: 0, mag: false, cond: false } // CRC (malachite)
  };
  const AW = { H: 1.008, C: 12.011, N: 14.007, O: 15.999, Na: 22.990, Mg: 24.305, Ni: 58.693, S: 32.06, Cl: 35.45, Ca: 40.078, Fe: 55.845, Cu: 63.546 }; // IUPAC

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
    /* the steam lens. Molecules in 1 nm³: steam 0.5977 kg/m³ and water 958.4 (100 °C) or 998.2 (20 °C) kg/m³ ÷ 18.015 × 6.022e23 [steam tables]; mean spacing = one over the cube root */
    LENS: (() => { const per = d => d / 18.015 * 0.6022 , gap = d => 1 / Math.cbrt(per(d)); return { steam_nm: gap(0.5977), water_nm: gap(958.4), cold_nm: gap(998.2), ratio: gap(0.5977) / gap(958.4), ratioCold: gap(0.5977) / gap(998.2), inCube: (side, what) => per(what === 'steam' ? 0.5977 : what === 'hot' ? 958.4 : 998.2) * side * side * side }; })(),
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
  /* liquids, cups and probe meters all stand in the room and start at ONE temperature. The probe follows its glass 3 s behind and prints 0.1 °C [EST].
     shown(t): what the meter prints. change(t): shown now − shown at the start, so a headline can never disagree with the meter. settled: the furthest change it ever prints, and when */
  const START = 21, LAG = 3, r1 = v => Math.round(v * 10) / 10;
  const reader = rows => { const shown = t => r1(lerpRows(rows, t).probe), change = t => r1(shown(t) - START); let far = 0, when = 0; for (const q of rows) { const c = r1(r1(q.probe) - START); if (abs(c) > abs(far) + 1e-9) { far = c; when = q.t; } } return { shown, change, far, when }; };
  const pair = {
    START, LAG,
    run(p, o) {
      o = o || {}; const drops = clamp(o.drops == null ? 5 : o.drops, 0, 20);
      return keep(pair._c, p + drops, () => {
        const LOSS = lossH(100); let h = 0.25; const make = f => { h = 0.25; const s = { T: START, ext: 0, bub: 0, gas_mL: 0 }, rows = []; let pk = START, pr = START; let t = 0; for (let i = 0; t < 600; i++) { if (i) { if (t >= 60) h = 0.5; t += h; const q = f(s, h) || 0; s.T += (q - LOSS * (s.T - START) * h) / (100 * CW + CUP); pr += (s.T - pr) * (1 - exp(-h / LAG)); if (abs(s.T - START) > abs(pk - START)) pk = s.T; } if (t < 60 || i % 4 === 0) rows.push({ t, T: s.T, probe: pr, bub: s.bub, ext: s.ext, gas_mL: s.gas_mL }); } return Object.assign({ at: t => lerpRows(rows, t), dT: pk - START }, reader(rows)); };
        let L, Q; const sat = co2Sat(START) * 100;                      // mmol of CO2 that 100 mL keeps under a CO2 atmosphere: 3.9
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
    /* any masses, all reacted that can: g of each, and which is spare */
    left(Fe, S) { const nF = max(0, Fe) / AW.Fe, nS = max(0, S) / AW.S, n = min(nF, nS), fe = (nF - n) * AW.Fe, s = (nS - n) * AW.S; return { FeS_g: n * SUB.fes.M, Fe_g: fe, S_g: s, spare: fe > 0.05 ? 'iron' : s > 0.05 ? 'sulfur' : 'none', feShare: nF > 0 ? (nF - n) / nF : 0, sShare: nS > 0 ? (nS - n) / nS : 0, molFeS: n, molFe: nF - n, molS: nS - n }; },
    /* the same for a lens of about N atoms (default 60): whole iron–sulfur pairs and spare atoms in true proportion by NUMBER. done: 0..1 share reacted so far; what has not reacted stays apart */
    blocks(Fe, S, N, done) { const nF = max(0, Fe) / AW.Fe, nS = max(0, S) / AW.S, tot = nF + nS; N = N || 60; if (!(tot > 0)) return { pairs: 0, Fe: 0, S: 0, waitFe: 0, waitS: 0 }; const f = Math.round(N * nF / tot), s = N - f, all = min(f, s), pairs = Math.round(all * (done == null ? 1 : clamp(done, 0, 1))); return { pairs, Fe: f - all, S: s - all, waitFe: all - pairs, waitS: all - pairs }; },
    /* a spoon of the unheated mix tipped into the cylinder: mL it lifts the liquid = mass ÷ density of the mix. Use oil, or water with a drop of washing-up liquid: dry sulfur powder floats on plain water */
    spoon(S, g) { const b = glow.before(S); g = g || 11; return { mass_g: g, rise_mL: g / b.density, density: b.density, iron_mL: g * b.pull / SUB.fe.rho, sulfur_mL: g * (1 - b.pull) / SUB.s.rho }; },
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
  /* sugar: C12H22O11 holds 11 waters' worth of hydrogen and oxygen, 57.9 % of its mass; bare carbon would be 42.1 %. y = share of that water gone.
     Rate: dy/dt = k (1 − y)^4, k = 1.6e-4 a second at 200 °C, activation energy 126.8 kJ/mol (that is the published value for sucrose darkening [search summary]); k and the slowing power 4 are [EST].
     Landmarks from the formulas of the browning products (WP): caramelan C24H36O18 y = 0.18, caramelen C36H50O25 0.24, caramelin C125H188O80 0.30. Past that it goes black. */
  const SUGW = 11 * 18.015 / SUB.sugar.M, sugRate = T => 1.6e-4 * exp(-126800 / R * (1 / (T + 273.15) - 1 / 473.15));
  const CUT = { cuso4: 240, chalk: 240, sugar: 240, wax: 120 };         // °C where the bench's thermostat switches the lamp off (on again 5 °C lower)
  const dish = {
    CUT, SUGW,
    /* what the lamp alone would do to wax: vapour can catch fire from 199 °C (flash point), and it lights by itself at 245 °C (Flinn and NOAA safety sheets, read as a search summary). A full lamp drives the dish to 250 °C */
    WAX: { flash: 199, selfLight: 245 },
    init(o) {
      const N = o.N || 40, sample = o.sample || 'cuso4', n2 = N * N, on = new Uint8Array(n2), g = new Float64Array(n2); let cells = 0, sg = 0;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = (j + 0.5) / N * 2 - 1, y = (i + 0.5) / N * 2 - 1, r2 = x * x + y * y; if (r2 <= 1) { const k = i * N + j; on[k] = 1; cells++; g[k] = 0.08 * (1 - 2 * r2) + 0.03 * (((i * 73 + j * 179 + i * j * 31) % 17) / 8 - 1); sg += g[k]; } }
      for (let k = 0; k < n2; k++) if (on[k]) g[k] -= sg / cells;       // the lamp is a little stronger in the middle [EST]; mean zero
      const m0 = DISH[sample], s = { N, sample, on, g, cells, t: 0, T: ROOM, w: new Float64Array(n2), y: new Float64Array(sample === 'sugar' ? n2 : 0), gone: 0, cut: o.cut === null ? Infinity : o.cut || CUT[sample], lampOn: true, tripped: false, f: new Float64Array(n2), dT: new Float64Array(n2), m0, mass_g: m0, free_mL: 0, added_g: 0, out_g: 0, wMean: 0, Ein: 0, Elost: 0, Eout: 0, Erx: 0, peak: ROOM };
      s.C0 = 32 + (sample === 'wax' ? 30 : 14); s.nc = sample === 'cuso4' ? m0 / SUB.cuso4_5.M / cells : 0;                       // J/K: 40 g glass dish + the sample; mol of copper sulfate in a cell
      if (sample === 'cuso4') for (let k = 0; k < n2; k++) if (on[k]) s.w[k] = 5;
      dish._sum(s); s.w0 = s.wMean; return s;
    },
    _sum(s) { let w = 0, f = 0; for (let k = 0; k < s.w.length; k++) if (s.on[k]) { w += s.w[k]; f += s.f[k]; } s.wMean = w / s.cells; s.free_mL = f / 1000; if (s.sample === 'sugar') { let y = 0; for (let k = 0; k < s.y.length; k++) y += s.y[k]; s.gone = y / s.cells; } else if (s.sample === 'cuso4') s.gone = 1 - s.wMean / 5;   // gone: share of the built-in water that has left, 0..1
      s.mass_g = s.free_mL + (s.sample === 'cuso4' ? s.m0 - (5 - s.wMean) * s.cells * s.nc * 18.015 : s.sample === 'sugar' ? s.m0 * (1 - SUGW * s.gone) : s.m0); },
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
      if (s.T >= s.cut) { s.lampOn = false; s.tripped = true; } else if (s.T < s.cut - 5) s.lampOn = true; if (!s.lampOn) lamp = 0;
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
        else if (s.sample === 'sugar' && base > 110) { const a = 1 - s.y[k]; s.y[k] = 1 - pow(pow(a, -3) + 3 * sugRate(base) * h, -1 / 3); w[k] = 1 - exp(-s.y[k] / 0.12); }                    // w: how dark, 0 white … 1 black; caramel brown at y 0.1–0.2, black by about 0.35 [EST]
      }
      let ft = 0; for (let k = 0; k < n; k++) ft += f[k];
      s.T += (q + back) / (s.C0 + ft * CW / 1000); s.peak = peak; s.t += h;
    },
    audit(s) { let E = 0, f = 0; for (let k = 0; k < s.w.length; k++) if (s.on[k]) { const cc = s.C0 / s.cells + s.f[k] * CW / 1000; E += cc * (s.T + s.g[k] * (s.T - ROOM) + s.dT[k] - ROOM); f += s.f[k]; }
      const lostCook = s.sample === 'sugar' ? s.m0 * SUGW * s.gone : 0;
      return { massErr: (s.mass_g + s.out_g + lostCook) / (s.m0 + s.added_g) - 1, energyErr: (E - (s.Ein + s.Erx - s.Elost - s.Eout)) / max(500, s.Ein) }; },
    blue: colourOf
  };

  /* ============ 10. TAB 7 — four cases, the table, the tests ============ */
  const hash = (a, b, c) => { let x = (a + 1) * 73856093 ^ (b + 1) * 19349663 ^ (c + 1) * 83492791; for (let i = 0; i < 3; i++) { x = Math.imul(x ^ (x >>> 16), 0x45d9f3b); } return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
  const noise = (a, b, c) => clamp((hash(a, b, c) + hash(a, b, c + 101) + hash(a, b, c + 211) - 1.5) * 2, -1.8, 1.8);        // spread about 1: repeatable, not random
  /* twelve rows. Every density has a near-twin that another test tells apart: 2.71/2.66, 2.17/2.24, 3.58/3.60, 8.96/8.91, 1.59/1.67; sugar's melting has the plastic's */
  const table = ['caco3', 'na2so4', 'nacl', 'caoh2', 'sugar', 'citric', 'pp', 'mgo', 'cuso4', 'cu', 'ni', 'fe2o3'].map(k => { const s = SUB[k], m = s.mp < 300; return { key: k, name: s.name, density: s.rho, dissolves_g: s.sol, dissolves: s.sol > 2, melts: m, melt_C: m ? s.mp : null, melt_lo: m ? s.mpLo || s.mp : null, melt_hi: m ? s.mpHi || s.mp : null, col: s.col, hue: k === 'cu' || k === 'fe2o3' ? 'red-brown' : k === 'ni' ? 'grey' : 'white' }; });
  const cases = [null, { solid: 'caco3', dried: 'nacl', story: 'chalk', reacted: true }, { solid: 'mgo', story: 'burn', reacted: true }, { solid: 'cu', story: 'nail', reacted: true }, { solid: 'sugar', story: 'dry', reacted: false }];
  const STORIES = {
    chalk: { ins: ['calcium chloride', 'sodium carbonate'], solid: 'caco3', dried: 'nacl', rx: 'cacl_carb', reacts: true },
    burn:  { ins: ['magnesium', 'oxygen'], solid: 'mgo', rx: 'mg_o2', reacts: true },
    nail:  { ins: ['iron', 'copper sulfate'], solid: 'cu', rx: 'fe_cuso4', reacts: true },
    dry:   { ins: ['sugar', 'water'], solid: 'sugar', rx: null, reacts: false },
    green: { ins: ['sodium carbonate', 'copper sulfate'], solid: 'bcc', rx: 'cuso_carb', reacts: true }        // fits no case
  };
  /* sample on the balance, g (0.1 g steps): about 1 or 2 mL, all there is in the dish */
  const GRAMS = { caco3: 5.5, nacl: 4.5, mgo: 7.3, cu: 9.4, sugar: 1.7 }, BAR = 10;
  /* the n-th measurement of a case's solid. sample: 'solid' or, in case 1, 'dried' (what the clear liquid leaves).
     density: the oil is read to 0.1 mL before and after, so the rise is good to ±0.1 mL. melt: the steel bar is read to ±10 °C. dissolve: 2 g stirred into 100 mL of water */
  function measure(c, test, n, sample) {
    n = n | 0; const key = sample === 'dried' && cases[c].dried ? cases[c].dried : cases[c].solid, S = SUB[key], id = c * 10 + (sample === 'dried' ? 1 : 0);
    if (test === 'look') return { value: S.col, col: S.col, hue: table.find(q => q.key === key).hue };
    if (test === 'melt') return key === 'sugar' ? { value: Math.round(174 + 3 * noise(id, n, 1)), melts: true, browns: true, plus_minus: BAR } : { value: null, melts: false, above_C: 300, plus_minus: BAR };
    if (test === 'dissolve') { const v = S.sol * (1 + 0.03 * noise(id, n, 2)); return { value: v < 0.05 ? 0 : Math.round(v * 10) / 10, dissolves: S.sol > 2, spoon_g: 2, perWater_mL: 100 }; }
    const m = GRAMS[key], start = 5 + Math.floor(hash(id, n, 3) * 10) / 100, V = m / S.rho, from = Math.round(start * 10) / 10, to = Math.round((start + V) * 10) / 10, rise = Math.round((to - from) * 10) / 10;
    return { value: m / rise, mass_g: m, from_mL: from, to_mL: to, rise_mL: rise, plus_minus_mL: 0.1, lo: m / (rise + 0.1), hi: m / (rise - 0.1) };
  }
  /* does this evidence REALLY rule out this row? readings: {look: 1, melt: n, dissolve: n, density: n} (the run number of each test done; leave out what was not done), sample: 'solid'|'dried'
     → {ok: true|false, by: the test, why: a sentence}. ok false: crossing it out is not yet earned */
  function allowed(c, readings, key, sample) {
    const Q = table.find(q => q.key === key), N = Q.name[0].toUpperCase() + Q.name.slice(1), rd = readings || {}, no = (by, why) => ({ ok: true, by, why });
    if (rd.look) { const m = measure(c, 'look', 1, sample); if (m.hue !== Q.hue) return no('look', N + ' is ' + Q.hue + '. This is ' + m.hue + '.'); }
    if (rd.dissolve) { const m = measure(c, 'dissolve', rd.dissolve, sample); if (m.dissolves !== Q.dissolves) return no('dissolve', m.dissolves ? N + ' would stay at the bottom. This dissolved.' : N + ' would dissolve. This stayed at the bottom.'); }
    if (rd.melt) { const m = measure(c, 'melt', rd.melt, sample); if (!m.melts && Q.melts) return no('melt', N + ' melts on the bar. This did not, up to 300 °C.'); if (m.melts && !Q.melts) return no('melt', N + ' does not melt below 300 °C. This did.'); if (m.melts && (m.value > Q.melt_hi + BAR || m.value < Q.melt_lo - BAR)) return no('melt', N + ' melts near ' + Q.melt_C + ' °C. This went at about ' + m.value + ' °C.'); }
    if (rd.density) { const m = measure(c, 'density', rd.density, sample), V = m.mass_g / Q.density, d = 0.1 + 0.05 / Q.density; if (abs(V - m.rise_mL) > d + 1e-9) return no('density', m.mass_g.toFixed(1) + ' g of ' + Q.name + ' would lift the oil ' + V.toFixed(1) + ' mL. This lifted it ' + m.rise_mL.toFixed(1) + ' mL.'); }
    const done = ['look', 'dissolve', 'melt', 'density'].filter(k => rd[k]); return { ok: false, by: null, why: done.length ? 'Every test so far still fits ' + Q.name + '. Try another test.' : 'No test done yet.' };
  }
  const rulesOut = (c, test, n, sample) => table.map(q => q.key).filter(k => allowed(c, { [test]: n || 1 }, k, sample).ok);       // the rows one reading can cross out
  const remaining = (c, readings, sample) => table.map(q => q.key).filter(k => !allowed(c, readings, k, sample).ok);              // the rows still standing
  const agrees = (key, test, m) => { const S = SUB[key]; if (test === 'density') return abs(m.mass_g / S.rho - m.rise_mL) <= 0.1 + 0.05 / S.rho; if (test === 'dissolve') return m.dissolves === (S.sol > 2); if (test === 'melt') return m.melts ? S.mp < 300 && m.value <= (S.mpHi || S.mp) + BAR && m.value >= (S.mpLo || S.mp) - BAR : S.mp > 300; const v = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), a = v(m.value), b = v(S.col); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 45; };
  /* claim: a substance key ('caco3') or a story key ('chalk'). ok when every property agrees; misses names those that do not */
  function fits(c, claim, sample) {
    const st = STORIES[claim], key = st ? (sample === 'dried' ? st.dried || st.solid : st.solid) : claim, misses = [], matches = [];
    ['look', 'melt', 'dissolve', 'density'].forEach(t => (agrees(key, t, measure(c, t, 0, sample)) ? matches : misses).push(t));
    return { ok: misses.length === 0, misses, matches };
  }

  return { SUB, AW, HF, VM, boil, nail, well, pair, glow, dish, cases, table, measure, allowed, rulesOut, remaining, fits, STORIES, atoms, psat, co2Sat, hydHeat };
})();
/* <<< model */
  const kit = () => window.KITMS;
  /* ============================================================
     SET-UPS, STATE
     ============================================================ */
  const SETUPS = [
    { value: 'physical', label: 'Same stuff?', teaches: ['B1.1'] },
    { value: 'chemical', label: 'New stuff', teaches: ['B1.2', 'B2.5'] },
    { value: 'signs', label: 'Signs', teaches: ['B2.1'] },
    { value: 'confusing', label: 'Look-alikes', teaches: ['B1.3', 'B2.4', 'B1.1'] },
    { value: 'properties', label: 'Before and after', teaches: ['B1.4', 'B2.2'] },
    { value: 'reversible', label: 'Can it go back?', teaches: ['B1.5'] },
    { value: 'unknown', label: 'Crack the case', teaches: ['B2.3', 'B2.5', 'B2.4'] }
  ];
  const BASE = {
    setup: 'physical',
    W: 600, ice: 40, over: 'open', jac: 0, look: 'water',
    metal: 'nail', g100: 4, depth: 4, hrs: 0, lens: true, name: 'none',
    bot: 'acid', well: 'soda', k: 1, eyes: 'eyes', probe: 'out',
    pair: 'bubbles', tool: 'none', rew: 0, drops: 5, verdict: 'none',
    Sg: 4, burn: 0, mag: 10, test: 'none',
    sample: 'cuso4', start: 'white', lamp: 0, pen: 'you', box: 'none',
    cs: 1, exam: 'none', mt: 100, say: 'none', story: 'none', solved: 0
  };
  function preset(o) { return Object.assign({}, BASE, o); }
  /* tab 7: the property table and the cases, as the stage reads them */
  const TB = {}; M.table.forEach(r => { TB[r.key] = { name: r.name, rho: r.density, dissolves: r.dissolves, melts: r.melts ? r.melt_C : 0, lo: r.melt_lo, hi: r.melt_hi, hue: r.hue }; });
  const CS = {}; [1, 2, 3, 4].forEach(c => { const k = M.cases[c].solid; CS[c] = { is: k, dissolves: TB[k].dissolves, melts: TB[k].melts }; });
  const STO = {
    chalk: { goes: 'calcium chloride + sodium carbonate', line: 'calcium chloride + sodium carbonate → calcium carbonate + salt', leaves: 'a white solid that hardly dissolves, density 2.7' },
    burn: { goes: 'magnesium + oxygen', line: 'magnesium + oxygen → magnesium oxide', leaves: 'a white ash of density 3.6' },
    nail: { goes: 'iron + copper sulfate', line: 'iron + copper sulfate → iron sulfate + copper', leaves: 'red-brown copper' },
    dry: { goes: 'sugar water, left to dry', line: 'no reaction: the water dried up and left the sugar', leaves: 'white sugar, which dissolves again' },
    green: { goes: 'copper sulfate + sodium carbonate', line: 'copper sulfate + sodium carbonate → copper carbonate + sodium sulfate', leaves: 'a blue-green solid' }
  };
  const is = (...v) => S => v.indexOf(S.p.setup) >= 0;
  const hsh = (i, k) => { const v = Math.sin(i * 12.9898 + (k || 0) * 78.233) * 43758.5453; return v - Math.floor(v); };
  const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const N6 = 40, NAIL_RATE = 300, HR = 3600;

  /* what the student has earned so far, one line a tab: it outlives a change of tab */
  const LINES = {
    physical: 'A substance can look quite different and still be the same substance',
    chemical: 'In a chemical change atoms change partners: a new substance',
    signs: 'Bubbles, a new solid, a new colour, warmth: clues. Some hide from the eye',
    confusing: 'Clues can fool you. Choose a test that tells the two apart',
    properties: 'Different properties mean a different substance',
    reversible: 'Going back, or not, does not settle it',
    unknown: 'The case'
  };
  const earn = (S, k, extra) => { S.file = S.file || {}; if (!S.file[k]) S.file[k] = extra || true; };

  function setup(S) {
    const p = S.p; S.ta = 0; S.ts = 0; S.held = null;
    if (!S.file) S.file = {};
    if (p.setup === 'physical') { S.b = M.boil.init({ ice_g: p.ice, water_g: 200 - p.ice }); S.peak = 0; S.kept = null; S.jacT = 0; S.cold = null; }
    if (p.setup === 'chemical') { S.ts = p.hrs * HR; S.far = 0; S.dip = p.hrs > 0 || S.dipBy || typeof window === 'undefined' || !!window.__NO_ASK; S.dipBy = false; S.lift = S.dip ? 0 : p.depth / 100 + 0.014; }
    if (p.setup === 'signs') { S.wells = {}; S.log = S.logK === p.k ? S.log || {} : {}; S.logK = p.k; S.drop = { x: clamp(WX[p.well] - 0.055, -0.10, 0.0), y: 0.040, z: 0.050, load: null }; S.auto = typeof window === 'undefined' || window.__NO_ASK ? 1.2 : 0; S.leg = 0; S.fnd = {}; S.pz = null; }
    if (p.setup === 'confusing') { const key = p.pair; if (S.pairK !== key) { S.pairK = key; S.done4 = {}; S.rewound = false; } S.tt = 0; S.tool = p.tool; }
    if (p.setup === 'properties') { S.g5 = M.glow.init({ S_g: p.Sg }); S.mx = null; S.swept = 0; S.tests5 = {}; }
    if (p.setup === 'reversible') { S.d6 = M.dish.init({ sample: p.sample, N: N6 }); if (p.sample === 'cuso4' && p.start === 'white') { S.d6.w.fill(0); M.dish._sum(S.d6); } S.hotMax = 20; S.Tpt = 20; S.saw = {}; S.pen = null; S.penT = 0; S.wet = 0; S.ev6 = null; S.ground = 0; }
    if (p.setup === 'unknown') { if (S.caseK !== p.cs) { S.caseK = p.cs; S.tests7 = {}; S.n7 = {}; S.cross = {}; S.tell = null; } S.t7 = 0; S.st = 0; S.sp = null; if (p.solved) { S.tests7 = { dissolve: true, density: true, melt: true }; S.n7 = { dissolve: 1, density: 1, melt: 1 }; Object.keys(TB).forEach(k => { if (k !== CS[p.cs].is) S.cross[k] = true; }); p.say = CS[p.cs].is; } }
    if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -Math.PI / 2, phi: 0.3, dist: 0.9, target: [0, 0, 0.1], fov: 0.72 }); S.cam.minDist = 0.15; S.cam.maxDist = 6; S.camFor = p.setup; }
  }

  /* ---- the clock of each bench ---- */
  function step(S, dt) {
    const p = S.p; S.ta += dt;
    if (p.setup === 'physical') {
      const s = S.b, hot = s.T > 99, rate = p.jac > 0.5 && S.jacT < 14 ? 1.2 : hot ? 7 : 16; let left = dt * rate; while (left > 1e-6) { const h = Math.min(0.5, left); M.boil.step(s, { W: p.W, over: p.over === 'open', jacket: p.jac }, h); left -= h; }
      S.ts += dt * rate; const gas = s.air_mL + s.steam_mL; if (p.jac < 0.5) { S.jacT = 0; S.peak = gas; S.peakHot = hot; } else { S.jacT += dt; if (S.jacT > 9 && S.peak > 3) { S.cold = { from: S.peak, to: gas, hot: S.peakHot }; if (S.peakHot) earn(S, 'physical'); } }
    }
    if (p.setup === 'chemical') { if (!S.dip) { S.ts = 0; return; } if (S.held !== 'clock') S.ts = Math.min(2 * HR, S.ts + dt * NAIL_RATE); if (S.ts >= 2 * HR - 1 && !S.held) S.rest = (S.rest || 0) + dt; else S.rest = 0; S.lift += ((S.held === 'nail' ? S.pullUp || 0 : S.rest > 1.5 && nailOf(p).at(S.ts).cu_mg > 1 ? 0.052 : 0) - S.lift) * Math.min(1, dt * 8); S.far = Math.max(S.far, S.ts); if (S.far >= HR) earn(S, 'chemical'); }
    if (p.setup === 'signs') stepSigns(S, dt);
    if (p.setup === 'confusing') { if (p.rew > 60) S.rewound = true; S.ts += dt * 2; if (S.tool !== p.tool) { S.tool = p.tool; S.tt = 0; } if (p.tool !== 'none') { S.tt += dt; if (S.tt > 9) { S.done4[p.tool] = true; if (M.pair.splits(p.pair, p.tool)) earn(S, 'confusing'); } } }
    if (p.setup === 'properties') { const s = S.g5; let left = dt * (s.lit ? 1.25 : p.burn > 0.5 ? 6 : 2); while (left > 1e-6) { const h = Math.min(0.25, left); M.glow.step(s, { burner: p.burn }, h); left -= h; } S.ts += dt; if (Math.abs(p.mag - MB) < 1.6) S.swB = true; if (Math.abs(p.mag - MA) < 1.6) { S.swept += dt; if (s.done && S.swept > 1.5) { S.tests5.magnet = true; earn(S, 'properties'); } } if (p.test !== 'none') { S.tests5T = S.tests5K === p.test ? (S.tests5T || 0) + dt : 0; S.tests5K = p.test; if (S.tests5T > 3 && s.done) S.tests5[p.test] = true; } }
    if (p.setup === 'reversible') stepDish(S, dt);
    if (p.setup === 'unknown') { S.t7 += dt; if (S.tell && (S.tell.t -= dt) < 0) S.tell = null; if (S.examK !== p.exam) { S.examK = p.exam; S.t7 = 0; if (p.exam !== 'none') S.n7[p.exam] = (S.n7[p.exam] || 0) + 1; } if (p.exam !== 'none' && S.t7 > 4 && (p.exam !== 'melt' || p.mt >= 290 || meltAt(S) && p.mt >= meltAt(S))) S.tests7[p.exam] = true; const tale = storyOf(S); if (S.storyK !== tale) { S.storyK = tale; S.st = 0; } if (tale !== 'none') { S.st += dt; if (stT(S) > 14 && M.fits(p.cs, p.story).ok) earn(S, 'unknown', STO[p.story].line); } }
  }

  /* ============================================================
     THE LENS — atoms beside the bench. One unit is 0.32 nanometres, so a disc 6.6 units
     across shows 2.1 nm: about 60 million times
     ============================================================ */
  const SANS1 = '"IBM Plex Sans",sans-serif', BG = '#141A24', LBG = '#102036', ZOOM = 'about 60 million times';
  const lcam = (S, k, o) => (S._lc = S._lc || {}, S._lc[k] = S._lc[k] || Camera(Object.assign({ theta: -Math.PI / 2, phi: 0.10, dist: 9, target: [0, 0, 0], fov: 0.70 }, o)));
  const LOPT = { radius: 4.5, env: 0.75, key: 2.2, light: [-0.4, -0.9, 0.8] };
  const wob = (i, t, a, f) => [a * Math.sin(t * (f || 3) * (0.7 + 0.6 * hsh(i, 1)) + 6.28 * hsh(i, 2)), a * Math.sin(t * (f || 3) * (0.7 + 0.6 * hsh(i, 3)) + 6.28 * hsh(i, 4)), a * Math.sin(t * (f || 3) * (0.7 + 0.6 * hsh(i, 5)) + 6.28 * hsh(i, 6))];
  const spin = (i, t, w) => [6.28 * hsh(i, 7) + (w || 0) * t * (hsh(i, 8) - 0.5) * 2, 6.28 * hsh(i, 9) + (w || 0) * t * (hsh(i, 10) - 0.5) * 2, 6.28 * hsh(i, 11)];
  /* places for molecules shoulder to shoulder in a liquid: a shaken stack */
  function crowd(nx, nz, ny, a, jit) { const P = []; for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const n = P.length; P.push([(i - (nx - 1) / 2 + (k % 2) * 0.5) * a + (hsh(n, 21) - 0.5) * jit, (j - (ny - 1) / 2) * a + (hsh(n, 22) - 0.5) * jit, (k - (nz - 1) / 2) * a * 0.92 + (hsh(n, 23) - 0.5) * jit]); } return P; }
  /* where the lens sits, on any shape of stage */
  const lensAt = (g, o) => { const nar = g.w < 640, r = nar ? Math.min(g.w * 0.215, g.h * 0.225) : Math.min(g.h * 0.315, g.w * 0.195); return Object.assign({ x: g.w - r - (nar ? 13 : 24), y: nar ? 66 + r : 72 + r, r, nar }, o); };

  /* a pointer on the bench plane z = h: which [x, y] is under it */
  function onPlane(S, e, h) { const G = window.GL3; let x = 0, y = 0; for (let k = 0; k < 8; k++) { const a = G.at(S, [x, y, h]), b = G.at(S, [x + 0.002, y, h]), c = G.at(S, [x, y + 0.002, h]), m = [(b.x - a.x) / 0.002, (c.x - a.x) / 0.002, (b.y - a.y) / 0.002, (c.y - a.y) / 0.002], D = m[0] * m[3] - m[1] * m[2]; if (Math.abs(D) < 1e-6) break; const u = e.x - a.x, v = e.y - a.y; x += clamp((u * m[3] - v * m[1]) / D, -0.2, 0.2); y += clamp((m[0] * v - m[2] * u) / D, -0.2, 0.2); } return [x, y]; }
  function along(S, e, a, b) { const G = window.GL3, p = G.at(S, a), q = G.at(S, b), dx = q.x - p.x, dy = q.y - p.y; return ((e.x - p.x) * dx + (e.y - p.y) * dy) / Math.max(1e-6, dx * dx + dy * dy); }
  const st = (v, q, a, b) => +clamp(Math.round(v / q) * q, a, b).toFixed(4);
  const f0 = v => v.toFixed(0), f1 = v => v.toFixed(1), f2 = v => v.toFixed(2);
  const T1 = v => v.toFixed(1) + ' °C';

  /* ============================================================
     1 · SAME STUFF? — catch what is in the bubbles, then cool it
     ============================================================ */
  const RB = 0.036, BZ = 0.061, TR = 0.0095, TTOP = 0.204, TA = Math.PI * TR * TR, tubeZ = mL => TTOP - 0.003 - mL * 1e-6 / TA, MOUTH = 0.086, SURF = 0.117, JH = 0.052;
  const jacZ = j => 0.222 - 0.070 * j;
  function lensWater(K) {                                       // one window, four places: the same molecules in each
    const A = window.A3_7B, at = A.atoms(K, { O: 420, H: 840, N: 24, Vo: 1, Vh: 2 }), LIQ = crowd(9, 8, 3, 0.96, 0.34), ICE = [];
    for (let k = -4; k <= 4; k++) for (let i = -4; i <= 4; i++) for (let j = 0; j < 2; j++) { const a = 1.0, x = (i + (k & 1) * 0.5) * a * 1.732 * 0.98, z = k * a * 1.5 * 0.68; ICE.push([x - 0.25, (j - 0.5) * 1.05, z + (j ? 0.28 : 0)]); ICE.push([x + 0.45, (j - 0.5) * 1.05, z + 0.40 + (j ? 0.28 : 0)]); }
    return s => {
      const p = s.p, b = s.b, t = s.ta, hot = clamp((b.T) / 100, 0, 1); at.begin(); const put = (i, x, y, z, w, who) => at.mol('H2O', x, y, z, spin(i, t, w), 1, who ? { O: 'Vo', H: 'Vh' } : null);
      if (p.look === 'ice') { const has = b.ice > 0.5; if (has) ICE.forEach((q, i) => { const w = wob(i, t, 0.05, 6); at.mol('H2O', q[0] + w[0], q[1] + w[1], q[2] + w[2], [0.6 * (i % 2) + 0.05 * Math.sin(t * 5 + i), (i % 3) * 2.09, 0], 1, i === 80 ? { O: 'Vo', H: 'Vh' } : null); }); else LIQ.forEach((q, i) => { const w = wob(i, t, 0.16 + 0.12 * hot, 2.4); put(i, q[0] + w[0], q[1] + w[1], q[2] + w[2], 1.4, i === 100); }); }
      if (p.look === 'water') LIQ.forEach((q, i) => { const w = wob(i, t, 0.16 + 0.14 * hot, 2.4 + 1.6 * hot); put(i, q[0] + w[0], q[1] + w[1], q[2] + w[2], 1.2 + 1.4 * hot, i === 100); });
      if (p.look === 'bubble' || p.look === 'tube') {
        const tube = p.look === 'tube', open = tube ? b.air_mL + b.steam_mL > 0.4 : (b.boil > 0.05 || b.smallBub > 0.05), air = tube ? b.steam_mL < b.air_mL * 0.5 : b.boil <= 0.05, cool = tube && p.jac > 0.5, top = open ? -0.5 : 9;      // the edge of the gas: liquid below it, room above
        LIQ.forEach((q, i) => { const w = wob(i, t, 0.17 + 0.12 * hot, 3); if (q[2] < top - 0.35 + 0.25 * Math.sin(q[0] * 1.3 + t * 0.8)) put(i, q[0] + w[0], q[1] + w[1], q[2] + w[2], 1.6, i === 40 && !(open && !air)); });
        if (open) { const n = air ? 3 : 2; for (let i = 0; i < n; i++) { const T0 = 3.4 + 1.6 * hsh(i, 31), k = t / T0 + hsh(i, 32), c = Math.floor(k), u = k - c, x0 = (hsh(i + c * 5, 33) - 0.5) * 4, x1 = x0 + (hsh(i + c * 5, 34) - 0.5) * 6, y = (hsh(i + c * 5, 35) - 0.5) * 1.6, h = cool ? 1 - u : u, z = -0.3 + 4.6 * h; if (air) at.mol(i % 3 === 2 ? 'O2' : 'N2', x0 + (x1 - x0) * u, y, 0.2 + 2.6 * Math.abs(Math.sin(k * 2.2 + i)), spin(i, t, 2)); else put(300 + i, x0 + (x1 - x0) * u, y, z, 3, i === 0); } }
      }
      at.end();
    };
  }
  const PLACE = { ice: 'in the ice', water: 'in the liquid', bubble: 'at the edge of a bubble', tube: 'at the top of the tube' };
  function drawPhysical(S, g) {
    const p = S.p, G = window.GL3, s = S.b, nar = g.w < 640, n0 = Math.ceil(p.ice / 5 - 1e-6);
    const sc = G.scene(S, 'boil' + n0, K => {
      const A = window.A3_7B; K.lab({ w: 1.5, d: 0.8 }); const hp = K.hotplate({ at: [0, 0, 0] }), bk = K.beaker(RB, 0.098, { at: [0, 0.01, BZ] });
      const stand = K.stand(0.33, { at: [-0.075, 0.01, 0], rot: [0, 0, Math.PI / 2] }); stand.clamp(0.139, 0.142); K.box([0.016, 0.026, 0.012], 'castIron', { at: [-0.014, 0.01, 0.170 - 0.031], bevel: 0.002 });
      // the tube: mouth down, closed end up
      const tb = K.group({ at: [0, 0.01, 0] }); { const P = [[TR + 0.0016, MOUTH], [TR + 0.0006, MOUTH + 0.002], [TR + 0.0006, TTOP - TR]]; for (let i = 1; i <= 8; i++) { const a = i / 8 * Math.PI / 2; P.push([(TR + 0.0006) * Math.cos(a), TTOP - TR + (TR + 0.0006) * Math.sin(a)]); } K.lathe(P, 'glass', { in: tb, order: 6, m: { opacity: 0.12, userData: { rim: 0.85 } } }); }
      const lq = K.cyl(TR - 0.0002, 1, 'liquid', { in: tb, bevel: 0, order: 5, m: { color: '#5FB4EA', opacity: 0.55, side: K.T.FrontSide } }), men = K.mesh(new K.T.TorusGeometry(TR - 0.0006, 0.0006, 8, 32), 'liquid', { in: tb, order: 6, m: { color: '#EAF8FF', opacity: 0.8 } });
      const mk = K.screen(0.0125, 0.088, { in: tb, at: [0, -TR - 0.0009, TTOP - 0.003 - 0.044], rot: [Math.PI / 2, 0, 0], px: 128, lit: false, clear: true }); mk.paint('m', (x, W, H) => { x.fillStyle = 'rgba(12,20,34,.95)'; x.textAlign = 'left'; x.textBaseline = 'middle'; for (let v = 0; v <= 25; v++) { const y = v * 1e-6 / TA / 0.088 * H; if (y > H - 2) break; x.fillRect(0, y - 1.5, v % 5 ? W * 0.20 : W * 0.36, v % 5 ? 3 : 5); if (v % 5 === 0 && v) { x.font = '800 40px "IBM Plex Sans",sans-serif'; x.fillText(String(v), W * 0.42, y); } } }); mk.renderOrder = 7;
      const stop = K.group({ in: tb, at: [0, 0, MOUTH - 0.002] }); A.bung(K, TR * 0.98, { in: stop, colour: '#8C4A32' });
      const jk = A.iceJacket(K, TR + 0.001, JH, { at: [0, 0.01, 0] }); K.rod([0.022, 0.004, JH / 2], [0.040, 0.0, JH / 2], 0.0022, 'chrome', { in: jk }); K.mesh(new K.T.TorusGeometry(TR + 0.0135, 0.0016, 8, 40), 'chrome', { in: jk, at: [0, 0, JH * 0.72] }); K.rod([-TR - 0.0135, 0, JH * 0.72], [-0.155, 0.0, JH * 0.72], 0.0026, 'chrome', { in: jk }); K.box([0.018, 0.022, 0.020], 'castIron', { in: jk, at: [-0.155, 0.0, JH * 0.72], bevel: 0.003 });
      const cubes = K.swarm(Math.max(1, n0), new K.T.RoundedBoxGeometry(0.0176, 0.0176, 0.0176, 3, 0.003), 'ice', { at: [0, 0.01, BZ], order: 4 }), q = new K.T.Quaternion(), e = new K.T.Euler();
      const small = A.fizz(K, 60, { at: [0, 0.01, BZ], r: RB * 0.8, size: 0.0011, speed: 0.045 }), big = A.fizz(K, 110, { at: [0, 0.01, BZ], r: RB * 0.62, size: 0.0040, speed: 0.10 }), inTube = A.fizz(K, 10, { at: [0, 0.01, 0], r: TR * 0.45, size: 0.0030, speed: 0.10, z0: MOUTH });
      const mist = K.puffs(16, { at: [0.006, 0.02, BZ + 0.115], spread: 0.022, rise: 0.10, size: 0.035, alpha: 0.30, life: 2.2 });
      const end = K.probe([0.027, 0.0, BZ + 0.018], [0.28, 0.02, 1], 0.17, { handle: '#C23B2E' }), m = K.meter('WATER IN THE BEAKER', { at: [0.158, -0.045, 0], rot: [0, 0, -0.22] }); K.cable([end, [end[0] + 0.03, end[1] + 0.01, end[2] + 0.02], [end[0] + 0.075, 0.0, end[2] - 0.05], [0.15, 0.005, 0.045], [0.160, -0.028, 0.03]], '#2A2F38');
      A.goggles(K, { at: [-0.225, 0.115, 0], rot: [0, 0, 0.35] }); A.dome(K, { r: 0.034, at: [0.165, 0.150, 0] });
      return v => {
        const b = v.b, P = v.p, gas = clamp(b.air_mL + b.steam_mL, 0, 30), z = Math.max(MOUTH, tubeZ(gas)); hp.heat(20 + P.W * 0.55); bk.fill(0.052, '#9AD2F2', 0.36); lq.position.z = MOUTH; lq.scale.z = Math.max(0.0005, z - MOUTH); men.position.z = z; stop.visible = P.over !== 'open';
        jk.position.z = jacZ(P.jac); const u = n0 ? Math.cbrt(clamp(b.ice / P.ice, 0, 1)) : 0; for (let i = 0; i < n0; i++) { const ring = i === 0 ? 0 : i < 6 ? 0.021 : 0.016, a = i * 2.399, lay = i < 7 ? 0 : i < 14 ? 1 : 2; e.set(0.2 * Math.sin(v.ta * 0.8 + i), 0.2 * Math.cos(v.ta * 0.7 + i), a); q.setFromEuler(e); cubes.at(i, ring * Math.cos(a) + (i ? 0 : 0.018), ring * Math.sin(a), 0.0455 - 0.0155 * lay + 0.0008 * Math.sin(v.ta * 1.6 + i), Math.max(1e-4, u), q); } cubes.done(n0);
        small.step(v.ta, b.smallBub, 0.050); big.step(v.ta, b.boil, 0.050); const go = P.over === 'open' ? Math.max(b.boil, b.smallBub * 0.4) : 0; inTube.step(v.ta, go * (z > MOUTH + 0.004 ? 1 : 0), z); mist.emit = 0.9 * b.boil + 0.12 * smooth(60, 95, b.T); mist.step(v.ta); m.show(b.T.toFixed(1), '°C', '#FFB27A', P.W ? 'heater ' + f0(P.W) + ' W' : 'heater off');
      };
    }, { focus: [0, 0, 0.12], radius: 0.36, frame: [[-0.155, -0.10, 0.0], [0.40, 0.06, 0.285]], frameN: [[-0.10, -0.10, 0.0], [0.23, 0.06, 0.315]], view: { theta: -Math.PI / 2 + 0.05, phi: 0.20 } });
    G.draw(g, S, sc, { bg: BG }); if (!sc) return; const gas = s.air_mL + s.steam_mL, L0 = lensAt(g);
    const spot = { ice: [0.018, 0.0, BZ + 0.047], water: [-0.022, -0.012, BZ + 0.018], bubble: [0.006, -0.012, BZ + 0.030], tube: [0, 0.0, TTOP - 0.012] }[p.look], q = G.at(S, spot), ls = G.scene(S, 'lensW', lensWater, LOPT);
    const noth = p.look === 'ice' ? s.ice < 0.5 && 'the ice has melted: liquid water' : p.look === 'bubble' ? s.boil < 0.05 && s.smallBub < 0.05 && 'no bubble here yet: liquid water' : p.look === 'tube' ? gas < 0.4 && 'no gas yet: liquid water' : 0;
    window.A3_7B.inset(g, S, ls, Object.assign({ cam: lcam(S, 'w'), from: [q.x, q.y], spot: 7, bg: LBG, title: noth || PLACE[p.look], sub: !noth && (p.look === 'bubble' || p.look === 'tube') ? (nar ? '× 60 million · really emptier' : 'really emptier: only one view in six holds a molecule') : nar ? '× 60 million · slowed' : 'magnified ' + ZOOM + ', slowed down' }, L0)); if (!nar) atomKey(g, L0, [['O', 'oxygen'], ['H', 'hydrogen']].concat(!noth && (p.look === 'bubble' && s.boil <= 0.05 || p.look === 'tube' && s.steam_mL < s.air_mL * 0.5) ? [['N', 'nitrogen']] : [], [['Vo', 'one to follow']]));
    G.handle(g, S, [0.040, 0.0, jacZ(p.jac) + JH / 2], 'jacket', { r: nar ? 11 : 13 }); G.handle(g, S, spot, 'lens', { r: nar ? 9 : 11 });
    const zt = tubeZ(gas); G.labels(g, S, [{ at: [-TR, 0.01, zt], text: 'gas in the tube: ' + f0(gas) + ' mL', side: 'l' }, !nar && { at: [-0.020, 0.0, jacZ(p.jac) + JH * 0.7], text: p.jac > 0.5 ? 'ice jacket on' : 'ice jacket', side: 'l', sub: p.jac > 0.5 ? '0 °C' : 'pull it down over the gas' }, !nar && p.over !== 'open' && { at: [0, 0, MOUTH], text: 'stopper in: no gas gets in', side: 'l' }], { avoid: [{ x: L0.x - L0.r - 8, y: L0.y - L0.r - 8, w: 2 * L0.r + 30, h: 2 * L0.r + 34 }] });
    const C = S.cold, head = p.jac > 0.5 && S.peak > 3 ? (C ? f0(C.from) + ' mL of gas shrank to ' + f1(C.to) + ' mL when it was cooled' : 'The ice jacket is on: watch the level in the tube') : s.T > 99.4 ? 'Boiling at ' + T1(s.T) + ': the bubbles have filled ' + f0(gas) + ' mL of the tube' : s.ice > 0.5 ? 'Ice and water together stay at ' + T1(s.T) + ' while the ice melts' : s.smallBub > 0.05 ? 'Not boiling yet, but tiny bubbles leave the water at ' + T1(s.T) : 'The water is at ' + T1(s.T);
    kit().header(g, head, (s.ice > 0.5 ? f0(s.ice) + ' g of ice left · ' : '') + 'heater ' + f0(p.W) + ' W · the tube started full of water · pull the ice jacket down over the gas');
  }

  /* ============================================================
     2 · NEW STUFF — a nail in blue liquid, and a clock that runs both ways
     ============================================================ */
  const R2 = 0.0088, Z2 = 0.014, SURF2 = Z2 + 0.0615, CX2 = -0.02, RAIL = [-0.100, 0.058, -0.072], METAL = { nail: 'iron nail', wool: 'steel wool', wire: 'copper wire' }, BLUE = '#0B57C9';
  const nailOf = p => { const key = [p.metal, p.g100, p.depth].join(); if (nailOf.k !== key) { nailOf.k = key; nailOf.R = M.nail.run({ metal: p.metal, g100: p.g100, depth_cm: p.depth }); } return nailOf.R; };
  const strong = g => g < 0.05 ? 'plain water' : 'blue liquid, ' + f1(g) + ' g in 100 mL';
  function lensNail(K, S0) {
    const A = window.A3_7B, p0 = S0.p, wire = p0.metal === 'wire', at = A.atoms(K, { Fe: 160, Cu: 160, S: 30, O: 330, H: 420, N: 16, Vm: 1 }), nS = Math.round(p0.g100 * 2), SITE = [], FE = [];
    // the metal is the left third of the window: columns of atoms, the last column is the surface
    for (let k = -4; k <= 4; k++) for (let j = -1; j <= 1; j++) for (let i = 0; i < 4; i++) FE.push([-3.3 + i * 0.62 + (k & 1) * 0.0, j * 0.66 + (i & 1) * 0.33, k * 0.70 + (i & 1) * 0.35]);
    const face = FE.map((q, i) => i).filter(i => i % 4 === 3 && Math.abs(FE[i][1]) < 0.9), order = face.slice().sort((a, b) => hsh(a, 60) - hsh(b, 60));
    for (let i = 0; i < nS; i++) SITE.push([0.55 + 2.5 * hsh(i, 41), (hsh(i, 42) - 0.5) * 1.7, -2.9 + 5.8 * ((i + 0.5) / nS)]);
    const W = crowd(6, 9, 2, 1.0, 0.4).map(q => [q[0] + 1.5, q[1] * 1.1, q[2]]);
    return s => {
      const p = s.p, R = nailOf(p).at(s.ts), t = s.ta, dip = p.depth > 0, x = wire || !dip ? 0 : 1 - R.blue, n = Math.min(order.length, nS), ev = x * n / Math.max(0.05, 1 - nailOf(p).at(2 * HR).blue) * 0.98; at.begin(); const wet = s.dip;
      const gone = {}; for (let i = 0; i < n; i++) { const u = clamp(ev - i, 0, 1); if (u > 0.45) gone[order[i]] = smooth(0.45, 1, u); }
      FE.forEach((q, i) => { const w = wob(i, t, 0.03, 7), g1 = gone[i]; if (g1 == null) at.atom(wire ? 'Cu' : 'Fe', q[0] + w[0], q[1] + w[1], q[2] + w[2]); else { const h = [0.9 + 2.0 * hsh(i, 44), (hsh(i, 45) - 0.5) * 1.8, q[2] + (hsh(i, 46) - 0.5) * 1.6], d = wob(i, t, 0.14, 2); at.atom('Fe', q[0] + (h[0] - q[0]) * g1 + d[0], q[1] + (h[1] - q[1]) * g1 + d[1], q[2] + (h[2] - q[2]) * g1 + d[2]); } });
      if (!wet) { { const u = (t * 0.22) % 1; at.mol('N2', 3.6 - 4.2 * Math.abs(2 * u - 1), 0, -3.4 + 6.8 * u, spin(1, t, 1)); } at.end(); return; }
      SITE.forEach((q, i) => { const u = i < n ? clamp(ev - i, 0, 1) : 0, seat = i < n ? FE[order[i]] : q, d = wob(i + 200, t, 0.16, 1.6), c = smooth(0, 0.5, u), X = q[0] + (seat[0] + 0.62 - q[0]) * c + d[0] * (1 - c), Y = q[1] + (seat[1] - q[1]) * c + d[1] * (1 - c), Z = q[2] + (seat[2] - q[2]) * c + d[2] * (1 - c); at.atom(i === 0 ? 'Vm' : 'Cu', X, Y, Z); at.mol('SO4', q[0] + 0.52 + d[1], q[1] + d[2], q[2] + 0.40 + d[0], spin(i, t, 0.6), 0.85); });
      W.forEach((q, i) => { if (SITE.some(c => Math.hypot(c[0] - q[0], c[2] - q[2]) < 0.62) || q[0] < -0.35) return; const d = wob(i + 400, t, 0.18, 2.2); at.mol('H2O', q[0] + d[0], q[1] + d[1] + 0.9, q[2] + d[2], spin(i, t, 1), 0.8); });
      at.end();
    };
  }
  function drawChemical(S, g) {
    const p = S.p, G = window.GL3, nar = g.w < 640, R = nailOf(p), r = R.at(S.ts), done = S.far >= HR;
    const sc = G.scene(S, ['nail', p.metal, p.depth].join(), K => {
      const A = window.A3_7B; K.lab({ w: 1.5, d: 0.8 }); const T = K.T;
      K.box([0.080, 0.048, 0.022], 'wood', { at: [CX2, 0, 0.011], bevel: 0.002 }); K.box([0.080, 0.048, 0.006], 'wood', { at: [CX2, 0, 0.066], bevel: 0.0015, m: { transparent: false } }).visible = false; const tube = K.testTube(R2, 0.150, { at: [CX2, 0, Z2] });
      const card = K.box([0.105, 0.0012, 0.135], 'paper', { at: [CX2 - 0.004, 0.040, 0.0675 + 0.004], bevel: 0, m: { color: '#FFFFFF' } }); void card;
      const stand = K.stand(0.27, { at: [CX2 - 0.062, 0.085, 0], rot: [0, 0, 0] }); void stand; K.rod([CX2 - 0.062, 0.165, 0.258], [CX2 + 0.004, 0.0, 0.258], 0.0032, 'chrome'); K.box([0.02, 0.024, 0.02], 'castIron', { at: [CX2 - 0.062, 0.165, 0.258], bevel: 0.003 });
      const N = K.group({ at: [CX2, 0, 0] }), L = 0.075, tip = SURF2 - p.depth / 100, thread = K.cyl(0.0004, 1, 'matt', { in: N, bevel: 0, m: { color: '#F2E8D0' } }); let topZ = tip + L;
      const dep = [], blobs = K.swarm(900, new T.IcosahedronGeometry(1, 0), 'copper', { in: N, m: { color: '#B4532F', metalness: 0.35, roughness: 0.78 } });
      if (p.metal === 'nail') { A.nail(K, L, { in: N, at: [0, 0, tip] }); for (let i = 0; i < 900; i++) { const u = (i + hsh(i, 1)) / 900, rr = 0.00195 * Math.min(1, u * p.depth / 100 / 0.007 + 0.15); dep.push([rr, i * 2.39996, tip + u * p.depth / 100]); } }
      if (p.metal === 'wire') { K.cyl(0.0010, L, 'copper', { in: N, at: [0, 0, tip] }); }
      let wool = null; if (p.metal === 'wool') { wool = A.wool(K, 900, [0.0064, 0.0064, Math.max(0.006, 0.030)], { in: N, at: [0, 0, tip + 0.030], size: 0.007, wire: 0.018 }); topZ = tip + 0.058; }
      const board = K.group({ at: [CX2 - 0.030, 0.034, 0] }); K.box([0.022, 0.0012, 0.092], 'paper', { in: board, at: [0, 0, 0.056], bevel: 0 }); K.box([0.03, 0.03, 0.006], 'plastic', { in: board, at: [0, 0, 0.003] }); const strip = K.screen(0.021, 0.090, { in: board, at: [0, -0.0008, 0.056], rot: [Math.PI / 2, 0, 0], px: 160, lit: false }); strip.paint('s', (x, W, H) => { x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, W, H); [8, 6, 4, 2, 0].forEach((v, i) => { x.fillStyle = blueOf(v); x.fillRect(10, 10 + i * (H - 14) / 5, W * 0.56, (H - 14) / 5 - 8); x.fillStyle = '#1D2530'; x.font = '700 ' + W * 0.28 + 'px "IBM Plex Sans",sans-serif'; x.textBaseline = 'middle'; x.fillText(String(v), W * 0.74, 10 + (i + 0.46) * (H - 14) / 5); }); });
      // the clock rail
      K.box([RAIL[1] - RAIL[0] + 0.024, 0.024, 0.010], 'wood', { at: [(RAIL[0] + RAIL[1]) / 2, RAIL[2], 0.005], bevel: 0.002, m: { color: '#C79A63' } }); K.rod([RAIL[0], RAIL[2] + 0.004, 0.018], [RAIL[1], RAIL[2] + 0.004, 0.018], 0.0014, 'chrome'); [RAIL[0] - 0.004, RAIL[1] + 0.004].forEach(x => K.box([0.005, 0.008, 0.016], 'castIron', { at: [x, RAIL[2] + 0.004, 0.015], bevel: 0.001 }));
      const face = K.screen(RAIL[1] - RAIL[0] + 0.02, 0.010, { at: [(RAIL[0] + RAIL[1]) / 2, RAIL[2] - 0.0123, 0.0052], rot: [Math.PI / 2, 0, 0], px: 1400, lit: false, clear: true }); face.paint('f', (x, W, H) => { x.fillStyle = '#1D2530'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.font = '700 ' + H * 0.82 + 'px "IBM Plex Sans",sans-serif'; ['0', '½ h', '1 h', '1½ h', '2 h'].forEach((t, i) => x.fillText(t, W * (0.048 + 0.904 * i / 4), H * 0.55)); });
      const bead = K.sphere(0.0062, 'gloss', { at: [0, RAIL[2] + 0.004, 0.018], m: { color: '#D8322E' } });
      const m = K.meter('NEW SOLID ON THE METAL', { at: [CX2 - 0.092, 0.004, 0], rot: [0, 0, 0.18], w: 0.070, h: 0.046 }); A.goggles(K, { at: [-0.150, 0.19, 0], rot: [0, 0, 0.3] }); A.bottle(K, { at: [0.086, 0.060, 0], h: 0.115, r: 0.029, name: 'blue|liquid', sub: 'wear goggles', haz: 'harm', liquid: BLUE, alpha: 0.75 }); A.dome(K, { r: 0.034, at: [0.20, 0.13, 0] });
      let shown = -1;
      return s => {
        const q = s.p, v = nailOf(q).at(s.ts), up = s.lift; N.position.z = up; thread.position.z = topZ; thread.scale.z = Math.max(0.001, 0.258 - topZ - up); tube.fill(SURF2 - Z2, blueOf(q.g100 * v.blue), 0.20 + 0.62 * smooth(0, 5, q.g100 * v.blue)); bead.position.x = RAIL[0] + (RAIL[1] - RAIL[0]) * s.ts / (2 * HR); m.show(v.cu_mg.toFixed(0), 'mg', '#FFB27A');
        const k = Math.round(v.cu_mg * 4); if (k !== shown) { shown = k; const th = q.metal === 'nail' ? clamp(Math.sqrt(v.cu_mg / 60), 0, 1.5) : 0; dep.forEach((d, i) => { const on = clamp(th * 2.2 - hsh(i, 5) * 1.2, 0, 1); blobs.at(i, (d[0] + 0.0003 * th) * Math.cos(d[1]), (d[0] + 0.0003 * th) * Math.sin(d[1]), d[2], Math.max(1e-5, on * (0.00032 + 0.0007 * th * hsh(i, 6)))); }); blobs.done(dep.length); if (wool) { const cover = clamp(v.cu_mg / 60, 0, 1); wool.P.forEach((P, i) => { const z = tip + 0.030 + P[2] < SURF2; wool.tint(i, z ? A.mix('#AEB4BC', '#C25A2E', clamp(cover * 1.8 - hsh(i, 8) * 0.7, 0, 1)) : '#AEB4BC'); }); } }
      };
    }, { focus: [0, 0, 0.1], radius: 0.36, frame: [[-0.122, -0.085, 0.0], [0.195, 0.03, 0.172]], frameN: [[-0.152, -0.105, 0.0], [0.068, 0.04, 0.215]], view: { theta: -Math.PI / 2 + 0.02, phi: 0.17 } });
    G.draw(g, S, sc, { bg: BG }); if (!sc) return; const L0 = lensAt(g); if (nar) { L0.r *= 0.80; L0.x = L0.r + 12; L0.y = 64 + L0.r; } const zs = SURF2 + S.lift, spot = [CX2 + 0.002, -0.002, SURF2 - p.depth / 200 + S.lift], q = G.at(S, spot), bx = RAIL[0] + (RAIL[1] - RAIL[0]) * S.ts / (2 * HR);
    if (p.lens) { window.A3_7B.inset(g, S, G.scene(S, ['lensN', p.metal === 'wire', p.g100].join(), lensNail, LOPT), Object.assign({ cam: lcam(S, 'n'), from: [q.x, q.y], spot: 7, bg: LBG, title: !S.dip ? 'the metal’s surface, in air' : p.depth > 0 ? 'the metal’s surface in the liquid' : 'the metal beside the liquid', sub: nar ? '× 60 million · slowed' : !S.dip ? 'air: often no molecule in view' : 'magnified ' + ZOOM }, L0)); if (done) atomKey(g, L0, p.metal === 'wire' ? [['Cu', 'copper']].concat(nar ? [] : [['S', 'sulfur'], ['O', 'oxygen']]) : [['Fe', 'iron'], ['Cu', 'copper']].concat(nar ? [] : [['S', 'sulfur'], ['O', 'oxygen'], ['Vm', 'one copper atom to follow']])); }
    G.handle(g, S, [bx, RAIL[2] + 0.004, 0.018], 'clock', { r: nar ? 11 : 13 }); G.handle(g, S, [CX2, 0, SURF2 - p.depth / 100 + 0.075 + S.lift - (p.metal === 'wool' ? 0.017 : 0)], 'nail', { r: nar ? 10 : 12 });
    const av = p.lens ? [{ x: L0.x - L0.r - 8, y: L0.y - L0.r - 8, w: 2 * L0.r + 30, h: 2 * L0.r + 60 }] : [], chipBox = S.far >= HR && r.cu_mg > 0.5 && !nar && av.push({ x: 0, y: 60, w: 208, h: 172 }), cu = r.cu_mg > 0.5;
    G.labels(g, S, [cu && S.dip && (nar || S.lift > 0.03) && { at: [CX2 - 0.002, 0, SURF2 - p.depth / 100 + 0.012 + S.lift], text: 'red-brown solid', side: 'r' }, !nar && p.metal === 'nail' && { at: [CX2 - 0.0015, 0, zs + 0.016], text: 'still bright iron', side: 'r' }, !nar && { at: [CX2 + 0.0075, -0.003, SURF2 - 0.010], text: p.g100 < 0.05 ? 'water' : 'blue: ' + f0(r.blue * 100) + ' % left', side: 'r' }], { avoid: av });
    if (done && cu && !nar) askPanel(S, g, 'Iron + copper sulfate went in.', 'What came out? Tap it.', NAMES.slice(1).map(n => [n.value, n.label]), p.name, 'right', 'name'); else S._chips = null;
    void chipBox; const hh = S.ts / HR, when = hh < 1 ? f0(hh * 60) + ' minutes' : f1(hh) + ' hours', what = METAL[p.metal];
    kit().header(g, !S.dip ? (S.held === 'nail' && p.depth - S.lift * 100 > 0.1 ? 'Now ' + f1(p.depth - S.lift * 100) + ' cm deep. Let go to start the clock' : 'Lower the ' + what + ' into the ' + (p.g100 < 0.05 ? 'water' : 'blue liquid') + ' by its gold ring, as deep as you like') : S.ts < 30 ? 'The ' + what + ' goes ' + f1(p.depth) + ' cm deep into ' + strong(p.g100) : cu ? 'After ' + when + ': ' + f0(r.cu_mg) + ' mg of red-brown solid is on the ' + what + ', and ' + f0(r.blue * 100) + ' % of the blue is left' : 'After ' + when + ' nothing new has formed on the ' + what,
      !S.dip ? 'the clock starts when you let go · the lens looks at the metal’s surface' : (done && cu ? 'the copper on the metal is exactly the copper the liquid has lost' : 'time runs 300 times faster than real') + ' · slide the red bead to run time either way · lift the metal out to look');
  }
  const blueOf = v => { const u = clamp(v / 8, 0, 1); return window.A3_7B.mix('#E4F1FA', u < 0.5 ? '#3F92E6' : BLUE, u < 0.5 ? Math.pow(u * 2, 0.7) : 0.62 + 0.38 * (u * 2 - 1)); };
  /* a question with four answers to tap, at the left of the stage */
  function askPanel(S, g, a, b, L1, now, right, key) {
    const c = g.ctx, fs = 12.5, w = 196, h = 25, x = 16, y0 = 78; S._chips = []; c.save(); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(9,13,23,.88)'; c.strokeStyle = 'rgba(150,170,210,.35)'; c.beginPath(); c.roundRect(x - 4, y0 - 4, w + 8, 40 + L1.length * (h + 4), 8); c.fill(); c.stroke(); c.fillStyle = '#B4C0DC'; c.font = '500 ' + (fs - 1.5) + 'px "IBM Plex Sans",sans-serif'; c.fillText(a, x + 4, y0 + 7, w - 6); c.fillStyle = '#F2F6FF'; c.font = '700 ' + fs + 'px "IBM Plex Sans",sans-serif'; c.fillText(b, x + 4, y0 + 24, w - 6);
    L1.forEach(([v, t], i) => { const y = y0 + 36 + i * (h + 4), on = now === v, ok = on && v === right; c.fillStyle = on ? (ok ? 'rgba(80,190,110,.35)' : 'rgba(230,110,100,.30)') : 'rgba(120,150,210,.16)'; c.strokeStyle = on ? (ok ? '#9FE0A8' : '#FFB0A8') : 'rgba(170,190,230,.5)'; c.beginPath(); c.roundRect(x, y, w, h, 6); c.fill(); c.stroke(); c.fillStyle = '#F2F6FF'; c.font = '600 ' + fs + 'px "IBM Plex Sans",sans-serif'; c.fillText((on ? (ok ? '✓ ' : '✗ ') : '') + t, x + 9, y + h / 2 + 0.5, w - 16); S._chips.push([x, y, w, h, key, v]); }); c.restore();
  }
  /* the colours of the atoms, named in one line under the lens */
  function atomKey(g, L0, list) {
    const c = g.ctx, nar = g.w < 640, fs = nar ? 10 : 11.5, row = nar ? 13 : 16, x = L0.kx != null ? L0.kx : L0.x - L0.r - 4, W = L0.kw || 2 * L0.r + 12; let u = 0, y = (L0.ky != null ? L0.ky : L0.y + L0.r + (nar ? 30 : 38)); c.save(); c.font = '600 ' + fs + 'px "IBM Plex Sans",sans-serif'; c.textBaseline = 'middle'; const E = window.A3_7B.EL, rows = [[]];
    list.forEach(([k, n]) => { const w = c.measureText(n).width + 20; if (u + w > W && rows[rows.length - 1].length) { rows.push([]); u = 0; } rows[rows.length - 1].push([k, n, u]); u += w; });
    c.fillStyle = 'rgba(9,13,23,.80)'; c.beginPath(); c.roundRect(x - 5, y - row / 2 - 2, W + 6, rows.length * row + 5, 6); c.fill(); rows.forEach((r, i) => r.forEach(([k, n, dx]) => { c.fillStyle = E[k].c; c.beginPath(); c.arc(x + dx + 5, y + i * row, nar ? 4 : 5, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 0.8; c.stroke(); c.fillStyle = '#DDE6F8'; c.fillText(n, x + dx + 13, y + i * row + 0.5); })); c.restore();
  }

  /* ============================================================
     3 · SIGNS — three bottles, four wells, twelve mixtures, and one reaction that hides
     ============================================================ */
  const WX = { soda: -0.090, cacl: -0.030, naoh: 0.030, cuso: 0.090 }, WR = 0.026, BOT = { acid: -0.030, carb: 0.030, water: 0.090 }, BY = 0.082, WY = 0.0, WELLS = Object.keys(WX), BOTS = Object.keys(BOT);
  const WN = { soda: 'baking soda', cacl: 'calcium chloride', naoh: 'sodium hydroxide', cuso: 'copper chloride' }, BN = { acid: 'dilute hydrochloric acid', carb: 'sodium carbonate', water: 'water' };
  const wellRun = (b, w, k) => { const c = wellRun.c, key = b + w + k; return c[key] || (c[key] = M.well.run({ bottle: b, well: w, k })); }; wellRun.c = {};
  const SIGNW = { bubbles: 'bubbles', solid: 'new solid', warm: 'warmer', cool: 'cooler', none: 'no change', look: 'looks the same' };
  function pour(S, b, w, keep) { const p = S.p; S.wells[w] = { b, k: p.k, t: 0 }; S.last = w; if (!keep) p.probe = 'out'; p.bot = b; p.well = w; S.drop.load = null; S.seen = false; }
  /* a small tag in a fixed place: its top edge hangs dy px under a point of the bench; it never moves aside */
  function tagAt(S, g, at, t, fs, dy, wMax) { const q = window.GL3.at(S, at), c = g.ctx; c.save(); c.font = '700 ' + fs + 'px ' + SANS1; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = Math.min(wMax || 999, c.measureText(t).width + 10), h = fs + 7; c.fillStyle = 'rgba(9,13,23,.92)'; c.strokeStyle = 'rgba(190,205,235,.45)'; c.lineWidth = 1; c.beginPath(); c.roundRect(q.x - w / 2, q.y + dy, w, h, 5); c.fill(); c.stroke(); c.fillStyle = '#F2F6FF'; c.fillText(t, q.x, q.y + dy + h / 2 + 0.5, w - 6); c.restore(); }
  /* what no eye can tell apart: warmer, cooler, or nothing at all. The lab says which only after an instrument has been used on that well */
  const HIDE = ['warm', 'cool', 'none'];
  /* the dropper fills when it rests at a bottle for a quarter of a second, whatever it held before; a bottle that it only passes changes nothing.
     Stillness is measured on the screen (10 px), because a finger on glass always trembles a little */
  function restAt(d, dt) { const nb = d.py > 0.058 ? BOTS.find(b => Math.abs(d.px - BOT[b]) < 0.024) || null : null; if (!nb || nb !== d.nb || Math.hypot(d.sx - d.ax, d.sy - d.ay) > 10) { if (nb) d.nb = nb; d.ax = d.sx; d.ay = d.sy; d.rest = 0; } else { d.rest += dt; if (d.rest >= 0.25) d.load = nb; } const want = d.rest > 0.09 ? 1 : 0; d.dip = clamp((d.dip || 0) + (want ? 1 : -1) * dt * 6, 0, 1); hang(d); }
  /* while it rests it dips into the bottle; on the way it hangs high enough to clear the necks */
  function hang(d) { const k = d.nb ? smooth(0, 1, d.dip || 0) : 0; d.x = d.px + (BOT[d.nb] - d.px) * k || d.px; d.y = d.py + (BY - d.py) * k; d.z = d.py > 0.045 || k > 0 ? 0.092 - 0.037 * k : 0.050; if (!k) { d.x = d.px; } }
  function stepSigns(S, dt) {
    const p = S.p, d = S.drop, go = (x, y, z, r) => { const k = Math.min(1, dt * (r || 5)); d.x += (x - d.x) * k; d.y += (y - d.y) * k; d.z += (z - d.z) * k; return Math.hypot(d.x - x, d.y - y, d.z - z) < 0.004; };
    Object.values(S.wells).forEach(w => { w.t += dt; }); S.ts += dt; if (S.dry3 > 0) S.dry3 -= dt; if (S.held === 'drop') { restAt(d, dt); if (d.load) S.dry3 = 0; }
    // the lab pours only what the student has chosen in the controls
    if (S.want) { S.want = false; S.auto = 0.6; }
    if (S.auto > 0 && S.held !== 'drop') { S.auto -= dt; if (S.auto <= 0) S.leg = 1; }
    if (S.held !== 'drop' && S.leg) { if (S.leg === 1 && go(BOT[p.bot], BY, 0.092)) { d.load = p.bot; S.leg = 2; S.wait = 0.8; } else if (S.leg === 2 && (S.wait -= dt) >= 0) go(BOT[p.bot], BY, S.wait > 0.3 ? 0.055 : 0.092, 9); else if (S.leg === 2 && go(WX[p.well], WY, 0.048)) { pour(S, p.bot, p.well, true); S.leg = 3; S.wait = 0.8; } else if (S.leg === 3 && (S.wait -= dt) < 0 && go(clamp(WX[p.well] - 0.055, -0.10, 0.0), 0.040, 0.050)) S.leg = 0; }
    Object.entries(S.wells).forEach(([w, q]) => { if (q.t > 5) { const R = wellRun(q.b, w, q.k); const k = q.b + w, was = S.log[k]; S.log[k] = !HIDE.includes(R.sign) || p.eyes === 'thermal' || p.probe === 'in' && w === p.well && !S.pz ? R.sign : was || 'look'; if (S.log[k] === 'warm' && was !== 'warm') (S.fnd = S.fnd || {})[k] = S.ts; } });
    const q = S.wells[p.well]; if (q && q.t > 5) { if (Object.values(S.log).includes('warm')) earn(S, 'signs'); }
  }
  /* what meets what in the lens: two kinds of particle wander; where they react they join, pair by pair */
  const MEET = {
    acidsoda: { a: 'H', b: 'HCO3', out: ['CO2', 'H2O'], say: 'they join: water and a gas', key: [['H', 'hydrogen'], ['O', 'oxygen'], ['C', 'carbon']] },
    acidnaoh: { a: 'H', b: 'OH', out: ['H2O'], hide: true, say: 'they join: new water molecules', key: [['H', 'hydrogen'], ['O', 'oxygen'], ['Cl', 'chlorine'], ['Na', 'sodium']], c: 'Cl', d: 'Na' },
    carbcacl: { a: 'Ca', b: 'CO3', solid: true, say: 'they lock into a new solid', key: [['Ca', 'calcium'], ['C', 'carbon'], ['O', 'oxygen']] },
    carbcuso: { a: 'Cu', b: 'CO3', solid: true, say: 'they lock into a new solid', key: [['Cu', 'copper'], ['C', 'carbon'], ['O', 'oxygen']] }
  };
  const IDLE = { acid: ['H', 'Cl'], carb: ['Na', 'CO3'], water: [null, null] }, INW = { soda: ['Na', 'HCO3'], cacl: ['Ca', 'Cl'], naoh: ['Na', 'OH'], cuso: ['Cu', 'Cl'] };
  const one = (at, k, x, y, z, r, s) => k && (window.A3_7B.MOL[k] ? at.mol(k, x, y, z, r, s) : at.atom(k, x, y, z, s));
  function lensMeet(K, S0) {
    const A = window.A3_7B, b = S0.p.bot, w = S0.p.well, E = MEET[b + w], at = A.atoms(K, { H: 420, O: 300, C: 30, Cl: 30, Na: 30, Ca: 20, Cu: 20, S: 20 }), W = crowd(8, 8, 2, 0.98, 0.45), n = 9;
    const P = i => [-2.6 + 5.2 * ((i % 3) + 0.5) / 3 + (hsh(i, 51) - 0.5) * 0.6, (hsh(i, 52) - 0.5) * 0.9 - 0.7, -2.2 + 4.4 * (Math.floor(i / 3) + 0.5) / 3 + (hsh(i, 53) - 0.5) * 0.6];
    return s => {
      const q = s.wells[w], t = s.ta, qt = E && E.hide ? (s.log[b + w] === 'warm' ? s.ts - ((s.fnd || {})[b + w] || 0) : 0) : q ? q.t : 0, e = E && q ? clamp(qt / 6, 0, 1) * (n + 0.5) : 0; at.begin(); const used = [];
      for (let i = 0; i < n; i++) {
        const c = P(i), d = wob(i, t, 0.20, 1.7), f = wob(i + 50, t, 0.20, 1.7), far = 0.95 + 0.35 * hsh(i, 54), an = 6.28 * hsh(i, 55), u = q ? clamp(e - i, 0, 1) : 0, sep = far * (1 - smooth(0, 0.8, u)); let X = c;
        if (E && E.solid) { const h = smooth(0.2, 1, u), g1 = [(i % 3 - 1) * 1.12 + 0.2, -0.6, -2.0 + Math.floor(i / 3) * 0.66]; X = c.map((v, j) => v + (g1[j] - v) * h); }
        used.push([X[0], X[2]]); const ax = X[0] + Math.cos(an) * sep, az = X[2] + Math.sin(an) * sep, qx = X[0] - Math.cos(an) * sep * 0.6, qz = X[2] - Math.sin(an) * sep * 0.6, still = E && E.solid ? 1 - smooth(0.4, 1, u) : 1;
        const A1 = E ? E.a : IDLE[b][i % 2], B1 = E ? E.b : INW[w][i % 2];
        if (E && !E.solid && u >= 0.8) { E.out.forEach((m, j) => { const lift = m === 'CO2' ? smooth(0.85, 1, u) * ((t * 0.4 + hsh(i, 56)) % 1) * 1.2 : 0; at.mol(m, X[0] + d[0] + (j ? 0.55 : 0), X[1] + d[1], X[2] + d[2] + (j ? -0.45 : lift), spin(i + 30 * j, t, 1)); }); if (E.c && i % 2) one(at, i % 4 === 1 ? E.c : E.d, X[0] + 0.9 + f[0], X[1] + 0.3, X[2] + 0.5 + f[2]); }
        else { if (q || !E) one(at, q ? A1 : null, ax + d[0] * still, X[1] + d[1] * still, az + d[2] * still, spin(i, t, 0.8)); one(at, B1, (E && E.solid && u > 0.4 ? qx + 0.52 * smooth(0.4, 1, u) : qx) + f[0] * still, X[1] + f[1] * still, qz + f[2] * still, E && E.solid && u > 0.4 ? [1.2, 0, 0] : spin(i + 9, t, 0.8)); if (E && E.c && i % 2) one(at, i % 4 === 1 ? E.c : E.d, X[0] + 0.9 + f[0], X[1] + 0.3, X[2] + 0.5 + f[2]); }
      }
      W.forEach((c, i) => { if (used.some(v => Math.hypot(v[0] - c[0], v[1] - c[2]) < 0.55)) return; const d = wob(i + 100, t, 0.2, 2.2); at.mol('H2O', c[0] + d[0], c[1] + d[1] + 1.2, c[2] + d[2], spin(i, t, 1), 0.78); }); at.end();
    };
  }
  const LIQC = { soda: '#DDEFF8', cacl: '#DDEFF8', naoh: '#DDEFF8', cuso: '#2F86E0' };
  const PR0 = [-0.142, -0.006, 0.0], prAt = s => s.pz || (s.p.probe === 'in' ? [WX[s.p.well], 0.004, 0] : PR0), PRH = [0.0076, 0.0475, 0.077];
  function drawSigns(S, g) {
    const p = S.p, G = window.GL3, nar = g.w < 640, ir = p.eyes === 'thermal';
    const sc = G.scene(S, 'wells', K => {
      const A = window.A3_7B; K.lab({ w: 1.5, d: 0.8 }); A.mat(K, 0.40, 0.25, { at: [-0.005, 0.030, -0.0055], colour: '#5E6B78' }); K.contact(0.17, { at: [0, 0.004, 0.0012] }); BOTS.forEach(b => K.contact(0.040, { at: [BOT[b], BY + 0.012, 0.0012] })); K.box([0.282, 0.075, 0.004], 'gloss', { at: [0, 0, 0.002], m: { color: '#F7F8F8' }, bevel: 0.0012 });
      const cr = K.screen(0.28, 0.073, { at: [0, 0, 0.0042], px: 1400, lit: false }); cr.paint('c', (x, W, H) => { x.fillStyle = '#FBFBFA'; x.fillRect(0, 0, W, H); x.fillStyle = '#0E1116'; WELLS.forEach(k => { const u = W * (0.5 + WX[k] / 0.28); x.fillRect(u - 138, H * 0.12, 138, H * 0.76); }); });
      const W = {}; WELLS.forEach(k => { const at = [WX[k], WY, 0.0044], v = K.vessel([[0, 0.0012], [WR * 0.94, 0.0012], [WR, 0.003], [WR, 0.015]], { at, t: 0.0013 }), fz = A.fizz(K, 90, { at, r: WR * 0.86, size: 0.0011, speed: 0.018, z0: 0.002 }), fm = A.foam(K, 260, { at, size: 0.0013 }), sol = K.cyl(WR * 0.96, 1, 'liquid', { at: [at[0], at[1], at[2] + 0.0016], bevel: 0, order: 4, m: { color: '#FFFFFF', opacity: 0 } }), fl = A.flakes(K, 260, { at, r: WR * 0.93, z0: 0.002, size: 0.0009, colour: k === 'cuso' ? '#7FD0C4' : '#FFFFFF' }); W[k] = { v, fz, fm, sol, fl };
        A.card(K, 0.057, 0.025, k === 'cuso' ? ['copper', 'chloride'] : k === 'soda' ? ['baking', 'soda'] : k === 'cacl' ? ['calcium', 'chloride'] : ['sodium', 'hydroxide'], { at: [WX[k], -0.052, 0] }); });
      const look = { acid: { name: 'dilute|acid', sub: 'hydrochloric', haz: 'harm' }, carb: { name: 'sodium|carbonate', sub: 'solution', haz: 'harm' }, water: { name: 'water' } }; BOTS.forEach(b => A.bottle(K, Object.assign({ at: [BOT[b], BY + 0.012, 0], h: 0.094, r: 0.025, liquid: '#DDEFF8', alpha: 0.35 }, look[b])).open());
      const d = A.dropper(K, { bulb: '#C23B2E' }), pr = K.group(), hand = K.probe([0, 0, 0.008], [0.10, 0.62, 0.9], 0.085, { in: pr }), m = K.meter('PROBE', { at: [-0.120, 0.070, 0], rot: [0, 0, 0.18], w: 0.078, h: 0.052 }); void hand; const cab = K.tube([[0, 0, 0], [0.1, 0, 0]], 0.0015, 'rubber', {}); cab.visible = false; A.goggles(K, { at: [-0.10, 0.235, 0], rot: [0, 0, 0.2] }); A.dome(K, { r: 0.034, at: [0.060, 0.215, 0] });
      const ringM = K.contact(WR * 1.5, { at: [0, 0, 0.0046] }); ringM.visible = false;
      return s => {
        const P = s.p, D = s.drop; d.position.set(D.x, D.y, D.z); d.fill(D.load ? 0.072 : 0.002, '#CFE7F5', 0.6);
        WELLS.forEach(k => { const w = W[k], q = s.wells[k], full = q && q.t > 0 ? 1 : 0, h = 0.0012 + 0.0026 * (1 + Math.min(1, full * (q ? q.t : 0) * 2.5)), R = full ? wellRun(q.b, k, q.k) : null, r = R ? R.at(q.t) : null, col = k === 'cuso' ? A.mix('#2F86E0', '#8FC8EE', full * 0.35) : LIQC[k]; w.v.fill(h, col, k === 'cuso' ? 0.62 : 0.34); w.fz.step(s.ta, r ? r.bub : 0, h); w.fm.set(h, r ? 0.0022 * r.bub * smooth(0.3, 1.5, q.t) : 0, () => WR * 0.95, s.ta); const cl = r ? r.cloud : 0; w.sol.visible = cl > 0.02; w.sol.scale.z = Math.max(1e-4, h - 0.001); w.sol.material.opacity = 0.94 * Math.min(1, cl * 1.3); w.sol.material.color.set(R && R.solid === 'bluegreen' ? '#86D3C6' : '#FAFBFB'); w.fl.step(s.ta, cl, h, r ? smooth(6, 26, q.t) * 0.7 : 0);
          w.v.liquid.userData.temp = r ? r.T : 21; w.sol.userData.temp = r ? r.T : 21; w.fl.userData.temp = r ? r.T : 21; });
        const pin = P.probe === 'in' && !s.pz, pq = prAt(s); pr.position.set(pq[0], pq[1], pq[2]); const q = s.wells[P.well]; m.show(pin ? (q ? wellRun(q.b, P.well, q.k).at(q.t).T : 21).toFixed(1) : '– –', '°C', '#FFB27A', pin ? WN[P.well] + ' well' : 'not in a well');
      };
    }, { focus: [0, 0, 0.04], radius: 0.36, frame: [[-0.158, -0.064, 0.0], [0.214, 0.06, 0.158]], frameN: [[-0.145, -0.122, 0.0], [0.122, 0.09, 0.250]], view: { theta: -Math.PI / 2, phi: 0.46 } });
    G.draw(g, S, sc, { bg: BG, ir: ir ? { lo: 20, hi: 24, room: 21 } : null }); if (!sc) return; const L0 = lensAt(g); if (nar) { L0.r *= 0.86; L0.x = g.w - L0.r - 12; L0.y = 64 + L0.r; } else { L0.r *= 0.74; L0.x = g.w - L0.r - 18; L0.y = 74 + L0.r; } if (ir) { L0.r *= 0.82; L0.x = g.w - L0.r - (nar ? 12 : 22); L0.y += nar ? 34 : 14; } const q = G.at(S, [WX[p.well], 0, 0.009]), w = S.wells[p.well], E = MEET[p.bot + p.well], shown = w && w.b === p.bot;
    if (!(nar && S.held === 'drop')) window.A3_7B.inset(g, S, G.scene(S, 'meet' + p.bot + p.well, lensMeet, LOPT), Object.assign({ cam: lcam(S, 'm'), from: [q.x, q.y], spot: 9, bg: LBG, title: !shown || w.t >= 5 && (S.log[p.bot + p.well] || 'look') === 'look' ? 'in the ' + WN[p.well] + ' well' : w.t < 5 ? 'they meet…' : E ? (nar ? 'they join up' : E.say) : 'they mix, and nothing joins', sub: nar ? '× 60 million · slowed' : 'magnified ' + ZOOM }, L0));
    if (!nar) atomKey(g, L0, E ? E.key.concat(E.key.some(k => k[0] === 'H') ? [] : [['H', 'hydrogen']]) : [...new Set(['H', 'O'].concat(...[...IDLE[p.bot], ...INW[p.well]].map(k => !k ? [] : window.A3_7B.MOL[k] ? window.A3_7B.MOL[k].map(a => a[0]) : [k])))].map(k => [k, window.A3_7B.EL[k].n]));
    G.handle(g, S, [S.drop.x, S.drop.y, S.drop.z + 0.100], 'drop', { r: nar ? 12 : 14 }); { const a = prAt(S); G.handle(g, S, [a[0] + PRH[0], a[1] + PRH[1], a[2] + PRH[2]], 'probe', { r: nar ? 10 : 12 }); }
    if (S.held === 'drop' || S.drop.load) { const d = S.drop; tagAt(S, g, [d.x + 0.034, d.y, d.z + 0.082], d.load ? { acid: 'acid', carb: 'carbonate', water: 'water' }[d.load] : 'empty', nar ? 10 : 12, -8); }
    WELLS.filter(k => S.wells[k] && S.wells[k].t > 5).forEach(k => { const R = wellRun(S.wells[k].b, k, S.wells[k].k), r = R.at(S.wells[k].t), hid = HIDE.includes(R.sign) && (S.log[S.wells[k].b + k] || 'look') === 'look'; tagAt(S, g, [WX[k], -0.0535, 0.0], ir ? T1(r.T) : hid ? (nar ? 'same look' : 'looks the same') : SIGNW[R.sign], nar ? 9.5 : 12, 3, G.at(S, [WX[k] + 0.029, -0.052, 0.01]).x - G.at(S, [WX[k] - 0.029, -0.052, 0.01]).x); });
    const R = w && wellRun(w.b, p.well, w.k), r = R && R.at(w.t), n = Object.keys(S.log).length, up = r ? r.T - 21 : 0;
    kit().header(g, S.dry3 > 0 ? 'The dropper is empty. Hold it still at a bottle until it fills' : !w ? !S.leg ? 'Four wells, all at 21.0 °C. Rest the dropper at a bottle, then carry it to a well' : 'Four wells, all at 21.0 °C' : w.t < 5 ? 'Adding ' + BN[w.b] + ' to ' + WN[p.well] + '…' : R.sign === 'bubbles' ? 'It fizzes: a gas, carbon dioxide, is leaving the well' : R.sign === 'solid' ? 'It has gone cloudy: a new solid has formed' : HIDE.includes(R.sign) && (S.log[w.b + p.well] || 'look') === 'look' ? 'It looks just as it did before. What do your instruments say?' : R.sign === 'warm' ? 'Nothing to see, yet the well has warmed by ' + f1(Math.max(up, 0)) + ' °C' : 'No change we can find: not by eye, and not with ' + (ir ? 'the thermal camera' : 'the probe'),
      '5 mL into 5 mL · ' + n + ' of 12 mixtures tried · carry the dropper from a bottle to a well · ' + (ir ? 'thermal camera, 20 to 24 °C' : 'your own eyes'));
  }

  /* ============================================================
     4 · LOOK-ALIKES — twins that only some tests can split
     ============================================================ */
  /* a slow move from 0 to 1 and back, in the lab's own time */
  function glide(S, id, want, rate) { const q = S._gk = S._gk || {}, v = q[id] || (q[id] = { k: 0, t: S.ta }), dt = Math.max(0, S.ta - v.t), d = want - v.k; v.t = S.ta; v.k += Math.sign(d) * Math.min(Math.abs(d), dt * (rate || 1.5)); return smooth(0, 1, v.k); }
  const GX = 0.070, GX1 = 0.106, PAIRW = { bubbles: { L: ['fizzy water,', 'just poured'], R: ['vinegar +', 'baking soda'] }, colour: { L: ['blue indicator', '+ vinegar drops'], R: ['blue dye', '+ yellow dye'] }, vanish: { L: ['1.0 g salt', 'in water'], R: ['1.0 g antacid powder', 'in dilute acid'] } };
  const TOOLX = { lime: -0.084, thermo: -0.028, paper: 0.028, dry: 0.084 }, TOOLN = { lime: 'limewater', thermo: 'thermometers', paper: 'paper strips', dry: 'dry them out' }, TOOLS = Object.keys(TOOLX), TY = -0.112;
  /* the spill is replayed only once the solid has been named from tests */
  /* a replay that ended in the wrong dish: offer the other spills again */
  const again7 = S => { const t = S.p.setup === 'unknown' ? storyOf(S) : 'none'; return t !== 'none' && stT(S) >= 14 && !M.fits(S.p.cs, t).ok; };
  const storyOf = S => S.p.story !== 'none' && named(S).ok ? S.p.story : 'none';
  const PRUN = p => M.pair.run(p.pair, { drops: p.pair === 'colour' ? p.drops : 5 });
  const NEWSIDE = { bubbles: 'right', colour: 'left', vanish: 'right' };
  const sideAt = (S, k) => PRUN(S.p)[k].at(S.ts);
  function lensPair(K, S0, side) {
    const A = window.A3_7B, pr = S0.p.pair, at = A.atoms(K, { H: 420, O: 320, C: 60, Na: 40, Cl: 40, Mg: 20, Db: 60, Dy: 60, Dg: 60 }), W = crowd(8, 8, 2, 0.98, 0.45), n = 6, P = i => [-1.9 + 1.9 * (i % 3) + (hsh(i, 61) - 0.5) * 0.5, -0.7, -1.5 + 2.6 * Math.floor(i / 3) + (hsh(i, 62) - 0.5) * 0.7];
    const bead = (el, x, y, z, t, i) => { for (let j = 0; j < 6; j++) { const a = j / 6 * TAU + 0.2 * Math.sin(t + i); at.atom(el, x + 0.42 * Math.cos(a), y + 0.1 * Math.sin(2 * a), z + 0.42 * Math.sin(a)); } [[0.86, 0], [-0.86, 0]].forEach(q => at.atom(el, x + q[0] * Math.cos(0.2 * Math.sin(t + i)), y, z + q[0] * Math.sin(0.2 * Math.sin(t + i)))); };
    return s => {
      const e = clamp(PRUN(s.p)[side].at(s.ts).ext * (1 - s.p.rew / 100), 0, 1), t = s.ta, used = []; at.begin(); const mark = (x, z) => used.push([x, z]);
      if (pr === 'bubbles' && side === 'L') for (let i = 0; i < 7; i++) { const c = P(i % 6), d = wob(i, t, 0.22, 1.6), k = smooth(i / 9, i / 9 + 0.35, e), b = [(hsh(i, 63) - 0.5) * 3.4, -0.4, 1.9 + (hsh(i, 64) - 0.5) * 1.2], X = [0, 1, 2].map(j => c[j] + (i === 6 ? 0.9 : 0) * (j !== 1) + ((b[j]) - c[j] - (i === 6 ? 0.9 : 0) * (j !== 1)) * k + d[j]); at.mol('CO2', X[0], X[1], X[2], spin(i, t, 0.9)); mark(X[0], X[2]); if (k > 0.5) [[0.7, 0], [-0.7, 0], [0, 0.6], [0, -0.6]].forEach(q => mark(X[0] + q[0], X[2] + q[1])); }
      if (pr === 'bubbles' && side === 'R') for (let i = 0; i < n; i++) { const c = P(i), d = wob(i, t, 0.18, 1.6), u = clamp(e * (n + 0.2) - i, 0, 1), sep = 1.0 * (1 - smooth(0, 0.6, u)); mark(c[0], c[2]); if (u < 0.75) { at.mol('HCO3', c[0] - 0.35 - 0.2 * sep + d[0], c[1], c[2] + d[2], [1.57, 0, 0.2 * i]); at.mol('HAc', c[0] + 0.5 + sep * 0.6 + d[1], c[1] + 0.5, c[2] + 0.45 * sep + d[0], [0, 0.4 * i, 0], 0.8); mark(c[0] + 0.9, c[2] + 0.4); } else { const h = smooth(0.75, 1, u); at.mol('CO2', c[0] - 0.4 + d[0], c[1] - 0.2, c[2] + 0.35 + 1.5 * h * ((t * 0.25 + hsh(i, 65)) % 1), spin(i, t, 1)); at.mol('H2O', c[0] + 0.25 + d[1], c[1], c[2] - 0.4 + d[2], spin(i + 7, t, 1)); at.mol('Ac', c[0] + 0.7 + 0.3 * h + d[1], c[1] + 0.5, c[2] + d[0], [0, 0.4 * i, 0], 0.8); mark(c[0] + 0.9, c[2]); } }
      if (pr === 'colour') for (let i = 0; i < 4; i++) { const c = [-1.45 + 2.9 * (i % 2), -0.6, -1.25 + 2.5 * Math.floor(i / 2)], d = wob(i, t, 0.14, 1.4); [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.5], [0, -0.5]].forEach(q => mark(c[0] + q[0], c[2] + q[1])); if (side === 'L') { const u = clamp(e * 4.2 - i, 0, 1), ch = u > 0.6; bead(ch ? 'Dy' : 'Db', c[0] + d[0], c[1], c[2] + d[2], t, i); const h = 1.6 * (1 - smooth(0, 0.6, u)); at.atom('H', c[0] + 0.62 + h + d[1] * 0.4, c[1] - 0.25, c[2] + 0.42 + h * 0.4); } else bead(i % 3 === 0 ? 'Db' : 'Dy', c[0] + d[0] + (i % 2 ? 1 : -1) * 0.5 * (1 - e), c[1], c[2] + d[2], t, i); }
      if (pr === 'vanish') { const m = 12; for (let i = 0; i < m; i++) { const g0 = [-1.5 + 0.66 * (i % 4), -0.7, -2.0 + 0.66 * Math.floor(i / 4)], u = clamp(e * (m + 0.5) - (m - 1 - i), 0, 1), f = [-2.4 + 5.0 * hsh(i, 66), -0.8, -1.2 + 3.6 * hsh(i, 67)], k = smooth(0, 1, u), d = wob(i, t, 0.05 + 0.17 * k, 2), X = g0.map((v, j) => v + (f[j] - v) * k + d[j]); mark(X[0], X[2]);
        if (side === 'L') at.atom((i + Math.floor(i / 4)) % 2 ? 'Cl' : 'Na', X[0], X[1], X[2]); else if (i % 3 === 0) at.atom('Mg', X[0], X[1], X[2]); else { const j2 = u > 0.55; if (j2) at.mol('H2O', X[0], X[1], X[2], spin(i, t, 1)); else { at.mol('OH', X[0], X[1], X[2], [0, 1.2, 0]); const h = 1.5 * (1 - smooth(0, 0.55, u)); at.atom('H', X[0] + 0.4 + h, X[1] - 0.1, X[2] + 0.35 + h); } } } }
      W.forEach((c, i) => { if (used.some(v => Math.hypot(v[0] - c[0], v[1] - c[2]) < 0.60)) return; const d = wob(i + 100, t, 0.2, 2.2); at.mol('H2O', c[0] + d[0], c[1] + d[1] + 1.2, c[2] + d[2], spin(i, t, 1), 0.72); }); at.end();
    };
  }
  function drawConfusing(S, g) {
    const p = S.p, G = window.GL3, nar = g.w < 640, PR = PRUN(p);
    const sc = G.scene(S, 'pair' + p.pair, K => {
      const A = window.A3_7B, T = K.T; K.lab({ w: 1.5, d: 0.8 }); const side = {};
      A.mat(K, 0.46, 0.30, { at: [0, -0.015, -0.0055], colour: '#5E6B78' }); [-1, 1].forEach(q => K.contact(0.055, { at: [GX * q, 0, 0.0012] })); K.contact(0.14, { at: [0, TY, 0.0012] }); A.tray(K, 0.25, 0.052, { at: [0, TY, 0], h: 0.008, colour: '#D9DEE2' });
      // the clear middle, where every result is shown: a black card and a white one, behind three tubes, two strips, two dishes or two meters
      const back = K.group({ at: [0, 0.040, 0] }), bcard = K.box([0.128, 0.002, 0.118], 'matt', { in: back, at: [0, 0, 0.061], bevel: 0, m: { color: '#0E1218' } }), wcard = K.box([0.128, 0.0024, 0.118], 'matt', { in: back, at: [0, 0, 0.061], bevel: 0, m: { color: '#FFFFFF' } }); K.box([0.132, 0.026, 0.005], 'wood', { in: back, at: [0, 0, 0.0025], bevel: 0.001 });
      const fresh = K.group(); K.testTube(0.0095, 0.088, { in: fresh, at: [0, 0.0, 0.012] }).fill(0.047, '#DDEFF8', 0.35); K.box([0.112, 0.034, 0.018], 'wood', { in: fresh, at: [0, 0.0, 0.009], bevel: 0.002 });
      [['L', -1], ['R', 1]].forEach(([k, q]) => { const mv = K.group(), at = [GX * q, 0, 0], v = K.beaker(0.034, 0.092, { in: mv, at }), fz = A.fizz(K, 150, { in: mv, at, r: 0.030, size: 0.0011, speed: 0.045 }), fm = A.foam(K, k === 'R' ? 900 : 40, { in: mv, at, size: k === 'R' ? 0.0014 : 0.0009 }), hp = A.powder(K, 0.017, 0.006, '#FBFBFA', { in: mv, at: [at[0], 0, 0.0022] });
        A.card(K, 0.062, 0.026, PAIRW[p.pair][k], { in: mv, at: [GX * q, -0.060, 0] }); const a1 = GX1 * q;
        // what each tool brings: the pipe, the probe and the strip go into the glass; the result stands in the middle
        const lime = K.group(), tx = q * 0.036, tube = K.testTube(0.0095, 0.088, { in: lime, at: [tx, 0.0, 0.012] }); K.cyl(0.0365, 0.004, 'plastic', { in: lime, at: [a1, 0, 0.092], m: { color: '#5B6068' } }); A.pipe(K, [[a1 - q * 0.012, 0, 0.086], [a1 - q * 0.012, 0, 0.118], [a1 - q * 0.030, 0.0, 0.130], [tx + q * 0.012, 0.0, 0.128], [tx, 0.0, 0.110], [tx, 0.0, 0.026]], 0.0022, { in: lime }); const lf = A.flakes(K, 200, { in: lime, at: [tx, 0.0, 0.012], r: 0.0085, z0: 0.006, size: 0.0008 }), milk = K.cyl(0.0088, 0.0420, 'matt', { in: lime, at: [tx, 0.0, 0.0165], order: 4, m: { color: '#F4F6F4', transparent: true, opacity: 0 } }), lb = A.fizz(K, 14, { in: lime, at: [tx, 0.0, 0.012], r: 0.002, size: 0.0016, speed: 0.07, z0: 0.014 });
        const th = K.group(), e = K.probe([a1 + q * 0.006, -0.004, 0.022], [-q * 0.20, 0.06, 1], 0.125, { in: th }), mt = K.meter(k === 'L' ? 'LEFT GLASS' : 'RIGHT GLASS', { in: th, at: [q * 0.0345, -0.020, 0], w: 0.064, h: 0.050 }); K.cable([e, [e[0] - q * 0.012, 0.004, e[2] + 0.012], [q * 0.058, 0.020, 0.110], [q * 0.040, 0.012, 0.030]], '#2A2F38', { in: th });
        const pp = K.group(); K.rod([-0.024, 0, 0.0945], [0.024, 0, 0.0945], 0.0016, 'wood', { in: pp }); const strip = K.screen(0.022, 0.086, { in: pp, at: [0, -0.0014, 0.053], rot: [Math.PI / 2, 0, 0], px: 160, lit: false, side: T.DoubleSide });
        const dr = K.group({ at: [q * 0.036, -0.022, 0] }); K.box([0.068, 0.074, 0.014], 'plastic', { in: dr, at: [0, 0, 0.007], m: { color: '#3B4654' }, bevel: 0.004 }); K.lathe([[0, 0.0145], [0.024, 0.0145], [0.031, 0.0185], [0.0322, 0.0185], [0.025, 0.0142], [0, 0.0142]].reverse(), 'glass', { in: dr, order: 3, m: { opacity: 0.22, side: T.DoubleSide } }); const pool = K.cyl(0.021, 0.0022, 'liquid', { in: dr, at: [0, 0, 0.0148], m: { color: '#CFE8F6', opacity: 0.5 } }), cr = A.crystals(K, k === 'R' ? 210 : 60, k === 'R' ? 0.021 : 0.014, p.pair === 'vanish' && k === 'L' ? 0.0026 : 0.0028, p.pair === 'colour' ? '#3FA860' : '#FFFFFF', { in: dr, at: [0, 0, 0.0148], kind: p.pair === 'vanish' && k === 'L' ? 'cube' : 'slant', h: 0.003 }), mist = K.puffs(10, { in: dr, at: [0, 0, 0.03], spread: 0.014, rise: 0.06, size: 0.022, alpha: 0.25 });
        side[k] = { mv, q, v, fz, fm, hp, lime, tube, lf, milk, lb, th, mt, pp, strip, dr, pool, cr, mist }; });
      // the four tools, resting on their tray
      const rest = {}; TOOLS.forEach(k => { rest[k] = K.group({ at: [TOOLX[k], TY, 0.004] }); }); { const v = K.testTube(0.006, 0.042, { in: rest.lime, at: [-0.012, 0.006, 0.006], rot: [0, 1.42, 0] }); v.fill(0.02, '#DDEFF8', 0.4); K.testTube(0.006, 0.042, { in: rest.lime, at: [-0.012, -0.010, 0.006], rot: [0, 1.42, 0] }).fill(0.02, '#DDEFF8', 0.4); K.probe([-0.018, 0.004, 0.004], [1, 0.05, 0.06], 0.044, { in: rest.thermo }); K.probe([-0.018, -0.010, 0.004], [1, 0.05, 0.06], 0.044, { in: rest.thermo }); [0.006, -0.010].forEach(y => K.box([0.040, 0.010, 0.0006], 'paper', { in: rest.paper, at: [0, y, 0.002], bevel: 0, m: { color: '#FFFFFF' } })); A.dish(K, 0.013, { in: rest.dry, at: [-0.011, 0, 0] }); A.dish(K, 0.013, { in: rest.dry, at: [0.014, 0, 0] }); }
      A.goggles(K, { at: [-0.13, 0.26, 0], rot: [0, 0, 0.25] }); const dome4 = A.dome(K, { r: 0.032, at: [0, 0.10, 0] }); let split1 = -1;
      return s => {
        const P = s.p, tt = P.tool === 'none' ? 0 : s.tt, gr = P.drops / 5;
        TOOLS.forEach(k => { rest[k].visible = P.tool !== k; }); dome4.visible = P.tool === 'none'; const gk = s._g4 || 0, mid = gk > 0.6; back.visible = mid && (P.tool === 'lime' || P.tool === 'paper'); bcard.visible = P.tool === 'lime'; wcard.visible = P.tool === 'paper'; fresh.visible = P.tool === 'lime' && mid; void split1;
        ['L', 'R'].forEach(k => { const w = side[k], r = sideAt(s, k), pr = P.pair, amt = P.drops / 5; w.mv.position.x = w.q * (GX1 - GX) * gk; let col = '#BFE0F2', al = 0.44; if (pr === 'bubbles' && k === 'R') { col = '#F1EEDF'; al = 0.5; } if (pr === 'colour') { const u = clamp(k === 'L' ? r.ext / 0.6 : r.ext * Math.min(1.3, 0.3 + 0.7 * amt), 0, 1.3); col = u <= 1 ? A.mix('#2A62D8', '#2FA35A', u) : A.mix('#2FA35A', '#9BBF3A', (u - 1) / 0.3); al = 0.62; } w.v.fill(0.058, col, al);
          w.fz.step(s.ta, pr === 'bubbles' ? r.bub : pr === 'vanish' ? 0 : 0, 0.058); w.fm.set(0.058, pr === 'bubbles' ? (k === 'R' ? 0.0085 : 0.0007) * r.bub : 0, w.v.rAt, s.ta); w.hp.visible = pr === 'vanish' && r.ext < 0.97; w.hp.scale.setScalar(Math.max(0.02, Math.cbrt(1 - r.ext)));
          w.lime.visible = P.tool === 'lime' && mid; w.th.visible = P.tool === 'thermo' && mid; w.pp.visible = P.tool === 'paper' && mid; w.dr.visible = P.tool === 'dry' && mid; if (w.pp.visible) { const o1 = smooth(6.6, 8.2, tt); w.pp.position.set(w.q * (GX1 + (0.030 - GX1) * o1), 0.030 * o1, 0.045 * Math.sin(Math.PI * o1) + 0.010 * o1); }
          if (P.tool === 'lime') { const mk = pr === 'bubbles' ? smooth(1.5, 7, tt) : 0; w.tube.fill(0.047, A.mix('#DDEFF8', '#FFFFFF', mk), 0.35 + 0.3 * mk); w.milk.visible = mk > 0.02; w.milk.material.opacity = 0.96 * mk; w.lf.step(s.ta, mk, 0.045, 0); w.lb.step(s.ta, pr === 'bubbles' ? r.bub : 0, 0.045); }
          if (P.tool === 'thermo') w.mt.show(r.probe.toFixed(1), '°C', '#FFB27A');
          if (P.tool === 'paper') { const h = smooth(0, 7, tt), b = pr === 'colour'; w.strip.paint([pr, k, Math.round(h * 40)].join(), (x, W1, H) => { x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, W1, H); const wet = H * (0.42 + 0.0 - 0.40 * h) + H * 0.06; x.fillStyle = 'rgba(120,150,175,.28)'; x.fillRect(0, Math.max(0, wet), W1, H); const band = (c, u) => { const y = H * 0.55 - u * h * H * 0.44; x.fillStyle = c; x.globalAlpha = 0.9 * smooth(0.08, 0.35, h); x.fillRect(4, y - 16, W1 - 8, 32); x.globalAlpha = 1; }; if (b && k === 'L') band('#2FA35A', 0.55); if (b && k === 'R') { band('#2A62D8', 0.88); band('#E9BE1E', 0.38); } }); }
          if (P.tool === 'dry') { const u = smooth(1, 8, tt); w.pool.visible = u < 0.98; w.pool.scale.set(1 - 0.5 * u, 1 - 0.5 * u, Math.max(0.05, 1 - u)); w.cr.grow(Math.max(0.0001, smooth(0.35, 1, u) * (PR[k].dry_g > 0.02 ? 1 : pr === 'colour' ? 0.45 : 0))); w.mist.emit = 0.9 * (1 - u) * smooth(0, 0.1, u + 0.05); w.mist.step(s.ta); } });
        void gr;
      };
    }, { focus: [0, 0, 0.05], radius: 0.36, frame: [[-0.232, -0.126, 0.0], [0.232, 0.03, 0.128]], frameN: [[-0.145, -0.195, 0.0], [0.145, 0.05, 0.262]], view: { theta: -Math.PI / 2, phi: 0.42 } });
    const gk = S._g4 = glide(S, 'pair', p.tool !== 'none' ? 1 : 0, 2.2); if (sc) { sc.o.refit = true; const kk = Math.round(gk * 25) / 25, mix = (A1, B1) => A1.map((v, i) => v.map((u, j) => u + (B1[i][j] - u) * kk)); sc.o.frame = mix([[-0.232, -0.126, 0.0], [0.232, 0.03, 0.128]], [[-0.200, -0.126, 0.0], [0.200, 0.03, 0.136]]); sc.o.frameN = mix([[-0.145, -0.195, 0.0], [0.145, 0.05, 0.262]], [[-0.142, -0.190, 0.0], [0.142, 0.05, 0.215]]); }
    G.draw(g, S, sc, { bg: BG }); if (!sc) return; const back = p.rew > 1, r0 = nar ? Math.min(g.w * 0.18, g.h * 0.19) : Math.min(g.h * 0.235, g.w * 0.135), r = r0 * (1 - (nar ? 0.45 : 0.42) * gk), y = nar ? 64 + r : 74 + r, big4 = gk < 0.4;
    [['L', nar ? r + 12 : r + 20], ['R', g.w - r - (nar ? 12 : 20)]].forEach(([k, x]) => { const q = G.at(S, [(GX + (GX1 - GX) * gk) * (k === 'L' ? -1 : 1), -0.01, 0.034]); window.A3_7B.inset(g, S, G.scene(S, 'lp' + p.pair + k, (K, s) => lensPair(K, s, k), LOPT), { x, y, r, cam: lcam(S, k), from: [q.x, q.y], spot: 7, bg: LBG, title: (k === 'L' ? 'left' : 'right') + (back ? ', ' + f0(p.rew) + ' % rewound' : ' glass'), sub: nar || !big4 ? null : '× 60 million, slowed down' }); if (!nar && big4) atomKey(g, { x, y, r: r * 0.94, ky: y + r + 38, kx: x - r * 0.86, kw: 2 * r * 0.92 }, { bubblesL: [['C', 'carbon'], ['O', 'oxygen'], ['H', 'hydrogen']], bubblesR: [['C', 'carbon'], ['O', 'oxygen'], ['H', 'hydrogen']], colourL: [['Db', 'blue substance'], ['Dy', 'yellow substance']], colourR: [['Db', 'blue dye'], ['Dy', 'yellow dye']], vanishL: [['Na', 'sodium'], ['Cl', 'chlorine']], vanishR: [['Mg', 'magnesium'], ['O', 'oxygen'], ['H', 'hydrogen']] }[p.pair + k]); });
    if (big4) { const px = nar ? g.w / 2 : g.w / 2, py = y + (nar ? r * 0.2 : -r * 0.55), wr = nar ? 21 : 27, c = g.ctx, a = -Math.PI / 2 - p.rew / 100 * TAU * 0.9; c.save(); c.fillStyle = 'rgba(9,13,23,.86)'; c.strokeStyle = 'rgba(190,205,235,.55)'; c.lineWidth = 1.2; c.beginPath(); c.arc(px, py, wr + 6, 0, TAU); c.fill(); c.stroke(); c.strokeStyle = '#7FA8FF'; c.lineWidth = 4; c.beginPath(); c.arc(px, py, wr, a, -Math.PI / 2); c.stroke(); c.strokeStyle = 'rgba(150,170,210,.4)'; c.lineWidth = 1.5; c.beginPath(); c.arc(px, py, wr, 0, TAU); c.stroke(); c.fillStyle = '#E7EDFB'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + (nar ? 10 : 11.5) + 'px "IBM Plex Sans",sans-serif'; c.fillText('rewind', px, py + 0.5); c.restore();
    S._wheel = [px, py]; const hx = px + wr * Math.cos(a), hy = py + wr * Math.sin(a); c.save(); c.strokeStyle = '#FFD36B'; c.fillStyle = 'rgba(255,211,107,.35)'; c.lineWidth = 2.2; c.beginPath(); c.arc(hx, hy, 8, 0, TAU); c.fill(); c.stroke(); c.restore(); g.handle(hx, hy, 9, 'wheel'); }
    TOOLS.forEach(k => { if (p.tool !== k) { const at = S.held === 'tool' + k && S.tz ? S.tz : [TOOLX[k], TY, 0.010]; G.handle(g, S, at, 'tool' + k, { r: nar ? 10 : 12 }); } });
    { const c2 = g.ctx; c2.save(); c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.font = (nar ? '700 11px' : '600 12.5px') + ' "IBM Plex Sans",sans-serif'; TOOLS.forEach((k, i) => { if (p.tool === k) return; const q = G.at(S, [TOOLX[k], TY - 0.030, 0.004]), t = nar ? { lime: 'limewater', thermo: 'heat', paper: 'paper', dry: 'dry it' }[k] : TOOLN[k], w = c2.measureText(t).width + (nar ? 8 : 14); if (!nar) q.y += 4 + 21 * (i % 2); c2.fillStyle = 'rgba(9,13,23,.86)'; c2.beginPath(); c2.roundRect(q.x - w / 2, q.y - 1, w, 16, 4); c2.fill(); c2.fillStyle = '#E7EDFB'; c2.fillText(t, q.x, q.y + 7.5); }); c2.restore(); }
    const split = M.pair.splits(p.pair, p.tool), T = p.tool, seen = S.tt > 8.5, WH = { bubbles: 'Two glasses, both fizzing', colour: 'Two glasses, both turned from blue to green', vanish: 'Two glasses: in both, a white powder has vanished' };
    const L1 = PR.L, R1 = PR.R, res = T === 'none' ? WH[p.pair] : !seen ? { lime: 'Any gas now bubbles through limewater. Watch both tubes', thermo: 'A thermometer in each glass', paper: 'A paper strip soaks each liquid up', dry: 'A little of each liquid is being dried out' }[T] : T === 'lime' ? (p.pair === 'bubbles' ? 'Both tubes turned milky: the same gas, carbon dioxide' : 'Both tubes stayed clear: no gas from either glass') : T === 'thermo' ? 'Both began at 21.0 °C. Left has changed by ' + sg(L1.change(S.ts)) + ' °C, right by ' + sg(R1.change(S.ts)) + ' °C' : T === 'paper' ? (p.pair === 'colour' ? 'Left: one green band. Right: a blue band and a yellow band' : 'No coloured band on either strip') : p.pair === 'bubbles' ? 'Left: nothing is left. Right: a white solid' : p.pair === 'colour' ? 'A green stain in both dishes' : 'Left: ' + f1(L1.dry_g) + ' g of cubes. Right: ' + f1(R1.dry_g) + ' g of thin crystals, not cubes';
    kit().header(g, res, T === 'none' ? 'pick a tool from the tray and pull it to the glasses · it tests both at once' : seen ? (split ? 'this test tells them apart' : M.pair.differs(p.pair, T) ? 'they differ, but that is only a clue: dissolving can warm or cool too' : 'this test cannot tell them apart') + ' · tests used: ' + Object.keys(S.done4 || {}).length : 'the same test, at the same time, on both glasses');
  }
  const sg = v => (Math.abs(v) < 0.05 ? '0.0' : (v > 0 ? '+' : '−') + Math.abs(v).toFixed(1));

  /* ============================================================
     5 · BEFORE AND AFTER — iron and sulfur, a glow that travels by itself, and a magnet
     ============================================================ */
  const BNX = u => -0.128 + 0.093 * u;
  const MB = 5, MA = 15, T5 = { x: -0.050, z: 0.196, a: 0.14, L: 0.150, P: 0.086, r: 0.0100 }, on5 = u => [T5.x + Math.cos(T5.a) * u, 0.02, T5.z + Math.sin(T5.a) * u], DX = m => -0.105 + m / 100, DY = -0.088;
  /* the share of all the atoms that found no partner: + iron over, − sulfur over */
  const spare5 = Sg => { const n = Sg / 32.06, f = 7 / 55.845; return (f - n) / (f + n); };
  function lensFront(K) {
    const A = window.A3_7B, at = A.atoms(K, { Fe: 420, S: 420 }), glow = K.lamp('#FF7A2A', 0, { at: [0.6, -2, 0] }), nz = 9, nx = 13, a = 0.62;
    return s => { const f = s.g5, t = s.ta, off = f.front * 60, i0 = Math.floor(off / a), fr = off - i0 * a, run = f.lit && f.front < 0.999 && f.front > 0.005; at.begin(); glow.intensity = run ? 14 : 0;
      for (let i = -7; i < nx - 4; i++) for (let k = 0; k < nz; k++) for (let j = 0; j < 2; j++) { const I = i + i0, x = i * a - fr + 0.3, z = (k - (nz - 1) / 2) * a, y = (j - 0.5) * a, behind = f.done || f.front >= 0.999 || (f.front > 0.004 && x < 0.25 * Math.sin(k * 1.7 + I)), near = run ? Math.exp(-Math.pow((x - 0.1) / 0.9, 2)) : 0, w = wob(I * 31 + k * 7 + j, t, 0.03 + 0.17 * near, 9), g1 = Math.floor((I + 40 + (Math.floor(k / 4) % 2) * 3) / 5) + Math.floor(k / 4), sp = f.done || f.front >= 0.999 ? spare5(s.p.Sg) : 0, over = Math.abs(sp) > 0.03 && x > 2.9 - 6.0 * Math.abs(sp) + 0.35 * Math.sin(k * 2.1), fe = over ? sp > 0 : behind ? (I + k + j) & 1 : g1 & 1; at.atom(fe ? 'Fe' : 'S', x + w[0], y + w[1], z + w[2] + (behind ? 0 : 0.0), 1); } at.end(); };
  }
  function drawProperties(S, g) {
    const p = S.p, G = window.GL3, s5 = S.g5, nar = g.w < 640;
    const sc = G.scene(S, 'fes' + p.Sg, K => {
      const A = window.A3_7B, T = K.T; K.lab({ w: 1.5, d: 0.8, top: 'slate', room: 0.22 }); A.mat(K, 0.24, 0.10, { at: [-0.055, 0.03, 0] });
      const st5 = K.stand(0.30, { at: [0.105, 0.03, 0] }); void st5; const c = on5(T5.L * 0.86); K.rod([0.105, 0.11, c[2]], [c[0], 0.045, c[2]], 0.0036, 'chrome'); K.box([0.020, 0.024, 0.020], 'castIron', { at: [0.105, 0.11, c[2]], bevel: 0.003 }); const ax = [Math.cos(T5.a), 0, Math.sin(T5.a)], cl = K.mesh(new T.TorusGeometry(T5.r + 0.0032, 0.0024, 10, 36), 'castIron', { at: c, dir: ax }); void cl;
      const P = [[0, 0]]; for (let i = 1; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI / 2; P.push([T5.r * Math.cos(a), T5.r + T5.r * Math.sin(a)]); } P.push([T5.r, T5.L], [T5.r * 1.12, T5.L + 0.001]); K.lathe(P, 'glass', { at: [T5.x, 0.02, T5.z], dir: ax, order: 5, m: { opacity: 0.12, userData: { rim: 0.8 } } }); { const w = on5(T5.L - 0.012); const wl = K.blob(T5.r * 0.95, (x, y, z) => 1 + 0.10 * Math.sin(9 * x + 5 * z) + 0.08 * Math.cos(11 * y), 'matt', { at: w, m: { color: '#EDEDE6' } }); wl.scale.set(1.1, 1, 1); }
      // the powder: a bed of slices, each with its own colour and glow
      const n = 34, sl = [], bed = K.group({ at: [T5.x, 0.02, T5.z] }); bed.rotation.y = -T5.a; const shp = []; for (let i = 0; i <= 20; i++) { const a = Math.PI * (1.03 + 0.94 * i / 20); shp.push(new T.Vector2(T5.r * 0.95 * Math.cos(a), T5.r * 0.95 * Math.sin(a))); } shp.push(new T.Vector2(T5.r * 0.62, 0.0022), new T.Vector2(0, 0.0030), new T.Vector2(-T5.r * 0.62, 0.0022)); const geo = new T.ExtrudeGeometry(new T.Shape(shp), { depth: T5.P / n * 1.03, bevelEnabled: false }); geo.rotateX(Math.PI / 2).rotateZ(Math.PI / 2);
      for (let i = 0; i < n; i++) sl.push(K.mesh(geo, 'matt', { in: bed, at: [T5.r * 0.5 + i * T5.P / n, 0, 0], m: { color: '#8E8648', bumpMap: K.tex.grainBump(), bumpScale: 1.2, emissive: '#FF5A12', emissiveIntensity: 0 } }));
      const lamp = K.lamp('#FF6A20', 0, { at: on5(0.03) }), gl = K.glow('#FF7A2A', 0.075, { at: on5(0.03), alpha: 0 }), bn = K.burner({ at: [-0.04, 0.02, 0.006] }); const halo = [K.glow('#5F8DFF', 0.075, { in: bn, at: [0, 0, 0.158], alpha: 0.42 }), K.glow('#9FD4FF', 0.034, { in: bn, at: [0, 0, 0.138], alpha: 0.65 })];
      const wg = (x, lab) => { K.lathe([[0, 0.001], [0.012, 0.0014], [0.022, 0.004], [0.028, 0.0085], [0.0292, 0.0085], [0.023, 0.003], [0.012, 0], [0, 0]].reverse(), 'glass', { at: [x, DY, 0], order: 3, m: { opacity: 0.25, side: T.DoubleSide } }); A.card(K, 0.050, 0.015, [lab], { at: [x, DY - 0.044, 0] }); }; wg(DX(MB), 'BEFORE'); wg(DX(MA), 'AFTER'); const later = A.card(K, 0.040, 0.018, ['from the', 'tube, later'], { at: [DX(MA), DY - 0.004, 0.003] }); K.lamp('#FFF0DA', 0.045, { at: [DX(10), DY - 0.050, 0.120] });
      const yB = A.powder(K, 0.018, 0.0045, '#D9C54A', { at: [DX(MB), DY, 0.0012] }), yA = A.powder(K, 0.018, 0.0045, '#D9C54A', { at: [DX(MA), DY, 0.0012] }), lump = K.group({ at: [DX(MA), DY, 0.002] }); [[0, 0, 0.0085], [0.010, 0.004, 0.0055], [-0.009, 0.003, 0.006], [0.002, -0.010, 0.005]].forEach((q, i) => K.blob(q[2], (x, y, z) => 1 + 0.16 * Math.sin(7 * x + 3 * i) * Math.cos(6 * y + i) + 0.10 * Math.sin(13 * z), 'stone', { in: lump, at: [q[0], q[1], q[2] * 0.75], seg: 28, m: { map: null, color: '#26262A', roughness: 0.72, metalness: 0.25 } }));
      const NG = 460, gB = K.swarm(NG, new T.IcosahedronGeometry(0.00105, 0), 'iron', { m: { color: '#C4CBD4', roughness: 0.42 } }), gA = K.swarm(NG, new T.IcosahedronGeometry(0.00105, 0), 'iron', { m: { color: '#C4CBD4', roughness: 0.42 } }), mg = A.magnet(K, { len: 0.06 }); mg.rotation.y = Math.PI / 2; mg.children[0].position.set(-0.015, 0, 0);
      const cyl = K.cylinderGrad(0.0115, 0.15, { at: [0.115, -0.075, 0] }), lp2 = K.blob(0.0075, (x, y, z) => 1 + 0.14 * Math.sin(8 * x + z), 'stone', { at: [0.115, -0.075, 0.021], m: { map: null, color: '#26262A' }, seg: 28 });
      const side5 = []; const sb = K.box([0.13, 0.03, 0.06], 'plastic', { at: [-0.105, 0.225, 0.03], m: { color: '#2F3944' }, bevel: 0.003 }); const bd = A.card(K, 0.115, 0.044, ['TEACHER DEMONSTRATION', 'in a fume cupboard'], { at: [-0.105, 0.215, 0.060] }); side5.push(sb, bd, A.goggles(K, { at: [-0.255, 0.15, 0], rot: [0, 0, 0.3] }), A.dome(K, { r: 0.030, at: [0.030, 0.16, 0] }), cyl.group || cyl); const rail5 = K.group(); side5.push(rail5, mg); [-0.118, 0.108].forEach(x => { K.cyl(0.0032, 0.094, 'chrome', { in: rail5, at: [x, DY + 0.012, 0] }); K.cyl(0.014, 0.005, 'castIron', { in: rail5, at: [x, DY + 0.012, 0] }); }); K.rod([-0.121, DY + 0.012, 0.092], [0.111, DY + 0.012, 0.092], 0.0026, 'chrome', { in: rail5 }); K.box([0.012, 0.020, 0.012], 'castIron', { in: mg, at: [-0.037, 0.008, 0], bevel: 0.002 });
      const gx = (which, i) => { const r = 0.0165 * Math.sqrt(hsh(i, 71)), a = TAU * hsh(i, 72); return [DX(which) + r * Math.cos(a), DY + r * Math.sin(a), 0.0052 - 0.0036 * r / 0.0165]; };
      return s => {
        const P1 = s.p, f = s.g5, fr = f.front, run = f.lit && fr < 0.999; side5.forEach(m => { if (m) m.visible = !(s._kt > 0.35); }); bn.position.x = BNX(P1.burn); bn.flame(f.done ? 0 : 0.62, 1, s.ta); halo.forEach(h => { h.visible = !f.done; });
        sl.forEach((m, i) => { const u = (i + 0.5) / n, d = (u - fr) * T5.P, hot = f.lit || f.done ? (run ? Math.exp(-Math.pow(d / 0.0075, 2)) + (d < 0 ? 0.55 * Math.exp(d / 0.018) : 0) : 0) : 0, pre = !f.lit && !f.done ? clamp((f.T - 120) / 260, 0, 1) * Math.exp(-Math.pow((u - 0.10) / 0.10, 2)) : 0, k = f.done || d < 0 && f.lit ? 1 : 0; m.material.color.set(A.mix(P1.Sg < 2.5 ? '#80794E' : '#968C44', '#1E1D20', Math.max(k, pre * 0.6))); m.material.emissiveIntensity = 2.6 * hot + 0.35 * pre; m.material.emissive.set(hot > 0.75 ? '#FF9A3A' : '#FF4A10'); });
        const q = on5(T5.r * 0.5 + fr * T5.P); lamp.position.set(q[0], q[1] - 0.01, q[2] + 0.008); lamp.intensity = run ? 0.09 * (1 + 0.06 * Math.sin(s.ta * 13)) : 0; gl.position.copy(lamp.position); gl.material.opacity = run ? 0.75 : 0;
        const aft = f.done ? M.glow.after(f) : M.glow.before(P1.Sg), x = s.mx || [DX(P1.mag), DY, 0.052]; mg.position.set(x[0], x[1], x[2] - 0.000); lump.visible = f.done; later.visible = !f.done; yA.visible = f.done && aft.S_g > 0.05; yA.scale.setScalar(f.done ? 0.55 : 1); if (f.done) yA.position.set(DX(MA) + 0.012, DY + 0.006, 0.0012); else yA.position.set(DX(MA), DY, 0.0012);
        const pull = (sw, which, share, vis) => { const near = Math.exp(-Math.pow((x[0] - DX(which)) / 0.014, 2)); for (let i = 0; i < NG; i++) { if (i > NG * vis) { sw.at(i, 0, 0, -1, 1e-5); continue; } const a = gx(which, i), go = i < NG * vis * share ? smooth(0.25 + 0.5 * hsh(i, 73), 0.60 + 0.4 * hsh(i, 73), near) : 0, an = TAU * hsh(i, 74), rr = 0.0098 * Math.sqrt(hsh(i, 75)), hg = hsh(i, 76), b = [x[0] + rr * Math.cos(an) * (1 + 0.35 * hg), x[1] + rr * Math.sin(an) * (1 + 0.25 * hg), x[2] - 0.0300 - 0.0135 * hg * (1 - 0.45 * rr / 0.0098) + 0.006 * (rr / 0.0098) * (1 - hg)]; sw.at(i, a[0] + (b[0] - a[0]) * go, a[1] + (b[1] - a[1]) * go, a[2] + (b[2] - a[2]) * go, 1); } sw.done(NG); }; pull(gB, MB, 1, 1); pull(gA, MA, 1, f.done ? clamp(aft.Fe_g / 7, 0, 1) : 0);
        const show = P1.test === 'density' && f.done, v = show ? smooth(0, 2.5, s.tests5T || 0) : 0; lp2.visible = show; lp2.position.z = 0.135 - 0.114 * v; const vol = f.done ? (aft.FeS_g + aft.Fe_g + aft.S_g) / aft.density : (7 + P1.Sg) / aft.density; cyl.fill(0.012 + (20 + (v > 0.6 ? vol : 0)) * 1e-6 / (Math.PI * 0.0115 * 0.0115), '#9AD2F2', 0.45);
      };
    }, { focus: [0, 0, 0.1], radius: 0.36, env: 0.30, key: 0.95, rim: 0.4, frame: [[-0.190, -0.138, 0.0], [0.33, 0.04, 0.225]], frameN: [[-0.185, -0.165, 0.0], [0.125, 0.05, 0.410]], view: { theta: -Math.PI / 2, phi: 0.38 } });
    // the camera goes to the tube while it is heated and glows, then to the two dishes
    const free = S.held !== 'burner' && S.held !== 'magnet'; if (free) { S._w5 = [p.burn > 0.3 || s5.lit && !s5.done ? 1 : 0, s5.done || Math.abs(p.mag - 10) > 2 || p.test !== 'none' ? 1 : 0]; if (S._w5[0]) S._w5[1] = 0; } const kt = glide(S, 'tube', (S._w5 || [0, 0])[0], free ? 0.9 : 0), kd = glide(S, 'dishes', (S._w5 || [0, 0])[1], free ? 0.9 : 0);
    S._kt = kt; if (sc) { const mix = (A1, B1, k) => A1.map((v, i) => v.map((u, j) => u + (B1[i][j] - u) * Math.round(k * 25) / 25)); sc.o.refit = true; sc.o.frame = mix(mix([[-0.190, -0.138, 0.0], [0.33, 0.04, 0.225]], [[-0.168, 0.0, 0.015], [0.285, 0.04, 0.268]], kt), [[-0.120, -0.135, 0.0], [0.270, -0.060, 0.125]], kd); sc.o.frameN = mix(mix([[-0.185, -0.165, 0.0], [0.125, 0.05, 0.410]], [[-0.165, 0.0, 0.0], [0.115, 0.04, 0.385]], kt), [[-0.125, -0.150, 0.0], [0.135, -0.060, 0.215]], kd); }
    G.draw(g, S, sc, { bg: '#0B0F16' }); if (!sc) return; const L0 = lensAt(g); if (nar) { L0.r *= 0.88; L0.x = L0.r + 12; L0.y = 64 + L0.r; } const q = G.at(S, on5(T5.r * 0.5 + clamp(s5.front, 0.02, 0.98) * T5.P));
    window.A3_7B.inset(g, S, G.scene(S, 'front', lensFront, LOPT), Object.assign({ cam: lcam(S, 'f'), from: kd > 0.5 ? null : [q.x, q.y], spot: 7, bg: '#140F14', title: s5.done ? (Math.abs(spare5(p.Sg)) < 0.03 ? 'one even pattern of atoms' : 'an even pattern, and ' + (spare5(p.Sg) > 0 ? 'spare iron' : 'spare sulfur') + ' beside it') : s5.lit ? 'the glowing edge' : 'the mix: grains side by side', sub: s5.done ? (nar ? '× 60 million' : ZOOM) : nar ? '× 60 million · grains tiny' : 'grains drawn far too small, to fit' }, L0)); if (!nar) atomKey(g, L0, [['Fe', 'iron'], ['S', 'sulfur']]);
    if (kt > 0.5) { const q8 = G.at(S, [BNX(p.burn), 0.02, 0.095]); void q8; G.handle(g, S, [BNX(p.burn), 0.02, 0.100], 'burner', { r: nar ? 11 : 13 }); } else if (kd < 0.5) G.handle(g, S, [BNX(p.burn), 0.02, 0.045], 'burner', { r: nar ? 11 : 13 });
    const vol5 = s5.done && p.test === 'density' && (S.tests5T || 0) > 1.6 ? (q => (q.FeS_g + q.Fe_g + q.S_g) / q.density)(M.glow.after(s5)) : 0; if (vol5) G.labels(g, S, [{ at: [0.115 - 0.010, -0.080, 0.075], text: '20.0 → ' + f1(20 + vol5) + ' mL', side: 'l' }], {});
    if (kt < 0.5) G.handle(g, S, [(S.mx ? S.mx[0] : DX(p.mag)), DY, 0.070], 'magnet', { r: nar ? 11 : 13 });
    const a = s5.done ? M.glow.after(s5) : null, over = Math.abs(p.mag - MA) < 1.6 ? 'A' : Math.abs(p.mag - MB) < 1.6 ? 'B' : '';
    kit().header(g, p.test === 'density' ? (!s5.done ? 'Nothing to test yet: there is no black solid. Make it glow first' : vol5 ? f1(a.FeS_g + a.Fe_g + a.S_g) + ' g of the black solid raised the water by ' + f1(vol5) + ' mL' : 'The black solid goes into 20.0 mL of water') : over === 'A' && a ? (a.pull < 0.02 ? 'The black solid lies still: the magnet cannot lift it' : 'The magnet lifts only the ' + f1(a.Fe_g) + ' g of spare iron. The black solid stays') : over === 'B' ? 'The iron leaps out of the mix and leaves the yellow powder behind' : s5.done ? 'The glow has gone right along the tube. What is left is a black solid' : s5.lit ? (p.burn < 0.5 ? 'The burner is away, and the glow travels on by itself' : 'It has caught: a glow is creeping along the tube') : p.burn > 0.5 ? 'Heating the end of the tube: ' + f0(s5.T) + ' °C' : s5.T > 60 ? 'The flame was taken away too soon: it is still only a mix' : 'A grey and yellow mix of iron and sulfur',
      '7.0 g of iron + ' + f1(p.Sg) + ' g of sulfur · ' + (s5.done ? 'now sweep the magnet over both dishes' : s5.lit ? (p.burn > 0.5 ? 'pull the burner away' : 'watch the glow') : p.burn > 0.5 ? 'wait for a glow' : 'slide the burner under the tube'));
  }

  /* ============================================================
     6 · CAN IT GO BACK? — a heat lamp, a water dropper, and a dish to draw in
     ============================================================ */
  const PEN0 = [-0.050, -0.048], LZ = q => 0.190 - 0.062 * q, DR = 0.045, D6 = [0, 0.02, 0.064], SAMP = { cuso4: 'copper sulfate crystals', wax: 'candle wax', chalk: 'a stick of chalk', sugar: 'sugar' }, SAMPT = { cuso4: 'White powder, then drops of water:', wax: 'Wax, melted and cooled:', chalk: 'A stick of chalk, crushed:', sugar: 'Sugar, burned black and cooled:' }, cellOf = (x, y) => [Math.floor((x - D6[0]) / (2 * DR) * N6 + N6 / 2), Math.floor((y - D6[1]) / (2 * DR) * N6 + N6 / 2)];
  const HI = [[[-0.028, 0.022], [-0.028, -0.022]], [[-0.028, 0], [-0.002, 0]], [[-0.002, 0.022], [-0.002, -0.022]], [[0.021, 0.007], [0.021, -0.022]], [[0.021, 0.021], [0.021, 0.0225]]];
  /* the student sorts each sample: b = went back, n = did not; s = the same substance, n = a new one */
  const BOXES = [['bs', 'Went back · same substance'], ['ns', 'Not back · same substance'], ['bn', 'Went back · new substance'], ['nn', 'Not back · new substance']], BOXOF = { cuso4: 'bn', wax: 'bs', chalk: 'ns', sugar: 'nn' };
  function boxSay(S) { const p = S.p, k = p.sample, b = p.box; if (!(S.saw || {})[k]) return b === 'none' ? 'try it first, then choose a box' : 'you have not seen it change yet'; if (b === 'none') return 'choose a box for it'; if (b === BOXOF[k]) return 'the evidence agrees'; const w = BOXOF[k];
    if (b[0] !== w[0]) return { cuso4: 'look again: water made the powder blue once more', wax: 'look again: it set hard once more', chalk: 'look again: is there a stick now?', sugar: 'look again: it cooled and stayed black' }[k]; return { cuso4: 'look at the lens and the balance: water is built into the blue one', wax: 'look at the lens: were any molecules broken?', chalk: 'look at the lens: has the pattern changed?', sugar: 'look at the lens: is it still sugar?' }[k]; }
  function brush(S, x, y, mL) { const [i, j] = cellOf(x, y); if (S.p.sample === 'chalk') { M.dish.grind(S.d6, j, i, 5); S.ground += 0.012; return; } M.dish.wet(S.d6, j, i, mL); S.wet += mL; }
  function stepDish(S, dt) {
    const p = S.p, s = S.d6; let left = dt * (p.lamp > 0.05 || s.T > 40 ? 12 : 1.5); while (left > 1e-6) { const h = Math.min(0.5, left); M.dish.step(s, { lamp: p.sample === 'chalk' ? 0 : p.lamp }, h); left -= h; } S.ts += dt;
    if (p.pen === 'hi' && p.sample !== 'wax' && p.sample !== 'sugar' && S.penT != null) { S.penT += dt; const tot = HI.reduce((a, l) => a + Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]), 0), v = 0.022; let d = Math.max(0, S.penT - 0.8) * v, k = 0; for (; k < HI.length; k++) { const l = Math.hypot(HI[k][1][0] - HI[k][0][0], HI[k][1][1] - HI[k][0][1]); if (d <= l) break; d -= l; } if (k < HI.length) { const [a, b] = HI[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = D6[0] + a[0] + (b[0] - a[0]) * d / l, y = D6[1] + a[1] + (b[1] - a[1]) * d / l; S.pen = [x, y]; if (S.penT > 0.8) brush(S, x, y, v * dt * 4.5); } else S.penT = null; void tot; }
    { const a = S.pen || PEN0, over = Math.hypot(a[0] - D6[0], a[1] - D6[1]) < DR, c = cellOf(a[0], a[1]); S.Tpt = s.T + (over ? s.dT[clamp(c[1], 0, N6 - 1) * N6 + clamp(c[0], 0, N6 - 1)] || 0 : 0); }
    S.hotMax = Math.max(S.hotMax || 20, s.T); S.melted = p.sample === 'wax' && S.hotMax > 62; S.tray = S.tray || {}; const E = S.saw = S.saw || {};
    if (p.sample === 'cuso4' && S.wet > 0.15) E.cuso4 = true; if (p.sample === 'wax' && S.hotMax > 65 && s.T < 48) E.wax = true; if (p.sample === 'chalk' && S.ground > 0.6) E.chalk = true; if (p.sample === 'sugar' && S.hotMax > 190 && s.T < 160) E.sugar = true;
    if (S._w0 !== S.wet) { S._w0 = S.wet; S.penRest = 0; } else S.penRest = (S.penRest || 0) + dt; if (E[p.sample] && p.box === BOXOF[p.sample]) { S.tray[p.sample] = [p.box[0] === 'b' ? 'yes' : 'no', p.box[1] === 's' ? 'same' : 'new']; earn(S, 'reversible'); }
  }
  function lensCrystal(K) {
    const A = window.A3_7B, at = A.atoms(K, { Cu: 40, S: 40, O: 340, H: 420, Vo: 1, Vh: 2 }), U = [], PL = [[0.72, 0.1], [-0.72, -0.1], [0.05, 0.72], [-0.05, -0.72], [0.95, 0.90]]; for (let k = -1; k <= 1; k++) for (let i = -1; i <= 1; i++) for (let j = 0; j < 2; j++) U.push([i * 2.15 + (k & 1) * 0.5, (j - 0.3) * 1.5, k * 2.05]);
    return s => { const w = s.lw == null ? 5 : s.lw, t = s.ta, hot = clamp((s.d6.T - 20) / 200, 0, 1), sh = 0.86 + 0.14 * w / 5; at.begin();
      U.forEach((u, i) => { const d = wob(i, t, 0.03 + 0.05 * hot, 6), c = u.map((v, j) => v * (j === 1 ? 1 : sh) + d[j]); at.atom('Cu', c[0], c[1], c[2]); at.mol('SO4', c[0] + 1.06 * sh, c[1] + 0.1, c[2] + 0.05, [0.4, 0.3, 0], 0.88);
        PL.forEach((q, j) => { const n = i * 5 + j, u1 = clamp((w - (4 - j) - 0.55 * hsh(i, 81)) / 0.45, 0, 1), out = 1 - smooth(0, 1, u1), a = 6.28 * hsh(n, 82), far = 3.2 + 1.5 * hsh(n, 83); if (out > 0.995) return; const f = wob(n + 90, t, 0.05 + 0.10 * out, 5), v = i === 9 && j === 0; at.mol('H2O', c[0] + q[0] * 0.95 + out * far * Math.cos(a) + f[0], c[1] - out * 1.4 + f[1], c[2] + q[1] * 0.95 + out * far * (0.6 + 0.4 * Math.abs(Math.sin(a))) + f[2], spin(n, t, out * 2), 0.9, v ? { O: 'Vo', H: 'Vh' } : null); }); }); at.end(); };
  }
  /* the other three samples from inside: wax as short lengths of its chains, chalk as its pattern, sugar as rings that fall apart */
  function lensOther(K, S0) {
    const A = window.A3_7B, kind = S0.p.sample, at = A.atoms(K, { C: 420, H: 420, O: 420, Ca: 90, Vo: 1, Vh: 2 });
    return s => { const d = s.d6, t = s.ta, mid = d.w[(N6 / 2) * N6 + N6 / 2], hot = clamp((d.T - 20) / 200, 0, 1); at.begin();
      if (kind === 'wax') { const f = clamp(mid, 0, 1); for (let c = 0; c < 10; c++) { const y = c % 2 ? 0.55 : -0.55, z0 = (Math.floor(c / 2) - 2) * 1.25; for (let i = 0; i < 11; i++) { const u = i - 5, w = wob(c * 20 + i, t, 0.03 + 0.10 * f, 5), bend = f * (0.5 * Math.sin(u * 0.55 + t * 0.7 + c * 1.7) + 0.35 * Math.sin(u * 0.3 - t * 0.5 + c)), dx = f * 0.9 * Math.sin(t * 0.33 + c * 2.1), x = u * 0.40 * (1 - 0.10 * f) + dx + w[0], z = z0 + (i % 2 ? 0.13 : -0.13) + bend + w[2]; at.atom('C', x, y + w[1], z); [[0, 0.30], [0, -0.30]].forEach(q => at.atom('H', x, y + w[1] + q[1] * 0.8, z + (i % 2 ? 0.20 : -0.20))); } } }
      if (kind === 'chalk') { const cr = smooth(0.1, 0.8, s.ground || 0); for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) for (let j = 0; j < 2; j++) { const up = i * 0.6 + k > 0.4 ? 1 : 0, w = wob(i * 9 + k + j * 40, t, 0.03, 6), ox = up * cr * 0.95, oz = up * cr * 1.05, a = up * cr * 0.35, X = i * 1.06, Z = k * 1.0, x = X * Math.cos(a) - Z * Math.sin(a) + ox + w[0], z = X * Math.sin(a) + Z * Math.cos(a) + oz + w[2]; if ((i + k + j) & 1) at.atom('Ca', x, (j - 0.5) * 1.05, z); else at.mol('CO3', x, (j - 0.5) * 1.05, z, [1.25, 0, a], 0.95); } }
      if (kind === 'sugar') { const b = clamp(d.gone || 0, 0, 1), mel = smooth(178, 190, s.hotMax || 0); for (let c = 0; c < 12; c++) { const cx = (c % 4 - 1.5) * 1.6, cz = (Math.floor(c / 4) - 1) * 1.85, w = wob(c, t, 0.05 + 0.25 * mel, 1.6), u = clamp(b * 13 - hsh(c, 4) * 12, 0, 1); for (let j = 0; j < 6; j++) { const a = j / 6 * TAU + 0.3 * c + mel * 0.4 * Math.sin(t * 0.6 + c), el = j === 0 ? 'O' : 'C', gx = -2.7 + 0.47 * ((c * 5 + j) % 12), gz = -2.6 + 0.42 * Math.floor((c * 5 + j) / 12), x0 = cx + 0.42 * Math.cos(a) + w[0], z0 = cz + 0.42 * Math.sin(a) + w[2], away = u * (3 + 2 * hsh(c * 6 + j, 5)); if (el === 'C') { at.atom('C', x0 + (gx - x0) * u, w[1] * (1 - u), z0 + (gz - z0) * u); at.mol(u > 0.3 ? 'H2O' : 'OH', x0 + 0.34 * Math.cos(a) + away * Math.cos(a) * 0.5, w[1] - away * 0.2, z0 + 0.34 * Math.sin(a) + away, [0, -a, 0], 0.72); } else if (u < 0.5) at.atom('O', x0, w[1], z0); } } }
      void hot; at.end(); };
  }
  function drawReversible(S, g) {
    const p = S.p, G = window.GL3, nar = g.w < 640, s6 = S.d6, cu = p.sample === 'cuso4';
    const sc = G.scene(S, 'dish' + p.sample, K => {
      const A = window.A3_7B, T = K.T; K.lab({ w: 1.5, d: 0.8, room: 0.75 }); const bal = K.balance({ at: [0, 0, 0] }); K.lathe([[0, 0.058], [DR + 0.001, 0.058], [DR + 0.0025, 0.0605], [DR + 0.0025, 0.069], [DR + 0.0008, 0.069], [DR + 0.0008, 0.0615], [DR - 0.001, 0.0595], [0, 0.0595]].reverse(), 'glass', { at: [0, D6[1], 0], order: 4, m: { opacity: 0.18, side: T.DoubleSide } });
      const pk = p.sample, N = pk === 'cuso4' ? 2600 : pk === 'sugar' ? 2600 : pk === 'wax' ? 260 : 1800, size = pk === 'wax' ? 0.0052 : pk === 'cuso4' ? 0.0021 : pk === 'sugar' ? 0.0016 : 0.0011; let geo = new T.BoxGeometry(size, size * 0.74, size * 1.15); if (pk === 'chalk') geo = new T.IcosahedronGeometry(size * 0.6, 0); const sw = K.swarm(N, geo, pk === 'wax' ? 'wax' : pk === 'chalk' ? 'matt' : 'gloss', { m: { color: '#FFFFFF', roughness: pk === 'chalk' ? 0.95 : 0.30 } }), C = [], e = new T.Euler(), q = new T.Quaternion();
      for (let i = 0; i < N; i++) { const r = (DR - 0.0015) * Math.sqrt((i + 0.5) / N), a = i * 2.39996, x = r * Math.cos(a), y = r * Math.sin(a), [ci, cj] = cellOf(D6[0] + x, D6[1] + y), z = 0.0612 + size * 0.2 + 0.0026 * hsh(i, 91); e.set(hsh(i, 92) * 6.28, hsh(i, 93) * 6.28, 0); q.setFromEuler(e); C.push({ x: D6[0] + x, y: D6[1] + y, z, c: clamp(cj, 0, N6 - 1) * N6 + clamp(ci, 0, N6 - 1), q: q.clone(), h: hsh(i, 94) }); sw.at(i, C[i].x, C[i].y, z, 0.75 + 0.55 * hsh(i, 95), q); } sw.done();
      const pool = K.cyl(DR, 1, 'liquid', { at: [0, D6[1], 0.0600], bevel: 0, order: 3, m: { color: '#F3E3B4', opacity: 0.0 } }), base = K.cyl(DR - 0.001, 0.0008, 'ceramic', { at: [0, D6[1], 0.0597], bevel: 0, m: { color: '#F4F4F1' } }), stick = pk === 'chalk' ? K.cyl(0.0052, 0.060, 'matt', { at: [-0.030, D6[1], 0.0665], dir: [1, 0, 0], m: { color: '#F7F6F1' } }) : null;
      const post = K.cyl(0.0055, 0.33, 'chrome', { at: [-0.135, 0.135, 0.008] }), foot = K.box([0.10, 0.08, 0.010], 'castIron', { at: [-0.150, 0.125, 0.005], bevel: 0.003 }); post.visible = foot.visible = pk !== 'chalk'; const arm = K.group(), head = A.lampHead(K, { in: arm }); head.position.set(-0.012, 0.075, 0); head.rotation.set(-0.42, 0, 0); K.rod([-0.135, 0.135, 0.055], [-0.012, 0.100, 0.058], 0.0035, 'chrome', { in: arm }); K.box([0.018, 0.018, 0.022], 'castIron', { in: arm, at: [-0.135, 0.135, 0.055], bevel: 0.003 });
      const dr = A.dropper(K, { bulb: '#2F6FD0' }); dr.fill(0.075, '#CFE7F5', 0.6); const pestle = K.group(); K.cyl(0.0068, 0.074, 'ceramic', { in: pestle, r2: 0.0052, at: [0, 0, 0.006] }); K.sphere(0.0105, 'ceramic', { in: pestle, at: [0, 0, 0.0098] }); K.sphere(0.0068, 'ceramic', { in: pestle, at: [0, 0, 0.080] });
      const steam = K.puffs(18, { spread: 0.006, rise: 0.075, size: 0.018, alpha: 0.42, life: 1.8 }), m = K.meter(pk === 'cuso4' ? 'WHERE THE DROPS FALL' : 'IN THE DISH', { at: [-0.140, -0.052, 0], rot: [0, 0, 0.25], w: 0.082, h: 0.054 }); const pr = K.probe([-0.036, 0.006, 0.0625], [-0.75, -0.15, 0.50], 0.070); K.cable([pr, [pr[0] - 0.025, pr[1] - 0.008, pr[2] - 0.004], [-0.140, -0.030, 0.03]], '#2A2F38'); A.goggles(K, { at: [0.135, 0.22, 0], rot: [0, 0, -0.3] }); A.dome(K, { r: 0.030, at: [-0.210, 0.065, 0] });
      if (pk === 'cuso4') { const b0 = K.group({ at: g.w < 640 ? [0.143, -0.072, 0] : [0.119, -0.060, 0] }); A.dish(K, 0.020, { in: b0 }); A.crystals(K, 150, 0.0135, 0.0030, '#1A74EA', { in: b0, at: [0, 0, 0.0045], kind: 'slant', h: 0.006 }); K.contact(0.034, { in: b0, at: [0, 0, 0.0014] }); A.card(K, 0.056, 0.030, ['before', 'heating'], { in: b0, at: [0, -0.038, 0] }); }
      A.mat(K, 0.44, 0.32, { at: [-0.010, 0.010, -0.0055], colour: '#5E6B78' }); K.contact(0.135, { at: [0, 0.01, 0.0012] });
      void base; pool.visible = false; let sig = '';
      return s => {
        const P1 = s.p, d = s.d6, lz = LZ(P1.lamp); arm.position.z = lz; arm.visible = pk !== 'chalk'; head.power(pk === 'chalk' || d.lampOn === false ? 0 : clamp(P1.lamp * 1.1, 0, 1) + (P1.lamp > 0.02 ? 0.12 : 0)); bal.show(d.mass_g.toFixed(1), 'g');
        const wt = d.w, col = c => pk === 'cuso4' ? null : c; void col; let k2 = 0; for (let i = 0; i < wt.length; i += 7) k2 += wt[i]; const now = (k2 * 50 | 0) + '|' + (d.T | 0) + '|' + ((s.ground || 0) * 50 | 0); if (now !== sig) { sig = now; if (pk === 'cuso4') C.forEach((c, i) => { const u = clamp(wt[c.c] / 5, 0, 1); sw.tint(i, A.mix(c.h < 0.5 ? '#F6F7F5' : '#ECEFF0', c.h < 0.4 ? '#0F5FD6' : '#1A74EA', Math.pow(u, 0.75))); });
          if (pk === 'wax') { const f = clamp(wt[C[0].c], 0, 1); C.forEach((c, i) => sw.at(i, c.x, c.y, c.z + 0.0016 * (1 - f), Math.max(1e-4, (1 - f) * (0.8 + 0.5 * c.h)), c.q)); sw.done(); pool.material.opacity = d.T > 58 ? 0.45 : 0.93; pool.scale.z = Math.max(1e-4, 0.0032 * Math.max(f, s.melted ? 1 : f)); pool.visible = f > 0.02 || !!s.melted; if (s.melted && f < 0.98) { pool.material.opacity = 0.45 + 0.5 * (1 - f); sw.done(0); } }
          if (pk === 'sugar') { C.forEach((c, i) => { const b = clamp(wt[c.c], 0, 1); sw.tint(i, b < 0.5 ? A.mix('#FFFFFF', '#A65A14', b * 2) : A.mix('#A65A14', '#120D0A', b * 2 - 1)); }); const mel = smooth(175, 192, s.hotMax || 0); pool.visible = mel > 0.02; pool.scale.z = 0.0030 * Math.max(0.02, mel); const b = clamp(wt[C[0].c], 0, 1); pool.material.color.set(b < 0.5 ? A.mix('#F2D9A0', '#A65A14', b * 2) : A.mix('#A65A14', '#17100B', b * 2 - 1)); pool.material.opacity = 0.55 + 0.4 * b; }
          if (pk === 'chalk') { let i = 0; C.forEach((c, j) => sw.at(j, c.x, c.y, c.z, wt[c.c] > 0.5 ? 0.8 + 0.6 * c.h : 1e-5, c.q)); sw.done(); const g1 = clamp((s.ground || 0) / 0.9, 0, 1); stick.scale.set(1, 1, Math.max(0.02, 1 - g1)); stick.visible = g1 < 0.97; void i; } }
        const at = s.pen || PEN0; const over = Math.hypot(at[0] - D6[0], at[1] - D6[1]) < DR, tool = pk === 'chalk' ? pestle : dr; dr.visible = pk === 'cuso4' || pk === 'wax' || pk === 'sugar' ? pk === 'cuso4' : false; pestle.visible = pk === 'chalk'; tool.position.set(at[0], at[1], pk === 'chalk' ? 0.060 : 0.070); if (pk === 'chalk') tool.rotation.set(-0.25, 0.33, 0); else tool.rotation.set(-0.16, 0.22, 0);
        const cij = cellOf(at[0], at[1]), loc = over ? d.dT[clamp(cij[1], 0, N6 - 1) * N6 + clamp(cij[0], 0, N6 - 1)] : 0; m.show(s.Tpt.toFixed(0), '°C', '#FFB27A'); steam.position.set(at[0], at[1], 0.066); steam.emit = Math.max(over ? clamp(((loc || 0)) / 40, 0, 1) : 0, pk === 'cuso4' && P1.lamp > 0.1 && d.T > 70 && d.wMean > 0.3 && d.wMean < 4.98 ? 0.5 : 0); steam.step(s.ta);
        const c0 = over && pk === 'cuso4' ? cij[1] * N6 + cij[0] : (N6 / 2) * N6 + N6 / 2; s.lw = pk === 'cuso4' ? wt[clamp(c0, 0, wt.length - 1)] : null;
      };
    }, { focus: [0, 0, 0.08], radius: 0.36, frame: [[-0.150, -0.132, 0.02], [0.262, 0.10, 0.232]], frameN: [[-0.150, -0.150, 0.0], [0.135, 0.10, 0.27]], view: { theta: -Math.PI / 2, phi: 0.72 } });
    G.draw(g, S, sc, { bg: BG }); if (!sc) return; const L0 = lensAt(g); if (nar) { L0.r *= 0.74; L0.x = L0.r + 12; L0.y = 64 + L0.r; } else { L0.r *= 0.90; L0.x = g.w - L0.r - 20; L0.y = 74 + L0.r; } const at = S.pen || PEN0, q = G.at(S, [Math.hypot(at[0] - D6[0], at[1] - D6[1]) < DR ? at[0] : 0, Math.hypot(at[0] - D6[0], at[1] - D6[1]) < DR ? at[1] : D6[1], 0.063]);
    if (p.lens && cu) { window.A3_7B.inset(g, S, G.scene(S, 'xtal', lensCrystal, LOPT), Object.assign({ cam: lcam(S, 'x', { phi: 0.22 }), from: [q.x, q.y], spot: 7, bg: LBG, title: S.lw > 4.2 ? 'water has its own seats in here' : S.lw < 0.8 ? 'inside one white grain' : p.lamp > 0.1 ? 'water leaving the crystal' : 'water joining the crystal', sub: '× 60 million' }, L0)); if (!nar) atomKey(g, L0, [['Cu', 'copper'], ['S', 'sulfur'], ['O', 'oxygen'], ['H', 'hydrogen'], ['Vo', 'one water to follow']]); }
    if (!cu) { const w = s6.w[(N6 / 2) * N6 + N6 / 2], K9 = { wax: [w > 0.5 ? 'the same chains, loose now' : 'long wax molecules, packed', [['C', 'carbon'], ['H', 'hydrogen']]], chalk: [S.ground > 0.4 ? 'broken apart, the same pattern' : 'chalk: one steady pattern', [['Ca', 'calcium'], ['C', 'carbon'], ['O', 'oxygen']]], sugar: [w > 0.6 ? 'carbon is left behind as water leaves' : w > 0.1 ? 'the molecules are breaking up' : 'sugar molecules, whole', [['C', 'carbon'], ['O', 'oxygen'], ['H', 'hydrogen']]] }[p.sample], q9 = G.at(S, [0.01, D6[1], 0.064]); window.A3_7B.inset(g, S, G.scene(S, 'in' + p.sample, lensOther, LOPT), Object.assign({ cam: lcam(S, 'o'), from: [q9.x, q9.y], spot: 7, bg: LBG, title: K9[0], sub: nar ? '× 60 million' : p.sample === 'sugar' && w > 0.3 ? (s6.gone > 0.42 ? 'about half of the water is still locked in' : 'most of the water is still locked in') : ZOOM + ', simplified' }, L0)); if (!nar) atomKey(g, L0, K9[1]); }
    if (p.sample !== 'chalk') G.handle(g, S, [-0.012, 0.075, LZ(p.lamp) + 0.050], 'lamp', { r: nar ? 11 : 13 });
    if (!nar && (S.saw || {})[p.sample] && (!cu || S.held !== 'pen' && S.penRest > 3)) askPanel(S, g, SAMPT[p.sample], 'Which box? Tap it.', BOXES, p.box, BOXOF[p.sample], 'box'); else S._chips = null; if (cu || p.sample === 'chalk') G.handle(g, S, [at[0] + 0.024, at[1] + 0.018, p.sample === 'chalk' ? 0.13 : 0.180], 'pen', { r: nar ? 12 : 14 });
    let blue = 0, n = 0; for (let j = 0; j < N6; j++) for (let i = 0; i < N6; i++) if (Math.hypot(i - N6 / 2 + 0.5, j - N6 / 2 + 0.5) < N6 / 2) { n++; blue += s6.w[j * N6 + i]; } const f = blue / n, m = s6.mass_g;
    const line = cu ? (s6.free_mL - (5 - s6.wMean) * s6.cells * s6.nc * 18.015 > 0.6 ? 'Too much water: the blue crystals are dissolving into a blue liquid' : S.held === 'pen' || (S.Tpt - s6.T > 15) ? 'Where the water falls the powder turns blue, and it is ' + f0(S.Tpt) + ' °C there' : f < 0.4 ? 'Dry white powder: ' + f1(m) + ' g' : f > 4.6 ? 'Blue crystals, dry to the touch: ' + f1(m) + ' g' : p.lamp > 0.1 ? 'The blue is fading to white and the balance is falling: ' + f1(m) + ' g' : 'Partly blue, partly white: ' + f1(m) + ' g') : p.sample === 'wax' ? (s6.w[(N6 / 2) * N6 + N6 / 2] > 0.95 ? 'The wax is a clear liquid at ' + f0(s6.T) + ' °C' : S.melted ? 'Cooled to ' + f0(s6.T) + ' °C: it has set hard again' : 'Solid wax at ' + f0(s6.T) + ' °C') : p.sample === 'chalk' ? (S.ground > 0.6 ? 'The stick is powder now, and it will not press back into a stick' : 'A stick of chalk: crush it with the pestle') : s6.w[(N6 / 2) * N6 + N6 / 2] > 0.8 ? (s6.T < 160 ? 'Cooled to ' + f0(s6.T) + ' °C, and the sugar is still black' : 'The sugar is turning black at ' + f0(s6.T) + ' °C') : s6.w[(N6 / 2) * N6 + N6 / 2] > 0.1 ? 'The sugar is melting and browning at ' + f0(s6.T) + ' °C' : 'White sugar at ' + f0(s6.T) + ' °C';
    kit().header(g, line, cu ? 'pull the lamp down to dry it · draw with the water dropper · ' + (f < 0.05 ? 'no water in the crystals' : 'the crystals hold ' + (Math.round(f) || 'less than 1') + ' of every 5 waters') : p.sample === 'chalk' ? 'drag the pestle over the dish' : p.sample === 'wax' ? (s6.tripped && p.lamp > 0.05 ? 'the lamp switched itself off at 120 °C: hot wax can catch fire' : 'pull the lamp down to heat the dish, push it up to cool · it switches off at 120 °C') : (s6.tripped && p.lamp > 0.05 ? 'the lamp holds the dish near 240 °C by switching on and off' : 'pull the lamp down to heat the dish, push it up to cool'));
  }

  /* ============================================================
     7 · CRACK THE CASE — four tests and a re-staged spill
     ============================================================ */
  const EV0 = [-0.045, -0.060, 0], RS0 = [0.105, -0.055, 0], BAR = [-0.175, 0.085, 0], BL = 0.235, WB = [-0.140, -0.020, 0], OIL = [0.040, -0.010, 0], barT = x => clamp(50 + (x - BAR[0]) / BL * 250, 50, 300);
  const SOLIDC = { 1: '#F6F5F0', 2: '#F7F7F5', 3: '#A9512E', 4: '#F8F4EA' };
  function lensStory(K, S0) {
    const A = window.A3_7B, st = storyOf(S0), at = A.atoms(K, { H: 420, O: 340, C: 60, Ca: 30, Na: 60, Cl: 60, Mg: 60, Fe: 60, Cu: 60, S: 30 }), W = crowd(8, 8, 2, 0.98, 0.45);
    return s => { const e = clamp((stT(s) - 2.5) / 9, 0, 1), t = s.ta, n = 9, used = []; at.begin();
      for (let i = 0; i < n; i++) { const c = [-2.2 + 2.2 * (i % 3), -0.6, -1.9 + 1.9 * Math.floor(i / 3)], u = clamp(e * (n + 0.3) - i, 0, 1), h = smooth(0, 0.8, u), d = wob(i, t, 0.18 * (1 - 0.8 * h), 1.8), seat = [(i % 3 - 1) * 1.12, -0.6, -1.9 + Math.floor(i / 3) * 0.66], X = c.map((v, j) => v + (seat[j] - v) * h);
        if (st === 'chalk') { at.atom('Ca', X[0] - 0.3 - 0.4 * (1 - h) + d[0], X[1], X[2] + d[2]); at.mol('CO3', X[0] + 0.32 + 0.5 * (1 - h) - d[0], X[1], X[2] - d[2], [1.2, 0, 0], 0.9); const f = wob(i + 20, t, 0.25, 1.4); at.atom('Na', c[0] + 0.7 + f[0], 0.4, c[2] + 0.75 + f[2]); at.atom('Cl', c[0] - 0.5 + f[1], 0.4, c[2] + 0.85 + f[0]); used.push([X[0], X[2]], [c[0] + 0.7, c[2] + 0.75], [c[0] - 0.5, c[2] + 0.85]); }
        else if (st === 'burn') { if (i) continue; const nx = 7, nz = 6, w0 = 0.72; for (let j = 0; j < nx * nz; j++) { const cx = j % nx, cz = Math.floor(j / nx), u1 = clamp(e * (nz + 1.5) - (nz - 1 - cz) - 0.8 * hsh(j, 5), 0, 1), hh = smooth(0, 1, u1), dd = wob(j, t, 0.03 + 0.10 * u1 * (1 - u1) * 4, 7), x0 = (cx - (nx - 1) / 2) * w0, z0 = -2.7 + cz * w0 * 0.92; at.atom('Mg', x0 + dd[0] - 0.02, -0.4 + ((cx + cz) & 1 ? 0.33 : -0.05), z0 + dd[2] + 0.10 * hh * cz); const fx = x0 + (hsh(j, 6) - 0.5) * 2.5, fz = 2.2 + 1.6 * hsh(j, 7), pr = j ^ 1; if (u1 > 0.01) at.atom('O', fx + (x0 + w0 / 2 - fx) * hh, -0.9, fz + (z0 + w0 * 0.45 + 0.10 * cz - fz) * hh); else if (j % 9 === 0) { const f = wob(j + 60, t, 0.35, 1.5); at.mol('O2', -2.6 + 5.2 * hsh(j, 8) + f[0], -0.6, 2.0 + 1.0 * hsh(j, 9) + f[2], spin(j, t, 1)); } void pr; } }
        else if (st === 'nail') { if (!i) for (let q = 0; q < 36; q++) { const w = wob(q + 70, t, 0.025, 6); at.atom('Fe', -3.35 + 0.62 * (q % 4) + (Math.floor(q / 4) & 1 ? 0.16 : 0) + w[0], -0.4 + (q & 1 ? 0.3 : 0), -2.64 + 0.66 * Math.floor(q / 4) + w[2]); } const fe = [-0.86 + (i & 1 ? 0.16 : 0), -0.4, -2.64 + 0.66 * i], cuA = [1.6 + 1.1 * (hsh(i, 5) - 0.5), -0.4, -2.2 + 0.55 * i]; const P = (a, b, k) => a.map((v, j) => v + (b[j] - v) * k + d[j]); const x1 = P(fe, cuA, h), x2 = P(cuA, fe, h); at.atom('Fe', x1[0], x1[1], x1[2]); at.atom('Cu', x2[0], x2[1], x2[2]); at.mol('SO4', cuA[0] + 0.7 + d[1], 0.2, cuA[2] + 0.2, spin(i, t, 0.5), 0.8); used.push([cuA[0], cuA[2]], [cuA[0] + 0.7, cuA[2] + 0.2]); }
        else if (st === 'green') { at.atom('Cu', X[0] - 0.3 - 0.4 * (1 - h) + d[0], X[1], X[2] + d[2]); at.mol('CO3', X[0] + 0.32 + 0.5 * (1 - h), X[1], X[2] - d[2], [1.2, 0, 0], 0.9); used.push([X[0], X[2]]); }
        else { for (let j = 0; j < 6; j++) { const a = j / 6 * TAU + 0.3 * i, x0 = X[0] + 0.42 * Math.cos(a) + d[0], z0 = X[2] + 0.42 * Math.sin(a) + d[2]; at.atom(j ? 'C' : 'O', x0, X[1], z0); if (j) at.mol('OH', x0 + 0.34 * Math.cos(a), X[1], z0 + 0.34 * Math.sin(a), [0, -a, 0], 0.72); } used.push([X[0], X[2]]); } }
      const dry = st === 'dry' ? 1 - e : 1; if (st !== 'burn') W.forEach((c, i) => { if (hsh(i, 9) > dry || used.some(v => Math.hypot(v[0] - c[0], v[1] - c[2]) < 0.62) || st === 'nail' && c[0] < -0.2) return; const d = wob(i + 100, t, 0.2, 2.2); at.mol('H2O', c[0] + d[0], c[1] + d[1] + 1.2, c[2] + d[2], spin(i, t, 1), 0.72); }); at.end(); };
  }
  /* when the two clear liquids have met: a story with two bottles pours them one after the other */
  const stT = S => S.st - (STORYL[S.p.story] && STORYL[S.p.story].b ? 3 : 0);
  const STORYL = { chalk: { a: ['calcium', 'chloride'], b: ['sodium', 'carbonate'], ca: '#DDEFF8', cb: '#DDEFF8', out: '#F6F5F0', cloud: 1 }, burn: { out: '#F7F7F5', fire: 1 }, nail: { a: ['copper', 'sulfate'], ca: '#1E73D2', out: '#A9512E', iron: 1 }, dry: { a: ['sugar', 'water'], ca: '#EEF4F6', out: '#F8F4EA', dry: 1 }, green: { a: ['copper', 'sulfate'], b: ['sodium', 'carbonate'], ca: '#1E73D2', cb: '#DDEFF8', out: '#7FCBBB', cloud: 1 } };
  /* the student crosses the rows out; each crossing is checked against the readings really taken */
  const meltAt = S => { const m = M.measure(S.p.cs, 'melt', S.n7.melt || 1); return m.melts ? m.value : 0; };
  function evid(S, key) { const t = S.tests7, r = { look: 1 }; ['dissolve', 'melt', 'density'].forEach(k => { if (t[k]) r[k] = S.n7[k] || 1; }); let a = M.allowed(S.p.cs, r, key); for (let n = 1; !a.ok && t.density && n < (S.n7.density || 1); n++) a = M.allowed(S.p.cs, Object.assign({}, r, { density: n }), key); return a; }
  const standing = S => Object.keys(TB).filter(k => !evid(S, k).ok);
  function crossTap(S, key) {
    const C = S.cross = S.cross || {}, left = Object.keys(TB).filter(k => !C[k]); if (C[key]) { delete C[key]; S.tell = null; return; }
    if (left.length === 1) { S.p.say = key; S.tell = Object.keys(S.tests7).length < 2 ? { t: 9, ok: false, text: 'It fits ' + TB[key].name + ', but on one test only. Do a second test to be sure' } : null; return; }
    const a = evid(S, key); if (a.ok) C[key] = true; S.tell = { t: 7, ok: a.ok, text: a.ok ? (left.length === 2 ? 'Only one row is left: ' + TB[left.find(k => k !== key)].name + '. Tap it to name the solid' : a.why) : Object.keys(S.tests7).length ? 'Not yet: every reading you have still fits ' + TB[key].name : 'You have only looked at it so far. Test a spoonful first' };
  }
  const HUEC = { white: '#FFFFFF', 'red-brown': '#A9512E', grey: '#8E949B' };
  function tableCard(S, g, x0, y0, w, rh) {
    const c = g.ctx, K9 = Object.keys(TB), C = S.cross || {}, X = [0.03, 0.59, 0.775, 0.975], logs = [], t = S.tests7, n = S.n7, H = rh * 13 + 46; kit().card(c, x0, y0, w, H, { fill: 'rgba(250,247,238,.985)' }); S._rows = []; c.save(); c.textBaseline = 'middle';
    [['', ''], ['in water', '2 g in 100 mL'], ['melts', '°C'], ['density', 'g/mL']].forEach(([h, u], i) => { c.textAlign = i === 3 ? 'right' : i ? 'center' : 'left'; c.fillStyle = '#2B4C8C'; c.font = '700 ' + Math.min(11.5, rh * 0.50) + 'px ' + SANS1; c.fillText(h, x0 + w * X[i], y0 + rh * 0.36, w * 0.19); c.font = '500 ' + Math.min(10, rh * 0.42) + 'px ' + SANS1; c.fillText(u, x0 + w * X[i], y0 + rh * 0.84, w * 0.20); });
    K9.forEach((k, i) => { const y = y0 + rh * (1.5 + i), q = TB[k], o = C[k], say = S.p.say === k; if (say) { c.fillStyle = 'rgba(80,170,110,.28)'; c.fillRect(x0 + 3, y - rh / 2, w - 6, rh); } c.strokeStyle = 'rgba(120,112,95,.35)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x0 + 6, y - rh / 2); c.lineTo(x0 + w - 6, y - rh / 2); c.stroke(); c.fillStyle = HUEC[q.hue]; c.strokeStyle = 'rgba(60,60,60,.6)'; c.beginPath(); c.arc(x0 + w * X[0] + 6, y, rh * 0.21, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = o ? '#A29D90' : '#1D2530'; const fs = Math.min(12.5, rh * 0.58); c.font = '600 ' + fs + 'px ' + SANS1; c.textAlign = 'left'; c.fillText(q.name.replace('white plastic (polypropylene)', 'white plastic').replace('dried white copper sulfate', 'dry copper sulfate').replace(' (rust)', ''), x0 + w * X[0] + 15, y, w * 0.43); c.textAlign = 'center'; c.font = '500 ' + fs + 'px ' + SANS1; c.fillText(q.dissolves ? 'dissolves' : 'stays', x0 + w * X[1], y, w * 0.17); c.fillText(q.melts ? (q.hi - q.lo > 8 ? q.lo + '–' + q.hi : String(q.melts)) : 'no', x0 + w * X[2], y, w * 0.19); c.textAlign = 'right'; c.fillText(q.rho.toFixed(1), x0 + w * X[3], y);
      if (o) { c.strokeStyle = '#C8322C'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x0 + 7, y + 1); c.lineTo(x0 + w - 7, y - 1); c.stroke(); } S._rows.push([x0, y - rh / 2, w, rh, k]); });
    if (t.density) { const a = []; for (let k = Math.max(1, (n.density || 1) - 2); k <= (n.density || 1); k++) { const m = M.measure(S.p.cs, 'density', k); a.push(m.from_mL.toFixed(1) + '→' + m.to_mL.toFixed(1)); } logs.push('oil: ' + M.measure(S.p.cs, 'density', 1).mass_g.toFixed(1) + ' g, ' + a.join(', ') + ' mL'); } if (t.dissolve) logs.push('water: ' + (CS[S.p.cs].dissolves ? 'it dissolved' : 'it stayed')); if (t.melt) logs.push('bar: ' + (meltAt(S) ? 'melted near ' + f0(meltAt(S)) + ' °C' : 'no melting up to 300 °C'));
    c.textAlign = 'left'; c.fillStyle = '#8A3A1E'; c.font = '700 11.5px ' + SANS1; const y1 = y0 + rh * 13; if (!logs.length) { c.fillText('Your tests: none yet. Density = mass ÷ rise of the oil', x0 + 8, y1 + 14, w - 16); c.fillStyle = '#5A6270'; c.font = '500 10.5px ' + SANS1; c.fillText('on the bar: tested up to 300 °C', x0 + 8, y1 + 31, w - 16); } else { const ag = S.p.exam === 'density' && S.t7 > 4; c.fillText(logs[0], x0 + 8, y1 + 13, w - 16 - (ag ? 98 : 0)); if (ag) window.A3_7B.chip(g, S, x0 + w - 52, y1 + 13, 92, 21, 'measure again', 'again', 1, null, true); c.font = '700 11.5px ' + SANS1; c.fillStyle = '#8A3A1E'; c.textAlign = 'left'; c.fillText(logs.slice(1).join(' · '), x0 + 8, y1 + 30, w - 16); }
    c.restore(); return H;
  }
  function drawUnknown(S, g) {
    const p = S.p, G = window.GL3, nar = g.w < 640, C = CS[p.cs], tale = storyOf(S), EV = tale === 'none' ? EV0 : [-0.066, -0.030, 0], RS = tale === 'none' ? RS0 : [0.060, -0.030, 0];
    const sc = G.scene(S, ['case', p.cs, tale, nar].join(), K => {
      const A = window.A3_7B, T = K.T; K.lab({ w: 1.5, d: 0.8 }); A.mat(K, 0.46, 0.34, { at: [-0.010, 0.020, -0.0055], colour: '#5E6B78' }); [[WB, 0.045], [OIL, 0.026], [BAR, 0]].forEach(q => q[1] && tale === 'none' && K.contact(q[1], { at: [q[0][0], q[0][1], 0.0012] })); const dm = A.dome(K, { r: 0.040, at: EV, colour: SOLIDC[p.cs] }); if (p.cs === 3) dm.heap.material.color.set('#A9512E'); const off = A.dome(K, { r: 0.040, at: [-0.250, 0.10, -0.008] }); off.children.forEach(c => { c.visible = c === off.glass; }); dm.bare(); if (tale !== 'none') { K.box([0.270, 0.130, 0.003], 'matt', { at: [-0.002, -0.030, 0.0015], bevel: 0.001, m: { color: '#151A22' } }); A.card(K, 0.074, 0.020, ['YOUR REPLAY'], { at: [RS[0], RS[1] - 0.054, 0.003] }); }
      const bar = A.meltBar(K, BL, 50, 300, { at: BAR }), wb = K.beaker(0.030, 0.070, { at: WB }), oil = K.cylinderGrad(0.0078, 0.10, { at: OIL, foot: '#3E8E5A' }), sp = A.spoon(K, { at: [0, 0, 0] }); sp.load.material.color.set(SOLIDC[p.cs]);
      const smp = A.powder(K, 0.0075, 0.0034, SOLIDC[p.cs], {}), melt = K.cyl(0.0085, 0.0014, 'liquid', { m: { color: '#E9C46A', opacity: 0.75 } }), fall = A.flakes(K, 160, { at: WB, r: 0.027, z0: 0.003, size: 0.0009, colour: SOLIDC[p.cs] }), sink = A.powder(K, 0.020, 0.004, SOLIDC[p.cs], { at: [WB[0], WB[1], 0.0025] }), so = K.cyl(0.0070, 0.010, 'matt', { at: [OIL[0], OIL[1], 0.013], m: { color: SOLIDC[p.cs] } });
      // the clean dish for the re-staged spill
      const Q = STORYL[tale], dish = K.vessel([[0, 0.0012], [0.034, 0.0012], [0.036, 0.004], [0.036, 0.018]], { at: RS, t: 0.0014 }); let bA, bB, cloud, fl, heap, fire, rib, nail; const strm = (q, c) => { const m = K.group({ at: [RS[0] + q * 0.0103, RS[1], 0.003] }); K.cyl(0.0019, 0.033, 'liquid', { in: m, bevel: 0, order: 4, m: { color: c || '#DDEFF8', opacity: 0.75 } }); m.visible = false; return m; }, sA = strm(1, Q && Q.ca), sB = strm(-1, Q && Q.cb); if (Q) { heap = A.powder(K, Q.cloud ? 0.031 : 0.022, Q.cloud ? 0.0052 : 0.0065, Q.out, { at: [RS[0], RS[1], 0.0014] }); if (Q.a) bA = A.bottle(K, { h: 0.082, r: 0.020, name: Q.a.join('|'), liquid: Q.ca, alpha: Q.ca === '#1E73D2' ? 0.75 : 0.4 }).open(); if (Q.b) bB = A.bottle(K, { h: 0.082, r: 0.020, name: Q.b.join('|'), liquid: Q.cb, alpha: 0.4 }).open(); cloud = K.cyl(0.0345, 1, 'liquid', { at: [RS[0], RS[1], 0.0016], bevel: 0, m: { color: Q.out, opacity: 0 } }); fl = A.flakes(K, 700, { at: RS, r: 0.033, z0: 0.002, size: 0.0006, colour: Q.out, heap: 0.0040 });
        if (Q.fire) { rib = A.ribbon(K, [[RS[0], RS[1], 0.050], [RS[0] + 0.006, RS[1], 0.066], [RS[0] - 0.002, RS[1], 0.082], [RS[0] + 0.004, RS[1], 0.096]], 0.0034, { up: [0, 1, 0] }); A.tongs(K, [RS[0] + 0.004, RS[1], 0.095], [RS[0] + 0.11, RS[1] + 0.03, 0.14]); fire = { l: K.lamp('#FFFFFF', 0, { at: [RS[0], RS[1] - 0.02, 0.06] }), g: K.glow('#FFFFFF', 0.085, { at: [RS[0], RS[1], 0.056], alpha: 0 }), g2: K.glow('#CFE2FF', 0.17, { at: [RS[0], RS[1], 0.056], alpha: 0 }) }; }
        if (Q.iron) nail = A.wool(K, 500, [0.022, 0.020, 0.006], { at: [RS[0], RS[1], 0.009], size: 0.009, wire: 0.014 }); }
      if (tale !== 'none') [bar, wb, oil, sp, off, smp, melt, sink, so].forEach(m => { (m.group || m).visible = false; }); dish.visible = tale !== 'none'; A.goggles(K, { at: [0.035, 0.27, 0], rot: [0, 0, -0.1] }); [['melting bar', BAR[0] + BL / 2, 0.058, 0]].forEach(() => 0);
      return s => {
        const P1 = s.p, ex = tale === 'none' ? P1.exam : 'none', tt = s.t7;   wb.fill(0.045, '#9AD2F2', 0.30); const x = s.sp || (ex === 'none' ? [EV[0] + 0.004, EV[1], 0.030] : [EV[0] + 0.050, EV[1] - 0.012, 0.012]); sp.position.set(x[0], x[1], x[2]); sp.rotation.z = -0.35; sp.load.visible = ex === 'none' || !!s.sp;
        const onBar = ex === 'melt', T1b = P1.mt, sx = BAR[0] + bar.x(T1b), mlt = meltAt(s) && T1b >= meltAt(s) ? smooth(0, 2, tt) : 0; smp.visible = onBar; smp.position.set(sx, BAR[1] + 0.008, bar.top); smp.scale.set(1, 1, Math.max(0.05, 1 - mlt)); melt.visible = onBar && mlt > 0.05; melt.position.set(sx, BAR[1] + 0.008, bar.top); melt.scale.setScalar(Math.max(0.05, mlt));
        const di = ex === 'dissolve', sol = C.dissolves ? smooth(1, 4.5, tt) : 0; fall.step(s.ta, di ? (1 - sol) * smooth(0, 0.6, tt) * (1 - 0.75 * smooth(2, 5, tt) * (C.dissolves ? 0 : 1)) : 0, 0.045, di && !C.dissolves ? smooth(1, 5, tt) : 0); sink.visible = di && !C.dissolves && tt > 2.2; sink.scale.setScalar(clamp((tt - 2.2) / 2, 0.02, 1));
        const de = ex === 'density', dv = de ? M.measure(P1.cs, 'density', s.n7.density || 1) : null, up = de ? smooth(0.6, 2.2, tt) : 0; so.visible = de && up > 0.02; so.scale.z = Math.max(0.05, up); oil.fill(0.012 + (10 + (dv ? dv.rise_mL : 0) * up) * 1e-6 / (Math.PI * 0.0078 * 0.0078), '#E8C84E', 0.55);
        if (Q) { const u = s.st, tip = (b, side, t0) => { if (!b) return 0; const k = smooth(t0, t0 + 1, u) * (1 - smooth(t0 + 2.6, t0 + 3.4, u)); const x0 = side < 0 ? 0.062 : 0.125, y0 = side < 0 ? 0.092 : 0.045; if (b.shade) b.shade.visible = k < 0.02; b.position.set(RS[0] + side * (x0 + (0.091 - x0) * k), RS[1] + y0 * (1 - k), 0.052 * k); b.rotation.y = -side * 1.75 * k; const run = smooth(t0 + 0.85, t0 + 1.05, u) * (1 - smooth(t0 + 2.3, t0 + 2.6, u)), m = side > 0 ? sA : sB; m.visible = run > 0.02; m.scale.set(0.4 + 0.6 * run, 0.4 + 0.6 * run, 1); return smooth(t0 + 0.9, t0 + 2.4, u); }; const fa = tip(bA, 1, 0.3), fb = tip(bB, -1, Q.a && Q.b ? 4.0 : 1.2), w2 = stT(s), lv = (Q.a ? 0.0045 * fa : 0) + (Q.b ? 0.0045 * fb : 0), evp = Q.dry ? 1 - smooth(5, 12, w2) : 1, pr = Q.fire ? smooth(2.5, 10, w2) : smooth(2.6, 6, w2), h = lv * evp; dish.fill(0.0012 + h, Q.iron ? A.mix('#1E73D2', '#9FCBE8', smooth(3, 12, w2)) : tale === 'green' ? '#BFE6E6' : '#DDEFF8', 0.42);
          const c1 = Q.cloud ? smooth(1.9, 2.6, w2) * (1 - 0.8 * smooth(6, 12, w2)) : 0, sp1 = 0.12 + 0.88 * smooth(1.9, 4.2, w2); cloud.visible = c1 > 0.02; cloud.scale.set(sp1, sp1, Math.max(1e-4, h)); cloud.position.x = RS[0] - 0.010 * (1 - sp1); cloud.material.opacity = 0.9 * c1; fl.step(s.ta, Q.cloud ? smooth(2.4, 4.4, w2) : 0, 0.0012 + h, smooth(5, 12, w2)); const hp = Q.cloud ? smooth(5, 12, w2) : Q.fire ? pr : Q.dry ? smooth(6, 12, w2) : smooth(4, 12, w2); heap.visible = hp > 0.02 && !Q.iron; heap.scale.set(0.5 + 0.5 * hp, 0.5 + 0.5 * hp, Math.max(0.03, hp)); if (nail) nail.P.forEach((q, i) => nail.tint(i, A.mix('#AEB4BC', '#B9552F', clamp(smooth(2.5, 11, w2) * 1.6 - hsh(i, 8) * 0.6, 0, 1))));
          if (fire) { const on = smooth(1.6, 2.2, u) * (1 - smooth(10, 10.8, u)), fk = on * (0.85 + 0.15 * Math.sin(s.ta * 40)); fire.l.intensity = 0.30 * fk; fire.g.material.opacity = fk; fire.g2.material.opacity = 0.55 * fk; } }
      };
    }, { focus: [0, 0, 0.05], radius: 0.36, frame: tale === 'none' ? [[-0.185, -0.110, 0.0], [0.345, 0.06, 0.135]] : [[-0.118, -0.088, 0.0], [0.250, 0.05, 0.115]], frameN: tale === 'none' ? [[-0.185, -0.130, 0.0], [0.090, 0.10, 0.13]] : [[-0.118, -0.100, 0.0], [0.118, 0.05, 0.215]], view: { theta: -Math.PI / 2, phi: 0.56 } });
    window.A3_7B.room(S, sc, tale === 'none' && named(S).ok || again7(S) ? 1 : 0, nar ? again7(S) ? 0.135 : 0.045 : 0.075); G.draw(g, S, sc, { bg: BG }); if (!sc) return; const L0 = lensAt(g), nT = Object.keys(S.tests7).length;
    if (tale === 'burn') { const k = smooth(1.2, 1.9, S.st) * (1 - smooth(10, 11, S.st)); if (k > 0.01) { const c = g.ctx; c.save(); c.fillStyle = 'rgba(6,10,14,' + (0.62 * k).toFixed(3) + ')'; c.fillRect(0, 0, g.w, g.h); const f9 = G.at(S, [RS[0], RS[1], 0.050]), R9 = 78 + 6 * Math.sin(S.ta * 37) + 5 * Math.sin(S.ta * 53), gr = c.createRadialGradient(f9.x, f9.y, 2, f9.x, f9.y, R9); [[0, 'rgba(255,255,255,'], [0.16, 'rgba(255,255,255,'], [0.32, 'rgba(205,225,255,'], [1, 'rgba(120,160,255,']].forEach(([u, v], i) => gr.addColorStop(u, v + (k * [1, 1, 0.45, 0][i]).toFixed(3) + ')')); c.fillStyle = gr; c.beginPath(); c.arc(f9.x, f9.y, R9, 0, TAU); c.fill(); c.fillStyle = 'rgba(210,225,245,' + k.toFixed(3) + ')'; c.font = '600 12px ' + SANS1; c.textAlign = 'left'; c.fillText('seen through dark glass: never look straight at it', 18, g.h - 52); c.restore(); } }
    if (tale !== 'none') { const gr0 = STORYL[tale].b ? smooth(3.4, 4.8, stT(S)) : STORYL[tale].a ? smooth(3.0, 4.0, S.st) : 1; const gr = gr0 * (M.fits(p.cs, tale).ok ? 1 : 1 - smooth(13.2, 13.9, stT(S))); L0.r *= gr; if (gr > 0.15) { const q = G.at(S, [RS[0], RS[1], 0.006]); window.A3_7B.inset(g, S, G.scene(S, 'story' + tale, lensStory, LOPT), Object.assign({ cam: lcam(S, 's'), from: [q.x, q.y], spot: 9, bg: LBG, title: tale === 'dry' ? 'the water leaves, the sugar stays' : tale === 'burn' ? (S.st < 11 ? 'oxygen joins the metal, atom by atom' : 'joined up: a new substance') : S.st < 11 ? 'atoms trading partners' : 'new partners, new substance', sub: nar || gr < 0.98 ? null : ZOOM + ', slowed down' }, L0)); if (!nar && gr > 0.98) atomKey(g, L0, { chalk: [['Ca', 'calcium'], ['C', 'carbon'], ['O', 'oxygen'], ['Na', 'sodium'], ['Cl', 'chlorine']], burn: [['Mg', 'magnesium'], ['O', 'oxygen']], nail: [['Fe', 'iron'], ['Cu', 'copper'], ['S', 'sulfur'], ['O', 'oxygen']], dry: [['C', 'carbon'], ['O', 'oxygen'], ['H', 'hydrogen']], green: [['Cu', 'copper'], ['C', 'carbon'], ['O', 'oxygen']] }[tale]); } }
    const sx = S.sp || [EV[0] + 0.004, EV[1], 0.030]; if (tale === 'none' && (p.exam === 'none' || S.sp || S.t7 > 4)) G.handle(g, S, S.sp || p.exam === 'none' ? [sx[0] + 0.030, sx[1] - 0.010, sx[2] + 0.012] : [EV[0] + 0.080, EV[1] - 0.022, 0.022], 'spoon', { r: nar ? 11 : 13 }); if (tale === 'none' && p.exam === 'melt') G.handle(g, S, [BAR[0] + (p.mt - 50) / 250 * BL, BAR[1] + 0.008, 0.046], 'slide', { r: nar ? 11 : 13 });
    G.labels(g, S, [{ at: [BAR[0] + BL * 0.35, BAR[1], 0.04], text: 'melting bar', side: 't' }, { at: [WB[0], WB[1], 0.06], text: nar ? 'water' : '100 mL of water', side: 'l' }, nar && { at: [OIL[0], OIL[1], 0.095], text: 'oil', side: 't' }, { at: [EV[0], EV[1], 0.012], text: 'the evidence', side: 'l' }].filter((q, i) => q && tale === 'none' && (!nar || i < 3)), { avoid: tale !== 'none' ? [{ x: L0.x - L0.r - 8, y: L0.y - L0.r - 8, w: 2 * L0.r + 30, h: 2 * L0.r + 34 }] : [] });
    if (tale === 'none' && !nar) tagAt(S, g, [OIL[0] + 0.030, OIL[1], 0.045], 'oil', 12, -9);
    const J7 = named(S), next = tale === 'none' && J7.ok; S._rows = null; S._chips = []; if (next) window.A3_7B.strip(g, S, { q: 'It is ' + TB[p.say].name + '. Which spill leaves it in the dish?', opts: Object.keys(STO).map(k => [k, Cap(STO[k].goes)]).concat([['back', '◀ The table']]), now: 'none', plain: true, key: 'story' }); else if (tale === 'none') { if (nar) { if (nT && S.auto7 !== p.cs + '|' + nT) { S.auto7 = p.cs + '|' + nT; S.cardOpen = 0; } const b = kit().cardSlot(g, S, 'property table', 0); if (b) tableCard(S, g, b.x, b.y, b.w, Math.min(21, (g.h - b.y - 54) / 13)); } else { const w = Math.min(330, g.w * 0.415), rh = Math.min(25, (g.h - 70 - 56) / 13); tableCard(S, g, g.w - w - 12, 70, w, rh); }
    }
    else if (again7(S)) window.A3_7B.strip(g, S, { q: 'That is not what lay in the dish. Try another spill:', opts: Object.keys(STO).map(k => [k, Cap(STO[k].goes)]), now: p.story, key: 'story' });
    const v = p.exam !== 'none' ? M.measure(p.cs, p.exam, S.n7[p.exam] || 1) : null, busy = S.t7 < 4, fit = tale !== 'none' && M.fits(p.cs, tale).ok, stl = tale !== 'none' ? STO[tale] : null;
    kit().header(g, S.tell && !stl ? S.tell.text : next ? Cap(TB[p.say].name) + ': the only row your evidence leaves. Now replay the spill' : p.story !== 'none' && !stl ? p.say !== 'none' && nT < 2 ? 'One test is not enough. Do a second one, then replay the spill' : 'Name the solid first, from your tests. Then you can replay the spill' : stl ? (stT(S) < 12 ? 'Replaying the spill: ' + stl.goes : fit ? 'The same evidence! ' + stl.line : 'This story ends in the wrong dish: ' + stl.leaves) : p.exam === 'melt' ? (meltAt(S) && p.mt >= meltAt(S) ? 'It melts and turns brown at about ' + f0(meltAt(S)) + ' °C' : 'At ' + f0(p.mt) + ' °C it is still solid' + (p.mt >= 290 ? ': it does not melt below 300 °C' : '. Slide it to a hotter place')) : p.exam === 'dissolve' ? (busy ? 'Stirring a spoonful into 100 mL of water…' : C.dissolves ? 'It has dissolved: the water is clear' : 'It has not dissolved: the solid lies on the bottom') : p.exam === 'density' ? (busy ? 'Tipping ' + f1(v.mass_g) + ' g into the oil…' : f1(v.mass_g) + ' g raised the oil from ' + f1(v.from_mL) + ' to ' + f1(v.to_mL) + ' mL') : 'The dome is off. What is this solid?',
      stl ? 'case ' + p.cs + ' · the dish from Bench 4 on the left, your replay on the right' : 'case ' + p.cs + ' · tests done: ' + nT + ' · rows crossed out: ' + Object.keys(S.cross || {}).length + ' of 12 · ' + (next ? 'choose a spill below' : nT ? 'tap a row that your evidence rules out' : 'carry the spoon to a test'));
  }

  /* ============================================================
     THE HAND ON THE STAGE
     ============================================================ */
  function onDrag(S, e) {
    const p = S.p, G = window.GL3, on = e.phase !== 'end'; if (e.phase === 'start') S.held = e.id; const drop = () => { if (e.phase === 'end') S.held = null; };
    if (e.id === 'jacket' && on) p.jac = st(along(S, e, [0.040, 0, jacZ(0) + JH / 2], [0.040, 0, jacZ(1) + JH / 2]), 0.05, 0, 1);
    if (e.id === 'lens' && e.phase === 'move') { const c = { ice: [0.018, 0, BZ + 0.047], water: [-0.022, -0.012, BZ + 0.018], bubble: [0.006, -0.012, BZ + 0.030], tube: [0, 0, TTOP - 0.012] }; let b = 1e9; Object.keys(c).forEach(k => { const q = G.at(S, c[k]), d = Math.hypot(q.x - e.x, q.y - e.y); if (d < b) { b = d; p.look = k; } }); }
    if (e.id === 'clock' && on) { S.dip = true; S.ts = clamp(along(S, e, [RAIL[0], RAIL[2] + 0.004, 0.018], [RAIL[1], RAIL[2] + 0.004, 0.018]), 0, 1) * 2 * HR; }
    if (e.id === 'nail' && e.phase === 'move') { const u = along(S, e, [CX2, 0, SURF2 - p.depth / 100 + 0.075], [CX2, 0, SURF2 - p.depth / 100 + 0.175]) * 0.1; if (!S.dip) S.lift = clamp(u, p.depth / 100 - 0.05, p.depth / 100 + 0.014); else S.pullUp = clamp(u, 0, 0.10); }
    if (e.id === 'nail' && e.phase === 'end') { S.pullUp = 0; const d = p.depth - S.lift * 100; if (!S.dip && d > 0.25) { p.depth = st(d, 0.5, 0.5, 5); S.lift = 0; S.ts = 0; S.dip = true; } }
    if (e.id === 'drop') { S.leg = 0; S.auto = 0; const [x, y] = onPlane(S, e, 0.156), d = S.drop; if (on) { d.sx = e.x; d.sy = e.y; d.px = clamp(x, -0.16, 0.16); d.py = clamp(y, -0.05, 0.12); if (e.phase === 'start') { d.nb = null; d.rest = 0; d.dip = 0; } if (d.nb && Math.abs(d.px - BOT[d.nb]) > 0.040) d.dip = Math.min(d.dip || 0, 0.3); hang(d); } else if (d.load && d.y < 0.05) { const w = WELLS.reduce((a, b) => Math.abs(d.x - WX[a]) < Math.abs(d.x - WX[b]) ? a : b); if (Math.abs(d.x - WX[w]) < 0.034) { pour(S, d.load, w); S.leg = 3; S.wait = 0.8; } } else if (!d.load && !on) { S.dry3 = 4; S.leg = 3; S.wait = 0.3; } }
    if (e.id === 'probe') { if (e.phase === 'start') S.pull = 0; const [x, y] = onPlane(S, e, PRH[2]); if (e.phase === 'move') { S.pull += Math.abs(e.dx) + Math.abs(e.dy); S.pz = [clamp(x - PRH[0], -0.15, 0.13), clamp(y - PRH[1], -0.05, 0.06), 0.012]; } if (!on) { const a = S.pz; S.pz = null; if (S.pull < 6 || !a) p.probe = p.probe === 'in' ? 'out' : 'in'; else { const w = WELLS.reduce((m, b) => Math.abs(a[0] - WX[m]) < Math.abs(a[0] - WX[b]) ? m : b); if (Math.abs(a[0] - WX[w]) < 0.032 && Math.abs(a[1]) < 0.034) { p.well = w; if (S.wells[w]) p.bot = S.wells[w].b; p.probe = 'in'; } else p.probe = 'out'; } } }
    if (e.id.startsWith('tool') && e.id !== 'tool') { const k = e.id.slice(4); if (e.phase === 'start') S.pull = 0; if (e.phase === 'move') { S.pull += Math.abs(e.dx) + Math.abs(e.dy); const [x, y] = onPlane(S, e, 0.03); S.tz = [clamp(x, -0.15, 0.15), clamp(y, -0.13, 0.04), 0.03]; } if (e.phase === 'end') { const y = S.tz ? S.tz[1] : 0; if (S.pull < 6 || y > TY + 0.025) p.tool = k; S.tz = null; } }
    if (e.id === 'wheel' && on && S._wheel) { let a = (-Math.PI / 2 - Math.atan2(e.y - S._wheel[1], e.x - S._wheel[0])) / TAU; a = ((a % 1) + 1) % 1; const v = clamp(a / 0.9, 0, 1) * 100, was = p.rew; if (Math.abs(v - was) < 55) p.rew = st(v, 1, 0, 100); }
    if (e.id === 'burner' && on) p.burn = st(along(S, e, [BNX(0), 0.02, 0.045], [BNX(1), 0.02, 0.045]), 0.05, 0, 1);
    if (e.id === 'magnet' && on) { p.mag = st(along(S, e, [DX(0), DY, 0.070], [DX(20), DY, 0.070]) * 20, 0.5, 0, 20); }
    if (e.id === 'lamp' && on) p.lamp = st(along(S, e, [-0.012, 0.075, LZ(0) + 0.05], [-0.012, 0.075, LZ(1) + 0.05]), 0.05, 0, 1);
    if (e.id === 'pen') { const h = p.sample === 'chalk' ? 0.13 : 0.180, [x, y] = onPlane(S, e, h), X = [clamp(x - 0.024, -0.075, 0.085), clamp(y - 0.018, -0.045, 0.085)]; if (on) { const a = S.pen || X, l = Math.hypot(X[0] - a[0], X[1] - a[1]), n = Math.min(24, Math.ceil(l / 0.0015)); if (e.phase === 'move') for (let i = 1; i <= n; i++) { const q = [a[0] + (X[0] - a[0]) * i / n, a[1] + (X[1] - a[1]) * i / n]; if (Math.hypot(q[0] - D6[0], q[1] - D6[1]) < DR - 0.001) brush(S, q[0], q[1], 0.009); } S.pen = X; } }
    if (e.id === 'spoon') { const [x, y] = onPlane(S, e, 0.045); if (on) S.sp = [clamp(x - 0.030, -0.22, 0.12), clamp(y + 0.010, -0.10, 0.12), 0.050]; else { const q = S.sp || [0, 0]; S.sp = null; if (q[1] > 0.055 && q[0] > BAR[0] - 0.02 && q[0] < BAR[0] + BL + 0.02) { p.exam = 'melt'; p.mt = st(barT(q[0]), 5, 50, 300); } else if (Math.hypot(q[0] - WB[0], q[1] - WB[1]) < 0.045) p.exam = 'dissolve'; else if (Math.hypot(q[0] - OIL[0], q[1] - OIL[1]) < 0.040) p.exam = 'density'; } }
    if (e.id === 'slide' && on) p.mt = st(50 + 250 * along(S, e, [BAR[0], BAR[1] + 0.008, 0.046], [BAR[0] + BL, BAR[1] + 0.008, 0.046]), 5, 50, 300);
    drop();
  }
  function drawStage(S, g) { ({ physical: drawPhysical, chemical: drawChemical, signs: drawSigns, confusing: drawConfusing, properties: drawProperties, reversible: drawReversible, unknown: drawUnknown })[S.p.setup](S, g); }

  /* ============================================================
     PLOTS — what has happened so far, and the case file
     ============================================================ */
  const F0 = '"IBM Plex Sans",sans-serif';
  /* a table that is written as the student earns each entry. cols: [title, share of the width]; rows: [[text, colour?], …] */
  function grid(g, cols, rows, o) {
    o = o || {}; const c = g.ctx, T = g.theme, x0 = 12, w = g.w - 24, tot = cols.reduce((a, q) => a + q[1], 0), X = []; let u = x0; cols.forEach(q => { X.push([u, w * q[1] / tot]); u += w * q[1] / tot; }); const y0 = o.y0 || 8, H = (o.h || g.h - y0 - 8), hh = Math.min(34, H / (rows.length + 1)), rh = Math.min(o.rh || 46, (H - hh) / rows.length), fs = Math.min(13.5, Math.max(11, rh * 0.42));
    c.save(); c.textBaseline = 'middle'; cols.forEach((q, i) => { c.textAlign = i ? 'center' : 'left'; c.fillStyle = T.accent; c.font = '600 ' + Math.min(fs, 12.5) + 'px ' + F0; two(c, q[0], X[i][0] + (i ? X[i][1] / 2 : 0), y0 + hh / 2, X[i][1] - 6, 13); });
    rows.forEach((r, k) => { const y = y0 + hh + rh * k; if (r.on) { c.fillStyle = g.alpha(T.accent, 0.13); c.fillRect(x0 - 5, y + 1, w + 10, rh - 2); } c.strokeStyle = g.alpha(T['text-3'], 0.35); c.lineWidth = 1; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + w, y); c.stroke(); r.forEach((q, i) => { const [t, col, b] = Array.isArray(q) ? q : [q]; c.textAlign = i ? 'center' : 'left'; c.fillStyle = col || (i ? T.text : T['text-2']); c.font = (b || !i ? '600 ' : '500 ') + fs + 'px ' + F0; two(c, t, X[i][0] + (i ? X[i][1] / 2 : 0), y + rh / 2, X[i][1] - 6, fs + 1.5); }); }); c.restore(); return y0 + hh + rh * rows.length;
  }
  function two(c, t, x, y, w, lh) { t = String(t); if (c.measureText(t).width <= w || !t.includes(' ')) { c.fillText(t, x, y, w); return; } const W = t.split(' '); let a = '', i = 0; while (i < W.length && (!a || c.measureText(a + ' ' + W[i]).width <= w)) a = a ? a + ' ' + W[i++] : W[i++]; const b = W.slice(i).join(' '); if (!b) { c.fillText(a, x, y, w); return; } c.fillText(a, x, y - lh / 2, w); c.fillText(b, x, y + lh / 2, w); }
  const OKC = '#9FE0A8', NOC = '#FFB0A8', TAG = '#FFD36B';
  function trail(S, key, x, y, dx) { const L1 = S._tr = S._tr || {}, k = L1.key === key ? L1 : (L1.key = key, L1.P = [], L1); if (S.ts < (k.last || 0) - 1e-6) k.P = []; k.last = S.ts; const e = k.P[k.P.length - 1]; if (!e || Math.abs(x - e[0]) >= dx) k.P.push([x].concat(y)); if (k.P.length > 1500) k.P.splice(0, 300); return k.P; }
  function plot1(S, g) {
    const p = S.p, K = kit(), T = g.theme, c = g.ctx; c.clearRect(0, 0, g.w, g.h);
    if (p.setup === 'physical') {
      const s = S.b, P0 = trail(S, 'b' + p.ice + '|' + p.over, S.ts, [s.T, s.air_mL + s.steam_mL], 4), t1 = Math.max(600, Math.ceil(S.ts / 300) * 300), Kk = K.plotKey(g, [{ c: '#FFB27A', label: 'water, °C' }, { c: '#7FC8FF', label: 'gas in the tube, mL (×4)' }]), P = g.Plot({ xmin: 0, xmax: t1 / 60, ymin: 0, ymax: 110, pad: { t: Kk.t }, xlabel: 'time (minutes)', ylabel: '°C', xticks: Array.from({ length: 6 }, (_, i) => i * t1 / 300), xfmt: v => (v % 1 ? v.toFixed(1) : f0(v)), yfmt: f0 }).frame();
      P.clip(() => { P.line(P0.map(q => [q[0] / 60, q[1]]), '#FFB27A', 2.4); P.line(P0.map(q => [q[0] / 60, q[2] * 4]), '#7FC8FF', 2.4); P.dot(S.ts / 60, s.T, 4, '#FFB27A'); P.dot(S.ts / 60, (s.air_mL + s.steam_mL) * 4, 4, '#7FC8FF'); }); Kk.draw(P); return;
    }
    if (p.setup === 'chemical') {
      const R = nailOf(p), tot = R.at(0).cuLeft_mg, ymax = Math.max(40, Math.ceil(tot / 20) * 20), Kk = K.plotKey(g, S.far >= HR ? [{ c: '#7FB2FF', label: 'copper in the liquid, mg' }, { c: '#E08A5B', label: 'copper on the metal, mg' }] : [{ c: '#E08A5B', label: 'new solid on the metal, mg' }]), P = g.Plot({ xmin: 0, xmax: 2, ymin: 0, ymax, pad: { t: Kk.t }, xlabel: 'time (hours)', ylabel: 'mg', xticks: [0, 0.5, 1, 1.5, 2], xfmt: v => String(v), yfmt: f0 }).frame(), n = Math.max(1, Math.round(S.ts / 120)), pts = Array.from({ length: n + 1 }, (_, i) => S.ts * i / n);
      P.clip(() => { if (S.far >= HR) P.line(pts.map(t => [t / HR, R.at(t).cuLeft_mg]), '#7FB2FF', 2.4); P.line(pts.map(t => [t / HR, R.at(t).cu_mg]), '#E08A5B', 2.4); const r = R.at(S.ts); if (S.far >= HR) P.dot(S.ts / HR, r.cuLeft_mg, 4, '#7FB2FF'); P.dot(S.ts / HR, r.cu_mg, 4, '#E08A5B'); }); Kk.draw(P); return;
    }
    if (p.setup === 'signs') { const W3 = { bubbles: ['bubbles', '#8FD0FF', 1], solid: ['new solid', '#F2F2EA', 1], warm: ['warmer', '#FFB27A', 1], none: ['no change', T['text-3']], look: ['looks the same', T['text-3']] }; grid(g, [['5 mL of this', 1.25]].concat(WELLS.map(w => ['into ' + WN[w], 1])), BOTS.map(b => [Cap(BN[b])].concat(WELLS.map(w => S.log[b + w] ? W3[S.log[b + w]] : ['?', g.alpha(T['text-3'], 0.7)]))), { rh: 60 }); return; }
    if (p.setup === 'confusing') {
      const R = PRUN(p), D = S.done4 || {}, say = { lime: p.pair === 'bubbles' ? ['milky', 'milky'] : ['stays clear', 'stays clear'], thermo: [sg(R.L.dT) + ' °C', sg(R.R.dT) + ' °C'], paper: p.pair === 'colour' ? ['one green band', 'a blue and a yellow band'] : ['no colour', 'no colour'], dry: p.pair === 'bubbles' ? ['nothing left', 'white solid'] : p.pair === 'colour' ? ['green stain', 'green stain'] : [f1(R.L.dry_g) + ' g of cubes', f1(R.R.dry_g) + ' g of thin crystals'] };
      grid(g, [['Test', 1], ['Left glass', 1], ['Right glass', 1.1], ['Tells them apart?', 0.85]], TOOLS.map(k => { const r = D[k] ? [Cap(TOOLN[k]), say[k][0], say[k][1], M.pair.splits(p.pair, k) ? ['yes', OKC, 1] : M.pair.differs(p.pair, k) ? ['a clue', TAG, 1] : ['no', NOC, 1]] : [Cap(TOOLN[k]), '?', '?', '?']; r.on = p.tool === k; return r; }), { rh: 52 }); return;
    }
    if (p.setup === 'properties') {
      const B = M.glow.before(p.Sg), A = S.g5.done ? M.glow.after(S.g5) : B, t = S.tests5, q = '?', same = !S.g5.done;
      grid(g, [['Property', 1.05], ['Iron', 0.8], ['Sulfur', 0.8], ['The mix, before', 1], ['After', 1]], [['Pulled by a magnet', 'yes', 'no', S.swB ? 'the iron is' : q, t.magnet ? (A.pull < 0.02 ? ['no', TAG, 1] : ['only spare iron', TAG, 1]) : q], ['Colour', 'grey', 'yellow', 'grey and yellow', same ? q : ['black', TAG, 1]], ['Density, g/mL', '7.9', '2.1', f1(B.density), t.density ? [f1(A.density), TAG, 1] : q], ['Melts at, °C', '1,538', '115', 'each at its own', t.melt ? ['about 1,190', TAG, 1] : q]], { rh: 48 }); return;
    }
    if (p.setup === 'reversible') {
      const E = S.tray || {}, at = (a, b) => Object.keys(E).filter(k => E[k][0] === a && E[k][1] === b).map(k => ({ cuso4: 'copper sulfate', wax: 'candle wax', chalk: 'crushed chalk', sugar: 'burnt sugar' })[k]).join(', '), cell = (a, b) => { const t = at(a, b); return t ? [t, TAG, 1] : ['?', g.alpha(T['text-3'], 0.7)]; };
      grid(g, [['', 0.8], ['Still the same substance', 1], ['A new substance', 1]], [['It went back', cell('yes', 'same'), cell('yes', 'new')], ['It did not go back', cell('no', 'same'), cell('no', 'new')]], { rh: 84 }); return;
    }
    const t = S.tests7, n = S.n7, cs = CS[p.cs], one = k => Object.keys(TB).filter(q => M.allowed(p.cs, k === 'look' ? { look: 1 } : { [k]: n[k] || 1 }, q).ok).length, D = t.density ? M.measure(p.cs, 'density', n.density || 1) : null, mt = t.melt ? meltAt(S) : 0, no = ['not done', g.alpha(T['text-3'], 0.8)], can = k => 'up to ' + one(k) + ' of 12';
    const y = grid(g, [['Your evidence', 1.0], ['What you found', 1.7], ['Rows it can rule out', 1.0]], [['Looking', cs.is === 'cu' ? 'red-brown grains' : 'a white solid', can('look')], ['Into water', t.dissolve ? (cs.dissolves ? 'it dissolved' : 'it stayed at the bottom') : no, t.dissolve ? can('dissolve') : '–'], ['On the hot bar', t.melt ? (mt ? 'melted near ' + f0(mt) + ' °C' : 'no melting up to 300 °C') : no, t.melt ? can('melt') : '–'], ['Into oil', D ? f1(D.mass_g) + ' g, ' + f1(D.from_mL) + ' → ' + f1(D.to_mL) + ' mL' : no, D ? can('density') : '–']], { rh: 44, h: g.h - 56 });
    c.save(); c.font = '600 13px ' + F0; c.fillStyle = TAG; c.textBaseline = 'middle'; const left = Object.keys(TB).filter(k => !(S.cross || {})[k]); c.fillText(left.length > 3 ? left.length + ' rows still stand' : 'Still standing: ' + left.map(k => TB[k].name).join(', '), 12, y + 20, g.w - 24); c.restore();
  }
  const Cap = s => s[0].toUpperCase() + s.slice(1);
  function plot2(S, g) {
    const c = g.ctx, T = g.theme, F = S.file || {}, nar = g.w < 460; c.clearRect(0, 0, g.w, g.h); c.save(); c.textBaseline = 'middle'; const n = SETUPS.length, h = Math.min(44, (g.h - 12) / n);
    SETUPS.forEach((s, i) => { const y = 6 + h * (i + 0.5), on = s.value === S.p.setup, got = F[s.value]; if (on) { c.fillStyle = g.alpha(T.accent, 0.13); c.fillRect(6, y - h / 2 + 1, g.w - 12, h - 2); } c.strokeStyle = got ? OKC : g.alpha(T['text-3'], 0.7); c.lineWidth = 1.6; c.beginPath(); c.arc(22, y, 8, 0, TAU); c.stroke(); if (got) { c.beginPath(); c.moveTo(18, y); c.lineTo(21, y + 3.5); c.lineTo(26.5, y - 4); c.stroke(); }
      const say = got ? (s.value === 'unknown' ? 'Bench 4: ' + got : LINES[s.value]) : s.label + ' — not answered yet'; c.textAlign = 'left'; c.fillStyle = got ? T.text : T['text-3']; const fs = Math.min(13, h * 0.36); c.font = (got ? '600 ' : '500 ') + fs + 'px ' + F0; two(c, say, 40, y, g.w - 52, fs + 1.5); }); void nar; c.restore();
  }

  /* ============================================================
     READOUTS AND WORDS
     ============================================================ */
  const clock = s => { const m = Math.round(s / 60); return m < 60 ? [String(m), 'min'] : [(m / 60).toFixed(1), 'h']; };
  function readouts(S) {
    const p = S.p;
    if (p.setup === 'physical') { const s = S.b, C = S.cold; return [{ label: 'Water', value: s.T.toFixed(1), unit: '°C', flag: 'accent' }, { label: 'Ice left', value: f0(s.ice), unit: 'g' }, { label: 'Gas in the tube', value: f1(s.air_mL + s.steam_mL), unit: 'mL', hint: p.over === 'open' ? 'tube mouth open' : 'stopper in' }, { label: 'Before cooling', value: C ? f0(C.from) : '–', unit: C ? 'mL' : '' }, { label: 'After cooling', value: C ? f1(C.to) : '–', unit: C ? 'mL' : '', hint: 'ice jacket ' + (p.jac > 0.5 ? 'on' : 'off') + ' · lens ' + PLACE[p.look] }]; }
    if (p.setup === 'chemical') { const r = nailOf(p).at(S.ts), ok = S.far >= HR, [a, u] = clock(S.ts); return [{ label: 'Time', value: a, unit: u, flag: 'accent' }, { label: ok ? 'Copper on the metal' : 'New solid on the metal', value: f0(r.cu_mg), unit: 'mg', hint: METAL[p.metal] }, { label: ok ? 'Copper in the liquid' : 'What is in the liquid?', value: ok ? f0(r.cuLeft_mg) : '?', unit: ok ? 'mg' : '', hint: p.g100 < 0.05 ? 'plain water' : f0(r.blue * 100) + ' % of the blue is left' }, { label: ok ? 'Iron gone into the liquid' : 'What left the metal?', value: ok ? f0(r.fe_mg) : '?', unit: ok ? 'mg' : '' }, { label: 'What came out', value: !ok ? '?' : r.cu_mg < 0.5 ? 'nothing new' : p.name === 'none' ? 'name it' : p.name === 'right' ? '✓ named' : 'not yet', hint: ok && p.name !== 'none' ? nameSay(p) : ok && r.cu_mg >= 0.5 ? 'tap a name on the stage' : ok ? '' : p.name !== 'none' ? 'your guess: ' + NAMES.find(n => n.value === p.name).label.toLowerCase() + ' · check it after an hour' : 'after an hour', flag: ok && p.name === 'right' ? 'ok' : '' }]; }
    if (p.setup === 'signs') { const q = S.wells[p.well], R = q && wellRun(q.b, p.well, q.k), r = R && R.at(q.t); return [{ label: 'You added', value: q ? { acid: 'acid', carb: 'carbonate', water: 'water' }[q.b] : '–', hint: (q ? 'to ' : 'next: ' + { acid: 'acid', carb: 'carbonate', water: 'water' }[p.bot] + ' into ') + WN[p.well] + ', ' + ({ 1: 'full', 0.5: 'half', 0.25: 'quarter' })[p.k] + ' strength' }, { label: 'Probe', value: p.probe === 'in' ? (r ? r.T : 21).toFixed(1) : '–', unit: p.probe === 'in' ? '°C' : '', flag: 'accent', hint: p.probe === 'in' ? 'in the ' + WN[p.well] + ' well' : 'not in a well yet' }, { label: 'Change', value: p.probe === 'in' ? r ? sg(r.T - 21) : '0.0' : '–', unit: p.probe === 'in' ? '°C' : '' }, { label: 'Mixtures tried', value: String(Object.keys(S.log).length), unit: 'of 12' }, { label: 'Reactions found', value: String(Object.values(S.log).filter(v => v !== 'none' && v !== 'look').length), hint: 'looking with ' + (p.eyes === 'thermal' ? 'the thermal camera' : 'your eyes') }]; }
    if (p.setup === 'confusing') { const l = sideAt(S, 'L'), r = sideAt(S, 'R'), T = p.tool === 'thermo' && S.tt > 3, V = verdict(S); return [{ label: 'Left glass', value: T ? f1(l.probe) : '?', unit: T ? '°C' : '', hint: PAIRW[p.pair].L.join(' ') }, { label: 'Right glass', value: T ? f1(r.probe) : '?', unit: T ? '°C' : '', hint: PAIRW[p.pair].R.join(' ') }, { label: 'Test', value: p.tool === 'none' ? 'none yet' : TOOLN[p.tool], flag: 'accent' }, { label: 'Lens rewound', value: f0(p.rew), unit: '%' }, { label: 'My verdict', value: { none: '–', left: 'left', right: 'right', both: 'both', neither: 'neither' }[p.verdict], hint: V.text, flag: V.ok ? 'ok' : '' }]; }
    if (p.setup === 'properties') { const s = S.g5, a = s.done ? M.glow.after(s) : null; return [{ label: 'Iron + sulfur', value: '7.0 + ' + f1(p.Sg), unit: 'g' }, { label: 'End of the tube', value: f0(s.T), unit: '°C', flag: 'accent', hint: 'burner ' + (p.burn > 0.5 ? 'under the tube' : 'away') }, { label: 'Glow has reached', value: f0(s.front * 100), unit: '%', hint: s.done ? 'gone right along' : s.lit ? 'moving by itself' : 'not lit' }, { label: 'Magnet over', value: Math.abs(p.mag - MB) < 1.6 ? 'before' : Math.abs(p.mag - MA) < 1.6 ? 'after' : 'nothing' }, { label: 'Density of the black solid', value: S.tests5.density && a ? f1(a.density) : '?', unit: S.tests5.density && a ? 'g/mL' : '', hint: p.test === 'melt' ? 'data book: melts near 1,190 °C' : p.test === 'density' ? (S.tests5.density && a ? f1(7 + p.Sg) + ' g ÷ ' + f1((7 + p.Sg) / a.density) + ' mL' : 'mass ÷ the rise of the water') : 'iron 7.9 · sulfur 2.1' }]; }
    if (p.setup === 'reversible') { const s = S.d6; return [{ label: 'Dish', value: f0(s.T), unit: '°C', flag: 'accent', hint: 'lamp ' + (p.lamp < 0.1 ? 'up' : p.lamp > 0.8 ? 'close' : 'part way down') }, { label: 'Balance', value: f1(s.mass_g), unit: 'g' }, { label: 'Where the drops fall', value: f0(S.Tpt || s.T), unit: '°C' }, { label: 'Water added', value: f1(S.wet || 0), unit: 'mL' }, { label: 'Boxes filled', value: String(Object.keys(S.tray || {}).length), unit: 'of 4', hint: boxSay(S), flag: (S.saw || {})[p.sample] && p.box === BOXOF[p.sample] ? 'ok' : '' }]; }
    const n = Object.keys(S.tests7).length, J = named(S); return [{ label: 'Case', value: String(p.cs), flag: 'accent' }, { label: 'Tests done', value: String(n), unit: 'of 3' }, { label: 'On the bar', value: p.exam === 'melt' ? f0(p.mt) : '–', unit: p.exam === 'melt' ? '°C' : '' }, { label: 'You say it is', value: p.say === 'none' ? '–' : TB[p.say].name, hint: J.text, flag: J.ok ? 'ok' : '' }, { label: 'Your story', value: p.story === 'none' ? '–' : storyOf(S) === 'none' ? 'not yet' : stT(S) < 12 ? 'running' : M.fits(p.cs, p.story).ok ? 'fits' : 'does not fit', hint: p.story === 'none' ? 'replay the spill' : storyOf(S) === 'none' ? 'name the solid first' : STO[p.story].goes, flag: storyOf(S) !== 'none' && stT(S) >= 12 && M.fits(p.cs, p.story).ok ? 'ok' : '' }];
  }
  /* the student's own verdict on a pair: taken only after a test that can split it */
  function verdict(S) { const p = S.p, D = S.done4 || {}, k = TOOLS.find(t => D[t] && M.pair.splits(p.pair, t)); if (p.verdict === 'none') return { ok: false, text: 'where is a new substance made?' }; if (!k && S.rewound) return { ok: false, text: 'the lens shows it, but no real detective has one: find a test that tells them apart' }; if (!k) return { ok: false, text: 'not tested yet: find a test that tells them apart' }; const ok = p.verdict === NEWSIDE[p.pair]; return { ok, text: ok ? 'your evidence: ' + TOOLN[k] : 'look again at ' + TOOLN[k] }; }
  const NAMES = [{ value: 'none', label: 'Not named yet' }, { value: 'same', label: 'Iron + copper sulfate' }, { value: 'rust', label: 'Rust + water' }, { value: 'right', label: 'Iron sulfate + copper' }, { value: 'gone', label: 'Iron copper sulfate' }];
  const nameSay = p => ({ right: 'the metals changed places, so the names do too', same: 'that is what went in', rust: 'there is no rust here: the solid is copper', gone: 'the two metals did not join: they swapped' })[p.name] || '';
  /* the solid is named only on tested evidence */
  function named(S) { const p = S.p; if (p.say === 'none') return { ok: false, text: 'cross out rows, then name it' }; const a = evid(S, p.say), n = standing(S).length; const m = Object.keys(S.tests7).length; return a.ok ? { ok: false, text: a.why } : n > 1 ? { ok: false, text: 'your tests still fit ' + n + ' rows: do another' } : m < 2 ? { ok: false, text: 'it fits, but on one test: check it with a second' } : { ok: true, text: 'the only row your evidence leaves' }; }

  const PLAIN = {
    physical: 'Melting, boiling and turning back to liquid change how far apart the molecules are, not what they are. It is water all the way.',
    chemical: 'In a chemical change the atoms change partners. No atom turns into another kind, and new partners make new substances.',
    signs: 'Bubbles, a new solid, a new colour, light, a smell or a change of temperature are clues that a new substance may have formed. Some clues need an instrument.',
    confusing: 'A clue on its own is not proof. Two changes can look alike; a good test is one that comes out differently for the two.',
    properties: 'Every substance has its own properties: density, melting point, whether a magnet pulls it. If the properties are new, the substance is new.',
    reversible: 'Going back does not decide it. Ask instead: did a new substance form? Some physical changes cannot be undone, and some chemical ones can.',
    unknown: 'To name a substance, compare several measured properties with a table and keep only what fits them all. Then name the change from what went in and what came out.'
  };
  function equation(S) {
    const p = S.p, E = L.E, ar = ' ' + E.op('→') + ' ', pl = ' + ';
    if (p.setup === 'physical') return 'ice' + ar + 'liquid water' + ar + (S.cold && S.cold.hot ? 'water as a gas' : '?');
    if (p.setup === 'chemical') return S.far >= HR && nailOf(p).at(2 * HR).cu_mg < 0.5 ? METAL[p.metal].replace('wire', '').trim().replace('iron nail', 'iron').replace('steel wool', 'iron') + pl + (p.g100 < 0.05 ? 'water' : 'copper sulfate') + ar + 'no reaction' : S.far >= HR ? 'iron' + pl + 'copper sulfate' + ar + 'iron sulfate' + pl + 'copper' : 'iron' + pl + 'blue liquid' + ar + '?';
    if (p.setup === 'signs') { const k = p.bot + p.well, R = S.log[k]; return Cap(BN[p.bot]) + pl + WN[p.well] + ar + (!R || R === 'look' ? '?' : R === 'none' ? 'no reaction' : { acidsoda: 'salt + water + carbon dioxide', acidnaoh: 'salt + water', carbcacl: 'calcium carbonate + salt', carbcuso: 'copper carbonate + salt' }[k]); }
    if (p.setup === 'confusing') { const ok = TOOLS.some(t => (S.done4 || {})[t] && M.pair.splits(p.pair, t)); return !ok ? 'left glass: ? · right glass: ?' : p.pair === 'bubbles' ? 'baking soda' + pl + 'vinegar' + ar + 'sodium acetate' + pl + 'water' + pl + 'carbon dioxide' : p.pair === 'colour' ? 'blue indicator' + pl + 'acid' + ar + 'a new, yellow form of it' : 'magnesium hydroxide' + pl + 'acid' + ar + 'magnesium chloride' + pl + 'water'; }
    if (p.setup === 'properties') return 'iron' + pl + 'sulfur' + ar + (S.g5.done ? 'iron sulfide' : '?');
    if (p.setup === 'reversible') return p.sample === 'cuso4' ? 'white powder' + pl + 'water' + ar + 'blue crystals (heat takes the water out again)' : p.sample === 'wax' ? 'solid wax' + ar + 'liquid wax' + ar + 'solid wax' : p.sample === 'chalk' ? 'chalk stick' + ar + 'chalk powder' : 'sugar' + ar + 'black carbon' + pl + 'water as a gas';
    return storyOf(S) === 'none' ? 'what went in' + ar + 'what came out' : stT(S) < 12 ? STO[p.story].goes + ar + '?' : STO[p.story].line;
  }
  const NOTE = {
    physical: 'The gas takes up about 1,700 times the room of the liquid, because its molecules are about 12 times farther apart. The molecules themselves do not grow or break. In symbols, H₂O stays H₂O. The millilitre or so that will not shrink is air that had been dissolved in the water.',
    chemical: 'In symbols: Fe + CuSO₄ → FeSO₄ + Cu. The dissolved copper atoms carry an electric charge, and so do the iron atoms that go into the liquid. The pale green of the iron sulfate is too faint to see here.',
    signs: 'In symbols: HCl + NaOH → NaCl + H₂O gives out heat. In 5 mL of a watered-down solution that is only a couple of degrees, which no eye can see. (“Dilute” means watered down.) Baking soda with acid takes heat in, so that well cools a little.',
    confusing: 'Limewater turns milky with any carbon dioxide, whether it was made a moment ago or put in at a factory. It proves which gas, not where it came from.',
    properties: 'In symbols: Fe + S → FeS, always 7 parts of iron to 4 parts of sulfur by mass (55.8 : 32.1). Whatever is over stays as it was. An old test adds acid to the black solid; it makes a poisonous gas, so we do not do it.',
    reversible: 'In symbols: CuSO₄ + 5H₂O → CuSO₄·5H₂O. Some books call this physical. We call it chemical: water is built into the blue crystal at fixed places in a fixed amount, and without it the solid has another colour, another density (3.6 instead of 2.3 g/mL) and another pattern of atoms.',
    unknown: 'Real measurements scatter a little, so a value matches when it is close, not only when it is equal. Your oil is read to 0.1 mL, so the rise may be 0.1 mL out: tap “measure again” to see it move.'
  };

  /* ============================================================
     PREDICT FIRST
     ============================================================ */
  const o = (v, label) => ({ v, label });
  const PREDICT = {
    physical: { ask: 'When water boils, what fills the big bubbles?', options: [o('air', 'Air'), o('split', 'Hydrogen and oxygen'), o('water', 'Water, as a gas'), o('empty', 'Nothing: empty space')], answer: 'water', done: S => !!(S.cold && S.cold.hot && S.p.jac > 0.5), now: S => S.p.W < 300 ? 'Turn the heater up to 300 W or more, let the water boil and the tube fill.' : 'Let it boil and let the tube fill. Then pull the ice jacket down over the gas.', why: S => 'Cooling turned ' + f0(S.cold ? S.cold.from - S.cold.to : 0) + ' mL of gas back into less than a drop of liquid water. Air would have stayed. So would hydrogen and oxygen.' },
    chemical: { ask: S => 'The ' + METAL[S.p.metal] + ' will stand 2 hours, ' + f1(S.p.depth) + ' cm deep, in ' + strong(S.p.g100) + '. What will be on the dipped part?', options: [o('none', 'Only wetness, nothing new'), o('rust', 'Rust'), o('turned', 'Copper that the iron turned into'), o('liquid', 'Copper that came out of the liquid')], answer: S => nailOf(S.p).at(2 * HR).cu_mg > 0.5 ? 'liquid' : 'none', done: S => S.far >= HR, now: 'Lower the metal by its gold ring and let go: the clock starts.', why: S => nailOf(S.p).at(2 * HR).cu_mg > 0.5 ? 'Iron atoms go into the liquid and copper atoms come out of it. No atom changes its kind: atoms change partners, and that makes new substances.' : S.p.metal === 'wire' ? 'Copper atoms on the wire and copper in the liquid: nothing to swap, so nothing new forms.' : S.p.depth < 0.1 ? 'The metal never touched the liquid.' : 'With no copper in the liquid, there is nothing to come out.' },
    signs: { ask: S => 'You add 5 mL of ' + BN[S.p.bot] + ' to 5 mL of ' + WN[S.p.well] + ' solution (' + ({ 1: 'full', 0.5: 'half', 0.25: 'quarter' })[S.p.k] + ' strength). What will you find?', options: [o('bubbles', 'Bubbles'), o('solid', 'A new solid: it goes cloudy'), o('warm', 'It only gets warmer'), o('none', 'No change we can find')], answer: S => wellRun(S.p.bot, S.p.well, S.p.k).sign, about: S => S.p.bot + S.p.well + S.p.k, done: S => { const q = S.wells[S.p.well]; const k = S.p.bot + S.p.well; return !!q && q.b === S.p.bot && q.t > 7 && S.log[k] !== 'look'; }, now: S => 'Carry the dropper to the ' + { acid: 'acid', carb: 'carbonate', water: 'water' }[S.p.bot] + ' bottle, then to the ' + WN[S.p.well] + ' well. Then look with every instrument.', why: S => ({ warm: 'A new substance, water, has formed and given out heat. That is a sign no eye can see.', bubbles: 'The gas is carbon dioxide: a new substance that was in neither liquid.', solid: 'The new solid was in neither bottle. You could see through both liquids.', none: 'Two liquids can mix with nothing new forming. That is worth knowing too.' })[wellRun(S.p.bot, S.p.well, S.p.k).sign] },
    confusing: { ask: S => 'Left: ' + PAIRW[S.p.pair].L.join(' ') + '. Right: ' + PAIRW[S.p.pair].R.join(' ') + '. In which glass is a new substance being made?', options: [o('left', 'Left'), o('right', 'Right'), o('both', 'Both'), o('neither', 'Neither')], answer: S => NEWSIDE[S.p.pair], done: S => Object.keys(S.done4 || {}).some(t => M.pair.splits(S.p.pair, t)), now: 'Pull a tool from the tray to the glasses. Keep testing until one test tells them apart.', why: S => ({ bubbles: 'The left gas was squeezed into the drink at the factory and is only leaving. The right gas was not there before: it was made, and a new solid with it.', colour: 'Vinegar turned some of the blue substance into a new yellow one. Blue and yellow together look green. On the right the yellow was put in from a bottle: nothing new was made.', vanish: 'The salt came back as it was, 1.0 g of it. The other powder is gone for good: the crystals are a new substance.' })[S.p.pair] },
    properties: { ask: S => '7.0 g of iron and ' + f1(S.p.Sg) + ' g of sulfur glow and turn into a black solid. What will the magnet do with it?', options: [o('all', 'Pull all of it, as it pulls iron'), o('some', 'Pull a little of it'), o('none', 'Leave it lying')], answer: S => { const F1 = M.glow.after(Object.assign({}, S.g5, { done: true, front: 1 })).pull; return F1 > 0.95 ? 'all' : F1 > 0.02 ? 'some' : 'none'; }, done: S => S.g5.done && !!S.tests5.magnet, now: 'Slide the burner under the tube until it glows, pull it away, and let the glow finish. Then hold the magnet over AFTER.', why: S => S.p.Sg >= 4 ? 'A magnet pulls iron metal: iron atoms side by side. Now every iron atom sits among sulfur atoms. It is a new substance with its own properties.' : 'There was not enough sulfur for all the iron. The spare iron is still iron, and it jumps. The black solid does not.' },
    reversible: { ask: S => S.p.sample === 'cuso4' ? 'Heat has turned these blue crystals into a white powder. You add drops of water. What will happen?' : { wax: 'You melt candle wax and let it cool.', chalk: 'You crush a stick of chalk to powder and push the powder together.', sugar: 'You heat sugar until it is black and let it cool.' }[S.p.sample] + ' What will you have at the end?', options: S => S.p.sample === 'cuso4' ? [o('wet', 'It stays white, just wet'), o('blue', 'It turns blue, but gets no warmer'), o('hot', 'It turns blue and gets hot'), o('clear', 'It dissolves to a clear liquid')] : [o('sb', 'The same substance, back as it was'), o('sn', 'The same substance, but not back'), o('nb', 'A new substance, but it can go back'), o('nn', 'A new substance, and no way back')], answer: S => ({ cuso4: 'hot', wax: 'sb', chalk: 'sn', sugar: 'nn' })[S.p.sample], done: S => S.p.sample === 'cuso4' ? S.wet > 0.15 : !!(S.saw || {})[S.p.sample] && (S.p.sample !== 'wax' || S.hotMax > 65 && S.d6.T < 48) && (S.p.sample !== 'sugar' || S.hotMax > 190 && S.d6.T < 160) && (S.p.sample !== 'chalk' || S.ground > 0.6), now: S => S.p.sample === 'cuso4' ? 'Drag the water dropper over the dish. Write your initials if you like.' : S.p.sample === 'chalk' ? 'Drag the pestle over the dish.' : 'Pull the lamp right down. When it has changed, push the lamp up and wait.', why: S => ({ cuso4: 'Heating drove water out of the crystals, and that took heat in. When water joins again the heat comes back out. The powder is a different substance, so this is a chemical change that goes both ways.', wax: 'The same molecules, loose and then packed again: a physical change that goes back.', chalk: 'Still chalk, but the stick is gone: a physical change that does not go back.', sugar: 'The black solid is mostly carbon, a new substance. Water is leaving it as a gas. Cooling does not bring the sugar back.' })[S.p.sample] },
    unknown: { ask: S => S.p.cs === 3 ? 'Red-brown grains lay in the dish. Just by looking, what are they?' : 'A white solid lay in the dish. Just by looking, what is it?', options: S => S.p.cs === 3 ? [o('cu', 'Copper'), o('fe2o3', 'Rust')] : [o('caco3', 'Calcium carbonate'), o('nacl', 'Salt'), o('sugar', 'Sugar'), o('mgo', 'Magnesium oxide')], about: S => S.p.cs, answer: S => CS[S.p.cs].is, done: S => named(S).ok, now: 'Test spoonfuls, and tap the rows that your evidence rules out. One test is never enough.', why: S => 'Looking could not tell you: ' + (S.p.cs === 3 ? 'two rows are red-brown' : 'nine rows are white') + '. Several measured properties together left only one. Now replay the spill: which story ends in this dish?' }
  };

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const rounds = (n, f) => { for (let i = 0; i < n; i++) f(i); };
  /* the numbers behind the worked problems, run on the lab's own models */
  function collapse(p) { const s = M.boil.init({ ice_g: p.ice, water_g: 200 - p.ice }); let k = 0; while (s.T < 99.9 && k++ < 4000) M.boil.step(s, { W: p.W, over: true, jacket: 0 }, 1); rounds(150, () => M.boil.step(s, { W: p.W, over: true, jacket: 0 }, 1)); const from = s.air_mL + s.steam_mL; rounds(20, () => M.boil.step(s, { W: p.W, over: true, jacket: 1 }, 1)); return { from, to: s.air_mL + s.steam_mL }; }
  const fullGlow = Sg => M.glow.after(Object.assign(M.glow.init({ S_g: Sg }), { done: true, front: 1, lit: true }));
  L.register({
    id: 'g7b-change-detective',
    grade: 7, unit: '7B', topics: ['B1', 'B2'],
    subject: 'chemistry',
    chapter: 'Chemical Reactions and Conservation of Matter',
    name: 'The Change Detective — Physical Change, Chemical Change and the Evidence',
    exams: ['NGSS MS-PS1-2', 'NGSS SEP 4 · analysing data', 'NGSS SEP 7 · evidence', 'CAST'],
    weight: 'Investigation',
    is3D: true, autoplay: true, bloom: false,
    stageHint: S => S.p.setup === 'unknown' && (storyOf(S) === 'none' && named(S).ok || again7(S)) ? '' : S.p.setup === 'unknown' && S.cardOpen === 0 && typeof window !== 'undefined' && window.innerWidth < 640 ? '' : (S.p.setup === 'confusing' || S.p.setup === 'chemical' ? '' : 'Drag to turn · ') + ({ physical: 'gold rings: ice jacket, lens', chemical: S.dip ? 'Gold rings: time, metal' : 'Gold ring: lower the metal', signs: 'gold rings: the dropper, the probe', confusing: S.p.tool === 'none' ? 'Gold rings: a tool, the wheel' : 'Gold rings: a tool', properties: S.g5 && (S._w5 || [0])[0] ? 'gold ring: the burner' : 'gold rings: burner, magnet', reversible: S.p.sample === 'chalk' ? 'gold ring: the pestle' : S.p.sample === 'cuso4' ? 'gold rings: lamp, dropper' : 'gold ring: the lamp', unknown: storyOf(S) !== 'none' ? 'watch your replay' : S.p.exam === 'melt' ? 'gold ring: slide the sample' : 'gold ring: the spoon' })[S.p.setup],
    predict: PREDICT,
    plain: S => PLAIN[S.p.setup],
    lede: 'Last night something was spilled on <b>Bench 4</b>, and only a dish of solid is left under a glass dome. To crack the case you need to know what a <b>new substance</b> is, and how to prove one. ' +
      'Catch the gas in a boiling bubble, <b>run time backwards</b> on a nail, test twins that look the same, and find out what one drop of water does to a white powder.',
    params: preset({}),
    presets: [
      { name: 'What is in a boiling bubble?', params: preset({}) },
      { name: 'Look into the ice', params: preset({ look: 'ice', W: 100, ice: 100 }) },
      { name: 'Watch the edge of a bubble', params: preset({ ice: 0, look: 'bubble' }) },
      { name: 'An iron nail in blue liquid', params: preset({ setup: 'chemical' }) },
      { name: 'Steel wool instead', params: preset({ setup: 'chemical', metal: 'wool' }) },
      { name: 'A copper wire instead', params: preset({ setup: 'chemical', metal: 'wire' }) },
      { name: 'Two hours later, halfway in', params: preset({ setup: 'chemical', depth: 2.5, g100: 6, hrs: 2 }) },
      { name: 'Two clear liquids', params: preset({ setup: 'signs', well: 'naoh' }) },
      { name: 'Switch on the thermal camera', params: preset({ setup: 'signs', well: 'naoh', eyes: 'thermal' }) },
      { name: 'Sodium carbonate into calcium chloride', params: preset({ setup: 'signs', bot: 'carb', well: 'cacl' }) },
      { name: 'Everything at quarter strength', params: preset({ setup: 'signs', well: 'soda', k: 0.25 }) },
      { name: 'Both glasses fizz', params: preset({ setup: 'confusing' }) },
      { name: 'Both have turned green', params: preset({ setup: 'confusing', pair: 'colour' }) },
      { name: 'Both powders have vanished', params: preset({ setup: 'confusing', pair: 'vanish' }) },
      { name: '7.0 g of iron, 4.0 g of sulfur', params: preset({ setup: 'properties' }) },
      { name: 'Only half the sulfur', params: preset({ setup: 'properties', Sg: 2 }) },
      { name: 'White powder and a dropper of water', params: preset({ setup: 'reversible' }) },
      { name: 'Let the dropper write “Hi”', params: preset({ setup: 'reversible', pen: 'hi' }) },
      { name: 'Dry the blue crystals', params: preset({ setup: 'reversible', start: 'blue', lamp: 1 }) },
      { name: 'Melt candle wax', params: preset({ setup: 'reversible', sample: 'wax', lamp: 1 }) },
      { name: 'Burn sugar', params: preset({ setup: 'reversible', sample: 'sugar', lamp: 1 }) },
      { name: 'Case 1', params: preset({ setup: 'unknown' }) },
      { name: 'Case 3: red-brown grains', params: preset({ setup: 'unknown', cs: 3 }) },
      { name: 'Case 4, on the melting bar', params: preset({ setup: 'unknown', cs: 4, exam: 'melt', mt: 180 }) },
      { name: 'Case 2: a white ash', params: preset({ setup: 'unknown', cs: 2 }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, options: SETUPS }] },
      { group: 'The beaker', when: is('physical'), items: [
        { key: 'W', label: 'Heater', min: 0, max: 600, step: 50, unit: 'W', fmt: f0, restructure: false },
        { key: 'ice', label: 'Ice at the start', min: 0, max: 100, step: 10, unit: 'g', fmt: f0, restructure: true }] },
      { group: 'The tube', when: is('physical'), items: [
        { key: 'over', type: 'select', label: 'Mouth of the tube', restructure: false, options: [{ value: 'open', label: 'Open: catches bubbles' }, { value: 'shut', label: 'Stopper in' }] },
        { key: 'jac', label: 'Ice jacket pulled down', min: 0, max: 1, step: 0.05, fmt: v => f0(v * 100) + ' %', restructure: false }] },
      { group: 'The lens', when: is('physical'), items: [{ key: 'look', type: 'select', label: 'Look', display: true, options: [{ value: 'ice', label: 'In the ice' }, { value: 'water', label: 'In the liquid' }, { value: 'bubble', label: 'At a bubble' }, { value: 'tube', label: 'In the tube' }] }] },
      { group: 'The tube', when: is('chemical'), items: [
        { key: 'metal', type: 'select', label: 'Metal', restructure: true, options: [{ value: 'nail', label: 'Iron nail' }, { value: 'wool', label: 'Steel wool' }, { value: 'wire', label: 'Copper wire' }] },
        { key: 'g100', label: 'Blue crystals in 100 mL of water', min: 0, max: 8, step: 0.5, unit: 'g', fmt: f1, restructure: true },
        { key: 'depth', label: 'How deep the metal goes', min: 0, max: 5, step: 0.5, unit: 'cm', fmt: f1, restructure: true, onChange: S => { S.dipBy = true; S.dip = true; S.lift = 0; } }] },
      { group: 'What came out?', when: is('chemical'), items: [{ key: 'name', type: 'select', label: 'Iron + copper sulfate gave', restructure: false, options: NAMES }] },
      { group: 'The clock and the lens', when: is('chemical'), items: [
        { key: 'hrs', label: 'Start the clock at', min: 0, max: 2, step: 0.25, unit: 'h', fmt: f2, restructure: true },
        { key: 'lens', type: 'toggle', label: 'Lens on the metal', display: true, restructure: false }] },
      { group: 'The next mixture', when: is('signs'), items: [
        { key: 'bot', type: 'select', label: 'Take 5 mL of', restructure: true, onChange: S => { S.want = true; }, options: BOTS.map(b => ({ value: b, label: Cap(BN[b]) })) },
        { key: 'well', type: 'select', label: 'Put it into', restructure: true, onChange: S => { S.want = true; }, options: WELLS.map(b => ({ value: b, label: Cap(WN[b]) })) },
        { key: 'k', type: 'select', label: 'Strength of everything', restructure: true, options: [{ value: 1, label: 'Full' }, { value: 0.5, label: 'Half' }, { value: 0.25, label: 'Quarter' }] }] },
      { group: 'Look with', when: is('signs'), items: [{ key: 'eyes', type: 'select', label: 'Your instrument', display: true, options: [{ value: 'eyes', label: 'Eyes' }, { value: 'thermal', label: 'Thermal camera' }] }, { key: 'probe', type: 'select', label: 'Temperature probe', restructure: false, options: [{ value: 'out', label: 'Beside the wells' }, { value: 'in', label: 'In the chosen well' }] }] },
      { group: 'The twins', when: is('confusing'), items: [
        { key: 'pair', type: 'select', label: 'Pair', restructure: true, options: [{ value: 'bubbles', label: 'Both fizz' }, { value: 'colour', label: 'Both turned green' }, { value: 'vanish', label: 'Both powders vanished' }] },
        { key: 'drops', label: 'Drops of vinegar or dye', min: 2, max: 10, step: 1, fmt: f0, restructure: true, when: S => S.p.pair === 'colour' }] },
      { group: 'Test and look', when: is('confusing'), items: [
        { key: 'tool', type: 'select', label: 'Test both with', restructure: false, options: [{ value: 'none', label: 'Nothing yet' }].concat(TOOLS.map(t => ({ value: t, label: Cap(TOOLN[t]) }))) },
        { key: 'rew', label: 'Rewind the lenses', min: 0, max: 100, step: 1, unit: '%', fmt: f0, restructure: false }] },
      { group: 'Your verdict', when: is('confusing'), items: [{ key: 'verdict', type: 'select', label: 'A new substance is made in', restructure: false, options: [{ value: 'none', label: 'Not sure yet' }, { value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }, { value: 'both', label: 'Both' }, { value: 'neither', label: 'Neither' }] }] },
      { group: 'The tube (7.0 g of iron)', when: is('properties'), items: [
        { key: 'Sg', label: 'Sulfur in the mix', min: 1, max: 6, step: 0.5, unit: 'g', fmt: f1, restructure: true },
        { key: 'burn', label: 'Burner slid under the tube', min: 0, max: 1, step: 0.05, fmt: v => f0(v * 100) + ' %', restructure: false }] },
      { group: 'Test the solid', when: is('properties'), items: [
        { key: 'mag', label: 'Magnet along the rail', min: 0, max: 20, step: 0.5, unit: 'cm', fmt: f1, restructure: false },
        { key: 'test', type: 'select', label: 'Another test', restructure: false, options: [{ value: 'none', label: 'None' }, { value: 'density', label: 'Density in water' }, { value: 'melt', label: 'Melting point, data book' }] }] },
      { group: 'The dish', when: is('reversible'), items: [
        { key: 'sample', type: 'select', label: 'Sample', restructure: true, onChange: S => { S.p.box = 'none'; }, options: [{ value: 'cuso4', label: 'Copper sulfate' }, { value: 'wax', label: 'Candle wax' }, { value: 'chalk', label: 'Chalk' }, { value: 'sugar', label: 'Sugar' }] },
        { key: 'start', type: 'select', label: 'Start with', restructure: true, when: S => S.p.sample === 'cuso4', options: [{ value: 'white', label: 'Dried white powder' }, { value: 'blue', label: 'Blue crystals' }] },
        { key: 'lamp', label: 'Lamp pulled down', min: 0, max: 1, step: 0.05, fmt: v => f0(v * 100) + ' %', restructure: false, when: S => S.p.sample !== 'chalk' }] },
      { group: 'Sort it', when: is('reversible'), items: [{ key: 'box', type: 'select', label: 'It belongs in the box', restructure: false, options: [{ value: 'none', label: 'Not sorted yet' }].concat(BOXES.map(b => ({ value: b[0], label: b[1] }))) }] },
      { group: 'Water and lens', when: S => S.p.setup === 'reversible' && S.p.sample === 'cuso4', items: [
        { key: 'pen', type: 'select', label: 'Who holds the dropper', restructure: true, options: [{ value: 'you', label: 'You' }, { value: 'hi', label: 'Let it write “Hi”' }] },
        { key: 'lens', type: 'toggle', label: 'Lens inside a crystal', display: true, restructure: false }] },
      { group: 'The evidence', when: is('unknown'), items: [
        { key: 'cs', type: 'select', label: 'Case', restructure: true, options: [1, 2, 3, 4].map(k => ({ value: k, label: 'Case ' + k })) },
        { key: 'exam', type: 'select', label: 'Test a spoonful', restructure: false, options: [{ value: 'none', label: 'None' }, { value: 'dissolve', label: 'Stir into water' }, { value: 'density', label: 'Find its density' }, { value: 'melt', label: 'On the melting bar' }] },
        { key: 'mt', label: 'Slide it along the bar to', min: 50, max: 300, step: 5, unit: '°C', fmt: f0, restructure: false, when: S => S.p.exam === 'melt' }] },
      { group: 'Your conclusion', when: is('unknown'), items: [
        { key: 'say', type: 'select', label: 'The solid is', restructure: false, options: [{ value: 'none', label: 'Not sure yet' }].concat(Object.keys(TB).map(k => ({ value: k, label: Cap(TB[k].name) }))) },
        { key: 'story', type: 'select', label: 'Replay the spill', restructure: false, options: [{ value: 'none', label: 'Not yet' }].concat(Object.keys(STO).map(k => ({ value: k, label: Cap(STO[k].goes) }))) }] }
    ],
    setup, step, drawStage, onDrag,
    onPointer(S, x, y, down, type) { if (type === 'pointerdown' && window.KITMS && S.p.setup === 'unknown') { const r = (S._rows || []).find(([a, b, w, h]) => x >= a && x <= a + w && y >= b && y <= b + h); if (r) { crossTap(S, r[4]); return; } window.KITMS.chipHit(S, x, y); } if (type === 'pointerdown' && S.p.setup !== 'physical') (S._chips || []).filter(Array.isArray).forEach(([a, b, w, h, k, v]) => { if (x >= a && x <= a + w && y >= b && y <= b + h) { if (k === 'story' && v === 'back') S.p.say = 'none'; else if (k === 'again') { S.n7.density = (S.n7.density || 1) + 1; S.t7 = 0; } else S.p[k] = v; } }); },
    plots: [
      { title: S => ({ physical: 'The water, and the gas in the tube', chemical: 'What the clock has shown so far', signs: 'Your log: twelve mixtures', confusing: 'Which test tells them apart?', properties: 'Properties, before and after', reversible: 'Four samples, four boxes', unknown: 'The property table: cross out what does not fit' })[S.p.setup], draw(S, g) { plot1(S, g); } },
      { title: 'The case file: Bench 4', draw(S, g) { plot2(S, g); } }
    ],
    readouts, equation,
    eqNote: S => NOTE[S.p.setup],
    problems: [
      { source: 'NGSS MS-PS1-2 · CAST pattern: reading a scale',
        q: 'The tube held 25 mL of gas from boiling water. Under the ice jacket only 2 mL was left. How much of the gas was water?',
        params: preset({}), predict: { label: 'water as a gas', unit: 'mL', tol: 0.05 }, measure: S => { const c = collapse(Object.assign({}, S.p, { W: 600, ice: 40 })); return c.from - c.to; },
        working: '25 − 2 = <b>23 mL</b> turned back to liquid, less than one drop of it. The 2 mL that stayed is air that had been dissolved in the water.' },
      { source: 'NGSS MS-PS1-2 · CAST pattern: comparing amounts',
        q: 'At the start the blue liquid held 153 mg of copper. After 2 hours 91 mg is on the nail. How much copper is still in the liquid?',
        params: preset({ setup: 'chemical', hrs: 2 }), predict: { label: 'copper left', unit: 'mg', tol: 0.03 }, measure: () => M.nail.run({ metal: 'nail', g100: 4, depth_cm: 4 }).at(7200).cuLeft_mg,
        working: 'All the copper on the nail came out of the liquid: 153 − 91 = <b>62 mg</b>. That is why the blue is paler, but not gone.' },
      { source: 'NGSS MS-PS1-2 · CAST pattern: a fair comparison',
        q: 'Acid goes into sodium hydroxide, and the probe climbs from 21.0 °C to 23.6 °C. Water goes into the same kind of well, and that probe stays at 21.0 °C. How much did the reaction warm the well?',
        params: preset({ setup: 'signs', well: 'naoh' }), predict: { label: 'warming', unit: '°C', tol: 0.04 }, measure: () => M.well.run({ bottle: 'acid', well: 'naoh', k: 1 }).dT,
        working: '23.6 − 21.0 = <b>2.6 °C</b>. The water well shows that pouring and mixing alone do not warm anything.' },
      { source: 'NGSS MS-PS1-2 · CAST pattern: evaluating evidence',
        q: '1.0 g of white powder vanished in each glass. Dried out, the left dish holds 1.0 g and the right dish 3.5 g. How much heavier is the solid from the right glass than the powder that went in?',
        params: preset({ setup: 'confusing', pair: 'vanish' }), predict: { label: 'extra mass', unit: 'g', tol: 0.03 }, measure: () => M.pair.run('vanish').R.dry_g - 1,
        working: '3.5 − 1.0 = <b>2.5 g</b> more. That mass was not made from nothing: it came out of the acid and the water. So the right glass holds a new substance. The left powder came back unchanged: it had only dissolved.' },
      { source: 'NGSS MS-PS1-2 · CAST pattern: using a property',
        q: 'The black solid has a mass of 11.0 g. It raises the water from 20.0 mL to 22.3 mL. What is its density?',
        params: preset({ setup: 'properties' }), predict: { label: 'density', unit: 'g/mL', tol: 0.03 }, measure: () => fullGlow(4).density,
        working: 'It takes up 22.3 − 20.0 = 2.3 mL. 11.0 ÷ 2.3 = <b>4.8 g/mL</b>. Iron is 7.9 and sulfur 2.1, so it is neither of them: a new substance.' },
      { source: 'NGSS MS-PS1-2 · CAST pattern: a share of the whole',
        q: '12.5 g of blue crystals dry to 8.0 g of white powder. How much water left the dish?',
        params: preset({ setup: 'reversible', start: 'blue', lamp: 1 }), predict: { label: 'water', unit: 'g', tol: 0.03 }, measure: () => 12.5 * 5 * 18.015 / 249.69,
        working: '12.5 − 8.0 = <b>4.5 g</b>, a little more than a third of the crystals. It was water all along, built into a solid that feels dry.' },
      { source: 'NGSS MS-PS1-2 · CAST pattern: identifying a substance',
        q: '5.5 g of the white solid from Bench 4 raises the oil from 5.0 to 7.0 mL. What is its density, and which rows of the table still fit?',
        params: preset({ setup: 'unknown', exam: 'density' }), predict: { label: 'density', unit: 'g/mL', tol: 0.04 }, measure: () => M.SUB.caco3.rho,
        working: 'It takes up 7.0 − 5.0 = 2.0 mL. 5.5 ÷ 2.0 = <b>2.75 g/mL</b>. Two rows are that close: calcium carbonate and sodium sulfate, both 2.7. Stir a spoonful into water to decide: sodium sulfate dissolves.' }
    ],
    walkthrough: [
      { title: 'What is a bubble made of?', live: true, ask: 'Let the water boil and the tube fill. Then pull the ice jacket down. Does the gas stay?',
        reveal: '<b>Nearly all of it vanishes.</b> It was water, as a gas. Slide the lens to the tube: the molecules are the same as in the ice, only much farther apart.', params: preset({ ice: 0 }) },
      { title: 'Run time backwards', live: true, ask: 'Slide the red bead back to 0 and forward again. In the lens, which atoms leave the nail and which arrive?',
        reveal: '<b>Iron atoms leave, copper atoms arrive.</b> Follow the violet one: it was copper in the liquid and it is copper on the nail. No atom changed its kind.', params: preset({ setup: 'chemical', hrs: 1 }) },
      { title: 'Find the hidden reaction', live: true, ask: 'Four of the twelve mixtures react, and one of them shows nothing at all. Which instrument finds it?',
        reveal: '<b>The thermal camera, or the probe.</b> Acid and sodium hydroxide stay clear and still, but the well warms by 2.6 °C, because new water molecules are forming.', params: preset({ setup: 'signs', well: 'soda' }) },
      { title: 'Choose your test well', live: true, ask: 'Both glasses give off a gas. Pull the limewater to them. What did it prove, and what did it not?',
        reveal: '<b>Both gases are carbon dioxide. It does not say where they came from.</b> Dry both liquids out instead: only the right glass leaves a solid that was not there before.', params: preset({ setup: 'confusing' }) },
      { title: 'Light it, then leave it', live: true, ask: 'Slide the burner under the tube until it glows, then pull it away. Does the glow stop?',
        reveal: '<b>No: it travels on by itself.</b> The reaction gives out enough heat to start the powder next to it. Afterwards hold the magnet over both dishes.', params: preset({ setup: 'properties' }) },
      { title: 'Write with water', live: true, ask: 'Draw a letter on the white powder with the dropper. What two things happen where the water lands?',
        reveal: '<b>It turns blue, and it gets hot.</b> Now pull the lamp down: the letter fades, and the balance shows the water leaving. A chemical change that goes both ways.', params: preset({ setup: 'reversible' }) },
      { title: 'Crack the case', live: true, ask: 'Do one test at a time. Which rows of the table can you cross out after each?',
        reveal: '<b>No single test is enough.</b> The oil leaves two rows, calcium carbonate and sodium sulfate, and the water decides between them: this solid stays at the bottom. Only calcium carbonate is left. Now replay it: which two bottles make it?', params: preset({ setup: 'unknown' }) }
    ],
    quiz: [
      { q: 'What is inside the big bubbles of boiling water?', options: ['Air', 'Hydrogen and oxygen', 'Water, as a gas', 'Nothing'], answer: 2, why: 'Cool the gas and it turns back into liquid water. Air, hydrogen or oxygen would stay a gas.' },
      { q: 'A nail stands in blue copper sulfate and gets a red-brown coat. Where did the copper come from?', options: ['The iron turned into copper', 'It came out of the liquid', 'It is rust', 'It was inside the nail'], answer: 1, why: 'The blue pales as the copper grows. Atoms change partners; they do not turn into other atoms.' },
      { q: 'Two clear liquids are mixed and nothing can be seen. What is the best next step?', options: ['Decide that nothing happened', 'Measure the temperature', 'Shake it harder', 'Taste it'], answer: 1, why: 'Some reactions show only as heat. Never taste anything in a laboratory.' },
      { q: 'Which is the best evidence that a new substance has formed?', options: ['It bubbled', 'It cannot be undone', 'It has a different density and melting point', 'It got warmer'], answer: 2, why: 'Bubbles, warmth and “no way back” can all happen without a new substance. New properties mean a new substance.' },
      { q: 'White copper sulfate turns blue again when you add water. This shows that…', options: ['every change that goes back is physical', 'some chemical changes can be reversed', 'nothing really happened', 'blue is the colour of water'], answer: 1, why: 'Water joins the powder and a different substance forms, giving out heat. Heating drives it back.' }
    ],
    notes: '<b>Where this shows up.</b><ul>' +
      '<li><b>Crime laboratories</b> name an unknown powder just as you did: several measured properties, compared with a table.</li>' +
      '<li><b>Copper mines</b> still win copper from weak blue solutions by running them over scrap iron.</li>' +
      '<li><b>Self-heating cans</b> use a powder that joins with water and gives out heat, like the white copper sulfate.</li></ul>' +
      '<b>What the lab leaves out.</b> Atoms are drawn as balls, with colours that are only a code, and slowed down enormously. In the lens water is thinned out so that you can see past it. The glow in the tube crosses atoms and grains at sizes that could never be seen together. How fast copper grows on a nail, how fast the glow travels and how fast the powder drinks water are estimates, chosen to match what a class sees.' +
      '<div class="pyq"><em>Misconception to catch</em> “If it bubbles, it is chemical. If you can undo it, it is physical.” Neither is a rule. Ask one thing: is it still the same substance?</div>'
  });

  const MODEL = Object.assign({}, M, { BASE: () => preset({}), SETUPS, NEWSIDE, collapse, fullGlow, TB, CS, STO, named, wellRun });
  L.models = L.models || {};
  L.models['g7b-change-detective'] = MODEL;
})(window.InsightLab);
