/* ===========================================================================
   8F-4 · Natural Selection: the science, with no drawing (window.G8F_M4).
   Beak depth in mm, force in newtons, rain in mm a year, time in months from June 1976 (June 1976 = 0, December 1977 = 18, January 1979 = 31).
   Everything random takes a seed and comes out the same every time. The birds and moths are made up to match published averages.

   Sources (looked up December 2026; "estimate" = ours, "fitted" = chosen so that the run of 1977 lands on the published counts):
   [D] P. R. and B. R. Grant, data files of their book on Daphne Major (Zenodo record 5016741, licence CC0). File numbers follow, as D 04-05.
   [G] P. R. Grant, "Systematics and micro-evolution", Bull. Brit. Orn. Club Centenary Suppl. 112A (1992) 97: 640 ringed birds, 97 left (15 %), selection on depth +0.60;
       average depth up about 5 %, the next generation about 4 %; no rain to speak of from March 1976 to January 1978; island 0.34 square km.
   [S] Schluter & Grant, Am. Nat. 123 (1984) 175, fig. 2: ln(hardness in kgf of the hardest seed preferred) = 3.0 ln(beak depth in mm) - 5.3, over ground finches of all sizes;
       hardness meter reads from 1 kgf; small seeds pay large birds less.
   [C] Two catches of 89 birds: summary of data set case0201 of the R package Sleuth3 (from Grant 1986). The package is under the GPL, so the single beaks are not copied here.
   [M] Cook, Grant, Saccheri & Mallet, Biol. Lett. 8 (2012) 609, table 2: moths let out near Cambridge 2002-2007, share of dark ones in the wild 2001-2007; dark ones live 91 % as well a day.
   [W] Walton & Stevens, Commun. Biol. 1 (2018) 118: how different each moth looks from lichen and from bare bark to a bird's eye; after 48 h on lichen 64 % of pale and 43 % of dark copies were left.
   [B] Grant, Abbott, Schluter, Curry & Abbott, Biol. J. Linn. Soc. 25 (1985) 1, table 2: 17 beaks measured twice; the miss works out at about 0.1 mm a reading.
   =========================================================================== */
