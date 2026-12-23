/* ============================================================
   GRADE 6 · UNIT E · REGIONAL CLIMATE, ORGANISMS AND HEREDITY
   6E-5  The Heredity Lab
   (E5.1 Sexual reproduction; E5.2 Family resemblance; E5.3 Asexual
    reproduction; E5.4 Clones; E5.5 Comparing the two; E6.1 Genes; E6.2 Traits;
    E6.3 How sex mixes genes; E6.4 How copies stay the same; E6.5 Inheritance
    diagrams; E6.6 Punnett squares)

   One letter in a seed; a deal of the cards; brothers and sisters; a forest that
   is one tree; copies against mixtures; a family tree; and the square that
   forecasts, with what it cannot promise.

   The model (first part) runs without a page: the tests load it in a bare VM.
   The stages (second part) are drawn in GL3 with a3-g6e-kin.js and
   a3-g6e-grow.js.
   ============================================================ */
(function (L) {
  'use strict';
  const { TAU, Camera } = L;
  const kit = () => window.KITMS, A3 = () => window.A3_6E, D3 = () => window.A3_6E;                             // the scenery: a3-g6e-air.js
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;

  const M5 = (() => {
    'use strict';
    /* 6E-5 The Heredity Lab: the models alone (no drawing, no clock; the same seed gives the same result).
       A number marked "est." is an estimate chosen for the lab, not a measurement. */
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    const int = (v, a, b, d) => clamp(Math.round(v == null || v !== v ? d : v), a, b);
    const sum = a => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; };
    function memo(max) { const m = new Map(); return (k, f) => { let v = m.get(k); if (v !== undefined) return v; v = f(); if (m.size >= max) m.delete(m.keys().next().value); m.set(k, v); return v; }; }
    const mix = h => { h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return (h ^ (h >>> 16)) >>> 0; };
    const hash = (...a) => a.reduce((h, v) => mix((h + Math.imul(Math.round(v * 1000) | 0, 2654435761)) >>> 0), 2166136261);
    function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return (((t ^ (t >>> 14)) >>> 0) + 0.5) / 4294967296; }; }
    function poisson(r, lam) { if (lam <= 0) return 0; const L = Math.exp(-lam); let k = 0, p = r(); while (p > L && k < 400) { k++; p *= r(); } return k; }
    const choose = (n, k) => { if (k < 0 || k > n) return 0; let c = 1; for (let i = 1; i <= k; i++) c = c * (n - k + i) / i; return c; };
    const binom = (n, k, p) => choose(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k);
  
    /* ============================================================
       1. GENES. One letter behind a short pea.
       The gene (Le) makes the enzyme for the last step of a growth signal, gibberellin A1. In Mendel's short pea one letter
       differs: G became A, so building block 229 of the enzyme is threonine, not alanine (Lester et al. 1997, Plant Cell 9;
       Martin et al. 1997, PNAS 94: "reduced conversion of GA20 to almost nil").
       LETTERS.tall is a REAL stretch: letters 625–747 of the 1,125 of the gene's message, GenBank AF001219 (tall) against
       AF010167 (short, le). The two records were compared letter by letter: number 685 is the only difference in all 1,125.
       ============================================================ */
    const TALL = 'GCGGCCCTCCAATTAAACTCCTACCCTAGTTGCCCGGATCCGGATCACGCGATGGGTCTCGCCCCGCACACAGACTCAACATTTTTAACCATCCTATCTCAAAACGACATAAGCGGGTTACAG';
    const LETTERS = { real: true, tall: TALL, short: TALL.slice(0, 60) + 'A' + TALL.slice(61), at: 60, first: 625, letter: 685, total: 1125, from: 'G', to: 'A', word: ['GCC', 'ACC'], block: 229, source: 'GenBank AF001219 and AF010167' };
    /* Heights. Mendel (1866): long stems 6–7 ft (1.8–2.1 m), short ones 3/4–1 1/2 ft (0.23–0.46 m), and the tall x short plants
       "without exception" 6–7 1/2 ft (1.8–2.3 m): tall, never half-way.
       Signal, est.: a working bead 100 drops a day, a short bead 5 (the enzyme is nearly, not fully, stopped).
       Height answers the total signal and levels off: 0.3 + 1.7 S³/(S³ + 30³) m, est., fitted to Mendel's heights. */
    const DROPS = { T: 100, t: 5 }, NEED = 30, FULL_DAYS = 70;
    const stem = S => 0.3 + 1.7 * S * S * S / (S * S * S + NEED * NEED * NEED);
    const grown = day => { const f = d => 1 / (1 + Math.exp(-(d - 34) / 7)); return clamp((f(clamp(day, 0, FULL_DAYS)) - f(0)) / (f(FULL_DAYS) - f(0)), 0, 1); };      // S-shaped growth, est.
    function genes(o) {
      o = o || {}; const b = [o.b1 === 't' ? 't' : 'T', o.b2 === 't' ? 't' : 'T'], s = [o.s1 === 'r' ? 'r' : 'R', o.s2 === 'r' ? 'r' : 'R'];
      const signal = b.map(k => DROPS[k]), total = signal[0] + signal[1], full = stem(total), day = clamp(o.day == null ? FULL_DAYS : o.day, 0, FULL_DAYS), wrinkled = s[0] === 'r' && s[1] === 'r';
      return { beads: b, signal, total, need: 2 * NEED, enough: total >= 2 * NEED, full, day, height: full * grown(day), look: full > 1.2 ? 'tall' : 'short',
        answer: b[0] !== b[1] || b[0] === 'T' ? 'Tall' : 'Short', letters: b.map(k => k === 'T' ? LETTERS.tall : LETTERS.short), seedBeads: s, seed: wrinkled ? 'wrinkled' : 'round', wrinkle: wrinkled ? 1 : 0 };
    }
    const growCurve = o => { const a = []; for (let d = 0; d <= FULL_DAYS; d++) a.push(genes(Object.assign({}, o, { day: d })).height); return a; };
    /* set the glowing letter: only G and A are known at this place in peas; for C or T nobody has measured the plant */
    const beadOf = letter => letter === 'G' ? 'T' : letter === 'A' ? 't' : null;
    /* The wrinkled seed is a different sort of change: a piece of DNA jumped into a starch gene (Bhattacharyya et al. 1990, Cell 60);
       its length is usually given as about 800 letters (not checked in the paper itself). */
    const SEEDSHAPE = { kind: 'extra piece jumped in', extraLetters: 800, checked: false, source: 'Bhattacharyya et al. 1990' };
    /* real sizes for the four rings of the dive, metres: plant, cell (est.), strand width 2 nm, step from letter to letter 0.34 nm (textbook) */
    const DIVE = [{ name: 'plant', size: 2 }, { name: 'cell', size: 5e-5 }, { name: 'strand', size: 2e-9 }, { name: 'letters', size: 3.4e-10 }];
  
    /* ============================================================
       2. SEXUAL. The pea has 7 pairs of rods. In a pair, rod 0 came from the plant's mother (grandparent 0) and rod 1 from its father (1).
       A grain takes one rod of each pair, by chance. Its number on the wall: bit i is the rod it took from pair i, 0…2ⁿ−1.
       Piece swapping: about 16 swaps in a cell of 7 pairs, so about 8 in one grain (figure for pea found in a review); every pair at least one, est.
       ============================================================ */
    const SWAPS = 16 / 7;
    const maskOf = (n, alike) => { let m = 0; for (let i = 0; i < n; i++) if (!(alike === true || (alike && alike[i]))) m |= 1 << i; return m; };     // the pairs whose two rods differ
    const bits = m => { let c = 0; while (m) { c += m & 1; m >>= 1; } return c; };
    function kinds(o) {                                       // how many different grains one plant can make, seeds with another plant's as many eggs, and selfed: sets it can make alone (3ⁿ, because grain a + egg b = grain b + egg a)
      const n = int(o && o.n, 1, 7, 7), k = 1 << bits(maskOf(n, o && o.alike)), more = !!(o && o.swap) && k > 1;
      return { n, grains: k, seeds: k * k, selfed: Math.pow(3, bits(maskOf(n, o && o.alike))), more, answer: more ? 'more than ' + k : k };
    }
    const wallPlace = (index, n) => { const N = 1 << (n || 7), cols = Math.min(16, 1 << Math.ceil((n || 7) / 2 + 0.01)); return { index, col: index % cols, row: Math.floor(index / cols), cols, rows: Math.ceil(N / cols) }; };
    /* a grain by its number: whole rods */
    const grainOf = (index, n) => { const rods = []; for (let i = 0; i < n; i++) { const s = index >> i & 1; rods.push({ pair: i, from: s, parts: [[0, 1, s]] }); } return { index, n, rods }; };
    const tidy = p => { const o = []; for (const q of p) { const l = o[o.length - 1]; if (l && l[2] === q[2]) l[1] = q[1]; else if (q[1] > q[0]) o.push(q.slice()); } return o; };
    const cut = (p, x) => { const a = [], b = []; for (const q of p) { if (q[1] <= x) a.push(q); else if (q[0] >= x) b.push(q); else { a.push([q[0], x, q[2]]); b.push([x, q[1], q[2]]); } } return [a, b]; };
    /* one cell divides. flips[i] = 0: the left half takes rod 0 of pair i, 1: it takes rod 1. halves = [left, right], always opposite.
       A real cell copies its rods first and so makes FOUR grains; without swapping they are two and two alike. */
    function deal(o) {
      const n = int(o.n, 1, 7, 7), r = rng(hash(o.seed || 1, 77, n)), flips = []; let ix = 0;
      for (let i = 0; i < n; i++) { const f = o.flips && o.flips[i] != null ? (o.flips[i] ? 1 : 0) : o.flips ? 0 : r() < 0.5 ? 1 : 0; flips.push(f); ix |= f << i; }
      const N = 1 << n, mask = maskOf(n, o.alike), halves = [grainOf(ix, n), grainOf(N - 1 - ix, n)], four = [0, 1, 2, 3].map(() => ({ index: -1, n, rods: [] })), swaps = [];
      for (let i = 0; i < n; i++) {
        const ch = [flips[i], flips[i], 1 - flips[i], 1 - flips[i]].map(s => [[0, 1, s]]);
        if (o.swap) { const k = 1 + poisson(r, SWAPS - 1), xs = []; for (let j = 0; j < k; j++) xs.push(0.03 + 0.94 * r()); xs.sort((a, b) => a - b).forEach(x => { const a = r() < 0.5 ? 0 : 1, b = r() < 0.5 ? 2 : 3, A = cut(ch[a], x), B = cut(ch[b], x); ch[a] = tidy(A[0].concat(B[1])); ch[b] = tidy(B[0].concat(A[1])); swaps.push({ pair: i, x, a, b }); }); }
        ch.forEach((p, g) => four[g].rods.push({ pair: i, from: p.length === 1 ? p[0][2] : -1, parts: p }));
      }
      for (const g of four) { g.index = g.rods.every(q => q.from >= 0) ? g.rods.reduce((s, q) => s | q.from << q.pair, 0) : -1; }
      return { n, flips, index: ix, other: N - 1 - ix, kind: ix & mask, otherKind: (N - 1 - ix) & mask, halves, four, swaps, rods: 2 * n };
    }
    /* many grains, each from its own cell. index[] = place on the wall (−1: pieces swapped, so it has no place there); hits per place */
    const memoGr = memo(60);
    function grains(o) {
      const n = int(o.n, 1, 7, 7), count = int(o.count, 0, 1000, 100), swap = !!o.swap, mask = maskOf(n, o.alike), seed = o.seed || 1;
      return memoGr([n, count, swap, mask, seed].join(), () => {
        const r = rng(hash(seed, 5, n, swap ? 1 : 0)), index = [], hits = new Array(1 << n).fill(0), seen = new Set(), fresh = [], K = 1 << bits(mask);
        for (let g = 0; g < count; g++) {
          let ix = 0, whole = true;
          for (let i = 0; i < n; i++) {
            const s = r() < 0.5 ? 1 : 0; ix |= s << i;
            if (swap && mask >> i & 1) { const k = 1 + poisson(r, SWAPS - 1); for (let j = 0; j < k; j++) if (r() < 0.5) whole = false; }
          }
          ix &= mask; const id = whole ? ix : -1 - g, isNew = !seen.has(id); seen.add(id); fresh.push(isNew);                 // swaps fall anywhere along a rod, so no two swapped grains agree
          index.push(whole ? ix : -1); if (whole) hits[ix]++;
        }
        return { n, count, index, hits, fresh, different: seen.size, kinds: K, expected: swap && K > 1 ? null : K * (1 - Math.pow(1 - 1 / K, count)), more: swap && K > 1 };
      });
    }
    /* a grain joins an egg: the full set. The egg comes from another plant, so its rods carry grandparents 2 and 3. */
    function join(egg, grain) {
      const pairs = egg.rods.map((e, i) => ({ pair: i, mother: { from: e.from < 0 ? -1 : e.from + 2, parts: e.parts.map(p => [p[0], p[1], p[2] + 2]) }, father: { from: grain.rods[i].from, parts: grain.rods[i].parts } }));
      return { n: egg.n, rods: 2 * pairs.length, pairs, number: egg.index < 0 || grain.index < 0 ? -1 : egg.index * (1 << egg.n) + grain.index };
    }
  
    /* ============================================================
       3. RESEMBLE. Labradors, two genes. B black / b hidden chocolate (TYRP1); E colour shows / e hidden yellow (MC1R, R306ter).
       Two e: yellow, whatever the other gene says. Otherwise two b: chocolate, else black. (UC Davis Veterinary Genetics Laboratory; 2019
       study of Australian Labradors, Canine Genetics and Epidemiology.) First letter from the dog's mother side, second from its father side.
       A yellow dog with two b has a brown nose. The yellow father is given B B (est. choice), so that the three fathers give three different answers.
       ============================================================ */
    const DOGS = { hidden: { B: 'Bb', E: 'Ee', name: 'black, with hidden genes' }, none: { B: 'BB', E: 'EE', name: 'black, no hidden genes' }, yellow: { B: 'BB', E: 'ee', name: 'yellow' } };
    const coat = (B, E) => E === 'ee' ? 'yellow' : B === 'bb' ? 'chocolate' : 'black';
    const two = (x, y) => x < y ? x + y : y + x;               // capital first
    const dogOf = d => typeof d === 'string' ? DOGS[d] || DOGS.hidden : d || DOGS.hidden;
    function canBe(mother, father) {                            // from the parents' genes, never from one litter
      const m = dogOf(mother), f = dogOf(father), c = { black: 0, chocolate: 0, yellow: 0 };
      for (const a of m.B) for (const b of f.B) for (const d of m.E) for (const e of f.E) c[coat(two(a, b), two(d, e))] += 1 / 16;
      const colours = Object.keys(c).filter(k => c[k] > 0), key = colours.join('+');
      return { share: c, colours, answer: key === 'black' ? 'Only black' : key === 'yellow' ? 'Only yellow' : key === 'black+chocolate+yellow' ? 'Black, chocolate and yellow' : colours.length === 1 ? 'Only ' + colours[0] : colours[0][0].toUpperCase() + colours[0].slice(1) + ' and ' + colours[1] };
    }
    /* ribbon: for each place, which of the mother's two versions (0/1) and which of the father's two the pup got. The two coat genes sit at
       two of these places, so ribbon and colour always agree. Places are taken as lying on different rods (est.). */
    const PLACE_B = 2, PLACE_E = 5, memoLit = memo(200);
    function litter(o) {
      const n = int(o.n, 1, 12, 8), places = int(o.places, 8, 32, 8), m = dogOf(o.mother), f = dogOf(o.father), seed = o.seed || 1, no = o.litter || 1;
      return memoLit([m.B, m.E, f.B, f.E, n, places, seed, no].join(), () => {
        const pups = [];
        for (let i = 0; i < n; i++) {
          const r = rng(hash(seed, no, i, 31)), mo = [], fa = [];
          for (let p = 0; p < places; p++) { mo.push(r() < 0.5 ? 1 : 0); fa.push(r() < 0.5 ? 1 : 0); }
          const B = m.B[mo[PLACE_B]] + f.B[fa[PLACE_B]], E = m.E[mo[PLACE_E]] + f.E[fa[PLACE_E]], b = two(B[0], B[1]), e = two(E[0], E[1]);
          pups.push({ no: i, B, E, colour: coat(b, e), nose: b === 'bb' ? 'brown' : 'black', ribbon: { mother: mo, father: fa }, fromMother: places, fromFather: places });
        }
        const count = { black: 0, chocolate: 0, yellow: 0 }; pups.forEach(p => count[p.colour]++);
        return { pups, count, places, can: canBe(m, f) };
      });
    }
    /* two pups side by side. mother/father: places where they got the same half from that parent; both: the same from both (a full match);
       share: the part of all halves that agree (one half on average, a quarter of places match fully) */
    function match(p, q) {
      const n = p.ribbon.mother.length, at = []; let m = 0, f = 0, b = 0;
      for (let i = 0; i < n; i++) { const x = p.ribbon.mother[i] === q.ribbon.mother[i], y = p.ribbon.father[i] === q.ribbon.father[i]; m += x; f += y; b += x && y; at.push({ mother: x, father: y }); }
      return { places: n, mother: m, father: f, both: b, share: (m + f) / (2 * n), at };
    }
    const onlyBlackChance = (mother, father, n) => Math.pow(canBe(mother, father).share.black, n);
  
    /* ============================================================
       4. ASEXUAL. Pando, a quaking aspen in Utah.
       One plant: 209 trunks tested at 7 places in the genes were one and the same (DeWoody et al. 2008, W. N. Am. Naturalist 68), 43.6 ha there,
       42.6 ha in Pineau et al. (2024). 47,000 trunks is an old ESTIMATE, Kemperman & Barnes 1976, not a count. The age is uncertain: none is given.
       Slips: the rate used for Pando is 1.33e-10 per letter and year (Hofmeister et al. 2020, poplar). With the published span of ages that makes at most
       about 1 letter in 50,000 to 100,000 different between the two most distant trunks; LINE is half of a middle value (est.).
       A strip has 48 bars; one bar stands for 1,000 letters, and changes its look if any of them slipped.
       ============================================================ */
    const PANDO = { trunks: 47000, hectares: 43, estimate: true, spacing: Math.sqrt(430000 / 47000) };       // 3.0 m apart on average
    const BARS = 48, LINE = 2e-6, SLIPS = { none: 0, real: 1, many: 40 };
    const edge = a => 1 + 0.22 * Math.sin(2 * a + 0.6) + 0.12 * Math.sin(3 * a + 2.1) + 0.06 * Math.sin(5 * a);                 // an irregular outline, est.
    /* time 0 (a seed) … 1 (today); the edge moves out at a steady pace (est.), so the trunks grow as time squared. Single trunks die and are replaced; that is not shown. */
    const trunksAt = t => { t = clamp(t, 0, 1); return { t, seed: t === 0, trunks: t === 0 ? 0 : Math.max(1, Math.round(PANDO.trunks * t * t)), hectares: PANDO.hectares * t * t, radius: Math.sqrt(PANDO.hectares * 1e4 / Math.PI) * t }; };
    /* every trunk of the whole forest as x, z, height, birth (4 numbers each), oldest first; built once (tens of ms, call at load) */
    const memoWood = memo(4);
    function wood(seed) {
      return memoWood('' + (seed || 1), () => {
        const r = rng(hash(seed || 1, 41)), N = PANDO.trunks, s = PANDO.spacing, R = Math.sqrt(N * s * s / Math.PI) * 1.5, m = Math.ceil(R / s), px = [], pz = [], key = [];
        for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) { const x = (i + 0.85 * (r() - 0.5)) * s, z = (j + 0.85 * (r() - 0.5)) * s; px.push(x); pz.push(z); key.push(Math.hypot(x, z) / edge(Math.atan2(z, x))); }
        const id = new Uint32Array(key.length); for (let i = 0; i < id.length; i++) id[i] = i;
        const sorted = Array.from(id).sort((a, b) => key[a] - key[b]), out = new Float64Array(N * 4);
        for (let k = 0; k < N; k++) { const i = sorted[k]; out[k * 4] = px[i]; out[k * 4 + 1] = pz[i]; out[k * 4 + 2] = 9 + 9 * r(); out[k * 4 + 3] = Math.sqrt(k / N); }      // 9–18 m tall, est.
        return out;
      });
    }
    /* the near trunks and the web below them. one plant: each trunk rises from a root of the nearest older trunk (roots[i] = {a: parent, b: trunk, bend});
       seeds: no links, every trunk its own plant. */
    const memoFor = memo(12);
    function forest(o) {
      o = o || {}; const kind = o.kind === 'seeds' ? 'seeds' : 'one', near = int(o.near, 1, 600, 300), seed = o.seed || 1;
      return memoFor([kind, near, seed].join(), () => {
        const W = wood(kind === 'one' ? seed : seed + 500), r = rng(hash(seed, 43)), trunks = [], roots = [];
        for (let i = 0; i < near; i++) {
          const x = W[i * 4], z = W[i * 4 + 1]; let par = -1, bd = 1e9;
          if (kind === 'one') for (let j = 0; j < i; j++) { const d = (trunks[j].x - x) ** 2 + (trunks[j].z - z) ** 2; if (d < bd) { bd = d; par = j; } }
          trunks.push({ id: i, x, z, h: W[i * 4 + 2], d: 0.012 * W[i * 4 + 2], birth: W[i * 4 + 3], parent: par, plant: kind === 'one' ? 0 : i });
          if (par >= 0) roots.push({ a: par, b: i, bend: r() - 0.5, depth: 0.15 + 0.25 * r() });                                   // metres down, est.
        }
        return { kind, trunks, roots, plants: kind === 'one' ? 1 : near, seedsNeeded: kind === 'one' ? 1 : near, answer: kind === 'one' ? 'One' : 'As many as trunks' };
      });
    }
    const base = seed => { const r = rng(hash(seed, 47)), a = []; for (let i = 0; i < BARS; i++) a.push(Math.floor(r() * 4)); return a; };
    /* the strip of trunk k (any of the 47,000). one plant: the seed's strip plus the slips made on the way along the roots; those on a shared stretch of
       root are shared. seeds: another strip for each tree; a bar has 4 looks, so 1 in 4 agree by accident (est.). */
    function strip(o) {
      const seed = o.seed || 1, k = int(o.trunk, 0, PANDO.trunks - 1, 0), times = SLIPS[o.slips] == null ? 0 : SLIPS[o.slips];
      if (o.kind === 'seeds') return base(seed * 1009 + 7 + k);
      const s = base(seed); if (!times) return s;
      const F = forest({ kind: 'one', near: 300, seed }).trunks, lam = LINE * 1000 * BARS * times;
      const add = (id, t) => { const r = rng(hash(seed, id, 53, times)); for (let n = poisson(r, lam * t); n > 0; n--) { const i = Math.floor(r() * BARS); s[i] = (s[i] + 1 + Math.floor(r() * 3)) % 4; } };
      if (k >= F.length) { add(k, 1); return s; }
      add(k + 1e5, 1 - F[k].birth);                              // its own time since it left the parent root
      for (let i = k; F[i].parent >= 0; i = F[i].parent) add(i + 2e5, F[i].birth - F[F[i].parent].birth);
      return s;
    }
    function compareTrunks(o) {
      const a = strip(Object.assign({}, o, { trunk: o.a })), b = strip(Object.assign({}, o, { trunk: o.b })), diff = []; a.forEach((v, i) => { if (v !== b[i]) diff.push(i); });
      return { a, b, places: BARS, same: BARS - diff.length, diff, onePlant: o.kind !== 'seeds', match: diff.length === 0 };
    }
    /* a root-tip cell copies its strand, then splits: each half keeps one old side and gets a new one built against it (A–T, C–G) */
    const PAIR = { A: 'T', T: 'A', C: 'G', G: 'C' };
    function copyStrand(letters, slipAt) {
      const other = [...letters].map(c => PAIR[c]).join(''), remade = [...other].map(c => PAIR[c]); let b = remade.join('');
      if (slipAt != null && slipAt >= 0 && slipAt < letters.length) { remade[slipAt] = { A: 'G', G: 'A', C: 'T', T: 'C' }[remade[slipAt]]; b = remade.join(''); }
      return { first: letters, second: b, other, differences: [...b].filter((c, i) => c !== letters[i]).length };
    }
  
    /* ============================================================
       5. COMPARE. 20 x 12 plants, a 2 m path down the middle: 120 copies of the best plant (lock 0) on the left, 120 mixed plants with
       1…20 kinds of lock on the right, each kind as common as the others. The disease has ONE key: it opens lock 0 and no other.
       Spread, est.: each day a sick plant passes it on with a chance that falls off with distance, 0.45·strength·e^(−d/0.6 m); a plant is catching for
       8 days and is then dead. Yield, est.: the copied best plant 1.0 kg, other kinds 0.6–0.95 kg. Real mixtures: rice blast 94 % less severe on the
       weak variety (Zhu et al. 2000); potato blight 37 % less in Oregon (Garrett & Mundt 2000) but only 4 % less in Ecuador. So a mixture helps, it does not always save.
       Ireland: blight came in 1845; most potatoes were one variety, the Lumper, grown from cuttings; about a million people died (sources give 0.7 to over 1 million).
       ============================================================ */
    const NXF = 20, NYF = 12, HALF = 120, CATCH = 8, IRELAND = { year: 1845, variety: 'Lumper', deaths: 1e6, range: [7e5, 1e6] };
    const spread = (d, q) => 0.45 * q * Math.exp(-d / 0.6);
    const kindYield = k => k === 0 ? 1 : 0.6 + 0.35 * ((k * 7) % 19) / 18;
    function readField(o) {
      const w = o.where || 'both', kn = int(o.kinds, 1, 20, 10), q = clamp(o.strength == null ? 1 : o.strength, 0, 1), sp = clamp(o.spacing == null ? 0.5 : o.spacing, 0.3, 2);
      return { where: w, kinds: kn, strength: q, spacing: sp, years: int(o.years, 0, 10, 0), seed: o.seed || 1 };
    }
    const memoKer = memo(30);
    /* chance of passing it on in the whole catching time, for every step across and along; −1 beyond 3 m */
    const kernel = (sp, q) => memoKer(sp.toFixed(3) + '|' + q.toFixed(3), () => { const o = []; for (let dx = 0; dx < NXF; dx++) for (let path = 0; path < 2; path++) for (let dy = 0; dy < NYF; dy++) { const d = Math.hypot(dx * sp + path * 2, dy * sp); o.push(d > 3 ? 0 : 1 - Math.exp(-spread(d, q))); } return o; });
    function run(p, seed) {                                     // sick[i]: day it fell ill, −1 never
      const r = rng(hash(seed, 61, p.kinds)), lock = new Array(240), sick = new Array(240).fill(-1), order = [];
      for (let i = 0; i < HALF; i++) order.push(i % p.kinds);
      for (let i = HALF - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
      for (let i = 0; i < 240; i++) { const x = i % NXF, y = Math.floor(i / NXF); lock[i] = x < 10 ? 0 : order[y * 10 + x - 10]; }
      const leaves = p.where === 'none' || p.strength <= 0 ? [] : (p.where === 'both' ? ['copies', 'mixed'] : [p.where]).map(w => ({ half: w, x: (w === 'mixed' ? 12 : 2) + Math.floor(r() * 6), y: 2 + Math.floor(r() * 8) }));
      if (leaves.length) {
        const K = kernel(p.spacing, p.strength), days = [], put = (i, d) => { if (sick[i] < 0 || d < sick[i]) { sick[i] = d; (days[d] = days[d] || []).push(i); } };
        const pass = (sx, sy, d0, skip) => {                     // each target: the first of the 8 days on which it catches
          const rx = Math.ceil(3 / p.spacing), ry = rx;
          for (let y = Math.max(0, sy - ry); y <= Math.min(NYF - 1, sy + ry); y++) for (let x = Math.max(0, sx - rx); x <= Math.min(NXF - 1, sx + rx); x++) {
            const i = y * NXF + x; if (i === skip || lock[i] !== 0 || (sick[i] >= 0 && sick[i] <= d0 + 1)) continue;
            const c = K[(Math.abs(x - sx) * 2 + ((x < 10) !== (sx < 10) ? 1 : 0)) * NYF + Math.abs(y - sy)]; if (c <= 0) continue;
            const w = Math.log(r()) / Math.log(1 - c); if (w < CATCH) put(i, d0 + 1 + Math.floor(w));
          }
        };
        for (const l of leaves) pass(l.x, l.y, 0, -1);
        for (let d = 1; d < days.length; d++) for (const i of days[d] || []) if (sick[i] === d) pass(i % NXF, Math.floor(i / NXF), d, i);
      }
      let last = 0, c = 0, m = 0; for (let i = 0; i < 240; i++) { if (sick[i] >= 0) { last = Math.max(last, sick[i]); if (i % NXF < 10) c++; else m++; } }
      return { lock, sick, leaves, last: last ? last + CATCH : 0, lost: { copies: c, mixed: m }, alive: { copies: HALF - c, mixed: HALF - m } };
    }
    const memoField = memo(60);
    /* one season for the picture. day d: plant i is healthy if sick[i] < 0 or d < sick[i]; catching until sick[i] + 8; then dead */
    function field(o) {
      const p = readField(o); return memoField(JSON.stringify(p), () => {
        const R = run(p, p.seed), plants = R.lock.map((lock, i) => { const x = i % NXF, y = Math.floor(i / NXF); return { i, half: x < 10 ? 'copies' : 'mixed', x: x * p.spacing + (x < 10 ? 0 : 2), y: y * p.spacing, lock, opens: lock === 0, sick: R.sick[i], dead: R.sick[i] < 0 ? -1 : R.sick[i] + CATCH, yield: kindYield(lock) }; });
        const one = h => { let a = 0, b = 0; plants.forEach(q => { if (q.half === h) { a += q.yield; if (q.sick < 0) b += q.yield; } }); return { healthyYear: a, thisYear: b, all: a * p.years + b }; };
        return { plants, leaves: R.leaves.map(l => ({ half: l.half, x: l.x * p.spacing + (l.x < 10 ? 0 : 2), y: l.y * p.spacing })), days: R.last, alive: R.alive, harvest: { copies: one('copies'), mixed: one('mixed') }, width: 19 * p.spacing + 2, depth: 11 * p.spacing, p };
      });
    }
    function onDay(f, d) { const c = { copies: { healthy: 0, sick: 0, dead: 0 }, mixed: { healthy: 0, sick: 0, dead: 0 } }; const state = f.plants.map(q => { const s = q.sick < 0 || d < q.sick ? 'healthy' : d < q.dead ? 'sick' : 'dead'; c[q.half][s]++; return s; }); return { state, count: c }; }
    /* the answer to "which half has more living plants?": what happens most often over many fields, not what one run did */
    const memoAns = memo(200);
    function answerField(o, runs) {
      const p = readField(o), n = runs || 60; return memoAns([p.where, p.kinds, p.strength.toFixed(2), p.spacing.toFixed(2), n].join(), () => {
        const c = { copies: 0, mixed: 0, same: 0, none: 0 }; let a = 0, b = 0;
        for (let s = 1; s <= n; s++) { const A = run(p, 9000 + s).alive, d = A.mixed - A.copies; a += A.copies / n; b += A.mixed / n; if (!A.copies && !A.mixed) c.none += 1 / n; else if (Math.abs(d) <= 6) c.same += 1 / n; else c[d > 0 ? 'mixed' : 'copies'] += 1 / n; }      // within 6 plants (5 %) counts as the same
        const key = Object.keys(c).sort((x, y) => c[y] - c[x])[0];
        return { key, answer: { copies: 'The copies', mixed: 'The mixed ones', same: 'Both the same', none: 'None alive in either' }[key], chance: c, meanAlive: { copies: a, mixed: b } };
      });
    }
  
    /* ============================================================
       6. DIAGRAMS. The chocolate gene alone (every dog here is EE). Ten dogs, three rows:
       0 grandfather and 1 grandmother on the father's side, 2 and 3 on the mother's side, 4 father, 5 mother, 6–9 pups.
       true: the pair the lab used to make the family; the student sees only colours.
       given: dogs whose tags hang there from the start (family 3: nothing in the colours could show that the mother carries no hidden gene).
       ============================================================ */
    const ROW = [0, 0, 0, 0, 1, 1, 2, 2, 2, 2], PARENTS = [null, null, null, null, [0, 1], [2, 3], [4, 5], [4, 5], [4, 5], [4, 5]];
    const WHO = ['father’s father', 'father’s mother', 'mother’s father', 'mother’s mother', 'father', 'mother', 'pup 1', 'pup 2', 'pup 3', 'pup 4'];
    const FAMILIES = {
      1: { name: 'The chocolate surprise', true: ['BB', 'Bb', 'Bb', 'BB', 'Bb', 'Bb', 'BB', 'Bb', 'bb', 'Bb'] },
      2: { name: 'A chocolate grandparent', true: ['BB', 'bb', 'BB', 'Bb', 'Bb', 'Bb', 'Bb', 'bb', 'BB', 'Bb'] },
      3: { name: 'One parent carries, one does not', true: ['BB', 'bb', 'BB', 'BB', 'Bb', 'BB', 'BB', 'Bb', 'Bb', 'BB'], given: [5] },
      4: { name: 'Four pups, one unknown', true: ['Bb', 'BB', 'bb', 'BB', 'Bb', 'Bb', 'Bb', 'BB', 'bb', 'Bb'], hide: [9] }
    };
    const colourOf = t => t === 'bb' || (t && t[0] === 'b' && t[1] === 'b') ? 'chocolate' : 'black';
    const norm = t => t ? [t[0] || null, t[1] || null] : [null, null];
    const fill = t => { const out = [], n = norm(t); for (const a of n[0] ? [n[0]] : ['B', 'b']) for (const b of n[1] ? [n[1]] : ['B', 'b']) { const s = two(a, b); if (out.indexOf(s) < 0) out.push(s); } return out; };
    const pupsOf = (f, m) => { const s = []; for (const a of f) for (const b of m) { const t = two(a, b); if (s.indexOf(t) < 0) s.push(t); } return s; };
    const memoInf = memo(60);
    /* every way of tagging the family that agrees with the colours and with "one from each parent". can[i]: pairs still possible for dog i */
    function infer(family, tags) {
      const F = FAMILIES[family] || FAMILIES[1], T = tags || []; return memoInf(family + JSON.stringify(T), () => {
        const opt = F.true.map((g, i) => fill(T[i]).filter(t => F.given && F.given.indexOf(i) >= 0 ? t === g : (F.hide && F.hide.indexOf(i) >= 0) || colourOf(t) === colourOf(g))), can = opt.map(() => new Set()), cur = []; let ways = 0;
        (function rec(i) { if (i === 10) { ways++; cur.forEach((t, k) => can[k].add(t)); return; } for (const t of opt[i]) { const P = PARENTS[i]; if (P && pupsOf(cur[P[0]], cur[P[1]]).indexOf(t) < 0) continue; cur[i] = t; rec(i + 1); } })(0);
        return { ways, can: can.map(s => [...s].sort()) };
      });
    }
    /* tags: ten entries like ['B','b'], ['B',null], null. For each branch (father, mother → child):
       state 'open' (still blank, still possible), 'true', or 'false' with why: colour (the tags do not make the dog's colour) or gap [{from, bead}] (that parent has no such gene to give) */
    function check(family, tags) {
      const F = FAMILIES[family] || FAMILIES[1], T = (tags || []).slice(); (F.given || []).forEach(i => { T[i] = [...F.true[i]]; });
      const full = i => { const n = norm(T[i]); return n[0] && n[1]; };
      const dogs = F.true.map((g, i) => { const hidden = !!(F.hide && F.hide.indexOf(i) >= 0), c = colourOf(g), ok = hidden || fill(T[i]).some(t => colourOf(t) === c); return { i, who: WHO[i], row: ROW[i], colour: hidden ? null : c, tags: norm(T[i]), full: !!full(i), ok }; });
      const branches = [4, 5, 6, 7, 8, 9].map(i => {
        const [f, m] = PARENTS[i], pf = fill(T[f]), pm = fill(T[m]), mine = fill(T[i]).filter(t => dogs[i].colour == null || colourOf(t) === dogs[i].colour);
        if (!mine.length) return { child: i, father: f, mother: m, state: 'false', why: 'colour', gap: [] };
        const ok = mine.some(t => pf.some(a => pm.some(b => pupsOf(a, b).indexOf(t) >= 0)));
        if (ok) return { child: i, father: f, mother: m, state: full(i) && full(f) && full(m) ? 'true' : 'open', why: '', gap: [] };
        let gap = null; const has = (P, x) => P.some(t => t.indexOf(x) >= 0);
        for (const t of mine) for (const [a, b] of [[t[0], t[1]], [t[1], t[0]]]) { const g = []; if (!has(pf, a)) g.push({ from: f, who: WHO[f], bead: a }); if (!has(pm, b)) g.push({ from: m, who: WHO[m], bead: b }); if (!gap || g.length < gap.length) gap = g; }
        return { child: i, father: f, mother: m, state: 'false', why: 'gap', gap };
      });
      return { dogs, branches, solved: dogs.every(d => d.full && d.ok) && branches.every(b => b.state === 'true'), wrong: branches.filter(b => b.state === 'false').length + dogs.filter(d => !d.ok && !PARENTS[d.i]).length };
    }
    /* "who carried a hidden chocolate gene?" from what the colours force */
    function carriers(family) {
      const I = infer(family), sure = i => I.can[i].length === 1 && I.can[i][0] === 'Bb', never = i => I.can[i].indexOf('Bb') < 0, f = sure(4), m = sure(5);
      const known = (f || never(4)) && (m || never(5));
      return { father: f, mother: m, known, answer: !known ? 'Cannot tell from the colours' : f && m ? 'Both' : f ? 'Father only' : m ? 'Mother only' : 'Neither, it is new' };
    }
    const pairChance = (f, m) => { const c = { BB: 0, Bb: 0, bb: 0 }; for (const a of f) for (const b of m) c[two(a, b)] += 0.25; return { pairs: c, chocolate: c.bb, black: 1 - c.bb }; };
    function morePups(o) {                                      // more pups of the same two parents, up to 20; the first ones do not change when one is added
      const F = FAMILIES[o.family] || FAMILIES[1], n = int(o.n, 0, 20, 1), f = F.true[4], m = F.true[5], pups = [];
      for (let i = 0; i < n; i++) { const r = rng(hash(o.seed || 1, o.family || 1, i, 67)), a = f[r() < 0.5 ? 0 : 1], b = m[r() < 0.5 ? 0 : 1]; pups.push({ no: i, father: a, mother: b, pair: two(a, b), colour: colourOf(two(a, b)) }); }
      return { pups, chocolate: pups.filter(p => p.colour === 'chocolate').length, chance: pairChance(f, m).chocolate };
    }
  
    /* ============================================================
       7. PUNNETT. The square, then real seeds. Mendel's own counts (1866): 787 tall, 277 short; 5,474 round, 1,850 wrinkled.
       The seed shape can be seen on the seed itself, before it is sown; height only on the grown plant.
       ============================================================ */
    const TRAIT = { height: { up: 'T', lo: 't', yes: 'tall', no: 'short', mendel: [787, 277] }, seed: { up: 'R', lo: 'r', yes: 'round', no: 'wrinkled', mendel: [5474, 1850] } };
    /* mother, father: two tiles each, 1 = the version that shows (T or R), 0 = the hidden one; or letters */
    const tiles = t => [0, 1].map(i => { const v = t == null ? (i ? 0 : 1) : t[i]; return v === 0 || v === '0' || v === 't' || v === 'r' ? 0 : 1; });
    function square(o) {
      o = o || {}; const K = TRAIT[o.trait] || TRAIT.height, m = tiles(o.mother), f = tiles(o.father), L = v => v ? K.up : K.lo, cells = [];
      for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) cells.push({ row: r, col: c, father: f[r], mother: m[c], pair: L(Math.max(f[r], m[c])) + L(Math.min(f[r], m[c])), shows: f[r] || m[c] ? K.yes : K.no });      // mother along the back, father down the left
      const yes = cells.filter(q => q.shows === K.yes).length, pairs = {}; cells.forEach(q => { pairs[q.pair] = (pairs[q.pair] || 0) + 1; });
      return { cells, yes, share: yes / 4, pairs, names: [K.yes, K.no], mother: m.map(L), father: f.map(L) };
    }
    const memoPot = memo(60), memoBed = memo(60);
    /* pots: exact[k] = pots with k tall; want = how many tall we ask about (3) */
    function pots(o) {
      const S = square(o), per = int(o.perPot, 1, 12, 4), n = int(o.pots, 1, 100, 100), want = int(o.want, 0, 12, 3), seed = o.seed || 1;
      return memoPot([S.mother, S.father, per, n, want, seed].join(), () => {
        const list = [], exact = new Array(per + 1).fill(0);
        for (let i = 0; i < n; i++) { const r = rng(hash(seed, i, 71)), seeds = []; let t = 0; for (let k = 0; k < per; k++) { const c = Math.floor(r() * 4), y = S.cells[c].shows === S.names[0]; t += y; seeds.push({ cell: c, shows: S.cells[c].shows, yes: y }); } exact[t]++; list.push({ seeds, yes: t, no: per - t }); }
        const p = want > per ? 0 : binom(per, want, S.share), sd = Math.sqrt(n * p * (1 - p));
        return { pots: list, per, exact, want, hits: want > per ? 0 : exact[want], chance: p, expected: n * p, usual: [Math.max(0, Math.round(n * p - 2 * sd)), Math.min(n, Math.round(n * p + 2 * sd))], table: exact.map((v, k) => n * binom(per, k, S.share)), share: S.share, total: sum(list.map(q => q.yes)) / (n * per) };
      });
    }
    /* the answer, judged by the chance and never by the run */
    function answerPots(o) { const e = pots(Object.assign({}, o, { pots: 100, seed: 1 })).expected; return { expected: e, answer: e > 99.5 ? 'All 100' : e < 0.5 ? 'None' : Math.abs(e - 75) < 10 ? 'About 75' : Math.abs(e - 40) < 10 ? 'About 40' : 'About ' + Math.round(e) }; }
    /* one big bed; seeds keep their place when more are sown. u, v: where in its quarter (0..1) */
    function bed(o) {
      const S = square(o), n = int(o.n, 4, 1000, 1000), seed = o.seed || 1;
      return memoBed([S.mother, S.father, n, seed].join(), () => {
        const r = rng(hash(seed, 73)), seeds = [], quarter = [0, 0, 0, 0]; let yes = 0;
        for (let i = 0; i < n; i++) { const c = Math.floor(r() * 4), y = S.cells[c].shows === S.names[0], u = r(), v = r(); quarter[c]++; yes += y; seeds.push({ cell: c, yes: y, u, v }); }
        return { seeds, quarter, yes, no: n - yes, share: yes / n, expected: S.share * n, usual: 2 * Math.sqrt(S.share * (1 - S.share) / n) };      // the share is usually within ± this
      });
    }
  
    return {
      LETTERS, SEEDSHAPE, DIVE, DROPS, NEED, FULL_DAYS, genes, growCurve, beadOf,
      kinds, wallPlace, grainOf, deal, grains, join,
      DOGS, canBe, litter, match, onlyBlackChance,
      PANDO, BARS, SLIPS, trunksAt, wood, forest, strip, compareTrunks, copyStrand,
      IRELAND, field, onDay, answerField, spread,
      FAMILIES, PARENTS, WHO, infer, check, carriers, pairChance, morePups,
      TRAIT, square, pots, answerPots, bed, rng, binom
    };
  })();

  /* ============================================================
     THE EXPERIMENT — set-ups, settings, the run
     ============================================================ */
  const M = M5, PI = Math.PI;
  const SETUPS = [
    { value: 'genes', label: 'One letter in a seed', teaches: ['E6.1'] },
    { value: 'sexual', label: 'Deal the seven pairs', teaches: ['E5.1', 'E6.3'] },
    { value: 'resemble', label: 'Two black dogs, eight pups', teaches: ['E5.2', 'E6.2'] },
    { value: 'asexual', label: 'A forest that is one tree', teaches: ['E5.3', 'E5.4', 'E6.4'] },
    { value: 'compare', label: 'One sick leaf in a field', teaches: ['E5.5'] },
    { value: 'diagrams', label: 'Who carried the hidden gene?', teaches: ['E6.5'] },
    { value: 'punnett', label: 'The square and the hundred pots', teaches: ['E6.6'] }
  ];
  const BASE = { setup: 'genes',
    b1: 'T', b2: 't', day: 0,
    n: 7, alike: false, swap: false, count: 0,
    father: 'hidden', litterN: 8, litter: 1, up: 0, ribbons: true,
    wood: 'one', lift: 0, time: 1, slips: 'none', ta: 0, tb: 5,
    kindsN: 10, strength: 0.8, spacing: 0.5, years: 0, drop: 'both', fday: 0, fseed: 13,
    family: 1, more: 0,
    m1: 'T', m2: 't', f1: 'T', f2: 't', perPot: 4, pots: 0, bed: 200, trait: 'height', pseed: 3 };
  /* What the student's hand moves in each experiment. A new run (Reset, Predict again, another setting) puts it back to where
     the experiment began: BASE, or the value its ready-made settings gave (kept in p.home). Everything else stays as it was set.
     A value that was given since the last picture (a preset, a link) is a new start and stays; one that the run has already shown is where the hand left it.
     A slider moved after a result (the clock S.t runs on) changes only itself: the month stays August while the soil gets deeper. */
  const HANDS = { genes: ['day'], sexual: ['count'], resemble: ['up'], asexual: ['lift', 'time'], compare: ['fday'], punnett: ['pots'] };
  const preset = o => Object.assign({}, BASE, o, { home: Object.values(HANDS).flat().filter((k, i, a) => a.indexOf(k) === i && o && k in o).map(k => k + '=' + o[k]).join(';') });
  /* the right answer of a quiz question is written first above; here it moves to another place, a different one each time */
  const MIX = Q => Q.map((q, i) => { const k = [2, 0, 3, 1, 3, 1][i % 6] % q.options.length, o = q.options.filter((_, j) => j !== q.answer); o.splice(k, 0, q.options[q.answer]); return Object.assign({}, q, { options: o, answer: k }); });
  const noteHands = S => { const W = S.handWas = S.handWas || {}; Object.values(HANDS).flat().forEach(k => { W[k] = S.p[k]; }); };
  const goHome = S => { const p = S.p, W = S.t > 0 && S.homeFor === p.setup ? null : S.handWas, H = {}; S.homeFor = p.setup; String(p.home || '').split(';').forEach(q => { const e = q.split('='); if (e[1] != null) H[e[0]] = +e[1]; }); (HANDS[p.setup] || []).forEach(k => { if (W && p[k] === W[k]) p[k] = k in H ? H[k] : BASE[k]; }); noteHands(S); };
  /* a slider or a switch tells the lab that something has changed, unless it says that it need not */
  const LIVE = G => G.map(g => Object.assign({}, g, { items: g.items.map(it => (!it.type || it.type === 'toggle') && it.restructure === undefined && !it.display ? Object.assign({}, it, { restructure: true }) : it) }));
  const is = (...a) => S => a.indexOf(S.p.setup) >= 0;
  const f0 = v => v.toFixed(0), f1 = v => v.toFixed(1), f2 = v => v.toFixed(2), num = v => Math.round(v).toLocaleString('en-US');
  const HOME = { genes: [-1.55, 0.12], sexual: [-1.56, 0.12], resemble: [-1.57, 0.24], asexual: [-1.54, 0.26], compare: [-1.57, 0.62], diagrams: [-1.57, 0.50], punnett: [-1.57, 0.62] };
  const hash = (i, j, k) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul((k || 0) | 0, 1440662683) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  /* once the student has predicted, the lab waits for the student's hand */
  const stepAsks = S => { const R = window.__R; return !!(R && R.S === S && R.wtOn && !R.wtShown); }, asking1 = S => !!A3() && A3().asked(S) === 'run';          // a guided step has asked · a guess is made and its test is still to come
  const mine = S => !!A3() && (['run', 'told', 'again'].indexOf(A3().asked(S)) >= 0 || stepAsks(S));          // the student's hand starts it, never the clock

  function setup(S) {
    const p = S.p; goHome(S); if (!S.cam || S.camFor !== p.setup) { const h = HOME[p.setup]; S.cam = Camera({ theta: h[0], phi: h[1], dist: 5, target: [0, 0, 0.6], fov: 0.66 }); S.camFor = p.setup; S.cam.minDist = 1; S.cam.maxDist = 16; }
    ['n', 'count', 'litterN', 'litter', 'up', 'kindsN', 'years', 'family', 'more', 'perPot', 'pots', 'bed'].forEach(k => { p[k] = Math.round(p[k]); });
    S.t1 = 0; S.tick = 0; S.drag = false; S.own = false; S.see = {};
    if (p.setup === 'genes') S.now = p.day;
    if (p.setup === 'sexual') { S.flips = [1, 0, 1, 1, 0, 0, 1].slice(0, p.n); S.split = 0; S.deals = []; S.open = p.count > 0 ? 1 : 0; S.fly = 1; S.cnt = p.count; }
    if (p.setup === 'resemble') { p.up = Math.min(p.up, p.litterN); S.L = M.litter({ mother: 'hidden', father: p.father, n: p.litterN, litter: p.litter }); S.lifted = p.up; }
    if (p.setup === 'asexual') { S.lf = p.lift; S.tm = p.time; }
    if (p.setup === 'compare') { S.F = M.field(fieldP(p)); S.dd = Math.max(1, S.F.days || 18); p.fday = Math.min(p.fday, S.dd); S.leaf = p.fday > 0 ? 1 : 0; S.fd = p.fday; S.ans = M.answerField(fieldP(p), 30); }
    if (p.setup === 'diagrams') { S.tags = new Array(10).fill(null); (M.FAMILIES[p.family].given || []).forEach(i => { S.tags[i] = M.FAMILIES[p.family].true[i].split(''); }); S.C = M.check(p.family, S.tags); }
    if (p.setup === 'punnett') { S.Q = M.pots(potP(p)); S.B = M.bed(Object.assign(crossP(p), { n: p.bed, seed: p.pseed })); S.sown = p.pots; S.grown = p.pots > 0 ? 1 : 0; }
  }
  const go = (v, to, dt, k) => { const n = v + (to - v) * (1 - Math.exp(-dt * (k || 8))); return Math.abs(n - to) < .002 * Math.max(1, Math.abs(to)) ? to : n; };
  function step(S, dt) { noteHands(S);
    const p = S.p, hand = mine(S) || S.own, auto = !hand && !S.drag; S.t1 += dt; const late0 = S.t1 > .8;
    if (p.setup === 'genes') { if (auto && late0 && p.day < 70) p.day = Math.min(70, p.day + dt * 7); S.now = go(S.now, p.day, dt); }
    if (p.setup === 'sexual') {
      if (auto && late0 && S.deals.length < 3 && S.fly >= 1) { S.split = Math.min(1, S.split + dt / .9); if (S.split >= 1) dealOne(S); }
      if (S.fly < 1) { S.fly = Math.min(1, S.fly + dt / 1.1); if (!S.drag) S.split = Math.max(0, S.split - dt / .5); }
      if (auto && S.deals.length >= 3 && S.fly >= 1 && p.count < 1000 && S.open < 1) p.count = Math.min(1000, Math.max(3, p.count) * (1 + dt * 1.6));
      if (p.count >= 300) S.open = Math.min(1, S.open + dt / 1.2); S.cnt = go(S.cnt, p.count, dt, 10);
    }
    if (p.setup === 'resemble') { if (auto && late0 && p.up < p.litterN) { S.tick = (S.tick || 0) + dt; if (S.tick > .8) { S.tick = 0; p.up++; } } S.lifted = go(S.lifted, p.up, dt, 6); }
    if (p.setup === 'asexual') { if (auto && late0 && p.lift < 1) p.lift = Math.min(1, p.lift + dt / 3); S.lf = go(S.lf, p.lift, dt); S.tm = go(S.tm, p.time, dt); }
    if (p.setup === 'compare') { if (auto && late0) { if (S.leaf < 1) S.leaf = Math.min(1, S.leaf + dt / 1.2); else if (p.fday < S.dd) p.fday = Math.min(S.dd, p.fday + dt * S.dd / 8); } S.fd = go(S.fd, p.fday, dt); }
    if (p.setup === 'diagrams' && auto && late0) { S.tick = (S.tick || 0) + dt; if (S.tick > .5) { S.tick = 0; const T = M.FAMILIES[p.family].true, i = [4, 5, 6, 7, 8, 9, 0, 1, 2, 3].find(k => !S.tags[k]); if (i != null) { S.tags[i] = T[i].split(''); S.C = M.check(p.family, S.tags); } } }
    if (p.setup === 'punnett') { if (auto && late0 && p.pots < 100) p.pots = Math.min(100, p.pots + dt * 25); S.sown = go(S.sown, p.pots, dt, 10); if (S.sown > 99) S.grown = Math.min(1, S.grown + dt / 2.5); else if (S.sown < 1) S.grown = 0; else S.grown = Math.min(1, S.grown + dt / 4); }
  }

  /* ---------------- what each set-up reads from the model ---------------- */
  const beadsOf = (p, day) => ({ b1: p.b1, b2: p.b2, day: day == null ? 70 : day });
  const sexP = p => ({ n: p.n, alike: !!p.alike, swap: !!p.swap });
  function dealOne(S) { const p = S.p, D = M.deal(Object.assign(sexP(p), { flips: S.flips.slice(), seed: S.deals.length + 1 })); S.deals.push(D.four ? D.four[0] : D.halves[0]); S.fly = 0; S.split = 1; p.count = Math.max(p.count, S.deals.length); S.last = S.flips.slice(); if (!mine(S) && !S.own) S.flips = S.flips.map((v, i) => hash(S.deals.length, i, 4) > .5 ? 1 : 0); }
  const GR = {}; const grainsOf = (p, c) => { const k = [p.n, p.alike, p.swap, c].join(); if (!GR[k]) { const ks = Object.keys(GR); if (ks.length > 40) delete GR[ks[0]]; GR[k] = M.grains(Object.assign(sexP(p), { count: c })); } return GR[k]; };
  const fieldP = p => ({ where: p.drop, kinds: p.kindsN, strength: p.strength, spacing: p.spacing, years: p.years, seed: p.fseed });
  const bedAsk = p => p.bed >= 1000, num0 = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ',');
  const crossP = p => ({ mother: p.m1 + p.m2, father: p.f1 + p.f2, trait: p.trait }), wantOf = p => 3, potP = p => Object.assign(crossP(p), { perPot: p.perPot, pots: 100, want: wantOf(p), seed: p.pseed });
  /* parents and pups all have their two genes, and every pup can be made from its parents */
  const familyDone = S => S.C.dogs.slice(4).every(d => d.full && d.ok) && S.C.branches.filter(b => b.child > 5).every(b => b.state === 'true') && S.C.branches.every(b => b.state !== 'false');
  const NEXT = { null: ['B', 'B'], BB: ['B', 'b'], Bb: ['b', 'b'], bb: null };

  const onPointer = () => {};
  /* a ring moves its thing also while the lab is paused */
  /* a rod, a tile or a net is the student's only once the guess is made: until then the gold rings and their words stay away */
  const askHeld = S => !!A3() && A3().held(S), SETS = id => id.indexOf('bead') === 0 || /^[mf][12]$/.test(id),          // rings that change the question: they wait until its test is done
    ring = (g, S, at, id, o) => { if (!askHeld(S) && !(asking1(S) && SETS(id))) window.GL3.handle(g, S, at, id, o); }, tags = (g, S, list, ...a) => window.GL3.labels(g, S, askHeld(S) ? list.filter(q => !q || q.colour !== '#FFE2A0') : list, ...a);
  function onDrag(S, e) { if (askHeld(S)) return; drag(S, e); const R = window.__R; if (R && R.S === S && !R.playing) for (let i = 0; i < (S.drag ? 1 : 12); i++) step(S, .04); }
  function drag(S, e) {
    const p = S.p, A = A3(), end = e.phase === 'end' || e.phase === 'cancel', st = e.phase === 'start', al = (a, b, x, y) => A.along(S, e, a, b, x, y); S.drag = !end; S.own = true;
    if (e.id === 'time') { const R = RAILS[p.setup], v = al([R.x - R.len / 2, R.y, R.z], [R.x + R.len / 2, R.y, R.z], 0, 1); if (p.setup === 'genes') p.day = Math.round(v * 70); if (p.setup === 'asexual') p.time = Math.round(v * 100) / 100; if (p.setup === 'compare') { if (S.leaf >= 1 || p.drop === 'none') p.fday = Math.round(v * S.dd * 2) / 2; } if (p.setup === 'sexual') p.count = Math.round(Math.pow(10, v * 3)); }
    if (st && (e.id === 'bead1' || e.id === 'bead2')) { const k = e.id === 'bead1' ? 'b1' : 'b2'; p[k] = p[k] === 'T' ? 't' : 'T'; p.day = 0; S.now = 0; }
    if (st && e.id.indexOf('pair') === 0) { const i = +e.id.slice(4); S.flips[i] = 1 - S.flips[i]; }
    if (e.id === 'divide' && S.fly >= 1) { S.split = al(DIV, [DIV[0], DIV[1], DIV[2] + .55], 0, 1); if (end) { if (S.split > .6) dealOne(S); else S.split = 0; } }
    if (e.id === 'blanket') { const v = al([PUPX(-.7, p.litterN), PUPY, .42], [PUPX(p.litterN - .3, p.litterN), PUPY, .42], 0, p.litterN); p.up = Math.max(0, Math.round(v)); }
    if (e.id === 'lid') p.lift = Math.round(al([LID[0], LID[1], LID[2]], [LID[0], LID[1], LID[2] + LIDH], 0, 1) * 50) / 50;
    if (e.id === 'leaf') { const v = al(DISH, FALL, 0, 1); if (S.leaf < 1) { S.leaf = Math.min(v, .999); if (end) S.leaf = v > .55 ? 1 : 0; } }
    if (st && e.id.indexOf('dog') === 0) { const i = +e.id.slice(3), t = S.tags[i], g = (M.FAMILIES[p.family].given || []); if (g.indexOf(i) < 0) { S.tags[i] = NEXT[t ? t.join('') : 'null']; S.C = M.check(p.family, S.tags); } }
    if (st && /^[mf][12]$/.test(e.id)) { p[e.id] = p[e.id] === 'T' ? 't' : 'T'; const s = p.pots; setup(S); p.pots = 0; S.sown = 0; S.grown = 0; S.own = true; void s; }
    if (e.id === 'sow') { const v = Math.round(al([POT(0, 0)[0] - .05, POT(0, 9)[1] - .16, .05], [POT(9, 0)[0] + .05, POT(0, 9)[1] - .16, .05], 0, 100)); p.pots = clamp(v, 0, 100); }
  }
  /* ============================================================
     THE STAGES
     ============================================================ */
  function drawStage(S, g) { noteHands(S); ({ genes: drawGenes, sexual: drawDeal, resemble: drawPups, asexual: drawForest, compare: drawField, diagrams: drawTree, punnett: drawSquare })[S.p.setup](S, g); }
  const UP = [Math.PI / 2, 0, 0], WHITE = '#F4F7FB', GOOD = '#7CF0B0', COOL = '#9CD0FF', HOT = '#FFB98A', GOLD = '#FFE2A0';
  const RAILS = {
    genes: { x: -.10, y: -.74, z: .035, len: 2.2, ticks: [0, 10, 20, 30, 40, 50, 60, 70].map(d => [d / 70, d ? String(d) : 'day 0']) },
    sexual: { x: .92, y: -.60, z: .035, len: 1.7, ticks: [[0, '1 grain'], [1 / 3, '10'], [2 / 3, '100'], [1, '1,000']] },
    asexual: { x: -.55, y: -1.28, z: .04, len: 2.0, ticks: [[0, 'one seed'], [.5, ''], [1, 'today']] },
    compare: { x: 0, y: -1.42, z: .04, len: 2.2, ticks: [[0, 'the leaf falls'], [.5, ''], [1, 'harvest']] }
  };
  const railOf = (K, k) => { const R = RAILS[k]; return A3().rail(K, { len: R.len, w: .13, at: [R.x, R.y, R.z - .03], rot: [.55, 0, 0], ticks: R.ticks }); };
  const railHandle = (S, g, G, u, words, sub) => { const R = RAILS[S.p.setup], at = [R.x + (clamp(u, 0, 1) - .5) * R.len, R.y - .02, R.z + .03]; ring(g, S, at, 'time', { r: 13 }); return { at, r: 13, text: words, sub, side: 'b', colour: GOLD }; };

  /* ---------------- 1 · a strand with one changed letter ----------------
     The pea stands at 1 unit = 1.15 m. The two strands lie one above the other: one from each parent. */
  const PMX = -1.28, HMZ = [1.42, .78], BDX = .62, MU1 = 1 / 1.15;
  function drawGenes(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, held = A.held(S), Q = M.genes(beadsOf(p, S.now)), end = S.now > 66;
    const sc = G.scene(S, 'genes', K => {
      const T = K.T; D3().backdrop(K, { top: '#8FA3AF', mid: '#8FA3AF', low: '#70848F' }); K.lab({ w: 3.9, d: 1.9, top: 'laminate', room: .82, at: [0, -.05, 0] }); const rl = railOf(K, 'genes');
      const P = A.glassPot(K, .28, .24, .26, { at: [PMX, .02, .01] }), rt = A.roots(K, .26, .22, { at: [PMX, -.098, .01 + P.zTop], seed: 4 }), sh = A.shoot(K, { kind: 'pea', max: 21, seed: 3, at: [PMX + .02, .005, .01 + P.zTop - .004] }); P.wet(.55, 0); K.rod([PMX + .035, .04, .1], [PMX + .035, .04, 2.15], .008, 'wood'); const s = K.screen(.05, 1.9, { at: [PMX + .075, .04, .26 + .95], rot: UP, px: 80, lit: false }); s.paint('s', (c, W, H) => { c.fillStyle = '#F4ECD6'; c.fillRect(0, 0, W, H); c.fillStyle = '#26303C'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + W * .50 + 'px ' + A.SANS; const top = 1.9 * 1.15; for (let k = 0; k <= 21; k++) { const y = H - k * .1 / top * H; c.fillRect(0, y - 2, W * (k % 5 ? .35 : 1), 4); if (k % 5 === 0 && k) c.fillText((k / 10).toFixed(1).replace('.0', '') + ' m', W / 2, y - W * .42, W); } });
      /* the seed in a round window, and the beam from it to the strands */
      K.sphere(.055, 'matt', { at: [-.72, -.36, .055], m: { color: '#C9C27A', roughness: .7 } }); K.cyl(.12, .012, 'ceramic', { at: [-.72, -.36, .006], m: { color: '#EFEBE0' } });
      const H2 = HMZ.map((z, i) => A.helix(K, { len: 2.3, r: .085, turns: 7, at: [.62, .10, z], seed: 3 + i, a: i ? '#9CC3EE' : '#F2A978', b: i ? '#6FA5DE' : '#D98650' })); void H2; [-.56, 1.80].forEach(x => { K.rod([x, .10, 0], [x, .10, HMZ[0] + .02], .012, 'steel'); HMZ.forEach(z => K.sphere(.030, 'brass', { at: [x, .10, z] })); });
      const bd = [0, 1].map(i => { const q = K.group({ at: [BDX, .10, HMZ[i]] }), r = K.mesh(new T.TorusGeometry(.115, .034, 14, 44).rotateY(PI / 2), 'gloss', { in: q, m: { color: '#F2C53D', roughness: .2, clearcoat: 1 } }); r.scale.set(2.6, 1, 1); return r; });
      /* the letters of the gene round the changed one, on a strip under each strand */
      const LT = M.LETTERS, st = [0, 1].map(i => { const w = 1.95, s2 = K.screen(w, .17, { at: [.62, -.02, HMZ[i] - .235], rot: UP, px: 2200, lit: false }); K.box([w + .03, .012, .19], 'steel', { at: [.62, -.010, HMZ[i] - .235], bevel: .003 }); return s2; });
      const dr = K.swarm(120, .014, 'gloss', { m: { color: '#B07AE8', roughness: .15, clearcoat: 1 } }), jar = [0, 1].map(i => K.jar(.055, .22, { at: [1.52, -.34 - .0 * i, HMZ[i] - .60] })); jar.forEach((j, i) => K.box([.17, .17, .015], 'steel', { at: [1.52, -.34, HMZ[i] - .61], bevel: .003 })); jar.forEach((j, i) => K.rod([1.80, .10, HMZ[i] - .61], [1.52, -.34, HMZ[i] - .61], .006, 'steel'));
      return s => {
        const q = s.p, W = M.genes(beadsOf(q, s.now)); rl.mark(s.now / 70); rt.set(clamp(.1 + s.now / 70 * .8, 0, 1), 0); sh.set({ h: Math.max(.008, W.height * MU1), joints: clamp(Math.round(s.now / 70 * 20), 0, 20), thick: .0035 + .006 * Math.min(1, s.now / 40), leaf: .060 + .070 * Math.min(1, s.now / 25), green: .9, pods: s.now > 55 ? 7 : 0 });
        ['b1', 'b2'].forEach((k, i) => { const tall = q[k] === 'T'; bd[i].material.color.set(tall ? '#F2C53D' : '#8E99A8'); st[i].paint(tall ? 'T' : 't', (x, W2, H) => { const seq = tall ? LT.tall : LT.short, n = 31, a = LT.at - 15; x.fillStyle = '#10161F'; x.fillRect(0, 0, W2, H); x.textAlign = 'center'; x.textBaseline = 'middle'; for (let j = 0; j < n; j++) { const c = seq[a + j], X = (j + .5) / n * W2, on = a + j === LT.at; if (on) { x.fillStyle = tall ? '#F2C53D' : '#C4CDD8'; x.fillRect(X - W2 / n * .56, H * .06, W2 / n * 1.12, H * .88); } x.fillStyle = on ? '#10161F' : { A: '#FF8F88', C: '#FFD76B', G: '#8FE0A8', T: '#8FC6FF' }[c]; x.font = '700 ' + H * (on ? .74 : .52) + 'px ' + A.SANS; x.fillText(c, X, H * .53); } }); jar[i].fill(.004 + .19 * W.signal[i] / 100, '#B07AE8', .8); });
        let m = 0; const hd = A.held(s); if (!hd) [0, 1].forEach(i => { const n = Math.round(W.signal[i] / 100 * 34); for (let j = 0; j < n; j++) { const u = (hash(j, i, 3) + s.t1 * .22) % 1, a = hash(j, i, 4) * TAU; dr.at(m++, lerp(BDX + .16 * Math.cos(a), 1.52, sstep(.15, 1, u)), lerp(.10 - .02, -.34, sstep(0, 1, u)), HMZ[i] + lerp(0, .06, Math.sin(PI * u)) - .42 * u * u + .04 * Math.sin(a) * (1 - u), 1); } }); dr.done(m);
      };
    }, { id: 'genes', focus: [0, 0, 1], radius: 2.2, light: [-.5, -.9, .9], env: .85, frame: [[-1.55, -.80, 0], [1.85, .2, 2.0]], view: { theta: -PI / 2 + .02, phi: .10 } });
    G.draw(g, S, sc, {}); [0, 1].forEach(i => { if (!held) ring(g, S, [BDX, -.02, HMZ[i]], 'bead' + (i + 1), { r: 14 }); }); const nm = b => b === 'T' ? 'tall gene' : 'short gene';
    const T = held ? null : railHandle(S, g, G, S.now / 70, S.now < 1 ? 'grow the seed' : 'day ' + f0(S.now)), LT = M.LETTERS;
    tags(g, S, [T, { at: [-.56, .10, HMZ[0]], text: nm(p.b1), sub: nar ? null : 'strand from the mother', side: 'l', colour: p.b1 === 'T' ? '#F6DC8A' : '#C4CDD8' }, { at: [-.56, .10, HMZ[1]], text: nm(p.b2), sub: nar ? null : 'strand from the father', side: 'l', colour: p.b2 === 'T' ? '#F6DC8A' : '#C4CDD8' }, S.now > 1 && !held ? { at: [PMX, 0, .28 + Q.height * MU1], text: f2(Q.height) + ' m tall', side: 't', colour: HOT } : { at: [PMX, 0, .30], text: 'the seed', side: 't' }, !nar && !held ? { at: [1.52, -.34, HMZ[0] - .52], text: 'stretch signal it makes', side: 'r', colour: '#D9C2F5' } : null]);
    K0.header(g, held ? 'One pea seed, two strands: one from each parent, each with a gene for height' : S.now < 1 ? asking1(S) ? 'Pull the days along, and see how tall the plant grows' : 'Tap a bead to swap the gene. Only one letter changes' : !end ? 'Day ' + f0(S.now) + ': the pea is ' + f2(Q.height) + ' m tall' : p.b1 !== p.b2 ? 'One tall and one short gene: the plant grew ' + f2(Q.height) + ' m tall' : 'Two ' + (p.b1 === 'T' ? 'tall' : 'short') + ' genes: the plant grew ' + f2(Q.height) + ' m tall', 'real letters of the pea’s height gene · letter ' + LT.letter + ' of ' + LT.total.toLocaleString('en-US') + ' is the changed one · ' + LT.from + ' tall, ' + LT.to + ' short');
  }

  /* ---------------- 2 · the deal ----------------
     Left the cell, its pairs of rods side by side; right the wall with a place for every kind of grain. */
  const CELL = [-1.02, 0, 1.02], DIV = [-1.02, -.42, 1.72], WL = { x0: .10, dx: .108, z0: 1.66, dz: .152 }, niche = i => [WL.x0 + (i % 16) * WL.dx, .10, WL.z0 - Math.floor(i / 16) * WL.dz];
  const PRX = (i, n) => CELL[0] + (i - (n - 1) / 2) * Math.min(.165, .95 / n);
  function drawDeal(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, held = A.held(S), Kd = M.kinds(sexP(p)), c = Math.round(S.cnt), W = c > 0 ? grainsOf(p, c) : null, nk = Kd.grains;
    const sc = G.scene(S, 'deal' + p.n, K => {
      const T = K.T; D3().backdrop(K, { top: '#8FA3AF', mid: '#8FA3AF', low: '#70848F' }); K.lab({ w: 3.9, d: 1.8, top: 'laminate', room: .55, at: [0, -.02, 0] }); const rl = railOf(K, 'sexual');
      /* the cell: a clear ball with a soft rim, on a stand */
      const half = [0, 1].map(k => { const q = K.group(); const m = K.mesh(new T.SphereGeometry(.62, 64, 40).scale(1, .55, 1), 'glass', { in: q, m: { color: '#BFE3D0', opacity: .20, userData: { rim: .75 } }, order: 6 }); void m; void k; return q; }); K.lathe([[0, 0], [.22, 0], [.20, .03], [.03, .05], [.03, .34], [.10, .40], [0, .40]], 'castIron', { at: [CELL[0], 0, 0] });
      const rd = A.rods(K, 14), pg = A.rods(K, 7), eg = A.rods(K, 14);
      /* the wall: 16 x 8 niches, each with the pattern of the only grain that fits */
      K.box([16 * WL.dx + .10, .05, 8 * WL.dz + .12], 'wood', { at: [WL.x0 + 7.5 * WL.dx, .16, WL.z0 - 3.5 * WL.dz], bevel: .01, m: { color: '#5E4A3A' } }); const nn = K.swarm(128, new T.CylinderGeometry(.047, .047, .012, 26), 'matt', { m: { color: '#2A2520' } }), ball = K.swarm(128, new T.SphereGeometry(.043, 24, 16), 'gloss', { m: { color: '#F7E7B0', roughness: .4 } }), bars = K.swarm(128 * 7, new T.BoxGeometry(1, .010, 1), 'gloss', { m: { color: '#FFFFFF', roughness: .35 } });
      for (let i = 0; i < 128; i++) { const a = niche(i); if (i < Math.pow(2, p.n)) nn.at(i, a[0], a[1] + .032, a[2]); else nn.at(i, 0, 0, -9, .001); } nn.done(); const shut = K.group(), sb = []; for (let k = 0; k < 9; k++) sb.push(K.box([16 * WL.dx + .06, .012, 8 * WL.dz / 9 + .012], 'steel', { in: shut, at: [WL.x0 + 7.5 * WL.dx, .02, WL.z0 + .5 * WL.dz - (k + .5) * 8 * WL.dz / 9], bevel: .003, m: { color: '#8E98A4' } }));
      let ks = '';
      return s => {
        const q = s.p, n = q.n, sp = s.split, fl = s.fly, gone = fl < 1; rl.mark(Math.log10(Math.max(1, s.cnt)) / 3); half.forEach((h, k) => { const o = (k ? -1 : 1) * .34 * sstep(0, 1, sp); h.position.set(CELL[0], 0, CELL[2] + o); h.scale.setScalar(lerp(1, .82, sp)); h.visible = k === 0 || sp > .02; });
        const rp = (o) => q.alike ? [[0, 1, 0]] : [[0, 1, o]]; for (let i = 0; i < n; i++) { const x = PRX(i, n), L = .34 - .018 * i, w = .030; [0, 1].forEach(k => { const up = (s.flips[i] ? 1 : 0) === k, z = CELL[2] + (up ? 1 : -1) * lerp(.005, .34, sstep(0, 1, sp)), dx = lerp(up ? -.034 : .034, 0, sstep(.2, 1, sp)); if (gone && up) { rd.hide(i * 2 + k); return; } rd.put(i * 2 + k, x + dx, -.02, z, L * lerp(1, .8, sp), [0, (up ? .10 : -.10) * (1 - sp)], rp(k), w); }); } for (let i = n; i < 7; i++) { rd.hide(i * 2); rd.hide(i * 2 + 1); } rd.done();
        const D = s.deals[s.deals.length - 1]; if (gone && D) { const a = [CELL[0], -.1, CELL[2] + .34], b = D.index >= 0 ? niche(D.index) : [WL.x0 + 7.5 * WL.dx, .1, .22], u = sstep(0, 1, fl), k = lerp(.8, .11, u); D.rods.forEach((r, i) => pg.put(i, lerp(a[0], b[0], u) + (i - (n - 1) / 2) * .15 * k, lerp(a[1], b[1], u) - .25 * Math.sin(PI * u), lerp(a[2], b[2], u) + .25 * Math.sin(PI * u), .30 * k, [0, 0], q.alike ? [[0, 1, 0]] : r.parts, .030 * k)); for (let i = n; i < 7; i++) pg.hide(i); } else for (let i = 0; i < 7; i++) pg.hide(i); pg.done(); for (let i = 0; i < 14; i++) eg.hide(i); eg.done();
        const C = Math.round(s.cnt), seen = s.deals.filter((d, i) => i < s.deals.length - 1 || !gone).map(d => d.index).filter(i => i >= 0), X = C > s.deals.length ? grainsOf(q, C) : null, k2 = [C, seen.join(), q.swap, q.alike].join('|'); if (k2 !== ks) { ks = k2; const hit = i => seen.indexOf(i) >= 0 || (X && X.hits[i] > 0); let m = 0; for (let i = 0; i < 128; i++) { const a = niche(i), on = i < Math.pow(2, n) && hit(i) && !q.swap; ball.at(i, a[0], on ? a[1] : 0, on ? a[2] : -9, on ? 1 : .001); for (let j = 0; j < 7; j++) { const live = on && j < n; if (live) { bars.at(m, a[0] + (j - (n - 1) / 2) * .0105, a[1] - .043, a[2], [.0075, 1, .052]); bars.tint(m, q.alike ? A.ORIGIN[0] : A.ORIGIN[(i >> j) & 1]); } else bars.at(m, 0, 0, -9, .001); m++; } } ball.done(); bars.done(); }
        const o = sstep(0, 1, s.open || (q.count > 0 && !A.asked(s).match(/ask|run/) ? 1 : 0)); sb.forEach((b, k) => { b.position.z = lerp(WL.z0 + .5 * WL.dz - (k + .5) * 8 * WL.dz / 9, WL.z0 + .62 * WL.dz, o); b.position.y = .02 + .012 * k * o; b.visible = o < .999 || k < 2; });
      };
    }, { id: 'deal', focus: [0, 0, 1], radius: 2.1, light: [-.45, -.9, .8], env: .7, frame: [[-1.72, -.66, 0], [1.90, .2, 1.92]], view: { theta: -PI / 2 + .01, phi: .10 } });
    G.draw(g, S, sc, {}); if (!held) { for (let i = 0; i < p.n; i++) if (S.split < .05) ring(g, S, [PRX(i, p.n), -.10, CELL[2] - .26], 'pair' + i, { r: nar ? 6 : 9 }); if (S.fly >= 1) ring(g, S, [DIV[0], DIV[1], DIV[2] + .55 * S.split * .5], 'divide', { r: 13 }); }
    const asked = A.asked(S), done = S.open > .9, T = !held && (S.deals.length >= 3 || asked !== 'run') ? railHandle(S, g, G, Math.log10(Math.max(1, S.cnt)) / 3, c > 1 ? num(c) + ' grains' : 'let the plant deal') : null;
    tags(g, S, [T, held ? { at: [CELL[0], -.3, CELL[2] + .62], text: 'a pea cell', sub: p.n + (p.n > 1 ? ' pairs' : ' pair') + ' of rods', side: 't' } : S.fly >= 1 ? { at: [DIV[0], DIV[1], DIV[2] + .55 * S.split * .5], r: 13, text: 'pull it apart', sub: nar ? null : 'one of each pair goes up', side: 't', colour: GOLD } : null, !held && !nar && S.split < .05 ? { at: [PRX(0, p.n), -.10, CELL[2] - .26], r: 9, text: 'tap to flip a pair', side: 'b', colour: GOLD } : null, S.deals.length && !nar ? { at: [WL.x0 + 15 * WL.dx, .05, WL.z0 + .06], text: S.open > .5 || asked === 'off' ? 'a place for every kind' : 'the wall, still shut', side: 't' } : null]);
    const dif = W ? (p.swap ? c : W.different) : S.deals.length;
    K0.header(g, held ? 'A cell of a pea plant. Each pollen grain gets one rod of every pair' : S.deals.length < 1 ? 'Flip any pair you like, then pull the cell apart' : S.deals.length < 3 && !done ? S.deals.length + (S.deals.length > 1 ? ' grains' : ' grain') + ' dealt. Deal again: can you make a different one?' : !done ? 'Now let the plant deal: pull the ring to a thousand' : p.swap ? 'With pieces swapped, no two of these ' + num(c) + ' grains need be alike' : nk === 1 ? num(c) + ' grains, and every one is the same' : dif >= nk ? num(c) + ' grains, and all ' + num(nk) + ' kinds that can be have turned up' : num(c) + ' grains, ' + dif + ' of the ' + num(nk) + ' kinds that can be', 'orange: from this plant’s mother · blue: from its father · grains and rods drawn far too large');
  }

  /* ---------------- 3 · a litter of Labradors ----------------
     1 unit = 0.9 m for the grown dogs; the pups stand in front in a row. */
  const PUPX = (i, n) => (i - (n - 1) / 2) * Math.min(.40, 3.1 / n), PUPY = -.95;
  function drawPups(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, held = A.held(S), P = S.L.pups, n = p.litterN, up = Math.round(S.lifted);
    const sc = G.scene(S, 'pups' + n, K => {
      const T = K.T; K.sky({ elevation: 38, azimuth: 222, clouds: .3, haze: .7, r: 40 }); K.terrain(26, 16, 90, 60, (u, v) => .5 * A.fbm(u * 6, v * 4, 3, 2) * sstep(.45, 1, v) - .02, (u, v) => { const k = A.fbm(u * 60, v * 40, 3, 5); return A.css(A.mix([98 + 34 * k, 138 + 34 * k, 62 + 18 * k], [150, 178, 168], sstep(.5, 1, v))); }, { at: [0, 5, 0], cast: false }); const w = []; for (let i = 0; i < 26; i++) w.push([(A.hash(i, 1, 6) - .5) * 20, 7 + 4.5 * A.hash(i, 2, 6), .1, 1.6 + 1.6 * A.hash(i, 3, 6), i % 5 ? 1 : 0]); A.grove(K, w);
      const tf = A.plants(K, 'tuft', 900, { cast: false }); for (let i = 0; i < 900; i++) { const y = -1.3 + 5 * A.hash(i, 2, 5); tf.put(i, (A.hash(i, 1, 5) - .5) * 9, y, 0, .035 + .03 * A.hash(i, 3, 5)); tf.tint(i, '#8FB85A'); } tf.done();
      const ad = A.dogs(K, 2, false), pu = A.dogs(K, n, true), rb = K.group(), cl = Array.from({ length: n }, (_, i) => K.mesh(A.loft(T, [[-.20, .02, .02, .02], [-.17, .10, .14, .11], [0, .13, .17, .15], [.15, .12, .14, .13], [.19, .03, .02, .02]], { ns: 20, na: 18, col: (u, a, h) => { const s = Math.sin(u * 34) > .2 ? 1 : 0; return s ? [206, 84, 72] : [244, 232, 214]; } }), 'matt', { at: [PUPX(i, n), PUPY, 0], m: Object.assign({}, A.VC, { roughness: .95 }) }));
      const bars = Array.from({ length: n }, (_, i) => { const w2 = Math.min(.34, 2.7 / n), s = K.screen(w2, .13, { in: rb, at: [PUPX(i, n), PUPY - .16, .075], rot: [1.05, 0, 0], px: 360, lit: false }); K.box([w2 + .014, .010, .144], 'wood', { in: rb, at: [PUPX(i, n), PUPY - .15, .068], rot: [1.05 - PI / 2, 0, 0], bevel: .002 }); return s; });
      return s => {
        const q = s.p, L = s.L.pups, hd = A.held(s), fc = q.father === 'yellow' ? 'yellow' : 'black'; ad.set(0, -.86, .50, 0, 1.0, 0, 'black', {}); ad.set(1, .86, .62, 0, 1.08, PI, fc, {}); ad.done(2);
        for (let i = 0; i < n; i++) { const u = clamp(s.lifted - i, 0, 1), x = PUPX(i, n), z = .05 * Math.sin(PI * u), P2 = L[i]; pu.set(i, x, PUPY, u > .02 ? z : -3, .42, .15 * Math.sin(i * 2.3) - .1, P2.colour, { nose: P2.nose }); cl[i].visible = u < .98; cl[i].position.set(x + .1 * u, PUPY - .1 * u, .55 * u * u); cl[i].scale.setScalar(Math.min(.36, 2.9 / n) / .36 * (1 - .75 * u)); bars[i].visible = false; if (u > .9 && q.ribbons && !hd) { bars[i].visible = true; bars[i].paint([q.father, q.litter, i, n].join(), (c, W, H) => { [[P2.ribbon.mother, ['#F0803C', '#F7C79C']], [P2.ribbon.father, ['#2F7FD8', '#A9CDF2']]].forEach(([r, col], k) => r.forEach((b, j) => { c.fillStyle = col[b]; c.fillRect(j / 8 * W + 1, k * H / 2 + 1, W / 8 - 2, H / 2 - 2); })); }); } } pu.done(n); rb.children.forEach((m, j) => { if (j % 2) m.visible = rb.children[j - 1].visible; });
      };
    }, { id: 'pups', focus: [0, 0, .5], radius: 2.2, light: [-.5, -.85, .95], env: .8, frame: [[-1.72, -1.18, 0], [1.72, .6, 1.12]], view: { theta: -PI / 2 + .01, phi: .24 } });
    G.draw(g, S, sc, {}); const hx = [PUPX(S.lifted - .55, n), PUPY - .1, .42]; if (!held) ring(g, S, hx, 'blanket', { r: 13 }); const col = {}; P.slice(0, up).forEach(q => { col[q.colour] = (col[q.colour] || 0) + 1; }); const say = Object.keys(col).map(k => col[k] + ' ' + (k === 'chocolate' ? 'brown' : k)).join(', '), can = M.canBe('hidden', p.father);
    tags(g, S, [{ at: [-.40, .50, .98], text: 'mother', sub: held || nar || up < n ? null : 'carries hidden brown and yellow', side: 't' }, { at: [.42, .62, 1.05], text: 'father', sub: held || nar || up < n ? null : { hidden: 'carries hidden brown and yellow', none: 'carries nothing hidden', yellow: 'yellow, with nothing brown' }[p.father], side: 't' }, held ? null : { at: hx, r: 13, text: up >= n ? 'all lifted' : 'lift the blankets', side: 'b', colour: GOLD }, up > 0 && p.ribbons && !nar && !held ? { at: [PUPX(0, n) + .1, PUPY - .2, .04], text: 'its genes: orange from the mother, blue from the father', side: 'b' } : null]);
    K0.header(g, held ? 'Mother, father, and a litter of ' + n + ' still under blankets' : up < 1 ? 'Lift the blankets one by one' : up < n ? 'So far: ' + say : 'This litter: ' + say + (can.colours.length > Object.keys(col).length ? '. Another litter could be different' : ''), 'every pup has half its genes from each parent, but not the same half as its brothers and sisters');
  }

  /* ---------------- 4 · a forest hanging in the air ----------------
     1 unit = 10 m near the front; the crowd behind stands for the rest of it. */
  const MF = 1 / 10, LID = [-1.75, -.98, .52], LIDH = .95, SLAB = { x: -.55, w: 3.0, d: 1.9 };
  function drawForest(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, held = A.held(S), one = p.wood === 'one', N = M.trunksAt(S.tm), cmp = M.compareTrunks({ kind: p.wood, slips: p.slips, a: 0, b: 5 });
    const sc = G.scene(S, 'forest' + p.wood, K => {
      const T = K.T; D3().backdrop(K, { top: '#DCE9F0', mid: '#A9C6DA', low: '#5E7F98' }); const rl = railOf(K, 'asexual'); K.box([4.6, 3.2, .06], 'wood', { at: [0, -.2, -.04], bevel: .015, m: { color: '#8A6B4C' } }); K.box([SLAB.w + .1, SLAB.d + .1, .10], 'soil', { at: [SLAB.x, .1, .05], bevel: .01 });
      const F = M.forest({ kind: p.wood, near: 90 }), lid = K.group(); const slab = K.terrain(SLAB.w, SLAB.d, 60, 40, (u, v) => .02 * A.fbm(u * 12, v * 8, 3, 4), (u, v) => { const n = A.fbm(u * 26, v * 16, 3, 5); return A.css(A.mix([132, 146, 74], [214, 170, 62], n)); }, { in: lid, at: [SLAB.x, .1, .10], skirt: -.05, cast: true }); void slab; K.box([SLAB.w, .016, .10], 'soil', { in: lid, at: [SLAB.x, .1 - SLAB.d / 2, .055], bevel: 0 }); K.box([.30, .03, .035], 'brass', { in: lid, at: [LID[0], LID[1] + .10, .10], bevel: .01 });
      const tx = F.trunks.map(t => [SLAB.x + clamp(t.x * MF * 1.5, -1.42, 1.42), .1 + clamp(t.z * MF * 1.1, -.86, .86), t.h * MF * .62, t.birth]), nT = tx.length, extra = 130, all = A.aspens(K, nT + extra, { in: lid }), E = Array.from({ length: extra }, (_, i) => [SLAB.x + (A.hash(i, 1, 9) - .5) * 2.9, .1 + .1 + .82 * A.hash(i, 2, 9), .55 + .45 * A.hash(i, 3, 9), .15 + .85 * A.hash(i, 4, 9)]);
      /* the web of roots: one, shining, or a small one under every tree */
      const V = F.roots.map(r => { const a = tx[r.a], b = tx[r.b], m = [(a[0] + b[0]) / 2 + r.bend * .10, (a[1] + b[1]) / 2 - r.bend * .08]; return K.tube([[a[0], a[1], .26], [a[0], a[1], .16], [m[0], m[1], .125], [b[0], b[1], .16], [b[0], b[1], .26]], .013, 'glow', { m: { color: '#FFC766' }, cast: false }); }); const own = one ? null : tx.map((a, i) => [0, 1, 2, 3].map(k => { const w = k * 1.57 + i, L = .07 + .05 * A.hash(i, k, 3); return K.tube([[a[0], a[1], .26], [a[0], a[1], .18], [a[0] + L * Math.cos(w), a[1] + L * Math.sin(w), .13]], .006, 'glow', { m: { color: ['#FFC766', '#7CC8FF', '#8FE0A8', '#F29CC8', '#C9A8FF', '#FF9A7A'][i % 6] }, cast: false }); }));
      /* the light table with the gene strips of two trunks */
      const LX = 1.62, tb = K.group({ at: [LX, -.72, 0] }); K.box([1.02, .52, .10], 'plastic', { in: tb, at: [0, 0, .30], rot: [.75, 0, 0], bevel: .01, m: { color: '#2E3843' } }); K.box([.8, .3, .28], 'plastic', { in: tb, at: [0, .10, .12], bevel: .01, m: { color: '#3A4550' } }); const sx = K.screen(.96, .46, { in: tb, at: [0, -.0385, .3375], rot: [.75, 0, 0], px: 960, lit: false });
      let tk = '';
      return s => {
        const q = s.p, l = s.lf, t = s.tm, hd = A.held(s); lid.position.z = l * LIDH; rl.mark(t); const k = t.toFixed(3); if (k !== tk) { tk = k; tx.concat(E).forEach((a, i) => { const f = clamp((t - a[3] * .9) / .12, 0, 1); all.put(i, a[0], a[1], .10, Math.max(.001, a[2] * (.25 + .75 * f) * (f > 0 ? 1 : 0))); }); all.done(); }
        V.forEach((m, i) => { m.visible = one && t > Math.max(tx[F.roots[i].a][3], tx[F.roots[i].b][3]) * .9; }); own && own.forEach((o, i) => o.forEach(m => { m.visible = t > tx[i][3] * .9; }));
        const hush = hd || s.lf < .5, kk = [q.wood, q.slips, hush].join(); sx.paint(kk, (c, W, H) => { c.fillStyle = '#F2F7FA'; c.fillRect(0, 0, W, H); const R = M.compareTrunks({ kind: q.wood, slips: q.slips, a: 0, b: 5 }), C = ['#E4574F', '#3E92E6', '#F0B83A', '#46A86A']; c.fillStyle = '#26303C'; c.font = '700 ' + H * .11 + 'px ' + A.SANS; c.textBaseline = 'middle'; c.fillText('trunk A', W * .03, H * .10); c.fillText('trunk B', W * .03, H * .92); if (hush) return; [R.a, R.b].forEach((r, i) => r.forEach((b, j) => { const X = W * (.03 + .94 * j / 48); c.fillStyle = C[b]; c.fillRect(X, H * (i ? .54 : .19), W * .94 / 48 - 3, H * .27); })); R.diff.forEach(j => { const X = W * (.03 + .94 * j / 48); c.fillStyle = '#26303C'; c.fillRect(X, H * .475, W * .94 / 48 - 3, H * .05); }); });
      };
    }, { id: 'forest', focus: [0, 0, .7], radius: 2.8, light: [-.55, -.8, .95], env: .75, frame: [[-2.2, -1.35, 0], [2.2, .9, 1.95]], frameN: [[-2.1, -1.35, 0], [2.15, .9, 1.95]], view: { theta: -PI / 2 + .03, phi: .24 } });
    G.draw(g, S, sc, {}); const lz = [LID[0], LID[1], .10 + S.lf * LIDH + .02]; if (!held) ring(g, S, lz, 'lid', { r: 13 }); const open = S.lf > .5;
    tags(g, S, [held ? null : { at: lz, r: 13, text: open ? 'the ground' : 'lift the ground', side: 'l', colour: GOLD }, held ? null : railHandle(S, g, G, S.tm, S.tm > .98 ? 'today' : S.tm < .02 ? 'one seed' : 'long ago', nar ? null : 'pull time back'), open ? { at: [SLAB.x + .5, -.5, .16], text: one ? 'one web of roots' : 'every tree has its own roots', side: 'b', colour: '#FFD98A' } : null, held || nar || S.lf < .5 ? null : { at: [1.62, -.80, .62], text: cmp.same + ' of 48 bars match', side: 't', colour: cmp.same === 48 ? GOOD : null }]);
    const seeds = one ? 1 : M.forest({ kind: 'seeds', near: 46 }).plants;
    K0.header(g, held ? (one ? 'An aspen forest in Utah, with about 47,000 trunks' : 'A wood of aspens that were sown') : !open ? 'Lift the ground off this forest' : one ? (S.tm < .02 ? 'It all began with one seed' : 'About ' + num(N.trunks) + ' trunks, one web of roots: one single plant') : 'Every trunk stands on roots of its own: each grew from its own seed', (one ? 'Pando, a quaking aspen · about 43 hectares' : 'the same kind of tree, grown from seed') + ' · a few trunks stand for many');
    void seeds;
  }

  /* ---------------- 5 · a field of potatoes, two halves ----------------
     240 plants, 20 across and 12 deep; a path down the middle. */
  const COLX = c => (c - 9.5) * .165 + (c > 9 ? .10 : -.10), ROWY = r => -.72 + r * .165, FXP = q => COLX(q.i % 20), FYP = q => ROWY(Math.floor(q.i / 20)), WXY = (F, l) => { let b = F.plants[0], d = 1e9; F.plants.forEach(q => { const e = Math.hypot(q.x - l.x, q.y - l.y) + (q.half === l.half ? 0 : 1e6); if (e < d) { d = e; b = q; } }); return b; }, DISH = [0, -1.12, .16], FALL = [0, .1, .42];
  const LOCKC = ['#E4574F', '#3E92E6', '#F0B83A', '#46A86A', '#9A6BD8', '#F28AB4', '#4FC3C8', '#A7824A', '#8C98A8', '#C6D84E'];
  function drawField(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, held = A.held(S), F = S.F, D = M.onDay(F, S.fd), asked = A.asked(S), told = asked !== 'ask' && asked !== 'run', end = S.fd >= S.dd - .3 && (S.leaf >= 1 || p.drop === 'none');
    const sc = G.scene(S, 'field', K => {
      const T = K.T; K.sky({ elevation: 36, azimuth: 222, clouds: .5, haze: .8, r: 40 }); K.terrain(26, 18, 90, 60, (u, v) => .5 * A.fbm(u * 6, v * 4, 3, 2) * sstep(.55, 1, v) - .03, (u, v) => { const k = A.fbm(u * 60, v * 40, 3, 5); return A.css(A.mix([104 + 34 * k, 138 + 34 * k, 66 + 18 * k], [150, 176, 168], sstep(.55, 1, v))); }, { at: [0, 4, 0], cast: false }); const w = []; for (let i = 0; i < 30; i++) w.push([(A.hash(i, 1, 6) - .5) * 22, 6.5 + 5 * A.hash(i, 2, 6), .1, 1.4 + 1.6 * A.hash(i, 3, 6), i % 5 ? 1 : 0]); A.grove(K, w); const rl = railOf(K, 'compare');
      [-1, 1].forEach(s => K.box([1.76, 2.16, .05], 'soil', { at: [s * .925, .19, .0], bevel: .01 })); K.box([.10, 2.2, .02], 'stone', { at: [0, .19, .012], bevel: .004, m: { color: '#CDBE9C' } });
      const V = Object.assign({}, A.VC, { side: T.DoubleSide, roughness: .7 }), pl = K.swarm(240, A.potatoGeo(T), 'matt', { m: V }), q = new T.Quaternion(), Z = new T.Vector3(0, 0, 1), lk = K.swarm(240, new T.TorusGeometry(.050, .012, 8, 20), 'gloss', { m: { color: '#FFFFFF', roughness: .3 }, cast: false }), flw = K.swarm(240, new T.SphereGeometry(1, 8, 6).scale(1, 1, .5), 'matt', { m: { color: '#F2EFFA' }, cast: false });
      const sg = [0, 1].map(i => { const o = K.group({ at: [i ? .95 : -.95, 1.36, 0] }); [-1, 1].forEach(s => K.rod([s * .36, 0, 0], [s * .36, 0, .42], .012, 'wood', { in: o })); A.plate(K, .86, .15, [[i ? 'GROWN FROM MIXED SEED' : 'COPIES OF ONE PLANT', .86, '#26303C']], { in: o, at: [0, -.014, .38], rot: UP, bg: '#F6F0E0' }); return o; }); void sg;
      const cr = [0, 1].map(i => { const o = K.group({ at: [i ? .98 : -.98, -1.12, 0] }); K.box([.50, .30, .02], 'wood', { in: o, at: [0, 0, .015], bevel: .004 }); [[.50, .016, 0, -.15], [.50, .016, 0, .15], [.016, .30, -.25, 0], [.016, .30, .25, 0]].forEach(c => K.box([c[0], c[1], .16], 'wood', { in: o, at: [c[2], c[3], .09], bevel: .003, m: { color: '#B9986A' } })); const s = K.swarm(170, new T.SphereGeometry(1, 12, 9).scale(1.35, 1, .9), 'matt', { in: o, m: { color: '#FFFFFF', roughness: .9 } }); for (let k = 0; k < 170; k++) s.tint(k, A.css(A.mix([206, 168, 112], [166, 126, 78], A.hash(k, 1, 3)))); return s; });
      const dish = K.group(); K.lathe([[0, 0], [.10, 0], [.115, .03], [.107, .03], [.09, .008], [0, .008]], 'ceramic', { at: [DISH[0], DISH[1], .06] }); K.cyl(.05, .06, 'wood', { at: [DISH[0], DISH[1], 0] }); const lf = [0, 1].map(i => { const m = K.mesh(A.leafGeo(T, { w: .62, bend: .3 }), 'matt', { in: dish, m: Object.assign({}, V, { color: '#7A5A2C' }) }); m.scale.setScalar(.17); return m; });
      let fk = '';
      return s => {
        const q2 = s.p, W = s.F, E = M.onDay(W, s.fd), hd = A.held(s), a = A.asked(s), show = a !== 'ask' && a !== 'run'; rl.mark(s.fd / Math.max(1, s.dd)); const k = [q2.fseed, q2.kindsN, q2.spacing, q2.years, q2.strength, q2.drop, E.state.join('').length, Math.round(s.fd * 2), show].join();
        if (k !== fk) { fk = k; W.plants.forEach((P, i) => { const st = E.state[i], x = FXP(P) + .02 * (A.hash(i, 1, 4) - .5), y = FYP(P) + .02 * (A.hash(i, 2, 4) - .5), dead = st === 'dead', sick = st === 'sick', gap = clamp(1.15 - q2.spacing * .3, .55, 1.08), sz = (.215 + .06 * A.hash(i, 3, 4)) * gap; q.setFromAxisAngle(Z, A.hash(i, 5, 4) * TAU); pl.at(i, x, y, .02, [sz, sz, dead ? sz * .28 : sick ? sz * .8 : sz * 1.1], q); const g0 = A.mix([118, 168, 74], [88, 142, 58], A.hash(i, 6, 4)); pl.tint(i, A.css(dead ? [54, 42, 34] : sick ? A.mix(g0, [140, 104, 48], .8) : P.half === 'mixed' ? A.mix(g0, [170, 190, 96], .5 * A.hash(P.lock, 7, 4)) : g0)); lk.at(i, x, y - .05, show ? .205 : -9, show ? .62 : .001); lk.tint(i, LOCKC[P.lock % LOCKC.length]); const fl = !dead && !sick && A.hash(i, 8, 4) > .55; flw.at(i, x + .02, y, fl ? .19 : -9, fl ? .012 : .001); }); pl.done(); lk.done(); flw.done(); }
        const u = s.leaf, seen = u < 1 && q2.drop !== 'none'; lf.forEach((m, i) => { const to = W.leaves[i], has = !!to || (q2.drop === 'both' ? true : i === 0); m.visible = seen && has; const near = to ? WXY(W, to) : { i: i ? 114 : 104 }, bx = FXP(near), by = FYP(near); m.position.set(lerp(DISH[0] - .06 + i * .06, bx, u), lerp(DISH[1], by, u), lerp(DISH[2] - .06, .22, u) + .5 * Math.sin(PI * u)); m.rotation.set(0, .4 * u, i * 2 + u * 4); });
        const fin = s.fd >= s.dd - .3; cr.forEach((c, i) => { const n = fin ? Math.min(170, Math.round((W.harvest[i ? 'mixed' : 'copies'].thisYear || 0) * 1.2)) : 0; for (let j = 0; j < n; j++) c.at(j, (A.hash(j, 1, 7 + i) - .5) * .42, (A.hash(j, 2, 7 + i) - .5) * .23, .04 + .020 * Math.floor(j / 30), .022); c.done(n); }); void hd;
      };
    }, { id: 'field', focus: [0, .1, .1], radius: 2.4, light: [-.6, -.6, .9], env: .75, frame: [[-1.95, -1.5, 0], [1.95, 1.4, .45]], view: { theta: -PI / 2 + .01, phi: .66 } });
    G.draw(g, S, sc, {}); const lfp = [lerp(DISH[0], FALL[0], S.leaf), lerp(DISH[1], FALL[1], S.leaf), lerp(DISH[2], FALL[2], S.leaf)]; if (!held && S.leaf < 1 && p.drop !== 'none') ring(g, S, lfp, 'leaf', { r: 13 });
    const c = D.count, al = { copies: 120 - 0, mixed: 120 }; void c; void al; const live = h => D.state.reduce((a, s, i) => a + (F.plants[i].half === h && s !== 'dead' && s !== 'sick' ? 1 : 0), 0), lc = live('copies'), lm = live('mixed');
    tags(g, S, [!held && S.leaf < 1 && p.drop !== 'none' ? { at: lfp, r: 13, text: 'drop the sick leaf', sub: nar ? null : { both: 'one into each half', copies: 'into the copies', mixed: 'into the mixed half' }[p.drop], side: 't', colour: GOLD } : null, !held && (S.leaf >= 1 || p.drop === 'none') ? railHandle(S, g, G, S.fd / Math.max(1, S.dd), S.fd < .3 ? 'let it spread' : end ? 'harvest' : 'day ' + f0(S.fd)) : null, S.fd > .3 && !held ? { at: [-.95, .5, .2], text: lc + ' of 120 healthy', side: 't', colour: lc >= lm ? GOOD : '#FFB0A8' } : null, S.fd > .3 && !held ? { at: [.95, .5, .2], text: lm + ' of 120 healthy', side: 't', colour: lm >= lc ? GOOD : '#FFB0A8' } : null]);
    const H = F.harvest;
    K0.header(g, held ? 'One field: left copies of the best plant, right plants grown from mixed seed' : p.drop !== 'none' && S.leaf < 1 ? 'One sick leaf can start it. Drop it in' : S.fd < .3 ? 'The leaf has landed. Let the days go by' : !end ? 'The brown spreads from plant to plant' : p.drop === 'none' ? 'A healthy year: the copies give ' + f0(H.copies.thisYear) + ' baskets, the mixed half ' + f0(H.mixed.thisYear) : lc + ' of 120 copies still stand, and ' + lm + ' of 120 mixed plants', told && end ? 'rings: the lock each plant has against this disease · the disease has one key' : 'potato plants, 120 in each half · how fast the disease spreads is an estimate');
  }

  /* ---------------- 6 · a family tree on a lawn ---------------- */
  const DGP = [[-1.72, 1.85], [-.62, 1.85], [.62, 1.85], [1.72, 1.85], [-1.17, .42], [1.17, .42], [-1.62, -1.05], [-.54, -1.05], [.54, -1.05], [1.62, -1.05]];
  function drawTree(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, held = A.held(S), C = S.C, Fm = M.FAMILIES[p.family], hid = Fm.hide || [];
    const sc = G.scene(S, 'tree', K => {
      K.sky({ elevation: 42, azimuth: 222, clouds: .3, haze: .7, r: 40 }); K.terrain(26, 18, 90, 60, (u, v) => .5 * A.fbm(u * 6, v * 4, 3, 2) * sstep(.55, 1, v) - .02, (u, v) => { const k = A.fbm(u * 60, v * 40, 3, 5); return A.css(A.mix([98 + 34 * k, 142 + 34 * k, 62 + 18 * k], [150, 178, 168], sstep(.55, 1, v))); }, { at: [0, 4, 0], cast: false }); const w = []; for (let i = 0; i < 26; i++) w.push([(A.hash(i, 1, 6) - .5) * 20, 6.5 + 5 * A.hash(i, 2, 6), .1, 1.6 + 1.6 * A.hash(i, 3, 6), i % 5 ? 1 : 0]); A.grove(K, w);
      const big = A.dogs(K, 6, false), pu = A.dogs(K, 4, true), lines = M.PARENTS.map((P, i) => P ? P.map(j => { const a = DGP[j], b = DGP[i], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return K.tube([[a[0], a[1] - .18, .03], [a[0], m[1], .03], [b[0], m[1] - .05, .03], [b[0], b[1] + .16, .03]], .014, 'glow', { m: { color: '#E9EEF5' }, cast: false }); }) : null), bd = K.swarm(20, new K.T.SphereGeometry(.052, 20, 14), 'gloss', { m: { color: '#FFFFFF', roughness: .2, clearcoat: 1 } }), run = K.swarm(24, .030, 'glow', { m: { color: '#FFFFFF' }, cast: false });
      DGP.forEach(q => { K.box([.32, .16, .03], 'wood', { at: [q[0], q[1] - .24, .03], rot: [.5, 0, 0], bevel: .006, m: { color: '#E8DCC0' } }); });
      return s => {
        const D = s.C.dogs, hd = A.held(s), hidden = M.FAMILIES[s.p.family].hide || []; D.forEach((d, i) => { const h9 = hidden.indexOf(i) >= 0, c = h9 ? (d.full ? (d.tags.join('') === 'bb' ? 'chocolate' : 'black') : 'none') : d.colour, y = DGP[i][1] + .06; if (i < 6) big.set(i, DGP[i][0] - .02, y, .0, .56, i === 1 || i === 3 || i === 5 ? PI : 0, c, { nose: c === 'chocolate' ? 'brown' : 'black' }); else pu.set(i - 6, DGP[i][0], y, .0, .44, (i % 2 ? PI : 0), c, { nose: c === 'chocolate' ? 'brown' : 'black' }); const t = s.tags[i]; [0, 1].forEach(k => { const b = t && t[k]; bd.at(i * 2 + k, DGP[i][0] + (k ? .065 : -.065), DGP[i][1] - .265, .075, b ? 1 : .55); bd.tint(i * 2 + k, b === 'B' ? '#26242A' : b === 'b' ? '#A2602E' : '#C9CFD8'); }); }); big.done(); pu.done(); bd.done();
        const B = s.C.branches; let m = 0; lines.forEach((l, i) => { if (!l) return; const b = B.find(q => q.child === i), st = b ? b.state : 'open', col = hd ? '#E9EEF5' : st === 'false' ? '#FF6A5A' : st === 'true' ? '#7CF0B0' : '#E9EEF5'; l.forEach((q, k) => { q.material.color.set(col); const t = s.tags[i], good = col === '#7CF0B0'; if (good && t) { const u = (s.t1 * .4 + k * .5) % 1, a = DGP[M.PARENTS[i][k]], c = DGP[i], my = (a[1] + c[1]) / 2; run.at(m, u < .35 ? a[0] : u < .65 ? lerp(a[0], c[0], (u - .35) / .3) : c[0], u < .35 ? lerp(a[1] - .18, my, u / .35) : u < .65 ? my : lerp(my, c[1] + .16, (u - .65) / .35), .06, 1); run.tint(m, t[k] === 'b' ? '#C8783A' : '#4A4652'); m++; } }); }); run.done(m);
      };
    }, { id: 'tree', focus: [0, .2, .2], radius: 2.4, light: [-.5, -.75, .95], env: .8, frame: [[-2.0, -1.45, 0], [2.0, 2.0, .62]], view: { theta: -PI / 2 + .01, phi: .60 } });
    G.draw(g, S, sc, {}); const giv = Fm.given || []; if (!held) DGP.forEach((q, i) => { if (giv.indexOf(i) < 0) ring(g, S, [q[0], q[1] - .27, .08], 'dog' + i, { r: i === 4 || i === 5 ? 13 : 10 }); });
    const bad = C.branches.find(b => b.state === 'false') || (C.dogs.find(d => !d.ok) ? { why: 'colour', child: C.dogs.find(d => !d.ok).i, gap: [] } : null), six = familyDone(S), who = i => M.WHO[i], T = i => { const t = S.tags[i]; return t ? t.map(b => b === 'B' ? 'black' : 'brown').join(' + ') : null; }, n = S.tags.filter(Boolean).length;
    tags(g, S, [4, 5].map(i => ({ at: [DGP[i][0], DGP[i][1] - .30, .08], r: 13, text: held ? who(i) : T(i) || who(i) + ': tap for genes', sub: held || !T(i) ? null : who(i), side: i === 4 ? 'l' : 'r', colour: held || T(i) ? null : GOLD })).concat(nar ? [] : [6, 7, 8, 9].map(i => ({ at: [DGP[i][0], DGP[i][1] - .30, .08], r: 10, text: T(i) || who(i), sub: hid.indexOf(i) >= 0 && !T(i) ? 'colour unknown' : null, side: 'b' }))));
    const car = M.carriers(p.family), bn = b => b === 'B' ? 'black' : 'brown';
    K0.header(g, held ? 'Three generations of Labradors' : bad ? (bad.why === 'colour' ? 'Those two genes would not make ' + who(bad.child) + ' ' + (C.dogs[bad.child].colour === 'chocolate' ? 'brown' : 'black') : who(bad.child)[0].toUpperCase() + who(bad.child).slice(1) + ' needs a ' + bn(bad.gap[0].bead) + ' gene from the ' + bad.gap[0].who + ', who has none to give') : six ? 'Every pup can be made. ' + (car.answer === 'Both' ? 'Both parents carried a hidden brown gene' : car.father ? 'Only the father carried a hidden brown gene' : car.mother ? 'Only the mother carried a hidden brown gene' : 'Neither parent carried a hidden brown gene') : n < 1 ? 'Tap under a dog to hang its two genes' : 'Give every pup one gene from each parent', 'black bead: gene for black · brown bead: gene for brown (chocolate) · a dog is brown only with two brown genes');
  }

  /* ---------------- 7 · a square bed and a hundred pots ---------------- */
  const POT = (i, j) => [(i - 4.5) * .205 - .95, -.98 + (9 - j) * .185], BDP = { x: 1.02, y: .12, w: .86 };
  function drawSquare(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, held = A.held(S), Q = S.Q, B = S.B, sq = M.square(crossP(p)), seedT = p.trait !== 'height', n = Math.round(S.sown), full = n >= 100, ex = Q.pots.slice(0, n).filter(q => q.yes === Q.want).length;
    const sc = G.scene(S, ['sq', p.perPot, p.bed > 300 ? 2 : 1].join('|'), K => {
      const T = K.T; D3().backdrop(K, { top: '#8FA3AF', mid: '#8FA3AF', low: '#70848F' }); K.lab({ w: 4.3, d: 3.0, top: 'wood', room: .85, at: [0, -.08, 0] }); const P = Q.per || p.perPot;
      /* pots */
      const pt = K.swarm(100, new T.CylinderGeometry(.078, .058, .10, 18, 1, true).rotateX(PI / 2).translate(0, 0, .05), 'matt', { m: { color: '#C06A42', roughness: .85, side: T.DoubleSide } }), so = K.swarm(100, new T.CircleGeometry(.074, 18).translate(0, 0, .088), 'soil', {}); for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) { const a = POT(i, j); pt.at(i + j * 10, a[0], a[1], .0, 1); so.at(i + j * 10, a[0], a[1], 0, 1); } pt.done(); so.done(); const ring = K.swarm(100, new T.TorusGeometry(.086, .009, 8, 26).translate(0, 0, .10), 'glow', { m: { color: '#7CF0B0' }, cast: false });
      const mx = 100 * p.perPot + 1000, pl = K.swarm(mx, (() => { const G1 = [new T.CylinderGeometry(.020, .030, 1, 5).rotateX(PI / 2).translate(0, 0, .5).toNonIndexed()]; for (let k = 0; k < 7; k++) { const h = new T.CircleGeometry(.14, 5).scale(1.4, 1, 1).translate(.16, 0, 0); h.rotateY(-.5); h.rotateZ(k * 2.4); h.translate(0, 0, .28 + k * .115); G1.push(h.toNonIndexed()); } const m = T.mergeGeometries(G1); m.computeVertexNormals(); return m; })(), 'matt', { m: { color: '#FFFFFF', side: T.DoubleSide, roughness: .75 } }), pea = K.swarm(mx, new T.IcosahedronGeometry(1, 2), 'matt', { m: { color: '#FFFFFF', roughness: .5 } });
      /* the bed: four quarters, the parents' tiles along two sides */
      const b = K.group({ at: [BDP.x, BDP.y, 0] }), W = BDP.w; K.box([W * 2 + .08, W * 2 + .08, .10], 'wood', { in: b, at: [0, 0, .04], bevel: .01, m: { color: '#A9825A' } }); K.box([W * 2, W * 2, .02], 'soil', { in: b, at: [0, 0, .092], bevel: 0 }); [[.02, W * 2], [W * 2, .02]].forEach(q => K.box([q[0], q[1], .05], 'wood', { in: b, at: [0, 0, .105], bevel: .003 })); const ts = ['m1', 'm2', 'f1', 'f2'].map((k, i) => { const at = i < 2 ? [(i ? .5 : -.5) * W, W + .17, .40] : [-W - .17, (i === 2 ? .5 : -.5) * W, .12]; const up = i < 2, rt = up ? [1.0, 0, 0] : [.35, 0, 0]; K.box([.28, .24, .04], 'ceramic', { in: b, at: [at[0], at[1], at[2] - .03], rot: rt, bevel: .012, m: { color: up ? '#F0A070' : '#7FB4EC' } }); if (up) K.rod([at[0], at[1] + .03, 0], [at[0], at[1] + .03, at[2] - .05], .012, 'steel', { in: b }); return K.screen(.24, .20, { in: b, at: [at[0], at[1] - (up ? .019 : .008), at[2] - .03 + (up ? .012 : .0205)], rot: rt, px: 260, lit: false }); }), ql = [0, 1, 2, 3].map(k => K.screen(.22, .11, { in: b, at: [((k % 2) - .5) * W, (.5 - Math.floor(k / 2)) * W - W * .42, .122], px: 260, lit: false }));
      return s => {
        const q = s.p, m = Math.round(s.sown), Qn = s.Q, Bn = s.B, gr = s.grown, hd = A.held(s), sd = q.trait !== 'height'; let k = 0, u = 0; const put = (x, y, z, yes, sz, i, f) => { if (sd) { pea.at(u, x, y, z + sz * .35, sz * .34); pea.tint(u, yes ? '#C9C46A' : '#9DB25A'); u++; } else { const h = (yes ? 1 : .24) * sz * (.88 + .24 * A.hash(i, 1, 5)) * f; pl.at(k, x, y, z, [sz * .62, sz * .62, Math.max(.001, h)]); pl.tint(k, A.css(A.mix(yes ? [122, 178, 78] : [70, 128, 60], yes ? [150, 196, 96] : [92, 146, 70], A.hash(i, 2, 5)))); k++; } };
        for (let i = 0; i < 100; i++) { const a = POT(i % 10, Math.floor(i / 10)), on = i < m, pn = Qn.pots[i]; if (on) pn.seeds.forEach((e, j) => { const w = j * 2.39996, r = pn.seeds.length < 2 ? 0 : .044 * Math.sqrt((j + .5) / pn.seeds.length) * 1.2; put(a[0] + r * Math.cos(w), a[1] + r * Math.sin(w), .09, e.yes, .19, i * 16 + j, clamp(gr * 1.3 - .3 * A.hash(i, j, 4), .02, 1)); }); const hit = on && gr > .9 && pn.yes === Qn.want; ring.at(i, a[0], a[1], hit && !hd ? 0 : -9, hit ? 1 : .001); } ring.done();
        if (m > 0) Bn.seeds.forEach((e, i) => { const c = e.cell, x = BDP.x + ((c % 2) - .5) * W + (e.u - .5) * W * .88, y = BDP.y + (.5 - Math.floor(c / 2)) * W + (e.v - .5) * W * .80 - .02; put(x, y, .10, e.yes, Bn.seeds.length > 300 ? .22 : .30, i + 9000, clamp(gr * 1.3 - .3 * A.hash(i, 9, 4), .02, 1)); }); pl.done(k); pea.done(u);
        ['m1', 'm2', 'f1', 'f2'].forEach((key, i) => { const v = sd ? (q[key] === 'T' ? 'R' : 'r') : q[key]; ts[i].paint(v + (i < 2), (x, w2, H) => { x.fillStyle = i < 2 ? '#FBE3D2' : '#DCEBFA'; x.fillRect(0, 0, w2, H); x.fillStyle = '#26303C'; x.font = '700 ' + H * .86 + 'px ' + A.SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(v, w2 / 2, H * .54); }); }); const X = M.square(crossP(q)); X.cells.forEach((c, i) => { const v = sd ? c.pair.replace(/T/g, 'R').replace(/t/g, 'r') : c.pair; ql[i].paint(v + c.shows + hd, (x, w2, H) => { x.fillStyle = '#F6F0E0'; x.fillRect(0, 0, w2, H); x.fillStyle = '#26303C'; x.font = '700 ' + H * .78 + 'px ' + A.SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(v, w2 / 2, H * .54); }); });
      };
    }, { id: 'square', focus: [0, 0, .1], radius: 2.4, light: [-.5, -.7, .95], env: .8, frame: [[-2.0, -1.18, 0], [2.0, 1.1, .5]], view: { theta: -PI / 2 + .01, phi: .66 } });
    G.draw(g, S, sc, {}); const W = BDP.w, TL = { m1: [BDP.x - .5 * W, BDP.y + W + .13, .50], m2: [BDP.x + .5 * W, BDP.y + W + .13, .50], f1: [BDP.x - W - .17, BDP.y + .5 * W, .13], f2: [BDP.x - W - .17, BDP.y - .5 * W, .13] }; if (!held) Object.keys(TL).forEach(k => ring(g, S, TL[k], k, { r: 11 }));
    const a0 = POT(0, 9)[0] - .05, a1 = POT(9, 0)[0] + .05, sy = POT(0, 9)[1] - .16, sh = [lerp(a0, a1, S.sown / 100), sy, .05]; if (!held) ring(g, S, sh, 'sow', { r: 13 }); const nm = sq.names || ['tall', 'short'], y = nm[0], by = B.yes, bt = B.yes + B.no;
    tags(g, S, [held ? null : { at: sh, r: 13, text: n < 1 ? 'sow the pots' : n < 100 ? n + ' pots sown' : 'all sown', side: 'b', colour: GOLD }, { at: [TL.m1[0] + .5 * W, TL.m1[1] + .05, .52], text: 'the mother’s two genes', side: 't', colour: HOT }, nar ? null : { at: [TL.f1[0], TL.f1[1] - .5 * W, .13], text: 'the father’s two', side: 'l', colour: COOL }, full && S.grown > .95 && !held ? { at: [BDP.x + W, BDP.y - .2, .3], text: by + ' of ' + bt + ' ' + y, sub: f0(by / Math.max(1, bt) * 100) + ' %', side: 'r', colour: GOOD } : null]);
    const sh4 = sq.yes;
    K0.header(g, held ? 'A Punnett square as a garden bed, and a hundred empty pots' : n < 1 ? 'The square says ' + sh4 + ' of 4 ' + y + '. Sow the pots and see' : !full || S.grown < .95 ? n + ' pots with ' + p.perPot + (p.perPot > 1 ? ' seeds' : ' seed') + ' each' : bedAsk(p) ? 'The big bed has ' + num0(by) + ' ' + y + ' plants of 1,000. The square says ' + num0(sq.yes * 250) : p.perPot === 4 ? ex + ' of 100 pots have exactly 3 ' + y + ' plants. The big bed has ' + f0(by / bt * 100) + ' % ' + y : 'In the pots ' + f0(Q.total * 100) + ' % came up ' + y + ', in the big bed ' + f0(by / bt * 100) + ' %', 'green ring: a pot with exactly ' + Q.want + ' ' + y + ' · every seed lands in a quarter by chance · T ' + 'tall, t short');
    void seedT;
  }

  /* ============================================================
     GRAPHS
     ============================================================ */
  function waiting(g, words) { const c = g.ctx; c.clearRect(0, 0, g.w, g.h); c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#A9B6D3'; c.font = '500 13px "IBM Plex Sans",sans-serif'; c.fillText(words || 'This graph appears with your result.', g.w / 2, g.h / 2, g.w - 20); c.restore(); }
  const late = S => { const A = A3(), a = A ? A.asked(S) : 'off'; return a === 'ask' || a === 'run' || (A && A.stepped(S)); }, asking = S => !!A3() && A3().held(S);
  const C2 = {}, keep = (k, f) => { if (!C2[k]) { const ks = Object.keys(C2); if (ks.length > 40) delete C2[ks[0]]; C2[k] = f(); } return C2[k]; };
  const DOGC = { black: '#8A8F9C', chocolate: '#B87848', yellow: '#F2D48A' };
  function plot1(S, g) {
    const p = S.p, K = kit(); if (asking(S)) { waiting(g); return; }
    if (p.setup === 'genes') { const n = Math.floor(S.now), D = keep('h' + p.b1 + p.b2, () => Array.from({ length: 71 }, (_, d) => [d, M.genes(beadsOf(p, d)).height])), Kk = K.plotKey(g, [{ c: '#FFB98A', label: 'this pea' }]), P = g.Plot({ xmin: 0, xmax: 70, ymin: 0, ymax: 2.2, pad: { t: Kk.t }, xlabel: 'days since sowing', ylabel: 'height, m', xfmt: f0, yfmt: f1 }).frame(); P.clip(() => { P.line(D.slice(0, n + 1), '#FFB98A', 2.6); P.dot(n, D[n][1], 5, '#FFB98A', '#0B0F18'); }); Kk.draw(P); return; }
    if (p.setup === 'sexual') { const c = Math.max(1, Math.round(S.cnt)), D = keep('w' + [p.n, p.alike, p.swap].join(), () => [1, 2, 3, 5, 10, 20, 40, 70, 128, 200, 300, 500, 1000].map(q => [Math.log10(q), grainsOf(p, q).different])), Kk = K.plotKey(g, [{ c: '#F7E7B0', label: 'different kinds of grain made' }]), P = g.Plot({ xmin: 0, xmax: 3, ymin: 0, ymax: Math.max(4, Math.min(1000, Math.max(...D.map(q => q[1])))) * 1.12, pad: { t: Kk.t }, xlabel: 'grains made', ylabel: 'different kinds', xticks: [0, 1, 2, 3], xfmt: v => String(Math.round(Math.pow(10, v))), yfmt: f0 }).frame(); P.clip(() => { const x = Math.log10(c), D2 = D.filter(q => q[0] <= x); P.line(D2.concat([[x, grainsOf(p, c).different]]), '#F7E7B0', 2.6); P.dot(x, grainsOf(p, c).different, 5, '#FFFFFF', '#0B0F18'); }); Kk.draw(P); return; }
    if (p.setup === 'resemble') { const up = Math.round(S.lifted), C = ['black', 'chocolate', 'yellow'], N = C.map(c => S.L.pups.slice(0, up).filter(q => q.colour === c).length), Kk = K.plotKey(g, [{ c: '#C9D4EA', label: 'pups lifted so far' }]), P = g.Plot({ xmin: .4, xmax: 3.6, ymin: 0, ymax: Math.max(4, p.litterN), pad: { t: Kk.t }, xlabel: 'colour', ylabel: 'pups', xticks: [1, 2, 3], xfmt: v => C[Math.round(v) - 1] || '', yfmt: f0 }).frame(); P.clip(() => N.forEach((n, i) => P.bar(i + 1, n, .32, 0, DOGC[C[i]]))); Kk.draw(P); return; }
    if (p.setup === 'asexual') { const D = keep('trk', () => Array.from({ length: 41 }, (_, i) => [i / 40 * 100, M.trunksAt(i / 40).trunks / 1000])), Kk = K.plotKey(g, [{ c: '#F6C54A', label: p.wood === 'one' ? 'trunks of the one plant' : 'trunks in the great forest' }]), P = g.Plot({ xmin: 0, xmax: 100, ymin: 0, ymax: 50, pad: { t: Kk.t }, xlabel: 'its life so far, %', ylabel: 'thousands of trunks', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.line(D, '#F6C54A', 2.6); P.dot(S.tm * 100, M.trunksAt(S.tm).trunks / 1000, 6, '#FFFFFF', '#0B0F18'); }); Kk.draw(P); return; }
    if (p.setup === 'compare') { const F = S.F, D = keep('f' + JSON.stringify(fieldP(p)), () => Array.from({ length: Math.round(S.dd) + 1 }, (_, d) => { const E = M.onDay(F, d).state; return [d, ...['copies', 'mixed'].map(h => E.reduce((a, s, i) => a + (F.plants[i].half === h && s !== 'dead' && s !== 'sick' ? 1 : 0), 0))]; })), n = Math.floor(S.fd), Kk = K.plotKey(g, [{ c: '#FFB98A', label: 'copies' }, { c: '#7CF0B0', label: 'mixed' }]), P = g.Plot({ xmin: 0, xmax: Math.max(1, D.length - 1), ymin: 0, ymax: 130, pad: { t: Kk.t }, xlabel: 'days since the leaf fell', ylabel: 'healthy plants, of 120', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => [1, 2].forEach(k => P.line(D.slice(0, n + 1).map(q => [q[0], q[k]]), k > 1 ? '#7CF0B0' : '#FFB98A', 2.6))); Kk.draw(P); return; }
    if (p.setup === 'diagrams') { const N = Math.max(4, p.more), X = M.morePups({ family: p.family, n: 20 }), Kk = K.plotKey(g, [{ c: DOGC.black, label: 'black' }, { c: DOGC.chocolate, label: 'brown' }], 'more pups of the same two parents'); if (late(S)) { waiting(g); return; } const P = g.Plot({ xmin: 0, xmax: 20, ymin: 0, ymax: 20, pad: { t: Kk.t }, xlabel: 'pups born', ylabel: 'pups of each colour', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => ['black', 'chocolate'].forEach(c => { let n = 0; const o = [[0, 0]]; X.pups.slice(0, N).forEach((q, i) => { if (q.colour === c) n++; o.push([i + 1, n]); }); P.line(o, DOGC[c], 2.6); })); Kk.draw(P); return; }
    const Q = S.Q, n = Math.round(S.sown), T = Array(p.perPot + 1).fill(0); Q.pots.slice(0, n).forEach(q => T[q.yes]++); const nm = M.square(crossP(p)).names, Kk = K.plotKey(g, [{ c: '#7CF0B0', label: 'pots, of ' + n + ' sown' }]), P = g.Plot({ xmin: -.6, xmax: p.perPot + .6, ymin: 0, ymax: Math.max(10, ...T) * 1.15, pad: { t: Kk.t }, xlabel: nm[0] + ' plants in a pot', ylabel: 'pots', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { if (S.grown > .9) T.forEach((v, i) => P.bar(i, v, .38, 0, i === Q.want ? '#7CF0B0' : '#8FC8FF')); }); Kk.draw(P);
  }
  function plot2(S, g) {
    const p = S.p, K = kit(); if (late(S)) { waiting(g); return; }
    if (p.setup === 'genes') { const X = [['T', 'T'], ['T', 't'], ['t', 't']], Kk = K.plotKey(g, [{ c: '#B07AE8', label: 'stretch signal made' }, { c: '#FFD66B', label: 'enough for a tall plant' }]), P = g.Plot({ xmin: .4, xmax: 3.6, ymin: 0, ymax: 220, pad: { t: Kk.t }, xlabel: 'the two genes', ylabel: 'signal', xticks: [1, 2, 3], xfmt: v => ['two tall', 'one of each', 'two short'][Math.round(v) - 1] || '', yfmt: f0 }).frame(), nd = M.genes({ b1: 'T', b2: 'T' }).need; P.clip(() => { X.forEach((q, i) => P.bar(i + 1, M.genes({ b1: q[0], b2: q[1] }).total, .32, 0, '#B07AE8')); P.hline(nd, '#FFD66B', [5, 4]); }); Kk.draw(P); return; }
    if (p.setup === 'sexual') { const Kk = K.plotKey(g, [{ c: '#7CF0B0', label: 'kinds of grain' }, { c: '#FFFFFF', dot: true, label: 'your cell' }], 'each new pair doubles the number'), P = g.Plot({ xmin: .4, xmax: 7.6, ymin: 0, ymax: 140, pad: { t: Kk.t }, xlabel: 'pairs of rods', ylabel: 'kinds of grain', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { for (let i = 1; i <= 7; i++) P.bar(i, Math.pow(2, i), .32, 0, '#7CF0B0'); P.dot(p.n, p.alike ? 1 : Math.pow(2, p.n), 6, '#FFFFFF', '#0B0F18'); }); Kk.draw(P); return; }
    if (p.setup === 'resemble') { const can = M.canBe('hidden', p.father), C = ['black', 'chocolate', 'yellow'], Kk = K.plotKey(g, [{ c: '#C9D4EA', label: 'chance for each pup' }]), P = g.Plot({ xmin: .4, xmax: 3.6, ymin: 0, ymax: 105, pad: { t: Kk.t }, xlabel: 'colour', ylabel: 'pups of 100', xticks: [1, 2, 3], xfmt: v => C[Math.round(v) - 1] || '', yfmt: f0 }).frame(); P.clip(() => C.forEach((c, i) => P.bar(i + 1, (can.share[c] || 0) * 100, .32, 0, DOGC[c]))); Kk.draw(P); return; }
    if (p.setup === 'asexual') { const R = ['one', 'seeds'].map(k => { const o = Array(10).fill(0); for (let b = 1; b < 25; b++) { const m = M.compareTrunks({ kind: k, slips: p.slips, a: 0, b }).same; o[Math.min(9, Math.floor(m / 48 * 10))]++; } return o; }), Kk = K.plotKey(g, [{ c: '#F6C54A', label: 'the one-plant forest' }, { c: '#8FC8FF', label: 'the wood from seeds' }], 'trunk A against 24 others'), P = g.Plot({ xmin: 0, xmax: 100, ymin: 0, ymax: 26, pad: { t: Kk.t }, xlabel: 'bars that match, %', ylabel: 'trunks', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => R.forEach((o, k) => o.forEach((v, i) => { if (v) P.bar(i * 10 + 5 + (k ? 1.8 : -1.8), v, 1.6, 0, k ? '#8FC8FF' : '#F6C54A'); }))); Kk.draw(P); return; }
    if (p.setup === 'compare') { const D = keep('k' + [p.strength, p.spacing, p.drop].join(), () => [1, 2, 4, 7, 10, 15, 20].map(k => [k, M.answerField(Object.assign(fieldP(p), { kinds: k }), 8).meanAlive.mixed])), Kk = K.plotKey(g, [{ c: '#7CF0B0', label: 'mixed plants alive at harvest, on average' }]), P = g.Plot({ xmin: 0, xmax: 20, ymin: 0, ymax: 130, pad: { t: Kk.t }, xlabel: 'kinds of lock in the mixed half', ylabel: 'plants alive, of 120', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.line(D, '#7CF0B0', 2.6); const y = D.reduce((a, q) => Math.abs(q[0] - p.kindsN) < Math.abs(a[0] - p.kindsN) ? q : a); P.dot(p.kindsN, y[1], 6, '#FFFFFF', '#0B0F18'); }); Kk.draw(P); return; }
    if (p.setup === 'diagrams') { const T = M.FAMILIES[p.family].true, X = M.square({ mother: T[5].replace(/B/g, 'T').replace(/b/g, 't'), father: T[4].replace(/B/g, 'T').replace(/b/g, 't'), trait: 'height' }), Kk = K.plotKey(g, [{ c: DOGC.black, label: 'black' }, { c: DOGC.chocolate, label: 'brown' }], 'what these two parents can give'), P = g.Plot({ xmin: .4, xmax: 2.6, ymin: 0, ymax: 105, pad: { t: Kk.t }, xlabel: 'colour of a pup', ylabel: 'of 100 pups', xticks: [1, 2], xfmt: v => v < 1.5 ? 'black' : 'brown', yfmt: f0 }).frame(); P.clip(() => { P.bar(1, X.share * 100, .32, 0, DOGC.black); P.bar(2, 100 - X.share * 100, .32, 0, DOGC.chocolate); }); Kk.draw(P); return; }
    const X = keep('b' + [p.m1, p.m2, p.f1, p.f2, p.trait, p.pseed].join(), () => [4, 8, 16, 32, 64, 125, 250, 500, 1000].map(n => { const b = M.bed(Object.assign(crossP(p), { n, seed: p.pseed })); return [Math.log10(n), b.yes / Math.max(1, b.yes + b.no) * 100]; })), sh = M.square(crossP(p)).share * 100, Kk = K.plotKey(g, [{ c: '#7CF0B0', label: 'what really came up' }, { c: '#FFD66B', label: 'what the square says' }]), P = g.Plot({ xmin: .5, xmax: 3.05, ymin: 0, ymax: 108, pad: { t: Kk.t }, xlabel: 'seeds in the bed', ylabel: '% ' + M.square(crossP(p)).names[0], xticks: [1, 2, 3], xfmt: v => String(Math.round(Math.pow(10, v))), yfmt: f0 }).frame(); P.clip(() => { P.hline(sh, '#FFD66B', [5, 4]); P.line(X, '#7CF0B0', 2.6); X.forEach(q => P.dot(q[0], q[1], 3, '#7CF0B0', '#0B0F18')); }); Kk.draw(P);
  }

  /* ============================================================
     READOUTS AND WORDS
     ============================================================ */
  function readouts(S) {
    const p = S.p, held = asking(S), q = (label, value, unit, hint, flag) => held ? { label, value: '?', unit: '', hint: '' } : { label, value, unit, hint, flag };
    if (p.setup === 'genes') { const Q = M.genes(beadsOf(p, S.now)); return [{ label: 'Day', value: f0(S.now), unit: '' }, { label: 'The two genes', value: [p.b1, p.b2].map(b => b === 'T' ? 'tall' : 'short').join(' and '), unit: '' }, q('Stretch signal made', f0(Q.signal[0]) + ' + ' + f0(Q.signal[1]), '', Q.enough ? 'more than the ' + f0(Q.need) + ' it needs' : 'less than the ' + f0(Q.need) + ' it needs'), q('Height', f2(Q.height), 'm', '', 'accent')]; }
    if (p.setup === 'sexual') { const c = Math.round(S.cnt), Kd = M.kinds(sexP(p)), W = c > 0 ? grainsOf(p, c) : null, lt = late(S) && S.open < .9; return [{ label: 'Pairs of rods', value: f0(p.n), unit: '' }, { label: 'Grains made', value: num(Math.max(c, S.deals.length)), unit: '' }, q('Different kinds so far', c > 0 && !lt ? num(p.swap ? c : W.different) : '—', '', '', 'accent'), q('Kinds that can be', lt ? '—' : p.swap ? 'far more than ' + num(Kd.grains) : num(Kd.grains), '', lt ? 'after your test' : '2 for each pair', 'accent'), q('Kinds of seed, with an egg of another plant', lt ? '—' : num(Kd.seeds), '', lt ? '' : f0(Kd.grains) + ' × ' + f0(Kd.grains))]; }
    if (p.setup === 'resemble') { const up = Math.round(S.lifted), P = S.L.pups, m = up > 1 ? M.match(P[0], P[1]) : null; return [{ label: 'Pups lifted', value: up + ' of ' + p.litterN, unit: '' }].concat(['black', 'chocolate', 'yellow'].map(c => q({ black: 'Black', chocolate: 'Brown', yellow: 'Yellow' }[c], String(P.slice(0, up).filter(x => x.colour === c).length), ''))).concat([q('Pups 1 and 2 share', m ? f0(m.mother + m.father) : '—', m ? 'of 16 pieces' : '', 'they each have 8 from the mother, 8 from the father', 'accent')]); }
    if (p.setup === 'asexual') { const N = M.trunksAt(S.tm), c = M.compareTrunks({ kind: p.wood, slips: p.slips, a: 0, b: 5 }); return [q('Trunks', p.wood === 'one' ? 'about ' + num(N.trunks) : '90 near ones', '', p.wood === 'one' ? 'an estimate, not a count' : ''), q('Seeds it took', S.lf > .5 ? (p.wood === 'one' ? '1' : 'one for each') : '—', '', S.lf > .5 ? '' : 'lift the ground', 'accent'), q('Ground it covers', p.wood === 'one' ? f1(N.hectares) : '—', p.wood === 'one' ? 'hectares' : ''), q('Bars that match, trunks A and B', S.lf > .5 ? String(c.same) : '—', S.lf > .5 ? 'of 48' : '', '', 'accent')]; }
    if (p.setup === 'compare') { const F = S.F, D = M.onDay(F, S.fd), live = h => D.state.reduce((a, s, i) => a + (F.plants[i].half === h && s !== 'dead' && s !== 'sick' ? 1 : 0), 0), end = S.fd >= S.dd - .3, H = F.harvest; return [{ label: 'Day', value: f0(S.fd), unit: 'of ' + f0(S.dd) }, q('Healthy copies', String(live('copies')), 'of 120', '', 'accent'), q('Healthy mixed plants', String(live('mixed')), 'of 120', '', 'accent'), q('This harvest', end ? f0(H.copies.thisYear) + ' and ' + f0(H.mixed.thisYear) : '—', end ? 'baskets' : '')].concat(p.years > 0 ? [q('All years together', end ? f0(H.copies.all) + ' and ' + f0(H.mixed.all) : '—', end ? 'baskets' : '', f0(p.years) + ' healthy years before')] : []); }
    if (p.setup === 'diagrams') { const n = S.tags.filter(Boolean).length, X = M.morePups({ family: p.family, n: p.more }); return [{ label: 'Dogs with their genes hung', value: n + ' of 10', unit: '' }, q('Branches that run', String(S.C.branches.filter(b => b.state === 'true').length), 'of 6', '', 'accent'), q('Branches that cannot be', String(S.C.branches.filter(b => b.state === 'false').length), '')].concat(p.more > 0 && !late(S) ? [q('More pups', p.more + ', ' + X.chocolate + ' brown', '')] : []); }
    const n = Math.round(S.sown), up = S.grown > .9, ex = S.Q.pots.slice(0, n).filter(x => x.yes === S.Q.want).length, X = M.square(crossP(p)); return [q('The square says', X.yes + ' of 4', X.names[0]), { label: 'Pots sown', value: String(n), unit: 'of 100' }, q('Pots with exactly ' + S.Q.want + ' ' + X.names[0], up ? String(ex) : '—', '', p.perPot + (p.perPot > 1 ? ' seeds' : ' seed') + ' in each', 'accent'), q('Big bed', up ? S.B.yes + ' of ' + (S.B.yes + S.B.no) : '—', up ? X.names[0] : '', up ? f0(S.B.yes / Math.max(1, S.B.yes + S.B.no) * 100) + ' %' : '', 'accent')];
  }
  const PLAIN = {
    genes: 'a gene is an instruction for making something. This one makes the stretch signal, and one working copy makes enough.',
    sexual: 'kinds of grain = 2 × 2 × 2 …, once for each pair of rods.',
    resemble: 'each pup = half of its mother’s genes + half of its father’s. Which half is a new deal every time.',
    asexual: 'one parent, copies: a root sends up a new trunk with the very same genes.',
    compare: 'copies share every strength and every weakness. A mixture has some plants the disease cannot get into.',
    diagrams: 'a dog has two genes for this. It gets one from each parent, and gives one to each pup.',
    punnett: 'the square shows what can happen and how often on average. It does not say what the next seed will be.' };
  /* the numbers in the equation wait for the result */
  const GENERAL = { genes: 'signal = what the first gene makes + what the second one makes', compare: 'plants the disease can open ≈ plants ÷ kinds of lock', punnett: 'chance = quarters that show it ÷ 4' };
  function equation(S) { return late(S) && GENERAL[S.p.setup] ? GENERAL[S.p.setup] : equationNow(S); }
  function equationNow(S) {
    const p = S.p;
    if (p.setup === 'genes') { const Q = M.genes(beadsOf(p, S.now)); return 'signal = ' + f0(Q.signal[0]) + ' + ' + f0(Q.signal[1]) + ' = ' + f0(Q.total) + '; needed: ' + f0(Q.need); }
    if (p.setup === 'sexual') return late(S) && S.open < .9 ? 'kinds = 2 × 2 × …, once for each pair' : p.alike ? 'both rods alike: 1 kind only' : '2<sup>' + p.n + '</sup> = ' + num(Math.pow(2, p.n)) + ' kinds of grain; with the egg ' + num(Math.pow(2, p.n)) + ' × ' + num(Math.pow(2, p.n)) + ' = ' + num(Math.pow(4, p.n));
    if (p.setup === 'resemble') return 'pup = ½ mother + ½ father';
    if (p.setup === 'asexual') return 'copy of a strand = the same letters in the same order';
    if (p.setup === 'compare') return 'plants the disease can open ≈ 120 ÷ kinds of lock = 120 ÷ ' + f0(p.kindsN) + ' = ' + f0(120 / Math.max(1, p.kindsN));
    if (p.setup === 'diagrams') return 'brown + brown → brown; black + brown → black; black + black → black';
    const X = M.square(crossP(p)); return 'chance = ' + X.yes + ' ÷ 4 = ' + f0(X.share * 100) + ' %' + (p.perPot === 4 && X.yes === 3 && !late(S) ? '; exactly 3 of 4: 4 × ¾ × ¾ × ¾ × ¼ ≈ 42 %' : '');
  }
  const EQ_NOTE = S => ({
    genes: 'The letters are from two published records of this gene, one from a tall and one from a short pea. In all 1,125 letters only number 685 differs. Mendel measured tall plants of about 2 m and short ones of about 0.4 m. The amounts of signal are estimates.',
    sexual: 'A real cell makes four grains at a time. Before the pairs part they also swap pieces, which makes the number of kinds far larger than 128: switch it on. The scientists’ name for this deal is meiosis.',
    resemble: 'Coat colour here follows two real genes of Labradors: one for black or brown, one that can hide both and leaves the dog yellow. The ribbons show 8 pieces from each parent; a real dog has 39 pairs of strands.',
    asexual: 'Pando has been tested: its trunks are one plant. The 47,000 trunks are an estimate from 1976. Its age is not known. When cells copy their strands a few letters slip, so far-apart trunks are very nearly, not perfectly, alike.',
    compare: 'In Ireland in 1845 most fields held copies of one kind of potato. One disease took them, and about a million people died in the famine that followed. How much a mixture helps in real fields varies a lot; the speeds here are estimates.',
    diagrams: 'This uses one gene, black or brown. Real Labradors have a second gene that can make them yellow.',
    punnett: 'Mendel sowed for years: 787 tall and 277 short, 74 % tall. Seeds in the lab are drawn by chance, one by one.' })[S.p.setup];

  /* ============================================================
     PREDICT FIRST
     ============================================================ */
  const gn = b => b === 'T' ? 'tall' : 'short', near3 = (v, a) => v >= 90 ? 'all' : v >= 58 ? 'q75' : v >= 33 ? 'q40' : v >= 4 ? 'q20' : 'none';
  /* which half has more living plants? counted on the very field that is shown, on its last day; six plants of 120 more or less are no difference */
  const fieldKey = S => { const D = M.onDay(S.F, S.dd), n = h => D.state.reduce((k, s, i) => k + (S.F.plants[i].half === h && s !== 'dead' && s !== 'sick' ? 1 : 0), 0), c = n('copies'), m = n('mixed'); return Math.max(c, m) < 4 ? 'none' : Math.abs(c - m) <= 6 ? 'same' : c > m ? 'copies' : 'mixed'; };
  /* in how many of 100 pots? the choices hold the average of many sowings, to the nearest five, and one number that is clearly off */
  const potKey3 = p => { const e = M.answerPots(potP(p)).expected; return e < .05 ? 'none' : e > 97 ? 'all' : 'e'; }, potOpts = p => { const e = M.answerPots(potP(p)).expected, r = 5 * Math.round(e / 5), k = e < .05 || e > 97; return [{ v: 'all', label: 'In all 100' }, { v: 'q75', label: 'In about 75' }, { v: 'e', label: k ? 'In about 40' : e < 4 ? 'In fewer than 5' : 'In about ' + r }, { v: 'd', label: 'In about ' + (k ? 20 : e > 30 ? 10 : e > 15 ? 55 : 45) }, { v: 'none', label: 'In none' }]; };
  const PREDICT = {
    genes: {
      ask: S => { const p = S.p; return 'This pea seed has a ' + gn(p.b1) + ' gene from one parent and a ' + gn(p.b2) + ' gene from the other. How tall will the plant become?'; },
      options: [{ v: 'tall', label: 'Tall, about 2 m' }, { v: 'mid', label: 'Half-way, about 1 m' }, { v: 'short', label: 'Short, about 40 cm' }, { v: 'any', label: 'Sometimes tall, sometimes short' }], about: S => [S.p.b1, S.p.b2].join(), answer: S => M.genes(beadsOf(S.p, 70)).look === 'tall' ? 'tall' : 'short',
      now: 'Pull the days along the rail to 70 and watch the violet drops.', done: S => S.now >= 68 && !S.drag,
      why: S => { const p = S.p, h = f2(M.genes(beadsOf(p, 70)).height); return p.b1 !== p.b2 ? 'It grew ' + h + ' m. One working copy already makes enough stretch signal, so the plant is as tall as with two. We say tall is <b>dominant</b>: it shows even with one copy.' : p.b1 === 'T' ? 'It grew ' + h + ' m. Both copies make the signal.' : 'It grew only ' + h + ' m. Neither copy makes enough signal. Short is <b>recessive</b>: it shows only with two copies.'; } },
    sexual: {
      ask: S => { const p = S.p; return 'A pea cell has ' + p.n + (p.n > 1 ? ' pairs' : ' pair') + ' of rods.' + (p.alike ? ' In every pair both rods are exactly alike.' : '') + ' A pollen grain gets one rod from each pair. How many different grains can this one plant make?'; },
      options: S => { const n = S.p.n, a = M.kinds(Object.assign(sexP(S.p), { swap: false })).grains, o = Array.from(new Set([1, n, 2 * n, Math.pow(2, n), a])).sort((x, y) => x - y); return o.map(v => ({ v: String(v), label: num(v) })); }, about: S => [S.p.n, S.p.alike].join(), answer: S => String(M.kinds(Object.assign(sexP(S.p), { swap: false })).grains),
      now: S => S.deals.length < 3 ? 'Flip some pairs and pull the cell apart. Do it three times.' : 'Now pull the lower ring to let the plant deal a thousand grains.', done: S => S.deals.length >= 3 && S.cnt >= 290 && S.open >= 1,
      why: S => { const p = S.p; return p.alike ? 'If both rods of a pair are alike, it does not matter which one is dealt. Every grain is the same.' : (p.n > 1 ? 'Two choices for each pair: ' + Array(p.n).fill(2).join(' × ') + ' = ' + num(Math.pow(2, p.n)) : 'One pair gives two choices, so two kinds of grain') + '. Joined with an egg of another plant that makes ' + num(Math.pow(4, p.n)) + ' kinds of seed.'; } },
    resemble: {
      ask: S => 'The mother is a black Labrador, the father ' + (S.p.father === 'yellow' ? 'a yellow one' : S.p.father === 'none' ? 'a black one too, tested to carry no hidden colour' : 'a black one too') + '. What colours can the pups of these two dogs have?',
      options: [{ v: 'b', label: 'Only black' }, { v: 'by', label: 'Black and yellow' }, { v: 'bcy', label: 'Black, brown and yellow' }, { v: 'mix', label: 'All one colour in between' }], about: S => [S.p.father, S.p.litterN, S.p.litter].join(), answer: S => ({ 1: 'b', 2: 'by', 3: 'bcy' })[M.canBe('hidden', S.p.father).colours.length],
      now: 'Lift the blankets, one pup after another.', done: S => S.lifted >= S.p.litterN - .02 && !S.drag,
      why: S => { const c = M.canBe('hidden', S.p.father), n = Array.from(new Set(S.L.pups.map(q => q.colour))); return (n.length < c.colours.length ? 'This litter does not show every colour, but it could have. ' : '') + ({ hidden: 'Both parents carried hidden genes for brown and for yellow. A pup that gets the hidden one from both sides shows it.', none: 'The mother carries hidden genes, but this father has only genes that show black, and every pup gets one of his.', yellow: 'The mother carried a hidden gene for yellow, and the father gives every pup one more. No pup is a mix of the two shades.' })[S.p.father]; } },
    asexual: {
      ask: S => S.p.wood === 'one' ? 'This aspen forest in Utah has about 47,000 trunks. From how many seeds did this forest grow?' : 'This small wood was sown by people. You lay the gene strips of two of its trunks side by side. How well will the two gene strips match?',
      options: S => S.p.wood === 'one' ? [{ v: 'many', label: 'About 47,000' }, { v: 'k', label: 'About 1,000' }, { v: 'ten', label: 'About 10' }, { v: 'one', label: 'One' }] : [{ v: 'all', label: 'Every bar matches' }, { v: 'some', label: 'Some match, many do not' }, { v: 'zero', label: 'No bar matches' }], about: S => [S.p.wood].join(), answer: S => S.p.wood === 'one' ? 'one' : 'some',
      now: 'Lift the ground off the forest by its gold ring.', done: S => S.lf > .85 && !S.drag,
      why: S => S.p.wood === 'one' ? 'One seed made one tree, and its roots sent up all the others. It is a single plant. Each root cell copies its whole strand before it splits, so every trunk has the same genes.' : 'Each tree grew from its own seed, and each seed was a new mixture of two parents.' },
    compare: {
      ask: S => { const p = S.p; return p.drop === 'none' ? 'A healthy year, with no disease at all. Left are copies of the best plant, right plants from mixed seed. Which half gives the bigger harvest?' : (p.drop === 'both' ? 'One sick leaf falls into each half.' : 'A sick leaf falls only into the ' + (p.drop === 'copies' ? 'copies.' : 'mixed half.')) + ' The disease can get into the plant that was copied. The mixed half has ' + (p.kindsN > 1 ? f0(p.kindsN) + ' kinds of plants' : 'only one kind too, the same one') + (p.spacing > 1.4 ? ', and all plants stand far apart' : '') + '. Which half has more living plants at harvest?'; },
      options: S => S.p.drop === 'none' ? [{ v: 'copies', label: 'The copies' }, { v: 'mixed', label: 'The mixed half' }, { v: 'same', label: 'Both the same' }] : [{ v: 'copies', label: 'The copies' }, { v: 'mixed', label: 'The mixed half' }, { v: 'same', label: 'About the same' }, { v: 'none', label: 'Nothing lives in either' }], about: S => Object.values(fieldP(S.p)).join(),
      answer: S => S.p.drop === 'none' ? (S.F.harvest.copies.thisYear > S.F.harvest.mixed.thisYear * 1.03 ? 'copies' : S.F.harvest.mixed.thisYear > S.F.harvest.copies.thisYear * 1.03 ? 'mixed' : 'same') : fieldKey(S), now: S => S.p.drop === 'none' ? 'Let the summer go by, to the harvest.' : 'Drop the sick leaf on the field, then let the days go by.', done: S => S.fd >= S.dd - .3 && (S.leaf >= 1 || S.p.drop === 'none') && !S.drag,
      why: S => { const p = S.p, k = PREDICT.compare.answer(S); return p.drop === 'none' ? 'The best plant was copied, so every copy is as good. Among mixed plants some are weaker. In healthy years copying pays.' : k !== 'same' && k !== 'none' && p.kindsN < 2 ? (p.drop === 'both' ? 'Both halves hold the same kind of plant, so only chance decided this time.' : 'Both halves hold the same kind of plant. The leaf fell into only one of them, and the disease stayed on that side of the path.') : k === 'mixed' ? 'If the disease can get into one copy, it can get into all of them. Among mixed plants many have a lock it cannot open, and they also stand between the sick ones.' : k === 'none' ? 'With one kind only, the mixed half is a field of copies as well.' : k === 'same' ? (p.strength < .05 ? 'This disease can hardly spread at all, so both halves stand.' : p.spacing > 1.2 ? 'With so much space between the plants the disease can hardly jump from one to the next.' : 'Both halves came through about equally.') : 'The leaf fell only into the mixed half, and the disease did not cross the path to the copies.'; } },
    diagrams: {
      ask: S => { const T = M.FAMILIES[S.p.family].true, b = [6, 7, 8, 9].filter(i => T[i] === 'bb' && (M.FAMILIES[S.p.family].hide || []).indexOf(i) < 0).length; return 'Mother and father are both black' + (S.p.family === 2 ? ', and the father’s mother was brown. ' : S.p.family === 4 ? ', and the mother’s father was brown. ' : '. ') + (b ? (b === 1 ? 'One of their pups is' : b + ' of their pups are') + ' brown.' : 'All four pups are black, but the father’s mother was brown.') + ' Which of the two parents carried a hidden gene for brown?'; },
      options: [{ v: 'm', label: 'Only the mother' }, { v: 'f', label: 'Only the father' }, { v: 'b', label: 'Both of them' }, { v: 'n', label: 'Neither: it is new' }], about: S => S.p.family, answer: S => { const c = M.carriers(S.p.family); return c.father && c.mother ? 'b' : c.father ? 'f' : c.mother ? 'm' : 'n'; },
      now: S => 'Tap under the parents and the pups to hang their genes' + ((M.FAMILIES[S.p.family].given || []).length ? ' (the mother was tested: hers are hung).' : '.') + ' A line turns green when it can be true.', done: S => familyDone(S),
      why: S => { const c = M.carriers(S.p.family); return c.father && c.mother ? 'Brown shows only with two brown genes, and a pup gets one from each parent. So each black parent had one to give.' + (S.p.family === 2 ? ' The father got his from his brown mother.' : S.p.family === 4 ? ' The mother got hers from her brown father.' : '') : c.father ? 'His mother was brown and had only brown genes to give, so he has one. The mother was tested and has none, so no pup of these two can be brown.' : 'Only the mother had one to give.'; } },
    punnett: {
      ask: S => { const p = S.p, X = M.square(crossP(p)); return 'The square says that ' + (X.yes === 4 ? 'all seeds' : X.yes + ' of 4 seeds') + ' will be ' + X.names[0] + '. ' + (bedAsk(p) ? 'You sow 1,000 seeds in one big bed. How many of the 1,000 seeds will be ' + X.names[0] + '?' : 'You sow 100 pots with ' + p.perPot + (p.perPot > 1 ? ' seeds' : ' seed') + ' each. In how many pots will <b>exactly 3</b> be ' + X.names[0] + '?'); },
      options: S => bedAsk(S.p) ? [{ v: 'exact', label: 'Exactly ' + num0(M.square(crossP(S.p)).yes * 250) }, { v: 'near', label: 'Near ' + num0(M.square(crossP(S.p)).yes * 250) + ', but seldom exactly' }, { v: 'any', label: 'Nobody can say: any number' }] : potOpts(S.p), about: S => [S.p.m1, S.p.m2, S.p.f1, S.p.f2, S.p.perPot, S.p.trait, bedAsk(S.p)].join(), answer: S => bedAsk(S.p) ? (M.square(crossP(S.p)).yes % 4 ? 'near' : 'exact') : potKey3(S.p),
      now: S => bedAsk(S.p) ? 'Pull the lower ring: it sows the big bed and the pots.' : 'Pull the lower ring to sow the pots, and let them grow.', done: S => S.sown >= 99.5 && S.grown >= 1 && !S.drag,
      why: S => { const p = S.p, X = M.square(crossP(p)), ex = S.Q.pots.filter(q => q.yes === 3).length, e = M.answerPots(potP(p)).expected; if (bedAsk(p)) return 'This bed has ' + num0(S.B.yes) + ' of 1,000. ' + (X.yes % 4 ? 'Each seed is its own toss, so the count wobbles a little: 19 times in 20 it is within ' + f0(1000 * S.B.usual) + ' of ' + num0(X.yes * 250) + '. The more seeds, the closer the share comes to the square.' : 'Here chance has nothing to decide: every seed comes up the same.'); return p.perPot < 3 ? 'A pot with ' + p.perPot + (p.perPot > 1 ? ' seeds' : ' seed') + ' cannot have 3.' : 'In this sowing ' + ex + ', on average ' + f0(e) + '. ' + (X.yes === 4 || X.yes === 0 ? 'Here chance has nothing to decide: every seed comes up the same.' : 'Each seed is its own toss and knows nothing of the others, so small pots jump about. Many seeds together come close to the square: the big bed has ' + f0(S.B.yes / Math.max(1, S.B.yes + S.B.no) * 100) + ' %.'); } }
  };

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const pct = v => f0(v * 100) + ' %', gene = [{ value: 'T', label: 'tall' }, { value: 't', label: 'short' }];
  L.register({
    id: 'g6e-heredity',
    grade: 6, unit: '6E', topics: ['E5', 'E6'],
    subject: 'biology',
    name: 'The Heredity Lab',
    chapter: 'Regional Climate, Organisms and Heredity',
    exams: ['NGSS MS-LS3-2', 'NGSS MS-LS3-1', 'NGSS MS-LS1-B', 'CAST'],
    weight: 'Unit anchor',
    is3D: true, bloom: false, autoplay: true,
    stepWait: 'Press Play, then use the gold ring.',
    stageHint: S => (askHeld(S) ? 'Guess first: then the gold rings are yours' : ({ genes: asking1(S) ? 'Gold ring: pull the days along' : 'Gold rings: swap a gene, pull the days', sexual: (S.deals || []).length < 3 ? 'Gold rings: flip a pair, pull the cell apart' : 'Gold ring: let the plant deal', resemble: 'Gold ring: lift the blankets', asexual: 'Gold rings: lift the ground, pull time back', compare: S.leaf < 1 && S.p.drop !== 'none' ? 'Gold ring: drop the leaf' : 'Gold ring: the days', diagrams: 'Tap under a dog to change its genes', punnett: asking1(S) ? 'Gold ring: sow the pots' : 'Gold rings: sow the pots, tap a tile' })[S.p.setup]) + ' · drag to turn',
    predict: A3() ? A3().calm(PREDICT) : PREDICT,
    plain: S => PLAIN[S.p.setup],
    lede: 'Where in a seed does it say <b>tall</b>? Change one letter and find out. Deal the seven pairs of a pea cell and fill a wall of <b>128 pollen grains</b>. Lift eight pups from under their blankets. Raise the ground off a forest of <b>47,000 trunks</b>. Drop one sick leaf on a field. Find who carried a hidden gene, and sow a hundred pots to see what a <b>Punnett square</b> can promise.',

    params: preset({}),
    presets: [
      { name: 'Tall and short together', params: preset({}) },
      { name: 'Two short genes', params: preset({ b1: 't', b2: 't' }) },
      { name: 'Two tall genes', params: preset({ b1: 'T', b2: 'T' }) },
      { name: 'All seven pairs', params: preset({ setup: 'sexual' }) },
      { name: 'One pair only', params: preset({ setup: 'sexual', n: 1 }) },
      { name: 'Both rods alike', params: preset({ setup: 'sexual', alike: true }) },
      { name: 'Two blacks with hidden genes', params: preset({ setup: 'resemble' }) },
      { name: 'A father with nothing hidden', params: preset({ setup: 'resemble', father: 'none' }) },
      { name: 'Black mother, yellow father', params: preset({ setup: 'resemble', father: 'yellow' }) },
      { name: 'One plant, 47,000 trunks', params: preset({ setup: 'asexual' }) },
      { name: 'A wood grown from seeds', params: preset({ setup: 'asexual', wood: 'seeds' }) },
      { name: 'One sick leaf in each half', params: preset({ setup: 'compare' }) },
      { name: 'A healthy year', params: preset({ setup: 'compare', drop: 'none', strength: 0 }) },
      { name: 'Only two kinds in the mixture', params: preset({ setup: 'compare', kindsN: 2 }) },
      { name: 'Plants set far apart', params: preset({ setup: 'compare', spacing: 2 }) },
      { name: 'The chocolate surprise', params: preset({ setup: 'diagrams' }) },
      { name: 'A brown grandmother', params: preset({ setup: 'diagrams', family: 2 }) },
      { name: 'One carries, one does not', params: preset({ setup: 'diagrams', family: 3 }) },
      { name: '100 pots of 4', params: preset({ setup: 'punnett' }) },
      { name: 'One bed of 1,000', params: preset({ setup: 'punnett', bed: 1000 }) },
      { name: 'One tall-short, one short', params: preset({ setup: 'punnett', f1: 't' }) },
      { name: 'Two tall genes against two short', params: preset({ setup: 'punnett', m2: 'T', f1: 't' }) }
    ],

    controls: LIVE([
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'The seed', when: is('genes'), items: [{ key: 'b1', type: 'select', label: 'Gene from the mother', restructure: true, options: gene }, { key: 'b2', type: 'select', label: 'Gene from the father', restructure: true, options: gene }, { key: 'day', label: 'Days since sowing', min: 0, max: 70, step: 1, unit: '', restructure: false, fmt: f0 }] },
      { group: 'The cell', when: is('sexual'), items: [{ key: 'n', label: 'Pairs of rods', min: 1, max: 7, step: 1, unit: '', fmt: f0 }, { key: 'alike', type: 'toggle', label: 'Both rods of a pair alike', restructure: true }, { key: 'swap', type: 'toggle', label: 'Rods swap pieces first', restructure: true }] },
      { group: 'The plant deals', when: is('sexual'), items: [{ key: 'count', label: 'Grains made', min: 0, max: 1000, step: 1, unit: '', restructure: false, fmt: num }] },
      { group: 'The litter', when: is('resemble'), items: [
        { key: 'up', label: 'Pups lifted', min: 0, max: 12, step: 1, unit: '', restructure: false, fmt: f0 }, { key: 'father', type: 'select', label: 'Father', restructure: true, options: [{ value: 'hidden', label: 'black, with hidden genes' }, { value: 'none', label: 'black, nothing hidden' }, { value: 'yellow', label: 'yellow' }] },
        { key: 'litterN', label: 'Pups in the litter', min: 1, max: 12, step: 1, unit: '', fmt: f0 }, { key: 'litter', label: 'Which litter', min: 1, max: 20, step: 1, unit: '', fmt: v => 'no. ' + f0(v) }, { key: 'ribbons', type: 'toggle', label: 'Show their genes', display: true }] },
      { group: 'The forest', when: is('asexual'), items: [{ key: 'lift', label: 'Ground lifted', min: 0, max: 1, step: 0.02, unit: '', restructure: false, fmt: pct }, { key: 'time', label: 'Time, from one seed to today', min: 0, max: 1, step: 0.01, unit: '', restructure: false, fmt: v => v > .98 ? 'today' : v < .02 ? 'one seed' : pct(v) }, { key: 'wood', type: 'select', label: 'Forest', restructure: true, options: [{ value: 'one', label: 'Pando, in Utah' }, { value: 'seeds', label: 'a wood from seeds' }] }, { key: 'slips', type: 'select', label: 'Copying slips', display: true, options: [{ value: 'none', label: 'none' }, { value: 'real', label: 'a few, as in life' }, { value: 'many', label: '40 times too many' }] }] },
      { group: 'The field', when: is('compare'), items: [
        { key: 'fday', label: 'Days', min: 0, max: 40, step: 0.5, unit: '', restructure: false, fmt: f0 }, { key: 'kindsN', label: 'Kinds of plants in the mixture', min: 1, max: 20, step: 1, unit: '', fmt: f0 }, { key: 'spacing', label: 'Space between plants', min: 0.3, max: 2, step: 0.1, unit: 'm', fmt: f1 }, { key: 'fseed', label: 'Another field', min: 1, max: 20, step: 1, unit: '', fmt: v => 'no. ' + f0(v) }] },
      { group: 'The disease', when: is('compare'), items: [{ key: 'drop', type: 'select', label: 'Sick leaf falls into', restructure: true, options: [{ value: 'both', label: 'both halves' }, { value: 'copies', label: 'the copies' }, { value: 'mixed', label: 'the mixed half' }, { value: 'none', label: 'no sick leaf' }] }, { key: 'strength', label: 'How easily it spreads', min: 0, max: 1, step: 0.05, unit: '', fmt: pct }, { key: 'years', label: 'Healthy years before', min: 0, max: 10, step: 1, unit: '', fmt: f0 }] },
      { group: 'The family', when: is('diagrams'), items: [{ key: 'family', type: 'select', label: 'Family', restructure: true, options: [1, 2, 3, 4].map(k => ({ value: k, label: ['The chocolate surprise', 'A brown grandmother', 'One carries, one does not', 'One pup unknown'][k - 1] })) }, { key: 'more', label: 'More pups of these parents', min: 0, max: 20, step: 1, unit: '', restructure: false, fmt: f0 }] },
      { group: 'The parents', when: is('punnett'), items: ['m1', 'm2', 'f1', 'f2'].map((k, i) => ({ key: k, type: 'select', label: ['Mother, first gene', 'Mother, second gene', 'Father, first gene', 'Father, second gene'][i], restructure: true, options: gene })).concat([{ key: 'trait', type: 'select', label: 'Look at', restructure: true, options: [{ value: 'height', label: 'height' }, { value: 'seed', label: 'shape of the seed' }] }]) },
      { group: 'Sowing', when: is('punnett'), items: [{ key: 'pots', label: 'Pots sown', min: 0, max: 100, step: 1, unit: '', restructure: false, fmt: f0 }, { key: 'perPot', label: 'Seeds in each pot', min: 1, max: 12, step: 1, unit: '', fmt: f0 }, { key: 'bed', label: 'Seeds in the big bed', min: 4, max: 1000, step: 4, unit: '', fmt: f0 }, { key: 'pseed', label: 'Another bag of seeds', min: 1, max: 30, step: 1, unit: '', fmt: v => 'no. ' + f0(v) }] }
    ]),

    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ genes: 'Height, day by day', sexual: 'How many kinds have turned up', resemble: 'Colours in this litter', asexual: 'From one seed to a forest', compare: 'Healthy plants, day by day', diagrams: 'More pups', punnett: 'How the pots came out' })[S.p.setup], draw: plot1 },
      { title: S => ({ genes: 'How much signal is enough', sexual: 'Each pair doubles it', resemble: 'What these parents can give', asexual: 'How well two trunks match', compare: 'The more kinds, the safer', diagrams: 'What these parents can give', punnett: 'More seeds, closer to the square' })[S.p.setup], draw: plot2 }
    ],
    readouts, equation, eqNote: EQ_NOTE,

    problems: [
      { source: 'NGSS MS-LS3-1 · genes', params: preset({ b1: 'T', b2: 'T' }),
        q: 'Four pea seeds carry these pairs of height genes: tall-tall, tall-short, short-tall, short-short. How many of them grow into tall plants?',
        predict: { label: 'Tall plants', unit: 'plants', tol: 0.02 }, measure: () => [['T', 'T'], ['T', 't'], ['t', 'T'], ['t', 't']].filter(q => M.genes({ b1: q[0], b2: q[1], day: 70 }).look === 'tall').length,
        working: 'One tall gene is enough, so tall-tall, tall-short and short-tall all grow tall: <b>3</b>.' },
      { source: 'NGSS MS-LS3-2 · counting mixtures', params: preset({ setup: 'sexual', n: 3 }),
        q: 'With 1 pair there are 2 kinds of grain, with 2 pairs 4, with 3 pairs 8. How many with 4 pairs?',
        predict: { label: 'Kinds', unit: 'kinds', tol: 0.02 }, measure: () => M.kinds({ n: 4 }).grains,
        working: 'Every new pair doubles the number: 8 × 2 = <b>16</b>.' },
      { source: 'NGSS MS-LS3-2 · shares', params: preset({ setup: 'resemble' }),
        q: 'A cell of a dog has 78 rods of genes. How many of them did a pup get from its mother?',
        predict: { label: 'From the mother', unit: 'rods', tol: 0.01 }, measure: () => 78 / 2,
        working: 'One of every pair comes from the mother: 78 ÷ 2 = <b>39</b>. It is so for every pup, but not the same 39.' },
      { source: 'NGSS MS-LS3-2 · reading evidence', params: preset({ setup: 'compare' }),
        q: 'In another field a disease left 0 of 120 copies and 48 of 120 mixed plants. What percent of the mixed plants lived?',
        predict: { label: 'Lived', unit: '%', tol: 0.02 }, measure: () => 48 / 120 * 100,
        working: '48 ÷ 120 = 0.4, so <b>40 %</b>. In a year without the disease the copies would have given more.' },
      { source: 'NGSS MS-LS3-2 · Punnett square', params: preset({ setup: 'punnett', f1: 't' }),
        q: 'The mother has one tall and one short gene, the father two short ones. Fill in the square. Out of 40 seeds, about how many will be short?',
        predict: { label: 'Short', unit: 'seeds', tol: 0.03 }, measure: () => (1 - M.square({ mother: 'Tt', father: 'tt', trait: 'height' }).share) * 40,
        working: 'Two of the four squares are short-short: one half. Half of 40 is <b>20</b>. A real sowing will come close to it, not hit it exactly.' }
    ],

    walkthrough: [
      { title: 'Change one letter', live: true, ask: 'Tap both beads until both genes are short. Look at the marked letter. What changed on the strand, and what changes in the jars?', reveal: 'One single letter, G to A, out of 1,125. The gene with A makes almost none of the stretch signal, so the lower jars stay nearly empty.', params: preset({ b1: 'T', b2: 'T' }) },
      { title: 'Deal the same grain twice', live: true, ask: 'Pull the cell apart. Without flipping anything, pull it apart again. What do you get? How likely is that if chance does the flipping?', reveal: 'The same grain again. By chance it would happen only once in 128 deals, because every one of the seven pairs would have to fall the same way.', params: preset({ setup: 'sexual' }) },
      { title: 'Alike, but not the same', live: true, ask: 'Lift all the pups. Find two of the same colour and compare their ribbons. Are their genes the same?', reveal: 'No. Each has half from its mother and half from its father, but not the same halves. Brothers and sisters are different deals from the same two packs.', params: preset({ setup: 'resemble' }) },
      { title: 'Match two trunks', live: true, ask: 'Lift the ground and look at the light table. How many bars of trunk A and trunk B match? What does that tell you?', reveal: 'All 48. The two trunks have the same genes because they are parts of one plant. Now choose the wood grown from seeds and compare.', params: preset({ setup: 'asexual' }) },
      { title: 'Hang a wrong tag', live: true, ask: 'Give the brown pup two brown genes, and give the father two black ones. What does the lab say?', reveal: 'The line to that pup turns red: it needs a brown gene from its father, and he has none to give. Give him one black and one brown gene, and it can be true.', params: preset({ setup: 'diagrams' }) }
    ],

    quiz: MIX([
      { q: 'A pea has one gene for tall and one for short. It grows tall. Where is the short gene?', options: ['still there, hidden, and it can be passed on', 'it was used up', 'it turned into a tall one', 'it was never there'], answer: 0, why: 'One tall gene is enough to make the plant tall. The short one is still in every cell.' },
      { q: 'Why do brothers and sisters differ from each other?', options: ['each gets a different half from each parent', 'they are born at different times', 'one gets all the mother’s genes', 'genes change with age'], answer: 0, why: 'Every pollen grain and every egg is a new deal.' },
      { q: 'A strawberry plant sends out a runner, and a new plant grows from it. What are its genes like?', options: ['the same as those of the old plant', 'half the same', 'a mixture of two plants', 'completely new'], answer: 0, why: 'It has one parent and is a copy.' },
      { q: 'What is the danger of a field where all plants are copies?', options: ['one disease can take them all', 'they give less in good years', 'copies cannot make leaves', 'they need two parents'], answer: 0, why: 'What can get into one can get into all.' },
      { q: 'Two black dogs have a brown pup. What do you know for sure?', options: ['both parents carry a hidden brown gene', 'only the mother carries one', 'only the father carries one', 'the pup has other parents'], answer: 0, why: 'Brown shows only with two brown genes, and the pup got one from each side.' },
      { q: 'A Punnett square gives 3 tall to 1 short. You sow four seeds. What will come up?', options: ['often 3 tall, but it can be any number', 'always 3 tall and 1 short', 'always 4 tall', '2 tall and 2 short'], answer: 0, why: 'The square gives the long run. Exactly three of four happens in only about 42 pots of 100.' }
    ]),

    notes: '<p><b>Genes.</b> A gene is a stretch of a long strand called DNA. It is an instruction for making something. A plant or an animal has two copies of most genes, one from each parent.</p>' +
      '<p><b>Two parents.</b> Each parent’s cells deal their pairs into halves, a new deal every time. A pollen grain and an egg join to make a full set. That is why young differ from their parents and from each other.</p>' +
      '<p><b>One parent.</b> Runners, roots and cuttings grow into copies with the same genes. Copying is quick, and good while nothing changes. A mixture is safer when a disease or a new climate comes.</p>' +
      '<p><b>Dominant and recessive.</b> A dominant version shows even with one copy. A recessive one shows only with two, and can stay hidden for generations. Dominant does not mean stronger or more common.</p>' +
      '<p><b>Punnett squares</b> list the pairs two parents can give and how often on average. Every seed is still its own toss.</p>' +
      '<div class="pyq"><em>Misconception to catch</em> “Three of four means exactly three in every four.” Only about 42 pots of 100 come out so. A thousand seeds together come close to 75 %.</div>'
  });

  L.models = L.models || {};
  L.models['g6e-heredity'] = Object.assign({}, M, { PREDICT, preset, setup, step, familyDone, BASE });
})(window.InsightLab);
