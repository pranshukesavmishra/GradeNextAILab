/* ============================================================
   GRADE 7 · UNIT A · ATOMS AND THE STRUCTURE OF MATTER
   7A-3  The Periodic Table Explorer
   (A3.1 What a box of the table says; A3.2 Groups and periods; A3.3 Metals, non-metals and
    metalloids; A3.4 Why the table works; A3.5 Reactivity down a group)

   Six rooms. The table is never a poster here: it is what the samples become.
     cell       — cast two cubes from their boxes, weigh them; then the same number of atoms on each pan.
     groups     — a ribbon of 38 real samples: fold it until the ones that behave alike stand in line.
     metals     — hammer, lamp and flame decide which tray a nameless lump belongs in.
     gap        — cast a cube for an element nobody has found, and weigh it against a sealed box.
     why        — build atoms one electron at a time and pull the outermost electron off with a spring scale.
     reactivity — the same family in water, one row lower each time, in front of a high-speed camera.
   The model (M) computes everything and draws nothing; it and the registration load without a page.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;

  /* ============================================================
     SMALL TOOLS — the apparatus is in a3-g7a*.js. Each scene is built once per geometry and moved every
     frame from the run.
     ============================================================ */
  const BG = '#141A24', kit = () => window.KITMS, A7 = () => window.A3_7A;
  const hsh = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const cap = t => t[0].toUpperCase() + t.slice(1), many = (k, w) => k.toLocaleString('en-US') + ' ' + w + (k === 1 ? '' : 's');
  const nar = g => g.w < 640;

  /* ============================================================
     THE MODEL AND THE DATA — no drawing, no page, no clock, no chance at all.
     Data first, then six blocks: 1 CELL · 2 GROUPS · 3 METALS · 4 GAP · 5 WHY · 6 REACTIVITY.
     Units are in the names. Blank = no value in the source: never filled in by guess. "estimate" = no published number opened.

     ONE SOURCE PER COLUMN (read by a script from the page named, December 2026; not typed from memory):
       mass     average mass of an atom, u        IUPAC/CIAAW standard atomic weights (ciaaw.org); where CIAAW gives a range, its abridged value
       density  g/cm³ near room temperature       CRC Handbook of Chemistry and Physics (84th ed. 2003 or near it), as copied in Wikipedia's "Densities of the elements (data page)".
                                                  Carbon is graphite, phosphorus red, tin white, selenium grey. Gases: blank here, worked out by gasDensity()
       melt     °C                                CRC, 92nd ed. 2011, same way ("Melting points …"). Sulfur is the 119.6 of the second crystal form; quick heating melts it at 115.
                                                  Carbon and arsenic turn straight to gas at 1 atm: blank. Phosphorus (red) 590 needs pressure
       boil     °C                                CRC, 92nd ed. 2011, same way. Carbon, phosphorus and arsenic: where they turn straight to gas. Beryllium: PubChem (the copied CRC cell is faulty)
       resist   1e-8 ohm·m at 20 °C (Hg, Sc … near 25)   CRC, same way
       mohs     scratch hardness                  WebElements, as copied in "Hardnesses of the elements"; carbon is graphite; middle or low end where a range
       radius   pm                                CALCULATED radii of free atoms, Clementi, Raimondi & Reinhardt, J. Chem. Phys. 47, 1300 (1967), as copied in "Atomic radii of the elements";
                                                  H 53 is the Bohr radius. One set for all; other sets differ (a sodium atom in the metal is 186, not 190)
       ion      eV to take the outermost electron off      NIST Atomic Spectra Database, ionisation energies
       shells, group                              ground states as in PubChem/NIST
     Quoted from memory, not opened (check before printing as a citation): Slater 1930, Arora 1982 and the silicon gap formula, the pressure under which arsenic
     melts, and the heats for magnesium, calcium and the iron halides (CRC).
     Second source used in the tests: PubChem's periodic table (its own column of densities, melting points, energies).
     ============================================================ */
  const M = (() => {
  var M = {};
  const NA = 6.02214076e23, QE = 1.602176634e-19, RG = 8.314462618, K0 = 273.15, ATM = 101325, G0 = 9.80665;
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  /* Z | symbol | name | mass | density | melt | boil | resist | mohs | radius | ion | shells | group */
  const RAW = `
1|H|hydrogen|1.008||-259.16|-252.879|||53|13.5984|1|1
2|He|helium|4.002602|||-268.928|||31|24.5874|2|18
3|Li|lithium|6.94|0.534|180.5|1342|9.28|0.6|167|5.3917|2,1|1
4|Be|beryllium|9.012183|1.85|1287|2471|3.56|5.5|112|9.3227|2,2|2
5|B|boron|10.81|2.34|2075|4000||9.3|87|8.2980|2,3|13
6|C|carbon|12.011|2.2||3825||0.5|67|11.2603|2,4|14
7|N|nitrogen|14.007||-210|-195.795|||56|14.5341|2,5|15
8|O|oxygen|15.999||-218.79|-182.962|||48|13.6181|2,6|16
9|F|fluorine|18.9984||-219.67|-188.11|||42|17.4228|2,7|17
10|Ne|neon|20.1797||-248.59|-246.046|||38|21.5645|2,8|18
11|Na|sodium|22.98977|0.97|97.794|882.94|4.77|0.5|190|5.1391|2,8,1|1
12|Mg|magnesium|24.305|1.74|650|1090|4.39|2.5|145|7.6462|2,8,2|2
13|Al|aluminium|26.98154|2.7|660.32|2519|2.65|2.75|118|5.9858|2,8,3|13
14|Si|silicon|28.085|2.329|1414|3265||6.5|111|8.1517|2,8,4|14
15|P|phosphorus|30.97376|2.16|590|431|||98|10.4867|2,8,5|15
16|S|sulfur|32.06|2.07|119.6|444.6||2|88|10.3600|2,8,6|16
17|Cl|chlorine|35.45||-101.5|-34.04|||79|12.9676|2,8,7|17
18|Ar|argon|39.95||-189.34|-185.848|||71|15.7596|2,8,8|18
19|K|potassium|39.0983|0.89|63.5|759|7.2|0.4|243|4.3407|2,8,8,1|1
20|Ca|calcium|40.078|1.54|842|1484|3.36|1.75|194|6.1132|2,8,8,2|2
21|Sc|scandium|44.95591|2.99|1541|2836|56.2||184|6.5615|2,8,9,2|3
22|Ti|titanium|47.867|4.506|1668|3287|39|6|176|6.8281|2,8,10,2|4
23|V|vanadium|50.9415|6|1910|3407|19.7|7|171|6.7462|2,8,11,2|5
24|Cr|chromium|51.9961|7.15|1907|2671|12.5|8.5|166|6.7665|2,8,13,1|6
25|Mn|manganese|54.93804|7.3|1246|2061|144|6|161|7.4340|2,8,13,2|7
26|Fe|iron|55.845|7.87|1538|2861|9.61|4|156|7.9025|2,8,14,2|8
27|Co|cobalt|58.93319|8.86|1495|2927|5.6|5|152|7.8810|2,8,15,2|9
28|Ni|nickel|58.6934|8.9|1455|2913|6.93|4|149|7.6399|2,8,16,2|10
29|Cu|copper|63.546|8.96|1084.62|2562|1.678|3|145|7.7264|2,8,18,1|11
30|Zn|zinc|65.38|7.14|419.53|907|5.9|2.5|142|9.3942|2,8,18,2|12
31|Ga|gallium|69.723|5.91|29.771|2204|13.6|1.5|136|5.9993|2,8,18,3|13
32|Ge|germanium|72.63|5.323|938.25|2833||6|125|7.8994|2,8,18,4|14
33|As|arsenic|74.92159|5.75||603||3.5|114|9.7886|2,8,18,5|15
34|Se|selenium|78.971|4.81|220.5|685||2|103|9.7524|2,8,18,6|16
35|Br|bromine|79.904|3.1028|-7.2|58.8|||94|11.8138|2,8,18,7|17
36|Kr|krypton|83.798||-157.38|-153.415|||88|13.9996|2,8,18,8|18
37|Rb|rubidium|85.4678|1.53|39.3|688|12.8|0.3|265|4.1771|2,8,18,8,1|1
38|Sr|strontium|87.62|2.64|777|1377|13.2|1.5|219|5.6949|2,8,18,8,2|2
39|Y|yttrium|88.90584|4.47|1522|3345|59.6||212|6.2173|2,8,18,9,2|3
40|Zr|zirconium|91.222|6.52|1855|4409|42.1|5|206|6.6341|2,8,18,10,2|4
41|Nb|niobium|92.90637|8.57|2477|4744|15.2|6|198|6.7588|2,8,18,12,1|5
42|Mo|molybdenum|95.95|10.2|2623|4639|5.34|5.5|190|7.0924|2,8,18,13,1|6
43|Tc|technetium||11|2157|4265|||183|7.1194|2,8,18,13,2|7
44|Ru|ruthenium|101.07|12.1|2334|4150|7.1|6.5|178|7.3605|2,8,18,15,1|8
45|Rh|rhodium|102.9055|12.4|1964|3695|4.3|6|173|7.4589|2,8,18,16,1|9
46|Pd|palladium|106.42|12|1554.9|2963|10.54|4.75|169|8.3368|2,8,18,18|10
47|Ag|silver|107.8682|10.5|961.78|2162|1.587|2.5|165|7.5762|2,8,18,18,1|11
48|Cd|cadmium|112.414|8.69|321.07|767|6.8|2|161|8.9938|2,8,18,18,2|12
49|In|indium|114.818|7.31|156.6|2072|8|1.2|156|5.7864|2,8,18,18,3|13
50|Sn|tin|118.71|7.265|231.93|2602|11.5|1.5|145|7.3439|2,8,18,18,4|14
51|Sb|antimony|121.76|6.68|630.63|1587|39|3|133|8.6084|2,8,18,18,5|15
52|Te|tellurium|127.6|6.24|449.51|988||2.25|123|9.0098|2,8,18,18,6|16
53|I|iodine|126.9045|4.933|113.7|184.4|||115|10.4512|2,8,18,18,7|17
54|Xe|xenon|131.293||-111.795|-108.099|||108|12.1298|2,8,18,18,8|18
55|Cs|caesium|132.9055|1.93|28.5|671|20.5|0.2|298|3.8939|2,8,18,18,8,1|1
56|Ba|barium|137.327|3.62|727|1845|33.2|1.25|253|5.2117|2,8,18,18,8,2|2
72|Hf|hafnium|178.486|13.3|2233|4603|33.1|5.5|208|6.8251|2,8,18,32,10,2|4
73|Ta|tantalum|180.9479|16.4|3017|5458|13.1|6.5|200|7.5496|2,8,18,32,11,2|5
74|W|tungsten|183.84|19.3|3422|5555|5.28|7.5|193|7.8640|2,8,18,32,12,2|6
75|Re|rhenium|186.207|20.8|3186|5596|17.2|7|188|7.8335|2,8,18,32,13,2|7
76|Os|osmium|190.23|22.59|3033|5012|8.1|7|185|8.4382|2,8,18,32,14,2|8
77|Ir|iridium|192.217|22.5|2446|4428|4.7|6.5|180|8.9670|2,8,18,32,15,2|9
78|Pt|platinum|195.084|21.5|1768.4|3825|10.5|3.5|177|8.9588|2,8,18,32,17,1|10
79|Au|gold|196.9666|19.3|1064.18|2856|2.214|2.5|174|9.2256|2,8,18,32,18,1|11
80|Hg|mercury|200.592|13.5336|-38.837|356.73|96.1|1.5|171|10.4375|2,8,18,32,18,2|12
81|Tl|thallium|204.38|11.8|304|1473|15|1.2|156|6.1083|2,8,18,32,18,3|13
82|Pb|lead|207.2|11.3|327.46|1749|20.8|1.5|154|7.4167|2,8,18,32,18,4|14
83|Bi|bismuth|208.9804|9.79|271.4|1564|107|2.25|143|7.2855|2,8,18,32,18,5|15
84|Po|polonium||9.2|254|962|40||135|8.4181|2,8,18,32,18,6|16
85|At|astatine|||302||||127|9.3175|2,8,18,32,18,7|17
86|Rn|radon|||-71|-61.7|||120|10.7485|2,8,18,32,18,8|18
87|Fr|francium|||27|||||4.0727|2,8,18,32,18,8,1|1
88|Ra|radium||5|700|||||5.2784|2,8,18,32,18,8,2|2
`;
  /* how a clean piece looks at 20 °C: kind = which of the few portraits to build, colour for painting (estimate), words */
  const LOOK = {
    1: ['tube', '#e8648c', 'a clear gas'], 2: ['tube', '#ffd9a0', 'a clear, quiet gas'], 3: ['cutmetal', '#cfcfca', 'a very soft silvery metal, kept under oil'], 4: ['greymetal', '#9aa0a3', 'a hard grey metal; its dust is poisonous'], 5: ['darkcrystal', '#2b2523', 'a dark, very hard solid'],
    6: ['darkcrystal', '#33363a', 'graphite: soft, dark grey, slippery'], 7: ['tube', '#b98ad9', 'a clear gas'], 8: ['tube', '#c9c4d8', 'a clear gas'], 9: ['palegas', '#f3f1c4', 'a pale yellow gas that attacks almost everything'], 10: ['tube', '#ff5a1f', 'a clear, quiet gas; glows orange-red in a tube'],
    11: ['cutmetal', '#d2d2cc', 'a soft silvery metal, kept under oil'], 12: ['silvermetal', '#c4c7c9', 'a light silvery metal'], 13: ['silvermetal', '#d3d7da', 'a light silvery metal'], 14: ['darkcrystal', '#5d6670', 'a blue-grey crystal that shines like a mirror'], 15: ['powder', '#8e2f22', 'red phosphorus: a dark red powder'],
    16: ['lump', '#f0d731', 'a yellow, brittle lump'], 17: ['palegas', '#d6e26a', 'a yellow-green, poisonous gas'], 18: ['tube', '#a78bea', 'a clear, quiet gas; glows violet in a tube'], 19: ['cutmetal', '#c6c6c2', 'a very soft silvery metal, kept under oil'], 20: ['silvermetal', '#cfccbf', 'a silvery metal that dulls in air'],
    21: ['silvermetal', '#d0cfca', 'a silvery metal'], 22: ['greymetal', '#a9acae', 'a grey metal'], 23: ['greymetal', '#a4a8ad', 'a grey metal'], 24: ['silvermetal', '#cdd3d8', 'a hard, very shiny metal'], 25: ['greymetal', '#a19f9b', 'a grey, brittle metal'], 26: ['greymetal', '#a3a5a6', 'a grey metal'], 27: ['greymetal', '#a8abb3', 'a blue-grey metal'],
    28: ['silvermetal', '#c9c5b6', 'a silvery metal, faintly yellow'], 29: ['copper', '#c8734a', 'a red-brown metal'], 30: ['greymetal', '#aab1b8', 'a blue-grey metal'], 31: ['silvermetal', '#c7cbd0', 'a silvery metal that melts in the hand'], 32: ['darkcrystal', '#8d9091', 'a grey-white crystal, shiny and brittle'], 33: ['darkcrystal', '#7b7c7e', 'a grey, brittle, poisonous solid'],
    34: ['darkcrystal', '#5a5b5f', 'a dark grey solid'], 35: ['liquid', '#7a1f0f', 'a dark red-brown liquid with a brown vapour'], 36: ['tube', '#c9d6ff', 'a clear, quiet gas; glows whitish in a tube'], 37: ['cutmetal', '#c9c8c2', 'a very soft silvery metal, sealed in glass'], 38: ['silvermetal', '#cfcbb8', 'a silvery metal that dulls in air'],
    47: ['silvermetal', '#e6e7e7', 'a white, very shiny metal'], 50: ['silvermetal', '#d4d5d3', 'a white, soft metal'], 53: ['darkcrystal', '#3a2f45', 'shiny grey-black flakes; violet vapour when warmed'], 55: ['cutmetal', '#d9c98a', 'a pale golden metal, sealed in glass'], 74: ['greymetal', '#a3a5a8', 'a hard grey metal'],
    79: ['gold', '#e6b422', 'a yellow metal'], 80: ['liquid', '#d0d3d6', 'a silvery liquid metal'], 82: ['greymetal', '#7e848b', 'a soft, dull grey metal'], 83: ['darkcrystal', '#c9b9b4', 'a pinkish metal, often with rainbow colours on its skin']
  };
  const HALF = { 5: 1, 14: 1, 32: 1, 33: 1, 51: 1, 52: 1 };                 // in between: the six usually called metalloids (IUPAC sets no list)
  const NON = { 1: 1, 2: 1, 6: 1, 7: 1, 8: 1, 9: 1, 10: 1, 15: 1, 16: 1, 17: 1, 18: 1, 34: 1, 35: 1, 36: 1, 53: 1, 54: 1, 85: 1, 86: 1 };
  const kindOf = Z => HALF[Z] ? 'metalloid' : NON[Z] ? 'non-metal' : Z > 108 ? 'not known' : 'metal';
  const EL = {}, BY = {}, n0 = s => s === '' || s == null ? null : +s;
  for (const l of RAW.trim().split('\n')) {
    const q = l.trim().split('|'), Z = +q[0], sh = q[11].split(',').map(Number), L = LOOK[Z] || [];
    const e = { Z, sym: q[1], name: q[2], mass: n0(q[3]), density: n0(q[4]), melt: n0(q[5]), boil: n0(q[6]), resist: n0(q[7]), mohs: n0(q[8]), radius: n0(q[9]), ion: n0(q[10]), shells: sh, group: +q[12], period: Z === 46 ? 5 : sh.length, kind: kindOf(Z), look: L[2] || '', portrait: L[0] || '', colour: L[1] || '' };
    /* outer electrons: those in the last shell. For groups 3–12 this is 1 or 2 and does not name the family */
    e.outer = Z === 46 ? null : sh[sh.length - 1]; EL[Z] = e; BY[e.sym] = e;
  }
  /* state at Tc, from the table. Below `melt` solid, above `boil` gas (carbon, arsenic, phosphorus: straight to gas) */
  function stateAt(x, Tc) { const e = el(x), t = Tc == null ? 20 : Tc; if (e.Z === 2) return 'gas'; if (e.boil != null && t >= e.boil) return 'gas'; if (e.melt == null || e.Z === 15) return 'solid'; return t < e.melt ? 'solid' : 'liquid'; }
  const el = x => typeof x === 'object' ? x : typeof x === 'number' ? EL[x] : BY[x];
  /* molecules of the gases: two atoms for H N O F Cl, one for the quiet gases. Density at Tc and 1 atm, g/cm³, ideal gas */
  const PAIR = { 1: 2, 7: 2, 8: 2, 9: 2, 17: 2 };
  const gasDensity = (x, Tc) => { const e = el(x); return e.mass * (PAIR[e.Z] || 1) * ATM / (RG * ((Tc == null ? 20 : Tc) + K0)) * 1e-6; };
  const gramsPerCube = x => { const e = el(x); return stateAt(e, 20) === 'gas' ? gasDensity(e, 20) : e.density; };
  /* all 118: how many are metals? 92 surely metals, 6 in between, 18 not metals, 2 (Ts, Og) unknown; 109 and up have never been seen as a lump */
  function countKinds() { const c = { metal: 0, metalloid: 0, 'non-metal': 0, 'not known': 0 }; for (let Z = 1; Z <= 118; Z++) c[Z === 117 || Z === 118 ? 'not known' : HALF[Z] ? 'metalloid' : NON[Z] ? 'non-metal' : 'metal']++; return c; }
  Object.assign(M, { EL, BY, el, stateAt, gasDensity, gramsPerCube, kindOf, countKinds, NA });

  /* ============================================================
     1. CELL — two cubes on a balance
     ============================================================ */
  const CUBES = ['Mg', 'Al', 'Fe', 'Cu', 'Ag', 'W', 'Au', 'Pb'];
  const atomsPerNm3 = x => { const e = el(x); return e.density * NA / e.mass * 1e-21; };       // whole number to draw: Math.round
  const TENTH = NA / 10;                                          // "the same number of atoms": 6.02 × 10²² (a tenth of a mole), 4 to 21 g a pan
  /* weigh(left, right, 'size'|'atoms') → grams on each pan, which side sinks ('left'|'right'|'level'), width of each lump cm */
  function weigh(a, b, rule) {
    a = el(a); b = el(b); const at = rule === 'atoms', L = at ? a.mass / 10 : a.density, R = at ? b.mass / 10 : b.density;
    return { left_g: L, right_g: R, sinks: Math.abs(L - R) < 1e-9 ? 'level' : L > R ? 'left' : 'right', leftWidth_cm: at ? Math.cbrt(L / a.density) : 1, rightWidth_cm: at ? Math.cbrt(R / b.density) : 1, atoms: at ? [TENTH, TENTH] : [atomsPerNm3(a) * 1e21, atomsPerNm3(b) * 1e21] };
  }
  /* the beam: a damped swing about its rest angle. rest = 0.35 rad × (difference / heavier pan), + = right pan down. Period 1.6 s, fades in
     about 6 s (this lab's own balance: any real one differs). Step any dt */
  const balanceNew = () => ({ a: 0, v: 0, still: true });
  function balanceStep(S, dt, left_g, right_g) {
    const top = Math.max(left_g, right_g, 1e-9), rest = 0.35 * (right_g - left_g) / top, w = 2 * Math.PI / 1.6, g = 0.7, wd = Math.sqrt(w * w - g * g);
    const x = S.a - rest, q = (S.v + g * x) / wd, e = Math.exp(-g * dt), c = Math.cos(wd * dt), s = Math.sin(wd * dt); S.a = rest + e * (x * c + q * s); S.v = e * (S.v * c - (g * S.v + w * w * x) / wd * s);
    S.rest = rest; S.still = Math.abs(S.a - rest) < 2e-3 && Math.abs(S.v) < 5e-3; if (S.still) { S.a = rest; S.v = 0; } return S;
  }
  Object.assign(M, { CUBES, atomsPerNm3, weigh, balanceNew, balanceStep });

  /* ============================================================
     2. GROUPS — fold the ribbon
     fold({rows:[2,8,8,18], gap, heRight}) puts Z = 1 … last on a grid. gap: empty places opened after the second place in every row of 8 or fewer (rows of 3 or
     longer only); heRight: helium moved to the last column. Rows past the list keep the last length.
     ============================================================ */
  function fold(o) {
    const last = o.last || 38, rows = (o.rows || [2, 8, 8, 18]).slice(), gap = o.gap || 0, cells = []; let Z = 1, r = 0;
    while (Z <= last) { const len = Math.max(1, rows[Math.min(r, rows.length - 1)]); for (let c = 0; c < len && Z <= last; c++, Z++) cells.push({ Z, row: r, col: c + (c >= 2 && len > 2 && len <= 8 ? gap : 0) }); r++; }
    const width = cells.reduce((m, c) => Math.max(m, c.col), 0) + 1; if (o.heRight && rows[0] === 2) { const h = cells.find(c => c.Z === 2); if (h) h.col = width - 1; }
    return { cells, rows: r, width };
  }
  const columnOf = (F, Z) => { const c = F.cells.find(q => q.Z === Z); return F.cells.filter(q => q.col === c.col).map(q => q.Z); };
  /* a family = two or more places, all of the same group in the real table. Hydrogen over lithium is let pass: "the odd one out" */
  const sameFamily = Zs => { const g = Zs.filter(z => z !== 1).map(z => EL[z].group); return Zs.length > 1 && g.length > 0 && g.every(x => x === g[0]); };
  /* judge(F) → {families: columns that are, mixed: columns that are not, lined: Li Na K Rb stand in one column with no stranger among them (hydrogen let pass), quiet: the same for He Ne Ar Kr, done} */
  function judge(F) {
    const col = {}; for (const c of F.cells) (col[c.col] = col[c.col] || []).push(c.Z); let ok = 0, no = 0; for (const k in col) if (col[k].length > 1) sameFamily(col[k]) ? ok++ : no++;
    const at = z => (F.cells.find(q => q.Z === z) || {}).col, line = L => at(L[0]) !== undefined && L.every(z => at(z) === at(L[0])) && col[at(L[0])].every(z => z === 1 || L.indexOf(z) >= 0); return { families: ok, mixed: no, lined: line([3, 11, 19, 37]), quiet: line([2, 10, 18, 36]), done: no === 0 && line([3, 11, 19, 37]) && line([2, 10, 18, 36]) };
  }
  /* what happens to a small piece in cold water, for the dip. Gases bubble through. 'attacks' = fluorine: it tears water itself apart */
  const DIP = { 1: 'nothing', 2: 'nothing', 3: 'fizzes', 4: 'nothing', 5: 'nothing', 6: 'nothing', 7: 'nothing', 8: 'nothing', 9: 'attacks', 10: 'nothing', 11: 'races', 12: 'few bubbles', 13: 'nothing', 14: 'nothing', 15: 'nothing', 16: 'nothing', 17: 'dissolves', 18: 'nothing', 19: 'burns', 20: 'fizzes', 35: 'dissolves', 36: 'nothing', 37: 'bursts', 38: 'fizzes', 55: 'bursts' };
  const dip = Z => DIP[Z] || (Z >= 21 && Z <= 34 ? 'nothing' : '');
  /* what a column's height can show, 0 … 1 of the tallest among 1–38. 'wide' = radius, 'melts' = melting point (above −273 °C), 'holds' = pull on the outer electron */
  const SHOW = { wide: e => e.radius, melts: e => (e.melt != null ? e.melt : e.Z === 6 ? 3825 : e.Z === 33 ? 603 : -272.2) + K0, holds: e => e.ion }, _t = {};
  const heightOf = (Z, what) => { if (!_t[what]) { let m = 0; for (let z = 1; z <= 38; z++) m = Math.max(m, SHOW[what](EL[z])); _t[what] = m; } return SHOW[what](EL[Z]) / _t[what]; };
  /* places in the line where the value is higher than at both neighbours */
  const peaks = (what, last) => { const L = []; for (let z = 2; z < (last || 38); z++) if (SHOW[what](EL[z]) > SHOW[what](EL[z - 1]) && SHOW[what](EL[z]) > SHOW[what](EL[z + 1])) L.push(z); return L; };
  Object.assign(M, { fold, columnOf, sameFamily, judge, dip, heightOf, peaks });

  /* ============================================================
     3. METALS — hammer, circuit, flame
     Lumps 1–10. hammer: what one good blow does. Circuit: a 1 cm cube between plates, in series with a 6 V battery and a filament lamp of 100 ohm (6 V, 60 mA).
     ============================================================ */
  const LUMPS = [
    { sym: 'Cu', shine: true, hammer: 'spreads', }, { sym: 'Fe', shine: true, hammer: 'dents' }, { sym: 'Al', shine: true, hammer: 'spreads' }, { sym: 'Na', shine: true, hammer: 'squashes', cuts: true }, { sym: 'Hg', shine: true, hammer: 'splashes' },
    { sym: 'Si', shine: true, hammer: 'shatters' }, { sym: 'C', shine: true, hammer: 'crumbles' }, { sym: 'S', shine: false, hammer: 'shatters' }, { sym: 'I', shine: true, hammer: 'crushes' }, { sym: 'Bi', shine: true, hammer: 'shatters' }];
  /* Silicon, PURE. Electrons shaken loose per cm³: 1.541e15 T^1.712 exp(−Eg/2kT) (Couderc, Amara & Lemiti, J. Appl. Phys. 115, 093705, 2014; 9.65e9 at 300 K, Altermatt), Eg = 1.17 − 4.73e-4 T²/(T + 636) eV (Varshni form, Thurmond 1975).
     How easily they move, cm²/(V·s): Arora, Hauser & Roulston 1982, light doping: 88 t^−0.57 + 1252 t^−2.33 and 54.3 t^−0.57 + 407 t^−2.23, t = T/300.
     A cube comes to 600 000 ohm at 20 °C, 340 000 at 27, 450 at 150. (Older books say 230 000: an older count of loose electrons.) One part in a thousand million of phosphorus would bring the cold cube
     down to about 90 ohm: a school lump of silicon is NOT pure and may light the lamp cold. */
  function siRho(Tc, dope_cm3) { const T = Tc + K0, t = T / 300, Eg = 1.17 - 4.73e-4 * T * T / (T + 636), ni = 1.541e15 * Math.pow(T, 1.712) * Math.exp(-Eg / (2 * 8.617333262e-5 * T)), D = dope_cm3 || 0, n = D / 2 + Math.sqrt(D * D / 4 + ni * ni), p = ni * ni / n; return 1e-2 / (QE * (n * (88 * Math.pow(t, -0.57) + 1252 * Math.pow(t, -2.33)) + p * (54.3 * Math.pow(t, -0.57) + 407 * Math.pow(t, -2.23)))); }
  /* metals: CRC values at 273, 293, 300, 500 K joined by straight lines and carried on to 300 °C the same way (iron and aluminium a few per cent low there) */
  const RT = { Cu: [1.543, 1.678, 1.725, 3.090], Fe: [8.57, 9.61, 9.98, 23.7], Al: [2.417, 2.650, 2.733, 4.99] };
  /* resistivity, ohm·m, of a lump at Tc (0–300). Sodium: CRC to its melting point, liquid 9.6e-8 and rising (estimate). Mercury 95.8 at 20 °C (Lange), +0.09 % a degree (estimate). Graphite 1375e-8 (Lange), falling
     0.05 % a degree (estimate). Bismuth 129e-8 at 20 °C (Lange), +0.45 % a degree, halved on melting (estimate). Sulfur 2e15 (Lange), iodine 1.3e7 (Lange, 0 °C): kept constant */
  function rhoAt(sym, Tc) {
    if (sym === 'Si') return siRho(Tc); const t = Tc + K0, r = RT[sym]; if (r) { const X = [273.15, 293, 300, 500]; let i = 0; while (i < 2 && t > X[i + 1]) i++; return 1e-8 * (r[i] + (r[i + 1] - r[i]) * (t - X[i]) / (X[i + 1] - X[i])); }
    if (sym === 'Na') return Tc < 97.794 ? 1e-8 * (4.77 + (Tc - 20) * 0.022) : 1e-8 * (9.6 + (Tc - 97.8) * 0.035); if (sym === 'Hg') return 95.8e-8 * (1 + 9e-4 * (Tc - 20)); if (sym === 'C') return 1375e-8 * (1 - 5e-4 * (Tc - 20)); if (sym === 'Bi') return Tc < 271.4 ? 129e-8 * (1 + 4.5e-3 * (Tc - 20)) : 128e-8; if (sym === 'S') return 2e15; if (sym === 'I') return 1.3e7;
    const e = BY[sym]; return e && e.resist ? e.resist * 1e-8 : NaN;
  }
  const cubeOhm = (sym, Tc) => rhoAt(sym, Tc) * 100;             // 1 cm cube: ρ·L/A
  const LAMP = { V: 6, R: 100, glow: 0.015 };                     // battery volts, lamp ohm, amperes at which the eye first sees the filament (a quarter of full; estimate)
  /* the circuit: {ohm, amps, bright 0…1 of full power, glows} */
  function lampAt(sym, Tc) { const ohm = cubeOhm(sym, Tc), I = LAMP.V / (LAMP.R + ohm); return { ohm, amps: I, bright: I < LAMP.glow ? 0 : Math.pow(I * LAMP.R / LAMP.V, 2), glows: I >= LAMP.glow }; }
  /* the dial reading at which a cube first lights the lamp, °C (−1: at once; NaN: never below 300) */
  function firstGlow(sym) { if (lampAt(sym, 20).glows) return -1; if (!lampAt(sym, 300).glows) return NaN; let a = 20, b = 300; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; lampAt(sym, m).glows ? b = m : a = m; } return b; }
  /* flame: what the lump does at Tc. Iodine gives violet vapour from about 60 °C on, melts at 114 */
  function flameAt(sym, Tc) { const e = BY[sym], st = sym === 'S' ? (Tc < 115 ? 'solid' : 'liquid') : stateAt(e, Tc); return { state: st, vapour: sym === 'I' && Tc > 60 && st !== 'gas' }; }
  /* the tray: true kind, and which of the three tests speak for it. A metal's tests: shines, is not broken by the hammer, lights the cold lamp */
  function trays(sym) {
    const L = LUMPS.find(q => q.sym === sym), whole = !/shatter|crumble|crush/.test(L.hammer), cold = lampAt(sym, 20).glows, hot = lampAt(sym, 250).glows, kind = BY[sym].kind;
    const says = { shine: L.shine ? 'metal' : 'non-metal', hammer: whole ? 'metal' : 'not a metal', lamp: cold ? 'metal' : hot ? 'metalloid' : 'non-metal' };
    const fits = { shine: kind === 'non-metal' ? !L.shine : L.shine, hammer: kind === 'metal' ? whole : !whole, lamp: kind === 'metal' ? cold : kind === 'metalloid' ? !cold && hot : !cold && !hot };
    return { kind, says, fits, agree: ['shine', 'hammer', 'lamp'].filter(k => fits[k]), against: ['shine', 'hammer', 'lamp'].filter(k => !fits[k]) };
  }
  Object.assign(M, { LUMPS, siRho, rhoAt, cubeOhm, LAMP, lampAt, firstGlow, flameAt, trays });

  /* ============================================================
     4. GAP — an element nobody has seen
     Holes and the solid neighbours whose cubes can be weighed. year = when the element was found (as a substance).
     ============================================================ */
  const HOLES = { Ge: { col: ['Si', 'Sn'], row: ['Ga', 'As'] }, Ga: { col: ['Al', 'In'], row: ['Zn', 'Ge'] }, Cu: { col: ['Ag'], row: ['Ni', 'Zn'] }, Se: { col: ['S', 'Te'], row: ['As'] }, K: { col: ['Na', 'Rb'], row: ['Ca'] } };
  const FOUND = { Ge: 1886, Ga: 1875, Sc: 1879, In: 1863, Rb: 1861, Ar: 1894 };
  /* arsenic melts only under pressure: 817 °C at 37 atm (CRC). Used for the melting forecast alone */
  const MELT = x => x === 'As' ? 817 : BY[x].melt;
  /* forecast(hole, {use:['Si',…] or 'column'|'row'|'all', what:'density'|'melt'|'mass'}) → {value, used, truth, off (share)} : a plain mean of the chosen neighbours */
  function forecast(hole, o) {
    o = o || {}; const h = HOLES[hole], what = o.what || 'density', u = Array.isArray(o.use) ? o.use : o.use === 'column' ? h.col : o.use === 'row' ? h.row : h.col.concat(h.row), f = x => what === 'melt' ? MELT(x) : BY[x][what]; if (!u.length) return { value: NaN, used: [], truth: f(hole), off: NaN };
    const v = u.reduce((s, x) => s + f(x), 0) / u.length, t = f(hole); return { value: v, used: u, truth: t, off: (v - t) / t };
  }
  /* the guessed cube against the sealed box: level when within 2 % (the pointer's width) */
  const seal = (hole, guess_g) => { const t = BY[hole].density, d = (guess_g - t) / t; return { box_g: t, diff_g: guess_g - t, sinks: Math.abs(d) < 0.02 ? 'level' : d > 0 ? 'guess' : 'box', within: Math.abs(d) }; };
  /* Mendeleev 1871 (eka-silicium) and Winkler 1886: Scientific American, "Germanium" (reprints both columns); today: CIAAW, CRC */
  const EKA = { Ge: { by1871: { mass: 72, density: 5.5, oxide: 4.7 }, found: 1886, finder: 'Clemens Winkler', first: { mass: 72.32, density: 5.469, oxide: 4.703 }, today: { mass: 72.630, density: 5.323 } },
    /* gallium: first weighed 4.7; Mendeleev wrote that it must be about 5.9, and the second, purer sample gave 5.9 (Wikipedia "Gallium", citing histories) */
    Ga: { by1871: { mass: 68, density: 5.9 }, found: 1875, finder: 'Paul-Émile Lecoq de Boisbaudran', first: { density: 4.7 }, second: { density: 5.9 }, today: { mass: 69.723, density: 5.91 } } };
  Object.assign(M, { HOLES, FOUND, forecast, seal, EKA });

  /* ============================================================
     5. WHY — shells and the spring scale
     ============================================================ */
  /* the atom built up one proton and one electron at a time, Z = 1 … 20 (and any in the table): shells, which shell the newest electron went to, new row?, family */
  function buildUp(Z) { const e = EL[Z], p = EL[Z - 1], s = e.shells, k = p ? s.findIndex((v, i) => v !== (p.shells[i] || 0)) : 0; return { Z, sym: e.sym, shells: s, landed: k + 1, newRow: !p || s.length > p.shells.length, outer: e.outer, full: [2, 10, 18, 36, 54, 86].indexOf(Z) >= 0, pull: e.ion, width_pm: 2 * e.radius, shield: Z - e.outer, group: e.group, period: e.period }; }
  /* pull (the scale's own units = eV), for the reading; and the energy the hand has put in when the electron has been drawn to x times the atom's radius: from a charge of +1 left behind, W = ion·(1 − 1/x) */
  const pullSoFar = (Z, x) => EL[Z].ion * (1 - 1 / Math.max(1, x));
  /* how big each shell is drawn, pm: Slater's rules (1930): r = n*² × 52.9 / (Z − shield). Good for ORDER and spacing only (estimate); the outermost is set to the table's radius */
  function shellRadii(Z) {
    const s = EL[Z].shells, NS = [1, 2, 3, 3.7, 4.0, 4.2], out = []; for (let i = 0; i < s.length; i++) { let sh = i === 0 ? 0.3 * (Math.min(2, s[0]) - 1) : 0.35 * (s[i] - 1); for (let j = 0; j < i; j++) sh += s[j] * (j === i - 1 ? 0.85 : 1); out.push(NS[i] * NS[i] * 52.918 / Math.max(1, Z - sh)); }
    const k = EL[Z].radius / out[out.length - 1]; if (s.length === 1) return [EL[Z].radius]; out[out.length - 1] *= k; for (let i = 0; i < out.length - 1; i++) out[i] = Math.min(out[i], out[i + 1] * 0.7); for (let i = out.length - 2; i >= 0; i--) out[i] = Math.min(out[i], out[i + 1] * 0.7); return out;
  }
  Object.assign(M, { buildUp, pullSoFar, shellRadii });

  /* ============================================================
     6. REACTIVITY — metals in water, and halogens with hot iron
     ------------------------------------------------------------
     HEAT is not the cause. kJ given out per mole of metal, metal + water → hydroxide in water + hydrogen: LibreTexts, "Reactions of Group 1 elements with water" (Li 222, Na 184, K 196, Rb 195, Cs 203). Calcium 431,
     magnesium 353 (to solid hydroxide): from CRC heats of formation. Per gram it FALLS down the family: 32, 8.0, 5.0, 2.3, 1.5.
     What rises is the SPEED. No published table of timings was found (searched). `front`, mm a second, how fast a piece is eaten inward, is an ESTIMATE chosen from what demonstrations report: lithium fizzes for about half a
     minute, sodium a few seconds, potassium a second or two, rubidium and caesium burst at once. Only the order is sure.
     Francium: NIST gives 4.07 eV against caesium's 3.89, so its electron is held a little HARDER: "even wilder than caesium" is not safe to say.
     ============================================================ */
  const WATER = {
    Li: { kJ: 222, e: 1, front: 0.05, does: 'fizzes', flame: '' }, Na: { kJ: 184, e: 1, front: 0.5, does: 'melts to a ball and races', flame: '' }, K: { kJ: 196, e: 1, front: 1.5, does: 'melts, races, and its hydrogen burns', flame: 'lilac' }, Rb: { kJ: 195, e: 1, front: 30, does: 'bursts', flame: 'red-violet' }, Cs: { kJ: 203, e: 1, front: 100, does: 'bursts', flame: 'blue-violet' },
    Mg: { kJ: 353, e: 2, front: 0, does: 'a few bubbles, then almost nothing', flame: '' }, Ca: { kJ: 431, e: 2, front: 0.02, does: 'sinks and fizzes gently', flame: '' }
  };
  const PIECE = { rice: 0.02, pea: 0.11 };                        // cm³: a grain of rice, a pea 6 mm across
  const heatPerGram = sym => WATER[sym].kJ / BY[sym].mass;     // kJ/g
  const floats = sym => BY[sym].density < 0.998;                   // on water at 20 °C
  /* waterNew(sym, 'rice'|'pea') → S; waterStep(S, dt): any dt. S: r_mm left, mass_g, used 0…1, H2_mL (20 °C, dry), heat_J, power_W, stage, done. Magnesium: a skin of 2 bubbles' worth, then stops */
  function waterNew(sym, size) { const V = PIECE[size] || size, e = BY[sym], w = WATER[sym], r0 = 10 * Math.cbrt(3 * V / (4 * Math.PI)); return { sym, t: 0, r0, r_mm: r0, mass0_g: V * e.density, mass_g: V * e.density, used: 0, H2_mL: 0, heat_J: 0, power_W: 0, floats: floats(sym), melted: false, stage: 'drops in', done: false, lasts_s: w.front ? r0 / w.front : Infinity }; }
  function waterStep(S, dt) {
    const w = WATER[S.sym], e = BY[S.sym], u0 = S.used; S.t += dt; S.r_mm = Math.max(0, S.r0 - w.front * S.t); S.used = w.front ? 1 - Math.pow(S.r_mm / S.r0, 3) : 2e-4 * (1 - Math.exp(-S.t / 20)); S.mass_g = S.mass0_g * (1 - S.used);
    const mol = S.mass0_g / e.mass * S.used; S.H2_mL = mol * w.e / 2 * RG * 293.15 / ATM * 1e6; S.heat_J = mol * w.kJ * 1000; S.power_W = dt > 0 ? (S.used - u0) * S.mass0_g / e.mass * w.kJ * 1000 / dt : 0;
    /* sodium, potassium, rubidium and caesium melt (98 °C and less); lithium (180 °C) stays solid: the water cools it faster than it heats */
    S.melted = e.melt < 100 && S.used > 0.05; S.done = w.front ? S.r_mm <= 0 : S.t > 30; S.stage = S.done ? (w.front ? 'gone' : 'still there') : w.does; return S;
  }
  /* The first instants (Mason et al., Nature Chemistry 7, 250, 2015; a drop of sodium–potassium alloy): electrons leave the metal almost at once, the drop is left +, and spikes stand out within a millisecond: seen 0.4 ms after it enters
     (Nature news 2015.16771). spikes(t s) → length as a share of the drop's radius, for drawing (size: estimate) */
  const spikes = t => t <= 0 ? 0 : 1.2 / (1 + Math.exp(-(t - 3.5e-4) / 6e-5));
  /* The other side of the table: atoms that TAKE an electron. grip = energy given out when one is taken, eV: electron affinities, PubChem. Fluorine's is SMALLER than chlorine's although fluorine reacts hardest: do not rank by it.
     iron = heat given out per mole of iron, kJ: FeCl₃ 399.5, FeBr₃ 268.2, FeI₂ 104.6 (CRC). Seen with hot iron wool (RSC, "Halogen reactions with iron wool"): iodine only a dull glow while it is heated */
  const TAKERS = { Cl: { grip: 3.617, iron: 399.5, does: 'glows bright and gives brown smoke', bright: 1 }, Br: { grip: 3.365, iron: 268.2, does: 'glows, less brightly', bright: 0.5 }, I: { grip: 3.059, iron: 104.6, does: 'a dull glow, only while it is heated', bright: 0.15 }, Ar: { grip: 0, iron: 0, does: 'nothing', bright: 0 } };
  Object.assign(M, { WATER, PIECE, heatPerGram, floats, waterNew, waterStep, spikes, TAKERS });
    return M;
  })();

  /* ============================================================
     SET-UPS AND STATE
     ============================================================ */
  const SETUPS = [
    { value: 'cell', label: 'Gold against lead', teaches: ['A3.1'] },
    { value: 'groups', label: 'Fold the ribbon', teaches: ['A3.2'] },
    { value: 'metals', label: 'Hammer, lamp, flame', teaches: ['A3.3'] },
    { value: 'gap', label: 'The sealed box', teaches: ['A3.4'] },
    { value: 'why', label: 'Pull one electron', teaches: ['A3.4'] },
    { value: 'reactivity', label: 'Next one down', teaches: ['A3.5'] }
  ];
  const OPEN = {
    cell: { left: 'Au', right: 'Pb', rule: 'size', put: 0, nano: false },
    groups: { folded: 0, len: 6, len4: 8, gap: 0, he: 0, tall: 'wide', dipc: -1 },
    metals: { lump: 6, blow: 0, wired: 0, Tc: 20, tray: 'none' },
    gap: { hole: 'Ge', use: 'all', guess: 2, sent: 0, broken: 0 },
    why: { Z: 10, off: 0, view: 'shells' },
    reactivity: { side: 'water', metal: 'Li', size: 'pea', drop: 0, cam: 0, gas: 'Cl', near: 'bench' }
  };
  const BASE = Object.assign({ setup: 'cell', pre: 0, live: 0 }, ...SETUPS.map(s => OPEN[s.value]));
  const preset = o => Object.assign({}, BASE, o, { pre: 1 });
  const is = (...v) => S => v.indexOf(S.p.setup) >= 0;
  const REST = { put: 0, folded: 0, dipc: -1, blow: 0, wired: 0, Tc: 20, tray: 'none', sent: 0, broken: 0, off: 0, drop: 0 }, handOf = p => Object.keys(REST).map(k => p[k]).join();
  const viewOf = p => p.setup + (p.setup === 'reactivity' ? p.side + p.near : ''), camFit = S => { const v = viewOf(S.p); if (!S.cam || S.camFor !== v) { S.cam = Camera({ theta: -1.5, phi: 0.2, dist: 0.9, target: [0, 0, 0.1], fov: 0.62 }); S.cam.minDist = 0.12; S.cam.maxDist = 6; S.camFor = v; } };
  /* what a run is made with: change any of it by hand and the run starts again from nothing done, so it can be predicted first */
  const MAKE = { cell: ['left', 'right', 'rule'], groups: [], metals: ['lump'], gap: ['hole'], why: [], reactivity: ['side', 'metal', 'size', 'gas'] }, makeOf = p => p.setup + MAKE[p.setup].map(k => p[k]).join();
  function setup(S) {
    const p = S.p;
    if (!p.pre && S.cam && S._su !== undefined && S._su !== p.setup) Object.assign(p, OPEN[p.setup]);
    else if (!p.pre && !S.t && S._su === p.setup && S._hand === handOf(p)) Object.assign(p, REST);
    else if (!p.pre && S.cam && S._su === p.setup && S._make !== makeOf(p)) Object.assign(p, REST);
    S.live = !!p.live; p.live = 0; p.pre = 0; S._su = p.setup; S._make = makeOf(p); S._hand = handOf(p); S.log = S.log || { cell: {}, pulls: {}, trays: {}, lumps: {}, runs: {}, gaps: {}, seen: {} }; S.ts = 0; S.ta = 0; S.hist = [];
    ({ cell: setCell, groups: setGroups, metals: setMetals, gap: setGap, why: setWhy, reactivity: setReact })[p.setup](S); camFit(S);
  }
  const stepper = { cell: stepCell, groups: stepGroups, metals: stepMetals, gap: stepGap, why: stepWhy, reactivity: stepReact }, seenKey = p => p.setup + (p.setup === 'reactivity' ? p.side : '');
  function step(S, dt) { S.ta += dt; stepper[S.p.setup](S, dt); S._hand = handOf(S.p); const k = seenKey(S.p); if (!S.log.seen[k] && ASK[S.p.setup](S).done(S)) S.log.seen[k] = 1; }
  const seen = S => !!S.log && !!S.log.seen[seenKey(S.p)];              // has the student watched this room's result?
  const to = (v, w, d) => v + clamp(w - v, -d, d);

  /* ---------- 1. cell ---------- */
  function setCell(S) { const p = S.p, n = S.live ? 0 : p.put; p.put = clamp(Math.round(p.put), 0, 2); S.cast = [n > 0 ? 1 : 0, n > 1 ? 1 : 0]; S.W = M.weigh(p.left, p.right, p.rule); S.bal = M.balanceNew(); S.rest = n === 2 ? 2 : 0; if (n === 2) { M.balanceStep(S.bal, 40, S.W.left_g, S.W.right_g); } }
  /* a cast takes 2.4 s: the tile goes in (0–0.35), the mould glows (0.35–0.6), the cube is set on its pan (0.6–1) */
  function stepCell(S, dt) { const p = S.p; S.ts += dt; p.put = clamp(Math.round(p.put), 0, 2); for (let i = 0; i < 2; i++) { const on = p.put > i; if (!on) S.cast[i] = Math.max(0, S.cast[i] > 0.99 ? 0 : S.cast[i] - dt * 2); else if (i === 0 || S.cast[0] >= 1) S.cast[i] = Math.min(1, S.cast[i] + dt / 2.4); }
    const a = S.cast[0] >= 1 ? S.W.left_g : 0, b = S.cast[1] >= 1 ? S.W.right_g : 0; M.balanceStep(S.bal, dt, a, b); if (a && b && S.bal.still) { S.rest += dt; S.log.cell[[p.left, p.right, p.rule].join()] = [p.left, p.right, p.rule, a, b]; } else S.rest = 0; }

  /* ---------- 2. groups ---------- */
  const N38 = 38;
  const layoutOf = p => p.folded ? M.fold({ rows: [2, p.len, p.len, p.len4, p.len4], gap: p.gap, heRight: !!p.he && p.gap > 0 }) : null;
  function setGroups(S) { const p = S.p; S.F = layoutOf(p); S.J = S.F ? M.judge(S.F) : null; S.at = placesOf(S); S.dip = { c: -1, t: 0, u: 0 }; S.walk = 0; S.lay = [p.folded, p.len, p.len4, p.gap, p.he].join(); if (p.dipc >= 0) S.dip = { c: p.dipc, t: 0, u: 0 }; S.dips = S.dips || {}; }
  /* where every sample should stand, in places: x to the right, y back; k = its size. One line is drawn smaller, so that all 38 fit the table */
  function placesOf(S) { const F = S.F; if (!F) return Array.from({ length: N38 }, (_, i) => [(i - 18.5) * 0.0262, -0.02, 0.56]); const w = Math.max(18, F.width), dx = Math.min(0.0545, 0.98 / w), k = Math.min(1, dx / 0.0545); return F.cells.map(c => [(c.col - (F.width - 1) / 2) * dx, 0.17 - c.row * 0.086, k]); }
  function stepGroups(S, dt) {
    const p = S.p, lay = [p.folded, p.len, p.len4, p.gap, p.he].join(); S.ts += dt; if (lay !== S.lay) { S.lay = lay; S.F = layoutOf(p); S.J = S.F ? M.judge(S.F) : null; p.dipc = -1; }
    const T = placesOf(S), g = 1 - Math.exp(-dt * 4.5); S.at.forEach((a, i) => { for (let k = 0; k < 3; k++) a[k] += (T[i][k] - a[k]) * g; });
    if (p.dipc !== S.dip.c) { S.dip = { c: p.dipc, t: 0, u: 0 }; } if (S.dip.c >= 0) { S.dip.u = Math.min(1, S.dip.u + dt / 0.8); if (S.dip.u >= 1) S.dip.t += dt; if (S.dip.t > 0.6) dipped(S).forEach(z => { S.dips[z] = M.dip(z); }); }
  }
  /* the samples of the column that is in the water */
  const dipped = S => S.F && S.dip.c >= 0 ? S.F.cells.filter(c => c.col === S.dip.c).map(c => c.Z) : [];

  /* ---------- 3. metals ---------- */
  const LUMP = p => M.LUMPS[clamp(Math.round(p.lump), 1, 10) - 1].sym;
  function setMetals(S) { const p = S.p, sym = LUMP(p); S.sym = sym; S.T = M.trays(sym); S.hit = p.blow ? 1 : 0; S.swing = 0; S.swingT = -1; S.wire = p.wired ? 1 : 0; S.temp = p.Tc; S.tested = S.log.lumps[sym] = S.log.lumps[sym] || {}; S.placed = p.tray !== 'none' ? 1 : 0; S.lit = M.lampAt(sym, p.Tc); S.verdict = null; judgeTray(S); }
  function judgeTray(S) { const p = S.p; if (p.tray === 'none') { S.verdict = null; return; } const n = ['shine', 'hammer', 'lamp'].filter(k => k === 'shine' || S.tested[k]).length, ok = S.T.kind === p.tray; S.verdict = { ok, n, enough: n >= 3 }; if (ok && n >= 3) S.log.trays[S.sym] = p.tray; }
  function stepMetals(S, dt) {
    const p = S.p; S.ts += dt; if (p.blow && !S.hit) { if (S.swingT < 0) S.swingT = 0; S.swingT += dt; const u = S.swingT / 0.75; S.swing = u < 0.6 ? ease(u / 0.6) : u < 0.72 ? 1 - (u - 0.6) / 0.12 : 0; if (u >= 0.72) { S.hit = 1e-3; S.tested.hammer = 1; } } else if (p.blow) { S.hit = Math.min(1, S.hit + dt / 0.6); S.swingT += dt; const v = clamp((S.swingT - 0.54) / 0.8, 0, 1); S.swing = 0.35 * ease(v); } else { S.hit = 0; S.swingT = -1; S.swing = to(S.swing, 0.35, dt); }
    S.wire = to(S.wire, p.wired ? 1 : 0, dt / 0.5); S.temp = to(S.temp, p.Tc, dt * 70); S.lit = M.lampAt(S.sym, S.temp); if (S.wire > 0.98) { S.tested.lamp = S.tested.lamp || (S.temp < 60 ? 1 : 0); if (S.temp > 180) S.tested.hot = 1; const h = S.hist, l = h[h.length - 1]; if (!l || Math.abs(l[0] - S.temp) > 4) { h.push([S.temp, S.lit.amps * 1000]); h.sort((a, b) => a[0] - b[0]); } }
    const was = S.placed; S.placed = to(S.placed, p.tray === 'none' ? 0 : 1, dt / 0.7); if (was < 1 && S.placed >= 1) judgeTray(S); if (p.tray === 'none') S.verdict = null;
  }

  /* ---------- 4. gap ---------- */
  function setGap(S) { const p = S.p; S.fore = M.forecast(p.hole, { use: p.use }); S.seal = M.seal(p.hole, p.guess); S.sent = p.sent ? 1 : 0; S.bal = M.balanceNew(); S.rest = 0; S.lid = p.broken ? 1 : 0; S.tries = 0; if (p.sent) { M.balanceStep(S.bal, 40, p.guess, S.seal.box_g); S.rest = 2; } }
  function stepGap(S, dt) {
    const p = S.p; S.ts += dt; S.fore = M.forecast(p.hole, { use: p.use }); S.seal = M.seal(p.hole, p.guess); const was = S.sent; S.sent = to(S.sent, p.sent ? 1 : 0, dt / 1.6); if (was < 1 && S.sent >= 1) S.tries++; if (S.sentG !== p.guess && p.sent) S.rest = 0; S.sentG = p.guess;
    M.balanceStep(S.bal, dt, S.sent >= 1 ? p.guess : 0, S.seal.box_g); if (S.sent >= 1 && S.bal.still) { S.rest += dt; if (S.rest > 0.3) S.log.gaps[p.hole] = [p.hole, p.guess, S.seal.box_g]; } else S.rest = 0; if (p.broken && S.rest <= 0.3 && !S.lid) p.broken = 0; S.lid = to(S.lid, p.broken ? 1 : 0, dt / 0.9);
  }

  /* ---------- 5. why ---------- */
  function setWhy(S) { const p = S.p; p.Z = clamp(Math.round(p.Z), 1, 20); S.b = M.buildUp(p.Z); S.R = sizes(p.Z); S.zAt = p.Z; S.pull = p.off ? 1 : 0; S.held = false; S.land = 1; S.freed = p.off ? 1 : 0; S.max = 0; if (p.off) S.log.pulls[p.Z] = S.b.pull; }
  /* shell radii in pm for a drawing: four numbers, 0 = not there */
  const sizes = Z => { const r = M.shellRadii(Z); return [0, 1, 2, 3].map(i => r[i] || 0); };
  function stepWhy(S, dt) {
    const p = S.p; S.ts += dt; p.Z = clamp(Math.round(p.Z), 1, 20); if (p.Z !== S.zAt) { S.zWas = S.zAt; S.zAt = p.Z; S.b = M.buildUp(p.Z); S.land = 0; S.pull = 0; S.freed = 0; p.off = 0; S.max = 0; }
    const R = sizes(p.Z), g = 1 - Math.exp(-dt * 5); S.R = S.R.map((v, i) => v + (R[i] - v) * g); S.land = Math.min(1, S.land + dt / 0.9);
    if (p.off && !S.held) S.pull = Math.min(1, S.pull + dt / 0.9); else if (!S.held && !S.freed) S.pull = Math.max(0, S.pull - dt * 3); S.max = Math.max(S.max, S.pull);
    if (S.pull >= 1 && !S.freed) { S.freed = 1e-3; p.off = 1; S.log.pulls[p.Z] = S.b.pull; } if (S.freed) S.freed = Math.min(1, S.freed + dt / 0.5); if (!p.off && S.freed) { S.freed = 0; S.pull = 0; }
  }
  /* what the spring shows while the hand pulls: it climbs to the full pull, then the electron is free and the spring falls back */
  const springOf = S => S.freed ? S.b.pull : M.pullSoFar(S.p.Z, 1 + 9 * S.pull) * (1 / 0.9);

  /* ---------- 6. reactivity ---------- */
  const SPEED = [1, 0.1, 0.01, 0.001, 0.0001], SPEEDSAY = ['true speed', '10 times slower', '100 times slower', '1,000 times slower', '10,000 times slower'];
  function setReact(S) { const p = S.p; S.w = M.waterNew(p.metal, p.size); S.fall = 0; S.inn = 0; S.pos = [0.02, 0]; S.vel = [0.05, 0.02]; S.trail = []; S.pinkK = 0; S.shat = 0; S.bang = 0; S.rr = (() => { let a = 7; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })(); S.low = 0; S.glowT = 0; S.over = 0; S.big = 0; }
  function stepReact(S, dt) {
    const p = S.p, k = SPEED[clamp(Math.round(p.cam), 0, 4)], h = dt * k;
    if (p.side === 'gas') { S.ts += dt; S.low = to(S.low, p.drop ? 1 : 0, dt / 1.2); if (S.low >= 1) { S.glowT += dt; if (S.glowT > 6) S.over += dt; } else S.glowT = 0; if (S.glowT > 4) S.log.runs['g' + p.gas] = ['gas', p.gas, M.TAKERS[p.gas].iron]; return; }
    if (!p.drop) { S.fall = to(S.fall, 0, dt); return; } if (S.fall < 1) { S.fall = Math.min(1, S.fall + dt / 0.9); return; }
    if (S.w.done) { S.over += dt; return; } S.ts += h; M.waterStep(S.w, h); const w = S.w, vig = M.WATER[p.metal].front; if (!S.hist.length || S.w.t - S.hist[S.hist.length - 1][0] > (w.lasts_s < 1e4 ? w.lasts_s : 30) / 60) S.hist.push([w.t, w.H2_mL]);
    S.pinkK = to(S.pinkK, clamp(w.used * (p.size === 'pea' ? 1 : 0.4), 0, 1), dt * 0.8);
    if (w.floats && vig > 0) { const sp = clamp(vig * 0.16, 0.012, 0.16), rr = S.rr; S.vel[0] += (rr() - 0.5) * sp * 14 * h; S.vel[1] += (rr() - 0.5) * sp * 14 * h; const v = Math.hypot(S.vel[0], S.vel[1]) || 1; S.vel = S.vel.map(q => q / v * sp); S.pos = S.pos.map((q, i) => q + S.vel[i] * h); const d = Math.hypot(S.pos[0], S.pos[1]); if (d > 0.095) { const nx = S.pos[0] / d, ny = S.pos[1] / d, dot = S.vel[0] * nx + S.vel[1] * ny; if (dot > 0) S.vel = [S.vel[0] - 2 * dot * nx, S.vel[1] - 2 * dot * ny]; S.pos = [nx * 0.095, ny * 0.095]; } }
    if (vig >= 30) S.bang = clamp(w.used * 1.0, 0, 1); if (w.done) S.log.runs[p.metal + p.size] = ['water', p.metal, isFinite(w.lasts_s) ? w.lasts_s : NaN, p.size, w.H2_mL];
  }

  /* ---------- 1. two cubes, cast from their boxes, on a balance ---------- */
  const BX = 0.045, BH = 0.215, SPAN = 0.105, MX = -0.225, CW = 0.050, TILE = [[-0.275, -0.125], [-0.185, -0.125]], SLOT = [MX, -0.012, 0.112], OUT = [MX, -0.052, 0.020];
  function drawCell(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A7(), n = nar(g), nano = p.nano;
    const sc = G.scene(S, 'cell' + nano + n, K => {
      K.lab({ w: 1.1, d: 0.62 }); const be = A.beam(K, SPAN, BH, { at: [BX, 0.02, 0] }), cb = [0, 1].map(() => A.lump(K, CW)), tl = [0, 1].map(() => A.cell(K, 0.074, { px: 320 }));
      // the casting machine: a cast-iron body, a slot on top for the tile, a mould with a window
      K.box([0.110, 0.086, 0.100], 'castIron', { at: [MX, 0.012, 0.050], bevel: 0.006 }); K.contact(0.10, { at: [MX, 0, 0] }); K.box([0.084, 0.018, 0.012], 'brass', { at: [MX, -0.012, 0.103], bevel: 0.002 }); K.box([0.078, 0.008, 0.014], 'matt', { at: [MX, -0.012, 0.104], bevel: 0, m: { color: '#0A0D12' } }); K.box([0.066, 0.006, 0.058], 'steel', { at: [MX, -0.031, 0.042], bevel: 0.002 }); const wn = K.box([0.054, 0.003, 0.046], 'glow', { at: [MX, -0.0335, 0.042], bevel: 0, m: { color: '#2A1206' } }), gl = K.glow('#FF7A2A', 0.16, { at: [MX, -0.05, 0.042], alpha: 0.8 }), lp = K.lamp('#FF8A3A', 0, { at: [MX, -0.07, 0.05], range: 0.5 }); [-1, 1].forEach(q => K.cyl(0.006, 0.05, 'brass', { at: [MX + q * 0.046, -0.034, 0.02] }));
      const nb = nano ? [0, 1].map(i => A.cube(K, 0.075, 0.075, 0.075, { at: [n ? BX - 0.055 + i * 0.11 : 0.255 + i * 0.0, n ? -0.125 : -0.075 + (i ? 0.11 : 0), n || !i ? 0 : 0.0], text: 'A BOX 1 NANOMETRE WIDE', dark: '#1B2433' })) : [], sw = nb.map(b => K.swarm(260, 1, 'gloss', { in: b.in, seg: 18, m: { color: '#FFFFFF', metalness: 0.7, roughness: 0.3 } }));
      return s => {
        const q = s.p, cold = new K.T.Color('#2A1206'), hot = new K.T.Color('#FFB05A'); let heat = 0; be.set(s.bal.a);
        [0, 1].forEach(i => { const u = s.cast[i], sym = i ? q.right : q.left, e = M.BY[sym], W = CW * (i ? s.W.rightWidth_cm : s.W.leftWidth_cm); tl[i].show(e, i ? '#FFB27A' : '#7CC8FF'); cb[i].show(sym, sym, W);
          const a = ease(u / 0.35), T0 = [TILE[i][0], TILE[i][1], 0.004], up = Math.sin(Math.PI * clamp(u / 0.35, 0, 1)) * 0.06; tl[i].position.set(T0[0] + (SLOT[0] - T0[0]) * a, T0[1] + (SLOT[1] - T0[1]) * a, T0[2] + (SLOT[2] - T0[2]) * a + up - (u > 0.32 ? ease((u - 0.32) / 0.12) * 0.075 : 0)); tl[i].rotation.x = 0.30 + (Math.PI / 2 - 0.30) * a; tl[i].visible = u < 0.44 || u >= 1; if (u >= 1) { tl[i].position.set(T0[0], T0[1], T0[2]); tl[i].rotation.x = 0.30; }
          if (u > 0.30 && u < 0.78) heat = Math.max(heat, Math.sin(Math.PI * (u - 0.30) / 0.48)); cb[i].visible = u > 0.55; const v = ease((u - 0.62) / 0.36), P = be.at(i, s.bal.a), en = [BX + P[0], 0.02 + P[1], P[2] + 0.0036]; const at = mix(OUT, en, v); cb[i].position.set(at[0], at[1], at[2] + Math.sin(Math.PI * v) * 0.09); });
        wn.material.color.copy(cold).lerp(hot, heat); gl.visible = heat > 0.02; gl.material.opacity = 0.8 * heat; lp.intensity = 0.10 * heat;
        sw.forEach((w, i) => { const e = M.BY[i ? q.right : q.left], N = Math.round(M.atomsPerNm3(e)), c = A.CASTS[e.sym][0], m = Math.ceil(Math.cbrt(N * 1.02)), d = 0.072 / Math.cbrt(N), P = []; for (let z = 0; z < m + 1; z++) for (let y = 0; y < m + 1; y++) for (let x = 0; x < m + 1; x++) P.push([(x + 0.5) * d - 0.036, (y + 0.5) * d - 0.036, (z + 0.5) * d]); const ok = P.filter(v => v[0] < 0.036 && v[1] < 0.036 && v[2] < 0.075).slice(0, N); while (ok.length < N) { const j = ok.length; ok.push([(hsh(j, 1) - 0.5) * 0.062, (hsh(j, 2) - 0.5) * 0.062, 0.006 + 0.062 * hsh(j, 3)]); } const r = d * 0.5; ok.forEach((v, j) => { w.at(j, v[0] + 0.0004 * Math.sin(s.ta * 4 + j), v[1], v[2] + 0.0004 * Math.sin(s.ta * 5 + j * 2), r); w.tint(j, c); }); w.done(N); });
      };
    }, { focus: [0, 0, 0.10], radius: 0.42, frame: [[-0.330, -0.175, 0], [nano ? 0.320 : 0.215, 0.07, 0.235]], frameN: [[-0.318, -0.17, 0], [0.175, 0.06, 0.235]], view: { theta: -1.5, phi: 0.26 } });
    G.draw(g, S, sc, { bg: BG });
    const next = S.cast[0] < 1 ? 0 : 1, busy = p.put > (S.cast[0] >= 1 ? 1 : 0) && S.cast[next] < 1; if (p.put < 2 && !busy) G.handle(g, S, [TILE[p.put][0], TILE[p.put][1] - 0.030, 0.012], 'tile');
    const L0 = M.BY[p.left], R0 = M.BY[p.right], W = S.W, both = S.cast[1] >= 1, done = both && S.rest > 0.3, same = p.left === p.right, win = W.sinks === 'left' ? L0 : R0, lose = W.sinks === 'left' ? R0 : L0, g1 = v => v.toFixed(1), at = i => { const P = [i ? SPAN : -SPAN]; return [BX + P[0] * Math.cos(S.bal.a), -0.02, BH - P[0] * Math.sin(S.bal.a) - BH * 0.70 + CW + 0.006]; }, atoms = p.rule === 'atoms';
    G.labels(g, S, [{ at: at(0), text: S.cast[0] >= 1 ? L0.name : null, sub: done ? g1(W.left_g) + ' g' : null, side: 'l', colour: '#9FD8FF' }, { at: at(1), text: both ? R0.name : null, sub: done ? g1(W.right_g) + ' g' : null, side: 'r', colour: '#FFC79A' }, { at: [MX, -0.012, 0.112], text: p.put ? null : 'casting machine', sub: atoms ? 'pours the same number of atoms' : 'pours cubes 1 cm wide', side: 't' }].concat(nano ? [0, 1].map(i => ({ at: [n ? BX - 0.055 + i * 0.11 : 0.255, n ? -0.16 : -0.110 + (i ? 0.11 : 0), 0.085], text: (i ? R0 : L0).name + ': ' + Math.round(M.atomsPerNm3(i ? R0 : L0)) + ' atoms', side: 't', colour: i ? '#FFC79A' : '#9FD8FF' })) : []));
    K0.header(g, !p.put ? 'Two boxes from the table: ' + L0.name + ' and ' + R0.name + '. Cast them, then weigh them' : !both ? (S.cast[0] < 1 ? cap(L0.name) + ' is being cast' : p.put < 2 ? cap(L0.name) + ' is on the left pan. Now cast ' + R0.name : cap(R0.name) + ' is being cast') : !done ? 'Both are on. The balance is still swinging' :
      same ? 'The same metal twice: level' : atoms ? 'Same number of atoms: ' + win.name + ' sinks, ' + g1(Math.max(W.left_g, W.right_g)) + ' g to ' + g1(Math.min(W.left_g, W.right_g)) + ' g' : cap(win.name) + ' wins, ' + g1(Math.max(W.left_g, W.right_g)) + ' g to ' + g1(Math.min(W.left_g, W.right_g)) + ' g',
      !done ? (atoms ? 'each lump holds 60 thousand billion billion atoms' : 'both cubes are 1 cm wide, drawn five times as wide') : same ? '' : atoms ? 'the box of the table gives the mass of one atom: ' + win.name + '’s atom is the heavier one' : win.mass < lose.mass ? cap(lose.name) + '’s atoms are heavier, but fewer of them fit in the cube' : 'heavier atoms, or more of them in the cube: open the nanometre box to see which');
  }

  /* ---------- 2. thirty-eight samples on a ribbon ---------- */
  const TALLSAY = { wide: 'how wide its atom is', melts: 'how hot it must be to melt', holds: 'how hard it holds its outermost electron' }, HT = 0.085, CLOSE = 0.0500;
  const TINT = z => { const k = M.EL[z].kind; return k === 'metal' ? '#7CC8FF' : k === 'metalloid' ? '#B6E08A' : '#FFB27A'; };
  function drawGroups(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A7(), n = nar(g);
    const sc = G.scene(S, 'groups' + n, K => {
      const T = K.T; K.lab({ w: 1.36, d: 0.80, top: 'wood', room: 0.75 }); K.box([1.16, 0.56, 0.006], 'matt', { at: [0, -0.02, 0.003], bevel: 0.001, m: { color: '#1C2436', roughness: 1 } });
      const cols = K.swarm(N38, new T.CylinderGeometry(0.5, 0.54, 1, 28).rotateX(Math.PI / 2).translate(0, 0, 0.5), 'gloss', { m: { color: '#FFFFFF', roughness: 0.4, clearcoat: 0.4 } }), smp = [], tl = []; for (let z = 1; z <= N38; z++) { smp.push(A.portrait(K, M.EL[z], 0.036)); const t = A.cell(K, 0.034, { px: 128, thick: 0.003 }); t.show(M.EL[z], TINT(z), { small: 1 }); tl.push(t); cols.tint(z - 1, new T.Color(TINT(z)).multiplyScalar(0.55)); }
      const rib = A.ribbon(K, 420, 0.0022, '#FFC93C', {}), wat = K.swarm(8, new T.CylinderGeometry(0.5, 0.5, 1, 32).rotateX(Math.PI / 2).translate(0, 0, 0.5), 'liquid', { order: 5, m: { color: '#8CC8EE', opacity: 0.30 } }), glb = K.swarm(8, new T.CylinderGeometry(0.52, 0.52, 1, 32, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), 'glass', { order: 8, m: { opacity: 0.12 } }), fz = K.swarm(420, 0.0012, 'glass', { order: 6, seg: 8, m: { color: '#FFFFFF', opacity: 0.35 } }), fl = [0, 1, 2, 3, 4].map(() => K.glow('#FFB25A', 0.08, { alpha: 0.9 })), st = [0, 1, 2, 3, 4].map(i => K.puffs(7, { at: [0, 0, 0], spread: 0.008, rise: 0.05, size: 0.016, life: 1.2, alpha: 0.30, seed: i + 3 }));
      return s => {
        const q = s.p, dp = new Set(s.dip.u > 0 ? dipped(s) : []); let w = 0, k = 0; fl.forEach(f => { f.visible = false; }); st.forEach(f => { f.visible = false; });
        for (let i = 0; i < N38; i++) { const a = s.at[i], z = i + 1, h = Math.max(0.0015, M.heightOf(z, q.tall) * HT * a[2]), in1 = dp.has(z), sink = in1 ? ease(s.dip.u) : 0, d = 0.040 * a[2], act = in1 ? M.dip(z) : '', t = s.dip.t; cols.at(i, a[0], a[1], 0.006, [d, d, h * (1 - 0.85 * sink)]);
          const zt = 0.006 + h * (1 - 0.85 * sink), jig = act === 'races' || act === 'burns' ? 0.006 : act === 'fizzes' ? 0.001 : 0, gone = act === 'bursts' ? clamp(t * 2, 0, 1) : act === 'burns' ? clamp(t / 4, 0, 1) : act === 'races' ? clamp(t / 6, 0, 1) : 0; smp[i].position.set(a[0] + (t > 0 ? jig * Math.sin(t * 7) : 0), a[1] + (t > 0 ? jig * Math.cos(t * 5.3) : 0), zt); smp[i].scale.setScalar(Math.max(0.01, a[2] * (1 - gone))); smp[i].visible = gone < 0.98; tl[i].position.set(a[0], a[1] - 0.0340 * a[2], 0.0062); tl[i].scale.setScalar(a[2] * 0.92); tl[i].rotation.x = 0.35;
          if (in1 && w < 8) { const hw = 0.040 * sink; wat.at(w, a[0], a[1], zt - 0.001, [0.046, 0.046, Math.max(1e-4, hw)]); glb.at(w, a[0], a[1], zt - 0.0015, [0.049, 0.049, Math.max(1e-4, 0.046 * sink)]); const zv = zt + hw; if (t > 0.05 && /fizzes|races|burns|bursts|bubbles/.test(act) && gone < 0.98) { const N = act === 'few bubbles' ? 5 : act === 'fizzes' ? 60 : 80; for (let j = 0; j < N && k < 420; j++) { const u = (t * (0.7 + 0.6 * hsh(j, i)) + hsh(j, 9)) % 1; fz.at(k++, a[0] + (hsh(j, 1) - 0.5) * 0.034, a[1] + (hsh(j, 2) - 0.5) * 0.034, zt + 0.004 + u * Math.max(0.004, hw - 0.006), 0.6 + 0.9 * hsh(j, 3)); } }
            const fi = w % 5; if (act === 'burns' && gone < 0.98 && t > 0.2) { fl[fi].visible = true; fl[fi].material.color.set('#C79BFF'); fl[fi].position.set(smp[i].position.x, smp[i].position.y - 0.01, zv + 0.012); fl[fi].scale.setScalar(0.055 + 0.012 * Math.sin(t * 31)); } if (act === 'bursts' && t > 0.02 && t < 0.9) { fl[fi].visible = true; fl[fi].material.color.set('#FFD9A0'); fl[fi].position.set(a[0], a[1] - 0.01, zv); fl[fi].scale.setScalar(0.20 * (1 - t / 0.9) + 0.02); } if (/fizzes|races|burns|bursts/.test(act) && t > 0.1 && t < 7) { st[fi].visible = true; st[fi].position.set(a[0], a[1], zv); st[fi].step(s.ta); } w++; } }
        cols.done(N38); wat.done(w); glb.done(w); fz.done(k);
        const P = []; for (let i = 0; i < N38; i++) { const a = s.at[i], b = s.at[i + 1]; P.push([a[0], a[1] - 0.006, 0.0085]); if (b && b[1] < a[1] - 0.03) { const xr = a[0] + 0.030 * a[2], xl = b[0] - 0.030 * a[2], ym = (a[1] + b[1]) / 2 + 0.004; P.push([xr, a[1] - 0.012, 0.0085], [xr, ym, 0.0085], [xl, ym, 0.0085], [xl, b[1] + 0.006, 0.0085]); } } rib.set(P);
      };
    }, { focus: [0, 0, 0.03], radius: 0.8, frame: [[-0.52, -0.235, 0], [0.52, 0.215, 0.10]], frameN: [[-0.52, -0.235, 0], [0.52, 0.215, 0.10]], view: { theta: -1.53, phi: 0.72 } });
    G.draw(g, S, sc, { bg: BG });
    const at = S.at, F = S.F, J = S.J, A1 = z => [at[z - 1][0], at[z - 1][1], 0.0085], calm = S.at.every((a, i) => Math.abs(a[0] - placesOf(S)[i][0]) < 0.004);
    if (!p.folded) { const a = at[1 + p.len]; G.handle(g, S, [a[0], a[1] - 0.045, 0.01], 'fold'); }
    else { const z2 = 2 + p.len, r4 = 2 + 2 * p.len + p.len4, a = at[Math.min(N38, z2) - 1], b = at[Math.min(N38, r4) - 1]; G.handle(g, S, [a[0] + 0.040, a[1], 0.012], 'len'); if (2 + 2 * p.len < N38 - 1) G.handle(g, S, [b[0] + 0.040, b[1], 0.012], 'len4'); if (p.len === 8 && p.len4 >= 9) G.handle(g, S, [at[4][0] - 0.030, at[4][1] + 0.040, 0.012], 'gap', { r: 10 }); const yb = 0.17 - (F.rows - 1) * 0.086 - 0.062, sc2 = Math.min(0.0545, 0.98 / Math.max(18, F.width)); for (const c of new Set(F.cells.map(q => q.col))) G.handle(g, S, [(c - (F.width - 1) / 2) * sc2, Math.max(-0.262, yb), 0.008], 'dip:' + c, { r: n ? 4 : 6 }); }
    const deep = S.dip.c >= 0 && S.dip.t > 0.4 ? dipped(S) : [], WORD = { nothing: 'nothing', fizzes: 'fizzes', races: 'races about', burns: 'burns', bursts: 'bursts', 'few bubbles': 'a few bubbles', dissolves: 'dissolves', attacks: 'attacks the water' };
    G.labels(g, S, (p.folded ? [] : [{ at: A1(3), text: 'lithium, number 3', side: 't' }, { at: A1(1), text: '1', side: 'b' }, { at: A1(38), text: '38', side: 'b' }]).concat(deep.slice(0, 5).map(z => ({ at: [at[z - 1][0], at[z - 1][1], 0.075], text: M.EL[z].name + ': ' + WORD[M.dip(z)], side: at[z - 1][0] < 0 ? 'l' : 'r', colour: /fizz|race|burn|burst/.test(M.dip(z)) ? '#FFD36B' : '#C9D5E8' }))));
    const row = S.F ? S.F.cells : [], under3 = row.length ? M.columnOf(F, 3).filter(z => z !== 3 && z !== 1) : [], nm = L0 => L0.map(z => M.EL[z].name).join(', '), say = '2, ' + p.len + ', ' + p.len + ', ' + p.len4;
    K0.header(g, !p.folded ? 'Thirty-eight samples in order of atomic number, 1 to 38. Where does the row begin again?' : deep.length ? (deep.length > 1 && M.sameFamily(deep) ? (deep.filter(z => z > 1).every(z => M.dip(z) === 'nothing') ? 'All quiet: this column is a family' : /3|11|19|37/.test(deep.join()) && deep.includes(3) ? 'They all fizz or burn, wilder one by one: this column is a family' : 'They behave alike: this column is a family') : deep.length > 1 ? 'A mixed column: they do not behave alike' : cap(M.EL[deep[0]].name) + ' stands alone in its column') :
      J.done ? 'Rows of 2, 8, 8, 18, pulled open. Every column is a family' : J.lined ? (J.quiet ? 'Lithium’s family stands in line, and so do the quiet gases' : 'Rows of ' + say + '. Lithium, sodium, potassium and rubidium stand in line') : 'Rows of ' + say + '. Under lithium: ' + (under3.length ? nm(under3) : 'nothing yet'),
      J && J.done ? 'a column is called a group, a row is called a period' : p.folded && J.lined && !J.done ? 'but look at the right-hand end: ' + many(J.mixed, 'column') + ' still mixed. Pull the short rows open' : 'each column is as tall as ' + TALLSAY[p.tall] + ' · the colour of a tile: blue metal, green in between, orange non-metal');
  }

  /* ---------- 3. a nameless lump, three tests, three trays ---------- */
  const AX = -0.205, LMX = 0.015, TRX = 0.045, TRW = 0.092, TRY = -0.150, KINDS = ['metal', 'metalloid', 'non-metal'], TRAYNAME = { metal: 'METAL', metalloid: 'IN BETWEEN', 'non-metal': 'NOT A METAL' }, CUBEX = 0.245;
  const HOW = { spreads: 'spreads out flat and holds', dents: 'takes a dent and holds', squashes: 'squashes like stiff clay', splashes: 'splashes: it is a liquid', shatters: 'shatters', crumbles: 'crumbles into black flakes', crushes: 'is crushed to glittering bits' };
  const LOOKS = { Cu: 'red-brown and shiny', Fe: 'grey and shiny', Al: 'pale grey and shiny', Na: 'silvery where it is cut', Hg: 'silvery, and it flows', Si: 'grey, and shines like a mirror', C: 'dark grey, with a dull shine', S: 'yellow, not shiny', I: 'grey-black, and it glitters', Bi: 'silvery pink and shiny' };
  function drawMetals(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A7(), n = nar(g), sym = S.sym;
    const sc = G.scene(S, 'metals' + sym + n, K => {
      const T = K.T; K.lab({ w: 1.15, d: 0.66 }); const an = A.anvil(K, { at: [AX, 0.02, 0] }), hm = A.hammer(K, { at: [AX, 0.02, an.top] });
      // the lump in its states: whole, struck, in bits. Each is a real shape, not a squeezed ball
      const c = M.LUMPS.find(q => q.sym === sym), look = { Cu: ['#D8835A', 0.24, 1], Fe: ['#8F9296', 0.38, 1], Al: ['#DADEE2', 0.28, 1], Na: ['#D5D5CF', 0.30, 1], Hg: ['#D9DCDF', 0.08, 1], Si: ['#66727F', 0.08, 0.8], C: ['#3A3D42', 0.42, 0.5], S: ['#EBCB34', 0.55, 0], I: ['#3B3346', 0.20, 0.6], Bi: ['#D6BFB6', 0.20, 1] }[sym], m = new T.MeshPhysicalMaterial({ color: look[0], roughness: look[1], metalness: look[2], clearcoat: look[2] < 1 ? 0.6 : 0, flatShading: /Si|S|I|Bi|C/.test(sym) && sym !== 'Sn' });
      const body = K.group(), wh = K.mesh(sym === 'Hg' ? new T.SphereGeometry(1, 40, 24) : /Si|S|I|Bi/.test(sym) ? new T.DodecahedronGeometry(1, 0) : new T.IcosahedronGeometry(1, 5), m, { in: body }); wh.scale.set(0.017, 0.015, sym === 'Hg' ? 0.009 : 0.0125); const bits = K.swarm(90, sym === 'Hg' ? new T.SphereGeometry(1, 12, 8) : new T.TetrahedronGeometry(1, 0), m, {}), BT = Array.from({ length: 90 }, (_, i) => { const a = hsh(i, 1) * TAU, v = 0.2 + 0.8 * hsh(i, 2); return { a, v, k: 0.0014 + 0.0050 * Math.pow(hsh(i, 4), 2), up: 0.2 + 0.5 * hsh(i, 3), q: new T.Quaternion().setFromEuler(new T.Euler(hsh(i, 5) * 6, hsh(i, 6) * 6, i)) }; });
      // the lamp circuit: battery, bulb, two brass jaws over a flame
      K.box([0.045, 0.070, 0.050], 'plastic', { at: [LMX - 0.060, 0.100, 0.025], m: { color: '#B5392B' }, bevel: 0.004 }); [-1, 1].forEach(q => K.cyl(0.005, 0.008, 'brass', { at: [LMX - 0.060 + q * 0.012, 0.100, 0.050] })); A.plate(K, 0.040, 0.014, ['6 V'], { at: [LMX - 0.060, 0.0645, 0.028] }); const bl = A.bulb(K, 0.016, { at: [LMX + 0.075, 0.095, 0] }); const jz = 0.128; [-1, 1].forEach(q => { K.rod([LMX + q * 0.052, 0.02, 0], [LMX + q * 0.052, 0.02, jz], 0.0036, 'chrome'); K.rod([LMX + q * 0.052, 0.02, jz], [LMX + q * 0.017, 0.02, jz], 0.0034, 'brass'); K.cyl(0.0065, 0.004, 'brass', { at: [LMX + q * 0.0175, 0.02, jz], dir: [q, 0, 0] }); K.cyl(0.010, 0.006, 'castIron', { at: [LMX + q * 0.052, 0.02, 0] }); });
      K.cable([[LMX - 0.048, 0.100, 0.058], [LMX - 0.050, 0.06, 0.075], [LMX - 0.054, 0.024, jz - 0.03]], '#C0392B'); K.cable([[LMX - 0.072, 0.100, 0.058], [LMX - 0.03, 0.135, 0.05], [LMX + 0.03, 0.13, 0.012], [LMX + 0.055, 0.11, 0.008]], '#20262F'); K.cable([[LMX + 0.072, 0.080, 0.008], [LMX + 0.070, 0.05, 0.03], [LMX + 0.054, 0.024, jz - 0.03]], '#C0392B');
      const bu = K.burner({ at: [LMX, 0.02, -0.052] }); K.lathe([[0, 0], [0.03, 0], [0.03, 0.0008], [0, 0.0008]], 'castIron', { at: [LMX, 0.02, 0.0002] }); const vp = K.puffs(10, { at: [LMX, 0.02, jz + 0.01], spread: 0.008, rise: 0.09, size: 0.022, life: 2, color: '#9A4FC8', alpha: 0.5 });
      const th = K.meter('LUMP', { at: [LMX, -0.052, 0], w: 0.070, h: 0.038, tilt: 0.7 }), am = K.meter('CURRENT', { at: [LMX + 0.125, 0.04, 0], w: 0.066, h: 0.038, tilt: 0.5 }), tr = A.trays(K, TRW, 0.075, KINDS.map(k => TRAYNAME[k]), { at: [TRX - 0.035, TRY, 0] });
      // inside view: 3 rows of atoms that slip, or a tied crystal that snaps
      const cu = n ? null : A.cube(K, 0.110, 0.085, 0.100, { at: [CUBEX, -0.02, 0], text: 'INSIDE, UNDER THE HAMMER', dark: '#1B2433' }), tie = sym === 'Si' || sym === 'S' || sym === 'C' || sym === 'I' || sym === 'Bi', at = cu && K.swarm(160, 1, 'gloss', { in: cu.in, seg: 18, m: { color: look[0], metalness: look[2] * 0.7, roughness: 0.3 } }), bd = cu && K.swarm(300, new T.CylinderGeometry(1, 1, 1, 8).rotateX(Math.PI / 2), 'gloss', { in: cu.in, m: { color: '#C9D5E8', roughness: 0.4 } }), up = new T.Vector3(0, 0, 1), dv = new T.Vector3(), qt = new T.Quaternion();
      return s => {
        const q = s.p, h = s.hit, how = c.hammer, brk = /shatter|crumble|crush|splash/.test(how), w = ease(s.wire), pl = ease(s.placed), k = KINDS.indexOf(q.tray), an0 = [AX, 0.02, an.top + 0.011], jw = [LMX, 0.02, jz], ty = [TRX - 0.035 + (k < 0 ? 0 : tr.c[k]), TRY, 0.018]; hm.swing(s.swing);
        let P = mix(an0, jw, w); P[2] += Math.sin(Math.PI * w) * 0.05; if (k >= 0) { P = mix(P, ty, pl); P[2] += Math.sin(Math.PI * pl) * 0.07; } body.position.set(P[0], P[1], P[2]); const fresh = w > 0.01 || pl > 0.01, melt = M.flameAt(sym, s.temp).state === 'liquid' && sym !== 'Hg';
        const f = fresh ? 0 : h; body.visible = !(brk && f > 0.02); const sq = how === 'spreads' ? 0.72 * f : how === 'squashes' ? 0.66 * f : how === 'dents' ? 0.14 * f : 0; body.scale.set((1 + sq * 1.05) * (melt ? 1.15 : 1), (1 + sq * 1.05) * (melt ? 1.15 : 1), (1 - sq) * (melt ? 0.6 : 1)); if (!fresh) body.position.z = an.top + 0.0118 * (1 - sq);
        let b = 0; if (brk && f > 0.02 && !fresh) BT.forEach(o => { const t = f * 0.6, r = o.v * 0.075 * (1 - Math.pow(1 - f, 2)), z = Math.max(0, o.up * t * 0.9 - 3.0 * t * t * 0.6), x = AX + Math.cos(o.a) * r, y = 0.02 + Math.sin(o.a) * r * 0.75, on = Math.abs(x - AX) < 0.058 && Math.abs(y - 0.02) < 0.028; bits.at(b++, x, y, (on ? an.top : 0.001) + z + o.k * 0.4, [o.k, o.k, how === 'splashes' ? o.k * 0.6 : how === 'crumbles' ? o.k * 0.35 : o.k], o.q); }); bits.done(b);
        const fp = clamp((q.Tc - 20) / 280, 0, 1); bu.flame(fp > 0.01 ? 0.25 + 0.6 * fp : 0, 1, s.ta); th.show(s.temp.toFixed(0), '°C', '#FFD27A', 'at the lump'); am.show(s.wire > 0.98 ? (s.lit.amps * 1000).toFixed(s.lit.amps < 0.01 ? 2 : 1) : '–', 'mA', '#8FE0FF', 'thousandths of an ampere'); bl.glow(s.wire > 0.98 ? s.lit.bright : 0); vp.visible = sym === 'I' && s.wire > 0.9 && s.temp > 60; if (vp.visible) vp.step(s.ta);
        if (cu) { const nx = 7, ny = 4, nz = 5, d = 0.0142, blow = h, E = []; let i = 0; for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const topR = z / (nz - 1); let X = (x - 3) * d + (z & 1 ? d / 2 : 0) * (tie ? 0 : 1), Y = (y - 1.5) * d, Z = 0.010 + z * d * (tie ? 1 : 0.87); if (!tie) { X += topR * blow * d * 2.0; Z -= topR * blow * 0.004; } else { const side = x < 3.5 ? -1 : 1, up2 = topR; X += side * blow * (0.006 + 0.010 * up2); Z += blow * 0.004 * hsh(i, 3); if (blow > 0) Y += blow * (hsh(i, 4) - 0.5) * 0.006; } const j = 0.0005; X += j * Math.sin(s.ta * 6 + i); Z += j * Math.sin(s.ta * 7 + i * 2); E.push([X, Y, Z]); at.at(i, X, Y, Z, d * (tie ? 0.30 : 0.50)); i++; } at.done(i); let u = 0; if (tie) for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const a = E[z * nx * ny + y * nx + x]; [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach(v => { const x2 = x + v[0], y2 = y + v[1], z2 = z + v[2]; if (x2 >= nx || y2 >= ny || z2 >= nz || u >= 300) return; const e = E[z2 * nx * ny + y2 * nx + x2], L2 = Math.hypot(e[0] - a[0], e[1] - a[1], e[2] - a[2]); if (L2 > d * 1.25) return; dv.set(e[0] - a[0], e[1] - a[1], e[2] - a[2]).normalize(); qt.setFromUnitVectors(up, dv); bd.at(u++, (a[0] + e[0]) / 2, (a[1] + e[1]) / 2, (a[2] + e[2]) / 2, [0.0013, 0.0013, L2 * 0.8], qt); }); } bd.done(u); }
      };
    }, { focus: [0.02, 0, 0.09], radius: 0.42, frame: [[-0.300, -0.200, 0], [0.310, 0.12, 0.215]], frameN: [[-0.290, -0.200, 0], [0.150, 0.12, 0.205]], view: { theta: -1.5, phi: 0.34 } });
    G.draw(g, S, sc, { bg: BG });
    const t = S.tested, free = p.tray === 'none', L1 = M.LUMPS.find(q => q.sym === sym), num = 'Lump ' + Math.round(p.lump), v = S.verdict, nT = 1 + (t.hammer ? 1 : 0) + (t.lamp ? 1 : 0);
    if (free && !S.wire && !p.blow) G.handle(g, S, [AX + 0.115, 0.0, 0.150], 'hammer'); if (free && S.wire < 0.02) G.handle(g, S, [AX, -0.005, 0.080], 'lift', { r: 11 }); if (free && S.wire > 0.98) G.handle(g, S, [LMX, -0.002, 0.026], 'flame'); if (S.wire > 0.98 && free || (free && S.hit >= 1)) KINDS.forEach((k, i) => G.handle(g, S, [TRX - 0.035 + (i - 1) * (TRW + 0.010), TRY, 0.022], 'tray:' + k, { r: 11 }));
    G.labels(g, S, [{ at: [AX, 0, 0.092], text: S.wire > 0.02 || S.placed > 0.02 ? null : num, sub: LOOKS[sym], side: 'l' }, { at: [LMX + 0.075, 0.095, 0.055], text: S.wire > 0.98 ? (S.lit.glows ? 'the lamp is lit' : 'the lamp is dark') : null, side: 'r', colour: S.lit.glows ? '#FFD36B' : '#C9D5E8' }, { at: [CUBEX, -0.06, 0.112], text: n ? null : S.hit >= 1 ? (/Si|S$|C$|I|Bi/.test(sym) ? 'the ties between atoms snap' : 'rows of atoms slip, and still hold') : 'its atoms, before the blow', side: 't' }]);
    const real = M.BY[sym], ag = S.T, word = { shine: 'its shine', hammer: 'the hammer', lamp: 'the lamp' };
    K0.header(g, v ? (v.enough ? (v.ok ? num + ' is ' + real.name + (S.T.kind === 'metal' ? ', a metal' : S.T.kind === 'metalloid' ? ': in between, a metalloid' : ', not a metal') + (ag.against.length ? '. Only ' + ag.against.map(k => word[k]).join(' and ') + ' disagreed' : '. All three tests agree') : 'That tray does not fit what the tests showed. Look at them again') : 'Not yet: ' + (t.hammer ? 'try it in the lamp circuit' : t.lamp ? 'hit it with the hammer' : 'hammer it and try it in the lamp circuit') + ' before you choose a tray') :
      S.wire > 0.98 ? num + (S.temp > 40 ? ' at ' + S.temp.toFixed(0) + ' °C' : ', cold') + (S.lit.glows ? ' lights the lamp' : ' leaves the lamp dark') : S.hit >= 1 ? num + ' ' + HOW[L1.hammer] : S.swingT >= 0 && p.blow ? 'Here it comes' : num + ' has no name. ' + cap(LOOKS[sym]) + '. Is it a metal?',
      v && v.enough && v.ok ? 'no one test settles it: that is why there are three' : nT + ' of 3 tests done: shine' + (t.hammer ? ', hammer' : '') + (t.lamp ? ', lamp' : '') + ' · the lamp is a small one on a 6 volt battery');
  }

  /* ---------- 4. a cube for an element nobody has seen ---------- */
  const GBX = 0.060, GH = 0.215, GS = 0.105, NB = { Ge: { Si: [0, 1], Sn: [0, -1], Ga: [-1, 0], As: [1, 0] }, Ga: { Al: [0, 1], In: [0, -1], Zn: [-1, 0], Ge: [1, 0] }, Cu: { Ag: [0, -1], Ni: [-1, 0], Zn: [1, 0] }, Se: { S: [0, 1], Te: [0, -1], As: [-1, 0] }, K: { Na: [0, 1], Rb: [0, -1], Ca: [1, 0] } }, GMX = -0.215, GMY = -0.010, STEP = 0.074;
  function drawGap(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A7(), n = nar(g), nb = NB[p.hole], names = Object.keys(nb), used = S.fore.used;
    const sc = G.scene(S, 'gap' + p.hole + n, K => {
      const T = K.T; K.lab({ w: 1.1, d: 0.62, top: 'wood', room: 0.55 }); K.box([0.250, 0.250, 0.008], 'wood', { at: [GMX, GMY, 0.004], bevel: 0.002, m: { color: '#6A4326' } }); const tl = {}, lm = {}; names.concat([p.hole]).forEach(k => { const o = k === p.hole ? [0, 0] : nb[k], x = GMX + o[0] * STEP, y = GMY + o[1] * STEP; if (k !== p.hole) { K.box([0.062, 0.062, 0.003], 'plastic', { at: [x, y, 0.0085], bevel: 0.001, m: { color: '#0F1624' } }); lm[k] = A.lump(K, 0.034, { at: [x, y + 0.008, 0.010] }); lm[k].show(k, k, 0.034); tl[k] = A.plate(K, 0.058, 0.013, [''], { at: [x, y - 0.026, 0.0155], rot: [-0.7, 0, 0], back: '#F3EEDD', ink: '#1B2430' }); } });
      const hole = K.box([0.062, 0.062, 0.002], 'matt', { at: [GMX, GMY, 0.0085], bevel: 0, m: { color: '#0A0805' } }); void hole; const q = A.plate(K, 0.050, 0.044, ['?', ''], { at: [GMX, GMY, 0.0102], rot: [-Math.PI / 2, 0, 0], back: '#0A0805', ink: '#FFD36B' }); void q;
      const be = A.beam(K, GS, GH, { at: [GBX, 0.02, 0] }), cube = A.lump(K, 0.044), bx = A.box(K, 0.060), inn = A.lump(K, 0.040, { in: bx.in }); inn.show(p.hole, p.hole, 0.040);
      // the casting dial
      K.box([0.090, 0.060, 0.020], 'castIron', { at: [GBX - 0.020, -0.135, 0.010], bevel: 0.004 }); const mt = K.meter('YOUR CUBE', { at: [GBX + 0.082, -0.125, 0], w: 0.080, h: 0.044, tilt: 0.6 }), kn = K.group({ at: [GBX - 0.020, -0.135, 0.020] }); K.cyl(0.022, 0.012, 'brass', { in: kn }); K.box([0.003, 0.016, 0.003], 'gloss', { in: kn, at: [0, 0.012, 0.0125], m: { color: '#E8412E' } });
      return s => {
        const u = ease(s.sent), P0 = be.at(0, s.bal.a), P1 = be.at(1, s.bal.a), a = [GBX - 0.115, -0.120, 0.0], b = [GBX + P0[0], 0.02 + P0[1], P0[2] + 0.0036], c = mix(a, b, u); c[2] += Math.sin(Math.PI * u) * 0.10; cube.position.set(c[0], c[1], c[2]); cube.show('Fe', '?', 0.044); be.set(s.bal.a); bx.position.set(GBX + P1[0], 0.02 + P1[1], P1[2] + 0.0036); bx.open(ease(s.lid * 1.4)); inn.visible = s.lid > 0.02; inn.position.z = 0.004 + 0.052 * ease(s.lid * 1.6 - 0.6); mt.show(s.p.guess.toFixed(1), 'g', '#FFD27A', 'a cube 1 cm wide'); kn.rotation.z = -(s.p.guess - 0.5) / 11.5 * 4.6 + 2.3;
        names.forEach(k => { const on = s.fore.used.indexOf(k) >= 0; tl[k].write([M.BY[k].density.toFixed(2) + ' g']); lm[k].visible = true; lm[k].scale.setScalar(on ? 0.034 : 0.026); });
      };
    }, { env: 0.5, key: 1.9, focus: [0, 0, 0.09], radius: 0.42, frame: [[-0.350, -0.180, 0], [0.215, 0.12, 0.235]], frameN: [[-0.350, -0.185, 0], [0.200, 0.12, 0.235]], view: { theta: -1.52, phi: 0.36 } });
    G.draw(g, S, sc, { bg: BG });
    G.handle(g, S, [GBX - 0.020, -0.157, 0.034], 'dial'); if (!p.sent) G.handle(g, S, [GBX - 0.115, -0.146, 0.030], 'send'); const level = S.seal.sinks === 'level', rest = S.sent >= 1 && S.rest > 0.3; if (rest && !p.broken) { const P1 = [GS * Math.cos(S.bal.a), 0, GH - GS * Math.sin(S.bal.a) - GH * 0.7]; G.handle(g, S, [GBX + P1[0], 0.02 - 0.030, P1[2] + 0.052], 'seal'); }
    const E = M.BY[p.hole], found = M.FOUND[p.hole], off = Math.abs(S.seal.within * 100), mk = p.hole === 'Ge' || p.hole === 'Ga';
    G.labels(g, S, [{ at: [GMX, GMY, 0.014], text: 'number ' + E.Z, sub: mk && p.hole === 'Ge' ? 'not found yet' : 'taken out, so that you can try', side: 'b', colour: '#FFD36B' }].concat(names.map(k => ({ at: [GMX + nb[k][0] * STEP, GMY + nb[k][1] * STEP + 0.008, 0.045], text: n ? null : M.BY[k].name, side: nb[k][1] > 0 ? 't' : nb[k][0] < 0 ? 'l' : nb[k][0] > 0 ? 'r' : 'l' }))).concat([{ at: [GBX + GS, 0, 0.12], text: S.lid > 0.6 ? E.name + ', ' + E.density.toFixed(2) + ' g' : S.sent < 0.01 ? 'the sealed box' : null, side: 'r', colour: S.lid > 0.6 ? '#FFD36B' : null }]));
    K0.header(g, S.lid > 0.6 ? 'It is ' + E.name + ': ' + E.look + '. ' + E.density.toFixed(2) + ' g a cube; you said ' + p.guess.toFixed(1) + ' g' : rest ? (level ? 'Level! You weighed an element you have never seen' : (S.seal.sinks === 'guess' ? 'Your cube is too heavy' : 'Your cube is too light') + '. Turn the dial and try again') : S.sent > 0 ? 'Your cube, ' + p.guess.toFixed(1) + ' g, against the sealed box' : 'A hole in the pattern: number ' + E.Z + '. How heavy will its cube be?',
      S.lid > 0.6 && p.hole === 'Ge' ? 'Mendeleev wrote 5.5 in 1871. Clemens Winkler found it in 1886 and measured 5.47' : S.lid > 0.6 && p.hole === 'Ga' ? 'found in 1875: the finder first measured 4.7. Mendeleev wrote that it must be 5.9, and he was right' : S.lid > 0.6 ? (off < 3 ? 'the neighbours told you, to within ' + Math.max(1, Math.round(off)) + ' %' : 'your cube was ' + Math.round(off) + ' % off') : 'each neighbour’s cube is weighed: the number is on its card · the box itself has been weighed and balanced out');
  }

  /* ---------- 5. an atom built one electron at a time, and a spring scale ---------- */
  const WX = -0.115, WZ = 0.155, PMS = 0.100 / 260, PDX = 0.185, SPX0 = 0.0, GRX = 0.075;          // metres on the stage for one pm; the pedestal; the graph
  function drawWhy(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A7(), n = nar(g), cloud = p.view === 'cloud', b = S.b, e = M.EL[p.Z];
    const outR = S.R.filter(v => v > 1), rO = outR[outR.length - 1] * PMS, dirE = [0.94, -0.10, 0.32], full = b.full;
    const sc = G.scene(S, 'why' + cloud + n, K => {
      const T = K.T; K.lab({ w: 1.15, d: 0.62, top: 'slate', room: 0.42 }); const gl = K.group({ at: [WX, 0.02, WZ] }); K.lathe([[0, 0], [0.050, 0], [0.052, 0.004], [0.020, 0.016], [0.010, 0.040], [0, 0.041]], 'brass', { at: [WX, 0.02, 0] }); K.contact(0.10, { at: [WX, 0.02, 0] });
      const sh = cloud ? null : A.shells(K, 4, { in: gl }), hz = cloud ? [0, 1, 2, 3].map(i => A.haze(K, 0.13, ['#FFB27A', '#8FD0FF', '#A8E6A1', '#E7A8FF'][i], { in: gl })) : null, nu = K.glow('#FF9A6A', 0.020, { in: gl, alpha: 1 }), dot = K.sphere(0.0022, 'glow', { in: gl, m: { color: '#FFE3D0' } }), el = cloud ? A.spark(K, 0.010, { in: gl }) : null;
      const pd = K.group({ at: [PDX, 0.055, 0] }); K.cyl(0.042, 0.052, 'wood', { in: pd, m: { color: '#7A4A2C' } }); K.cyl(0.044, 0.004, 'brass', { in: pd, at: [0, 0, 0.052] }); const smp = {}, tile = A.cell(K, 0.062, { px: 320 }); tile.position.set(PDX, -0.020, 0.030); tile.rotation.x = 1.05;
      const spr = A.spring(K, 0.115, {}); // readings: a little wall of posts, one for every electron the student has pulled off
      const fl = K.box([0.222, 0.050, 0.006], 'plastic', { at: [GRX + 0.02, -0.140, 0.003], bevel: 0.001, m: { color: '#1A2130' } }); void fl; const post = K.swarm(20, new T.BoxGeometry(0.0076, 0.010, 1).translate(0, 0, 0.5), 'gloss', { m: { color: '#FFFFFF' } }), tick = A.plate(K, 0.216, 0.010, ['YOUR READINGS: ELEMENTS 1 TO 20'], { at: [GRX + 0.02, -0.1665, 0.006] }); void tick;
      return s => {
        const q = s.p, Rm = s.R.filter(v => v > 1).map(v => v * PMS), C = s.b.shells, land = ease(s.land), out = Rm[Rm.length - 1]; const d0 = Math.max(out, 0.004), x = 1 + 4 * s.pull + (s.freed ? 1.0 : 0), far = Math.min(0.205, d0 + (0.20 - d0) * ease(s.pull)); let off = null; if (s.pull > 0.001 || s.freed) off = dirE.map(v => v * far); else if (s.land < 1) off = dirE.map(v => v * (d0 + 0.10 * (1 - land))); void x;
        if (sh) sh.show(Rm, C.slice(0, Rm.length).map((v, i) => i === Rm.length - 1 && s.freed >= 1 ? Math.max(1, v) : v), s.ta, 0.0072, off || dirE.map(v => v * d0)); if (hz) { hz.forEach((h, i) => { const on = i < Rm.length; h.set(on ? Rm[i] * 0.62 : 1e-6, on ? 0.35 * Math.sqrt(C[i]) * (i === Rm.length - 1 && s.freed && C[i] === 1 ? 0 : 1) : 0); }); const P = off || dirE.map(v => v * d0); el.position.set(P[0], P[1], P[2]); }
        nu.scale.setScalar(0.016 + 0.0007 * q.Z); dot.visible = true; const P = off || dirE.map(v => v * d0), hx = WX + P[0], hz2 = WZ + P[2]; spr.position.set(hx + 0.004, 0.02 + P[1], hz2 - 0.020); spr.visible = true; spr.set(0, s.held || s.pull > 0.02 || s.freed ? Math.min(25, springOf(s)) * (s.freed ? (s.freed < 1 ? 1 : 1) : 1) : 0);
        const E = M.EL[q.Z]; if (!smp[q.Z]) smp[q.Z] = A.portrait(K, E, 0.070, { in: pd, at: [0, 0, 0.056] }); Object.keys(smp).forEach(z => { smp[z].visible = +z === q.Z; }); tile.show(E, TINT(q.Z)); let k = 0; for (let z = 1; z <= 20; z++) { const v = s.log.pulls[z]; if (!v) continue; post.at(k, GRX + 0.02 + (z - 10.5) * 0.0104, -0.140, 0.006, [1, 1, 0.068 * v / 25]); post.tint(k++, [3, 11, 19].indexOf(z) >= 0 ? '#FF9A6A' : [2, 10, 18].indexOf(z) >= 0 ? '#A78BEA' : '#7CC8FF'); } post.done(k);
      };
    }, { env: 0.30, key: 1.4, focus: [0.02, 0, 0.12], radius: 0.42, frame: [[-0.245, -0.180, 0], [0.265, 0.09, 0.280]], frameN: [[-0.225, -0.180, 0], [0.235, 0.09, 0.280]], view: { theta: -1.5, phi: 0.20 } });
    G.draw(g, S, sc, { bg: '#0E131C' });
    const far = Math.min(0.205, rO + (0.20 - rO) * ease(S.pull)), hx = WX + dirE[0] * far, hz = WZ + dirE[2] * far, hy = 0.02 + dirE[1] * far; if (!S.freed) G.handle(g, S, [hx + 0.030, hy, hz - 0.004], 'pull'); if (p.Z < 20) G.handle(g, S, [PDX + 0.052, -0.030, 0.030], 'add', { r: 11 }); if (p.Z > 1) G.handle(g, S, [PDX - 0.052, -0.030, 0.030], 'less', { r: 11 });
    const L = S.log.pulls, Lk = Object.keys(L).length, prev = L[p.Z - 1], sayS = b.shells.join(', '), v = b.pull;
    G.labels(g, S, [{ at: [WX - 0.6 * rO, 0.0, WZ + 0.75 * rO], text: many(b.shells.length, 'shell') + ': ' + sayS, sub: full ? 'the outer shell is full' : many(b.outer, 'electron') + ' in the outer shell', side: 't' }, { at: [WX, 0.02, WZ], text: '+' + p.Z, sub: 'nucleus, drawn far too large', side: 'l', r: 8, colour: '#FFB3A0' }, { at: [PDX + 0.052, -0.030, 0.030], text: p.Z < 20 ? (n ? 'next' : 'one proton and electron more') : null, side: 'b', r: 6 }, { at: [hx + 0.06, hy, hz], text: S.freed ? 'pull needed: ' + v.toFixed(1) : S.pull > 0.02 ? null : 'pull the outermost electron', side: 't', colour: '#FFD36B' }]);
    K0.header(g, S.freed ? cap(e.name) + ': ' + v.toFixed(1) + ' on the scale to free one electron' + (prev && p.Z > 1 ? '. ' + cap(M.EL[p.Z - 1].name) + ' needed ' + prev.toFixed(1) : '') : S.held || S.pull > 0.02 ? 'Pulling: ' + springOf(S).toFixed(1) : b.newRow && p.Z > 1 && S.land >= 1 && S.zWas ? 'The shell was full. Electron ' + p.Z + ' starts a new shell, far out: a new row' : cap(e.name) + ': ' + many(p.Z, 'proton') + ', ' + many(p.Z, 'electron') + '. How hard is the outermost one held?',
      full && S.freed ? 'nothing in its row is held harder: a quiet gas' : p.Z === 19 || p.Z === 20 ? 'the third shell can take more than 8, but number 19 starts the fourth one first: the full story comes later' : 'the shells are drawn to one scale · an electron has no size and no path: the sparks only count them');
  }

  /* ---------- 6. the family in water, or in a jar of gas ---------- */
  const RBR = 0.125, RBH = 0.075, RX = -0.030, SURF = RBH * 0.66, JAR = [0.205, 0.0];
  const METNAME = s => M.BY[s].name;
  function drawReact(S, g) { (S.p.side === 'gas' ? drawGas : drawWater)(S, g); }
  function drawWater(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A7(), n = nar(g), w = S.w, close = p.near === 'close', r0 = w.r0 / 1000 * 1.8;       // drawn 1.8 times as wide
    const sc = G.scene(S, 'water' + p.metal + p.size + p.near + n, K => {
      const T = K.T; K.lab({ w: 1.15, d: 0.66, top: 'tiles', room: 0.8 }); const bo = A.bowl(K, RBR, RBH, { at: [RX, 0.02, 0] }), sr = A.screen(K, 0.36, 0.23, { at: [RX, -0.150, 0] }); void sr; const oj = A.oiljar(K, 0.032, 0.085, { at: [JAR[0], JAR[1], 0] }); oj.plate.write([METNAME(p.metal).toUpperCase(), /Mg|Ca/.test(p.metal) ? '' : 'under oil'].filter(Boolean)); const hy = K.meter('CAMERA', { at: [0.205, -0.115, 0], w: 0.096, h: 0.048, tilt: 0.6 });
      const c = A.CASTS[p.metal] || ['#D5D5CF', 0.25], mm = new T.MeshPhysicalMaterial({ color: p.metal === 'Cs' ? '#E2CF8A' : c[0], metalness: 1, roughness: 0.18, emissive: '#FF6A2A', emissiveIntensity: 0 }), bl = K.mesh(new T.IcosahedronGeometry(1, 5), mm, {}), cu = K.box([1.5, 1.2, 1.1], mm, { bevel: 0.08 }), tg = A.tongs(K, {}), sp = K.swarm(120, new T.ConeGeometry(0.20, 1, 7).rotateX(Math.PI / 2).translate(0, 0, 0.5), mm, {}), dr = K.swarm(160, 1, mm, { seg: 8 }), fz = K.swarm(260, 0.0010, 'glass', { order: 6, seg: 8, m: { color: '#FFFFFF', opacity: 0.35 } }), st = K.puffs(26, { at: [0, 0, 0], spread: 0.012, rise: 0.13, size: 0.030, life: 1.6, alpha: 0.36 }), fl = K.glow('#C79BFF', 0.08, { alpha: 0.95 }), fl2 = K.glow('#FFFFFF', 0.04, { alpha: 0.9 }), lp = K.lamp('#FFD0A0', 0, { at: [RX, 0, 0.12], range: 0.8 }), rg = K.mesh(new T.RingGeometry(0.92, 1, 64), new T.MeshBasicMaterial({ color: '#EAF6FF', transparent: true, opacity: 0.4, depthWrite: false }), { order: 5, cast: false }), DR = Array.from({ length: 160 }, (_, i) => { const a = hsh(i, 1) * TAU, u = 0.15 + 0.85 * hsh(i, 2); return [Math.cos(a), Math.sin(a), u, 0.3 + hsh(i, 3), 0.0008 + 0.0022 * hsh(i, 4)]; }), N = 90, DIRS = Array.from({ length: N }, (_, i) => { const z = 1 - 2 * (i + 0.5) / N, a = i * 2.39996, q = Math.sqrt(1 - z * z); return new T.Vector3(Math.cos(a) * q, Math.sin(a) * q, z); }), Z = new T.Vector3(0, 0, 1), QS = DIRS.map(d => new T.Quaternion().setFromUnitVectors(Z, d));
      return s => {
        const v = s.w, q = s.p, vig = M.WATER[q.metal].front, k = v.r_mm / v.r0, R = Math.max(1e-5, r0 * k), u = ease(s.fall), inW = s.fall >= 1, bang = s.bang, zs = SURF, sunk = !v.floats; bo.pink(s.pinkK);
        const zf = sunk ? zs - Math.min(0.036, 0.9 * (inW ? v.t : 0)) * (vig >= 30 ? 0.35 : 1) : zs + R * 0.35, x = RX + s.pos[0], y = 0.02 + s.pos[1], P0 = [JAR[0], JAR[1], 0.115], top = [x, y, 0.150], P = !q.drop && u < 0.01 ? P0 : u < 0.7 ? mix(P0, top, ease(u / 0.7)) : mix(top, [x, y, zf], Math.pow((u - 0.7) / 0.3, 2)); const at = inW ? [x, y, zf] : P; if (inW && sunk && vig < 1) at[2] = Math.max(0.010, at[2]);
        const melt = v.melted && inW, vis = !(v.done && vig > 0) && bang < 0.55; bl.visible = melt && vis; cu.visible = !melt && vis; bl.position.set(at[0], at[1], at[2]); bl.scale.set(R * 1.05, R * 1.05, R * 0.9); cu.position.set(at[0], at[1], at[2]); cu.scale.setScalar(R * 0.9); cu.rotation.z = 0.4 + (inW ? s.ta * (vig > 0.01 && v.floats ? 0.6 : 0) : 0); tg.visible = !inW && s.fall < 0.72; tg.position.set(P[0], P[1], P[2] + r0 * 0.2); tg.grip(1);
        const act = inW && !v.done && (vig > 0 || v.t < 12), amt = vig > 0 ? clamp(0.25 + Math.log10(vig / 0.02) * 0.3, 0.15, 1) : 0.08 * (1 - v.t / 14); let j = 0; if (act) for (let i = 0; i < 260 * amt; i++) { const t = (s.ta * (0.9 + hsh(i, 1)) + hsh(i, 2)) % 1, a = hsh(i, 3) * TAU, r2 = R * (0.9 + 0.9 * hsh(i, 4)) + 0.002 * t, z = sunk ? at[2] + (zs - at[2]) * t : zs - 0.006 * (1 - t); fz.at(j++, x + Math.cos(a) * r2, y + Math.sin(a) * r2, z, 0.5 + hsh(i, 5)); } fz.done(j);
        st.visible = act && amt > 0.3 && vig < 30 || bang > 0.05 && !(v.done && s.over > 3); st.position.set(x, y, zs + 0.004); if (st.visible) st.step(s.ta); const burn = M.WATER[q.metal].flame && inW && !v.done && v.t > 0.05; fl.visible = !!burn && vig < 30 || bang > 0.02 && !v.done || (v.done && vig >= 30 && s.over < 0.25); fl.material.color.set({ K: '#C08CFF', Rb: '#D070D8', Cs: '#8C9CFF' }[q.metal] || '#FFB060'); fl.position.set(x, y - 0.005, zs + 0.016 + 0.02 * bang); fl.scale.setScalar(vig < 30 ? 0.07 + 0.012 * Math.sin(s.ta * 37) : 0.07 + 0.26 * bang); fl2.visible = fl.visible && vig >= 30; fl2.position.copy(fl.position); fl2.scale.setScalar(0.04 + 0.14 * bang); lp.intensity = fl.visible ? (vig < 30 ? 0.04 : 0.18) : 0; lp.position.set(x, y, 0.09);
        // the first instants: the metal has lost electrons, is all +, and stands out in spikes
        const sl = inW && !v.done && vig >= 0.5 ? M.spikes(v.t) * Math.max(0, 1 - v.t / (vig >= 30 ? 0.05 : 0.02)) : 0; let c1 = 0; if (sl > 0.02) for (let i = 0; i < N; i++) { const d = DIRS[i]; sp.at(c1++, at[0] + d.x * R * 0.8, at[1] + d.y * R * 0.8, at[2] + d.z * R * 0.7, [R * 0.55, R * 0.55, R * sl * (0.6 + 0.8 * hsh(i, 7))], QS[i]); } sp.done(c1);
        let d2 = 0; const tb = vig >= 30 && inW ? (v.done ? 1 : bang) : 0; if (tb > 0.15) { const tt = tb + s.over * 1.4; DR.forEach(o => { const r3 = 0.02 + 0.10 * o[2] * tt, z = zs + 0.16 * o[3] * tt - 0.16 * tt * tt; if (z < zs - 0.004 && tt > 0.4) return; dr.at(d2++, x + o[0] * r3, y + o[1] * r3, Math.max(zs, z), o[4]); }); } dr.done(d2);
        const rr = inW && v.floats && vig > 0 && !v.done; rg.visible = rr || tb > 0.1 && s.over < 1.2; const ph = (s.ta * 1.3) % 1; rg.position.set(x, y, zs + 0.0006); rg.scale.setScalar(tb > 0.1 ? 0.02 + 0.10 * Math.min(1, tb + s.over) : R * 1.6 + 0.018 * ph); rg.material.opacity = 0.4 * (1 - ph); hy.show(['1', '1/10', '1/100', '1/1,000', '1/10,000'][Math.round(q.cam)], '×', '#8FE0FF', inW ? (v.t < 0.01 ? (v.t * 1000).toFixed(2) + ' ms' : v.t.toFixed(v.t < 1 ? 3 : 1) + ' s') + ' since it touched' : 'film speed');
      };
    }, close ? { focus: [RX, 0.02, SURF], radius: 0.10, frame: [[RX - 0.060, -0.02, SURF - 0.020], [RX + 0.070, 0.05, SURF + 0.055]], view: { theta: -1.5, phi: 0.30 } } : { focus: [0, 0, 0.08], radius: 0.42, frame: [[-0.215, -0.165, 0], [0.270, 0.12, 0.215]], frameN: [[-0.190, -0.165, 0], [0.255, 0.12, 0.205]], view: { theta: -1.5, phi: 0.40 } });
    G.draw(g, S, sc, { bg: BG });
    if (!p.drop && !close) G.handle(g, S, [JAR[0], JAR[1] - 0.012, 0.115], 'drop'); if (!close) G.handle(g, S, [0.205 + 0.058, -0.130, 0.030], 'cam', { r: 11 });
    const nm = METNAME(p.metal), vig = M.WATER[p.metal].front, does = M.WATER[p.metal].does, inW = S.fall >= 1, t = w.t, tsay = t < 0.01 ? (t * 1000).toFixed(1) + ' thousandths of a second' : t.toFixed(t < 1 ? 2 : 1) + ' s';
    G.labels(g, S, [{ at: [JAR[0], JAR[1], 0.115], text: p.drop || close ? null : nm, sub: p.size === 'pea' ? 'a piece the size of a pea' : 'a piece the size of a grain of rice', side: 't' }, { at: [RX + S.pos[0], 0.02 + S.pos[1], SURF + 0.012], text: inW && !w.done && (vig < 30 || t < 0.02) ? (t < 0.02 && vig >= 0.5 && M.spikes(t) > 0.3 ? 'it has lost electrons: all +, it bursts into spikes' : w.melted ? 'melted to a ball' : w.floats ? 'floats' : 'sinks') : null, side: 'r', r: 12 }, { at: [RX - 0.075, -0.05, SURF], text: S.pinkK > 0.25 ? 'pink: the water has changed' : null, side: 'l', colour: '#FF9AC8' }]);
    K0.header(g, !p.drop ? cap(nm) + ', from under the oil. Let go of it over the water' : !inW ? 'Falling' : w.done ? (vig >= 30 ? cap(nm) + ' burst in ' + (t < 0.1 ? 'less than a tenth of a second' : tsay) : vig > 0 ? cap(nm) + ': used up after ' + (t < 60 ? t.toFixed(t < 10 ? 1 : 0) + ' s' : (t / 60).toFixed(1) + ' minutes') : cap(nm) + ': half a minute, and it is still there') : cap(nm) + ' ' + does + '. ' + cap(tsay),
      w.done ? 'gas made: ' + w.H2_mL.toFixed(w.H2_mL < 10 ? 1 : 0) + ' mL of hydrogen · the times are typical ones: a real piece varies' : 'behind a safety screen · even a pea of potassium can blind: that is why it is done here');
  }
  function drawGas(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A7(), n = nar(g), q0 = M.TAKERS[p.gas], C = { Cl: ['#C9D85A', 0.24], Br: ['#A2461C', 0.46], I: ['#7A3FA8', 0.34], Ar: ['#FFFFFF', 0] }[p.gas];
    const sc = G.scene(S, 'gas' + p.gas + n, K => {
      const T = K.T; K.lab({ w: 1.1, d: 0.62, top: 'slate', room: 0.5 }); const X0 = -0.02, jr = K.jar(0.058, 0.155, { at: [X0, 0, 0] }); void jr; K.contact(0.075, { at: [X0, 0, 0] }); K.mesh(new T.CylinderGeometry(0.0555, 0.0555, 0.146, 48).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: C[0], transparent: true, opacity: C[1], depthWrite: false }), { at: [X0, 0, 0.078], order: 3, cast: false }); A.plate(K, 0.074, 0.020, [M.BY[p.gas].name.toUpperCase()], { at: [X0, -0.066, 0.011] });
      const wo = K.group(), m = new T.MeshStandardMaterial({ color: '#6A6E74', metalness: 0.9, roughness: 0.5, emissive: '#FF5A1E', emissiveIntensity: 0 }), r = i => hsh(i, 1); for (let i = 0; i < 26; i++) { const P = []; for (let j = 0; j < 9; j++) P.push([(hsh(i * 9 + j, 2) - 0.5) * 0.036, (hsh(i * 9 + j, 3) - 0.5) * 0.034, (hsh(i * 9 + j, 4) - 0.5) * 0.040]); K.tube(P, 0.0005 + 0.0003 * r(i), m, { in: wo, steps: 40, seg: 5 }); } K.rod([0, 0, 0.018], [0, 0, 0.150], 0.0014, 'steel', { in: wo }); const hd = K.stand(0.36, { at: [X0 + 0.002, 0.075, 0] }); void hd; const hl = K.glow('#FF7A2A', 0.10, { in: wo, alpha: 0.9 }), lp = K.lamp('#FF8A3A', 0, { in: wo, at: [0, -0.03, 0], range: 0.6 }), sm = K.puffs(24, { at: [X0, 0, 0.09], spread: 0.018, rise: 0.10, size: 0.040, life: 2.4, color: '#7A3A1C', alpha: 0.5 }), bu = K.burner({ at: [0.150, 0.02, 0] });
      // the taker's own size beside it: an atom of each gas, and how hard it pulls an electron in
      const cu = n ? null : A.cube(K, 0.120, 0.085, 0.100, { at: [-0.215, -0.01, 0], text: 'IT TAKES AN ELECTRON', dark: '#1B2433' }), sh = cu && A.shells(K, 4, { in: cu.in, at: [0.020, 0, 0.052] }); const e = M.BY[p.gas], R = M.shellRadii(e.Z).slice(-4), k = 0.034 / 115;
      return s => { const u = s.low, z = 0.285 - 0.205 * ease(u), hot = u < 1 ? 1 : Math.max(q0.bright, 0) * Math.exp(-Math.max(0, s.glowT - 4) / 2) + (q0.bright < 0.01 ? Math.exp(-s.glowT / 1.2) * 0.6 : 0); wo.position.set(X0, 0, z); m.emissiveIntensity = 0.55 + 2.4 * hot; m.emissive.set(hot > 0.7 ? '#FF7A2A' : '#C2300E'); if (u >= 1 && hot < 0.05) m.emissiveIntensity = 0; hl.material.opacity = clamp(hot, 0, 1); hl.scale.setScalar(0.05 + 0.13 * hot); lp.intensity = 0.09 * hot; bu.flame(u < 0.1 ? 0.7 : 0.35, 1, s.ta); sm.visible = u >= 1 && q0.bright > 0.1 && s.glowT > 0.3; if (sm.visible) { sm.emit = q0.bright; sm.step(s.ta); } if (sh) { const c = e.shells.slice(-R.length); const t = s.glowT > 0.4 && q0.grip > 0 ? ease((s.glowT - 0.4) / 0.8) : 0, ro = R[R.length - 1] * k, from = [-0.072, -0.01, 0.022], d = [-ro, 0, 0]; const cc = c.slice(); if (q0.grip > 0) cc[cc.length - 1] = Math.min(8, c[c.length - 1] + 1); sh.show(R.map(v => v * k), cc, s.ta * 0.4, 0.0050, q0.grip > 0 ? mix(from, d, t) : null); } };
    }, { env: 0.34, key: 1.5, focus: [0, 0, 0.12], radius: 0.42, frame: [[-0.290, -0.11, 0], [0.215, 0.12, 0.330]], frameN: [[-0.120, -0.11, 0], [0.215, 0.12, 0.330]], view: { theta: -1.5, phi: 0.16 } });
    G.draw(g, S, sc, { bg: BG }); if (!p.drop) G.handle(g, S, [-0.02, -0.01, 0.285], 'drop');
    const nm = M.BY[p.gas].name, hot = S.low >= 1;
    G.labels(g, S, [{ at: [-0.02, 0, S.low > 0.5 ? 0.09 : 0.285], text: !p.drop ? 'red-hot iron wool' : hot ? (q0.bright > 0.8 ? 'it glares' : q0.bright > 0.3 ? 'it glows' : q0.bright > 0.1 ? 'a dull glow' : 'it goes dark') : null, side: 'r', r: 20, colour: '#FFC79A' }, { at: [-0.195, -0.03, 0.105], text: n ? null : p.gas === 'Ar' ? 'full outer shell' : '7 outer electrons, room for 1 more', side: 't' }]);
    K0.header(g, !p.drop ? 'A jar of ' + nm + '. Lower the red-hot iron wool into it' : !hot ? 'Going in' : 'Iron in ' + nm + ': ' + (p.gas === 'Ar' ? 'nothing happens, and it cools down' : q0.does), hot ? (p.gas === 'Ar' ? 'argon neither gives nor takes an electron' : 'lower in this family the atom is wider, and its grip on a new electron is weaker') : 'on this side of the table atoms take electrons · chlorine and bromine are poisonous: only in a fume cupboard');
  }

  function drawStage(S, g) { S.nar = nar(g); camFit(S); ({ cell: drawCell, groups: drawGroups, metals: drawMetals, gap: drawGap, why: drawWhy, reactivity: drawReact })[S.p.setup](S, g); }

  /* the gold rings */
  function onDrag(S, e) {
    const p = S.p, G = window.GL3, dn = e.phase === 'start', up = e.phase === 'end', id = e.id; if (dn) { S.dx = 0; S.dy = 0; } else { S.dx += e.dx || 0; S.dy += e.dy || 0; } const tap = Math.hypot(S.dx, S.dy) < 6;
    if (id === 'tile' && up) p.put = Math.min(2, Math.round(p.put) + 1);
    if (id === 'fold') { if (dn) S.n0 = p.len; else { const a = G.at(S, [0, -0.02, 0.01]), b = G.at(S, [0.262, -0.02, 0.01]); p.len = clamp(Math.round(S.n0 + S.dx / Math.max(1, b.x - a.x) * 10), 2, 20); } if (up) p.folded = 1; }
    if (id === 'len' || id === 'len4') { if (dn) S.n0 = p[id]; else { const a = G.at(S, [0, 0, 0.01]), b = G.at(S, [0.0545, 0, 0.01]); p[id] = clamp(Math.round(S.n0 + S.dx / Math.max(1, b.x - a.x)), 2, 20); if (p.len !== 8) p.gap = 0; } }
    if (id === 'gap') { if (dn) S.n0 = p.gap; else { const a = G.at(S, [0, 0, 0.01]), b = G.at(S, [0.0545, 0, 0.01]); p.gap = clamp(Math.round(S.n0 + S.dx / Math.max(1, b.x - a.x)), 0, 10); p.he = p.gap >= 10 ? 1 : 0; } }
    if (id.slice(0, 4) === 'dip:' && up) p.dipc = p.dipc === +id.slice(4) ? -1 : +id.slice(4);
    if (id === 'hammer' && up) p.blow = 1; if (id === 'lift' && up) p.wired = 1; if (id === 'flame' && !dn && !up) p.Tc = clamp(Math.round((p.Tc + (e.dx - e.dy) * 1.4) / 2) * 2, 20, 300); if (id.slice(0, 5) === 'tray:' && up) p.tray = id.slice(5);
    if (id === 'dial' && !dn && !up) p.guess = clamp(Math.round((p.guess + ((e.dx || 0) - (e.dy || 0)) * 0.03) * 10) / 10, 0.5, 12); if (id === 'send' && up) p.sent = 1; if (id === 'seal' && up) p.broken = 1;
    if (id === 'pull') { S.held = !up; const a = G.at(S, [WX, 0.02, WZ]), b = G.at(S, [WX + 0.18, 0.0, WZ + 0.06]), L1 = Math.hypot(b.x - a.x, b.y - a.y) || 1; if (!dn) S.pull = clamp(Math.hypot(S.dx, S.dy) / L1, 0, 1); if (up && tap) p.off = 1; if (S.pull >= 0.97) { S.pull = 1; p.off = 1; } }
    if (id === 'add' && up) p.Z = Math.min(20, Math.round(p.Z) + 1); if (id === 'less' && up) p.Z = Math.max(1, Math.round(p.Z) - 1);
    if (id === 'drop' && up) p.drop = 1; if (id === 'cam' && up) p.cam = (Math.round(p.cam) + 1) % 5;
  }

  /* ============================================================
     GRAPHS — what has been measured, never what will be
     ============================================================ */
  const CA = '#FFB27A', CB = '#7CC8FF', INK = '#05080F', bars = (P, g, V, w) => P.clip(() => V.forEach(([i, v, c]) => P.area([[i - (w || 0.32), v], [i + (w || 0.32), v]], 0, g.alpha(c, 0.85))));
  function plot1(S, g) {
    const p = S.p, T = g.theme;
    if (p.setup === 'cell') { const on = [S.cast[0] >= 1 ? S.W.left_g : 0, S.cast[1] >= 1 && S.rest > 0.3 ? S.W.right_g : 0], P = g.Plot({ xmin: -0.5, xmax: 1.5, ymin: 0, ymax: 22, pad: { t: 14 }, xlabel: '', ylabel: 'on the pan (g)', xticks: [0, 1], xfmt: v => M.BY[Math.round(v) ? p.right : p.left].name, yfmt: v => v.toFixed(0) }).frame(); bars(P, g, [[0, on[0], CB], [1, on[1], CA]]); on.forEach((v, i) => v && P.tag(i, v + 1, v.toFixed(1), T['text-2'], 'center')); if (!on[0]) P.tag(0.5, 11, 'weigh them first', T['text-3'], 'center'); return; }
    if (p.setup === 'groups') { const P = g.Plot({ xmin: 0, xmax: 39, ymin: 0, ymax: 1.1, pad: { t: 14 }, xlabel: 'atomic number', ylabel: { wide: 'width of the atom', melts: 'melting point', holds: 'hold on an electron' }[p.tall], xfmt: v => v.toFixed(0), yfmt: () => '' }).frame(), pts = []; for (let z = 1; z <= 38; z++) pts.push([z, M.heightOf(z, p.tall)]); P.clip(() => { P.line(pts, '#8E9CC0', 1.4); pts.forEach(q => P.dot(q[0], q[1], 3.2, TINT(q[0]), INK)); }); if (seen(S)) [3, 11, 19, 37].forEach(z => P.tag(z, M.heightOf(z, p.tall) + 0.05, M.EL[z].sym, T['text-2'], 'center')); return; }
    if (p.setup === 'metals') { const h = S.hist, ym = Math.max(5, ...h.map(q => q[1] * 1.15)), P = g.Plot({ xmin: 0, xmax: 310, ymin: 0, ymax: Math.min(70, ym), pad: { t: 14 }, xlabel: 'temperature of the lump (°C)', ylabel: 'current (mA)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { P.line(h, CA, 2); h.forEach(q => P.dot(q[0], q[1], 3.5, CA, INK)); }); if (!h.length) P.tag(155, ym / 2, 'put a lump in the lamp circuit', T['text-3'], 'center'); return; }
    if (p.setup === 'gap') { const u = S.fore.used, V = u.map((k, i) => [i, M.BY[k].density, CB]).concat([[u.length, p.guess, '#FFD36B']]), P = g.Plot({ xmin: -0.5, xmax: u.length + 0.5, ymin: 0, ymax: Math.max(12.5, ...V.map(q => q[1])), pad: { t: 14 }, xlabel: '', ylabel: 'a cube weighs (g)', xticks: V.map((_, i) => i), xfmt: v => u[Math.round(v)] ? M.BY[u[Math.round(v)]].name : 'your cube', yfmt: v => v.toFixed(0) }).frame(); bars(P, g, V); V.forEach(q => P.tag(q[0], q[1] + 0.5, q[1].toFixed(1), T['text-2'], 'center')); return; }
    if (p.setup === 'why') { const L0 = S.log.pulls, ks = Object.keys(L0).map(Number), P = g.Plot({ xmin: 0, xmax: 21, ymin: 0, ymax: 27, pad: { t: 14 }, xlabel: 'number of protons', ylabel: 'pull needed', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => ks.forEach(z => { if (L0[z + 1]) P.line([[z, L0[z]], [z + 1, L0[z + 1]]], '#8E9CC0', 1.4); })); P.clip(() => ks.forEach(z => P.dot(z, L0[z], 4.5, CB, INK))); ks.forEach(z => P.tag(z, L0[z] + 1.6, M.EL[z].sym, T['text-2'], 'center')); if (!ks.length) P.tag(10.5, 13, 'a dot for every electron you pull off', T['text-3'], 'center'); return; }
    if (p.side === 'gas') { const R = S.log.runs, V = ['Cl', 'Br', 'I'].map((k, i) => [i, R['g' + k] ? M.TAKERS[k].iron : 0, CA]), P = g.Plot({ xmin: -0.5, xmax: 2.5, ymin: 0, ymax: 440, pad: { t: 14 }, xlabel: '', ylabel: 'heat given out (kJ)', xticks: [0, 1, 2], xfmt: v => ['chlorine', 'bromine', 'iodine'][Math.round(v)] || '', yfmt: v => v.toFixed(0) }).frame(); bars(P, g, V); V.forEach(q => P.tag(q[0], q[1] + 22, q[1] ? q[1].toFixed(0) : 'not tried', T['text-3'], 'center')); return; }
    const h = S.hist, l = h.length ? h[h.length - 1] : [1, 1], P = g.Plot({ xmin: 0, xmax: Math.max(1e-3, l[0]) * 1.05, ymin: 0, ymax: Math.max(1e-3, l[1]) * 1.15, pad: { t: 14 }, xlabel: 'seconds since it touched the water', ylabel: 'hydrogen (mL)', xfmt: v => l[0] < 0.1 ? v.toFixed(3) : v.toFixed(l[0] < 5 ? 1 : 0), yfmt: v => v.toFixed(l[1] < 3 ? 1 : 0) }).frame(); P.clip(() => P.line(h, CB, 2.4)); if (!h.length) P.tag(0.5, 0.55, 'drop a piece in', T['text-3'], 'center');
  }
  function plot2(S, g) {
    const p = S.p, T = g.theme;
    if (p.setup === 'cell') { const V = Object.values(S.log.cell).filter(q => q[2] === 'size'), pts = {}; V.forEach(q => { pts[q[0]] = q[3]; pts[q[1]] = q[4]; }); const P = g.Plot({ xmin: 0, xmax: 220, ymin: 0, ymax: 22, pad: { t: 14 }, xlabel: 'mass in the box of the table', ylabel: 'a 1 cm cube (g)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => Object.keys(pts).forEach(k => P.dot(M.BY[k].mass, pts[k], 5, CA, INK))); Object.keys(pts).forEach(k => P.tag(M.BY[k].mass, pts[k] + 1.4, k, T['text-2'], 'center')); if (!V.length) P.tag(110, 11, 'a dot for every cube you weigh', T['text-3'], 'center'); return; }
    if (p.setup === 'groups') { const D = S.dips || {}, V = { nothing: 0, 'few bubbles': 1, dissolves: 1, fizzes: 2, races: 3, burns: 4, bursts: 5, attacks: 5 }, ks = Object.keys(D).map(Number), P = g.Plot({ xmin: 0, xmax: 39, ymin: -0.4, ymax: 5.6, pad: { t: 14, l: 84 }, xlabel: 'atomic number', ylabel: '', yticks: [0, 1, 2, 3, 4, 5], xfmt: v => v.toFixed(0), yfmt: v => ['nothing', 'a little', 'fizzes', 'races', 'burns', 'bursts'][Math.round(v)] || '' }).frame(); P.clip(() => ks.forEach(z => P.dot(z, V[D[z]] || 0, 4.5, TINT(z), INK))); ks.filter(z => V[D[z]] > 1).forEach(z => P.tag(z, V[D[z]] + 0.38, M.EL[z].sym, T['text-2'], 'center')); if (!ks.length) P.tag(19, 2.6, 'dip a column: a dot for every sample', T['text-3'], 'center'); return; }
    if (p.setup === 'metals') { const L0 = S.log.trays, V = M.LUMPS.map((q, i) => [i + 1, L0[q.sym]]), P = g.Plot({ xmin: 0.4, xmax: 10.6, ymin: 0.4, ymax: 3.6, pad: { t: 14, l: 84 }, xlabel: 'lump', ylabel: '', xticks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], yticks: [1, 2, 3], xfmt: v => String(Math.round(v)), yfmt: v => ['', 'non-metal', 'in between', 'metal'][Math.round(v)] || '' }).frame(); const Y = { metal: 3, metalloid: 2, 'non-metal': 1 }; P.clip(() => V.forEach(q => q[1] && P.dot(q[0], Y[q[1]], 6, { metal: CB, metalloid: '#B6E08A', 'non-metal': CA }[q[1]], INK))); V.forEach((q, i) => q[1] && P.tag(q[0], Y[q[1]] + 0.28, M.LUMPS[i].sym, T['text-2'], 'center')); if (!Object.keys(L0).length) P.tag(5.5, 2, 'the lumps you have settled', T['text-3'], 'center'); return; }
    if (p.setup === 'gap') { const V = Object.values(S.log.gaps), P = g.Plot({ xmin: 0, xmax: 12, ymin: 0, ymax: 12, pad: { t: 14 }, xlabel: 'your cube (g)', ylabel: 'the sealed box (g)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { P.line([[0, 0], [12, 12]], '#8E9CC0', 1.2, [4, 3]); if (S.lid > 0.6 || V.length > 1) V.filter(q => q[0] !== p.hole || S.lid > 0.6).forEach(q => P.dot(q[1], q[2], 5, CA, INK)); }); P.tag(8.6, 9.6, 'on this line: level', T['text-3'], 'right'); return; }
    if (p.setup === 'why') { const Z = Math.round(p.Z), P = g.Plot({ xmin: 0, xmax: 21, ymin: 0, ymax: 280, pad: { t: 14 }, xlabel: 'number of protons', ylabel: 'atom, centre to edge (pm)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(), ks = Object.keys(S.log.pulls).map(Number); P.clip(() => { ks.forEach(z => P.dot(z, M.EL[z].radius, 4.5, CA, INK)); P.dot(Z, M.EL[Z].radius, 6, '#FFD36B', INK); }); P.tag(Z, M.EL[Z].radius + 18, M.EL[Z].sym, T['text-2'], 'center'); return; }
    if (p.side === 'gas') { const ks = ['Cl', 'Br', 'I'].filter(k => S.log.runs['g' + k]), P = g.Plot({ xmin: 60, xmax: 130, ymin: 2.8, ymax: 3.8, pad: { t: 14 }, xlabel: 'atom, centre to edge (pm)', ylabel: 'grip on a new electron', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(1) }).frame(); P.clip(() => ks.forEach(k => P.dot(M.BY[k].radius, M.TAKERS[k].grip, 5, CA, INK))); ks.forEach(k => P.tag(M.BY[k].radius, M.TAKERS[k].grip + 0.06, k, T['text-2'], 'center')); if (!ks.length) P.tag(95, 3.3, 'a dot for every gas you try', T['text-3'], 'center'); return; }
    const R = Object.values(S.log.runs).filter(q => q[0] === 'water' && isFinite(q[2]) && q[3] === p.size), P = g.Plot({ xmin: 3.6, xmax: 6.4, ymin: -2.4, ymax: 3, pad: { t: 14, l: 62 }, xlabel: 'pull needed to free its electron', ylabel: '', yticks: [-2, -1, 0, 1, 2], xfmt: v => v.toFixed(1), yfmt: v => ({ '-2': '0.01 s', '-1': '0.1 s', 0: '1 s', 1: '10 s', 2: '100 s' })[Math.round(v)] || '' }).frame(); P.clip(() => R.forEach(q => P.dot(M.BY[q[1]].ion, Math.log10(q[2]), 5, CB, INK))); R.forEach(q => P.tag(M.BY[q[1]].ion, Math.log10(q[2]) + 0.35, q[1], T['text-2'], 'center')); if (!R.length) P.tag(5, 0.3, 'how long each piece lasts', T['text-3'], 'center');
  }

  /* ============================================================
     READOUTS, WORDS, EQUATIONS
     ============================================================ */
  function readouts(S) {
    const p = S.p, W = S.W;
    if (p.setup === 'cell') { const a = M.BY[p.left], b = M.BY[p.right], ok = S.rest > 0.3; return [{ label: cap(a.name) + ', left', value: S.cast[0] >= 1 && ok ? W.left_g.toFixed(1) : '–', unit: ok ? 'g' : '', flag: 'accent' }, { label: cap(b.name) + ', right', value: ok ? W.right_g.toFixed(1) : '–', unit: ok ? 'g' : '', flag: 'accent' }, { label: 'Mass in the box', value: a.mass.toFixed(0) + ' · ' + b.mass.toFixed(0), hint: 'left · right' }, { label: 'Protons', value: a.Z + ' · ' + b.Z, hint: 'left · right' }].concat(p.nano || seen(S) ? [{ label: 'Atoms in a cubic nanometre', value: Math.round(M.atomsPerNm3(a)) + ' · ' + Math.round(M.atomsPerNm3(b)), hint: 'left · right' }] : []); }
    if (p.setup === 'groups') { const J = S.J, u = S.F ? M.columnOf(S.F, 3).filter(z => z > 1) : []; return [{ label: 'Rows of', value: p.folded ? '2, ' + p.len + ', ' + p.len + ', ' + p.len4 : 'one line', flag: 'accent' }, { label: 'In lithium’s column', value: p.folded ? u.map(z => M.EL[z].sym).join(' ') : '–' }, { label: 'Columns that are families', value: J ? String(J.families) : '–' }, { label: 'Columns still mixed', value: J ? String(J.mixed) : '–' }]; }
    if (p.setup === 'metals') { const t = S.tested; return [{ label: 'Lump', value: String(Math.round(p.lump)), flag: 'accent', hint: S.verdict && S.verdict.ok && S.verdict.enough ? M.BY[S.sym].name : 'no name yet' }, { label: 'Under the hammer', value: t.hammer ? HOW[M.LUMPS.find(q => q.sym === S.sym).hammer].split(' ')[0] : '–' }, { label: 'Temperature', value: S.temp.toFixed(0), unit: '°C' }, { label: 'Current', value: S.wire > 0.98 ? (S.lit.amps * 1000).toFixed(S.lit.amps < 0.01 ? 3 : 2) : '–', unit: S.wire > 0.98 ? 'mA' : '', hint: 'the eye sees the lamp from 15 mA' }, { label: 'Lumps settled', value: Object.keys(S.log.trays).length + ' of 10' }]; }
    if (p.setup === 'gap') { const f = S.fore; return [{ label: 'Your cube', value: p.guess.toFixed(1), unit: 'g', flag: 'accent' }, { label: 'Neighbours weigh', value: f.used.map(k => M.BY[k].density.toFixed(1)).join(' · '), unit: 'g', hint: f.used.map(k => M.BY[k].name).join(' · ') }, { label: 'The sealed box', value: S.lid > 0.6 ? S.seal.box_g.toFixed(2) : '?', unit: S.lid > 0.6 ? 'g' : '' }, { label: 'Times on the balance', value: String(S.tries || 0) }]; }
    if (p.setup === 'why') { const b = S.b; return [{ label: 'Element', value: M.EL[p.Z].name, flag: 'accent' }, { label: 'Shells', value: b.shells.join(' · '), hint: 'electrons in each, from the inside' }, { label: 'Outer electrons', value: String(b.outer) }, { label: 'Pull needed', value: S.log.pulls[p.Z] ? b.pull.toFixed(1) : '–', hint: S.log.pulls[p.Z] ? 'to free the outermost one' : 'pull it off to find out' }, { label: 'Centre to edge', value: String(M.EL[p.Z].radius), unit: 'pm', hint: 'millionths of a millionth of a metre' }]; }
    if (p.side === 'gas') { const q = M.TAKERS[p.gas]; return [{ label: 'Gas in the jar', value: M.BY[p.gas].name, flag: 'accent' }, { label: 'Outer electrons', value: String(M.BY[p.gas].outer) }, { label: 'What the iron does', value: S.glowT > 1 ? (q.bright > 0.8 ? 'glares' : q.bright > 0.3 ? 'glows' : q.bright > 0.1 ? 'dull glow' : 'goes dark') : '–' }, { label: 'Heat given out', value: S.glowT > 4 ? q.iron.toFixed(0) : '–', unit: S.glowT > 4 ? 'kJ' : '', hint: 'for 56 g of iron' }]; }
    const w = S.w, e = M.BY[p.metal]; return [{ label: 'Since it touched', value: w.t < 0.1 ? (w.t * 1000).toFixed(w.t < 0.01 ? 2 : 1) : w.t.toFixed(1), unit: w.t < 0.1 ? 'ms' : 's', flag: 'accent' }, { label: 'Metal left', value: ((1 - w.used) * 100).toFixed(0), unit: '%' }, { label: 'Hydrogen made', value: w.H2_mL.toFixed(w.H2_mL < 10 ? 1 : 0), unit: 'mL' }, { label: 'Its outer electron', value: S.log.pulls[e.Z] || seen(S) ? e.ion.toFixed(1) : '–', hint: 'pull needed to free it' }, { label: 'Film', value: SPEEDSAY[Math.round(p.cam)] }];
  }
  const PLAIN = {
    cell: 'A box of the table gives the number of protons, the symbol, the name and the average mass of one atom. It does not tell you how heavy a lump is: that also depends on how tightly the atoms are packed.',
    groups: 'Put the elements in order of their protons and the same behaviour comes back again and again. Start a new row each time it comes back, and the elements that are alike stand in columns. A column is a group. A row is a period.',
    metals: 'Metals shine, bend and carry current even when cold. Most non-metals do none of these. A few elements, like silicon, are in between: metalloids. No single test settles it.',
    gap: 'Properties change in steps along a row and down a column. So the neighbours of an empty place tell you what belongs there, even before anyone has found it.',
    why: 'Electrons fill shells from the inside out. When a shell is full, the next electron starts a new shell, farther out and loosely held, and a new row begins. Elements in one column have the same number of outer electrons, so they behave alike.',
    reactivity: 'Down the first column the atoms get wider and the outer electron comes off more easily, so the metals react faster. On the other side of the table atoms take electrons, and there the grip gets weaker lower down.'
  };
  function equation(S) {
    const p = S.p, E = L.E, eq = ' ' + E.op('=') + ' ';
    if (p.setup === 'cell') return 'grams in a cube' + eq + 'atoms in it × mass of one atom'; if (p.setup === 'groups') return 'rows: 2, 8, 8, 18, 18, 32, 32'; if (p.setup === 'metals') return 'current' + eq + E.frac('6 volts', 'lamp + lump'); if (p.setup === 'gap') return 'forecast' + eq + E.frac('sum of the neighbours', 'how many there are');
    if (p.setup === 'why') return 'outer electrons' + eq + 'protons − electrons in the full shells'; return p.side === 'gas' ? 'iron + chlorine → iron chloride' : 'sodium + water → sodium hydroxide + hydrogen';
  }
  const EQ_NOTE = {
    cell: 'Gold: 59 atoms in every cubic nanometre. Lead: 33. A lead atom is 5 % heavier, but there are far fewer of them.',
    groups: 'Each new row is as long as it takes for the behaviour to come back. Atom widths here are one published set of calculated values (Clementi, 1967); other sets differ a little, but the peaks are in the same places.',
    metals: 'A metal has loose electrons at any temperature. In silicon heat has to shake them loose: a cube of very pure silicon falls from about 600,000 ohms at 20 °C to a few hundred at 150 °C. Computer chips are made of it. Bendable and drawn into wire have old names: malleable and ductile.',
    gap: 'A plain mean works well in the middle of the table and badly at its edge: try potassium. It also fails for melting points: the neighbours of germanium say about 620 °C, and it melts at 938 °C.',
    why: 'The scale shows the energy that frees the electron, in the units physicists use for atoms. The small dips at boron and oxygen are real. Potassium’s atom is a special case: its last electron starts the fourth shell although the third could take more.',
    reactivity: 'The heat is not the reason. For the same number of atoms lithium gives out the most heat of all five, 222 kJ against caesium’s 203. What changes is how fast it goes. In 2015 a high-speed camera showed why sodium and potassium can explode: electrons leave so fast that the metal is left all +, and it tears itself apart.'
  };

  /* ============================================================
     PREDICT FIRST
     ============================================================ */
  const ASK = {
    cell: S => { const p = S.p, a = M.BY[p.left], b = M.BY[p.right], at = p.rule === 'atoms', side = { left: 'l', right: 'r', level: 'same' }; return { ask: () => at ? 'Now each pan gets the same number of atoms, ' + a.name + ' on the left and ' + b.name + ' on the right. Which side sinks?' : 'Two cubes of the same size. ' + cap(b.name) + '’s box says ' + b.Z + ' and ' + b.mass.toFixed(0) + '. ' + cap(a.name) + '’s box says ' + a.Z + ' and ' + a.mass.toFixed(0) + '. Which cube is heavier?', options: [{ v: 'l', label: cap(a.name) + (p.left === p.right ? ', on the left' : '') }, { v: 'r', label: cap(b.name) + (p.left === p.right ? ', on the right' : '') }, { v: 'same', label: 'Both the same' }], answer: side[S.W.sinks], about: () => [p.left, p.right, p.rule].join(), done: () => S.rest > 0.5, now: 'Drop each box into the casting machine: tap its gold ring.', why: () => p.left === p.right ? 'The same metal, packed the same way: the pans are level.' : at ? 'Now the box of the table has the last word: it gives the mass of one atom, and both pans hold the same number of them.' : 'The box gives the mass of one atom, not how many fit in a cube. ' + cap(a.name) + ' packs ' + Math.round(M.atomsPerNm3(a)) + ' atoms into a cubic nanometre, ' + b.name + ' ' + Math.round(M.atomsPerNm3(b)) + '. Now put the same number of atoms on each pan.' }; },
    groups: S => ({ ask: () => 'The samples lie in order of their protons. Lithium, number 3, fizzes in water. Which others will fizz just like it?', options: [{ v: 'near', label: 'Its neighbours, 4 and 5' }, { v: 'far', label: '11 and 19, far along the line' }, { v: 'metal', label: 'Every metal' }, { v: 'none', label: 'None of them' }], answer: 'far', done: () => S.J && S.J.lined && dipped(S).includes(3) && S.dip.t > 1.5, now: () => !S.p.folded ? 'Fold the ribbon: drag its gold ring to where you think a new row begins.' : S.J && S.J.lined ? 'Now dip lithium’s column into water: tap the small ring in front of it.' : 'Change the length of the rows until samples that look alike stand under each other. Dip a column to test it.', why: 'Lithium, sodium, potassium and rubidium are 8, 8 and 18 places apart. The same behaviour comes back, and the fold puts it in one column. Now pull the short rows open and do the same for the quiet gases.' }),
    metals: S => { const p = S.p, L1 = M.LUMPS.find(q => q.sym === S.sym), t = { spreads: 'spread', dents: 'dent', squashes: 'spread', splashes: 'splash', shatters: 'break', crumbles: 'break', crushes: 'break' }; return { ask: () => 'Lump ' + Math.round(p.lump) + ' is ' + LOOKS[S.sym].replace(', and it flows', '') + '. You hit it with a hammer. It…', options: [{ v: 'dent', label: 'Takes a small dent' }, { v: 'spread', label: 'Spreads out flat' }, { v: 'break', label: 'Breaks into bits' }, { v: 'splash', label: 'Splashes' }], answer: t[L1.hammer], about: () => String(p.lump), done: () => S.hit >= 1, now: 'Swing the hammer: tap its gold ring.', why: () => ({ spread: 'Rows of its atoms slip over each other and still hold together: metals do that.', dent: 'It is hard, but its rows of atoms slip a little and still hold: a metal.', break: S.T.kind === 'metal' ? 'Bismuth is a metal, and yet it breaks. That is why one test is never enough.' : 'Its atoms are tied to fixed neighbours. When the ties snap, it breaks. It can still shine like a metal.', splash: 'This one is liquid at room temperature, and still a metal: mercury.' })[t[L1.hammer]] + ' Now try it in the lamp circuit, cold and hot.' }; },
    gap: S => { const h = S.p.hole, off = Math.abs(M.forecast(h).off), known = h === 'Ge' ? 'It is 1871. Nobody has ever found element 32.' : 'Element ' + M.BY[h].Z + ' has been taken out of the table.'; return { ask: () => known + ' Can its neighbours tell you how heavy a cube of it is?', options: [{ v: 'no', label: 'No: nobody can know before they have it' }, { v: 'rough', label: 'Only “heavy” or “light”' }, { v: 'yes', label: 'Yes, to within a tenth' }], answer: off < 0.1 ? 'yes' : 'rough', about: () => h, done: () => S.lid > 0.6, now: () => !S.p.sent ? 'Look at the neighbours’ cards, turn the dial to your own forecast, and put your cube on the balance.' : 'Level or not? Turn the dial until it is, then break the seal.', why: () => 'The mean of the neighbours is ' + M.forecast(h).value.toFixed(1) + ' g, the truth ' + S.seal.box_g.toFixed(2) + ' g. ' + (off < 0.1 ? 'A hole in a pattern has a shape.' : 'At the edge of the table there are no neighbours on one side, and the method is poor.') }; },
    why: S => ({ ask: () => 'Neon has 10 protons and holds its electrons hard. Sodium has 11 protons. To pull off sodium’s outermost electron you need…', options: [{ v: 'more', label: 'A harder pull' }, { v: 'same', label: 'About the same' }, { v: 'less', label: 'A much weaker pull' }], answer: 'less', done: () => !!S.log.pulls[10] && !!S.log.pulls[11] && S.freed > 0, now: () => !S.log.pulls[10] ? 'Pull an electron off neon first: drag the gold ring at the hook.' : 'Now add one proton and one electron, and pull again.', why: () => 'Neon needed 21.6, sodium only 5.1. Neon’s outer shell is full, so sodium’s last electron sits in a new shell, far out, with ten others between it and the nucleus. More protons do not always hold harder.' }),
    reactivity: S => { const p = S.p; if (p.side === 'gas') return { ask: () => p.gas === 'Ar' ? 'Argon stands right beside chlorine. Red-hot iron wool goes into a jar of argon. The iron…' : p.gas === 'Cl' ? 'Now the other side of the table. Red-hot iron wool goes into chlorine. The iron…' : 'Chlorine makes red-hot iron glare. ' + cap(M.BY[p.gas].name) + ' is lower in the same family. Compared with chlorine, the reaction is…', options: p.gas === 'Ar' || p.gas === 'Cl' ? [{ v: 'glare', label: 'Glares brighter' }, { v: 'dark', label: 'Goes dark and cools' }, { v: 'gone', label: 'Explodes' }] : [{ v: 'wild', label: 'Wilder' }, { v: 'weak', label: 'Weaker' }, { v: 'same', label: 'No different' }], answer: p.gas === 'Ar' ? 'dark' : p.gas === 'Cl' ? 'glare' : 'weak', about: () => p.side + p.gas, done: () => S.glowT > 4, now: 'Lower the iron wool: tap its gold ring.', why: () => p.gas === 'Ar' ? 'Argon’s outer shell is full. It neither gives nor takes an electron.' : p.gas === 'Cl' ? 'Chlorine takes electrons from the iron, and a lot of heat comes out. Now go down its family.' : 'These atoms take an electron. The wider the atom, the weaker its grip, so this family gets tamer lower down.' };
      const vig = M.WATER[p.metal].front, a = vig === 0 ? 'lie' : vig < 0.1 ? 'fizz' : vig < 30 ? 'race' : 'burst'; return { ask: () => p.metal === 'Li' ? 'Lithium is a soft metal kept under oil. You drop a small piece into water. It will…' : 'Lithium only fizzes. ' + cap(METNAME(p.metal)) + (M.BY[p.metal].group === 1 ? ' is in the same family, ' + many(M.BY[p.metal].period - 2, 'row') + ' lower: ' + M.BY[p.metal].Z + ' protons, a bigger, heavier atom.' : ' stands in the next column.') + ' In water it will…', options: [{ v: 'lie', label: 'Lie there, with hardly a bubble' }, { v: 'fizz', label: 'Fizz quietly' }, { v: 'race', label: 'Melt and race about' }, { v: 'burst', label: 'Burst at once' }], answer: a, about: () => p.side + p.metal, done: () => S.w.done || S.w.t > 12, now: 'Let go of the piece: tap its gold ring.', why: () => ({ lie: 'Magnesium holds its two outer electrons harder, and a thin skin forms at once and stops the rest.', fizz: 'Its outer electron leaves slowly, and the fizz is hydrogen. Now go one row down.', race: 'It lets go of its outer electron more easily than lithium, so everything goes faster: it melts from its own heat.', burst: 'Its outer electron leaves so easily that the whole piece reacts at once. It is the speed that bursts the piece, not more heat.' })[a] }; }
  };
  const PREDICT = {}; Object.keys(ASK).forEach(k => { const f = q => S => { const v = ASK[k](S)[q]; return typeof v === 'function' ? v(S) : v; }; PREDICT[k] = { ask: f('ask'), options: f('options'), answer: f('answer'), done: f('done'), why: f('why'), now: f('now'), about: S => String(f('about')(S) || '') }; });


  /* ============================================================
     REGISTRATION
     ============================================================ */
  const pc = v => v.toFixed(0), CUBEOPT = M.CUBES.map(k => ({ value: k, label: cap(M.BY[k].name) }));
  L.register({
    id: 'g7a-periodic-table',
    grade: 7, unit: '7A', topics: ['A3'],
    subject: 'chemistry',
    chapter: 'Atoms and the Structure of Matter',
    name: 'The Periodic Table Explorer — The Map That Matter Drew',
    exams: ['NGSS MS-PS1-1', 'NGSS MS-PS1-2', 'CAST'],
    weight: 'Core model',
    is3D: true, autoplay: true, bloom: false,
    stageHint: S => 'Drag to turn the bench · scroll to zoom · ' + ({ cell: S.p.put < 2 ? 'tap a box’s gold ring to cast it' : 'change the metals or the rule', groups: S.p.folded ? 'drag a ring to change a row, tap a small ring to dip a column' : 'drag the gold ring, then let go to fold', metals: 'gold rings: hammer, lump, flame, trays', gap: 'drag the dial’s ring, then put your cube on the balance', why: 'drag the hook’s ring to pull', reactivity: S.p.side === 'gas' ? 'tap the ring to lower the iron' : S.p.drop ? 'tap the camera’s ring to slow the film' : 'tap the ring to let go' })[S.p.setup],
    predict: PREDICT,
    plain: S => PLAIN[S.p.setup],
    lede: 'Nobody designed the periodic table’s odd shape: matter did. <b>Cast and weigh</b> the elements in its boxes, <b>fold a ribbon</b> of real samples until families line up, hammer nameless lumps, <b>weigh an element before it was found</b>, pull off a single electron, and see why nobody drops caesium in water at school.',
    params: Object.assign({}, BASE),
    presets: [
      { name: 'Gold against lead, same size', params: preset({ setup: 'cell', put: 2 }) },
      { name: 'Gold against lead, same number of atoms', params: preset({ setup: 'cell', rule: 'atoms', put: 2 }) },
      { name: 'Aluminium against copper', params: preset({ setup: 'cell', left: 'Al', right: 'Cu', put: 2 }) },
      { name: 'Rows of 7', params: preset({ setup: 'groups', folded: 1, len: 7, len4: 7 }) },
      { name: 'Rows of 2, 8, 8, 18', params: preset({ setup: 'groups', folded: 1, len: 8, len4: 18 }) },
      { name: 'The short rows pulled open', params: preset({ setup: 'groups', folded: 1, len: 8, len4: 18, gap: 10, he: 1 }) },
      { name: 'Lump 1 on the anvil', params: preset({ setup: 'metals', lump: 1 }) },
      { name: 'Lump 6, in the lamp circuit at 200 °C', params: preset({ setup: 'metals', lump: 6, wired: 1, Tc: 200 }) },
      { name: 'Lump 10: a hard case', params: preset({ setup: 'metals', lump: 10 }) },
      { name: 'Number 32: a cube of 5.3 g', params: preset({ setup: 'gap', guess: 5.3, sent: 1 }) },
      { name: 'Copper taken out', params: preset({ setup: 'gap', hole: 'Cu' }) },
      { name: 'Potassium taken out: the edge of the table', params: preset({ setup: 'gap', hole: 'K' }) },
      { name: 'Neon, on the hook', params: preset({ setup: 'why', Z: 10 }) },
      { name: 'Sodium, on the hook', params: preset({ setup: 'why', Z: 11 }) },
      { name: 'Potassium, as a cloud', params: preset({ setup: 'why', Z: 19, view: 'cloud' }) },
      { name: 'Sodium in water', params: preset({ setup: 'reactivity', metal: 'Na', drop: 1 }) },
      { name: 'Potassium in water', params: preset({ setup: 'reactivity', metal: 'K', drop: 1 }) },
      { name: 'Caesium, 1,000 times slower', params: preset({ setup: 'reactivity', metal: 'Cs', drop: 1, cam: 3 }) },
      { name: 'Caesium’s first instant, close up', params: preset({ setup: 'reactivity', metal: 'Cs', drop: 1, cam: 4, near: 'close' }) },
      { name: 'Iron wool into chlorine', params: preset({ setup: 'reactivity', side: 'gas', gas: 'Cl', drop: 1 }) },
      { name: 'Iron wool into iodine', params: preset({ setup: 'reactivity', side: 'gas', gas: 'I', drop: 1 }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Room', restructure: true, options: SETUPS }] },
      { group: 'The balance', when: is('cell'), items: [
        { key: 'left', type: 'select', label: 'Left pan', restructure: true, options: CUBEOPT }, { key: 'right', type: 'select', label: 'Right pan', restructure: true, options: CUBEOPT },
        { key: 'rule', type: 'select', label: 'The machine casts', restructure: true, options: [{ value: 'size', label: 'The same size' }, { value: 'atoms', label: 'The same number of atoms' }] },
        { key: 'put', label: 'Lumps cast', min: 0, max: 2, step: 1, fmt: pc }, { key: 'nano', type: 'toggle', label: 'Open a box one nanometre wide', display: true }] },
      { group: 'The ribbon', when: is('groups'), items: [
        { key: 'folded', type: 'select', label: 'The ribbon', restructure: false, options: [{ value: 0, label: 'One line' }, { value: 1, label: 'Folded' }] },
        { key: 'len', label: 'Rows 2 and 3 hold', min: 2, max: 20, step: 1, fmt: pc, unit: 'samples', onChange: S => { if (S.p.len !== 8) { S.p.gap = 0; S.p.he = 0; } } }, { key: 'len4', label: 'Row 4 and on hold', min: 2, max: 20, step: 1, fmt: pc, unit: 'samples', when: S => S.p.folded },
        { key: 'gap', label: 'Pull the short rows open by', min: 0, max: 10, step: 1, fmt: pc, unit: 'places', when: S => S.p.folded && S.p.len === 8, onChange: S => { S.p.he = S.p.gap >= 10 ? 1 : 0; } },
        { key: 'dipc', label: 'Dip a column', min: -1, max: 19, step: 1, fmt: v => v < 0 ? 'none' : String(v + 1), when: S => S.p.folded },
        { key: 'tall', type: 'select', label: 'A column is as tall as', display: true, options: [{ value: 'wide', label: 'The atom is wide' }, { value: 'melts', label: 'The melting point is high' }, { value: 'holds', label: 'It holds its electron' }] }] },
      { group: 'The lump', when: is('metals'), items: [
        { key: 'lump', label: 'Lump number', min: 1, max: 10, step: 1, fmt: pc, restructure: true }, { key: 'blow', type: 'select', label: 'Hammer', restructure: false, options: [{ value: 0, label: 'Not yet' }, { value: 1, label: 'One blow' }] },
        { key: 'wired', type: 'select', label: 'Lamp circuit', restructure: false, options: [{ value: 0, label: 'Empty' }, { value: 1, label: 'Lump between the jaws' }] }, { key: 'Tc', label: 'Heat the lump to', min: 20, max: 300, step: 2, unit: '°C', fmt: pc },
        { key: 'tray', type: 'select', label: 'Put it in the tray', restructure: false, options: [{ value: 'none', label: 'None yet' }, { value: 'metal', label: 'Metal' }, { value: 'metalloid', label: 'In between' }, { value: 'non-metal', label: 'Not a metal' }] }] },
      { group: 'The hole', when: is('gap'), items: [
        { key: 'hole', type: 'select', label: 'Taken out of the table', restructure: true, options: [{ value: 'Ge', label: 'Number 32' }, { value: 'Ga', label: 'Number 31' }, { value: 'Cu', label: 'Copper, 29' }, { value: 'Se', label: 'Selenium, 34' }, { value: 'K', label: 'Potassium, 19' }] },
        { key: 'use', type: 'select', label: 'Look at', restructure: false, options: [{ value: 'all', label: 'All neighbours' }, { value: 'column', label: 'Its column' }, { value: 'row', label: 'Its row' }] }, { key: 'guess', label: 'Your cube weighs', min: 0.5, max: 12, step: 0.1, unit: 'g', fmt: v => v.toFixed(1) },
        { key: 'sent', type: 'select', label: 'Your cube', restructure: false, options: [{ value: 0, label: 'Beside the dial' }, { value: 1, label: 'On the balance' }] }, { key: 'broken', type: 'select', label: 'The seal', restructure: false, options: [{ value: 0, label: 'Whole' }, { value: 1, label: 'Broken' }] }] },
      { group: 'The atom', when: is('why'), items: [
        { key: 'Z', label: 'Protons, and as many electrons', min: 1, max: 20, step: 1, fmt: v => v.toFixed(0) + ' ' + M.EL[Math.round(v)].name }, { key: 'off', type: 'select', label: 'Outermost electron', restructure: false, options: [{ value: 0, label: 'In place' }, { value: 1, label: 'Pulled off' }] },
        { key: 'view', type: 'select', label: 'Show', display: true, options: [{ value: 'shells', label: 'Shells' }, { value: 'cloud', label: 'As a cloud' }] }] },
      { group: 'The test', when: is('reactivity'), items: [
        { key: 'side', type: 'select', label: 'Side of the table', restructure: true, rebuild: true, options: [{ value: 'water', label: 'Left: metals in water' }, { value: 'gas', label: 'Right: iron in a gas' }] },
        { key: 'metal', type: 'select', label: 'Metal', restructure: true, when: S => S.p.side === 'water', options: ['Li', 'Na', 'K', 'Rb', 'Cs', 'Mg', 'Ca'].map(k => ({ value: k, label: cap(M.BY[k].name) })) }, { key: 'size', type: 'select', label: 'Piece', restructure: true, when: S => S.p.side === 'water', options: [{ value: 'rice', label: 'Grain of rice' }, { value: 'pea', label: 'Pea' }] },
        { key: 'cam', label: 'Slow the film', min: 0, max: 4, step: 1, fmt: v => SPEEDSAY[Math.round(v)], when: S => S.p.side === 'water' }, { key: 'near', type: 'select', label: 'Look at', display: true, when: S => S.p.side === 'water', options: [{ value: 'bench', label: 'The bench' }, { value: 'close', label: 'The piece, close up' }] },
        { key: 'gas', type: 'select', label: 'Gas in the jar', restructure: true, when: S => S.p.side === 'gas', options: [{ value: 'Cl', label: 'Chlorine' }, { value: 'Br', label: 'Bromine' }, { value: 'I', label: 'Iodine' }, { value: 'Ar', label: 'Argon' }] },
        { key: 'drop', type: 'select', label: 'Let go', restructure: false, options: [{ value: 0, label: 'Not yet' }, { value: 1, label: 'It is in' }] }] }
    ],
    setup, step, drawStage, onDrag,
    onPointer(S, x, y, down, type) { if (type === 'pointerdown' && window.KITMS) window.KITMS.chipHit(S, x, y); },
    plots: [
      { title: S => ({ cell: 'What each lump weighs', groups: { wide: 'Atom width along the line', melts: 'Melting point along the line', holds: 'Hold on an electron along the line' }[S.p.tall], metals: 'Current through this lump', gap: 'The neighbours and your cube', why: 'Your pulls, element by element', reactivity: S.p.side === 'gas' ? 'Heat given out, by gas' : 'Hydrogen from this piece' })[S.p.setup], draw(S, g) { plot1(S, g); } },
      { title: S => ({ cell: 'Your cubes: weight against the number in the box', groups: 'What your samples did in water', metals: 'Your trays', gap: 'Your forecasts against the truth', why: 'How wide the atoms are', reactivity: S.p.side === 'gas' ? 'Atom width and grip' : 'How long your pieces lasted' })[S.p.setup], draw(S, g) { plot2(S, g); } }
    ],
    readouts, equation, eqNote: S => EQ_NOTE[S.p.setup],
    problems: [
      { source: 'NGSS MS-PS1-1 · CAST pattern: proportion', q: 'Aluminium and gold pack almost the same number of atoms in a cube. An aluminium atom has mass 27 and its cube weighs 2.7 g. A gold atom has mass 197. About what should the gold cube weigh?', params: preset({ setup: 'cell', left: 'Al', right: 'Au', put: 2 }), predict: { label: 'gold cube', unit: 'g', tol: 0.05 }, measure: S => S.W.right_g, working: '197 ÷ 27 is about 7.3, and 7.3 × 2.7 = <b>19.7 g</b>. The balance says 19.3: the two metals do not pack exactly alike.' },
      { source: 'NGSS MS-PS1-1 · CAST pattern: using a pattern', q: 'Krypton is number 36, a quiet gas at the end of a row. The next row is 18 places long too. What is the number of the next quiet gas?', params: preset({ setup: 'groups', folded: 1, len: 8, len4: 18, gap: 10, he: 1 }), predict: { label: 'atomic number', unit: '', tol: 0.001 }, measure: () => M.BY.Xe.Z, working: '36 + 18 = <b>54</b>. That is xenon, used in bright car headlamps.' },
      { source: 'NGSS MS-PS1-2 · CAST pattern: reading an instrument', q: 'Put lump 6 in the lamp circuit and heat it slowly. At about what temperature does the lamp first glow?', params: preset({ setup: 'metals', lump: 6, wired: 1 }), predict: { label: 'temperature', unit: '°C', tol: 0.06 }, measure: () => M.firstGlow('Si'), working: 'Watch the lamp while the needle climbs: it first glows at about <b>161 °C</b>. Below that, heat has not yet shaken enough electrons loose in silicon.' },
      { source: 'NGSS MS-PS1-2 · CAST pattern: averages', q: 'Copper has been taken out. Its neighbours’ cubes weigh 8.9 g (nickel), 7.1 g (zinc) and 10.5 g (silver). What is your forecast for copper?', params: preset({ setup: 'gap', hole: 'Cu' }), predict: { label: 'forecast', unit: 'g', tol: 0.02 }, measure: S => S.fore.value, working: '8.9 + 7.1 + 10.5 = 26.5, and 26.5 ÷ 3 = <b>8.8 g</b>. Copper’s cube weighs 8.96 g: very close.' },
      { source: 'NGSS MS-PS1-1 · CAST pattern: using a model', q: 'An atom has 17 electrons. The first shell takes 2 and the second 8. How many are in its outer shell?', params: preset({ setup: 'why', Z: 17 }), predict: { label: 'outer electrons', unit: '', tol: 0.001 }, measure: S => S.b.outer, working: '17 − 2 − 8 = <b>7</b>. It is chlorine, in the same family as fluorine, bromine and iodine: they all have 7.' },
      { source: 'NGSS MS-PS1-2 · CAST pattern: rates', q: 'A pea of sodium is eaten inward at about half a millimetre a second. The piece is 5.9 mm across. How many seconds does it last?', params: preset({ setup: 'reactivity', metal: 'Na' }), predict: { label: 'time', unit: 's', tol: 0.06 }, measure: S => S.w.lasts_s, working: 'From the edge to the middle is half of 5.9 mm, about 3 mm. 3 ÷ 0.5 = <b>6 seconds</b>.' }
    ],
    walkthrough: [
      { title: 'The number that no atom has', ask: 'Copper’s box says 63.55. Does any copper atom have exactly that mass?', reveal: '<b>No.</b> It is an average. Copper is a mixture of atoms of 63 and atoms of 65, as in the atom scale of the last lab.', params: preset({ setup: 'cell', left: 'Cu', right: 'Ag' }) },
      { title: 'Along one row', ask: 'Walk along the row from sodium to argon. Does the stuff change suddenly, or bit by bit?', reveal: '<b>Bit by bit.</b> A soft metal, two harder ones, a dark crystal, a red powder, a yellow lump, a green gas, a quiet gas. Then it starts again with a soft metal.', params: preset({ setup: 'groups', folded: 1, len: 8, len4: 18 }) },
      { title: 'How many are metals?', ask: 'There are 118 elements. What share of them are metals?', reveal: '<b>About four in five.</b> Yet the world you touch, air, water, wood and skin, is mostly made of the few that are not.', params: preset({ setup: 'metals', lump: 2 }) },
      { title: 'Two boxes in the wrong order', ask: 'By mass, tellurium (127.6) should come after iodine (126.9). Mendeleev put it before iodine. Why?', reveal: 'Iodine behaves like chlorine and bromine, so it belongs <b>under bromine</b>. He trusted behaviour more than mass. Protons later proved him right: tellurium has 52, iodine 53.', params: preset({ setup: 'gap', hole: 'Se' }) },
      { title: 'Where is the pull strongest?', ask: 'Go along a row and pull one electron off each element. Where in the row will the pull be strongest?', reveal: '<b>At the right-hand end</b>, just before a new row begins. Those are the quiet gases: nothing takes their electrons easily.', params: preset({ setup: 'why', Z: 3 }) },
      { title: 'The metal nobody has filmed', ask: 'Francium stands below caesium. Why has nobody ever filmed it in water?', reveal: 'Its atoms <b>fall apart within minutes</b>, and there have never been enough of them to see. What it would do is a forecast without a test.', params: preset({ setup: 'reactivity', metal: 'Cs' }) }
    ],
    quiz: [
      { q: 'The box of an element in the table shows a whole number. What does it count?', options: ['The grams in a lump', 'The protons in one atom', 'The year it was found', 'The neutrons in one atom'], answer: 1, why: 'The elements stand in order of their protons: 1, 2, 3 and so on, with none missing.' },
      { q: 'Lead’s atoms are heavier than gold’s. Why is a gold cube heavier than a lead cube of the same size?', options: ['Gold is worth more', 'More gold atoms fit in the cube', 'Gold has more protons', 'The balance is wrong'], answer: 1, why: '59 gold atoms fit in a cubic nanometre, but only 33 lead atoms.' },
      { q: 'Lithium, sodium and potassium stand in one column because they…', options: ['have the same mass', 'behave alike', 'were found together', 'come one after another'], answer: 1, why: 'A column is a family: a group. Its members have the same number of outer electrons.' },
      { q: 'A lump shines like a mirror and shatters under the hammer. It carries current only when it is hot. It is…', options: ['a metal', 'a non-metal', 'a metalloid', 'not an element'], answer: 2, why: 'It is in between: silicon behaves like this.' },
      { q: 'How could Mendeleev describe an element nobody had found?', options: ['He had a secret sample', 'He guessed and was lucky', 'Its neighbours in the table showed the pattern', 'He read it in the stars'], answer: 2, why: 'Properties change in steps along rows and down columns, so a gap has a shape.' },
      { q: 'Sodium has one proton more than neon, but its outer electron comes off much more easily. Why?', options: ['Sodium is a metal', 'The electron sits in a new shell, farther out', 'Sodium has fewer electrons', 'Neon is a gas'], answer: 1, why: 'Neon’s outer shell is full. Number 11 has to start a new one.' },
      { q: 'Why is caesium wilder in water than lithium?', options: ['It gives out far more heat', 'It is heavier', 'Its outer electron leaves more easily, so it goes much faster', 'It is hotter to begin with'], answer: 2, why: 'For the same number of atoms the heat is about the same. The speed is not.' }
    ],
    notes: '<b>Who made the map.</b><ul><li><b>Dmitri Mendeleev (1869)</b> set out the 63 elements known then by mass and behaviour, and left gaps. In 1871 he described the missing number 32: mass 72, a cube of 5.5 g. <b>Clemens Winkler</b> found it in 1886: 72.32 and 5.47 g.</li><li><b>Henry Moseley (1913)</b> showed that the true order is the number of protons.</li><li>In <b>2015</b> a high-speed camera caught the spikes that shoot from a drop of sodium and potassium metal in water.</li></ul>' +
      '<b>Safety.</b> Never try the metals in water yourself, not even a pea-sized piece. Beryllium and arsenic are poisonous, and so are chlorine and bromine.<br>' +
      '<b>What the lab leaves out.</b> How long each metal lasts in water is an estimate from what teachers’ demonstrations show; only the order is sure. The silicon here is very pure: an ordinary lump may light the lamp cold. Shells are drawn to scale with each other, but an electron has no path, and the nucleus is drawn far too large. The mass on a box is in units of one atom, not grams.' +
      '<div class="pyq"><em>Misconception to catch</em> “A bigger number in the box means a heavier lump”, “more protons always hold electrons tighter”, “lower down is always wilder.” Packing matters; a new shell starts far out; and on the right-hand side of the table the reaction gets weaker lower down.</div>'
  });

  L.models = L.models || {};
  L.models['g7a-periodic-table'] = Object.assign({}, M, { SETUPS, BASE: () => preset({}), defs: { setup, step } });
})(window.InsightLab);