(function () {
  "use strict";
  const exp = Math.exp, log = Math.log, sqrt = Math.sqrt, abs = Math.abs, round = Math.round, floor = Math.floor;
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x, num = (x, d) => (x === undefined || x === null || !isFinite(+x) ? d : +x), whole = (x, d, a, b) => clamp(round(num(x, d)), a, b);
  const mean = (a) => { if (!a.length) return null; let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s / a.length; };
  const spreadOf = (a) => { if (a.length < 2) return 0; const m = mean(a); let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m); return sqrt(s / (a.length - 1)); };
  const r1 = (x) => round(x * 10) / 10, depths = (b) => b.map((q) => q.depth);
  function rng(seed) {                                                 // mulberry32
    let s = ((num(seed, 1) | 0) * 2654435761 + 1013904223) | 0;
    return function () { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const bell = (r) => sqrt(-2 * log(1 - r())) * Math.cos(2 * Math.PI * r());
  function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // the value below which a share p of a bell curve lies (Acklam's formula)
  function bellAt(p) {
    const A = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239], B = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572],
      C = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], D = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
    const tail = (q) => (((((C[0] * q + C[1]) * q + C[2]) * q + C[3]) * q + C[4]) * q + C[5]) / ((((D[0] * q + D[1]) * q + D[2]) * q + D[3]) * q + 1);
    if (p < 0.02425) return tail(sqrt(-2 * log(p))); if (p > 0.97575) return -tail(sqrt(-2 * log(1 - p)));
    const q = p - 0.5, t = q * q; return (((((A[0] * t + A[1]) * t + A[2]) * t + A[3]) * t + A[4]) * t + A[5]) * q / (((((B[0] * t + B[1]) * t + B[2]) * t + B[3]) * t + B[4]) * t + 1);
  }
  // n numbers of a bell curve with average 0 and spread 1 exactly, in mixed order
  function fairBell(n, r) {
    if (n < 2) return n === 1 ? [0] : []; const a = []; let s = 0; for (let i = 0; i < n; i++) { a.push(bellAt((i + 0.5) / n)); s += a[i] * a[i]; } const k = 1 / sqrt(s / (n - 1));
    for (let i = 0; i < n; i++) a[i] *= k; return shuffle(a, r);
  }

  /* ---------------------------------------------------------------- the published numbers */
  const DATA = {
    // D 04-05: birds on the island, seeds left, "size-hardness" of the seeds left. The unit of the seed column is not in the file: show it as a count of its own, or as a share of June 1976
    drought: [
      { when: "June 1976", month: 0, birds: 1200, seeds: 12.5, hardness: 3.8 }, { when: "December 1976", month: 6, birds: 850, seeds: 8.3, hardness: 5.7 }, { when: "March 1977", month: 9, birds: 625, seeds: 7.9, hardness: 6.3 },
      { when: "June 1977", month: 12, birds: 400, seeds: 6.4, hardness: 6.2 }, { when: "December 1977", month: 18, birds: 180, seeds: 2.5, hardness: 6.0 }, { when: "March 1978", month: 21, birds: null, seeds: 3.0, hardness: 4.4 },
      { when: "June 1978", month: 24, birds: 380, seeds: 3.6, hardness: 4.35 }, { when: "January 1979", month: 31, birds: 225, seeds: null, hardness: null },
    ],
    // D 04-06: ringed birds still alive, and the average beak depth of those same birds. Nobody is added: this is one group followed through
    ringed: [
      { when: "June 1976", month: 0, n: 640, depth: 9.418 }, { when: "December 1976", month: 6, n: 442, depth: 9.483 }, { when: "March 1977", month: 9, n: 327, depth: 9.512 }, { when: "June 1977", month: 12, n: 194, depth: 9.727 },
      { when: "December 1977", month: 18, n: 97, depth: 9.929 }, { when: "March 1978", month: 21, n: 85, depth: 9.964 }, { when: "June 1978", month: 24, n: 68, depth: 10.025 }, { when: "January 1979", month: 31, n: 61, depth: 10.044 },
    ],
    spread: 0.835,                                                     // mm: the standard error of each average in D 04-06 times the root of n (0.82 to 0.84)
    rain: { 1973: 150, 1974: 35, 1975: 320, 1976: 135, 1977: 24, 1978: 137, 1979: 69, 1980: 53, 1981: 73, 1982: 51, 1983: 1359, 1984: 53, 1985: 4, 1986: 49, 1987: 622 },                          // D 04-12, mm
    seedYears: [{ year: 1976, small: 700, large: 850 }, { year: 1977, small: 100, large: 900 }, { year: 1978, small: 250, large: 500 }, { year: 1983, small: 300, large: 100 }, { year: 1984, small: 1800, large: 300 }, { year: 1985, small: 2200, large: 300 }],       // D 04-13; no unit in the file
    catches: { 1976: { n: 89, mean: 9.47, spread: 1.04, min: 6.2, max: 11.7 }, 1978: { n: 89, mean: 10.14, spread: 0.91, min: 7.1, max: 11.7 }, beaks: null },                                 // [C]: two catches of different birds
    selection: { "1976-77": 0.63, "1984-86": -0.16 },                  // D 04-14: move of the average of those that lived, in spreads
    likeness: { slope: 0.72, families: 413, parents: 9.485, young: 9.305 },                              // D 03-03: young against the average of both parents; worked out by us from the 413 rows
    moths: {                                                           // [M] table 2; the dark share is of moths caught wild at Madingley
      years: [{ year: 2001, darkWild: 0.12 }, { year: 2002, darkWild: 0.10, pale: 706, dark: 101, paleEaten: 162, darkEaten: 31 }, { year: 2003, darkWild: 0.06, pale: 731, dark: 82, paleEaten: 204, darkEaten: 24 },
        { year: 2004, darkWild: 0.07, pale: 751, dark: 53, paleEaten: 128, darkEaten: 17 }, { year: 2005, darkWild: 0.04, pale: 763, dark: 58, paleEaten: 166, darkEaten: 18 },
        { year: 2006, darkWild: 0.02, pale: 774, dark: 34, paleEaten: 145, darkEaten: 6 }, { year: 2007, darkWild: 0.01, pale: 797, dark: 14, paleEaten: 158, darkEaten: 4 }],
      all: { pale: 4522, paleEaten: 963, dark: 342, darkEaten: 100, letOut: 4864 },
    },
  };

  /* ---------------------------------------------------------------- one rule for beaks and seeds
     Hardness 0..1 is a push of 10 N (the softest the seed meter can feel, 1 kgf [S]) up to 74 N. The push a beak can give is the line of [S]: it was drawn through
     kinds of finch, and we use it for single birds (estimate). The chance to live on such seeds has two sides: a beak too shallow cannot crack hard seeds;
     a deep beak is slow on very small soft ones. The steps (0.704 and 1.25 mm) are fitted: the first to the drought of 1977,
     the second to the years after the great rains, when the average fell by 0.16 of a spread [D 04-14] and 64 % were lost [G]. */
  const USUAL = 9.42, WIDE = DATA.spread, LIKE = DATA.likeness.slope;
  const force = (depth) => 9.80665 * exp(3 * log(Math.max(num(depth, USUAL), 0.1)) - 5.3);                // N, from kgf [S]
  const needs = (hardness) => 10 + 64.3 * clamp(num(hardness, 0.5), 0, 1);                                // N
  const half = (h) => Math.cbrt((10 + 64.3 * h) / (9.80665 * exp(-5.3)));                                 // mm: the beak that can just give this push
  function lives(d, h) { return 1 / ((1 + exp((half(h) - d) / 0.704)) * (1 + exp((d - 8.6 - 25 * h) / 1.25))); }
  function gaugeOpens(depth, hardness, matter) {
    const h = clamp(num(hardness, 0.5), 0, 1), m = clamp(num(matter, 1), 0, 1), usual = lives(USUAL, h);
    return usual + m * (lives(clamp(num(depth, USUAL), 0, 40), h) - usual);
  }

  /* ---------------------------------------------------------------- 1 · bench: what a change needs
     One set of birds lives, pairs and is replaced by its young. A young bird = average of all + likeness x (its parents' average - average of all) + its own difference.
     The own differences add up to nothing in each brood year, so with likeness 0 the average cannot wander: the luck shown is the luck of who lives. */
  const MOST = 20;                                                     // young one pair can raise in a generation (estimate): too few pairs, fewer birds
  function flock(n, avg, spread, r, id0) { const z = fairBell(n, r), sex = shuffle(z.map((_, i) => i % 2 ? "m" : "f"), r); return z.map((q, i) => ({ id: id0 + i, depth: Math.max(1, avg + spread * q), sex: sex[i], from: null })); }
  const bench = {
    start(p) {
      p = p || {}; const n = whole(p.n, 200, 0, 1000), avg = clamp(num(p.mean, USUAL), 4, 16), spread = clamp(num(p.spread, 1), 0, 2), seed = num(p.seed, 1);
      return { gen: 0, n, spread, seed, nextId: n, birds: flock(n, avg, spread, rng(seed), 0) };
    },
    next(state, p) {
      p = p || {}; const h = clamp(num(p.hardness, 0.7), 0, 1), m = clamp(num(p.matter, 1), 0, 1), L = clamp(num(p.likeness, LIKE), 0, 1), all = state.birds, n = all.length, r = rng(state.seed * 131 + state.gen * 7 + 17);
      const birds = all.map((b) => { const chance = gaugeOpens(b.depth, h, m); return { id: b.id, depth: b.depth, sex: b.sex, from: b.from, chance, lives: r() < chance, mate: null }; });
      const he = shuffle(birds.filter((b) => b.lives && b.sex === "m"), r), she = shuffle(birds.filter((b) => b.lives && b.sex === "f"), r), pairs = Math.min(he.length, she.length), bred = [];
      for (let i = 0; i < pairs; i++) { he[i].mate = she[i].id; she[i].mate = he[i].id; bred.push(he[i], she[i]); }
      const avgAll = mean(depths(birds)), avgBred = mean(depths(bred)), left = he.length + she.length, wide = spreadOf(depths(birds)), count = Math.min(state.n, pairs * MOST);
      const own = fairBell(count, r), noise = state.spread * sqrt(1 - L * L / 2), sex = shuffle(own.map((_, i) => i % 2 ? "m" : "f"), r);
      const young = own.map((z, i) => { const k = i % pairs, mid = (he[k].depth + she[k].depth) / 2; return { id: state.nextId + i, depth: Math.max(1, avgAll + L * (mid - avgAll) + noise * z), sex: sex[i], from: [he[k].id, she[k].id] }; });
      const avgYoung = mean(depths(young)), k = bred.length;
      // what chance alone does: the usual miss of the average of k birds out of n, times the share that is passed on
      const luck = k ? L * wide * sqrt((1 / k) * Math.max(0, 1 - k / n) * n / Math.max(1, n - 1)) : 0;
      const pull = abs(log(gaugeOpens(USUAL + 1, h, m) / gaugeOpens(USUAL - 1, h, m)));                  // how much two beaks, 2 mm apart, differ in their chances
      const links = { differ: wide >= 0.05, matters: pull >= 0.1, like: L >= 0.05 };
      const expected = k ? L * (avgBred - avgAll) : null, moved = avgYoung === null ? null : avgYoung - avgAll, bar = Math.max(0.05, 2.5 * luck);
      // the one verdict. An open link: "same", and any move is luck. All three closed: the way it moved, or "unsure" if luck alone could do as much
      const closed = links.differ && links.matters && links.like, says = moved === null ? null : !closed || abs(moved) < 0.05 ? "same" : abs(moved) < bar ? "unsure" : moved > 0 ? "deeper" : "shallower", byLuck = moved !== null && abs(moved) >= 0.05 && (!closed || abs(moved) < bar);
      const ended = !n || !left ? "nobody left" : !pairs ? "no pair left" : null;
      return { gen: state.gen, birds, young, left, pairs, avgLeft: mean(depths(birds.filter((b) => b.lives))), avgAll, avgBred, avgYoung, expected, moved, luck, bar, says, byLuck, links, ended, fewer: !ended && count < state.n, next: { gen: state.gen + 1, n: state.n, spread: state.spread, seed: state.seed, nextId: state.nextId + count, birds: young.map((b) => ({ id: b.id, depth: b.depth, sex: b.sex, from: b.from })) } };
    },
  };

  /* ---------------------------------------------------------------- 2 · island: Daphne Major, June 1976 to January 1979
     Four steps a month. Soft seeds (size-hardness 1.2) and hard ones (6.4): our split of the published total. Birds eat the soft ones first. When soft seeds run low a bird has to live
     on what is left, and the rule of the bench decides. Constants fitted to D 04-05 and 04-06 at 24 mm; any other rain is a "what if". */
  const IS = { soft: 1.2, hard: 6.4, eat: 9.3e-4, newSoft: 13, newHard: 2, base: 0.036, scarce: 0.077, low: 0.5, crowd: 1.83, weak: 0.125, brood: 7.8, end: 31, dt: 0.25 };
  const softBy = (rain) => { const q = (x) => { const y = Math.pow(Math.max(0, x) / 150, 1.9); return y / (1 + 0.36 * y); }; return q(rain) / q(135); };                                   // new soft seeds, 1 = a year like 1976; great rains give several times more (D 04-13)
  const hardBy = (rain) => { const q = (x) => (1 - exp(-Math.pow(Math.max(0, x) / 90, 1.5))) * (0.35 + 0.65 * exp(-x / 600)); return q(rain) / q(135); };                                    // hard ones, fewer after great rains (D 04-13: 850 before, 300 after)
  const broodBy = (rain) => { const q = (x) => { const y = Math.max(0, x - 40); return y / (y + 400); }; return q(rain) / q(135); };                                                       // young: none under 40 mm (almost none hatched in 1977), up to 8 broods after great rains [G]
  const FALL = [0.2, 0.3, 0.3, 0.15, 0.05], SEEDS = [0.15, 0.25, 0.3, 0.2, 0.1];                          // January to May: shares of the year's rain and of the new seeds (estimates)
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const label = (month) => { const k = 5 + floor(num(month, 0) + 1e-9); return MONTHS[((k % 12) + 12) % 12] + " " + (1976 + floor(k / 12)); };
  const T0 = 4, T1 = 16, BINS = 480, DIE = new Float64Array(BINS + 2);
  function tally(s) {
    const old = [], young = []; for (let i = 0; i < s.birds.length; i++) { const b = s.birds[i]; if (b.alive) (b.born === null ? old : young).push(b.depth); }
    s.n = old.length + young.length; s.left = old.length; s.young = young.length; s.avgLeft = mean(old); s.avgYoung = mean(young); s.avg = s.n ? ((s.avgLeft || 0) * s.left + (s.avgYoung || 0) * s.young) / s.n : null; s.when = label(s.month); return s;
  }
  function seedsNow(s) { s.seeds = s.soft + s.hard; s.sizeHard = (s.soft * IS.soft + s.hard * IS.hard) / s.seeds; s.hardness = clamp((s.sizeHard - 1.9) / 4.1 * 0.7, 0, 1); }                  // 6.0, the drought of 1977, sits at 0.7 of the bench's gauge
  const island = {
    END: IS.end, label,
    start(p) {
      p = p || {}; const rain = clamp(num(p.rain, 24), 0, 3000), seed = num(p.seed, 1), r = rng(seed + 5000), z = fairBell(1200, r), y = fairBell(1200, r), birds = [], E = new Float64Array(1200);
      for (let i = 0; i < 1200; i++) { const depth = USUAL + WIDE * z[i]; birds.push({ id: i, depth, sex: i % 2 ? "m" : "f", alive: true, gone: null, born: null, from: null, bred: [], gift: USUAL + LIKE * (depth - USUAL) + WIDE * sqrt(LIKE * (1 - LIKE)) * y[i], luck: 0, hurt: 0 }); }
      // each bird's own luck, dealt fairly among birds of like beaks, so that every seed keeps close to the published counts
      const order = birds.map((_, i) => i).sort((a, b) => birds[a].depth - birds[b].depth); for (let k = 0; k < 1200; k += 24) { const deal = shuffle(Array.from({ length: 24 }, (_, i) => i), r); for (let j = 0; j < 24; j++) E[order[k + j]] = -log(1 - (deal[j] + r()) / 24); }
      for (let i = 0; i < 1200; i++) birds[i].luck = E[i];
      const s = { month: 0, tick: 0, rainSet: rain, whatIf: rain !== 24, rain: 135, soft: 6.25, hard: 6.25, wet: 40, green: 0, birds, carry: 0, pairs: [], draw: r, justGone: [], justBorn: [], startAvg: mean(depths(birds)) };
      s.green = 1 - exp(-s.wet / 30); seedsNow(s); return tally(s);
    },
    step(s, months) {
      const to = clamp(s.month + Math.max(0, num(months, 1)), 0, IS.end), last = floor(to / IS.dt + 1e-6); s.justGone = []; s.justBorn = [];
      while (s.tick < last) quarter(s);
      s.month = to; const k = floor(to + 1e-9), y = k >= 19 ? 137 : s.rainSet, a = k >= 19 ? to - 19 : to - 7;                                                          // rain fallen since 1 January
      if (a < 0) s.rain = 135; else { let f = 0; for (let i = 0; i < 5; i++) f += FALL[i] * clamp(a - i, 0, 1); s.rain = y * f; }
      return tally(s);
    },
    tries(depth, seedHardness) { const need = needs(seedHardness), gives = force(clamp(num(depth, USUAL), 0, 40)); return { needs: need, gives, opens: gives >= need, chance: gaugeOpens(depth, seedHardness, 1) }; },
    // ten hard seeds, from the weakest shell to the toughest (hardness 0.30 to 0.90, estimate): how many this beak can open. The same push rule as above
    ten(depth) { let k = 0; const got = []; for (let i = 0; i < 10; i++) { const o = force(clamp(num(depth, USUAL), 0, 40)) >= needs(0.3 + 0.6 * i / 9); got.push(o); if (o) k++; } return { opened: k, got }; },
    // n birds caught in a net and measured. who: "all", "old" (were there in June 1976), "young" (hatched since)
    catch(s, n, seed, p) {
      p = p || {}; const r = rng(num(seed, 1) + 9000), err = clamp(num(p.error, 0.1), 0, 1), pool = s.birds.filter((b) => b.alive && (p.who === "old" ? b.born === null : p.who === "young" ? b.born !== null : true)), k = whole(n, 89, 0, pool.length);
      shuffle(pool, r); const beaks = pool.slice(0, k).map((b) => ({ id: b.id, depth: b.depth, mm: reading(b.depth, err, r), young: b.born !== null })), mm = beaks.map((b) => b.mm), wide = spreadOf(mm);
      return { beaks, n: k, asked: whole(n, 89, 0, 1e6), mean: mean(mm), spread: wide, min: k ? Math.min.apply(null, mm) : null, max: k ? Math.max.apply(null, mm) : null, miss: k > 1 ? wide / sqrt(k) : null };       // miss: how far such an average usually is from the island's true one
    },
    young(s) { const b = s.birds.filter((q) => q.alive && q.born !== null), d = depths(b); return { birds: b, n: b.length, mean: mean(d), spread: spreadOf(d) }; },
    // one verdict on the average of all birds alive against June 1976; under 0.09 mm counts as "the same"
    says(s) { return s.avg === null ? null : s.avg - s.startAvg >= 0.09 ? "deeper" : s.avg - s.startAvg <= -0.09 ? "shallower" : "same"; },
  };
  function reading(depth, err, r) { const e = clamp(bell(r) * err / 2, -err, err); return r1(depth + e); }                        // a caliper read to a tenth; err is the largest miss of the hand
  function quarter(s) {
    const dt = IS.dt, t = s.tick * dt, mon = floor(t + 1e-9), B = s.birds, second = mon >= 19, k = second ? mon - 19 : mon - 7, rain = second ? 137 : s.rainSet;
    let n = 0; for (let i = 0; i < B.length; i++) if (B[i].alive) n++;
    // plants: after a drought there are fewer left to set seed
    const back = second ? IS.weak + (1 - IS.weak) * Math.min(1, softBy(s.rainSet)) : 1, grow = k >= 0 && k < 5 ? SEEDS[k] * back : 0, wetIn = k >= 0 && k < 5 ? rain * FALL[k] : 0;
    const eat = IS.eat * n, pick = s.soft / (s.soft + 0.5), h = s.hardness, crowd = Math.max(1, n / 1200), S = s.soft / crowd;
    const scarce = IS.scarce * (IS.low * IS.low / (IS.low * IS.low + S * S) + IS.crowd * (crowd - 1));
    s.soft = Math.max(0.02, s.soft + dt * (IS.newSoft * softBy(rain) * grow - eat * pick)); s.hard = Math.max(0.02, s.hard + dt * (IS.newHard * hardBy(rain) * grow - eat * (1 - pick)));
    s.wet += dt * (wetIn - s.wet / 3); s.green = 1 - exp(-s.wet / 30);
    for (let i = 0; i <= BINS + 1; i++) DIE[i] = dt * (IS.base - scarce * log(lives(T0 + (T1 - T0) * i / BINS, h)));
    for (let i = 0; i < B.length; i++) { const b = B[i]; if (!b.alive) continue; const x = clamp((b.depth - T0) / (T1 - T0), 0, 1) * BINS, j = x | 0; b.hurt += DIE[j] + (x - j) * (DIE[j + 1] - DIE[j]); if (b.hurt >= b.luck) { b.alive = false; b.gone = t + dt; s.justGone.push(b.id); } }
    // February to May: pairs raise young; the more birds, the fewer young a pair can feed
    if (k >= 1 && k < 5 && s.tick % 4 === 0) {
      const r = s.draw, he = [], she = [], year = second ? 1978 : 1977; for (let i = 0; i < B.length; i++) { const b = B[i]; if (b.alive && (b.born === null || t - b.born > 8)) (b.sex === "m" ? he : she).push(b); } shuffle(he, r); shuffle(she, r);
      const pairs = Math.min(he.length, she.length), want = pairs * IS.brood * broodBy(rain) / 4 / (1 + n / 300) + s.carry, count = floor(want); s.carry = want - count; const u = fairBell(count, r), v = fairBell(count, r);
      for (let i = 0; i < count; i++) {
        const a = he[i % pairs], c = she[i % pairs], gift = (a.gift + c.gift) / 2 + WIDE * sqrt(LIKE / 2) * u[i], id = B.length; if (a.bred.indexOf(year) < 0) a.bred.push(year); if (c.bred.indexOf(year) < 0) c.bred.push(year);
        B.push({ id, depth: clamp(gift + WIDE * sqrt(1 - LIKE) * v[i], 4, 16), sex: r() < 0.5 ? "m" : "f", alive: true, gone: null, born: t, from: [a.id, c.id], bred: [], gift, luck: -log(1 - r()), hurt: 0 }); s.justBorn.push(id);
      }
    }
    seedsNow(s); s.tick++;
  }

  /* ---------------------------------------------------------------- 3 · moths
     One line of lightness, in steps a bird's eye can just tell apart [W]: lichen 0, pale moth 1.8, dark moth 6.9, bare bark 10. (The paper gives 1.82 and 8.56 for pale against lichen and bark,
     6.64 and 3.07 for dark: both add up to about 10.) Soot 0 = lichen, 1 = dark bare bark; in between is our straight line. How easily a bird finds a moth rises with the difference;
     3.28 is chosen so that on lichen the dark ones go 1.9 times as fast as the pale ones, as in the 48-hour test of [W]. */
  const LIGHT = { pale: 1.8, dark: 6.9 };
  const contrast = (kind, soot) => { const d = 10 * clamp(num(soot, 0), 0, 1) - (LIGHT[kind] || LIGHT.pale); return sqrt(d * d + 1.44); };
  function dress(pale, dark, r) {                                      // places on the trunk, 0..1 each way, not on top of each other
    const kinds = []; for (let i = 0; i < pale; i++) kinds.push("pale"); for (let i = 0; i < dark; i++) kinds.push("dark"); shuffle(kinds, r); const out = []; let gap = 0.75 / sqrt(Math.max(1, kinds.length));
    kinds.forEach((kind, id) => { let x, y, tries = 0, ok; do { x = 0.04 + 0.92 * r(); y = 0.04 + 0.92 * r(); ok = out.every((q) => (q.x - x) * (q.x - x) + (q.y - y) * (q.y - y) > gap * gap); if (++tries % 40 === 0) gap *= 0.9; } while (!ok && tries < 2000); out.push({ id, kind, x, y, turn: r() * 2 * Math.PI, eaten: false }); });
    return out;
  }
  const kindsOf = (a) => { let pale = 0, dark = 0; a.forEach((q) => { if (q.kind === "dark") dark++; else pale++; }); return { pale, dark, n: pale + dark, share: pale + dark ? dark / (pale + dark) : null }; };
  const moth = {
    N: 40, CAMBRIDGE: 0.31,                                            // the bark setting at which dark moths are taken 1.44 times as fast as pale ones, as near Cambridge [M]
    start(p) { p = p || {}; const n = whole(p.n, 40, 0, 400), share = clamp(num(p.share, 0.5), 0, 1), dark = round(n * share), seed = num(p.seed, 1); return { year: 0, seed, n, moths: dress(n - dark, dark, rng(seed + 300)) }; },
    contrast,
    seen(kind, soot) { return (contrast(kind, soot) + 3.28) / 11.7; },
    // which moths go when birds hunt: one after another, the easier to find the more often. soot null = eyes closed: every moth alike
    birdHunt(state, soot, howMany, seed) {
      const r = rng(num(seed, 1) + 700), pool = state.moths.filter((q) => !q.eaten), eaten = [], k = whole(howMany, 12, 0, pool.length), w = pool.map((q) => soot === null ? 1 : moth.seen(q.kind, soot));
      for (let j = 0; j < k; j++) { let sum = 0, i = 0; for (let q = 0; q < w.length; q++) sum += w[q]; let x = r() * sum; while (i < w.length - 1 && (x -= w[i]) >= 0) i++; eaten.push(pool[i].id); pool.splice(i, 1); w.splice(i, 1); }
      return { eaten, tray: kindsOf(state.moths.filter((q) => eaten.indexOf(q.id) >= 0)) };
    },
    eat(state, ids) { [].concat(ids).forEach((id) => { state.moths.forEach((q) => { if (q.id === id) q.eaten = true; }); }); return moth.left(state); },
    left(state) { return kindsOf(state.moths.filter((q) => !q.eaten)); },
    // next year's moths: each kind's share = how many are left x eggs each lays. The odd part of a moth is settled by the seed
    next(p) {
      p = p || {}; const a = Math.max(0, num(p.paleLeft, 0)) * Math.max(0, num(p.eggsPale, 200)), b = Math.max(0, num(p.darkLeft, 0)) * Math.max(0, num(p.eggsDark, 200)), n = whole(p.n, 40, 0, 400), seed = num(p.seed, 1), r = rng(seed + 1100);
      if (!(a + b > 0)) return { year: num(p.year, 0) + 1, seed, n: 0, moths: [], share: null, exact: null, eggs: 0, says: null, ended: "no eggs" };
      const exact = b / (a + b), dark = Math.min(n, floor(n * exact + r())), says = exact > 0.55 + 1e-9 ? "dark" : exact < 0.45 - 1e-9 ? "pale" : "half";
      return { year: num(p.year, 0) + 1, seed, n, moths: dress(n - dark, dark, r), share: n ? dark / n : null, exact, eggs: a + b, says, ended: null };
    },
    // the same sum without chance, for a very large wood: share of dark ones a year later when a part of all moths is eaten
    expect(p) {
      const s = clamp(num(p.share, 0.5), 0, 1), part = clamp(num(p.eaten, 0.5), 0, 1), a = moth.seen("pale", p.soot), b = moth.seen("dark", p.soot); let lo = 0, hi = 400;
      for (let i = 0; i < 60; i++) { const t = (lo + hi) / 2; if ((1 - s) * exp(-a * t) + s * exp(-b * t) > 1 - part) lo = t; else hi = t; }
      const pale = exp(-a * lo), dark = exp(-b * lo), P = (1 - s) * pale * Math.max(0, num(p.eggsPale, 200)), D = s * dark * Math.max(0, num(p.eggsDark, 200)); return { share: P + D > 0 ? D / (P + D) : null, paleEaten: 1 - pale, darkEaten: 1 - dark };
    },
  };

  /* ---------------------------------------------------------------- 4 · rods: every bird a level line from the year it was full-grown to the year it was last seen
     Read off a run of the island. 640 of the 1,200 birds of June 1976 wore rings [G]; the same share of the young is ringed. Birds seen only in 1975 are added (estimate: about 190). */
  const at = (month) => 1976 + (5 + month) / 12, COUNT = { 1975: at(-11), 1976: at(0), 1977: at(12), 1978: at(24), 1979: at(31) };      // when each year's birds are counted
  const isThere = (b, year) => { const t = COUNT[year]; return t !== undefined && b.from <= t + 1e-9 && (b.alive ? b.to >= t - 1e-9 : b.to > t + 1e-9); };
  const rods = {
    YEARS: [1975, 1976, 1977, 1978, 1979], COUNT, there: isThere,
    begin(p) { p = p || {}; return { island: island.start({ rain: num(p.rain1977, 24), seed: p.seed }), seed: num(p.seed, 1), birds: null }; },
    advance(job, months) { if (!job.birds) { island.step(job.island, months); if (job.island.month >= IS.end) job.birds = finish(job); } return job.birds; },                                    // null until done
    build(p) { return rods.advance(rods.begin(p), IS.end); },
    // who: "all", "grown" (not hatched that year), "young" (hatched that year), "bred" (raised young that year), or a list of ids
    average(birds, year, who) {
      const d = []; birds.forEach((b) => { if (!isThere(b, year)) return; if (Array.isArray(who) ? who.indexOf(b.id) < 0 : who === "grown" ? b.hatched === year : who === "young" ? b.hatched !== year : who === "bred" ? b.bredIn.indexOf(year) < 0 : false) return; d.push(b.depth); });
      return { mean: mean(d), n: d.length, spread: spreadOf(d) };
    },
    // the reading is within "error" of the true depth, and read to a tenth
    measure(bird, year, error, seed) {
      if (COUNT[year] === undefined || !isThere(bird, year)) return { caught: false, mm: null, why: COUNT[year] !== undefined && COUNT[year] < bird.from ? "not there yet" : "not caught again" };
      const e = clamp(num(error, 0.1), 0, 1), r = rng(num(seed, 1) * 31 + bird.id * 7919 + year * 104729); return { caught: true, mm: r1(bird.depth + round(10 * clamp(bell(r) * e / 1.6, -e, e)) / 10), why: null };
    },
  };
  function finish(job) {
    const s = job.island, r = rng(job.seed + 12000), out = [], row = s.birds.slice(0, 1200).sort((a, b) => a.depth - b.depth), old = Array.from({ length: 640 }, (_, i) => row[floor((i + r()) * 1200 / 640)]), young = s.birds.filter((b) => b.born !== null && r() < 640 / 1200);
    old.concat(young).sort((a, b) => a.id - b.id).forEach((b) => {
      const hatched = b.born === null ? (r() < 0.25 ? 1976 : null) : floor(at(b.born)), from = b.born === null ? (hatched ? 1976.25 : r() < 0.85 ? 1975.4 : 1976.1) : at(b.born), bredIn = b.bred.slice(); if (b.born === null && !hatched && r() < 0.5) bredIn.unshift(1976);
      out.push({ id: out.length, depth: r1(b.depth), from, to: b.alive ? COUNT[1979] : Math.max(at(b.gone), from + 0.02), alive: b.alive, hatched, origin: hatched ? "hatched on the island" : "first caught grown", bred: bredIn.length > 0, bredIn });
    });
    fairBell(190, r).forEach((z) => { out.push({ id: out.length, depth: r1(USUAL + WIDE * z), from: 1975.4, to: 1975.55 + 0.8 * r(), alive: false, hatched: null, origin: "first caught grown", bred: false, bredIn: [] }); });
    return out;
  }

  /* ---------------------------------------------------------------- 5 · isles: one graph, four causes. The islands are invented; the rules inside them are those above.
     On each, 200 ringed grown birds averaged 9.4 mm; three years later all birds together average 9.9 mm. */
  const PATH = [9.4, 9.42, 9.78, 9.9], CAUSES = ["selection", "food", "newcomers", "luck"];
  const HOLDS = { selection: 0.436, food: 0, newcomers: 0.5, luck: 0.49 };                               // mm of the 0.5 that are passed on: 0.72 x 0.606; none; all; what six birds happened to carry
  const BOOK = {
    selection: { soft: 0.3, hard: 4.4, rain: [130, 24, 40, 60], storm: null, food: "hard" }, food: { soft: 16, hard: 5, rain: [130, 540, 480, 510], storm: null, food: "rich" },
    newcomers: { soft: 6.2, hard: 6.3, rain: [130, 140, 125, 135], storm: null, food: "ordinary" }, luck: { soft: 6.4, hard: 6.1, rain: [130, 135, 140, 128], storm: 1, food: "ordinary" },
  };
  const group = (n, avg, r, spread) => fairBell(n, r).map((z) => avg + (spread === undefined ? WIDE : spread) * z);
  function part(all, k, avg, r) {                                      // k of these birds whose average is as near avg as swaps can make it, otherwise by chance
    const a = shuffle(all.slice(), r), sum = () => { let s = 0; for (let i = 0; i < k; i++) s += a[i]; return s / k; }; let m = sum();
    for (let t = 0; t < 4000 && abs(m - avg) > 0.004; t++) { const i = floor(r() * k), j = k + floor(r() * (a.length - k)), q = m + (a[j] - a[i]) / k; if (abs(q - avg) < abs(m - avg)) { const x = a[i]; a[i] = a[j]; a[j] = x; m = q; } } return { left: a.slice(0, k), gone: a.slice(k) };
  }
  function makeIsle(cause, id, seed) {
    const r = rng(seed * 17 + id * 101 + 40), start = group(200, 9.4, r), B = []; let old, young, flew = [];
    if (cause === "selection") { old = part(start, 60, 9.4 + 0.606, r).left; young = group(100, 9.4 + 0.436, r); }                                     // 0.375 x 0.606 + 0.625 x 0.436 = 0.5
    else if (cause === "food") { old = part(start, 60, 9.4, r).left; young = group(140, 9.4 + 0.714, r); }                                             // the young of the rich years grow 0.7 mm deeper
    else if (cause === "newcomers") { old = part(start, 100, 9.4, r).left; flew = group(60, 9.4 + 4 / 3, r); young = group(40, 9.4 + 0.5, r); }
    else { old = part(start, 6, 9.4 + 0.6, r).left; young = group(74, 9.4 + 0.4919, r); }                                                              // six birds left by the storm
    old.forEach((d) => B.push({ id: B.length, depth: d, ring: "old" })); young.forEach((d) => B.push({ id: B.length, depth: d, ring: "nest" })); flew.forEach((d) => B.push({ id: B.length, depth: d, ring: null }));
    return { id, name: "Island " + id, cause, graph: PATH.slice(), rise: 0.5, ringed: start, birds: B, n: B.length };
  }
  const FEW = 10;                                                      // under this many birds or nests nothing may be said
  const isles = {
    CAUSES, FEW, PATH,
    deal(seed) { const s = num(seed, 1), order = shuffle(CAUSES.slice(), rng(s + 60)); return order.map((c, i) => makeIsle(c, i + 1, s)); },
    recatch(isle, n, seed) {
      const r = rng(num(seed, 1) + isle.id * 13 + 200), pool = shuffle(isle.birds.filter((b) => b.ring === "old"), r), k = whole(n, 20, 0, pool.length);
      const birds = pool.slice(0, k).map((b) => ({ id: b.id, before: reading(b.depth, 0.1, r), now: reading(b.depth, 0.1, r) })), then = birds.map((b) => b.before), wide = spreadOf(isle.ringed);
      return { test: "recatch", birds, n: k, ringed: isle.ringed.length, left: pool.length, avgRinged: mean(isle.ringed), avgBefore: mean(then), avgNow: mean(birds.map((b) => b.now)), changed: k ? mean(birds.map((b) => b.now - b.before)) : null, spread: spreadOf(then), miss: k ? wide / sqrt(k) : null, tooFew: k < FEW };
    },
    eggRule() { return "laid"; },                                       // on every island a chick takes after the parents that laid it; rich food makes ALL chicks grow deeper
    // nests go in twos, one deep-beaked and one shallow; one egg of each changes places, one stays
    swapEggs(isle, nests, seed) {
      const n = 2 * floor(whole(nests, 20, 0, 40) / 2), r = rng(num(seed, 1) + isle.id * 29 + 400), food = isle.cause === "food", base = food ? 9.4 : isle.graph[3], extra = food ? 0.714 : 0, own = WIDE * sqrt(1 - LIKE * LIKE / 2), home = [], young = [];
      for (let i = 0; i < n; i++) home.push({ nest: i, deep: i % 2 === 0, parents: base + (i % 2 ? -0.8 : 0.8) + 0.2 * clamp(bell(r), -2, 2) });
      for (let i = 0; i < n; i++) { const here = home[i], from = home[i % 2 ? i - 1 : i + 1]; [here, from].forEach((q) => { young.push({ nest: i, borrowed: q !== here, laidBy: q.parents, fedBy: here.parents, depth: base + extra + LIKE * (q.parents - base) + own * bell(r) }); }); }
      const lent = young.filter((q) => q.borrowed), avg = (deepLaid) => mean(lent.filter((q) => (q.laidBy > base) === deepLaid).map((q) => q.depth)), deepLaid = avg(true), shallowLaid = avg(false);
      // +: the borrowed chicks take after the birds that laid them; -: after the birds that fed them (1 = wholly). miss: its usual error
      const toLaid = n ? (deepLaid - shallowLaid) / 1.6 : null, miss = n ? 2 * own / sqrt(n) / 1.6 : null, tooFew = n < FEW, says = tooFew || abs(toLaid) < 2 * miss ? "too few to say" : toLaid > 0 ? "laid" : "fed";
      // gain: how much deeper all chicks are than their own parents; about nothing unless the food was better
      const gain = n ? mean(young.map((q) => q.depth)) - mean(home.map((q) => q.parents)) : null, gainMiss = n ? own / sqrt(2 * n) : null;
      return { test: "swap", nests: home, young, n, deepParents: base + 0.8, shallowParents: base - 0.8, gain, gainMiss, grewMore: n < FEW ? null : gain > 0.25 && gain > 2 * gainMiss, deepLaid, shallowLaid, toLaid, miss, tooFew: says === "too few to say", says };
    },
    sift(isle) { const b = BOOK[isle.cause]; return { test: "sift", soft: b.soft, hard: b.hard, rain: b.rain.slice(), storm: b.storm, food: b.food }; },
    newcomers(isle, n, seed) {
      const r = rng(num(seed, 1) + isle.id * 37 + 600), pool = shuffle(isle.birds.slice(), r), k = whole(n, 20, 0, pool.length), birds = pool.slice(0, k).map((b) => ({ id: b.id, ring: b.ring, mm: reading(b.depth, 0.1, r) })), no = birds.filter((b) => b.ring === null), yes = birds.filter((b) => b.ring !== null);
      return { test: "newcomers", birds, n: k, unringed: no.length, avgUnringed: mean(no.map((b) => b.mm)), avgRinged: mean(yes.map((b) => b.mm)), tooFew: k < FEW };
    },
    // the old weather again: what is passed on stays, the rest goes by half each year (estimate)
    runOn(isle, years) { const n = whole(years, 3, 0, 5), hold = HOLDS[isle.cause], out = []; for (let y = 0; y <= n; y++) out.push({ year: 3 + y, mean: 9.4 + hold + (0.5 - hold) * Math.pow(0.5, y) }); return out; },
    check(isle, pin) { return isle.cause === pin; },
    // what may be said from the evidence alone. Give the results of the tests done: { recatch, swap, sift, newcomers }
    judge(e) {
      e = e || {}; const R = e.recatch, S = e.swap, F = e.sift, N = e.newcomers, out = [], needs = [], links = { differ: null, passedOn: null, whoBred: null };
      const fresh = S && !S.tooFew ? S.grewMore : null, few = !!R && R.left <= 12, gain = R && R.n ? R.avgBefore - R.avgRinged : null, small = [R, S, N].some((t) => t && t.tooFew && !(t === R && few));
      if (R && !R.tooFew) { links.differ = R.spread >= 0.2; links.whoBred = gain > 2 * R.miss ? true : gain + 2 * R.miss < 0.5 ? false : null; } else if (few) links.differ = true;
      if (S && !S.tooFew) links.passedOn = S.says === "laid";
      const flew = !N || N.tooFew ? null : N.unringed >= 3 ? true : N.unringed === 0 && N.n >= 20 ? false : null;
      if (fresh || links.whoBred === false || few) out.push("selection"); if (fresh === false) out.push("food"); if (flew === false) out.push("newcomers"); if (R && R.left >= 40) out.push("luck");
      let may = null; if (fresh && F && F.food === "rich") may = "food"; else if (flew) may = "newcomers"; else if (few && F && F.food !== "hard") may = "luck"; else if (links.differ && links.passedOn && links.whoBred && !fresh) may = "selection";
      if (!may) {
        if (few) needs.push({ test: "sift", say: "Only a few birds are left. Look at the seeds and the rain book: was it hard food, or bad luck?" });
        else if (fresh && !F) needs.push({ test: "sift", say: "All chicks have deeper beaks than their own parents. What did they eat? Look at the seeds and the rain book." });
        else {
          if (links.passedOn === null) needs.push({ test: "swap", say: S ? "Too few nests to say. Swap eggs in more nests." : "You do not know yet if the change is passed on. Swap eggs between nests." });
          if (links.whoBred === null) needs.push({ test: "recatch", say: R ? "Too few birds to say. Catch more ringed birds." : "You do not know yet which birds were left. Catch ringed birds again." });
          if (flew === null) needs.push({ test: "newcomers", say: N ? "Too few birds to say. Look at more birds." : "You do not know yet if birds flew in. Look for birds without a ring." });
        }
      }
      const SAY = { selection: "Natural selection. The birds differed, the difference was passed on, and birds with deeper beaks were left to breed.", food: "Better food. In years full of seeds all chicks grew deeper beaks than their own parents. That is not passed on.", newcomers: "Newcomers. Birds without a ring flew in, and their beaks are deeper.", luck: "Luck. A few birds were left, and the food did not choose them." };
      return { may, links, ruledOut: out, needs, missing: needs.length ? needs[0].say : null, tooFew: small, say: may ? SAY[may] : small ? "Too few to say." : "You cannot say yet." };
    },
    stormOdds: 0.09,                                                   // chance that six birds left by luck carry an average at least 0.49 mm away, up or down: 0.49 / (0.835 x root 0.72 / root 6) = 1.7 usual misses
  };

  window.G8F_M4 = { DATA, USUAL, WIDE, LIKE, rng, force, needs, gaugeOpens, bench, island, moth, rods, isles, months: label };
})();
