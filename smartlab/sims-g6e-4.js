/* ============================================================
   GRADE 6 · UNIT E · REGIONAL CLIMATE, ORGANISMS AND HEREDITY
   6E-4  Nature and Nurture Growth Chambers
   (E4.1 Environmental influences on growth; E4.2 Testing one factor;
    E4.3 Genetic influences on growth; E4.4 Genes and environment together;
    E4.5 Telling the two causes apart)

   Surroundings change a plant; a fair test changes one thing; genes set limits
   that care cannot lift; one plant is carried to three places on a mountain; a
   gene waits for the cold.

   The model (first part) runs without a page: the tests load it in a bare VM.
   The stages (second part) are drawn in GL3 with the plants, pots and the
   rabbit of a3-g6e-grow.js.
   ============================================================ */
(function (L) {
  'use strict';
  const { TAU, Camera } = L;
  const kit = () => window.KITMS, A3 = () => window.A3_6E, D3 = () => window.A3_6E;                             // the scenery: a3-g6e-air.js
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;

  /* ============================================================
     6E-4  NATURE AND NURTURE GROWTH CHAMBERS — the model alone (no drawing).
     Five experiments: environment · test · genes · compare · coat.
     [S] = a source is given; everything marked est. is an estimate, chosen so
     that the sourced results come out. Seeded chance only, no DOM.
     ============================================================ */
  const M4 = (() => {
    'use strict';
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    const num = (v, d) => (v === undefined || v === null || !isFinite(v)) ? d : +v;
    const near = (a, b, share) => Math.abs(a - b) <= share * Math.max(Math.abs(a), Math.abs(b));
    function rng(seed) {
      let a = (Math.imul((seed | 0) + 0x9E37, 0x85EBCA6B) ^ 0x5bd1e995) >>> 0;
      return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    }
    const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
    function memo(max, keyOf, fn) {
      const c = new Map();
      return p => { const k = keyOf(p || {}); if (c.has(k)) return c.get(k); const v = fn(p || {}); if (c.size >= max) c.delete(c.keys().next().value); c.set(k, v); return v; };
    }
    /* growth against air temperature: 0 at the two ends, 1 at the best (beta curve) */
    function warmth(T, lo, best, hi) { if (T <= lo || T >= hi) return 0; return (hi - T) / (hi - best) * Math.pow((T - lo) / (best - lo), (best - lo) / (hi - best)); }
  
    /* ============================================================
       1. ENVIRONMENT — a seedling on its food store, in light or in a box
       [S] Bean in the dark: the stem below the seed leaves grows up to about
           5.2 cm a day; the seedling was followed until it died with its store
           used up (Díaz-Ruiz et al. 1999, abstract, library record
           oai:ojs.pkp.sfu.ca:article1615).
       [S] The seed leaves are empty by day 18 (Díaz-Ruiz et al. 2008, Agric.
           Conspec. Sci. 73:203); how bright the light is does not change that.
       [S] In the dark leaves hardly open, the stem stretches strongly and the
           root stays poor (Wageningen theses edepot.wur.nl/197624, /290036).
       est.: seed masses, how store turns into plant (75 %), upkeep, daily gain in
       light, every height (no paired light-and-dark table was found), the water
       and temperature limits, the lean.
       Dry mass is counted: seed + gain in light − used up = what is there.
       ============================================================ */
    const KIND = {
      bean: { name: 'bean', seed: 0.40, lo: 8, best: 27, hi: 38, tall: 47, darkTall: 76, fast: 5.2, gain: 0.00098, area: 300, resp: 0.028 },
      corn: { name: 'corn', seed: 0.30, lo: 9, best: 30, hi: 42, tall: 60, darkTall: 88, fast: 5.2, gain: 0.00125, area: 300, resp: 0.028 }
    };
    const ENV = { days: 30, step: 4, empty: 0.17, turn: 0.75, deep: 3, up: 2.4, damp: 25 };
    /* water: too little dries the plant, too much drowns the roots (est.); mL a day for one small pot */
    const dryness = w => clamp(1 - w / 10, 0, 1), soaking = w => clamp((w - 55) / 35, 0, 1);
    const waterShare = w => (1 - Math.exp(-w / 9)) * (1 - 0.9 * soaking(w));
    const seedP = p => ({ seed: KIND[p.seed] ? p.seed : 'bean', box: clamp(num(p.box, 0), 0, 1), water: clamp(num(p.water, 30), 0, 100), air: clamp(num(p.air, 24), 2, 38) });
    const seedling = memo(300, p => { const q = seedP(p); return [q.seed, q.box, q.water, q.air].join('|'); }, p => {
      const q = seedP(p), K = KIND[q.seed], L = 1 - q.box, ft = warmth(q.air, K.lo, K.best, K.hi), dt = 1 / ENV.step, days = [];
      const stretch = Math.exp(-L / 0.22), lit = L > 0 ? 1.25 * L / (L + 0.25) : 0;     // how strongly it reaches for light; how well it can feed itself
      const upkeep = K.resp * Math.pow(2, (q.air - 24) / 10), coat = 0.1 * K.seed;
      let store = 0.9 * K.seed, root = 0, stem = 0, leaf = 0, clock = 0, h = 0, green = 0, health = 1, hungry = 0, gained = 0, used = 0, alive = true, deadOn = null, lean = 0;
      for (let d = 0; d <= ENV.days; d++) {
        const up = h > 0.05, fallen = up && (!alive || (stretch > 0.6 && store < 0.02 * K.seed && d > 12)), body = root + stem + leaf;
        const thick = up ? 48 * Math.sqrt(stem / (Math.max(h, 8) + ENV.deep)) * (1 - 0.45 * stretch) : 0;
        days.push({
          day: d, height: h, stand: fallen ? 0.12 * h : h * Math.cos(lean * Math.PI / 180), thick, green: alive ? green : green * 0.3,
          leafArea: K.area * leaf * (1 - 0.92 * stretch), root: 3 * Math.pow(root / 0.01, 0.5), store, storeShare: store / (0.9 * K.seed),
          mass: coat + store + body, rootMass: root, stemMass: stem, leafMass: leaf, gained, used, lean, up, alive, fallen, state: !alive ? 'dead' : up ? 'up' : 'seed'
        });
        for (let s = 0; s < ENV.step && alive; s++) {
          const wet = q.water + ENV.damp * Math.exp(-(d + s * dt) / 3), fw = waterShare(wet);     // the seed is sown in damp soil, which dries in about a week
          clock += ft * fw * dt;
          /* the store feeds the seedling once it has soaked and is warm */
          const out = clock > 0.4 ? Math.min(store, ENV.empty * store * ft * fw * 1.25 * dt) : 0, made = out * ENV.turn;
          store -= out; used += out - made;
          /* the light makes new food in open green leaves */
          const g = K.gain * K.area * leaf * (1 - 0.92 * stretch) * lit * ft * fw * clamp(0.3 + green, 0, 1) * health * dt; gained += g;
          const b0 = root + stem + leaf, spend = Math.min(b0, upkeep * b0 * dt); used += spend;
          const add = made + g, fs = 0.27 + 0.45 * stretch, fl = 0.40 - 0.31 * stretch, fr = 1 - fs - fl, keep = b0 > 0 ? 1 - spend / b0 : 1;
          root = root * keep + add * fr; stem = stem * keep + add * fs; leaf = leaf * keep + add * fl;
          if (clock > ENV.up) h = Math.max(h, Math.min(h + K.fast * (0.42 + 0.58 * stretch) * ft * fw * dt, (K.tall + (K.darkTall - K.tall) * stretch) * Math.pow(stem, 0.42) - ENV.deep));
          const goal = L > 0 && h > 0.05 ? (1 - stretch) * (0.35 + 0.65 * ft) * L / (L + 0.05) : 0; green += (goal - green) * 0.35 * dt;
          lean = h > 0.05 ? 45 * Math.sin(Math.PI * q.box) * clamp(clock / 8, 0, 1) : 0;
          /* what harms it (est.): dry, drowned, too cold or hot once up, and hunger when the store is gone and the leaves do not earn the upkeep */
          hungry = clamp(hungry + (store < 0.05 * K.seed && g < spend ? dt : -dt), 0, 99);
          const drown = soaking(q.water) * 0.11, dry = clock > 0.4 ? dryness(wet) * 0.16 : 0, edge = clock > 0.4 && ft < 0.12 ? 0.06 : 0;
          health = clamp(health - (drown + dry + edge + (hungry > 4 ? 0.2 : 0)) * dt + 0.01 * dt, 0, 1);
          if (health <= 0) { alive = false; deadOn = d + (s + 1) * dt; }
        }
      }
      return { kind: K.name, seedMass: K.seed, days, deadOn, warmth: ft };
    });
    /* the state on any day, part days too */
    function seedlingAt(p, day) {
      const D = seedling(p).days, x = clamp(num(day, 10), 0, ENV.days), i = Math.min(ENV.days - 1, Math.floor(x)), f = x - i, a = D[i], b = D[i + 1], o = {};
      for (const k in a) o[k] = typeof a[k] === 'number' ? a[k] + (b[k] - a[k]) * f : f < 0.5 ? a[k] : b[k];
      return o;
    }
    /* the pot in the open against the pot under the box: standing height and dried mass on a day */
    const pair = (p, day) => [seedlingAt(Object.assign({}, p, { box: 0 }), day), seedlingAt(p, day)];
    function whichTaller(p, day) { const [a, b] = pair(p, day); if (!a.up && !b.up) return 'none'; return near(a.stand, b.stand, 0.1) ? 'same' : a.stand > b.stand ? 'light' : 'dark'; }
    function whichHeavier(p, day) { const [a, b] = pair(p, day); if (!a.up && !b.up) return 'none'; return near(a.mass, b.mass, 0.05) ? 'same' : a.mass > b.mass ? 'light' : 'dark'; }
  
    /* ============================================================
       2. TEST — four pots of bean, 28 days
       [S] Salt: bean yield is whole up to 1.0 dS/m of soil salt and falls 19 % for
           each dS/m more (Maas & Hoffman 1977; US Salinity Laboratory tables).
       [S] More fertilizer helps, then harms: radish in pots grew better up to
           0.3 g nitrogen a kg of soil and worse above (Saudi J. Biol. Sci. 2021,
           PubMed 34025178).
       est.: how much salt a spoon adds (0.45 dS/m), how fast food helps, the size
       of the plants, their spread (10 %), one weak seed in twenty, heater +8 °C.
       ============================================================ */
    const POT = { days: 28, salt0: 0.4, spoon: 0.45, top: 4.2, air: 20, heater: 8, spread: 0.10, weak: 0.05 };
    const four = (v, d) => { const a = Array.isArray(v) ? v : [v, v, v, v]; return [0, 1, 2, 3].map(i => num(a[i], d)); };
    /* p: { food|doses: number or 4 numbers (0..12 spoons), water: mL a day, light: 0..1, plants: 1..6, heater: true for pot 4 or an index, what: 'food'|'water'|'light', batch } */
    function potsOf(p) {
      p = p || {}; const food = four(p.food !== undefined ? p.food : p.doses, 1), water = four(p.water, 40), light = four(p.light, 1), n = four(p.plants, 6), hot = p.heater === true ? 3 : p.heater === false || p.heater === undefined || p.heater === null ? -1 : +p.heater;
      return [0, 1, 2, 3].map(i => ({ food: clamp(food[i], 0, 12), water: clamp(water[i], 0, 100), light: clamp(light[i], 0, 1), plants: Math.round(clamp(n[i], 1, 6)), air: POT.air + (i === hot ? POT.heater : 0) }));
    }
    const saltOf = (food, day) => POT.salt0 + POT.spoon * food * (1 - 0.2 * clamp(num(day, 0), 0, POT.days) / POT.days);   // dS/m; the plants take a little up
    const saltHarm = ec => clamp(1 - 0.19 * Math.max(0, ec - 1), 0.02, 1);
    const foodShare = (food, n) => { const s = food * Math.pow(4 / n, 0.4) + 0.35; return s / (s + 0.9); };
    const potWater = (w, n) => (1 - Math.exp(-w / (8 + 2 * n))) * (1 - 0.9 * soaking(w * 0.8));
    /* how well one pot suits the plants, 0..1 */
    function suits(q) {
      const f = foodShare(q.food, q.plants), s = saltHarm(saltOf(q.food, 0)), w = potWater(q.water, q.plants), l = 1.35 * q.light / (q.light + 0.35), t = warmth(q.air, 8, 27, 38), room = 1 / (1 + 0.05 * (q.plants - 1));
      return { food: f, salt: s, water: w, light: l, warm: t, room, all: f * s * w * l * t * room };
    }
    const W0 = 0.25;                                                     // g dry when the first leaves open (est.)
    const massAt = (all, vig, d) => { const K = Math.max(W0 * 0.8, POT.top * all * vig), r = 0.24 * Math.pow(Math.max(all, 0.002), 0.25); return K / (1 + (K / W0 - 1) * Math.exp(-r * d)); };
    const testRun = memo(80, p => JSON.stringify([potsOf(p), num(p.batch, 1)]), p => {
      const Q = potsOf(p), r = rng(num(p.batch, 1) * 6151 + 29), pots = [];
      Q.forEach((q, i) => {
        const S = suits(q), plants = [];
        for (let k = 0; k < 6; k++) {                                       // six seeds are drawn for every pot, so changing one control leaves the others alone
          const g = gauss(r), g2 = gauss(r), weak = r() < POT.weak, vig = Math.exp(POT.spread * g) * (weak ? 0.3 : 1); if (k >= q.plants) continue;
          const days = [];
          for (let d = 0; d <= POT.days; d++) {
            const m = massAt(S.all, vig, d), ec = saltOf(q.food, d), on = clamp(d / 14, 0, 1), brown = clamp((ec - 2) / 3, 0, 1) * on, thirst = clamp(1 - S.water / 0.35, 0, 1) * on, dead = S.water < 0.03 && d > 10 || S.warm === 0 && d > 10 || q.light === 0 && d > 20;
            days.push({ day: d, mass: m, height: 26 * Math.pow(m, 0.42) * (1 + 0.04 * g2) * (1 + 0.5 * Math.exp(-q.light / 0.22)), green: dead ? 0.05 : clamp((0.35 + 0.75 * S.food) * (1 - 0.7 * brown) * (1 - 0.6 * thirst) * (q.light > 0 ? 1 : 0.15), 0, 1), brown: Math.max(brown, 0.8 * thirst), alive: !dead });
          }
          plants.push({ vigour: vig, weak, days });
        }
        const last = plants.map(x => x.days[POT.days].mass), mean = last.reduce((a, b) => a + b, 0) / last.length, sd = last.length > 1 ? Math.sqrt(last.reduce((s, x) => s + (x - mean) * (x - mean), 0) / (last.length - 1)) : 0;
        const hs = plants.map(x => x.days[POT.days].height);
        const salt = []; for (let d = 0; d <= POT.days; d++) salt.push(saltOf(q.food, d));
        /* the root window: 1 drinks freely, 0 cannot drink, below 0 the soil pulls water out (est.) */
        pots.push(Object.assign({}, q, { suits: S, plants, salt, drinks: clamp(1 - (salt[0] - POT.salt0) / 4, -1, 1), expected: massAt(S.all, 1, POT.days), mean, sd, heights: hs, meanHeight: hs.reduce((a, b) => a + b, 0) / hs.length }));
      });
      return { pots, days: POT.days, tag: differs(p), best: best(p), seen: seenBest(pots) };
    });
    /* the tag: everything that is not the same in all four pots */
    function differs(p) {
      const Q = potsOf(p), out = [], vary = k => Q.some(q => q[k] !== Q[0][k]);
      if (vary('food')) out.push('food'); if (vary('water')) out.push('water'); if (vary('light')) out.push('light'); if (vary('air')) out.push('warmth'); if (vary('plants')) out.push('plants');
      return out;
    }
    function fair(p) { const d = differs(p), what = (p && p.what) || 'food'; return d.length === 0 ? 'nothing tested' : d.length > 1 ? 'not fair' : d[0] === what ? 'fair' : 'tests ' + d[0]; }
    /* the pot whose plants grow biggest on average: index 0..3; 'same' when no pot is ahead by more than the plants' own spread; ties: pots level with the best */
    function best(p) {
      const m = potsOf(p).map(q => massAt(suits(q).all, 1, POT.days)), top = Math.max(...m), low = Math.min(...m), i = m.indexOf(top);
      const ties = m.map((x, k) => k).filter(k => near(m[k], top, 0.05));
      return { pot: near(top, low, POT.spread) ? 'same' : i, ties, mass: m };
    }
    /* the same judged from the plants that did grow: 'same' unless the best beats the next by two standard errors */
    function seenBest(pots) {
      const o = pots.map((q, i) => [q.mean, i]).sort((a, b) => b[0] - a[0]), a = pots[o[0][1]], b = pots[o[1][1]], na = a.plants.length, nb = b.plants.length;
      const se = na > 1 && nb > 1 ? Math.sqrt(a.sd * a.sd / na + b.sd * b.sd / nb) : NaN;
      return { pot: o[0][1], next: o[1][1], sure: se > 0 ? a.mean - b.mean > 2 * se : false, enough: na > 1 && nb > 1 };
    }
    const whichPot = p => best(p).pot;
  
    /* ============================================================
       3. GENES — a tall and a short pea, 60 days
       [S] Mendel (1866): tall plants 6 to 7 ft (1.8–2.1 m), short 3/4 to 1 1/2 ft
           (0.23–0.46 m).
       [S] The short gene makes the last step of the stretch signal (gibberellin
           GA1) at about 1/20 the rate (Cornell 1997; Martin et al. 1997); tall
           plants hold 10 to 18 times more GA1, and in otherwise like plants the
           joints are 2 to 3 times farther apart (search summary of pea isoline
           work; Mendel's own two kinds differ more). 12-day seedlings: 184 mm
           against 63 mm (PMC64864, Table II).
       [S] Gibberellin on the seedling brings back stem growth in dwarf peas (Brian
           & Hemming 1955, cited by Reid & Ross 2011, Genetics 189:3); tall kinds
           answer much less (Radley 1956).
       est.: 20 joints in 60 days, what care does, pods, thickness. One "drop" is
       a dose given again each week.
       ============================================================ */
    const PEA = { days: 60, joints: 20, space: 10.8, own: { tall: 1, short: 0.07 }, K: 0.337, drop: 0.5, dropDay: 5, grow: 6 };
    /* spacing against signal: 1 for a tall plant's own signal, 0.23 for a short one's */
    const reach = s => s * (1 + PEA.K) / (s + PEA.K);
    const peaP = p => ({ seed: p.seed === 'short' ? 'short' : 'tall', care: clamp(num(p.care, 0.5), 0, 1), drops: clamp(num(p.drops, 0), 0, 3), dropDay: clamp(num(p.dropDay, PEA.dropDay), 0, 60) });
    const pea = memo(300, p => { const q = peaP(p); return [q.seed, q.care, q.drops, q.dropDay].join('|'); }, p => {
      const q = peaP(p), own = PEA.own[q.seed], days = [], rate = PEA.joints / PEA.days * (0.88 + 0.12 * q.care);
      /* care lengthens the joints a little; a short plant's hardly, since its signal is the limit (est.) */
      const care = q.seed === 'tall' ? 0.72 + 0.28 * q.care : 0.88 + 0.12 * q.care, full = PEA.space * care;
      for (let d = 0; d <= PEA.days; d++) {
        const lengths = []; let h = 0;
        for (let j = 0; j < PEA.joints; j++) {
          const born = (j + 1) / rate - PEA.grow * 0.5; if (born > d) break;
          const late = q.drops > 0 ? clamp((born + 0.75 * PEA.grow - q.dropDay) / (0.5 * PEA.grow), 0, 1) : 0;      // only joints still young answer
          const early = clamp(0.45 + 0.55 * j / 4, 0, 1), size = clamp((d - born) / PEA.grow, 0, 1), x = full * early * reach(own + PEA.drop * q.drops * late) * (3 * size * size - 2 * size * size * size);
          lengths.push(x); h += x;
        }
        const n = lengths.length, ripe = clamp((n - 11) / 7, 0, 1), thin = q.drops > 0 ? 1 - 0.07 * q.drops : 1;
        days.push({ day: d, height: h, joints: n, spacing: n > 1 ? h / n : 0, lengths, pods: Math.round((1 + 11 * q.care) * ripe * (q.seed === 'tall' ? 1.1 : 1)), thick: (1.2 + 1.3 * Math.min(1, d / 30)) * (0.6 + 0.8 * q.care) * (q.seed === 'short' ? 1.15 : 1) * thin, green: d < 2 ? 0.5 : clamp(0.3 + 0.62 * q.care, 0, 1), signal: own + (d >= q.dropDay ? PEA.drop * q.drops : 0) });
      }
      return { seed: q.seed, care: q.care, drops: q.drops, days };
    });
    function peaAt(p, day) { const D = pea(p).days, x = clamp(num(day, 60), 0, PEA.days), i = Math.min(PEA.days - 1, Math.floor(x)), f = x - i, a = D[i], b = D[i + 1]; return Object.assign({}, f < 0.5 ? a : b, { day: x, height: a.height + (b.height - a.height) * f, thick: a.thick + (b.thick - a.thick) * f, green: a.green + (b.green - a.green) * f }); }
    /* does the left plant catch up with the right one? left, right: pea settings.
       'catches' within 12 % · 'taller' · 'healthier' greener with more pods but far shorter · 'nochange' no better off than in ordinary care (0.5, no drop) */
    function catchUp(left, right) {
      const a = peaAt(left, PEA.days), b = peaAt(right, PEA.days), base = peaAt({ seed: peaP(left).seed, care: 0.5 }, PEA.days);
      if (near(a.height, b.height, 0.12)) return 'catches'; if (a.height > b.height) return 'taller';
      return near(a.height, base.height, 0.02) && Math.abs(a.green - base.green) < 0.03 ? 'nochange' : a.green > base.green ? 'healthier' : a.green < base.green - 0.03 ? 'poorer' : 'healthier';
    }
  
    /* ============================================================
       4. COMPARE — wild yarrow carried up one mountain
       [S] Clausen, Keck & Hiesey 1948, Carnegie Inst. Publ. 581. Gardens: Stanford
           30 m, Mather 1,400 m, Timberline 3,050 m (Carnegie Publ. "Experimental
           Studies on the Nature of Species VI", which also gives the heights).
       [S] Average plant height, cm, of pieces of the same plants in each garden,
           measured off the redrawn figure on scienceblogs.com/pharyngula (10 June
           2006, "Clausen, Keck, Hiesey", after the retrospective by Núñez-Farfán &
           Schlichting 2001, Q. Rev. Biol. 76:433). Read to about ±3 cm. "Died" is
           printed there for both lowland plants at Timberline. Big Horn Lake at
           Mather is drawn as leaves with no flowering stem.
       [S] Cross-check, raised from seed at Stanford (their own diagram, p. 7,
           reproduced in the Stanford Encyclopedia of Philosophy, "The Genotype/
           Phenotype Distinction", Fig. 3): Mather 75, Aspen Valley 50, Tenaya Lake
           32, Big Horn Lake 15, Timberline 20 cm; plants of one place spread about
           a quarter of their mean either way.
       NOT CONFIRMED: survival as a percentage (the book's tables could not be
       read): only "died" or alive is used. est.: altitudes of origin read off
       the diagram, length of each garden's growing season, when each kind starts,
       flowers and ripens, and all that the summer slider does.
       ============================================================ */
    const GARDEN = {
      coast: { name: 'Stanford', alt: 30, season: 270 }, mid: { name: 'Mather', alt: 1400, season: 150 }, top: { name: 'Timberline', alt: 3050, season: 70 }
    };
    /* needs: days of growing season to live on, and to ripen seed (est.) */
    const ORIGIN = {
      coast: { name: 'San Gregorio', alt: 50, cm: { coast: 105, mid: 51, top: 17 }, live: 100, ripe: 165, start: 0.30 },
      valley: { name: 'Knights Ferry', alt: 100, cm: { coast: 80, mid: 49, top: 15 }, live: 100, ripe: 160, start: 0.30 },
      mid: { name: 'Aspen Valley', alt: 1950, cm: { coast: 55, mid: 49, top: 27 }, live: 55, ripe: 95, start: 0.20 },
      lake: { name: 'Tenaya Lake', alt: 2480, cm: { coast: 43, mid: 32, top: 30 }, live: 45, ripe: 72, start: 0.12 },
      top: { name: 'Big Horn Lake', alt: 3350, cm: { coast: 22, mid: 17, top: 29 }, live: 30, ripe: 55, start: 0.05 }
    };
    const SPREAD = { cutting: 0.04, seed: 0.22 };
    /* one plant in one garden. o: { summer ×0.6..1.6, from: 'cuttings'|'seeds', plant: number, t: season progress 0..1 } */
    function yarrow(origin, garden, o) {
      o = o || {}; const A = ORIGIN[origin] || ORIGIN.coast, g = GARDEN[garden] ? garden : 'coast', m = clamp(num(o.summer, 1), 0.6, 1.6), t = clamp(num(o.t, 1), 0, 1), days = GARDEN[g].season * m;
      const lives = days >= A.live, seeds = o.from === 'seeds', r = rng(num(o.plant, 1) * 389 + A.alt * 7 + (seeds ? 0 : 1)), own = clamp(1 + (seeds ? SPREAD.seed : 0) * gauss(r), 0.4, 1.7);
      /* cuttings carry one plant's own genes to all gardens: "own" is the same in each; only small luck differs */
      const luck = 1 + SPREAD.cutting * clamp(gauss(rng(num(o.plant, 1) * 71 + GARDEN[g].alt + A.alt)), -2, 2) * (o.exact ? 0 : 1);
      /* a shorter summer cuts the stem short, a longer one adds a little; no change at ×1, where the measured height stands */
      const fit = m < 1 ? 1 - 0.8 * (1 - m) * clamp(A.ripe / GARDEN[g].season, 0.2, 1.2) : 1 + 0.25 * (m - 1) * clamp(A.ripe / GARDEN[g].season, 0.2, 1.2);
      const full = A.cm[g] * fit * own * luck, rosette = g === 'mid' && origin === 'top' || !lives;
      const day = t * days, begin = A.start * Math.min(days, 150), end = Math.min(days, begin + 0.75 * A.ripe), k = clamp((day - begin) / Math.max(1, end - begin), 0, 1), rise = k * k * (3 - 2 * k);
      const frost = !lives ? 0.75 : 1, alive = lives || t < frost, ripe = lives ? clamp((days - 0.8 * A.ripe) / (0.2 * A.ripe), 0, 1) : 0;
      return { origin, garden: g, alive, survives: lives, full: lives ? full : 0, height: alive ? full * rise * (lives ? 1 : 0.8) : 0, flowers: lives && !rosette && day > begin + 0.45 * A.ripe, ripeSeed: rosette ? 0 : ripe * clamp((day - 0.8 * A.ripe) / (0.2 * A.ripe), 0, 1), rosette, seasonDays: days, measured: A.cm[g] };
    }
    /* the nine plots: plots[garden][origin] */
    function plots(o) { const out = {}; for (const g of ['coast', 'mid', 'top']) { out[g] = {}; for (const a of ['coast', 'mid', 'top']) out[g][a] = yarrow(a, g, o); } return out; }
    /* which does best in a garden: it must live; then ripe seed counts, and size beside the tallest there (est. weights).
       'same' when the first two are level, 'none' when none lives */
    const still = (a, garden, o) => yarrow(a, garden, Object.assign({}, o, { t: 1, exact: true, from: 'cuttings' }));
    function doing(origin, garden, o) { const y = still(origin, garden, o), top = Math.max(1, ...['coast', 'mid', 'top'].map(a => still(a, garden, o).full)); return y.survives ? (0.2 + 0.8 * y.ripeSeed) * (0.3 + 0.7 * y.full / top) : 0; }
    function bestIn(garden, o) { const s = ['coast', 'mid', 'top'].map(a => [doing(a, garden, o), a]).sort((x, y) => y[0] - x[0]); return s[0][0] <= 0 ? 'none' : near(s[0][0], s[1][0], 0.05) ? 'same' : s[0][1]; }
    function tallestIn(garden, o) { const s = ['coast', 'mid', 'top'].map(a => [still(a, garden, o).full, a]).sort((x, y) => y[0] - x[0]); return s[0][0] <= 0 ? 'none' : near(s[0][0], s[1][0], 0.07) ? 'same' : s[0][1]; }
    /* two pairs that look alike when found (a tall and a short plant). Grown side by side, A evens out (place), B does not (genes) */
    const MYSTERY = { A: [{ origin: 'mid', found: 'coast' }, { origin: 'mid', found: 'top' }], B: [{ origin: 'mid', found: 'coast' }, { origin: 'top', found: 'top' }] };
    function mystery(which, garden, t) {
      const P = MYSTERY[which === 'B' ? 'B' : 'A'], g = GARDEN[garden] ? garden : 'coast';
      const found = P.map(x => yarrow(x.origin, x.found, { exact: true }).height), grown = P.map(x => yarrow(x.origin, g, { exact: true, t: num(t, 1) }).height), end = P.map(x => yarrow(x.origin, g, { exact: true }).height);
      return { found, grown, end, answer: P[0].origin === P[1].origin ? 'place' : 'genes', tells: P[0].origin === P[1].origin || !near(end[0], end[1], 0.15) };
    }
  
    /* ============================================================
       5. COAT — the Himalayan rabbit
       [S] Ear skin of rabbits: about 15 °C in a 5 °C room (link.springer.com BF02939012);
           23, 28.7 and 36.2 °C on average in rooms of 15, 20 and 25 °C (infrared
           and thermocouple study of the rabbit's ear). Between and beyond: est.
       [S] In this kind the dark-colour maker (tyrosinase) carries one changed
           building block (TYR p.E294G, 2021) and works when cool, not at body heat
           (Kidson & Fabian 1981, Himalayan mouse: best at 15 to 25 °C).
       DISPUTED: the switch point. Textbooks say about 33 °C skin, web pages 30 to
           35 °C, and Danneel (1941, cited by Kidson & Fabian) saw no colour above
           25 °C in skin tests. 33 °C is used, est.: with 25 °C the black ears
           of an ordinary 20 °C hutch could not be.
       est.: skin of nose, paws, tail and back, what a trim and a pack do to it,
       hair speed 0.6 mm a day (measured in a possum, 0.58–0.63), new coat share.
       ============================================================ */
    const COAT = { body: 39, turn: 33, soft: 0.6, hair: 28, perWeek: 4.2, lag: 0.7, hold: 0.7 };
    const EAR = [[0, 11], [5, 15], [15, 23], [20, 28.7], [25, 36.2], [30, 37.6], [35, 38.6]];
    const earSkin = T => { T = clamp(T, 0, 35); for (let i = 1; i < EAR.length; i++) if (T <= EAR[i][0]) { const a = EAR[i - 1], b = EAR[i]; return a[1] + (b[1] - a[1]) * (T - a[0]) / (b[0] - a[0]); } return EAR[EAR.length - 1][1]; };
    const PARTS = ['ear', 'nose', 'paw', 'tail', 'back', 'patch'];
    /* skin in °C. patch = the trimmed place on the back; hair 0..1 of its fur is back */
    function skin(part, hutch, hair) {
      const T = clamp(num(hutch, 20), 0, 35), e = earSkin(T), mix = k => e + (38.4 - e) * k;
      if (part === 'ear') return e; if (part === 'paw') return mix(0.12); if (part === 'nose') return mix(0.25); if (part === 'tail') return mix(0.28);
      const k = part === 'patch' ? 0.80 + 0.10 * clamp(num(hair, 0), 0, 1) : 0.90; return T + (COAT.body - T) * k;
    }
    /* under a pack the skin comes most of the way to the pack */
    const packed = (t, pack) => t + (clamp(pack, 5, 40) - t) * COAT.hold;
    /* colour of hair made at a skin temperature: 0 white .. 1 black */
    const dark = (t, kind) => kind === 'black' ? 1 : kind === 'white' ? 0 : 1 / (1 + Math.exp((t - COAT.turn) / COAT.soft));
    const word = c => c > 0.75 ? 'black' : c < 0.25 ? 'white' : 'grey';
    const coatP = p => ({ place: p.place === 'ear' || p.place === 'none' ? p.place : 'back', pack: clamp(num(p.pack, 15), 5, 40), hutch: clamp(num(p.hutch, 20), 0, 35), kind: p.kind === 'black' || p.kind === 'white' ? p.kind : 'himalayan', raised: clamp(num(p.raised, 18), 0, 35), weeks: clamp(num(p.weeks, 6), 0, 10) });
    /* the trimmed place (back or one ear; back when there is no pack) and the rest of the coat after some weeks.
       Old hair is dead and keeps its colour; only new hair takes the colour of its days. */
    const coat = memo(300, p => { const q = coatP(p); return Object.values(q).join('|'); }, p => {
      const q = coatP(p), trim = q.place === 'ear' ? 'ear' : 'patch', n = 40; let len = 0, sum = 0; const tips = [];
      const skinNow = h => { const t = trim === 'ear' ? skin('ear', q.hutch) : skin('patch', q.hutch, h); return q.place === 'none' ? t : packed(t, q.pack); };
      for (let i = 0; i < n; i++) { const w = q.weeks * (i + 1) / n; if (w <= COAT.lag || len >= COAT.hair) continue; const add = Math.min(COAT.hair - len, COAT.perWeek * q.weeks / n), c = dark(skinNow(len / COAT.hair), q.kind); len += add; sum += add * c; tips.push(c); }
      const parts = {}, moult = 0.08 * q.weeks * clamp(q.weeks / 10, 0, 1);                                // up to 0.8 of the coat is new by week 10 (est.)
      for (const k of ['ear', 'nose', 'paw', 'tail', 'back']) { const old = dark(skin(k, q.raised), q.kind), now = dark(skin(k, q.hutch), q.kind); parts[k] = { skin: skin(k, q.hutch), colour: old + (now - old) * moult, newHair: now, word: word(old + (now - old) * moult) }; }
      const c = len > 0 ? sum / len : 0, t = skinNow(len / COAT.hair);
      return { trim, skin: t, length: len, colour: c, word: len > 0 ? word(c) : 'none', works: q.kind === 'himalayan' ? dark(t, q.kind) : q.kind === 'black' ? 1 : 0, parts, weeks: q.weeks };
    });
    /* what colour comes in on the trimmed place: 'white' | 'black' | 'grey' | 'none' (no new hair yet) */
    const newHair = p => coat(Object.assign({}, p, { weeks: num(p && p.weeks, 6) })).word;
    /* parts from the coolest skin up: where a kitten, born white from a warm womb, darkens first */
    const coolest = hutch => PARTS.filter(k => k !== 'patch').map(k => [k, skin(k, hutch)]).sort((a, b) => a[1] - b[1]);
  
    return {
      rng, warmth,
      KIND, ENV, seedling, seedlingAt, whichTaller, whichHeavier, waterShare,
      POT, potsOf, saltOf, saltHarm, foodShare, suits, testRun, differs, fair, best, whichPot,
      PEA, reach, pea, peaAt, catchUp,
      GARDEN, ORIGIN, SPREAD, yarrow, plots, doing, bestIn, tallestIn, MYSTERY, mystery,
      COAT, PARTS, earSkin, skin, packed, dark, coat, newHair, coolest
    };
  })();

  /* ============================================================
     THE EXPERIMENT — set-ups, settings, the run
     ============================================================ */
  const M = M4, PI = Math.PI;
  const SETUPS = [
    { value: 'environment', label: 'A bean in a dark box', teaches: ['E4.1'] },
    { value: 'test', label: 'How much plant food is best?', teaches: ['E4.2'] },
    { value: 'genes', label: 'Best care for a short pea', teaches: ['E4.3'] },
    { value: 'compare', label: 'Carry one plant up a mountain', teaches: ['E4.4', 'E4.5'] },
    { value: 'coat', label: 'A cool pack on a white rabbit', teaches: ['E4.5'] }
  ];
  const BASE = { setup: 'environment',
    box: 1, day: 0, till: 10, water: 30, air: 24, seed: 'bean',
    d1: 0, d2: 1, d3: 3, d4: 10, plants: 3, heater: false, wet: 30, batch: 1,
    seedL: 'tall', seedR: 'short', careL: 0.5, careR: 1, drops: 0,
    pair: 'none', garden: 'top', qg: 'top', summer: 1, from: 'cuttings', year: 0,
    place: 'back', pack: 15, hutch: 20, weeks: 0, kind: 'himalayan', view: 'fur' };
  /* What the student's hand moves in each experiment. A new run (Reset, Predict again, another setting) puts it back to where
     the experiment began: BASE, or the value its ready-made settings gave (kept in p.home). Everything else stays as it was set.
     A value that was given since the last picture (a preset, a link) is a new start and stays; one that the run has already shown is where the hand left it.
     A slider moved after a result (the clock S.t runs on) changes only itself: the month stays August while the soil gets deeper. */
  const HANDS = { environment: ['day'], test: ['day'], genes: ['day'], compare: ['year'], coat: ['weeks'] };
  const preset = o => Object.assign({}, BASE, o, { home: Object.values(HANDS).flat().filter((k, i, a) => a.indexOf(k) === i && o && k in o).map(k => k + '=' + o[k]).join(';') });
  /* the right answer of a quiz question is written first above; here it moves to another place, a different one each time */
  const MIX = Q => Q.map((q, i) => { const k = [2, 0, 3, 1, 3, 1][i % 6] % q.options.length, o = q.options.filter((_, j) => j !== q.answer); o.splice(k, 0, q.options[q.answer]); return Object.assign({}, q, { options: o, answer: k }); });
  const noteHands = S => { const W = S.handWas = S.handWas || {}; Object.values(HANDS).flat().forEach(k => { W[k] = S.p[k]; }); };
  const goHome = S => { const p = S.p, W = S.t > 0 && S.homeFor === p.setup ? null : S.handWas, H = {}; S.homeFor = p.setup; String(p.home || '').split(';').forEach(q => { const e = q.split('='); if (e[1] != null) H[e[0]] = +e[1]; }); (HANDS[p.setup] || []).forEach(k => { if (W && p[k] === W[k]) p[k] = k in H ? H[k] : BASE[k]; }); noteHands(S); };
  /* a slider or a switch tells the lab that something has changed, unless it says that it need not */
  /* choices that bring other controls with them: the deck is built again, and the button keeps the focus */
  const DECK = ['pair', 'place'], keepFocus = () => { const k = document.activeElement && document.activeElement.closest && document.activeElement.closest('.ctl'); if (!k) return; const key = k.dataset.key; requestAnimationFrame(() => { const b = document.querySelector('.ctl[data-key="' + key + '"] button[aria-pressed="true"], .ctl[data-key="' + key + '"] input'); if (b) b.focus({ preventScroll: true }); }); };
  const LIVE = G => G.map(g => Object.assign({}, g, { items: g.items.map(it => Object.assign({}, it, (!it.type || it.type === 'toggle') && it.restructure === undefined && !it.display ? { restructure: true } : null, DECK.indexOf(it.key) >= 0 ? { rebuild: true, onChange: keepFocus } : null)) }));
  const is = (...a) => S => a.indexOf(S.p.setup) >= 0;
  const f0 = v => v.toFixed(0), f1 = v => v.toFixed(1), f2 = v => v.toFixed(2), neg = s => String(s).replace('-', '−'), fn = v => String(Math.round(v * 10) / 10);
  const HOME = { environment: [-1.55, 0.14], test: [-1.55, 0.16], genes: [-1.55, 0.10], compare: [-1.57, 0.20], coat: [-1.50, 0.12] };
  const hash = (i, j, k) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul((k || 0) | 0, 1440662683) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  /* once the student has predicted, the lab waits for the student's hand */
  const stepAsks = S => { const R = window.__R; return !!(R && R.S === S && R.wtOn && !R.wtShown); }, asking1 = S => !!A3() && A3().asked(S) === 'run';          // a guided step has asked · a guess is made and its test is still to come
  const mine = S => !!A3() && (['run', 'told', 'again'].indexOf(A3().asked(S)) >= 0 || stepAsks(S));          // the student's hand starts it, never the clock
  /* the last day of each run, and the setting that carries the time */
  const TIME = { environment: ['day', 10], test: ['day', 28], genes: ['day', 60], compare: ['year', 1], coat: ['weeks', 6] };
  const LAST = { environment: 30, test: 28, genes: 60, compare: 1, coat: 10 };

  function setup(S) {
    const p = S.p; goHome(S); if (!S.cam || S.camFor !== p.setup) { const h = HOME[p.setup]; S.cam = Camera({ theta: h[0], phi: h[1], dist: 5, target: [0, 0, 0.6], fov: 0.66 }); S.camFor = p.setup; S.cam.minDist = 1; S.cam.maxDist = 14; }
    S.ta = 0; S.drag = false; S.own = false; ['plants', 'batch', 'd1', 'd2', 'd3', 'd4', 'drops'].forEach(k => { p[k] = Math.round(p[k]); });
    const k = TIME[p.setup][0]; p[k] = clamp(p[k], 0, LAST[p.setup]); S.t0 = p[k]; S.now = p[k];
    /* the first act of the hand: the box pulled over, the lever set, the tray carried up, the pack laid on. 0 = not yet, 1 = done */
    S.act = p[k] > 0 ? 1 : 0; S.look = 0; S.lift = 0; S.puff = 0;
    if (p.setup === 'environment' && p.box < .02) S.act = 1; if (p.setup === 'coat' && p.place === 'none') S.act = 1; if (p.setup === 'test') S.act = 1; if (p.setup === 'genes' && Math.abs(p.careR - .5) < .03) S.act = 1;
  }
  /* left alone (before a prediction, or after "just run it") the hand is played by the lab; after a prediction nothing moves by itself */
  function step(S, dt) { noteHands(S);
    const p = S.p, k = TIME[p.setup][0], end = p.setup === 'environment' ? p.till : TIME[p.setup][1], hand = mine(S) || S.own; S.ta += dt; S.puff = Math.max(0, S.puff - dt);
    if (!hand && !S.drag && S.ta > .8) {
      if (S.act < 1) S.act = Math.min(1, S.act + dt / 1.8);
      else if (p[k] < end && S.t0 < end) p[k] = Math.min(end, p[k] + dt * end / 10);
      else if (S.look < 1) S.look = Math.min(1, S.look + dt / 1.2);
    }
    S.now += (p[k] - S.now) * (1 - Math.exp(-dt * 10)); if (Math.abs(S.now - p[k]) < LAST[p.setup] * .002) S.now = p[k];
  }
  const isUp = S => S.look > .85;

  /* ---------------- what each set-up reads from the model ---------------- */
  const envP = (p, box) => ({ seed: p.seed, box, water: p.water, air: p.air });
  const beans = S => [M.seedlingAt(envP(S.p, 0), S.now), M.seedlingAt(envP(S.p, S.act < 1 ? 0 : S.p.box), S.now)];
  const hcm = v => v < 10 ? f1(v) : f0(v);
  const tallerAt = S => M.whichTaller(envP(S.p, S.p.box), S.p.till);
  const testP = p => ({ food: [p.d1, p.d2, p.d3, p.d4], plants: p.plants, water: p.wet, heater: !!p.heater, what: 'food', batch: p.batch });
  const doses = p => [p.d1, p.d2, p.d3, p.d4];
  /* which pot has the biggest plants? judged by the very weights that stand over the pots on day 28: one clear leader, two or more level at the top (within 5 %), or all four alike */
  const potMeans = p => M.testRun(testP(p)).pots.map(q => q.plants.reduce((s, l) => s + l.days[28].mass, 0) / q.plants.length);
  const potKey = p => { const m = potMeans(p), top = Math.max(...m), low = Math.min(...m), lead = m.map((v, i) => i).filter(i => m[i] >= .95 * top); return !M.differs(testP(p)).length || low > .87 * top ? 'same' : lead.length > 1 ? 'tie' : String(lead[0]); }, leaders = p => { const m = potMeans(p), top = Math.max(...m); return m.map((v, i) => i).filter(i => m[i] >= .95 * top); };
  /* how does the right pea end? by its height and its pods beside the left one's */
  const peaKey = p => { const a = M.peaAt(peaL(p), 60), b = M.peaAt(peaR(p), 60), r = b.height / a.height; return r > 1.12 ? 'taller' : r > .88 ? 'catches' : b.pods > a.pods ? 'healthier' : 'poorer'; };
  const peaL = p => ({ seed: p.seedL, care: p.careL, drops: 0 }), peaR = p => ({ seed: p.seedR, care: p.careR, drops: p.drops });
  const peas = S => [M.peaAt(peaL(S.p), S.now), M.peaAt(Object.assign(peaR(S.p), S.act < 1 ? { care: .5 } : {}), S.now)];
  const GARD = ['coast', 'mid', 'top'], PLACE = { coast: 'at the coast', mid: 'half-way up', top: 'at the top' }, ALT = { coast: 30, mid: 1400, top: 3050 }, WHO = { coast: 'coast plant', mid: 'mid-mountain plant', top: 'mountain-top plant' };
  const bestSay = (g, b) => g === 'coast' ? 'At the coast the coast plant did best: it is far the tallest' : g === 'mid' ? (b === 'mid' ? 'Half-way up the mid-mountain plant did best: its seed ripened in time' : b === 'coast' ? 'In this long summer the coast plant did best even half-way up' : 'Half-way up no plant did clearly better') : b === 'top' ? 'At the top the coast plant died, and only the mountain-top plant ripened seed' : b === 'mid' ? 'In this long summer the mid-mountain plant did best at the top' : 'At the top no plant did clearly better';
  const bestWhy = (g, b) => g === 'coast' ? 'The summer is long there, and its genes use all of it. The two mountain plants stop growing early, wherever they stand.' : g === 'mid' ? (b === 'mid' ? 'The coast plant grew just as tall there, but the summer ended before most of its seed was ripe. The mountain-top plant stayed low.' : b === 'coast' ? 'With so long a summer the coast plant ripens its seed half-way up too, and it is a little taller.' : 'With a longer summer the coast plant ripens much of its seed too, so the mid-mountain plant loses its lead.') : b === 'top' ? 'It starts early and wastes no time: its genes fit a short summer. The coast plant was still growing when the frost came.' : b === 'mid' ? 'With more time the mid-mountain plant ripens seed too, and it is as tall as any there.' : 'With more time the mid-mountain plant ripens its seed too, so the mountain-top plant loses its lead.';
  /* which gardens are planted: the coast from the start, the others as the tray passes them */
  const reach = S => { const u = S.act * 2; return [true, u > .9, u > 1.9]; };
  /* until the pieces are planted, the grown parent plants stand at the coast (not when the question is about them) */
  const yt = (S, g) => g === 'coast' && S.act < 1 && S.p.qg !== 'coast' ? .9 : S.now;
  const yar = (p, a, g, t) => M.yarrow(a, g, { summer: p.summer, from: p.from, plant: 1, t });
  const mystP = p => M.MYSTERY[p.pair];
  const coatP = (p, w) => ({ place: p.place, pack: p.pack, hutch: p.hutch, weeks: w == null ? p.weeks : w, kind: p.kind });

  const onPointer = () => {};
  /* a ring moves its thing also while the lab is paused */
  /* a rod, a tile or a net is the student's only once the guess is made: until then the gold rings and their words stay away */
  const askHeld = S => !!A3() && A3().held(S), SETS = (S, id) => id.indexOf('dose') === 0 || id === 'drop' || (id === 'box' && S.act >= 1 && S.p.box >= .02 && S.now < S.p.till - .2) || ((id === 'care' || id === 'carry') && S.act >= 1),          // rings that change the question: they wait until its test is done
    ring = (g, S, at, id, o) => { if (!askHeld(S) && !(asking1(S) && SETS(S, id))) window.GL3.handle(g, S, at, id, o); }, tags = (g, S, list, ...a) => window.GL3.labels(g, S, askHeld(S) ? list.filter(q => !q || q.colour !== '#FFE2A0') : list, ...a);
  function onDrag(S, e) { if (askHeld(S)) return; drag(S, e); const R = window.__R; if (R && R.S === S && !R.playing) for (let i = 0; i < (S.drag ? 1 : 12); i++) step(S, .04); }
  function drag(S, e) {
    const p = S.p, A = A3(), end = e.phase === 'end' || e.phase === 'cancel', al = (a, b, x, y) => A.along(S, e, a, b, x, y); S.drag = !end; S.own = true;
    if (e.id === 'time') { const k = TIME[p.setup][0], R = RAILS[p.setup], v = al([R.x - R.len / 2, R.y, R.z], [R.x + R.len / 2, R.y, R.z], 0, LAST[p.setup]); p[k] = LAST[p.setup] <= 1 ? Math.round(v * 100) / 100 : Math.round(v * 5) / 5; S.t0 = 0; if (S.act < 1) S.act = p.setup === 'compare' || p.setup === 'coat' ? S.act : 1; }
    if (e.id === 'box') { const v = al([BOXX(0), BOXY, BOXZ], [BOXX(1), BOXY, BOXZ], 0, 1); if (S.act < 1) { S.act = v / Math.max(.05, p.box); if (end) { if (v > p.box - .12) S.act = 1; else S.act = 0; } S.act = Math.min(S.act, end ? 1 : .999); } else { const q = Math.round(v * 20) / 20; if (q !== p.box) { p.box = q; S.look = 0; } } }
    if (e.id === 'lift') { S.look = al([LIFT[0], LIFT[1], LIFT[2]], [LIFT[0], LIFT[1], LIFT[2] + LIFT[3]], 0, 1); if (end) S.look = S.look > .45 ? 1 : 0; }
    if (e.id && e.id.indexOf('dose') === 0) { const i = +e.id[4], x = POTX(i) + DOSX, v = Math.round(al([x, DOSY, DOSZ], [x, DOSY, DOSZ + DOSH], 0, 12)); p['d' + (i + 1)] = v; }
    if (e.id === 'care') { const v = al([LEV[0], LEV[1], LEV[2] - LEV[3] / 2], [LEV[0], LEV[1], LEV[2] + LEV[3] / 2], 0, 1); if (S.act < 1) { S.act = clamp((v - .5) / ((p.careR - .5) || 1), 0, .999); if (end) S.act = S.act > .82 ? 1 : 0; } else p.careR = Math.round(v * 20) / 20; }
    if (e.id === 'drop' && e.phase === 'start') { p.drops = (Math.round(p.drops) + 1) % 4; S.puff = 1; }
    if (e.id === 'carry') { const G = window.GL3; let best = 0, bd = 1e9; for (let i = 0; i <= 60; i++) { const q = G.at(S, PATH(i / 60)), d = Math.hypot(q.x - e.x, q.y - e.y); if (d < bd) { bd = d; best = i / 60; } } S.act = Math.max(S.act >= 1 ? 1 : 0, best); if (end && p.pair !== 'none' && asking1(S)) { S.act = Math.abs(best - { coast: 0, mid: .5, top: 1 }[p.garden]) < .28 ? 1 : 0; return; } if (end && best > .93) S.act = 1; if (end && p.pair !== 'none' && best > .3) { p.garden = best > .75 ? 'top' : 'mid'; S.act = 1; } if (end && p.pair !== 'none' && best <= .3) { p.garden = 'coast'; S.act = 1; } }
    if (e.id === 'pack') { const Q = PACKAT(p), v = al(PACK0, Q, 0, 1); if (S.act < 1) { S.act = Math.min(v, .999); if (end) S.act = v > .72 ? 1 : 0; } else { S.look = 1 - v; if (end) S.look = S.look > .35 ? 1 : 0; } }
  }
  /* ============================================================
     THE STAGES
     ============================================================ */
  function drawStage(S, g) { noteHands(S); ({ environment: drawBeans, test: drawPots, genes: drawPeas, compare: drawMountain, coat: drawRabbit })[S.p.setup](S, g); }
  const UP = [Math.PI / 2, 0, 0], WHITE = '#F4F7FB', GOOD = '#7CF0B0', COOL = '#9CD0FF', HOT = '#FFB98A', GOLD = '#FFE2A0';
  /* the rails of time: where they lie, how long they are, what is printed on them */
  const RAILS = {
    environment: { x: 0, y: -.62, z: .035, len: 1.9, ticks: [0, 5, 10, 15, 20, 25, 30].map(d => [d / 30, d ? String(d) : 'day 0']) },
    test: { x: 0, y: -.62, z: .035, len: 2.2, ticks: [0, 7, 14, 21, 28].map(d => [d / 28, d ? String(d) : 'day 0']) },
    genes: { x: 0, y: -.62, z: .035, len: 1.9, ticks: [0, 10, 20, 30, 40, 50, 60].map(d => [d / 60, d ? String(d) : 'day 0']) },
    compare: { x: 0, y: -1.02, z: .04, len: 2.4, ticks: [[0, 'planted'], [.33, 'a third of its summer'], [.66, 'two thirds'], [1, 'autumn']] },
    coat: { x: -.05, y: -.92, z: .04, len: 1.9, ticks: [0, 2, 4, 6, 8, 10].map(d => [d / 10, d ? String(d) : 'week 0']) }
  };
  const railOf = (K, k) => { const R = RAILS[k]; return A3().rail(K, { len: R.len, w: .13, at: [R.x, R.y, R.z - .03], rot: [.55, 0, 0], ticks: R.ticks }); };
  function railHandle(S, g, G, words) { const p = S.p, R = RAILS[p.setup], k = TIME[p.setup][0], at = [R.x + (S.now / LAST[p.setup] - .5) * R.len, R.y - .02, R.z + .03]; ring(g, S, at, 'time', { r: 13 }); void k; return { at, r: 13, text: words, side: 'b', colour: GOLD }; }

  /* ---------------- 1 · two beans on two balances ----------------
     1 unit = 40 cm. The box comes from the right and is lifted straight up. */
  const CMB = 1 / 40, PX = [-.52, .52], BOXX = b => .52 + (1 - b) * .86, BOXY = -.24, BOXZ = .50, LIFT = [.52, -.235, 1.12, .30];
  function drawBeans(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, held = A.held(S), B = beans(S);
    const sc = G.scene(S, 'beans' + p.seed, K => {
      D3().backdrop(K, { top: '#8FA3AF', mid: '#8FA3AF', low: '#70848F' }); K.lab({ w: 3.0, d: 1.9, top: 'wood', room: .9, at: [0, -.05, 0] }); const rl = railOf(K, 'environment');
      /* the lamp over the open bean: light that reaches both sides of the bench */
      K.rod([-1.10, .34, 0], [-1.10, .34, 1.42], .014, 'castIron'); K.rod([-1.10, .34, 1.42], [-.62, .12, 1.42], .012, 'castIron'); K.cyl(.09, .02, 'castIron', { at: [-1.10, .34, .0] }); K.lathe([[.03, .10], [.06, .09], [.17, 0], [.155, 0], [.05, .075]], 'castIron', { at: [-.60, .10, 1.32], m: { side: K.T.DoubleSide } }); K.sphere(.045, 'glow', { at: [-.60, .10, 1.33], m: { color: '#FFF3CC' } }); K.lamp('#FFE9BE', 1.6, { at: [-.60, .02, 1.22] });
      const pot = PX.map((x, i) => { const P = A.glassPot(K, .30, .22, .27, { at: [x, 0, .10] }), rt = A.roots(K, .28, .23, { at: [x, -.108, .10 + P.zTop], seed: 3 + i }), sh = A.shoot(K, { kind: p.seed === 'corn' ? 'corn' : 'bean', max: 12, seed: 2 + i, at: [x, 0, .10 + P.zTop - .004] }); K.box([.42, .30, .055], 'plastic', { at: [x, 0, .045], bevel: .01, m: { color: '#3A4550' } }); K.box([.36, .25, .012], 'steel', { at: [x, 0, .083], bevel: .003 }); const m = K.meter('DRIED WEIGHT', { at: [x, -.33, .0], w: .30, h: .16, tilt: .5 }); return { P, rt, sh, m }; });
      /* a ruler between them */
      const H = 48, r = K.screen(.13, H * CMB, { at: [0, .02, .10 + pot[0].P.zTop + H * CMB / 2], rot: UP, px: 260, lit: false }); K.box([.14, .012, H * CMB + .01], 'wood', { at: [0, .028, .10 + pot[0].P.zTop + H * CMB / 2], bevel: .002 }); K.box([.05, .05, .10 + pot[0].P.zTop], 'wood', { at: [0, .03, (.10 + pot[0].P.zTop) / 2], bevel: .003 }); r.paint('r', (x, W, Q) => { x.fillStyle = '#F7F1DF'; x.fillRect(0, 0, W, Q); x.fillStyle = '#26303C'; x.font = '700 ' + W * .30 + 'px ' + A.SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let c = 0; c <= H; c++) { const y = Q - c / H * Q, b = c % 10 === 0, m = c % 5 === 0; x.fillRect(0, y - (b ? 2.5 : 1), W * (b ? .28 : m ? .2 : .11), b ? 5 : 2); x.fillRect(W * (1 - (b ? .28 : m ? .2 : .11)), y - (b ? 2.5 : 1), W, b ? 5 : 2); if (b && c && c < H) x.fillText(c, W / 2, y); } });
      /* the dark box: open at its left side, so that a half-closed box lets light in from the left */
      const bx = K.group(), c = { in: bx, m: { color: '#2C3238', roughness: .85 } }; K.box([.02, .46, 1.10], 'matt', Object.assign({ at: [.27, 0, .55] }, c)); [-1, 1].forEach(s => K.box([.54, .02, 1.10], 'matt', Object.assign({ at: [0, s * .23, .55] }, c))); K.box([.56, .48, .02], 'matt', Object.assign({ at: [0, 0, 1.10] }, c)); const flap = K.box([.02, .46, 1.10], 'matt', Object.assign({ at: [-.27, 0, .55] }, c)); K.torus && K.torus(.05, .010, 'brass', { in: bx, at: [0, 0, 1.15], rot: UP }); const lab = K.screen(.40, .11, { in: bx, at: [0, -.2415, .80], rot: UP, px: 512, lit: false }); lab.paint('l', (x, W, Q) => { x.fillStyle = '#F6EFD8'; x.fillRect(0, 0, W, Q); x.fillStyle = '#26303C'; x.font = '700 ' + Q * .56 + 'px ' + A.SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('DARK BOX', W / 2, Q * .54); });
      return s => {
        const q = s.p, D = beans(s), hd = A.held(s), b = q.box * s.act, dn = .10 + pot[0].P.zTop; rl.mark(s.now / 30); D.forEach((d, i) => { const o = pot[i], k = Math.min(1, d.height / 6), cornj = q.seed === 'corn'; o.P.wet(clamp(q.water / 55, 0, 1.1), 0); o.rt.set(d.root / 24, d.alive ? 0 : .8); o.sh.set({ h: d.height * CMB, joints: d.height < .5 ? 0 : cornj ? clamp(1 + s.now / 5, 1, 7) : clamp(1 + s.now / 5, 1, 7), thick: d.thick * .1 * CMB / 2 * 2.2, leaf: cornj ? .10 + .30 * Math.min(1, d.leafArea / 60) + (i && b > .9 ? .05 : 0) : clamp(Math.sqrt(Math.max(.05, d.leafArea) / (3 * (1 + s.now / 5))) * 2.3 * CMB, .008, .24), green: d.green, brown: d.alive ? 0 : .85, lean: -Math.min(1, d.lean / 60), fall: d.fallen ? clamp(1 - d.stand / Math.max(1, d.height), 0, 1) : 0, store: d.height > .3 ? d.storeShare : 0 }); void k; o.m.show(hd || (i && q.box > .4 && s.look < .5 && s.act >= 1) ? '?' : f2(d.mass), 'g', i ? COOL : HOT); });
        bx.position.set(BOXX(b) + .10 * s.look, .56 * s.look, .012 + .05 * Math.sin(PI * s.look)); bx.visible = q.box > .01 || s.act < 1; flap.visible = b > .9; void dn;
      };
    }, { id: 'beans', focus: [0, 0, .55], radius: 1.7, light: [-.75, -.75, .95], env: .8, frame: [[-1.25, -.70, 0], [1.42, .3, 1.72]], frameN: [[-.98, -.70, -.30], [1.36, .3, 1.7]], view: { theta: -PI / 2 + .02, phi: .13 } });
    G.draw(g, S, sc, {}); const b = p.box * S.act, hid = p.box > .4 && S.look < .5 && S.act >= 1; if (p.box > .01 && !held) { ring(g, S, [BOXX(S.act < 1 ? b : p.box), BOXY, BOXZ], 'box', S.act < 1 ? { r: 13 } : { r: 10 }); if (S.act >= 1) ring(g, S, [BOXX(p.box) + .10 * S.look, LIFT[1] + .56 * S.look, LIFT[2]], 'lift', { r: 13 }); }
    const T = railHandle(S, g, G, S.now < .3 ? 'pull the days' : 'day ' + f0(S.now)), z0 = .10 + .255, st = i => { const d = B[i]; return !d.up ? 'has not come up' : hcm(d.stand) + ' cm ' + (d.fallen ? 'high, it has fallen' : 'tall') + (d.alive ? '' : ', dead'); };
    tags(g, S, [held || S.act >= 1 ? T : null, S.act < 1 && !held && p.box > .01 ? { at: [BOXX(b), BOXY, BOXZ], r: 13, text: 'slide the box', sub: p.box > .95 ? 'right over the bean' : f0(p.box * 100) + ' % closed', side: 'l', colour: GOLD } : null,
      { at: [PX[0], 0, z0 + clamp(B[0].stand * CMB, .02, 1.2)], text: held ? 'in the light' : st(0), sub: held || nar || !B[0].up ? null : 'in the light' + (S.now > 4 ? ', leaves open' : ''), side: 't', colour: HOT },
      S.act >= 1 && p.box > .01 ? hid ? { at: [BOXX(p.box) + .10 * S.look, LIFT[1] + .56 * S.look, LIFT[2]], r: 13, text: 'push the box back', side: 't', colour: GOLD } : { at: [PX[1] + .02 + (S.look > .5 ? .02 : 0), -.02, z0 + clamp(B[1].stand * CMB, .02, 1.2) * .55], text: st(1), sub: nar || !B[1].up ? null : p.box > .9 ? 'in the dark: pale, tiny leaves' : 'light from one side', side: 'r', colour: COOL } : null]);
    const d0 = B[0], d1 = B[1], big = d1.stand / Math.max(.1, d0.stand);
    const sd = p.seed, sds = p.seed === 'corn' ? 'corn seeds' : 'beans', iB = p.box > .95 ? ' in the dark' : ' in the box';
    K0.header(g, held ? 'Two ' + sds + ', sown today: ' + (p.box < .02 ? 'both will stand in the light' : p.box > .95 ? 'one will stand in the light, one in the dark' : 'one in the light, one in a box open to one side') : p.box < .02 ? 'Both ' + sds + ' stand in the light, day ' + f0(S.now) : S.act < 1 ? 'Two ' + sds + ', sown today. Slide the dark box over the right one' : S.now < 1 ? 'The box is over it. Now let the days go by' : hid ? 'Day ' + f0(S.now) + '. What is going on in the box?' : !d1.up && !d0.up ? 'Day ' + f0(S.now) + ': nothing has come up' : !d1.alive ? 'Day ' + f0(S.now) + ': the ' + sd + iB + ' has used up its store and died' : d1.fallen ? 'Day ' + f0(S.now) + ': the ' + sd + iB + ' could not hold itself up' : big > 1.11 ? 'Day ' + f0(S.now) + ': the ' + sd + iB + ' is taller, but ' + (d1.mass < d0.mass * .95 ? 'weighs less' : 'no heavier') : big < .9 ? 'Day ' + f0(S.now) + ': the ' + sd + ' in the light stands taller' : 'Day ' + f0(S.now) + ': both stand about equally tall', 'a dry seed weighs ' + f2(M.KIND[p.seed].mass || .4) + ' g · weights are of the dried plant, without its water');
  }

  /* ---------------- 2 · four pots behind glass ----------------
     1 unit = 45 cm. In front of each pot a measuring glass shows its dose of plant food. */
  const CMT = 1 / 45, POTX = i => (i - 1.5) * .62, DOSX = .20, DOSY = -.26, DOSZ = .03, DOSH = .26;
  function drawPots(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, held = A.held(S), R = M.testRun(testP(p)), day = S.now;
    const sc = G.scene(S, 'pots' + p.plants, K => {
      const T = K.T; void T; D3().backdrop(K, { top: '#8FA3AF', mid: '#8FA3AF', low: '#70848F' }); K.lab({ w: 3.3, d: 1.7, top: 'laminate', room: .9, at: [0, -.05, 0] }); const rl = railOf(K, 'test');
      K.rod([-1.42, .30, 0], [-1.42, .30, 1.22], .014, 'castIron'); K.rod([1.42, .30, 0], [1.42, .30, 1.22], .014, 'castIron'); K.box([2.92, .13, .05], 'steel', { at: [0, .22, 1.24], bevel: .01 }); K.box([2.70, .07, .012], 'glow', { at: [0, .22, 1.21], m: { color: '#FFF6DC' } });
      const P = [0, 1, 2, 3].map(i => { const x = POTX(i), pt = A.glassPot(K, .36, .26, .36, { at: [x - .06, .04, .02] }), rt = A.roots(K, .34, .31, { at: [x - .06, -.088, .02 + pt.zTop], seed: 9 + i }), pl = Array.from({ length: p.plants }, (_, k) => { const n = p.plants, a = k * 2.39996, r = n < 2 ? 0 : .10 * Math.sqrt((k + .5) / n) * 1.25; return A.shoot(K, { kind: 'herb', max: 13, seed: 5 + i * 7 + k, at: [x - .06 + r * Math.cos(a), .04 + r * .7 * Math.sin(a), .02 + pt.zTop - .004] }); }); const gl = K.vessel([[0, .006], [.040, .006], [.044, .012], [.044, DOSH + .02]], { at: [x + DOSX, DOSY, DOSZ - .02], t: .002 }), tag = K.screen(.36, .15, { at: [x - .06, -.115, .115], rot: UP, px: 420, lit: false }); K.box([.37, .004, .16], 'wood', { at: [x - .06, -.110, .115], bevel: .001 }); return { pt, rt, pl, gl, tag }; });
      const ht = K.group({ at: [POTX(3) + .20, .16, .02] }); K.box([.14, .10, .24], 'plastic', { in: ht, at: [0, 0, .12], bevel: .02, m: { color: '#E8E4DA' } }); for (let k = 0; k < 4; k++) K.rod([-.05, -.054, .06 + k * .04], [.05, -.054, .06 + k * .04], .006, 'glow', { in: ht, m: { color: '#FF7A3A' } }); const hl = K.lamp('#FF7A3A', .5, { at: [POTX(3) + .18, -.02, .20] });
      return s => {
        const q = s.p, W = M.testRun(testP(q)), hd = A.held(s), dd = hd ? 0 : Math.min(28, s.now), i0 = Math.floor(dd), f = dd - i0; rl.mark(s.now / 28); ht.visible = !!q.heater; hl.intensity = q.heater ? .5 : 0; const dif = M.differs(testP(q));
        P.forEach((o, i) => { const pot = W.pots[i], salt = pot.salt[i0], brown = pot.plants.reduce((a, l) => a + l.days[i0].brown, 0) / pot.plants.length; o.pt.wet(clamp(q.wet / 50, 0, 1.1), clamp((salt - .8) / 3.6, 0, 1)); const m = pot.plants.reduce((a, l) => a + l.days[i0].mass, 0) / pot.plants.length; o.rt.set(clamp(.12 + .6 * Math.sqrt(m / 1.8), 0, 1) * (i0 ? 1 : .1), brown);
          o.pl.forEach((sh, k) => { const D = pot.plants[k].days, a = D[i0], b = D[Math.min(28, i0 + 1)], z = key => lerp(a[key], b[key], f), h = z('height'), ms = z('mass'); sh.set({ h: Math.max(.004, h * CMT), joints: h < .4 ? 0 : clamp(3 + h * .34, 2, 13), thick: .003 + .0035 * Math.sqrt(ms), leaf: clamp(.045 + .150 * Math.sqrt(ms / 1.8), .02, .22), green: z('green'), brown: a.alive ? z('brown') : 1 }); });
          const ds = doses(q)[i]; o.gl.fill(.008 + ds / 12 * DOSH, '#4FB3C8', .85); const Lines = [ds === 1 ? '1 spoon' : ds ? ds + ' spoons' : 'no food', q.heater && i === 3 ? 'WARMER' : 'same warmth', 'same water'], bad = dif.length > 1; o.tag.paint([Lines.join(), bad].join(), (x, W2, H2) => { x.fillStyle = bad ? '#D8483C' : '#FBF7EA'; x.fillRect(0, 0, W2, H2); x.fillStyle = bad ? '#FFFFFF' : '#26303C'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H2 * .36 + 'px ' + A.SANS; x.fillText(Lines[0], W2 / 2, H2 * .27); x.font = '600 ' + H2 * .23 + 'px ' + A.SANS; x.fillText(Lines[1] + ' · ' + Lines[2], W2 / 2, H2 * .70, W2 * .94); }); });
      };
    }, { id: 'pots', focus: [0, 0, .5], radius: 1.9, light: [-.45, -.85, 1], env: .8, frame: [[-1.42, -.70, 0], [1.42, .3, 1.27]], frameN: [[-1.22, -.70, 0], [1.22, .3, 1.27]], view: { theta: -PI / 2 + .02, phi: .15 } });
    G.draw(g, S, sc, {}); const ds = doses(p); if (!held) ds.forEach((d, i) => ring(g, S, [POTX(i) + DOSX, DOSY, DOSZ + d / 12 * DOSH], 'dose' + i, { r: 9 }));
    const T = railHandle(S, g, G, day < .3 ? 'pull the days' : 'day ' + f0(day)), i0 = Math.min(28, Math.round(day)), H = R.pots.map(q => { const a = q.plants.map(l => l.days[i0]); return { h: a.reduce((s, d) => s + d.height, 0) / a.length, m: a.reduce((s, d) => s + d.mass, 0) / a.length, b: a.reduce((s, d) => s + d.brown, 0) / a.length, dead: a.filter(d => !d.alive).length }; }), dif = M.differs(testP(p)), fin = day > 27.5, w = potKey(p), LD = leaders(p);
    tags(g, S, [T].concat(day > 3 && !held ? H.map((q, i) => ({ at: [POTX(i) - .06, .04, .36 + q.h * CMT], text: f2(q.m) + ' g each', sub: nar ? null : q.dead ? q.dead + ' of ' + p.plants + ' dead' : q.b > .15 ? 'leaf edges brown' : f0(q.h) + ' cm tall', side: 't', colour: fin && (w === String(i) || w === 'tie' && LD.indexOf(i) >= 0) ? GOOD : q.b > .15 ? '#E8B98A' : null })) : !held && !nar ? [{ at: [POTX(0) + DOSX, DOSY, DOSZ + ds[0] / 12 * DOSH], r: 9, text: 'plant food', sub: asking1(S) ? null : 'pull a ring to pour', side: 't', colour: '#A9E4F0' }] : []));
    const say = i => ds[i] ? ds[i] + (ds[i] === 1 ? ' spoon' : ' spoons') : 'no food';
    K0.header(g, held ? 'Four pots, the same seeds, the same water and light' : dif.length > 1 ? 'Not fair: pot 4 has ' + (ds.some(d => d !== ds[0]) ? 'other food and more warmth. Which of the two did it?' : 'more warmth') : day < 1 ? 'Four pots: ' + ds.map((_, i) => say(i)).join(', ') : !fin ? 'Day ' + f0(day) + ' of 28' : w === 'same' ? (dif.length ? 'No clear winner: the pots differ no more than the plants do' : 'Nothing was changed, and the four pots came out alike') : w === 'tie' ? 'Level at the top: ' + LD.map(i => 'pot ' + (i + 1)).join(' and ') : 'Biggest plants: ' + say(+w) + (H[3].b > .15 && ds[3] > ds[+w] ? '. With ' + say(3) + ' the leaves burned' : ''), (p.plants > 1 ? p.plants + ' plants' : 'one plant') + ' in a pot · weights are of the dried plant · white specks: salt from the plant food');
  }

  /* ---------------- 3 · two peas on two sticks ----------------
     1 unit = 1 m. */
  const PEX = [-.62, .62], LEV = [0, -.20, .62, .62];
  function drawPeas(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, held = A.held(S), Q = peas(S), cv = S.act < 1 ? lerp(.5, p.careR, S.act) : p.careR;
    const sc = G.scene(S, 'peas', K => {
      const T = K.T; D3().backdrop(K, { top: '#8FA3AF', mid: '#8FA3AF', low: '#70848F' }); K.lab({ w: 3.4, d: 1.8, top: 'wood', room: .9, at: [0, -.05, 0] }); const rl = railOf(K, 'genes');
      const pl = PEX.map((x, i) => { const P = A.glassPot(K, .30, .24, .28, { at: [x, 0, .01], colour: i ? '#5A7EA8' : '#B8643A' }), rt = A.roots(K, .28, .24, { at: [x, -.118, .01 + P.zTop], seed: 5 + i }), sh = A.shoot(K, { kind: 'pea', max: 21, seed: 3 + i, at: [x + .02, -.015, .01 + P.zTop - .004] }); const h = 2.15; K.rod([x + .035, .02, .01 + P.zTop - .02], [x + .035, .02, .26 + h], .009, 'wood'); const s = K.screen(.055, h, { at: [x + .075, .02, .26 + h / 2], rot: UP, px: 90, lit: false }); s.paint('s', (c, W, H) => { c.fillStyle = '#F4ECD6'; c.fillRect(0, 0, W, H); c.fillStyle = '#26303C'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + W * .52 + 'px ' + A.SANS; for (let k = 0; k <= 20; k++) { const y = H - k * .1 / h * H; c.fillRect(0, y - 2, W * (k % 5 ? .35 : 1), 4); if (k % 5 === 0 && k) c.fillText(k * 10, W / 2, y - W * .42); } }); return { P, rt, sh }; });
      /* the lever of care: light, water and food together */
      K.box([.16, .10, .20], 'castIron', { at: [LEV[0], LEV[1] + .02, .10], bevel: .01 }); K.box([.045, .03, LEV[3] + .16], 'steel', { at: [LEV[0], LEV[1] + .03, LEV[2]], bevel: .006 }); const pt = K.screen(.13, LEV[3] + .10, { at: [LEV[0] - .10, LEV[1] + .02, LEV[2]], rot: UP, px: 200, lit: false }); pt.paint('c', (c, W, H) => { const gr = c.createLinearGradient(0, H, 0, 0); gr.addColorStop(0, '#B99A62'); gr.addColorStop(.5, '#9DBB6A'); gr.addColorStop(1, '#3F9A4A'); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.fillStyle = '#FFF'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + W * .24 + 'px ' + A.SANS; const m = .05 / (LEV[3] + .10); [['best', 1], ['usual', .5], ['poor', 0]].forEach(([t, u]) => c.fillText(t, W / 2, H * (1 - m - u * (1 - 2 * m)))); });
      const knob = K.group(); K.sphere(.045, 'gloss', { in: knob, m: { color: '#D8432F' } }); K.rod([0, .05, 0], [0, 0, 0], .014, 'steel', { in: knob });
      /* the care itself: a lamp and a watering can by the right pea grow brighter and fuller with the lever */
      const lm = K.group({ at: [PEX[1] + .52, .20, 0] }); K.rod([0, 0, 0], [0, 0, 1.75], .014, 'castIron', { in: lm }); K.rod([0, 0, 1.75], [-.30, -.10, 1.75], .012, 'castIron', { in: lm }); K.lathe([[.03, .10], [.06, .09], [.17, 0], [.155, 0], [.05, .075]], 'castIron', { in: lm, at: [-.32, -.11, 1.65], m: { side: T.DoubleSide } }); const bulb = K.sphere(.05, 'glow', { in: lm, at: [-.32, -.11, 1.66], m: { color: '#FFF3CC' } }), ll = K.lamp('#FFE9BE', 1, { at: [PEX[1] + .20, .05, 1.55] }), jug = A.jug(K, .055, .20, { at: [PEX[1] + .32, -.22, .01] }), food = K.jar(.05, .12, { at: [PEX[1] + .48, -.24, .01] });
      const bot = K.group({ at: [PEX[1] - .27, -.26, .01] }); K.lathe([[0, 0], [.035, 0], [.038, .01], [.038, .07], [.014, .09], [.014, .11], [0, .11]], 'glass', { in: bot, m: { opacity: .55, color: '#B58AE0' } }); K.lathe([[0, .11], [.017, .11], [.017, .135], [.012, .165], [0, .17]], 'rubber', { in: bot, m: { color: '#5A3A8A' } }); const dr = K.sphere(.012, 'gloss', { m: { color: '#A87AE0' } });
      /* a round window: a piece of each stem, close up, with its joints */
      const lens = K.group({ at: [0, .42, 1.42] }), ls = K.screen(.78, .78, { in: lens, rot: UP, px: 560, clear: true }); K.mesh(new T.TorusGeometry(.40, .026, 16, 72), 'brass', { in: lens, rot: UP }); K.rod([0, .02, -.42], [0, .02, -1.42], .016, 'brass', { in: lens }); let lk = '';
      return s => {
        const q = s.p, D = peas(s), c = s.act < 1 ? lerp(.5, q.careR, s.act) : q.careR; rl.mark(s.now / 60); D.forEach((d, i) => { const care = i ? c : q.careL; pl[i].P.wet(.25 + .55 * care, 0); pl[i].rt.set(clamp(.1 + s.now / 60 * (.45 + .5 * care), 0, 1), 0); pl[i].sh.set({ h: Math.max(.01, d.height / 100), joints: d.joints, thick: .0022 + d.thick * .0011, leaf: .050 + .075 * clamp(d.thick / 4, .3, 1.1) * Math.min(1, s.now / 12), green: .25 + .75 * d.green, pods: d.pods }); });
        knob.position.set(LEV[0], LEV[1] - .02, LEV[2] + (c - .5) * LEV[3]); bulb.material.color.set(A.css(A.mix([90, 80, 60], [255, 246, 214], c))); ll.intensity = .2 + 2.2 * c; jug.fill(.01 + .17 * c, '#4C9BD0', .8); food.fill(.01 + .09 * c, '#4FB3C8', .9); bot.visible = true; dr.visible = s.puff > 0; dr.position.set(PEX[1] + .02, -.03, lerp(.30 + D[1].height / 100, .62 + D[1].height / 100, s.puff));
        const k2 = D.map(d => d.spacing.toFixed(1) + d.joints + d.thick.toFixed(1)).join('|') + A.held(s); if (k2 !== lk) { lk = k2; ls.paint(k2, (x, W, H) => { x.save(); x.beginPath(); x.arc(W / 2, H / 2, W / 2 - 4, 0, TAU); x.clip(); x.fillStyle = '#EAF0DC'; x.fillRect(0, 0, W, H); const cm = H / 24; D.forEach((d, i) => { const X = W * (i ? .68 : .32), w = 10 + d.thick * 5; x.fillStyle = i ? '#4E8E4A' : '#7FAE58'; x.fillRect(X - w / 2, 0, w, H); if (A.held(s) || d.joints < 3) return; const sp = Math.max(.6, d.spacing) * cm, y0 = H / 2 + sp / 2; for (let y = y0 - Math.ceil(y0 / sp) * sp; y < H + sp; y += sp) { x.fillStyle = '#C9DE9A'; x.beginPath(); x.ellipse(X, y, w * .95, Math.min(9, sp * .3), 0, 0, TAU); x.fill(); } x.strokeStyle = '#26303C'; x.fillStyle = '#26303C'; x.lineWidth = 3; const Y1 = y0 - sp, Y2 = y0, ax = X + (i ? 1 : -1) * (w + 16); x.beginPath(); x.moveTo(ax - 8, Y1); x.lineTo(ax + 8, Y1); x.moveTo(ax - 8, Y2); x.lineTo(ax + 8, Y2); x.moveTo(ax, Y1); x.lineTo(ax, Y2); x.stroke(); x.font = '700 40px ' + A.SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(255,255,255,.88)'; x.fillRect(X - 74, H * .80 - 26, 148, 52); x.fillStyle = '#26303C'; x.fillText(f1(d.spacing) + ' cm', X, H * .80); }); x.restore(); }); }
      };
    }, { id: 'peas', focus: [0, 0, 1], radius: 2.1, light: [-.55, -.85, .9], env: .8, frame: [[-1.10, -.70, 0], [1.22, .4, 2.2]], frameN: [[-1.0, -.70, -.34], [1.15, .4, 2.2]], view: { theta: -PI / 2 + .02, phi: .08 } });
    G.draw(g, S, sc, {}); const kn = [LEV[0], LEV[1] - .05, LEV[2] + (cv - .5) * LEV[3]], bt = [PEX[1] - .27, -.28, .16]; if (!held) { ring(g, S, kn, 'care', S.act < 1 ? { r: 13 } : { r: 11 }); ring(g, S, bt, 'drop', { r: 9 }); }
    const T = railHandle(S, g, G, S.now < .5 ? 'pull the days' : 'day ' + f0(S.now)), nm = i => (i ? p.seedR : p.seedL) + ' seed';
    tags(g, S, [held || S.act >= 1 ? T : null, S.act < 1 && !held ? { at: kn, r: 13, text: p.careR > .5 ? 'push the care up' : 'pull the care down', sub: nar ? null : 'light, water and food together', side: 'l', colour: GOLD } : null].concat([0, 1].map(i => ({ at: [PEX[i], 0, .27 + Math.max(.02, Q[i].height / 100)], text: held || S.now < 1 ? nm(i) : f0(Q[i].height) + ' cm tall', sub: held ? null : S.now < 1 ? null : nar ? nm(i) : nm(i) + ' · ' + Q[i].joints + ' joints' + (Q[i].pods ? ' · ' + Q[i].pods + ' pods' : ''), side: S.now < 1 ? 't' : i ? 'r' : 'l', colour: i ? COOL : HOT }))).concat(!held && !nar ? [{ at: bt, r: 9, text: p.drops ? p.drops + (p.drops > 1 ? ' drops' : ' drop') + ' of stretch signal' : 'stretch signal', side: 'b', colour: '#D9C2F5' }] : []));
    const a = Q[0].height, b = Q[1].height, end = S.now > 57, r = b / Math.max(1, a);
    K0.header(g, held ? 'Two peas, sown on the same day: a tall kind and a short kind'.replace('a tall kind and a short kind', p.seedL === p.seedR ? 'both of the ' + p.seedL + ' kind' : 'a ' + p.seedL + ' kind and a ' + p.seedR + ' kind') : S.act < 1 ? 'The right pea gets its own care. Set the lever' : S.now < 2 ? 'Both are sown. Let the days go by' : !end ? 'Day ' + f0(S.now) + ': left ' + f0(a) + ' cm, right ' + f0(b) + ' cm' : p.drops && r > .88 && r <= 1.12 && p.seedR === 'short' ? 'With the stretch signal the short pea shoots up to ' + f0(b) + ' cm' : r > 1.12 ? 'The right pea is the taller one: ' + f0(b) + ' cm against ' + f0(a) + ' cm' : r > .88 ? 'Both ended about equally tall' : p.seedR === 'short' && p.seedL === 'tall' && peaKey(p) === 'healthier' ? 'Better care gave it more pods, but it stayed ' + f0(b) + ' cm short' : 'Left ' + f0(a) + ' cm, right ' + f0(b) + ' cm', 'the round window shows a piece of each stem, close up: joints, and the space between them');
  }

  /* ---------------- 4 · three gardens up one mountain ----------------
     The mountain is a model; the plants stand at 1 unit = 1.7 m so that they can be seen. */
  const CMY = 1 / 170, GX = [-1.55, 0, 1.55], GZ = [.08, .58, 1.12], OCOL = { coast: '#E8663A', mid: '#E9B923', top: '#3D8BE8' };
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const stair = x => .08 + .50 * sstep(-1.02, -.52, x) + .54 * sstep(.52, 1.02, x) - .22 * sstep(-2.12, -2.45, x), PLOT = (g, o) => [GX[g] + (o - 1) * .34, -.34, GZ[g]];
  const PATH = u => { const x = lerp(GX[0], GX[2], u); return [x, -.70, stair(x) + .13]; };
  function drawMountain(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, held = A.held(S), my = p.pair !== 'none', t = S.now, R = reach(S);
    const sc = G.scene(S, 'mount', K => {
      const T = K.T; K.sky({ elevation: 36, azimuth: 222, clouds: .35, haze: .7, r: 40 }); const rl = railOf(K, 'compare');
      const hf = (u, v) => { const x = (u - .5) * 5.2, y = v * 2.9 - 1.0, b = sstep(-.05, 1.5, y), r = Math.max(0, 1 - Math.abs(y - 1.15) / 1.1); return stair(x) + b * (.12 + .30 * (x + 2.6) / 5.2) * (.6 + .9 * A.fbm(u * 7, v * 5, 4, 4)) + r * r * .75 * sstep(-.9, 2.2, x) * (.45 + 1.0 * A.fbm(u * 11, v * 7, 4, 9)) + .012 * A.fbm(u * 60, v * 34, 2, 3) * (y > -.1 ? 1 : .3); };
      K.terrain(5.2, 2.9, 190, 106, hf, (u, v, z, sl) => { const n = A.fbm(u * 40, v * 24, 3, 5), x = (u - .5) * 5.2, y = v * 2.9 - 1.0; let c = A.mix(A.mix([196, 176, 104], [150, 160, 84], n), [92, 128, 70], sstep(.35, .62, z)); c = A.mix(c, [126, 128, 104], sstep(.95, 1.2, z)); c = A.mix(c, [132, 122, 112], clamp(sl * 2.4 - .5, 0, .8)); if (z > 1.32 - .25 * n && y > .05) c = A.mix(c, [246, 249, 252], sstep(1.30, 1.42, z + .2 * n - .05)); if (x < -2.12) c = [214, 198, 156]; return A.css(c.map(k => k * (.88 + .22 * n))); }, { at: [0, .45, 0], skirt: -.12 });
      K.box([.62, 2.9, .05], 'liquid', { at: [-2.34, .45, -.07], m: { color: '#2F7FA8', opacity: .82 } }); K.box([9.4, 4.4, .04], 'wood', { at: [0, -2.55, -.10], bevel: .01, m: { color: '#A98A62' } }); K.box([6.2, 3.0, .04], 'wood', { at: [0, .4, -.15], bevel: .01, m: { color: '#A98A62' } });
      const wood = []; for (let i = 0; i < 90; i++) { const x = -1.2 + 2.4 * A.hash(i, 1, 4), y = .10 + 1.2 * A.hash(i, 2, 4); wood.push([x, y, hf(x / 5.2 + .5, (y + 1.0) / 2.9) - .01, .14 + .12 * A.hash(i, 3, 4), x < -.5 ? 1 : 0]); } A.grove(K, wood);
      /* nine beds of earth, each with a stake: round, square or pointed top for the plant that grows there */
      const stk = (o, at) => { const c = OCOL[GARD[o]], q = K.group({ at }); K.rod([0, 0, 0], [0, 0, .15], .006, 'wood', { in: q }); if (o === 0) K.sphere(.024, 'gloss', { in: q, at: [0, 0, .16], m: { color: c } }); else if (o === 1) K.box([.042, .042, .042], 'gloss', { in: q, at: [0, 0, .16], bevel: .004, m: { color: c } }); else K.mesh(new T.ConeGeometry(.030, .052, 4).rotateX(PI / 2), 'gloss', { in: q, at: [0, 0, .165], m: { color: c } }); return q; };
      const beds = [0, 1, 2].map(gi => { const b = K.group(); K.box([1.06, .36, .05], 'soil', { in: b, at: [GX[gi], -.34, GZ[gi] - .012], bevel: .01 }); [[1.10, .02, 0, -.19], [1.10, .02, 0, .19]].forEach(q => K.box([q[0], q[1], .07], 'wood', { in: b, at: [GX[gi] + q[2], -.34 + q[3], GZ[gi] - .005], bevel: .003 })); return b; }), stakes = [0, 1, 2].map(gi => [0, 1, 2].map(o => { const q = PLOT(gi, o); return stk(o, [q[0] - .12, q[1] - .13, q[2]]); }));
      const y = A.yarrows(K, 11, { stems: 5, leaves: 10 });
      /* threads: one colour joins the pieces of one plant */
      const thr = [0, 1, 2].map(o => { const P = [0, 1, 2].map(gi => { const q = PLOT(gi, o); return [q[0], q[1] - .17, q[2] + .02]; }), mid = (a, b) => [(a[0] + b[0]) / 2, a[1] - .06, Math.max(a[2], b[2]) + .02 - .12 * o + .10]; return K.tube([P[0], mid(P[0], P[1]), P[1], mid(P[1], P[2]), P[2]], .007, 'glow', { m: { color: OCOL[GARD[o]] }, cast: false }); });
      const tray = K.group(); K.box([.42, .15, .03], 'wood', { in: tray, at: [0, 0, 0], bevel: .006, m: { color: '#7A5636' } }); const cut = [0, 1, 2].map(o => { const q = K.group({ in: tray, at: [(o - 1) * .13, 0, .015] }); K.lathe([[0, 0], [.030, 0], [.040, .05], [.034, .05], [.026, .008], [0, .008]], 'ceramic', { in: q, m: { color: OCOL[GARD[o]] } }); const m = K.mesh(A.featherLeafGeo(T), 'matt', { in: q, at: [0, 0, .05], rot: [0, -1.1, .4 + o], m: Object.assign({}, A.VC, { side: T.DoubleSide, color: '#7FA85A' }) }); m.scale.setScalar(.085); const m2 = m.clone(); m2.rotation.set(0, -1.0, 2.6 + o); q.add(m2); return q; });
      const snow = D3().rain(K, 500, { at: [1.55, .1], w: 1.7, d: 1.7, z0: 1.12, z1: 2.4, snow: true, r: .009 }), wh = K.plane(1.12, .44, 'matt', { at: [GX[2], -.34, GZ[2] + .020], m: { color: '#F6FAFE', transparent: true, opacity: 0 }, cast: false });
      return s => {
        const q = s.p, m = q.pair !== 'none', T0 = s.now, Rr = reach(s), hd = A.held(s); rl.mark(T0); for (let gi = 0; gi < 3; gi++) for (let o = 0; o < 3; o++) { const P = PLOT(gi, o), on = !m && Rr[gi], tg = yt(s, GARD[gi]), d = on ? yar(q, GARD[o], GARD[gi], tg) : null; stakes[gi][o].visible = on; y.set(gi * 3 + o, P[0], P[1], P[2], d ? { h: Math.max(.03, d.height * CMY), stems: d.rosette || d.height < 6 ? 0 : 5, flower: d.flowers ? sstep(.55, .8, tg) : 0, green: .82 - .25 * sstep(.85, 1, tg), brown: d.alive ? 0 : 1, leaf: d.alive ? clamp(.35 + tg * 1.5, 0, 1) : .55 } : { h: .001, stems: 0, leaf: 0 }); }
        if (m) { const X = M.mystery(q.pair, q.garden, T0), Z = GARD.indexOf(q.garden), F = X.found; [0, 1].forEach(i => { const h = GARD.indexOf(mystP(q)[i].found), P = PLOT(h, 1); y.set(9 + i, P[0], P[1] + .02, P[2], { h: F[i] * CMY, green: .8 }); if (s.act >= 1) { const Q2 = PLOT(Z, i ? 2 : 0), H = X.grown[i]; y.set(i, Q2[0], Q2[1], Q2[2], { h: Math.max(.03, H * CMY), stems: H < 6 ? 0 : 5, flower: sstep(.55, .8, T0), green: .8, leaf: clamp(.35 + T0 * 1.5, 0, 1) }); } }); } else [9, 10].forEach(i => y.set(i, 0, 0, 0, { h: .001, stems: 0, leaf: 0 })); y.done();
        thr.forEach(l => { l.visible = !m && s.act >= 1 && T0 > .95; }); const pt = PATH(m && s.act >= 1 ? GARD.indexOf(q.garden) / 2 : s.act); tray.position.set(pt[0], pt[1], pt[2] - .06); cut.forEach((c, o) => { c.visible = m ? o !== 1 : true; }); const fr = sstep(.93, 1, T0); snow.step(s.ta, fr, .4, .1); wh.material.opacity = 0; wh.visible = false; void hd; void beds;
      };
    }, { id: 'mount', focus: [0, 0, .7], radius: 2.9, light: [-.5, -.85, .95], env: .75, frame: [[-2.25, -1.1, 0], [2.25, .4, 1.95]], frameN: [[-2.05, -1.1, 0], [2.05, .4, 1.9]], view: { theta: -PI / 2 + .01, phi: .19 } });
    G.draw(g, S, sc, {}); const carry = PATH(my && S.act >= 1 ? GARD.indexOf(p.garden) / 2 : S.act); if (!held && (S.act < 1 || my)) ring(g, S, carry, 'carry', { r: 13 });
    const LB = [], X = my ? M.mystery(p.pair, p.garden, t) : null, res = t > .9 && S.act >= 1;
    if (held || S.act >= 1) LB.push(railHandle(S, g, G, t < .02 ? 'pull the year along' : t > .98 ? 'autumn' : 'summer goes by')); if (S.act < 1 && !held) LB.push({ at: carry, r: 13, text: my && p.garden === 'coast' ? 'plant them here' : 'carry the pieces', sub: nar ? null : my ? PLACE[p.garden] : 'up to the top', side: 't', colour: GOLD });
    if (!my) [0, 1, 2].forEach(gi => { if (!R[gi]) { LB.push({ at: [GX[gi], -.3, GZ[gi] + .06], text: ['coast garden', 'middle garden', 'top garden'][gi], sub: nar ? null : ALT[GARD[gi]].toLocaleString('en-US') + ' m high', side: 't' }); return; } [0, 1, 2].forEach(o => { const tg = yt(S, GARD[gi]), d = yar(p, GARD[o], GARD[gi], tg), P = PLOT(gi, o); if (held) { if (o === 1) LB.push({ at: [P[0], P[1], P[2] + .10], text: 'coast garden', side: 't' }); } else if (tg > .3) LB.push({ at: [P[0], P[1], P[2] + Math.max(.05, d.height * CMY)], text: d.alive ? d.rosette && tg > .7 ? 'leaves only' : f0(d.height) + ' cm' : 'died', side: 't', colour: OCOL[GARD[o]] === OCOL.coast ? '#FFB99A' : o === 1 ? '#F6DC8A' : '#A9CCFF' }); }); if (!held && yt(S, GARD[gi]) <= .3) LB.push({ at: [GX[gi], -.3, GZ[gi] + .10], text: ['coast garden', 'middle garden', 'top garden'][gi], side: 't' }); });
    else { [0, 1].forEach(i => { const h = GARD.indexOf(mystP(p)[i].found), P = PLOT(h, 1); LB.push({ at: [P[0], P[1], P[2] + X.found[i] * CMY], text: 'plant ' + (i + 1) + ', found ' + PLACE[mystP(p)[i].found], sub: f0(X.found[i]) + ' cm', side: 't', colour: i ? '#A9CCFF' : '#FFB99A' }); if (S.act >= 1 && t > .2) { const Q2 = PLOT(GARD.indexOf(p.garden), i ? 2 : 0); LB.push({ at: [Q2[0], Q2[1], Q2[2] + X.grown[i] * CMY], text: 'its piece: ' + f0(X.grown[i]) + ' cm', side: i ? 'r' : 'l', colour: i ? '#A9CCFF' : '#FFB99A' }); } }); }
    tags(g, S, LB); const b = M.bestIn(p.qg, { summer: p.summer });
    K0.header(g, my ? (S.act < 1 ? 'Two yarrow plants from one mountain, one tall and one short. Why?' : !res ? 'A piece of each, side by side ' + PLACE[p.garden] : !X.tells ? 'Here both stay short, so this garden cannot tell you. Try another' : X.answer === 'place' ? 'Side by side they grow alike: it was the place' : 'Side by side they still differ: it is their genes')
      : held ? 'Wild yarrow from three heights, all growing at the coast' : S.act < 1 ? 'At the coast the coast plant is the tallest. Carry pieces of all three up' : !res ? 'Three plants, three gardens. Each colour is one plant, cut into pieces' : bestSay(p.qg, b), 'a real experiment in California, 1940s · the mountain is a small model, the plants are drawn much larger');
  }

  /* ---------------- 5 · a white rabbit with black ears ---------------- */
  const PACK0 = [-1.30, -.46, .34], PACKAT = p => p.place === 'ear' ? [.30, -.20, 1.12] : [-.22, -.17, .92];
  function drawRabbit(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, held = A.held(S), C = M.coat(coatP(p, S.now)), heat = p.view === 'warmth', none = p.place === 'none';
    const sc = G.scene(S, 'rabbit', K => {
      const T = K.T; D3().backdrop(K, { top: '#8FA3AF', mid: '#8FA3AF', low: '#70848F' }); K.lab({ w: 3.6, d: 2.0, top: 'wood', room: .95, at: [0, -.10, 0] }); const rl = railOf(K, 'coat');
      const hay = K.swarm(1500, new T.CylinderGeometry(.0035, .0035, 1, 4), 'matt', { m: { color: '#FFFFFF' } }), q = new T.Quaternion(), e = new T.Euler(); for (let i = 0; i < 1500; i++) { const a = A.hash(i, 1, 3) * TAU, r = Math.sqrt(A.hash(i, 2, 3)), x = -.05 + 1.12 * r * Math.cos(a), y = -.02 + .52 * r * Math.sin(a); e.set(PI / 2 + (A.hash(i, 3, 3) - .5) * .5, (A.hash(i, 5, 3) - .5) * .4, A.hash(i, 4, 3) * PI); q.setFromEuler(e); hay.at(i, x, y, .012 + .035 * A.hash(i, 6, 3) * (1 - r * .6), [1, .16 + .16 * A.hash(i, 7, 3), 1], q); hay.tint(i, A.css(A.mix([226, 196, 116], [190, 156, 78], A.hash(i, 8, 3)))); } hay.done();
      const rb = A.rabbit(K, { at: [0, 0, .03] });
      /* the pack and its stand */
      const st = K.group({ at: [PACK0[0], PACK0[1], 0] }); K.cyl(.13, .02, 'castIron', { in: st }); K.rod([0, 0, 0], [0, 0, .27], .016, 'steel', { in: st }); K.box([.30, .24, .016], 'steel', { in: st, at: [0, 0, .275], bevel: .004 });
      const pk = K.group(), pb = K.box([.36, .27, .055], 'gloss', { in: pk, bevel: .026, m: { color: '#4FA6E8', roughness: .22, clearcoat: 1, transparent: true, opacity: .93 } }), pl = K.screen(.24, .10, { in: pk, at: [0, -.02, .0290], px: 360, lit: false });
      const m1 = K.meter('HUTCH AIR', { at: [-1.28, .62, .0], rot: [0, 0, .25], w: .40, h: .24, tilt: .4 }), m2 = K.meter('SKIN THERE', { at: [1.18, -.56, .0], rot: [0, 0, -.12], w: .42, h: .25, tilt: .5 });
      /* a round window on one hair root */
      const lens = K.group({ at: [1.42, .10, 1.02] }), ls = K.screen(.80, .80, { in: lens, rot: UP, px: 560, clear: true }); K.mesh(new T.TorusGeometry(.41, .026, 16, 72), 'brass', { in: lens, rot: UP }); K.rod([0, .02, -.43], [0, .02, -1.02], .018, 'brass', { in: lens }); K.cyl(.15, .025, 'castIron', { in: lens, at: [0, .02, -1.02] }); let lk = '';
      return s => {
        const p2 = s.p, D = M.coat(coatP(p2, s.now)), B = M.coat(coatP(Object.assign({}, p2, { hutch: 20 }), 10)), w = clamp(s.now / 8, 0, 1), hd = A.held(s), run = s.act >= 1; rl.mark(s.now / 10); const nat = k => lerp(B.parts[k].newHair, D.parts[k].newHair, w), f = clamp(D.length / 26, 0, 1), sh = p2.place !== 'none';
        const H = p2.view === 'warmth' ? { earN: p2.place === 'ear' && run && s.look < .5 ? D.skin : D.parts.ear.skin, earF: D.parts.ear.skin, nose: D.parts.nose.skin, paws: D.parts.paw.skin, tail: D.parts.tail.skin, body: D.parts.back.skin, patch: p2.place === 'back' && run && s.look < .5 ? D.skin : D.parts.back.skin } : null;
        rb.set({ earN: p2.place === 'ear' && run ? lerp(nat('ear'), D.colour, sstep(.1, .9, f)) : nat('ear'), earF: nat('ear'), nose: nat('nose'), paws: nat('paw'), tail: nat('tail'), body: nat('back'), patch: p2.place === 'back' ? { len: hd ? 0 : f, dark: D.colour } : { len: 1, dark: nat('back') }, heat: H });
        const Q = PACKAT(p2), u = s.act < 1 ? s.act : 1 - s.look, a = sstep(0, 1, u); pk.visible = sh; pk.position.set(lerp(PACK0[0], Q[0], a), lerp(PACK0[1], Q[1], a), lerp(PACK0[2] - .02, Q[2], a) + .30 * Math.sin(PI * a)); pk.rotation.set((p2.place === 'ear' ? 1.2 : .42) * a, (p2.place === 'ear' ? -.35 : -.05) * a, 0); const col = A.warm(p2.pack); pb.material.color.set(A.css(col)); pl.paint('t' + p2.pack, (x, W, Hh) => { x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, W, Hh); x.fillStyle = '#26303C'; x.font = '700 ' + Hh * .62 + 'px ' + A.SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(f0(p2.pack) + ' °C', W / 2, Hh * .54); });
        m1.show(f0(p2.hutch), '°C', WHITE); m2.show(hd || !sh || !run ? '—' : f0(D.skin), '°C', '#FFD27A');
        const kk = [hd, sh, run, D.colour.toFixed(2), f.toFixed(2), Math.floor(s.ta * 5), p2.kind].join(); if (kk !== lk) { lk = kk; ls.paint(kk, (x, W, Hh) => rootPic(x, W, Hh, { len: hd || !run ? 0 : sh ? f : 1, dark: sh ? D.colour : nat('back'), works: hd || !run ? -1 : sh ? D.colour : nat('back'), kind: p2.kind, t: s.ta }, A)); }
      };
    }, { id: 'rabbit', focus: [0, 0, .6], radius: 1.9, light: [-.45, -.85, .95], env: .8, frame: [[-1.52, -.98, 0], [1.86, .3, 1.46]], frameN: [[-1.42, -.98, 0], [1.5, .3, 1.46]], view: { theta: -PI / 2 + .07, phi: .13 } });
    G.draw(g, S, sc, {}); const Q = PACKAT(p), u = S.act < 1 ? S.act : 1 - S.look, a = sstep(0, 1, u), pa = [lerp(PACK0[0], Q[0], a), lerp(PACK0[1], Q[1], a) - .10, lerp(PACK0[2], Q[2], a) + .30 * Math.sin(PI * a) + .02]; if (!held && !none) ring(g, S, pa, 'pack', { r: 13 });
    const open = S.act >= 1 && (none || S.look > .5), wd = C.word, where = p.place === 'ear' ? 'on the ear' : 'on the back', cold = p.pack < 30, pn = cold ? 'cool pack' : p.pack > 35 ? 'warm pack' : 'pack';
    tags(g, S, [held || S.act >= 1 ? railHandle(S, g, G, S.now < .2 ? 'pull the weeks' : 'week ' + f0(S.now)) : null, none ? null : S.act < 1 ? held ? null : { at: pa, r: 13, text: 'lay the ' + pn + ' on', sub: nar ? null : p.place === 'ear' ? 'the trimmed ear' : 'the trimmed patch', side: 't', colour: GOLD } : S.look < .5 ? { at: pa, r: 13, text: 'lift the ' + pn, side: 't', colour: GOLD } : { at: p.place === 'ear' ? [.30, -.10, 1.25] : [-.22, -.12, .95], text: C.length < 1 ? 'no new hair yet' : 'new hair: ' + wd, sub: C.length < 1 ? null : f0(C.length) + ' mm long', side: 't', colour: GOOD },
      heat && !nar ? { at: [.30, -.12, 1.30], text: 'ear ' + f0(C.parts.ear.skin) + ' °C', side: 't' } : null, heat && !nar ? { at: [.86, -.05, .70], text: 'nose ' + f0(C.parts.nose.skin) + ' °C', side: 'r' } : null, heat ? { at: [-.45, -.28, .72], text: 'body ' + f0(C.parts.back.skin) + ' °C', side: 'l' } : null, !nar ? { at: [1.42, .08, .60], text: 'one hair root, very close', side: 'b' } : null, S.act < 1 && !none && !heat ? { at: p.place === 'ear' ? [.30, -.10, 1.25] : [-.22, -.12, .90], text: 'trimmed short', side: p.place === 'ear' ? 'l' : 'r' } : null]);
    const kd = { himalayan: 'white rabbit with black ears', black: 'rabbit of an all-black kind', white: 'rabbit of an all-white kind' }[p.kind];
    K0.header(g, held ? (none ? 'A ' + kd + ', and a hutch at ' + f0(p.hutch) + ' °C' : 'A ' + kd + '. A patch ' + where + ' has been trimmed') : S.act < 1 ? 'Lay the ' + pn + ' ' + where + ', and let the hair grow back' : !open ? 'Week ' + f0(S.now) + ': new hair is growing under the pack' : none ? 'Week ' + f0(S.now) + ' at ' + f0(p.hutch) + ' °C: new hair on the ears comes in ' + tone(C.parts.ear.newHair) + ', on the back ' + tone(C.parts.back.newHair) : S.now < .5 ? 'The patch is still bare' : 'The new hair came in ' + wd + ', on skin of ' + f0(C.skin) + ' °C', 'an old experiment, not one for your pet · the genes are the same in every part of the rabbit');
  }
  const tone = c => c > .75 ? 'black' : c < .25 ? 'white' : 'grey';
  /* one hair in its root: the dark-colour makers at the bottom work when they are cool and stop when they are warm */
  function rootPic(x, W, H, o, A) {
    x.save(); x.beginPath(); x.arc(W / 2, H / 2, W / 2 - 4, 0, TAU); x.clip(); x.fillStyle = '#FBE9DF'; x.fillRect(0, 0, W, H); x.fillStyle = '#CFE4F2'; x.fillRect(0, 0, W, H * .30); x.fillStyle = '#F0C8B4'; x.fillRect(0, H * .30, W, H * .06); const cx = W / 2, yb = H * .80, c = A.css(A.mix([244, 240, 232], [44, 34, 30], clamp(o.dark, 0, 1)));
    x.fillStyle = '#F7D8C8'; x.beginPath(); x.moveTo(cx - 34, H * .30); x.lineTo(cx - 40, yb - 40); x.quadraticCurveTo(cx - 88, yb + 26, cx, yb + 44); x.quadraticCurveTo(cx + 88, yb + 26, cx + 40, yb - 40); x.lineTo(cx + 34, H * .30); x.closePath(); x.fill(); x.strokeStyle = '#D79E86'; x.lineWidth = 5; x.stroke();
    const top = lerp(yb - 70, 8, clamp(o.len * 1.2, 0, 1)); x.fillStyle = c; x.strokeStyle = '#8A7468'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx - 17, yb - 20); x.lineTo(cx - (o.len > .75 ? 9 : 15), top); x.lineTo(cx + (o.len > .75 ? 9 : 15), top); x.lineTo(cx + 17, yb - 20); x.closePath(); x.fill(); x.stroke();
    for (let i = 0; i < 9; i++) { const a = PI * (.08 + .84 * i / 8), X = cx + 50 * Math.cos(a), Y = yb - 10 + 32 * Math.sin(a), on = o.works > .5; x.fillStyle = o.works < 0 ? '#C9B0A4' : on ? '#5A3A2C' : '#EADCD2'; x.strokeStyle = '#7A5C4E'; x.lineWidth = 3; x.beginPath(); x.arc(X, Y, 11, 0, TAU); x.fill(); x.stroke(); if (on) for (let k = 0; k < 4; k++) { const u = (hash(i, k, 3) + o.t * .35) % 1; x.fillStyle = '#2C1E18'; x.beginPath(); x.arc(lerp(X, cx + (hash(i, k, 4) - .5) * 16, u), lerp(Y, yb - 40, u), 3.4, 0, TAU); x.fill(); } }
    x.fillStyle = '#26303C'; x.font = '700 27px ' + A.SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(W * .14, H * .145, W * .72, H * .09); x.fillStyle = '#26303C'; x.fillText(o.works < 0 ? 'colour makers' : o.works > .75 ? 'colour makers at work' : o.works > .25 ? 'half at work' : o.kind === 'white' ? 'no working gene' : 'too warm to work', W / 2, H * .19); x.restore();
  }

  /* ============================================================
     GRAPHS
     ============================================================ */
  function waiting(g, words) { const c = g.ctx; c.clearRect(0, 0, g.w, g.h); c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#A9B6D3'; c.font = '500 13px "IBM Plex Sans",sans-serif'; c.fillText(words || 'This graph appears with your result.', g.w / 2, g.h / 2, g.w - 20); c.restore(); }
  const late = S => { const A = A3(), a = A ? A.asked(S) : 'off'; return a === 'ask' || a === 'run' || (A && A.stepped(S)); }, asking = S => !!A3() && A3().held(S);
  const CA = '#FFB98A', CB = '#8FC8FF', C2 = {}, keep = (k, f) => { if (!C2[k]) { const ks = Object.keys(C2); if (ks.length > 40) delete C2[ks[0]]; C2[k] = f(); } return C2[k]; };
  function plot1(S, g) {
    const p = S.p, K = kit(); if (asking(S)) { waiting(g); return; }
    if (p.setup === 'environment') { if (late(S) && S.look < .5) { waiting(g, 'Push the box back to see the curves.'); return; } const A = M.seedling(envP(p, 0)).days, B = M.seedling(envP(p, p.box)).days, n = Math.floor(S.now), Kk = K.plotKey(g, [{ c: CA, label: 'in the light' }, { c: CB, label: p.box > .02 ? 'in the box' : 'the other pot' }]), P = g.Plot({ xmin: 0, xmax: 30, ymin: 0, ymax: Math.max(20, ...A.map(d => d.stand), ...B.map(d => d.stand)) * 1.1, pad: { t: Kk.t }, xlabel: 'days since sowing', ylabel: 'height, cm', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { [[A, CA], [B, CB]].forEach(([D, c]) => { P.line(D.slice(0, n + 1).map((d, i) => [i, d.stand]), c, 2.6); P.dot(n, D[n].stand, 5, c, '#0B0F18'); }); }); Kk.draw(P); return; }
    if (p.setup === 'test') { const R = M.testRun(testP(p)), C = ['#C9D4EA', '#8FE0B0', '#FFD36B', '#FF9A8A'], n = Math.floor(S.now), ds = doses(p), avg = (q, d) => q.plants.reduce((a, l) => a + l.days[d].mass, 0) / q.plants.length, Kk = K.plotKey(g, ds.map((d, i) => ({ c: C[i], label: 'pot ' + (i + 1) + ': ' + d }))), P = g.Plot({ xmin: 0, xmax: 28, ymin: 0, ymax: Math.max(.5, ...R.pots.map(q => avg(q, 28))) * 1.15, pad: { t: Kk.t }, xlabel: 'days', ylabel: 'grams, dried', xticks: [0, 7, 14, 21, 28], xfmt: f0, yfmt: f1 }).frame(); P.clip(() => R.pots.forEach((q, i) => P.line(Array.from({ length: n + 1 }, (_, d) => [d, avg(q, d)]), C[i], 2.6))); Kk.draw(P); return; }
    if (p.setup === 'genes') { const pr = [peaL(p), peaR(p)], n = Math.floor(S.now), Kk = K.plotKey(g, [{ c: CA, label: p.seedL + ' seed, left' }, { c: CB, label: p.seedR + ' seed, right' }]), P = g.Plot({ xmin: 0, xmax: 60, ymin: 0, ymax: Math.max(60, M.peaAt(pr[0], 60).height, M.peaAt(pr[1], 60).height) * 1.1, pad: { t: Kk.t }, xlabel: 'days since sowing', ylabel: 'height, cm', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => pr.forEach((q, i) => P.line(Array.from({ length: n + 1 }, (_, d) => [d, M.peaAt(q, d).height]), i ? CB : CA, 2.6))); Kk.draw(P); return; }
    if (p.setup === 'compare') { if (p.pair !== 'none') { const X = M.mystery(p.pair, p.garden, S.now), Kk = K.plotKey(g, [{ c: CA, label: 'where it was found' }, { c: CB, label: 'its piece in the garden' }]), P = g.Plot({ xmin: .4, xmax: 2.6, ymin: 0, ymax: 70, pad: { t: Kk.t }, xlabel: 'plant', ylabel: 'height, cm', xticks: [1, 2], xfmt: v => String(Math.round(v)), yfmt: f0 }).frame(); P.clip(() => [0, 1].forEach(i => { P.bar(i + .82, X.found[i], .16, 0, CA); if (S.act >= 1) P.bar(i + 1.18, X.grown[i], .16, 0, CB); })); Kk.draw(P); return; }
      const R = reach(S), Kk = K.plotKey(g, GARD.map(o => ({ c: OCOL[o], label: WHO[o] }))), P = g.Plot({ xmin: -.3, xmax: 2.3, ymin: 0, ymax: 120, pad: { t: Kk.t }, xlabel: 'garden', ylabel: 'height, cm', xticks: [0, 1, 2], xfmt: v => ['coast', 'middle', 'top'][Math.round(v)] || '', yfmt: f0 }).frame(); P.clip(() => GARD.forEach(o => { const q = GARD.map((h, i) => R[i] ? [i, yar(p, o, h, S.now)] : null).filter(Boolean).map(e => [e[0], e[1].alive ? e[1].height : 0]); P.line(q, OCOL[o], 2.6); q.forEach(e => P.dot(e[0], e[1], 5, OCOL[o], '#FFFFFF')); })); Kk.draw(P); return; }
    const n = S.now, D = []; for (let w = 0; w <= n + .001; w += .25) D.push([w, M.coat(coatP(p, w)).length]); const Kk = K.plotKey(g, [{ c: '#F2E3C2', label: p.place === 'none' ? 'new hair' : 'new hair in the trimmed patch' }]), P = g.Plot({ xmin: 0, xmax: 10, ymin: 0, ymax: 45, pad: { t: Kk.t }, xlabel: 'weeks', ylabel: 'length, mm', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.line(D, '#F2E3C2', 2.6); }); Kk.draw(P);
  }
  function plot2(S, g) {
    const p = S.p, K = kit(); if (late(S)) { waiting(g); return; }
    if (p.setup === 'environment') { const n = Math.max(1, Math.floor(S.now)), A = M.seedling(envP(p, 0)).days, B = M.seedling(envP(p, p.box)).days, Kk = K.plotKey(g, [{ c: CA, label: 'in the light' }, { c: CB, label: p.box > .02 ? 'in the box' : 'the other pot' }], 'dashed: what the dry seed weighed'), P = g.Plot({ xmin: 0, xmax: 30, ymin: 0, ymax: Math.max(.6, ...A.map(d => d.mass)) * 1.1, pad: { t: Kk.t }, xlabel: 'days since sowing', ylabel: 'dried weight, g', xfmt: f0, yfmt: f1 }).frame(); P.clip(() => { P.hline(M.seedling(envP(p, 0)).seedMass, 'rgba(255,214,107,.6)', [4, 3]); [[A, CA], [B, CB]].forEach(([D, c]) => P.line(D.slice(0, n + 1).map((d, i) => [i, d.mass]), c, 2.6)); }); Kk.draw(P); return; }
    if (p.setup === 'test') { const c = keep('d' + [p.plants, p.wet, p.batch].join(), () => { const o = []; for (let d = 0; d <= 12; d += 1) o.push([d, M.testRun({ food: [d, d, d, d], plants: p.plants, water: p.wet, what: 'food', batch: p.batch }).pots[0].expected.mass || M.testRun({ food: [d, d, d, d], plants: p.plants, water: p.wet, what: 'food', batch: p.batch }).pots[0].mean]); return o.map(q => [q[0], typeof q[1] === 'object' ? q[1].mass : q[1]]); }), R = M.testRun(testP(p)), Kk = K.plotKey(g, [{ c: '#7CF0B0', label: 'one plant, on average' }, { c: '#FFFFFF', dot: true, label: 'your pots' }]), P = g.Plot({ xmin: 0, xmax: 12, ymin: 0, ymax: Math.max(.5, ...c.map(q => q[1])) * 1.3, pad: { t: Kk.t }, xlabel: 'spoons of plant food', ylabel: 'dried weight after 28 days, g', xfmt: f0, yfmt: f1 }).frame(); P.clip(() => { P.line(c, '#7CF0B0', 2.6); doses(p).forEach((d, i) => P.dot(d, meanOf(R.pots[i]), 6, p.heater && i === 3 ? '#FF7A5A' : '#FFFFFF', '#0B0F18')); }); Kk.draw(P); return; }
    if (p.setup === 'genes') { const cv = seed => keep('g' + seed + p.drops, () => { const o = []; for (let c = 0; c <= 10; c++) o.push([c * 10, M.peaAt({ seed, care: c / 10, drops: seed === p.seedR ? p.drops : 0 }, 60).height]); return o; }), a = cv('tall'), b = cv('short'), Kk = K.plotKey(g, [{ c: '#FFD36B', label: 'tall seed' }, { c: '#7CF0B0', label: 'short seed' }, { c: '#FFFFFF', dot: true, label: 'your two' }]), P = g.Plot({ xmin: 0, xmax: 100, ymin: 0, ymax: 230, pad: { t: Kk.t }, xlabel: 'care, from poor to best', ylabel: 'height after 60 days, cm', xticks: [0, 50, 100], xfmt: v => v < 1 ? 'poor' : v > 99 ? 'best' : 'usual', yfmt: f0 }).frame(); P.clip(() => { P.line(a, '#FFD36B', 2.6); P.line(b, '#7CF0B0', 2.6); P.dot(p.careL * 100, M.peaAt(peaL(p), 60).height, 6, CA, '#FFFFFF'); P.dot(p.careR * 100, M.peaAt(peaR(p), 60).height, 6, CB, '#FFFFFF'); }); Kk.draw(P); return; }
    if (p.setup === 'compare') { const Kk = K.plotKey(g, GARD.map(o => ({ c: OCOL[o], label: WHO[o] })), 'the top garden, for longer and shorter summers'), P = g.Plot({ xmin: 60, xmax: 160, ymin: 0, ymax: 60, pad: { t: Kk.t }, xlabel: 'length of the summer, % of the real one', ylabel: 'height, cm (0: died)', xfmt: f0, yfmt: f0 }).frame(), c = keep('s' + p.from, () => GARD.map(o => { const q = []; for (let s = 60; s <= 160; s += 10) { const y = M.yarrow(o, 'top', { summer: s / 100, from: 'cuttings', t: 1, exact: true }); q.push([s, y.survives ? y.height : 0]); } return q; })); P.clip(() => { c.forEach((q, i) => P.line(q, OCOL[GARD[i]], 2.6)); P.vline(p.summer * 100, 'rgba(255,255,255,.6)', [3, 3]); }); Kk.draw(P); return; }
    const c = keep('c' + p.kind, () => { const o = []; for (let t = 24; t <= 40; t += .5) o.push([t, M.dark(t, p.kind) * 100]); return o; }), D = M.coat(coatP(p, 6)), Kk = K.plotKey(g, [{ c: '#C9B08E', label: 'this kind of rabbit' }, { c: '#FFFFFF', dot: true, label: p.place === 'none' ? 'the ear' : 'your patch' }]), P = g.Plot({ xmin: 24, xmax: 40, ymin: 0, ymax: 108, pad: { t: Kk.t }, xlabel: 'warmth of the skin, °C', ylabel: 'how dark new hair is, %', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.line(c, '#C9B08E', 2.6); const sk = p.place === 'none' ? D.parts.ear.skin : D.skin; P.dot(clamp(sk, 24, 40), (p.place === 'none' ? D.parts.ear.newHair : M.dark(sk, p.kind)) * 100, 6, '#FFFFFF', '#0B0F18'); }); Kk.draw(P);
  }
  const meanOf = q => typeof q.mean === 'object' ? q.mean.mass : q.mean;

  /* ============================================================
     READOUTS AND WORDS
     ============================================================ */
  function readouts(S) {
    const p = S.p, held = asking(S), q = (label, value, unit, hint, flag, hide) => (held || hide ? { label, value: '?', unit: '', hint: hide && !held ? 'push the box back to see' : '' } : { label, value, unit, hint, flag });
    if (p.setup === 'environment') { const [a, b] = beans(S), hid = p.box > .4 && S.look < .5 && S.act >= 1; return [{ label: 'Day', value: f0(S.now), unit: '' }, q('Height, in the light', f1(a.stand), 'cm'), q('Height, right pot', f1(b.stand), 'cm', b.fallen ? 'it has fallen over' : b.alive ? '' : 'dead', 'accent', hid), q('Dried weight, in the light', f2(a.mass), 'g'), q('Dried weight, right pot', f2(b.mass), 'g', 'the dry seed: ' + f2(M.seedling(envP(p, 0)).seedMass) + ' g', 'accent', hid)]; }
    if (p.setup === 'test') { const R = M.testRun(testP(p)), i0 = Math.round(S.now), dif = M.differs(testP(p)); return [{ label: 'Day', value: f0(S.now), unit: 'of 28' }].concat(R.pots.map((o, i) => q('Pot ' + (i + 1) + ', one plant', f2(o.plants.reduce((a, l) => a + l.days[i0].mass, 0) / o.plants.length), 'g', doses(p)[i] + (doses(p)[i] === 1 ? ' spoon' : ' spoons')))).concat([{ label: 'What differs', value: dif.length ? dif.map(d => ({ food: 'food', warmth: 'warmth', water: 'water', light: 'light', plants: 'plants' })[d] || d).join(' and ') : 'nothing', unit: '', hint: dif.length > 1 ? 'not a fair test' : dif.length ? 'a fair test' : 'nothing is tested', flag: 'accent' }]); }
    if (p.setup === 'genes') { const [a, b] = peas(S); return [{ label: 'Day', value: f0(S.now), unit: 'of 60' }, q('Left pea', f0(a.height), 'cm', p.seedL + ' seed'), q('Right pea', f0(b.height), 'cm', p.seedR + ' seed', 'accent'), q('Joints, left and right', a.joints + ' and ' + b.joints, ''), q('Space between joints', f1(a.spacing) + ' and ' + f1(b.spacing), 'cm', '', 'accent'), q('Pods', a.pods + ' and ' + b.pods, '')]; }
    if (p.setup === 'compare') { if (p.pair !== 'none') { const X = M.mystery(p.pair, p.garden, S.now); return [{ label: 'Found', value: X.found.map(f0).join(' and '), unit: 'cm' }, q('Pieces side by side', S.act >= 1 ? X.grown.map(f0).join(' and ') : '—', S.act >= 1 ? 'cm' : '', PLACE[p.garden], 'accent')]; } const R = reach(S); return GARD.flatMap((h, i) => [q(['Coast', 'Middle', 'Top'][i] + ' garden', R[i] ? GARD.map(o => { const y = yar(p, o, h, yt(S, h)); return y.alive ? f0(y.height) : 'died'; }).join(' · ') : '—', R[i] ? 'cm' : '', i ? 'coast · mid · top plant' : 'coast · mid · mountain-top plant', i === 2 ? 'accent' : null)]).concat([q('With ripe seed ' + PLACE[p.qg], S.now > .97 && S.act >= 1 ? (GARD.filter(o => yar(p, o, p.qg, 1).ripeSeed > .3).map(o => WHO[o].replace(' plant', '')).join(', ') || 'none') : '—', '')]); }
    const C = M.coat(coatP(p, S.now)), run = S.act >= 1; return [{ label: 'Hutch', value: neg(f0(p.hutch)), unit: '°C' }, { label: 'Week', value: f1(S.now), unit: '' }].concat(p.place === 'none' ? [] : [q('Skin under the pack', run ? f0(C.skin) : '—', run ? '°C' : '', 'without it: ' + f0((p.place === 'ear' ? C.parts.ear : C.parts.back).skin) + ' °C'), q('New hair', run && S.look > .5 && S.now > .4 ? C.word : '—', '', run ? f0(C.length) + ' mm long' : '', 'accent')]).concat([q('Skin of ear and back', f0(C.parts.ear.skin) + ' and ' + f0(C.parts.back.skin), '°C', 'without a pack')]);
  }
  const PLAIN = {
    environment: 'weight of a plant = its seed’s store − what it uses up + what its leaves make in the light.',
    test: 'fair test = change one thing, keep everything else the same, and grow more than one plant of each.',
    genes: 'height = number of joints × the space between them. Care changes the plant; its genes set how long the spaces can get.',
    compare: 'same plant, other place: the difference is the place. Other plants, same place: the difference is their genes.',
    coat: 'colour of a hair = the gene for dark colour + the warmth of the skin while that hair grows.' };
  function equation(S) {
    const p = S.p;
    if (p.setup === 'environment') { const b = beans(S)[1]; return S.look > .5 || p.box < .02 ? 'right pot: ' + f2(M.seedling(envP(p, 0)).seedMass) + ' − ' + f2(b.used) + ' + ' + f2(b.gained) + ' = ' + f2(M.seedling(envP(p, 0)).seedMass - b.used + b.gained) + ' g' : 'weight = seed − used + made in the light'; }
    if (p.setup === 'test') return 'growth ∝ light × water × food × warmth, less what the salt takes away';
    if (p.setup === 'genes') { const [a, b] = peas(S); return S.now > 5 && !late(S) ? 'left: ' + a.joints + ' × ' + f1(a.spacing) + ' cm ≈ ' + f0(a.joints * a.spacing) + ' cm; right: ' + b.joints + ' × ' + f1(b.spacing) + ' cm ≈ ' + f0(b.joints * b.spacing) + ' cm' : 'height = joints × space between them'; }
    if (p.setup === 'compare') return 'what you see = genes + surroundings, working together';
    return 'dark share = 1 ÷ (1 + e<sup>(skin − ' + M.COAT.turn + ') ÷ ' + M.COAT.soft + '</sup>)';
  }
  const EQ_NOTE = S => ({
    environment: 'How fast a dark bean stretches and when its store runs out follow measurements on beans (about 5 cm a day at most, store empty by about day 18). The other heights and weights are estimates for a bean of 0.4 g.',
    test: 'That beans suffer from about 1 unit of salt upward is measured; how much salt one spoon brings is an estimate. With very much food the soil can even pull water back out of the roots; with less, the roots just drink less.',
    genes: 'The short pea is the one Gregor Mendel used. Its gene lets it make too little of a growth signal called gibberellin. How much care changes the height is an estimate.',
    compare: 'Heights: measured by Clausen, Keck and Hiesey on pieces of wild yarrow in gardens at 30, 1,400 and 3,050 m, read from a graph, so good to about 3 cm. The mid-mountain plant came from a valley higher than the middle garden. How much seed ripens, and what a longer or shorter summer does, are estimates.',
    coat: 'This is the Himalayan rabbit, bred by people. Its dark-colour maker stops working in warm skin. Books give different limits, from 25 to 35 °C; this lab uses 33 °C. How fast the hair grows is an estimate.' })[S.p.setup];

  /* ============================================================
     PREDICT FIRST
     ============================================================ */
  const spoon = d => d ? d + (d === 1 ? ' spoon' : ' spoons') : 'no plant food', careSay = c => c > .8 ? 'the best light, water and food' : c < .2 ? 'poor light, little water and no food' : 'ordinary care';
  const airSay = p => (p.water < 5 ? ' Neither gets any water after sowing.' : p.water > 80 ? ' Both stand in very wet soil.' : '') + (p.air < 8 ? ' It is only ' + f0(p.air) + ' °C.' : p.air > 33 ? ' It is ' + f0(p.air) + ' °C hot.' : '');
  const PREDICT = {
    environment: {
      ask: S => { const p = S.p; return (p.box > .95 ? 'One ' + p.seed + ' will grow in the light, the other in a dark box.' : p.box < .02 ? 'Both ' + (p.seed === 'corn' ? 'corn seeds' : 'beans') + ' will grow in the light.' : 'One ' + p.seed + ' will grow in the light, the other in a box that is ' + f0(p.box * 100) + ' % closed, open only to one side.') + airSay(p) + ' Which ' + p.seed + ' will stand taller after ' + (p.till === 10 ? 'ten' : f0(p.till)) + ' days?'; },
      options: S => [{ v: 'light', label: S.p.box < .02 ? 'The left one' : 'The one in the light' }, { v: 'dark', label: S.p.box < .02 ? 'The right one' : 'The one in the box' }, { v: 'same', label: 'About the same' }, { v: 'none', label: 'Neither comes up' }], about: S => [S.p.box, S.p.water, S.p.air, S.p.seed, S.p.till].join(), answer: tallerAt,
      now: S => S.p.box < .02 ? 'Pull the days along the rail to ' + f0(S.p.till) + '.' : 'Slide the box over the right pot, pull the days to ' + f0(S.p.till) + ', then push the box back.', done: S => S.now >= S.p.till - .2 && !S.drag && (S.p.box < .4 || S.look > .85),
      why: S => { const p = S.p, a = M.seedlingAt(envP(p, 0), p.till), b = M.seedlingAt(envP(p, p.box), p.till), k = tallerAt(S), t = 'On day ' + f0(p.till) + ' they stand ' + hcm(a.stand) + ' cm and ' + hcm(b.stand) + ' cm tall. '; return k === 'none' ? (p.air < 13 ? 'At ' + f0(p.air) + ' °C it is too cold: by day ' + f0(p.till) + ' no shoot has come up.' : p.air > 36 ? 'At ' + f0(p.air) + ' °C it is too hot for these seeds, and no shoot has come up.' : p.water > 65 ? 'Seeds in soaked soil get no air and rot.' : 'At ' + f0(p.air) + ' °C seeds wake slowly: by day ' + f0(p.till) + ' no shoot has come up.') : k === 'dark' ? t + (p.box > .95 ? 'In the dark' : 'With so little light') + ' a seedling spends its store on stretching for light. It gets long, not strong: dried, it weighs ' + f2(b.mass) + ' g, the other ' + f2(a.mass) + ' g.' : k === 'light' ? t + (b.fallen || !b.alive ? 'In the dark it shot up, but its leaves made nothing. When the store of the seed was empty it fell over' + (b.alive ? '.' : ' and died.')  : p.box > .02 && p.box < .95 ? 'With light from one side the bean bends over toward it, so it stands lower.' : '') : t + (p.box < .02 ? 'Nothing was different, so nothing came out different.' : p.box > .4 ? 'So far both live mostly on the store in the seed, so they have grown alike.' : 'So little shade hardly matters.'); } },
    test: {
      ask: S => { const p = S.p, d = doses(p), eq = d.every(x => x === d[0]); return (eq ? 'All four pots get the same: ' + spoon(d[0]) + '.' : 'Four pots get ' + (d[0] ? d[0] : 'no plant food') + ', ' + d[1] + ', ' + d[2] + ' and ' + spoon(d[3]) + (d[0] && d[3] ? ' of plant food.' : '.')) + (p.heater ? ' Pot 4 also stands by a heater.' : '') + ' Which pot will have the biggest plants after 28 days?'; },
      options: S => doses(S.p).map((d, i) => ({ v: String(i), label: 'Pot ' + (i + 1) + ': ' + spoon(d) + (S.p.heater && i === 3 ? ', warm' : '') })).concat([{ v: 'tie', label: 'Two or more, level at the top' }, { v: 'same', label: 'About the same in all' }]), about: S => [doses(S.p), S.p.plants, S.p.wet, S.p.heater, S.p.batch].join(), answer: S => potKey(S.p),
      now: 'Pull the days along the rail to 28, and watch the leaves and the roots.', done: S => S.now >= 27.5 && !S.drag,
      why: S => { const p = S.p, d = doses(p), dif = M.differs(testP(p)), w = potKey(p), LD = leaders(p), top = potMeans(p).sort((a, b) => b - a), near2 = w === 'tie' || top[1] > .88 * top[0] ? ' The lead is small, so try another bag of seeds before you trust it.' : ''; return (w === 'tie' ? 'Pots ' + LD.map(i => i + 1).join(' and ') + ' are level. ' : '') + (dif.length > 1 ? 'But this was not a fair test. Pot 4 had other food and more warmth, so nobody can say which of the two did it.' : !dif.length ? 'All four had the same, and still no two plants are quite alike. That is why one plant is never enough for a test.' : p.plants < 2 && dif[0] === 'food' ? 'But each pot had only one plant, and no two plants are alike. So this may have been luck: try another bag of seeds, or six plants in each pot.' : Math.max(...potMeans(p)) < .4 ? 'With so ' + (p.wet < 40 ? 'little' : 'much') + ' water no plant grows well, whatever its food.' : w === 'same' ? 'The pots differ no more than plants of one pot do. Try doses further apart.' : dif[0] === 'warmth' ? 'Only the warmth was different, so the warmth did it.' : (Math.max(...d) > 7 && LD.every(i => d[i] < Math.max(...d)) ? 'Plants need a little food. Too much makes the water in the soil so salty that the roots can hardly drink, and the leaf edges burn.' : 'Only the food was different, so the food did it.') + near2); } },
    genes: {
      ask: S => { const p = S.p; return p.seedL === p.seedR ? 'Two peas of the ' + p.seedL + ' kind. The left one gets ' + careSay(p.careL) + ', the right one ' + careSay(p.careR) + (p.drops ? ' and ' + p.drops + (p.drops > 1 ? ' drops' : ' drop') + ' of stretch signal' : '') + '. Will the right pea be as tall as the left one after 60 days?' : 'The ' + p.seedR + ' pea on the right gets ' + careSay(p.careR) + (p.drops ? ', and ' + p.drops + (p.drops > 1 ? ' drops' : ' drop') + ' of a stretch signal on its stem' : '') + '. The ' + p.seedL + ' pea on the left gets ' + careSay(p.careL) + '. How will the ' + p.seedR + ' pea end up?'; },
      options: [{ v: 'catches', label: 'About as tall as the left one' }, { v: 'healthier', label: 'Shorter, but with more pods' }, { v: 'poorer', label: 'Shorter, and with no more pods' }, { v: 'taller', label: 'Taller than the left one' }], about: S => [S.p.seedL, S.p.seedR, S.p.careL, S.p.careR, S.p.drops].join(), answer: S => peaKey(S.p),
      now: S => (Math.abs(S.p.careR - .5) > .03 ? 'Set the lever of care for the right pea, then pull the days to 60.' : 'Pull the days along the rail to 60.'), done: S => S.now >= 58 && S.act >= 1 && !S.drag,
      why: S => { const p = S.p, a = M.peaAt(peaL(p), 60), b = M.peaAt(peaR(p), 60), t = 'Left ' + a.joints + ' joints, ' + f1(a.spacing) + ' cm apart; right ' + b.joints + ' joints, ' + f1(b.spacing) + ' cm apart. '; const pods = 'Pods: ' + a.pods + ' and ' + b.pods + '. '; return t + (p.drops && p.seedR === 'short' ? (p.careR < .15 ? 'The drop lets the short pea stretch, but without light and food there is little to stretch with.' : 'The short pea can stretch. Its gene only makes too little of the signal, and the drop supplied it.') : p.drops ? 'A tall pea makes enough of the signal itself. The drop adds a little stretch, no more.' : p.seedR === 'short' && p.seedL === 'tall' ? pods + 'Its genes set short spaces between the joints. Care changes the leaves and the pods, hardly the spaces.' : p.seedL === p.seedR ? pods + (Math.abs(p.careL - p.careR) < .03 ? 'The same genes and the same care: the same plant.' : 'The genes are the same, so only the care makes the difference.') : 'Tall genes make long spaces, even when care is poor.'); } },
    compare: {
      ask: S => { const p = S.p; if (p.pair !== 'none') { const F = mystP(p), X = M.mystery(p.pair, p.garden, 1); return 'Two yarrow plants: one ' + f0(X.found[0]) + ' cm tall ' + PLACE[F[0].found] + ', one ' + f0(X.found[1]) + ' cm ' + PLACE[F[1].found] + ' of the mountain. You plant a piece of each side by side ' + PLACE[p.garden] + '. How will the two pieces grow?'; } return 'You carry pieces of three plants up a mountain: one from the coast, one from the mid-mountain, one from the top. You plant all three in every garden' + (p.summer < .9 ? ', in years with shorter summers' : p.summer > 1.1 ? ', in years with longer summers' : '') + '. Which yarrow plant does best in the garden ' + PLACE[p.qg] + ', ' + ALT[p.qg].toLocaleString('en-US') + ' m high: lives, grows well and ripens its seed?'; },
      options: S => S.p.pair !== 'none' ? [{ v: 'alike', label: 'Both alike' }, { v: 'differ', label: 'Still one tall, one short' }] : [{ v: 'coast', label: 'The coast plant, the tallest' }, { v: 'mid', label: 'The mid-mountain plant' }, { v: 'top', label: 'The mountain-top plant' }, { v: 'same', label: 'No clear best one' }], about: S => [S.p.pair, S.p.garden, S.p.qg, S.p.summer].join(),
      answer: S => { const p = S.p; if (p.pair !== 'none') { const E = M.mystery(p.pair, p.garden, 1).end; return Math.abs(E[0] - E[1]) < .15 * Math.max(...E) ? 'alike' : 'differ'; } return M.bestIn(p.qg, { summer: p.summer }); },
      now: S => S.p.pair !== 'none' ? S.p.garden === 'coast' ? 'Tap the gold ring to plant the pieces at the coast, then pull the year along.' : 'Carry the tray to the garden ' + PLACE[S.p.garden] + ', then pull the year along.' : 'Carry the tray up to the top garden, then pull the year along.', done: S => S.now >= .97 && S.act >= 1 && !S.drag,
      why: S => { const p = S.p; if (p.pair !== 'none') { const X = M.mystery(p.pair, p.garden, 1); return !X.tells ? 'In this garden both stay short, whatever their genes. Only a place where they can differ gives the answer: try the coast.' : X.answer === 'place' ? 'They were pieces of the same kind all along. The place had made one of them short.' : 'In the same soil and weather one stays short. That is in its genes.'; } return bestWhy(p.qg, M.bestIn(p.qg, { summer: p.summer })); } },
    coat: {
      ask: S => { const p = S.p, kd = { himalayan: 'This white rabbit has black ears, nose and paws. ', black: 'This rabbit is of an all-black kind. ', white: 'This rabbit is of an all-white kind. ' }[p.kind]; return p.place === 'none' ? kd + 'It lives ' + f0(TIME.coat[1]) + ' weeks in a hutch at ' + f0(p.hutch) + ' °C. What colour will the new hair on the rabbit’s ears be?' : kd + 'You trim a patch on its ' + (p.place === 'ear' ? 'ear' : 'back') + ' and lay a pack of ' + f0(p.pack) + ' °C on it. What colour will the new hair under the pack be?'; },
      options: [{ v: 'white', label: 'White' }, { v: 'black', label: 'Black' }, { v: 'grey', label: 'Grey' }], about: S => [S.p.place, S.p.pack, S.p.hutch, S.p.kind].join(),
      answer: S => { const p = S.p; if (p.place === 'none') return tone(M.coat(coatP(p, 6)).parts.ear.newHair); return M.newHair(coatP(p, 6)); }, now: S => S.p.place === 'none' ? 'Pull the weeks along the rail to 6.' : 'Lay the pack on, pull the weeks to 6, then lift it.', done: S => S.now >= 5.8 && !S.drag && (S.p.place === 'none' || S.look > .85),
      why: S => { const p = S.p, C = M.coat(coatP(p, 6)), t = p.place === 'none' ? C.parts.ear.skin : C.skin, k = PREDICT.coat.answer(S); return p.kind === 'white' ? 'This kind has no working gene for dark colour, so no warmth or cold can switch it on.' : p.kind === 'black' ? 'This kind makes dark colour at any warmth.' : 'The skin there was ' + f0(t) + ' °C. The dark-colour maker of this rabbit works only below about 33 °C. ' + (k === 'black' ? 'The gene is the same all over the body; only the warmth is different.' : k === 'white' ? 'It was too warm to work.' : 'At this warmth it worked only in part.'); } }
  };

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const deg = v => neg(f0(v)), pct = v => f0(v * 100) + ' %', kinds = [{ value: 'tall', label: 'tall kind' }, { value: 'short', label: 'short kind' }], myst = S => S.p.pair !== 'none';
  L.register({
    id: 'g6e-nurture',
    grade: 6, unit: '6E', topics: ['E4'],
    subject: 'biology',
    name: 'Nature and Nurture Growth Chambers',
    chapter: 'Regional Climate, Organisms and Heredity',
    exams: ['NGSS MS-LS1-5', 'NGSS MS-LS1-B', 'CAST'],
    weight: 'Unit anchor',
    is3D: true, bloom: false, autoplay: true,
    stepWait: 'Press Play, then use the gold ring.',
    stageHint: S => (askHeld(S) ? 'Guess first: then the gold rings are yours' : ({ environment: S.act < 1 ? 'Gold ring: slide the box' : 'Gold rings: the days, and the box', test: asking1(S) ? 'Gold ring: pull the days along' : 'Gold rings: the days, and each dose', genes: S.act < 1 ? 'Gold ring: set the care' : asking1(S) ? 'Gold ring: pull the days along' : 'Gold rings: the days, the care, a drop', compare: S.act < 1 ? 'Gold ring: carry the tray' : 'Gold ring: pull the year along', coat: S.act < 1 ? 'Gold ring: lay the pack on' : 'Gold rings: the weeks, and the pack' })[S.p.setup]) + ' · drag to turn',
    predict: A3() ? A3().calm(PREDICT) : PREDICT,
    plain: S => PLAIN[S.p.setup],
    lede: 'Is it the genes or the surroundings? Slide a <b>dark box</b> over a bean and push it back ten days later. Find out how much plant food is <b>too much</b>. Give a short pea the best care in the world. Carry pieces of one wild plant <b>from the sea to the snow</b>. And lay a cool pack on a white rabbit to see <b>what colour grows in</b>.',

    params: preset({}),
    presets: [
      { name: 'Light against dark', params: preset({}) },
      { name: 'Box half closed', params: preset({ box: 0.5 }) },
      { name: 'Both in the light', params: preset({ box: 0 }) },
      { name: 'No water for either', params: preset({ water: 0 }) },
      { name: 'A month in the dark', params: preset({ till: 24 }) },
      { name: '0, 1, 3 and 10 spoons', params: preset({ setup: 'test' }) },
      { name: 'Spoil it: warm one pot', params: preset({ setup: 'test', heater: true }) },
      { name: 'The same in all four', params: preset({ setup: 'test', d1: 3, d2: 3, d3: 3, d4: 3 }) },
      { name: 'Only one plant in a pot', params: preset({ setup: 'test', d1: 2, d2: 3, d3: 4, d4: 5, plants: 1 }) },
      { name: 'Best care for the short pea', params: preset({ setup: 'genes' }) },
      { name: 'Add a drop of stretch signal', params: preset({ setup: 'genes', careR: 0.5, drops: 1 }) },
      { name: 'Tall kind, poor care', params: preset({ setup: 'genes', seedL: 'short', careL: 1, seedR: 'tall', careR: 0 }) },
      { name: 'Two short peas, one starved', params: preset({ setup: 'genes', seedL: 'short', careL: 1, careR: 0 }) },
      { name: 'Three plants, three gardens', params: preset({ setup: 'compare' }) },
      { name: 'Who wins half-way up?', params: preset({ setup: 'compare', qg: 'mid' }) },
      { name: 'Longer summers', params: preset({ setup: 'compare', summer: 1.5 }) },
      { name: 'Mystery pair A', params: preset({ setup: 'compare', pair: 'A', garden: 'coast' }) },
      { name: 'Mystery pair B', params: preset({ setup: 'compare', pair: 'B', garden: 'coast' }) },
      { name: 'Cool pack on the back', params: preset({ setup: 'coat' }) },
      { name: 'Warm pack on an ear', params: preset({ setup: 'coat', place: 'ear', pack: 38 }) },
      { name: 'A warm hutch', params: preset({ setup: 'coat', place: 'none', hutch: 30 }) },
      { name: 'Cool pack on an all-white rabbit', params: preset({ setup: 'coat', kind: 'white' }) }
    ],

    controls: LIVE([
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'The dark box', when: is('environment'), items: [{ key: 'box', label: 'Box closed', min: 0, max: 1, step: 0.05, unit: '', fmt: pct }, { key: 'day', label: 'Days since sowing', min: 0, max: 30, step: 1, unit: '', restructure: false, fmt: f0 }] },
      { group: 'Both pots', when: is('environment'), items: [
        { key: 'water', label: 'Water a day', min: 0, max: 100, step: 5, unit: 'mL', fmt: f0 }, { key: 'air', label: 'Warmth of the air', min: 2, max: 38, step: 1, unit: '°C', fmt: f0 },
        { key: 'seed', type: 'select', label: 'Seed', restructure: true, options: [{ value: 'bean', label: 'bean' }, { value: 'corn', label: 'corn' }] }] },
      { group: 'Spoons of plant food', when: is('test'), items: [1, 2, 3, 4].map(i => ({ key: 'd' + i, label: 'Pot ' + i, min: 0, max: 12, step: 1, unit: '', fmt: f0 })) },
      { group: 'The test', when: is('test'), items: [
        { key: 'day', label: 'Days of the test', min: 0, max: 28, step: 1, unit: '', restructure: false, fmt: f0 }, { key: 'heater', type: 'toggle', label: 'Heater by pot 4', restructure: true },
        { key: 'plants', label: 'Plants in each pot', min: 1, max: 6, step: 1, unit: '', fmt: f0 }, { key: 'wet', label: 'Water a day, all pots', min: 0, max: 100, step: 5, unit: 'mL', fmt: f0 }, { key: 'batch', label: 'New bag of seeds', min: 1, max: 20, step: 1, unit: '', fmt: v => 'no. ' + f0(v) }] },
      { group: 'Right pea', when: is('genes'), items: [
        { key: 'careR', label: 'Care', min: 0, max: 1, step: 0.05, unit: '', fmt: pct }, { key: 'drops', label: 'Drops of stretch signal', min: 0, max: 3, step: 1, unit: '', fmt: f0 }, { key: 'seedR', type: 'select', label: 'Seed', restructure: true, options: kinds }] },
      { group: 'Left pea', when: is('genes'), items: [{ key: 'careL', label: 'Care', min: 0, max: 1, step: 0.05, unit: '', fmt: pct }, { key: 'seedL', type: 'select', label: 'Seed', restructure: true, options: kinds }] },
      { group: 'Time', when: is('genes'), items: [{ key: 'day', label: 'Days since sowing', min: 0, max: 60, step: 1, unit: '', restructure: false, fmt: f0 }] },
      { group: 'The mountain', when: is('compare'), items: [
        { key: 'pair', type: 'select', label: 'Plants', restructure: true, options: [{ value: 'none', label: 'three known plants' }, { value: 'A', label: 'mystery pair A' }, { value: 'B', label: 'mystery pair B' }] },
        { key: 'garden', type: 'select', label: 'Grow the pair', restructure: true, when: myst, options: GARD.map(h => ({ value: h, label: PLACE[h] })) },
        { key: 'qg', type: 'select', label: 'Your question is about the garden', restructure: true, when: S => !myst(S), options: GARD.map(h => ({ value: h, label: PLACE[h] })) },
        { key: 'summer', label: 'Length of the summer', min: 0.6, max: 1.6, step: 0.1, unit: '× usual', when: S => !myst(S), fmt: f1 },
        { key: 'from', type: 'select', label: 'Grown from', restructure: true, when: S => !myst(S), options: [{ value: 'cuttings', label: 'pieces of one plant' }, { value: 'seeds', label: 'its seeds' }] },
        { key: 'year', label: 'The year', min: 0, max: 1, step: 0.01, unit: '', restructure: false, fmt: v => v < .02 ? 'planted' : v > .98 ? 'autumn' : pct(v) }] },
      { group: 'The pack', when: is('coat'), items: [
        { key: 'place', type: 'select', label: 'Lay it on', restructure: true, options: [{ value: 'back', label: 'the back' }, { value: 'ear', label: 'one ear' }, { value: 'none', label: 'no pack' }] },
        { key: 'pack', label: 'Warmth of the pack', min: 5, max: 40, step: 1, unit: '°C', when: S => S.p.place !== 'none', fmt: f0 }] },
      { group: 'The rabbit', when: is('coat'), items: [
        { key: 'weeks', label: 'Weeks', min: 0, max: 10, step: 0.5, unit: '', restructure: false, fmt: fn }, { key: 'hutch', label: 'Warmth of the hutch', min: 0, max: 35, step: 1, unit: '°C', fmt: deg },
        { key: 'kind', type: 'select', label: 'Kind of rabbit', restructure: true, options: [{ value: 'himalayan', label: 'white, black ears' }, { value: 'black', label: 'all black' }, { value: 'white', label: 'all white' }] },
        { key: 'view', type: 'select', label: 'Look at', display: true, options: [{ value: 'fur', label: 'the fur' }, { value: 'warmth', label: 'the warmth of the skin' }] }] }
    ]),

    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ environment: 'Height, day by day', test: 'Weight of a plant in each pot', genes: 'Height, day by day', compare: S.p.pair !== 'none' ? 'Found, and grown side by side' : 'One plant in three gardens', coat: 'The new hair' })[S.p.setup], draw: plot1 },
      { title: S => ({ environment: 'What the plant is made of', test: 'How much food is best?', genes: 'What care can do, and what it cannot', compare: 'If summers at the top were longer', coat: 'Warm skin, white hair' })[S.p.setup], draw: plot2 }
    ],
    readouts, equation, eqNote: EQ_NOTE,

    problems: [
      { source: 'NGSS MS-LS1-5 · two kinds of “grew”', params: preset({ day: 10 }),
        q: 'On day 10 the bean in the light stands 14.6 cm tall, the bean in the dark 30.3 cm. How many times as tall is the one in the dark?',
        predict: { label: 'Times as tall', unit: 'times', tol: 0.05 }, measure: () => 30.3 / 14.6,
        working: '30.3 ÷ 14.6 is about <b>2.1</b>. But its dried weight is less than the seed had: it got longer, and it did not make any new stuff.' },
      { source: 'CAST pattern · mean and an odd one', params: preset({ setup: 'test', plants: 6 }),
        q: 'Six plants of one pot measure 20, 22, 21, 9, 21 and 21 cm. What is their average height?',
        predict: { label: 'Average', unit: 'cm', tol: 0.02 }, measure: () => (20 + 22 + 21 + 9 + 21 + 21) / 6,
        working: 'The sum is 114, and 114 ÷ 6 = <b>19 cm</b>. If the 9 cm plant had been the only one in the pot, the test would have gone badly wrong.' },
      { source: 'CAST pattern · using a model', params: preset({ setup: 'genes' }),
        q: 'A pea has 20 joints, 8 cm apart. Another has 20 joints, 2.5 cm apart. How much taller is the first?',
        predict: { label: 'Difference', unit: 'cm', tol: 0.02 }, measure: () => 20 * 8 - 20 * 2.5,
        working: '20 × 8 = 160 cm and 20 × 2.5 = 50 cm. The difference is <b>110 cm</b>, with the same number of joints.' },
      { source: 'NGSS MS-LS1-5 · reading evidence', params: preset({ setup: 'compare', year: 1 }),
        q: 'Pieces of one mid-mountain yarrow grew 55 cm tall at the coast and 27 cm at the top. How much of its height did it lose by living at the top?',
        predict: { label: 'Lost', unit: 'cm', tol: 0.02 }, measure: () => 55 - 27,
        working: '55 − 27 = <b>28 cm</b>. The genes were the same, so the place did it.' },
      { source: 'NGSS MS-LS1-5 · genes and surroundings', params: preset({ setup: 'coat', view: 'warmth' }),
        q: 'In a hutch at 20 °C the skin of the back is about 37 °C. This rabbit makes dark hair only below about 33 °C. By how many degrees must a pack cool the back at least?',
        predict: { label: 'Cooling needed', unit: '°C', tol: 0.05 }, measure: () => 37 - 33,
        working: '37 − 33 = <b>4 °C</b>. Newborns of this kind are white all over: they come from a warm place. The ears, nose and paws cool first, and darken first.' }
    ],

    walkthrough: [
      { title: 'Two ways to grow', live: true, ask: 'Slide the box over, pull the days to 10 and push it back. Which bean is taller? Now read the two balances. Which one has more in it?', reveal: 'The bean in the dark is about twice as tall, but its dried weight is less than the seed had. It moved its store into a long thin stem and made nothing new.', params: preset({}) },
      { title: 'Make a test go wrong', live: true, ask: 'Switch on the heater by pot 4. What happens to the tags on the pots, and why?', reveal: 'They turn red. Pot 4 now differs in two things, food and warmth, so whatever happens there you cannot say which one did it. Switch the heater off and they turn pale again.', params: preset({ setup: 'test' }) },
      { title: 'One drop', live: true, ask: 'Pull the days to 60 and look at the short pea in the round window. Then tap the violet bottle. What did the drop change?', reveal: 'The number of joints stays the same, but the spaces between them get long. The short pea had everything it needed to be tall except enough of one signal.', params: preset({ setup: 'genes', careR: 0.5 }) },
      { title: 'Solve a mystery pair', live: true, ask: 'One plant is tall, one is short. Carry pieces of both to one garden and pull the year along. Is it the place or the genes?', reveal: 'They grow equally tall side by side, so they are the same kind: the mountain top had made one of them short. Two plants can only be compared fairly in the same place.', params: preset({ setup: 'compare', pair: 'A', garden: 'coast' }) },
      { title: 'Where is a rabbit cool?', ask: 'The colours show the warmth of the skin. Which parts are coolest? What do those parts look like on the rabbit?', reveal: 'Ears, nose, paws and tail are the coolest, and they are the black parts. In this rabbit the dark-colour maker works only where the skin is cool.', params: preset({ setup: 'coat', place: 'none', view: 'warmth' }) }
    ],

    quiz: MIX([
      { q: 'A bean grew in a dark cupboard for ten days. What will it look like?', options: ['long, thin and pale', 'short, thick and dark green', 'just like one in the light', 'it never comes up'], answer: 0, why: 'It spends its store on stretching toward light it cannot find.' },
      { q: 'You want to know if plant food helps. Which two pots make a fair test?', options: ['same soil, water and light; one gets food', 'one gets food and more light', 'one gets food and stands warmer', 'one plant in each, in different rooms'], answer: 0, why: 'Only one thing may differ, or you cannot tell which one did it.' },
      { q: 'A short kind of pea gets perfect care. What will happen?', options: ['it gets healthy but stays short', 'it grows as tall as the tall kind', 'its genes turn into tall ones', 'care makes no difference at all'], answer: 0, why: 'Care changes leaves and pods. The genes set how long the spaces between the joints can be.' },
      { q: 'Pieces of one plant grow tall at the coast and short on a mountain. What caused the difference?', options: ['the place', 'their genes', 'both had different genes', 'nothing, it was chance'], answer: 0, why: 'Pieces of one plant have the same genes. Only the place was different.' },
      { q: 'Two plants grow side by side in the same garden. One is always twice as tall. What is the best explanation?', options: ['they have different genes', 'one gets a different climate', 'the garden is unfair', 'one is always older'], answer: 0, why: 'Their surroundings are the same, so the difference lies in the plants.' },
      { q: 'A white rabbit has black ears. Why are only the ears black?', options: ['the dark-colour gene works only where the skin is cool', 'the ears have other genes', 'the ears are dirty', 'the sun burned them'], answer: 0, why: 'All its cells carry the same genes. The surroundings of a cell decide whether this one can do its work.' }
    ]),

    notes: '<p><b>Surroundings change growth.</b> Light, water, warmth and food decide how well a plant grows. Too little harms, and so does too much.</p>' +
      '<p><b>A fair test</b> changes one thing and keeps the rest the same, with several plants of each, because no two plants are exactly alike.</p>' +
      '<p><b>Genes</b> are instructions passed on by parents. They set what a plant can become, such as a tall or a short kind. Care works within those limits.</p>' +
      '<p><b>Both together.</b> The same genes give different plants in different places, and different genes give different plants in the same place. To tell the two causes apart, keep one of them the same.</p>' +
      '<p><b>Genes that wait.</b> Some genes do their work only in certain surroundings, like the dark colour in the cool ears of a Himalayan rabbit.</p>' +
      '<div class="pyq"><em>Misconception to catch</em> “It is tall, so it grew well.” A bean in the dark is tall and starving. Ask what it is made of: weigh it dried.</div>'
  });

  L.models = L.models || {};
  L.models['g6e-nurture'] = Object.assign({}, M, { PREDICT, preset, setup, step, BASE });
})(window.InsightLab);
