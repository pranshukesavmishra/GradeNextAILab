/* ============================================================
   7A-3 "The Periodic Table Explorer" — THE MODEL AND THE DATA, alone. No drawing, no page, no clock, no chance at all.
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
(function () {
  'use strict';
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

  if (typeof module !== 'undefined') module.exports = M;
})();
