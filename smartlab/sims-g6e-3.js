/* ============================================================
   GRADE 6 · UNIT E · REGIONAL CLIMATE, ORGANISMS AND HEREDITY
   6E-3  Making the Next Generation
   (E3.1 Courtship behavior; E3.2 Nesting and parental care; E3.3 Flower
    structures and pollen; E3.4 Pollination; E3.5 Seeds and dispersal)

   Be chosen, feed the young, make a seed, get the pollen moved, get the seed
   away. Five places, one question: what helps a living thing leave young that
   live? The model (first part) runs without a page: the tests load it in a
   bare VM. The stages (second part) are drawn in GL3 with the plants, birds
   and bees of a3-g6e-life.js.
   ============================================================ */
(function (L) {
  'use strict';
  const { TAU, Camera } = L;
  const kit = () => window.KITMS, A3 = () => window.A3_6E, D3 = () => window.A3_6E;                             // the scenery: a3-g6e-air.js
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;

  /* ============================================================
     6E-3  MAKING THE NEXT GENERATION — the model alone (no drawing).
     Five experiments: courtship · care · flower · pollinate · seeds.
     Numbers marked [S] have a source given beside them; numbers marked
     [est.] are estimates, chosen so that the sourced results come out.
     Plain functions, seeded chance only, no DOM.
     ============================================================ */
  const M3 = (function () {
    'use strict';
    const G = 9.81, RHO = 1.2, TAU = Math.PI * 2;
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    const num = (v, d) => (v === undefined || v === null || !isFinite(v)) ? d : +v;
    /* seeded chance (mulberry32): neighbouring seeds give unrelated streams */
    function rng(seed) {
      let a = (Math.imul((seed | 0) + 0x9E37, 0x85EBCA6B) ^ 0x5bd1e995) >>> 0;
      return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    }
    const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(TAU * r());
    function memo(max, keyOf, fn) {
      const c = new Map();
      return p => { const k = keyOf(p); if (c.has(k)) return c.get(k); const v = fn(p); if (c.size >= max) c.delete(c.keys().next().value); c.set(k, v); return v; };
    }
  
    /* ============================================================
       1. COURTSHIP — long-tailed widowbird, Kenya
       [S] Andersson 1982, Nature 299:818. 36 males in four groups of nine.
           New nests per male after the change: shortened 0.45, cut and glued
           back 0.45, untouched 0.9, lengthened 1.9 (read from the redrawn
           figure in J. P. Gibson's NSTA case study "Exaggerated Traits and
           Breeding Success in Widowbirds"). Only the lengthened group differs
           clearly from the rest.
       [S] Male tail about half a metre; he displays 0.5 to 2 m above his patch;
           Andersson lengthened tails by 20 to 30 cm (Wikipedia, "Long-tailed
           widowbird").
       [est.] The geometry of being seen, how choosy she is, and every number
           about the kite. No source gives a death rate by tail length (in a
           relative, Jackson's widowbird, hunting birds often disturbed the
           displays but no catch was recorded: Condor 96:1). The kite stands
           for "hunting birds see him too".
       ============================================================ */
    const WB = { days: 45, females: 8, R: 160, pick: 5.5, first: 0.3, h50: 0.0045, hPow: 3, attackPerCatch: 3, winter: 0.55 };
    /* Seen from how far? Geometry only [est.]: he and his arched tail make a
       silhouette S = 0.10 m + 0.6 of the tail; he bobs between 0.5 and 2 m above
       the ground and the grass hides what is below its top; a bird notices a
       moving black shape about 0.2 degrees high. Metres. */
    function seenFrom(tailCm, grass) {
      const S = 0.10 + 0.6 * clamp(num(tailCm, 50), 0, 200) / 100, g = clamp(num(grass, 0.5), 0, 3);
      const F = u => u <= 0 ? 0 : u <= S ? u * u / 2 : S * S / 2 + S * (u - S);
      const shown = (F(2 + S - g) - F(0.5 + S - g)) / 1.5;          // average height that shows, m
      return shown / Math.tan(0.2 * Math.PI / 180);
    }
    /* She compares the males she visits; the one who shows the most is the likelier choice */
    const pull = (tail, grass) => Math.pow(seenFrom(tail, grass) / seenFrom(50, 0.5), WB.pick);
    /* chance a day that a kite takes him */
    const danger = (tail, grass, kites) => Math.min(0.3, WB.h50 * num(kites, 0) * Math.pow(seenFrom(tail, grass) / seenFrom(50, 0.5), WB.hPow));
  
    function runSeason(T, nF, k, kites, grass, seed, rec) {
      const n = T.length, D = WB.days, r = rng(seed), w = T.map(t => pull(t, grass)), died = new Array(n).fill(Infinity), nests = new Array(n).fill(0);
      if (kites > 0) for (let m = 0; m < n; m++) {
        const rm = rng(seed * 31 + m * 977 + 5), h = danger(T[m], grass, kites);
        for (let d = 1; d <= D; d++) {
          const u = rm(), v = rm();
          if (u < h * WB.attackPerCatch) {                             // she stoops; one stoop in three catches
            const caught = v < 1 / WB.attackPerCatch;
            if (rec) rec.kiteDays.push({ day: d - 0.5, male: m, caught });
            if (caught) { died[m] = d - 0.5; break; }
          }
        }
      }
      for (let f = 0; f < nF; f++) {
        const start = 1 + (f + r()) / nF * (D - 6), gap = Math.min(0.6, 3.5 / k), seen = [], ev = [];
        let first = -1;
        for (let j = 0; j < k; j++) {
          const day = start + j * gap; let live = 0; for (let m = 0; m < n; m++) if (died[m] > day) live++;
          const u = r(); if (!live) continue;
          let q = Math.floor(u * live), m = 0; for (; m < n; m++) if (died[m] > day && q-- === 0) break;
          if (first < 0) first = m;
          if (seen.indexOf(m) < 0) seen.push(m);
          if (rec) ev.push({ day, male: m, seen: true, stays: false });
        }
        const dayC = start + k * gap, quick = r() < WB.first, u = r(), look = r();   // three draws whatever happens, so seasons compare fairly
        let c = -1; const cand = seen.filter(m => died[m] > dayC);
        if (quick && died[first] > dayC) c = first;
        else if (cand.length) { let s = 0; for (const m of cand) s += w[m]; let x = u * s; c = cand[cand.length - 1]; for (const m of cand) { x -= w[m]; if (x <= 0) { c = m; break; } } }
        else { const live = []; for (let m = 0; m < n; m++) if (died[m] > dayC) live.push(m); if (live.length) c = live[Math.floor(u * live.length)]; }
        if (c >= 0) { nests[c]++; }
        if (rec) {
          let z = look;                                                 // males she did not choose may simply not have been noticed
          ev.forEach(e => { z = (z * 7.13 + 0.37) % 1; if (e.male !== c) e.seen = z < clamp(seenFrom(T[e.male], grass) / WB.R, 0.05, 1); });
          if (c >= 0) { ev.push({ day: dayC, male: c, seen: true, stays: true }); rec.stay.push({ day: dayC, male: c }); }
          rec.females.push({ events: ev, chose: c });
        }
      }
      return { nests, died };
    }
    const courtP = p => { p = p || {}; return { T: [num(p.tail, 50), num(p.nb1, 25), num(p.nb2, 50)].map(t => clamp(t, 5, 120)), k: Math.round(clamp(num(p.visits, 4), 1, 10)), kites: clamp(num(p.kites, 0), 0, 3), grass: clamp(num(p.grass, 0.5), 0, 1.5), seed: Math.round(num(p.seed, 1)) }; };
    /* one season to watch. Male 0 is yours, 1 and 2 the neighbours */
    function season(p) {
      const q = courtP(p), rec = { females: [], kiteDays: [], stay: [] };
      const R = runSeason(q.T, WB.females, q.k, q.kites, q.grass, q.seed * 101 + 7, rec), nests = [[], [], []], alive = [[], [], []];
      for (let d = 0; d <= WB.days; d++) for (let m = 0; m < 3; m++) { nests[m].push(rec.stay.filter(s => s.male === m && s.day <= d).length); alive[m].push(R.died[m] > d); }
      rec.kiteDays.sort((a, b) => a.day - b.day);
      return { days: WB.days, tails: q.T, females: rec.females, nests, alive, diedOn: R.died, kiteDays: rec.kiteDays, seenFrom: q.T.map(t => seenFrom(t, q.grass)) };
    }
    /* the mean of many seasons: what the answer is judged by, never one lucky season */
    const expected = memo(400, p => { const q = courtP(p); return [q.T, q.k, q.kites, q.grass].join('|'); }, p => {
      const q = courtP(p), N = 1500, nests = [0, 0, 0];
      for (let s = 0; s < N; s++) { const R = runSeason(q.T, WB.females, q.k, q.kites, q.grass, 50000 + s, null); for (let m = 0; m < 3; m++) nests[m] += R.nests[m] / N; }
      const survive = q.T.map(t => Math.pow(1 - danger(t, q.grass, q.kites), WB.days));
      return { nests, survive, twoSeasons: nests.map((n, m) => n * (1 + survive[m] * WB.winter)) };   // [est.] 0.55 live from one season to the next
    });
    /* the tail with the most nests this season (two: true, over two seasons) */
    function bestTail(p) {
      let b = 10, v = -1;
      for (let t = 10; t <= 100; t += 5) { const E = expected(Object.assign({}, p, { tail: t })), x = p && p.two ? E.twoSeasons[0] : E.nests[0]; if (x > v * 1.005) { v = x; b = t; } }
      return b;
    }
    function moreOrFewer(p) {
      const a = expected(Object.assign({}, p, { tail: num(p.from, 50) })).nests[0], b = expected(Object.assign({}, p, { tail: num(p.to, p.tail) })).nests[0];
      if (b < 0.2) return 'none';
      return Math.abs(b - a) < 0.07 * Math.max(a, b) ? 'same' : b > a ? 'more' : 'fewer';
    }
    /* Andersson's own design: four groups of nine, 33 new nests, no kite */
    const andersson = memo(8, o => [num(o.cut, 14), num(o.add, 25), num(o.visits, 4)].join('|'), o => {
      const T = []; [num(o.cut, 14), 50, 50, 50 + num(o.add, 25)].forEach(t => { for (let i = 0; i < 9; i++) T.push(t); });
      const N = 400, g = [0, 0, 0, 0];
      for (let s = 0; s < N; s++) runSeason(T, 33, Math.round(num(o.visits, 4)), 0, 0.5, 9000 + s, null).nests.forEach((x, i) => { g[Math.floor(i / 9)] += x / 9 / N; });
      return { shortened: g[0], glued: g[1], untouched: g[2], lengthened: g[3], measured: { shortened: 0.45, glued: 0.45, untouched: 0.9, lengthened: 1.9 } };
    });
  
    /* ============================================================
       2. CARE — great tit, two nest boxes
       [S] Eggs: mean clutch 8.53 in Wytham Wood (Boyce & Perrins 1987, Ecology
           68:142; the clutch that gave most young there was 12, but good pairs
           lay more: Pettifor, Perrins & McCleery 1988, Nature 336:160 added and
           removed chicks for nine years, and each pair did best with the number
           it had laid itself).
       [S] Feeding visits an hour, both parents = 7.6 + 1.0 × chicks (Barba et al.
           2009, Bird Study: 229 nests); one caterpillar a visit; parents feed
           from sunrise to near sunset, 15 h [est.].
       [S] 1.7 g at hatching, full mass by day 13 to 14, about 20 g the top
           (Orell 1983, Ornis Fennica); an adult is about 18 g.
       [S] Chicks in larger broods are lighter, most of all when food is short
           (Klomp 1970, Ardea 58, after Perrins 1965). With the father gone the
           chicks are lighter (Oecologia 2005, s00442-005-0088-2).
       [S] Heavier chicks are likelier to live to breed: Monrós et al. 2002, Oikos
           99:481, logit = −4.01 + 0.14 × grams; about 15 % live a year (PMC4930993).
           In "poor" years mass matters much, in "good" years hardly (Blakey &
           Perrins 1999, cited there). winter: 'mild' uses Monrós's slope; the
           ordinary (hard) winter is steeper [est.].
       [est.] food share of one parent 0.6, catch against food supply, a full
           chick's 32 caterpillars a day, and all of the cold-egg numbers.
       ============================================================ */
    const TIT = { eggDays: 13, days: 20, top: 20, m0: 1.7, r: 0.42, full: 32, hours: 15, hatch: 0.94 };
    const careP = p => { p = p || {}; return { n: Math.round(clamp(num(p.eggs, 9), 1, 15)), food: clamp(num(p.food, 1), 0.2, 2), parents: num(p.parents, 2) >= 2 ? 2 : 1, lining: clamp(num(p.lining, 4), 0, 6), night: clamp(num(p.night, 8), -5, 15), winter: p.winter === 'mild' ? 'mild' : 'hard', seed: Math.round(num(p.seed, 1)) }; };
    /* most caterpillars the parents can bring in a day for k chicks; with fewer than nine they
       could bring as much as for nine, but are not asked to [est.] */
    const canBring = (k, food, parents) => k <= 0 ? 0 : TIT.hours * (7.6 + Math.max(k, 9)) * 1.5 * food / (food + 0.5) * (parents === 2 ? 1 : 0.6);
    /* what one chick of m grams wants in a day */
    const wants = m => TIT.full * Math.pow(m / TIT.top, 0.75);
    /* Can she keep the eggs warm? The nest holds 33 °C above the night air bare,
       4 °C more for each cm of lining; below about 33 °C an egg does not hatch [est.] */
    const eggTemp = (lining, night) => Math.min(37.5, night + 33 + 4 * lining);
    const hatchChance = (lining, night) => TIT.hatch / (1 + Math.exp(-(eggTemp(lining, night) - 32.5) / 0.8));
    function liveChance(m, winter) {
      if (!(m > 0)) return 0;
      return winter === 'mild' ? 1 / (1 + Math.exp(4.01 - 0.14 * m)) : 0.32 / (1 + Math.exp(-(m - 18) * 0.8));
    }
    /* h chicks from hatching (day 0) to the day they fly (day 19) */
    function raise(h, food, parents) {
      const mass = [], fed = [], m = [], live = [], hungry = [], brought = [];
      for (let i = 0; i < h; i++) { m.push(TIT.m0 * (1 - 0.018 * i)); live.push(true); hungry.push(0); }   // later eggs hatch a little later
      for (let d = 0; d < TIT.days; d++) {
        mass.push(m.map((x, i) => live[i] ? x : null));
        const got = new Array(h).fill(0), k = live.filter(Boolean).length; let left = canBring(k, food, parents), sum = 0;
        let open = []; for (let i = 0; i < h; i++) if (live[i]) open.push(i);
        while (open.length && left > 1e-9) {                              // bigger chicks beg harder; a full chick closes its beak and the rest is shared
          let ws = 0; for (const i of open) ws += Math.pow(m[i], 1.3);
          const next = []; let used = 0;
          for (const i of open) { const w = wants(m[i]) - got[i], g = left * Math.pow(m[i], 1.3) / ws; if (g >= w) { got[i] += w; used += w; } else { got[i] += g; used += g; next.push(i); } }
          left -= used; if (next.length === open.length) break; open = next;
        }
        for (let i = 0; i < h; i++) sum += got[i];
        brought.push(sum); fed.push(got.map((g, i) => live[i] ? g : null));
        for (let i = 0; i < h; i++) if (live[i]) {
          const s = Math.min(1, got[i] / wants(m[i]));
          m[i] += Math.max(-0.08 * m[i], TIT.r * m[i] * (1 - m[i] / (TIT.top * Math.max(s, 0.05))));
          hungry[i] = s < 0.62 ? hungry[i] + 1 : 0;
        }
        /* after three days on much too little, the weakest chick is lost, at most one a day; the rest then get more [est.] */
        let weak = -1; for (let i = 0; i < h; i++) if (live[i] && hungry[i] >= 3 && (weak < 0 || m[i] <= m[weak])) weak = i;
        if (weak >= 0 && d < TIT.days - 1) live[weak] = false;
      }
      return { mass, fed, brought, flew: live, last: mass[TIT.days - 1].map((x, i) => live[i] ? x : null) };
    }
    const RAISED = new Map();
    function raised(h, food, parents) { const k = h + '|' + food + '|' + parents; if (!RAISED.has(k)) { if (RAISED.size > 300) RAISED.clear(); RAISED.set(k, raise(h, food, parents)); } return RAISED.get(k); }
    function liveSum(h, q) { return h ? raised(h, q.food, q.parents).last.reduce((s, m) => s + (m ? liveChance(m, q.winter) : 0), 0) : 0; }
    /* birds alive next spring, on average: over every number that may hatch */
    function aliveMean(p) {
      const q = careP(p), c = hatchChance(q.lining, q.night); let s = 0, pr = Math.pow(1 - c, q.n);
      for (let h = 0; h <= q.n; h++) { s += pr * liveSum(h, q); if (c < 1) pr *= (q.n - h) / (h + 1) * c / (1 - c); }
      return s;
    }
    function brood(p) {
      const q = careP(p), c = hatchChance(q.lining, q.night), r = rng(q.seed * 7919 + 13), hatched = [], id = [];
      const hu = [], wu = []; for (let i = 0; i < 15; i++) { hu.push(r()); wu.push(r()); }
      for (let i = 0; i < q.n; i++) { hatched.push(hu[i] < c); if (hatched[i]) id.push(i); }
      const h = id.length, R = raised(h, q.food, q.parents);
      const spread = row => { const o = new Array(q.n).fill(null); id.forEach((e, j) => { o[e] = row[j]; }); return o; };
      const mass = R.mass.map(spread), fed = R.fed.map(spread), fledgeMass = spread(R.last), fledged = fledgeMass.map(m => m !== null);
      const chance = fledgeMass.map(m => m === null ? 0 : liveChance(m, q.winter)), alive = chance.map((x, i) => wu[i] < x);
      const flew = R.last.filter(m => m !== null);
      return {
        eggs: q.n, eggDays: TIT.eggDays, days: TIT.days, eggTemp: eggTemp(q.lining, q.night), hatchChance: c, hatched, nHatched: h,
        mass, fed, brought: R.brought, fledged, nFledged: flew.length, fledgeMass, meanMass: flew.length ? flew.reduce((a, b) => a + b, 0) / flew.length : 0,
        chance, springAlive: { expected: aliveMean(p), draw: alive.filter(Boolean).length, who: alive },
        perChick: day => { const d = Math.round(clamp(day, 0, TIT.days - 1)), g = R.fed[d].filter(x => x !== null); return g.length ? g.reduce((a, b) => a + b, 0) / g.length : 0; }
      };
    }
    function moreAlive(A, B) { const a = aliveMean(A), b = aliveMean(B), top = Math.max(a, b); return top < 0.05 || Math.abs(a - b) < 0.08 * top ? 'same' : a > b ? 'A' : 'B'; }
    function clutchCurve(p) { const o = []; for (let n = 1; n <= 15; n++) o.push([n, aliveMean(Object.assign({}, p, { eggs: n }))]); return o; }
    const bestClutch = p => clutchCurve(p).reduce((b, c) => c[1] > b[1] ? c : b, [0, -1])[0];
  
    /* ============================================================
       3. FLOWER — white trumpet lily (Lilium longiflorum), and a grass
       [S] Janson 1992, Wageningen thesis (edepot.wur.nl/201610): pillar (style)
           about 9 cm, seed chamber (ovary) 4 to 5 cm; after a slow start of 6 h
           (longest tube 1 mm, about half the grains do not sprout) tubes grow
           2.4 mm an hour; they reach the end of the pillar in 2 days, more slowly
           in the chamber, the first ovules on day 3 to 4; 70 to 78 % of ovules get
           a tube. Amaki & Yamamoto 1988 estimated 5 mm an hour.
           Removing the petals did not change the share of seeds.
       [S] Grain 98 × 64 µm (thesis, Universitas Gadjah Mada).
       [est.] 30 ovules are drawn; a real lily chamber holds many more. Speed in
           the chamber 1 mm/h. All grass numbers (one ovule, two feathery tips,
           tube 3 mm at 4 mm/h, grain 35 µm). Pollen of another kind never sprouts
           here; in real life some does and stops on the way. A pillar with its tip
           cut off can still take 1 to 11 % (Janson): the model says none.
       ============================================================ */
    const LILY = { pillar: 90, chamber: 45, grain: 0.098, speed: 2.4, speedLow: 1.0, slow: 6, ovules: 30, petals: 6, stamens: 6, sprout: 0.5, joins: 0.75 };
    const GRASS = { pillar: 2, chamber: 1, grain: 0.035, speed: 4, speedLow: 4, slow: 0.2, ovules: 1, petals: 0, stamens: 3, sprout: 0.6, joins: 0.95 };
    const timesOwnLength = f => { const F = f === 'grass' ? GRASS : LILY; return (F.pillar + F.chamber / 2) / F.grain; };
    function tube(p) {
      p = p || {};
      const kind = p.flower === 'grass' ? 'grass' : 'lily', F = kind === 'grass' ? GRASS : LILY, n = Math.round(clamp(num(p.grains, 40), 0, 100));
      const off = p.plucked || {}, noTip = p.tip === true || p.tipPlucked === true || off.tip === true, where = p.where || 'tip';
      const gone = (where === 'petal' && (off.petals || kind === 'grass')) || (where === 'stamen' && off.stamens);
      const sticks = n > 0 && where === 'tip' && !noTip, sprouts = sticks && (p.pollen || 'same') !== 'other', r = rng(num(p.seed, 1) * 53 + 11), grains = [];
      for (let i = 0; i < n; i++) {
        const a = r(), b = r(), c = r(), d = r();                        // the same four draws for each grain whatever is chosen
        grains.push({ sprouted: sprouts && (i === 0 || a < F.sprout), start: F.slow * (0.15 + 0.35 * b), v: F.speed * (1 - 0.25 * c * c), u: d, ovule: -1, goal: F.pillar + F.chamber, arrive: Infinity });
      }
      /* ovules from the top down; early tubes pass the first ones, so each tube bends to a free ovule at random */
      const depth = [], ready = [], free = [];
      for (let k = 0; k < F.ovules; k++) { depth.push(F.pillar + F.chamber * (F.ovules === 1 ? 0.5 : 0.12 + 0.8 * k / (F.ovules - 1))); ready.push(r() < F.joins || F.ovules === 1); free.push(k); }
      const order = grains.map((g, i) => i).filter(i => grains[i].sprouted).sort((a, b) => (grains[a].start + F.pillar / grains[a].v) - (grains[b].start + F.pillar / grains[b].v));
      const arriveOv = new Array(F.ovules).fill(Infinity);
      const inPillar = g => F.slow + (F.pillar - F.grain * 10) / g.v + g.start;   // about 1 mm by the end of the slow start
      order.forEach(i => { const g = grains[i]; g.bottom = inPillar(g); if (!free.length) return; const k = free.splice(Math.floor(g.u * free.length), 1)[0]; g.ovule = k; g.goal = depth[k]; g.arrive = g.bottom + (depth[k] - F.pillar) / F.speedLow; arriveOv[k] = g.arrive; });
      const length = (t, i) => {
        const one = g => { if (!g.sprouted || t <= g.start) return 0; const t1 = g.start + F.slow, l1 = F.grain * 10; if (t < t1) return l1 * (t - g.start) / F.slow; const l = l1 + (t - t1) * g.v; return Math.min(g.goal, l < F.pillar ? l : F.pillar + (t - g.bottom) * F.speedLow); };
        return i === undefined ? grains.map(one) : one(grains[i]);
      };
      const arr = grains.map(g => g.arrive), first = arr.length ? Math.min.apply(null, arr) : Infinity;
      const ovulesReached = t => { const o = []; arriveOv.forEach((a, k) => { if (a <= t) o.push(k); }); return o; };
      const seedList = ready.map((x, k) => x && arriveOv[k] < Infinity), last = Math.max(0, ...arr.filter(isFinite));
      return { kind, sticks, sprouts, touches: n > 0 && !gone, grains, nSprouted: order.length, length, bottomHours: order.length ? Math.min(...order.map(i => grains[i].bottom)) : Infinity, arriveHours: first, lastHours: last, arrive: arr, ovuleDepth: depth, ovuleArrive: arriveOv, ovulesReached, seedsAt: t => seedList.filter((x, k) => x && arriveOv[k] <= t).length, seedList, seeds: seedList.filter(Boolean).length, parts: F };
    }
    const tubeOrNone = p => tube(p).nSprouted > 0 ? 'tube' : 'none';
  
    /* ============================================================
       4. POLLINATE — a bed of 12 × 6 plants, one summer day
       [S] White clover heads: under 3 seeds a head with bees kept out, 90 with
           bees (Dunavan, in McGregor's pollination handbook); 20 open heads gave
           2,290 seeds (114 a head) and 20 covered heads none (Darwin, Origin of
           Species). Clover needs pollen from another plant.
       [S] About 2 honeybees to a square metre through an 8 h day give clover all
           the seed it can set (19,420 a hectare; Canterbury study, AGRIS): this
           18 m² bed would need about 35, the end of the slider.
       [S] A sedge pollinated by wind set as much seed inside insect-proof mesh as
           outside (ESA 2013 meeting abstract).
       [est.] shares of pollen dropped and picked up, how fast heads fill, 100
           seeds a grass head, 15 % less pollen through the net.
       The day is speeded up about 1,150 times (8 h in 25 s). A bee really makes
       several hundred landings a day; here one landing stands for about ten.
       ============================================================ */
    const MW = { cols: 12, rows: 6, gap: 0.5, day: 480, minPerSec: 19.2, full: 100, self: 1.5, leave: 0.25, pick: 100, K: 300, dust: 600, hive: [3.9, 0, 0.7] };
    const isGrass = k => k === 2;
    function meadow(p) {
      p = p || {};
      const seed = Math.round(num(p.seed, 1)), r = rng(seed * 101 + 31), cols = Math.round(num(p.cols, MW.cols)), rows = Math.round(num(p.rows, MW.rows)), N = cols * rows, plants = [], what = p.plant || 'bee';
      /* kinds: 0 and 1 two bee flowers of different colour, 2 grass */
      const pair = what === 'grass' ? [2, 2] : what === 'mixed' ? [0, 2] : [0, 1], deck = [];
      for (let i = 0; i < N; i++) deck.push(pair[i % 2]);
      for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const kind = p.planting === 'clumps' ? pair[(Math.floor(i / 3) + Math.floor(j / 3)) % 2] : deck[j * cols + i];
        plants.push({ id: j * cols + i, col: i, row: j, x: (i - (cols - 1) / 2) * MW.gap + (r() - 0.5) * 0.12, y: (j - (rows - 1) / 2) * MW.gap + (r() - 0.5) * 0.12, z: kind === 2 ? 0.7 : 0.35 + 0.1 * r(), kind, anther: 1, own: 0, other: 0, wrong: 0, visits: 0 });
      }
      const near = new Float64Array(N * N);                               // how much wind pollen b gets from a: thins out with distance
      for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) if (a !== b && isGrass(plants[a].kind) && isGrass(plants[b].kind)) near[b * N + a] = 1 / (Math.hypot(plants[a].x - plants[b].x, plants[a].y - plants[b].y) + 1);
      const W = { t: 0, day: MW.day, done: false, N, cols, rows, plants, bees: [], dust: [], got: new Float64Array(N * N), near, seeds: new Array(N).fill(0), covered: new Array(N).fill(false), seedsUnder: null, seedsOpen: null, r, landings: 0, _w: 0, _b: 0 };
      return W;
    }
    const covers = (W, i, net) => (W.plants[i].col + 0.5) / W.cols < net;
    function addBee(W) {
      const r = W.r, b = { x: MW.hive[0], y: MW.hive[1], z: MW.hive[2], at: -1, target: -1, kind: r() < 0.5 ? 0 : 1, load: new Float64Array(W.N), full: 0, phase: 'home', left: r() * 25, t: 0, T: 1, x0: MW.hive[0], y0: MW.hive[1], z0: MW.hive[2], past: [], heading: Math.PI };
      if (!W.plants.some(q => q.kind === b.kind)) b.kind = W.plants.some(q => q.kind === 0) ? 0 : 1;
      W.bees.push(b);
    }
    function nextFlower(W, b, net, constancy) {
      const r = W.r, keep = r() < constancy, u = r(); let sum = 0; const w = W._wt || (W._wt = new Float64Array(W.N));
      for (let i = 0; i < W.N; i++) {
        const q = W.plants[i]; w[i] = 0;
        if (isGrass(q.kind) || W.covered[i] || b.past.indexOf(i) >= 0 || (keep && q.kind !== b.kind)) continue;
        w[i] = b.at < 0 ? 1 : Math.exp(-Math.hypot(q.x - b.x, q.y - b.y) / 0.7); sum += w[i];
      }
      if (!sum) return -1;
      let x = u * sum; for (let i = 0; i < W.N; i++) if (w[i]) { x -= w[i]; if (x <= 0) return i; }
      for (let i = W.N - 1; i >= 0; i--) if (w[i]) return i; return -1;
    }
    function land(W, b) {
      const to = b.target, q = W.plants[to], N = W.N; W.landings++; q.visits++; b.at = to;
      let best = -1, bv = 1;
      for (let s = 0; s < N; s++) {
        const n = b.load[s]; if (n < 0.5) { b.load[s] = 0; continue; }
        const g = n * MW.leave; b.load[s] = n - g; W.got[to * N + s] += g;
        if (s === to) q.own += g; else if (W.plants[s].kind === q.kind) q.other += g; else q.wrong += g;
        if (s !== to && g > bv) { bv = g; best = s; }
      }
      if (best >= 0) puff(W, { from: best, to, by: 'bee', bee: W.bees.indexOf(b), t: W.t, T: 0, works: W.plants[best].kind === q.kind });
      b.load[to] += MW.pick * q.anther; W.got[to * N + to] += 6 * q.anther; q.own += 6 * q.anther; q.anther = Math.max(0.15, q.anther * 0.93);   // the bee also knocks its own pollen onto it
      b.kind = q.kind;
      b.past.push(to); if (b.past.length > 4) b.past.shift();
      b.full = 0; for (let s = 0; s < N; s++) b.full += b.load[s];
    }
    function puff(W, d) { W.dust.push(d); if (W.dust.length > MW.dust) W.dust.shift(); }
    /* move the bed on by dt minutes; p may change at any time (the net slides) */
    function meadowStep(W, p, dt) {
      p = p || {};
      const net = clamp(num(p.net, 0), 0, 1), nb = Math.round(clamp(num(p.bees, 12), 0, 40)), con = clamp(num(p.constancy, 0.8), 0, 1), wind = clamp(num(p.wind, 3), 0, 10), N = W.N;
      for (let i = 0; i < N; i++) W.covered[i] = covers(W, i, net);
      while (W.bees.length < nb) addBee(W);
      if (W.bees.length > nb) W.bees.length = nb;
      let left = Math.min(num(dt, 0.32), W.day - W.t);
      while (left > 1e-9) {
        const h = Math.min(2, left); left -= h; W.t += h;
        for (const b of W.bees) {
          if (b.phase === 'fly' && W.covered[b.target]) { b.phase = 'sit'; b.left = 0; }        // the net came down in front of it
          if (b.phase !== 'fly') {
            b.left -= h; if (b.left > 0) { if (b.phase === 'home') hover(b, W.t); continue; }
            const n = nextFlower(W, b, net, con);
            if (n < 0) { goHome(b); hover(b, W.t); continue; }
            const q = W.plants[n]; b.target = n; b.phase = 'fly'; b.x0 = b.x; b.y0 = b.y; b.z0 = b.z; b.t = 0; b.T = 3 + 2.5 * Math.hypot(q.x - b.x, q.y - b.y); b.heading = Math.atan2(q.y - b.y, q.x - b.x);
          }
          b.t += h; const q = W.plants[b.target], u = Math.min(1, b.t / b.T), s = u * u * (3 - 2 * u);
          b.x = b.x0 + (q.x - b.x0) * s; b.y = b.y0 + (q.y - b.y0) * s; b.z = b.z0 + (q.z - b.z0) * s + 0.25 * Math.sin(Math.PI * u);
          if (u >= 1) { land(W, b); b.phase = 'sit'; b.left = 5 + 3 * W.r(); }
        }
        if (wind > 0) windPollen(W, wind, h);
      }
      const ripe = W.t / W.day; let su = 0, nu = 0, so = 0, no = 0;
      for (let i = 0; i < N; i++) { const q = W.plants[i]; W.seeds[i] = seedsOf(q, ripe); if (W.covered[i]) { su += W.seeds[i]; nu++; } else { so += W.seeds[i]; no++; } }
      W.seedsUnder = nu ? su / nu : null; W.seedsOpen = no ? so / no : null; W.done = W.t >= W.day - 1e-9;
      return W;
    }
    const seedsOf = (q, ripe) => Math.min(MW.full, MW.full * (1 - Math.exp(-q.other / MW.K)) + (isGrass(q.kind) ? 0 : MW.self * num(ripe, 1)));
    function goHome(b) { if (b.phase !== 'home') { b.phase = 'home'; b.left = 6; b.at = -1; b.target = -1; } else b.left = 6; }
    function hover(b, t) { const a = t * 0.35 + b.kind * 3 + b.load.length, i = 0.12; b.x += (MW.hive[0] + 0.25 * Math.cos(a) - b.x) * i; b.y += (MW.hive[1] + 0.25 * Math.sin(a * 1.3) - b.y) * i; b.z += (MW.hive[2] + 0.1 * Math.sin(a * 2) - b.z) * i; }
    /* Wind: dry, light grass pollen (a grain falls about 4 cm a second by Stokes' law)
       drifts right across the bed; the wind veers all day, so no side is favoured.
       What lands on a feathery tip hardly depends on wind once the air moves. */
    function windPollen(W, wind, h) {
      const N = W.N, f = 0.27 * wind / (wind + 0.5) * h; let any = 0;
      for (let b = 0; b < N; b++) {
        if (!isGrass(W.plants[b].kind)) continue; any++;
        const k = f * (W.covered[b] ? 0.85 : 1); let s = 0;
        for (let a = 0; a < N; a++) { const g = W.near[b * N + a] * k; if (g) { W.got[b * N + a] += g; s += g; } }
        W.plants[b].other += s;
      }
      if (!any) return;
      W._w += h * Math.min(1.2, 0.3 * wind);                              // specks to draw: a few of the millions
      while (W._w >= 1) {
        W._w -= 1; const r = W.r, a = Math.floor(r() * N), b = Math.floor(r() * N);
        if (a === b || !isGrass(W.plants[a].kind) || !isGrass(W.plants[b].kind)) continue;
        puff(W, { from: a, to: b, by: 'wind', bee: -1, t: W.t, T: Math.max(2, 14 / wind * Math.hypot(W.plants[a].x - W.plants[b].x, W.plants[a].y - W.plants[b].y) + 2), works: true });
      }
    }
    /* a grain falling in still air, m/s (Stokes): grass, 35 micrometres, about 0.037 */
    const settle = (micron, density) => (num(density, 1000) - RHO) * G * Math.pow(micron * 1e-6, 2) / (18 * 1.81e-5);
    /* seeds a head by kind of plant: { under: [k0, k1, k2], open: [..] }, null where there is none */
    function seedsBy(W) {
      const a = { under: [0, 0, 0], open: [0, 0, 0] }, n = { under: [0, 0, 0], open: [0, 0, 0] };
      W.plants.forEach((q, i) => { const k = W.covered[i] ? 'under' : 'open'; a[k][q.kind] += W.seeds[i]; n[k][q.kind]++; });
      for (const k in a) a[k] = a[k].map((x, i) => n[k][i] ? x / n[k][i] : null);
      return a;
    }
    /* what the violet lamp shows: specks stuck on each plant and the plant each came from */
    function lamp(W, max) {
      const N = W.N, out = []; let tot = 0; for (let i = 0; i < N * N; i++) tot += W.got[i];
      if (!tot) return out; const per = tot / num(max, 600);
      for (let to = 0; to < N; to++) { let carry = 0.5 * per; for (let s = 0; s < N; s++) { carry += W.got[to * N + s]; while (carry >= per) { carry -= per; out.push({ on: to, from: s, works: s !== to && W.plants[s].kind === W.plants[to].kind }); } } }
      return out;
    }
    const meadowMean = memo(120, p => [p.net, p.bees, p.constancy, p.plant, p.wind, p.planting, p.seed].join('|'), p => {
      let u = 0, o = 0, nu = 0, no = 0;
      for (let s = 0; s < 3; s++) { const W = meadow(Object.assign({}, p, { seed: num(p.seed, 1) * 10 + s })); meadowStep(W, p, W.day); if (W.seedsUnder !== null) { u += W.seedsUnder; nu++; } if (W.seedsOpen !== null) { o += W.seedsOpen; no++; } }
      return { under: nu ? u / nu : null, open: no ? o / no : null };
    });
    /* seeds per flower head, under the net against in the open. With no net (or a net over all) only one side exists */
    function whichSide(p) {
      const E = meadowMean(p), u = E.under === null ? 0 : E.under, o = E.open === null ? 0 : E.open, top = Math.max(u, o);
      if (top < 8) return 'neither';
      return Math.abs(u - o) < 0.15 * top ? 'same' : u > o ? 'under' : 'open';
    }
  
    /* ============================================================
       5. SEEDS — silver maple (Acer saccharinum), and three others
       [S] Whole winged seed: 131 mg, wing 41 of 52 mm² , falls 0.99 m/s, 19 %
           spread (Sipe & Linnerooth 1995, Am. J. Bot. 82:1412, 300 seeds).
       [S] Cut the wing: speed rises as (area left)^−0.79, and up to 40 % can go
           before it stops spinning (PMC10907639, eight maples).
       [S] Spin 81 rad/s = 13 turns a second and 0.87 of the wind's speed (Norway
           maple, arXiv 2010.12553). Dandelion 0.39 m/s (Cummins et al. 2018).
       Not spinning, it drops like a small stone: v = √(2mg/ρCA), C = 1.2.
       [S] Holm-oak acorns are carried by jays 250 m and more, some 1 km (Gómez
           2003, Ecography 26:573). [est.] half the crop taken, mean 150 m; birds
           carry six cherries in ten, mean 40 m.
       [S] Light under a wood 2.6 % of full daylight: every aspen seedling (a tree
           that needs light) died there, many lived in clearings (Kaelke et al.
           2001, Can. J. For. Res. 31:1602); in 0.6 to 7 % light only kinds that
           stand shade last (Walters & Reich 2000, Ecology 81:1887). Silver maple
           "cannot compete with overtopping vegetation, first-year mortality is
           high" (US Forest Service, Silvics) though on good soil it is rated
           tolerant. Seedlings far from the parent and in light gaps live best
           (Augspurger 1983, J. Ecol. 71:759).
       [est.] The survival curve: no source gives silver maple year by year.
       ============================================================ */
    const SEED = {
      maple: { name: 'silver maple', head: 111e-6, wing: 19.2e-6, aHead: 11e-6, aWing: 41e-6, v: 0.99, half: 0.16, windage: 0.87 },
      dandelion: { name: 'dandelion', v: 0.39, top: 0.3, half: 0.2, windage: 1 },
      acorn: { name: 'acorn', m: 3e-3, a: 1.8e-4, half: 0.08, windage: 1, carried: 0.5, mean: 150 },
      cherry: { name: 'cherry', m: 5e-3, a: 2.5e-4, half: 0.16, windage: 1, carried: 0.6, mean: 40 }
    };
    const SPIN = { need: 0.62, turns: 81.4 / TAU };
    const areaLeft = wing => (SEED.maple.aHead + SEED.maple.aWing * wing) / (SEED.maple.aHead + SEED.maple.aWing);
    const stoneSpeed = (m, a, C) => Math.sqrt(2 * m * G / (RHO * C * a));
    const spins = (wing, need) => areaLeft(clamp(wing, 0, 1)) >= num(need, SPIN.need);
    /* steady fall speed in still air, m/s; wing 0..1 of its length left (maple) */
    function fallSpeed(wing, seed, need) {
      const S = SEED[seed || 'maple'] || SEED.maple; wing = clamp(num(wing, 1), 0, 1);
      if (S === SEED.maple) return spins(wing, need) ? S.v * Math.pow(areaLeft(wing), -0.79) : stoneSpeed(S.head + S.wing * wing, S.aHead + S.aWing * wing, 1.2);
      return S.v || stoneSpeed(S.m, S.a, 0.5);
    }
    /* time to fall h metres from rest, speed building up to v: z = v²/g · ln cosh(gt/v) */
    const fallTime = (h, v) => { const x = G * h / (v * v); return x > 30 ? h / v + v * Math.LN2 / G : v / G * Math.log(Math.exp(x) + Math.sqrt(Math.exp(2 * x) - 1)); };
    const fallen = (t, v) => { const x = G * t / v; return v * v / G * (x > 30 ? x - Math.LN2 : Math.log(Math.cosh(x))); };
    /* wind over grass: faster higher up (measured at 10 m), roughness 0.05 m; I = its sum from the ground to z */
    const Z0 = 0.05, LN = Math.log(10 / Z0), windAt = (U, z) => z <= Z0 ? 0 : U * Math.log(z / Z0) / LN;
    const windSum = z => z <= Z0 ? 0 : (z * Math.log(z / Z0) - z + Z0) / LN;
    function drop(p) {
      p = p || {};
      const kind = SEED[p.seed] ? p.seed : 'maple', S = SEED[kind], wing = clamp(num(p.wing, 1), 0, 1), U = clamp(num(p.wind, 3), 0, 12), H = kind === 'dandelion' ? S.top : clamp(num(p.tree, 15), 3, 30);
      const n = Math.round(clamp(num(p.n, 300), 1, 400)), r = rng(num(p.rng, num(p.rand, 1)) * 131 + 77), crown = kind === 'dandelion' ? 0.05 : 0.8 * clamp(num(p.shade, 6), 2, 12), seeds = [];
      for (let i = 0; i < n; i++) {
        const u = [r(), r(), r(), r(), r(), r()], g1 = gauss(r), g2 = gauss(r), g3 = gauss(r), g4 = gauss(r);   // the same draws for every setting
        const a0 = TAU * u[0], rad = crown * Math.sqrt(u[1]), x0 = rad * Math.cos(a0), y0 = rad * Math.sin(a0), z0 = kind === 'dandelion' ? H : H * (0.5 + 0.5 * u[2]);
        const need = SPIN.need + 0.05 * clamp(g4, -2, 2), sp = kind === 'maple' && spins(wing, need);
        let v = fallSpeed(wing, kind, need) * (kind === 'maple' ? Math.max(0.55, 1 + 0.19 * g1) : Math.max(0.7, 1 + 0.08 * g1));
        const Ui = U * Math.exp(0.35 * g2 - 0.06);                        // some fall in a gust, some in a lull [est.]
        const lift = 0.03 * Ui * g3; v = Math.max(0.45 * v, v - lift);    // air also moves up and down [est.]
        const T = fallTime(z0, v), dir = 0.25 * gauss(r), tau = v / G, w = S.windage * T / (T + 1.5 * tau);   // a heavy seed is slow to pick up the wind's speed
        const run = w * Ui * windSum(z0) / z0 * T, s = { x0, y0, z0, v, T, spin: sp ? SPIN.turns * v / S.v : 0, turning: sp, by: 'wind', x: x0 + run * Math.cos(dir), y: y0 + run * Math.sin(dir), run, dir };
        if (S.carried && u[3] < S.carried) { const L = -S.mean * Math.log(1 - 0.995 * u[4]), a = TAU * u[5]; s.by = 'bird'; s.x = L * Math.cos(a); s.y = L * Math.sin(a); s.wait = 9 * ((i * 0.618) % 1); s.T = s.wait + 5 + Math.min(12, L / 10); }   // birds come one after another
        s.dist = Math.hypot(s.x, s.y); s.angle = Math.atan2(s.y, s.x); seeds.push(s);
      }
      /* where seed i is t seconds after leaving: writes [x, y, z, turns so far] */
      const posAt = (i, t, out) => {
        const s = seeds[i], o = out || [0, 0, 0, 0]; t = clamp(t, 0, s.T);
        if (s.by === 'bird') { const f = Math.max(0, t - s.wait) / (s.T - s.wait); o[0] = s.x0 + (s.x - s.x0) * f; o[1] = s.y0 + (s.y - s.y0) * f; o[2] = s.z0 * (1 - f) + 6 * Math.sin(Math.PI * f); o[3] = 0; return o; }
        const z = Math.max(0, s.z0 - fallen(t, s.v)), all = windSum(s.z0), k = t >= s.T ? 1 : all > 0 ? 1 - windSum(z) / all : t / s.T;
        o[0] = s.x0 + (s.x - s.x0) * k; o[1] = s.y0 + (s.y - s.y0) * k; o[2] = t >= s.T ? 0 : z; o[3] = s.spin * t; return o;
      };
      const d = seeds.map(s => s.dist).sort((a, b) => a - b);
      return { kind, seeds, n, posAt, longest: Math.max(...seeds.map(s => s.T)), median: d[n >> 1], far95: d[Math.floor(n * 0.95)], farthest: d[n - 1], landings: seeds.map(s => s.dist) };
    }
    /* share of full daylight at a distance from the trunk: 4 % under the crown, open light a little
       beyond its edge. A dandelion stands in the meadow: only its own leaves (0.2 m) shade the ground */
    const light = (dist, shade, kind) => { const own = kind === 'dandelion', R = own ? 0.2 : clamp(num(shade, 6), 2, 12), e = own ? 0.05 : 0.5 + 0.08 * R; return 0.04 + 0.96 / (1 + Math.exp(-(dist - R - 1.5 * e) / (e / 2))); };
    /* chance that a young plant lives through a year in this light [est.]: most fail in their first year */
    const yearChance = (L, kind, year) => { const h = (SEED[kind] || SEED.maple).half; return (year <= 1 ? 0.25 : 0.85) * L * L / (L * L + h * h); };
    const fiveChance = (dist, shade, kind, years) => { const L = light(dist, shade, kind); let c = 1; for (let y = 1; y <= num(years, 5); y++) c *= yearChance(L, kind, y); return c; };
    /* landings: a drop() result, its .seeds, or plain distances */
    function grow(landings, shade, years, o) {
      o = o || {}; const D = landings && landings.seeds ? landings : null, list = D ? D.seeds : landings || [], kind = o.seed || (D && D.kind) || 'maple', Y = num(years, 5), r = rng(num(o.rng, 1) * 17 + 3), room = kind === 'dandelion' ? 0.15 : 1, lives = [], count = new Array(Y + 1).fill(0); count[0] = list.length;
      for (let i = 0; i < list.length; i++) {
        const d = typeof list[i] === 'number' ? list[i] : list[i].dist, L = light(d, shade, kind), row = []; let live = true;
        for (let y = 1; y <= Y; y++) { const u = r(); if (live && u >= yearChance(L, kind, y)) live = false; row.push(live); if (live) count[y]++; }
        lives.push(row);
      }
      /* room to stand: of two young trees nearer than 1 m the second stops in the last year [est.] */
      if (D && Y > 1) { const kept = []; for (let i = 0; i < list.length; i++) if (lives[i][Y - 1]) { const s = list[i]; if (kept.some(k => Math.hypot(k.x - s.x, k.y - s.y) < room)) { lives[i][Y - 1] = false; count[Y]--; } else kept.push(s); } }
      const young = []; lives.forEach((row, i) => { if (row[Y - 1]) young.push(i); });
      return { lives, count, young, years: Y };
    }
    /* seeds (or young trees) in rings of w metres out to max; the last bin takes all beyond */
    function histogram(dists, w, max) { const n = Math.ceil(max / w), b = new Array(n + 1).fill(0); dists.forEach(d => { b[Math.min(n, Math.floor(d / w))]++; }); return b; }
    const seedKey = p => [p.seed, p.wing, p.wind, p.tree, p.shade].join('|');
    const youngMean = memo(120, seedKey, p => {
      const shade = p.seed === 'dandelion' ? 0.2 : clamp(num(p.shade, 6), 2, 12); let close = 0, far = 0, landClose = 0, n = 0;
      for (let s = 1; s <= 4; s++) { const D = drop(Object.assign({}, p, { n: 300, rng: 400 + s })); D.landings.forEach(d => { const c = fiveChance(d, shade, D.kind); n++; if (d <= shade) { close += c / 4; landClose++; } else far += c / 4; }); }
      return { close, far, landClose: landClose / n };                    // young trees from 300 seeds, on average
    });
    /* where the young trees stand after five years: 'close' = under the parent's shade */
    function whereYoung(p) { const E = youngMean(p || {}), all = E.close + E.far; if (all < 1) return 'nowhere'; const c = E.close / all; return c > 0.6 ? 'close' : c < 0.3 ? 'far' : 'even'; }
    /* where most seeds land: ask this before saying "most fall close" */
    const whereLand = p => { const c = youngMean(p || {}).landClose; return c > 0.6 ? 'close' : c < 0.4 ? 'far' : 'both'; };
  
    return {
      rng,
      WB, seenFrom, danger, season, expected, bestTail, moreOrFewer, andersson,
      TIT, canBring, wants, hatchChance, liveChance, brood, aliveMean, moreAlive, clutchCurve, bestClutch,
      LILY, GRASS, timesOwnLength, tube, tubeOrNone,
      MW, meadow, meadowStep, seedsBy, settle, lamp, meadowMean, whichSide,
      SEED, fallSpeed, fallTime, windAt, drop, light, yearChance, fiveChance, grow, histogram, youngMean, whereYoung, whereLand
    };
  })();

  /* ============================================================
     THE EXPERIMENT — set-ups, settings, the run
     ============================================================ */
  const M = M3, PI = Math.PI;
  const SETUPS = [
    { value: 'courtship', label: 'A tail to be chosen', teaches: ['E3.1'] },
    { value: 'care', label: 'Nine eggs or fourteen?', teaches: ['E3.2'] },
    { value: 'flower', label: 'Down inside a lily', teaches: ['E3.3'] },
    { value: 'pollinate', label: 'A net over the bees', teaches: ['E3.4'] },
    { value: 'seeds', label: 'Cut the wing, shake the tree', teaches: ['E3.5'] }
  ];
  const BASE = { setup: 'courtship',
    tail: 75, kites: 0, visits: 4, nb1: 25, nb2: 50, grass: 0.5,
    when: 0, eA: 9, eB: 14, pA: 2, pB: 2, linA: 4, linB: 4, food: 1, night: 6,
    where: 'tip', grains: 30, pollen: 'same', noPetals: false, noStamens: false, noTip: false, flower: 'lily',
    net: 0.5, plant: 'bee', planting: 'mixed', bees: 24, loyal: 0.9, breeze: 3,
    seedKind: 'maple', wing: 1, wind: 0.7, tree: 15, shade: 8 };
  /* What the student's hand moves in each experiment. A new run (Reset, Predict again, another setting) puts it back to where
     the experiment began: BASE, or the value its ready-made settings gave (kept in p.home). Everything else stays as it was set.
     A value that was given since the last picture (a preset, a link) is a new start and stays; one that the run has already shown is where the hand left it.
     A slider moved after a result (the clock S.t runs on) changes only itself: the month stays August while the soil gets deeper. */
  const HANDS = { care: ['when'] };
  const preset = o => Object.assign({}, BASE, o, { home: Object.values(HANDS).flat().filter((k, i, a) => a.indexOf(k) === i && o && k in o).map(k => k + '=' + o[k]).join(';') });
  /* the right answer of a quiz question is written first above; here it moves to another place, a different one each time */
  const MIX = Q => Q.map((q, i) => { const k = [2, 0, 3, 1, 3, 1][i % 6] % q.options.length, o = q.options.filter((_, j) => j !== q.answer); o.splice(k, 0, q.options[q.answer]); return Object.assign({}, q, { options: o, answer: k }); });
  const noteHands = S => { const W = S.handWas = S.handWas || {}; Object.values(HANDS).flat().forEach(k => { W[k] = S.p[k]; }); };
  const goHome = S => { const p = S.p, W = S.t > 0 && S.homeFor === p.setup ? null : S.handWas, H = {}; S.homeFor = p.setup; String(p.home || '').split(';').forEach(q => { const e = q.split('='); if (e[1] != null) H[e[0]] = +e[1]; }); (HANDS[p.setup] || []).forEach(k => { if (W && p[k] === W[k]) p[k] = k in H ? H[k] : BASE[k]; }); noteHands(S); };
  /* a slider or a switch tells the lab that something has changed, unless it says that it need not */
  /* choices that bring other controls with them: the deck is built again, and the button keeps the focus */
  const DECK = ['plant', 'seedKind'], keepFocus = () => { const k = document.activeElement && document.activeElement.closest && document.activeElement.closest('.ctl'); if (!k) return; const key = k.dataset.key; requestAnimationFrame(() => { const b = document.querySelector('.ctl[data-key="' + key + '"] button[aria-pressed="true"], .ctl[data-key="' + key + '"] input'); if (b) b.focus({ preventScroll: true }); }); };
  const LIVE = G => G.map(g => Object.assign({}, g, { items: g.items.map(it => Object.assign({}, it, (!it.type || it.type === 'toggle') && it.restructure === undefined && !it.display ? { restructure: true } : null, DECK.indexOf(it.key) >= 0 ? { rebuild: true, onChange: keepFocus } : null)) }));
  const is = (...a) => S => a.indexOf(S.p.setup) >= 0;
  const f0 = v => v.toFixed(0), f1 = v => v.toFixed(1), f2 = v => v.toFixed(2), neg = s => String(s).replace('-', '−');
  const HOME = { courtship: [-1.55, 0.05], care: [-1.55, 0.06], flower: [-1.55, 0.10], pollinate: [-1.55, 0.32], seeds: [-1.56, 0.15] };
  const hash = (i, j, k) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul((k || 0) | 0, 1440662683) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

  /* once the student has predicted, the lab waits for the student's hand: pull the tail, turn the days, carry the brush, pull the net, shake the tree */
  const stepAsks = S => { const R = window.__R; return !!(R && R.S === S && R.wtOn && !R.wtShown); }, asking1 = S => !!A3() && A3().asked(S) === 'run';          // a guided step has asked · a guess is made and its test is still to come
  const mine = S => !!A3() && (['run', 'told', 'again'].indexOf(A3().asked(S)) >= 0 || stepAsks(S));          // the student's hand starts it, never the clock
  function setup(S) {
    const p = S.p; goHome(S); if (!S.cam || S.camFor !== p.setup) { const h = HOME[p.setup]; S.cam = Camera({ theta: h[0], phi: h[1], dist: 5, target: [0, 0, 0.8], fov: 0.66 }); S.camFor = p.setup; S.cam.minDist = 1; S.cam.maxDist = 16; }
    S.ta = 0; S.miss = 0; ({ courtship: setTail, care: setCare, flower: setFlower, pollinate: setBed, seeds: setSeeds })[p.setup](S);
  }
  function step(S, dt) { noteHands(S); S.miss = Math.max(0, (S.miss || 0) - dt); S.ta += dt; ({ courtship: stepTail, care: stepCare, flower: stepFlower, pollinate: stepBed, seeds: stepSeeds })[S.p.setup](S, dt); }

  /* ---------------- 1 · courtship: one watched season, chosen to be a usual one ---------------- */
  const courtP = p => ({ tail: p.tail, nb1: p.nb1, nb2: p.nb2, kites: p.kites, visits: p.visits, grass: p.grass });
  const PK = {}; function usual(p) { const k = Object.values(courtP(p)).join(); if (PK[k]) return PK[k]; const E = M.expected(courtP(p)); let best = null, bd = 1e9; for (let s = 1; s <= 24; s++) { const R = M.season(Object.assign({ seed: s }, courtP(p))), e = R.nests.reduce((t, n, i) => t + Math.abs(n[n.length - 1] - E.nests[i]), 0) + (R.alive[0][44] === (E.survive[0] > .5) ? 0 : 1.5); if (e < bd) { bd = e; best = R; } } return (PK[k] = { R: best, E }); }
  const SEASON = 22, TOP = [1, 0, 2];                              // seconds for 45 days; the patch each male of the model holds: left, yours, right
  function setTail(S) { const U = usual(S.p); S.R = U.R; S.E = U.E; S.day = 0; S.more = 0; S.rows = [M.expected(Object.assign(courtP(S.p), { tail: 50 })).nests[0], U.E.nests[0]].map(v => Math.round(v * 10)); S.snip = 0; S.fit = 50; S.on = false; S.drag = false; S.nests = [0, 0, 0]; S.alive = [true, true, true]; S.fem = []; S.kites = []; placeTail(S); }
  const slotOf = m => TOP.indexOf(m), nbAt = (i, t) => { const P = PATCH[i ? 2 : 0], a = t * .5 + i * 2; return [P[0] + .30 * Math.cos(a), P[1] + .2 * Math.sin(a), .85 + .07 * Math.sin(t * 1.7 + i)]; };          // where a neighbour hovers: bird and label ask the same line
  function placeTail(S) {
    const R = S.R, d = S.day, di = Math.min(44, Math.floor(d)); S.nests = TOP.map(m => R.nests[m][di]); S.alive = TOP.map(m => R.alive[m][di]);
    S.fem = R.females.map((F, i) => {
      const ev = F.events, home = [(-3.2 + 6.4 * hash(i, 1, 2)), 3.4 + 1.8 * hash(i, 2, 2), 1.0 + .7 * hash(i, 3, 2)], at = k => { const P = PATCH[slotOf(ev[k].male)], a = i * 1.9 + k; return [P[0] + .55 * Math.cos(a), P[1] - .25 + .25 * Math.sin(a), .72 + .12 * Math.sin(a * 2)]; };
      let k = 0; while (k < ev.length && ev[k].day <= d) k++; if (k && ev[k - 1].stays && d > ev[k - 1].day + .25) return { nest: true };
      const A = k ? at(k - 1) : home, B = k < ev.length ? at(k) : [home[0] * 1.6, home[1] + 2, home[2] + .8], t0 = k ? ev[k - 1].day : 0, t1 = k < ev.length ? ev[k].day : t0 + 8, u = clamp((d - t0) / Math.max(.3, t1 - t0), 0, 1), f = u * u * (3 - 2 * u); return { x: lerp(A[0], B[0], f), y: lerp(A[1], B[1], f), z: lerp(A[2], B[2], f) + .18 * Math.sin(PI * f) + .03 * Math.sin(S.ta * 6 + i), h: Math.atan2(B[1] - A[1], B[0] - A[0]) };
    });
    S.kites = []; for (let i = 0; i < S.p.kites; i++) { const a = S.ta * .55 + i * 2.1, c = { x: 1.6 + 1.5 * Math.cos(a) - i * 1.4, y: 3.6 + .9 * Math.sin(a), z: 1.62 + .10 * Math.sin(a * 1.7) + i * .10, h: a + PI / 2, bank: -.35 }; const e = R.kiteDays.find((q, j) => j % S.p.kites === i && Math.abs(q.day - d) < .9); if (e) { const P = PATCH[slotOf(e.male)], u = 1 - Math.abs(e.day - d) / .9, f = u * u * (3 - 2 * u); c.x = lerp(c.x, P[0], f); c.y = lerp(c.y, P[1], f); c.z = lerp(c.z, 1.0, f); c.bank = 0; c.pitch = .5 * f; } S.kites.push(c); }
  }
  function stepTail(S, dt) {
    if (S.snip > 0 && S.snip < 1) S.snip = Math.min(1, S.snip + dt / 1.2);
    if (!S.on) { if (!mine(S) && !S.drag) { const d = S.p.tail - S.fit; S.fit += Math.sign(d) * Math.min(Math.abs(d), dt * 30); } if (!S.drag && Math.abs(S.fit - S.p.tail) < .5) { S.on = true; S.fit = S.p.tail; if (S.fit < 50) S.snip = .001; } }
    else { if (S.day >= 45) S.more = Math.min(1, S.more + dt / 3.5); S.day = Math.min(45, S.day + dt * 45 / SEASON); } placeTail(S);
  }

  /* ---------------- 2 · care: eggs 13 days, chicks 20 days, a winter, a spring ---------------- */
  const careP = (p, b) => ({ eggs: b ? p.eB : p.eA, food: p.food, parents: b ? p.pB : p.pA, lining: b ? p.linB : p.linA, night: p.night, seed: 3 + b });
  const BOX = {}; let WELL = null;
  function boxOf(p, b) {
    const q = careP(p, b), k = Object.values(q).join(); if (BOX[k]) return BOX[k]; const B = M.brood(q); if (!WELL) WELL = M.brood({ eggs: 4, food: 2, seed: 1 }); const need = d => { const m = WELL.mass[d].filter(x => x); return m.length ? Math.max(...m) : 18; }, ks = Object.keys(BOX); if (ks.length > 60) delete BOX[ks[0]];
    const D = []; for (let d = 0; d < B.days; d++) { const m = B.mass[d].filter(x => x !== null && x > 0); D.push({ n: m.length, mass: m, per: m.length ? B.perChick(d) : 0, mean: m.length ? m.reduce((a, v) => a + v, 0) / m.length : 0, need: need(d) }); }
    return (BOX[k] = { eggs: q.eggs, parents: q.parents, hatched: B.hatched, nHatched: B.nHatched, fledged: B.nFledged, fledgeMass: B.meanMass || 0, spring: Math.round(M.aliveMean(q) * 10), D, day: d => D[clamp(Math.floor(d - 13), 0, D.length - 1)] });
  }
  const SPR = 23.2;                                              // the rail of days: 0 eggs laid, 5.5 hatched, 18.5 flown, 23 next spring
  function setCare(S) { S.box = [boxOf(S.p, 0), boxOf(S.p, 1)]; S.tl = S.p.when; S.own = false; stepCare(S, 0); }
  function stepCare(S, dt) {
    const p = S.p; if (mine(S)) S.own = true; if (!S.own && p.when < SPR) p.when = Math.min(SPR, p.when + dt); S.tl += (p.when - S.tl) * (dt > 0 ? 1 - Math.exp(-dt * 12) : 1); if (Math.abs(S.tl - p.when) < .02) S.tl = p.when; const t = S.tl; S.box = [boxOf(p, 0), boxOf(p, 1)]; if (t < 1.5) { S.phase = 'start'; S.dayN = 0; } else if (t < 5.5) { S.phase = 'eggs'; S.dayN = 13 * (t - 1.5) / 4; } else if (t < 18.5) { S.phase = 'chicks'; S.dayN = 13 + 19.9 * (t - 5.5) / 13; } else if (t < 23) { S.phase = 'winter'; S.dayN = 33; } else { S.phase = 'spring'; S.dayN = 33; }
    S.snow = S.phase === 'winter' ? clamp(Math.min(t - 18.5, 23 - t) * .8, 0, 1) : 0;
  }
  function nestLine(S, held) {
    const [a, b] = S.box, P = S.phase, D = [a.day(S.dayN), b.day(S.dayN)]; if (held || P === 'start') return 'Two boxes on one oak: ' + a.eggs + ' eggs in A, ' + b.eggs + ' in B'; if (P === 'eggs') return 'The mothers keep the eggs warm for about two weeks';
    if (P === 'chicks') return D[0].n && D[1].n ? 'Each chick in A weighs ' + f1(D[0].mean) + ' g, in B ' + f1(D[1].mean) + ' g' : D[0].n + D[1].n === 0 ? 'No chicks are left in either box' : 'Only box ' + (D[0].n ? 'A' : 'B') + ' has living chicks';
    if (P === 'winter') return a.fledged + ' young birds left A and ' + b.fledged + ' left B. Now comes their first winter'; return a.spring === b.spring ? 'Next spring, from ten nests like each: ' + a.spring + ' birds alive in both' : 'Next spring, from ten nests like each: ' + a.spring + ' birds alive from A, ' + b.spring + ' from B';
  }

  /* ---------------- 3 · the lily ---------------- */
  const tubeP = p => ({ where: p.where, grains: Math.round(p.grains), pollen: p.pollen, tip: p.noTip, flower: 'lily' });
  function setFlower(S) { const T = S.tube = M.tube(tubeP(S.p)); S.hours = 0; S.landed = false; S.since = 0; S.brush = 0; S.bk = S.p.where; S.drag = false; S.opened = false; S.seeds = 0; S.goal = T.grains; const o = T.ovuleArrive.slice(0, 18).map((a, i) => [a === null || a === undefined ? 1e9 : a, i]).sort((a, b) => a[0] - b[0]); S.order = new Array(18); o.forEach((q, r) => { S.order[q[1]] = r; }); S.arr = o.map(q => q[0]); S.lenOf = i => { const q = T.grains[i]; if (!q || !q.sprouted) return 0; return clamp(T.length(S.hours, i) / Math.max(1, q.goal || 100), 0, 1); }; }
  function stepFlower(S, dt) { S.opened = true; if (!S.landed) { if (!mine(S) && !S.drag) S.brush = Math.min(1, S.brush + dt / 1.8); if (S.brush >= 1 && !S.drag) S.landed = true; } else { S.since += dt; if (S.since > .8) S.hours = Math.min(96, S.hours + dt * 5); } S.seeds = S.tube.nSprouted ? S.arr.filter(a => a <= S.hours).length : 0; }
  const partSay = w => ({ tip: 'the sticky tip', petal: 'a petal', stamen: 'a pollen maker', side: 'the side of the pillar' })[w];
  function flowerLine(S, held) { const p = S.p, T = S.tube; if (held) return 'A lily, not yet cut open. A brush of pollen waits on the left'; if (!S.landed) return 'The brush carries ' + f0(p.grains) + ' grains of pollen to ' + partSay(p.where); if (p.grains < 1) return 'No pollen on the brush, so nothing can begin'; if (!T.sticks) return 'The pollen does not hold on ' + partSay(p.where) + ': it falls off'; if (!T.nSprouted) return p.pollen === 'other' ? 'Pollen of another kind sticks, but does not grow' : 'The grains lie there and do not grow'; const L = Math.max(...T.grains.map((g, i) => T.length(S.hours, i))); return S.seeds > 0 ? 'Tubes have reached the ovules: ' + S.seeds + ' seeds have begun' : L < 1 ? 'The grains drink from the sticky tip and swell' : 'The longest tube has grown ' + f0(L) + ' mm down the pillar'; }

  /* ---------------- 4 · the bed ---------------- */
  const bedP = p => ({ net: p.net, bees: p.bees, constancy: p.loyal, plant: p.plant, wind: p.breeze, planting: p.planting, seed: 1 }), BU = .54;
  function setBed(S) { S.W = M.meadow(bedP(S.p)); S.W.plants.forEach(q => { q.kindName = q.kind === 2 ? 'grass' : 'bee'; }); S.night = 0; S.lampT = 0; S.autumn = 0; S.running = false; S.nv = 0; S.on = false; S.drag = false; S.specks = []; S.trayOpen = false; S.trayN = [0, 0]; S.clock = '9:00'; S.spT = 0; S.hist = [[0, 0, 0]]; S.bedK = [S.p.net, S.p.bees, S.p.loyal, S.p.breeze].join(); viewBees(S); }
  const headXY = q => [q.x * BU, q.y * BU + .35];
  const sd = v => v < 9.5 && Math.abs(v - Math.round(v)) > .04 ? f1(v) : f0(v);                     // one way to write a number of seeds, everywhere
  function viewBees(S) { S.W.bees.forEach(b => { const X = b.x * BU, Y = b.y * BU + .35, Z = .05 + b.z * .92; if (b.X != null) { const dx = X - b.X, dy = Y - b.Y; if (dx * dx + dy * dy > 1e-6) b.h = Math.atan2(dy, dx); } b.X = X; b.Y = Y; b.Z = Z; }); }
  function relight(S) { const L = M.lamp(S.W, 900), out = []; L.forEach((e, i) => { const q = S.W.plants[e.on], c = headXY(q), a = hash(i, 1, 9) * TAU, r = .075 * Math.sqrt(hash(i, 2, 9)), g = q.kind === 2; out.push({ x: c[0] + r * Math.cos(a) * (g ? .4 : 1), y: c[1] + r * Math.sin(a) * (g ? .4 : 1), z: (g ? .42 + .16 * hash(i, 3, 9) : .485 + .02 * hash(i, 3, 9)), c: (e.from * 5 + Math.floor(e.from / 12) * 3) % 8 }); }); S.specks = out; const B = M.seedsBy(S.W), mean = a => { const v = a.filter(x => x !== null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0; }; S.trayN = [S.W.seedsUnder == null ? mean(B.under) : S.W.seedsUnder, S.W.seedsOpen == null ? mean(B.open) : S.W.seedsOpen]; }
  function stepBed(S, dt) {
    const W = S.W, p = S.p; if (!S.on) { if (!mine(S) && !S.drag) { const d = p.net - S.nv; S.nv += Math.sign(d) * Math.min(Math.abs(d), dt * .7); } if (!S.drag && Math.abs(S.nv - p.net) < .004) { S.nv = p.net; S.on = true; } return; } S.running = !W.done; if (!W.done) { M.meadowStep(W, bedP(p), dt * 24); viewBees(S); S.spT += dt; if (S.spT > .5 || W.done) { S.spT = 0; relight(S); S.hist.push([W.t / 60, S.trayN[0], S.trayN[1]]); } } else if (S.night < 1) { const a = S.night; S.night = Math.min(1, S.night + dt / 3); if (a < .7 && S.night >= .7) relight(S); } else if ((S.lampT += dt) > 2.5) { S.autumn = Math.min(1, S.autumn + dt / 2); if (S.autumn > .6) S.trayOpen = true; }
    const m = 540 + W.t; S.clock = S.autumn > .5 ? 'autumn' : S.night > .05 ? '21:00' : Math.floor(m / 60) + ':' + String(Math.floor(m % 60)).padStart(2, '0');
  }
  /* no net and bees that mix two kinds of flower: then the question is what loyalty is worth */
  const loyalAsk = p => p.plant === 'bee' && p.net < .02 && p.loyal <= .5 && p.bees > 0, loyalMean = p => M.meadowMean(Object.assign(bedP(p), { constancy: .9 })).open, loyalKey = p => { const a = M.meadowMean(bedP(p)).open, b = loyalMean(p); return a < b * .93 ? 'fewer' : a > b * 1.07 ? 'more' : 'equal'; };
  function bedLine(S, held) { const p = S.p; if (held) return p.net < .02 ? 'A flower bed and a hive, and no net' : 'A flower bed, a net on rails, and a hive'; if (!S.trayOpen) return S.autumn > .05 ? 'The weeks go by. The flower heads turn brown' : S.night > .1 ? 'Dusk. Under the violet lamp every speck of pollen glows' : !S.on && p.net > .02 ? 'Morning. The net is still pushed back' : p.plant === 'grass' ? 'Grass has no nectar. Its pollen leaves with the wind' : p.bees < 1 ? 'A day without a single bee' : p.net < .02 ? 'No net today: bees can go everywhere' : p.net > .98 ? 'The whole bed is under the net: no bee gets in' : 'Bees work the open side. Under the net there are none'; const a = S.trayN[0], b = S.trayN[1]; if (p.net < .02) return loyalAsk(p) ? 'Bees that mix their flowers: ' + f0(b) + ' seeds in each flower head' : 'Autumn: ' + f0(b) + ' seeds in each flower head'; if (p.net > .98) return 'Autumn: ' + f0(a) + ' seeds in each flower head under the net'; return Math.abs(a - b) < .12 * Math.max(a, b, 8) ? 'Autumn: about ' + sd(Math.round((a + b) / 2)) + ' seeds a head, with the net or without' : 'Autumn: ' + sd(a) + ' seeds a head under the net, ' + sd(b) + ' in the open'; }

  /* ---------------- 5 · seeds ---------------- */
  const seedP = p => ({ seed: p.seedKind, wing: p.wing, wind: p.wind, tree: p.tree, shade: p.shade, n: 400, rng: 1 });
  /* the birds that are drawn: about twenty, one after another; of those leaving at the same time, the one that stays longest in the picture */
  const birdsOf = seeds => { const f = seeds.map((s, i) => i).filter(i => seeds[i].by === 'bird').sort((a, b) => seeds[a].wait - seeds[b].wait), n = Math.max(1, Math.ceil(f.length / 20)), o = []; for (let k = 0; k < f.length; k += n) o.push(f.slice(k, k + n).sort((a, b) => Math.abs(seeds[a].dist - 30) - Math.abs(seeds[b].dist - 30))[0]); return o; };
  const SP = [0, 0, 0, 0], PEGS = 36;                             // m: as far as the meadow is in the picture
  function setSeeds(S) {
    const p = S.p, q = seedP(p), D = M.drop(q), G = M.grow(D, p.shade, 5); S.shaken = false; S.pull = 0; S.drag = false; S.fallT = 0; S.years = 0; S.birds = []; S.Dname = { maple: 'a silver maple in May', acorn: 'an oak in October, and jays', cherry: 'a cherry tree in July, and thrushes' }[p.seedKind];
    S.D = { n: D.n, away: D.seeds.filter(s => s.dist > PEGS).length, speed: M.fallSpeed(p.wing, p.seedKind), mean: p.tree / M.fallTime(p.tree, M.fallSpeed(p.wing, p.seedKind)), landings: D.landings, longest: D.longest, median: D.median, seeds: D.seeds, flown: birdsOf(D.seeds), spin: i => D.seeds[i].turning ? 14 + 4 * hash(i, 1, 2) : 0, posAt: (i, t) => { const e = D.posAt(i, t, SP); return { x: e[0], y: e[1], z: e[2], down: t >= D.seeds[i].T }; }, lightAt: d => M.light(d, p.shade, p.seedKind) };
    S.grow = G; S.tall = i => D.seeds[i]; S.young = []; S.dur = Math.max(6, Math.min(14, D.longest * .45)); S.yd = G.young.map(i => D.seeds[i].dist).sort((a, b) => a - b); S.median = S.yd.length ? S.yd[S.yd.length >> 1] : 0; const m = G.young.map(i => D.seeds[i]).sort((a, b) => a.dist - b.dist)[S.yd.length >> 1]; S.far = m ? [m.x, m.y] : null; { const w = m || D.seeds.slice().sort((a, b) => b.dist - a.dist)[40]; S.hero = p.seedKind === 'maple' && w ? D.seeds.indexOf(w) : -1; }
  }
  function stepSeeds(S, dt) {
    const p = S.p, D = S.D; if (!S.shaken) { if (!mine(S) && !S.drag) S.pull = Math.min(1, S.pull + dt / 1.4); if (S.pull >= .9) S.shaken = true; return; } if (!S.drag) S.pull *= Math.exp(-dt * 4); const spd = Math.max(1, Math.min(D.longest, 60) / 11); if (S.fallT < D.longest) S.fallT = Math.min(D.longest, S.fallT + dt * spd); else S.years = Math.min(5, S.years + dt * .7);
    if (p.seedKind !== 'maple') { S.birds = []; for (const c of D.flown) { if (S.birds.length > 9) break; const s = D.seeds[c]; if (S.fallT >= s.T || S.fallT < s.wait || s.x * MU > 5.2) continue; const e = D.posAt(c, S.fallT); if (e.x * MU > 5) continue; S.birds.push([SX + e.x * MU, e.y * MU * .9, e.z * MU + .10, Math.atan2(s.y, s.x), c]); } }
    const Y = S.years, G = S.grow, o = []; if (Y > .02) for (let i = 0; i < G.lives.length; i++) { const L = G.lives[i], s = D.seeds[i]; let last = 0; while (last < 5 && L[last]) last++; if (!last) continue; const age = Math.min(Y, last), over = Y - last, dead = over > 0 ? clamp(1.6 - over * 1.1, 0, 1) : 1; if (dead <= 0) continue; o.push({ x: s.x, y: s.y, h: (.07 + .085 * age) * Math.min(1, Y * 3) * dead, w: clamp(over * 3, 0, 1) }); } S.young = o.sort((a, b) => b.h - a.h).slice(0, 160);          // w: withered
  }
  function seedLine(S, held) { const p = S.p, D = S.D; if (held || !S.shaken) return p.seedKind === 'maple' ? 'A tree full of seeds, and one giant seed under the scissors' : 'A tree full of ' + (p.seedKind === 'acorn' ? 'acorns' : 'cherries'); if (S.fallT < D.longest && S.years < .01) return p.seedKind === 'maple' ? (D.spin(0) || D.spin(1) || D.spin(2) ? 'They spin, so they fall only ' + f1(D.mean) + ' m each second' : 'Too little wing to spin: they drop at ' + f1(D.mean) + ' m a second') : (p.seedKind === 'acorn' ? 'Acorns drop below the tree. Jays carry others off to hide them' : 'Cherries drop below the tree. Birds swallow others and fly on'); const n = S.grow.count[Math.min(5, Math.ceil(S.years))]; return S.years < 5 ? 'Year ' + Math.max(1, Math.ceil(S.years)) + ': in the deep shade the seedlings die' : S.yd.length ? S.yd.length + ' of 400 seeds became young trees. Half of these stand more than ' + f0(S.median) + ' m out' : 'After five years not one of 400 seeds has become a tree'; void n; }

  const onPointer = () => {};
  /* a ring moves its thing also while the lab is paused */
  /* a rod, a tile or a net is the student's only once the guess is made: until then the gold rings and their words stay away */
  const askHeld = S => !!A3() && A3().held(S), ring = (g, S, ...a) => { if (!askHeld(S)) window.GL3.handle(g, S, ...a); }, tags = (g, S, list, ...a) => window.GL3.labels(g, S, askHeld(S) ? list.filter(q => !q || q.colour !== '#FFE2A0') : list, ...a);
  function onDrag(S, e) { if (askHeld(S)) return; drag(S, e); const R = window.__R; if (R && R.S === S && !R.playing) for (let i = 0; i < (S.drag ? 1 : 12); i++) step(S, .04); }
  function drag(S, e) {
    const p = S.p, A = A3(), al = (a, b, x, y) => A.along(S, e, a, b, x, y);
    S.drag = e.phase !== 'end' && e.phase !== 'cancel';
    if (e.id === 'tail' && S.alive[1]) { const t = al([TIPX(10), 0, .9], [TIPX(100), 0, .9], 10, 100), r = Math.round(t / 5) * 5; if (S.on) { if (r !== p.tail) { p.tail = r; setTail(S); S.fit = r; S.drag = e.phase !== 'end'; } } else { S.fit = t; if (!S.drag) { if (!asking1(S) && Math.abs(t - p.tail) > 6 && Math.abs(t - 50) > 6) { p.tail = r; setTail(S); S.fit = r; } else { S.fit = Math.abs(t - p.tail) <= 6 ? p.tail : 50; if (S.fit === 50 && Math.abs(t - 50) > 6) S.miss = 5; } } } }
    if (e.id === 'days') { S.own = true; p.when = Math.round(al([-DAYL / 2, DAYY, DAYZ + .04], [DAYL / 2, DAYY, DAYZ + .04], 0, SPR) * 20) / 20; }
    if (e.id === 'eggsA' || e.id === 'eggsB') { const b = e.id === 'eggsB' ? 1 : 0, n = Math.round(al([BX[b] + HOLE(0) + .031, -.34, BZ - .20], [BX[b] + HOLE(14) + .031, -.34, BZ - .20], 1, 15)); if (n !== p[b ? 'eB' : 'eA']) { p[b ? 'eB' : 'eA'] = n; S.box = [boxOf(p, 0), boxOf(p, 1)]; } }
    if (e.id === 'brush' && !S.landed) { const G = window.GL3; let bk = S.bk, bd = 1e9, bu = 0; Object.keys(TOUCH).forEach(k => { const A0 = [-1.45 + .05, -.55, .72], B0 = [TOUCH[k][0] + .05, TOUCH[k][1] - .10, TOUCH[k][2] + .62], u = al(A0, B0, 0, 1), q = G.at(S, brushAt(k, u)), d = Math.hypot(q.x - e.x, q.y - e.y) + (k === S.bk ? 0 : 6); if (d < bd) { bd = d; bk = k; bu = u; } }); S.bk = bk; S.brush = bu; if (!S.drag) { if (bu > .8) { const w = bk; if (w !== p.where) { p.where = w; setFlower(S); } S.bk = w; S.brush = 1; } else S.brush = Math.min(S.brush, .8); } }
    if (e.id === 'net') { const v = Math.round(al([NETX(0), .35 - .86, .78], [NETX(1), .35 - .86, .78], 0, 1) * 12) / 12; if (S.on) { if (v !== p.net) { p.net = v; setBed(S); S.nv = v; S.drag = e.phase !== 'end'; } } else { S.nv = v; if (!S.drag && !asking1(S) && Math.abs(v - p.net) > .09 && v > .04) { p.net = v; setBed(S); S.nv = v; } else if (!S.drag) { S.nv = Math.abs(v - p.net) <= .09 || p.net < .04 ? p.net : 0; if (!S.nv && v > .09) S.miss = 5; } } }
    if (e.id === 'wing') { const v = Math.round(al([WX(0), -1.15, WZ], [WX(1), -1.15, WZ], 0, 1) * 20) / 20; if (v !== p.wing) { p.wing = v; setSeeds(S); } }
    if (e.id === 'rope') { S.pull = al([RPX, RPY, RPZ], [RPX, RPY, RPZ - .34], 0, 1); }
  }
  /* ============================================================
     THE STAGES
     ============================================================ */
  function drawStage(S, g) { noteHands(S); ({ courtship: drawTail, care: drawNest, flower: drawFlower, pollinate: drawMeadow, seeds: drawSeeds })[S.p.setup](S, g); }
  const UP = [Math.PI / 2, 0, 0], WHITE = '#F4F7FB', GOOD = '#7CF0B0';
  function tailLine(S, held) { const p = S.p; if (held) return 'Three males, three patches of grass, eight females'; if (!S.on) return p.tail === 50 ? 'His own tail, 50 cm long' : 'His own tail is 50 cm long. ' + (p.tail > 50 ? 'Pull it out to ' : 'Cut it back to ') + f0(p.tail) + ' cm'; if (S.day < 2) return (p.tail === 50 ? 'He keeps his own tail' : (p.tail > 50 ? 'Feathers glued on' : 'Feathers cut off') + ': ' + f0(p.tail) + ' cm') + '. The season begins'; if (!S.alive[1]) return 'The kite caught your male. ' + S.nests[1] + (S.nests[1] === 1 ? ' nest was' : ' nests were') + ' already in his patch'; return S.day < 44.9 ? (S.nests[1] || 'No') + (S.nests[1] === 1 || !S.nests[1] ? ' female has' : ' females have') + ' chosen your male so far' : 'End of the season: ' + S.nests[1] + (S.nests[1] === 1 ? ' nest' : ' nests') + ' in your male’s patch, ' + S.nests[0] + ' and ' + S.nests[2] + ' in his neighbours’'; }

  /* ---------------- 1 · a tail in the grass ----------------
     Your male hovers in front, drawn large; two neighbours hold their patches on either side. */
  const BS = .34, CM = BS / 15, XT = .15;                         // the bird's body is 15 cm of the drawing; the tail starts at XT
  const TIPX = t => XT - BS * .40 - t * CM * .985, PATCH = [[1.35, 2.2], [-.9, 1.1], [3.25, 3.0]], ROWZ = [-.13, .13], ROWX = i => -1.42 + i * .058;
  function drawTail(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, held = A.held(S), R = S.R;
    const sc = G.scene(S, 'tail' + p.grass, K => {
      const T = K.T, gh = .10 + p.grass * .55; K.sky({ elevation: 16, azimuth: 238, clouds: .30, haze: .9, r: 60 }); const hf = (u, v) => { const x = (u - .5) * 40, y = v * 32 - 9; return -.35 + .16 * A.fbm(x * .3 + 9, y * .3 + 9, 3, 4) + (y > 12 ? .05 * (y - 12) * A.fbm(x * .12 + 40, y * .1, 3, 2) : 0); }, zf = (x, y) => hf(x / 40 + .5, (y + 9) / 32);
      K.terrain(40, 32, 120, 98, hf, (u, v) => { const n = A.fbm(u * 60, v * 40, 3, 5); return A.css(A.mix(A.mix([196, 158, 84], [168, 132, 66], n), [176, 180, 170], A.sm(.62, 1, v))); }, { at: [0, 7, 0], cast: false });
      const ng = 2600, gr = A.plants(K, 'tuft', ng, { cast: false }); for (let i = 0; i < ng; i++) { const f = Math.pow(A.hash(i, 2, 3), 1.7), y = -.9 + f * 14, x = (A.hash(i, 1, 3) - .5) * (5 + y * 2.0), s = gh * (.7 + .6 * A.hash(i, 3, 3)); gr.put(i, x, y, zf(x, y) - .02, Math.max(.03, s * (y < 0 ? .55 : 1)), .7); gr.tint(i, A.css(A.mix([232, 190, 104], [178, 142, 70], A.hash(i, 4, 3)))); } gr.done();
      /* an acacia far off, and a dead tree the kite watches from */
      const ac = A.tree(K, { at: [-6.5, 11, -.2], h: 2.6, seed: 8, leaves: 1400, colour: ['#7C8A44', '#8E9A50', '#6A7A3C'] }); ac.scale.set(1.5, 1.5, .8); const dead = K.group({ at: [3.4, 5.4, -.2] }); [[[0, 0, 0], [.05, 0, .8], [-.05, 0, 1.6], [.1, 0, 2.3]], [[.0, 0, 1.2], [.4, .1, 1.7], [.55, .1, 2.1]], [[-.02, 0, 1.5], [-.4, 0, 1.9], [-.7, .05, 2.0]]].forEach((q, i) => K.tube(q, i ? .035 : .06, 'wood', { in: dead, m: { color: '#A39A8C' } }));
      const male = A.bird(K, { kind: 'male', s: BS }), nb = [0, 1].map(i => A.bird(K, { kind: 'male', s: .20 })), fem = Array.from({ length: 8 }, () => A.bird(K, { kind: 'female', s: .17 })), kite = [0, 1, 2].map(() => A.bird(K, { kind: 'kite', s: .34 }));
      /* a tape measure under the tail, from its root */
      const tape = K.group({ at: [XT - BS * .40, -.06, .52] }), ts = K.screen(100 * CM + .10, .085, { in: tape, at: [-(100 * CM) / 2, 0, 0], rot: UP, px: 2600, lit: false }); K.box([100 * CM + .12, .012, .095], 'brass', { in: tape, at: [-(100 * CM) / 2, .008, 0], bevel: .003 }); ts.paint('t', (x, W, H) => { x.fillStyle = '#F6EFD8'; x.fillRect(0, 0, W, H); x.fillStyle = '#26303C'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * .55 + 'px ' + A.SANS; const L = 100 * CM + .10; for (let c = 0; c <= 100; c += 5) { const X = W * (1 - (.05 + c * CM) / L); x.fillRect(X - 1.5, 0, 3, H * (c % 10 ? .16 : .26)); if (c % 20 === 0 && c) x.fillText(c + (c === 100 ? '' : ''), clamp(X, H * .8, W - H * .5), H * .62); } });
      const nests = [0, 1, 2].map(k => { const sw = K.swarm(10, A.nestGeo(T), 'matt', { m: Object.assign({}, A.VC, { side: T.DoubleSide }) }); return sw; }); /* two planks in front: every nest of ten seasons gets its place on one of them, with his own tail and with the new one */
      const pk = [0, 1].map(i => { K.box([3.62, .10, .022], 'wood', { at: [.30, -1.25, ROWZ[i] - .012], bevel: .004, m: { color: i ? '#8E6E48' : '#A98A62' } }); const pl = A.plate(K, .46, .125, [['', .9, '#26303C']], { at: [-1.74, -1.305, ROWZ[i] + .055], rot: UP, bg: i ? '#FFE9B8' : '#F6F0E0' }), sw = K.swarm(64, A.nestGeo(T), 'matt', { m: Object.assign({}, A.VC, { side: T.DoubleSide }) }); return { pl, sw }; }); [-1.46, 2.06].forEach(x => K.box([.03, .06, .52], 'wood', { at: [x, -1.23, -.18], bevel: .004, m: { color: '#6E5638' } }));
      const aim = K.mesh(new T.ConeGeometry(.045, .11, 4).rotateX(-PI / 2), 'glow', { m: { color: '#FFE27A' }, cast: false });          // where to stop: a pointer on the tape
      const cut = K.swarm(24, new T.PlaneGeometry(.30, .012), 'matt', { m: { color: '#16130F', side: T.DoubleSide }, cast: false });
      return s => {
        const q = s.p, t = s.ta, fl = Math.sin(t * 9), hov = .03 * Math.sin(t * 2.1), al = s.alive; male.visible = al[1]; male.position.set(XT, 0, .98 + hov); male.fly(.30 + .55 * fl); male.tail(s.fit * CM / BS); male.rotation.y = -.10; male.sway(t);
        [q.nb1, q.nb2].forEach((L, i) => { const b = nb[i], a = nbAt(i, t); b.visible = al[i ? 2 : 0]; b.position.set(a[0], a[1], a[2]); b.fly(.3 + .55 * Math.sin(t * 9.6 + i)); b.tail(L * CM / BS * (BS / .20) * .62); b.rotation.set(0, -.12, i ? PI : 0); });
        aim.visible = !A.held(s) && !s.on && q.tail !== 50; aim.position.set(TIPX(q.tail), -.10, .645);
        fem.forEach((b, i) => { const F = s.fem[i]; b.visible = !F.nest; if (F.nest) return; b.position.set(F.x, F.y, F.z); b.rotation.set(0, 0, F.h); b.fly(.25 + .6 * Math.sin(t * 14 + i * 1.7)); }); kite.forEach((b, i) => { b.visible = i < q.kites; const K2 = s.kites[i]; if (!K2) return; b.position.set(K2.x, K2.y, K2.z); b.rotation.set(K2.bank, K2.pitch || 0, K2.h); b.fly(.12 + .10 * Math.sin(t * 2 + i)); });
        nests.forEach((sw, k) => { const n = A.held(s) ? 0 : Math.min(10, s.nests[k]); for (let i = 0; i < n; i++) { const a = i * 2.4, r = .28 + .10 * i, x = PATCH[k][0] + r * Math.cos(a) * 1.2, y = PATCH[k][1] - .45 + r * Math.sin(a) * .5; sw.at(i, x, y, zf(x, y) + .10 + gh * .75, .25); } sw.done(n); });
        pk.forEach((q3, i) => { const hd = A.held(s), n = hd || s.day < 44.9 ? 0 : Math.round(Math.min(64, s.rows[i]) * s.more); for (let j = 0; j < n; j++) q3.sw.at(j, ROWX(j), -1.265, ROWZ[i] + .036, .10); q3.sw.done(n); q3.pl.write([[i ? f0(q.tail) + ' cm' : 'own 50 cm', .92, '#26303C']]); }); const nc = s.snip > 0 && s.snip < 1 ? 14 : 0; for (let i = 0; i < nc; i++) { const u = s.snip; cut.at(i, TIPX(s.fit) - .1 - .5 * A.hash(i, 1, 4), -.05 - .2 * A.hash(i, 2, 4), .95 - u * (1.1 + .4 * A.hash(i, 3, 4)), 1); } cut.done(nc);
      };
    }, { id: 'tail', focus: [0, 1, .4], radius: 4.2, light: [-.85, -.55, .45], env: .75, key: 2.7, keyColour: '#FFE2B4', frame: [[-2.25, -1.25, -.34], [2.2, .6, 1.50]], frameN: [[-1.98, -1.25, -.36], [2.42, .4, 1.55]], view: { theta: -PI / 2 + .02, phi: .05 } });
    G.draw(g, S, sc, {}); if (S.alive[1]) ring(g, S, [TIPX(S.fit), 0, .98 - .04 * S.fit * CM], 'tail'); const N = S.nests, vis = !held;
    tags(g, S, [S.miss > 0 && !S.on && !held ? { at: [TIPX(p.tail), -.10, .60], text: 'you guessed about ' + f0(p.tail) + ' cm', sub: 'pull again, and stop at the pointer', side: 'b', colour: '#FFB0A8' } : null, !S.alive[1] ? (vis ? { at: [XT, 0, .98], text: nar ? 'caught' : 'your male was here', sub: nar ? null : 'a kite caught him', side: 't', colour: '#FFB0A8' } : null) : { at: [TIPX(S.fit), 0, .98 - .04 * S.fit * CM], r: 12, text: f0(S.fit) + ' cm', sub: nar ? null : !S.on && !held && p.tail !== 50 ? 'pull to ' + f0(p.tail) + ' cm' : Math.abs(S.fit - 50) < 1 ? 'as nature made it' : S.fit > 50 ? 'feathers glued on' : 'feathers cut off', side: 'l', colour: '#FFE2A0' }, vis ? { at: [PATCH[1][0] + .3, PATCH[1][1] - .5, .02], text: N[1] + (N[1] === 1 ? ' nest' : ' nests') + ' in his patch', side: S.more > 0 ? 't' : 'r', colour: GOOD } : null, vis && S.more >= 1 ? { at: [ROWX(Math.min(64, S.rows[0])), -1.26, ROWZ[0] + .03], text: S.rows[0] + ' nests' + (nar ? '' : ' in ten seasons'), side: 'r' } : null, vis && S.more >= 1 ? { at: [ROWX(Math.min(64, S.rows[1])), -1.26, ROWZ[1] + .03], text: S.rows[1] + ' nests' + (nar ? '' : ' in ten seasons'), side: 'r', colour: '#FFE2A0' } : null, vis && S.alive[0] ? { at: nbAt(0, S.ta).map((v, i) => i === 2 ? v + .08 : v), text: nar ? p.nb1 + ' cm' : p.nb1 + ' cm tail', sub: nar ? null : N[0] + (N[0] === 1 ? ' nest' : ' nests'), side: 't' } : null, vis && S.alive[2] ? { at: nbAt(1, S.ta).map((v, i) => i === 2 ? v + .08 : v), text: nar ? p.nb2 + ' cm' : p.nb2 + ' cm tail', sub: nar ? null : N[2] + (N[2] === 1 ? ' nest' : ' nests'), side: 't' } : null, p.kites > 0 && S.kites[0] ? { at: [S.kites[0].x, S.kites[0].y, S.kites[0].z], text: 'a kite, hunting', side: 't', colour: '#FFB0A8' } : null]);
    K0.header(g, S.more > 0 && !held ? (S.more < 1 ? 'And nine seasons more. Every nest gets its place on a plank' : 'Ten seasons: ' + S.rows[1] + ' nests with ' + f0(p.tail) + ' cm, ' + S.rows[0] + ' with his own 50 cm') : tailLine(S, held), (S.more > 0 ? 'ten seasons' : 'day ' + f0(S.day) + ' of 45')+ ' · your bird is drawn larger than the others · after a real test in Kenya, 1982, with 36 males: feathers, not skin');
  }

  /* ---------------- 2 · two nest boxes, cut open ---------------- */
  const BX = [-.95, .95], BZ = 1.02, BW = .98, BH = 1.0, BD2 = .62, HOLE = i => (i - 7) * .062;
  const seatOf = (i, n) => { const row = Math.max(3, Math.ceil(n / 2.4)), r = Math.floor(i / row), c = i % row, m = Math.min(row, n - r * row); return [(c - (m - 1) / 2) * Math.min(.17, .74 / row) + (r % 2 ? .03 : 0), -.10 + r * .13, .20 + r * .085]; };
  const DAYL = 2.7, DAYY = -.98, DAYZ = .47;                                // the rail of days in front of the boxes
  function drawNest(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, held = A.held(S), B = S.box, ph = S.phase, day = S.dayN;
    const sc = G.scene(S, 'nest', K => {
      const T = K.T, sky = K.sky({ elevation: 38, azimuth: 225, clouds: .3, haze: .8, r: 40 }); K.terrain(30, 20, 70, 58, (u, v0) => { const v = Math.max(0, (v0 * 20 - 6) / 14); return .5 * A.fbm(u * 8, v * 4, 3, 2) * v - .15; }, (u, v0) => { const v = (v0 * 20 - 6) / 14; const n = A.fbm(u * 40, v * 24, 3, 5); return A.css(A.mix([96 + 34 * n, 126 + 34 * n, 62 + 20 * n], [156, 180, 170], A.sm(.4, 1, v))); }, { at: [0, 3, 0], cast: false }); const wd = []; for (let i = 0; i < 46; i++) wd.push([(A.hash(i, 1, 2) - .5) * 22, 8 + 7 * A.hash(i, 2, 2), .1, 3.4 + 2.2 * A.hash(i, 3, 2), 1]); const wood = A.grove(K, wd); /* the same wood without its leaves, for the winter */ const bt = A.tree(K, { h: 1, seed: 4, leaves: 1, depth: 3 }), bare = K.swarm(wd.length, bt.children[0].geometry.clone(), 'matt', { m: { color: '#6A5B4C', roughness: 1 } }), bq = new T.Quaternion(), bz = new T.Vector3(0, 0, 1); bt.visible = false; wd.forEach((e, i) => bare.at(i, e[0], e[1], e[2] - .05, e[3] * .95, bq.setFromAxisAngle(bz, i * 2.4))); bare.done(); bare.visible = false;
      /* the oak they hang on */
      const bark = A.sheet(T, 70, 44, (u, v) => { const a = u * TAU, z = v * 2.7 - .1, r = .34 + .03 * Math.sin(a * 3) + .05 * Math.pow(1 - v, 6) * (1 + Math.sin(a * 5)) + .030 * Math.abs(A.noise(a * 9, z * 2.2, 3) - .5) * 2; return [r * Math.cos(a), r * Math.sin(a), z]; }, (u, v) => { const k = Math.abs(A.noise(u * TAU * 9, (v * 2.7 - .1) * 2.2, 3) - .5) * 2, l = A.noise(u * 20, v * 9, 8) > .66 ? 1 : 0; return A.mix(A.mix([62, 50, 40], [138, 118, 96], k), [130, 142, 96], l * .5); }); K.mesh(bark, 'matt', { at: [0, .42, 0], m: Object.assign({}, A.VC, { side: T.DoubleSide }) }); [[-1, 2.0], [1, 2.15]].forEach(([s, z]) => K.tube([[s * .2, .42, z - .25], [s * .7, .40, z + .02], [s * 1.7, .30, z + .06]], .055, 'wood', { m: { color: '#7A6854' } }));
      const boxes = [0, 1].map(b => { const o = K.group({ at: [BX[b], .10, BZ] }), wc = { m: { color: '#C9A678' }, in: o }; K.box([BW, .04, BH], 'wood', Object.assign({ at: [0, BD2 / 2, BH / 2] }, wc)); [-1, 1].forEach(s => K.box([.04, BD2, BH], 'wood', Object.assign({ at: [s * BW / 2, 0, BH / 2] }, wc))); K.box([BW + .04, BD2, .04], 'wood', Object.assign({ at: [0, 0, .0] }, wc)); K.box([BW + .22, BD2 + .22, .05], 'wood', { in: o, at: [0, -.03, BH + .05], rot: [.12, 0, 0], m: { color: '#8E6E4A' } }); K.box([BW, .035, .10], 'wood', Object.assign({ at: [0, -BD2 / 2, .05] }, wc)); const hole = K.cyl(.12, .06, 'matt', { in: o, at: [b ? .5 : -.5 - .03, -.02, .72], rot: [0, PI / 2, 0], m: { color: '#1C140C' } }); void hole;
        const nt = K.group({ in: o, at: [0, .02, .09], rot: [.42, 0, 0] }), cup = A.cup(K, .40, .20, { in: nt }), fluff = K.group({ in: nt }), eg = K.swarm(15, new T.SphereGeometry(.044, 18, 14).scale(1.28, 1, 1), 'ceramic', { in: nt, m: { color: '#F7EEE4', roughness: .45 } }), ch = Array.from({ length: 15 }, () => A.chick(K, { in: o })); const ad = [0, 1].map(() => A.bird(K, { kind: 'tit', s: .24 })), wm = [0, 1].map(() => K.mesh(A.grubGeo(T), 'matt', { m: A.VC })); wm.forEach(w => w.scale.setScalar(.10));
        /* the lining: white hair and moss under the eggs, as thick as it is set */
        { const n = 260, sw = K.swarm(n, new T.TorusGeometry(.05, .0032, 5, 12, PI * 1.1), 'matt', { in: fluff, m: { color: '#FFFFFF' }, cast: false }), q = new T.Quaternion(), e = new T.Euler(); K.sphere(.25, 'matt', { in: fluff, m: { color: '#7A6248' } }).scale.set(1, 1, .16); for (let i = 0; i < n; i++) { const a = A.hash(i, 1, 21) * TAU, r = .25 * Math.sqrt(A.hash(i, 2, 21)); e.set((A.hash(i, 3, 21) - .5) * 1.1, (A.hash(i, 4, 21) - .5) * 1.1, A.hash(i, 5, 21) * 6); q.setFromEuler(e); sw.at(i, r * Math.cos(a), r * Math.sin(a), .04 * Math.sqrt(Math.max(0, 1 - r * r / .0625)), 1, q); sw.tint(i, ['#8A6F52', '#A98B64', '#7C8A46', '#6B5640'][i % 4]); } sw.done(); }
        /* the tray of eggs under the box, fifteen hollows in a row */
        const tr = K.group({ at: [BX[b], -.34, BZ - .24] }); K.box([1.02, .13, .035], 'wood', { in: tr, m: { color: b ? '#3F6FA8' : '#B9652E' }, bevel: .01 }); const hl = K.swarm(15, new T.SphereGeometry(.026, 14, 8).scale(1.2, 1, .25), 'matt', { in: tr, m: { color: '#2A1C10' } }); for (let i = 0; i < 15; i++) hl.at(i, HOLE(i), 0, .018); hl.done(); const te = K.swarm(15, new T.SphereGeometry(.025, 14, 10).scale(1.28, 1, 1), 'ceramic', { in: tr, m: { color: '#F7EEE4', roughness: .45 } });
        const hp = K.swarm(120, A.grubGeo(T), 'matt', { m: A.VC }), bal = K.meter('ONE CHICK', { at: [BX[b] + (b ? .28 : -.28), -.62, .44], rot: [0, 0, b ? -.12 : .12], w: .42, h: .25, tilt: .5 }), plate = K.cyl(.20, .02, 'ceramic', { at: [BX[b] - (b ? .30 : -.30), -.58, .44], m: { color: '#E9E6DC' } }); void plate; /* next spring: every bird that lives, out of ten nests like this one, sits on a twig in front of the box */
        const tw = K.group({ at: [BX[b], -.36, BZ] }); [.10, .30, .50, .70, .90].forEach(z => K.tube([[-.56, .01, z - .01], [-.2, 0, z + .012], [.2, 0, z - .006], [.56, .01, z + .012]], .010, 'wood', { in: tw, m: { color: '#6E5638' } })); const sp = K.swarm(48, A.titGeo(T), 'matt', { in: tw, m: Object.assign({}, A.VC, { roughness: .7 }) }), qt = new T.Quaternion(), zz = new T.Vector3(0, 0, 1); return { o, cup, fluff, eg, ch, ad, wm, te, hp, bal, sp, tw, qt, zz, hk: '' }; });
      const snow = D3().rain(K, 900, { at: [0, .6], w: 6, d: 4, z0: 0, z1: 3.2, snow: true, r: .011 }), wh = K.plane(34, 20, 'matt', { at: [0, 6.5, .012], m: { color: '#F4F8FC', transparent: true, opacity: 0 }, cast: false }); const cloth = [0, 1].map(b => K.box([BW + .02, .015, BH - .06], 'matt', { at: [BX[b], -.24, BZ + BH / 2 - .02], m: { color: '#6E7F96' } })); cloth.forEach(c => { c.visible = false; }); K.box([3.2, .66, .045], 'wood', { at: [0, -.76, .415], bevel: .01, m: { color: '#A98A62' } }); [[-1.5, -.5], [1.5, -.5], [-1.5, -1.0], [1.5, -1.0]].forEach(q => K.box([.07, .07, .42], 'wood', { at: [q[0], q[1], .19], bevel: .005, m: { color: '#8E7048' } }));
      const nightM = K.meter('COLDEST NIGHT', { at: [0, .02, 1.46], w: .40, h: .23, tilt: .12 });
      const rail = A.rail(K, { len: DAYL, w: .15, at: [0, DAYY, DAYZ], rot: [.85, 0, 0], ticks: [[0, 'eggs laid'], [5.5 / SPR, 'they hatch'], [12 / SPR, '10 days old'], [18.5 / SPR, 'they fly'], [1, 'spring']] });
      return s => {
        rail.mark(s.tl / SPR); const q = s.p, d = s.dayN, P = s.phase, t = s.ta; sky.sun(P === 'winter' ? 14 : 38, 225); sky.clouds(P === 'winter' ? .9 : .3, t * .01); snow.step(t, s.snow, .5, .1); wh.material.opacity = s.snow * .85; wh.visible = s.snow > .02;
        wood[0].visible = P !== 'winter'; bare.visible = P === 'winter'; nightM.show(neg(f0(q.night)), '°C', q.night < 3 ? '#A9D6FF' : '#FFE2B0'); boxes.forEach((X, b) => { const lin = b ? q.linB : q.linA; X.fluff.visible = lin > 0; X.fluff.position.z = .072 + .004 * lin; X.fluff.scale.set(.8 + .05 * lin, .8 + .05 * lin, .35 + .28 * lin); const R = s.box[b], n = R.eggs, D = R.day(d), eggs = P === 'eggs' || P === 'start'; const lift = P === 'start' ? 0 : 1; let k = 0; for (let i = 0; i < n; i++) { const a = i * 2.4, r = .10 * Math.sqrt(i / 2.2) * .62; if (eggs || !R.hatched[i]) X.eg.at(k++, r * Math.cos(a) * 1.25, r * Math.sin(a) - .02, .112 + .010 * (i % 2) + .0085 * lin); } void lift; X.eg.done(P === 'winter' || P === 'spring' ? 0 : k); for (let i = 0; i < 15; i++) X.te.at(i, HOLE(i), 0, i < n ? .024 : -9); X.te.done();
          let ci = 0; X.ch.forEach((c, i) => { const on = P === 'chicks' && i < D.n; c.visible = on; if (!on) return; const e = seatOf(i, D.n), m = D.mass[i], f = Math.cbrt(clamp(m, 1, 21) / 18), beg = .55 + .45 * Math.sin(t * 5 + i * 1.7) * .6; c.position.set(e[0], e[1] + .06, e[2] - .06 + .015 * Math.sin(t * 6 + i)); c.rotation.set(0, 0, -PI / 2 + (hash(i, 1, 4) - .5) * .9); c.scale.setScalar(.30 * f); c.set({ fat: clamp((m / Math.max(3, D.need) - .55) * 2.2, 0, 1.1), gape: clamp(beg, .15, 1), feathers: clamp((d - 13 - 5) / 9, 0, 1) }); ci++; }); void ci;
          X.ad.forEach((a, i) => { const on = i < R.parents && ((P === 'chicks' && D.n > 0) || eggs); a.visible = on; X.wm[i].visible = false; if (!on) return; const sd = b ? 1 : -1; a.scale.setScalar(.24); if (eggs) { if (i) { a.position.set(BX[b] + sd * .30, .28, 2.34); a.rotation.set(0, 0, sd > 0 ? PI : 0); a.perch(); } else { a.scale.setScalar(.44); a.position.set(BX[b] - .02, .02, BZ + .355); a.rotation.set(0, 0, b ? PI - .25 : .25); a.perch(); a.visible = P !== 'start'; } return; } const T2 = 2.6, u = ((t / T2 + i * .5) % 1), away = [BX[b] + sd * 1.25, -.35, 2.15], at = [BX[b] + sd * .30, -.12, BZ + .62]; let f = u < .42 ? u / .42 : u < .62 ? 1 : 1 - (u - .62) / .38; f = f * f * (3 - 2 * f); const inn = u < .52, x = lerp(away[0], at[0], f), y = lerp(away[1], at[1], f), z = lerp(away[2], at[2], f) + .12 * Math.sin(PI * f); a.position.set(x, y, z); a.rotation.set(0, inn ? .25 : -.25, (inn ? (sd > 0 ? PI : 0) : (sd > 0 ? 0 : PI)) + .2); a.fly(.35 + .6 * Math.sin(t * 22 + i)); if (inn) { X.wm[i].visible = true; X.wm[i].position.set(x - sd * .165, y - .04, z + .045); X.wm[i].rotation.set(0, 0, PI / 2); } });
          const hk = P === 'chicks' ? Math.round(D.per) : 0; if (X.hk !== hk) { X.hk = hk; for (let i = 0; i < Math.min(120, hk); i++) { const a = i * 2.4, r = .020 * Math.sqrt(i) * .9, l = Math.floor(i / 34); X.hp.at(i, BX[b] - (b ? .30 : -.30) + r * Math.cos(a) * (1 - l * .2), -.58 + r * Math.sin(a) * (1 - l * .2), .475 + l * .024, .075); } X.hp.done(Math.min(120, hk)); }
          const hd = A.held(s), show = P === 'chicks' || P === 'winter' || P === 'spring'; X.bal.show(hd || !show ? '—' : (P === 'chicks' ? D.n : R.fledged) ? f1(P === 'chicks' ? D.mean : R.fledgeMass) : '—', 'g', b ? '#A9D6FF' : '#FFC79A'); { const N = P === 'spring' ? Math.min(35, R.spring) : 0; X.tw.visible = P === 'spring'; for (let i = 0; i < N; i++) { const r = Math.floor(i / 7), c = i % 7; X.sp.at(i, -.45 + c * .150 + (r % 2 ? .02 : -.02), -.02, .10 + .20 * r + .072 + .006 * Math.max(0, Math.sin(t * 5 + i * 2.1)), .19, X.qt.setFromAxisAngle(X.zz, -PI / 2 + .9 * Math.sin(i * 2.7 + Math.floor(t * .6 + i * .37))).clone()); } X.sp.done(N); } });
      };
    }, { id: 'nest', focus: [0, 0, 1.1], radius: 2.4, light: [-.45, -.95, .85], env: .8, frame: [[-1.55, -1.0, .30], [1.55, .4, 2.36]], view: { theta: -PI / 2 + .02, phi: .13 } });
    G.draw(g, S, sc, {}); ring(g, S, [(S.tl / SPR - .5) * DAYL, DAYY - .02, DAYZ + .04], 'days', { r: 13 }); if (ph === 'start' && !asking1(S)) [0, 1].forEach(b => ring(g, S, [BX[b] + HOLE(B[b].eggs - 1) + .031, -.34, BZ - .20], b ? 'eggsB' : 'eggsA'));
    const sum = b => { const R = B[b], D = R.day(day); return ph === 'start' ? R.eggs + (R.eggs === 1 ? ' egg' : ' eggs') : ph === 'eggs' ? R.eggs + ' eggs, kept warm' : ph === 'chicks' ? D.n + (D.n === 1 ? ' chick' : ' chicks') : ph === 'winter' ? R.fledged + ' flew out' : R.spring + (nar ? ' alive of 10 nests' : ' alive, from ten nests'); };
    tags(g, S, [0, 1].map(b => ({ at: [BX[b] + (b ? .40 : -.40), -.1, BZ + BH + .10], text: 'box ' + 'AB'[b] + ': ' + sum(b), sub: ph === 'chicks' && !nar && B[b].day(day).n ? f0(B[b].day(day).per) + ' caterpillars each, every day' : null, side: 't', colour: b ? '#A9D6FF' : '#FFC79A' })).concat(ph === 'start' ? [asking1(S) ? null : { at: [BX[0] + HOLE(B[0].eggs - 1) + .031, -.34, BZ - .20], r: 12, text: 'eggs in the nest', side: 'b', colour: '#FFE2A0' }, held ? null : { at: [(S.tl / SPR - .5) * DAYL, DAYY - .02, DAYZ + .04], r: 13, text: 'pull the days along', side: 'b', colour: '#FFE2A0' }] : ph === 'chicks' && !nar && (B[0].day(day).n || B[1].day(day).n) ? [{ at: [BX[B[0].day(day).n ? 0 : 1] + (B[0].day(day).n ? .30 : -.30), -.6, .50], text: 'one chick’s food for a day', side: 't' }] : []));
    K0.header(g, nestLine(S, held), 'great tits · ' + (ph === 'winter' ? 'their first winter' : ph === 'spring' ? 'one year later' : ph === 'chicks' ? 'chicks ' + f0(Math.max(0, day - 13)) + ' days old' : 'day ' + f0(day) + ' of the eggs') + ' · a chick needs about 18 g to be ready for winter');
  }

  /* ---------------- 3 · a lily taller than you ----------------
     The flower is drawn about 15 times too big: its pillar, 10 cm in life, stands 1.5 units. Cut open down the middle. */
  const FLW = { base: .42, top: 1.92, half: .10 };
  const TOUCH = { petal: [-.80, -.05, 1.38], stamen: [-.46, -.30, 1.70], tip: [0, -.05, 2.02], side: [.10, -.10, 1.15] };
  /* the way of the brush, from its jar to the place it touches */
  const brushAt = (k, b) => { const C = TOUCH[k]; return [lerp(-1.45, C[0], b) + .05, lerp(-.45, C[1], b) - .10, lerp(.10, C[2], b) + .30 * Math.sin(PI * b) + .62]; };
  function drawFlower(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, held = A.held(S), U = S.tube, open = !held;
    const sc = G.scene(S, 'flower' + p.flower, K => {
      const T = K.T; D3().backdrop(K, { top: '#F1E9DE', mid: '#C9D8C6', low: '#7D9C84' }); K.box([4.2, 1.9, .08], 'wood', { at: [.15, .15, -.045], bevel: .015, m: { color: '#C2A57C' } });
      const VC2 = Object.assign({}, A.VC, { side: T.DoubleSide, roughness: .5, sheen: .4 }); const lily = p.flower === 'lily';
      /* the stalk and the cup */
      K.lathe([[.0, 0], [.10, 0], [.085, .20], [.095, .32], [0, .33]], 'leaf', { m: { color: '#6F9A48' } });
      const petals = K.group(); if (lily) for (let k = 0; k < 5; k++) { const a = [20, 62, 104, 146, 178][k] * PI / 180 - (k === 4 ? .02 : 0), inner = k % 2; const g2 = A.sheet(T, 40, 18, (u, v) => { const w = (v - .5) * (inner ? .86 : .66) * Math.pow(Math.sin(PI * clamp(.06 + .92 * u, 0, 1)), .75), rr = .10 + 1.32 * Math.pow(u, 1.25), z = .34 + 1.75 * u - .95 * Math.pow(u, 3.2), cup = .16 * (v - .5) * (v - .5) * 4 * Math.sin(u * PI); const r = rr - cup * .8; return [r * Math.cos(a) - w * Math.sin(a), r * Math.sin(a) + w * Math.cos(a), z + cup * .5 + .02 * Math.sin(u * 14 + v * 9) * u]; }, (u, v) => { const c = Math.abs(v - .5) * 2, mid = Math.exp(-c * c * 26), sp = A.noise(u * 34 + k * 9, v * 16, 6) > .76 && u > .12 && u < .62 && c < .8; let q = A.mix([252, 236, 240], [228, 104, 142], clamp(mid * .85 + (1 - c) * .30 * (1 - u) + .12, 0, 1)); q = A.mix(q, [150, 190, 110], clamp(.7 - u * 4, 0, .8)); return sp ? [150, 34, 66] : q; }); K.mesh(g2, 'matt', { in: petals, m: VC2 }); }
      else [-1, 1].forEach(s => K.mesh(A.sheet(T, 30, 10, (u, v) => { const w = (v - .5) * .34 * Math.sin(PI * clamp(.05 + .9 * u, 0, 1)); return [s * (.08 + .30 * Math.sin(u * 2.2)), w + .18, .34 + 1.15 * u]; }, (u, v) => A.mix([150, 178, 96], [206, 206, 140], Math.abs(v - .5) * 2)), 'matt', { in: petals, m: VC2 }));
      /* six pollen makers on their threads */
      const st = K.group(), SA = [-155, -100, -52, 20, 90, 160]; (lily ? SA : [-150, -30, 90]).forEach(d => { const a = d * PI / 180, r1 = lily ? .52 : .40, x = r1 * Math.cos(a), y = r1 * Math.sin(a) * .75, zt = lily ? 1.72 : 1.05; if (y < -.35) return; K.tube([[.10 * Math.cos(a), .08 * Math.sin(a), .36], [.24 * Math.cos(a), .22 * Math.sin(a), .95], [x * .86, y * .86, zt - .14], [x, y, zt]], .017, 'wax', { in: st, m: { color: '#E6EDC8' } }); const an = K.mesh(new T.SphereGeometry(1, 24, 16), 'matt', { in: st, at: [x, y, zt], m: { color: '#C2551E', roughness: 1 } }); an.scale.set(.16, .055, .05); an.rotation.set(0, .35, a + PI / 2); });
      const dust = K.swarm(500, .010, 'matt', { in: st, seg: 6, m: { color: '#F08A2A' } }); let di = 0; (lily ? SA : [-150, -30, 90]).forEach((d, k) => { const a = d * PI / 180, r1 = lily ? .52 : .40, x = r1 * Math.cos(a), y = r1 * Math.sin(a) * .75, zt = lily ? 1.72 : 1.05; if (y < -.35) return; for (let i = 0; i < 80; i++) { const u = (A.hash(i, k, 5) - .5) * .30, b = A.hash(i, k, 6) * TAU; dust.at(di++, x - u * Math.sin(a), y + u * Math.cos(a), zt - u * .35 + .05 * Math.sin(b), .7 + .7 * A.hash(i, k, 7)); } }); dust.done(di);
      /* the pillar: solid from behind, cut open in front; the ovary with two rows of seeds-to-be */
      const pil = K.group(), half = (prof, m, o) => { const q = new T.LatheGeometry(prof.map(e => new T.Vector2(e[0], e[1])), 40, PI / 2, PI).rotateX(PI / 2); return K.mesh(q, m, Object.assign({ in: pil }, o)); };
      const P1 = [[.0, .30], [.15, .32], [.17, .45], [.165, .72], [.12, .84], [.060, .92], [.052, 1.4], [.060, 1.84], [.085, 1.93]]; half(P1, 'wax', { m: { color: '#9DB86A', side: T.DoubleSide, roughness: .45 } }); const face = A.sheet(T, 60, 16, (u, v) => { const z = .30 + 1.63 * u, i = P1.findIndex(e => e[1] >= z), e = P1[Math.max(0, i)], d = P1[Math.max(0, i - 1)], f = e[1] > d[1] ? (z - d[1]) / (e[1] - d[1]) : 1; return [(v - .5) * 2 * lerp(d[0], e[0], clamp(f, 0, 1)), -.001, z]; }, (u, v) => { const c = Math.abs(v - .5) * 2, z = .30 + 1.63 * u, ov = z < .80; return ov ? (c > .84 ? [150, 180, 96] : c < .10 ? [214, 226, 170] : [228, 236, 196]) : c < .24 ? [176, 196, 128] : c < .44 ? [250, 246, 214] : c > .86 ? [150, 180, 96] : [206, 222, 160]; }); K.mesh(face, 'matt', { in: pil, m: Object.assign({}, VC2, { side: T.DoubleSide }) });
      const shut = K.mesh(new T.LatheGeometry(P1.map(e => new T.Vector2(e[0] + .002, e[1])), 40, -PI / 2, PI).rotateX(PI / 2), 'wax', { in: pil, m: { color: '#A8C274', roughness: .45 } }), sti = K.group({ in: pil, at: [0, 0, 1.94] }); [0, 1, 2].forEach(k => { const a = k / 3 * TAU + .5, b = K.sphere(.085, 'wax', { in: sti, at: [.055 * Math.cos(a), .055 * Math.sin(a), .02], m: { color: '#B9A0C8', clearcoat: 1, roughness: .12 } }); b.scale.set(1, 1, .7); });
      const OV = []; for (let k = 0; k < 9; k++) [-1, 1].forEach(s => OV.push([s * .068, -.022, .41 + k * .042])); const ov = K.swarm(OV.length, 1, 'gloss', { in: pil, seg: 16, m: { color: '#FFFFFF', roughness: .3 } }), qo = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), 1.2);
      const ng = 60, gn = K.swarm(ng, .020, 'matt', { seg: 10, m: { color: '#F08A2A', roughness: .9 } }), tb = K.swarm(4200, .0085, 'glow', { seg: 6, m: { color: '#FFE27A' }, cast: false, order: 5 }), hd = K.swarm(ng, .013, 'glow', { seg: 8, m: { color: '#FFFFFF' }, cast: false, order: 6 });
      const brush = K.group(); K.rod([0, 0, .10], [.05, -.10, .72], .024, 'gloss', { in: brush, m: { color: '#2B5FA8' } }); K.cyl(.032, .07, 'brass', { in: brush, at: [0, 0, .045] }); const br = K.swarm(60, new T.ConeGeometry(.006, .12, 5).rotateX(-PI / 2).translate(0, 0, -.02), 'matt', { in: brush, m: { color: '#C98A4A' } }); for (let i = 0; i < 60; i++) { const a = i * 2.4, r = .026 * Math.sqrt(i / 60); br.at(i, r * Math.cos(a), r * Math.sin(a), 0); } br.done(); K.jar(.12, .13, { at: [-1.45, -.45, 0] }).fill(.07, '#E8842A', .95);
      const lens = K.group({ at: [1.42, -.25, 1.02] }), ls = K.screen(.92, .92, { in: lens, rot: UP, px: 512, clear: true }); K.mesh(new T.TorusGeometry(.47, .030, 16, 72), 'brass', { in: lens, rot: UP }); K.rod([0, .02, -.48], [0, .02, -1.02], .020, 'brass', { in: lens }); K.cyl(.16, .03, 'castIron', { in: lens, at: [0, .02, -1.03] }); let lk = -1;
      return s => {
        const q = s.p, W = s.tube, hid = A.held(s), t = s.hours; petals.visible = !q.noPetals; st.visible = !q.noStamens; sti.visible = !q.noTip; shut.visible = !s.opened || hid; face; const C = TOUCH[s.bk], b = s.brush; brush.position.set(lerp(-1.45, C[0], b), lerp(-.45, C[1], b) - .02, lerp(.10, C[2], b) + .30 * Math.sin(PI * b) + .02); brush.visible = s.since < .5; brush.rotation.z = .3;
        const n = Math.min(ng, s.landed ? q.grains : 0), wh = q.noTip && q.where === 'tip' ? 'side' : q.where, sticks = W.sticks; for (let i = 0; i < n; i++) { const a = i * 2.4, r = Math.sqrt((i + .5) / Math.max(12, n)) * .12, fall = sticks ? 0 : Math.max(0, s.since - .4 - i * .02); const e = TOUCH[wh]; gn.at(i, e[0] + r * Math.cos(a) + (sticks ? 0 : .1 * fall * (A.hash(i, 1, 3) - .5)), e[1] + r * Math.sin(a) * .8, e[2] + (sticks ? .055 - 1.8 * r * r : 0) - Math.min(e[2] - .02, .6 * fall * fall)); } gn.done(n);
        let m = 0, h = 0; if (sticks && W.sprouts) for (let i = 0; i < n; i++) { const L = s.lenOf(i); if (L <= 0) continue; const ph = tubePath(i, OV, n), N = Math.min(110, Math.ceil(L * 110)); for (let k = 0; k < N && m < 4200; k += n > 30 ? 2 : 1) { const e = ph(k / 110); tb.at(m++, e[0], e[1], e[2], 1); } const e = ph(Math.min(1, L)); hd.at(h++, e[0], e[1] - .004, e[2], 1); } tb.done(s.opened && !hid ? m : 0); hd.done(s.opened && !hid ? h : 0);
        const sd = s.seeds; OV.forEach((e, i) => { const f = clamp(sd - s.order[i], 0, 1); ov.at(i, e[0], e[1], e[2], [.022 + .010 * f, .018 + .006 * f, .030 + .010 * f], qo); ov.tint(i, A.css(A.mix([246, 246, 232], [150, 96, 44], f))); }); ov.done(s.opened && !hid ? OV.length : 0);
        lens.visible = s.opened && !hid; const kk = Math.floor(s.ta * 6) + (s.landed ? 'y' : 'n') + s.tube.nSprouted; if (s.opened && kk !== lk) { lk = kk; ls.paint('l' + kk, (x, W2, H2) => lensPic(x, W2, H2, s, A)); } void hid;
      };
    }, { id: 'flower', focus: [0, 0, 1], radius: 2.2, light: [-.5, -.85, .75], env: .8, frame: [[-1.52, -.4, .05], [1.90, .4, 2.30]], frameN: [[-1.62, -.5, 0], [1.75, .5, 2.3]], view: { theta: -PI / 2 + .02, phi: .10 } });
    G.draw(g, S, sc, {}); const bx = brushAt(S.bk, S.brush); if (!S.landed) ring(g, S, bx, 'brush', { r: 13 });
    tags(g, S, [!S.landed && !held ? { at: bx, r: 13, text: 'carry the pollen', sub: nar ? null : 'to ' + partSay(p.where), side: S.brush < .5 ? 'l' : 'r', colour: '#FFE2A0' } : null, !p.noPetals && !S.landed ? { at: [-.80, 0, 1.36], text: 'petal', side: 't' } : null, !p.noStamens && !S.landed ? { at: [-.46, -.20, 1.72], text: 'pollen maker', sub: nar ? null : 'its name is anther', side: 'l', colour: '#FFC79A' } : null, !p.noTip ? { at: [.05, -.05, 1.99], text: 'sticky tip', sub: nar ? null : 'its name is stigma', side: 't', colour: '#E2CCF2' } : null, open && !nar && S.landed ? { at: [-.06, 0, 1.3], text: 'pillar, 10 cm in life', sub: 'a narrow canal runs down it', side: 'l' } : null, open ? { at: [-.08, -.02, .55], text: S.seeds > .5 ? f0(S.seeds) + ' of 18 seeds begun' : 'seeds-to-be: ovules', side: 'l', colour: S.seeds > .5 ? GOOD : null } : null, S.opened && !held && !nar ? { at: [1.42, -.25, .52], text: 'the tip of one tube, 200 times', side: 'b' } : null]);
    K0.header(g, flowerLine(S, held), (p.flower === 'lily' ? 'a lily' : 'a grass flower') + ', drawn about 15 times too tall' + (held ? '' : ' and cut open') + ' · ' + (S.landed ? f0(S.hours) + ' hours since the pollen landed' : 'one real pollen grain is 0.1 mm across'));
  }
  /* the way one tube takes: along the tip, down the pillar's soft middle, to its own ovule */
  function tubePath(i, OV, n) { const a = i * 2.4, r = Math.sqrt((i + .5) / Math.max(12, n)) * .12, x0 = r * Math.cos(a), t = OV[(i * 5) % OV.length], w = (i % 2 ? 1 : -1) * (.0145 + .010 * hash(i, 1, 8)); return u => { if (u < .08) { const f = u / .08; return [lerp(x0, w, f), -.012, lerp(2.06 - 1.8 * r * r, 1.90, f)]; } if (u < .84) { const f = (u - .08) / .76; return [w + .006 * Math.sin(f * 22 + i), -.012, lerp(1.90, t[2] + .06, f)]; } const f = (u - .84) / .16; return [lerp(w, t[0], f * f * (3 - 2 * f)), lerp(-.012, t[1], f), t[2] + .06 * (1 - f)]; }; }
  function lensPic(x, W, H, s, A) { x.save(); x.beginPath(); x.arc(W / 2, H / 2, W / 2 - 4, 0, TAU); x.clip(); x.fillStyle = '#BFD08E'; x.fillRect(0, 0, W, H); { const gr = x.createLinearGradient(W * .2, 0, W * .8, 0); gr.addColorStop(0, 'rgba(255,255,240,.55)'); gr.addColorStop(.5, 'rgba(255,255,240,0)'); gr.addColorStop(1, 'rgba(255,255,240,.55)'); x.fillStyle = gr; x.fillRect(0, 0, W, H); } const L = s.lenOf(0), off = (L * 5200) % 128; for (let j = -1; j < 6; j++) [[0, .20], [.80, 1]].forEach(([a, b], k) => { for (let i = 0; i < 2; i++) { const X = W * lerp(a, b, i / 2), w = W * (b - a) / 2, y = j * 128 - off + (i % 2 ? 60 : 0); x.fillStyle = k ? '#CFDDA0' : '#C9D898'; x.strokeStyle = '#8FA85E'; x.lineWidth = 5; x.beginPath(); x.roundRect(X + 3, y, w - 6, 120, 16); x.fill(); x.stroke(); x.fillStyle = 'rgba(120,150,80,.55)'; x.beginPath(); x.arc(X + w * .5, y + 62, 13, 0, TAU); x.fill(); } }); const st = L > 0; if (st) { const yT = L >= 1 ? H * .62 : H * .66, wob = 10 * Math.sin(s.ta * 1.3); x.strokeStyle = '#D79A2A'; x.lineWidth = W * .17; x.lineCap = 'round'; x.beginPath(); x.moveTo(W * .30, -20); x.quadraticCurveTo(W * .30 + wob * .5, H * .3, W * (L >= 1 ? .42 : .30), yT); x.stroke(); x.strokeStyle = '#FFE9A0'; x.lineWidth = W * .135; x.stroke(); [[.31, -56, '#B0641A'], [.30, -118, '#B0641A']].forEach((n, i) => { x.fillStyle = n[2]; x.beginPath(); x.ellipse(W * n[0] + wob * .4, yT + n[1], 15, 23, .1, 0, TAU); x.fill(); void i; }); for (let i = 0; i < 34; i++) { const u = (A.hash(i, 1, 2) + s.ta * .35) % 1; x.fillStyle = 'rgba(190,130,40,.55)'; x.beginPath(); x.arc(W * (.255 + .09 * A.hash(i, 2, 2)) + wob * .3, u * yT, 3.5, 0, TAU); x.fill(); } if (L >= 1) { x.fillStyle = '#F7F4E2'; x.strokeStyle = '#9FB06A'; x.lineWidth = 6; x.beginPath(); x.ellipse(W * .5, H * .85, W * .24, H * .17, 0, 0, TAU); x.fill(); x.stroke(); x.fillStyle = '#C47A2A'; x.beginPath(); x.arc(W * .5, H * .82, 16, 0, TAU); x.fill(); } } else { x.fillStyle = '#5B6A3A'; x.font = '600 34px ' + A.SANS; x.textAlign = 'center'; x.fillText(s.landed && !s.tube.nSprouted ? 'no tube grows' : 'no tube yet', W / 2, H / 2); } x.restore(); }

  /* ---------------- 4 · a flower bed under a net ---------------- */
  const BED = { dx: .27, x0: -1.485 }, NETX = u => BED.x0 - .16 + u * (12 * BED.dx + .05);
  const DYE = ['#FF5A7A', '#FFD23C', '#4DE0A0', '#5AB4FF', '#C98AFF', '#FF9A3C', '#7CF0F0', '#F27CE0'];
  function drawMeadow(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, held = A.held(S), W = S.W;
    const sc = G.scene(S, ['bed', p.plant, p.planting].join('|'), K => {
      const T = K.T, sky = K.sky({ elevation: 34, azimuth: 225, clouds: .35, haze: .7, r: 40 }), V = Object.assign({}, A.VC, { side: T.DoubleSide }); K.terrain(34, 22, 90, 60, (u, v) => .55 * A.fbm(u * 7, v * 4, 3, 2) * A.sm(.38, 1, v) - .03, (u, v) => { const n = A.fbm(u * 60, v * 34, 3, 5); return A.css(A.mix([92 + 36 * n, 124 + 36 * n, 58 + 20 * n], [150, 176, 168], A.sm(.47, 1, v))); }, { at: [0, 4.6, 0], cast: false }); const tl = []; for (let i = 0; i < 40; i++) tl.push([(A.hash(i, 1, 6) - .5) * 24, 6 + 7 * A.hash(i, 2, 6), 0, 1.6 + 1.6 * A.hash(i, 3, 6), i % 5 ? 1 : 0]); A.grove(K, tl); K.box([3.55, 1.85, .10], 'soil', { at: [0, .35, .0], bevel: .02 }); [[3.65, .06, 0, -.60], [3.65, .06, 0, 1.30]].forEach(q => K.box([q[0], q[1], .16], 'wood', { at: [q[2], q[3], .04], bevel: .01, m: { color: '#A9825A' } })); [-1.8, 1.8].forEach(x => K.box([.06, 1.96, .16], 'wood', { at: [x, .35, .04], bevel: .01, m: { color: '#A9825A' } }));
      const n = 72, st = K.swarm(n, A.cloverStalkGeo(T), 'matt', { m: V }), bl = K.swarm(n * 3, A.cloverGeo(T), 'matt', { m: Object.assign({}, V, { roughness: .55 }) }), sp = K.swarm(n * 2, A.spikeGeo(T), 'matt', { m: V }), q = new T.Quaternion(), e = new T.Euler(), TN = []; let brown = -1; S.W.plants.forEach((P, i) => { const xy = headXY(P), x = xy[0], y = xy[1], z = .05; e.set(0, 0, A.hash(i, 1, 9) * 6); q.setFromEuler(e); if (P.kind === 2) { st.at(i, 0, 0, -9, .001); for (let k = 0; k < 2; k++) sp.at(i * 2 + k, x + (k - .5) * .07, y + .03 * k, z, .50 + .12 * A.hash(i, k, 3), q); for (let k = 0; k < 3; k++) bl.at(i * 3 + k, 0, 0, -9, .001); } else { for (let k = 0; k < 2; k++) sp.at(i * 2 + k, 0, 0, -9, .001); st.at(i, x, y, z, .40, q); for (let k = 0; k < 3; k++) { const a = k * 2.1 + i, r = k ? .065 : 0; e.set((A.hash(i, k, 4) - .5) * .7 - .35, (A.hash(i, k, 5) - .5) * .6, a); q.setFromEuler(e); bl.at(i * 3 + k, x + r * Math.cos(a), y + r * Math.sin(a) - .01, z + .40 - k * .05, .150 - .018 * k, q); TN[i * 3 + k] = P.kind === 1 ? A.mix([226, 104, 156], [196, 70, 132], A.hash(i, k, 6)) : A.mix([255, 252, 240], [236, 232, 206], A.hash(i, k, 6)); bl.tint(i * 3 + k, A.css(TN[i * 3 + k])); } } }); [st, bl, sp].forEach(s => s.done());
      /* the net: a fine white mesh on a frame that slides along the bed */
      const cv = document.createElement('canvas'); cv.width = cv.height = 64; const cx = cv.getContext('2d'); cx.fillStyle = 'rgba(255,255,255,.16)'; cx.fillRect(0, 0, 64, 64); cx.strokeStyle = 'rgba(255,255,255,1)'; cx.lineWidth = 11; cx.strokeRect(0, 0, 64, 64); const mk = (w, h) => { const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(w / .055, h / .055); t.anisotropy = 8; K.sc.trash.push(t); return new T.MeshBasicMaterial({ map: t, transparent: true, opacity: .78, side: T.DoubleSide, depthWrite: false }); }, net = K.group(), NH = .78, ND = 1.72, LW = 12 * BED.dx + .05, roof = K.mesh(new T.PlaneGeometry(1, ND).translate(.5, 0, 0), mk(LW, ND), { in: net, at: [0, .35, NH], cast: false, order: 6 }), fr = K.mesh(new T.PlaneGeometry(1, NH).translate(.5, 0, 0).rotateX(PI / 2), mk(LW, NH), { in: net, at: [0, .35 - ND / 2, NH / 2], cast: false, order: 7 }), bk = K.mesh(new T.PlaneGeometry(1, NH).translate(.5, 0, 0).rotateX(PI / 2), mk(LW, NH), { in: net, at: [0, .35 + ND / 2, NH / 2], cast: false, order: 5 }), end = K.group({ in: net }); K.mesh(new T.PlaneGeometry(ND, NH).rotateX(PI / 2).rotateZ(PI / 2), mk(ND, NH), { in: end, at: [0, .35, NH / 2], cast: false, order: 6 }); [[-1, 0], [1, 0]].forEach(([a]) => K.rod([0, .35 + a * ND / 2, .04], [0, .35 + a * ND / 2, NH], .011, 'steel', { in: end })); K.rod([0, .35 - ND / 2, NH], [0, .35 + ND / 2, NH], .011, 'steel', { in: end }); const rails = [-1, 1].map(a => K.mesh(new T.CylinderGeometry(.010, .010, 1, 10).rotateZ(PI / 2).translate(.5, 0, 0), 'steel', { in: net, at: [0, .35 + a * ND / 2, NH] })); net.position.x = NETX(0);
      /* hive, lamp post, two seed trays */
      const hv = K.group({ at: [2.10, .75, 0] }); [0, 1, 2].forEach(i => K.box([.46, .42, .20], 'wood', { in: hv, at: [0, 0, .24 + i * .205], m: { color: i % 2 ? '#F2EBD8' : '#E2D6B6' }, bevel: .012 })); K.box([.54, .50, .05], 'steel', { in: hv, at: [0, 0, .79], bevel: .01 }); K.box([.30, .03, .03], 'matt', { in: hv, at: [0, -.215, .17], m: { color: '#2A1C10' }, bevel: 0 }); [[-.18, -.16], [.18, -.16], [.18, .16], [-.18, .16]].forEach(o => K.rod([o[0], o[1], 0], [o[0], o[1], .15], .02, 'wood', { in: hv }));
      const tray = [0, 1].map(i => { const t = K.group({ at: [i ? .85 : -.85, -1.02, 0] }); K.box([.86, .42, .03], 'wood', { in: t, at: [0, 0, .02], bevel: .008, m: { color: '#D9C39A' } }); [[.86, .02, 0, -.21], [.86, .02, 0, .21]].forEach(o => K.box([o[0], o[1], .07], 'wood', { in: t, at: [o[2], o[3], .05], bevel: .004, m: { color: '#B9986A' } })); [-.43, .43].forEach(x => K.box([.02, .42, .07], 'wood', { in: t, at: [x, 0, .05], bevel: .004, m: { color: '#B9986A' } })); const pl = A.plate(K, .60, .075, [[i ? 'IN THE OPEN' : 'UNDER THE NET', .9, '#26303C']], { in: t, at: [0, -.222, .055], rot: UP, bg: '#F6F0E0' }); const s = K.swarm(420, new T.SphereGeometry(.0095, 8, 6).scale(1.3, 1, .9), 'gloss', { in: t, m: { color: '#5A3A1E', roughness: .5 } }), c = K.box([.88, .44, .05], 'matt', { in: t, at: [0, 0, .11], bevel: .015, m: { color: '#7C8EA3' } }); return { t, s, c, pl }; }), stop = K.mesh(new T.ConeGeometry(.07, .15, 4).rotateX(-PI / 2), 'glow', { m: { color: '#FFE27A' }, cast: false });
      const nb = 40, bb = K.swarm(nb, A.beeGeo(T), 'matt', { m: V }), bw = K.swarm(nb, A.beeWings(T), new T.MeshPhysicalMaterial({ color: '#FFFFFF', vertexColors: true, transparent: true, opacity: .42, side: T.DoubleSide, roughness: .2 }), { cast: false, order: 5 }), sk = K.swarm(900, .0062, new T.MeshBasicMaterial({ color: '#FFFFFF' }), { seg: 6, cast: false, order: 6 }), gp = K.swarm(700, .0085, 'glow', { seg: 6, m: { color: '#FFF3A6' }, cast: false, order: 8 }), post = K.group({ at: [-2.02, .9, 0] }); K.rod([0, 0, 0], [0, 0, 1.55], .022, 'castIron', { in: post }); K.lathe([[.12, 0], [.10, .04], [.02, .09]], 'castIron', { in: post, at: [0, 0, 1.55], m: { side: T.DoubleSide } }); const uv = K.sphere(.05, 'glow', { in: post, at: [0, 0, 1.55], m: { color: '#4A3A78' } }), ul = K.lamp('#7A5CFF', 0, { at: [0, -1.2, 1.9] }), qb = new T.Quaternion(), zz = new T.Vector3(0, 0, 1);
      return s => {
        const q2 = s.p, Q = s.W, au = s.autumn || 0, nt = s.night * (1 - au), bk2 = Math.round(au * 6); if (brown !== bk2) { brown = bk2; const f = bk2 / 6; TN.forEach((c, i) => { if (c) bl.tint(i, A.css(A.mix(c, [128, 88, 52], f))); }); for (let i = 0; i < n; i++) st.tint(i, A.css(A.mix([255, 255, 255], [214, 176, 104], f))); bl.done(); st.done(); } const L = s.nv * LW, t = s.ta; sky.sun(lerp(lerp(34, 20, au), -9, nt), 225); uv.material.color.set(nt > .5 ? '#9A7CFF' : '#3A3060'); ul.intensity = 5 * A.sm(.5, 1, nt); K.sc.scene.environmentIntensity = lerp(.75, .10, nt); const on = s.nv > .01; net.visible = true; [roof, fr, bk].forEach(m => { m.scale.x = Math.max(.001, L); m.visible = on; m.material.map.repeat.x = Math.max(1, L / .055); }); rails.forEach(r => { r.scale.x = Math.max(.001, L); }); end.position.x = L;
        const nB = s.night > .55 ? 0 : Q.bees.length; Q.bees.forEach((b, i) => { qb.setFromAxisAngle(zz, b.h || 0); const wob = .012 * Math.sin(t * 9 + i * 2); bb.at(i, b.X, b.Y, b.Z + wob, .125, qb); bw.at(i, b.X, b.Y, b.Z + wob, [.125, .125, .125 * (Math.sin(t * 60 + i) > 0 ? 1.7 : .1)], qb); }); bb.done(nB); bw.done(nB);
        let k = 0; const sh = s.specks; for (let i = 0; i < sh.length && k < 900 && au < .05; i++) { const e2 = sh[i]; sk.at(k, e2.x, e2.y, e2.z, nt > .3 ? 1.55 : .75); sk.tint(k, DYE[e2.c]); k++; } sk.done(k); const gw = q2.plant !== 'bee' && nt < .5 && s.running ? Math.round(700 * Math.min(1, q2.breeze / 5)) : 0; for (let i = 0; i < gw; i++) { const f = (A.hash(i, 1, 4) + t * (.03 + .03 * q2.breeze) * (.7 + .6 * A.hash(i, 2, 4))) % 1; gp.at(i, -1.9 + 3.9 * f, -.55 + 1.8 * A.hash(i, 3, 4) + .05 * Math.sin(t * 2 + i), .30 + .45 * A.hash(i, 4, 4) + .04 * Math.sin(t * 3 + i * 2) - .10 * f, [2.2 + .5 * q2.breeze, 1, 1]); } gp.done(gw);
        stop.visible = !A.held(s) && !s.on && q2.net > .04; stop.position.set(NETX(q2.net), .35 - .86 - .10, .24); const loy = loyalAsk(q2), sd = loy ? [loyalMean(q2), s.trayN[1]] : s.trayN; tray.forEach((T2, i) => { T2.t.visible = i ? q2.net < .98 : loy || q2.net > .02; if (!i) T2.pl.write([[loy ? 'IF BEES WERE LOYAL' : 'UNDER THE NET', .9, '#26303C']]); T2.c.visible = !s.trayOpen; const m = s.trayOpen ? Math.min(420, Math.round(sd[i] * 4)) : 0; for (let j = 0; j < m; j++) T2.s.at(j, (A.hash(j, 1, 8 + i) - .5) * .78, (A.hash(j, 2, 8 + i) - .5) * .35, .045 + .012 * Math.floor(j / 160)); T2.s.done(m); });
      };
    }, { id: 'bed', focus: [0, .3, .2], radius: 2.8, light: [-.55, -.7, .85], env: .75, frame: [[-1.98, -1.20, .05], [2.16, 1.0, 1.05]], frameN: [[-1.85, -1.25, 0], [1.9, 1.1, .8]], view: { theta: -PI / 2 + .02, phi: .32 } });
    G.draw(g, S, sc, {}); ring(g, S, [NETX(S.nv), .35 - .86, .78], 'net'); const D = S.trayN, name = p.plant === 'bee' ? 'white and red clover' : p.plant === 'grass' ? 'a wild grass' : 'white clover and grass';
    tags(g, S, [{ at: [NETX(S.nv), .35 - .86, .78], r: 12, text: S.miss > 0 && !S.on ? 'you guessed about ' + f0(p.net * 100) + ' % of the bed' : S.drag && !S.on ? f0(S.nv * 100) + ' % of the bed' : S.nv < .02 ? (p.net < .02 ? 'the net, pushed back' : 'pull the net over') : 'net', sub: S.miss > 0 && !S.on ? 'pull again, and stop at the pointer' : S.drag && !S.on ? 'stop at the pointer: ' + f0(p.net * 100) + ' %' : nar || (S.nv < .02 && p.net < .02) ? null : S.nv < .02 ? 'over ' + f0(p.net * 100) + ' % of the bed' : 'keeps bees out, lets wind in', side: 't', colour: '#FFE2A0' }, S.trayOpen && p.net > .02 ? { at: [-.85, -1.02, .06], text: sd(D[0]) + ' seeds a flower head', side: 'b', colour: '#CFE3FF' } : null, S.trayOpen && loyalAsk(p) ? { at: [-.85, -1.02, .06], text: sd(loyalMean(p)) + ' seeds a flower head', side: 'b', colour: '#CFE3FF' } : null, S.trayOpen && p.net < .98 ? { at: [.85, -1.02, .06], text: sd(D[1]) + ' seeds a flower head', side: 'b', colour: GOOD } : null, !nar && S.night < .5 ? { at: [2.10, .6, .8], text: 'beehive', side: 't' } : null, S.night > .6 && S.autumn < .05 && !nar ? { at: [-2.02, .9, 1.55], text: 'violet lamp', sub: 'each plant’s pollen glows in its own colour', side: 'r' } : null]);
    K0.header(g, bedLine(S, held), name + ', 72 plants · ' + (S.autumn > .05 ? 'some weeks later' : S.night > .5 ? 'dusk: where did every speck of pollen go?' : 'one summer day in 20 seconds, at ' + S.clock) + (S.night > .5 ? '' : ' · one landing stands for ten'));
  }

  /* ---------------- 5 · scissors and a maple ----------------
     1 unit = 9 m of meadow; seeds are drawn far too large. */
  const MU = 1 / 9, SX = -1.9, STX = 2.36, WX = w => STX - .42 + .92 * (.18 + .82 * w), WZ = 1.02;                                     // the trunk stands at SX
  const RPX = SX + .46, RPY = -.42, RPZ = .74;                    // the rope that shakes the tree: where its knob hangs
  function drawSeeds(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A3(), nar = g.w < 640, held = A.held(S), D = S.D, kd = p.seedKind;
    const sc = G.scene(S, ['mead', kd, p.tree].join('|'), K => {
      const T = K.T, V = Object.assign({}, A.VC, { side: T.DoubleSide }), hz = p.tree * MU, sky = K.sky({ elevation: 32, azimuth: 118, clouds: .30, haze: .6, r: 60 }); void sky; const hf = (u, v) => .05 * A.fbm(u * 14, v * 9, 3, 3) + .9 * A.sm(.59, 1, v) * A.fbm(u * 6 + 3, v * 3, 3, 8) - .05; K.terrain(34, 24, 150, 100, hf, (u, v) => { const n = A.fbm(u * 80, v * 44, 3, 5); return A.css(A.mix([92 + 40 * n, 134 + 40 * n, 56 + 20 * n], [160, 182, 160], A.sm(.55, 1, v))); }, { at: [2, 3, 0], cast: false }); const zf = (x, y) => hf((x - 2) / 34 + .5, (y - 3) / 24 + .5);
      const ng = 1500, gr = A.plants(K, 'tuft', ng, { cast: false }); for (let i = 0; i < ng; i++) { const y = -1.3 + 5 * Math.pow(A.hash(i, 2, 3), 1.4), x = -3.6 + 8.4 * A.hash(i, 1, 3); gr.put(i, x, y, zf(x, y), .045 + .04 * A.hash(i, 3, 3)); gr.tint(i, A.css(A.mix([156, 190, 88], [104, 150, 62], A.hash(i, 4, 3)))); } gr.done(); /* daisies and buttercups, thickest near the student */ [['#FBFBF4', 560, 11], ['#FFD84A', 340, 23]].forEach(([c, n, sd]) => { const fw = K.swarm(n, new T.SphereGeometry(.5, 8, 5).scale(1, 1, .45), 'matt', { m: { color: c }, cast: false }), fs = K.swarm(n, new T.CylinderGeometry(.0035, .005, .085, 4).rotateX(PI / 2), 'matt', { m: { color: '#6E9A3C' }, cast: false }), fq = new T.Quaternion(); for (let i = 0; i < n; i++) { const y = -4.4 + 6.4 * Math.pow(A.hash(i, 2, sd), 1.25), u = A.hash(i, 1, sd), x = -3.4 + 7.6 * (u + .10 * A.fbm(u * 9, y, 3, sd)); const fz = zf(x, y) + .07 + .03 * A.hash(i, 4, sd); fs.at(i, x, y, fz - .042, 1); fw.at(i, x, y, fz, .032 + .018 * A.hash(i, 3, sd), fq); } fw.done(n); fs.done(n); });
      const col = kd === 'acorn' ? ['#7A8E3C', '#94863C', '#5E7430'] : kd === 'cherry' ? ['#5E8A3C', '#79A04A', '#4C742E'] : ['#A6C255', '#8DB048', '#739A3E'], tr = A.tree(K, { at: [SX, 0, zf(SX, 0)], h: hz * 1.12, seed: 5, leaves: 4200, colour: col }); if (kd === 'dandelion') tr.visible = false; const shade = K.mesh(new T.CircleGeometry(1, 64), new T.MeshBasicMaterial({ color: '#20301A', transparent: true, opacity: .34, depthWrite: false }), { at: [SX, 0, .035], cast: false, order: 1 }); shade.visible = kd !== 'dandelion';
      const wood2 = []; for (let i = 0; i < 30; i++) wood2.push([-12 + 28 * A.hash(i, 1, 7), 5.5 + 6 * A.hash(i, 2, 7), .1, .8 + .9 * A.hash(i, 3, 7), i % 4 ? 1 : 0]); A.grove(K, wood2);
      for (let m = 0; m <= 30; m += 10) { const x = SX + m * MU; K.box([.03, .03, .20], 'wood', { at: [x, -1.02, zf(x, -1.02) + .06], bevel: .003, m: { color: '#F2EDE0' } }); A.plate(K, .42, .17, [[m + ' m', .95, '#1B2430']], { at: [x, -1.038, zf(x, -1.02) + .17], rot: UP, bg: '#F6F0E0' }); }
      const geo = kd === 'maple' ? A.samaraGeo(T) : A.nutGeo(T, kd), ns = 400, sw = K.swarm(ns, geo, 'matt', { m: V }), sz = { maple: .085, dandelion: .07, acorn: .05, cherry: .05 }[kd], q = new T.Quaternion(), e = new T.Euler(), yng = A.plants(K, 'broadleaf', 160); let wing0 = 1;
      /* the giant seed on its stump, with the scissors */
      const stp = K.group({ at: [STX, -1.12, zf(STX, -1.12)] }); K.lathe([[0, 0], [.42, 0], [.36, .10], [.33, .34], [0, .34]], 'wood', { in: stp, m: { color: '#8A6A48' } }); K.lathe([[0, 0], [.325, 0], [.325, .004], [0, .004]], 'wood', { in: stp, at: [0, 0, .34], m: { color: '#E2C290' } }); const big = K.group({ in: stp, at: [-.42, -.03, .66], rot: [1.25, 0, 0] }), bm = K.mesh(kd === 'maple' ? geo.clone() : geo.clone(), 'matt', { in: big, m: V }); bm.scale.setScalar(kd === 'maple' ? .92 : .55); if (kd !== 'maple') bm.position.x = .42; const cutter = kd === 'maple' ? K.cut(big, [1, 0, 0], 9) : null; K.rod([-.36, .0, .34], [-.36, 0, .62], .012, 'steel', { in: stp });
      const sci = K.group({ in: stp }); [-1, 1].forEach(s => { const a = K.group({ in: sci, rot: [0, 0, 0] }); a.rotation.y = s * .20; K.extrude([[0, -.012], [.36, -.002], [.37, .004], [0, .016]], .006, 'steel', { in: a, rot: [PI / 2, 0, PI / 2 * 0], at: [0, s * .004, 0] }); K.mesh(new T.TorusGeometry(.055, .012, 10, 30), 'gloss', { in: a, at: [-.17, 0, s * -.02], rot: UP, m: { color: '#D8432F' } }); K.rod([-.12, 0, s * -.012], [0, 0, 0], .010, 'steel', { in: a }); }); sci.visible = kd === 'maple'; const m1 = K.meter('IT FALLS', { at: [STX, -1.72, zf(STX, -1.72)], rot: [0, 0, 0], w: .56, h: .33, tilt: .5 }), jays = kd === 'maple' ? [] : Array.from({ length: 10 }, () => { const b = A.bird(K, { kind: kd === 'acorn' ? 'jay' : 'thrush', s: kd === 'acorn' ? .36 : .30 }); b.visible = false; return b; }), hero = K.mesh(A.samaraGeo(T), 'matt', { m: V }), close = K.mesh(A.samaraGeo(T), 'matt', { m: V }), way = K.swarm(260, .011, 'glow', { seg: 6, m: { color: '#FFE27A' }, cast: false, order: 5 }); hero.visible = false; hero.scale.setScalar(.42); const [lm, ls] = [25, 5].map(m => K.meter('LIGHT HERE', { at: [SX + m * MU, -1.10, .02], w: .46, h: .27, tilt: .6 })); close.visible = false; close.scale.setScalar(.85);
      const rope = K.group(); K.rod([RPX, RPY, RPZ], [RPX, RPY, RPZ + .9], .010, 'matt', { in: rope, m: { color: '#C9B48A' } }); K.sphere(.036, 'gloss', { in: rope, at: [RPX, RPY, RPZ], m: { color: '#D8432F' } }); const tr0 = tr.rotation.y;
      return s => {
        rope.position.z = -.34 * s.pull; tr.rotation.y = tr0 + .022 * s.pull * Math.sin(s.ta * 26); const Q = s.D, w = s.p; if (kd === 'maple' && wing0 !== w.wing) { wing0 = w.wing; [hero, close, sw].forEach(m => { m.geometry = A.samaraCut(T, w.wing); }); } const t = s.ta, n = Math.min(ns, Q.n), ft = s.fallT; cutter && cutter.at(stp.position.x - .42 + .92 * (.18 + .82 * w.wing) + .001); sci.position.set(-.42 + .92 * (.18 + .82 * w.wing), -.03, .98); sci.rotation.set(0, PI / 2, 0); shade.scale.set(w.shade * MU, w.shade * MU * .8, 1);
        for (let i = 0; i < n; i++) { const P = Q.posAt(i, ft), dn = P.down, hid = !dn && ft > Q.seeds[i].wait && !(s.birds || []).some(b => b[4] === i), sp = Q.spin(i) * ft; if (!s.shaken) e.set(1.2, .2, i); else if (kd === 'maple' && !dn) e.set(.25, .12, -sp); else e.set(dn ? .1 : A.hash(i, 2, 3) * 3, dn ? 0 : sp * .4, i); q.setFromEuler(e); const x = SX + P.x * MU, y = P.y * MU * .9; sw.at(i, x, y, dn ? zf(x, y) + .02 : Math.max(zf(x, y) + .02, P.z * MU), sz * (kd === 'maple' ? 1 : 1) * (s.years > .5 && dn ? Math.max(.001, 1 - s.years) : 1) * (hid ? 0 : 1) || .001, q); } sw.done(n);
        const Y = s.young; let k = 0; Y.forEach(o => { const h = o.h; if (h <= .003 || k >= 160) return; const x = SX + o.x * MU, y = o.y * MU * .9; yng.put(k, x, y, zf(x, y), h); yng.tint(k++, A.css(A.mix([226, 255, 150], [150, 96, 40], o.w || 0))); }); yng.done(k); m1.show(f1(Q.mean), 'm a second', WHITE); lm.show(s.years > .2 ? f0(Q.lightAt(25) * 100) : '—', '%', '#FFE9A8'); ls.show(s.years > .2 ? f0(Q.lightAt(5) * 100) : '—', '%', '#FFE9A8'); tr.shed(s.shaken ? .8 : 1); jays.forEach((b, i) => { const B = (s.birds || [])[i]; b.visible = !!B; if (!B) return; b.position.set(B[0], B[1], B[2]); b.fly(.25 + .55 * Math.sin(t * 13 + i * 1.7)); b.rotation.set(0, 0, B[3]); });
        /* one seed drawn large, with the way it came: it is the one whose tree will stand in the middle of the young ones */
        const hi = s.hero, on = hi >= 0 && s.shaken && s.years < .8; hero.visible = on; let wn = 0; /* the same seed close up, over the stump, for as long as it is in the air */ const fallH = on && ft < Q.seeds[hi].T; close.visible = fallH; if (kd === 'maple') { big.visible = !fallH; sci.visible = !fallH; } if (fallH) { const sd0 = Q.seeds[hi], P0 = Q.posAt(hi, ft); close.position.set(STX - .05, -1.12, .58 + 1.10 * clamp(P0.z / Math.max(1, sd0.z0), 0, 1)); close.rotation.set(.75, .12, -(Q.spin(hi) || .6) * ft); } if (on) { const sd1 = Q.seeds[hi], tt = Math.min(ft, sd1.T), P = Q.posAt(hi, tt), dn = tt >= sd1.T, x = SX + P.x * MU, y = P.y * MU * .9; hero.position.set(x, y, Math.max(zf(x, y) + .04, P.z * MU)); hero.rotation.set(.25, .12, dn ? 1.1 : -(Q.spin(hi) || .6) * tt); for (let k2 = 0; k2 < 240; k2++) { const u = k2 / 240 * sd1.T; if (u > tt) break; const p2 = Q.posAt(hi, u), a = (Q.spin(hi) || 0) * u; way.at(wn++, SX + p2.x * MU + .035 * Math.cos(a), p2.y * MU * .9 + .035 * Math.sin(a), Math.max(.03, p2.z * MU)); } } way.done(wn);
      };
    }, { id: 'mead', focus: [0, 0, .5], radius: 4.6, light: [.05, -.14, .99], env: .7, key: 2.6, keyColour: '#FFE0B0', frame: [[-2.75, -1.35, -.10], [2.98, .6, 1.90]], frameN: [[-2.55, -1.35, -.1], [2.94, .6, 1.8]], view: { theta: -PI / 2 + .01, phi: .17 } });
    G.draw(g, S, sc, {}); if (!held) ring(g, S, [RPX, RPY, RPZ - .34 * S.pull], 'rope', { r: 13 }); const wx = WX(p.wing); const inAir = S.hero >= 0 && S.shaken && S.fallT < D.seeds[S.hero].T; if (kd === 'maple' && !asking1(S) && !inAir) ring(g, S, [wx, -1.15, WZ], 'wing'); let heroAt = null; if (S.hero >= 0 && S.shaken && S.years < .8 && !held) { const q = D.posAt(S.hero, Math.min(S.fallT, D.seeds[S.hero].T)); heroAt = [SX + q.x * MU, q.y * MU * .9, Math.max(.06, q.z * MU)]; }
    tags(g, S, [!held && !S.shaken ? { at: [RPX, RPY, RPZ - .34 * S.pull], r: 13, text: 'pull to shake the tree', side: 'r', colour: '#FFE2A0' } : null, heroAt ? { at: heroAt, text: 'follow this seed', side: 't', colour: '#FFE27A' } : null, D.away > 0 && S.fallT > D.longest * .5 && !held ? { at: [SX + 33 * MU, -.2, .35], text: f0(D.away) + ' seeds went further →', side: 't' } : null, inAir && !held ? { at: [STX - .05, -1.12, .58 + 1.10 * clamp(D.posAt(S.hero, S.fallT).z / Math.max(1, D.seeds[S.hero].z0), 0, 1)], r: 40, text: nar ? 'close up' : 'the same seed, close up', side: 'l', colour: '#FFE27A' } : kd === 'maple' ? { at: [wx, -1.15, 1.02], r: 12, text: p.wing > .98 ? 'whole wing' : f0(p.wing * 100) + ' % of the wing', side: 't', colour: '#FFE2A0' } : null, S.years > .2 && !nar ? { at: [SX - .35, -.45, .04], text: 'deep shade', sub: 'reaches ' + f0(p.shade) + ' m', side: 'l' } : null, S.years > 2 && S.far && S.far[0] < PEGS ? { at: [SX + S.far[0] * MU, S.far[1] * MU * .9, .52], text: 'young trees', sub: nar ? null : 'half stand beyond ' + f0(S.median) + ' m', side: 't', colour: GOOD } : null, p.wind > 0 && !nar ? { at: [SX + .4, 0, p.tree * MU * 1.05], text: 'wind ' + f1(p.wind) + ' m/s', side: 't' } : null]);
    K0.header(g, seedLine(S, held), S.Dname + ' · tree ' + f0(p.tree) + ' m tall · seeds, birds, young trees and pegs drawn too large');
  }

  /* ============================================================
     GRAPHS
     ============================================================ */
  function waiting(g, words) { const c = g.ctx; c.clearRect(0, 0, g.w, g.h); c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#A9B6D3'; c.font = '500 13px "IBM Plex Sans",sans-serif'; c.fillText(words || 'This graph appears with your result.', g.w / 2, g.h / 2, g.w - 20); c.restore(); }
  const late = S => { const A = A3(), a = A ? A.asked(S) : 'off'; return a === 'ask' || a === 'run' || (A && A.stepped(S)); };
  const CA = '#FFB98A', CB = '#8FC8FF';
  function plot1(S, g) {
    const p = S.p, K = kit();
    if (p.setup === 'courtship') { const R = S.R, n = Math.floor(S.day), C = ['#FFD36B', '#C9D4EA', '#8FC8FF'], N = ['yours, ' + p.tail + ' cm', p.nb1 + ' cm', p.nb2 + ' cm'], Kk = K.plotKey(g, N.map((t, i) => ({ c: C[i], label: t }))), ym = Math.max(3, ...R.nests.map(q => q[44])) + 1, P = g.Plot({ xmin: 0, xmax: 45, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'day of the season', ylabel: 'nests in his patch', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => R.nests.forEach((q, i) => P.line(q.slice(0, n + 1).map((v, d) => [d, v]), C[i], 2.4))); Kk.draw(P); return; }
    if (p.setup === 'care') { const d = clamp(S.dayN - 13, 0, 19), Kk = K.plotKey(g, [{ c: CA, label: 'a chick in box A' }, { c: CB, label: 'a chick in box B' }]), P = g.Plot({ xmin: 0, xmax: 20, ymin: 0, ymax: 22, pad: { t: Kk.t }, xlabel: 'days since they hatched', ylabel: 'grams', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.hline(18, 'rgba(255,214,107,.55)', [4, 3]); P.tag(0.4, 18, 'ready for winter', '#FFD66B', 'left', -8); S.box.forEach((B, b) => { const o = []; for (let k = 0; k <= d; k++) if (B.D[k].n) o.push([k, B.D[k].mean]); if (S.phase !== 'start' && S.phase !== 'eggs') P.line(o, b ? CB : CA, 2.6); }); }); Kk.draw(P); return; }
    if (p.setup === 'flower') { const T = S.tube, Kk = K.plotKey(g, [{ c: '#FFE27A', label: 'one line for each tube' }]), P = g.Plot({ xmin: 0, xmax: 96, ymin: 0, ymax: 130, pad: { t: Kk.t }, xlabel: 'hours since the pollen landed', ylabel: 'mm down the pillar', xticks: [0, 24, 48, 72, 96], xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.hline(95, 'rgba(124,240,176,.55)', [4, 3]); P.tag(2, 95, 'the first ovules', '#7CF0B0', 'left', -8); T.grains.slice(0, 24).forEach((q, i) => { if (!q.sprouted) return; const o = []; for (let h = 0; h <= S.hours; h += 2) o.push([h, T.length(h, i)]); P.line(o, 'rgba(255,226,122,.75)', 1.3); }); }); Kk.draw(P); return; }
    if (p.setup === 'pollinate') { const H = S.hist, Kk = K.plotKey(g, [{ c: '#A9C0FF', label: 'under the net' }, { c: '#7CF0B0', label: 'in the open' }]), P = g.Plot({ xmin: 0, xmax: 8, ymin: 0, ymax: 105, pad: { t: Kk.t }, xlabel: 'hours of the day', ylabel: 'seeds begun, each flower head', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { if (p.net > .02) P.line(H.map(q => [q[0], q[1]]), '#A9C0FF', 2.4); if (p.net < .98) P.line(H.map(q => [q[0], q[2]]), '#7CF0B0', 2.4); }); Kk.draw(P); return; }
    const D = S.D, w = 2, mx = 40, h = M.histogram(D.seeds.filter(s => S.fallT >= s.T).map(s => s.dist), w, mx), Kk = K.plotKey(g, [{ c: '#E2B36A', label: 'seeds on the ground' }]), P = g.Plot({ xmin: 0, xmax: mx, ymin: 0, ymax: Math.max(20, ...h) * 1.15, pad: { t: Kk.t }, xlabel: 'metres from the trunk', ylabel: 'seeds', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { for (let i = 0; i < mx / w; i++) P.bar((i + .5) * w, h[i] || 0, w * .42, 0, '#E2B36A'); P.vline(p.shade, 'rgba(120,150,90,.9)', [4, 3]); P.tag(p.shade, Math.max(20, ...h) * 1.05, 'edge of the shade', '#B9D08A', 'left', 0); }); Kk.draw(P);
  }
  const C2 = {}, keep = (k, f) => { if (!C2[k]) { const ks = Object.keys(C2); if (ks.length > 30) delete C2[ks[0]]; C2[k] = f(); } return C2[k]; };
  function plot2(S, g) {
    const p = S.p, K = kit(); if (late(S)) { waiting(g); return; }
    if (p.setup === 'courtship') { const c = keep('t' + [p.kites, p.visits, p.grass, p.nb1, p.nb2].join(), () => { const o = []; for (let t = 10; t <= 100; t += 15) o.push([t, M.expected(Object.assign(courtP(p), { tail: t })).twoSeasons[0]]); return o; }), Kk = K.plotKey(g, [{ c: '#FFD36B', label: 'nests over two seasons, on average' }, { c: '#FFFFFF', dot: true, label: 'your male' }]), P = g.Plot({ xmin: 10, xmax: 100, ymin: 0, ymax: Math.max(3, ...c.map(q => q[1])) * 1.15, pad: { t: Kk.t }, xlabel: 'length of the tail, cm', ylabel: 'nests', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.line(c, '#FFD36B', 2.6); P.vline(50, 'rgba(201,212,234,.4)', [3, 3]); P.tag(50, .3, 'as nature made it', '#C9D4EA', 'left', 0); P.dot(p.tail, S.E.twoSeasons[0], 6, '#FFFFFF', '#0B0F18'); }); Kk.draw(P); return; }
    if (p.setup === 'care') { const cv = b => { const q = careP(p, b); return keep('c' + b + [q.food, q.parents, q.lining, q.night].join(), () => M.clutchCurve(q)); }, a = cv(0), b = cv(1), Kk = K.plotKey(g, [{ c: CA, label: 'like box A' }, { c: CB, label: 'like box B' }]), P = g.Plot({ xmin: 1, xmax: 15, ymin: 0, ymax: Math.max(1, ...a.map(q => q[1]), ...b.map(q => q[1])) * 1.2 * 10, pad: { t: Kk.t }, xlabel: 'eggs in the nest', ylabel: 'alive next spring, from 10 nests', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.line(b.map(q => [q[0], q[1] * 10]), CB, 2.6); P.line(a.map(q => [q[0], q[1] * 10]), CA, 2.6, a.every((q, i) => q[1] === b[i][1]) ? [5, 4] : null); P.dot(p.eA, a[p.eA - 1][1] * 10, 6, CA, '#FFFFFF'); P.dot(p.eB, b[p.eB - 1][1] * 10, 6, CB, '#FFFFFF'); }); Kk.draw(P); return; }
    if (p.setup === 'flower') { const c = keep('f' + p.where + p.pollen + p.noTip, () => [0, 2, 5, 10, 15, 20, 30, 40, 50, 60].map(n => [n, Math.min(18, M.tube(Object.assign(tubeP(p), { grains: n })).ovuleArrive.slice(0, 18).filter(a => a !== null && a !== undefined && a < 96).length)])), Kk = K.plotKey(g, [{ c: '#7CF0B0', label: 'seeds begun after 4 days, of 18 on show' }]), P = g.Plot({ xmin: 0, xmax: 60, ymin: 0, ymax: 20, pad: { t: Kk.t }, xlabel: 'grains on the brush', ylabel: 'seeds', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.line(c, '#7CF0B0', 2.6); P.dot(p.grains, S.arr.filter(a => a < 96).length * (S.tube.nSprouted ? 1 : 0), 6, '#FFFFFF', '#0B0F18'); }); Kk.draw(P); return; }
    if (p.setup === 'pollinate') { const c = keep('b' + [p.net, p.loyal, p.plant, p.breeze, p.planting].join(), () => [0, 5, 10, 20, 30, 40].map(b => { const m = M.meadowMean(Object.assign(bedP(p), { bees: b })); return [b, m.under, m.open]; })), Kk = K.plotKey(g, [{ c: '#A9C0FF', label: 'under the net' }, { c: '#7CF0B0', label: 'in the open' }]), P = g.Plot({ xmin: 0, xmax: 40, ymin: 0, ymax: 105, pad: { t: Kk.t }, xlabel: 'bees', ylabel: 'seeds in each flower head', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { if (c[0][1] !== null) P.line(c.map(q => [q[0], q[1]]), '#A9C0FF', 2.4); if (c[0][2] !== null) P.line(c.map(q => [q[0], q[2]]), '#7CF0B0', 2.4); if (p.net > .02) P.dot(p.bees, S.trayN[0], 5, '#A9C0FF', '#FFFFFF'); if (p.net < .98) P.dot(p.bees, S.trayN[1], 5, '#7CF0B0', '#FFFFFF'); }); Kk.draw(P); return; }
    const y = M.histogram(S.yd, 2, 40), ym = Math.max(1, S.yd.length), Kk = K.plotKey(g, [{ c: '#FFE9A8', label: 'light on the ground' }, { c: '#7CF0B0', label: 'young trees after 5 years, each 2 m' }]), P = g.Plot({ xmin: 0, xmax: 40, ymin: 0, ymax: 105, pad: { t: Kk.t }, xlabel: 'metres from the trunk', ylabel: '% of full light · % of the trees', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { for (let i = 0; i < 20; i++) if (S.years >= 5) P.bar(i * 2 + 1, (y[i] || 0) / ym * 100, .8, 0, '#7CF0B0'); const o = []; for (let d = 0; d <= 40; d += .5) o.push([d, S.D.lightAt(d) * 100]); P.line(o, '#FFE9A8', 2.4); }); Kk.draw(P);
  }

  /* ============================================================
     READOUTS AND WORDS
     ============================================================ */
  function readouts(S) {
    const p = S.p, held = A3() && window.__R ? A3().held(S) : false, q = (label, value, unit, hint, flag) => held ? { label, value: '?', unit: '', hint: '' } : { label, value, unit, hint, flag };
    if (p.setup === 'courtship') return [{ label: 'Day of the season', value: f0(S.day), unit: 'of 45' }, { label: 'His tail', value: f0(S.fit), unit: 'cm', hint: S.fit > 50.5 ? f0(S.fit - 50) + ' cm glued on' : S.fit < 49.5 ? f0(50 - S.fit) + ' cm cut off' : 'as nature made it' }, q('Nests in his patch', String(S.nests[1]), '', 'this season', 'accent'), q('In ten seasons', S.more >= 1 ? S.rows[1] + ' and ' + S.rows[0] : '—', '', S.more >= 1 ? 'new tail, and his own' : 'when this season ends'), q('He can be seen from', f0(M.seenFrom(S.fit, p.grass)), 'm', 'by females and kites')];
    if (p.setup === 'care') { const [a, b] = S.box, D = [a.day(S.dayN), b.day(S.dayN)], ch = S.phase === 'chicks', e = S.phase === 'spring'; return [{ label: 'Time', value: { start: 'day 0', eggs: 'day ' + f0(S.dayN), chicks: f0(S.dayN - 13), winter: 'winter', spring: 'spring' }[S.phase], unit: S.phase === 'chicks' ? 'days old' : '', hint: { start: 'eggs laid', eggs: 'eggs kept warm', chicks: 'the chicks are fed', winter: 'their first', spring: 'one year later' }[S.phase] }, q('Food for one chick, A and B', ch ? f0(D[0].per) + ' and ' + f0(D[1].per) : '—', ch ? 'caterpillars a day' : ''), q('One chick weighs, A and B', ch ? D.map(q => q.n ? f1(q.mean) : '—').join(' and ') : S.phase === 'start' || S.phase === 'eggs' ? '—' : [a, b].map(q => q.fledged ? f1(q.fledgeMass) : '—').join(' and '), 'g', '', 'accent'), q('Left the nest, A and B', S.phase === 'winter' || e ? a.fledged + ' and ' + b.fledged : '—', ''), q('Alive next spring', e ? a.spring + ' and ' + b.spring : '—', e ? 'from 10 nests' : '', '', 'accent')]; }
    if (p.setup === 'flower') { const T = S.tube, L = S.landed ? Math.max(0, ...T.grains.map((x, i) => T.length(S.hours, i))) : 0; return [{ label: 'Time', value: f0(S.hours), unit: 'hours' }, q('Grains that sprouted', S.hours > 4 ? String(T.nSprouted) : '—', S.hours > 4 ? 'of ' + f0(p.grains) : ''), q('Longest tube', f0(L), 'mm', L > 1 ? 'about ' + (Math.round(L / .098 / 50) * 50).toLocaleString('en-US') + ' times the grain' : '', 'accent'), q('Seeds begun', String(S.seeds), 'of 18 on show', '', 'accent')]; }
    if (p.setup === 'pollinate') return [{ label: 'Time of day', value: S.clock, unit: '' }, { label: 'Bees at work', value: String(S.night > .1 ? 0 : p.bees), unit: '', hint: p.plant === 'grass' ? 'one kind of grass' : 'two kinds, planted ' + (p.planting === 'clumps' ? 'in clumps' : 'mixed') }, q(loyalAsk(p) ? 'Seeds, if bees were loyal' : 'Seeds under the net', S.trayOpen && loyalAsk(p) ? sd(loyalMean(p)) : S.trayOpen && p.net > .02 ? sd(S.trayN[0]) : '—', '', S.trayOpen ? 'in each flower head' : 'counted in autumn', 'accent'), q('Seeds in the open', S.trayOpen && p.net < .98 ? sd(S.trayN[1]) : '—', '', S.trayOpen ? 'in each flower head' : 'counted in autumn', 'accent'), { label: 'Wind', value: f1(p.breeze), unit: 'm/s' }];
    const D = S.D, dn = S.fallT >= D.longest; return [{ label: 'A seed falls', value: f1(D.mean), unit: 'm a second', hint: f1(p.tree / D.mean) + ' s to the ground' }, q('Half the seeds within', dn ? f0(D.median) : '—', dn ? 'm' : '', 'of the trunk'), q('Light under the tree', f0(D.lightAt(2) * 100), '% of full', 'at 25 m: ' + f0(D.lightAt(25) * 100) + ' %'), q('Years gone', f0(S.years), ''), q('Young trees', S.years >= 5 ? String(S.yd.length) : '—', S.years >= 5 ? 'of 400 seeds' : '', S.years >= 5 && S.yd.length ? 'half beyond ' + f0(S.median) + ' m' : '', 'accent')];
  }
  const PLAIN = {
    courtship: 'nests in his patch = females who see him × how often they choose him, for as long as he lives.',
    care: 'food for one chick = food the parents can bring ÷ number of chicks.',
    flower: 'pollen on the sticky tip → a tube grows down inside the pillar → it joins an ovule → a seed begins.',
    pollinate: 'seeds = pollen that arrives from another plant of the same kind. Something has to carry it.',
    seeds: 'how far a seed goes = how fast the wind blows × how long the seed stays in the air.' };
  /* the numbers in the equation wait for the result */
  const GENERAL = { care: 'share = food ÷ chicks', flower: 'time = length ÷ speed', seeds: 'distance ≈ wind × height ÷ falling speed' };
  function equation(S) { return late(S) && GENERAL[S.p.setup] ? GENERAL[S.p.setup] : equationNow(S); }
  function equationNow(S) {
    const p = S.p;
    if (p.setup === 'courtship') return 'distance he is seen from ∝ √(tail above the grass) → chance of being chosen; chance of being caught grows with it too';
    if (p.setup === 'care') { const D = [S.box[0].day(S.dayN), S.box[1].day(S.dayN)]; return 'share = food ÷ chicks: A ' + f0(D[0].per * D[0].n) + ' ÷ ' + D[0].n + ' = ' + f1(D[0].per) + ', B ' + f0(D[1].per * D[1].n) + ' ÷ ' + D[1].n + ' = ' + f1(D[1].per); }
    if (p.setup === 'flower') return 'time = length ÷ speed ≈ 90 mm ÷ 2.4 mm an hour ≈ 38 hours';
    if (p.setup === 'pollinate') return 'seeds = 100 × (1 − e<sup>−grains from other plants ÷ 300</sup>)';
    return 'distance ≈ wind × height ÷ falling speed = ' + f1(p.wind) + ' × ' + f0(p.tree) + ' ÷ ' + f1(S.D.mean) + ' ≈ ' + f0(p.wind * p.tree / S.D.mean) + ' m from the very top';
  }
  const EQ_NOTE = S => ({
    courtship: 'Fitted to the experiment of Malte Andersson in Kenya (1982): lengthened tails won about twice as many new nests. The groups with cut and with ordinary tails did not differ clearly there. How often kites catch a male is an estimate. The planks show the average of 1,500 seasons, times ten.',
    care: 'Weights and feeding follow great tits in English woods. How strongly a chick’s weight decides its first winter is an estimate. In a very rich spring, or a mild winter, big broods do better: try it.',
    flower: 'Speeds are measured in lilies: about 2.4 mm an hour, two days to the first ovule. A real lily has some 250 ovules in six rows; 18 are shown here. In lilies the tubes creep along the lining of a canal filled with juice; in many other flowers they grow through solid tissue.',
    pollinate: 'The numbers follow white clover: about 90 seeds a head with bees and hardly any without (Dunavan; Darwin). Each landing on the stage stands for about ten real ones. How grass pollen spreads here is an estimate.',
    seeds: 'A silver maple seed falls about 1 m a second while it spins. It stops spinning when about two fifths of the wing is gone. How many seedlings live in shade is an estimate.' })[S.p.setup];

  /* ============================================================
     PREDICT FIRST
     ============================================================ */
  /* where are more seeds? foretold by the model, and once the trays are open, read from them */
  const bedKey = S => { const p = S.p; if (!S.trayOpen || p.net < .02 || p.net > .98) return M.whichSide(bedP(p)); const [u, o] = S.trayN, top = Math.max(u, o); return top < 8 ? 'neither' : Math.abs(u - o) < .15 * top ? 'same' : u > o ? 'under' : 'open'; };
  /* which box wins? judged by the very numbers the stage shows next spring; one bird more or less in ten nests is no difference */
  const aliveKey = S => { const [a, b] = [0, 1].map(i => boxOf(S.p, i).spring), d = a - b; return Math.abs(d) <= Math.max(1, .08 * Math.max(a, b)) ? 'same' : d > 0 ? 'A' : 'B'; };
  const PREDICT = {
    courtship: { ask: S => { const p = S.p, d = p.tail - 50; return 'This male’s own tail is 50 cm long. ' + (d > 0 ? 'You glue on feathers to make it ' + p.tail + ' cm.' : d < 0 ? 'You cut it to ' + p.tail + ' cm.' : 'You leave it as it is.') + (p.kites > 1 ? ' ' + p.kites + ' kites hunt over the grass.' : p.kites < 1 ? ' No kite is hunting.' : ' One kite hunts over the grass.') + (p.visits < 2 ? ' Each female looks at one male only.' : p.visits !== 4 ? ' Each female looks at ' + p.visits + ' males.' : '') + ' Will more or fewer females nest in this male’s patch than with his own tail?'; }, options: [{ v: 'more', label: 'More' }, { v: 'fewer', label: 'Fewer' }, { v: 'same', label: 'About the same' }], about: S => Object.values(courtP(S.p)).join(),
      answer: S => { const [a, b] = S.rows, d = b - a; return Math.abs(d) <= Math.max(1, .08 * Math.max(a, b)) ? 'same' : d > 0 ? 'more' : 'fewer'; }, now: S => S.p.tail === 50 ? 'Watch the season, and then the two planks.' : 'Take the gold ring and ' + (S.p.tail > 50 ? 'pull his tail out to ' : 'cut his tail back to ') + f0(S.p.tail) + ' cm. Then watch the season, and the two planks.', done: S => S.more >= 1, why: S => { const p = S.p, k = PREDICT.courtship.answer(S); return 'In ten seasons a male like this gets ' + S.rows[1] + ' nests, and with his own 50 cm ' + S.rows[0] + '. One season alone can come out the other way. ' + (p.visits < 2 ? 'Each female looks at one male only, so she has nothing to choose between.' + (k === 'fewer' ? p.tail > 50 ? ' The long tail wins him nothing, and the kites still see it.' : ' And a short tail is seen from less far off, so fewer females find him.' : k === 'more' ? p.tail > 50 ? ' But a long tail is seen from further off, so more females find him.' : ' But the kites miss a short tail too, so he lives longer.' : '') : k === 'same' && p.tail !== 50 ? 'That is hardly a difference. ' + (p.tail > 50 ? 'The long tail wins some females, but the kites see it sooner too.' : 'Fewer females see him, but fewer kites as well.') : p.tail > 50 ? (k === 'more' ? 'Females see a long tail from far off, and pick the longest they find. In the real test in Kenya long tails won about twice as many new nests.' : 'Females like it, but the kites see it too, and he is caught too soon.') : p.tail < 50 && k === 'more' ? 'Fewer females see a short tail, but the kites miss it too, and he lives on to be chosen later in the season.' : p.tail < 50 ? 'A short tail is hidden by the grass, and the females choose others. (In the real test in Kenya the long tails stood out clearly. For cut tails the difference was not clear.)' : 'His tail has not changed.'); } },
    care: { ask: S => { const p = S.p, pr = n => n > 1 ? 'two parents' : 'one parent'; return 'Box A has ' + p.eA + ' eggs and ' + pr(p.pA) + ', box B has ' + p.eB + ' eggs and ' + pr(p.pB) + '.' + (p.food < .85 ? ' It is a poor spring for caterpillars.' : p.food > 1.3 ? ' It is a rich spring for caterpillars.' : '') + (p.night < 3 ? ' Nights are freezing, and the linings are ' + p.linA + ' and ' + p.linB + ' cm thick.' : '') + ' Which box gives more birds that are still alive next spring?'; }, options: [{ v: 'A', label: 'Box A' }, { v: 'B', label: 'Box B' }, { v: 'same', label: 'About the same' }], about: S => [0, 1].map(b => Object.values(careP(S.p, b)).join()).join('|'),
      answer: S => aliveKey(S), now: 'Pull the days along the rail, through the summer and the winter, to the next spring.', done: S => S.phase === 'spring' && !S.drag, why: S => { const [a, b] = S.box, few = a.nHatched / a.eggs < b.nHatched / b.eggs ? a : b, thin = few === a ? S.p.linA < S.p.linB : S.p.linB < S.p.linA; return 'From ten nests like A, ' + a.spring + (a.spring === 1 ? ' bird lives' : ' birds live') + ' to spring; from ten like B, ' + b.spring + '. ' + (aliveKey(S) === 'same' ? (Math.max(a.spring, b.spring) < 4 ? 'In neither box did the chicks get enough warmth and food.' : a.eggs === b.eggs ? (S.p.pA === S.p.pB && S.p.linA === S.p.linB ? 'Nothing was different, so nothing came out different.' : 'What was different did not matter much in this spring.') : 'The bigger brood had more chicks, but each of them got less and left thinner. The two effects cancel.') : S.p.pA !== S.p.pB && S.p.eA === S.p.eB && (S.p.pA < S.p.pB) === (a.spring < b.spring) ? 'One parent brings little more than half as much food, so its chicks leave thin, and thin birds seldom live through winter.' : thin && Math.abs(a.nHatched / Math.max(1, a.eggs) - b.nHatched / Math.max(1, b.eggs)) > .3 ? 'In the box with the thin lining the eggs got too cold at night: ' + (Math.min(a.nHatched, b.nHatched) ? 'only ' + Math.min(a.nHatched, b.nHatched) : 'none') + ' hatched.' : a.eggs !== b.eggs && a.spring !== b.spring && (b.spring > a.spring) === (b.eggs > a.eggs) ? 'This time there was enough to eat for every beak. The chicks of the big brood left at ' + f1((b.eggs > a.eggs ? b : a).fledgeMass) + ' g, heavy enough for the winter, and there were more of them.': Math.abs(a.fledgeMass - b.fledgeMass) > .7 ? 'Parents can bring only so much. Shared among more beaks, each chick leaves thinner, and thin birds seldom live through winter.' : a.fledged === b.fledged ? 'Both sent out equally strong young.' : 'The chicks were equally heavy, so numbers decided it.'); } },
    flower: { ask: S => { const p = S.p; const off = [p.noPetals && 'petals', p.noStamens && 'pollen makers'].filter(Boolean).join(' and '); return (off ? 'This lily has lost its ' + off + '. ' : '') + 'You brush ' + f0(p.grains) + ' grains of pollen from ' + (p.pollen === 'same' ? 'another lily' : 'a different kind of plant') + ' on ' + (p.noTip && p.where === 'tip' ? 'the place where the sticky tip was cut off' : partSay(p.where)) + '. The ovules, the seeds-to-be, wait 10 cm below. How will the pollen’s part get down to the ovules?'; }, options: [{ v: 'fall', label: 'It falls down a canal inside' }, { v: 'tube', label: 'It grows a tube down' }, { v: 'bee', label: 'A bee carries it down' }, { v: 'none', label: 'It cannot: no seed forms' }], about: S => Object.values(tubeP(S.p)).join(), answer: S => M.tubeOrNone(tubeP(S.p)), now: S => 'The flower is cut open now. Carry the brush to ' + partSay(S.p.where) + ', and follow the grains.', done: S => S.landed && (S.tube.nSprouted ? S.seeds > 0 : S.hours > 12), why: S => S.tube.nSprouted ? 'A narrow canal does run down the pillar of a lily, but it is full of thick juice, and no grain falls through. ' + (S.tube.nSprouted < S.p.grains ? S.tube.nSprouted + ' of the ' + f0(S.p.grains) + ' grains sprouted. ' : '') + 'Each one that sprouts grows its own tube down the wall of the canal, about a thousand times as long as itself, to one ovule.' : S.p.grains < 1 ? 'No pollen came, so nothing can grow.' : !S.tube.sticks ? 'Only the sticky tip holds pollen and wets it.' : S.p.pollen === 'other' ? 'The tip wakes only pollen of its own kind.' : S.p.noTip ? 'Without the sticky tip pollen cannot sprout.' : 'None of these few grains sprouted. In a lily only about half of them do.' },
    pollinate: { ask: S => { const p = S.p; if (loyalAsk(p)) return 'White and red clover grow in this bed, and there is no net. ' + (p.bees > 1 ? 'The ' + p.bees + ' bees fly' : 'One bee flies') + ' from any flower to any other. Most real honeybees keep to one kind of flower on a trip. Will the flowers here make more or fewer seeds than with such loyal bees?'; return (p.plant === 'bee' ? 'This bed is white and red clover, flowers that bees visit.' : p.plant === 'grass' ? 'This bed is a wild grass.' : 'White clover and a wild grass grow side by side.') + ' The net keeps bees out of ' + f0(p.net * 100) + ' % of the bed; wind and rain pass through it. ' + (p.bees ? p.bees + ' bees and a wind of ' + f1(p.breeze) + ' m/s visit the bed.' : 'There is no bee anywhere today.') + ' In autumn, where will the flower heads hold more seeds?'; }, options: S => loyalAsk(S.p) ? [{ v: 'more', label: 'More' }, { v: 'fewer', label: 'Fewer' }, { v: 'equal', label: 'About the same' }] : [{ v: 'under', label: 'Under the net' }, { v: 'open', label: 'In the open' }, { v: 'same', label: 'The same, and plenty' }, { v: 'neither', label: 'Hardly any on either side' }], about: S => Object.values(bedP(S.p)).join(),
      answer: S => loyalAsk(S.p) ? loyalKey(S.p) : bedKey(S), now: S => (S.p.net > .04 ? 'Pull the net over the bed. ' : '') + 'Then the day goes by, and at dusk the lamp shows every speck of pollen.', done: S => S.trayOpen && S.autumn >= 1, why: S => { const p = S.p; return loyalAsk(p) ? 'Over many days these bees give ' + f0(M.meadowMean(bedP(p)).open) + ' seeds a head, and loyal bees ' + f0(loyalMean(p)) + '. Pollen starts a seed only on a flower of its own kind. A bee that mixes flowers leaves much of it on the wrong one.' : p.plant === 'grass' ? (p.breeze < .3 ? 'With no wind, nothing moves grass pollen.' : bedKey(S) === 'neither' ? 'Grass pollen travels only on the wind, and so weak a wind carries little of it.' : 'Grass pollen is light and dry. The wind carries it straight through the net.') : p.plant === 'mixed' && (p.bees < 1 || p.breeze < .3) ? (p.bees < 1 ? 'With no bee the clover makes hardly any seed. ' : 'The clover needs bees. ') + (p.breeze < .3 ? 'With no wind the grass makes hardly any either.' : 'The grass needs only wind, and that blows through the net. The number is the average of both.') : p.plant === 'mixed' ? 'The clover needs bees, so under the net it makes hardly any seed. The grass needs only wind, and that blows through the net. The number is the average of both.' : p.bees < 1 ? 'No bee, no carrier: this pollen is too heavy and sticky for the wind.' : bedKey(S) === 'neither' ? 'Clover needs pollen from other plants, and so few bees bring hardly any.' : 'Under the net each clover keeps only its own pollen, and that does not work for this plant. In the open the bees bring pollen from other plants.'; } },
    seeds: { ask: S => { const p = S.p, w = M.whereLand(seedP(p)); return (p.seedKind === 'cherry' ? 'Thrushes eat the cherries of this tree and drop the stones as they fly. ' : p.seedKind === 'acorn' ? 'Jays carry off acorns of this oak and bury them. ' : p.wind < .3 ? 'The air is still. ' : p.wind >= 3 ? 'A wind of ' + f1(p.wind) + ' m/s is blowing. ' : '') + (w === 'close' ? 'Most seeds of this tree land close to the trunk' : w === 'far' ? 'Most seeds of this tree are carried past its shade' : 'About half the seeds of this tree land close to the trunk, the others further out') + (p.seedKind === 'maple' && p.wing < .98 ? ', with ' + f0(p.wing * 100) + ' % of the wing left' : '') + '. Five years later, where will the young trees of this tree stand?'; }, options: [{ v: 'close', label: 'Close in, near the trunk' }, { v: 'far', label: 'Further out, past the shade' }, { v: 'even', label: 'Evenly all over' }, { v: 'nowhere', label: 'Nowhere: none will live' }], about: S => Object.values(seedP(S.p)).join(),
      answer: S => S.yd.length < 1 ? 'nowhere' : M.whereYoung(seedP(S.p)) === 'nowhere' ? 'far' : M.whereYoung(seedP(S.p)), now: 'Pull the rope to shake the tree. Then five years go by.', done: S => S.years >= 5, why: S => 'Under the crown only ' + f0(S.D.lightAt(2) * 100) + ' % of the light gets through, too little for a young tree. ' + (S.yd.length ? 'The seeds that got past ' + f0(S.p.shade) + ' m came out into the light, and those are the ones that grew.' : 'No seed got far enough out to live.') }
  };

  /* ============================================================
     REGISTRATION
     ============================================================ */
  L.register({
    id: 'g6e-generation',
    grade: 6, unit: '6E', topics: ['E3'],
    subject: 'biology',
    name: 'Making the Next Generation',
    chapter: 'Regional Climate, Organisms and Heredity',
    exams: ['NGSS MS-LS1-4', 'NGSS MS-LS1-B', 'CAST'],
    weight: 'Unit anchor',
    is3D: true, bloom: false, autoplay: true,
    stepWait: 'Press Play, then use the gold ring.',
    stageHint: S => (askHeld(S) ? 'Guess first: then the gold rings are yours' : ({ courtship: 'Gold ring: make his tail longer or shorter', care: 'Gold rings: the days, and the eggs', flower: S.landed ? (S.tube.nSprouted ? 'Follow the tubes down' : 'Wait and look: does anything grow?') : 'Gold ring: carry the pollen', pollinate: 'Gold ring: slide the net over the bed', seeds: S.p.seedKind === 'maple' ? 'Gold rings: shake the tree, cut the wing' : 'Gold ring: shake the tree' })[S.p.setup]) + ' · drag to turn',
    predict: A3() ? A3().calm(PREDICT) : PREDICT,
    plain: S => PLAIN[S.p.setup],
    lede: 'Living things leave young behind in very different ways. Glue feathers on a widowbird’s tail and see <b>whom the females choose</b>. Fill two nests and find out why <b>more eggs can mean fewer birds</b>. Cut open a lily taller than you are and follow <b>one grain of pollen down</b>. Keep the bees off a flower bed. Cut the wing off a maple seed, and shake the tree.',

    params: preset({}),
    presets: [
      { name: 'Glue it on: a 75 cm tail', params: preset({}) },
      { name: 'Snip it to 25 cm', params: preset({ tail: 25 }) },
      { name: 'Three kites overhead', params: preset({ kites: 3 }) },
      { name: 'Females who see only one male', params: preset({ visits: 1 }) },
      { name: '9 eggs against 14', params: preset({ setup: 'care' }) },
      { name: 'A poor spring', params: preset({ setup: 'care', eA: 6, eB: 9, food: 0.5 }) },
      { name: 'One parent against two', params: preset({ setup: 'care', eA: 9, eB: 9, pA: 1 }) },
      { name: 'A bare nest on a frosty night', params: preset({ setup: 'care', eA: 9, eB: 9, night: -4, linA: 0 }) },
      { name: 'A spring full of caterpillars', params: preset({ setup: 'care', food: 2 }) },
      { name: 'Pollen on the sticky tip', params: preset({ setup: 'flower' }) },
      { name: 'Pollen on a petal', params: preset({ setup: 'flower', where: 'petal' }) },
      { name: 'Pollen from another kind of plant', params: preset({ setup: 'flower', pollen: 'other' }) },
      { name: 'No petals, no pollen makers', params: preset({ setup: 'flower', noPetals: true, noStamens: true }) },
      { name: 'Net over half the clover', params: preset({ setup: 'pollinate' }) },
      { name: 'Net over half the grass', params: preset({ setup: 'pollinate', plant: 'grass' }) },
      { name: 'No bees anywhere', params: preset({ setup: 'pollinate', bees: 0 }) },
      { name: 'Bees that mix their flowers', params: preset({ setup: 'pollinate', net: 0, bees: 4, loyal: 0 }) },
      { name: 'Whole wing, shake the tree', params: preset({ setup: 'seeds' }) },
      { name: 'No wing left', params: preset({ setup: 'seeds', wing: 0 }) },
      { name: 'No wind', params: preset({ setup: 'seeds', wind: 0 }) },
      { name: 'A stronger wind', params: preset({ setup: 'seeds', wind: 3 }) },
      { name: 'Cherries and thrushes', params: preset({ setup: 'seeds', seedKind: 'cherry' }) },
      { name: 'Acorns and jays', params: preset({ setup: 'seeds', seedKind: 'acorn' }) }
    ],

    controls: LIVE([
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'Your male', when: is('courtship'), items: [{ key: 'tail', label: 'Length of his tail', min: 10, max: 100, step: 5, unit: 'cm', fmt: f0 }] },
      { group: 'The grassland', when: is('courtship'), items: [
        { key: 'kites', label: 'Kites hunting', min: 0, max: 3, step: 1, unit: '', fmt: f0 },
        { key: 'visits', label: 'Males each female looks at', min: 1, max: 10, step: 1, unit: '', fmt: f0 },
        { key: 'nb1', label: 'First neighbour’s tail', min: 10, max: 100, step: 5, unit: 'cm', fmt: f0 }, { key: 'nb2', label: 'Second neighbour’s tail', min: 10, max: 100, step: 5, unit: 'cm', fmt: f0 },
        { key: 'grass', label: 'Height of the grass', min: 0, max: 1.5, step: 0.1, unit: 'm', fmt: f1 }] },
      { group: 'Time', when: is('care'), items: [{ key: 'when', label: 'The days', min: 0, max: 23.2, step: 0.2, unit: '', restructure: false, fmt: v => v < 5.5 ? 'eggs' : v < 18.5 ? 'chicks, ' + f0(19.9 * (v - 5.5) / 13) + ' days old' : v < 23 ? 'winter' : 'next spring' }] },
      { group: 'Box A', when: is('care'), items: [{ key: 'eA', label: 'Eggs', min: 1, max: 15, step: 1, unit: '', fmt: f0 }, { key: 'pA', label: 'Parents feeding', min: 1, max: 2, step: 1, unit: '', fmt: f0 }, { key: 'linA', label: 'Lining of moss and hair', min: 0, max: 6, step: 1, unit: 'cm', fmt: f0 }] },
      { group: 'Box B', when: is('care'), items: [{ key: 'eB', label: 'Eggs', min: 1, max: 15, step: 1, unit: '', fmt: f0 }, { key: 'pB', label: 'Parents feeding', min: 1, max: 2, step: 1, unit: '', fmt: f0 }, { key: 'linB', label: 'Lining of moss and hair', min: 0, max: 6, step: 1, unit: 'cm', fmt: f0 }] },
      { group: 'The wood', when: is('care'), items: [{ key: 'food', label: 'Caterpillars', min: 0.2, max: 2, step: 0.1, unit: '× an ordinary spring', fmt: f1 }, { key: 'night', label: 'Coldest nights', min: -5, max: 15, step: 1, unit: '°C', fmt: f0 }] },
      { group: 'The pollen', when: is('flower'), items: [
        { key: 'where', type: 'select', label: 'The brush touches', restructure: true, options: [{ value: 'tip', label: 'the sticky tip' }, { value: 'petal', label: 'a petal' }, { value: 'stamen', label: 'a pollen maker' }, { value: 'side', label: 'the side of the pillar' }] },
        { key: 'grains', label: 'Grains on the brush', min: 0, max: 60, step: 1, unit: '', fmt: f0 },
        { key: 'pollen', type: 'select', label: 'Pollen from', restructure: true, options: [{ value: 'same', label: 'another lily of the same kind' }, { value: 'other', label: 'a different kind of plant' }] }] },
      { group: 'Pluck parts off', when: is('flower'), items: [{ key: 'noPetals', type: 'toggle', label: 'Petals gone', restructure: true }, { key: 'noStamens', type: 'toggle', label: 'Pollen makers gone', restructure: true }, { key: 'noTip', type: 'toggle', label: 'Sticky tip gone', restructure: true }] },
      { group: 'The net', when: is('pollinate'), items: [{ key: 'net', label: 'Share of the bed under it', min: 0, max: 1, step: 0.08333333333333333, unit: '', fmt: v => f0(v * 100) + ' %' }] },
      { group: 'The bed', when: is('pollinate'), items: [
        { key: 'plant', type: 'select', label: 'Plants', restructure: true, options: [{ value: 'bee', label: 'white and red clover' }, { value: 'grass', label: 'a wild grass' }, { value: 'mixed', label: 'half and half' }] },
        { key: 'planting', type: 'select', label: 'Planted', restructure: true, when: S => S.p.plant !== 'grass', options: [{ value: 'mixed', label: 'mixed' }, { value: 'clumps', label: 'in clumps' }] },
        { key: 'bees', label: 'Bees', min: 0, max: 40, step: 1, unit: '', fmt: f0 },
        { key: 'loyal', label: 'Bees keep to one kind of flower', min: 0, max: 1, step: 0.05, unit: '', when: S => S.p.plant === 'bee', fmt: v => f0(v * 100) + ' %' },
        { key: 'breeze', label: 'Wind', min: 0, max: 10, step: 0.5, unit: 'm/s', fmt: f1 }] },
      { group: 'The seed', when: is('seeds'), items: [
        { key: 'seedKind', type: 'select', label: 'Seeds of', restructure: true, options: [{ value: 'maple', label: 'a silver maple' }, { value: 'acorn', label: 'an oak, with jays' }, { value: 'cherry', label: 'a cherry, with thrushes' }] },
        { key: 'wing', label: 'Wing left on', min: 0, max: 1, step: 0.05, unit: '', when: S => S.p.seedKind === 'maple', fmt: v => f0(v * 100) + ' %' }] },
      { group: 'The meadow', when: is('seeds'), items: [
        { key: 'wind', label: 'Wind', min: 0, max: 12, step: 0.1, unit: 'm/s', fmt: f1 }, { key: 'tree', label: 'Height of the tree', min: 3, max: 30, step: 1, unit: 'm', fmt: f0 }, { key: 'shade', label: 'Its shade reaches', min: 2, max: 12, step: 1, unit: 'm', fmt: f0 }] }
    ]),

    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ courtship: 'Nests through the season', care: 'A chick’s weight, day by day', flower: 'How far the tubes have grown', pollinate: 'Seeds through the day', seeds: 'Where the seeds landed' })[S.p.setup], draw: plot1 },
      { title: S => ({ courtship: 'Which tail does best over two seasons?', care: 'Birds alive next spring, for every number of eggs', flower: 'More pollen, more seeds', pollinate: 'More bees, more seeds', seeds: 'Light, and where the young trees stand' })[S.p.setup], draw: plot2 }
    ],
    readouts, equation, eqNote: EQ_NOTE,

    problems: [
      { source: 'NGSS MS-LS1-4 · reading evidence', params: preset({}),
        q: 'In the real experiment each group had 9 males. The males with lengthened tails had about 1.9 new nests each, and those with ordinary tails about 0.9. About how many times as many nests did the long tails win?',
        predict: { label: 'Times as many', unit: 'times', tol: 0.08 }, measure: () => 1.9 / 0.9,
        working: '1.9 ÷ 0.9 is about <b>2.1</b>. The females chose, and they chose long tails.' },
      { source: 'CAST pattern · equal shares', params: preset({ setup: 'care', eA: 7, eB: 14 }),
        q: 'Two parents bring 420 caterpillars a day. How many does each chick get in a nest of 14?',
        predict: { label: 'Caterpillars for each', unit: 'a day', tol: 0.02 }, measure: () => 420 / 14,
        working: '420 ÷ 14 = <b>30</b>. In a nest of 7 each would get 60.' },
      { source: 'CAST pattern · scale', params: preset({ setup: 'flower' }),
        q: 'A grain of lily pollen is about 0.1 mm across, and its tube must grow about 100 mm. How many times its own width is that?',
        predict: { label: 'Times its width', unit: 'times', tol: 0.02 }, measure: () => 100 / 0.1,
        working: '100 ÷ 0.1 = <b>1,000</b>. A tennis ball would have to grow a tube 65 m long.' },
      { source: 'NGSS MS-LS1-4 · comparing groups', params: preset({ setup: 'pollinate' }),
        q: 'Under a net each flower set 6 seeds. In the open each set 24. How many times as many is that?',
        predict: { label: 'Times as many', unit: 'times', tol: 0.02 }, measure: () => 24 / 6,
        working: '24 ÷ 6 = <b>4</b> times as many. The only difference was that insects could not get in.' },
      { source: 'CAST pattern · time and distance', params: preset({ setup: 'seeds' }),
        q: 'A maple seed falls 1 m each second from 15 m up. The wind blows at 4 m each second. How far from the tree does it land?',
        predict: { label: 'Distance', unit: 'm', tol: 0.02 }, measure: () => 15 / 1 * 4,
        working: 'It falls for 15 ÷ 1 = 15 s, and 15 × 4 = <b>60 m</b>. Without its wing it falls about twelve times as fast and lands only about 5 m away.' }
    ],

    walkthrough: [
      { title: 'What does the kite see?', live: true, ask: 'A long tail can be seen from far off. Who else is looking, besides the females?', reveal: 'The kite. With no kites, longer is better. With three, most long-tailed males are caught before the season ends. Real tails are a balance: long enough to be chosen, short enough to live.', params: preset({ kites: 3 }) },
      { title: 'Nine or fourteen?', live: true, ask: 'Pull the days along to “they fly”, and look at the two meters. Which chicks are ready for winter?', reveal: 'The nine. Their parents bring as much food as they can, and shared among fourteen it makes thin chicks. Few thin chicks live to spring. Most pairs of great tits in England lay eight or nine eggs. In good years bigger broods do better; in bad years they fail, and nobody knows in April what May will bring.', params: preset({ setup: 'care' }) },
      { title: 'Three wrong places', ask: 'The brush touches a petal. What will the pollen do there?', reveal: 'Nothing. Only the sticky tip holds it, wets it and lets it sprout. A petal’s work is to be seen by the bee.', params: preset({ setup: 'flower', where: 'petal' }) },
      { title: 'Do you need petals?', ask: 'All petals and pollen makers have been plucked. Can this flower still make seeds?', reveal: 'Yes, because somebody brought pollen from another flower. The tip, the pillar and the ovules do the rest. In nature, without petals, few bees would call.', params: preset({ setup: 'flower', noPetals: true, noStamens: true }) },
      { title: 'Grass does not mind', ask: 'The net keeps bees out, and this time it covers grass. Will it make a difference?', reveal: 'Hardly any. Grass pollen is light and dry, and there is a great deal of it. The wind carries it straight through the net. Grass flowers have no bright petals, because no one needs to see them.', params: preset({ setup: 'pollinate', plant: 'grass' }) },
      { title: 'Why travel?', ask: 'Most seeds land near the trunk. Is that the best place to grow up?', reveal: 'No. Under the crown it is too dark for a young maple. The few seeds that were carried past the shade become the next trees. A wing is a ticket out.', params: preset({ setup: 'seeds' }) }
    ],

    quiz: MIX([
      { q: 'Why does a male widowbird grow a tail half a metre long?', options: ['females choose males with long tails', 'it helps him fly faster', 'it keeps him warm', 'it frightens kites'], answer: 0, why: 'It makes flying harder and draws the kite’s eye. But it is seen from far off, and females choose it.' },
      { q: 'A pair of birds lays 14 eggs instead of 9. What usually happens?', options: ['fewer young live to the next spring', 'exactly five more birds live', 'the parents bring twice the food', 'all the chicks starve in a day'], answer: 0, why: 'The same food is shared among more mouths. The chicks leave thin, and thin birds seldom live through the winter.' },
      { q: 'Which part of a flower must pollen reach to make a seed?', options: ['the sticky tip (stigma)', 'a petal', 'the stalk', 'the pollen maker (anther)'], answer: 0, why: 'There the grain sprouts and grows a tube down to an ovule, a seed-to-be.' },
      { q: 'A net keeps insects out but lets wind in. Which plant will still make plenty of seeds?', options: ['a grass', 'a foxglove', 'a sunflower', 'an apple tree'], answer: 0, why: 'Grass pollen travels on the wind. The others need a carrier.' },
      { q: 'What does the wing of a maple seed do?', options: ['slows its fall, so wind carries it further', 'makes it fall faster', 'feeds the seed', 'keeps birds away'], answer: 0, why: 'It spins and falls about 1 m a second, so the wind has time to carry it out of the parent’s shade.' }
    ]),

    notes: '<p><b>Courtship.</b> Many animals show off to be chosen: by a tail, a song, a dance, a gift. What wins a mate can also draw danger.</p>' +
      '<p><b>Care.</b> Birds build nests, keep eggs warm and feed their young. Parents can only bring so much, so there is a best number of eggs.</p>' +
      '<p><b>Flowers.</b> Pollen is made in the anthers. On the stigma of the same kind of flower it grows a tube down to an ovule. The two join, and the ovule becomes a seed.</p>' +
      '<p><b>Pollination.</b> Bright, scented flowers use animals as carriers and pay them in nectar and pollen. Dull flowers with light pollen use the wind.</p>' +
      '<p><b>Dispersal.</b> Wings, parachutes, hooks, and sweet fruit take seeds away from the parent’s shade.</p>' +
      '<div class="pyq"><em>Misconception to catch</em> “The more eggs, the more young.” What counts is how many live to have young of their own. Shared too thinly, food makes many weak chicks and few grown birds.</div>'
  });

  L.models = L.models || {};
  L.models['g6e-generation'] = Object.assign({}, M, { PREDICT, preset, setup, step, BASE });
})(window.InsightLab);
