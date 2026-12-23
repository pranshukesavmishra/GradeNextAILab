/* 7B-4 The Materials Refinery — five models (no drawing, no DOM, no random, no clock). Stands alone.
   Tags: [EA] Environment Agency (England & Wales) 2011, Life cycle assessment of supermarket carrier bags, SC030148, tables 3.1, 5.1–5.9, 6.1 — the report itself was read for this file;
   [CU] shrink-wrapped cucumber storage trial, PMC3550898, and [FR] Shrivastava et al. 2022, "To Wrap Or to Not Wrap Cucumbers?", Frontiers — both read;
   [WP] Wikipedia (alkane tables, polyethylene, bronze, wet strength, salicin), read; [SR] a search summary only; [CRC] from memory of the tables; [EST] an estimate. */
(function (root) {
  'use strict';
  const { exp, max, min, pow, sqrt, abs, floor, ceil, round, log2, tanh } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const interp = (tab, x) => { if (x <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const a = tab[i - 1], b = tab[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return tab[tab.length - 1][1]; };
  const subs = (dt, h, f) => { const n = max(1, ceil(dt / h - 1e-9)); for (let i = 0; i < n; i++) f(dt / n); };
  const count = f => { const o = {}, re = /([A-Z][a-z]?)(\d*)|\(([^()]*)\)(\d*)/g; let m; while ((m = re.exec(f))) { if (m[1]) o[m[1]] = (o[m[1]] || 0) + +(m[2] || 1); else { const g = count(m[3]), k = +(m[4] || 1); for (const e in g) o[e] = (o[e] || 0) + g[e] * k; } } return o; };
  const AW = { H: 1.008, C: 12.011, N: 14.007, O: 15.999, Cl: 35.45, Cu: 63.546, Fe: 55.845, Al: 26.982 }, molar = f => { const c = count(f); let m = 0; for (const e in c) m += c[e] * AW[e]; return m; };
  /* every reaction shown in the lab, [how many, formula]: both sides are counted by the test */
  const RX = {
    malachite: { L: [[1, 'Cu2(OH)2CO3']], R: [[2, 'CuO'], [1, 'CO2'], [1, 'H2O']] }, copper: { L: [[1, 'CuO'], [1, 'CO']], R: [[1, 'Cu'], [1, 'CO2']] }, iron: { L: [[1, 'Fe2O3'], [3, 'CO']], R: [[2, 'Fe'], [3, 'CO2']] },
    aspirin: { L: [[1, 'C7H6O3'], [1, 'C4H6O3']], R: [[1, 'C9H8O4'], [1, 'C2H4O2']] }, nylon: { L: [[1, 'C6H16N2'], [1, 'C6H8O2Cl2']], R: [[1, 'C12H22N2O2'], [2, 'HCl']] }, snip: { L: [[1, 'C16H34']], R: [[1, 'C8H18'], [4, 'C2H4']] }
  };
  const side = l => { const o = {}; l.forEach(([n, f]) => { const c = count(f); for (const e in c) o[e] = (o[e] || 0) + n * c[e]; }); return o; };
  const balanced = k => { const a = side(RX[k].L), b = side(RX[k].R); return Object.keys(Object.assign({}, a, b)).every(e => a[e] === b[e]); };

  /* ============ 1. plastics ============ straight chains of n carbon atoms, 1 atm.
     Boiling and melting points to 54 carbons, 60: [WP]. Longer: Tm = 414.3 (n − 1.5)/(n + 5) K (Broadhurst's fit, [CRC]), held at 133 °C, the usual top of real polyethylene's 115–135 [WP]. Beyond about 45 carbons a chain breaks before it boils. */
  const TB = [[1, -161.5], [2, -89], [3, -42], [4, 0], [5, 36], [6, 69], [7, 98], [8, 126], [9, 150.8], [10, 174.1], [11, 195.9], [12, 216.3], [13, 235.4], [14, 253.5], [15, 270.6], [16, 286.8], [17, 302], [18, 317], [19, 330], [20, 342.7], [22, 370], [24, 391.3], [26, 412.2], [28, 431.6], [30, 449.7], [32, 467], [36, 497], [40, 523.9], [44, 547.6], [48, 568.7], [60, 625]];
  const TM = [[1, -182.5], [2, -169], [3, -188], [4, -138], [5, -130], [6, -95], [7, -91], [8, -57], [9, -53.5], [10, -29.7], [11, -25.6], [12, -9.6], [13, -5.4], [14, 5.9], [15, 9.9], [16, 18.2], [17, 22], [18, 28], [19, 32], [20, 36.7], [24, 51], [26, 56.4], [30, 65.8], [32, 69], [36, 75], [40, 84], [50, 92], [60, 100]];   // 2: ethene itself, −169 (boils −104)
  const bp = n => n <= 60 ? (n === 2 ? -104 : interp(TB, n)) : null, mp = n => n <= 60 ? interp(TM, n) : min(133, 414.3 * (n - 1.5) / (n + 5) - 273.15);
  /* strength of a pulled strip, MPa: waxes crumble at 1–2; polyethylene gives about 30 once the chains are long enough to tangle. Middle of the change near 1,000 carbons [EST] */
  const STEP = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1000, 2000, 5000, 10000];
  const chain = {
    STEP, bp, mp, joins: n => n / 2,
    at(n, T) {
      T = T == null ? 20 : T; const b = bp(n), m = mp(n), state = b !== null && T >= b ? 'gas' : T >= m ? 'liquid' : 'solid', soft = clamp((m - T) / 60, 0, 1), long = 1 / (1 + pow(1100 / n, 2));
      const MPa = state !== 'solid' ? 0 : (1.5 + 28 * long) * (0.35 + 0.65 * soft), stretch = state !== 'solid' ? 0 : 0.01 + 6 * long * long;   // breaks at this many times its own length further
      return { n, T, bp: b, mp: m, state, MPa, stretch, what: state === 'gas' ? 'gas' : state === 'liquid' ? (n <= 17 ? 'runny liquid' : n < 500 ? 'melted wax' : 'thick melt') : n < 500 ? 'wax' : n < 1500 ? 'brittle solid' : 'tough solid', pours: state === 'liquid' && n < 500 };
    },
    answer: n => { const w = chain.at(n, 20).what; return w === 'gas' ? 'gas' : w === 'runny liquid' ? 'liquid' : w === 'wax' ? 'wax' : w === 'tough solid' ? 'tough' : null; },   // null: a chain between wax and tough, do not ask (500–1,500)
    /* the pull tester: s.F grows, the strip stretches, then breaks */
    init: (n, T) => ({ n, T: T == null ? 20 : T, pull: 0, len: 1, broken: false, MPa: 0, t: 0 }),
    step(s, o, dt) { const c = chain.at(s.n, s.T); if (s.broken || c.state !== 'solid') return s; s.len = max(s.len, 1 + clamp(+o.pull || 0, 0, 1) * 7); s.pull = o.pull; const e = s.len - 1; s.MPa = c.MPa * min(1, 0.75 + 0.25 * e / max(0.02, c.stretch)) * min(1, e / 0.02); if (e > c.stretch) { s.broken = true; s.MPa = 0; } s.t += dt; return s; }
  };
  /* crude oil, share of mass by chain length: a middling light crude [EST]; "resid" (over 40 carbons) stays in the pot */
  const CRUDE = []; for (let n = 3; n <= 40; n++) CRUDE.push(n <= 4 ? 0.01 : n <= 10 ? 0.038 : n <= 16 ? 0.030 : n <= 24 ? 0.021 : 0.0075); const RESID = 1 - CRUDE.reduce((a, b) => a + b, 0);
  /* trays from the top. Glass tower: 40 °C at the head to 350 °C at the foot; what turns back to liquid there */
  const TRAY = [{ T: 40, name: 'light petrol', use: 'petrol; snipped into ethene' }, { T: 120, name: 'naphtha', use: 'snipped into ethene for plastics' }, { T: 190, name: 'paraffin (kerosene)', use: 'jet fuel' }, { T: 260, name: 'diesel oil', use: 'lorries, ships' }, { T: 350, name: 'heavy oil', use: 'grease, wax; the rest is road tar' }];
  /* share of chain n that ends on tray j: it climbs until the tower is cooler than its boiling point; a real tower smears this by about 12 °C [EST] */
  const lands = (n, j) => { const b = bp(n), up = k => 1 / (1 + exp((b - TRAY[k].T) / 12)); const pass = k => k < 0 ? 0 : up(k); return max(0, (j === 4 ? 1 : pass(j)) - 0) * 1 - (j ? pass(j - 1) : 0); };
  const tower = {
    TRAY, CRUDE, RESID,
    init(o) { const V = o && o.crude_g || 85; return { t: 0, m0: V, T: 20, pot: CRUDE.map(w => w * V), resid: RESID * V, gas: 0, tray: TRAY.map(() => CRUDE.map(() => 0)), flask: { g: 0, by: CRUDE.map(() => 0) }, Ttop: 20, tap: null }; },   // 100 mL of crude is about 85 g
    /* o: {heat 0..1, tap: 0 (top) … 4 or null} */
    step(s, o, dt) { subs(dt, 1, h => {
      s.T += ((20 + 340 * clamp(+o.heat || 0, 0, 1)) - s.T) * (1 - exp(-h / 90)); s.Ttop = 20 + (s.T - 20) * 0.06;
      for (let i = 0; i < s.pot.length; i++) { const n = i + 3, k = 0.02 / (1 + exp((bp(n) - s.T) / 8)), d = s.pot[i] * (1 - exp(-k * h)); s.pot[i] -= d; if (n <= 4) s.gas += d; else { let left = d; for (let j = 0; j < 5; j++) { const g = min(left, d * lands(n, j)); s.tray[j][i] += g; left -= g; } s.tray[4][i] += left; } }
      if (o.tap != null) { const j = clamp(round(o.tap), 0, 4); for (let i = 0; i < s.pot.length; i++) { const d = s.tray[j][i] * (1 - exp(-h / 6)); s.tray[j][i] -= d; s.flask.by[i] += d; s.flask.g += d; } s.tap = j; } s.t += h; }); return s; },
    empty(s) { s.out = (s.out || 0) + s.flask.g; s.flask = { g: 0, by: CRUDE.map(() => 0) }; return s; },
    /* what is on tray j: share of the crude and mean chain length */
    about(j) { let g = 0, m = 0; CRUDE.forEach((w, i) => { if (i >= 2) { const q = w * lands(i + 3, j); g += q; m += q * (i + 3); } }); return { share: g, carbons: m / g, T: TRAY[j].T, dark: j / 4, thick: pow(m / g / 6, 2.2) }; },   // dark, thick: for the eye [EST]
    mean: f => { let g = 0, m = 0; f.by.forEach((w, i) => { g += w; m += w * (i + 3); }); return g ? m / g : 0; },
    audit(s) { let m = s.resid + s.gas + s.flask.g + (s.out || 0); s.pot.forEach(v => { m += v; }); s.tray.forEach(t => t.forEach(v => { m += v; })); return { massErr: m / s.m0 - 1 }; }
  };
  /* the hot tube: snip k ethenes off an alkane: CnH2n+2 → C(n−2k)H2(n−2k)+2 + k C2H4 */
  const snip = (n, k) => { k = clamp(k, 0, floor((n - 1) / 2)); return { left: n - 2 * k, ethene: k, C: [n, n - 2 * k + 2 * k], H: [2 * n + 2, 2 * (n - 2 * k) + 2 + 4 * k] }; };

  /* ============ 2. metals ============ a charcoal furnace: 700 °C with a gentle blow, 1,250 with a hard one; about a minute to change [EST] */
  const ORE = { malachite: { f: 'Cu2(OH)2CO3', metal: 'copper', M: molar('Cu2(OH)2CO3'), perOre: 2 * AW.Cu / molar('Cu2(OH)2CO3'), Tm: 1085 }, haematite: { f: 'Fe2O3', metal: 'iron', M: molar('Fe2O3'), perOre: 2 * AW.Fe / molar('Fe2O3'), Tm: 1538 }, bauxite: { f: 'Al2O3', metal: 'aluminium', M: molar('Al2O3'), perOre: 2 * AW.Al / molar('Al2O3'), Tm: 660 } };
  const furnace = {
    ORE,
    init(o) { const k = o && ORE[o.ore] ? o.ore : 'malachite', g = o && o.ore_g || 20; return { t: 0, ore: k, m0: g, T: 20, dry: k === 'malachite' ? 0 : 1, x: 0, melted: 0, metal_g: 0, state: 'rock', oxygen_g: 0 }; },
    /* o: {bellows 0..1, charcoal: true|false, off}. Without charcoal the same heat comes from a gas flame outside the pot: hot, but nothing there to take the oxygen */
    step(s, o, dt) {
      const O = ORE[s.ore], b = clamp(+o.bellows || 0, 0, 1), set = o.off ? 20 : 700 + 550 * b;
      subs(dt, 1, h => {
        s.T += (set - s.T) * (1 - exp(-h / 60)); const K = s.T + 273.15, arr = (rate, T1, Ea) => rate * exp(-Ea / 8.314 * (1 / K - 1 / (T1 + 273.15)));
        if (s.dry < 1) s.dry = min(1, s.dry + (1 - s.dry) * (1 - exp(-arr(0.02, 320, 90000) * h)) + (s.dry > 0.995 ? 0.005 : 0));                 // green rock → black copper oxide + gases, from about 300 °C [EST]
        if (o.charcoal !== false && s.dry > 0.5) {
          /* copper: experimenters get metal from malachite near 800 °C (Timberlake, [SR]); at 700 it takes an hour, at 850 minutes. Iron needs about 300 °C more, and richer smoke. Alumina: only above about 2,000 °C [CRC], never here */
          const k = s.ore === 'malachite' ? arr(0.006, 850, 220000) : s.ore === 'haematite' ? arr(0.004, 1150, 260000) : 0; s.x += (1 - s.x) * (1 - exp(-min(0.05, k) * h));
        }
        if (s.x > 0) s.melted += ((s.T > O.Tm ? 1 : 0) - s.melted) * (1 - exp(-h / 20)); s.t += h; });
      s.metal_g = s.m0 * O.perOre * s.x; s.oxygen_g = s.ore === 'malachite' ? s.metal_g / AW.Cu * AW.O : s.metal_g / AW.Fe * AW.O * 1.5;
      s.state = s.ore === 'bauxite' ? 'rock, no metal' : s.x < 0.15 ? (s.dry > 0.5 && s.ore === 'malachite' ? 'black crumbs' : 'rock') : s.ore === 'haematite' ? 'spongy iron' : s.melted > 0.5 ? 'bead' : 'copper grains'; return s;
    },
    /* what is in the pot + the gases that left = the rock put in */
    audit(s) { const n = s.m0 / ORE[s.ore].M, gas = s.ore === 'malachite' ? n * s.dry * (molar('CO2') + molar('H2O')) : 0; return { massErr: (furnace.solid(s) + gas + s.oxygen_g) / s.m0 - 1 }; },
    /* everything solid or melted in the pot, g */
    solid(s) { const O = ORE[s.ore]; if (s.ore === 'malachite') { const n = s.m0 / O.M, CuO = AW.Cu + AW.O; return n * (1 - s.dry) * O.M + n * s.dry * 2 * CuO - s.oxygen_g; } return s.m0 - (s.ore === 'haematite' ? s.oxygen_g : 0); }
  };
  /* copper with tin. Hardness at 20 and 24 % tin (194, 308 Brinell) [SR: foundry papers]; bulk bronze 60–258 Vickers, wrought iron 30–80 [WP]; the points between, and copper's 40, [EST].
     Liquidus from the copper–tin diagram [CRC]; ordinary bronze about 950 °C [WP]. Cast metal: stretch before breaking rises a little to 4 % then falls; the hard brittle δ phase makes a network by 20 % [SR]. */
  const HB = [[0, 40], [5, 62], [10, 90], [15, 130], [20, 194], [24, 308], [30, 330]], LIQ = [[0, 1085], [5, 1050], [10, 1000], [15, 950], [20, 880], [25.5, 799], [30, 755]], EL = [[0, 40], [4, 42], [7, 25], [10, 14], [13, 7], [16, 3], [20, 0.8], [30, 0.2]];
  const alloy = {
    at(tin) { tin = clamp(tin, 0, 30); const hb = interp(HB, tin), el = interp(EL, tin); return { tin, HB: hb, melts: interp(LIQ, tin), stretch: el, force: hb / 40, snaps: el < 2 }; },   // force: times what pure copper needs before it bends for good
    answer: tin => tin < 1 ? 'same' : tin < 2 || (tin > 15 && tin < 20) ? null : tin <= 15 ? 'harder' : 'snaps',          // null: too near a border, do not ask
    init: tin => ({ tin, deg: 0, broken: false, F: 0, t: 0 }),
    /* o.F: push in units of "bends pure copper". The bar is 5 mm thick: 1° of bend round the former asks for about 0.25 % stretch of its outside */
    step(s, o, dt) { const a = alloy.at(s.tin); s.F = clamp(+o.F || 0, 0, 12); if (!s.broken) { const el = s.F / a.force; const want = el <= 1 ? el * 1.5 : 1.5 + min(88.5, (el - 1) * 60); s.deg = max(s.deg, s.deg + (want - s.deg) * (1 - exp(-dt / 0.5))); const strain = max(0, s.deg - 1.5) * 0.25; if (strain > a.stretch || (a.snaps && s.F > a.force)) s.broken = true; } s.t += dt; return s; }
  };

  /* ============ 3. medicines ============ thread: a skin forms where two liquids meet and is lifted off as a hollow thread */
  const thread = {
    VMAX: 30,
    dia: v => 1.5 * sqrt(10 / clamp(v, 1, 60)),                          // mm, wet: the skin grows at a steady rate, so what is drawn off is thinner the faster it goes (area ∝ 1/speed). 1.5 mm at 10 cm/s [EST]
    init: () => ({ t: 0, len_m: 0, longest: 0, dia: 0, left: 1, snapped: false, pieces: 0, made_g: 0 }),
    /* o.v pulling speed cm/s. Over 30 cm/s the skin cannot keep up and it snaps [EST]; the beaker's liquids give about 1.4 g of nylon */
    step(s, o, dt) { const v = clamp(+o.v || 0, 0, 60); if (s.snapped) { if (v < 1) s.snapped = false; return s; } if (v < 1 || s.left <= 0) return s; if (v > thread.VMAX * (0.5 + 0.5 * sqrt(s.left))) { s.snapped = true; s.pieces++; s.longest = max(s.longest, s.len_m); s.len_m = 0; return s; }
      const d = thread.dia(v), g = min(0.00061 * d * d * v * dt, s.left * 1.4); s.made_g += g; s.left -= g / 1.4; s.len_m += v * dt / 100; s.longest = max(s.longest, s.len_m); s.dia = d; s.t += dt; return s; },
    /* a factory (melt-spun) nylon thread drawn to λ times its length. The force that makes it give way: more than it took to draw it, always. Strength per area grows about as λ^1.7, thickness falls as 1/λ [EST; factories draw 3–5 times, SR] */
    drawn(L) { L = clamp(L, 1, 6); const area = 1 / L, MPa = 50 * pow(L, 1.7); return { L, snapped: L >= 5.8, force: L >= 5.8 ? 0 : pow(L, 0.7), area, MPa: L >= 5.8 ? 0 : MPa, order: clamp((L - 1) / 4, 0, 1) }; },   // force: 1 = the unstretched thread
    answer: L => L >= 5.8 ? 'snapped' : L < 1.05 ? 'same' : 'more'
  };
  const pill = {
    natural: 'C7H6O3', aspirin: 'C9H8O4', salicin: 'C13H18O7',
    match(k) { if (k !== 'aspirin') return { key: 'exactly the same', added: {}, lost: {}, same: true }; const a = count(pill.natural), b = count(pill.aspirin), added = {}; for (const e in b) if (b[e] > (a[e] || 0)) added[e] = b[e] - (a[e] || 0); return { key: 'one piece different', added, same: false }; }   // an H gives way to C2H3O: +2 C, +2 H, +1 O in all
  };

  /* ============ 4. costbenefit ============ days a cucumber keeps [CU]: cool room (12 °C) bare 9, wrapped 15; hot room (29–33 °C) 2 and 5. Water lost [CU]: cool 11.1 % against 0.66 % in 15 days, hot 10.5 % in 4 against 1.1 % in 6 */
  const CUKE = { cool: { bare: 9, wrap: 15, dry: [11.11 / 15, 0.66 / 15] }, hot: { bare: 2, wrap: 5, dry: [10.48 / 4, 1.08 / 6] } }, FILM = 1.93, CUC = 350;   // g of film on a 350 g cucumber [FR]
  const cuke = {
    CUKE, FILM, CUC,
    at(day, o) {
      o = o || {}; const K = CUKE[o.room === 'hot' ? 'hot' : 'cool'], one = w => { const keep = w ? K.wrap : K.bare, bad = day >= keep; return { keeps: keep, good: !bad, water_lost: min(95, day * K.dry[w ? 1 : 0] * (bad ? 1.5 : 1)), mush: clamp((day - keep) / keep, 0, 1), waste_g: (bad ? CUC : 0) + (w ? FILM * (bad || o.eaten ? 1 : 0) : 0) }; };   // food counted as the 350 g that was bought; the film counts once the pack is opened or thrown away
      return { bare: one(false), wrap: one(true) };
    },
    answer(day, o) { const q = cuke.at(day, o), d = q.bare.waste_g - q.wrap.waste_g; return !q.bare.waste_g && !q.wrap.waste_g ? 'neither' : d > 0.5 ? 'bare' : d < -0.5 ? 'wrapped' : 'same'; },
    /* a shop's crates: thrown away at the shop 9.4 % bare, 4.6 % wrapped [FR: Spain to Switzerland, 1 kg of film for 182 kg] */
    shop(n, wrapped) { const lost = n * (wrapped ? 0.046 : 0.094); return { lost, food_g: lost * CUC, film_g: wrapped ? n * FILM : 0 }; },
    /* warming, g CO2e for each cucumber: film 11 g; food saved 55 g [FR: 32 and 157 kg a tonne] — 4.9 times as much saved as spent */
    CO2: { film_g: 32 * 0.35, saved_g: 157 * 0.35 }
  };
  /* where the film ends. Nobody has watched it. lo…hi g left of 1.93: lo from one published estimate for thin polyethylene bags (half gone in about 3.4 years in the sea, 5 on land; Chamas et al. 2020, [SR]), hi: hardly changed */
  const film = (years, where) => { const f = FILM; if (where === 'burn') return { lo: 0, hi: 0, co2_g: f * 44.009 / 14.027, heat_kJ: f * 43, known: true }; if (where === 'recycle') return { lo: 0, hi: 0, kept_g: f, known: true, note: 'becomes something lower-grade' }; const h = where === 'river' ? 3.4 : 5; return { lo: f * pow(0.5, max(0, years) / h), hi: f, known: false, pieces: years < 1 ? 1 : 'more and more, smaller and smaller' }; };

  /* ============ 5. compare ============ [EA] kg CO2e for one month's shopping (483 items), each bag used once; bags needed for it; litres; grams */
  const BAG = {
    thin:   { name: 'thin plastic', from: 'oil', kg: 2.082, bags: 82.14, L: 19.1, g: 8.12, uses: 1, wet: 1, atLeast: 1 },
    paper:  { name: 'paper', from: 'wood', kg: 5.523, bags: 64.98, L: 20.1, g: 55.2, uses: 1, wet: 0.07, atLeast: 3 },                     // wet paper keeps 5–10 % of its strength [WP; SR]
    thick:  { name: 'thick plastic, "bag for life"', from: 'oil', kg: 6.924, bags: 60.68, L: 21.52, g: 34.94, uses: 20, wet: 1, atLeast: 4 },
    cotton: { name: 'cotton', from: 'a plant', kg: 271.533, bags: 45.59, L: 28.65, g: 183.11, uses: 200, wet: 1, atLeast: 131 }
  };
  const HOLDS = 18.5, ORANGE = 0.2, PACK = 0.36;                          // kg: "18 to 19 kg" for all the bags studied [EA]; 200 g; litres of bag taken by each orange [EST]
  const LINER = { none: 2.082, some: 1.578, all: 0.830 };                // thin bags reused as bin liners: none, 40.3 %, all [EA table 6.1]
  const bags = {
    BAG, LINER,
    share: (k, liner) => BAG[k].kg / (liner && LINER[liner] || BAG.thin.kg),   // warming, each used once, against thin plastic for the SAME shopping: 1, 2.65, 3.33, 130.4 → "at least 3, 4, 131 uses"
    each_g: k => BAG[k].kg / BAG[k].bags * 1000,                          // warming of ONE bag, g CO2e: 25, 85, 114, 5956. One cotton bag = 235 thin bags; but it carries 1.8 times as much
    /* warming after some trips, in thin bags used once. uses: trips before each is worn out */
    after(k, trips, uses, liner) { const u = max(1, floor(uses || BAG[k].uses)), n = trips > 0 ? ceil(trips / u - 1e-9) : 0; return { bags: n, warming: n * bags.share(k, k === 'thin' ? 'none' : 'none') * (k === 'thin' && liner ? LINER[liner] / LINER.none : 1) }; },
    answer(trips, uses, liner) { const u = Object.assign({ thin: 1, paper: 1, cotton: 200 }, uses), v = ['thin', 'paper', 'cotton'].map(k => [k, bags.after(k, trips, u[k], liner).warming]).sort((a, b) => a[1] - b[1]); return trips < 1 ? null : v[2][1] / v[0][1] < 1.1 ? 'all about the same' : v[1][1] / v[0][1] < 1.1 ? 'two tie: ' + [v[0][0], v[1][0]].sort().join('+') : v[0][0]; },   // within 10 % counts as a tie: near 131 trips thin and cotton tie, paper does not
    /* first trip at which bag k has added no more than thin bags */
    catches(k, uses, liner) { const u = Object.assign({}, uses); for (let t = 1; t <= 2000; t++) if (bags.after(k, t, u[k]).warming <= bags.after('thin', t, u.thin, liner).warming + 1e-9) return t; return null; },
    fits: k => floor(BAG[k].L / PACK),
    init: k => ({ k, oranges: 0, wet: 0, soak: 0, kg: 0, strength: HOLDS, broken: false, sag: 0, t: 0 }),
    /* o: {add: oranges to put in now, water 0..1 (the can)} */
    step(s, o, dt) { const B = BAG[s.k]; if (!s.broken && o.add) s.oranges = clamp(s.oranges + o.add, 0, bags.fits(s.k)); s.wet = clamp(s.wet + (+o.water || 0) * dt / 5, 0, 1); s.soak += (s.wet - s.soak) * (1 - exp(-dt / 8)); s.strength = HOLDS * (1 - (1 - B.wet) * s.soak); s.kg = s.oranges * ORANGE; if (s.kg > s.strength) { s.broken = true; } s.sag = s.broken ? 0 : tanh(s.kg / s.strength); s.t += dt; return s; }
  };

  root.M7B4 = { RX, balanced, side, count, molar, chain, tower, snip, furnace, alloy, thread, pill, cuke, film, bags };
})(typeof globalThis !== 'undefined' ? globalThis : this);
