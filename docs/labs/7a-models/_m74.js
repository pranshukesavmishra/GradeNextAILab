/* ============================================================
   7A-4 "Molecules and Lattices" — THE MODEL, alone. No drawing, no page, no clock, no unseeded chance.
   Eight blocks: 0 FORMULAS AND SHAPES · 1 SALT · 2 BUILD · 3 ORDER · 4 SIEVE · 5 LATTICE · 6 CARBON · 7 FURNACE.
   Units are in the names: _pm (molecules, as in a3-g7a.js), _nm (lattices, pores), _g, _C, _s. Angles in degrees.
   "estimate" = no published number opened for it; do not quote it to a student as a fact. Everything that has a speed is
   SLOWED OR HURRIED for the stage (a real water molecule folds in about 10⁻¹⁴ s): where things end is science, how long they take is not.
   Opened and read for this file: NIST CCCBDB release 22, experimental geometries (H2O, NH3, CH4, CO2, O2, H2O2, ethanol, dimethyl ether,
   butane, isobutane, benzene, urea, methanol); NIST Chemistry WebBook (boiling, melting points); PubChem (melting, boiling, density);
   Bondi and Rowland radii (Wikipedia "Van der Waals radius"); Rochester "molecular sieves" (Breck 1964 / Sigma AL-143: pores, what goes in, critical
   diameters); Vane 2019, PMC6436640 (kinetic diameters); US patent 6818333 (butanes); IZA database (LTA window 0.41 nm); water.lsbu.ac.uk and
   CMU structure type 102 (ice); Mangan 2017, Icarus (dry ice, density with temperature); AFLOW / WebElements (mercury); Nobel press release
   2010; Nair 2008 (2.3 % a layer); Wikipedia: quartz, halite, salt, diamond, graphite, iron, copper, ice, paraffin wax, lattice constants.
   Quoted from memory (standard; check before printing one as a citation): Shannon ion radii, iron, copper, graphite cells to four figures, quartz
   atom places, Smith 1953 wax cell, bond energies, latent heats, the 0.37 J/m² that holds graphite sheets, isobutane 0.50 nm (Breck 1974), Mohs numbers.
   ============================================================ */
