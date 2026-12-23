/* ============================================================
   GRADE 7 · UNIT B · CHEMICAL REACTIONS AND CONSERVATION OF MATTER
   7B-2  The Conservation of Mass Balance — Where Did the Grams Go?
   (B3.1 Mass before and after, closed; B3.2 the same, open; B3.3 Atom-counting
    diagrams; B3.4 Why mass conservation follows from atom conservation;
    B3.5 Applying conservation to an unfamiliar reaction)

     closed  a fizzing bottle on a balance: seal it, open it, wind time back
     open    burn steel wool or paper on an oak beam, in the open or inside the wall
     atoms   whole molecules in, and moulds that close only on their own atoms
     why     a what-if machine that lets atoms vanish, and a zoom to the whole bottle
     apply   find the missing part of the book with brass weights
   One idea you can hold runs through it: THE WALL, a clear sealed box. Whatever
   is inside it is weighed; if nothing crosses it, the reading cannot change.
   The models load without a page; drawing is GL3 with a3-g7b.js.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
  const kit = () => window.KITMS;
/* >>> model */
const M = (function () {
  /* constants, formulas and the atom counter shared with lab 1 */
  const A1 = (function () {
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
  return { psat, co2Sat, HF, VM, atoms };
  })();

  const { exp, max, min, pow, sqrt, abs, floor, ceil, round } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const { psat, co2Sat, HF } = A1, count = A1.atoms.count, molar = A1.atoms.molar;
  const R = 8.314, P0 = 101.325, ROOM = 20, CW = 4.18, RT = R * 293.15;
  const M = { air: 28.96, co2: molar('CO2'), h2o: molar('H2O'), o2: molar('O2'), n2: molar('N2'), soda: molar('NaHCO3'), acid: molar('HC2H3O2'), naac: molar('NaC2H3O2'), fe: molar('Fe'), mag: molar('Fe3O4'), cell: molar('C6H10O5') };
  const RHO = P0 / RT * M.air / 1000;                                  // 0.001204 g/mL: air at 20 °C, 1 atm (1.204 g/L; damp air 1.199)
  const BOX = 10000;                                                   // mL, the wall: a rigid clear box WITH ITS OWN FLOOR, latched
  const show = (g, res) => { const v = round(g / res + (g < 0 ? -1e-9 : 1e-9)) * res; return abs(v) < res / 2 ? 0 : +v.toFixed(6); };   // what a display with that last digit prints
  const copy = s => { const o = {}; for (const k in s) { const v = s[k]; o[k] = ArrayBuffer.isView(v) ? v.slice() : Array.isArray(v) ? v.map(q => q && typeof q === 'object' ? copy(q) : q) : v && typeof v === 'object' ? copy(v) : v; } return o; };   // a snapshot, for rewind
  const cache = {}, keep = (k, f) => { if (cache[k]) return cache[k]; const ks = Object.keys(cache); if (ks.length > 80) delete cache[ks[0]]; return cache[k] = f(); };
  const subs = (dt, h, f) => { const n = max(1, ceil(dt / h - 1e-9)); for (let i = 0; i < n; i++) f(dt / n); };

  /* ============ 1. closed — a 500 mL fizzy-drink bottle, 100 mL of vinegar, baking soda in a boat ============
     NaHCO3 + CH3COOH → CH3COONa + H2O + CO2. Vinegar 5 %: 0.83 mol/L, 83 mmol: enough for 7.0 g of soda.
     The gas above the liquid is four layers: new gas comes in at the bottom and pushes the air out first. */
  const VH = 420, NL = 4, VEXT = 560;                                  // mL: gas space (520 to the brim − 100); outside volume of the bottle
  const STRETCH = 1.4;                                                 // mL per atm: a thick refillable bottle (0.7 mm wall, E 3 GPa, thin-cylinder formula). A thin throw-away one: 3.2
  const balloonP = V => 2.5 * (1 - exp(-V / 50));                      // kPa over the room inside a small party balloon [EST]
  const closed = {
    init(p) {
      p = p || {}; const fizz = p.mix !== 'cloud', soda = fizz ? clamp(p.soda_g == null ? 2.1 : p.soda_g, 0, 4) : 0, pv = psat(ROOM), n0 = (P0 - pv) * VH / RT;
      const s = { t: 0, mix: fizz ? 'fizz' : 'cloud', top: p.top || 'cap', stretch: p.stretch == null ? STRETCH : p.stretch, boat: fizz ? soda / M.soda * 1000 : 1, sl: 0, acid: 83, x: 0, C: 0, T: ROOM, n0soda: soda / M.soda * 1000,
        air: new Float64Array(NL).fill(n0 / NL), co2: new Float64Array(NL), bAir: 0, bCo2: 0, Vb: 0, wall: false, xAir: 0, xCo2: 0, xW: 0, Pbox: P0, outAir: 0, outCo2: 0, outW: 0, inAir: 0, cloud: 0,
        P: P0, over_atm: 0, change: 0, shown: 0, bub: 0, hiss: 0, flowCo2: 0, flowAir: 0, made_g: 0, left_g: 0, settled: false, done: false, moved: 0 };
      s.nAir0 = n0; if (p.wall) closed._lower(s); return s;
    },
    _lower(s) { s.wall = true; s.Pbox = P0; s.xAir = P0 * (BOX - VEXT - s.Vb - closed._swell(s)) / RT; s.xCo2 = 0; s.xW = 0; },         // the room air already round the bottle is shut in
    _swell: s => s.top === 'cap' ? s.stretch * max(0, s.over_atm) : 0,
    _lift(s) { s.wall = false; s.Pbox = P0; s.xAir = s.xCo2 = s.xW = 0; },
    /* mass on the pan, worked from what is there now, less the air pushed aside; against the start */
    _items: s => (s.boat * (s.mix === 'fizz' ? 1 : 0) + s.sl) * M.soda / 1000 + s.acid * M.acid / 1000 + s.x * (M.naac + M.h2o) / 1000 + s.C * M.co2 / 1000 + s.air.reduce((a, v, i) => a + v * M.air + s.co2[i] * M.co2, 0) / 1000 + (s.bAir * M.air + s.bCo2 * M.co2) / 1000 - s.outW * M.h2o / 1000,
    _start: s => s.n0soda * M.soda / 1000 + 83 * M.acid / 1000 + s.nAir0 * M.air / 1000,
    step(s, o, dt) {
      const flow = s.outCo2, flowA = s.outAir; subs(dt, 0.1, h => closed._sub(s, o || {}, h));
      s.flowCo2 = (s.outCo2 - flow) * A1.VM / dt; s.flowAir = (s.outAir - flowA) * A1.VM / dt;
      const it = closed._items(s) - closed._start(s), Vout = s.Vb + closed._swell(s), before = s.change;
      s.change = s.wall ? it + (s.xAir * M.air + s.xCo2 * M.co2 + s.xW * M.h2o) / 1000 - (BOX - VEXT) * RHO : it - Vout * RHO;
      s.shown = show(s.change, 0.01); s.made_g = s.x * M.co2 / 1000; s.left_g = (s.outCo2 * M.co2 + s.outAir * M.air + s.outW * M.h2o - s.inAir * M.air) / 1000;
      const still = abs(s.change - before) / dt < 0.002 && s.bub < 0.02; s.moved = still ? s.moved + dt : 0;
      s.settled = s.moved >= 5; s.done = s.settled && s.boat < 1e-6; return s;
    },
    _sub(s, o, h) {
      if (o.wall && !s.wall) closed._lower(s); else if (!o.wall && o.wall != null && s.wall) closed._lift(s);
      const op = s.top === 'none' ? 1 : clamp(+o.open || 0, 0, 1);
      if (s.top === 'balloon' && op > 0.5) { s.outAir += s.bAir; s.outCo2 += s.bCo2; if (s.wall) { s.xAir += s.bAir; s.xCo2 += s.bCo2; } s.bAir = s.bCo2 = s.Vb = 0; s.top = 'none'; }   // pulled off: its gas goes
      const pour = min(s.boat, (s.mix === 'fizz' ? 1.2 / M.soda * 1000 : 0.4) * pow(clamp(+o.tilt || 0, 0, 1), 1.5) * h); s.boat -= pour;       // steeper = faster, 1.2 g/s at most [EST]
      let q = 0, g = 0; const sat = co2Sat(s.T) * 100;                  // mmol held by 100 mL for each atm of CO2
      if (s.mix === 'cloud') { const d = (1 - s.boat - s.cloud) * (1 - exp(-h)); s.cloud += d; q = -HF.caco3 * 20 * d; }                      // 50 + 50 mL of 0.4 mol/L: 20 mmol, 2.00 g of white solid; no gas
      else {
        s.sl += pour; const d = min(s.sl, s.acid, s.sl * 0.09 * s.acid / 83 * h); s.sl -= d; s.acid -= d; s.x += d; s.C += d; q = -10.8 * d;
        const eq = sat * s.co2[0] * NL * R * (s.T + 273.15) / VH / P0, ex = s.C - eq, ref = max(eq, sat * 0.2), k = ex > 0 ? (s.sl > 0.2 && ex > 0.2 * sat ? 0.5 : ex > 0.5 * ref ? 0.12 : 0.004) : 0.004;   // grains make bubbles; without them the gas comes out slowly [EST]
        g = ex * (1 - exp(-k * h)); if (ex > 0 && s.C < sat * 0.98) g = ex * (1 - exp(-0.0005 * h));                                // no bubble can form until the liquid holds more than 1 atm's worth: the first 0.3 g of soda makes gas that stays dissolved
        s.C -= g; s.co2[0] += g; q -= HF.exsolve * g;
      }
      s.bub = clamp(g / h / 1.5, 0, 1); s.T += (q - A1_loss * (s.T - ROOM) * h) / (100 * CW + 50);
      const RTs = R * (s.T + 273.15), pv = psat(s.T), amb = s.wall ? s.Pbox : P0; let n = 0; for (let i = 0; i < NL; i++) n += s.air[i] + s.co2[i];
      const mv = f => { const a = s.air[NL - 1] * f, c = s.co2[NL - 1] * f; s.air[NL - 1] -= a; s.co2[NL - 1] -= c; return [a, c]; };
      const level = () => { let tot = 0; for (let i = 0; i < NL; i++) tot += s.air[i] + s.co2[i]; const tg = tot / NL; for (let i = 0; i < NL - 1; i++) { const m = s.air[i] + s.co2[i], e = m - tg, j = e > 0 ? i : i + 1, f = e / max(1e-9, s.air[j] + s.co2[j]), a = s.air[j] * f, c = s.co2[j] * f; s.air[i] -= a; s.co2[i] -= c; s.air[i + 1] += a; s.co2[i + 1] += c; } };
      level(); const stir = 1 - exp(-h * (1 / 60 + s.bub * 0.15)); for (let i = 0; i < NL - 1; i++) { const a = (s.air[i] - s.air[i + 1]) * stir / 2, c = (s.co2[i] - s.co2[i + 1]) * stir / 2; s.air[i] -= a; s.air[i + 1] += a; s.co2[i] -= c; s.co2[i + 1] += c; }   // slow mixing, quicker with bubbles [EST]
      s.hiss = 0;
      const lose = (a, c) => { const w = (a + c) * pv / max(1, amb - pv); s.outAir += a; s.outCo2 += c; s.outW += w; if (s.wall) { s.xAir += a; s.xCo2 += c; s.xW += w; } };     // gas leaving carries a little water vapour with it
      if (s.top === 'balloon') {
        const cap = (amb + balloonP(s.Vb) - pv) * VH / RTs, e = n - cap;
        if (e > 0) { const [a, c] = mv(min(1, e / (s.air[NL - 1] + s.co2[NL - 1]))); s.bAir += a; s.bCo2 += c; } else { const nb = s.bAir + s.bCo2, f = nb > 0 ? min(1, -e / nb) : 0; s.air[NL - 1] += s.bAir * f; s.co2[NL - 1] += s.bCo2 * f; s.bAir *= 1 - f; s.bCo2 *= 1 - f; }
        s.Vb += ((s.bAir + s.bCo2) * RTs / (amb + balloonP(s.Vb) - pv) - s.Vb) * 0.5; if (s.Vb < 1e-6) s.Vb = 0; s.P = amb + balloonP(s.Vb);
      } else {
        const Vh = VH + (s.top === 'cap' ? s.stretch * max(0, s.over_atm) : 0);
        if (op > 0) {                                                   // through the thread of a loosened cap (1 mm²) or the whole neck; gas leaves at up to the speed of sound
          const cap = (amb - pv) * VH / RTs, e = n - cap, tau = 3.6 / (1 + 350 * op * op * op);
          if (e > 0) { const m = min(e * (1 - exp(-h / tau)), 0.9 * (s.air[NL - 1] + s.co2[NL - 1])), [a, c] = mv(m / (s.air[NL - 1] + s.co2[NL - 1])); lose(a, c); s.hiss = clamp(m / h / 5, 0, 1); }
          else { const a = -e * (1 - exp(-h / tau)); s.air[NL - 1] += a; s.inAir += a; if (s.wall) s.xAir -= a; }
          /* slow swap with the room through the neck: diffusion 0.16 cm²/s × 3.5 cm² ÷ 3 cm = 0.19 mL/s. Even an open bottle keeps drifting down, about 0.01 g in 1–2 minutes */
          const ex = min(0.5, 0.19 * op * h / (VH / NL)), a = s.air[NL - 1] * ex, c = s.co2[NL - 1] * ex; if (c > 1e-12) { s.air[NL - 1] += c; s.co2[NL - 1] -= c; s.outCo2 += c; s.inAir += c; if (s.wall) { s.xCo2 += c; s.xAir -= c; } }
        }
        let m = 0; for (let i = 0; i < NL; i++) m += s.air[i] + s.co2[i]; s.P = m * RTs / Vh + pv;
      }
      s.over_atm = (s.P - amb) / P0; if (abs(s.over_atm) < 1e-6) s.over_atm = 0;
      if (s.wall) s.Pbox = (s.xAir + s.xCo2 + s.xW) * RT / (BOX - VEXT - s.Vb - closed._swell(s));
      s.t += h;
    },
    audit(s) {
      const inC = s.n0soda, nowC = (s.mix === 'fizz' ? s.boat + s.sl : 0) + s.C + s.co2.reduce((a, b) => a + b, 0) + s.bCo2 + s.outCo2, air = s.air.reduce((a, b) => a + b, 0) + s.bAir + s.outAir - s.inAir;
      return { co2Err: inC > 0 ? nowC / inC - 1 : 0, airErr: air / s.nAir0 - 1, massErr_g: closed._items(s) + s.left_g - closed._start(s) };   // on the pan + gone = at the start
    },
    /* the whole run: tip at once, wait, and (cap) optionally open it at openAt s */
    run(p) {
      p = Object.assign({ mix: 'fizz', soda_g: 2.1, top: 'cap', wall: false, openAt: null, t: 120 }, p);
      return keep('c' + JSON.stringify(p), () => { const s = closed.init(p), rows = []; let Pmax = 0; for (let t = 0; t < p.t; t++) { closed.step(s, { tilt: 1, open: p.openAt != null && t >= p.openAt ? 1 : 0, wall: p.wall }, 1); if (s.over_atm > Pmax) Pmax = s.over_atm; rows.push({ t: t + 1, change: s.change, shown: s.shown, over_atm: s.over_atm, Vb: s.Vb }); } return { rows, change: s.change, shown: s.shown, Pmax_atm: Pmax, Vb: s.Vb, made_g: s.made_g, left_g: s.left_g, airOut_g: s.outAir * M.air / 1000, co2Out_g: s.outCo2 * M.co2 / 1000, dissolved_g: s.C * M.co2 / 1000, end: s }; });
    },
    answer: p => { const c = closed.run({ mix: p.mix, soda_g: p.soda_g, top: p.top, wall: !!p.wall }).shown; return c < 0 ? 'less' : c > 0 ? 'more' : 'same'; }
  };
  const A1_loss = 0.24;                                                 // W/K, 100 mL to the room (model1 lossH)

  /* ============ 2. open — a 15 cm strip on a tile: 3.0 g of steel wool or paper ============
     3Fe + 2O2 → Fe3O4 (hot wool in air makes mostly this black oxide): +38.2 % if all of it burned. ΔH −1118.4 kJ/mol [CRC].
     C6H10O5 + 6O2 → 6CO2 + 5H2O. Heat: 13.1 kJ for each gram of oxygen used, true for paper, wood and wax (oxygen-use calorimetry, Huggett 1980). */
  const NC = 40, LEN = 15, O2S = 0.2095;
  const FUEL = {
    wool:  { o2: 2 * M.o2 / (3 * M.fe), gas: 0, co2: 0, h2o: 0, kJ: 1118.4 / (3 * M.fe) * 1000 / 1000, share: f => 0.22 + 0.55 * f, v: f => 0.15 + 0.35 * f, tau: 4, lim: 0.10 },      // g per g burned; share, spark speed (cm/s), 4 s and the 10 % oxygen limit are all [EST]
    paper: { o2: 6 * M.o2 / M.cell, co2: 6 * M.co2 / M.cell, h2o: 5 * M.h2o / M.cell, kJ: 13.1 * 6 * M.o2 / M.cell, share: f => 0.60 + 0.34 * f, v: f => 0.4 + 0.8 * f, tau: 5, lim: 0.17 }   // limit from the oxygen index of paper and cotton, 18–19 % at room temperature, a little lower once warm [EST]
  };
  const open = {
    FUEL,
    init(p) {
      p = p || {}; const kind = p.fuel === 'paper' ? 'paper' : 'wool', s = { t: 0, fuel: kind, m0: clamp(p.m_g || 3, 0.1, 5), fluff: clamp(p.fluff == null ? 0.42 : p.fluff, 0, 1), x: new Float64Array(NC), warm: new Float64Array(NC), lit: new Uint8Array(NC), burnt_g: 0, wall: false, o2in: 0, gasOut: 0, bo2: 0, bn2: 0, bco2: 0, bh2o: 0, ex: 0, o2: O2S, Tbox: ROOM, P: P0, Pmax: 0, W: 0, heat: 0, lift: 0, solid: 0, change: 0, shown: 0, glow: 0, burning: false, ever: false, out: null, done: false, atWall: null };
      s.solid = s.m0; if (p.wall) open._lower(s); return s;
    },
    _lower(s) { const n = P0 * BOX / RT; s.wall = true; s.bo2 = n * O2S * M.o2 / 1000; s.bn2 = n * (1 - O2S) * (M.air - O2S * M.o2) / (1 - O2S) / 1000; s.bco2 = s.bh2o = 0; s.Tbox = ROOM; s.o2 = O2S; s.atWall = s.solid - s.m0; },
    step(s, o, dt) {
      o = o || {}; if (o.wall && !s.wall) open._lower(s); else if (o.wall === false && s.wall) { s.wall = false; s.o2 = O2S; s.P = P0; s.Tbox = ROOM; s.atWall = null; }
      const before = s.burnt_g;
      if (o.light != null) { const i = clamp(floor(o.light * NC), 0, NC - 1); if (s.x[i] < 0.9) { s.lit[i] = 1; s.warm[i] = 1; s.ever = true; s.out = null; } }
      subs(dt, 0.1, h => open._sub(s, h));
      s.W = (s.burnt_g - before) * FUEL[s.fuel].kJ * 1000 / dt; s.heat += (s.W - s.heat) * (1 - exp(-dt / (s.W > s.heat ? 2 : 12)));   // tile and ash cool in about 12 s once it is out [EST]
      s.lift = s.wall ? 0 : 0.0007 * pow(max(0, s.heat), 2 / 3); if (s.lift < 0.003) s.lift = 0;                  // g: rising hot air tugs the pan up; plume push ∝ power^⅔, size [EST]. Shut in, the air's push goes round and cancels
      s.change = s.wall ? s.solid - s.m0 + s.bo2 + s.bn2 + s.bco2 + s.bh2o - P0 * BOX / RT * M.air / 1000 : s.solid - s.m0 - s.lift;
      s.shown = show(s.change, 0.01); s.done = s.ever && !s.burning && s.lift === 0 && s.heat < 1; return s;
    },
    _sub(s, h) {
      const F = FUEL[s.fuel], f = s.fluff, b = F.share(f), phi = clamp((s.o2 - F.lim) / (O2S - F.lim), 0, 1), dx = LEN / NC, mc = s.m0 / NC; let any = 0, hot = 0, d = 0;
      if (phi < 0.02) { for (let i = 0; i < NC; i++) if (s.lit[i]) { s.lit[i] = 0; s.out = 'air'; } }                    // too little oxygen left: it goes out
      for (let i = 0; i < NC; i++) if (s.lit[i]) {
        const e = min(1 - s.x[i], h / F.tau * phi * (0.35 + 1.3 * s.x[i] * (1 - s.x[i]) * 2)); s.x[i] += e; d += e * mc * b; hot = max(hot, 1); any++;
        const w = F.v(f) * phi * h / dx; if (i) s.warm[i - 1] += w; if (i < NC - 1) s.warm[i + 1] += w; if (s.x[i] > 0.999) { s.x[i] = 1; s.lit[i] = 0; }
      }
      for (let i = 0; i < NC; i++) if (!s.lit[i] && s.x[i] < 0.5 && s.warm[i] >= 1 && phi >= 0.02) s.lit[i] = 1;
      let still = 0; for (let i = 0; i < NC; i++) still += s.lit[i]; if (s.burning && !still && !s.out) s.out = 'end'; s.burning = still > 0; s.glow = any / NC;
      const o2 = d * F.o2, c = d * F.co2 || 0, w = d * F.h2o || 0; s.burnt_g += d; s.solid += o2 - c - w; s.o2in += o2; s.gasOut += c + w;
      if (s.wall) {
        s.bo2 -= o2; s.bco2 += c; s.bh2o += w; const n = (s.bo2 / M.o2 + s.bn2 / M.n2 + s.bco2 / M.co2 + s.bh2o / M.h2o) * 1000; s.o2 = s.bo2 / M.o2 * 1000 / n;
        s.Tbox += (0.65 * d * F.kJ * 1000 - 4.0 * (s.Tbox - ROOM) * h) / (8.7 + 60);                                        // 12 g of air, and the skin of the walls that warms with it (60 J/K); 4 W/K out; a third of the heat leaves as light [EST]
        s.P = n * R * (s.Tbox + 273.15) / BOX; s.Pmax = max(s.Pmax, s.P - P0);
      }
      s.t += h;
    },
    audit(s) { const F = FUEL[s.fuel]; return { massErr_g: s.solid + s.gasOut - s.o2in - s.m0, boxErr_g: s.wall ? s.change - s.atWall : 0, o2Err_g: s.o2in - s.burnt_g * F.o2 }; },
    run(p) {
      p = Object.assign({ fuel: 'wool', m_g: 3, fluff: 0.42, light: 0, wall: 'never', dropAt: 15, t: 300 }, p);
      return keep('o' + JSON.stringify(p), () => { const s = open.init({ fuel: p.fuel, m_g: p.m_g, fluff: p.fluff, wall: p.wall === 'before' }), rows = []; let endAt = null; for (let t = 0; t < p.t; t++) { open.step(s, { light: t < 2 ? p.light : null, wall: p.wall === 'before' || (p.wall === 'drop' && t >= p.dropAt) }, 1); rows.push({ t: t + 1, change: s.change, solid: s.solid, o2: s.o2, W: s.W, T: s.Tbox, P: s.P }); if (endAt === null && !s.burning) endAt = t + 1; if (s.done && t > 20) break; } return { rows, change: s.change, shown: s.shown, solid_g: s.solid, o2in_g: s.o2in, gasOut_g: s.gasOut, burnt_g: s.burnt_g, o2: s.o2, Pmax_kPa: s.Pmax, out: s.out, endAt, doneAt: s.t, end: s }; });
    },
    answer: p => p.wall === 'before' ? 'same' : p.wall === 'drop' ? 'asked again' : p.fuel === 'paper' ? 'less' : 'more',
    GAIN_MAX: 2 * M.o2 / (3 * M.fe)                                     // 0.382
  };

  /* ============ 3. atoms — a counting model: whole molecules in, atoms keep their numbers, moulds scoop them out ============ */
  const REACT = {
    water:   { ins: [{ f: 'H2', name: 'hydrogen' }, { f: 'O2', name: 'oxygen' }], outs: [{ f: 'H2O', name: 'water' }] },
    methane: { ins: [{ f: 'CH4', name: 'natural gas' }, { f: 'O2', name: 'oxygen' }], outs: [{ f: 'CO2', name: 'carbon dioxide' }, { f: 'H2O', name: 'water' }] },
    soda:    { ins: [{ f: 'NaHCO3', name: 'baking soda' }, { f: 'HC2H3O2', name: 'acetic acid (in vinegar)' }], outs: [{ f: 'NaC2H3O2', name: 'sodium acetate' }, { f: 'H2O', name: 'water' }, { f: 'CO2', name: 'carbon dioxide' }] },
    rust:    { ins: [{ f: 'Fe', name: 'a piece of iron (1 atom)' }, { f: 'O2', name: 'oxygen' }], outs: [{ f: 'Fe2O3', name: 'a unit of rust' }] }
  };
  const add = (a, b, k) => { for (const e in b) a[e] = (a[e] || 0) + b[e] * k; return a; };
  const pool = (rx, n) => REACT[rx].ins.reduce((a, q, i) => add(a, count(q.f), n[i] || 0), {});
  const same = (a, b) => { for (const e in Object.assign({}, a, b)) if ((a[e] || 0) !== (b[e] || 0)) return false; return true; };
  const sets = {};
  /* the product counts that use most atoms (all of them when the set comes out even) */
  function best(rx, n) {
    const key = rx + n; return sets[key] || (sets[key] = (() => { const P = pool(rx, n), outs = REACT[rx].outs.map(q => count(q.f)), tot = Object.values(P).reduce((a, b) => a + b, 0); let top = { used: -1 };
      const go = (i, left, got) => { if (i === outs.length) { const used = tot - Object.values(left).reduce((a, b) => a + b, 0); if (used > top.used) top = { used, outs: got.slice(), left: Object.assign({}, left) }; return; } for (let k = 0; ; k++) { const l = add(Object.assign({}, left), outs[i], -k); if (Object.values(l).some(v => v < 0)) break; got.push(k); go(i + 1, l, got); got.pop(); } };
      go(0, P, []); return { outs: top.outs, left: top.left, even: tot > 0 && top.used === tot }; })());
  }
  const atoms = {
    REACT, pool, best,
    init(p) { const s = { rx: p.rx, n: [0, 0], atoms: [], made: [], next: 1 }; (p.n || []).forEach((k, i) => { for (let j = 0; j < k; j++) atoms.bring(s, i); }); return s; },
    /* a whole molecule comes to the tray: [{id, el, from}] ; at most six of each */
    bring(s, i) { if (s.n[i] >= 6) return null; s.n[i]++; const q = REACT[s.rx].ins[i], c = count(q.f), got = []; for (const e in c) for (let k = 0; k < c[e]; k++) { const a = { id: s.next++, el: e, from: q.f + '#' + s.n[i], in: null }; s.atoms.push(a); got.push(a); } return got; },
    /* a mould over the tray. ids: the atoms under it (left out: the nearest free ones by number). Closes only on exactly its own atoms */
    scoop(s, j, ids) {
      const f = REACT[s.rx].outs[j].f, need = count(f), under = s.atoms.filter(a => a.in === null && (!ids || ids.includes(a.id))), take = [], extra = [], left = Object.assign({}, need);
      under.forEach(a => { if (left[a.el] > 0) { left[a.el]--; take.push(a); } else extra.push(a); }); const gaps = {}; for (const e in left) if (left[e] > 0) gaps[e] = left[e];
      const closed_ = Object.keys(gaps).length === 0; if (closed_) { s.mk = (s.mk || 0) + 1; const mol = f + '#' + s.mk; take.forEach(a => { a.in = mol; }); s.made.push({ f, mol, ids: take.map(a => a.id) }); }
      return { closed: closed_, gaps, taken: take.map(a => a.id), tooMany: ids ? extra.map(a => a.id) : [] };
    },
    unmake(s, mol) { const k = s.made.findIndex(q => q.mol === mol); if (k < 0) return false; s.made.splice(k, 1); s.atoms.forEach(a => { if (a.in === mol) a.in = null; }); return true; },
    /* pegs: every kind of atom, IN (all brought) and OUT (in closed moulds) */
    pegs(s) { const o = {}; s.atoms.forEach(a => { const q = o[a.el] || (o[a.el] = { in: 0, out: 0 }); q.in++; if (a.in) q.out++; }); return o; },
    bare: s => s.atoms.length > 0 && s.atoms.every(a => a.in !== null),
    /* the guess: only for a set that comes out even */
    answer(rx, n) { const b = best(rx, n), i = n.reduce((a, v) => a + v, 0), o = b.outs.reduce((a, v) => a + v, 0); return { even: b.even, molIn: i, molOut: o, key: !b.even ? null : i === o ? 'same number, same atoms' : 'different number, same atoms', left: b.left }; },
    /* what to bring so that the tray can end bare: the smallest even set that holds this one, or null above six */
    bring_more(rx, n) { let r = null; for (let a = n[0]; a <= 6; a++) for (let b = n[1]; b <= 6; b++) if (a + b > 0 && best(rx, [a, b]).even && (!r || a + b < r[0] + r[1])) r = [a, b]; return r && [r[0] - n[0], r[1] - n[1]]; },
    audit(s) { const P = pool(s.rx, s.n), now = {}; s.atoms.forEach(a => { now[a.el] = (now[a.el] || 0) + 1; }); const seen = new Set(s.atoms.map(a => a.id)); return { ok: same(P, now) && seen.size === s.atoms.length && s.made.every(q => same(count(q.f), q.ids.reduce((c, id) => { const e = s.atoms.find(a => a.id === id).el; c[e] = (c[e] || 0) + 1; return c; }, {}))) }; }
  };

  /* ============ 4. why — the what-if machine ============
     The bottle holds 100 g of 5 % vinegar + 2.1 g of soda. Atoms: 95.0 g water, 5.0 g acetic acid, 2.1 g soda. */
  const NA = 6.02214076e23, MB = 102.1;
  const perMol = f => Object.values(count(f)).reduce((a, b) => a + b, 0);
  const N_SODA = 2.1 / M.soda, ATOMS = NA * (95 / M.h2o * 3 + 5 / M.acid * perMol('HC2H3O2') + N_SODA * perMol('NaHCO3'));
  const REACTING = N_SODA * (M.soda + M.acid);                          // 3.6 g: only this much is in molecules that change partners; the water stands by
  const why = {
    ATOMS, REACTING, M_g: MB, PAIR: perMol('NaHCO3') + perMol('HC2H3O2'), RES: { kitchen: 1, school: 0.01, research: 0.0001 },
    /* rule 'vanish': 1 atom in oneIn, of every kind alike, from all 102 g. rule 'lighter': atoms in the molecules that react each lose 1 part in oneIn. oneIn 0 = none */
    world(p) {
      const res = typeof p.balance === 'number' ? p.balance : why.RES[p.balance || 'school'], n = p.oneIn || 0, base = p.rule === 'lighter' ? REACTING : MB, loss = n > 0 ? base / n : 0, shown = -show(loss, res);
      return { loss_g: loss, shown: shown === 0 ? 0 : shown, seen: shown !== 0, res, atomsIn: ATOMS, atomsOut: p.rule === 'lighter' || !n ? ATOMS : ATOMS * (1 - 1 / n), countMatches: p.rule === 'lighter' || !n, fitsReal: shown === 0 };
    },
    /* the rarest loss this balance would still show (half its last digit) */
    limit: (balance, rule) => (rule === 'lighter' ? REACTING : MB) / (0.5 * (typeof balance === 'number' ? balance : why.RES[balance])),
    /* zoom z = 0 … 22: 10^z pairs of molecules; 23: the whole bottle, water and all */
    zoom(z, x, p) { x = x == null ? 1 : x; const all = z >= 23, pairs = all ? N_SODA * NA : min(pow(10, z), N_SODA * NA), a = all ? ATOMS : pairs * why.PAIR, k = p && p.oneIn && p.rule !== 'lighter' ? 1 / p.oneIn : 0; return { pairs, in: a * x, out: a * x * (1 - k), all }; },   // expected numbers: at small zoom with 'vanish', out is an average
    init(p) { return { t: 0, x: 0, p: Object.assign({ rule: 'vanish', oneIn: 0, balance: 'school' }, p), change: 0, shown: 0, in: 0, out: 0, done: false }; },
    step(s, o, dt) { const w = why.world(s.p); s.x = o && o.run === 0 ? s.x : min(1, 1 - (1 - s.x) * exp(-dt / 5)); if (s.x > 0.999) s.x = 1; s.t += dt; s.change = -w.loss_g * s.x; s.shown = show(s.change, w.res); s.in = ATOMS * s.x; s.out = w.atomsOut * s.x; s.done = s.x === 1; return s; },
    audit(s) { const w = why.world(s.p); return { real: !s.p.oneIn, massErr_g: s.change + w.loss_g * s.x }; }
  };

  /* ============ 5. apply — the books, the runs and the beam ============ */
  const HYDR = molar('MgCl2·6H2O'), MGOH = molar('Mg(OH)2'), HCL = molar('HCl'), WAX = molar('C25H52'), BCC = molar('Cu2CO3(OH)2'), CUO = molar('CuO');
  const BOOK = {
    /* 1.0 g Mg(OH)2 (17.1 mmol) + 100.0 g of 0.40 mol/kg acid (40.0 mmol; 34.3 are used) */
    dish:   { start: 'powder', range: [0.2, 1], lead: 1, ins: [['powder', 1], ['acid', 100]], outs: [['crystals', HYDR / MGOH], ['water', 101 - HYDR / MGOH]], hide: ['water', 'crystals'], secs: 1800 },
    green:  { start: 'green', range: [2, 10], ins: [['green', 1]], outs: [['black', 2 * CUO / BCC], ['gases', 1 - 2 * CUO / BCC]], hide: ['gases', 'black'], secs: 240 },
    /* C25H52 + 38O2 → 25CO2 + 26H2O */
    candle: { start: 'wax', range: [0.5, 2], ins: [['wax', 1], ['oxygen', 38 * M.o2 / WAX]], outs: [['co2', 25 * M.co2 / WAX], ['water', 26 * M.h2o / WAX]], hide: ['oxygen', 'co2'], secs: 540 }     // about 0.11 g of wax a minute [EST]; drying 1800 s and heating 240 s [EST]
  };
  const split = (list, tot) => { const v = list.map(q => floor(q.g * 10 + 1e-6)); let miss = round(tot * 10) - v.reduce((a, b) => a + b, 0); list.map((q, i) => [q.g * 10 - v[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (miss > 0) { v[i]++; miss--; } }); return v.map(x => x / 10); };   // to 0.1 g so that the column adds up
  const apply = {
    BOOK,
    book(kind, amount, hidden) {
      const B = BOOK[kind], a = clamp(amount == null ? (kind === 'green' ? 10 : 1) : amount, B.range[0], B.range[1]), side = l => l.map(([k, f]) => ({ k, g: f * a })), ins = side(B.ins), outs = side(B.outs), tot = ins.reduce((s, q) => s + q.g, 0);
      [ins, outs].forEach(l => { const v = split(l, tot); l.forEach((q, i) => { q.show = v[i]; }); }); const h = hidden || B.hide[0], part = ins.concat(outs).filter(q => q.k === h).pop(), st = ins[0].show;
      return { ins, outs, total: round(tot * 10) / 10, start: { k: B.start, show: st }, hidden: h, hidden_g: part.show, hiddenTrue_g: part.g, answer: part.show === 0 ? 'nothing' : abs(part.show - st) < 0.05 ? 'equal' : part.show > st ? 'more' : 'less' };
    },
    /* where the grams of 1 g-of-powder crystals came from; the powder's own oxygen and hydrogen turned to water, almost all of it dried off */
    origins(a) { a = a == null ? 1 : a; const n = a / MGOH; return { powder: n * 24.305, acid: n * 2 * 35.45, water: n * 6 * M.h2o, total: n * HYDR, powderLost: n * 2 * molar('OH'), spareAcid: (0.040 * a - 2 * n) * HCL }; },
    init(p) { const b = apply.book(p.kind, p.amount, p.hidden); return { t: 0, kind: p.kind, x: 0, go: 0, book: b, now: {}, done: false, trap: 0 }; },
    step(s, o, dt) {                                                    // o.go 0..1: tipped / burner in; o.lapse: times faster than life
      const B = BOOK[s.kind], g = clamp(o && o.go != null ? +o.go : 1, 0, 1); s.go += (g - s.go) * (1 - exp(-dt / 2)); s.x = min(1, s.x + s.go * dt * (o && o.lapse || 1) / B.secs); if (s.x > 0.99999) s.x = 1; s.t += dt;
      const x = s.x; s.now = {}; s.book.ins.forEach(q => { s.now['in_' + q.k] = q.g * (1 - x); }); s.book.outs.forEach(q => { s.now['out_' + q.k] = q.g * x; });
      s.trap = s.book.hidden === 'oxygen' ? s.book.hiddenTrue_g : s.now['out_' + s.book.hidden]; s.done = x === 1; return s;
    },
    audit(s) { let t = 0; for (const k in s.now) t += s.now[k]; return { massErr_g: s.t ? t - s.book.ins.reduce((a, q) => a + q.g, 0) : 0 }; },
    /* gas caught in a soft bag on a beam in air: the bag swells and air holds it up. A stiff, sealed, tared trap reads true */
    bag: (co2_g, water_g) => { const V = co2_g / M.co2 * 1000 * A1.VM; return { V_mL: V, reads_g: co2_g + (water_g || 0) - V * RHO }; },
    WEIGHTS: [50, 20, 10, 5, 2, 1, 0.5, 0.2, 0.1],
    weigh: g => { const out = []; let k = round(g * 10); apply.WEIGHTS.forEach(w => { const q = round(w * 10); while (k >= q) { k -= q; out.push(w); } }); return out; }
  };
  /* an oak-and-brass beam: leans towards the heavier pan, swings and settles. a in degrees, + = left pan down; stop at ±12°; 6° for each gram near level [EST] */
  const beam = {
    init: () => ({ a: 0, v: 0, still: 0, level: true, t: 0 }),
    step(s, L, Rg, dt) { const d = L - Rg, eq = 12 * Math.tanh(d * 0.5); subs(dt, 0.05, h => { s.v += (6.0 * (eq - s.a) - 1.6 * s.v) * h; s.a = clamp(s.a + s.v * h, -13, 13); }); const q = abs(s.v) < 0.15 && abs(s.a - eq) < 0.15; s.still = q ? s.still + dt : 0; s.level = abs(d) <= 0.05 + 1e-9; s.t += dt; s.done = s.still >= 3; return s; }
  };

  return { closed, open, atoms, why, apply, beam, copy, show, RHO, BOX, M, balloonP };
})();
/* <<< model */
  /* ============================================================
     SET-UPS, STATE
     ============================================================ */
  const SETUPS = [
    { value: 'closed', label: 'Seal it', teaches: ['B3.1', 'B3.2'] },
    { value: 'open', label: 'Burn it', teaches: ['B3.2'] },
    { value: 'atoms', label: 'Count atoms', teaches: ['B3.3'] },
    { value: 'why', label: 'Break the law', teaches: ['B3.4'] },
    { value: 'apply', label: 'Balance the book', teaches: ['B3.5'] }
  ];
  const BASE = {
    setup: 'closed', soda: 2.1, mix: 'fizz', top: 'cap', wall: 'off', tilt: 0, cap: 0, lens: true,
    fuel: 'wool', m: 3, fluff: 0.6, wall2: 'never', fire: 0,
    rx: 'water', na: 2, nb: 1, nums: true,
    rule: 'vanish', oneIn: 0, bal: 'school', zoom: 6, could: 'none',
    kind: 'dish', dishA: 1.0, greenA: 10, waxA: 1.0, hidD: 'water', hidG: 'gases', hidC: 'co2', guess: 0, start: 0, from: 'none'
  };
  function preset(o) { return Object.assign({}, BASE, o); }
  const is = (...v) => S => v.indexOf(S.p.setup) >= 0;
  const hsh = (i, k) => { const v = Math.sin(i * 12.9898 + (k || 0) * 78.233) * 43758.5453; return v - Math.floor(v); };
  const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const st = (v, q, a, b) => +clamp(Math.round(v / q) * q, a, b).toFixed(4);
  const f0 = v => v.toFixed(0), f1 = v => v.toFixed(1), f2 = v => v.toFixed(2), Cap = s => s[0].toUpperCase() + s.slice(1);
  /* a change in grams, always with its sign: 0.00, +0.52, −0.69 */
  const sg = (v, d) => { const n = d == null ? 2 : d, r = Math.abs(v).toFixed(n); return +r === 0 ? r : (v > 0 ? '+' : '−') + r; };

  const LINES = {
    closed: 'Nothing got out, so the reading did not change. Gas has mass too',
    open: 'An open pan can lose mass to the air, or take mass from it',
    atoms: 'The number of molecules can change. The atoms do not',
    why: 'The same atoms, each with the same mass, make the same total',
    apply: 'Mass in = mass out, so I can find the part that is missing'
  };
  const earn = (S, k) => { S.file = S.file || {}; S.file[k] = true; };

  const RATE1 = 3, RATE2 = 3;                                          // how much faster than life the bottle and the fire run
  const AMT = { dish: 'dishA', green: 'greenA', candle: 'waxA' }, HID = { dish: 'hidD', green: 'hidG', candle: 'hidC' };
  const bookOf = p => M.apply.book(p.kind, p[AMT[p.kind]], p[HID[p.kind]]);

  function setup(S) {
    const p = S.p; S.ta = 0; S.ts = 0; S.held = null; if (!S.file) S.file = {};
    if (p.setup === 'closed') { S.b = M.closed.init({ mix: p.mix, soda_g: p.mix === 'fizz' ? p.soda : 0, top: p.top, wall: p.wall === 'on' }); S.hist = [M.copy(S.b)]; S.at = 0; S.pour = p.tilt; S.wz = p.wall === 'on' ? 0 : 0.12; S.opened = null; S.mixT = 0; S.sealOK = S.early = false; }
    if (p.setup === 'open') { S.f = M.open.init({ fuel: p.fuel, m_g: p.m, fluff: p.fluff, wall: p.wall2 === 'before' }); S.hist = [M.copy(S.f)]; S.at = 0; S.wz = p.wall2 === 'before' ? 0 : 0.10; S.beam = M.beam.init(); S.lx = null; S.midway = false; S.spark = 0; }
    if (p.setup === 'atoms') { p.na = Math.min(p.na, maxIn(p.rx)); p.nb = Math.min(p.nb, maxIn(p.rx)); S.k = M.atoms.init({ rx: p.rx, n: [p.na, p.nb] }); S.anim = []; S.msg = null; S.pos = {}; S.k0 = [p.na, p.nb]; S.plan = {}; S.locked3 = !!(typeof window !== 'undefined' && window.__NO_ASK); S.later = false; S.stuckT = 0; S.wasStuck = false; }
    if (p.setup === 'why') { S.w = M.why.init({ rule: p.rule, oneIn: p.oneIn, balance: M.why.RES[p.bal] }); S.zz = p.zoom; S.lev = null; }
    if (p.setup === 'apply') { S.a = M.apply.init({ kind: p.kind, amount: p[AMT[p.kind]], hidden: p[HID[p.kind]] }); S.beam = M.beam.init(); S.swing = 0; S.locked = null; S.level = null; }
    if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -Math.PI / 2, phi: 0.3, dist: 0.9, target: [0, 0, 0.1], fov: 0.72 }); S.cam.minDist = 0.2; S.cam.maxDist = 7; S.camFor = p.setup; }
  }
  /* the state on the stage: the newest, or a moment the student has wound back to */
  const nowOf = (S, live) => { const H = S.hist, i = S.at >= H.length - 1 ? -1 : Math.floor(S.at); return i < 0 ? live : H[i]; };
  const cur = S => S.p.setup === 'closed' ? nowOf(S, S.b) : nowOf(S, S.f);

  function step(S, dt) {
    const p = S.p; S.ta += dt;
    if (p.setup === 'closed') {
      const live = S.at >= S.hist.length - 1.001; if (S.held === 'time') return; if (!live) { S.at = Math.min(S.hist.length - 1, S.at + dt * RATE1 * 2); return; }
      const wantW = p.wall === 'on' ? 0 : 0.12; S.wz += (wantW - S.wz) * Math.min(1, dt * 4); if (Math.abs(S.wz - wantW) < 0.002) S.wz = wantW;
      S.b.capS = p.cap; if (p.tilt > S.pour) S.pour = Math.min(p.tilt, S.pour + dt * 0.8); else S.pour = p.tilt;
      M.closed.step(S.b, { tilt: S.pour, open: p.cap, wall: S.wz < 0.004 }, dt * RATE1); if (p.cap > 0.05 && S.opened == null && S.b.made_g > 0.05) S.opened = S.b.shown; S.ts += dt * RATE1; if (S.b.t - S.hist[S.hist.length - 1].t >= 0.5) { S.hist.push(M.copy(S.b)); if (S.hist.length > 1200) S.hist.shift(); } S.at = S.hist.length;
      const mixed = S.b.made_g > 0.02 || S.b.cloud > 0.5; if (p.cap > 0.05 && p.top === 'cap' && p.mix === 'fizz' && !S.sealOK && S.b.made_g > 0.02) S.early = true;
      S.mixT = (p.mix === 'fizz' ? S.b.boat < 1e-6 && p.tilt > 0.05 : S.b.cloud > 0.5) || p.mix === 'fizz' && p.soda <= 0 ? (S.mixT || 0) + dt * RATE1 : 0; if ((S.b.settled || S.b.done) && S.mixT > 15 && p.tilt > 0.05 && S.b.t > 25 && (p.cap < 0.05 || p.top !== 'cap' || p.mix === 'cloud') && !S.early) S.sealOK = true; if (S.sealOK && S.b.settled && mixed && p.mix === 'fizz' && p.soda >= 0.5 && Math.abs(S.b.shown) < 0.005 && !S.early && S.b.left_g < 0.005) earn(S, 'closed');
    }
    if (p.setup === 'open') {
      if (S.held === 'time') return; const live = S.at >= S.hist.length - 1.001; if (!live) { S.at = Math.min(S.hist.length - 1, S.at + dt * RATE2 * 2); return; }
      const want = p.wall2 === 'never' ? 0.10 : 0; S.wz += (want - S.wz) * Math.min(1, dt * 5); if (Math.abs(S.wz - want) < 0.002) S.wz = want; if (p.wall2 === 'drop' && S.f.ever) S.midway = true;
      if (S.spark > 0) S.spark -= dt; const lit = S.spark > 0 && !S.f.ever ? 0.5 : S.lx != null ? S.lx : p.fire > 0 && !S.f.ever ? (p.fire - 1) / 2 : null; M.open.step(S.f, { light: lit, wall: S.wz < 0.004 }, dt * RATE2); S.ts += dt * RATE2; if (S.f.t - S.hist[S.hist.length - 1].t >= 0.5) { S.hist.push(M.copy(S.f)); if (S.hist.length > 1200) S.hist.shift(); } S.at = S.hist.length;
      if (S.f.done) earn(S, 'open');
    }
    if (p.setup === 'open') M.beam.step(S.beam, cur(S).change * 3.2, 0, Math.min(0.1, dt * 2));
    if (p.setup === 'atoms') stepAtoms(S, dt);
    if (p.setup === 'why') { const a1 = ((S.held === 'lever' && S.lev != null ? S.lev : levOf(p.oneIn)) - 2) * 0.34; S.lv = S.lv == null ? a1 : S.lv + (a1 - S.lv) * Math.min(1, dt * 8); S.zz += (p.zoom - S.zz) * Math.min(1, dt * 3); if (S.ta > 1) { M.why.step(S.w, {}, dt * 8); if (S.w.done && p.oneIn) earn(S, 'why'); } }
    if (p.setup === 'apply') {
      if (p.start > 0 && S.locked == null) S.locked = p.guess; if (S.locked != null) { M.apply.step(S.a, { go: 1, lapse: M.apply.BOOK[p.kind].secs / 9 }, dt); if (S.a.done) S.swing = Math.min(1, S.swing + dt / 2.2); }
      M.beam.step(S.beam, S.swing >= 1 ? S.a.book.hidden_g * 1 : 0, S.locked == null ? p.guess * 0 + (p.guess > 0 ? p.guess : 0) : S.locked, Math.min(0.1, dt)); if (S.swing >= 1 && S.beam.done) { S.level = Math.abs(S.locked - S.a.book.hidden_g) < 0.051; earn(S, 'apply'); }
    }
  }

  /* ============================================================
     THE STAGES — GL3 and the unit's apparatus (a3-g7b.js)
     ============================================================ */
  const BG = '#141A24', LBG = '#102036', ZOOM = 'about 60 million times', VIO = '#B57BFF', SANS = '"IBM Plex Sans",sans-serif';
  const lcam = (S, k, o) => (S._lc = S._lc || {}, S._lc[k] = S._lc[k] || Camera(Object.assign({ theta: -Math.PI / 2, phi: 0.10, dist: 9, target: [0, 0, 0], fov: 0.70 }, o)));
  const LOPT = { radius: 4.5, env: 0.75, key: 2.2, light: [-0.4, -0.9, 0.8] };
  const wob = (i, t, a, f) => [a * Math.sin(t * (f || 3) * (0.7 + 0.6 * hsh(i, 1)) + 6.28 * hsh(i, 2)), a * Math.sin(t * (f || 3) * (0.7 + 0.6 * hsh(i, 3)) + 6.28 * hsh(i, 4)), a * Math.sin(t * (f || 3) * (0.7 + 0.6 * hsh(i, 5)) + 6.28 * hsh(i, 6))];
  const spin = (i, t, w) => [6.28 * hsh(i, 7) + (w || 0) * t * (hsh(i, 8) - 0.5) * 2, 6.28 * hsh(i, 9) + (w || 0) * t * (hsh(i, 10) - 0.5) * 2, 6.28 * hsh(i, 11)];
  const lensAt = (g, k) => { const nar = g.w < 640, r = (nar ? Math.min(g.w * 0.185, g.h * 0.195) : Math.min(g.h * 0.29, g.w * 0.17)) * (k || 1); return { x: g.w - r - (nar ? 12 : 22), y: nar ? 66 + r : 74 + r, r, nar }; };
  const lensBox = L0 => ({ x: L0.x - L0.r - 10, y: L0.y - L0.r - 10, w: 2 * L0.r + 34, h: 2 * L0.r + 40 });
  function along(S, e, a, b) { const G = window.GL3, p = G.at(S, a), q = G.at(S, b), dx = q.x - p.x, dy = q.y - p.y; return ((e.x - p.x) * dx + (e.y - p.y) * dy) / Math.max(1e-6, dx * dx + dy * dy); }
  function onPlane(S, e, h) { const G = window.GL3; let x = 0, y = 0; for (let k = 0; k < 8; k++) { const a = G.at(S, [x, y, h]), b = G.at(S, [x + 0.002, y, h]), c = G.at(S, [x, y + 0.002, h]), m = [(b.x - a.x) / 0.002, (c.x - a.x) / 0.002, (b.y - a.y) / 0.002, (c.y - a.y) / 0.002], D = m[0] * m[3] - m[1] * m[2]; if (Math.abs(D) < 1e-6) break; const u = e.x - a.x, v = e.y - a.y; x += clamp((u * m[3] - v * m[1]) / D, -0.3, 0.3); y += clamp((m[0] * v - m[2] * u) / D, -0.3, 0.3); } return [x, y]; }
  /* the same dish of crystals from lab 1 stands on every bench until tab 5 explains it */
  function puzzleDish(K, at) { const A = window.A3_7B, g = K.group({ at }); K.lathe([[0, 0.001], [0.022, 0.0014], [0.030, 0.006], [0.0315, 0.006], [0.023, 0], [0, 0]].reverse(), 'glass', { in: g, order: 3, m: { opacity: 0.22, side: K.T.DoubleSide } }); A.crystals(K, 120, 0.018, 0.0032, '#FFFFFF', { in: g, at: [0, 0, 0.0014], kind: 'slant', h: 0.006 }); A.card(K, 0.052, 0.020, ['+2.5 g ?'], { in: g, at: [0, -0.043, 0] }); return g; }

  /* the rail that runs time backwards: the same bead in both weighing tabs */
  function timeRail(K, x0, x1, y) {
    K.box([x1 - x0 + 0.030, 0.022, 0.019], 'wood', { at: [(x0 + x1) / 2, y, 0.0095], bevel: 0.002, m: { color: '#C79A63' } }); K.rod([x0, y + 0.004, 0.027], [x1, y + 0.004, 0.027], 0.0014, 'chrome'); [x0 - 0.004, x1 + 0.004].forEach(x => K.box([0.005, 0.008, 0.015], 'castIron', { at: [x, y + 0.004, 0.0245], bevel: 0.001 }));
    const s = K.screen(x1 - x0 + 0.02, 0.018, { at: [(x0 + x1) / 2, y - 0.0113, 0.0098], rot: [Math.PI / 2, 0, 0], px: 1200, lit: false, clear: true }); s.paint('t', (x, W, H) => { x.fillStyle = '#1D2530'; x.font = '700 ' + H * 0.84 + 'px ' + SANS; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText('◀ rewind', W * 0.03, H * 0.55); x.textAlign = 'right'; x.fillText('now', W * 0.97, H * 0.55); }); return K.sphere(0.0062, 'gloss', { at: [x1, y + 0.004, 0.027], m: { color: '#D8322E' } });
  }
  const railU = S => { const n = S.hist.length - 1; return n < 2 ? 1 : clamp(S.at / n, 0, 1); };

  /* ============================================================
     1 · SEAL IT
     ============================================================ */
  const PT = 0.055, RX = [-0.115, 0.115], RY = -0.284, START_G = { cap: 131.60, balloon: 214.80, none: 131.10 }, NEWT = p => p.top === 'balloon';
  const base1 = p => START_G[p.top] + (p.mix === 'fizz' ? p.soda - 2.1 : 21.4);
  function lensGas(K) {
    const A = window.A3_7B, at = A.atoms(K, { O: 160, C: 60, N: 80, H: 60 });
    return s => { const c = cur(s), t = s.ta, p = s.p, dens = c.wall ? 1 : p.top === 'cap' ? 1 + c.over_atm : 1, made = clamp(c.made_g / 1.1, 0, 1), n0 = 9, nA = n0, nC = Math.round(made * 9 * (p.top === 'cap' && c.over_atm > 0.05 ? 1 : 0.8)); at.begin(); void dens;
      const fly = (i, second, f) => { const r = (i * 4) % 9, sp = (0.35 + 0.80 * ((r * 0.382) % 1)) * (r % 2 ? 1 : -1), x = (((sp * t + 7.4 * ((r * 0.618 + 0.13) % 1) + (second ? 3.7 + 0.7 * (hsh(r, 24) - 0.5) : 0)) % 7.4) + 7.4) % 7.4 - 3.7; f(x, 0.5 * (hsh(i + (second ? 20 : 0), 25) - 0.5), (r - 4) * 0.74 + 0.05 * Math.sin(t * 1.3 + i)); }, tw = i => [6.28 * hsh(i, 7) + t * (hsh(i, 8) - 0.5), 0.32 * Math.sin(t * (0.5 + 0.5 * hsh(i, 9)) + 6 * hsh(i, 10)), 0];
      for (let i = 0; i < nA; i++) fly(i, false, (x, y, z) => at.mol(i % 5 === 4 ? 'O2' : 'N2', x, y, z, tw(i))); for (let i = 0; i < nC; i++) fly(i, true, (x, y, z) => at.mol('CO2', x, y, z, tw(i + 60))); at.end(); };
  }
  function drawClosed(S, g) {
    const p = S.p, G = window.GL3, nar = g.w < 640, c = cur(S), bal = p.top === 'balloon';
    const sc = G.scene(S, ['closed', p.mix, bal].join(), K => {
      const A = window.A3_7B; K.lab({ w: 1.7, d: 0.95 }); A.mat(K, 0.74, 0.42, { at: [0, 0.01, -0.0055], colour: '#5E6B78' }); const B = A.scale(K, { pan: 0.24 }), W = A.wall(K, 0.214, { at: [0, 0, PT], h: 0.236 }), bead = timeRail(K, RX[0], RX[1], RY), hook = K.group(); K.rod([0, 0, 0.004], [0, 0, 0.9], 0.0011, 'chrome', { in: hook }); K.mesh(new K.T.TorusGeometry(0.0075, 0.0017, 10, 30, 4.4), 'chrome', { in: hook, at: [0, 0, -0.003], rot: [Math.PI / 2, 0, 0] });
      // the vessel stands on the pan; the powder waits in a paper boat until the student tips it in
      const ves = K.group({ at: [0, 0.0, PT] }), body = K.group({ in: ves }); let v, neck, pet = null; if (bal) { v = K.conical(0.041, 0.128, { in: body }); neck = 0.128; } else { pet = A.pet(K, { in: body }); v = pet.v; neck = 0.212; }
      const bl = bal ? A.balloon(K, { in: body, at: [0, 0, neck], neck: 0.0142, colour: '#E8453C' }) : null, rI = z => v.rAt(z), fz = A.fizz(K, 170, { in: body, r: bal ? 0.034 : 0.028, size: 0.0013, speed: 0.05, z0: 0.006 }), fm = A.foam(K, 560, { in: body, size: 0.0022 }), fl = A.flakes(K, 420, { in: body, r: bal ? 0.036 : 0.030, z0: 0.006, size: 0.0010 });
      const boat = K.group({ in: body, at: [0, 0, bal ? 0.085 : 0.150] }); K.lathe([[0, -0.006], [0.0075, -0.005], [0.0095, 0.004], [0.0092, 0.004], [0.0070, -0.0045], [0, -0.0055]], 'paper', { in: boat, m: { side: K.T.DoubleSide } }); const pw = A.powder(K, 0.0082, 0.0045, '#FBFBF8', { in: boat, at: [0, 0, -0.002] }); K.rod([0, 0.008, 0.002], [0, 0.0105, bal ? 0.043 : 0.055], 0.0004, 'matt', { in: boat }); const drop = A.powder(K, 0.016, 0.004, '#FBFBF8', { in: body, at: [0, 0, 0.005] });
      const mouth = [0, 0, PT + neck], sp = A.spill(K, 130, { life: 9, size: 0.046, alpha: 0.95, colour: VIO, path: (u, i) => { const a = TAU * hsh(i, 41), w = 0.7 + 0.6 * hsh(i, 42), up = 0.020 * Math.sin(Math.min(1, u * 7) * Math.PI), r1 = 0.012 + 0.032 * smooth(0, 0.18, u) + 0.24 * Math.pow(Math.max(0, u - 0.30) / 0.70, 0.8) * w, z = u < 0.34 ? mouth[2] + up - (mouth[2] - PT - 0.012) * smooth(0.05, 0.34, u) : r1 < 0.155 ? PT + 0.012 : Math.max(0.014, PT + 0.012 - (r1 - 0.155) * 1.3); return [r1 * Math.cos(a) + 0.004 * Math.sin(9 * u + i), r1 * Math.sin(a) * 0.9 - 0.01, z + 0.006 * hsh(i, 43)]; } });
      const inner = K.puffs(20, { in: body, at: [0, 0, 0.05], spread: bal ? 0.018 : 0.020, rise: bal ? 0.06 : 0.11, size: 0.032, alpha: 0.58, life: 4, color: VIO });
      puzzleDish(K, [0.255, 0.045, 0]); A.bottle(K, { at: [-0.245, 0.06, 0], h: 0.15, r: 0.036, name: p.mix === 'fizz' ? 'vinegar' : 'sodium|carbonate', sub: p.mix === 'fizz' ? '100 mL used' : 'solution', liquid: '#EFE7CF', alpha: 0.4 }); if (p.mix === 'fizz') A.bottle(K, { at: [-0.32, 0.10, 0], h: 0.11, r: 0.032, name: 'baking|soda', body: 'white', cap: '#C8322C', band: '#C8322C' }); A.goggles(K, { at: [0.20, 0.22, 0], rot: [0, 0, -0.3] });
      return s => {
        const q = cur(s), P = s.p, tipping = s.at >= s.hist.length - 1.001 ? s.pour : 0, left = clamp(q.boat / Math.max(0.01, q.n0soda || 1), 0, 1), fizz = P.mix === 'fizz'; W.set(s.wz); hook.position.set(0, 0, PT + 0.262 + s.wz + 0.050 * (1 - smooth(0, 0.012, s.wz))); B.show((base1(P) + q.shown).toFixed(2), sg(q.shown), Math.abs(q.shown) < 0.005 ? '#7CF0B0' : '#FFB27A');
        const lean = 0.42 * smooth(0, 0.6, tipping) * (left > 0.02 && fizz || !fizz && q.cloud < 0.95 ? 1 : 0); ves.rotation.set(0, lean, 0); ves.position.x = lean * 0.012; boat.visible = fizz && P.soda > 0; pw.scale.setScalar(Math.max(0.05, Math.cbrt(left))); boat.rotation.y = lean * 2.2; drop.visible = fizz && q.sl > 0.4; drop.scale.setScalar(clamp(Math.cbrt(q.sl / 25), 0.1, 1));
        const zl = bal ? (0.0305 + (fizz ? 0 : 0.0)) : 0.0355, cl = q.cloud || 0; v.fill(zl, fizz ? '#F0E6C4' : A.mix('#DDEFF8', '#FFFFFF', cl), fizz ? 0.42 : 0.36 + 0.55 * cl); fz.step(s.ta, clamp(q.bub * 1.4, 0, 1), zl); fm.set(zl, 0.016 * clamp(q.bub * 1.5, 0, 1), rI, s.ta); fl.step(s.ta, cl, zl, smooth(30, 160, q.t) * 0.8);
        if (pet) { pet.cap(P.top === 'none' ? 1 : s.at >= s.hist.length - 1.001 ? P.cap : q.capS || 0); pet.capGroup.visible = P.top !== 'none'; pet.capGroup.updateWorldMatrix(true, false); const v9 = pet.capGroup.localToWorld(new K.T.Vector3(0, 0, 0.2075)); s._capAt = [v9.x, v9.y - 0.012, v9.z + 0.006]; } if (bl) bl.blow(3e-6 + (q.Vb || 0) * 1e-6, 0.03 * Math.sin(s.ta * 1.3) * (q.Vb > 60 ? 1 : 0));
        inner.emit = fizz ? clamp(q.made_g / 0.9, 0, 1) : 0; inner.step(s.ta); const H = s.hist, tn = q.t; sp.step(tn, tb => { const i = Math.min(H.length - 1, Math.max(0, Math.round(tb / 0.5))), h = H[i]; return h && !h.wall ? Math.sqrt(clamp(h.flowCo2 / 30, 0, 1)) : 0; });
        bead.position.x = RX[0] + (RX[1] - RX[0]) * railU(s);
      };
    }, { focus: [0, 0, 0.1], radius: 0.55, frame: [[-0.300, -0.302, 0.0], [0.470, 0.06, 0.44]], frameN: [[-0.150, -0.362, 0.0], [0.265, 0.05, 0.47]], view: { theta: -Math.PI / 2 + 0.03, phi: 0.24 } });
    G.draw(g, S, sc, { bg: BG }); if (!sc) return; const L0 = lensAt(g), zm = PT + (bal ? 0.10 : 0.125), q = G.at(S, [0.006, -0.01, zm]);
    if (p.lens && p.mix === 'fizz') window.A3_7B.inset(g, S, G.scene(S, 'gas', lensGas, LOPT), Object.assign({ cam: lcam(S, 'g'), from: [q.x, q.y], spot: 7, bg: LBG, title: c.made_g > 0.05 ? 'air and the new gas' : 'just air in here', sub: nar ? 'many times magnified' : c.made_g > 0.05 ? 'black and red: the new gas, carbon dioxide' : 'nitrogen and oxygen, really much farther apart' }, L0)); if (p.lens && p.mix === 'fizz' && !nar) window.A3_7B.atomKey(g, L0, [['N', 'nitrogen'], ['O', 'oxygen'], ['C', 'carbon']]);
    const live = S.at >= S.hist.length - 1.001; if (live && p.tilt < 0.99) G.handle(g, S, [0.034, -0.010, PT + (bal ? 0.060 : 0.110)], 'tip', { r: nar ? 11 : 13 }); if (p.top === 'cap' && live) G.handle(g, S, S._capAt || [0, -0.012, PT + 0.222], 'cap', { r: nar ? 10 : 12 }); G.handle(g, S, [0, 0, PT + S.wz + 0.258], 'wall', { r: nar ? 11 : 13 }); if (S.hist.length > 6) G.handle(g, S, [RX[0] + (RX[1] - RX[0]) * railU(S), RY + 0.004, 0.027], 'time', { r: nar ? 10 : 12 });
    G.labels(g, S, [live && p.tilt < 0.05 && { at: [0.034, -0.010, PT + (bal ? 0.060 : 0.110)], text: p.mix === 'fizz' ? 'tip the powder in' : 'tip the two liquids together', side: 'r', r: 12 }, p.top === 'cap' && p.mix === 'fizz' && c.made_g > 0.05 && live && p.cap < 0.05 && !S.early && { at: [0, -0.012, PT + 0.222], text: S.sealOK ? 'now twist the cap' : 'wait: is it still fizzing?', side: 'l', r: 12 }, !nar && { at: [-0.10, -0.107, PT + S.wz + 0.12], text: S.wz < 0.01 ? 'the wall: sealed on the pan' : 'the wall', sub: S.wz < 0.01 ? 'nothing can cross it' : 'pull it down over everything', side: 'l' }, c.flowCo2 > 1.5 && { at: [-0.07, -0.05, PT + 0.03], text: 'gas spilling out', sub: 'coloured so you can see it', side: 'l', colour: '#D9BFFF' }], { avoid: p.lens ? [lensBox(L0)] : [] });
    const s = c.shown, same = Math.abs(s) < 0.005, act = p.mix === 'fizz' ? c.made_g > 0.02 : c.cloud > 0.05, busy = !c.settled && act, fizzOut = p.mix === 'fizz' && !bal && c.settled && s < -0.05;
    kit().header(g, !live ? 'Winding time back' + (p.top !== 'balloon' && S.hist[S.hist.length - 1].shown < -0.05 ? ': the gas goes in again, and the reading climbs' : '') : !act ? (p.mix === 'fizz' ? 'Nothing is mixed yet: ' : 'Two clear liquids, not mixed yet: ') + base1(p).toFixed(2) + ' g' : same ? (p.mix === 'fizz' ? (busy ? 'It is fizzing hard, and the balance has not moved: change 0.00 g' : 'All that gas, and the change is 0.00 g') : 'A new white solid, and the change is 0.00 g') : bal ? 'The balloon is full and nothing got out, yet the reading fell ' + f2(-s) + ' g' : c.flowCo2 > 1.5 ? 'Gas is pouring out and the reading is falling: ' + sg(s) + ' g' : S.early ? 'It was opened while it fizzed, and ' + f2(-s) + ' g got out. Press Reset, and keep the cap shut' : 'The reading has fallen by ' + f2(-s) + ' g: gas has left the pan',
      (p.top === 'cap' ? ((live ? p.cap : c.capS || 0) < 0.05 ? 'cap shut' : 'cap open') : bal ? 'a balloon over the neck' : 'no top') + (S.wz < 0.01 ? ' · the wall is down' : '') + (c.over_atm > 0.05 ? ' · the gas inside pushes ' + f1(1 + c.over_atm) + ' times as hard as the air outside' : fizzOut ? ' · ' + f2(c.made_g) + ' g of gas was made: the rest of it is dissolved, or still in the bottle' : ' · the red bead runs time back') + ' · 3 times real speed');
  }

  /* ============================================================
     2 · BURN IT
     ============================================================ */
  const BX = -0.06, BA = 0.165, BH = 0.40, BD = 0.275, PZ = () => BH - BD - 0.003, WOOL = [0.052, 0.034, 0.018];
  const panAt = S => { const r = S.beam.a * Math.PI / 180; return [BX - BA * Math.cos(r), 0, BH - BA * Math.sin(r) - BD - 0.003]; };
  /* places for the air molecules beside the iron: three columns, every second one half a step lower */
  const slot9 = j => [0.98 + (j % 3) * 1.02, 0.1, -2.85 + Math.floor(j / 3) * 1.15 + (j % 3 === 1 ? 0.57 : 0)];
  const IGN = [-0.285, -0.090, 0], wallAt = S => { const q = panAt(S), k = smooth(0.0, 0.03, S.wz); return [q[0] + (BX - BA - q[0]) * k, 0, q[2] + (PZ() - q[2]) * k + S.wz]; };
  function lensBurn(K, S0) {
    const A = window.A3_7B, wool = S0.p.fuel === 'wool', at = A.atoms(K, { Fe: 220, O: 160, C: 60, H: 90, N: 40, Vo: 2 }), FE = []; for (let k = -4; k <= 4; k++) for (let j = -1; j <= 1; j++) for (let i = 0; i < 4; i++) FE.push([-3.2 + i * 0.62, j * 0.66 + (i & 1) * 0.33, k * 0.70 + (i & 1) * 0.35]);
    return s => { const c = cur(s), t = s.ta, mid = c.x[20] || 0, av = [...c.x].reduce((a, b) => a + b, 0) / 40, e = clamp(Math.max(av, mid * 0.6) * 1.05, 0, 1); at.begin();
      if (wool) { FE.forEach((q, i) => { const w = wob(i, t, 0.03 + 0.05 * clamp(c.glow || 0, 0, 1), 8); at.atom('Fe', q[0] + 0.12 * e * (i % 4) + w[0], q[1] + w[1], q[2] + w[2]); }); const n = 22; for (let i = 0; i < n; i++) { const u = clamp(e * (n + 1) - i, 0, 1), seat = [-0.95 - 0.62 * (i % 3) + 0.12 * e * 3, ((i * 7) % 3 - 1) * 0.66, -2.8 + 5.6 * ((i * 0.618) % 1)], pi = Math.floor(i / 2), far = slot9([0, 1, 3, 4, 5, 6, 8, 10, 11, 12, 13][pi]), h = smooth(0, 1, u), d1 = wob(pi + 50, t, 0.12 * (1 - h), 2), d2 = wob(i + 50, t, 0.03 * h, 2), d = [d1[0] + d2[0], d1[1] + d2[1], d1[2] + d2[2]], pr = Math.floor(i / 2) * 2, f2x = [1.2 + 2 * hsh(pr, 31), (hsh(pr, 32) - 0.5) * 1.4, seat[2]]; void f2x; if (u > 0.001 || i < 14) at.atom(i < 2 ? 'Vo' : 'O', seat[0] + (far[0] + (i & 1 ? 0.19 : -0.19) - seat[0]) * (1 - h) + d[0], seat[1] + (far[1] - seat[1]) * (1 - h) + d[1], seat[2] + (far[2] - seat[2]) * (1 - h) + d[2]); } [2, 7, 9, 14, 15, 16].forEach((j, i) => { const q = slot9(j), w = wob(i + 80, t, 0.12, 2); at.mol('N2', q[0] + w[0], q[1], q[2] + w[2], [0, 0.6 * Math.sin(t * 0.7 + i), 0]); }); }
      else { const rows = 5; for (let r = 0; r < rows; r++) for (let i = 0; i < 8; i++) { const id = r * 8 + i, u = clamp(e * 44 - (r * 8 + (7 - i)) * 1.0, 0, 1), x = -3.0 + i * 0.42, z = -2.4 + r * 1.15 + (i & 1 ? 0.12 : -0.12); if (u < 0.5) { const w = wob(id, t, 0.05, 5); at.atom('C', x + w[0], w[1], z + w[2]); if (i & 1) at.atom('O', x + w[0], w[1] - 0.1, z + 0.32 + w[2]); else { at.atom('H', x + w[0], w[1], z - 0.28 + w[2]); at.atom('H', x + w[0], w[1] - 0.25, z + 0.18 + w[2]); } } } const G0 = ['O2', 'N2', '', 'O2', '', 'N2', '', 'O2', '', 'N2', '', 'O2', '', 'N2', 'O2'], G1 = ['CO2', 'N2', 'H2O', 'CO2', 'CO2', 'N2', 'H2O', 'CO2', 'H2O', 'N2', 'CO2', 'CO2', 'H2O', 'N2', 'O2']; for (let j = 0; j < 15; j++) { const k = clamp(e * 17 - j, 0, 1), ty = k > 0.5 ? G1[j] : G0[j], sz = G0[j] === G1[j] ? 1 : Math.abs(k - 0.5) * 2; if (!ty || sz < 0.05) continue; const ln = j % 3, rw = Math.floor(j / 3), z = ((rw * 1.36 + ln * 0.45 + t * 0.42) % 6.8) - 3.4; at.mol(ty, 0.62 + ln * 1.22 + 0.06 * Math.sin(t + j), 0.2, z, [6.28 * hsh(j, 7), 0.5 * Math.sin(t * 0.8 + j) + 6.28 * hsh(j, 9), 0], sz); } }
      at.end(); };
  }
  function drawOpen(S, g) {
    const p = S.p, G = window.GL3, nar = g.w < 640, c = cur(S), wool = p.fuel === 'wool';
    const sc = G.scene(S, ['open', p.fuel, p.m, p.fluff].join(), K => {
      const A = window.A3_7B, T = K.T; K.lab({ w: 1.7, d: 0.95, top: 'slate', room: 0.24 }); const B = A.beam(K, { at: [BX, 0, 0], arm: BA, h: BH, drop: BD, pan: 0.062 }), L = B.left, R = B.right;
      K.cyl(0.050, 0.004, 'matt', { in: L, at: [0, 0, 0.001], m: { color: '#B9B4A8' } }); const sz = 0.75 + 0.5 * p.fluff, n = 1500, W = wool ? A.wool(K, n, WOOL.map((v, i) => v * Math.cbrt(p.m / 3) * (i === 2 ? sz * 1.1 : 0.86 + 0.18 * p.fluff)), { in: L, at: [0, 0, 0.006 + 0.018 * sz], size: 0.015, wire: 0.010 }) : null, P = wool ? null : A.paperBall(K, 0.030 * Math.cbrt(p.m / 3) * (0.9 + 0.35 * p.fluff), { in: L, at: [0, 0, 0.005] });
      [p.m >= 2 ? 2 : 1, 1, 0.5, 0.2].slice(0, p.m >= 3 ? 2 : 1).forEach((m, i) => A.brassWeight(K, m, { in: R, at: [-0.012 + i * 0.024, -0.006, 0.001] })); if (p.m % 1) A.brassWeight(K, 0.5, { in: R, at: [0, 0.022, 0.001] });
      const wall = A.wall(K, 0.150, { h: 0.150 }), hook = K.group(); K.cyl(0.034, 0.005, 'rubber', { in: wall.body, at: [0, 0, 0.1500], m: { color: '#2B3444' } }); [-1, 1].forEach(q => { K.rod([q * 0.070, 0, 0.152], [q * 0.070, 0, 0.9], 0.0009, 'chrome', { in: hook }); }); const ign = K.group({ in: L, at: [-0.046, -0.040, 0.004] }); K.box([0.026, 0.018, 0.014], 'plastic', { in: ign, at: [0, 0, 0.007], m: { color: '#F6D64A' }, bevel: 0.002 }); K.tube([[0.006, 0, 0.013], [0.012, 0.006, 0.030], [0.028, 0.026, 0.030], [0.046, 0.040, 0.022]], 0.0012, 'copper', { in: ign }); const spk = K.glow('#BFE0FF', 0.05, { in: ign, at: [0.046, 0.036, 0.024], alpha: 0 }), rem = K.group({ at: IGN }); K.box([0.060, 0.044, 0.016], 'plastic', { in: rem, at: [0, 0, 0.008], m: { color: '#2B3444' }, bevel: 0.004 }); K.cyl(0.0125, 0.008, 'gloss', { in: rem, at: [0, 0, 0.015], m: { color: '#C8322C' } }); const twin = K.group({ in: R }); { const e = 0.030; K.box([0.022, 0.022, 0.030], 'steel', { in: twin, at: [0.028, 0.026, 0.016] }); void e; }
      const glow = K.lamp('#FF7A2A', 0, { in: L, at: [0, -0.02, 0.05] }), fl = [0, 1, 2].map(i => A.flame(K, { in: L, h: 0.075, r: 0.014, light: false })), gs = [0, 1].map(() => K.glow('#FF6A20', 0.09, { in: L, alpha: 0 })), sparks = K.swarm(70, 0.0011, 'glow', { in: L, m: { color: '#FFB04A' }, seg: 8, cast: false }), lt = A.lighter(K), bead = timeRail(K, -0.215, 0.095, -0.165), m = K.meter('CHANGE ON THE LEFT PAN', { at: [BX, -0.092, 0], w: 0.120, h: 0.062 });
      const smoke = K.puffs(20, { in: L, at: [0, 0, 0.05], spread: 0.018, rise: 0.20, size: 0.035, alpha: 0.20, life: 3, color: '#C9CCD2' }), sand = K.group({ at: [0.235, 0.075, 0] }); K.lathe([[0, 0], [0.034, 0], [0.044, 0.075], [0.0425, 0.075], [0.033, 0.003], [0, 0.003]], 'gloss', { in: sand, m: { color: '#C8322C', side: T.DoubleSide } }); K.cyl(0.040, 0.004, 'soil', { in: sand, at: [0, 0, 0.062], m: { map: null, color: '#D9BE86' } }); A.card(K, 0.060, 0.022, ['SAND'], { in: sand, at: [0, -0.060, 0] }); A.goggles(K, { at: [-0.29, 0.14, 0], rot: [0, 0, 0.3] }); puzzleDish(K, [0.16, 0.16, 0]);
      const strip = q => (q / WOOL[0] / 0.98 * 0.5 + 0.5);
      return s => {
        const q = cur(s), a = s.beam.a; B.tilt(a); { const pq = panAt(s), k = smooth(0.0, 0.03, s.wz); wall.position.set(pq[0] + (BX - BA - pq[0]) * k, 0, pq[2] + (PZ() - pq[2]) * k); } wall.set(s.wz); hook.position.set(BX - BA, 0, PZ() + s.wz + 0.12 * (1 - smooth(0, 0.012, s.wz))); { const inn = s.p.wall2 === 'before'; ign.visible = rem.visible = inn; spk.material.opacity = inn && s.spark > 0 ? 0.6 + 0.4 * Math.sin(s.ta * 70) : 0; } twin.visible = s.wz < 0.02; m.show(sg(q.shown), 'g', Math.abs(q.shown) < 0.005 ? '#7CF0B0' : q.shown > 0 ? '#FFB27A' : '#8FD0FF', q.done ? 'cool: final' : q.burning ? 'burning' : q.ever ? 'cooling' : 'level at the start');
        const at = x => clamp(Math.round(clamp(strip(x), 0, 1) * 39), 0, 39); let hot = 0;
        if (W) { const flick = Math.floor(s.ta * 12); W.P.forEach((v, i) => { const j = at(v[0]), li = q.lit[j], b = q.x[j], burns = hsh(i, 61) < 0.62; W.tint(i, li > 0.05 && hsh(i, 62) < 0.85 ? (hsh(i + flick, 63) < 0.5 ? '#FFB347' : '#FF6A1E') : b > 0.4 ? (burns ? '#2A3140' : '#565C68') : '#AEB4BC'); }); let lo = -1, hi = -1; for (let j = 0; j < 40; j++) if (q.lit[j] > 0.05) { hot++; if (lo < 0) lo = j; hi = j; } gs.forEach((k, i) => { const j = i ? hi : lo; k.material.opacity = hot ? 0.55 + 0.1 * Math.sin(s.ta * 17 + i) : 0; k.position.set(((j + 0.5) / 40 - 0.5) * 2 * WOOL[0], 0, 0.026); }); let n1 = 0; if (hot) for (let i = 0; i < 70; i++) { const k = s.ta * (1.1 + hsh(i, 64)) + hsh(i, 65), cy = Math.floor(k), u = k - cy, j = hsh(i + cy, 66) < 0.5 ? lo : hi, vx = (hsh(i + cy, 67) - 0.5) * 0.10, vy = (hsh(i + cy, 68) - 0.5) * 0.10; sparks.at(n1++, ((j + 0.5) / 40 - 0.5) * 2 * WOOL[0] + vx * u, vy * u, 0.026 + 0.06 * u * (0.4 + hsh(i + cy, 69)) - 0.09 * u * u, 1 - u); } sparks.done(n1); glow.intensity = hot ? 0.10 + 0.015 * Math.sin(s.ta * 21) : 0; fl.forEach(f => f.set(0, 0)); }
        else { let av = 0; for (let j = 0; j < 40; j++) { av += q.x[j] / 40; if (q.lit[j] > 0.05) hot++; } P.burn(clamp(av * 1.15, 0, 1)); const pw = clamp(hot / 9, 0, 1); fl.forEach((f, i) => { f.set(pw * (0.75 + 0.25 * Math.sin(s.ta * 5 + i * 2)), s.ta + i); f.position.set((i - 1) * 0.013, 0.004 * (i % 2), 0.022 + 0.012 * (1 - av)); }); glow.intensity = 0.16 * pw * (1 + 0.1 * Math.sin(s.ta * 19)); gs.forEach(k => { k.material.opacity = 0.35 * pw; k.position.set(0, 0, 0.05); }); sparks.done(0); }
        smoke.emit = (wool ? 0.25 : 0.9) * (q.burning ? 1 : q.ever && !q.done ? 0.25 : 0) * (s.wz > 0.02 ? 1 : 0.5); smoke.step(s.ta);
        const pn = panAt(s), hold = s.held === 'light' || s.p.fire > 0 && !q.ever, x = s.lxy || [pn[0] + (s.p.fire > 0 ? ((s.p.fire - 1) / 2 - 0.5) * 2 * WOOL[0] : 0.085), -0.040, pn[2] + (hold && s.p.fire > 0 ? 0.020 : 0.075)]; lt.position.set(x[0], x[1] + (s.p.fire > 0 && !q.ever ? 0.030 : 0), x[2]); lt.visible = (!q.ever || s.held === 'light') && s.p.wall2 !== 'before'; lt.fire(hold ? 1 : 0, s.ta); bead.position.x = -0.215 + 0.310 * railU(s);
      };
    }, { focus: [0, 0, 0.14], radius: 0.5, env: 0.30, key: 0.95, rim: 0.4, frame: [[-0.330, -0.175, 0.0], [0.410, 0.06, 0.440]], frameN: [[-0.250, -0.240, 0.0], [0.205, 0.05, 0.520]], view: { theta: -Math.PI / 2 + 0.02, phi: 0.17 } });
    G.draw(g, S, sc, { bg: '#0B0F16' }); if (!sc) return; const L0 = lensAt(g), pn = panAt(S), q = G.at(S, [pn[0], -0.01, pn[2] + 0.02]);
    if (p.lens) window.A3_7B.inset(g, S, G.scene(S, 'burn' + p.fuel, lensBurn, LOPT), Object.assign({ cam: lcam(S, 'b'), from: [q.x, q.y], spot: 7, bg: '#140F14', title: !c.ever ? (wool ? 'iron, and air beside it' : 'paper, and air beside it') : !c.done ? 'at the surface of the ' + (wool ? 'wool' : 'paper') : wool ? 'oxygen has settled into the iron' : 'its atoms left as gases', sub: nar ? '× 60 million · slowed' : ZOOM + ', slowed down' }, L0)); if (p.lens && !nar) window.A3_7B.atomKey(g, L0, wool ? [['Fe', 'iron'], ['O', 'oxygen'], ['Vo', 'two to follow'], ['N', 'nitrogen']] : [['C', 'carbon'], ['H', 'hydrogen'], ['O', 'oxygen'], ['N', 'nitrogen']]);
    const live = S.at >= S.hist.length - 1.001; if (live && !c.ever && p.wall2 === 'before') G.handle(g, S, [IGN[0], IGN[1], 0.024], 'spark', { r: nar ? 13 : 15 }); else if (live && !c.ever) { const e = S.lxy || [pn[0] + 0.085, -0.040, pn[2] + 0.075]; G.handle(g, S, [e[0] + 0.045, e[1] - 0.006, e[2] + 0.027], 'light', { r: nar ? 11 : 13 }); } { const w9 = wallAt(S); G.handle(g, S, [w9[0], 0, w9[2] + 0.172], 'wall2', { r: nar ? 10 : 12 }); } if (S.hist.length > 6) G.handle(g, S, [-0.215 + 0.310 * railU(S), -0.161, 0.027], 'time', { r: nar ? 10 : 12 });
    G.labels(g, S, [live && !c.ever && p.wall2 === 'before' && { at: [IGN[0], IGN[1], 0.024], text: nar ? 'make a spark' : 'make a spark inside the wall', side: nar ? 'r' : 't', r: 13 }, !nar && live && !c.ever && p.wall2 !== 'before' && { at: [pn[0] + 0.13, -0.046, pn[2] + 0.102], text: 'touch the flame to it', side: 'r', r: 10 }, { at: [pn[0] - 0.045, -0.01, pn[2] + 0.02], text: wool ? 'steel wool' : 'paper', sub: nar ? null : f1(c.solid) + ' g of solid', side: 'l' }], { avoid: p.lens ? [lensBox(L0)] : [] }); if (!nar) window.A3_7B.tag(g, S, [BX + BA, -0.03, panAt({ beam: { a: -S.beam.a } })[2]], S.wz < 0.02 ? [f1(p.m) + ' g of brass', '+ a block for the wall'] : f1(p.m) + ' g of brass', 8);
    const s = c.shown, walled = S.wz < 0.01;
    kit().header(g, !live ? 'Winding the fire back' : !c.ever ? 'The beam is level: ' + f1(p.m) + ' g of ' + (wool ? 'steel wool' : 'paper') + ' against brass' : c.burning ? (walled ? 'It is burning inside the wall, and the pan has ' + (Math.abs(s) < 0.03 ? 'not moved' : 'stopped changing') : wool ? (s < 0.02 ? 'The steel wool has caught: ' + sg(s) + ' g' : 'The steel wool is burning and its pan is sinking: ' + sg(s) + ' g') : 'The paper is burning and its pan is rising: ' + sg(s) + ' g') : !c.done ? 'The fire is out. Wait until it is cool, then read: ' + sg(s) + ' g' : walled && !S.midway ? 'Burned and cool inside the wall: the change is ' + sg(s) + ' g' : walled ? 'The pan reads ' + sg(s) + ' g: only what ' + (wool ? 'it caught' : 'left it') + ' before the wall came down' : wool ? 'It burned, and it is ' + f2(s) + ' g heavier than before' : 'It burned, and only ' + f1(c.solid) + ' g of solid is left on the pan',
      walled ? (c.ever ? 'the wall is down: oxygen inside fell from 21 % to ' + f1(c.o2 * 100) + ' %' + (c.out === 'air' ? ' · the fire went out: too little oxygen was left' : '') : 'the wall is down: nothing can cross it') : (c.lift > 0.015 ? 'rising hot air lifts the pan by ' + f2(c.lift) + ' g until it cools' : 'open to the air of the room') + (c.done ? wool ? ' · only part of the wool burned' : ' · its smoke and gases drifted away' : '') + ' · 3 times real speed');
  }

  /* ============================================================
     3 · COUNT ATOMS — whole molecules in, moulds that close only on their own atoms
     ============================================================ */
  const AK = 0.055, FELT = 0.013, TW = 0.300, TD = 0.176, SUP = [[-0.100, 0.150], [0.030, 0.150]], OUTX = 0.205;
  const SHAPE = () => { const m = window.A3_7B.MOL, s = (k, d) => m[k].map(a => [a[0], a[1] + (d ? d[0] : 0), a[2] + (d ? d[1] : 0), a[3]]); return { H2: m.H2, O2: m.O2, CH4: m.CH4, H2O: m.H2O, CO2: m.CO2, Fe: [['Fe', 0, 0, 0]], NaHCO3: s('HCO3').concat([['Na', -0.62, 0.32, 0]]), HC2H3O2: m.HAc, NaC2H3O2: s('Ac').concat([['Na', 0.78, 0, 0]]), Fe2O3: [['Fe', -0.36, 0, 0], ['Fe', 0.36, 0, 0], ['O', 0, 0.36, 0], ['O', -0.62, -0.36, 0], ['O', 0.62, -0.36, 0]] }; };
  const ELN = { H: 'hydrogen', O: 'oxygen', C: 'carbon', Na: 'sodium', Fe: 'iron' }, few = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], cnt = (n, w) => (few[n] || n) + ' ' + w + (n === 1 ? '' : 's');
  const slotXY = i => { const c = i % 10, r = Math.floor(i / 10); return [(c - 4.5) * 0.0285 + (hsh(i, 71) - 0.5) * 0.006, (r - 2) * 0.0320 + (hsh(i, 72) - 0.5) * 0.006]; };
  /* the slots are taken from the middle outwards, so a few atoms lie together */
  const ORDER = Array.from({ length: 50 }, (_, i) => i).sort((a, b) => Math.hypot(...slotXY(a)) - Math.hypot(...slotXY(b)));
  /* stuck: atoms are left over and no scoop can close with them, in whatever order the student worked */
  const stuckOf = S => { const k = S.k, n = {}; k.atoms.forEach(a => { if (a.in === null) n[a.el] = (n[a.el] || 0) + 1; }); return S.locked3 && Object.keys(n).length > 0 && !M.atoms.REACT[k.rx].outs.some(q => { const sh = SHAPE_N(q.f); return Object.keys(sh).every(e => (n[e] || 0) >= sh[e]); }); };
  /* the way out: take a molecule apart, bring more, or start again */
  const wayOut = S => { const k = S.k, m = M.atoms.bring_more(k.rx, k.n); return M.atoms.answer(k.rx, k.n).even ? 'apart' : m && k.n.every((v, i) => v + m[i] <= maxIn(k.rx)) ? 'bring' : 'again'; };
  function stepAtoms(S, dt) {
    const p = S.p, k = S.k, sh = S._shape || (S._shape = window.A3_7B ? SHAPE() : null); S.slot = S.slot || {}; S.born = S.born || {}; if (S.slotFor !== k) { S.slotFor = k; S.slot = {}; S.born = {}; S.pos = {}; }
    const used = new Set(Object.entries(S.slot).filter(([id]) => k.atoms.some(a => a.id === +id && a.in === null)).map(q => q[1])), mols = [...new Set(k.atoms.map(a => a.from))];
    k.atoms.forEach(a => { if (S.born[a.id] == null) S.born[a.id] = S.ta + (S.ta < 0.2 ? 0.3 + mols.indexOf(a.from) * 0.45 : 0.05); if (a.in === null && S.slot[a.id] == null) { const f = ORDER.find(i => !used.has(i)); S.slot[a.id] = f == null ? 0 : f; used.add(S.slot[a.id]); } if (a.in !== null) delete S.slot[a.id]; });
    if (stuckOf(S)) { S.wasStuck = true; S.stuckT += dt; } else S.stuckT = 0;
    if (S.msg && (S.msg.t -= dt) < 0) S.msg = null; if (!sh) return;
    k.atoms.forEach(a => { const from = a.from.split('#')[0], i = M.atoms.REACT[k.rx].ins.findIndex(q => q.f === from), twin = k.atoms.filter(b => b.from === a.from && b.el === a.el && b.id < a.id).length; let T;
      if (S.ta < S.born[a.id]) { const q = sh[from].filter(z => z[0] === a.el)[twin] || [0, 0, 0, 0]; T = [SUP[i][0] + q[1] * AK * 0.8, SUP[i][1] + q[2] * AK * 0.8, 0.060 + q[3] * AK * 0.8]; S.pos[a.id] = T; return; }
      if (a.in === null) { const q = slotXY(S.slot[a.id] || 0); T = [q[0], q[1], FELT + window.A3_7B.EL[a.el].r * AK]; } else { const n = k.made.findIndex(m => m.mol === a.in), m = k.made[n], same = m.ids.map(id => k.atoms.find(b => b.id === id)).filter(b => b.el === a.el).findIndex(b => b.id === a.id), q = sh[m.f].filter(z => z[0] === a.el)[same] || [0, 0, 0, 0], o = outXY(k, n); T = [o[0] + q[1] * AK * 0.80, o[1] + q[2] * AK * 0.80, 0.030 + (q[3] + 0.3) * AK * 0.80]; }
      const P = S.pos[a.id] || T, u = Math.min(1, dt * 5.5); S.pos[a.id] = P.map((v, j) => v + (T[j] - v) * u); if (Math.hypot(T[0] - P[0], T[1] - P[1]) > 0.02) S.pos[a.id][2] = Math.max(S.pos[a.id][2], FELT + 0.02 + 0.05 * Math.min(1, Math.hypot(T[0] - P[0], T[1] - P[1]) / 0.1)); });
    if (M.atoms.bare(k)) { S.bareT = (S.bareT || 0) + dt; if (S.bareT > 0.6) earn(S, 'atoms'); } else S.bareT = 0;
  }
  /* finished molecules on the shelf: a wide one has a row to itself, small ones stand two to a row; the rows close up when there are many */
  const outXY = (k, n) => { let r = 0, c = 0, R = [0, 0]; k.made.forEach((m, i) => { const wide = m.f === 'NaC2H3O2' || m.f === 'Fe2O3'; if (wide && c) { r++; c = 0; } if (i === n) R = [r, wide ? 0.5 : c]; if (wide || c) { r++; c = 0; } else c = 1; }); const rows = r + (c ? 1 : 0), dy = Math.min(0.066, 0.185 / Math.max(1, rows - 1)); return [OUTX + R[1] * 0.066, 0.056 - R[0] * dy]; };
  function scoopAt(S, j, x, y) {
    if (!S.locked3) { S.msg = { t: 5, ok: false, text: 'First set the OUT pegs: how many of each atom will come out?' }; return null; }
    const k = S.k, f = M.atoms.REACT[k.rx].outs[j], sh = SHAPE_N(f.f), ids = []; Object.keys(sh).forEach(e => { k.atoms.filter(a => a.in === null && a.el === e && S.born[a.id] < S.ta - 0.2).sort((a, b) => { const A = S.pos[a.id] || [0, 0], B = S.pos[b.id] || [0, 0]; return Math.hypot(A[0] - x, A[1] - y) - Math.hypot(B[0] - x, B[1] - y); }).slice(0, sh[e]).forEach(a => ids.push(a.id)); });
    const r = M.atoms.scoop(k, j, ids); S.msg = r.closed ? { t: 2.2, ok: true, text: 'one ' + f.name + (f.f === 'Fe2O3' ? '' : ' molecule') } : { t: 5, ok: false, text: 'The ' + f.name + ' scoop will not close: it still needs ' + Object.entries(r.gaps).map(([e, n]) => cnt(n, ELN[e] + ' atom')).join(' and ') }; return r;
  }
  const piece = (f, n) => (few[n] || n) + ' ' + (f === 'Fe' ? 'iron atom' + (n === 1 ? '' : 's') : (f === 'NaHCO3' ? 'unit' : 'molecule') + (n === 1 ? '' : 's') + ' of ' + NAMEP[f]);
  const SHAPE_N = f => { const o = {}; f.replace(/([A-Z][a-z]?)(\d*)/g, (_, e, n) => { o[e] = (o[e] || 0) + (n ? +n : 1); }); return o; };
  const NAMEP = { H2: 'hydrogen', O2: 'oxygen', CH4: 'natural gas', NaHCO3: 'baking soda', HC2H3O2: 'acid from vinegar', Fe: 'iron', H2O: 'water', CO2: 'carbon dioxide', NaC2H3O2: 'sodium acetate', Fe2O3: 'rust' };
  function drawAtoms(S, g) {
    const p = S.p, G = window.GL3, nar = g.w < 640, k = S.k, R = M.atoms.REACT[p.rx];
    const sc = G.scene(S, 'tray' + p.rx + nar, K => {
      const A = window.A3_7B, T = K.T, sh = SHAPE(); K.lab({ w: 1.5, d: 0.9, top: 'laminate' }); K.box([TW + 0.024, TD + 0.024, 0.010], 'wood', { at: [0, 0, 0.005], bevel: 0.002, m: { color: '#A9743F' } }); K.box([TW, TD, 0.003], 'matt', { at: [0, 0, 0.0115], bevel: 0, m: { color: '#2F6B57', roughness: 1 } }); [[TW + 0.024, 0.010, 0, -TD / 2 - 0.007], [TW + 0.024, 0.010, 0, TD / 2 + 0.007], [0.010, TD + 0.024, -TW / 2 - 0.007, 0], [0.010, TD + 0.024, TW / 2 + 0.007, 0]].forEach(q => K.box([q[0], q[1], 0.018], 'wood', { at: [q[2], q[3], 0.015], bevel: 0.002, m: { color: '#C79A63' } }));
      // the shelf of whole molecules, and the shelf where finished ones stand
      K.box([0.27, 0.060, 0.030], 'wood', { at: [-0.035, 0.152, 0.015], bevel: 0.003, m: { color: '#B07A45' } }); K.box([0.142, 0.250, 0.016], 'wood', { at: [OUTX + 0.033, -0.020, 0.008], bevel: 0.003, m: { color: '#B07A45' } }); R.ins.forEach((q, i) => A.card(K, nar ? 0.122 : 0.100, nar ? 0.036 : 0.025, [nar && q.f === 'HC2H3O2' ? 'vinegar acid' : NAMEP[q.f]], { even: 1, at: [SUP[i][0], nar ? 0.108 : 0.112, nar ? 0.006 : 0.020] }));
      const cap = { H: 90, O: 90, C: 40, Na: 24, Fe: 24 }, at = A.atoms(K, cap, { k: AK, seg: 26 }), pegs = A.atoms(K, { H: 90, O: 90, C: 40, Na: 24, Fe: 24 }, { k: AK * 0.42, seg: 14 }), rings = {};
      const scale = AK, put = (f, x, y, z, s) => sh[f].forEach(a => at.atom(a[0], x + a[1] * scale * s, y + a[2] * scale * s, z + (a[3] + 0.28) * scale * s, s));
      // the moulds: a brass plate with a cup for each atom it needs
      const mould = R.outs.map((q, j) => { const g1 = K.group(), w = 0.030 + 0.016 * Math.max(...sh[q.f].map(a => Math.hypot(a[1], a[2]) / 0.45)); K.mesh(new T.TorusGeometry(w, 0.0024, 10, 60), 'brass', { in: g1 }); sh[q.f].forEach(a => K.mesh(new T.TorusGeometry(A.EL[a[0]].r * AK * 0.85, 0.0011, 8, 28), 'plastic', { in: g1, at: [a[1] * AK * 0.8, a[2] * AK * 0.8, 0.001], m: { color: A.EL[a[0]].c } })); K.rod([w, 0, 0], [w + 0.034, -0.014, 0.012], 0.0034, 'wood', { in: g1 }); g1.userData.w = w; return g1; });
      R.outs.forEach((q, j) => A.card(K, nar ? 0.100 : 0.090, nar ? 0.036 : 0.025, nar && NAMEP[q.f].length > 9 ? NAMEP[q.f].split(' ') : [NAMEP[q.f]], { even: 1, at: [mouldX(R, j), -0.160 - mould[j].userData.w, 0] }));
      const EL = Object.keys(R.ins.reduce((o, q) => Object.assign(o, SHAPE_N(q.f)), {})), bw = 0.036 + EL.length * 0.036, ps = nar ? 1.05 : 1.38, pb = K.group({ at: nar ? [0.210, 0.150, 0.004] : [0.316 + bw * 0.69, -0.125, 0.004] }); pb.rotation.x = nar ? -0.80 : -1.02; pb.scale.setScalar(ps); K.box([bw, 0.008, 0.200], 'wood', { in: pb, at: [0, 0, 0.104], bevel: 0.003, m: { color: '#8A5B32' } }); K.box([bw, 0.03, 0.006], 'wood', { in: pb, at: [0, 0.01, 0.003] }); const lb = K.screen(bw * 0.98, 0.196, { in: pb, at: [0, -0.0045, 0.104], rot: [Math.PI / 2, 0, 0], px: 640, lit: false, clear: true }); lb.paint('l', (x, W, H) => { x.fillStyle = '#FFF6E2'; x.fillRect(0, H * 0.488, W, H * 0.024); x.font = '800 ' + 66 + 'px ' + SANS; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText('IN', 16, 46); x.fillText('OUT', 16, H - 42); x.textAlign = 'center'; x.font = '700 ' + Math.min(58, W / EL.length * 0.20) + 'px ' + SANS; EL.forEach((e, i) => x.fillText(ELN[e], W * (0.5 + (i - (EL.length - 1) / 2) * 0.036 / bw), H * 0.955 - 74, W * 0.036 / bw * 0.96)); });
      A.goggles(K, { at: [-0.245, 0.125, 0], rot: [0, 0, 0.3] }); puzzleDish(K, [-0.225, 0.0, 0]); pb.updateMatrixWorld(true); const V = new T.Vector3(); S._peg = { EL, at: (i, z) => { const v = pb.localToWorld(new T.Vector3((i - (EL.length - 1) / 2) * 0.036, -0.010, z)); return [v.x, v.y, v.z]; } };
      { const rg = new T.TorusGeometry(0.0046, 0.0009, 8, 26); rg.rotateX(Math.PI / 2); EL.forEach(e => { rings[e] = K.swarm(15, rg, 'gloss', { in: pb, m: { color: '#FFF6E2', emissive: '#FFF6E2', emissiveIntensity: 0.35 }, cast: false }); }); }
      return s => {
        EL.forEach((e, i) => { const n = s.locked3 && Object.keys(s.plan).length ? s.plan[e] || 0 : 0, x = (i - (EL.length - 1) / 2) * 0.036; for (let u = 0; u < n; u++) rings[e].at(u, x + ((u % 3) - 1) * 0.0098, -0.0065, 0.104 - (0.0095 + Math.floor(u / 3) * 0.0098), 1); rings[e].done(n); });
        const q = s.k; at.begin(); R.ins.forEach((m, i) => { if (q.n[i] < maxIn(s.p.rx)) { const c = s.carry && s.carry.i === i ? [s.carry.x, s.carry.y, 0.075] : [SUP[i][0], SUP[i][1], 0.032]; put(m.f, c[0], c[1], c[2], 0.8); } }); q.atoms.forEach(a => { const P = s.pos[a.id]; if (P) at.atom(a.el, P[0], P[1], P[2], 1); }); at.end();
        mould.forEach((m, j) => { const c = s.scoop && s.scoop.j === j ? [s.scoop.x, s.scoop.y, 0.045] : [mouldX(R, j), -0.150, 0.008]; m.position.set(c[0], c[1], c[2]); });
        const P = M.atoms.pegs(q); if (!s.locked3) EL.forEach(e => { P[e] = { in: (P[e] || { in: 0 }).in, out: s.plan[e] || 0 }; }); pegs.begin(); EL.forEach((e, i) => { const c = P[e] || { in: 0, out: 0 }, x = (i - (EL.length - 1) / 2) * 0.036; [[c.in, 1], [c.out, -1]].forEach(([n, d]) => { for (let u = 0; u < n; u++) { V.set(x + ((u % 3) - 1) * 0.0098, -0.0085, 0.104 + d * (0.0095 + Math.floor(u / 3) * 0.0098)); pb.localToWorld(V); pegs.atom(e, V.x, V.y, V.z, ps); } }); }); pegs.end();
      };
    }, { focus: [0.05, 0, 0.03], radius: 0.45, frame: [[-0.195, -0.205, 0.0], [p.rx === 'methane' ? 0.52 : p.rx === 'soda' ? 0.565 : 0.470, 0.175, 0.05]], frameN: [[-0.170, -0.262, 0.0], [0.300, 0.330, 0.12]], view: { theta: -Math.PI / 2, phi: 1.06 } });
    G.draw(g, S, sc, { bg: BG }); if (!sc) return; const c = g.ctx;
    if (p.nums) { c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; k.atoms.forEach(a => { const P = S.pos[a.id]; if (!P) return; const q = G.at(S, [P[0], P[1] - 0.002, P[2] + window.A3_7B.EL[a.el].r * AK]), px = Math.max(8, Math.min(13, q.s * 0.0105)); c.font = '700 ' + px + 'px ' + SANS; c.fillStyle = a.el === 'H' || a.el === 'Fe' ? '#1D2530' : '#FFFFFF'; c.fillText(String(a.id), q.x, q.y); }); c.restore(); }
    R.ins.forEach((m, i) => { if (k.n[i] < maxIn(p.rx)) G.handle(g, S, S.carry && S.carry.i === i ? [S.carry.x, S.carry.y, 0.085] : [SUP[i][0], SUP[i][1], 0.050], 'mol' + i, { r: nar ? 13 : 17 }); }); if (S.locked3 || !nar) R.outs.forEach((m, j) => G.handle(g, S, S.scoop && S.scoop.j === j ? [S.scoop.x, S.scoop.y, 0.045] : [mouldX(R, j), -0.150, 0.010], 'mould' + j, { r: nar ? 13 : 17 }));
    if (nar && S.locked3 && S._peg) { c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 10px ' + SANS; const E9 = S._peg.EL, two9 = E9.length < 3, m9 = G.at(S, S._peg.at((E9.length - 1) / 2, 0.038)); E9.forEach((e, i) => { const q = two9 ? { x: m9.x + (i - 0.5) * 49 } : G.at(S, S._peg.at(i, 0.038)), t9 = two9 ? ELN[e] : e, y = m9.y, w = c.measureText(t9).width + 6; c.fillStyle = 'rgba(9,13,23,.80)'; c.beginPath(); c.roundRect(q.x - w / 2, y - 6.5, w, 13, 3); c.fill(); c.fillStyle = '#FFF6E2'; c.fillText(t9, q.x, y + 0.5); }); c.restore(); }
    const free = k.atoms.filter(a => a.in === null).length, bare = M.atoms.bare(k), mi = k.n[0] + k.n[1], more = M.atoms.bring_more(k.rx, k.n), stuck = !bare && S.ta > 2 && stuckOf(S);
    if (stuck && wayOut(S) === 'apart') k.made.forEach((m, n) => { const o = outXY(k, n); G.handle(g, S, [o[0], o[1], 0.045], 'apart' + n, { r: nar ? 10 : 13 }); });
    if (!S.locked3 && k.atoms.length && S._peg) { const A = window.A3_7B, on = (key, d) => { if (key === 'lock') { S.locked3 = true; S.msg = null; } else S.plan[key] = clamp((S.plan[key] || 0) + d, 0, 15); }, E = S._peg.EL, P0 = G.at(S, S._peg.at(0, 0.05)), P1 = G.at(S, S._peg.at(1, 0.05)), gap = E.length > 1 ? Math.abs(P1.x - P0.x) : 60, bw = clamp(gap * 0.46, 15, 26); if (nar) { const c1 = g.ctx, rows = Math.ceil(E.length / 2), y0 = g.h - 12 - 32 * (rows + 1); c1.save(); c1.fillStyle = 'rgba(9,13,23,.94)'; c1.beginPath(); c1.roundRect(6, y0 - 4, g.w - 12, 32 * (rows + 1) + 8, 8); c1.fill(); c1.textBaseline = 'middle'; E.forEach((e, i) => { const w = (g.w - 24) / 2, x = 14 + (i % 2) * w, y = y0 + 14 + 32 * Math.floor(i / 2); c1.textAlign = 'left'; c1.fillStyle = '#DDE6F8'; c1.font = '600 12px ' + SANS; c1.fillText(ELN[e], x, y); c1.textAlign = 'center'; c1.fillStyle = '#FFFFFF'; c1.font = '700 14px "IBM Plex Mono",monospace'; c1.fillText(String(S.plan[e] || 0), x + w - 54, y); A.chip(g, S, x + w - 84, y, 30, 27, '−', e, -1, on); A.chip(g, S, x + w - 24, y, 30, 27, '+', e, 1, on); }); c1.restore(); A.chip(g, S, g.w / 2, y0 + 14 + 32 * rows, 130, 27, 'Lock it in', 'lock', 0, on, true); } else E.forEach((e, i) => { const q = G.at(S, S._peg.at(i, 0.050)); A.chip(g, S, q.x - bw * 0.54, q.y, bw, Math.max(20, bw), '−', e, -1, on); A.chip(g, S, q.x + bw * 0.54, q.y, bw, Math.max(20, bw), '+', e, 1, on); }); const m = G.at(S, S._peg.at((E.length - 1) / 2, -0.004)); if (!nar) A.chip(g, S, m.x, m.y + (nar ? 14 : 20), 104, 28, 'Lock it in', 'lock', 0, on, true); }
    G.labels(g, S, [!nar && k.n[1] < maxIn(p.rx) && { at: [SUP[1][0] + 0.02, SUP[1][1], 0.045], text: 'carry one to the tray', side: 'r', r: 16 }, !nar && S.locked3 && { at: [mouldX(R, R.outs.length - 1) + 0.055, -0.158, 0.02], text: 'sweep a scoop over the atoms', side: 'r', r: 8 }], {});
    kit().header(g, S.msg && !S.msg.ok ? S.msg.text : bare ? 'The tray is bare: ' + cnt(mi, 'molecule') + ' in, ' + (few[k.made.length] || k.made.length) + ' out' : !S.locked3 && k.atoms.length ? 'Before the first scoop: how many of each atom will come out?' : stuck ? Cap(cnt(free, 'atom')) + ' left over' + (wayOut(S) === 'apart' ? '. ' : ', with nowhere to go. ') + ({ apart: 'Tap a finished molecule to take it apart', bring: 'What can you do?' + (S.stuckT > 10 ? ' Hint: look at the shelf' : ''), again: 'Start again with a different mix' })[wayOut(S)] : S.msg ? 'Click: ' + S.msg.text : !k.atoms.length ? 'The tray is empty: bring some molecules' : cnt(free, 'atom')[0].toUpperCase() + cnt(free, 'atom').slice(1) + ' on the tray: put every one of them to work',
      (bare ? planSay(S) + (S._peg && S._peg.EL.length > 2 ? '' : ' · IN and OUT pegs are level') : (nar && S.locked3 && S._peg && S._peg.EL.length > 2 ? S._peg.EL.map(e => e + ' ' + ELN[e]).join(', ') + ' · ' : '') + 'a counting model: real molecules do not all come apart first · ') + (bare ? '' : S.locked3 ? 'IN ' + k.atoms.length + ' atoms, OUT ' + (k.atoms.length - free) : 'your guess stands on the OUT pegs') + (stuck && more ? '' : ''));
  }
  const planSay = S => { const P = M.atoms.pegs(S.k), E = Object.keys(P), any = Object.keys(S.plan).length; return !any || S.later ? 'Every atom is still here' : E.every(e => (S.plan[e] || 0) === P[e].out) ? 'You called every atom' : E.length > 2 && typeof window !== 'undefined' && window.innerWidth < 640 ? 'You said ' + E.map(e => e + ' ' + (S.plan[e] || 0)).join(', ') + '. Out: ' + E.map(e => e + ' ' + P[e].out).join(', ') : 'You said ' + E.map(e => (S.plan[e] || 0) + ' ' + ELN[e]).join(', ') + '. Out came ' + E.map(e => P[e].out + ' ' + ELN[e]).join(', '); };
  /* the tray has 50 places: baking soda and the acid bring 14 atoms with each pair, so at most three of each */
  const maxIn = rx => rx === 'soda' ? 3 : 6;
  const mouldX = (R, j) => (j - (R.outs.length - 1) / 2) * 0.105;

  /* ============================================================
     4 · BREAK THE LAW — a what-if machine, and a zoom from one pair of molecules to the whole bottle
     ============================================================ */
  const LEV = [0, 100000, 10000, 1000, 100], levOf = n => Math.max(0, LEV.indexOf(n)), SX = -0.150, LB = [0.085, -0.085, 0], big = (n, sig) => { if (n < 1) return '0'; const e = Math.floor(Math.log10(n) + 1e-9), d = String(Math.round(n / Math.pow(10, e - (sig - 1)))).slice(0, sig + (n >= 0 ? 1 : 0)), s = e < sig ? String(Math.round(n)) : (d + '0'.repeat(60)).slice(0, e + 1); return s.replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  const mgT = v => { const m = Math.abs(v * 1000); return m >= 10 ? f0(m) : m >= 0.95 ? m.toFixed(1) : m.toFixed(2); };
  const oneInW = n => !n ? 'no atoms' : '1 atom in ' + n.toLocaleString('en-US'), BALN = { kitchen: '1 g', school: '0.01 g', research: '0.0001 g' }, DG = { kitchen: 0, school: 2, research: 4 };
  function lensCount(K) {
    const A = window.A3_7B, at = A.atoms(K, { H: 900, O: 700, C: 420, Na: 140 }), T = K.T, rg = new T.TorusGeometry(1, 0.20, 10, 40); rg.rotateX(Math.PI / 2); const gone = K.swarm(24, rg, 'gloss', { m: { color: '#FFD36B', emissive: '#FFC02A', emissiveIntensity: 0.9 }, cast: false }), ND = 2600, dots = K.swarm(ND, 1, 'gloss', { seg: 8, cast: false, m: { color: '#FFFFFF', roughness: 0.4 } }), CD = ['#F2F4F8', '#E2564E', '#4A505C', '#F2F4F8', '#E2564E', '#4A505C', '#F2F4F8'], liq = K.box([14, 0.1, 14], 'matt', { at: [0, 1.6, 0], bevel: 0, cast: false, m: { color: '#D9C68C', transparent: true, opacity: 0 } }), bub = K.swarm(60, 1, 'gloss', { seg: 18, cast: false, m: { color: '#FFFDF2', transparent: true, opacity: 0.55, roughness: 0.15 } }); for (let i = 0; i < ND; i++) dots.tint(i, CD[i % 7]);
    return s => { const z = s.zz, w = s.w, n = Math.max(1, Math.min(100, Math.round(Math.pow(10, Math.min(2, z))))), over = Math.max(0, z - 2), k = n === 1 ? 1.5 : 1.5 * Math.pow(n, -0.385), kk = k * Math.pow(0.94, over), t = s.ta, x = w.x, e = clamp(x * 1.6, 0, 1), side = Math.ceil(Math.sqrt(n * 1.0)), sp9 = n > 30 ? 6.2 : 5.4, van = w.p.rule === 'vanish' && w.p.oneIn > 0; at.begin(); let idx = 0, ng = 0, seen = Math.min(24, van ? Math.round(n * 14 / w.p.oneIn) : 0); if (van && over > 0) seen = 8; void T;
      for (let i = 0; i < n; i++) { const c = n === 1 ? [0, 0] : [((i % side) - (side - 1) / 2) * sp9 / side + (hsh(i, 1) - 0.5) * 1.5 / side, (Math.floor(i / side) - (Math.ceil(n / side) - 1) / 2) * sp9 / side + (hsh(i, 2) - 0.5) * 1.5 / side], u = clamp(e * 1.3 - 0.3 * hsh(i, 3), 0, 1), d = wob(i, t, 0.10 * k, 2), sep = 0.55 * (1 - smooth(0, 0.7, u)), y = (hsh(i, 4) - 0.5) * (n > 9 ? 1.6 : 0), X = c[0] + d[0], Z = c[1] + d[2];
        if (over > 0) { void y; }
        else if (u < 0.75) { at.mol('HCO3', X - (0.55 + sep) * k, y, Z, [1.57, 0, 0.2], k); at.atom('Na', X - (1.25 + sep) * k, y, Z + 0.5 * k, k); at.mol('HAc', X + (0.65 + sep) * k, y, Z + 0.2 * k, [0, 0.3 * hsh(i, 7), 0], k); }
        else { at.mol('CO2', X - 0.65 * k, y, Z + 0.85 * k, spin(i, t, 0.6), k); at.mol('H2O', X - 0.55 * k, y, Z - 0.45 * k, spin(i + 5, t, 0.6), k); at.atom('Na', X - 1.35 * k, y, Z + 0.1 * k, k); at.mol('Ac', X + 0.70 * k, y, Z, [0, 0.3 * hsh(i, 7), 0], k); }
        if (over <= 0 && seen > 0 && hsh(i, 9) < seen / n + 0.02 && ng < seen && x > 0.35) { gone.at(ng++, X + 0.3 * k, y - 0.4, Z + 0.2 * k, (0.42 + 0.05 * Math.sin(t * 6)) * Math.max(k, 0.32)); } idx++; }
      void idx; while (x > 0.35 && ng < seen) { const a9 = ng * 2.4 + 0.6, r9 = 2.15 * Math.sqrt((ng + 0.6) / seen); gone.at(ng++, r9 * Math.cos(a9), -1.0, r9 * Math.sin(a9), (over > 0 ? 0.27 : 0.20) * (1 + 0.16 * Math.sin(t * 5 + ng))); } if (over > 20) ng = 0; gone.done(ng); at.end(); void kk; const N = over > 0 ? Math.min(ND, Math.round(700 * Math.pow(1.45, over))) : 0, fade = smooth(4, 20, over), r0 = Math.max(0.016, 0.135 * Math.pow(0.90, Math.min(over, 9)) * (1 - 0.65 * fade)); for (let i = 0; i < N; i++) dots.at(i, (hsh(i, 5) - 0.5) * 7.2 + 0.05 * Math.sin(t * 2 + i), (hsh(i, 8) - 0.5) * 1.6, (hsh(i, 6) - 0.5) * 7.2 + 0.05 * Math.cos(t * 1.7 + i * 1.3), r0 * (0.7 + 0.6 * hsh(i, 10))); dots.done(over > 20.5 ? 0 : N); liq.material.opacity = fade; liq.visible = fade > 0.01; const nb = Math.round(60 * smooth(14, 21, over)); for (let i = 0; i < nb; i++) { const u = (t * (0.10 + 0.10 * hsh(i, 13)) + hsh(i, 14)) % 1; bub.at(i, (hsh(i, 15) - 0.5) * 6.6 + 0.08 * Math.sin(t * 3 + i), -0.3, -3.5 + 7 * u, (0.05 + 0.13 * hsh(i, 16)) * (0.6 + 0.6 * u)); } bub.done(nb); };
  }
  const POWW = z => { const r = Math.round(z); return r >= 23 ? 'the whole bottle, water and all' : r === 0 ? 'one pair of molecules' : big(Math.pow(10, r), 1).split(',').length > 4 ? 'a 1 with ' + r + ' zeros: that many pairs' : big(Math.pow(10, r), 1) + ' pairs of molecules'; };
  function drawWhy(S, g) {
    const p = S.p, G = window.GL3, nar = g.w < 640, w = S.w, W = M.why.world(w.p), dg = DG[p.bal];
    const sc = G.scene(S, 'why', K => {
      const A = window.A3_7B; K.lab({ w: 1.7, d: 0.95 }); A.mat(K, 0.74, 0.42, { at: [0, 0.01, -0.0055], colour: '#5E6B78' }); const B = A.scale(K, { pan: 0.20, at: [SX, 0, 0] }), b = A.pet(K, { at: [SX, 0, PT] }); b.cap(0); b.v.fill(0.0355, '#F0E6C4', 0.42); const fz = A.fizz(K, 150, { at: [SX, 0, PT], r: 0.028, size: 0.0013, speed: 0.05, z0: 0.006 }), fm = A.foam(K, 460, { at: [SX, 0, PT], size: 0.0022 }), gas = K.puffs(16, { at: [SX, 0, PT + 0.05], spread: 0.018, rise: 0.11, size: 0.028, alpha: 0.26, life: 4, color: VIO });
      // the what-if machine: an oak box with a brass lever and a plate that says what it is
      const L = K.group({ at: LB }); K.box([0.170, 0.095, 0.050], 'wood', { in: L, at: [0, 0, 0.025], bevel: 0.004, m: { color: '#A9743F' } }); K.box([0.150, 0.010, 0.003], 'brass', { in: L, at: [0, 0.012, 0.0515] }); const pv = K.group({ in: L, at: [0, 0.012, 0.050] }); K.rod([0, 0, 0], [0, -0.004, 0.058], 0.0030, 'chrome', { in: pv }); K.sphere(0.0085, 'gloss', { in: pv, at: [0, -0.004, 0.062], m: { color: '#C8322C' } });
      const pl = K.screen(0.156, 0.040, { in: L, at: [0, -0.0482, 0.0265], rot: [Math.PI / 2, 0, 0], px: 1000, lit: false }), plate = rule => pl.paint('p' + rule, (x, X, H) => { x.fillStyle = '#F6D64A'; x.fillRect(0, 0, X, H); x.fillStyle = '#1D2530'; for (let i = -1; i < 26; i++) { x.save(); x.beginPath(); x.rect(0, 0, X, H * 0.13); x.rect(0, H * 0.87, X, H * 0.13); x.clip(); x.beginPath(); x.moveTo(i * 44, 0); x.lineTo(i * 44 + 22, 0); x.lineTo(i * 44 + 22 - 50, H); x.lineTo(i * 44 - 50, H); x.fill(); x.restore(); } x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 ' + H * 0.40 + 'px ' + SANS; x.fillText('NOT REAL', X / 2, H * 0.36); x.font = '700 ' + H * 0.24 + 'px ' + SANS; x.fillText(rule === 'vanish' ? 'how many atoms vanish?' : 'how much lighter do they get?', X / 2, H * 0.68, X * 0.94); });
      const tk = K.screen(0.170, 0.026, { in: L, at: [0, -0.026, 0.0506], px: 1200, lit: false, clear: true }); tk.paint('t', (x, X, H) => { x.fillStyle = '#1D2530'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#FFF3DC'; x.font = '800 ' + H * 0.74 + 'px ' + SANS; x.textAlign = 'left'; x.fillText('none', X * 0.03, H * 0.52); x.textAlign = 'right'; x.fillText('more ▶', X * 0.97, H * 0.52); });
      A.card(K, 0.080, 0.036, ['THE REAL BOTTLE', 'change: 0.00 g'], { at: [SX - 0.052, -0.080, PT] }); A.goggles(K, { at: [-0.10, 0.24, 0], rot: [0, 0, 0.2] }); puzzleDish(K, [0.245, -0.060, 0]);
      return s => { plate(s.p.rule); const q = s.w, x = q.x, d = DG[s.p.bal]; B.show((131.6 + q.shown).toFixed(d), sg(q.shown, d), Math.abs(q.shown) < 1e-9 ? '#7CF0B0' : '#FF9E8A'); fz.step(s.ta, clamp(1.4 * (1 - x) * Math.min(1, x * 12), 0, 1), 0.0355); fm.set(0.0355, 0.014 * (1 - x) * Math.min(1, x * 9), z => b.v.rAt(z), s.ta); gas.emit = x; gas.step(s.ta); pv.rotation.y = s.lv == null ? (levOf(s.p.oneIn) - 2) * 0.34 : s.lv; };
    }, { focus: [0, 0, 0.1], radius: 0.5, frame: [[-0.300, -0.225, 0.0], [0.410, 0.04, 0.285]], frameN: [[-0.275, -0.240, 0.0], [0.185, 0.04, 0.42]], view: { theta: -Math.PI / 2 + 0.02, phi: 0.30 } });
    const asks = p.oneIn && w.done; window.A3_7B.room(S, sc, asks ? 1 : 0, nar ? 0.068 : 0.13); G.draw(g, S, sc, { bg: BG }); if (!sc) return; const L0 = lensAt(g, asks ? 0.80 : nar ? 1.02 : 1.0), q = G.at(S, [SX, -0.02, PT + 0.02]);
    window.A3_7B.inset(g, S, G.scene(S, 'count', lensCount, LOPT), Object.assign({ cam: lcam(S, 'c'), from: [q.x, q.y], spot: 7, bg: LBG, title: POWW(S.zz), sub: p.oneIn && p.rule === 'vanish' && w.x > 0.35 && S.zz < 22 && (S.zz > 2 || Math.round(Math.max(1, Math.round(Math.pow(10, S.zz))) * 14 / p.oneIn) >= 1) ? 'yellow ring: an atom is missing' : nar ? null : S.zz > 21.5 ? 'what your eye sees: liquid and bubbles' : S.zz > 2.5 ? 'too many to draw: each dot stands for a crowd' : 'baking soda and vinegar changing partners' }, L0));
    // the zoom ring: turn it round the rim
    const a = -Math.PI * 0.95 + 1.20 * Math.PI * p.zoom / 23, zr = L0.r + (nar ? 5 : 8), hx = L0.x + zr * Math.cos(a), hy = L0.y + zr * Math.sin(a), c = g.ctx; S._zw = [L0.x, L0.y]; c.save(); c.strokeStyle = '#7FA8FF'; c.lineWidth = 4; c.beginPath(); c.arc(L0.x, L0.y, zr, -Math.PI * 0.95, a); c.stroke(); c.strokeStyle = '#FFD36B'; c.fillStyle = 'rgba(255,211,107,.4)'; c.lineWidth = 2.2; c.beginPath(); c.arc(hx, hy, nar ? 9 : 11, 0, TAU); c.fill(); c.stroke(); c.restore(); g.handle(hx, hy, nar ? 10 : 12, 'zoom');
    // two counters, side by side
    const Z = M.why.zoom(Math.round(S.zz), 1, w.p), cw = nar ? L0.x - L0.r - 24 : 164, cx = nar ? 8 : 14, cy = nar ? 72 : 82, rh = nar ? 17 : 50; c.save(); c.fillStyle = 'rgba(7,14,14,.93)'; c.strokeStyle = 'rgba(150,190,170,.5)'; c.beginPath(); c.roundRect(cx, cy, cw, rh * 2 + 9, 6); c.fill(); c.stroke(); c.textBaseline = 'middle'; [[nar ? 'IN' : 'atoms IN', Z.in, '#7CF0B0'], [nar ? 'OUT' : 'atoms OUT', w.done ? Z.out : null, W.countMatches ? '#7CF0B0' : '#FF9E8A']].forEach(([t, v, col], i) => { const y = cy + 5 + rh * (i + (nar ? 0.5 : 0.5)); c.textAlign = 'left'; c.fillStyle = '#A9C4B6'; c.font = '600 ' + (nar ? 9.5 : 12) + 'px ' + SANS; c.fillText(t, cx + 8, nar ? y : y - 16); c.textAlign = 'right'; c.fillStyle = col; c.font = '600 ' + (nar ? 10.5 : 13) + 'px "IBM Plex Mono",monospace'; const t9 = v == null ? '…' : big(v, 7), cut = !nar && t9.length > 20 ? t9.indexOf(',', t9.length - 17) + 1 : 0; if (cut) { c.fillText(t9.slice(0, cut), cx + cw - 8, y, cw - 16); c.fillText(t9.slice(cut), cx + cw - 8, y + 15, cw - 16); } else c.fillText(t9, cx + cw - 8, nar ? y : y + 7, cw - (nar ? 44 : 16)); }); c.restore();
    G.handle(g, S, [LB[0] + 0.062 * Math.sin((levOf(p.oneIn) - 2) * 0.34), LB[1] + 0.008, LB[2] + 0.050 + 0.062 * Math.cos((levOf(p.oneIn) - 2) * 0.34)], 'lever', { r: nar ? 12 : 14 });
    if (nar) window.A3_7B.tag(g, S, [LB[0] + 0.115, LB[1], LB[2] + 0.095], p.oneIn ? '1 in ' + p.oneIn.toLocaleString('en-US') : 'none', -8); else G.labels(g, S, [{ at: [LB[0] + 0.062 * Math.sin((levOf(p.oneIn) - 2) * 0.34), LB[1], LB[2] + 0.050 + 0.066 * Math.cos((levOf(p.oneIn) - 2) * 0.34)], text: p.oneIn ? '1 in ' + p.oneIn.toLocaleString('en-US') : 'none', side: nar ? 'r' : 'l', r: 14 }], { avoid: [Object.assign(lensBox(L0), nar ? { h: 2 * L0.r + 64 } : {}), { x: cx, y: cy, w: cw, h: rh * 2 + 9 }] });
    if (p.oneIn && w.done) window.A3_7B.strip(g, S, { q: nar ? 'The real bottle shows 0.00. So our world is:' : 'The real bottle shows 0.00. What does this balance tell you?', opts: nar ? [['yes', 'like this'], ['no', 'not like this'], ['cant', 'cannot tell']] : [['yes', 'Our world is like this one'], ['no', 'Our world is not like this one'], ['cant', 'This balance cannot tell']], now: p.could, right: W.seen ? 'no' : 'cant', key: 'could', say: W.seen ? 'In our world the reading does not change. In this one it does.' : 'The loss is too small for this balance. Try a better one.' });
    const real = !p.oneIn, s = w.shown;
    kit().header(g, w.x < 0.05 ? (real ? 'Rule: no atom ever goes missing' : p.rule === 'vanish' ? 'What if ' + oneInW(p.oneIn) + ' vanished?' : 'What if atoms got lighter by 1 part in ' + p.oneIn.toLocaleString('en-US') + '?') : real ? 'No atom missing, and the balance reads ' + sg(s, dg) + ' g: just like the real bottle' : !w.done ? 'In that made-up world, ' + mgT(W.loss_g * w.x) + ' mg gone so far. This balance shows ' + sg(s, dg) + ' g' : W.seen ? 'In that world this balance would show ' + sg(s, dg) + ' g. The real bottle shows 0.00' : mgT(W.loss_g) + ' mg really is missing. This balance shows ' + sg(0, dg) + ' g',
      'a what-if machine: only “none” is real · contents 102 g · this balance reads to ' + BALN[p.bal] + ' · turn the ring round the lens to zoom');
  }

  /* ============================================================
     5 · BALANCE THE BOOK — the missing part, on an oak beam
     ============================================================ */
  const B5 = -0.105, WY = -0.175, WTS = [50, 20, 10, 5, 2, 1, 0.5, 0.2, 0.1], PART = { powder: 'white powder', acid: 'dilute acid', crystals: 'white crystals', water: 'water dried off', green: 'green powder', black: 'black powder', gases: 'gases given off', wax: 'candle wax', oxygen: 'oxygen from the air', co2: 'carbon dioxide' };
  const partName = (k, kind) => kind === 'candle' && k === 'water' ? 'water, as a gas' : PART[k], pan5 = (S, q) => { const r = S.beam.a * Math.PI / 180; return [B5 + q * BA * Math.cos(r), 0, BH + q * BA * Math.sin(r) - BD - 0.003]; };
  const RAT = p => p.kind === 'dish' ? [0.165, -0.070, 0] : [0.165, -0.010, 0];
  const wtX = i => B5 - 0.150 + i * 0.0385 + (i < 2 ? -0.006 * (2 - i) : 0);
  function drawApply(S, g) {
    const p = S.p, G = window.GL3, nar = g.w < 640, a = S.a, bk = a.book, told = S.swing >= 1 && S.beam.done, load = S.locked == null ? p.guess : S.locked;
    const sc = G.scene(S, ['apply', p.kind, p.hidD, p.hidG, p.hidC, nar].join(), K => {
      const A = window.A3_7B, T = K.T; K.lab({ w: 1.7, d: 0.95 }); A.mat(K, 0.74, 0.42, { at: [0, 0.01, -0.0055], colour: '#5E6B78' }); const B = A.beam(K, { at: [B5, 0, 0], arm: BA, h: BH, drop: BD, pan: 0.066 });
      K.box([0.385, 0.052, 0.010], 'wood', { at: [B5 + 0.004, WY, 0.005], bevel: 0.002, m: { color: '#8A5B32' } }); WTS.forEach((m, i) => A.brassWeight(K, m, { at: [wtX(i), WY + 0.004, 0.010] }));
      const pool = {}; WTS.forEach(m => { pool[m] = [0, 1, 2].map(() => { const w = A.brassWeight(K, m, { in: B.right }); w.visible = false; return w; }); });
      // the catcher: a stiff steel trap that keeps whatever would have been missed
      const can = K.group(); K.lathe([[0, 0], [0.027, 0], [0.028, 0.002], [0.028, 0.060], [0.022, 0.070], [0.010, 0.074], [0.010, 0.084], [0, 0.084]], 'steel', { in: can }); K.cyl(0.0085, 0.010, 'gloss', { in: can, at: [0, 0, 0.084], m: { color: '#2F6FD0' } }); const tg = K.screen(0.044, 0.026, { in: can, at: [0, -0.0284, 0.032], rot: [Math.PI / 2, 0, 0], px: 320, lit: false }); tg.paint('c', (x, W, H) => { x.fillStyle = '#F6D64A'; x.fillRect(0, 0, W, H); x.fillStyle = '#1D2530'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 ' + H * 0.40 + 'px ' + SANS; x.fillText(p.kind === 'candle' && p.hidC === 'oxygen' ? 'OXYGEN' : 'CATCHER', W / 2, H * 0.36, W * 0.94); x.font = '600 ' + H * 0.26 + 'px ' + SANS; x.fillText('its own mass set to 0', W / 2, H * 0.74, W * 0.94); });
      const dsh = p.kind === 'dish', oxy = p.kind === 'candle' && p.hidC === 'oxygen', RXN = K.group({ at: RAT(p) }), U = {}; const home = dsh ? [0.262, 0.010, 0] : [0.245, -0.020, 0];
      if (p.kind === 'dish') { K.box([0.120, 0.120, 0.022], 'plastic', { in: RXN, at: [0, 0, 0.011], m: { color: '#3B4654' }, bevel: 0.004 }); K.lathe([[0, 0.0235], [0.0510, 0.0235], [0.0525, 0.026], [0.0525, 0.046], [0.0540, 0.046], [0.0540, 0.0225], [0, 0.0225]].reverse(), 'glass', { in: RXN, order: 3, m: { opacity: 0.22, side: T.DoubleSide } }); U.pool = K.cyl(0.0518, 0.0119, 'liquid', { in: RXN, at: [0, 0, 0.0238], bevel: 0, m: { color: '#BFE0F2', opacity: 0.5 } }); U.cr = A.crystals(K, 260, 0.040, 0.0036, '#FFFFFF', { in: RXN, at: [0, 0, 0.0238], kind: 'slant', h: 0.005 }); U.mist = K.puffs(16, { in: RXN, at: [0, 0, 0.042], spread: 0.030, rise: 0.05, size: 0.032, alpha: 0.32 }); K.lathe([[0.0545, 0.048], [0.0565, 0.048], [0.052, 0.066], [0.022, 0.084], [0.005, 0.090], [0.005, 0.104], [0.0035, 0.104], [0.0035, 0.089], [0.020, 0.082], [0.050, 0.065]], 'glass', { in: RXN, order: 5, m: { opacity: 0.12, side: T.DoubleSide } }); }
      if (p.kind === 'green') { const st = K.stand(0.20, { in: RXN, at: [-0.02, 0.05, 0] }); void st; K.testTube(0.011, 0.105, { in: RXN, at: [-0.050, 0, 0.142], rot: [0, 1.42, 0] }); U.pw = A.powder(K, 0.016, 0.0065, '#4E9A63', { in: RXN, at: [-0.028, 0, 0.1385] }); U.pw.scale.set(1.35, 0.5, 1); K.rod([-0.02, 0.13, 0.150], [0.036, 0.0, 0.158], 0.003, 'chrome', { in: RXN }); U.bn = K.burner({ in: RXN, at: [-0.026, 0, 0] }); U.bn.scale.setScalar(0.72); }
      if (p.kind === 'candle') { K.cyl(0.030, 0.004, 'steel', { in: RXN }); U.wax = K.cyl(0.0105, 0.055, 'wax', { in: RXN, at: [0, 0, 0.004], m: { color: '#F6EFD8' } }); U.fl = A.flame(K, { in: RXN, h: 0.034, r: 0.0062 }); if (oxy) { const ob = A.bottle(K, { at: [0.292, -0.125, 0], h: 0.108, r: 0.029, name: 'oxygen|supply', body: 'white', cap: '#2F6FD0', band: '#2F6FD0' }); void ob; } else K.lathe([[0.048, 0.100], [0.050, 0.100], [0.046, 0.125], [0.020, 0.150], [0.006, 0.156], [0.006, 0.170], [0.0045, 0.170], [0.0045, 0.156], [0.018, 0.148], [0.044, 0.124]], 'glass', { in: RXN, order: 5, m: { opacity: 0.14, side: T.DoubleSide } }); if (!oxy) [[-1, 0], [1, 0]].forEach(q => K.rod([q[0] * 0.047, 0, 0], [q[0] * 0.047, 0, 0.102], 0.0016, 'chrome', { in: RXN })); }
      const top = { dish: 0.104, green: 0.158, candle: 0.170 }[p.kind], hose = K.group(), px = p.kind === 'green' ? 0.055 : 0; A.pipe(K, dsh ? [[0.165, -0.070, top], [0.175, -0.066, top + 0.026], [0.225, -0.030, top + 0.034], [0.262, 0.006, 0.124], [0.262, 0.010, 0.094]] : oxy ? [[0.292, -0.125, 0.108], [0.289, -0.118, 0.124], [0.270, -0.075, 0.130], [0.249, -0.028, 0.116], [0.245, -0.020, 0.094]] : [[0.165 + px, -0.010, top], [0.165 + px + 0.010, -0.010, top + 0.030], [0.225, -0.016, top + 0.026], [0.245, -0.020, 0.120], [0.245, -0.020, 0.094]], 0.0030, { in: hose, rubber: true, colour: '#C9A46A' });
      const bd = nar ? null : A.board(K, 0.250, 0.225, { at: [0.436, 0.120, 0.012], rot: [0, 0, -0.16], tilt: 0.25 }); A.goggles(K, { at: [-0.30, 0.19, 0], rot: [0, 0, 0.3] });
      return s => {
        const q = s.a, x = q.x, P = s.p; B.tilt(s.beam.a); const W = M.apply.weigh(s.locked == null ? P.guess : s.locked), cn = {}; WTS.forEach(m => pool[m].forEach(w => { w.visible = false; })); W.forEach((m, i) => { const k = cn[m] = (cn[m] || 0) + 1, w = pool[m][k - 1]; if (!w) return; w.visible = true; const an = i * 2.39996, r = i ? 0.018 + 0.010 * Math.sqrt(i) : 0; w.position.set(r * Math.cos(an), r * Math.sin(an) * 0.9, 0.001); });
        const u = smooth(0, 1, s.swing), pl = pan5(s, -1), to = [pl[0], pl[1], pl[2] + 0.002]; can.position.set(home[0] + (to[0] - home[0]) * u, home[1] + (to[1] - home[1]) * u, home[2] + (to[2] - home[2]) * u + 0.19 * Math.sin(Math.PI * u) + 0.04 * Math.sin(Math.PI * u)); hose.visible = s.swing < 0.02;
        if (U.pool) { U.pool.visible = x < 0.98; U.pool.scale.set(1, 1, Math.max(0.03, 1 - x)); U.cr.grow(Math.max(1e-4, smooth(0.25, 1, x)) * Math.cbrt(P.dishA)); U.mist.emit = s.locked != null && x < 1 ? 0.9 : 0; U.mist.step(s.ta); }
        if (U.bn) { const on = s.locked != null && x < 1 ? 1 : 0; U.bn.flame(on * 0.7, 1, s.ta); U.pw.material.color.set(A.mix('#4E9A63', '#17181B', smooth(0.05, 0.9, x))); }
        if (U.fl) { const h = 0.055 - 0.010 * x * P.waxA; U.wax.scale.z = h / 0.055; U.fl.position.set(0, 0, 0.004 + h + 0.004); U.fl.set(s.locked != null && x < 1 ? 1 : 0, s.ta); }
        if (bd) paintBook(bd, s);
      };
    }, { focus: [0, 0, 0.14], radius: 0.55, frame: [[-0.330, -0.235, 0.0], [0.545, 0.05, 0.425]], frameN: [[-0.300, -0.250, 0.0], [0.285, 0.05, 0.45]], view: { theta: -Math.PI / 2 + 0.02, phi: 0.20 } });
    { const w9 = p.kind === 'dish' && told && p.from === 'acid' ? 1 : 0, b9 = S.ta < (S._rt || 0); if (b9) S._rv = 0; S._rv = clamp((S._rv || 0) + (S.ta - (b9 ? 0 : S._rt || S.ta)) * (w9 ? 1.2 : -3), 0, 1); S._rt = S.ta; if (sc) { if (!sc._f0) { sc._f0 = sc.o.frame; sc._n0 = sc.o.frameN; } sc._f0 = [sc._f0[0], [0.545 + 0.315 * smooth(0, 1, S._rv), 0.05, 0.425]]; } } window.A3_7B.room(S, sc, p.kind === 'dish' && told && p.from !== 'acid' ? 1 : 0, nar ? 0.095 : 0.10); G.draw(g, S, sc, { bg: BG }); if (!sc) return;
    const xt = p.kind === 'dish' ? bk.outs.find(q => q.k === 'crystals').show - bk.ins[0].show : 0;
    if (p.kind === 'dish' && told && p.from === 'acid') { const r = nar ? g.w * 0.17 : g.h * 0.20, L0 = { x: g.w - r - (nar ? 12 : 26), y: (nar ? 66 : 70) + r, r }, q = G.at(S, [0.165, -0.070, 0.030]); window.A3_7B.inset(g, S, G.scene(S, 'orig', lensOrigin, LOPT), Object.assign({ cam: lcam(S, 'o'), from: nar ? null : [q.x, q.y], spot: 6, bg: LBG, title: 'where its atoms came from', sub: nar ? null : 'one crystal, close up' }, L0)); const c = g.ctx, K9 = [['#FF9A3A', 'the powder'], ['#43C46B', 'the acid'], ['#5FA8F0', 'the water']], kx = nar ? 10 : L0.x - 44, ky = nar ? g.h - 30 : L0.y + r + 58; c.save(); c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = '600 12px ' + SANS; c.fillStyle = 'rgba(9,13,23,.88)'; c.beginPath(); nar ? c.roundRect(6, ky - 13, g.w - 12, 26, 7) : c.roundRect(kx - 8, ky - 13, 104, 72, 7); c.fill(); K9.forEach(([col, t], i) => { const X = nar ? kx + 8 + i * (g.w - 24) / 3 : kx + 4, Y = nar ? ky : ky + i * 23; c.fillStyle = col; c.beginPath(); c.arc(X, Y, 5.5, 0, TAU); c.fill(); c.fillStyle = '#F2F6FF'; c.fillText(t, X + 11, Y + 0.5); }); c.restore(); }
    if (S.locked == null) WTS.forEach((m, i) => { const q = G.at(S, [wtX(i), WY + 0.004, 0.010 + 0.0052 * Math.cbrt(Math.max(0.35, m)) * 1.1]); g.handle(q.x, q.y, 11, 'w' + m); }); const rp = pan5(S, 1), lp = pan5(S, -1);
    if (S.locked == null) { G.handle(g, S, [wtX(5), WY + 0.004, 0.018], 'w1', { r: nar ? 11 : 13 }); if (p.guess > 0) G.handle(g, S, [rp[0] + 0.074, 0, rp[2] + 0.004], 'clear', { r: nar ? 9 : 11 }); G.handle(g, S, [0.165, RAT(p)[1] - 0.068, 0.018], 'go', { r: nar ? 12 : 15 }); }
    if (!(told && p.from === 'acid' && p.kind === 'dish')) window.A3_7B.tag(g, S, [rp[0] - 0.034, 0, rp[2] - 0.004], 'your weights: ' + f1(load) + ' g', nar ? 9 : 14);
    G.labels(g, S, [S.locked == null && { at: [0.165, RAT(p)[1] - 0.068, 0.018], text: 'start', side: 'r', r: 12, colour: '#FFE3A0' }, S.swing > 0.98 && !(p.kind === 'dish' && p.from === 'acid') && { at: [lp[0], 0, lp[2] - 0.004], text: bk.hidden === 'oxygen' ? told ? 'oxygen used: ' + f1(bk.hidden_g) + ' g' : 'the oxygen it used' : told ? 'caught: ' + f1(bk.hidden_g) + ' g' : 'what was caught', side: 'b' }, !nar && S.locked == null && p.guess > 0 && { at: [rp[0] + 0.074, 0, rp[2] + 0.004], text: 'take them off', side: 't', r: 12 }], {});
    if (S.locked == null) { const c = g.ctx; c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + (nar ? 9 : 11.5) + 'px ' + SANS; WTS.forEach((m, i) => { const q = G.at(S, [wtX(i), WY - 0.034, 0.002]), t = String(m) + (i ? '' : ' g'), w = c.measureText(t).width + 6; c.fillStyle = 'rgba(9,13,23,.82)'; c.beginPath(); c.roundRect(q.x - w / 2, q.y - 8, w, 16, 4); c.fill(); c.fillStyle = '#FFE3A0'; c.fillText(t, q.x, q.y + 0.5); }); c.restore(); }
    if (p.kind === 'dish' && told && p.from !== 'acid') window.A3_7B.strip(g, S, { q: nar ? 'The crystals weigh ' + f1(xt) + ' g more than the powder. From:' : 'One puzzle is left. The crystals weigh ' + f1(xt) + ' g more than the powder. That came from:', opts: nar ? [['air', 'air'], ['acid', 'acid, water'], ['made', 'made'], ['dish', 'the dish']] : FROM, now: p.from, right: 'acid', key: 'from', say: CLUE[p.from] });
    const nm = partName(bk.hidden, p.kind), d = load - bk.hidden_g;
    kit().header(g, S.locked == null ? (p.guess > 0 ? 'You say the missing part is ' + f1(p.guess) + ' g. Start it when you are sure' : 'How many grams are missing from the book? Load that many') : !a.done ? { dish: 'The liquid is drying off, and the catcher keeps every gram of it', green: 'The green powder is turning black, and the gas goes into the catcher', candle: bk.hidden === 'oxygen' ? 'The candle burns. As it burns, just as much oxygen is let into this can' : 'The candle burns, and the catcher keeps the carbon dioxide' }[p.kind] : S.swing < 1 ? 'Here comes the catcher…' : !told ? 'The beam is settling' : p.kind === 'dish' && p.from === 'acid' ? 'Yes: the extra ' + f1(xt) + ' g was in the acid and the water all along' : S.level ? 'Level! The missing part, ' + nm + ', is ' + f1(bk.hidden_g) + ' g' : 'Your side is ' + f1(Math.abs(d)) + ' g too ' + (d > 0 ? 'heavy' : 'light') + '. The missing part is ' + f1(bk.hidden_g) + ' g',
      nar ? 'the book, in grams: ' + ['ins', 'outs'].map(k => bk[k].map(q => q.k === bk.hidden && !told ? '?' : f1(q.show)).join(' + ')).join(' = ') : { dish: 'white powder in dilute acid, dried out' + (told ? '' : ' · the dish from the last lab'), green: 'a green copper powder, heated', candle: 'a candle burning in air' }[p.kind] + (S.locked == null ? ' · tap brass weights to load them' : (!a.done ? ' · about ' + f0(M.apply.BOOK[p.kind].secs / 9) + ' times real speed' : told ? ' · in grams: ' + ['ins', 'outs'].map(k => bk[k].map(q => f1(q.show)).join(' + ')).join(' = ') : ' · total in = total out, so both sides should match')));
  }
  const FROM = [['air', 'The air'], ['acid', 'The acid and the water'], ['made', 'Nowhere: it was made'], ['dish', 'The dish']];
  const CLUE = { air: 'IN already equals OUT, with no line for air.', made: 'Then IN and OUT could not be equal. Look at the book.', dish: 'The dish weighs the same before and after.' };
  function paintBook(b, S) {
    const p = S.p, bk = S.a.book, told = S.swing >= 1 && S.beam.done, key = [p.kind, bk.hidden, bk.total, told].join(); b.paint(key, (x, W, H) => { const row = H / 7.2; x.textBaseline = 'middle'; x.fillStyle = '#1D2530'; const line = (n, v, y, b1, col) => { x.font = (b1 ? '800 ' : '700 ') + row * 0.60 + 'px ' + SANS; x.textAlign = 'left'; x.fillStyle = col || '#1D2530'; x.fillText(n, W * 0.04, y, W * 0.60); x.textAlign = 'right'; x.fillText(v, W * 0.96, y, W * 0.32); }; let y = row * 0.7; const side = (t, L) => { x.fillStyle = '#2B4C8C'; x.font = '800 ' + row * 0.56 + 'px ' + SANS; x.textAlign = 'left'; x.fillText(t, W * 0.04, y); y += row * 0.95; L.forEach(q => { const h = q.k === bk.hidden; line(Cap(partName(q.k, p.kind)), h && !told ? '? g' : f1(q.show) + ' g', y, h, h ? '#C8322C' : null); y += row * 0.95; }); }; side('IN', bk.ins); y += row * 0.1; x.strokeStyle = '#B9B4A6'; x.lineWidth = 3; x.beginPath(); x.moveTo(W * 0.03, y - row * 0.5); x.lineTo(W * 0.97, y - row * 0.5); x.stroke(); side('OUT', bk.outs); });
  }
  /* the crystal's atoms painted by where they came from */
  function lensOrigin(K) {
    const mk = c => K.swarm(260, 1, 'gloss', { m: { color: c, roughness: 0.3 }, seg: 18 }), P = mk('#FF9A3A'), AA = mk('#43C46B'), W = mk('#5FA8F0');
    return s => { const t = s.ta; let p1 = 0, a1 = 0, w1 = 0; for (let k = -1; k <= 1; k++) for (let i = -1; i <= 1; i++) for (let j = 0; j < 2; j++) { const id = (k + 1) * 6 + (i + 1) * 2 + j, d = wob(id, t, 0.03, 6), X = i * 2.2 + (k & 1) * 0.6 + d[0], Y = (j - 0.5) * 1.6 + d[1], Z = k * 2.05 + d[2]; P.at(p1++, X, Y, Z, 0.33); [[1.05, 0.55], [-1.05, -0.55]].forEach(q => AA.at(a1++, X + q[0], Y + 0.2, Z + q[1], 0.32)); for (let m = 0; m < 6; m++) { const an = m / 6 * TAU + 0.5, r = 0.64; const wx = X + r * Math.cos(an), wz = Z + r * Math.sin(an); W.at(w1++, wx, Y - 0.12, wz, 0.21); W.at(w1++, wx + 0.20 * Math.cos(an + 0.8), Y - 0.12, wz + 0.20 * Math.sin(an + 0.8), 0.14); W.at(w1++, wx + 0.20 * Math.cos(an - 0.8), Y - 0.12, wz + 0.20 * Math.sin(an - 0.8), 0.14); } } P.done(p1); AA.done(a1); W.done(w1); };
  }

  /* ============================================================
     THE HAND ON THE STAGE
     ============================================================ */
  function onDrag(S, e) {
    const p = S.p, G = window.GL3, on = e.phase !== 'end'; if (e.phase === 'start') { S.held = e.id; S.pull = 0; } if (e.phase === 'move') S.pull += Math.abs(e.dx) + Math.abs(e.dy); const tap = e.phase === 'end' && S.pull < 7;
    if (e.id === 'tip') { if (e.phase === 'move') p.tilt = st(Math.max(p.tilt, clamp(S.pull / 90, 0, 1)), 0.05, 0, 1); if (tap) p.tilt = 1; }
    if (e.id === 'cap') { if (e.phase === 'move') p.cap = st(p.cap + (-e.dy + e.dx) / 110, 0.05, 0, 1); if (tap) p.cap = p.cap < 0.5 ? 1 : 0; else if (!on && p.cap >= 0.5) p.cap = 1; }
    if (e.id === 'wall') { const u = along(S, e, [0, 0, PT + 0.258], [0, 0, PT + 0.378]); if (e.phase === 'move') { S.wz = clamp(u * 0.12, 0, 0.12); p.wall = S.wz < 0.03 ? 'on' : 'off'; } if (tap) p.wall = p.wall === 'on' ? 'off' : 'on'; }
    if (e.id === 'time' && on) { const a = p.setup === 'closed' ? [RX[0], RX[1], RY] : [-0.215, 0.095, -0.165], u = clamp(along(S, e, [a[0], a[2] + 0.004, 0.027], [a[1], a[2] + 0.004, 0.027]), 0, 1); S.at = u * (S.hist.length - 1); if (u > 0.985) S.at = S.hist.length; }
    if (e.id === 'light') { const pn = panAt(S); if (e.phase === 'start') S.lxy = [pn[0] + 0.085, -0.040, pn[2] + 0.075]; if (e.phase === 'move') { const q = G.at(S, S.lxy), s = 1 / Math.max(1, q.s); S.lxy = [clamp(S.lxy[0] + e.dx * s, pn[0] - 0.12, pn[0] + 0.16), -0.030, clamp(S.lxy[2] - e.dy * s, pn[2] + 0.012, pn[2] + 0.16)]; } const near = on && S.lxy && S.lxy[2] < pn[2] + 0.050 && Math.abs(S.lxy[0] - pn[0]) < WOOL[0] * 1.15; S.lx = near ? clamp((S.lxy[0] - pn[0]) / WOOL[0] / 0.98 * 0.5 + 0.5, 0, 1) : null; if (!on) { S.lx = null; S.lxy = null; } }
    if (e.id === 'spark' && e.phase === 'start') S.spark = 0.8;
    if (e.id === 'wall2') { const pn = panAt(S), u = along(S, e, [pn[0], 0, pn[2] + 0.172], [pn[0], 0, pn[2] + 0.272]), down = tap ? S.wz > 0.05 : e.phase === 'move' && u < 0.35, up = tap ? S.wz <= 0.05 : e.phase === 'move' && u > 0.65; if (down && p.wall2 === 'never') p.wall2 = S.f.ever ? 'drop' : 'before'; else if (up && p.wall2 !== 'never') p.wall2 = 'never'; }
    if (/^mol\d/.test(e.id)) { const i = +e.id.slice(3), [x, y] = onPlane(S, e, 0.085); if (on) S.carry = { i, x, y }; else { S.carry = null; if (tap || Math.abs(x) < TW / 2 + 0.01 && Math.abs(y) < TD / 2 + 0.02) { if (S.k.n[i] < maxIn(p.rx) && M.atoms.bring(S.k, i)) { if (S.locked3) S.later = true; if (i) p.nb = Math.min(6, S.k.n[1]); else p.na = Math.min(6, S.k.n[0]); } } } }
    if (/^apart\d/.test(e.id) && e.phase === 'end') { const m = S.k.made[+e.id.slice(5)]; if (m) { M.atoms.unmake(S.k, m.mol); S.msg = null; S.stuckT = 0; } }
    if (/^mould\d/.test(e.id)) { const j = +e.id.slice(5), [x, y] = onPlane(S, e, 0.045); if (on) S.scoop = { j, x, y }; else { S.scoop = null; if (tap || Math.abs(x) < TW / 2 + 0.02 && Math.abs(y) < TD / 2 + 0.02) scoopAt(S, j, tap ? 0 : x, tap ? 0 : y); } }
    if (e.id === 'zoom' && on && S._zw) { let u = (Math.atan2(e.y - S._zw[1], e.x - S._zw[0]) + Math.PI * 0.95) / (1.20 * Math.PI); const full = TAU / (1.20 * Math.PI); u = ((u % full) + full) % full; if (u > 1.17) u = 0; const v = clamp(u, 0, 1) * 23; if (Math.abs(v - p.zoom) < 12) p.zoom = st(v, 1, 0, 23); }
    if (e.id === 'lever') { if (e.phase === 'start') S.lev = levOf(p.oneIn); if (e.phase === 'move') { S.lev = clamp(S.lev + e.dx / 34, 0, 4); } if (!on) { const n = tap ? LEV[Math.min(4, levOf(p.oneIn) + 1)] : LEV[Math.round(S.lev)]; S.lev = null; if (n !== p.oneIn) { p.oneIn = n; p.could = 'none'; setup(S); } } }
    if (/^w[\d.]/.test(e.id) && tap && S.locked == null) p.guess = Math.min(120, Math.round((p.guess + parseFloat(e.id.slice(1))) * 10) / 10); if (e.id === 'clear' && e.phase === 'end') p.guess = 0; if (e.id === 'go' && e.phase === 'end') p.start = 1;
    if (e.phase === 'end') S.held = null;
  }
  function drawStage(S, g) { S._chips = null; ({ closed: drawClosed, open: drawOpen, atoms: drawAtoms, why: drawWhy, apply: drawApply })[S.p.setup](S, g); }

  /* ============================================================
     PLOTS — what has happened so far, and the account book
     ============================================================ */
  const OKC = '#9FE0A8', TAG = '#FFD36B';
  function two(c, t, x, y, w, lh) { t = String(t); if (c.measureText(t).width <= w || !t.includes(' ')) { c.fillText(t, x, y, w); return; } const W = t.split(' '); let a = '', i = 0; while (i < W.length && (!a || c.measureText(a + ' ' + W[i]).width <= w)) a = a ? a + ' ' + W[i++] : W[i++]; const b = W.slice(i).join(' '); if (!b) { c.fillText(a, x, y, w); return; } c.fillText(a, x, y - lh / 2, w); c.fillText(b, x, y + lh / 2, w); }
  function plot1(S, g) {
    const p = S.p, K = kit(), T = g.theme, c = g.ctx; c.clearRect(0, 0, g.w, g.h);
    if (p.setup === 'closed' || p.setup === 'open') {
      const H = S.hist, q = cur(S), t1 = Math.max(p.setup === 'closed' ? 90 : 90, Math.ceil((H[H.length - 1].t + 5) / 30) * 30), v = H.map(h => h.shown), lo = Math.min(-0.2, ...v) * 1.12, hi = Math.max(0.2, ...v) * 1.12, bend = p.setup === 'open' ? 'fire' : '', Kk = K.plotKey(g, [{ c: '#FFD98A', label: 'change in the reading (g)' }].concat(p.setup === 'closed' && p.mix === 'fizz' ? [{ c: VIO, label: 'gas made, still in or gone (g, shown below zero)', dash: [4, 3] }].slice(0, 0) : [])); void bend;
      const P = g.Plot({ xmin: 0, xmax: t1, ymin: lo, ymax: hi, pad: { t: Kk.t, l: 58 }, xlabel: 'time (seconds)', ylabel: 'change (g)', xfmt: f0, yfmt: x => sg(x, Math.max(-lo, hi) < 1 ? 1 : 1) }).frame();
      P.clip(() => { P.hline(0, g.alpha('#7CF0B0', 0.7), [5, 4]); P.line(H.filter((h, i) => i % 2 === 0 || i === H.length - 1).map(h => [h.t, h.shown]), g.alpha('#FFD98A', 0.45), 1.6); P.line(H.filter(h => h.t <= q.t + 1e-6).map(h => [h.t, h.shown]), '#FFD98A', 2.6); P.dot(q.t, q.shown, 5, '#FFD98A', '#05080F'); }); P.tag(t1 * 0.01, hi * 0.86, 'green line: no change', T['text-3']); Kk.draw(P); return;
    }
    if (p.setup === 'atoms') {
      const P = M.atoms.pegs(S.k), E = Object.keys(P), n = Math.max(6, ...E.map(e => P[e].in)), Kk = K.plotKey(g, [{ c: '#8FB6FF', label: 'IN: atoms brought to the tray', box: true }, { c: '#9FE0A8', label: 'OUT: atoms in finished molecules', box: true }]);
      const Q = g.Plot({ xmin: -0.6, xmax: Math.max(1, E.length) - 0.4, ymin: 0, ymax: n + 1, pad: { t: Kk.t }, xlabel: 'kind of atom', ylabel: 'how many', xticks: E.map((_, i) => i), xfmt: v => ELN[E[v]] || '', yfmt: f0 }).frame(); Q.clip(() => E.forEach((e, i) => { Q.area([[i - 0.32, P[e].in], [i - 0.02, P[e].in]], 0, '#8FB6FF'); if (S.locked3 && P[e].out) Q.area([[i + 0.02, P[e].out], [i + 0.32, P[e].out]], 0, '#9FE0A8'); })); E.forEach((e, i) => { Q.tag(i - 0.17, P[e].in + n * 0.045, String(P[e].in), T.text, 'center'); Q.tag(i + 0.17, (S.locked3 ? P[e].out : 0) + n * 0.045, S.locked3 ? String(P[e].out) : '?', T.text, 'center'); }); Kk.draw(Q); return;
    }
    if (p.setup === 'why') {
      const Kk = K.plotKey(g, [{ c: '#FF9E8A', label: 'this balance would show it', dot: true }, { c: '#8E98A6', label: 'too small to show', dot: true }]), L1 = LEV.slice(1), tried = S.tried = S.tried || {}, kk = p.rule + p.bal; if (S.w.x > 0.9 && p.oneIn) (tried[kk] = tried[kk] || {})[p.oneIn] = 1; const P = g.Plot({ xmin: -0.5, xmax: 3.5, ymin: -5, ymax: 1, pad: { t: Kk.t, l: 74 }, xlabel: 'one atom in …', ylabel: 'mass missing (g)', xticks: [0, 1, 2, 3], xfmt: v => (L1[v] || 0).toLocaleString('en-US'), yticks: [-4, -3, -2, -1, 0], yfmt: v => ({ '-4': '0.0001', '-3': '0.001', '-2': '0.01', '-1': '0.1', 0: '1' })[v] || '' }).frame(), lim = Math.log10(M.why.RES[p.bal] / 2);
      P.clip(() => { P.area([[-0.5, 1], [3.5, 1]], lim, g.alpha('#FF9E8A', 0.08)); P.hline(lim, '#FFD98A', [5, 4]); L1.forEach((n, i) => { if (!(tried[kk] || {})[n]) return; const w = M.why.world({ rule: p.rule, oneIn: n, balance: M.why.RES[p.bal] }); P.dot(i, Math.log10(w.loss_g), n === p.oneIn ? 7 : 5, w.seen ? '#FF9E8A' : '#8E98A6', n === p.oneIn ? '#FFFFFF' : '#05080F'); }); }); P.tag(-0.42, lim + 0.28, 'above this line the ' + p.bal + ' balance shows it', '#FFD98A'); if (!Object.keys(tried[kk] || {}).length) P.tag(1.5, -4.6, 'each world you try becomes a point', T['text-3'], 'center'); Kk.draw(P); return;
    }
    const bk = S.a.book, told = S.swing >= 1 && S.beam.done, cols = { powder: '#FF9A3A', acid: '#6FCF97', green: '#5FAF7A', wax: '#EBDDB0', oxygen: '#E2564E', crystals: '#F2F4F8', water: '#5FA8F0', black: '#5A5F6B', gases: VIO, co2: '#9AA4B5' }, w = g.w - 40, tot = bk.total; c.save(); c.textBaseline = 'middle'; [['IN', bk.ins], ['OUT', bk.outs]].forEach(([t, L], r) => { const y = g.h * (0.14 + 0.43 * r), h = Math.min(46, g.h * 0.18); c.fillStyle = T.accent; c.textAlign = 'left'; c.font = '700 14px ' + SANS; c.fillText(t, 20, y - 12); c.fillStyle = T['text-2']; c.textAlign = 'right'; c.font = '600 13px ' + SANS; c.fillText('total ' + (told || !L.some(q => q.k === bk.hidden) ? f1(tot) + ' g' : '?'), 20 + w, y - 12); let x = 20; L.forEach(q => { const hid = q.k === bk.hidden && !told, W = told ? Math.max(3, w * q.show / tot) : w / L.length; c.fillStyle = hid ? 'rgba(200,60,50,.16)' : cols[q.k]; c.fillRect(x, y, W, h); if (hid) { c.strokeStyle = '#FFB0A8'; c.setLineDash([5, 4]); c.strokeRect(x + 1, y + 1, W - 2, h - 2); c.setLineDash([]); } const lab = Cap(partName(q.k, p.kind)) + ': ' + (hid ? '?' : f1(q.show) + ' g'); c.font = '600 13px ' + SANS; c.fillStyle = T.text; c.textAlign = x + W / 2 > 20 + w * 0.6 ? 'right' : 'left'; c.fillText(lab, x + W / 2 > 20 + w * 0.6 ? 20 + w : 20, y + h + 14 + (L.indexOf(q) ? 0 : 0) + (L.indexOf(q) && x + W / 2 <= 20 + w * 0.6 ? 16 : 0), w * 0.62); x += W; }); }); c.restore();
  }
  function plot2(S, g) {
    const c = g.ctx, T = g.theme, F = S.file || {}; c.clearRect(0, 0, g.w, g.h); c.save(); c.textBaseline = 'middle'; const n = SETUPS.length, h = Math.min(54, (g.h - 12) / n);
    SETUPS.forEach((s, i) => { const y = 6 + h * (i + 0.5), on = s.value === S.p.setup, got = F[s.value]; if (on) { c.fillStyle = g.alpha(T.accent, 0.13); c.fillRect(6, y - h / 2 + 1, g.w - 12, h - 2); } c.strokeStyle = got ? OKC : g.alpha(T['text-3'], 0.7); c.lineWidth = 1.6; c.beginPath(); c.arc(22, y, 8, 0, TAU); c.stroke(); if (got) { c.beginPath(); c.moveTo(18, y); c.lineTo(21, y + 3.5); c.lineTo(26.5, y - 4); c.stroke(); } const fs = Math.min(13.5, h * 0.34); c.textAlign = 'left'; c.fillStyle = got ? T.text : T['text-3']; c.font = (got ? '600 ' : '500 ') + fs + 'px ' + SANS; two(c, got ? LINES[s.value] : s.label + ' — not answered yet', 40, y, g.w - 52, fs + 2); }); c.restore();
  }

  /* ============================================================
     READOUTS AND WORDS
     ============================================================ */
  function readouts(S) {
    const p = S.p;
    if (p.setup === 'closed') { const c = cur(S), fizz = p.mix === 'fizz'; return [{ label: 'Balance', value: (base1(p) + c.shown).toFixed(2), unit: 'g', flag: 'accent' }, { label: 'Change since the start', value: sg(c.shown), unit: 'g' }, { label: fizz ? 'Gas made so far' : 'New solid', value: fizz ? f2(c.made_g) : c.cloud > 0.5 ? 'yes' : 'none yet', unit: fizz ? 'g' : '', hint: fizz ? (c.settled && c.shown < -0.05 && p.top !== 'balloon' ? 'the pan lost ' + f2(-c.shown) + ' g' : f1(p.soda) + ' g of baking soda') : 'from two clear liquids' }, { label: p.top === 'balloon' ? 'Balloon' : 'Top', value: p.top === 'balloon' ? f2((c.Vb || 0) / 1000) : p.top === 'none' ? 'none' : p.cap < 0.05 ? 'shut' : 'open', unit: p.top === 'balloon' ? 'litres' : '' }, { label: 'The wall', value: S.wz < 0.01 ? 'down' : 'up', hint: S.wz < 0.01 ? 'nothing crosses it' : 'the room’s air can come and go' }]; }
    if (p.setup === 'open') { const c = cur(S); return [{ label: 'Change on the pan', value: sg(c.shown), unit: 'g', flag: 'accent', hint: c.done ? 'cool: final' : c.ever ? 'still warm' : 'not lit' }, { label: p.fuel === 'wool' ? 'Steel wool at the start' : 'Paper at the start', value: f1(p.m), unit: 'g', hint: p.fluff > 0.7 ? 'teased right out' : p.fluff < 0.3 ? 'packed tight' : 'loosely packed' }, { label: 'Solid on the pan', value: f2(c.solid), unit: 'g' }, { label: 'Oxygen in the air here', value: f1(c.o2 * 100), unit: '%', hint: S.wz < 0.01 ? 'inside the wall' : 'the open room' }, { label: 'The wall', value: S.wz < 0.01 ? 'down' : 'up', hint: p.wall2 === 'before' ? 'since the start' : p.wall2 === 'drop' ? 'dropped on the way' : 'never lowered' }]; }
    if (p.setup === 'atoms') { const k = S.k, inn = k.atoms.length, out = k.atoms.filter(a => a.in !== null).length; return [{ label: 'Molecules in', value: String(k.n[0] + k.n[1]), hint: k.n[0] + ' ' + NAMEP[M.atoms.REACT[k.rx].ins[0].f] + ', ' + k.n[1] + ' ' + NAMEP[M.atoms.REACT[k.rx].ins[1].f] }, { label: 'Molecules out', value: String(k.made.length) }, { label: 'Atoms IN', value: String(inn), flag: 'accent' }, { label: 'Atoms OUT', value: S.locked3 ? String(out) : '?', flag: M.atoms.bare(k) ? 'ok' : '' }, { label: 'Still on the tray', value: String(inn - out), hint: S.locked3 ? 'you move the scoops' : 'set your OUT pegs first' }]; }
    if (p.setup === 'why') { const w = M.why.world(S.w.p), dg = DG[p.bal]; return [{ label: 'The rule', value: !p.oneIn ? 'none lost' : '1 in ' + p.oneIn.toLocaleString('en-US'), hint: p.rule === 'vanish' ? 'atoms vanish' : 'atoms get lighter as they change partners', flag: 'accent' }, { label: 'Mass really missing', value: !p.oneIn ? '0' : w.loss_g >= 0.01 ? f2(w.loss_g * S.w.x) : (w.loss_g * S.w.x).toFixed(4), unit: 'g' }, { label: 'This balance shows', value: sg(S.w.shown, dg), unit: 'g', hint: 'it reads to ' + BALN[p.bal] }, { label: 'Atom counts', value: S.w.x < 0.05 ? '–' : w.countMatches ? 'match' : 'do not match' }, { label: 'Is our world like this?', value: { none: '–', yes: 'yes', no: 'no', cant: 'cannot tell' }[p.could], hint: 'the real bottle always shows 0.00 g', flag: S.w.done && p.oneIn && p.could === (w.seen ? 'no' : 'cant') ? 'ok' : '' }]; }
    const bk = S.a.book, told = S.swing >= 1 && S.beam.done; return [{ label: 'Total in the book', value: f1(bk.total), unit: 'g', hint: told ? 'IN and OUT' : bk.hidden === 'oxygen' ? 'the OUT side, all known' : 'the IN side, all known' }, { label: 'Missing part', value: told ? f1(bk.hidden_g) : '?', unit: told ? 'g' : '', hint: partName(bk.hidden, p.kind) }, { label: 'Your weights', value: f1(S.locked == null ? p.guess : S.locked), unit: 'g', flag: 'accent' }, { label: 'The reaction', value: S.locked == null ? 'waiting' : S.a.done ? 'finished' : f0(S.a.x * 100) + ' %', hint: p.kind === 'dish' && p.from !== 'none' ? 'extra grams, you say: ' + FROM.find(q => q[0] === p.from)[1].toLowerCase() : '' }, { label: 'The beam', value: !told ? '…' : S.level ? 'level' : 'tipped', flag: told && S.level ? 'ok' : '' }];
  }
  const PLAIN = {
    closed: 'If nothing gets in or out, the total mass stays exactly the same, whatever happens inside. This is called <b>conservation of mass</b>. Gas counts: it has mass too.',
    open: 'Burning joins a material with oxygen. Steel wool keeps the oxygen, so it gains mass. Paper turns into gases that leave, so the pan loses mass. Count the gases too, and nothing is lost or made.',
    atoms: 'In a reaction atoms only change partners. Count each kind before and after: the numbers are the same, even when the number of molecules is not.',
    why: 'Every atom is still there, and each kind of atom keeps its own mass. So the total mass cannot change.',
    apply: 'Total mass in = total mass out. If one part is missing from the list, subtract to find it.'
  };
  const NOTE = {
    closed: 'A sealed vessel is a closed system. Open the bottle and less leaves than the 1.1 g of gas that was made: some of it stays dissolved in the liquid, some stays in the bottle, and a little of what leaves is air. The balloon is different: nothing leaves it, but a bigger balloon pushes more air aside, and air holds it up a little, as water holds up a beach ball. The balance feels that as a smaller reading. The mass has not changed.',
    open: 'In symbols: 3Fe + 2O₂ → Fe₃O₄ for the black solid on the wool. Only part of the wool burns; how much is an estimate that depends on how much air can reach the wires. While the pan is hot, rising air pushes on it, so a careful scientist waits until it is cool. Inside the wall paper goes out when the oxygen has fallen to about 17 %.',
    atoms: 'In symbols: 2H₂ + O₂ → 2H₂O. The big numbers say how many of each molecule; the small ones belong to the molecule and never change. The tray is a way of counting: real molecules do not all fall to pieces first and then join up.',
    why: 'The bottle holds about 10 000 000 000 000 000 000 000 000 atoms. No balance can prove that not one goes missing. It can only say: fewer than this many. The best balances have looked for more than a hundred years and have found no change.',
    apply: 'The crystals from the first lab: of 3.5 g only 0.4 g was in the white powder. About 1.2 g came from the acid, and 1.9 g is water built into the crystal. The rest of the powder’s atoms left as water. Candle wax is about 5 parts carbon to 1 part hydrogen, and it takes in more than three times its own mass of oxygen.'
  };
  function equation(S) {
    const p = S.p, E = L.E, ar = ' ' + E.op('→') + ' ', eq = ' ' + E.op('=') + ' ';
    if (p.setup === 'closed') return 'mass before' + eq + 'mass after' + (p.mix === 'fizz' && S.wz > 0.01 && (p.top === 'none' || p.top === 'cap' && p.cap > 0.05) ? ' + mass that left' : p.top === 'balloon' && S.wz > 0.01 ? ' <small>(the air holds it up a little)</small>' : '');
    if (p.setup === 'open') { const d = cur(S).done; return p.fuel === 'wool' ? 'iron + oxygen from the air' + ar + (d ? 'iron oxide' : '?') : 'paper + oxygen from the air' + ar + (d ? 'carbon dioxide + water + ash' : '?'); }
    if (p.setup === 'atoms') { const R = M.atoms.REACT[p.rx], b = M.atoms.bare(S.k); return R.ins.map((q, i) => (b ? S.k.n[i] + ' ' : '') + NAMEP[q.f]).join(' + ') + ar + R.outs.map(q => (b ? S.k.made.filter(m => m.f === q.f).length + ' ' : '') + NAMEP[q.f]).join(' + '); }
    if (p.setup === 'why') return 'same atoms × same mass each' + eq + 'same total';
    const bk = S.a.book, told = S.swing >= 1 && S.beam.done, f = l => l.map(q => q.k === bk.hidden && !told ? '?' : f1(q.show)).join(' + '); return f(bk.ins) + eq + f(bk.outs) + ' g';
  }

  /* ============================================================
     PREDICT FIRST
     ============================================================ */
  const o = (v, label) => ({ v, label }), cIn = p => ({ mix: p.mix, soda_g: p.mix === 'fizz' ? p.soda : 0, top: p.top, wall: p.wall === 'on' });
  const aim = S => S.p.oneIn || 1000, aimW = S => M.why.world({ rule: S.p.rule, oneIn: aim(S), balance: M.why.RES[S.p.bal] }), mag1 = v => { const e = Math.floor(Math.log10(v) + 1e-9), m = Math.round(v / Math.pow(10, e)); return (m * Math.pow(10, e)).toFixed(Math.max(0, -e)); };
  const PREDICT = {
    closed: { ask: S => { const p = S.p; return (p.mix === 'fizz' ? f1(p.soda) + ' g of baking soda goes into 100 g of vinegar and fizzes.' : 'Two clear liquids are mixed and make a white solid.') + ' ' + { cap: 'The cap is on tight.', balloon: 'A balloon is stretched over the neck.', none: 'The bottle has no cap.' }[p.top] + (p.wall === 'on' ? ' The wall is down over everything.' : '') + ' Afterwards the balance will read:'; }, options: [o('more', 'More than before'), o('same', 'Exactly the same'), o('less', 'A little less')], about: S => [S.p.top, S.p.mix, S.p.soda, S.p.wall].join(), answer: S => M.closed.answer(Object.assign(cIn(S.p), { wall: S.b.wall && S.p.wall === 'on' })), done: S => S.sealOK, now: S => 'Tip it in with the gold ring, and watch the second line of the balance' + (S.p.top === 'cap' ? '. Keep the cap shut until the fizzing stops.' : '.'), why: S => { const p = S.p, a = M.closed.answer(cIn(p)); return p.mix === 'cloud' ? 'A solid formed, but nothing got in or out. Even with no cap, there was nothing to escape.' : a === 'same' ? (p.soda < 0.4 ? 'So little gas was made that it all stayed dissolved.' : p.wall === 'on' ? 'Whatever happens inside the wall, nothing crosses it.' + (p.top === 'balloon' ? ' So nothing is ever lost from the balloon. Out in the room it pushes air aside, and that air holds it up a little, as water holds up a beach ball.' : '') : 'The gas is still in there, and gas has mass. Now twist the cap and see.') : p.top === 'balloon' ? 'It fell, yet nothing got out of the balloon. Start again with the wall down first. What does that tell you?' : 'Gas poured out over the edge of the pan and took its mass with it.'; } },
    open: { ask: S => f1(S.p.m) + ' g of ' + (S.p.fuel === 'wool' ? 'steel wool' : 'paper') + ' burns ' + (S.p.wall2 === 'before' ? 'with the wall sealed over it.' : 'in the open air.') + ' When it is cool, its pan will read:', options: [o('more', 'More than before'), o('same', 'The same'), o('less', 'Less than before')], about: S => [S.p.fuel, S.p.m, S.p.fluff, S.p.wall2].join(), answer: S => M.open.answer({ fuel: S.p.fuel, m_g: S.p.m, fluff: S.p.fluff, wall: S.p.wall2 === 'before' ? 'before' : 'never' }), done: S => S.f.done && S.p.wall2 !== 'drop', now: S => (S.p.wall2 === 'before' ? 'Press the red button for a spark inside the wall' : 'Carry the lighter to the pan with the gold ring') + ', then wait until it is cool.', why: S => S.p.wall2 === 'before' ? 'Oxygen left the air and joined the solid, or gases left the solid and joined the air. All of it stayed inside the wall.' : S.p.fuel === 'wool' ? 'Iron joined with oxygen from the air and kept it: ' + f1(S.p.m) + ' g of wool plus ' + f2(S.f.shown) + ' g of oxygen that it caught.' : 'Paper joined with oxygen too, but it turned into gases that floated away.' },
    atoms: { ask: S => { const a = M.atoms.answer(S.p.rx, S.k0), R = M.atoms.REACT[S.p.rx].ins; return Cap(piece(R[0].f, S.k0[0])) + ' and ' + piece(R[1].f, S.k0[1]) + ' go in. ' + (a.even ? 'All of it reacts. What will come out?' : M.atoms.REACT[S.p.rx].outs.length > 1 ? 'You scoop as many molecules as you can. Can you use up every atom?' : 'You make as much ' + M.atoms.REACT[S.p.rx].outs.map(q => NAMEP[q.f]).join(' and ') + ' as you can. What is left on the tray?'); }, options: S => M.atoms.answer(S.p.rx, S.k0).even ? [o('same', 'The same number of molecules, the same atoms'), o('diff', 'A different number of molecules, the same atoms'), o('fewer', 'Fewer atoms'), o('more', 'More atoms')] : M.atoms.REACT[S.p.rx].outs.length > 1 ? [o('yes', 'Yes, every one'), o('no', 'No, some are left over')] : [o('none', 'Nothing')].concat(Object.keys(M.atoms.pool(S.p.rx, S.k0)).map(e => o(e, 'Only ' + ELN[e] + ' atoms')), [o('mix', 'More than one kind of atom')]), about: S => S.p.rx, answer: S => { const a = M.atoms.answer(S.p.rx, S.k0), E = Object.keys(a.left || {}).filter(e => a.left[e] > 0); return a.even ? S.k0[0] + S.k0[1] === M.atoms.best(S.p.rx, S.k0).outs.reduce((x, y) => x + y, 0) ? 'same' : 'diff' : M.atoms.REACT[S.p.rx].outs.length > 1 ? 'no' : E.length > 1 ? 'mix' : E[0] || 'none'; }, done: S => M.atoms.answer(S.p.rx, S.k0).even ? M.atoms.bare(S.k) : S.wasStuck, now: 'Set the OUT pegs. Then sweep the scoops over the tray.', why: S => !M.atoms.answer(S.p.rx, S.k0).even ? (S.k.atoms.filter(q => q.in === null).length > 1 ? 'They have' : 'It has') + ' nowhere to go, and you cannot throw an atom away. What can you do?' : 'Atoms only change partners. ' + S.k.atoms.length + ' atoms went in as ' + (S.k.n[0] + S.k.n[1]) + ' pieces and all ' + S.k.atoms.length + ' came out, as ' + S.k.made.length + '. Find number 4: it is still number 4.' },
    why: { ask: S => (S.p.rule === 'vanish' ? 'Suppose ' + oneInW(aim(S)) + ' vanished from the 102 g in the bottle.' : 'Suppose atoms got a little lighter when they changed partners: 1 part in ' + aim(S).toLocaleString('en-US') + '. (3.6 g of the 102 g change partners.)') + ' What would a balance that reads to ' + BALN[S.p.bal] + ' show?', options: S => { const l = aimW(S).loss_g, k = (levOf(aim(S)) + (S.p.rule === 'lighter' ? 1 : 0) + ['kitchen', 'school', 'research'].indexOf(S.p.bal)) % 3; return [o('0', 'No change')].concat([0, 1, 2].map(d => o('m' + (d - k), 'About ' + mag1(l * Math.pow(10, d - k)) + ' g less'))); }, about: S => [S.p.rule, aim(S), S.p.bal].join(), answer: S => aimW(S).seen ? 'm0' : '0', done: S => S.p.oneIn > 0 && S.w.done, now: S => S.p.oneIn ? 'Watch the balance.' : 'Pull the red lever to “1 in 1,000”.', why: S => aimW(S).seen ? 'Now look at the real bottle: 0.00. What does that say about our world?' : 'It really is missing, and this balance cannot show it.' },
    apply: { ask: S => { const b = bookOf(S.p); return 'In: ' + b.ins.map(q => (q.k === b.hidden ? '?' : f1(q.show)) + ' g of ' + partName(q.k, S.p.kind)).join(' + ') + '. Out: ' + b.outs.map(q => (q.k === b.hidden ? '?' : f1(q.show)) + ' g of ' + partName(q.k, S.p.kind)).join(' + ') + '. The missing part is:'; }, options: S => { const b = bookOf(S.p), n = { dish: 'powder', green: 'green powder', candle: 'wax' }[S.p.kind]; void b; return [o('nothing', 'Nothing: 0 g'), o('less', 'Less than the ' + n + ' we started with'), o('equal', 'Equal to it'), o('more', 'More than it')]; }, about: S => [S.p.kind, S.p[HID[S.p.kind]], S.p[AMT[S.p.kind]]].join(), answer: S => bookOf(S.p).answer, done: S => S.swing >= 1 && S.beam.done, now: 'Load your number in brass weights, then start the reaction.', why: S => { const b = S.a.book, i = b.ins.map(q => f1(q.show)).join(' + '), u = b.outs.map(q => f1(q.show)).join(' + '); return { dish: S.p.from === 'acid' ? 'The powder took in atoms from the acid and the water. ' : '', green: 'The gas had mass all along. ', candle: 'The wax joined with oxygen from the air. ' }[S.p.kind] + 'Count everything and nothing is new: ' + i + ' = ' + u + '.'; } }
  };

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const sel = (key, label, opts, x) => Object.assign({ key, type: 'select', label, restructure: true, options: opts.map(q => ({ value: q[0], label: q[1] })) }, x);
  L.register({
    id: 'g7b-mass-balance',
    grade: 7, unit: '7B', topics: ['B3'],
    subject: 'chemistry',
    chapter: 'Chemical Reactions and Conservation of Matter',
    name: 'The Conservation of Mass Balance — Where Did the Grams Go?',
    exams: ['NGSS MS-PS1-5', 'NGSS SEP 2 · using models', 'CAST'],
    weight: 'Investigation',
    is3D: true, autoplay: true, bloom: false,
    stageHint: S => ({ closed: 'Gold rings: tip it in, the top, the wall, the red bead', open: S.p.wall2 === 'before' ? 'Gold rings: the spark button, the wall, the red bead' : 'Gold rings: the lighter, the wall, the red bead', atoms: S.locked3 ? 'Gold rings: molecules in, scoops over the tray' : typeof window !== 'undefined' && window.innerWidth < 640 ? '' : 'Tap − and + on the board, then lock it in', why: S.w && S.w.done && S.p.oneIn ? '' : 'Gold rings: the lever, the zoom ring', apply: S.locked == null ? 'Gold rings: load brass weights, then start' : S.swing >= 1 && S.p.kind === 'dish' ? '' : 'Watch the beam' })[S.p.setup],
    predict: PREDICT,
    plain: S => PLAIN[S.p.setup],
    lede: 'One gram of powder went into a dish of acid, and <b>three and a half grams</b> of crystals came out. Was mass made from nothing? Seal a fizzing bottle, burn steel wool on an oak beam, and lower <b>the wall</b> over anything you like: ' +
      'whatever is inside it is weighed. Then switch the law of nature <b>off</b>, and see what a balance would show.',
    params: preset({}),
    presets: [
      { name: 'Cap on tight', params: preset({}) },
      { name: 'No cap at all', params: preset({ top: 'none' }) },
      { name: 'A balloon over the neck', params: preset({ top: 'balloon' }) },
      { name: 'The balloon, inside the wall', params: preset({ top: 'balloon', wall: 'on' }) },
      { name: 'Two clear liquids, no cap', params: preset({ mix: 'cloud', top: 'none' }) },
      { name: 'Steel wool in the open', params: preset({ setup: 'open' }) },
      { name: 'Steel wool, lit at one end', params: preset({ setup: 'open', fire: 1 }) },
      { name: 'Steel wool inside the wall', params: preset({ setup: 'open', wall2: 'before' }) },
      { name: 'Paper in the open, lit', params: preset({ setup: 'open', fuel: 'paper', m: 1, fire: 2 }) },
      { name: 'Two hydrogen, one oxygen', params: preset({ setup: 'atoms' }) },
      { name: 'One hydrogen, one oxygen', params: preset({ setup: 'atoms', na: 1 }) },
      { name: 'Natural gas burns', params: preset({ setup: 'atoms', rx: 'methane', na: 1, nb: 2 }) },
      { name: 'Baking soda and vinegar', params: preset({ setup: 'atoms', rx: 'soda', na: 1, nb: 1 }) },
      { name: 'The lever at “none”: the real rule', params: preset({ setup: 'why' }) },
      { name: 'What if 1 atom in 1,000 vanished?', params: preset({ setup: 'why', oneIn: 1000 }) },
      { name: 'What if 1 in 100,000 vanished?', params: preset({ setup: 'why', oneIn: 100000 }) },
      { name: 'The same, on a research balance', params: preset({ setup: 'why', oneIn: 100000, bal: 'research' }) },
      { name: 'The whole bottle, atom by atom', params: preset({ setup: 'why', oneIn: 0, zoom: 23 }) },
      { name: 'The dish puzzle', params: preset({ setup: 'apply' }) },
      { name: 'Green powder, heated', params: preset({ setup: 'apply', kind: 'green' }) },
      { name: 'A candle: how much oxygen?', params: preset({ setup: 'apply', kind: 'candle', hidC: 'oxygen' }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, options: SETUPS }] },
      { group: 'The bottle', when: is('closed'), items: [
        sel('mix', 'What is mixed', [['fizz', 'Baking soda + vinegar'], ['cloud', 'Two clear liquids']]),
        { key: 'soda', label: 'Baking soda', min: 0, max: 4, step: 0.1, unit: 'g', fmt: f1, restructure: true, when: S => S.p.mix === 'fizz' },
        sel('top', 'On top', [['cap', 'Screw cap'], ['balloon', 'Balloon'], ['none', 'Nothing']]),
        { key: 'tilt', label: 'Tip it in', min: 0, max: 1, step: 0.05, fmt: v => f0(v * 100) + ' %', restructure: false },
        { key: 'cap', label: 'Twist the cap open', min: 0, max: 1, step: 0.05, fmt: v => f0(v * 100) + ' %', restructure: false, when: S => S.p.top === 'cap' }] },
      { group: 'The wall and the lens', when: is('closed'), items: [
        sel('wall', 'The wall', [['off', 'Up'], ['on', 'Down, sealed']], { restructure: false }),
        { key: 'lens', type: 'toggle', label: 'Lens in the gas', display: true, restructure: false, when: S => S.p.mix === 'fizz' }] },
      { group: 'On the left pan', when: is('open'), items: [
        sel('fuel', 'Burn', [['wool', 'Steel wool'], ['paper', 'Paper']]),
        { key: 'm', label: 'How much', min: 1, max: 3, step: 0.5, unit: 'g', fmt: f1, restructure: true },
        { key: 'fluff', label: 'Teased out', min: 0, max: 1, step: 0.05, fmt: v => f0(v * 100) + ' %', restructure: true }] },
      { group: 'Flame and wall', when: is('open'), items: [
        sel('fire', 'Light it', [[0, 'By hand, on the stage'], [1, 'At the left end'], [2, 'In the middle']]),
        sel('wall2', 'The wall', [['never', 'Never'], ['before', 'Down before'], ['drop', 'Drop it now']], { restructure: false, onChange: S => { if (S.p.wall2 === 'before' && S.f.ever) S.p.wall2 = 'drop'; } }),
        { key: 'lens', type: 'toggle', label: 'Lens on the surface', display: true, restructure: false }] },
      { group: 'The molecules', when: is('atoms'), items: [
        sel('rx', 'Reaction', [['water', 'Hydrogen + oxygen'], ['methane', 'Natural gas + oxygen'], ['soda', 'Baking soda + acid from vinegar'], ['rust', 'Iron + oxygen']], { onChange: S => { const d = { water: [2, 1], methane: [1, 2], soda: [1, 1], rust: [4, 3] }[S.p.rx]; S.p.na = d[0]; S.p.nb = d[1]; } }),
        { key: 'na', label: 'How many of the first go in', min: 0, max: 6, step: 1, fmt: f0, restructure: true, when: S => S.p.rx !== 'soda' }, { key: 'na', label: 'How many of the first go in', min: 0, max: 3, step: 1, fmt: f0, restructure: true, when: S => S.p.rx === 'soda' },
        { key: 'nb', label: 'How many of the second go in', min: 0, max: 6, step: 1, fmt: f0, restructure: true, when: S => S.p.rx !== 'soda' }, { key: 'nb', label: 'How many of the second go in', min: 0, max: 3, step: 1, fmt: f0, restructure: true, when: S => S.p.rx === 'soda' }] },
      { group: 'The tray', when: is('atoms'), items: [
        { key: 'nums', type: 'toggle', label: 'Numbers on the atoms', display: true, restructure: false }] },
      { group: 'The what-if machine', when: is('why'), items: [
        sel('rule', 'The rule', [['vanish', 'Atoms vanish'], ['lighter', 'Atoms get lighter when they change partners']], { onChange: S => { S.p.could = 'none'; } }),
        sel('oneIn', 'How many', [[0, 'None (real)'], [100000, '1 in 100,000'], [10000, '1 in 10,000'], [1000, '1 in 1,000'], [100, '1 in 100']], { onChange: S => { S.p.could = 'none'; } })] },
      { group: 'Your instruments', when: is('why'), items: [
        sel('bal', 'Balance', [['kitchen', 'Kitchen, 1 g'], ['school', 'School, 0.01 g'], ['research', 'Research, 0.0001 g']], { onChange: S => { S.p.could = 'none'; } }),
        sel('could', 'What does this balance tell you?', [['none', 'Not said yet'], ['yes', 'Our world is like this one'], ['no', 'Our world is not like this one'], ['cant', 'This balance cannot tell']], { restructure: false, when: S => S.p.oneIn > 0 }),
        { key: 'zoom', label: 'Zoom: zeros in the number of pairs', min: 0, max: 23, step: 1, fmt: f0, restructure: false, display: true }] },
      { group: 'The book', when: is('apply'), items: [
        sel('kind', 'Reaction', [['dish', 'The dish puzzle'], ['green', 'Green powder, heated'], ['candle', 'A candle']]),
        { key: 'dishA', label: 'White powder', min: 0.2, max: 1, step: 0.1, unit: 'g', fmt: f1, restructure: true, when: S => S.p.kind === 'dish' }, { key: 'greenA', label: 'Green powder', min: 2, max: 10, step: 1, unit: 'g', fmt: f1, restructure: true, when: S => S.p.kind === 'green' }, { key: 'waxA', label: 'Wax burned', min: 0.5, max: 2, step: 0.1, unit: 'g', fmt: f1, restructure: true, when: S => S.p.kind === 'candle' },
        sel('hidD', 'Hide', [['water', 'The water dried off'], ['crystals', 'The crystals']], { when: S => S.p.kind === 'dish' }), sel('hidG', 'Hide', [['gases', 'The gases'], ['black', 'The black powder']], { when: S => S.p.kind === 'green' }), sel('hidC', 'Hide', [['co2', 'The carbon dioxide'], ['oxygen', 'The oxygen']], { when: S => S.p.kind === 'candle' })] },
      { group: 'Your weights', when: is('apply'), items: [
        { key: 'guess', label: 'On the right pan', min: 0, max: 110, step: 0.1, unit: 'g', fmt: f1, restructure: false },
        sel('start', 'The reaction', [[0, 'Not started'], [1, 'Start it']], { restructure: false }),
        sel('from', 'The crystals’ extra grams came from', [['none', 'Not said yet']].concat(FROM), { restructure: false, when: S => S.p.kind === 'dish' })] }
    ],
    setup, step, drawStage, onDrag,
    onPointer(S, x, y, down, type) { if (type === 'pointerdown' && window.A3_7B) window.A3_7B.hit(S, x, y); },
    plots: [
      { title: S => ({ closed: 'The reading, second by second', open: 'The pan, second by second', atoms: 'Counting every kind of atom', why: 'Which losses would show?', apply: S.swing >= 1 && S.beam && S.beam.done ? 'The book, drawn to scale' : 'The book: one part is missing' })[S.p.setup], draw(S, g) { plot1(S, g); } },
      { title: 'The account book: where did the grams go?', draw(S, g) { plot2(S, g); } }
    ],
    readouts, equation,
    eqNote: S => NOTE[S.p.setup],
    problems: [
      { source: 'NGSS MS-PS1-5 · CAST pattern: reading a balance', q: 'A sealed bottle reads 131.60 g before and after it fizzes. Then the cap is opened, and the reading falls to 130.85 g. How much mass left the bottle?',
        params: preset({ tilt: 1 }), predict: { label: 'mass that left', unit: 'g', tol: 0.05 }, measure: () => Math.abs(M.closed.run({ mix: 'fizz', soda_g: 2.1, top: 'cap', openAt: 60, t: 200 }).shown), working: '131.60 − 130.85 = <b>0.75 g</b>. It left as gas. While the cap was shut the gas was in there, being weighed.' },
      { source: 'NGSS MS-PS1-5 · CAST pattern: a gain in mass', q: '3.00 g of steel wool burns in the open and ends as 3.63 g. How much oxygen joined it?',
        params: preset({ setup: 'open', fire: 1 }), predict: { label: 'oxygen', unit: 'g', tol: 0.04 }, measure: S => M.open.run({ fuel: 'wool', m_g: S.p.m, fluff: S.p.fluff, wall: 'never' }).shown, working: '3.63 − 3.00 = <b>0.63 g</b>. It came out of the air. Under the wall, the air inside would lose the same 0.63 g.' },
      { source: 'NGSS MS-PS1-5 · CAST pattern: counting atoms', q: 'One natural gas molecule (1 carbon, 4 hydrogen atoms) burns with two oxygen molecules. One carbon dioxide and one water have come out so far. How many atoms are still on the tray?',
        params: preset({ setup: 'atoms', rx: 'methane', na: 1, nb: 2 }), predict: { label: 'atoms left', unit: '', tol: 0.01 }, measure: () => { const s = M.atoms.init({ rx: 'methane', n: [1, 2] }); M.atoms.scoop(s, 0); M.atoms.scoop(s, 1); return s.atoms.filter(a => a.in === null).length; }, working: 'In: 5 + 4 = 9 atoms. Carbon dioxide took 3 and water took 3, so 9 − 6 = <b>3 atoms</b> are left: two hydrogen and one oxygen. That is one more water.' },
      { source: 'NGSS MS-PS1-5 · CAST pattern: evidence and its limits', q: 'If 1 atom in 100 vanished from 102 g, about how many grams would be missing? (The real bottle shows 0.00.)',
        params: preset({ setup: 'why', oneIn: 100 }), predict: { label: 'missing', unit: 'g', tol: 0.03 }, measure: () => M.why.world({ rule: 'vanish', oneIn: 100, balance: 0.01 }).loss_g, working: 'One part in a hundred of 102 g is 102 ÷ 100 = <b>1.02 g</b>. Any school balance would show that. The real one shows no change, so atoms are not going missing like that.' },
      { source: 'NGSS MS-PS1-5 · CAST pattern: an unfamiliar reaction', q: '10.0 g of green powder is heated and leaves 7.2 g of black powder. How much gas was given off?',
        params: preset({ setup: 'apply', kind: 'green' }), predict: { label: 'gas', unit: 'g', tol: 0.02 }, measure: () => M.apply.book('green', 10, 'gases').hidden_g, working: 'Mass in = mass out, so 10.0 = 7.2 + gas. The gas is 10.0 − 7.2 = <b>2.8 g</b>. From 5.0 g of green powder it would be half as much.' }
    ],
    walkthrough: [
      { title: 'Seal it, then open it', live: true, ask: 'Tip the powder in and read the balance. Then twist the cap. At which moment does the number move?', reveal: '<b>Only when the cap opens.</b> The gas was there all the time, being weighed. When it could cross the edge of the pan, it took its mass with it. Pull the red bead back to see the gas go in again.', params: preset({}) },
      { title: 'The balloon’s secret', live: true, ask: 'A balloon catches all the gas. Nothing gets out. Does the reading stay the same?', reveal: '<b>It falls by about 0.6 g, yet nothing got out.</b> Start again with the wall down before you mix. What does that tell you?', params: preset({ top: 'balloon' }) },
      { title: 'Burn something', live: true, ask: 'Touch the lighter to the steel wool. Which pan sinks?', reveal: '<b>The steel wool’s pan: it gets heavier.</b> It caught oxygen from the air and kept it. Then try paper.', params: preset({ setup: 'open' }) },
      { title: 'One atom left over', live: true, ask: 'One hydrogen and one oxygen molecule are on the tray. Make water. What is stranded, and what must you bring?', reveal: '<b>One oxygen atom has nowhere to go.</b> You cannot throw it away. What could you bring from the shelf to use it up?', params: preset({ setup: 'atoms', na: 1 }) },
      { title: 'Switch the law off', live: true, ask: 'Pull the lever. What is the smallest loss that the school balance can catch?', reveal: '<b>1 atom in 10,000 shows as 0.01 g. 1 in 100,000 does not.</b> With the research balance it does. Better tools can test the law more sharply, and it has always held.', params: preset({ setup: 'why' }) },
      { title: 'Solve the dish puzzle', live: true, ask: '1.0 g of powder and 100.0 g of acid went in, and 3.5 g of crystals came out. How much water dried off? Load that many grams.', reveal: '<b>97.5 g.</b> 1.0 + 100.0 = 101.0, and 101.0 − 3.5 = 97.5. Now one puzzle is left: where did the crystals’ extra 2.5 g come from? Say so on the stage.', params: preset({ setup: 'apply' }) }
    ],
    quiz: [
      { q: 'Baking soda and vinegar fizz in a sealed bottle on a balance. The reading…', options: ['goes up, because gas is added', 'goes down, because gas weighs nothing', 'stays the same', 'goes up and then down'], answer: 2, why: 'Nothing gets in or out. The gas is still in the bottle, and gas has mass.' },
      { q: 'Steel wool is heavier after it burns in air. Why?', options: ['Fire has mass', 'It joined with oxygen from the air', 'Its atoms got bigger', 'The balance is wrong'], answer: 1, why: 'The oxygen was in the air before. Now it is part of the solid on the pan.' },
      { q: 'Two hydrogen molecules and one oxygen molecule make two water molecules. What stayed the same?', options: ['The number of molecules', 'The number of each kind of atom', 'The properties', 'Nothing'], answer: 1, why: 'Three molecules became two, but four hydrogen and two oxygen atoms went in, and the same came out.' },
      { q: 'A log burns to a small heap of ash. Where is most of its mass?', options: ['It was destroyed', 'It turned into heat', 'In gases that went into the air', 'Still in the ash'], answer: 2, why: 'Carbon dioxide and water left as gases. Catch them, and the total is the log plus the oxygen it used.' }
    ],
    notes: '<b>Where this shows up.</b><ul>' +
      '<li><b>Lavoisier (1770s)</b> sealed his vessels and weighed them, and so found out what burning is. His balances were among the best of his time.</li>' +
      '<li><b>Carbon footprints</b> are this sum: every kilogram of gasoline burned makes about three kilograms of carbon dioxide, because oxygen joins it.</li>' +
      '<li><b>Factories</b> keep a mass book for every process. A gap in it means a leak.</li></ul>' +
      '<b>What the lab leaves out.</b> The gas is given a colour so that you can see it. The bottle is the thick kind made for fizzy drinks: never seal fizzing liquids in glass. How much of the wool or paper burns, and how fast, are estimates. The oak beam tips further than a real one would, so that you can see it. The what-if machine is not real: atoms do not vanish.' +
      '<div class="pyq"><em>Misconception to catch</em> “It got lighter, so mass was destroyed,” and “it got heavier, so mass was made.” Always ask: what crossed the edge of the pan?</div>'
  });

  L.models = L.models || {};
  L.models['g7b-mass-balance'] = Object.assign({}, M, { BASE: () => preset({}), SETUPS, bookOf });
})(window.InsightLab);