(function () {
  'use strict';
  const M = {};
  const TAU = 2 * Math.PI, DEG = Math.PI / 180, clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const NA = 6.02214076e23, MOLAR_L = 24.055;                      // L of any gas per mole at 20 °C, 1 atm (R·T/p)
  const MASS = { H: 1.008, C: 12.011, N: 14.007, O: 15.999, Cl: 35.45, Na: 22.990, Si: 28.085, Fe: 55.845, Cu: 63.546, Hg: 200.592, Ca: 40.078, K: 39.098, Mn: 54.938, S: 32.06 };   // IUPAC, g/mol
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(a[0], a[1], a[2]), unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  /* turn v about the unit axis k by angle t */
  const turn = (v, k, t) => { const c = Math.cos(t), s = Math.sin(t), d = dot(k, v) * (1 - c), x = cross(k, v); return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d]; };
  /* turn v by the rotation that takes unit a to unit b */
  const swing = (v, a, b) => { const x = cross(a, b), s = len(x), c = dot(a, b); if (s < 1e-9) return c > 0 ? v.slice() : turn(v, unit(cross(a, Math.abs(a[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])), Math.PI); return turn(v, [x[0] / s, x[1] / s, x[2] / s], Math.atan2(s, c)); };
  Object.assign(M, { NA, MASS, MOLAR_L, rng });

  /* ============================================================
     0. FORMULAS — "2 CO(NH2)2" read and counted; small digits may be written as ₂ or as 2
     ============================================================ */
  const plain = s => String(s).replace(/[₀-₉]/g, c => c.charCodeAt(0) - 0x2080);
  const pretty = s => { const m = /^\s*(\d*)\s*(.*)$/.exec(plain(s)); return (m[1] ? m[1] + ' ' : '') + m[2].replace(/\d/g, d => String.fromCharCode(0x2080 + +d)); };
  /* parse(text) → {front, one:{el: n in ONE molecule}, all:{el: n altogether}, atoms, mass_u (one molecule)} or null if it is not a formula */
  function parse(text) {
    const m = /^\s*(\d*)\s*([A-Za-z0-9()]+)\s*$/.exec(plain(text)); if (!m) return null; const s = m[2], front = m[1] === '' ? 1 : +m[1]; let i = 0, bad = false;
    const num = () => { const q = /^\d+/.exec(s.slice(i)); if (!q) return 1; i += q[0].length; if (+q[0] === 0) bad = true; return +q[0]; };
    const group = deep => { const c = {}; while (i < s.length) { if (s[i] === '(') { i++; const g = group(deep + 1); if (s[i] !== ')') bad = true; i++; const n = num(); for (const e in g) c[e] = (c[e] || 0) + g[e] * n; } else if (s[i] === ')') { if (!deep) { bad = true; i++; continue; } return c; }
      else { const q = /^[A-Z][a-z]?/.exec(s.slice(i)); if (!q || !MASS[q[0]]) { bad = true; i++; continue; } i += q[0].length; c[q[0]] = (c[q[0]] || 0) + num(); } } if (deep) bad = true; return c; };
    const one = group(0); if (bad || !Object.keys(one).length) return null; const all = {}; let atoms = 0, mass_u = 0; for (const e in one) { all[e] = one[e] * front; atoms += one[e]; mass_u += one[e] * MASS[e]; }
    return { front, one, all, atoms, total: atoms * front, mass_u, formula: s };
  }
  const molar = f => parse(f).mass_u;                              // g per mole
  /* does every element come out as it went in? sides: ['2 H2','O2'], ['2 H2O'] */
  function balanced(left, right) { const n = {}; for (const f of left) { const c = parse(f).all; for (const e in c) n[e] = (n[e] || 0) + c[e]; } for (const f of right) { const c = parse(f).all; for (const e in c) n[e] = (n[e] || 0) - c[e]; } return Object.keys(n).every(e => n[e] === 0); }
  const EQUATIONS = { salt: [['2 Na', 'Cl2'], ['2 NaCl']], peroxide: [['2 H2O2'], ['2 H2O', 'O2']], burn: [['C', 'O2'], ['CO2']] };
  Object.assign(M, { plain, pretty, parse, molar, balanced, EQUATIONS });

  /* ============================================================
     SHAPES THAT WERE MEASURED — NIST CCCBDB, experimental. Built atom by atom: [element, joined to, length pm, angle to, degrees, twist from, degrees]
     ============================================================ */
  const CH = 109.5, Z = {
    water: ['O', 'H 0 95.8', 'H 0 95.8 1 104.48'], 'carbon dioxide': ['O', 'C 0 116.2', 'O 1 116.2 0 179.999'], oxygen: ['O', 'O 0 120.8'], ammonia: ['N', 'H 0 101.2', 'H 0 101.2 1 106.67', 'H 0 101.2 1 106.67 2 113.99'],
    methane: ['C', 'H 0 108.7', 'H 0 108.7 1 109.471', 'H 0 108.7 1 109.471 2 120', 'H 0 108.7 1 109.471 2 240'], 'hydrogen peroxide': ['O', 'O 0 147.5', 'H 0 95 1 94.8', 'H 1 95 0 94.8 2 119.8'],
    alcohol: ['C', 'C 0 151.2', 'O 1 143.1 0 107.8', 'H 2 97.1 1 105.4 0 180', 'H 0 108.8 1 110.5 2 180', 'H 0 109.8 1 110.5 2 60', 'H 0 109.8 1 110.5 2 300', 'H 1 108.6 0 110.5 2 120', 'H 1 108.6 0 110.5 2 240'],
    'dimethyl ether': ['O', 'C 0 141.1', 'C 0 141.1 1 111.2', 'H 1 108.5 0 107.12 2 180', 'H 1 109.9 0 111.01 2 60.5', 'H 1 109.9 0 111.01 2 299.5', 'H 2 108.5 0 107.12 1 180', 'H 2 109.9 0 111.01 1 60.5', 'H 2 109.9 0 111.01 1 299.5'],
    'butane chain': ['C', 'C 0 153.1', 'C 1 153.1 0 113.8', 'C 2 153.1 1 113.8 0 180', 'H 0 111.7 1 111 2 180', 'H 0 111.7 1 111 2 60', 'H 0 111.7 1 111 2 300', 'H 1 111.7 0 109 2 121.5', 'H 1 111.7 0 109 2 238.5', 'H 2 111.7 3 109 1 121.5', 'H 2 111.7 3 109 1 238.5', 'H 3 111.7 2 111 1 180', 'H 3 111.7 2 111 1 60', 'H 3 111.7 2 111 1 300'],
    'butane branched': ['C', 'C 0 152.5', 'C 0 152.5 1 111.15', 'C 0 152.5 1 111.15 2 124.4', 'H 0 110.8 1 107.7 2 242.2', 'H 1 109.2 0 111.4 4 60', 'H 1 109.2 0 111.4 4 300', 'H 1 110 0 109.4 4 180', 'H 2 109.2 0 111.4 4 60', 'H 2 109.2 0 111.4 4 300', 'H 2 110 0 109.4 4 180', 'H 3 109.2 0 111.4 4 60', 'H 3 109.2 0 111.4 4 300', 'H 3 110 0 109.4 4 180'],
    benzene: ['ring']
  };
  /* some hydrogen angles above that NIST does not list (110.5, 109, 121.5, 107.7) are estimates near 109.5 */
  const _shape = {};
  /* molecule(name) → [[el, x, y, z] …] in pm, centred on the middle of its atoms: the layout A3.MOL uses */
  function molecule(name) {
    if (_shape[name]) return _shape[name]; if (!Z[name]) return null; const P = [];
    if (name === 'benzene') for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; P.push(['C', 139.7 * Math.cos(a), 139.7 * Math.sin(a), 0], ['H', 248.1 * Math.cos(a), 248.1 * Math.sin(a), 0]); }
    else for (const s of Z[name]) {
      const q = s.split(' '), at = i => P[+i].slice(1), r = +q[2]; if (!P.length) { P.push([q[0], 0, 0, 0]); continue; } if (P.length === 1) { P.push([q[0], r, 0, 0]); continue; }
      const b = at(q[1]), c = at(q[3]), u = unit(sub(c, b)), d = q[5] ? at(q[5]) : null, e = d && len(cross(sub(d, c), u)) > 1 ? sub(d, c) : [0, 1, 0], v = unit(sub(e, u.map(x => x * dot(e, u)))), w = turn(v, u.map(x => -x), (q[6] ? +q[6] : 0) * DEG), a = +q[4] * DEG;
      P.push([q[0]].concat([0, 1, 2].map(k => b[k] + r * (Math.cos(a) * u[k] + Math.sin(a) * w[k])))); }
    const m = [1, 2, 3].map(k => P.reduce((s, p) => s + p[k], 0) / P.length); return _shape[name] = P.map(p => [p[0], p[1] - m[0], p[2] - m[1], p[3] - m[2]]);
  }
  const FORMULA = { water: 'H2O', 'carbon dioxide': 'CO2', oxygen: 'O2', ammonia: 'NH3', methane: 'CH4', 'hydrogen peroxide': 'H2O2', alcohol: 'C2H6O', 'dimethyl ether': 'C2H6O', 'butane chain': 'C4H10', 'butane branched': 'C4H10', benzene: 'C6H6' };
  /* bonded length table, pm: single, double, triple. NIST CCCBDB for the pairs above; N–H, N–N, C–N, Cl, triple bonds and the rest from memory (same tables) */
  const BOND = { 'H-H': [74.1], 'H-O': [96], 'H-N': [101.2], 'C-H': [109.5], 'Cl-H': [127.5], 'C-C': [152.6, 133.9, 120.3], 'C-O': [142.5, 116.2, 112.8], 'C-N': [147, 128, 115.6], 'O-O': [147.5, 120.8], 'N-O': [141, 119], 'N-N': [144.6, 124.6, 109.8], 'Cl-Cl': [198.8], 'C-Cl': [177], 'Cl-O': [169], 'Cl-N': [175] };
  const pair = (a, b) => a < b ? a + '-' + b : b + '-' + a, bondLength = (a, b, order) => { const t = BOND[pair(a, b)]; return t[Math.min(order || 1, t.length) - 1]; };
  /* how much room an atom takes, pm: Bondi 1964 (van der Waals), hydrogen 110 as revised by Rowland & Taylor 1996 (Bondi: 120): the same set as A3.EL; ions in salt: Shannon 1976, six neighbours */
  const VDW = { H: 110, C: 170, N: 155, O: 152, Cl: 175, S: 180, Cu: 140 }, ION = { Na: 102, Cl: 181 };
  Object.assign(M, { molecule, FORMULA, BOND, bondLength, VDW, ION });

  /* ============================================================
     1. SALT — sodium burned in chlorine; what a tool can and cannot part
     2 Na + Cl₂ → 2 NaCl, 411 kJ for each mole of salt (memory). A one-litre jar holds 2.95 g of chlorine at 20 °C.
     Speed: as the hot metal's surface and the square root of the gas left (so that the fire ends): estimate, set so that all is over, smoke down, in 23 to 30 s.
     ============================================================ */
  const JAR_CL2 = 2 * MASS.Cl / MOLAR_L;                           // g in one litre
  const share = MASS.Na / (MASS.Na + MASS.Cl);                     // 39.3 % of salt is sodium
  function saltPlan(na_g, jars) { const cl = JAR_CL2 * (jars == null ? 1 : jars), can = na_g / MASS.Na, gas = cl / MASS.Cl, n = Math.min(can, gas); return { salt_g: n * (MASS.Na + MASS.Cl), sodiumLeft_g: (can - n) * MASS.Na, chlorineLeft_g: (gas - n) * MASS.Cl, sodiumForAll_g: gas * MASS.Na, limits: Math.abs(can / gas - 1) < 0.01 ? 'neither' : can < gas ? 'sodium' : 'chlorine', heat_kJ: n * 411 }; }
  /* S.na, S.cl, S.salt in g; smoke = salt still hanging in the gas; green = share of the chlorine left; glare 0–1 */
  const burnSaltNew = o => { o = Object.assign({ na_g: 1.9, hot: true, jars: 1 }, o); return { na0: o.na_g, cl0: JAR_CL2 * o.jars, hot: !!o.hot, na: o.na_g, cl: JAR_CL2 * o.jars, salt: 0, smoke: 0, green: 1, glare: 0, t: 0, done: false, burnt: false }; };
  function burnSaltStep(S, dt) {
    dt = Math.min(dt, 0.1); S.t += dt; const lim = S.hot ? Infinity : 0.004 * S.na0, used = S.na0 - S.na; let rate = 0;
    if (S.na > 0 && S.cl > 0 && used < lim) { const m = S.na / 1.9, c = S.cl / JAR_CL2; rate = S.hot ? 0.32 * Math.max(0.12, Math.pow(m, 2 / 3) * Math.sqrt(c)) : 0.0008; }   // g of sodium a second; cold: a dull skin only, 0.4 % (estimate)
    let d = Math.min(rate * dt, S.na, S.cl * MASS.Na / MASS.Cl, lim - used); if (d < 0) d = 0; S.na -= d; S.cl -= d * MASS.Cl / MASS.Na; const made = d / share; S.salt += made; if (S.na < 1e-9) S.na = 0; if (S.cl < 1e-9) S.cl = 0;
    S.smoke += S.hot ? made : 0; S.smoke *= Math.exp(-dt / 5); S.green = S.cl / S.cl0; S.glare = S.hot ? clamp(rate / 0.32, 0, 1) * (d > 0 ? 1 : 0) : 0;
    S.burnt = S.na === 0 || S.cl === 0; S.done = S.hot ? S.burnt && S.smoke < 0.02 * S.salt : used >= lim * 0.999; return S;
  }
  const saltMass = S => S.na + S.cl + S.salt;                      // the balance: never changes
  /* the jars on the bench. dive = what the lens shows; kinds of atom; parts = things that lie side by side, each unchanged */
  const JARS = {
    sodium: { kind: 'element', atoms: ['Na'], parts: ['sodium'], dive: 'one kind of atom, side by side in a grid' }, chlorine: { kind: 'element', atoms: ['Cl'], parts: ['chlorine'], dive: 'atoms in pairs, all one kind' },
    oxygen: { kind: 'element', atoms: ['O'], parts: ['oxygen'], dive: 'atoms in pairs, all one kind' }, salt: { kind: 'compound', atoms: ['Na', 'Cl'], parts: ['salt'], dive: 'two kinds of atom, joined in one regular grid' },
    water: { kind: 'compound', atoms: ['H', 'O'], parts: ['water'], dive: 'every molecule alike: two hydrogens joined to one oxygen' }, 'salt + sand': { kind: 'mixture', atoms: ['Na', 'Cl', 'Si', 'O'], parts: ['salt', 'sand'], dive: 'grains of salt beside grains of sand' },
    'salt water': { kind: 'mixture', atoms: ['Na', 'Cl', 'H', 'O'], parts: ['salt', 'water'], dive: 'water molecules, with sodium and chlorine ions among them' }, air: { kind: 'mixture', atoms: ['N', 'O', 'Ar'], parts: ['nitrogen', 'oxygen', 'argon', 'carbon dioxide', 'water vapour'], dive: 'several kinds of molecule, none joined to another' }
  };
  const AIR = { nitrogen: 78.08, oxygen: 20.95, argon: 0.93, 'carbon dioxide': 0.043 };   // % by volume, dry (memory)
  /* stamp(jar, kind) → right or not, and the thing in the jar that says so */
  function stamp(jar, kind) { const j = JARS[jar]; if (kind === j.kind) return { ok: true, says: j.dive }; const says = j.kind === 'mixture' ? 'two or more things lie side by side here: ' + j.parts.slice(0, 2).join(' and ') + ', each unchanged' : kind === 'mixture' ? 'only one substance is here: ' + j.dive : j.kind === 'element' ? 'there is only one kind of atom here' : 'there are two kinds of atom here, joined'; return { ok: false, says }; }
  const DISSOLVES = 36;                                            // g of salt in 100 g of water, 20–25 °C (Wikipedia, 360 g/L)
  const TOOLS = ['grind', 'sieve', 'magnet', 'water + filter', 'dry'];
  /* tool on a sample {salt_g, sand_g, water_g}: what lies in each dish afterwards. parted = two different things in two dishes. No gentle tool parts salt into sodium and chlorine. */
  function useTool(tool, s) {
    s = Object.assign({ salt_g: 0, sand_g: 0, water_g: 0 }, s); const out = { dishes: [s], parted: false, says: 'finer grains, the same stuff' };
    if (tool === 'grind') out.says = s.salt_g && s.sand_g ? 'finer salt and finer sand, still two kinds of grain' : 'only finer ' + (s.salt_g ? 'salt' : 'sand');
    else if (tool === 'sieve') out.says = 'every grain that fits falls through, whatever it is made of'; else if (tool === 'magnet') out.says = 'nothing jumps to it';
    else if (tool === 'water + filter') { const w = s.water_g || 100, d = Math.min(s.salt_g, DISSOLVES / 100 * w); out.dishes = [{ salt_g: s.salt_g - d, sand_g: s.sand_g, water_g: 0, where: 'filter' }, { salt_g: d, sand_g: 0, water_g: w, where: 'jug' }]; out.parted = s.sand_g > 0 && d > 0; out.clean = s.salt_g - d < 1e-9; out.says = out.parted ? 'the sand stays in the paper; the salt goes through with the water' : s.sand_g ? 'the sand stays in the paper' : 'all of it goes through: still salt, in water'; }
    else if (tool === 'dry') { out.dishes = [{ salt_g: s.salt_g, sand_g: s.sand_g, water_g: 0, where: 'dish' }, { salt_g: 0, sand_g: 0, water_g: s.water_g, where: 'cold glass' }]; out.parted = s.water_g > 0 && s.salt_g + s.sand_g > 0; out.says = s.water_g ? 'the water leaves; ' + (s.salt_g ? 'white salt' : 'the solid') + ' stays, and it is still ' + (s.salt_g ? 'salt' : 'sand') : 'nothing to dry off'; }
    return out;
  }
  Object.assign(M, { JAR_CL2, saltPlan, burnSaltNew, burnSaltStep, saltMass, JARS, AIR, stamp, TOOLS, useTool, DISSOLVES });

  /* ============================================================
     2. BUILD — atoms with a fixed number of arms, and the push between electron pairs that gives a molecule its shape
     The push. Round each atom the joined pairs, the unshared pairs and the free arms are points on a ball; every two push with strength
     (weight × weight)/distance⁹. A joined hydrogen weighs 1. ONE number was fitted: an unshared pair weighs 1.6, from the 104.5° of water.
     With it ammonia comes out at 106.8° (measured 106.67°), and methane, carbon dioxide by symmetry. Two more set the pull of a neighbour:
     carbon 1.4 (branched butane), oxygen 0.6 (alcohol, 107.8°). The other weights are estimates. These numbers make the right shapes;
     they are not forces that anyone measured, and the real reason (quantum mechanics) is not in here.
     ============================================================ */
  const ARMS = { H: 1, O: 2, N: 3, C: 4, Cl: 1 }, PAIRS = { H: 0, O: 2, N: 1, C: 0, Cl: 3 };   // arms, and unshared pairs when every arm is used
  const PUSH = { pair: 1.598, free: 1, H: 1, C: 1.4, O: 0.6, N: 0.9, Cl: 0.9, double: 1.35, power: 9 };
  const CARDS = ['H2O', 'O2', 'NH3', 'CH4', 'CO2', 'H2O2', 'C2H6O', 'C4H10'];
  /* flat, as on paper: where the arms point before you let go */
  const PAPER = { H: [180], O: [180, 0], N: [180, 0, 270], C: [180, 0, 90, 270], Cl: [180] };
  const buildNew = o => { o = o || {}; const p = o.card ? parse(o.card) : null; return { card: o.card || null, want: p ? p.one : null, atoms: [], bonds: [], free: false, lobes: true, t: 0, still: 0, speed: 0, r: rng(o.seed || 1), hold: null }; };
  const vecOf = a => [Math.cos(a * DEG), Math.sin(a * DEG), 0];
  /* add(S, 'O', x, y, z) → index, or −1 if the card has no such atom left */
  function add(S, el, x, y, z) {
    if (!ARMS[el]) return -1; if (S.want && S.atoms.filter(a => a.el === el).length >= (S.want[el] || 0)) return -1;
    const a = { el, x: x || 0, y: y || 0, z: z || 0, vx: 0, vy: 0, vz: 0, d: [] }; for (const g of PAPER[el]) a.d.push({ kind: 'free', u: vecOf(g), b: -1 }); for (let i = 0; i < PAIRS[el]; i++) { const g = PAIRS[el] === 3 ? vecOf([0, 90, 270][i]) : PAIRS[el] === 2 ? vecOf([90, 270][i]) : vecOf(90); a.d.push({ kind: 'pair', u: g, b: -1 }); }
    S.atoms.push(a); S.still = 0; return S.atoms.length - 1;
  }
  const spare = (S, i) => S.atoms[i].d.reduce((n, d) => n + (d.kind === 'free' ? 1 : 0), 0), freeArms = S => S.atoms.reduce((n, a, i) => n + spare(S, i), 0);
  const bondOf = (S, i, j) => S.bonds.findIndex(b => (b.a === i && b.b === j) || (b.a === j && b.b === i));
  function piece(S, i) { const seen = [i]; for (let k = 0; k < seen.length; k++) for (const b of S.bonds) { const o = b.a === seen[k] ? b.b : b.b === seen[k] ? b.a : -1; if (o >= 0 && !seen.includes(o)) seen.push(o); } return seen; }
  const pos = a => [a.x, a.y, a.z], put = (a, p) => { a.x = p[0]; a.y = p[1]; a.z = p[2]; };
  /* join(S, i, j, {place}) — arm to arm. Joining the same two again uses a second arm on each: a double tie. place (default true): the piece that holds j swings
     round so that arm meets arm, at the true distance; false: both stay where the hand put them. arm: which free arm of i (its place in atoms[i].d) */
  function join(S, i, j, o) {
    o = Object.assign({ place: true }, o); if (i === j || !S.atoms[i] || !S.atoms[j]) return { ok: false, why: 'two atoms are needed' }; const A = S.atoms[i], B = S.atoms[j];
    if (!spare(S, i)) return { ok: false, why: A.el + ' has no free arm' }; if (!spare(S, j)) return { ok: false, why: B.el + ' has no free arm' };
    const k = bondOf(S, i, j), ab = unit(sub(pos(B), pos(A))), near = (X, u) => X.d.reduce((m, d) => d.kind === 'free' && (!m || dot(d.u, u) > dot(m.d.u, u)) ? { d } : m, null).d; S.still = 0;
    if (k >= 0) { const b = S.bonds[k]; if (b.order >= 3) return { ok: false, why: 'no more than three arms between two atoms' }; A.d.splice(A.d.indexOf(near(A, ab)), 1); B.d.splice(B.d.indexOf(near(B, ab.map(x => -x))), 1); b.order++; return { ok: true, order: b.order, bond: k }; }
    const P = piece(S, i), da = o.arm != null && A.d[o.arm] && A.d[o.arm].kind === 'free' ? A.d[o.arm] : near(A, ab); let db;
    if (o.place && !P.includes(j)) { db = B.d.find(d => d.kind === 'free'); const to = da.u.map(x => -x), r = bondLength(A.el, B.el, 1), c = pos(B), from = db.u.slice(), n = [0, 1, 2].map(q => pos(A)[q] + da.u[q] * r);
      const flat = Math.abs(from[2]) + Math.abs(to[2]) < 1e-6, g = flat ? Math.atan2(from[0] * to[1] - from[1] * to[0], from[0] * to[0] + from[1] * to[1]) : 0, R = v => flat ? turn(v, [0, 0, 1], g) : swing(v, from, to);
      for (const q of piece(S, j)) { const X = S.atoms[q], v = R(sub(pos(X), c)); put(X, [n[0] + v[0], n[1] + v[1], n[2] + v[2]]); for (const d of X.d) d.u = R(d.u); } } else db = near(B, ab.map(x => -x));
    S.bonds.push({ a: i, b: j, order: 1 }); da.kind = db.kind = 'bond'; da.b = db.b = S.bonds.length - 1; return { ok: true, order: 1, bond: S.bonds.length - 1 };
  }
  /* unjoin(S, i, j) — takes the whole tie apart: every arm it used is free again */
  function unjoin(S, i, j) { const k = bondOf(S, i, j); if (k < 0) return false; const b = S.bonds[k]; for (const q of [b.a, b.b]) { const X = S.atoms[q], d = X.d.find(d => d.kind === 'bond' && d.b === k); d.kind = 'free'; d.b = -1; for (let n = 1; n < b.order; n++) { const s = turn(d.u, unit(cross(d.u, Math.abs(d.u[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), 0.7 * n); X.d.push({ kind: 'free', u: s, b: -1 }); } }
    S.bonds.splice(k, 1); for (const X of S.atoms) for (const d of X.d) if (d.b > k) d.b--; S.still = 0; return true; }
  /* the nearest atom whose free arm could meet atom i's, within reach_pm (not one of its own piece) → index or −1 */
  function snatch(S, i, reach_pm) { if (!spare(S, i)) return -1; const P = piece(S, i); let best = -1, r = reach_pm || 220; S.atoms.forEach((a, j) => { if (P.includes(j) || !spare(S, j)) return; const d = len(sub(pos(a), pos(S.atoms[i]))); if (d < r) { r = d; best = j; } }); return best; }
  /* let go: the shape is no longer held flat. A tiny seeded shake breaks a perfect balance (a pencil on its point must fall some way) */
  function letGo(S) { S.free = true; S.still = 0; for (const a of S.atoms) { a.x += (S.r() - 0.5) * 2; a.y += (S.r() - 0.5) * 2; a.z += (S.r() - 0.5) * 6; for (const d of a.d) if (d.kind !== 'bond') d.u = unit([d.u[0] + (S.r() - 0.5) * 0.06, d.u[1] + (S.r() - 0.5) * 0.06, d.u[2] + (S.r() - 0.5) * 0.06]); } }
  /* one small step. Inside: lengths in units of 100 pm. The springs are soft and the friction thick so that a fold takes about two seconds (estimate) */
  const SUB = 1 / 240, KL = 900, KP = 300, KT = 0.8, KN = 14, RUB = 2.6, GAIN = [0, 0, 26, 4.5, 1];
  const heavy = el => el === 'H' ? 1 : 1.8;
  function forces(S, F) {
    const A = S.atoms, n = A.length, f = (i, v, s) => { F[i][0] += v[0] * s; F[i][1] += v[1] * s; F[i][2] += v[2] * s; }; for (let i = 0; i < n; i++) F[i][0] = F[i][1] = F[i][2] = 0;
    const near = S._near && S._nb === S.bonds.length + ':' + n ? S._near : links(S);
    for (const b of S.bonds) { const a = A[b.a], c = A[b.b], v = [(c.x - a.x) / 100, (c.y - a.y) / 100, (c.z - a.z) / 100], r = len(v) || 1e-6, u = [v[0] / r, v[1] / r, v[2] / r], g = KL * (r - bondLength(a.el, c.el, b.order) / 100); f(b.a, u, g); f(b.b, u, -g); b._u = u; b._r = r; }
    if (S.lobes) for (let i = 0; i < n; i++) {                     // the pairs round atom i push each other apart
      const a = A[i], D = a.d, m = D.length; if (m < 2) continue; for (const d of D) { if (d.kind === 'bond') { const b = S.bonds[d.b], s = b.a === i ? 1 : -1; d.u[0] = b._u[0] * s; d.u[1] = b._u[1] * s; d.u[2] = b._u[2] * s; d.w = PUSH[A[b.a === i ? b.b : b.a].el] * (b.order > 1 ? PUSH.double / PUSH[A[b.a === i ? b.b : b.a].el] : 1); } else d.w = d.kind === 'pair' ? (a._soft ? 0.15 : PUSH.pair) : PUSH.free; if (!d.g) d.g = [0, 0, 0]; d.g[0] = d.g[1] = d.g[2] = 0; }
      const K = KP * (GAIN[m] || 1);
      for (let p = 0; p < m; p++) for (let q = p + 1; q < m; q++) { const P = D[p], Q = D[q], x = P.u[0] - Q.u[0], y = P.u[1] - Q.u[1], z = P.u[2] - Q.u[2], r2 = Math.max(x * x + y * y + z * z, 0.35), k = K * P.w * Q.w / (r2 * r2 * r2 * r2 * r2 * Math.sqrt(r2)); P.g[0] += k * x; P.g[1] += k * y; P.g[2] += k * z; Q.g[0] -= k * x; Q.g[1] -= k * y; Q.g[2] -= k * z; }
      for (const d of D) { const t = dot(d.g, d.u), g = [d.g[0] - t * d.u[0], d.g[1] - t * d.u[1], d.g[2] - t * d.u[2]]; if (d.kind === 'bond') { const b = S.bonds[d.b], j = b.a === i ? b.b : b.a; f(j, g, 1 / b._r); f(i, g, -1 / b._r); } else d.g = g; }
    }
    if (S.lobes) for (const q of S._twist) {                       // the twist about a tie: hydrogens of neighbours stand in each other's gaps; O–O and N–N their own angle; double ties flat
      const [i, j, k, l, kind, w] = q, p = x => [A[x].x / 100, A[x].y / 100, A[x].z / 100], b1 = sub(p(j), p(i)), b2 = sub(p(k), p(j)), b3 = sub(p(l), p(k)), n1 = cross(b1, b2), n2 = cross(b2, b3), s1 = dot(n1, n1), s2 = dot(n2, n2), L = len(b2); if (s1 < 1e-3 || s2 < 1e-3) continue; const tame = Math.min(1, 2 * s1 / (dot(b1, b1) * L * L)) * Math.min(1, 2 * s2 / (dot(b3, b3) * L * L));
      const ph = Math.atan2(L * dot(b1, n2), dot(n1, n2)), dV = tame * w * KT * (kind === 3 ? -3 * Math.sin(3 * ph) : kind === 2 ? 8 * Math.sin(2 * ph) : 2.5 * Math.sin(Math.abs(ph) - kind * DEG) * (ph < 0 ? -1 : 1));
      const fi = n1.map(x => x * dV * L / s1), fl = n2.map(x => -x * dV * L / s2), t1 = dot(b1, b2) / (L * L), t2 = dot(b3, b2) / (L * L), sv = [0, 1, 2].map(x => -t1 * fi[x] + t2 * fl[x]); f(i, fi, 1); f(l, fl, 1); f(j, [0, 1, 2].map(x => -fi[x] + sv[x]), 1); f(k, [0, 1, 2].map(x => -fl[x] - sv[x]), 1);
    }
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { if (near[i * n + j]) continue; const v = [(A[j].x - A[i].x) / 100, (A[j].y - A[i].y) / 100, (A[j].z - A[i].z) / 100], r = len(v) || 1e-6, r0 = 0.0094 * (VDW[A[i].el] + VDW[A[j].el]); if (r < r0) { const g = KN * (r0 - r) / r; f(i, v, -g); f(j, v, g); } }
  }
  /* what is joined to what, two steps out, and the list of twists: worked out again only when a tie changes */
  function links(S) {
    const n = S.atoms.length, N = new Array(n * n).fill(0), J = S.atoms.map(() => []); for (const b of S.bonds) { J[b.a].push(b.b); J[b.b].push(b.a); }
    for (let i = 0; i < n; i++) for (const j of J[i]) { N[i * n + j] = 1; for (const k of J[j]) if (k !== i) N[i * n + k] = 2; } S._twist = []; const dbl = i => S.bonds.some(b => (b.a === i || b.b === i) && b.order > 1);
    S.atoms.forEach((a, i) => { a._soft = a.el === 'N' && !dbl(i) && J[i].some(j => S.atoms[j].el === 'C' && dbl(j)); });   // the pair on a nitrogen beside C=O spreads over both: nearly flat, as in urea
    for (const b of S.bonds) { const I = J[b.a].filter(x => x !== b.b), L = J[b.b].filter(x => x !== b.a), e = pair(S.atoms[b.a].el, S.atoms[b.b].el), kind = b.order === 2 || S.atoms[b.a]._soft || S.atoms[b.b]._soft ? 2 : b.order === 3 ? 0 : e === 'O-O' ? 115 : e === 'N-N' ? 90 : 3; if (kind) for (const i of I) for (const l of L) if (i !== l) S._twist.push([i, b.a, b.b, l, kind, 1 / Math.max(1, Math.min(I.length, L.length))]); }
    S._near = N; S._nb = S.bonds.length + ':' + n; return N;
  }
  M.relink = S => { S._nb = null; };
  /* buildStep(S, dt) — nothing moves until letGo(S). S.hold = {i, x, y, z}: the hand pulls atom i there (pm); a list of them = several fingers. One finger on a loose molecule drags and turns it; to BEND it hold two atoms. S.lobes = false: the push is off, the shape goes slack.
     S.speed pm/s of the fastest atom; S.still = seconds at rest */
  function buildStep(S, dt) {
    dt = clamp(dt, 0, 0.05); S.t += dt; if (!S.free || !S.atoms.length) return S; const A = S.atoms; if (!S._F || S._F.length !== A.length) S._F = A.map(() => [0, 0, 0]); if (S._nb !== S.bonds.length + ':' + A.length || S._o !== S.bonds.reduce((s, b) => s * 4 + b.order, 0) % 1e9) { S._o = S.bonds.reduce((s, b) => s * 4 + b.order, 0) % 1e9; links(S); }
    const k = Math.max(1, Math.round(dt / SUB)), h = dt / k; let top = 0;
    for (let q = 0; q < k; q++) { forces(S, S._F); for (const w of S.hold ? [].concat(S.hold) : []) { const a = A[w.i], v = [(w.x - a.x) / 100, (w.y - a.y) / 100, (w.z - a.z) / 100], l = len(v), g = Math.min(200 * l, 120) / (l || 1); for (let x = 0; x < 3; x++) S._F[w.i][x] += v[x] * g; }
      top = 0; for (let i = 0; i < A.length; i++) { const a = A[i], m = heavy(a.el), e = Math.exp(-RUB * h), F = S._F[i]; a.vx = (a.vx + F[0] / m * h) * e; a.vy = (a.vy + F[1] / m * h) * e; a.vz = (a.vz + F[2] / m * h) * e; const s = Math.hypot(a.vx, a.vy, a.vz); if (s > 12) { a.vx *= 12 / s; a.vy *= 12 / s; a.vz *= 12 / s; } a.x += a.vx * h * 100; a.y += a.vy * h * 100; a.z += a.vz * h * 100; top = Math.max(top, s);
        for (const d of a.d) if (d.kind !== 'bond' && d.g && S.lobes) { const s = Math.min(h * 0.5, 0.05 / (len(d.g) || 1)); d.u = unit([d.u[0] + d.g[0] * s, d.u[1] + d.g[1] * s, d.u[2] + d.g[2] * s]); } } }
    S.speed = top * 100; S.still = S.speed < 1 && !S.hold ? S.still + dt : 0; return S;
  }
  /* atoms never stand still. Offsets for the PICTURE only (pm), so that a ruler or protractor laid on the model reads a steady number: H 7 pm, others 4 (estimate, about the real tremble at rest) */
  const tremble = (S, i, t) => { const a = S.atoms[i].el === 'H' ? 7 : 4; return [0, 1, 2].map(k => a * 0.58 * (Math.sin(t * (3.1 + 0.7 * k) + i * 2.4 + k) + Math.sin(t * (4.7 - 0.6 * k) + i * 1.7 + 2 * k))); };
  const angle = (S, i, j, k) => { const a = sub(pos(S.atoms[i]), pos(S.atoms[j])), b = sub(pos(S.atoms[k]), pos(S.atoms[j])); return Math.atan2(len(cross(a, b)), dot(a, b)) / DEG; };
  const distance = (S, i, j) => len(sub(pos(S.atoms[i]), pos(S.atoms[j])));
  const twist = (S, i, j, k, l) => { const p = x => pos(S.atoms[x]), b1 = sub(p(j), p(i)), b2 = sub(p(k), p(j)), b3 = sub(p(l), p(k)), n1 = cross(b1, b2), n2 = cross(b2, b3); return Math.atan2(len(b2) * dot(b1, n2), dot(n1, n2)) / DEG; };
  const joined = (S, i) => S.bonds.filter(b => b.a === i || b.b === i).map(b => b.a === i ? b.b : b.a);
  /* every angle at atom i, degrees */
  const anglesAt = (S, i) => { const J = joined(S, i), o = []; for (let a = 0; a < J.length; a++) for (let b = a + 1; b < J.length; b++) o.push(angle(S, J[a], i, J[b])); return o; };
  /* --- what is it called? A molecule is known by what is joined to what, not by how it lies --- */
  function keyOf(els, bonds) {                                     // els: ['C','C','O', …], bonds: [[i, j, order] …] → the same text for the same molecule, however it was built
    const n = els.length, J = els.map(() => []); for (const [a, b, o] of bonds) { J[a].push([b, o]); J[b].push([a, o]); } let L = els.slice(); const h = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619); return (x >>> 0).toString(36); };
    for (let q = 0; q < Math.min(n, 10); q++) L = L.map((l, i) => h(els[i] + l + J[i].map(([j, o]) => o + L[j]).sort().join(','))); return L.sort().join('.');
  }
  const hill = c => ['C', 'H'].concat(Object.keys(c).filter(e => e !== 'C' && e !== 'H').sort()).filter(e => c[e]).map(e => e + (c[e] > 1 ? c[e] : '')).join('');
  /* 'C C O|0-1 1-2': heavy atoms and ties; hydrogens fill the arms that are left */
  function graph(s) { const [a, t] = s.split('|'), els = a.split(' '), arms = els.map(e => ARMS[e]), B = []; for (const q of (t || '').split(' ').filter(Boolean)) { const m = /^(\d+)([-=#])(\d+)$/.exec(q), o = '-=#'.indexOf(m[2]) + 1; B.push([+m[1], +m[3], o]); arms[+m[1]] -= o; arms[+m[3]] -= o; } const n = els.length; for (let i = 0; i < n; i++) for (let k = 0; k < arms[i]; k++) { B.push([i, els.length, 1]); els.push('H'); } return { els, bonds: B }; }
  /* name, usual formula, heavy-atom graph, boils °C (null: see note), what it is. Boiling points: water, peroxide, carbon dioxide, ethanol, dimethyl ether, butane, isobutane, benzene from NIST WebBook or PubChem; the rest from memory (CRC) */
  const KNOWN = [
    ['water', 'H2O', 'O', 100, 'the liquid you drink'], ['hydrogen peroxide', 'H2O2', 'O O|0-1', 150.2, 'a liquid that bleaches; the pharmacy sells 3 % of it in water'], ['oxygen', 'O2', 'O O|0=1', -183, 'the gas you breathe in'], ['hydrogen', 'H2', 'H H|0-1', -252.9, 'the lightest gas; it burns'],
    ['nitrogen', 'N2', 'N N|0#1', -195.8, 'most of the air'], ['chlorine', 'Cl2', 'Cl Cl|0-1', -34, 'a green poison gas'], ['hydrogen chloride', 'HCl', 'Cl', -85, 'a sharp gas; in water it is an acid'], ['ammonia', 'NH3', 'N', -33.3, 'a sharp-smelling gas, used to make fertiliser'],
    ['methane', 'CH4', 'C', -161.5, 'the gas in a gas cooker'], ['carbon dioxide', 'CO2', 'C O O|0=1 0=2', -78.5, 'the gas in fizzy drinks; frozen, it turns straight to gas'], ['ethanol', 'C2H6O', 'C C O|0-1 1-2', 78.2, 'alcohol: a liquid that burns'], ['dimethyl ether', 'C2H6O', 'C O C|0-1 1-2', -24.8, 'a gas, used in spray cans'],
    ['butane', 'C4H10', 'C C C C|0-1 1-2 2-3', -0.5, 'lighter gas: a chain'], ['isobutane', 'C4H10', 'C C C C|0-1 0-2 0-3', -11.7, 'fridge gas: a branch'], ['ethane', 'C2H6', 'C C|0-1', -88.6, 'a gas that burns'], ['propane', 'C3H8', 'C C C|0-1 1-2', -42.1, 'camping gas'], ['methanol', 'CH4O', 'C O|0-1', 64.7, 'a poisonous alcohol'],
    ['ethene', 'C2H4', 'C C|0=1', -103.7, 'a gas; ripening fruit gives it off'], ['ethyne', 'C2H2', 'C C|0#1', -84, 'welding gas'], ['formaldehyde', 'CH2O', 'C O|0=1', -19, 'a poison gas'], ['hydrazine', 'N2H4', 'N N|0-1', 113.5, 'a rocket fuel; poisonous'], ['hydrogen cyanide', 'CHN', 'C N|0#1', 26, 'a deadly poison'],
    ['urea', 'CO(NH2)2', 'C O N N|0=1 0-2 0-3', null, 'a white solid, a fertiliser; it breaks up before it boils'], ['chloromethane', 'CH3Cl', 'C Cl|0-1', -24, 'a gas'], ['chloroform', 'CHCl3', 'C Cl Cl Cl|0-1 0-2 0-3', 61.2, 'a heavy liquid; breathing it puts you to sleep, and is harmful'], ['formic acid', 'CH2O2', 'C O O|0=1 0-2', 100.8, 'the sting of ants'],
    ['acetic acid', 'C2H4O2', 'C C O O|0-1 1=2 1-3', 118, 'the sour in vinegar'], ['methylamine', 'CH5N', 'C N|0-1', -6.3, 'a gas that smells of fish'], ['benzene', 'C6H6', 'C C C C C C|0=1 1-2 2=3 3-4 4=5 5-0', 80.1, 'a poisonous liquid: a ring'], ['hypochlorous acid', 'HClO', 'O Cl|0-1', null, 'only known in water, where it kills germs'], ['hydrogen trioxide', 'H2O3', 'O O O|0-1 1-2', null, 'made in a cold lab; in water it soon falls apart']
  ].map(k => { const g = graph(k[2]); return { name: k[0], formula: k[1], graph: k[2], key: keyOf(g.els, g.bonds), boils_C: k[3], what: k[4] }; });
  const KEYS = {}; for (const k of KNOWN) KEYS[k.key] = k;
  const stateAt = (b, T) => b == null ? '' : T > b ? 'gas' : 'liquid';
  /* look(S) → where the building stands: placed, of, arms free, pieces, formula so far, full (every arm used, one piece), complete (and it is the card), atRest, and the name if it has one */
  function look(S) {
    const c = {}; for (const a of S.atoms) c[a.el] = (c[a.el] || 0) + 1; const f = freeArms(S); let pieces = 0; const seen = {}; S.atoms.forEach((a, i) => { if (seen[i]) return; pieces++; for (const j of piece(S, i)) seen[j] = 1; }); const full = S.atoms.length > 1 && f === 0 && pieces === 1, k = full ? KEYS[keyOf(S.atoms.map(a => a.el), S.bonds.map(b => [b.a, b.b, b.order]))] : null;
    const of = S.want ? Object.values(S.want).reduce((a, b) => a + b, 0) : null; return { placed: S.atoms.length, of, free: f, pieces, formula: hill(c), full, complete: full && (of == null || S.atoms.length === of), atRest: S.free && S.still > 0.4, name: k ? k.name : null, known: !!k, what: k ? k.what : full ? 'the arms allow it, but no bottle of it stands on this shelf' : null, boils_C: k ? k.boils_C : null, at20C: k ? stateAt(k.boils_C, 20) : null };
  }
  /* isomers(formula) → every molecule the arms rule allows with exactly these atoms, up to 6 atoms besides hydrogen: [{key, name, bonds, els}] */
  const _iso = {};
  function isomers(f) {
    if (_iso[f]) return _iso[f]; const c = parse(f).one, H = c.H || 0, X = []; for (const e of ['C', 'N', 'O', 'Cl']) for (let i = 0; i < (c[e] || 0); i++) X.push(e); if (X.length > 6) return null; const out = {}, n = X.length;
    if (!n) { if (H === 2) { const g = graph('H H|0-1'); out[keyOf(g.els, g.bonds)] = g; } } else {
      const P = [], left = X.map(e => ARMS[e]); let need = left.reduce((a, b) => a + b, 0) - H; if (need >= 0 && need % 2 === 0) { need /= 2; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) P.push([i, j]); const B = [];
        const go = (p, m) => { if (m === 0) { const g = [0]; for (let k = 0; k < g.length; k++) for (const [a, b] of B) { const o = a === g[k] ? b : b === g[k] ? a : -1; if (o >= 0 && !g.includes(o)) g.push(o); } if (g.length < n) return; const els = X.slice(), bonds = B.map(b => b.slice()); left.forEach((r, i) => { for (let q = 0; q < r; q++) { bonds.push([i, els.length, 1]); els.push('H'); } }); const k = keyOf(els, bonds); if (!out[k]) out[k] = { els, bonds }; return; }
          if (p >= P.length) return; const [i, j] = P[p]; go(p + 1, m); for (let o = 1; o <= Math.min(3, m, left[i], left[j]); o++) { left[i] -= o; left[j] -= o; B.push([i, j, o]); go(p + 1, m - o); B.pop(); left[i] += o; left[j] += o; } }; go(0, need); } }
    return _iso[f] = Object.keys(out).map(k => ({ key: k, name: KEYS[k] ? KEYS[k].name : null, els: out[k].els, bonds: out[k].bonds }));
  }
  /* autoBuild(S, name or isomer) — lays the whole molecule out on the bench, flat as on paper and not yet let go. Water comes out straight, CO₂ with a corner (90°). bendIt(S, atom, degrees) sets the angle there, still flat */
  function autoBuild(S, mol) { const g = typeof mol === 'string' ? graphOf(mol) : mol; g.els.forEach((e, i) => add(S, e, i * 400, -600, 0)); const done = [0]; for (let k = 0; k < done.length; k++) for (const [a, b, o] of g.bonds) { const j = a === done[k] ? b : b === done[k] ? a : -1; if (j < 0 || done.includes(j)) continue; for (let q = 0; q < o; q++) join(S, done[k], j); done.push(j); } for (const [a, b, o] of g.bonds) if (bondOf(S, a, b) < 0) for (let q = 0; q < o; q++) join(S, a, b, { place: false }); const m = [0, 1, 2].map(x => S.atoms.reduce((s, a) => s + pos(a)[x], 0) / S.atoms.length); for (const a of S.atoms) put(a, sub(pos(a), m)); return S; }
  function bendIt(S, i, deg) { const J = joined(S, i); if (J.length < 2) return; const c = pos(S.atoms[i]), a = sub(pos(S.atoms[J[0]]), c), b = sub(pos(S.atoms[J[1]]), c), now = Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]), g = (now < 0 ? -1 : 1) * deg * DEG - now; for (const q of piece(S, J[1])) if (q !== i && q !== J[0]) put(S.atoms[q], turn(sub(pos(S.atoms[q]), c), [0, 0, 1], g).map((x, k) => x + c[k])); }
  const graphOf = name => { const k = KNOWN.find(k => k.name === name); return k ? graph(k.graph) : null; };
  Object.assign(M, { ARMS, PAIRS, PUSH, CARDS, KNOWN, buildNew, add, join, unjoin, spare, freeArms, snatch, piece, joined, letGo, buildStep, tremble, angle, anglesAt, distance, twist, look, isomers, keyOf, autoBuild, bendIt, graphOf });

  /* ============================================================
     3. ORDER — the front number copies, the small number rebuilds; the atom store
     ============================================================ */
  const JOBS = ['3 H2O', '2 CO2', '2 NH3', '3 C2H6O', '2 CO(NH2)2'];
  /* what an order makes of a job: molecules finished, the one that waits in the clamp and for what, and the loose atoms */
  function fill(job, order) {
    const p = parse(job), have = {}, els = Object.keys(p.one); for (const e in order) have[e] = Math.max(0, Math.floor(order[e] || 0)); let built = p.front; for (const e of els) built = Math.min(built, Math.floor((have[e] || 0) / p.one[e])); const left = Object.assign({}, have); for (const e of els) left[e] = (left[e] || 0) - built * p.one[e];
    const clamp_ = {}, waits = {}; if (built < p.front) for (const e of els) { const k = Math.min(left[e], p.one[e]); if (k) clamp_[e] = k; if (k < p.one[e]) waits[e] = p.one[e] - k; left[e] -= k; } const loose = {}; for (const e in left) if (left[e]) loose[e] = left[e]; if (!Object.keys(clamp_).length) for (const e in waits) delete waits[e];
    const short = {}; for (const e of els) { const m = p.all[e] - (have[e] || 0); if (m > 0) short[e] = m; } const exact = built === p.front && !Object.keys(loose).length; return { built, of: p.front, clamp: clamp_, waits, loose, short, exact, verdict: exact ? 'exact' : built === p.front ? 'too many' : 'too few' };
  }
  /* the builder at work, one atom at a time: S.built, S.half {el: n} in the clamp, S.tray {el: n}. halted: a half-made molecule waits */
  const storeNew = o => { const p = parse(o.job), tray = {}; for (const e in o.order) tray[e] = Math.max(0, Math.floor(o.order[e])); const seq = []; for (const e of ['C', 'N', 'O', 'Cl', 'H']) for (let i = 0; i < (p.one[e] || 0); i++) seq.push(e); return { job: o.job, one: p.one, of: p.front, seq, tray, half: {}, inHalf: 0, built: 0, t: 0, next: 0.5, pace: o.pace || 0.35, halted: false, waits: null, done: false, plan: fill(o.job, o.order) }; };
  function storeStep(S, dt) {
    if (S.done) return S; S.t += dt; while (!S.done && S.t >= S.next) { S.next += S.pace;
      const need = S.seq.slice(); for (const e in S.half) for (let i = 0; i < S.half[e]; i++) need.splice(need.indexOf(e), 1); const e = need.find(q => S.tray[q] > 0); if (e) { S.tray[e]--; S.half[e] = (S.half[e] || 0) + 1; S.inHalf++; if (S.inHalf === S.seq.length) { S.built++; S.half = {}; S.inHalf = 0; if (S.built === S.of) S.done = true; } }
      else { S.done = true; S.halted = S.inHalf > 0; if (S.inHalf) { S.waits = {}; for (const q of need) S.waits[q] = (S.waits[q] || 0) + 1; } } } return S;
  }
  /* which of these jobs leaves the tray empty? */
  const empties = (order, jobs) => jobs.filter(j => { const f = fill(j, order); return f.exact; });
  /* the two dials on H₂O: small number of O 1 or 2, front 1–6. One molecule drawn stands for 100 mL in the beaker */
  function dials(front, small) { const f = small === 1 ? 'H2O' : small === 2 ? 'H2O2' : null; const c = f ? parse(front + ' ' + f) : null; return f ? { formula: (front > 1 ? front + ' ' : '') + f, name: small === 1 ? 'water' : 'hydrogen peroxide', molecules: front, atoms: c.all, beaker_mL: 100 * front, density: small === 1 ? 0.998 : 1.45, bleaches: small === 2, foams: small === 2 } : { formula: 'H2O' + small, name: null }; }
  /* red cloth and potato: only peroxide does anything. 2 H₂O₂ → 2 H₂O + O₂. pct = g of peroxide in 100 mL. Potato: half the peroxide on it is gone in 6 s; cloth pales with a time constant of 8 s (both hurried, estimate: 3 % takes minutes on cloth) */
  const testDrop = (what, pct, mL, t) => { const w = what === 'hydrogen peroxide' ? pct / 100 * mL : 0, gone = w * (1 - Math.pow(0.5, t / 6)), o2 = gone / molar('H2O2') / 2; return { cloth: w > 0 ? 1 - Math.exp(-t / 8 * pct / 3) : 0, gone_g: gone, water_g: gone / molar('H2O2') * molar('H2O'), oxygen_g: o2 * molar('O2'), oxygen_mL: o2 * MOLAR_L * 1000 }; };
  Object.assign(M, { JOBS, fill, storeNew, storeStep, empties, dials, testDrop });

  /* ============================================================
     4. SIEVE — will it fit? The width is worked out from the atoms: the narrowest round tunnel the whole molecule passes.
     Real molecule: every atom a ball of its van der Waals radius × 0.9. Atoms are a little soft and the mineral's rim trembles, so a molecule gets through a
     hole somewhat narrower than its hard-ball size; the one number 0.9 is chosen (estimate) so that all the clear cases come out as in the factory lists.
     Ball-and-stick: balls a fifth of full size: draw them so, or the question is unfair.
     ============================================================ */
  const SOFT = 0.9, STICK = 0.2;
  /* published working sizes, nm. kinetic: water, CO₂, benzene as in the usual table (Wikipedia "Kinetic diameter"); ethanol 0.43–0.45 (Vane 2019; NSF 10401760); butane 0.43, isobutane 0.49 (US 6818333) to 0.50 (Breck, memory).
     critical: the narrowest tunnel for hard balls, Sigma AL-143 / Breck 1964; ethanol 0.44 (Millipore) */
  const SIZES = { water: { kinetic: 0.265, critical: 0.32 }, 'carbon dioxide': { kinetic: 0.33, critical: 0.28 }, alcohol: { kinetic: 0.45, critical: 0.44 }, 'butane chain': { kinetic: 0.43, critical: 0.49 }, 'butane branched': { kinetic: 0.50, critical: 0.56 }, benzene: { kinetic: 0.585, critical: 0.67 } };
  const PORES = { 0.3: '3A: the 4A mineral with potassium in it', 0.4: '4A, sodium', 0.5: '5A, calcium', 0.8: '10X, calcium' };   // working widths, nm (Rochester, Wikipedia)
  const radiusOf = (el, model) => VDW[el] * (model === 'stick' ? STICK : SOFT);
  /* the smallest circle round discs [[x, y, r]…] : centre and radius. Repeated steps toward the farthest disc */
  function around(D) { let x = 0, y = 0, w = 0; for (const d of D) { x += d[0]; y += d[1]; } x /= D.length; y /= D.length; let s = 0.5, best = 1e9, bx = x, by = y; for (let k = 0; k < 90; k++) { let m = -1, q = null; for (const d of D) { const r = Math.hypot(d[0] - x, d[1] - y) + d[2]; if (r > m) { m = r; q = d; } } if (m < best) { best = m; bx = x; by = y; } const l = Math.hypot(q[0] - x, q[1] - y) || 1; w = s * best * 0.25; x += (q[0] - x) / l * Math.min(w, l); y += (q[1] - y) / l * Math.min(w, l); s *= 0.93; } return { x: bx, y: by, r: best }; }
  /* the tunnel a molecule needs when it travels along direction u (unit), nm */
  function widthAlong(mol, u, model) { const P = typeof mol === 'string' ? molecule(mol) : mol, e = unit(cross(u, Math.abs(u[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0])), f = cross(u, e); const c = around(P.map(p => [p[1] * e[0] + p[2] * e[1] + p[3] * e[2], p[1] * f[0] + p[2] * f[1] + p[3] * f[2], radiusOf(p[0], model)])); return { width_nm: c.r * 2 / 1000, at: [c.x * e[0] + c.y * f[0], c.x * e[1] + c.y * f[1], c.x * e[2] + c.y * f[2]] }; }
  const _w = {};
  /* narrowest(mol, model) → {width_nm, u: the direction to travel in (molecule's own frame), at: the point of the molecule to keep on the pore's axis, pm}. Searched once, then remembered */
  function narrowest(mol, model) {
    model = model === 'stick' ? 'stick' : 'real'; const k = mol + model; if (_w[k]) return _w[k]; let b = { width_nm: 9 }; const N = 260, g = Math.PI * (3 - Math.sqrt(5)); const tryU = u => { const w = widthAlong(mol, u, model); if (w.width_nm < b.width_nm) { b = { width_nm: w.width_nm, u, at: w.at }; return true; } return false; };
    for (let i = 0; i < N; i++) { const z = (i + 0.5) / N, r = Math.sqrt(1 - z * z); tryU([r * Math.cos(g * i), r * Math.sin(g * i), z]); }
    for (let s = 0.09; s > 0.0006; s *= 0.6) for (let again = 0; again < 3; again++) { let hit = false; const e = unit(cross(b.u, Math.abs(b.u[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0])), f = cross(b.u, e), u0 = b.u; for (let a = 0; a < 6; a++) { const c = Math.cos(a * Math.PI / 3) * s, d = Math.sin(a * Math.PI / 3) * s; if (tryU(unit([0, 1, 2].map(q => u0[q] + c * e[q] + d * f[q])))) hit = true; } if (!hit) break; }
    return _w[k] = b;
  }
  /* fits(mol, pore_nm, model) → does it go through at best? sure = the published sizes and the factory lists agree, so the lab may ask about it */
  const NOT_SURE = { 'carbon dioxide 0.3': 'published sizes 0.28 and 0.33: just held back, a close call', 'alcohol 0.4': 'by its published size (0.43–0.45) it is held back; the lists of what 4A takes up disagree', 'butane chain 0.4': 'held back, but only just: 0.43' };
  function fits(mol, pore, model) { const w = narrowest(mol, model).width_nm, note = NOT_SURE[mol + ' ' + pore]; return { ok: w <= pore, width_nm: w, spare_nm: pore - w, sure: model === 'stick' || !note, note: model === 'stick' ? undefined : note }; }
  /* the pores of the shelf that let one molecule in and hold another back */
  const poreBetween = (pass, hold) => Object.keys(PORES).map(Number).sort().filter(p => fits(pass, p).ok && !fits(hold, p).ok);
  /* of n random ways to arrive, dead centre, how many would slip through: why it takes billions of tries */
  function lucky(mol, pore, model, n, seed) { const r = rng(seed || 1); let k = 0; for (let i = 0; i < n; i++) { const z = 2 * r() - 1, a = TAU * r(), s = Math.sqrt(1 - z * z); if (widthAlong(mol, [s * Math.cos(a), s * Math.sin(a), z], model).width_nm <= pore) k++; } return k / n; }
  /* --- the student's hand steers it. Hole along z, a plate from z = −T/2 to T/2, molecule comes from above. All in pm. --- */
  const PLATE = 400;                                               // pm: thickness of the rim, about one ring of the mineral (estimate)
  const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const qrot = (q, v) => { const t = cross(q, v).map(x => 2 * x), c = cross(q, t); return [v[0] + q[3] * t[0] + c[0], v[1] + q[3] * t[1] + c[1], v[2] + q[3] * t[2] + c[2]]; }, qn = q => { const l = Math.hypot(q[0], q[1], q[2], q[3]); return q.map(x => x / l); };
  const qto = (a, b) => { const c = cross(a, b), w = 1 + dot(a, b); return w < 1e-6 ? unit(cross(a, Math.abs(a[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])).concat(0) : qn(c.concat(w)); };
  const steerNew = o => { const P = molecule(o.mol), I = P.reduce((s, p) => s + p[1] * p[1] + p[2] * p[2] + p[3] * p[3], 0) / P.length; return { mol: o.mol, model: o.model === 'stick' ? 'stick' : 'real', pore: o.pore, P, p: [0, 0, 900], q: (o.q || [0, 0, 0, 1]).slice(), size: Math.max(60, Math.sqrt(I)), touch: [], push: 0, slow: 900, ease: easeOf(o), jam: 0, jams: [], through: false, t: 0, stuck: false }; };
  /* a yes or a no by less than 0.02 nm is made plainer for the hand: every ball is drawn in, or swollen, by at most 0.01 nm. It never turns a no into a yes */
  function easeOf(o) { const s = fits(o.mol, o.pore, o.model).spare_nm * 1000; return s >= 0 ? -Math.max(0, 20 - s) / 2 : Math.max(0, 20 + s) / 2; }
  /* the best way in, for a hint or a demonstration: turn (quaternion) and the sideways shift that puts it on the axis */
  function bestPose(mol, model) { const n = narrowest(mol, model), q = qto(n.u, [0, 0, -1]), a = qrot(q, n.at); return { q, x: -a[0], y: -a[1] }; }
  /* which way does it lie? end first / side first / flat on, by its longest and shortest direction */
  function lies(S) { let far = null, d = 0; const P = S.P; for (let i = 0; i < P.length; i++) for (let j = 0; j < i; j++) { const v = [P[i][1] - P[j][1], P[i][2] - P[j][2], P[i][3] - P[j][3]], l = len(v); if (l > d + 1) { d = l; far = v; } } if (!far) return 'end first'; const c = Math.abs(qrot(S.q, unit(far))[2]); return c > 0.8 ? 'end first' : c > 0.4 ? 'at a slant' : 'side first'; }
  /* steerStep(S, {x, y, z, q}, dt): the hand holds the molecule by a soft spring at (x, y, z) pm, turned to q. The rim pushes back on every atom that touches it: it may turn the molecule.
     S.touch = [atom …] in contact, S.push 0–1 how hard, S.stuck, S.jams = ways it has jammed, S.through */
  function steerStep(S, hand, dt) {
    dt = clamp(dt, 0, 0.05); S.t += dt; const n = Math.max(1, Math.ceil(dt / 0.003)), h = dt / n, R = S.pore * 500, T = PLATE / 2, Q = hand.q || S.q, mob = 5.5 * h, V = S.P.map(() => [0, 0, 0]);
    for (let k = 0; k < n; k++) {
      let F = [hand.x - S.p[0], hand.y - S.p[1], hand.z - S.p[2]]; const g = Math.min(1, 45 / (len(F) || 1)); F = F.map(x => x * g); const e = qmul(Q, [-S.q[0], -S.q[1], -S.q[2], S.q[3]]), sg = e[3] < 0 ? -1 : 1; let W = [e[0] * sg, e[1] * sg, e[2] * sg]; const wg = Math.min(1, 0.3 / (len(W) || 1)) * 60 * S.size / 60; W = W.map(x => x * wg);
      const K = 0.6 / mob / Math.max(1, S.touch.length); S.touch = [];                                            // the more atoms touch, the softer each: together they hold the whole push of the hand within 2 pm
      for (let i = 0; i < S.P.length; i++) { const p = S.P[i], v = qrot(S.q, [p[1], p[2], p[3]]), c = [S.p[0] + v[0], S.p[1] + v[1], S.p[2] + v[2]], r = radiusOf(p[0], S.model) + S.ease, rho = Math.hypot(c[0], c[1]) || 1e-6, ox = c[0] / rho, oy = c[1] / rho; let N = null, dep = 0; V[i] = v;
        if (rho < R) { if (Math.abs(c[2]) <= T) { dep = rho + r - R; N = [-ox, -oy, 0]; } else { const dz = c[2] - Math.sign(c[2]) * T, dr = R - rho, d = Math.hypot(dr, dz) || 1e-6; dep = r - d; N = [-ox * dr / d, -oy * dr / d, dz / d]; } }
        else { dep = r - (Math.abs(c[2]) - T); N = [0, 0, c[2] >= 0 ? 1 : -1]; if (Math.abs(c[2]) < T && rho - R < T - Math.abs(c[2])) { dep = rho - R + r; N = [-ox, -oy, 0]; } }
        if (dep > 0) { S.touch.push(i); const f = K * dep, x = cross(v, N); for (let a = 0; a < 3; a++) { F[a] += f * N[a]; W[a] += f * x[a]; } } }
      for (let a = 0; a < 3; a++) S.p[a] += clamp(F[a] * mob, -4, 4); const rot = W.map(x => x * mob / (S.size * S.size)), rl = len(rot); if (rl > 1e-9) { const a = Math.min(rl, 0.04), s = Math.sin(a / 2) / rl; S.q = qn(qmul([rot[0] * s, rot[1] * s, rot[2] * s, Math.cos(a / 2)], S.q)); }
    }
    let lo = 1e9, hi = -1e9; V.forEach((v, i) => { const r = radiusOf(S.P[i][0], S.model); lo = Math.min(lo, S.p[2] + v[2] - r); hi = Math.max(hi, S.p[2] + v[2] + r); }); S.lowest_pm = lo; S.highest_pm = hi; if (hi < -T) S.through = true;
    const lag = S.p[2] - hand.z; S.push = S.touch.length ? clamp(lag / 300, 0, 1) : 0; S.slow += (S.p[2] - S.slow) * Math.min(1, dt * 4); S.stuck = false;
    if (!S.through && S.touch.length && lag > 120 && Math.abs(S.p[2] - S.slow) < 6) { S.jam += dt; if (S.jam > 0.5) { S.stuck = true; const w = lies(S); if (!S.jams.includes(w)) S.jams.push(w); } } else S.jam = 0;
    return S;
  }
  /* the bench: pellets of 3A in damp alcohol. They hold 20 % of their mass in water (Wikipedia table: 19–20), and no alcohol. t in stage seconds (hurried: hours in a flask) */
  function pellets(o) { const cap = 0.195 * o.pellets_g, take = Math.min(o.water_g, cap) * (1 - Math.exp(-o.t / 8)); return { held_g: take, water_g: o.water_g - take, alcohol_g: o.alcohol_g, strength: o.alcohol_g / (o.alcohol_g + o.water_g - take) * 100, full: take > 0.98 * cap }; }
  /* the model shop: which model can answer which question. stick = ball-and-stick, space = space-filling, card = the formula on a card */
  const MODELSHOP = { 'does it fit?': ['space'], 'what angle?': ['stick'], 'what is joined to what?': ['stick'], 'how many of each atom?': ['card', 'stick'], 'how close do two molecules get?': ['space'] };
  const canAnswer = (model, question) => MODELSHOP[question].includes(model);
  /* as near as two atoms of different molecules come, nm: their radii together */
  const closest = (a, b) => (VDW[a] + VDW[b]) / 1000;
  Object.assign(M, { SOFT, STICK, SIZES, PORES, radiusOf, widthAlong, narrowest, fits, poreBetween, lucky, steerNew, steerStep, bestPose, lies, qrot, qmul, pellets, MODELSHOP, canAnswer, closest });

  /* ============================================================
     5. LATTICE — crystals from their smallest repeated box. Lengths in nm.
     v = the three edges; at(i, j, k) = atoms of box i, j, k: [element, x, y, z, number of the molecule in the box or −1], in nm; strong = which pairs are tied, up to what distance;
     weak = the loose pull between molecules, where there is one to draw. density g/cm³ measured, at T_C.
     ============================================================ */
  const cube = a => [[a, 0, 0], [0, a, 0], [0, 0, a]], hex = (a, c) => [[a, 0, 0], [-a / 2, a * Math.sqrt(3) / 2, 0], [0, 0, c]];
  const from = (v, B) => B.map(b => [b[0], b[1] * v[0][0] + b[2] * v[1][0] + b[3] * v[2][0], b[1] * v[0][1] + b[2] * v[1][1] + b[3] * v[2][1], b[1] * v[0][2] + b[2] * v[1][2] + b[3] * v[2][2], b[4] == null ? -1 : b[4]]);
  const FCC = [[0, 0, 0], [0, .5, .5], [.5, 0, .5], [.5, .5, 0]];
  const SOL = {};
  const solid = (key, o) => { o.key = key; o.volume = Math.abs(dot(o.v[0], cross(o.v[1], o.v[2]))); if (o.B) { const A = from(o.v, o.B); o.at = () => A; } SOL[key] = o; };
  solid('salt', { name: 'salt', formula: 'NaCl', v: cube(0.56402), B: FCC.map(f => ['Na', ...f]).concat(FCC.map(f => ['Cl', f[0] + .5, f[1], f[2]])), strong: { 'Cl-Na': 0.30 }, density: 2.17, T_C: 25, molecules: false });
  solid('iron', { name: 'iron', formula: 'Fe', v: cube(0.28665), B: [['Fe', 0, 0, 0], ['Fe', .5, .5, .5]], strong: { 'Fe-Fe': 0.26 }, density: 7.87, T_C: 20, molecules: false });
  solid('copper', { name: 'copper', formula: 'Cu', v: cube(0.36149), B: FCC.map(f => ['Cu', ...f]), strong: { 'Cu-Cu': 0.27 }, density: 8.935, T_C: 20, molecules: false });
  solid('diamond', { name: 'diamond', formula: 'C', v: cube(0.35668), B: FCC.map(f => ['C', ...f]).concat(FCC.map(f => ['C', f[0] + .25, f[1] + .25, f[2] + .25])), strong: { 'C-C': 0.17 }, density: 3.52, T_C: 25, molecules: false });
  solid('graphite', { name: 'graphite', formula: 'C', v: hex(0.24612, 0.6708), B: [['C', 0, 0, 0], ['C', 1 / 3, 2 / 3, 0], ['C', 0, 0, .5], ['C', 2 / 3, 1 / 3, .5]], strong: { 'C-C': 0.17 }, density: 2.26, T_C: 20, molecules: false, layers: true });
  { const c = [[0, 0, 0], [.5, 0, .5], [0, .5, .5], [.5, .5, 0]], a = 0.57155, s = 0.1163 / Math.sqrt(3) / a, B = [];   // Pa-3: C–O 0.1163 nm along the cube's diagonals; box side at −78 °C from the density 1.566 (Mangan 2017)
    c.forEach((p, m) => { const u = [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]][m]; B.push(['C', ...p, m], ['O', p[0] + s * u[0], p[1] + s * u[1], p[2] + s * u[2], m], ['O', p[0] - s * u[0], p[1] - s * u[1], p[2] - s * u[2], m]); });
    solid('dry ice', { name: 'dry ice', formula: 'CO2', v: cube(a), B, strong: { 'C-O': 0.13 }, density: 1.56, T_C: -79, molecules: true }); }
  { const a = 0.3005, t = 70.53 * DEG, c = Math.cos(t), s = Math.sqrt((1 - c) / 2) * a * 2 / Math.sqrt(3), h = a * Math.sqrt((1 + 2 * c) / 3); solid('mercury', { name: 'frozen mercury', formula: 'Hg', v: [0, 120, 240].map(g => [s * Math.cos(g * DEG), s * Math.sin(g * DEG), h]), B: [['Hg', 0, 0, 0]], strong: { 'Hg-Hg': 0.31 }, density: 14.2, T_C: -39, molecules: false }); }
  { const u = 0.4697, x = 0.4135, y = 0.2669, z = 0.1191, t = 1 / 3; solid('quartz', { name: 'quartz', formula: 'SiO2', v: hex(0.49133, 0.54053), B: [['Si', u, 0, 0], ['Si', 0, u, 2 * t], ['Si', -u, -u, t], ['O', x, y, z], ['O', -y, x - y, z + 2 * t], ['O', y - x, -x, z + t], ['O', y, x, 2 * t - z], ['O', x - y, -y, -z], ['O', -x, y - x, t - z]], strong: { 'O-Si': 0.18 }, density: 2.65, T_C: 25, molecules: false }); }
  /* candle wax: straight chains of 28 carbons, C₂₈H₅₈, laid side by side: Smith's 1953 cell of C₂₃H₄₈ (0.4970 × 0.7478 nm across two chains) with a longer chain (estimate). Real wax is a mixture of lengths */
  { const n = 28, c = 0.12725 * (n - 1) + 0.315, a = 0.4970, b = 0.7478, B = []; for (let m = 0; m < 2; m++) { const g = (m ? -1 : 1) * 42 * DEG, ox = m * a / 2, oy = m * b / 2, p = [Math.sin(g), Math.cos(g)], q = [p[1], -p[0]]; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, z = i * 0.12725, X = ox + s * 0.0425 * p[0], Y = oy + s * 0.0425 * p[1]; B.push(['C', X, Y, z, m]); for (const w of [1, -1]) B.push(['H', X + s * 0.0630 * p[0] + w * 0.0895 * q[0], Y + s * 0.0630 * p[1] + w * 0.0895 * q[1], z, m]); if (i === 0 || i === n - 1) B.push(['H', X - s * 0.0890 * p[0], Y - s * 0.0890 * p[1], z + (i ? 1 : -1) * 0.0630, m]); } }
    solid('wax', { name: 'wax', formula: 'C28H58', v: [[a, 0, 0], [0, b, 0], [0, 0, c]], at: () => B, strong: { 'C-C': 0.17, 'C-H': 0.12 }, density: 0.90, T_C: 20, molecules: true }); }
  /* ice Ih: oxygens in hexagonal rings, a = 0.45181, c = 0.73560 nm at −23 °C (Röttger 1994, water.lsbu.ac.uk). Which two neighbours the hydrogens of a molecule point to is chance, with one rule: one hydrogen on every line between two oxygens, two beside every
     oxygen. A walk that never uses a line twice and returns to where it began obeys it by itself: seeded, on a 3 × 3 × 2 stack of boxes that then repeats */
  { const a = 0.45181, c = 0.73560, v = hex(a, c), z = 0.0618, Oz = [[1 / 3, 2 / 3, z], [2 / 3, 1 / 3, .5 + z], [2 / 3, 1 / 3, -z], [1 / 3, 2 / 3, .5 - z]], NX = 3, NZ = 2, OH = 0.0985; const xyz = (i, j, k, b) => { const f = [Oz[b][0] + i, Oz[b][1] + j, Oz[b][2] + k]; return [0, 1, 2].map(q => f[0] * v[0][q] + f[1] * v[1][q] + f[2] * v[2][q]); }; let tab = null;
    const mod = (x, n) => ((x % n) + n) % n, id = (i, j, k, b) => ((mod(i, NX) * NX + mod(j, NX)) * NZ + mod(k, NZ)) * 4 + b;
    const make = () => { const E = [], G = []; for (let i = 0; i < NX; i++) for (let j = 0; j < NX; j++) for (let k = 0; k < NZ; k++) for (let b = 0; b < 4; b++) { const p = xyz(i, j, k, b), me = id(i, j, k, b); G[me] = G[me] || []; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let w = -1; w < 2; w++) for (let q = 0; q < 4; q++) { const d = sub(xyz(i + x, j + y, k + w, q), p), l = len(d), ot = id(i + x, j + y, k + w, q); if (l > 0.1 && l < 0.3 && (d[2] > 1e-6 || (Math.abs(d[2]) <= 1e-6 && ot > me))) { const e = { a: me, b: ot, d, used: false }; E.push(e); G[me].push(e); (G[ot] = G[ot] || []).push(e); } } }
      const r = rng(7), H = []; for (let n = 0; n < G.length; n++) for (;;) { let at = n, e; const f = G[n].filter(e => !e.used); if (!f.length) break; e = f[Math.floor(r() * f.length)]; do { e.used = true; const out = e.a === at, u = unit(e.d).map(x => out ? x : -x); (H[at] = H[at] || []).push(u); at = out ? e.b : e.a; const g = G[at].filter(e => !e.used); e = g.length ? g[Math.floor(r() * g.length)] : null; } while (e); } return H; };
    solid('ice', { name: 'ice', formula: 'H2O', v, at: (i, j, k) => { tab = tab || make(); const B = []; for (let b = 0; b < 4; b++) { const p = sub(xyz(i, j, k, b), [0, 1, 2].map(q => i * v[0][q] + j * v[1][q] + k * v[2][q])); B.push(['O', p[0], p[1], p[2], b]); for (const u of tab[id(i, j, k, b)]) B.push(['H', p[0] + u[0] * OH, p[1] + u[1] * OH, p[2] + u[2] * OH, b]); } return B; }, strong: { 'H-O': 0.12 }, weak: { 'H-O': 0.20 }, density: 0.917, T_C: 0, molecules: true }); }
  const SOLIDS = Object.keys(SOL);
  /* density worked out from the box: mass inside over its volume, g/cm³ */
  const cellDensity = key => { const s = SOL[key]; return s.at(0, 0, 0).reduce((m, a) => m + MASS[a[0]], 0) / NA / (s.volume * 1e-21); };
  const place = (s, id) => { const q = s.at(id[0], id[1], id[2])[id[3]]; return [0, 1, 2].map(x => q[1 + x] + id[0] * s.v[0][x] + id[1] * s.v[1][x] + id[2] * s.v[2][x]); };
  /* block(key, n or [nx, ny, nz]) → n boxes a side, centred on 0: atoms [{el, x, y, z, mol, id}], nm. id = [i, j, k, b] finds the atom again in the endless crystal */
  function block(key, n) { const s = SOL[key], N = Array.isArray(n) ? n : [n, n, n], A = [], lo = N.map(x => -Math.floor(x / 2)); for (let i = 0; i < N[0]; i++) for (let j = 0; j < N[1]; j++) for (let k = 0; k < N[2]; k++) { const I = [i + lo[0], j + lo[1], k + lo[2]], B = s.at(I[0], I[1], I[2]); B.forEach((b, q) => A.push({ el: b[0], x: b[1] + I[0] * s.v[0][0] + I[1] * s.v[1][0] + I[2] * s.v[2][0], y: b[2] + I[0] * s.v[0][1] + I[1] * s.v[1][1] + I[2] * s.v[2][1], z: b[3] + I[0] * s.v[0][2] + I[1] * s.v[1][2] + I[2] * s.v[2][2], mol: b[4] < 0 ? null : I.join() + ',' + b[4], id: I.concat(q) })); }
    const c = ['x', 'y', 'z'].map(q => { let a = 1e9, b = -1e9; for (const p of A) { a = Math.min(a, p[q]); b = Math.max(b, p[q]); } return (a + b) / 2; }); for (const p of A) { p.x -= c[0]; p.y -= c[1]; p.z -= c[2]; } A.shift = c; return A; }
  /* ball(key, R_nm) → all atoms within R of a point where the student stands; molecules are kept whole. Centred on 0, in the middle of a gap for salt if hollow */
  function ball(key, R, at) { const s = SOL[key], c = at || [0, 0, 0], n = reach(s, R + 0.4), A = []; for (let i = -n[0]; i <= n[0]; i++) for (let j = -n[1]; j <= n[1]; j++) for (let k = -n[2]; k <= n[2]; k++) { const B = s.at(i, j, k), o = [0, 1, 2].map(q => i * s.v[0][q] + j * s.v[1][q] + k * s.v[2][q] - c[q]), keep = {}; if (s.molecules) for (const b of B) if (keep[b[4]] == null) keep[b[4]] = Math.hypot(b[1] + o[0], b[2] + o[1], b[3] + o[2]) <= R; B.forEach((b, q) => { const x = b[1] + o[0], y = b[2] + o[1], z = b[3] + o[2]; if (s.molecules ? keep[b[4]] : x * x + y * y + z * z <= R * R) A.push({ el: b[0], x, y, z, mol: b[4] < 0 ? null : i + ',' + j + ',' + k + ',' + b[4], id: [i, j, k, q] }); }); } return A; }
  /* how many boxes each way reach a distance r */
  const reach = (s, r) => [0, 1, 2].map(q => { const x = cross(s.v[(q + 1) % 3], s.v[(q + 2) % 3]); return Math.ceil(r * len(x) / s.volume) + 1; });
  const tieKind = (s, a, b, d) => { const p = pair(a, b); return s.strong[p] && d < s.strong[p] ? 'strong' : s.weak && s.weak[p] && d < s.weak[p] ? 'weak' : ''; };
  /* neighbours(key, id, r_nm) → [{el, d, tie, dir:[x,y,z], id}] of the endless crystal, nearest first */
  function neighbours(key, id, r) { const s = SOL[key], p = place(s, id), me = s.at(id[0], id[1], id[2])[id[3]][0], n = reach(s, r), O = []; for (let i = id[0] - n[0]; i <= id[0] + n[0]; i++) for (let j = id[1] - n[1]; j <= id[1] + n[1]; j++) for (let k = id[2] - n[2]; k <= id[2] + n[2]; k++) { const B = s.at(i, j, k), o = [0, 1, 2].map(q => i * s.v[0][q] + j * s.v[1][q] + k * s.v[2][q] - p[q]); for (let b = 0; b < B.length; b++) { const x = B[b][1] + o[0], y = B[b][2] + o[1], z = B[b][3] + o[2], d2 = x * x + y * y + z * z; if (d2 > r * r || d2 < 1e-12) continue; const d = Math.sqrt(d2); O.push({ el: B[b][0], d, tie: tieKind(s, me, B[b][0], d), dir: [x, y, z], id: [i, j, k, b] }); } } return O.sort((a, b) => a.d - b.d); }
  /* ties(key, atoms) → [[i, j, 'strong' | 'weak'] …] among the atoms of a block or a ball */
  function ties(key, A) { const s = SOL[key], r = Math.max(...Object.values(s.strong), ...Object.values(s.weak || {})), H = {}, O = [], g = q => Math.floor(q / r); A.forEach((a, i) => { const k = g(a.x) + ',' + g(a.y) + ',' + g(a.z); (H[k] = H[k] || []).push(i); }); A.forEach((a, i) => { for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const j of H[(g(a.x) + x) + ',' + (g(a.y) + y) + ',' + (g(a.z) + z)] || []) if (j > i) { const b = A[j], t = tieKind(s, a.el, b.el, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)); if (t) O.push([i, j, t]); } }); return O; }
  /* loop(key, ids) — a loop thrown round some atoms. It closes when no strong tie is left hanging out of it. cut = strong ties that cross the loop, weak = loose pulls that cross, inside = strong ties inside;
     tooMany = more than one molecule inside. Salt: every partner outside is exactly as near as the one inside, so no loop ever closes */
  function loop(key, ids) {
    const s = SOL[key], names = ids.map(i => i.join()), index = new Map(names.map((x, i) => [x, i])), r = Math.max(...Object.values(s.strong), ...Object.values(s.weak || {})); let cut = 0, weak = 0, inside = 0; const outside = [], inn = [], count = {}; const G = names.map((_, i) => i), root = i => { while (G[i] !== i) i = G[i]; return i; };
    ids.forEach((id, a) => { const el = s.at(id[0], id[1], id[2])[id[3]][0]; count[el] = (count[el] || 0) + 1; for (const q of neighbours(key, id, r)) { if (!q.tie) continue; const w = index.has(q.id.join()) ? index.get(q.id.join()) : -1; if (q.tie === 'strong') { if (w >= 0) { inside += 0.5; inn.push(q.d); G[root(w)] = root(a); } else { cut++; outside.push(q); } } else if (q.tie === 'weak' && w < 0) weak++; } });
    const parts = ids.length ? new Set(names.map((_, i) => root(i))).size : 0, closes = ids.length > 0 && cut === 0, one = closes && parts === 1; return { closes: one, loose: closes, parts, cut, weak, inside, outside, nearestOut_nm: outside.length ? Math.min(...outside.map(o => o.d)) : null, nearestIn_nm: inn.length ? Math.min(...inn) : null, count, molecule: one && s.molecules, says: !ids.length ? 'the loop is empty' : one ? 'the loop closes: nothing strong is left outside. This is one molecule' : closes ? parts + ' whole molecules in one loop' : s.molecules ? 'a piece of a molecule: ' + cut + ' strong tie' + (cut > 1 ? 's' : '') + ' still lead out' : cut + ' tie' + (cut > 1 ? 's' : '') + ' lead out of the loop, each as short as those inside' };
  }
  /* saltBlock(k) → a block k atoms a side: sodium in the middle or at the corner decides who has one more in an odd block */
  const saltBlock = (k, corner) => { const n = k * k * k, big = Math.ceil(n / 2), small = Math.floor(n / 2); return corner === 'Cl' ? { Na: small, Cl: big, even: n % 2 === 0 } : { Na: big, Cl: small, even: n % 2 === 0 }; };
  function saltCube(k) { const d = SOL.salt.v[0][0] / 2, A = [], o = (k - 1) / 2; for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) for (let l = 0; l < k; l++) A.push({ el: (i + j + l) % 2 ? 'Cl' : 'Na', x: (i - o) * d, y: (j - o) * d, z: (l - o) * d }); return A; }
  const partners = (n, formula) => { const c = parse(formula).one, k = Object.keys(c); return n / c[k[0]] * c[k[1]]; };   // 5000 Ca in CaCl₂ → 10 000 Cl
  const acrossGrain = mm => mm * 1e6 / (SOL.salt.v[0][0] / 2), daysToWalk = mm => acrossGrain(mm) / 86400;      // atoms in a row, and days at one a second
  /* cut(key, [h, k, l]) — the flat cut across the crystal in that direction that breaks the fewest ties: strong and weak ties per nm² of cut, and how far apart the two faces stand */
  function cut(key, hkl) {
    const s = SOL[key], rec = [0, 1, 2].map(q => cross(s.v[(q + 1) % 3], s.v[(q + 2) % 3]).map(x => x / dot(s.v[0], cross(s.v[1], s.v[2])))), G = [0, 1, 2].map(q => hkl[0] * rec[0][q] + hkl[1] * rec[1][q] + hkl[2] * rec[2][q]), g = len(G), D = 1 / g, n = G.map(x => x / g), S = [], Z = [], many = key === 'ice' ? [3, 3, 2] : [1, 1, 1], cells = many[0] * many[1] * many[2], r = Math.max(...Object.values(s.strong), ...Object.values(s.weak || {}));
    for (let i = 0; i < many[0]; i++) for (let j = 0; j < many[1]; j++) for (let k = 0; k < many[2]; k++) s.at(i, j, k).forEach((a, b) => { const id = [i, j, k, b], h = dot(place(s, id), n); Z.push(((h % D) + D) % D); for (const q of neighbours(key, id, r)) if (q.tie) { const w = dot(q.dir, n); if (w > 1e-6) S.push([h, h + w, q.tie]); } });
    Z.sort((a, b) => a - b); let best = null; for (let i = 0; i < Z.length; i++) { const z1 = i + 1 < Z.length ? Z[i + 1] : Z[0] + D, gap = z1 - Z[i]; if (gap < 0.005) continue; const t = Z[i] + gap / 2; let st = 0, wk = 0; for (const [a, b, k] of S) { const c = Math.ceil((b - t) / D - 1e-9) - Math.floor((a - t) / D + 1e-9) - 1; if (c > 0) { if (k === 'strong') st += c; else wk += c; } } const f = D / s.volume / cells, q = { strong: st * f, weak: wk * f, gap_nm: gap }; if (!best || q.strong * 10 + q.weak < best.strong * 10 + best.weak - 1e-9 || (Math.abs(q.strong * 10 + q.weak - best.strong * 10 - best.weak) < 1e-9 && gap > best.gap_nm)) best = q; }
    return best;
  }
  /* tap a blade into a crystal. Salt parts along the faces of the cube, diamond along the eight faces of an octahedron, graphite between its sheets (Wikipedia: halite, diamond, graphite, quartz “none”); metals bend; quartz, ice and dry ice break anyhow (ice: memory) */
  const CLEAVE = { salt: ['splits', [1, 0, 0], 'smaller blocks with flat, square faces'], diamond: ['splits', [1, 1, 1], 'flat faces, but slanting ones: the eight faces of a double pyramid'], graphite: ['splits', [0, 0, 1], 'thin flat flakes'], iron: ['dents', null, 'only a dent: rows of atoms slide and hold on again'], copper: ['dents', null, 'only a dent: rows of atoms slide and hold on again'], mercury: ['dents', null, 'only a dent'], ice: ['breaks', null, 'jagged, curved pieces'], quartz: ['breaks', null, 'curved, sharp splinters, like glass'], 'dry ice': ['breaks', null, 'jagged pieces'], wax: ['dents', null, 'a soft dent'] };
  const tap = key => ({ does: CLEAVE[key][0], plane: CLEAVE[key][1], says: CLEAVE[key][2] });
  /* two halves of a salt crystal, one shifted along a row by `steps` atoms: +1 = they hold each other as in the crystal, −1 = + faces + and they push apart as hard. From the charges alone: exact shape cos(π·steps) of the first and by far the largest wave of the field of a chequered sheet of charges */
  const hold = steps => Math.cos(Math.PI * steps);
  /* pull between the two halves from the charges, GPa (positive: pull). Sheets d apart; only the nearest wave is summed; the push of touching atoms is left out, so this is a size, not a strength (estimate) */
  function facePull(steps) { const d = SOL.salt.v[0][0] / 2 * 1e-9, G = Math.SQRT2 * Math.PI / d, e = 1.602176634e-19, eps = 8.8541878128e-12; let P = 0; for (let m = 1; m < 8; m++) P += m * (m % 2 ? 1 : -1) * Math.exp(-G * d * m); return e * e / (2 * eps * d * d) * 4 * P / (d * d) * hold(steps) / 1e9; }
  const rowGap = () => { const d = SOL.salt.v[0][0] / 2; return 2 * (d / Math.SQRT2 - ION.Cl / 1000); };        // the widest straight sight line through filled balls, nm
  const enlarged = (drawn_m, real_nm) => drawn_m / (real_nm * 1e-9);
  Object.assign(M, { SOL, SOLIDS, cellDensity, block, ball, neighbours, ties, loop, saltBlock, saltCube, partners, acrossGrain, daysToWalk, cut, tap, hold, facePull, rowGap, enlarged, place: (key, id) => place(SOL[key], id) });

  /* ============================================================
     6. CARBON — peel it, scratch it, burn it
     ============================================================ */
  const LAYER = SOL.graphite.v[2][2] / 2;                          // nm between sheets, 0.335
  const layersIn = mm => Math.round(mm * 1e6 / LAYER), halvings = layers => Math.max(0, Math.ceil(Math.log2(layers) - 1e-9));
  /* light through a stack: 2.3 % kept back by each sheet (πα, Nair 2008), and for thick stacks (1 + παN/2)⁻², which bends the same way as measured films (the formula: memory) */
  const lightThrough = N => Math.pow(1 + Math.PI / 137.036 * N / 2, -2);
  const looks = N => N === 1 ? 'one sheet, one atom thick' : N <= 10 ? 'nearly clear' : N <= 80 ? 'see-through, grey' : N <= 500 ? 'dark; a strong lamp just shows through' : 'black, shiny';
  /* peel: 'perfect' halves (rounding up); 'real' follows the best flake: each pull leaves it 35–65 % (seeded, estimate). Diamond: the tape comes off clean */
  const peelNew = o => { o = Object.assign({ sample: 'graphite', mm: 0.05, way: 'perfect', seed: 1 }, o); const n = o.layers || layersIn(o.mm); return { sample: o.sample, way: o.way, start: n, layers: n, pulls: 0, onTape: 0, last: 0, r: rng(o.seed), done: false }; };
  function pull(S) { S.pulls++; if (S.sample !== 'graphite') { S.last = 0; return S; } if (S.layers <= 1) { S.last = 0; S.done = true; return S; } const k = S.way === 'perfect' ? Math.ceil(S.layers / 2) : clamp(Math.round(S.layers * (0.35 + 0.3 * S.r())), 1, S.layers - 1); S.last = S.layers - k; S.onTape += S.last; S.layers = k; S.done = k === 1; return S; }
  /* work to part a square metre, J/m²: strong ties cut × 346 kJ/mol each (memory); graphite sheets 0.37 (measured 2015, memory) */
  const partingWork = key => key === 'graphite' ? 0.37 : cut('diamond', [1, 1, 1]).strong * 1e18 * 346e3 / NA;
  const MOHS = { graphite: 1.5, glass: 5.5, diamond: 10, fingernail: 2.5, steel: 6 }, scratches = (a, b) => MOHS[a] > MOHS[b];
  /* burning: C + O₂ → CO₂. catches: diamond 690–840 °C in pure oxygen (Bauer, in Wikipedia "Diamond"); graphite about 700 (estimate). 393.5 kJ a mole for graphite, 395.4 for diamond (memory). Speed: estimate, a gram in about 20 s */
  const CATCH = { diamond: 800, graphite: 700 }, HEAT = { diamond: 395.4, graphite: 393.5 };
  const burnt = g => { const n = g / MASS.C; return { co2_g: n * molar('CO2'), o2_g: n * molar('O2'), co2_L: n * MOLAR_L }; };
  const burnNew = o => ({ sample: o.sample, g0: o.g, g: o.g, co2_g: 0, o2_g: burnt(o.g).o2_g * 1.5, co2_L: 0, lit: false, heat_kJ: 0, t: 0, done: false });
  function burnStep(S, T_C, dt) { dt = Math.min(dt, 0.1); S.t += dt; if (!S.lit && T_C >= CATCH[S.sample]) S.lit = true; if (S.lit && S.g > 0) { let d = Math.min(S.g, 0.11 * Math.pow(S.g0, 1 / 3) * Math.max(0.15, Math.pow(S.g / S.g0, 2 / 3)) * Math.pow(S.g0, 2 / 3) * dt); if (S.g - d < 1e-9) d = S.g; const b = burnt(d); S.g -= d; S.co2_g += b.co2_g; S.o2_g -= b.o2_g; S.co2_L += b.co2_L; S.heat_kJ += d / MASS.C * HEAT[S.sample]; } S.done = S.g === 0; return S; }
  Object.assign(M, { LAYER, layersIn, halvings, lightThrough, looks, peelNew, pull, partingWork, MOHS, scratches, CATCH, burnt, burnNew, burnStep });

  /* ============================================================
     7. FURNACE — what comes apart?
     °C at 1 atm, in a gas that does not burn anything. Steps: [°C, what it becomes]. PubChem: salt 800.7 / 1465; copper 1084.62 / 2562; mercury −38.83 / 356.7; dry ice −78.464; graphite turns to gas at 3642 (another figure there: 3825); quartz melts 1713
     (1710–1736), boils somewhere from 2230 to 2950: poorly known. Wax: candle paraffin 46–68 °C (Wikipedia): 60; it boils near 400 °C and its chains begin to break there (memory).
     ============================================================ */
  const S_ = (name, kind, steps, u) => ({ name, kind, steps, atomsPer: u });
  const SAMPLES = {
    'dry ice': S_('dry ice', 'molecules', [[-78.5, 'gas']], 3), ice: S_('ice', 'molecules', [[0, 'liquid'], [100, 'gas']], 3), wax: S_('wax', 'molecules', [[60, 'liquid'], [400, 'gas']], 86), mercury: S_('mercury', 'grid', [[-38.8, 'liquid'], [356.7, 'gas']], 1),
    salt: S_('salt', 'grid', [[800.7, 'liquid'], [1465, 'gas']], 2), copper: S_('copper', 'grid', [[1084.6, 'liquid'], [2562, 'gas']], 1), quartz: S_('quartz', 'grid', [[1713, 'liquid'], [2950, 'gas']], 3), graphite: S_('graphite', 'grid', [[3642, 'gas']], 1)
  };
  const givesWay = key => SAMPLES[key].steps[0][0];                // °C at which the solid stops being one
  /* what has come apart when `key` has given way */
  const comesApart = key => SAMPLES[key].kind === 'molecules' ? { molecules: true, whole: true, says: { 'dry ice': 'one molecule from the next; each is still one carbon with two oxygens', ice: 'one water molecule from the next; each is still two hydrogens and one oxygen', wax: 'one chain from the next; each chain is whole' }[key] } : { molecules: false, whole: false, says: { mercury: 'the grid of atoms, and it lets go early: the famous exception', salt: 'the grid itself: sodium and chlorine ions no longer keep their places', copper: 'the grid of atoms itself', quartz: 'the grid itself: strong ties between silicon and oxygen break and join elsewhere', graphite: 'the sheets themselves: the strong ties between carbons break' }[key] };
  /* the pull that lets go against the tie that holds, kJ/mol (memory): from solid to gas for the molecules, and to pull ALL ties of one molecule apart */
  const PULLS = { 'dry ice': [25.2, 1608], ice: [51, 927] };
  /* last of those loaded to give way: 'together' if the last two are the same stuff */
  function lastToGive(list) { const s = list.slice().sort((a, b) => givesWay(b) - givesWay(a)); return list.length > 1 && givesWay(s[0]) === givesWay(s[1]) ? 'together' : s[0]; }
  const order = list => list.slice().sort((a, b) => givesWay(a) - givesWay(b));
  const holds = (cup, load) => givesWay(cup) > givesWay(load) + 100;                                             // a cup to melt `load` in
  const likely = melts_C => melts_C < 400 ? 'molecules' : 'grid';                                                // a good guess, not a law: mercury, and tin at 232 °C, are grids
  const furnaceNew = o => ({ T: o.T == null ? -150 : o.T, t: 0, cups: o.load.map(k => ({ key: k, T: o.T == null ? -150 : o.T, step: 0, part: 0, state: 'solid', gone: false, gaveWay: null })), done: false, last: null });
  /* furnaceStep(S, lever °C, dt): the furnace follows the lever, at most 260 °C a second; each sample follows the furnace, and stands still at a step while it melts or boils (part 0–1): 40 °C too hot finishes it in 2.5 s. Hurried (estimate); the temperatures are real.
     Pull the lever back and a liquid freezes again at the same place. Gas has left the crucible: it does not come back */
  function furnaceStep(S, lever, dt) {
    dt = Math.min(dt, 0.1); S.t += dt; lever = clamp(lever, -150, 4000); S.T += clamp(lever - S.T, -260 * dt, 260 * dt);
    for (const c of S.cups) { if (c.gone) { c.T = S.T; continue; } const P = SAMPLES[c.key].steps; let q = 1 - Math.exp(-dt / 0.35), T = c.T + (S.T - c.T) * q; const up = P[c.step], dn = c.step > 0 ? P[c.step - 1] : null;
      if (up && (T > up[0] || c.part > 0)) { c.part += (S.T - up[0]) / 100 * dt; if (c.part < 0) c.part = 0; else T = up[0]; if (c.part >= 1) { c.part = 0; c.step++; c.state = up[1]; if (c.gaveWay == null) c.gaveWay = S.t; if (up[1] === 'gas') c.gone = true; } }
      else if (dn && T < dn[0]) { c.part = 1 + (S.T - dn[0]) / 100 * dt; c.step--; c.state = c.step ? P[c.step - 1][1] : 'solid'; T = dn[0]; if (c.part >= 1) c.part = 0.999; }
      c.T = T; }
    const g = S.cups.filter(c => c.gaveWay != null); if (!S.done && g.length === S.cups.length) { S.done = true; const m = Math.max(...g.map(c => c.gaveWay)), l = g.filter(c => m - c.gaveWay < 1e-9); S.last = l.length > 1 ? 'together' : l[0].key; } return S;
  }
  Object.assign(M, { SAMPLES, givesWay, comesApart, PULLS, lastToGive, order, holds, likely, furnaceNew, furnaceStep });

  if (typeof module !== 'undefined') module.exports = M;
  if (typeof window !== 'undefined') window.M74 = M;
})();
